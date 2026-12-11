# Bereichsmodul Vertrieb (Paket vertrieb_a)

`bereich_vertrieb_a.py` ergänzt das Basismodell (`cockpit_modell.py`) um Vertriebsdaten für die Abb. 3.108–3.114
und steht auch dem Paket vertrieb_b (Abb. 3.115–3.122) zur Verfügung. Das Modul lädt das Basismodell, leitet ab
und überschreibt nichts; eigene Zufallsgeneratoren `random.Random(f"{SEED}/vertrieb/<teil>")`.
`python3 bereich_vertrieb_a.py` gibt Kontrollsummen aus (≈ 2 s).

```python
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()          # Basismodul und Basismodell (dasselbe dict wie G["modell"]())
H  = V["hierarchie"]()           # Produkthierarchie inkl. Objektprojekte
P  = V["paare"]()                # {sz: {(kunde, artikel): {monat: [Felder]}}}
KS = V["kundenstatus"]()         # Neu-/Bestandskundenkennzeichen je Kunde und Monat
A  = V["angebote"]()             # {"spalten": [...], "zeilen": [...]}
KV = V["kennzahlen_vertrieb"]("ist", range(36, 42))
V["wert"]("hr", kunde, artikel, monat, "db1")   # Einzelwert; sz 'ist' | 'fc' | 'plan' | 'hr' | 'vj'
```

## 1 Produkthierarchie inkl. Objektprojekte (`hierarchie()`)

Produktgruppe › Artikelgruppe › Artikel wie im Basismodell (10 › 20 › 60) und zusätzlich die Objektprojekte, damit
der Umsatz des Vertriebs dem Umsatz der DB-Rechnung, der GuV und des Start-Cockpits entspricht (128,0 Mio. €):
Produktgruppe 10 „Objektprojekte“ (Business Unit 5, Segment „Objekt“), Artikelgruppen 20–25 = Gebäudetypen,
„Artikel“ 60–79 = die 20 Projekte (`projekt` = Projektindex, `id` = Projektnummer).

## 2 Werte je Kunde × Artikel × Monat (`paare()`)

Felder `FELDER`: listenumsatz, rabatt, umsatz, skonto, bonus, fracht, material, fremdleistung, fertigung,
bestandsveraenderung, menge (T€; Menge in Stück). Szenarien `ist` (Monat −3 … 41), `fc` (42 … 47), `plan` (0 … 47).

- Produkte: Summen der Absatzzeilen; Bestandsveränderung 0 (sie gleicht sich je Business Unit mit den
  Produktionskosten aus, DB I nach Absatz = DB I nach Gesamtleistung).
- Projekte: Umsatz = Fakturierung (Plan: Plan-Leistung, wie im Basismodell), Bestandsveränderung = Leistung −
  Fakturierung, Kosten = Material, Fremdleistung, Montage (Feld fertigung). Kunde = Projektkunde.
- `db1(v)` = Umsatz + Bestandsveränderung − Skonti − Boni − Frachten − Material − Fremdleistung − Fertigung.
- Abstimmung (`kontrollen()`): Σ Umsatz und Σ DB I je Szenario = DB-Rechnung der Business Units 0–5 (Abweichung
  < 0,02 T€). Die aktivierten Eigenleistungen der Zentrale (Jan–Jun 2027: 0,6 Mio. €) sind keinem Kunden
  zuzuordnen: **DB I des Vertriebs = DB I der Business Units = 20,4 Mio. €** (Unternehmen 21,0 Mio. €).
- Vertriebliche Quote: **„DB I in % vom Umsatz“** (Kunden und Artikel haben keine Gesamtleistung); Jan–Jun 2027
  15,9 % (Plan 19,7 %, Vorjahr 20,0 %). Nicht verwechseln mit der DB-I-Quote (% der Gesamtleistung) der Leitung.

## 3 Neu- und Bestandskunden (`kundenstatus()`)

Je Kunde: `status` (Liste der Monate 0 … 41), `kunde_seit` (Monatsindex des Erstkaufs; vor 2024 negativ, für
Kunden ohne Beginn im Basismodell erfunden 2006–2023), `letzter` (letzter Umsatzmonat bis Juni 2027),
`umsatz_monat` (42 Werte, Produkte und Projekte), `verloren_im` (Monat, in dem der Kunde als verloren zählt).

| Status | Regel im Monat m |
|---|---|
| neu – Neukunde | Erstumsatz in den letzten 12 Monaten (m − 11 … m) |
| aktiv – aktiver Bestandskunde | Erstumsatz vor mehr als 12 Monaten, Umsatz in den letzten 3 Monaten (m − 2 … m) |
| passiv – passiver Bestandskunde | letzter Umsatz vor 3 bis 12 Monaten |
| verloren – verlorener Kunde | letzter Umsatz vor mehr als 12 Monaten |

Juni 2027: 6 Neukunden, 88 aktive, 3 passive Bestandskunden, 3 verlorene Kunden (im Lauf von Juli 2026 bis
Juni 2027 verloren: 3).

## 4 Angebote (`angebote()`, nur Produktgeschäft)

Spalten: nr, kunde, verkaeufer, artikelgruppe, datum (Tag seit 01.01.2024), betrag (Angebotswert T€), status
(`gewonnen` | `verloren` | `offen`), entscheidung (Tag; offen: None), auftragseingang (T€, nur gewonnen), grund
(Verlustgrund), wettbewerber, phase, wahrscheinlichkeit (nur offen: Anfrage 20 %, Angebot 40 %, Verhandlung 70 %).

- Je Kunde × Artikelgruppe × Monat des Auftragseingangs ein gewonnenes Angebot; sein Auftragseingang ist die Summe
  der Kundenaufträge dieser Gruppe, Entscheidung = erster Auftragseingang. **Σ Auftragseingang gewonnener
  Angebote eines Monats = Auftragseingang des Monats** (`kennzahlen()`), Abweichung 0.
- Angebotswert = Auftragswert + 0–7 % (Nachlass in der Verhandlung), Vorlauf 6–38 Tage vor der Entscheidung.
- Verlorene Angebote nach Trefferquote (Anzahl) je Kundengruppe: Möbelindustrie 46 %, Küchenindustrie 44 %,
  Fachhandel 38 %, Objektkunden 33 %, öffentliche Auftraggeber 30 %; Key Accounts +8 %-Pkt.; ab 2027 −5 %-Pkt.
  (Preisdruck, häufiger Verlustgrund „Preis“ und „Lieferzeit“). Ergebnis Jan–Jun 2027: Trefferquote 35,5 %.
- Offen: Angebote mit Entscheidung nach dem Stichtag (Juli 2027), Volumen 6,7 Mio. €.

## 5 Vertriebskennzahlen (`kennzahlen_vertrieb(sz, monate)`, Unternehmen)

| Kennzahl | Formel | Ist | Plan | VJ (Jan–Jun) | Wirkung |
|---|---|---|---|---|---|
| Umsatz je Mitarbeiter | Umsatz / Ø FTE der Monatsenden (alle Kostenstellen) | 111,0 T€ | 114,8 | 103,1 | +1 |
| Vertriebskostenquote | (Kosten Kostenstellen 4100–4300 + Ausgangsfrachten) / Umsatz | 3,25 % | 2,97 % | 3,25 % | −1 |
| Reklamationsquote | Reklamationsmenge / Absatzmenge (Stück) | 0,34 % | 0,25 % | 0,30 % | −1 |
| DB I (Business Units) | Σ DB I der Kunden = DB I der BU 0–5 | 20,4 Mio. € | 26,2 | 23,7 | +1 |
| DB I in % vom Umsatz | DB I (BU) / Umsatz | 15,9 % | 19,7 % | 20,0 % | +1 |

Liefertreue, Lieferzeit, Auftragseingang und Auftragsbestand wie `kennzahlen()` des Basismodells (Produktgeschäft).
Ziel-DB = Plan-DB I (kein eigenes Ziel-Szenario).

## 6 Seiten des Pakets vertrieb_a

| Abb. | Seite | Datenschnitte | Daten |
|---|---|---|---|
| 3.108 | Start-Cockpit | Region | Bullet-Charts (Umsatz, DB I, Umsatz je FTE, Liefertreue, Vertriebskostenquote, Reklamationsquote), Umsatz kumuliert |
| 3.109 | Umsatzanalyse | Region, Kundengruppe, Kundentyp, Monat | Hierarchie Produktgruppe › Artikelgruppe › Artikel |
| 3.110 | Erfolgsanalyse | Region, Kundengruppe, Kundentyp, Zeitraum | Brutto-Umsatz bis DB I je Hierarchieebene |
| 3.111 | Dynamische ABC-Analyse | Kennzahl, Renner/Penner, Zeitraum; Kreuzfilter | Artikel, Kunden, Regionen, Verkäufer (A bis 80 %, B bis 95 %) |
| 3.112 | Geo- und Strukturanalyse | Kennzahl; Kreuzfilter | Kachelkarte der Regionen, Segmente, Kundengruppen |
| 3.113 | Neu- und Bestandskundenanalyse | Region, Kundengruppe; Klick auf Status | Kundenstatus, Kundenentwicklung, Kundenliste |
| 3.114 | Auftragsanalyse | Region | Auftragseingang, Abgang, Bestand, Reichweite in Arbeitstagen = Bestand / Ø Umsatz je Arbeitstag der letzten 6 Monate (Produktgeschäft) |
