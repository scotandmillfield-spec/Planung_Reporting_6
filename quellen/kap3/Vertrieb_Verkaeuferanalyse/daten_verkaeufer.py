"""Daten für Abb. 3.119 „Vertrieb: Verkäuferanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Umsatz und DB I je Kunde und Monat 2027 (Vorjahr 2026, Plan 2027, Ist Januar–Juni und Forecast Juli–Dezember 2027) aus dem
Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py, paare(), db1(); Produkte und Objektprojekte). Der Verkäufer ist
der Betreuer des Kunden (Stammdaten). Summe = Umsatz 128,0 Mio. € bzw. DB I der Business Units 20,4 Mio. € (Januar–Juni
2027). Ausgabe: verkaeufer.json und verkaeufer.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Verkaeuferanalyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
P, db1 = V["paare"](), V["db1"]
K = {}
for sz, m0, j in (("ist", 24, 0), ("plan", 36, 1), ("ist", 36, 2), ("fc", 36, 2)):
    for (k, a), d in P[sz].items():
        for m, v in d.items():
            if m0 <= m < m0 + 12:
                x = K.setdefault(k, [[[0.0] * 12 for _ in range(3)] for _ in range(2)])
                x[0][j][m - m0] += v[2]
                x[1][j][m - m0] += db1(v)
zeilen = [[k, S["kunden"][k]["verkaeufer"], S["kunden"][k]["region"], S["kunden"][k]["kg"],
           [[[round(x, 1) for x in r] for r in kz] for kz in K[k]]] for k in sorted(K)]
GR = ["Key Account", "Gebietsverkauf"]
daten = {"rahmen": G["rahmen_daten"](STEM), "ist_bis": 5, "regionen": [x["name"] for x in S["regionen"]],
         "kundengruppen": [x["name"] for x in S["kundengruppen"]], "gruppen": GR, "kunden": [x["name"] for x in S["kunden"]],
         "verkaeufer": [[x["name"], GR.index(x["gruppe"]), x["region"]] for x in S["verkaeufer"]],
         # [kunde, verkäufer, region, kundengruppe, [Umsatz, DB I: [Vorjahr 2026 [12], Plan 2027 [12], Ist/Forecast 2027 [12]]]] in T€
         "zeilen": zeilen}
json.dump(daten, open(os.path.join(HIER, "verkaeufer.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "verkaeufer.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Verkaeufer", "Verkaeufergruppe", "Kunde", "Region", "Kundengruppe", "Monat", "Umsatz_VJ_2026_TEUR", "Umsatz_Plan_2027_TEUR",
                "Umsatz_Ist_FC_2027_TEUR", "DB1_VJ_2026_TEUR", "DB1_Plan_2027_TEUR", "DB1_Ist_FC_2027_TEUR", "Art_2027"])
    c = lambda x: str(x).replace(".", ",")
    for k, vk, r, kg, kz in zeilen:
        for i in range(12):
            w.writerow([S["verkaeufer"][vk]["name"], S["verkaeufer"][vk]["gruppe"], S["kunden"][k]["name"], S["regionen"][r]["name"],
                        S["kundengruppen"][kg]["name"], i + 1, *[c(kz[0][j][i]) for j in range(3)], *[c(kz[1][j][i]) for j in range(3)],
                        "Ist" if i <= 5 else "Forecast"])
for n, kz in ((0, "Umsatz"), (1, "DB I")):
    s = [sum(sum(z[4][n][j][:6]) for z in zeilen) for j in range(3)]
    print(f"{kz}: Jan–Jun Ist {s[2]:.0f}, Plan {s[1]:.0f}, VJ {s[0]:.0f}; Jahr HR {sum(sum(z[4][n][2]) for z in zeilen):.0f}")
mins = min(sum(z[4][1][2][i] for z in zeilen if z[1] == vk) for vk in range(14) for i in range(12))
print("kleinster DB I eines Verkäufers im Monat:", round(mins), "T€")
