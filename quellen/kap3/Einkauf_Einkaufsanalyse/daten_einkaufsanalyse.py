"""Daten für Abb. 3.139 „Einkauf: Einkaufsanalyse“ (Kap. 3.9, Cockpit Einkauf).

EK-Volumen (EK-Netto, T€) je Lieferant × Einkaufsartikel × Monat für Ist/Forecast 2027, Plan 2027 und Vorjahr 2026
aus dem Cockpit-Basismodell (../_cockpit/cockpit_modell.py) und dem Bereichsmodul Einkauf
(../_cockpit/bereich_einkauf_a.py: Forecast Juli–Dezember, Lager je Einkaufsartikel). Die Seite verdichtet daraus
Monats- und kumulierte Werte sowie die Hierarchie Warengruppe › Einkaufsartikel.
Ausgabe: einkaufsanalyse.json und einkaufsanalyse.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Einkaufsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
A, L = S["einkaufsartikel"], S["lieferanten"]
JAHR = range(36, 48)
SZ = ["hr", "plan", "vj"]

zeilen = []                                   # [Szenario, Monat 0–11, Lieferant, Einkaufsartikel, EK-Volumen T€]
for s, sz in enumerate(SZ):
    for z in EA["zeilen"](M, X, sz, JAHR):
        zeilen.append([s, z[1] % 12, z[2], z[3], round(z[6], 2)])
aktiv_a = sorted({z[3] for z in zeilen})
aktiv_l = sorted({z[2] for z in zeilen})
daten = {
    "rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5,
    "wg": [w["name"] for w in S["warengruppen"]],
    "artikel": [[a["id"], a["name"], a["wg"], a["einheit"], X["lager"][e]] for e, a in enumerate(A)],
    "lieferanten": [[l["name"], l["einkaeufer"], l["land"]] for l in L],
    "einkaeufer": [b["name"] for b in S["einkaeufer"]],
    "lager": [S["lager"][0]["name"], S["lager"][1]["name"]],
    "laender": [x["name"] for x in S["laender"]],
    "zeilen": zeilen,
}
json.dump(daten, open(os.path.join(HIER, "einkaufsanalyse.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "einkaufsanalyse.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Warengruppe", "Einkaufsartikel", "Lieferant", "Einkaeufer", "Land",
                "Lager", "EK_Volumen_TEUR"])
    for s, i, li, e, v in zeilen:
        sz = SZ[s]
        art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
        lg = X["lager"][e]
        w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, S["warengruppen"][A[e]["wg"]]["name"], A[e]["name"],
                    L[li]["name"], S["einkaeufer"][L[li]["einkaeufer"]]["name"], S["laender"][L[li]["land"]]["name"],
                    S["lager"][lg]["name"] if lg is not None else "ohne Lager (Direktbezug)", str(v).replace(".", ",")])

# Kontrollsummen
s = lambda sz, ms: sum(z[4] for z in zeilen if z[0] == SZ.index(sz) and z[1] in ms)
print(f"Zeilen {len(zeilen)}, Einkaufsartikel {len(aktiv_a)}, Lieferanten {len(aktiv_l)}")
print(f"EK-Volumen Juni 2027 {s('hr', [5]):,.0f} T€ (Plan {s('plan', [5]):,.0f}, VJ {s('vj', [5]):,.0f}); "
      f"Jan–Jun {s('hr', range(6)):,.0f} (Plan {s('plan', range(6)):,.0f}, VJ {s('vj', range(6)):,.0f}); "
      f"Jahr HR {s('hr', range(12)):,.0f}, Plan {s('plan', range(12)):,.0f}, VJ {s('vj', range(12)):,.0f}")
for g, wg in enumerate(S["warengruppen"]):
    t = lambda sz: sum(z[4] for z in zeilen if z[0] == SZ.index(sz) and z[1] < 6 and A[z[3]]["wg"] == g)
    print(f"  {wg['name']:20s} Ist {t('hr'):8,.0f}  Plan {t('plan'):8,.0f}  VJ {t('vj'):8,.0f}  ΔPL {t('hr') - t('plan'):+7,.0f}")
