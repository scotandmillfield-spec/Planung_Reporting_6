"""Daten für Abb. 3.88 „Betriebswirtschaftliche Analyse“ (BWA; Kap. 3.9, Cockpit Leitung operativ).

BWA nach Kostenarten (Gesamtkostenverfahren) aus dem Bereichsmodul bereich_leitung_a.bwa(): je Organisation (Werk
Nord inkl. Zentrale, Vertrieb und Objektprojekte; Werk Süd), Zeile und Monat – „hr“ 2027 (Januar–Juni Ist, Juli–
Dezember Forecast), „plan“ 2027, „vj“ Ist 2026. Gesamtleistung wie im Start-Cockpit (vor Skonti und Boni); ab dem
Rohergebnis stimmen die Zeilen mit der GuV des Cockpit-Basismodells überein. Ausgabe: bwa.json und bwa.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Betriebswirtschaftliche_Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_a.py"))
ZEILEN, ORG = B["BWA_ZEILEN"], B["ORGANISATIONEN"]
W = B["bwa"](M)
werte = {sz: [[[round(v, 1) for v in W[sz][o][zl]] for zl, *_ in ZEILEN] for o in range(len(ORG))] for sz in W}
daten = {"rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5, "org": ORG,
         "zeilen": [list(z) for z in ZEILEN], "werte": werte}
json.dump(daten, open(os.path.join(HIER, "bwa.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "bwa.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Organisation", "Zeile", "Wert_TEUR"])
    for sz in ("hr", "plan", "vj"):
        for i in range(12):
            art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
            for o, name in enumerate(ORG):
                for j, z in enumerate(ZEILEN):
                    w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, name, z[1],
                                str(werte[sz][o][j][i]).replace(".", ",")])

s = lambda sz, j, os_=range(len(ORG)): sum(werte[sz][o][j][i] for o in os_ for i in range(6))
print("Januar–Juni 2027, Unternehmen (T€): Ist | Plan | Vorjahr")
for j, z in enumerate(ZEILEN):
    print(f"  {z[1]:34s} {s('hr', j):9.0f} {s('plan', j):9.0f} {s('vj', j):9.0f}")
g = lambda zl, sz, ms: sum(M["finanzen"]["guv"][sz][zl][m] for m in ms)
print(f"GuV zur Kontrolle: Rohergebnis {g('rohergebnis', 'ist', range(36, 42)):.0f}, Betriebsergebnis "
      f"{g('betriebsergebnis', 'ist', range(36, 42)):.0f} (Plan {g('betriebsergebnis', 'plan', range(36, 42)):.0f})")
for o, name in enumerate(ORG):
    print(f"  {name}: Gesamtleistung {s('hr', 0, [o]):.0f}, Betriebsergebnis {s('hr', len(ZEILEN) - 1, [o]):.0f}")
