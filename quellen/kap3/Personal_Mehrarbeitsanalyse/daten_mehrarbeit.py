"""Daten für Abb. 3.169 „Personal: Mehrarbeitsanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Cockpit-Basismodell (Personal, Monatswerte je Kostenstelle): Mehrarbeitsstunden, Sollstunden und
Mehrarbeitskosten (Zuschlag 25 %) je Kostenstelle und Monat für Januar 2026 – Dezember 2027 (Ist bis Juni 2027,
danach Forecast) und Plan. Mehrarbeitsquote = Mehrarbeitsstunden / Sollstunden. Ausgabe: mehrarbeit.json/.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Mehrarbeitsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
MS = range(24, 48)
W = PA["monatswerte"](M, ["mehrarbeit", "soll", "kosten_mehrarbeit"], MS, 1)
for sz in W:
    W[sz]["kosten_mehrarbeit"] = [[round(v, 2) for v in r] for r in PA["monatswerte"](M, ["kosten_mehrarbeit"], MS, 2)[sz]["kosten_mehrarbeit"]]
K = M["stamm"]["kostenstellen"]
daten = PA["seiten_basis"](M, STEM)
daten["werte"] = W
json.dump(daten, open(os.path.join(HIER, "mehrarbeit.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "mehrarbeit.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Bereich", "Kostenstelle", "Mehrarbeit_Stunden", "Soll_Stunden", "Mehrarbeitskosten_TEUR"])
    for sz in ("ist", "plan"):
        for i, m in enumerate(MS):
            for ki, k in enumerate(K):
                w.writerow(["Ist/Forecast" if sz == "ist" else "Plan", 2024 + m // 12, m % 12 + 1, ("Ist" if m < 42 else "Forecast") if sz == "ist" else "Plan",
                            k["bereich"], k["id"] + " " + k["name"], dez(W[sz]["mehrarbeit"][ki][i]), dez(W[sz]["soll"][ki][i]), dez(W[sz]["kosten_mehrarbeit"][ki][i])])
for sz, a in (("ist", 12), ("plan", 12), ("ist", 0)):
    s = lambda f: sum(W[sz][f][k][i] for k in range(len(K)) for i in range(a, a + 6))
    print(f"{sz} {'2027' if a else '2026'}: Mehrarbeit {s('mehrarbeit'):.0f} h, Quote {s('mehrarbeit') / s('soll') * 100:.2f} %, Kosten {s('kosten_mehrarbeit'):.0f} T€")
