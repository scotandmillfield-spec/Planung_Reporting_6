# Bereichsmodul Vertrieb, Teil b (Paket vertrieb_b)

`bereich_vertrieb_b.py` ergänzt das Basismodell (`cockpit_modell.py`) und das Bereichsmodul Vertrieb Teil a
(`bereich_vertrieb_a.py`) um Daten für die Abb. 3.115–3.122. Es lädt beide per `runpy`, leitet ab und überschreibt
nichts; eigene Zufallsgeneratoren `random.Random(f"{SEED}/vertrieb_b/<teil>")`. `python3 bereich_vertrieb_b.py` gibt
Kontrollsummen aus (≈ 3 s).

```python
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_b.py"))
V, G, M = B["V"], B["G"], B["M"]()       # Bereichsmodul a, Basismodul, Basismodell
A  = B["angebote"]()                      # Angebote Teil a + über den Stichtag fortgeschriebene offene Angebote
VC = B["verkaufschancen"]()               # Verkaufschancen über sechs Prozessstufen
MP = B["marktpreise"]()                   # Marktpreis je Artikel × Monat (Januar 2026 … Juni 2027), € je Stück
RK = B["reklamationen"]()                 # Reklamationsfälle mit Rücknahme, Gutschrift, Storno
OP = B["offene_posten"](stichtag=None)    # offene Rechnungen an einem Stichtag (Standard 30.06.2027)
FK = B["forderungen_kunde"]()             # Forderungen je Kunde zum Monatsende, Monat 0 … 41
ZA = B["zahlungen"]()                     # Zahlungseingänge und Rechnungsausgang je Kunde × Monat
```

## 1 Angebote, fortgeschrieben (`angebote()`)

Teil a erzeugt gewonnene Angebote aus Kundenaufträgen; Aufträge mit Eingang nach dem Stichtag gibt es nicht. Ohne
Ergänzung fielen der Angebotseingang im Juni 2027 (319 statt rund 1.300) und die offenen Angebote am 30.06.2027 (227 statt
rund 1.100) stark ab. Ergänzt werden Angebote des Vorjahres, die am 30.06.2026 offen waren (Angebotsdatum ≤ Stichtag − 365
< Entscheidung), um 365 Tage verschoben, Wert × 1,06, nur für Kunden, die im Juni 2027 noch Kunde sind, zufällig so
ausgedünnt, dass der offene Bestand dem Vorjahresstichtag entspricht. Status offen, Phase/Wahrscheinlichkeit wie Teil a,
Nummern ab 900001. Ergebnis: 808 ergänzt, 1.035 offene Angebote (36,5 Mio. €), Eingang Juni 1.035. Gewonnene Angebote
unverändert: **Σ Auftragseingang der gewonnenen Angebote = Auftragseingang** (Januar–Juni 2027 116,6 Mio. €).

## 2 Verkaufschancen (`verkaufschancen()`)

Stufen `STUFEN` = Aufnahme › Selektion › Projektierung › Angebot › Verhandlung › Auftrag (Prozessfolge; das Original
nannte Verhandlung vor Angebot). Jedes Angebot mit Datum ab 01.11.2025 ist eine Chance, die mindestens die Stufe Angebot
erreicht: gewonnen = Auftrag (Wert = Angebotswert, `auftragswert` = Auftragseingang), verloren in Angebot (bei Verlustgrund
Preis eher) oder Verhandlung, offen nach Phase (Anfrage → Projektierung, Angebot, Verhandlung). Je Angebot zusätzlich
früh ausgeschiedene Chancen (Aufnahme 45 %, Selektion 54 %, Projektierung 25 %, Wert 0,5–1,5 × Angebotswert, Gründe
`FRUEHE_GRUENDE`). Verweildauern: Aufnahme 1–8, Selektion 3–15, Projektierung 4–20 Tage (+14 bei Linear- und
Steuerungsmodulen), Angebot und Verhandlung aus Angebotsdatum bis Entscheidung. Offene Chancen in Aufnahme und Selektion
am Stichtag wie am Vorjahresstichtag (verschoben, Wert × 1,06). Wahrscheinlichkeit offener Chancen
`STUFEN_WAHRSCHEINLICHKEIT` = 5, 10, 20, 40, 70 %.

| Januar–Juni 2027 (Abschluss) | Aufnahme | Selektion | Projektierung | Angebot | Verhandlung | Auftrag |
|---|---|---|---|---|---|---|
| erreicht | 17.623 | 14.469 | 10.447 | 8.423 | 5.687 | 2.989 |
| Übergangsquote | 82,1 % | 72,2 % | 80,6 % | 67,5 % | 52,6 % | Abschlussquote 17,0 % (VJ 17,9 %) |

Spalten: nr, kunde, verkaeufer, artikelgruppe, wert, beginn, stufe (letzte erreichte), status, ende, tage[5], grund,
angebot, auftragswert. Offen am 30.06.2027: 2.108 Chancen, 77,7 Mio. €, gewichtet 19,7 Mio. €.

## 3 Preise (`preise_netto()`, `marktpreise()`)

`preise_netto()`: Menge, Listenumsatz, Umsatz je Artikel × Monat 24 … 41 aus `paare()` (Produkte). `marktpreise()`:
erfundene Preisbeobachtung (Ø der Wettbewerbspreise) je Artikel und Monat Januar 2026 … Juni 2027: Niveau 2026 = eigener
Ø VK-Netto 2026 × 0,97 … 1,05, 2027 Sprung und Anstieg bis Juni (Schubkastenführungen, Zinkdruckgussbeschläge +7 … +9 %,
übrige +2,5 … +4,5 %). Preisindex der Seite 3.117: Mengen 2026 × Preis des Monats / Umsatz 2026 (Ø VK-Netto 2026 = 100);
Preiseffekt = Σ (p₁ − p₀) × q₁, Mengeneffekt = Σ (q₁ − q₀) × p₀ je Artikel (Summe = Δ Umsatz).

## 4 Reklamationen (`reklamationen()`)

Reklamierte Menge je Artikel und Monat = `M["produktion"]["mengen"]["ist"]["reklamation"]` (gerundet), verteilt auf 1–4
Kunden, die den Artikel im Monat bezogen haben. Gründe `REKLAMATIONSGRUENDE`; anerkannt 88 %; Rücknahme je Grund
(Falschlieferung immer, Transportschaden 80 %, Funktionsmangel 70 % …); Gutschrift = Menge × Preis bei Rücknahme oder
Mengenabweichung, sonst Minderung 20–50 %; Storno Lieferschein bei Falschlieferung/Mengenabweichung, Storno Rechnung
dazu 70 % und bei zusätzlichen Rechnungsfehlern (6–12 je Monat, Gutschrift 0,5–3 % des Umsatzes).

| Januar–Juni | Fälle | Reklamationsquote | Rücklaufquote | Gutschriftenquote (vom Umsatz Produkte) |
|---|---|---|---|---|
| 2027 | 948 | 0,34 % (Plan 0,25 %) | 0,22 % | 0,32 % (373 T€) |
| 2026 | 917 | 0,30 % | 0,16 % | 0,27 % |

Gutschriften sind im Basismodell nicht als Erlösschmälerung gebucht (Umsatz gilt vor Gutschriften).

## 5 Forderungen (`offene_posten()`, `forderungen_kunde()`, `zahlungen()`)

- `offene_posten(stichtag)`: Rechnungsdatum ≤ Stichtag, Zahlung offen oder danach; Warenrechnungen (WR, Rechnung =
  Lieferung) und Projektrechnungen (TS, SR). Am 30.06.2027 Σ = Forderungen LuL der Bilanz (33,7 Mio. €), überfällig
  8,2 Mio. € (24 %; 30.06.2026: 3,4 von 21,9 Mio. €, 15 %). Mahnstufe 1/2/3 ab 11/21/31 Tagen über Fälligkeit
  (`MAHNGRENZEN`), Klassen `KLASSEN` 1–10, 11–20, 21–30, über 30 Tage.
- `forderungen_kunde()`: Forderungen je Kunde zum Monatsende; Σ = `M["vertrieb"]["forderungen"]` (Abweichung 0). Damit
  Debitorenziel je Filter nach der Formel des Basismodells (Januar–Juni 2027 39,6 Tage, Vorjahr 30,8).
- `zahlungen()`: Zahlungseingang je Kunde × Monat mit fristgerechtem Anteil (Zahlung ≤ Fälligkeit; Januar–Juni 2027
  48,8 %, Vorjahr 65,3 %) und Rechnungsausgang.

## 6 Kontrollen (`kontrollen()`)

Σ Auftragswert gewonnener Chancen = Auftragseingang Januar–Juni 2027; Σ reklamierte Menge = Reklamationsmenge des
Basismodells; Σ offene Posten 30.06.2027 = Forderungen der Bilanz; Σ Forderungen je Kunde = Forderungen je Monat.
Alle Abweichungen 0.

## 7 Seiten des Pakets vertrieb_b

| Abb. | Seite | Datenschnitte | Daten |
|---|---|---|---|
| 3.115 | Angebotsanalyse | Kennzahl (Anzahl/Wert), Region, Kundengruppe | `angebote()` je Region × Kundengruppe × Artikelgruppe × Monat; Trefferquote = gewonnen / entschieden |
| 3.116 | Verkaufschancen | Kennzahl, Region, Kundengruppe | `verkaufschancen()` je Region × Kundengruppe × Produktgruppe; Pipeline gewichtet |
| 3.117 | Verkaufspreisanalyse | Region, Kundentyp | `paare()` Produkte, `marktpreise()`, Zinkpreis; Preisindex, Preis-/Mengeneffekt |
| 3.118 | Konditionen | Region, Kundentyp, Verkäufer | `paare()` Produkte je Kunde: Listenumsatz, Rabatte, Umsatz, Skonti, Boni (Ist, Plan, Vorjahr) |
| 3.119 | Verkäuferanalyse | Kennzahl (Umsatz/DB I), Region, Kundengruppe | `paare()` je Kunde × Monat 2027 (Verkäufer = Betreuer), inkl. Projekte |
| 3.120 | Liefertreue Versand | Region, Kundengruppe, Produktgruppe | Kundenaufträge des Basismodells; Liefertreue = Lieferung ≤ bestätigter Termin |
| 3.121 | Lieferqualität | Region, Kundengruppe, Kundentyp | `reklamationen()`, Liefermenge/Umsatz aus `paare()` |
| 3.122 | Forderungsanalyse | Region, Kundengruppe, Kundentyp | `offene_posten()`, `forderungen_kunde()`, `zahlungen()` |
