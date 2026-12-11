# Bereichsmodul Leitung operativ (Paket leitung_a)

`bereich_leitung_a.py` ergänzt das Basismodell (`cockpit_modell.py`) um Ableitungen für die Abb. 3.81–3.83 und
3.85–3.88. Es erfindet keine Bewegungsdaten, nutzt keine Zufallszahlen und überschreibt nichts; das Modell übergibt
der Aufrufer. `python3 bereich_leitung_a.py` lädt das Basismodell und gibt die Abstimmungen aus (≈ 2 s).

```python
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py")); M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_a.py"))
B["DB_SCHEMA"], B["db_jahr"](M)     # DB-Rechnung je BU × Zeile × Monat: 'hr' 2027, 'plan' 2027, 'vj' 2026
B["BWA_ZEILEN"], B["bwa"](M)        # BWA je Organisation (Werk Nord, Werk Süd) × Zeile × Monat
B["bnv_teile"](M, sz, m)            # (betr. Anlagevermögen, betr. Umlaufvermögen) zum Monatsende
B["auftragseingang"](M)             # Auftragseingang je (Kunde, Artikel) × Monat: 'ist', 'plan', 'fc'
```

## 1 Definitionen (zusätzlich zu README.md, Abschnitt 7)

| Größe | Definition | Jan–Jun 2027 Ist / Plan / VJ |
|---|---|---|
| Fixkosten | DB I − Betriebsergebnis = Material-, Fertigungs-, Verwaltungs-, Vertriebsgemeinkosten + zentrale Kosten − sonstige Erträge (wie Abb. 3.80) | 16,1 / 15,5 / 15,4 Mio. € |
| Betr. Anlagevermögen | Ø immaterielle VG + Sachanlagen (Monatsenden) | 40,4 / 40,3 / 40,8 Mio. € |
| Betr. Umlaufvermögen | Ø Vorräte + Forderungen LuL (Monatsenden); Summe mit AV = `bnv()` | 52,1 / 46,0 / 40,0 Mio. € |
| Steuern (Rentabilität) | Ertragsteuern + sonstige Steuern der GuV | 1,4 / 3,3 / 2,6 Mio. € |
| EBIT | = Betriebsergebnis (`kennzahlen()['ebit']`); ein betriebsfremdes Ergebnis führt das Modell nicht | 4,9 / 11,0 / 8,7 Mio. € |
| Plan-Auftragseingang | Annahme Book-to-Bill 1,0: Plan-Umsatz der Produkte im selben Monat; Forecast Juli–Dezember = Forecast-Umsatz; Objektprojekte ohne Auftragseingang | Ist 116,6 Mio. € (= `kennzahlen()`) |

Mehrjahresreihen (Abb. 3.82, 3.83) über `kennzahlen()`: Zeitraum „Januar–Juni“ (Ist, Quoten annualisiert, ROI 2027 =
10,5 % wie im Start-Cockpit) oder „Gesamtjahr“ (2024–2026 Ist, 2027 Hochrechnung `hr`, ROI 9,0 %); Plan für
bilanzbezogene Kennzahlen nur 2027.

## 2 DB-Schema (`DB_SCHEMA`, Abb. 3.85, 3.86)

Zeilen wie die DB-Rechnung des Basismodells: Gesamtleistung − Skonti − Boni − Ausgangsfrachten = Nettoleistung −
Material − Fremdleistungen = Rohertrag − variable Fertigungskosten = DB I − MGK − FGK = DB II − VwGK − VtGK =
DB III (Ergebnis Business Unit) − zentrale Kosten + sonstige Erträge = Betriebsergebnis; je Zeile Art (Summe/Position),
Vorzeichen und Wirkungsrichtung. „ohne BU“ (Index 6) trägt aktivierte Eigenleistungen, zentrale Kosten, sonstige Erträge.

## 3 BWA (`bwa()`, Abb. 3.88)

Gesamtleistung wie in der DB-Rechnung (132,0 Mio. €, vor Skonti und Boni), dann Erlösschmälerungen (Skonti + Boni),
sonstige Erträge, Material und Fremdleistungen, Energie/Hilfsstoffe/Werkzeuge (EN, BS, WZ) = Rohergebnis (= GuV);
danach Personalaufwand (LO, GH, SZ), Leiharbeit, Abschreibungen, Miete und Leasing, Fremdinstandhaltung, EDV-Kosten,
Werbung und Messen, Reisekosten, Beratung, Versicherungen, Kfz-Kosten, Ausgangsfrachten, Sonstige Kosten =
Betriebsergebnis (= GuV). Organisation: Leistungen, Erlösschmälerungen, Material, Fremdleistung, Frachten über das
Werk der Business Unit (AT → Werk Süd; LT, SV-E, Objektprojekte, Zentrale → Werk Nord), Kostenarten über das Werk der
Kostenstelle. Jan–Jun 2027: Werk Nord Gesamtleistung 80,8 / Betriebsergebnis −6,1 Mio. €, Werk Süd 51,2 / +11,0.
Abstimmung `kontrollen()`: Σ Werke = GuV, Abweichung 0.

## 4 Seiten des Pakets leitung_a

| Abb. | Seite | Datenschnitte | Daten |
|---|---|---|---|
| 3.81 | Kacheloptik | Business Unit, Monat (Klick) | wie 3.80 + ROI, Produktivität, operativer Cashflow kumuliert je Monat |
| 3.82 | Rentabilitäts-Kennzahlen | Zeitraum | `kennzahlen()`, GuV |
| 3.83 | ROI-Analyse | Zeitraum, Jahr (Klick) | `kennzahlen()`, `bnv_teile()` |
| 3.85 | Erfolgsanalyse | Business Unit, Monat, Zeitraum | `db_jahr()` |
| 3.86 | Business-Unit-Analyse | Werteart, Monat, Zeitraum | `db_jahr()` |
| 3.87 | Umsatz-, DB-, Auftragsanalyse | Kennzahl, Region, Kundengruppe, Kundentyp, Verkäufer, Monat | `bereich_vertrieb_a` (`hierarchie`, `paare`, `db1`) + `auftragseingang()` |
| 3.88 | Betriebswirtschaftliche Analyse | Organisation, Monat, Zeitraum | `bwa()` |

Die Seiten-JS enthalten nach dem Rahmen einen gemeinsamen Helferblock zwischen `/* HELFER-LEITUNG-A-ANFANG */` und
`/* HELFER-LEITUNG-A-ENDE */` (Monatssäulen, Rechenschema-Tabelle, Mini-Säulen, Sparkline, kompaktes Bullet) –
in allen sieben Seiten identisch; Änderungen dort in allen sieben Dateien nachziehen.
