"""Daten für Abb. 3.157 „Projekt-Risiken“ (Kap. 3.9, Cockpit Projekte).

Je Objektprojekt die Risiken des Basismodells (Kategorie, Ausmaß 1–5, Eintrittswahrscheinlichkeit 1–5,
Risikoindex brutto = Ausmaß × Eintritt, Index netto) mit Ursache, Strategie der Risikobehandlung (wie Abb. 3.9.8.b),
Maßnahme, Verantwortung, Lage nach der Maßnahme und Schadenserwartung aus dem Bereichsmodul Projekte
(../_cockpit/bereich_projekte.py). Ausgabe: projektrisiken.json und projektrisiken.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projekt-Risiken"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
projekte = []
for p in PJ["projekte"]:
    k = B["kurz"](p)
    projekte.append({"id": p["id"], "name": p["name"], "status": p["status"], "nl": p["nl"], "pl": p["pl"], "fg": k["fg"],
                     "rb": k["rb"], "rn": k["rn"], "risiken": sorted(p["risiken"], key=lambda r: r["kategorie"])})
daten = {"rahmen": B["rahmen"](G, STEM), "standard": "P2605", "kategorien": PJ["stamm"]["risikokategorien"],
         "nl": PJ["stamm"]["niederlassungen"], "risiko_p": {str(k): v for k, v in PJ["stamm"]["risiko_p"].items()},
         "projekte": projekte}
json.dump(daten, open(os.path.join(HIER, "projektrisiken.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
de = B["de"]
with open(os.path.join(HIER, "projektrisiken.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Projekt_Nr", "Projekt", "Risiko", "Risikoart", "Auspraegung", "Ursache_Wirkung", "Ausmass_brutto",
                "Eintritt_brutto", "Index_brutto", "Strategie", "Massnahme", "Verantwortlich", "Ausmass_netto",
                "Eintritt_netto", "Index_netto", "Schaden_brutto_TEUR", "Schaden_netto_TEUR", "Erwartungswert_brutto_TEUR",
                "Erwartungswert_netto_TEUR"])
    for x in projekte:
        for r in x["risiken"]:
            w.writerow([x["id"], x["name"], daten["kategorien"][r["kategorie"]], r["art"], r["auspraegung"], r["ursache"],
                        r["ausmass"], r["eintritt"], r["index_brutto"], r["strategie"], r["massnahme"], r["verantwortlich"],
                        de(r["ausmass_netto"], 2), de(r["eintritt_netto"], 2), r["index_netto"], de(r["schaden_brutto"]),
                        de(r["schaden_netto"]), de(r["ew_brutto"]), de(r["ew_netto"])])
lauf = [x for x in projekte if x["status"] == "in Arbeit" or x["id"] in ("P2601", "P2603")]
print(f"{sum(len(x['risiken']) for x in projekte)} Risiken in {len(projekte)} Projekten; P2605: brutto "
      f"{projekte[14]['rb']}, netto {projekte[14]['rn']}; max. Risiken je Projekt {max(len(x['risiken']) for x in projekte)}")
for r in projekte[14]["risiken"]:
    print("  ", daten["kategorien"][r["kategorie"]], r["ausmass"], r["eintritt"], r["index_brutto"], "→", r["index_netto"],
          r["strategie"], r["ausmass_netto"], r["eintritt_netto"])
