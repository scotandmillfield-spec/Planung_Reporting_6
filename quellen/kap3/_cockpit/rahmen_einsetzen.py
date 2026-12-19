#!/usr/bin/env python3
"""Seitenrahmen des Controlling-Cockpits (Kap. 3.9) in alle Cockpitseiten einsetzen.

Aufruf (im Repository):
    python3 quellen/kap3/_cockpit/rahmen_einsetzen.py            # Rahmen in alle Cockpit-JS kopieren
    python3 quellen/kap3/_cockpit/rahmen_einsetzen.py --pruefen  # nur melden, welche Dateien abweichen
    python3 quellen/kap3/_cockpit/rahmen_einsetzen.py --seiten   # seiten.json aus der Inventur neu schreiben

Ersetzt in jeder *.js der Cockpit-Ordner (quellen/kap3/<stem>/ für alle Stems aus seiten.json) den Block zwischen
/* RAHMEN-ANFANG */ und /* RAHMEN-ENDE */ (jeweils einschließlich) durch den Inhalt von rahmen.js. Dateien ohne
Markierungen bleiben unverändert und werden gemeldet.

--seiten liest die Abbildungen der Folien 1001–1101 über werkzeug/inventur.py (Funktion eintraege(), nur lesend)
und schreibt seiten.json neu – nötig, wenn sich Captions und damit Dateinamen (Stems) geändert haben.
"""
import json
import os
import re
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HIER, "..", "..", ".."))
ANF, END = "/* RAHMEN-ANFANG */", "/* RAHMEN-ENDE */"

BEREICHE = [  # id, Name, Folien von–bis, Start-Folie
    ("cockpit", "Controlling-Cockpit", 1001, 1001, 1001),
    ("leitung", "Leitung operativ", 1002, 1018, 1002),
    ("strategie", "Leitung strategisch", 1019, 1031, 1019),
    ("vertrieb", "Vertrieb", 1032, 1046, 1032),
    ("produktion", "Produktion", 1047, 1061, 1047),
    ("einkauf", "Einkauf", 1062, 1073, 1062),
    ("projekte", "Projekte", 1074, 1082, 1074),
    ("personal", "Personal", 1083, 1101, 1083),
]
# Kurztitel für Brotkrume und Navigation (sonst aus der Caption)
KURZ = {
    1001: "Startmenü", 1002: "Start-Cockpit", 1003: "Spitzenkennzahlen", 1009: "Umsatz-, DB-, Auftragsanalyse",
    1012: "Finanz-Kennzahlen", 1014: "Working-Capital-Management", 1015: "Cash-to-Cash-Cycle",
    1017: "Gewinn- und Verlustrechnung", 1018: "Einzel-Kennzahlen", 1019: "Start-Cockpit",
    1020: "Sustainable Development Goals", 1022: "Umweltanalyse (PEST)", 1024: "Strategisches Management nach Wertketten",
    1028: "BCG-Matrix", 1030: "Lebenszyklus, Erfahrungskurve", 1029: "McKinsey-Matrix", 1032: "Start-Cockpit", 1037: "Neu- und Bestandskunden", 1047: "Start-Cockpit",
    1048: "Produktionsprogramm", 1049: "3-Monats-Forecast", 1050: "Abweichungen Plankostenrechnung",
    1051: "Fertigungskostenstellen", 1053: "Gesamtanlageneffektivität",
    1054: "Anlagen: Nutzzeiten", 1055: "Anlagen: Leerzeiten", 1056: "Anlagen: Kosten",
    1060: "Qualität: Fehlerquoten", 1061: "Qualität: Fehlerursachen",
    1062: "Start-Cockpit", 1074: "Start-Cockpit", 1076: "Übersicht mit Kontextmenü",
    1077: "Projektinformationen", 1082: "Projektressourcen", 1083: "Start-Cockpit",
    1099: "Betriebszugehörigkeit", 1101: "Personalkostenanalyse",
}


def kurztitel(folie, caption):
    if folie in KURZ:
        return KURZ[folie]
    t = re.sub(r"\s*\((In Anlehnung|Quelle).*$", "", caption).strip()
    t = re.sub(r"^(Vertrieb|Einkauf|Personal|Projekte|Projekt)\s*:\s*", "", t)
    return t


def seiten_schreiben():
    sys.path.insert(0, os.path.join(ROOT, "werkzeug"))
    import inventur                                     # nur lesen: eintraege()
    eintraege = [x for x in inventur.eintraege()
                 if isinstance(x.get("folie"), int) and 1001 <= x["folie"] <= 1101 and x["stem"]]
    seiten = []
    for x in sorted(eintraege, key=lambda x: x["folie"]):
        bereich = next(b for b in BEREICHE if b[2] <= x["folie"] <= b[3])
        seiten.append({"nr": x["nr"], "schluessel": x["schluessel"], "folie": x["folie"], "stem": x["stem"],
                       "art": x["art"], "bereich": bereich[0], "titel": kurztitel(x["folie"], x["cap_neu"]),
                       "caption": x["cap_neu"], "start": x["folie"] == bereich[4]})
    stem_von = {s["folie"]: s["stem"] for s in seiten}
    daten = {"hinweis": "Erzeugt mit rahmen_einsetzen.py --seiten aus werkzeug/inventur.py (eintraege). "
                        "Nach Caption-Änderungen neu erzeugen.",
             "bereiche": [{"id": b[0], "name": b[1], "start": stem_von[b[4]],
                           "nr_von": next(s["nr"] for s in seiten if s["folie"] == b[2]),
                           "nr_bis": next(s["nr"] for s in reversed(seiten) if b[2] <= s["folie"] <= b[3])}
                          for b in BEREICHE],
             "seiten": seiten}
    with open(os.path.join(HIER, "seiten.json"), "w", encoding="utf-8") as fh:
        json.dump(daten, fh, ensure_ascii=False, indent=1)
    print(f"seiten.json: {len(seiten)} Seiten in {len(BEREICHE)} Bereichen")


def einsetzen(nur_pruefen=False):
    rahmen = open(os.path.join(HIER, "rahmen.js"), encoding="utf-8").read().strip()
    if not (rahmen.startswith(ANF) and rahmen.endswith(END)):
        sys.exit("rahmen.js muss mit /* RAHMEN-ANFANG */ beginnen und mit /* RAHMEN-ENDE */ enden")
    seiten = json.load(open(os.path.join(HIER, "seiten.json"), encoding="utf-8"))["seiten"]
    geaendert, gleich, ohne = [], 0, []
    for s in seiten:
        ordner = os.path.join(HIER, "..", s["stem"])
        if not os.path.isdir(ordner):
            continue
        for f in sorted(os.listdir(ordner)):
            if not f.endswith(".js"):
                continue
            p = os.path.join(ordner, f)
            t = open(p, encoding="utf-8").read()
            a, e = t.find(ANF), t.find(END)
            if a < 0 or e < a:
                ohne.append(os.path.relpath(p, ROOT))
                continue
            neu = t[:a] + rahmen + t[e + len(END):]
            if neu == t:
                gleich += 1
                continue
            geaendert.append(os.path.relpath(p, ROOT))
            if not nur_pruefen:
                open(p, "w", encoding="utf-8").write(neu)
    wort = "abweichend" if nur_pruefen else "aktualisiert"
    print(f"{len(geaendert)} {wort}, {gleich} bereits aktuell" + (f", {len(ohne)} ohne Markierungen" if ohne else ""))
    for p in geaendert:
        print("  " + wort + ": " + p)
    for p in ohne:
        print("  ohne Markierungen: " + p)
    return 1 if (nur_pruefen and geaendert) else 0


if __name__ == "__main__":
    if "--seiten" in sys.argv:
        seiten_schreiben()
    else:
        sys.exit(einsetzen("--pruefen" in sys.argv))
