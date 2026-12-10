"""Daten für Abb. 3.140 „Einkauf: ABC-Analyse“ (Kap. 3.9, Cockpit Einkauf).

EK-Volumen (EK-Netto, T€) und Bestellungen je Lieferant × Einkaufsartikel × Monat Januar–Juni 2027 (Ist) aus dem
Cockpit-Basismodell (../_cockpit/cockpit_modell.py); Lager und XYZ-Klasse je Einkaufsartikel sowie die
Klassengrenzen (A bis 80 %, B bis 95 %) aus dem Bereichsmodul Einkauf (../_cockpit/bereich_einkauf_a.py).
Die Seite bildet daraus die Ranglisten nach Einkaufsartikeln, Lieferanten, Warengruppen und Einkäufern.
Ausgabe: abc_einkauf.json und abc_einkauf.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_ABC-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
A, L = S["einkaufsartikel"], S["lieferanten"]
H1 = range(36, 42)

zeilen = [[z[1] - 36, z[2], z[3], round(z[6], 2), z[10]] for z in EA["zeilen"](M, X, "ist", H1)]
daten = {
    "rahmen": G["rahmen_daten"](STEM), "jahr": 2027, "grenzen": X["abc_grenzen"],
    "wg": [w["name"] for w in S["warengruppen"]],
    "artikel": [[a["id"], a["name"], a["wg"], a["einheit"], X["lager"][e], X["xyz"][e]["klasse"] if X["xyz"][e] else None]
                for e, a in enumerate(A)],
    "lieferanten": [[l["name"], l["einkaeufer"], l["wg"], l["land"]] for l in L],
    "einkaeufer": [[b["name"], b["gruppe"]] for b in S["einkaeufer"]],
    "lager": [S["lager"][0]["name"], S["lager"][1]["name"]],
    "laender": [x["name"] for x in S["laender"]],
    "zeilen": zeilen,                         # [Monat 0–5, Lieferant, Einkaufsartikel, EK-Volumen T€, Bestellungen]
}
json.dump(daten, open(os.path.join(HIER, "abc_einkauf.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

with open(os.path.join(HIER, "abc_einkauf.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Warengruppe", "Einkaufsartikel", "XYZ_Klasse", "Lager", "Lieferant", "Einkaeufer",
                "EK_Volumen_TEUR", "Bestellungen"])
    for m, li, e, v, b in zeilen:
        lg = X["lager"][e]
        w.writerow([2027, m + 1, S["warengruppen"][A[e]["wg"]]["name"], A[e]["name"], X["xyz"][e]["klasse"],
                    S["lager"][lg]["name"] if lg is not None else "ohne Lager (Direktbezug)", L[li]["name"],
                    S["einkaeufer"][L[li]["einkaeufer"]]["name"], str(v).replace(".", ","), b])

# Kontrollsummen und ABC-Klassen (Januar–Juni)
ges = sum(z[3] for z in zeilen)
print(f"Zeilen {len(zeilen)}; EK-Volumen Jan–Jun 2027 {ges:,.0f} T€, Bestellungen {sum(z[4] for z in zeilen)}")
for name, key, lab in (("Einkaufsartikel", lambda z: z[2], lambda k: A[k]["name"]), ("Lieferanten", lambda z: z[1], lambda k: L[k]["name"]),
                       ("Warengruppen", lambda z: A[z[2]]["wg"], lambda k: S["warengruppen"][k]["name"]),
                       ("Einkäufer", lambda z: L[z[1]]["einkaeufer"], lambda k: S["einkaeufer"][k]["name"])):
    w = {}
    for z in zeilen:
        w[key(z)] = w.get(key(z), 0.0) + z[3]
    kl = EA["abc_klassen"](w)
    n = {c: sum(1 for v in kl.values() if v[0] == c) for c in "ABC"}
    ant = {c: sum(v[2] for v in kl.values() if v[0] == c) * 100 for c in "ABC"}
    top = min(kl, key=lambda k: kl[k][1])
    print(f"  {name}: {len(w)} Objekte – A {n['A']} ({ant['A']:.1f} %), B {n['B']} ({ant['B']:.1f} %), C {n['C']} ({ant['C']:.1f} %); "
          f"Rang 1 {lab(top)} {w[top]:,.0f} T€ ({kl[top][2] * 100:.1f} %)")
