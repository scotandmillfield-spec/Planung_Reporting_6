# Bereichsmodul Projekte (Abb. 3.150–3.158)

`bereich_projekte.py` leitet aus dem Basismodell (`cockpit_modell.py`, `M["projekte"]`, DB-Rechnung der Business
Unit Objektprojekte = Index 5, Kostenstelle 5100 Montageservice) die Daten des Projekt-Controllings ab. Werte des
Basismodells werden nicht verändert. `python3 bereich_projekte.py` gibt Abstimmungen und eine Projektliste aus.

```python
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py")); M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))
PJ = B["projekte"](G, M)        # dict: stamm, projekte (20), ressourcen, zins
B["kurz"](p)                    # kompakter Projektsatz für die Seiten (Kennzahlen zum Stichtag)
B["rahmen"](G, STEM)            # rahmen_daten mit gekürztem Navigationstitel „Übersicht mit Kontextmenü“ (Abb. 3.152)
```

Gemeinsamer Seitencode: `bereich_projekte_helfer.js` (PJH.tabelle mit Gruppenkopf und Wirkungsfarben, PJH.bullet mit
Abweichung in %-Pkt., % oder Einheiten, Datum, URL-Parameter `?projekt=`). `bereich_projekte_einsetzen.py` kopiert
Helfer und Seitenrahmen nur in die JS-Dateien der Projektseiten.

## Zeitachse und Fortschreibung
Monatsreihen werden bis Juni 2029 (Index 65) verlängert, weil P2704 und P2705 nach Dezember 2027 enden: Leistung nach
derselben S-Kurve wie im Basismodell (`_s_kurve`), Kosten mit den Kostensätzen der Forecast-Monate, Fakturierung nach
derselben Regel (Teilschlussrechnungen bei 30/60/90 % Fertigstellung, Schlussrechnung im Monat des Endes).

## Je Projekt
| Feld | Inhalt / Formel |
|---|---|
| `fg_ist`, `fg_plan` | Fertigstellungsgrad Ist = Σ Leistung bis Juni 2027 / Gesamtwert; Plan = Σ Plan-Leistung / Auftragswert |
| `eva` | BAC = Plan-Einzelkosten (Auftrag + Nachträge); Planwert PV = fg_plan × BAC; Fertigstellungswert EV = fg_ist × BAC; Istkosten AC = Einzelkosten bis Stichtag; SPI = EV/PV, CPI = EV/AC |
| `erfolg[zeile]` | [Auftrag, Nachträge, Plan gesamt, Ist, Rest, Forecast] für umsatz, bestandsveraenderung, gesamtleistung, material, fremdleistung, rohertrag, montage, db1, mgk, fgk, db2, risikovorsorge, ergebnis_risiko, zinsen, ergebnis_zinsen. Plan der Nachträge mit der Kostenstruktur des Auftrags |
| MGK, FGK | Sätze der BU 5 je Monat (MGK / Material, FGK / Montage); Summe aller Projekte = BU 5 |
| Risikovorsorge | kalkulatorisch: Σ Erwartungswert netto der Risiken × (1 − Fertigstellungsgrad), nur Rest/Forecast laufender Projekte (nicht in GuV/DB-Rechnung) |
| Zinsen | kalkulatorisch: 6 % p. a. auf den negativen kumulierten Projekt-Cashflow des Vormonats (nicht in GuV/DB-Rechnung) |
| `stunden` | Plan = Planstunden Montage (Auftrag + Nachträge), Soll = fg_ist × Plan, Ist = Stunden bis Stichtag |
| `finanzen` | fakturiert, erhalten, offen (Projektrechnungen des Basismodells), überfällig [1–30, 31–60, > 60 Tage] zum Stichtag, `cf_kum` |
| Cashflow | Einzahlungen = Anzahlung (10 % Auftragswert, im Startmonat) + Zahlungen auf Rechnungen − Anzahlung bei Zahlung der Schlussrechnung; Auszahlungen = Einzelkosten im Monat. Forecast: offene/künftige Rechnungen nach 30 Tagen + 14 Tage + Zahlungsverzug des Kunden; Plan: nach 30 Tagen |
| `risiken` | aus dem Basismodell; ergänzt um Risikoart, Ausprägung, Ursache, Maßnahme, verantwortlich (Rolle), Strategie (je Kategorie; ohne Maßnahme „Akzeptanz“), Netto-Lage `ausmass_netto` × `eintritt_netto` = `index_netto` (Vermeidung senkt den Eintritt, Transfer/Diversifikation das Ausmaß, Verminderung beide), Schaden netto, Erwartungswerte (Eintrittswahrscheinlichkeit 10/30/50/70/90 % je Klasse) |
| `termine` | neun Vorgänge (Aufmaß und Ausführungsplanung … Abnahme) als Anteile der Projektdauer, Plan und Ist/Forecast, Fertigstellung zum Stichtag, Arbeitstage ohne Feiertage |
| `info`, `kommentar`, `massnahmen` | Angebots-/Auftragsnummer, Angebotsersteller (Verkäufer des Kunden), Bauleitung je Niederlassung (frei erfundene Namen), Projektcontrolling (Frau Albrecht), Vertragstyp; Kommentar und Maßnahmen mit Ticket aus CPI, Terminverzug, überfälligen Rechnungen und größtem Netto-Risiko |

Risikoindex eines Projekts = Σ Index über seine Risiken (brutto bzw. netto). Status in den Seiten: „Umsetzung“
(Modell: in Arbeit) und „erledigt“ (abgeschlossen) wie in Abb. 3.3–3.5. Laufend 2027 = Start ≤ Juni 2027 und Ende ≥
Januar 2027 (9 Projekte, Basis der Kennzahlen im Start-Cockpit).

## Ressourcen (`ressourcen[sz][feld][nl][berufsgruppe][monat]`)
sz `ist` (Jan–Jun 2027), `plan`, `vj` (Jan–Jun 2026); Felder soll, urlaub, krank, sonstige, mehrarbeit, ist, produktiv,
indirekt, leerzeit, zuschlag, fte (Stunden). Produktive Stunden je Niederlassung = Montagestunden ihrer Projekte;
Leerzeit (= Ist − produktiv − indirekt der Kostenstelle), indirekte Stunden und Mehrarbeit nach produktiven Stunden
mit Gewichten je Niederlassung, Urlaub/Krankheit/Sonstiges nach Ist-Stunden; Soll = Ist + Urlaub + Krankheit + Sonstiges
− Mehrarbeit. Berufsmix (Monteure, Elektriker, Bauleiter) aus den Einzelsätzen der Kostenstelle; Bauleiter mit
weniger produktiven und mehr indirekten Stunden. Zuschlagsstunden = 60 % der Mehrarbeit + Nacht-/Wochenendanteil je
Gebäudetyp (Annahme). Alle Summen = Kostenstelle 5100.

## Kennzahlen (Abgleich mit dem Basismodell, Januar–Juni 2027)
DB-I-Quote 4,7 % (Plan 12,0 %, VJ 7,0 %) · Fakturierungsgrad 53,1 % (Plan 56,5 %, VJ 48,9 %) · Ø Terminverzug
31,8 Tage (VJ 24,8) · Produktivität Montage 70,7 % (Plan 74,0 %, VJ 72,5 %) · Ø Risikoindex brutto 43,7, netto 31,4.
Kapazitätsauslastung = Ist- / Sollstunden (nicht „Auslastungsgrad“, der im Cockpit für Anlagen steht).
