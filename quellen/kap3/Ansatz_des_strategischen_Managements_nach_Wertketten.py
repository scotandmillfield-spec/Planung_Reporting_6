"""Abb. 3.101 – Ansatz des strategischen Managements nach Wertketten
(In Anlehnung an Porter 1985 sowie Bea und Haas 2013, S. 129)."""
# Muster: Wertkette wie im Original – oben vier Unterstützungstätigkeiten als Zeilen in einem Band
# (Bandtitel statt gedrehter Seitenbeschriftung mit Klammer), unten fünf primäre Tätigkeiten als Karten
# mit Kopfleiste, rechts der Margenpfeil (Chevron) über die ganze Höhe; Zeilen und letzte Karte enden
# schräg an der Innenkante des Chevrons. Bunte Flächen → Rollen (Band, Box, Kopfleiste, Marge box_hi).
# Folientitel „Analyse der Wertschöpfungskette“ entfällt (Bildtitel); Texte nach Folie 1024,
# Trennstriche aus Zeilenumbrüchen entfernt. Folie 1025 (Bildfassung) wird nicht gebaut.
STEM = "Ansatz_des_strategischen_Managements_nach_Wertketten"
from bookfig import Fig, P, SHY, MM
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Emu

W = 110
X0, X1 = 0.3, W - 0.3
D = 6.5          # waagerechte Dicke des Margen-Chevrons
DT = 5.5         # Versatz der Chevronspitze
GCH = 0.8        # Abstand zur Innenkante des Chevrons
PADB = 1.2       # Innenrand des Bandes
LBL = 21.5       # Breite der Bezeichnung in den Zeilen
GV = 1.0         # Abstand der Zeilen
GH = 1.0         # Abstand der Karten
GBP = 2.2        # Abstand Band – Karten
TITEL = 4.2      # Titelzeile im Band
S = SHY

UNTERST = [
    (f"Unternehmens{S}infrastruktur", "Management, Finanzen, Recht, Planung"),
    (f"Personal{S}management", "Berufliche Entwicklung, Mitarbeiterbeziehungen, Leistungsbeurteilung, "
                               "Personalbeschaffung, wettbewerbsfähige Löhne, Schulungsprogramme"),
    (f"Technologie{S}entwicklung", "Integriertes Lieferkettensystem, Verkaufsinformationen in Echtzeit"),
    ("Beschaffung", "Bestandsermittlung in Echtzeit, Kommunikation mit Lieferanten, "
                    "Einkauf von Material und Betriebsmitteln"),
]
PRIMAER = [
    (f"Eingangs{S}logistik", ["Wareneingangs-Bestandsdaten in Echtzeit", f"Standort von Distributions{S}einrichtungen",
                             "Transport", f"Material{S}umschlag", "Lager"]),
    ("Produktion", [f"Standardisierte Produktions{S}abläufe", "Innerbetriebliche Logistik",
                    "Zugang zum Echtzeit-Verkaufs- und Inventarsystem"]),
    (f"Auslieferungs{S}logistik", [f"Auftrags{S}abwicklung", "Vollständige Lieferung", f"Volle Transport{S}ressourcen"]),
    ("Marketing und Vertrieb", ["Preisgestaltung", "Kommunikation", "Werbung",
                                "Produkte auf der Grundlage der Bedürfnisse der Kunden", "Niedrige Preise"]),
    ("Dienstleistung und Service", ["Lieferung", "Installation", "Reparatur", "Empfang",
                                    "Schwerpunkt Kundenservice"]),
]
F_LBL, F_TXT, F_KOPF, F_PUNKT = 7.0, 6.5, 6.5, 6.0
INS = (0.9, 0.6)
INS_K = (0.9, 0.9)
INS_KOPF = (0.6, 0.9)


def rpoly(f, pts, radii, fill=None, line=None, lw=0.5, name=None, steps=6):
    """Freiform mit gerundeten Ecken (je Ecke eigener Radius, 0 = spitz)."""
    out = []
    n = len(pts)
    for i in range(n):
        px, py = pts[i]
        r = radii[i]
        if r <= 0:
            out.append((px, py)); continue
        ax, ay = pts[i - 1]
        cx, cy = pts[(i + 1) % n]
        la = ((ax - px) ** 2 + (ay - py) ** 2) ** 0.5
        lc = ((cx - px) ** 2 + (cy - py) ** 2) ** 0.5
        t1 = (px + (ax - px) / la * r, py + (ay - py) / la * r)
        t2 = (px + (cx - px) / lc * r, py + (cy - py) / lc * r)
        for k in range(steps + 1):
            u = k / steps
            out.append(((1 - u) ** 2 * t1[0] + 2 * (1 - u) * u * px + u * u * t2[0],
                        (1 - u) ** 2 * t1[1] + 2 * (1 - u) * u * py + u * u * t2[1]))
    return f.poly(out, closed=True, fill=fill, line=line, lw=lw, name=name)


def kopfleiste(f, x, y, w, h, name):
    """Kopfleiste wie bookfig.card: oben gerundet, Rolle header."""
    hr = f.t.role("header")
    s = f.sh.add_shape(MSO_SHAPE.ROUND_2_SAME_RECTANGLE, Emu(round(x * MM)), Emu(round(y * MM)),
                       Emu(round(w * MM)), Emu(round(h * MM)))
    f._strip_style(s)
    s.adjustments[0] = f.t.role("box").radius / h
    s.adjustments[1] = 0.0
    f._apply_role(s, hr)
    s.name = name
    s.text_frame.text = ""
    return s


def build(theme):
    t = theme
    rb, rh, rbd, rhi = t.role("box"), t.role("header"), t.role("band"), t.role("box_hi")
    tmp = Fig(W, 30, t)
    xi0 = X1 - DT - D                      # Innenkante des Chevrons oben/unten

    # ------------------------------------------------------------ Höhen
    xd = X0 + PADB + LBL                   # Beginn der Beschreibung
    wd = xi0 - GCH - PADB - xd - 0.4       # Beschreibungsbreite (schmalste Stelle)
    rhgt = max(max(tmp.measure([P(l, size=F_LBL, bold=True)], LBL, INS),
                   tmp.measure([P(d_, size=F_TXT)], wd, INS)) for l, d_ in UNTERST)
    y_top = 0.3
    y_band_b = y_top + TITEL + len(UNTERST) * rhgt + (len(UNTERST) - 1) * GV + PADB
    y_mid = y_band_b + GBP / 2
    y_p = y_band_b + GBP
    cw = (xi0 - GCH - X0 - (len(PRIMAER) - 1) * GH) / len(PRIMAER)
    hk = max(tmp.measure([P(k, size=F_KOPF, bold=True)], cw, INS_KOPF) for k, _ in PRIMAER)

    def punkte(items):
        return [P(s_, size=F_PUNKT, space_before=0 if i == 0 else 1.8) for i, s_ in enumerate(items)]
    hb = max(tmp.measure(punkte(it), cw, INS_K) for _, it in PRIMAER) + 0.6
    y_bot = y_p + hk + hb
    H = round(y_bot + 0.3, 1)
    f = Fig(W, H, t, STEM)

    def innen(y):
        """x der Chevron-Innenkante in Höhe y."""
        if y <= y_mid:
            return xi0 + DT * (y - y_top) / (y_mid - y_top)
        return xi0 + DT * (y_bot - y) / (y_bot - y_mid)

    # ------------------------------------------------------------ Band Unterstützungstätigkeiten
    rpoly(f, [(X0, y_top), (innen(y_top) - GCH, y_top), (innen(y_band_b) - GCH, y_band_b), (X0, y_band_b)],
          [rbd.radius, 0, 0, rbd.radius], fill=rbd.fill, name="Band Unterstützungstätigkeiten")
    f.text(X0 + 1.6, y_top + 0.9, 60, 3.2, [P("UNTERSTÜTZUNGSTÄTIGKEITEN", size="band", bold=True,
                                              color=t.band_label)],
           bg=rbd.fill, name="Bandtitel Unterstützungstätigkeiten")
    for i, (lbl, txt) in enumerate(UNTERST):
        y = y_top + TITEL + i * (rhgt + GV)
        xa = X0 + PADB
        rpoly(f, [(xa, y), (innen(y) - GCH - PADB, y), (innen(y + rhgt) - GCH - PADB, y + rhgt), (xa, y + rhgt)],
              [rb.radius, 0, 0, rb.radius], fill=rb.fill, line=rb.line, lw=rb.lw, name=f"Zeile {lbl}")
        f.text(xa, y, LBL, rhgt, [P(lbl, size=F_LBL, bold=True)], anchor="m", ins=INS, bg=rb.fill,
               name=f"Bezeichnung {lbl}")
        f.text(xd, y, wd, rhgt, [P(txt, size=F_TXT)], anchor="m", ins=INS, bg=rb.fill, name=f"Beschreibung {lbl}")

    # ------------------------------------------------------------ Primäre Tätigkeiten
    for k, (kopf, items) in enumerate(PRIMAER):
        x = X0 + k * (cw + GH)
        if k < len(PRIMAER) - 1:
            f.box(x, y_p, cw, y_bot - y_p, None, role="box", name=f"Karte {kopf}")
            kopfleiste(f, x, y_p, cw, hk, f"Kopf {kopf}")
        else:
            r = rb.radius
            rpoly(f, [(x, y_p), (innen(y_p) - GCH, y_p), (innen(y_bot) - GCH, y_bot), (x, y_bot)],
                  [r, 0, 0, r], fill=rb.fill, line=rb.line, lw=rb.lw, name=f"Karte {kopf}")
            rpoly(f, [(x, y_p), (innen(y_p) - GCH, y_p), (innen(y_p + hk) - GCH, y_p + hk), (x, y_p + hk)],
                  [r, 0, 0, 0], fill=rh.fill, name=f"Kopf {kopf}")
        f.text(x, y_p, cw, hk, [P(kopf, size=F_KOPF, bold=True)], align="c", anchor="m", ins=INS_KOPF,
               color=rh.text, bg=rh.fill, name=f"Kopftext {kopf}")
        f.text(x, y_p + hk, cw, hb, punkte(items), align="l", anchor="t", ins=INS_K, bg=rb.fill,
               name=f"Inhalt {kopf}")

    # ------------------------------------------------------------ Margen-Chevron
    innen_pts = [(xi0, y_top), (xi0 + DT, y_mid), (xi0, y_bot)]
    aussen_pts = [(x_ + D, y_) for x_, y_ in innen_pts]
    rpoly(f, innen_pts + aussen_pts[::-1], [0] * 6, fill=rhi.fill, line=rhi.line, lw=rhi.lw, name="Marge")
    for yc in ((y_top + y_mid) / 2, (y_mid + y_bot) / 2):
        xc = innen(yc) + D / 2
        f.text(xc - 1.9, yc - 6.0, 3.8, 12.0, [P("Marge", bold=True)], align="c", anchor="m", rot=270,
               bg=rhi.fill, name="Beschriftung Marge")
    return f
