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
/* Abb. 3.150 „Projekte Start-Cockpit“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Einstieg in das Projekt-Controlling der Objektprojekte: fünf Kernkennzahlen der 2027 laufenden Projekte als
   Bullet-Charts (DB-I-Quote, Produktivität der Montage, Ø Terminverzug, Fakturierungsgrad, Ø Risikoindex netto),
   der kumulierte DB I 2027 gegen Plan und Vorjahr und rechts die Navigation zu den Analyseseiten (Abb. 3.151–3.158).
   Daten: start_projekte.json aus daten_start_projekte.py (Cockpit-Basismodell + Bereichsmodul Projekte).
   Datenschnitt Niederlassung wirkt auf alle Kennzahlen. Klick auf Kennzahl oder Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const NL = DATA.nl, PJ = DATA.projekte, RS = DATA.ress, IST_BIS = 5;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { nl: "alle", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = v => zahl(v * 100, 1) + NBSP + "%";
  const projekte = () => PJ.filter(p => S.nl === "alle" || p.nl === +S.nl);
  const summe = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const h1 = a => a.slice(0, 6).reduce((s, v) => s + v, 0);
  const nlName = () => (S.nl === "alle" ? "Alle Niederlassungen" : "Niederlassung " + NL[+S.nl]);

  /* ---------- Kennzahlen der laufenden Projekte ---------- */
  function kennzahlen() {
    const P = projekte(), lauf = P.filter(p => p.laufend), vj = P.filter(p => p.laufend_vj);
    const q = (l, k) => { const L = summe(P, p => h1(p[l])); return L ? (L - summe(P, p => h1(p[k]))) / L : null; };
    const res = sz => { const i = S.nl === "alle" ? null : +S.nl, f = k => (i == null ? RS[sz][k].reduce((a, b) => a + b, 0) : RS[sz][k][i]);
                        return f("soll") ? f("produktiv") / f("soll") : null; };
    const anteil = (a, z, n) => (a.length ? summe(a, z) / summe(a, n) : null);
    const mittel = (a, f) => (a.length ? summe(a, f) / a.length : null);
    const tage = v => zahl(v, 1);
    return [
      { key: "db", label: "DB-I-Quote", einheit: "% der Leistung", ist: q("l27", "k27"), plan: q("lp27", "kp27"), vj: q("l26", "k26"),
        fmt: pc, modus: "pp", richtung: 1, hinweis: "(Leistung − Material − Fremdleistungen − Montage) / Leistung, Januar–Juni" },
      { key: "prod", label: "Produktivität Montage", einheit: "% der Sollstunden", ist: res("ist"), plan: res("plan"), vj: res("vj"),
        fmt: pc, modus: "pp", richtung: 1, hinweis: "Produktive Stunden / Sollstunden des Montageservice" },
      { key: "verzug", label: "Ø Terminverzug", einheit: "Tage je Projekt", ist: mittel(lauf, p => p.verzug), plan: lauf.length ? 0 : null,
        vj: mittel(vj, p => p.verzug), fmt: tage, modus: "abs", dnk: 1, dsuffix: NBSP + "Tage", richtung: -1, planName: "Ziel",
        hinweis: `Ende laut Forecast − Ende laut Plan, ${lauf.length} laufende Projekte` },
      { key: "fakt", label: "Fakturierungsgrad", einheit: "% des Gesamtwerts", ist: anteil(lauf, p => p.fakt, p => p.gw),
        plan: anteil(lauf, p => p.fakt_plan, p => p.aw), vj: anteil(vj, p => p.fakt_vj, p => p.gw), fmt: pc, modus: "pp", richtung: 1,
        hinweis: "Teilschluss- und Schlussrechnungen / Gesamtwert der laufenden Projekte" },
      { key: "risiko", label: "Ø Risikoindex netto", einheit: lauf.length ? `brutto ${zahl(mittel(lauf, p => p.rb), 1)}` : "",
        ist: mittel(lauf, p => p.rn), plan: null, vj: null, fmt: tage, modus: "abs", richtung: -1,
        hinweis: "Summe Ausmaß × Eintrittswahrscheinlichkeit je Projekt nach Maßnahmen; ohne Plan- und Vorjahreswert" },
    ];
  }

  /* ---------- DB I kumuliert ---------- */
  const kumuliert = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
  function deckung() {
    const P = projekte();
    const r = (l, k) => kumuliert(Array.from({ length: 12 }, (_, i) => summe(P, p => p[l][i] - p[k][i])));
    return { hr: r("l27", "k27"), plan: r("lp27", "kp27"), vj: r("l26", "k26") };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], navigation: "spalte",
                           untertitel: "Objektprojekte · Januar–Juni 2027 kumuliert" });
  const W = L.inhalt.b;
  DK.schnitt(L.filter, "Niederlassung", "dropdown", {
    optionen: [["alle", "Alle"], ...NL.map((n, i) => [String(i), n])], wert: S.nl, breite: 170,
    onChange: w => { S.nl = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Zeitraum");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027 kumuliert, Forecast bis Dezember");
  const bKz = DK.box("v-kennzahlen", 16, 130, W, 260);
  DK.haarlinie(398, 16, 1024 - 16 - W);
  const bDb = DK.box("v-db", 16, 406, W, 236);

  /* ---------- Botschaften ---------- */
  function botschaftKz(z) {
    const k = Object.fromEntries(z.map(x => [x.key, x]));
    if (k.db.ist == null) return "keine laufenden Projekte in dieser Niederlassung";
    if (S.auswahl && S.auswahl.typ === "kz") {
      const x = k[S.auswahl.key];
      if (x.ist == null) return `${x.label}: kein Wert in dieser Auswahl`;
      const d = r => (r == null ? "–" : x.modus === "pp" ? delta((x.ist - r) * 100, 1, NBSP + "%-Pkt.") : delta(x.ist - r, 1, x.dsuffix || ""));
      return x.key === "risiko" ? `Ø Risikoindex netto ${x.fmt(x.ist)} – Maßnahmen senken den Index von ${x.einheit}`
        : `${x.label}: ${x.fmt(x.ist)}, ${d(x.plan)} gegenüber ${x.planName || "Plan"}` + (x.vj == null ? "" : ` und ${d(x.vj)} gegenüber Vorjahr`);
    }
    const dq = (k.db.ist - k.db.plan) * 100;
    return PJH.passt([
      `DB-I-Quote ${pc(k.db.ist)} statt ${pc(k.db.plan)} im Plan; Projekte enden im Schnitt ${zahl(k.verzug.ist, 0)} Tage nach Plan`,
      `DB-I-Quote ${delta(dq, 1, NBSP + "%-Pkt.")} zum Plan, Ø Terminverzug ${zahl(k.verzug.ist, 0)} Tage`], W);
  }
  function botschaftDb(d) {
    if (S.auswahl && S.auswahl.typ === "monat") {
      const i = S.auswahl.key;
      return `${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}): DB I kumuliert ${zahl(d.hr[i], 0)} T€ – Plan ${zahl(d.plan[i], 0)}, Vorjahr ${zahl(d.vj[i], 0)}`;
    }
    const a = d.hr[IST_BIS], p = d.plan[IST_BIS];
    if (!p && !a) return "kein DB I in dieser Auswahl";
    const pr = p ? ` (${delta((a - p) / Math.abs(p) * 100, 0, NBSP + "%")})` : "";
    return PJH.passt([
      `DB I bis Juni ${zahl(a, 0)} T€ statt ${zahl(p, 0)} T€ im Plan${pr}; Forecast Dezember ${zahl(d.hr[11], 0)} T€, Plan ${zahl(d.plan[11], 0)} T€`,
      `DB I bis Juni ${zahl(a, 0)} T€ statt ${zahl(p, 0)} T€ im Plan${pr}`], W);
  }

  /* ---------- Säulen: DB I kumuliert (Ist/Forecast vor Plan), Vorjahr als Strich ---------- */
  function dbDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "DB I der Objektprojekte kumuliert 2027" }, ziel);
    const oben = 20, unten = 22, alle = [...d.hr, ...d.plan, ...d.vj];
    const max = Math.max(...alle, 1e-9) * 1.04, min = Math.min(0, ...alle) * 1.04;
    const neg = min < 0 ? 16 : 0, PH = hoehe - oben - unten - neg;
    const sy = v => oben + PH - (v - min) / (max - min) * PH, slot = breite / 12, bw = Math.min(22, slot * 0.38);
    const gS = sv("g", { id: "db-saeulen" }, svg), gV = sv("g", { id: "db-vj" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      const p = d.plan[i], a = d.hr[i], v = d.vj[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: Math.min(sy(p), sy(0)) + 0.5, width: bw - 1, height: Math.max(0, Math.abs(sy(0) - sy(p)) - 1),
                   fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: Math.min(sy(a), sy(0)), width: bw, height: Math.abs(sy(0) - sy(a)), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc,
                   ...(i === IST_BIS ? { id: "db-juni" } : {}) }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, gV);
      const yl = a >= 0 ? Math.min(sy(a), sy(v) - 2) - 5 : sy(a) + 14;
      sv("text", { x: cx + 1, y: yl, "text-anchor": "start", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, g, zahl(a, 0));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}), ${nlName()}`,
        `DB I kumuliert ${zahl(a, 0)} T€ · Plan ${zahl(p, 0)} · Vorjahr ${zahl(v, 0)}`,
        `ΔPL ${delta(a - p, 0)} T€ · ΔVJ ${delta(a - v, 0)} T€`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `Objektprojekte · ${S.nl === "alle" ? "alle Niederlassungen" : "Niederlassung " + NL[+S.nl]} · Januar–Juni 2027 kumuliert` });
    const z = kennzahlen();
    let v = DK.visual(bKz, { titel: "Kernkennzahlen Januar–Juni 2027", einheit: "laufende Projekte gegenüber Plan und Vorjahr", botschaft: botschaftKz(z) });
    PJH.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: z, labelBreite: 196,
      spalten: [["Ist", 74], ["ΔPL", 104], ["ΔVJ", 104]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: k => waehlen("kz", k) });
    const d = deckung();
    v = DK.visual(bDb, { titel: "DB I der Objektprojekte kumuliert 2027", einheit: "T€", botschaft: botschaftDb(d) });
    dbDiagramm(v.flaeche, v.breite, v.hoehe, d);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const csvZahl = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", anker: "links", versatz: [644, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Unter jedem Titel steht die Kernaussage: DB-I-Quote weit unter Plan, Projekte enden im Schnitt einen Monat zu spät, der DB I bleibt bis Dezember unter der Hälfte des Plans. Die Sätze werden aus den Daten berechnet und folgen dem Datenschnitt. Das Original zeigte nur rot oder grün gefärbte Werte." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Szenarien und Wirkung einheitlich",
        text: "Ist anthrazit, Plan als Strich bzw. Rahmen, Vorjahr hellgrau, Forecast grau; Abweichungen blaugrün (günstig) oder rot (ungünstig) nach ihrer Wirkung – ein höherer Terminverzug ist rot. Das Original nutzte Blau für den Plan, Orange für den Forecast und eine rote Linie unbekannter Bedeutung über jedem Balken." },
      { nr: 3, ziel: "bu-db", anker: "links", versatz: [196, -14], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts statt Einzeldiagrammen",
        text: "Jede Kennzahl ist ein Bullet-Chart: schmaler Ist-Balken, Vorjahr als breiter grauer Balken, Plan bzw. Ziel als Strich – rechts Ist und die Abweichungen als Zahl. Im Original waren es fünf Balkendiagramme mit eigenen Achsen, an denen Plan und Vorjahr nur geschätzt werden konnten." },
      { nr: 4, ziel: "bu-kopf", versatz: [-340, 0], regel: "CONDENSE – Informationsdichte", titel: "Fünf Kennzahlen in einem Visual",
        text: "Die fünf Kennzahlen stehen untereinander mit gemeinsamen Spalten für Ist, ΔPL und ΔVJ. Der Risikoindex steht netto (nach Maßnahmen), der Bruttowert daneben; das Original zeigte beide als eigene Balken." },
      { nr: 5, ziel: "bu-risiko", anker: "links", versatz: [196, -14], regel: "CHECK – Visuelle Integrität", titel: "Eine Zahlenbasis",
        text: "Alle Werte stammen aus dem gemeinsamen Datenmodell: Die DB-I-Quote von 4,7 % ist dieselbe wie in der Business-Unit-Analyse, der Risikoindex ist der Mittelwert der Projektwerte aus Abb. 3.157. Im Original stand ein Ø Risikoindex von 214,3 über Projekten, deren Index höchstens 98 betrug." },
      { nr: 6, ziel: "db-juni", anker: "links", versatz: [-6, -26], regel: "EXPRESS – Passende Darstellung", titel: "Kumulierte Säulen gegen Plan und Vorjahr",
        text: "Der kumulierte DB I steht als Säule vor dem Plan (Rahmen), das Vorjahr als Strich; ab Juli zeigt Grau den Forecast. Das Original mischte Säulen (Vorjahr, Ist) mit Linien (Plan, Forecast) in vier Farben und hatte keinen Titel mit Einheit." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel, Schatten und Verläufe",
        text: "Stempel, Info-Symbol, Verlaufsflächen, Gitternetze und die Reiter „Operativ, Strategisch, Planung“ entfallen. Der Kopf zeigt die Brotkrume „Projekte › Start-Cockpit“ und den Stand." },
      { nr: 8, ziel: "rh-nav-liste", anker: "links", versatz: [-4, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Navigation als gegliederte Liste",
        text: "Rechts stehen die Analyseseiten des Projekt-Controllings in der Reihenfolge des Buches, darunter die übrigen Bereiche – als Linkliste statt zehn schattierter Schaltflächen in zwei Kästen. „Leistung & Qualität“ und „Cash-Pooling“ haben keine eigene Seite und entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Projektmonate (Projekt, Monat, Szenario, Leistung, Einzelkosten) wie in der CSV-Datei, Dimension Projekt (Niederlassung, Status, Gesamtwert, Termine, Risikoindex), Stundentabelle des Montageservice.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zur übergeordneten Seite, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", titel: "Datenschnitt Niederlassung", visual: "Datenschnitt (Dropdown, Einfachauswahl)",
        felder: "Projekt[Niederlassung]", hinweis: "Die Stundentabelle des Montageservice über die Niederlassung mit der Projektdimension verbinden, damit der Datenschnitt auch auf die Produktivität wirkt." },
      { id: "C", ziel: "v-kennzahlen", versatz: [-60, 0], titel: "Kernkennzahlen als Bullet-Charts", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Werte: Vorjahr (breiter Balken #C9C9C9) und Ist (#3A3F44, Überlappung 100 %); Fehlerbalken: Plan als Strich; Tabelle rechts: Ist, ΔPL, ΔVJ",
        format: "Bedingte Schriftfarbe der Abweichungen nach Wirkung: #00806B / #C62828; Terminverzug und Risikoindex mit umgekehrter Wirkung",
        hinweis: "DB-I-Quote = DIVIDE([Leistung] − [Einzelkosten]; [Leistung]); Ø Terminverzug = AVERAGEX(laufende Projekte; [Ende Forecast] − [Ende Plan])." },
      { id: "D", ziel: "v-db", versatz: [-60, 0], titel: "DB I kumuliert", visual: "Gruppiertes Säulendiagramm mit Linie",
        felder: "X: Monat; Werte: DB I kumuliert Plan, DB I kumuliert Ist/Forecast (TOTALYTD); Linie: Vorjahr (nur Markierungen)",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Monat ≤ Stichtag); Überlappung 30 %" },
      { id: "E", ziel: "rh-nav-liste", anker: "links", versatz: [-4, 0], titel: "Navigation", visual: "Seitennavigator bzw. Schaltflächen mit Aktion „Seitennavigation“",
        felder: "Analyseseiten des Bereichs, Start-Cockpits der übrigen Bereiche, Startmenü", format: "Text 10,5 pt, unterstrichen, ohne Füllung und Schatten" },
    ],
    theme: DK.thema(),
    csv: { name: "projekte_start_cockpit_daten.csv", text: () => {
      const z = ["Projekt_Nr;Projekt;Niederlassung;Status;Jahr;Monat;Art;Leistung_TEUR;Einzelkosten_TEUR;Plan_Leistung_TEUR;Plan_Einzelkosten_TEUR"];
      PJ.forEach(p => [[2026, "l26", "k26"], [2027, "l27", "k27", "lp27", "kp27"]].forEach(([j, l, k, lp, kp]) => {
        for (let i = 0; i < 12; i++) {
          if (!(p[l][i] || (lp && p[lp][i]))) continue;
          z.push([p.id, p.name, NL[p.nl], p.status, j, i + 1, j === 2027 && i > 5 ? "Forecast" : "Ist", csvZahl(p[l][i]), csvZahl(p[k][i]),
                  lp ? csvZahl(p[lp][i]) : "", kp ? csvZahl(p[kp][i]) : ""].join(";"));
        }
      }));
      return z.join("\r\n"); } },
    tabellen: () => {
      const z = kennzahlen(), d = deckung();
      const dt = (x, r) => (r == null || x.ist == null ? "–" : x.modus === "pp" ? delta((x.ist - r) * 100, 1) + " %-Pkt." : delta(x.ist - r, 1));
      const f = (x, v) => (v == null ? "–" : x.fmt(v));
      return [
        { titel: `Kernkennzahlen Januar–Juni 2027 – ${nlName()}`, kopf: ["Kennzahl", "Ist", "Plan/Ziel", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: z.map(x => [x.label, f(x, x.ist), f(x, x.plan), f(x, x.vj), dt(x, x.plan), dt(x, x.vj)]) },
        { titel: `DB I kumuliert 2027 (T€) – ${nlName()}`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), zahl(d.hr[i], 0), zahl(d.plan[i], 0), zahl(d.vj[i], 0)]) },
      ];
    },
  });
  zeichnen();
})();
