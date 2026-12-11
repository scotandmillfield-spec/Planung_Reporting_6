"""Daten für Abb. 3.96 „Einzel-Kennzahlen-Analyse“ (Kap. 3.9, Cockpit Leitung operativ).

Monatswerte Januar 2024 – Dezember 2027 der DB-Rechnung des Cockpit-Basismodells (über
bereich_leitung_b.einzelkennzahlen) für Gesamtleistung, Umsatz, Rohertrag, DB I, DB II, DB III und Betriebsergebnis je
Business Unit (0–5) und Zentrale (6, ohne Business Unit), Ist (ab Juli 2027 Forecast) und Plan, in T€ mit einer
Nachkommastelle. Die Summe aller Einheiten ergibt die Werte des Start-Cockpits (Gesamtleistung Januar–Juni 2027
132,0 Mio. €). Betriebsergebnis nur für das Unternehmen (Einheit 6 trägt zentrale Kosten und sonstige Erträge).
Ausgabe: einzelkennzahlen.json und einzelkennzahlen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einzel-Kennzahlen-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
E = B["einzelkennzahlen"](M, G)
BU = [b["name"] for b in M["stamm"]["business_units"]] + ["Zentrale (ohne Business Unit)"]
daten = {"rahmen": G["rahmen_daten"](STEM), "bu": BU, "kennzahlen": E["kennzahlen"], "ist": E["ist"], "plan": E["plan"]}
json.dump(daten, open(os.path.join(HIER, "einzelkennzahlen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

d = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "einzelkennzahlen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Szenario", "Einheit", "Kennzahl", "Wert_TEUR"])
    for k, n, _ in E["kennzahlen"]:
        for b, bn in enumerate(BU):
            for m in range(48):
                art = "Ist" if m < 42 else "Forecast"
                w.writerow([2024 + m // 12, m % 12 + 1, art, bn, n, d(E["ist"][k][b][m])])
                w.writerow([2024 + m // 12, m % 12 + 1, "Plan", bn, n, d(E["plan"][k][b][m])])

s = lambda sz, k, ms: sum(E[sz][k][b][m] for b in range(7) for m in ms) / 1000
print(f"Gesamtleistung Jan–Jun 2027 {s('ist', 'gesamtleistung', range(36, 42)):.1f} (Plan {s('plan', 'gesamtleistung', range(36, 42)):.1f}, "
      f"VJ {s('ist', 'gesamtleistung', range(24, 30)):.1f}); Jahr HR {s('ist', 'gesamtleistung', range(36, 48)):.1f} (Plan {s('plan', 'gesamtleistung', range(36, 48)):.1f})")
print("Jahre Gesamtleistung", [round(s("ist", "gesamtleistung", range(12 * j, 12 * j + 12)), 1) for j in range(4)],
      "Plan", [round(s("plan", "gesamtleistung", range(12 * j, 12 * j + 12)), 1) for j in range(4)])
print(f"DB I Jan–Jun 2027 {s('ist', 'db1', range(36, 42)):.1f}, Betriebsergebnis {s('ist', 'betriebsergebnis', range(36, 42)):.1f}")
a = M["kennzahlen"]["anker_2027h1"]
assert round(s("ist", "gesamtleistung", range(36, 42)), 1) == round(a["gesamtleistung"]["ist"] / 1000, 1)
