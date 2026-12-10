"""Daten für Abb. 3.80 „Start-Cockpit für die Leitung (operatives Controlling)“ (Kap. 3.9, Cockpit Leitung operativ).

Alle Werte aus dem Cockpit-Basismodell (../_cockpit/cockpit_modell.py): Umsatz, Gesamtleistung, DB I und Fixkosten je
Business Unit und Monat 2027 (Ist Januar–Juni, Forecast Juli–Dezember), Plan 2027 und Vorjahr 2026; ROI,
Produktivität und Auslastungsgrad des Unternehmens Januar–Juni 2027. Fixkosten je Business Unit = zurechenbare
Gemeinkosten (Material, Fertigung, Vertrieb, Verwaltung); „Zentrale“ = nicht zugeordnete Kosten abzüglich sonstiger
Erträge, aktivierte Eigenleistungen als ihre Leistung. Summe aller Einheiten: DB I − Fixkosten = Betriebsergebnis.
Ausgabe: start_leitung.json und start_leitung.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Start-Cockpit_fuer_die_Leitung_operatives_Controlling"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
D = M["finanzen"]["db"]
BU = [b["name"] for b in M["stamm"]["business_units"]] + ["Zentrale (ohne Business Unit)"]
JAHR = [("hr", range(36, 48)), ("plan", range(36, 48)), ("vj", range(24, 36))]


def wert(sz, b, zl, m):
    if sz == "hr":
        sz = "ist" if m <= M["zeit"]["ist_bis"] else "fc"
    elif sz == "vj":
        sz = "ist"
    return D[sz][b][zl][m] or 0.0


reihen = {}
for sz, ms in JAHR:
    reihen[sz] = {
        "umsatz": [[round(wert(sz, b, "umsatz", m), 1) for m in ms] for b in range(7)],
        "gesamtleistung": [[round(wert(sz, b, "gesamtleistung", m), 1) for m in ms] for b in range(7)],
        "db1": [[round(wert(sz, b, "db1", m), 1) for m in ms] for b in range(7)],
        "fix": [[round(wert(sz, b, "db1", m) - (wert(sz, b, "db3", m) if b < 6 else wert(sz, b, "betriebsergebnis", m)), 1)
                 for m in ms] for b in range(7)],
    }
K = G["kennzahlen"]
h1 = range(36, 42)
kz = {"ist": K(M, "ist", h1), "plan": K(M, "plan", h1), "vj": K(M, "vj", h1)}
kpi = {n: {s: round(kz[s][n], 5) for s in kz} for n in ("roi", "produktivitaet", "auslastungsgrad", "umsatzrendite",
                                                        "kapitalumschlag")}
daten = {"rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5, "bu": BU, "reihen": reihen, "kpi": kpi}
json.dump(daten, open(os.path.join(HIER, "start_leitung.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "start_leitung.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Business_Unit", "Umsatz_TEUR", "Gesamtleistung_TEUR", "DB_I_TEUR",
                "Fixkosten_TEUR"])
    for sz, ms in JAHR:
        for i, m in enumerate(ms):
            art = ("Ist" if m <= 41 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
            for b in range(7):
                r = reihen[sz]
                w.writerow([NAME[sz], 2024 + m // 12, i + 1, art, BU[b]] +
                           [str(r[k][b][i]).replace(".", ",") for k in ("umsatz", "gesamtleistung", "db1", "fix")])

# Kontrollsummen
s = lambda sz, k, ms=range(6): sum(reihen[sz][k][b][i] for b in range(7) for i in ms)
print(f"Umsatz Jan–Jun 2027 {s('hr', 'umsatz') / 1000:.1f} Mio. € (Plan {s('plan', 'umsatz') / 1000:.1f}, "
      f"VJ {s('vj', 'umsatz') / 1000:.1f}); Gesamtleistung {s('hr', 'gesamtleistung') / 1000:.1f}; "
      f"DB I {s('hr', 'db1') / 1000:.1f} = {s('hr', 'db1') / s('hr', 'gesamtleistung') * 100:.1f} %")
for sz in ("hr", "plan", "vj"):
    print(f"  {sz}: DB I Jahr {s(sz, 'db1', range(12)) / 1000:.1f}, Fixkosten Jahr {s(sz, 'fix', range(12)) / 1000:.1f}, "
          f"Betriebsergebnis {(s(sz, 'db1', range(12)) - s(sz, 'fix', range(12))) / 1000:.1f} Mio. €")
print("  ROI / Produktivität / Auslastungsgrad Ist:", {k: round(v["ist"] * 100, 1) for k, v in kpi.items() if k != "kapitalumschlag"})
