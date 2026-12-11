"""Daten für Abb. 3.149 „Einkauf: Lieferqualität“ (Kap. 3.9, Cockpit Einkauf).

Je Lieferant × Einkaufsartikel × Monat Januar–Juni 2027 und Vorjahr: Lieferungen, reklamierte Lieferungen,
EK-Volumen (EK-Netto, T€), Gutschriften für Rücklieferungen (T€, = Wert der Rücklieferungen zu EK-Netto) aus den
Einkaufszeilen des Cockpit-Basismodells (../_cockpit/cockpit_modell.py) und Wert der reklamierten Lieferungen
(Bestellwert der Bestellungen mit Reklamation, einkauf.bestellungen). Ziele aus dem Bereichsmodul Einkauf
(../_cockpit/bereich_einkauf_a.py). Ausgabe: lieferqualitaet.json und lieferqualitaet.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Lieferqualitaet"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
A, L = S["einkaufsartikel"], S["lieferanten"]
mv = G["monat_von_tag"]
rek = {}
for b in M["einkauf"]["bestellungen"]["zeilen"]:
    if b[9]:
        k = (mv(b[8]), b[1], b[2])
        rek[k] = rek.get(k, 0.0) + b[4]
zeilen = []   # [Szenario 0 Ist 2027 | 2 Vorjahr, Monat 0–5, Lieferant, Artikel, Lieferungen, reklamiert, EK-Volumen, Gutschrift, Wert reklamiert]
for s, sz in ((0, "ist"), (2, "vj")):
    for z in EA["zeilen"](M, X, sz, range(36, 42)):
        zeilen.append([s, z[1] % 12, z[2], z[3], z[11], z[14], round(z[6], 3), round(z[16], 3), round(rek.get((z[1], z[2], z[3]), 0.0), 3)])
daten = {
    "rahmen": G["rahmen_daten"](STEM), "ziele": EA["ZIELE_EINKAUF"],
    "wg": [w["name"] for w in S["warengruppen"]], "artikel": [[a["name"], a["wg"]] for a in A],
    "lieferanten": [[l["name"], l["wg"], l["einkaeufer"], l["land"]] for l in L],
    "einkaeufer": [b["name"] for b in S["einkaeufer"]], "laender": [x["name"] for x in S["laender"]],
    "zeilen": zeilen,
}
json.dump(daten, open(os.path.join(HIER, "lieferqualitaet.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "lieferqualitaet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Lieferant", "Warengruppe", "Einkaeufer", "Einkaufsartikel", "Lieferungen", "Lieferungen_reklamiert", "EK_Volumen_TEUR",
                "Gutschrift_Ruecklieferung_TEUR", "Wert_reklamierte_Lieferungen_TEUR"])
    for s, m, li, e, *v in zeilen:
        w.writerow([2027 if s == 0 else 2026, m + 1, L[li]["name"], S["warengruppen"][L[li]["wg"]]["name"], S["einkaeufer"][L[li]["einkaeufer"]]["name"],
                    A[e]["name"], *[str(x).replace(".", ",") for x in v]])
for s, j in ((0, 2027), (2, 2026)):
    t = [sum(z[c] for z in zeilen if z[0] == s) for c in range(4, 9)]
    print(f"Jan–Jun {j}: Lieferungen {t[0]}, reklamiert {t[1]} ({t[1] / t[0] * 100:.1f} %), EK-Volumen {t[2]:,.0f}, Gutschriften {t[3]:,.0f} "
          f"(Rücklaufquote {t[3] / t[2] * 100:.2f} %), Wert reklamiert {t[4]:,.0f} (Gutschriftenquote {t[3] / t[4] * 100:.1f} %)")
