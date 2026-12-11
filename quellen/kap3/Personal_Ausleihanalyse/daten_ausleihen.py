"""Daten für Abb. 3.166 „Personal: Ausleihanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py, Teil ausleihen): vorübergehende Einsätze
gewerblicher Mitarbeitender in einer anderen Kostenstelle (Januar 2026 – Juni 2027) als Einzelsätze (Monat,
abgebende und aufnehmende Kostenstelle, Arbeitstage, Stunden); dazu Köpfe je Kostenstelle am 01.01. und 30.06.
(2027, 2026) und Sollstunden je FTE für Januar–Juni. Ausgabe: ausleihen.json und ausleihen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Ausleihanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
K, H = M["stamm"]["kostenstellen"], M["personal"]["monate"]
al = [[a["monat"] - 24, a["von"], a["nach"], a["arbeitstage"], a["stunden"]] for a in X["ausleihen"]]
# Köpfe 01.01. = Monatsende Dezember des Vorjahres, 30.06. = Monatsende Juni: [2027 01.01., 2027 30.06., 2026 01.01., 2026 30.06.]
koepfe = [[H["ist"]["kopf"][ki][m] for m in (35, 41, 23, 29)] for ki in range(len(K))]
h_fte = {"2027": round(sum(G["arbeitstage"](m) for m in range(36, 42)) * PA["STUNDEN_TAG"], 1),
         "2026": round(sum(G["arbeitstage"](m) for m in range(24, 30)) * PA["STUNDEN_TAG"], 1)}
daten = PA["seiten_basis"](M, STEM)
daten.update({"ausleihen": al, "koepfe": koepfe, "h_fte": h_fte})
json.dump(daten, open(os.path.join(HIER, "ausleihen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "ausleihen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Ausleihe", "Personalnummer", "Jahr", "Monat", "abgebende_Kostenstelle", "aufnehmende_Kostenstelle", "Beginn", "Ende", "Arbeitstage", "Stunden"])
    for i, a in enumerate(X["ausleihen"]):
        w.writerow([f"A{4001 + i}", a["mitarbeiter"], 2024 + a["monat"] // 12, a["monat"] % 12 + 1, K[a["von"]]["id"] + " " + K[a["von"]]["name"],
                    K[a["nach"]]["id"] + " " + K[a["nach"]]["name"], G["datum"](a["beginn"]).strftime("%d.%m.%Y"),
                    G["datum"](a["ende"]).strftime("%d.%m.%Y"), a["arbeitstage"], str(a["stunden"]).replace(".", ",")])
for j, lo in (("2027", 12), ("2026", 0)):
    x = [a for a in al if lo <= a[0] < lo + 6]
    print(f"Jan–Jun {j}: {len(x)} Ausleihen, {sum(a[4] for a in x):.0f} h = {sum(a[4] for a in x) / h_fte[j]:.1f} FTE, "
          f"Köpfe 01.01. {sum(k[0 if j == '2027' else 2] for k in koepfe)}")
