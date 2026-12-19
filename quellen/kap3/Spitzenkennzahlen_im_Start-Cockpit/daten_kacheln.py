"""Daten für Abb. 3.81 „Spitzenkennzahlen im Start-Cockpit“ (Kap. 3.9, Cockpit Leitung operativ).

Dieselben Werte wie das Start-Cockpit (Abb. 3.80) aus dem Cockpit-Basismodell: Umsatz, Gesamtleistung, DB I und
Fixkosten je Business Unit und Monat 2027 (Ist Januar–Juni, Forecast Juli–Dezember), Plan 2027 und Vorjahr 2026.
Zusätzlich je Stichmonat (kumuliert ab Januar): ROI mit Umsatzrendite und Kapitalumschlag, Produktivität der
Fertigung und der operative Cashflow (Cashflow aus laufender Geschäftstätigkeit) des Unternehmens.
Fixkosten je Business Unit = zurechenbare Gemeinkosten; „Zentrale“ = nicht zugeordnete Kosten abzüglich sonstiger
Erträge. Ausgabe: kacheln.json und kacheln.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Spitzenkennzahlen_im_Start-Cockpit"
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
# Kennzahlen des Unternehmens kumuliert Januar bis Monat k (k = 1 … 12); Produktivität nur für Ist- und Planmonate
kum = {}
for name, sz, start in (("hr", "hr", 36), ("plan", "plan", 36), ("vj", "ist", 24)):
    liste = []
    for k in range(1, 13):
        kz = K(M, sz if not (name == "hr" and k <= 6) else "ist", range(start, start + k))
        liste.append({"roi": round(kz["roi"], 5), "umsatzrendite": round(kz["umsatzrendite"], 5),
                      "kapitalumschlag": round(kz["kapitalumschlag"], 4),
                      "produktivitaet": round(kz["produktivitaet"], 5) if "produktivitaet" in kz else None})
    kum[name] = {f: [x[f] for x in liste] for f in liste[0]}
CF = M["finanzen"]["cashflow"]
cf = {"hr": [round(CF["ist" if m < 42 else "fc"]["cf_laufende_geschaeftstaetigkeit"][m], 1) for m in range(36, 48)],
      "plan": [round(CF["plan"]["cf_laufende_geschaeftstaetigkeit"][m], 1) for m in range(36, 48)],
      "vj": [round(CF["ist"]["cf_laufende_geschaeftstaetigkeit"][m], 1) for m in range(24, 36)]}
seiten = {s["nr"]: s["stem"] for s in json.load(open(os.path.join(HIER, "..", "_cockpit", "seiten.json"), encoding="utf-8"))["seiten"]}
ziele = {"rentabilitaet": seiten["3.82"], "db": seiten["3.85"], "erfolg": seiten["3.87"], "finanzen": seiten["3.91"],
         "bu": seiten["3.86"], "leistung": seiten["3.123"]}
daten = {"rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5, "bu": BU, "reihen": reihen, "kum": kum,
         "cf": cf, "ziele": ziele}
json.dump(daten, open(os.path.join(HIER, "kacheln.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
d = lambda v: "" if v is None else str(v).replace(".", ",")
with open(os.path.join(HIER, "kacheln.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Einheit", "Umsatz_TEUR", "Gesamtleistung_TEUR", "DB_I_TEUR",
                "Fixkosten_TEUR", "Cashflow_operativ_TEUR", "ROI_kumuliert", "Produktivitaet_kumuliert"])
    for sz, ms in JAHR:
        for i, m in enumerate(ms):
            art = ("Ist" if m <= 41 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
            r = reihen[sz]
            for b in range(7):
                w.writerow([NAME[sz], 2024 + m // 12, i + 1, art, BU[b]] + [d(r[k][b][i]) for k in
                           ("umsatz", "gesamtleistung", "db1", "fix")] + ["", "", ""])
            w.writerow([NAME[sz], 2024 + m // 12, i + 1, art, "Unternehmen"] +
                       [d(round(sum(r[k][b][i] for b in range(7)), 1)) for k in ("umsatz", "gesamtleistung", "db1", "fix")] +
                       [d(cf[sz][i]), d(kum[sz]["roi"][i]), d(kum[sz]["produktivitaet"][i])])

s = lambda sz, k, ms=range(6): sum(reihen[sz][k][b][i] for b in range(7) for i in ms)
print(f"Umsatz Jan–Jun 2027 {s('hr', 'umsatz') / 1000:.1f} Mio. € (Plan {s('plan', 'umsatz') / 1000:.1f}, VJ {s('vj', 'umsatz') / 1000:.1f}); "
      f"DB I {s('hr', 'db1') / 1000:.1f} = {s('hr', 'db1') / s('hr', 'gesamtleistung') * 100:.1f} % der Gesamtleistung")
print(f"ROI {kum['hr']['roi'][5] * 100:.1f} % (Plan {kum['plan']['roi'][5] * 100:.1f}, VJ {kum['vj']['roi'][5] * 100:.1f}) = "
      f"{kum['hr']['umsatzrendite'][5] * 100:.2f} % × {kum['hr']['kapitalumschlag'][5]:.2f}; Hochrechnung Dez {kum['hr']['roi'][11] * 100:.1f} %")
print(f"Produktivität {kum['hr']['produktivitaet'][5] * 100:.1f} % (Plan {kum['plan']['produktivitaet'][5] * 100:.1f}, VJ {kum['vj']['produktivitaet'][5] * 100:.1f})")
print(f"Operativer Cashflow Jan–Jun {sum(cf['hr'][:6]) / 1000:.1f} Mio. € (Plan {sum(cf['plan'][:6]) / 1000:.1f}, VJ {sum(cf['vj'][:6]) / 1000:.1f}); Jahr HR {sum(cf['hr']) / 1000:.1f}")
print(f"Fixkosten Jahr HR {s('hr', 'fix', range(12)) / 1000:.1f}, DB I Jahr HR {s('hr', 'db1', range(12)) / 1000:.1f} Mio. €")
