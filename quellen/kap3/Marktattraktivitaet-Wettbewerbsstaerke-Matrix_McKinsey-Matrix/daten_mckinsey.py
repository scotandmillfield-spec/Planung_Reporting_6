"""Daten für Abb. 3.105 „Marktattraktivität-Wettbewerbsstärke-Matrix (McKinsey-Matrix)“ (Kap. 3.9, Leitung strategisch).

Je Business Unit (= strategische Geschäftseinheit): Marktattraktivität (Marktanalyse, Abb. 3.100) für Ist 2027,
Vorjahr und drei Szenarien 2030, Wettbewerbsstärke (Unternehmensanalyse, Abb. 3.102) für Ist 2027, Vorjahr und Ziel
2030, Umsatz 2027 (Hochrechnung) und Ziel 2030, Umsatz und Umsatzrendite Januar–Juni 2027 (Ist und Plan, DB III /
Umsatz). Alles aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py (Werte des Basismodells).
Ausgabe: mckinsey.json und mckinsey.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Marktattraktivitaet-Wettbewerbsstaerke-Matrix_McKinsey-Matrix"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA, SB = SG["strategie_a"](), SG["strategie_b"]()
M = SG["_G"]["modell"]()
KURZ = ["Möbelantriebe", "Klappenantriebe", "Auszugssysteme", "Steuerungsmodule", "Ersatzteile", "Objektprojekte"]
bu = []
for x, b in zip(SB["portfolio"], SA["bu"]):
    ma, ws = x["marktattraktivitaet"], x["wettbewerbsstaerke"]
    bu.append({"key": str(x["bu"]), "id": x["id"], "name": x["name"], "kurz": KURZ[x["bu"]], "gb": b["gb"],
               "ma": {"ist": ma["ist"], "vj": ma["vj"], "pess": ma["2030_pess"], "real": ma["2030"], "opt": ma["2030_opt"]},
               "ws": {"ist": ws["ist"], "vj": ws["vj"], "ziel": ws["2030"]},
               "u27": x["umsatz_2027"], "u30": x["umsatz_ziel_2030"], "uh_ist": x["umsatz_h1_ist"], "uh_plan": x["umsatz_h1_plan"],
               "ur_ist": x["umsatzrendite_ist"], "ur_plan": x["umsatzrendite_plan"]})
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "bu": bu, "gb": [g["name"] for g in M["stamm"]["geschaeftsbereiche"]],
         "unternehmen": {"ma": SA["markt"]["summe"]["unternehmen"], "ws": SA["unternehmen"]["summe"]["unternehmen"]}}
json.dump(daten, open(os.path.join(HIER, "mckinsey.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

dz = lambda v, nk=3: f"{v:.{nk}f}".replace(".", ",")
with open(os.path.join(HIER, "mckinsey.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Business_Unit", "Geschaeftsbereich", "Marktattraktivitaet_Ist_2027", "Marktattraktivitaet_Vorjahr",
                "Marktattraktivitaet_2030_pessimistisch", "Marktattraktivitaet_2030_realistisch", "Marktattraktivitaet_2030_optimistisch",
                "Wettbewerbsstaerke_Ist_2027", "Wettbewerbsstaerke_Vorjahr", "Wettbewerbsstaerke_Ziel_2030",
                "Umsatz_2027_HR_TEUR", "Umsatz_Ziel_2030_TEUR", "Umsatz_Jan_Jun_Ist_TEUR", "Umsatz_Jan_Jun_Plan_TEUR",
                "Rendite_DB_III_Ist", "Rendite_DB_III_Plan"])
    for x in bu:
        w.writerow([x["name"], x["gb"]] + [dz(x["ma"][k], 2) for k in ("ist", "vj", "pess", "real", "opt")] +
                   [dz(x["ws"][k], 2) for k in ("ist", "vj", "ziel")] + [dz(x[k], 1) for k in ("u27", "u30", "uh_ist", "uh_plan")] +
                   [dz(x["ur_ist"], 4), dz(x["ur_plan"], 4)])
print("Umsatz Jan–Jun Ist", round(sum(x["uh_ist"] for x in bu) / 1000, 1), "Plan", round(sum(x["uh_plan"] for x in bu) / 1000, 1),
      "· Unternehmen MA", daten["unternehmen"]["ma"]["ist"], "WS", daten["unternehmen"]["ws"]["ist"])
for x in bu:
    print(f"  {x['id']:5} MA {x['ma']['ist']:.2f} → {x['ma']['real']:.2f}  WS {x['ws']['ist']:.2f} → {x['ws']['ziel']:.2f}  "
          f"UR {x['ur_ist'] * 100:.1f} % (Plan {x['ur_plan'] * 100:.1f} %)  Umsatz H1 {x['uh_ist'] / 1000:.1f} (Plan {x['uh_plan'] / 1000:.1f})")
