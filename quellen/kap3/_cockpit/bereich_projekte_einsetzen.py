#!/usr/bin/env python3
"""Kopiert bereich_projekte_helfer.js in die JS-Dateien der Projektseiten (Abb. 3.150–3.158) – zwischen die
Markierungen /* PROJEKT-HELFER-ANFANG */ und /* PROJEKT-HELFER-ENDE */. Aufruf ohne Argumente; --pruefen meldet nur.
Setzt in denselben Dateien auch den Seitenrahmen (rahmen.js) zwischen /* RAHMEN-ANFANG */ und /* RAHMEN-ENDE */ ein –
wie rahmen_einsetzen.py, aber nur in den Ordnern des Bereichs Projekte."""
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
A, E = "/* PROJEKT-HELFER-ANFANG */", "/* PROJEKT-HELFER-ENDE */"
helfer = open(os.path.join(HIER, "bereich_projekte_helfer.js"), encoding="utf-8").read().strip()
RA, RE = "/* RAHMEN-ANFANG */", "/* RAHMEN-ENDE */"
rahmen = open(os.path.join(HIER, "rahmen.js"), encoding="utf-8").read().strip()
if not (rahmen.startswith(RA) and rahmen.endswith(RE)):
    rahmen = RA + "\n" + rahmen + "\n" + RE
seiten = json.load(open(os.path.join(HIER, "seiten.json"), encoding="utf-8"))["seiten"]
for s in seiten:
    if s["bereich"] != "projekte":
        continue
    ordner = os.path.join(HIER, "..", s["stem"])
    if not os.path.isdir(ordner):
        continue
    for f in sorted(os.listdir(ordner)):
        if not f.endswith(".js"):
            continue
        pfad = os.path.join(ordner, f)
        text = open(pfad, encoding="utf-8").read()
        if A not in text or E not in text or RA not in text or RE not in text:
            print(f"{s['stem']}/{f}: Markierungen fehlen")
            continue
        neu = text[:text.index(RA)] + rahmen + text[text.index(RE) + len(RE):]
        neu = neu[:neu.index(A)] + helfer + neu[neu.index(E) + len(E):]
        if neu == text:
            print(f"{s['stem']}/{f}: aktuell")
        elif "--pruefen" in sys.argv:
            print(f"{s['stem']}/{f}: veraltet")
        else:
            open(pfad, "w", encoding="utf-8").write(neu)
            print(f"{s['stem']}/{f}: aktualisiert")
