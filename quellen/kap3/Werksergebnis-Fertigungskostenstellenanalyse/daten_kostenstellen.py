"""Daten für Abb. 3.127 „Werksergebnis/Fertigungskostenstellenanalyse“ (Kap. 3.9, Cockpit Produktion).

Je Fertigungskostenstelle (3100–3500) und Monat 2026–2027: Plankosten variabel/fix je Kostenart, Istkosten
(ab Juli 2027 Forecast), innerbetriebliche Leistungsverrechnung (Arbeitsvorbereitung, Qualitätssicherung,
Instandhaltung) und Bezugsgrößen (Belegungs-, Lauf-, Rüst-, Störzeit, Plankapazität) – aus dem Bereichsmodul
Produktion (../_cockpit/bereich_produktion_a.py) auf Basis der Kostenstellenrechnung des Cockpit-Modells.
Soll-, verrechnete Plankosten und Abweichungen rechnet die Seite (flexible Plankostenrechnung, Abb. 3.126).
Ausgabe: kostenstellen.json und kostenstellen.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Werksergebnis-Fertigungskostenstellenanalyse"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
MS = range(24, 48)                       # Januar 2026 … Dezember 2027
ARTEN = [("LO", "Löhne", "p"), ("GH", "Gehälter", "p"), ("SZ", "Sozialabgaben", "p"), ("LA", "Leiharbeit", "p"),
         ("EN", "Energie", "s"), ("BS", "Hilfs- und Betriebsstoffe", "s"), ("WZ", "Werkzeuge", "s"),
         ("IH", "Fremdinstandhaltung", "s"), ("AF", "Abschreibungen", "s"), ("MI", "Miete und Leasing", "s"),
         ("ih", "ILV Instandhaltung", "i"), ("qs", "ILV Qualitätssicherung", "i"), ("av", "ILV Arbeitsvorbereitung", "i")]
r1 = lambda v: round(v, 1)
kst = []
for k in P["kostenstellen"]:
    zeilen = []
    for ka, name, grp in ARTEN:
        if grp == "i":
            pv, pf = [0.0] * 24, [r1(k["ilv"]["plan"][ka][m]) for m in MS]
            ist = [r1(k["ilv"]["ist"][ka][m]) for m in MS]
        else:
            pl, it = k["kosten"]["plan"].get(ka), k["kosten"]["ist"].get(ka)
            pv = [r1(pl[m][0]) if pl else 0.0 for m in MS]
            pf = [r1(pl[m][1]) if pl else 0.0 for m in MS]
            ist = [r1(it[m][0] + it[m][1]) if it else 0.0 for m in MS]
        zeilen.append({"pv": pv, "pf": pf, "ist": ist})
    rest = set(k["kosten"]["ist"]) - {a[0] for a in ARTEN}
    assert not rest, rest
    bz = {f: {sz: [r1(k["bezug"][sz][f][m]) for m in MS] for sz in ("ist", "plan")}
          for f in ("belegung", "laufzeit", "ruestzeit", "stoerzeit", "plankap")}
    kst.append({"id": k["id"], "name": k["name"], "werk": k["werk"], "verantwortlich": k["verantwortlich"],
                "anlagen": len(k["anlagen"]), "zeilen": zeilen, "bezug": bz})
daten = {"rahmen": G["rahmen_daten"](STEM), "werke": ["Werk Nord", "Werk Süd"],
         "arten": [{"id": a, "name": n, "gruppe": g} for a, n, g in ARTEN], "kst": kst}
json.dump(daten, open(os.path.join(HIER, "kostenstellen.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))
with open(os.path.join(HIER, "kostenstellen.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Kostenstelle", "Bezeichnung", "Werk", "Jahr", "Monat", "Art", "Kostenart", "Plan_variabel_TEUR",
                "Plan_fix_TEUR", "Ist_TEUR", "Belegungszeit_Plan_h", "Belegungszeit_Ist_h"])
    f = lambda v: str(v).replace(".", ",")
    for k in kst:
        for i in range(24):
            for a, z in zip(ARTEN, k["zeilen"]):
                w.writerow([k["id"], k["name"], daten["werke"][k["werk"]], 2026 + i // 12, i % 12 + 1,
                            "Ist" if i < 18 else "Forecast", a[1], f(z["pv"][i]), f(z["pf"][i]), f(z["ist"][i]),
                            f(k["bezug"]["belegung"]["plan"][i]), f(k["bezug"]["belegung"]["ist"][i])])
# Kontrollsummen Januar–Juni 2027
h = range(12, 18)
for k in kst:
    plan = sum(z["pv"][i] + z["pf"][i] for z in k["zeilen"] for i in h)
    ist = sum(z["ist"][i] for z in k["zeilen"] for i in h)
    bg = [k["bezug"]["belegung"]["ist"][i] / k["bezug"]["belegung"]["plan"][i] for i in h]
    soll = sum(z["pf"][i] + z["pv"][i] * bg[j] for z in k["zeilen"] for j, i in enumerate(h))
    verr = sum((z["pf"][i] + z["pv"][i]) * bg[j] for z in k["zeilen"] for j, i in enumerate(h))
    bgs = sum(k["bezug"]["belegung"]["ist"][i] for i in h) / sum(k["bezug"]["belegung"]["plan"][i] for i in h)
    print(f"{k['id']} {k['name']:26s} Plan {plan:8,.0f} Soll {soll:8,.0f} Ist {ist:8,.0f} verrechnet {verr:8,.0f} | "
          f"BG {bgs * 100:5.1f} %  Verbrauchsabw. {(ist - soll) / soll * 100:+5.1f} %  Deckungsgrad {verr / ist * 100:5.1f} %")
