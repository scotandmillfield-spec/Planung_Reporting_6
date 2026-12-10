"""Abb. 3.126 – Abweichungen in der flexiblen Plankostenrechnung auf Vollkostenbasis."""
# Muster: Kostendiagramm (Achsen Kosten K / Beschäftigung B) mit vier Kostenfunktionen wie im Original:
# verrechnete Plankosten (Ursprung → K_p), Sollkosten (K_f → K_p), Fixkosten K_f, Nutzkosten (Ursprung → K_f bei B_p).
# Die Abweichungen bei Istbeschäftigung B_i sind als gestapelte Flächen auf der Senkrechten B_i gezeichnet
# (statt Klammern); rechts derselbe Block wie im Original (A_p, A_v, A_b, A_m, K_l) in exakt gleicher Höhe,
# jetzt mit ausgeschriebenen Namen; gleiche Graustufe = gleiche Abweichung. Darunter die Symbolliste.
# Modellwerte (nur für die Geometrie): K_f 35, K_p 100 bei B_p 100, B_i 60 → K_pv 60, K_s 74, K_n 21,
# A_b = K_l = 14, K_i 88 (A_v 14), K_i* 101 (A_p 13).
# Eigene Hilfsfunktion für Text mit Tief-/Hochstellung (bookfig kennt keine), Markup K_{pv}, K_{i}^{*}.
STEM = "Abweichungen_in_der_flexiblen_Plankostenrechnung_auf_Vollkostenbasis"
import math
import re

from bookfig import Fig, P, MM, PT_MM, text_width_mm, arc_pts, polar
from lxml import etree
from pptx.enum.text import PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu

NB = chr(0xA0)
W = 110
X1 = W - 0.3
OX, TOP = 3.0, 1.4                 # K-Achse (x), Spitze der K-Achse (y)
KX, KY = 0.5, 0.45                 # mm je Einheit B bzw. K
KMAX, BMAX, BEND = 125, 120, 112   # Achsenlänge, Linienende
OY = TOP + KMAX * KY
KF, KP, BP, BI = 35.0, 100.0, 100.0, 60.0


def verr(b): return KP / BP * b
def soll(b): return KF + (KP - KF) / BP * b
def nutz(b): return KF / BP * b


KPV, KS, KN = verr(BI), soll(BI), nutz(BI)
AB, KL = KS - KPV, KF - KN
KI = KS + 14.0
KIS = KI + 13.0
assert abs(AB - KL) < 1e-9


def px(b): return OX + b * KX
def py(k): return OY - k * KY


# ------------------------------------------------------------------ Text mit Tief-/Hochstellung
SUB = 0.66                          # Breitenfaktor tief-/hochgestellter Zeichen (Messung)
ZWSP = chr(0x200B)


def laeufe(s):
    """'K_{pv} = K_{i}^{*}' → [(text, art)] mit art '' | 'sub' | 'sup'."""
    out = []
    for teil in re.split(r"(_\{[^}]*\}|\^\{[^}]*\})", s):
        if not teil:
            continue
        if teil.startswith("_{"):
            out.append((teil[2:-1], "sub"))
        elif teil.startswith("^{"):
            out.append((teil[2:-1], "sup"))
        else:
            out.append((teil, ""))
    return out


def breite(runs, size, bold=False):
    return sum(text_width_mm(t, size * (SUB if a else 1.0), bold) for t, a in runs)


def umbrechen(s, w, size, bold=False):
    """Greedy-Umbruch an Leerzeichen; Tief-/Hochstellungen hängen am vorigen Wort; \n = harter Umbruch."""
    if "\n" in s:
        return [z for teil in s.split("\n") for z in umbrechen(teil, w, size, bold)]
    woerter, cur = [], []
    for t, a in laeufe(s):
        if a:
            cur.append((t, a)); continue
        teile = t.split(" ")
        for i, tt in enumerate(teile):
            if i > 0:
                woerter.append(cur); cur = []
            if tt:
                cur.append((tt, ""))
    woerter.append(cur)
    woerter = [x for x in woerter if x]
    zeilen, z = [], []
    for wd in woerter:
        probe = z + ([(" ", "")] if z else []) + wd
        if z and breite(probe, size, bold) > w:
            zeilen.append(z); z = list(wd)
        else:
            z = probe
    if z:
        zeilen.append(z)
    return zeilen


def zeilenhoehe(size):
    return size * Fig.LINE * PT_MM


def rich(f, x, y, w, h, zeilen, size=6.5, bold=False, align="l", anchor="m", color=None, bg="FFFFFF",
         name="Text"):
    """Textfeld aus vorgebrochenen Zeilen (Listen von Läufen); prüft Breite, Höhe und Kontrast."""
    color = color or f.t.text
    s = f.sh.add_textbox(Emu(round(x * MM)), Emu(round(y * MM)), Emu(round(w * MM)), Emu(round(h * MM)))
    s.name = name
    tf = s.text_frame
    bp = tf._txBody.find(qn("a:bodyPr"))
    for k in ("lIns", "rIns", "tIns", "bIns"):
        bp.set(k, "0")
    bp.set("wrap", "square")
    bp.set("anchor", {"t": "t", "m": "ctr", "b": "b"}[anchor])
    for child in list(bp):
        bp.remove(child)
    etree.SubElement(bp, qn("a:noAutofit"))
    al = {"l": PP_ALIGN.LEFT, "c": PP_ALIGN.CENTER, "r": PP_ALIGN.RIGHT}[align]
    for i, runs in enumerate(zeilen):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = al
        pPr = p._p.get_or_add_pPr()
        ls = etree.SubElement(pPr, qn("a:lnSpc"))
        etree.SubElement(ls, qn("a:spcPts")).set("val", str(round(size * Fig.LINE * 100)))
        etree.SubElement(pPr, qn("a:buNone"))
        # unsichtbare Tief- und Hochstellung in jeder Zeile: gleiche Zeilenmetrik, gleichmäßiger Zeilenabstand
        for t, a in [(ZWSP, "sub"), (ZWSP, "sup")] + list(runs):
            r = p.add_run()
            r.text = t
            f._style_run(r, size, bold, False, color)
            if a == "sub":
                r._r.get_or_add_rPr().set("baseline", "-25000")
            elif a == "sup":
                r._r.get_or_add_rPr().set("baseline", "30000")
        bw = breite(runs, size, bold)
        if bw > w - 0.4 + 0.05:
            f.warnings.append(f"[{name}] Zeile zu breit ({bw:.1f} > {w - 0.4:.1f} mm)")
    if len(zeilen) * zeilenhoehe(size) > h + 0.15:
        f.warnings.append(f"[{name}] Text zu hoch ({len(zeilen) * zeilenhoehe(size):.1f} > {h:.1f} mm)")
    f.text_checks.append((name, color, bg))
    return s


def rtext(f, x, y, w, h, s, size=7.0, bold=False, align="l", anchor="m", bg="FFFFFF", name=None):
    """Einzeiliger oder umbrochener Text mit Markup."""
    zeilen = [z for teil in s.split("\n") for z in umbrechen(teil, w - 0.8, size, bold)]
    return rich(f, x, y, w, h, zeilen, size, bold, align, anchor, bg=bg, name=name or s[:30])


# ------------------------------------------------------------------ Symbolliste
LINKS = [
    ("K", "Kosten"),
    ("K_{p}", f"Plankosten gesamt (geplante Faktormengen{NB}·{NB}Planpreise) und getrennt nach fixen (K_{{pf}}) "
              "und variablen (K_{pv}) Kosten"),
    ("K_{i}^{*}", f"Istkosten zu Istpreisen (Istmenge{NB}·{NB}Istpreise)"),
    ("K_{i}", "Istkosten zu Planpreisen"),
    (f"tan{NB}α{NB}={NB}K_{{p}}/B_{{p}}", "Plankostensatz bzw. Verrechnungssatz"),
    ("B_{i}", "Istbeschäftigung"),
    ("B_{p}", "Planbeschäftigung"),
]
RECHTS = [
    ("K_{pv}", f"verrechnete Plankosten bei Istbeschäftigung{NB}={NB}K_{{p}}/B_{{p}}{NB}·{NB}B_{{i}}"),
    ("K_{s}", f"Sollkosten{NB}={NB}K_{{pf}}{NB}+{NB}K_{{pv}}/B_{{p}}{NB}·{NB}B_{{i}}"),
    ("K_{l}", f"Leerkosten (bei Istbeschäftigung)\nK_{{l}}{NB}={NB}K_{{f}}{NB}−{NB}K_{{f}}/B_{{p}}{NB}·{NB}B_{{i}}"
              f"{NB}={NB}A_{{b}}"),
    ("K_{n}", f"Nutzkosten{NB}={NB}K_{{f}}{NB}−{NB}K_{{l}}"),
    (f"A_{{b}}{NB}={NB}K_{{s}}{NB}−{NB}K_{{pv}}", f"Beschäftigungsabweichung (={NB}Leerkosten)"),
    (f"A_{{v}}{NB}={NB}K_{{i}}{NB}−{NB}K_{{s}}", "Verbrauchsabweichung"),
    (f"A_{{m}}{NB}={NB}A_{{v}}{NB}+{NB}A_{{b}}", "Mengenabweichung"),
    (f"A_{{p}}{NB}={NB}K_{{i}}^{{*}}{NB}−{NB}K_{{i}}", "Preisabweichung"),
]
FL = 6.5                            # Schriftgrad der Symbolliste
GZ = 0.55                           # Abstand der Einträge

# Block rechts: (Name, Symbol, K von, K bis, Spalte, Füllung)
F_AB, F_AV, F_AP = "EFEFEF", "A9A9A9", "D4D4D4"
BLOCK = [
    ("Preisabweichung", "A_{p}", KI, KIS, 0, F_AP),
    ("Verbrauchsabweichung", "A_{v}", KS, KI, 0, F_AV),
    ("Beschäftigungsabweichung", "A_{b}", KPV, KS, 0, F_AB),
    ("Mengenabweichung", "A_{m}", KPV, KI, 1, "FFFFFF"),
    ("Leerkosten", "K_{l}", KN, KF, 0, F_AB),
]
BX = 65.5
C1W, CG = 29.6, 0.6
C2W = X1 - BX - C1W - CG


def build(theme):
    t = theme
    dunkel = t.arrow
    kontur = t.role("box").line

    # Höhe der Symbolliste vorab
    def spalte(eintraege, sw, tw):
        hs = []
        for sym, txt in eintraege:
            n = max(len(umbrechen(sym, sw - 0.8, FL)), len(umbrechen(txt, tw - 0.8, FL)))
            hs.append(n * zeilenhoehe(FL))
        return hs
    LX, LSW, LTW = 0.3, 15.0, 40.8
    RX, RSW = LX + LSW + LTW + 2.0, 15.4
    RTW = X1 - RX - RSW
    hl, hr = spalte(LINKS, LSW, LTW), spalte(RECHTS, RSW, RTW)
    Y_LEG = OY + 6.6
    H = round(Y_LEG + max(sum(hl) + GZ * (len(hl) - 1), sum(hr) + GZ * (len(hr) - 1)) + 0.4, 1)
    f = Fig(W, H, t, STEM)

    # ------------------------------------------------------------ Hilfslinien B_i, B_p (gestrichelt)
    f.line([(px(BI), py(0)), (px(BI), py(KIS + 4))], color=t.info, lw=0.5, dash="sysDash", name="Senkrechte B_i")
    f.line([(px(BP), py(0)), (px(BP), py(KP))], color=t.info, lw=0.5, dash="sysDash", name="Senkrechte B_p")

    # ------------------------------------------------------------ Abweichungsflächen auf B_i
    BW = 2.2
    for name, sym, k0, k1, sp, fill in BLOCK:
        if sp != 0:
            continue
        f.box(px(BI) - BW / 2, py(k1), BW, py(k0) - py(k1), None, role="box_plain", rounded=False,
              fill=fill, line=kontur, lw=0.5, name=f"Fläche {name}")

    # ------------------------------------------------------------ Kostenfunktionen
    f.line([(px(0), py(verr(0))), (px(BEND), py(verr(BEND)))], color=dunkel, lw=0.9, name="Verrechnete Plankosten")
    f.line([(px(0), py(soll(0))), (px(BEND), py(soll(BEND)))], color=dunkel, lw=0.9, name="Sollkosten")
    f.line([(px(0), py(KF)), (px(BEND), py(KF))], color=dunkel, lw=0.9, name="Fixkosten")
    f.line([(px(0), py(nutz(0))), (px(BEND), py(nutz(BEND)))], color=dunkel, lw=0.9, name="Nutzkosten")

    # ------------------------------------------------------------ Achsen
    f.arrow([(OX, OY), (OX, TOP)], lw=1.0, name="Achse Kosten")
    f.arrow([(OX, OY), (px(BMAX), OY)], lw=1.0, name="Achse Beschäftigung")
    f.text(OX + 1.6, 0.0, 30.0, 3.4, [P("Kosten K", bold=True)], anchor="m", name="Achsentitel Kosten")
    f.text(px(BMAX) + 1.2, OY - 1.7, 30.0, 3.4, [P("Beschäftigung B", bold=True)], anchor="m",
           name="Achsentitel Beschäftigung")
    for b, s in ((BI, "B_{i}"), (BP, "B_{p}")):
        rtext(f, px(b) - 4, OY + 0.9, 8, 3.4, s, align="c", name=f"Achse {s}")

    # ------------------------------------------------------------ Winkel α
    a1 = math.degrees(math.atan2(KY * KP / BP, KX))
    f.line(arc_pts(OX, OY, 10.0, 0, a1), color=dunkel, lw=0.5, name="Winkelbogen")
    am = (a1 + math.degrees(math.atan2(KY * KF / BP, KX))) / 2
    cx, cy = polar(OX, OY, 7.4, am)
    f.text(cx - 1.4, cy - 1.5, 2.8, 3.0, [P("α")], align="c", anchor="m", name="Winkel α")

    # ------------------------------------------------------------ Punktbeschriftungen
    xl = px(BI) - BW / 2 - 0.7          # rechte Kante der Beschriftungen links von B_i
    for s, k in (("K_{i}^{*}", KIS), ("K_{i}", KI), ("K_{s}", KS + 3.0), ("K_{pv}", KPV + 1.5), ("K_{n}", KN + 3.0)):
        rtext(f, xl - 6.0, py(k) - 1.6, 6.0, 3.2, s, align="r", name=f"Punkt {s}")
    rtext(f, px(BP) + 0.7, py(KP - 3.8) - 1.6, 6.0, 3.2, "K_{p}", name="Punkt K_p")
    rtext(f, px(BEND) + 0.8, py(KF) - 1.6, 5.0, 3.2, "K_{f}", name="Punkt K_f")

    # ------------------------------------------------------------ Block rechts
    for name, sym, k0, k1, sp, fill in BLOCK:
        x = BX if sp == 0 else BX + C1W + CG
        w = C1W if sp == 0 else C2W
        y0, y1 = py(k1), py(k0)
        f.box(x, y0, w, y1 - y0, None, role="box_plain", rounded=False, fill=fill, line=kontur, lw=0.5,
              name=f"Block {name}")
        txt = name if sp == 0 else "Mengen-\nabweichung"
        rtext(f, x + 0.5, y0, w - 1.0, y1 - y0, f"{txt}\n{sym}", size=6.5, align="c", bg=fill,
              name=f"Blocktext {name}")

    # ------------------------------------------------------------ Symbolliste
    f.line([(0.3, Y_LEG - 1.6), (X1, Y_LEG - 1.6)], color=kontur, lw=0.35, name="Trennlinie Symbolliste")
    for eintraege, hs, x, sw, tw in ((LINKS, hl, LX, LSW, LTW), (RECHTS, hr, RX, RSW, RTW)):
        y = Y_LEG
        for (sym, txt), h in zip(eintraege, hs):
            rich(f, x, y, sw, h, umbrechen(sym, sw - 0.8, FL), FL, anchor="t", name=f"Symbol {sym[:12]}")
            rich(f, x + sw, y, tw, h, umbrechen(txt, tw - 0.8, FL), FL, anchor="t", name=f"Bedeutung {txt[:16]}")
            y += h + GZ
    return f
