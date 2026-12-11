"""Daten für Abb. 3.90 „Finanz-Kennzahlen-Analyse“ (Kap. 3.9, Cockpit Leitung operativ).

Neun Kennzahlen 2024–2027 aus kennzahlen() des Cockpit-Basismodells (über bereich_leitung_b.finanzkennzahlen):
Cashflow (überschlägig = Jahresüberschuss + Abschreibungen + Zuführung Pensionsrückstellungen), dynamischer
Verschuldungsgrad, Kapitalrückflussquote, Eigenkapitalquote, Anlagendeckung II, Working Capital, Liquidität 1. bis
3. Grades – für „h1“ (Januar–Juni, Stichtag 30.06.; Stromgrößen der Quoten annualisiert) und „jahr“ (Gesamtjahr,
2027 = Hochrechnung aus Ist Januar–Juni und Forecast). Plan nur 2027 (Planbilanz erst ab 2027).
Ausgabe: finanzkennzahlen.json und finanzkennzahlen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Finanz-Kennzahlen-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
KZ = ["cashflow_ueberschlaegig", "dyn_verschuldungsgrad", "kapitalrueckflussquote", "eigenkapitalquote",
      "anlagendeckung_ii", "working_capital", "liquiditaet_1", "liquiditaet_2", "liquiditaet_3"]
F = B["finanzkennzahlen"](M, G)
daten = {"rahmen": G["rahmen_daten"](STEM), "jahre": B["JAHRE"]}
for per in ("h1", "jahr"):
    daten[per] = {sz: {k: F[per][sz][k] for k in KZ} for sz in ("ist", "plan")}
json.dump(daten, open(os.path.join(HIER, "finanzkennzahlen.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

d = lambda v: "" if v is None else str(v).replace(".", ",")
with open(os.path.join(HIER, "finanzkennzahlen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Zeitraum", "Jahr", "Szenario", "Cashflow_TEUR", "Dyn_Verschuldungsgrad_Jahre", "Kapitalrueckflussquote",
                "Eigenkapitalquote", "Anlagendeckung_II", "Working_Capital_TEUR", "Liquiditaet_1", "Liquiditaet_2",
                "Liquiditaet_3"])
    for per, name in (("h1", "Januar–Juni"), ("jahr", "Gesamtjahr")):
        for i, j in enumerate(B["JAHRE"]):
            for sz in ("ist", "plan"):
                if daten[per][sz][KZ[0]][i] is None:
                    continue
                art = "Plan" if sz == "plan" else ("Hochrechnung" if (j == 2027 and per == "jahr") else "Ist")
                w.writerow([name, j, art] + [d(daten[per][sz][k][i]) for k in KZ])

for per in ("h1", "jahr"):
    x = daten[per]
    print(per, "| Cashflow Mio. €", [round(v / 1000, 1) for v in x["ist"]["cashflow_ueberschlaegig"]],
          "Plan", round(x["plan"]["cashflow_ueberschlaegig"][3] / 1000, 1),
          "| EK-Quote %", [round(v * 100, 1) for v in x["ist"]["eigenkapitalquote"]],
          "| Liquidität 1 %", [round(v * 100, 1) for v in x["ist"]["liquiditaet_1"]], "Plan", round(x["plan"]["liquiditaet_1"][3] * 100, 1),
          "| dyn. VG", [round(v, 1) for v in x["ist"]["dyn_verschuldungsgrad"]])
k = G["kennzahlen"](M, "ist", range(36, 42))
assert abs(k["eigenkapitalquote"] - daten["h1"]["ist"]["eigenkapitalquote"][3]) < 1e-5
