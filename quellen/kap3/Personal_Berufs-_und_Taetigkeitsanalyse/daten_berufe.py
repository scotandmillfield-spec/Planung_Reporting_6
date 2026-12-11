"""Daten für Abb. 3.176 „Personal: Berufs- und Tätigkeitsanalyse“ (Kap. 3.9, Cockpit Personal).

Einzelsätze der Mitarbeitenden (bereich_personal_b.personen) für Bestand an den Stichtagen 30.06.2024 … 30.06.2027
nach Beruf, Tätigkeit und Mitarbeitergruppe; dazu je Kostenstelle × Mitarbeitergruppe der Forecast-Bestand
31.12.2027 und der Stellenplan 31.12.2027 (bereich_personal_a: bestand, stellenplan; FTE und Köpfe) sowie der
Plan-Neubestand 2028 je Kostenstelle in FTE (bereich_personal_a: bedarfsplanung, wie Abb. 3.163).
Ausgabe: berufe.json und berufe.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Berufs-_und_Taetigkeitsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
PB = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_b.py"))
M = G["modell"]()
X = PA["personal_a"](M)
P = PB["personen"](M)
nK = len(M["stamm"]["kostenstellen"])
z = lambda t, nk: [[round(t[ki][g][47], nk) for g in range(3)] for ki in range(nK)]
daten = PA["seiten_basis"](M, STEM)
daten.update({"gruppen": PB["GRUPPEN"], "qualifikationen": PB["QUALIFIKATIONEN"],
              "stichtage": [t for _, t in P["stichtage"]], "jahre": [j for j, _ in P["stichtage"]],
              "personen": P["zeilen"], "berufe": P["berufe"], "taetigkeiten": P["taetigkeiten"],
              "fc": {"fte": z(X["bestand"]["fte"], 2), "kopf": z(X["bestand"]["kopf"], 0)},
              "soll": {"fte": z(X["stellenplan"]["fte"], 2), "kopf": z(X["stellenplan"]["kopf"], 0)},
              "bedarf2028": [round(b["plan_neubestand"], 2) for b in X["bedarfsplanung"]]})
json.dump(daten, open(os.path.join(HIER, "berufe.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

K = M["stamm"]["kostenstellen"]
d = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "berufe.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Satzart", "Personalnummer", "Kostenstelle", "Mitarbeitergruppe", "Beruf", "Taetigkeit", "Qualifikation",
                "FTE", "Eintritt_Tag", "Austritt_Tag", "FTE_FC_31122027", "Koepfe_FC_31122027", "FTE_Stellenplan_31122027",
                "Koepfe_Stellenplan_31122027", "FTE_Plan_Neubestand_2028"])
    for pid, p in zip(P["ids"], P["zeilen"]):
        w.writerow(["Person", pid, f"{K[p[0]]['id']} {K[p[0]]['name']}", PB["GRUPPEN"][p[5]], P["berufe"][p[7]],
                    P["taetigkeiten"][p[8]], PB["QUALIFIKATIONEN"][p[9]], d(p[6]), p[3], "" if p[4] is None else p[4]] + [""] * 5)
    for ki in range(nK):
        for g in range(3):
            w.writerow(["Plan", "", f"{K[ki]['id']} {K[ki]['name']}", PB["GRUPPEN"][g]] + [""] * 6 +
                       [d(daten["fc"]["fte"][ki][g]), daten["fc"]["kopf"][ki][g], d(daten["soll"]["fte"][ki][g]),
                        daten["soll"]["kopf"][ki][g], d(daten["bedarf2028"][ki]) if g == 0 else ""])
print("FC 31.12.2027", round(sum(sum(r) for r in daten["fc"]["fte"]), 1), "FTE; Stellenplan", round(sum(sum(r) for r in daten["soll"]["fte"]), 1),
      "; Plan-Neubestand 2028", round(sum(daten["bedarf2028"]), 1))
