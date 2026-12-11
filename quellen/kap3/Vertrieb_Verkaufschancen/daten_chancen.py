"""Daten für Abb. 3.116 „Vertrieb: Verkaufschancen“ (Kap. 3.9, Cockpit Vertrieb).

Verkaufschancen des Produktgeschäfts aus dem Bereichsmodul Vertrieb, Teil b (../_cockpit/bereich_vertrieb_b.py,
verkaufschancen(): sechs Prozessstufen Aufnahme › Selektion › Projektierung › Angebot › Verhandlung › Auftrag, jedes
Angebot ist eine Chance ab der Stufe Angebot). Verdichtet je Region × Kundengruppe × Produktgruppe: abgeschlossene
Chancen Januar–Juni 2027 und Januar–Juni 2026 (Abschlussdatum) mit erreichten und verlorenen Chancen je Stufe und
Verweildauer, dazu die offenen Chancen am 30.06.2027 je Stufe (Pipeline, gewichtet mit der Stufenwahrscheinlichkeit).
Ausgabe: chancen.json und chancen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Verkaufschancen"
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_b.py"))
V, G, M = B["V"], B["G"], B["M"]()
S = M["stamm"]
mt = B["monat_von_tag"]
ST, WK = B["STUFEN"], B["STUFEN_WAHRSCHEINLICHKEIT"]
VC = B["verkaufschancen"]()["zeilen"]

def neu():
    # je Zeitraum (0 = Jan–Jun 2027, 1 = Jan–Jun 2026): erreicht n[6], w[6], verloren n[6], w[6], Tage Σ[5], Tage n[5]
    return {"p": [[[0.0] * 6 for _ in range(4)] + [[0.0] * 5 for _ in range(2)] for _ in range(2)],
            "o": [[0.0] * 6 for _ in range(3)], "ae": 0.0}            # offen n, w, gewichtet w je Stufe

agg = {}
for nr, k, vk, ag, wert, beginn, stufe, status, ende, tage, grund, ang, aw in VC:
    kd = S["kunden"][k]
    z = agg.setdefault((kd["region"], kd["kg"], S["artikelgruppen"][ag]["pg"]), neu())
    if status == "offen":
        z["o"][0][stufe] += 1
        z["o"][1][stufe] += wert
        z["o"][2][stufe] += wert * WK[stufe]
        continue
    m = mt(ende)
    p = 0 if 36 <= m <= 41 else 1 if 24 <= m <= 29 else None
    if p is None:
        continue
    q = z["p"][p]
    for s in range(stufe + 1):
        q[0][s] += 1
        q[1][s] += wert
        if s < 5 and tage[s] is not None:
            q[4][s] += tage[s]
            q[5][s] += 1
    if status == "verloren":
        q[2][stufe] += 1
        q[3][stufe] += wert
    elif p == 0:
        z["ae"] += aw

r1 = lambda x: round(x, 1)
zeilen = [[r, kg, pg, [[[r1(x) for x in reihe] for reihe in per] for per in z["p"]], [[r1(x) for x in reihe] for reihe in z["o"]], r1(z["ae"])]
          for (r, kg, pg), z in sorted(agg.items())]
daten = {"rahmen": G["rahmen_daten"](STEM), "stufen": ST, "wahrscheinlichkeit": WK,
         "regionen": [x["name"] for x in S["regionen"]], "kundengruppen": [x["name"] for x in S["kundengruppen"]],
         "pg": [x["name"] for x in S["produktgruppen"]],
         # [region, kundengruppe, produktgruppe, [Zeitraum 2027, 2026: [erreicht n[6], erreicht w[6], verloren n[6],
         #  verloren w[6], Σ Verweiltage[5], Anzahl mit Verweildauer[5]]], [offen n[6], offen w[6], gewichtet w[6]],
         #  Auftragswert der gewonnenen Chancen 2027] – Werte in T€ (Angebotswert bzw. geschätztes Volumen)
         "zeilen": zeilen}
json.dump(daten, open(os.path.join(HIER, "chancen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

with open(os.path.join(HIER, "chancen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Region", "Kundengruppe", "Produktgruppe", "Zeitraum", "Stufe", "Erreicht_Anzahl", "Erreicht_Wert_TEUR",
                "Verloren_Anzahl", "Verloren_Wert_TEUR", "Verweiltage_Summe", "Verweiltage_Anzahl", "Offen_Anzahl",
                "Offen_Wert_TEUR", "Offen_gewichtet_TEUR"])
    c = lambda x: str(x).replace(".", ",")
    for r, kg, pg, per, o, ae in zeilen:
        for p, name in ((0, "Jan-Jun 2027"), (1, "Jan-Jun 2026")):
            for s in range(6):
                q = per[p]
                w.writerow([S["regionen"][r]["name"], S["kundengruppen"][kg]["name"], S["produktgruppen"][pg]["name"], name,
                            ST[s], *[c(q[n][s]) for n in range(4)], *([c(q[4][s]), c(q[5][s])] if s < 5 else ["", ""]),
                            *([c(o[n][s]) for n in range(3)] if p == 0 else ["", "", ""])])

# Kontrollsummen
for p, name in ((0, "2027"), (1, "2026")):
    e = [sum(z[3][p][0][s] for z in zeilen) for s in range(6)]
    print(f"Jan–Jun {name}: erreicht {[int(x) for x in e]}, Abschlussquote {e[5] / e[0] * 100:.1f} %")
print(f"Gewonnen 2027 Auftragswert {sum(z[5] for z in zeilen):.0f} T€ (Auftragseingang "
      f"{G['kennzahlen'](M, 'ist', range(36, 42))['auftragseingang']:.0f}); offen {int(sum(sum(z[4][0]) for z in zeilen))} Chancen, "
      f"{sum(sum(z[4][1]) for z in zeilen):.0f} T€, gewichtet {sum(sum(z[4][2]) for z in zeilen):.0f} T€")
