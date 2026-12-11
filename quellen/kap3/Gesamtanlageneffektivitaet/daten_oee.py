"""Daten für Abb. 3.129 „Gesamtanlageneffektivität“ (Kap. 3.9, Cockpit Produktion).

Je Anlage und Monat (Ist Januar 2026 – Juni 2027, Plan 2027): Plankapazität, Belegungs-, Lauf-, Rüst-, Stör- und
Sollzeit sowie Gutzeit (Sollzeit × Qualitätsrate) in Stunden aus dem Cockpit-Basismodell. Die Seite rechnet daraus
Verfügbarkeit = Laufzeit / Plankapazität, Leistungsgrad = Sollzeit / Laufzeit, Qualitätsrate = Gutzeit / Sollzeit
und OEE = Verfügbarkeit × Leistungsgrad × Qualitätsrate = Gutzeit / Plankapazität (Formeln wie kennzahlen() im
Basismodell; Anker Januar–Juni 2027: OEE 46,3 %). Ausgabe: oee.json und oee.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Gesamtanlageneffektivitaet"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
S = M["stamm"]
AZ = M["produktion"]["anlagen"]
FELD = ["plankap", "belegung", "laufzeit", "ruestzeit", "stoerzeit", "sollzeit", "gutzeit"]


def reihe(sz, ai, ms):
    T = AZ[sz]
    out = {f: [round(T[f][ai][m], 1) for m in ms] for f in FELD if f != "gutzeit"}
    out["gutzeit"] = [round(T["sollzeit"][ai][m] * T["qualitaetsrate"][ai][m], 1) for m in ms]
    return out


anlagen = [{"id": a["id"], "name": a["name"], "gruppe": a["gruppe"], "werk": a["werk"], "kst": a["kst"],
            "ist": reihe("ist", i, range(24, 42)), "plan": reihe("plan", i, range(36, 48))} for i, a in enumerate(S["anlagen"])]
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"],
         "gruppen": [g["name"] for g in S["anlagengruppen"]], "anlagen": anlagen}
json.dump(daten, open(os.path.join(HIER, "oee.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "oee.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Werk", "Anlagengruppe", "Anlage", "Bezeichnung", "Jahr", "Monat"] + [f + "_h" for f in FELD])
    for a in anlagen:
        for sz, m0 in (("ist", 24), ("plan", 36)):
            for i in range(len(a[sz]["plankap"])):
                m = m0 + i
                w.writerow(["Ist" if sz == "ist" else "Plan", daten["werke"][a["werk"]], daten["gruppen"][a["gruppe"]], a["id"],
                            a["name"], 2024 + m // 12, m % 12 + 1] + [str(a[sz][f][i]).replace(".", ",") for f in FELD])
# Kontrolle Januar–Juni 2027 (Ist-Index 12–17, Plan 0–5, Vorjahr Ist 0–5)
for name, sz, idx in (("Ist", "ist", range(12, 18)), ("Plan", "plan", range(6)), ("VJ", "ist", range(6))):
    s = lambda f: sum(a[sz][f][i] for a in anlagen for i in idx)
    print(f"{name:4s} VG {s('laufzeit') / s('plankap') * 100:.1f} %  LG {s('sollzeit') / s('laufzeit') * 100:.1f} %  "
          f"QR {s('gutzeit') / s('sollzeit') * 100:.1f} %  OEE {s('gutzeit') / s('plankap') * 100:.1f} %  "
          f"Rüst {s('ruestzeit') / s('plankap') * 100:.1f} %  Stör {s('stoerzeit') / s('plankap') * 100:.1f} %  "
          f"Leer {(s('plankap') - s('belegung')) / s('plankap') * 100:.1f} % der Plankapazität")
k = G["kennzahlen"](M, "ist", range(36, 42))
print("Basismodell OEE", round(k["oee"] * 100, 2), "VG", round(k["verfuegbarkeit"] * 100, 2), "LG", round(k["leistungsgrad"] * 100, 2),
      "QR", round(k["qualitaetsrate"] * 100, 2))
