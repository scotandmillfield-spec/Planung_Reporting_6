"""Daten für Abb. 3.86 „Business-Unit-Analyse“ (Kap. 3.9, Cockpit Leitung operativ) – DB-Rechnung je Business Unit.

Deckungsbeitragsrechnung (Gesamtkostenverfahren) des Cockpit-Basismodells je Business Unit (0–5, 6 = Zentrale ohne
Business Unit), Zeile und Monat: „hr“ 2027 (Januar–Juni Ist, Juli–Dezember Forecast), „plan“ 2027, „vj“ Ist 2026.
Schema (bereich_leitung_a.DB_SCHEMA): Gesamtleistung − Skonti − Boni − Ausgangsfrachten = Nettoleistung − Material −
Fremdleistungen = Rohertrag − variable Fertigungskosten = DB I − Material- und Fertigungsgemeinkosten = DB II −
Verwaltungs- und Vertriebsgemeinkosten = DB III (Ergebnis Business Unit) − zentrale Kosten + sonstige betriebliche
Erträge = Betriebsergebnis. Ausgabe: bu.json und bu.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Business-Unit-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_a.py"))
BU = [b["name"] for b in M["stamm"]["business_units"]] + ["Zentrale (ohne Business Unit)"]
BU_ID = [b["id"] for b in M["stamm"]["business_units"]] + ["ohne BU"]
SCHEMA = B["DB_SCHEMA"]
DB = B["db_jahr"](M)
werte = {sz: [[[round(v, 1) for v in DB[sz][b][zl]] for zl, *_ in SCHEMA] for b in range(7)] for sz in DB}
daten = {"rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5, "bu": BU, "bu_id": BU_ID,
         "schema": [list(z) for z in SCHEMA], "werte": werte}
json.dump(daten, open(os.path.join(HIER, "bu.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "bu.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Business_Unit"] + [z[1].replace(" ", "_") + "_TEUR" for z in SCHEMA])
    for sz in ("hr", "plan", "vj"):
        for i in range(12):
            art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
            for b in range(7):
                w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, BU[b]] +
                           [str(werte[sz][b][j][i]).replace(".", ",") for j in range(len(SCHEMA))])

s = lambda sz, j, bs=range(7): sum(werte[sz][b][j][i] for b in bs for i in range(6))
print("Januar–Juni 2027, Unternehmen (Mio. €): Ist | Plan | Vorjahr")
for j, z in enumerate(SCHEMA):
    print(f"  {z[1]:34s} {s('hr', j) / 1000:8.1f} {s('plan', j) / 1000:8.1f} {s('vj', j) / 1000:8.1f}")
print("Je Business Unit Ist: Gesamtleistung | DB I | DB-I-Quote | DB III")
for b in range(7):
    print(f"  {BU_ID[b]:8s} {s('hr', 0, [b]) / 1000:7.1f} {s('hr', 9, [b]) / 1000:6.1f} {s('hr', 9, [b]) / s('hr', 0, [b]) * 100:6.1f} % {s('hr', 15, [b]) / 1000:6.1f}")
print(f"  DB-I-Quote {s('hr', 9) / s('hr', 0) * 100:.1f} % (Plan {s('plan', 9) / s('plan', 0) * 100:.1f}, VJ {s('vj', 9) / s('vj', 0) * 100:.1f}); "
      f"DB-III-Quote {s('hr', 15) / s('hr', 0) * 100:.1f} % (Plan {s('plan', 15) / s('plan', 0) * 100:.1f}, VJ {s('vj', 15) / s('vj', 0) * 100:.1f})")
# Rechenprobe des Schemas
for sz in werte:
    for b in range(7):
        for i in range(12):
            v = {z[0]: werte[sz][b][j][i] for j, z in enumerate(SCHEMA)}
            assert abs(v["gesamtleistung"] - v["skonti"] - v["boni"] - v["ausgangsfrachten"] - v["nettoleistung"]) < 0.25
            assert abs(v["db1"] - v["mgk"] - v["fgk"] - v["db2"]) < 0.25
            assert abs(v["db3"] - v["zentrale_kosten"] + v["sonstige_ertraege"] - v["betriebsergebnis"]) < 0.25
