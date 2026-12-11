#!/usr/bin/env python3
"""Bereichsmodul Personal (Paket personal_a) für das Controlling-Cockpit, Kap. 3.9 (Abb. 3.159–3.168; Grundlage
auch für personal_b, Abb. 3.169–3.177).

Ergänzt das Basismodell (cockpit_modell.py, unverändert) um Personaldaten, die mehrere Personalseiten brauchen:
Organisation (Bereich › Kostenstelle), Stellenplan und Bestand je Mitarbeitergruppe, Bestandsplanung 2027,
Bedarfsplanung 2028, Personalgewinnung (Stellen, Bewerbungen mit Phasen, Kanälen und Kosten), Ausleihen zwischen
Kostenstellen und Schichtbesetzung der Fertigung. Alles wird aus dem Basismodell abgeleitet; bestehende Werte
werden nie überschrieben. Beschreibung, Formeln und Abstimmungen: README_personal_a.md im selben Ordner.

Aufruf in einem daten_*.py:
    G  = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
    PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_personal_a.py"))
    M  = G["modell"]()
    X  = PA["personal_a"](M)                                        # dict, deterministisch
    k  = PA["kennzahlen_personal"](M, X, "ist", range(36, 42))       # Kennzahlen Jan–Jun 2027, alle Kostenstellen
    k  = PA["kennzahlen_personal"](M, X, "vj", range(36, 42), ks)    # ks = Liste von Kostenstellen-Indizes

Direkt aufgerufen (python3 bereich_personal_a.py) gibt es Kontrollsummen und Abstimmungen aus;
`python3 bereich_personal_a.py --bausteine` kopiert personal_bausteine.js in alle Personal-Seiten
(Block zwischen /* PERSONAL-ANFANG */ und /* PERSONAL-ENDE */; --pruefen meldet nur).
"""
import json
import os
import random
import runpy
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
_G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
SEED = _G["SEED"]
N, IST = _G["N"], _G["IST"]
VERSION = "1.1"

# Organisation der Personalseiten: Bereich › Kostenstelle (Feld "bereich" der Kostenstellen im Basismodell)
BEREICHE = ["Produktion", "Lager", "Einkauf", "Vertrieb", "Verwaltung", "Sonstige"]
GRUPPEN = ["gewerblich", "angestellt", "Auszubildende"]            # Feld "typ" der Mitarbeitenden
QUALIFIKATIONEN = ["angelernt", "Fachkraft", "Meister/Techniker", "Akademiker"]
SCHICHTEN = ["Früh", "Spät", "Nacht"]
PLANMAESSIG = ("Rente", "Befristung")                             # planmäßige Austrittsgründe; übrige unplanmäßig
STUNDEN_TAG = _G["STUNDEN_TAG"]
H1_2027 = range(36, 42)
JAHR_2027 = range(36, 48)

# ---- Bestands- und Bedarfsplanung ----
ABGANG_UNPLAN_H2 = 0.034          # erwartete unplanmäßige Abgänge Juli–Dezember 2027 in % des FTE-Bestands 30.06.
ABGANG_FAKTOR = {"FERT": 1.10, "MGK": 1.05, "PROJ": 1.10, "FGK": 0.80, "VT": 0.70, "VW": 0.60, "ZENT": 0.40}
AZUBI_PLAN = {"3100": 1, "3200": 2, "3300": 1, "3400": 2, "3500": 2, "2200": 1, "1200": 1}   # Ausbildungsbeginn 01.09.
PERSONEN_BIS_KOEPFE = 10          # Personenebene der Bestandsplanung nur für Kostenstellen bis 10 Köpfe
MENGE_2028 = {"FERT": 1.020, "PROJ": 1.030, "MGK": 1.010, "FGK": 1.000, "VT": 1.000, "VW": 0.985, "ZENT": 1.000}

# ---- Personalgewinnung ----
PHASEN = ["Bewerbung", "Pre-Selektion", "Bewerbergespräch", "Vertragsverhandlung", "Onboarding", "Start bis Fristende"]
# Kanal: Name, intern (Bewerber ist bereits im Unternehmen eingesetzt, v. a. Leiharbeitnehmer), Anteil an den
# Bewerbungen, Erfolgsgewicht (Einstellungen), Kanalkosten je Bewerbung (€), Prämie je Einstellung (€)
KANAELE = [
    ("Social Media", False, 45, 0.7, 25, 0),
    ("Eigene Homepage", False, 25, 2.0, 5, 0),
    ("Bundesagentur für Arbeit", False, 5, 0.5, 0, 0),
    ("Jobbörsen/-portale", False, 35, 1.0, 60, 0),
    ("Zeitschriften/Zeitungen", False, 10, 0.5, 140, 0),
    ("Intranet/Portale", True, 20, 1.6, 2, 0),
    ("Schwarzes Brett", True, 15, 0.8, 1, 0),
    ("Newsletter/Rundmails", True, 10, 0.6, 2, 0),
    ("Empfehlungen", False, 5, 8.0, 0, 1500),
]
KOSTEN_PHASE = [10, 15, 110, 90, 240, 0]     # interne Bearbeitungskosten je erreichter Phase (€, kumulierend)
PROBEZEIT_TAGE = 183
BEWERBUNGEN_AB = _G["tag"](_G["dt"].date(2026, 1, 1))        # Seiten zeigen Eingänge ab 01.01.2026

# ---- Ausleihen (vorübergehender Einsatz in einer anderen Kostenstelle) ----
# Gewicht der abgebenden und der aufnehmenden Kostenstellen; 2027 leihen die Engpassbereiche stärker aus
AUSLEIHE_AB = {"3300": 3.0, "3400": 3.0, "2200": 2.0, "3100": 1.5, "3700": 0.6, "3800": 0.5, "3200": 0.8,
               "3500": 0.6, "2300": 1.2, "5100": 0.8}
AUSLEIHE_ZU = {"3200": 3.5, "3500": 3.0, "3100": 1.5, "3400": 1.0, "3300": 0.5, "2200": 0.6, "2300": 0.5,
               "5100": 0.8, "3800": 0.4}
AUSLEIHE_FAELLE = {2026: 21, 2027: 29}        # Fälle je Monat (Mittel)

# ---- Schichtbesetzung ----
SCHICHT_TOLERANZ = 0.10           # Unter-/Überschreitung, wenn die Besetzung um mehr als 10 % vom Bedarf abweicht


def rng(teil):
    return random.Random(f"{SEED}/personal_a/{teil}")


def _runden_summe(werte, ziel, nk):
    """Rundet eine Liste auf nk Stellen; die Differenz zur Zielsumme geht an den größten Wert."""
    r = [round(v, nk) for v in werte]
    if r:
        i = max(range(len(r)), key=lambda k: r[k])
        r[i] = round(r[i] + round(ziel, nk) - sum(r), nk)
    return r


def _ganz(werte, ziel):
    """Ganzzahlige Aufteilung nach dem größten Rest (Summe = ziel)."""
    s = sum(werte)
    if s <= 0:
        return [0] * len(werte)
    roh = [v / s * ziel for v in werte]
    g = [int(x) for x in roh]
    for i in sorted(range(len(roh)), key=lambda k: roh[k] - g[k], reverse=True)[:int(round(ziel - sum(g)))]:
        g[i] += 1
    return g


def aktiv(x, t):
    """Mitarbeitende/-r ist am Tag t (Monatsende) im Bestand."""
    return x["eintritt"] <= t and (x["austritt"] is None or x["austritt"] > t)


def organisation(M):
    """Bereiche mit ihren Kostenstellen (Indizes) in der Reihenfolge der Personalseiten."""
    K = M["stamm"]["kostenstellen"]
    return [{"name": b, "kst": [ki for ki, k in enumerate(K) if k["bereich"] == b]} for b in BEREICHE]


# =====================================================================================================
# Bestand und Stellenplan je Kostenstelle × Mitarbeitergruppe × Monat
# =====================================================================================================
def _bestand_stellenplan(M):
    K, MA, H = M["stamm"]["kostenstellen"], M["personal"]["mitarbeitende"], M["personal"]["monate"]
    nK, nG = len(K), len(GRUPPEN)
    gi = {g: i for i, g in enumerate(GRUPPEN)}
    fte = [[[0.0] * N for _ in range(nG)] for _ in range(nK)]
    kopf = [[[0] * N for _ in range(nG)] for _ in range(nK)]
    for m in range(IST):
        e = _G["tag"](_G["monatsende"](m))
        for x in MA:
            if aktiv(x, e):
                fte[x["kst"]][gi[x["typ"]]][m] += x["fte"]
                kopf[x["kst"]][gi[x["typ"]]][m] += 1
    for ki in range(nK):
        for m in range(IST, N):       # Forecast: Bestand des Basismodells in der Struktur vom 30.06.2027
            f = [fte[ki][g][IST - 1] for g in range(nG)]
            k = [kopf[ki][g][IST - 1] for g in range(nG)]
            ff = _runden_summe([v / max(sum(f), 1e-9) * H["ist"]["fte"][ki][m] for v in f], H["ist"]["fte"][ki][m], 3)
            kk = _ganz(k, H["ist"]["kopf"][ki][m])
            for g in range(nG):
                fte[ki][g][m], kopf[ki][g][m] = ff[g], kk[g]
        for g in range(nG):
            fte[ki][g] = [round(v, 3) for v in fte[ki][g]]
    # Stellenplan: Plan-FTE und Plan-Köpfe des Basismodells in der Ist-Struktur vom Dezember des Vorjahres
    sfte = [[[0.0] * N for _ in range(nG)] for _ in range(nK)]
    skopf = [[[0] * N for _ in range(nG)] for _ in range(nK)]
    for ki in range(nK):
        for m in range(N):
            ref = max(0, m // 12 * 12 - 1)
            f = [fte[ki][g][ref] for g in range(nG)]
            k = [kopf[ki][g][ref] for g in range(nG)]
            ff = _runden_summe([v / max(sum(f), 1e-9) * H["plan"]["fte"][ki][m] for v in f], H["plan"]["fte"][ki][m], 3)
            kk = _ganz(k, H["plan"]["kopf"][ki][m])
            for g in range(nG):
                sfte[ki][g][m], skopf[ki][g][m] = ff[g], kk[g]
    return {"fte": fte, "kopf": kopf}, {"fte": sfte, "kopf": skopf}


# =====================================================================================================
# Bestandsplanung 2027: Bestand 01.01. − Abgänge + Zugänge = Plan-Bestand 31.12. (+ Mehrarbeit)
# =====================================================================================================
def _bestandsplanung(M):
    K, MA, H = M["stamm"]["kostenstellen"], M["personal"]["mitarbeitende"], M["personal"]["monate"]
    tag, ende = _G["tag"], _G["monatsende"]
    t0, t1, t2 = tag(ende(35)), tag(ende(41)), tag(ende(47))       # 31.12.2026, 30.06.2027, 31.12.2027
    r = rng("bestandsplanung")
    plan, personen = [], []
    for ki, k in enumerate(K):
        leute = [x for x in MA if x["kst"] == ki]
        start = [x for x in leute if aktiv(x, t0)]
        b0 = sum(x["fte"] for x in start)
        b1 = sum(x["fte"] for x in leute if aktiv(x, t1))
        b2 = H["ist"]["fte"][ki][47]
        zeilen = {}                                                # je Person: [fte 01.01., ap, au, zp, ze, fc-Marke, Hinweis]

        def z(x):
            return zeilen.setdefault(x["id"], [x["fte"] if aktiv(x, t0) else 0.0, 0.0, 0.0, 0.0, 0.0, 0, ""])
        for x in start:
            z(x)
        # Januar–Juni (Ist)
        ap_i = au_i = zu_i = zu_azubi_i = 0.0
        for x in leute:
            if t0 < x["eintritt"] <= t1:
                zu_i += x["fte"]
                zu_azubi_i += x["fte"] if x["vertrag"] == "Ausbildung" else 0.0
                z(x)[6] = "Eintritt " + _G["datum"](x["eintritt"]).strftime("%d.%m.%Y")
            if x["austritt"] is not None and t0 < x["austritt"] <= t1 and x["eintritt"] <= x["austritt"]:
                if x["austrittsgrund"] in PLANMAESSIG:
                    ap_i += x["fte"]
                    z(x)[1] -= x["fte"]
                else:
                    au_i += x["fte"]
                    z(x)[2] -= x["fte"]
                z(x)[6] = (z(x)[6] + "; " if z(x)[6] else "") + x["austrittsgrund"] + " " + \
                    _G["datum"](x["austritt"]).strftime("%d.%m.%Y")
        # Juli–Dezember (Erwartung): planmäßig = Rentenbeginn ab 65 Jahren und auslaufende Befristungen
        ap_f = 0.0
        for x in leute:
            if not aktiv(x, t1):
                continue
            alter = 2027 - x["geburtsjahr"]
            if alter >= 65 or (alter == 64 and r.random() < 0.35):
                ap_f += x["fte"]
                z(x)[1] -= x["fte"]
                z(x)[5], z(x)[6] = 1, f"Rentenbeginn {r.randint(7, 12):02d}/2027 (Erwartung)"
            elif x["vertrag"] == "befristet":
                tage = t1 - x["eintritt"]
                rest = (365 - tage % 365) % 365 or 365             # nächster Jahrestag des Vertrags
                if rest <= t2 - t1 and r.random() < 0.5:
                    ap_f += x["fte"]
                    z(x)[1] -= x["fte"]
                    z(x)[5] = 1
                    z(x)[6] = "Befristung endet " + _G["datum"](t1 + rest).strftime("%d.%m.%Y") + " (Erwartung)"
        au_f = round(b1 * ABGANG_UNPLAN_H2 * ABGANG_FAKTOR[k["db_gruppe"]], 1)
        zu_f = b2 - b1 + ap_f + au_f
        if zu_f < 0:                                               # Bestand sinkt stärker: als unplanmäßiger Abgang
            au_f, zu_f = au_f - zu_f, 0.0
        zu_azubi_f = min(float(AZUBI_PLAN.get(k["id"], 0)), float(int(zu_f)))
        # Ersatz = Zugänge bis zur Höhe der Abgänge des laufenden Jahres, Rest planmäßig (Stellenplan, Ausbildung)
        pool = ap_i + au_i
        ze_i = min(zu_i - zu_azubi_i, pool)
        pool += ap_f + au_f - ze_i
        ze_f = min(zu_f - zu_azubi_f, pool)
        # Zugänge Januar–Juni je Person zuordnen (Ersatz zuerst nach Eintrittsdatum)
        rest_e = ze_i
        for x in sorted((x for x in leute if t0 < x["eintritt"] <= t1), key=lambda x: x["eintritt"]):
            if x["vertrag"] != "Ausbildung" and rest_e >= x["fte"] - 1e-9:
                z(x)[4] += x["fte"]
                rest_e -= x["fte"]
            else:
                z(x)[3] += x["fte"]
        ze_i = ze_i - rest_e
        zp_i = zu_i - ze_i
        # Mehrarbeit als FTE-Äquivalent: Mehrarbeitsstunden 2027 (Ist + Forecast) / Sollstunden je FTE
        soll = sum(H["ist"]["soll"][ki][m] for m in JAHR_2027)
        mfte = sum(H["ist"]["fte"][ki][m] for m in JAHR_2027) / 12
        mehr = sum(H["ist"]["mehrarbeit"][ki][m] for m in JAHR_2027) / (soll / mfte) if mfte else 0.0
        mehr_ist = sum(H["ist"]["mehrarbeit"][ki][m] for m in H1_2027) / (soll / mfte) if mfte else 0.0
        w = {"bestand_0101": b0, "abgang_plan_ist": -ap_i, "abgang_plan_fc": -ap_f, "abgang_unplan_ist": -au_i,
             "abgang_unplan_fc": -au_f, "zugang_plan_ist": zp_i, "zugang_plan_fc": zu_f - ze_f,
             "zugang_ersatz_ist": ze_i, "zugang_ersatz_fc": ze_f, "bestand_3006": b1, "bestand_3112": b2,
             "mehrarbeit_fte": mehr, "mehrarbeit_fte_ist": mehr_ist}
        plan.append({a: round(v, 2) for a, v in w.items()})
        koepfe = sum(1 for x in leute if aktiv(x, t1))
        if koepfe <= PERSONEN_BIS_KOEPFE:
            pz = []
            for x in leute:
                if x["id"] in zeilen and (zeilen[x["id"]][0] or any(zeilen[x["id"]][1:5])):
                    v = zeilen[x["id"]]
                    pz.append({"id": x["id"], "gruppe": x["typ"], "beruf": x["beruf"], "fte_0101": round(v[0], 2),
                               "abgang_plan": round(v[1], 2), "abgang_unplan": round(v[2], 2),
                               "zugang_plan": round(v[3], 2), "zugang_ersatz": round(v[4], 2),
                               "erwartung": v[5], "hinweis": v[6]})
            personen.append(pz)
        else:
            personen.append(None)
    return plan, personen


# =====================================================================================================
# Bedarfsplanung 2028: Bruttobedarf aus Arbeitsvolumen, Fremdeinsatz-, Mehrarbeits- und Fehlzeitenprämissen
# =====================================================================================================
def _bedarfsplanung(M, bestandsplan):
    K, H = M["stamm"]["kostenstellen"], M["personal"]["monate"]
    h_fte = sum(_G["arbeitstage"](m) for m in range(48, 60)) * STUNDEN_TAG        # Sollstunden je FTE 2028
    out = []
    for ki, k in enumerate(K):
        s = lambda sz, f: sum(H[sz][f][ki][m] for m in JAHR_2027)
        volumen = (s("ist", "ist") + s("ist", "fremd")) * MENGE_2028[k["db_gruppe"]]
        q_fremd = s("plan", "fremd") / max(s("plan", "ist") + s("plan", "fremd"), 1e-9)
        q_mehr = s("plan", "mehrarbeit") / s("plan", "soll")
        q_fehl = (s("plan", "urlaub") + s("plan", "krank") + s("plan", "sonstige")) / s("plan", "soll")
        brutto = volumen * (1 - q_fremd) / (h_fte * (1 - q_fehl + q_mehr))
        leistung = brutto * (1 - q_fehl)                          # FTE für Leistung in der Regelarbeitszeit
        direkt = leistung * s("ist", "produktiv") / max(s("ist", "ist"), 1e-9)
        bestand = bestandsplan[ki]["bestand_3112"]
        netto = brutto - bestand
        neu = round(netto * 2) / 2                                 # Neubedarf: auf halbe Stellen gerundet
        if k["db_gruppe"] in ("VW", "ZENT", "VT") and abs(netto) < 0.5:
            neu = 0.0
        w = {"plan_bestand": bestand, "bedarf_direkt": direkt, "bedarf_indirekt": leistung - direkt,
             "bedarf_fehlzeiten": brutto - leistung, "bruttobedarf": brutto, "nettobedarf": netto, "neubedarf": neu,
             "plan_neubestand": bestand + neu, "q_fremd": q_fremd, "q_mehrarbeit": q_mehr, "q_fehlzeiten": q_fehl,
             "menge": MENGE_2028[k["db_gruppe"]], "volumen": volumen,
             "q_fremd_ist": s("ist", "fremd") / max(s("ist", "ist") + s("ist", "fremd"), 1e-9)}
        out.append({a: round(v, 4 if a.startswith("q_") or a == "menge" else 2) for a, v in w.items()})
    return out, round(h_fte, 1)


# =====================================================================================================
# Personalgewinnung: Stellen und Bewerbungen (Einzelsätze) zu den Eintritten des Basismodells
# =====================================================================================================
def _personalgewinnung(M, bestandsplan):
    K, MA = M["stamm"]["kostenstellen"], M["personal"]["mitarbeitende"]
    tag, datum = _G["tag"], _G["datum"]
    stichtag = M["zeit"]["stichtag_tag"]
    r = rng("personalgewinnung")
    ab = tag(_G["dt"].date(2025, 10, 1))
    gi = {g: i for i, g in enumerate(GRUPPEN)}
    qi = {q: i for i, q in enumerate(QUALIFIKATIONEN)}
    kw = [k[2] for k in KANAELE]
    stellen, bew = [], []

    def kanal(gruppe, gewinner):
        g = []
        for (name, intern, anteil, erfolg, _, _) in KANAELE:
            f = anteil * (erfolg if gewinner else 1.0)
            if gruppe == 1 and name in ("Schwarzes Brett", "Bundesagentur für Arbeit"):
                f *= 0.4
            if gruppe == 1 and name in ("Jobbörsen/-portale", "Eigene Homepage"):
                f *= 1.5
            if gruppe == 2 and name in ("Social Media", "Zeitschriften/Zeitungen"):
                f *= 1.6
            g.append(f)
        return r.choices(range(len(KANAELE)), g)[0]

    def stelle(kst, gruppe, quali, beruf, start, ma=None, austritt=None, grund=None):
        jahr = datum(start).year
        tempo = 1.15 if jahr >= 2027 else 1.0                    # 2027 dauern die Verfahren länger
        lang = gruppe == 1
        d = [r.randint(2, 9), r.randint(5, 13), r.randint(9, 26), r.randint(4, 13),
             r.randint(30, 95) if lang else r.randint(12, 45)]
        d = [max(1, int(round(x * tempo))) for x in d]
        eingang = start - sum(d)
        aus = eingang - r.randint(5, 24)
        nr = len(stellen)
        vertrag = start - d[4]
        stellen.append({"nr": f"S{2001 + nr}", "kst": kst, "gruppe": gruppe, "qualifikation": quali, "beruf": beruf,
                        "ausschreibung": aus, "vertrag": vertrag, "start": start, "mitarbeiter": ma})
        # Gewinner: alle Phasen bis zum Start; Probezeit bis Fristende oder Austritt
        if austritt is not None and austritt - start < PROBEZEIT_TAGE:
            d5, erg = austritt - start, ("R" if grund == "Kündigung Arbeitnehmer" else "A")
        else:
            d5, erg = PROBEZEIT_TAGE, "E"
        bew.append([nr, kanal(gruppe, True), eingang, d + [d5], 5, erg])
        # weitere Bewerbungen: Absage oder Rückzug in einer früheren Phase
        n = int(round(r.uniform(8, 17) * (1.25 if gruppe == 2 else 0.9 if gruppe == 1 else 1.0) *
                      (0.9 if jahr >= 2027 else 1.0)))
        gespraeche = r.choice((1, 2, 2, 3, 3, 4))
        ablehnung = 1 if r.random() < 0.25 else 0               # Vertragsangebot abgelehnt
        nichtantritt = 1 if r.random() < 0.10 else 0            # Vertrag unterschrieben, Stelle nicht angetreten
        fenster = max(3, d[0] + d[1] + d[2] + (aus and eingang - aus))
        for i in range(n):
            e = aus + r.randint(0, fenster)
            x = [max(1, int(round(v * r.uniform(0.6, 1.5)))) for v in d[:5]]
            if i < nichtantritt:
                bew.append([nr, kanal(gruppe, True), e, x, 4, "R"])
            elif i < nichtantritt + ablehnung:
                bew.append([nr, kanal(gruppe, True), e, x[:4], 3, "R"])
            elif i < nichtantritt + ablehnung + gespraeche:
                bew.append([nr, kanal(gruppe, False), e, x[:3], 2, "A" if r.random() < 0.8 else "R"])
            elif r.random() < 0.045:
                bew.append([nr, kanal(gruppe, False), e, x[:1], 0, "R" if r.random() < 0.6 else "A"])
            else:
                bew.append([nr, kanal(gruppe, False), e, x[:2], 1, "A" if r.random() < 0.92 else "R"])

    for x in sorted((x for x in MA if x["eintritt"] >= ab), key=lambda x: (x["eintritt"], x["id"])):
        stelle(x["kst"], gi[x["typ"]], qi[x["qualifikation"]], x["beruf"], x["eintritt"], x["id"], x["austritt"],
               x["austrittsgrund"])
    # Stellen für die erwarteten Zugänge Juli–Dezember 2027 (Bestandsplanung): Merkmale wie im Bestand der Kostenstelle
    t1 = tag(_G["monatsende"](41))
    for ki, k in enumerate(K):
        bp = bestandsplan[ki]
        n = int(round(bp["zugang_plan_fc"] + bp["zugang_ersatz_fc"]))
        azubi = min(n, AZUBI_PLAN.get(k["id"], 0))
        vorbild = [x for x in MA if x["kst"] == ki and aktiv(x, t1) and x["typ"] != "Auszubildende"]
        for i in range(n):
            if i < azubi:
                v = r.choice(vorbild)
                stelle(ki, 2, 0, "Auszubildende/-r " + v["beruf"], tag(_G["dt"].date(2027, 9, 1)))
            else:
                v = r.choice(vorbild)
                m = r.choices(range(42, 48), (3, 3, 3, 2, 2, 1))[0]
                stelle(ki, gi[v["typ"]], qi[v["qualifikation"]], v["beruf"], r.choice(_G["arbeitstage_liste"](m)))
    # Stand 30.06.2027: laufende Verfahren abschneiden, spätere Ausschreibungen und Eingänge entfallen
    zeilen = []
    for nr, kn, eingang, d, endphase, erg in bew:
        if eingang > stichtag or stellen[nr]["ausschreibung"] > stichtag:
            continue
        t, phase, status, tage = eingang, endphase, erg, list(d)
        for p, dp in enumerate(d):
            if t + dp > stichtag:
                phase, status, tage = p, "O", d[:p] + [stichtag - t]
                break
            t += dp
        kosten = sum(KOSTEN_PHASE[:phase + 1]) + KANAELE[kn][4] + (KANAELE[kn][5] if phase >= 4 and status != "R" else 0)
        zeilen.append({"stelle": nr, "kanal": kn, "eingang": eingang, "tage": tage + [None] * (6 - len(tage)),
                       "phase": phase, "status": status, "kosten": kosten})
    zeilen.sort(key=lambda z: (z["eingang"], z["stelle"]))
    st = []
    for s in stellen:
        if s["ausschreibung"] > stichtag:
            continue
        s = dict(s)
        s["status"] = "besetzt" if s["vertrag"] <= stichtag else "offen"
        if s["status"] == "offen":
            s["vertrag"] = s["start"] = None
        elif s["start"] > stichtag:
            s["status"] = "Vertrag geschlossen"
        st.append(s)
    nummer = {s["nr"]: i for i, s in enumerate(st)}
    for z in zeilen:
        z["stelle"] = nummer[stellen[z["stelle"]]["nr"]]
    return st, zeilen


# =====================================================================================================
# Ausleihen zwischen Kostenstellen (Einzelsätze, Januar 2026 – Juni 2027)
# =====================================================================================================
def _ausleihen(M):
    K, MA = M["stamm"]["kostenstellen"], M["personal"]["mitarbeitende"]
    r = rng("ausleihen")
    nr = {k["id"]: i for i, k in enumerate(K)}
    ab = [(nr[a], w) for a, w in AUSLEIHE_AB.items()]
    out = []
    for m in range(24, IST):
        jahr = _G["jm"](m)[0]
        tage = _G["arbeitstage_liste"](m)
        e = _G["tag"](_G["monatsende"](m))
        for _ in range(max(0, int(round(r.gauss(AUSLEIHE_FAELLE[jahr], 4))))):
            von = r.choices([a for a, _ in ab], [w for _, w in ab])[0]
            ziele = [(nr[z], w * (1.6 if jahr >= 2027 and z in ("3200", "3500") else 1.0))
                     for z, w in AUSLEIHE_ZU.items() if nr[z] != von and
                     (K[nr[z]]["werk"] == K[von]["werk"] or r.random() < 0.25)]
            nach = r.choices([a for a, _ in ziele], [w for _, w in ziele])[0]
            leute = [x for x in MA if x["kst"] == von and aktiv(x, e) and x["typ"] == "gewerblich"]
            if not leute:
                continue
            x = r.choice(leute)
            beginn = r.choice(tage)
            dauer = r.choice((2, 3, 3, 5, 5, 5, 8, 10, 10, 15, 20))          # Arbeitstage
            ende = beginn + int(round(dauer * 7 / 5)) - 1
            if ende > e:                                                       # Ausleihe endet am Monatsende
                dauer = max(1, sum(1 for t in tage if beginn <= t))
                ende = e
            out.append({"mitarbeiter": x["id"], "von": von, "nach": nach, "beginn": beginn, "ende": ende,
                        "arbeitstage": dauer, "stunden": round(dauer * STUNDEN_TAG * x["fte"], 1), "monat": m})
    return out


# =====================================================================================================
# Schichtbesetzung der Fertigungskostenstellen (Früh, Spät, Nacht) je Monat
# =====================================================================================================
def _schichten(M):
    """Schichtbedarf (Soll) = Plan-Anwesenheitsstunden + Plan-Fremdstunden, Besetzung (Ist/Forecast) =
    Ist-Anwesenheitsstunden + Fremdstunden der Kostenstelle; Aufteilung auf die Schichten nach den Köpfen je
    Schicht. Unter-/Überschreitungen: Schichten (Arbeitstag × Schicht), deren Besetzung um mehr als die Toleranz
    vom Tagesbedarf abweicht (nur Ist-Monate)."""
    K, MA, H = M["stamm"]["kostenstellen"], M["personal"]["mitarbeitende"], M["personal"]["monate"]
    r = rng("schichten")
    out = []
    for ki, k in enumerate(K):
        if k["db_gruppe"] != "FERT":
            continue
        for m in range(24, N):
            e = _G["tag"](_G["monatsende"](min(m, IST - 1)))
            koepfe = [sum(1 for x in MA if x["kst"] == ki and aktiv(x, e) and x["schicht"] == s) for s in SCHICHTEN]
            anteil = [v / sum(koepfe) for v in koepfe]
            soll_m = H["plan"]["ist"][ki][m] + H["plan"]["fremd"][ki][m]
            ist_m = H["ist"]["ist"][ki][m] + H["ist"]["fremd"][ki][m]
            # Ist-Verteilung: Mehrstunden fallen vor allem in Spät- und Nachtschicht an
            mehr = ist_m - soll_m
            gew = [0.20, 0.38, 0.42] if mehr > 0 else anteil
            schwank = [r.uniform(-0.012, 0.012) for _ in SCHICHTEN]
            ist_s = [soll_m * anteil[s] * (1 + schwank[s] - sum(schwank) / 3) + mehr * gew[s] for s in range(3)]
            ist_s = [v * ist_m / sum(ist_s) for v in ist_s]
            tage = _G["arbeitstage"](m)
            for s in range(3):
                soll = soll_m * anteil[s]
                unter = ueber = 0
                if m < IST:
                    roh = [max(0.5, r.gauss(1.0, 0.085)) for _ in range(tage)]
                    f = tage / sum(roh)
                    for v in roh:
                        d = ist_s[s] / tage * v * f / (soll / tage) - 1
                        unter += d < -SCHICHT_TOLERANZ
                        ueber += d > SCHICHT_TOLERANZ
                out.append({"kst": ki, "monat": m, "schicht": s, "soll": round(soll, 1), "ist": round(ist_s[s], 1),
                            "schichten": tage, "unter": unter if m < IST else None, "ueber": ueber if m < IST else None})
    return out


# =====================================================================================================
# Gesamt
# =====================================================================================================
_CACHE = {}


def personal_a(M):
    """Ergänzende Personaldaten (deterministisch, Aufbau siehe README_personal_a.md)."""
    if "X" in _CACHE:
        return _CACHE["X"]
    bestand, stellenplan = _bestand_stellenplan(M)
    bplan, personen = _bestandsplanung(M)
    bedarf, h_fte = _bedarfsplanung(M, bplan)
    stellen, bewerbungen = _personalgewinnung(M, bplan)
    X = {"bereiche": BEREICHE, "gruppen": GRUPPEN, "qualifikationen": QUALIFIKATIONEN, "schichtnamen": SCHICHTEN,
         "organisation": organisation(M), "bestand": bestand, "stellenplan": stellenplan,
         "bestandsplanung": bplan, "bestandsplanung_personen": personen, "bedarfsplanung": bedarf,
         "sollstunden_fte_2028": h_fte, "phasen": PHASEN,
         "kanaele": [{"name": k[0], "intern": k[1]} for k in KANAELE], "stellen": stellen,
         "bewerbungen": bewerbungen, "ausleihen": _ausleihen(M), "schichten": _schichten(M)}
    _CACHE["X"] = X
    return X


def monatswerte(M, felder, monate, nk=1):
    """Monatswerte des Basismodells je Kostenstelle für die Seiten: {sz: {feld: [kst][i]}} für sz 'ist'
    (ab Juli 2027 Forecast) und 'plan'; i läuft über `monate`."""
    H = M["personal"]["monate"]
    return {sz: {f: [[round(H[sz][f][ki][m], nk) for m in monate] for ki in range(len(H[sz][f]))] for f in felder}
            for sz in ("ist", "plan")}


def kennzahlen_personal(M, X, sz="ist", monate=H1_2027, ks=None):
    """Personalkennzahlen eines Zeitraums für eine Auswahl von Kostenstellen (ks = Indizes, Standard alle).
    sz: 'ist' | 'plan' | 'vj' (Ist der Monate − 12). Formeln wie im Basismodell (README.md Abschnitt 7)."""
    K, H = M["stamm"]["kostenstellen"], M["personal"]["monate"]
    monate = [m - 12 for m in monate] if sz == "vj" else list(monate)
    sza = "plan" if sz == "plan" else "ist"
    ks = list(range(len(K))) if ks is None else list(ks)
    fert = [ki for ki in ks if K[ki]["db_gruppe"] == "FERT"]
    hs = lambda f, kk=ks, s=sza: sum(H[s][f][ki][m] for ki in kk for m in monate)
    ende = monate[-1]
    q = lambda a, b: a / b if b else None
    k = {"fte": sum(H[sza]["fte"][ki][ende] for ki in ks), "koepfe": sum(H[sza]["kopf"][ki][ende] for ki in ks),
         "stellenplan_fte": sum(H["plan"]["fte"][ki][ende] for ki in ks),
         "krankenquote": q(hs("krank"), hs("soll")), "mehrarbeitsquote": q(hs("mehrarbeit"), hs("soll")),
         "abwesenheitsquote": q(hs("krank") + hs("urlaub") + hs("sonstige"), hs("soll")),
         "fremdeinsatzquote": q(hs("fremd"), hs("fremd") + hs("ist")),
         "chargeable_ratio": q(hs("produktiv", fert) + hs("indirekt", fert), hs("ist", fert)),
         "produktivitaet": q(hs("produktiv", fert), hs("soll", fert)),
         "personalkosten": hs("personalkosten"), "leiharbeitskosten": hs("kosten_leiharbeit"),
         "sollstunden": hs("soll"), "iststunden": hs("ist"), "fremdstunden": hs("fremd")}
    k["besetzungsquote"] = q(k["fte"], k["stellenplan_fte"])
    if sz != "plan" and ende < IST:
        a0, a1 = _G["tag"](_G["monatserster"](monate[0])), _G["tag"](_G["monatsende"](ende))
        mit = [x for x in M["personal"]["mitarbeitende"] if x["kst"] in ks]
        aus = [x for x in mit if x["austritt"] is not None and a0 <= x["austritt"] <= a1]
        koepfe = sum(1 for x in mit if x["eintritt"] <= a1 and (x["austritt"] is None or x["austritt"] > a0))
        k["austritte"], k["eintritte"] = len(aus), sum(1 for x in mit if a0 <= x["eintritt"] <= a1)
        k["koepfe_zeitraum"] = koepfe
        k["austrittsquote"] = q(len(aus), koepfe)
        k["kuendigungen_an"] = sum(1 for x in aus if x["austrittsgrund"] == "Kündigung Arbeitnehmer")
        k["fluktuationsquote"] = q(k["kuendigungen_an"], koepfe)
        aktive = [x for x in mit if aktiv(x, a1)]
        k["teilzeitquote"] = q(sum(1 for x in aktive if x["fte"] < 1), len(aktive))
    return k


def seiten_basis(M, stem):
    """Gemeinsamer Kopf der Seitendaten: Rahmen, Kostenstellen (id, name, Bereichsindex, Fertigung) und Bereiche."""
    K = M["stamm"]["kostenstellen"]
    return {"rahmen": rahmen_daten(stem),
            "kst": [{"id": k["id"], "name": k["name"], "b": BEREICHE.index(k["bereich"]),
                     "fert": k["db_gruppe"] == "FERT"} for k in K],
            "bereiche": BEREICHE}


# =====================================================================================================
# Ergänzung 1.1 (für Abb. 3.170 und 3.172): Urlaubskonten und Zeiterfassung – nur additiv
# =====================================================================================================
URLAUB_TAGE = 30                 # Jahresanspruch in Vollzeittagen (× FTE)
URLAUB_BEANTRAGT = 0.40          # Anteil des erwarteten Urlaubs Juli–Dezember, der am 30.06. beantragt ist
_CACHE_U = {}


def urlaub_a(M):
    """Urlaubskonten 2027 der am 30.06.2027 Beschäftigten in Vollzeittagen (Tage = Stunden / 7,6):
    [{id, kst, gruppe, beruf, fte, rest (aus 2026), anspruch (2027, anteilig bei Eintritt 2027), genommen (Jan–Jun),
    beantragt (Jul–Dez)}]. Genommen je Kostenstelle = Urlaubsstunden Januar–Juni des Basismodells / 7,6 (gerundet),
    beantragt = 40 % des erwarteten Urlaubs Juli–Dezember (Forecast des Basismodells). Verplant = genommen + beantragt."""
    if "U" in _CACHE_U:
        return _CACHE_U["U"]
    K, MA, H = M["stamm"]["kostenstellen"], M["personal"]["mitarbeitende"], M["personal"]["monate"]
    r = rng("urlaub")
    t1, t0 = M["zeit"]["stichtag_tag"], _G["tag"](_G["dt"].date(2027, 1, 1))
    out = []
    for ki in range(len(K)):
        leute = [x for x in MA if x["kst"] == ki and aktiv(x, t1)]
        if not leute:
            continue
        z = []
        for x in leute:
            anteil = 1.0 if x["eintritt"] < t0 else (12 - _G["monat_von_tag"](x["eintritt"]) % 12) / 12
            anspruch = int(round(URLAUB_TAGE * x["fte"] * anteil))
            rest = 0 if x["eintritt"] >= t0 else max(0, min(10, int(round(r.gauss(2.5, 2.5) * x["fte"]))))
            z.append({"id": x["id"], "kst": ki, "gruppe": x["typ"], "beruf": x["beruf"], "fte": x["fte"], "rest": rest,
                      "anspruch": anspruch, "genommen": 0, "beantragt": 0})
        ziel_g = int(round(sum(H["ist"]["urlaub"][ki][m] for m in H1_2027) / STUNDEN_TAG))
        gew = [(p["rest"] + p["anspruch"]) * r.uniform(0.6, 1.4) for p in z]
        for p, g in zip(z, _ganz(gew, ziel_g)):
            p["genommen"] = min(g, p["rest"] + p["anspruch"])
        ziel_b = int(round(sum(H["ist"]["urlaub"][ki][m] for m in range(42, 48)) / STUNDEN_TAG * URLAUB_BEANTRAGT))
        frei = [p["rest"] + p["anspruch"] - p["genommen"] for p in z]
        for p, b, f in zip(z, _ganz([f * r.uniform(0.3, 1.7) for f in frei], ziel_b), frei):
            p["beantragt"] = max(0, min(b, f))
        out += z
    _CACHE_U["U"] = out
    return out


_CACHE_Z = {}


def zeiten_a(M):
    """Zeiterfassung je Kostenstelle × Monat (Januar 2026 – Dezember 2027, Ist/Forecast des Basismodells), Stunden:
    {erfasst, weiterbildung, nebenzeiten}[kst][m − 24]. erfasst = Anwesenheit × Erfassungsquote der Kostenstelle
    (mindestens produktive + indirekt abrechenbare Stunden), weiterbildung = Anwesenheit × Weiterbildungsquote,
    nebenzeiten = erfasst − produktiv − indirekt − weiterbildung (Besprechung, Warte- und Störzeiten)."""
    if "Z" in _CACHE_Z:
        return _CACHE_Z["Z"]
    K, H = M["stamm"]["kostenstellen"], M["personal"]["monate"]["ist"]
    r = rng("zeiten")
    out = {"erfasst": [], "weiterbildung": [], "nebenzeiten": []}
    for ki, k in enumerate(K):
        q_erf = r.uniform(0.93, 0.97) if k["db_gruppe"] in ("FERT", "PROJ") else r.uniform(0.86, 0.94)
        q_wb = r.uniform(0.021, 0.027) if k["db_gruppe"] == "FERT" else r.uniform(0.018, 0.035)
        e, w, n = [], [], []
        for m in range(24, N):
            ist, pi = H["ist"][ki][m], H["produktiv"][ki][m] + H["indirekt"][ki][m]
            wb = ist * q_wb * r.uniform(0.7, 1.3)
            erf = max(pi + wb, ist * q_erf * r.uniform(0.99, 1.01))
            e.append(round(erf, 1)); w.append(round(wb, 1)); n.append(round(erf - pi - wb, 1))
        out["erfasst"].append(e); out["weiterbildung"].append(w); out["nebenzeiten"].append(n)
    _CACHE_Z["Z"] = out
    return out


def gewinnung_daten(M, X):
    """Kompakter Auszug der Personalgewinnung für die Seiten (Tage seit 01.01.2024):
    stellen [kst, gruppe, qualifikation, ausschreibung, vertrag|None, start|None, status 0 offen/1 Vertrag/2 besetzt],
    bewerbungen [stelle, kanal, eingang, d0 … d5 (Tage je Phase, None = nicht erreicht), endphase, status, kosten €];
    status: E erfolgreich (Probezeit bestanden), A Absage, R Rückzug/Abbruch durch Bewerber, O offen zum Stichtag."""
    sc = {"offen": 0, "Vertrag geschlossen": 1, "besetzt": 2}
    st = [[s["kst"], s["gruppe"], s["qualifikation"], s["ausschreibung"], s["vertrag"], s["start"], sc[s["status"]]]
          for s in X["stellen"]]
    bw = [[b["stelle"], b["kanal"], b["eingang"], *b["tage"], b["phase"], b["status"], b["kosten"]] for b in X["bewerbungen"]]
    return {"phasen": X["phasen"], "kanaele": X["kanaele"], "qualifikationen": X["qualifikationen"],
            "gruppen": X["gruppen"], "stellen": st, "bewerbungen": bw, "stichtag": M["zeit"]["stichtag_tag"],
            "perioden": {"ist": [_G["tag"](_G["monatserster"](36)), _G["tag"](_G["monatsende"](41))],
                         "vj": [_G["tag"](_G["monatserster"](24)), _G["tag"](_G["monatsende"](29))]}}


def rahmen_daten(stem):
    """Rahmendaten wie im Basismodell, mit gekürzten Navigationstiteln für die 200 px breite Spalte."""
    rd = _G["rahmen_daten"](stem)
    kurz = {"Betriebszugehörigkeitsstrukturanalyse": "Betriebszugehörigkeit", "Berufs- und Tätigkeitsanalyse": "Berufe und Tätigkeiten"}
    for s in rd["seiten"]:
        s["titel"] = kurz.get(s["titel"], s["titel"])
    return rd


# =====================================================================================================
# Gemeinsame JS-Bausteine der Personalseiten einsetzen
# =====================================================================================================
ANF, END = "/* PERSONAL-ANFANG */", "/* PERSONAL-ENDE */"


def bausteine_einsetzen(nur_pruefen=False):
    quelle = open(os.path.join(HIER, "personal_bausteine.js"), encoding="utf-8").read().strip()
    seiten = json.load(open(os.path.join(HIER, "seiten.json"), encoding="utf-8"))["seiten"]
    n = 0
    for s in seiten:
        ordner = os.path.join(HIER, "..", s["stem"])
        if s["bereich"] != "personal" or not os.path.isdir(ordner):
            continue
        for f in sorted(os.listdir(ordner)):
            p = os.path.join(ordner, f)
            if not f.endswith(".js"):
                continue
            t = open(p, encoding="utf-8").read()
            a, e = t.find(ANF), t.find(END)
            if a < 0 or e < a:
                continue
            neu = t[:a] + quelle + t[e + len(END):]
            if neu != t:
                n += 1
                print(("abweichend: " if nur_pruefen else "aktualisiert: ") + s["stem"] + "/" + f)
                if not nur_pruefen:
                    open(p, "w", encoding="utf-8").write(neu)
    print(f"{n} Datei(en) " + ("abweichend" if nur_pruefen else "aktualisiert"))


def _kontrolle():
    M = _G["modell"]()
    X = personal_a(M)
    K = M["stamm"]["kostenstellen"]
    A = M["kennzahlen"]["anker_2027h1"]
    nK = len(K)
    k = {sz: kennzahlen_personal(M, X, sz) for sz in ("ist", "plan", "vj")}
    p = lambda v: "–" if v is None else f"{v * 100:.1f} %"
    print(f"Bereichsmodul Personal {VERSION} – Kontrollen (Januar–Juni 2027)")
    for sz in k:
        x = k[sz]
        print(f"  {sz:4}: FTE {x['fte']:.1f} · Köpfe {x['koepfe']} · Besetzung {p(x['besetzungsquote'])} · "
              f"Krank {p(x['krankenquote'])} · Mehrarbeit {p(x['mehrarbeitsquote'])} · Fremd {p(x['fremdeinsatzquote'])} · "
              f"Chargeable {p(x['chargeable_ratio'])} · Personalkosten {x['personalkosten']:.0f} T€" +
              (f" · Austritte {x['austritte']} ({p(x['austrittsquote'])}) · Fluktuation {p(x['fluktuationsquote'])} · "
               f"Teilzeit {p(x['teilzeitquote'])}" if "austritte" in x else ""))
    ok = lambda name, a, b, tol=0.051: print(f"  {'ok ' if abs(a - b) <= tol else 'FEHLER'} {name}: {a:.3f} | {b:.3f}")
    ok("FTE 30.06. = Anker", k["ist"]["fte"], A["fte"]["ist"])
    ok("Krankenquote = Anker", k["ist"]["krankenquote"], A["krankenquote"]["ist"], 1e-6)
    ok("Fremdeinsatzquote = Anker", k["ist"]["fremdeinsatzquote"], A["fremdeinsatzquote"]["ist"], 1e-6)
    ok("Fluktuationsquote = Anker", k["ist"]["fluktuationsquote"], A["fluktuationsquote"]["ist"], 1e-6)
    H = M["personal"]["monate"]
    for feld in ("fte", "kopf"):
        d = max(abs(sum(X["bestand"][feld][ki][g][m] for g in range(3)) - H["ist"][feld][ki][m])
                for ki in range(nK) for m in range(N))
        ok(f"Bestand {feld} je Gruppe = Basismodell (max. Abweichung)", d, 0.0, 0.01)
        d = max(abs(sum(X["stellenplan"][feld][ki][g][m] for g in range(3)) - H["plan"][feld][ki][m])
                for ki in range(nK) for m in range(N))
        ok(f"Stellenplan {feld} je Gruppe = Plan des Basismodells", d, 0.0, 0.01)
    B = X["bestandsplanung"]
    s = lambda f: sum(b[f] for b in B)
    print(f"  Bestandsplanung 2027 (FTE): 01.01. {s('bestand_0101'):.1f} · Abgang planmäßig "
          f"{s('abgang_plan_ist') + s('abgang_plan_fc'):.1f} (Ist {s('abgang_plan_ist'):.1f}) · unplanmäßig "
          f"{s('abgang_unplan_ist') + s('abgang_unplan_fc'):.1f} (Ist {s('abgang_unplan_ist'):.1f}) · Zugang planmäßig "
          f"{s('zugang_plan_ist') + s('zugang_plan_fc'):.1f} (Ist {s('zugang_plan_ist'):.1f}) · Ersatz "
          f"{s('zugang_ersatz_ist') + s('zugang_ersatz_fc'):.1f} (Ist {s('zugang_ersatz_ist'):.1f}) · 31.12. "
          f"{s('bestand_3112'):.1f} · Mehrarbeit {s('mehrarbeit_fte'):.1f}")
    d = max(abs(b["bestand_0101"] + sum(b[f] for f in b if f.startswith(("abgang", "zugang"))) - b["bestand_3112"])
            for b in B)
    ok("Bestand 01.01. + Bewegungen = Plan-Bestand 31.12. (je Kostenstelle)", d, 0.0, 0.03)
    ok("Bestand 01.01. = FTE Dezember 2026", s("bestand_0101"), sum(H["ist"]["fte"][ki][35] for ki in range(nK)))
    ok("Plan-Bestand 31.12. = Forecast Dezember 2027", s("bestand_3112"), sum(H["ist"]["fte"][ki][47] for ki in range(nK)))
    D = X["bedarfsplanung"]
    s = lambda f: sum(b[f] for b in D)
    print(f"  Bedarfsplanung 2028 (FTE): direkt {s('bedarf_direkt'):.1f} · indirekt {s('bedarf_indirekt'):.1f} · "
          f"Fehlzeiten {s('bedarf_fehlzeiten'):.1f} · brutto {s('bruttobedarf'):.1f} · Plan-Bestand "
          f"{s('plan_bestand'):.1f} · netto {s('nettobedarf'):.1f} · Neubedarf {s('neubedarf'):.1f} · Neubestand "
          f"{s('plan_neubestand'):.1f} · Sollstunden/FTE {X['sollstunden_fte_2028']}")
    for o in X["organisation"]:
        print(f"      {o['name']:11} netto {sum(D[ki]['nettobedarf'] for ki in o['kst']):6.1f} · Neubedarf "
              f"{sum(D[ki]['neubedarf'] for ki in o['kst']):6.1f}")
    tag = _G["tag"]
    for name, a, e in (("Jan–Jun 2026", tag(_G["monatserster"](24)), tag(_G["monatsende"](29))),
                       ("Jan–Jun 2027", tag(_G["monatserster"](36)), tag(_G["monatsende"](41)))):
        bw = [b for b in X["bewerbungen"] if a <= b["eingang"] <= e]
        ein = [x for x in M["personal"]["mitarbeitende"] if a <= x["eintritt"] <= e]
        fu = [sum(1 for b in bw if b["phase"] >= ph) for ph in range(6)]
        ko = sum(b["kosten"] for b in bw)
        vertrag = [b for b in bw if b["phase"] >= 4]
        tth = sum(sum(b["tage"][:4]) for b in vertrag) / max(len(vertrag), 1)
        st = [x for x in X["stellen"] if a <= x["ausschreibung"] <= e]
        print(f"  Personalgewinnung {name}: {len(bw)} Bewerbungen, Phasen erreicht {fu}, intern "
              f"{sum(1 for b in bw if X['kanaele'][b['kanal']]['intern'])}, Kosten {ko / 1000:.1f} T€ "
              f"({ko / len(bw):.0f} €/Bewerbung), Time-to-Hire {tth:.0f} Tage, Stellen {len(st)} (offen "
              f"{sum(1 for x in st if x['status'] == 'offen')}), Eintritte Basismodell {len(ein)}")
    offen = [x for x in X["stellen"] if x["status"] == "offen"]
    print(f"  Stellen gesamt {len(X['stellen'])}, offen am 30.06.2027: {len(offen)}, Vertrag geschlossen: "
          f"{sum(1 for x in X['stellen'] if x['status'] == 'Vertrag geschlossen')}; Bewerbungen gesamt "
          f"{len(X['bewerbungen'])}")
    kp = sum(H["ist"]["personalkosten"][2][m] for m in H1_2027)
    print(f"  Recruiting-Kosten Jan–Jun 2027 gegenüber Personalkosten der Kostenstelle Personal ({kp:.0f} T€)")
    for jahr, ms in ((2026, range(24, 30)), (2027, range(36, 42))):
        al = [a for a in X["ausleihen"] if a["monat"] in ms]
        soll_fte = sum(_G["arbeitstage"](m) for m in ms) * STUNDEN_TAG
        print(f"  Ausleihen Jan–Jun {jahr}: {len(al)} Fälle, {sum(a['stunden'] for a in al):.0f} h = "
              f"{sum(a['stunden'] for a in al) / soll_fte:.1f} FTE")
    sc = [z for z in X["schichten"] if z["monat"] in H1_2027]
    fert = [ki for ki in range(nK) if K[ki]["db_gruppe"] == "FERT"]
    ok("Schichten Ist = Ist- + Fremdstunden Fertigung", sum(z["ist"] for z in sc),
       sum(H["ist"]["ist"][ki][m] + H["ist"]["fremd"][ki][m] for ki in fert for m in H1_2027), 2.0)
    ok("Schichten Soll = Plan-Ist- + Plan-Fremdstunden Fertigung", sum(z["soll"] for z in sc),
       sum(H["plan"]["ist"][ki][m] + H["plan"]["fremd"][ki][m] for ki in fert for m in H1_2027), 2.0)
    print(f"  Schichten Jan–Jun 2027: {sum(z['schichten'] for z in sc)} Schichten, Unterschreitungen "
          f"{sum(z['unter'] for z in sc)}, Überschreitungen {sum(z['ueber'] for z in sc)}, Ist/Soll "
          f"{sum(z['ist'] for z in sc) / sum(z['soll'] for z in sc) * 100 - 100:+.1f} %")
    U = urlaub_a(M)
    su = lambda f: sum(p[f] for p in U)
    ok("Urlaub genommen = Urlaubsstunden Jan–Jun / 7,6", su("genommen"),
       sum(H["ist"]["urlaub"][ki][m] for ki in range(nK) for m in H1_2027) / STUNDEN_TAG, 10)
    print(f"  Urlaubskonten {len(U)}: Rest {su('rest')}, Anspruch {su('anspruch')}, genommen {su('genommen')}, beantragt "
          f"{su('beantragt')}, Verplanungsquote {(su('genommen') + su('beantragt')) / (su('rest') + su('anspruch')) * 100:.1f} %")
    Z = zeiten_a(M)
    ist = sum(H["ist"]["ist"][ki][m] for ki in fert for m in H1_2027)
    print(f"  Zeiterfassung Fertigung Jan–Jun 2027: Erfassung {sum(Z['erfasst'][ki][m - 24] for ki in fert for m in H1_2027) / ist * 100:.1f} %, "
          f"Weiterbildung {sum(Z['weiterbildung'][ki][m - 24] for ki in fert for m in H1_2027) / ist * 100:.1f} %, "
          f"Nebenzeiten ≥ 0: {min(min(r) for r in Z['nebenzeiten']) >= 0}")


if __name__ == "__main__":
    if "--bausteine" in sys.argv:
        bausteine_einsetzen("--pruefen" in sys.argv)
    else:
        _kontrolle()
