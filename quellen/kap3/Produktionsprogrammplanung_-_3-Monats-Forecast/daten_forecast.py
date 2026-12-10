"""Daten für Abb. 3.125 „Produktionsprogrammplanung – 3-Monats-Forecast“ (Kap. 3.9, Cockpit Produktion).

Je Artikel: Absatz, Produktion (Gutmenge) und Fertigwarenbestand der Monate 2027 (Ist Januar–Juni, Forecast
Juli–Dezember), für Juli–September 2027 Anfangsbestand, disponierte Kundenaufträge, Mindestbestand, Losgröße,
geplante Fertigungsaufträge und DB-I-Quote (Januar–Juni 2027); je Anlagengruppe Belegungszeit und Plankapazität
Januar–Juni (Ist) und Juli–September (Forecast). Quelle: Cockpit-Basismodell und Bereichsmodul Produktion
(../_cockpit/bereich_produktion_a.py). Ausgabe: forecast.json und forecast.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Produktionsprogrammplanung_-_3-Monats-Forecast"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
A = S["artikel"]
Q = M["produktion"]["mengen"]["ist"]
T = P["programm"]["ist"]
h1, jahr = range(36, 42), range(36, 48)

art = []
for a, x in enumerate(A):
    q = P["forecast_q3"][a]
    gl = sum(T["gesamtleistung"][a][m] for m in h1)
    db = sum(T["db1"][a][m] for m in h1)
    art.append({"id": x["id"], "name": x["name"], "ag": x["ag"], "pg": x["pg"], "werk": x["werk"],
                "absatz": [Q["absatz"][a][m] for m in jahr], "prod": [Q["gut"][a][m] for m in jahr],
                "bestand": [Q["bestand"][a][m] for m in jahr], "bestand_vj": Q["bestand"][a][35],
                "ab": q["ab"], "disp": q["disp"], "mind": q["mindestbestand"], "los": q["losgroesse"],
                "lose": q["lose"], "gl": round(gl, 1), "db1": round(db, 1)})
AZ = M["produktion"]["anlagen"]["ist"]
gruppen = []
for gi, g in enumerate(S["anlagengruppen"]):
    ais = [i for i, an in enumerate(S["anlagen"]) if an["gruppe"] == gi]
    s = lambda f, ms: round(sum(AZ[f][ai][m] for ai in ais for m in ms), 1)
    gruppen.append({"name": g["name"], "anlagen": len(ais), "bel_h1": s("belegung", h1), "pk_h1": s("plankap", h1),
                    "bel": [s("belegung", [m]) for m in (42, 43, 44)], "pk": [s("plankap", [m]) for m in (42, 43, 44)]})
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"],
         "pg": [p["name"] for p in S["produktgruppen"]], "ag": [{"name": g["name"], "pg": g["pg"]} for g in S["artikelgruppen"]],
         "artikel": art, "gruppen": gruppen}
json.dump(daten, open(os.path.join(HIER, "forecast.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

with open(os.path.join(HIER, "forecast.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Werk", "Produktgruppe", "Artikelgruppe", "Artikel", "Bezeichnung", "Jahr", "Monat", "Art", "Absatz_Stk",
                "Produktion_Stk", "Bestand_Monatsende_Stk", "Disponierte_Auftraege_Q3_Stk", "Mindestbestand_Stk",
                "Losgroesse_Stk", "DB_I_Quote_H1"])
    for x in art:
        for i in range(12):
            w.writerow([daten["werke"][x["werk"]], daten["pg"][x["pg"]], daten["ag"][x["ag"]]["name"], x["id"], x["name"],
                        2027, i + 1, "Ist" if i < 6 else "Forecast", x["absatz"][i], x["prod"][i], x["bestand"][i],
                        x["disp"], x["mind"], x["los"], str(round(x["db1"] / x["gl"], 4)).replace(".", ",")])

# Kontrollsummen
s = lambda f, ms: sum(x[f][i] for x in art for i in ms)
print(f"Jan–Jun 2027: Absatz {s('absatz', range(6)):,} St., Produktion {s('prod', range(6)):,} St., Bestand 30.06. "
      f"{sum(x['ab'] for x in art):,}")
print(f"Jul–Sep 2027: Absatz FC {s('absatz', range(6, 9)):,}, Produktion FC {s('prod', range(6, 9)):,}, disponiert "
      f"{sum(x['disp'] for x in art):,}, Mindestbestand {sum(x['mind'] for x in art):,}, Bestand 30.09. "
      f"{sum(x['bestand'][8] for x in art):,}; Kontrolle AB + Produktion − Absatz = "
      f"{sum(x['ab'] for x in art) + s('prod', range(6, 9)) - s('absatz', range(6, 9)):,}")
for g in gruppen:
    print(f"  {g['name']:26s} Auslastung Jan–Jun {g['bel_h1'] / g['pk_h1'] * 100:5.1f} %, Jul–Sep "
          f"{sum(g['bel']) / sum(g['pk']) * 100:5.1f} % ({', '.join(f'{b / p * 100:.0f}' for b, p in zip(g['bel'], g['pk']))})")
