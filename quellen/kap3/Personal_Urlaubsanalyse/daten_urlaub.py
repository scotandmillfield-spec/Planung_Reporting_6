"""Daten für Abb. 3.170 „Personal: Urlaubsanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py, Funktion urlaub_a): Urlaubskonten 2027 der am
30.06.2027 Beschäftigten in Vollzeittagen (Resturlaub 2026, Anspruch 2027, genommen Januar–Juni, beantragt Juli–
Dezember; erfundene Personalnummern) sowie Urlaubstage je Kostenstelle und Monat aus dem Basismodell (Stunden / 7,6;
Ist bis Juni 2027, danach Forecast, Plan, Vorjahr). Ausgabe: urlaub.json und urlaub.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Urlaubsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
U = PA["urlaub_a"](M)
H = M["personal"]["monate"]
K = M["stamm"]["kostenstellen"]
tage = lambda sz, ki, m: round(H[sz]["urlaub"][ki][m] / PA["STUNDEN_TAG"], 1)
monate = {sz: [[tage(sz, ki, m) for m in range(24, 48)] for ki in range(len(K))] for sz in ("ist", "plan")}
konten = [[p["id"], p["kst"], p["beruf"], p["rest"], p["anspruch"], p["genommen"], p["beantragt"]] for p in U]
daten = PA["seiten_basis"](M, STEM)
daten.update({"konten": konten, "monate": monate, "ziel": 0.50, "personen_bis": PA["PERSONEN_BIS_KOEPFE"]})
json.dump(daten, open(os.path.join(HIER, "urlaub.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "urlaub.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Personalnummer", "Bereich", "Kostenstelle", "Beruf", "Resturlaub_2026", "Anspruch_2027", "genommen_Jan_Jun", "beantragt_Jul_Dez"])
    for k in konten:
        w.writerow([k[0], K[k[1]]["bereich"], K[k[1]]["id"] + " " + K[k[1]]["name"], k[2], k[3], k[4], k[5], k[6]])
s = lambda i: sum(k[i] for k in konten)
print(f"{len(konten)} Konten: Rest {s(3)}, Anspruch {s(4)}, genommen {s(5)} (Basismodell Jan–Jun {sum(monate['ist'][k][i] for k in range(len(K)) for i in range(12, 18)):.0f} Tage), "
      f"beantragt {s(6)}, Verplanungsquote {(s(5) + s(6)) / (s(3) + s(4)) * 100:.1f} %; JSON {os.path.getsize(os.path.join(HIER, 'urlaub.json')) // 1024} KB")
