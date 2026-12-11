"""Daten für Abb. 3.103 „SWOT-Analyse“ (Kap. 3.9, Cockpit Leitung strategisch).

Stärken und Schwächen aus Unternehmensanalyse (Abb. 3.102) und strategischer Planung (Abb. 3.98), Chancen und Risiken
aus Umwelt- und Marktanalyse (Abb. 3.99, 3.100) – je mit Bewertung 1–10 der Quelle; Strategien (SO, WO, ST, WT) mit den
Faktoren, auf die sie antworten, und dem Projekt der Projektroadmap (Abb. 3.3–3.5) samt Status und Fertigstellung.
Alles aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py (`strategie_b()["swot"]`).
Ausgabe: swot.json und swot.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "SWOT-Analyse"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SW = SG["strategie_b"]()["swot"]
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "faktoren": SW["faktoren"], "strategien": SW["strategien"]}
json.dump(daten, open(os.path.join(HIER, "swot.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

TYP = {"S": "Stärke", "W": "Schwäche", "O": "Chance", "T": "Risiko"}
text = {f["key"]: f["text"] for f in SW["faktoren"]}
with open(os.path.join(HIER, "swot.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Satzart", "Typ", "Text", "Bewertung_1_10", "Quelle", "Beleg", "Faktoren", "Projekt", "Status", "Fertigstellung_Prozent", "Verantwortung"])
    for f in SW["faktoren"]:
        w.writerow(["Faktor", TYP[f["typ"]], f["text"], str(f["bewertung"]).replace(".", ","), f["quelle"], f["beleg"], "", "", "", "", ""])
    for s in SW["strategien"]:
        w.writerow(["Strategie", s["typ"] + "-Strategie", s["text"], "", "", "", ", ".join(text[k] for k in s["faktoren"]), s["projekt"] or "",
                    s["status"] or "kein Projekt", "" if s["fertigstellung"] is None else round(s["fertigstellung"] * 100), s["verantwortung"] or ""])

# Kontrollsummen
print("Faktoren:", {t: sum(1 for f in SW["faktoren"] if f["typ"] == t) for t in "SWOT"},
      "· Ø Bewertung:", {t: round(sum(f["bewertung"] for f in SW["faktoren"] if f["typ"] == t) / sum(1 for f in SW["faktoren"] if f["typ"] == t), 2) for t in "SWOT"})
print("Strategien:", {t: sum(1 for s in SW["strategien"] if s["typ"] == t) for t in ("SO", "WO", "ST", "WT")},
      "· ohne Projekt:", [s["text"] for s in SW["strategien"] if not s["projekt"]],
      "· Projekte:", sum(1 for s in SW["strategien"] if s["projekt"]))
