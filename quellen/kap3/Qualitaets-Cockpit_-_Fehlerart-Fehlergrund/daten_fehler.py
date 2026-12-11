"""Daten für Abb. 3.137 „Qualitäts-Cockpit – Fehlerart/Fehlergrund“ (Kap. 3.9, Cockpit Produktion).

Fehlermeldungen aus dem Bereichsmodul Produktion (../_cockpit/bereich_produktion_a.py, Abschnitt Fehlerfälle): je Monat
(Januar 2026 – Juni 2027), Produktgruppe, Fehlerart (Ausschuss, 2. Wahl, Reklamation) und Fehlergrund (neun Gründe in
vier Kategorien) die fehlerhafte Menge in Stück und die Anzahl Fehlermeldungen. Die Mengen je Monat, Produktgruppe und
Fehlerart stimmen mit den Ausschuss-, 2.-Wahl- und Reklamationsmengen des Cockpit-Modells überein (Abb. 3.136).
Ausgabe: fehler.json und fehler.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Qualitaets-Cockpit_-_Fehlerart-Fehlergrund"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
F = P["fehler"]
ARTEN = list(F["fehlerarten"])
zeilen = [[z[0] - 24, z[1], ARTEN.index(z[2]), z[3], z[4], z[5]] for z in F["zeilen"]]
daten = {"rahmen": G["rahmen_daten"](STEM), "pg": [p["name"] for p in S["produktgruppen"]],
         "pg_werk": [1 if p["bu"] in (0, 1) else 0 for p in S["produktgruppen"]], "werke": ["Werk Nord", "Werk Süd"],
         "arten": [F["fehlerarten"][a] for a in ARTEN], "kategorien": F["kategorien"], "gruende": F["gruende"], "zeilen": zeilen}
json.dump(daten, open(os.path.join(HIER, "fehler.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "fehler.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Produktgruppe", "Fehlerart", "Fehlerkategorie", "Fehlergrund", "Menge_Stk", "Meldungen"])
    for z in zeilen:
        g = F["gruende"][z[3]]
        w.writerow([2026 + z[0] // 12, z[0] % 12 + 1, daten["pg"][z[1]], daten["arten"][z[2]], F["kategorien"][g["kategorie"]], g["name"], z[4], z[5]])
for name, ms in (("Jan–Jun 2027", range(12, 18)), ("Jan–Jun 2026", range(6))):
    tot = sum(z[4] for z in zeilen if z[0] in ms)
    print(name, "Menge", tot, "Meldungen", sum(z[5] for z in zeilen if z[0] in ms))
    for k, kat in enumerate(F["kategorien"]):
        q = sum(z[4] for z in zeilen if z[0] in ms and F["gruende"][z[3]]["kategorie"] == k)
        print(f"   {kat:28s} {q:7,} ({q / tot * 100:.1f} %)")
