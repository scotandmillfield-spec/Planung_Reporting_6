"""Daten für Abb. 3.133 „Fertigungsmitarbeiter“ (Kap. 3.9, Cockpit Produktion).

Je Fertigungskostenstelle (3100–3500) und Monat (Ist Januar 2026 – Juni 2027, Forecast Juli–Dezember 2027, Plan
2026–2027): FTE, Soll-, Urlaubs-, Krankheits-, sonstige Fehl-, Mehrarbeits-, Ist-, produktive, indirekte und
Fremdstunden aus dem Cockpit-Basismodell (Personal), dazu je Monat Vorgabezeit (Ist-Bruttomenge × Plan-Stunden je
Stück des Jahres) und Produktionswert zu Planpreisen, beide nach Fertigungsminuten auf die Kostenstellen verteilt
(Bereichsmodul Produktion). Leistungsgrad = Vorgabezeit / produktive Stunden, Arbeitsproduktivität = Produktionswert /
produktive Stunden. Ausgabe: mitarbeiter.json und mitarbeiter.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Fertigungsmitarbeiter"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
A = S["artikel"]
KS = S["kostenstellen"]
H = M["personal"]["monate"]
Q = M["produktion"]["mengen"]
GK = PA["GRUPPE_KST"]
FERT = PA["FERT_KST"]
FELD = ["fte", "soll", "urlaub", "krank", "sonstige", "mehrarbeit", "ist", "produktiv", "indirekt", "fremd"]
ki = {k["id"]: i for i, k in enumerate(KS)}
minuten = {k: [sum(v for g, v in a["minuten"].items() if GK[g] == k) for a in A] for k in FERT}
gesamt = [sum(a["minuten"].values()) for a in A]


def plan_satz(k, jahr):
    """Plan-Stunden (produktiv) je Stück und Artikel in Kostenstelle k für ein Jahr."""
    ms = range((jahr - 2024) * 12, (jahr - 2024) * 12 + 12)
    h = [0.0] * len(A)
    for m in ms:
        w = [Q["plan"]["brutto"][a][m] * minuten[k][a] for a in range(len(A))]
        s = sum(w)
        for a in range(len(A)):
            if s:
                h[a] += H["plan"]["produktiv"][ki[k]][m] * w[a] / s
    return [h[a] / max(1, sum(Q["plan"]["brutto"][a][m] for m in ms)) for a in range(len(A))]


kst = []
for k in FERT:
    satz = {j: plan_satz(k, j) for j in (2026, 2027)}
    e = {"id": k, "name": KS[ki[k]]["name"], "werk": KS[ki[k]]["werk"], "verantwortlich": KS[ki[k]]["verantwortlich"]}
    for sz, ms in (("ist", range(24, 48)), ("plan", range(24, 48))):
        e[sz] = {f: [round(H[sz][f][ki[k]][m], 1) for m in ms] for f in FELD}
        e[sz]["vorgabe"] = [round(sum(Q[sz]["brutto"][a][m] * satz[2024 + m // 12][a] for a in range(len(A))), 1) for m in ms]
        e[sz]["wert"] = [round(sum(P["programm"][sz]["produktionswert"][a][m] * minuten[k][a] / gesamt[a] for a in range(len(A))), 1) for m in ms]
    kst.append(e)
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"], "kst": kst}
json.dump(daten, open(os.path.join(HIER, "mitarbeiter.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "mitarbeiter.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Kostenstelle", "Bezeichnung", "Werk", "Jahr", "Monat", "FTE", "Sollstunden", "Urlaub_h", "Krankheit_h",
                "Sonstige_Fehlzeit_h", "Mehrarbeit_h", "Iststunden", "Produktive_h", "Indirekte_h", "Fremdstunden", "Vorgabezeit_h", "Produktionswert_TEUR"])
    for e in kst:
        for sz in ("ist", "plan"):
            for i in range(24):
                m = 24 + i
                art = "Plan" if sz == "plan" else ("Ist" if m <= 41 else "Forecast")
                w.writerow([art, e["id"], e["name"], daten["werke"][e["werk"]], 2024 + m // 12, m % 12 + 1] +
                           [str(e[sz][f][i]).replace(".", ",") for f in FELD + ["vorgabe", "wert"]])
for name, sz, idx in (("Ist", "ist", range(12, 18)), ("Plan", "plan", range(12, 18)), ("VJ", "ist", range(0, 6))):
    s = lambda f: sum(e[sz][f][i] for e in kst for i in idx)
    print(f"{name:4s} Produktivität {s('produktiv') / s('soll') * 100:.1f} %, Produktivquote {s('produktiv') / s('ist') * 100:.1f} %, "
          f"Leistungsgrad {s('vorgabe') / s('produktiv') * 100:.1f} %, Arbeitsproduktivität {s('wert') * 1000 / s('produktiv'):.1f} €/h, "
          f"Mehrarbeitsquote {s('mehrarbeit') / s('soll') * 100:.1f} %, Fremd {s('fremd'):,.0f} h, FTE Juni {sum(e[sz]['fte'][idx[-1]] for e in kst):.1f}")
