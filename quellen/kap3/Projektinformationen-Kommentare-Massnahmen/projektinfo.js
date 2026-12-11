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
/* Abb. 3.153 „Projektinformationen/Kommentare/Maßnahmen“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Steckbrief eines Objektprojekts: Kennzahlenzeile (wie Abb. 3.151), Stammdaten, Kunde, Verantwortliche und
   Termine, Kommentar des Projektcontrollings und Maßnahmen mit Ticket, Verantwortung, Termin und Status.
   Daten: projektinfo.json aus daten_projektinfo.py. Datenschnitt Projekt (auch per URL ?projekt=P2605);
   Klick auf eine Maßnahme hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el } = DK;
  const NL = DATA.nl, GT = DATA.gt, PJ = DATA.projekte, ST = DATA.stichtag;
  const STATUS = { "in Arbeit": "Umsetzung", "abgeschlossen": "erledigt" };
  const start = PJH.param("projekt");
  const S = { projekt: PJ.some(p => p.id === start) ? start : DATA.standard, auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const i0 = v => zahl(v, 0), i2 = v => zahl(v, 2);
  const P = () => PJ.find(p => p.id === S.projekt);

  const L = RAHMEN.seite({ legende: ["ist", "gut", "schlecht"], untertitel: "" });
  DK.schnitt(L.filter, "Projekt", "dropdown", { breite: 300, wert: S.projekt,
    optionen: PJ.map(p => [p.id, `${p.id} ${p.name}`]), onChange: v => { S.projekt = v; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Niederlassung · Projektleitung · Gebäudetyp · Status");
  const infoText = el("div", { style: "height:30px;line-height:30px;color:var(--text);white-space:nowrap", id: "pj-attribute" }, info);
  const bKz = DK.box("v-kennzahlen", 16, 130, 992, 92);
  DK.haarlinie(230);
  const bInfo = DK.box("v-info", 16, 238, 992, 212);
  DK.haarlinie(458);
  const bKom = DK.box("v-kommentar", 16, 466, 332, 176);
  const bMas = DK.box("v-massnahmen", 368, 466, 640, 176);

  const SPALTEN = [
    { key: "name", titel: "Projekt", breite: 204 }, { key: "status", titel: "Status", breite: 86, typ: "text" },
    { key: "gw", titel: "Wert", breite: 80, fmt: i0 },
    { key: "db", titel: "DB II FC", breite: 100, typ: "delta", richtung: 1, nk: 0, fmt: i0, textBreite: 50 },
    { key: "cpi", titel: "CPI", breite: 48, typ: "farbzahl", basis: 1, richtung: 1, nk: 2, fmt: i2, id: "sp-cpi" },
    { key: "spi", titel: "SPI", breite: 48, typ: "farbzahl", basis: 1, richtung: 1, nk: 2, fmt: i2 },
    { key: "fg", titel: "Fertigstellung", breite: 100, typ: "anteil", textBreite: 50 },
    { key: "verzug", titel: "Verzug", breite: 100, typ: "delta", richtung: -1, nk: 0, textBreite: 46 },
    { key: "fakt", titel: "Fakturierung", breite: 100, typ: "anteil", textBreite: 50 },
    { key: "cf", titel: "Cashflow", breite: 70, fmt: i0 }, { key: "risiko", titel: "Risiko", breite: 56, fmt: i0 },
  ];
  const M_SPALTEN = [
    { key: "ticket", titel: "Ticket", breite: 66, id: "sp-ticket" }, { key: "text", titel: "Maßnahme", breite: 284, typ: "text" },
    { key: "wer", titel: "verantwortlich", breite: 138, typ: "text", id: "sp-wer" }, { key: "termin", titel: "Termin", breite: 70, typ: "text" },
    { key: "status", titel: "Status", breite: 76, typ: "text" },
  ];

  function block(ziel, x, titel, zeilen, id) {
    const b = el("div", { style: `position:absolute;left:${x}px;top:0`, id }, ziel);
    el("div", { style: "font-weight:bold;margin-bottom:3px" }, b, titel);
    const t = el("table", { class: "pj-info" }, b);
    zeilen.forEach(([k, v]) => { const tr = el("tr", {}, t); el("td", {}, tr, k); el("td", {}, tr, v); });
    return b;
  }
  const tage = n => zahl(n, 0);

  function zeichnen() {
    const p = P(), lauf = p.status === "in Arbeit";
    L.kopfNeu({ untertitel: `${p.id} ${p.name} · Kennzahlen zum 30.06.2027` });
    infoText.textContent = `${NL[p.nl]} · ${p.pl} · ${GT[p.gt]} · ${STATUS[p.status]}`;
    // Kennzahlenzeile
    let v = DK.visual(bKz, { titel: "Kennzahlen des Projekts", einheit: "Wert, DB II laut Forecast und Cashflow in T€, Verzug in Tagen",
      botschaft: lauf ? `${zahl(p.fg * 100, 0)}${NBSP}% fertig (Plan ${zahl(p.fgp * 100, 0)}${NBSP}%), Kosten ${delta((1 / p.cpi - 1) * 100, 0, NBSP + "%")} zum Soll, Ende ${delta(p.verzug, 0)} Tage zum Plan`
                      : `abgenommen am ${PJH.datum(p.ef)} (${delta(p.verzug, 0)} Tage zum Plan), DB II ${i0(p.db2fc)} T€ bei ${i0(p.gw)} T€ Gesamtwert` });
    PJH.tabelle(v.flaeche, { spalten: SPALTEN, zeilenhoehe: 20, zeilen: [{ key: p.id, label: p.name, ohneBalken: true,
      werte: { status: STATUS[p.status], gw: p.gw, db: p.db2fc, cpi: p.cpi, spi: p.spi, fg: p.fg, verzug: p.verzug, fakt: p.fakt / p.gw, cf: p.cf, risiko: p.rn } }],
      tooltip: () => [`${p.id} ${p.name}`, `Planwert ${i0(p.pv)} · Fertigstellungswert ${i0(p.ev)} · Istkosten ${i0(p.ac)} T€`,
        `CPI = Fertigstellungswert / Istkosten, SPI = Fertigstellungswert / Planwert`, `Risikoindex netto ${p.rn} (brutto ${p.rb})`] });
    // Projektinformationen
    const dPlan = p.ep - p.bp, dFc = p.ef - p.bi, dIst = (lauf ? ST : p.ef) - p.bi;
    v = DK.visual(bInfo, { titel: "Projektinformationen", einheit: "Auftrag, Kunde, Verantwortliche und Termine",
      botschaft: `${p.info.vertragstyp} über ${i0(p.aw)} T€${p.nt ? ` und ${i0(p.nt)} T€ Nachträge` : ", ohne Nachträge"}; Laufzeit ${tage(dFc)} statt ${tage(dPlan)} Tage` });
    block(v.flaeche, 0, "Auftrag", [["Angebot", p.info.angebot], ["Auftrag", p.info.auftrag], ["Angebot erstellt von", p.info.angebotsersteller],
      ["Vertragstyp", p.info.vertragstyp], ["Auftragswert", `${i0(p.aw)} T€ + ${i0(p.nt)} T€ Nachträge`]], "in-auftrag");
    block(v.flaeche, 360, "Kunde und Objekt", [["Kunde", p.kunde], ["Auftraggeber", p.kg], ["Gebäudetyp", GT[p.gt]],
      ["Ort", `${p.info.ort}, ${p.info.land}`], ["Niederlassung", NL[p.nl]]], "in-kunde");
    block(v.flaeche, 702, "Verantwortliche", [["Projektleitung", p.pl], ["Bauleitung", p.info.bauleiter], ["Projektcontrolling", p.info.projektcontroller]], "in-verantw");
    const tb = el("div", { style: "position:absolute;left:702px;top:84px", id: "in-termine" }, v.flaeche);
    PJH.tabelle(tb, { zeilenhoehe: 19, spalten: [{ key: "t", titel: "Termine", breite: 72 }, { key: "b", titel: "Beginn", breite: 86, typ: "text" }, { key: "e", titel: "Ende", breite: 86, typ: "text" },
      { key: "d", titel: "Tage", breite: 46, fmt: tage }],
      zeilen: [{ key: "pl", label: "Plan", werte: { b: PJH.datum(p.bp), e: PJH.datum(p.ep), d: dPlan } },
               { key: "fc", label: lauf ? "Forecast" : "Ist", werte: { b: PJH.datum(p.bi), e: PJH.datum(p.ef), d: dFc } },
               ...(lauf ? [{ key: "ist", label: "Ist", werte: { b: PJH.datum(p.bi), e: "offen", d: dIst } }] : [])] });
    // Kommentar
    v = DK.visual(bKom, { titel: "Kommentar", einheit: `${p.info.projektcontroller}, 30.06.2027` });
    const kt = el("div", { style: "font-size:14px;line-height:19px", id: "km-text" }, v.flaeche);
    p.kommentar.forEach(s => el("p", { style: "margin:0 0 7px" }, kt, s));
    if (kt.offsetHeight > v.hoehe) console.error("Kommentar passt nicht in die Fläche");
    // Maßnahmen
    const m = p.massnahmen, offen = m.filter(x => x.status === "offen").length;
    v = DK.visual(bMas, { titel: "Maßnahmen", einheit: "Tickets des Projekts",
      botschaft: m.length ? `${m.length} ${m.length === 1 ? "Maßnahme" : "Maßnahmen"}, davon ${offen} offen und ${m.length - offen} in Arbeit; nächster Termin ${m.map(x => x.termin).sort()[0]}`
                          : "keine Maßnahmen erforderlich" });
    if (m.length) PJH.tabelle(v.flaeche, { spalten: M_SPALTEN, zeilenhoehe: 20, auswahl: S.auswahl,
      zeilen: m.map(x => ({ key: x.ticket, label: x.ticket, werte: x })),
      onClick: k => { S.auswahl = S.auswahl === k ? null : k; zeichnen(); },
      tooltip: z => [`${z.key} · ${z.werte.status}`, z.werte.text, `verantwortlich: ${z.werte.wer}`, `Termin ${z.werte.termin}`, "Klick hebt hervor"] });
    else el("div", { class: "muted", style: "color:var(--muted)" }, v.flaeche, "Das Projekt liegt im Plan; es sind keine Tickets offen.");
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", anker: "links", versatz: [676, 0], regel: "SAY – Botschaft vermitteln", titel: "Lage des Projekts in einem Satz",
        text: "Über der Kennzahlenzeile steht, wie weit das Projekt ist, wie stark die Kosten vom Soll abweichen und wann es endet. Das Original wiederholte nur die gefärbte Zeile der Projektübersicht." },
      { nr: 2, ziel: "v-kennzahlen", anker: "links", versatz: [520, 20], regel: "UNIFY – Semantische Notation", titel: "Dieselbe Zeile wie in der Übersicht",
        text: "Die Kennzahlen haben dieselben Spalten, Formate und Farben wie in Abb. 3.151: CPI und SPI unter 1,00 rot, Verzug in Tagen rot. So erkennt der Leser das Projekt aus der Übersicht wieder." },
      { nr: 3, ziel: "in-kunde", anker: "links", versatz: [156, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Vier Blöcke statt verstreuter Tabellen",
        text: "Die Stammdaten sind nach Auftrag, Kunde und Objekt, Verantwortlichen und Terminen geordnet. Im Original standen Firma, Sparte und Projektstatus zwischen den Kundendaten, die Kontaktdaten daneben." },
      { nr: 4, ziel: "in-termine", anker: "links", versatz: [-2, 0], regel: "CONDENSE – Informationsdichte", titel: "Termine mit Laufzeit",
        text: "Plan, Forecast und Ist stehen mit Beginn, Ende und Laufzeit in Tagen untereinander; die Botschaft nennt die Verlängerung. Das Original zeigte dieselben Angaben ohne Einheit." },
      { nr: 5, ziel: "v-kommentar", anker: "links", versatz: [310, 0], regel: "SAY – Botschaft vermitteln", titel: "Kommentar mit Ursache",
        text: "Der Kommentar nennt Ursache, Folge und Ausblick in ganzen Sätzen und ist mit Verfasserin und Datum versehen. Wertungen über Personen („zu unerfahren“) gehören nicht in einen Bericht und entfallen." },
      { nr: 6, ziel: "sp-wer", versatz: [-4, -4], regel: "EXPRESS – Passende Darstellung", titel: "Maßnahmen als Tabelle",
        text: "Jede Maßnahme hat ein Ticket, eine verantwortliche Stelle, einen Termin und einen Status. Im Original standen „Wer“ und „Wann“ im Fließtext, die Tickets als Liste ohne Bezug daneben." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Symbole und Kontaktdaten",
        text: "Lautsprecher-, Papierkorb- und Bearbeiten-Symbole, Telefonnummern und E-Mail-Adressen entfallen; sie gehören in das Ticketsystem bzw. Adressbuch. Die Filterfelder sind ein Datenschnitt Projekt, dessen Merkmale daneben stehen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Dimension Projekt (Stammdaten und Kennzahlen zum Stichtag), Tabellen Kommentar und Maßnahme wie in der CSV-Datei. Die Seite ist Drillthrough-Ziel der Projektübersicht (Feld Projekt_Nr).",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitt Projekt", visual: "Datenschnitt (Dropdown, Einfachauswahl)", felder: "Projekt[Projekt_Nr und Name]",
        hinweis: "Merkmale des Projekts daneben als Karte mit SELECTEDVALUE; beim Drillthrough setzt Power BI das Projekt automatisch." },
      { id: "B", ziel: "v-kennzahlen", versatz: [-60, 0], titel: "Kennzahlenzeile", visual: "Tabelle (eine Zeile)", felder: "wie Projektübersicht (Abb. 3.151)",
        format: "CPI und SPI mit bedingter Schriftfarbe; Fertigstellung und Fakturierung als Datenbalken (0 bis 1)" },
      { id: "C", ziel: "in-auftrag", versatz: [20, -2], titel: "Projektinformationen", visual: "Mehrzeilige Karte bzw. Tabelle je Block", felder: "Auftrag: Angebot, Auftrag, Angebotsersteller, Vertragstyp, Auftragswert; Kunde und Objekt; Verantwortliche",
        format: "Feldnamen #4D4D4D, Werte #1A1A1A, 10,5 pt, ohne Rahmen" },
      { id: "D", ziel: "in-termine", anker: "links", versatz: [-2, 0], titel: "Termine", visual: "Matrix", felder: "Zeilen: Plan, Forecast, Ist; Werte: Beginn, Ende, Laufzeit = DATEDIFF(Beginn; Ende; DAY)" },
      { id: "E", ziel: "v-kommentar", anker: "links", versatz: [310, 0], titel: "Kommentar", visual: "Tabelle ohne Kopf bzw. Textfeld mit dynamischem Wert", felder: "Kommentar[Text], gefiltert auf das Projekt und den Stand",
        hinweis: "Zum Erfassen von Kommentaren ein Rückschreib-Visual oder eine eingebettete App verwenden." },
      { id: "F", ziel: "sp-ticket", versatz: [30, -4], titel: "Maßnahmen", visual: "Tabelle", felder: "Maßnahme[Ticket], [Text], [Verantwortlich], [Termin], [Status]", format: "Sortierung nach Ticket; Web-URL des Tickets als Link-Spalte" },
    ],
    theme: DK.thema(),
    csv: { name: "projektinformationen_daten.csv", text: () => {
      const z = ["Projekt_Nr;Projekt;Satzart;Ticket;Text;Verantwortlich;Termin;Status"];
      PJ.forEach(p => { p.kommentar.forEach(s => z.push([p.id, p.name, "Kommentar", "", s, p.info.projektcontroller, "06/2027", ""].join(";")));
        p.massnahmen.forEach(m => z.push([p.id, p.name, "Maßnahme", m.ticket, m.text, m.wer, m.termin, m.status].join(";"))); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const p = P();
      return [
        { titel: `Kennzahlen ${p.id} ${p.name}`, kopf: ["Kennzahl", "Wert"], zeilen: [["Status", STATUS[p.status]], ["Gesamtwert (T€)", i0(p.gw)], ["DB II laut Forecast (T€)", i0(p.db2fc)],
          ["CPI", i2(p.cpi)], ["SPI", i2(p.spi)], ["Fertigstellung", zahl(p.fg * 100, 0) + " %"], ["Terminverzug (Tage)", delta(p.verzug, 0)], ["Fakturierung", zahl(p.fakt / p.gw * 100, 0) + " %"],
          ["Cashflow kumuliert (T€)", i0(p.cf)], ["Risikoindex netto", String(p.rn)]] },
        { titel: "Termine", kopf: ["", "Beginn", "Ende"], zeilen: [["Plan", PJH.datum(p.bp), PJH.datum(p.ep)], [p.status === "in Arbeit" ? "Forecast" : "Ist", PJH.datum(p.bi), PJH.datum(p.ef)]] },
        { titel: "Maßnahmen", kopf: ["Ticket", "Maßnahme", "verantwortlich", "Termin", "Status"], zeilen: p.massnahmen.map(m => [m.ticket, m.text, m.wer, m.termin, m.status]) },
      ];
    },
  });
  zeichnen();
})();
