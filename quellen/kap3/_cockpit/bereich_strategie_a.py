"""Bereichsmodul „Leitung strategisch“, Teil A (Abb. 3.97–3.102) – strategische Bewertungen, Szenarien und Ziele.

Lädt das Basismodell (cockpit_modell.py), leitet daraus ab und überschreibt nichts. Beschreibung: README_strategie_a.md.

    G = runpy.run_path(os.path.join(HIER, "..", "_cockpit", "bereich_strategie_a.py"))
    SA = G["strategie_a"]()        # dict, deterministisch (Seed des Basismodells), Ergebnis gecacht

Inhalt (Schlüssel von SA):
  skala                Bewertungsskala 1–10 und Schwellen für Stärke/Schwäche bzw. Chance/Risiko
  bu                   6 Business Units (= strategische Geschäftseinheiten) mit Umsatz 2026/2027 und Gewicht
  pest                 Umweltanalyse: 24 Faktoren in 4 Bereichen, Gewicht, Bewertung Ist 2027, Vorjahr 2026,
                       Szenarien 2030 (pessimistisch, realistisch, optimistisch); gilt für das ganze Unternehmen
  markt                Marktanalyse: 13 Kriterien (3 Gruppen, 3 Untergruppen), Bewertung je Business Unit für Ist 2027,
                       Vorjahr 2026 und Szenarien 2030; Unternehmen = umsatzgewichteter Durchschnitt
  unternehmen          Unternehmensanalyse: 21 Kriterien (11 Bereiche, Absatz mit 11 Unterkriterien), Bewertung je
                       Business Unit für Ist 2027, Vorjahr 2026, Ziel 2030 und für die Wettbewerber A, B, C
  portfolio            je Business Unit: Marktattraktivität und Wettbewerbsstärke (0–10) für Ist 2027, Vorjahr 2026
                       und 2030 (Szenario realistisch bzw. Ziel), Marktwachstum, relativer Marktanteil, Umsatz und
                       Zielumsatz 2030 – Grundlage für BCG- und McKinsey-Matrix (Teil B)
  nachhaltige_ziele    3 Dimensionen (wirtschaftlich, ökologisch, sozial): Status quo 2027 und Vision 2030 mit Bewertung
  kennzahlen           strategische Kennzahlen des Start-Cockpits (Ist Jan–Jun 2027, Plan bzw. Ziel 2027, Vorjahr)
  zielpfad             Zielwerte 2027–2030 je Kennzahl (Unternehmen) und Zielumsätze/Marktanteile 2030 je Business Unit
  planung              strategische Planung: 5 BCR-Felder, Kriterien des Status quo (Stärke/Schwäche, Bewertung),
                       strategische Ziele (Priorität) und die 19 strategischen Projekte der Projektroadmap (Abb. 3.3–3.5)
  swot_basis           Stärken/Schwächen (Unternehmensanalyse, Planung) und Chancen/Risiken (Umwelt-, Marktanalyse)
                       als Ausgangsliste für die SWOT-Analyse (Teil B)

`python3 bereich_strategie_a.py` gibt die Summen und Abstimmungen aus.
"""
import json
import math
import os
import runpy

HIER = os.path.dirname(os.path.abspath(__file__))
_G = runpy.run_path(os.path.join(HIER, "cockpit_modell.py"))
SEED = _G["SEED"]
_CACHE = {}

JAHR_IST, JAHR_VJ, JAHR_ZIEL = 2027, 2026, 2030
H1 = range(36, 42)                      # Januar–Juni 2027
SZENARIEN = [("pess", "pessimistisch"), ("real", "realistisch"), ("opt", "optimistisch")]

SKALA = {
    "min": 1, "max": 10,
    "pole": {"umwelt": ("kritisch", "günstig"), "markt": ("unattraktiv", "attraktiv"),
             "unternehmen": ("sehr schlecht", "sehr gut")},
    "staerke_ab": 7.0,                  # Bewertung ≥ 7: Stärke bzw. Chance (sofern nicht anders markiert)
    "schwaeche_bis": 4.0,               # Bewertung ≤ 4: Schwäche bzw. Risiko
    "hinweis": "Punktwert = Gewicht × Bewertung; Summe der Gewichte je Analyse = 1, Gesamtwert 1–10. "
               "Bewertung je Business Unit ganzzahlig (Experten) bzw. aus Modellgrößen abgeleitet (eine Nachkommastelle); "
               "Unternehmen = umsatzgewichteter Durchschnitt der Business Units.",
}

# ---------------------------------------------------------------------------------------------------------------
# Umweltanalyse (PEST) – Werte des Originals (Abb. 3.99, 5. Aufl.) als Anker; geändert: Arbeitsmarkt (Fachkräfte
# knapp statt „sehr gut“), Zinsentwicklung (steigend statt „sehr niedrig“), Kapitalregulierung (Kreditvergabe strenger)
# key, Bereich, Faktor, Lage 2027, Chance/Risiko (O/T/None), Gewicht, Ist 2027, Vorjahr 2026, Szenarien 2030 (p, r, o)
# ---------------------------------------------------------------------------------------------------------------
PEST_BEREICHE = [("P", "Politisch"), ("W", "Wirtschaftlich"), ("S", "Sozio-kulturell"), ("T", "Technologisch")]
PEST = [
    ("stabilitaet", "P", "Politische Stabilität", "hoch", "O", 0.07, 9, 9, (7, 8, 9)),
    ("handel", "P", "Gesetzgebung Handel", "keine Änderungen", None, 0.03, 6, 6, (5, 6, 8)),
    ("steuern", "P", "Steuergesetzgebung", "Vorteile entfallen", "T", 0.07, 4, 5, (3, 4, 5)),
    ("umweltgesetze", "P", "Umweltgesetzgebung", "höhere Grenzwerte", "T", 0.03, 3, 4, (2, 3, 4)),
    ("kapital", "P", "Kapitalregulierung", "Kredite strenger", "T", 0.03, 3, 3, (2, 3, 4)),
    ("arbeitsmarkt", "P", "Arbeitsmarkt", "Fachkräfte knapp", "T", 0.05, 4, 5, (3, 4, 5)),
    ("bip", "W", "BIP-Trend", "leicht steigend", "O", 0.03, 5, 4, (4, 5, 7)),
    ("arbeitslosigkeit", "W", "Arbeitslosigkeit", "sehr gering", "O", 0.04, 9, 9, (8, 8, 9)),
    ("zinsen", "W", "Zinsentwicklung", "steigend", "T", 0.04, 2, 3, (2, 3, 4)),
    ("geldpolitik", "W", "Geldpolitik", "wenig Einfluss", None, 0.03, 5, 5, (4, 5, 6)),
    ("wechselkurse", "W", "Wechselkurse", "Euro wertet auf", "T", 0.05, 3, 4, (2, 3, 4)),
    ("kaufkraft", "W", "Verfügbare Kaufkraft", "hoch", "O", 0.04, 7, 7, (6, 7, 8)),
    ("demografie", "S", "Demografie", "stabil", None, 0.04, 6, 6, (5, 6, 6)),
    ("bevoelkerung", "S", "Bevölkerungswachstum", "gering", "T", 0.03, 4, 4, (3, 4, 4)),
    ("bildung", "S", "Bildungsstand", "sehr hoch", "O", 0.04, 9, 9, (8, 9, 9)),
    ("lebensstil", "S", "Kultur, Lebensstil", "Wohnen wichtiger", "O", 0.03, 8, 8, (7, 8, 9)),
    ("karriere", "S", "Karriereerwartungen", "hoch", "O", 0.03, 7, 7, (6, 7, 7)),
    ("innovation", "T", "Innovationspotenzial", "sehr hoch", "O", 0.06, 9, 9, (8, 9, 10)),
    ("automatisierung", "T", "Automatisierung", "sehr hoch", "O", 0.03, 9, 9, (5, 9, 10)),
    ("digitalisierung", "T", "Digitalisierung", "mittelmäßig", None, 0.06, 5, 4, (4, 5, 8)),
    ("patente", "T", "Neuentwicklungen", "wenige Patente", "T", 0.04, 3, 3, (3, 3, 3)),
    ("patentschutz", "T", "Patentschutz", "hoch", "O", 0.03, 6, 6, (6, 6, 7)),
    ("forschung_staat", "T", "Staatliche Forschung", "mittelmäßig", None, 0.05, 5, 5, (5, 5, 6)),
    ("forschung_privat", "T", "Private F&E-Ausgaben", "hoch", "O", 0.05, 8, 8, (7, 8, 9)),
]

# ---------------------------------------------------------------------------------------------------------------
# Marktanalyse je Business Unit – Gewichte und Basisbewertung aus dem Original (Abb. 3.100); Marktgröße, Marktwachstum
# und Faktorpreise aus dem Basismodell, übrige Kriterien Basis + Abweichung je BU (AT-M, AT-K, LT-A, LT-H, SV-E, SV-O).
# key, Gruppe, Untergruppe, Kriterium, Lage (Text, None = aus Modell), C/R, Gewicht, Basis, BU-Abweichung,
# Vorjahr (Änderung gegenüber Ist), Szenarien 2030 (Änderung gegenüber Ist: p, r, o)
# ---------------------------------------------------------------------------------------------------------------
MARKT_GRUPPEN = [("potenzial", "Marktpotenzial"), ("struktur", "Marktstruktur"), ("produkt", "Produktpotenzial")]
MARKT_UNTERGRUPPEN = [("wettbewerber", "Wettbewerber"), ("lieferanten", "Lieferanten"), ("abnehmer", "Abnehmer")]
MARKT = [
    ("groesse", "potenzial", None, "Marktgröße", None, "O", 0.20, 7, "modell", 0, (0, 0, 1)),
    ("wachstum", "potenzial", None, "Marktwachstum", None, None, 0.15, 6, "modell", 0, (-1, 0, 1)),
    ("wb_zahl", "struktur", "wettbewerber", "Zahl der Wettbewerber", "3 große, 10 kleine", "T", 0.10, 5,
     (0, -1, -1, 1, 2, -2), 0, (-1, -1, 0)),
    ("wb_groesse", "struktur", "wettbewerber", "Größe der Wettbewerber", "100–10.000 Beschäftigte", "T", 0.10, 6,
     (0, 0, -1, 1, 2, -1), 0, (-1, -1, 0)),
    ("wb_barrieren", "struktur", "wettbewerber", "Eintrittsbarrieren", "hoch (Produkttechnik)", "O", 0.05, 7,
     (0, -1, -1, 2, 2, -2), 0, (0, 0, 0)),
    ("lf_macht", "struktur", "lieferanten", "Verhandlungsstärke", "eher schwach", "O", 0.05, 6,
     (0, 0, -1, 0, 1, 0), 0, (0, 0, 0)),
    ("lf_stoerung", "struktur", "lieferanten", "Störanfälligkeit", "Qualitätsmängel nehmen zu", "T", 0.05, 5,
     (0, 0, -1, -1, 1, 0), 1, (-1, 0, 1)),
    ("lf_preise", "struktur", "lieferanten", "Faktorpreise", None, "T", 0.02, 3, "modell", 2, (-1, 1, 2)),
    ("ab_macht", "struktur", "abnehmer", "Verhandlungsstärke", "nimmt zu (Boni)", "T", 0.05, 5,
     (-1, 0, -2, 1, 2, -1), 1, (-1, 0, 0)),
    ("ab_bindung", "struktur", "abnehmer", "Produktbindung", "dauerhafte Beziehungen", "O", 0.10, 7,
     (0, 0, 1, 1, 2, -2), 0, (0, 0, 1)),
    ("ab_preis", "struktur", "abnehmer", "Preissensitivität", "kaum ausgeprägt", "O", 0.03, 8,
     (0, 0, -2, 1, 1, -1), 0, (0, 0, 0)),
    ("pp_substitution", "produkt", None, "Substitutionsgefahr", "wenige Ersatzprodukte", "O", 0.05, 7,
     (0, 0, -1, 1, 1, 0), 0, (-1, -1, 0)),
    ("pp_entwicklung", "produkt", None, "Entwicklungsfähigkeit", "Sensorik, Vernetzung", "O", 0.05, 7,
     (1, 0, -2, 2, 0, 0), 0, (0, 1, 1)),
]

# ---------------------------------------------------------------------------------------------------------------
# Unternehmensanalyse je Business Unit – Bereiche und Gewichte aus dem Original (Abb. 3.102; Summe dort 1,01, hier
# Finanzen 0,07 statt 0,08). Finanzen, Lieferbereitschaft und Marktanteil aus dem Basismodell, übrige Kriterien
# Basis + Abweichung je BU. key, Bereich (None = eigenständig), Kriterium, Lage, Gewicht, Basis, BU-Abweichung,
# Vorjahr (Änderung), Ziel 2030 (Änderung gegenüber Ist), Wettbewerber A, B, C
# ---------------------------------------------------------------------------------------------------------------
UNTERNEHMEN_BEREICHE = ["Beschaffung", "Produktion", "Absatz", "Finanzen", "Personal", "Technologie", "Planung",
                        "Kontrolle", "Organisation", "Informationsmanagement", "Unternehmenskultur"]
UNTERNEHMEN = [
    ("beschaffung", None, "Beschaffung", "Lieferanten unzuverlässiger", 0.10, 6, (0, 0, -1, 0, 1, 0), 1, 1, (6, 8, 4)),
    ("produktion", None, "Produktion", "hohe Produktivität", 0.20, 7, (1, 1, 0, 1, 1, 1), 0, 1, (7, 4, 5)),
    ("produktqualitaet", "Absatz", "Produktqualität", "Technologieführer LT20", 0.05, 8, (0, 0, -1, 2, 0, -1), 0, 0,
     (5, 7, 5)),
    ("marke", "Absatz", "Marke, Schutzrechte", "5 Schutzrechte", 0.01, 7, (0, 0, 0, 1, 0, -1), 0, 1, (5, 8, 5)),
    ("vertriebsorganisation", "Absatz", "Vertriebsorganisation", "3 Länder, 7 Niederlassungen", 0.01, 8,
     (0, 0, 0, 0, 0, -1), 0, 0, (2, 4, 3)),
    ("produktalter", "Absatz", "Produktalter", "viele junge Produkte", 0.02, 8, (0, 0, -2, 2, 0, 0), 0, 0, (9, 9, 9)),
    ("vertriebswege", "Absatz", "Vertriebswege, online", "kaum Online-Vertrieb", 0.03, 2, (0, 0, 0, 0, 1, 0), 0, 4,
     (5, 7, 5)),
    ("after_sales", "Absatz", "After-Sales-Service", "schwach, langsam", 0.05, 3, (0, 0, 0, 0, 3, 1), 0, 4,
     (4, 7, 4)),
    ("preis_leistung", "Absatz", "Preis-Leistung", "konkurrenzfähig", 0.05, 8, (0, 0, -1, 0, 0, 0), 0, 0, (5, 9, 5)),
    ("lieferbereitschaft", "Absatz", "Lieferbereitschaft", None, 0.02, 0, "modell", 0, 0, (5, 9, 4)),
    ("beschwerden", "Absatz", "Beschwerdemanagement", "nicht vorhanden", 0.03, 2, (0, 0, 0, 0, 1, 1), 0, 5,
     (6, 9, 4)),
    ("marktanteil", "Absatz", "Marktanteil", None, 0.01, 0, "modell", 0, 0, (5, 9, 5)),
    ("kundentreue", "Absatz", "Kundentreue", "sehr gute Kundenbindung", 0.02, 9, (0, 0, -1, 0, 1, -1), 0, 0,
     (5, 9, 3)),
    ("finanzen", None, "Finanzen", None, 0.07, 0, "modell", 0, 0, (7, 3, 6)),
    ("personal", None, "Personal", "qualifiziert, Stellen offen", 0.20, 7, (0, 0, 0, 1, 0, -1), 1, 1, (8, 8, 8)),
    ("technologie", None, "Technologie", "eigene Antriebstechnik", 0.05, 8, (0, 0, -1, 1, 0, -1), 0, 1, (8, 6, 7)),
    ("planung", None, "Planung", "integrierte Planung", 0.01, 6, (0, 0, 0, 0, 0, 0), 0, 1, (7, 7, 5)),
    ("kontrolle", None, "Kontrolle", "Cockpit monatlich", 0.02, 7, (0, 0, 0, 0, 0, 0), 0, 1, (5, 8, 7)),
    ("organisation", None, "Organisation", "hierarchisch, wenig Projekte", 0.03, 6, (0, 0, 0, 0, 0, 0), 0, 2,
     (9, 9, 9)),
    ("informationsmanagement", None, "Informationsmanagement", "BI-Cockpit vorhanden", 0.01, 8, (0, 0, 0, 0, 0, 0),
     0, 0, (6, 9, 5)),
    ("kultur", None, "Unternehmenskultur", "offen, lernbereit", 0.01, 9, (0, 0, 0, 0, 0, 0), 0, 0, (4, 8, 6)),
]
WETTBEWERBER = ["Wettbewerber A", "Wettbewerber B", "Wettbewerber C"]

# ---------------------------------------------------------------------------------------------------------------
# Nachhaltige Ziele (Start-Cockpit, Abb. 3.97) – Texte und Bewertungen des Originals
# ---------------------------------------------------------------------------------------------------------------
NACHHALTIGE_ZIELE = [
    ("wirtschaftlich", "Wirtschaftlich", "International Qualitätsführer durch Produktqualität und Technologie",
     "Qualitätsführer bleiben, mehr digitale Produkte für die Kunden", 7, 8, ["roi", "wachstum"]),
    ("oekologisch", "Ökologisch", "Energieverbrauch und CO₂-Emissionen zu hoch",
     "Klimaneutral werden; zunächst 20 % weniger Energie in drei Jahren", 5, 7, ["energie", "co2"]),
    ("sozial", "Sozial", "Einzelne Aktivitäten und Netzwerke, wenig Personalentwicklung",
     "Lokales Engagement erweitern, Personalentwicklung forcieren", 2, 5, ["sozial", "zufriedenheit"]),
]

# ---------------------------------------------------------------------------------------------------------------
# Strategische Planung (Abb. 3.98): BCR-Felder wie in der Balanced Chance and Risk Card (Abb. 3.2)
# Kriterium: key, Feld, Text, Stärke/Schwäche, Bewertung (None = aus der Unternehmensanalyse `ua`), ua-Schlüssel, Beleg
# Ziel: key, Feld, Text, Priorität, Kriterien, Projekte (Namen wie in der Projektroadmap, Abb. 3.3–3.5)
# ---------------------------------------------------------------------------------------------------------------
BCR_FELDER = [("fin", "Finanzen"), ("mkp", "Markt, Kunde, Produkt"), ("pro", "Prozesse"), ("org", "Organisation"),
              ("mit", "Mitarbeiter")]
KRITERIEN = [
    ("k_wachstum", "fin", "Umsatzwachstum unter Plan", "W", 4, None, "umsatz"),
    ("k_rendite", "fin", "Rendite zu gering", "W", 3, None, "roi"),
    ("k_ek", "fin", "Eigenkapitalquote solide", "S", 7, None, "ekq"),
    ("k_zahlung", "fin", "Kunden zahlen später", "W", 3, None, "debitoren"),
    ("k_technologie", "mkp", "Technologieführer bei LT20", "S", None, "produktqualitaet", None),
    ("k_praesenz", "mkp", "Internationale Präsenz", "S", None, "vertriebsorganisation", None),
    ("k_online", "mkp", "Kaum Online-Vertrieb, CRM", "W", None, "vertriebswege", None),
    ("k_digital", "mkp", "Wenig digitale Produkte", "W", 3, None, None),
    ("k_varianten", "mkp", "Hohe Variantenvielfalt", "W", 2, None, None),
    ("k_fremd", "mkp", "Koordination Subunternehmer", "W", 4, None, None),
    ("k_service", "pro", "Service, After-Sales schwach", "W", None, "after_sales", None),
    ("k_anlagen", "pro", "Anlagen veraltet, Energie", "W", 2, None, "energie"),
    ("k_liefertreue", "pro", "Liefertreue gesunken", "W", None, "lieferbereitschaft", "liefertreue"),
    ("k_hierarchie", "org", "Hierarchische Organisation", "S", None, "organisation", None),
    ("k_manager", "org", "Gut ausgebildete Manager", "S", 8, None, None),
    ("k_ruhestand", "org", "Ruhestand von Führungskräften", "W", 3, None, None),
    ("k_verguetung", "mit", "Leistungsorientierte Vergütung", "S", 7, None, None),
    ("k_barrieren", "mit", "Treppen und Barrieren", "W", 5, None, None),
    ("k_knowhow", "mit", "Know-how teils lückenhaft", "W", 3, None, None),
    ("k_stellen", "mit", "Viele Stellen unbesetzt", "W", 2, None, "fremdeinsatz"),
]
ZIELE = [
    ("z_wachstum", "fin", "Umsatz 5 % p. a. bis 2030", 1, ["k_wachstum"],
     ["Übernahme Digitalanbieter", "Vertriebsausbau DACH", "Markteintritt Osteuropa"]),
    ("z_rendite", "fin", "ROI 25 % bis 2030", 1, ["k_rendite"], ["Rationalisierung Montage", "Fixkosten Altanlagen"]),
    ("z_liquiditaet", "fin", "Debitorenziel 30 Tage", 2, ["k_zahlung"], ["Digitales Mahnwesen"]),
    ("z_crm", "mkp", "Vertrieb über CRM steuern", 1, ["k_online", "k_praesenz"], ["CRM-Einführung"]),
    ("z_online", "mkp", "Marktanteil online steigern", 1, ["k_online"], ["Online-Akquiseplattform"]),
    ("z_digital", "mkp", "Vier digitale Produkte", 1, ["k_digital", "k_technologie"],
     ["Produktlinie AT20", "Produktlinie AT40"]),
    ("z_modular", "mkp", "Produkte modularisieren", 2, ["k_varianten"], ["Modularisierung GT1"]),
    ("z_subunternehmer", "mkp", "Subunternehmer einbinden", 2, ["k_fremd"], []),
    ("z_service", "pro", "Serviceprozess digitalisieren", 2, ["k_service"], ["Digitaler Serviceprozess"]),
    ("z_aftersales", "pro", "After-Sales ausbauen", 2, ["k_service"], ["Ersatzteil-Webshop"]),
    ("z_anlagen", "pro", "Energiesparende Anlagen", 1, ["k_anlagen"], ["Energiesparende Anlagen"]),
    ("z_prozesse", "pro", "Prozesse standardisieren", 2, ["k_liefertreue"], ["Prozessstandardisierung"]),
    ("z_projekte", "org", "Projektgruppen etablieren", 2, ["k_hierarchie"], ["Projektmanagement-Office"]),
    ("z_fuehrung", "org", "Junge Führungskräfte aufbauen", 1, ["k_ruhestand", "k_manager"],
     ["Führungskräfteentwicklung"]),
    ("z_barrieren", "mit", "Barrierefreiheit herstellen", 3, ["k_barrieren"], ["Gebäudesanierung Werk 2"]),
    ("z_knowhow", "mit", "Know-how-Transfer verstärken", 2, ["k_knowhow"], []),
    ("z_personal", "mit", "Personal gewinnen", 1, ["k_stellen", "k_verguetung"], ["Recruiting Fachkräfte"]),
]

# Zielwachstum je Business Unit 2027–2030 (Umsatz p. a.) – Portfolio-Strategie: LT-A abschöpfen, LT-H ausbauen
WACHSTUM_ZIEL_BU = [0.050, 0.040, 0.010, 0.105, 0.055, 0.060]
MARKTANTEIL_ZIEL_BU = [0.195, 0.145, 0.215, 0.125, 0.350, 0.050]     # Marktanteil 2030 (Ziel)


def _de(v, nk=1):
    """Zahl im deutschen Format mit echtem Minus."""
    t = f"{abs(v):,.{nk}f}".replace(",", " ").replace(".", ",").replace(" ", ".")
    return ("−" if round(v, nk) < 0 else "") + t


def _vz(v, nk=1):
    """Zahl mit Vorzeichen (+, −, ±)."""
    r = round(v, nk)
    return ("+" if r > 0 else "−" if r < 0 else "±") + _de(abs(v), nk)


def _r(x, n=3):
    return None if x is None else round(x, n)


def _clip(x, lo=1.0, hi=10.0):
    return max(lo, min(hi, x))


def _laden_projekte():
    """19 strategische Projekte aus der Projektroadmap (Abb. 3.3–3.5), Stand 30.06.2027."""
    pfad = os.path.join(HIER, "..", "Projektroadmap_Uebersicht", "projekte.json")
    P = json.load(open(pfad, encoding="utf-8"))
    q = len(P["staende"]) - 1
    stand = {z[1]: z for z in P["zeilen"] if z[0] == q}
    out = []
    for i, p in enumerate(P["projekte"]):
        z = stand.get(i)
        out.append({"name": p[0], "gb": P["gb"][p[1]], "fb": P["fb"][p[2]], "bsc": P["bsc"][p[3]],
                    "verantwortung": p[4], "plan_kosten": p[5], "nutzwert": p[6], "kapitalwert": p[7],
                    "status": P["status"][z[2]] if z else "nicht im Portfolio",
                    "fertigstellung": (z[3] / 100 if z[3] is not None else None) if z else None,
                    "kostenabweichung": z[4] if z else None, "verzug_wochen": z[5] if z else None,
                    "risiko": z[6] if z else None})
    return P["staende"][q], out


def strategie_a(M=None):
    if "SA" in _CACHE:
        return _CACHE["SA"]
    M = M or _G["modell"]()
    K = _G["kennzahlen"]
    S = M["stamm"]
    st = M["strategie"]
    BU = S["business_units"]
    nb = len(BU)

    # ---------------- Business Units: Umsatz 2026/2027 (Hochrechnung) und Gewichte ----------------
    u27 = [st["markt"][b][2027]["umsatz"] for b in range(nb)]
    u26 = [st["markt"][b][2026]["umsatz"] for b in range(nb)]
    w27 = [u / sum(u27) for u in u27]
    w26 = [u / sum(u26) for u in u26]
    bu = [{"id": x["id"], "name": x["name"], "gb": S["geschaeftsbereiche"][x["gb"]]["name"], "umsatz_2026": _r(u26[b], 1),
           "umsatz_2027": _r(u27[b], 1), "gewicht_2027": _r(w27[b], 4), "gewicht_2026": _r(w26[b], 4)}
          for b, x in enumerate(BU)]
    mittel = lambda werte, w: sum(v * g for v, g in zip(werte, w))

    # ---------------- Modellgrößen je BU ----------------
    kz = {(sz, b): K(M, sz, H1, b) for sz in ("ist", "plan", "vj") for b in range(nb)}
    mkt = {j: [st["markt"][b][j] for b in range(nb)] for j in (2026, 2027)}
    # Liefertreue je BU (Lieferungen Jan–Jun; Projekte ohne Lieferungen: Unternehmenswert)
    art_bu = [a["bu"] for a in S["artikel"]]
    auf = M["vertrieb"]["auftraege"]["zeilen"]

    def liefertreue(jahr):
        a0 = (_G["dt"].date(jahr, 1, 1) - _G["T0"]).days
        a1 = (_G["dt"].date(jahr, 6, 30) - _G["T0"]).days
        ges = [x for x in auf if a0 <= x[8] <= a1]
        alle = sum(1 for x in ges if x[8] <= x[7]) / len(ges)
        out = []
        for b in range(nb):
            g = [x for x in ges if art_bu[x[2]] == b]
            out.append(sum(1 for x in g if x[8] <= x[7]) / len(g) if g else alle)
        return out, alle
    lt27, lt27_u = liefertreue(2027)
    lt26, lt26_u = liefertreue(2026)

    # ---------------- Umweltanalyse ----------------
    pest_f = []
    for key, ber, name, lage, ot, gw, ist, vj, sz in PEST:
        pest_f.append({"key": key, "bereich": ber, "name": name, "lage": lage, "ot": ot, "gewicht": gw, "ist": ist,
                       "vj": vj, "szenarien": dict(zip([s[0] for s in SZENARIEN], sz))})
    def pest_summe(f, feld, sz=None):
        return sum(x["gewicht"] * (x["szenarien"][sz] if sz else x[feld]) for x in f)
    pest = {"bereiche": [{"key": k, "name": n, "gewicht": _r(sum(x["gewicht"] for x in pest_f if x["bereich"] == k), 2)}
                         for k, n in PEST_BEREICHE],
            "faktoren": pest_f, "szenarien": [{"key": k, "name": n} for k, n in SZENARIEN],
            "summe": {"ist": _r(pest_summe(pest_f, "ist")), "vj": _r(pest_summe(pest_f, "vj")),
                      **{k: _r(pest_summe(pest_f, None, k)) for k, _ in SZENARIEN}}}

    # ---------------- Marktanalyse je BU ----------------
    def markt_modell(key, j):
        d = mkt[j]
        w = w27 if j == 2027 else w26
        if key == "groesse":
            lv = [math.log(x["marktvolumen"]) for x in d]
            m = mittel(lv, w27)                       # fester Bezug (2027), damit Veränderungen sichtbar bleiben
            return [_r(_clip(7 + 1.6 * (v - m)), 1) for v in lv], \
                   [f"Volumen {_de(x['marktvolumen'] / 1000, 0)} Mio. €" for x in d]
        if key == "wachstum":
            g = [x["marktwachstum"] * 100 for x in d]
            return [_r(_clip(6 + 0.55 * (v - 3.5)), 1) for v in g], \
                   [f"{_vz(v, 1)} % p. a." for v in g]
        if key == "lf_preise":
            # Materialquote (Material / Umsatz) Ist gegenüber Plan je BU; Projekte (SV-O) über Fremdleistung
            out, txt = [], []
            for b in range(nb):
                if j == 2027:
                    i, p = kz[("ist", b)], kz[("plan", b)]
                    qi = (i["material"] + i["fremdleistung"]) / i["umsatz"]
                    qp = (p["material"] + p["fremdleistung"]) / p["umsatz"]
                    d_pkt = (qi - qp) * 100
                    out.append(_r(_clip(4.5 - 0.45 * d_pkt), 1))
                    txt.append("Zinkpreis +35 %" if b == 2 else f"Materialquote {_vz(d_pkt, 1)} %-Pkt.")
                else:
                    out.append(None)
                    txt.append("")
            return out, txt
        raise KeyError(key)

    markt_k = []
    for key, gr, ug, name, lage, ot, gw, basis, abw, vj_d, sz in MARKT:
        if abw == "modell":
            ist, lagen = markt_modell(key, 2027)
            if key == "lf_preise":
                vj = [_r(_clip(v + vj_d), 1) for v in ist]
            else:
                vj, _ = markt_modell(key, 2026)
        else:
            ist = [float(_clip(basis + a)) for a in abw]
            vj = [float(_clip(v + vj_d)) for v in ist]
            lagen = [lage] * nb
        if key == "wachstum":
            ots = ["O" if v >= 6 else ("T" if v <= 4.5 else None) for v in ist]
        else:
            ots = [ot] * nb
        markt_k.append({"key": key, "gruppe": gr, "untergruppe": ug, "name": name, "gewicht": gw,
                        "quelle": "modell" if abw == "modell" else "bewertung",
                        "lage": lagen, "ot": ots, "ist": ist, "vj": vj,
                        "szenarien": {k: [_r(_clip(v + d), 1) for v in ist] for (k, _), d in zip(SZENARIEN, sz)}})
    for x in markt_k:     # Unternehmen = umsatzgewichteter Durchschnitt
        x["unternehmen"] = {"ist": _r(mittel(x["ist"], w27), 2), "vj": _r(mittel(x["vj"], w26), 2),
                            **{k: _r(mittel(x["szenarien"][k], w27), 2) for k, _ in SZENARIEN}}
    def markt_total(feld, b=None, sz=None):
        if b is None:
            return sum(x["gewicht"] * (x["unternehmen"][sz or feld]) for x in markt_k)
        return sum(x["gewicht"] * (x["szenarien"][sz][b] if sz else x[feld][b]) for x in markt_k)
    markt = {"gruppen": [{"key": k, "name": n} for k, n in MARKT_GRUPPEN],
             "untergruppen": [{"key": k, "name": n} for k, n in MARKT_UNTERGRUPPEN],
             "kriterien": markt_k, "szenarien": [{"key": k, "name": n} for k, n in SZENARIEN],
             "summe": {"bu": [{"ist": _r(markt_total("ist", b)), "vj": _r(markt_total("vj", b)),
                               **{k: _r(markt_total(None, b, k)) for k, _ in SZENARIEN}} for b in range(nb)],
                       "unternehmen": {"ist": _r(markt_total("ist")), "vj": _r(markt_total("vj")),
                                       **{k: _r(markt_total(None, None, k)) for k, _ in SZENARIEN}}}}

    # ---------------- Unternehmensanalyse je BU ----------------
    def ua_modell(key, jahr):
        sz = "ist" if jahr == 2027 else "vj"
        if key == "finanzen":
            ur = [kz[(sz, b)]["db3"] / kz[(sz, b)]["umsatz"] * 100 for b in range(nb)]
            return [_r(_clip(5 + 0.18 * v), 1) for v in ur], \
                   [f"Umsatzrendite {_de(v, 1)} %" for v in ur]
        if key == "lieferbereitschaft":
            lt = lt27 if jahr == 2027 else lt26
            return [_r(_clip(5 + (v - 0.85) * 40), 1) for v in lt], \
                   [f"Liefertreue {v * 100:.0f} %" for v in lt]
        if key == "marktanteil":
            rm = [x["relativer_marktanteil"] for x in mkt[jahr]]
            return [_r(_clip(2 + 3 * v), 1) for v in rm], [f"relativer Anteil {_de(v, 2)}" for v in rm]
        raise KeyError(key)

    ua_k = []
    for key, ber, name, lage, gw, basis, abw, vj_d, ziel_d, wb in UNTERNEHMEN:
        if abw == "modell":
            ist, lagen = ua_modell(key, 2027)
            vj, _ = ua_modell(key, 2026)
            ziel = {"finanzen": [_r(_clip(max(v, 6.5) + 1.5), 1) for v in ist],
                    "lieferbereitschaft": [_r(_clip(max(v, 7) + 1), 1) for v in ist],
                    "marktanteil": [_r(_clip(v + 0.5), 1) for v in ist]}[key]
        else:
            ist = [float(_clip(basis + a)) for a in abw]
            vj = [float(_clip(v + vj_d)) for v in ist]
            ziel = [float(_clip(v + ziel_d)) for v in ist]
            lagen = [lage] * nb
        ua_k.append({"key": key, "bereich": ber or name, "unterkriterium": ber is not None, "name": name,
                     "gewicht": gw, "quelle": "modell" if abw == "modell" else "bewertung", "lage": lagen,
                     "ist": ist, "vj": vj, "ziel": ziel, "wettbewerber": list(wb)})
    for x in ua_k:
        x["unternehmen"] = {"ist": _r(mittel(x["ist"], w27), 2), "vj": _r(mittel(x["vj"], w26), 2),
                            "ziel": _r(mittel(x["ziel"], w27), 2)}
        x["sw"] = ["S" if v >= SKALA["staerke_ab"] else ("W" if v <= SKALA["schwaeche_bis"] else None) for v in x["ist"]]
        u = x["unternehmen"]["ist"]
        x["sw_unternehmen"] = "S" if u >= SKALA["staerke_ab"] else ("W" if u <= SKALA["schwaeche_bis"] else None)
    def ua_total(feld, b=None):
        if b is None:
            return sum(x["gewicht"] * x["unternehmen"][feld] for x in ua_k)
        return sum(x["gewicht"] * x[feld][b] for x in ua_k)
    wb_total = [sum(x["gewicht"] * x["wettbewerber"][i] for x in ua_k) for i in range(3)]
    unternehmen = {"bereiche": UNTERNEHMEN_BEREICHE, "kriterien": ua_k, "wettbewerber": WETTBEWERBER,
                   "summe": {"bu": [{f: _r(ua_total(f, b)) for f in ("ist", "vj", "ziel")} for b in range(nb)],
                             "unternehmen": {f: _r(ua_total(f)) for f in ("ist", "vj", "ziel")},
                             "wettbewerber": [_r(v) for v in wb_total],
                             "wettbewerber_mittel": _r(sum(wb_total) / 3)}}

    # ---------------- Zielpfad und Portfolio ----------------
    ku = {sz: K(M, sz, H1) for sz in ("ist", "plan", "vj")}
    k25 = K(M, "ist", range(12, 18))                 # Januar–Juni 2025
    hr27 = sum(u27)
    plan27 = sum(sum((M["finanzen"]["db"]["plan"][b]["umsatz"][m] or 0) for m in range(36, 48)) for b in range(7))
    ziel_bu_2030 = [u27[b] * (1 + WACHSTUM_ZIEL_BU[b]) ** 3 for b in range(nb)]
    ziel_2030 = sum(ziel_bu_2030)
    cagr = (ziel_2030 / hr27) ** (1 / 3) - 1
    esg = st["esg"]
    ei26, co26 = esg[2026]["jahr"]["energieintensitaet_mwh_je_mio"], esg[2026]["jahr"]["co2_t"]
    zielpfad = {
        "jahre": [2027, 2028, 2029, 2030],
        "umsatz_mio": [_r(hr27 / 1000 * (1 + cagr) ** i, 1) for i in range(4)],
        "umsatz_hr_2027_mio": _r(hr27 / 1000, 1), "umsatz_plan_2027_mio": _r(plan27 / 1000, 1),
        "umsatzwachstum": [_r(ku["plan"]["umsatz"] / ku["vj"]["umsatz"] - 1, 4), _r(cagr, 4), _r(cagr, 4), _r(cagr, 4)],
        "roi": [_r(ku["plan"]["roi"], 4), 0.18, 0.22, 0.25],
        "energieintensitaet_mwh_je_mio": [_r(ei26 * 0.95 ** (i + 1), 2) for i in range(4)],
        "co2_t": [_r(co26 * 0.98 ** (i + 1), 1) for i in range(4)],
        "soziales_engagement_te": [st["ziele_2027"]["soziales_engagement"], 1300.0, 1400.0, 1500.0],
        "mitarbeiterzufriedenheit": [st["ziele_2027"]["mitarbeiterzufriedenheit"], 0.765, 0.78, 0.80],
        "liefertreue": [M["kennzahlen"]["ziele_2027"]["liefertreue"], 0.96, 0.97, 0.98],
        "hinweis": "2027: Plan bzw. Ziel des Basismodells; Umsatz 2027 = Hochrechnung (Ist Jan–Jun + Forecast), danach "
                   "Zielwachstum der Business Units; ROI 2030 25 %; Energieintensität −5 % und CO₂ −2 % p. a. ab 2026.",
    }

    portfolio = []
    ws = unternehmen["summe"]["bu"]
    ma = markt["summe"]["bu"]
    for b in range(nb):
        m27, m26 = mkt[2027][b], mkt[2026][b]
        vol30 = m27["marktvolumen"] * (1 + m27["marktwachstum"]) ** 3
        portfolio.append({
            "bu": b, "id": BU[b]["id"], "name": BU[b]["name"],
            "umsatz_2026": _r(u26[b], 1), "umsatz_2027": _r(u27[b], 1), "umsatz_ziel_2030": _r(ziel_bu_2030[b], 1),
            "wachstum_ziel": WACHSTUM_ZIEL_BU[b],
            "marktwachstum_2027": m27["marktwachstum"], "marktwachstum_2026": m26["marktwachstum"],
            "marktanteil_2027": m27["marktanteil"], "relativer_marktanteil_2027": m27["relativer_marktanteil"],
            "relativer_marktanteil_2026": m26["relativer_marktanteil"],
            "marktanteil_ziel_2030": MARKTANTEIL_ZIEL_BU[b],
            "relativer_marktanteil_ziel_2030": _r(MARKTANTEIL_ZIEL_BU[b] / m27["anteil_staerkster_wettbewerber"], 3),
            "marktvolumen_2030": _r(vol30, 1),
            "marktattraktivitaet": {"ist": ma[b]["ist"], "vj": ma[b]["vj"], "2030": ma[b]["real"],
                                    "2030_pess": ma[b]["pess"], "2030_opt": ma[b]["opt"]},
            "wettbewerbsstaerke": {"ist": ws[b]["ist"], "vj": ws[b]["vj"], "2030": ws[b]["ziel"]},
            "roi_hinweis": "ROI nur für das Unternehmen (Basismodell); je BU Umsatzrendite aus der DB-Rechnung",
            "umsatzrendite_ist": _r(kz[("ist", b)]["db3"] / kz[("ist", b)]["umsatz"], 4),
            "umsatzrendite_plan": _r(kz[("plan", b)]["db3"] / kz[("plan", b)]["umsatz"], 4),
        })

    # ---------------- Strategische Kennzahlen (Start-Cockpit) ----------------
    e = {j: esg[j] for j in (2025, 2026, 2027)}
    chg = lambda a, b: a / b - 1
    kennzahlen = {
        "roi": {"ist": ku["ist"]["roi"], "plan": ku["plan"]["roi"], "vj": ku["vj"]["roi"], "art": "Plan"},
        "wachstum": {"ist": chg(ku["ist"]["umsatz"], ku["vj"]["umsatz"]), "plan": chg(ku["plan"]["umsatz"], ku["vj"]["umsatz"]),
                     "vj": chg(ku["vj"]["umsatz"], k25["umsatz"]), "art": "Plan"},
        "energie": {"ist": chg(e[2027]["h1"]["energieintensitaet_mwh_je_mio"], e[2026]["h1"]["energieintensitaet_mwh_je_mio"]),
                    "plan": st["ziele_2027"]["energieintensitaet"],
                    "vj": chg(e[2026]["h1"]["energieintensitaet_mwh_je_mio"], e[2025]["h1"]["energieintensitaet_mwh_je_mio"]),
                    "art": "Ziel", "wert_ist": e[2027]["h1"]["energieintensitaet_mwh_je_mio"],
                    "wert_vj": e[2026]["h1"]["energieintensitaet_mwh_je_mio"]},
        "co2": {"ist": chg(e[2027]["h1"]["co2_t"], e[2026]["h1"]["co2_t"]), "plan": st["ziele_2027"]["co2"],
                "vj": chg(e[2026]["h1"]["co2_t"], e[2025]["h1"]["co2_t"]), "art": "Ziel",
                "wert_ist": e[2027]["h1"]["co2_t"], "wert_vj": e[2026]["h1"]["co2_t"]},
        "sozial": {"ist": e[2027]["soziales_engagement"], "plan": st["ziele_2027"]["soziales_engagement"],
                   "vj": e[2026]["soziales_engagement"], "art": "Ziel"},
        "zufriedenheit": {"ist": e[2027]["mitarbeiterzufriedenheit"], "plan": st["ziele_2027"]["mitarbeiterzufriedenheit"],
                          "vj": e[2026]["mitarbeiterzufriedenheit"], "art": "Ziel"},
    }
    for v in kennzahlen.values():
        for f in ("ist", "plan", "vj"):
            v[f] = _r(v[f], 5)

    # ---------------- Nachhaltige Ziele ----------------
    nachhaltig = [{"key": k, "name": n, "status": s, "vision": v, "ist": i, "ziel_2030": z, "kennzahlen": kk}
                  for k, n, s, v, i, z, kk in NACHHALTIGE_ZIELE]

    # ---------------- Strategische Planung ----------------
    ua_u = {x["key"]: x["unternehmen"]["ist"] for x in ua_k}
    belege = {
        "umsatz": f"Umsatz {_vz((ku['ist']['umsatz'] / ku['vj']['umsatz'] - 1) * 100)} % statt "
                  f"{_vz((ku['plan']['umsatz'] / ku['vj']['umsatz'] - 1) * 100)} % im Plan",
        "roi": f"ROI {_de(ku['ist']['roi'] * 100)} % (Plan {_de(ku['plan']['roi'] * 100)} %)",
        "ekq": f"Eigenkapitalquote {_de(ku['ist']['eigenkapitalquote'] * 100)} %",
        "debitoren": f"Debitorenziel {_de(ku['ist']['debitorenziel'])} Tage (Vorjahr {_de(ku['vj']['debitorenziel'])})",
        "energie": f"Energieintensität {_vz(kennzahlen['energie']['ist'] * 100)} % zum Vorjahr",
        "liefertreue": f"Liefertreue {_de(ku['ist']['liefertreue'] * 100)} % (Ziel 95 %)",
        "fremdeinsatz": f"Fremdeinsatzquote {_de(ku['ist']['fremdeinsatzquote'] * 100)} %",
    }
    stand, projekte = _laden_projekte()
    pnamen = {p["name"]: i for i, p in enumerate(projekte)}
    kriterien = []
    for key, feld, text, sw, bew, ua, beleg in KRITERIEN:
        wert = round(ua_u[ua]) if bew is None else bew
        kriterien.append({"key": key, "feld": feld, "text": text, "sw": sw, "bewertung": int(wert),
                          "quelle": f"Unternehmensanalyse: {next(x['name'] for x in ua_k if x['key'] == ua)}" if ua else
                          "Einschätzung der Leitung", "beleg": belege.get(beleg) if beleg else None})
    ziele = []
    for key, feld, text, prio, kr, pr in ZIELE:
        ziele.append({"key": key, "feld": feld, "text": text, "prio": prio, "kriterien": kr,
                      "projekte": [pnamen[n] for n in pr]})
    zugeordnet = sorted(i for z in ziele for i in z["projekte"])
    if zugeordnet != list(range(len(projekte))):
        raise SystemExit(f"bereich_strategie_a: Projekte nicht eindeutig zugeordnet: {zugeordnet}")
    for i, p in enumerate(projekte):
        p["ziel"] = next(z["key"] for z in ziele if i in z["projekte"])
    planung = {"felder": [{"key": k, "name": n} for k, n in BCR_FELDER], "kriterien": kriterien, "ziele": ziele,
               "projekte": projekte, "stand_projekte": stand,
               "quelle_projekte": "../Projektroadmap_Uebersicht/projekte.json (Abb. 3.3–3.5)"}

    # ---------------- Ausgangsliste SWOT ----------------
    swot = {"S": [], "W": [], "O": [], "T": []}
    for x in ua_k:
        if x["sw_unternehmen"]:
            swot[x["sw_unternehmen"]].append({"text": x["lage"][0] if x["quelle"] == "bewertung" else x["name"],
                                              "kriterium": x["name"], "quelle": "Unternehmensanalyse",
                                              "bewertung": x["unternehmen"]["ist"], "gewicht": x["gewicht"]})
    for k in kriterien:
        if k["quelle"] == "Einschätzung der Leitung":
            swot[k["sw"]].append({"text": k["text"], "kriterium": k["text"], "quelle": "Strategische Planung",
                                  "bewertung": k["bewertung"], "gewicht": None})
    for f in pest_f:
        if f["ot"]:
            swot[f["ot"]].append({"text": f"{f['name']}: {f['lage']}", "kriterium": f["name"], "quelle": "Umweltanalyse",
                                  "bewertung": f["ist"], "gewicht": f["gewicht"]})
    for x in markt_k:
        ot = x["ot"][0] if len(set(x["ot"])) == 1 else None
        if x["key"] == "wachstum":
            continue                                   # je BU unterschiedlich (siehe markt.kriterien[].ot)
        if ot:
            swot[ot].append({"text": f"{x['name']}: {x['lage'][0]}" if x["quelle"] == "bewertung" else x["name"],
                             "kriterium": x["name"], "quelle": "Marktanalyse", "bewertung": x["unternehmen"]["ist"],
                             "gewicht": x["gewicht"]})

    SA = {"version": "1.0", "stand": "30.06.2027", "skala": SKALA, "bu": bu, "pest": pest, "markt": markt,
          "unternehmen": unternehmen, "portfolio": portfolio, "nachhaltige_ziele": nachhaltig,
          "kennzahlen": kennzahlen, "zielpfad": zielpfad, "planung": planung, "swot_basis": swot,
          "liefertreue_unternehmen": {"2027": _r(lt27_u, 4), "2026": _r(lt26_u, 4)}}
    _CACHE["SA"] = SA
    return SA


if __name__ == "__main__":
    SA = strategie_a()
    p = SA["pest"]["summe"]
    print("Umweltattraktivität (PEST):", {k: round(v, 2) for k, v in p.items()},
          "Gewichte", round(sum(f["gewicht"] for f in SA["pest"]["faktoren"]), 3))
    m = SA["markt"]["summe"]
    print("Marktattraktivität Unternehmen:", {k: round(v, 2) for k, v in m["unternehmen"].items()},
          "Gewichte", round(sum(x["gewicht"] for x in SA["markt"]["kriterien"]), 3))
    u = SA["unternehmen"]["summe"]
    print("Wettbewerbsstärke Unternehmen:", u["unternehmen"], "Wettbewerber", u["wettbewerber"],
          "Ø", u["wettbewerber_mittel"], "Gewichte", round(sum(x["gewicht"] for x in SA["unternehmen"]["kriterien"]), 3))
    for x in SA["portfolio"]:
        print(f"  {x['id']:5} {x['name'][:28]:28} MA {x['marktattraktivitaet']['ist']:.2f} (VJ {x['marktattraktivitaet']['vj']:.2f},"
              f" 2030 {x['marktattraktivitaet']['2030']:.2f})  WS {x['wettbewerbsstaerke']['ist']:.2f} "
              f"(VJ {x['wettbewerbsstaerke']['vj']:.2f}, 2030 {x['wettbewerbsstaerke']['2030']:.2f})  "
              f"Umsatz {x['umsatz_2027'] / 1000:.1f} → {x['umsatz_ziel_2030'] / 1000:.1f} Mio. €  "
              f"rel. MA {x['relativer_marktanteil_2027']:.2f} → {x['relativer_marktanteil_ziel_2030']:.2f}")
    k = SA["kennzahlen"]
    print("Kennzahlen:", {n: (round(v["ist"], 4), round(v["plan"], 4), round(v["vj"], 4)) for n, v in k.items()})
    z = SA["zielpfad"]
    print("Zielpfad Umsatz", z["umsatz_mio"], "Wachstum", z["umsatzwachstum"], "ROI", z["roi"])
    pl = SA["planung"]
    print("Planung:", len(pl["kriterien"]), "Kriterien,", len(pl["ziele"]), "Ziele,", len(pl["projekte"]), "Projekte;",
          "Ziele ohne Projekt:", [z["text"] for z in pl["ziele"] if not z["projekte"]])
    print("SWOT-Basis:", {k: len(v) for k, v in SA["swot_basis"].items()})
