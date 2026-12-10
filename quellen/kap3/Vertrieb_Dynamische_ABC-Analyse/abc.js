/* RAHMEN-ANFANG */
/* RAHMEN-ENDE */
/* Abb. 3.111 „Vertrieb: Dynamische ABC-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Vier Ranglisten (Artikel, Kunden, Regionen, Verkäufer) mit Wert, Anteil, kumuliertem Anteil, ABC-Klasse und
   Monatstrend. Schalter Kennzahl (Umsatz, DB I), Sicht (Renner = größte, Penner = kleinste Werte) und Zeitraum.
   „Dynamisch“: Ein Klick auf eine Zeile filtert die drei anderen Listen auf dieses Element; Anteile und ABC-Klassen
   werden für jede Auswahl neu gerechnet (A bis 80 %, B bis 95 % des kumulierten Werts, C Rest). Esc hebt auf.
   Daten: abc.json aus daten_abc.py (Bereichsmodul Vertrieb; Umsatz und DB I je Kunde × Artikel × Monat). */
(() => {
  "use strict";
  const { zahl, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, VK = DATA.verkaeufer, KD = DATA.kunden, ART = DATA.artikel, Z = DATA.zeilen;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"];
  const S = { kz: "umsatz", sicht: "renner", zr: 1, auswahl: null };          // auswahl: {dim, key}
  const ZR = ["Juni 2027", "Januar–Juni 2027"], KZ = { umsatz: "Umsatz", db1: "DB I" };
  const DIM = {
    artikel: { titel: "Artikel", plural: "Artikeln", von: z => z[1], name: i => ART[i][0] + " " + ART[i][1], zusatz: i => "Produktgruppe " + ART[i][2] },
    kunde: { titel: "Kunden", plural: "Kunden", von: z => z[0], name: i => KD[i][0], zusatz: i => `${KD[i][3]}, Region ${REG[KD[i][1]]}, ${VK[KD[i][2]][0]}` },
    region: { titel: "Regionen", plural: "Regionen", von: z => KD[z[0]][1], name: i => REG[i], zusatz: () => "Vertriebsregion (Sitz des Kunden)" },
    verk: { titel: "Verkäufer", plural: "Verkäufern", von: z => KD[z[0]][2], name: i => VK[i][0], zusatz: i => `${VK[i][2]}, Region ${REG[VK[i][1]]}` },
  };
  const DIMS = ["artikel", "kunde", "region", "verk"], N_ZEILEN = 8;
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (dim, key) => {
    S.auswahl = S.auswahl && S.auswahl.dim === dim && S.auswahl.key === key ? null : { dim, key };
    zeichnen();
  };
  el("style", {}, document.head, `
    table.abc { table-layout: fixed; width: auto; }
    table.abc th, table.abc td { padding-left: 5px; padding-right: 5px; overflow: hidden; }
    table.abc td.abc-name { text-align: left; text-overflow: ellipsis; }
    table.abc td.abc-rang { text-align: right; color: var(--muted); padding-left: 0; }
    table.abc .abc-kl { display: inline-block; width: 22px; height: 17px; line-height: 17px; text-align: center; font-weight: bold; }
    table.abc .abc-A { background: #3A3F44; color: #FFFFFF; } table.abc .abc-B { background: #A9A9A9; color: #1A1A1A; }
    table.abc .abc-C { background: #EFEFEF; color: #1A1A1A; }`);

  /* ---------- Rangliste einer Dimension: Summen, Anteile, Klassen, Trend ---------- */
  function liste(dim) {
    const D = DIM[dim], f = S.auswahl && S.auswahl.dim !== dim ? S.auswahl : null, j = S.kz === "umsatz" ? 2 : 3, m = new Map();
    Z.forEach(z => {
      if (f && DIM[f.dim].von(z) !== f.key) return;
      const k = D.von(z);
      let e = m.get(k);
      if (!e) m.set(k, e = { key: k, name: D.name(k), trend: [0, 0, 0, 0, 0, 0], wert: 0 });
      for (let i = 0; i < 6; i++) e.trend[i] += z[j][i];
    });
    const alle = [...m.values()];
    alle.forEach(e => { e.wert = S.zr === 0 ? e.trend[5] : e.trend.reduce((a, b) => a + b, 0); });
    alle.sort((a, b) => b.wert - a.wert);
    const ges = alle.reduce((s, e) => s + e.wert, 0);
    let kum = 0;
    alle.forEach((e, i) => {
      e.rang = i + 1;
      e.klasse = ges <= 0 ? "C" : kum < 0.8 * ges ? "A" : kum < 0.95 * ges ? "B" : "C";
      kum += e.wert;
      e.anteil = ges > 0 ? e.wert / ges * 100 : null; e.kum = ges > 0 ? kum / ges * 100 : null;
    });
    const zahlKl = k => alle.filter(e => e.klasse === k), anteilKl = k => (ges > 0 ? zahlKl(k).reduce((s, e) => s + e.wert, 0) / ges * 100 : 0);
    const sicht = S.sicht === "renner" ? alle.slice(0, N_ZEILEN) : alle.slice(-N_ZEILEN).reverse();
    return { dim, alle, sicht, ges, nA: zahlKl("A").length, nB: zahlKl("B").length, nC: zahlKl("C").length, aA: anteilKl("A"), aC: anteilKl("C") };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist"], untertitel: "ABC-Klassen nach kumuliertem Anteil: A bis 80 %, B bis 95 %, C Rest" });
  const neu = () => { zeichnen(); };
  DK.schnitt(L.filter, "Kennzahl", "knoepfe", { optionen: [["umsatz", "Umsatz"], ["db1", "DB I"]], wert: S.kz, onChange: w => { S.kz = w; neu(); } });
  DK.schnitt(L.filter, "Sicht", "knoepfe", { optionen: [["renner", "Renner"], ["penner", "Penner"]], wert: S.sicht, onChange: w => { S.sicht = w; neu(); } });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: ZR.map((n, i) => [i, n]), wert: S.zr, onChange: w => { S.zr = w; neu(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-auswahl" }, L.filter);
  el("label", {}, info, "Auswahl (Klick auf eine Zeile)");
  const infoText = el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "");
  const B = { artikel: DK.box("v-artikel", 16, 130, 486, 250), kunde: DK.box("v-kunde", 522, 130, 486, 250),
              region: DK.box("v-region", 16, 392, 486, 250), verk: DK.box("v-verk", 522, 392, 486, 250) };
  DK.haarlinie(384);

  /* ---------- Tabelle ---------- */
  const t0 = v => zahl(v, 0), p1 = v => (v == null ? "–" : zahl(v, 1));
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const SPB = { rang: 30, name: 176, wert: 62, anteil: 54, kum: 50, kl: 46, trend: 68 };
  function tabelle(ziel, li) {
    const dim = li.dim, t = el("table", { class: "dk-matrix abc" }, ziel);
    const cg = el("colgroup", {}, t);
    Object.values(SPB).forEach(b => el("col", { style: `width:${b}px` }, cg));
    const k = el("tr", {}, el("thead", {}, t));
    [["Nr.", "", ""], [DIM[dim].titel.replace(/n$/, dim === "kunde" ? "" : "n"), "text-align:left", ""], ["Tsd. €", "", "sp-wert-" + dim], ["Anteil %", "", ""],
     ["kum. %", "", "sp-kum-" + dim], ["Klasse", "text-align:center", "sp-kl-" + dim], ["Jan–Jun", "text-align:center", "sp-trend-" + dim]]
      .forEach(([x, st, id]) => el("th", { style: st, ...(id ? { id } : {}) }, k, x));
    const tb = el("tbody", {}, t), gew = S.auswahl && S.auswahl.dim === dim ? S.auswahl.key : null;
    li.sicht.forEach((e, i) => {
      const vor = li.sicht[i - 1];
      if (vor && vor.klasse !== e.klasse && tb.lastChild) tb.lastChild.classList.add("dk-trenner");
      const tr = el("tr", { class: "dk-zeile" + (gew != null && gew !== e.key ? " dk-blass" : "") }, tb);
      el("td", { class: "abc-rang" }, tr, String(e.rang));
      el("td", { class: "abc-name", title: e.name }, tr, e.name);
      el("td", {}, tr, t0(e.wert)); el("td", {}, tr, p1(e.anteil)); el("td", {}, tr, p1(e.kum));
      el("span", { class: "abc-kl abc-" + e.klasse }, el("td", { style: "text-align:center" }, tr), e.klasse);
      const td = el("td", { class: "dk-dbalken" }, tr), W = SPB.trend - 10, H = 18;
      const svg = sv("svg", { width: W, height: H, style: "display:block;margin:0 auto" }, td);
      const max = Math.max(1e-9, ...e.trend.map(Math.abs)), neg = Math.min(0, ...e.trend) < 0, y0 = neg ? H / 2 : H - 1, hh = neg ? H / 2 - 1 : H - 2;
      e.trend.forEach((v, q) => { const h = Math.max(1, Math.abs(v) / max * hh);
        sv("rect", { x: q * (W / 6) + 1, y: v >= 0 ? y0 - h : y0, width: W / 6 - 2, height: h, fill: S.zr === 0 && q < 5 ? "#A9A9A9" : FARBE.ist }, svg); });
      sv("line", { x1: 0, x2: W, y1: y0 + 0.5, y2: y0 + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      tr.addEventListener("click", () => waehlen(dim, e.key));
      RAHMEN.tooltip(tr, () => [`${e.rang}. ${e.name}`, DIM[dim].zusatz(e.key),
        `${KZ[S.kz]} ${ZR[S.zr]}: ${t0(e.wert)} Tsd. € = ${p1(e.anteil)}${NBSP}% (kumuliert ${p1(e.kum)}${NBSP}%), Klasse ${e.klasse}`,
        "Januar–Juni: " + e.trend.map((v, q) => `${MON[q]} ${t0(v)}`).join(" · "), "Klick filtert die anderen Ranglisten"]);
    });
  }
  function botschaft(li) {
    const D = DIM[li.dim], n = li.alle.length;
    if (!n) return "Keine Werte in dieser Auswahl";
    if (li.ges <= 0) return `${KZ[S.kz]} insgesamt ${t0(li.ges)} Tsd. € – keine Anteile berechenbar`;
    if (S.sicht === "penner") { const e = li.alle[n - 1];
      return passt([`Schlusslicht ${e.name} mit ${t0(e.wert)} Tsd. €; ${li.nC} von ${n} ${D.plural} in Klasse C (${zahl(li.aC, 1)}${NBSP}%)`,
                    `Schlusslicht ${e.name}; ${li.nC} von ${n} in Klasse C (${zahl(li.aC, 1)}${NBSP}%)`, `${li.nC} von ${n} in Klasse C (${zahl(li.aC, 1)}${NBSP}%)`], 486); }
    return passt([`${li.nA} von ${n} ${D.plural} in Klasse A bringen ${zahl(li.aA, 0)}${NBSP}%; ${li.nC} in Klasse C nur ${zahl(li.aC, 1)}${NBSP}%`,
                  `${li.nA} von ${n} in Klasse A (${zahl(li.aA, 0)}${NBSP}%), ${li.nC} in Klasse C (${zahl(li.aC, 1)}${NBSP}%)`], 486);
  }

  /* ---------- Zeichnen ---------- */
  let AKT = {};
  function zeichnen() {
    const a = S.auswahl;
    infoText.textContent = a ? `${DIM[a.dim].titel}: ${DIM[a.dim].name(a.key)} – Esc hebt auf` : "keine – alle Kunden und Artikel";
    infoText.style.color = a ? "var(--text)" : "var(--muted)";
    DIMS.forEach(dim => {
      const li = AKT[dim] = liste(dim), n = li.alle.length;
      const bereich = S.sicht === "renner" ? `Rang 1–${Math.min(N_ZEILEN, n)} von ${n}` : `Rang ${Math.max(1, n - N_ZEILEN + 1)}–${n} von ${n}`;
      const v = DK.visual(B[dim], { titel: `${DIM[dim].titel} nach ${KZ[S.kz]}`, einheit: `${bereich}, Tsd. €`, botschaft: botschaft(li) });
      tabelle(v.flaeche, li);
    });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-artikel", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Konzentration als Satz",
        text: "Jede Rangliste sagt, wie viele Elemente die Klasse A bilden und wie wenig die Klasse C beiträgt – neu berechnet für Kennzahl, Zeitraum, Sicht und Auswahl. Das Original überließ die Deutung dem Leser." },
      { nr: 2, ziel: "sp-kl-artikel", versatz: [4, -4], regel: "UNIFY – Semantische Notation", titel: "Klassen ohne Ampel",
        text: "A, B und C stehen als Buchstaben auf einer Graustufe (dunkel = wichtig), Trennlinien grenzen die Klassen ab. Das Original füllte die Klasse grün, gelb und rot – Rot für die C-Artikel suggeriert einen Fehler, wo nur ein kleiner Anteil gemeint ist." },
      { nr: 3, ziel: "sp-trend-artikel", versatz: [6, -4], regel: "EXPRESS – Passende Darstellung", titel: "Trend als Minisäulen",
        text: "Sechs Säulen zeigen Januar bis Juni je Zeile im eigenen Maßstab (Verlauf, nicht Höhe); bei „Juni 2027“ ist der Berichtsmonat dunkel. Im Original standen blaue Balken auf schwarzem Grund ohne Angabe des Zeitraums." },
      { nr: 4, ziel: "f-auswahl", anker: "links", versatz: [-2, 10], regel: "STRUCTURE – Inhalte ordnen", titel: "Dynamisch durch Kreuzfilter",
        text: "Ein Klick auf einen Artikel, Kunden, Verkäufer oder eine Region filtert die drei anderen Listen und rechnet deren ABC-Klassen neu. Das ersetzt die vier Einzelfilter (Produktgr., Kundengr., Region, Verkäufer) über den Tabellen des Originals." },
      { nr: 5, ziel: "sp-kum-kunde", versatz: [4, -4], regel: "CHECK – Visuelle Integrität", titel: "Vollständige Basis",
        text: "Anteile beziehen sich auf alle Elemente der Auswahl, nicht nur auf die acht gezeigten; der Titel nennt den Rangbereich. Summe Januar–Juni: Umsatz 128,0 Mio. €, DB I 20,4 Mio. € wie im Start-Cockpit. Im Original endeten die Listen bei 97,5 % ohne Hinweis auf den Rest, und die vier Tabellen hatten unterschiedliche Gesamtumsätze." },
      { nr: 6, ziel: "filter", anker: "links", versatz: [318, 12], regel: "CONDENSE – Informationsdichte", titel: "Renner und Penner auf einen Klick",
        text: "Der Schalter „Sicht“ zeigt die acht größten oder die acht kleinsten Werte – mit Rang, Wert, Anteil, kumuliertem Anteil, Klasse und Trend in einer Zeile. Die Spalte „Umsatz kum.“ des Originals entfällt, der kumulierte Anteil sagt dasselbe." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Rahmen und Füllflächen",
        text: "Schwarze Trendfelder, farbige Klassenflächen, graue Markierungszeile, Firmenfeld und Stempel entfallen; Werte stehen in Tsd. € statt in Euro mit sieben Stellen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Umsatz/DB I (Kunde, Artikel, Monat) wie in der CSV-Datei, Dimensionen Kunde (Region, Verkäufer) und Artikel.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-40, 14], titel: "Schalter Kennzahl, Sicht, Zeitraum", visual: "Datenschnitt (Kachel, Einfachauswahl)",
        felder: "Kennzahl über Feldparameter (Umsatz, DB I); Sicht über eine Hilfstabelle (Renner, Penner); Zeitraum (Monat, kumuliert)",
        hinweis: "Die Sicht steuert die Sortierung und den Top-N-Filter: Renner = RANKX absteigend ≤ 8, Penner = RANKX aufsteigend ≤ 8." },
      { id: "B", ziel: "v-artikel", versatz: [-40, 0], titel: "Rangliste Artikel", visual: "Tabelle",
        felder: "Rang (RANKX über ALLSELECTED), Artikel, Wert, Anteil % (DIVIDE durch CALCULATE(…; ALLSELECTED(Artikel))), kum. % (Summe der Anteile bis zum Rang), Klasse (SWITCH: A bis 80 %, B bis 95 %, sonst C), Trend (Sparkline nach Monat)",
        format: "Klasse: bedingte Hintergrundfarbe #3A3F44 / #A9A9A9 / #EFEFEF; Sparkline Typ Säule, #3A3F44", hinweis: "Weil die Klasse mit ALLSELECTED rechnet, folgt sie Datenschnitten und Kreuzfiltern – das ist die „dynamische“ ABC-Analyse." },
      { id: "C", ziel: "v-kunde", versatz: [-40, 0], titel: "Rangliste Kunden", visual: "Tabelle", felder: "wie B mit Kunde[Name]" },
      { id: "D", ziel: "v-region", versatz: [-40, 0], titel: "Rangliste Regionen", visual: "Tabelle", felder: "wie B mit Kunde[Region]" },
      { id: "E", ziel: "v-verk", versatz: [-40, 0], titel: "Rangliste Verkäufer", visual: "Tabelle", felder: "wie B mit Kunde[Verkäufer]",
        hinweis: "Interaktionen bearbeiten: jede Tabelle filtert die drei anderen (Kreuzfilter)." },
    ],
    theme: DK.thema(),
    csv: { name: "abc_analyse_daten.csv", text: () => {
      const z = ["Kunde;Region;Verkaeufer;Artikel;Produktgruppe;Monat_2027;Umsatz_TEUR;DB_I_TEUR"], f = x => String(x).replace(".", ",");
      Z.forEach(([k, a, u, d]) => { for (let i = 0; i < 6; i++) if (u[i] || d[i])
        z.push([KD[k][0], REG[KD[k][1]], VK[KD[k][2]][0], ART[a][0] + " " + ART[a][1], ART[a][2], i + 1, f(u[i]), f(d[i])].join(";")); });
      return z.join("\r\n"); } },
    tabellen: () => DIMS.map(dim => ({ titel: `${DIM[dim].titel} nach ${KZ[S.kz]} – ${ZR[S.zr]} (alle ${AKT[dim].alle.length}, Tsd. €)`,
      kopf: ["Nr.", DIM[dim].titel, "Tsd. €", "Anteil %", "kum. %", "Klasse"],
      zeilen: AKT[dim].alle.map(e => [String(e.rang), e.name, t0(e.wert), p1(e.anteil), p1(e.kum), e.klasse]) })),
  });
  zeichnen();
})();
