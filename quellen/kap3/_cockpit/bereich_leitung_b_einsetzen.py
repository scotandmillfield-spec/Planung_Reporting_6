#!/usr/bin/env python3
"""Kopiert den Seitenrahmen (rahmen.js) und die Bausteine des Pakets leitung_b (bereich_leitung_b_helfer.js) in die
JS-Dateien der Abb. 3.89–3.96 – jeweils zwischen die Markierungen /* RAHMEN-ANFANG */ … /* RAHMEN-ENDE */ und
/* LEITUNG-B-HELFER-ANFANG */ … /* LEITUNG-B-HELFER-ENDE */. Fasst nur die acht Ordner dieses Pakets an.
Aufruf ohne Argumente; --pruefen meldet nur."""
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
STEMS = ["Kostenstellenanalyse", "Finanz-Kennzahlen-Analyse", "Cash-Flow-Analyse", "Working-Capital-Management-Analyse",
         "Cash-to-Cash-Cycle-Analyse", "Bilanz", "Gewinn-_und_Verlustrechnung", "Einzel-Kennzahlen-Analyse"]
BLOECKE = [("rahmen.js", "/* RAHMEN-ANFANG */", "/* RAHMEN-ENDE */"),
           ("bereich_leitung_b_helfer.js", "/* LEITUNG-B-HELFER-ANFANG */", "/* LEITUNG-B-HELFER-ENDE */")]
for stem in STEMS:
    ordner = os.path.join(HIER, "..", stem)
    if not os.path.isdir(ordner):
        continue
    for f in sorted(os.listdir(ordner)):
        if not f.endswith(".js"):
            continue
        pfad = os.path.join(ordner, f)
        text = neu = open(pfad, encoding="utf-8").read()
        for datei, a, e in BLOECKE:
            block = open(os.path.join(HIER, datei), encoding="utf-8").read().strip()
            if a not in neu or e not in neu:
                print(f"{stem}/{f}: Markierungen {a} fehlen")
                continue
            neu = neu[:neu.index(a)] + block + neu[neu.index(e) + len(e):]
        if neu == text:
            print(f"{stem}/{f}: aktuell")
        elif "--pruefen" in sys.argv:
            print(f"{stem}/{f}: veraltet")
        else:
            open(pfad, "w", encoding="utf-8").write(neu)
            print(f"{stem}/{f}: aktualisiert")
