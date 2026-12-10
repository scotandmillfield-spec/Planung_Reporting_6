"""Daten für Abb. 3.99 „Umweltanalyse in Form der PEST-Analyse“ (Kap. 3.9, Cockpit Leitung strategisch).

24 Umweltfaktoren in vier Bereichen (politisch, wirtschaftlich, sozio-kulturell, technologisch) mit Lage, Markierung
Chance/Risiko, Gewicht und Bewertung 1–10 für Ist 2027, Vorjahr 2026 und drei Szenarien 2030; Punktwert = Gewicht ×
Bewertung, Summe = Umweltattraktivität. Alles aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py (`pest`).
Ausgabe: umwelt.json und umwelt.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Umweltanalyse_in_Form_der_Pest-Analyse"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA = SG["strategie_a"]()
P = SA["pest"]

faktoren = [{"key": f["key"], "bereich": f["bereich"], "name": f["name"], "lage": f["lage"], "ot": f["ot"],
             "gewicht": f["gewicht"], "ist": f["ist"], "vj": f["vj"], **f["szenarien"]} for f in P["faktoren"]]
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "bereiche": P["bereiche"], "faktoren": faktoren,
         "szenarien": P["szenarien"]}
json.dump(daten, open(os.path.join(HIER, "umwelt.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

de = lambda v, nk=2: f"{v:.{nk}f}".replace(".", ",")
name = {b["key"]: b["name"] for b in P["bereiche"]}
with open(os.path.join(HIER, "umwelt.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Bereich", "Faktor", "Lage_2027", "Chance_Risiko", "Gewicht", "Bewertung_Ist_2027", "Bewertung_Vorjahr_2026",
                "Bewertung_2030_pessimistisch", "Bewertung_2030_realistisch", "Bewertung_2030_optimistisch",
                "Punkte_Ist_2027"])
    for f in faktoren:
        w.writerow([name[f["bereich"]], f["name"], f["lage"], {"O": "Chance", "T": "Risiko", None: ""}[f["ot"]],
                    de(f["gewicht"]), f["ist"], f["vj"], f["pess"], f["real"], f["opt"], de(f["gewicht"] * f["ist"])])

# Kontrollsummen
print("Umweltattraktivität:", {k: round(sum(f["gewicht"] * f[k] for f in faktoren), 2) for k in ("vj", "ist", "pess", "real", "opt")},
      "· Gewichte", round(sum(f["gewicht"] for f in faktoren), 4))
for b in P["bereiche"]:
    fs = [f for f in faktoren if f["bereich"] == b["key"]]
    print(f"  {b['name']:16} Gewicht {b['gewicht']:.2f}  Ist {sum(f['gewicht'] * f['ist'] for f in fs):.2f}  "
          f"VJ {sum(f['gewicht'] * f['vj'] for f in fs):.2f}  2030 real. {sum(f['gewicht'] * f['real'] for f in fs):.2f}")
