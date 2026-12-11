"""Daten für Abb. 3.92 „Working-Capital-Management-Analyse“ (Kap. 3.9, Cockpit Leitung operativ).

Neun Kennzahlen 2024–2027 aus dem Cockpit-Basismodell (über bereich_leitung_b.finanzkennzahlen): betriebliches
Umlaufvermögen (Vorräte + Forderungen LuL, wie im betriebsnotwendigen Vermögen des ROI), Net Working Capital
(Vorräte + Forderungen LuL − Verbindlichkeiten LuL − erhaltene Anzahlungen), Cash-to-Cash-Cycle, Vorräte,
Erzeugnis- und Materialumschlagszeit, Forderungen LuL, Debitorenziel und liquide Mittel – für „h1“ (Januar–Juni,
Bestände zum 30.06.) und „jahr“ (Gesamtjahr, Bestände zum 31.12.; 2027 = Hochrechnung). Plan nur 2027.
Ausgabe: working_capital.json und working_capital.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Working-Capital-Management-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
KZ = ["betr_umlaufvermoegen", "nwc_operativ", "cash_to_cash", "vorraete", "erzeugnisumschlagszeit",
      "materialumschlagszeit", "forderungen_lul", "debitorenziel", "liquide_mittel"]
F = B["finanzkennzahlen"](M, G)
daten = {"rahmen": G["rahmen_daten"](STEM), "jahre": B["JAHRE"]}
for per in ("h1", "jahr"):
    daten[per] = {sz: {k: F[per][sz][k] for k in KZ} for sz in ("ist", "plan")}
json.dump(daten, open(os.path.join(HIER, "working_capital.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

d = lambda v: "" if v is None else str(v).replace(".", ",")
with open(os.path.join(HIER, "working_capital.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Zeitraum", "Jahr", "Szenario", "Betr_Umlaufvermoegen_TEUR", "Net_Working_Capital_TEUR",
                "Cash_to_Cash_Cycle_Tage", "Vorraete_TEUR", "Erzeugnisumschlagszeit_Tage", "Materialumschlagszeit_Tage",
                "Forderungen_LuL_TEUR", "Debitorenziel_Tage", "Liquide_Mittel_TEUR"])
    for per, name in (("h1", "Januar–Juni"), ("jahr", "Gesamtjahr")):
        for i, j in enumerate(B["JAHRE"]):
            for sz in ("ist", "plan"):
                if daten[per][sz][KZ[0]][i] is None:
                    continue
                art = "Plan" if sz == "plan" else ("Hochrechnung" if (j == 2027 and per == "jahr") else "Ist")
                w.writerow([name, j, art] + [d(daten[per][sz][k][i]) for k in KZ])

for per in ("h1", "jahr"):
    x = daten[per]
    print(per, "| Vorräte", [round(v / 1000, 1) for v in x["ist"]["vorraete"]], "| Forderungen",
          [round(v / 1000, 1) for v in x["ist"]["forderungen_lul"]], "| Debitorenziel",
          [round(v, 1) for v in x["ist"]["debitorenziel"]], "Plan", round(x["plan"]["debitorenziel"][3], 1),
          "| C2C", [round(v, 1) for v in x["ist"]["cash_to_cash"]], "Plan", round(x["plan"]["cash_to_cash"][3], 1),
          "| liquide Mittel", [round(v / 1000, 1) for v in x["ist"]["liquide_mittel"]])
a = M["kennzahlen"]["anker_2027h1"]
assert abs(a["debitorenziel"]["ist"] - daten["h1"]["ist"]["debitorenziel"][3]) < 1e-4
assert abs(a["cash_to_cash"]["ist"] - daten["h1"]["ist"]["cash_to_cash"][3]) < 1e-4
