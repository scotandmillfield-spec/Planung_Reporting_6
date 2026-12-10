/* RAHMEN-ANFANG */
/* Seitenrahmen des Controlling-Cockpits (Kap. 3.9, 6. Auflage) – Version 1.0. Gemeinsamer Teil aller Cockpitseiten.
   Quelle: quellen/kap3/_cockpit/rahmen.js; in die Seiten kopiert mit rahmen_einsetzen.py – in der Seite nicht ändern.
   Erwartet dashkit (DK) und DATA.rahmen (im daten_*.py: G["rahmen_daten"](STEM)). Beschreibung: _cockpit/README.md.
   RAHMEN.seite({untertitel, legende, navigation, filterLinie}) → {kopf, filter, inhalt: {x, y, b, h}, nav}
   RAHMEN.bullet(flaeche, {...}) · RAHMEN.tooltip(ziel, fn) · RAHMEN.link(parent, text, stem) · RAHMEN.mio(v, nk) ·
   RAHMEN.zeitraum(m0, m1) · RAHMEN.monat(m) */
const RAHMEN = (() => {
  "use strict";
  const { el, sv, tw, zahl, delta, wirkung, FARBE, NBSP } = DK;
  const R = (typeof DATA !== "undefined" && DATA.rahmen) || {};
  const NAV_B = 200;
  const LEGENDE = {
    ist: ["var(--ac)", "Ist"], plan: ["#FFFFFF", "Plan", "var(--ac)"], vj: ["var(--py)", "Vorjahr"],
    fc: ["var(--fc)", "Forecast"], gut: ["var(--gut)", "günstig"], schlecht: ["var(--schlecht)", "ungünstig"],
  };
  const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober",
                  "November", "Dezember"];
  el("style", {}, document.head, `
    .rh-titel { font-size: 22px; font-weight: bold; white-space: nowrap; }
    .rh-titel .rh-bereich { font-weight: normal; color: var(--muted); }
    .rh-titel a.rh-link, .rh-titel a.rh-link:visited { color: inherit; text-decoration: none; }
    body:not(.print) .rh-titel a.rh-link:hover { text-decoration: underline; }
    a.rh-link, a.rh-link:visited { color: var(--text); text-decoration: underline; text-underline-offset: 2px; }
    a.rh-link:hover { color: var(--ac); text-decoration-thickness: 2px; }
    .rh-nav { font-size: 14px; line-height: 18px; }
    .rh-nav .rh-kopf { font-weight: bold; margin: 0 0 4px; white-space: nowrap; }
    .rh-nav ul { list-style: none; margin: 0 0 12px; padding: 0; }
    .rh-nav li { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .rh-nav li.rh-aktiv { font-weight: bold; }
    .rh-leiste { display: flex; align-items: center; gap: 12px; margin-right: auto; font-size: 14px; }
    .rh-leiste select { font: inherit; font-size: 14px; height: 28px; border: 1px solid #9A9A9A; border-radius: 3px;
      background: #FFFFFF; color: var(--text); max-width: 260px; }
    .dk-leiste .dk-leiste-titel { margin-right: 18px; }
    .rh-vlinie { position: absolute; width: 0; border-left: 1px solid var(--linie); }`);

  /* ---------- Hilfen ---------- */
  const mio = (v, nk = 1) => zahl(v / 1000, nk);
  const monat = m => MONATE[((m % 12) + 12) % 12];
  const jahr = m => 2024 + Math.floor(m / 12);
  function zeitraum(m0, m1) {
    if (m0 === m1) return `${monat(m0)} ${jahr(m0)}`;
    return jahr(m0) === jahr(m1) ? `${monat(m0)}–${monat(m1)} ${jahr(m1)}` : `${monat(m0)} ${jahr(m0)} – ${monat(m1)} ${jahr(m1)}`;
  }
  function link(parent, text, stem, attrs = {}) {
    if (!stem) return el("span", attrs, parent, text);
    return el("a", { class: "rh-link", href: stem + ".html", ...attrs }, parent, text);
  }
  const tip = () => document.querySelector(".dk-tooltip");
  function tooltip(ziel, zeilenFn) {
    ziel.addEventListener("pointermove", ev => {
      const t = tip();
      t.textContent = "";
      zeilenFn().filter(Boolean).forEach((z, i) => el(i === 0 ? "b" : "div", {}, t, z));
      t.style.display = "block";
      const r = t.getBoundingClientRect();
      let x = ev.clientX + 14, y = ev.clientY + 14;
      if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - 14;
      if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - 14;
      t.style.left = x + "px"; t.style.top = y + "px";
    });
    ziel.addEventListener("pointerleave", () => { tip().style.display = "none"; });
  }
  const bereich = id => (R.bereiche || []).find(b => b.id === id) || {};
  const aktuellerBereich = () => bereich(R.bereich);

  /* ---------- Kopf: Brotkrume „Bereich › Seite“, Untertitel, Stand, Legende ---------- */
  function kopf(box, o) {
    box.textContent = "";
    const l = el("div", { id: "kopf-titel", style: "position:absolute;left:0;top:0" }, box);
    const t = el("div", { class: "rh-titel" }, l);
    const b = aktuellerBereich();
    const ziel = R.ist_start ? (R.bereich === "cockpit" ? null : R.startmenue) : b.start;
    const bs = el("span", { class: "rh-bereich" }, t);
    link(bs, b.name || "Controlling-Cockpit", ziel, { id: "rh-krume" });
    t.appendChild(document.createTextNode(" › "));
    el("span", {}, t, o.titel || R.titel || "");
    el("div", { class: "dk-untertitel", style: "margin-top:3px;white-space:nowrap" }, l, o.untertitel || "");
    const r = el("div", { style: "position:absolute;right:0;top:2px;text-align:right" }, box);
    el("div", { class: "dk-quelle", id: "rh-stand" }, r, "Stand " + (R.stand || ""));
    const lg = el("div", { id: "kopf-legende", class: "dk-legende", style: "margin-top:8px" }, r);
    (o.legende || ["ist", "plan", "vj", "fc"]).forEach(k => {
      const [farbe, text, rand] = LEGENDE[k];
      const s = el("span", {}, lg);
      el("i", { style: `background:${farbe};${rand ? "outline:1px solid " + rand + ";outline-offset:-1px" : ""}` }, s);
      s.appendChild(document.createTextNode(text));
    });
    // Platzprüfung: Titel und Untertitel dürfen Stand und Legende nicht berühren
    const frei = box.clientWidth - Math.max(r.querySelector("#rh-stand").offsetWidth, lg.offsetWidth) - 16;
    if (t.offsetWidth > frei || l.querySelector(".dk-untertitel").offsetWidth > box.clientWidth - lg.offsetWidth - 16)
      console.error("Rahmen: Titel oder Untertitel zu lang für den Kopf");
  }

  /* ---------- Navigation ---------- */
  function navLeiste() {
    if (DK.PRINT) return;
    const leiste = document.querySelector(".dk-leiste");
    if (!leiste) return;
    const nav = el("nav", { class: "rh-leiste", "aria-label": "Cockpit-Navigation" });
    leiste.insertBefore(nav, leiste.children[1] || null);
    if (R.bereich !== "cockpit") link(nav, "Startmenü", R.startmenue);
    const b = aktuellerBereich();
    if (!R.ist_start && b.start) link(nav, "Start-Cockpit " + b.name, b.start);
    const sel = el("select", { "aria-label": "Seite wählen" }, nav);
    const gruppe = (label, liste) => {
      const g = el("optgroup", { label }, sel);
      liste.forEach(s => { const op = el("option", { value: s.stem }, g, s.titel); if (s.stem === R.stem) op.selected = true; });
    };
    gruppe(b.name || "Cockpit", (R.seiten || []).filter(s => s.art === "V"));
    gruppe("Start-Cockpits", (R.bereiche || []).filter(x => x.start && x.id !== R.bereich)
      .map(x => ({ stem: x.start, titel: x.name })));
    sel.addEventListener("change", () => { if (sel.value !== R.stem) location.href = sel.value + ".html"; });
  }
  function navSpalte(box, o = {}) {
    box.textContent = "";
    box.classList.add("rh-nav");
    const b = aktuellerBereich();
    el("div", { class: "rh-kopf", id: "rh-nav-kopf" }, box, o.titel || "Analysen " + (b.name || ""));
    const ul = el("ul", { id: "rh-nav-liste" }, box);
    (R.seiten || []).filter(s => s.art === "V" && s.stem !== R.stem).forEach(s => {
      const li = el("li", { title: s.caption }, ul);
      link(li, s.titel, s.stem);
    });
    el("div", { class: "rh-kopf" }, box, "Weitere Bereiche");
    const ul2 = el("ul", { id: "rh-nav-bereiche" }, box);
    (R.bereiche || []).filter(x => x.id !== R.bereich && x.id !== "cockpit")
      .forEach(x => link(el("li", {}, ul2), x.name, x.start));
    link(el("li", {}, ul2), "Startmenü", R.startmenue);
    if (box.scrollHeight > box.clientHeight + 1) console.error("Rahmen: Navigation passt nicht in die Spalte");
    box.querySelectorAll("li").forEach(li => { if (li.scrollWidth > li.clientWidth + 1) console.error("Rahmen: Navigationseintrag gekürzt: " + li.textContent); });
  }

  /* ---------- Seite ---------- */
  function seite(o = {}) {
    DK.init({ titel: R.caption || R.titel || document.title });
    navLeiste();
    const spalte = o.navigation === "spalte";
    const W = spalte ? 992 - NAV_B - 20 : 992;
    const k = DK.box("kopf", 16, 10, 992, 46);
    kopf(k, o);
    DK.haarlinie(62);
    const filter = DK.box("filter", 16, 68, W, 46, "dk-filter");
    filter.style.justifyContent = "flex-start";
    if (o.filterLinie !== false) DK.haarlinie(122, 16, spalte ? 1024 - 16 - W : 16);
    let nav = null;
    if (spalte) {
      el("div", { class: "rh-vlinie", style: `left:${16 + W + 10}px;top:68px;height:574px` }, document.getElementById("seite"));
      nav = DK.box("navigation", 16 + W + 20, 68, NAV_B, 574);
      navSpalte(nav, o.nav || {});
    }
    return { kopf: k, filter, nav, inhalt: { x: 16, y: 130, b: W, h: 512 }, kopfNeu: oo => kopf(k, { ...o, ...oo }) };
  }

  /* ---------- Bullet-Chart (Start-Cockpits): Ist anthrazit, Vorjahr grau, Plan als Strich ----------
     o.zeilen: [{key, label, einheit, ist, plan, vj, fmt(v), richtung, prozent?, hinweis?}] – prozent: true für
     Quoten (Δ in %-Pkt.), sonst Δ in % des Vergleichswerts. o.auswahl, o.onClick(key), o.tooltip(z) optional. */
  function bullet(ziel, o) {
    const W = o.breite, n = o.zeilen.length, kopfH = 20;
    const rh = Math.floor((o.hoehe - kopfH) / n);
    const svg = sv("svg", { width: W, height: kopfH + rh * n, role: "img", "aria-label": o.aria || "Bullet-Charts" }, ziel);
    const lw = o.labelBreite || Math.ceil(Math.max(...o.zeilen.map(z => Math.max(tw(z.label, 14, true), tw(z.einheit || ""))))) + 14;
    const sp = o.spalten || [["Ist", 74], ["ΔPL", 96], ["ΔVJ", 96]];
    const rw = sp.reduce((s, x) => s + x[1], 0) + 8;
    const bw = W - lw - rw;
    const dTxt = (z, ref) => {
      if (ref == null || z.ist == null) return ["–", "neutral"];
      const d = z.prozent ? (z.ist - ref) * 100 : (z.ist - ref) / Math.abs(ref) * 100;
      return [delta(d, 1, z.prozent ? NBSP + "%-Pkt." : NBSP + "%"), wirkung(d, z.richtung ?? 1, 1)];
    };
    const kopf = sv("g", { id: "bu-kopf" }, svg);
    let x0 = W - rw + 8;
    sp.forEach(([t, w]) => { sv("text", { x: x0 + w, y: 13, "text-anchor": "end", class: "muted" }, kopf, t); x0 += w; });
    o.zeilen.forEach((z, i) => {
      const y = kopfH + i * rh, yc = y + rh / 2, blass = o.auswahl != null && o.auswahl !== z.key;
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (blass ? " dk-blass" : ""), id: "bu-" + z.key }, svg);
      sv("text", { x: 0, y: yc - 8, dy: "0.35em", style: "font-weight:bold" }, g, z.label);
      if (z.einheit) sv("text", { x: 0, y: yc + 9, dy: "0.35em", class: "muted" }, g, z.einheit);
      const werte = [z.ist, z.plan, z.vj].filter(v => v != null);
      const lo = Math.min(0, ...werte), hi = Math.max(...werte) * 1.08 || 1;
      const sx = v => lw + (v - lo) / (hi - lo) * bw;
      const bh = Math.min(24, rh * 0.62);
      if (z.vj != null) sv("rect", { x: Math.min(sx(0), sx(z.vj)), y: yc - bh / 2, width: Math.abs(sx(z.vj) - sx(0)), height: bh, fill: FARBE.vj }, g);
      if (z.ist != null) sv("rect", { x: Math.min(sx(0), sx(z.ist)), y: yc - bh / 6, width: Math.abs(sx(z.ist) - sx(0)), height: bh / 3, fill: FARBE.ist }, g);
      if (z.plan != null) sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yc - bh * 0.5 - 3, y2: yc + bh * 0.5 + 3, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("line", { x1: sx(0), x2: sx(0), y1: yc - bh / 2 - 4, y2: yc + bh / 2 + 4, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      let x = W - rw + 8;
      const zellen = [[z.ist == null ? "–" : z.fmt(z.ist), "font-weight:bold"]];
      [z.plan, z.vj].forEach(ref => { const [t, kl] = dTxt(z, ref); zellen.push([t, `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}`]); });
      zellen.forEach(([t, st], c) => { x += sp[c][1]; sv("text", { x, y: yc, dy: "0.35em", "text-anchor": "end", style: st }, g, t); });
      if (tw(z.fmt(z.ist ?? 0), 14, true) > sp[0][1] - 6) console.error("Bullet: Wert zu breit: " + z.label);
      const hit = sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(z.key));
      tooltip(hit, () => (o.tooltip ? o.tooltip(z) : [z.label + (z.einheit ? ", " + z.einheit : ""),
        `Ist ${z.ist == null ? "–" : z.fmt(z.ist)} · Plan ${z.plan == null ? "–" : z.fmt(z.plan)} · Vorjahr ${z.vj == null ? "–" : z.fmt(z.vj)}`,
        `ΔPL ${dTxt(z, z.plan)[0]} · ΔVJ ${dTxt(z, z.vj)[0]}`, z.hinweis, o.onClick ? "Klick hebt hervor" : ""]));
    });
    return svg;
  }

  return { seite, kopf, navSpalte, bullet, tooltip, link, mio, monat, jahr, zeitraum, daten: R, NAV_B, LEGENDE };
})();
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
  const SPB = { rang: 26, name: 192, wert: 56, anteil: 50, kum: 54, kl: 48, trend: 60 };
  function tabelle(ziel, li) {
    const dim = li.dim, t = el("table", { class: "dk-matrix abc", style: "width:486px" }, ziel);
    const cg = el("colgroup", {}, t);
    Object.values(SPB).forEach(b => el("col", { style: `width:${b}px` }, cg));
    const k = el("tr", {}, el("thead", {}, t));
    [["Nr.", "", ""], [{ artikel: "Artikel", kunde: "Kunde", region: "Region", verk: "Verkäufer" }[dim], "text-align:left", ""], ["Tsd. €", "", "sp-wert-" + dim], ["Ant. %", "", ""],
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
    if (!li.nC) return passt([`${li.nA} von ${n} ${D.plural} in Klasse A bringen ${zahl(li.aA, 0)}${NBSP}%; keine Klasse C`, `${li.nA} von ${n} in Klasse A (${zahl(li.aA, 0)}${NBSP}%)`], 486);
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
      { nr: 1, ziel: "v-artikel", anker: "links", versatz: [392, 0], regel: "SAY – Botschaft vermitteln", titel: "Konzentration als Satz",
        text: "Jede Rangliste sagt, wie viele Elemente die Klasse A bilden und wie wenig die Klasse C beiträgt – neu berechnet für Kennzahl, Zeitraum, Sicht und Auswahl. Das Original überließ die Deutung dem Leser." },
      { nr: 2, ziel: "sp-kl-artikel", versatz: [-8, -44], regel: "UNIFY – Semantische Notation", titel: "Klassen ohne Ampel",
        text: "A, B und C stehen als Buchstaben auf einer Graustufe (dunkel = wichtig), Trennlinien grenzen die Klassen ab. Das Original füllte die Klasse grün, gelb und rot – Rot für die C-Artikel suggeriert einen Fehler, wo nur ein kleiner Anteil gemeint ist." },
      { nr: 3, ziel: "sp-trend-artikel", versatz: [0, -44], regel: "EXPRESS – Passende Darstellung", titel: "Trend als Minisäulen",
        text: "Sechs Säulen zeigen Januar bis Juni je Zeile im eigenen Maßstab (Verlauf, nicht Höhe); bei „Juni 2027“ ist der Berichtsmonat dunkel. Im Original standen blaue Balken auf schwarzem Grund ohne Angabe des Zeitraums." },
      { nr: 4, ziel: "f-auswahl", anker: "links", versatz: [-2, 10], regel: "STRUCTURE – Inhalte ordnen", titel: "Dynamisch durch Kreuzfilter",
        text: "Ein Klick auf einen Artikel, Kunden, Verkäufer oder eine Region filtert die drei anderen Listen und rechnet deren ABC-Klassen neu. Das ersetzt die vier Einzelfilter (Produktgr., Kundengr., Region, Verkäufer) über den Tabellen des Originals." },
      { nr: 5, ziel: "sp-kum-kunde", versatz: [0, -44], regel: "CHECK – Visuelle Integrität", titel: "Vollständige Basis",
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
