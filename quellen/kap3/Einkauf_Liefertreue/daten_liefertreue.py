"""Daten für Abb. 3.148 „Einkauf: Liefertreue“ (Kap. 3.9, Cockpit Einkauf).

Bestellungen als Einzelsätze mit Lieferdatum Januar–Juni 2027 und Januar–Juni 2026 (Vorjahr) aus dem
Cockpit-Basismodell (../_cockpit/cockpit_modell.py, einkauf.bestellungen): Lieferant, Einkaufsartikel, Bestellwert
(EK-Netto, T€), Bedarfseingang, Bestelltermin, bestätigter Termin, Lieferdatum (Tage seit 01.01.2024).
Liefertreue = Lieferung ≤ bestätigter Termin; Lieferzeit = Lieferdatum − Bestelltermin; Verzug = Lieferdatum −
bestätigter Termin. Ziele aus dem Basismodell (90 %, 18 Tage). Ausgabe: liefertreue.json und liefertreue.csv.
"""
import csv
import datetime as dt
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Liefertreue"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
S = M["stamm"]
A, L = S["einkaufsartikel"], S["lieferanten"]
mv = G["monat_von_tag"]
best = [b for b in M["einkauf"]["bestellungen"]["zeilen"] if 24 <= mv(b[8]) <= 29 or 36 <= mv(b[8]) <= 41]
zeilen = [[b[0], b[1], b[2], round(b[4], 1), b[5], b[6], b[7], b[8]] for b in best]
ziele = M["kennzahlen"]["ziele_2027"]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "ziele": {"liefertreue": ziele["liefertreue_lieferanten"], "lieferzeit": ziele["lieferzeit_lieferanten"]},
    "wg": [w["name"] for w in S["warengruppen"]], "artikel": [[a["name"], a["wg"]] for a in A],
    "lieferanten": [[l["name"], l["wg"], l["einkaeufer"]] for l in L], "einkaeufer": [b["name"] for b in S["einkaeufer"]],
    "tag_jan27": G["tag"](dt.date(2027, 1, 1)), "tag_jan26": G["tag"](dt.date(2026, 1, 1)),
    "zeilen": zeilen,      # [Nr, Lieferant, Artikel, Bestellwert T€, Bedarf, Bestellt, Bestätigt, Geliefert] – Tage seit 01.01.2024
}
json.dump(daten, open(os.path.join(HIER, "liefertreue.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
d = lambda t: G["datum"](t).strftime("%d.%m.%Y")
with open(os.path.join(HIER, "liefertreue.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Bestellung", "Lieferant", "Warengruppe", "Einkaeufer", "Einkaufsartikel", "Bestellwert_TEUR", "Bedarfseingang", "Bestelltermin",
                "Bestaetigter_Termin", "Lieferdatum", "Lieferzeit_Tage", "Verzug_Tage", "puenktlich"])
    for nr, li, e, v, t1, t2, t3, t4 in zeilen:
        w.writerow([nr, L[li]["name"], S["warengruppen"][A[e]["wg"]]["name"], S["einkaeufer"][L[li]["einkaeufer"]]["name"], A[e]["name"],
                    str(v).replace(".", ","), d(t1), d(t2), d(t3), d(t4), t4 - t2, t4 - t3, 1 if t4 <= t3 else 0])
for j, (a, b) in (("2027", (36, 41)), ("2026", (24, 29))):
    zz = [z for z in best if a <= mv(z[8]) <= b]
    sp = [z for z in zz if z[8] > z[7]]
    print(f"Jan–Jun {j}: {len(zz)} Lieferungen, Liefertreue {sum(1 for z in zz if z[8] <= z[7]) / len(zz) * 100:.1f} %, "
          f"Lieferzeit {sum(z[8] - z[6] for z in zz) / len(zz):.1f} Tage, verspätet {len(sp)}, Ø Verzug {sum(z[8] - z[7] for z in sp) / len(sp):.1f} Tage")
