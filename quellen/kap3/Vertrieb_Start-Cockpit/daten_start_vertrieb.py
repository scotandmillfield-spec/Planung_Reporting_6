"""Daten für Abb. 3.108 „Vertrieb: Start-Cockpit“ (Kap. 3.9, Cockpit Vertrieb).

Alle Werte aus dem Cockpit-Basismodell und dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py):
Umsatz und DB I je Vertriebsregion und Monat 2027 (Ist Januar–Juni, Forecast Juli–Dezember), Plan 2027 und Vorjahr
2026 – Produkte und Objektprojekte, Region des Kunden; Liefertreue je Region (gelieferte Aufträge, Lieferung bis zum
bestätigten Termin) Januar–Juni 2027 und 2026, Ziel 95 %; Umsatz je Mitarbeiter, Vertriebskostenquote und
Reklamationsquote des Unternehmens. Ausgabe: start_vertrieb.json und start_vertrieb.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Start-Cockpit"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
K = M["stamm"]["kunden"]
REG = [r["name"] for r in M["stamm"]["regionen"]]
P = V["paare"]()
NR = len(REG)


def reihen(sz, m0):
    """Umsatz und DB I je Region für 12 Monate ab m0 (sz 'hr' = Ist/Forecast, sonst Szenario des Basismodells)."""
    u = [[0.0] * 12 for _ in range(NR)]
    d = [[0.0] * 12 for _ in range(NR)]
    for szx in (("ist", "fc") if sz == "hr" else (sz,)):
        for (k, a), werte in P[szx].items():
            r = K[k]["region"]
            for m, v in werte.items():
                if m0 <= m < m0 + 12:
                    u[r][m - m0] += v[2]
                    d[r][m - m0] += V["db1"](v)
    return [[round(x, 1) for x in z] for z in u], [[round(x, 1) for x in z] for z in d]


R = {}
for sz, m0 in (("hr", 36), ("plan", 36), ("vj", 24)):
    u, d = reihen("ist" if sz == "vj" else sz, m0)
    R[sz] = {"umsatz": u, "db1": d}

# Liefertreue je Region: Anzahl gelieferter Aufträge und davon pünktlich (Lieferung ≤ bestätigter Termin)
AU = M["vertrieb"]["auftraege"]["zeilen"]
lt = {}
for sz, m0 in (("ist", 36), ("vj", 24)):
    a0, a1 = V["monatsende_tag"](m0 - 1) + 1, V["monatsende_tag"](m0 + 5)
    n, p = [0] * NR, [0] * NR
    for x in AU:
        if a0 <= x[8] <= a1:
            r = K[x[1]]["region"]
            n[r] += 1
            p[r] += 1 if x[8] <= x[7] else 0
    lt[sz] = {"anzahl": n, "puenktlich": p}
ZIEL = M["kennzahlen"]["ziele_2027"]
kv = {sz: V["kennzahlen_vertrieb"](sz, range(36, 42)) for sz in ("ist", "plan", "vj")}
kpi = {n: {sz: round(kv[sz][n], 6) for sz in kv} for n in ("umsatz_je_fte", "vertriebskostenquote", "reklamationsquote")}
kpi["vertriebskosten"] = {sz: round(kv[sz]["vertriebskosten"], 1) for sz in kv}
kpi["fte"] = {sz: round(kv[sz]["fte_durchschnitt"], 1) for sz in kv}

# Navigationsspalte (200 px): zu lange Kurztitel aus seiten.json nur für die Linkliste dieser Seite kürzen
KURZ = {"Neu- und Bestandskundenanalyse": "Neu- und Bestandskunden"}
rahmen = G["rahmen_daten"](STEM)
for s in rahmen["seiten"]:
    s["titel"] = KURZ.get(s["titel"], s["titel"])
daten = {"rahmen": rahmen, "jahr": 2027, "ist_bis": 5, "regionen": REG, "reihen": R,
         "liefertreue": lt, "ziel_liefertreue": ZIEL["liefertreue"], "kpi": kpi}
json.dump(daten, open(os.path.join(HIER, "start_vertrieb.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "start_vertrieb.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Region", "Umsatz_TEUR", "DB_I_TEUR"])
    for sz in ("hr", "plan", "vj"):
        for i in range(12):
            art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
            for r in range(NR):
                w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, REG[r],
                            str(R[sz]["umsatz"][r][i]).replace(".", ","), str(R[sz]["db1"][r][i]).replace(".", ",")])

# Kontrollsummen
s = lambda sz, k, ms=range(6): sum(R[sz][k][r][i] for r in range(NR) for i in ms)
print(f"Umsatz Jan–Jun 2027 {s('hr', 'umsatz') / 1000:.1f} Mio. € (Plan {s('plan', 'umsatz') / 1000:.1f}, "
      f"VJ {s('vj', 'umsatz') / 1000:.1f}); Jahr HR {s('hr', 'umsatz', range(12)) / 1000:.1f}, "
      f"Plan {s('plan', 'umsatz', range(12)) / 1000:.1f}")
print(f"DB I (BU) Jan–Jun {s('hr', 'db1') / 1000:.2f} Mio. € (Plan {s('plan', 'db1') / 1000:.2f}, VJ {s('vj', 'db1') / 1000:.2f})")
print(f"Liefertreue Ist {sum(lt['ist']['puenktlich']) / sum(lt['ist']['anzahl']) * 100:.1f} %, "
      f"VJ {sum(lt['vj']['puenktlich']) / sum(lt['vj']['anzahl']) * 100:.1f} %")
print("KPI:", {k: v for k, v in kpi.items()})
