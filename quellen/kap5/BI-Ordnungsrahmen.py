"""Abb. 5.1 – BI-Ordnungsrahmen (Kemper et al. 2010, S. 11)."""
# Revision 12/2026 (Prüfer/Autor): nicht verfremden – die Abbildung gibt die Sicht von Kemper et al. wieder.
# Deshalb Aufbau wie im Original: die drei Schichten stehen als Beschriftung links außerhalb des BI-Rahmens und
# sind durch gestrichelte Linien getrennt; die Blöcke behalten ihre Trapezform, Metadaten liegt als Spalte
# hinter den Blöcken, Systemintegration als Blockpfeil rechts. Die externen und operativen Systeme sind ein
# eigener Kasten unterhalb des BI-Rahmens (keine vierte Schicht) mit Datenbankzylindern wie im Original.
# Nur die Farbgebung folgt dem Buchstil: Blöcke box, dunklere Flächen des Originals (Content & Document Mgmt.,
# Metadaten, Datenbanken) box_hi; kein Rot – das Original hebt kein Element hervor.
# Entfernt: Schatten, Verläufe, Copyright-Zeile; Hohlpfeile zwischen den Blöcken als Linienpfeile.
STEM = "BI-Ordnungsrahmen"
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Emu

from bookfig import Fig, P, MM, text_width_mm

W = 110
SZ = 7.0
CAP = 1.5                # Höhe der Deckelellipse der Zylinder


def zylinder(f, x, y, w, h, paras, role="box_hi", name="Zylinder"):
    r = f.t.role(role)
    s = f.sh.add_shape(MSO_SHAPE.CAN, Emu(round(x * MM)), Emu(round(y * MM)), Emu(round(w * MM)),
                       Emu(round(h * MM)))
    f._strip_style(s)
    s.adjustments[0] = CAP / min(w, h)
    f._apply_role(s, r)
    s.text_frame.text = ""
    s.name = name
    f.text(x, y + CAP, w, h - CAP, paras, align="c", anchor="m", color=r.text, bg=r.fill, ins=(0.1, 0.1),
           name=f"Text {name}")


def trapez(f, y0, y1, xo0, xo1, xu0, xu1, paras, role="box", name=None):
    """Block mit schrägen Seiten (oben xo0..xo1, unten xu0..xu1) und zentrierter Beschriftung."""
    r = f.t.role(role)
    f.poly([(xo0, y0), (xo1, y0), (xu1, y1), (xu0, y1)], closed=True, fill=r.fill, line=r.line, lw=r.lw, name=name)
    xa, xb = max(xo0, xu0), min(xo1, xu1)
    f.text(xa, y0, xb - xa, y1 - y0, paras, align="c", anchor="m", bg=r.fill, ins=(0.4, 0.3), name=f"Text {name}")


def build(theme):
    t = theme
    hi = t.role("box_hi")
    FX0, FX1 = 21.4, 98.0                      # Rahmen Business Intelligence
    FY0, FY1 = 0.3, 52.6
    yP0, yP1 = 9.5, 15.5                       # BI-Portal
    yG0, yG1 = 20.1, 33.1                      # Analysesysteme | Informationsdistribution
    yD0, yD1 = 37.7, 50.2                      # Data Warehouse | Content & Document Management
    S1, S2 = (yP1 + yG0) / 2, (yG1 + yD0) / 2  # Trennlinien der Schichten
    QY0, QY1 = 57.0, 76.0                      # Kasten externe und operative Systeme
    H = 76.3

    f = Fig(W, H, theme, STEM)
    A = f.arrow

    # ------------------------------------------------------------ Rahmen BI, Schichten
    f.box(FX0, FY0, FX1 - FX0, FY1 - FY0, None, role="box_plain", rounded=False, name="Business Intelligence")
    f.text(FX0, 1.6, FX1 - FX0, 5.6, [P("Business Intelligence (BI)", size=10.0, bold=True)], align="c",
           anchor="m", name="Titel Business Intelligence")
    f.box(23.6, 14.0, 10.0, 37.0, None, role="box_hi", rounded=False, dash="sysDot", name="Metadaten")
    f.text(24.4, 20.0, 5.4, 25.0, [P("Metadaten", size=SZ, bold=True)], align="c", anchor="m", rot=270,
           bg=hi.fill, name="Beschriftung Metadaten")
    for y in (S1, S2):
        f.line([(0.3, y), (FX1 - 1.0, y)], color=t.info, lw=0.6, dash="sysDash", name="Trennlinie Schicht")
    for yc, s in (((FY0 + S1) / 2 + 2.0, "Informations-\nzugriff"),
                  ((S1 + S2) / 2, "Informations-\ngenerierung/\n-distribution"),
                  ((S2 + FY1) / 2, "Daten-\nbereitstellung")):
        f.text(0.6, yc - 5.0, FX0 - 1.4, 10.0, [P(s, size=SZ)], align="l", anchor="m", name=s.replace("\n", ""))

    # ------------------------------------------------------------ Blöcke
    trapez(f, yP0, yP1, 35.0, 91.0, 33.5, 92.5, [P("BI-Portal", size=SZ, bold=True)], name="BI-Portal")
    trapez(f, yG0, yG1, 34.0, 67.5, 32.0, 68.5, [P("Analysesysteme", size=SZ, bold=True)], name="Analysesysteme")
    trapez(f, yG0, yG1, 74.0, 92.6, 75.0, 94.6, [P("Informations-\ndistribution", size=SZ, bold=True)],
           name="Informationsdistribution")
    trapez(f, yD0, yD1, 32.0, 73.5, 30.5, 75.0,
           [P("Data Mart", size=SZ, bold=True), P("Core Data Warehouse", size=SZ, bold=True),
            P("Operational Data Store", size=SZ, bold=True)], name="Data Warehouse")
    trapez(f, yD0, yD1, 79.5, 94.5, 80.5, 96.6,
           [P("Content &\nDocument\nMgmt.", size=SZ, bold=True)], role="box_hi", name="Content & Document Mgmt.")

    # ------------------------------------------------------------ Verbindungen
    A([(43.2, yG0), (43.2, yP1)], name="Analysesysteme → BI-Portal")
    A([(83.8, yG0), (83.8, yP1)], name="Informationsdistribution → BI-Portal")
    ym = (yG0 + yG1) / 2
    A([(68.2, ym), (74.4, ym)], head=True, tail=True, name="Analysesysteme ↔ Informationsdistribution")
    A([(55.0, yG1), (55.0, yD0)], head=True, tail=True, name="Analysesysteme ↔ Data Warehouse")
    A([(87.0, yG1), (87.0, yD0)], head=True, tail=True, name="Informationsdistribution ↔ Content")
    yc = (yD0 + yD1) / 2
    A([(80.0, yc), (74.3, yc)], name="Content → Data Warehouse")

    # ------------------------------------------------------------ Systemintegration (Blockpfeil)
    sx, sw, sk = 103.6, 2.4, 3.8               # Achse, halbe Schaftbreite, halbe Kopfbreite
    sy0, sy1, sh = 11.0, yD1, 4.6
    bxr = t.role("box")
    f.poly([(sx, sy0), (sx + sk, sy0 + sh), (sx + sw, sy0 + sh), (sx + sw, sy1), (sx - sw, sy1),
            (sx - sw, sy0 + sh), (sx - sk, sy0 + sh)], closed=True, fill=bxr.fill, line=bxr.line, lw=bxr.lw,
           name="Systemintegration")
    f.text(sx - sw + 0.4, sy0 + sh, 2 * sw - 0.8, sy1 - sy0 - sh, [P("Systemintegration", size=SZ, bold=True)],
           align="c", anchor="m", rot=270, bg=bxr.fill, name="Beschriftung Systemintegration")

    # ------------------------------------------------------------ Externe und operative Systeme
    f.box(0.3, QY0, W - 0.6, QY1 - QY0, None, role="box_plain", rounded=False, name="Externe und operative Systeme")
    zeilen = ("Externe und operative", "Systeme mit", "strukturierten und", "unstrukturierten Daten")
    lw_ = max(text_width_mm(z, SZ) for z in zeilen) + 1.0
    f.text(1.5, QY0, lw_, QY1 - QY0, [P("\n".join(zeilen), size=SZ)], align="l", anchor="m",
           name="Beschriftung Quellsysteme")
    ew = 11.0                                  # Externe Daten
    ex = W - 0.3 - 1.2 - ew
    qx0 = 1.5 + lw_ + 1.9
    qg = 1.0
    qw = (ex - 2.4 - qx0 - 4 * qg) / 5
    qh = 6.0
    r1, r2 = QY0 + 1.8, QY0 + 10.4
    f.box(qx0 - 0.9, r2 - 1.1, 5 * qw + 4 * qg + 1.8, qh + 2.2, None, role="container", dash="sysDot",
          name="Gruppe technische Systeme")
    for i, s in enumerate(("SCM", "E-Proc.", "ERP", "CRM", "…")):
        zylinder(f, qx0 + i * (qw + qg), r1, qw, qh, [P(s, size=SZ)], name=f"Quelle {s} oben")
    for i, s in enumerate(("CAx", "PPS", "MES", "PDM/PLM", "…")):
        zylinder(f, qx0 + i * (qw + qg), r2, qw, qh, [P(s, size=SZ)], name=f"Quelle {s} unten")
    zylinder(f, ex, QY0 + 4.6, ew, 9.8, [P("Externe\nDaten", size=SZ)], name="Externe Daten")

    # Quellsysteme → Business Intelligence
    A([(62.0, QY0), (62.0, FY1)], name="Quellsysteme → BI")
    return f
