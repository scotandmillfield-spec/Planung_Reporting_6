"""Daten für Abb. 3.145 „Einkauf: Konditionenanalyse“ (Kap. 3.9, Cockpit Einkauf).

Verhandlungsbasis, EK-Netto (nach Saving), Skonto, Bonus und EK-NN (T€) je Lieferant und Monat Januar–Juni für
Ist 2027, Plan 2027 und Vorjahr 2026 aus dem Cockpit-Basismodell (../_cockpit/cockpit_modell.py) über das
Bereichsmodul Einkauf (../_cockpit/bereich_einkauf_a.py). Konditionen der Lieferanten (Skonto, Bonus,
Zahlungsziel) aus den Stammdaten. Einsparung gesamt = Verhandlungsbasis − EK-NN = Saving + Skonto + Bonus.
Ausgabe: konditionen.json und konditionen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Konditionenanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
L = S["lieferanten"]
SZ = ["ist", "plan", "vj"]

agg = {}
for s, sz in enumerate(SZ):
    for z in EA["zeilen"](M, X, sz, range(36, 42)):
        x = agg.setdefault((s, z[1] % 12, z[2]), [0.0] * 5)
        for j, c in enumerate((5, 6, 7, 8, 9)):
            x[j] += z[c]
zeilen = [[s, m, li, *[round(v, 3) for v in x]] for (s, m, li), x in sorted(agg.items())]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "saving_ziel": M["kennzahlen"]["ziele_2027"]["saving_quote"],
    "wg": [w["name"] for w in S["warengruppen"]],
    "lieferanten": [[l["name"], l["wg"], l["einkaeufer"], l["land"], l["skonto"], l["bonus"], l["zahlungsziel"]] for l in L],
    "einkaeufer": [b["name"] for b in S["einkaeufer"]], "laender": [x["name"] for x in S["laender"]],
    "zeilen": zeilen,      # [Szenario 0 Ist | 1 Plan | 2 VJ, Monat 0–5, Lieferant, Verhandlungsbasis, EK-Netto, Skonto, Bonus, EK-NN]
}
json.dump(daten, open(os.path.join(HIER, "konditionen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
NAME = ["Ist 2027", "Plan 2027", "Ist 2026"]
with open(os.path.join(HIER, "konditionen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Monat", "Lieferant", "Warengruppe", "Einkaeufer", "Verhandlungsbasis_TEUR", "EK_Netto_TEUR", "Skonto_TEUR", "Bonus_TEUR", "EK_NN_TEUR"])
    for s, m, li, *v in zeilen:
        w.writerow([NAME[s], m + 1, L[li]["name"], S["warengruppen"][L[li]["wg"]]["name"], S["einkaeufer"][L[li]["einkaeufer"]]["name"],
                    *[str(x).replace(".", ",") for x in v]])
for s in range(3):
    t = [sum(z[3 + j] for z in zeilen if z[0] == s) for j in range(5)]
    print(f"{NAME[s]} Jan–Jun: VB {t[0]:,.0f}, Saving {t[0] - t[1]:,.0f} ({(t[0] - t[1]) / t[0] * 100:.2f} %), EK-Netto {t[1]:,.0f}, "
          f"Skonto {t[2]:,.0f} ({t[2] / t[0] * 100:.2f} %), Bonus {t[3]:,.0f} ({t[3] / t[0] * 100:.2f} %), EK-NN {t[4]:,.0f}, "
          f"Einsparung {t[0] - t[4]:,.0f} ({(t[0] - t[4]) / t[0] * 100:.2f} %)")
