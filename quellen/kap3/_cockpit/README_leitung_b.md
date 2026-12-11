# Bereichsmodul Leitung operativ – Paket leitung_b (Abb. 3.89–3.96)

Dateien: `bereich_leitung_b.py` (Rechenwerke), `bereich_leitung_b_helfer.js` (gemeinsame Bausteine der acht Seiten),
`bereich_leitung_b_einsetzen.py` (kopiert `rahmen.js` und den Helfer **nur** in die acht Ordner dieses Pakets).
Das Modul lädt kein eigenes Zufallsmaterial, überschreibt nichts und leitet alles aus dem Basismodell ab.

| Funktion | Inhalt | Seiten |
|---|---|---|
| `guv(M, G)` | GuV (Gesamtkostenverfahren) je Zeitraum `monat` (Juni), `kum` (Jan–Jun), `jahr` (Hochrechnung) × `ist`/`plan`/`vj`, Mio. €, Aufwand negativ; Monatsreihen 2027 | 3.95 |
| `bilanz(M, G)` | Bilanz zu den Stichtagen 2027 (`q1`–`q4`, ab `q3` Forecast) × `ist`/`plan`/`vj` und Jahresenden 2024–2026, Mio. € | 3.94 |
| `kapitalfluss(M, G)` | Kapitalflussrechnung (indirekt, DRS 21) je Zeitraum und je Monat 2027, freie Kreditlinie, Liquiditätsreserve | 3.91 |
| `kostenstellen(M, G)` | Primärkosten der Vertriebskostenstellen 4100–4300 je Kostenart × Monat, FTE, Auftragseingänge (Anzahl), variable HK des Absatzes, Plan-Zuschlagssatz | 3.89 |
| `finanzkennzahlen(M, G)` | Kennzahlen aus `kennzahlen()` 2024–2027 für Jan–Jun und Gesamtjahr, Bestände zum Stichtag | 3.90, 3.92 |
| `c2c(M, G)` | Cash-to-Cash-Cycle mit Herleitung (Ø Bestand, Bezugsgröße, Kalendertage), geprüft gegen `kennzahlen()` | 3.93 |
| `einzelkennzahlen(M, G)` | Monatsreihen 2024–2027 der DB-Rechnung je Business Unit (Gesamtleistung … DB III, Betriebsergebnis) | 3.96 |
| `abstimmen(werte, relationen, nk, fest, abgeleitet)` | abgestimmtes Runden (siehe unten) | alle Rechenwerke |

## Abgestimmtes Runden

Alle Rechenwerke werden in Mio. € (Kostenstellen: T€) mit einer Nachkommastelle gezeigt, und jede Summe im Bild folgt
aus ihren Zeilen. Summenzeilen behalten ihren kaufmännisch gerundeten Wert (sie erscheinen auch auf anderen Seiten);
die Rundungsdifferenz (höchstens eine Einheit der letzten Stelle) trägt die Einzelposition mit dem größten
Rundungsrest. Fest (nie angepasst): Umsatz, Abschreibungen, Personalaufwand, sonstige Steuern (GuV); liquide Mittel,
Vorräte, Forderungen und Verbindlichkeiten LuL, Eigenkapital, gezeichnetes Kapital, Kapitalrücklage, Bilanzgewinn
(Bilanz); Anfangsbestand, Jahresüberschuss, Abschreibungen, Cashflow aus laufender Geschäftstätigkeit (Kapitalfluss).
Abgeleitet (Summe aus gerundeten Teilen): Ergebnis nach Steuern, Über-/Unterdeckung. Die Abstimmungen GuV ↔
Kapitalfluss ↔ Bilanz (Jahresüberschuss, Abschreibungen, liquide Mittel) prüft `python3 bereich_leitung_b.py`.

## Definitionen (ergänzend zu README.md, Abschnitt 7)

- **Gesamtleistung** in der GuV-Seite wie im Start-Cockpit (Umsatz vor Skonti/Boni + Bestandsveränderung + aktivierte
  Eigenleistungen); Erlösschmälerungen als eigene Zeile, damit Rohergebnis und Betriebsergebnis der GuV entsprechen.
- **Betriebliches Umlaufvermögen** = Vorräte + Forderungen LuL; **Net Working Capital** = Vorräte + Forderungen LuL −
  Verbindlichkeiten LuL − erhaltene Anzahlungen (`nwc_operativ`).
- **Verrechnete Vertriebsgemeinkosten** = Plan-Zuschlagssatz 2027 (Plankosten / variable Plan-HK des Absatzes des Jahres)
  × variable HK des Absatzes des Zeitraums; Vorjahr mit dem Plan-Zuschlagssatz 2026. Über-/Unterdeckung = verrechnet −
  Ist; Deckungsgrad = verrechnet / Ist. Vertriebskosten sind im Modell fix, Soll = Plan.
- **Liquiditätsreserve** = liquide Mittel + freie Kreditlinie (12 Mio. € − Kontokorrent).
- Wirkung auf den Finanzseiten: Anstieg von Vorräten, Forderungen, Umschlagszeiten, Debitorenziel, C2C,
  Bankverbindlichkeiten ungünstig; liquide Mittel, Eigenkapital, Kreditorenziel (verkürzt den C2C) günstig;
  übrige Bilanzpositionen ohne Wertung.

## Nicht im Modell (in den Statusdateien genannt)

Sekundärkosten/ILV für den Vertrieb, kalkulatorische Abschreibungen der Vertriebskostenstellen, Wertpapiere und
passive Rechnungsabgrenzung, Plan-Bilanz vor 2027, Plan für die Anzahl der Aufträge.
