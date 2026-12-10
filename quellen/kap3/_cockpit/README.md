# Fundament des Controlling-Cockpits (Kap. 3.9)

Gemeinsames Datenmodell und gemeinsamer Seitenrahmen für alle Cockpitseiten der Abb. 3.79–3.177
(Folien 1001–1101). Muster: Abb. 3.79 `Startmenue_des_BI-gestuetzten_Controlling-Cockpits/` und
Abb. 3.80 `Start-Cockpit_fuer_die_Leitung_operatives_Controlling/`.

| Datei | Inhalt |
|---|---|
| `cockpit_modell.py` | Basismodell: `modell()` → dict; Hilfsfunktionen `kennzahlen`, `summe`, `kum`, `bnv`, `monate_von`, `rahmen_daten`. `python3 cockpit_modell.py` gibt Anker, Jahreswerte, BU-Werte und Abstimmungen aus (≈ 1,5 s). |
| `rahmen.js` | Seitenrahmen (Kopf mit Brotkrume, Stand, Legende, Filterzeile, Navigation) und Bullet-Charts für die Start-Cockpits. |
| `rahmen_einsetzen.py` | Kopiert `rahmen.js` in alle Cockpit-JS (`--pruefen` meldet nur); `--seiten` schreibt `seiten.json` aus der Inventur neu. |
| `seiten.json` | Alle 100 Abbildungen der Folien 1001–1101: Nummer, Stem, Art, Bereich, Kurztitel, Caption, Start-Cockpit. |

## 1 Nutzung in einem `daten_*.py`

```python
import csv, json, os, runpy
HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "<stem aus seiten.json>"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()                                   # deterministisch, Seed 3909
K = G["kennzahlen"](M, "ist", range(36, 42))         # Kennzahlen Januar–Juni 2027 (Ist)
V = G["kennzahlen"](M, "vj", range(36, 42))          # dieselben Monate des Vorjahres
daten = {"rahmen": G["rahmen_daten"](STEM), ...}      # Rahmen braucht DATA.rahmen
json.dump(daten, open(os.path.join(HIER, "<name>.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
```

Nur den benötigten Ausschnitt in die JSON schreiben (Aggregate statt Rohzeilen, Werte gerundet), genau eine
JSON und eine CSV je Ordner. Kontrollsummen ausgeben und mit den Ankern unten abgleichen.

## 2 Zeit, Szenarien, Einheiten

- Monatsindex `m` = 0 (Januar 2024) … 47 (Dezember 2027); `M["zeit"]` liefert `monate` („2027-06“), `kurz`, `lang`,
  `jahr`, `arbeitstage`, `kalendertage`, `ist_bis` = 41. Hilfen: `G["mi"](2027, 6)` = 41, `G["monate_von"](sz, 2027, 6)`.
- Szenarien: `ist` (0–41), `fc` Forecast (42–47), `plan` (0–47, Plan je Jahr 2024–2027), `hr` Hochrechnung
  (= Ist bis Juni, danach Forecast), `vj` (nur in `kennzahlen`: Ist der Monate − 12). Plan 2027 ist der Vergleich
  des Berichtsjahres; Vorjahr = Ist 2026. Datumsangaben in Einzelsätzen: Tage seit 01.01.2024
  (`M["zeit"]["tag0"]`, Stichtag = Tag `M["zeit"]["stichtag_tag"]`; JS: `new Date(2024, 0, 1 + t)`).
- Geld in Tsd. € (T€), Mengen in Stück bzw. Einheit der Stammdaten, Zeiten in Stunden, Quoten als Anteil (0,159).
  In den Seiten Mio. € mit einer Nachkommastelle (`RAHMEN.mio`), Quoten mit einer Nachkommastelle,
  Quotenabweichungen in %-Pkt.

## 3 Unternehmen und Geschichte (für Botschaften)

Namenloser Hersteller von Antriebs- und Beschlagsystemen (Küche, Bad, Wohnen, Objekt), 1.154 FTE, Umsatz 2026
238 Mio. €. Geschäftsbereiche wie in Abb. 3.2: Antriebstechnik, Lineartechnik, Service. Jan–Jun 2027: Umsatz
+8,5 % zum Vorjahr, aber unter Plan; DB-I-Quote bricht ein (Zinkpreis +35 % trifft die Auszugssysteme,
Lohnbeschichtung +10 %, Leiharbeit 16,5 % und Mehrarbeit wegen hoher Auslastung, höhere Boni der Key Accounts);
ROI 10,5 % statt 25,5 % Plan. Produktivität und Auslastung über Plan, dafür Liefertreue (85 %) und Termintreue
unter Ziel, viele Störungen (Druckgießzelle 2, Bearbeitungszentrum 1). Debitorenziel steigt (Kunden zahlen
später, weniger Skonto), Cash-to-Cash-Cycle +11 Tage, operativer Cashflow im 1. Halbjahr deutlich negativ,
liquide Mittel Ende Juni 1,9 Mio. € – Liquiditätsengpass im 2. Halbjahr zu erwarten. Forecast: Break-even erst im
Oktober (Plan und Vorjahr: August).

## 4 Anker Januar–Juni 2027 (Ist | Plan | Vorjahr)

| Kennzahl | Ist | Plan | VJ | Quelle im Original |
|---|---|---|---|---|
| Umsatz kum. | 128,0 Mio. € | 132,5 | 118,0 | Start-Cockpit 128 Mio. €; Umsatzwachstum 8,5 % (Strategie) |
| Gesamtleistung kum. | 132,0 Mio. € | 134,1 | 120,3 | Erfolgsanalyse/Einzelkennzahlen 132 |
| DB I | 21,0 Mio. € | 26,5 | 24,1 | Erfolgsanalyse DB 1 = 21 |
| DB-I-Quote (DB I / GL) | 15,9 % | 19,8 % | 20,0 % | 15,9 % |
| ROI (annualisiert) | 10,5 % | 25,5 % | 21,5 % | 10,5 % |
| Produktivität (Fertigung) | 68,3 % | 63,9 % | 64,0 % | 68,3 % |
| Produktivquote (Fertigung) | 72,1 % | 68,0 % | 67,6 % | 72,1 % (Produktion) |
| Chargeable ratio (Fertigung) | 78,3 % | – | – | 78,3 % (Personal) |
| Auslastungsgrad (Anlagen) | 91,6 % | 84,4 % | 80,9 % | 91,6 % |
| Anlagenauslastungsgrad | 58,9 % | 54,3 % | 49,3 % | 58,9 % (Produktion) |
| Gesamtanlageneffektivität | 46,3 % | 46,9 % | 48,1 % | 46,3 % |
| Produktionsfehlerquote | 1,6 % | 1,2 % | 1,5 % | 1,6 % |
| FTE 30.06.2027 | 1.154,4 | 1.156,6 | 1.145,3 | 1.154,4 |
| Krankenquote | 6,5 % | 5,0 % | 5,7 % | 6,5 % |
| Fremdeinsatzquote | 16,5 % | 13,0 % | 15,5 % | 16,5 % (15,7 %) |
| Fluktuationsquote (AN-Kündigungen) | 2,1 % | Ziel 2,0 % | 3,1 % | 2,4 % |
| Liefertreue Versand | 85,1 % | Ziel 95 % | 91,6 % | 44,4 % (nicht übernommen) |
| Liefertreue / Lieferzeit Lieferanten | 73,5 % / 20,2 Tage | Ziel 90 % | 82,6 % | 72,2 % / 20,2 Tage |
| Saving-Quote | 3,1 % | 3,0 % | 3,3 % | 3,0 % |
| DB-Quote / Fakturierungsgrad / Terminverzug Projekte | 4,7 % / 53,1 % / 32 Tage | Ziel 12 % | 7,0 % | 4,7 % / 53,9 % / 31 |
| Debitorenziel / Cash-to-Cash-Cycle | 39,6 / 56,6 Tage | 35,7 / 42,9 | 30,8 / 45,3 | 89 / 145 (nicht übernommen) |

Nicht übernommene Originalwerte widersprechen dem Gesamtbild (z. B. 1.610 Mio. € Umsatz in der ROI-Analyse,
Steuern 2 Mio. € auf 226 Mio. € Ergebnis in der GuV, Bilanzsumme 5,5 Mrd. €) – im Kommentar der Seite nennen.

## 5 Stammdaten (`M["stamm"]`, Verweise über den Listenindex)

| Schlüssel | Anzahl | Felder (Auswahl) |
|---|---|---|
| `geschaeftsbereiche` | 3 | id (AT, LT, SV), name |
| `business_units` | 6 | id, name, gb, werk; Index 6 in der DB-Rechnung = „ohne BU“ (Zentrale) |
| `segmente` | 5 | Küche, Bad, Wohnen, Objekt, Sonstige |
| `produktgruppen` → `artikelgruppen` → `artikel` | 10 → 20 → 60 | Artikel: id (AT10 … SE25; LT20 = Steuerungsmodul Bussystem), name, ag, pg, bu, segment, listenpreis (€ 2027), minuten (Fertigungszeit je Anlagengruppe), lager, werk, mindestbestand_tage, hoechstbestand_tage, losgroesse |
| `kundengruppen`, `kunden` | 5, 100 | Kunde: id/name („Kunde 101“ = größter), kg, region, land, standort, verkaeufer, typ (Key Account/Standard), rabatt, bonus, skonto, zahlungsziel, zahlungsverzug, beginn/ende (Neukunden ab 2025, verlorene Kunden; Monatsindex) |
| `laender`, `regionen`, `standorte` | 3, 7, 9 | Regionen Nord, West, Mitte, Ost, Süd, Österreich, Schweiz; je Region eine Niederlassung; Werk Nord (Zentrale), Werk Süd |
| `verkaeufer` | 14 | name (Frau Brandt …), region, gruppe (Key Account/Gebietsverkauf), standort |
| `lieferanten`, `warengruppen`, `einkaufsartikel`, `einkaeufer`, `lager` | 32, 7, 29, 6, 4 | Lieferant: wg, land, region, liefertreue, lieferzeit, reklamationsquote, skonto, bonus, zahlungsziel, einkaeufer |
| `anlagengruppen`, `anlagen` | 6, 16 | Anlage: id A01–A16, name, gruppe, kst, werk, anschaffung, ak (T€), nd_jahre, schichten, kw |
| `kostenstellen`, `kostenarten` | 20, 17 | Kostenstelle: id (1100 … 6100), name, bereich (Personal-Gliederung), db_gruppe (ZENT, VW, MGK, FERT, FGK, VT, PROJ), werk, verantwortlich |
| `gebaeudetypen`, `risikokategorien` | 6, 7 | für Objektprojekte |

## 6 Bewegungsdaten

**Vertrieb** `M["vertrieb"]`
- `zeilen` (Spalten `spalten`): je Kunde × Artikel × Monat und Szenario: menge, listenumsatz, rabatt, umsatz,
  skonto, bonus, fracht, material, fremdleistung, fertigung (variable Kosten zu Ist), material_plan …
  (Ist-Menge zu Plan-Stückkosten = kalkulatorische Kosten). Ist enthält Vorlaufmonate −3 … −1 (Okt–Dez 2023).
- `auftraege.zeilen`: Kundenaufträge (nr, kunde, artikel, menge, betrag, eingang, wunschtermin, bestaetigter_termin,
  lieferung, faellig, zahlung; zahlung `None` = offen). Liefertreue = Lieferung ≤ bestätigter Termin;
  Auftragsbestand = Eingang ≤ Stichtag < Lieferung; Rechnung = Lieferung.
- `projektrechnungen.zeilen`, `forderungen` (Monatsende, Ist), `forderungen_anfang`.
- Angebote, Verkaufschancen, Reklamationsgründe, Preise je Wettbewerber: im Bereichsmodul ergänzen
  (Bezug: Auftragseingang, Reklamationen aus `produktion.mengen.*.reklamation`).

**Produktion** `M["produktion"]`
- `mengen[sz][feld][artikel][m]` (sz `ist` inkl. Forecast ab 42, `plan`): absatz, gut, brutto (Produktionsmenge),
  ausschuss, zweite_wahl, reklamation, bestand (Fertigwaren, Stück, Monatsende).
- `anlagen[sz][feld][anlage][m]`: kalender, schicht, wartung (geplant), plankap, belegung, laufzeit, ruestzeit,
  stoerzeit, sollzeit, leistungsgrad, qualitaetsrate, leerzeit, zusatzschichten, stoerungen (Anzahl).
- `stueckkosten`: variable Stückkosten (Material, Fremdleistung, Fertigung) je Artikel – `ist[a][m]`,
  `plan[a]["2027"]`; `afa_anlagen[a][m]`.

**Einkauf** `M["einkauf"]`: `zeilen` je Lieferant × Einkaufsartikel × Monat (verhandlungsbasis, ek_netto, skonto,
bonus, ek_nn, bestellungen, lieferungen, puenktlich, lieferzeit_tage_summe, reklamationen, ruecklieferung_menge,
gutschrift; Plan nur Menge und Werte); `bestellungen.zeilen` als Einzelsätze (Ist); `verbrauch`, `zugang`,
`bestand_menge`, `bestand_wert` und `preis_ek_nn` je Einkaufsartikel × Monat; `bezug` (Lieferanten je Artikel);
`zinkpreis` (€/t, Börse) und `zinkpreis_plan`.

**Personal** `M["personal"]`: `mitarbeitende` (1.581 Einzelsätze seit 2024: id, kst, geschlecht, geburtsjahr,
eintritt, austritt, austrittsgrund, typ, vertrag, fte, beruf, taetigkeit, qualifikation, schicht, jahreskosten);
`monate[sz][feld][kst][m]`: fte, kopf, soll, urlaub, krank, sonstige, mehrarbeit, ist, produktiv, indirekt, fremd
(Stunden), kosten_lohn, kosten_gehalt, kosten_sozial, kosten_mehrarbeit, kosten_leiharbeit, personalkosten (T€).
Ist-FTE und -Köpfe stammen aus den Einzelsätzen. Bewerbungen, Qualifizierungsmaßnahmen, Schichtpläne,
Ausleihen: im Bereichsmodul ergänzen (Summen auf diese Monatswerte abstimmen).

**Kosten** `M["kosten"]["zeilen"]`: szenario, monat, kostenstelle, kostenart, variabel, fix (T€). Bezugsgrößen für
Soll-Kosten: Fertigungskostenstellen ↔ Belegungszeit der Anlagen, Montageservice ↔ produktive Stunden.

**Projekte** `M["projekte"]` (20 Objektprojekte): id, name, gebaeudetyp, standort, projektleiter, kunde,
auftragswert, nachtraege, gesamtwert, start, ende_plan, ende_fc (Monat), beginn_plan/beginn_ist/ende_plan_tag/
ende_fc_tag (Tag), status, leistung und leistung_plan (POC, T€/Monat), fakturierung (Teilschluss- und
Schlussrechnungen), anzahlung, kosten_ist/kosten_plan (montage, material, fremdleistung, stunden), risiken
(kategorie, ausmass 1–5, eintritt 1–5, index_brutto = Ausmaß × Eintritt, index_netto, schaden_te, massnahme).

**Strategie** `M["strategie"]`: `markt[bu][jahr]` (umsatz, marktvolumen, marktwachstum, marktanteil,
anteil_staerkster_wettbewerber, relativer_marktanteil), `esg[jahr]` (Energie MWh, Intensität, CO₂ t für
Halbjahr und Jahr; soziales_engagement T€; mitarbeiterzufriedenheit), `ziele_2027`, `arbeitssicherheit`.
Qualitative Bewertungen (PEST, SWOT, Scoring) gehören ins Bereichsmodul Strategie.

**Finanzen** `M["finanzen"]`
- `db[sz][bu][zeile][m]` – Deckungsbeitragsrechnung (Gesamtkostenverfahren) je Business Unit 0–5 und 6 = ohne BU,
  `None` außerhalb des Szenarios. Zeilen (`db_zeilen`): umsatz, bestandsveraenderung, aktivierte_eigenleistung,
  gesamtleistung, skonti, boni, ausgangsfrachten, nettoleistung, material, fremdleistung, rohertrag, fertigung,
  db1, mgk, fgk, db2, vtgk, vwgk, db3 (Ergebnis Business Unit), zentrale_kosten, sonstige_ertraege, betriebsergebnis.
- `guv[sz][zeile][m]`, `bilanz[sz][zeile][m]` (Monatsende; Plan nur 2027, Forecast ab Juli 2027),
  `cashflow[sz][zeile][m]` (indirekt), `bilanz_anfang` (31.12.2023). Zeilen siehe `GUV_ZEILEN`, `BILANZ_ZEILEN`,
  `CF_ZEILEN` im Modell.

`M["kennzahlen"]`: `anker_2027h1` (Tabelle oben), `ziele_2027` (Ziele für Kennzahlen ohne Plan-Szenario: Liefertreue
95 %, Lieferanten 90 %, Saving 3 %, DB-Quote Projekte 12 %, Fluktuation 2 % …). `M["kontrollen"]`: Abstimmungen.

## 7 Rechenlogik und Formeln

- **Umsatz** = fakturierter Umsatz nach Rabatten (VK-Netto), vor Skonti und Boni. Produkte: Menge × Listenpreis ×
  (1 − Rabatt); Projekte: Teilschluss-/Schlussrechnungen. **Umsatzerlöse (GuV, HGB)** = Umsatz − Skonti − Boni.
- **Gesamtleistung** = Umsatz + Bestandsveränderung (Fertigerzeugnisse zu variablen Herstellkosten des Monats,
  unfertige Projektleistungen = Leistung − Fakturierung) + aktivierte Eigenleistungen.
- **DB-Schema**: Gesamtleistung − Skonti − Boni − Ausgangsfrachten = Nettoleistung; − Material − Fremdleistungen =
  Rohertrag; − variable Fertigungskosten (inkl. Leiharbeit, Energie, Hilfsstoffe; Projekte: Montage) = DB I;
  − Material- und Fertigungsgemeinkosten = DB II; − Vertriebs- und Verwaltungsgemeinkosten = DB III (Ergebnis BU);
  − zentrale Kosten (Geschäftsleitung, Entwicklung) + sonstige betriebliche Erträge = Betriebsergebnis.
  Zuordnung auf BU: MGK nach Material, FGK nach variablen Fertigungskosten, VtGK nach Umsatz, VwGK nach
  Gesamtleistung; Fixkosten der Projekte (Leerzeit Montageservice) direkt. DB I (GL-Basis) = DB I (Absatz-Basis).
- **Betriebsergebnis (KLR) = Betriebsergebnis (GuV)**; Annahme: keine kalkulatorischen Anders-/Zusatzkosten
  („kalk. Abschreibungen“ = bilanzielle). Sonstige Steuern stehen in der GuV nach dem Ergebnis nach Steuern.
- **Variable Stückkosten**: Material = Stückliste × Einstandspreis des Monats × Ausbeute; Fertigung = variable
  Kosten der Fertigungskostenstellen, nach Bruttomenge × Fertigungszeit auf die Artikel verteilt; Plan monatlich
  aus den Plan-Kostenstellen, kalkulatorische Kosten mit dem Jahresdurchschnitt (Plankalkulation).
- **ROI** = Betriebsergebnis × 12 / Monate / Ø betriebsnotwendiges Vermögen = Umsatzrendite × Kapitalumschlag;
  betriebsnotwendiges Vermögen = immaterielle VG + Sachanlagen + Vorräte + Forderungen LuL (Monatsenden).
- **Debitorenziel** = Ø Forderungen / Umsatz × Kalendertage; **Erzeugnisumschlagszeit** = Ø Fertigerzeugnisse /
  variable HK des Absatzes × Tage; **Materialumschlagszeit** = Ø RHB / Materialaufwand RHB × Tage;
  **Kreditorenziel** = Ø Verbindlichkeiten LuL / (Materialaufwand × 1,05) × Tage; **C2C** = Debitoren- +
  Erzeugnis- + Materialumschlagszeit − Kreditorenziel.
- **Auslastungsgrad** = Belegungszeit / Plankapazität; **Anlagenauslastungsgrad** = Belegungszeit / Kalenderzeit;
  Belegungszeit = Laufzeit + Rüstzeit + Störzeit; Plankapazität = Schichtkapazität − geplante Instandhaltung;
  **OEE** = Verfügbarkeit (Laufzeit / Plankapazität) × Leistungsgrad (Sollzeit / Laufzeit) × Qualitätsrate
  (Gut- / Bruttomenge); **Produktionsfehlerquote** = (Ausschuss + 2. Wahl + Reklamation) / Bruttomenge.
- **Produktivität** = produktive Stunden / Sollstunden, **Produktivquote** = produktive / Ist-Stunden, **Chargeable
  ratio** = (produktive + indirekt abrechenbare) / Ist-Stunden – jeweils Fertigungskostenstellen (3100–3500);
  Ist-Stunden = Soll − Urlaub − Krankheit − Sonstiges + Mehrarbeit. **Krankenquote**, **Mehrarbeitsquote** =
  Stunden / Sollstunden (Unternehmen); **Fremdeinsatzquote** = Fremdstunden / (Ist- + Fremdstunden);
  **Fluktuationsquote** = Kündigungen durch Arbeitnehmer / Köpfe im Zeitraum.
- **Projekte**: Leistung nach Fertigstellungsgrad (POC), DB-I-Quote = (Leistung − Material − Fremdleistung − Montage)
  / Leistung, Fakturierungsgrad = Fakturierung / Gesamtwert, Terminverzug = Ende Forecast − Ende Plan (Tage).
- **Bilanz**: liquide Mittel als Rest; unter 1,5 Mio. € Kontokorrent (Kreditlinie 12 Mio. €); Ausschüttung 40 %
  im Mai; Steuern 30 % des Ergebnisses vor Steuern, Vorauszahlungen quartalsweise; Boni (Kunden) und
  Lieferantenboni jährlich im März. Plan- und Forecast-Bilanz über Debitorenziel (36 bzw. 46 Tage) fortgeschrieben.

## 8 Wirkungsrichtungen (Farbe der Abweichung)

Anstieg **günstig** (+1): Umsatz, Gesamtleistung, DB I–III, Quoten der Deckungsbeiträge, Betriebsergebnis,
ROI, Umsatzrendite, Kapitalumschlag, EK-Quote, Liquiditätsgrade, Cashflow, Produktivität, Produktivquote,
Chargeable ratio, Auslastungsgrad, OEE und Teilgrade, Liefertreue, Termintreue, Saving-Quote, Fakturierungsgrad,
Auftragseingang/-bestand, Marktanteil, Mitarbeiterzufriedenheit.
Anstieg **ungünstig** (−1): Kosten aller Art, Material- und Einkaufspreise, Skonti/Boni/Rabatte (Konditionen),
Debitorenziel, Erzeugnis- und Materialumschlagszeit, C2C, Lieferzeit, Terminverzug, Verzug, Ausschuss- und
Fehlerquoten, Reklamationen, Störzeiten, Rüstquote, Krankenquote, Abwesenheit, Fluktuation, Austritte,
Mehrarbeit, Fremdeinsatz, Risikoindex, dyn. Verschuldungsgrad, Energie/CO₂. **Neutral** (0): Bestände (Menge),
FTE, Köpfe, Kreditorenziel (zweischneidig – im Kontext festlegen und im Tooltip nennen).

## 9 Konventionen für die Bereichspakete

1. Basisdatei `cockpit_modell.py` und `rahmen.js` nicht ändern. Zusätzliche Daten in `_cockpit/bereich_<bereich>.py`
   (lädt das Basismodell per `runpy`, leitet ab, überschreibt nichts, eigener `rng`-Name wie
   `random.Random(f"{SEED}/<bereich>/<teil>")`), beschrieben in `_cockpit/README_<bereich>.md`. Detaildaten auf die
   Summen des Basismodells abstimmen (z. B. Angebote → Auftragseingang, Schichten → Ist-Stunden je Kostenstelle).
2. Kennzahlen über `G["kennzahlen"]` bzw. die Formeln oben berechnen – keine eigenen Varianten derselben Kennzahl.
   Fehlt eine Kennzahl, im Bereichsmodul nach README definieren.
3. Seitenaufbau: `RAHMEN.seite({...})`, Filter in `L.filter` (`DK.schnitt`), Inhalt ab y = 130 bis 642 px,
   Haarlinien zwischen Zeilen. Start-Cockpits mit `navigation: "spalte"` (Inhalt 772 px breit), Analyseseiten ohne
   (992 px). Bullet-Charts auf Start-Cockpits mit `RAHMEN.bullet`. Titel „Inhalt, Einheit“ + eine berechnete
   Botschaft je Visual.
4. Zeitbezug: Standard Januar–Juni 2027 kumuliert, Monat Juni 2027, Vorjahr 2026, Plan 2027, Forecast bis Dezember,
   Mehrjahresreihen 2024–2027 (2027 = Hochrechnung). Stand „30.06.2027“ steht im Kopf (Rahmen).
5. Farben/Notation nach BRIEF: Ist anthrazit, Plan weiß mit Kontur bzw. Strich, Vorjahr #C9C9C9, Forecast #8F8F8F;
   Abweichungen nach Wirkung (Abschnitt 8). Keine Ampeln, kein Stempel, keine Firmennamen; Personen nur mit den
   Namen aus den Stammdaten, Kunden „Kunde 1xx“, Lieferanten „Lieferant 2xx“.
6. Kommentar der Statusdatei: Widersprüche des Originals und welche Modellwerte sie ersetzen; geänderte
   Darstellungsformen.
7. Nach Änderungen am Rahmen: `python3 quellen/kap3/_cockpit/rahmen_einsetzen.py`, dann betroffene Seiten neu bauen.

## 10 Rahmen-API (`rahmen.js`)

Der Block zwischen `/* RAHMEN-ANFANG */` und `/* RAHMEN-ENDE */` steht am Anfang jeder Cockpit-JS (vor dem
Seitencode) und wird von `rahmen_einsetzen.py` aktualisiert. Er erwartet `DATA.rahmen` (aus `rahmen_daten(STEM)`).

```js
const L = RAHMEN.seite({ untertitel: "Unternehmen · Januar–Juni 2027 kumuliert",
                         legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"],   // Auswahl
                         navigation: "spalte",                                       // nur Start-Seiten
                         filterLinie: true });
// L.kopf, L.filter (Box mit Klasse dk-filter), L.nav (oder null), L.inhalt = {x, y, b, h}, L.kopfNeu({untertitel})
DK.schnitt(L.filter, "Business Unit", "dropdown", {...});
RAHMEN.bullet(flaeche, { breite, hoehe, zeilen: [{ key, label, einheit, ist, plan, vj, fmt, prozent, richtung, hinweis }],
                         spalten: [["Ist", 74], ["ΔPL", 104], ["ΔVJ", 104]], labelBreite, auswahl, onClick, tooltip });
RAHMEN.tooltip(element, () => ["Titel", "Zeile", …]);   RAHMEN.link(parent, text, stem);
RAHMEN.mio(tsd, nk);  RAHMEN.monat(m);  RAHMEN.zeitraum(m0, m1);  RAHMEN.daten   // = DATA.rahmen
```

- Kopf (16, 10, 992 × 46): Brotkrume „Bereich › Seite“ (22 px; Bereich verlinkt auf das Start-Cockpit, auf
  Start-Cockpits auf das Startmenü), Untertitel, rechts „Stand 30.06.2027“ und Legende. Ist Titel oder Untertitel
  zu lang, meldet der Rahmen einen JS-Fehler (Build und Test schlagen an) – auch bei langen Filterwerten.
- Filterzeile (16, 68, b × 46), Haarlinien bei y = 62 und 122.
- Navigation: in der Lernplattform immer in der oberen Leiste (Startmenü, Start-Cockpit, Auswahl aller Seiten des
  Bereichs und der Start-Cockpits; relative Links `<stem>.html`). Mit `navigation: "spalte"` zusätzlich als
  Linkliste rechts (200 px; Analysen des Bereichs, weitere Bereiche, Startmenü) – auch im Druck. Analyseseiten
  zeigen im Druck nur die Brotkrume. Gekürzte Einträge oder Überlauf melden einen JS-Fehler.
- Element-IDs für Marken: `kopf-titel`, `rh-krume`, `rh-stand`, `kopf-legende`, `filter`, `navigation`,
  `rh-nav-liste`, `rh-nav-bereiche`, im Bullet `bu-kopf`, `bu-<key>`.

## 11 Vereinfachungen und offene Punkte

- Bestände zu variablen Herstellkosten bewertet (HGB verlangt Pflichtbestandteile der Gemeinkosten); unfertige
  Projektleistungen nach Fertigstellungsgrad (POC); Gebäude Werk Süd und Lager gemietet, Werk Nord im Eigentum.
- Plan 2024–2026 nur für GuV- und DB-Größen (ohne Bilanz); Kennzahlen mit Bilanzbezug (ROI) im Plan nur 2027.
- Kalibrierung (Seed-stabil, Werte in `M["meta"]["kalibrierung"]`): Mengen je Zeitraum auf die Umsatzziele, Preise
  der übrigen Materialien (ohne Metalle, Fremdleistungen) auf die DB-I-Quoten, Projektkosten auf 4,7 %, Anlagenzeiten
  auf Auslastung/OEE, Mehrarbeit und produktive Stunden auf Produktivität/Produktivquote, ein kleiner zentraler
  Ausgleichsposten (2027: −38 T€ als sonstiger Ertrag) auf den ROI.
- Abb. 3.2 (BCR-Card) nutzt eigene Zahlen (Umsatz 244 Mio. €, ROI 10,1 %); Abstimmung mit dem Cockpit offen.
