"""Daten für Abb. 3.138 „Einkauf: Start-Cockpit“ (Kap. 3.9, Cockpit Einkauf).

Alle Werte aus dem Cockpit-Basismodell (../_cockpit/cockpit_modell.py) und dem Bereichsmodul Einkauf
(../_cockpit/bereich_einkauf_a.py): EK-Volumen je Warengruppe und Monat 2027 (Ist Januar–Juni, Forecast Juli–
Dezember), Plan 2027 und Vorjahr 2026; je Warengruppe für Januar–Juni (Ist, Plan, Vorjahr) Verhandlungsbasis,
EK-Volumen, Bestellungen, Lieferungen, pünktliche Lieferungen und Lieferzeit-Tage; Kosten und FTE der
Kostenstelle Einkauf. Ausgabe: start_einkauf.json und start_einkauf.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_Start-Cockpit"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
WG = [w["name"] for w in S["warengruppen"]]
A = S["einkaufsartikel"]
H1, JAHR = range(36, 42), range(36, 48)
r1 = lambda v: round(v, 1)

# EK-Volumen je Warengruppe und Monat (T€): hr = Ist/Forecast 2027, plan = Plan 2027, vj = Ist 2026
reihen = {}
for sz in ("hr", "plan", "vj"):
    w = [[0.0] * 12 for _ in WG]
    for z in EA["zeilen"](M, X, sz, JAHR):
        w[A[z[3]]["wg"]][z[1] % 12] += z[6]
    reihen[sz] = [[r1(v) for v in r] for r in w]

# Januar–Juni je Warengruppe: [Verhandlungsbasis, EK-Volumen, Bestellungen, Lieferungen, pünktlich, Lieferzeit-Tage]
h1 = {}
for sz in ("ist", "plan", "vj"):
    w = [[0.0] * 6 for _ in WG]
    for z in EA["zeilen"](M, X, sz, H1):
        x = w[A[z[3]]["wg"]]
        x[0] += z[5]
        x[1] += z[6]
        x[2] += z[10] if sz != "plan" else EA["anz_bestellungen"](z[6])
        x[3] += z[11]
        x[4] += z[12]
        x[5] += z[13]
    h1[sz] = [[r1(v) for v in r] for r in w]

K = {sz: EA["kennzahlen_einkauf"](M, X, sz, H1) for sz in ("ist", "plan", "vj")}
gesamt = {sz: {"kosten": round(K[sz]["kosten_einkauf"], 2), "fte": round(K[sz]["fte_einkauf"], 3)} for sz in K}
ziele = {k: M["kennzahlen"]["ziele_2027"][k] for k in ("liefertreue_lieferanten", "lieferzeit_lieferanten", "saving_quote")}
daten = {"rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "ist_bis": 5, "wg": WG, "reihen": reihen, "h1": h1,
         "gesamt": gesamt, "ziele": ziele}
json.dump(daten, open(os.path.join(HIER, "start_einkauf.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "start_einkauf.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Warengruppe", "EK_Volumen_TEUR"])
    for sz in ("hr", "plan", "vj"):
        for i in range(12):
            art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
            for g, n in enumerate(WG):
                w.writerow([NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, n, dez(reihen[sz][g][i])])

# Kontrollsummen (Abgleich mit kennzahlen_einkauf und den Ankern)
s = lambda sz, bis=6: sum(reihen[sz][g][i] for g in range(len(WG)) for i in range(bis))
print(f"EK-Volumen Jan–Jun 2027 {s('hr') / 1000:.1f} Mio. € (Plan {s('plan') / 1000:.1f}, VJ {s('vj') / 1000:.1f}); "
      f"Jahr HR {s('hr', 12) / 1000:.1f}, Plan {s('plan', 12) / 1000:.1f}, VJ {s('vj', 12) / 1000:.1f}")
for sz in ("ist", "plan", "vj"):
    k = K[sz]
    print(f"  {sz}: Saving-Quote {k['saving_quote'] * 100:.1f} %, EK-Vol./FTE {k['ek_volumen_je_fte'] / 1000:.2f} Mio. €, "
          f"Kosten/Bestellung {k['kosten_je_bestellung']:.0f} €" +
          (f", Liefertreue {k['liefertreue'] * 100:.1f} %, Lieferzeit {k['lieferzeit']:.1f} Tage" if "liefertreue" in k else ""))
