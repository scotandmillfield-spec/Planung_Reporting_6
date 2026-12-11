"""Daten für Abb. 3.121 „Vertrieb: Lieferqualität“ (Kap. 3.9, Cockpit Vertrieb).

Je Kunde und Monat (Januar 2026 bis Juni 2027, Produktgeschäft): Liefermenge (Stück) und Umsatz aus dem Bereichsmodul
Vertrieb (paare()), Reklamationsfälle, reklamierte Menge, Rücknahmen, Gutschriften und Stornos aus
bereich_vertrieb_b.reklamationen() (reklamierte Menge = Reklamationsmenge des Basismodells, Reklamationsquote 0,34 %
Januar–Juni 2027). Plan der Reklamationsquote je Monat aus den Plan-Mengen der Produktion. Ausgabe:
lieferqualitaet.json und lieferqualitaet.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Lieferqualitaet"
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_b.py"))
V, G, M = B["V"], B["G"], B["M"]()
S = M["stamm"]
NA = len(S["artikel"])
M0, NM = 24, 18
TYP = ["Key Account", "Standard"]
K = {}
neu = lambda: [[0.0] * NM for _ in range(8)]      # Liefermenge, Umsatz, Fälle, Reklamationsmenge, Rücknahme, Gutschrift, Storno LS, Storno RE
for (k, a), d in V["paare"]()["ist"].items():
    if a >= NA:
        continue
    for m, v in d.items():
        if M0 <= m < M0 + NM:
            z = K.setdefault(k, neu())
            z[0][m - M0] += v[10]
            z[1][m - M0] += v[2]
for nr, k, a, m, tag, grund, menge, rueck, gut, sl, sr, an in B["reklamationen"]()["zeilen"]:
    if M0 <= m < M0 + NM:
        z = K.setdefault(k, neu())
        i = m - M0
        z[2][i] += 1
        z[3][i] += menge
        z[4][i] += rueck
        z[5][i] += gut
        z[6][i] += sl
        z[7][i] += sr
PM = M["produktion"]["mengen"]
plan_q = [sum(PM["plan"]["reklamation"][a][m] for a in range(NA)) / sum(PM["plan"]["absatz"][a][m] for a in range(NA)) for m in range(36, 42)]
zeilen = [[k, S["kunden"][k]["region"], S["kunden"][k]["kg"], TYP.index(S["kunden"][k]["typ"]),
           [[round(x) if n not in (1, 5) else round(x, 2) for x in r] for n, r in enumerate(K[k])]] for k in sorted(K)]
daten = {"rahmen": G["rahmen_daten"](STEM), "m0": M0, "regionen": [x["name"] for x in S["regionen"]], "kundengruppen": [x["name"] for x in S["kundengruppen"]],
         "typen": TYP, "kunden": [x["name"] for x in S["kunden"]], "plan_rekl": [round(x, 6) for x in plan_q],
         # [kunde, region, kundengruppe, kundentyp, [Liefermenge Stück, Umsatz T€, Reklamationsfälle, reklamierte Menge, Rücknahme Stück,
         #  Gutschrift T€, Storno Lieferschein, Storno Rechnung] × 18 Monate Januar 2026 … Juni 2027]
         "zeilen": zeilen}
json.dump(daten, open(os.path.join(HIER, "lieferqualitaet.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(HIER, "lieferqualitaet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Kunde", "Region", "Kundengruppe", "Kundentyp", "Monat", "Liefermenge_Stueck", "Umsatz_TEUR", "Reklamationen_Anzahl", "Reklamationsmenge_Stueck",
                "Ruecknahme_Stueck", "Gutschrift_TEUR", "Storno_Lieferschein", "Storno_Rechnung"])
    for k, r, kg, t, z in zeilen:
        for i in range(NM):
            if any(x[i] for x in z):
                m = M0 + i
                w.writerow([S["kunden"][k]["name"], S["regionen"][r]["name"], S["kundengruppen"][kg]["name"], TYP[t], f"{2024 + m // 12}-{m % 12 + 1:02d}",
                            *[str(x[i]).replace(".", ",") for x in z]])
s = lambda n, a, b: sum(sum(z[4][n][a:b]) for z in zeilen)
for nm, a, b in (("2027", 12, 18), ("2026", 0, 6)):
    q = s(0, a, b)
    print(f"Jan–Jun {nm}: Liefermenge {q:.0f} (Absatz Basismodell {sum(PM['ist']['absatz'][x][m] for x in range(NA) for m in range(M0 + a, M0 + b)):.0f}), "
          f"Fälle {s(2, a, b):.0f}, Reklamationsquote {s(3, a, b) / q * 100:.2f} %, Rücklaufquote {s(4, a, b) / q * 100:.2f} %, "
          f"Gutschriftenquote {s(5, a, b) / s(1, a, b) * 100:.2f} %, Storno LS {s(6, a, b):.0f}, RE {s(7, a, b):.0f}")
print("Plan Reklamationsquote 2027:", [round(x * 100, 2) for x in plan_q])
