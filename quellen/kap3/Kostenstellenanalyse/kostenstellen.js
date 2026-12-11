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
/* Abb. 3.89 „Kostenstellenanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Kostenstellenbericht des Vertriebs (4100 Vertriebsinnendienst, 4200 Außendienst, 4300 Marketing): links Kostenarten,
   verrechnete Gemeinkosten und Über-/Unterdeckung, Maßgrößen und Kennzahlen für Juni und Januar–Juni 2027 mit Ist, Plan
   (= Soll, Vertriebskosten sind fix) und Abweichung nach Wirkung; rechts Deckungsgrad und Gesamtkosten als Bullet-Charts
   sowie die gewählte Kostenart je Monat und kumuliert (ohne Auswahl die Gesamtkosten). Datenschnitt Kostenstelle;
   Klick auf eine Zeile oder einen Monat hebt hervor, Esc hebt auf. Daten: kostenstellen.json (Cockpit-Basismodell). */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el } = DK;
  const T = DATA.tab, MO = DATA.monat, KST = DATA.kostenstellen;
  const KA = Object.fromEntries(DATA.kostenarten.map(a => [a.id, a.name]));
  const S = { sel: "alle", zeile: null, monat: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.zeile || S.monat != null)) { S.zeile = null; S.monat = null; zeichnen(); } });
  const f1 = v => zahl(v, 1), f0 = v => zahl(v, 0), r1 = v => Math.round(v * 10) / 10;
  const pz = v => zahl(v * 100, 2) + NBSP + "%";
  // Schlüssel, Bezeichnung, Art, Wirkung eines Anstiegs, Format, Faktor der Abweichung, Kostenzeile (Diagramm)
  const ZEILEN = [
    ["GH", "Gehälter", "u", -1, f1, 1, true], ["SZ", "Sozialabgaben", "u", -1, f1, 1, true],
    ["personal", "Personalkosten", "s", -1, f1, 1, true],
    ["IT", "EDV-Kosten", "p", -1, f1, 1, true], ["RK", "Reisekosten", "p", -1, f1, 1, true], ["KF", "Kfz-Kosten", "p", -1, f1, 1, true],
    ["WE", "Werbung und Messen", "p", -1, f1, 1, true], ["SO", "Sonstige Kosten", "p", -1, f1, 1, true],
    ["gesamt", "Gesamtkosten (Primärkosten)", "g", -1, f1, 1, true],
    ["verrechnet", "Verrechnete Gemeinkosten", "p", 0, f1, 1, false], ["deckung", "Über-/Unterdeckung", "s", 1, f1, 1, false],
    ["_m", "Maßgrößen", "kopf"], ["fte", "Mitarbeiter (FTE)", "p", 0, f1, 1, false], ["auftraege", "Aufträge (Anzahl)", "p", 1, f0, 1, false],
    ["hk", "HK des Absatzes (Mio. €)", "p", 0, f1, 1, false],
    ["_k", "Kennzahlen", "kopf"], ["vk_hk", "Vertriebskosten / Herstellkosten", "p", -1, pz, 100, false],
    ["vk_ma", "Vertriebskosten je FTE (T€)", "p", -1, f1, 1, false], ["vk_auftrag", "Vertriebskosten je Auftrag (€)", "p", -1, f1, 1, false],
  ];
  const DEF = Object.fromEntries(ZEILEN.map(z => [z[0], z]));
  const selName = () => (S.sel === "alle" ? "Vertrieb (4100–4300)" : (k => `${k.id} ${k.name}`)(KST.find(k => k.id === S.sel)));
  const kostKey = () => (S.zeile && DEF[S.zeile][6] ? S.zeile : "gesamt");

  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Vertrieb (4100–4300) · Juni und Januar–Juni 2027" });
  DK.schnitt(L.filter, "Kostenstelle", "dropdown", { optionen: [["alle", "Alle Vertriebskostenstellen"], ...KST.map(k => [k.id, `${k.id} ${k.name}`])],
    wert: S.sel, breite: 290, onChange: w => { S.sel = w; S.zeile = null; S.monat = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Verantwortlich");
  const infoText = el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "");
  const info2 = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info2, "Hinweis");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info2, "T€; Vertriebskosten fix, Soll = Plan");
  const TB = 640, RB = 992 - TB - 20, RX = 16 + TB + 20;
  const bTab = DK.box("v-kst", 16, 130, TB, 512);
  const bKpi = DK.box("v-deckung", RX, 130, RB, 150);
  DK.haarlinie(284, RX, 16);
  const bMon = DK.box("v-monat", RX, 288, RB, 172);
  DK.haarlinie(464, RX, 16);
  const bKum = DK.box("v-kum", RX, 470, RB, 172);

  function zeilen() {
    const t = T[S.sel];
    return ZEILEN.map(([key, label, art, ri, fmt, fak]) => {
      if (art === "kopf") return { key, label, art: "b", kopfzeile: true, fest: true, werte: {} };
      const w = {};
      ["monat", "kum"].forEach(zr => {
        const i = t[zr].ist[key], p = t[zr].plan[key];
        w[zr + "_ist"] = i; w[zr + "_plan"] = p;
        w[zr + "_d"] = i == null || p == null ? null : r1((i - p) * fak);
      });
      return { key, label, art, richtung: ri, fmt, ohneBalken: !DEF[key][6] && key !== "deckung", werte: w };
    });
  }
  function botschaftTab() {
    const t = T[S.sel].kum, d = k => t.ist[k] - t.plan[k];
    if (S.zeile) {
      const [k, n, , , fmt, fak] = DEF[S.zeile], i = t.ist[k], p = t.plan[k];
      return LB.passt([`${n}, Januar–Juni: ${fmt(i)}` + (p != null ? `, ${delta((i - p) * fak, 1)} zum Plan` : "") + (t.vj[k] != null ? `, Vorjahr ${fmt(t.vj[k])}` : "")], TB);
    }
    const top = ["GH", "SZ", "IT", "RK", "KF", "WE", "SO"].sort((a, b) => d(b) - d(a))[0];
    return LB.passt([`Januar–Juni ${f1(t.ist.gesamt)} T€, ${delta(d("gesamt"), 1)} über Plan – vor allem ${KA[top]} ${delta(d(top), 1)}; Unterdeckung ${f1(t.ist.deckung)} T€`,
                     `Januar–Juni ${f1(t.ist.gesamt)} T€, ${delta(d("gesamt"), 1)} zum Plan – vor allem ${KA[top]} ${delta(d(top), 1)}`], TB);
  }
  function reihe(sk, key) {
    const ks = S.sel === "alle" ? KST.map(k => k.id) : [S.sel];
    const arten = key === "gesamt" ? Object.keys(KA) : key === "personal" ? ["GH", "SZ"] : [key];
    return Array.from({ length: 12 }, (_, m) => ks.reduce((s, k) => s + arten.reduce((a, x) => a + MO[sk][k][x][m], 0), 0));
  }
  /* Kompakte Bullet-Charts (Ist schmal anthrazit, Vorjahr breit grau, Plan als Strich) mit Ist und ΔPL; ΔVJ im Tooltip */
  function bulletKlein(ziel, o) {
    const { sv, tw, wirkung, FARBE } = DK;
    const W = o.breite, kopfH = 18, rh = (o.hoehe - kopfH) / o.zeilen.length, lw = 104, sp = [["Ist", 70], ["ΔPL", 84]], rw = 154 + 8, bw = W - lw - rw;
    const svg = sv("svg", { width: W, height: o.hoehe, role: "img", "aria-label": "Bullet-Charts" }, ziel);
    const kopf = sv("g", { id: "bk-kopf" }, svg);
    let x0 = W - rw + 8;
    sp.forEach(([tt, w]) => { sv("text", { x: x0 + w, y: 13, "text-anchor": "end", class: "muted" }, kopf, tt); x0 += w; });
    const dTxt = (z, r) => { const d = z.prozent ? (z.ist - r) * 100 : (z.ist - r) / Math.abs(r) * 100;
      return [delta(d, 1, z.prozent ? NBSP + "%-Pkt." : NBSP + "%"), wirkung(d, z.richtung, 1)]; };
    o.zeilen.forEach((z, i) => {
      const yc = kopfH + i * rh + rh / 2, g = sv("g", { id: "bk-" + z.key }, svg);
      sv("text", { x: 0, y: yc - 8, dy: "0.35em", style: "font-weight:bold" }, g, z.label);
      sv("text", { x: 0, y: yc + 9, dy: "0.35em", class: "muted" }, g, z.einheit);
      const hi = Math.max(z.ist, z.plan, z.vj) * 1.08, sx = v => lw + v / hi * bw, bh = Math.min(22, rh * 0.6);
      sv("rect", { x: lw, y: yc - bh / 2, width: sx(z.vj) - lw, height: bh, fill: FARBE.vj }, g);
      sv("rect", { x: lw, y: yc - bh / 6, width: sx(z.ist) - lw, height: bh / 3, fill: FARBE.ist }, g);
      sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yc - bh / 2 - 3, y2: yc + bh / 2 + 3, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("line", { x1: lw, x2: lw, y1: yc - bh / 2 - 4, y2: yc + bh / 2 + 4, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      const [tp, kp] = dTxt(z, z.plan);
      sv("text", { x: W - rw + 8 + sp[0][1], y: yc, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold" }, g, z.fmt(z.ist));
      sv("text", { x: W, y: yc, dy: "0.35em", "text-anchor": "end", style: `fill:${LB.farbe(kp)}` }, g, tp);
      const hit = sv("rect", { x: 0, y: yc - rh / 2, width: W, height: rh, fill: "transparent" }, g);
      RAHMEN.tooltip(hit, () => [`${z.label}, ${z.einheit} – Januar–Juni 2027`, `Ist ${z.fmt(z.ist)} · Plan ${z.fmt(z.plan)} · Vorjahr ${z.fmt(z.vj)}`,
        `ΔPL ${tp} · ΔVJ ${dTxt(z, z.vj)[0]}`, z.hinweis]);
    });
  }
  const kum = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);

  function zeichnen() {
    const kst = KST.find(k => k.id === S.sel);
    L.kopfNeu({ untertitel: `${selName()} · Juni und Januar–Juni 2027` });
    infoText.textContent = kst ? kst.verantwortlich : KST.map(k => k.verantwortlich).join(", ");
    let v = DK.visual(bTab, { titel: `Kostenstellenbericht ${selName()}`, einheit: "T€", botschaft: botschaftTab() });
    LB.tabelle(v.flaeche, { zeilenhoehe: 20, auswahl: S.zeile, onClick: k => { S.zeile = S.zeile === k ? null : k; zeichnen(); },
      gruppen: [{ titel: "", spalten: 1 }, { titel: "Juni 2027", spalten: 3, id: "g-monat" }, { titel: "Januar–Juni 2027", spalten: 3, id: "g-kum" }],
      spalten: [{ titel: "", breite: 214 }, { key: "monat_ist", titel: "Ist", breite: 58, fmt: f1 }, { key: "monat_plan", titel: "Plan", breite: 58, fmt: f1 },
        { key: "monat_d", titel: "ΔPL", breite: 86, typ: "delta", textBreite: 44, id: "sp-dm" },
        { key: "kum_ist", titel: "Ist", breite: 66, fmt: f1 }, { key: "kum_plan", titel: "Plan", breite: 66, fmt: f1 },
        { key: "kum_d", titel: "ΔPL", breite: 92, typ: "delta", textBreite: 50, id: "sp-dk" }],
      zeilen: zeilen().map(z => ({ ...z, id: "z-" + z.key })),
      tooltip: z => { if (z.kopfzeile) return [z.label]; const t = T[S.sel], [, , , ri, fmt] = DEF[z.key];
        return [z.label + " – " + selName(), `Juni: Ist ${t.monat.ist[z.key] == null ? "–" : fmt(t.monat.ist[z.key])} · Plan ${t.monat.plan[z.key] == null ? "–" : fmt(t.monat.plan[z.key])} · Vorjahr ${t.monat.vj[z.key] == null ? "–" : fmt(t.monat.vj[z.key])}`,
          `Januar–Juni: Ist ${t.kum.ist[z.key] == null ? "–" : fmt(t.kum.ist[z.key])} · Plan ${t.kum.plan[z.key] == null ? "–" : fmt(t.kum.plan[z.key])} · Vorjahr ${t.kum.vj[z.key] == null ? "–" : fmt(t.kum.vj[z.key])}`,
          z.key === "verrechnet" ? `Plan-Zuschlagssatz ${zahl(t.kum.ist.satz * 100, 3)}${NBSP}% auf die Herstellkosten des Absatzes` :
          z.key === "deckung" ? "Verrechnete Gemeinkosten − Istkosten (negativ = Unterdeckung)" :
          z.key === "auftraege" ? "Auftragseingänge; ein Plan wird nicht geführt" : ri < 0 ? "Anstieg ungünstig" : ri > 0 ? "Anstieg günstig" : "Abweichung ohne Wertung",
          DEF[z.key][6] ? "Klick zeigt die Zeile je Monat" : "Klick hebt die Zeile hervor"]; } });
    // Bullet-Charts
    const t = T[S.sel].kum;
    v = DK.visual(bKpi, { titel: "Deckung Januar–Juni", einheit: "Ist gegenüber Plan",
      botschaft: LB.passt([`Deckungsgrad ${zahl(t.ist.deckungsgrad * 100, 1)}${NBSP}%, Unterdeckung ${f1(t.ist.deckung)} T€`, `Deckungsgrad ${zahl(t.ist.deckungsgrad * 100, 1)}${NBSP}%`], RB) });
    bulletKlein(v.flaeche, { breite: v.breite, hoehe: v.hoehe,
      zeilen: [{ key: "dg", label: "Deckungsgrad", einheit: "%", ist: t.ist.deckungsgrad, plan: t.plan.deckungsgrad, vj: t.vj.deckungsgrad,
                 fmt: x => zahl(x * 100, 1) + NBSP + "%", prozent: true, richtung: 1, hinweis: "Verrechnete Gemeinkosten / Istkosten" },
               { key: "kosten", label: "Gesamtkosten", einheit: "T€", ist: t.ist.gesamt, plan: t.plan.gesamt, vj: t.vj.gesamt, fmt: f1, richtung: -1,
                 hinweis: "Primärkosten der Kostenstelle(n)" }] });
    // Monat und kumuliert
    const k = kostKey(), name = k === "gesamt" ? "Gesamtkosten" : DEF[k][1];
    const mitTab = (r, sk, i, zr) => { const x = r.slice(); x[i] = T[S.sel][zr][sk][k]; return x; };
    const [ist, plan, vj] = ["ist", "plan", "vj"].map(sk => mitTab(reihe(sk, k).map(r1), sk, 5, "monat"));
    const [ki, kp, kv] = ["ist", "plan", "vj"].map(sk => mitTab(kum(reihe(sk, k)).map(r1), sk, 5, "kum"));
    const m = S.monat == null ? 5 : S.monat;
    const tip = (a, p, w) => i => [`${name} – ${RAHMEN.monat(i)} 2027 (${i <= 5 ? "Ist" : "Forecast"})`, `${f1(a[i])} T€ · Plan ${f1(p[i])} · Vorjahr ${f1(w[i])}`,
      `ΔPL ${delta(a[i] - p[i], 1)} · ΔVJ ${delta(a[i] - w[i], 1)}`, "Klick hebt den Monat hervor"];
    const waehle = i => { S.monat = S.monat === i ? null : i; zeichnen(); };
    v = DK.visual(bMon, { titel: `${name} je Monat`, einheit: "T€",
      botschaft: LB.passt([`${RAHMEN.monat(m)}: ${f1(ist[m])} T€ (Plan ${f1(plan[m])}, Vorjahr ${f1(vj[m])})`, `${RAHMEN.monat(m)}: ${f1(ist[m])} (Plan ${f1(plan[m])})`], RB) });
    LB.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ist, plan, vj, fmt: f1, etiketten: [m], fett: m, auswahl: S.monat, id: "mon", onClick: waehle, tooltip: tip(ist, plan, vj) });
    v = DK.visual(bKum, { titel: `${name} kumuliert`, einheit: "T€",
      botschaft: LB.passt([`Hochrechnung ${f1(ki[11])} T€ (Plan ${f1(kp[11])})`], RB) });
    LB.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ist: ki, plan: kp, vj: kv, fmt: f1, etiketten: [m], fett: m, auswahl: S.monat, id: "kum", onClick: waehle, tooltip: tip(ki, kp, kv) });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kst", versatz: [-190, 0], regel: "SAY – Botschaft vermitteln", titel: "Abweichung und Ursache im Satz",
        text: "Über dem Bericht stehen Kostenabweichung, größte Kostenart und Unterdeckung – berechnet aus den Daten und abhängig von der Kostenstelle. Das Original zeigte nur den Deckungsgrad als Zahl in Gelb." },
      { nr: 2, ziel: "sp-dk", versatz: [0, -2], regel: "UNIFY – Semantische Notation", titel: "Abweichung nach Wirkung",
        text: "Mehrkosten rot, Einsparungen blaugrün; bei der Über-/Unterdeckung ist ein Anstieg günstig. Das Original färbte die Zielerreichung (ΩSo%) als Rot-Gelb-Grün-Skala und die ΔVJ%-Balken grün für sinkende Kosten." },
      { nr: 3, ziel: "v-deckung", anker: "links", versatz: [130, 52], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts statt Balken mit Strich",
        text: "Deckungsgrad und Gesamtkosten als Bullet-Charts wie im Start-Cockpit (Ist schmal, Vorjahr breit grau, Plan als Strich). Im Original lag eine grüne Linie quer über dem Balken, die Achse reichte bis 120 %." },
      { nr: 4, ziel: "z-deckung", anker: "links", versatz: [195, 0], regel: "CHECK – Visuelle Integrität", titel: "Summen und Abstimmung",
        text: "Personal- und Gesamtkosten folgen aus den Kostenarten; die Summe der drei Vertriebskostenstellen ist die Zeile Vertriebsgemeinkosten der DB-Rechnung (1.626,2 T€). Im Original waren die Personalkosten im Juni gegenüber dem Vorjahr halbiert und die Kennzahl Kosten/HK lag über 100 %." },
      { nr: 5, ziel: "g-kum", anker: "links", versatz: [32, -2], regel: "CONDENSE – Informationsdichte", titel: "Monat und Zeitraum nebeneinander",
        text: "Juni und Januar–Juni stehen mit Ist, Plan und Abweichung nebeneinander; das Vorjahr steht im Tooltip und in den Bullet-Charts. Die Spalten ΔVJ% und ΩSo% des Originals entfallen." },
      { nr: 6, ziel: "v-monat", versatz: [-20, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ein Diagrammtyp, wählbare Kostenart",
        text: "Die Diagramme zeigen die per Klick gewählte Kostenart je Monat und kumuliert (ohne Auswahl die Gesamtkosten) – statt fest den Marketingaufwand mit Soll-Linie, Forecast-Linie und Gitternetz." },
      { nr: 7, ziel: "z-_m", anker: "links", versatz: [120, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Kosten, Verrechnung, Maßgrößen, Kennzahlen",
        text: "Der Bericht folgt der Rechenlogik: Kostenarten, Gesamtkosten, verrechnete Gemeinkosten und Über-/Unterdeckung, darunter Maßgrößen und Kennzahlen. Sekundärkosten (innerbetriebliche Leistungsverrechnung) führt das Modell für den Vertrieb nicht." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Kosten (Monat, Szenario, Kostenstelle, Kostenart, Betrag), Maßgrößen je Monat, Zuschlagssätze je Kostenstelle.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-860, 0], titel: "Datenschnitt Kostenstelle", visual: "Datenschnitt (Dropdown, Einfachauswahl)", felder: "Kostenstelle; „Alle“ über „Alle auswählen“" },
      { id: "B", ziel: "v-kst", versatz: [-190, 0], titel: "Kostenstellenbericht", visual: "Matrix",
        felder: "Zeilen: Berichtszeile (Kostenarten, Summen, Maßgrößen, Kennzahlen); Spalten: Zeitraum (Juni, Januar–Juni); Werte: Ist, Plan, ΔPL",
        format: "ΔPL mit Datenbalken, Farbe nach Wirkungsrichtung (#00806B / #C62828); Summen fett",
        hinweis: "Berichtszeilen als eigene Dimension mit SWITCH-Measure; Kennzahlen mit DIVIDE, verrechnete Gemeinkosten = Zuschlagssatz × Herstellkosten des Absatzes." },
      { id: "C", ziel: "v-deckung", anker: "links", versatz: [130, 52], titel: "Deckungsgrad und Gesamtkosten", visual: "Gruppiertes Balkendiagramm mit Fehlerbalken (Bullet)",
        felder: "Vorjahr breit #C9C9C9, Ist schmal #3A3F44, Plan als Fehlerbalken", hinweis: "Alternativ zertifiziertes Visual „Bullet Chart“." },
      { id: "D", ziel: "v-kum", versatz: [-20, 0], titel: "Kostenart je Monat und kumuliert", visual: "Zwei gruppierte Säulendiagramme mit Linie",
        felder: "X: Monat; Säulen: Plan, Ist/Forecast; Linie: Vorjahr (Markierungen)", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F",
        hinweis: "Die Matrix filtert die Diagramme auf die angeklickte Kostenart." },
    ],
    theme: DK.thema(),
    csv: { name: "kostenstellen_daten.csv", text: () => {
      const z = ["Szenario;Jahr;Monat;Kostenstelle;Kostenart;Kosten_TEUR"], f = v => String(v).replace(".", ",");
      [["ist", 2027], ["plan", 2027], ["vj", 2026]].forEach(([sk, j]) => KST.forEach(k => Object.keys(KA).forEach(a => MO[sk][k.id][a].forEach((v, i) =>
        z.push([sk === "plan" ? "Plan" : sk === "vj" ? "Ist" : (i <= 5 ? "Ist" : "Forecast"), j, i + 1, k.id, KA[a], f(v)].join(";"))))));
      return z.join("\r\n"); } },
    tabellen: () => [{ titel: `Kostenstellenbericht ${selName()}`, kopf: ["Zeile", "Juni Ist", "Juni Plan", "Juni ΔPL", "Jan–Jun Ist", "Jan–Jun Plan", "Jan–Jun ΔPL"],
      zeilen: zeilen().filter(z => !z.kopfzeile).map(z => [z.label, ...["monat_ist", "monat_plan"].map(c => z.werte[c] == null ? "–" : z.fmt(z.werte[c])), z.werte.monat_d == null ? "–" : delta(z.werte.monat_d, 1),
        ...["kum_ist", "kum_plan"].map(c => z.werte[c] == null ? "–" : z.fmt(z.werte[c])), z.werte.kum_d == null ? "–" : delta(z.werte.kum_d, 1)]) }],
  });
  zeichnen();
})();
