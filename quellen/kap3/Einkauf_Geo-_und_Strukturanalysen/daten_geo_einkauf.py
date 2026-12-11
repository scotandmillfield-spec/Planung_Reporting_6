"""Daten für Abb. 3.142 „Einkauf: Geo- und Strukturanalysen“ (Kap. 3.9, Cockpit Einkauf).

Je Lieferant: Region (Deutschland Nord, West, Mitte, Ost, Süd; Österreich; Schweiz), Warengruppe, ABC-Klasse nach
EK-Volumen Januar–Juni 2027 (A bis 80 %, B bis 95 % kumuliert) sowie EK-Volumen (EK-Netto, T€) und Bestellungen
Januar–Juni 2027 und im Vorjahreszeitraum. Quelle: Cockpit-Basismodell (../_cockpit/cockpit_modell.py) und
Bereichsmodul Einkauf (../_cockpit/bereich_einkauf_a.py: Klassengrenzen, Lage der Regionen in der Kachelkarte).
Ausgabe: geo_einkauf.json und geo_einkauf.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Geo-_und_Strukturanalysen"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
L = S["lieferanten"]
H1 = range(36, 42)

w = {}
for j, sz in ((0, "ist"), (2, "vj")):
    for z in EA["zeilen"](M, X, sz, H1):
        x = w.setdefault(z[2], [0.0, 0, 0.0, 0])
        x[j] += z[6]
        x[j + 1] += z[10]
kl = EA["abc_klassen"]({li: v[0] for li, v in w.items()})
zeilen = [[li, L[li]["region"], L[li]["wg"], "ABC".index(kl[li][0]), round(v[0], 2), v[1], round(v[2], 2), v[3]]
          for li, v in sorted(w.items())]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "grenzen": X["abc_grenzen"],
    # Region: Name, Land, Spalte, Zeile der Kachelkarte (wie Abb. 3.112)
    "regionen": [[r["name"], S["laender"][r["land"]]["name"], X["region_kachel"][str(i)][1], X["region_kachel"][str(i)][0]]
                 for i, r in enumerate(S["regionen"])],
    "wg": [g["name"] for g in S["warengruppen"]], "lieferanten": [l["name"] for l in L],
    "zeilen": zeilen,      # [Lieferant, Region, Warengruppe, Klasse 0 A | 1 B | 2 C, EK-Volumen, Bestellungen, EK-Volumen VJ, Bestellungen VJ]
}
json.dump(daten, open(os.path.join(HIER, "geo_einkauf.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
with open(os.path.join(HIER, "geo_einkauf.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    c = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    c.writerow(["Lieferant", "Region", "Land", "Warengruppe", "ABC_Klasse", "EK_Volumen_2027_TEUR", "Bestellungen_2027",
                "EK_Volumen_VJ_TEUR", "Bestellungen_VJ"])
    for li, r, g, k, v, b, vv, bv in zeilen:
        c.writerow([L[li]["name"], S["regionen"][r]["name"], S["laender"][S["regionen"][r]["land"]]["name"],
                    S["warengruppen"][g]["name"], "ABC"[k], str(v).replace(".", ","), b, str(vv).replace(".", ","), bv])

ges, vj = sum(z[4] for z in zeilen), sum(z[6] for z in zeilen)
print(f"{len(zeilen)} Lieferanten; EK-Volumen Jan–Jun 2027 {ges:,.0f} T€ (Vorjahr {vj:,.0f}), Bestellungen {sum(z[5] for z in zeilen)}")
for name, idx, namen in (("Region", 1, [r["name"] for r in S["regionen"]]), ("Warengruppe", 2, daten["wg"]), ("Klasse", 3, list("ABC"))):
    print(" ", name + ":", ", ".join(f"{n} {sum(z[4] for z in zeilen if z[idx] == i) / 1000:.1f} ({sum(1 for z in zeilen if z[idx] == i)})"
                                     for i, n in enumerate(namen)))
