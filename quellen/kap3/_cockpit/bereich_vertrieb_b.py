#!/usr/bin/env python3
"""Bereichsmodul Vertrieb, Teil b (Paket vertrieb_b, Abb. 3.115–3.122) zum Cockpit-Basismodell (Kap. 3.9, 6. Auflage).

Baut auf bereich_vertrieb_a.py auf (Hierarchie, Paar-Werte, Angebote) und ergänzt, ohne etwas zu überschreiben:
  verkaufschancen()  – Verkaufschancen als Einzelsätze über sechs Prozessstufen, abgestimmt auf die Angebote
  marktpreise()      – Marktpreis je Artikel und Monat (Januar 2026 bis Juni 2027, € je Stück)
  reklamationen()    – Reklamationsfälle (Rücknahme, Gutschrift, Storno), abgestimmt auf die Reklamationsmengen
  offene_posten()    – offene Rechnungen am Stichtag mit Überfälligkeit und Mahnstufe (= Forderungen der Bilanz)
  zahlungen()        – Zahlungseingänge je Kunde und Monat, fristgerecht oder verspätet
Beschreibung: README_vertrieb_b.md. Direkt aufgerufen gibt das Modul Kontrollsummen aus.

Nutzung in einem daten_*.py:
    B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_b.py"))
    V, G, M = B["V"], B["G"], B["M"]()      # Bereichsmodul a, Basismodul, Basismodell
"""
import os
import random
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
V = runpy.run_path(os.path.join(HIER, "bereich_vertrieb_a.py"))
G = V["G"]
SEED, IST, N, T0 = G["SEED"], G["IST"], G["N"], G["T0"]
M = V["M"]
monatsende_tag = V["monatsende_tag"]
monat_von_tag = V["_monat_von_tag"]
_C = {}

STUFEN = ["Aufnahme", "Selektion", "Projektierung", "Angebot", "Verhandlung", "Auftrag"]
STUFEN_WAHRSCHEINLICHKEIT = [0.05, 0.10, 0.20, 0.40, 0.70]          # offene Chancen je Stufe (wie Angebotsphasen)
FRUEHE_GRUENDE = ["Kein Bedarf", "Budget fehlt", "Technisch nicht lösbar", "Wettbewerber gesetzt", "Keine Rückmeldung"]
REKLAMATIONSGRUENDE = ["Funktionsmangel", "Oberflächenfehler", "Maßabweichung", "Transportschaden", "Falschlieferung",
                       "Mengenabweichung", "Rechnungsfehler"]
MAHNGRENZEN = [11, 21, 31]                # Tage überfällig, ab denen Mahnstufe 1, 2, 3 gilt
KLASSEN = [(1, 10, "1–10 Tage"), (11, 20, "11–20 Tage"), (21, 30, "21–30 Tage"), (31, 9999, "über 30 Tage")]


def rng(teil):
    return random.Random(f"{SEED}/vertrieb_b/{teil}")


def monatserster_tag(m):
    return monatsende_tag(m - 1) + 1


# =====================================================================================================
# Angebote, fortgeschrieben über den Stichtag (Abb. 3.115, 3.116)
# =====================================================================================================
def angebote():
    """Angebote aus bereich_vertrieb_a.angebote() plus offene Angebote, die dort fehlen: Gewonnene Angebote entstehen
    in Teil a aus Kundenaufträgen, und Aufträge mit Eingang nach dem Stichtag gibt es im Basismodell nicht. Ohne
    Ergänzung fielen Angebotseingang im Juni 2027 und offene Angebote am 30.06.2027 auf etwa ein Viertel. Ergänzt
    werden Angebote des Vorjahres, die am 30.06.2026 offen waren (Angebotsdatum ≤ Stichtag − 365 < Entscheidung),
    um 365 Tage verschoben, Wert × 1,06, nur für Kunden, die im Juni 2027 noch Kunde sind, zufällig ausgedünnt, so
    dass der offene Bestand am 30.06.2027 (mit den offenen Angeboten aus Teil a) dem Bestand am 30.06.2026 entspricht;
    Status offen, Phase und Wahrscheinlichkeit wie in Teil a. Spalten wie in Teil a; Nummern ab 900001."""
    if "A" in _C:
        return _C["A"]
    MM = M()
    st = MM["zeit"]["stichtag_tag"]
    K = MM["stamm"]["kunden"]
    basis = V["angebote"]()
    r = rng("angebote_fortschreibung")
    vj = [z for z in basis["zeilen"] if z[7] is not None and z[4] <= st - 365 < z[7]]
    n_offen = sum(1 for z in basis["zeilen"] if z[6] == "offen")
    p = max(0.0, (len(vj) - n_offen) / len(vj))      # offener Bestand am Stichtag = Bestand am Vorjahresstichtag
    neu = []
    for z in vj:
        nr, ki, vk, ag, datum, betrag, status, ent = z[:8]
        if r.random() >= p or (K[ki]["ende"] is not None and K[ki]["ende"] <= IST - 1):
            continue
        alter = st - (datum + 365)
        ph = 0 if alter < 7 else r.choices(range(3), weights=[1, 4, 5])[0]
        neu.append([900001 + len(neu), ki, vk, ag, datum + 365, round(betrag * 1.06, 3), "offen", None, 0.0, None, None,
                    *V["PHASEN"][ph]])
    zeilen = sorted(basis["zeilen"] + neu, key=lambda z: (z[4], z[1], z[3]))
    _C["A"] = {"spalten": basis["spalten"], "zeilen": zeilen, "ergaenzt": len(neu)}
    return _C["A"]


# =====================================================================================================
# Verkaufschancen (Abb. 3.116)
# =====================================================================================================
def verkaufschancen():
    """Verkaufschancen (Produktgeschäft) als Einzelsätze, Beginn ab etwa September 2025 (vollständig für Abschlüsse ab
    Januar 2026). Jedes Angebot aus angebote() mit Datum ab 01.11.2025 ist eine Chance, die mindestens die Stufe Angebot erreicht hat (gewonnen = Stufe
    Auftrag, Σ Auftragswert der im Zeitraum gewonnenen Chancen = Auftragseingang). Dazu kommen Chancen, die schon
    in Aufnahme, Selektion oder Projektierung ausscheiden. Am Stichtag noch laufende Chancen sind offen.
    Spalten: nr, kunde, verkaeufer, artikelgruppe, wert (T€), beginn (Tag), stufe (Index der letzten erreichten
    Stufe), status ('gewonnen' | 'verloren' | 'offen'), ende (Tag | None), tage (Verweildauer je Stufe 0–4, None =
    nicht erreicht), grund, angebot (nr | None), auftragswert (T€, nur gewonnen). Offene Chancen in Aufnahme und
    Selektion am Stichtag: wie am Vorjahresstichtag (verschoben um 365 Tage, Wert × 1,06)."""
    if "VC" in _C:
        return _C["VC"]
    MM = M()
    AG = MM["stamm"]["artikelgruppen"]
    st = MM["zeit"]["stichtag_tag"]
    start = monatserster_tag(22)
    r = rng("chancen")
    out = []

    def vorlauf(ag):
        lang = 14 if AG[ag]["pg"] in (6, 7) else 0          # Linear- und Steuerungsmodule: längere Projektierung
        return [r.randint(1, 8), r.randint(3, 15), r.randint(4, 20) + lang]

    for z in angebote()["zeilen"]:
        nr, ki, vk, ag, datum, betrag, status, ent, ae, grund = z[:10]
        if datum < start:
            continue
        v = vorlauf(ag)
        if status == "gewonnen":
            tot = max(2, ent - datum)
            ta = max(1, int(round(tot * r.uniform(0.35, 0.65))))
            out.append([ki, vk, ag, betrag, datum - sum(v), 5, "gewonnen", ent, v + [ta, tot - ta], None, nr, ae])
        elif status == "verloren":
            tot = max(2, ent - datum)
            if r.random() < (0.35 if grund == "Preis" else 0.6):
                out.append([ki, vk, ag, betrag, datum - sum(v), 3, "verloren", ent, v + [tot, None], grund, nr, 0.0])
            else:
                ta = max(1, int(round(tot * r.uniform(0.35, 0.65))))
                out.append([ki, vk, ag, betrag, datum - sum(v), 4, "verloren", ent, v + [ta, tot - ta], grund, nr, 0.0])
        else:                                                # offen: Phase aus angebote()
            lauf = max(1, st - datum)
            if z[11] == "Anfrage":
                out.append([ki, vk, ag, betrag, datum - v[0] - v[1], 2, "offen", None, [v[0], v[1], lauf, None, None],
                            None, nr, 0.0])
            elif z[11] == "Angebot":
                out.append([ki, vk, ag, betrag, datum - sum(v), 3, "offen", None, v + [lauf, None], None, nr, 0.0])
            else:
                ta = max(1, int(round(lauf * r.uniform(0.35, 0.65))))
                out.append([ki, vk, ag, betrag, datum - sum(v), 4, "offen", None, v + [ta, max(1, lauf - ta)], None, nr,
                            0.0])
        # früh ausgeschiedene Chancen im Umfeld des Angebots (ohne Angebot)
        for stufe, p in ((0, 0.45), (1, 0.54), (2, 0.25)):
            if r.random() >= p:
                continue
            w = vorlauf(ag)
            beginn = datum - sum(v) + r.randint(-15, 15)
            if beginn > st:
                continue
            tage, t, offen = [None] * 5, beginn, None
            for s in range(stufe + 1):
                if t + w[s] > st:
                    tage[s], offen = max(1, st - t), s
                    break
                tage[s] = w[s]
                t += w[s]
            wert = round(betrag * r.uniform(0.5, 1.5), 3)
            if offen is not None:
                out.append([ki, vk, ag, wert, beginn, offen, "offen", None, tage, None, None, 0.0])
            else:
                out.append([ki, vk, ag, wert, beginn, stufe, "verloren", t, tage,
                            FRUEHE_GRUENDE[r.choices(range(5), weights=[3, 2, 2, 2, 3])[0]], None, 0.0])
    # offene Chancen der frühen Stufen am Stichtag: Chancen, die am Vorjahresstichtag in Aufnahme oder Selektion
    # standen, um 365 Tage verschoben (ihre Angebote lägen nach dem Stichtag und fehlen deshalb oben)
    K = MM["stamm"]["kunden"]
    t1, zus = st - 365, []
    for x in out:
        ki, vk, ag, wert, beginn, stufe, status, ende, tage = x[:9]
        if beginn > t1 or (ende is not None and ende <= t1) or (K[ki]["ende"] is not None and K[ki]["ende"] <= IST - 1):
            continue
        t, pos = beginn, None
        for sx in range(5):
            if tage[sx] is None:
                break
            if t + tage[sx] > t1:
                pos = sx
                break
            t += tage[sx]
        if pos not in (0, 1):
            continue
        neu_t = [*tage[:pos], max(1, t1 - t)] + [None] * (4 - pos)
        zus.append([ki, vk, ag, round(wert * 1.06, 3), beginn + 365, pos, "offen", None, neu_t, None, None, 0.0])
    out += zus
    out.sort(key=lambda x: (x[4], x[0], x[2]))
    _C["VC"] = {"spalten": ["nr", "kunde", "verkaeufer", "artikelgruppe", "wert", "beginn", "stufe", "status", "ende",
                            "tage", "grund", "angebot", "auftragswert"],
                "zeilen": [[i + 1, *x] for i, x in enumerate(out)]}
    return _C["VC"]


# =====================================================================================================
# Marktpreise (Abb. 3.117)
# =====================================================================================================
def preise_netto():
    """Eigene Preise je Artikel (Produkte) und Monat 24 … 41: {artikel: [[menge, listenumsatz, umsatz] je Monat]}."""
    if "PN" in _C:
        return _C["PN"]
    na = len(M()["stamm"]["artikel"])
    out = {a: [[0.0, 0.0, 0.0] for _ in range(18)] for a in range(na)}
    for (k, a), d in V["paare"]()["ist"].items():
        if a >= na:
            continue
        for m, v in d.items():
            if 24 <= m < 42:
                x = out[a][m - 24]
                x[0] += v[10]
                x[1] += v[0]
                x[2] += v[2]
    _C["PN"] = out
    return out


def marktpreise():
    """Marktpreis je Artikel und Monat (Januar 2026 … Juni 2027), € je Stück: {artikel: [18 Werte]}. Erfunden als
    Durchschnitt der Wettbewerbspreise (Preisbeobachtung des Vertriebs): Niveau 2026 = eigener Ø VK-Netto 2026 ×
    0,97 … 1,05; 2026 leicht steigend. 2027 geben die Wettbewerber den Zinkpreis weiter: Schubkastenführungen und
    Zinkdruckgussbeschläge (Produktgruppen 4, 5) bis Juni +7 … +9 %, übrige Artikel +2,5 … +4,5 %."""
    if "MP" in _C:
        return _C["MP"]
    A = M()["stamm"]["artikel"]
    PN = preise_netto()
    r = rng("marktpreise")
    out = {}
    for a, art in enumerate(A):
        menge = sum(x[0] for x in PN[a][:12])
        basis = sum(x[2] for x in PN[a][:12]) / menge * 1000 if menge else art["listenpreis"] * 0.88
        niveau = basis * r.uniform(0.97, 1.05)
        zink = art["pg"] in (4, 5)
        ziel = r.uniform(0.07, 0.09) if zink else r.uniform(0.025, 0.045)
        sprung = ziel * (0.35 if zink else 0.65)
        reihe = []
        for i in range(18):
            if i < 12:
                f = 1 + 0.001 * (i - 5.5)
            else:
                f = 1 + sprung + (ziel - sprung) * (i - 12) / 5
            reihe.append(round(niveau * f * (1 + r.uniform(-0.002, 0.002)), 3 if niveau < 10 else 2))
        out[a] = reihe
    _C["MP"] = out
    return out


# =====================================================================================================
# Reklamationen, Rückläufe, Gutschriften (Abb. 3.121)
# =====================================================================================================
def reklamationen():
    """Reklamationsfälle Januar 2026 … Juni 2027 (Produktgeschäft) als Einzelsätze. Die reklamierte Menge je Artikel
    und Monat entspricht M["produktion"]["mengen"]["ist"]["reklamation"] (Reklamationsquote 0,34 %); sie wird auf
    Kunden verteilt, die den Artikel im Monat bezogen haben. Rechnungsfehler sind zusätzliche Fälle ohne Menge.
    Spalten: nr, kunde, artikel, monat, tag, grund, menge (reklamiert, Stück), ruecknahme (Stück), gutschrift (T€),
    storno_lieferschein (0/1), storno_rechnung (0/1), anerkannt (0/1).
    Gutschriften sind im Basismodell nicht gebucht; der Umsatz gilt als Wert vor Gutschriften."""
    if "RK" in _C:
        return _C["RK"]
    MM = M()
    A = MM["stamm"]["artikel"]
    RK = MM["produktion"]["mengen"]["ist"]["reklamation"]
    bezug = {}
    for (k, a), d in V["paare"]()["ist"].items():
        if a >= len(A):
            continue
        for m, v in d.items():
            if 24 <= m < 42 and v[10] > 0:
                bezug.setdefault((a, m), []).append((k, v[10], v[2]))
    r = rng("reklamationen")
    out = []
    for m in range(24, 42):
        t0, t1 = monatserster_tag(m), monatsende_tag(m)
        for a in range(len(A)):
            rest = int(round(RK[a][m]))
            kunden = sorted(bezug.get((a, m), []))
            if rest <= 0 or not kunden:
                continue
            n = min(len(kunden), r.randint(1, 4), rest)
            wahl = []
            pool = kunden[:]
            for _ in range(n):
                i = r.choices(range(len(pool)), weights=[x[1] for x in pool])[0]
                wahl.append(pool.pop(i))
            anteile = [r.uniform(0.3, 1.0) for _ in wahl]
            for j, (k, menge, umsatz) in enumerate(wahl):
                q = rest if j == n - 1 else max(1, int(round(RK[a][m] * anteile[j] / sum(anteile))))
                q = min(q, rest)
                rest -= q
                if q <= 0:
                    continue
                gew = [30, 34 if A[a]["pg"] == 5 else 18, 15, 15, 12, 8]
                g = r.choices(range(6), weights=gew)[0]
                anerkannt = 1 if r.random() < 0.88 else 0
                p_rueck = [0.7, 0.5, 0.6, 0.8, 1.0, 0.0][g]
                rueck = q if anerkannt and r.random() < p_rueck else 0
                preis = umsatz / menge
                if not anerkannt:
                    gut = 0.0
                elif rueck or g == 5:
                    gut = q * preis
                else:
                    gut = q * preis * r.uniform(0.2, 0.5)             # Minderung ohne Rücknahme
                sl = 1 if g in (4, 5) and anerkannt else 0
                sr = 1 if sl and r.random() < 0.7 else 0
                out.append([k, a, m, r.randint(t0, t1), REKLAMATIONSGRUENDE[g], q, rueck, round(gut, 3), sl, sr,
                            anerkannt])
        # Rechnungsfehler (Preis- oder Konditionsdifferenz): Rechnung storniert, Gutschrift über die Differenz
        paare_m = sorted((a, k, u) for (a, mm), lst in bezug.items() if mm == m for k, _, u in lst)
        for _ in range(r.randint(6, 12) + (3 if m >= 36 else 0)):
            a, k, u = paare_m[r.choices(range(len(paare_m)), weights=[x[2] for x in paare_m])[0]]
            out.append([k, a, m, r.randint(t0, t1), REKLAMATIONSGRUENDE[6], 0, 0, round(u * r.uniform(0.005, 0.03), 3),
                        0, 1, 1])
    out.sort(key=lambda x: (x[3], x[0], x[1]))
    _C["RK"] = {"spalten": ["nr", "kunde", "artikel", "monat", "tag", "grund", "menge", "ruecknahme", "gutschrift",
                            "storno_lieferschein", "storno_rechnung", "anerkannt"],
                "zeilen": [[i + 1, *x] for i, x in enumerate(out)]}
    return _C["RK"]


# =====================================================================================================
# Offene Posten und Zahlungen (Abb. 3.122)
# =====================================================================================================
def mahnstufe(tage):
    """Mahnstufe nach Tagen über der Fälligkeit: 0 (bis 10 Tage), 1 (ab 11), 2 (ab 21), 3 (ab 31)."""
    return sum(1 for g in MAHNGRENZEN if tage >= g)


def klasse(tage):
    """Index der Überfälligkeitsklasse (KLASSEN), None = nicht fällig."""
    if tage <= 0:
        return None
    return next(i for i, (a, b, _) in enumerate(KLASSEN) if a <= tage <= b)


def offene_posten(stichtag=None):
    """Offene Rechnungen an einem Stichtag (Tag; Standard 30.06.2027): Rechnungsdatum ≤ Stichtag, Zahlung offen oder
    nach dem Stichtag. Am 30.06.2027 gilt Σ Betrag = Forderungen aus Lieferungen und Leistungen der Bilanz.
    Warenrechnungen (WR) aus den Kundenaufträgen (Rechnung = Lieferung), Teilschluss- und Schlussrechnungen (TS, SR)
    der Objektprojekte. Spalten: typ, nummer, kunde, datum, faellig, betrag (T€), tage (über Fälligkeit, ≤ 0 = nicht
    fällig), mahnstufe, projekt (Index | None)."""
    MM = M()
    st = MM["zeit"]["stichtag_tag"] if stichtag is None else stichtag
    if ("OP", st) in _C:
        return _C[("OP", st)]
    out = []
    for x in MM["vertrieb"]["auftraege"]["zeilen"]:
        if x[8] <= st and (x[10] is None or x[10] > st):
            t = st - x[9]
            out.append(["WR", f"R{x[0]:06d}", x[1], x[8], x[9], x[4], t, mahnstufe(t), None])
    lfd = {}
    for x in MM["vertrieb"]["projektrechnungen"]["zeilen"]:
        lfd[x[0]] = lfd.get(x[0], 0) + 1
        if x[3] <= st and (x[5] is None or x[5] > st):
            p = MM["projekte"][x[0]]
            t = st - x[4]
            out.append(["TS" if x[1] == "TSR" else "SR", f"{p['id']}-{lfd[x[0]]:02d}", p["kunde"], x[3], x[4], x[2], t,
                        mahnstufe(t), x[0]])
    out.sort(key=lambda z: (z[2], z[4], z[1]))
    _C[("OP", st)] = {"spalten": ["typ", "nummer", "kunde", "datum", "faellig", "betrag", "tage", "mahnstufe",
                                  "projekt"], "zeilen": out}
    return _C[("OP", st)]


def forderungen_kunde():
    """Forderungen aus Lieferungen und Leistungen je Kunde zum Monatsende, Monat 0 … 41 (T€): {kunde: [42 Werte]}.
    Σ über die Kunden = M["vertrieb"]["forderungen"] (Rechnungen vor 2024 im Anfangsbestand wie im Basismodell)."""
    if "FK" in _C:
        return _C["FK"]
    MM = M()
    st = MM["zeit"]["stichtag_tag"]
    posten = [(x[1], x[8], x[10], x[4]) for x in MM["vertrieb"]["auftraege"]["zeilen"] if x[8] <= st] + \
             [(MM["projekte"][x[0]]["kunde"], x[3], x[5], x[2]) for x in MM["vertrieb"]["projektrechnungen"]["zeilen"]]
    delta = {}
    for k, rd, zd, b in posten:
        mr, mz = monat_von_tag(rd), (monat_von_tag(zd) if zd is not None else N)
        if mr < 0 and mz < 0:                         # vor 2024 gestellt und bezahlt
            continue
        d = delta.setdefault(k, [0.0] * (N + 1))
        d[max(0, mr)] += b                            # vor 2024 gestellt: Anfangsbestand
        if mz < N:
            d[max(0, mz)] -= b
    out = {}
    for k, d in delta.items():
        s, r = 0.0, []
        for m in range(IST):
            s += d[m]
            r.append(round(s, 3))
        out[k] = r
    _C["FK"] = out
    return out


def zahlungen():
    """Zahlungseingänge je Kunde und Monat 0 … 41 (Waren- und Projektrechnungen):
    {(kunde, monat): [betrag, fristgerecht (Zahlung ≤ Fälligkeit), anzahl, anzahl_fristgerecht, verzugstage × betrag]}
    und Rechnungsausgang {(kunde, monat): betrag} unter 'rechnungen'."""
    if "ZA" in _C:
        return _C["ZA"]
    MM = M()
    st = MM["zeit"]["stichtag_tag"]
    zahl, rech = {}, {}
    posten = [(x[1], x[8], x[9], x[10], x[4]) for x in MM["vertrieb"]["auftraege"]["zeilen"]] + \
             [(MM["projekte"][x[0]]["kunde"], x[3], x[4], x[5], x[2]) for x in MM["vertrieb"]["projektrechnungen"]["zeilen"]]
    for k, rd, fd, zd, b in posten:
        if 0 <= rd <= st:
            key = (k, monat_von_tag(rd))
            rech[key] = rech.get(key, 0.0) + b
        if zd is not None and 0 <= zd <= st:
            v = zahl.setdefault((k, monat_von_tag(zd)), [0.0, 0.0, 0, 0, 0.0])
            v[0] += b
            v[2] += 1
            if zd <= fd:
                v[1] += b
                v[3] += 1
            v[4] += max(0, zd - fd) * b
    _C["ZA"] = {"zahlungen": zahl, "rechnungen": rech}
    return _C["ZA"]


def kontrollen():
    MM = M()
    out = {}
    VC = verkaufschancen()["zeilen"]
    e0, e1 = monatserster_tag(36), monatsende_tag(41)
    gew = sum(z[12] for z in VC if z[7] == "gewonnen" and e0 <= z[8] <= e1)
    out["abw_chancen_gewonnen_auftragseingang_2027h1"] = round(gew - G["kennzahlen"](MM, "ist", range(36, 42))["auftragseingang"], 3)
    RKM = MM["produktion"]["mengen"]["ist"]["reklamation"]
    soll = sum(int(round(RKM[a][m])) for a in range(len(RKM)) for m in range(36, 42))
    out["abw_reklamationsmenge_2027h1"] = sum(z[6] for z in reklamationen()["zeilen"] if 36 <= z[3] <= 41) - soll
    out["abw_offene_posten_bilanz"] = round(sum(z[5] for z in offene_posten()["zeilen"]) - MM["vertrieb"]["forderungen"][41], 3)
    FK = forderungen_kunde()
    out["max_abw_forderungen_kunden"] = round(max(abs(sum(v[m] for v in FK.values()) - MM["vertrieb"]["forderungen"][m])
                                                  for m in range(IST)), 3)
    return out


if __name__ == "__main__":
    import collections
    MM = M()
    print("Kontrollen:", kontrollen())
    AA = angebote()
    print(f"Angebote ergänzt {AA['ergaenzt']}; offen 30.06.2027 {sum(1 for z in AA['zeilen'] if z[6] == 'offen')} "
          f"({sum(z[5] for z in AA['zeilen'] if z[6] == 'offen'):.0f} T€); Eingang Juni 2027 "
          f"{sum(1 for z in AA['zeilen'] if monat_von_tag(z[4]) == 41)}, Mai {sum(1 for z in AA['zeilen'] if monat_von_tag(z[4]) == 40)}")
    VC = verkaufschancen()["zeilen"]
    e0, e1 = monatserster_tag(36), monatsende_tag(41)
    zu = [z for z in VC if z[7] != "offen" and e0 <= z[8] <= e1]
    print(f"Chancen gesamt {len(VC)}, abgeschlossen Jan–Jun 2027 {len(zu)}, offen {sum(1 for z in VC if z[7] == 'offen')}")
    for s, name in enumerate(STUFEN):
        err = [z for z in zu if z[6] >= s]
        verl = [z for z in zu if z[6] == s and z[7] == "verloren"]
        tg = [z[9][s] for z in err if s < 5 and z[9][s] is not None]
        off = [z for z in VC if z[7] == "offen" and z[6] == s]
        print(f"  {name:14s} erreicht {len(err):6d}  verloren {len(verl):6d}  weiter {(1 - len(verl) / max(1, len(err))) * 100:5.1f} %  "
              f"Ø Tage {sum(tg) / max(1, len(tg)):5.1f}  offen {len(off):4d} ({sum(z[4] for z in off):7.0f} T€)")
    MP, PN = marktpreise(), preise_netto()
    for a in (0, 30, 36):
        x = PN[a]
        print("Preis", MM["stamm"]["artikel"][a]["id"], "netto Jun26/Jun27", round(x[5][2] / x[5][0] * 1000, 2),
              round(x[17][2] / x[17][0] * 1000, 2), "Markt", MP[a][5], MP[a][17])
    R = reklamationen()["zeilen"]
    h = [z for z in R if 36 <= z[3] <= 41]
    v = [z for z in R if 24 <= z[3] <= 29]
    for name, zz, ms in (("2027", h, range(36, 42)), ("2026", v, range(24, 30))):
        ab = sum(MM["produktion"]["mengen"]["ist"]["absatz"][a][m] for a in range(60) for m in ms)
        um = sum(x[2] for a in range(60) for i, x in enumerate(preise_netto()[a]) if i + 24 in ms)
        print(f"Reklamationen Jan–Jun {name}: Fälle {len(zz)}, Menge {sum(z[6] for z in zz)} ({sum(z[6] for z in zz) / ab * 100:.2f} %), "
              f"Rücknahme {sum(z[7] for z in zz)} ({sum(z[7] for z in zz) / ab * 100:.2f} %), Gutschriften {sum(z[8] for z in zz):.0f} T€ "
              f"({sum(z[8] for z in zz) / um * 100:.2f} % vom Umsatz Produkte), Storno LS {sum(z[9] for z in zz)}, RE {sum(z[10] for z in zz)}")
    OP = offene_posten()["zeilen"]
    c = collections.Counter()
    for z in OP:
        c[klasse(z[6])] += z[5]
    print(f"Offene Posten {len(OP)}: {sum(z[5] for z in OP):.0f} T€, überfällig {sum(z[5] for z in OP if z[6] > 0):.0f} T€",
          {("nicht fällig" if k is None else KLASSEN[k][2]): round(v) for k, v in c.items()},
          "Mahnstufen", dict(collections.Counter(z[7] for z in OP)))
    Z = zahlungen()["zahlungen"]
    for name, ms in (("2027", range(36, 42)), ("2026", range(24, 30))):
        b = sum(v[0] for (k, m), v in Z.items() if m in ms)
        f = sum(v[1] for (k, m), v in Z.items() if m in ms)
        print(f"Zahlungseingang Jan–Jun {name}: {b:.0f} T€, fristgerecht {f / b * 100:.1f} %")
