"""Bereichsmodul Produktion (Paket produktion_a) zum Cockpit-Basismodell – Kap. 3.9, Abb. 3.123–3.137.

Leitet aus dem Basismodell (cockpit_modell.py) zusätzliche Produktionsdaten ab, ohne dessen Werte zu ändern:
  - Produktionsprogramm je Artikel und Monat: Gesamtleistung, Erlösschmälerungen, Ist-Kosten der Produktion,
    kalkulatorische Kosten (Gutmenge × Plan-Stückkosten des Jahres), DB I, MGK, FGK, DB II, HK des Bestands;
    Summen je Business Unit = DB-Rechnung des Basismodells (Business Units 0–4).
  - Stunden je Artikel und Monat: Fertigungsstunden (produktive Stunden der Fertigungskostenstellen) und
    Maschinenstunden (Lauf- + Rüstzeit der Anlagen), verteilt nach Bruttomenge × Fertigungszeit.
  - Produktionswert zu Planpreisen (Gutmenge × Plan-Nettopreis 2027 je Stück) für Produktivitätskennzahlen.
  - Kostenstellenrechnung der Fertigungskostenstellen 3100–3500 (Kostenarten variabel/fix, innerbetriebliche
    Leistungsverrechnung von Arbeitsvorbereitung, Qualitätssicherung und Instandhaltung, Bezugsgrößen).
  - Fertigungsaufträge als Einzelsätze Januar 2026 – September 2027 (Termine, Durchlaufzeiten, Verzug).
  - 3-Monats-Forecast Juli–September 2027 je Artikel (Anfangsbestand, disponierte Kundenaufträge, Bedarf).
  - Kennzahlenfunktionen für Teilmengen (Werk, Anlagengruppe, Anlage, Kostenstelle, Artikel) mit denselben
    Formeln wie kennzahlen() im Basismodell.

Nutzung in einem daten_*.py:
    G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
    M = G["modell"]()
    PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
    P = PA["produktion"](M)            # dict, deterministisch (Seed des Basismodells)
Beschreibung der Felder: README_produktion_a.md. `python3 bereich_produktion_a.py` gibt Kontrollsummen aus.
"""
import math
import os
import random

HIER = os.path.dirname(os.path.abspath(__file__))
IST_BIS = 41                      # Juni 2027
FERT_KST = ["3100", "3200", "3300", "3400", "3500"]
FGK_KST = {"3600": "av", "3700": "qs", "3800": "ih"}   # Arbeitsvorbereitung, Qualitätssicherung, Instandhaltung
GRUPPE_KST = {"DG": "3100", "MB": "3200", "OF": "3300", "ML": "3400", "MA": "3500", "PS": "3500"}
TERMINTREUE_ZIEL = 0.90
# Anteil termintreuer Fertigungsaufträge je Monat (Plantermin im Monat): 2026 stabil, 2027 sinkend
# (hohe Auslastung, Störungen Druckgießzelle 2 und Bearbeitungszentrum 1); Mittel Jan–Jun 2027 = 35,0 %
TERMINTREUE_PFAD = {2026: [0.78, 0.77, 0.76, 0.75, 0.77, 0.76, 0.78, 0.80, 0.75, 0.74, 0.75, 0.77],
                    2027: [0.50, 0.45, 0.38, 0.30, 0.27, 0.22]}
TERMINTREUE_2027H1 = 0.350
VERZUG_SPAET = {2026: {1: .45, 2: .30, 3: .15, 4: .07, 5: .03},
                2027: {1: .28, 2: .27, 3: .19, 4: .12, 5: .08, 6: .04, 8: .02}}
_CACHE = {}


def _rng(teil, seed):
    return random.Random(f"{seed}/produktion_a/{teil}")


def _bereich(M, sz, m):
    """Szenario der DB-Rechnung für Monat m: 'ist' bis Juni 2027, danach 'fc'; Plan bleibt 'plan'."""
    if sz == "plan":
        return "plan"
    return "ist" if m <= IST_BIS else "fc"


def produktion(M):
    """Zusätzliche Produktionsdaten (dict). Nur aus M abgeleitet; Ergebnis wird zwischengespeichert."""
    if id(M) in _CACHE:
        return _CACHE[id(M)]
    seed = M["meta"]["seed"]
    S = M["stamm"]
    A, AN, KS = S["artikel"], S["anlagen"], S["kostenstellen"]
    nA, nAN, N = len(A), len(AN), len(M["zeit"]["monate"])
    PM = M["produktion"]["mengen"]
    STK = M["produktion"]["stueckkosten"]
    D = M["finanzen"]["db"]
    gruppen = [g["id"] for g in S["anlagengruppen"]]
    out = {"version": "1.0", "hinweis": "Siehe README_produktion_a.md"}

    # ---------------------------------------------------------------- Absatzwerte je Artikel und Monat
    leer = lambda: [[0.0] * N for _ in range(nA)]
    av = {sz: {k: leer() for k in ("umsatz", "es", "menge", "mat", "fl", "fert")} for sz in ("ist", "plan")}
    for z in M["vertrieb"]["zeilen"]:
        sz, m, a = z[0], z[1], z[3]
        if m < 0:
            continue
        t = av["plan" if sz == "plan" else "ist"]
        t["umsatz"][a][m] += z[7]
        t["es"][a][m] += z[8] + z[9] + z[10]
        t["menge"][a][m] += z[4]
        t["mat"][a][m] += z[11]
        t["fl"][a][m] += z[12]
        t["fert"][a][m] += z[13]

    # ---------------------------------------------------------------- Produktionsprogramm (T€)
    felder = ["umsatz", "erloesschmaelerung", "bestandsveraenderung", "gesamtleistung", "material", "fremdleistung",
              "fertigung", "material_kalk", "fremdleistung_kalk", "fertigung_kalk", "db1", "mgk", "fgk", "db2",
              "hk_bestand", "produktionswert"]
    prog = {sz: {f: leer() for f in felder} for sz in ("ist", "plan")}
    # Plan-Nettopreis 2027 je Stück (Umsatz Plan 2027 / Absatz Plan 2027) für den Produktionswert
    preis_plan = []
    for a in range(nA):
        u = sum(av["plan"]["umsatz"][a][m] for m in range(36, 48))
        q = sum(av["plan"]["menge"][a][m] for m in range(36, 48))
        preis_plan.append(u / q * 1000 if q else A[a]["listenpreis"] * 0.9)
    for sz in ("ist", "plan"):
        T, Q = prog[sz], PM[sz]
        for a in range(nA):
            for m in range(N):
                gut, ab = Q["gut"][a][m], Q["absatz"][a][m]
                jahr = M["zeit"]["jahr"][m]
                if sz == "ist":
                    c = STK["ist"][a][m]
                else:   # Plan: Stückkosten des Monats aus den Plan-Absatzzeilen (Plankalkulation des Monats)
                    q = av["plan"]["menge"][a][m]
                    c = ([av["plan"][k][a][m] / q * 1000 for k in ("mat", "fl", "fert")] if q else
                         STK["plan"][a][str(jahr)])
                kalk = STK["plan"][a][str(jahr)]
                T["umsatz"][a][m] = av[sz]["umsatz"][a][m]
                T["erloesschmaelerung"][a][m] = av[sz]["es"][a][m]
                T["bestandsveraenderung"][a][m] = (gut - ab) * sum(c) / 1000
                T["gesamtleistung"][a][m] = T["umsatz"][a][m] + T["bestandsveraenderung"][a][m]
                for i, k in enumerate(("material", "fremdleistung", "fertigung")):
                    T[k][a][m] = gut * c[i] / 1000
                    T[k + "_kalk"][a][m] = gut * kalk[i] / 1000
                T["db1"][a][m] = (T["gesamtleistung"][a][m] - T["erloesschmaelerung"][a][m] - T["material"][a][m]
                                  - T["fremdleistung"][a][m] - T["fertigung"][a][m])
                T["hk_bestand"][a][m] = Q["bestand"][a][m] * sum(c) / 1000
                T["produktionswert"][a][m] = gut * preis_plan[a] / 1000
        # MGK nach Material, FGK nach Fertigungskosten innerhalb der Business Unit (wie im Basismodell auf die BU)
        for b in range(5):
            arts = [a for a in range(nA) if A[a]["bu"] == b]
            for m in range(N):
                dsz = _bereich(M, sz, m)
                mgk, fgk = D[dsz][b]["mgk"][m] or 0.0, D[dsz][b]["fgk"][m] or 0.0
                smat = sum(T["material"][a][m] for a in arts) or 1.0
                sfer = sum(T["fertigung"][a][m] for a in arts) or 1.0
                for a in arts:
                    T["mgk"][a][m] = mgk * T["material"][a][m] / smat
                    T["fgk"][a][m] = fgk * T["fertigung"][a][m] / sfer
                    T["db2"][a][m] = T["db1"][a][m] - T["mgk"][a][m] - T["fgk"][a][m]
    out["programm"] = {sz: {f: [[round(v, 3) for v in r] for r in prog[sz][f]] for f in felder} for sz in prog}
    out["programm"]["felder"] = felder
    out["preis_plan_2027"] = [round(p, 4) for p in preis_plan]

    # ---------------------------------------------------------------- Stunden je Artikel und Monat
    H = M["personal"]["monate"]
    AZ = M["produktion"]["anlagen"]
    kst_idx = {k["id"]: i for i, k in enumerate(KS)}
    stunden = {sz: {"fertigung": leer(), "maschine": leer()} for sz in ("ist", "plan")}
    for sz in ("ist", "plan"):
        Q = PM[sz]
        for m in range(N):
            # Fertigungsstunden: produktive Stunden je Fertigungskostenstelle nach Bruttomenge × Minuten
            for kst in FERT_KST:
                gew = [(a, Q["brutto"][a][m] * sum(v for g, v in A[a]["minuten"].items() if GRUPPE_KST[g] == kst))
                       for a in range(nA)]
                s = sum(w for _, w in gew)
                h = H[sz]["produktiv"][kst_idx[kst]][m]
                for a, w in gew:
                    if s and w:
                        stunden[sz]["fertigung"][a][m] += h * w / s
            # Maschinenstunden: Lauf- und Rüstzeit je Anlagengruppe nach Bruttomenge × Minuten der Gruppe
            for gi, g in enumerate(gruppen):
                h = sum(AZ[sz]["laufzeit"][ai][m] + AZ[sz]["ruestzeit"][ai][m] for ai in range(nAN)
                        if AN[ai]["gruppe"] == gi)
                gew = [(a, Q["brutto"][a][m] * A[a]["minuten"].get(g, 0.0)) for a in range(nA)]
                s = sum(w for _, w in gew)
                for a, w in gew:
                    if s and w:
                        stunden[sz]["maschine"][a][m] += h * w / s
    out["stunden"] = {sz: {k: [[round(v, 2) for v in r] for r in stunden[sz][k]] for k in stunden[sz]}
                      for sz in stunden}

    # ---------------------------------------------------------------- Kostenstellen 3100–3500 (T€)
    ka_ids = [k["id"] for k in S["kostenarten"]]
    kst_daten = []
    fgk_summe = {sz: {art: [0.0] * N for art in FGK_KST.values()} for sz in ("ist", "plan")}
    kosten = {sz: {kst: {ka: [[0.0, 0.0] for _ in range(N)] for ka in ka_ids} for kst in FERT_KST}
              for sz in ("ist", "plan")}
    for z in M["kosten"]["zeilen"]:
        sz = "plan" if z[0] == "plan" else "ist"
        kst = KS[z[2]]["id"]
        if kst in FERT_KST:
            c = kosten[sz][kst][ka_ids[z[3]]][z[1]]
            c[0] += z[4]
            c[1] += z[5]
        elif kst in FGK_KST:
            fgk_summe[sz][FGK_KST[kst]][z[1]] += z[4] + z[5]
    bez = {sz: {kst: {f: [sum(AZ[sz][f][ai][m] for ai in range(nAN) if AN[ai]["kst"] == kst) for m in range(N)]
                      for f in ("belegung", "laufzeit", "ruestzeit", "stoerzeit", "wartung", "plankap", "schicht")}
                for kst in FERT_KST} for sz in ("ist", "plan")}
    # ILV: Instandhaltung nach Wartungs- + Störzeit, Qualitätssicherung und Arbeitsvorbereitung nach Belegungszeit
    ilv = {sz: {kst: {art: [0.0] * N for art in FGK_KST.values()} for kst in FERT_KST} for sz in ("ist", "plan")}
    for sz in ("ist", "plan"):
        for m in range(N):
            sch = {"ih": {k: bez[sz][k]["wartung"][m] + bez[sz][k]["stoerzeit"][m] for k in FERT_KST},
                   "qs": {k: bez[sz][k]["belegung"][m] for k in FERT_KST},
                   "av": {k: bez[sz][k]["belegung"][m] for k in FERT_KST}}
            for art, sl in sch.items():
                s = sum(sl.values()) or 1.0
                for k in FERT_KST:
                    ilv[sz][k][art][m] = fgk_summe[sz][art][m] * sl[k] / s
    for kst in FERT_KST:
        k = KS[kst_idx[kst]]
        kst_daten.append({
            "id": kst, "name": k["name"], "werk": k["werk"], "verantwortlich": k["verantwortlich"],
            "anlagen": [ai for ai in range(nAN) if AN[ai]["kst"] == kst],
            "kosten": {sz: {ka: [[round(v[0], 3), round(v[1], 3)] for v in kosten[sz][kst][ka]] for ka in ka_ids
                            if any(abs(v[0]) + abs(v[1]) > 0 for v in kosten[sz][kst][ka])} for sz in ("ist", "plan")},
            "ilv": {sz: {art: [round(v, 3) for v in ilv[sz][kst][art]] for art in FGK_KST.values()}
                    for sz in ("ist", "plan")},
            "bezug": {sz: {f: [round(v, 2) for v in bez[sz][kst][f]] for f in bez[sz][kst]} for sz in ("ist", "plan")},
        })
    out["kostenstellen"] = kst_daten
    out["ilv_arten"] = {"av": "Arbeitsvorbereitung (3600)", "qs": "Qualitätssicherung (3700)",
                        "ih": "Instandhaltung (3800)"}

    # ---------------------------------------------------------------- Fertigungsaufträge
    out["auftraege"] = _fertigungsauftraege(M, seed)

    # ---------------------------------------------------------------- 3-Monats-Forecast Juli–September 2027
    st = M["zeit"]["stichtag_tag"]
    q3_von, q3_bis = st + 1, st + 92              # 01.07. … 30.09.2027 (Tage seit 01.01.2024)
    disp = [0] * nA
    for x in M["vertrieb"]["auftraege"]["zeilen"]:
        a = x[2]
        if a is None or a < 0:
            continue
        if x[5] <= st < x[8] and q3_von <= x[7] <= q3_bis:
            disp[a] += x[3]
    lose = [[0, 0, 0] for _ in range(nA)]
    for f in out["auftraege"]["zeilen"]:
        mm = f[14]
        if 42 <= mm <= 44:
            lose[f[1]][mm - 42] += 1
    q3 = []
    for a in range(nA):
        ab6 = sum(PM["ist"]["absatz"][a][m] for m in range(36, 42)) / 6
        q3.append({"ab": PM["ist"]["bestand"][a][IST_BIS], "disp": disp[a], "absatz_avg6": round(ab6, 1),
                   "absatz_fc": [PM["ist"]["absatz"][a][m] for m in (42, 43, 44)],
                   "absatz_plan": [PM["plan"]["absatz"][a][m] for m in (42, 43, 44)],
                   "prod_fc": [PM["ist"]["gut"][a][m] for m in (42, 43, 44)],
                   "eb": PM["ist"]["bestand"][a][44],
                   "mindestbestand": int(round(A[a]["mindestbestand_tage"] * ab6 / 30.4)),
                   "hoechstbestand": int(round(A[a]["hoechstbestand_tage"] * ab6 / 30.4)),
                   "losgroesse": A[a]["losgroesse"], "lose": lose[a]})
    out["forecast_q3"] = q3

    # ---------------------------------------------------------------- Erweiterung für Abb. 3.131–3.137
    out["instandhaltung"] = _instandhaltung(M, seed)
    out["anlagenkosten"] = _anlagenkosten(M, kosten, ilv, out["instandhaltung"])
    out["fehler"] = _fehler(M, seed)
    _CACHE[id(M)] = out
    return out


# =====================================================================================================
# Fertigungsaufträge: je Artikel und Monat Gutmenge / Standardlosgröße Aufträge (mindestens einer)
# =====================================================================================================
SPALTEN_FA = ["nr", "artikel", "menge", "kst", "anlage", "start_plan", "wunschtermin", "plantermin", "start_ist",
              "isttermin", "fz_plan", "fz_ist", "uz_plan", "uz_ist", "monat", "status"]


def _fertigungsauftraege(M, seed):
    """Einzelsätze Januar 2026 – September 2027 (Monatsindex 24–44). Tage seit 01.01.2024, Zeiten in
    Kalendertagen. fz = Fertigungszeit, uz = Übergangszeit (Warte- und Transportzeit), Durchlaufzeit = fz + uz.
    Termintreu = Isttermin ≤ Plantermin; Verzug = Isttermin − Plantermin. monat = Monat des Plantermins.
    status: 'beendet' (Isttermin ≤ Stichtag), 'in Arbeit' (Start ≤ Stichtag, nicht fertig), 'offen' (geplant)."""
    S = M["stamm"]
    A, AN = S["artikel"], S["anlagen"]
    PM = M["produktion"]["mengen"]["ist"]
    st = M["zeit"]["stichtag_tag"]
    r = _rng("auftraege", seed)
    AZ = M["produktion"]["anlagen"]["ist"]
    erster = {}
    t = 0
    for m in range(len(M["zeit"]["monate"])):
        erster[m] = t
        t += M["zeit"]["kalendertage"][m]
    roh = []
    for m in range(24, 45):
        for a, art in enumerate(A):
            gut = PM["gut"][a][m]
            if gut <= 0:
                continue
            n = max(1, int(round(gut / art["losgroesse"])))
            mins = art["minuten"]
            haupt = max(mins, key=mins.get)
            kst = GRUPPE_KST[haupt]
            gi = [g["id"] for g in S["anlagengruppen"]].index(haupt)
            kand = [ai for ai, an in enumerate(AN) if an["gruppe"] == gi and AZ["plankap"][ai][m] > 0]
            rest = gut
            for i in range(n):
                menge = rest if i == n - 1 else int(round(gut / n))
                rest -= menge
                h = menge * sum(mins.values()) / 60
                fz = max(1, int(round(h / 16)))                 # zwei Schichten je Tag und Arbeitsgang
                uz = len(mins) + (1 if len(mins) > 2 else 0)    # Übergänge zwischen den Arbeitsgängen
                dlz = fz + uz
                ende = erster[m] + int((i + 0.5) * M["zeit"]["kalendertage"][m] / n) + r.randint(-1, 1)
                ende = min(max(ende, erster[m]), erster[m] + M["zeit"]["kalendertage"][m] - 1)
                ai = r.choice(kand) if kand else None
                risiko = r.random() + (0.35 if ai in (1, 4) else 0.0) + (0.10 if haupt in ("DG", "MB") else 0.0)
                roh.append([a, menge, kst, ai, ende - dlz, ende - r.choice((0, 0, 0, 1, 2, 3)), ende, fz, uz, m, risiko])
    # Verzug je Monat über Quantile der Risikoreihenfolge: termintreuer Anteil nach TERMINTREUE_PFAD
    # (2027 auf 35,0 % im Mittel Januar–Juni kalibriert), Verspätung nach VERZUG_SPAET
    nach_monat = {}
    for x in roh:
        nach_monat.setdefault(x[9], []).append(x)
    n_h1 = sum(len(nach_monat.get(m, [])) for m in range(36, 42))
    pfad27 = TERMINTREUE_PFAD[2027]
    w = [len(nach_monat.get(36 + i, [])) for i in range(6)]
    korr = TERMINTREUE_2027H1 * n_h1 / sum(p * n for p, n in zip(pfad27, w))
    verzug = {}
    for m, liste in nach_monat.items():
        if m > 41:
            continue
        jahr = 2024 + m // 12
        anteil = TERMINTREUE_PFAD[jahr][m % 12] * (korr if jahr == 2027 else 1.0)
        liste = sorted(liste, key=lambda x: x[10])
        n_ok = int(round(anteil * len(liste)))
        dist = sorted(VERZUG_SPAET[jahr].items())
        spaet = len(liste) - n_ok
        grenzen, kum = [], 0.0
        for v, p in dist:
            kum += p
            grenzen.append((kum, v))
        for i, x in enumerate(liste):
            if i < n_ok:
                verzug[id(x)] = -1 if r.random() < 0.2 else 0
            else:
                q = (i - n_ok + 0.5) / spaet
                verzug[id(x)] = next(v for g, v in grenzen if q <= g + 1e-9)
    zeilen = []
    nr = {2026: 0, 2027: 0}
    for x in sorted(roh, key=lambda x: (x[4], x[0])):
        a, menge, kst, ai, start, wunsch, ende, fz, uz, m, _ = x
        jahr = 2024 + m // 12
        nr[jahr] += 1
        v = verzug.get(id(x))
        if v is None:                                   # Juli–September 2027: geplante Aufträge
            ist_ende, fz_i, uz_i = None, None, None
        else:
            d_fz = int(round(v * 0.65 + r.uniform(-0.5, 0.5))) if v > 0 else (v if r.random() < 0.6 else 0)
            fz_i = max(1, fz + d_fz)
            uz_i = max(0, uz + v - (fz_i - fz))
            ist_ende = start + fz_i + uz_i
        if ist_ende is not None and ist_ende <= st:
            status = "beendet"
        elif start <= st:
            status, ist_ende = "in Arbeit", None
            fz_i = uz_i = None
        else:
            status = "offen"
        zeilen.append([f"FA-{jahr % 100}-{nr[jahr]:05d}", a, menge, kst, ai, start, wunsch, ende,
                       start if start <= st else None, ist_ende, fz, fz_i, uz, uz_i, m, status])
    return {"spalten": SPALTEN_FA, "zeilen": zeilen, "ziel_termintreue": TERMINTREUE_ZIEL}


# =====================================================================================================
# Instandhaltung je Anlage (Abb. 3.131): geplante Instandhaltung = Wartung + Inspektion, Reparatur = ungeplant
# =====================================================================================================
WARTUNGSTYPEN = ["Reinigungsarbeiten", "Pflegearbeiten", "Erfassen von Messwerten", "Überprüfung von Füllständen",
                 "Prüfung von Anlagenteilen", "Sonstiges"]
WARTUNGSTYP_GRUPPE = {0: [.18, .16, .14, .14, .28, .10], 1: [.24, .20, .12, .10, .24, .10], 2: [.30, .18, .16, .10, .16, .10],
                      3: [.22, .24, .10, .08, .26, .10], 4: [.22, .24, .10, .08, .26, .10], 5: [.12, .10, .34, .06, .28, .10]}
REPARATUR_ANTEIL = 0.45            # Anteil der Reparatur an der Störzeit (Rest: Warten auf Instandhalter, Material, Anlauf)


def _instandhaltung(M, seed):
    """Je Anlage und Monat (h): wartung, inspektion (= geplante Instandhaltung des Basismodells, Feld 'wartung'),
    reparatur (= 45 % der Störzeit, je Anlage leicht gestreut), stoerzeit, stoerungen, leerzeit; 'ist' Monat 0–47
    (ab 42 Forecast), 'plan' 0–47. Wartungstypen: Anteile der Wartungs- und Inspektionsstunden je Anlage."""
    S = M["stamm"]
    AZ = M["produktion"]["anlagen"]
    r = _rng("instandhaltung", seed)
    out = {"typen": WARTUNGSTYPEN, "anlagen": []}
    for ai, an in enumerate(S["anlagen"]):
        insp = 0.26 + r.uniform(-0.06, 0.06)
        rep = REPARATUR_ANTEIL * (1 + r.uniform(-0.12, 0.12))
        basis = WARTUNGSTYP_GRUPPE[an["gruppe"]]
        w = [max(0.02, b * (1 + r.uniform(-0.2, 0.2))) for b in basis]
        typen = [round(x / sum(w), 4) for x in w]
        e = {"typen": typen}
        for sz in ("ist", "plan"):
            T = AZ[sz]
            e[sz] = {"wartung": [round(T["wartung"][ai][m] * (1 - insp), 2) for m in range(len(T["wartung"][ai]))],
                     "inspektion": [round(T["wartung"][ai][m] * insp, 2) for m in range(len(T["wartung"][ai]))],
                     "reparatur": [round(T["stoerzeit"][ai][m] * rep, 2) for m in range(len(T["wartung"][ai]))],
                     "stoerzeit": [round(v, 2) for v in T["stoerzeit"][ai]], "stoerungen": list(T["stoerungen"][ai]),
                     "leerzeit": [round(v, 2) for v in T["leerzeit"][ai]], "schicht": [round(v, 2) for v in T["schicht"][ai]],
                     "plankap": [round(v, 2) for v in T["plankap"][ai]], "belegung": [round(v, 2) for v in T["belegung"][ai]]}
        out["anlagen"].append(e)
    return out


# =====================================================================================================
# Anlagenkosten je Anlage (Abb. 3.132): Abschreibung, Energie, Betriebsstoffe/Werkzeuge, Instandhaltung
# =====================================================================================================
def _anlagenkosten(M, kosten, ilv, ih):
    """Je Anlage und Monat (T€), 'ist' (ab Juli 2027 Forecast) und 'plan': afa (Anlagenabschreibung des Basismodells),
    energie (Energiekosten der Kostenstelle nach kW × Laufzeit), betrieb (Hilfs- und Betriebsstoffe, Werkzeuge nach
    Belegungszeit), instandhaltung (Fremdinstandhaltung der Kostenstelle + ILV Instandhaltung nach Wartungs- +
    Reparaturstunden). Summen je Kostenstelle = Kostenstellenrechnung (Kostenarten EN, BS, WZ, IH, ILV ih)."""
    S = M["stamm"]
    AN = S["anlagen"]
    AZ = M["produktion"]["anlagen"]
    afa = M["produktion"]["afa_anlagen"]
    N = len(M["zeit"]["monate"])
    out = {"anlagen": [{sz: {k: [0.0] * N for k in ("afa", "energie", "betrieb", "instandhaltung")} for sz in ("ist", "plan")}
                       for _ in AN]}
    for sz in ("ist", "plan"):
        for kst in FERT_KST:
            ais = [ai for ai, an in enumerate(AN) if an["kst"] == kst]
            K = kosten[sz][kst]
            for m in range(N):
                summe = lambda ka: sum(K[ka][m]) if ka in K else 0.0
                schl = {"energie": [AN[ai]["kw"] * AZ[sz]["laufzeit"][ai][m] for ai in ais],
                        "betrieb": [AZ[sz]["belegung"][ai][m] for ai in ais],
                        "instandhaltung": [ih["anlagen"][ai][sz]["wartung"][m] + ih["anlagen"][ai][sz]["inspektion"][m] +
                                           ih["anlagen"][ai][sz]["reparatur"][m] for ai in ais]}
                betrag = {"energie": summe("EN"), "betrieb": summe("BS") + summe("WZ"),
                          "instandhaltung": summe("IH") + ilv[sz][kst]["ih"][m]}
                for k, sl in schl.items():
                    s = sum(sl)
                    for j, ai in enumerate(ais):
                        out["anlagen"][ai][sz][k][m] = betrag[k] * sl[j] / s if s else 0.0
                for ai in ais:
                    out["anlagen"][ai][sz]["afa"][m] = afa[ai][m]
    for e in out["anlagen"]:
        for sz in e:
            for k in e[sz]:
                e[sz][k] = [round(v, 3) for v in e[sz][k]]
    return out


# =====================================================================================================
# Fehlerfälle (Abb. 3.137): fehlerhafte Mengen je Produktgruppe, Monat, Fehlerart und Fehlergrund
# =====================================================================================================
FEHLERKATEGORIEN = [("Fehlbedienung", ["Teil falsch eingesetzt", "Vorgang zu spät beendet", "Fehlende Eingangskontrolle"]),
                    ("Schlechtes Einsatzmaterial", ["Vorgang zu schnell ausgelöst", "Lieferantenproblem"]),
                    ("Fehlerhafter Auftrag", ["Fehlende Information"]),
                    ("Maschineller Fehler", ["Störung Druckgießzelle", "Störung Bearbeitungszentrum", "Stromausfall"])]
# Grundgewicht je Fehlerart (Ausschuss, 2. Wahl, Reklamation) und Fehlergrund (Reihenfolge wie oben, 9 Gründe)
FEHLER_GEWICHT = {"ausschuss": [.10, .06, .04, .16, .14, .02, .22, .18, .08],
                  "zweite_wahl": [.16, .12, .06, .14, .16, .04, .14, .14, .04],
                  "reklamation": [.18, .08, .16, .06, .12, .22, .08, .08, .02]}


def _fehler(M, seed):
    """Zeilen [monat, produktgruppe, fehlerart, grund, menge, faelle]: Ausschuss, 2. Wahl und Reklamationen (Stück) der
    Artikel einer Produktgruppe je Monat (Januar 2026 – Juni 2027), verteilt auf neun Fehlergründe; Summe je Monat,
    Produktgruppe und Fehlerart = Mengen des Basismodells. 2027 steigen Materialfehler (Zink, März–Mai) und Störungen
    der Druckgießzelle 2 und des Bearbeitungszentrums 1. faelle = Anzahl Fehlermeldungen (Menge / Ø Stück je Meldung)."""
    S = M["stamm"]
    A = S["artikel"]
    Q = M["produktion"]["mengen"]["ist"]
    r = _rng("fehler", seed)
    gruende = [(ki, g) for ki, (_, gs) in enumerate(FEHLERKATEGORIEN) for g in gs]
    zeilen = []
    for m in range(24, 42):
        jahr, mo = 2024 + m // 12, m % 12
        for pg in range(len(S["produktgruppen"])):
            arts = [a for a in range(len(A)) if A[a]["pg"] == pg]
            for fa, gew in FEHLER_GEWICHT.items():
                menge = sum(Q[fa][a][m] for a in arts)
                if menge <= 0:
                    continue
                w = list(gew)
                if jahr == 2027:
                    w[3] *= 1.0 + (1.2 if 2 <= mo <= 4 else 0.4)       # Vorgang zu schnell ausgelöst (Zinklegierung)
                    w[4] *= 1.5                                          # Lieferantenproblem
                    w[6] *= 1.0 + (1.0 if mo >= 3 else 0.3)             # Störung Druckgießzelle 2
                    w[7] *= 1.4
                w = [x * (1 + r.uniform(-0.25, 0.25)) for x in w]
                s = sum(w)
                rest = menge
                stueck = max(1.0, sum(A[a]["losgroesse"] for a in arts) / len(arts) * 0.04)
                for j, (ki, g) in enumerate(gruende):
                    q = rest if j == len(gruende) - 1 else int(round(menge * w[j] / s))
                    q = max(0, min(q, rest))
                    rest -= q
                    if q:
                        zeilen.append([m, pg, fa, j, q, max(1, int(round(q / stueck)))])
    return {"kategorien": [k for k, _ in FEHLERKATEGORIEN], "gruende": [{"kategorie": ki, "name": g} for ki, g in gruende],
            "fehlerarten": {"ausschuss": "Ausschuss", "zweite_wahl": "2. Wahl", "reklamation": "Reklamation"},
            "spalten": ["monat", "produktgruppe", "fehlerart", "grund", "menge", "faelle"], "zeilen": zeilen}


# =====================================================================================================
# Kennzahlen für Teilmengen (Formeln wie kennzahlen() im Basismodell)
# =====================================================================================================
def anlagen_kz(M, sz, monate, anlagen=None):
    """Auslastungsgrad, Anlagenauslastungsgrad, Verfügbarkeit, Leistungsgrad, Qualitätsrate, OEE, Rüst- und
    Störquote für eine Anlagenauswahl (Indizes) – sz 'ist' (inkl. Forecast ab Juli 2027), 'plan' oder 'vj'."""
    monate = list(monate)
    if sz == "vj":
        sz, monate = "ist", [m - 12 for m in monate]
    T = M["produktion"]["anlagen"][sz]
    ais = range(len(M["stamm"]["anlagen"])) if anlagen is None else anlagen
    sm = lambda f: sum(T[f][ai][m] for ai in ais for m in monate)
    bel, pk, kal, lauf, soll = sm("belegung"), sm("plankap"), sm("kalender"), sm("laufzeit"), sm("sollzeit")
    qr = sum(T["sollzeit"][ai][m] * T["qualitaetsrate"][ai][m] for ai in ais for m in monate)
    if not pk or not lauf:
        return None
    return {"belegung": bel, "plankap": pk, "kalender": kal, "schicht": sm("schicht"), "laufzeit": lauf,
            "ruestzeit": sm("ruestzeit"), "stoerzeit": sm("stoerzeit"), "sollzeit": soll, "gutzeit": qr,
            "leerzeit": sm("leerzeit"), "zusatzschichten": sm("zusatzschichten"), "wartung": sm("wartung"),
            "auslastungsgrad": bel / pk, "anlagenauslastung": bel / kal, "verfuegbarkeit": lauf / pk,
            "leistungsgrad": soll / lauf, "qualitaetsrate": qr / soll, "oee": qr / pk,
            "ruestquote": sm("ruestzeit") / bel, "stoerquote": sm("stoerzeit") / bel}


def personal_kz(M, sz, monate, kst=None):
    """Produktivität, Produktivquote, Chargeable ratio für Fertigungskostenstellen (Liste von Nummern)."""
    monate = list(monate)
    if sz == "vj":
        sz, monate = "ist", [m - 12 for m in monate]
    H = M["personal"]["monate"][sz]
    ks = [i for i, k in enumerate(M["stamm"]["kostenstellen"]) if k["id"] in (kst or FERT_KST)]
    hs = lambda f: sum(H[f][ki][m] for ki in ks for m in monate)
    return {"produktivitaet": hs("produktiv") / hs("soll"), "produktivquote": hs("produktiv") / hs("ist"),
            "chargeable_ratio": (hs("produktiv") + hs("indirekt")) / hs("ist"), "produktiv": hs("produktiv"),
            "soll": hs("soll"), "ist": hs("ist")}


def fehlerquote(M, sz, monate, artikel=None):
    """Produktionsfehlerquote = (Ausschuss + 2. Wahl + Reklamation) / Bruttomenge für eine Artikelauswahl."""
    monate = list(monate)
    if sz == "vj":
        sz, monate = "ist", [m - 12 for m in monate]
    Q = M["produktion"]["mengen"][sz]
    arts = range(len(M["stamm"]["artikel"])) if artikel is None else artikel
    s = lambda f: sum(Q[f][a][m] for a in arts for m in monate)
    return (s("ausschuss") + s("zweite_wahl") + s("reklamation")) / s("brutto")


def termintreue(P, monate, artikel=None):
    """Anteil termintreuer Fertigungsaufträge (Isttermin ≤ Plantermin) an allen Aufträgen mit Plantermin im
    Zeitraum; nicht rückgemeldete Aufträge mit Plantermin vor dem Stichtag gelten als nicht termintreu.
    Liefert dict mit quote, anzahl, verzug (Ø Tage der rückgemeldeten Aufträge)."""
    ms, arts = set(monate), None if artikel is None else set(artikel)
    z = [f for f in P["auftraege"]["zeilen"] if f[14] in ms and (arts is None or f[1] in arts) and f[15] != "offen"]
    if not z:
        return None
    fertig = [f for f in z if f[9] is not None]
    ok = sum(1 for f in fertig if f[9] <= f[7])
    return {"quote": ok / len(z), "anzahl": len(z), "termintreu": ok,
            "verzug": sum(f[9] - f[7] for f in fertig) / len(fertig) if fertig else None,
            "d_fz": sum(f[11] - f[10] for f in fertig) / len(fertig) if fertig else None,
            "d_uz": sum(f[13] - f[12] for f in fertig) / len(fertig) if fertig else None}


if __name__ == "__main__":
    import runpy
    import time
    t0 = time.time()
    G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
    M = G["modell"]()
    t1 = time.time()
    P = produktion(M)
    print(f"Basismodell {t1 - t0:.1f} s, Bereichsmodul {time.time() - t1:.1f} s")
    h1, vj = range(36, 42), range(24, 30)
    A = M["stamm"]["artikel"]
    T = P["programm"]["ist"]
    print("Abstimmung DB-Rechnung Jan–Jun 2027 (Business Units 0–4), T€: Modul | Basismodell")
    for zl, dz in (("gesamtleistung", "gesamtleistung"), ("erloesschmaelerung", None), ("material", "material"),
                   ("fremdleistung", "fremdleistung"), ("fertigung", "fertigung"), ("db1", "db1"), ("mgk", "mgk"),
                   ("fgk", "fgk"), ("db2", "db2")):
        mod = sum(T[zl][a][m] for a in range(len(A)) for m in h1)
        if dz:
            bas = sum(M["finanzen"]["db"]["ist"][b][dz][m] for b in range(5) for m in h1)
        else:
            bas = sum(M["finanzen"]["db"]["ist"][b][k][m] for b in range(5) for m in h1
                      for k in ("skonti", "boni", "ausgangsfrachten"))
        print(f"  {zl:20s} {mod:12,.1f} {bas:12,.1f}  Δ {mod - bas:+.2f}")
    for sz in ("plan",):
        mod = sum(P["programm"][sz]["db1"][a][m] for a in range(len(A)) for m in h1)
        bas = sum(M["finanzen"]["db"][sz][b]["db1"][m] for b in range(5) for m in h1)
        print(f"  db1 Plan            {mod:12,.1f} {bas:12,.1f}  Δ {mod - bas:+.2f}")
    kal = sum(T[k + "_kalk"][a][m] for k in ("material", "fremdleistung", "fertigung") for a in range(len(A)) for m in h1)
    ist = sum(T[k][a][m] for k in ("material", "fremdleistung", "fertigung") for a in range(len(A)) for m in h1)
    print(f"Kosten der Produktion Jan–Jun 2027: kalkulatorisch {kal:,.0f} T€, Ist {ist:,.0f} T€ (Δ {ist - kal:+,.0f})")
    fs = sum(P["stunden"]["ist"]["fertigung"][a][m] for a in range(len(A)) for m in h1)
    ms = sum(P["stunden"]["ist"]["maschine"][a][m] for a in range(len(A)) for m in h1)
    pw = sum(T["produktionswert"][a][m] for a in range(len(A)) for m in h1)
    print(f"Fertigungsstunden {fs:,.0f} h, Maschinenstunden {ms:,.0f} h, Produktionswert {pw:,.0f} T€ "
          f"→ Arbeitsproduktivität {pw * 1000 / fs:,.1f} €/h, Maschinenproduktivität {pw * 1000 / ms:,.1f} €/h")
    k = G["kennzahlen"](M, "ist", h1)
    a_kz = anlagen_kz(M, "ist", h1)
    print(f"Kontrolle Formeln: OEE {a_kz['oee']:.4f} = {k['oee']:.4f}, Auslastungsgrad {a_kz['auslastungsgrad']:.4f} = "
          f"{k['auslastungsgrad']:.4f}, Produktivquote {personal_kz(M, 'ist', h1)['produktivquote']:.4f} = "
          f"{k['produktivquote']:.4f}, Fehlerquote {fehlerquote(M, 'ist', h1):.4f} = {k['produktionsfehlerquote']:.4f}")
    fa = P["auftraege"]["zeilen"]
    tt, tv = termintreue(P, h1), termintreue(P, vj)
    print(f"Fertigungsaufträge {len(fa)}; Termintreue Jan–Jun 2027 {tt['quote'] * 100:.1f} % ({tt['anzahl']} Aufträge, "
          f"Ø Verzug {tt['verzug']:.1f} Tage, Ø ΔFZ {tt['d_fz']:.1f}, Ø ΔÜZ {tt['d_uz']:.1f}); "
          f"Vorjahr {tv['quote'] * 100:.1f} % (Ø Verzug {tv['verzug']:.1f})")
    print("  je Monat 2027:", [round(termintreue(P, [m])["quote"] * 100, 1) for m in h1])
    st = {}
    for f in fa:
        st[f[15]] = st.get(f[15], 0) + 1
    print("  Status:", st)
    print("Kostenstellen Jan–Jun 2027 (T€ Ist | Plan, Belegungszeit Ist | Plan):")
    for k in P["kostenstellen"]:
        ist = sum(v[m][0] + v[m][1] for v in k["kosten"]["ist"].values() for m in h1)
        pl = sum(v[m][0] + v[m][1] for v in k["kosten"]["plan"].values() for m in h1)
        il = sum(k["ilv"]["ist"][x][m] for x in k["ilv"]["ist"] for m in h1)
        bi = sum(k["bezug"]["ist"]["belegung"][m] for m in h1)
        bp = sum(k["bezug"]["plan"]["belegung"][m] for m in h1)
        print(f"  {k['id']} {k['name']:26s} {ist:8,.0f} | {pl:8,.0f}  ILV {il:6,.0f}  BZG {bi:7,.0f} | {bp:7,.0f} "
              f"(BG {bi / bp * 100:.1f} %)")
    q = P["forecast_q3"]
    print(f"Forecast Q3: AB {sum(x['ab'] for x in q):,} St., disp. Aufträge {sum(x['disp'] for x in q):,}, "
          f"Absatz FC {sum(sum(x['absatz_fc']) for x in q):,}, Produktion FC {sum(sum(x['prod_fc']) for x in q):,}, "
          f"EB {sum(x['eb'] for x in q):,}")
