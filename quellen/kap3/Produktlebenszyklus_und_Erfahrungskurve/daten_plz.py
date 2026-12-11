"""Daten für Abb. 3.106 „Produktlebenszyklus und Erfahrungskurve“ (Kap. 3.9, Cockpit Leitung strategisch).

Je Artikel (60 Artikel der Business Units mit Produktumsatz): Umsatz 2024–2027 (2027 = Ist Januar–Juni + Forecast),
DB I 2027, Alter, Lebenszyklusphase, Entwicklungskosten, kumuliertes Ergebnis (DB I seit Markteinführung −
Entwicklungskosten) und je Jahr seit der Markteinführung bis zum Plan 2030 Umsatz, DB I, kumulierte Menge, kumuliertes
Ergebnis und variable Stückkosten. 2024–2027 aus dem Basismodell (Vertrieb, Produktion, Stückkosten), Jahre vor 2024
und Plan 2028–2030 aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py (`strategie_b()["plz"]`, Anlaufkurve,
Erfahrungskurve 85 %, Planwachstum je Phase). Ausgabe: plz.json und plz.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Produktlebenszyklus_und_Erfahrungskurve"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA, SB = SG["strategie_a"](), SG["strategie_b"]()
P = SB["plz"]
r1 = lambda v: None if v is None else round(v, 1)
artikel = []
for a in P["artikel"]:
    artikel.append({"id": a["id"], "name": a["name"], "bu": a["bu"], "alter": a["alter"], "phase": a["phase"],
                    "start": a["markteinfuehrung"], "u27": r1(a["umsatz_2027"]), "uj": [r1(v) for v in a["umsatz_jahre"]],
                    "db27": r1(a["db_2027"]), "entw": r1(a["entwicklungskosten"]), "erg": r1(a["ergebnis_kum_2027"]),
                    "be": a["break_even_jahr"],
                    "j": [[j["jahr"], j["art"], r1(j["umsatz"]), r1(j["db"]), round(j["menge_kum"]), r1(j["ergebnis_kum"]),
                           None if j["stueckkosten"] is None else round(j["stueckkosten"], 2),
                           None if j["lernkurve"] is None else round(j["lernkurve"], 2)] for j in a["jahre"]]})
bus = sorted({a["bu"] for a in artikel})
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "bu": [[b, SA["bu"][b]["name"]] for b in bus], "phasen": P["phasen"],
         "lernrate": P["lernrate"], "plan_wachstum": P["plan_wachstum"], "artikel": artikel}
json.dump(daten, open(os.path.join(HIER, "plz.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

dz = lambda v, nk=1: "" if v is None else f"{v:.{nk}f}".replace(".", ",")
with open(os.path.join(HIER, "plz.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Business_Unit", "Artikel", "Bezeichnung", "Phase", "Alter_Jahre", "Markteinfuehrung", "Entwicklungskosten_TEUR",
                "Jahr", "Art", "Umsatz_TEUR", "DB_I_TEUR", "Menge_kumuliert_Stueck", "Ergebnis_kumuliert_TEUR",
                "Stueckkosten_variabel_EUR", "Lernkurve_85_EUR"])
    art = {"ist": "Ist", "hr": "Ist Jan–Jun + Forecast", "plan": "Plan"}
    for a in artikel:
        for j in a["j"]:
            w.writerow([SA["bu"][a["bu"]]["name"], a["id"], a["name"], a["phase"], dz(a["alter"]), dz(a["start"]), dz(a["entw"]),
                        j[0], art[j[1]] if j[0] >= 2024 else "Ist (Anlaufkurve)", dz(j[2]), dz(j[3]), j[4], dz(j[5]), dz(j[6], 2), dz(j[7], 2)])

# Kontrollsummen
for b in bus:
    xs = [a for a in artikel if a["bu"] == b]
    print(f"{SA['bu'][b]['name']:28} {len(xs)} Artikel, Umsatz 2027 {sum(a['u27'] for a in xs) / 1000:.1f} Mio. € "
          f"(Modell-BU {SA['bu'][b]['umsatz_2027'] / 1000:.1f}); Phasen", {p: sum(1 for a in xs if a["phase"] == p) for p in P["phasen"]})
lt = next(a for a in artikel if a["id"] == "LT20")
print("LT20:", lt["phase"], lt["alter"], "Break-even", lt["be"], "Stückkosten", lt["j"][0][6], "→", lt["j"][-4][6], "Lernkurve", lt["j"][-4][7])
