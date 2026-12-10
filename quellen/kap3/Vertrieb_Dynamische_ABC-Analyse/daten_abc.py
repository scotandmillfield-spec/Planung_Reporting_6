"""Daten für Abb. 3.111 „Vertrieb: Dynamische ABC-Analyse“ (Kap. 3.9, Cockpit Vertrieb).

Umsatz und DB I je Kunde × Artikel und Monat Januar–Juni 2027 (Ist) aus dem Bereichsmodul Vertrieb
(../_cockpit/bereich_vertrieb_a.py); Objektprojekte zählen als „Artikel“ (Projektnummer), damit die Summen dem
Start-Cockpit entsprechen (Umsatz 128,0 Mio. €, DB I 20,4 Mio. €). Kundenmerkmale Region und Verkäufer für die vier
Ranglisten (Artikel, Kunden, Regionen, Verkäufer). Die ABC-Klassen rechnet die Seite je Auswahl neu.
Ausgabe: abc.json und abc.csv.
"""
import csv
import json
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
STEM = "Vertrieb_Dynamische_ABC-Analyse"
V = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_vertrieb_a.py"))
G, M = V["G"], V["M"]()
S = M["stamm"]
H = V["hierarchie"]()
P = V["paare"]()

zeilen = []
for (k, a), werte in sorted(P["ist"].items()):
    u = [round(werte[m][2], 2) if m in werte else 0.0 for m in range(36, 42)]
    d = [round(V["db1"](werte[m]), 2) if m in werte else 0.0 for m in range(36, 42)]
    if any(u) or any(d):
        zeilen.append([k, a, u, d])

daten = {
    "rahmen": G["rahmen_daten"](STEM),
    "regionen": [r["name"] for r in S["regionen"]],
    "verkaeufer": [[v["name"], v["region"], v["gruppe"]] for v in S["verkaeufer"]],
    "kunden": [[k["name"], k["region"], k["verkaeufer"], S["kundengruppen"][k["kg"]]["name"]] for k in S["kunden"]],
    "artikel": [[x["id"], x["name"], H["produktgruppen"][x["pg"]]["name"]] for x in H["artikel"]],
    "zeilen": zeilen,          # [kunde, artikel, Umsatz Jan–Jun [6], DB I Jan–Jun [6]] in T€
}
json.dump(daten, open(os.path.join(HIER, "abc.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

with open(os.path.join(HIER, "abc.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh, delimiter=";", lineterminator="\r\n")
    w.writerow(["Kunde", "Region", "Verkaeufer", "Artikel", "Produktgruppe", "Monat_2027", "Umsatz_TEUR", "DB_I_TEUR"])
    for k, a, u, d in zeilen:
        kd, ar = S["kunden"][k], H["artikel"][a]
        for i in range(6):
            if u[i] or d[i]:
                w.writerow([kd["name"], S["regionen"][kd["region"]]["name"], S["verkaeufer"][kd["verkaeufer"]]["name"],
                            f'{ar["id"]} {ar["name"]}', H["produktgruppen"][ar["pg"]]["name"], i + 1,
                            str(u[i]).replace(".", ","), str(d[i]).replace(".", ",")])


def abc(werte):
    ges, kum, kl = sum(werte), 0.0, {"A": 0, "B": 0, "C": 0}
    for v in sorted(werte, reverse=True):
        kl["A" if kum < 0.8 * ges else "B" if kum < 0.95 * ges else "C"] += 1
        kum += v
    return kl


print(f"Paare {len(zeilen)}; Umsatz Jan–Jun {sum(sum(z[2]) for z in zeilen):.0f} T€, DB I {sum(sum(z[3]) for z in zeilen):.0f} T€; "
      f"Juni Umsatz {sum(z[2][5] for z in zeilen):.0f}, DB I {sum(z[3][5] for z in zeilen):.0f}")
for name, schluessel in (("Artikel", lambda z: z[1]), ("Kunden", lambda z: z[0]),
                         ("Regionen", lambda z: S["kunden"][z[0]]["region"]),
                         ("Verkäufer", lambda z: S["kunden"][z[0]]["verkaeufer"])):
    s = {}
    for z in zeilen:
        s[schluessel(z)] = s.get(schluessel(z), 0.0) + sum(z[2])
    top = max(s, key=s.get)
    print(f"  {name}: {len(s)} mit Umsatz, Klassen {abc(list(s.values()))}, größter Wert {s[top]:.0f} T€")
