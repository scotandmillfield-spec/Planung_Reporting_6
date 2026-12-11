"""Daten für Abb. 3.154 „Projekterfolg“ (Kap. 3.9, Cockpit Projekte).

Je Objektprojekt die Projekterfolgsrechnung (Auftrag, Nachträge, Plan gesamt, Ist bis 30.06.2027, Rest, Forecast)
vom Umsatz bis zum Ergebnis nach kalkulatorischen Zinsen und die Earned-Value-Analyse (Planwert, Fertigstellungswert,
Istkosten, SPI, CPI) aus dem Bereichsmodul Projekte (../_cockpit/bereich_projekte.py).
Ausgabe: projekterfolg.json und projekterfolg.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projekterfolg"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
ZEILEN = ["umsatz", "bestandsveraenderung", "gesamtleistung", "material", "fremdleistung", "rohertrag", "montage", "db1",
          "mgk", "fgk", "db2", "risikovorsorge", "ergebnis_risiko", "zinsen", "ergebnis_zinsen"]
projekte = []
for p in PJ["projekte"]:
    x = B["kurz"](p)
    x["erfolg"] = {z: [round(v, 1) for v in p["erfolg"][z]] for z in ZEILEN}
    x["sv"], x["cv"] = round(p["eva"]["sv"], 1), round(p["eva"]["cv"], 1)
    projekte.append(x)
daten = {"rahmen": B["rahmen"](G, STEM), "standard": "P2605", "nl": PJ["stamm"]["niederlassungen"],
         "gt": PJ["stamm"]["gebaeudetypen"], "zins": PJ["zins"], "zeilen": ZEILEN, "projekte": projekte}
json.dump(daten, open(os.path.join(HIER, "projekterfolg.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
de = B["de"]
with open(os.path.join(HIER, "projekterfolg.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Projekt_Nr", "Projekt", "Zeile", "Auftrag_Plan_TEUR", "Nachtraege_Plan_TEUR", "Plan_gesamt_TEUR",
                "Ist_TEUR", "Rest_TEUR", "Forecast_TEUR"])
    for x in projekte:
        for z in ZEILEN:
            w.writerow([x["id"], x["name"], z] + [de(v) for v in x["erfolg"][z]])
# Kontrollsummen: Summe der Projekte = Business Unit Objektprojekte (DB I Jan–Jun 2027 steht im Start-Cockpit)
p = next(x for x in projekte if x["id"] == "P2605")
e = p["erfolg"]
print(f"P2605: Gesamtleistung Plan {e['gesamtleistung'][2]:.0f}, Ist {e['gesamtleistung'][3]:.0f}, FC {e['gesamtleistung'][5]:.0f}; "
      f"DB I Plan {e['db1'][2]:.0f}, FC {e['db1'][5]:.0f}; DB II Plan {e['db2'][2]:.0f}, FC {e['db2'][5]:.0f}; "
      f"Ergebnis nach Zinsen FC {e['ergebnis_zinsen'][5]:.0f}; PV {p['pv']:.0f}, EV {p['ev']:.0f}, AC {p['ac']:.0f}, "
      f"SPI {p['spi']:.2f}, CPI {p['cpi']:.2f}")
print(f"Alle Projekte: DB I FC {sum(x['erfolg']['db1'][5] for x in projekte):.0f}, DB II FC "
      f"{sum(x['erfolg']['db2'][5] for x in projekte):.0f}, Plan gesamt DB II {sum(x['erfolg']['db2'][2] for x in projekte):.0f} T€")
