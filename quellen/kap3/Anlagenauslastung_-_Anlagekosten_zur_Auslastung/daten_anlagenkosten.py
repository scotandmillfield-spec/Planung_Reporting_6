"""Daten für Abb. 3.132 „Anlagenauslastung – Anlagekosten zur Auslastung“ (Kap. 3.9, Cockpit Produktion).

Je Anlage: Stammdaten (Anschaffung, Anschaffungskosten, Nutzungsdauer, kumulierte Abschreibung und Restbuchwert zum
30.06.2027, Restlaufzeit) und je Monat (Ist Januar 2026 – Juni 2027, Plan 2027) Anlagenkosten in T€ (Abschreibung,
Energie, Hilfs- und Betriebsstoffe/Werkzeuge, Instandhaltung) sowie Belegungszeit und Plankapazität in Stunden –
aus dem Bereichsmodul Produktion (../_cockpit/bereich_produktion_a.py, Abschnitt Anlagenkosten), abgestimmt auf die
Kostenstellenrechnung. Ausgabe: anlagenkosten.json und anlagenkosten.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Anlagenauslastung_-_Anlagekosten_zur_Auslastung"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
AK = P["anlagenkosten"]["anlagen"]
AZ = M["produktion"]["anlagen"]
ARTEN = ["afa", "energie", "betrieb", "instandhaltung"]
anlagen = []
for i, a in enumerate(S["anlagen"]):
    j, mo = map(int, a["anschaffung"].split("-"))
    monate = (2027 - j) * 12 + (6 - mo) + 1                        # Monate bis einschließlich Juni 2027
    dauer = a["nd_jahre"] * 12
    kum = a["ak"] / dauer * min(max(monate, 0), dauer)
    e = {"id": a["id"], "name": a["name"], "gruppe": a["gruppe"], "werk": a["werk"], "anschaffung": a["anschaffung"],
         "ak": a["ak"], "nd": a["nd_jahre"], "kum_afa": round(kum, 1), "restwert": round(a["ak"] - kum, 1),
         "rlz": round(max(0.0, (dauer - monate) / 12), 1)}
    for sz, ms in (("ist", range(24, 42)), ("plan", range(36, 48))):
        e[sz] = {k: [round(AK[i][sz][k][m], 2) for m in ms] for k in ARTEN}
        e[sz]["belegung"] = [round(AZ[sz]["belegung"][i][m], 1) for m in ms]
        e[sz]["plankap"] = [round(AZ[sz]["plankap"][i][m], 1) for m in ms]
    anlagen.append(e)
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"], "gruppen": [g["name"] for g in S["anlagengruppen"]],
         "arten": {"afa": "Abschreibung", "energie": "Energie", "betrieb": "Betriebsstoffe, Werkzeuge", "instandhaltung": "Instandhaltung"},
         "anlagen": anlagen}
json.dump(daten, open(os.path.join(HIER, "anlagenkosten.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "anlagenkosten.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Werk", "Anlagengruppe", "Anlage", "Bezeichnung", "Anschaffung", "AK_TEUR", "ND_Jahre", "Restwert_30_06_2027_TEUR",
                "Jahr", "Monat", "Abschreibung_TEUR", "Energie_TEUR", "Betriebsstoffe_Werkzeuge_TEUR", "Instandhaltung_TEUR", "Belegungszeit_h", "Plankapazitaet_h"])
    f = lambda v: str(v).replace(".", ",")
    for a in anlagen:
        for sz, m0 in (("ist", 24), ("plan", 36)):
            for i in range(len(a[sz]["afa"])):
                m = m0 + i
                w.writerow(["Ist" if sz == "ist" else "Plan", daten["werke"][a["werk"]], daten["gruppen"][a["gruppe"]], a["id"], a["name"],
                            a["anschaffung"], a["ak"], a["nd"], f(a["restwert"]), 2024 + m // 12, m % 12 + 1] +
                           [f(a[sz][k][i]) for k in ARTEN] + [f(a[sz]["belegung"][i]), f(a[sz]["plankap"][i])])
for name, sz, idx in (("Ist", "ist", range(12, 18)), ("Plan", "plan", range(6)), ("VJ", "ist", range(6))):
    k = sum(a[sz][x][i] for a in anlagen for x in ARTEN for i in idx)
    b = sum(a[sz]["belegung"][i] for a in anlagen for i in idx)
    print(f"{name:4s} Anlagenkosten {k:,.0f} T€, Belegung {b:,.0f} h → {k * 1000 / b:.1f} €/h; " +
          ", ".join(f"{x} {sum(a[sz][x][i] for a in anlagen for i in idx):,.0f}" for x in ARTEN))
print("AK", sum(a["ak"] for a in anlagen), "Restwert", round(sum(a["restwert"] for a in anlagen)), "RLZ", [a["rlz"] for a in anlagen])
