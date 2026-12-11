# Bereichsmodul Produktion (`bereich_produktion_a.py`)

Zusatzdaten für die Produktionsseiten Abb. 3.123–3.137 (Pakete produktion_a und produktion_b). Das Modul leitet
alles aus dem Basismodell ab und ändert keinen Wert darin. Deterministisch (Seed des Basismodells,
`random.Random(f"{SEED}/produktion_a/<teil>")`), Laufzeit ≈ 0,2 s zusätzlich zum Basismodell.

```python
G  = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M  = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P  = PA["produktion"](M)                       # dict, siehe unten
PA["anlagen_kz"](M, "ist", range(36, 42), anlagen=[0, 1])    # Kennzahlen für Teilmengen
```

`python3 bereich_produktion_a.py` gibt die Abstimmungen und Kontrollsummen aus.

## 1 Produktionsprogramm `P["programm"][sz][feld][artikel][m]` (T€)

`sz` = `ist` (Monat 0–41 Ist, ab 42 Forecast) oder `plan`; `m` = Monatsindex 0–47 wie im Basismodell.

| Feld | Inhalt |
|---|---|
| `umsatz`, `erloesschmaelerung` | Umsatz und Skonti + Boni + Ausgangsfrachten der Absatzzeilen |
| `bestandsveraenderung` | (Gutmenge − Absatz) × variable Stückkosten des Monats |
| `gesamtleistung` | Umsatz + Bestandsveränderung |
| `material`, `fremdleistung`, `fertigung` | Ist-Kosten der Produktion = Gutmenge × Ist-Stückkosten (Plan: Plan-Stückkosten des Monats) |
| `material_kalk`, `fremdleistung_kalk`, `fertigung_kalk` | Gutmenge × Plan-Stückkosten des Jahres (Plankalkulation); Δ = Ist − kalk. |
| `db1` | Gesamtleistung − Erlösschmälerungen − Material − Fremdleistung − Fertigung |
| `mgk`, `fgk`, `db2` | MGK/FGK der Business Unit nach Material bzw. Fertigungskosten auf die Artikel; DB II = DB I − MGK − FGK |
| `hk_bestand` | Fertigwarenbestand (Monatsende) × variable Stückkosten |
| `produktionswert` | Gutmenge × Plan-Nettopreis 2027 je Stück (`P["preis_plan_2027"]`, €) – konstante Preise für Produktivitäten |

**Abstimmung**: Summen je Business Unit 0–4 = DB-Rechnung des Basismodells (Gesamtleistung, Material,
Fremdleistung, Fertigung, DB I, MGK, FGK, DB II, Ist und Plan; Abweichung < 0,05 T€). Jan–Jun 2027: Gesamtleistung
120,2 Mio. €, DB I 19,9 Mio. € (Plan 24,9), DB II 9,3 Mio. €; Kosten der Produktion kalkulatorisch 88,7 Mio. €,
Ist 92,1 Mio. € (Δ +3,4 Mio. €, vor allem Material/Zink). DB I der Produktion + Objektprojekte + Zentrale = DB I
Unternehmen (21,0 Mio. €).

## 2 Stunden `P["stunden"][sz]["fertigung" | "maschine"][artikel][m]` (h)

- `fertigung`: produktive Stunden der Fertigungskostenstellen 3100–3500, je Kostenstelle nach Bruttomenge ×
  Fertigungsminuten der zugehörigen Anlagengruppen auf die Artikel verteilt (Summe = produktive Stunden FERT).
- `maschine`: Lauf- + Rüstzeit der Anlagen je Anlagengruppe, nach Bruttomenge × Minuten der Gruppe verteilt.
- Kennzahlen (Abb. 3.128): **Arbeitsproduktivität** = Produktionswert / Fertigungsstunden (€/h),
  **Maschinenproduktivität** = Produktionswert / Maschinenstunden (€/h), **Materialproduktivität** =
  Produktionswert / Ist-Materialkosten (€/€); mengenmäßig Gutmenge statt Produktionswert (Stück/h).
  Jan–Jun 2027: 534.926 Fertigungsstunden, 35.783 Maschinenstunden, Produktionswert 122,0 Mio. €.

## 3 Fertigungskostenstellen `P["kostenstellen"]` (Liste 3100, 3200, 3300, 3400, 3500)

Je Eintrag: `id`, `name`, `werk`, `verantwortlich`, `anlagen` (Indizes),
`kosten[sz][kostenart][m] = [variabel, fix]` (T€, Kostenarten-Kürzel aus `M["stamm"]["kostenarten"]`, nur belegte),
`ilv[sz]["av" | "qs" | "ih"][m]` (T€; Kosten der Kostenstellen 3600 Arbeitsvorbereitung und 3700
Qualitätssicherung nach Belegungszeit, 3800 Instandhaltung nach Wartungs- + Störzeit auf die Fertigungskostenstellen
verteilt – nur Sicht der Kostenstellenrechnung, in der DB-Rechnung bleiben sie FGK),
`bezug[sz][feld][m]` (h: belegung, laufzeit, ruestzeit, stoerzeit, wartung, plankap, schicht der Anlagen).
Bezugsgröße der Soll-Kosten ist die Belegungszeit (README Basismodell, Abschnitt 6). Formeln (Abb. 3.126/3.127):
Beschäftigungsgrad = Ist- / Plan-Belegungszeit; Sollkosten = Plan fix + Plan variabel × Beschäftigungsgrad
(ILV als fix); verrechnete Plankosten = Plankosten × Beschäftigungsgrad; Verbrauchsabweichung = Ist − Soll;
Beschäftigungsabweichung = Soll − verrechnete Plankosten; Deckungsgrad = verrechnete Plankosten / Istkosten.
Jan–Jun 2027 liegt die Belegungszeit 7–10 % über Plan (Beschäftigungsgrad > 100 %).

## 4 Fertigungsaufträge `P["auftraege"]` (`spalten`, `zeilen`, `ziel_termintreue` = 0,90)

11.584 Einzelsätze mit Plantermin Januar 2026 – September 2027: je Artikel und Monat Gutmenge / Standardlosgröße
Aufträge (Summe der Mengen = Gutmenge des Monats). Spalten: `nr` (FA-27-00001), `artikel`, `menge`, `kst`
(Kostenstelle des Hauptarbeitsgangs), `anlage` (Index), `start_plan`, `wunschtermin` (Bedarfstermin der
Disposition), `plantermin` (Ende nach Feinplanung), `start_ist`, `isttermin` (Rückmeldung), `fz_plan`, `fz_ist`
(Fertigungszeit), `uz_plan`, `uz_ist` (Übergangszeit = Warte- und Transportzeit), `monat` (Monat des Plantermins),
`status` (beendet, in Arbeit, offen). Termine in Tagen seit 01.01.2024, Zeiten in Kalendertagen,
Durchlaufzeit = fz + uz, Verzug = Isttermin − Plantermin.
**Termintreue** = Aufträge mit Isttermin ≤ Plantermin / alle Aufträge mit Plantermin im Zeitraum (nicht
rückgemeldete mit Plantermin vor dem Stichtag zählen als nicht termintreu) – Funktion `termintreue(P, monate, artikel)`.
Anker Jan–Jun 2027: 35,0 % (Original 35,0 %), Ø Verzug 1,6 Tage, Ø Δ Fertigungszeit 1,1, Ø Δ Übergangszeit 0,6
Tage; Vorjahr 76,5 %; Ziel 90 %. Monatsverlauf 2027 fallend (49,7 % → 21,8 %).

## 5 3-Monats-Forecast `P["forecast_q3"][artikel]` (Stück)

`ab` (Fertigwarenbestand 30.06.2027), `disp` (offene Kundenaufträge mit bestätigtem Termin 01.07.–30.09.),
`absatz_avg6` (Ø Absatz Jan–Jun 2027), `absatz_fc` / `absatz_plan` (Juli, August, September), `prod_fc`
(Gutmenge Forecast je Monat = Produktionsplan), `eb` (Bestand 30.09.2027), `mindestbestand` / `hoechstbestand`
(Tage der Stammdaten × Ø Tagesabsatz), `losgroesse`, `lose` (geplante Fertigungsaufträge je Monat).
Produktionsbedarf = Absatz Forecast + Mindestbestand − Anfangsbestand.

## 6 Kennzahlenfunktionen (Teilmengen)

| Funktion | Ergebnis | Formel wie |
|---|---|---|
| `anlagen_kz(M, sz, monate, anlagen)` | Zeiten (h) und auslastungsgrad, anlagenauslastung, verfuegbarkeit, leistungsgrad, qualitaetsrate, oee, ruestquote, stoerquote | `kennzahlen()` |
| `personal_kz(M, sz, monate, kst)` | produktivitaet, produktivquote, chargeable_ratio | `kennzahlen()` (Fertigung) |
| `fehlerquote(M, sz, monate, artikel)` | Produktionsfehlerquote | `kennzahlen()` |
| `termintreue(P, monate, artikel)` | quote, anzahl, termintreu, verzug, d_fz, d_uz | Abschnitt 4 |

`sz` = `ist`, `plan` oder `vj`; ohne Auswahl Unternehmen (Kontrolle: OEE 46,3 %, Auslastungsgrad 91,6 %,
Produktivquote 72,1 %, Fehlerquote 1,6 % = Anker). Die Qualitätsrate je Anlage ist die des Unternehmens im Monat
(Basismodell). Werkszuordnung: Artikel nach Endmontage (Antriebe Werk Süd, übrige Werk Nord), Anlagen und
Kostenstellen nach Standort – Antriebe nutzen Druckguss und Mechanik in Werk Nord.

## 7 Instandhaltung `P["instandhaltung"]` (Abb. 3.131)

`typen` (sechs Wartungstypen), `anlagen[ai]`: `typen` (Anteile der Wartungs- und Inspektionsstunden je Typ),
`ist`/`plan` je Monat (h): `wartung`, `inspektion` (zusammen = geplante Instandhaltung `wartung` des Basismodells,
Inspektion 20–32 %), `reparatur` (ungeplant, ≈ 45 % der Störzeit), `stoerzeit`, `stoerungen` (Anzahl), `leerzeit`,
`schicht`, `plankap`, `belegung`. Störungs- und Instandhaltungsquote = (Störzeit + geplante Instandhaltung) /
Schichtkapazität (Jan–Jun 2027: 13,4 %).

## 8 Anlagenkosten `P["anlagenkosten"]["anlagen"][ai][sz][art][m]` (T€, Abb. 3.132)

`afa` (Abschreibung der Anlage, Basismodell), `energie` (Energiekosten der Kostenstelle nach kW × Laufzeit),
`betrieb` (Hilfs- und Betriebsstoffe + Werkzeuge nach Belegungszeit), `instandhaltung` (Fremdinstandhaltung + ILV
Instandhaltung nach Wartungs-, Inspektions- und Reparaturstunden). Summen je Kostenstelle = Kostenstellenrechnung
(Abschnitt 3). Jan–Jun 2027: 5,5 Mio. € = 135 € je Belegungsstunde.

## 9 Fehlerfälle `P["fehler"]` (Abb. 3.137)

`kategorien` (Fehlbedienung, Schlechtes Einsatzmaterial, Fehlerhafter Auftrag, Maschineller Fehler), `gruende`
(neun Fehlergründe mit Kategorie), `zeilen` [monat, produktgruppe, fehlerart (ausschuss, zweite_wahl,
reklamation), grund, menge (Stück), faelle (Anzahl Fehlermeldungen)] Januar 2026 – Juni 2027. Summe der Mengen je
Monat, Produktgruppe und Fehlerart = Mengen des Basismodells (Jan–Jun 2027: 162.161 Stück, 1.978 Meldungen).
2027 mehr Materialfehler (März–Mai) und Störungen von Druckgießzelle und Bearbeitungszentrum.
