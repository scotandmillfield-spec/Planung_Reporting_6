"""Daten für Abb. 3.172 „Personal: Produktivitätsanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Cockpit-Basismodell (Personal, Monatswerte) und dem Bereichsmodul Personal (Funktion zeiten_a): für die
Fertigungskostenstellen und den Montageservice je Monat (Januar 2026 – Dezember 2027; Ist bis Juni 2027, danach
Forecast; Plan) Soll-, Anwesenheits-, produktive und indirekt abrechenbare Stunden sowie erfasste Stunden,
Weiterbildung und Nebenzeiten (nur Ist/Forecast). Chargeable ratio = (produktiv + indirekt) / Anwesenheit,
Produktivität = produktiv / Soll. Ausgabe: produktivitaet.json und produktivitaet.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Produktivitaetsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
K = M["stamm"]["kostenstellen"]
KS = [ki for ki, k in enumerate(K) if k["db_gruppe"] in ("FERT", "PROJ")]
MS = range(24, 48)
W = PA["monatswerte"](M, ["soll", "ist", "produktiv", "indirekt"], MS, 1)
Z = PA["zeiten_a"](M)
werte = {sz: {f: [W[sz][f][ki] for ki in KS] for f in W[sz]} for sz in W}
werte["ist"].update({f: [Z[f][ki] for ki in KS] for f in Z})
daten = PA["seiten_basis"](M, STEM)
daten.update({"ks": KS, "werte": werte})
json.dump(daten, open(os.path.join(HIER, "produktivitaet.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
F = ["soll", "ist", "produktiv", "indirekt", "erfasst", "weiterbildung", "nebenzeiten"]
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "produktivitaet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Kostenstelle", "Soll_h", "Anwesenheit_h", "produktiv_h", "indirekt_abrechenbar_h", "erfasst_h", "Weiterbildung_h", "Nebenzeiten_h"])
    for sz in ("ist", "plan"):
        for i, m in enumerate(MS):
            for j, ki in enumerate(KS):
                w.writerow(["Ist/Forecast" if sz == "ist" else "Plan", 2024 + m // 12, m % 12 + 1, ("Ist" if m < 42 else "Forecast") if sz == "ist" else "Plan",
                            K[ki]["id"] + " " + K[ki]["name"]] + [dez(werte[sz][f][j][i]) if f in werte[sz] else "" for f in F])
fert = [j for j, ki in enumerate(KS) if K[ki]["db_gruppe"] == "FERT"]
for sz, a in (("ist", 12), ("plan", 12), ("ist", 0)):
    s = lambda f: sum(werte[sz][f][j][i] for j in fert for i in range(a, a + 6))
    print(f"{sz} {'2027' if a else '2026'} Fertigung: Chargeable ratio {(s('produktiv') + s('indirekt')) / s('ist') * 100:.1f} %, Produktivität {s('produktiv') / s('soll') * 100:.1f} %, "
          f"Anwesenheit {s('ist') / s('soll') * 100:.1f} %" + (f", Erfassung {s('erfasst') / s('ist') * 100:.1f} %, Weiterbildung {s('weiterbildung') / s('ist') * 100:.1f} %" if sz == "ist" else ""))
