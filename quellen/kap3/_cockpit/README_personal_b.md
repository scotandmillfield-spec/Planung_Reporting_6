# Bereichsmodul Personal (Paket personal_b)

`bereich_personal_b.py` ergänzt das Basismodell (`cockpit_modell.py`) und das Personalmodul `bereich_personal_a.py`
(nur gelesen: `seiten_basis`, `personal_a`) für die Abb. 3.173–3.177. Es überschreibt nichts; eigene Zufallszahlen
`random.Random(f"{SEED}/personal_b/<teil>")` nur für Qualifikationen. `python3 bereich_personal_b.py` gibt
Kontrollsummen aus (≈ 1,5 s).

```python
PB = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_b.py"))
P  = PB["personen"](M)              # Einzelsätze, Felder P["felder"]
Q  = PB["qualifikationen"](M)       # Katalog, Nachweise, Maßnahmen 2027
K  = PB["personalkostenarten"](M)   # Personalkosten je Kostenstelle × Art × Monat
PB["ALTERSKLASSEN"], PB["ZUGEHOERIGKEIT"], PB["RENTENALTER"], PB["GRUPPEN"], PB["QUALIFIKATIONEN"]
```

## 1 Einzelsätze (`personen`)

Alle Mitarbeitenden des Basismodells, die an einem Stichtag 30.06.2024 … 30.06.2027 im Bestand sind (1.510):
kst, weiblich, geburtsjahr, eintritt, austritt (Tage seit 01.01.2024), gruppe (gewerblich, angestellt,
Auszubildende), fte, beruf, taetigkeit, qualifikation, schicht. 30.06.2027: 1.192 Köpfe = 1.154,4 FTE (wie
Abb. 3.159/3.160).

- **Alter** = Stichtagsjahr − Geburtsjahr; Klassen unter 25, 25–29, 30–39, 40–49, 50–54, 55–59, 60–64, 65 und älter.
  30.06.2027: Ø 41,8 Jahre, Anteil 60+ 3,7 %, Frauenanteil 32,6 %.
- **Betriebszugehörigkeit** = (Stichtag − Eintritt) / 365,25 Jahre; Klassen unter 1, 1–2, 3–4, 5–9, 10–14, 15–19,
  20–29, 30 und mehr (lückenlos). 30.06.2027: Ø 9,2 Jahre.
- **Fortschreibung 2028–2032** (Abb. 3.174, 3.175): Bestand 30.06.2027 ohne Zu- und Abgänge, Austritt nur mit
  Erreichen der Regelaltersgrenze 67 (Jahr − Geburtsjahr ≥ 67); Alter und Zugehörigkeit + 1 Jahr je Jahr.
  1.192 Köpfe 2027 → 1.167 Köpfe 2032.

## 2 Pflichtqualifikationen und Maßnahmen (`qualifikationen`, Abb. 3.173)

Katalog (14) in drei Qualifikationsgruppen: Geräte und Anlagen (Gabelstapler-Fahrausweis, Kranführerschein,
Anlageneinweisung 2 J., Berufskraftfahrer-Weiterbildung 5 J.), Arbeitssicherheit (Sicherheitsunterweisung 1 J.,
Brandschutzhelfer 3 J., Ersthelfer 2 J., Gefahrstoffunterweisung 1 J., Elektrofachkraft-Unterweisung 1 J.),
Weiterbildung ohne Pflicht (Seminar, Lehrgang, Inhouse-Schulung, Einzeltraining, Zertifikatskurs). Pflicht nach
Tätigkeit, Kostenstelle, Beruf und Gruppe (z. B. Sicherheitsunterweisung für alle Gewerblichen, Gefahrstoffe in 3100/3300;
Ersthelfer 8 %, Brandschutzhelfer 6 % der Belegschaft).

- **Nachweise** je aktiver Person und Pflichtqualifikation: gültig von/bis (unbefristet: bis = None); Neueintritte
  ohne Nachweis = „fehlt“. **Fehlend/abgelaufen** am Stichtag: von fehlt oder bis < 30.06.2027.
  Ergebnis: 2.539 Nachweise, 104 fehlend/abgelaufen, Erfüllung 95,9 %.
- **Maßnahmen 2027**: Erneuerung je in 2027 ablaufendem Nachweis (Plan kurz vor Ablauf) und Weiterbildung (vor allem
  Angestellte). Status zum Stichtag: überfällig (Planende vor dem Stichtag ohne Durchführung), geplant, durchgeführt,
  bestanden/durchgefallen (Prüfung). Geschichte: hohe Auslastung – Unterweisungen in Druckguss (3100) und Montage
  (3400, 3500) werden verschoben. 2.241 Maßnahmen, 98 überfällig, Kosten 353 Tsd. € (nicht Teil der Personalkosten).

## 3 Personalkostenarten (`personalkostenarten`, Abb. 3.177)

Zerlegung der Personalkosten des Basismodells (Löhne + Gehälter + Sozialkosten, ohne Leiharbeit; Jan–Jun 2027 34,9 Mio. €
wie Abb. 3.159) je Kostenstelle und Monat, Summe = Basismodell (Abweichung < 0,01 T€):

| Gruppe | Art | Regel |
|---|---|---|
| Löhne | Grundlohn, Schicht-, Nachtzuschläge | Anwesenheitslohn = (Lohn − Lohn-Mehrarbeit) × Anwesenheitsstunden / Sollstunden; Zuschlagsanteil aus der Schichtverteilung der Gewerblichen am 30.06.2027 (Spät +10 %, Nacht +25 %) |
| Löhne | Lohn Mehrarbeit | kosten_mehrarbeit × Löhne / (Löhne + Gehälter) |
| Löhne | Lohn Urlaub, Lohn Krankheit, Lohn übrige Fehlzeiten | (Lohn − Mehrarbeit) × Urlaubs-, Krankheits-, sonstige Stunden / Sollstunden |
| Gehälter | Gehalt Anwesenheit, Gehalt Mehrarbeit, Gehalt Fehlzeiten | wie Löhne |
| Sozialabgaben | Gesetzliche Sozialabgaben, Freiwillige Sozialleistungen | 92 % / 8 % der Sozialkosten (Annahme) |

Soll = Plan-Personalkosten des Basismodells, zerlegt mit den Planstunden. Jan–Jun 2027: Lohn Mehrarbeit +749 Tsd. €
zum Soll, Grundlohn −1.081 Tsd. €.

## 4 Seiten des Pakets personal_b

| Abb. | Seite | Datenschnitte | Daten |
|---|---|---|---|
| 3.173 | Qualifikationsanalyse | Bereich, Kostenstelle, Qualifikationsgruppe, Mitarbeitergruppe | `qualifikationen`, aktive Personen |
| 3.174 | Altersstrukturanalyse | Bereich, Kostenstelle, Mitarbeitergruppe, Qualifikation, Köpfe/FTE | `personen` |
| 3.175 | Betriebszugehörigkeit | wie 3.174 | `personen` |
| 3.176 | Berufs- und Tätigkeitsanalyse | wie 3.174 | `personen`, Forecast/Stellenplan/Plan-Neubestand 2028 aus personal_a |
| 3.177 | Personalkostenanalyse | Bereich, Kostenstelle, Monat, Zeitraum | `personalkostenarten`, Leiharbeit und FTE des Basismodells |

Die Seiten-JS enthalten Rahmen (`rahmen.js`) und Personal-Bausteine (`personal_bausteine.js`) als Kopie; 3.174 und
3.175 teilen denselben Seitenkern (Unterschiede im Objekt `CFG` am Anfang des Seitencodes).
