"""Daten für Abb. 3.153 „Projektinformationen/Kommentare/Maßnahmen“ (Kap. 3.9, Cockpit Projekte).

Je Objektprojekt: Kennzahlen zum Stichtag (wie Abb. 3.151), Stammdaten des Auftrags, Kunde, Verantwortliche,
Termine (Plan, Forecast, Ist), Kommentar des Projektcontrollings und Maßnahmen mit Ticket – alles aus dem
Bereichsmodul Projekte (../_cockpit/bereich_projekte.py). Ausgabe: projektinfo.json und projektinfo.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projektinformationen-Kommentare-Massnahmen"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
projekte = []
for p in PJ["projekte"]:
    x = B["kurz"](p)
    x.update({"info": p["info"], "kommentar": p["kommentar"], "massnahmen": p["massnahmen"]})
    projekte.append(x)
daten = {"rahmen": B["rahmen"](G, STEM), "standard": "P2605", "stichtag": M["zeit"]["stichtag_tag"],
         "nl": PJ["stamm"]["niederlassungen"], "gt": PJ["stamm"]["gebaeudetypen"], "projekte": projekte}
json.dump(daten, open(os.path.join(HIER, "projektinfo.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
with open(os.path.join(HIER, "projektinfo.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Projekt_Nr", "Projekt", "Satzart", "Ticket", "Text", "Verantwortlich", "Termin", "Status"])
    for x in projekte:
        for s in x["kommentar"]:
            w.writerow([x["id"], x["name"], "Kommentar", "", s, x["info"]["projektcontroller"], "06/2027", ""])
        for m in x["massnahmen"]:
            w.writerow([x["id"], x["name"], "Maßnahme", m["ticket"], m["text"], m["wer"], m["termin"], m["status"]])
print(f"{len(projekte)} Projekte, {sum(len(x['massnahmen']) for x in projekte)} Maßnahmen, davon offen "
      f"{sum(1 for x in projekte for m in x['massnahmen'] if m['status'] == 'offen')}; Standardprojekt P2605: "
      f"{len(projekte[14]['massnahmen'])} Maßnahmen, Verzug {projekte[14]['verzug']} Tage")
