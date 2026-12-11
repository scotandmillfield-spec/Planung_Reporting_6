"""Daten für Abb. 3.122 „Forderungsanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Aus dem Bereichsmodul Vertrieb, Teil b (../_cockpit/bereich_vertrieb_b.py): offene Rechnungen am 30.06.2027
(offene_posten(); Σ = Forderungen LuL der Bilanz 33,7 Mio. €; Warenrechnungen der Kundenaufträge, Teilschluss- und
Schlussrechnungen der Objektprojekte), Fälligkeitsstruktur je Kunde am 30.06.2026, Zahlungseingänge je Kunde und Monat
(fristgerecht = Zahlung bis Fälligkeit, Juli 2025 bis Juni 2027) und Forderungen zum Monatsende sowie Umsatz je Kunde
und Monat (Januar 2026 bis Juni 2027) für das Debitorenziel (Formel des Basismodells: Forderungen / Umsatz × Kalendertage;
Januar–Juni 2027 39,6 Tage). Ausgabe: forderungen.json und forderungen.csv.
"""
import csv
import datetime as dt
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Forderungsanalyse"
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_b.py"))
V, G, M = B["V"], B["G"], B["M"]()
S = M["stamm"]
st = M["zeit"]["stichtag_tag"]
TYP = ["Key Account", "Standard"]
FT = ["WR", "TS", "SR"]
klasse = lambda t: 0 if t <= 0 else 1 if t <= 10 else 2 if t <= 20 else 3 if t <= 30 else 4
OP = B["offene_posten"]()["zeilen"]
OP0 = B["offene_posten"](st - 365)["zeilen"]
vj = {}
for z in OP0:
    vj.setdefault(z[2], [0.0] * 5)[klasse(z[6])] += z[5]
ZA = B["zahlungen"]()["zahlungen"]
FK = B["forderungen_kunde"]()
U = {}
for (k, a), d in V["paare"]()["ist"].items():
    for m, v in d.items():
        if 24 <= m <= 41:
            U.setdefault(k, [0.0] * 18)[m - 24] += v[2]
kunden = sorted(set(U) | set(FK) | {z[2] for z in OP} | {k for k, m in ZA})
r1 = lambda x: round(x, 1)
kd = [[k, S["kunden"][k]["region"], S["kunden"][k]["kg"], TYP.index(S["kunden"][k]["typ"]), S["kunden"][k]["zahlungsziel"],
       [r1(x) for x in vj.get(k, [0.0] * 5)],
       [[r1(ZA.get((k, m), [0.0, 0.0])[j]) for m in range(18, 42)] for j in (0, 1)],
       [r1(x) for x in FK.get(k, [0.0] * 42)[24:42]], [r1(x) for x in U.get(k, [0.0] * 18)]] for k in kunden]
daten = {"rahmen": G["rahmen_daten"](STEM), "stichtag": st, "regionen": [x["name"] for x in S["regionen"]],
         "kundengruppen": [x["name"] for x in S["kundengruppen"]], "typen": TYP, "kunden": [x["name"] for x in S["kunden"]],
         "kalendertage": M["zeit"]["kalendertage"][24:42], "mahngrenzen": B["MAHNGRENZEN"], "ftyp": FT,
         # [kunde, region, kundengruppe, kundentyp, Zahlungsziel Tage, Forderungen 30.06.2026 je Klasse (nicht fällig, 1–10, 11–20,
         #  21–30, über 30 Tage) T€, [Zahlungseingang, davon fristgerecht] × 24 Monate Juli 2025 … Juni 2027, Forderungen zum
         #  Monatsende × 18 (Januar 2026 … Juni 2027), Umsatz × 18]
         "kunden_daten": kd,
         # offene Rechnungen 30.06.2027: [Typ (WR, TS, SR), Rechnungsnummer, Kunde, Rechnungsdatum, Fälligkeit (Tage seit 01.01.2024), Betrag T€]
         "op": [[FT.index(z[0]), z[1], z[2], z[3], z[4], round(z[5], 2)] for z in OP]}
json.dump(daten, open(os.path.join(HIER, "forderungen.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
d = lambda t: (G["T0"] + dt.timedelta(days=t)).strftime("%d.%m.%Y")
with open(os.path.join(HIER, "forderungen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Rechnung", "Typ", "Kunde", "Region", "Kundengruppe", "Kundentyp", "Rechnungsdatum", "Faelligkeit", "Betrag_TEUR",
                "Tage_ueberfaellig", "Mahnstufe"])
    for z in OP:
        k = S["kunden"][z[2]]
        w.writerow([z[1], z[0], k["name"], S["regionen"][k["region"]]["name"], S["kundengruppen"][k["kg"]]["name"], k["typ"], d(z[3]), d(z[4]),
                    str(round(z[5], 2)).replace(".", ","), max(0, z[6]), z[7]])
tot = sum(z[5] for z in OP); ue = sum(z[5] for z in OP if z[6] > 0)
tot0 = sum(sum(x[5]) for x in kd); ue0 = sum(sum(x[5][1:]) for x in kd)
f = lambda ms: sum(sum(x[7][m] for m in ms) for x in kd) / len(ms) / sum(sum(x[8][m] for m in ms) for x in kd) * sum(daten["kalendertage"][m] for m in ms)
zf = lambda a, b: sum(sum(x[6][1][a:b]) for x in kd) / sum(sum(x[6][0][a:b]) for x in kd) * 100
print(f"Forderungen 30.06.2027 {tot:.0f} T€ (Bilanz {M['vertrieb']['forderungen'][41]:.0f}), überfällig {ue:.0f} ({ue / tot * 100:.1f} %); "
      f"30.06.2026 {tot0:.0f}, überfällig {ue0:.0f} ({ue0 / tot0 * 100:.1f} %)")
print(f"Debitorenziel Jan–Jun 2027 {f(range(12, 18)):.1f} Tage (Basismodell {G['kennzahlen'](M, 'ist', range(36, 42))['debitorenziel']:.1f}), "
      f"Vorjahr {f(range(0, 6)):.1f}; fristgerecht bezahlt Jan–Jun 2027 {zf(18, 24):.1f} %, Vorjahr {zf(6, 12):.1f} %")
