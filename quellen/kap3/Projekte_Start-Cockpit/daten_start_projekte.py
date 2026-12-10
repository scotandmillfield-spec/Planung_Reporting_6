"""Daten für Abb. 3.150 „Projekte Start-Cockpit“ (Kap. 3.9, Cockpit Projekte).

Alle Werte aus dem Cockpit-Basismodell und dem Bereichsmodul Projekte (../_cockpit/bereich_projekte.py):
je Objektprojekt Leistung (POC) und Einzelkosten je Monat 2027 (Ist Januar–Juni, Forecast Juli–Dezember), Plan 2027
und Vorjahr 2026, Fakturierung, Terminverzug und Risikoindex; produktive Stunden und Sollstunden des
Montageservice je Niederlassung. Kennzahlen: DB-I-Quote, Produktivität Montage, Ø Terminverzug,
Fakturierungsgrad, Ø Risikoindex – jeweils der 2027 laufenden Projekte. Ausgabe: start_projekte.json/.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Projekte_Start-Cockpit"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)
r1 = lambda v: round(v, 1)

projekte = []
for p in PJ["projekte"]:
    R = p["_reihen"]
    x = B["kurz"](p)
    x.update({
        "l27": [r1(v) for v in R["L"][36:48]], "k27": [r1(v) for v in R["EK"][36:48]],
        "lp27": [r1(v) for v in R["LP"][36:48]], "kp27": [r1(v) for v in R["EKP"][36:48]],
        "l26": [r1(v) for v in R["L"][24:36]], "k26": [r1(v) for v in R["EK"][24:36]],
        "fakt_plan": r1(sum(R["FAP"][:42])), "fakt_vj": r1(sum(R["FA"][:30])),
        "laufend_vj": p["start"] <= 29 and p["ende_fc_m"] >= 24,
    })
    projekte.append(x)
RS = PJ["ressourcen"]
ress = {sz: {f: [r1(sum(v for reihe in nl for v in reihe)) for nl in RS[sz][f]] for f in ("produktiv", "soll")}
        for sz in ("ist", "plan", "vj")}
daten = {"rahmen": B["rahmen"](G, STEM), "nl": PJ["stamm"]["niederlassungen"], "gt": PJ["stamm"]["gebaeudetypen"],
         "ziel_db": M["kennzahlen"]["ziele_2027"]["projekte_db_quote"], "projekte": projekte, "ress": ress}
json.dump(daten, open(os.path.join(HIER, "start_projekte.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

de = B["de"]
with open(os.path.join(HIER, "start_projekte.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Projekt_Nr", "Projekt", "Niederlassung", "Status", "Jahr", "Monat", "Art", "Leistung_TEUR",
                "Einzelkosten_TEUR", "Plan_Leistung_TEUR", "Plan_Einzelkosten_TEUR"])
    for x in projekte:
        for j, (l, k, lp, kp) in ((2026, ("l26", "k26", None, None)), (2027, ("l27", "k27", "lp27", "kp27"))):
            for i in range(12):
                if not (x[l][i] or (lp and x[lp][i])):
                    continue
                art = "Forecast" if j == 2027 and i > 5 else "Ist"
                w.writerow([x["id"], x["name"], daten["nl"][x["nl"]], x["status"], j, i + 1, art, de(x[l][i]), de(x[k][i]),
                            de(x[lp][i]) if lp else "", de(x[kp][i]) if kp else ""])

# Kontrollsummen (Anker: DB-I-Quote 4,7 %, Fakturierungsgrad 53,1 %, Terminverzug 32 Tage, Produktivität 70,7 %)
K = G["kennzahlen"](M, "ist", range(36, 42))
lauf = [x for x in projekte if x["laufend"]]
L = sum(sum(x["l27"][:6]) for x in projekte)
Ko = sum(sum(x["k27"][:6]) for x in projekte)
print(f"DB-I-Quote Jan–Jun 2027: {(L - Ko) / L * 100:.1f} % (Modell {K['projekte_db_quote'] * 100:.1f} %), "
      f"DB I {L - Ko:.0f} T€, Leistung {L:.0f} T€")
print(f"Fakturierungsgrad {sum(x['fakt'] for x in lauf) / sum(x['gw'] for x in lauf) * 100:.1f} % "
      f"(Modell {K['projekte_fakturierungsgrad'] * 100:.1f} %), Ø Terminverzug "
      f"{sum(x['verzug'] for x in lauf) / len(lauf):.1f} Tage (Modell {K['projekte_terminverzug']:.1f}), "
      f"Produktivität {sum(ress['ist']['produktiv']) / sum(ress['ist']['soll']) * 100:.1f} % "
      f"(Modell {K['produktivitaet_montage'] * 100:.1f} %)")
print(f"Laufende Projekte {len(lauf)}, Ø Risikoindex brutto {sum(x['rb'] for x in lauf) / len(lauf):.1f}, "
      f"netto {sum(x['rn'] for x in lauf) / len(lauf):.1f}; DB I 2027 Ist+FC "
      f"{sum(sum(x['l27']) - sum(x['k27']) for x in projekte):.0f}, Plan "
      f"{sum(sum(x['lp27']) - sum(x['kp27']) for x in projekte):.0f}, Vorjahr "
      f"{sum(sum(x['l26']) - sum(x['k26']) for x in projekte):.0f} T€")
vj = [x for x in projekte if x["laufend_vj"]]
print(f"Vorjahr: Fakturierungsgrad {sum(x['fakt_vj'] for x in vj) / sum(x['gw'] for x in vj) * 100:.1f} %, "
      f"Terminverzug {sum(x['verzug'] for x in vj) / len(vj):.1f} Tage; Plan-Fakturierungsgrad "
      f"{sum(x['fakt_plan'] for x in lauf) / sum(x['aw'] for x in lauf) * 100:.1f} %")
