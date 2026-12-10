"""Daten für Abb. 3.152 „Projektübersicht mit Kontextmenü“ – wie Abb. 3.151, zusätzlich mit geöffnetem Kontextmenü (Kap. 3.9, Cockpit Projekte).

Je Objektprojekt des Basismodells (20 Projekte) die Kennzahlen zum Stichtag 30.06.2027 aus dem Bereichsmodul
Projekte (../_cockpit/bereich_projekte.py): Gesamtwert, DB II laut Forecast, CPI und SPI (Earned Value),
Fertigstellungsgrad, Terminverzug, Fakturierungsgrad, kumulierter Cashflow und Risikoindex (netto/brutto).
Ausgabe: kontextmenue.json und kontextmenue.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projektuebersicht_mit_Kontextmenue"
MENUE = True                  # Kontextmenü eingeschaltet (Abb. 3.151: False)
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
projekte = [B["kurz"](p) for p in PJ["projekte"]]
seiten = {s["nr"]: s["stem"] for s in B["rahmen"](G, STEM)["seiten"]}
daten = {"rahmen": B["rahmen"](G, STEM), "menue": MENUE, "standard": "P2605", "nl": PJ["stamm"]["niederlassungen"],
         "gt": PJ["stamm"]["gebaeudetypen"], "kg": PJ["stamm"]["kundengruppen"], "pl": PJ["stamm"]["projektleiter"],
         "seiten": seiten, "projekte": projekte}
json.dump(daten, open(os.path.join(HIER, "kontextmenue.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

de, dat = B["de"], lambda t: G["datum"](t).strftime("%d.%m.%Y")
with open(os.path.join(HIER, "kontextmenue.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Projekt_Nr", "Projekt", "Niederlassung", "Projektleiter", "Gebaeudetyp", "Kunde", "Auftraggeber", "Status",
                "Auftragswert_TEUR", "Nachtraege_TEUR", "Gesamtwert_TEUR", "DB_II_Forecast_TEUR", "Planwert_PV_TEUR",
                "Fertigstellungswert_EV_TEUR", "Istkosten_AC_TEUR", "CPI", "SPI", "Fertigstellungsgrad",
                "Beginn_Plan", "Beginn_Ist", "Ende_Plan", "Ende_Forecast", "Terminverzug_Tage", "Fakturiert_TEUR",
                "Zahlungen_TEUR", "Cashflow_kumuliert_TEUR", "Risikoindex_brutto", "Risikoindex_netto"])
    for x in projekte:
        w.writerow([x["id"], x["name"], daten["nl"][x["nl"]], x["pl"], daten["gt"][x["gt"]], x["kunde"], x["kg"],
                    {"in Arbeit": "Umsetzung", "abgeschlossen": "erledigt"}[x["status"]], de(x["aw"]), de(x["nt"]),
                    de(x["gw"]), de(x["db2fc"]), de(x["pv"]), de(x["ev"]), de(x["ac"]), de(x["cpi"], 3), de(x["spi"], 3),
                    de(x["fg"], 4), dat(x["bp"]), dat(x["bi"]), dat(x["ep"]), dat(x["ef"]), x["verzug"], de(x["fakt"]),
                    de(x["erhalten"]), de(x["cf"]), x["rb"], x["rn"]])

# Kontrollsummen
lauf = [x for x in projekte if x["status"] == "in Arbeit"]
print(f"{len(projekte)} Projekte, davon {len(lauf)} in Umsetzung; Gesamtwert {sum(x['gw'] for x in projekte):,.0f} T€; "
      f"DB II FC {sum(x['db2fc'] for x in projekte):,.0f} T€, davon negativ {sum(1 for x in projekte if x['db2fc'] < 0)}")
print(f"CPI gesamt {sum(x['ev'] for x in projekte) / sum(x['ac'] for x in projekte):.3f}, SPI gesamt "
      f"{sum(x['ev'] for x in projekte) / sum(x['pv'] for x in projekte):.3f}, Fertigstellung "
      f"{sum(x['leistung'] for x in projekte) / sum(x['gw'] for x in projekte) * 100:.1f} %, Fakturierung "
      f"{sum(x['fakt'] for x in projekte) / sum(x['gw'] for x in projekte) * 100:.1f} %, Cashflow kum. "
      f"{sum(x['cf'] for x in projekte):,.0f} T€, Ø Risikoindex netto {sum(x['rn'] for x in projekte) / len(projekte):.1f}")
