"""Daten für Abb. 3.173 „Personal: Qualifikationsanalyse“ (Kap. 3.9, Cockpit Personal).

Pflichtqualifikationen mit Nachweisen und Qualifikationsmaßnahmen 2027 aus bereich_personal_b.qualifikationen
(Katalog mit Qualifikationsgruppe, Gültigkeit, Prüfung, Kosten; Status zum Stichtag 30.06.2027) und die am Stichtag
aktiven Mitarbeitenden (Personalnummer, Kostenstelle, Mitarbeitergruppe, Beruf). Ausgabe: qualifikation.json und
qualifikation.csv.
"""
import csv
import datetime as dt
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Qualifikationsanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
PB = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_b.py"))
M = G["modell"]()
P = PB["personen"](M)
Q = PB["qualifikationen"](M)
st = Q["stichtag"]
akt = [i for i, z in enumerate(P["zeilen"]) if z[3] <= st and (z[4] is None or z[4] > st)]
idx = {i: n for n, i in enumerate(akt)}                       # Personenindex → Index in der Seitenliste
daten = PA["seiten_basis"](M, STEM)
daten.update({"gruppen": PB["GRUPPEN"], "qgruppen": Q["gruppen"], "katalog": Q["katalog"], "status": Q["status"],
              "stichtag": st, "jahr": Q["jahr"], "berufe": P["berufe"],
              "personen": [[P["ids"][i], P["zeilen"][i][0], P["zeilen"][i][5], P["zeilen"][i][7]] for i in akt],
              "nachweise": [[idx[n[0]], *n[1:]] for n in Q["nachweise"]],
              "massnahmen": [[idx[m[0]], *m[1:]] for m in Q["massnahmen"]]})
json.dump(daten, open(os.path.join(HIER, "qualifikation.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

T0 = dt.date(2024, 1, 1)
datum = lambda t: "" if t is None else (T0 + dt.timedelta(days=t)).strftime("%d.%m.%Y")
K = M["stamm"]["kostenstellen"]
with open(os.path.join(HIER, "qualifikation.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Satzart", "Personalnummer", "Kostenstelle", "Mitarbeitergruppe", "Beruf", "Qualifikationsgruppe", "Qualifikation",
                "Gueltig_von", "Gueltig_bis", "Plan_von", "Plan_bis", "Ist_von", "Ist_bis", "Status", "Kosten_EUR"])
    pers = daten["personen"]
    kopf = lambda p: [pers[p][0], f"{K[pers[p][1]]['id']} {K[pers[p][1]]['name']}", PB["GRUPPEN"][pers[p][2]], P["berufe"][pers[p][3]]]
    for n in daten["nachweise"]:
        k = Q["katalog"][n[1]]
        w.writerow(["Nachweis", *kopf(n[0]), Q["gruppen"][k["gruppe"]], k["name"], datum(n[2]), datum(n[3]) if n[3] is not None else "unbefristet" if n[2] is not None else "",
                    "", "", "", "", "fehlt" if n[2] is None else ("abgelaufen" if n[3] is not None and n[3] < st else "gültig"), ""])
    for m in daten["massnahmen"]:
        k = Q["katalog"][m[1]]
        w.writerow(["Maßnahme", *kopf(m[0]), Q["gruppen"][k["gruppe"]], k["name"], "", "", datum(m[2]), datum(m[3]), datum(m[4]), datum(m[5]),
                    Q["status"][m[6]], m[7]])
nw = daten["nachweise"]
fehl = sum(1 for n in nw if n[2] is None or (n[3] is not None and n[3] < st))
print(f"Aktive {len(akt)}; Pflichtnachweise {len(nw)}, fehlend/abgelaufen {fehl} ({fehl / len(nw) * 100:.1f} %); Maßnahmen {len(daten['massnahmen'])}, "
      f"Status {dict(zip(Q['status'], [sum(1 for m in daten['massnahmen'] if m[6] == s) for s in range(5)]))}; Kosten Plan 2027 "
      f"{sum(m[7] for m in daten['massnahmen']) / 1000:.0f} T€")
