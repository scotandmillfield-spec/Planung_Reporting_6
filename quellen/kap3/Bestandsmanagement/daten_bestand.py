"""Daten für Abb. 3.134 „Bestandsmanagement“ (Kap. 3.9, Cockpit Produktion).

Fertigwarenbestand je Artikel und Monat (Ist Januar 2026 – Juni 2027, Forecast Juli–Dezember 2027, Plan 2027):
Bestand (Stück, Monatsende), Bestandswert zu variablen Herstellkosten, Zugang (Gutmenge), Abgang (Absatz) und
variable Herstellkosten des Absatzes (T€) aus dem Cockpit-Modell bzw. Bereichsmodul Produktion; je Artikel
Mindest-/Höchstbestand, reservierter Bestand (offene Kundenaufträge mit bestätigtem Termin bis 14.07.2027),
Fertigungsaufträge und Ø Durchlaufzeit Januar–Juni 2027. Lagerdauer = Ø Bestandswert / HK des Absatzes × Tage
(Erzeugnisumschlagszeit wie im Basismodell), Kapitalbindungskosten = Ø Bestandswert × 8 % p. a.
Ausgabe: bestand.json und bestand.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Bestandsmanagement"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
A = S["artikel"]
Q = M["produktion"]["mengen"]
STK = M["produktion"]["stueckkosten"]
st = M["zeit"]["stichtag_tag"]
reserv = [0] * len(A)
for x in M["vertrieb"]["auftraege"]["zeilen"]:
    if x[2] is not None and x[2] >= 0 and x[5] <= st < x[8] and x[7] <= st + 14:
        reserv[x[2]] += x[3]
fa = [[0, 0] for _ in A]
for f in P["auftraege"]["zeilen"]:
    if 36 <= f[14] <= 41 and f[15] == "beendet":
        fa[f[1]][0] += 1
        fa[f[1]][1] += f[11] + f[13]
art = []
for a, x in enumerate(A):
    e = {"id": x["id"], "name": x["name"], "ag": x["ag"], "pg": x["pg"], "werk": x["werk"],
         "mind": P["forecast_q3"][a]["mindestbestand"], "hoechst": P["forecast_q3"][a]["hoechstbestand"],
         "reserv": reserv[a], "fa": fa[a][0], "dlz": round(fa[a][1] / fa[a][0], 2) if fa[a][0] else None}
    for sz, ms in (("ist", range(24, 48)), ("plan", range(36, 48))):
        T = P["programm"][sz]
        if sz == "ist":
            hk = lambda m: sum(STK["ist"][a][m])
        else:
            hk = lambda m: (T["hk_bestand"][a][m] * 1000 / Q[sz]["bestand"][a][m]) if Q[sz]["bestand"][a][m] else sum(STK["plan"][a]["2027"])
        e[sz] = {"bestand": [Q[sz]["bestand"][a][m] for m in ms], "wert": [round(T["hk_bestand"][a][m], 2) for m in ms],
                 "zugang": [Q[sz]["gut"][a][m] for m in ms], "abgang": [Q[sz]["absatz"][a][m] for m in ms],
                 "hk_abgang": [round(Q[sz]["absatz"][a][m] * hk(m) / 1000, 2) for m in ms]}
    e["bestand_vj_ende"] = Q["ist"]["bestand"][a][23]
    art.append(e)
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"], "lager": ["Fertigwarenlager Nord", "Fertigwarenlager Süd"],
         "pg": [p["name"] for p in S["produktgruppen"]], "ag": [{"name": g["name"], "pg": g["pg"]} for g in S["artikelgruppen"]],
         "zins": 0.08, "tage": [M["zeit"]["kalendertage"][m] for m in range(24, 48)], "artikel": art}
json.dump(daten, open(os.path.join(HIER, "bestand.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "bestand.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Lager", "Produktgruppe", "Artikelgruppe", "Artikel", "Bezeichnung", "Jahr", "Monat", "Bestand_Stk",
                "Bestandswert_TEUR", "Zugang_Stk", "Abgang_Stk", "HK_Abgang_TEUR", "Mindestbestand_Stk", "Hoechstbestand_Stk", "Reserviert_Stk"])
    f = lambda v: str(v).replace(".", ",")
    for e in art:
        for sz, m0 in (("ist", 24), ("plan", 36)):
            for i in range(len(e[sz]["bestand"])):
                m = m0 + i
                w.writerow(["Plan" if sz == "plan" else ("Ist" if m <= 41 else "Forecast"), daten["lager"][e["werk"]], daten["pg"][e["pg"]],
                            daten["ag"][e["ag"]]["name"], e["id"], e["name"], 2024 + m // 12, m % 12 + 1, e[sz]["bestand"][i], f(e[sz]["wert"][i]),
                            e[sz]["zugang"][i], e[sz]["abgang"][i], f(e[sz]["hk_abgang"][i]), e["mind"], e["hoechst"], e["reserv"]])
tage = sum(M["zeit"]["kalendertage"][m] for m in range(36, 42))
for name, sz, idx in (("Ist", "ist", range(12, 18)), ("Plan", "plan", range(6)), ("VJ", "ist", range(6))):
    wert = sum(e[sz]["wert"][i] for e in art for i in idx) / len(idx)
    hk = sum(e[sz]["hk_abgang"][i] for e in art for i in idx)
    print(f"{name:4s} Ø Bestandswert {wert:,.0f} T€, HK Absatz {hk:,.0f} T€, Lagerdauer {wert / hk * tage:.1f} Tage, "
          f"Kapitalbindungskosten {wert * 0.08 / 2:,.0f} T€, Bestand Ende {sum(e[sz]['bestand'][idx[-1]] for e in art):,} St.")
k = G["kennzahlen"](M, "ist", range(36, 42))
print("Basismodell Erzeugnisumschlagszeit", round(k["erzeugnisumschlagszeit"], 1), "Reserviert", sum(reserv), "FA", sum(x[0] for x in fa))
