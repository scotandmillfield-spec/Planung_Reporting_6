"""Daten für Abb. 3.155 „Projekttermine“ (Kap. 3.9, Cockpit Projekte).

Für alle Objektprojekte (Tabelle: die 2027 laufenden, Terminplan: jedes Projekt, auch per Absprung): Montagestunden (Soll der erbrachten Leistung, Ist), Beginn und Ende laut Plan
und Ist/Forecast sowie der Terminplan mit neun Vorgängen (Plan, Ist/Forecast, Fertigstellung) aus dem Bereichsmodul
Projekte (../_cockpit/bereich_projekte.py). Ausgabe: projekttermine.json und projekttermine.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projekttermine"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
projekte = []
for p in PJ["projekte"]:
    x = B["kurz"](p)
    x.update({"h_soll": round(p["stunden"]["soll"]), "h_ist": round(p["stunden"]["ist"]),
              "h_plan": round(p["stunden"]["plan"]), "termine": p["termine"]})
    projekte.append(x)
daten = {"rahmen": B["rahmen"](G, STEM), "standard": "P2605", "stichtag": M["zeit"]["stichtag_tag"],
         "nl": PJ["stamm"]["niederlassungen"], "pl": sorted({x["pl"] for x in projekte if x["laufend"]}, key=lambda n: n.split()[-1]),
         "gt": PJ["stamm"]["gebaeudetypen"], "projekte": projekte}
json.dump(daten, open(os.path.join(HIER, "projekttermine.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
dat = lambda t: G["datum"](t).strftime("%d.%m.%Y")
with open(os.path.join(HIER, "projekttermine.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Projekt_Nr", "Projekt", "Vorgang", "Ebene", "Plan_Beginn", "Plan_Ende", "Ist_Beginn", "Ende_Forecast_bzw_Ist",
                "Arbeitstage_Plan", "Arbeitstage_Forecast", "Fertig_Prozent", "Montagestunden_Soll", "Montagestunden_Ist"])
    for x in projekte:
        w.writerow([x["id"], x["name"], "Projekt gesamt", 0, dat(x["bp"]), dat(x["ep"]), dat(x["bi"]), dat(x["ef"]), "", "",
                    round(x["fg"] * 100), x["h_soll"], x["h_ist"]])
        for t in x["termine"]:
            w.writerow([x["id"], x["name"], t["vorgang"], t["ebene"] + 1, dat(t["plan_von"]), dat(t["plan_bis"]),
                        dat(t["ist_von"]), dat(t["fc_bis"]), t["arbeitstage_plan"], t["arbeitstage_fc"],
                        round(t["fertig"] * 100), "", ""])
lauf = [x for x in projekte if x["laufend"]]
print(f"{len(lauf)} Projekte 2027 laufend; Ø Terminverzug {sum(x['verzug'] for x in lauf) / len(lauf):.1f} Tage "
      f"(Anker 31,8); Montagestunden Soll {sum(x['h_soll'] for x in lauf):,} / Ist {sum(x['h_ist'] for x in lauf):,}")
p = next(x for x in projekte if x["id"] == "P2605")
print("P2605:", dat(p["bp"]), dat(p["ep"]), dat(p["bi"]), dat(p["ef"]), [(t["vorgang"][:12], round(t["fertig"] * 100)) for t in p["termine"]])
