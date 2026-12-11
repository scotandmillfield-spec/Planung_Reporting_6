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
/* Abb. 3.154 „Projekterfolg“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Projekterfolgsrechnung eines Objektprojekts (Auftrag, Nachträge, Plan gesamt, Ist, Rest, Forecast, ΔPL) vom Umsatz
   bis zum Ergebnis nach kalkulatorischen Zinsen, Kostenbrücke Plan → Forecast und Earned-Value-Analyse.
   Daten: projekterfolg.json aus daten_projekterfolg.py. Datenschnitt Projekt (auch per URL ?projekt=P2605);
   Klick auf eine Zeile hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, sv, tw, FARBE } = DK;
  const NL = DATA.nl, GT = DATA.gt, PJ = DATA.projekte;
  const STATUS = { "in Arbeit": "Umsetzung", "abgeschlossen": "erledigt" };
  const start = PJH.param("projekt");
  const S = { projekt: PJ.some(p => p.id === start) ? start : DATA.standard, auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const i0 = v => zahl(v, 0), i2 = v => zahl(v, 2);
  const P = () => PJ.find(p => p.id === S.projekt);
  // Zeile, Titel, Wirkungsrichtung, Zwischensumme, Erläuterung
  const ZEILEN = [
    ["umsatz", "Umsatz", 1, false, "Teilschluss- und Schlussrechnungen"],
    ["bestandsveraenderung", "Bestandsveränderung", 0, false, "Unfertige Leistung: Leistung nach Fertigstellungsgrad − Umsatz"],
    ["gesamtleistung", "= Gesamtleistung", 1, true, "Leistung nach Fertigstellungsgrad (POC)"],
    ["material", "Material", -1, false, "Handelsware und Material der Montage"],
    ["fremdleistung", "Fremdleistungen", -1, false, "Subunternehmer"],
    ["rohertrag", "= Rohertrag", 1, true, ""],
    ["montage", "Montage", -1, false, "Variable Kosten des Montageservice (Personal, Fahrzeuge, Reisen)"],
    ["db1", "= DB I", 1, true, "Projektergebnis nach Einzelkosten"],
    ["mgk", "Materialgemeinkosten", -1, false, "Zuschlag der Business Unit auf das Material"],
    ["fgk", "Fertigungsgemeinkosten", -1, false, "Zuschlag der Business Unit auf die Montage, einschließlich Leerzeit"],
    ["db2", "= DB II", 1, true, "Projektergebnis nach Gemeinkosten"],
    ["risikovorsorge", "Risikovorsorge", -1, false, "Kalkulatorisch: Erwartungswert der Netto-Risiken für die Restleistung (Abb. 3.157)"],
    ["ergebnis_risiko", "= Ergebnis nach Risiko", 1, true, ""],
    ["zinsen", "Kalkulatorische Zinsen", -1, false, `${zahl(DATA.zins * 100, 0)} % p. a. auf das im Projekt gebundene Kapital`],
    ["ergebnis_zinsen", "= Ergebnis nach Zinsen", 1, true, ""],
  ];

  const L = RAHMEN.seite({ legende: ["ist", "plan", "fc", "gut", "schlecht"], untertitel: "" });
  DK.schnitt(L.filter, "Projekt", "dropdown", { breite: 300, wert: S.projekt,
    optionen: PJ.map(p => [p.id, `${p.id} ${p.name}`]), onChange: v => { S.projekt = v; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Niederlassung · Projektleitung · Gebäudetyp · Status");
  const infoText = el("div", { style: "height:30px;line-height:30px;color:var(--text);white-space:nowrap" }, info);
  const bTab = DK.box("v-erfolg", 16, 130, 662, 512);
  el("div", { class: "rh-vlinie", style: "left:687px;top:130px;height:512px" }, document.getElementById("seite"));
  const bBr = DK.box("v-bruecke", 698, 130, 310, 250);
  DK.haarlinie(388, 698, 16);
  const bEv = DK.box("v-eva", 698, 396, 310, 246);

  const SPALTEN = [
    { key: "zeile", titel: "T€", breite: 186 },
    { key: "a", titel: "Auftrag", breite: 60, fmt: i0, id: "sp-auftrag" }, { key: "n", titel: "Nachträge", breite: 76, fmt: i0 },
    { key: "p", titel: "gesamt", breite: 60, fmt: i0 }, { key: "i", titel: "Ist", breite: 58, fmt: i0, id: "sp-ist" },
    { key: "r", titel: "Rest", breite: 58, fmt: i0 }, { key: "f", titel: "Forecast", breite: 68, fmt: i0, id: "sp-fc" },
    { key: "d", titel: "ΔPL", breite: 96, typ: "delta", nk: 0, textBreite: 48, id: "sp-delta" },
  ];
  const GRUPPEN = [{ titel: "", n: 1 }, { titel: "Plan", n: 3, id: "gr-plan" }, { titel: "Ist und Forecast", n: 3, id: "gr-ist" }, { titel: "", n: 1 }];

  /* ---------- Kostenbrücke Plan → Forecast (Kosten bis DB II) ---------- */
  const KOSTEN = ["material", "fremdleistung", "montage", "mgk", "fgk"];
  function bruecke(p) {
    const k = i => KOSTEN.reduce((s, z) => s + p.erfolg[z][i], 0);
    const a = k(0), n = k(1), pl = k(2), ist = k(3), rest = k(4), fc = k(5);
    return [
      { key: "a", label: "Auftrag", von: 0, bis: a, art: "plan", wert: a }, { key: "n", label: "Nachträge", von: a, bis: pl, art: "plan", wert: n, plus: true },
      { key: "p", label: "Plan gesamt", von: 0, bis: pl, art: "plan", wert: pl, summe: true },
      { key: "i", label: "Ist", von: 0, bis: ist, art: "ist", wert: ist }, { key: "r", label: "Restkosten", von: ist, bis: fc, art: "fc", wert: rest, plus: true },
      { key: "f", label: "Forecast", von: 0, bis: fc, art: "fc", wert: fc, summe: true },
      { key: "d", label: "ΔPL", von: pl, bis: fc, art: fc > pl ? "schlecht" : "gut", wert: fc - pl, delta: true },
    ];
  }
  function brueckeZeichnen(ziel, W, H, b) {
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": "Kostenbrücke Plan zu Forecast" }, ziel);
    const lw = 92, vw = 56, pw = W - lw - vw, rh = Math.floor(H / b.length), bh = Math.round(rh * 0.62);
    const max = Math.max(...b.map(x => Math.max(x.von, x.bis)), 1e-9), sx = v => lw + v / max * pw;
    b.forEach((x, i) => {
      const y = i * rh, yb = y + (rh - bh) / 2, x0 = sx(Math.min(x.von, x.bis)), w = Math.max(1, Math.abs(sx(x.bis) - sx(x.von)));
      const g = sv("g", { id: "br-" + x.key }, svg);
      sv("text", { x: 0, y: y + rh / 2, dy: "0.35em", style: x.summe ? "font-weight:bold" : "" }, g, x.label);
      if (x.art === "plan") sv("rect", { x: x0 + 0.5, y: yb + 0.5, width: Math.max(0, w - 1), height: bh - 1, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      else sv("rect", { x: x0, y: yb, width: w, height: bh, fill: FARBE[x.art] }, g);
      const t = x.delta ? delta(x.wert, 0) : (x.plus ? "+" : "") + i0(x.wert);
      sv("text", { x: sx(Math.max(x.von, x.bis)) + 5, y: y + rh / 2, dy: "0.35em",
                   style: (x.summe ? "font-weight:bold;" : "") + (x.delta ? `fill:${FARBE[x.art]}` : "") }, g, t);
      if (i < b.length - 1 && !x.summe) { const xn = Math.round(sx(x.bis)) + 0.5; sv("line", { x1: xn, x2: xn, y1: yb + bh, y2: yb + rh, stroke: "#8C8C8C", "stroke-width": 1 }, svg); }
      const hit = sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g);
      RAHMEN.tooltip(hit, () => [x.label + ", T€", `${t}`, "Kosten bis DB II: Material, Fremdleistungen, Montage, Material- und Fertigungsgemeinkosten"]);
    });
    sv("line", { x1: lw + 0.5, x2: lw + 0.5, y1: 0, y2: rh * b.length, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Earned-Value-Analyse ---------- */
  function evaZeichnen(ziel, W, H, p) {
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": "Earned-Value-Analyse" }, ziel);
    const lw = 138, vw = 50, pw = W - lw - vw, rh = 26, bh = 15;
    const z = [["Planwert", p.pv, "plan", "Plankosten der bis zum Stichtag geplanten Leistung"],
               ["Fertigstellungswert", p.ev, "ist", "Plankosten der erbrachten Leistung (Fertigstellungsgrad × Plankosten)"],
               ["Istkosten", p.ac, "ist", "Einzelkosten bis zum Stichtag (Material, Fremdleistungen, Montage)"]];
    const max = Math.max(...z.map(x => x[1]), 1e-9);
    z.forEach(([label, w, art, tip], i) => {
      const y = i * rh, yb = y + (rh - bh) / 2, bw = Math.max(1, w / max * pw);
      const g = sv("g", { id: "ev-" + i }, svg);
      sv("text", { x: 0, y: y + rh / 2, dy: "0.35em" }, g, label);
      if (art === "plan") sv("rect", { x: lw + 0.5, y: yb + 0.5, width: bw - 1, height: bh - 1, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      else sv("rect", { x: lw, y: yb, width: bw, height: bh, fill: FARBE.ist }, g);
      sv("text", { x: lw + bw + 5, y: y + rh / 2, dy: "0.35em" }, g, i0(w));
      RAHMEN.tooltip(sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g), () => [label + ", T€", i0(w), tip]);
    });
    const kz = [["SPI", p.spi, "Terminabweichung", p.sv, "Fertigstellungswert / Planwert"], ["CPI", p.cpi, "Kostenabweichung", p.cv, "Fertigstellungswert / Istkosten"]];
    kz.forEach(([n, v, dn, d, tip], i) => {
      const y = 3 * rh + 14 + i * 40, kl = DK.wirkung(v - 1, 1, 2), f = PJH.farbe(kl);
      const g = sv("g", { id: "ev-" + n.toLowerCase() }, svg);
      sv("text", { x: 0, y: y + 8, dy: "0.35em", style: "font-weight:bold" }, g, n);
      sv("text", { x: 42, y: y + 8, dy: "0.35em", style: `font-size:22px;font-weight:bold;fill:${f}` }, g, i2(v));
      sv("text", { x: 104, y: y + 1, dy: "0.35em", class: "muted" }, g, dn);
      sv("text", { x: 104, y: y + 18, dy: "0.35em", style: `fill:${f}` }, g, delta(d, 0, NBSP + "T€"));
      RAHMEN.tooltip(sv("rect", { x: 0, y: y - 10, width: W, height: 38, fill: "transparent" }, g), () => [n + " " + i2(v), tip, `${dn} ${delta(d, 0)} T€`]);
    });
  }

  function zeichnen() {
    const p = P(), e = p.erfolg, lauf = p.status === "in Arbeit";
    L.kopfNeu({ untertitel: `${p.id} ${p.name} · Projekterfolgsrechnung zum 30.06.2027` });
    infoText.textContent = `${NL[p.nl]} · ${p.pl} · ${GT[p.gt]} · ${STATUS[p.status]}`;
    const d2 = e.db2[5] - e.db2[2];
    let v = DK.visual(bTab, { titel: "Projekterfolgsrechnung", einheit: "T€, ΔPL = Forecast − Plan gesamt",
      botschaft: PJH.passt([`DB II laut Forecast ${i0(e.db2[5])} T€ statt ${i0(e.db2[2])} T€ im Plan (${delta(d2, 0)} T€); DB I ${i0(e.db1[5])} T€ statt ${i0(e.db1[2])} T€`,
                            `DB II laut Forecast ${i0(e.db2[5])} T€ statt ${i0(e.db2[2])} T€ im Plan`], 662) });
    PJH.tabelle(v.flaeche, { spalten: SPALTEN.map(s => (s.key === "d" ? { ...s, richtung: 1 } : s)), gruppen: GRUPPEN, zeilenhoehe: 26, auswahl: S.auswahl,
      zeilen: ZEILEN.map(([k, titel, ri, sum]) => { const w = e[k]; return { key: k, id: "z-" + k, label: titel, fett: sum, richtung: ri,
        werte: { a: w[0], n: w[1], p: w[2], i: w[3], r: w[4], f: w[5], d: w[5] - w[2] } }; }),
      onClick: k => { S.auswahl = S.auswahl === k ? null : k; zeichnen(); },
      tooltip: z => { const def = ZEILEN.find(x => x[0] === z.key), w = e[z.key];
        return [def[1].replace("= ", "") + ", T€", `Plan gesamt ${i0(w[2])} · Ist ${i0(w[3])} · Rest ${i0(w[4])} · Forecast ${i0(w[5])}`,
          `Forecast ${zahl(w[5] / e.gesamtleistung[5] * 100, 1)} % der Gesamtleistung (Plan ${zahl(w[2] / e.gesamtleistung[2] * 100, 1)} %)`, def[4], "Klick hebt hervor"].filter(Boolean); } });
    const b = bruecke(p), dk = b[6].wert;
    v = DK.visual(bBr, { titel: "Kosten bis DB II", einheit: "T€",
      botschaft: PJH.passt([`Forecast ${delta(dk / b[2].wert * 100, 1, NBSP + "%")} zum Plan (${delta(dk, 0)} T€)`, `${delta(dk, 0)} T€ zum Plan`], 310) });
    brueckeZeichnen(v.flaeche, v.breite, 196, b);
    v = DK.visual(bEv, { titel: "Earned-Value-Analyse", einheit: "T€",
      botschaft: lauf ? `${zahl(p.fg * 100, 0)}${NBSP}% fertig statt ${zahl(p.fgp * 100, 0)}${NBSP}% laut Plan` : `abgeschlossen; Kosten ${delta((1 / p.cpi - 1) * 100, 1, NBSP + "%")} zum Soll` });
    evaZeichnen(v.flaeche, v.breite, v.hoehe, p);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-erfolg", anker: "links", versatz: [470, 0], regel: "SAY – Botschaft vermitteln", titel: "Ergebnis des Projekts als Satz",
        text: "Die Botschaft nennt DB II und DB I laut Forecast gegenüber dem Plan. Im Original musste der Leser die Aussage aus neun Spalten mit roten Zahlen selbst ableiten." },
      { nr: 2, ziel: "gr-ist", versatz: [0, -3], regel: "UNIFY – Semantische Notation", titel: "Plan, Ist, Forecast in fester Ordnung",
        text: "Links der Plan (Auftrag + Nachträge), rechts Ist bis zum Stichtag, Rest und Forecast; in den Diagrammen ist Plan umrandet, Ist anthrazit, Forecast grau. Kosten stehen positiv, die Abweichung ist nach Wirkung gefärbt: Mehrkosten rot, obwohl ihr Vorzeichen positiv ist. Das Original färbte nach Vorzeichen." },
      { nr: 3, ziel: "sp-delta", versatz: [0, -4], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken je Zeile",
        text: "ΔPL steht als Balken an der Nulllinie mit einem Maßstab für alle Zeilen: So ist sichtbar, welche Kostenart den DB aufzehrt. Die Spalten „Ø FC %“ und „ΔFC-PL %“ des Originals stehen im Tooltip." },
      { nr: 4, ziel: "z-ergebnis_risiko", anker: "links", versatz: [190, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Stufen wie in der DB-Rechnung",
        text: "Bis DB II folgt die Rechnung dem DB-Schema des Cockpits (Rohertrag, DB I, DB II). Darunter stehen kalkulatorische Risikovorsorge und Zinsen; die Stufen heißen „Ergebnis nach Risiko“ und „nach Zinsen“, weil DB III im Cockpit das Ergebnis der Business Unit ist. Drohverluste und Rückstellungen des Originals sind zur Risikovorsorge zusammengefasst." },
      { nr: 5, ziel: "br-d", anker: "links", versatz: [2, 0], regel: "EXPRESS – Passende Darstellung", titel: "Brücke vom Plan zum Forecast",
        text: "Auftrag + Nachträge = Plan, Ist + Restkosten = Forecast, darunter die Abweichung – als waagerechte Brücke mit Beschriftung an jedem Balken. Das Original nutzte sieben Farben und eine Achse ohne Werte." },
      { nr: 6, ziel: "ev-spi", anker: "links", versatz: [286, 16], regel: "CHECK – Visuelle Integrität", titel: "Kennzahlen mit Herleitung",
        text: "Planwert, Fertigstellungswert und Istkosten stehen als Balken mit einem Maßstab über SPI und CPI; so ist nachvollziehbar, dass SPI = Fertigstellungswert / Planwert und CPI = Fertigstellungswert / Istkosten. Im Original hießen die Größen „Pl“, „Soll“ und „Ist“ ohne Erklärung." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gitter und Füllfarben",
        text: "Zellrahmen, orange hinterlegte Indexzellen, umrandete Prozentwerte und der Stempel entfallen; Zwischensummen sind fett. Die zehn Filterfelder sind ein Datenschnitt Projekt." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Projekterfolg (Projekt, Zeile, Auftrag, Nachträge, Plan, Ist, Rest, Forecast) wie in der CSV-Datei, Dimension Zeile mit Sortierung und Vorzeichen. Drillthrough-Ziel der Projektübersicht.",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitt Projekt", visual: "Datenschnitt (Dropdown, Einfachauswahl)", felder: "Projekt[Projekt_Nr und Name]" },
      { id: "B", ziel: "sp-auftrag", anker: "links", versatz: [-40, -4], titel: "Projekterfolgsrechnung", visual: "Matrix",
        felder: "Zeilen: Zeile (sortiert nach Position); Werte: Auftrag, Nachträge, Plan gesamt, Ist, Rest, Forecast, ΔPL",
        format: "Zwischensummen fett über bedingte Formatierung (Measure je Zeile); ΔPL als Datenbalken mit Farbe nach Wirkung (#00806B / #C62828)",
        hinweis: "ΔPL = [Forecast] − [Plan gesamt]; Farbe über ein Measure aus ΔPL × Wirkung der Zeile (+1 Leistung und Ergebnis, −1 Kosten); Zwischensummen als Measures mit SWITCH über die Zeile." },
      { id: "C", ziel: "v-bruecke", versatz: [-40, 0], titel: "Kostenbrücke", visual: "Wasserfalldiagramm (waagerecht: gestapeltes Balkendiagramm mit unsichtbarem Sockel)",
        felder: "Kategorie: Auftrag, Nachträge, Plan gesamt, Ist, Restkosten, Forecast, ΔPL; Werte: Sockel, Betrag",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F, ΔPL nach Wirkung; Datenbeschriftung außen" },
      { id: "D", ziel: "v-eva", versatz: [-40, 0], titel: "Earned-Value-Analyse", visual: "Gruppiertes Balkendiagramm und zwei Karten",
        felder: "Balken: Planwert, Fertigstellungswert, Istkosten; Karten: SPI, CPI mit Referenzbeschriftung Termin- bzw. Kostenabweichung",
        hinweis: "Fertigstellungswert = [Fertigstellungsgrad] × [Plankosten gesamt]; SPI = DIVIDE([Fertigstellungswert]; [Planwert]); CPI = DIVIDE([Fertigstellungswert]; [Istkosten])." },
    ],
    theme: DK.thema(),
    csv: { name: "projekterfolg_daten.csv", text: () => {
      const z = ["Projekt_Nr;Projekt;Zeile;Auftrag_Plan_TEUR;Nachtraege_Plan_TEUR;Plan_gesamt_TEUR;Ist_TEUR;Rest_TEUR;Forecast_TEUR"];
      PJ.forEach(p => DATA.zeilen.forEach(k => z.push([p.id, p.name, k, ...p.erfolg[k].map(v => String(v).replace(".", ","))].join(";"))));
      return z.join("\r\n"); } },
    tabellen: () => {
      const p = P();
      return [
        { titel: `Projekterfolgsrechnung ${p.id} ${p.name} (T€)`, kopf: ["Zeile", "Auftrag", "Nachträge", "Plan gesamt", "Ist", "Rest", "Forecast", "FC − Plan"],
          zeilen: ZEILEN.map(([k, t]) => [t, ...p.erfolg[k].map(i0), delta(p.erfolg[k][5] - p.erfolg[k][2], 0)]) },
        { titel: "Kosten bis DB II (T€)", kopf: ["Position", "Wert"], zeilen: bruecke(p).map(x => [x.label, x.delta ? delta(x.wert, 0) : i0(x.wert)]) },
        { titel: "Earned-Value-Analyse", kopf: ["Größe", "Wert"], zeilen: [["Planwert (T€)", i0(p.pv)], ["Fertigstellungswert (T€)", i0(p.ev)], ["Istkosten (T€)", i0(p.ac)],
          ["SPI", i2(p.spi)], ["CPI", i2(p.cpi)], ["Terminabweichung (T€)", delta(p.sv, 0)], ["Kostenabweichung (T€)", delta(p.cv, 0)], ["Fertigstellungsgrad", zahl(p.fg * 100, 1) + " %"]] },
      ];
    },
  });
  zeichnen();
})();
