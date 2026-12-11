# Bereichsmodul Einkauf (Paket einkauf_a)

`bereich_einkauf_a.py` ergänzt das Basismodell (`cockpit_modell.py`, unverändert) um Einkaufsdaten für die
Einkaufsseiten 3.138–3.149. Es lädt das Basismodell per `runpy`, leitet ab und überschreibt nichts; Zufall nur über
`random.Random(f"{SEED}/einkauf_a/<teil>")`. `python3 bereich_einkauf_a.py` gibt Kennzahlen, Abstimmungen und die
XYZ-Klassen aus (≈ 1,5 s).

```python
G  = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M  = G["modell"]()
X  = EA["einkauf_a"](M)
k  = EA["kennzahlen_einkauf"](M, X, "ist", range(36, 42))           # Jan–Jun 2027
zz = EA["zeilen"](M, X, "hr", range(36, 48))                         # Ist Jan–Jun + Forecast Jul–Dez 2027
```

## 1 Inhalt von `einkauf_a(M)`

| Schlüssel | Inhalt |
|---|---|
| `zeilen_fc`, `spalten_fc` | **Forecast EK-Volumen Juli–Dezember 2027** je Lieferant × Einkaufsartikel × Monat: `["fc", m, lieferant, einkaufsartikel, menge, verhandlungsbasis, ek_netto, skonto, bonus, ek_nn]`. Menge = Zugang (Forecast) des Basismodells × Bezugsanteil (`M["einkauf"]["bezug"]`); EK-NN = Menge × `preis_ek_nn` (Forecast); EK-Netto = EK-NN / (1 − Skonto − Bonus des Lieferanten); Verhandlungsbasis mit dem Saving-Ziel 2027 wie im Ist. Dieselbe Rechnung reproduziert die Ist-Zeilen des Basismodells exakt. |
| `lager`, `werkanteil` | **Lager je Einkaufsartikel** (Index in `stamm["lager"]`: 0 = RHB-Lager Werk Nord, 1 = RHB-Lager Werk Süd, `None` = kein Lager/Direktbezug für Fremdleistungen und Handelswaren sowie Polyamid-Granulat ohne Bedarf). Zuordnung zum Werk mit dem größeren Bedarfsanteil Jan–Jun 2027 (Bruttomenge × Listenpreis × Materialkostenanteil × Materialmix der Produktgruppe, Werk des Fertigartikels); `werkanteil` = [Nord, Süd]. Ergebnis: 15 Artikel Nord, 8 Süd, 6 ohne Lager. |
| `entnahmen` | **Monatsverbrauch als Lagerentnahmen** je Einkaufsartikel, Januar 2024 – Juni 2027 (Menge in der Einheit des Artikels). Der Verbrauch des Basismodells ist der geglättete Bedarf laut Stückliste (Variationskoeffizient aller Artikel 6–17 %, eine XYZ-Analyse ergäbe nur X). Die Entnahmen folgen dem XYZ-Verhalten der Stammdaten (`xyz_vorgabe`): X gleichmäßig (σ 5 %), Y in Losen (σ 34 %), Z sporadisch (Monate ohne Entnahme). **Je Kalenderhalbjahr ist die Summe gleich dem Verbrauch des Basismodells** (Abweichung < 0,05 Mengeneinheiten), damit Halbjahres- und Jahreswerte, Materialaufwand und Bestände übereinstimmen. |
| `xyz` | je Einkaufsartikel `{mittel, std, vk, klasse}` der Entnahmen Juli 2026 – Juni 2027 (`XYZ_FENSTER`), Standardabweichung der Grundgesamtheit, Klassen nach `XYZ_GRENZEN`: X ≤ 25 %, Y ≤ 50 %, Z > 50 %. Ergebnis: 10 X, 10 Y, 8 Z (2 Artikel mit Vorgabe Y fallen unter X). `None` für Artikel ohne Bedarf. |
| `kosten_einkauf`, `fte_einkauf`, `kostenstelle_einkauf` | Kosten (T€, variabel + fix) und FTE der Kostenstelle 2100 Einkauf je Monat; `ist` enthält ab Juli 2027 den Forecast (`fc`-Kostenzeilen), `plan` 2024–2027. |
| `region_laender`, `region_kachel` | Bundesländer je deutscher Region (0 Nord: SH, HH, HB, NI, MV · 1 West: NW · 2 Mitte: HE, RP, SL, TH · 3 Ost: BE, BB, SN, ST · 4 Süd: BY, BW; 5 Österreich, 6 Schweiz) und Lage der Regionen in einer Kachelkarte (Zeile, Spalte). Für Geo-Seiten von Einkauf und Vertrieb gleichermaßen nutzbar. |
| `abc_grenzen`, `xyz_grenzen`, `xyz_fenster` | Klassengrenzen: ABC nach kumuliertem EK-Volumen A ≤ 80 %, B ≤ 95 %, C Rest (`ABC_GRENZEN`); XYZ wie oben. |

## 2 Funktionen

- `zeilen(M, X, sz, monate)` – Einkaufszeilen für `ist`, `plan`, `fc`, `hr` (Ist bis Juni 2027, danach Forecast) oder
  `vj` (Ist der Monate − 12).
- `kennzahlen_einkauf(M, X, sz, monate, wg=None, einkaeufer=None, lieferant=None, artikel=None)` – Kennzahlen mit
  optionalem Filter. Ohne Filter zusätzlich die Größen der Kostenstelle Einkauf.
- `anz_bestellungen(ek_netto)` – Bestellungen je Zeile nach der Regel des Basismodells (1 unter 40 T€, 2 unter 150 T€,
  sonst 4); damit werden Plan- und Forecast-Bestellungen gezählt.
- `abc_klassen(werte, grenzen)` – Klasse, Rang, Anteil und kumulierter Anteil je Objekt.

## 3 Kennzahlen (Definitionen)

| Kennzahl | Formel | Wirkung | Jan–Jun 2027 Ist · Plan/Ziel · VJ |
|---|---|---|---|
| EK-Volumen | Σ EK-Netto (nach Saving, vor Skonto und Bonus) = `kennzahlen()["ek_volumen"]` | Kosten: Anstieg ungünstig (−1) | 71,5 · 69,8 · 58,9 Mio. € |
| Saving, Saving-Quote | Verhandlungsbasis − EK-Netto; Saving / Verhandlungsbasis | +1 | 3,1 % · 3,0 % · 3,3 % |
| Bestellungen | Ist: Spalte `bestellungen` der Einkaufszeilen; Plan/Forecast: `anz_bestellungen` | 0 | 894 · 900 · 868 |
| Ø Bestellwert | EK-Volumen / Bestellungen | 0 | 79,9 T€ |
| EK-Volumen je FTE | EK-Volumen / Ø FTE Kostenstelle 2100 | +1 | 6,97 · 6,78 · 5,74 Mio. € |
| Kosten je Bestellvorgang | Kosten Kostenstelle 2100 / Bestellungen | −1 | 497 · 486 · 495 € |
| Liefertreue Lieferanten | pünktliche / alle Lieferungen (wie `kennzahlen()`) | +1 | 73,5 % · Ziel 90 % · 82,6 % |
| Lieferzeit Lieferanten | Σ Lieferzeit-Tage / Lieferungen | −1 | 20,1 · Ziel 18,0 · 18,5 Tage |
| Variationskoeffizient | σ / Mittelwert der Monatsentnahmen (12 Monate) | – | Klassen X/Y/Z |

Hinweise: Die Originale nannten 209 T€ EK-Volumen je Mitarbeiter und 8,42 € Kosten je Bestellvorgang – beides passt
nicht zu einem EK-Volumen von 71 Mio. € im Halbjahr und 10 FTE im Einkauf. Lieferzeit 20,1 Tage (README des
Basismodells nennt 20,2 Tage aus dem Original; berechnet ergibt sich 20,15 Tage).

## 4 Ergänzungen für einkauf_b (3.144–3.149, im selben Modul)

- `KALK_ZINS` = 8 % p. a. (kalkulatorischer Zinssatz für Kapitalbindungskosten), `ZIELE_EINKAUF` = Reklamationsquote
  Lieferanten 10 %, Rücklaufquote 2 % (Annahmen; das Basismodell hat dafür keine Ziele).
- `kennzahlen_einkauf` liefert im Ist/Vorjahr zusätzlich `lieferungen`, `reklamationen`, `reklamationsquote`
  (reklamierte / alle Lieferungen), `gutschrift` (= Wert der Rücklieferungen zu EK-Netto) und `ruecklaufquote`
  (Gutschrift / EK-Volumen). Jan–Jun 2027: 17,9 % und 3,3 % (Vorjahr 15,6 % und 2,5 %).
- `lager_kennzahlen(M, X, sz, monate, lager=None, wg=None, artikel=None)` – RHB-Bestand der Artikel mit Lager:
  Bestand Ende/Anfang/Ø (T€, = Bilanz RHB im Ist), Verbrauchs- und Zugangswert, Umschlag (annualisiert), Lagerdauer
  (365 / Umschlag), Reichweite (Bestand / Verbrauchswert des letzten Monats × Kalendertage), Kapitalbindungskosten.
  Jan–Jun 2027: Ende 7.815 T€, Ø 9.143 T€, Umschlag 9,4, Lagerdauer 38,7 Tage, Reichweite 33,3 Tage, 366 T€ (Plan 349).
- Gutschriftenquote (Seite 3.149) = Gutschriften / Bestellwert der reklamierten Lieferungen (einkauf.bestellungen) =
  18,9 %; Preis-/Mengeneffekt (3.144) je Artikel: Mengeneffekt = Δ Menge × Vergleichspreis, Preiseffekt = Δ Preis ×
  Ist-Menge (Summe = Δ EK-Volumen).

## 5 Seiten der Pakete einkauf_a und einkauf_b

| Abb. | Seite | Datenschnitte | Inhalt |
|---|---|---|---|
| 3.138 | Start-Cockpit | Warengruppe | Bullet-Charts (EK-Volumen je FTE, Saving-Quote, Kosten je Bestellung, Liefertreue, Lieferzeit), EK-Volumen kumuliert mit Forecast, Navigation |
| 3.139 | Einkaufsanalyse | Einkäufer, Lager, Lieferantenland, Monat | EK-Volumen je Monat und kumuliert; Warengruppe › Einkaufsartikel (Monat und kumuliert) |
| 3.140 | ABC-Analyse | Kennzahl, Renner/Penner, Zeitraum, XYZ-Klasse, Lager | Ranglisten Einkaufsartikel, Lieferanten, Warengruppen, Einkäufer |
| 3.141 | XYZ-Analyse | Warengruppe, Lager | je Klasse Monatsverbrauch eines Artikels und Artikelliste mit Variationskoeffizient |
| 3.142 | Geo- und Strukturanalysen | Kennzahl (Kreuzfilter) | Kachelkarte der Regionen wie 3.112, Warengruppen, Lieferantenklassen A/B/C |
| 3.143 | Einkäuferanalyse | Warengruppe, Lieferantenland, Monat | EK-Volumen je Monat und kumuliert; Einkäufergruppe › Einkäufer mit Bestellungen und Saving |
| 3.144 | Einkaufspreisanalyse | Einkäufer, Lieferantenland, Vergleich, Artikel | Ø EK-Netto-Preis je Monat (Zink mit Börsenpreis), Brücke Menge/Preis, Warengruppe › Artikel |
| 3.145 | Konditionenanalyse | Einkäufer, Lieferantenland, Zeitraum | Wasserfall Saving/Skonto/Bonus, Quoten als Bullet-Charts, Warengruppe › Lieferant |
| 3.146 | Lieferantenanalyse | Warengruppe, Einkäufer, Lieferantenland, Monat | EK-Volumen kumuliert, Portfolio Liefertreue/Reklamationsquote, Lieferanten mit Drill-down |
| 3.147 | Lageranalyse | Lager, Warengruppe, Stichtag | RHB-Bestand und Reichweite je Monat, Lagerkennzahlen, Warengruppe › Artikel |
| 3.148 | Liefertreue | Warengruppe, Einkäufer, Lieferant, Monat | Bullet-Charts, Liefertreue je Monat, Bestellungen (Einzelsätze) |
| 3.149 | Lieferqualität | Warengruppe, Einkäufer, Lieferantenland | Reklamations-, Rücklauf-, Gutschriftenquote je Monat, Lieferanten |

Gemeinsame Festlegungen für die Einkaufsseiten: EK-Volumen als Kostenblock (ΔPL/ΔVJ: Anstieg rot); Einheiten T€ in
Tabellen, Mio. € in Diagrammen; Zeitraum Januar–Juni 2027, Forecast Juli–Dezember aus `zeilen_fc`; Lager über
`lager` je Einkaufsartikel; Lieferantenklassen über `abc_klassen` (EK-Volumen Januar–Juni 2027).
Wünsche an das Basismodell: Verbrauchsschwankung nach `xyz_vorgabe` im Modell selbst; Polyamid-Granulat (E06) hat
keinen Bedarf (in keinem Materialmix); Namensdopplung „Frau Dorn“ (Einkäuferin und Leiterin Kostenstelle 1200);
Plan-Bestand je Artikel (30.06.: 7,83 Mio. €) ≠ Plan-Bilanz RHB (7,45 Mio. €); keine offenen Bestellungen zum Stichtag.
