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
/* LEITUNG-B-HELFER-ANFANG */
/* Bausteine der Finanzseiten der Leitung (Abb. 3.89–3.96) – Quelle: quellen/kap3/_cockpit/bereich_leitung_b_helfer.js,
   in die Seiten kopiert mit bereich_leitung_b_einsetzen.py; in der Seite nicht ändern. Erwartet DK und RAHMEN.
   LB.tabelle(ziel, {...})  Rechenwerk als Tabelle: Summen- und Unterzeilen, Gruppenkopf, Abweichungsbalken nach Wirkung,
                            Wasserfallspalte
   LB.monate(ziel, {...})   Monatssäulen: Plan als Rahmen, Ist anthrazit bzw. Forecast grau, Vorjahr als Strich
   LB.jahre(ziel, {...})    Jahressäulen (kleine Vielfache) mit Plan als Rahmen
   LB.mini(box, {...})      Feld eines kleinen Vielfachen mit Titel, Einheit und Abweichung
   LB.verweis(box, text, stem) · LB.passt(texte, breite) · LB.MON */
const LB = (() => {
  "use strict";
  const { el, sv, tw, zahl, delta, wirkung, FARBE, NBSP } = DK;
  el("style", {}, document.head, `
    table.lb-tab { table-layout: fixed; width: auto; }
    .lb-tab th { overflow: hidden; }
    .lb-tab th.lb-gruppe { text-align: center; border-bottom: none; padding-bottom: 1px; color: var(--text); }
    .lb-tab th.lb-gruppe span { display: block; border-bottom: 1px solid #9A9A9A; margin: 0 3px; padding-bottom: 1px; }
    .lb-tab th.lb-gruppe.lb-leer span { border-bottom: none; }
    .lb-tab th.lb-mitte { text-align: center; }
    .lb-tab th.lb-links { text-align: left; }
    .lb-tab td { overflow: hidden; }
    .lb-tab td:first-child { text-overflow: ellipsis; }
    .lb-tab tr.lb-u td:first-child { padding-left: 14px; }
    .lb-tab tr.lb-s td, .lb-tab tr.lb-g td, .lb-tab tr.lb-b td { font-weight: bold; }
    .lb-tab tr.lb-s td { border-top: 1px solid #9A9A9A; }
    .lb-tab tr.lb-g td { border-top: 1px solid var(--ac); border-bottom: none; }
    .lb-tab tr.lb-fest { cursor: default; }
    .lb-tab tr.lb-leerzeile td { border-bottom: none; }
    .lb-mini-titel { position: absolute; left: 0; top: 0; right: 0; height: 18px; white-space: nowrap; font-size: 14px; }
    .lb-mini-titel b { font-weight: bold; }
    .lb-mini-titel .lb-rechts { position: absolute; right: 0; top: 0; }
    .lb-verweis { margin-left: auto; font-size: 14px; white-space: nowrap; }`);
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const farbe = kl => (kl === "neutral" ? "var(--text)" : FARBE[kl]);

  /* Verweis auf eine andere Cockpitseite rechts in der Titelzeile eines Visuals */
  function verweis(box, text, stem) {
    const tz = box.querySelector(".dk-titelzeile");
    const s = el("span", { class: "lb-verweis" }, tz);
    RAHMEN.link(s, "› " + text, stem);
    return s;
  }

  /* ---------- Tabelle für Rechenwerke ----------
     o.spalten: [{key, titel, breite, typ, fmt, nk, suffix, richtung, id, skala, textBreite}] – erste Spalte = Bezeichnung.
       typ (leer) Zahl über fmt · "text" · "delta" Abweichung mit Balken nach Wirkung · "dtext" Abweichung als Zahl ·
       "wf" Wasserfallbalken (o.wf = {min, max}; Zeile z.wf = {von, bis, bestand})
     o.zeilen: [{key, label, art: "p" | "u" | "s" | "g" | "b" | "leer", werte, richtung, fest, id}] – richtung der Zeile
       geht vor der Spalte; "u" eingerückt, "s"/"g"/"b" fett; ohneBalken: Zahl ohne Balken; fmt: Format der
       Zeile statt der Spalte; kopfzeile: nur Bezeichnung (Zwischenüberschrift). o.gruppen: [{titel, spalten, id}]
       zweite Kopfzeile. o.spanne: {skala: {neg, pos}} gemeinsamer Maßstab der Abweichungsbalken über mehrere Tabellen. */
  function tabelle(ziel, o) {
    ziel.textContent = "";
    const zh = o.zeilenhoehe || 21, H = zh - 3;
    const t = el("table", { class: "dk-matrix lb-tab" }, ziel);
    const cg = el("colgroup", {}, t);
    o.spalten.forEach(s => el("col", { style: `width:${s.breite}px` }, cg));
    t.style.width = o.spalten.reduce((a, s) => a + s.breite, 0) + "px";
    const thead = el("thead", {}, t);
    if (o.gruppen) {
      const tr = el("tr", {}, thead);
      o.gruppen.forEach(g => {
        const th = el("th", { colspan: g.spalten, class: "lb-gruppe" + (g.titel ? "" : " lb-leer") }, tr);
        el("span", g.id ? { id: g.id } : {}, th, g.titel || "");
      });
    }
    const kopf = el("tr", {}, thead);
    o.spalten.forEach((s, j) => {
      const kl = s.typ === "delta" || s.typ === "wf" ? "lb-mitte" : (s.typ === "text" || j === 0) ? "lb-links" : "";
      el("th", s.id ? { class: kl, id: s.id } : { class: kl }, kopf, s.titel);
    });
    const tb = el("tbody", {}, t);
    const spanne = {};
    o.spalten.filter(s => s.typ === "delta").forEach(s => {
      const k = s.skala || s.key;
      const w = o.zeilen.filter(z => z.werte && z.werte[s.key] != null && !z.ohneBalken).map(z => z.werte[s.key]);
      const sp = spanne[k] || (spanne[k] = { neg: 0, pos: 0 });
      sp.neg = Math.max(sp.neg, ...w.map(v => -v)); sp.pos = Math.max(sp.pos, ...w);
    });
    if (o.spanne) Object.assign(spanne, o.spanne);      // gemeinsamer Maßstab mehrerer Tabellen: {skala: {neg, pos}}
    const hoehe = `height:${zh}px`;
    o.zeilen.forEach(z => {
      if (z.art === "leer") { el("td", { colspan: o.spalten.length, style: `height:${z.hoehe || 8}px` }, el("tr", { class: "lb-leerzeile" }, tb)); return; }
      const blass = o.auswahl != null && o.auswahl !== z.key;
      const klick = o.onClick && !z.fest;
      const tr = el("tr", { class: (klick ? "dk-zeile" : "lb-fest") + " lb-" + (z.art || "p") + (blass ? " dk-blass" : "") }, tb);
      if (z.id) tr.id = z.id;
      o.spalten.forEach((s, j) => {
        if (j === 0) { el("td", { style: hoehe, title: z.label }, tr, z.label); return; }
        const v = z.werte ? z.werte[s.key] : null, ri = z.richtung ?? s.richtung ?? 1, nk = s.nk ?? 1;
        if (s.typ === "text") { el("td", { style: "text-align:left;" + hoehe }, tr, v == null ? "" : v); return; }
        if (z.kopfzeile) { el("td", { style: hoehe }, tr, ""); return; }
        if (s.typ === "dtext") {
          const kl = v == null ? "neutral" : wirkung(v, ri, nk);
          el("td", { style: hoehe + ";color:" + farbe(kl) }, tr, v == null ? "–" : delta(v, nk, s.suffix || ""));
          return;
        }
        if (s.typ === "delta") {
          const td = el("td", { class: "dk-dbalken", style: hoehe }, tr);
          const W = s.breite - 8, svg = sv("svg", { width: W, height: H, style: "display:block" }, td);
          const txtW = s.textBreite || 48, sp = spanne[s.skala || s.key];
          const k = (W - txtW - 4) / Math.max(sp.neg + sp.pos, 1e-9), mitte = txtW + 2 + sp.neg * k;
          const kl = v == null ? "neutral" : wirkung(v, ri, nk);
          sv("text", { x: txtW - 6, y: H / 2, dy: "0.35em", "text-anchor": "end", style: `font-size:14px;fill:${farbe(kl)}` },
             svg, v == null ? "–" : delta(v, nk));
          if (v != null && !z.ohneBalken) {
            const bw = Math.abs(v) * k;
            sv("rect", { x: v >= 0 ? mitte : mitte - bw, y: (H - 10) / 2, width: bw, height: 10, fill: FARBE[kl] }, svg);
          }
          sv("line", { x1: mitte, x2: mitte, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
          return;
        }
        if (s.typ === "wf") {
          const td = el("td", { class: "dk-dbalken", style: hoehe }, tr);
          const W = s.breite - 8, svg = sv("svg", { width: W, height: H, style: "display:block" }, td);
          const sx = x => 2 + (x - o.wf.min) / (o.wf.max - o.wf.min) * (W - 4);
          if (z.wf) {
            const a = sx(Math.min(z.wf.von, z.wf.bis)), b = sx(Math.max(z.wf.von, z.wf.bis));
            const kl = z.wf.bestand ? "ist" : wirkung(z.wf.bis - z.wf.von, ri, nk);
            sv("rect", { x: a, y: (H - 12) / 2, width: Math.max(b - a, z.wf.bis === z.wf.von ? 0 : 1), height: 12,
                         fill: kl === "neutral" ? "#8C8C8C" : FARBE[kl] }, svg);
          }
          sv("line", { x1: sx(0), x2: sx(0), y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
          return;
        }
        el("td", { style: hoehe }, tr, v == null ? "–" : (z.fmt || s.fmt)(v));
      });
      if (klick) tr.addEventListener("click", () => o.onClick(z.key));
      if (o.tooltip) RAHMEN.tooltip(tr, () => o.tooltip(z));
    });
    return t;
  }

  /* ---------- Säulen: gemeinsame Zeichenroutine ----------
     spalten: [{label, wert, art: "ist" | "fc", plan, vj, fett}] */
  function saeulen(ziel, o, spalten) {
    const W = o.breite, H = o.hoehe, n = spalten.length;
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": o.aria || "Säulendiagramm" }, ziel);
    const oben = 18, unten = 20, PH = H - oben - unten;
    const alle = spalten.flatMap(s => [s.wert, s.plan, s.vj]).filter(v => v != null);
    const hi = Math.max(0, ...alle), lo = Math.min(0, ...alle);
    const neg = lo < 0 ? 16 : 0;
    const k = (PH - neg) / Math.max(hi - lo, 1e-9), sy = v => oben + (hi - v) * k;
    const slot = W / n, bw = Math.max(5, Math.min(o.saeule || 22, slot * 0.36));
    const breiteEtikett = Math.max(...spalten.map(s => tw(o.fmt(s.wert ?? 0))));
    const alleEt = o.etiketten === "alle" || (o.etiketten == null && breiteEtikett + 3 <= slot);
    const gS = sv("g", o.id ? { id: o.id + "-saeulen" } : {}, svg);
    spalten.forEach((s, i) => {
      const cx = slot * i + slot / 2, blass = o.auswahl != null && o.auswahl !== i;
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (blass ? " dk-blass" : "") }, gS);
      const paar = s.plan != null;
      const xi = paar ? cx + 1 : cx - bw / 2;
      if (paar) {
        const y0 = Math.min(sy(s.plan), sy(0)), h = Math.abs(sy(s.plan) - sy(0));
        sv("rect", { x: cx - bw - 1 + 0.5, y: y0 + 0.5, width: bw - 1, height: Math.max(0, h - 1), fill: "#FFFFFF",
                     stroke: "var(--ac)", "stroke-width": 1 }, g);
      }
      if (s.wert != null) sv("rect", { x: xi, y: Math.min(sy(s.wert), sy(0)), width: bw, height: Math.abs(sy(s.wert) - sy(0)),
                                       fill: s.art === "fc" ? FARBE.fc : FARBE.ist }, g);
      if (s.vj != null) sv("line", { x1: (paar ? cx - bw - 3 : xi - 3), x2: xi + bw + 3, y1: sy(s.vj), y2: sy(s.vj),
                                     stroke: "var(--py)", "stroke-width": 3 }, g);
      const zeigen = alleEt || (o.etiketten || []).includes(i) || o.auswahl === i;
      if (zeigen && s.wert != null) {
        const tops = [s.wert, s.plan, s.vj].filter(v => v != null);
        // Wert über der Ist-Säule; im Paar mit dem Plan linksbündig an der Ist-Säule (nicht über dem Planrahmen). Reicht er
        // über den eigenen Platz hinaus, rückt er nach links und steht dann über allen Marken der Spalte.
        const bt = tw(o.fmt(s.wert));
        let xt = paar ? Math.min(xi, slot * (i + 1) - bt - 1, W - bt) : Math.min(Math.max(cx - bt / 2, 0), W - bt);
        const ueber = paar && xt < xi - 1;
        const top = paar && !ueber ? Math.max(s.wert, s.vj ?? -Infinity) : Math.max(...tops, 0);
        const y = s.wert >= 0 ? sy(top) - (top === s.vj ? 7 : 5) : sy(Math.min(...tops, 0)) + 14;
        sv("text", { x: xt, y, "text-anchor": "start",
                     style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (s.fett ? ";font-weight:bold" : "") }, g, o.fmt(s.wert));
      }
      sv("text", { x: cx, y: H - 4, "text-anchor": "middle", style: s.fett ? "font-weight:bold" : "" }, g, s.label);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(i));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(i));
    });
    sv("line", { x1: 0, x2: W, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    if (o.linie) {       // Konstantenlinie {wert, text}
      const g = sv("g", o.id ? { id: o.id + "-linie" } : {}, svg);
      sv("line", { x1: 0, x2: W, y1: sy(o.linie.wert), y2: sy(o.linie.wert), stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, g);
      sv("text", { x: W, y: sy(o.linie.wert) - 5, "text-anchor": "end", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, g, o.linie.text);
    }
    return svg;
  }
  /* Monatssäulen: o.ist [12] (Ist bis o.istBis, danach Forecast), o.plan, o.vj, o.fmt, o.etiketten ("alle" | [Index]),
     o.auswahl, o.onClick(i), o.tooltip(i), o.id, o.linie */
  function monate(ziel, o) {
    const bis = o.istBis ?? 5;
    const kurz = o.breite / 12 < 27;
    return saeulen(ziel, o, o.ist.map((v, i) => ({ label: kurz ? MON[i][0] : MON[i], wert: v, art: i <= bis ? "ist" : "fc",
      plan: o.plan ? o.plan[i] : null, vj: o.vj ? o.vj[i] : null, fett: o.fett === i })));
  }
  /* Jahressäulen: o.labels, o.werte, o.art ["ist" | "fc"], o.plan [Wert | null] */
  function jahre(ziel, o) {
    return saeulen(ziel, { etiketten: "alle", ...o }, o.werte.map((v, i) => ({ label: o.labels[i], wert: v,
      art: o.art ? o.art[i] : "ist", plan: o.plan ? o.plan[i] : null, vj: null })));
  }

  /* Feld eines kleinen Vielfachen: Titel fett, Einheit, rechts Text (z. B. ΔPL) in der Farbe der Wirkung */
  function mini(box, o) {
    const d = el("div", { style: `position:absolute;left:${o.x}px;top:${o.y}px;width:${o.b}px;height:${o.h}px` }, box);
    if (o.id) d.id = o.id;
    const t = el("div", { class: "lb-mini-titel" }, d);
    el("b", {}, t, o.titel);
    if (o.einheit) el("span", { style: "color:var(--muted)" }, t, ", " + o.einheit);
    if (o.rechts) el("span", { class: "lb-rechts", style: "color:" + farbe(o.rechts.klasse || "neutral") }, t, o.rechts.text);
    if (t.scrollWidth > t.clientWidth + 1) console.error("LB.mini: Titel zu lang: " + o.titel);
    return { flaeche: el("div", { style: `position:absolute;left:0;top:20px;width:${o.b}px;height:${o.h - 20}px` }, d), breite: o.b, hoehe: o.h - 20, feld: d };
  }

  return { tabelle, monate, jahre, mini, verweis, passt, farbe, MON };
})();
/* LEITUNG-B-HELFER-ENDE */
/* Abb. 3.93 „Cash-to-Cash-Cycle-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links Debitorenziel, Erzeugnis- und Materialumschlagszeit, Kreditorenziel und Cash-to-Cash-Cycle als Balken (Ist bzw.
   Hochrechnung, Plan, Vorjahr) mit Abweichungen; rechts oben die Herleitung (Ø Bestand, Bezugsgröße, Kalendertage),
   rechts unten die gewählte Kennzahl 2024–2027. Datenschnitt Zeitraum: Januar–Juni oder Gesamtjahr (2027 =
   Hochrechnung). Klick auf eine Kennzahl zeigt sie in der Zeitreihe, Klick auf ein Jahr wählt das Jahr; Esc hebt auf.
   Daten: c2c.json (Cockpit-Basismodell). */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, sv, tw, FARBE, wirkung } = DK;
  const JAHRE = DATA.jahre;
  const TEILE = DATA.teile.map(([k, n, vz, b, z]) => ({ k, n, vz, b, z })).concat([{ k: "cash_to_cash", n: "Cash-to-Cash-Cycle", vz: 0 }]);
  const DETAIL = { debitorenziel: ["Forderungsanalyse", "Forderungsanalyse"], erzeugnisumschlagszeit: ["Bestandsmanagement", "Bestandsmanagement"],
                   materialumschlagszeit: ["Lageranalyse (Einkauf)", "Einkauf_Lageranalyse"], kreditorenziel: ["Konditionenanalyse (Einkauf)", "Einkauf_Konditionenanalyse"] };
  const KURZLINK = { debitorenziel: "Forderungen", erzeugnisumschlagszeit: "Bestände", materialumschlagszeit: "Lager", kreditorenziel: "Konditionen" };
  const S = { per: "h1", kz: null, jahr: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.kz || S.jahr != null)) { S.kz = null; S.jahr = null; zeichnen(); } });
  const t1 = v => zahl(v, 1), mio = v => zahl(v / 1000, 1);
  const D = () => DATA[S.per];
  const j = () => (S.jahr == null ? 3 : S.jahr);
  const hr = i => S.per === "jahr" && i === 3;
  const istName = i => (hr(i) ? "Hochrechnung" : "Ist");
  const zeitName = () => (S.per === "h1" ? "Januar–Juni" : "Gesamtjahr");
  // Wirkung eines Anstiegs: längere Ziele und Umschlagszeiten binden Kapital; ein längeres Kreditorenziel verkürzt den Zyklus
  const RI = { debitorenziel: -1, erzeugnisumschlagszeit: -1, materialumschlagszeit: -1, kreditorenziel: 1, cash_to_cash: -1 };

  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Unternehmen · Januar–Juni 2027" });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["h1", "Januar–Juni"], ["jahr", "Gesamtjahr"]], wert: S.per,
    onChange: w => { S.per = w; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Formel");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Debitorenziel + Erzeugnis- + Materialumschlagszeit − Kreditorenziel");
  const LB_ = 470, RB = 992 - LB_ - 22;
  const bBal = DK.box("v-c2c", 16, 130, LB_, 512);
  const bHer = DK.box("v-herleitung", 16 + LB_ + 22, 130, RB, 262);
  DK.haarlinie(400, 16 + LB_ + 22, 16);
  const bJahre = DK.box("v-jahre", 16 + LB_ + 22, 408, RB, 234);

  function werte() {
    const i = j(), ist = D().ist[i], vj = i > 0 ? D().ist[i - 1] : null, pl = D().plan[i];
    return TEILE.map(t => ({ ...t, ist: ist.werte[t.k], plan: pl ? pl.werte[t.k] : null, vj: vj ? vj.werte[t.k] : null }));
  }
  const dTxt = (z, ref) => (ref == null ? ["–", "neutral"] : [delta(z.ist - ref, 1), wirkung(z.ist - ref, RI[z.k], 1)]);

  /* Balken je Kennzahl: Plan als Rahmen, Ist anthrazit (Hochrechnung grau), Vorjahr hellgrau */
  function balken(ziel, b, h, zl) {
    const svg = sv("svg", { width: b, height: h, role: "img", "aria-label": "Cash-to-Cash-Cycle und Bestandteile" }, ziel);
    const lw = 168, rw = 132, kopf = 20, pw = b - lw - rw - 40;
    const max = Math.max(...zl.flatMap(z => [z.ist, z.plan ?? 0, z.vj ?? 0]));
    const rh = (h - kopf) / zl.length, bh = Math.min(16, (rh - 16) / 3);
    const k = pw / max;
    const gk = sv("g", { id: "c2c-kopf" }, svg);
    [["ΔPL", b - 66], ["ΔVJ", b]].forEach(([t, x]) => sv("text", { x, y: 13, "text-anchor": "end", class: "muted" }, gk, t));
    zl.forEach((z, r) => {
      const y0 = kopf + r * rh, blass = S.kz && S.kz !== z.k, summe = z.k === "cash_to_cash";
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "c2c-" + z.k }, svg);
      if (summe) sv("line", { x1: 0, x2: b, y1: y0 + 2, y2: y0 + 2, stroke: "var(--ac)", "stroke-width": 1 }, g);
      const ym = y0 + rh / 2;
      sv("text", { x: 0, y: ym - 8, dy: "0.35em", style: "font-weight:bold" }, g, z.n);
      sv("text", { x: 0, y: ym + 10, dy: "0.35em", class: "muted" }, g, summe ? "Summe der Bestandteile" : z.vz < 0 ? "wird abgezogen" : "wird addiert");
      const reihen = [["plan", z.plan], ["ist", z.ist], ["vj", z.vj]];
      const y1 = ym - (3 * bh + 4) / 2;
      reihen.forEach(([art, v], i) => {
        if (v == null) return;
        const yy = y1 + i * (bh + 2), w = v * k;
        if (art === "plan") sv("rect", { x: lw + 0.5, y: yy + 0.5, width: Math.max(0, w - 1), height: bh - 1, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
        else sv("rect", { x: lw, y: yy, width: w, height: bh, fill: art === "vj" ? FARBE.vj : (hr(j()) ? FARBE.fc : FARBE.ist) }, g);
        sv("text", { x: lw + w + 5, y: yy + bh / 2, dy: "0.35em", style: art === "ist" ? "font-weight:bold" : "", class: art === "ist" ? "" : "muted" }, g, t1(v));
      });
      sv("line", { x1: lw, x2: lw, y1: y1 - 3, y2: y1 + 3 * bh + 7, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      [[z.plan, b - 66], [z.vj, b]].forEach(([ref, x]) => { const [t, kl] = dTxt(z, ref);
        sv("text", { x, y: ym, dy: "0.35em", "text-anchor": "end", style: `fill:${LB.farbe(kl)}` + (summe ? ";font-weight:bold" : "") }, g, t); });
      const hit = sv("rect", { x: 0, y: y0, width: b, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.kz = S.kz === z.k ? null : z.k; zeichnen(); });
      RAHMEN.tooltip(hit, () => [`${z.n}, Tage – ${zeitName()} ${JAHRE[j()]}`,
        `${istName(j())} ${t1(z.ist)} · Plan ${z.plan == null ? "–" : t1(z.plan)} · Vorjahr ${z.vj == null ? "–" : t1(z.vj)}`,
        `ΔPL ${dTxt(z, z.plan)[0]} · ΔVJ ${dTxt(z, z.vj)[0]}`,
        summe ? "Debitorenziel + Erzeugnis- + Materialumschlagszeit − Kreditorenziel" : `${z.b} / ${z.z} × Kalendertage`,
        z.k === "kreditorenziel" ? "Ein längeres Kreditorenziel verkürzt den Zyklus (günstig)" : "Ein Anstieg verlängert den Zyklus (ungünstig)",
        "Klick zeigt die Kennzahl 2024–2027"]);
    });
  }

  function zeichnen() {
    const i = j();
    L.kopfNeu({ untertitel: `Unternehmen · ${zeitName()} ${JAHRE[i]}${hr(i) ? " (Hochrechnung)" : ""}`,
                legende: S.per === "jahr" ? ["ist", "plan", "vj", "fc", "gut", "schlecht"] : ["ist", "plan", "vj", "gut", "schlecht"] });
    const zl = werte(), c = zl[4];
    // größter ungünstiger Beitrag zur Planabweichung (in Tagen des Zyklus)
    const beitrag = zl.slice(0, 4).filter(z => z.plan != null).map(z => ({ z, d: (z.ist - z.plan) * (z.vz || 1) })).sort((a, b) => b.d - a.d)[0];
    const botschaft = S.kz
      ? (() => { const z = zl.find(x => x.k === S.kz); return LB.passt([`${z.n}: ${t1(z.ist)} Tage, ${dTxt(z, z.plan)[0]} zum Plan und ${dTxt(z, z.vj)[0]} zum Vorjahr`, `${z.n}: ${t1(z.ist)} Tage`], LB_); })()
      : c.plan != null
        ? LB.passt([`${t1(c.ist)} Tage, ${delta(c.ist - c.plan, 1)} zum Plan – größter Beitrag: ${beitrag.z.n} ${delta(beitrag.d, 1)}`,
                    `${t1(c.ist)} Tage, ${delta(c.ist - c.plan, 1)} zum Plan`], LB_)
        : LB.passt([`${t1(c.ist)} Tage` + (c.vj != null ? `, ${delta(c.ist - c.vj, 1)} zum Vorjahr` : "")], LB_);
    let v = DK.visual(bBal, { titel: `Cash-to-Cash-Cycle ${zeitName()} ${JAHRE[i]}`, einheit: "Tage", botschaft });
    balken(v.flaeche, v.breite, v.hoehe, zl);
    // Herleitung
    const s = D().ist[i];
    v = DK.visual(bHer, { titel: "Herleitung", einheit: `Mio. € bzw. Tage · ${istName(i)}, ${s.tage} Kalendertage`,
      botschaft: LB.passt([`Ø Forderungen ${mio(s.herleitung.debitorenziel[0])} Mio. € auf ${mio(s.herleitung.debitorenziel[1])} Mio. € Umsatz = ${t1(s.werte.debitorenziel)} Tage Debitorenziel`,
                           `Debitorenziel = ${mio(s.herleitung.debitorenziel[0])} / ${mio(s.herleitung.debitorenziel[1])} × ${s.tage} Tage`], RB) });
    const hz = TEILE.slice(0, 4).map(t => ({ key: t.k, label: t.n, art: "p", werte: { bestand: s.herleitung[t.k][0] / 1000, bezug: s.herleitung[t.k][1] / 1000,
      tage: t.vz * s.werte[t.k] }, info: t }))
      .concat([{ key: "cash_to_cash", label: "Cash-to-Cash-Cycle", art: "g", fest: true, werte: { bestand: null, bezug: null, tage: s.werte.cash_to_cash } }]);
    LB.tabelle(v.flaeche, { zeilenhoehe: 24, auswahl: S.kz, onClick: k => { S.kz = S.kz === k ? null : k; zeichnen(); },
      spalten: [{ titel: "", breite: 190 }, { key: "bestand", titel: "Ø Bestand", breite: 84, fmt: f => zahl(f, 1), id: "h-bestand" },
                { key: "bezug", titel: "Bezugsgröße", breite: 96, fmt: f => zahl(f, 1) }, { key: "tage", titel: "Tage", breite: 130, fmt: f => (f < 0 ? "−" : "+") + zahl(Math.abs(f), 1) }],
      zeilen: hz,
      tooltip: z => z.info ? [z.label, `${z.info.b}: ${zahl(z.werte.bestand, 1)} Mio. € (Ø der Monatsenden)`, `${z.info.z}: ${zahl(z.werte.bezug, 1)} Mio. €`,
        `${zahl(z.werte.bestand, 1)} / ${zahl(z.werte.bezug, 1)} × ${s.tage} = ${t1(Math.abs(z.werte.tage))} Tage`, `Detailseite: ${DETAIL[z.key][0]}`] : [z.label] });
    const links = el("div", { id: "h-links", style: "position:absolute;left:0;bottom:0;font-size:14px;white-space:nowrap;color:var(--muted)" }, v.flaeche);
    links.appendChild(document.createTextNode("Details: "));
    TEILE.slice(0, 4).forEach((t, n) => { if (n) links.appendChild(document.createTextNode(" · ")); RAHMEN.link(links, KURZLINK[t.k], DETAIL[t.k][1]); });
    // Zeitreihe
    const kz = S.kz || "cash_to_cash", tn = TEILE.find(t => t.k === kz).n;
    const reihe = D().ist.map(x => x.werte[kz]), plan = D().plan.map(x => (x ? x.werte[kz] : null));
    v = DK.visual(bJahre, { titel: `${tn} ${zeitName()} 2024–2027`, einheit: "Tage",
      botschaft: LB.passt([`2027 ${t1(reihe[3])} Tage – höchster Wert seit 2024, Plan ${t1(plan[3])}`, `2027 ${t1(reihe[3])} Tage (Plan ${t1(plan[3])})`]
        .map((t, n) => (n === 0 && reihe[3] < Math.max(...reihe.slice(0, 3)) ? `2027 ${t1(reihe[3])} Tage, Plan ${t1(plan[3])}` : t)), RB) });
    LB.jahre(v.flaeche, { breite: v.breite, hoehe: v.hoehe, labels: JAHRE.map(String), werte: reihe, plan, art: JAHRE.map((_, n) => (hr(n) ? "fc" : "ist")),
      fmt: t1, auswahl: S.jahr, saeule: 30, id: "jahre", onClick: n => { S.jahr = S.jahr === n ? null : n; zeichnen(); },
      tooltip: n => [`${tn} – ${zeitName()} ${JAHRE[n]} (${istName(n)})`, `${t1(reihe[n])} Tage` + (plan[n] != null ? ` · Plan ${t1(plan[n])}` : ""),
        n > 0 ? `Vorjahr ${t1(reihe[n - 1])} · ΔVJ ${delta(reihe[n] - reihe[n - 1], 1)}` : "", "Klick wählt das Jahr"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-c2c", versatz: [-100, 0], regel: "SAY – Botschaft vermitteln", titel: "Abweichung und Treiber im Satz",
        text: "Die Botschaft nennt den Zyklus, die Abweichung zum Plan und den größten Treiber – berechnet aus den Daten. Das Original zeigte nur Balken in drei Farben." },
      { nr: 2, ziel: "c2c-kreditorenziel", anker: "links", versatz: [190, -14], regel: "UNIFY – Semantische Notation", titel: "Wirkung je Bestandteil",
        text: "Längere Debitorenziele und Umschlagszeiten verlängern den Zyklus (rot), ein längeres Kreditorenziel verkürzt ihn (blaugrün). Ist anthrazit, Plan als Rahmen, Vorjahr hellgrau – im Original war der Plan blau und das Vorjahr hellgrau ohne Unterschied zur Gitterlinie." },
      { nr: 3, ziel: "c2c-cash_to_cash", anker: "links", versatz: [190, -14], regel: "STRUCTURE – Inhalte ordnen", titel: "Rechenfolge statt umgekehrter Liste",
        text: "Die Bestandteile stehen in der Reihenfolge der Formel, der Zyklus als Summe darunter. Im Original stand der Cash-to-Cash-Cycle oben und das Debitorenziel unten (umgekehrte Kategorienreihenfolge)." },
      { nr: 4, ziel: "v-herleitung", versatz: [-60, 0], regel: "CHECK – Visuelle Integrität", titel: "Nachrechenbar aus dem Modell",
        text: "Die Herleitung zeigt Ø Bestand, Bezugsgröße und Kalendertage; 39,6 + 21,1 + 33,4 − 37,5 = 56,6 Tage wie im Working-Capital-Management und im Start-Cockpit. Die Originalwerte (145 Tage, Debitorenziel 89 Tage) passten nicht zu den übrigen Seiten." },
      { nr: 5, ziel: "v-jahre", versatz: [-60, 0], regel: "CONDENSE – Informationsdichte", titel: "Zeitreihe zur gewählten Kennzahl",
        text: "Unten rechts steht die gewählte Kennzahl 2024–2027 – ohne Auswahl der Zyklus. Ein Klick auf ein Jahr zeigt links dessen Werte." },
      { nr: 6, ziel: "h-links", versatz: [30, -4], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Verweise statt Schaltflächen",
        text: "Die vier schattierten Schaltflächen des Originals werden zu einer Zeile mit Verweisen auf die Detailseiten; Gitternetz, Achse und Legende unter dem Diagramm entfallen." },
      { nr: 7, ziel: "c2c-kopf", versatz: [-160, -6], regel: "EXPRESS – Passende Darstellung", titel: "Balken mit Abweichungen als Zahl",
        text: "Je Kennzahl drei Balken (Plan, Ist, Vorjahr) mit direkter Beschriftung; rechts ΔPL und ΔVJ als Zahl in der Farbe ihrer Wirkung." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Kennzahlentabelle (Zeitraum, Jahr, Szenario, Kennzahl, Tage, Ø Bestand, Bezugsgröße, Kalendertage) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-880, 0], titel: "Datenschnitt Zeitraum", visual: "Datenschnitt (Kachel, Einfachauswahl)", felder: "Zeitraum: Januar–Juni, Gesamtjahr" },
      { id: "B", ziel: "v-c2c", versatz: [-100, 0], titel: "Bestandteile und Zyklus", visual: "Gruppiertes Balkendiagramm",
        felder: "Y: Kennzahl (Sortierung nach Folge); Werte: Plan, Ist, Vorjahr", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Vorjahr #C9C9C9; Datenbeschriftung an; Achse und Gitter aus",
        hinweis: "ΔPL und ΔVJ als Tabelle rechts daneben mit bedingter Schriftfarbe nach Wirkungsrichtung (Kreditorenziel +1, sonst −1)." },
      { id: "C", ziel: "v-herleitung", versatz: [-60, 0], titel: "Herleitung", visual: "Tabelle",
        felder: "Kennzahl, Ø Bestand = AVERAGEX(Monatsenden, Bestand), Bezugsgröße, Tage = DIVIDE(Ø Bestand, Bezugsgröße) × Kalendertage" },
      { id: "D", ziel: "v-jahre", versatz: [-60, 0], titel: "Zeitreihe", visual: "Gruppiertes Säulendiagramm", felder: "X: Jahr; Werte: Plan, Ist/Hochrechnung; Kennzahl über die Auswahl im Balkendiagramm gefiltert",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Hochrechnung #8F8F8F" },
    ],
    theme: DK.thema(),
    csv: { name: "cash_to_cash_daten.csv", text: () => {
      const z = ["Zeitraum;Jahr;Szenario;Kennzahl;Tage;Bestand_TEUR;Bezugsgroesse_TEUR;Kalendertage"], f = v => String(v).replace(".", ",");
      [["h1", "Januar–Juni"], ["jahr", "Gesamtjahr"]].forEach(([per, name]) => ["ist", "plan"].forEach(sk => DATA[per][sk].forEach((s, n) => {
        if (!s) return;
        const art = sk === "plan" ? "Plan" : (per === "jahr" && n === 3 ? "Hochrechnung" : "Ist");
        TEILE.forEach(t => z.push([name, JAHRE[n], art, t.n, f(s.werte[t.k]), t.k === "cash_to_cash" ? "" : f(s.herleitung[t.k][0]), t.k === "cash_to_cash" ? "" : f(s.herleitung[t.k][1]), s.tage].join(";")));
      })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const s = D().ist[j()];
      return [
        { titel: `Cash-to-Cash-Cycle ${zeitName()} ${JAHRE[j()]} (Tage)`, kopf: ["Kennzahl", istName(j()), "Plan", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: werte().map(z => [z.n, t1(z.ist), z.plan == null ? "–" : t1(z.plan), z.vj == null ? "–" : t1(z.vj), dTxt(z, z.plan)[0], dTxt(z, z.vj)[0]]) },
        { titel: `Herleitung (${s.tage} Kalendertage)`, kopf: ["Kennzahl", "Ø Bestand (Mio. €)", "Bezugsgröße (Mio. €)", "Tage"],
          zeilen: TEILE.slice(0, 4).map(t => [t.n, mio(s.herleitung[t.k][0]), mio(s.herleitung[t.k][1]), t1(s.werte[t.k])]) },
      ];
    },
  });
  zeichnen();
})();
