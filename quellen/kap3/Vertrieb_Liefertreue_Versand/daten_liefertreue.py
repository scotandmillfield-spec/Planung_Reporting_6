"""Daten für Abb. 3.120 „Vertrieb: Liefertreue Versand“ (Kap. 3.9, Cockpit Vertrieb).

Kundenaufträge des Basismodells (M["vertrieb"]["auftraege"], Produktgeschäft): je Region × Kundengruppe × Produktgruppe und
Liefermonat (Januar 2026 bis Juni 2027) gelieferte Aufträge, termintreue (Lieferung ≤ bestätigter Termin, Definition der
Liefertreue im Basismodell), wunschtermintreue, Σ Lieferzeit (Lieferung − Eingang), verspätete Aufträge und Σ Verzug;
dazu die verspäteten Aufträge Juli 2026 bis Juni 2027 und die am 30.06.2027 überfälligen offenen Aufträge als Einzelsätze.
Liefertreue Januar–Juni 2027 = 85,1 % (Basismodell). Ausgabe: liefertreue.json und liefertreue.csv.
"""
import csv
import datetime as dt
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Liefertreue_Versand"
G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
M = G["modell"]()
S = M["stamm"]
st = M["zeit"]["stichtag_tag"]
T0 = G["T0"]
mt = lambda t: ((T0 + dt.timedelta(days=t)).year - 2024) * 12 + (T0 + dt.timedelta(days=t)).month - 1
M0, NM = 24, 18
agg, spaet = {}, []
for nr, k, a, menge, betrag, ein, wunsch, best, lief, faellig, zahlung in M["vertrieb"]["auftraege"]["zeilen"]:
    kd, pg = S["kunden"][k], S["artikel"][a]["pg"]
    if lief <= st:
        i = mt(lief) - M0
        if 0 <= i < NM:
            z = agg.setdefault((kd["region"], kd["kg"], pg), [[0] * NM for _ in range(6)])
            z[0][i] += 1
            z[1][i] += 1 if lief <= best else 0
            z[2][i] += 1 if lief <= wunsch else 0
            z[3][i] += lief - ein
            if lief > best:
                z[4][i] += 1
                z[5][i] += lief - best
            if lief > best and i >= 6:
                spaet.append([nr, k, a, menge, round(betrag, 1), ein, wunsch, best, lief])
    elif ein <= st and best < st:
        spaet.append([nr, k, a, menge, round(betrag, 1), ein, wunsch, best, None])
zeilen = [[r, kg, pg, z] for (r, kg, pg), z in sorted(agg.items())]
spaet.sort(key=lambda x: (x[8] if x[8] is not None else st + 1, x[0]))
Z = G["ZIELE_2027"]
daten = {"rahmen": G["rahmen_daten"](STEM), "m0": M0, "stichtag": st, "ziel": {"liefertreue": Z["liefertreue"], "lieferzeit": Z["lieferzeit"]},
         "regionen": [x["name"] for x in S["regionen"]], "kundengruppen": [x["name"] for x in S["kundengruppen"]],
         "pg": [x["name"] for x in S["produktgruppen"]], "kunden": [[x["name"], x["region"], x["kg"]] for x in S["kunden"]],
         "artikel": [[x["id"], x["name"], x["pg"]] for x in S["artikel"]],
         # [region, kundengruppe, produktgruppe, [geliefert, termintreu, wunschtermintreu, Σ Lieferzeit Tage, verspätet, Σ Verzug Tage] × 18 Monate]
         "zeilen": zeilen,
         # verspätete Aufträge: [Auftrag, Kunde, Artikel, Menge, Betrag T€, Eingang, Wunschtermin, bestätigter Termin, Lieferung | None (offen)] – Tage seit 01.01.2024
         "spaet": spaet}
json.dump(daten, open(os.path.join(HIER, "liefertreue.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
d = lambda t: "" if t is None else (T0 + dt.timedelta(days=t)).strftime("%d.%m.%Y")
with open(os.path.join(HIER, "liefertreue.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Auftrag", "Kunde", "Region", "Kundengruppe", "Produktgruppe", "Artikel", "Menge", "Betrag_TEUR", "Auftragseingang", "Wunschtermin",
                "Bestaetigter_Termin", "Lieferdatum", "Lieferzeit_Tage", "Verzug_Tage"])
    for nr, k, a, menge, betrag, ein, wunsch, best, lief in spaet:
        kd, ar = S["kunden"][k], S["artikel"][a]
        w.writerow([nr, kd["name"], S["regionen"][kd["region"]]["name"], S["kundengruppen"][kd["kg"]]["name"], S["produktgruppen"][ar["pg"]]["name"],
                    f'{ar["id"]} {ar["name"]}', menge, str(betrag).replace(".", ","), d(ein), d(wunsch), d(best), d(lief) or "offen",
                    (lief - ein) if lief is not None else "", (lief if lief is not None else st) - best])
s = lambda n, a, b: sum(sum(z[3][n][a:b]) for z in zeilen)
print(f"Jan–Jun 2027: geliefert {s(0, 12, 18)}, Liefertreue {s(1, 12, 18) / s(0, 12, 18) * 100:.1f} % (VJ {s(1, 0, 6) / s(0, 0, 6) * 100:.1f} %), "
      f"Wunschtermintreue {s(2, 12, 18) / s(0, 12, 18) * 100:.1f} %, Ø Lieferzeit {s(3, 12, 18) / s(0, 12, 18):.1f} Tage, Ø Verzug {s(5, 12, 18) / s(4, 12, 18):.1f} Tage")
print(f"Einzelsätze verspätet {len(spaet)}, davon offen überfällig {sum(1 for x in spaet if x[8] is None)}")
