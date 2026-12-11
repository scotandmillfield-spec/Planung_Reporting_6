"""Daten für Abb. 3.107 „Kommentare und Maßnahmen“ (Kap. 3.9, Cockpit Leitung strategisch).

Je Feld (Finanzen; Markt, Kunde, Produkt; Prozesse; Organisation, Mitarbeiter) eine Leitkennzahl (Ist Januar–Juni bzw.
30.06.2027, Plan bzw. Ziel, Vorjahr), der Kommentar mit den Ursachen und die Maßnahmen mit Verantwortung, Termin,
Status und Ticket. Kommentartexte und Kennzahlen aus dem Bereichsmodul ../_cockpit/bereich_strategie_a.py
(`strategie_b()["kommentare"]`, Werte des Basismodells); Verantwortliche = Kostenstellenleitungen der Stammdaten.
Ausgabe: kommentare.json und kommentare.csv.
"""
import csv
import json
import os
import re
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Kommentare_und_Massnahmen"
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
M = SG["_G"]["modell"]()
KO = SG["strategie_b"]()["kommentare"]
MON = {"Januar": 1, "Februar": 2, "März": 3, "April": 4, "Mai": 5, "Juni": 6, "Juli": 7, "August": 8, "September": 9,
       "Oktober": 10, "November": 11, "Dezember": 12}
ROLLE = {}
for k in M["stamm"]["kostenstellen"]:
    ROLLE.setdefault(k["verantwortlich"], k["name"])


def termin(t):
    """„Juli 2027“ → „07/2027“, „Juli–September 2027“ → „07–09/2027“."""
    m = re.match(r"(\w+)(?:–(\w+))? (\d{4})", t)
    a, b, j = m.group(1), m.group(2), m.group(3)
    return f"{MON[a]:02d}" + (f"–{MON[b]:02d}" if b else "") + "/" + j


B = M["finanzen"]["bilanz"]
NAME = {"fin": ("Liquide Mittel", "30.06.2027"), "mkp": ("Umsatzwachstum", "% zum Vorjahr"),
        "pro": ("Liefertreue", "%, Januar–Juni"), "org": ("Fremdeinsatzquote", "%, Januar–Juni")}
felder = []
for k in KO:
    f = {"key": k["key"], "feld": k["feld"], "kennzahl": k["kennzahl"], "label": NAME[k["key"]][0], "unter": NAME[k["key"]][1],
         "einheit": k["einheit"], "ist": k["ist"],
         "vj": k["vj"], "plan": k.get("plan"), "richtung": k["richtung"], "text": k["text"],
         "massnahmen": [dict(m, termin_kurz=termin(m["termin"]), rolle=ROLLE.get(m["wer"], "")) for m in k["massnahmen"]]}
    if k["key"] == "fin":
        f["plan"] = round(B["plan"]["liquide_mittel"][41] / 1000, 2)
        f["art"] = "Plan"
    else:
        f["art"] = "Ziel" if k["key"] == "pro" else "Plan"
    felder.append(f)
daten = {"rahmen": SG["_G"]["rahmen_daten"](STEM), "felder": felder}
json.dump(daten, open(os.path.join(HIER, "kommentare.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

with open(os.path.join(HIER, "kommentare.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Feld", "Leitkennzahl", "Einheit", "Ist", "Plan_oder_Ziel", "Vorjahr", "Kommentar", "Ticket", "Massnahme",
                "Verantwortung", "Kostenstelle", "Termin", "Status"])
    for f in felder:
        for m in f["massnahmen"]:
            w.writerow([f["feld"], f["kennzahl"], f["einheit"], str(f["ist"]).replace(".", ","), str(f["plan"]).replace(".", ","),
                        str(f["vj"]).replace(".", ","), " ".join(f["text"]), m["ticket"], m["text"], m["wer"], m["rolle"], m["termin"], m["status"]])

for f in felder:
    print(f"{f['feld']:26} {f['kennzahl']}: Ist {f['ist']} | {f['art']} {f['plan']} | VJ {f['vj']} {f['einheit']} · "
          f"{len(f['massnahmen'])} Maßnahmen ({', '.join(m['ticket'] for m in f['massnahmen'])})")
