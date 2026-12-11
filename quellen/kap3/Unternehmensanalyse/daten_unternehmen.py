"""Daten für Abb. 3.102 „Unternehmensanalyse“ (Kap. 3.9, Cockpit Leitung strategisch).

21 Kriterien in elf Bereichen (Absatz mit elf Unterkriterien) mit Lage, Stärke/Schwäche, Gewicht und Bewertung 1–10 je
Business Unit für Ist 2027, Vorjahr 2026 und Ziel 2030 sowie für die Wettbewerber A, B und C; Punktwert = Gewicht ×
Bewertung, Summe = Wettbewerbsstärke. Unternehmen = umsatzgewichteter Durchschnitt der Business Units. Alles aus dem
Bereichsmodul ../_cockpit/bereich_strategie_a.py (`unternehmen`); Finanzen, Lieferbereitschaft und Marktanteil sind
dort aus dem Basismodell abgeleitet. Ausgabe: unternehmen.json und unternehmen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Unternehmensanalyse"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA = SG["strategie_a"]()
G = SG["_G"]
M = G["modell"]()
UA = SA["unternehmen"]
BU = SA["bu"]
K = G["kennzahlen"](M, "ist", range(36, 42))
w = [b["gewicht_2027"] for b in BU]
rm = sum(M["strategie"]["markt"][b][2027]["relativer_marktanteil"] * w[b] for b in range(6))
de = lambda v, nk=1: ("−" if v < 0 else "") + f"{abs(v):.{nk}f}".replace(".", ",")
LAGE_U = {"finanzen": f"Umsatzrendite {de(K['db3'] / K['umsatz'] * 100)} %",
          "lieferbereitschaft": f"Liefertreue {K['liefertreue'] * 100:.0f} %",
          "marktanteil": f"relativer Anteil Ø {de(rm, 2)}"}

kriterien = []
for k in UA["kriterien"]:
    kriterien.append({"key": k["key"], "bereich": k["bereich"], "unter": k["unterkriterium"], "name": k["name"],
                      "gewicht": k["gewicht"], "quelle": k["quelle"], "lage": k["lage"],
                      "lage_u": LAGE_U.get(k["key"], k["lage"][0]), "sw": k["sw"], "sw_u": k["sw_unternehmen"],
                      "ist": k["ist"], "vj": k["vj"], "ziel": k["ziel"], "wb": k["wettbewerber"],
                      "u": {f: round(k["unternehmen"][f], 2) for f in ("ist", "vj", "ziel")}})
daten = {"rahmen": G["rahmen_daten"](STEM), "bu": [b["name"] for b in BU],
         "umsatz": [round(b["umsatz_2027"] / 1000, 1) for b in BU], "bereiche": UA["bereiche"],
         "wettbewerber": UA["wettbewerber"], "kriterien": kriterien}
json.dump(daten, open(os.path.join(HIER, "unternehmen.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

dz = lambda v, nk=2: f"{v:.{nk}f}".replace(".", ",")
with open(os.path.join(HIER, "unternehmen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    wr = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    wr.writerow(["Business_Unit", "Bereich", "Kriterium", "Lage_2027", "Staerke_Schwaeche", "Gewicht", "Bewertung_Ist_2027",
                 "Bewertung_Vorjahr_2026", "Bewertung_Ziel_2030", "Wettbewerber_A", "Wettbewerber_B", "Wettbewerber_C",
                 "Punkte_Ist_2027"])
    sw = {"S": "Stärke", "W": "Schwäche", None: ""}
    for b in list(range(6)) + [None]:
        for k in kriterien:
            v = (lambda f: k["u"][f]) if b is None else (lambda f: k[f][b])
            wr.writerow(["Unternehmen" if b is None else BU[b]["name"], k["bereich"], k["name"],
                         k["lage_u"] if b is None else k["lage"][b], sw[k["sw_u"] if b is None else k["sw"][b]],
                         dz(k["gewicht"])] + [dz(v(f)) for f in ("ist", "vj", "ziel")] + k["wb"] +
                        [dz(k["gewicht"] * v("ist"), 3)])

# Kontrollsummen
tot = lambda f, b=None: sum(k["gewicht"] * (k["u"][f] if b is None else k[f][b]) for k in kriterien)
wb = [sum(k["gewicht"] * k["wb"][i] for k in kriterien) for i in range(3)]
print("Wettbewerbsstärke Unternehmen:", {f: round(tot(f), 2) for f in ("vj", "ist", "ziel")},
      "· Wettbewerber A/B/C", [round(x, 2) for x in wb], "Ø", round(sum(wb) / 3, 2),
      "· Gewichte", round(sum(k["gewicht"] for k in kriterien), 4))
for b in range(6):
    print(f"  {BU[b]['name']:30} Ist {tot('ist', b):.2f}  VJ {tot('vj', b):.2f}  Ziel 2030 {tot('ziel', b):.2f}")
print("  Lage Unternehmen:", LAGE_U)
