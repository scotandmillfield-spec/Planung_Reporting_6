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
/* Abb. 3.158 „Projekt Ressourcen“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Kapazität des Montageservice (Kostenstelle 5100) in den Niederlassungen, Januar–Juni 2027: Ist-Stunden je Monat
   nach produktiv, indirekt und Leerzeit gegen die Sollstunden, Produktivität und weitere Kennzahlen als
   Bullet-Charts (Plan, Vorjahr) und die Stundentabelle je Niederlassung.
   Daten: ressourcen.json aus daten_ressourcen.py. Datenschnitte Niederlassung und Berufsgruppe; Klick auf eine
   Niederlassung wählt sie aus, Klick auf einen Monat oder eine Kennzahl hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, sv, FARBE } = DK;
  const NL = DATA.nl, BG = DATA.berufe, W0 = DATA.werte;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"];
  const SEG = [["produktiv", "produktiv", "#3A3F44"], ["indirekt", "indirekt", "#A9A9A9"], ["leerzeit", "Leerzeit", "#D4D4D4"]];
  const S = { nl: "alle", bg: "alle", monat: null, kz: null };
  const i0 = v => zahl(v, 0), pc = v => zahl(v * 100, 1) + NBSP + "%";
  let nlSelect;
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || (S.nl === "alle" && S.monat == null && S.kz == null)) return;
    S.nl = "alle"; S.monat = null; S.kz = null; nlSelect.value = "alle"; zeichnen();
  });
  const nls = () => (S.nl === "alle" ? NL.map((_, i) => i) : [+S.nl]), bgs = () => (S.bg === "alle" ? BG.map((_, i) => i) : [+S.bg]);
  // Summe eines Feldes über Niederlassungen, Berufsgruppen und Monate
  const wert = (sz, f, nl = nls(), mon = [0, 1, 2, 3, 4, 5]) =>
    nl.reduce((s, n) => s + bgs().reduce((t, b) => t + mon.reduce((u, j) => u + W0[sz][f][n][b][j], 0), 0), 0);
  const quote = (sz, z, n, nl) => { const d = wert(sz, n, nl); return d ? wert(sz, z, nl) / d : null; };
  const wo = () => (S.nl === "alle" ? "alle Niederlassungen" : "Niederlassung " + NL[+S.nl]);
  const wer = () => (S.bg === "alle" ? "" : " · " + BG[+S.bg]);

  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "" });
  nlSelect = DK.schnitt(L.filter, "Niederlassung", "dropdown", { breite: 170, wert: "alle", optionen: [["alle", "Alle"], ...NL.map((n, i) => [String(i), n])],
    onChange: v => { S.nl = v; S.monat = null; zeichnen(); } });
  DK.schnitt(L.filter, "Berufsgruppe", "dropdown", { breite: 170, wert: "alle", optionen: [["alle", "Alle"], ...BG.map((n, i) => [String(i), n])],
    onChange: v => { S.bg = v; S.monat = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Zeitraum");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027, Montageservice (Kostenstelle 5100)");
  const bSt = DK.box("v-stunden", 16, 130, 530, 266);
  el("div", { class: "rh-vlinie", style: "left:556px;top:130px;height:266px" }, document.getElementById("seite"));
  const bKz = DK.box("v-kennzahlen", 566, 130, 442, 266);
  DK.haarlinie(404);
  const bTab = DK.box("v-tabelle", 16, 412, 992, 230);

  /* ---------- Stunden je Monat ---------- */
  function stunden(ziel, W, H) {
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": "Stunden je Monat" }, ziel);
    const lw = 70, oben = 30, unten = 22, PH = H - oben - unten, slot = (W - lw) / 6, bw = Math.min(36, slot * 0.45);
    const daten = MON.map((_, j) => ({ soll: wert("ist", "soll", nls(), [j]), seg: SEG.map(s => wert("ist", s[0], nls(), [j])) }));
    const max = Math.max(...daten.map(d => Math.max(d.soll, d.seg.reduce((a, b) => a + b, 0))), 1e-9) * 1.06;
    const sy = v => oben + PH - v / max * PH;
    const segY = [];
    daten.forEach((d, j) => {
      const cx = lw + slot * j + slot / 2, blass = S.monat != null && S.monat !== j;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), ...(j === 5 ? { id: "st-juni" } : {}) }, svg);
      let y = sy(0), sum = 0;
      d.seg.forEach((v, k) => {
        const h = v / max * PH;
        sv("rect", { x: cx - bw / 2, y: y - h, width: bw, height: h, fill: SEG[k][2], ...(j === 5 && k !== 1 ? { id: k ? "st-leer-juni" : "st-prod-juni" } : {}) }, g);
        if (k) sv("line", { x1: cx - bw / 2, x2: cx + bw / 2, y1: y, y2: y, stroke: "#FFFFFF", "stroke-width": 1 }, g);
        if (j === 0) segY[k] = y - h / 2;
        y -= h; sum += v;
      });
      const ys = sy(d.soll);
      sv("line", { x1: cx - bw / 2 - 6, x2: cx + bw / 2 + 6, y1: ys, y2: ys, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("text", { x: cx, y: 12, "text-anchor": "middle", style: "font-weight:bold" }, g, i0(sum));
      sv("text", { x: cx, y: H - 4, "text-anchor": "middle" }, g, MON[j]);
      const hit = sv("rect", { x: lw + slot * j, y: 0, width: slot, height: H, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.monat = S.monat === j ? null : j; zeichnen(); });
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(j)} 2027, ${wo()}${wer()}`, `Sollstunden ${i0(d.soll)} · Ist-Stunden ${i0(sum)}`,
        ...SEG.map((s, k) => `${s[1]} ${i0(d.seg[k])} h (${zahl(sum ? d.seg[k] / sum * 100 : 0, 0)} %)`),
        `Produktivität ${d.soll ? pc(d.seg[0] / d.soll) : "–"}`, "Klick hebt den Monat hervor"]);
    });
    sv("text", { x: lw - 10, y: 12, "text-anchor": "end", class: "muted", id: "st-ist" }, svg, "Ist");
    // Beschriftung der Stundenarten links der ersten Säule, von oben nach unten mit Mindestabstand 16 px
    let frei = sy(daten[0].soll) + 18;
    [2, 1, 0].forEach(k => { const y = Math.max(segY[k], frei); frei = y + 16;
      sv("text", { x: lw - 10, y, dy: "0.35em", "text-anchor": "end", class: "muted" }, svg, SEG[k][1]); });
    const ls = daten[0], yl = sy(ls.soll);
    sv("text", { x: lw - 10, y: yl, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold", id: "st-soll" }, svg, "Soll");
    sv("line", { x1: lw - 4, x2: W, y1: Math.round(sy(0)) + 0.5, y2: Math.round(sy(0)) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return daten;
  }

  /* ---------- Kennzahlen ---------- */
  function kennzahlen() {
    const k = sz => ({ prod: quote(sz, "produktiv", "soll"), ausl: quote(sz, "ist", "soll"), mehr: quote(sz, "mehrarbeit", "soll"),
                       fehl: (() => { const d = wert(sz, "soll"); return d ? (wert(sz, "krank") + wert(sz, "sonstige")) / d : null; })() });
    const i = k("ist"), p = k("plan"), v = k("vj");
    return [
      { key: "prod", label: "Produktivität", einheit: "produktive / Sollstunden", ist: i.prod, plan: p.prod, vj: v.prod, fmt: pc, modus: "pp", richtung: 1,
        hinweis: "wie Produktivität Montage im Start-Cockpit" },
      { key: "ausl", label: "Kapazitätsauslastung", einheit: "Ist- / Sollstunden", ist: i.ausl, plan: p.ausl, vj: v.ausl, fmt: pc, modus: "pp", richtung: 1,
        hinweis: "Ist = Soll − Urlaub − Krankheit − Sonstiges + Mehrarbeit" },
      { key: "mehr", label: "Mehrarbeitsquote", einheit: "Mehrarbeit / Sollstunden", ist: i.mehr, plan: p.mehr, vj: v.mehr, fmt: pc, modus: "pp", richtung: -1 },
      { key: "fehl", label: "Fehlzeitenquote", einheit: "Krankheit, Sonstiges", ist: i.fehl, plan: p.fehl, vj: v.fehl, fmt: pc, modus: "pp", richtung: -1,
        hinweis: "Krankheit und sonstige Abwesenheit / Sollstunden, ohne Urlaub" },
    ];
  }

  /* ---------- Tabelle je Niederlassung ---------- */
  const SPALTEN = [
    { key: "nl", titel: "Niederlassung", breite: 104, id: "sp-nl" }, { key: "soll", titel: "Soll", breite: 72, fmt: i0 }, { key: "ist", titel: "Ist", breite: 72, fmt: i0 },
    { key: "ausl", titel: "Ist/Soll", breite: 96, typ: "anteil", textBreite: 48, id: "sp-ausl" },
    { key: "produktiv", titel: "produktiv", breite: 76, fmt: i0 }, { key: "indirekt", titel: "indirekt", breite: 66, fmt: i0 },
    { key: "leerzeit", titel: "Leerzeit", breite: 70, fmt: i0, id: "sp-leer" },
    { key: "prod", titel: "Produktivität", breite: 100, typ: "anteil", textBreite: 48, id: "sp-prod" },
    { key: "dpl", titel: "ΔPL", breite: 88, typ: "delta", richtung: 1, nk: 1, textBreite: 44, fmt: v => delta(v, 1), id: "sp-dpl" },
    { key: "mehr", titel: "Mehrarbeit", breite: 82, fmt: i0 }, { key: "zus", titel: "Zuschläge", breite: 76, fmt: i0 },
    { key: "fehl", titel: "Fehlzeiten", breite: 80, fmt: i0 },
  ];
  function zeile(nl) {
    const w = f => wert("ist", f, nl), soll = w("soll"), pp = quote("plan", "produktiv", "soll", nl);
    return { soll, ist: w("ist"), ausl: soll ? w("ist") / soll : null, produktiv: w("produktiv"), indirekt: w("indirekt"), leerzeit: w("leerzeit"),
             prod: soll ? w("produktiv") / soll : null, dpl: soll && pp != null ? (w("produktiv") / soll - pp) * 100 : null, plan: pp,
             mehr: w("mehrarbeit"), zus: w("zuschlag"), fehl: w("krank") + w("sonstige") };
  }

  function zeichnen() {
    L.kopfNeu({ untertitel: `Montageservice · ${wo()}${wer()} · Januar–Juni 2027` });
    // Stunden
    const ist = wert("ist", "ist"), leer = wert("ist", "leerzeit"), soll = wert("ist", "soll");
    let bot;
    if (S.monat != null) {
      const j = S.monat, a = wert("ist", "ist", nls(), [j]), s = wert("ist", "soll", nls(), [j]), pr = wert("ist", "produktiv", nls(), [j]);
      bot = `${RAHMEN.monat(j)}: ${i0(a)} Ist- bei ${i0(s)} Sollstunden, davon ${zahl(a ? pr / a * 100 : 0, 0)}${NBSP}% produktiv`;
    } else bot = PJH.passt([`${i0(ist)} Ist- bei ${i0(soll)} Sollstunden; ${zahl(ist ? leer / ist * 100 : 0, 0)}${NBSP}% Leerzeit (Warten, Anfahrt)`,
                            `${zahl(ist ? leer / ist * 100 : 0, 0)}${NBSP}% der Ist-Stunden sind Leerzeit`], 530);
    let v = DK.visual(bSt, { titel: "Stunden je Monat", einheit: "Ist nach Stundenart, Soll als Strich", botschaft: bot });
    stunden(v.flaeche, v.breite, v.hoehe);
    // Kennzahlen
    const z = kennzahlen(), kp = z[0];
    const sel = S.kz && z.find(x => x.key === S.kz);
    const bk = !kp.ist ? "keine Stunden in dieser Auswahl"
      : sel ? `${sel.label} ${sel.fmt(sel.ist)}, ${delta((sel.ist - sel.plan) * 100, 1, NBSP + "%-Pkt.")} zum Plan`
      : PJH.passt([`Produktivität ${delta((kp.ist - kp.plan) * 100, 1, NBSP + "%-Pkt.")} zum Plan bei ${pc(z[2].ist)} Mehrarbeit`,
                   `Produktivität ${delta((kp.ist - kp.plan) * 100, 1, NBSP + "%-Pkt.")} zum Plan`], 442);
    v = DK.visual(bKz, { titel: "Kennzahlen", einheit: "%, ΔPL und ΔVJ in %-Pkt.", botschaft: bk });
    const h = x => (x == null ? null : x * 100);
    const zb = z.map(x => ({ ...x, ist: h(x.ist), plan: h(x.plan), vj: h(x.vj), fmt: w => zahl(w, 1) + NBSP + "%", modus: "abs", dnk: 1, dsuffix: "" }));
    PJH.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: zb, labelBreite: 168, spalten: [["Ist", 62], ["ΔPL", 58], ["ΔVJ", 58]],
      auswahl: S.kz, onClick: k => { S.kz = S.kz === k ? null : k; zeichnen(); }, id: "bu" });
    // Tabelle
    const r = NL.map((n, i) => ({ i, n, w: zeile([i]) })).filter(x => x.w.soll > 0.5);
    const sum = zeile(NL.map((_, i) => i));
    const pr = r.filter(x => x.w.soll > 1000).sort((a, b) => b.w.prod - a.w.prod);
    v = DK.visual(bTab, { titel: "Stunden je Niederlassung", einheit: "Januar–Juni 2027, Stunden, ΔPL der Produktivität in %-Pkt.",
      botschaft: pr.length > 1 ? `Produktivität von ${pc(pr[pr.length - 1].w.prod)} (${pr[pr.length - 1].n}) bis ${pc(pr[0].w.prod)} (${pr[0].n}); Leerzeit gesamt ${i0(sum.leerzeit)} Stunden` : "Stunden der Niederlassungen" });
    PJH.tabelle(v.flaeche, { spalten: SPALTEN, zeilenhoehe: 20, auswahl: S.nl === "alle" ? null : +S.nl,
      zeilen: r.map(x => ({ key: x.i, label: x.n, werte: x.w })).concat([{ key: "summe", id: "z-summe", label: "Summe", werte: sum, summe: true }]),
      onClick: k => { S.nl = S.nl === String(k) ? "alle" : String(k); nlSelect.value = S.nl; S.monat = null; zeichnen(); },
      tooltip: zl => { if (zl.summe) return null; const w = zl.werte;
        return [`Niederlassung ${zl.label}${wer()}`, `Soll ${i0(w.soll)} · Ist ${i0(w.ist)} Stunden (${pc(w.ausl)})`,
          `produktiv ${i0(w.produktiv)} · indirekt ${i0(w.indirekt)} · Leerzeit ${i0(w.leerzeit)}`,
          `Produktivität ${pc(w.prod)}, Plan ${w.plan == null ? "–" : pc(w.plan)}`, `Mehrarbeit ${i0(w.mehr)} · Zuschlagsstunden ${i0(w.zus)} · Fehlzeiten ${i0(w.fehl)}`,
          "Klick wählt die Niederlassung"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-stunden", anker: "links", versatz: [470, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Botschaften nennen den Anteil der Leerzeit, die Produktivität gegenüber dem Plan und die Spanne zwischen den Niederlassungen. Das Original zeigte vier Linien ohne Deutung." },
      { nr: 2, ziel: "st-prod-juni", versatz: [-4, 30], regel: "EXPRESS – Passende Darstellung", titel: "Gestapelte Säulen statt Linien",
        text: "Die Ist-Stunden sind in produktiv, indirekt und Leerzeit zerlegt, die Sollstunden stehen als Strich darüber – so ist sichtbar, wohin die Zeit geht. Im Original waren Soll, Ist, produktive und indirekte Stunden vier gleichrangige Linien in vier Farben; dass produktiv + indirekt nicht das Ist ergibt, blieb verborgen." },
      { nr: 3, ziel: "bu-kopf", versatz: [-200, 0], regel: "UNIFY – Semantische Notation", titel: "Bullet-Charts wie im Start-Cockpit",
        text: "Produktivität und Kapazitätsauslastung sind Bullet-Charts mit Plan als Strich und Vorjahr grau, Abweichungen nach Wirkung gefärbt – höhere Mehrarbeit und Fehlzeiten sind ungünstig. Das Original zeigte eine rote Linie unbekannter Bedeutung." },
      { nr: 4, ziel: "bu-ausl", versatz: [-150, -14], regel: "CHECK – Visuelle Integrität", titel: "Eindeutige Begriffe",
        text: "„Kapazitätsauslastung“ = Ist- / Sollstunden des Montagepersonals; der Begriff „Auslastungsgrad“ ist im Cockpit den Anlagen vorbehalten. Die Produktivität (70,7 %) ist dieselbe wie im Start-Cockpit Projekte. Im Original lag die Summe der Auslastungsgrade über dem Wert fast aller Niederlassungen." },
      { nr: 5, ziel: "sp-dpl", versatz: [0, -4], regel: "EXPRESS – Passende Darstellung", titel: "Balken ab Null, Abweichung an der Nulllinie",
        text: "Kapazitätsauslastung und Produktivität sind Balken ab Null, die Abweichung zum Plan ein Balken nach Wirkung. Das Original färbte die Auslastung auf einer Rot-Gelb-Grün-Skala." },
      { nr: 6, ziel: "st-leer-juni", versatz: [0, 6], regel: "CONDENSE – Informationsdichte", titel: "Leerzeit als eigene Spalte",
        text: "Soll, Ist, produktiv, indirekt und Leerzeit ergeben zusammen die Stundenbilanz; die Plan-Produktivität steht im Tooltip, ihre Abweichung in der Spalte ΔPL." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Rahmen, Gitter und Stempel",
        text: "Diagrammrahmen, Gitternetz, schwarze Balken über den Spaltenköpfen und der Stempel entfallen. Die Niederlassungen sind die des Cockpits (sieben statt zehn)." },
      { nr: 8, ziel: "z-summe", anker: "links", versatz: [110, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Auswahl über Tabelle und Datenschnitt",
        text: "Ein Klick auf eine Niederlassung wählt sie für Säulen und Kennzahlen, wie der Datenschnitt; die Berufsgruppe (Monteure, Elektriker, Bauleiter) ersetzt die „Personalgruppe“ des Originals." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Stundentabelle (Szenario, Monat, Niederlassung, Berufsgruppe, Stundenarten) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Niederlassung, Berufsgruppe" },
      { id: "B", ziel: "v-stunden", versatz: [-40, 0], titel: "Stunden je Monat", visual: "Gestapeltes Säulendiagramm mit Linie (Kombidiagramm)",
        felder: "X: Monat; Werte: produktiv, indirekt, Leerzeit; Linie: Sollstunden (nur Markierung als Strich)", format: "produktiv #3A3F44, indirekt #A9A9A9, Leerzeit #D4D4D4; Datenbeschriftung Summe" },
      { id: "C", ziel: "v-kennzahlen", versatz: [-40, 0], titel: "Kennzahlen als Bullet-Charts", visual: "Gruppiertes Balkendiagramm mit Fehlerbalken je Kennzahl",
        felder: "Produktivität, Kapazitätsauslastung, Mehrarbeitsquote, Fehlzeitenquote (Ist, Plan, Vorjahr)", hinweis: "Produktivität = DIVIDE([produktiv]; [Soll]); Wirkung bei Mehrarbeit und Fehlzeiten umgekehrt." },
      { id: "D", ziel: "sp-nl", anker: "links", versatz: [60, -4], titel: "Stunden je Niederlassung", visual: "Tabelle",
        felder: "Niederlassung, Soll, Ist, Ist/Soll, produktiv, indirekt, Leerzeit, Produktivität, ΔPL, Mehrarbeit, Zuschläge, Fehlzeiten",
        format: "Datenbalken für Ist/Soll und Produktivität (0 bis 1), ΔPL mit Farbe nach Wirkung; Gesamtzeile ein", hinweis: "Interaktion „Filtern“ auf Säulen und Kennzahlen." },
    ],
    theme: DK.thema(),
    csv: { name: "projekt_ressourcen_daten.csv", text: () => {
      const c = v => String(v).replace(".", ","), F = DATA.felder;
      const z = ["Szenario;Jahr;Monat;Niederlassung;Berufsgruppe;" + F.map(f => f.charAt(0).toUpperCase() + f.slice(1) + (f === "fte" ? "" : "_Std")).join(";")];
      [["ist", "Ist", 2027], ["plan", "Plan", 2027], ["vj", "Ist", 2026]].forEach(([sz, n, j]) => NL.forEach((nl, a) => BG.forEach((bg, b) => {
        for (let m = 0; m < 6; m++) z.push([n, j, m + 1, nl, bg, ...F.map(f => c(W0[sz][f][a][b][m]))].join(";"));
      })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const r = NL.map((n, i) => [n, zeile([i])]).concat([["Summe", zeile(NL.map((_, i) => i))]]);
      const p = v => (v == null ? "–" : pc(v));
      return [
        { titel: `Stunden je Monat – ${wo()}${wer()}`, kopf: ["Monat", "Soll", "Ist", "produktiv", "indirekt", "Leerzeit"],
          zeilen: MON.map((m, j) => [m, ...["soll", "ist", "produktiv", "indirekt", "leerzeit"].map(f => i0(wert("ist", f, nls(), [j])))]) },
        { titel: "Kennzahlen", kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"], zeilen: kennzahlen().map(k => [k.label, p(k.ist), p(k.plan), p(k.vj)]) },
        { titel: "Stunden je Niederlassung", kopf: ["Niederlassung", "Soll", "Ist", "Ist/Soll", "produktiv", "indirekt", "Leerzeit", "Produktivität", "Plan", "Mehrarbeit", "Zuschläge", "Fehlzeiten"],
          zeilen: r.map(([n, w]) => [n, i0(w.soll), i0(w.ist), p(w.ausl), i0(w.produktiv), i0(w.indirekt), i0(w.leerzeit), p(w.prod), p(w.plan), i0(w.mehr), i0(w.zus), i0(w.fehl)]) },
      ];
    },
  });
  zeichnen();
})();
