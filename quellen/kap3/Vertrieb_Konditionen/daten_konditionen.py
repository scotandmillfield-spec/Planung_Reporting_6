"""Daten für Abb. 3.118 „Vertrieb: Konditionen“ (Kap. 3.9, Cockpit Vertrieb).

Listenumsatz (VK-Brutto), Rabatte, Umsatz (VK-Netto), Skonti und Boni je Kunde für Januar–Juni 2027 (Ist, Plan) und
Januar–Juni 2026 (Vorjahr) aus dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py, paare()), nur Produktgeschäft:
Objektprojekte werden zu Vertragspreisen ohne Rabatte, Skonti und Boni abgerechnet und verwässerten die Quoten (Umsatz
Produkte 116,7 Mio. € wie Abb. 3.117; mit Projekten 128,0 Mio. €). Netto-Erlös = Umsatz − Skonti − Boni.
Ausgabe: konditionen.json und konditionen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Konditionen"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
TYP = ["Key Account", "Standard"]
P = V["paare"]()
NA = len(S["artikel"])
K = {}
for sz, ms, j in (("ist", range(36, 42), 0), ("ist", range(24, 30), 1), ("plan", range(36, 42), 2)):
    for (k, a), d in P[sz].items():
        if a >= NA:
            continue
        for m in ms:
            v = d.get(m)
            if v:
                x = K.setdefault(k, [[0.0] * 5 for _ in range(3)])[j]
                for i in range(5):
                    x[i] += v[i]
zeilen = [[k, S["kunden"][k]["region"], S["kunden"][k]["kg"], TYP.index(S["kunden"][k]["typ"]), S["kunden"][k]["verkaeufer"],
           [[round(x, 2) for x in r] for r in K[k]]] for k in sorted(K)]
daten = {"rahmen": G["rahmen_daten"](STEM), "regionen": [x["name"] for x in S["regionen"]], "typen": TYP,
         "kundengruppen": [x["name"] for x in S["kundengruppen"]], "verkaeufer": [x["name"] for x in S["verkaeufer"]],
         "kunden": [x["name"] for x in S["kunden"]],
         # [kunde, region, kundengruppe, kundentyp, verkäufer, [Ist 2027, Vorjahr 2026, Plan 2027: Listenumsatz, Rabatte,
         #  Umsatz, Skonti, Boni in T€, jeweils Januar–Juni]]
         "zeilen": zeilen}
json.dump(daten, open(os.path.join(HIER, "konditionen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "konditionen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Kunde", "Region", "Kundengruppe", "Kundentyp", "Verkaeufer", "Szenario", "Zeitraum", "Listenumsatz_TEUR", "Rabatte_TEUR",
                "Umsatz_TEUR", "Skonti_TEUR", "Boni_TEUR", "Netto_Erloes_TEUR"])
    for k, r, kg, t, vk, wr in zeilen:
        for (sz, zr), x in zip((("Ist", "Jan-Jun 2027"), ("Vorjahr", "Jan-Jun 2026"), ("Plan", "Jan-Jun 2027")), wr):
            w.writerow([S["kunden"][k]["name"], S["regionen"][r]["name"], S["kundengruppen"][kg]["name"], TYP[t], S["verkaeufer"][vk]["name"],
                        sz, zr, *[str(v).replace(".", ",") for v in x], str(round(x[2] - x[3] - x[4], 2)).replace(".", ",")])
for j, n in enumerate(("Ist", "VJ", "Plan")):
    s = [sum(z[5][j][i] for z in zeilen) for i in range(5)]
    print(f"{n:4s} Listenumsatz {s[0]:7.0f}  Rabatte {s[1]:6.0f} ({s[1] / s[0] * 100:.2f} %)  Umsatz {s[2]:7.0f}  Skonti {s[3]:5.0f} "
          f"({s[3] / s[0] * 100:.2f} %)  Boni {s[4]:5.0f} ({s[4] / s[0] * 100:.2f} %)  Netto {s[2] - s[3] - s[4]:7.0f}  "
          f"Konditionen {(s[1] + s[3] + s[4]) / s[0] * 100:.2f} %")
print("Kunden", len(zeilen))
