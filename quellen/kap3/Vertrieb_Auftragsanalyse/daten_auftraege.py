"""Daten für Abb. 3.114 „Vertrieb: Auftragsanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Kundenaufträge des Produktgeschäfts aus dem Cockpit-Basismodell (M["vertrieb"]["auftraege"]), verdichtet je Artikel und
Vertriebsregion: Auftragseingang (Eingangsdatum) und Abgang (Lieferung = Rechnung = Umsatz) je Monat Januar 2026 bis
Juni 2027, Auftragsbestand am Monatsende Juni 2026 bis Juni 2027 (Eingang ≤ Monatsende < Lieferung). Arbeitstage je
Monat für die Reichweite: Auftragsbestand / Ø Umsatz je Arbeitstag der letzten sechs Monate. Objektprojekte führt der
Bereich Projekte (eigener Auftragsbestand) – sie sind hier nicht enthalten. Ausgabe: auftraege.json und auftraege.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Auftragsanalyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
MV, MB, ME = 24, 29, 41                       # Bewegungen ab Januar 2026, Bestände ab Juni 2026, bis Juni 2027
ende = [V["monatsende_tag"](m) for m in range(MB, ME + 1)]
mon = V["_monat_von_tag"]
st = M["zeit"]["stichtag_tag"]

zellen = {}
for x in M["vertrieb"]["auftraege"]["zeilen"]:
    key = (x[2], S["kunden"][x[1]]["region"])
    z = zellen.setdefault(key, [[0.0] * (ME - MV + 1), [0.0] * (ME - MV + 1), [0.0] * (ME - MB + 1)])
    me_, ml = mon(x[5]), mon(x[8])
    if MV <= me_ <= ME:
        z[0][me_ - MV] += x[4]
    if MV <= ml <= ME and x[8] <= st:
        z[1][ml - MV] += x[4]
    for i, e in enumerate(ende):
        if x[5] <= e < x[8]:
            z[2][i] += x[4]
zeilen = [[a, r, *[[round(v, 1) for v in reihe] for reihe in w]] for (a, r), w in sorted(zellen.items())]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "mv": MV, "mb": MB,
    "regionen": [r["name"] for r in S["regionen"]],
    "pg": [x["name"] for x in S["produktgruppen"]], "ag": [[x["name"], x["pg"]] for x in S["artikelgruppen"]],
    "artikel": [[x["id"], x["name"], x["ag"]] for x in S["artikel"]],
    "arbeitstage": M["zeit"]["arbeitstage"][MV:ME + 1],
    "zeilen": zeilen,   # [artikel, region, Eingang Jan 2026–Jun 2027 [18], Abgang [18], Bestand Jun 2026–Jun 2027 [13]] T€
}
json.dump(daten, open(os.path.join(HIER, "auftraege.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
with open(os.path.join(HIER, "auftraege.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Artikel", "Artikelgruppe", "Produktgruppe", "Region", "Monat", "Auftragseingang_TEUR", "Abgang_Umsatz_TEUR",
                "Auftragsbestand_Monatsende_TEUR"])
    for a, r, ein, ab, be in zeilen:
        ar = S["artikel"][a]
        for i in range(ME - MV + 1):
            m = MV + i
            w.writerow([f'{ar["id"]} {ar["name"]}', S["artikelgruppen"][ar["ag"]]["name"], S["produktgruppen"][ar["pg"]]["name"],
                        S["regionen"][r]["name"], f"{2024 + m // 12}-{m % 12 + 1:02d}", str(ein[i]).replace(".", ","),
                        str(ab[i]).replace(".", ","), str(be[m - MB]).replace(".", ",") if m >= MB else ""])

su = lambda j, ms: sum(z[2 + j][i] for z in zeilen for i in ms)
h1 = range(12, 18)
at = sum(daten["arbeitstage"][12:18])
k = G["kennzahlen"](M, "ist", range(36, 42))
print(f"Jan–Jun 2027: Auftragseingang {su(0, h1):.0f} T€ (Basismodell {k['auftragseingang']:.0f}), Abgang {su(1, h1):.0f} T€, "
      f"Bestand 30.06.2027 {su(2, [12]):.0f} T€ (Basismodell {k['auftragsbestand']:.0f}), Arbeitstage {at}, "
      f"Reichweite {su(2, [12]) / (su(1, h1) / at):.1f} Arbeitstage")
print("Bestand Jun 2026 … Jun 2027:", [round(su(2, [i])) for i in range(13)])
