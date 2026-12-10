"""Daten für Abb. 3.123 „Start-Cockpit des operativen Produktions-Controllings“ (Kap. 3.9, Cockpit Produktion).

Alle Werte aus dem Cockpit-Basismodell und dem Bereichsmodul Produktion (../_cockpit/bereich_produktion_a.py):
fünf Kernkennzahlen Januar–Juni 2027 (Gesamtanlageneffektivität, Anlagenauslastungsgrad, Produktivquote der
Fertigung, Produktionsfehlerquote, Termintreue der Fertigungsaufträge) je Werk für Ist, Plan (Termintreue: Ziel)
und Vorjahr sowie der DB I der Produktion (Business Units mit eigener Fertigung, ohne Objektprojekte) je Monat
2027 (Ist Januar–Juni, Forecast Juli–Dezember), Plan 2027 und Vorjahr 2026.
Werk Süd: Antriebstechnik (Business Units Möbelantriebe, Klappen- und Öffnungsantriebe; Kostenstelle 3500,
Montagelinie und Prüfstand Antriebe); Werk Nord: übrige Business Units, Kostenstellen 3100–3400, Anlagen A01–A14.
Ausgabe: start_produktion.json und start_produktion.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Start-Cockpit_des_operativen_Produktions-Controllings"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
PA = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_produktion_a.py"))
P = PA["produktion"](M)
S = M["stamm"]
D = M["finanzen"]["db"]
h1 = range(36, 42)
WERKE = ["Werk Nord", "Werk Süd"]

auswahl = {"alle": None, "0": 0, "1": 1}
kz = {}
for key, w in auswahl.items():
    anl = None if w is None else [i for i, a in enumerate(S["anlagen"]) if a["werk"] == w]
    kst = None if w is None else [k["id"] for k in S["kostenstellen"] if k["db_gruppe"] == "FERT" and k["werk"] == w]
    art = None if w is None else [i for i, a in enumerate(S["artikel"]) if a["werk"] == w]
    e = {}
    for sz in ("ist", "plan", "vj"):
        a = PA["anlagen_kz"](M, sz, h1, anl)
        e.setdefault("oee", {})[sz] = round(a["oee"], 5)
        e.setdefault("anlagenauslastung", {})[sz] = round(a["anlagenauslastung"], 5)
        e.setdefault("produktivquote", {})[sz] = round(PA["personal_kz"](M, sz, h1, kst)["produktivquote"], 5)
        e.setdefault("fehlerquote", {})[sz] = round(PA["fehlerquote"](M, sz, h1, art), 5)
    t_ist = PA["termintreue"](P, h1, art)
    t_vj = PA["termintreue"](P, range(24, 30), art)
    e["termintreue"] = {"ist": round(t_ist["quote"], 5), "plan": P["auftraege"]["ziel_termintreue"],
                        "vj": round(t_vj["quote"], 5), "anzahl": t_ist["anzahl"], "verzug": round(t_ist["verzug"], 2)}
    a = PA["anlagen_kz"](M, "ist", h1, anl)
    e["info"] = {"anlagen": len(anl) if anl else len(S["anlagen"]), "auslastungsgrad": round(a["auslastungsgrad"], 5)}
    kz[key] = e

# DB I der Produktion je Business Unit 0–4 und Monat 2027 (Ist/Forecast, Plan) und 2026 (Vorjahr), T€
def wert(sz, b, m):
    if sz == "hr":
        sz = "ist" if m <= 41 else "fc"
    elif sz == "vj":
        sz, m = "ist", m - 12
    return D[sz][b]["db1"][m] or 0.0


db1 = {sz: [[round(wert(sz, b, m), 1) for m in range(36, 48)] for b in range(5)] for sz in ("hr", "plan", "vj")}
bu = [{"name": b["name"], "werk": 1 if b["werk"] == "Werk Süd" else 0} for b in S["business_units"][:5]]
daten = {"rahmen": G["rahmen_daten"](STEM), "ist_bis": 5, "werke": WERKE, "bu": bu, "kz": kz, "db1": db1}
json.dump(daten, open(os.path.join(HIER, "start_produktion.json"), "w", encoding="utf-8"), ensure_ascii=False,
          separators=(",", ":"))

NAME = {"hr": "Ist/Forecast 2027", "plan": "Plan 2027", "vj": "Ist 2026"}
with open(os.path.join(HIER, "start_produktion.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Satzart", "Szenario", "Jahr", "Monat", "Art", "Werk", "Business_Unit", "Kennzahl", "Wert"])
    for sz in ("hr", "plan", "vj"):
        for i in range(12):
            art = ("Ist" if i <= 5 else "Forecast") if sz == "hr" else ("Plan" if sz == "plan" else "Ist")
            for b in range(5):
                w.writerow(["DB I", NAME[sz], 2026 if sz == "vj" else 2027, i + 1, art, WERKE[bu[b]["werk"]],
                            bu[b]["name"], "DB_I_TEUR", str(db1[sz][b][i]).replace(".", ",")])
    for key, e in kz.items():
        for k in ("oee", "anlagenauslastung", "produktivquote", "fehlerquote", "termintreue"):
            for sz, nm in (("ist", "Ist 2027"), ("plan", "Plan 2027" if k != "termintreue" else "Ziel 2027"),
                           ("vj", "Ist 2026")):
                w.writerow(["Kennzahl Jan–Jun", nm, 2026 if sz == "vj" else 2027, 6, "kumuliert",
                            "Unternehmen" if key == "alle" else WERKE[int(key)], "", k,
                            str(e[k][sz]).replace(".", ",")])

# Kontrollsummen
s = lambda sz, bs=range(5), ms=range(6): sum(db1[sz][b][i] for b in bs for i in ms)
print(f"DB I Produktion Jan–Jun 2027 {s('hr') / 1000:.2f} Mio. € (Plan {s('plan') / 1000:.2f}, VJ {s('vj') / 1000:.2f}); "
      f"Jahr Hochrechnung {s('hr', ms=range(12)) / 1000:.1f} (Plan {s('plan', ms=range(12)) / 1000:.1f}, "
      f"VJ {s('vj', ms=range(12)) / 1000:.1f})")
for key, e in kz.items():
    print(f"  {key:5s}", {k: [round(e[k][x] * 100, 1) for x in ('ist', 'plan', 'vj')] for k in
                          ("oee", "anlagenauslastung", "produktivquote", "fehlerquote", "termintreue")})
