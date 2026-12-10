"""Daten für Abb. 3.112 „Vertrieb: Geo- und Strukturanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Umsatz und DB I Januar–Juni 2027 (Ist) und Januar–Juni 2026 (Vorjahr) je Vertriebsregion (Sitz des Kunden),
Kundengruppe und Produktsegment aus dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py); Objektprojekte
gehören zum Segment „Objekt“. Lage der sieben Regionen als Kachelkarte (Spalte, Zeile). Summen wie im Start-Cockpit:
Umsatz 128,0 Mio. €, DB I der Business Units 20,4 Mio. €. Ausgabe: geo_struktur.json und geo_struktur.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Geo-_und_Strukturanalyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
H = V["hierarchie"]()
P = V["paare"]()
# Kachelkarte: Region → (Spalte, Zeile); Deutschland in der Mitte, Schweiz südwestlich, Österreich südöstlich
LAGE = {"Nord": (1, 0), "West": (0, 1), "Mitte": (1, 1), "Ost": (2, 1), "Süd": (1, 2), "Schweiz": (0, 3), "Österreich": (2, 3)}

zellen = {}
for versatz, j in ((0, 0), (-12, 2)):
    for (k, a), werte in P["ist"].items():
        kd, ar = S["kunden"][k], H["artikel"][a]
        key = (kd["region"], kd["kg"], ar["segment"])
        for m in range(36, 42):
            v = werte.get(m + versatz)
            if v is None:
                continue
            z = zellen.setdefault(key, [0.0] * 4)
            z[j] += v[2]
            z[j + 1] += V["db1"](v)
zeilen = [[*k, *[round(x, 2) for x in v]] for k, v in sorted(zellen.items())]
daten = {
    "rahmen": G["rahmen_daten"](STEM),
    "regionen": [[r["name"], S["laender"][r["land"]]["name"], S["standorte"][r["standort"]]["name"], *LAGE[r["name"]]]
                 for r in S["regionen"]],
    "kundengruppen": [g["name"] for g in S["kundengruppen"]], "segmente": [s["name"] for s in S["segmente"]],
    "zeilen": zeilen,      # [region, kundengruppe, segment, Umsatz, DB I, Umsatz VJ, DB I VJ] in T€, Januar–Juni
}
json.dump(daten, open(os.path.join(HIER, "geo_struktur.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
with open(os.path.join(HIER, "geo_struktur.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Region", "Land", "Kundengruppe", "Segment", "Umsatz_2027_TEUR", "DB_I_2027_TEUR", "Umsatz_VJ_TEUR",
                "DB_I_VJ_TEUR"])
    for r, kg, sg, *v in zeilen:
        w.writerow([S["regionen"][r]["name"], S["laender"][S["regionen"][r]["land"]]["name"],
                    S["kundengruppen"][kg]["name"], S["segmente"][sg]["name"], *[str(x).replace(".", ",") for x in v]])

s = [sum(z[3 + i] for z in zeilen) for i in range(4)]
print(f"Januar–Juni 2027: Umsatz {s[0]:.0f}, DB I {s[1]:.0f}; Vorjahr: Umsatz {s[2]:.0f}, DB I {s[3]:.0f} (T€)")
for name, idx, namen in (("Region", 0, [r["name"] for r in S["regionen"]]), ("Kundengruppe", 1, daten["kundengruppen"]),
                         ("Segment", 2, daten["segmente"])):
    print(" ", name + ":", ", ".join(f"{n} {sum(z[3] for z in zeilen if z[idx] == i) / 1000:.1f}" for i, n in enumerate(namen)))
