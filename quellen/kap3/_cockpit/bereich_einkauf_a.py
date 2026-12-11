#!/usr/bin/env python3
"""Bereichsmodul Einkauf (Paket einkauf_a) für das Controlling-Cockpit, Kap. 3.9 (Abb. 3.138–3.149).

Ergänzt das Basismodell (cockpit_modell.py, unverändert) um Einkaufsdaten, die mehrere Einkaufsseiten brauchen.
Alles wird aus dem Basismodell abgeleitet; bestehende Werte werden nie überschrieben. Beschreibung, Formeln und
Abstimmungen: README_einkauf_a.md im selben Ordner.

Aufruf in einem daten_*.py:
    G  = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
    EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
    M  = G["modell"]()
    X  = EA["einkauf_a"](M)                                   # dict, deterministisch
    k  = EA["kennzahlen_einkauf"](M, X, "ist", range(36, 42))  # Kennzahlen Jan–Jun 2027

Direkt aufgerufen (python3 bereich_einkauf_a.py) gibt es Kontrollsummen und Abstimmungen aus.
"""
import math
import os
import random
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
_G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
SEED = _G["SEED"]
N, IST = _G["N"], _G["IST"]
VERSION = "1.0"

# Klassengrenzen (für alle Einkaufsseiten gleich)
ABC_GRENZEN = (0.80, 0.95)          # A bis 80 % des EK-Volumens kumuliert, B bis 95 %, C Rest
XYZ_GRENZEN = (0.25, 0.50)          # Variationskoeffizient der Monatsverbräuche: X ≤ 25 %, Y ≤ 50 %, Z > 50 %
XYZ_FENSTER = range(30, 42)         # letzte 12 Monate: Juli 2026 – Juni 2027
XYZ_VORFENSTER = range(18, 30)      # 12 Monate davor: Juli 2025 – Juni 2026

# Bundesländer je deutscher Vertriebs-/Lieferantenregion (Regionen 0–4 des Basismodells; 5 = AT, 6 = CH)
REGION_LAENDER = {0: ["SH", "HH", "HB", "NI", "MV"], 1: ["NW"], 2: ["HE", "RP", "SL", "TH"],
                  3: ["BE", "BB", "SN", "ST"], 4: ["BY", "BW"], 5: [], 6: []}
# Lage der Regionen in einer Kachelkarte (Zeile, Spalte) – grob geografisch, DACH
REGION_KACHEL = {0: (0, 1), 1: (1, 0), 2: (1, 1), 3: (1, 2), 4: (2, 1), 5: (3, 2), 6: (3, 0)}

# Ergänzungen für die Seiten 3.144–3.149 (Paket einkauf_b, im selben Modul)
KALK_ZINS = 0.08                    # kalkulatorischer Zinssatz p. a. für Kapitalbindungskosten der RHB-Bestände
ZIELE_EINKAUF = {"reklamationsquote_lieferanten": 0.10, "ruecklaufquote": 0.02}   # Annahmen, Ziele 2027

SPALTEN_FC = ["szenario", "monat", "lieferant", "einkaufsartikel", "menge", "verhandlungsbasis", "ek_netto", "skonto",
              "bonus", "ek_nn"]
# Streuung der Lagerentnahmen um den Bedarf je XYZ-Verhalten der Stammdaten (xyz_vorgabe)
_STREUUNG = {"X": 0.05, "Y": 0.34, "Z": None}


def rng(teil):
    return random.Random(f"{SEED}/einkauf_a/{teil}")


def anz_bestellungen(ek_netto):
    """Anzahl Bestellungen einer Zeile Lieferant × Einkaufsartikel × Monat – Regel des Basismodells (Ist)."""
    return 1 if ek_netto < 40 else 2 if ek_netto < 150 else 4


def _forecast_zeilen(M):
    """EK-Volumen Juli–Dezember 2027 (Forecast) je Lieferant × Einkaufsartikel × Monat: Zugang (Forecast) des
    Basismodells × Bezugsanteil × EK-NN-Preis, Konditionen des Lieferanten, Saving wie im Ist 2027."""
    S, E = M["stamm"], M["einkauf"]
    L = S["lieferanten"]
    sav = E["saving_ziel"][2027] if 2027 in E["saving_ziel"] else E["saving_ziel"]["2027"]
    out = []
    for m in range(IST, N):
        for e in range(len(S["einkaufsartikel"])):
            for li, anteil in E["bezug"][e]:
                menge = E["zugang"]["ist"][e][m] * anteil
                if menge <= 0:
                    continue
                l = L[li]
                ek_nn = menge * E["preis_ek_nn"]["ist"][e][m] / 1000
                ek_netto = ek_nn / (1 - l["skonto"] - l["bonus"])
                vb = ek_netto / (1 - sav * (1 + 0.4 * math.sin(li)))
                out.append(["fc", m, li, e, round(menge, 2), round(vb, 3), round(ek_netto, 3),
                            round(ek_netto * l["skonto"], 3), round(ek_netto * l["bonus"], 3), round(ek_nn, 3)])
    return out


def _werkanteile(M):
    """Anteil Werk Nord / Werk Süd am Bedarf je Einkaufsartikel (Jan–Jun 2027): Bruttomenge × Listenpreis ×
    Materialkostenanteil der Produktgruppe × Materialmix (cockpit_modell.MATERIALMIX), je Werk des Artikels.
    Fremdleistungen und Handelswaren: kein Lager (Direktbezug)."""
    S = M["stamm"]
    mix, pgs = _G["MATERIALMIX"], _G["PRODUKTGRUPPEN"]
    brutto = M["produktion"]["mengen"]["ist"]["brutto"]
    w = [[0.0, 0.0] for _ in S["einkaufsartikel"]]
    for a, art in enumerate(S["artikel"]):
        wert = sum(brutto[a][m] for m in range(36, IST)) * art["listenpreis"] * pgs[art["pg"]][3][0]
        for e, q in mix[art["pg"]].items():
            w[e][art["werk"]] += wert * q
    anteil, lager = [], []
    for e, ea in enumerate(S["einkaufsartikel"]):
        s = sum(w[e])
        if ea["wg"] in (5, 6) or s <= 0:
            anteil.append(None)
            lager.append(None)
        else:
            anteil.append([round(w[e][0] / s, 4), round(w[e][1] / s, 4)])
            lager.append(0 if w[e][0] >= w[e][1] else 1)      # Index in stamm["lager"]: 0 RHB Nord, 1 RHB Süd
    return anteil, lager


def _entnahmen(M):
    """Lagerentnahmen (Monatsverbrauch) je Einkaufsartikel, Januar 2024 – Juni 2027. Der Verbrauch des
    Basismodells ist der geglättete Bedarf laut Stückliste; Entnahmen erfolgen je nach XYZ-Verhalten der Stammdaten
    gleichmäßig (X), in Losen (Y) oder sporadisch (Z). Je Kalenderhalbjahr gleich dem Verbrauch des Basismodells."""
    S, V = M["stamm"], M["einkauf"]["verbrauch"]["ist"]
    out = []
    for e, ea in enumerate(S["einkaufsartikel"]):
        r = rng(f"entnahmen/{ea['id']}")
        reihe = [0.0] * IST
        for h in range(IST // 6):
            ms = range(6 * h, 6 * h + 6)
            soll = sum(V[e][m] for m in ms)
            if soll <= 0:
                continue
            for _ in range(50):
                f = []
                for m in ms:
                    if ea["xyz_vorgabe"] == "Z":
                        f.append(0.0 if r.random() < 0.42 else r.uniform(0.5, 2.6))
                    else:
                        f.append(max(0.12, 1 + r.gauss(0, _STREUUNG[ea["xyz_vorgabe"]])))
                if sum(1 for x in f if x > 0) >= 2:
                    break
            ist = sum(V[e][m] * f[i] for i, m in enumerate(ms))
            for i, m in enumerate(ms):
                reihe[m] = round(V[e][m] * f[i] * soll / ist, 2)
        out.append(reihe)
    return out


def _xyz(S, entn):
    """Mittelwert, Standardabweichung (Grundgesamtheit) und Variationskoeffizient der Monatsverbräuche im Fenster."""
    out = []
    for e, ea in enumerate(S["einkaufsartikel"]):
        v = [entn[e][m] for m in XYZ_FENSTER]
        mu = sum(v) / len(v)
        if mu <= 0:
            out.append(None)
            continue
        sd = math.sqrt(sum((x - mu) ** 2 for x in v) / len(v))
        vk = sd / mu
        kl = "X" if vk <= XYZ_GRENZEN[0] else "Y" if vk <= XYZ_GRENZEN[1] else "Z"
        out.append({"mittel": round(mu, 2), "std": round(sd, 2), "vk": round(vk, 4), "klasse": kl})
    return out


def _kostenstelle(M, kst="2100"):
    S = M["stamm"]
    ki = next(i for i, k in enumerate(S["kostenstellen"]) if k["id"] == kst)
    kosten = {"ist": [0.0] * N, "plan": [0.0] * N}
    for z in M["kosten"]["zeilen"]:
        if z[2] != ki:
            continue
        sz = "plan" if z[0] == "plan" else "ist"                       # 'fc' (ab Juli 2027) in die Ist-Reihe
        if (z[0] == "ist" and z[1] < IST) or (z[0] == "fc" and z[1] >= IST) or z[0] == "plan":
            kosten[sz][z[1]] += z[4] + z[5]
    P = M["personal"]["monate"]
    fte = {sz: [round(P[sz]["fte"][ki][m], 3) for m in range(N)] for sz in ("ist", "plan")}
    return ki, {sz: [round(x, 3) for x in v] for sz, v in kosten.items()}, fte


_CACHE = {}


def einkauf_a(M=None):
    """Zusatzdaten Einkauf (dict). M: Basismodell (wird sonst geladen)."""
    if "X" in _CACHE:
        return _CACHE["X"]
    M = M or _G["modell"]()
    S = M["stamm"]
    anteil, lager = _werkanteile(M)
    entn = _entnahmen(M)
    ki, kosten, fte = _kostenstelle(M)
    X = {"version": VERSION, "abc_grenzen": list(ABC_GRENZEN), "xyz_grenzen": list(XYZ_GRENZEN),
         "xyz_fenster": [XYZ_FENSTER.start, XYZ_FENSTER.stop - 1],
         "zeilen_fc": _forecast_zeilen(M), "spalten_fc": SPALTEN_FC,
         "werkanteil": anteil, "lager": lager, "entnahmen": entn, "xyz": _xyz(S, entn),
         "kostenstelle_einkauf": ki, "kosten_einkauf": kosten, "fte_einkauf": fte,
         "region_laender": {str(k): v for k, v in REGION_LAENDER.items()},
         "region_kachel": {str(k): list(v) for k, v in REGION_KACHEL.items()}}
    _CACHE["X"] = X
    return X


def zeilen(M, X, sz, monate):
    """Einkaufszeilen eines Szenarios: 'ist', 'plan', 'fc', 'hr' (Ist bis Juni, danach Forecast) oder 'vj' (Ist der
    Monate − 12; Monatsindex bleibt der des Vorjahres). Spalten wie M['einkauf']['spalten'] (Forecast: SPALTEN_FC)."""
    ms = set(monate)
    if sz == "vj":
        ms, sz = {m - 12 for m in ms}, "ist"
    if sz == "hr":
        return [z for z in M["einkauf"]["zeilen"] if z[0] == "ist" and z[1] in ms] + \
               [z for z in X["zeilen_fc"] if z[1] in ms]
    if sz == "fc":
        return [z for z in X["zeilen_fc"] if z[1] in ms]
    return [z for z in M["einkauf"]["zeilen"] if z[0] == sz and z[1] in ms]


def kennzahlen_einkauf(M, X, sz="ist", monate=range(36, 42), wg=None, einkaeufer=None, lieferant=None, artikel=None):
    """Einkaufskennzahlen eines Zeitraums. sz: 'ist', 'plan', 'vj', 'fc', 'hr'. Filter (Index oder Liste):
    Warengruppe, Einkäufer, Lieferant, Einkaufsartikel. Kosten und FTE der Kostenstelle Einkauf nur ohne Filter."""
    S = M["stamm"]
    L, A = S["lieferanten"], S["einkaufsartikel"]
    lst = lambda x: None if x is None else ({x} if isinstance(x, int) else set(x))
    fw, fb, fl, fa = lst(wg), lst(einkaeufer), lst(lieferant), lst(artikel)
    zz = [z for z in zeilen(M, X, sz, monate)
          if (fw is None or A[z[3]]["wg"] in fw) and (fb is None or L[z[2]]["einkaeufer"] in fb)
          and (fl is None or z[2] in fl) and (fa is None or z[3] in fa)]
    k = {"ek_volumen": sum(z[6] for z in zz), "verhandlungsbasis": sum(z[5] for z in zz),
         "skonto": sum(z[7] for z in zz), "bonus": sum(z[8] for z in zz), "ek_nn": sum(z[9] for z in zz)}
    k["saving"] = k["verhandlungsbasis"] - k["ek_volumen"]
    k["saving_quote"] = k["saving"] / k["verhandlungsbasis"] if k["verhandlungsbasis"] else None
    ist_zeilen = sz in ("ist", "vj")
    k["bestellungen"] = sum(z[10] for z in zz) if ist_zeilen else sum(anz_bestellungen(z[6]) for z in zz)
    k["oe_bestellung"] = k["ek_volumen"] / k["bestellungen"] if k["bestellungen"] else None
    if ist_zeilen and zz:
        k["liefertreue"] = sum(z[12] for z in zz) / sum(z[11] for z in zz)
        k["lieferzeit"] = sum(z[13] for z in zz) / sum(z[11] for z in zz)
        k["lieferungen"] = sum(z[11] for z in zz)
        k["reklamationen"] = sum(z[14] for z in zz)
        k["reklamationsquote"] = k["reklamationen"] / k["lieferungen"]
        k["gutschrift"] = sum(z[16] for z in zz)                    # = Wert der Rücklieferungen zu EK-Netto
        k["ruecklaufquote"] = k["gutschrift"] / k["ek_volumen"] if k["ek_volumen"] else None
    if fw is None and fb is None and fl is None and fa is None:
        ms = [m - 12 for m in monate] if sz == "vj" else list(monate)
        r = "plan" if sz == "plan" else "ist"
        k["kosten_einkauf"] = sum(X["kosten_einkauf"][r][m] for m in ms)
        k["fte_einkauf"] = sum(X["fte_einkauf"][r][m] for m in ms) / len(ms)
        k["ek_volumen_je_fte"] = k["ek_volumen"] / k["fte_einkauf"]
        k["kosten_je_bestellung"] = k["kosten_einkauf"] * 1000 / k["bestellungen"] if k["bestellungen"] else None
    return k


def lager_kennzahlen(M, X, sz="ist", monate=range(36, 42), lager=None, wg=None, artikel=None):
    """RHB-Bestand (nur Einkaufsartikel mit Lager) eines Zeitraums. sz: 'ist' (inkl. Forecast ab Juli 2027 in
    denselben Reihen), 'plan', 'vj'. Bestand = Monatsende zu EK-NN (T€) wie im Basismodell (= Bilanzposition RHB im
    Ist); Verbrauchswert = Verbrauch × EK-NN-Preis des Monats. Umschlagshäufigkeit annualisiert, Lagerdauer = 365 /
    Umschlag, Reichweite = Bestand Ende / Verbrauchswert des letzten Monats × Kalendertage, Kapitalbindungskosten =
    Ø Bestand × KALK_ZINS × Monate / 12. Filter: Lager-Index, Warengruppe, Einkaufsartikel (Index oder Liste)."""
    S, E = M["stamm"], M["einkauf"]
    ms = [m - 12 for m in monate] if sz == "vj" else list(monate)
    r = "plan" if sz == "plan" else "ist"
    lst = lambda x: None if x is None else ({x} if isinstance(x, int) else set(x))
    fl, fw, fa = lst(lager), lst(wg), lst(artikel)
    arts = [e for e, a in enumerate(S["einkaufsartikel"]) if X["lager"][e] is not None
            and (fl is None or X["lager"][e] in fl) and (fw is None or a["wg"] in fw) and (fa is None or e in fa)]
    bw, V, P = E["bestand_wert"][r], E["verbrauch"][r], E["preis_ek_nn"][r]
    ende = sum(bw[e][ms[-1]] for e in arts)
    anfang = sum(bw[e][ms[0] - 1] for e in arts) if ms[0] > 0 else sum(bw[e][ms[0]] for e in arts)
    oe = (anfang + sum(bw[e][m] for e in arts for m in ms)) / (len(ms) + 1)
    vw = sum(V[e][m] * P[e][m] / 1000 for e in arts for m in ms)
    vw_letzt = sum(V[e][ms[-1]] * P[e][ms[-1]] / 1000 for e in arts)
    zu = sum(E["zugang"][r][e][m] * P[e][m] / 1000 for e in arts for m in ms)
    k = {"artikel": arts, "bestand_ende": ende, "bestand_anfang": anfang, "bestand_oe": oe, "verbrauchswert": vw, "zugangswert": zu,
         "bestand_menge_ende": {e: E["bestand_menge"][r][e][ms[-1]] for e in arts}}
    k["umschlag"] = vw * 12 / len(ms) / oe if oe else None
    k["lagerdauer"] = 365 / k["umschlag"] if k["umschlag"] else None
    k["reichweite"] = ende / vw_letzt * _G["kalendertage"](ms[-1]) if vw_letzt else None
    k["kapitalbindungskosten"] = oe * KALK_ZINS * len(ms) / 12
    return k


def abc_klassen(werte, grenzen=ABC_GRENZEN):
    """werte: {schluessel: wert} → {schluessel: ("A"|"B"|"C", rang, anteil, kum_anteil)}; Klasse nach dem
    kumulierten Anteil VOR dem Objekt (das Objekt, das die Grenze überschreitet, gehört noch zur Klasse)."""
    ges = sum(werte.values()) or 1.0
    out, kum = {}, 0.0
    for rang, (k, v) in enumerate(sorted(werte.items(), key=lambda x: -x[1]), 1):
        kl = "A" if kum < grenzen[0] else "B" if kum < grenzen[1] else "C"
        kum += v / ges
        out[k] = (kl, rang, v / ges, kum)
    return out


if __name__ == "__main__":
    M = _G["modell"]()
    X = einkauf_a(M)
    S = M["stamm"]
    f = lambda v, nk=1: f"{v:,.{nk}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    for sz, ms in (("ist", range(36, 42)), ("plan", range(36, 42)), ("vj", range(36, 42)), ("hr", range(36, 48)),
                   ("plan", range(36, 48))):
        k = kennzahlen_einkauf(M, X, sz, ms)
        print(f"{sz:4s} {ms.start}-{ms.stop - 1}: EK-Volumen {f(k['ek_volumen'] / 1000)} Mio. €, Saving-Quote "
              f"{f(k['saving_quote'] * 100)} %, Bestellungen {k['bestellungen']}, Kosten Einkauf {f(k['kosten_einkauf'])} T€, "
              f"FTE {f(k['fte_einkauf'], 2)}, EK-Vol./FTE {f(k['ek_volumen_je_fte'] / 1000, 2)} Mio. €, "
              f"Kosten/Bestellung {f(k['kosten_je_bestellung'])} €"
              + (f", Liefertreue {f(k['liefertreue'] * 100)} %, Lieferzeit {f(k['lieferzeit'])} Tage" if "liefertreue" in k else ""))
    base = _G["kennzahlen"](M, "ist", range(36, 42))
    k = kennzahlen_einkauf(M, X, "ist", range(36, 42))
    print("Abstimmung mit kennzahlen():", round(base["ek_volumen"] - k["ek_volumen"], 3),
          round(base["saving_quote"] - k["saving_quote"], 6), round(base["liefertreue_lieferanten"] - k["liefertreue"], 6))
    V = M["einkauf"]["verbrauch"]["ist"]
    abw = max(abs(sum(X["entnahmen"][e][m] for m in range(h, h + 6)) - sum(V[e][m] for m in range(h, h + 6)))
              for e in range(len(V)) for h in range(0, IST, 6))
    print("Entnahmen = Verbrauch je Halbjahr, max. Abweichung (Menge):", round(abw, 2))
    from collections import Counter
    print("XYZ (Juli 2026 – Juni 2027):", Counter(x["klasse"] for x in X["xyz"] if x),
          "Vorgabe getroffen:", sum(1 for e, x in enumerate(X["xyz"]) if x and x["klasse"] == S["einkaufsartikel"][e]["xyz_vorgabe"]),
          "von", sum(1 for x in X["xyz"] if x))
    for e, x in enumerate(X["xyz"]):
        if x:
            ea = S["einkaufsartikel"][e]
            print(f"  {ea['id']} {ea['name'][:26]:26s} VK {f(x['vk'] * 100):>6s} % {x['klasse']} (Vorgabe {ea['xyz_vorgabe']}) "
                  f"Lager {X['lager'][e]}")
    print("Lager je Einkaufsartikel:", Counter(X["lager"]))
    for sz in ("ist", "plan", "vj"):
        lk = lager_kennzahlen(M, X, sz, range(36, 42))
        k = kennzahlen_einkauf(M, X, sz, range(36, 42))
        print(f"{sz:4s} RHB 30.06.: {f(lk['bestand_ende'], 0)} T€, Ø {f(lk['bestand_oe'], 0)}, Umschlag {f(lk['umschlag'], 1)}, "
              f"Lagerdauer {f(lk['lagerdauer'], 1)} Tage, Reichweite {f(lk['reichweite'], 1)} Tage, Kapitalbindungskosten "
              f"{f(lk['kapitalbindungskosten'], 0)} T€" + (f"; Reklamationsquote {f(k['reklamationsquote'] * 100)} %, "
              f"Rücklaufquote {f(k['ruecklaufquote'] * 100, 2)} %" if "reklamationsquote" in k else ""))
