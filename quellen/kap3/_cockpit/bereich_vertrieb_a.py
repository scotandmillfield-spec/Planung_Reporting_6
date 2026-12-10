#!/usr/bin/env python3
"""Bereichsmodul Vertrieb (Paket vertrieb_a, Abb. 3.108–3.114) zum Cockpit-Basismodell (Kap. 3.9, 6. Auflage).

Lädt das Basismodell (cockpit_modell.py) und leitet daraus zusätzliche Vertriebsdaten ab. Bestehende Werte werden
nie überschrieben; alle Summen stimmen mit dem Basismodell überein (Kontrollen in `kontrollen()`).
Beschreibung: README_vertrieb_a.md im selben Ordner. Direkt aufgerufen gibt das Modul Kontrollsummen aus.

Nutzung in einem daten_*.py (auch für das Paket vertrieb_b, Abb. 3.115–3.122):
    V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
    G, M = V["G"], V["M"]()                 # Basismodul (Funktionen) und Basismodell (dict, gecacht)
    H = V["hierarchie"]()                   # Produkthierarchie inkl. Objektprojekte
    P = V["paare"]()                        # Werte je Kunde × Artikel (inkl. Projekte) × Monat
    KS = V["kundenstatus"]()                # Neu-/Bestandskundenkennzeichen je Kunde und Monat
    A = V["angebote"]()                     # Angebote (gewonnen, verloren, offen) als Einzelsätze
    KV = V["kennzahlen_vertrieb"]("ist", range(36, 42))   # Vertriebskennzahlen (Umsatz je FTE, Quoten …)
"""
import calendar
import datetime as dt
import os
import random
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
SEED = G["SEED"]
IST = G["IST"]            # 42 = erster Forecast-Monat
N = G["N"]
T0 = G["T0"]
_C = {}

# Felder der Paar-Werte (T€): Reihenfolge in paare()[sz][(kunde, artikel)][m]
FELDER = ["listenumsatz", "rabatt", "umsatz", "skonto", "bonus", "fracht", "material", "fremdleistung", "fertigung",
          "bestandsveraenderung", "menge"]
STATUS = ["neu", "aktiv", "passiv", "verloren"]
STATUS_NAME = {"neu": "Neukunde", "aktiv": "aktiver Bestandskunde", "passiv": "passiver Bestandskunde",
               "verloren": "verlorener Kunde"}
VERLUSTGRUENDE = ["Preis", "Lieferzeit", "Technische Lösung", "Wettbewerber mit Rahmenvertrag", "Projekt verschoben"]
WETTBEWERBER = ["Wettbewerber A", "Wettbewerber B", "Wettbewerber C", "Wettbewerber D", "sonstige"]
PHASEN = [("Anfrage", 0.2), ("Angebot", 0.4), ("Verhandlung", 0.7)]


def rng(teil):
    return random.Random(f"{SEED}/vertrieb/{teil}")


def M():
    """Basismodell (gecacht)."""
    return G["modell"]()


def _monat_von_tag(t):
    d = T0 + dt.timedelta(days=t)
    return (d.year - 2024) * 12 + d.month - 1


def monatsende_tag(m):
    j, mo = 2024 + m // 12, m % 12 + 1
    return (dt.date(j, mo, calendar.monthrange(j, mo)[1]) - T0).days


# =====================================================================================================
# Produkthierarchie inkl. Objektprojekte
# =====================================================================================================
def hierarchie():
    """Produktgruppe › Artikelgruppe › Artikel. Erweiterung: Produktgruppe 10 „Objektprojekte“ (Business Unit 5,
    Segment „Objekt“), Artikelgruppen 20–25 = Gebäudetypen, „Artikel“ 60–79 = die 20 Objektprojekte (Index im
    Artikel = 60 + Projektindex). Stammdaten der Produkte unverändert aus M["stamm"]."""
    if "H" in _C:
        return _C["H"]
    S = M()["stamm"]
    pg = [{"id": x["id"], "name": x["name"], "bu": x["bu"], "segment": x["segment"]} for x in S["produktgruppen"]]
    ag = [{"id": x["id"], "name": x["name"], "pg": x["pg"]} for x in S["artikelgruppen"]]
    art = [{"id": x["id"], "name": x["name"], "ag": x["ag"], "pg": x["pg"], "bu": x["bu"], "segment": x["segment"],
            "projekt": None} for x in S["artikel"]]
    npg, nag = len(pg), len(ag)
    pg.append({"id": "PG11", "name": "Objektprojekte", "bu": 5, "segment": 3})
    for i, gt in enumerate(S["gebaeudetypen"]):
        ag.append({"id": f"AG{nag + i + 1:02d}", "name": gt, "pg": npg})
    for pi_, p in enumerate(M()["projekte"]):
        art.append({"id": p["id"], "name": p["name"], "ag": nag + p["gebaeudetyp"], "pg": npg, "bu": 5, "segment": 3,
                    "projekt": pi_})
    _C["H"] = {"produktgruppen": pg, "artikelgruppen": ag, "artikel": art, "erster_projektartikel": len(S["artikel"])}
    return _C["H"]


# =====================================================================================================
# Werte je Kunde × Artikel × Monat (Produkte aus den Absatzzeilen, Projekte aus Fakturierung und Leistung)
# =====================================================================================================
def paare():
    """{sz: {(kunde, artikel): {m: [Felder wie FELDER]}}} für sz 'ist' (Monat −3 … 41), 'fc' (42 … 47), 'plan' (0 … 47).
    Produkte: Summen der Absatzzeilen (Bestandsveränderung 0 – sie gleicht sich je Business Unit mit den
    Produktionskosten aus, DB I Absatz = DB I Gesamtleistung). Projekte: Umsatz = Fakturierung (Plan: Plan-Leistung),
    Bestandsveränderung = Leistung − Fakturierung, Kosten = Material, Fremdleistung, Montage (als Fertigung).
    Damit gilt je Szenario und Monat: Σ Umsatz = Umsatz der DB-Rechnung (BU 0–5), Σ DB I = DB I der BU 0–5."""
    if "P" in _C:
        return _C["P"]
    MM = M()
    out = {"ist": {}, "fc": {}, "plan": {}}
    for z in MM["vertrieb"]["zeilen"]:
        sz, m, k, a = z[0], z[1], z[2], z[3]
        d = out[sz].setdefault((k, a), {})
        v = d.get(m)
        if v is None:
            v = d[m] = [0.0] * len(FELDER)
        # listenumsatz, rabatt, umsatz, skonto, bonus, fracht, material, fremdleistung, fertigung
        for i, x in enumerate(z[5:14]):
            v[i] += x
        v[10] += z[4]
    n0 = hierarchie()["erster_projektartikel"]
    for pi_, p in enumerate(MM["projekte"]):
        a, k = n0 + pi_, p["kunde"]
        for m in range(N):
            sz = "ist" if m < IST else "fc"
            u, l = p["fakturierung"][m], p["leistung"][m]
            kost = [p["kosten_ist"][x][m] for x in ("material", "fremdleistung", "montage")]
            if u or l or any(kost):
                out[sz].setdefault((k, a), {})[m] = [u, 0.0, u, 0.0, 0.0, 0.0, *kost, l - u, 0.0]
            lp = p["leistung_plan"][m]
            kp = [p["kosten_plan"][x][m] for x in ("material", "fremdleistung", "montage")]
            if lp or any(kp):
                out["plan"].setdefault((k, a), {})[m] = [lp, 0.0, lp, 0.0, 0.0, 0.0, *kp, 0.0, 0.0]
    _C["P"] = out
    return out


def db1(v):
    """DB I eines Paar-Werts: Umsatz + Bestandsveränderung − Skonti − Boni − Frachten − Material − Fremdleistung −
    Fertigung (= DB-Schema des Basismodells ohne Gemeinkosten)."""
    return v[2] + v[9] - v[3] - v[4] - v[5] - v[6] - v[7] - v[8]


def wert(sz, k, a, m, feld=None):
    """Einzelwert; sz 'hr' = Ist bis Juni 2027, danach Forecast; 'vj' = Ist des Monats m − 12."""
    if sz == "hr":
        sz = "ist" if m < IST else "fc"
    elif sz == "vj":
        sz, m = "ist", m - 12
    v = paare()[sz].get((k, a), {}).get(m)
    if v is None:
        return 0.0
    if feld is None:
        return v
    return db1(v) if feld == "db1" else v[FELDER.index(feld)]


# =====================================================================================================
# Neu- und Bestandskunden
# =====================================================================================================
def kundenstatus():
    """Kennzeichen je Kunde und Monat (Index 0 … 41) aus dem Gesamtumsatz (Produkte und Projekte):
    neu      – Erstumsatz in den letzten 12 Monaten (Monat m − 11 … m)
    aktiv    – Bestandskunde mit Umsatz in den letzten 3 Monaten (m − 2 … m)
    passiv   – Bestandskunde, letzter Umsatz vor 3 bis 12 Monaten (m − 12 … m − 3)
    verloren – letzter Umsatz vor mehr als 12 Monaten (verloren_im = Monat, in dem die Grenze überschritten wird)
    None     – noch kein Kunde. kunde_seit: Monatsindex des Erstkaufs (negativ = vor 2024; für Kunden ohne Beginn im
    Basismodell erfunden, 2006–2023). Ausgabe: Liste je Kunde {status: [...42], kunde_seit, erster, letzter_bis_stichtag,
    umsatz_monat: [42 Werte T€], verloren_im}."""
    if "KS" in _C:
        return _C["KS"]
    MM = M()
    K = MM["stamm"]["kunden"]
    umsatz = [[0.0] * IST for _ in K]
    for (k, a), d in paare()["ist"].items():
        for m, v in d.items():
            if 0 <= m < IST:
                umsatz[k][m] += v[2]
    r = rng("kunde_seit")
    out = []
    for ki, k in enumerate(K):
        if k["beginn"] is not None:
            seit = k["beginn"]
        else:   # Bestandskunde vor 2024: größere Kunden tendenziell länger dabei
            jahr = max(2006, min(2023, int(round(2023 - r.random() ** 0.8 * 17 * (1.2 - ki / 120)))))
            seit = (jahr - 2024) * 12 + r.randint(0, 11)
        st, letzter, verloren_im = [], None, None
        for m in range(IST):
            if umsatz[ki][m] > 0.0005:
                letzter = m
            if seit > m:
                st.append(None)
                continue
            if letzter is None:                       # vor 2024 Kunde, aber ohne Umsatz seit Jan 2024
                letzter_eff = -1 if seit < 0 else None
            else:
                letzter_eff = letzter
            if seit >= m - 11:
                s = "neu"
            elif letzter_eff is not None and letzter_eff >= m - 2:
                s = "aktiv"
            elif letzter_eff is not None and letzter_eff >= m - 12:
                s = "passiv"
            else:
                s = "verloren"
                if verloren_im is None:
                    verloren_im = m
            st.append(s)
        out.append({"id": k["id"], "status": st, "kunde_seit": seit, "letzter": letzter,
                    "umsatz_monat": [round(x, 3) for x in umsatz[ki]], "verloren_im": verloren_im})
    _C["KS"] = out
    return out


# =====================================================================================================
# Angebote (für Angebotsanalyse und Verkaufschancen)
# =====================================================================================================
def angebote():
    """Angebote als Einzelsätze, abgestimmt auf die Kundenaufträge des Basismodells (nur Produktgeschäft):
    je Kunde × Artikelgruppe × Monat des Auftragseingangs ein gewonnenes Angebot; dessen Auftragseingang = Summe der
    Aufträge der Gruppe (Σ gewonnene Angebote eines Monats = Auftragseingang des Monats). Verlorene Angebote nach
    einer Trefferquote je Kundengruppe (Key Accounts höher, 2027 niedriger: Preisdruck); offene Angebote (Datum
    in den 60 Tagen vor dem Stichtag) mit Phase und Wahrscheinlichkeit für die Verkaufschancen.
    Spalten: nr, kunde, verkaeufer, artikelgruppe, datum (Tag), betrag (T€, Angebotswert), status ('gewonnen' |
    'verloren' | 'offen'), entscheidung (Tag | None), auftragseingang (T€, nur gewonnen), grund, wettbewerber,
    phase, wahrscheinlichkeit."""
    if "A" in _C:
        return _C["A"]
    MM = M()
    K, A = MM["stamm"]["kunden"], MM["stamm"]["artikel"]
    st = MM["zeit"]["stichtag_tag"]
    gruppen = {}
    for x in MM["vertrieb"]["auftraege"]["zeilen"]:
        key = (x[1], A[x[2]]["ag"], _monat_von_tag(x[5]))
        g = gruppen.setdefault(key, [0.0, x[5]])
        g[0] += x[4]
        g[1] = min(g[1], x[5])
    r = rng("angebote")
    TQ = {0: 0.46, 1: 0.44, 2: 0.38, 3: 0.33, 4: 0.30}      # Trefferquote (Anzahl) je Kundengruppe vor 2027
    zeilen = []
    for (ki, ag, m), (ae, eing) in sorted(gruppen.items(), key=lambda kv: (kv[1][1], kv[0])):
        k = K[ki]
        vorlauf = r.randint(6, 38)
        datum = eing - vorlauf
        betrag = round(ae * (1 + r.uniform(0.0, 0.07)), 3)           # Nachlass in der Verhandlung
        zeilen.append([ki, k["verkaeufer"], ag, datum, betrag, "gewonnen", eing, round(ae, 3), None, None, None, None])
        q = TQ[k["kg"]] + (0.08 if k["typ"] == "Key Account" else 0.0) - (0.05 if m >= 36 else 0.0)
        n_verl = 0
        x = (1 - q) / q
        while x >= 1:
            n_verl += 1
            x -= 1
        n_verl += 1 if r.random() < x else 0
        for _ in range(n_verl):
            d = datum + r.randint(-20, 20)
            if d + 10 > st:
                continue
            bt = round(ae * r.uniform(0.5, 1.6), 3)
            grund = r.choices(range(5), weights=[0.42 if m >= 36 else 0.30, 0.22 if m >= 36 else 0.15, 0.15, 0.12,
                                                 0.11])[0]
            zeilen.append([ki, k["verkaeufer"], ag, d, bt, "verloren", d + r.randint(10, 45), 0.0,
                           VERLUSTGRUENDE[grund], WETTBEWERBER[r.choices(range(5), weights=[4, 3, 2, 1, 2])[0]],
                           None, None])
    # offene Angebote: Angebote der letzten 60 Tage ohne Entscheidung bis zum Stichtag
    for z in zeilen:
        if z[6] is not None and z[6] > st and z[3] <= st:
            z[5], z[6], z[7], z[8], z[9] = "offen", None, 0.0, None, None
            ph = r.choices(range(3), weights=[2, 5, 3])[0]
            z[10], z[11] = PHASEN[ph]
        elif z[3] > st:
            z[5] = None
    zeilen = [z for z in zeilen if z[5] is not None]
    zeilen.sort(key=lambda z: (z[3], z[0], z[2]))
    out = [[i + 1, *z[:3], z[3], z[4], z[5], z[6], z[7], z[8], z[9], z[10], z[11]] for i, z in enumerate(zeilen)]
    _C["A"] = {"spalten": ["nr", "kunde", "verkaeufer", "artikelgruppe", "datum", "betrag", "status", "entscheidung",
                           "auftragseingang", "grund", "wettbewerber", "phase", "wahrscheinlichkeit"], "zeilen": out}
    return _C["A"]


# =====================================================================================================
# Vertriebskennzahlen
# =====================================================================================================
def kennzahlen_vertrieb(sz="ist", monate=range(36, 42)):
    """Kennzahlen des Vertriebs für einen Zeitraum (sz 'ist', 'plan', 'vj'; Unternehmen):
    umsatz (T€, wie kennzahlen()), umsatz_je_fte (T€ je Ø FTE der Monatsenden), vertriebskosten (T€ = Kosten der
    Kostenstellen 4100–4300 + Ausgangsfrachten), vertriebskostenquote (/ Umsatz), reklamationsquote (Reklamationsmenge
    / Absatzmenge, Stück; Ziel 2027 = Plan 0,25 %), db1_bu (DB I der Business Units 0–5 ohne Zentrale = Σ DB I aller
    Kunden), db1_umsatz (DB I der BU / Umsatz, „DB I in % vom Umsatz“), liefertreue, auftragseingang,
    auftragsbestand (wie kennzahlen(), nur sz 'ist'/'vj')."""
    MM = M()
    ms = list(monate)
    szb = sz
    if sz == "vj":
        szb, ms = "ist", [m - 12 for m in ms]
    k = G["kennzahlen"](MM, szb, ms)
    out = {"umsatz": k["umsatz"]}
    H = MM["personal"]["monate"]["plan" if szb == "plan" else "ist"]
    fte = sum(sum(H["fte"][ki][m] for ki in range(len(H["fte"]))) for m in ms) / len(ms)
    out["fte_durchschnitt"] = fte
    out["umsatz_je_fte"] = k["umsatz"] / fte
    ks = MM["stamm"]["kostenstellen"]
    vt = sum(z[4] + z[5] for z in MM["kosten"]["zeilen"] if z[0] == ("plan" if szb == "plan" else szb) and z[1] in ms
             and ks[z[2]]["db_gruppe"] == "VT")
    out["vertriebsgemeinkosten"] = vt
    out["ausgangsfrachten"] = k["ausgangsfrachten"]
    out["vertriebskosten"] = vt + k["ausgangsfrachten"]
    out["vertriebskostenquote"] = out["vertriebskosten"] / k["umsatz"]
    PM = MM["produktion"]["mengen"]["plan" if szb == "plan" else "ist"]
    na = len(PM["absatz"])
    out["reklamationsquote"] = sum(PM["reklamation"][a][m] for a in range(na) for m in ms) / \
        sum(PM["absatz"][a][m] for a in range(na) for m in ms)
    out["db1_bu"] = G["summe"](MM, "db", "db1", szb, ms, list(range(6)))
    out["db1_umsatz"] = out["db1_bu"] / k["umsatz"]
    for x in ("liefertreue", "lieferzeit", "auftragseingang", "auftragsbestand"):
        out[x] = k.get(x)
    return out


def kontrollen():
    """Abstimmung mit dem Basismodell (Abweichungen in T€)."""
    MM = M()
    P = paare()
    out = {}
    for sz, ms in (("ist", range(0, IST)), ("fc", range(IST, N)), ("plan", range(0, N))):
        u = sum(v[2] for d in P[sz].values() for m, v in d.items() if m in ms)
        d1 = sum(db1(v) for d in P[sz].values() for m, v in d.items() if m in ms)
        out[f"umsatz_{sz}"] = round(u - G["summe"](MM, "db", "umsatz", sz, ms, list(range(6))), 3)
        out[f"db1_{sz}"] = round(d1 - G["summe"](MM, "db", "db1", sz, ms, list(range(6))), 3)
    A = angebote()["zeilen"]
    for m in range(36, IST):
        ae = sum(z[8] for z in A if z[6] == "gewonnen" and _monat_von_tag(z[7]) == m)
        e0, e1 = monatsende_tag(m - 1) + 1, monatsende_tag(m)
        ref = sum(x[4] for x in MM["vertrieb"]["auftraege"]["zeilen"] if e0 <= x[5] <= e1)
        out.setdefault("max_abw_auftragseingang_2027", 0.0)
        out["max_abw_auftragseingang_2027"] = round(max(out["max_abw_auftragseingang_2027"], abs(ae - ref)), 3)
    return out


if __name__ == "__main__":
    import collections
    import time
    t = time.time()
    MM = M()
    t1 = time.time()
    P, KS, A = paare(), kundenstatus(), angebote()
    print(f"Basismodell {t1 - t:.1f} s, Bereichsmodul {time.time() - t1:.1f} s")
    print("Kontrollen:", kontrollen())
    h1, v1 = range(36, IST), range(24, 30)
    for sz in ("ist", "plan", "vj"):
        k = kennzahlen_vertrieb(sz, h1)
        print(f"{sz:4s} Umsatz {k['umsatz']:9.0f}  je FTE {k['umsatz_je_fte']:6.1f}  DB I BU {k['db1_bu']:8.0f} "
              f"({k['db1_umsatz'] * 100:4.1f} % vom Umsatz)  Vertriebskostenquote {k['vertriebskostenquote'] * 100:4.2f} %  "
              f"Reklamationsquote {k['reklamationsquote'] * 100:4.2f} %  Liefertreue "
              f"{(k['liefertreue'] or 0) * 100:4.1f} %")
    c = collections.Counter(x["status"][IST - 1] for x in KS)
    print("Kundenstatus Juni 2027:", dict(c), "verloren Jul 2026 – Jun 2027:",
          sum(1 for x in KS if x["verloren_im"] is not None and 30 <= x["verloren_im"] <= 41))
    s = collections.Counter(z[6] for z in A["zeilen"])
    g27 = [z for z in A["zeilen"] if z[7] is not None and 36 <= _monat_von_tag(z[7]) <= 41]
    gew = sum(1 for z in g27 if z[6] == "gewonnen")
    print("Angebote:", dict(s), f"Trefferquote 2027 H1 (Anzahl) {gew / len(g27) * 100:.1f} %",
          f"offenes Volumen {sum(z[5] for z in A['zeilen'] if z[6] == 'offen'):.0f} T€")
