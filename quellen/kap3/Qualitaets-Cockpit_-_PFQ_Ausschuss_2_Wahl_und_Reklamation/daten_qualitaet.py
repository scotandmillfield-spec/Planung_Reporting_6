"""Daten für Abb. 3.136 „Qualitäts-Cockpit – PFQ Ausschuss, 2. Wahl und Reklamation“ (Kap. 3.9, Cockpit Produktion).

Je Artikel und Monat (Ist Januar 2026 – Juni 2027, Plan 2027): Bruttomenge (Produktionsmenge), Gutmenge, Ausschuss,
2. Wahl und Reklamationen in Stück aus dem Cockpit-Basismodell. Produktionsfehlerquote (PFQ) = (Ausschuss + 2. Wahl +
Reklamation) / Bruttomenge (Anker Januar–Juni 2027: 1,6 %); Teilquoten ebenfalls auf die Bruttomenge bezogen.
Ausgabe: qualitaet.json und qualitaet.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Qualitaets-Cockpit_-_PFQ_Ausschuss_2_Wahl_und_Reklamation"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
S = M["stamm"]
A = S["artikel"]
Q = M["produktion"]["mengen"]
FELD = ["brutto", "gut", "ausschuss", "zweite_wahl", "reklamation"]
art = [{"id": a["id"], "name": a["name"], "ag": a["ag"], "pg": a["pg"], "werk": a["werk"],
        "ist": {f: [Q["ist"][f][i][m] for m in range(24, 42)] for f in FELD},
        "plan": {f: [Q["plan"][f][i][m] for m in range(36, 42)] for f in FELD}} for i, a in enumerate(A)]
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"], "pg": [p["name"] for p in S["produktgruppen"]],
         "ag": [{"name": g["name"], "pg": g["pg"]} for g in S["artikelgruppen"]], "artikel": art}
json.dump(daten, open(os.path.join(HIER, "qualitaet.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "qualitaet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Werk", "Produktgruppe", "Artikelgruppe", "Artikel", "Bezeichnung", "Jahr", "Monat", "Bruttomenge_Stk",
                "Gutmenge_Stk", "Ausschuss_Stk", "Zweite_Wahl_Stk", "Reklamation_Stk"])
    for e in art:
        for sz, m0 in (("ist", 24), ("plan", 36)):
            for i in range(len(e[sz]["brutto"])):
                m = m0 + i
                w.writerow(["Ist" if sz == "ist" else "Plan", daten["werke"][e["werk"]], daten["pg"][e["pg"]], daten["ag"][e["ag"]]["name"],
                            e["id"], e["name"], 2024 + m // 12, m % 12 + 1] + [e[sz][f][i] for f in FELD])
for name, sz, idx in (("Ist", "ist", range(12, 18)), ("Plan", "plan", range(6)), ("VJ", "ist", range(6))):
    s = lambda f: sum(e[sz][f][i] for e in art for i in idx)
    print(f"{name:4s} Brutto {s('brutto'):,}, PFQ {(s('ausschuss') + s('zweite_wahl') + s('reklamation')) / s('brutto') * 100:.2f} %, "
          f"Ausschuss {s('ausschuss') / s('brutto') * 100:.2f} %, 2. Wahl {s('zweite_wahl') / s('brutto') * 100:.2f} %, "
          f"Reklamation {s('reklamation') / s('brutto') * 100:.2f} %")
