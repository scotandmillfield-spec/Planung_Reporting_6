"""Daten für Abb. 3.156 „Projekt-Finanzen“ (Kap. 3.9, Cockpit Projekte).

Für die 2027 laufenden Objektprojekte: Anzahlung, Teilschluss- und Schlussrechnungen, Zahlungen, offene und
überfällige Forderungen zum 30.06.2027 sowie der kumulierte Projekt-Cashflow seit Projektbeginn je Monat 2027
(Ist Januar–Juni, Forecast Juli–Dezember, Plan) aus dem Bereichsmodul Projekte (../_cockpit/bereich_projekte.py).
Cashflow = Einzahlungen (Anzahlung, bezahlte Rechnungen abzüglich verrechneter Anzahlung) − Einzelkosten.
Ausgabe: projektfinanzen.json und projektfinanzen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projekt-Finanzen"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
r1 = lambda v: round(v, 1)
projekte = []
for p in PJ["projekte"]:
    if not p["laufend_2027"]:
        continue
    R = p["_reihen"]
    x = B["kurz"](p)
    x.update({"cfk": [r1(sum(R["cf"][:m + 1])) for m in range(36, 48)],
              "cfkp": [r1(sum(R["cf_plan"][:m + 1])) for m in range(36, 48)],
              "ein": [r1(R["ein"][m]) for m in range(36, 48)], "aus": [r1(R["EK"][m]) for m in range(36, 48)],
              "rechnungen": [[z[0], z[1], z[2], z[3], z[4]] for z in p["finanzen"]["rechnungen"]]})
    projekte.append(x)
daten = {"rahmen": B["rahmen"](G, STEM), "stichtag": M["zeit"]["stichtag_tag"], "nl": PJ["stamm"]["niederlassungen"],
         "pl": sorted({x["pl"] for x in projekte}, key=lambda n: n.split()[-1]), "projekte": projekte}
json.dump(daten, open(os.path.join(HIER, "projektfinanzen.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
de, dat = B["de"], lambda t: "" if t is None else G["datum"](t).strftime("%d.%m.%Y")
with open(os.path.join(HIER, "projektfinanzen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Projekt_Nr", "Projekt", "Belegart", "Betrag_TEUR", "Belegdatum", "Faellig", "Zahlung"])
    for x in projekte:
        w.writerow([x["id"], x["name"], "AZ", de(x["az"]), dat(x["bi"]), dat(x["bi"]), dat(x["bi"])])
        for z in x["rechnungen"]:
            w.writerow([x["id"], x["name"], z[0], de(z[1]), dat(z[2]), dat(z[3]), dat(z[4])])
s = lambda k: sum(x[k] for x in projekte)
print(f"{len(projekte)} Projekte: Gesamtwert {s('gw'):,.0f}, AZ {s('az'):,.0f}, fakturiert {s('fakt'):,.0f} "
      f"({s('fakt') / s('gw') * 100:.1f} %, Anker 53,1 %), erhalten {s('erhalten'):,.0f}, offen {s('offen'):,.0f}, "
      f"überfällig {[round(sum(x['ueber'][i] for x in projekte)) for i in range(3)]}")
print("CF kum Juni", round(sum(x['cfk'][5] for x in projekte)), "= Summe cf", round(s('cf')), "; Plan Juni",
      round(sum(x['cfkp'][5] for x in projekte)), "; FC Dez", round(sum(x['cfk'][11] for x in projekte)), "Plan Dez",
      round(sum(x['cfkp'][11] for x in projekte)))
for x in projekte:
    print(x["id"], x["name"][:20], x["cfk"][5], x["cfkp"][5], x["cfk"][11], x["cfkp"][11], x["offen"], x["ueber"])
