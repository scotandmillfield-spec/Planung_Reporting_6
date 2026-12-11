"""Daten für Abb. 3.163 „Personal: Bedarfsplanung“ (Kap. 3.9, Cockpit Personal).

Aus dem Bereichsmodul Personal (../_cockpit/bereich_personal_a.py, Teil bedarfsplanung): Personalbedarf 2028 je
Kostenstelle in FTE – Bedarf für direkte und indirekte Leistung und für Fehlzeiten = Bruttobedarf; − Plan-Bestand
31.12.2027 = Nettobedarf; Neubedarf (auf halbe Stellen gerundet) und Plan-Neubestand; dazu die Prämissen
(Arbeitsvolumen, Mengenfaktor, Fremdeinsatz-, Mehrarbeits- und Fehlzeitenquote). Ausgabe: bedarfsplanung.json/.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Personal_Bedarfsplanung"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M = G["modell"]()
X = PA["personal_a"](M)
K = M["stamm"]["kostenstellen"]
F = ["plan_bestand", "bedarf_direkt", "bedarf_indirekt", "bedarf_fehlzeiten", "bruttobedarf", "nettobedarf", "neubedarf",
     "plan_neubestand", "volumen", "menge", "q_fremd", "q_fremd_ist", "q_mehrarbeit", "q_fehlzeiten"]
werte = [[b[f] if f != "volumen" else round(b[f]) for f in F] for b in X["bedarfsplanung"]]
daten = PA["seiten_basis"](M, STEM)
daten.update({"felder": F, "werte": werte, "h_fte": X["sollstunden_fte_2028"]})
json.dump(daten, open(os.path.join(HIER, "bedarfsplanung.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "bedarfsplanung.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Bereich", "Kostenstelle"] + F)
    for ki, k in enumerate(K):
        w.writerow([k["bereich"], k["id"] + " " + k["name"]] + [dez(v) for v in werte[ki]])
s = lambda i: sum(r[i] for r in werte)
print("Unternehmen 2028 (FTE): " + ", ".join(f"{f} {s(i):.1f}" for i, f in enumerate(F[:8])), "· Sollstunden/FTE", X["sollstunden_fte_2028"])
