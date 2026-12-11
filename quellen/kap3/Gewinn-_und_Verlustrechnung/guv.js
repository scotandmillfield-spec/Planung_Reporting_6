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
/* Abb. 3.95 „Gewinn- und Verlustrechnung“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links die GuV (Gesamtkostenverfahren) vom Umsatz bis zum Jahresüberschuss mit Ist, Plan, Vorjahr und den
   Abweichungen als Balken nach Wirkung; Aufwendungen stehen mit negativem Vorzeichen, jede Summe folgt aus ihren
   Zeilen. Rechts die gewählte Zeile je Monat und kumuliert (Ist, Forecast, Plan, Vorjahr); ohne Auswahl die
   Gesamtleistung. Datenschnitt Zeitraum: Juni, Januar–Juni, Gesamtjahr (Hochrechnung). Klick auf eine Zeile oder
   einen Monat hebt hervor, Esc hebt auf. Daten: guv.json (Cockpit-Basismodell, abgestimmt gerundet). */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el } = DK;
  const SCHEMA = DATA.schema, Z = DATA.zeitraum, R = DATA.reihen;
  const NAME = Object.fromEntries(SCHEMA.map(([k, n]) => [k, n]));
  const KURZ = { sonstige_aufwendungen: "Sonst. betr. Aufwendungen", steuern_ee: "Ertragsteuern", erloesschmaelerungen: "Erlösschmälerungen",
                 materialaufwand_rhb: "Aufwand RHB", sonstige_ertraege: "Sonst. betr. Erträge", aktivierte_eigenleistung: "Akt. Eigenleistungen",
                 bezogene_leistungen: "Bezogene Leistungen" };
  const kurz = k => KURZ[k] || NAME[k];
  // Bezeichnungen in der Tabelle (sonst gekürzt); CSV und Tooltip nennen die vollen Namen
  const TABNAME = { erloesschmaelerungen: "Erlösschmälerungen", sonstige_aufwendungen: "Sonstige betr. Aufwendungen",
                    steuern_ee: "Ertragsteuern" };
  const ZR = { monat: "Juni 2027", kum: "Januar–Juni 2027", jahr: "Gesamtjahr 2027" };
  const S = { zr: "kum", auswahl: null };        // auswahl: {typ: "zeile" | "monat", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const f1 = v => zahl(v, 1), r1 = v => Math.round(v * 10) / 10;
  const zeile = () => (S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : "gesamtleistung");
  const istName = () => (S.zr === "jahr" ? "Hochrechnung" : "Ist");
  // Kumuliert aus den ungerundeten Monatswerten; Juni und Dezember zeigen exakt die Werte der Tabelle
  const kum = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []).map(r1);
  const mitTabelle = (reihe, k, sk, stellen) => { const r = reihe.slice(); stellen.forEach(([i, zr]) => { r[i] = Z[zr][sk][k]; }); return r; };

  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Unternehmen · Januar–Juni 2027" });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["monat", "Juni"], ["kum", "Januar–Juni"], ["jahr", "Gesamtjahr"]], wert: S.zr,
    onChange: w => { S.zr = w; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Darstellung");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Mio. €, Aufwendungen negativ; Gesamtjahr = Ist Januar–Juni + Forecast");
  const TB = 604, CB = 362;
  const bTab = DK.box("v-guv", 16, 130, TB, 512);
  const bMon = DK.box("v-monat", 1008 - CB, 130, CB, 248);
  DK.haarlinie(386, 1008 - CB, 16);
  const bKum = DK.box("v-kum", 1008 - CB, 394, CB, 248);

  function zeilen() {
    const z = Z[S.zr];
    return SCHEMA.map(([key, label, art]) => ({ key, label: TABNAME[key] || label, voll: label, art,
      werte: { ist: z.ist[key], plan: z.plan[key], vj: z.vj[key], dpl: r1(z.ist[key] - z.plan[key]), dvj: r1(z.ist[key] - z.vj[key]) } }));
  }
  function botschaftTab(zl) {
    const m = Object.fromEntries(zl.map(z => [z.key, z]));
    if (S.auswahl && S.auswahl.typ === "zeile") {
      const w = m[S.auswahl.key].werte;
      return LB.passt([`${NAME[S.auswahl.key]}: ${f1(w.ist)} Mio. €, ${delta(w.dpl, 1)} zum Plan und ${delta(w.dvj, 1)} zum Vorjahr`,
                       `${kurz(S.auswahl.key)}: ${f1(w.ist)} Mio. €, ${delta(w.dpl, 1)} zum Plan`], TB);
    }
    const be = m.betriebsergebnis.werte;
    const pos = zl.filter(z => z.art === "p").sort((a, b) => a.werte.dpl - b.werte.dpl)[0];
    return LB.passt([`Betriebsergebnis ${f1(be.ist)} Mio. € (${delta(be.dpl, 1)} zum Plan) – größte Planabweichung: ${pos.label} ${delta(pos.werte.dpl, 1)}`,
                     `Betriebsergebnis ${f1(be.ist)} Mio. € (${delta(be.dpl, 1)} zum Plan) – vor allem ${kurz(pos.key)} ${delta(pos.werte.dpl, 1)}`,
                     `Betriebsergebnis ${f1(be.ist)} Mio. €, ${delta(be.dpl, 1)} zum Plan`], TB);
  }
  const monatsTip = (k, ist, plan, vj) => i => [`${NAME[k]} – ${RAHMEN.monat(i)} 2027 (${i <= 5 ? "Ist" : "Forecast"})`,
    `${f1(ist[i])} Mio. € · Plan ${f1(plan[i])} · Vorjahr ${f1(vj[i])}`, `ΔPL ${delta(ist[i] - plan[i], 1)} · ΔVJ ${delta(ist[i] - vj[i], 1)}`, "Klick hebt den Monat hervor"];

  function zeichnen() {
    L.kopfNeu({ untertitel: `Unternehmen · ${ZR[S.zr]}${S.zr === "jahr" ? " (Hochrechnung)" : ""}` });
    const zl = zeilen(), k = zeile();
    let v = DK.visual(bTab, { titel: `Gewinn- und Verlustrechnung ${ZR[S.zr]}`, einheit: "Mio. €", botschaft: botschaftTab(zl) });
    LB.tabelle(v.flaeche, { zeilenhoehe: 21, auswahl: S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : null,
      onClick: key => waehlen("zeile", key),
      spalten: [{ titel: "", breite: 216 }, { key: "ist", titel: S.zr === "jahr" ? "HR" : "Ist", breite: 56, fmt: f1, id: "sp-ist" },
                { key: "plan", titel: "Plan", breite: 56, fmt: f1 }, { key: "vj", titel: "Vorjahr", breite: 62, fmt: f1 },
                { key: "dpl", titel: "ΔPL", breite: 107, typ: "delta", skala: "d", id: "sp-dpl" }, { key: "dvj", titel: "ΔVJ", breite: 107, typ: "delta", skala: "d" }],
      zeilen: zl,
      tooltip: z => [z.voll + ", " + ZR[S.zr], `${istName()} ${f1(z.werte.ist)} · Plan ${f1(z.werte.plan)} · Vorjahr ${f1(z.werte.vj)} Mio. €`,
        `ΔPL ${delta(z.werte.dpl, 1)} · ΔVJ ${delta(z.werte.dvj, 1)}`,
        `${zahl(Math.abs(z.werte.ist) / Z[S.zr].ist.gesamtleistung * 100, 1)}${NBSP}% der Gesamtleistung`, "Klick zeigt die Zeile je Monat"] });
    const [ist, plan, vj] = ["ist", "plan", "vj"].map(sk => mitTabelle(R[sk][k].map(r1), k, sk, [[5, "monat"]]));
    const mi = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : null, m = mi == null ? 5 : mi;
    v = DK.visual(bMon, { titel: `${kurz(k)} je Monat`, einheit: "Mio. €",
      botschaft: LB.passt([`${RAHMEN.monat(m)}: ${f1(ist[m])} Mio. € – Plan ${f1(plan[m])}, Vorjahr ${f1(vj[m])}`, `${RAHMEN.monat(m)}: ${f1(ist[m])} (Plan ${f1(plan[m])})`], CB) });
    LB.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ist, plan, vj, fmt: f1, etiketten: [5, 11], fett: 5, auswahl: mi, id: "mon",
      onClick: i => waehlen("monat", i), tooltip: monatsTip(k, ist, plan, vj) });
    const [ki, kp, kv] = ["ist", "plan", "vj"].map(sk => mitTabelle(kum(R[sk][k]), k, sk, [[5, "kum"], [11, "jahr"]]));
    v = DK.visual(bKum, { titel: `${kurz(k)} kumuliert`, einheit: "Mio. €",
      botschaft: mi == null
        ? LB.passt([`Hochrechnung Jahr ${f1(ki[11])} Mio. € – Plan ${f1(kp[11])}, Vorjahr ${f1(kv[11])}`, `Hochrechnung ${f1(ki[11])} (Plan ${f1(kp[11])})`], CB)
        : LB.passt([`Januar–${RAHMEN.monat(m)}: ${f1(ki[m])} Mio. € – Plan ${f1(kp[m])}, Vorjahr ${f1(kv[m])}`, `Bis ${RAHMEN.monat(m)}: ${f1(ki[m])} (Plan ${f1(kp[m])})`], CB) });
    LB.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ist: ki, plan: kp, vj: kv, fmt: f1, etiketten: [5, 11], fett: 5, auswahl: mi, id: "kum",
      onClick: i => waehlen("monat", i), tooltip: monatsTip(k, ki, kp, kv) });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-guv", versatz: [-60, 0], regel: "SAY – Botschaft vermitteln", titel: "Ergebnis und größte Abweichung im Satz",
        text: "Über der Tabelle steht das Betriebsergebnis mit seiner Planabweichung und der Position, die am stärksten dazu beiträgt – berechnet aus den Daten und abhängig vom Zeitraum. Das Original zeigte nur Zahlen und Farbflächen." },
      { nr: 2, ziel: "sp-dpl", versatz: [0, -2], regel: "UNIFY – Semantische Notation", titel: "Abweichungen nach Wirkung",
        text: "Aufwendungen stehen mit Minus; damit ist jede negative Abweichung ungünstig (rot) und jede positive günstig (blaugrün). Im Original war weniger Aufwand rot markiert, und die Spalte „PL %“ lief als Rot-Gelb-Grün-Skala." },
      { nr: 3, ziel: "v-guv", anker: "links", versatz: [170, 250], regel: "CHECK – Visuelle Integrität", titel: "Summen gehen auf",
        text: "Jede Summenzeile folgt aus den Zeilen darüber; gerundet wird abgestimmt (höchstens 0,1 Mio. € an einer Einzelposition). Umsatz 128,0 und Gesamtleistung 132,0 Mio. € sind die Werte des Start-Cockpits. Im Original standen 2 Mio. € Steuern einem Ergebnis von 226 Mio. € gegenüber." },
      { nr: 4, ziel: "v-monat", versatz: [-20, 0], regel: "EXPRESS – Passende Darstellung", titel: "Säulen je Monat, Plan als Rahmen",
        text: "Ist anthrazit, Forecast grau, Plan als Rahmen daneben, Vorjahr als Strich. Das Original legte Plan und Forecast als Linien über Säulen und ließ die kumulierte Ist-Säule ab Juli stehen." },
      { nr: 5, ziel: "sp-ist", anker: "links", versatz: [0, -2], regel: "CONDENSE – Informationsdichte", titel: "Eine Tabelle, wählbare Zeile",
        text: "Die Tabelle trägt Ist, Plan, Vorjahr und beide Abweichungen. Ein Klick auf eine Zeile zeigt sie rechts je Monat und kumuliert – das Original konnte nur die Gesamtleistung zeigen. Der Anteil an der Gesamtleistung steht im Tooltip." },
      { nr: 6, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel, Gitter und Füllfarben",
        text: "Stempel, Firmenname, Gitternetz, Achsen, Zellfüllungen und die Spalten mit doppelter Information (Abweichung absolut, in % und als Zielerreichung) entfallen." },
      { nr: 7, ziel: "filter", versatz: [-360, 8], regel: "STRUCTURE – Inhalte ordnen", titel: "Stufen der Ergebnisrechnung",
        text: "Fett gesetzte Zwischensummen gliedern die Rechnung: Gesamtleistung, Rohergebnis, Betriebsergebnis, Ergebnis vor und nach Steuern, Jahresüberschuss. Der Datenschnitt stellt Monat, kumulierten Zeitraum und Hochrechnung des Jahres nebeneinander zur Wahl." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle GuV (Monat, Szenario, Position, Betrag) und Dimension Position mit Sortierfolge, Vorzeichen und Summenkennzeichen.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-360, 8], titel: "Datenschnitt Zeitraum", visual: "Datenschnitt (Kachel, Einfachauswahl)", felder: "Zeitraum: Juni, Januar–Juni, Gesamtjahr",
        hinweis: "Über eine Berechnungsgruppe oder eine getrennte Zeitraumtabelle, die die Measures umschaltet (Monat, YTD, Ist + Forecast)." },
      { id: "B", ziel: "v-guv", versatz: [-60, 0], titel: "GuV als Matrix", visual: "Matrix",
        felder: "Zeilen: Position (sortiert nach Folge); Werte: Ist, Plan, Vorjahr, ΔPL, ΔVJ", format: "ΔPL und ΔVJ mit Datenbalken (positiv #00806B, negativ #C62828, Achse Mitte); Summenzeilen über bedingte Formatierung fett",
        hinweis: "Zwischensummen als Measure mit SWITCH über die Position (laufende Summe bis zur Zeile) oder im Modell vorberechnet." },
      { id: "C", ziel: "v-monat", versatz: [-20, 0], titel: "Zeile je Monat", visual: "Gruppiertes Säulendiagramm mit Linie",
        felder: "X: Monat; Säulen: Plan, Ist/Forecast; Linie: Vorjahr (nur Markierungen)", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Monat ≤ Stichtag)",
        hinweis: "Die Matrix filtert das Diagramm über die Position (Interaktion „Filter“); ohne Auswahl Standardposition Gesamtleistung über ein Measure." },
      { id: "D", ziel: "v-kum", versatz: [-20, 0], titel: "Zeile kumuliert", visual: "Gruppiertes Säulendiagramm mit Linie", felder: "wie C, Measures mit TOTALYTD",
        format: "wie C" },
    ],
    theme: DK.thema(),
    csv: { name: "guv_daten.csv", text: () => {
      const z = ["Zeitraum;Position;Ist_bzw_Hochrechnung_Mio_EUR;Plan_Mio_EUR;Vorjahr_Mio_EUR"], f = v => String(v).replace(".", ",");
      Object.keys(ZR).forEach(zr => SCHEMA.forEach(([k, n]) => z.push([ZR[zr], n, f(Z[zr].ist[k]), f(Z[zr].plan[k]), f(Z[zr].vj[k])].join(";"))));
      SCHEMA.forEach(([k, n]) => LB.MON.forEach((mo, i) => z.push([`${mo} 2027 (${i <= 5 ? "Ist" : "Forecast"})`, n, f(R.ist[k][i]), f(R.plan[k][i]), f(R.vj[k][i])].join(";"))));
      return z.join("\r\n"); } },
    tabellen: () => {
      const k = zeile();
      return [
        { titel: `Gewinn- und Verlustrechnung ${ZR[S.zr]} (Mio. €)`, kopf: ["Position", istName(), "Plan", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: zeilen().map(z => [z.label, f1(z.werte.ist), f1(z.werte.plan), f1(z.werte.vj), delta(z.werte.dpl, 1), delta(z.werte.dvj, 1)]) },
        { titel: `${NAME[k]} je Monat 2027 (Mio. €)`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: LB.MON.map((mo, i) => [mo + (i <= 5 ? "" : " (FC)"), f1(R.ist[k][i]), f1(R.plan[k][i]), f1(R.vj[k][i])]) },
      ];
    },
  });
  zeichnen();
})();
