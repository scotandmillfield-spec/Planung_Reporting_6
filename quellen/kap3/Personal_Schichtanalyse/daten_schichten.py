"""Daten für Abb. 3.167 „Personal: Schichtanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py, Teil schichten): je Fertigungskostenstelle,
Monat (Januar 2026 – Dezember 2027) und Schicht der Schichtbedarf (Soll = Plan-Anwesenheits- + Plan-Fremdstunden),
die Besetzung (Ist bis Juni 2027, danach Forecast; Anwesenheits- + Fremdstunden), Anzahl Schichten sowie Unter- und
Überschreitungen (mehr als 10 % Abweichung vom Tagesbedarf). Ausgabe: schichten.json und schichten.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Schichtanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
K = M["stamm"]["kostenstellen"]
zeilen = [[z["kst"], z["monat"] - 24, z["schicht"], round(z["soll"]), round(z["ist"]), z["schichten"], z["unter"], z["ueber"]]
          for z in X["schichten"]]
daten = PA["seiten_basis"](M, STEM)
daten.update({"schichtnamen": X["schichtnamen"], "zeilen": zeilen, "toleranz": PA["SCHICHT_TOLERANZ"]})
json.dump(daten, open(os.path.join(HIER, "schichten.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "schichten.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Art", "Kostenstelle", "Schicht", "Soll_Stunden", "Ist_Stunden", "Schichten", "Unterschreitungen", "Ueberschreitungen"])
    for z in zeilen:
        m = z[1] + 24
        w.writerow([2024 + m // 12, m % 12 + 1, "Ist" if m < 42 else "Forecast", K[z[0]]["id"] + " " + K[z[0]]["name"], X["schichtnamen"][z[2]],
                    z[3], z[4], z[5], "" if z[6] is None else z[6], "" if z[7] is None else z[7]])
for j, lo in (("2027", 12), ("2026", 0)):
    x = [z for z in zeilen if lo <= z[1] < lo + 6]
    print(f"Jan–Jun {j}: Soll {sum(z[3] for z in x)} h, Ist {sum(z[4] for z in x)} h, Unter {sum(z[6] for z in x)}, Über {sum(z[7] for z in x)}, "
          f"je Schicht Über {[sum(z[7] for z in x if z[2] == s) for s in range(3)]}")
