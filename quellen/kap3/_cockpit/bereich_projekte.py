#!/usr/bin/env python3
"""Bereichsmodul Projekte (Kap. 3.9, Abb. 3.150–3.158) – leitet aus dem Cockpit-Basismodell die Daten des
Projekt-Controllings ab: Projekterfolgsrechnung je Projekt (Plan, Ist, Rest, Forecast), Earned-Value-Analyse,
Fakturierung, Zahlungen und Projekt-Cashflow, Risiken mit Behandlungsstrategie (brutto/netto), Projekt-
informationen mit Kommentaren und Maßnahmen, Terminplan je Projekt sowie die Montagekapazität (Kostenstelle 5100)
je Niederlassung und Berufsgruppe. Werte des Basismodells werden nie überschrieben, nur ergänzt.

Aufruf in einem daten_*.py:
    G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
    M = G["modell"]()
    PJ = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_projekte.py"))["projekte"](G, M)

Direkt aufgerufen gibt das Modul Kontrollsummen und Abstimmungen mit dem Basismodell aus.
Beschreibung der Felder und Formeln: README_projekte.md.
"""
import math
import os
import random

HIER = os.path.dirname(os.path.abspath(__file__))
NX = 66                      # erweiterte Monatsachse bis Juni 2029 (Projekte über Dezember 2027 hinaus)
ZINS = 0.06                  # kalkulatorischer Zinssatz p. a. auf das im Projekt gebundene Kapital
RISIKO_P = {1: 0.1, 2: 0.3, 3: 0.5, 4: 0.7, 5: 0.9}   # Eintrittswahrscheinlichkeit je Klasse
BERUFE = [("Monteure", "Monteur", 1.0, 0.5), ("Elektriker", "Elektriker", 1.0, 0.5),
          ("Bauleiter", "Bauleiter", 0.35, 4.0)]      # Gruppe, Beruf, Gewicht produktiv, Gewicht indirekt
BAULEITER = {2: "Herr Petersen", 3: "Frau Nowak", 4: "Herr Weiß", 5: "Herr Schuster", 6: "Frau Hofer",
             7: "Herr Gruber", 8: "Frau Steiner"}     # je Niederlassung (Standort-Index)
PROJEKTCONTROLLER = "Frau Albrecht"
STRATEGIEN = ["Vermeidung", "Verminderung", "Risikotransfer", "Diversifikation", "Akzeptanz"]
# Risikokategorie (Index wie M["stamm"]["risikokategorien"]): Risikoart, Ausprägung, Ursache und Wirkung,
# Maßnahme (Steuerungsinstrument), verantwortlich, Strategie bei Maßnahme
RISIKO_TEXTE = [
    ("Leistung", "Qualitätsrisiko", "Fehllieferungen verzögern die Montage", "Wareneingangsprüfung, Zweitlieferant",
     "Einkauf", "Verminderung"),
    ("Leistung", "Produktrisiko", "Neue Antriebe ohne Referenzeinbau", "Pilotmontage, Herstellerschulung",
     "Entwicklung", "Vermeidung"),
    ("Personal", "Koordination", "Vorgewerke verschieben Bauabschnitte", "Schnittstellenplan, Baubesprechung",
     "Bauleitung", "Verminderung"),
    ("Leistung", "Projektmanagement", "Langsamer Informationsfluss", "Zeitpuffer, Fortschrittskontrolle",
     "Projektleitung", "Verminderung"),
    ("Vertrag", "Leistungsabgrenzung", "Unklarer Leistungsumfang", "Vertragsprüfung, Nachträge anmelden",
     "Vertragsmanagement", "Risikotransfer"),
    ("Finanzen", "Zahlungsmoral", "Späte Zahlungen belasten Liquidität", "Bürgschaft, Mahnwesen",
     "Finanzbuchhaltung", "Risikotransfer"),
    ("Leistung", "Importrisiko", "Lieferketten verteuern Importteile", "Alternative Lieferanten",
     "Einkauf", "Diversifikation"),
]
# Terminplan je Projekt: Vorgang, Ebene, Anteil Beginn, Anteil Ende (der Projektdauer)
VORGAENGE = [("Aufmaß und Ausführungsplanung", 0, 0.00, 0.12), ("Fertigung und Beschaffung", 0, 0.08, 0.36),
             ("Vormontage", 0, 0.26, 0.42), ("Montage", 0, 0.36, 0.92), ("Bauabschnitt 1 (EG)", 1, 0.36, 0.60),
             ("Bauabschnitt 2 (OG)", 1, 0.52, 0.78), ("Bauabschnitt 3 (DG)", 1, 0.68, 0.92),
             ("Inbetriebnahme", 0, 0.90, 0.97), ("Abnahme", 0, 0.97, 1.00)]


def _r1(x):
    return None if x is None else round(x, 1)


def _arbeitstage(G, t0, t1):
    """Arbeitstage (Mo–Fr ohne bundeseinheitliche Feiertage) von Tag t0 bis t1 einschließlich."""
    n = 0
    for t in range(int(t0), int(t1) + 1):
        d = G["datum"](t)
        if d.weekday() < 5 and d not in G["feiertage"](d.year):
            n += 1
    return n


def _fakturierung(leistung, wert, ende):
    """Teilschlussrechnungen bei 30/60/90 % Fertigstellung, Schlussrechnung im Monat des Projektendes."""
    fakt, kum, grenzen, bisher = [0.0] * NX, 0.0, [0.3, 0.6, 0.9], 0.0
    for i in range(NX):
        kum += leistung[i]
        fg = kum / wert
        while grenzen and fg >= grenzen[0] - 1e-9:
            fakt[i] += (grenzen[0] - bisher) * wert
            bisher = grenzen.pop(0)
        if i == ende:
            fakt[i] += (1 - bisher) * wert
            bisher = 1.0
    return fakt


def projekte(G, M):
    """Bereichsdaten Projekte (dict). Deterministisch; nutzt nur das übergebene Basismodell."""
    S, P, Z = M["stamm"], M["projekte"], M["zeit"]
    IST = Z["ist_bis"] + 1
    N = len(Z["monate"])
    ST = Z["stichtag_tag"]
    SEED = G["SEED"]
    D = M["finanzen"]["db"]
    tag, monatserster, monat_von_tag = G["tag"], G["monatserster"], G["monat_von_tag"]
    kunden = S["kunden"]
    nl_ids = sorted({p["standort"] for p in P})
    NL = {s: i for i, s in enumerate(nl_ids)}
    nl_namen = [S["standorte"][s]["name"].replace("NL ", "") for s in nl_ids]

    # ---------- Gemeinkostensätze der Business Unit Objektprojekte (Index 5) je Monat
    def satz(sz, zl, basis, m):
        b = D[sz][5][basis][m] or 0.0
        return (D[sz][5][zl][m] or 0.0) / b if b else 0.0
    mgk_ist = [satz("ist" if m < IST else "fc", "mgk", "material", m) for m in range(N)]
    fgk_ist = [satz("ist" if m < IST else "fc", "fgk", "fertigung", m) for m in range(N)]
    mgk_plan = [satz("plan", "mgk", "material", m) for m in range(N)]
    fgk_plan = [satz("plan", "fgk", "fertigung", m) for m in range(N)]
    fcm = range(IST, N)
    mgk_fc = sum(D["fc"][5]["mgk"][m] for m in fcm) / sum(D["fc"][5]["material"][m] for m in fcm)
    fgk_fc = sum(D["fc"][5]["fgk"][m] for m in fcm) / sum(D["fc"][5]["fertigung"][m] for m in fcm)
    pm27 = range(36, N)
    mgk_p27 = sum(D["plan"][5]["mgk"][m] for m in pm27) / sum(D["plan"][5]["material"][m] for m in pm27)
    fgk_p27 = sum(D["plan"][5]["fgk"][m] for m in pm27) / sum(D["plan"][5]["fertigung"][m] for m in pm27)

    ARTEN = ("material", "fremdleistung", "montage")
    out = []
    for pi_, p in enumerate(P):
        r = random.Random(f"{SEED}/projekte/{p['id']}")
        k = kunden[p["kunde"]]
        aw, nt, gw = p["auftragswert"], p["nachtraege"], p["gesamtwert"]
        start, ep, ef = p["start"], p["ende_plan"], p["ende_fc"]
        kurve = G["_s_kurve"]
        # ---------- erweiterte Monatsreihen (Basismodell bis Dezember 2027, danach dieselbe S-Kurve)
        wp, wi = kurve(ep - start + 1), kurve(ef - start + 1)
        L = [p["leistung"][m] if m < N else (gw * wi[m - start] if 0 <= m - start < len(wi) else 0.0) for m in range(NX)]
        LP = [p["leistung_plan"][m] if m < N else (aw * wp[m - start] if 0 <= m - start < len(wp) else 0.0)
              for m in range(NX)]
        sl_fc = sum(p["leistung"][m] for m in fcm)
        sl_all = sum(p["leistung"][m] for m in range(N))
        KI, KP = {}, {}
        for a in ARTEN + ("stunden",):
            q_fc = (sum(p["kosten_ist"][a][m] for m in fcm) / sl_fc) if sl_fc else \
                sum(p["kosten_ist"][a][m] for m in range(N)) / sl_all
            q_pl = sum(p["kosten_plan"][a][m] for m in range(N)) / sum(p["leistung_plan"][m] for m in range(N))
            KI[a] = [p["kosten_ist"][a][m] if m < N else L[m] * q_fc for m in range(NX)]
            KP[a] = [p["kosten_plan"][a][m] if m < N else LP[m] * q_pl for m in range(NX)]
        EK = [sum(KI[a][m] for a in ARTEN) for m in range(NX)]          # Einzelkosten Ist/Forecast
        EKP = [sum(KP[a][m] for a in ARTEN) for m in range(NX)]
        MGK = [KI["material"][m] * (mgk_ist[m] if m < N else mgk_fc) for m in range(NX)]
        FGK = [KI["montage"][m] * (fgk_ist[m] if m < N else fgk_fc) for m in range(NX)]
        MGKP = [KP["material"][m] * (mgk_plan[m] if m < N else mgk_p27) for m in range(NX)]
        FGKP = [KP["montage"][m] * (fgk_plan[m] if m < N else fgk_p27) for m in range(NX)]
        # ---------- Fakturierung: Basismodell bis Dezember 2027, danach nach derselben Regel
        f_ext = _fakturierung(L, gw, ef)
        FA = [p["fakturierung"][m] if m < N else f_ext[m] for m in range(NX)]
        FAP = _fakturierung(LP, aw, ep)
        az = p["anzahlung"][start] if 0 <= start < N else round(0.1 * aw, 1)
        # ---------- Rechnungen und Zahlungen (Ist aus dem Basismodell, Forecast und Plan nach Zahlungsziel)
        verzug_k = k["zahlungsverzug"]
        rech = [z for z in M["vertrieb"]["projektrechnungen"]["zeilen"] if z[0] == pi_]
        ein = [0.0] * (NX + 4)
        ein_plan = [0.0] * (NX + 4)
        if start < NX:
            ein[start] += az
            ein_plan[start] += az
        rechnungen = []
        for (_, art, betrag, rd, fae, zahl) in rech:
            if zahl is None:
                erw = max(fae + 14 + round(verzug_k), ST + 15)
            else:
                erw = zahl
            mz = monat_von_tag(erw)
            ein[mz] += betrag - (az if art == "SR" else 0.0)
            rechnungen.append([art, betrag, rd, fae, zahl])
        for m in range(IST, NX):
            if FA[m] > 0:
                rd = tag(monatserster(m)) + 14
                mz = monat_von_tag(rd + 30 + 14 + round(verzug_k))
                ein[min(mz, NX + 3)] += FA[m] - (az if m == ef else 0.0)
        for m in range(NX):
            if FAP[m] > 0:
                mz = monat_von_tag(tag(monatserster(m)) + 14 + 30)
                ein_plan[min(mz, NX + 3)] += FAP[m] - (az if m == ep else 0.0)
        cf = [ein[m] - (EK[m] if m < NX else 0.0) for m in range(NX + 4)]
        cf_plan = [ein_plan[m] - (EKP[m] if m < NX else 0.0) for m in range(NX + 4)]
        # Kalkulatorische Zinsen auf das gebundene Kapital (negativer kumulierter Cashflow des Vormonats)
        zins, zins_plan, kum, kum_p = [0.0] * (NX + 4), [0.0] * (NX + 4), 0.0, 0.0
        for m in range(NX + 4):
            zins[m] = ZINS / 12 * max(0.0, -kum)
            zins_plan[m] = ZINS / 12 * max(0.0, -kum_p)
            kum += cf[m]
            kum_p += cf_plan[m]
        letzte = max(m for m in range(NX + 4) if abs(ein[m]) > 1e-9 or (m < NX and EK[m] > 1e-9))
        letzte_p = max(m for m in range(NX + 4) if abs(ein_plan[m]) > 1e-9 or (m < NX and EKP[m] > 1e-9))
        zins = [z if m <= letzte else 0.0 for m, z in enumerate(zins)]
        zins_plan = [z if m <= letzte_p else 0.0 for m, z in enumerate(zins_plan)]

        # ---------- Fertigstellung, Earned Value
        sl = lambda arr, a=0, b=IST: sum(arr[a:b])
        l_ist = sl(L)
        fg_ist = min(1.0, l_ist / gw)
        fg_plan = min(1.0, sl(LP) / aw)
        k_auftrag = {a: sum(KP[a]) for a in ARTEN + ("stunden",)}
        k_nachtrag = {a: v * nt / aw for a, v in k_auftrag.items()}
        bac = sum(k_auftrag[a] + k_nachtrag[a] for a in ARTEN)
        ac = sl(EK)
        ev, pv = fg_ist * bac, fg_plan * bac
        laufend = p["start"] <= IST - 1 and p["ende_fc"] >= 36

        # ---------- Risiken: Strategie und Netto-Lage (Index netto aus dem Basismodell)
        risiken = []
        for x in p["risiken"]:
            art, auspr, ursache, massn, verantw, strat = RISIKO_TEXTE[x["kategorie"]]
            a, e, ib, inn = x["ausmass"], x["eintritt"], x["index_brutto"], x["index_netto"]
            if not x["massnahme"]:
                strat, massn = "Akzeptanz", "Beobachten im Risikobericht"
            if strat == "Akzeptanz" or inn == ib:
                an, en = float(a), float(e)
            elif strat == "Vermeidung":
                an, en = float(a), inn / a
                if en < 1:
                    an, en = float(inn), 1.0
            elif strat in ("Risikotransfer", "Diversifikation"):
                an, en = inn / e, float(e)
                if an < 1:
                    an, en = 1.0, float(inn)
            else:                                   # Verminderung: beide Dimensionen im gleichen Verhältnis
                f = math.sqrt(inn / ib)
                an, en = a * f, e * f
                if an < 1:
                    an, en = 1.0, inn
                elif en < 1:
                    an, en = float(inn), 1.0
            pb = RISIKO_P[e]
            pn = max(0.05, (en - 0.5) / 5)
            sn = x["schaden_te"] * an / a
            risiken.append({"kategorie": x["kategorie"], "art": art, "auspraegung": auspr, "ursache": ursache,
                            "massnahme": massn, "verantwortlich": verantw, "strategie": strat,
                            "ausmass": a, "eintritt": e, "index_brutto": ib, "index_netto": inn,
                            "ausmass_netto": round(an, 2), "eintritt_netto": round(en, 2),
                            "schaden_brutto": x["schaden_te"], "schaden_netto": round(sn, 1),
                            "ew_brutto": round(x["schaden_te"] * pb, 1), "ew_netto": round(sn * pn, 1)})
        risiken.sort(key=lambda x: -x["index_netto"])
        offen_anteil = 0.0 if p["status"] == "abgeschlossen" else 1 - fg_ist
        risikovorsorge = sum(x["ew_netto"] for x in risiken) * offen_anteil

        # ---------- Projekterfolgsrechnung: Auftrag (Plan), Nachträge, Plan gesamt, Ist, Rest, Forecast
        def spalten(plan_a, ist, fc):
            nach = plan_a * nt / aw
            return [plan_a, nach, plan_a + nach, ist, fc - ist, fc]
        e = {}
        umsatz_ist = sl(FA)
        e["umsatz"] = spalten(aw, umsatz_ist, gw)
        e["bestandsveraenderung"] = [0.0, 0.0, 0.0, l_ist - umsatz_ist, -(l_ist - umsatz_ist), 0.0]
        e["gesamtleistung"] = spalten(aw, l_ist, gw)
        for a in ARTEN:
            e[a] = spalten(k_auftrag[a], sl(KI[a]), sum(KI[a]))
        e["mgk"] = spalten(sum(MGKP), sl(MGK), sum(MGK))
        e["fgk"] = spalten(sum(FGKP), sl(FGK), sum(FGK))
        e["risikovorsorge"] = [0.0, 0.0, 0.0, 0.0, risikovorsorge, risikovorsorge]
        zp = sum(zins_plan)
        e["zinsen"] = [zp, 0.0, zp, sum(zins[:IST]), sum(zins[IST:]), sum(zins)]
        sub = lambda a, b: [x - y for x, y in zip(a, b)]
        e["rohertrag"] = sub(sub(e["gesamtleistung"], e["material"]), e["fremdleistung"])
        e["db1"] = sub(e["rohertrag"], e["montage"])
        e["db2"] = sub(sub(e["db1"], e["mgk"]), e["fgk"])
        e["ergebnis_risiko"] = sub(e["db2"], e["risikovorsorge"])
        e["ergebnis_zinsen"] = sub(e["ergebnis_risiko"], e["zinsen"])

        # ---------- Stunden der Montage: Plan (Auftrag + Nachträge), Soll der erbrachten Leistung, Ist
        h_plan = k_auftrag["stunden"] + k_nachtrag["stunden"]
        h_ist = sl(KI["stunden"])

        # ---------- Forderungen zum Stichtag
        fakturiert = sum(z[1] for z in rechnungen if z[2] <= ST)
        erhalten = sum(z[1] for z in rechnungen if z[4] is not None)
        offen = [z for z in rechnungen if z[4] is None and z[2] <= ST]
        ueber = [0.0, 0.0, 0.0]
        for z in offen:
            t = ST - z[3]
            if t > 60:
                ueber[2] += z[1]
            elif t > 30:
                ueber[1] += z[1]
            elif t > 0:
                ueber[0] += z[1]

        # ---------- Terminplan (Vorgänge, anteilig auf Plan bzw. Ist/Forecast)
        bp, bi, ept, eft = p["beginn_plan"], p["beginn_ist"], p["ende_plan_tag"], p["ende_fc_tag"]
        termine = []
        for name, ebene, a0, a1 in VORGAENGE:
            pv0, pv1 = bp + a0 * (ept - bp), bp + a1 * (ept - bp)
            iv0, iv1 = bi + a0 * (eft - bi), bi + a1 * (eft - bi)
            if p["status"] == "abgeschlossen":
                pr = 1.0
            else:
                pr = 0.0 if ST <= iv0 else 1.0 if ST >= iv1 else (ST - iv0) / (iv1 - iv0)
            termine.append({"vorgang": name, "ebene": ebene, "plan_von": round(pv0), "plan_bis": round(pv1),
                            "ist_von": round(iv0), "fc_bis": round(iv1), "fertig": round(pr, 3),
                            "arbeitstage_plan": _arbeitstage(G, round(pv0), round(pv1)),
                            "arbeitstage_fc": _arbeitstage(G, round(iv0), round(iv1))})

        # ---------- Projektinformationen, Kommentar und Maßnahmen
        verk = S["verkaeufer"][k["verkaeufer"]]["name"]
        jahr_a = 2024 + start // 12
        info = {"angebot": f"AN-{jahr_a - 1 if start % 12 < 2 else jahr_a}-{410 + pi_ * 37 % 500:04d}",
                "auftrag": f"AU-{jahr_a}-{120 + pi_ * 53 % 800:04d}", "angebotsersteller": verk,
                "bauleiter": BAULEITER[p["standort"]], "projektcontroller": PROJEKTCONTROLLER,
                "vertragstyp": "Einheitspreisvertrag (VOB/B)" if k["kg"] == 4 else "Pauschalvertrag",
                "ort": nl_namen[NL[p["standort"]]], "land": S["laender"][S["standorte"][p["standort"]]["land"]]["name"]}
        p_out = {
            "id": p["id"], "name": p["name"], "gt": p["gebaeudetyp"], "nl": NL[p["standort"]],
            "pl": p["projektleiter"], "kunde": k["name"], "kg": S["kundengruppen"][k["kg"]]["name"],
            "status": p["status"], "laufend_2027": laufend, "aw": aw, "nt": nt, "gw": gw, "az": az,
            "start": start, "ende_plan_m": ep, "ende_fc_m": ef,
            "beginn_plan": bp, "beginn_ist": bi, "ende_plan": ept, "ende_fc": eft, "verzug": eft - ept,
            "fg_ist": fg_ist, "fg_plan": fg_plan,
            "eva": {"bac": bac, "pv": pv, "ev": ev, "ac": ac, "sv": ev - pv, "cv": ev - ac,
                    "spi": ev / pv if pv else None, "cpi": ev / ac if ac else None},
            "erfolg": e, "stunden": {"plan": h_plan, "soll": fg_ist * h_plan, "ist": h_ist},
            "finanzen": {"fakturiert": fakturiert, "erhalten": erhalten, "offen": sum(z[1] for z in offen),
                         "ueberfaellig": ueber, "cf_kum": sum(cf[:IST]), "rechnungen": rechnungen},
            "risiken": risiken, "termine": termine, "info": info,
            "_reihen": {"L": L, "LP": LP, "EK": EK, "EKP": EKP, "FA": FA, "FAP": FAP, "ein": ein, "ein_plan": ein_plan,
                        "cf": cf, "cf_plan": cf_plan, "h": KI["stunden"], "hp": KP["stunden"],
                        "MGK": MGK, "FGK": FGK},
        }
        p_out["kommentar"], p_out["massnahmen"] = _kommentar(p_out, r, nl_namen)
        out.append(p_out)

    res = _ressourcen(G, M, out, nl_ids)
    return {"stamm": {"niederlassungen": nl_namen, "gebaeudetypen": S["gebaeudetypen"],
                      "kundengruppen": sorted({x["kg"] for x in out}),
                      "projektleiter": sorted({x["pl"] for x in out}, key=lambda n: n.split()[-1]),
                      "berufsgruppen": [b[0] for b in BERUFE], "risikokategorien": S["risikokategorien"],
                      "strategien": STRATEGIEN, "risiko_p": RISIKO_P},
            "projekte": out, "ressourcen": res, "zins": ZINS}


def _kommentar(p, r, nl_namen):
    """Kommentar (Ursachen) und Maßnahmen mit Ticket, verantwortlich, Termin und Status aus der Lage des Projekts."""
    from datetime import date
    sätze, mass = [], []
    eva, fin = p["eva"], p["finanzen"]
    cpi, spi, verz = eva["cpi"] or 1, eva["spi"] or 1, p["verzug"]
    kats = [x["kategorie"] for x in p["risiken"]]
    db2_fc = p["erfolg"]["db2"][5]
    tnr = 27000 + int(p["id"][1:]) % 1000 * 10
    dez = lambda v: f"{v:.2f}".replace(".", ",")
    def massnahme(text, wer, monat, status):
        mass.append({"ticket": f"T{tnr + len(mass) + 1}", "text": text, "wer": wer, "termin": monat, "status": status})
    if p["status"] == "abgeschlossen":
        sätze.append("Projekt abgenommen; Schlussrechnung gestellt." if fin["offen"] > 0
                     else "Projekt abgenommen und vollständig bezahlt.")
        if fin["offen"] > 0:
            sätze.append("Schlussrechnung noch offen – Zahlungseingang überwachen.")
            massnahme("Zahlungseingang der Schlussrechnung klären", "Finanzbuchhaltung", "07/2027", "offen")
        if db2_fc < 0:
            sätze.append("Nachkalkulation zeigt einen Verlust nach Gemeinkosten; Ursachen in die Kalkulation übernehmen.")
            massnahme("Nachkalkulation auswerten", PROJEKTCONTROLLER, "08/2027", "in Arbeit")
        return sätze, mass
    if cpi < 0.97:
        ursache = ("Fehllieferungen und fehlender Wareneingangsprüfung" if 0 in kats else
                   "unklarer Leistungsumfang und spät angemeldete Nachträge" if 4 in kats else
                   "Mehraufwand der Montage durch Vorgewerke" if 2 in kats else "Mehrmengen beim Material")
        sätze.append(f"Kosten über Soll (CPI {dez(cpi)}) wegen {ursache}.")
        if 0 in kats:
            massnahme("Regress beim Lieferanten prüfen", "Einkauf", "08/2027", "in Arbeit")
            massnahme("Wareneingangsprüfung nach Prüfplan", p["info"]["bauleiter"], "07/2027", "offen")
        if 4 in kats or not (0 in kats):
            massnahme("Nachträge für Mehrleistungen anmelden", p["pl"], "07/2027", "offen")
    if verz > 14:
        ende = date(2024, 1, 1).toordinal() + p["ende_fc"]
        d = date.fromordinal(ende)
        sätze.append(f"Abnahme voraussichtlich am {d.day:02d}.{d.month:02d}.{d.year}, {verz} Tage nach Plan.")
        massnahme("Zusätzliches Montageteam einsetzen", p["info"]["bauleiter"], "07/2027",
                  "in Arbeit" if verz > 40 else "offen")
    if spi < 0.95 and verz <= 14:
        sätze.append(f"Leistung hinter dem Terminplan (SPI {dez(spi)}), Endtermin noch zu halten.")
    if fin["ueberfaellig"][1] + fin["ueberfaellig"][2] > 0:
        sätze.append("Teilschlussrechnung mehr als 30 Tage überfällig.")
        massnahme("Mahnung und Zahlungsplan mit dem Kunden", "Finanzbuchhaltung", "07/2027", "offen")
    top = p["risiken"][0] if p["risiken"] else None
    if top and top["index_netto"] >= 12 and top["strategie"] != "Akzeptanz":
        massnahme(top["massnahme"], top["verantwortlich"], "09/2027", "offen")
    if not sätze:
        sätze.append("Projekt im Plan; keine Maßnahmen erforderlich." if not mass else "Projekt weitgehend im Plan.")
    if db2_fc < 0 and cpi < 0.97:
        sätze.append("Forecast mit Verlust nach Gemeinkosten.")
    return sätze, mass


def _ressourcen(G, M, PJ, nl_ids):
    """Stunden des Montageservice (Kostenstelle 5100) je Niederlassung × Berufsgruppe × Monat.
    Der Montageservice ist ein Pool, dessen Teams in den Niederlassungen eingesetzt werden. Produktive Stunden je
    Niederlassung = Montagestunden ihrer Projekte (Summe = Kostenstelle). Leerzeit (Wartezeit, Fahrten), indirekte
    Stunden, Mehrarbeit und Abwesenheit der Kostenstelle werden mit niederlassungsspezifischen Gewichten verteilt;
    Sollstunden = Ist-Stunden + Urlaub + Krankheit + Sonstiges − Mehrarbeit. Alle Summen = Kostenstelle 5100."""
    S = M["stamm"]
    ki = [i for i, x in enumerate(S["kostenstellen"]) if x["db_gruppe"] == "PROJ"][0]
    PM = M["personal"]["monate"]
    n_nl, n_b = len(nl_ids), len(BERUFE)
    mit = [x for x in M["personal"]["mitarbeitende"] if x["kst"] == ki and x["austritt"] is None]
    fte_b = [sum(x["fte"] for x in mit if x["beruf"] == b[1]) for b in BERUFE]
    mix = [f / sum(fte_b) for f in fte_b]                    # Berufsmix (FTE) der Kostenstelle zum Stichtag
    felder = ["soll", "urlaub", "krank", "sonstige", "mehrarbeit", "ist", "produktiv", "indirekt", "leerzeit",
              "zuschlag", "fte"]
    # Gewichte je Niederlassung (Reihenfolge wie nl_ids: Hamburg, Köln, Frankfurt, Berlin, München, Wien, Zürich)
    leer_f = [0.70, 0.85, 1.00, 1.30, 0.90, 1.45, 1.60]      # Leerzeit: Anfahrt, Wartezeit auf Vorgewerke
    krank_f = [1.05, 0.92, 1.12, 0.97, 0.88, 1.00, 1.08]     # Krankenstand
    mehr_f = [1.25, 0.90, 1.10, 0.80, 1.15, 0.95, 0.85]      # Mehrarbeit
    w_prod, w_ind, w_leer, w_mehr = (1.0, 1.0, 0.6), (0.5, 0.5, 3.0), (1.0, 1.0, 1.4), (1.0, 1.0, 0.7)
    gt_zuschlag = {0: 0.05, 1: 0.03, 2: 0.015, 3: 0.01, 4: 0.035, 5: 0.015}   # Nacht-/Wochenendmontage je Gebäudetyp

    def teile(wert, gewichte):
        s = sum(gewichte)
        return [wert * g / s if s else 0.0 for g in gewichte]

    out = {}
    for sz, monate in (("ist", range(36, 42)), ("plan", range(36, 42)), ("vj", range(24, 30))):
        q, key = ("plan", "hp") if sz == "plan" else ("ist", "h")
        zelle = {f: [[[0.0] * len(monate) for _ in BERUFE] for _ in range(n_nl)] for f in felder}
        for j, m in enumerate(monate):
            K = {f: PM[q][f][ki][m] for f in ("soll", "urlaub", "krank", "sonstige", "mehrarbeit", "ist", "produktiv",
                                              "indirekt", "fte")}
            prod, zs = [0.0] * n_nl, [0.0] * n_nl
            for p in PJ:
                prod[p["nl"]] += p["_reihen"][key][m]
                zs[p["nl"]] += p["_reihen"][key][m] * gt_zuschlag[p["gt"]]
            zs = [zs[i] / prod[i] if prod[i] else 0.0 for i in range(n_nl)]
            prod = teile(K["produktiv"], prod)                # Rundungsausgleich auf die Kostenstelle
            lf = [f ** 0.5 for f in leer_f] if sz == "plan" else leer_f
            leer = teile(K["ist"] - K["produktiv"] - K["indirekt"], [prod[i] * lf[i] for i in range(n_nl)])
            ind = teile(K["indirekt"], prod)
            mehr = teile(K["mehrarbeit"], [prod[i] * (mehr_f[i] if sz != "plan" else 1.0) for i in range(n_nl)])
            for i in range(n_nl):
                pb = teile(prod[i], [mix[b] * w_prod[b] for b in range(n_b)])
                ib = teile(ind[i], [mix[b] * w_ind[b] for b in range(n_b)])
                lb = teile(leer[i], [mix[b] * w_leer[b] for b in range(n_b)])
                mb = teile(mehr[i], [mix[b] * w_mehr[b] for b in range(n_b)])
                for b in range(n_b):
                    zelle["produktiv"][i][b][j], zelle["indirekt"][i][b][j] = pb[b], ib[b]
                    zelle["leerzeit"][i][b][j], zelle["mehrarbeit"][i][b][j] = lb[b], mb[b]
                    zelle["ist"][i][b][j] = pb[b] + ib[b] + lb[b]
                    zelle["zuschlag"][i][b][j] = mb[b] * 0.6 + pb[b] * zs[i]
            ist_ges = sum(zelle["ist"][i][b][j] for i in range(n_nl) for b in range(n_b))
            kr_g = sum(zelle["ist"][i][b][j] * (krank_f[i] if sz != "plan" else 1.0) for i in range(n_nl) for b in range(n_b))
            for i in range(n_nl):
                for b in range(n_b):
                    a = zelle["ist"][i][b][j]
                    url, son = K["urlaub"] * a / ist_ges, K["sonstige"] * a / ist_ges
                    kra = K["krank"] * a * (krank_f[i] if sz != "plan" else 1.0) / kr_g
                    soll = a + url + kra + son - zelle["mehrarbeit"][i][b][j]
                    zelle["urlaub"][i][b][j], zelle["sonstige"][i][b][j], zelle["krank"][i][b][j] = url, son, kra
                    zelle["soll"][i][b][j] = soll
                    zelle["fte"][i][b][j] = K["fte"] * soll / K["soll"]
        out[sz] = {f: [[[round(v, 1) for v in reihe] for reihe in nl] for nl in zelle[f]] for f in felder}
    return out


def rahmen(G, stem):
    """Rahmendaten der Seite; der Navigationstitel von Abb. 3.152 wird gekürzt (passt sonst nicht in die
    200 px breite Navigationsspalte des Start-Cockpits)."""
    r = G["rahmen_daten"](stem)
    for s in r["seiten"]:
        if s["titel"] == "Projektübersicht mit Kontextmenü":
            s["titel"] = "Übersicht mit Kontextmenü"
    return r


def kurz(p):
    """Kompakter Projektsatz für die Seiten (Kennzahlen zum Stichtag 30.06.2027, Geld in T€)."""
    e, ev, f = p["erfolg"], p["eva"], p["finanzen"]
    r = lambda x, n=1: None if x is None else round(x, n)
    return {"id": p["id"], "name": p["name"], "gt": p["gt"], "nl": p["nl"], "pl": p["pl"], "kunde": p["kunde"],
            "kg": p["kg"], "status": p["status"], "laufend": p["laufend_2027"], "aw": p["aw"], "nt": p["nt"],
            "gw": p["gw"], "az": p["az"], "fg": r(p["fg_ist"], 4), "fgp": r(p["fg_plan"], 4),
            "spi": r(ev["spi"], 3), "cpi": r(ev["cpi"], 3), "verzug": p["verzug"],
            "db1fc": r(e["db1"][5]), "db2fc": r(e["db2"][5]), "db2pl": r(e["db2"][2]), "leistung": r(e["gesamtleistung"][3]),
            "fakt": r(f["fakturiert"]), "erhalten": r(f["erhalten"]), "offen": r(f["offen"]), "cf": r(f["cf_kum"]),
            "ueber": [r(x) for x in f["ueberfaellig"]],
            "pv": r(ev["pv"]), "ev": r(ev["ev"]), "ac": r(ev["ac"]),
            "rb": sum(x["index_brutto"] for x in p["risiken"]), "rn": sum(x["index_netto"] for x in p["risiken"]),
            "bp": p["beginn_plan"], "bi": p["beginn_ist"], "ep": p["ende_plan"], "ef": p["ende_fc"],
            "bauleiter": p["info"]["bauleiter"]}


def de(x, nk=1):
    """Zahl für CSV: deutsches Dezimalkomma."""
    return "" if x is None else (f"{x:.{nk}f}" if isinstance(x, float) else str(x)).replace(".", ",")


def kontrollen(G, M, PJ):
    """Abstimmungen mit dem Basismodell (Abweichungen in T€ bzw. Stunden)."""
    D = M["finanzen"]["db"]
    P = PJ["projekte"]
    k = {}
    for sz, ms in (("ist", range(36, 42)), ("fc", range(42, 48)), ("plan", range(36, 48))):
        L = "LP" if sz == "plan" else "L"
        E = "EKP" if sz == "plan" else "EK"
        k[f"db1_{sz}"] = round(sum(p["_reihen"][L][m] - p["_reihen"][E][m] for p in P for m in ms) -
                               sum(D[sz][5]["db1"][m] for m in ms), 3)
    k["mgk_fgk_ist"] = round(sum(p["_reihen"]["MGK"][m] + p["_reihen"]["FGK"][m] for p in P for m in range(36, 42)) -
                             sum(D["ist"][5]["mgk"][m] + D["ist"][5]["fgk"][m] for m in range(36, 42)), 3)
    k["umsatz_ist"] = round(sum(p["_reihen"]["FA"][m] for p in P for m in range(42)) -
                            sum(D["ist"][5]["umsatz"][m] for m in range(42)), 3)
    ki = [i for i, x in enumerate(M["stamm"]["kostenstellen"]) if x["db_gruppe"] == "PROJ"][0]
    R = PJ["ressourcen"]
    for f in ("soll", "ist", "produktiv", "indirekt", "mehrarbeit"):
        s = sum(v for nl in R["ist"][f] for reihe in nl for v in reihe)
        k[f"stunden_{f}"] = round(s - sum(M["personal"]["monate"]["ist"][f][ki][m] for m in range(36, 42)), 1)
    k["leerzeit_min"] = min(v for nl in R["ist"]["leerzeit"] for reihe in nl for v in reihe)
    k["leerzeit_min_plan"] = min(v for nl in R["plan"]["leerzeit"] for reihe in nl for v in reihe)
    k["leerzeit_min_vj"] = min(v for nl in R["vj"]["leerzeit"] for reihe in nl for v in reihe)
    return k


if __name__ == "__main__":
    import runpy
    G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
    M = G["modell"]()
    PJ = projekte(G, M)
    print("Kontrollen:", kontrollen(G, M, PJ))
    print("\nProjekt                          St  FG     SPI   CPI   Verzug  DB I FC  DB II FC  Erg.Zins  Fakt.  "
          "offen  CF kum  Rb  Rn  Std Soll/Ist")
    for p in PJ["projekte"]:
        e, ev = p["erfolg"], p["eva"]
        print(f"{p['id']} {p['name'][:26]:26s} {p['status'][:3]} {p['fg_ist'] * 100:5.1f} "
              f"{(ev['spi'] or 0):5.2f} {(ev['cpi'] or 0):5.2f} {p['verzug']:6d} {e['db1'][5]:8.0f} {e['db2'][5]:9.0f} "
              f"{e['ergebnis_zinsen'][5]:9.0f} {p['finanzen']['fakturiert'] / p['gw'] * 100:5.1f} "
              f"{p['finanzen']['offen']:6.0f} {p['finanzen']['cf_kum']:7.0f} "
              f"{sum(x['index_brutto'] for x in p['risiken']):3d} {sum(x['index_netto'] for x in p['risiken']):3d} "
              f"{p['stunden']['soll']:6.0f}/{p['stunden']['ist']:6.0f}")
    lauf = [p for p in PJ["projekte"] if p["laufend_2027"]]
    print("\nLaufend 2027:", len(lauf), "Ø Risikoindex brutto/netto",
          round(sum(sum(x["index_brutto"] for x in p["risiken"]) for p in lauf) / len(lauf), 1),
          round(sum(sum(x["index_netto"] for x in p["risiken"]) for p in lauf) / len(lauf), 1))
    for p in PJ["projekte"]:
        if p["id"] in ("P2605", "P2702"):
            print(p["id"], p["kommentar"], p["massnahmen"])
