"""Daten für Abb. 3.89 „Kostenstellenanalyse“ (Kap. 3.9, Cockpit Leitung operativ).

Kostenstellenbericht der Vertriebskostenstellen 4100 Vertriebsinnendienst, 4200 Außendienst und 4300 Marketing aus
dem Cockpit-Basismodell (über bereich_leitung_b.kostenstellen): Primärkosten je Kostenart (Ist, Plan, Vorjahr) für
Juni und Januar–Juni 2027 sowie je Monat; Summe der drei Kostenstellen = Vertriebsgemeinkosten der DB-Rechnung.
Die Vertriebskosten sind im Modell fix (Soll = Plan). Verrechnete Gemeinkosten = Plan-Zuschlagssatz des Jahres
(Plankosten / variable Plan-Herstellkosten des Absatzes) × variable Herstellkosten des Absatzes des Zeitraums;
Über-/Unterdeckung = verrechnete − Istkosten, Deckungsgrad = verrechnete / Istkosten. Maßgrößen: Mitarbeiter (FTE),
Aufträge (Auftragseingänge, Anzahl), Herstellkosten des Absatzes. T€ abgestimmt gerundet (Summen folgen aus den Zeilen).
Ausgabe: kostenstellen.json und kostenstellen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Kostenstellenanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_leitung_b.py"))
K = B["kostenstellen"](M, G)
KST = [k["id"] for k in K["kostenstellen"]]
KA = [k["id"] for k in K["kostenarten"]]                 # GH, SZ, IT, WE, RK, KF, SO (Reihenfolge des Modells)
AUSWAHL = {"alle": KST, **{k: [k] for k in KST}}
REL = [("personal", [("GH", 1), ("SZ", 1)]),
       ("gesamt", [("personal", 1)] + [(a, 1) for a in KA if a not in ("GH", "SZ")]),
       ("deckung", [("verrechnet", 1), ("gesamt", -1)])]
ZR = {"monat": [5], "kum": list(range(6))}
SZ = {"ist": ("hr", "hr", "plan"), "plan": ("plan", "plan", "plan"), "vj": ("vj", "vj", "vj")}   # Kosten, HK, Zuschlagssatz


def tabelle(sel, ms, sk):
    ks, hs, ss = SZ[sk]
    w = {a: sum(K["kosten"][ks][k][a][m] for k in AUSWAHL[sel] for m in ms) for a in KA}
    w["personal"] = w["GH"] + w["SZ"]
    w["gesamt"] = sum(w[a] for a in KA)
    hk = sum(K["hk_absatz"][hs][m] for m in ms)
    satz = sum(K["zuschlagssatz"]["plan" if ss == "plan" else "vj"][k] for k in AUSWAHL[sel])
    w["verrechnet"] = satz * hk
    w["deckung"] = w["verrechnet"] - w["gesamt"]
    r, _ = B["abstimmen"](w, REL, 1, fest=("verrechnet",), abgeleitet=("deckung",))
    fte = [sum(K["fte"][ks][k][m] for k in AUSWAHL[sel]) for m in ms]
    auf = None if sk == "plan" else sum(K["auftraege"][ks][m] for m in ms)
    r["fte"] = round(sum(fte) / len(fte), 1)
    r["auftraege"] = auf
    r["hk"] = round(hk / 1000, 1)
    r["satz"] = round(satz, 6)
    r["vk_hk"] = round(r["gesamt"] / hk, 6)
    r["vk_ma"] = round(r["gesamt"] / (sum(fte) / len(fte)), 2)
    r["vk_auftrag"] = None if not auf else round(r["gesamt"] * 1000 / auf, 1)
    r["deckungsgrad"] = round(r["verrechnet"] / r["gesamt"], 6)
    return r


tab = {sel: {z: {sk: tabelle(sel, ms, sk) for sk in SZ} for z, ms in ZR.items()} for sel in AUSWAHL}
daten = {"rahmen": G["rahmen_daten"](STEM), "kostenstellen": K["kostenstellen"], "kostenarten": K["kostenarten"], "tab": tab,
         "monat": {sk: {k: {a: K["kosten"][ks][k][a] for a in KA} for k in KST} for sk, ks in (("ist", "hr"), ("plan", "plan"), ("vj", "vj"))}}
json.dump(daten, open(os.path.join(HIER, "kostenstellen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

d = lambda v: "" if v is None else str(v).replace(".", ",")
NAME = {a["id"]: a["name"] for a in K["kostenarten"]}
with open(os.path.join(HIER, "kostenstellen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Jahr", "Monat", "Kostenstelle", "Kostenart", "Kosten_TEUR"])
    for sk, sn, j in (("ist", "Ist/Forecast", 2027), ("plan", "Plan", 2027), ("vj", "Ist", 2026)):
        for k in KST:
            for a in KA:
                for i, v in enumerate(daten["monat"][sk][k][a]):
                    art = sn if sk != "ist" else ("Ist" if i <= 5 else "Forecast")
                    w.writerow([art, j, i + 1, k, NAME[a], d(v)])

t = tab["alle"]["kum"]
print("Vertrieb gesamt Januar–Juni 2027, T€ (Ist | Plan | Vorjahr)")
for k in ("personal", "WE", "gesamt", "verrechnet", "deckung"):
    print(f"  {k:12s} {t['ist'][k]:8.1f} {t['plan'][k]:8.1f} {t['vj'][k]:8.1f}")
print("  Deckungsgrad", round(t["ist"]["deckungsgrad"] * 100, 1), "% | Plan", round(t["plan"]["deckungsgrad"] * 100, 1),
      "| VJ", round(t["vj"]["deckungsgrad"] * 100, 1), "| Aufträge", t["ist"]["auftraege"], "| FTE", t["ist"]["fte"])
vt = G["summe"](M, "db", "vtgk", "ist", range(36, 42))
assert abs(t["ist"]["gesamt"] - vt) < 0.2, (t["ist"]["gesamt"], vt)
