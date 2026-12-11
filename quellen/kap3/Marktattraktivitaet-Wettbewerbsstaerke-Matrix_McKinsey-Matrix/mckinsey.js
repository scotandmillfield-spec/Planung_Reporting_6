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
    const fuehrungen = [];                                   // Hinweislinien als Stützpunkte
    const aufLinie = b => fuehrungen.some(([x1, y1, x2, y2]) => { for (let t = 0; t <= 1; t += 0.1) {
      const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; } return false; });
    const linieFrei = (x1, y1, x2, y2) => !belegt.some(b => { for (let t = 0.15; t <= 0.9; t += 0.15) {
      const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; } return false; });
    kreise.forEach(k => {
      const w = tw(k.p.label), h = 16, { cx, cy, r } = k;
      const d = r * 0.72;
      const lagen = [[cx + r + 4, cy - h / 2], [cx - r - 4 - w, cy - h / 2], [cx - w / 2, cy - r - 2 - h], [cx - w / 2, cy + r + 2],
                     [cx + d + 2, cy - d - h], [cx + d + 2, cy + d], [cx - d - 2 - w, cy - d - h], [cx - d - 2 - w, cy + d],
                     [cx - 8, cy - r - 2 - h], [cx - w + 8, cy - r - 2 - h], [cx - 8, cy + r + 2], [cx - w + 8, cy + r + 2]];
      const frei = b => b.x >= links + 2 && b.x + b.w <= links + PW && b.y >= oben && b.y + b.h <= oben + PH &&
        !kreise.some(a => a !== k && schneidetKreis(b, a)) && !belegt.some(c => schneidet(b, c)) && !aufLinie(b);
      if (k.p.oben) lagen.unshift(lagen[2]);                 // p.oben: Beschriftung bevorzugt über dem Kreis
      let b = lagen.map(([x, y]) => ({ x, y, w, h })).find(frei), fuehrung = false;
      if (!b) {                                              // weiter außen mit Hinweislinie
        for (const abst of [18, 32, 48, 64, 80]) {
          for (const wi of [0, 180, 315, 45, 225, 135, 270, 90, 330, 30, 210, 150]) {
            const ra = wi * Math.PI / 180, px = cx + Math.cos(ra) * (r + abst), py = cy - Math.sin(ra) * (r + abst);
            const c = { x: Math.cos(ra) >= 0.3 ? px : Math.cos(ra) <= -0.3 ? px - w : px - w / 2, y: py - h / 2, w, h };
            if (frei(c) && linieFrei(cx, cy, c.x + c.w / 2, c.y + c.h / 2)) { b = c; fuehrung = true; break; }
          }
          if (b) break;
        }
      }
      if (!b) { b = { x: lagen[0][0], y: lagen[0][1], w, h }; console.error("Portfolio: Beschriftung ohne freien Platz: " + k.p.label); }
      belegt.push(b);
      if (fuehrung) {
        const zx = Math.max(b.x, Math.min(cx, b.x + b.w)), zy = Math.max(b.y + 2, Math.min(cy, b.y + b.h - 2));
        const d0 = Math.hypot(zx - cx, zy - cy) || 1;
        sv("line", { x1: cx + (zx - cx) / d0 * r, y1: cy + (zy - cy) / d0 * r, x2: zx, y2: zy, stroke: "#8C8C8C", "stroke-width": 1 }, gruppen.get(k.p));
        fuehrungen.push([cx, cy, zx, zy]);
      }
      sv("text", { x: b.x, y: b.y + h / 2, dy: "0.35em", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, gruppen.get(k.p), k.p.label);
    });
    return { svg, sx, sy };
  }
  return { zeichnen };
})();
/* PORTFOLIO-ENDE */
/* Abb. 3.105 „Marktattraktivität-Wettbewerbsstärke-Matrix (McKinsey-Matrix)“ (6. Auflage, Kap. 3.9) – 1024 × 646 px.
   Oben die sechs Business Units im Neun-Felder-Portfolio aus Wettbewerbsstärke (Unternehmensanalyse, Abb. 3.102) und
   Marktattraktivität (Marktanalyse, Abb. 3.100): links Ist 2027, rechts 2030 (Ziel der Wettbewerbsstärke, Szenario
   der Marktattraktivität) mit dem Weg von 2027; Kreisfläche = Umsatz. Unten Umsatz und Rendite (DB III / Umsatz) Januar–Juni
   gegenüber Plan und die Portfoliowerte als Tabelle. Daten: mckinsey.json aus daten_mckinsey.py (Bereichsmodul
   strategie_a/strategie_b). Datenschnitte Geschäftsbereich und Szenario wirken auf alle Visuals; Klick auf Kreis oder
   Zeile hebt die Business Unit hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, tw } = DK;
  const BU = DATA.bu, GB = DATA.gb;
  const SZ = [["pess", "pessimistisch"], ["real", "realistisch"], ["opt", "optimistisch"]];
  const S = { gb: "alle", sz: "real", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = key => { S.auswahl = S.auswahl === key ? null : key; zeichnen(); };
  const mio = v => zahl(v / 1000, 1), pc = v => zahl(v * 100, 1) + NBSP + "%", z2 = v => zahl(v, 2), z1 = v => zahl(v, 1);
  const einheiten = () => BU.filter(b => S.gb === "alle" || b.gb === S.gb);
  const drittel = v => (v < 10 / 3 ? 0 : v < 20 / 3 ? 1 : 2);
  const STRAT = ["Abschöpfen", "Abschöpfen", "Selektiv", "Investieren", "Investieren"];
  const strategie = (ma, ws) => STRAT[drittel(ma) + drittel(ws)];
  const szName = () => SZ.find(s => s[0] === S.sz)[1];
  const istBlass = key => S.auswahl != null && S.auswahl !== key;

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "gut", "schlecht"], untertitel: "Alle Geschäftsbereiche · Ist 2027 und 2030" });
  DK.schnitt(L.filter, "Geschäftsbereich", "dropdown", { optionen: [["alle", "Alle"], ...GB.map(g => [g, g])], wert: S.gb, breite: 220,
    onChange: w => { S.gb = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Szenario Marktattraktivität 2030", "knoepfe", { optionen: SZ, wert: S.sz, onChange: w => { S.sz = w; zeichnen(); } });
  const bI = DK.box("v-ist", 16, 130, 486, 288);
  const bZ = DK.box("v-ziel", 522, 130, 486, 288);
  el("div", { class: "rh-vlinie", style: "left:512px;top:130px;height:288px" }, document.getElementById("seite"));
  DK.haarlinie(426);
  const bT = DK.box("v-tabelle", 16, 434, 992, 208);

  /* ---------- Summen (umsatzgewichtet wie im Bereichsmodul) ---------- */
  function summe(bs) {
    const u = bs.reduce((s, b) => s + b.u27, 0), w = f => bs.reduce((s, b) => s + f(b) * b.u27, 0) / u;
    const uh = bs.reduce((s, b) => s + b.uh_ist, 0), up = bs.reduce((s, b) => s + b.uh_plan, 0);
    return { u27: u, u30: bs.reduce((s, b) => s + b.u30, 0), uh, up, ur: bs.reduce((s, b) => s + b.ur_ist * b.uh_ist, 0) / uh,
             urp: bs.reduce((s, b) => s + b.ur_plan * b.uh_plan, 0) / up, ma: w(b => b.ma.ist), ma30: w(b => b.ma[S.sz]),
             ws: w(b => b.ws.ist), ws30: w(b => b.ws.ziel) };
  }

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const zaehle = (bs, f) => { const n = {}; bs.forEach(b => { const s = f(b); (n[s] = n[s] || []).push(b.kurz); }); return n; };
  function botschaftIst(bs) {
    if (S.auswahl != null) { const b = BU[+S.auswahl];
      return passt([`${b.kurz}: Marktattraktivität ${z2(b.ma.ist)}, Wettbewerbsstärke ${z2(b.ws.ist)} – ${strategie(b.ma.ist, b.ws.ist)}`], 486); }
    const n = zaehle(bs, b => strategie(b.ma.ist, b.ws.ist)), top = bs.slice().sort((a, b) => b.ma.ist - a.ma.ist)[0];
    const teile = ["Investieren", "Selektiv", "Abschöpfen"].filter(k => n[k]).map(k => `${n[k].length} × ${k.toLowerCase()}`);
    return passt([`${teile.join(", ")} – attraktivster Markt: ${top.kurz} (${z2(top.ma.ist)})`, teile.join(", ")], 486);
  }
  function botschaftZiel(bs) {
    const s = summe(bs);
    if (S.auswahl != null) { const b = BU[+S.auswahl];
      return passt([`${b.kurz} 2030: Wettbewerbsstärke ${z2(b.ws.ist)} → ${z2(b.ws.ziel)}, Marktattraktivität ${z2(b.ma.ist)} → ${z2(b.ma[S.sz])}`,
                    `${b.kurz}: ${strategie(b.ma[S.sz], b.ws.ziel)}`], 486); }
    const alle = bs.every(b => strategie(b.ma[S.sz], b.ws.ziel) === "Investieren");
    return passt([`${alle ? "Alle Einheiten im Feld „Investieren“" : "Wettbewerbsstärke steigt"}: Wettbewerbsstärke ${z1(s.ws)} → ${z1(s.ws30)}, Marktattraktivität ${z1(s.ma)} → ${z1(s.ma30)}`,
                  `Wettbewerbsstärke ${z1(s.ws)} → ${z1(s.ws30)}, Marktattraktivität ${z1(s.ma)} → ${z1(s.ma30)}`], 486);
  }
  function botschaftTab(bs) {
    const s = summe(bs);
    if (S.auswahl != null) { const b = BU[+S.auswahl];
      return `${b.name}: Umsatz Januar–Juni ${mio(b.uh_ist)} Mio. € (${delta((b.uh_ist / b.uh_plan - 1) * 100, 1, NBSP + "%")} zum Plan), Rendite (DB III) ${pc(b.ur_ist)} statt ${pc(b.ur_plan)}`; }
    const verlust = bs.filter(b => b.ur_ist < 0).map(b => `${b.kurz} (${pc(b.ur_ist)})`);
    return passt([`Rendite (DB III / Umsatz) Januar–Juni ${pc(s.ur)} statt ${pc(s.urp)} im Plan${verlust.length ? " – negativ: " + verlust.join(", ") : ""}`,
                  `Rendite (DB III) ${pc(s.ur)} statt ${pc(s.urp)} im Plan`], 992);
  }

  /* ---------- Portfolio ---------- */
  function portfolio(ziel, breite, hoehe, bs, jahr) {
    return PORTFOLIO.zeichnen(ziel, { breite, hoehe, id: "pf" + jahr, aria: "McKinsey-Matrix " + jahr,
      x: { min: 5, max: 10, ticks: [5, 6, 7, 8, 9, 10], titel: "Wettbewerbsstärke (Ausschnitt 5–10)", fmt: v => zahl(v, 0), linien: [20 / 3] },
      y: { min: 4.5, max: 8.4, ticks: [5, 6, 7, 8], titel: "Marktattraktivität (Ausschnitt 4,5–8,4)", fmt: v => zahl(v, 0), linien: [20 / 3] },
      felder: [{ x: 9.95, y: 8.18, text: "Investieren", anker: "end" }, { x: 5.06, y: 4.68, text: "Selektiv vorgehen" }],
      punkte: bs.map(b => (jahr === 2027 ? { key: b.key, x: b.ws.ist, y: b.ma.ist, g: b.u27, label: b.kurz, stil: "ist" }
                                         : { key: b.key, x: b.ws.ziel, y: b.ma[S.sz], g: b.u30, label: b.kurz, stil: "plan" })),
      gMax: Math.max(...BU.map(b => b.u30)), rMax: 16, auswahl: key => !istBlass(key), onClick: waehlen,
      tooltip: p => { const b = BU[+p.key];
        return jahr === 2027
          ? [`${b.name} (${b.id}) – Ist 2027`, `Normstrategie: ${strategie(b.ma.ist, b.ws.ist)} · ${b.gb}`,
             `Marktattraktivität ${z2(b.ma.ist)} (Vorjahr ${z2(b.ma.vj)}) · Wettbewerbsstärke ${z2(b.ws.ist)} (Vorjahr ${z2(b.ws.vj)})`,
             `Umsatz ${mio(b.u27)} Mio. € (Hochrechnung)`, "Klick hebt die Business Unit hervor"]
          : [`${b.name} (${b.id}) – 2030`, `Normstrategie: ${strategie(b.ma[S.sz], b.ws.ziel)}`,
             `Wettbewerbsstärke Ziel ${z2(b.ws.ziel)} · Marktattraktivität ${szName()} ${z2(b.ma[S.sz])}`,
             `Szenarien: ${z2(b.ma.pess)} / ${z2(b.ma.real)} / ${z2(b.ma.opt)} · Umsatz Ziel ${mio(b.u30)} Mio. €`, `2027: Wettbewerbsstärke ${z2(b.ws.ist)}, Marktattraktivität ${z2(b.ma.ist)}`, "Klick hebt hervor"]; } });
  }

  /* ---------- Tabelle ---------- */
  function zeilen(bs) {
    const werte = b => ({ uh: b.uh_ist, duh: (b.uh_ist / b.uh_plan - 1) * 100, ur: b.ur_ist, dur: (b.ur_ist - b.ur_plan) * 100,
                          ma: b.ma.ist, ma30: b.ma[S.sz], ws: b.ws.ist, ws30: b.ws.ziel, st: strategie(b.ma.ist, b.ws.ist) });
    const z = bs.map(b => ({ key: b.key, label: b.name, werte: werte(b) }));
    if (S.sort) z.sort((a, b) => { const k = S.sort.key, va = k === "label" ? a.label : a.werte[k], vb = k === "label" ? b.label : b.werte[k];
      return (typeof va === "string" ? va.localeCompare(vb, "de") : va - vb) * (S.sort.ab ? -1 : 1); });
    const s = summe(bs);
    z.push({ key: "summe", label: S.gb === "alle" ? "Unternehmen" : S.gb, summe: true,
             werte: { uh: s.uh, duh: (s.uh / s.up - 1) * 100, ur: s.ur, dur: (s.ur - s.urp) * 100, ma: s.ma, ma30: s.ma30, ws: s.ws, ws30: s.ws30, st: "" } });
    return z;
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const bs = einheiten();
    L.kopfNeu({ untertitel: `${S.gb === "alle" ? "Alle Geschäftsbereiche" : S.gb} · Ist 2027 und 2030 (Marktattraktivität ${szName()})` });
    let v = DK.visual(bI, { titel: "McKinsey-Matrix 2027", einheit: "Ist (Hochrechnung)", botschaft: botschaftIst(bs) });
    portfolio(v.flaeche, v.breite, v.hoehe, bs, 2027);
    v = DK.visual(bZ, { titel: "McKinsey-Matrix 2030", einheit: "Ziel und Szenario", botschaft: botschaftZiel(bs) });
    portfolio(v.flaeche, v.breite, v.hoehe, bs, 2030);
    v = DK.visual(bT, { titel: "Strategische Geschäftseinheiten", einheit: "Januar–Juni 2027 gegenüber Plan; Portfoliowerte 1–10", botschaft: botschaftTab(bs) });
    DK.matrix(v.flaeche, { zeilen: zeilen(bs), zeilenhoehe: 19, auswahl: S.auswahl, onClick: waehlen,
      sortierung: S.sort, onSort: k => { S.sort = S.sort && S.sort.key === k ? (S.sort.ab ? null : { key: k, ab: true }) : { key: k, ab: false }; zeichnen(); },
      spalten: [{ key: "label", titel: "Business Unit" },
                { key: "uh", titel: "Umsatz Mio. €", breite: 100, fmt: mio, id: "sp-umsatz" },
                { key: "duh", titel: "ΔPL %", breite: 96, typ: "delta", richtung: 1, nk: 1, textBreite: 46 },
                { key: "ur", titel: "Rendite DB III", breite: 104, fmt: pc, id: "sp-ur" },
                { key: "dur", titel: "ΔPL %-Pkt.", breite: 100, typ: "delta", richtung: 1, nk: 1, textBreite: 50, id: "sp-dur" },
                { key: "ma", titel: "MA 2027", breite: 70, fmt: z2 }, { key: "ma30", titel: "MA 2030", breite: 70, fmt: z2 },
                { key: "ws", titel: "WS 2027", breite: 70, fmt: z2 }, { key: "ws30", titel: "WS 2030", breite: 70, fmt: z2, id: "sp-ws" },
                { key: "st", titel: "Strategie", breite: 96, typ: "text", id: "sp-strategie" }],
      tooltip: z => { const b = BU[+z.key];
        return [b.name, `Umsatz Januar–Juni ${mio(b.uh_ist)} Mio. € (Plan ${mio(b.uh_plan)})`, `Rendite = DB III (Ergebnis der Business Unit) / Umsatz: ${pc(b.ur_ist)} (Plan ${pc(b.ur_plan)})`,
                `MA = Marktattraktivität (Abb. 3.100), WS = Wettbewerbsstärke (Abb. 3.102)`, `Normstrategie 2027: ${strategie(b.ma.ist, b.ws.ist)}, 2030: ${strategie(b.ma[S.sz], b.ws.ziel)}`,
                "Klick hebt die Business Unit hervor"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-ist", versatz: [-4, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen die Verteilung auf die Normstrategien, die Entwicklung bis 2030 und die Rendite gegenüber dem Plan. Das Original trug nur die Diagrammtitel „Ist Mio. €“ und „Plan Mio. €“." },
      { nr: 2, ziel: "v-ziel", versatz: [-4, 0], regel: "UNIFY – Semantische Notation", titel: "Ist gefüllt, 2030 als Kontur",
        text: "Ist anthrazit, Positionen 2030 weiß mit Kontur wie Planwerte, auf denselben Achsen wie 2027. Abweichungen in der Tabelle blaugrün oder rot nach Wirkung. Im Original hatte jede Geschäftseinheit eine eigene Farbe, die Abweichungen wurden als rote und grüne Balken ohne gemeinsamen Maßstab gezeigt." },
      { nr: 3, ziel: "sp-dur", versatz: [-8, 136], regel: "CHECK – Visuelle Integrität", titel: "Werte aus der Analyse",
        text: "Marktattraktivität und Wettbewerbsstärke sind dieselben Punktwerte wie in Markt- und Unternehmensanalyse, Umsatz und Rendite stammen aus der DB-Rechnung des Cockpits (Umsatz 128,0 Mio. €). Den ROI gibt es nur für das Unternehmen; je Business Unit steht die Rendite DB III / Umsatz (vor zentralen Kosten, daher über der Umsatzrendite des Unternehmens von 3,8 %). Im Original passten Werte nicht zueinander: SGE 3 mit 0,0 Mio. € Umsatz und Wettbewerbsstärke 0, ΔPL des Umsatzes ohne Nachkommastellen." },
      { nr: 4, ziel: "pf2027", versatz: [-20, 150], regel: "EXPRESS – Passende Darstellung", titel: "Ausschnitt statt leerer Fläche",
        text: "Die Achsen zeigen den belegten Bereich (Wettbewerbsstärke 5–10, Marktattraktivität 4,5–8,4) – so trennen sich die eng beieinanderliegenden Einheiten. Die gestrichelten Linien markieren die Grenze zum oberen Drittel (6,67); die Achsentitel nennen den Ausschnitt. Das Original zeigte die volle Skala 0–10 mit großen leeren Flächen." },
      { nr: 5, ziel: "sp-strategie", versatz: [-40, 136], regel: "STRUCTURE – Inhalte ordnen", titel: "Normstrategie als Text",
        text: "Die Normstrategie (investieren, selektiv, abschöpfen) ergibt sich aus den Dritteln beider Achsen und steht in der Tabelle; im Tooltip auch für 2030. Die Datenschnitte Geschäftsbereich und Szenario wirken auf alle Visuals." },
      { nr: 6, ziel: "sp-umsatz", anker: "links", versatz: [0, 0], regel: "CONDENSE – Informationsdichte", titel: "Eine Tabelle, ein Maßstab je Spalte",
        text: "Umsatz und Rendite mit ihren Planabweichungen und die Portfoliowerte stehen in einer Tabelle; die Plan- und Ist-Spalten des Originals sind zu Ist und Abweichung verdichtet." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Legende und Firmenname",
        text: "Stempel, Firmenname, Legende „SGE 1…5“, Gitternetz und schwarze Markierungsbalken in der Tabelle entfallen; die Kreise sind direkt beschriftet." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabelle Business Unit und Faktentabelle Portfolio (Business Unit, Stand, Marktattraktivität, Wettbewerbsstärke, Umsatz) sowie DB-Rechnung (Umsatz, DB III je Szenario Ist/Plan) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Start-Cockpit, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) und Datenschnitt (Kachel)",
        felder: "Geschäftsbereich; Szenario aus einer unverbundenen Tabelle (pessimistisch, realistisch, optimistisch)", hinweis: "Measure Marktattraktivität 2030 = SWITCH(SELECTEDVALUE(Szenario[Key]), …)." },
      { id: "C", ziel: "v-ist", versatz: [-4, 0], titel: "McKinsey-Matrix 2027", visual: "Punktdiagramm",
        felder: "Werte: Business Unit; X: Wettbewerbsstärke; Y: Marktattraktivität; Größe: Umsatz 2027",
        format: "Markierung #3A3F44, Kategoriebeschriftungen an; X fest 5–10, Y fest 4,5–8,4; Konstantenlinien bei 6,67 (gestrichelt)", hinweis: "Feldnamen als Textfelder; Legende aus." },
      { id: "D", ziel: "v-ziel", versatz: [-4, 0], titel: "McKinsey-Matrix 2030", visual: "Punktdiagramm", felder: "X: Wettbewerbsstärke Ziel 2030; Y: Measure Marktattraktivität 2030; Größe: Umsatz Ziel 2030",
        format: "Markierung weiß mit Rahmen #3A3F44", hinweis: "„Größe“ in beiden Diagrammen auf dasselbe Maximum fixieren." },
      { id: "E", ziel: "v-tabelle", versatz: [-4, 0], titel: "Strategische Geschäftseinheiten", visual: "Tabelle",
        felder: "Business Unit, Umsatz Ist, Abweichung zum Plan in %, Rendite DB III, Abweichung in %-Pkt., MA und WS je Stand, Normstrategie (Measure)",
        format: "Abweichungen mit Datenbalken (positiv #00806B, negativ #C62828); Summenzeile fett" },
    ],
    theme: DK.thema(),
    csv: { name: "mckinsey_matrix_daten.csv", text: () => {
      const z = ["Business_Unit;Geschaeftsbereich;MA_Ist_2027;MA_Vorjahr;MA_2030_pessimistisch;MA_2030_realistisch;MA_2030_optimistisch;WS_Ist_2027;WS_Vorjahr;WS_Ziel_2030;Umsatz_2027_HR_TEUR;Umsatz_Ziel_2030_TEUR;Umsatz_Jan_Jun_Ist_TEUR;Umsatz_Jan_Jun_Plan_TEUR;Rendite_DB_III_Ist;Rendite_DB_III_Plan;Normstrategie_2027"];
      BU.forEach(b => z.push([b.name, b.gb, ...["ist", "vj", "pess", "real", "opt"].map(k => zahl(b.ma[k], 2)), ...["ist", "vj", "ziel"].map(k => zahl(b.ws[k], 2)),
        ...[b.u27, b.u30, b.uh_ist, b.uh_plan].map(v => zahl(v, 1).replace(/\./g, "")), zahl(b.ur_ist, 4), zahl(b.ur_plan, 4), strategie(b.ma.ist, b.ws.ist)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => [{ titel: `Strategische Geschäftseinheiten (Marktattraktivität 2030 ${szName()})`, kopf: ["Business Unit", "Umsatz Jan–Jun", "Plan", "Rendite DB III", "Plan", "MA 2027", "MA 2030", "WS 2027", "WS 2030", "Strategie 2027", "Strategie 2030"],
      zeilen: einheiten().map(b => [b.name, mio(b.uh_ist), mio(b.uh_plan), pc(b.ur_ist), pc(b.ur_plan), z2(b.ma.ist), z2(b.ma[S.sz]), z2(b.ws.ist), z2(b.ws.ziel), strategie(b.ma.ist, b.ws.ist), strategie(b.ma[S.sz], b.ws.ziel)]) }],
  });
  zeichnen();
})();
