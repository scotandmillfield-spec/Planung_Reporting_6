"""Daten für Abb. 3.158 „Projekt Ressourcen“ (Kap. 3.9, Cockpit Projekte).

Stunden des Montageservice (Kostenstelle 5100) je Niederlassung × Berufsgruppe × Monat Januar–Juni 2027 (Ist),
Plan 2027 und Vorjahr (Januar–Juni 2026) aus dem Bereichsmodul Projekte (../_cockpit/bereich_projekte.py):
Soll-, Ist-, produktive und indirekte Stunden, Leerzeit, Mehrarbeit, Zuschlagsstunden, Urlaub, Krankheit, Sonstiges.
Summen = Kostenstelle 5100 im Basismodell. Ausgabe: ressourcen.json und ressourcen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projekt_Ressourcen"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
FELDER = ["soll", "ist", "produktiv", "indirekt", "leerzeit", "mehrarbeit", "zuschlag", "urlaub", "krank", "sonstige", "fte"]
R = PJ["ressourcen"]
daten = {"rahmen": B["rahmen"](G, STEM), "nl": PJ["stamm"]["niederlassungen"], "berufe": PJ["stamm"]["berufsgruppen"],
         "felder": FELDER, "werte": {sz: {f: R[sz][f] for f in FELDER} for sz in ("ist", "plan", "vj")}}
json.dump(daten, open(os.path.join(HIER, "ressourcen.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
de = B["de"]
with open(os.path.join(HIER, "ressourcen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Niederlassung", "Berufsgruppe"] + [f.capitalize() + ("" if f == "fte" else "_Std") for f in FELDER])
    for sz, jahr in (("ist", 2027), ("plan", 2027), ("vj", 2026)):
        for n, nl in enumerate(daten["nl"]):
            for b, bg in enumerate(daten["berufe"]):
                for j in range(6):
                    w.writerow([{"ist": "Ist", "plan": "Plan", "vj": "Ist"}[sz], jahr, j + 1, nl, bg] +
                               [de(R[sz][f][n][b][j]) for f in FELDER])
s = lambda sz, f: sum(v for nl in R[sz][f] for b in nl for v in b)
for sz in ("ist", "plan", "vj"):
    print(f"{sz}: Soll {s(sz, 'soll'):,.0f} h, Ist {s(sz, 'ist'):,.0f} h, produktiv {s(sz, 'produktiv'):,.0f} h → Produktivität "
          f"{s(sz, 'produktiv') / s(sz, 'soll') * 100:.1f} % (Anker Ist 70,7 %), Ist/Soll {s(sz, 'ist') / s(sz, 'soll') * 100:.1f} %, "
          f"Mehrarbeit {s(sz, 'mehrarbeit'):,.0f} h, Leerzeit {s(sz, 'leerzeit'):,.0f} h")
