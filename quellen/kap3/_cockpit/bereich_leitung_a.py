"""Bereichsmodul Leitung operativ – Paket leitung_a (Abb. 3.81–3.83, 3.85–3.88).

Ergänzt das Basismodell (cockpit_modell.py) um Ableitungen, die nur die Leitungsseiten brauchen. Überschreibt nichts,
erfindet keine neuen Bewegungsdaten und nutzt keine Zufallszahlen. Beschreibung: README_leitung_a.md.

Nutzung in einem daten_*.py (das Modell wird vom Aufrufer geladen und übergeben):
    G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py")); M = G["modell"]()
    B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_a.py"))
    B["db_jahr"](M)            # DB-Rechnung je Business Unit × Zeile × Monat 2027 (hr, plan) und 2026 (vj)
    B["bwa"](M)                # BWA nach Kostenarten je Organisation (Werk Nord, Werk Süd) × Zeile × Monat
    B["bnv_teile"](M, sz, m)   # betriebsnotwendiges Anlage- und Umlaufvermögen zum Monatsende
    B["auftragseingang"](M)    # Auftragseingang je Kunde × Artikel × Monat (Ist) und Plan/Forecast-Annahme
`python3 bereich_leitung_a.py` lädt das Basismodell und gibt die Abstimmungen aus.
"""
import datetime as dt
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
IST = 42          # erster Forecast-Monat (Juli 2027)
N = 48

# DB-Schema der Leitungsseiten (Erfolgsanalyse, Business-Unit-Analyse): Schlüssel der DB-Rechnung, Bezeichnung,
# Art (s = Summenzeile, p = Position), Vorzeichen in der Rechnung (+1 Leistung, −1 Abzug), Wirkung eines Anstiegs
DB_SCHEMA = [
    ("gesamtleistung", "Gesamtleistung", "s", 1, 1),
    ("skonti", "Skonti", "p", -1, -1),
    ("boni", "Boni", "p", -1, -1),
    ("ausgangsfrachten", "Ausgangsfrachten", "p", -1, -1),
    ("nettoleistung", "Nettoleistung", "s", 1, 1),
    ("material", "Materialkosten", "p", -1, -1),
    ("fremdleistung", "Fremdleistungen", "p", -1, -1),
    ("rohertrag", "Rohertrag", "s", 1, 1),
    ("fertigung", "Variable Fertigungskosten", "p", -1, -1),
    ("db1", "DB I", "s", 1, 1),
    ("mgk", "Materialgemeinkosten", "p", -1, -1),
    ("fgk", "Fertigungsgemeinkosten", "p", -1, -1),
    ("db2", "DB II", "s", 1, 1),
    ("vwgk", "Verwaltungsgemeinkosten", "p", -1, -1),
    ("vtgk", "Vertriebsgemeinkosten", "p", -1, -1),
    ("db3", "DB III (Ergebnis Business Unit)", "s", 1, 1),
    ("zentrale_kosten", "Zentrale Kosten", "p", -1, -1),
    ("sonstige_ertraege", "Sonstige betriebliche Erträge", "p", 1, 1),
    ("betriebsergebnis", "Betriebsergebnis", "s", 1, 1),
]

# BWA nach Kostenarten (Gesamtkostenverfahren, abgestimmt auf die GuV des Basismodells)
BWA_ZEILEN = [
    ("gesamtleistung", "Gesamtleistung", "s", 1, 1),
    ("erloesschmaelerungen", "Erlösschmälerungen (Skonti, Boni)", "p", -1, -1),
    ("sonstige_ertraege", "Sonstige betriebliche Erträge", "p", 1, 1),
    ("material_fremd", "Material und Fremdleistungen", "p", -1, -1),
    ("energie", "Energie, Hilfsstoffe, Werkzeuge", "p", -1, -1),
    ("rohergebnis", "Rohergebnis", "s", 1, 1),
    ("personal", "Personalaufwand", "p", -1, -1),
    ("leiharbeit", "Leiharbeit", "p", -1, -1),
    ("abschreibungen", "Abschreibungen", "p", -1, -1),
    ("miete", "Miete und Leasing", "p", -1, -1),
    ("instandhaltung", "Fremdinstandhaltung", "p", -1, -1),
    ("edv", "EDV-Kosten", "p", -1, -1),
    ("werbung", "Werbung und Messen", "p", -1, -1),
    ("reisen", "Reisekosten", "p", -1, -1),
    ("beratung", "Beratung", "p", -1, -1),
    ("versicherungen", "Versicherungen", "p", -1, -1),
    ("kfz", "Kfz-Kosten", "p", -1, -1),
    ("frachten", "Ausgangsfrachten", "p", -1, -1),
    ("sonstige_kosten", "Sonstige Kosten", "p", -1, -1),
    ("betriebsergebnis", "Betriebsergebnis", "s", 1, 1),
]
# Kostenarten des Basismodells → BWA-Zeile
BWA_KOSTENART = {"LO": "personal", "GH": "personal", "SZ": "personal", "LA": "leiharbeit", "EN": "energie",
                 "BS": "energie", "WZ": "energie", "IH": "instandhaltung", "AF": "abschreibungen", "MI": "miete",
                 "IT": "edv", "WE": "werbung", "RK": "reisen", "BE": "beratung", "VS": "versicherungen", "KF": "kfz",
                 "SO": "sonstige_kosten"}
ORGANISATIONEN = ["Werk Nord", "Werk Süd"]   # Werk Nord inkl. Zentrale, Vertrieb und Objektprojekte


def laden():
    """Basismodul und Basismodell (für Aufrufe ohne eigenes Modell)."""
    G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
    return G, G["modell"]()


def _sz(sz, m):
    """'hr' = Ist bis Juni 2027, danach Forecast."""
    if sz == "hr":
        return "ist" if m < IST else "fc"
    return sz


def db_jahr(M):
    """DB-Rechnung je Szenario × Business Unit (0–5, 6 = ohne BU/Zentrale) × Zeile × Monat (12 Werte, T€):
    'hr' 2027 (Januar–Juni Ist, Juli–Dezember Forecast), 'plan' 2027, 'vj' 2026 (Ist). Werte unverändert aus
    M["finanzen"]["db"]; 'ohne BU' trägt aktivierte Eigenleistungen, zentrale Kosten und sonstige Erträge."""
    D = M["finanzen"]["db"]
    out = {}
    for sz, ms in (("hr", range(36, 48)), ("plan", range(36, 48)), ("vj", range(24, 36))):
        out[sz] = [{zl: [D["ist" if sz == "vj" else _sz(sz, m)][b][zl][m] or 0.0 for m in ms]
                    for zl, *_ in DB_SCHEMA} for b in range(7)]
    return out


def bnv_teile(M, sz, m):
    """Betriebsnotwendiges Vermögen zum Monatsende, aufgeteilt (Summe = bnv() des Basismodells):
    betriebsnotwendiges Anlagevermögen = immaterielle VG + Sachanlagen (ohne Finanzanlagen),
    betriebsnotwendiges Umlaufvermögen = Vorräte + Forderungen LuL (ohne sonstige VG und liquide Mittel)."""
    B = M["finanzen"]["bilanz"][_sz(sz, m)]
    av = B["immaterielle_vg"][m] + B["sachanlagen"][m]
    uv = B["vorraete"][m] + B["forderungen_lul"][m]
    return av, uv


def bwa(M):
    """BWA je Szenario ('hr' 2027, 'plan' 2027, 'vj' 2026) × Organisation (0 Werk Nord, 1 Werk Süd) × Zeile ×
    Monat (12 Werte, T€). Gesamtleistung wie in der DB-Rechnung (vor Skonti und Boni, = Start-Cockpit), die
    Erlösschmälerungen folgen als eigene Zeile; ab dem Rohergebnis gelten die Werte der GuV. Zuordnung: Leistungen, Erlösschmälerungen, Material, Fremdleistungen und Ausgangsfrachten
    über das Werk der Business Unit (Objektprojekte und Zentrale → Werk Nord); Kostenarten über das Werk der
    Kostenstelle. Σ beider Werke = GuV des Basismodells (Gesamtleistung − Erlösschmälerungen, Rohergebnis, Personalaufwand,
    Abschreibungen, sonstige Aufwendungen, Betriebsergebnis)."""
    S = M["stamm"]
    D = M["finanzen"]["db"]
    werk_bu = [1 if b["werk"] == "Werk Süd" else 0 for b in S["business_units"]] + [0]
    werk_kst = [k["werk"] for k in S["kostenstellen"]]
    ka_zeile = [BWA_KOSTENART[k["id"]] for k in S["kostenarten"]]
    keys = [z[0] for z in BWA_ZEILEN]
    plan_kosten = {}
    for z in M["kosten"]["zeilen"]:
        plan_kosten.setdefault((z[0], z[1]), []).append(z)
    out = {}
    for sz, ms in (("hr", range(36, 48)), ("plan", range(36, 48)), ("vj", range(24, 36))):
        tab = [{k: [0.0] * 12 for k in keys} for _ in ORGANISATIONEN]
        for i, m in enumerate(ms):
            szm = "ist" if sz == "vj" else _sz(sz, m)
            for b in range(7):
                x, w = D[szm][b], werk_bu[b]
                v = lambda zl: x[zl][m] or 0.0
                tab[w]["gesamtleistung"][i] += v("gesamtleistung")
                tab[w]["erloesschmaelerungen"][i] += v("skonti") + v("boni")
                tab[w]["sonstige_ertraege"][i] += v("sonstige_ertraege")
                tab[w]["material_fremd"][i] += v("material") + v("fremdleistung")
                tab[w]["frachten"][i] += v("ausgangsfrachten")
            for z in plan_kosten.get((szm, m), []):
                tab[werk_kst[z[2]]][ka_zeile[z[3]]][i] += z[4] + z[5]
            for t in tab:
                t["rohergebnis"][i] = t["gesamtleistung"][i] - t["erloesschmaelerungen"][i] + t["sonstige_ertraege"][i] \
                    - t["material_fremd"][i] - t["energie"][i]
                t["betriebsergebnis"][i] = t["rohergebnis"][i] - sum(t[k][i] for k in keys[6:-1])
        out[sz] = tab
    return out


def _monat_von_tag(M, t):
    d = dt.date.fromisoformat(M["zeit"]["tag0"]) + dt.timedelta(days=t)
    return (d.year - 2024) * 12 + d.month - 1


def auftragseingang(M):
    """Auftragseingang des Produktgeschäfts je Szenario × (Kunde, Artikel) × Monat (T€).
    'ist': Kundenaufträge nach Eingangsdatum (Summe = kennzahlen()['auftragseingang']), Monate 0 … 41.
    'plan' und 'fc': Der Plan 2027 kennt keine Auftragsplanung – Annahme Book-to-Bill 1,0: Plan-Auftragseingang =
    Plan-Umsatz der Produkte im selben Monat, Forecast Juli–Dezember 2027 = Forecast-Umsatz. Objektprojekte führen
    ihren Auftragseingang im Projekt-Cockpit (nicht enthalten)."""
    out = {"ist": {}, "plan": {}, "fc": {}}
    for a in M["vertrieb"]["auftraege"]["zeilen"]:
        m = _monat_von_tag(M, a[5])
        if 0 <= m < IST:
            d = out["ist"].setdefault((a[1], a[2]), {})
            d[m] = d.get(m, 0.0) + a[4]
    for z in M["vertrieb"]["zeilen"]:
        if z[0] in ("plan", "fc") and z[1] >= 0:
            d = out[z[0]].setdefault((z[2], z[3]), {})
            d[z[1]] = d.get(z[1], 0.0) + z[7]
    return out


def kontrollen(M):
    """Abstimmungen der Ableitungen mit dem Basismodell (maximale Abweichung in T€)."""
    G = M["finanzen"]["guv"]
    W = bwa(M)
    abw = 0.0
    for sz, ms in (("hr", range(36, 48)), ("plan", range(36, 48)), ("vj", range(24, 36))):
        for i, m in enumerate(ms):
            g = G["ist" if sz == "vj" else _sz(sz, m)]
            s = lambda k: W[sz][0][k][i] + W[sz][1][k][i]
            abw = max(abw, abs(s("gesamtleistung") - s("erloesschmaelerungen") - g["gesamtleistung_guv"][m]))
            paare = [("rohergebnis", "rohergebnis"),
                     ("personal", "personalaufwand"), ("abschreibungen", "abschreibungen"),
                     ("betriebsergebnis", "betriebsergebnis")]
            for a, b in paare:
                abw = max(abw, abs(s(a) - g[b][m]))
            sonst = sum(s(k) for k in ("leiharbeit", "miete", "instandhaltung", "edv", "werbung", "reisen", "beratung",
                                       "versicherungen", "kfz", "frachten", "sonstige_kosten"))
            abw = max(abw, abs(sonst - g["sonstige_aufwendungen"][m]))
    bn = max(abs(sum(bnv_teile(M, "ist", m)) - sum(M["finanzen"]["bilanz"]["ist"][x][m] for x in
                 ("immaterielle_vg", "sachanlagen", "vorraete", "forderungen_lul"))) for m in range(IST))
    A = auftragseingang(M)
    ae = sum(v for d in A["ist"].values() for m, v in d.items() if 36 <= m < IST)
    return {"max_abw_bwa_guv": round(abw, 3), "max_abw_bnv": round(bn, 3), "auftragseingang_2027h1": round(ae, 1)}


if __name__ == "__main__":
    G, M = laden()
    print("Kontrollen:", kontrollen(M))
    W = bwa(M)
    for o, name in enumerate(ORGANISATIONEN):
        print(f"{name}: Gesamtleistung Jan–Jun 2027 {sum(W['hr'][o]['gesamtleistung'][:6]):,.0f} T€, "
              f"Betriebsergebnis {sum(W['hr'][o]['betriebsergebnis'][:6]):,.0f} T€ "
              f"(Plan {sum(W['plan'][o]['betriebsergebnis'][:6]):,.0f}, VJ {sum(W['vj'][o]['betriebsergebnis'][:6]):,.0f})")
    av, uv = zip(*[bnv_teile(M, "ist", m) for m in range(36, IST)])
    print(f"Ø betriebsnotwendiges Anlagevermögen Jan–Jun 2027 {sum(av) / 6:,.0f} T€, Umlaufvermögen {sum(uv) / 6:,.0f} T€")
