"""Daten für Abb. 3.143 „Einkauf: Einkäuferanalyse“ (Kap. 3.9, Cockpit Einkauf).

EK-Volumen (EK-Netto), Verhandlungsbasis (beides T€) und Bestellungen je Lieferant × Einkaufsartikel × Monat für
Ist/Forecast 2027, Plan 2027 und Vorjahr 2026 aus dem Cockpit-Basismodell (../_cockpit/cockpit_modell.py) und dem
Bereichsmodul Einkauf (../_cockpit/bereich_einkauf_a.py: Forecast, Zählregel der Plan-Bestellungen). Der Einkäufer
ergibt sich aus dem Lieferanten; Saving = Verhandlungsbasis − EK-Volumen.
Ausgabe: einkaeufer.json und einkaeufer.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Einkaeuferanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
A, L, B = S["einkaufsartikel"], S["lieferanten"], S["einkaeufer"]
SZ = ["hr", "plan", "vj"]

zeilen = []            # [Szenario, Monat 0–11, Lieferant, Einkaufsartikel, EK-Volumen, Verhandlungsbasis, Bestellungen]
for s, sz in enumerate(SZ):
    for z in EA["zeilen"](M, X, sz, range(36, 48)):
        best = z[10] if (len(z) > 10 and z[0] == "ist") else EA["anz_bestellungen"](z[6])
        zeilen.append([s, z[1] % 12, z[2], z[3], round(z[6], 2), round(z[5], 2), best])
gruppen = []
for b in B:
    if b["gruppe"] not in gruppen:
        gruppen.append(b["gruppe"])
daten = {
    "rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5, "saving_ziel": M["kennzahlen"]["ziele_2027"]["saving_quote"],
    "wg": [w["name"] for w in S["warengruppen"]], "gruppen": gruppen,
    "einkaeufer": [[b["name"], gruppen.index(b["gruppe"])] for b in B],
    "artikel": [[a["name"], a["wg"]] for a in A],
    "lieferanten": [[l["name"], l["einkaeufer"], l["land"]] for l in L],
    "laender": [x["name"] for x in S["laender"]],
    "zeilen": zeilen,
}
json.dump(daten, open(os.path.join(HIER, "einkaeufer.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "einkaeufer.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Einkaeufergruppe", "Einkaeufer", "Lieferant", "Land", "Warengruppe",
                "Einkaufsartikel", "EK_Volumen_TEUR", "Verhandlungsbasis_TEUR", "Bestellungen"])
    for s, i, li, e, v, vb, n in zeilen:
        sz = SZ[s]
        art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
        b = B[L[li]["einkaeufer"]]
        w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, b["gruppe"], b["name"], L[li]["name"],
                    S["laender"][L[li]["land"]]["name"], S["warengruppen"][A[e]["wg"]]["name"], A[e]["name"], dez(v), dez(vb), n])

# Kontrollsummen Januar–Juni
print(f"Zeilen {len(zeilen)}")
for bi, b in enumerate(B):
    t = lambda s, c: sum(z[c] for z in zeilen if z[0] == s and z[1] < 6 and L[z[2]]["einkaeufer"] == bi)
    print(f"  {b['gruppe'][:18]:18s} {b['name']:13s} Ist {t(0, 4):8,.0f} Plan {t(1, 4):8,.0f} VJ {t(2, 4):8,.0f} "
          f"Bestellungen {t(0, 6):4d} Saving {t(0, 5) - t(0, 4):6,.0f} = {(1 - t(0, 4) / t(0, 5)) * 100:.1f} %")
t = lambda s, c: sum(z[c] for z in zeilen if z[0] == s and z[1] < 6)
print(f"  Gesamt Ist {t(0, 4):,.0f} Plan {t(1, 4):,.0f} VJ {t(2, 4):,.0f} Bestellungen {t(0, 6)} Saving {t(0, 5) - t(0, 4):,.0f} "
      f"= {(1 - t(0, 4) / t(0, 5)) * 100:.1f} %")
