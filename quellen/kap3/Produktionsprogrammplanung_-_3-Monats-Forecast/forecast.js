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
/* Abb. 3.125 „Produktionsprogrammplanung – 3-Monats-Forecast“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Rollierender Produktionsplan Juli–September 2027: oben links Absatz und Produktion (Linien) über dem
   Fertigwarenbestand (Säulen) der Monate 2027, oben rechts die Auslastung der Anlagengruppen im Planquartal, unten
   die Planungsmatrix (Anfangsbestand, disponierte Kundenaufträge, Absatz-Forecast, Bedarf, DB-I-Quote, geplante
   Produktion je Monat, Endbestand) nach Produktgruppen bzw. Artikeln.
   Daten: forecast.json aus daten_forecast.py (Cockpit-Modell + Bereichsmodul Produktion). Datenschnitte Werk und
   Produktgruppe; Klick auf eine Zeile filtert das Mengendiagramm, Klick auf Monat oder Anlagengruppe hebt hervor. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const ART = DATA.artikel.map((a, i) => ({ ...a, i })), PG = DATA.pg, AG = DATA.ag, WERKE = DATA.werke, GR = DATA.gruppen;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const Q3 = [6, 7, 8];
  const S = { werk: "alle", pg: "alle", auswahl: null, sort: { key: "quote", ab: true } };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 1) => zahl(v * 100, nk) + NBSP + "%";
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);

  /* ---------- Daten ---------- */
  const imFilter = a => (S.werk === "alle" || a.werk === +S.werk) && (S.pg === "alle" || a.pg === +S.pg);
  const artikel = () => ART.filter(imFilter);
  const bereichName = () => (S.pg !== "alle" ? PG[+S.pg] : S.werk === "alle" ? "Alle Produktgruppen" : WERKE[+S.werk]);
  function werte(arts) {
    const o = { ab: sum(arts, a => a.ab), disp: sum(arts, a => a.disp), absatz: sum(arts, a => a.absatz[6] + a.absatz[7] + a.absatz[8]),
                mind: sum(arts, a => a.mind), jul: sum(arts, a => a.prod[6]), aug: sum(arts, a => a.prod[7]), sep: sum(arts, a => a.prod[8]),
                eb: sum(arts, a => a.bestand[8]), gl: sum(arts, a => a.gl), db1: sum(arts, a => a.db1),
                lose: sum(arts, a => a.lose[0] + a.lose[1] + a.lose[2]), avg6: sum(arts, a => a.absatz.slice(0, 6).reduce((x, y) => x + y, 0)) / 6 };
    o.bedarf = sum(arts, a => Math.max(0, a.absatz[6] + a.absatz[7] + a.absatz[8] + a.mind - a.ab));
    o.prod = o.jul + o.aug + o.sep;
    o.deckung = o.absatz ? o.disp / o.absatz : 0;
    o.quote = o.gl ? o.db1 / o.gl : 0;
    return o;
  }
  function zeilen() {
    const arts = artikel();
    if (S.pg === "alle")
      return PG.map((p, i) => ({ key: "pg" + i, label: p, arts: arts.filter(a => a.pg === i), info: "Produktgruppe" })).filter(z => z.arts.length);
    const out = [];
    AG.forEach((g, gi) => {
      if (g.pg !== +S.pg) return;
      const ga = arts.filter(a => a.ag === gi);
      if (!ga.length) return;
      out.push({ key: "ag" + gi, label: g.name, arts: ga, info: "Artikelgruppe", trenner: out.length > 0, gruppe: true });
      ga.forEach(a => out.push({ key: "a" + a.i, label: NBSP + NBSP + NBSP + a.name, arts: [a], info: `Artikel ${a.id}, Standardlosgröße ${zahl(a.los, 0)} Stück` }));
    });
    return out;
  }
  function fokus() {
    const s = S.auswahl && S.auswahl.typ === "zeile" ? zeilen().find(x => x.key === S.auswahl.key) : null;
    return s ? { arts: s.arts, name: s.label.trim() } : { arts: artikel(), name: bereichName() };
  }
  /* Mengeneinheit je Ansicht: Tsd. Stück, bei kleinen Mengen Stück */
  const einheit = max => (max >= 100000 ? { t: "Tsd. Stück", f: v => zahl(v / 1000, 1), k: 1000 } : { t: "Stück", f: v => zahl(v, 0), k: 1 });
  /* Diagramm: höchstens fünf Zeichen je Säulenbeschriftung */
  const einheitDiagramm = max => (max >= 1e6 ? { t: "Mio. Stück", f: v => zahl(v / 1e6, 2) } : max >= 10000 ? { t: "Tsd. Stück", f: v => zahl(v / 1000, 1) }
                                                                                                  : { t: "Stück", f: v => zahl(v, 0) });

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "fc"], untertitel: "Alle Produktgruppen · Forecast Juli–September 2027" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.pg !== "alle" && !ART.some(a => a.pg === +S.pg && (w === "alle" || a.werk === +w))) S.pg = "alle";
                       S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const pgs = PG.map((p, i) => [String(i), p]).filter(([i]) => ART.some(a => a.pg === +i && (S.werk === "alle" || a.werk === +S.werk)));
    DK.schnitt(L.filter, "Produktgruppe", "dropdown", { optionen: [["alle", "Alle Produktgruppen"], ...pgs], wert: S.pg, breite: 250,
      onChange: w => { S.pg = w; S.auswahl = null; zeichnen(); } });
    const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
    el("label", {}, info, "Planungszeitraum");
    el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Juli–September 2027 (3-Monats-Forecast)");
  }
  filterZeichnen();
  const WL = 590, WR = 992 - WL - 24;
  const bMe = DK.box("v-mengen", 16, 130, WL, 234);
  const bAu = DK.box("v-auslastung", 16 + WL + 24, 130, WR, 234);
  DK.haarlinie(370);
  const bMx = DK.box("v-matrix", 16, 378, 992, 264);

  /* ---------- Absatz, Produktion (Linien) und Bestand (Säulen) ---------- */
  function mengen(f) {
    const r = k => MON.map((_, i) => sum(f.arts, a => a[k][i]));
    return { absatz: r("absatz"), prod: r("prod"), bestand: r("bestand") };
  }
  function mengenDiagramm(ziel, breite, hoehe, d, eh) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Absatz, Produktion und Fertigwarenbestand 2027" }, ziel);
    const links = 98, rechts = 8, PW = breite - links - rechts, slot = PW / 12, bw = Math.min(26, slot * 0.6);
    const oH = Math.round((hoehe - 22) * 0.52), uTop = oH + 8, uH = hoehe - 22 - uTop;       // oben Linien, unten Säulen
    const fl = [...d.absatz, ...d.prod], lo = Math.min(...fl) * 0.9, hi = Math.max(...fl) * 1.02;
    const sy = v => 24 + (oH - 30) * (1 - (v - lo) / (hi - lo || 1));
    const bmax = Math.max(...d.bestand, 1), by = v => uTop + 16 + (uH - 16) * (1 - v / bmax);
    const cx = i => links + slot * i + slot / 2;
    // Planquartal hinterlegen
    sv("rect", { x: links + slot * 6, y: 0, width: slot * 3, height: hoehe - 20, fill: "var(--flaeche)", id: "me-q3" }, svg);
    sv("text", { x: links + slot * 7.5, y: 11, "text-anchor": "middle", class: "muted" }, svg, "3-Monats-Forecast");
    // Legende der Linien links (direkt am Diagramm statt im Kopf)
    const gL = sv("g", { id: "me-l1" }, svg), ym = 24 + (oH - 30) / 2;
    sv("line", { x1: 0, x2: 16, y1: ym - 9, y2: ym - 9, stroke: "var(--ac)", "stroke-width": 2.5 }, gL);
    sv("text", { x: 20, y: ym - 9, dy: "0.35em" }, gL, "Absatz");
    sv("line", { x1: 0, x2: 16, y1: ym + 9, y2: ym + 9, stroke: "var(--ac)", "stroke-width": 2, "stroke-dasharray": "5 3" }, gL);
    sv("text", { x: 20, y: ym + 9, dy: "0.35em" }, gL, "Produktion");
    sv("text", { x: 0, y: uTop + 16 + (uH - 16) / 2, dy: "0.35em", class: "muted", id: "me-l2" }, svg, "Bestand");
    const linie = (w, attrs) => { // Ist durchgezogen bis Juni, Forecast ab Juni grau
      sv("polyline", { points: w.slice(0, 6).map((v, i) => `${cx(i)},${sy(v)}`).join(" "), fill: "none", ...attrs, stroke: "var(--ac)" }, svg);
      sv("polyline", { points: w.slice(5).map((v, i) => `${cx(i + 5)},${sy(v)}`).join(" "), fill: "none", ...attrs, stroke: "var(--fc)" }, svg);
    };
    linie(d.prod, { "stroke-width": 2, "stroke-dasharray": "5 3" });
    linie(d.absatz, { "stroke-width": 2.5 });
    const gM = sv("g", { id: "me-monate" }, svg);
    for (let i = 0; i < 12; i++) {
      const blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gM);
      sv("circle", { cx: cx(i), cy: sy(d.absatz[i]), r: 3, fill: i < 6 ? "var(--ac)" : "var(--fc)" }, g);
      sv("circle", { cx: cx(i), cy: sy(d.prod[i]), r: 3, fill: "#FFFFFF", stroke: i < 6 ? "var(--ac)" : "var(--fc)", "stroke-width": 1.5 }, g);
      sv("rect", { x: cx(i) - bw / 2, y: by(d.bestand[i]), width: bw, height: uTop + uH - by(d.bestand[i]), fill: i < 6 ? FARBE.ist : FARBE.fc }, g);
      sv("text", { x: cx(i), y: by(d.bestand[i]) - 4, "text-anchor": "middle" }, g, eh.f(d.bestand[i]));
      sv("text", { x: cx(i), y: hoehe - 4, "text-anchor": "middle", style: Q3.includes(i) ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i < 6 ? "Ist" : "Forecast"})`,
        `Absatz ${zahl(d.absatz[i], 0)} Stück · Produktion ${zahl(d.prod[i], 0)} Stück`,
        `Bestandsveränderung ${delta(d.prod[i] - d.absatz[i], 0)} Stück · Bestand Monatsende ${zahl(d.bestand[i], 0)} Stück`,
        `Reichweite ${zahl(d.bestand[i] / (d.absatz[Math.min(11, i + 1)] || 1) * 30.4, 0)} Tage (Absatz des Folgemonats)`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: links, x2: links + PW, y1: uTop + uH + 0.5, y2: uTop + uH + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }
  function botschaftMe(d, f, eh) {
    const ab = d.bestand[5], eb = d.bestand[8], pr = d.prod[6] + d.prod[7] + d.prod[8], as = d.absatz[6] + d.absatz[7] + d.absatz[8];
    const wer = f.name === "Alle Produktgruppen" ? "" : f.name + ": ";
    if (S.auswahl && S.auswahl.typ === "monat") {
      const i = S.auswahl.key;
      return passt([`${wer}${RAHMEN.monat(i)} (${i < 6 ? "Ist" : "Forecast"}): Produktion ${eh.f(d.prod[i])}, Absatz ${eh.f(d.absatz[i])}, Bestand ${eh.f(d.bestand[i])} ${eh.t}`,
                    `${RAHMEN.monat(i)}: Produktion ${eh.f(d.prod[i])}, Absatz ${eh.f(d.absatz[i])}, Bestand ${eh.f(d.bestand[i])}`], WL);
    }
    const r = as ? (pr - as) / as * 100 : 0;
    return passt([`${wer}Produktion Juli–September ${delta(r, 1, NBSP + "%")} zum Absatz – Bestand ${eb >= ab ? "steigt" : "sinkt"} von ${eh.f(ab)} auf ${eh.f(eb)} ${eh.t}`,
                  `${wer}Produktion ${delta(r, 1, NBSP + "%")} zum Absatz, Bestand ${eh.f(ab)} → ${eh.f(eb)} ${eh.t}`,
                  `Produktion ${delta(r, 1, NBSP + "%")} zum Absatz, Bestand ${eh.f(ab)} → ${eh.f(eb)}`], WL);
  }

  /* ---------- Auslastung der Anlagengruppen im Planquartal ---------- */
  const ausl = g => ({ q3: sum(g.bel, x => x) / sum(g.pk, x => x), h1: g.bel_h1 / g.pk_h1 });
  function auslastungDiagramm(ziel, breite, hoehe) {
    const n = GR.length, kopf = 18, rh = Math.floor((hoehe - kopf) / n), bh = Math.round(rh * 0.5);
    const svg = sv("svg", { width: breite, height: kopf + rh * n, role: "img", "aria-label": "Auslastungsgrad der Anlagengruppen" }, ziel);
    const lw = 172, rw = 46, PW = breite - lw - rw, sx = v => lw + Math.min(v, 1.1) / 1.1 * PW;
    sv("text", { x: sx(1), y: 12, "text-anchor": "middle", class: "muted", id: "au-100" }, svg, "100" + NBSP + "%");
    sv("line", { x1: 1, x2: 1, y1: 2, y2: 15, stroke: "var(--ac)", "stroke-width": 2.5 }, svg);
    sv("text", { x: 8, y: 12, class: "muted" }, svg, "Ist Januar–Juni");
    GR.forEach((g, j) => {
      const a = ausl(g), y = kopf + j * rh, yc = y + rh / 2, blass = S.auswahl && S.auswahl.typ === "gruppe" && S.auswahl.key !== j;
      const gg = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "au-" + j }, svg);
      sv("text", { x: 0, y: yc, dy: "0.35em" }, gg, g.name);
      sv("rect", { x: lw, y: yc - bh / 2, width: sx(a.q3) - lw, height: bh, fill: FARBE.fc }, gg);
      // Ist Januar–Juni als Strich (Vergleich)
      sv("line", { x1: sx(a.h1), x2: sx(a.h1), y1: yc - bh / 2 - 3, y2: yc + bh / 2 + 3, stroke: "var(--ac)", "stroke-width": 2.5 }, gg);
      sv("text", { x: breite, y: yc, dy: "0.35em", "text-anchor": "end" }, gg, zahl(a.q3 * 100, 0));
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, gg);
      hit.addEventListener("click", () => waehlen("gruppe", j));
      RAHMEN.tooltip(hit, () => [`${g.name} (${g.anlagen} Anlagen)`, `Auslastungsgrad Juli–September (Forecast) ${pc(a.q3)}`,
        `Juli ${pc(g.bel[0] / g.pk[0], 0)} · August ${pc(g.bel[1] / g.pk[1], 0)} · September ${pc(g.bel[2] / g.pk[2], 0)}`,
        `Januar–Juni (Ist) ${pc(a.h1)} · freie Plankapazität im Quartal ${zahl(sum(g.pk, x => x) - sum(g.bel, x => x), 0)} h`,
        "Gilt für das Unternehmen (nicht je Werk oder Produktgruppe)", "Klick hebt hervor"]);
    });
    sv("line", { x1: sx(1) + 0.5, x2: sx(1) + 0.5, y1: kopf - 2, y2: kopf + rh * n, stroke: "#1A1A1A", "stroke-width": 1, "stroke-dasharray": "3 3" }, svg);
    sv("line", { x1: lw + 0.5, x2: lw + 0.5, y1: kopf, y2: kopf + rh * n, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }
  function botschaftAu() {
    if (S.auswahl && S.auswahl.typ === "gruppe") {
      const g = GR[S.auswahl.key], a = ausl(g);
      return passt([`${g.name}: ${pc(a.q3)} im Planquartal, ${pc(a.h1)} im 1. Halbjahr`, `${g.name}: ${pc(a.q3)} (1. Halbjahr ${pc(a.h1)})`], WR);
    }
    const s = GR.map(g => ({ g, a: ausl(g) })).sort((x, y) => y.a.q3 - x.a.q3)[0];
    const eng = GR.filter(g => ausl(g).q3 > 1).length;
    return passt([eng ? `${eng} Anlagengruppe${eng > 1 ? "n" : ""} über 100 % – Engpass ${s.g.name} (${pc(s.a.q3, 0)})`
                      : `Kein Engpass: höchstens ${pc(s.a.q3, 0)} (${s.g.name})`, eng ? `Engpass ${s.g.name} (${pc(s.a.q3, 0)})` : `Kein Engpass, höchstens ${pc(s.a.q3, 0)}`], WR);
  }

  /* ---------- Matrix ---------- */
  function spalten(eh) {
    const m = v => eh.f(v);
    return [
      { key: "label", titel: S.pg === "alle" ? "Produktgruppe" : "Artikel" },
      { key: "ab", titel: "AB Lager", breite: 72, fmt: m, id: "sp-ab" },
      { key: "disp", titel: "Aufträge", breite: 70, fmt: m },
      { key: "absatz", titel: "Absatz FC", breite: 78, fmt: m },
      { key: "deckung", titel: "Deckung", breite: 92, typ: "anteil", id: "sp-deckung" },
      { key: "bedarf", titel: "Bedarf", breite: 68, fmt: m, id: "sp-bedarf" },
      { key: "quote", titel: "DB I %", breite: 62, fmt: v => zahl(v * 100, 1), id: "sp-quote" },
      { key: "jul", titel: "Jul", breite: 62, fmt: m, id: "sp-jul" },
      { key: "aug", titel: "Aug", breite: 62, fmt: m },
      { key: "sep", titel: "Sep", breite: 62, fmt: m },
      { key: "prod", titel: "Produktion", breite: 82, fmt: m },
      { key: "eb", titel: "EB Lager", breite: 72, fmt: m } ];
  }
  function matrixZeilen() {
    const z = zeilen().map(x => ({ ...x, werte: werte(x.arts) }));
    if (S.sort && S.pg === "alle") {
      const k = S.sort.key;
      z.sort((a, b) => (k === "label" ? a.label.localeCompare(b.label, "de") : a.werte[k] - b.werte[k]) * (S.sort.ab ? -1 : 1));
    }
    return z;
  }
  function botschaftMx(z, alle, eh) {
    if (S.auswahl && S.auswahl.typ === "zeile") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) { const w = x.werte; return passt([
        `${x.label.trim()}: Bedarf ${eh.f(w.bedarf)}, geplante Produktion ${eh.f(w.prod)} ${eh.t} in ${zahl(w.lose, 0)} Fertigungsaufträgen; ${pc(w.deckung, 0)} des Absatzes disponiert`,
        `${x.label.trim()}: Bedarf ${eh.f(w.bedarf)}, Produktion ${eh.f(w.prod)} ${eh.t}, ${pc(w.deckung, 0)} disponiert`], 992); }
    }
    const d = alle.bedarf ? alle.prod / alle.bedarf : 0;
    return passt([`Geplante Produktion ${eh.f(alle.prod)} ${eh.t} deckt den Bedarf von ${eh.f(alle.bedarf)} zu ${pc(d, 0)}; erst ${pc(alle.deckung, 0)} des Absatz-Forecasts sind als Kundenaufträge disponiert`,
                  `Produktion ${eh.f(alle.prod)} ${eh.t} deckt den Bedarf zu ${pc(d, 0)}; ${pc(alle.deckung, 0)} des Absatzes disponiert`], 992);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${bereichName()} · Forecast Juli–September 2027` });
    const f = fokus(), d = mengen(f), ehD = einheitDiagramm(Math.max(...d.absatz, ...d.prod, ...d.bestand));
    let v = DK.visual(bMe, { titel: "Absatz, Produktion und Fertigwarenbestand 2027", einheit: ehD.t, botschaft: botschaftMe(d, f, ehD) });
    mengenDiagramm(v.flaeche, v.breite, v.hoehe, d, ehD);
    v = DK.visual(bAu, { titel: "Auslastungsgrad Juli–September", einheit: "%", botschaft: botschaftAu() });
    auslastungDiagramm(v.flaeche, v.breite, v.hoehe);
    const z = matrixZeilen(), alle = werte(artikel());
    const eh = einheit(Math.max(...z.map(x => x.werte.absatz)));
    v = DK.visual(bMx, { titel: "Produktionsplanung Juli–September 2027" + (S.pg === "alle" ? "" : " – " + PG[+S.pg]), einheit: eh.t, botschaft: botschaftMx(z, alle, eh) });
    DK.matrix(v.flaeche, { spalten: spalten(eh), zeilenhoehe: 18,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })), { key: "summe", label: "Summe", werte: alle, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : null, onClick: key => waehlen("zeile", key),
      sortierung: S.pg === "alle" ? S.sort : null,
      onSort: S.pg === "alle" ? key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); } : null,
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte; return [`${x.label.trim()} – ${y.info}`,
        `Anfangsbestand 30.06. ${zahl(w.ab, 0)} Stück · Mindestbestand ${zahl(w.mind, 0)} Stück · Ø Absatz Januar–Juni ${zahl(w.avg6, 0)} Stück/Monat`,
        `Absatz-Forecast ${zahl(w.absatz, 0)} Stück, davon disponierte Kundenaufträge ${zahl(w.disp, 0)} (${pc(w.deckung, 0)}), offen ${zahl(w.absatz - w.disp, 0)}`,
        `Bedarf = Absatz + Mindestbestand − Anfangsbestand = ${zahl(w.bedarf, 0)} Stück`,
        `Geplante Produktion ${zahl(w.prod, 0)} Stück in ${zahl(w.lose, 0)} Fertigungsaufträgen → Endbestand 30.09. ${zahl(w.eb, 0)} Stück`,
        `DB-I-Quote Januar–Juni ${pc(w.quote)}`, "Klick filtert das Mengendiagramm"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-mengen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage je Visual",
        text: "Jedes Visual sagt, was der Plan bedeutet: Produktion über oder unter dem Absatz und die Folge für den Bestand, Engpass oder freie Kapazität, Deckung des Bedarfs und Anteil der bereits disponierten Aufträge. Das Original hatte nur den Titel „Absatz, Produkion und Lagerbestand“." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Ist anthrazit, Forecast grau",
        text: "Ist-Monate sind anthrazit, Forecast-Monate grau – in Säulen, Linien, Punkten und den Auslastungsbalken. Das Original markierte die drei Planmonate gelb, zeichnete Oktober bis Dezember aber wieder schwarz wie Ist und nannte die Forecast-Linien „Absatz Ist“ und „Produktion Ist“." },
      { nr: 3, ziel: "me-l2", anker: "links", versatz: [78, -22], regel: "EXPRESS – Passende Darstellung", titel: "Flussgrößen und Bestand getrennt",
        text: "Absatz und Produktion (Mengen je Monat) stehen als Linien oben, der Bestand (Stichtagsgröße) als Säulen darunter – auf derselben Zeitachse, aber mit eigenem Maßstab. Im Original lagen die Linien auf den Bestandssäulen und teilten sich eine Achse." },
      { nr: 4, ziel: "au-100", versatz: [28, -2], regel: "EXPRESS – Passende Darstellung", titel: "Kapazitätsabgleich im Blatt",
        text: "Die Auslastung der sechs Anlagengruppen im Planquartal steht als Balken an der 100-%-Linie, der Strich zeigt das 1. Halbjahr. Im Original führte nur eine Schaltfläche „Anlagenauslastung“ auf eine andere Seite – ob das Programm fertigbar ist, war nicht zu sehen." },
      { nr: 5, ziel: "v-matrix", versatz: [-410, 0], regel: "CHECK – Visuelle Integrität", titel: "Nachrechenbarer Plan",
        text: "Bedarf = Absatz-Forecast + Mindestbestand − Anfangsbestand; Endbestand = Anfangsbestand + Produktion − Absatz. Alle Mengen stammen aus dem Cockpit-Modell und stimmen mit Bestandsmanagement und Absatzplanung überein. Im Original ließen sich Spalten wie „Opt. Programm“ und „progn. EB Lager“ nicht aus den übrigen herleiten." },
      { nr: 6, ziel: "sp-deckung", versatz: [0, 180], regel: "CONDENSE – Informationsdichte", titel: "17 Spalten auf 12",
        text: "Die Auftragsdeckung ist ein Balken ab null; Ø Absatz, offener Planabsatz, Mindestmenge, Standardlosgröße und Zahl der Fertigungsaufträge stehen im Tooltip. Im Original waren die Spaltenköpfe abgeschnitten, die Zeilen unten ebenfalls." },
      { nr: 7, ziel: "v-matrix", versatz: [-340, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Rangfolge nach Deckungsbeitrag",
        text: "Die Produktgruppen sind wie im Original nach der DB-I-Quote absteigend sortiert – bei einem Engpass hat das ertragsstärkste Programm Vorrang; ein Klick auf den Spaltenkopf sortiert neu. Artikel erscheinen über den Datenschnitt Produktgruppe, gegliedert nach Artikelgruppen." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gelb, Gitter und Schaltflächen",
        text: "Gelb gefüllte Zellen, Gitternetz, Filterpfeile in den Spaltenköpfen, Stempel und die drei schattierten Schaltflächen entfallen. Das Planquartal ist durch eine helle Fläche und fette Monatsnamen gekennzeichnet." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Mengen (Artikel, Monat, Art Ist/Forecast, Absatz, Produktion, Bestand) wie in der CSV-Datei, Dimension Artikel (Werk, Produktgruppe, Artikelgruppe, Mindestbestand, Losgröße), Faktentabelle Anlagenzeiten (Anlagengruppe, Monat, Belegungszeit, Plankapazität).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-470, 0], titel: "Datenschnitte Werk und Produktgruppe", visual: "Datenschnitt (Kacheln) und Datenschnitt (Dropdown, Einfachauswahl)",
        felder: "Werk; Produktgruppe", hinweis: "Planungszeitraum als fester Seitenfilter (Monat 7–9 2027); bei rollierender Planung relativer Datumsfilter „nächste 3 Monate“." },
      { id: "B", ziel: "v-mengen", versatz: [0, 0], titel: "Absatz, Produktion, Bestand", visual: "Liniendiagramm über Säulendiagramm (zwei Visuals mit gleicher X-Achse)",
        felder: "Oben: X Monat, Werte Absatz und Produktion; unten: X Monat, Wert Bestand Monatsende",
        format: "Absatz durchgezogen 2,5 px, Produktion gestrichelt 2 px; Farbe nach Art: Ist #3A3F44, Forecast #8F8F8F (bedingte Formatierung bzw. zwei Reihen); Planquartal über Analysebereich „Schattierung“", hinweis: "Achsen und Gitternetz aus, Datenbeschriftung der Säulen an." },
      { id: "C", ziel: "v-auslastung", versatz: [0, 20], titel: "Auslastungsgrad der Anlagengruppen", visual: "Gruppiertes Balkendiagramm",
        felder: "Y: Anlagengruppe; X: Auslastungsgrad Juli–September = DIVIDE(Belegungszeit, Plankapazität); Fehlerbalken bzw. zweite Reihe als Strich: Januar–Juni",
        format: "Balken #8F8F8F; konstante Linie 100 % gestrichelt", hinweis: "Vom Datenschnitt Produktgruppe ausnehmen (Interaktionen bearbeiten)." },
      { id: "D", ziel: "v-matrix", versatz: [0, 0], titel: "Planungsmatrix", visual: "Matrix",
        felder: "Zeilen: Produktgruppe, Artikelgruppe, Artikel; Werte: Anfangsbestand, disponierte Aufträge, Absatz Forecast, Deckung, Bedarf, DB-I-Quote, Produktion Juli/August/September, Summe, Endbestand",
        format: "Deckung: Datenbalken #3A3F44, Minimum 0, Maximum 1; Sortierung nach DB-I-Quote absteigend", hinweis: "Bedarf = SUMX(Artikel, MAX(0, Absatz FC + Mindestbestand − Anfangsbestand))." },
    ],
    theme: DK.thema(),
    csv: { name: "produktionsprogramm_forecast_daten.csv", text: () => {
      const z = ["Werk;Produktgruppe;Artikelgruppe;Artikel;Bezeichnung;Jahr;Monat;Art;Absatz_Stk;Produktion_Stk;Bestand_Monatsende_Stk;Disponierte_Auftraege_Q3_Stk;Mindestbestand_Stk;Losgroesse_Stk;DB_I_Quote_H1"];
      ART.forEach(a => { for (let i = 0; i < 12; i++) z.push([WERKE[a.werk], PG[a.pg], AG[a.ag].name, a.id, a.name, 2027, i + 1, i < 6 ? "Ist" : "Forecast",
        a.absatz[i], a.prod[i], a.bestand[i], a.disp, a.mind, a.los, String(Math.round(a.db1 / a.gl * 10000) / 10000).replace(".", ",")].join(";")); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const f = fokus(), d = mengen(f), z = matrixZeilen(), n = v => zahl(v, 0);
      return [
        { titel: `Absatz, Produktion, Bestand 2027 (Stück) – ${f.name}`, kopf: ["Monat", "Absatz", "Produktion", "Bestand"],
          zeilen: MON.map((m, i) => [m + (i < 6 ? "" : " (FC)"), n(d.absatz[i]), n(d.prod[i]), n(d.bestand[i])]) },
        { titel: "Auslastungsgrad der Anlagengruppen (%)", kopf: ["Anlagengruppe", "Jan–Jun", "Jul", "Aug", "Sep", "Jul–Sep"],
          zeilen: GR.map(g => [g.name, zahl(ausl(g).h1 * 100, 1), ...g.bel.map((b, i) => zahl(b / g.pk[i] * 100, 1)), zahl(ausl(g).q3 * 100, 1)]) },
        { titel: "Produktionsplanung Juli–September 2027 (Stück)", kopf: ["Zeile", "AB Lager", "Aufträge", "Absatz FC", "Deckung %", "Bedarf", "DB I %", "Jul", "Aug", "Sep", "Produktion", "EB Lager"],
          zeilen: z.map(x => { const w = x.werte; return [x.label.trim(), n(w.ab), n(w.disp), n(w.absatz), zahl(w.deckung * 100, 0), n(w.bedarf), zahl(w.quote * 100, 1), n(w.jul), n(w.aug), n(w.sep), n(w.prod), n(w.eb)]; }) },
      ];
    },
  });
  zeichnen();
})();
