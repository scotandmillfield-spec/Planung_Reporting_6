"""Daten für Abb. 3.109 „Vertrieb: Umsatzanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Umsatz je Kunde × Artikel und Monat aus dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py, Basis:
Cockpit-Basismodell): Vorjahr 2026 (Ist), Plan 2027, Ist Januar–Juni 2027 und Forecast Juli–Dezember 2027.
Produkthierarchie Produktgruppe › Artikelgruppe › Artikel inkl. der Objektprojekte (Produktgruppe „Objektprojekte“,
Artikelgruppe = Gebäudetyp, Artikel = Projekt), damit der Umsatz 128,0 Mio. € (Januar–Juni 2027) dem Start-Cockpit,
der Erfolgsanalyse und der GuV entspricht. Kundenmerkmale (Region, Kundengruppe, Kundentyp) für die Datenschnitte.
Ausgabe: umsatz.json und umsatz.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Umsatzanalyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
H = V["hierarchie"]()
P = V["paare"]()
TYP = ["Key Account", "Standard"]

paare = {}
for sz, m0, ziel in (("ist", 24, 0), ("plan", 36, 1), ("ist", 36, 2), ("fc", 36, 2)):
    for (k, a), werte in P[sz].items():
        for m, v in werte.items():
            if m0 <= m < m0 + 12 and v[2]:
                paare.setdefault((k, a), [[0.0] * 12 for _ in range(3)])[ziel][m - m0] += v[2]
zeilen = [[k, a, *[[round(x, 1) for x in r] for r in w]] for (k, a), w in sorted(paare.items())]

daten = {
    "rahmen": G["rahmen_daten"](STEM), "ist_bis": 5,
    "regionen": [r["name"] for r in S["regionen"]], "kundengruppen": [g["name"] for g in S["kundengruppen"]],
    "typen": TYP, "kunden": [[k["id"], k["region"], k["kg"], TYP.index(k["typ"])] for k in S["kunden"]],
    "pg": [x["name"] for x in H["produktgruppen"]], "ag": [[x["name"], x["pg"]] for x in H["artikelgruppen"]],
    "artikel": [[x["id"], x["name"], x["ag"]] for x in H["artikel"]],
    "zeilen": zeilen,          # [kunde, artikel, VJ 2026 [12], Plan 2027 [12], Ist/Forecast 2027 [12]] in T€
}
json.dump(daten, open(os.path.join(HIER, "umsatz.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

with open(os.path.join(HIER, "umsatz.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Kunde", "Region", "Kundengruppe", "Kundentyp", "Produktgruppe", "Artikelgruppe", "Artikel", "Monat",
                "Umsatz_VJ_2026_TEUR", "Umsatz_Plan_2027_TEUR", "Umsatz_Ist_FC_2027_TEUR", "Art_2027"])
    for k, a, vj, pl, hr in zeilen:
        kd, ar = S["kunden"][k], H["artikel"][a]
        for i in range(12):
            if vj[i] or pl[i] or hr[i]:
                w.writerow([kd["name"], S["regionen"][kd["region"]]["name"], S["kundengruppen"][kd["kg"]]["name"],
                            kd["typ"], H["produktgruppen"][ar["pg"]]["name"], H["artikelgruppen"][ar["ag"]]["name"],
                            f'{ar["id"]} {ar["name"]}', i + 1, *[str(x).replace(".", ",") for x in (vj[i], pl[i], hr[i])],
                            "Ist" if i <= 5 else "Forecast"])

# Kontrollsummen
su = lambda j, ms: sum(z[2 + j][i] for z in zeilen for i in ms)
print(f"Paare {len(zeilen)}; Umsatz Juni 2027 Ist {su(2, [5]):.0f} T€ (Plan {su(1, [5]):.0f}, VJ {su(0, [5]):.0f})")
print(f"Jan–Jun 2027 Ist {su(2, range(6)) / 1000:.1f} Mio. € (Plan {su(1, range(6)) / 1000:.1f}, VJ {su(0, range(6)) / 1000:.1f}); "
      f"Jahr HR {su(2, range(12)) / 1000:.1f}, Plan {su(1, range(12)) / 1000:.1f}, VJ {su(0, range(12)) / 1000:.1f}")
for pg in range(len(H["produktgruppen"])):
    f = lambda j, ms: sum(z[2 + j][i] for z in zeilen for i in ms if H["artikel"][z[1]]["pg"] == pg)
    print(f"  {H['produktgruppen'][pg]['name']:26s} Ist {f(2, range(6)):8.0f}  Plan {f(1, range(6)):8.0f}  VJ {f(0, range(6)):8.0f}")
