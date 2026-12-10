"""Daten für Abb. 3.141 „Einkauf: XYZ-Analyse“ (Kap. 3.9, Cockpit Einkauf).

Monatsverbrauch (Lagerentnahmen, Menge in der Einheit des Artikels) und Verbrauchswert (Menge × Einstandspreis
EK-NN, T€) je Einkaufsartikel für Juli 2025 – Juni 2027 (24 Monate). Die Entnahmen und die Lagerzuordnung stammen
aus dem Bereichsmodul Einkauf (../_cockpit/bereich_einkauf_a.py): je Kalenderhalbjahr gleich dem Verbrauch des
Cockpit-Basismodells (../_cockpit/cockpit_modell.py). Die Seite berechnet daraus Mittelwert, Standardabweichung und
Variationskoeffizient der letzten zwölf Monate und die Klassen X (≤ 25 %), Y (≤ 50 %), Z (> 50 %).
Ausgabe: xyz_einkauf.json und xyz_einkauf.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Einkauf_XYZ-Analyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
EA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_einkauf_a.py"))
M = G["modell"]()
X = EA["einkauf_a"](M)
S = M["stamm"]
A = S["einkaufsartikel"]
MS = range(18, 42)                                   # Juli 2025 … Juni 2027
P = M["einkauf"]["preis_ek_nn"]["ist"]

artikel = []
for e, a in enumerate(A):
    if X["xyz"][e] is None:
        continue                                     # Polyamid-Granulat: kein Bedarf im Modell
    menge = [X["entnahmen"][e][m] for m in MS]
    wert = [round(X["entnahmen"][e][m] * P[e][m] / 1000, 2) for m in MS]
    artikel.append({"id": a["id"], "name": a["name"], "wg": a["wg"], "einheit": a["einheit"], "lager": X["lager"][e],
                    "menge": menge, "wert": wert, "_e": e})
daten = {
    "rahmen": G["rahmen_daten"](STEM), "grenzen": X["xyz_grenzen"], "start": [2025, 7],
    "wg": [w["name"] for w in S["warengruppen"]], "lager": [S["lager"][0]["name"], S["lager"][1]["name"]],
    "artikel": [[a["id"], a["name"], a["wg"], a["einheit"], a["lager"], a["menge"], a["wert"]] for a in artikel],
}
json.dump(daten, open(os.path.join(HIER, "xyz_einkauf.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

dez = lambda v: str(v).replace(".", ",")
with open(os.path.join(HIER, "xyz_einkauf.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Jahr", "Monat", "Einkaufsartikel", "Warengruppe", "Lager", "Einheit", "Verbrauch_Menge", "Verbrauchswert_TEUR"])
    for a in artikel:
        for i, m in enumerate(MS):
            w.writerow([2024 + m // 12, m % 12 + 1, a["name"], S["warengruppen"][a["wg"]]["name"],
                        S["lager"][a["lager"]]["name"] if a["lager"] is not None else "ohne Lager (Direktbezug)", a["einheit"],
                        dez(a["menge"][i]), dez(a["wert"][i])])

# Kontrollsummen: Klassen und Verbrauchswert der letzten 12 Monate; Abgleich mit dem Bereichsmodul
ges = sum(sum(a["wert"][12:]) for a in artikel)
print(f"{len(artikel)} Einkaufsartikel; Verbrauchswert Juli 2026 – Juni 2027 {ges:,.0f} T€ "
      f"(Vorperiode {sum(sum(a['wert'][:12]) for a in artikel):,.0f} T€)")
for kl in "XYZ":
    xs = [a for a in artikel if X["xyz"][a["_e"]]["klasse"] == kl]
    w = sum(sum(a["wert"][12:]) for a in xs)
    print(f"  {kl}: {len(xs)} Artikel, {w:,.0f} T€ = {w / ges * 100:.1f} %; " +
          ", ".join(f"{a['name']} {X['xyz'][a['_e']]['vk'] * 100:.1f} %" for a in sorted(xs, key=lambda a: -sum(a['wert'][12:]))[:3]))
V = M["einkauf"]["verbrauch"]["ist"]
h1 = sum(V[a["_e"]][m] * P[a["_e"]][m] / 1000 for a in artikel for m in range(36, 42))
print(f"Verbrauchswert Jan–Jun 2027: Entnahmen {sum(sum(a['wert'][18:]) for a in artikel):,.0f} T€, "
      f"Verbrauch Basismodell × Preis {h1:,.0f} T€ (Mengen je Halbjahr gleich, Bewertung je Monat)")
