"""Daten für Abb. 3.130 „Anlagenauslastung – Nutzzeiten“ (Kap. 3.9, Cockpit Produktion).

Je Anlage und Monat (Ist Januar 2026 – Juni 2027, Forecast Juli–Dezember 2027, Plan 2027): Kalenderzeit (maximale
technische Kapazität), Schichtkapazität, Plankapazität (Schichtkapazität − geplante Instandhaltung), Belegungszeit
(Lauf- + Rüst- + Störzeit) mit Lauf-, Rüst- und Störzeit in Stunden aus dem Cockpit-Basismodell.
Auslastungsgrad = Belegungszeit / Plankapazität (Anker 91,6 %), Anlagenauslastungsgrad = Belegungszeit /
Kalenderzeit (Anker 58,9 %), Rüstquote = Rüstzeit / Belegungszeit. Ausgabe: nutzzeiten.json und nutzzeiten.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Anlagenauslastung_-_Nutzzeiten"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
S = M["stamm"]
AZ = M["produktion"]["anlagen"]
FELD = ["kalender", "schicht", "plankap", "belegung", "laufzeit", "ruestzeit", "stoerzeit"]
anlagen = [{"id": a["id"], "name": a["name"], "gruppe": a["gruppe"], "werk": a["werk"], "schichten": a["schichten"],
            "ist": {f: [round(AZ["ist"][f][i][m], 1) for m in range(24, 48)] for f in FELD},
            "plan": {f: [round(AZ["plan"][f][i][m], 1) for m in range(36, 48)] for f in FELD}} for i, a in enumerate(S["anlagen"])]
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"],
         "gruppen": [g["name"] for g in S["anlagengruppen"]], "anlagen": anlagen}
json.dump(daten, open(os.path.join(HIER, "nutzzeiten.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "nutzzeiten.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Werk", "Anlagengruppe", "Anlage", "Bezeichnung", "Schichten", "Jahr", "Monat"] + [f + "_h" for f in FELD])
    for a in anlagen:
        for sz, m0 in (("ist", 24), ("plan", 36)):
            for i in range(len(a[sz]["plankap"])):
                m = m0 + i
                art = "Plan" if sz == "plan" else ("Ist" if m <= 41 else "Forecast")
                w.writerow([art, daten["werke"][a["werk"]], daten["gruppen"][a["gruppe"]], a["id"], a["name"], a["schichten"],
                            2024 + m // 12, m % 12 + 1] + [str(a[sz][f][i]).replace(".", ",") for f in FELD])
for name, sz, idx in (("Ist Jan–Jun 2027", "ist", range(12, 18)), ("Plan", "plan", range(6)), ("VJ", "ist", range(6)),
                      ("Ist Juni", "ist", [17])):
    s = lambda f: sum(a[sz][f][i] for a in anlagen for i in idx)
    print(f"{name:17s} Auslastungsgrad {s('belegung') / s('plankap') * 100:.1f} %, Anlagenauslastungsgrad "
          f"{s('belegung') / s('kalender') * 100:.1f} %, zur Schichtkapazität {s('belegung') / s('schicht') * 100:.1f} %, "
          f"Rüstquote {s('ruestzeit') / s('belegung') * 100:.1f} %, Belegung {s('belegung'):,.0f} h")
