"""Abb. 3.84 – Ergebnisobjekthierarchien (In Anlehnung an Schön 1999, S. 63)."""
# Muster: drei Hierarchien als Spalten (Kopfleiste + Treppe Gesamt → Gruppe → Einzelobjekt mit
# orthogonalen Pfeilen, ohne Knotenpunkte), dazu eine gestrichelte Spalte „weitere Hierarchien“ statt „…“.
# Darunter der Kennzahlenbericht des Originals (Bildausschnitt bis DB 1) als Tabelle im Buchstil:
# Szenariomarken unter den Spaltenköpfen (VJ hellgrau, Plan weiß mit Kontur, Ist anthrazit),
# Abweichungsbalken ΔVJ % nach Wirkung (Rot ungünstig, Blaugrün günstig), keine Ampelzellen.
# Werte exakt aus dem Original (Mio. €), alle Differenzen und Quoten nachgerechnet.
STEM = "Ergebnisobjekthierarchien"
from bookfig import Fig, P, SHY, text_width_mm

W = 110
X0, X1 = 0.3, W - 0.3
ROT, GRUEN = "C62828", "00806B"
VJ_FILL = "C9C9C9"

HIER = [("Produkthierarchie", ["Gesamt", "Produktgruppe", "Produkt"]),
        ("Kundenhierarchie", ["Gesamt", "Kundengruppe", "Kunde"]),
        ("Profitcenter-Hierarchie", ["Gesamt", "Profitcenter", "PC-Teileinheit"])]

# Zeile, Ebene (0 = Zwischensumme, 1 = Position), VJ, Plan, Ist, Wirkung (+1: mehr ist gut, −1: mehr ist schlecht)
ZEILEN = [
    ("Gesamtleistung", 0, 136, 142, 132, +1),
    ("Skonti", 1, 7, 4, 6, -1),
    ("Boni", 1, 13, 14, 12, -1),
    ("Ausgangsfrachten", 1, 5, 5, 6, -1),
    ("NettoNetto-Umsatz", 0, 111, 119, 108, +1),
    ("Materialkosten", 1, 38, 35, 39, -1),
    ("Fremdleistungen", 1, 25, 22, 28, -1),
    ("Rohertrag", 0, 48, 62, 41, +1),
    ("Variable Fertigungskosten", 1, 21, 22, 20, -1),
    ("DB 1", 0, 27, 40, 21, +1),
]
MINUS = "−"


def ganz(v, vz=False):
    if v == 0:
        return "±0" if vz else "0"
    s = f"{abs(v):d}"
    return (MINUS if v < 0 else ("+" if vz else "")) + s


def proz(v, vz=False):
    s = f"{abs(v):.1f}".replace(".", ",")
    if round(v, 1) == 0:
        return "±0,0" if vz else "0,0"
    return (MINUS if v < 0 else ("+" if vz else "")) + s


class B:
    def __init__(self, x, y, w, h):
        self.x, self.y, self.w, self.h = x, y, w, h
    @property
    def r(self): return self.x + self.w
    @property
    def b(self): return self.y + self.h
    @property
    def cy(self): return self.y + self.h / 2


def build(theme):
    t = theme
    tmp = Fig(W, 30, t)

    # ------------------------------------------------------------ Maße Hierarchieteil
    CW, WW = 28.5, 14.5                          # Hierarchiespalte, Spalte „weitere“
    GAPC = (X1 - X0 - 3 * CW - WW) / 3
    IND = 4.5                                    # Einzug je Ebene
    LW_ = CW - 2 * IND                           # Breite der Ebenenboxen
    Y_SATZ = 0.3
    Y_H = Y_SATZ + 3.6 + 2.0                     # Oberkante der Kopfleisten
    HH = tmp.measure([P("Profitcenter-Hierarchie", size="head", bold=True)], CW)
    BH = tmp.measure([P("Produktgruppe")], LW_) + 0.6
    GV = 2.2                                     # senkrechter Abstand der Ebenen
    Y_L0 = Y_H + HH + 2.6
    Y_HEND = Y_L0 + 3 * BH + 2 * GV

    # ------------------------------------------------------------ Maße Tabelle
    Y_T = Y_HEND + 5.0
    RH = 3.25                                    # Zeilenhöhe
    HEADH = 5.2                                  # Kopfzeile mit Szenariomarken
    COLS = [("Mio. €", 32.1), ("VJ", 8.6), ("Plan", 8.6), ("Ist", 8.6), ("ΔVJ", 8.6), ("ΔPL", 8.6),
            ("ΔVJ %", 20.5), ("Ist/Plan %", 13.8)]
    H = round(Y_T + HEADH + len(ZEILEN) * RH + 0.6, 1)
    f = Fig(W, H, t, STEM)
    dunkel = t.role("header").fill

    # ------------------------------------------------------------ Aussage über den Hierarchien
    f.text(X0, Y_SATZ, X1 - X0, 3.6,
           [P("Planung und Reporting der Kennzahlen für alle relevanten Ergebnisobjekthierarchien", bold=True)],
           anchor="m", name="Aussage")

    # ------------------------------------------------------------ Hierarchien
    for k, (titel, ebenen) in enumerate(HIER):
        x = X0 + k * (CW + GAPC)
        f.box(x, Y_H, CW, HH, [P(titel, size="head", bold=True)], role="header", name=f"Kopf {titel}")
        boxes = []
        for i, e in enumerate(ebenen):
            bx = B(x + i * IND, Y_L0 + i * (BH + GV), LW_, BH)
            f.box(bx.x, bx.y, bx.w, bx.h, [P(e)], role="box_hi" if i == 0 else "box",
                  name=f"{titel} {e}")
            boxes.append(bx)
        for p, c in zip(boxes, boxes[1:]):
            xs = p.x + 1.6
            f.arrow([(xs, p.b), (xs, c.cy), (c.x, c.cy)], size="sm", name=f"{titel}: {c.y:.0f}")
    xw = X0 + 3 * (CW + GAPC)
    f.box(xw, Y_H, WW, Y_HEND - Y_H, [P("weitere\nHierarchien", size=6.5, color=t.text_muted)], role="container",
          name="weitere Hierarchien")

    # ------------------------------------------------------------ Tabelle: Kopf
    xs = [X0]
    for _, w in COLS:
        xs.append(xs[-1] + w)
    PAD = 0.9
    def zelle(i, y, h, s, bold=False, align="r", color=None, indent=0.0, name=None):
        x, w = xs[i], COLS[i][1]
        f.text(x + PAD + indent, y, w - 2 * PAD - indent, h, [P(s, size=6.5, bold=bold, color=color)],
               align=align, anchor="m", name=name or f"Zelle {i} {s}")

    yk = Y_T
    for i, (kopf, _) in enumerate(COLS):
        zelle(i, yk, 3.0, kopf, bold=True, align="l" if i == 0 else "r", name=f"Kopf {kopf}")
    # Szenariomarken unter VJ, Plan, Ist
    mw, mh, my = 6.0, 0.9, yk + 3.4
    for i, (fill, line) in ((1, (VJ_FILL, None)), (2, ("FFFFFF", dunkel)), (3, (dunkel, None))):
        xr = xs[i + 1] - PAD
        f.box(xr - mw, my, mw, mh, None, role="box_plain", rounded=False, fill=fill,
              line=line or "none", lw=0.5, name=f"Marke {COLS[i][0]}")
    f.line([(X0, Y_T + HEADH), (X1, Y_T + HEADH)], color=dunkel, lw=0.75, name="Linie Kopf")

    # ------------------------------------------------------------ Tabelle: Zeilen
    BAR_W = 10.0                               # Balkenbereich in der Spalte ΔVJ %
    xb0 = xs[6] + PAD
    xz = xb0 + BAR_W / 2                       # Nulllinie
    vmax = max(abs((r[4] - r[2]) / r[2] * 100) for r in ZEILEN)
    skala = (BAR_W / 2 - 0.3) / vmax
    for n, (name, ebene, vj, pl, ist, wirk) in enumerate(ZEILEN):
        y = Y_T + HEADH + n * RH
        fett = ebene == 0
        if fett and n > 0:
            f.line([(X0, y), (X1, y)], color="9A9A9A", lw=0.35, name=f"Summenlinie {name}")
        d_vj, d_pl = ist - vj, ist - pl
        p_vj, p_pl = d_vj / vj * 100, ist / pl * 100
        zelle(0, y, RH, name, bold=fett, align="l", indent=0.0 if fett else 2.0, name=f"Zeile {name}")
        for i, v in ((1, vj), (2, pl), (3, ist)):
            zelle(i, y, RH, ganz(v), bold=fett, name=f"{name} {COLS[i][0]}")
        zelle(4, y, RH, ganz(d_vj, True), bold=fett, name=f"{name} ΔVJ")
        zelle(5, y, RH, ganz(d_pl, True), bold=fett, name=f"{name} ΔPL")
        # Abweichungsbalken nach Wirkung
        L = p_vj * skala
        if abs(L) > 0.05:
            farbe = GRUEN if d_vj * wirk > 0 else ROT
            bx = xz if L > 0 else xz + L
            f.box(bx, y + 0.75, abs(L), RH - 1.5, None, role="box_plain", rounded=False, fill=farbe,
                  line="none", name=f"Balken {name}")
        zelle(6, y, RH, proz(p_vj, True), bold=fett, name=f"{name} ΔVJ %")
        zelle(7, y, RH, proz(p_pl), bold=fett, name=f"{name} Ist/Plan %")
    yb = Y_T + HEADH + len(ZEILEN) * RH
    f.line([(xz, Y_T + HEADH), (xz, yb)], color=dunkel, lw=0.5, name="Nulllinie ΔVJ %")
    return f
