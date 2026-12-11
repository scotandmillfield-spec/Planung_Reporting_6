"""Daten für Abb. 3.160 „Vollzeitkräfteanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Cockpit-Basismodell und dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py): Bestand (Ist bis
Juni 2027, danach Forecast) und Stellenplan (Soll) in FTE und Köpfen je Kostenstelle × Mitarbeitergruppe × Monat
2026–2027, dazu Teilzeitkräfte am 30.06. und Austritte Januar–Juni je Kostenstelle × Gruppe (2027, 2026).
Ausgabe: vollzeitkraefte.json und vollzeitkraefte.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vollzeitkraefteanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
MS = range(24, 48)
nK, GR = len(M["stamm"]["kostenstellen"]), X["gruppen"]
schnitt = lambda t, nk: [[[round(t[ki][g][m], nk) for m in MS] for g in range(3)] for ki in range(nK)]
daten = PA["seiten_basis"](M, STEM)
daten.update({"gruppen": GR, "ist": {"fte": schnitt(X["bestand"]["fte"], 2), "kopf": schnitt(X["bestand"]["kopf"], 0)},
              "soll": {"fte": schnitt(X["stellenplan"]["fte"], 2), "kopf": schnitt(X["stellenplan"]["kopf"], 0)}})
# Teilzeit am 30.06. und Austritte Jan–Jun: [Teilzeit-Köpfe, Köpfe, Austritte, Köpfe im Zeitraum] je Jahr (2027, 2026)
tag = G["tag"]
struktur = []
for ki in range(nK):
    zeile = []
    for g in GR:
        w = []
        for m0, m1 in ((36, 41), (24, 29)):
            a0, a1 = tag(G["monatserster"](m0)), tag(G["monatsende"](m1))
            mit = [x for x in M["personal"]["mitarbeitende"] if x["kst"] == ki and x["typ"] == g]
            akt = [x for x in mit if PA["aktiv"](x, a1)]
            w += [sum(1 for x in akt if x["fte"] < 1), len(akt),
                  sum(1 for x in mit if x["austritt"] is not None and a0 <= x["austritt"] <= a1),
                  sum(1 for x in mit if x["eintritt"] <= a1 and (x["austritt"] is None or x["austritt"] > a0))]
        zeile.append(w)
    struktur.append(zeile)
daten["struktur"] = struktur
json.dump(daten, open(os.path.join(HIER, "vollzeitkraefte.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
dez = lambda v: str(v).replace(".", ",")
K = M["stamm"]["kostenstellen"]
with open(os.path.join(HIER, "vollzeitkraefte.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Art", "Bereich", "Kostenstelle", "Mitarbeitergruppe", "FTE", "Koepfe", "Soll_FTE", "Soll_Koepfe"])
    for i, m in enumerate(MS):
        for ki, k in enumerate(K):
            for g, gn in enumerate(GR):
                w.writerow([2024 + m // 12, m % 12 + 1, "Ist" if m < 42 else "Forecast", k["bereich"], k["id"] + " " + k["name"], gn,
                            dez(daten["ist"]["fte"][ki][g][i]), daten["ist"]["kopf"][ki][g][i],
                            dez(daten["soll"]["fte"][ki][g][i]), daten["soll"]["kopf"][ki][g][i]])
s = lambda t, i: sum(t[ki][g][i] for ki in range(nK) for g in range(3))
print(f"FTE 30.06.2027 {s(daten['ist']['fte'], 17):.1f} (Soll {s(daten['soll']['fte'], 17):.1f}), Köpfe {s(daten['ist']['kopf'], 17)}; "
      f"Ø FTE Jan–Jun {sum(s(daten['ist']['fte'], i) for i in range(12, 18)) / 6:.1f} (Soll "
      f"{sum(s(daten['soll']['fte'], i) for i in range(12, 18)) / 6:.1f}, VJ {sum(s(daten['ist']['fte'], i) for i in range(0, 6)) / 6:.1f}); "
      f"Dez FC {s(daten['ist']['fte'], 23):.1f}; Teilzeit {sum(z[g][0] for z in struktur for g in range(3))}/"
      f"{sum(z[g][1] for z in struktur for g in range(3))}; Austritte {sum(z[g][2] for z in struktur for g in range(3))}")
