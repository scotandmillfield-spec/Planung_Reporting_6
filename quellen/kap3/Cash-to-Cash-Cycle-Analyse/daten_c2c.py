"""Daten für Abb. 3.93 „Cash-to-Cash-Cycle-Analyse“ (Kap. 3.9, Cockpit Leitung operativ).

Cash-to-Cash-Cycle des Cockpit-Basismodells mit Herleitung (über bereich_leitung_b.c2c, Formeln wie kennzahlen()):
Debitorenziel = Ø Forderungen LuL / Umsatz × Kalendertage, Erzeugnisumschlagszeit = Ø Fertigerzeugnisse / variable
Herstellkosten des Absatzes × Tage, Materialumschlagszeit = Ø Roh-, Hilfs- und Betriebsstoffe / Materialaufwand RHB ×
Tage, Kreditorenziel = Ø Verbindlichkeiten LuL / (Materialaufwand × 1,05) × Tage; C2C = Debitorenziel + Erzeugnis- +
Materialumschlagszeit − Kreditorenziel (Ø über die Monatsenden des Zeitraums). Je Jahr 2024–2027 für Januar–Juni und
Gesamtjahr (2027 = Hochrechnung), Plan nur 2027; Tage abgestimmt gerundet (C2C folgt aus den Teilen).
Ausgabe: c2c.json und c2c.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Cash-to-Cash-Cycle-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
c = B["c2c"](M, G)
daten = {"rahmen": G["rahmen_daten"](STEM), "jahre": B["JAHRE"], "teile": c["teile"], "h1": c["h1"]["jahre"], "jahr": c["jahr"]["jahre"]}
json.dump(daten, open(os.path.join(HIER, "c2c.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

d = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "c2c.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Zeitraum", "Jahr", "Szenario", "Kennzahl", "Tage", "Bestand_Durchschnitt_TEUR", "Bezugsgroesse_TEUR", "Kalendertage"])
    for per, name in (("h1", "Januar–Juni"), ("jahr", "Gesamtjahr")):
        for sk in ("ist", "plan"):
            for i, s in enumerate(daten[per][sk]):
                if s is None:
                    continue
                art = "Plan" if sk == "plan" else ("Hochrechnung" if per == "jahr" and i == 3 else "Ist")
                for k, n, vz, _, _ in c["teile"]:
                    w.writerow([name, B["JAHRE"][i], art, n, d(s["werte"][k]), d(s["herleitung"][k][0]), d(s["herleitung"][k][1]), s["tage"]])
                w.writerow([name, B["JAHRE"][i], art, "Cash-to-Cash-Cycle", d(s["werte"]["cash_to_cash"]), "", "", s["tage"]])

for per in ("h1", "jahr"):
    print(per, "C2C Ist", [s["werte"]["cash_to_cash"] for s in daten[per]["ist"]], "Plan 2027", daten[per]["plan"][3]["werte"]["cash_to_cash"])
print("Januar–Juni 2027:", daten["h1"]["ist"][3]["werte"], "Tage im Zeitraum", daten["h1"]["ist"][3]["tage"])
a = M["kennzahlen"]["anker_2027h1"]
assert round(a["cash_to_cash"]["ist"], 1) == daten["h1"]["ist"][3]["werte"]["cash_to_cash"]
assert round(a["debitorenziel"]["ist"], 1) == daten["h1"]["ist"][3]["werte"]["debitorenziel"]
