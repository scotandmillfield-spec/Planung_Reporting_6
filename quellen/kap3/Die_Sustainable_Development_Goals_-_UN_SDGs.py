"""Abb. 3.9X – Die Sustainable Development Goals – UN SDGs (In Anlehnung an United Nations 2024)."""
# Muster: Raster 6 × 3 wie das Original, je Ziel eine Kachel mit Nummer und deutschem Kurznamen
# (Bezeichnungen des Regionalen Informationszentrums der Vereinten Nationen, unric.org/de/17ziele).
# Bewusst KEINE SDG-Icons, Farben, Logos oder UN-Emblem nachgezeichnet (geschützt); die 18. Kachel
# (SDG-Rad im Original) trägt stattdessen die Bezeichnung des Zielsystems. Kopfzeile „Sustainable
# Development Goals“ mit UN-Emblem entfällt (Bildtitel, steht in der Caption).
# Caption-Quelle bleibt; Nummer der Abbildung offen (3.9X).
STEM = "Die_Sustainable_Development_Goals_-_UN_SDGs"
from bookfig import Fig, P, SHY

W = 110
X0, X1 = 0.3, W - 0.3
NC, NR = 6, 3
GAP = 1.2
S = SHY

ZIELE = [
    "Keine Armut",
    "Kein Hunger",
    "Gesundheit und Wohlergehen",
    "Hochwertige Bildung",
    f"Geschlechter{S}gleichheit",
    f"Sauberes Wasser und Sanitär{S}einrichtungen",
    "Bezahlbare und saubere Energie",
    f"Menschen{S}würdige Arbeit und Wirtschafts{S}wachstum",
    f"Industrie, Innovation und Infra{S}struktur",
    f"Weniger Ungleich{S}heiten",
    "Nachhaltige Städte und Gemeinden",
    "Nachhaltiger Konsum und Produktion",
    "Maßnahmen zum Klimaschutz",
    "Leben unter Wasser",
    "Leben an Land",
    f"Frieden, Gerechtig{S}keit und starke Institutionen",
    f"Partner{S}schaften zur Erreichung der Ziele",
]
INS = (0.9, 0.8)


def inhalt(nr, name, theme):
    return [P(str(nr), size=11, bold=True, color=theme.role("header").fill),
            P(name, size=6.5, space_before=1.2)]


def build(theme):
    t = theme
    cw = (X1 - X0 - (NC - 1) * GAP) / NC
    tmp = Fig(W, 30, t)
    ch = max(cw, max(tmp.measure(inhalt(i + 1, z, t), cw, INS) for i, z in enumerate(ZIELE)) + 0.4)
    H = round(0.3 + NR * ch + (NR - 1) * GAP + 0.3, 1)
    f = Fig(W, H, t, STEM)
    for i, name in enumerate(ZIELE):
        r, c = divmod(i, NC)
        x, y = X0 + c * (cw + GAP), 0.3 + r * (ch + GAP)
        f.box(x, y, cw, ch, inhalt(i + 1, name, t), role="box", align="l", anchor="t", ins=INS,
              name=f"Ziel {i + 1}")
    # 18. Kachel: Bezeichnung des Zielsystems statt SDG-Rad
    x, y = X0 + (NC - 1) * (cw + GAP), 0.3 + (NR - 1) * (ch + GAP)
    f.box(x, y, cw, ch, [P("17 Ziele für nachhaltige Entwicklung", size=6.5, bold=True),
                         P("Agenda 2030 der Vereinten Nationen", size=6.0, space_before=1.2,
                           color=t.text_muted)],
          role="box_hi", align="l", anchor="t", ins=INS, name="Agenda 2030")
    return f
