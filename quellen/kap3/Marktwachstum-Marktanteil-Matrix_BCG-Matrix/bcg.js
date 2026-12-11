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
/* PORTFOLIO-ANFANG */
/* Portfoliodiagramm – gemeinsamer Baustein der Abb. 3.104 (BCG-Matrix) und 3.105 (McKinsey-Matrix); in beiden
   Seiten identisch (Paket strategie_b), nicht Teil des Rahmens. Entspricht dem Punktdiagramm von Power BI (Größe).
   PORTFOLIO.zeichnen(ziel, {breite, hoehe, x: {min, max, ticks, titel, fmt, linien, log}, y: {…}, felder: [{x, y, text,
     anker}], punkte: [{key, x, y, g, label, stil: "ist" | "plan", von: {x, y}}], gMax, rMax, auswahl(key), onClick,
     tooltip(p), id}) – Kreisfläche ∝ g; „plan“ weiß mit Kontur; „von“ zeichnet den Weg von der Ausgangsposition. */
const PORTFOLIO = (() => {
  "use strict";
  const { sv, tw, FARBE } = DK;
  function zeichnen(ziel, o) {
    const W = o.breite, H = o.hoehe, fx = o.x.fmt || String, fy = o.y.fmt || String;
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": o.aria || "Portfolio", ...(o.id ? { id: o.id } : {}) }, ziel);
    const links = Math.ceil(Math.max(...o.y.ticks.map(t => tw(fy(t))))) + 8;
    const rechts = Math.ceil(tw(fx(o.x.ticks[o.x.ticks.length - 1])) / 2) + 2;
    const oben = 20, unten = 36, PW = W - links - rechts, PH = H - oben - unten;
    const tx = v => (o.x.log ? Math.log(v) : v);          // x.log: logarithmische X-Achse (BCG-Matrix)
    const sx = v => links + (tx(v) - tx(o.x.min)) / (tx(o.x.max) - tx(o.x.min)) * PW;
    const sy = v => oben + PH - (v - o.y.min) / (o.y.max - o.y.min) * PH;
    sv("text", { x: 0, y: 12, class: "muted" }, svg, o.y.titel);
    sv("text", { x: links + PW, y: H - 2, "text-anchor": "end", class: "muted" }, svg, o.x.titel);
    o.y.ticks.forEach(t => sv("text", { x: links - 6, y: sy(t), dy: "0.35em", "text-anchor": "end", class: "muted" }, svg, fy(t)));
    o.x.ticks.forEach(t => sv("text", { x: sx(t), y: oben + PH + 16, "text-anchor": "middle", class: "muted" }, svg, fx(t)));
    const st = { stroke: "#9A9A9A", "stroke-width": 1, "stroke-dasharray": "3 3" };
    (o.x.linien || []).forEach(v => sv("line", { x1: sx(v), x2: sx(v), y1: oben, y2: oben + PH, ...st }, svg));
    (o.y.linien || []).forEach(v => sv("line", { x1: links, x2: links + PW, y1: sy(v), y2: sy(v), ...st }, svg));
    const belegt = [];
    (o.felder || []).forEach(f => {
      const w = tw(f.text), x = f.anker === "end" ? sx(f.x) - w : f.anker === "middle" ? sx(f.x) - w / 2 : sx(f.x);
      sv("text", { x, y: sy(f.y), dy: "0.35em", class: "muted", style: "font-style:italic" }, svg, f.text);
      belegt.push({ x, y: sy(f.y) - 8, w, h: 16 });
    });
    sv("line", { x1: links, x2: links, y1: oben, y2: oben + PH, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    sv("line", { x1: links, x2: links + PW, y1: oben + PH, y2: oben + PH, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    const gMax = o.gMax || Math.max(...o.punkte.map(p => p.g), 1e-9), rMax = o.rMax || 22;
    const kreise = o.punkte.slice().sort((a, b) => b.g - a.g)
      .map(p => ({ p, cx: sx(p.x), cy: sy(p.y), r: Math.max(4, Math.sqrt(p.g / gMax) * rMax) }));
    const gruppen = new Map();
    kreise.forEach(({ p, cx, cy, r }) => {
      const blass = o.auswahl && !o.auswahl(p.key);
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (blass ? " dk-blass" : ""), id: (o.id || "pf") + "-" + p.key }, svg);
      if (p.stil === "plan") sv("circle", { cx, cy, r, fill: "#FFFFFF", "fill-opacity": 0.6, stroke: "var(--ac)", "stroke-width": 1.5 }, g);
      else sv("circle", { cx, cy, r, fill: FARBE.ist, "fill-opacity": 0.85, stroke: "#FFFFFF", "stroke-width": 1 }, g);
      if (p.von) {
        sv("line", { x1: sx(p.von.x), y1: sy(p.von.y), x2: cx, y2: cy, stroke: "#3A3F44", "stroke-width": 1.2 }, g);
        sv("circle", { cx: sx(p.von.x), cy: sy(p.von.y), r: 3.5, fill: FARBE.ist }, g);
      }
      const hit = sv("circle", { cx, cy, r: Math.max(r, 8), fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(p.key));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(p));
      gruppen.set(p, g);
    });
    // Beschriftung: rechts, links, oben, unten, schräg – erste Lage ohne Überdeckung
    const schneidetKreis = (b, k) => {
      const nx = Math.max(b.x, Math.min(k.cx, b.x + b.w)), ny = Math.max(b.y, Math.min(k.cy, b.y + b.h));
      return (nx - k.cx) ** 2 + (ny - k.cy) ** 2 < (k.r + 1) ** 2;
    };
    const schneidet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    kreise.forEach(k => {
      const w = tw(k.p.label), h = 16, { cx, cy, r } = k;
      const d = r * 0.72;
      const lagen = [[cx + r + 4, cy - h / 2], [cx - r - 4 - w, cy - h / 2], [cx - w / 2, cy - r - 2 - h], [cx - w / 2, cy + r + 2],
                     [cx + d + 2, cy - d - h], [cx + d + 2, cy + d], [cx - d - 2 - w, cy - d - h], [cx - d - 2 - w, cy + d],
                     [cx - 8, cy - r - 2 - h], [cx - w + 8, cy - r - 2 - h], [cx - 8, cy + r + 2], [cx - w + 8, cy + r + 2]];
      const frei = b => b.x >= links + 2 && b.x + b.w <= links + PW && b.y >= oben && b.y + b.h <= oben + PH &&
        !kreise.some(a => a !== k && schneidetKreis(b, a)) && !belegt.some(c => schneidet(b, c));
      if (k.p.oben) lagen.unshift(lagen[2]);                 // p.oben: Beschriftung bevorzugt über dem Kreis
      let b = lagen.map(([x, y]) => ({ x, y, w, h })).find(frei);
      if (!b) { b = { x: lagen[0][0], y: lagen[0][1], w, h }; console.error("Portfolio: Beschriftung ohne freien Platz: " + k.p.label); }
      belegt.push(b);
      sv("text", { x: b.x, y: b.y + h / 2, dy: "0.35em", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, gruppen.get(k.p), k.p.label);
    });
    return { svg, sx, sy };
  }
  return { zeichnen };
})();
/* PORTFOLIO-ENDE */
/* Abb. 3.104 „Marktwachstum-Marktanteil-Matrix (BCG-Matrix)“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Oben die sechs Business Units (= strategische Geschäftseinheiten) im Portfolio aus relativem Marktanteil und
   Marktwachstum, links Ist 2027, rechts Ziel 2030 mit dem Weg von 2027; Kreisfläche = Umsatz. Unten die Werte als
   sortierbare Tabelle. Daten: bcg.json aus daten_bcg.py (Bereichsmodul strategie_a/strategie_b, Marktdaten des
   Basismodells). Datenschnitt Geschäftsbereich wirkt auf alle Visuals; Klick auf Kreis oder Zeile hebt die Business
   Unit hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, tw } = DK;
  const BU = DATA.bu, GB = DATA.gb, MW = DATA.mw_mittel;
  const S = { gb: "alle", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = key => { S.auswahl = S.auswahl === key ? null : key; zeichnen(); };
  const mio = v => zahl(v / 1000, 1), pc = v => zahl(v * 100, 1) + NBSP + "%", pcd = v => delta(v * 100, 1, NBSP + "%"), r2 = v => zahl(v, 2);
  const einheiten = () => BU.filter(b => S.gb === "alle" || b.gb === S.gb);
  const FELD = { qm: "Question Mark", st: "Star", cc: "Cash Cow", pd: "Poor Dog" };
  const FELD_PL = { qm: "Question Marks", st: "Stars", cc: "Cash Cows", pd: "Poor Dogs" };
  const feld = (rma, mw, grenze) => (rma >= 1 ? (mw >= grenze ? "st" : "cc") : (mw >= grenze ? "qm" : "pd"));
  const feld27 = b => feld(b.rma27, b.mw27, MW["2027"]), feld30 = b => feld(b.rma30, b.mw30, MW["2030"]);
  const istBlass = key => S.auswahl != null && S.auswahl !== key;

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan"], untertitel: "Alle Geschäftsbereiche · Ist 2027 und Ziel 2030" });
  DK.schnitt(L.filter, "Geschäftsbereich", "dropdown", { optionen: [["alle", "Alle"], ...GB.map(g => [g, g])], wert: S.gb, breite: 220,
    onChange: w => { S.gb = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Lesart");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info,
     `Kreisfläche = Umsatz · Trennlinien: relativer Marktanteil 1,0 und Ø Marktwachstum (${pc(MW["2027"])} bzw. ${pc(MW["2030"])})`);
  const bI = DK.box("v-ist", 16, 130, 486, 288);
  const bZ = DK.box("v-ziel", 522, 130, 486, 288);
  el("div", { class: "rh-vlinie", style: "left:512px;top:130px;height:288px" }, document.getElementById("seite"));
  DK.haarlinie(426);
  const bT = DK.box("v-tabelle", 16, 434, 992, 208);

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  function botschaftIst(bs) {
    if (S.auswahl != null) { const b = BU[+S.auswahl];
      return passt([`${b.kurz}: ${FELD[feld27(b)]} – relativer Marktanteil ${r2(b.rma27)}, Marktwachstum ${pcd(b.mw27)}, Umsatz ${mio(b.u27)} Mio. €`,
                    `${b.kurz}: ${FELD[feld27(b)]}, rel. Marktanteil ${r2(b.rma27)}, Wachstum ${pcd(b.mw27)}`], 486); }
    const u = bs.reduce((s, b) => s + b.u27, 0), n = {}, um = {};
    bs.forEach(b => { const f = feld27(b); n[f] = (n[f] || 0) + 1; um[f] = (um[f] || 0) + b.u27; });
    const teile = ["qm", "st", "cc", "pd"].filter(f => n[f]).map(f => `${n[f]} ${n[f] === 1 ? FELD[f] : FELD_PL[f]}`);
    const gross = Object.keys(um).sort((a, b) => um[b] - um[a])[0];
    return passt([`${teile.join(", ")} – ${zahl(um[gross] / u * 100, 0)}${NBSP}% des Umsatzes in ${FELD_PL[gross]}`, teile.join(", ")], 486);
  }
  function botschaftZiel(bs) {
    if (S.auswahl != null) { const b = BU[+S.auswahl];
      return passt([`${b.kurz} 2030: ${FELD[feld30(b)]}, relativer Marktanteil ${r2(b.rma27)} → ${r2(b.rma30)}, Umsatz ${mio(b.u30)} Mio. €`,
                    `${b.kurz}: rel. Marktanteil ${r2(b.rma27)} → ${r2(b.rma30)}`], 486); }
    const wechsel = bs.filter(b => feld27(b) !== feld30(b));
    const z = bs.slice().sort((a, b) => (b.u30 - b.u27) - (a.u30 - a.u27))[0];
    const kopf = wechsel.length ? `${wechsel.map(b => b.kurz).join(", ")} ${wechsel.length === 1 ? "wechselt" : "wechseln"} das Feld` : "Keine Einheit wechselt bis 2030 das Feld";
    return passt([`${kopf}; größter Zuwachs: ${z.kurz} (${delta((z.u30 - z.u27) / 1000, 1)} Mio. €)`, kopf], 486);
  }
  function botschaftTab(bs) {
    const u27 = bs.reduce((s, b) => s + b.u27, 0), u30 = bs.reduce((s, b) => s + b.u30, 0), g = (u30 / u27) ** (1 / 3) - 1;
    if (S.auswahl != null) { const b = BU[+S.auswahl];
      return `${b.name}: Marktanteil ${pc(b.ma27)} → ${pc(b.ma30)} bei ${pcd(b.mw30)} Marktwachstum p. a.; stärkster Wettbewerber ${pc(b.wb)}`; }
    return passt([`Umsatz ${mio(u27)} → ${mio(u30)} Mio. € bis 2030 (${pcd(g)} p. a.); der relative Marktanteil steigt in allen Einheiten leicht`,
                  `Umsatz ${mio(u27)} → ${mio(u30)} Mio. € (${pcd(g)} p. a.)`], 992);
  }

  /* ---------- Portfolio ---------- */
  function portfolio(ziel, breite, hoehe, bs, jahr) {
    const g = jahr === 2027 ? MW["2027"] : MW["2030"];
    return PORTFOLIO.zeichnen(ziel, { breite, hoehe, id: "pf" + jahr, aria: "BCG-Matrix " + jahr,
      x: { min: 0.25, max: 4, ticks: [0.25, 0.5, 1, 2, 4], titel: "relativer Marktanteil (logarithmisch)", fmt: v => zahl(v, v < 1 ? 2 : 0), linien: [1], log: true },
      y: { min: -0.03, max: 0.12, ticks: [-0.02, 0, 0.02, 0.04, 0.06, 0.08, 0.10], titel: "Marktwachstum p. a.", fmt: v => zahl(v * 100, 0) + NBSP + "%", linien: [g] },
      felder: [{ x: 0.26, y: 0.113, text: "Question Marks" }, { x: 3.9, y: 0.113, text: "Stars", anker: "end" },
               { x: 0.26, y: -0.024, text: "Poor Dogs" }, { x: 3.9, y: -0.024, text: "Cash Cows", anker: "end" }],
      punkte: bs.map(b => (jahr === 2027 ? { key: b.key, x: b.rma27, y: b.mw27, g: b.u27, label: b.kurz, stil: "ist", oben: b.rma27 > 2 }
                                         : { key: b.key, x: b.rma30, y: b.mw30, g: b.u30, label: b.kurz, stil: "plan", von: { x: b.rma27, y: b.mw27 }, oben: b.rma30 > 2 })),
      gMax: Math.max(...BU.map(b => b.u30)), rMax: 21, auswahl: key => !istBlass(key), onClick: waehlen,
      tooltip: p => { const b = BU[+p.key];
        return jahr === 2027
          ? [`${b.name} (${b.id}) – Ist 2027`, `${FELD[feld27(b)]} · ${b.gb}`, `Relativer Marktanteil ${r2(b.rma27)} (eigen ${pc(b.ma27)}, stärkster Wettbewerber ${pc(b.wb)})`,
             `Marktwachstum ${pcd(b.mw27)} · Umsatz ${mio(b.u27)} Mio. € (Hochrechnung)`, "Klick hebt die Business Unit hervor"]
          : [`${b.name} (${b.id}) – Ziel 2030`, `${FELD[feld30(b)]} (2027: ${FELD[feld27(b)]})`, `Relativer Marktanteil ${r2(b.rma27)} → ${r2(b.rma30)}`,
             `Marktwachstum ${pcd(b.mw30)} p. a. erwartet · Umsatz ${mio(b.u27)} → ${mio(b.u30)} Mio. €`, "Punkt = Position 2027 · Klick hebt hervor"]; } });
  }

  /* ---------- Tabelle ---------- */
  function zeilen(bs) {
    const z = bs.map(b => ({ key: b.key, label: b.name, werte: { u27: b.u27, u30: b.u30, mw27: b.mw27, mw30: b.mw30, ma27: b.ma27, ma30: b.ma30, wb: b.wb, rma27: b.rma27, rma30: b.rma30, feld: FELD[feld27(b)] } }));
    if (S.sort) z.sort((a, b) => { const k = S.sort.key, va = k === "label" ? a.label : a.werte[k], vb = k === "label" ? b.label : b.werte[k];
      return (typeof va === "string" ? va.localeCompare(vb, "de") : va - vb) * (S.sort.ab ? -1 : 1); });
    const u27 = bs.reduce((s, b) => s + b.u27, 0), u30 = bs.reduce((s, b) => s + b.u30, 0);
    z.push({ key: "summe", label: S.gb === "alle" ? "Unternehmen" : GB.includes(S.gb) ? S.gb : "Summe", summe: true,
             werte: { u27, u30, mw27: bs.reduce((s, b) => s + b.mw27 * b.u27, 0) / u27, mw30: bs.reduce((s, b) => s + b.mw30 * b.u27, 0) / u27,
                      ma27: null, ma30: null, wb: null, rma27: null, rma30: null, feld: "" } });
    return z;
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const bs = einheiten();
    L.kopfNeu({ untertitel: `${S.gb === "alle" ? "Alle Geschäftsbereiche" : S.gb} · Ist 2027 und Ziel 2030` });
    let v = DK.visual(bI, { titel: "BCG-Matrix 2027", einheit: "Ist (Hochrechnung)", botschaft: botschaftIst(bs) });
    portfolio(v.flaeche, v.breite, v.hoehe, bs, 2027);
    v = DK.visual(bZ, { titel: "BCG-Matrix 2030", einheit: "Ziel, Punkt = Position 2027", botschaft: botschaftZiel(bs) });
    portfolio(v.flaeche, v.breite, v.hoehe, bs, 2030);
    v = DK.visual(bT, { titel: "Strategische Geschäftseinheiten", einheit: "Umsatz in Mio. €, Wachstum und Anteile in %", botschaft: botschaftTab(bs) });
    DK.matrix(v.flaeche, { zeilen: zeilen(bs), zeilenhoehe: 19, auswahl: S.auswahl, onClick: waehlen,
      sortierung: S.sort, onSort: k => { S.sort = S.sort && S.sort.key === k ? (S.sort.ab ? null : { key: k, ab: true }) : { key: k, ab: false }; zeichnen(); },
      spalten: [{ key: "label", titel: "Business Unit" },
                { key: "u27", titel: "Umsatz 2027", breite: 88, fmt: mio, id: "sp-umsatz" }, { key: "u30", titel: "Ziel 2030", breite: 72, fmt: mio },
                { key: "mw27", titel: "Wachstum 2027", breite: 108, fmt: pcd }, { key: "mw30", titel: "2030", breite: 60, fmt: pcd },
                { key: "ma27", titel: "Anteil 2027", breite: 84, fmt: pc, id: "sp-anteil" }, { key: "ma30", titel: "Ziel 2030", breite: 72, fmt: pc },
                { key: "rma27", titel: "Relativ 2027", breite: 90, fmt: r2 }, { key: "rma30", titel: "Ziel 2030", breite: 72, fmt: r2 },
                { key: "feld", titel: "Feld 2027", breite: 108, typ: "text", id: "sp-feld" }],
      tooltip: z => { const b = BU[+z.key];
        return [b.name, `Umsatz ${mio(b.u27)} Mio. € (2027) → ${mio(b.u30)} Mio. € (Ziel 2030)`, `Marktvolumen ${zahl(b.vol27 / 1000, 0)} → ${zahl(b.vol30 / 1000, 0)} Mio. €`,
                `Marktanteil ${pc(b.ma27)} → ${pc(b.ma30)}; stärkster Wettbewerber ${pc(b.wb)}`, `Relativer Marktanteil = eigener Anteil / Anteil des stärksten Wettbewerbers`,
                "Klick hebt die Business Unit hervor"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-ist", versatz: [-4, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Über jedem Portfolio steht, wie sich die Einheiten auf die vier Felder verteilen und was sich bis 2030 ändert; über der Tabelle die Umsatzentwicklung. Das Original zeigte nur „Ist Mio. €“ und „Plan Mio. €“ als Diagrammtitel." },
      { nr: 2, ziel: "v-ziel", versatz: [-4, 0], regel: "UNIFY – Semantische Notation", titel: "Ist gefüllt, Ziel als Kontur",
        text: "Ist-Positionen sind anthrazit gefüllt, Zielpositionen weiß mit Kontur wie Planwerte; der Punkt mit Linie zeigt, woher eine Einheit kommt. Im Original trug jede Geschäftseinheit eine eigene Farbe, die Legende „SGE 1…6“ war vom Diagramm getrennt und enthielt den Eintrag „Series3“." },
      { nr: 3, ziel: "pf2027-2", anker: "links", versatz: [-6, 6], regel: "EXPRESS – Passende Darstellung", titel: "Beschriftung am Kreis",
        text: "Jeder Kreis trägt den Namen seiner Business Unit, die Kreisfläche (nicht der Durchmesser) ist proportional zum Umsatz und in beiden Portfolios gleich skaliert. Im Original musste die Zuordnung über Farben gesucht werden." },
      { nr: 4, ziel: "sp-feld", versatz: [-10, -4], regel: "CHECK – Visuelle Integrität", titel: "Trennlinien aus den Daten",
        text: "Die Felder trennt der relative Marktanteil 1,0 und das umsatzgewichtete Ø Marktwachstum aller Märkte; die Einordnung steht als Text in der Tabelle. Werte aus dem Datenmodell des Cockpits: Umsatz 2027 = Hochrechnung 252,5 Mio. € wie im Start-Cockpit. Im Original stimmte der relative Marktanteil nicht mit den Anteilen überein (z. B. SGE 1: 26,7 % / 20,8 % = 1,28, aber im Plan 35,0 % / 25,0 % = 1,40 bei 0,0 % Umsatz für SGE 2)." },
      { nr: 5, ziel: "sp-umsatz", anker: "links", versatz: [0, 0], regel: "CONDENSE – Informationsdichte", titel: "Eine Tabelle für Ist und Ziel",
        text: "Ist 2027 und Ziel 2030 stehen in einer sortierbaren Tabelle nebeneinander statt in zwei getrennten Tabellen; die Summenzeile zeigt Umsatz und Ø Marktwachstum, der Anteil des stärksten Wettbewerbers steht im Tooltip." },
      { nr: 6, ziel: "filter", versatz: [-20, 10], regel: "STRUCTURE – Inhalte ordnen", titel: "Gleiche Achsen, gleiche Reihenfolge",
        text: "Beide Portfolios haben dieselben Achsen (relativer Marktanteil logarithmisch 0,25–4, Marktwachstum −3 bis 12 %), die Tabelle folgt der Reihenfolge der Business Units im Datenmodell. Der Datenschnitt Geschäftsbereich wirkt auf alle drei Visuals." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gitter, Firmenname und Schaltfläche",
        text: "Stempel, Firmenname „BI-C GmbH“, Gitternetz, schräge Achsenbeschriftung und die Schaltfläche zum Produktlebenszyklus entfallen; zur nächsten Analyse führt die Navigation." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabelle Business Unit (Name, Geschäftsbereich) und Faktentabelle Markt (Business Unit, Stand Ist 2027 / Ziel 2030, Umsatz, Marktvolumen, Marktwachstum, Marktanteil, Anteil stärkster Wettbewerber) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Start-Cockpit, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitt Geschäftsbereich", visual: "Datenschnitt (Dropdown, Einfachauswahl)", felder: "Geschäftsbereich aus der Tabelle Business Unit" },
      { id: "C", ziel: "v-ist", versatz: [-4, 0], titel: "BCG-Matrix 2027", visual: "Punktdiagramm",
        felder: "Werte: Business Unit; X: relativer Marktanteil; Y: Marktwachstum; Größe: Umsatz; Filter Stand = Ist 2027",
        format: "Markierung #3A3F44, Kategoriebeschriftungen an; X logarithmisch 0,25–4, Y fest −3 bis 12 %; Konstantenlinien X = 1 und Y = Measure Ø Marktwachstum (gestrichelt)", hinweis: "Feldnamen als Textfelder in den Ecken; Legende aus." },
      { id: "D", ziel: "v-ziel", versatz: [-4, 0], titel: "BCG-Matrix 2030", visual: "Punktdiagramm",
        felder: "Wie C mit Stand = Ziel 2030; zweite Reihe Ist 2027 als kleine Markierung", format: "Markierung weiß mit Rahmen #3A3F44 (bedingte Formatierung)", hinweis: "Die Verbindungslinie gibt es im Standardvisual nicht – die Ist-Markierung genügt; „Größe“ in beiden Diagrammen auf dasselbe Maximum fixieren." },
      { id: "E", ziel: "v-tabelle", versatz: [-4, 0], titel: "Strategische Geschäftseinheiten", visual: "Tabelle",
        felder: "Business Unit, Umsatz, Marktwachstum, Marktanteil, relativer Marktanteil je Stand; Feld als Measure (SWITCH); Anteil des stärksten Wettbewerbers im Tooltip", format: "Prozent mit einer Nachkommastelle, relativer Marktanteil mit zwei; Summenzeile fett" },
    ],
    theme: DK.thema(),
    csv: { name: "bcg_matrix_daten.csv", text: () => {
      const z = ["Business_Unit;Geschaeftsbereich;Stand;Umsatz_TEUR;Marktvolumen_TEUR;Marktwachstum;Marktanteil;Marktanteil_staerkster_Wettbewerber;Relativer_Marktanteil;Feld"];
      BU.forEach(b => {
        z.push([b.name, b.gb, "Ist 2027", zahl(b.u27, 1), zahl(b.vol27, 1), zahl(b.mw27, 4), zahl(b.ma27, 4), zahl(b.wb, 4), zahl(b.rma27, 3), FELD[feld27(b)]].join(";"));
        z.push([b.name, b.gb, "Ziel 2030", zahl(b.u30, 1), zahl(b.vol30, 1), zahl(b.mw30, 4), zahl(b.ma30, 4), zahl(b.wb, 4), zahl(b.rma30, 3), FELD[feld30(b)]].join(";"));
      });
      return z.join("\r\n").replace(/\./g, ""); } },
    tabellen: () => [{ titel: "Strategische Geschäftseinheiten (Umsatz in Mio. €)", kopf: ["Business Unit", "Umsatz 2027", "Ziel 2030", "Wachstum 2027", "2030", "Anteil 2027", "Ziel 2030", "Stärkster Wettb.", "Relativ 2027", "Ziel 2030", "Feld 2027", "Feld 2030"],
      zeilen: einheiten().map(b => [b.name, mio(b.u27), mio(b.u30), pcd(b.mw27), pcd(b.mw30), pc(b.ma27), pc(b.ma30), pc(b.wb), r2(b.rma27), r2(b.rma30), FELD[feld27(b)], FELD[feld30(b)]]) }],
  });
  zeichnen();
})();
