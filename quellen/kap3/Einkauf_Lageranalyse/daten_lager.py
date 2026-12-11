"""Daten für Abb. 3.147 „Einkauf: Lageranalyse“ (Kap. 3.9, Cockpit Einkauf).

RHB-Bestand zum Monatsende (T€, zu Einstandspreisen EK-NN), Verbrauchswert und Zugangswert (T€) je Einkaufsartikel
mit Lager und Monat 2027 (Ist bis Juni, Forecast ab Juli), Plan 2027 und Vorjahr 2026 aus dem Cockpit-Basismodell
(../_cockpit/cockpit_modell.py: einkauf.bestand_wert, verbrauch, zugang, preis_ek_nn); Lager je Einkaufsartikel,
kalkulatorischer Zinssatz und Kennzahlformeln aus dem Bereichsmodul Einkauf (../_cockpit/bereich_einkauf_a.py,
lager_kennzahlen). Dazu Bestandsmenge, Bestellungen und Lieferzeit Januar–Juni 2027.
Ausgabe: lager.json und lager.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Lageranalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S, E = M["stamm"], M["einkauf"]
A = S["einkaufsartikel"]
r2 = lambda v: round(v, 2)
QUELLE = {"ist": ("ist", 36), "plan": ("plan", 36), "vj": ("ist", 24)}

zz = EA["zeilen"](M, X, "ist", range(36, 42))
artikel = []
for e, a in enumerate(A):
    if X["lager"][e] is None:
        continue
    reihen = {}
    for sz, (r, m0) in QUELLE.items():
        ms = range(m0, m0 + 12)
        reihen[sz] = {"bestand": [r2(E["bestand_wert"][r][e][m0 - 1])] + [r2(E["bestand_wert"][r][e][m]) for m in ms],
                      "verbrauch": [r2(E["verbrauch"][r][e][m] * E["preis_ek_nn"][r][e][m] / 1000) for m in ms],
                      "zugang": [r2(E["zugang"][r][e][m] * E["preis_ek_nn"][r][e][m] / 1000) for m in ms]}
    z = [x for x in zz if x[3] == e]
    artikel.append({"e": e, "id": a["id"], "name": a["name"], "wg": a["wg"], "einheit": a["einheit"], "lager": X["lager"][e],
                    "menge": [round(E["bestand_menge"]["ist"][e][m], 1) for m in range(36, 42)],
                    "best": [sum(x[10] for x in z if x[1] == m) for m in range(36, 42)],
                    "lief": sum(x[11] for x in z), "lz": sum(x[13] for x in z), **reihen})
daten = {
    "rahmen": G["rahmen_daten"](STEM), "ist_bis": 5, "zins": EA["KALK_ZINS"],
    "tage": [G["kalendertage"](m) for m in range(36, 48)],
    "wg": [w["name"] for w in S["warengruppen"]], "lager": [S["lager"][0]["name"], S["lager"][1]["name"]],
    "artikel": [[a["id"], a["name"], a["wg"], a["einheit"], a["lager"], a["menge"], a["best"], a["lief"], a["lz"],
                 [[a[sz][f] for f in ("bestand", "verbrauch", "zugang")] for sz in ("ist", "plan", "vj")]] for a in artikel],
}
json.dump(daten, open(os.path.join(HIER, "lager.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "lager.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Lager", "Warengruppe", "Einkaufsartikel", "Bestand_Monatsende_TEUR", "Verbrauchswert_TEUR", "Zugangswert_TEUR"])
    for a in artikel:
        for sz, (r, m0) in QUELLE.items():
            for i in range(12):
                art = ("Ist" if i <= 5 else "Forecast") if sz == "ist" else ("Plan" if sz == "plan" else "Ist")
                w.writerow([{"ist": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}[sz], 2026 if sz == "vj" else 2027, i + 1, art,
                            S["lager"][a["lager"]]["name"], S["warengruppen"][a["wg"]]["name"], a["name"],
                            *[str(a[sz][f][i + (1 if f == "bestand" else 0)]).replace(".", ",") for f in ("bestand", "verbrauch", "zugang")]])
# Kontrollsummen gegen lager_kennzahlen (Januar–Juni)
for sz in ("ist", "plan", "vj"):
    k = EA["lager_kennzahlen"](M, X, sz, range(36, 42))
    print(f"{sz:4s}: Bestand 30.06. {k['bestand_ende']:,.0f} T€, Ø {k['bestand_oe']:,.0f}, Umschlag {k['umschlag']:.2f}, Lagerdauer {k['lagerdauer']:.1f}, "
          f"Reichweite {k['reichweite']:.1f} Tage, Kapitalbindungskosten {k['kapitalbindungskosten']:,.0f} T€")
print(f"{len(artikel)} Artikel mit Lager; Bilanz RHB 30.06.2027 {M['finanzen']['bilanz']['ist']['rhb'][41]:,.0f} T€")
