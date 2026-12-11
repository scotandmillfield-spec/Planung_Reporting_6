"""Daten für Abb. 3.146 „Einkauf: Lieferantenanalyse“ (Kap. 3.9, Cockpit Einkauf).

Je Lieferant × Einkaufsartikel × Monat: EK-Volumen (EK-Netto, T€) für Ist/Forecast 2027, Plan 2027 und Vorjahr 2026,
dazu im Ist (Januar–Juni) und Vorjahr Verhandlungsbasis, Bestellungen, Lieferungen, pünktliche Lieferungen,
Lieferzeit-Tage und Reklamationen – aus dem Cockpit-Basismodell (../_cockpit/cockpit_modell.py) über das Bereichsmodul
Einkauf (../_cockpit/bereich_einkauf_a.py). Ausgabe: lieferanten.json und lieferanten.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Lieferantenanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
A, L = S["einkaufsartikel"], S["lieferanten"]
SZ = ["hr", "plan", "vj"]

zeilen = []   # [Szenario, Monat 0–11, Lieferant, Artikel, EK-Volumen, Verhandlungsbasis, Bestellungen, Lieferungen, pünktlich, Lieferzeit-Tage, Reklamationen]
for s, sz in enumerate(SZ):
    for z in EA["zeilen"](M, X, sz, range(36, 48)):
        ist = z[0] == "ist" and sz != "plan"
        zeilen.append([s, z[1] % 12, z[2], z[3], round(z[6], 3), round(z[5], 3),
                       *(z[10:15] if ist else (EA["anz_bestellungen"](z[6]), 0, 0, 0, 0))])
ziele = M["kennzahlen"]["ziele_2027"]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "ist_bis": 5,
    "ziele": {"liefertreue": ziele["liefertreue_lieferanten"], "lieferzeit": ziele["lieferzeit_lieferanten"], "saving": ziele["saving_quote"],
              "reklamation": EA["ZIELE_EINKAUF"]["reklamationsquote_lieferanten"]},
    "wg": [w["name"] for w in S["warengruppen"]],
    "artikel": [[a["name"], a["wg"]] for a in A],
    "lieferanten": [[l["name"], l["wg"], l["einkaeufer"], l["land"], S["regionen"][l["region"]]["name"]] for l in L],
    "einkaeufer": [b["name"] for b in S["einkaeufer"]], "laender": [x["name"] for x in S["laender"]],
    "zeilen": zeilen,
}
json.dump(daten, open(os.path.join(HIER, "lieferanten.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "lieferanten.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Lieferant", "Warengruppe", "Einkaeufer", "Einkaufsartikel", "EK_Volumen_TEUR",
                "Verhandlungsbasis_TEUR", "Bestellungen", "Lieferungen", "Lieferungen_puenktlich", "Lieferzeit_Tage_Summe", "Reklamationen"])
    for s, i, li, e, *v in zeilen:
        sz = SZ[s]
        art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
        w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, L[li]["name"], S["warengruppen"][L[li]["wg"]]["name"],
                    S["einkaeufer"][L[li]["einkaeufer"]]["name"], A[e]["name"], *[str(x).replace(".", ",") for x in v]])
h = [z for z in zeilen if z[0] == 0 and z[1] < 6]
t = lambda c, f=lambda z: True: sum(z[c] for z in h if f(z))
print(f"Ist Jan–Jun: EK-Volumen {t(4):,.0f} T€, Bestellungen {t(6)}, Liefertreue {t(8) / t(7) * 100:.1f} %, Lieferzeit {t(9) / t(7):.1f} Tage, "
      f"Reklamationen {t(10)} ({t(10) / t(7) * 100:.1f} %), Saving-Quote {(1 - t(4) / t(5)) * 100:.1f} %")
best = sorted({z[2] for z in h}, key=lambda li: -t(4, lambda z: z[2] == li))
for li in best[:5]:
    f = lambda z: z[2] == li
    print(f"  {L[li]['name']}: {t(4, f):,.0f} T€, Liefertreue {t(8, f) / t(7, f) * 100:.1f} %, Reklamationsquote {t(10, f) / t(7, f) * 100:.1f} %")
