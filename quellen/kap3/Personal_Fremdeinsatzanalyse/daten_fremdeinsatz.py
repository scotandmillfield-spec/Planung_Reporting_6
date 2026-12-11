"""Daten für Abb. 3.168 „Personal: Fremdeinsatzanalyse“ (Kap. 3.9, Cockpit Personal).

Aus dem Cockpit-Basismodell (Personal, Monatswerte je Kostenstelle): Anwesenheitsstunden eigener Mitarbeitender,
Fremdstunden (Leiharbeit) und Leiharbeitskosten je Kostenstelle und Monat für Januar 2026 – Dezember 2027 (Ist bis
Juni 2027, danach Forecast) und Plan. Fremdeinsatzquote = Fremdstunden / (Anwesenheits- + Fremdstunden).
Ausgabe: fremdeinsatz.json und fremdeinsatz.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Fremdeinsatzanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
MS = range(24, 48)
W = PA["monatswerte"](M, ["ist", "fremd", "kosten_leiharbeit"], MS, 1)
K = M["stamm"]["kostenstellen"]
daten = PA["seiten_basis"](M, STEM)
daten.update({"werte": W, "h_fte": {"2027": round(sum(G["arbeitstage"](m) for m in range(36, 42)) * PA["STUNDEN_TAG"], 1),
                                    "2026": round(sum(G["arbeitstage"](m) for m in range(24, 30)) * PA["STUNDEN_TAG"], 1)}})
json.dump(daten, open(os.path.join(HIER, "fremdeinsatz.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "fremdeinsatz.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Bereich", "Kostenstelle", "Anwesenheitsstunden", "Fremdstunden", "Leiharbeitskosten_TEUR"])
    for sz in ("ist", "plan"):
        for i, m in enumerate(MS):
            for ki, k in enumerate(K):
                w.writerow(["Ist/Forecast" if sz == "ist" else "Plan", 2024 + m // 12, m % 12 + 1, ("Ist" if m < 42 else "Forecast") if sz == "ist" else "Plan",
                            k["bereich"], k["id"] + " " + k["name"], dez(W[sz]["ist"][ki][i]), dez(W[sz]["fremd"][ki][i]), dez(W[sz]["kosten_leiharbeit"][ki][i])])
for sz, a in (("ist", 12), ("plan", 12), ("ist", 0)):
    e = sum(W[sz]["ist"][k][i] for k in range(len(K)) for i in range(a, a + 6)); f = sum(W[sz]["fremd"][k][i] for k in range(len(K)) for i in range(a, a + 6))
    print(f"{sz} {'2027' if a else '2026'} Jan–Jun: eigen {e:.0f} h, fremd {f:.0f} h, Quote {f / (e + f) * 100:.2f} %, Kosten "
          f"{sum(W[sz]['kosten_leiharbeit'][k][i] for k in range(len(K)) for i in range(a, a + 6)):.0f} T€")
