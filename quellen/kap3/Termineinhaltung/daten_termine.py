"""Daten für Abb. 3.135 „Termineinhaltung“ (Kap. 3.9, Cockpit Produktion).

Fertigungsaufträge aus dem Bereichsmodul Produktion (../_cockpit/bereich_produktion_a.py): je Monat des Plantermins
(Januar 2026 – Juni 2027) und Kostenstelle des Hauptarbeitsgangs Anzahl Aufträge, termintreue Aufträge
(Isttermin ≤ Plantermin), rückgemeldete Aufträge, Summen von Verzug, Δ Fertigungszeit und Δ Übergangszeit sowie die
Verteilung des Verzugs; dazu die Einzelsätze Januar–Juni 2027 mit mindestens zwei Tagen Verzug oder ohne Rückmeldung
(für die Auftragsliste). Termintreue Januar–Juni 2027 = 35,0 % (Anker), Ziel 90 %. Ausgabe: termine.json, termine.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Termineinhaltung"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
A = S["artikel"]
FERT = PA["FERT_KST"]
KS = {k["id"]: k for k in S["kostenstellen"]}
BINS = [-1, 0, 1, 2, 3, 4, 5, 6]                       # 6 = sechs und mehr Tage
agg = {}                                               # (monat, kst) → Zähler
liste = []
for f in P["auftraege"]["zeilen"]:
    nr, a, menge, kst, ai, start, wunsch, plan, start_ist, ist, fzp, fzi, uzp, uzi, m, status = f
    if not 24 <= m <= 41:
        continue
    k = agg.setdefault((m, kst), {"n": 0, "ok": 0, "fertig": 0, "verzug": 0, "dfz": 0, "duz": 0, "offen": 0, "bins": [0] * len(BINS)})
    k["n"] += 1
    if ist is None:
        k["offen"] += 1
    else:
        v = ist - plan
        k["fertig"] += 1
        k["ok"] += v <= 0
        k["verzug"] += v
        k["dfz"] += fzi - fzp
        k["duz"] += uzi - uzp
        k["bins"][BINS.index(max(-1, min(6, v)))] += 1
    if m >= 36 and (ist is None or ist - plan >= 2):
        liste.append([nr, a, menge, FERT.index(kst), start, wunsch, plan, ist, fzp, fzi, uzp, uzi, m - 24, status])
zeilen = [[m - 24, FERT.index(kst), k["n"], k["ok"], k["fertig"], k["verzug"], k["dfz"], k["duz"], k["offen"], k["bins"]] for (m, kst), k in sorted(agg.items())]
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"], "ziel": P["auftraege"]["ziel_termintreue"], "stichtag": M["zeit"]["stichtag_tag"],
         "kst": [{"id": k, "name": KS[k]["name"], "werk": KS[k]["werk"]} for k in FERT], "bins": BINS,
         "artikel": [[a["id"], a["name"]] for a in A], "agg": zeilen, "liste": liste}
json.dump(daten, open(os.path.join(HIER, "termine.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "termine.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat_Plantermin", "Kostenstelle", "Auftraege", "Termintreu", "Rueckgemeldet", "Summe_Verzug_Tage",
                "Summe_dFertigungszeit_Tage", "Summe_dUebergangszeit_Tage", "Ohne_Rueckmeldung"] + [f"Verzug_{b}{'+' if b == 6 else ''}_Tage" for b in BINS])
    for z in zeilen:
        w.writerow([2026 + z[0] // 12, z[0] % 12 + 1, FERT[z[1]]] + z[2:9] + z[9])
s = lambda i, ms: sum(z[i] for z in zeilen if z[0] in ms)
for name, ms in (("Jan–Jun 2027", range(12, 18)), ("Jan–Jun 2026", range(0, 6))):
    print(f"{name}: Aufträge {s(2, ms)}, Termintreue {s(3, ms) / s(2, ms) * 100:.1f} %, Ø Verzug {s(5, ms) / s(4, ms):.2f} Tage, "
          f"Ø ΔFZ {s(6, ms) / s(4, ms):.2f}, Ø ΔÜZ {s(7, ms) / s(4, ms):.2f}, ohne Rückmeldung {s(8, ms)}")
print("Liste", len(liste), "Kostenstellen", sorted(set(z[1] for z in zeilen)))
