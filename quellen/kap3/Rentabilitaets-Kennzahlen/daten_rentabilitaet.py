"""Daten für Abb. 3.82 „Rentabilitäts-Kennzahlen“ (Kap. 3.9, Cockpit Leitung operativ).

Alle Werte aus dem Cockpit-Basismodell über kennzahlen() und die GuV: je Jahr 2024–2027 für zwei Zeiträume –
„h1“ Januar–Juni (Ist; Rentabilitäten annualisiert) und „jahr“ Gesamtjahr (2024–2026 Ist, 2027 Hochrechnung =
Ist Januar–Juni + Forecast Juli–Dezember). Plan: Ergebnisgrößen für alle Jahre, Rentabilitäten nur 2027 (das Modell
führt eine Planbilanz erst ab 2027).
Rentabilitäten: ROI = Betriebsergebnis / Ø betriebsnotwendiges Vermögen, Eigenkapitalrentabilität = Jahresüberschuss /
Ø Eigenkapital, Gesamtkapitalrentabilität = (Jahresüberschuss + Zinsaufwand) / Ø Gesamtkapital.
Ergebnisrechnung: EBITDA − Abschreibungen = EBIT (= Betriebsergebnis) + Finanzergebnis = Ergebnis vor Steuern −
Steuern (Ertragsteuern + sonstige Steuern) = Jahresüberschuss. Ausgabe: rentabilitaet.json und rentabilitaet.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Rentabilitaets-Kennzahlen"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
K, SU, mi = G["kennzahlen"], G["summe"], G["mi"]
JAHRE = [2024, 2025, 2026, 2027]
QUOTEN = ["roi", "eigenkapitalrentabilitaet", "gesamtkapitalrentabilitaet"]
ERGEBNIS = ["ebitda", "abschreibungen", "ebit", "finanzergebnis", "ergebnis_vor_steuern", "steuern", "jahresueberschuss"]


def satz(sz, ms):
    k = K(M, sz, ms)
    out = {q: (round(k[q], 5) if q in k else None) for q in QUOTEN}
    out.update({"ebitda": k["ebitda"], "abschreibungen": k["abschreibungen"], "ebit": k["betriebsergebnis"],
                "finanzergebnis": SU(M, "guv", "finanzergebnis", sz, ms),
                "ergebnis_vor_steuern": k["ergebnis_vor_steuern"],
                "steuern": SU(M, "guv", "steuern_ee", sz, ms) + SU(M, "guv", "sonstige_steuern", sz, ms),
                "jahresueberschuss": k["jahresueberschuss"]})
    for e in ERGEBNIS:
        out[e] = round(out[e], 1)
    return out


daten = {"rahmen": G["rahmen_daten"](STEM), "jahre": JAHRE, "quoten": QUOTEN, "ergebnis": ERGEBNIS}
for per, bis in (("h1", 6), ("jahr", 12)):
    ist, plan = [], []
    for j in JAHRE:
        ms = range(mi(j, 1), mi(j, bis) + 1)
        ist.append(satz("hr" if (j == 2027 and bis == 12) else "ist", ms))
        plan.append(satz("plan", ms))
    daten[per] = {"ist": {f: [x[f] for x in ist] for f in QUOTEN + ERGEBNIS},
                  "plan": {f: [x[f] for x in plan] for f in QUOTEN + ERGEBNIS}}
json.dump(daten, open(os.path.join(HIER, "rentabilitaet.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

d = lambda v: "" if v is None else str(v).replace(".", ",")
with open(os.path.join(HIER, "rentabilitaet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Zeitraum", "Jahr", "Szenario", "ROI", "Eigenkapitalrentabilitaet", "Gesamtkapitalrentabilitaet",
                "EBITDA_TEUR", "Abschreibungen_TEUR", "EBIT_TEUR", "Finanzergebnis_TEUR", "Ergebnis_vor_Steuern_TEUR",
                "Steuern_TEUR", "Jahresueberschuss_TEUR"])
    for per, name in (("h1", "Januar–Juni"), ("jahr", "Gesamtjahr")):
        for i, j in enumerate(JAHRE):
            for sz in ("ist", "plan"):
                art = "Plan" if sz == "plan" else ("Hochrechnung" if (j == 2027 and per == "jahr") else "Ist")
                w.writerow([name, j, art] + [d(daten[per][sz][f][i]) for f in QUOTEN + ERGEBNIS])

for per in ("h1", "jahr"):
    x = daten[per]
    print(per, "ROI", [round(v * 100, 1) for v in x["ist"]["roi"]], "Plan 2027", round(x["plan"]["roi"][3] * 100, 1),
          "| EKR", [round(v * 100, 1) for v in x["ist"]["eigenkapitalrentabilitaet"]], round(x["plan"]["eigenkapitalrentabilitaet"][3] * 100, 1),
          "| GKR", [round(v * 100, 1) for v in x["ist"]["gesamtkapitalrentabilitaet"]], round(x["plan"]["gesamtkapitalrentabilitaet"][3] * 100, 1))
    for e in ERGEBNIS:
        print(f"   {e:22s} Ist {[round(v / 1000, 1) for v in x['ist'][e]]} Plan {[round(v / 1000, 1) for v in x['plan'][e]]}")
    i = 3
    a = x["ist"]
    assert abs(a["ebitda"][i] - a["abschreibungen"][i] - a["ebit"][i]) < 0.2
    assert abs(a["ebit"][i] + a["finanzergebnis"][i] - a["ergebnis_vor_steuern"][i]) < 0.2
    assert abs(a["ergebnis_vor_steuern"][i] - a["steuern"][i] - a["jahresueberschuss"][i]) < 0.2
