"""Daten für Abb. 3.144 „Einkauf: Einkaufspreisanalyse“ (Kap. 3.9, Cockpit Einkauf).

Menge und EK-Volumen (EK-Netto, T€) je Lieferant × Einkaufsartikel × Monat für Ist/Forecast 2027, Plan 2027 und
Vorjahr 2026 aus dem Cockpit-Basismodell (../_cockpit/cockpit_modell.py) und dem Bereichsmodul Einkauf
(../_cockpit/bereich_einkauf_a.py, Forecast). Ø EK-Netto-Preis = EK-Volumen / Menge; Zerlegung der Abweichung in
Mengeneffekt (Δ Menge × Vergleichspreis) und Preiseffekt (Δ Preis × Ist-Menge) je Einkaufsartikel.
Zinkpreis an der Börse (€/t) 2026/2027 und Plan 2027. Ausgabe: preise.json und preise.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Einkaufspreisanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
A, L = S["einkaufsartikel"], S["lieferanten"]
SZ = ["hr", "plan", "vj"]

zeilen = []                                   # [Szenario, Monat 0–11, Lieferant, Einkaufsartikel, Menge, EK-Volumen T€]
for s, sz in enumerate(SZ):
    for z in EA["zeilen"](M, X, sz, range(36, 48)):
        zeilen.append([s, z[1] % 12, z[2], z[3], round(z[4], 2), round(z[6], 3)])
E = M["einkauf"]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "ist_bis": 5,
    "wg": [w["name"] for w in S["warengruppen"]],
    "artikel": [[a["id"], a["name"], a["wg"], a["einheit"]] for a in A],
    "lieferanten": [[l["name"], l["einkaeufer"], l["land"]] for l in L],
    "einkaeufer": [b["name"] for b in S["einkaeufer"]], "laender": [x["name"] for x in S["laender"]],
    "zink": {"hr": E["zinkpreis"][36:48], "vj": E["zinkpreis"][24:36], "plan": E["zinkpreis_plan"][2027] if 2027 in E["zinkpreis_plan"] else E["zinkpreis_plan"]["2027"]},
    "zeilen": zeilen,
}
json.dump(daten, open(os.path.join(HIER, "preise.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "preise.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Warengruppe", "Einkaufsartikel", "Einheit", "Lieferant", "Menge", "EK_Volumen_TEUR"])
    for s, i, li, e, q, v in zeilen:
        sz = SZ[s]
        art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
        w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, S["warengruppen"][A[e]["wg"]]["name"], A[e]["name"], A[e]["einheit"],
                    L[li]["name"], str(q).replace(".", ","), str(v).replace(".", ",")])

# Kontrollsummen: Preis-/Mengeneffekt Januar–Juni gegenüber Vorjahr und Plan
def agg(s):
    d = {}
    for z in zeilen:
        if z[0] == s and z[1] < 6:
            x = d.setdefault(z[3], [0.0, 0.0])
            x[0] += z[4]; x[1] += z[5]
    return d
ist = agg(0)
for s, n in ((2, "Vorjahr"), (1, "Plan")):
    ref = agg(s); me = pe = 0.0
    for e, (q, v) in ist.items():
        qr, vr = ref.get(e, (0.0, 0.0))
        pr = vr / qr if qr else 0.0
        me += (q - qr) * pr / 1000 * 1000 if qr else v
        pe += (v / q - pr) * q if qr and q else 0.0
    print(f"Jan–Jun 2027 zu {n}: EK-Volumen {sum(v for _, v in ist.values()):,.0f} T€ vs {sum(v for _, v in ref.values()):,.0f}; "
          f"Mengeneffekt {me:+,.0f} T€, Preiseffekt {pe:+,.0f} T€")
q, v = ist[0]; print(f"Zinklegierung Ø EK-Netto Jan–Jun {v / q * 1000:,.0f} €/t; Börse Juni {E['zinkpreis'][41]} €/t")
