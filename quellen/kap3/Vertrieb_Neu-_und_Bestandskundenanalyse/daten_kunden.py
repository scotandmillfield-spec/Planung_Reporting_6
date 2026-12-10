"""Daten für Abb. 3.113 „Vertrieb: Neu- und Bestandskundenanalyse“ (Kap. 3.9, Cockpit Vertrieb).

Je Kunde aus dem Bereichsmodul Vertrieb (../_cockpit/bereich_vertrieb_a.py, Funktion kundenstatus): Status in den
zwölf Monaten Juli 2026 bis Juni 2027 (neu = Erstumsatz in den letzten 12 Monaten, aktiv = Umsatz in den letzten
3 Monaten, passiv = letzter Umsatz vor 3 bis 12 Monaten, verloren = länger als 12 Monate ohne Umsatz), Kunde seit,
letzter Umsatzmonat, Umsatz je Monat (Produkte und Projekte), Umsatz der zwölf Monate davor und seit Januar 2024.
Ausgabe: kunden.json und kunden.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Neu-_und_Bestandskundenanalyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
KS = V["kundenstatus"]()
CODE = {None: -1, "neu": 0, "aktiv": 1, "passiv": 2, "verloren": 3}
M0, M1 = 30, 41                      # Juli 2026 … Juni 2027

kunden = []
for k, s in zip(S["kunden"], KS):
    um = s["umsatz_monat"]
    kunden.append([k["name"], k["region"], k["kg"], s["kunde_seit"], s["letzter"] if s["letzter"] is not None else -99,
                   s["verloren_im"] if s["verloren_im"] is not None else -1,
                   [CODE[x] for x in s["status"][M0:M1 + 1]], [round(x, 1) for x in um[M0:M1 + 1]],
                   round(sum(um[M0 - 12:M0]), 1), round(sum(um), 1)])
daten = {"rahmen": G["rahmen_daten"](STEM), "m0": M0,
         "regionen": [r["name"] for r in S["regionen"]], "kundengruppen": [g["name"] for g in S["kundengruppen"]],
         "status": ["Neukunden", "aktive Bestandskunden", "passive Bestandskunden", "verlorene Kunden"],
         # [Name, Region, Kundengruppe, Kunde seit (Monatsindex, 0 = Jan 2024), letzter Umsatzmonat, verloren im Monat,
         #  Status Jul 2026–Jun 2027 (0 neu, 1 aktiv, 2 passiv, 3 verloren, −1 noch kein Kunde), Umsatz je Monat T€,
         #  Umsatz Jul 2025–Jun 2026, Umsatz seit Jan 2024]
         "kunden": kunden}
json.dump(daten, open(os.path.join(HIER, "kunden.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

NAME = {-1: "", 0: "Neukunde", 1: "aktiver Bestandskunde", 2: "passiver Bestandskunde", 3: "verlorener Kunde"}
mon = lambda i: f"{2024 + i // 12}-{i % 12 + 1:02d}"
with open(os.path.join(HIER, "kunden.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Kunde", "Region", "Kundengruppe", "Kunde_seit", "Letzter_Umsatz", "Status_2027_06",
                "Umsatz_2026_07_bis_2027_06_TEUR", "Umsatz_2025_07_bis_2026_06_TEUR", "Umsatz_seit_2024_TEUR"] +
               [f"Status_{mon(m)}" for m in range(M0, M1 + 1)])
    for k in kunden:
        w.writerow([k[0], S["regionen"][k[1]]["name"], S["kundengruppen"][k[2]]["name"], mon(k[3]),
                    mon(k[4]) if k[4] >= 0 else "", NAME[k[6][-1]], str(round(sum(k[7]), 1)).replace(".", ","),
                    str(k[8]).replace(".", ","), str(k[9]).replace(".", ",")] + [NAME[c] for c in k[6]])

for i, m in enumerate(range(M0, M1 + 1)):
    z = [sum(1 for k in kunden if k[6][i] == c) for c in range(4)]
    print(mon(m), "neu/aktiv/passiv/verloren:", z, "verloren im Monat:", sum(1 for k in kunden if k[5] == m))
print(f"Umsatz Jul 2026–Jun 2027 {sum(sum(k[7]) for k in kunden):.0f} T€, Juni 2027 {sum(k[7][-1] for k in kunden):.0f} T€, "
      f"davon Neukunden {sum(k[7][-1] for k in kunden if k[6][-1] == 0):.0f} T€")
