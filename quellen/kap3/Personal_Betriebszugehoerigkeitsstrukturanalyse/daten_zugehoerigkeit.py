"""Daten für Abb. 3.175 „Personal: Betriebszugehörigkeitsstrukturanalyse“ (Kap. 3.9, Cockpit Personal).

Einzelsätze der Mitarbeitenden aus dem Cockpit-Basismodell (über bereich_personal_b.personen: alle, die an einem
Stichtag 30.06.2024 … 30.06.2027 im Bestand sind) mit Kostenstelle, Geschlecht, Geburtsjahr, Eintritt, Austritt,
Mitarbeitergruppe, FTE, Beruf, Tätigkeit, Qualifikation. Die Seite rechnet die Betriebszugehörigkeit ((Stichtag − Eintritt) / 365,25 Jahre),
Zugehörigkeitsklassen und die Fortschreibung 2028–2032 (Bestand 30.06.2027 ohne Zugänge, Austritt mit 67 Jahren).
Ausgabe: zugehoerigkeit.json und zugehoerigkeit.csv.
"""
import csv
import datetime as dt
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Betriebszugehoerigkeitsstrukturanalyse"
NAME = "zugehoerigkeit"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
PB = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_b.py"))
M = G["modell"]()
P = PB["personen"](M)
daten = PA["seiten_basis"](M, STEM)
daten.update({"gruppen": PB["GRUPPEN"], "qualifikationen": PB["QUALIFIKATIONEN"], "rentenalter": PB["RENTENALTER"],
              "alter": [[k[0], k[1], k[2]] for k in PB["ALTERSKLASSEN"]],
              "zugehoerigkeit": [[k[0], k[1], k[2]] for k in PB["ZUGEHOERIGKEIT"]],
              "stichtage": [t for _, t in P["stichtage"]], "stichtag": M["zeit"]["stichtag_tag"],
              "personen": P["zeilen"], "berufe": P["berufe"], "taetigkeiten": P["taetigkeiten"]})
json.dump(daten, open(os.path.join(HIER, NAME + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

T0 = dt.date(2024, 1, 1)
datum = lambda t: "" if t is None else (T0 + dt.timedelta(days=t)).strftime("%d.%m.%Y")
K = M["stamm"]["kostenstellen"]
with open(os.path.join(HIER, NAME + ".csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Personalnummer", "Kostenstelle", "Bereich", "Geschlecht", "Geburtsjahr", "Eintritt", "Austritt",
                "Mitarbeitergruppe", "FTE", "Beruf", "Taetigkeit", "Qualifikation"])
    for pid, z in zip(P["ids"], P["zeilen"]):
        w.writerow([pid, f"{K[z[0]]['id']} {K[z[0]]['name']}", K[z[0]]["bereich"], "w" if z[1] else "m", z[2],
                    datum(z[3]), datum(z[4]), PB["GRUPPEN"][z[5]], str(z[6]).replace(".", ","), P["berufe"][z[7]],
                    P["taetigkeiten"][z[8]], PB["QUALIFIKATIONEN"][z[9]]])

st = M["zeit"]["stichtag_tag"]
for j, t in P["stichtage"]:
    akt = [z for z in P["zeilen"] if z[3] <= t and (z[4] is None or z[4] > t)]
    print(f"30.06.{j}: {len(akt)} Köpfe, {sum(z[6] for z in akt):.1f} FTE, Ø Alter {sum(j - z[2] for z in akt) / len(akt):.1f}, "
          f"Ø Betriebszugehörigkeit {sum((t - z[3]) / 365.25 for z in akt) / len(akt):.1f} Jahre, Anteil 60+ "
          f"{sum(1 for z in akt if j - z[2] >= 60) / len(akt) * 100:.1f} %, Frauen {sum(z[1] for z in akt) / len(akt) * 100:.1f} %")
akt = [z for z in P["zeilen"] if z[3] <= st and (z[4] is None or z[4] > st)]
for j in range(2028, 2033):
    print(f"  Fortschreibung 30.06.{j}: {sum(1 for z in akt if j - z[2] < PB['RENTENALTER'])} Köpfe")
