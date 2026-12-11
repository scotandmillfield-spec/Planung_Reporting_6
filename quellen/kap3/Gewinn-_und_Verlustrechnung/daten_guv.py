"""Daten für Abb. 3.95 „Gewinn- und Verlustrechnung“ (Kap. 3.9, Cockpit Leitung operativ).

GuV des Cockpit-Basismodells (Gesamtkostenverfahren) über bereich_leitung_b.guv: je Zeitraum (Juni 2027,
Januar–Juni 2027, Gesamtjahr 2027 als Hochrechnung) die Szenarien Ist bzw. Hochrechnung, Plan und Vorjahr in Mio. €,
Aufwendungen negativ. Die Werte sind abgestimmt gerundet: Jede Summe im Bild folgt aus ihren Zeilen; Summenzeilen
behalten ihren kaufmännisch gerundeten Wert, die Rundungsdifferenz (höchstens 0,1 Mio. €) trägt eine Einzelposition.
Gesamtleistung wie im Start-Cockpit (Umsatz vor Skonti und Boni + Bestandsveränderung + aktivierte Eigenleistungen);
die Erlösschmälerungen folgen als eigene Zeile. Dazu Monatsreihen 2027 (Ist/Forecast, Plan) und 2026 je Zeile.
Ausgabe: guv.json und guv.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Gewinn-_und_Verlustrechnung"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
g = B["guv"](M, G)
daten = {"rahmen": G["rahmen_daten"](STEM), "schema": g["schema"], "zeitraum": g["zeitraum"],
         "reihen": {sk: {k: [round(v, 2) for v in r] for k, r in g["reihen"][sk].items()} for sk in g["reihen"]}}
json.dump(daten, open(os.path.join(HIER, "guv.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

d = lambda v: str(v).replace(".", ",")
NAME = {"monat": "Juni 2027", "kum": "Januar–Juni 2027", "jahr": "Gesamtjahr 2027"}
with open(os.path.join(HIER, "guv.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Zeitraum", "Position", "Art", "Ist_bzw_Hochrechnung_Mio_EUR", "Plan_Mio_EUR", "Vorjahr_Mio_EUR"])
    for zk in ("monat", "kum", "jahr"):
        for k, n, a in g["schema"]:
            z = g["zeitraum"][zk]
            w.writerow([NAME[zk], n, {"s": "Summe", "p": "Position", "u": "davon"}[a], d(z["ist"][k]), d(z["plan"][k]), d(z["vj"][k])])
    for sk, name in (("ist", "Ist/Forecast 2027"), ("plan", "Plan 2027"), ("vj", "Ist 2026")):
        for k, n, a in g["schema"]:
            for i, v in enumerate(daten["reihen"][sk][k]):
                w.writerow([f"{name} Monat {i + 1}", n, "Monatswert", d(v), "", ""])

z = g["zeitraum"]["kum"]
print("GuV Januar–Juni 2027 (Ist | Plan | Vorjahr), Mio. €")
for k in ("umsatz", "gesamtleistung", "rohergebnis", "betriebsergebnis", "ergebnis_vor_steuern", "jahresueberschuss"):
    print(f"  {k:22s} {z['ist'][k]:7.1f} {z['plan'][k]:7.1f} {z['vj'][k]:7.1f}")
a = M["kennzahlen"]["anker_2027h1"]
assert z["ist"]["umsatz"] == round(a["umsatz"]["ist"] / 1000, 1) and z["ist"]["gesamtleistung"] == round(a["gesamtleistung"]["ist"] / 1000, 1)
assert z["ist"]["betriebsergebnis"] == round(a["betriebsergebnis"]["ist"] / 1000, 1)
print("  Rundungsanpassungen (0,1 Mio. €):", g["anpassungen"])
