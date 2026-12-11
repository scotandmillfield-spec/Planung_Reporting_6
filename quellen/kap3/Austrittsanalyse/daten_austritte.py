"""Daten für Abb. 3.161 „Austrittsanalyse“ (Kap. 3.9, Cockpit Personal).

Aus den Einzelsätzen der Mitarbeitenden des Cockpit-Basismodells: Austritte Januar 2026 – Juni 2027 als Einzelsätze
(Monat, Kostenstelle, Mitarbeitergruppe, Austrittsgrund), Köpfe im Zeitraum Januar–Juni je Kostenstelle × Gruppe
(2027, 2026) sowie Krankheits- und Sollstunden je Kostenstelle (Januar–Juni 2027, 2026).
Ausgabe: austritte.json und austritte.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Austrittsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
K, MA, H = M["stamm"]["kostenstellen"], M["personal"]["mitarbeitende"], M["personal"]["monate"]
GR = X["gruppen"]
GRUENDE = ["Kündigung Arbeitnehmer", "Kündigung Arbeitgeber", "Rente", "Befristung", "Sonstige"]
tag = G["tag"]
a0, a1 = tag(G["monatserster"](24)), tag(G["monatsende"](41))
aus = sorted([G["monat_von_tag"](x["austritt"]) - 24, x["kst"], GR.index(x["typ"]), GRUENDE.index(x["austrittsgrund"])]
             for x in MA if x["austritt"] is not None and a0 <= x["austritt"] <= a1)
koepfe = []
for ki in range(len(K)):
    z = []
    for g in GR:
        w = []
        for m0, m1 in ((36, 41), (24, 29)):
            b0, b1 = tag(G["monatserster"](m0)), tag(G["monatsende"](m1))
            w.append(sum(1 for x in MA if x["kst"] == ki and x["typ"] == g and x["eintritt"] <= b1 and
                         (x["austritt"] is None or x["austritt"] > b0)))
        z.append(w)
    koepfe.append(z)
hs = lambda f, ki, ms: round(sum(H["ist"][f][ki][m] for m in ms), 0)
krank = [[hs("krank", ki, range(36, 42)), hs("soll", ki, range(36, 42)), hs("krank", ki, range(24, 30)), hs("soll", ki, range(24, 30))]
         for ki in range(len(K))]
daten = PA["seiten_basis"](M, STEM)
daten.update({"gruppen": GR, "gruende": GRUENDE, "austritte": aus, "koepfe": koepfe, "krank": krank,
              "ziele": {k: M["kennzahlen"]["ziele_2027"][k] for k in ("fluktuationsquote", "austrittsquote")}})
json.dump(daten, open(os.path.join(HIER, "austritte.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "austritte.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Bereich", "Kostenstelle", "Mitarbeitergruppe", "Austrittsgrund"])
    for m, ki, g, gr in aus:
        w.writerow([2026 + m // 12, m % 12 + 1, K[ki]["bereich"], K[ki]["id"] + " " + K[ki]["name"], GR[g], GRUENDE[gr]])
for name, lo in (("2027", 12), ("2026", 0)):
    a = [x for x in aus if lo <= x[0] < lo + 6]
    kq = sum(z[g][0 if lo else 1] for z in koepfe for g in range(3))
    print(f"Jan–Jun {name}: Austritte {len(a)} ({len(a) / kq * 100:.1f} %), Kündigungen AN {sum(1 for x in a if x[3] == 0)} "
          f"({sum(1 for x in a if x[3] == 0) / kq * 100:.1f} %), Köpfe im Zeitraum {kq}, nach Grund "
          f"{[sum(1 for x in a if x[3] == i) for i in range(5)]}")
