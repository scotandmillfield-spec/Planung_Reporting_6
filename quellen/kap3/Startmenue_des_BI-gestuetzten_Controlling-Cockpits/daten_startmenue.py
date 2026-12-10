"""Daten für Abb. 3.79 „Startmenü des BI-gestützten Controlling-Cockpits“ (Kap. 3.9, Einstieg ins Cockpit).

Inhalt wie im Original: Leitlinien des Unternehmens (Text), Navigation zu den Bereichen, wenige Kernkennzahlen –
je Bereich eine Leitkennzahl (Ist Januar–Juni 2027, Plan bzw. Ziel 2027, Vorjahr), die Gesamtleistung kumuliert 2027
(Ist Januar–Juni, Forecast Juli–Dezember, Plan, Vorjahr) und die unfallfreien Tage. Alle Zahlen aus dem
Cockpit-Basismodell (../_cockpit/cockpit_modell.py). Ausgabe: startmenue.json und startmenue.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Startmenue_des_BI-gestuetzten_Controlling-Cockpits"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
K, ZIEL = G["kennzahlen"], M["kennzahlen"]["ziele_2027"]
h1 = range(36, 42)
ist, plan, vj = K(M, "ist", h1), K(M, "plan", h1), K(M, "vj", h1)
vvj = K(M, "vj", range(24, 30))                       # Januar–Juni 2025 (für das Wachstum des Vorjahres)
wachstum = {"ist": ist["umsatz"] / vj["umsatz"] - 1, "plan": plan["umsatz"] / vj["umsatz"] - 1,
            "vj": vj["umsatz"] / vvj["umsatz"] - 1}
LEITLINIEN = [
    ("Kunden und Produkte", "Mit unseren Produkten und Dienstleistungen wollen wir unsere Kunden begeistern."),
    ("Mitarbeiter", "Qualifizierte und engagierte Mitarbeiterinnen und Mitarbeiter sichern den Erfolg des Unternehmens."),
    ("Anteilseigner", "Wir schaffen nachhaltiges Wachstum und Wertsteigerungen für das eingesetzte Kapital."),
    ("Umwelt", "Unsere Lösungen und unser Handeln stehen im Einklang mit der Natur und Gesellschaft."),
    ("Geschäftspartner", "Vertrauensvolles und zuverlässiges Handeln ist die Basis unserer Geschäftsbeziehungen."),
]
# Bereich, Inhalte, Leitkennzahl, Ist, Plan/Ziel, Vorjahr, Wirkungsrichtung, Plan oder Ziel
BEREICHE = [
    ("leitung", "Erfolg, Finanzen, Bilanz", "ROI (annualisiert)", ist["roi"], plan["roi"], vj["roi"], 1, "Plan"),
    ("strategie", "Markt, Portfolio, SWOT", "Umsatzwachstum", wachstum["ist"], wachstum["plan"], wachstum["vj"], 1, "Plan"),
    ("vertrieb", "Umsatz, Kunden, Preise", "Liefertreue", ist["liefertreue"], ZIEL["liefertreue"], vj["liefertreue"], 1, "Ziel"),
    ("produktion", "Anlagen, Qualität, Kosten", "Produktivität", ist["produktivitaet"], plan["produktivitaet"],
     vj["produktivitaet"], 1, "Plan"),
    ("einkauf", "Lieferanten, Preise, Lager", "Liefertreue Lieferanten", ist["liefertreue_lieferanten"],
     ZIEL["liefertreue_lieferanten"], vj["liefertreue_lieferanten"], 1, "Ziel"),
    ("projekte", "Termine, Kosten, Risiken", "DB-I-Quote Projekte", ist["projekte_db_quote"], ZIEL["projekte_db_quote"],
     vj["projekte_db_quote"], 1, "Ziel"),
    ("personal", "Bestand, Struktur, Kosten", "Krankenquote", ist["krankenquote"], plan["krankenquote"],
     vj["krankenquote"], -1, "Plan"),
]
D = M["finanzen"]["db"]
gl = lambda sz, m: sum(D[sz][b]["gesamtleistung"][m] or 0.0 for b in range(7))
reihen = {"hr": [round(gl("ist" if m <= 41 else "fc", m), 1) for m in range(36, 48)],
          "plan": [round(gl("plan", m), 1) for m in range(36, 48)],
          "vj": [round(gl("ist", m), 1) for m in range(24, 36)]}
R = G["rahmen_daten"](STEM)
namen = {b["id"]: (b["name"], b["start"]) for b in R["bereiche"]}
daten = {"rahmen": R, "ist_bis": 5, "leitlinien": LEITLINIEN,
         "bereiche": [[namen[b][0], namen[b][1], inh, kz, round(i, 5), round(p, 5), round(v, 5), rw, art]
                      for b, inh, kz, i, p, v, rw, art in BEREICHE],
         "gesamtleistung": reihen, "unfallfrei_tage": M["strategie"]["arbeitssicherheit"]["unfallfrei_tage_stichtag"]}
json.dump(daten, open(os.path.join(HIER, "startmenue.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
with open(os.path.join(HIER, "startmenue.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Bereich", "Kennzahl", "Ist_Jan_Jun_2027", "Plan_oder_Ziel_2027", "Vorjahr_Jan_Jun_2026", "Wirkung"])
    for x in daten["bereiche"]:
        w.writerow([x[0], x[3]] + [str(round(v * 100, 2)).replace(".", ",") + " %" for v in x[4:7]] +
                   ["Anstieg günstig" if x[7] > 0 else "Anstieg ungünstig"])
    w.writerow([])
    w.writerow(["Monat", "Gesamtleistung_IstFC_2027_TEUR", "Art", "Gesamtleistung_Plan_2027_TEUR", "Gesamtleistung_2026_TEUR"])
    for i in range(12):
        w.writerow([i + 1, str(reihen["hr"][i]).replace(".", ","), "Ist" if i <= 5 else "Forecast",
                    str(reihen["plan"][i]).replace(".", ","), str(reihen["vj"][i]).replace(".", ",")])
print("Leitkennzahlen Jan–Jun 2027:", {x[3]: round(x[4] * 100, 1) for x in daten["bereiche"]})
print(f"Gesamtleistung kum. Jun 2027 {sum(reihen['hr'][:6]) / 1000:.1f} Mio. € (Plan {sum(reihen['plan'][:6]) / 1000:.1f}, "
      f"VJ {sum(reihen['vj'][:6]) / 1000:.1f}); Hochrechnung {sum(reihen['hr']) / 1000:.1f} (Plan {sum(reihen['plan']) / 1000:.1f})")
