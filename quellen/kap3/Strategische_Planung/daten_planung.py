"""Daten für Abb. 3.98 „Strategische Planung“ (Kap. 3.9, Cockpit Leitung strategisch).

Je BCR-Feld (Finanzen; Markt, Kunde, Produkt; Prozesse; Organisation; Mitarbeiter): Kriterien des Status quo mit
Stärke/Schwäche und Bewertung 1–10, strategische Ziele mit Priorität und die zugeordneten strategischen Projekte mit
Fertigstellungsgrad. Alles aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py (`planung`); die Projekte sind
die 19 Projekte der Projektroadmap (Abb. 3.3–3.5, Stand 30.06.2027).
Ausgabe: planung.json und planung.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Strategische_Planung"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA = SG["strategie_a"]()
P = SA["planung"]

projekte = [{k: p[k] for k in ("name", "status", "fertigstellung", "verantwortung", "gb", "plan_kosten",
                               "kostenabweichung", "verzug_wochen")} for p in P["projekte"]]
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "felder": P["felder"], "kriterien": P["kriterien"],
         "ziele": P["ziele"], "projekte": projekte, "stand_projekte": P["stand_projekte"]}
json.dump(daten, open(os.path.join(HIER, "planung.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

feld = {f["key"]: f["name"] for f in P["felder"]}
krit = {k["key"]: k for k in P["kriterien"]}
with open(os.path.join(HIER, "planung.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Satzart", "BCR_Feld", "Kriterium", "Staerke_Schwaeche", "Bewertung_1_10", "Beleg", "Ziel", "Prioritaet",
                "Projekt", "Status", "Fertigstellung_Prozent", "Verantwortung", "Plan_Kosten_TEUR"])
    for k in P["kriterien"]:
        w.writerow(["Kriterium", feld[k["feld"]], k["text"], "Stärke" if k["sw"] == "S" else "Schwäche", k["bewertung"],
                    k["beleg"] or k["quelle"], "", "", "", "", "", "", ""])
    for z in P["ziele"]:
        bezug = ", ".join(krit[x]["text"] for x in z["kriterien"])
        for i in (z["projekte"] or [None]):
            p = P["projekte"][i] if i is not None else None
            w.writerow(["Ziel und Projekt", feld[z["feld"]], bezug, "", "", "", z["text"], z["prio"],
                        p["name"] if p else "", p["status"] if p else "",
                        "" if not p or p["fertigstellung"] is None else round(p["fertigstellung"] * 100),
                        p["verantwortung"] if p else "", p["plan_kosten"] if p else ""])

# Kontrollsummen
fg = [p["fertigstellung"] for p in P["projekte"] if p["fertigstellung"] is not None]
print(f"{len(P['kriterien'])} Kriterien: {sum(1 for k in P['kriterien'] if k['sw'] == 'S')} Stärken, "
      f"{sum(1 for k in P['kriterien'] if k['sw'] == 'W')} Schwächen; Ø Bewertung je Feld:",
      {feld[f]: round(sum(k["bewertung"] for k in P["kriterien"] if k["feld"] == f) /
                      sum(1 for k in P["kriterien"] if k["feld"] == f), 2) for f in feld})
print(f"{len(P['ziele'])} Ziele (Prio 1/2/3: {[sum(1 for z in P['ziele'] if z['prio'] == i) for i in (1, 2, 3)]}), "
      f"{len(P['projekte'])} Projekte, davon {len(fg)} mit Fertigstellungsgrad (Ø {sum(fg) / len(fg) * 100:.1f} %), "
      f"{len(P['projekte']) - len(fg)} Ideen; Ziele ohne Projekt: {sum(1 for z in P['ziele'] if not z['projekte'])}")
for p in P["projekte"]:
    print(f"  {p['name']:28} {p['status']:10} {'–' if p['fertigstellung'] is None else round(p['fertigstellung'] * 100):>4}")
