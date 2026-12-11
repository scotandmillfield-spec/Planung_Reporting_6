# Bereichsmodul „Leitung strategisch“, Teil A (`bereich_strategie_a.py`)

Strategische Bewertungen, Szenarien und Ziele für die Abb. 3.97–3.102 (Start-Cockpit, Strategische Planung,
Umweltanalyse, Marktanalyse, Unternehmensanalyse) und – über `strategie_b()` – für Teil B (3.103–3.107: SWOT, BCG,
McKinsey, Lebenszyklus, Kommentare). Das Modul lädt `cockpit_modell.py`, leitet ab und überschreibt nichts.

```python
SG = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
SA = SG["strategie_a"]()          # dict, deterministisch, gecacht (≈ 2 s inkl. Basismodell)
SB = SG["strategie_b"]()          # Teil B, baut auf SA auf
G, M = SG["_G"], SG["_G"]["modell"]()     # Basismodell, falls zusätzlich gebraucht (z. B. rahmen_daten)
```

`python3 bereich_strategie_a.py` gibt Summen und Abstimmungen aus.

## 1 Zeitbezug und Skala

- Ist = Stand 30.06.2027 (Bewertung 2027), Vorjahr = Bewertung 2026, Zielhorizont **2030**.
- Szenarien 2030 (`SZENARIEN`): `pess` pessimistisch, `real` realistisch, `opt` optimistisch (im Original „worst,
  middle, best“).
- Bewertungsskala 1–10 (`SA["skala"]`): 1 = kritisch / unattraktiv / sehr schlecht, 10 = günstig / attraktiv / sehr gut.
  Punktwert = Gewicht × Bewertung; Gewichte je Analyse summieren sich zu 1, der Gesamtwert liegt zwischen 1 und 10.
  Stärke bzw. Chance ab Bewertung 7, Schwäche bzw. Risiko bis 4 (`staerke_ab`, `schwaeche_bis`).
- Bewertungen je Business Unit: ganzzahlig (Einschätzung) oder aus Modellgrößen abgeleitet (eine Nachkommastelle,
  `quelle: "modell"`). **Unternehmen = umsatzgewichteter Durchschnitt** der sechs Business Units (Gewichte
  `SA["bu"][b]["gewicht_2027"]` aus dem Umsatz 2027 laut `M["strategie"]["markt"]`, Vorjahr mit `gewicht_2026`).

## 2 Inhalt von `SA`

| Schlüssel | Inhalt |
|---|---|
| `bu` | 6 Business Units (= strategische Geschäftseinheiten): id, name, gb, umsatz_2026, umsatz_2027 (T€), Gewichte |
| `pest` | Umweltanalyse: `bereiche` (P, W, S, T mit Gewicht), `faktoren` (24: key, bereich, name, lage, ot = „O“ Chance / „T“ Risiko / None, gewicht, ist, vj, szenarien {pess, real, opt}), `summe` (ist 5,87 · vj 6,02 · pess 4,87 · real 5,80 · opt 6,80). Gilt für das Unternehmen, nicht je Business Unit. |
| `markt` | Marktanalyse: `gruppen` (Marktpotenzial, Marktstruktur, Produktpotenzial), `untergruppen` (Wettbewerber, Lieferanten, Abnehmer), `kriterien` (13: key, gruppe, untergruppe, name, gewicht, quelle, und je Business Unit als Liste [6]: lage, ot, ist, vj, szenarien{…}; dazu `unternehmen` {ist, vj, pess, real, opt}), `summe.bu[b]` und `summe.unternehmen` = **Marktattraktivität** (Unternehmen Ist 6,12, Vorjahr 6,27). |
| `unternehmen` | Unternehmensanalyse: `kriterien` (21: key, bereich, unterkriterium (True = Teil von „Absatz“), name, gewicht, quelle, lage[6], ist[6], vj[6], ziel[6] (2030), wettbewerber [A, B, C], sw[6] und sw_unternehmen = „S“/„W“/None, `unternehmen` {ist, vj, ziel}), `summe.bu[b]`, `summe.unternehmen` = **Wettbewerbsstärke** (Ist 6,56, Vorjahr 6,95, Ziel 2030 7,92), `summe.wettbewerber` (A 6,56 · B 6,76 · C 5,76), `summe.wettbewerber_mittel` 6,36. Wettbewerber sind für alle Business Units gleich bewertet. |
| `portfolio` | je Business Unit für BCG und McKinsey: umsatz_2026/2027, umsatz_ziel_2030, wachstum_ziel, marktwachstum_2026/2027, marktanteil_2027, relativer_marktanteil_2026/2027, marktanteil_ziel_2030 (= Zielumsatz / Marktvolumen 2030), relativer_marktanteil_ziel_2030, marktvolumen_2030, `marktattraktivitaet` {ist, vj, 2030 (realistisch), 2030_pess, 2030_opt}, `wettbewerbsstaerke` {ist, vj, 2030 (Ziel)}, umsatzrendite_ist/plan (DB III / Umsatz, Jan–Jun 2027). ROI gibt es im Basismodell nur für das Unternehmen. |
| `nachhaltige_ziele` | 3 Dimensionen (wirtschaftlich, ökologisch, sozial): status (2027), vision (2030), ist, ziel_2030 (Bewertung 1–10, Werte des Originals 7→8, 5→7, 2→5), zugehörige Kennzahlen |
| `kennzahlen` | Start-Cockpit: roi, wachstum (Umsatz Jan–Jun zum Vorjahr), energie (Energieintensität zum Vorjahr), co2 (CO₂ zum Vorjahr), sozial (T€ im Jahr), zufriedenheit – je {ist, plan, vj, art: „Plan“/„Ziel“}; alles aus dem Basismodell (`kennzahlen(...)`, `M["strategie"]["esg"]`, `ziele_2027`) |
| `zielpfad` | Zielwerte 2027–2030: umsatz_mio, umsatzwachstum, roi, energieintensitaet_mwh_je_mio, co2_t, soziales_engagement_te, mitarbeiterzufriedenheit, liefertreue |
| `planung` | Strategische Planung: `felder` (5 BCR-Felder wie in Abb. 3.2), `kriterien` (20: key, feld, text, sw, bewertung, quelle, beleg), `ziele` (17: key, feld, text, prio 1–3, kriterien [keys], projekte [Indizes]), `projekte` (19: name, gb, fb, verantwortung, plan_kosten, status, fertigstellung (0–1, None = Idee), kostenabweichung, verzug_wochen, risiko, ziel) |
| `swot_basis` | Ausgangsliste S, W, O, T mit text, kriterium, quelle, bewertung, gewicht – S/W aus Unternehmensanalyse (Unternehmenswert ≥ 7 bzw. ≤ 4) und Planung, O/T aus Umwelt- und Marktanalyse (Markierung `ot`) |

## 3 Abstimmung mit dem Basismodell

- **Marktgröße, Marktwachstum** (Marktanalyse): aus `M["strategie"]["markt"][bu][jahr]` (Marktvolumen logarithmisch um
  7 Punkte, Wachstum 6 + 0,55 je %-Punkt über 3,5 %). **Faktorpreise**: Material- und Fremdleistungsquote Ist gegenüber
  Plan je Business Unit (Zinkpreis +35 % trifft die Auszugssysteme).
- **Finanzen** (Unternehmensanalyse): Umsatzrendite DB III / Umsatz je Business Unit (5 + 0,18 je %-Punkt);
  **Lieferbereitschaft**: Liefertreue je Business Unit aus den Kundenaufträgen (85 % = 5 Punkte, je %-Punkt 0,4);
  **Marktanteil**: relativer Marktanteil (2 + 3 × Wert).
- **Kennzahlen**: ROI 10,5 % (Plan 25,5 %, Vorjahr 21,5 %), Umsatzwachstum 8,5 % (Plan 12,3 %, Vorjahr 3,9 %),
  Energieintensität +13,0 % (Ziel −5 %), CO₂ +18,6 % (Ziel −2 %), soziales Engagement 1,0 Mio. € (Ziel 1,2),
  Mitarbeiterzufriedenheit 72,3 % (Ziel 75 %) – dieselben Werte wie im Startmenü (Abb. 3.79).
- **Zielpfad**: Umsatz 2027 = Hochrechnung 252,5 Mio. €; Zielwachstum je Business Unit (`WACHSTUM_ZIEL_BU`: LT-H 10,5 %,
  LT-A 1 %) ergibt 289,0 Mio. € in 2030 (4,6 % p. a.; im Zieltext „5 % p. a.“). ROI 18 / 22 / 25 % für 2028–2030.
- **Projekte**: die 19 strategischen Projekte der Projektroadmap (Abb. 3.3–3.5, `../Projektroadmap_Uebersicht/projekte.json`,
  Stand 30.06.2027) – Status, Fertigstellung, Kostenabweichung, Verzug. Jedes Projekt ist genau einem Ziel zugeordnet
  (das Modul bricht ab, wenn die Zuordnung nicht aufgeht). Zwei Ziele haben kein Projekt.

## 4 Abweichungen vom Original (5. Auflage)

- PEST: „Arbeitsmarkt sehr gut“ (9) → „Fachkräfte knapp“ (4, Risiko); „Zinsentwicklung sehr niedrig“ → „steigend“;
  „Kapitalregulierung gering“ (Chance mit Bewertung 3) → „Kredite strenger“ (Risiko). Umweltattraktivität deshalb
  5,87 statt 6,12.
- Marktanalyse: Bewertungen und Punktwerte des Originals passten bei Produktpotenzial nicht zusammen (Punkte 3 und 5,
  Punktwert 0,35 = 7); hier 7. Faktorpreise 3 statt 5 und Verhandlungsstärke der Abnehmer 5 statt 6 (Zinkpreis, höhere
  Boni im Basismodell). Marktattraktivität 6,12 statt 6,34.
- Unternehmensanalyse: Gewichte des Originals ergaben 1,01 (hier Finanzen 0,07). „Gute Liefertreue“ (10) → aus dem
  Modell 85 % (5 Punkte); Finanzen aus der Umsatzrendite. Wettbewerbsstärke 6,56 statt 7,03, Wettbewerber A 6,56,
  B 6,76, C 5,76 (Original 6,59 / 6,87 / 5,78).
- Planung: „Umsatzwachstum stagniert“ → „unter Plan“; Projektnamen und Fertigstellungsgrade aus der Projektroadmap
  statt der abweichenden Werte des Originals; Firmenname des Zukaufs entfällt.

## 5 Hinweise für Teil B

- McKinsey-Matrix: `portfolio[b]["marktattraktivitaet"]` und `["wettbewerbsstaerke"]`, Kreisfläche `umsatz_2027`,
  Zielposition `"2030"`. BCG-Matrix: `marktwachstum_2027`, `relativer_marktanteil_2027`, Zielwerte `…_ziel_2030`.
- SWOT: `swot_basis` liefert die Kandidaten; Strategien (SO, WO, ST, WT) lassen sich über `planung.ziele` und
  `planung.projekte` belegen (Projektnamen wie in Abb. 3.3–3.5).
- Seiten von Teil A nutzen den Datenschnitt „Business Unit“ mit „Alle (Unternehmen)“ als Standard.

## 6 Teil B: `strategie_b()` (Abb. 3.103–3.107)

| Schlüssel | Inhalt |
|---|---|
| `swot` | `faktoren` (29: key, typ S/W/O/T, text, bewertung 1–10 der Quelle, quelle, beleg) aus Unternehmensanalyse, Planung, Umwelt- und Marktanalyse; `strategien` (21: key, typ SO/WO/ST/WT, text, faktoren, projekt, status, fertigstellung, verantwortung, ziel). Jedes der 19 Roadmap-Projekte gehört zu genau einer Strategie (Abbruch sonst); zwei Strategien ohne Projekt. |
| `portfolio` | wie `SA["portfolio"]`, zusätzlich marktwachstum_2030 (`MARKTWACHSTUM_2030`), umsatz_h1_ist/plan, anteil_staerkster_wettbewerber |
| `marktwachstum_mittel` | umsatzgewichtetes Ø Marktwachstum 2027 (3,1 %) und 2030 (2,9 %) – Trennlinie der BCG-Matrix |
| `plz` | `artikel` (60): id, name, bu, markteinfuehrung, alter, phase (Einführung, Wachstum, Reife, Sättigung, Rückgang), umsatz_2027, umsatz_jahre 2024–2027, db_2027, entwicklungskosten, ergebnis_kum_2027 (= Δ BEP), break_even_jahr, `jahre` (seit Markteinführung bis 2030: umsatz, db, menge, menge_kum, ergebnis_kum, stueckkosten, lernkurve, art ist/hr/plan) |
| `kommentare` | 4 Felder (fin, mkp, pro, org): Leitkennzahl (ist, plan, vj, richtung), Kommentartext aus Modellwerten, Maßnahmen (text, wer = Kostenstellenleitung, termin, status, ticket T-2027-031 …) |

Herleitung: Artikelumsatz, DB I (Umsatz − Skonti − Boni − Fracht − variable Kosten), Mengen und variable Stückkosten
2024–2027 aus dem Basismodell (2027 = Ist Januar–Juni + Forecast; Summe je Business Unit = Modellumsatz). Alter aus dem
Umsatzwachstum 2024–2027 (LT20 fest 5,5 Jahre), Entwicklungskosten 18–40 % des Umsatzes 2027 (Linear-/Steuerungsmodule
× 1,5), Jahre vor 2024 als Anlaufkurve, Stückkosten vor 2024 nach Erfahrungskurve (Lernrate 85 %), Plan 2028–2030 mit
Phasenwachstum (`PLAN_WACHSTUM`) und DB-Quote des Plans 2027. Kommentare: verlorener Kunde = größter Kunde mit Ende
2026/2027 (Kunde 159), Störungen = zwei Anlagen mit der höchsten Störzeit Januar–Juni 2027.
