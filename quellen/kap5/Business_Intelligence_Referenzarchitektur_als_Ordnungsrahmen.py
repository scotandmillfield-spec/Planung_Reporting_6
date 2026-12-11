"""Abb. 5.6 – Business-Intelligence-Referenzarchitektur als Ordnungsrahmen."""
# Revision 12/2026 (Autor): Original beibehalten, im Wesentlichen nur die Farbgebung anpassen; die Formen für
# Datenbanken (Zylinder) und OLAP (Würfel) bleiben. Deshalb Aufbau, Beschriftung (englisch) und Pfeile wie im
# Original: Pyramide Frontend, Schichten als gestrichelte Rahmen, Querschnittsfunktionen als senkrechte Spalten,
# Schichtennamen rechts als graue Felder.
# Farbübertragung: blau (Auswertungsdatenbank, Core Data Warehouse, ODI, operative Systeme, Globus) → box_hi,
# grau gepunktet (Planning, Area data, Aggregations, OLAP) → box mit gestrichelter Kontur, blaue Rahmen
# (Load/Transform/Extract) → weiß mit Anthrazitkontur. Kein Rot – das Original hebt kein Einzelelement hervor.
# Entfernt: Schatten, Rechtschreibmarkierung unter „Aggregations“.
STEM = "Business_Intelligence_Referenzarchitektur_als_Ordnungsrahmen"
import math

from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Emu

from bookfig import Fig, P, MM

W = 110
SZ = 7.0
CAP = 1.9                # Höhe der Deckelellipse der Zylinder


class Z:
    """Zylinder-Geometrie mit Andockpunkten auf Deckel- und Bodenkurve."""
    def __init__(self, x, y, w, h):
        self.x, self.y, self.w, self.h = x, y, w, h
    @property
    def r(self): return self.x + self.w
    @property
    def b(self): return self.y + self.h
    @property
    def cx(self): return self.x + self.w / 2
    @property
    def cy(self): return self.y + CAP + (self.h - CAP) / 2
    def _k(self, x):
        return (CAP / 2) * math.sqrt(max(0.0, 1 - ((x - self.cx) / (self.w / 2)) ** 2))
    def top(self, x): return self.y + CAP / 2 - self._k(x)
    def bot(self, x): return self.b - CAP / 2 + self._k(x)


def zylinder(f, z, paras, role="box_hi", dash=None, name=None):
    r = f.t.role(role)
    s = f.sh.add_shape(MSO_SHAPE.CAN, Emu(round(z.x * MM)), Emu(round(z.y * MM)), Emu(round(z.w * MM)),
                       Emu(round(z.h * MM)))
    f._strip_style(s)
    s.adjustments[0] = CAP / min(z.w, z.h)
    f._apply_role(s, r, dash=dash)
    s.text_frame.text = ""
    s.name = name or "Zylinder"
    if paras:
        f.text(z.x, z.y + CAP, z.w, z.h - CAP, paras, align="c", anchor="m", color=r.text, bg=r.fill,
               ins=(0.3, 0.1), name=f"Text {name}")
    return z


def wuerfel(f, x, y, w, h, d, paras, role="box", dash=None, name="Würfel"):
    r = f.t.role(role)
    s = f.sh.add_shape(MSO_SHAPE.CUBE, Emu(round(x * MM)), Emu(round(y * MM)), Emu(round(w * MM)),
                       Emu(round(h * MM)))
    f._strip_style(s)
    s.adjustments[0] = d / min(w, h)
    f._apply_role(s, r, dash=dash)
    s.text_frame.text = ""
    s.name = name
    f.text(x, y + d, w - d, h - d, paras, align="c", anchor="m", color=r.text, bg=r.fill, ins=(0.2, 0.1),
           name=f"Text {name}")


def build(theme):
    t = theme
    hi, bx = t.role("box_hi"), t.role("box")
    X0, X1 = 0.3, 72.3                         # Zeichenfläche der Architektur
    XC, CW, CG = 74.0, 4.8, 0.8                # Querschnittsspalten
    XL, WL = 91.6, 18.2                        # Schichtennamen rechts
    PCX = (X0 + X1) / 2                        # Achse der Pyramide

    yP0, yP1 = 0.3, 21.9                       # Frontend (Pyramide)
    yA0, yA1 = 25.6, 52.0                      # Output layer
    yD0, yD1 = 54.4, 68.6                      # Data storage layer
    yI0, yI1 = 71.0, 80.0                      # Integration layer
    yQ0, yQ1 = 83.0, 97.4                      # Source systems
    H = 97.7

    f = Fig(W, H, theme, STEM)
    A = f.arrow

    # ------------------------------------------------------------ Schichten (gestrichelte Rahmen)
    for y0, y1, n in ((yA0, yA1, "Output layer"), (yD0, yD1, "Data storage layer"), (yI0, yI1, "Integration layer")):
        f.box(X0, y0, X1 - X0, y1 - y0, None, role="container", name=f"Rahmen {n}")
    XQ = 48.6                                  # Trennung operative Systeme | externe Daten
    f.box(X0, yQ0, XQ - X0, yQ1 - yQ0, None, role="container", name="Rahmen Operational Application Systems")
    f.box(XQ + 1.0, yQ0, X1 - XQ - 1.0, yQ1 - yQ0, None, role="container", name="Rahmen External Data")

    # ------------------------------------------------------------ Frontend (Pyramide)
    k = (X1 - X0) / 2 / (yP1 - yP0)            # halbe Breite je mm Höhe
    hw = lambda y: (y - yP0) * k
    stufen = ((yP0, 8.3, "Mgmt. Cockpit"), (9.3, 15.1, "Planning | extrapolation"), (16.1, yP1, "Reporting | analysis"))
    for ya, yb, s in stufen:
        if ya == yP0:
            pts = [(PCX, ya), (PCX + hw(yb), yb), (PCX - hw(yb), yb)]
        else:
            pts = [(PCX - hw(ya), ya), (PCX + hw(ya), ya), (PCX + hw(yb), yb), (PCX - hw(yb), yb)]
        f.poly(pts, closed=True, fill=bx.fill, line=bx.line, lw=bx.lw, name=f"Stufe {s}")
        th = 3.4 if ya == yP0 else yb - ya
        f.text(PCX - 20, yb - th, 40, th, [P(s, size=SZ)], align="c", anchor="m", bg=bx.fill, name=s)

    # ------------------------------------------------------------ Output layer
    PL = zylinder(f, Z(2.7, 39.6, 15.0, 9.6), [P("Planning", size=SZ)], role="box", dash="sysDash", name="Planning")
    AR = zylinder(f, Z(17.5, 27.2, 15.0, 8.6), [P("Area data", size=SZ)], role="box", dash="sysDash",
                  name="Area data")
    AG = zylinder(f, Z(42.0, 27.2, 17.5, 8.6), [P("Aggregations", size=SZ)], role="box", dash="sysDash",
                  name="Aggregations")
    EV = zylinder(f, Z(26.0, 39.4, 25.0, 9.6), [P("Evaluation\nDatabase", size=SZ)], name="Evaluation Database")
    OX, OY, OW, OH, OD_ = 59.6, 36.4, 11.8, 10.6, 2.6
    wuerfel(f, OX, OY, OW, OH, OD_, [P("OLAP", size=SZ)], dash="sysDash", name="OLAP")

    # ------------------------------------------------------------ Data storage layer
    CD = zylinder(f, Z(26.0, 56.6, 25.0, 9.8), [P("Core Data\nWarehouse", size=SZ)], name="Core Data Warehouse")
    OD = zylinder(f, Z(54.4, 57.4, 14.0, 8.2), [P("ODI", size=SZ)], name="ODI")

    # ------------------------------------------------------------ Integration layer
    f.text(13.0, yI0, 24.0, yI1 - yI0, [P("Staging Area", size=9.0)], align="l", anchor="m", name="Staging Area")
    EX0, EW, EH = 41.2, 16.0, 3.6
    for s, y in (("Load", 69.2), ("Transform", 73.7), ("Extract", 78.2)):
        f.box(EX0, y, EW, EH, [P(s, size=SZ)], role="box_plain", rounded=False, line=t.arrow, lw=0.75,
              ins=(0.6, 0.2), name=s)

    # ------------------------------------------------------------ Source systems
    qw, qg, qh = 9.8, 1.6, 7.8
    qx = X0 + (XQ - X0 - (4 * qw + 3 * qg)) / 2
    for i, s in enumerate(("ERP", "PPC", "CRM", "…")):
        zylinder(f, Z(qx + i * (qw + qg), yQ0 + 1.4, qw, qh), [P(s, size=SZ)], name=f"Quelle {s}")
    f.text(X0, yQ0 + 9.8, XQ - X0, 3.6, [P("Operational Application Systems", size=SZ)], align="c", anchor="m",
           name="Operational Application Systems")
    GX, GY, GR = 61.0, yQ0 + 5.0, 3.9          # Globus (Symbol des Originals für externe Daten)
    f.ellipse(GX - GR, GY - GR, 2 * GR, 2 * GR, role="box_hi", name="Globus")
    f.ellipse(GX - GR * 0.45, GY - GR, GR * 0.9, 2 * GR, fill="none", line=hi.line, lw=0.5, name="Globus Meridian")
    f.line([(GX - GR, GY), (GX + GR, GY)], color=hi.line, lw=0.5, name="Globus Äquator")
    f.line([(GX, GY - GR), (GX, GY + GR)], color=hi.line, lw=0.5, name="Globus Achse")
    f.box(XQ + 2.4, yQ0 + 9.8, X1 - XQ - 3.8, 3.6, [P("External Data", size=SZ)], role="container",
          ins=(0.6, 0.2), name="External Data")

    # ------------------------------------------------------------ Querschnittsfunktionen und Schichtennamen
    for i, s in enumerate(("Metadata Management", "Rights and Roles Management", "Quality Management")):
        f.box(XC + i * (CW + CG), yP0, CW, yQ1 - yP0, [P(s, size=SZ)], role="container", rot=270, name=s)
    for y0, y1, s in ((yP0, yP1, "Frontend"), (yA0, yA1, "Output\nlayer"), (yD0, yD1, "Data\nstorage\nlayer"),
                      (yI0, yI1, "Integration\nlayer"), (yQ0, yQ1, "Source\nsystems")):
        f.box(XL, y0, WL, y1 - y0, [P(s, size=SZ)], role="box_hi", rounded=False, name=s.replace("\n", " "))

    # ------------------------------------------------------------ Verbindungen (wie im Original)
    # Frontend ↔ Output layer: je ein Pfeil hinauf und hinab
    A([(32.2, yA0), (32.2, yP1)], name="Output layer → Frontend")
    A([(40.4, yP1), (40.4, yA0)], name="Frontend → Output layer")
    # Planning ↔ Frontend
    A([(7.4, PL.top(7.4)), (7.4, yP1 + 2.7)], name="Planning → Frontend")
    A([(11.0, yP1 + 0.9), (11.0, PL.top(11.0))], name="Frontend → Planning")
    # innerhalb des Output layer
    A([(29.0, EV.top(29.0)), (29.0, AR.bot(29.0))], name="Evaluation Database → Area data")
    A([(47.6, EV.top(47.6)), (47.6, AG.bot(47.6))], name="Evaluation Database → Aggregations")
    A([(EV.r + 0.6, EV.cy - 0.6), (OX, OY + OD_ + 3.4)], name="Evaluation Database → OLAP")
    # Data storage layer
    A([(CD.cx, CD.top(CD.cx)), (CD.cx, EV.bot(CD.cx))], name="Core Data Warehouse → Evaluation Database")
    A([(OD.x, OD.cy), (CD.r, OD.cy)], name="ODI → Core Data Warehouse")
    xl = 10.2                                  # Rückfluss in die operativen Systeme
    A([(xl, PL.bot(xl)), (CD.x + 0.9, CD.y + CAP + 0.4)], name="Planning → Core Data Warehouse")
    A([(xl, PL.bot(xl)), (xl, yQ0)], name="Planning → Operational Application Systems")
    A([(CD.x, CD.cy + 0.9), (xl, CD.cy + 0.9)], name="Core Data Warehouse → Operational Application Systems")
    # Integration
    A([(31.0, yQ0), (31.0, yI1)], name="Operational Application Systems → Staging Area")
    A([(34.0, yI0), (34.0, CD.bot(34.0))], name="Staging Area → Core Data Warehouse")
    A([(39.4, yQ0), (39.4, CD.bot(39.4))], name="Extract/Transform/Load → Core Data Warehouse")
    A([(GX, yQ0), (GX, yI1)], name="External Data → Staging Area")
    A([(GX, yI0), (GX, OD.bot(GX))], name="Staging Area → ODI")
    return f
