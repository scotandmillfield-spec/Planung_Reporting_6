"""Daten für Abb. 3.177 „Personalkostenanalyse: Soll-Ist-Vergleich, Struktur und Entwicklung“ (Kap. 3.9).

Personalkosten (Löhne, Gehälter, Sozialabgaben; ohne Leiharbeit) je Kostenstelle × Personalkostenart × Monat aus
bereich_personal_b.personalkostenarten (Summe = Personalkosten des Cockpit-Basismodells): 'ist' 24 Monate (2026 als
Vorjahr, 2027 Ist bis Juni, danach Forecast), 'soll' = Plan 2027. Dazu Leiharbeitskosten und FTE je Kostenstelle
und Monat (Basismodell). Ausgabe: personalkosten.json und personalkosten.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personalkostenanalyse_Soll-Ist-Vergleich_Struktur_und_Entwicklung"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
PB = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_b.py"))
M = G["modell"]()
KA = PB["personalkostenarten"](M)
H = M["personal"]["monate"]
nK = len(M["stamm"]["kostenstellen"])
r = lambda v: round(v, 2)
daten = PA["seiten_basis"](M, STEM)
daten.update({"arten": KA["arten"], "art_gruppe": [KA["gruppen"].index(g) for g in KA["gruppen_der_arten"]],
              "kgruppen": KA["gruppen"],
              "ist": [[[r(v) for v in a] for a in k] for k in KA["ist"]], "soll": [[[r(v) for v in a] for a in k] for k in KA["plan"]],
              "leih": {"ist": [[r(H["ist"]["kosten_leiharbeit"][ki][m]) for m in range(24, 48)] for ki in range(nK)],
                       "soll": [[r(H["plan"]["kosten_leiharbeit"][ki][m]) for m in range(36, 48)] for ki in range(nK)]},
              "fte": {"ist": [[r(H["ist"]["fte"][ki][m]) for m in range(24, 48)] for ki in range(nK)],
                      "soll": [[r(H["plan"]["fte"][ki][m]) for m in range(36, 48)] for ki in range(nK)]}})
json.dump(daten, open(os.path.join(HIER, "personalkosten.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

K = M["stamm"]["kostenstellen"]
with open(os.path.join(HIER, "personalkosten.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Art", "Kostenstelle", "Bereich", "Personalkostenart", "Gruppe", "Betrag_TEUR"])
    for ki in range(nK):
        for a, art in enumerate(KA["arten"]):
            for i in range(24):
                art_s = "Ist" if i < 18 else "Forecast"
                w.writerow(["Ist/Forecast" if i >= 12 else "Vorjahr", 2026 + i // 12, i % 12 + 1, art_s if i >= 12 else "Ist",
                            f"{K[ki]['id']} {K[ki]['name']}", K[ki]["bereich"], art, KA["gruppen_der_arten"][a],
                            str(daten["ist"][ki][a][i]).replace(".", ",")])
            for i in range(12):
                w.writerow(["Soll", 2027, i + 1, "Plan", f"{K[ki]['id']} {K[ki]['name']}", K[ki]["bereich"], art,
                            KA["gruppen_der_arten"][a], str(daten["soll"][ki][a][i]).replace(".", ",")])
s = lambda t, a, b: sum(sum(x[a:b]) for k in t for x in k)
print(f"Personalkosten Jan–Jun 2027 {s(daten['ist'], 12, 18) / 1000:.1f} Mio. € (Soll {s(daten['soll'], 0, 6) / 1000:.1f}, VJ {s(daten['ist'], 0, 6) / 1000:.1f}); "
      f"Leiharbeit {sum(sum(x[12:18]) for x in daten['leih']['ist']) / 1000:.1f} (Soll {sum(sum(x[0:6]) for x in daten['leih']['soll']) / 1000:.1f})")
