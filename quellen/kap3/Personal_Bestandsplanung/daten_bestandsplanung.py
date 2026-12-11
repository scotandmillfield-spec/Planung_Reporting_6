"""Daten für Abb. 3.162 „Personal: Bestandsplanung“ (Kap. 3.9, Cockpit Personal).

Aus dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py, Teil bestandsplanung): je Kostenstelle FTE-Bestand
01.01.2027, planmäßige und unplanmäßige Abgänge, planmäßige Zugänge und Ersatz (jeweils Ist Januar–Juni und Erwartung
Juli–Dezember), Bestand 30.06., Plan-Bestand 31.12.2027 (= Forecast des Basismodells) und Mehrarbeit als FTE; für
Kostenstellen bis 10 Köpfe zusätzlich die Personenebene (erfundene Personalnummern). Ausgabe: bestandsplanung.json/.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Bestandsplanung"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
K = M["stamm"]["kostenstellen"]
F = ["bestand_0101", "abgang_plan_ist", "abgang_plan_fc", "abgang_unplan_ist", "abgang_unplan_fc", "zugang_plan_ist",
     "zugang_plan_fc", "zugang_ersatz_ist", "zugang_ersatz_fc", "bestand_3006", "bestand_3112", "mehrarbeit_fte_ist", "mehrarbeit_fte"]
plan = [[b[f] for f in F] for b in X["bestandsplanung"]]
personen = []
for ki, pz in enumerate(X["bestandsplanung_personen"]):
    if pz is None:
        personen.append(None)
        continue
    z = []
    for p in pz:
        ist_ab = 0.0 if p["erwartung"] else p["abgang_plan"]
        b3006 = round(p["fte_0101"] + ist_ab + p["abgang_unplan"] + p["zugang_plan"] + p["zugang_ersatz"], 2)
        z.append([p["id"], p["beruf"], p["fte_0101"], p["abgang_plan"], p["abgang_unplan"], p["zugang_plan"],
                  p["zugang_ersatz"], b3006, p["hinweis"]])
    personen.append(z)
    b = X["bestandsplanung"][ki]
    s = lambda i: sum(x[i] for x in z)
    assert abs(s(2) - b["bestand_0101"]) < 0.02 and abs(s(7) - b["bestand_3006"]) < 0.02, (K[ki]["id"], s(2), s(7), b)
daten = PA["seiten_basis"](M, STEM)
daten.update({"felder": F, "plan": plan, "personen": personen})
json.dump(daten, open(os.path.join(HIER, "bestandsplanung.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "bestandsplanung.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Bereich", "Kostenstelle"] + F)
    for ki, k in enumerate(K):
        w.writerow([k["bereich"], k["id"] + " " + k["name"]] + [dez(v) for v in plan[ki]])
    w.writerow([])
    w.writerow(["Kostenstelle", "Personalnummer", "Beruf", "FTE_0101", "Abgang_planmaessig", "Abgang_unplanmaessig",
                "Zugang_planmaessig", "Zugang_Ersatz", "FTE_3006", "Hinweis"])
    for ki, z in enumerate(personen):
        for p in z or []:
            w.writerow([K[ki]["id"] + " " + K[ki]["name"]] + [dez(v) for v in p])
s = lambda i: sum(r[i] for r in plan)
print("Unternehmen 2027 (FTE): " + ", ".join(f"{f} {s(i):.1f}" for i, f in enumerate(F)))
print("Personenebene für:", [K[ki]["id"] for ki, z in enumerate(personen) if z], "Zeilen", [len(z) for z in personen if z])
