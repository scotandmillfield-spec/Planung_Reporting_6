"""Daten für Abb. 3.87 „Umsatz-, DB- und Auftrags-Analyse“ (Kap. 3.9, Cockpit Leitung operativ).

Würfel Kunde × Artikel × Monat aus dem Cockpit-Basismodell, über die Module der Bereiche abgeleitet:
- Produkthierarchie inkl. Objektprojekte und Werte je Kunde × Artikel × Monat: bereich_vertrieb_a (hierarchie, paare,
  db1) – dieselben Zahlen wie in den Vertriebsseiten; Σ Umsatz = Umsatz der DB-Rechnung (128,0 Mio. € Jan–Jun 2027),
  Σ DB I = DB I der Business Units (20,4 Mio. €; ohne aktivierte Eigenleistungen der Zentrale 0,6 Mio. €).
- Auftragseingang des Produktgeschäfts: bereich_leitung_a.auftragseingang (Ist nach Eingangsdatum; Plan und
  Forecast = Umsatz der Produkte, Annahme Book-to-Bill 1,0; Objektprojekte ohne Auftragseingang).
Je Kombination (Kunde, Artikel) 36 Werte Umsatz und DB I (12 Monate Vorjahr 2026, 12 Monate 2027 Ist/Forecast,
12 Monate Plan 2027) und 18 Werte Auftragseingang (12 Monate 2026, Januar–Juni 2027), in Euro (ganzzahlig).
Ausgabe: umsatz.json und umsatz.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Umsatz-_DB-_und_Auftrags-Analyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_a.py"))
S = M["stamm"]
H, P, db1 = V["hierarchie"](), V["paare"](), V["db1"]
AE = B["auftragseingang"](M)
N_PROD = H["erster_projektartikel"]
z10 = lambda v: int(round(v * 1000))      # ganze Euro


def reihe(k, a, feld):
    out = []
    for sz, ms in (("ist", range(24, 36)), ("hr", range(36, 48)), ("plan", range(36, 48))):
        for m in ms:
            s = sz if sz != "hr" else ("ist" if m < 42 else "fc")
            v = P[s].get((k, a), {}).get(m)
            out.append(0 if v is None else z10(v[2] if feld == "umsatz" else db1(v)))
    return out


paare = sorted({ka for sz in P for ka, d in P[sz].items() if any(24 <= m < 48 for m in d)})
obj, U, DB, A = [], [], [], []
for k, a in paare:
    u, d = reihe(k, a, "umsatz"), reihe(k, a, "db1")
    ae = [z10(AE["ist"].get((k, a), {}).get(m, 0.0)) for m in range(24, 42)] if a < N_PROD else None
    if not any(u) and not any(d) and not (ae and any(ae)):
        continue
    obj.append([k, a]); U.append(u); DB.append(d); A.append(ae)
typen = ["Key Account", "Standard"]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5, "n_prod": N_PROD,
    "pg": [x["name"] for x in H["produktgruppen"]],
    "ag": [[x["name"], x["pg"]] for x in H["artikelgruppen"]],
    "art": [[x["id"], x["name"], x["ag"]] for x in H["artikel"]],
    "kundengruppen": [x["name"] for x in S["kundengruppen"]], "regionen": [x["name"] for x in S["regionen"]],
    "typen": typen, "verkaeufer": [[x["name"], x["region"]] for x in S["verkaeufer"]],
    "kunden": [[x["name"], x["kg"], x["region"], typen.index(x["typ"]), x["verkaeufer"]] for x in S["kunden"]],
    "obj": obj, "u": U, "d": DB, "a": A,
}
json.dump(daten, open(os.path.join(HIER, "umsatz.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

# CSV: Einzelsätze Januar–Juni (Vorjahr, Ist, Plan) und Juli–Dezember (Vorjahr, Forecast, Plan) je Kunde × Artikel × Monat
d = lambda v: ("%.1f" % (v / 1000)).replace(".", ",")
with open(os.path.join(HIER, "umsatz.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Monat_2027", "Art", "Kunde", "Kundengruppe", "Kundentyp", "Region", "Verkaeufer", "Produktgruppe",
                "Artikelgruppe", "Artikel", "Umsatz_Ist_FC_TEUR", "Umsatz_Plan_TEUR", "Umsatz_Vorjahr_TEUR",
                "DB_I_Ist_FC_TEUR", "DB_I_Plan_TEUR", "DB_I_Vorjahr_TEUR", "Auftragseingang_Ist_TEUR",
                "Auftragseingang_Vorjahr_TEUR"])
    for (k, a), u, db, ae in zip(obj, U, DB, A):
        ku, ar = S["kunden"][k], H["artikel"][a]
        kopf = [ku["name"], S["kundengruppen"][ku["kg"]]["name"], ku["typ"], S["regionen"][ku["region"]]["name"],
                S["verkaeufer"][ku["verkaeufer"]]["name"], H["produktgruppen"][ar["pg"]]["name"],
                H["artikelgruppen"][ar["ag"]]["name"], f"{ar['id']} {ar['name']}"]
        for i in range(12):
            if not (u[i] or u[12 + i] or u[24 + i] or db[12 + i] or (ae and (ae[i] or (i < 6 and ae[12 + i])))):
                continue
            w.writerow([i + 1, "Ist" if i < 6 else "Forecast"] + kopf +
                       [d(u[12 + i]), d(u[24 + i]), d(u[i]), d(db[12 + i]), d(db[24 + i]), d(db[i]),
                        "" if ae is None or i >= 6 else d(ae[12 + i]), "" if ae is None else d(ae[i])])

t = lambda X, a, b: sum(sum(x[a:b]) for x in X if x) / 1e6
print(f"Kombinationen Kunde × Artikel: {len(obj)} (davon Projekte {sum(1 for o in obj if o[1] >= N_PROD)})")
print(f"Umsatz Jan–Jun 2027 {t(U, 12, 18):.1f} Mio. € (Plan {t(U, 24, 30):.1f}, VJ {t(U, 0, 6):.1f}); Juni {t(U, 17, 18):.2f}")
print(f"DB I   Jan–Jun 2027 {t(DB, 12, 18):.1f} Mio. € (Plan {t(DB, 24, 30):.1f}, VJ {t(DB, 0, 6):.1f})")
print(f"Auftragseingang Jan–Jun 2027 {t(A, 12, 18):.1f} Mio. € (VJ {t(A, 0, 6):.1f}); Basismodell {G['kennzahlen'](M, 'ist', range(36, 42))['auftragseingang'] / 1000:.1f}")
print(f"Kontrolle DB-Rechnung: Umsatz {G['summe'](M, 'db', 'umsatz', 'ist', range(36, 42)) / 1000:.1f}, DB I BU 0–5 "
      f"{G['summe'](M, 'db', 'db1', 'ist', range(36, 42), list(range(6))) / 1000:.1f}")
