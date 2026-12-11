"""Daten für Abb. 3.115 „Vertrieb: Angebotsanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Angebote des Produktgeschäfts aus dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_b.py, angebote(): Teil a plus fortgeschriebene offene Angebote),
verdichtet je Region × Kundengruppe × Artikelgruppe und Monat (Juli 2025 bis Juni 2027): Eingang (Angebotsdatum),
gewonnen und verloren (Entscheidungsdatum), offene Angebote am Monatsende; für Januar–Juni 2027 die Verlustgründe
und die Bearbeitungsdauer (Angebotsdatum bis Entscheidung), dazu die Dauer im Vorjahr. Σ Auftragseingang der
gewonnenen Angebote = Auftragseingang des Basismodells. Ausgabe: angebote.json und angebote.csv (verdichtet wie die JSON).
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Angebotsanalyse"
B = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_b.py"))
V, G, M = B["V"], B["G"], B["M"]()
S = M["stamm"]
mt, me = B["monat_von_tag"], B["monatsende_tag"]
GR = V["VERLUSTGRUENDE"]
M0, NM = 18, 24                                     # Juli 2025 … Juni 2027
A = B["angebote"]()["zeilen"]          # Teil a plus über den Stichtag fortgeschriebene offene Angebote

agg = {}
def zeile(k, ag):
    kd = S["kunden"][k]
    key = (kd["region"], kd["kg"], ag)
    if key not in agg:
        agg[key] = {"m": [[0.0] * NM for _ in range(8)], "g": [0.0] * 10, "d": [0.0, 0, 0.0, 0], "ae": 0.0}
    return agg[key]

for nr, k, vk, ag, datum, betrag, status, ent, ae, grund, wb, ph, wk in A:
    z = zeile(k, ag)
    i = mt(datum) - M0
    if 0 <= i < NM:
        z["m"][0][i] += 1
        z["m"][1][i] += betrag
    if ent is not None:
        j = mt(ent) - M0
        if 0 <= j < NM:
            z["m"][2 if status == "gewonnen" else 4][j] += 1
            z["m"][3 if status == "gewonnen" else 5][j] += betrag
        mm = mt(ent)
        if 36 <= mm <= 41:
            z["d"][0] += ent - datum
            z["d"][1] += 1
            if status == "verloren":
                g = GR.index(grund)
                z["g"][g] += 1
                z["g"][5 + g] += betrag
            else:
                z["ae"] += ae
        elif 24 <= mm <= 29:
            z["d"][2] += ent - datum
            z["d"][3] += 1
    for j in range(NM):                              # offen am Monatsende
        t = me(M0 + j)
        if datum <= t and (ent is None or ent > t):
            z["m"][6][j] += 1
            z["m"][7][j] += betrag

r1 = lambda x: round(x, 1)
zeilen = []
for (r, kg, ag), z in sorted(agg.items()):
    if not any(any(x) for x in z["m"]):
        continue
    zeilen.append([r, kg, ag, [[int(x) if n % 2 == 0 else r1(x) for x in z["m"][n]] for n in range(8)],
                   [int(x) for x in z["g"][:5]] + [r1(x) for x in z["g"][5:]], [z["d"][0], z["d"][1], z["d"][2], z["d"][3]],
                   r1(z["ae"])])

daten = {
    "rahmen": G["rahmen_daten"](STEM), "m0": M0,
    "regionen": [x["name"] for x in S["regionen"]], "kundengruppen": [x["name"] for x in S["kundengruppen"]],
    "pg": [x["name"] for x in S["produktgruppen"]], "ag": [[x["name"], x["pg"]] for x in S["artikelgruppen"]],
    "gruende": GR,
    # [region, kundengruppe, artikelgruppe, [8 Reihen × 24 Monate: Eingang Anzahl/Wert, gewonnen Anzahl/Wert,
    #  verloren Anzahl/Wert, offen am Monatsende Anzahl/Wert], [verloren je Grund Anzahl ×5, Wert ×5 (Jan–Jun 2027)],
    #  [Σ Bearbeitungstage, Anzahl (Jan–Jun 2027), Σ Tage, Anzahl (Jan–Jun 2026)], Auftragseingang Jan–Jun 2027]
    "zeilen": zeilen,
}
json.dump(daten, open(os.path.join(HIER, "angebote.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

with open(os.path.join(HIER, "angebote.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Region", "Kundengruppe", "Produktgruppe", "Artikelgruppe", "Monat", "Eingang_Anzahl", "Eingang_Wert_TEUR",
                "Gewonnen_Anzahl", "Gewonnen_Wert_TEUR", "Verloren_Anzahl", "Verloren_Wert_TEUR", "Offen_Monatsende_Anzahl",
                "Offen_Monatsende_Wert_TEUR"])
    for r, kg, ag, mr, g, d, ae in zeilen:
        for i in range(NM):
            if any(x[i] for x in mr):
                m = M0 + i
                w.writerow([S["regionen"][r]["name"], S["kundengruppen"][kg]["name"],
                            S["produktgruppen"][S["artikelgruppen"][ag]["pg"]]["name"], S["artikelgruppen"][ag]["name"],
                            f"{2024 + m // 12}-{m % 12 + 1:02d}", *[str(x[i]).replace(".", ",") for x in mr]])

# Kontrollsummen (Januar–Juni 2027 = Monatsindex 18 … 23)
s = lambda n, a, b: sum(sum(z[3][n][a:b]) for z in zeilen)
gn, vn, gw, vw = s(2, 18, 24), s(4, 18, 24), s(3, 18, 24), s(5, 18, 24)
gn0, vn0 = s(2, 6, 12), s(4, 6, 12)
print(f"Schlüssel {len(zeilen)}; Jan–Jun 2027 entschieden {gn + vn}, gewonnen {gn} (Trefferquote Anzahl {gn / (gn + vn) * 100:.1f} %, "
      f"Wert {gw / (gw + vw) * 100:.1f} %), VJ {gn0 / (gn0 + vn0) * 100:.1f} %")
print(f"Auftragseingang Jan–Jun 2027 {sum(z[6] for z in zeilen):.0f} T€ (Basismodell "
      f"{G['kennzahlen'](M, 'ist', range(36, 42))['auftragseingang']:.0f}); offen 30.06.2027 {sum(z[3][6][23] for z in zeilen)} Angebote, "
      f"{sum(z[3][7][23] for z in zeilen):.0f} T€; Ø Dauer {sum(z[5][0] for z in zeilen) / sum(z[5][1] for z in zeilen):.1f} Tage")
print("Verlustgründe:", {g: sum(z[4][i] for z in zeilen) for i, g in enumerate(GR)})
