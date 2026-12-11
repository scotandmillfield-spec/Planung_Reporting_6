"""Daten für Abb. 3.128 „Produktivität“ (Kap. 3.9, Cockpit Produktion).

Je Artikel und Monat 2026–2027 (Ist, ab Juli 2027 Forecast) sowie Plan 2027: Produktionsmenge (brutto), Gutmenge,
Produktionswert zu Planpreisen 2027, Fertigungsstunden, Maschinenstunden (Lauf- + Rüstzeit) und Materialkosten –
aus dem Bereichsmodul Produktion (../_cockpit/bereich_produktion_a.py). Dazu die Produktivität der Fertigung
(produktive Stunden / Sollstunden) je Werk aus dem Cockpit-Basismodell (Anker 68,3 %).
Arbeitsproduktivität = Produktionswert / Fertigungsstunden, Maschinenproduktivität = Produktionswert /
Maschinenstunden, Materialproduktivität = Produktionswert / Materialkosten. Ausgabe: produktivitaet.json, .csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Produktivitaet"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
A = S["artikel"]
h1 = range(36, 42)


def reihen(sz, ms):
    Q, T, H = M["produktion"]["mengen"][sz], P["programm"][sz], P["stunden"][sz]
    out = []
    for a in range(len(A)):
        out.append({"brutto": [Q["brutto"][a][m] for m in ms], "gut": [Q["gut"][a][m] for m in ms],
                    "wert": [round(T["produktionswert"][a][m], 2) for m in ms],
                    "fs": [round(H["fertigung"][a][m], 1) for m in ms], "ms": [round(H["maschine"][a][m], 2) for m in ms],
                    "mat": [round(T["material"][a][m], 2) for m in ms]})
    return out


ist, plan = reihen("ist", range(24, 48)), reihen("plan", range(36, 48))
kz = {}
for key, w in (("alle", None), ("0", 0), ("1", 1)):
    kst = None if w is None else [k["id"] for k in S["kostenstellen"] if k["db_gruppe"] == "FERT" and k["werk"] == w]
    kz[key] = {sz: round(PA["personal_kz"](M, sz, h1, kst)["produktivitaet"], 5) for sz in ("ist", "plan", "vj")}
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"],
         "pg": [p["name"] for p in S["produktgruppen"]], "ag": [{"name": g["name"], "pg": g["pg"]} for g in S["artikelgruppen"]],
         "artikel": [[a["id"], a["name"], a["ag"], a["pg"], a["werk"]] for a in A],
         "ist": ist, "plan": plan, "produktivitaet": kz}
json.dump(daten, open(os.path.join(HIER, "produktivitaet.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
with open(os.path.join(HIER, "produktivitaet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Werk", "Produktgruppe", "Artikelgruppe", "Artikel", "Bezeichnung", "Jahr", "Monat",
                "Produktionsmenge_Stk", "Gutmenge_Stk", "Produktionswert_TEUR", "Fertigungsstunden", "Maschinenstunden",
                "Materialkosten_TEUR"])
    f = lambda v: str(v).replace(".", ",")
    for name, daten_sz, m0 in (("Ist", ist, 24), ("Plan", plan, 36)):
        for a, art in enumerate(A):
            r = daten_sz[a]
            for i in range(len(r["gut"])):
                m = m0 + i
                w.writerow([("Forecast" if m > 41 else "Ist") if name == "Ist" else "Plan", daten["werke"][art["werk"]],
                            daten["pg"][art["pg"]], daten["ag"][art["ag"]]["name"], art["id"], art["name"], 2024 + m // 12,
                            m % 12 + 1, r["brutto"][i], r["gut"][i], f(r["wert"][i]), f(r["fs"][i]), f(r["ms"][i]), f(r["mat"][i])])
# Kontrollsummen Januar–Juni
for name, d, idx in (("Ist 2027", ist, range(12, 18)), ("Plan 2027", plan, range(6)), ("Ist 2026", ist, range(6))):
    s = lambda k: sum(r[k][i] for r in d for i in idx)
    print(f"{name}: Menge {s('brutto'):,} / Gut {s('gut'):,} St. ({s('gut') / s('brutto') * 100:.2f} %), Wert {s('wert'):,.0f} T€, "
          f"FS {s('fs'):,.0f} h, MS {s('ms'):,.0f} h, Material {s('mat'):,.0f} T€ → AP {s('wert') * 1000 / s('fs'):.1f} €/h, "
          f"MP {s('wert') * 1000 / s('ms'):,.0f} €/h, MatP {s('wert') / s('mat'):.2f}")
print("Produktivität Fertigung:", kz)
