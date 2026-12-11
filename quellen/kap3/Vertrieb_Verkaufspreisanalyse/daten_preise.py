"""Daten für Abb. 3.117 „Vertrieb: Verkaufspreisanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Absatzmenge und Umsatz (VK-Netto nach Rabatt) je Region × Kundentyp × Artikel und Monat (Januar 2026 bis Juni 2027)
aus dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py, paare(); nur Produktgeschäft, Objektprojekte haben
keine Stückpreise), Listenpreis je Artikel und Jahr, Marktpreis je Artikel und Monat (bereich_vertrieb_b.marktpreise())
und Zinkpreis der Börse (€/t, Basismodell). Ausgabe: preise.json und preise.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Verkaufspreisanalyse"
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_b.py"))
V, G, M = B["V"], B["G"], B["M"]()
S = M["stamm"]
A = S["artikel"]
TYP = ["Key Account", "Standard"]
M0, NM = 24, 18
agg, lp = {}, {}
for (k, a), d in V["paare"]()["ist"].items():
    if a >= len(A):
        continue
    kd = S["kunden"][k]
    z = agg.setdefault((kd["region"], TYP.index(kd["typ"]), a), [[0.0] * NM, [0.0] * NM])
    for m, v in d.items():
        if M0 <= m < M0 + NM:
            z[0][m - M0] += v[10]
            z[1][m - M0] += v[2]
            j = (m - M0) // 12
            x = lp.setdefault((a, j), [0.0, 0.0])
            x[0] += v[0]
            x[1] += v[10]
MP = B["marktpreise"]()
zeilen = [[r, t, a, [round(x) for x in z[0]], [round(x, 2) for x in z[1]]] for (r, t, a), z in sorted(agg.items()) if any(z[0])]
daten = {"rahmen": G["rahmen_daten"](STEM), "m0": M0, "regionen": [x["name"] for x in S["regionen"]], "typen": TYP,
         "pg": [x["name"] for x in S["produktgruppen"]], "ag": [[x["name"], x["pg"]] for x in S["artikelgruppen"]],
         "artikel": [[x["id"], x["name"], x["ag"]] for x in A],
         "listenpreis": [[round(lp[(a, j)][0] / lp[(a, j)][1] * 1000, 2) for j in (0, 1)] for a in range(len(A))],   # € je Stück 2026, 2027
         "markt": [MP[a] for a in range(len(A))],                                                                   # € je Stück, 18 Monate
         "zink": M["einkauf"]["zinkpreis"][M0:M0 + NM],                                                             # €/t
         "zeilen": zeilen}          # [region, kundentyp, artikel, Menge Stück [18], Umsatz T€ [18]]
json.dump(daten, open(os.path.join(HIER, "preise.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

with open(os.path.join(HIER, "preise.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Region", "Kundentyp", "Produktgruppe", "Artikelgruppe", "Artikel", "Monat", "Menge_Stueck", "Umsatz_VK_Netto_TEUR",
                "Listenpreis_EUR", "Marktpreis_EUR", "Zinkpreis_EUR_t"])
    for r, t, a, q, u in zeilen:
        ar = A[a]
        for i in range(NM):
            if q[i] or u[i]:
                m = M0 + i
                w.writerow([S["regionen"][r]["name"], TYP[t], S["produktgruppen"][ar["pg"]]["name"], S["artikelgruppen"][ar["ag"]]["name"],
                            f'{ar["id"]} {ar["name"]}', f"{2024 + m // 12}-{m % 12 + 1:02d}", q[i], str(u[i]).replace(".", ","),
                            str(daten["listenpreis"][a][i // 12]).replace(".", ","), str(MP[a][i]).replace(".", ","), daten["zink"][i]])

# Kontrollsummen
u1 = sum(sum(z[4][12:18]) for z in zeilen); u0 = sum(sum(z[4][0:6]) for z in zeilen)
p1 = sum(z[4][12:18][i] for z in zeilen for i in range(6))
pe = 0.0
for a in range(len(A)):
    q0 = sum(sum(z[3][0:6]) for z in zeilen if z[2] == a); q1 = sum(sum(z[3][12:18]) for z in zeilen if z[2] == a)
    v0 = sum(sum(z[4][0:6]) for z in zeilen if z[2] == a); v1 = sum(sum(z[4][12:18]) for z in zeilen if z[2] == a)
    if q0 and q1:
        pe += (v1 / q1 - v0 / q0) * q1
print(f"Zeilen {len(zeilen)}; Umsatz Produkte Jan–Jun 2027 {u1:.0f} T€, Vorjahr {u0:.0f} T€ (Δ {u1 - u0:.0f}, Preiseffekt {pe:.0f}, "
      f"Mengeneffekt {u1 - u0 - pe:.0f}); Zink Jun 2027 {daten['zink'][17]} €/t (Vorjahr {daten['zink'][5]})")
