"""Daten für Abb. 3.110 „Vertrieb: Erfolgsanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Vom Bruttoumsatz zum DB I je Kunde × Artikel aus dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py):
Umsatz brutto (Listenumsatz), Rabatte, Umsatz, Erlösschmälerungen (Skonti, Boni, Ausgangsfrachten), Material,
Fremdleistung, Fertigung (Projekte: Montage), Bestandsveränderung (nur Objektprojekte: Leistung − Fakturierung) für
Juni 2027 und Januar–Juni 2027 (Ist); dazu Umsatz und DB I im Plan 2027 und im Vorjahr 2026 für die
Ziel-DB-Erreichung. DB I = Umsatz + Bestandsveränderung − Erlösschmälerungen − Material − Fremdleistung − Fertigung
(= DB I der Business Units im Basismodell). Ausgabe: erfolg.json und erfolg.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Erfolgsanalyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
H = V["hierarchie"]()
P = V["paare"]()
TYP = ["Key Account", "Standard"]
PERIODEN = [[41], list(range(36, 42))]          # Juni 2027, Januar–Juni 2027

paare = {}
for sz, versatz, ziel in (("ist", 0, "ist"), ("plan", 0, "plan"), ("ist", -12, "vj")):
    for (k, a), werte in P[sz].items():
        for pi_, ms in enumerate(PERIODEN):
            for m in ms:
                v = werte.get(m + versatz)
                if v is None:
                    continue
                e = paare.setdefault((k, a), [{"ist": [0.0] * 8, "plan": [0.0] * 2, "vj": [0.0] * 2} for _ in PERIODEN])[pi_]
                if ziel == "ist":
                    for i, x in enumerate((v[0], v[1], v[2], v[3] + v[4] + v[5], v[6], v[7], v[8], v[9])):
                        e["ist"][i] += x
                else:
                    e[ziel][0] += v[2]
                    e[ziel][1] += V["db1"](v)
r2 = lambda xs: [round(x, 2) for x in xs]
zeilen = [[k, a, *[r2(e["ist"]) + r2(e["plan"]) + r2(e["vj"]) for e in w]] for (k, a), w in sorted(paare.items())]

daten = {
    "rahmen": G["rahmen_daten"](STEM),
    "regionen": [r["name"] for r in S["regionen"]], "kundengruppen": [g["name"] for g in S["kundengruppen"]],
    "typen": TYP, "kunden": [[k["id"], k["region"], k["kg"], TYP.index(k["typ"])] for k in S["kunden"]],
    "pg": [x["name"] for x in H["produktgruppen"]], "ag": [[x["name"], x["pg"]] for x in H["artikelgruppen"]],
    "artikel": [[x["id"], x["name"], x["ag"]] for x in H["artikel"]],
    "felder": ["brutto", "rabatt", "umsatz", "erloesschmaelerung", "material", "fremdleistung", "fertigung",
               "bestandsveraenderung", "umsatz_plan", "db1_plan", "umsatz_vj", "db1_vj"],
    "zeilen": zeilen,          # [kunde, artikel, Juni [12 Felder], Januar–Juni [12 Felder]] in T€
}
json.dump(daten, open(os.path.join(HIER, "erfolg.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

with open(os.path.join(HIER, "erfolg.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Kunde", "Region", "Kundengruppe", "Kundentyp", "Produktgruppe", "Artikelgruppe", "Artikel", "Zeitraum",
                "Umsatz_brutto_TEUR", "Rabatte_TEUR", "Umsatz_TEUR", "Erloesschmaelerungen_TEUR", "Material_TEUR",
                "Fremdleistung_TEUR", "Fertigung_TEUR", "Bestandsveraenderung_TEUR", "Umsatz_Plan_TEUR", "DB_I_Plan_TEUR",
                "Umsatz_VJ_TEUR", "DB_I_VJ_TEUR"])
    for z in zeilen:
        kd, ar = S["kunden"][z[0]], H["artikel"][z[1]]
        for pi_, name in enumerate(("Juni 2027", "Januar–Juni 2027")):
            if any(z[2 + pi_]):
                w.writerow([kd["name"], S["regionen"][kd["region"]]["name"], S["kundengruppen"][kd["kg"]]["name"],
                            kd["typ"], H["produktgruppen"][ar["pg"]]["name"], H["artikelgruppen"][ar["ag"]]["name"],
                            f'{ar["id"]} {ar["name"]}', name, *[str(x).replace(".", ",") for x in z[2 + pi_]]])

# Kontrollsummen
for pi_, name in enumerate(("Juni 2027", "Januar–Juni 2027")):
    s = [sum(z[2 + pi_][i] for z in zeilen) for i in range(12)]
    db = s[2] + s[7] - s[3] - s[4] - s[5] - s[6]
    print(f"{name}: brutto {s[0]:.0f}, Rabatte {s[1]:.0f}, Umsatz {s[2]:.0f}, Erlösschm. {s[3]:.0f}, Material {s[4]:.0f}, "
          f"Fremdl. {s[5]:.0f}, Fertigung {s[6]:.0f}, Bestandsv. {s[7]:.0f} → Rohertrag {s[2] + s[7] - s[3] - s[4] - s[5]:.0f}, "
          f"DB I {db:.0f} ({db / s[2] * 100:.1f} %); Plan Umsatz {s[8]:.0f}, DB I {s[9]:.0f}; VJ Umsatz {s[10]:.0f}, DB I {s[11]:.0f}")
k = V["kennzahlen_vertrieb"]("ist", range(36, 42))
print(f"Abgleich Basismodell Jan–Jun: Umsatz {k['umsatz']:.0f}, DB I der Business Units {k['db1_bu']:.0f}")
