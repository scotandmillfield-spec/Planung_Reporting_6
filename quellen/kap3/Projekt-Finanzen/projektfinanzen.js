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
/* PROJEKT-HELFER-ANFANG */
/* Gemeinsame Bausteine der Projektseiten (Abb. 3.150–3.158) – Quelle: quellen/kap3/_cockpit/bereich_projekte_helfer.js,
   in die Seiten kopiert mit bereich_projekte_einsetzen.py; in der Seite nicht ändern. Erwartet DK und RAHMEN.
   PJH.tabelle(ziel, {...}) – Tabelle mit Gruppenkopf, Abweichungs- und Anteilsbalken, gefärbten Kennzahlen
   PJH.bullet(ziel, {...}) – Bullet-Charts mit Abweichung in %, %-Pkt. oder Einheiten
   PJH.datum(t) · PJH.param(name) · PJH.seite(stem, projekt) · PJH.legende(ziel, eintraege) · PJH.passt(texte, breite) */
const PJH = (() => {
  "use strict";
  const { el, sv, tw, zahl, delta, wirkung, FARBE, NBSP } = DK;
  el("style", {}, document.head, `
    table.pj-tab { table-layout: fixed; width: auto; }
    .pj-tab th { overflow: hidden; }
    .pj-tab th.pj-gruppe { text-align: center; border-bottom: none; padding-bottom: 1px; color: var(--text); }
    .pj-tab th.pj-gruppe span { display: block; border-bottom: 1px solid #9A9A9A; margin: 0 3px; padding-bottom: 1px; }
    .pj-tab th.pj-gruppe.pj-leer span { border-bottom: none; }
    .pj-tab th.pj-links, .pj-tab td.pj-links { text-align: left; }
    .pj-tab th.pj-mitte { text-align: center; }
    .pj-tab td { overflow: hidden; text-overflow: ellipsis; }
    .pj-tab tr.pj-fett td { font-weight: bold; }
    .pj-tab tr.pj-linie td { border-top: 1px solid #9A9A9A; }
    .pj-tab tr.pj-markiert td { background: #EFEFEF; }
    .pj-leg { display: flex; gap: 14px; font-size: 14px; color: var(--muted); align-items: center; }
    .pj-leg span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
    .pj-info { font-size: 14px; }
    .pj-info td { padding: 1px 10px 1px 0; vertical-align: top; white-space: nowrap; }
    .pj-info td:first-child { color: var(--muted); }`);

  const zwei = n => String(n).padStart(2, "0");
  const dat = t => new Date(Date.UTC(2024, 0, 1 + t));
  const datum = t => { const d = dat(t); return `${zwei(d.getUTCDate())}.${zwei(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`; };
  const param = n => new URLSearchParams(location.search).get(n);
  const seite = (stem, projekt) => stem + ".html" + (projekt ? "?projekt=" + encodeURIComponent(projekt) : "");
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const farbe = kl => (kl === "neutral" ? "var(--text)" : FARBE[kl]);

  /* Legende innerhalb eines Visuals: [{form: "kreis" | "ring" | "rechteck" | "rahmen" | "strich", farbe, text}] */
  function legende(ziel, eintraege) {
    const lg = el("div", { class: "pj-leg" }, ziel);
    eintraege.forEach(e => {
      const s = el("span", {}, lg);
      const svg = sv("svg", { width: 14, height: 14 }, s);
      const f = e.farbe || "var(--ac)";
      if (e.form === "kreis") sv("circle", { cx: 7, cy: 7, r: 6, fill: f }, svg);
      else if (e.form === "ring") sv("circle", { cx: 7, cy: 7, r: 5.5, fill: "#FFFFFF", stroke: f, "stroke-width": 1.2 }, svg);
      else if (e.form === "rahmen") sv("rect", { x: 1.5, y: 1.5, width: 11, height: 11, fill: "#FFFFFF", stroke: f, "stroke-width": 1 }, svg);
      else if (e.form === "strich") sv("line", { x1: 7, x2: 7, y1: 0, y2: 14, stroke: f, "stroke-width": 2.5 }, svg);
      else sv("rect", { x: 1, y: 1, width: 12, height: 12, fill: f }, svg);
      s.appendChild(document.createTextNode(e.text));
    });
    return lg;
  }

  /* Tabelle. o.spalten: [{key, titel, breite, typ, fmt, richtung, nk, basis, id, textBreite}] – erste Spalte = Zeilentitel.
     typ: (leer) Zahl · "text" · "farbzahl" (Zahl, gefärbt nach Wirkung von Wert − basis) · "delta" (Abweichungsbalken
     an der Nulllinie) · "anteil" (Balken ab Null, 0…1). o.gruppen: [{titel, n}] zweite Kopfzeile über n Spalten.
     o.zeilen: [{key, label, werte, summe, trenner, fett, linie, einzug, fest}]. */
  function tabelle(ziel, o) {
    ziel.textContent = "";
    const zh = o.zeilenhoehe || 20, H = zh - 4;
    const t = el("table", { class: "dk-matrix pj-tab" }, ziel);
    const cg = el("colgroup", {}, t);
    o.spalten.forEach(s => el("col", { style: `width:${s.breite}px` }, cg));
    const th = el("thead", {}, t);
    if (o.gruppen) {
      const gr = el("tr", {}, th);
      o.gruppen.forEach(g => {
        const c = el("th", { colspan: g.n, class: "pj-gruppe" + (g.titel ? "" : " pj-leer") }, gr);
        el("span", g.id ? { id: g.id } : {}, c, g.titel || NBSP);
      });
    }
    const kopf = el("tr", {}, th);
    o.spalten.forEach((s, j) => {
      const cls = j === 0 || s.typ === "text" ? "pj-links" : s.typ === "delta" || s.typ === "anteil" ? "pj-mitte" : "";
      const c = el("th", { class: cls, ...(s.id ? { id: s.id } : {}) }, kopf, s.titel);
      if (tw(s.titel) > s.breite - (j === 0 ? 4 : 10)) console.error("Tabelle: Spaltentitel zu breit: " + s.titel);
      if (o.onSort && !DK.PRINT && s.sortierbar !== false) {
        c.classList.add("dk-sortierbar");
        c.title = "Klick sortiert";
        c.addEventListener("click", () => o.onSort(s.key));
        if (o.sortierung && o.sortierung.key === s.key) c.appendChild(document.createTextNode(o.sortierung.ab ? " ▾" : " ▴"));
      }
    });
    const tb = el("tbody", {}, t);
    const spanne = {};
    o.spalten.filter(s => s.typ === "delta").forEach(s => {
      const w = o.zeilen.filter(z => !z.summe && z.werte[s.key] != null).map(z => z.werte[s.key]);
      spanne[s.key] = { neg: Math.max(0, ...w.map(v => -v)), pos: Math.max(0, ...w) };
    });
    const hoehe = `height:${zh}px;`;
    o.zeilen.forEach(z => {
      const blass = !z.summe && o.auswahl != null && o.auswahl !== z.key && !o.ohneBlass;
      if (z.trenner && tb.lastChild) tb.lastChild.classList.add("dk-trenner");
      const kl = [z.summe ? "dk-summe" : o.onClick && !z.fest ? "dk-zeile" : "pj-zeile", blass ? "dk-blass" : "", z.fett ? "pj-fett" : "",
                  z.linie ? "pj-linie" : "", o.markieren && o.auswahl === z.key ? "pj-markiert" : ""].filter(Boolean).join(" ");
      const tr = el("tr", { class: kl, ...(z.id ? { id: z.id } : {}) }, tb);
      o.spalten.forEach((s, j) => {
        if (j === 0) {
          const td = el("td", { style: hoehe + (z.einzug ? "padding-left:14px" : "") }, tr, z.label);
          if (tw(z.label, 14, z.fett || z.summe) > s.breite - (z.einzug ? 14 : 0) - 6) console.error("Tabelle: Zeilentitel zu breit: " + z.label);
          return;
        }
        const v = z.werte[s.key];
        if (s.typ === "text") {
          el("td", { class: "pj-links", style: hoehe }, tr, v == null ? "–" : v);
          if (v != null && tw(v, 14, z.fett || z.summe) > s.breite - 14) console.error("Tabelle: Text zu breit: " + v);
          return;
        }
        if (s.typ === "farbzahl") {
          const td = el("td", { style: hoehe }, tr);
          const k = v == null ? "neutral" : wirkung(v - (s.basis || 0), s.richtung, s.nk ?? 1);
          el("span", { style: `color:${farbe(k)}` }, td, v == null ? "–" : s.fmt(v));
          return;
        }
        if (s.typ !== "delta" && s.typ !== "anteil") {
          el("td", { style: hoehe }, tr, v == null ? "–" : s.fmt(v));
          if (v != null && tw(s.fmt(v), 14, z.fett || z.summe) > s.breite - 12) console.error("Tabelle: Zahl zu breit: " + s.titel + " " + s.fmt(v));
          return;
        }
        const td = el("td", { class: "dk-dbalken", style: hoehe }, tr);
        const W = s.breite - 8, svg = sv("svg", { width: W, height: H, style: "display:block" }, td);
        const fett = z.summe || z.fett ? "bold" : "normal";
        if (s.typ === "anteil") {
          const txtW = s.textBreite || 48, pw = W - txtW - 2;
          sv("text", { x: txtW - 6, y: H / 2, dy: "0.35em", "text-anchor": "end", style: `font-size:14px;font-family:var(--schrift);font-weight:${fett}` }, svg,
             v == null ? "–" : zahl(v * 100, s.nk ?? 0) + NBSP + "%");
          if (v != null) sv("rect", { x: txtW, y: (H - 10) / 2, width: Math.max(v > 0 ? 1 : 0, Math.min(1, v) * pw), height: 10, fill: FARBE.ist }, svg);
          sv("line", { x1: txtW, x2: txtW, y1: 1, y2: H - 1, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
          return;
        }
        const txtW = s.textBreite || 50, sp = spanne[s.key];
        const k = (W - txtW - 4) / Math.max(sp.neg + sp.pos, 1e-9), mitte = txtW + 2 + sp.neg * k;
        const kls = v == null ? "neutral" : wirkung(v, z.richtung ?? s.richtung, s.nk ?? 0);
        const txt = v == null ? "–" : s.fmt ? s.fmt(v) : delta(v, s.nk ?? 0);
        sv("text", { x: txtW - 6, y: H / 2, dy: "0.35em", "text-anchor": "end",
                     style: `font-size:14px;font-family:var(--schrift);fill:${farbe(kls)};font-weight:${fett}` }, svg, txt);
        if (tw(txt, 14, fett === "bold") > txtW - 4) console.error("Tabelle: Abweichung zu breit: " + s.titel + " " + txt);
        if (!z.summe && v != null && !z.ohneBalken) {
          const bw = Math.abs(v) * k;
          sv("rect", { x: v >= 0 ? mitte : mitte - bw, y: (H - 10) / 2, width: bw, height: 10, fill: FARBE[kls] }, svg);
        }
        sv("line", { x1: mitte, x2: mitte, y1: 1, y2: H - 1, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      });
      if (!z.summe && !z.fest && o.onClick) tr.addEventListener("click", ev => o.onClick(z.key, ev, tr));
      if (!z.summe && !z.fest && o.onKontext) tr.addEventListener("contextmenu", ev => { ev.preventDefault(); o.onKontext(z.key, ev, tr); });
      if (o.tooltip) { const tt = o.tooltip(z); if (tt) RAHMEN.tooltip(tr, () => o.tooltip(z)); }
    });
    return t;
  }

  /* Bullet-Charts wie RAHMEN.bullet, zusätzlich z.modus: "pp" (%-Pkt.), "rel" (%), "abs" (Einheiten, z.dnk, z.dsuffix);
     o.spalten: [["Ist", 74], ["ΔPL", 104], ["ΔVJ", 104]]. */
  function bullet(ziel, o) {
    const W = o.breite, n = o.zeilen.length, kopfH = 20;
    const rh = Math.floor((o.hoehe - kopfH) / n);
    const svg = sv("svg", { width: W, height: kopfH + rh * n, role: "img", "aria-label": o.aria || "Bullet-Charts" }, ziel);
    const lw = o.labelBreite, sp = o.spalten;
    const rw = sp.reduce((s, x) => s + x[1], 0) + 8, bw = W - lw - rw;
    const dTxt = (z, ref) => {
      if (ref == null || z.ist == null) return ["–", "neutral"];
      const m = z.modus || "rel";
      const d = m === "pp" ? (z.ist - ref) * 100 : m === "abs" ? z.ist - ref : (z.ist - ref) / Math.abs(ref) * 100;
      const nk = m === "abs" ? z.dnk ?? 1 : 1;
      return [delta(d, nk, m === "pp" ? NBSP + "%-Pkt." : m === "abs" ? (z.dsuffix || "") : NBSP + "%"), wirkung(d, z.richtung ?? 1, nk)];
    };
    const kopf = sv("g", { id: (o.id || "bu") + "-kopf" }, svg);
    let x0 = W - rw + 8;
    sp.forEach(([t, w]) => { sv("text", { x: x0 + w, y: 13, "text-anchor": "end", class: "muted" }, kopf, t); x0 += w; });
    o.zeilen.forEach((z, i) => {
      const y = kopfH + i * rh, yc = y + rh / 2, blass = o.auswahl != null && o.auswahl !== z.key;
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (blass ? " dk-blass" : ""), id: (o.id || "bu") + "-" + z.key }, svg);
      sv("text", { x: 0, y: yc - 8, dy: "0.35em", style: "font-weight:bold" }, g, z.label);
      if (z.einheit) sv("text", { x: 0, y: yc + 9, dy: "0.35em", class: "muted" }, g, z.einheit);
      if (Math.max(tw(z.label, 14, true), tw(z.einheit || "")) > lw - 8) console.error("Bullet: Beschriftung zu breit: " + z.label);
      const werte = [z.ist, z.plan, z.vj].filter(v => v != null);
      const lo = Math.min(0, ...werte), hi = Math.max(...werte, 1e-9) * 1.08;
      const sx = v => lw + (v - lo) / (hi - lo) * bw;
      const bh = Math.min(24, rh * 0.62);
      if (z.vj != null) sv("rect", { x: Math.min(sx(0), sx(z.vj)), y: yc - bh / 2, width: Math.abs(sx(z.vj) - sx(0)), height: bh, fill: FARBE.vj }, g);
      if (z.ist != null) sv("rect", { x: Math.min(sx(0), sx(z.ist)), y: yc - bh / 6, width: Math.abs(sx(z.ist) - sx(0)), height: bh / 3, fill: FARBE.ist }, g);
      if (z.plan != null) sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yc - bh * 0.5 - 3, y2: yc + bh * 0.5 + 3, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("line", { x1: sx(0), x2: sx(0), y1: yc - bh / 2 - 4, y2: yc + bh / 2 + 4, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      let x = W - rw + 8;
      const zellen = [[z.ist == null ? "–" : z.fmt(z.ist), "font-weight:bold"]];
      [z.plan, z.vj].forEach(ref => { const [t, kl] = dTxt(z, ref); zellen.push([t, `fill:${farbe(kl)}`]); });
      zellen.forEach(([t, st], c) => {
        x += sp[c][1];
        sv("text", { x, y: yc, dy: "0.35em", "text-anchor": "end", style: st }, g, t);
        if (tw(t, 14, c === 0) > sp[c][1] - 6) console.error("Bullet: Wert zu breit: " + z.label + " " + t);
      });
      const hit = sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(z.key));
      RAHMEN.tooltip(hit, () => [z.label + (z.einheit ? ", " + z.einheit : ""),
        `Ist ${z.ist == null ? "–" : z.fmt(z.ist)} · ${z.planName || "Plan"} ${z.plan == null ? "–" : z.fmt(z.plan)} · Vorjahr ${z.vj == null ? "–" : z.fmt(z.vj)}`,
        `${sp[1][0]} ${dTxt(z, z.plan)[0]} · ${sp[2][0]} ${dTxt(z, z.vj)[0]}`, z.hinweis, o.onClick ? "Klick hebt hervor" : ""]);
    });
    return svg;
  }

  return { tabelle, bullet, legende, datum, dat, param, seite, passt, farbe };
})();
/* PROJEKT-HELFER-ENDE */
/* Abb. 3.156 „Projekt-Finanzen“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Oben je 2027 laufendem Objektprojekt Anzahlung, Teilschluss- und Schlussrechnungen, Zahlungen, offene und
   überfällige Forderungen zum 30.06.2027; unten der kumulierte Projekt-Cashflow seit Projektbeginn je Monat 2027
   (Ist, Forecast, Plan). Daten: projektfinanzen.json aus daten_projektfinanzen.py.
   Klick auf ein Projekt hebt es hervor und filtert den Cashflow, Klick auf einen Monat hebt ihn hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, sv, FARBE } = DK;
  const NL = DATA.nl, PLN = DATA.pl, PJ = DATA.projekte, ST = DATA.stichtag, IST_BIS = 5;
  const STATUS = { "in Arbeit": "Umsetzung", "abgeschlossen": "erledigt" };
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { nl: "alle", pl: "alle", projekt: null, monat: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.projekt || S.monat != null)) { S.projekt = null; S.monat = null; zeichnen(); } });
  const i0 = v => zahl(v, 0);
  const summe = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const zeilen = () => PJ.filter(p => (S.nl === "alle" || p.nl === +S.nl) && (S.pl === "alle" || p.pl === S.pl))
    .sort((a, b) => (a.status === b.status ? a.bp - b.bp : a.status === "in Arbeit" ? -1 : 1));
  const nichtFaellig = p => p.offen - p.ueber[0] - p.ueber[1] - p.ueber[2];

  const L = RAHMEN.seite({ legende: ["ist", "plan", "fc", "gut", "schlecht"], untertitel: "Laufende Objektprojekte · Forderungen und Zahlungen zum 30.06.2027" });
  const dd = (label, key, opt, breite) => DK.schnitt(L.filter, label, "dropdown", { breite, optionen: [["alle", "Alle"], ...opt], wert: "alle",
    onChange: v => { S[key] = v; S.projekt = null; S.monat = null; zeichnen(); } });
  dd("Niederlassung", "nl", NL.map((n, i) => [String(i), n]), 160);
  dd("Projektleiter", "pl", PLN.map(n => [n, n]), 160);
  const bTab = DK.box("v-forderungen", 16, 130, 992, 288);
  DK.haarlinie(426);
  const bCf = DK.box("v-cashflow", 16, 434, 992, 208);

  const SPALTEN = [
    { key: "name", titel: "Projekt", breite: 206, id: "sp-projekt" }, { key: "gw", titel: "Wert", breite: 70, fmt: i0 },
    { key: "az", titel: "Anzahlung", breite: 80, fmt: i0, id: "sp-az" },
    { key: "fakt", titel: "Betrag", breite: 70, fmt: i0 }, { key: "fg", titel: "Grad", breite: 88, typ: "anteil", textBreite: 48, id: "sp-fgrad" },
    { key: "erh", titel: "erhalten", breite: 72, fmt: i0 }, { key: "off", titel: "offen", breite: 64, fmt: i0 },
    { key: "zg", titel: "Grad", breite: 88, typ: "anteil", textBreite: 48, id: "sp-zgrad" },
    { key: "nf", titel: "nicht fällig", breite: 84, fmt: i0, id: "sp-nf" },
    { key: "u1", titel: "1–30 Tage", breite: 78, typ: "farbzahl", richtung: -1, nk: 0, fmt: i0, id: "sp-u1" },
    { key: "u2", titel: "über 30 Tage", breite: 92, typ: "farbzahl", richtung: -1, nk: 0, fmt: i0 },
  ];
  const GRUPPEN = [{ titel: "", n: 1 }, { titel: "Auftrag", n: 2 }, { titel: "Fakturierung", n: 2, id: "gr-fakt" }, { titel: "Zahlungen", n: 3, id: "gr-zahl" },
                   { titel: "offen, davon …", n: 3, id: "gr-offen" }];
  const werte = p => ({ gw: p.gw, az: p.az, fakt: p.fakt, fg: p.fakt / p.gw, erh: p.erhalten, off: p.offen, zg: p.fakt ? p.erhalten / p.fakt : null,
                        nf: nichtFaellig(p), u1: p.ueber[0], u2: p.ueber[1] + p.ueber[2] });
  function summenwerte(r) {
    const s = k => summe(r, p => werte(p)[k]);
    return { gw: s("gw"), az: s("az"), fakt: s("fakt"), fg: s("fakt") / s("gw"), erh: s("erh"), off: s("off"), zg: s("fakt") ? s("erh") / s("fakt") : null,
             nf: s("nf"), u1: s("u1"), u2: s("u2") };
  }
  function botschaftTab(r) {
    if (!r.length) return "keine laufenden Projekte in dieser Auswahl";
    const a = S.projekt && r.find(p => p.id === S.projekt), w = a ? werte(a) : summenwerte(r), wer = a ? a.name + ": " : "";
    const ue = w.u1 + w.u2;
    return PJH.passt([
      `${wer}${zahl(w.fg * 100, 0)}${NBSP}% des Werts fakturiert, ${zahl((w.zg || 0) * 100, 0)}${NBSP}% davon bezahlt; ${i0(w.off)} T€ offen, davon ${i0(ue)} T€ überfällig`,
      `${wer}${i0(w.off)} T€ offen, davon ${i0(ue)} T€ überfällig`], 992);
  }

  /* ---------- Cashflow kumuliert ---------- */
  function reihen() {
    const r = zeilen().filter(p => !S.projekt || p.id === S.projekt);
    return { hr: MON.map((_, i) => summe(r, p => p.cfk[i])), plan: MON.map((_, i) => summe(r, p => p.cfkp[i])),
             ein: MON.map((_, i) => summe(r, p => p.ein[i])), aus: MON.map((_, i) => summe(r, p => p.aus[i])) };
  }
  function cfDiagramm(ziel, W, H, d) {
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": "Projekt-Cashflow kumuliert 2027" }, ziel);
    const alle = [...d.hr, ...d.plan, 0], max = Math.max(...alle) + 1e-9, min = Math.min(...alle) - 1e-9;
    const oben = max > 0.5 ? 20 : 4, unten = 22 + (min < -0.5 ? 18 : 0), PH = H - oben - unten;
    const sy = v => oben + (max - v) / (max - min) * PH, slot = W / 12, bw = Math.min(26, slot * 0.36);
    const gS = sv("g", { id: "cf-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.monat != null && S.monat !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), ...(i === IST_BIS ? { id: "cf-juni" } : {}) }, gS);
      const p = d.plan[i], a = d.hr[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: Math.min(sy(p), sy(0)) + 0.5, width: bw - 1, height: Math.max(0, Math.abs(sy(0) - sy(p)) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: Math.min(sy(a), sy(0)), width: bw, height: Math.max(1, Math.abs(sy(0) - sy(a))), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      const yl = a >= 0 ? Math.min(sy(a), sy(Math.max(p, 0))) - 5 : Math.max(sy(a), sy(Math.min(p, 0))) + 14;
      sv("text", { x: cx + 1 + bw / 2, y: yl, "text-anchor": "middle", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, g, i0(a));
      sv("text", { x: cx, y: H - 4, "text-anchor": "middle" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.monat = S.monat === i ? null : i; zeichnen(); });
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})`, `Cashflow kumuliert ${i0(a)} T€ · Plan ${i0(p)} T€`,
        `im Monat: Einzahlungen ${i0(d.ein[i])} T€, Auszahlungen ${i0(d.aus[i])} T€`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: W, y1: Math.round(sy(0)) + 0.5, y2: Math.round(sy(0)) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }
  function botschaftCf(d) {
    const wer = S.projekt ? PJ.find(p => p.id === S.projekt).name + ": " : "";
    if (S.monat != null) { const i = S.monat; return `${wer}${RAHMEN.monat(i)} 2027 kumuliert ${i0(d.hr[i])} T€ (Plan ${i0(d.plan[i])} T€), im Monat ${delta(d.ein[i] - d.aus[i], 0)} T€`; }
    const gb = v => (v < 0 ? `${i0(-v)} T€ gebunden` : `${i0(v)} T€ Überschuss`);
    return PJH.passt([`${wer}Ende Juni ${gb(d.hr[IST_BIS])} statt ${gb(d.plan[IST_BIS])} laut Plan; Forecast Dezember ${gb(d.hr[11])}, Plan ${gb(d.plan[11])}`,
                      `${wer}Ende Juni ${gb(d.hr[IST_BIS])} statt ${gb(d.plan[IST_BIS])} laut Plan`], 992);
  }

  function zeichnen() {
    const r = zeilen();
    let v = DK.visual(bTab, { titel: "Fakturierung, Zahlungen und offene Forderungen", einheit: "T€", botschaft: botschaftTab(r) });
    const z = r.map((p, i) => ({ key: p.id, label: p.name, werte: werte(p), trenner: i > 0 && r[i - 1].status !== p.status }));
    if (r.length) z.push({ key: "summe", id: "z-summe", label: r.length === PJ.length ? "Laufende Projekte" : `Auswahl (${r.length})`, werte: summenwerte(r), summe: true });
    PJH.tabelle(v.flaeche, { spalten: SPALTEN, gruppen: GRUPPEN, zeilen: z, zeilenhoehe: 20, auswahl: S.projekt,
      onClick: k => { S.projekt = S.projekt === k ? null : k; S.monat = null; zeichnen(); },
      tooltip: zl => { if (zl.summe) return null; const p = PJ.find(x => x.id === zl.key);
        return [`${p.id} ${p.name}`, `${STATUS[p.status]} · ${p.kunde}, ${p.kg}`,
          ...p.rechnungen.map(x => `${x[0]} ${PJH.datum(x[2])} über ${i0(x[1])} T€, fällig ${PJH.datum(x[3])} – ${x[4] == null ? (x[3] < ST ? "überfällig" : "offen") : "bezahlt " + PJH.datum(x[4])}`),
          `Anzahlung ${i0(p.az)} T€ (wird mit der Schlussrechnung verrechnet)`, "Klick hebt hervor und filtert den Cashflow"]; } });
    const d = reihen();
    v = DK.visual(bCf, { titel: "Projekt-Cashflow kumuliert seit Projektbeginn", einheit: "T€, Monatsende 2027", botschaft: botschaftCf(d) });
    cfDiagramm(v.flaeche, v.breite, v.hoehe, d);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-forderungen", anker: "links", versatz: [560, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über beiden Visuals",
        text: "Oben steht, wie viel fakturiert und bezahlt ist und wie viel überfällig; unten, wie viel Geld in den Projekten gebunden ist – gegenüber dem Plan. Das Original zeigte Werte ohne Deutung." },
      { nr: 2, ziel: "sp-nf", anker: "links", versatz: [6, -2], regel: "UNIFY – Semantische Notation", titel: "Rot nur für Überfälliges",
        text: "Überfällige Beträge sind rot, alle übrigen Zahlen schwarz. Das Original hinterlegte die Spalten „überfällig“ gelb, orange und rot – unabhängig vom Betrag, auch bei null." },
      { nr: 3, ziel: "gr-offen", versatz: [0, -3], regel: "STRUCTURE – Inhalte ordnen", titel: "Offene Posten nach Fälligkeit",
        text: "Die offenen Forderungen sind in „nicht fällig“, „1–30 Tage“ und „über 30 Tage überfällig“ zerlegt; die drei Spalten ergeben zusammen „offen“. Die Stufen des Originals („> 10, > 30, > 50 Tage“) überschnitten sich dem Wortlaut nach, und noch nicht fällige Posten waren nicht zu erkennen." },
      { nr: 4, ziel: "sp-fgrad", versatz: [0, -4], regel: "EXPRESS – Passende Darstellung", titel: "Grade als Balken ab Null",
        text: "Fakturierungs- und Zahlungsgrad sind Balken von 0 bis 100 % mit einem Maßstab. Im Original waren die Balken blau bzw. orange und verdeckten die Prozentzahlen." },
      { nr: 5, ziel: "cf-juni", anker: "links", versatz: [10, 30], regel: "EXPRESS – Passende Darstellung", titel: "Cashflow gegen den Plan",
        text: "Der kumulierte Cashflow steht je Monat als Säule vor dem Plan (Rahmen), ab Juli grau als Forecast; negative Werte zeigen gebundenes Kapital. Das Original stellte Ist, Plan und Forecast in Schwarz, Blau und Grün nebeneinander und das Ist ab Juli konstant fort." },
      { nr: 6, ziel: "z-summe", anker: "links", versatz: [190, 0], regel: "CHECK – Visuelle Integrität", titel: "Summen stimmen mit dem Modell",
        text: "Der Fakturierungsgrad der Summe (53,1 %) ist derselbe wie im Start-Cockpit; erhalten + offen = fakturiert. Im Original passten 30,2 Mio. € Auftragswert für elf Projekte einer Niederlassung nicht zum Umsatz der Objektprojekte im übrigen Cockpit." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Kürzellegende und Gitter",
        text: "Die Legende „AZ / TSR / SR“ ist durch ausgeschriebene Spaltentitel ersetzt; Rechnungsarten stehen im Tooltip. Gitternetz, Achsenbalken und Stempel entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Belegtabelle (Projekt, Belegart AZ/TSR/SR, Betrag, Belegdatum, fällig, Zahlung) wie in der CSV-Datei, Projektmonate mit Einzahlungen und Einzelkosten für den Cashflow.",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Projekt[Niederlassung], Projekt[Projektleiter]" },
      { id: "B", ziel: "sp-projekt", anker: "links", versatz: [90, -4], titel: "Forderungen je Projekt", visual: "Tabelle",
        felder: "Projekt, Wert, Anzahlung, fakturiert, Fakturierungsgrad, erhalten, offen, Zahlungsgrad, nicht fällig, überfällig 1–30, über 30 Tage",
        format: "Datenbalken für die Grade (0 bis 1, #3A3F44); überfällige Beträge mit bedingter Schriftfarbe #C62828; Gesamtzeile ein",
        hinweis: "Überfällig 1–30 = CALCULATE([offen]; Beleg[Tage überfällig] > 0 && <= 30), Tage überfällig = Stichtag − fällig." },
      { id: "C", ziel: "v-cashflow", versatz: [-40, 0], titel: "Cashflow kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat 2027; Werte: Cashflow kumuliert Plan, Cashflow kumuliert Ist/Forecast (Measure über alle Monate bis Monatsende)",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Monat ≤ Stichtag)" },
    ],
    theme: DK.thema(),
    csv: { name: "projekt_finanzen_daten.csv", text: () => {
      const c = v => String(v).replace(".", ",");
      const z = ["Projekt_Nr;Projekt;Belegart;Betrag_TEUR;Belegdatum;Faellig;Zahlung"];
      PJ.forEach(p => { z.push([p.id, p.name, "AZ", c(p.az), PJH.datum(p.bi), PJH.datum(p.bi), PJH.datum(p.bi)].join(";"));
        p.rechnungen.forEach(x => z.push([p.id, p.name, x[0], c(x[1]), PJH.datum(x[2]), PJH.datum(x[3]), x[4] == null ? "" : PJH.datum(x[4])].join(";"))); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const r = zeilen(), d = reihen(), pc = v => (v == null ? "–" : zahl(v * 100, 0) + " %");
      const zl = (n, w) => [n, i0(w.gw), i0(w.az), i0(w.fakt), pc(w.fg), i0(w.erh), i0(w.off), pc(w.zg), i0(w.nf), i0(w.u1), i0(w.u2)];
      return [
        { titel: "Fakturierung, Zahlungen und offene Forderungen (T€)", kopf: ["Projekt", "Wert", "Anzahlung", "fakturiert", "Fakt.-Grad", "erhalten", "offen", "Zahl.-Grad", "nicht fällig", "1–30 Tage", "über 30 Tage"],
          zeilen: r.map(p => zl(p.name, werte(p))).concat(r.length ? [zl("Summe", summenwerte(r))] : []) },
        { titel: "Projekt-Cashflow kumuliert (T€)", kopf: ["Monat", "Ist/FC", "Plan", "Einzahlungen", "Auszahlungen"],
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), i0(d.hr[i]), i0(d.plan[i]), i0(d.ein[i]), i0(d.aus[i])]) },
      ];
    },
  });
  zeichnen();
})();
