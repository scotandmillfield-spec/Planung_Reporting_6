#!/usr/bin/env python3
"""Basismodell des BI-gestützten Controlling-Cockpits (Kap. 3.9, 6. Auflage, Abb. 3.79–3.177).

Ein (namenloses) Industrieunternehmen – Hersteller von Antriebs- und Beschlagsystemen für Küche, Bad, Wohnen
und Objektausstattung – mit drei Geschäftsbereichen (Antriebstechnik, Lineartechnik, Service) und sechs Business
Units. Alle Cockpitseiten holen ihre Daten aus diesem Modell; so stimmen Kennzahlen, Tabellen und Seiten überein.

Aufruf in einem daten_*.py:
    import os, runpy
    HIER = os.path.dirname(os.path.abspath(__file__))
    G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "cockpit_modell.py"))
    M = G["modell"]()                      # dict, deterministisch (fester Seed)
    # Hilfsfunktionen aus demselben Modul: G["summe"], G["kum"], G["db_schema"], G["kennzahlen"], …

Direkt aufgerufen (python3 cockpit_modell.py) gibt es die Kontrollsummen und die Anker-Werte aus.

Zeit: Monate Januar 2024 bis Dezember 2027 (Index 0 … 47). Ist bis Juni 2027 (Index 41), Forecast Juli bis
Dezember 2027, Plan je Jahr 2024–2027, Vorjahr = Ist des Vorjahres. Geld in Tsd. € (T€), sofern nicht anders
angegeben. Beschreibung der Felder, Formeln und Wirkungsrichtungen: README.md im selben Ordner.
"""
import datetime as dt
import math
import random

SEED = 3909
VERSION = "1.0"
STICHTAG = dt.date(2027, 6, 30)
JAHRE = (2024, 2025, 2026, 2027)
N = 48                     # Monate Jan 2024 … Dez 2027
IST = 42                   # Ist-Monate: Index 0 … 41 (Jan 2024 … Jun 2027)
T0 = dt.date(2024, 1, 1)   # Tag 0 für Datumsangaben (Tage seit 01.01.2024)
MON_KURZ = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]
MON_LANG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober",
            "November", "Dezember"]


# =====================================================================================================
# Zeit und Zufall
# =====================================================================================================
def rng(name):
    """Eigener Zufallsgenerator je Modellteil: Änderungen an einem Teil verschieben die anderen nicht."""
    return random.Random(f"{SEED}/{name}")


def mi(jahr, monat):
    """Monatsindex (0 = Jan 2024). Vorlaufmonate 2023 ergeben negative Indizes."""
    return (jahr - 2024) * 12 + monat - 1


def jm(i):
    return 2024 + i // 12, i % 12 + 1


def tag(d):
    return (d - T0).days


def datum(t):
    return T0 + dt.timedelta(days=t)


def monat_von_tag(t):
    d = datum(t)
    return (d.year - 2024) * 12 + d.month - 1


def monatserster(i):
    j, m = jm(i)
    return dt.date(j, m, 1)


def monatsende(i):
    j, m = jm(i)
    return dt.date(j + m // 12, m % 12 + 1, 1) - dt.timedelta(days=1)


def kalendertage(i):
    return monatsende(i).day


def _ostern(j):
    a, b, c = j % 19, j // 100, j % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    monat = (h + l - 7 * m + 114) // 31
    return dt.date(j, monat, (h + l - 7 * m + 114) % 31 + 1)


_FT = {}


def feiertage(j):
    if j not in _FT:
        o = _ostern(j)
        tage = [dt.timedelta(days=x) for x in (-2, 1, 39, 50)]
        _FT[j] = {dt.date(j, 1, 1), dt.date(j, 5, 1), dt.date(j, 10, 3), dt.date(j, 12, 25), dt.date(j, 12, 26),
                  *[o + t for t in tage]}
    return _FT[j]


def arbeitstage(i):
    a, e = monatserster(i), monatsende(i)
    ft = feiertage(a.year)
    return sum(1 for k in range((e - a).days + 1)
               if (a + dt.timedelta(days=k)).weekday() < 5 and a + dt.timedelta(days=k) not in ft)


_ATL = {}


def arbeitstage_liste(i):
    if i in _ATL:
        return _ATL[i]
    a, e = monatserster(i), monatsende(i)
    ft = feiertage(a.year)
    _ATL[i] = [tag(a + dt.timedelta(days=k)) for k in range((e - a).days + 1)
               if (a + dt.timedelta(days=k)).weekday() < 5 and a + dt.timedelta(days=k) not in ft]
    return _ATL[i]


def r3(x):
    return round(x, 3)


# Saisonfigur des Umsatzes (Summe 12) und Wachstum der Mengen je Jahr
SAISON = [0.90, 0.96, 1.08, 1.01, 1.02, 1.07, 0.99, 0.86, 1.05, 1.07, 1.04, 0.95]

# Ziele der Umsatzentwicklung in T€ (Produkte + Projekte). Anker: Umsatz kum. Jan–Jun 2027 = 128,0 Mio. €,
# Umsatzwachstum 8,5 % gegenüber Vorjahr (Jan–Jun 2026 = 118,0 Mio. €).
UMSATZ_ZIEL = {
    ("ist", 2024): 221000, ("ist", 2025): 229500, ("ist", "2026H1"): 118000, ("ist", "2026H2"): 120000,
    ("ist", "2027H1"): 128000, ("fc", "2027H2"): 124500,
    ("plan", 2024): 226000, ("plan", 2025): 233000, ("plan", 2026): 244000,
    ("plan", "2027H1"): 132500, ("plan", "2027H2"): 132500,
}
# DB-I-Quote (DB I / Gesamtleistung) je Zeitraum; Anker Jan–Jun 2027: 21,0 / 132,0 Mio. € = 15,9 %
DB1_ZIEL = {
    ("ist", 2024): 0.188, ("ist", 2025): 0.192, ("ist", 2026): 0.190, ("ist", "2027H1"): 21000.0,
    ("fc", "2027H2"): 0.159,
    ("plan", 2024): 0.190, ("plan", 2025): 0.193, ("plan", 2026): 0.195, ("plan", 2027): 0.200,
}
GL_ZIEL_2027H1 = 132000.0          # Anker Gesamtleistung kum. Jan–Jun 2027
# Zielwerte 2027 für Kennzahlen ohne Plan-Szenario im Modell (gelten als „Plan“ dieser Kennzahlen)
ZIELE_2027 = {"liefertreue": 0.95, "lieferzeit": 15.0, "liefertreue_lieferanten": 0.90, "lieferzeit_lieferanten": 18.0,
              "saving_quote": 0.03, "projekte_db_quote": 0.12, "projekte_terminverzug": 0.0,
              "fluktuationsquote": 0.020, "austrittsquote": 0.040, "reklamationsquote": 0.0025}
ROI_ZIEL_2027H1 = 0.105            # Anker ROI (annualisiert) Jan–Jun 2027


# =====================================================================================================
# Stammdaten
# =====================================================================================================
GESCHAEFTSBEREICHE = [("AT", "Antriebstechnik"), ("LT", "Lineartechnik"), ("SV", "Service")]
BUSINESS_UNITS = [  # id, Name, Geschäftsbereich, Werk, Anteil am Produktumsatz
    ("AT-M", "Möbelantriebe", 0, "Werk Süd", 0.264),
    ("AT-K", "Klappen- und Öffnungsantriebe", 0, "Werk Süd", 0.154),
    ("LT-A", "Auszugssysteme", 1, "Werk Nord", 0.330),
    ("LT-H", "Hub- und Steuerungsmodule", 1, "Werk Nord", 0.154),
    ("SV-E", "Ersatzteile und Nachrüstung", 2, "Werk Nord", 0.098),
    ("SV-O", "Objektprojekte", 2, "", 0.0),
]
SEGMENTE = ["Küche", "Bad", "Wohnen", "Objekt", "Sonstige"]
# Produktgruppen: Name, BU, Segment, Kostenanteile (Material, Fremdleistung, Fertigung) am Ø Nettopreis (Plan),
# Fertigungszeiten je Stück in Minuten je Anlagengruppe (DG Druckguss, MB Mechanik, OF Oberfläche, ML Montage
# Lineartechnik, MA Montage Antriebstechnik, PS Prüfstand) und Personalzeit je Stück (Minuten)
PRODUKTGRUPPEN = [
    ("Tischantriebe", 0, 2, (0.37, 0.12, 0.21), {"DG": 0.8, "MB": 2.0, "MA": 6.0, "PS": 1.0}, 14.0),
    ("Bett- und Sesselantriebe", 0, 3, (0.37, 0.12, 0.21), {"DG": 0.7, "MB": 1.8, "MA": 5.5, "PS": 1.0}, 13.0),
    ("Klappenantriebe", 1, 0, (0.35, 0.13, 0.20), {"DG": 0.6, "MB": 1.5, "MA": 4.0, "PS": 0.8}, 10.0),
    ("Öffnungsantriebe", 1, 0, (0.35, 0.13, 0.20), {"DG": 0.4, "MB": 1.0, "MA": 3.0, "PS": 0.6}, 7.0),
    ("Schubkastenführungen", 2, 0, (0.37, 0.15, 0.19), {"MB": 0.6, "OF": 0.3, "ML": 0.8}, 1.6),
    ("Zinkdruckgussbeschläge", 2, 1, (0.39, 0.16, 0.19), {"DG": 0.5, "MB": 0.4, "OF": 0.4, "ML": 0.3}, 0.9),
    ("Linearmodule", 3, 3, (0.33, 0.15, 0.21), {"MB": 4.0, "OF": 1.0, "ML": 6.0}, 16.0),
    ("Steuerungsmodule", 3, 2, (0.33, 0.15, 0.21), {"ML": 3.0, "PS": 0.5}, 5.0),
    ("Ersatzteile", 4, 4, (0.27, 0.07, 0.15), {"MB": 0.5, "ML": 0.5, "MA": 0.5}, 1.5),
    ("Nachrüstsätze", 4, 4, (0.27, 0.07, 0.15), {"MB": 0.6, "ML": 0.6, "MA": 0.8}, 2.5),
]
# Artikelgruppen: Name, Produktgruppe, Artikel (Code, Name, Listenpreis 2027 in €)
ARTIKELGRUPPEN = [
    ("Hubsäulen", 0, [("AT10", "Hubsäule zweistufig", 145), ("AT11", "Hubsäule dreistufig", 189),
                      ("AT12", "Hubsäule kompakt", 119)]),
    ("Tischsteuerungen", 0, [("AT13", "Steuerbox Basis", 58), ("AT14", "Steuerbox Memory", 86),
                             ("AT15", "Handschalter mit Display", 39)]),
    ("Doppelantriebe", 1, [("AT20", "Doppelantrieb Standard", 129), ("AT21", "Doppelantrieb Pflege", 178),
                           ("AT22", "Doppelantrieb mit Akku", 215)]),
    ("Einzelantriebe", 1, [("AT23", "Sesselantrieb", 74), ("AT24", "Kopfteilantrieb", 69),
                           ("AT25", "Funk-Handsender", 32)]),
    ("Hochfrontklappen", 2, [("AT30", "Klappenantrieb leicht", 49), ("AT31", "Klappenantrieb schwer", 72),
                             ("AT32", "Faltklappenantrieb", 88)]),
    ("Liftsysteme", 2, [("AT33", "Oberschranklift", 165), ("AT34", "Arbeitsplattenlift", 239),
                        ("AT35", "Hängeschranklift", 198)]),
    ("Schubkastenöffner", 3, [("AT40", "Öffnungsantrieb Schubkasten", 36), ("AT41", "Öffnungsantrieb breit", 44),
                              ("AT42", "Sensortaster", 18)]),
    ("Türantriebe", 3, [("AT43", "Drehtürantrieb", 94), ("AT44", "Schiebetürantrieb", 128),
                        ("AT45", "Türdämpfer elektrisch", 27)]),
    ("Vollauszüge", 4, [("LT10", "Vollauszug 30 kg", 14.5), ("LT11", "Vollauszug 50 kg", 18.9),
                        ("LT12", "Vollauszug 70 kg", 24.8)]),
    ("Teilauszüge", 4, [("LT13", "Teilauszug 25 kg", 8.4), ("LT14", "Teilauszug mit Dämpfung", 11.2),
                        ("LT15", "Rollschubführung", 6.9)]),
    ("Scharniere", 5, [("LT30", "Topfscharnier 110°", 2.9), ("LT31", "Topfscharnier 165°", 4.6),
                       ("LT32", "Glastürscharnier", 7.8)]),
    ("Griffe und Verbinder", 5, [("LT33", "Bügelgriff", 6.5), ("LT34", "Muschelgriff", 4.2),
                                 ("LT35", "Möbelverbinder", 1.6)]),
    ("Linearachsen", 6, [("LT40", "Linearachse 300 mm", 210), ("LT41", "Linearachse 600 mm", 285),
                         ("LT42", "Teleskopachse", 340)]),
    ("Hubmodule", 6, [("LT43", "Hubmodul Waschtisch", 420), ("LT44", "Hubmodul WC", 380),
                      ("LT45", "Hubmodul Spiegelschrank", 260)]),
    ("Bussysteme", 7, [("LT20", "Steuerungsmodul Bussystem", 96), ("LT21", "Funkgateway", 64),
                       ("LT22", "App-Modul", 48)]),
    ("Sensorik", 7, [("LT23", "Kollisionssensor", 22), ("LT24", "Positionssensor", 28),
                     ("LT25", "Lastsensor", 35)]),
    ("Antriebsersatzteile", 8, [("SE10", "Motoreinheit", 48), ("SE11", "Getriebeeinheit", 39),
                                ("SE12", "Netzteil", 29)]),
    ("Beschlagersatzteile", 8, [("SE13", "Führungsschiene", 9.5), ("SE14", "Dämpfereinheit", 12.0),
                                ("SE15", "Scharnierarm", 3.8)]),
    ("Nachrüstsätze Küche", 9, [("SE20", "Nachrüstsatz Klappe", 62), ("SE21", "Nachrüstsatz Auszug", 38),
                                ("SE22", "Nachrüstsatz Öffner", 55)]),
    ("Nachrüstsätze Pflege", 9, [("SE23", "Nachrüstsatz Bett", 145), ("SE24", "Nachrüstsatz Sessel", 88),
                                 ("SE25", "Nachrüstsatz Waschtisch", 120)]),
]
KUNDENGRUPPEN = [  # Name, Anzahl Kunden, Größenfaktor, Rabatt-Spanne, Bonus-Spanne, Business Units (Sortiment)
    ("Möbelindustrie", 18, 1.6, (0.08, 0.16), (0.03, 0.05), (0, 2, 3)),
    ("Küchenindustrie", 16, 1.6, (0.08, 0.16), (0.03, 0.05), (1, 2)),
    ("Fachhandel", 36, 1.0, (0.04, 0.10), (0.02, 0.04), (0, 1, 2, 3, 4)),
    ("Objektkunden", 18, 0.8, (0.03, 0.08), (0.00, 0.015), (0, 3, 4)),
    ("Öffentliche Auftraggeber", 12, 0.6, (0.02, 0.05), (0.00, 0.00), (3, 4)),
]
LAENDER = [("DE", "Deutschland"), ("AT", "Österreich"), ("CH", "Schweiz")]
REGIONEN = [  # Kürzel, Name, Land, Niederlassung, Gewicht (Anzahl Kunden), Frachtsatz
    ("NO", "Nord", 0, 2, 12, 0.017), ("WE", "West", 0, 3, 18, 0.017), ("MI", "Mitte", 0, 4, 14, 0.016),
    ("OS", "Ost", 0, 5, 10, 0.018), ("SU", "Süd", 0, 6, 18, 0.016), ("AT", "Österreich", 1, 7, 10, 0.028),
    ("CH", "Schweiz", 2, 8, 18, 0.030),
]
STANDORTE = [  # Name, Art, Land
    ("Werk Nord", "Werk und Zentrale", 0), ("Werk Süd", "Werk", 0), ("NL Hamburg", "Niederlassung", 0),
    ("NL Köln", "Niederlassung", 0), ("NL Frankfurt", "Niederlassung", 0), ("NL Berlin", "Niederlassung", 0),
    ("NL München", "Niederlassung", 0), ("NL Wien", "Niederlassung", 1), ("NL Zürich", "Niederlassung", 2),
]
VERKAEUFER = [  # Name, Region, Gruppe
    ("Frau Brandt", 0, "Key Account"), ("Herr Tal", 0, "Gebietsverkauf"),
    ("Herr Seidel", 1, "Key Account"), ("Frau Haas", 1, "Gebietsverkauf"),
    ("Frau Roth", 2, "Key Account"), ("Herr Vogt", 2, "Gebietsverkauf"),
    ("Herr Lang", 3, "Key Account"), ("Frau Kern", 3, "Gebietsverkauf"),
    ("Frau Berger", 4, "Key Account"), ("Herr Krause", 4, "Gebietsverkauf"),
    ("Herr Moser", 5, "Key Account"), ("Frau Winkler", 5, "Gebietsverkauf"),
    ("Frau Keller", 6, "Key Account"), ("Herr Frei", 6, "Gebietsverkauf"),
]
# Anlagengruppen und Anlagen: Name, Gruppe, Kostenstelle, Werk, Anschaffung (Jahr, Monat), AK T€, ND Jahre,
# Schichtmodell (Schichten Mo–Fr), Leistung kW
ANLAGENGRUPPEN = [("DG", "Druckguss"), ("MB", "Mechanische Bearbeitung"), ("OF", "Oberflächentechnik"),
                  ("ML", "Montage Lineartechnik"), ("MA", "Montage Antriebstechnik"), ("PS", "Prüfstände")]
ANLAGEN = [
    ("Druckgießzelle 1", 0, "3100", 0, (2019, 3), 1180, 10, 3, 160),
    ("Druckgießzelle 2", 0, "3100", 0, (2020, 9), 1240, 10, 3, 160),
    ("Druckgießzelle 3", 0, "3100", 0, (2022, 4), 1390, 10, 3, 170),
    ("Druckgießzelle 4", 0, "3100", 0, (2025, 2), 1520, 10, 3, 150),
    ("Bearbeitungszentrum 1", 1, "3200", 0, (2018, 6), 640, 8, 3, 45),
    ("Bearbeitungszentrum 2", 1, "3200", 0, (2019, 11), 690, 8, 3, 45),
    ("Bearbeitungszentrum 3", 1, "3200", 0, (2021, 5), 720, 8, 3, 50),
    ("Bearbeitungszentrum 4", 1, "3200", 0, (2022, 10), 760, 8, 3, 50),
    ("Bearbeitungszentrum 5", 1, "3200", 0, (2024, 4), 810, 8, 3, 52),
    ("Bearbeitungszentrum 6", 1, "3200", 0, (2027, 3), 880, 8, 3, 55),
    ("Pulverbeschichtungsanlage", 2, "3300", 0, (2017, 8), 2150, 12, 3, 320),
    ("Gleitschleifanlage", 2, "3300", 0, (2023, 6), 420, 10, 3, 60),
    ("Montagelinie Auszüge", 3, "3400", 0, (2021, 1), 980, 10, 3, 35),
    ("Montagelinie Linearmodule", 3, "3400", 0, (2023, 9), 760, 10, 2, 30),
    ("Montagelinie Antriebe", 4, "3500", 1, (2020, 2), 1650, 10, 3, 40),
    ("Prüfstand Antriebe", 5, "3500", 1, (2024, 11), 540, 8, 3, 25),
]
# Kostenstellen: Nr, Name, Bereich (Personal), DB-Gruppe, Werk, Verantwortlich, FTE 06/2027, Satz T€/FTE und Jahr
# (Arbeitgeberkosten ohne Mehrarbeit), Anteil gewerblich, Anteil Teilzeit, variabler Anteil der Personalkosten,
# Sachkosten {Kostenart: (T€ p. a. Plan 2027, variabler Anteil)}
KOSTENSTELLEN = [
    ("1100", "Geschäftsleitung", "Verwaltung", "ZENT", 0, "Herr Albers", 3.0, 220, 0.0, 0.0, 0.0,
     {"MI": (420, 0), "VS": (340, 0), "BE": (120, 0), "RK": (40, 0), "KF": (40, 0), "SO": (120, 0)}),
    ("1200", "Finanzen und Controlling", "Verwaltung", "VW", 0, "Frau Dorn", 7.0, 80, 0.0, 0.3, 0.0,
     {"BE": (110, 0), "SO": (30, 0)}),
    ("1300", "Personal", "Verwaltung", "VW", 0, "Frau Petersen", 4.2, 70, 0.0, 0.4, 0.0, {"SO": (120, 0)}),
    ("1400", "IT", "Verwaltung", "VW", 0, "Herr Busch", 6.0, 82, 0.0, 0.1, 0.0, {"IT": (700, 0), "AF": (100, 0)}),
    ("2100", "Einkauf", "Einkauf", "MGK", 0, "Herr Maier", 10.3, 72, 0.0, 0.2, 0.0,
     {"RK": (30, 0), "IT": (20, 0), "SO": (20, 0)}),
    ("2200", "Lager und Versand Werk Nord", "Lager", "MGK", 0, "Herr Ludwig", 50.0, 46, 0.9, 0.1, 0.0,
     {"MI": (300, 0), "EN": (50, 0), "BS": (60, 0), "AF": (120, 0), "KF": (20, 0)}),
    ("2300", "Lager und Versand Werk Süd", "Lager", "MGK", 1, "Frau Engel", 35.0, 46, 0.9, 0.1, 0.0,
     {"MI": (220, 0), "EN": (35, 0), "BS": (40, 0), "AF": (90, 0)}),
    ("3100", "Druckguss", "Produktion", "FERT", 0, "Herr Gruber", 120.0, 54, 0.95, 0.05, 0.93,
     {"EN": (1400, 0.85), "BS": (200, 1.0), "WZ": (420, 0.7), "IH": (300, 0), "MI": (160, 0)}),
    ("3200", "Mechanische Bearbeitung", "Produktion", "FERT", 0, "Herr Wagner", 170.0, 55, 0.95, 0.05, 0.93,
     {"EN": (480, 0.85), "BS": (260, 1.0), "WZ": (560, 0.7), "IH": (260, 0), "MI": (180, 0)}),
    ("3300", "Oberflächentechnik", "Produktion", "FERT", 0, "Frau Simon", 70.0, 51, 0.95, 0.05, 0.93,
     {"EN": (600, 0.85), "BS": (380, 1.0), "IH": (120, 0), "MI": (80, 0)}),
    ("3400", "Montage Lineartechnik", "Produktion", "FERT", 0, "Herr Neumann", 210.0, 50, 0.95, 0.12, 0.93,
     {"EN": (110, 0.85), "BS": (140, 1.0), "WZ": (80, 0.7), "IH": (60, 0), "MI": (140, 0)}),
    ("3500", "Montage Antriebstechnik", "Produktion", "FERT", 1, "Frau Hartmann", 262.0, 50, 0.95, 0.12, 0.93,
     {"EN": (130, 0.85), "BS": (160, 1.0), "WZ": (90, 0.7), "IH": (70, 0), "MI": (480, 0)}),
    ("3600", "Arbeitsvorbereitung", "Produktion", "FGK", 0, "Herr Pohl", 22.0, 70, 0.3, 0.05, 0.0,
     {"IT": (50, 0)}),
    ("3700", "Qualitätssicherung", "Produktion", "FGK", 0, "Frau Lorenz", 30.0, 62, 0.5, 0.1, 0.0,
     {"BS": (30, 0), "AF": (50, 0), "SO": (20, 0)}),
    ("3800", "Instandhaltung", "Produktion", "FGK", 0, "Herr Brenner", 34.0, 60, 0.9, 0.0, 0.0,
     {"IH": (240, 0), "BS": (70, 0), "AF": (30, 0)}),
    ("4100", "Vertriebsinnendienst", "Vertrieb", "VT", 0, "Frau Sommer", 6.4, 62, 0.0, 0.35, 0.0,
     {"IT": (30, 0)}),
    ("4200", "Außendienst", "Vertrieb", "VT", 0, "Herr Seidel", 14.0, 96, 0.0, 0.0, 0.0,
     {"RK": (180, 0), "KF": (150, 0), "SO": (20, 0)}),
    ("4300", "Marketing", "Vertrieb", "VT", 0, "Frau Graf", 4.0, 70, 0.0, 0.25, 0.0,
     {"WE": (480, 0), "SO": (20, 0)}),
    ("5100", "Montageservice Objektprojekte", "Produktion", "PROJ", 0, "Herr Kaiser", 80.0, 56, 0.9, 0.0, 1.0,
     {"KF": (200, 1.0), "RK": (220, 1.0), "WZ": (50, 0)}),
    ("6100", "Entwicklung", "Sonstige", "ZENT", 0, "Frau Wolf", 16.4, 84, 0.0, 0.15, 0.0,
     {"SO": (160, 0), "BE": (60, 0), "AF": (50, 0)}),
]
KOSTENARTEN = [  # Kürzel, Name, Gruppe (GuV-Zuordnung)
    ("LO", "Löhne", "Personal"), ("GH", "Gehälter", "Personal"), ("SZ", "Sozialabgaben", "Personal"),
    ("LA", "Leiharbeit", "Sonstige"), ("EN", "Energie", "Material"), ("BS", "Hilfs- und Betriebsstoffe", "Material"),
    ("WZ", "Werkzeuge", "Material"), ("IH", "Fremdinstandhaltung", "Sonstige"), ("AF", "Abschreibungen", "AfA"),
    ("MI", "Miete und Leasing", "Sonstige"), ("IT", "EDV-Kosten", "Sonstige"), ("WE", "Werbung und Messen", "Sonstige"),
    ("RK", "Reisekosten", "Sonstige"), ("BE", "Beratung", "Sonstige"), ("VS", "Versicherungen", "Sonstige"),
    ("KF", "Kfz-Kosten", "Sonstige"), ("SO", "Sonstige Kosten", "Sonstige"),
]
KA = {k[0]: i for i, k in enumerate(KOSTENARTEN)}
WARENGRUPPEN = [("ME", "Metalle"), ("KU", "Kunststoffe"), ("EL", "Elektrokomponenten"), ("NT", "Normteile"),
                ("VP", "Verpackung"), ("FL", "Fremdleistungen"), ("HW", "Handelswaren")]
# Einkaufsartikel: Name, Warengruppe, Einheit, Preis 01/2024 (€ je Einheit), Preisverlauf (Kürzel), XYZ-Verhalten
EINKAUFSARTIKEL = [
    ("Zinklegierung", 0, "t", 2480.0, "zink", "X"), ("Stahlband", 0, "t", 1050.0, "stahl", "X"),
    ("Aluminiumprofil", 0, "m", 6.8, "alu", "Y"), ("Stahlrohr", 0, "m", 4.2, "stahl", "Y"),
    ("Messingteile", 0, "Stk", 0.42, "metall", "Z"),
    ("Polyamid-Granulat", 1, "kg", 3.1, "kunst", "X"), ("POM-Granulat", 1, "kg", 2.6, "kunst", "Y"),
    ("Kunststoffgehäuse", 1, "Stk", 1.9, "kunst", "X"), ("Dämpferkörper", 1, "Stk", 0.85, "kunst", "Y"),
    ("Gleichstrommotor klein", 2, "Stk", 11.5, "elek", "X"), ("Gleichstrommotor groß", 2, "Stk", 24.0, "elek", "X"),
    ("Steuerplatine", 2, "Stk", 9.8, "chip", "X"), ("Netzteil", 2, "Stk", 7.4, "elek", "Y"),
    ("Kabelsatz", 2, "Stk", 2.3, "kupfer", "Y"), ("Sensor", 2, "Stk", 3.6, "chip", "Z"),
    ("Akku-Pack", 2, "Stk", 18.5, "chip", "Z"), ("Funkmodul", 2, "Stk", 4.9, "chip", "Z"),
    ("Schrauben", 3, "Tsd. Stk", 14.0, "metall", "X"), ("Kugellager", 3, "Stk", 0.95, "stahl", "Y"),
    ("Federn", 3, "Stk", 0.12, "stahl", "Y"), ("Zahnräder", 3, "Stk", 0.68, "kunst", "Y"),
    ("Faltkarton", 4, "Stk", 0.55, "papier", "X"), ("Paletten", 4, "Stk", 11.0, "papier", "Z"),
    ("Stretchfolie", 4, "kg", 2.4, "kunst", "Y"),
    ("Lohnbeschichtung", 5, "Tsd. Stk", 95.0, "dienst", "Y"), ("Galvanik", 5, "Tsd. Stk", 120.0, "dienst", "Z"),
    ("Lohnfertigung Mechanik", 5, "h", 58.0, "dienst", "Y"), ("Montage-Subunternehmer", 5, "h", 52.0, "dienst", "Z"),
    ("Objektausstattung Zukauf", 6, "T€", 1000.0, "metall", "Z"),
]
# Materialmix je Produktgruppe: Anteile der Einkaufsartikel (Index) an den Materialeinzelkosten bzw. Fremdleistungen
MATERIALMIX = {
    0: {0: .10, 1: .06, 3: .06, 7: .10, 9: .30, 11: .14, 13: .06, 17: .04, 20: .06, 21: .05, 23: .03},
    1: {0: .10, 1: .06, 3: .07, 7: .10, 10: .30, 11: .12, 13: .06, 17: .04, 20: .06, 21: .06, 15: .03},
    2: {0: .14, 1: .08, 2: .06, 7: .12, 9: .28, 11: .12, 17: .05, 19: .05, 21: .07, 23: .03},
    3: {0: .10, 1: .06, 7: .14, 9: .30, 11: .14, 14: .08, 17: .05, 21: .08, 23: .05},
    4: {0: .08, 1: .44, 6: .10, 8: .12, 18: .10, 17: .05, 21: .08, 23: .03},
    5: {0: .62, 4: .08, 6: .06, 19: .08, 17: .06, 21: .07, 23: .03},
    6: {2: .28, 3: .08, 10: .24, 11: .12, 18: .10, 17: .06, 21: .08, 22: .04},
    7: {7: .18, 11: .38, 16: .18, 14: .12, 13: .06, 21: .08},
    8: {0: .16, 1: .14, 9: .20, 12: .14, 8: .10, 17: .08, 21: .10, 23: .08},
    9: {0: .12, 1: .10, 9: .18, 11: .10, 13: .10, 8: .12, 17: .10, 21: .10, 23: .08},
}
FREMDLEISTUNGSMIX = {  # Anteile Lohnbeschichtung, Galvanik, Lohnfertigung Mechanik
    0: {24: .30, 25: .15, 26: .55}, 1: {24: .30, 25: .15, 26: .55}, 2: {24: .45, 25: .15, 26: .40},
    3: {24: .40, 25: .20, 26: .40}, 4: {24: .55, 25: .30, 26: .15}, 5: {24: .45, 25: .45, 26: .10},
    6: {24: .35, 25: .10, 26: .55}, 7: {24: .20, 25: .10, 26: .70}, 8: {24: .40, 25: .30, 26: .30},
    9: {24: .40, 25: .20, 26: .40},
}
EINKAEUFER = [("Herr Maier", "Produktionsmaterial", (0, 3)), ("Frau Sippel", "Produktionsmaterial", (1, 4, 6)),
              ("Herr Schulz", "Zukaufteile", (2,)), ("Frau Dorn", "Zukaufteile", (2,)),
              ("Herr Ahrens", "Dienstleistungen", (5,)), ("Frau Lindner", "Dienstleistungen", (5,))]
LAGER = [("RHB-Lager Werk Nord", "Halle A", 0, "RHB"), ("RHB-Lager Werk Süd", "Halle B", 1, "RHB"),
         ("Fertigwarenlager Nord", "Halle C", 0, "FE"), ("Fertigwarenlager Süd", "Halle D", 1, "FE")]
GEBAEUDETYPEN = ["Klinik", "Pflegeheim", "Schule", "Wohnanlage", "Hotel", "Bürogebäude"]
# Objektprojekte: Nr, Name, Gebäudetyp, Niederlassung (Standort), Projektleiter, Auftragswert T€, Start Plan
# (Jahr, Monat), Dauer Plan (Monate), Kostenfaktor Ist/Plan, Verzug (Monate)
PROJEKTE = [
    ("P2401", "Pflegezentrum Am Stadtpark", 1, 3, "Herr Kaiser", 2850, (2024, 1), 9, 0.99, 0),
    ("P2402", "Klinik Nord, Bettenhaus B", 0, 2, "Frau Lenz", 5600, (2024, 3), 14, 1.03, 1),
    ("P2403", "Wohnanlage Hafenkante", 3, 2, "Herr Kaiser", 2100, (2024, 5), 8, 0.98, 0),
    ("P2404", "Seniorenresidenz Lindenhof", 1, 6, "Herr Ott", 3300, (2024, 7), 10, 1.01, 0),
    ("P2405", "Schulzentrum West", 2, 3, "Frau Lenz", 4200, (2024, 9), 12, 1.05, 1),
    ("P2501", "Hotel am Markt", 4, 7, "Herr Huber", 2700, (2025, 1), 9, 1.00, 0),
    ("P2502", "Klinik Süd, Station 3", 0, 6, "Herr Ott", 3900, (2025, 3), 11, 1.04, 1),
    ("P2503", "Bürohaus Mitte", 5, 4, "Frau Lenz", 1800, (2025, 5), 7, 0.97, 0),
    ("P2504", "Pflegeheim Sonnenhang", 1, 5, "Herr Kaiser", 3100, (2025, 6), 10, 1.02, 0),
    ("P2505", "Wohnquartier Feldmark", 3, 8, "Frau Meyer", 2400, (2025, 9), 9, 1.01, 1),
    ("P2601", "Klinikum Ost, Neubau", 0, 5, "Herr Ott", 6400, (2026, 1), 16, 1.07, 2),
    ("P2602", "Seniorenzentrum Talblick", 1, 3, "Frau Lenz", 2900, (2026, 3), 10, 1.02, 0),
    ("P2603", "Hotel Seeblick", 4, 8, "Frau Meyer", 2300, (2026, 5), 9, 1.06, 1),
    ("P2604", "Verwaltungsgebäude Kreishaus", 5, 4, "Herr Kaiser", 3600, (2026, 7), 12, 1.03, 1),
    ("P2605", "Schulcampus Nord", 2, 2, "Herr Brandl", 4800, (2026, 9), 14, 1.09, 2),
    ("P2701", "Pflegezentrum Rosengarten", 1, 6, "Herr Ott", 3400, (2027, 1), 11, 1.04, 1),
    ("P2702", "Ärztehaus am Ring", 0, 3, "Frau Lenz", 2200, (2027, 2), 8, 1.10, 1),
    ("P2703", "Wohnanlage Parkterrassen", 3, 7, "Herr Huber", 2600, (2027, 3), 10, 1.02, 0),
    ("P2704", "Klinik West, OP-Trakt", 0, 3, "Herr Brandl", 5200, (2027, 4), 15, 1.05, 1),
    ("P2705", "Hotel Altstadt", 4, 5, "Frau Meyer", 1900, (2027, 6), 8, 1.00, 0),
]
RISIKOKATEGORIEN = ["Zulieferrisiko", "Technologieerfahrung", "Schnittstellenintensität", "Projektkomplexität",
                    "Vertragsqualität", "Kundenbonität", "Länderrisiko"]


def stammdaten():
    """Stammdaten als Listen von dicts; Verweise zwischen Stammdaten und in den Fakten über den Listenindex."""
    S = {}
    S["geschaeftsbereiche"] = [{"id": k, "name": n} for k, n in GESCHAEFTSBEREICHE]
    S["business_units"] = [{"id": k, "name": n, "gb": g, "werk": w, "anteil_produktumsatz": a}
                           for k, n, g, w, a in BUSINESS_UNITS]
    S["segmente"] = [{"id": i, "name": n} for i, n in enumerate(SEGMENTE)]
    S["produktgruppen"] = [{"id": f"PG{i + 1:02d}", "name": n, "bu": bu, "segment": sg,
                            "kostenanteile": {"material": k[0], "fremdleistung": k[1], "fertigung": k[2]},
                            "fertigungszeit_min": z, "personalzeit_min": pz}
                           for i, (n, bu, sg, k, z, pz) in enumerate(PRODUKTGRUPPEN)]
    S["artikelgruppen"], S["artikel"] = [], []
    r = rng("artikel")
    for gi, (n, pg, arts) in enumerate(ARTIKELGRUPPEN):
        S["artikelgruppen"].append({"id": f"AG{gi + 1:02d}", "name": n, "pg": pg})
        pgd = PRODUKTGRUPPEN[pg]
        for code, an, lp in arts:
            km, kf, kv = pgd[3]
            f = 1 + r.uniform(-0.08, 0.08)
            S["artikel"].append({
                "id": code, "name": an, "ag": gi, "pg": pg, "bu": pgd[1], "segment": pgd[2], "listenpreis": lp,
                "_anteil": (km * f, kf * (1 + r.uniform(-0.1, 0.1)), kv * (1 + r.uniform(-0.08, 0.08))),
                "lager": 3 if pgd[1] in (0, 1) else 2, "werk": 1 if pgd[1] in (0, 1) else 0,
                "mindestbestand_tage": 12 + r.randint(0, 6), "hoechstbestand_tage": 45 + r.randint(0, 15),
                "losgroesse": int(round(max(50, 40000 / lp), -1)),
            })
    S["kundengruppen"] = [{"id": i, "name": k[0]} for i, k in enumerate(KUNDENGRUPPEN)]
    S["laender"] = [{"id": k, "name": n} for k, n in LAENDER]
    S["regionen"] = [{"id": k, "name": n, "land": l, "standort": s} for k, n, l, s, _, _ in REGIONEN]
    S["standorte"] = [{"id": i, "name": n, "art": a, "land": l} for i, (n, a, l) in enumerate(STANDORTE)]
    S["verkaeufer"] = [{"id": f"V{i + 1:02d}", "name": n, "region": rg, "gruppe": g,
                        "standort": REGIONEN[rg][3]} for i, (n, rg, g) in enumerate(VERKAEUFER)]
    S["kunden"] = _kunden()
    S["anlagengruppen"] = [{"id": k, "name": n} for k, n in ANLAGENGRUPPEN]
    S["anlagen"] = [{"id": f"A{i + 1:02d}", "name": n, "gruppe": g, "kst": k, "werk": w,
                     "anschaffung": f"{a[0]}-{a[1]:02d}", "ak": ak, "nd_jahre": nd, "schichten": sch, "kw": kw}
                    for i, (n, g, k, w, a, ak, nd, sch, kw) in enumerate(ANLAGEN)]
    S["kostenstellen"] = [{"id": k[0], "name": k[1], "bereich": k[2], "db_gruppe": k[3], "werk": k[4],
                           "verantwortlich": k[5]} for k in KOSTENSTELLEN]
    S["kostenarten"] = [{"id": k, "name": n, "gruppe": g} for k, n, g in KOSTENARTEN]
    S["warengruppen"] = [{"id": k, "name": n} for k, n in WARENGRUPPEN]
    S["einkaufsartikel"] = [{"id": f"E{i + 1:02d}", "name": n, "wg": wg, "einheit": e, "preis_2024": p,
                             "xyz_vorgabe": x} for i, (n, wg, e, p, _, x) in enumerate(EINKAUFSARTIKEL)]
    S["einkaeufer"] = [{"id": f"B{i + 1}", "name": n, "gruppe": g, "warengruppen": list(w)}
                       for i, (n, g, w) in enumerate(EINKAEUFER)]
    S["lieferanten"] = _lieferanten()
    S["lager"] = [{"id": f"L{i + 1}", "name": n, "halle": h, "werk": w, "art": a} for i, (n, h, w, a) in enumerate(LAGER)]
    S["gebaeudetypen"] = list(GEBAEUDETYPEN)
    S["risikokategorien"] = list(RISIKOKATEGORIEN)
    return S


def _kunden():
    r = rng("kunden")
    roh = []
    for g, (gn, anz, gf, rab, bon, bus) in enumerate(KUNDENGRUPPEN):
        for _ in range(anz):
            roh.append({"kg": g, "score": r.random() ** 0.7 * gf})
    roh.sort(key=lambda x: -x["score"])
    regionen = [i for i, x in enumerate(REGIONEN) for _ in range(x[4])]
    r.shuffle(regionen)
    kunden = []
    for rang, k in enumerate(roh):
        g = k["kg"]
        gn, anz, gf, (r0, r1), (b0, b1), bus = KUNDENGRUPPEN[g]
        gewicht = (rang + 1) ** -0.85
        ka = rang < 14 and g in (0, 1, 2)
        rg = regionen[rang]
        skonto = r.random() < (0.55 if g in (0, 1, 2) else 0.25)
        kunden.append({
            "kg": g, "region": rg, "land": REGIONEN[rg][2], "standort": REGIONEN[rg][3],
            "verkaeufer": 2 * rg + (0 if ka else 1), "typ": "Key Account" if ka else "Standard",
            "_gewicht": gewicht, "_bus": bus,
            "rabatt": round(r.uniform(r0, r1) + (0.03 if ka else 0), 3),
            "bonus": round(r.uniform(b0, b1) + (0.01 if ka and b1 > 0 else 0), 3),
            "skonto": 0.02 if skonto else 0.0, "zahlungsziel": 60 if ka else r.choice((30, 30, 45, 60)),
            "zahlungsverzug": max(0, r.gauss(6 if not skonto else 0, 7)) + (18 if r.random() < 0.08 else 0),
            "beginn": None, "ende": None,
        })
    # Neukunden (Erstkauf 2025–2027) und verlorene Kunden (letzter Umsatz 2025/2026), aus dem mittleren Feld
    mittel = list(range(30, 100))
    r.shuffle(mittel)
    neu = [(2025, 3), (2025, 7), (2025, 10), (2026, 1), (2026, 4), (2026, 6), (2026, 9), (2026, 11),
           (2027, 1), (2027, 2), (2027, 4), (2027, 5)]
    for k, (j, m) in zip(mittel[:12], neu):
        kunden[k]["beginn"] = mi(j, m)
    for k, (j, m) in zip(mittel[12:18], [(2025, 6), (2025, 11), (2026, 3), (2026, 8), (2026, 12), (2027, 2)]):
        kunden[k]["ende"] = mi(j, m)
    # Nummern nach Gewicht, Kunde 101 = größter Kunde
    for i, k in enumerate(kunden):
        k["id"] = f"K{101 + i}"
        k["name"] = f"Kunde {101 + i}"
    return kunden


def _lieferanten():
    r = rng("lieferanten")
    namen = []
    for wg in range(len(WARENGRUPPEN)):
        anz = {0: 6, 1: 5, 2: 7, 3: 4, 4: 3, 5: 5, 6: 2}[wg]
        for _ in range(anz):
            namen.append(wg)
    lief = []
    for i, wg in enumerate(namen):
        land = 0 if r.random() < 0.72 else (2 if r.random() < 0.75 else 1)
        lief.append({"id": f"L{201 + i}", "name": f"Lieferant {201 + i}", "wg": wg, "land": land,
                     "region": [0, 1, 2, 3, 4][r.randint(0, 4)] if land == 0 else (5 if land == 1 else 6),
                     "liefertreue": round(min(0.97, max(0.55, r.gauss(0.80, 0.09))), 3),
                     "lieferzeit": int(round(r.uniform(10, 28))), "reklamationsquote": round(r.uniform(0.002, 0.04), 4),
                     "skonto": 0.02 if r.random() < 0.6 else 0.0, "bonus": round(r.choice((0, 0.01, 0.02, 0.03, 0.04)), 2),
                     "zahlungsziel": r.choice((30, 30, 45, 60)), "einkaeufer": None})
    return lief


# =====================================================================================================
# Objektprojekte: Terminplan, Leistung (POC) und Fakturierung (Kosten folgen nach der Personalrechnung)
# =====================================================================================================
def _s_kurve(n):
    w = [math.sin(math.pi * (k + 0.5) / n) ** 1.2 + 0.15 for k in range(n)]
    s = sum(w)
    return [x / s for x in w]


def _projekte_terminplan(S):
    r = rng("projekte")
    kunden_obj = [i for i, k in enumerate(S["kunden"]) if k["kg"] in (3, 4)]
    P = []
    for pi_, (nr, name, gt, nl, pl, aw, (sj, sm), dauer, kf, verzug) in enumerate(PROJEKTE):
        start = mi(sj, sm)
        nachtrag = round(aw * r.choice((0, 0, 0.02, 0.04, 0.06)), 0)
        gesamt = aw + nachtrag
        plan_w = _s_kurve(dauer)
        ist_dauer = dauer + verzug
        ist_w = _s_kurve(ist_dauer)
        plan = [0.0] * N
        ist = [0.0] * N            # Ist bis Juni 2027, danach Forecast
        for k, w in enumerate(plan_w):
            if 0 <= start + k < N:
                plan[start + k] = aw * w
        for k, w in enumerate(ist_w):
            if 0 <= start + k < N:
                ist[start + k] = gesamt * w
        ende_plan, ende_fc = start + dauer - 1, start + ist_dauer - 1
        kunde = kunden_obj[(pi_ * 7) % len(kunden_obj)]
        P.append({"id": nr, "name": name, "gebaeudetyp": gt, "standort": nl, "projektleiter": pl, "kunde": kunde,
                  "auftragswert": aw, "nachtraege": nachtrag, "gesamtwert": gesamt,
                  "start": start, "ende_plan": ende_plan, "ende_fc": ende_fc,
                  "beginn_plan": tag(monatserster(start)) + 1, "beginn_ist": tag(monatserster(start)) + r.randint(0, 9),
                  "ende_plan_tag": tag(monatsende(ende_plan)) - r.randint(0, 6),
                  "_kf": kf, "_leistung_plan": plan, "_leistung": ist, "_r": r.random()})
        p = P[-1]
        p["ende_fc_tag"] = p["ende_plan_tag"] + verzug * 30 + r.randint(-6, 12)
        p["status"] = ("abgeschlossen" if ende_fc <= IST - 1 else "in Arbeit" if start <= IST - 1 else "geplant")
    # Fakturierung: Teilschlussrechnungen bei 30 / 60 / 90 % Fertigstellung, Schlussrechnung bei Abnahme;
    # Anzahlung 10 % bei Beginn (keine Umsatzerlöse, wird mit der Schlussrechnung verrechnet)
    for p in P:
        fakt, kum, grenzen, bisher = [0.0] * N, 0.0, [0.3, 0.6, 0.9], 0.0
        anz = [0.0] * N
        if 0 <= p["start"] < N:
            anz[p["start"]] = round(0.10 * p["auftragswert"], 1)
        for i in range(N):
            kum += p["_leistung"][i]
            fg = kum / p["gesamtwert"]
            while grenzen and fg >= grenzen[0] - 1e-9:
                fakt[i] += (grenzen[0] - bisher) * p["gesamtwert"]
                bisher = grenzen.pop(0)
            if i == p["ende_fc"]:
                fakt[i] += (1 - bisher) * p["gesamtwert"]
                bisher = 1.0
        p["_fakturierung"], p["_anzahlung"] = fakt, anz
    return P


# =====================================================================================================
# Vertrieb: Absatz und Umsatz je Kunde × Artikel × Monat (Ist, Plan, Forecast)
# =====================================================================================================
WACHSTUM = {  # Mengenniveau je Business Unit und Jahr (Jahresmitte), dazwischen linear
    0: (1.00, 1.04, 1.08, 1.17), 1: (1.00, 1.03, 1.06, 1.12), 2: (1.00, 1.02, 1.03, 1.05),
    3: (1.00, 1.05, 1.11, 1.24), 4: (1.00, 1.03, 1.07, 1.12),
}
PREISNIVEAU = {2023: 1 / 1.115, 2024: 1 / 1.09, 2025: 1 / 1.06, 2026: 1 / 1.035, 2027: 1.0}


def _niveau(bu, i):
    w = WACHSTUM[bu]
    x = (i + 0.5) / 12 - 0.5          # Jahresmitte 2024 = 0
    if x <= 0:
        return w[0] + (w[1] - w[0]) * x
    k = min(int(x), 2)
    return w[k] + (w[k + 1] - w[k]) * (x - k)


def _paare(S):
    """Welche Kunden welche Artikel beziehen; Grundumsatz je Paar (T€ je Monat, Niveau 2026)."""
    r = rng("paare")
    A, K = S["artikel"], S["kunden"]
    paare = []
    for ki, k in enumerate(K):
        moegl = [ai for ai, a in enumerate(A) if a["bu"] in k["_bus"]]
        n = min(len(moegl), (r.randint(10, 16) if k["typ"] == "Key Account" else r.randint(4, 10)))
        gew = [BUSINESS_UNITS[A[ai]["bu"]][4] * r.uniform(0.4, 1.6) for ai in moegl]
        wahl = []
        while len(wahl) < n:
            x = r.random() * sum(gew)
            for ai, g in zip(moegl, gew):
                x -= g
                if x <= 0:
                    break
            if ai not in wahl:
                wahl.append(ai)
                gew[moegl.index(ai)] = 0
        anteile = [r.uniform(0.3, 1.7) * BUSINESS_UNITS[A[ai]["bu"]][4] for ai in wahl]
        s = sum(anteile)
        for ai, a in zip(wahl, anteile):
            paare.append([ki, ai, k["_gewicht"] * a / s])
    # Business-Unit-Anteile auf die Zielwerte bringen
    for bu in range(5):
        ist = sum(p[2] for p in paare if A[p[1]]["bu"] == bu)
        ges = sum(p[2] for p in paare)
        f = BUSINESS_UNITS[bu][4] / (ist / ges)
        for p in paare:
            if A[p[1]]["bu"] == bu:
                p[2] *= f
    return paare


def _netto(S, ki, ai, jahr, sz):
    k, a = S["kunden"][ki], S["artikel"][ai]
    lp = a["listenpreis"] * PREISNIVEAU[jahr]
    rab = k["rabatt"] + (0.004 if (sz == "ist" and jahr == 2027 and k["typ"] == "Key Account") else 0)
    return lp, rab


def _absatz(S, P):
    """Zeilen [sz, m, kunde, artikel, menge, listenumsatz, rabatt, umsatz, skonto, bonus, fracht] in T€.
    sz: 'ist' (Monat −3 … 41, Vorlauf Okt–Dez 2023 mit negativem Index), 'plan' (0 … 47), 'fc' (42 … 47)."""
    A, K = S["artikel"], S["kunden"]
    paare = _paare(S)
    r = rng("absatz")
    roh = []    # [sz, m, ki, ai, menge_float]
    for ki, ai, g in paare:
        k, bu = K[ki], A[ai]["bu"]
        lp27 = A[ai]["listenpreis"] * (1 - k["rabatt"])
        q0 = g * 1000.0 / lp27     # Stück je Monat bei Gewicht g (wird kalibriert)
        trend = r.uniform(-0.04, 0.04)
        for m in range(-3, N):
            j = jm(m)[0]
            aktiv = (k["beginn"] is None or m >= k["beginn"]) and (k["ende"] is None or m <= k["ende"])
            basis = q0 * SAISON[m % 12] * _niveau(bu, m) * (1 + trend * (m - 24) / 24)
            if m < IST and aktiv:
                anlauf = 1.0 if k["beginn"] is None else min(1.0, 0.35 + 0.13 * (m - k["beginn"]))
                roh.append(["ist", m, ki, ai, basis * anlauf * math.exp(r.gauss(0, 0.11))])
            if m >= IST and (k["ende"] is None or k["ende"] >= IST):
                anlauf = 1.0 if k["beginn"] is None else min(1.0, 0.35 + 0.13 * (m - k["beginn"]))
                roh.append(["fc", m, ki, ai, basis * anlauf * math.exp(r.gauss(0, 0.05))])
            if m >= 0:
                im_plan = ((k["beginn"] is None or k["beginn"] <= mi(j - 1, 9)) and
                           (k["ende"] is None or k["ende"] >= mi(j, 1)))
                if im_plan:
                    roh.append(["plan", m, ki, ai, basis * math.exp(r.gauss(0, 0.04))])
    # Kalibrierung der Mengen je Zeitraum auf die Umsatzziele (abzüglich Projektumsatz)
    proj = [sum(p["_fakturierung"][i] for p in P) for i in range(N)]
    # Plan-Projektumsatz: vereinfachend Plan-Fakturierung = Plan-Leistung
    proj_plan = [sum(p["_leistung_plan"][i] for p in P) for i in range(N)]

    def zeitraum(sz, m):
        j = jm(m)[0]
        if m < 0:
            return None
        if sz == "ist" and j == 2026:
            return ("ist", "2026H1" if m < 30 else "2026H2")
        if sz == "ist" and j == 2027:
            return ("ist", "2027H1")
        if sz == "fc":
            return ("fc", "2027H2")
        if sz == "plan" and j == 2027:
            return ("plan", "2027H1" if m < 42 else "2027H2")
        return (sz, j)

    def monate(z):
        sz, x = z
        if isinstance(x, int):
            return range(mi(x, 1), mi(x, 12) + 1)
        j, h = int(x[:4]), x[4:]
        return range(mi(j, 1), mi(j, 6) + 1) if h == "H1" else range(mi(j, 7), mi(j, 12) + 1)

    summe = {}
    for z in roh:
        zr = zeitraum(z[0], z[1])
        if zr is None:
            continue
        lp, rab = _netto(S, z[2], z[3], jm(z[1])[0], z[0])
        summe[zr] = summe.get(zr, 0.0) + z[4] * lp * (1 - rab) / 1000
    faktor = {}
    for zr, ziel in UMSATZ_ZIEL.items():
        pz = sum((proj_plan if zr[0] == "plan" else proj)[i] for i in monate(zr))
        faktor[zr] = (ziel - pz) / summe[zr]
    zeilen = []
    for sz, m, ki, ai, q in roh:
        zr = zeitraum(sz, m)
        f = faktor[zr] if zr else faktor[("ist", 2024)] * 0.97
        menge = int(round(q * f))
        if menge <= 0:
            continue
        j = jm(m)[0]
        lp, rab = _netto(S, ki, ai, j, sz)
        k = K[ki]
        lu = menge * lp / 1000
        u = lu * (1 - rab)
        bonus = k["bonus"] + (0.004 if (sz == "ist" and j == 2027 and k["typ"] == "Key Account") else 0)
        fracht = REGIONEN[k["region"]][5] * (1.08 if (sz != "plan" and j == 2027) else 1.0)
        zeilen.append([sz, m, ki, ai, menge, r3(lu), r3(lu - u), r3(u), r3(u * k["skonto"]), r3(u * bonus),
                       r3(u * fracht)])
    return zeilen


# =====================================================================================================
# Produktion: Mengen je Artikel, Fertigwarenbestand, Qualität, Anlagenzeiten
# =====================================================================================================
AUSLASTUNG_ZIEL = 0.916      # Anker Auslastungsgrad (Belegungszeit / Plankapazität) Jan–Jun 2027
ANLAGENAUSLASTUNG_ZIEL = 0.589   # Anker Anlagenauslastungsgrad (Belegungszeit / Kalenderzeit) Jan–Jun 2027
OEE_ZIEL = 0.463             # Anker Gesamtanlageneffektivität Jan–Jun 2027
# Rüst- und Störzeit im Verhältnis zur Laufzeit, Leistungsgrad (relativ) – je Szenario/Jahr
ANLAGEN_PARAM = {2024: (0.25, 0.10, 0.99), 2025: (0.24, 0.10, 1.00), 2026: (0.24, 0.10, 1.00),
                 2027: (0.28, 0.17, 0.93), "plan": (0.26, 0.12, 0.96)}


def minuten(art):
    """Fertigungszeit je Stück (Minuten) je Anlagengruppe: Verteilung der Produktgruppe, Höhe nach dem
    Fertigungskostenanteil des Artikels (1 € variable Fertigungskosten je Minute zu Plankosten)."""
    z = PRODUKTGRUPPEN[art["pg"]][4]
    s = sum(z.values())
    gesamt = art["_anteil"][2] * art["listenpreis"] * 0.90
    return {g: gesamt * v / s for g, v in z.items()}


def _reichweite_tage(sz, m):
    if sz == "plan":
        return 24.0
    j, mo = jm(m)
    if j < 2027:
        return 24.0
    if m < IST:
        return 24.0 + 1.12 * mo
    return 30.7 - 0.45 * (mo - 6)


def _ausschuss(sz, m):
    """Ausschussquote, Quote 2. Wahl, Reklamationsquote (bezogen auf die Produktions- bzw. Absatzmenge)."""
    if sz == "plan":
        return 0.0060, 0.0040, 0.0025
    j = jm(m)[0]
    if sz == "fc":
        return 0.0075, 0.0042, 0.0028
    return {2024: 0.0072, 2025: 0.0070, 2026: 0.0074, 2027: 0.0085}[j], 0.0045, 0.0030 + (0.0002 if j == 2027 else 0)


def _produktion(S, zeilen):
    A = S["artikel"]
    nA = len(A)
    absatz = {sz: [[0] * N for _ in range(nA)] for sz in ("ist", "plan", "fc")}
    for z in zeilen:
        if z[1] >= 0:
            absatz[z[0]][z[3]][z[1]] += z[4]
    r = rng("produktion")
    prod = {}
    for sz in ("ist", "plan"):
        menge = {k: [[0] * N for _ in range(nA)] for k in ("absatz", "gut", "brutto", "ausschuss", "zweite_wahl",
                                                              "reklamation", "bestand")}
        for a in range(nA):
            ab = [absatz["ist"][a][m] if (sz == "ist" and m < IST) else
                  absatz["fc"][a][m] if sz == "ist" else absatz["plan"][a][m] for m in range(N)]
            szm = lambda m: ("ist" if m < IST else "fc") if sz == "ist" else "plan"
            bestand = _reichweite_tage(sz, 0) / 30.4 * ab[0]
            if sz == "plan":   # Plan startet mit dem Ist-Bestand des Vorjahresendes (vereinfachend Reichweite)
                bestand = 24.0 / 30.4 * ab[0]
            for m in range(N):
                nach = ab[m + 1] if m + 1 < N else ab[m]
                ziel = _reichweite_tage(szm(m), m) / 30.4 * nach * (1 + (r.uniform(-0.04, 0.04) if sz == "ist" else 0))
                gut = max(0, int(round(ab[m] + ziel - bestand)))
                bestand = bestand + gut - ab[m]
                aq, zq, rq = _ausschuss(szm(m), m)
                aq *= (1 + r.uniform(-0.3, 0.3)) if sz == "ist" else 1
                brutto = int(round(gut / (1 - aq - zq)))
                menge["absatz"][a][m] = ab[m]
                menge["gut"][a][m] = gut
                menge["brutto"][a][m] = brutto
                menge["ausschuss"][a][m] = int(round(brutto * aq))
                menge["zweite_wahl"][a][m] = brutto - gut - menge["ausschuss"][a][m]
                menge["reklamation"][a][m] = int(round(ab[m] * rq * (1 + (r.uniform(-0.4, 0.4) if sz == "ist" else 0))))
                menge["bestand"][a][m] = max(0, int(round(bestand)))
        prod[sz] = menge
    return absatz, prod


def _anlagen(S, prod):
    """Anlagenzeiten je Anlage und Monat (Stunden). Belegungszeit = Laufzeit + Rüstzeit + Störzeit;
    Plankapazität = Schichtkapazität − geplante Instandhaltung; Kalenderzeit = Tage × 24 h.
    Anlagen laufen erst ab dem Anschaffungsmonat (vorher Kapazität 0)."""
    A, AN = S["artikel"], S["anlagen"]
    nAN = len(AN)
    gruppen = [g for g, _ in ANLAGENGRUPPEN]
    r = rng("anlagen")
    ab_monat = [max(0, mi(*map(int, an["anschaffung"].split("-")))) for an in AN]
    aktiv = [[m >= ab_monat[ai] for m in range(N)] for ai in range(nAN)]
    gewicht = [r.uniform(0.85, 1.15) * (0.7 if AN[ai]["schichten"] == 2 else 1.0) for ai in range(nAN)]
    # Rohstunden je Anlagengruppe aus Bruttomengen × Fertigungszeit
    roh_g = {sz: [[0.0] * N for _ in gruppen] for sz in ("ist", "plan")}
    for sz in ("ist", "plan"):
        for a, art in enumerate(A):
            for g, mn in minuten(art).items():
                gi = gruppen.index(g)
                for m in range(N):
                    roh_g[sz][gi][m] += prod[sz]["brutto"][a][m] * mn / 60
    kal = [kalendertage(m) * 24 for m in range(N)]
    schicht = [[arbeitstage(m) * 8 * AN[ai]["schichten"] if aktiv[ai][m] else 0 for m in range(N)] for ai in range(nAN)]
    h1 = range(36, 42)
    # relative Zielauslastung der Gruppen (Belegung / Schichtkapazität), gemeinsam skaliert
    GRUPPEN_ZIEL = {0: 0.97, 1: 0.90, 2: 0.95, 3: 0.92, 4: 0.93, 5: 0.80}
    stoer_extra = {1: 1.9, 4: 1.6}           # Druckgießzelle 2, Bearbeitungszentrum 1: viele Störungen 2027
    erg = {}
    for sz in ("ist", "plan"):
        tab = [[None] * N for _ in range(nAN)]
        for ai, an in enumerate(AN):
            gi = an["gruppe"]
            for m in range(N):
                j = jm(m)[0]
                rp, sp, lg = ANLAGEN_PARAM["plan" if sz == "plan" else j]
                sp *= stoer_extra.get(ai, 1.0) if (sz == "ist" and j == 2027) else 1.0
                rp *= 1 + 0.15 * math.sin(ai + 1)
                mitglieder = [x for x in range(nAN) if AN[x]["gruppe"] == gi and aktiv[x][m]]
                anteil = gewicht[ai] / sum(gewicht[x] for x in mitglieder) if aktiv[ai][m] else 0.0
                tab[ai][m] = [roh_g[sz][gi][m] * anteil / lg, rp, sp, lg]
        erg[sz] = tab
    # Gruppenfaktoren: Verhältnis der Gruppen untereinander nach GRUPPEN_ZIEL (Ist Jan–Jun 2027)
    gf = {}
    for gi in range(len(gruppen)):
        mit = [ai for ai in range(nAN) if AN[ai]["gruppe"] == gi]
        bel = sum(erg["ist"][ai][m][0] * (1 + erg["ist"][ai][m][1] + erg["ist"][ai][m][2]) for ai in mit for m in h1)
        sk = sum(schicht[ai][m] for ai in mit for m in h1)
        gf[gi] = GRUPPEN_ZIEL[gi] * sk / bel
    bel_roh = sum(erg["ist"][ai][m][0] * gf[AN[ai]["gruppe"]] * (1 + erg["ist"][ai][m][1] + erg["ist"][ai][m][2])
                  for ai in range(nAN) for m in h1)
    k_bel = ANLAGENAUSLASTUNG_ZIEL * sum(kal[m] for m in h1) * nAN / bel_roh
    wartung_anteil = 1 - bel_roh * k_bel / AUSLASTUNG_ZIEL / sum(schicht[ai][m] for ai in range(nAN) for m in h1)
    for sz in ("ist", "plan"):
        for ai in range(nAN):
            for m in range(N):
                lauf_rel, rp, sp, lg = erg[sz][ai][m]
                lauf = lauf_rel * gf[AN[ai]["gruppe"]] * k_bel
                ruest, stoer = lauf * rp, lauf * sp
                pk = schicht[ai][m] * (1 - wartung_anteil)
                erg[sz][ai][m] = {"kalender": kal[m], "schicht": schicht[ai][m], "wartung": schicht[ai][m] - pk,
                                  "plankap": pk, "belegung": lauf + ruest + stoer, "laufzeit": lauf,
                                  "ruestzeit": ruest, "stoerzeit": stoer, "_lg": lg}
    qr = _qualitaetsrate(S, prod)
    lauf_h1 = sum(erg["ist"][ai][m]["laufzeit"] * qr["ist"][m] * erg["ist"][ai][m]["_lg"]
                  for ai in range(nAN) for m in h1)
    pk_h1 = sum(erg["ist"][ai][m]["plankap"] for ai in range(nAN) for m in h1)
    lg_niveau = OEE_ZIEL * pk_h1 / lauf_h1
    for sz in ("ist", "plan"):
        for ai in range(nAN):
            for m in range(N):
                z = erg[sz][ai][m]
                z["leistungsgrad"] = min(0.99, z.pop("_lg") * lg_niveau)
                z["sollzeit"] = z["laufzeit"] * z["leistungsgrad"]
                z["qualitaetsrate"] = qr[sz][m]
                z["leerzeit"] = max(0.0, z["plankap"] - z["belegung"])
                z["zusatzschichten"] = max(0.0, z["belegung"] - z["plankap"])
                z["stoerungen"] = int(round(z["stoerzeit"] / (5.5 + (ai % 4)))) if z["stoerzeit"] else 0
    return erg


def _qualitaetsrate(S, prod):
    return {sz: [sum(prod[sz]["gut"][a][m] for a in range(len(S["artikel"]))) /
                 max(1, sum(prod[sz]["brutto"][a][m] for a in range(len(S["artikel"])))) for m in range(N)]
            for sz in ("ist", "plan")}


# =====================================================================================================
# Personal: Einzelsätze, FTE, Stunden und Personalkosten je Kostenstelle und Monat
# =====================================================================================================
PRODUKTIVITAET_ZIEL = 0.683      # Anker: produktive Stunden / Sollstunden (Fertigung) Jan–Jun 2027
PRODUKTIVQUOTE_ZIEL = 0.721      # produktive Stunden / Ist-Stunden (Anwesenheit) Fertigung Jan–Jun 2027
KRANKENQUOTE_ZIEL = 0.065        # Krankheitsstunden / Sollstunden, Unternehmen Jan–Jun 2027
FREMDEINSATZ_ZIEL = {("ist", 2024): 0.130, ("ist", 2025): 0.140, ("ist", 2026): 0.155, ("ist", 2027): 0.165,
                     ("fc", 2027): 0.140, ("plan", 2024): 0.09, ("plan", 2025): 0.10, ("plan", 2026): 0.125,
                     ("plan", 2027): 0.130}
FTE_ZIEL_2027_06 = 1154.4        # FTE zum 30.06.2027
STUNDEN_TAG = 7.6
URLAUB = [0.05, 0.06, 0.07, 0.09, 0.08, 0.10, 0.18, 0.20, 0.09, 0.09, 0.05, 0.17]
KRANK = [0.080, 0.085, 0.070, 0.060, 0.050, 0.045, 0.040, 0.040, 0.050, 0.060, 0.070, 0.075]
MEHRARBEIT_W = [0.8, 0.9, 1.0, 1.05, 1.1, 1.15, 0.7, 0.6, 1.0, 1.05, 1.0, 0.7]
TARIF = {2023: 0.90, 2024: 0.92, 2025: 0.95, 2026: 0.975, 2027: 1.0}
LEIHARBEIT_SATZ = {2024: 33.0, 2025: 34.5, 2026: 36.0, 2027: 37.0}      # € je Stunde
BERUFE = {
    "Produktion": [("Maschinen- und Anlagenführer", "Produktion", 1), ("Gießereimechaniker", "Produktion", 2),
                   ("Zerspanungsmechaniker", "Produktion", 2), ("Verfahrensmechaniker", "Produktion", 2),
                   ("Montagehelfer", "Produktion", 1), ("Mechatroniker", "Produktion", 2),
                   ("Schichtführer", "Produktion", 3), ("Industriemeister", "Planung", 3)],
    "Montage": [("Monteur", "Montage", 2), ("Elektriker", "Montage", 2), ("Bauleiter", "Planung", 3)],
    "Lager": [("Fachkraft für Lagerlogistik", "Logistik", 2), ("Lagerhelfer", "Logistik", 1),
              ("Berufskraftfahrer", "Logistik", 2)],
    "Technik": [("Techniker", "Planung", 3), ("Qualitätsprüfer", "Qualität", 2), ("Ingenieur", "Entwicklung", 4),
                ("Instandhaltungsmechaniker", "Instandhaltung", 2)],
    "Kaufmännisch": [("Industriekaufmann/-frau", "Verwaltung", 2), ("Betriebswirt/-in", "Verwaltung", 4),
                     ("Einkäufer/-in", "Einkauf", 3), ("Vertriebsingenieur/-in", "Vertrieb", 4),
                     ("Informatiker/-in", "Verwaltung", 4)],
}
QUALI = ["", "angelernt", "Fachkraft", "Meister/Techniker", "Akademiker"]


def _beruf_liste(kst):
    if kst in ("3100", "3200", "3300", "3400", "3500"):
        return BERUFE["Produktion"]
    if kst == "5100":
        return BERUFE["Montage"]
    if kst in ("2200", "2300"):
        return BERUFE["Lager"]
    if kst in ("3600", "3700", "3800", "6100"):
        return BERUFE["Technik"]
    return BERUFE["Kaufmännisch"]


def _fte_pfad(ki, m, sz):
    """Ziel-FTE einer Kostenstelle im Monat m (Ist-Pfad; Plan = Ist-Pfad / 0,998)."""
    k = KOSTENSTELLEN[ki]
    ziel = k[6]
    direkt = k[3] in ("FERT", "MGK", "PROJ")
    stuetz = (0.975, 0.985, 0.99, 1.0, 1.006) if direkt else (0.985, 0.99, 0.995, 1.0, 1.0)
    x = (m + 1) / 6.0 - 1        # 0 = Ende Juni 2024 … 6 = Ende Juni 2027
    punkte = [(-1, stuetz[0]), (2, stuetz[1]), (4, stuetz[2]), (6, stuetz[3]), (7, stuetz[4])]
    for (x0, y0), (x1, y1) in zip(punkte, punkte[1:]):
        if x <= x1:
            f = y0 + (y1 - y0) * max(0.0, (x - x0) / (x1 - x0))
            break
    else:
        f = stuetz[4]
    return ziel * f / (0.998 if sz == "plan" else 1.0)


def _personal_einzelsaetze(S):
    r = rng("personal")
    MA = []

    def neu(ki, eintritt_tag, alter=None, befristet=None):
        k = KOSTENSTELLEN[ki]
        gewerblich = r.random() < k[8]
        azubi = r.random() < (0.07 if k[3] in ("FERT", "MGK") or k[0] in ("1200", "4100") else 0.0)
        teilzeit = (not azubi) and r.random() < k[9]
        fte = r.choice((0.5, 0.6, 0.75, 0.8)) if teilzeit else 1.0
        if alter is None:
            alter = (r.randint(16, 19) if azubi else int(min(63, max(18, r.gauss(36, 10)))))
        geb = datum(eintritt_tag).year - alter
        bl = _beruf_liste(k[0])
        if gewerblich:
            bl = [b for b in bl if b[2] <= 3 and b[1] not in ("Verwaltung", "Vertrieb", "Entwicklung")] or bl
        else:
            bl = [b for b in bl if b[2] >= 2] or bl
        beruf, taet, q = r.choice(bl)
        weiblich = r.random() < (0.22 if k[3] == "FERT" and k[0] not in ("3400", "3500") else
                                 0.38 if k[0] in ("3400", "3500") else 0.08 if k[3] == "PROJ" else
                                 0.18 if k[3] == "MGK" and k[0] != "2100" else 0.55)
        schicht = "Normal"
        if k[3] == "FERT":
            schicht = r.choices(("Früh", "Spät", "Nacht"), (0.40, 0.38, 0.22))[0]
        faktor = (0.55 if azubi else 1.0) * r.uniform(0.86, 1.14) * (1 + 0.04 * (q - 2))
        if befristet is None:
            befristet = (not azubi) and r.random() < (0.14 if k[3] in ("FERT", "MGK") else 0.06)
        MA.append({"id": f"M{10001 + len(MA)}", "kst": ki, "geschlecht": "w" if weiblich else "m",
                   "geburtsjahr": geb, "eintritt": eintritt_tag, "austritt": None, "austrittsgrund": None,
                   "typ": "Auszubildende" if azubi else ("gewerblich" if gewerblich else "angestellt"),
                   "vertrag": "Ausbildung" if azubi else ("befristet" if befristet else "unbefristet"),
                   "fte": fte, "beruf": "Auszubildende/-r " + beruf if azubi else beruf, "taetigkeit": taet,
                   "qualifikation": QUALI[1 if azubi else q], "schicht": schicht,
                   "jahreskosten": round(k[7] * faktor * fte, 2),        # T€ p. a., Niveau 2027 (Tarif 1,0)
                   "_befr_ende": eintritt_tag + r.randint(330, 720) if befristet else None})
        return MA[-1]

    # Anfangsbestand 01.01.2024
    for ki, k in enumerate(KOSTENSTELLEN):
        ziel = _fte_pfad(ki, -1, "ist")
        summe = 0.0
        while summe < ziel - 0.3:
            alter = int(min(64, max(19, r.gauss(42, 11))))
            zug = min(alter - 17, int(r.expovariate(1 / 10.0)))
            e = tag(dt.date(2023 - zug, r.randint(1, 12), 1))
            x = neu(ki, e, alter=alter + 0 if zug == 0 else alter, befristet=False if zug > 2 else None)
            x["geburtsjahr"] = 2024 - alter
            summe += x["fte"]
    # Monatsweise Austritte und Einstellungen bis Juni 2027
    QUOTE = {2024: 0.072, 2025: 0.076, 2026: 0.080, 2027: 0.070}
    for m in range(IST):
        j, mo = jm(m)
        a, e = tag(monatserster(m)), tag(monatsende(m))
        aktive = [x for x in MA if x["eintritt"] <= e and (x["austritt"] is None)]
        for x in aktive:
            alter = j - x["geburtsjahr"]
            if x["_befr_ende"] is not None and a <= x["_befr_ende"] <= e:
                if r.random() < 0.55:
                    x["austritt"], x["austrittsgrund"] = x["_befr_ende"], "Befristung"
                    continue
                x["vertrag"], x["_befr_ende"] = "unbefristet", None
            if x["vertrag"] == "Ausbildung" and e - x["eintritt"] > 3 * 365:
                x["vertrag"], x["typ"] = "unbefristet", "gewerblich" if KOSTENSTELLEN[x["kst"]][8] > 0.5 else "angestellt"
                x["beruf"] = x["beruf"].replace("Auszubildende/-r ", "")
                x["qualifikation"] = "Fachkraft"
            if alter >= 63 and r.random() < (0.06 if alter < 65 else 0.5):
                x["austritt"], x["austrittsgrund"] = r.randint(a, e), "Rente"
                continue
            p = QUOTE[j] / 12 * (1.6 if alter < 30 else 1.0 if alter < 50 else 0.6)
            if r.random() < p:
                x["austritt"] = r.randint(a, e)
                x["austrittsgrund"] = r.choices(("Kündigung Arbeitnehmer", "Kündigung Arbeitgeber", "Sonstige"),
                                                (0.62, 0.18, 0.20))[0]
        for ki, k in enumerate(KOSTENSTELLEN):
            ziel = _fte_pfad(ki, m, "ist")
            ist = sum(x["fte"] for x in MA if x["kst"] == ki and x["eintritt"] <= e and
                      (x["austritt"] is None or x["austritt"] > e))
            while ist < ziel - 0.3:
                x = neu(ki, r.choice(arbeitstage_liste(m)))
                ist += x["fte"]
    # FTE-Summe zum 30.06.2027 exakt auf den Zielwert (Feinanpassung bei den jüngsten Einstellungen)
    e = tag(STICHTAG)
    aktiv = [x for x in MA if x["austritt"] is None or x["austritt"] > e]
    diff = round(FTE_ZIEL_2027_06 - sum(x["fte"] for x in aktiv), 2)
    for x in sorted(aktiv, key=lambda x: -x["eintritt"]):
        if abs(diff) < 0.005:
            break
        neu_fte = min(1.0, max(0.5, round(x["fte"] + diff, 2)))
        diff = round(diff - (neu_fte - x["fte"]), 2)
        x["jahreskosten"] = round(x["jahreskosten"] / x["fte"] * neu_fte, 2)
        x["fte"] = neu_fte
    for x in MA:
        x.pop("_befr_ende")
    return MA


def _personal_monate(S, MA, E, P):
    """FTE, Köpfe, Stunden und Personalkosten je Kostenstelle × Monat für 'ist' (0 … 41), 'fc' (42 … 47)
    und 'plan' (0 … 47). Stunden in h, Kosten in T€."""
    nK = len(KOSTENSTELLEN)
    r = rng("personal-monate")
    direkt = [ki for ki, k in enumerate(KOSTENSTELLEN) if k[3] == "FERT"]
    proj = [ki for ki, k in enumerate(KOSTENSTELLEN) if k[3] == "PROJ"][0]
    erg = {}
    # Ist: aus den Einzelsätzen
    fte_ist = [[0.0] * N for _ in range(nK)]
    kopf_ist = [[0] * N for _ in range(nK)]
    kosten_basis = [[0.0] * N for _ in range(nK)]
    gew_anteil = [[0.0] * N for _ in range(nK)]
    for m in range(IST):
        e = tag(monatsende(m))
        for x in MA:
            if x["eintritt"] <= e and (x["austritt"] is None or x["austritt"] > e):
                fte_ist[x["kst"]][m] += x["fte"]
                kopf_ist[x["kst"]][m] += 1
                kosten_basis[x["kst"]][m] += x["jahreskosten"]
                if x["typ"] != "angestellt":
                    gew_anteil[x["kst"]][m] += x["jahreskosten"]
    for ki in range(nK):
        for m in range(N):
            if m >= IST:     # Forecast: FTE-Pfad, Kostensatz wie Juni 2027
                fte_ist[ki][m] = _fte_pfad(ki, m, "ist")
                q = kosten_basis[ki][IST - 1] / max(fte_ist[ki][IST - 1], 1e-9)
                kosten_basis[ki][m] = q * fte_ist[ki][m]
                gew_anteil[ki][m] = gew_anteil[ki][IST - 1] / max(kosten_basis[ki][IST - 1], 1e-9) * kosten_basis[ki][m]
                kopf_ist[ki][m] = int(round(kopf_ist[ki][IST - 1] * fte_ist[ki][m] / max(fte_ist[ki][IST - 1], 1e-9)))
    for sz in ("ist", "plan"):
        tab = []
        for ki, k in enumerate(KOSTENSTELLEN):
            zeilen = []
            for m in range(N):
                j, mo = jm(m)
                szm = "plan" if sz == "plan" else ("ist" if m < IST else "fc")
                if sz == "plan":
                    fte = _fte_pfad(ki, m, "plan")
                    kb = k[7] * fte
                    gw = kb * k[8]
                    kopf = int(round(fte / (1 - 0.4 * k[9])))
                else:
                    fte, kb, gw, kopf = fte_ist[ki][m], kosten_basis[ki][m], gew_anteil[ki][m], kopf_ist[ki][m]
                soll = fte * arbeitstage(m) * STUNDEN_TAG
                u = URLAUB[mo - 1] * (1.0 + 0.1 * math.sin(ki))
                kr = KRANK[mo - 1] * (1.18 if k[8] > 0.5 else 0.85) * (1 + (r.uniform(-0.12, 0.12) if sz == "ist" else 0))
                zeilen.append({"fte": fte, "kopf": kopf, "soll": soll, "urlaub": soll * u, "krank": soll * kr,
                               "sonstige": soll * 0.004, "_kb": kb, "_gw": gw, "_szm": szm})
            tab.append(zeilen)
        erg[sz] = tab
    # Krankenquote: Jahresniveaus, Ist Jan–Jun 2027 = 6,5 % (Unternehmen)
    NIVEAU_KRANK = {("ist", 2024): 0.82, ("ist", 2025): 0.84, ("ist", 2026): 0.86, ("fc", 2027): 0.92,
                    ("plan", 2024): 0.78, ("plan", 2025): 0.78, ("plan", 2026): 0.77, ("plan", 2027): 0.77}
    h1 = range(36, 42)
    s_kr = sum(erg["ist"][ki][m]["krank"] for ki in range(nK) for m in h1)
    s_so = sum(erg["ist"][ki][m]["soll"] for ki in range(nK) for m in h1)
    f27 = KRANKENQUOTE_ZIEL * s_so / s_kr
    for sz in ("ist", "plan"):
        for ki in range(nK):
            for m in range(N):
                z = erg[sz][ki][m]
                j = jm(m)[0]
                f = f27 if (z["_szm"] == "ist" and j == 2027) else f27 * NIVEAU_KRANK[(z["_szm"], j)]
                z["krank"] *= f
    # Mehrarbeit: Fertigung so, dass Ist-Stunden / Sollstunden (Jan–Jun 2027) = 68,3 / 72,1
    ziel_ist_soll = PRODUKTIVITAET_ZIEL / PRODUKTIVQUOTE_ZIEL
    abw = sum(erg["ist"][ki][m]["urlaub"] + erg["ist"][ki][m]["krank"] + erg["ist"][ki][m]["sonstige"]
              for ki in direkt for m in h1)
    sd = sum(erg["ist"][ki][m]["soll"] for ki in direkt for m in h1)
    w = sum(erg["ist"][ki][m]["soll"] * MEHRARBEIT_W[m % 12] for ki in direkt for m in h1)
    ma_niveau = (ziel_ist_soll * sd - sd + abw) / w
    NIVEAU_MA = {("ist", 2024): 0.80, ("ist", 2025): 0.85, ("ist", 2026): 0.90, ("fc", 2027): 0.75,
                 ("plan", 2024): 0.55, ("plan", 2025): 0.60, ("plan", 2026): 0.70, ("plan", 2027): 0.75}
    for sz in ("ist", "plan"):
        for ki, k in enumerate(KOSTENSTELLEN):
            for m in range(N):
                z = erg[sz][ki][m]
                j = jm(m)[0]
                niveau = ma_niveau * (1.0 if (z["_szm"] == "ist" and j == 2027) else NIVEAU_MA[(z["_szm"], j)])
                f_kst = 1.0 if ki in direkt else 0.85 if k[3] in ("MGK", "PROJ", "FGK") else 0.45
                z["mehrarbeit"] = z["soll"] * niveau * MEHRARBEIT_W[m % 12] * f_kst
                z["ist"] = z["soll"] - z["urlaub"] - z["krank"] - z["sonstige"] + z["mehrarbeit"]
    # Produktive Stunden: Fertigung (Produktivquote), Montageservice (Projektstunden)
    PQ = {("ist", 2024): 0.668, ("ist", 2025): 0.672, ("ist", 2026): 0.676, ("fc", 2027): 0.70,
          ("plan", 2024): 0.67, ("plan", 2025): 0.675, ("plan", 2026): 0.68, ("plan", 2027): 0.68}
    PQ_W = [0.98, 0.99, 1.0, 1.01, 1.01, 1.01, 0.99, 0.97, 1.0, 1.01, 1.0, 0.97]
    s_ist = sum(erg["ist"][ki][m]["ist"] for ki in direkt for m in h1)
    s_w = sum(erg["ist"][ki][m]["ist"] * PQ_W[m % 12] for ki in direkt for m in h1)
    pq27 = PRODUKTIVQUOTE_ZIEL * s_ist / s_w
    for sz in ("ist", "plan"):
        for ki, k in enumerate(KOSTENSTELLEN):
            for m in range(N):
                z = erg[sz][ki][m]
                j = jm(m)[0]
                if ki in direkt:
                    pq = (pq27 if (z["_szm"] == "ist" and j == 2027) else PQ[(z["_szm"], j)]) * PQ_W[m % 12]
                    z["produktiv"] = z["ist"] * pq
                    z["indirekt"] = z["ist"] * 0.062
                elif ki == proj:
                    pg = (0.707 if (z["_szm"] == "ist" and j == 2027) else 0.74 if z["_szm"] == "plan" else 0.725)
                    z["produktiv"] = z["soll"] * pg * PQ_W[m % 12]
                    z["indirekt"] = z["ist"] * 0.04
                else:
                    z["produktiv"], z["indirekt"] = 0.0, 0.0
    # Fremdpersonal (Leiharbeit): Fremdeinsatzquote = Fremdstunden / (Ist-Stunden + Fremdstunden), Unternehmen
    for sz in ("ist", "plan"):
        for j in JAHRE:
            for teil in ((0, 6), (6, 12)):
                ms = [mi(j, x + 1) for x in range(*teil)]
                szm = erg[sz][0][ms[0]]["_szm"]
                q = FREMDEINSATZ_ZIEL[(szm, j)]
                gesamt = sum(erg[sz][ki][m]["ist"] for ki in range(nK) for m in ms)
                fremd = q / (1 - q) * gesamt
                basis = {(ki, m): erg[sz][ki][m]["ist"] * (1.0 if ki in direkt else 0.5)
                         for ki, k in enumerate(KOSTENSTELLEN) if ki in direkt or k[3] == "MGK" and k[0] != "2100"
                         for m in ms}
                sb = sum(basis.values())
                for ki in range(nK):
                    for m in ms:
                        erg[sz][ki][m]["fremd"] = fremd * basis.get((ki, m), 0.0) / sb
    # Personalkosten (T€): Grundkosten mit Tarifniveau und Sonderzahlungen, Mehrarbeit (Zuschlag 25 %), Leiharbeit
    for sz in ("ist", "plan"):
        for ki, k in enumerate(KOSTENSTELLEN):
            for m in range(N):
                z = erg[sz][ki][m]
                j, mo = jm(m)
                tarif = TARIF[j]
                sonder = 1.3 if mo in (6, 11) else 1.0
                grund = z.pop("_kb") * tarif / 12.6 * sonder
                std_satz = k[7] * tarif * 1000 / 1650          # € je Stunde (Arbeitgeberkosten)
                mehr = z["mehrarbeit"] * std_satz * 1.25 / 1000
                gesamt = grund + mehr
                gw_anteil = z.pop("_gw") / max(1e-9, z["fte"] * k[7]) if sz == "ist" else k[8]
                gw_anteil = min(1.0, gw_anteil)
                brutto = gesamt / 1.21
                z["kosten_lohn"] = brutto * gw_anteil
                z["kosten_gehalt"] = brutto * (1 - gw_anteil)
                z["kosten_sozial"] = gesamt - brutto
                z["kosten_mehrarbeit"] = mehr
                z["kosten_leiharbeit"] = z["fremd"] * LEIHARBEIT_SATZ[j] / 1000
                z["personalkosten"] = gesamt
                z["szenario"] = z.pop("_szm")
    return erg


# =====================================================================================================
# Kostenstellenrechnung: Kosten je Kostenstelle × Kostenart × Monat (variabel / fix)
# =====================================================================================================
AFA_SONSTIGE = {"3100": 180, "3200": 60, "3300": 20, "3400": 40, "3500": 60}     # Formen, Vorrichtungen T€ p. a.
AFA_GEBAEUDE = {"3100": 150, "3200": 160, "3300": 70, "3400": 120, "2200": 60}      # Gebäude Werk Nord T€ p. a.
GEBAEUDE_2023 = 21500.0          # Buchwert Grundstück (6,0 Mio. €) und Gebäude Werk Nord zum 31.12.2023
PREIS_SACHKOSTEN = {2023: 0.91, 2024: 0.93, 2025: 0.955, 2026: 0.975, 2027: 1.0}
ENERGIEPREIS = {2024: 1.12, 2025: 1.04, 2026: 0.99, 2027: 1.04}
KST_GRUPPE = {"DG": "3100", "MB": "3200", "OF": "3300", "ML": "3400", "MA": "3500", "PS": "3500"}


def _afa_anlagen(S):
    """Abschreibungen der Anlagen je Monat (T€), linear ab Anschaffungsmonat über die Nutzungsdauer."""
    afa = [[0.0] * N for _ in S["anlagen"]]
    for ai, an in enumerate(S["anlagen"]):
        j, mo = map(int, an["anschaffung"].split("-"))
        a0, dauer = mi(j, mo), an["nd_jahre"] * 12
        for m in range(N):
            if a0 <= m < a0 + dauer:
                afa[ai][m] = an["ak"] / dauer
    return afa


def _kosten(S, PM, E, prod):
    """Zeilen [sz, m, kst, kostenart, variabel, fix] in T€; sz 'ist' (0 … 41), 'fc' (42 … 47), 'plan' (0 … 47)."""
    r = rng("kosten")
    AN = S["anlagen"]
    afa_an = _afa_anlagen(S)
    zeilen = []
    for sz in ("ist", "plan"):
        bel = {kst: [sum(E[sz][ai][m]["belegung"] for ai, an in enumerate(AN) if an["kst"] == kst) for m in range(N)]
               for kst in ("3100", "3200", "3300", "3400", "3500")}
        stoer = {kst: [sum(E[sz][ai][m]["stoerzeit"] for ai, an in enumerate(AN) if an["kst"] == kst) for m in range(N)]
                 for kst in bel}
        bel_plan = {kst: sum(E["plan"][ai][m]["belegung"] for ai, an in enumerate(AN) if an["kst"] == kst
                             for m in range(36, 48)) / 12 for kst in bel}
        st_plan = {kst: max(1.0, sum(E["plan"][ai][m]["stoerzeit"] for ai, an in enumerate(AN) if an["kst"] == kst
                                     for m in range(36, 48)) / 12) for kst in bel}
        for ki, k in enumerate(KOSTENSTELLEN):
            kst = k[0]
            for m in range(N):
                j, mo = jm(m)
                p = PM[sz][ki][m]
                szm = p["szenario"]
                out = []
                # Personal
                if k[3] == "FERT":
                    vq = k[10]
                    var_p = (p["personalkosten"] - p["kosten_mehrarbeit"]) * vq + p["kosten_mehrarbeit"]
                    anteil_var = var_p / max(p["personalkosten"], 1e-9)
                elif k[3] == "PROJ":
                    anteil_var = p["produktiv"] / max(p["soll"], 1e-9)
                else:
                    anteil_var = 0.0
                for ka, wert in (("LO", p["kosten_lohn"]), ("GH", p["kosten_gehalt"]), ("SZ", p["kosten_sozial"])):
                    if wert:
                        out.append((ka, wert * anteil_var, wert * (1 - anteil_var)))
                if p["kosten_leiharbeit"]:
                    v = k[3] == "FERT"
                    out.append(("LA", p["kosten_leiharbeit"] if v else 0.0, 0.0 if v else p["kosten_leiharbeit"]))
                # Sachkosten
                ps = PREIS_SACHKOSTEN[j] * (1.0 if szm == "plan" else 1.01 if j == 2027 else 1.0)
                for ka, (betrag, vq) in k[11].items():
                    if ka == "AF":
                        continue
                    monat = betrag / 12 * ps
                    if ka == "WE" and mo in (3, 9):
                        monat *= 2.4
                    elif ka == "WE":
                        monat *= 0.72
                    rausch = (1 + r.uniform(-0.08, 0.08)) if szm != "plan" else 1.0
                    treiber = 1.0
                    if kst in bel and ka in ("EN", "BS", "WZ"):
                        treiber = bel[kst][m] / max(bel_plan[kst], 1e-9)
                    if kst in bel and ka == "IH":
                        treiber = 0.5 + 0.5 * stoer[kst][m] / st_plan[kst]
                    if k[3] == "PROJ" and ka in ("KF", "RK"):
                        treiber = p["produktiv"] / max(1e-9, p["soll"] * 0.74)
                    if ka == "EN":
                        monat *= ENERGIEPREIS[j] if szm != "plan" else 1.0
                    if ka == "IH" and k[3] == "FGK":
                        treiber = 0.6 + 0.4 * sum(stoer[x][m] for x in stoer) / sum(st_plan.values())
                    var = monat * vq * treiber * rausch
                    fix = monat * (1 - vq) * rausch * (treiber if (ka == "IH") else 1.0)
                    out.append((ka, var, fix))
                # Abschreibungen: Anlagen dieser Kostenstelle plus sonstige Anlagegüter
                afa = sum(afa_an[ai][m] for ai, an in enumerate(AN) if an["kst"] == kst)
                afa += (k[11].get("AF", (0, 0))[0] + AFA_SONSTIGE.get(kst, 0) + AFA_GEBAEUDE.get(kst, 0)) / 12
                if afa:
                    out.append(("AF", 0.0, afa))
                tag_sz = "plan" if sz == "plan" else ("ist" if m < IST else "fc")
                for ka, v, f in out:
                    if abs(v) + abs(f) > 0:
                        zeilen.append([tag_sz, m, ki, KA[ka], r3(v), r3(f)])
    return zeilen


# =====================================================================================================
# Einkaufspreise, Stückkosten und Kalibrierung des DB I
# =====================================================================================================
ZINK = [2480, 2495, 2510, 2530, 2550, 2560, 2580, 2600, 2610, 2630, 2640, 2650,
        2640, 2620, 2650, 2680, 2700, 2720, 2750, 2760, 2740, 2730, 2720, 2710,
        2700, 2720, 2750, 2780, 2800, 2830, 2850, 2880, 2900, 2930, 2960, 3000,
        3150, 3320, 3480, 3640, 3700, 3820, 3780, 3720, 3660, 3600, 3550, 3500]     # Zinkpreis Börse €/t
ZINK_PLAN = {2024: 2500, 2025: 2700, 2026: 2760, 2027: 2980}
PREISKURVEN = {  # Niveau zur Jahresmitte 2024 … 2027 (relativ zu Jan 2024)
    "stahl": (1.00, 1.02, 1.04, 1.10), "alu": (1.00, 1.03, 1.06, 1.14), "metall": (1.00, 1.025, 1.05, 1.12),
    "kunst": (1.00, 1.02, 1.04, 1.08), "elek": (1.00, 0.98, 0.97, 0.99), "chip": (1.00, 0.95, 0.92, 0.94),
    "kupfer": (1.00, 1.03, 1.06, 1.15), "papier": (1.00, 1.03, 1.06, 1.09), "dienst": (1.00, 1.03, 1.06, 1.17),
}
SAVING = {2024: 0.025, 2025: 0.028, 2026: 0.031, 2027: 0.030}          # Einsparung ggü. Verhandlungsbasis
RAMPE_2027 = [0.55, 0.75, 0.95, 1.10, 1.25, 1.40]                     # Verlauf der Preissteigerung Jan–Jun 2027


def _index(kurve, m):
    w = PREISKURVEN[kurve]
    x = (m + 0.5) / 12 - 0.5
    if x <= 0:
        return w[0] + (w[1] - w[0]) * x
    k = min(int(x), 2)
    return w[k] + (w[k + 1] - w[k]) * (x - k)


def _preise_basis(S):
    """EK-Netto je Einkaufsartikel: 'ist' [e][m] (m 0 … 47; ab Juli 2027 Forecast), 'plan' [e][jahr]."""
    r = rng("preise")
    ist, plan = [], []
    for e, (n, wg, einh, p0, kurve, xyz) in enumerate(EINKAUFSARTIKEL):
        if kurve == "zink":
            reihe = [p0 * ZINK[m] / ZINK[0] for m in range(N)]
            pl = {j: p0 * ZINK_PLAN[j] / ZINK[0] for j in JAHRE}
        else:
            reihe = [p0 * _index(kurve, m) * (1 + r.uniform(-0.008, 0.008)) for m in range(N)]
            pl = {2024: p0 * 1.0, **{j: p0 * _index(kurve, mi(j - 1, 9)) * 1.02 for j in (2025, 2026, 2027)}}
        ist.append(reihe)
        plan.append(pl)
    return ist, plan


def _material_faktoren(f):
    """Faktor der Preise der übrigen Materialien (ohne Metalle und Fremdleistungen) je Monat."""
    ist = []
    for m in range(N):
        j, mo = jm(m)
        if j < 2027:
            ist.append(f[("ist", j)])
        elif m < IST:
            ist.append(f[("ist", 2026)] * (1 + f["g27"] * RAMPE_2027[mo - 1]))
        else:
            ist.append(f[("ist", 2026)] * (1 + f["g27"] * RAMPE_2027[-1]) * (1 + f["h27"]))
    plan = {j: f[("plan", j)] for j in JAHRE}
    return ist, plan


def _stueckkosten_teile(S, prod, K, preise):
    """Bestandteile der variablen Stückkosten je Gutstück (€): Material (bei Faktor 1), Fremdleistung, Fertigung.
    Ist/Forecast je Monat, Plan je Jahr (Plankalkulation)."""
    A = S["artikel"]
    nA = len(A)
    p_ist, p_plan = preise
    bom, flq = [], []
    for a, art in enumerate(A):
        km, kf, kv = art["_anteil"]
        np_ = art["listenpreis"] * 0.90
        bom.append({e: km * np_ * s / p_plan[e][2027] for e, s in MATERIALMIX[art["pg"]].items()})
        flq.append({e: kf * np_ * s / p_plan[e][2027] for e, s in FREMDLEISTUNGSMIX[art["pg"]].items()})
    # Fertigung: variable Kosten der Fertigungskostenstellen auf die Artikel (Bruttomenge × Fertigungszeit)
    kst_idx = {k[0]: i for i, k in enumerate(KOSTENSTELLEN)}
    var = {sz: {kst: [0.0] * N for kst in ("3100", "3200", "3300", "3400", "3500")} for sz in ("ist", "plan")}
    for z in K:
        kst = KOSTENSTELLEN[z[2]][0]
        if kst in var["ist"]:
            var["plan" if z[0] == "plan" else "ist"][kst][z[1]] += z[4]
    gew = {}
    for a, art in enumerate(A):
        for g, mn in minuten(art).items():
            gew.setdefault(KST_GRUPPE[g], []).append((a, mn))
    fert = {sz: [[0.0] * N for _ in range(nA)] for sz in ("ist", "plan")}
    for sz in ("ist", "plan"):
        for kst, liste in gew.items():
            for m in range(N):
                summe = sum(prod[sz]["brutto"][a][m] * mn for a, mn in liste)
                for a, mn in liste:
                    if summe:
                        fert[sz][a][m] += var[sz][kst][m] * prod[sz]["brutto"][a][m] * mn / summe * 1000
    out = {"mat_ist": [], "fl_ist": [], "fert_ist": [], "mat_plan": [], "fl_plan": [], "fert_plan": [], "fert_plan_m": [],
           "bom": bom, "flq": flq}
    for a in range(nA):
        mats, fls, ferts = [], [], []
        letzte = None
        for m in range(N):
            gut, brutto = prod["ist"]["gut"][a][m], prod["ist"]["brutto"][a][m]
            ausbeute = brutto / gut * 0.99 if gut else 1.0
            mats.append((sum(q * p_ist[e][m] for e, q in bom[a].items() if EINKAUFSARTIKEL[e][1] == 0) * ausbeute,
                         sum(q * p_ist[e][m] for e, q in bom[a].items() if EINKAUFSARTIKEL[e][1] != 0) * ausbeute))
            fls.append(sum(q * p_ist[e][m] for e, q in flq[a].items()) * ausbeute)
            if gut:
                letzte = fert["ist"][a][m] / gut
            ferts.append(letzte if letzte is not None else 0.0)
        # Rückwärts auffüllen, falls die ersten Monate ohne Produktion sind
        erste = next((x for x in ferts if x), 0.0)
        ferts = [x or erste for x in ferts]
        out["mat_ist"].append(mats)
        out["fl_ist"].append(fls)
        out["fert_ist"].append(ferts)
        mp, fp, vp = {}, {}, {}
        for j in JAHRE:
            ms = range(mi(j, 1), mi(j, 12) + 1)
            gut = sum(prod["plan"]["gut"][a][m] for m in ms)
            mp[j] = (sum(q * p_plan[e][j] for e, q in bom[a].items() if EINKAUFSARTIKEL[e][1] == 0),
                     sum(q * p_plan[e][j] for e, q in bom[a].items() if EINKAUFSARTIKEL[e][1] != 0))
            fp[j] = sum(q * p_plan[e][j] for e, q in flq[a].items())
            vp[j] = sum(fert["plan"][a][m] for m in ms) / gut if gut else 0.0
        out["mat_plan"].append(mp)
        out["fl_plan"].append(fp)
        out["fert_plan"].append(vp)
        pm, letzte = [], None
        for m in range(N):
            gut = prod["plan"]["gut"][a][m]
            if gut:
                letzte = fert["plan"][a][m] / gut
            pm.append(letzte if letzte is not None else vp[jm(m)[0]])
        out["fert_plan_m"].append(pm)
    return out


def _projektkosten(S, P, PM, K):
    """Projektkosten je Monat (T€): Montage (Stunden des Montageservice × Stundensatz), Material, Fremdleistung.
    Kostenfaktoren so, dass die DB-I-Quote der Projekte Jan–Jun 2027 = 4,7 % (Anker Projekte-Cockpit)."""
    ki = [i for i, k in enumerate(KOSTENSTELLEN) if k[3] == "PROJ"][0]
    var = {"ist": [0.0] * N, "plan": [0.0] * N}
    for z in K:
        if z[2] == ki:
            var["plan" if z[0] == "plan" else "ist"][z[1]] += z[4]
    std = {sz: [PM[sz][ki][m]["produktiv"] for m in range(N)] for sz in ("ist", "plan")}
    h1 = range(36, 42)
    L = sum(p["_leistung"][m] for p in P for m in h1)
    kfL = sum(p["_kf"] * p["_leistung"][m] for p in P for m in h1)
    kfg = (1 - 0.047) * L / (0.88 * kfL)
    for sz, key in (("ist", "_leistung"), ("plan", "_leistung_plan")):
        summe_l = [sum(p[key][m] for p in P) for m in range(N)]
        for p in P:
            mont, mat, fl, stunden = [0.0] * N, [0.0] * N, [0.0] * N, [0.0] * N
            for m in range(N):
                l = p[key][m]
                if not l:
                    continue
                anteil = l / summe_l[m]
                stunden[m] = std[sz][m] * anteil
                mont[m] = var[sz][m] * anteil
                gesamt = l * 0.88 * ((p["_kf"] * kfg) if sz == "ist" else 1.0)
                rest = max(0.12 * l, gesamt - mont[m])
                mat[m], fl[m] = rest * 0.55, rest * 0.45
            p["_kosten_" + sz] = {"montage": mont, "material": mat, "fremdleistung": fl, "stunden": stunden}
    return kfg


def _zeitraeume_db():
    """Zeiträume der DB-I-Kalibrierung: (Szenario der Zeilen, Monate, Zielschlüssel)."""
    z = []
    for j in (2024, 2025, 2026):
        z.append((("ist",), range(mi(j, 1), mi(j, 12) + 1), ("ist", j)))
    z.append((("ist",), range(36, 42), ("ist", "2027H1")))
    z.append((("fc",), range(42, 48), ("fc", "2027H2")))
    for j in JAHRE:
        z.append((("plan",), range(mi(j, 1), mi(j, 12) + 1), ("plan", j)))
    return z


def _ael(sz, m):
    """Andere aktivierte Eigenleistungen (T€ je Monat): Vorrichtungen und Formen aus eigener Fertigung."""
    if sz == "plan":
        return 60.0
    return 55.0 + 25.0 * (0.5 + 0.5 * math.sin(m * 1.7))


def _db_kalibrieren(S, zeilen, prod, P, T):
    """Materialpreisfaktoren je Zeitraum so, dass die DB-I-Quote (DB I / Gesamtleistung) den Zielen entspricht.
    Ist Jan–Jun 2027: DB I = 21,0 Mio. € bei Gesamtleistung 132,0 Mio. € (aktivierte Eigenleistungen als Rest)."""
    f = {}
    A = S["artikel"]
    nA = len(A)
    # Kennzahlen bei Faktor 1 je Zeitraum
    def kenn(szs, ms, gewicht):
        ms = set(ms)
        u = es = var = msold = 0.0
        for z in zeilen:
            if z[0] in szs and z[1] in ms:
                a, m, q = z[3], z[1], z[4]
                if z[0] == "plan":
                    j = jm(m)[0]
                    (mme, mnm), fl, fe = T["mat_plan"][a][j], T["fl_plan"][a][j], T["fert_plan"][a][j]
                else:
                    (mme, mnm), fl, fe = T["mat_ist"][a][m], T["fl_ist"][a][m], T["fert_ist"][a][m]
                u += z[7]
                es += z[8] + z[9] + z[10]
                var += q * (mme + mnm + fl + fe) / 1000
                msold += q * mnm / 1000 * gewicht(m)
        sz = "plan" if "plan" in szs else "ist"
        bv = mbv = 0.0
        for a in range(nA):
            for m in ms:
                d = prod[sz]["gut"][a][m] - prod[sz]["absatz"][a][m]
                if sz == "plan":
                    j = jm(m)[0]
                    c = sum(T["mat_plan"][a][j]) + T["fl_plan"][a][j] + T["fert_plan"][a][j]
                    cm = T["mat_plan"][a][j][1]
                else:
                    c = sum(T["mat_ist"][a][m]) + T["fl_ist"][a][m] + T["fert_ist"][a][m]
                    cm = T["mat_ist"][a][m][1]
                bv += d * c / 1000
                mbv += d * cm / 1000 * gewicht(m)
        key = "_leistung_plan" if sz == "plan" else "_leistung"
        kk = "_kosten_plan" if sz == "plan" else "_kosten_ist"
        pl = sum(p[key][m] for p in P for m in ms)
        pk = sum(p[kk][x][m] for p in P for m in ms for x in ("montage", "material", "fremdleistung"))
        ael = sum(_ael(sz, m) for m in ms)
        return {"u": u, "es": es, "var": var, "msold": msold, "bv": bv, "mbv": mbv, "pl": pl, "pk": pk, "ael": ael}
    eins = lambda m: 1.0
    for szs, ms, key in _zeitraeume_db():
        if key in (("ist", "2027H1"), ("fc", "2027H2")):
            continue
        k = kenn(szs, ms, eins)
        q = DB1_ZIEL[key]
        dbp = k["u"] - k["es"] - k["var"] + (k["pl"] - k["pk"]) + k["ael"]
        gl = k["u"] + k["bv"] + k["pl"] + k["ael"]
        f[key] = 1 + (dbp - q * gl) / (k["msold"] + q * k["mbv"])
    # Ist Jan–Jun 2027: Rampe relativ zum Niveau 2026; aktivierte Eigenleistungen = 132,0 − Umsatz − BV
    f26 = f[("ist", 2026)]
    w27 = lambda m: f26 * RAMPE_2027[m - 36]
    k = kenn(("ist",), range(36, 42), w27)
    k1 = kenn(("ist",), range(36, 42), lambda m: f26)       # Materialkosten auf Niveau 2026
    # DB I(g) = U − ES − var(f26) − g·Msold + PDB + (GL_Ziel − U_ges − BV(f26) − g·Mbv)
    u_ges = k["u"] + sum(p["_fakturierung"][m] for p in P for m in range(36, 42))
    bv_ue = sum(p["_leistung"][m] - p["_fakturierung"][m] for p in P for m in range(36, 42))
    var26 = k1["var"] + (f26 - 1) * k1["msold"] / f26
    bv26 = k1["bv"] + (f26 - 1) * k1["mbv"] / f26
    pdb = k["pl"] - k["pk"]
    db_ohne = k["u"] - k["es"] - var26 + pdb + (GL_ZIEL_2027H1 - u_ges - bv26 - bv_ue)
    g = (db_ohne - DB1_ZIEL[("ist", "2027H1")]) / (k["msold"] + k["mbv"])
    f["g27"] = g
    # Forecast Juli–Dezember 2027: Niveau Juni 2027 × (1 + h)
    basis = f26 * (1 + g * RAMPE_2027[-1])
    k = kenn(("fc",), range(42, 48), lambda m: basis)
    q = DB1_ZIEL[("fc", "2027H2")]
    var0 = k["var"] + (basis - 1) * k["msold"] / basis
    bv0 = k["bv"] + (basis - 1) * k["mbv"] / basis
    dbp = k["u"] - k["es"] - var0 + (k["pl"] - k["pk"]) + k["ael"]
    gl = k["u"] + bv0 + k["pl"] + k["ael"]
    f["h27"] = (dbp - q * gl) / (k["msold"] + q * k["mbv"])
    return f


def _kosten_zuordnen(S, zeilen, prod, P, T, f):
    """Variable Stückkosten mit Kalibrierfaktoren; hängt an jede Absatzzeile die Kosten an:
    [… , material, fremdleistung, fertigung, material_plan, fremdleistung_plan, fertigung_plan] in T€
    (…_plan = Ist-Menge zu Plan-Stückkosten des Jahres = kalkulatorische Kosten)."""
    fi, fp = _material_faktoren(f)
    A = S["artikel"]
    nA = len(A)
    stk = {"ist": [], "plan": [], "plan_m": []}
    for a in range(nA):
        stk["ist"].append([(T["mat_ist"][a][m][0] + T["mat_ist"][a][m][1] * fi[m], T["fl_ist"][a][m],
                            T["fert_ist"][a][m]) for m in range(N)])
        stk["plan"].append({j: (T["mat_plan"][a][j][0] + T["mat_plan"][a][j][1] * fp[j], T["fl_plan"][a][j],
                                T["fert_plan"][a][j]) for j in JAHRE})
        stk["plan_m"].append([(stk["plan"][a][jm(m)[0]][0], stk["plan"][a][jm(m)[0]][1], T["fert_plan_m"][a][m])
                              for m in range(N)])
    for z in zeilen:
        sz, m, a, q = z[0], z[1], z[3], z[4]
        j = jm(m)[0]
        pl = stk["plan"][a][max(j, 2024)]
        c = stk["plan_m"][a][m] if sz == "plan" else stk["ist"][a][max(m, 0)]
        z += [r3(q * c[0] / 1000), r3(q * c[1] / 1000), r3(q * c[2] / 1000),
              r3(q * pl[0] / 1000), r3(q * pl[1] / 1000), r3(q * pl[2] / 1000)]
    return stk, fi, fp


SPALTEN_ABSATZ = ["szenario", "monat", "kunde", "artikel", "menge", "listenumsatz", "rabatt", "umsatz", "skonto",
                  "bonus", "fracht", "material", "fremdleistung", "fertigung", "material_plan", "fremdleistung_plan",
                  "fertigung_plan"]
DB_ZEILEN = ["umsatz", "bestandsveraenderung", "aktivierte_eigenleistung", "gesamtleistung", "skonti", "boni",
             "ausgangsfrachten", "nettoleistung", "material", "fremdleistung", "rohertrag", "fertigung", "db1",
             "mgk", "fgk", "db2", "vtgk", "vwgk", "db3", "zentrale_kosten", "sonstige_ertraege", "betriebsergebnis"]


def _db_monate(S, zeilen, prod, P, stk, K, f_ael_2027, ertrag_2027=0.0):
    """Deckungsbeitragsrechnung (Gesamtkostenverfahren, Gesamtleistung als Basis) je Szenario, Business Unit
    (0–5, 6 = ohne BU/Zentrale) und Monat, in T€. Bestände zu variablen Herstellkosten des Monats bewertet, daher
    DB I (Gesamtleistung − variable Kosten der Produktion) = DB I (Umsatz − variable Kosten des Absatzes)."""
    A = S["artikel"]
    nB = 7
    leer = lambda: {zl: [0.0] * N for zl in DB_ZEILEN}
    D = {"ist": [leer() for _ in range(nB)], "fc": [leer() for _ in range(nB)], "plan": [leer() for _ in range(nB)]}
    for z in zeilen:
        sz, m = z[0], z[1]
        if m < 0:
            continue
        b = D[sz][A[z[3]]["bu"]]
        b["umsatz"][m] += z[7]
        b["skonti"][m] += z[8]
        b["boni"][m] += z[9]
        b["ausgangsfrachten"][m] += z[10]
        b["material"][m] += z[11]
        b["fremdleistung"][m] += z[12]
        b["fertigung"][m] += z[13]
    # Bestandsveränderung Fertigerzeugnisse: Menge × variable Herstellkosten, Kostenseite produktionsbezogen
    for a, art in enumerate(A):
        for m in range(N):
            for sz in ("ist", "plan"):
                szm = sz if sz == "plan" else ("ist" if m < IST else "fc")
                d = prod[sz]["gut"][a][m] - prod[sz]["absatz"][a][m]
                c = stk["plan_m"][a][m] if sz == "plan" else stk["ist"][a][m]
                b = D[szm][art["bu"]]
                b["bestandsveraenderung"][m] += d * sum(c) / 1000
                b["material"][m] += d * c[0] / 1000
                b["fremdleistung"][m] += d * c[1] / 1000
                b["fertigung"][m] += d * c[2] / 1000
    # Objektprojekte (BU 5): Umsatz = Fakturierung, Bestandsveränderung = Leistung − Fakturierung
    for p in P:
        for m in range(N):
            szm = "ist" if m < IST else "fc"
            b = D[szm][5]
            b["umsatz"][m] += p["_fakturierung"][m]
            b["bestandsveraenderung"][m] += p["_leistung"][m] - p["_fakturierung"][m]
            b["material"][m] += p["_kosten_ist"]["material"][m]
            b["fremdleistung"][m] += p["_kosten_ist"]["fremdleistung"][m]
            b["fertigung"][m] += p["_kosten_ist"]["montage"][m]
            bp = D["plan"][5]
            bp["umsatz"][m] += p["_leistung_plan"][m]
            bp["material"][m] += p["_kosten_plan"]["material"][m]
            bp["fremdleistung"][m] += p["_kosten_plan"]["fremdleistung"][m]
            bp["fertigung"][m] += p["_kosten_plan"]["montage"][m]
    r = rng("sonstige-ertraege")
    for m in range(N):
        szm = "ist" if m < IST else "fc"
        D[szm][6]["aktivierte_eigenleistung"][m] = f_ael_2027[m] if 36 <= m < IST else _ael(szm, m)
        D["plan"][6]["aktivierte_eigenleistung"][m] = _ael("plan", m)
        D[szm][6]["sonstige_ertraege"][m] = 30.0 + r.uniform(-12, 18) + (140.0 if m in (17, 33) else 0.0) + \
            (ertrag_2027 / 6 if 36 <= m < IST else 0.0)
        D["plan"][6]["sonstige_ertraege"][m] = 30.0
    # Gemeinkosten der Kostenstellen nach DB-Gruppen, Zuordnung auf die Business Units
    grp = {sz: {g: [0.0] * N for g in ("MGK", "FGK", "VT", "VW", "ZENT", "PROJFIX")} for sz in D}
    for z in K:
        sz, m, ki = z[0], z[1], z[2]
        g = KOSTENSTELLEN[ki][3]
        if g == "FERT":
            grp[sz]["FGK"][m] += z[5]
        elif g == "PROJ":
            grp[sz]["PROJFIX"][m] += z[5]
        else:
            grp[sz][g][m] += z[4] + z[5]
    for sz in D:
        for m in range(N):
            if (sz == "ist" and m >= IST) or (sz == "fc" and m < IST):
                continue
            B = D[sz]
            for b in range(6):
                B[b]["gesamtleistung"][m] = B[b]["umsatz"][m] + B[b]["bestandsveraenderung"][m]
            g6 = B[6]["aktivierte_eigenleistung"][m]
            B[6]["gesamtleistung"][m] = g6
            mat = [B[b]["material"][m] for b in range(6)]
            fert = [B[b]["fertigung"][m] if b != 5 else 0.0 for b in range(6)]
            ums = [B[b]["umsatz"][m] for b in range(6)]
            gl = [B[b]["gesamtleistung"][m] for b in range(6)]
            for b in range(6):
                B[b]["mgk"][m] = grp[sz]["MGK"][m] * mat[b] / sum(mat)
                B[b]["fgk"][m] = grp[sz]["FGK"][m] * fert[b] / sum(fert) + (grp[sz]["PROJFIX"][m] if b == 5 else 0.0)
                B[b]["vtgk"][m] = grp[sz]["VT"][m] * ums[b] / sum(ums)
                B[b]["vwgk"][m] = grp[sz]["VW"][m] * gl[b] / sum(gl)
            B[6]["zentrale_kosten"][m] = grp[sz]["ZENT"][m]
            for b in range(nB):
                x = B[b]
                x["nettoleistung"][m] = x["gesamtleistung"][m] - x["skonti"][m] - x["boni"][m] - x["ausgangsfrachten"][m]
                x["rohertrag"][m] = x["nettoleistung"][m] - x["material"][m] - x["fremdleistung"][m]
                x["db1"][m] = x["rohertrag"][m] - x["fertigung"][m]
                x["db2"][m] = x["db1"][m] - x["mgk"][m] - x["fgk"][m]
                x["db3"][m] = x["db2"][m] - x["vtgk"][m] - x["vwgk"][m]
                x["betriebsergebnis"][m] = x["db3"][m] - x["zentrale_kosten"][m] + x["sonstige_ertraege"][m]
    for sz in D:
        for b in range(nB):
            for zl in DB_ZEILEN:
                D[sz][b][zl] = [None if ((sz == "ist" and m >= IST) or (sz == "fc" and m < IST)) else r3(v)
                                for m, v in enumerate(D[sz][b][zl])]
    return D


# =====================================================================================================
# Einkauf: Verbrauch, Bestellungen, Lieferungen, RHB-Bestand, Konditionen
# =====================================================================================================
LIEFERTREUE_LIEF_ZIEL = 0.722     # Anker Ø Liefertreue der Lieferanten Jan–Jun 2027
RHB_REICHWEITE = {2024: 38.0, 2025: 38.0, 2026: 39.0}


def _rhb_reichweite(sz, m):
    j, mo = jm(m)
    if sz == "plan":
        return 38.0
    if j < 2027:
        return RHB_REICHWEITE[j]
    return 40.0 + 1.2 * mo if m < IST else 47.0 - 1.2 * (mo - 6)


def _einkauf(S, prod, T, pre, f, P):
    """Verbrauch und Zugang je Einkaufsartikel und Monat; Bestellungen als Einzelsätze (Ist); Konditionen.
    Preise: EK-NN (Einstandspreis nach Saving, Skonto, Bonus) = Bewertung des Verbrauchs in KLR und GuV."""
    A, L = S["artikel"], S["lieferanten"]
    nE = len(EINKAUFSARTIKEL)
    p_ist, p_plan = pre
    fi, fp = _material_faktoren(f)
    r = rng("einkauf")
    # Lieferanten je Einkaufsartikel (1–3, Anteile) und Einkäufer je Warengruppe
    bezug = []
    for e, ea in enumerate(EINKAUFSARTIKEL):
        kand = [li for li, l in enumerate(L) if l["wg"] == ea[1]]
        r.shuffle(kand)
        n = min(len(kand), 1 if ea[5] == "Z" else r.randint(2, 3))
        w = [r.uniform(0.5, 1.5) for _ in range(n)]
        bezug.append([(kand[i], w[i] / sum(w)) for i in range(n)])
    for li, l in enumerate(L):
        eks = [bi for bi, b in enumerate(EINKAEUFER) if l["wg"] in b[2]]
        l["einkaeufer"] = eks[li % len(eks)]
    # Preise je Monat (EK-NN) inkl. Kalibrierfaktor der übrigen Materialien
    def preis(e, sz, m):
        wg = EINKAUFSARTIKEL[e][1]
        if sz == "plan":
            j = jm(m)[0]
            return p_plan[e][j] * (fp[j] if wg not in (0, 5, 6) else 1.0)
        return p_ist[e][m] * (fi[m] if wg not in (0, 5, 6) else 1.0)
    erg = {}
    for sz in ("ist", "plan"):
        verbrauch = [[0.0] * N for _ in range(nE)]
        for a in range(len(A)):
            for e, q in T["bom"][a].items():
                for m in range(N):
                    verbrauch[e][m] += prod[sz]["brutto"][a][m] * q * 0.99
            for e, q in T["flq"][a].items():
                for m in range(N):
                    verbrauch[e][m] += prod[sz]["brutto"][a][m] * q * 0.99
        # Objektprojekte: Material als Handelsware, Fremdleistung als Montage-Subunternehmer (Mengen aus Wert)
        kk = "_kosten_plan" if sz == "plan" else "_kosten_ist"
        for p in P:
            for m in range(N):
                verbrauch[nE - 1][m] += p[kk]["material"][m] * 1000 / preis(nE - 1, sz, m)
                verbrauch[27][m] += p[kk]["fremdleistung"][m] * 1000 / preis(27, sz, m)
        bestand_m = [[0.0] * N for _ in range(nE)]
        bestand_w = [[0.0] * N for _ in range(nE)]
        zugang = [[0.0] * N for _ in range(nE)]
        anfang = 0.0
        for e in range(nE):
            lager = EINKAUFSARTIKEL[e][1] not in (5, 6)
            vor = _rhb_reichweite(sz, 0) / 30.4 * verbrauch[e][0] if lager else 0.0
            wert = vor * preis(e, sz, 0) / 1000
            anfang += wert
            for m in range(N):
                szm = sz if sz == "plan" else ("ist" if m < IST else "fc")
                nach = verbrauch[e][m + 1] if m + 1 < N else verbrauch[e][m]
                ziel = _rhb_reichweite(szm, m) / 30.4 * nach if lager else 0.0
                zu = max(0.0, verbrauch[e][m] + ziel - vor)
                pr = preis(e, sz, m)
                wert += (zu - verbrauch[e][m]) * pr / 1000
                vor = vor + zu - verbrauch[e][m]
                zugang[e][m], bestand_m[e][m], bestand_w[e][m] = zu, vor, wert
        erg[sz] = {"verbrauch": verbrauch, "zugang": zugang, "bestand_menge": bestand_m, "bestand_wert": bestand_w,
                   "anfang_wert": anfang,
                   "preis": [[preis(e, sz, m) for m in range(N)] for e in range(nE)]}
    # Zeilen je Lieferant × Einkaufsartikel × Monat und Bestellungen (Ist)
    zeilen, bestellungen = [], []
    lt_niveau = {m: 1.0 for m in range(N)}
    nr = 0
    for m in range(IST):
        j, mo = jm(m)
        druck = 0.875 if j == 2027 else 1.0 if j == 2026 else 1.02
        for e, ea in enumerate(EINKAUFSARTIKEL):
            for li, anteil in bezug[e]:
                l = L[li]
                menge = erg["ist"]["zugang"][e][m] * anteil
                if menge <= 0:
                    continue
                ek_nn = menge * erg["ist"]["preis"][e][m] / 1000
                ek_netto = ek_nn / (1 - l["skonto"] - l["bonus"])
                vb = ek_netto / (1 - SAVING[j] * (1 + 0.4 * math.sin(li)))
                anz = 1 if ek_netto < 40 else 2 if ek_netto < 150 else 4
                p_t = min(0.99, l["liefertreue"] * druck)
                pk, lz_summe, rekl, rueck = 0, 0, 0, 0.0
                tage = arbeitstage_liste(m)
                for k in range(anz):
                    nr += 1
                    lief = r.choice(tage)
                    lz = max(4, int(round(l["lieferzeit"] * r.uniform(0.75, 1.25) + (1.6 if j == 2027 else 0))))
                    puenktlich = r.random() < p_t
                    verzug = 0 if puenktlich else r.randint(1, 9 if j < 2027 else 14)
                    bestaetigt = lief - verzug if not puenktlich else lief + r.randint(0, 2)
                    bestellt = lief - lz
                    bedarf = bestellt - r.randint(1, 6)
                    rk = r.random() < l["reklamationsquote"] * (1.4 if j == 2027 else 1.0) * 6
                    bestellungen.append([nr, li, e, round(menge / anz, 2), r3(ek_netto / anz), bedarf, bestellt,
                                         bestaetigt, lief, 1 if rk else 0])
                    pk += puenktlich
                    lz_summe += lief - bestellt
                    rekl += rk
                    if rk:
                        rueck += menge / anz * r.uniform(0.05, 0.3)
                gutschrift = rueck * erg["ist"]["preis"][e][m] / 1000 / (1 - l["skonto"] - l["bonus"])
                zeilen.append(["ist", m, li, e, round(menge, 2), r3(vb), r3(ek_netto), r3(ek_netto * l["skonto"]),
                               r3(ek_netto * l["bonus"]), r3(ek_nn), anz, anz, pk, lz_summe, rekl, round(rueck, 2),
                               r3(gutschrift)])
    for m in range(N):
        for e in range(nE):
            for li, anteil in bezug[e]:
                l = L[li]
                menge = erg["plan"]["zugang"][e][m] * anteil
                if menge <= 0:
                    continue
                ek_nn = menge * erg["plan"]["preis"][e][m] / 1000
                ek_netto = ek_nn / (1 - l["skonto"] - l["bonus"])
                vb = ek_netto / (1 - SAVING[jm(m)[0]])
                zeilen.append(["plan", m, li, e, round(menge, 2), r3(vb), r3(ek_netto), r3(ek_netto * l["skonto"]),
                               r3(ek_netto * l["bonus"]), r3(ek_nn), 0, 0, 0, 0, 0, 0.0, 0.0])
    return erg, zeilen, bestellungen, bezug


SPALTEN_EINKAUF = ["szenario", "monat", "lieferant", "einkaufsartikel", "menge", "verhandlungsbasis", "ek_netto",
                   "skonto", "bonus", "ek_nn", "bestellungen", "lieferungen", "puenktlich", "lieferzeit_tage_summe",
                   "reklamationen", "ruecklieferung_menge", "gutschrift"]
SPALTEN_BESTELLUNG = ["nr", "lieferant", "einkaufsartikel", "menge", "ek_netto", "bedarfseingang", "bestelltermin",
                      "bestaetigter_termin", "lieferdatum", "reklamation"]


# =====================================================================================================
# Kundenaufträge, Rechnungen, Zahlungen, Forderungen
# =====================================================================================================
def _auslastung_monat(E):
    aus = []
    for m in range(N):
        bel = sum(E["ist"][ai][m]["belegung"] for ai in range(len(E["ist"])))
        pk = sum(E["ist"][ai][m]["plankap"] for ai in range(len(E["ist"])))
        aus.append(bel / pk if pk else 0.8)
    return aus


def _auftraege(S, zeilen, E, P):
    """Kundenaufträge als Einzelsätze aus den Absatzzeilen (Ist inkl. Vorlauf Okt–Dez 2023 und Forecast-Monate,
    soweit vor dem Stichtag erfasst). Datumsangaben als Tage seit 01.01.2024; Zahlung None = offen."""
    K = S["kunden"]
    A = S["artikel"]
    r = rng("auftraege")
    aus = _auslastung_monat(E)
    st = tag(STICHTAG)
    auftraege = []
    nr = 0
    for z in zeilen:
        sz, m, ki, ai, menge, umsatz = z[0], z[1], z[2], z[3], z[4], z[7]
        if sz == "plan":
            continue
        k = K[ki]
        u = aus[max(0, min(m, IST - 1))]
        lt = 0.975 - 0.7 * max(0.0, u - 0.74)
        n = 1 if umsatz < 15 else 2 if umsatz < 60 else 3
        n = min(n, menge)
        teile = [menge // n + (1 if i < menge % n else 0) for i in range(n)]
        bu = A[ai]["bu"]
        basis_lz = (21 if bu in (0, 1) else 14 if bu in (2, 3) else 7) + 10 * max(0.0, u - 0.80)
        tage = arbeitstage_liste(m) if m >= 0 else [tag(monatserster(m)) + x for x in range(2, 28)]
        for q in teile:
            if q <= 0:
                continue
            nr += 1
            lief = r.choice(tage)
            plz = max(3, int(round(basis_lz + r.uniform(-5, 5))))
            spaet = r.random() > lt
            verzug = r.randint(1, 12 if m < 36 else 18) if spaet else 0
            best = lief - verzug if spaet else lief + r.randint(0, 2)
            eing = best - plz
            wunsch = eing + max(2, plz - r.randint(0, 6))
            if eing > st:
                continue
            betrag = umsatz * q / menge
            faellig = lief + k["zahlungsziel"]
            if lief > st:
                zahlung = None
            elif k["skonto"] and not (m >= 36 and r.random() < 0.25):
                zahlung = lief + r.randint(7, 12)
            else:
                zahlung = faellig + int(max(-5, r.gauss(k["zahlungsverzug"] + (7 if m >= 36 else 0), 6)))
            if zahlung is not None and zahlung > st:
                zahlung = None
            auftraege.append([nr, ki, ai, q, r3(betrag), eing, wunsch, best, lief, faellig, zahlung])
    # Projektrechnungen (Teilschluss- und Schlussrechnungen)
    rechnungen_proj = []
    for pi_, p in enumerate(P):
        k = K[p["kunde"]]
        for m in range(IST):
            if p["_fakturierung"][m] > 0:
                d = r.choice(arbeitstage_liste(m))
                art = "SR" if m == p["ende_fc"] else "TSR"
                faellig = d + 30
                zahlung = faellig + int(max(-10, r.gauss(14 + k["zahlungsverzug"], 12)))
                rechnungen_proj.append([pi_, art, r3(p["_fakturierung"][m]), d, faellig, zahlung if zahlung <= st else None])
    return auftraege, rechnungen_proj


SPALTEN_AUFTRAG = ["nr", "kunde", "artikel", "menge", "betrag", "eingang", "wunschtermin", "bestaetigter_termin",
                   "lieferung", "faellig", "zahlung"]
SPALTEN_PROJEKTRECHNUNG = ["projekt", "art", "betrag", "rechnungsdatum", "faellig", "zahlung"]


def _forderungen(auftraege, rechnungen_proj):
    """Forderungen aus Lieferungen und Leistungen zum Monatsende (T€) für die Ist-Monate und Anfangsbestand
    31.12.2023. Rechnungen vor 2024 (Vorlauf) gehen mit ihrem offenen Betrag in den Anfangsbestand ein."""
    st = tag(STICHTAG)
    delta = [0.0] * (N + 1)
    anfang = 0.0
    posten = [(x[8], x[10], x[4]) for x in auftraege if x[8] <= st] + [(x[3], x[5], x[2]) for x in rechnungen_proj]
    for rd, zd, betrag in posten:
        mr = monat_von_tag(rd)
        mz = monat_von_tag(zd) if zd is not None else N
        if mr < 0:
            if mz < 0:
                continue
            anfang += betrag
        else:
            delta[mr] += betrag
        if mz < N:
            delta[mz] -= betrag
    ford, s = [], anfang
    for m in range(IST):
        s += delta[m]
        ford.append(r3(s))
    return ford, r3(anfang)


# =====================================================================================================
# Finanzen: GuV (Gesamtkostenverfahren), Bilanz, Kapitalflussrechnung
# =====================================================================================================
GUV_ZEILEN = ["umsatz_fakturiert", "erloesschmaelerungen", "umsatzerloese", "bestandsveraenderung",
              "aktivierte_eigenleistung", "gesamtleistung_guv", "sonstige_ertraege", "materialaufwand_rhb",
              "bezogene_leistungen", "materialaufwand", "rohergebnis", "loehne_gehaelter", "soziale_abgaben",
              "personalaufwand", "abschreibungen", "sonstige_aufwendungen", "betriebsergebnis", "ebitda",
              "zinsertraege", "zinsaufwand", "finanzergebnis", "ergebnis_vor_steuern", "steuern_ee",
              "ergebnis_nach_steuern", "sonstige_steuern", "jahresueberschuss"]
BILANZ_ZEILEN = ["immaterielle_vg", "sachanlagen", "finanzanlagen", "anlagevermoegen", "rhb", "unfertige_leistungen",
                 "fertigerzeugnisse", "vorraete", "forderungen_lul", "sonstige_vg", "liquide_mittel",
                 "umlaufvermoegen", "arap", "aktiva", "gezeichnetes_kapital", "kapitalruecklage", "gewinnruecklagen",
                 "bilanzgewinn_vorjahr", "jahresueberschuss_lfd", "eigenkapital", "pensionsrueckstellungen",
                 "steuerrueckstellungen", "sonstige_rueckstellungen", "rueckstellungen", "darlehen", "kontokorrent",
                 "verbindlichkeiten_ki", "verbindlichkeiten_lul", "erhaltene_anzahlungen", "sonstige_verbindlichkeiten",
                 "verbindlichkeiten", "passiva", "kreditlinie_frei"]
CF_ZEILEN = ["jahresueberschuss", "abschreibungen", "veraenderung_rueckstellungen", "veraenderung_vorraete",
             "veraenderung_forderungen", "veraenderung_sonstige_aktiva", "veraenderung_verbindlichkeiten_lul",
             "veraenderung_sonstige_passiva", "cf_laufende_geschaeftstaetigkeit", "investitionen_sachanlagen",
             "investitionen_immaterielle", "cf_investitionstaetigkeit", "veraenderung_darlehen",
             "veraenderung_kontokorrent", "ausschuettung", "cf_finanzierungstaetigkeit", "veraenderung_liquide_mittel",
             "liquide_mittel_anfang", "liquide_mittel_ende"]
KREDITLINIE = 12000.0
LIQ_MIN, LIQ_MAX = 1500.0, 4500.0
DPO = {2024: 42.0, 2025: 42.0, 2026: 41.0}


def _dpo(sz, m):
    j, mo = jm(m)
    if sz == "plan":
        return 42.0
    if j < 2027:
        return DPO[j]
    return 40.0 - 0.85 * mo if m < IST else 36.0


def _guv(D, K, sz, m):
    """GuV eines Monats aus Deckungsbeitragsrechnung und Kostenstellenrechnung (ohne Finanzteil)."""
    B = D[sz]
    s = lambda zl: sum(B[b][zl][m] or 0.0 for b in range(7))
    ka = {}
    for z in K[(sz, m)]:
        ka[z[3]] = ka.get(z[3], 0.0) + z[4] + z[5]
    k = lambda kurz: ka.get(KA[kurz], 0.0)
    g = {}
    g["umsatz_fakturiert"] = s("umsatz")
    g["erloesschmaelerungen"] = s("skonti") + s("boni")
    g["umsatzerloese"] = g["umsatz_fakturiert"] - g["erloesschmaelerungen"]
    g["bestandsveraenderung"] = s("bestandsveraenderung")
    g["aktivierte_eigenleistung"] = s("aktivierte_eigenleistung")
    g["gesamtleistung_guv"] = g["umsatzerloese"] + g["bestandsveraenderung"] + g["aktivierte_eigenleistung"]
    g["sonstige_ertraege"] = s("sonstige_ertraege")
    g["materialaufwand_rhb"] = s("material") + k("EN") + k("BS") + k("WZ")
    g["bezogene_leistungen"] = s("fremdleistung")
    g["materialaufwand"] = g["materialaufwand_rhb"] + g["bezogene_leistungen"]
    g["rohergebnis"] = g["gesamtleistung_guv"] + g["sonstige_ertraege"] - g["materialaufwand"]
    g["loehne_gehaelter"] = k("LO") + k("GH")
    g["soziale_abgaben"] = k("SZ")
    g["personalaufwand"] = g["loehne_gehaelter"] + g["soziale_abgaben"]
    g["abschreibungen"] = k("AF")
    g["sonstige_aufwendungen"] = sum(k(x) for x in ("LA", "IH", "MI", "IT", "WE", "RK", "BE", "VS", "KF", "SO")) \
        + s("ausgangsfrachten")
    g["betriebsergebnis"] = g["rohergebnis"] - g["personalaufwand"] - g["abschreibungen"] - g["sonstige_aufwendungen"]
    g["ebitda"] = g["betriebsergebnis"] + g["abschreibungen"]
    return g


def _finanzen(S, D, K, prod, stk, EK, EZ, F, F0, P, PM):
    """GuV je Monat (ist 0 … 41, fc 42 … 47, plan 0 … 47), Bilanz zum Monatsende (ist, plan 2027, fc) und
    Kapitalflussrechnung (indirekt). Liquide Mittel ergeben sich als Rest; unter 1,5 Mio. € wird der Kontokorrent
    beansprucht, über 4,5 Mio. € zurückgeführt."""
    A, AN = S["artikel"], S["anlagen"]
    Kx = {}
    for z in K:
        Kx.setdefault((z[0], z[1]), []).append(z)
    for sz in ("ist", "fc", "plan"):
        for m in range(N):
            Kx.setdefault((sz, m), [])
    afa_an = _afa_anlagen(S)
    ki_it = [i for i, k in enumerate(KOSTENSTELLEN) if k[0] == "1400"][0]
    # Investitionen je Monat: Anlagen im Anschaffungsmonat, sonstige Anlagegüter ≈ 1,15 × Abschreibung, aktivierte
    # Eigenleistungen; immaterielle VG (Software)
    inv_an = [0.0] * N
    for an in AN:
        j, mo = map(int, an["anschaffung"].split("-"))
        if 0 <= mi(j, mo) < N:
            inv_an[mi(j, mo)] += an["ak"]
    afa_sonst = sum(AFA_SONSTIGE.values()) / 12 + sum(k[11].get("AF", (0, 0))[0] for k in KOSTENSTELLEN
                                                       if k[0] != "1400") / 12
    afa_immat = KOSTENSTELLEN[ki_it][11]["AF"][0] / 12
    # Anfangsbestände 31.12.2023
    sach0 = sum(an["ak"] - an["ak"] / (an["nd_jahre"] * 12) * max(0, min(an["nd_jahre"] * 12,
                -mi(*map(int, an["anschaffung"].split("-")))))
                for an in AN if mi(*map(int, an["anschaffung"].split("-"))) < 0) + 9800.0 + GEBAEUDE_2023
    fe0 = sum((prod["ist"]["bestand"][a][0] - prod["ist"]["gut"][a][0] + prod["ist"]["absatz"][a][0]) *
              sum(stk["ist"][a][0]) / 1000 for a in range(len(A)))
    boni_kunden = {sz: [sum(D[sz][b]["boni"][m] or 0.0 for b in range(7)) for m in range(N)] for sz in D}
    umsatz_m = {sz: [sum(D[sz][b]["umsatz"][m] or 0.0 for b in range(7)) for m in range(N)] for sz in D}
    bonus_lief = {"ist": [0.0] * N, "plan": [0.0] * N}
    einkauf_netto = {"ist": [0.0] * N, "plan": [0.0] * N}
    for z in EZ:
        bonus_lief[z[0]][z[1]] += z[8]
        einkauf_netto[z[0]][z[1]] += z[6]
    # Forecast-Einkauf (Juli–Dezember 2027) aus den Zugängen bewertet
    nE = len(EINKAUFSARTIKEL)
    for m in range(IST, N):
        einkauf_netto["ist"][m] = sum(EK["ist"]["zugang"][e][m] * EK["ist"]["preis"][e][m] / 1000 for e in range(nE)) / 0.965
        bonus_lief["ist"][m] = einkauf_netto["ist"][m] * 0.02
    extern = {sz: [sum(z[4] + z[5] for z in Kx[(sz, m)] if KOSTENARTEN[z[3]][0] in
                       ("EN", "BS", "WZ", "IH", "MI", "IT", "WE", "BE", "KF", "SO", "LA", "RK", "VS"))
                   for m in range(N)] for sz in ("ist", "fc", "plan")}
    pk = {sz: [sum(z[4] + z[5] for z in Kx[(sz, m)] if KOSTENARTEN[z[3]][0] in ("LO", "GH", "SZ"))
               for m in range(N)] for sz in ("ist", "fc", "plan")}
    ue = [sum(max(0.0, sum(p["_leistung"][:m + 1]) - sum(p["_fakturierung"][:m + 1])) for p in P) for m in range(N)]
    anz = [sum(p["auftragswert"] * 0.10 for p in P if p["start"] <= m < p["ende_fc"]) for m in range(N)]

    def lauf(sz_guv, monate, start, ratio):
        """Bilanz und GuV fortschreiben. start: Bilanz am Vormonatsende; ratio: Forderungen/RHB/FE aus Kennzahlen."""
        B, G, C = {}, {}, {}
        vor = dict(start)
        for m in monate:
            j, mo = jm(m)
            szk = sz_guv if sz_guv != "ist" else ("ist" if m < IST else "fc")
            g = _guv(D, Kx, szk, m)
            # Finanzergebnis aus den Beständen des Vormonats
            g["zinsertraege"] = (max(0.0, vor["liquide_mittel"]) * 0.01 + vor["finanzanlagen"] * 0.03) / 12
            g["zinsaufwand"] = (vor["darlehen"] * 0.042 + vor["kontokorrent"] * 0.065) / 12
            g["finanzergebnis"] = g["zinsertraege"] - g["zinsaufwand"]
            g["ergebnis_vor_steuern"] = g["betriebsergebnis"] + g["finanzergebnis"]
            g["steuern_ee"] = 0.30 * g["ergebnis_vor_steuern"]
            g["ergebnis_nach_steuern"] = g["ergebnis_vor_steuern"] - g["steuern_ee"]
            g["sonstige_steuern"] = 12.0
            g["jahresueberschuss"] = g["ergebnis_nach_steuern"] - g["sonstige_steuern"]
            b = {}
            b["immaterielle_vg"] = vor["immaterielle_vg"] + (12.0 if j < 2027 else 16.0) - afa_immat
            afa_sach = g["abschreibungen"] - afa_immat
            ael = g["aktivierte_eigenleistung"]
            inv_sach = inv_an[m] + afa_sonst * 1.15 + ael
            b["sachanlagen"] = vor["sachanlagen"] + inv_sach - afa_sach
            b["finanzanlagen"] = vor["finanzanlagen"]
            b["anlagevermoegen"] = b["immaterielle_vg"] + b["sachanlagen"] + b["finanzanlagen"]
            b["rhb"] = ratio["rhb"](m, vor)
            b["unfertige_leistungen"] = ratio["ue"](m, vor)
            b["fertigerzeugnisse"] = vor["fertigerzeugnisse"] + sum(
                (D[szk][bu]["bestandsveraenderung"][m] or 0.0) for bu in range(5))
            b["vorraete"] = b["rhb"] + b["unfertige_leistungen"] + b["fertigerzeugnisse"]
            b["forderungen_lul"] = ratio["ford"](m, vor)
            bl = bonus_lief["plan" if sz_guv == "plan" else "ist"]
            b["sonstige_vg"] = 1600.0 + sum(bl[mi(j, 1):m + 1]) + (sum(bl[mi(j - 1, 1):mi(j - 1, 12) + 1])
                                                                    if mo < 3 and j > 2024 else 0.0) \
                + (2600.0 if (j == 2024 and mo < 3) else 0.0)
            b["arap"] = 350.0 + 300.0 * (12 - mo) / 12
            # Passiva
            b["gezeichnetes_kapital"], b["kapitalruecklage"] = 5000.0, 6000.0
            if mo == 1:
                bg = vor["jahresueberschuss_lfd"] if m > 0 else vor["bilanzgewinn_vorjahr"]
                b["bilanzgewinn_vorjahr"] = bg if m > 0 else vor["bilanzgewinn_vorjahr"]
                b["jahresueberschuss_lfd"] = g["jahresueberschuss"]
                b["gewinnruecklagen"] = vor["gewinnruecklagen"]
            else:
                b["bilanzgewinn_vorjahr"] = vor["bilanzgewinn_vorjahr"]
                b["jahresueberschuss_lfd"] = vor["jahresueberschuss_lfd"] + g["jahresueberschuss"]
                b["gewinnruecklagen"] = vor["gewinnruecklagen"]
            aussch = 0.0
            if mo == 5:     # Hauptversammlung: 40 % Ausschüttung, 60 % in die Gewinnrücklagen
                aussch = 0.4 * b["bilanzgewinn_vorjahr"]
                b["gewinnruecklagen"] += b["bilanzgewinn_vorjahr"] - aussch
                b["bilanzgewinn_vorjahr"] = 0.0
            b["eigenkapital"] = (b["gezeichnetes_kapital"] + b["kapitalruecklage"] + b["gewinnruecklagen"] +
                                 b["bilanzgewinn_vorjahr"] + b["jahresueberschuss_lfd"])
            b["pensionsrueckstellungen"] = vor["pensionsrueckstellungen"] + 18.0
            b["_steuer_vj"] = vor["_steuer_lfd"] if mo == 1 else vor["_steuer_vj"]
            b["_vz_vj"] = vor["_vz_lfd"] if mo == 1 else vor["_vz_vj"]
            vz = b["_steuer_vj"] / 4 if mo in (3, 6, 9, 12) else 0.0
            b["_steuer_lfd"] = (vor["_steuer_lfd"] if mo > 1 else 0.0) + g["steuern_ee"]
            b["_vz_lfd"] = (vor["_vz_lfd"] if mo > 1 else 0.0) + vz
            abschluss = b["_steuer_vj"] - b["_vz_vj"] if mo == 10 else 0.0
            b["_steuer_saldo"] = vor["_steuer_saldo"] + g["steuern_ee"] - vz - abschluss
            b["steuerrueckstellungen"] = max(0.0, b["_steuer_saldo"])
            b["sonstige_vg"] += max(0.0, -b["_steuer_saldo"])
            kb = boni_kunden[szk]
            gewaehr = 0.004 * sum(umsatz_m[szk][max(0, m - 11):m + 1]) * (12 / min(12, m + 1))
            b["sonstige_rueckstellungen"] = 2600.0 + sum(kb[mi(j, 1):m + 1]) + gewaehr + \
                (sum(kb[mi(j - 1, 1):mi(j - 1, 12) + 1]) if (mo < 3 and j > 2024) else
                 (4200.0 if (j == 2024 and mo < 3) else 0.0))
            b["rueckstellungen"] = b["pensionsrueckstellungen"] + b["steuerrueckstellungen"] + b["sonstige_rueckstellungen"]
            b["darlehen"] = vor["darlehen"] - 280.0 + (4500.0 if m == 13 else 0.0) + (5000.0 if m == 38 else 0.0)
            b["verbindlichkeiten_lul"] = ratio["vll"](m, vor)
            b["erhaltene_anzahlungen"] = ratio["anz"](m, vor)
            b["sonstige_verbindlichkeiten"] = 0.22 * pk[szk][m] + 450.0
            ohne_kk = (b["eigenkapital"] + b["rueckstellungen"] + b["darlehen"] + b["verbindlichkeiten_lul"] +
                       b["erhaltene_anzahlungen"] + b["sonstige_verbindlichkeiten"])
            aktiva_ohne = b["anlagevermoegen"] + b["vorraete"] + b["forderungen_lul"] + b["sonstige_vg"] + b["arap"]
            kk = vor["kontokorrent"]
            liq = ohne_kk + kk - aktiva_ohne
            if liq < LIQ_MIN:
                kk += LIQ_MIN - liq
            elif liq > LIQ_MAX and kk > 0:
                kk -= min(kk, liq - LIQ_MAX)
            b["kontokorrent"] = kk
            b["liquide_mittel"] = ohne_kk + kk - aktiva_ohne
            b["verbindlichkeiten_ki"] = b["darlehen"] + kk
            b["verbindlichkeiten"] = (b["verbindlichkeiten_ki"] + b["verbindlichkeiten_lul"] +
                                      b["erhaltene_anzahlungen"] + b["sonstige_verbindlichkeiten"])
            b["umlaufvermoegen"] = b["vorraete"] + b["forderungen_lul"] + b["sonstige_vg"] + b["liquide_mittel"]
            b["aktiva"] = b["anlagevermoegen"] + b["umlaufvermoegen"] + b["arap"]
            b["passiva"] = b["eigenkapital"] + b["rueckstellungen"] + b["verbindlichkeiten"]
            b["kreditlinie_frei"] = KREDITLINIE - kk
            # Kapitalflussrechnung (indirekt)
            c = {}
            c["jahresueberschuss"] = g["jahresueberschuss"]
            c["abschreibungen"] = g["abschreibungen"]
            c["veraenderung_rueckstellungen"] = b["rueckstellungen"] - vor["rueckstellungen"]
            c["veraenderung_vorraete"] = -(b["vorraete"] - vor["vorraete"])
            c["veraenderung_forderungen"] = -(b["forderungen_lul"] - vor["forderungen_lul"])
            c["veraenderung_sonstige_aktiva"] = -(b["sonstige_vg"] + b["arap"] - vor["sonstige_vg"] - vor["arap"])
            c["veraenderung_verbindlichkeiten_lul"] = b["verbindlichkeiten_lul"] - vor["verbindlichkeiten_lul"]
            c["veraenderung_sonstige_passiva"] = (b["erhaltene_anzahlungen"] + b["sonstige_verbindlichkeiten"] -
                                                  vor["erhaltene_anzahlungen"] - vor["sonstige_verbindlichkeiten"])
            c["cf_laufende_geschaeftstaetigkeit"] = sum(c[x] for x in CF_ZEILEN[:8])
            c["investitionen_sachanlagen"] = -inv_sach
            c["investitionen_immaterielle"] = -(12.0 if j < 2027 else 16.0)
            c["cf_investitionstaetigkeit"] = c["investitionen_sachanlagen"] + c["investitionen_immaterielle"]
            c["veraenderung_darlehen"] = b["darlehen"] - vor["darlehen"]
            c["veraenderung_kontokorrent"] = kk - vor["kontokorrent"]
            c["ausschuettung"] = -aussch
            c["cf_finanzierungstaetigkeit"] = c["veraenderung_darlehen"] + c["veraenderung_kontokorrent"] + c["ausschuettung"]
            c["veraenderung_liquide_mittel"] = (c["cf_laufende_geschaeftstaetigkeit"] + c["cf_investitionstaetigkeit"] +
                                                c["cf_finanzierungstaetigkeit"])
            c["liquide_mittel_anfang"] = vor["liquide_mittel"]
            c["liquide_mittel_ende"] = b["liquide_mittel"]
            B[m], G[m], C[m] = b, g, c
            vor = b
        return B, G, C

    def vll(sz):
        def f(m, vor):
            d = _dpo(sz if sz == "plan" else ("ist" if m < IST else "fc"), m)
            e = einkauf_netto["plan" if sz == "plan" else "ist"]
            szk = sz if sz == "plan" else ("ist" if m < IST else "fc")
            return e[m] * min(d, 30.4) / 30.4 + (e[m - 1] if m > 0 else e[0]) * max(0.0, d - 30.4) / 30.4 \
                + 0.5 * extern[szk][m]
        return f
    rhb_ist = lambda m, vor: sum(EK["ist"]["bestand_wert"][e][m] for e in range(nE))
    start = {"immaterielle_vg": 1150.0, "sachanlagen": sach0, "finanzanlagen": 2500.0,
             "fertigerzeugnisse": fe0, "kontokorrent": 0.0, "darlehen": 25000.0 + 280.0, "liquide_mittel": 2800.0,
             "jahresueberschuss_lfd": 0.0, "bilanzgewinn_vorjahr": 8600.0, "gewinnruecklagen": 12500.0,
             "pensionsrueckstellungen": 6800.0, "steuerrueckstellungen": 900.0, "_steuer_lfd": 3700.0,
             "_steuer_vj": 3500.0, "_vz_lfd": 3400.0, "_vz_vj": 3200.0, "_steuer_saldo": 900.0, "rueckstellungen": 0.0, "vorraete": 0.0, "forderungen_lul": F0,
             "sonstige_vg": 4200.0, "arap": 650.0, "verbindlichkeiten_lul": 0.0, "erhaltene_anzahlungen": 0.0,
             "sonstige_verbindlichkeiten": 0.0}
    start["vorraete"] = EK["ist"]["anfang_wert"] + fe0
    start["rueckstellungen"] = 6800 + 900 + 2600 + 4200 + 900
    start["verbindlichkeiten_lul"] = vll("ist")(0, None)
    start["sonstige_verbindlichkeiten"] = 0.22 * pk["ist"][0] + 450
    passiva0 = (5000 + 6000 + start["gewinnruecklagen"] + start["bilanzgewinn_vorjahr"] + start["rueckstellungen"] +
                start["darlehen"] + start["verbindlichkeiten_lul"] + start["sonstige_verbindlichkeiten"])
    aktiva0 = (start["immaterielle_vg"] + start["sachanlagen"] + start["finanzanlagen"] + start["vorraete"] +
               start["forderungen_lul"] + start["sonstige_vg"] + start["arap"])
    start["liquide_mittel"] = passiva0 - aktiva0
    if start["liquide_mittel"] < LIQ_MIN:
        start["darlehen"] += LIQ_MIN + 1000 - start["liquide_mittel"]
        start["liquide_mittel"] = LIQ_MIN + 1000
    ist_ratio = {"rhb": rhb_ist, "ue": lambda m, v: ue[m], "ford": lambda m, v: F[m] if m < IST else F[-1],
                 "vll": vll("ist"), "anz": lambda m, v: anz[m]}
    B_ist, G_ist, C_ist = lauf("ist", range(IST), start, ist_ratio)
    # Forecast Juli–Dezember 2027: ab Bilanz 30.06.2027, Forderungen über Debitorenziel 46 Tage
    def ford_quote(sz, tage):
        return lambda m, v: sum(D[sz][b]["umsatz"][m] or 0.0 for b in range(7)) * tage / 30.4
    def rhb_fort(sz):
        e_key = "plan" if sz == "plan" else "ist"
        return lambda m, v: v["rhb"] + sum((EK[e_key]["zugang"][e][m] - EK[e_key]["verbrauch"][e][m]) *
                                           EK[e_key]["preis"][e][m] / 1000 for e in range(nE))
    fc_ratio = {"rhb": rhb_fort("fc"), "ue": lambda m, v: ue[m], "ford": ford_quote("fc", 46.0), "vll": vll("ist"),
                "anz": lambda m, v: anz[m]}
    B_fc, G_fc, C_fc = lauf("ist", range(IST, N), B_ist[IST - 1], fc_ratio)
    # Plan 2027: ab Ist-Bilanz 31.12.2026, Debitorenziel 36 Tage, Projekte ohne unfertige Leistungen
    pl_ratio = {"rhb": rhb_fort("plan"), "ue": lambda m, v: v["unfertige_leistungen"] * 0.8,
                "ford": ford_quote("plan", 36.0), "vll": vll("plan"), "anz": lambda m, v: v["erhaltene_anzahlungen"]}
    B_pl, G_pl, C_pl = lauf("plan", range(36, N), B_ist[35], pl_ratio)
    # GuV Plan 2024–2026 (ohne Bilanz): Finanzteil wie Ist des Jahres (vereinfachend)
    G_plan_alt = {}
    for m in range(36):
        g = _guv(D, Kx, "plan", m)
        gi = G_ist[m]
        for x in ("zinsertraege", "zinsaufwand", "finanzergebnis", "sonstige_steuern"):
            g[x] = gi[x]
        g["ergebnis_vor_steuern"] = g["betriebsergebnis"] + g["finanzergebnis"]
        g["steuern_ee"] = 0.30 * g["ergebnis_vor_steuern"]
        g["ergebnis_nach_steuern"] = g["ergebnis_vor_steuern"] - g["steuern_ee"]
        g["jahresueberschuss"] = g["ergebnis_nach_steuern"] - g["sonstige_steuern"]
        G_plan_alt[m] = g
    G_pl_all = {**G_plan_alt, **G_pl}

    def reihe(dct, zeilen, monate):
        return {zl: [r3(dct[m][zl]) if m in dct else None for m in range(N)] for zl in zeilen}
    return {
        "guv": {"ist": reihe(G_ist, GUV_ZEILEN, range(IST)), "fc": reihe(G_fc, GUV_ZEILEN, range(IST, N)),
                "plan": reihe(G_pl_all, GUV_ZEILEN, range(N))},
        "bilanz": {"ist": reihe(B_ist, BILANZ_ZEILEN, range(IST)), "fc": reihe(B_fc, BILANZ_ZEILEN, range(IST, N)),
                   "plan": reihe(B_pl, BILANZ_ZEILEN, range(36, N))},
        "cashflow": {"ist": reihe(C_ist, CF_ZEILEN, range(IST)), "fc": reihe(C_fc, CF_ZEILEN, range(IST, N)),
                     "plan": reihe(C_pl, CF_ZEILEN, range(36, N))},
        "bilanz_anfang": {k: r3(v) for k, v in start.items() if not k.startswith("_")},
    }


# =====================================================================================================
# Strategie und Nachhaltigkeit (Jahreswerte)
# =====================================================================================================
def _strategie(S, D, PM, K):
    """Marktdaten je Business Unit (= strategische Geschäftseinheit) und Nachhaltigkeitskennzahlen je Jahr.
    Umsatz aus dem Modell; Marktvolumen, Wachstum und Wettbewerber erfunden, stimmig zum Umsatz."""
    r = rng("strategie")
    markt = []
    MARKT = {0: (0.045, 0.16, 0.22), 1: (0.030, 0.12, 0.20), 2: (-0.010, 0.21, 0.18), 3: (0.085, 0.09, 0.14),
             4: (0.035, 0.30, 0.12), 5: (0.060, 0.04, 0.09)}   # Marktwachstum, eigener Marktanteil, stärkster Wettb.
    for b in range(6):
        g, anteil, wett = MARKT[b]
        jahre = {}
        for j in JAHRE:
            ms = range(mi(j, 1), mi(j, 12) + 1)
            u = sum((D["ist"][b]["umsatz"][m] if m < IST else D["fc"][b]["umsatz"][m]) or 0.0 for m in ms)
            ant = anteil * (1 + 0.04 * (j - 2024)) * (0.92 if (b == 2 and j == 2027) else 1.0)
            vol = u / ant
            jahre[j] = {"umsatz": r3(u), "marktvolumen": r3(vol), "marktwachstum": round(g + r.uniform(-0.01, 0.01), 4),
                        "marktanteil": round(ant, 4), "anteil_staerkster_wettbewerber": round(wett, 4),
                        "relativer_marktanteil": round(ant / wett, 3)}
        markt.append(jahre)
    # Energie (MWh) aus den Energiekosten, CO2 aus dem Strommix; Mitarbeiterzufriedenheit aus der Befragung
    energiepreis = {2024: 215.0, 2025: 200.0, 2026: 190.0, 2027: 197.0}         # € je MWh
    co2_faktor = {2024: 0.380, 2025: 0.362, 2026: 0.345, 2027: 0.330}           # t CO2 je MWh
    esg = {}
    for j in JAHRE:
        werte = {}
        for teil, ms in (("h1", range(mi(j, 1), mi(j, 6) + 1)), ("jahr", range(mi(j, 1), mi(j, 12) + 1))):
            en = sum(z[4] + z[5] for z in K if z[3] == KA["EN"] and z[1] in ms and z[0] in ("ist", "fc"))
            mwh = en * 1000 / energiepreis[j]
            gl = sum((D["ist"][b]["gesamtleistung"][m] if m < IST else D["fc"][b]["gesamtleistung"][m]) or 0.0
                     for b in range(7) for m in ms)
            werte[teil] = {"energie_mwh": round(mwh, 1), "energieintensitaet_mwh_je_mio": round(mwh / gl * 1000, 2),
                           "co2_t": round(mwh * co2_faktor[j], 1)}
        werte["soziales_engagement"] = {2024: 820.0, 2025: 880.0, 2026: 940.0, 2027: 1000.0}[j]
        werte["mitarbeiterzufriedenheit"] = {2024: 0.701, 2025: 0.709, 2026: 0.704, 2027: 0.723}[j]
        esg[j] = werte
    ziele = {"energieintensitaet": -0.05, "co2": -0.02, "soziales_engagement": 1200.0, "mitarbeiterzufriedenheit": 0.75,
             "umsatzwachstum": 0.09, "roi": None}
    sicherheit = {"letzter_unfall_tag": tag(STICHTAG) - 256, "unfallfrei_tage_stichtag": 256,
                  "meldepflichtige_unfaelle": {2024: 5, 2025: 4, 2026: 2, 2027: 0}, "ziel_unfaelle": 0}
    return {"markt": markt, "esg": esg, "ziele_2027": ziele, "arbeitssicherheit": sicherheit}


# =====================================================================================================
# Kennzahlen (zentrale Definitionen für alle Cockpitseiten)
# =====================================================================================================
def _wert(M, bereich, sz, zeile, m, b=None):
    """Monatswert; sz 'hr' = Ist bis Juni 2027, danach Forecast."""
    if sz == "hr":
        sz = "ist" if m < IST else "fc"
    if bereich == "db":
        bs = range(7) if b is None else ([b] if isinstance(b, int) else b)
        return sum(M["finanzen"]["db"][sz][x][zeile][m] or 0.0 for x in bs)
    return M["finanzen"][bereich][sz][zeile][m]


def summe(M, bereich, zeile, sz, monate, b=None):
    """Summe einer Zeile über Monate. bereich: 'db' (Deckungsbeitragsrechnung, b = BU-Index/Liste), 'guv', 'cashflow'."""
    return sum((_wert(M, bereich, sz, zeile, m, b) or 0.0) for m in monate)


def kum(werte):
    out, s = [], 0.0
    for v in werte:
        s = s + (v or 0.0) if v is not None else s
        out.append(s if v is not None else None)
    return out


def bnv(M, sz, m):
    """Betriebsnotwendiges Vermögen zum Monatsende: immaterielle VG + Sachanlagen + Vorräte + Forderungen LuL."""
    if sz == "hr":
        sz = "ist" if m < IST else "fc"
    B = M["finanzen"]["bilanz"][sz]
    return sum(B[x][m] for x in ("immaterielle_vg", "sachanlagen", "vorraete", "forderungen_lul"))


def monate_von(sz, jahr, bis=12, ab=1):
    return range(mi(jahr, ab), mi(jahr, bis) + 1)


def kennzahlen(M, sz="ist", monate=range(36, 42), bu=None):
    """Kennzahlen eines Zeitraums. sz: 'ist', 'plan', 'fc', 'hr' (Ist + Forecast) oder 'vj' (Ist der Vormonate −12).
    bu: None = Unternehmen, Index 0–6 oder Liste (nur finanzielle Kennzahlen der DB-Rechnung)."""
    monate = list(monate)
    if sz == "vj":
        sz, monate = "ist", [m - 12 for m in monate]
    n = len(monate)
    ende = monate[-1]
    k = {}
    s = lambda zl: summe(M, "db", zl, sz, monate, bu)
    for zl in ("umsatz", "gesamtleistung", "db1", "db2", "db3", "betriebsergebnis", "material", "fremdleistung",
               "fertigung", "skonti", "boni", "ausgangsfrachten", "bestandsveraenderung"):
        k[zl] = s(zl)
    k["db1_quote"] = k["db1"] / k["gesamtleistung"] if k["gesamtleistung"] else None
    k["db2_quote"] = k["db2"] / k["gesamtleistung"] if k["gesamtleistung"] else None
    k["umsatzrendite"] = k["betriebsergebnis"] / k["umsatz"] if k["umsatz"] else None
    if bu is not None:
        return k
    hat_bilanz = all((M["finanzen"]["bilanz"]["ist" if (sz in ("ist", "hr") and m < IST) else
                      ("fc" if sz in ("ist", "hr", "fc") else "plan")]["aktiva"][m] is not None) for m in monate)
    g = lambda zl: summe(M, "guv", zl, sz, monate)
    for zl in ("umsatzerloese", "jahresueberschuss", "abschreibungen", "ebitda", "personalaufwand", "materialaufwand",
               "zinsaufwand", "ergebnis_vor_steuern"):
        k[zl] = g(zl)
    k["ebit"] = k["betriebsergebnis"]
    if hat_bilanz:
        szb = lambda m: "ist" if (sz in ("ist", "hr") and m < IST) else ("plan" if sz == "plan" else "fc")
        Bm = lambda zl, m: M["finanzen"]["bilanz"][szb(m)][zl][m]
        k["bnv"] = sum(bnv(M, szb(m), m) for m in monate) / n
        k["kapitalumschlag"] = k["umsatz"] * 12 / n / k["bnv"]
        k["roi"] = k["betriebsergebnis"] * 12 / n / k["bnv"]
        gk = sum(Bm("aktiva", m) for m in monate) / n
        ek = sum(Bm("eigenkapital", m) for m in monate) / n
        k["eigenkapitalrentabilitaet"] = k["jahresueberschuss"] * 12 / n / ek
        k["gesamtkapitalrentabilitaet"] = (k["jahresueberschuss"] + k["zinsaufwand"]) * 12 / n / gk
        k["eigenkapitalquote"] = Bm("eigenkapital", ende) / Bm("aktiva", ende)
        k["anlagendeckung_ii"] = (Bm("eigenkapital", ende) + Bm("pensionsrueckstellungen", ende) +
                                  Bm("darlehen", ende)) / Bm("anlagevermoegen", ende)
        kfr = (Bm("verbindlichkeiten_lul", ende) + Bm("kontokorrent", ende) + Bm("sonstige_verbindlichkeiten", ende) +
               Bm("erhaltene_anzahlungen", ende) + Bm("steuerrueckstellungen", ende) + Bm("sonstige_rueckstellungen", ende))
        k["kurzfristige_verbindlichkeiten"] = kfr
        k["liquiditaet_1"] = Bm("liquide_mittel", ende) / kfr
        k["liquiditaet_2"] = (Bm("liquide_mittel", ende) + Bm("forderungen_lul", ende) + Bm("sonstige_vg", ende)) / kfr
        k["liquiditaet_3"] = Bm("umlaufvermoegen", ende) / kfr
        k["working_capital"] = Bm("umlaufvermoegen", ende) - kfr
        k["nwc_operativ"] = Bm("vorraete", ende) + Bm("forderungen_lul", ende) - Bm("verbindlichkeiten_lul", ende) \
            - Bm("erhaltene_anzahlungen", ende)
        cf = summe(M, "cashflow", "cf_laufende_geschaeftstaetigkeit", sz, monate)
        k["cashflow_lfd"] = cf
        k["cashflow_ueberschlaegig"] = k["jahresueberschuss"] + k["abschreibungen"] + \
            (Bm("pensionsrueckstellungen", ende) - Bm("pensionsrueckstellungen", monate[0]) + 18.0)
        k["kapitalrueckflussquote"] = k["cashflow_ueberschlaegig"] * 12 / n / gk
        k["dyn_verschuldungsgrad"] = (Bm("verbindlichkeiten", ende) + Bm("rueckstellungen", ende) -
                                      Bm("liquide_mittel", ende)) / (k["cashflow_ueberschlaegig"] * 12 / n)
        tage = sum(kalendertage(m) for m in monate)
        k["debitorenziel"] = (sum(Bm("forderungen_lul", m) for m in monate) / n) / k["umsatz"] * tage
        hk = k["material"] + k["fremdleistung"] + k["fertigung"] - k["bestandsveraenderung"]   # var. HK des Absatzes
        k["erzeugnisumschlagszeit"] = (sum(Bm("fertigerzeugnisse", m) for m in monate) / n) / hk * tage
        mat_verbr = summe(M, "guv", "materialaufwand_rhb", sz, monate)
        k["materialumschlagszeit"] = (sum(Bm("rhb", m) for m in monate) / n) / mat_verbr * tage
        ek_vol = summe(M, "guv", "materialaufwand", sz, monate)
        k["kreditorenziel"] = (sum(Bm("verbindlichkeiten_lul", m) for m in monate) / n) / (ek_vol * 1.05) * tage
        k["cash_to_cash"] = k["debitorenziel"] + k["erzeugnisumschlagszeit"] + k["materialumschlagszeit"] \
            - k["kreditorenziel"]
        k["liquide_mittel"] = Bm("liquide_mittel", ende)
        k["liquiditaetsreserve"] = Bm("liquide_mittel", ende) + Bm("kreditlinie_frei", ende)
    # Produktion (Ist/Plan; Forecast nicht geführt)
    sza = "plan" if sz == "plan" else "ist"
    A = M["produktion"]["anlagen"][sza]
    nAN = len(A["belegung"])
    sm = lambda f: sum(A[f][ai][m] for ai in range(nAN) for m in monate)
    if sz in ("ist", "plan") and ende < (N if sz == "plan" else IST):
        bel, pk, kal = sm("belegung"), sm("plankap"), sm("kalender")
        k["auslastungsgrad"] = bel / pk
        k["anlagenauslastung"] = bel / kal
        k["verfuegbarkeit"] = sm("laufzeit") / pk
        k["leistungsgrad"] = sm("sollzeit") / sm("laufzeit")
        qr_num = sum(A["sollzeit"][ai][m] * A["qualitaetsrate"][ai][m] for ai in range(nAN) for m in monate)
        k["qualitaetsrate"] = qr_num / sm("sollzeit")
        k["oee"] = qr_num / pk
        k["ruestquote"] = sm("ruestzeit") / bel
        k["stoerquote"] = sm("stoerzeit") / bel
        Pm = M["produktion"]["mengen"][sza]
        nA = len(Pm["brutto"])
        smp = lambda f: sum(Pm[f][a][m] for a in range(nA) for m in monate)
        k["produktionsfehlerquote"] = (smp("ausschuss") + smp("zweite_wahl") + smp("reklamation")) / smp("brutto")
        # Personal Fertigung
        H = M["personal"]["monate"][sza]
        fert = [ki for ki, x in enumerate(M["stamm"]["kostenstellen"]) if x["db_gruppe"] == "FERT"]
        hs = lambda f, ks: sum(H[f][ki][m] for ki in ks for m in monate)
        k["produktivitaet"] = hs("produktiv", fert) / hs("soll", fert)
        k["produktivquote"] = hs("produktiv", fert) / hs("ist", fert)
        k["chargeable_ratio"] = (hs("produktiv", fert) + hs("indirekt", fert)) / hs("ist", fert)
        alle = range(len(M["stamm"]["kostenstellen"]))
        k["fte"] = sum(H["fte"][ki][ende] for ki in alle)
        k["koepfe"] = sum(H["kopf"][ki][ende] for ki in alle)
        k["krankenquote"] = hs("krank", alle) / hs("soll", alle)
        k["abwesenheitsquote"] = (hs("krank", alle) + hs("urlaub", alle) + hs("sonstige", alle)) / hs("soll", alle)
        k["mehrarbeitsquote"] = hs("mehrarbeit", alle) / hs("soll", alle)
        k["fremdeinsatzquote"] = hs("fremd", alle) / (hs("fremd", alle) + hs("ist", alle))
        k["personalkosten"] = hs("personalkosten", alle)
        k["leiharbeitskosten"] = hs("kosten_leiharbeit", alle)
        proj = [ki for ki, x in enumerate(M["stamm"]["kostenstellen"]) if x["db_gruppe"] == "PROJ"]
        k["produktivitaet_montage"] = hs("produktiv", proj) / hs("soll", proj)
    if sz == "ist" and ende < IST:
        a0, a1 = tag(monatserster(monate[0])), tag(monatsende(ende))
        mit = M["personal"]["mitarbeitende"]
        aus = [x for x in mit if x["austritt"] is not None and a0 <= x["austritt"] <= a1]
        koepfe = sum(1 for x in mit if x["eintritt"] <= a1 and (x["austritt"] is None or x["austritt"] > a0))
        k["austritte"] = len(aus)
        k["austrittsquote"] = len(aus) / koepfe
        k["fluktuationsquote"] = sum(1 for x in aus if x["austrittsgrund"] == "Kündigung Arbeitnehmer") / koepfe
        k["eintritte"] = sum(1 for x in mit if a0 <= x["eintritt"] <= a1)
        auf = M["vertrieb"]["auftraege"]["zeilen"]
        geliefert = [x for x in auf if a0 <= x[8] <= a1]
        k["liefertreue"] = sum(1 for x in geliefert if x[8] <= x[7]) / len(geliefert)
        k["lieferzeit"] = sum(x[8] - x[5] for x in geliefert) / len(geliefert)
        k["auftragseingang"] = sum(x[4] for x in auf if a0 <= x[5] <= a1)
        k["auftragsbestand"] = sum(x[4] for x in auf if x[5] <= a1 < x[8])
        ez = [z for z in M["einkauf"]["zeilen"] if z[0] == "ist" and z[1] in monate]
        k["ek_volumen"] = sum(z[6] for z in ez)
        k["saving_quote"] = 1 - sum(z[6] for z in ez) / sum(z[5] for z in ez)
        k["liefertreue_lieferanten"] = sum(z[12] for z in ez) / sum(z[11] for z in ez)
        k["lieferzeit_lieferanten"] = sum(z[13] for z in ez) / sum(z[11] for z in ez)
        P = M["projekte"]
        L = sum(p["leistung"][m] for p in P for m in monate)
        kost = sum(p["kosten_ist"][x][m] for p in P for m in monate for x in ("material", "fremdleistung", "montage"))
        k["projekte_db_quote"] = (L - kost) / L if L else None
        laufend = [p for p in P if p["start"] <= ende and p["ende_fc"] >= monate[0]]
        k["projekte_fakturierungsgrad"] = sum(sum(p["fakturierung"][:ende + 1]) for p in laufend) / \
            sum(p["gesamtwert"] for p in laufend)
        k["projekte_fertigstellungsgrad"] = sum(sum(p["leistung"][:ende + 1]) for p in laufend) / \
            sum(p["gesamtwert"] for p in laufend)
        k["projekte_terminverzug"] = sum(p["ende_fc_tag"] - p["ende_plan_tag"] for p in laufend) / len(laufend)
    return k


# =====================================================================================================
# Gesamtmodell
# =====================================================================================================
_CACHE = {}


def _sauber(x):
    if isinstance(x, dict):
        return {k: _sauber(v) for k, v in x.items() if not str(k).startswith("_")}
    if isinstance(x, list):
        return [_sauber(v) for v in x]
    return x


def _felder(tab, felder):
    """Liste (Entität) × Monat von dicts → {feld: [[Monat …] je Entität]}."""
    return {f: [[r3(z[m][f]) if isinstance(z[m][f], float) else z[m][f] for m in range(N)] for z in tab] for f in felder}


def modell():
    """Gesamtes Modell als dict (deterministisch). Aufbau und Felder: README.md."""
    if "M" in _CACHE:
        return _CACHE["M"]
    S = stammdaten()
    P = _projekte_terminplan(S)
    Z = _absatz(S, P)
    absatz, prod = _produktion(S, Z)
    E = _anlagen(S, prod)
    MA = _personal_einzelsaetze(S)
    PM = _personal_monate(S, MA, E, P)
    K = _kosten(S, PM, E, prod)
    pre = _preise_basis(S)
    T = _stueckkosten_teile(S, prod, K, pre)
    kfg = _projektkosten(S, P, PM, K)
    f = _db_kalibrieren(S, Z, prod, P, T)
    stk, fi, fp = _kosten_zuordnen(S, Z, prod, P, T, f)
    # Aktivierte Eigenleistungen Jan–Jun 2027 als Rest zur Gesamtleistung 132,0 Mio. €
    bv = sum((prod["ist"]["gut"][a][m] - prod["ist"]["absatz"][a][m]) * sum(stk["ist"][a][m]) / 1000
             for a in range(len(S["artikel"])) for m in range(36, IST))
    bv_ue = sum(p["_leistung"][m] - p["_fakturierung"][m] for p in P for m in range(36, IST))
    u27 = sum(z[7] for z in Z if z[0] == "ist" and 36 <= z[1] < IST) + sum(p["_fakturierung"][m] for p in P
                                                                          for m in range(36, IST))
    rest = GL_ZIEL_2027H1 - u27 - bv - bv_ue
    w = [_ael("ist", m) for m in range(36, IST)]
    ael = [0.0] * N
    for i, m in enumerate(range(36, IST)):
        ael[m] = rest * w[i] / sum(w)
    EK, EZ, BEST, bezug = _einkauf(S, prod, T, pre, f, P)
    AU, RP = _auftraege(S, Z, E, P)
    F, F0 = _forderungen(AU, RP)
    D = _db_monate(S, Z, prod, P, stk, K, ael)
    fin = _finanzen(S, D, K, prod, stk, EK, EZ, F, F0, P, PM)
    # ROI Jan–Jun 2027 = 10,5 %: zentrale Sonderkosten (Kostenstelle Geschäftsleitung) als Ausgleichsposten
    M0 = {"finanzen": {"bilanz": fin["bilanz"]}}
    bnv_h1 = sum(bnv(M0, "ist", m) for m in range(36, IST)) / 6
    be_h1 = sum(D["ist"][b]["betriebsergebnis"][m] for b in range(7) for m in range(36, IST))
    ausgleich = be_h1 - ROI_ZIEL_2027H1 * bnv_h1 / 2
    ki_gl = [i for i, k in enumerate(KOSTENSTELLEN) if k[0] == "1100"][0]
    if ausgleich >= 0:
        for m in range(36, IST):
            K.append(["ist", m, ki_gl, KA["SO"], 0.0, r3(ausgleich / 6)])
    D = _db_monate(S, Z, prod, P, stk, K, ael, -min(0.0, ausgleich))
    fin = _finanzen(S, D, K, prod, stk, EK, EZ, F, F0, P, PM)
    strat = _strategie(S, D, PM, K)

    M = {"meta": {"version": VERSION, "seed": SEED, "stichtag": STICHTAG.strftime("%d.%m.%Y"), "stand": "06-2027",
                  "berichtsjahr": 2027, "vorjahr": 2026, "budgetjahr": 2028, "einheit_geld": "Tsd. €",
                  "unternehmen": "Hersteller von Antriebs- und Beschlagsystemen (namenlos)",
                  "kalibrierung": {"materialfaktoren": {str(k): round(v, 5) for k, v in f.items()},
                                   "projektkostenfaktor": round(kfg, 5), "zentraler_ausgleich_2027h1": r3(ausgleich),
                                   "aktivierte_eigenleistung_2027h1": r3(rest)}},
         "zeit": {"monate": [f"{jm(m)[0]}-{jm(m)[1]:02d}" for m in range(N)],
                  "kurz": [MON_KURZ[m % 12] for m in range(N)], "lang": [MON_LANG[m % 12] for m in range(N)],
                  "jahr": [jm(m)[0] for m in range(N)], "ist_bis": IST - 1, "tag0": T0.isoformat(),
                  "stichtag_tag": tag(STICHTAG), "arbeitstage": [arbeitstage(m) for m in range(N)],
                  "kalendertage": [kalendertage(m) for m in range(N)]},
         "stamm": _sauber(S)}
    for a, art in zip(M["stamm"]["artikel"], S["artikel"]):
        a["minuten"] = {g: round(v, 3) for g, v in minuten(art).items()}
    M["vertrieb"] = {"spalten": SPALTEN_ABSATZ, "zeilen": Z,
                     "auftraege": {"spalten": SPALTEN_AUFTRAG, "zeilen": AU},
                     "projektrechnungen": {"spalten": SPALTEN_PROJEKTRECHNUNG, "zeilen": RP},
                     "forderungen": F, "forderungen_anfang": F0}
    M["produktion"] = {
        "mengen": {sz: {k: v for k, v in prod[sz].items()} for sz in ("ist", "plan")},
        "anlagen": {sz: _felder(E[sz], ["kalender", "schicht", "wartung", "plankap", "belegung", "laufzeit",
                                        "ruestzeit", "stoerzeit", "sollzeit", "leistungsgrad", "qualitaetsrate",
                                        "leerzeit", "zusatzschichten", "stoerungen"]) for sz in ("ist", "plan")},
        "stueckkosten": {"ist": [[[round(x, 4) for x in c] for c in reihe] for reihe in stk["ist"]],
                         "plan": [{str(j): [round(x, 4) for x in c] for j, c in d.items()} for d in stk["plan"]],
                         "teile": ["material", "fremdleistung", "fertigung"]},
        "afa_anlagen": [[r3(x) for x in reihe] for reihe in _afa_anlagen(S)],
    }
    M["einkauf"] = {"spalten": SPALTEN_EINKAUF, "zeilen": EZ,
                    "bestellungen": {"spalten": SPALTEN_BESTELLUNG, "zeilen": BEST},
                    "bezug": [[[li, round(a, 4)] for li, a in b] for b in bezug],
                    "verbrauch": {sz: [[round(x, 2) for x in r] for r in EK[sz]["verbrauch"]] for sz in EK},
                    "zugang": {sz: [[round(x, 2) for x in r] for r in EK[sz]["zugang"]] for sz in EK},
                    "bestand_menge": {sz: [[round(x, 2) for x in r] for r in EK[sz]["bestand_menge"]] for sz in EK},
                    "bestand_wert": {sz: [[r3(x) for x in r] for r in EK[sz]["bestand_wert"]] for sz in EK},
                    "preis_ek_nn": {sz: [[round(x, 4) for x in r] for r in EK[sz]["preis"]] for sz in EK},
                    "zinkpreis": ZINK, "zinkpreis_plan": ZINK_PLAN, "saving_ziel": SAVING}
    pf = ["fte", "kopf", "soll", "urlaub", "krank", "sonstige", "mehrarbeit", "ist", "produktiv", "indirekt", "fremd",
          "kosten_lohn", "kosten_gehalt", "kosten_sozial", "kosten_mehrarbeit", "kosten_leiharbeit", "personalkosten"]
    M["personal"] = {"mitarbeitende": _sauber(MA), "monate": {sz: _felder(PM[sz], pf) for sz in ("ist", "plan")},
                     "hinweis_monate": "'ist' enthält ab Juli 2027 (Index 42) den Forecast."}
    M["kosten"] = {"spalten": ["szenario", "monat", "kostenstelle", "kostenart", "variabel", "fix"], "zeilen": K}
    proj = []
    for p in P:
        x = {k: v for k, v in p.items() if not k.startswith("_")}
        x.update({"leistung": [r3(v) for v in p["_leistung"]], "leistung_plan": [r3(v) for v in p["_leistung_plan"]],
                  "fakturierung": [r3(v) for v in p["_fakturierung"]], "anzahlung": p["_anzahlung"],
                  "kosten_ist": {k: [r3(v) for v in vs] for k, vs in p["_kosten_ist"].items()},
                  "kosten_plan": {k: [r3(v) for v in vs] for k, vs in p["_kosten_plan"].items()},
                  "risiken": _projekt_risiken(p)})
        proj.append(x)
    M["projekte"] = proj
    M["finanzen"] = {"db": D, "db_zeilen": DB_ZEILEN, **fin}
    M["strategie"] = strat
    M["kennzahlen"] = {"anker_2027h1": _anker(M), "ziele_2027": dict(ZIELE_2027)}
    M["kontrollen"] = _kontrollen(M)
    _CACHE["M"] = M
    return M


def _projekt_risiken(p):
    r = random.Random(f"{SEED}/risiko/{p['id']}")
    n = 3 + int(p["_r"] * 4)
    kats = r.sample(range(len(RISIKOKATEGORIEN)), n)
    out = []
    for k in kats:
        ausmass, ew = r.randint(1, 5), r.randint(1, 5)
        massnahme = r.random() < 0.7
        out.append({"kategorie": k, "ausmass": ausmass, "eintritt": ew, "index_brutto": ausmass * ew,
                    "index_netto": max(1, ausmass * ew - (r.randint(2, 8) if massnahme else 0)),
                    "schaden_te": round(ausmass * p["gesamtwert"] * r.uniform(0.004, 0.012), 1),
                    "massnahme": massnahme})
    return out


def _anker(M):
    k = kennzahlen(M, "ist", range(36, IST))
    v = kennzahlen(M, "vj", range(36, IST))
    p = kennzahlen(M, "plan", range(36, IST))
    namen = ["umsatz", "gesamtleistung", "db1", "db1_quote", "betriebsergebnis", "roi", "umsatzrendite",
             "kapitalumschlag", "produktivitaet", "produktivquote", "auslastungsgrad", "anlagenauslastung", "oee",
             "produktionsfehlerquote", "fte", "krankenquote", "fremdeinsatzquote", "mehrarbeitsquote",
             "fluktuationsquote", "liefertreue", "debitorenziel", "cash_to_cash", "eigenkapitalquote",
             "liefertreue_lieferanten", "saving_quote", "projekte_db_quote", "projekte_fakturierungsgrad"]
    return {n: {"ist": k.get(n), "plan": p.get(n), "vj": v.get(n)} for n in namen}


def _kontrollen(M):
    """Abstimmungen: KLR-Betriebsergebnis = GuV-Betriebsergebnis, Bilanz ausgeglichen, Kapitalfluss = Δ liquide
    Mittel, Umsatz Absatzzeilen + Projekte = Umsatz DB-Rechnung."""
    out = {}
    abw = 0.0
    for sz, ms in (("ist", range(IST)), ("fc", range(IST, N)), ("plan", range(N))):
        for m in ms:
            a = sum(M["finanzen"]["db"][sz][b]["betriebsergebnis"][m] for b in range(7))
            g = M["finanzen"]["guv"][sz]["betriebsergebnis"][m]
            abw = max(abw, abs(a - g))
    out["max_abw_be_klr_guv"] = round(abw, 3)
    out["max_abw_bilanz"] = round(max(abs(M["finanzen"]["bilanz"][sz]["aktiva"][m] -
                                          M["finanzen"]["bilanz"][sz]["passiva"][m])
                                      for sz, ms in (("ist", range(IST)), ("fc", range(IST, N)), ("plan", range(36, N)))
                                      for m in ms), 3)
    out["max_abw_kapitalfluss"] = round(max(abs(M["finanzen"]["cashflow"][sz]["veraenderung_liquide_mittel"][m] -
                                                (M["finanzen"]["cashflow"][sz]["liquide_mittel_ende"][m] -
                                                 M["finanzen"]["cashflow"][sz]["liquide_mittel_anfang"][m]))
                                            for sz, ms in (("ist", range(IST)), ("fc", range(IST, N)),
                                                           ("plan", range(36, N))) for m in ms), 3)
    u_zeilen = sum(z[7] for z in M["vertrieb"]["zeilen"] if z[0] == "ist" and 0 <= z[1] < IST) + \
        sum(sum(p["fakturierung"][:IST]) for p in M["projekte"])
    out["abw_umsatz_zeilen_db"] = round(u_zeilen - summe(M, "db", "umsatz", "ist", range(IST)), 3)
    return out


def rahmen_daten(stem):
    """Daten für den Seitenrahmen (rahmen.js) einer Cockpitseite: Bereich, Kurztitel, Start-Cockpit, Startmenü,
    Seiten des Bereichs und alle Bereiche (aus seiten.json). In daten_*.py: daten["rahmen"] = G["rahmen_daten"](STEM)."""
    import json
    import os
    pfad = os.path.join(os.path.dirname(os.path.abspath(__file__)), "seiten.json")
    sj = json.load(open(pfad, encoding="utf-8"))
    seite = next((s for s in sj["seiten"] if s["stem"] == stem), None)
    if seite is None:
        raise SystemExit(f"{stem}: nicht in seiten.json (rahmen_einsetzen.py --seiten)")
    bereiche = sj["bereiche"]
    return {"stem": stem, "nr": seite["nr"], "titel": seite["titel"], "caption": seite["caption"],
            "bereich": seite["bereich"], "ist_start": seite["start"], "stand": STICHTAG.strftime("%d.%m.%Y"),
            "startmenue": next(b["start"] for b in bereiche if b["id"] == "cockpit"),
            "bereiche": [{"id": b["id"], "name": b["name"], "start": b["start"]} for b in bereiche],
            "seiten": [{"nr": s["nr"], "stem": s["stem"], "titel": s["titel"], "caption": s["caption"], "art": s["art"]}
                       for s in sj["seiten"] if s["bereich"] == seite["bereich"]]}


def _f(x, nk=1, proz=False):
    if x is None:
        return "–"
    return (f"{x * 100:,.{nk}f} %" if proz else f"{x:,.{nk}f}").replace(",", "X").replace(".", ",").replace("X", ".")


if __name__ == "__main__":
    import time
    t = time.time()
    M = modell()
    print(f"Modell {VERSION} (Seed {SEED}) aufgebaut in {time.time() - t:.1f} s")
    print(f"Absatzzeilen {len(M['vertrieb']['zeilen'])}, Aufträge {len(M['vertrieb']['auftraege']['zeilen'])}, "
          f"Kostenzeilen {len(M['kosten']['zeilen'])}, Einkaufszeilen {len(M['einkauf']['zeilen'])}, "
          f"Bestellungen {len(M['einkauf']['bestellungen']['zeilen'])}, Mitarbeitende {len(M['personal']['mitarbeitende'])}")
    print("\nAnker Jan–Jun 2027 (Ist | Plan | Vorjahr):")
    for n, v in M["kennzahlen"]["anker_2027h1"].items():
        proz = n not in ("umsatz", "gesamtleistung", "db1", "betriebsergebnis", "kapitalumschlag", "fte",
                         "debitorenziel", "cash_to_cash")
        nk = 1 if proz or n in ("fte", "debitorenziel", "cash_to_cash") else 0
        if n == "kapitalumschlag":
            nk = 2
        print(f"  {n:28s} {_f(v['ist'], nk, proz):>12s} | {_f(v['plan'], nk, proz):>12s} | {_f(v['vj'], nk, proz):>12s}")
    print("\nJahreswerte (T€): Umsatz | Gesamtleistung | DB I | DB-I-Quote | Betriebsergebnis | ROI | Jahresüberschuss")
    for j in JAHRE:
        for sz in (("ist", "plan") if j < 2027 else ("hr", "plan")):
            k = kennzahlen(M, sz, monate_von(sz, j))
            print(f"  {j} {sz:4s} {_f(k['umsatz'], 0):>9s} {_f(k['gesamtleistung'], 0):>9s} {_f(k['db1'], 0):>8s} "
                  f"{_f(k['db1_quote'], 1, True):>7s} {_f(k['betriebsergebnis'], 0):>8s} {_f(k.get('roi'), 1, True):>7s} "
                  f"{_f(k['jahresueberschuss'], 0):>8s}")
    print("\nBusiness Units Jan–Jun 2027: Gesamtleistung | DB-I-Quote Ist | Plan | DB III")
    for b, bu in enumerate(M["stamm"]["business_units"] + [{"name": "ohne BU (Zentrale)"}]):
        k, p = kennzahlen(M, "ist", range(36, IST), b), kennzahlen(M, "plan", range(36, IST), b)
        print(f"  {bu['name'][:30]:30s} {_f(k['gesamtleistung'], 0):>8s} {_f(k['db1_quote'], 1, True):>8s} "
              f"{_f(p['db1_quote'], 1, True):>8s} {_f(k['db3'], 0):>8s}")
    B = M["finanzen"]["bilanz"]["ist"]
    print(f"\nBilanz 30.06.2027: Bilanzsumme {_f(B['aktiva'][41], 0)}, Eigenkapital {_f(B['eigenkapital'][41], 0)}, "
          f"liquide Mittel {_f(B['liquide_mittel'][41], 0)}, Kontokorrent {_f(B['kontokorrent'][41], 0)}")
    print("Kontrollen:", M["kontrollen"])
    print("Kalibrierung:", M["meta"]["kalibrierung"])
