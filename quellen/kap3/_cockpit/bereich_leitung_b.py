"""Bereichsmodul Leitung operativ – Paket leitung_b (Abb. 3.89–3.96).

Leitet aus dem Basismodell (cockpit_modell.py) die Rechenwerke der Finanzseiten ab: Kostenstellenbericht der
Vertriebskostenstellen, Gewinn- und Verlustrechnung, Bilanz, Kapitalflussrechnung, Finanz- und Working-Capital-
Kennzahlen je Jahr, Herleitung des Cash-to-Cash-Cycle und die Reihen der Einzel-Kennzahlen. Überschreibt nichts,
erfindet keine Bewegungsdaten und nutzt keine Zufallszahlen. Beschreibung: README_leitung_b.md.

Nutzung in einem daten_*.py (das Modell wird vom Aufrufer geladen und übergeben):
    G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py")); M = G["modell"]()
    B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
    B["guv"](M, G)             # GuV je Zeitraum (Juni, Januar–Juni, Gesamtjahr) und Szenario, abgestimmt gerundet
    B["bilanz"](M, G)          # Bilanz je Stichtag und Szenario, abgestimmt gerundet
    B["kapitalfluss"](M, G)    # Kapitalflussrechnung je Zeitraum und Szenario, abgestimmt gerundet
    B["kostenstellen"](M, G)   # Kostenstellenbericht Vertrieb (4100–4300) mit Maßgrößen und Verrechnung
    B["finanzkennzahlen"](M, G)  # Kennzahlen 2024–2027 für Januar–Juni und Gesamtjahr
    B["c2c"](M, G)             # Cash-to-Cash-Cycle mit Herleitung (Ø Bestand, Bezugsgröße, Tage)
    B["einzelkennzahlen"](M, G)  # Monatsreihen der DB-Rechnung je Business Unit 2024–2027
`python3 bereich_leitung_b.py` lädt das Basismodell und gibt die Abstimmungen aus.
"""
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
IST = 42          # erster Forecast-Monat (Juli 2027)
N = 48
JAHRE = [2024, 2025, 2026, 2027]
MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]


def _sz(sz, m):
    """Szenario eines Monats: 'hr' = Ist bis Juni 2027, danach Forecast; 'vj' wird vom Aufrufer um 12 Monate verschoben."""
    if sz in ("hr", "ist"):
        return "ist" if m < IST else "fc"
    return sz


def _fin(M, bereich, sz, zeile, m):
    v = M["finanzen"][bereich][_sz(sz, m)][zeile][m]
    return 0.0 if v is None else v


def _summe(M, bereich, sz, zeile, monate):
    return sum(_fin(M, bereich, sz, zeile, m) for m in monate)


# =====================================================================================================
# Abgestimmtes Runden: Summen im Bild folgen aus den Zeilen
# =====================================================================================================
def abstimmen(werte, relationen, nk=1, fest=(), abgeleitet=()):
    """Rundet alle Werte auf nk Nachkommastellen so, dass jede Relation Summe = Σ Vorzeichen × Teil in den gerundeten
    Zahlen exakt aufgeht. Summenzeilen behalten ihren kaufmännisch gerundeten Wert (sie stehen auch auf anderen
    Seiten); die Rundungsdifferenz trägt der freie Teil mit dem größten Rundungsrest (größter-Rest-Verfahren).
    relationen: [(summe, [(teil, vorzeichen), …]), …] in der Reihenfolge von oben nach unten; ein Schlüssel muss als
    Teil vorkommen, bevor er selbst Summe ist. fest: Schlüssel, die nie angepasst werden. Rückgabe: (gerundet,
    anpassungen) mit anpassungen = {schlüssel: Schritte}."""
    e = 10 ** nk
    r = {k: int(round(v * e)) for k, v in werte.items()}           # in Einheiten der letzten Stelle
    gesperrt = set(fest)
    anp = {}
    for summe, teile in relationen:
        if summe in abgeleitet:          # Zwischensumme: folgt aus den bereits gerundeten Teilen
            neu = sum(vz * r[k] for k, vz in teile)
            if neu != r[summe]:
                anp[summe] = anp.get(summe, 0) + neu - r[summe]
                r[summe] = neu
            gesperrt.add(summe)
            continue
        gesperrt.add(summe)
        diff = r[summe] - sum(vz * r[k] for k, vz in teile)
        while diff:
            richtung = 1 if diff > 0 else -1
            frei = [(k, vz) for k, vz in teile if k not in gesperrt]
            if not frei:
                raise ValueError(f"abstimmen: kein freier Teil für {summe} (Differenz {diff})")
            # Rest = wahrer Wert − gerundeter Wert; gewählt wird der Teil, dessen Rest am weitesten in Richtung
            # der Korrektur zeigt
            k, vz = max(frei, key=lambda kv: (werte[kv[0]] * e - r[kv[0]]) * kv[1] * richtung)
            r[k] += vz * richtung
            anp[k] = anp.get(k, 0) + vz * richtung
            diff -= richtung
        gesperrt.update(k for k, _ in teile)
    return {k: v / e for k, v in r.items()}, anp


def _pruefe(r, relationen, nk=1):
    for summe, teile in relationen:
        assert abs(r[summe] - sum(vz * r[k] for k, vz in teile)) < 0.5 / 10 ** nk, summe


# =====================================================================================================
# Gewinn- und Verlustrechnung (Gesamtkostenverfahren), Aufwendungen mit negativem Vorzeichen
# =====================================================================================================
# Schlüssel, Bezeichnung, Art (s Summe, p Position, u Unterposition), Quelle (GuV-Zeile, Vorzeichen)
GUV_SCHEMA = [
    ("umsatz", "Umsatz", "p", ("umsatz_fakturiert", 1)),
    ("bestandsveraenderung", "Bestandsveränderung", "p", ("bestandsveraenderung", 1)),
    ("aktivierte_eigenleistung", "Aktivierte Eigenleistungen", "p", ("aktivierte_eigenleistung", 1)),
    ("gesamtleistung", "Gesamtleistung", "s", None),
    ("erloesschmaelerungen", "Erlösschmälerungen (Skonti, Boni)", "p", ("erloesschmaelerungen", -1)),
    ("sonstige_ertraege", "Sonstige betriebliche Erträge", "p", ("sonstige_ertraege", 1)),
    ("materialaufwand", "Materialaufwand", "p", ("materialaufwand", -1)),
    ("materialaufwand_rhb", "Roh-, Hilfs- und Betriebsstoffe", "u", ("materialaufwand_rhb", -1)),
    ("bezogene_leistungen", "Bezogene Leistungen", "u", ("bezogene_leistungen", -1)),
    ("rohergebnis", "Rohergebnis", "s", ("rohergebnis", 1)),
    ("personalaufwand", "Personalaufwand", "p", ("personalaufwand", -1)),
    ("abschreibungen", "Abschreibungen", "p", ("abschreibungen", -1)),
    ("sonstige_aufwendungen", "Sonstige betriebliche Aufwendungen", "p", ("sonstige_aufwendungen", -1)),
    ("betriebsergebnis", "Betriebsergebnis", "s", ("betriebsergebnis", 1)),
    ("finanzergebnis", "Finanzergebnis", "p", ("finanzergebnis", 1)),
    ("ergebnis_vor_steuern", "Ergebnis vor Steuern", "s", ("ergebnis_vor_steuern", 1)),
    ("steuern_ee", "Steuern vom Einkommen und vom Ertrag", "p", ("steuern_ee", -1)),
    ("ergebnis_nach_steuern", "Ergebnis nach Steuern", "s", ("ergebnis_nach_steuern", 1)),
    ("sonstige_steuern", "Sonstige Steuern", "p", ("sonstige_steuern", -1)),
    ("jahresueberschuss", "Jahresüberschuss", "s", ("jahresueberschuss", 1)),
]
GUV_REL = [
    ("gesamtleistung", [("umsatz", 1), ("bestandsveraenderung", 1), ("aktivierte_eigenleistung", 1)]),
    ("rohergebnis", [("gesamtleistung", 1), ("erloesschmaelerungen", 1), ("sonstige_ertraege", 1), ("materialaufwand", 1)]),
    ("materialaufwand", [("materialaufwand_rhb", 1), ("bezogene_leistungen", 1)]),
    ("betriebsergebnis", [("rohergebnis", 1), ("personalaufwand", 1), ("abschreibungen", 1), ("sonstige_aufwendungen", 1)]),
    ("ergebnis_vor_steuern", [("betriebsergebnis", 1), ("finanzergebnis", 1)]),
    ("jahresueberschuss", [("ergebnis_vor_steuern", 1), ("steuern_ee", 1), ("sonstige_steuern", 1)]),
    ("ergebnis_nach_steuern", [("ergebnis_vor_steuern", 1), ("steuern_ee", 1)]),
]
GUV_FEST = ("umsatz", "abschreibungen", "personalaufwand", "sonstige_steuern")
GUV_ABGELEITET = ("ergebnis_nach_steuern",)    # Zwischensumme aus den gerundeten Zeilen (nicht auf anderen Seiten)


def guv_werte(M, sz, monate):
    """Ungerundete GuV eines Zeitraums in T€ (Aufwendungen negativ). Gesamtleistung wie in der DB-Rechnung und im
    Start-Cockpit: Umsatz (fakturiert, vor Skonti und Boni) + Bestandsveränderung + aktivierte Eigenleistungen."""
    w = {}
    for key, _, _, quelle in GUV_SCHEMA:
        if quelle:
            w[key] = quelle[1] * _summe(M, "guv", sz, quelle[0], monate)
    w["gesamtleistung"] = w["umsatz"] + w["bestandsveraenderung"] + w["aktivierte_eigenleistung"]
    return w


ZEITRAEUME = [("monat", "Juni 2027", [41]), ("kum", "Januar–Juni 2027", list(range(36, 42))),
              ("jahr", "Gesamtjahr 2027 (Hochrechnung)", list(range(36, 48)))]


def _szenarien(monate):
    """(Schlüssel, Szenario des Basismodells, Monate) für Ist bzw. Hochrechnung, Plan und Vorjahr."""
    return [("ist", "hr", monate), ("plan", "plan", monate), ("vj", "ist", [m - 12 for m in monate])]


def guv(M, G, nk=1):
    """GuV in Mio. € je Zeitraum ('monat', 'kum', 'jahr') und Szenario ('ist' = Ist bzw. Hochrechnung, 'plan', 'vj'),
    abgestimmt gerundet; dazu die Monatsreihen 2027 (hr, plan) und 2026 (vj) je Zeile, kaufmännisch gerundet."""
    out = {"schema": [[k, n, a] for k, n, a, _ in GUV_SCHEMA], "zeitraum": {}, "anpassungen": {}, "reihen": {}}
    for zk, _, monate in ZEITRAEUME:
        out["zeitraum"][zk] = {}
        for sk, sz, ms in _szenarien(monate):
            w = {k: v / 1000 for k, v in guv_werte(M, sz, ms).items()}
            r, anp = abstimmen(w, GUV_REL, nk, GUV_FEST, GUV_ABGELEITET)
            _pruefe(r, GUV_REL, nk)
            out["zeitraum"][zk][sk] = r
            if anp:
                out["anpassungen"][f"{zk}/{sk}"] = anp
    for sk, sz, ms in _szenarien(list(range(36, 48))):
        reihe = [guv_werte(M, sz, [m]) for m in ms]
        out["reihen"][sk] = {k: [round(x[k] / 1000, 3) for x in reihe] for k, _, _, _ in GUV_SCHEMA}
    return out


# =====================================================================================================
# Bilanz
# =====================================================================================================
# Schlüssel, Bezeichnung, Art, Quellzeilen der Bilanz des Basismodells
AKTIVA_SCHEMA = [
    ("anlagevermoegen", "Anlagevermögen", "s", ["anlagevermoegen"]),
    ("immaterielle_vg", "Immaterielle Vermögensgegenstände", "p", ["immaterielle_vg"]),
    ("sachanlagen", "Sachanlagen", "p", ["sachanlagen"]),
    ("finanzanlagen", "Finanzanlagen", "p", ["finanzanlagen"]),
    ("umlaufvermoegen", "Umlaufvermögen", "s", ["umlaufvermoegen"]),
    ("vorraete", "Vorräte", "p", ["vorraete"]),
    ("forderungen_lul", "Forderungen aus Lieferungen und Leistungen", "p", ["forderungen_lul"]),
    ("sonstige_vg", "Sonstige Vermögensgegenstände", "p", ["sonstige_vg"]),
    ("liquide_mittel", "Liquide Mittel", "p", ["liquide_mittel"]),
    ("arap", "Rechnungsabgrenzungsposten", "s", ["arap"]),
    ("aktiva", "Bilanzsumme", "g", ["aktiva"]),
]
PASSIVA_SCHEMA = [
    ("eigenkapital", "Eigenkapital", "s", ["eigenkapital"]),
    ("gezeichnetes_kapital", "Gezeichnetes Kapital", "p", ["gezeichnetes_kapital"]),
    ("kapitalruecklage", "Kapitalrücklage", "p", ["kapitalruecklage"]),
    ("gewinnruecklagen", "Gewinnrücklagen", "p", ["gewinnruecklagen"]),
    ("bilanzgewinn", "Bilanzgewinn", "p", ["bilanzgewinn_vorjahr", "jahresueberschuss_lfd"]),
    ("rueckstellungen", "Rückstellungen", "s", ["rueckstellungen"]),
    ("pensionsrueckstellungen", "Pensionsrückstellungen", "p", ["pensionsrueckstellungen"]),
    ("steuerrueckstellungen", "Steuerrückstellungen", "p", ["steuerrueckstellungen"]),
    ("sonstige_rueckstellungen", "Sonstige Rückstellungen", "p", ["sonstige_rueckstellungen"]),
    ("verbindlichkeiten", "Verbindlichkeiten", "s", ["verbindlichkeiten"]),
    ("verbindlichkeiten_ki", "gegenüber Kreditinstituten", "p", ["verbindlichkeiten_ki"]),
    ("verbindlichkeiten_lul", "aus Lieferungen und Leistungen", "p", ["verbindlichkeiten_lul"]),
    ("erhaltene_anzahlungen", "Erhaltene Anzahlungen", "p", ["erhaltene_anzahlungen"]),
    ("sonstige_verbindlichkeiten", "Sonstige Verbindlichkeiten", "p", ["sonstige_verbindlichkeiten"]),
    ("passiva", "Bilanzsumme", "g", ["passiva"]),
]
BILANZ_REL = [
    ("aktiva", [("anlagevermoegen", 1), ("umlaufvermoegen", 1), ("arap", 1)]),
    ("anlagevermoegen", [("immaterielle_vg", 1), ("sachanlagen", 1), ("finanzanlagen", 1)]),
    ("umlaufvermoegen", [("vorraete", 1), ("forderungen_lul", 1), ("sonstige_vg", 1), ("liquide_mittel", 1)]),
    ("passiva", [("eigenkapital", 1), ("rueckstellungen", 1), ("verbindlichkeiten", 1)]),
    ("eigenkapital", [("gezeichnetes_kapital", 1), ("kapitalruecklage", 1), ("gewinnruecklagen", 1), ("bilanzgewinn", 1)]),
    ("rueckstellungen", [("pensionsrueckstellungen", 1), ("steuerrueckstellungen", 1), ("sonstige_rueckstellungen", 1)]),
    ("verbindlichkeiten", [("verbindlichkeiten_ki", 1), ("verbindlichkeiten_lul", 1), ("erhaltene_anzahlungen", 1),
                           ("sonstige_verbindlichkeiten", 1)]),
]
# Größen, die andere Seiten ungerundet-gerundet zeigen (Kapitalfluss, Working Capital), werden nicht angepasst
BILANZ_FEST = ("liquide_mittel", "eigenkapital", "gezeichnetes_kapital", "kapitalruecklage", "vorraete",
               "forderungen_lul", "verbindlichkeiten_lul", "bilanzgewinn")
STICHTAGE = [("q1", "31.03.2027", 38), ("q2", "30.06.2027", 41), ("q3", "30.09.2027", 44), ("q4", "31.12.2027", 47)]


def bilanz_werte(M, sz, m):
    """Ungerundete Bilanz zum Monatsende m in T€ (sz: 'hr' = Ist, ab Juli 2027 Forecast; 'plan' nur 2027)."""
    return {k: sum(_fin(M, "bilanz", sz, q, m) for q in quellen) for k, _, _, quellen in AKTIVA_SCHEMA + PASSIVA_SCHEMA}


def bilanz_runden(w, nk=1):
    r, anp = abstimmen({k: v / 1000 for k, v in w.items()}, BILANZ_REL, nk, BILANZ_FEST)
    _pruefe(r, BILANZ_REL, nk)
    assert abs(r["aktiva"] - r["passiva"]) < 1e-9
    return r, anp


def bilanz(M, G, nk=1):
    """Bilanz in Mio. € je Stichtag 2027 (q1 … q4; ab q3 Forecast) mit 'ist', 'plan' und 'vj' (Stichtag des Vorjahres),
    abgestimmt gerundet; dazu die Bilanzen der Jahresenden 2024–2026 für die Strukturentwicklung."""
    out = {"aktiva": [[k, n, a] for k, n, a, _ in AKTIVA_SCHEMA], "passiva": [[k, n, a] for k, n, a, _ in PASSIVA_SCHEMA],
           "stichtag": {}, "jahresende": {}, "anpassungen": {}}
    for qk, _, m in STICHTAGE:
        out["stichtag"][qk] = {}
        for sk, sz, mm in (("ist", "hr", m), ("plan", "plan", m), ("vj", "ist", m - 12)):
            r, anp = bilanz_runden(bilanz_werte(M, sz, mm), nk)
            out["stichtag"][qk][sk] = r
            if anp:
                out["anpassungen"][f"{qk}/{sk}"] = anp
    for j, m in ((2024, 11), (2025, 23), (2026, 35)):
        r, anp = bilanz_runden(bilanz_werte(M, "ist", m), nk)
        out["jahresende"][str(j)] = r
        if anp:
            out["anpassungen"][f"{j}"] = anp
    return out


# =====================================================================================================
# Kapitalflussrechnung (indirekt)
# =====================================================================================================
CF_SCHEMA = [
    ("anfang", "Liquide Mittel am Anfang", "b", None),
    ("jahresueberschuss", "Jahresüberschuss", "p", ["jahresueberschuss"]),
    ("abschreibungen", "Abschreibungen", "p", ["abschreibungen"]),
    ("rueckstellungen", "Veränderung Rückstellungen", "p", ["veraenderung_rueckstellungen"]),
    ("vorraete", "Veränderung Vorräte", "p", ["veraenderung_vorraete"]),
    ("forderungen", "Veränderung Forderungen LuL", "p", ["veraenderung_forderungen"]),
    ("verbindlichkeiten_lul", "Veränderung Verbindlichkeiten LuL", "p", ["veraenderung_verbindlichkeiten_lul"]),
    ("sonstige", "Veränderung sonstige Aktiva und Passiva", "p",
     ["veraenderung_sonstige_aktiva", "veraenderung_sonstige_passiva"]),
    ("cf_laufend", "Cashflow aus laufender Geschäftstätigkeit", "s", ["cf_laufende_geschaeftstaetigkeit"]),
    ("cf_investition", "Cashflow aus Investitionstätigkeit", "s", ["cf_investitionstaetigkeit"]),
    ("darlehen", "Aufnahme und Tilgung von Darlehen", "p", ["veraenderung_darlehen"]),
    ("kontokorrent", "Veränderung Kontokorrent", "p", ["veraenderung_kontokorrent"]),
    ("ausschuettung", "Ausschüttung", "p", ["ausschuettung"]),
    ("cf_finanzierung", "Cashflow aus Finanzierungstätigkeit", "s", ["cf_finanzierungstaetigkeit"]),
    ("ende", "Liquide Mittel am Ende", "b", None),
    ("kreditlinie_frei", "Freie Kreditlinie", "p", None),
    ("liquiditaetsreserve", "Liquiditätsreserve", "b", None),
]
CF_REL = [
    ("ende", [("anfang", 1), ("cf_laufend", 1), ("cf_investition", 1), ("cf_finanzierung", 1)]),
    ("cf_laufend", [("jahresueberschuss", 1), ("abschreibungen", 1), ("rueckstellungen", 1), ("vorraete", 1),
                    ("forderungen", 1), ("verbindlichkeiten_lul", 1), ("sonstige", 1)]),
    ("cf_finanzierung", [("darlehen", 1), ("kontokorrent", 1), ("ausschuettung", 1)]),
    ("liquiditaetsreserve", [("ende", 1), ("kreditlinie_frei", 1)]),
]
CF_FEST = ("anfang", "jahresueberschuss", "abschreibungen", "cf_laufend")


def cf_werte(M, sz, monate):
    """Ungerundete Kapitalflussrechnung eines Zeitraums in T€; Anfangs- und Endbestand der liquiden Mittel,
    freie Kreditlinie (12 Mio. € abzüglich Kontokorrent) und Liquiditätsreserve zum Ende des Zeitraums."""
    w = {}
    for key, _, _, quellen in CF_SCHEMA:
        if quellen:
            w[key] = sum(_summe(M, "cashflow", sz, q, monate) for q in quellen)
    w["anfang"] = _fin(M, "cashflow", sz, "liquide_mittel_anfang", monate[0])
    w["ende"] = _fin(M, "cashflow", sz, "liquide_mittel_ende", monate[-1])
    w["kreditlinie_frei"] = _fin(M, "bilanz", sz, "kreditlinie_frei", monate[-1])
    w["liquiditaetsreserve"] = w["ende"] + w["kreditlinie_frei"]
    return w


def kapitalfluss(M, G, nk=1):
    """Kapitalflussrechnung in Mio. € je Zeitraum und Szenario, abgestimmt gerundet (Anfangs- und Endbestand wie in
    der Bilanz); dazu Monatsreihen 2027 (hr, plan) und 2026 (vj) je Zeile."""
    out = {"schema": [[k, n, a] for k, n, a, _ in CF_SCHEMA], "zeitraum": {}, "anpassungen": {}, "reihen": {}}
    for zk, _, monate in ZEITRAEUME:
        out["zeitraum"][zk] = {}
        for sk, sz, ms in _szenarien(monate):
            w = {k: v / 1000 for k, v in cf_werte(M, sz, ms).items()}
            r, anp = abstimmen(w, CF_REL, nk, CF_FEST)
            _pruefe(r, CF_REL, nk)
            out["zeitraum"][zk][sk] = r
            if anp:
                out["anpassungen"][f"{zk}/{sk}"] = anp
    out["monate"] = {}
    for sk, sz, ms in _szenarien(list(range(36, 48))):
        reihe = [cf_werte(M, sz, [m]) for m in ms]
        out["reihen"][sk] = {k: [round(x[k] / 1000, 3) for x in reihe] for k, _, _, _ in CF_SCHEMA}
        out["monate"][sk] = []
        for x in reihe:                  # je Monat abgestimmt gerundet (Monatsauswahl auf der Seite)
            r, _ = abstimmen({k: v / 1000 for k, v in x.items()}, CF_REL, nk, CF_FEST)
            _pruefe(r, CF_REL, nk)
            out["monate"][sk].append(r)
    return out


# =====================================================================================================
# Kostenstellenbericht Vertrieb (Kostenstellen 4100–4300 = Vertriebsgemeinkosten der DB-Rechnung)
# =====================================================================================================
def hk_absatz(M, sz, m):
    """Variable Herstellkosten des Absatzes eines Monats (T€): Material + Fremdleistungen + variable Fertigung −
    Bestandsveränderung (wie in kennzahlen() für die Erzeugnisumschlagszeit)."""
    D = M["finanzen"]["db"][_sz(sz, m)]
    s = lambda zl: sum(D[b][zl][m] or 0.0 for b in range(7))
    return s("material") + s("fremdleistung") + s("fertigung") - s("bestandsveraenderung")


def kostenstellen(M, G):
    """Kostenstellenbericht der Vertriebskostenstellen: Primärkosten je Kostenstelle × Kostenart × Monat für 2027
    (hr = Ist/Forecast, plan) und 2026 (vj = Ist, plan_vj), Maßgrößen (FTE, Aufträge, variable Herstellkosten des
    Absatzes) und der Plan-Zuschlagssatz je Kostenstelle. Vertriebskosten sind im Modell vollständig fix, Soll = Plan.
    Verrechnete Vertriebsgemeinkosten = Plan-Zuschlagssatz des Jahres × Ist-Herstellkosten des Absatzes."""
    KST, KA = M["stamm"]["kostenstellen"], M["stamm"]["kostenarten"]
    idx = [i for i, k in enumerate(KST) if k["db_gruppe"] == "VT"]
    arten = []
    kosten = {sz: {} for sz in ("hr", "plan", "vj", "plan_vj")}
    tab = {}
    for z in M["kosten"]["zeilen"]:
        if z[2] in idx:
            tab[(z[0], z[1], z[2], z[3])] = tab.get((z[0], z[1], z[2], z[3]), 0.0) + z[4] + z[5]
            if z[3] not in arten:
                arten.append(z[3])
    arten.sort()
    for sk, sz, m0 in (("hr", "hr", 36), ("plan", "plan", 36), ("vj", "ist", 24), ("plan_vj", "plan", 24)):
        for ki in idx:
            kosten[sk][KST[ki]["id"]] = {KA[a]["id"]: [round(tab.get((_sz(sz, m), m, ki, a), 0.0), 3)
                                                      for m in range(m0, m0 + 12)] for a in arten}
    hk = {sk: [round(hk_absatz(M, sz, m), 1) for m in range(m0, m0 + 12)]
          for sk, sz, m0 in (("hr", "hr", 36), ("plan", "plan", 36), ("vj", "ist", 24), ("plan_vj", "plan", 24))}
    H = M["personal"]["monate"]
    fte = {sk: {KST[ki]["id"]: [round(H[sz][f][ki][m], 3) for m in range(m0, m0 + 12)] for ki in idx}
           for sk, sz, m0, f in (("hr", "ist", 36, "fte"), ("plan", "plan", 36, "fte"), ("vj", "ist", 24, "fte"))}
    # Aufträge: Anzahl der Auftragseingänge je Monat (Ist; Plan wird nicht geführt)
    tag, me, ma = G["tag"], G["monatsende"], G["monatserster"]
    auf = M["vertrieb"]["auftraege"]["zeilen"]
    grenzen = [(tag(ma(m)), tag(me(m))) for m in range(24, 42)]
    anzahl = [0] * 18
    for x in auf:
        for i, (a0, a1) in enumerate(grenzen):
            if a0 <= x[5] <= a1:
                anzahl[i] += 1
                break
    auftraege = {"vj": anzahl[:12], "hr": anzahl[12:] + [None] * 6}
    satz = {}
    for sk, hsk in (("plan", "plan"), ("plan_vj", "plan_vj")):
        satz[sk] = {kid: sum(sum(v) for v in kosten[sk][kid].values()) / sum(hk[hsk]) for kid in kosten[sk]}
    return {"kostenstellen": [{"id": KST[ki]["id"], "name": KST[ki]["name"], "verantwortlich": KST[ki]["verantwortlich"]}
                              for ki in idx],
            "kostenarten": [{"id": KA[a]["id"], "name": KA[a]["name"]} for a in arten],
            "kosten": kosten, "hk_absatz": hk, "fte": fte, "auftraege": auftraege,
            "zuschlagssatz": {"plan": {k: round(v, 6) for k, v in satz["plan"].items()},
                              "vj": {k: round(v, 6) for k, v in satz["plan_vj"].items()}}}


# =====================================================================================================
# Finanz- und Working-Capital-Kennzahlen je Jahr
# =====================================================================================================
FINANZ_KZ = ["cashflow_ueberschlaegig", "dyn_verschuldungsgrad", "kapitalrueckflussquote", "eigenkapitalquote",
             "anlagendeckung_ii", "working_capital", "liquiditaet_1", "liquiditaet_2", "liquiditaet_3",
             "nwc_operativ", "liquide_mittel", "liquiditaetsreserve", "debitorenziel", "erzeugnisumschlagszeit",
             "materialumschlagszeit", "kreditorenziel", "cash_to_cash", "cashflow_lfd"]
BESTAND_KZ = ["vorraete", "forderungen_lul", "verbindlichkeiten_lul", "fertigerzeugnisse", "rhb", "unfertige_leistungen",
              "erhaltene_anzahlungen"]


def finanzkennzahlen(M, G):
    """Kennzahlen 2024–2027 für 'h1' (Januar–Juni, Stichtag 30.06.) und 'jahr' (Gesamtjahr, Stichtag 31.12.; 2027 =
    Hochrechnung): Listen über die vier Jahre je Kennzahl für 'ist' und 'plan' (Plan nur 2027, sonst None).
    Kennzahlen aus kennzahlen() des Basismodells; Bestände zum Stichtag aus der Bilanz; betriebliches
    Umlaufvermögen = Vorräte + Forderungen LuL (wie im betriebsnotwendigen Vermögen des ROI)."""
    K, mi = G["kennzahlen"], G["mi"]
    out = {}
    for per, bis in (("h1", 6), ("jahr", 12)):
        ist, plan = [], []
        for j in JAHRE:
            ms = list(range(mi(j, 1), mi(j, bis) + 1))
            sz = "hr" if (j == 2027 and bis == 12) else "ist"
            for ziel, s in ((ist, sz), (plan, "plan")):
                if s == "plan" and j < 2027:
                    ziel.append(None)
                    continue
                k = K(M, s, ms)
                d = {n: k[n] for n in FINANZ_KZ}
                for n in BESTAND_KZ:
                    d[n] = _fin(M, "bilanz", s, n, ms[-1])
                d["betr_umlaufvermoegen"] = d["vorraete"] + d["forderungen_lul"]
                ziel.append(d)
        namen = FINANZ_KZ + BESTAND_KZ + ["betr_umlaufvermoegen"]
        out[per] = {"ist": {n: [round(x[n], 5) for x in ist] for n in namen},
                    "plan": {n: [None if x is None else round(x[n], 5) for x in plan] for n in namen}}
    return out


# =====================================================================================================
# Cash-to-Cash-Cycle mit Herleitung
# =====================================================================================================
C2C_TEILE = [  # Schlüssel, Bezeichnung, Vorzeichen im C2C, Bestand, Bezugsgröße
    ("debitorenziel", "Debitorenziel", 1, "Ø Forderungen LuL", "Umsatz"),
    ("erzeugnisumschlagszeit", "Erzeugnisumschlagszeit", 1, "Ø Fertigerzeugnisse", "Variable Herstellkosten des Absatzes"),
    ("materialumschlagszeit", "Materialumschlagszeit", 1, "Ø Roh-, Hilfs- und Betriebsstoffe", "Materialaufwand RHB"),
    ("kreditorenziel", "Kreditorenziel", -1, "Ø Verbindlichkeiten LuL", "Materialaufwand × 1,05"),
]


def c2c_satz(M, G, sz, monate):
    """Cash-to-Cash-Cycle eines Zeitraums mit Herleitung: je Teil Tage = Ø Bestand (Monatsenden) / Bezugsgröße ×
    Kalendertage. Formeln wie in kennzahlen() des Basismodells (dort geprüft)."""
    n = len(monate)
    tage = sum(G["kalendertage"](m) for m in monate)
    mittel = lambda zl: sum(_fin(M, "bilanz", sz, zl, m) for m in monate) / n
    db = lambda zl: sum(sum(M["finanzen"]["db"][_sz(sz, m)][b][zl][m] or 0.0 for b in range(7)) for m in monate)
    basis = {
        "debitorenziel": (mittel("forderungen_lul"), db("umsatz")),
        "erzeugnisumschlagszeit": (mittel("fertigerzeugnisse"),
                                   db("material") + db("fremdleistung") + db("fertigung") - db("bestandsveraenderung")),
        "materialumschlagszeit": (mittel("rhb"), _summe(M, "guv", sz, "materialaufwand_rhb", monate)),
        "kreditorenziel": (mittel("verbindlichkeiten_lul"), _summe(M, "guv", sz, "materialaufwand", monate) * 1.05),
    }
    out = {"tage": tage}
    for k, (bestand, bezug) in basis.items():
        out[k] = {"bestand": round(bestand, 1), "bezug": round(bezug, 1), "wert": bestand / bezug * tage}
    out["cash_to_cash"] = sum(vz * out[k]["wert"] for k, _, vz, _, _ in C2C_TEILE)
    return out


def c2c(M, G, nk=1):
    """Cash-to-Cash-Cycle für 'h1' (Januar–Juni) und 'jahr' (Gesamtjahr): 2027 mit Ist bzw. Hochrechnung, Plan und
    Vorjahr samt Herleitung, abgestimmt gerundete Tage (C2C = Debitorenziel + Erzeugnis- + Materialumschlagszeit −
    Kreditorenziel) und die Entwicklung 2024–2027."""
    K, mi = G["kennzahlen"], G["mi"]
    rel = [("cash_to_cash", [(k, vz) for k, _, vz, _, _ in C2C_TEILE])]
    out = {"teile": [[k, n, vz, b, z] for k, n, vz, b, z in C2C_TEILE]}
    for per, bis in (("h1", 6), ("jahr", 12)):
        out[per] = {"jahre": {"ist": [], "plan": []}}
        for j in JAHRE:
            ms = list(range(mi(j, 1), mi(j, bis) + 1))
            for sk, sz in (("ist", "hr"), ("plan", "plan")):
                if sk == "plan" and j < 2027:
                    out[per]["jahre"]["plan"].append(None)
                    continue
                s = c2c_satz(M, G, sz, ms)
                k = K(M, "hr" if sz == "hr" and bis == 12 and j == 2027 else ("plan" if sz == "plan" else "ist"), ms)
                for t in ("debitorenziel", "erzeugnisumschlagszeit", "materialumschlagszeit", "kreditorenziel"):
                    assert abs(s[t]["wert"] - k[t]) < 1e-6, (per, j, sk, t)
                assert abs(s["cash_to_cash"] - k["cash_to_cash"]) < 1e-6
                r, _ = abstimmen({t: (s[t]["wert"] if t != "cash_to_cash" else s[t]) for t in
                                  [x[0] for x in C2C_TEILE] + ["cash_to_cash"]}, rel, nk)
                _pruefe(r, rel, nk)
                satz = {"tage": s["tage"], "werte": r,
                        "herleitung": {t: [s[t]["bestand"], s[t]["bezug"]] for t in [x[0] for x in C2C_TEILE]}}
                out[per]["jahre"][sk].append(satz)
    return out


# =====================================================================================================
# Einzel-Kennzahlen: Monatsreihen der DB-Rechnung je Business Unit
# =====================================================================================================
EINZEL_KZ = [  # Schlüssel der DB-Rechnung, Bezeichnung, je Business Unit verfügbar
    ("gesamtleistung", "Gesamtleistung", True), ("umsatz", "Umsatz", True), ("rohertrag", "Rohertrag", True),
    ("db1", "DB I", True), ("db2", "DB II", True), ("db3", "DB III (Ergebnis Business Unit)", True),
    ("betriebsergebnis", "Betriebsergebnis", False),
]


def einzelkennzahlen(M, G):
    """Monatswerte Januar 2024 – Dezember 2027 (T€) je Kennzahl × Einheit (Business Unit 0–5, 6 = Zentrale) für
    'ist' (bis Juni 2027 Ist, danach Forecast) und 'plan'. DB III der Zentrale = 0 (ihre Kosten stehen nach dem DB III);
    Betriebsergebnis nur für das Unternehmen."""
    D = M["finanzen"]["db"]
    out = {"kennzahlen": [[k, n, b] for k, n, b in EINZEL_KZ], "ist": {}, "plan": {}}
    for k, _, _ in EINZEL_KZ:
        out["ist"][k] = [[round(D[_sz("hr", m)][b][k][m] or 0.0, 1) for m in range(N)] for b in range(7)]
        out["plan"][k] = [[round(D["plan"][b][k][m] or 0.0, 1) for m in range(N)] for b in range(7)]
    return out


if __name__ == "__main__":
    G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
    M = G["modell"]()
    f = lambda v: f"{v:8.1f}".replace(".", ",")
    g = guv(M, G)
    print("GuV Januar–Juni 2027, Mio. € (Ist | Plan | Vorjahr)")
    for k, n, a in g["schema"]:
        z = g["zeitraum"]["kum"]
        print(f"  {n:40s} {f(z['ist'][k])} {f(z['plan'][k])} {f(z['vj'][k])}")
    print("  Rundungsanpassungen (Schritte von 0,1 Mio. €):", g["anpassungen"])
    b = bilanz(M, G)
    print("Bilanz 30.06.2027, Mio. € (Ist | Plan | Vorjahr)")
    for k, n, a in b["aktiva"] + b["passiva"]:
        z = b["stichtag"]["q2"]
        print(f"  {n:44s} {f(z['ist'][k])} {f(z['plan'][k])} {f(z['vj'][k])}")
    print("  Rundungsanpassungen:", b["anpassungen"])
    c = kapitalfluss(M, G)
    print("Kapitalflussrechnung Januar–Juni 2027, Mio. € (Ist | Plan | Vorjahr)")
    for k, n, a in c["schema"]:
        z = c["zeitraum"]["kum"]
        print(f"  {n:44s} {f(z['ist'][k])} {f(z['plan'][k])} {f(z['vj'][k])}")
    print("  Rundungsanpassungen:", c["anpassungen"])
    # Abstimmungen zwischen den Rechenwerken (gerundete Werte)
    for zk in ("monat", "kum", "jahr"):
        for sk in ("ist", "plan", "vj"):
            assert g["zeitraum"][zk][sk]["jahresueberschuss"] == c["zeitraum"][zk][sk]["jahresueberschuss"]
            assert g["zeitraum"][zk][sk]["abschreibungen"] == -c["zeitraum"][zk][sk]["abschreibungen"]
    assert c["zeitraum"]["kum"]["ist"]["ende"] == b["stichtag"]["q2"]["ist"]["liquide_mittel"]
    assert c["zeitraum"]["kum"]["ist"]["anfang"] == b["jahresende"]["2026"]["liquide_mittel"]
    assert c["zeitraum"]["jahr"]["ist"]["ende"] == b["stichtag"]["q4"]["ist"]["liquide_mittel"]
    assert c["zeitraum"]["kum"]["plan"]["ende"] == b["stichtag"]["q2"]["plan"]["liquide_mittel"]
    print("Abstimmung GuV ↔ Kapitalfluss ↔ Bilanz (Jahresüberschuss, Abschreibungen, liquide Mittel): ok")
    k = kostenstellen(M, G)
    h1 = range(6)
    for ks in k["kostenstellen"]:
        ist = sum(sum(v[i] for i in h1) for v in k["kosten"]["hr"][ks["id"]].values())
        pl = sum(sum(v[i] for i in h1) for v in k["kosten"]["plan"][ks["id"]].values())
        print(f"Kostenstelle {ks['id']} {ks['name']:22s} Jan–Jun Ist {ist:7.1f} T€ | Plan {pl:7.1f} | "
              f"Plan-Zuschlagssatz {k['zuschlagssatz']['plan'][ks['id']] * 100:.3f} %")
    ges = sum(sum(v[i] for i in h1) for kid in k["kosten"]["hr"] for v in k["kosten"]["hr"][kid].values())
    vt = G["summe"](M, "db", "vtgk", "ist", range(36, 42))
    print(f"Vertrieb gesamt {ges:.1f} T€ = Vertriebsgemeinkosten der DB-Rechnung {vt:.1f} T€")
    assert abs(ges - vt) < 0.05
    print("Aufträge Jan–Jun 2027:", sum(k["auftraege"]["hr"][:6]), "Vorjahr:", sum(k["auftraege"]["vj"][:6]),
          "| var. HK des Absatzes:", round(sum(k["hk_absatz"]["hr"][:6])), round(sum(k["hk_absatz"]["plan"][:6])))
    fk = finanzkennzahlen(M, G)
    for per in ("h1", "jahr"):
        print("Finanzkennzahlen", per)
        for n in ("eigenkapitalquote", "liquiditaet_1", "liquiditaet_2", "liquiditaet_3", "dyn_verschuldungsgrad",
                  "kapitalrueckflussquote", "anlagendeckung_ii"):
            print(f"  {n:26s}", [round(v * (1 if n == 'dyn_verschuldungsgrad' else 100), 1) for v in fk[per]["ist"][n]],
                  "Plan 2027", round(fk[per]["plan"][n][3] * (1 if n == 'dyn_verschuldungsgrad' else 100), 1))
    cc = c2c(M, G)
    for per in ("h1", "jahr"):
        s = cc[per]["jahre"]
        print("C2C", per, [x["werte"] for x in s["ist"]][3], "Plan", s["plan"][3]["werte"])
    e = einzelkennzahlen(M, G)
    gl = sum(e["ist"]["gesamtleistung"][b][m] for b in range(7) for m in range(36, 42))
    print(f"Einzel-Kennzahlen: Gesamtleistung Jan–Jun 2027 {gl / 1000:.1f} Mio. €")
