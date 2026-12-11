#!/usr/bin/env python3
"""Bereichsmodul Personal (Paket personal_b) für das Controlling-Cockpit, Kap. 3.9 (Abb. 3.173–3.177).

Ergänzt das Basismodell (cockpit_modell.py) und das Personalmodul personal_a (bereich_personal_a.py, nur gelesen)
um: Einzelsätze der Mitarbeitenden in kompakter Form für die Strukturanalysen (Alter, Betriebszugehörigkeit, Beruf,
Tätigkeit), Klassengrenzen und Fortschreibungsregel, Pflichtqualifikationen mit Nachweisen und Qualifikations-
maßnahmen 2027 sowie die Aufteilung der Personalkosten auf Personalkostenarten. Bestehende Werte werden nie
überschrieben; die Summe der Personalkostenarten ist je Kostenstelle und Monat gleich den Personalkosten des
Basismodells. Beschreibung: README_personal_b.md.

Aufruf in einem daten_*.py:
    G  = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
    PB = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_b.py"))
    M  = G["modell"]()
    P  = PB["personen"](M)                 # {"felder": [...], "zeilen": [...], "berufe": [...], "taetigkeiten": [...]}
    Q  = PB["qualifikationen"](M)           # Katalog, Nachweise, Maßnahmen
    K  = PB["personalkostenarten"](M)       # {"arten": [...], "ist": [kst][art][24], "plan": [kst][art][12]}
`python3 bereich_personal_b.py` gibt Kontrollsummen und Abstimmungen aus.
"""
import datetime as dt
import os
import random
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
_G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
SEED, N, IST = _G["SEED"], _G["N"], _G["IST"]
GRUPPEN = ["gewerblich", "angestellt", "Auszubildende"]           # wie bereich_personal_a.GRUPPEN
QUALIFIKATIONEN = ["angelernt", "Fachkraft", "Meister/Techniker", "Akademiker"]
RENTENALTER = 67                                                   # Regelaltersgrenze der Fortschreibung
ALTERSKLASSEN = [("unter 25", 0, 25), ("25–29", 25, 30), ("30–39", 30, 40), ("40–49", 40, 50), ("50–54", 50, 55),
                 ("55–59", 55, 60), ("60–64", 60, 65), ("65 und älter", 65, 99)]
ZUGEHOERIGKEIT = [("unter 1", 0, 1), ("1–2", 1, 3), ("3–4", 3, 5), ("5–9", 5, 10), ("10–14", 10, 15), ("15–19", 15, 20),
                  ("20–29", 20, 30), ("30 und mehr", 30, 99)]
STICHTAGE = [(j, _G["tag"](dt.date(j, 6, 30))) for j in (2024, 2025, 2026, 2027)]


def rng(teil):
    return random.Random(f"{SEED}/personal_b/{teil}")


def aktiv(x, t):
    return x["eintritt"] <= t and (x["austritt"] is None or x["austritt"] > t)


# =====================================================================================================
# Einzelsätze für die Strukturanalysen
# =====================================================================================================
def personen(M):
    """Mitarbeitende, die an mindestens einem Stichtag 30.06.2024 … 30.06.2027 im Bestand sind, als Listen:
    kst, weiblich (0/1), geburtsjahr, eintritt (Tag seit 01.01.2024, vor 2024 negativ), austritt (Tag | None),
    gruppe (Index GRUPPEN), fte, beruf (Index), taetigkeit (Index), qualifikation (Index), schicht (Index).
    Alter am Stichtag = Stichtagsjahr − Geburtsjahr; Betriebszugehörigkeit = (Stichtag − Eintritt) / 365,25 Jahre."""
    MA = M["personal"]["mitarbeitende"]
    sel = [x for x in MA if any(aktiv(x, t) for _, t in STICHTAGE)]
    berufe = sorted({x["beruf"] for x in sel})
    taet = sorted({x["taetigkeit"] for x in sel})
    schichten = ["Normal", "Früh", "Spät", "Nacht"]
    zeilen = [[x["kst"], 1 if x["geschlecht"] == "w" else 0, x["geburtsjahr"], x["eintritt"], x["austritt"],
               GRUPPEN.index(x["typ"]), round(x["fte"], 3), berufe.index(x["beruf"]), taet.index(x["taetigkeit"]),
               QUALIFIKATIONEN.index(x["qualifikation"]), schichten.index(x["schicht"])] for x in sel]
    return {"felder": ["kst", "w", "geburtsjahr", "eintritt", "austritt", "gruppe", "fte", "beruf", "taetigkeit",
                       "qualifikation", "schicht"], "zeilen": zeilen, "berufe": berufe, "taetigkeiten": taet,
            "schichten": schichten, "ids": [x["id"] for x in sel], "stichtage": STICHTAGE}


# =====================================================================================================
# Pflichtqualifikationen, Nachweise und Qualifikationsmaßnahmen 2027
# =====================================================================================================
QGRUPPEN = ["Geräte und Anlagen", "Arbeitssicherheit", "Weiterbildung"]
# Qualifikation: Name, Gruppe, Gültigkeit in Jahren (None = unbefristet), Pflicht, mit Prüfung, Kosten je Teilnahme €
KATALOG = [
    ("Gabelstapler-Fahrausweis", 0, None, True, True, 450),
    ("Kranführerschein", 0, None, True, True, 600),
    ("Anlageneinweisung", 0, 2, True, False, 120),
    ("Berufskraftfahrer-Weiterbildung", 0, 5, True, False, 520),
    ("Sicherheitsunterweisung", 1, 1, True, False, 40),
    ("Brandschutzhelfer", 1, 3, True, False, 180),
    ("Ersthelfer", 1, 2, True, False, 90),
    ("Gefahrstoffunterweisung", 1, 1, True, False, 60),
    ("Elektrofachkraft-Unterweisung", 1, 1, True, False, 150),
    ("Seminar", 2, None, False, False, 850),
    ("Lehrgang", 2, None, False, True, 2400),
    ("Inhouse-Schulung", 2, None, False, False, 300),
    ("Einzeltraining", 2, None, False, False, 1200),
    ("Zertifikatskurs", 2, None, False, True, 3200),
]
STATUS = ["überfällig", "geplant", "durchgeführt", "bestanden", "durchgefallen"]


def _pflichten(x, K, r, ersthelfer, brandschutz):
    """Pflichtqualifikationen einer Person (Katalogindizes)."""
    kst = K[x["kst"]]["id"]
    out = []
    if x["taetigkeit"] == "Logistik" or kst in ("2200", "2300"):
        out.append(0)
    if kst in ("3100", "3200") and x["beruf"] in ("Gießereimechaniker", "Schichtführer", "Industriemeister"):
        out.append(1)
    if x["typ"] != "angestellt" and kst in ("3100", "3200", "3300", "3400", "3500"):
        out.append(2)
    if x["beruf"] == "Berufskraftfahrer":
        out.append(3)
    if x["typ"] != "angestellt":
        out.append(4)
    if x["id"] in brandschutz:
        out.append(5)
    if x["id"] in ersthelfer:
        out.append(6)
    if kst in ("3100", "3300"):
        out.append(7)
    if x["beruf"] in ("Elektriker", "Mechatroniker"):
        out.append(8)
    return out


def qualifikationen(M):
    """Nachweise der Pflichtqualifikationen und Qualifikationsmaßnahmen 2027 (Tage seit 01.01.2024).
    nachweise: [person (Index in personen()), qualifikation, gueltig_von, gueltig_bis | None, erneuert (0/1)];
      gueltig_bis gilt nach einer im Jahr 2027 bestandenen bzw. durchgeführten Erneuerung; erneuert = 1.
      Fehlt der Nachweis (Neueintritt), ist gueltig_von None.
    massnahmen: [person, qualifikation, plan_von, plan_bis, ist_von | None, ist_bis | None, status (Index STATUS),
      kosten €]. Status am Stichtag 30.06.2027: überfällig = Planende vor dem Stichtag ohne Durchführung,
      geplant = Planbeginn nach dem Stichtag, sonst durchgeführt bzw. bei Prüfungen bestanden/durchgefallen.
    Geschichte: hohe Auslastung der Fertigung – Unterweisungen in Druckguss und Montage werden verschoben."""
    r = rng("qualifikationen")
    K, P = M["stamm"]["kostenstellen"], personen(M)
    MA = {x["id"]: x for x in M["personal"]["mitarbeitende"]}
    st = M["zeit"]["stichtag_tag"]
    j0, j1 = _G["tag"](dt.date(2027, 1, 1)), _G["tag"](dt.date(2027, 12, 31))
    akt = [i for i, pid in enumerate(P["ids"]) if aktiv(MA[pid], st)]
    ids = [P["ids"][i] for i in akt]
    rr = random.Random(f"{SEED}/personal_b/helfer")
    ersthelfer = set(rr.sample(ids, round(len(ids) * 0.08)))
    brandschutz = set(rr.sample(ids, round(len(ids) * 0.06)))
    verzug = {"3100": 0.12, "3500": 0.10, "3400": 0.06, "3200": 0.05}      # Anteil verschobener Erneuerungen
    nachweise, massnahmen = [], []
    for i in akt:
        x = MA[P["ids"][i]]
        kst = K[x["kst"]]["id"]
        for q in _pflichten(x, K, r, ersthelfer, brandschutz):
            name, gr, jahre, _, pruef, kosten = KATALOG[q]
            neu = x["eintritt"] > st - 120                                  # Eintritt in den letzten vier Monaten
            if jahre is None:
                if neu and r.random() < 0.6:                                # Nachweis noch nicht erbracht
                    pv = x["eintritt"] + r.randint(20, 60)
                    pb = pv + 1
                    nachweise.append([i, q, None, None, 0])
                    massnahmen.append(_massnahme(r, i, q, pv, pb, st, pruef, kosten, 0.0))
                    nachweise[-1][2:4] = _nach(massnahmen[-1], None, None, None)
                    nachweise[-1][4] = 1 if nachweise[-1][2] is not None and nachweise[-1][2] >= j0 else 0
                else:
                    von = max(x["eintritt"] + r.randint(10, 90), x["eintritt"]) if x["eintritt"] > -3650 else r.randint(-3650, -400)
                    nachweise.append([i, q, min(von, st - 5), None, 0])
                continue
            dauer = round(jahre * 365.25)
            if neu:
                von = None
                bis = x["eintritt"] + 30                                      # Erstunterweisung binnen 30 Tagen
            else:
                bis = r.randint(st - 330, st + dauer - 330) if jahre > 1 else r.randint(j0 - 20, j1 - 20)
                von = bis - dauer
            n = [i, q, von, bis, 0]
            if bis <= j1 + 30:                                              # Erneuerung fällt 2027 an
                pv = max(j0, bis - r.randint(10, 40))
                if von is None:
                    pv = x["eintritt"] + r.randint(3, 25)
                pb = pv + (1 if jahre <= 1 else r.randint(1, 2))
                m = _massnahme(r, i, q, pv, pb, st, pruef, kosten, verzug.get(kst, 0.01))
                massnahmen.append(m)
                n[2:4] = _nach(m, von, bis, dauer)
                n[4] = 1 if m[6] in (2, 3) else 0
            nachweise.append(n)
    # Weiterbildung (keine Pflicht): Angestellte häufiger als Gewerbliche
    for i in akt:
        x = MA[P["ids"][i]]
        p = 0.32 if x["typ"] == "angestellt" else (0.5 if x["typ"] == "Auszubildende" else 0.07)
        if x["qualifikation"] == "Meister/Techniker":
            p += 0.08
        while r.random() < p:
            q = r.choices(range(9, 14), weights=[30, 12, 30, 10, 8])[0]
            pv = r.randint(j0 + 5, j1 - 20)
            pb = pv + {9: 2, 10: r.randint(5, 20), 11: 1, 12: 1, 13: r.randint(3, 10)}[q]
            massnahmen.append(_massnahme(r, i, q, pv, pb, st, KATALOG[q][4], KATALOG[q][5], 0.04))
            p *= 0.35
    massnahmen.sort(key=lambda m: (m[0], m[2]))
    nachweise.sort(key=lambda n: (n[0], n[1]))
    return {"gruppen": QGRUPPEN, "katalog": [{"name": k[0], "gruppe": k[1], "jahre": k[2], "pflicht": k[3],
                                               "pruefung": k[4], "kosten": k[5]} for k in KATALOG],
            "status": STATUS, "nachweise": nachweise, "massnahmen": massnahmen, "stichtag": st,
            "jahr": [j0, j1]}


def _massnahme(r, i, q, pv, pb, st, pruef, kosten, verzug):
    """Maßnahme mit Status zum Stichtag."""
    if pv > st:
        return [i, q, pv, pb, None, None, 1, kosten]
    if pb < st and r.random() < verzug + 0.01:
        return [i, q, pv, pb, None, None, 0, kosten]                       # überfällig
    iv = pv + (r.randint(0, 6) if r.random() < 0.3 else 0)
    ib = iv + (pb - pv)
    if ib > st:
        return [i, q, pv, pb, None, None, 1, kosten]                       # läuft noch → geplant
    status = (4 if r.random() < 0.07 else 3) if pruef else 2
    return [i, q, pv, pb, iv, ib, status, kosten]


def _nach(m, von, bis, dauer):
    """Gültigkeit nach der Maßnahme: erneuert, wenn durchgeführt oder bestanden."""
    if m[6] in (2, 3):
        return [m[5], (m[5] + dauer) if dauer else None]
    return [von, bis]


# =====================================================================================================
# Personalkostenarten (Summe = Personalkosten des Basismodells)
# =====================================================================================================
ARTEN = [  # Name, Gruppe
    ("Grundlohn", "Löhne"), ("Schicht- und Nachtzuschläge", "Löhne"), ("Lohn Mehrarbeit", "Löhne"),
    ("Lohn Urlaub", "Löhne"), ("Lohn Krankheit", "Löhne"), ("Lohn sonstige Fehlzeiten", "Löhne"),
    ("Gehalt Anwesenheit", "Gehälter"), ("Gehalt Mehrarbeit", "Gehälter"), ("Gehalt Fehlzeiten", "Gehälter"),
    ("Gesetzliche Sozialabgaben", "Sozialabgaben"), ("Freiwillige Sozialleistungen", "Sozialabgaben"),
]
FREIWILLIG = 0.08                     # Anteil freiwilliger Sozialleistungen an den Sozialkosten
ZUSCHLAG = {"Spät": 0.10, "Nacht": 0.25}


def personalkostenarten(M):
    """Personalkosten je Kostenstelle × Personalkostenart × Monat (T€): 'ist' für Monate 24 … 47 (Vorjahr 2026,
    2027 Ist bis Juni, danach Forecast), 'plan' für 36 … 47. Aufteilung:
    Mehrarbeit (Basismodell kosten_mehrarbeit) nach dem Verhältnis Löhne : Gehälter; übrige Löhne und Gehälter nach
    Stunden (Sollstunden = Anwesenheit ohne Mehrarbeit + Urlaub + Krankheit + Sonstiges); Schicht- und
    Nachtzuschläge als Anteil des Anwesenheitslohns aus der Schichtverteilung der Kostenstelle am 30.06.2027
    (Spät +10 %, Nacht +25 %); Sozialkosten zu 92 % gesetzlich, 8 % freiwillig."""
    K, H = M["stamm"]["kostenstellen"], M["personal"]["monate"]
    st = M["zeit"]["stichtag_tag"]
    zuschlag = []
    for ki in range(len(K)):
        akt = [x for x in M["personal"]["mitarbeitende"] if x["kst"] == ki and aktiv(x, st) and x["typ"] != "angestellt"]
        z = sum(ZUSCHLAG.get(x["schicht"], 0.0) * x["fte"] for x in akt)
        b = sum(x["fte"] for x in akt)
        zuschlag.append(z / (b + z) if b else 0.0)

    def zerlegen(sz, ki, m):
        h = lambda f: H[sz][f][ki][m]
        L, Gh, So, Mk = h("kosten_lohn"), h("kosten_gehalt"), h("kosten_sozial"), h("kosten_mehrarbeit")
        ml = Mk * L / (L + Gh) if L + Gh else 0.0
        mg = Mk - ml
        soll = h("soll") or 1.0
        u, k, s = h("urlaub") / soll, h("krank") / soll, h("sonstige") / soll
        a = 1.0 - u - k - s
        L0, G0 = L - ml, Gh - mg
        la = L0 * a
        return [la * (1 - zuschlag[ki]), la * zuschlag[ki], ml, L0 * u, L0 * k, L0 * s,
                G0 * a, mg, G0 * (u + k + s), So * (1 - FREIWILLIG), So * FREIWILLIG]

    ist = [[[0.0] * 24 for _ in ARTEN] for _ in K]
    plan = [[[0.0] * 12 for _ in ARTEN] for _ in K]
    for ki in range(len(K)):
        for i, m in enumerate(range(24, 48)):
            for a, v in enumerate(zerlegen("ist", ki, m)):
                ist[ki][a][i] = round(v, 3)
        for i, m in enumerate(range(36, 48)):
            for a, v in enumerate(zerlegen("plan", ki, m)):
                plan[ki][a][i] = round(v, 3)
    return {"arten": [a[0] for a in ARTEN], "gruppen_der_arten": [a[1] for a in ARTEN],
            "gruppen": ["Löhne", "Gehälter", "Sozialabgaben"], "ist": ist, "plan": plan, "zuschlagsanteil": zuschlag}


def kontrollen(M):
    H = M["personal"]["monate"]
    KA = personalkostenarten(M)
    abw = max(abs(sum(KA["ist"][ki][a][i] for a in range(len(ARTEN))) - H["ist"]["personalkosten"][ki][24 + i])
              for ki in range(len(KA["ist"])) for i in range(24))
    abw = max(abw, max(abs(sum(KA["plan"][ki][a][i] for a in range(len(ARTEN))) - H["plan"]["personalkosten"][ki][36 + i])
                       for ki in range(len(KA["plan"])) for i in range(12)))
    P = personen(M)
    st = M["zeit"]["stichtag_tag"]
    fte = sum(z[6] for z in P["zeilen"] if z[3] <= st and (z[4] is None or z[4] > st))
    return {"max_abw_kostenarten": round(abw, 4), "fte_30062027": round(fte, 1)}


if __name__ == "__main__":
    M = _G["modell"]()
    print("Kontrollen:", kontrollen(M))
    P = personen(M)
    st = M["zeit"]["stichtag_tag"]
    akt = [z for z in P["zeilen"] if z[3] <= st and (z[4] is None or z[4] > st)]
    print(f"Personen {len(P['zeilen'])}, aktiv 30.06.2027 {len(akt)}, Ø Alter {sum(2027 - z[2] for z in akt) / len(akt):.1f}, "
          f"Ø Betriebszugehörigkeit {sum((st - z[3]) / 365.25 for z in akt) / len(akt):.1f} Jahre, Frauenanteil "
          f"{sum(z[1] for z in akt) / len(akt) * 100:.1f} %")
    Q = qualifikationen(M)
    nw = Q["nachweise"]
    abgel = sum(1 for n in nw if n[3] is not None and n[3] < st or n[2] is None)
    print(f"Pflichtnachweise {len(nw)}, fehlend/abgelaufen 30.06.2027 {abgel}; Maßnahmen 2027 {len(Q['massnahmen'])} "
          f"nach Status {[sum(1 for m in Q['massnahmen'] if m[6] == s) for s in range(5)]}")
    KA = personalkostenarten(M)
    for a, name in enumerate(KA["arten"]):
        print(f"  {name:32s} Ist {sum(KA['ist'][k][a][i] for k in range(20) for i in range(12, 18)):8.0f}  Plan "
              f"{sum(KA['plan'][k][a][i] for k in range(20) for i in range(6)):8.0f}")
