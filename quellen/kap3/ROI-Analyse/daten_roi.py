"""Daten für Abb. 3.83 „ROI-Analyse“ (Kap. 3.9, Cockpit Leitung operativ) – Kennzahlenbaum nach Du Pont.

Blätter aus dem Cockpit-Basismodell je Jahr 2024–2027 für zwei Zeiträume: „h1“ Januar–Juni (Ist) und „jahr“
Gesamtjahr (2024–2026 Ist, 2027 Hochrechnung = Ist Januar–Juni + Forecast Juli–Dezember), dazu Plan 2027:
Umsatz, DB I, Fixkosten (= DB I − Betriebsergebnis: Gemeinkosten und zentrale Kosten abzüglich sonstiger Erträge),
Ø betriebsnotwendiges Anlagevermögen (immaterielle VG + Sachanlagen) und Umlaufvermögen (Vorräte + Forderungen LuL)
der Monatsenden; „monate“ = Länge des Zeitraums für die Annualisierung. Die Seite rechnet die Knoten:
Betriebsergebnis = DB I − Fixkosten · Umsatzrendite = Betriebsergebnis / Umsatz · betriebsnotwendiges Vermögen =
Anlage- + Umlaufvermögen · Kapitalumschlag = Umsatz × 12 / Monate / Vermögen · ROI = Umsatzrendite × Kapitalumschlag.
Ausgabe: roi.json und roi.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "ROI-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_a.py"))
K, mi = G["kennzahlen"], G["mi"]
JAHRE = [2024, 2025, 2026, 2027]
FELDER = ["umsatz", "db1", "fix", "av", "uv"]


def satz(sz, ms):
    k = K(M, sz, ms)
    teile = [B["bnv_teile"](M, sz, m) for m in ms]
    av, uv = sum(t[0] for t in teile) / len(teile), sum(t[1] for t in teile) / len(teile)
    assert abs(av + uv - k["bnv"]) < 0.01
    x = {"umsatz": round(k["umsatz"], 1), "db1": round(k["db1"], 1), "fix": round(k["db1"] - k["betriebsergebnis"], 1),
         "av": round(av, 1), "uv": round(uv, 1)}
    roi = (x["db1"] - x["fix"]) / x["umsatz"] * x["umsatz"] * 12 / len(ms) / (x["av"] + x["uv"])
    assert abs(roi - k["roi"]) < 2e-5, (roi, k["roi"])
    return x, k


daten = {"rahmen": G["rahmen_daten"](STEM), "jahre": JAHRE}
kontrolle = {}
for per, bis in (("h1", 6), ("jahr", 12)):
    ist, kz = zip(*[satz("hr" if (j == 2027 and bis == 12) else "ist", range(mi(j, 1), mi(j, bis) + 1)) for j in JAHRE])
    plan, kp = satz("plan", range(mi(2027, 1), mi(2027, bis) + 1))
    daten[per] = {"monate": bis, "ist": {f: [x[f] for x in ist] for f in FELDER}, "plan": plan}
    kontrolle[per] = (kz, kp)
json.dump(daten, open(os.path.join(HIER, "roi.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

d = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "roi.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Zeitraum", "Jahr", "Szenario", "Monate", "Umsatz_TEUR", "DB_I_TEUR", "Fixkosten_TEUR",
                "Betr_Anlagevermoegen_TEUR", "Betr_Umlaufvermoegen_TEUR", "Betriebsergebnis_TEUR", "Umsatzrendite",
                "Kapitalumschlag", "ROI"])
    for per, name in (("h1", "Januar–Juni"), ("jahr", "Gesamtjahr")):
        n = daten[per]["monate"]
        zeilen = [(j, "Hochrechnung" if (j == 2027 and per == "jahr") else "Ist", {f: daten[per]["ist"][f][i] for f in FELDER})
                  for i, j in enumerate(JAHRE)] + [(2027, "Plan", daten[per]["plan"])]
        for j, art, x in zeilen:
            be, v = x["db1"] - x["fix"], x["av"] + x["uv"]
            w.writerow([name, j, art, n] + [d(x[f]) for f in FELDER] +
                       [d(round(be, 1)), d(round(be / x["umsatz"], 5)), d(round(x["umsatz"] * 12 / n / v, 4)),
                        d(round(be * 12 / n / v, 5))])

for per in ("h1", "jahr"):
    kz, kp = kontrolle[per]
    print(per, "ROI Ist", [round(k["roi"] * 100, 1) for k in kz], "Plan", round(kp["roi"] * 100, 1),
          "| Umsatzrendite", [round(k["umsatzrendite"] * 100, 1) for k in kz], round(kp["umsatzrendite"] * 100, 1),
          "| Kapitalumschlag", [round(k["kapitalumschlag"], 2) for k in kz], round(kp["kapitalumschlag"], 2))
    x = daten[per]
    for f in FELDER:
        print(f"   {f:7s} Ist {[round(v / 1000, 1) for v in x['ist'][f]]} Plan {round(x['plan'][f] / 1000, 1)}")
