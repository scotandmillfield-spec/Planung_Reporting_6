"""Daten für Abb. 3.159 „Personal: Start-Cockpit“ (Kap. 3.9, Cockpit Personal).

Aus dem Cockpit-Basismodell und dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py): Kernkennzahlen
Januar–Juni 2027 (Ist, Plan bzw. Ziel, Vorjahr) für das Unternehmen und je Bereich sowie die Chargeable ratio der
Fertigungskostenstellen je Monat 2027 (Ist Januar–Juni, Forecast Juli–Dezember), Plan 2027 und Vorjahr 2026.
Ausgabe: start_personal.json und start_personal.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Start_Cockpit"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
K, H = M["stamm"]["kostenstellen"], M["personal"]["monate"]
ZIEL = M["kennzahlen"]["ziele_2027"]
auswahl = [("Unternehmen", list(range(len(K))))] + [(o["name"], o["kst"]) for o in X["organisation"]]
FELDER = ["chargeable_ratio", "fte", "stellenplan_fte", "besetzungsquote", "krankenquote", "mehrarbeitsquote",
          "fremdeinsatzquote", "fluktuationsquote", "personalkosten", "koepfe"]
kz, reihen = [], []
for name, ks in auswahl:
    e = {}
    for sz in ("ist", "plan", "vj"):
        k = PA["kennzahlen_personal"](M, X, sz, range(36, 42), ks)
        if sz == "plan":
            k["fluktuationsquote"] = ZIEL["fluktuationsquote"]
        e[sz] = {f: (None if k.get(f) is None else round(k[f], 5 if f not in ("personalkosten", "fte", "stellenplan_fte") else 2))
                 for f in FELDER}
    kz.append(e)
    fert = [ki for ki in ks if K[ki]["db_gruppe"] == "FERT"]
    r = {}
    for sz, ms, s in (("hr", range(36, 48), "ist"), ("plan", range(36, 48), "plan"), ("vj", range(24, 36), "ist")):
        r[sz] = [round((sum(H[s]["produktiv"][ki][m] + H[s]["indirekt"][ki][m] for ki in fert) /
                        sum(H[s]["ist"][ki][m] for ki in fert)), 5) if fert else None for m in ms]
    reihen.append(r)
daten = PA["seiten_basis"](M, STEM)
daten.update({"auswahl": [a[0] for a in auswahl], "kz": kz, "cr": reihen, "ist_bis": 5})
json.dump(daten, open(os.path.join(HIER, "start_personal.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
dez = lambda v: "" if v is None else str(v).replace(".", ",")
with open(os.path.join(HIER, "start_personal.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Auswahl", "Kennzahl", "Ist_2027_H1", "Plan_2027_H1", "Vorjahr_2026_H1"])
    for (name, _), e in zip(auswahl, kz):
        for f in FELDER:
            w.writerow([name, f, dez(e["ist"][f]), dez(e["plan"][f]), dez(e["vj"][f])])
    w.writerow([])
    w.writerow(["Auswahl", "Monat", "Chargeable_ratio_Ist_FC_2027", "Chargeable_ratio_Plan_2027", "Chargeable_ratio_2026"])
    for (name, _), r in zip(auswahl, reihen):
        if r["hr"][0] is not None:
            for i in range(12):
                w.writerow([name, i + 1, dez(r["hr"][i]), dez(r["plan"][i]), dez(r["vj"][i])])
u = kz[0]
print("Unternehmen Jan–Jun 2027 (Ist | Plan | VJ):")
for f in FELDER:
    print(f"  {f:18} {u['ist'][f]} | {u['plan'][f]} | {u['vj'][f]}")
