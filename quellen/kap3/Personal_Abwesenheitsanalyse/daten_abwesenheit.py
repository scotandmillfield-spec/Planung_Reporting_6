"""Daten für Abb. 3.171 „Personal: Abwesenheitsanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Cockpit-Basismodell (Personal, Monatswerte je Kostenstelle): Soll-, Krankheits-, Urlaubs- und sonstige
Abwesenheitsstunden je Kostenstelle und Monat für Januar 2026 – Dezember 2027 (Ist bis Juni 2027, danach Forecast)
und Plan. Krankenquote = Krankheits- / Sollstunden, Abwesenheitsquote = (Krankheit + Urlaub + Sonstiges) / Sollstunden.
Ausgabe: abwesenheit.json und abwesenheit.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Abwesenheitsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
MS = range(24, 48)
F = ["soll", "krank", "urlaub", "sonstige"]
W = PA["monatswerte"](M, F, MS, 1)
K = M["stamm"]["kostenstellen"]
daten = PA["seiten_basis"](M, STEM)
daten.update({"werte": W, "h_fte": round(sum(G["arbeitstage"](m) for m in range(36, 42)) * PA["STUNDEN_TAG"], 1)})
json.dump(daten, open(os.path.join(HIER, "abwesenheit.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "abwesenheit.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Bereich", "Kostenstelle", "Soll_Stunden", "Krankheit_Stunden", "Urlaub_Stunden", "Sonstige_Stunden"])
    for sz in ("ist", "plan"):
        for i, m in enumerate(MS):
            for ki, k in enumerate(K):
                w.writerow(["Ist/Forecast" if sz == "ist" else "Plan", 2024 + m // 12, m % 12 + 1, ("Ist" if m < 42 else "Forecast") if sz == "ist" else "Plan",
                            k["bereich"], k["id"] + " " + k["name"]] + [dez(W[sz][f][ki][i]) for f in F])
for sz, a in (("ist", 12), ("plan", 12), ("ist", 0)):
    s = lambda f: sum(W[sz][f][k][i] for k in range(len(K)) for i in range(a, a + 6))
    print(f"{sz} {'2027' if a else '2026'}: Krankenquote {s('krank') / s('soll') * 100:.2f} %, Abwesenheitsquote {(s('krank') + s('urlaub') + s('sonstige')) / s('soll') * 100:.2f} %")
