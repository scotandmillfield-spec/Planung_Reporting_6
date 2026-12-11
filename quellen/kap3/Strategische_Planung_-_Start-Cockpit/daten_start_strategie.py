"""Daten für Abb. 3.97 „Strategische Planung – Start-Cockpit“ (Kap. 3.9, Cockpit Leitung strategisch).

Inhalt wie im Original: nachhaltige Ziele (wirtschaftlich, ökologisch, sozial) mit Status quo und Vision samt
Bewertung 1–10, sechs strategische Kennzahlen (ROI, Umsatzwachstum, Energie, CO₂, soziales Engagement,
Mitarbeiterzufriedenheit) als Bullet-Charts und die Navigation zu den Analysen. Alle Werte aus dem Bereichsmodul
../_cockpit/bereich_strategie_a.py (Kennzahlen aus dem Basismodell: kennzahlen(...), strategie.esg, ziele_2027).
Ausgabe: start_strategie.json und start_strategie.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Strategische_Planung_-_Start-Cockpit"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA = SG["strategie_a"]()
G = SG["_G"]
Z = SA["zielpfad"]

# key, Bezeichnung, Einheit, Format (pc = Anteil in %, ae = Änderung in %, mio = T€ als Mio. €), Quote (Δ in %-Pkt.),
# Wirkungsrichtung, Dimension, Ziel 2030 (Text), Erläuterung
KENNZAHLEN = [
    ("roi", "ROI", "%, annualisiert", "pc", True, 1, "wirtschaftlich", f"{Z['roi'][3] * 100:.0f} %",
     "Betriebsergebnis × 2 / Ø betriebsnotwendiges Vermögen, Januar–Juni"),
    ("wachstum", "Umsatzwachstum", "% zum Vorjahr", "ae", True, 1, "wirtschaftlich", "5 % p. a.",
     "Umsatz Januar–Juni 2027 gegenüber Januar–Juni 2026"),
    ("energie", "Energieintensität", "% zum Vorjahr", "ae", True, -1, "oekologisch", "−5 % p. a.",
     "Energie (MWh) je Mio. € Gesamtleistung, Januar–Juni gegenüber Vorjahr"),
    ("co2", "CO₂-Emissionen", "% zum Vorjahr", "ae", True, -1, "oekologisch", "−2 % p. a.",
     "CO₂ (t) aus dem Energieverbrauch, Januar–Juni gegenüber Vorjahr"),
    ("sozial", "Soziales Engagement", "Mio. € im Jahr", "mio", False, 1, "sozial",
     f"{Z['soziales_engagement_te'][3] / 1000:.1f} Mio. €".replace(".", ",", 1),
     "Spenden, Sponsoring und Freistellungen für Ehrenämter (Zusagen 2027)"),
    ("zufriedenheit", "Mitarbeiterzufriedenheit", "%, Befragung", "pc", True, 1, "sozial",
     f"{Z['mitarbeiterzufriedenheit'][3] * 100:.0f} %", "Anteil zufriedener Beschäftigter in der Jahresbefragung"),
]
kz = []
for key, name, einheit, fmt, quote, richtung, dim, ziel30, text in KENNZAHLEN:
    k = SA["kennzahlen"][key]
    kz.append({"key": key, "label": name, "einheit": einheit, "fmt": fmt, "prozent": quote, "richtung": richtung,
               "dim": dim, "ist": k["ist"], "plan": k["plan"], "vj": k["vj"], "art": k["art"], "ziel2030": ziel30,
               "hinweis": text})
ziele = [{"key": z["key"], "name": z["name"], "status": z["status"], "vision": z["vision"], "ist": z["ist"],
          "ziel": z["ziel_2030"]} for z in SA["nachhaltige_ziele"]]
instrumente = [["BCR-Card", "Exemplarische_Balanced_Chance_and_Risk_Card"],
               ["Projektroadmap", "Projektroadmap_Uebersicht"],
               ["Projektzeitplan", "Exemplarische_Roadmap"],
               ["Projektportfolio", "Strategisches_Projektportfolio"]]
R = G["rahmen_daten"](STEM)
for s in R["seiten"]:            # Kurztitel aus seiten.json ist für die Navigationsspalte (200 px) zu lang
    if s["stem"] == "Produktlebenszyklus_und_Erfahrungskurve":
        s["titel"] = "Lebenszyklus, Erfahrungskurve"
daten = {"rahmen": R, "kennzahlen": kz, "ziele": ziele, "instrumente": instrumente}
json.dump(daten, open(os.path.join(HIER, "start_strategie.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

de = lambda v, nk=2: f"{v:.{nk}f}".replace(".", ",")
with open(os.path.join(HIER, "start_strategie.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Abschnitt", "Dimension", "Bezeichnung", "Einheit", "Ist_2027", "Plan_oder_Ziel_2027", "Vorjahr_2026",
                "Ziel_2030", "Wirkung", "Text_Status_quo", "Text_Vision"])
    for z in ziele:
        w.writerow(["Nachhaltige Ziele", z["name"], "Bewertung", "Punkte 1–10", z["ist"], "", "", z["ziel"],
                    "Anstieg günstig", z["status"], z["vision"]])
    namen = {z["key"]: z["name"] for z in ziele}
    for k in kz:
        f = (lambda v: de(v / 1000)) if k["fmt"] == "mio" else (lambda v: de(v * 100))
        w.writerow(["Strategische Kennzahlen", namen[k["dim"]], k["label"], k["einheit"], f(k["ist"]), f(k["plan"]),
                    f(k["vj"]), k["ziel2030"], "Anstieg günstig" if k["richtung"] > 0 else "Anstieg ungünstig",
                    k["art"], ""])

# Kontrollsummen
print("Kennzahlen Ist | Plan/Ziel | Vorjahr:")
for k in kz:
    f = (lambda v: f"{v / 1000:.2f}") if k["fmt"] == "mio" else (lambda v: f"{v * 100:.1f}")
    print(f"  {k['label']:26} {f(k['ist']):>7} {f(k['plan']):>7} {f(k['vj']):>7}  ({k['art']})")
print("Nachhaltige Ziele (Ist → Vision 2030):", {z["name"]: (z["ist"], z["ziel"]) for z in ziele})
