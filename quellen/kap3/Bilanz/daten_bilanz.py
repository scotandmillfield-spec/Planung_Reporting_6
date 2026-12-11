"""Daten für Abb. 3.94 „Bilanz“ (Kap. 3.9, Cockpit Leitung operativ).

Bilanz des Cockpit-Basismodells über bereich_leitung_b.bilanz: Stichtage 2027 (31.03., 30.06. Ist; 30.09., 31.12.
Forecast) je mit Plan und Vorjahr (gleicher Stichtag 2026) sowie die Jahresenden 2024–2026, in Mio. €, abgestimmt
gerundet (jede Summe folgt aus ihren Zeilen, Aktiva = Passiva; Rundungsdifferenz höchstens 0,1 Mio. € an einer
Position). Liquide Mittel, Vorräte, Forderungen und Verbindlichkeiten LuL sowie das Eigenkapital sind kaufmännisch
gerundet wie auf den übrigen Seiten. Ausgabe: bilanz.json und bilanz.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Bilanz"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
b = B["bilanz"](M, G)
daten = {"rahmen": G["rahmen_daten"](STEM), "aktiva": b["aktiva"], "passiva": b["passiva"], "stichtag": b["stichtag"],
         "jahresende": b["jahresende"], "stichtage": [[k, n] for k, n, _ in B["STICHTAGE"]]}
json.dump(daten, open(os.path.join(HIER, "bilanz.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

d = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "bilanz.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Stichtag", "Szenario", "Seite", "Position", "Art", "Mio_EUR"])
    zeilen = [("Aktiva", k, n, a) for k, n, a in b["aktiva"]] + [("Passiva", k, n, a) for k, n, a in b["passiva"]]
    for j, r in b["jahresende"].items():
        for seite, k, n, a in zeilen:
            w.writerow([f"31.12.{j}", "Ist", seite, n, a, d(r[k])])
    for qk, qn, _ in B["STICHTAGE"]:
        for sk, sn in (("ist", "Ist" if qk in ("q1", "q2") else "Forecast"), ("plan", "Plan"), ("vj", "Vorjahr")):
            tag = qn if sk != "vj" else qn[:-4] + "2026"
            for seite, k, n, a in zeilen:
                w.writerow([tag, sn if sk != "vj" else "Ist", seite, n, a, d(b["stichtag"][qk][sk][k])])

z = b["stichtag"]["q2"]
print("Bilanz 30.06.2027 (Ist | Plan | Vorjahr), Mio. €")
for k in ("anlagevermoegen", "umlaufvermoegen", "aktiva", "eigenkapital", "rueckstellungen", "verbindlichkeiten", "passiva"):
    print(f"  {k:20s} {z['ist'][k]:7.1f} {z['plan'][k]:7.1f} {z['vj'][k]:7.1f}")
print("  Jahresenden Bilanzsumme:", {j: r["aktiva"] for j, r in b["jahresende"].items()}, "31.12.2027 FC", b["stichtag"]["q4"]["ist"]["aktiva"])
print("  EK-Quote 30.06.2027:", round(z["ist"]["eigenkapital"] / z["ist"]["aktiva"] * 100, 1), "%")
