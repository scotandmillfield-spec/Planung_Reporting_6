"""Daten für Abb. 3.100 „Marktanalyse“ (Kap. 3.9, Cockpit Leitung strategisch).

13 Kriterien in drei Gruppen (Marktpotenzial, Marktstruktur mit Wettbewerbern, Lieferanten, Abnehmern, Produktpotenzial)
mit Lage, Chance/Risiko, Gewicht und Bewertung 1–10 je Business Unit für Ist 2027, Vorjahr 2026 und drei Szenarien 2030;
Punktwert = Gewicht × Bewertung, Summe = Marktattraktivität. Unternehmen = umsatzgewichteter Durchschnitt der Business
Units. Alles aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py (`markt`); Marktgröße, Marktwachstum und
Faktorpreise sind dort aus dem Basismodell abgeleitet. Ausgabe: markt.json und markt.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Marktanalyse"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA = SG["strategie_a"]()
M = SG["_G"]["modell"]()
MK = SA["markt"]
BU = SA["bu"]
mkt = [M["strategie"]["markt"][b][2027] for b in range(6)]
w = [b["gewicht_2027"] for b in BU]
de = lambda v, nk=1: f"{abs(v):.{nk}f}".replace(".", ",")

kriterien = []
for k in MK["kriterien"]:
    u = k["unternehmen"]
    if k["key"] == "groesse":
        lage_u = f"Volumen {sum(x['marktvolumen'] for x in mkt) / 1e6:.2f} Mrd. €".replace(".", ",", 1)
    elif k["key"] == "wachstum":
        g = sum(x["marktwachstum"] * g for x, g in zip(mkt, w)) * 100
        lage_u = f"{'+' if g >= 0 else '−'}{de(g)} % p. a."
    elif k["key"] == "lf_preise":
        lage_u = "Zinkpreis +35 %"
    else:
        lage_u = k["lage"][0]
    ot_u = k["ot"][0] if len(set(k["ot"])) == 1 else ("O" if u["ist"] >= 6 else "T" if u["ist"] <= 4.5 else None)
    kriterien.append({"key": k["key"], "gruppe": k["gruppe"], "untergruppe": k["untergruppe"], "name": k["name"],
                      "gewicht": k["gewicht"], "quelle": k["quelle"], "lage": k["lage"], "lage_u": lage_u,
                      "ot": k["ot"], "ot_u": ot_u, "ist": k["ist"], "vj": k["vj"], **k["szenarien"],
                      "u": {f: round(u[f], 2) for f in ("ist", "vj", "pess", "real", "opt")}})
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "bu": [b["name"] for b in BU],
         "umsatz": [round(b["umsatz_2027"] / 1000, 1) for b in BU], "gruppen": MK["gruppen"],
         "untergruppen": MK["untergruppen"], "kriterien": kriterien}
json.dump(daten, open(os.path.join(HIER, "markt.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

gr = {g["key"]: g["name"] for g in MK["gruppen"]}
ug = {g["key"]: g["name"] for g in MK["untergruppen"]}
dz = lambda v, nk=2: f"{v:.{nk}f}".replace(".", ",")
with open(os.path.join(HIER, "markt.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    wr = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    wr.writerow(["Business_Unit", "Gruppe", "Untergruppe", "Kriterium", "Lage_2027", "Chance_Risiko", "Gewicht",
                 "Bewertung_Ist_2027", "Bewertung_Vorjahr_2026", "Bewertung_2030_pessimistisch",
                 "Bewertung_2030_realistisch", "Bewertung_2030_optimistisch", "Punkte_Ist_2027"])
    cr = {"O": "Chance", "T": "Risiko", None: ""}
    for b in list(range(6)) + [None]:
        for k in kriterien:
            v = (lambda f: k["u"][f]) if b is None else (lambda f: k[f][b])
            wr.writerow(["Unternehmen" if b is None else BU[b]["name"], gr[k["gruppe"]], ug.get(k["untergruppe"], ""),
                         k["name"], k["lage_u"] if b is None else k["lage"][b], cr[k["ot_u"] if b is None else k["ot"][b]],
                         dz(k["gewicht"])] + [dz(v(f), 1 if b is not None else 2) for f in ("ist", "vj", "pess", "real", "opt")] +
                        [dz(k["gewicht"] * v("ist"), 3)])

# Kontrollsummen
tot = lambda f, b=None: sum(k["gewicht"] * (k["u"][f] if b is None else k[f][b]) for k in kriterien)
print("Marktattraktivität Unternehmen:", {f: round(tot(f), 2) for f in ("vj", "ist", "pess", "real", "opt")})
for b in range(6):
    print(f"  {BU[b]['name']:30} Ist {tot('ist', b):.2f}  VJ {tot('vj', b):.2f}  2030 real. {tot('real', b):.2f}")
