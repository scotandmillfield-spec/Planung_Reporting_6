"""Daten für Abb. 3.104 „Marktwachstum-Marktanteil-Matrix (BCG-Matrix)“ (Kap. 3.9, Cockpit Leitung strategisch).

Je Business Unit (= strategische Geschäftseinheit): Umsatz 2027 (Hochrechnung) und Ziel 2030, Marktwachstum 2027 und
erwartet 2027–2030, eigener und relativer Marktanteil 2027 und Ziel 2030, Marktanteil des stärksten Wettbewerbers.
Alles aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py (`strategie_b()["portfolio"]`; Marktdaten aus dem
Basismodell `strategie.markt`). Trennlinien: relativer Marktanteil 1,0 und umsatzgewichtetes Ø Marktwachstum.
Ausgabe: bcg.json und bcg.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Marktwachstum-Marktanteil-Matrix_BCG-Matrix"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA, SB = SG["strategie_a"](), SG["strategie_b"]()
M = SG["_G"]["modell"]()
KURZ = ["Möbelantriebe", "Klappenantriebe", "Auszugssysteme", "Steuerungsmodule", "Ersatzteile", "Objektprojekte"]
bu = []
for x, b in zip(SB["portfolio"], SA["bu"]):
    bu.append({"key": str(x["bu"]), "id": x["id"], "name": x["name"], "kurz": KURZ[x["bu"]], "gb": b["gb"],
               "u27": x["umsatz_2027"], "u30": x["umsatz_ziel_2030"], "mw27": x["marktwachstum_2027"],
               "mw30": x["marktwachstum_2030"], "ma27": x["marktanteil_2027"], "ma30": x["marktanteil_ziel_2030"],
               "rma27": x["relativer_marktanteil_2027"], "rma30": x["relativer_marktanteil_ziel_2030"],
               "wb": x["anteil_staerkster_wettbewerber"], "vol27": M["strategie"]["markt"][x["bu"]][2027]["marktvolumen"],
               "vol30": x["marktvolumen_2030"]})
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "bu": bu, "gb": [g["name"] for g in M["stamm"]["geschaeftsbereiche"]],
         "mw_mittel": SB["marktwachstum_mittel"]}
json.dump(daten, open(os.path.join(HIER, "bcg.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

dz = lambda v, nk=3: f"{v:.{nk}f}".replace(".", ",")
with open(os.path.join(HIER, "bcg.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Business_Unit", "Geschaeftsbereich", "Stand", "Umsatz_TEUR", "Marktvolumen_TEUR", "Marktwachstum",
                "Marktanteil", "Marktanteil_staerkster_Wettbewerber", "Relativer_Marktanteil"])
    for x in bu:
        w.writerow([x["name"], x["gb"], "Ist 2027 (Hochrechnung)", dz(x["u27"], 1), dz(x["vol27"], 1), dz(x["mw27"], 4), dz(x["ma27"], 4), dz(x["wb"], 4), dz(x["rma27"])])
        w.writerow([x["name"], x["gb"], "Ziel 2030", dz(x["u30"], 1), dz(x["vol30"], 1), dz(x["mw30"], 4), dz(x["ma30"], 4), dz(x["wb"], 4), dz(x["rma30"])])

print("Umsatz 2027 HR", round(sum(x["u27"] for x in bu) / 1000, 1), "Mio. €, Ziel 2030", round(sum(x["u30"] for x in bu) / 1000, 1),
      "· Ø Marktwachstum", daten["mw_mittel"])
for x in bu:
    print(f"  {x['id']:5} {x['kurz']:17} rel. MA {x['rma27']:.2f} → {x['rma30']:.2f}  Wachstum {x['mw27'] * 100:+.1f} → {x['mw30'] * 100:+.1f} %  "
          f"Anteil {x['ma27'] * 100:.1f} → {x['ma30'] * 100:.1f} %")
