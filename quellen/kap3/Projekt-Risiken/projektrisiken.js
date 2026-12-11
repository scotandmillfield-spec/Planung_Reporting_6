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
/* Abb. 3.157 „Projekt-Risiken“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Risiken eines Objektprojekts: Risikomatrix (Schadenspotenzial × Eintrittswahrscheinlichkeit, Klassen 1–5) in der
   Bildsprache von Abb. 3.9.8.b – gefüllte Kreise vor, hohle Kreise nach der Maßnahme, Pfeile für die Strategie –,
   Risikoindex je Kategorie brutto und netto sowie die Tabelle der Risiken mit Ursache, Strategie und Maßnahme.
   Daten: projektrisiken.json aus daten_projektrisiken.py. Datenschnitte Projekt (auch ?projekt=) und
   Risikokategorie, Schalter Brutto/Netto; Klick auf Risiko hebt es in allen Visuals hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, sv, tw, FARBE } = DK;
  const KAT = DATA.kategorien, PJ = DATA.projekte, NL = DATA.nl;
  const STATUS = { "in Arbeit": "Umsetzung", "abgeschlossen": "erledigt" };
  const start = PJH.param("projekt");
  const S = { projekt: PJ.some(p => p.id === start) ? start : DATA.standard, kat: "alle", sicht: "netto", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl != null) { S.auswahl = null; zeichnen(); } });
  const P = () => PJ.find(p => p.id === S.projekt);
  const risiken = () => P().risiken.map((r, i) => ({ ...r, nr: i + 1 })).filter(r => S.kat === "alle" || r.kategorie === +S.kat);
  const waehlen = k => { S.auswahl = S.auswahl === k ? null : k; zeichnen(); };
  const AC = "#3A3F44";

  const L = RAHMEN.seite({ legende: [], untertitel: "" });
  DK.schnitt(L.filter, "Projekt", "dropdown", { breite: 300, wert: S.projekt, optionen: PJ.map(p => [p.id, `${p.id} ${p.name}`]),
    onChange: v => { S.projekt = v; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Risikokategorie", "dropdown", { breite: 210, wert: "alle", optionen: [["alle", "Alle"], ...KAT.map((k, i) => [String(i), k])],
    onChange: v => { S.kat = v; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Niederlassung · Projektleitung · Status");
  const infoText = el("div", { style: "height:30px;line-height:30px;color:var(--text);white-space:nowrap" }, info);
  const bMx = DK.box("v-matrix", 16, 130, 520, 296);
  el("div", { class: "rh-vlinie", style: "left:546px;top:130px;height:296px" }, document.getElementById("seite"));
  const bKat = DK.box("v-kategorien", 556, 130, 452, 296);
  DK.haarlinie(434);
  const bTab = DK.box("v-risiken", 16, 442, 992, 200);

  /* ---------- Risikomatrix ---------- */
  function matrix(ziel, W, H, rs) {
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": "Risikomatrix" }, ziel);
    const links = 26, rechts = 8, oben = 26, unten = 36, PW = W - links - rechts, PH = H - oben - unten;
    const sx = a => links + (a - 0.5) / 5 * PW, sy = e => oben + PH - (e - 0.5) / 5 * PH, R = 10;
    const g0 = sv("g", { id: "mx-raster" }, svg);
    for (let k = 1; k < 5; k++) {
      sv("line", { x1: links + k * PW / 5, x2: links + k * PW / 5, y1: oben, y2: oben + PH, stroke: "#9A9A9A", "stroke-width": 1, "stroke-dasharray": "3 3" }, g0);
      sv("line", { x1: links, x2: links + PW, y1: oben + k * PH / 5, y2: oben + k * PH / 5, stroke: "#9A9A9A", "stroke-width": 1, "stroke-dasharray": "3 3" }, g0);
    }
    sv("line", { x1: links, x2: links, y1: oben - 6, y2: oben + PH, stroke: AC, "stroke-width": 1.5 }, g0);
    sv("line", { x1: links, x2: links + PW, y1: oben + PH, y2: oben + PH, stroke: AC, "stroke-width": 1.5 }, g0);
    for (let k = 1; k <= 5; k++) {
      sv("text", { x: sx(k), y: oben + PH + 15, "text-anchor": "middle", class: "muted" }, g0, String(k));
      sv("text", { x: links - 8, y: sy(k), dy: "0.35em", "text-anchor": "end", class: "muted" }, g0, String(k));
    }
    sv("text", { x: 0, y: 12, style: "font-weight:bold", id: "mx-y" }, svg, "Eintrittswahrscheinlichkeit");
    sv("text", { x: links + PW / 2, y: H - 3, "text-anchor": "middle", style: "font-weight:bold", id: "mx-x" }, svg, "Schadenspotenzial (Ausmaß)");
    // Legende rechts oben (wie Abb. 3.9.8.b)
    const lg = sv("g", { id: "mx-legende" }, svg);
    const t2 = "nach der Maßnahme", t1 = "vor der Maßnahme", w2 = tw(t2) + 20, w1 = tw(t1) + 20;
    let lx = W - w2;
    sv("circle", { cx: lx + 6, cy: 8, r: 6, fill: "#FFFFFF", stroke: AC, "stroke-width": 1.2 }, lg);
    sv("text", { x: lx + 16, y: 8, dy: "0.35em", class: "muted" }, lg, t2);
    lx -= w1 + 10;
    sv("circle", { cx: lx + 6, cy: 8, r: 6, fill: AC }, lg);
    sv("text", { x: lx + 16, y: 8, dy: "0.35em", class: "muted" }, lg, t1);
    // Versatz bei mehreren Risiken in derselben Zelle
    // obere linke Lage für das Risiko, das nach der Maßnahme höher bzw. weiter links liegt – Pfeile kreuzen sich nicht
    const zelle = {};
    rs.forEach(r => { const k = r.ausmass + "/" + r.eintritt; (zelle[k] = zelle[k] || []).push(r); });
    Object.values(zelle).forEach(l => l.sort((a, b) => b.eintritt_netto - a.eintritt_netto || a.ausmass_netto - b.ausmass_netto));
    const lage = r => { const l = zelle[r.ausmass + "/" + r.eintritt], i = l.indexOf(r) - (l.length - 1) / 2; return [i * (2 * R + 3), i * 14]; };
    const dx = r => lage(r)[0], dy = r => lage(r)[1];
    const netto = S.sicht === "netto";
    rs.forEach(r => {
      const blass = S.auswahl != null && S.auswahl !== r.kategorie;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "mx-r" + r.nr }, svg);
      const bx = sx(r.ausmass) + dx(r), by = sy(r.eintritt) + dy(r);
      const nx = sx(r.ausmass_netto) + dx(r), ny = sy(r.eintritt_netto) + dy(r);
      const bewegt = netto && Math.hypot(nx - bx, ny - by) > 2 * R + 2;
      if (bewegt) {
        const l = Math.hypot(nx - bx, ny - by), ux = (nx - bx) / l, uy = (ny - by) / l;
        const ax = bx + ux * (R + 2), ay = by + uy * (R + 2), ex = nx - ux * (R + 3), ey = ny - uy * (R + 3);
        sv("line", { x1: ax, y1: ay, x2: ex - ux * 6, y2: ey - uy * 6, stroke: AC, "stroke-width": 1.5 }, g);
        const px = -uy, py = ux;
        sv("path", { d: `M${ex},${ey} L${ex - ux * 8 + px * 4},${ey - uy * 8 + py * 4} L${ex - ux * 8 - px * 4},${ey - uy * 8 - py * 4} Z`, fill: AC }, g);
      }
      if (netto && !bewegt && r.index_netto !== r.index_brutto) {
        sv("circle", { cx: nx, cy: ny, r: R + 3, fill: "#FFFFFF", stroke: AC, "stroke-width": 1.2 }, g);
      }
      sv("circle", { cx: bx, cy: by, r: R, fill: AC }, g);
      sv("text", { x: bx, y: by, dy: "0.35em", "text-anchor": "middle", style: "fill:#FFFFFF;font-weight:bold" }, g, String(r.nr));
      if (bewegt) {
        sv("circle", { cx: nx, cy: ny, r: R, fill: "#FFFFFF", stroke: AC, "stroke-width": 1.2 }, g);
        sv("text", { x: nx, y: ny, dy: "0.35em", "text-anchor": "middle", style: "font-weight:bold" }, g, String(r.nr));
      }
      const hit = sv("circle", { cx: bx, cy: by, r: R + 2, fill: "transparent" }, g);
      const hit2 = bewegt ? sv("circle", { cx: nx, cy: ny, r: R + 2, fill: "transparent" }, g) : null;
      [hit, hit2].filter(Boolean).forEach(h => { h.addEventListener("click", () => waehlen(r.kategorie)); RAHMEN.tooltip(h, () => tip(r)); });
    });
  }
  const tip = r => [`${r.nr} ${KAT[r.kategorie]} (${r.art}, ${r.auspraegung})`, r.ursache,
    `brutto: Ausmaß ${r.ausmass} × Eintritt ${r.eintritt} = ${r.index_brutto}, Schaden ${zahl(r.schaden_brutto, 0)} T€`,
    `${r.strategie}: ${r.massnahme} (${r.verantwortlich})`,
    `netto: Ausmaß ${zahl(r.ausmass_netto, 1)} × Eintritt ${zahl(r.eintritt_netto, 1)} = ${r.index_netto}, Erwartungswert ${zahl(r.ew_netto, 0)} T€`, "Klick hebt hervor"];

  /* ---------- Risikoindex je Kategorie ---------- */
  function kategorien(ziel, W, H) {
    const rs = risiken(), svg = sv("svg", { width: W, height: H, role: "img", "aria-label": "Risikoindex je Kategorie" }, ziel);
    const lw = 176, vw = 30, pw = W - lw - vw, rh = Math.floor(H / KAT.length), bh = 9;
    const max = 25;
    KAT.forEach((k, i) => {
      const r = rs.find(x => x.kategorie === i), y = i * rh, cy = y + rh / 2;
      const blass = (S.auswahl != null && S.auswahl !== i) || (S.kat !== "alle" && +S.kat !== i);
      const g = sv("g", { class: (r ? "dk-klick" : "") + (blass ? " dk-blass" : ""), id: "kt-" + i }, svg);
      sv("text", { x: 0, y: cy, dy: "0.35em", style: r ? "" : "fill:var(--muted)" }, g, (r ? r.nr + " " : "") + k);
      if (!r) { sv("text", { x: lw + 6, y: cy, dy: "0.35em", class: "muted" }, g, "nicht bewertet"); return; }
      const wb = r.index_brutto / max * pw, wn = r.index_netto / max * pw;
      sv("rect", { x: lw, y: cy - bh - 1, width: wb, height: bh, fill: AC }, g);
      sv("text", { x: lw + wb + 5, y: cy - bh / 2 - 1, dy: "0.35em" }, g, String(r.index_brutto));
      sv("rect", { x: lw + 0.5, y: cy + 1.5, width: Math.max(1, wn - 1), height: bh - 1, fill: "#FFFFFF", stroke: AC, "stroke-width": 1 }, g);
      sv("text", { x: lw + wn + 5, y: cy + bh / 2 + 1, dy: "0.35em" }, g, String(r.index_netto));
      const hit = sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen(i));
      RAHMEN.tooltip(hit, () => tip(r));
    });
    sv("line", { x1: lw + 0.5, x2: lw + 0.5, y1: 2, y2: rh * KAT.length - 2, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  const SPALTEN = [
    { key: "risiko", titel: "Risiko", breite: 162, id: "sp-risiko" }, { key: "ursache", titel: "Ursache und Wirkung", breite: 242, typ: "text" },
    { key: "a", titel: "Ausmaß", breite: 66, fmt: v => String(v) }, { key: "e", titel: "Eintritt", breite: 56, fmt: v => String(v) },
    { key: "idx", titel: "Index", breite: 70, fmt: v => `${v[0]} → ${v[1]}`, id: "sp-index" },
    { key: "strategie", titel: "Strategie", breite: 104, typ: "text", id: "sp-strategie" },
    { key: "massnahme", titel: "Maßnahme", breite: 188, typ: "text" }, { key: "wer", titel: "verantwortlich", breite: 100, typ: "text" },
  ];

  function zeichnen() {
    const p = P(), rs = risiken();
    L.kopfNeu({ untertitel: `${p.id} ${p.name} · Risiken zum 30.06.2027` });
    infoText.textContent = `${NL[p.nl]} · ${p.pl} · ${STATUS[p.status]}`;
    const sb = rs.reduce((s, r) => s + r.index_brutto, 0), sn = rs.reduce((s, r) => s + r.index_netto, 0);
    const top = rs.slice().sort((a, b) => b.index_netto - a.index_netto)[0];
    const bot = !rs.length ? "keine Risiken in dieser Auswahl" : S.sicht === "netto"
      ? PJH.passt([`Maßnahmen senken den Risikoindex von ${sb} auf ${sn} (${delta((sn / sb - 1) * 100, 0, NBSP + "%")})`, `Index ${sb} → ${sn}`], 520)
      : PJH.passt([`Risikoindex brutto ${sb}; größtes Risiko: ${KAT[rs.slice().sort((a, b) => b.index_brutto - a.index_brutto)[0].kategorie]}`, `Risikoindex brutto ${sb}`], 520);
    let v = DK.visual(bMx, { titel: "Risikomatrix", einheit: "Klassen 1–5", botschaft: bot,
      schalter: { optionen: [["brutto", "Brutto"], ["netto", "Netto"]], wert: S.sicht, onChange: w => { S.sicht = w; zeichnen(); } } });
    matrix(v.flaeche, v.breite, v.hoehe, rs);
    const ohne = rs.filter(r => r.strategie === "Akzeptanz" && r.index_netto >= 10);
    const stark = rs.slice().sort((a, b) => (b.index_brutto - b.index_netto) - (a.index_brutto - a.index_netto))[0];
    v = DK.visual(bKat, { titel: "Risikoindex je Kategorie", einheit: "brutto (gefüllt) und netto",
      botschaft: !rs.length ? "keine Risiken in dieser Auswahl" : PJH.passt([
        ohne.length ? `${KAT[ohne[0].kategorie]} bleibt ohne Maßnahme bei ${ohne[0].index_netto}` : `${KAT[stark.kategorie]} sinkt am stärksten (${stark.index_brutto} → ${stark.index_netto})`,
        `${KAT[stark.kategorie]}: ${stark.index_brutto} → ${stark.index_netto}`], 452) });
    kategorien(v.flaeche, v.breite, v.hoehe);
    const ewb = rs.reduce((s, r) => s + r.ew_brutto, 0), ewn = rs.reduce((s, r) => s + r.ew_netto, 0), mit = rs.filter(r => r.strategie !== "Akzeptanz").length;
    v = DK.visual(bTab, { titel: "Risiken und Maßnahmen", einheit: "Index = Ausmaß × Eintritt, brutto → netto",
      botschaft: !rs.length ? "keine Risiken in dieser Auswahl" : `${rs.length} Risiken, ${mit} mit Maßnahme; Schadenserwartung ${zahl(ewn, 0)} T€ nach ${zahl(ewb, 0)} T€ vor den Maßnahmen` });
    if (rs.length) PJH.tabelle(v.flaeche, { spalten: SPALTEN, zeilenhoehe: 21, auswahl: S.auswahl,
      zeilen: rs.map(r => ({ key: r.kategorie, label: `${r.nr} ${KAT[r.kategorie]}`, werte: { ursache: r.ursache, a: r.ausmass, e: r.eintritt,
        idx: [r.index_brutto, r.index_netto], strategie: r.strategie, massnahme: r.massnahme, wer: r.verantwortlich } })),
      onClick: waehlen, tooltip: z => tip(rs.find(r => r.kategorie === z.key)) });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-matrix", anker: "links", versatz: [380, 0], regel: "SAY – Botschaft vermitteln", titel: "Wirkung der Maßnahmen als Satz",
        text: "Die Botschaften nennen, um wie viel die Maßnahmen den Risikoindex senken, welches Risiko ohne Maßnahme bleibt und wie hoch die Schadenserwartung ist. Das Original zeigte „Risikoindex 86“ in Rot ohne Vergleich." },
      { nr: 2, ziel: "mx-legende", anker: "links", versatz: [-4, -4], regel: "UNIFY – Semantische Notation", titel: "Bildsprache der Risikomatrix (Abb. 3.9.8.b)",
        text: "Gefüllte Kreise zeigen die Lage vor, hohle Kreise nach der Maßnahme; ein Pfeil zeigt die Strategie (waagerecht Transfer bzw. Diversifikation, senkrecht Vermeidung, schräg Verminderung). Dieselbe Notation wie in der Abbildung zu den Strategien der Risikobehandlung." },
      { nr: 3, ziel: "mx-raster", anker: "links", versatz: [60, 10], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Raster statt Farbverlauf",
        text: "Die Matrix hat ein dünnes gestricheltes Raster der fünf Klassen. Das Original legte einen Rot-Gelb-Grün-Verlauf hinter bunte, sich überdeckende Blasen in Euro und Prozent – mit einem Verlauf, der Grenzen vortäuschte, die nicht definiert waren." },
      { nr: 4, ziel: "kt-0", anker: "links", versatz: [150, -2], regel: "EXPRESS – Passende Darstellung", titel: "Balken statt Netzdiagramm",
        text: "Der Risikoindex je Kategorie steht als Balkenpaar brutto (gefüllt) und netto (hohl) mit einem Maßstab. Das Netzdiagramm des Originals verzerrte die Flächen und zeigte nur eine Sicht." },
      { nr: 5, ziel: "v-risiken", anker: "links", versatz: [560, 0], regel: "CHECK – Visuelle Integrität", titel: "Index nachvollziehbar",
        text: "Index = Ausmaß × Eintrittswahrscheinlichkeit, Summe der Risiken = Risikoindex des Projekts (wie in Projektübersicht und Start-Cockpit). Die Netto-Lage in der Matrix ist so berechnet, dass Ausmaß × Eintritt wieder den Netto-Index ergibt." },
      { nr: 6, ziel: "sp-strategie", versatz: [-6, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Identifikation, Analyse, Steuerung",
        text: "Die Tabelle folgt dem Risikoprozess des Originals – Risiko und Ursache, Bewertung, Strategie und Maßnahme mit Verantwortung – in einer Zeile je Risiko; Risikoart und Ausprägung stehen im Tooltip. Die Nummern verbinden Tabelle, Matrix und Balken." },
      { nr: 7, ziel: "sp-risiko", versatz: [0, -4], regel: "CONDENSE – Informationsdichte", titel: "Kurze Texte, Details im Tooltip",
        text: "Ursachen und Maßnahmen sind auf eine Zeile verdichtet; Schaden in T€ und Erwartungswerte stehen im Tooltip. Die Optionsknöpfe Brutto/Netto sind ein Schalter am Visual." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Risikotabelle (Projekt, Risiko, Ausmaß und Eintritt brutto/netto, Index, Strategie, Maßnahme, Verantwortlich) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Projekt, Risikokategorie; Schalter Brutto/Netto als Datenschnitt auf eine getrennte Tabelle „Sicht“ oder als Lesezeichen" },
      { id: "B", ziel: "mx-raster", anker: "links", versatz: [60, 10], titel: "Risikomatrix", visual: "Punktdiagramm",
        felder: "X: Ausmaß, Y: Eintritt (je brutto und netto als zwei Reihen); Legende: Sicht (vor/nach Maßnahme); Kategorie als Details",
        format: "Achsen fest 0,5 bis 5,5, Gitternetz gestrichelt bei 1,5 … 4,5; Markierung brutto gefüllt #3A3F44, netto weiß mit Rahmen #3A3F44",
        hinweis: "Pfeile sind im Standard-Visual nicht möglich; der Zusammenhang entsteht über gleiche Nummern als Datenbeschriftung und den Tooltip." },
      { id: "C", ziel: "v-kategorien", versatz: [-40, 0], titel: "Risikoindex je Kategorie", visual: "Gruppiertes Balkendiagramm", felder: "Y: Risikokategorie; Werte: Index brutto, Index netto",
        format: "brutto #3A3F44, netto weiß mit Rahmen #3A3F44; X-Achse fest 0 bis 25; Datenbeschriftung außen" },
      { id: "D", ziel: "sp-risiko", versatz: [0, -4], titel: "Risiken und Maßnahmen", visual: "Tabelle",
        felder: "Risiko, Ursache und Wirkung, Ausmaß, Eintritt, Index brutto → netto (Text-Measure), Strategie, Maßnahme, Verantwortlich", format: "Zeilenumbruch aus, 10,5 pt" },
    ],
    theme: DK.thema(),
    csv: { name: "projekt_risiken_daten.csv", text: () => {
      const c = v => String(v).replace(".", ",");
      const z = ["Projekt_Nr;Projekt;Risiko;Risikoart;Auspraegung;Ursache_Wirkung;Ausmass_brutto;Eintritt_brutto;Index_brutto;Strategie;Massnahme;Verantwortlich;Ausmass_netto;Eintritt_netto;Index_netto;Schaden_brutto_TEUR;Schaden_netto_TEUR;Erwartungswert_brutto_TEUR;Erwartungswert_netto_TEUR"];
      PJ.forEach(p => p.risiken.forEach(r => z.push([p.id, p.name, KAT[r.kategorie], r.art, r.auspraegung, r.ursache, r.ausmass, r.eintritt, r.index_brutto, r.strategie,
        r.massnahme, r.verantwortlich, c(r.ausmass_netto), c(r.eintritt_netto), r.index_netto, c(r.schaden_brutto), c(r.schaden_netto), c(r.ew_brutto), c(r.ew_netto)].join(";"))));
      return z.join("\r\n"); } },
    tabellen: () => {
      const p = P(), rs = risiken();
      return [{ titel: `Risiken ${p.id} ${p.name}`, kopf: ["Nr.", "Risiko", "Ausmaß", "Eintritt", "Index brutto", "Strategie", "Ausmaß netto", "Eintritt netto", "Index netto", "Erwartungswert netto (T€)"],
        zeilen: rs.map(r => [String(r.nr), KAT[r.kategorie], String(r.ausmass), String(r.eintritt), String(r.index_brutto), r.strategie, zahl(r.ausmass_netto, 1), zahl(r.eintritt_netto, 1), String(r.index_netto), zahl(r.ew_netto, 0)]) }];
    },
  });
  zeichnen();
})();
