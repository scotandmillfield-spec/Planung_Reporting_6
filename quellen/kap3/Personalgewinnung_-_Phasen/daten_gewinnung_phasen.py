"""Daten für Abb. 3.165 „Personalgewinnung – Phasen“ (Kap. 3.9, Cockpit Personal).

Aus dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py, Teil Personalgewinnung): Stellen (Kostenstelle,
Mitarbeitergruppe, Qualifikation, Ausschreibung, Vertrag, Start, Status) und Bewerbungen als Einzelsätze (Stelle,
Kanal, Eingang, Tage je Phase, erreichte Phase, Ergebnis, Kosten) bis zum Stichtag 30.06.2027. Kennzahlen rechnet die
Seite aus den Einzelsätzen. Ausgabe: gewinnung_phasen.json und gewinnung_phasen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personalgewinnung_-_Phasen"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
D = PA["gewinnung_daten"](M, X)
daten = PA["seiten_basis"](M, STEM)
daten.update(D)
json.dump(daten, open(os.path.join(HIER, "gewinnung_phasen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
K = M["stamm"]["kostenstellen"]
datum = lambda t: "" if t is None else G["datum"](t).strftime("%d.%m.%Y")
with open(os.path.join(HIER, "gewinnung_phasen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Bewerbung", "Stelle", "Kostenstelle", "Mitarbeitergruppe", "Qualifikation", "Kanal", "intern", "Eingang"] +
               ["Tage_" + p.replace(" ", "_") for p in D["phasen"]] + ["erreichte_Phase", "Ergebnis", "Kosten_EUR"])
    for i, b in enumerate(D["bewerbungen"]):
        s = D["stellen"][b[0]]
        w.writerow([f"B{30001 + i}", X["stellen"][b[0]]["nr"], K[s[0]]["id"] + " " + K[s[0]]["name"], D["gruppen"][s[1]],
                    D["qualifikationen"][s[2]], D["kanaele"][b[1]]["name"], "ja" if D["kanaele"][b[1]]["intern"] else "nein",
                    datum(b[2])] + ["" if v is None else v for v in b[3:9]] + [D["phasen"][b[9]], b[10], b[11]])
a, e = D["perioden"]["ist"]
bw = [b for b in D["bewerbungen"] if a <= b[2] <= e]
print(f"Bewerbungen Jan–Jun 2027 {len(bw)}, Verträge {sum(1 for b in bw if b[9] >= 4)}, Kosten {sum(b[11] for b in bw) / 1000:.1f} T€, "
      f"offene Stellen 30.06. {sum(1 for s in D['stellen'] if s[6] == 0)}; JSON {os.path.getsize(os.path.join(HIER, 'gewinnung_phasen.json')) // 1024} KB")
