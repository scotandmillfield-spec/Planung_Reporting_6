"""Daten für Abb. 3.124 „Produktionsprogrammanalyse“ (Kap. 3.9, Cockpit Produktion).

Je Artikel Januar–Juni 2027 (Ist), Plan 2027 und Vorjahr (Januar–Juni 2026): Gutmenge, Fertigwarenbestand,
Gesamtleistung, Erlösschmälerungen, Kosten der Produktion (Material, Fremdleistung, Fertigung) zu Ist- und zu
kalkulatorischen Kosten (Gutmenge × Plan-Stückkosten des Jahres), DB I, MGK, FGK, DB II und Bestand zu variablen
Herstellkosten – aus dem Bereichsmodul Produktion (../_cockpit/bereich_produktion_a.py), das auf die
DB-Rechnung des Cockpit-Basismodells abgestimmt ist (Business Units mit eigener Fertigung, ohne Objektprojekte).
Ausgabe: produktionsprogramm.json und produktionsprogramm.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Produktionsprogrammanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
A = S["artikel"]
FELDER = ["gesamtleistung", "erloesschmaelerung", "material", "fremdleistung", "fertigung", "material_kalk",
          "fremdleistung_kalk", "fertigung_kalk", "db1", "mgk", "fgk", "db2"]
ZEIT = {"ist": ("ist", range(36, 42)), "plan": ("plan", range(36, 42)), "vj": ("ist", range(24, 30))}

zeilen = {}
for key, (sz, ms) in ZEIT.items():
    T, Q = P["programm"][sz], M["produktion"]["mengen"][sz]
    out = []
    for a in range(len(A)):
        w = [round(sum(T[f][a][m] for m in ms), 2) for f in FELDER]
        out.append([sum(Q["gut"][a][m] for m in ms), Q["bestand"][a][ms[-1]]] + w + [round(T["hk_bestand"][a][ms[-1]], 2)])
    zeilen[key] = out
daten = {
    "rahmen": G["rahmen_daten"](STEM),
    "werke": ["Werk Nord", "Werk Süd"],
    "pg": [{"name": p["name"], "bu": S["business_units"][p["bu"]]["name"]} for p in S["produktgruppen"]],
    "ag": [{"name": g["name"], "pg": g["pg"]} for g in S["artikelgruppen"]],
    "artikel": [[a["id"], a["name"], a["ag"], a["pg"], a["werk"]] for a in A],
    "felder": ["gut", "bestand"] + FELDER + ["hk_bestand"],
    "zeilen": zeilen,
}
json.dump(daten, open(os.path.join(HIER, "produktionsprogramm.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"ist": "Ist Jan–Jun 2027", "plan": "Plan Jan–Jun 2027", "vj": "Ist Jan–Jun 2026"}
with open(os.path.join(HIER, "produktionsprogramm.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Szenario", "Werk", "Business_Unit", "Produktgruppe", "Artikelgruppe", "Artikel", "Bezeichnung",
                "Gutmenge_Stk", "Bestand_Stk"] + [f + "_TEUR" for f in FELDER] + ["Bestand_HK_TEUR"])
    for key in ("ist", "plan", "vj"):
        for a, art in enumerate(A):
            z = zeilen[key][a]
            w.writerow([NAME[key], daten["werke"][art["werk"]], S["business_units"][art["bu"]]["name"],
                        S["produktgruppen"][art["pg"]]["name"], S["artikelgruppen"][art["ag"]]["name"], art["id"],
                        art["name"], z[0], z[1]] + [str(v).replace(".", ",") for v in z[2:]])

# Kontrollsummen
ix = {f: i for i, f in enumerate(daten["felder"])}
for key in ("ist", "plan", "vj"):
    s = lambda f: sum(z[ix[f]] for z in zeilen[key])
    kalk = s("material_kalk") + s("fremdleistung_kalk") + s("fertigung_kalk")
    ist = s("material") + s("fremdleistung") + s("fertigung")
    print(f"{key:4s} Gesamtleistung {s('gesamtleistung') / 1000:.2f} Mio. €, Erlösschm. {s('erloesschmaelerung') / 1000:.2f}, "
          f"Kosten kalk. {kalk / 1000:.2f} / Ist {ist / 1000:.2f} (ΔMat {(s('material') - s('material_kalk')) / 1000:+.2f}, "
          f"ΔFL {(s('fremdleistung') - s('fremdleistung_kalk')) / 1000:+.2f}, ΔFert {(s('fertigung') - s('fertigung_kalk')) / 1000:+.2f}), "
          f"DB I {s('db1') / 1000:.2f} = {s('db1') / s('gesamtleistung') * 100:.1f} %, MGK {s('mgk') / 1000:.2f}, "
          f"FGK {s('fgk') / 1000:.2f}, DB II {s('db2') / 1000:.2f}, Bestand HK {s('hk_bestand') / 1000:.2f}")
print("DB I Basismodell BU 0–4 Jan–Jun 2027:",
      round(sum(M["finanzen"]["db"]["ist"][b]["db1"][m] for b in range(5) for m in range(36, 42)) / 1000, 2))
for p in range(10):
    arts = [a for a in range(len(A)) if A[a]["pg"] == p]
    gl = sum(zeilen["ist"][a][ix["gesamtleistung"]] for a in arts); db = sum(zeilen["ist"][a][ix["db1"]] for a in arts)
    dm = sum(zeilen["ist"][a][ix["material"]] - zeilen["ist"][a][ix["material_kalk"]] for a in arts)
    print(f"  {S['produktgruppen'][p]['name']:26s} GL {gl:9,.0f}  DB I {db:8,.0f} = {db / gl * 100:5.1f} %  ΔMat {dm:+8,.0f}")
