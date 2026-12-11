"""Daten für Abb. 3.131 „Anlagenauslastung – Leerzeiten und Instandhaltung“ (Kap. 3.9, Cockpit Produktion).

Je Anlage und Monat (Ist Januar 2026 – Juni 2027, Plan 2027): Schicht- und Plankapazität, Belegungs-, Leer- und
Störzeit, Anzahl Störungen, Wartung, Inspektion und Reparatur (h) sowie die Anteile der Wartungstypen – aus dem
Bereichsmodul Produktion (../_cockpit/bereich_produktion_a.py, Abschnitt Instandhaltung) auf Basis der Anlagenzeiten
des Cockpit-Modells. Ausgabe: instandhaltung.json und instandhaltung.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Anlagenauslastung_-_Leerzeiten_und_Instandhaltung"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
IH = P["instandhaltung"]
FELD = ["schicht", "plankap", "belegung", "leerzeit", "stoerzeit", "stoerungen", "wartung", "inspektion", "reparatur"]
anlagen = []
for i, a in enumerate(S["anlagen"]):
    e = IH["anlagen"][i]
    anlagen.append({"id": a["id"], "name": a["name"], "gruppe": a["gruppe"], "werk": a["werk"], "typen": e["typen"],
                    "ist": {f: [round(e["ist"][f][m], 1) for m in range(24, 42)] for f in FELD},
                    "plan": {f: [round(e["plan"][f][m], 1) for m in range(36, 48)] for f in FELD}})
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"], "typen": IH["typen"],
         "gruppen": [g["name"] for g in S["anlagengruppen"]], "anlagen": anlagen}
json.dump(daten, open(os.path.join(HIER, "instandhaltung.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "instandhaltung.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Werk", "Anlagengruppe", "Anlage", "Bezeichnung", "Jahr", "Monat"] +
               [f + ("" if f == "stoerungen" else "_h") for f in FELD])
    for a in anlagen:
        for sz, m0 in (("ist", 24), ("plan", 36)):
            for i in range(len(a[sz]["plankap"])):
                m = m0 + i
                w.writerow(["Ist" if sz == "ist" else "Plan", daten["werke"][a["werk"]], daten["gruppen"][a["gruppe"]], a["id"], a["name"],
                            2024 + m // 12, m % 12 + 1] + [str(a[sz][f][i]).replace(".", ",") for f in FELD])
for name, sz, idx in (("Ist", "ist", range(12, 18)), ("Plan", "plan", range(6)), ("VJ", "ist", range(6))):
    s = lambda f: sum(a[sz][f][i] for a in anlagen for i in idx)
    ih = s("wartung") + s("inspektion")
    print(f"{name:4s} Störungs- und IH-Quote {(s('stoerzeit') + ih) / s('schicht') * 100:.1f} %, Störungsquote "
          f"{s('stoerzeit') / s('belegung') * 100:.1f} %, Leerzeitquote {s('leerzeit') / s('plankap') * 100:.1f} %, "
          f"Störungen {s('stoerungen'):.0f}, Instandhaltung {ih + s('reparatur'):,.0f} h (Reparatur {s('reparatur'):,.0f})")
