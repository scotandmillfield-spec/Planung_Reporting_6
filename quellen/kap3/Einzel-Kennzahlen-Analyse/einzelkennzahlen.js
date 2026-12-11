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
/* Abb. 3.96 „Einzel-Kennzahlen-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Eine wählbare Kennzahl der DB-Rechnung (Gesamtleistung, Umsatz, Rohertrag, DB I–III, Betriebsergebnis) je Business
   Unit: oben Januar–Juni kumuliert und Gesamtjahr (Hochrechnung) als Bullet-Charts gegen Plan und Vorjahr, darunter die
   Entwicklung je Monat 2027, kumuliert und 2024–2027. Datenschnitte Kennzahl und Business Unit; Klick auf Monat, Jahr oder
   Bullet-Zeile hebt hervor, Esc hebt auf. Daten: einzelkennzahlen.json (Cockpit-Basismodell, Summen = Start-Cockpit). */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el } = DK;
  const BU = DATA.bu, IST = DATA.ist, PLAN = DATA.plan;
  const KZ = Object.fromEntries(DATA.kennzahlen.map(([k, n, b]) => [k, { n, bu: b }]));
  const S = { kz: "gesamtleistung", bu: "alle", auswahl: null };     // auswahl: {typ: "monat" | "jahr" | "bullet", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const mio = v => zahl(v / 1000, 1), pc = v => zahl(v, 1) + NBSP + "%";
  const nurUnternehmen = () => !KZ[S.kz].bu;
  const einheiten = () => (S.bu === "alle" || nurUnternehmen() ? [0, 1, 2, 3, 4, 5, 6] : [+S.bu]);
  const wer = () => (S.bu === "alle" || nurUnternehmen() ? "Unternehmen" : BU[+S.bu]);
  const wert = (Q, m) => einheiten().reduce((s, b) => s + Q[S.kz][b][m], 0);
  const summe = (Q, m0, n) => Array.from({ length: n }, (_, i) => wert(Q, m0 + i)).reduce((a, b) => a + b, 0);
  const sel = typ => (S.auswahl && S.auswahl.typ === typ ? S.auswahl.key : null);

  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Unternehmen · Januar–Juni 2027" });
  DK.schnitt(L.filter, "Kennzahl", "dropdown", { optionen: DATA.kennzahlen.map(([k, n]) => [k, n]), wert: S.kz, breite: 290,
    onChange: w => { S.kz = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Business Unit", "dropdown", { optionen: [["alle", "Alle (Unternehmen)"], ...BU.slice(0, 6).map((n, i) => [String(i), n])], wert: S.bu, breite: 250,
    onChange: w => { S.bu = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Hinweis");
  const infoText = el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "");
  const bBul = DK.box("v-bullet", 16, 130, 992, 150);
  DK.haarlinie(288);
  const CW = 317;
  const bMon = DK.box("v-monat", 16, 296, CW, 346), bKum = DK.box("v-kum", 16 + CW + 20.5, 296, CW, 346), bJahr = DK.box("v-jahre", 16 + 2 * (CW + 20.5), 296, CW, 346);

  function zeichnen() {
    const n = KZ[S.kz].n;
    L.kopfNeu({ untertitel: `${n} · ${wer()} · Januar–Juni 2027` });
    infoText.textContent = nurUnternehmen() ? `${n} nur für das Unternehmen (zentrale Kosten ohne Business Unit)` : "Mio. €; Gesamtjahr = Ist Januar–Juni + Forecast";
    // Bullet-Charts
    const kum = { ist: summe(IST, 36, 6), plan: summe(PLAN, 36, 6), vj: summe(IST, 24, 6) };
    const jahr = { ist: summe(IST, 36, 12), plan: summe(PLAN, 36, 12), vj: summe(IST, 24, 12) };
    const dp = (a, b) => (a - b) / Math.abs(b) * 100;
    const b = sel("bullet");
    const botschaft = b === "jahr"
      ? `Hochrechnung ${mio(jahr.ist)} Mio. €: ${delta(dp(jahr.ist, jahr.plan), 1, NBSP + "%")} zum Plan, ${delta(dp(jahr.ist, jahr.vj), 1, NBSP + "%")} zum Vorjahr`
      : `${n} Januar–Juni ${mio(kum.ist)} Mio. €: ${delta(dp(kum.ist, kum.plan), 1, NBSP + "%")} zum Plan, ${delta(dp(kum.ist, kum.vj), 1, NBSP + "%")} zum Vorjahr – Hochrechnung ${mio(jahr.ist)} Mio. € (Plan ${mio(jahr.plan)})`;
    let v = DK.visual(bBul, { titel: `${n}, ${wer()}`, einheit: "Mio. €", botschaft: LB.passt([botschaft, botschaft.split(" – ")[0]], 992) });
    RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, labelBreite: 230, spalten: [["Ist", 84], ["ΔPL", 104], ["ΔVJ", 104]], auswahl: b,
      onClick: k => waehlen("bullet", k),
      zeilen: [{ key: "kum", label: "Januar–Juni 2027", einheit: "kumuliert, Ist", ...kum, fmt: mio, richtung: 1, hinweis: "Vorjahr: Januar–Juni 2026" },
               { key: "jahr", label: "Gesamtjahr 2027", einheit: "Hochrechnung (Ist + Forecast)", ...jahr, fmt: mio, richtung: 1, hinweis: "Vorjahr: Ist 2026" }] });
    // Monate 2027
    const r1 = x => Math.round(x / 100) / 10;      // T€ → Mio. € mit einer Nachkommastelle
    const mi = Array.from({ length: 12 }, (_, i) => wert(IST, 36 + i)), mp = Array.from({ length: 12 }, (_, i) => wert(PLAN, 36 + i)),
          mv = Array.from({ length: 12 }, (_, i) => wert(IST, 24 + i));
    const kumu = w => w.reduce((o, x) => (o.push((o.length ? o[o.length - 1] : 0) + x), o), []);
    const fmt = x => zahl(x, 1), m = sel("monat");
    const tip = (a, p, w, t) => i => [`${n}${t} – ${RAHMEN.monat(i)} 2027 (${i <= 5 ? "Ist" : "Forecast"}), ${wer()}`,
      `${fmt(a[i])} Mio. € · Plan ${fmt(p[i])} · Vorjahr ${fmt(w[i])}`, `ΔPL ${delta(a[i] - p[i], 1)} · ΔVJ ${delta(a[i] - w[i], 1)}`, "Klick hebt den Monat hervor"];
    const A = mi.map(r1), P = mp.map(r1), V = mv.map(r1);
    const mm = m == null ? 5 : m;
    v = DK.visual(bMon, { titel: "Je Monat 2027", einheit: "Mio. €",
      botschaft: LB.passt([`${RAHMEN.monat(mm)}: ${fmt(A[mm])} (Plan ${fmt(P[mm])}, Vorjahr ${fmt(V[mm])})`, `${RAHMEN.monat(mm)}: ${fmt(A[mm])} (Plan ${fmt(P[mm])})`], CW) });
    LB.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ist: A, plan: P, vj: V, fmt, etiketten: [mm], fett: mm, auswahl: m, id: "mon",
      onClick: i => waehlen("monat", i), tooltip: tip(A, P, V, "") });
    const KA = kumu(mi).map(r1), KP = kumu(mp).map(r1), KV = kumu(mv).map(r1);
    v = DK.visual(bKum, { titel: "Kumuliert 2027", einheit: "Mio. €",
      botschaft: LB.passt([m == null ? `Dezember: ${fmt(KA[11])} (Plan ${fmt(KP[11])})` : `Bis ${RAHMEN.monat(m)}: ${fmt(KA[m])} (Plan ${fmt(KP[m])})`], CW) });
    LB.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ist: KA, plan: KP, vj: KV, fmt, etiketten: m == null ? [5, 11] : [m], fett: mm, auswahl: m, id: "kum",
      onClick: i => waehlen("monat", i), tooltip: tip(KA, KP, KV, " kumuliert") });
    // Jahre 2024–2027
    const J = [0, 1, 2, 3].map(j => r1(summe(IST, 12 * j, 12))), JP = [0, 1, 2, 3].map(j => r1(summe(PLAN, 12 * j, 12)));
    const js = sel("jahr"), jj = js == null ? 3 : js;
    v = DK.visual(bJahr, { titel: "Je Jahr 2024–2027", einheit: "Mio. €",
      botschaft: LB.passt([`${2024 + jj}${jj === 3 ? " (HR)" : ""}: ${fmt(J[jj])}, Plan ${fmt(JP[jj])}` + (jj ? `, Vorjahr ${fmt(J[jj - 1])}` : ""), `${2024 + jj}: ${fmt(J[jj])} (Plan ${fmt(JP[jj])})`], CW) });
    LB.jahre(v.flaeche, { breite: v.breite, hoehe: v.hoehe, labels: ["2024", "2025", "2026", "2027"], werte: J, plan: JP, art: ["ist", "ist", "ist", "fc"], fmt,
      auswahl: js, saeule: 24, id: "jahre", onClick: i => waehlen("jahr", i),
      tooltip: i => [`${n} ${2024 + i}${i === 3 ? " (Hochrechnung)" : ""}, ${wer()}`, `${fmt(J[i])} Mio. € · Plan ${fmt(JP[i])} · ΔPL ${delta(J[i] - JP[i], 1)}`,
        i ? `Vorjahr ${fmt(J[i - 1])} · ΔVJ ${delta(J[i] - J[i - 1], 1)}` : "", "Klick hebt das Jahr hervor"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-bullet", versatz: [-300, 0], regel: "SAY – Botschaft vermitteln", titel: "Abweichungen in einem Satz",
        text: "Die Botschaft nennt Ist, Abweichung zu Plan und Vorjahr und die Hochrechnung – für jede Kennzahl und Business Unit berechnet. Im Original stand nur die Zahl in Rot." },
      { nr: 2, ziel: "bu-kum", anker: "links", versatz: [230, -10], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts wie im Start-Cockpit",
        text: "Januar–Juni und Gesamtjahr als Bullet-Charts (Ist schmal, Vorjahr breit grau, Plan als Strich) mit Ist und Abweichungen als Zahl. Im Original lag eine rote Linie über dem Balken, die Achse begann bei 120." },
      { nr: 3, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Szenarien einheitlich",
        text: "Ist anthrazit, Forecast grau, Plan als Rahmen, Vorjahr als Strich – in allen drei Diagrammen gleich. Das Original nutzte Säulen für Vorjahr und Ist, Linien für Plan und Forecast und Gelb für die Vorschau." },
      { nr: 4, ziel: "v-jahre", versatz: [-60, 0], regel: "CHECK – Visuelle Integrität", titel: "Achse ab null, durchgehende Jahre",
        text: "Die Jahresreihe 2024–2027 beginnt bei null und hat keine Lücke. Im Original begann die Achse bei 230 und sprang von 2017 auf 2025; die Gesamtleistung von 132 Mio. € im Halbjahr passte nicht zu 279 Mio. € im Jahr – hier 132,0 und 253,9 Mio. € wie im Start-Cockpit." },
      { nr: 5, ziel: "v-kum", versatz: [-60, 0], regel: "CONDENSE – Informationsdichte", titel: "Drei Zeitachsen nebeneinander",
        text: "Monat, kumuliert und Jahr stehen in gleich großen Diagrammen nebeneinander; die Tabelle des Originals (kumuliert, Year-to-end) ist in den Bullet-Charts aufgegangen." },
      { nr: 6, ziel: "filter", versatz: [-900, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Kennzahl und Business Unit wählen",
        text: "Die Datenschnitte wählen die Kennzahl der DB-Rechnung und die Business Unit; das Betriebsergebnis gibt es nur für das Unternehmen, weil zentrale Kosten keiner Business Unit zugeordnet sind." },
      { nr: 7, ziel: "v-monat", versatz: [-60, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gitter und Mehrfachlegenden",
        text: "Gitternetz, Achsen, Legenden je Diagramm und die kumulierte Ist-Säule, die im Original ab Juli konstant stehen blieb, entfallen; ab Juli zeigt die Säule den Forecast." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle DB-Rechnung (Monat, Szenario, Business Unit, Kennzahl, Wert) wie in der CSV-Datei; Kennzahl als Dimension für den Datenschnitt.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-900, 0], titel: "Datenschnitte Kennzahl und Business Unit", visual: "Zwei Datenschnitte (Dropdown, Einfachauswahl)", felder: "Kennzahl; Business Unit" },
      { id: "B", ziel: "v-bullet", versatz: [-300, 0], titel: "Bullet-Charts", visual: "Gruppiertes Balkendiagramm mit Fehlerbalken (oder zertifiziertes Visual „Bullet Chart“)",
        felder: "Zeilen: Januar–Juni, Gesamtjahr; Werte: Vorjahr (breit #C9C9C9), Ist (schmal #3A3F44), Plan als Fehlerbalken; Tabelle rechts: Ist, ΔPL, ΔVJ",
        format: "Abweichungen mit bedingter Schriftfarbe #00806B / #C62828" },
      { id: "C", ziel: "v-monat", versatz: [-60, 0], titel: "Je Monat und kumuliert", visual: "Zwei gruppierte Säulendiagramme mit Linie",
        felder: "X: Monat; Säulen: Plan, Ist/Forecast; Linie: Vorjahr (nur Markierungen); kumuliert mit TOTALYTD", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F" },
      { id: "D", ziel: "v-jahre", versatz: [-60, 0], titel: "Je Jahr", visual: "Gruppiertes Säulendiagramm", felder: "X: Jahr; Werte: Plan, Ist/Hochrechnung", format: "wie C; Y-Achse ab 0" },
    ],
    theme: DK.thema(),
    csv: { name: "einzel_kennzahlen_daten.csv", text: () => {
      const z = ["Jahr;Monat;Szenario;Einheit;Kennzahl;Wert_TEUR"], f = v => String(v).replace(".", ",");
      DATA.kennzahlen.forEach(([k, n]) => BU.forEach((bn, b) => IST[k][b].forEach((x, m) => {
        z.push([2024 + Math.floor(m / 12), m % 12 + 1, m < 42 ? "Ist" : "Forecast", bn, n, f(x)].join(";"));
        z.push([2024 + Math.floor(m / 12), m % 12 + 1, "Plan", bn, n, f(PLAN[k][b][m])].join(";"));
      })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const n = KZ[S.kz].n, f = x => mio(x);
      return [
        { titel: `${n}, ${wer()} (Mio. €)`, kopf: ["Zeitraum", "Ist", "Plan", "Vorjahr"],
          zeilen: [["Januar–Juni 2027", f(summe(IST, 36, 6)), f(summe(PLAN, 36, 6)), f(summe(IST, 24, 6))],
                   ["Gesamtjahr 2027 (HR)", f(summe(IST, 36, 12)), f(summe(PLAN, 36, 12)), f(summe(IST, 24, 12))]] },
        { titel: `${n} je Monat 2027 (Mio. €)`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: LB.MON.map((mo, i) => [mo + (i > 5 ? " (FC)" : ""), f(wert(IST, 36 + i)), f(wert(PLAN, 36 + i)), f(wert(IST, 24 + i))]) },
        { titel: `${n} je Jahr (Mio. €)`, kopf: ["Jahr", "Ist/HR", "Plan"],
          zeilen: [0, 1, 2, 3].map(j => [String(2024 + j) + (j === 3 ? " (HR)" : ""), f(summe(IST, 12 * j, 12)), f(summe(PLAN, 12 * j, 12))]) },
      ];
    },
  });
  zeichnen();
})();
