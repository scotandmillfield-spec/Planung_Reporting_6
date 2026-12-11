"""Daten für Abb. 3.91 „Cash-Flow-Analyse“ (Kap. 3.9, Cockpit Leitung operativ).

Kapitalflussrechnung (indirekt) des Cockpit-Basismodells über bereich_leitung_b.kapitalfluss: liquide Mittel am
Anfang, Cashflow aus laufender Geschäftstätigkeit (Jahresüberschuss, Abschreibungen, Veränderungen von Rückstellungen,
Vorräten, Forderungen, Verbindlichkeiten LuL und übrigen Posten), Investitions- und Finanzierungstätigkeit, liquide
Mittel am Ende, freie Kreditlinie (12 Mio. € abzüglich Kontokorrent) und Liquiditätsreserve. Je Zeitraum (Juni,
Januar–Juni, Gesamtjahr 2027 als Hochrechnung) und je Monat 2027 mit Plan und Vorjahr, in Mio. €, abgestimmt gerundet:
Endbestand = Anfang + drei Cashflows, jeder Cashflow = Summe seiner Zeilen; Anfangs- und Endbestand wie in der Bilanz,
Jahresüberschuss und Abschreibungen wie in der GuV. Ausgabe: cashflow.json und cashflow.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Cash-Flow-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
c = B["kapitalfluss"](M, G)
kk = {sk: [round(M["finanzen"]["bilanz"]["ist" if m < 42 else "fc"]["kontokorrent"][m] / 1000, 1) for m in range(36, 48)]
      for sk in ("ist",)}
kk["plan"] = [round(M["finanzen"]["bilanz"]["plan"]["kontokorrent"][m] / 1000, 1) for m in range(36, 48)]
kk["vj"] = [round(M["finanzen"]["bilanz"]["ist"]["kontokorrent"][m] / 1000, 1) for m in range(24, 36)]
daten = {"rahmen": G["rahmen_daten"](STEM), "schema": c["schema"], "zeitraum": c["zeitraum"], "monate": c["monate"],
         "kontokorrent": kk}
json.dump(daten, open(os.path.join(HIER, "cashflow.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

d = lambda v: str(v).replace(".", ",")
NAME = {"monat": "Juni 2027", "kum": "Januar–Juni 2027", "jahr": "Gesamtjahr 2027"}
MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
with open(os.path.join(HIER, "cashflow.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Zeitraum", "Position", "Ist_bzw_Forecast_Mio_EUR", "Plan_Mio_EUR", "Vorjahr_Mio_EUR"])
    for zk in ("monat", "kum", "jahr"):
        for k, n, a in c["schema"]:
            z = c["zeitraum"][zk]
            w.writerow([NAME[zk], n, d(z["ist"][k]), d(z["plan"][k]), d(z["vj"][k])])
    for i, mo in enumerate(MON):
        for k, n, a in c["schema"]:
            w.writerow([f"{mo} 2027" + (" (Forecast)" if i > 5 else ""), n, d(c["monate"]["ist"][i][k]),
                        d(c["monate"]["plan"][i][k]), d(c["monate"]["vj"][i][k])])

z = c["zeitraum"]["kum"]
print("Kapitalfluss Januar–Juni 2027 (Ist | Plan | Vorjahr), Mio. €")
for k in ("anfang", "cf_laufend", "cf_investition", "cf_finanzierung", "ende", "liquiditaetsreserve"):
    print(f"  {k:20s} {z['ist'][k]:7.1f} {z['plan'][k]:7.1f} {z['vj'][k]:7.1f}")
print("  liquide Mittel Monatsende 2027:", [x["ende"] for x in c["monate"]["ist"]])
print("  Kontokorrent 2027:", kk["ist"])
assert z["ist"]["ende"] == round(M["finanzen"]["bilanz"]["ist"]["liquide_mittel"][41] / 1000, 1)
