# Bereichsmodul Personal (Paket personal_a)

`bereich_personal_a.py` ergänzt das Basismodell (`cockpit_modell.py`, unverändert) um Personaldaten für die
Personalseiten Abb. 3.159–3.177. Alles wird aus dem Basismodell abgeleitet und auf dessen Summen abgestimmt; bestehende
Werte werden nie überschrieben. Eigener Zufall: `random.Random(f"{SEED}/personal_a/<teil>")`.
`personal_bausteine.js` enthält gemeinsame JS-Bausteine der Personalseiten.

**Kompatibilität:** Andere Pakete importieren das Modul lesend. Funktionen und Feldnamen nur ergänzen, nicht umbenennen
oder in ihrer Bedeutung ändern.

## 1 Nutzung

```python
G  = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
M  = G["modell"]()
X  = PA["personal_a"](M)                                   # dict, deterministisch (≈ 0,7 s zusätzlich)
k  = PA["kennzahlen_personal"](M, X, "ist", range(36, 42))  # Kennzahlen Jan–Jun 2027, alle Kostenstellen
k  = PA["kennzahlen_personal"](M, X, "vj", range(36, 42), ks)   # ks = Liste von Kostenstellen-Indizes
daten = PA["seiten_basis"](M, STEM)                         # rahmen + kst + bereiche für personal_bausteine.js
```

`python3 bereich_personal_a.py` gibt Kontrollsummen und Abstimmungen aus (alle Zeilen „ok“).
`python3 bereich_personal_a.py --bausteine [--pruefen]` kopiert `personal_bausteine.js` in alle Personalseiten
(Block `/* PERSONAL-ANFANG */ … /* PERSONAL-ENDE */`, nur Ordner des Bereichs personal).

## 2 Funktionen

| Funktion | Ergebnis |
|---|---|
| `personal_a(M)` | dict X (Abschnitt 3), gecacht |
| `kennzahlen_personal(M, X, sz, monate, ks=None)` | fte, koepfe, stellenplan_fte, besetzungsquote, krankenquote, mehrarbeitsquote, abwesenheitsquote, fremdeinsatzquote, chargeable_ratio, produktivitaet (Fertigung in ks), personalkosten, leiharbeitskosten, sollstunden, iststunden, fremdstunden; für Ist/VJ zusätzlich austritte, eintritte, koepfe_zeitraum, austrittsquote, kuendigungen_an, fluktuationsquote, teilzeitquote. sz: ist, plan, vj. Formeln wie README.md Abschnitt 7. |
| `monatswerte(M, felder, monate, nk=1)` | Monatswerte des Basismodells je Kostenstelle {ist/plan: {feld: [kst][i]}} |
| `organisation(M)` | Bereiche mit Kostenstellen-Indizes |
| `aktiv(x, t)` | Mitarbeitende/-r am Tag t im Bestand |
| `seiten_basis(M, stem)` | {rahmen, kst: [{id, name, b, fert}], bereiche} – Grundlage für personal_bausteine.js |
| `rahmen_daten(stem)` | wie im Basismodell, Navigationstitel gekürzt („Betriebszugehörigkeit“, „Berufe und Tätigkeiten“), damit die Navigationsspalte des Start-Cockpits passt |
| `gewinnung_daten(M, X)` | kompakter Auszug der Personalgewinnung für die Seiten (Stellen, Bewerbungen, Perioden) |
| `urlaub_a(M)` (ab 1.1) | Urlaubskonten 2027 der am 30.06.2027 Beschäftigten in Vollzeittagen: id, kst, gruppe, beruf, fte, rest (2026), anspruch (30 × FTE, anteilig bei Eintritt 2027), genommen (Jan–Jun = Urlaubsstunden des Basismodells / 7,6 je Kostenstelle), beantragt (Jul–Dez = 40 % des erwarteten Urlaubs). Verplanungsquote = (genommen + beantragt) / (rest + anspruch) = 49,7 % (Ziel 50 %). |
| `zeiten_a(M)` (ab 1.1) | Zeiterfassung je Kostenstelle × Monat (Index m − 24, Januar 2026 – Dezember 2027), Stunden: erfasst (Anwesenheit × Erfassungsquote, mind. produktiv + indirekt + Weiterbildung), weiterbildung, nebenzeiten (= erfasst − produktiv − indirekt − weiterbildung). Fertigung Jan–Jun 2027: Erfassung 95,7 %, Weiterbildung 2,4 %. |

## 3 Inhalt von X

**Organisation** – `bereiche` (Produktion, Lager, Einkauf, Vertrieb, Verwaltung, Sonstige = Feld `bereich` der
Kostenstellen), `organisation`, `gruppen` (gewerblich, angestellt, Auszubildende = Feld `typ`), `qualifikationen`,
`schichtnamen` (Früh, Spät, Nacht).

**Bestand und Stellenplan** – `bestand[fte|kopf][kst][gruppe][m]` (Ist aus den Einzelsätzen, ab Juli 2027 Forecast des
Basismodells in der Gruppenstruktur vom Juni), `stellenplan[fte|kopf][kst][gruppe][m]` (Plan-FTE/-Köpfe des
Basismodells in der Ist-Struktur vom Dezember des Vorjahres). Summen je Kostenstelle = Basismodell (geprüft).

**Bestandsplanung 2027** – `bestandsplanung[kst]`: bestand_0101, abgang_plan_ist/_fc, abgang_unplan_ist/_fc,
zugang_plan_ist/_fc, zugang_ersatz_ist/_fc, bestand_3006, bestand_3112, mehrarbeit_fte, mehrarbeit_fte_ist (FTE).
- Ist Januar–Juni aus den Einzelsätzen; planmäßig = Rente, Befristung; unplanmäßig = Kündigungen, Sonstige.
- Erwartung Juli–Dezember: Rentenbeginn ab 65 (64 mit 35 %), auslaufende Befristungen (50 %), unplanmäßige Abgänge
  3,4 % des Bestands 30.06. × Faktor je DB-Gruppe; Zugänge = Bestand 31.12. (Forecast des Basismodells) − Bestand 30.06.
  + Abgänge. Ersatz = Zugänge bis zur Höhe der Abgänge, Rest planmäßig (Stellenplan, Ausbildungsbeginn 01.09.).
- Mehrarbeit als FTE-Äquivalent = Mehrarbeitsstunden 2027 / (Sollstunden 2027 / Ø FTE).
- Abstimmung: Bestand 01.01. + Bewegungen = Bestand 31.12. je Kostenstelle; 01.01. = FTE Dezember 2026; 31.12. = Forecast.
- `bestandsplanung_personen[kst]` (nur Kostenstellen bis 10 Köpfe, sonst None): id, gruppe, beruf, fte_0101,
  abgang_plan, abgang_unplan, zugang_plan, zugang_ersatz, erwartung (1 = Abgang erwartet), hinweis.

**Bedarfsplanung 2028** – `bedarfsplanung[kst]`: plan_bestand (= bestand_3112), bedarf_direkt, bedarf_indirekt,
bedarf_fehlzeiten, bruttobedarf, nettobedarf, neubedarf, plan_neubestand, q_fremd (Plan 2027), q_fremd_ist (2027
Ist/FC), q_mehrarbeit, q_fehlzeiten (Plan 2027), menge (Mengenfaktor 2028), volumen (h); `sollstunden_fte_2028`.
- Bruttobedarf = Arbeitsvolumen 2027 (Ist- + Fremdstunden) × Mengenfaktor × (1 − q_fremd) / (Sollstunden je FTE 2028 ×
  (1 − q_fehlzeiten + q_mehrarbeit)); Leistung = Brutto × (1 − q_fehlzeiten); direkt = Leistung × produktive / Ist-Stunden.
- Nettobedarf = Brutto − Plan-Bestand; Neubedarf auf 0,5 FTE gerundet (VW, ZENT, VT unter 0,5: 0).

**Personalgewinnung** – `phasen` (6), `kanaele` (9, Feld intern), `stellen` (nr S2001…, kst, gruppe, qualifikation,
beruf, ausschreibung, vertrag, start, mitarbeiter, status offen | Vertrag geschlossen | besetzt), `bewerbungen`
(stelle, kanal, eingang, tage[6] je Phase – None = nicht erreicht, phase = erreichte Phase, status E erfolgreich /
A Absage / R Rückzug / O offen, kosten €). Je Eintritt des Basismodells ab Oktober 2025 und je erwartetem Zugang
Juli–Dezember 2027 eine Stelle mit 8–17 Bewerbungen; Stand 30.06.2027 (spätere Eingänge entfallen, laufende Verfahren
offen). Kosten = Bearbeitung je erreichter Phase (`KOSTEN_PHASE`) + Kanalkosten + Empfehlungsprämie.
- Gewinnungsrate = Verträge (Phase ≥ 4) / Bewerbungen; Hit rate je Phase = gewonnen / (gewonnen + ausgeschieden).

**Ausleihen** – `ausleihen` (Januar 2026 – Juni 2027): mitarbeiter, von, nach (Kostenstellen-Index), beginn, ende
(Tag), arbeitstage, stunden, monat. Gewerbliche Mitarbeitende; 2027 mehr Fälle Richtung 3200 und 3500.

**Schichten** – `schichten` (Fertigungskostenstellen, Januar 2026 – Dezember 2027): kst, monat, schicht (0 Früh,
1 Spät, 2 Nacht), soll (= Plan-Ist- + Plan-Fremdstunden × Kopfanteil der Schicht), ist (Ist- + Fremdstunden; Mehrstunden
vor allem Spät/Nacht), schichten (Arbeitstage), unter/ueber (Schichten mit mehr als 10 % Abweichung vom Tagesbedarf;
None im Forecast). Summen = Basismodell (geprüft).

## 4 Kennzahlen Januar–Juni 2027 (Ist | Plan | Vorjahr)

FTE 1.154,4 | 1.156,6 | 1.145,3 · Besetzungsquote 99,8 % · Krankenquote 6,5 | 5,0 | 5,7 % · Mehrarbeitsquote
8,7 | 6,5 | 7,8 % · Fremdeinsatzquote 16,5 | 13,0 | 15,5 % · Chargeable ratio 78,3 | 74,2 | 73,8 % · Fluktuation
2,1 % (Ziel 2,0, VJ 3,1) · Austritte 51 (4,1 %) · Personalkosten 34,9 Mio. € (+1,4 % zum Plan) · Bewerbungen 732,
Verträge 37, offene Stellen 30.06. 37 · Ausleihen 164 Fälle = 7,5 FTE.

## 5 JS-Bausteine (`personal_bausteine.js`, Objekt PERS)

Erwartet DK, RAHMEN, DATA.kst, DATA.bereiche (aus `seiten_basis`). Block nach dem Rahmen einsetzen.
- `PERS.schnitte(filter, S, neu)` – Datenschnitte Bereich/Kostenstelle (S.bereich, S.kst); `PERS.ks(S)`, `PERS.ksVon(key)`,
  `PERS.name(S)`, `PERS.nameVon(key)`, `PERS.keyVon(S)` mit Schlüsseln „u“, „b<i>“, „k<i>“; `PERS.orgZeilen(S, fn)`.
- `PERS.tabelle(ziel, {breite, zeilenhoehe, spalten, zeilen, gruppen, auswahl, onClick, tooltip})` – Spaltentypen Zahl
  (fmt), text, delta (Balken nach Wirkung, richtung), balken (ab null); Zeilen {key, label, ebene 0–3, werte, klick}.
- `PERS.monate(ziel, {werte | stapel+stapelNamen, plan, vj, istBis, fmt, abw, abwH, richtung, rechts, auswahl, onClick, tooltip, id})`
  – Monatssäulen 2027: Ist anthrazit, Forecast grau, Plan als Rahmen, Vorjahr als Strich, optional ΔPlan-Zeile.
- `PERS.wasserfall(ziel, {schritte: [{label "a|b", wert, summe, teile [ist, fc], plan, fc}], bruch, fmt, fmtDelta, tooltip, id})`
  – mit `bruch: true` gekürzte Achse und Bruchzeichen auf den Summensäulen.
- `PERS.kpiRaster(ziel, items, spalten)`, `PERS.passt(texte, breite)`, `PERS.csv(kopf, zeilen)`, `PERS.pz`, `PERS.pp`, `PERS.q`.

## 6 Offene Punkte

- Berufe in Verwaltungskostenstellen kommen zufällig aus der kaufmännischen Liste des Basismodells (z. B. Einkäufer/-in
  in 1200) – Wunsch an das Basismodell.
- Stellenplan-Abweichungen sind klein (Plan-FTE = Ist-Pfad / 0,998 im Basismodell).
- Im Basismodell sind Fremdeinsatzquote (je Halbjahr), Mehrarbeitsquote und Chargeable ratio in allen Monaten bzw.
  allen Kostenstellen einer Gruppe gleich; Analyseseiten zeigen deshalb flache Profile – Wunsch an das Basismodell.
- Seiten dieses Pakets (Abb. 3.159–3.172) nutzen `seiten_basis`, `personal_bausteine.js` und die Datenteile oben;
  Abb. 3.173–3.177 baut ein anderes Paket auf demselben Modul (nur lesend).
