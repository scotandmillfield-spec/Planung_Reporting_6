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
/* Abb. 3.155 „Projekttermine“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Oben die 2027 laufenden Objektprojekte mit Montagestunden (Soll der erbrachten Leistung, Ist), Beginn und Ende
   (Plan, Ist/Forecast, Abweichung in Tagen); unten der Terminplan des gewählten Projekts als Gantt-Diagramm in der
   Notation der Projektroadmap (Abb. 3.3): Plan umrandet, Ist anthrazit, Forecast grau, Überschreitung rot.
   Daten: projekttermine.json aus daten_projekttermine.py. Klick auf eine Projektzeile zeigt deren Terminplan und
   hebt sie hervor, Klick auf einen Vorgang hebt ihn hervor, Esc hebt auf; Projekt auch per URL ?projekt=P2605. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, sv, tw, FARBE } = DK;
  const NL = DATA.nl, PLN = DATA.pl, PJ = DATA.projekte, ST = DATA.stichtag;
  const STATUS = { "in Arbeit": "Umsetzung", "abgeschlossen": "erledigt" };
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const start = PJH.param("projekt");
  const S = { nl: "alle", pl: "alle", projekt: PJ.some(p => p.id === start) ? start : DATA.standard, auswahl: null, vorgang: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.auswahl || S.vorgang != null)) { S.auswahl = null; S.vorgang = null; zeichnen(); } });
  const i0 = v => zahl(v, 0);
  const P = () => PJ.find(p => p.id === S.projekt);
  const zeilen = () => PJ.filter(p => p.laufend && (S.nl === "alle" || p.nl === +S.nl) && (S.pl === "alle" || p.pl === S.pl))
    .sort((a, b) => (a.status === b.status ? a.bp - b.bp : a.status === "in Arbeit" ? -1 : 1));

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "fc", "gut", "schlecht"], untertitel: "Laufende Objektprojekte · Stand der Termine zum 30.06.2027" });
  const dd = (label, key, opt, breite) => DK.schnitt(L.filter, label, "dropdown", { breite, optionen: [["alle", "Alle"], ...opt], wert: "alle",
    onChange: v => { S[key] = v; S.auswahl = null; S.vorgang = null; const r = zeilen(); if (r.length && !r.some(p => p.id === S.projekt)) S.projekt = r[0].id; zeichnen(); } });
  dd("Niederlassung", "nl", NL.map((n, i) => [String(i), n]), 160);
  dd("Projektleiter", "pl", PLN.map(n => [n, n]), 160);
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Terminplan");
  const infoText = el("div", { style: "height:30px;line-height:30px;color:var(--text);white-space:nowrap" }, info);
  const bTab = DK.box("v-projekte", 16, 130, 992, 257);
  DK.haarlinie(395);
  const bGantt = DK.box("v-terminplan", 16, 403, 992, 239);

  const SPALTEN = [
    { key: "name", titel: "Projekt", breite: 206, id: "sp-projekt" }, { key: "status", titel: "Status", breite: 88, typ: "text" },
    { key: "hs", titel: "Soll", breite: 62, fmt: i0, id: "sp-hsoll" }, { key: "hi", titel: "Ist", breite: 62, fmt: i0 },
    { key: "hd", titel: "ΔSoll", breite: 86, typ: "delta", richtung: -1, nk: 0, textBreite: 46, fmt: v => delta(v, 0, NBSP + "%"), id: "sp-hdelta" },
    { key: "bp", titel: "Plan", breite: 86, typ: "text" }, { key: "bi", titel: "Ist", breite: 86, typ: "text" },
    { key: "bd", titel: "ΔPL", breite: 52, typ: "farbzahl", richtung: -1, nk: 0, fmt: v => delta(v, 0) },
    { key: "ep", titel: "Plan", breite: 86, typ: "text" }, { key: "ef", titel: "Ist/FC", breite: 86, typ: "text", id: "sp-ende" },
    { key: "ed", titel: "ΔPL", breite: 92, typ: "delta", richtung: -1, nk: 0, textBreite: 44, id: "sp-edelta" },
  ];
  const GRUPPEN = [{ titel: "", n: 2 }, { titel: "Montagestunden", n: 3, id: "gr-stunden" }, { titel: "Beginn", n: 3 }, { titel: "Ende", n: 3, id: "gr-ende" }];

  function botschaftTab(r) {
    if (!r.length) return "keine laufenden Projekte in dieser Auswahl";
    const a = S.auswahl && r.find(p => p.id === S.auswahl);
    if (a) return `${a.name}: Ende ${PJH.datum(a.ef)} statt ${PJH.datum(a.ep)} (${delta(a.verzug, 0)} Tage), Montagestunden ${delta((a.h_ist / a.h_soll - 1) * 100, 0, NBSP + "%")} zum Soll`;
    const spaet = r.filter(p => p.verzug > 0), max = r.slice().sort((x, y) => y.verzug - x.verzug)[0];
    const hs = r.reduce((s, p) => s + p.h_soll, 0), hi = r.reduce((s, p) => s + p.h_ist, 0);
    return PJH.passt([
      `${spaet.length} von ${r.length} Projekten enden später als geplant, am stärksten ${max.name} (${delta(max.verzug, 0)} Tage); Montagestunden ${delta((hi / hs - 1) * 100, 1, NBSP + "%")} zum Soll`,
      `${spaet.length} von ${r.length} Projekten enden später als geplant, am stärksten ${max.name} (${delta(max.verzug, 0)} Tage)`], 992);
  }

  /* ---------- Gantt ---------- */
  const ersterMonat = t => { const d = PJH.dat(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 864e5 - Date.UTC(2024, 0, 1) / 864e5; };
  const naechsterMonat = t => { const d = PJH.dat(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 864e5 - Date.UTC(2024, 0, 1) / 864e5; };
  function gantt(ziel, W, H, p) {
    const T = p.termine, n = T.length, kopf = 30, rh = Math.floor((H - kopf) / n);
    const svg = sv("svg", { width: W, height: kopf + rh * n, role: "img", "aria-label": "Terminplan " + p.name }, ziel);
    const SP = [["Vorgang", 202, "start"], ["Tage", 44, "end"], ["Fertig", 56, "end"], ["Beginn", 86, "end"], ["Ende", 86, "end"]];
    const x0 = SP.reduce((s, c) => s + c[1], 0) + 14, x1 = W - 4;
    const t0 = ersterMonat(Math.min(...T.map(t => Math.min(t.plan_von, t.ist_von)))), t1 = naechsterMonat(Math.max(...T.map(t => Math.max(t.plan_bis, t.fc_bis)), ST));
    const X = t => x0 + (t - t0) / (t1 - t0) * (x1 - x0);
    let xs = 0;
    const kg = sv("g", { id: "gt-kopf" }, svg);
    SP.forEach(([t, w, a]) => { sv("text", { x: a === "end" ? xs + w - 6 : xs, y: 25, "text-anchor": a, class: "muted" }, kg, t); xs += w; });
    // Monatsachse
    const ag = sv("g", { id: "gt-achse" }, svg);
    let m = t0, k = 0;
    const mw = (x1 - x0) / ((t1 - t0) / 30.44);
    while (m < t1 - 1) {
      const nm = naechsterMonat(m), d = PJH.dat(m), xa = X(m), xb = X(nm);
      if (d.getUTCMonth() === 0 || k === 0) {
        sv("text", { x: xa + 3, y: 11 }, ag, String(d.getUTCFullYear()));
        if (k > 0) sv("line", { x1: Math.round(xa) + 0.5, x2: Math.round(xa) + 0.5, y1: 0, y2: kopf + rh * n, stroke: "#D9D9D9", "stroke-width": 1 }, svg);
      }
      if (mw >= 26 || d.getUTCMonth() % 2 === 0) sv("text", { x: (xa + xb) / 2, y: 25, "text-anchor": "middle", class: "muted" }, ag, MON[d.getUTCMonth()]);
      m = nm; k++;
    }
    sv("line", { x1: 0, x2: W, y1: kopf - 1.5, y2: kopf - 1.5, stroke: "#3A3F44", "stroke-width": 1 }, svg);
    T.forEach((t, i) => {
      const y = kopf + i * rh, cy = y + rh / 2, blass = S.vorgang != null && S.vorgang !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "gt-" + i }, svg);
      sv("line", { x1: 0, x2: W, y1: y + rh - 0.5, y2: y + rh - 0.5, stroke: "#EFEFEF", "stroke-width": 1 }, g);
      const fett = t.ebene === 0 && T[i + 1] && T[i + 1].ebene === 1;
      sv("text", { x: t.ebene ? 14 : 0, y: cy, dy: "0.35em", style: fett ? "font-weight:bold" : "" }, g, t.vorgang);
      let xx = SP[0][1];
      [[String(p.status === "abgeschlossen" ? t.arbeitstage_fc : t.arbeitstage_plan)], [zahl(t.fertig * 100, 0) + NBSP + "%"],
       [PJH.datum(t.ist_von)], [PJH.datum(t.fc_bis)]].forEach(([v], c) => { xx += SP[c + 1][1]; sv("text", { x: xx - 6, y: cy, dy: "0.35em", "text-anchor": "end" }, g, v); });
      const ob = y + 3, ub = y + rh - 3, xp0 = X(t.plan_von), xp1 = X(t.plan_bis);
      sv("rect", { x: xp0 + 0.5, y: ob + 0.5, width: Math.max(1, xp1 - xp0 - 1), height: ub - ob - 1, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      const b = cy - 2, h = 4, istBis = Math.min(t.fc_bis, ST);
      if (t.ist_von < ST) sv("rect", { x: X(t.ist_von), y: b, width: Math.max(1, X(istBis) - X(t.ist_von)), height: h, fill: FARBE.ist }, g);
      if (t.fc_bis > ST) { const v0 = Math.max(ST, t.ist_von); sv("rect", { x: X(v0), y: b, width: Math.max(1, X(t.fc_bis) - X(v0)), height: h, fill: FARBE.fc }, g); }
      if (t.fc_bis > t.plan_bis) { const v0 = Math.max(t.plan_bis, t.ist_von); sv("rect", { x: X(v0), y: b, width: Math.max(1, X(t.fc_bis) - X(v0)), height: h, fill: FARBE.schlecht }, g); }
      const hit = sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.vorgang = S.vorgang === i ? null : i; zeichnen(); });
      const dEnde = t.fc_bis - t.plan_bis;
      RAHMEN.tooltip(hit, () => [t.vorgang, `Plan ${PJH.datum(t.plan_von)}–${PJH.datum(t.plan_bis)} (${t.arbeitstage_plan} Arbeitstage)`,
        `${p.status === "abgeschlossen" ? "Ist" : "Ist/Forecast"} ${PJH.datum(t.ist_von)}–${PJH.datum(t.fc_bis)} (${t.arbeitstage_fc} Arbeitstage)`,
        `Ende ${delta(dEnde, 0)} Tage zum Plan · ${zahl(t.fertig * 100, 0)} % fertig`, "Klick hebt hervor"]);
    });
    if (ST > t0 && ST < t1) {
      const xs2 = Math.round(X(ST)) + 0.5;
      sv("line", { x1: xs2, x2: xs2, y1: 14, y2: kopf + rh * n, stroke: "#1A1A1A", "stroke-width": 1, "stroke-dasharray": "3 2" }, svg);
      const lw = tw("Stichtag", 14, true), lx = xs2 + 4 + lw <= W ? xs2 + 4 : xs2 - 4 - lw;
      const mk = sv("g", { id: "gt-stichtag" }, svg);
      sv("rect", { x: lx - 2, y: 0, width: lw + 4, height: 14, fill: "#FFFFFF" }, mk);
      sv("text", { x: lx, y: 11, style: "font-weight:bold" }, mk, "Stichtag");
    }
  }
  function botschaftGantt(p) {
    if (p.status === "abgeschlossen") return `abgenommen am ${PJH.datum(p.ef)}, ${delta(p.verzug, 0)} Tage zum Plan (${PJH.datum(p.ep)})`;
    const T = p.termine, lfd = T.filter(t => t.fertig > 0 && t.fertig < 1 && !(t.ebene === 0 && T[T.indexOf(t) + 1] && T[T.indexOf(t) + 1].ebene === 1));
    const a = lfd.length ? lfd[lfd.length - 1] : T.find(t => t.fertig === 0);
    const was = !a ? "" : a.fertig > 0 ? `${a.vorgang} läuft (${zahl(a.fertig * 100, 0)}${NBSP}% fertig); ` : `nächster Vorgang ${a.vorgang}; `;
    return PJH.passt([`${was}Abnahme laut Forecast ${PJH.datum(p.ef)} statt ${PJH.datum(p.ep)} (${delta(p.verzug, 0)} Tage)`,
                      `Abnahme laut Forecast ${PJH.datum(p.ef)} statt ${PJH.datum(p.ep)} (${delta(p.verzug, 0)} Tage)`], 992);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const r = zeilen(), p = P();
    infoText.textContent = `${p.id} ${p.name} – Klick auf ein Projekt wechselt`;
    let v = DK.visual(bTab, { titel: "Termine und Montagestunden", einheit: "laufende Projekte, Stunden, ΔPL in Tagen", botschaft: botschaftTab(r) });
    PJH.tabelle(v.flaeche, { spalten: SPALTEN, gruppen: GRUPPEN, zeilenhoehe: 19, auswahl: S.auswahl,
      zeilen: r.map((x, i) => ({ key: x.id, label: x.name, trenner: i > 0 && r[i - 1].status !== x.status,
        werte: { status: STATUS[x.status], hs: x.h_soll, hi: x.h_ist, hd: (x.h_ist / x.h_soll - 1) * 100, bp: PJH.datum(x.bp), bi: PJH.datum(x.bi),
                 bd: x.bi - x.bp, ep: PJH.datum(x.ep), ef: PJH.datum(x.ef), ed: x.verzug } })),
      onClick: k => { if (S.auswahl === k) S.auswahl = null; else { S.auswahl = k; S.projekt = k; } S.vorgang = null; zeichnen(); },
      tooltip: z => { const x = PJ.find(q => q.id === z.key); return [`${x.id} ${x.name}`, `${STATUS[x.status]} · Niederlassung ${NL[x.nl]} · ${x.pl}`,
        `Montagestunden: Plan gesamt ${i0(x.h_plan)}, Soll der erbrachten Leistung ${i0(x.h_soll)}, Ist ${i0(x.h_ist)}`,
        `Fertigstellung ${zahl(x.fg * 100, 0)} % (Plan ${zahl(x.fgp * 100, 0)} %)`, "Klick zeigt den Terminplan und hebt hervor"]; } });
    v = DK.visual(bGantt, { titel: `Terminplan ${p.name}`, einheit: "Dauer in Arbeitstagen, Beginn und Ende laut Ist/Forecast", botschaft: botschaftGantt(p) });
    gantt(v.flaeche, v.breite, v.hoehe, p);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-projekte", anker: "links", versatz: [620, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über beiden Visuals",
        text: "Oben steht, wie viele Projekte später enden und welches am stärksten; unten, welcher Vorgang läuft und wann die Abnahme zu erwarten ist. Das Original zeigte nur Zahlen und Balken." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Gantt wie die Projektroadmap",
        text: "Plantermine sind umrandete Balken, der Ist-Verlauf ist anthrazit, der Forecast grau, die Überschreitung des Plan-Endes rot – dieselbe Notation wie in der strategischen Projektroadmap (Abb. 3.3). Das Original nutzte Gelb für offene und Grau für erledigte Tage." },
      { nr: 3, ziel: "sp-edelta", versatz: [-20, -4], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken neben den Zahlen",
        text: "Die Terminabweichung steht als Zahl mit Balken an der Nulllinie, später ist rot. Im Original überdeckten rote und grüne Balken die Zahlen, und die Abweichung war bei Verspätung negativ." },
      { nr: 4, ziel: "sp-hdelta", versatz: [-20, -4], regel: "CHECK – Visuelle Integrität", titel: "Stunden gegen das Soll",
        text: "Die Ist-Stunden werden mit dem Soll der erbrachten Leistung verglichen (Planstunden × Fertigstellungsgrad), nicht mit den bis zum Stichtag geplanten Stunden – sonst sähe ein verspätetes Projekt sparsam aus. Das Original färbte ΔPL% auf einer Rot-Gelb-Grün-Skala." },
      { nr: 5, ziel: "gt-achse", versatz: [0, -6], regel: "CHECK – Visuelle Integrität", titel: "Lineare Zeitachse mit Jahren",
        text: "Die Achse ist monatsgenau und linear, jedes Jahr ist beschriftet; der Stichtag ist eine benannte Linie. Das Original zeigte Monate doppelt („Mai, Mai, Jul, Jul“), Daten ohne Jahr und ein Raster aus Tagesstrichen." },
      { nr: 6, ziel: "gt-kopf", anker: "links", versatz: [130, -4], regel: "CONDENSE – Informationsdichte", titel: "Vorgänge mit Dauer und Fortschritt",
        text: "Je Vorgang stehen Dauer in Arbeitstagen, Fertigstellung, Beginn und Ende als Zahl neben dem Balken; Details im Tooltip. Die Bauabschnitte der Montage sind eingerückt. Die Vorgänge passen zu Objektprojekten eines Beschlagherstellers (Aufmaß, Fertigung, Montage, Inbetriebnahme) statt zum Hochbau des Originals." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Füllfarben und Stempel",
        text: "Hinterlegte Zeilen, graue Prozentkästen, Zellrahmen, das Pluszeichen vor jedem Projekt und der Stempel entfallen. Die Filter Sparte, Status und Monat/Jahr entfallen; der Stand steht im Kopf." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Ein Gantt-Diagramm ist kein Standard-Visual; es entsteht wie in Abb. 3.3 aus zwei deckungsgleichen gestapelten Balkendiagrammen. Datenmodell: Dimension Projekt, Tabelle Vorgang (Projekt, Vorgang, Ebene, Plan-Beginn/-Ende, Ist-Beginn, Ende Forecast, Fertig %) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Projekt[Niederlassung], Projekt[Projektleiter]" },
      { id: "B", ziel: "sp-projekt", anker: "links", versatz: [90, -4], titel: "Termine und Montagestunden", visual: "Tabelle",
        felder: "Projekt, Status, Stunden Soll, Stunden Ist, ΔSoll %, Beginn Plan/Ist, Δ Tage, Ende Plan/Forecast, Δ Tage",
        format: "Datenbalken für ΔSoll % und Δ Tage Ende (Farbe nach Wirkung: positiv #C62828, negativ #00806B); Status als Sortierspalte",
        hinweis: "Stunden Soll = [Planstunden gesamt] × [Fertigstellungsgrad]. Klick auf eine Zeile filtert den Terminplan (Interaktion „Filtern“)." },
      { id: "C", ziel: "gt-achse", versatz: [0, -6], titel: "Terminplan – Plan", visual: "Gestapeltes Balkendiagramm",
        felder: "Y-Achse: Vorgang; X-Achse: Datum; Werte: Offset bis Plan-Beginn (ohne Füllung), Plan-Dauer", format: "Plan weiß mit Rahmen #3A3F44; X-Konstantenlinie „Stichtag“ gestrichelt" },
      { id: "D", ziel: "gt-stichtag", anker: "links", versatz: [-4, -2], titel: "Terminplan – Ist und Forecast", visual: "Zweites gestapeltes Balkendiagramm, deckungsgleich, dünne Balken",
        felder: "Werte: Offset, Ist (bis Stichtag), Forecast (Stichtag bis Ende), Überschreitung (Plan-Ende bis Ende Forecast)", format: "Ist #3A3F44, Forecast #8F8F8F, Überschreitung #C62828; Hintergrund transparent" },
      { id: "E", ziel: "gt-kopf", anker: "links", versatz: [130, -4], titel: "Vorgangsliste", visual: "Tabelle links neben dem Gantt", felder: "Vorgang, Arbeitstage = NETWORKDAYS(Beginn; Ende; 1; Feiertage), Fertig %, Beginn, Ende",
        hinweis: "Zeilenhöhe und Sortierung wie im Balkendiagramm, damit die Zeilen fluchten." },
    ],
    theme: DK.thema(),
    csv: { name: "projekttermine_daten.csv", text: () => {
      const z = ["Projekt_Nr;Projekt;Vorgang;Ebene;Plan_Beginn;Plan_Ende;Ist_Beginn;Ende_Forecast_bzw_Ist;Arbeitstage_Plan;Arbeitstage_Forecast;Fertig_Prozent;Montagestunden_Soll;Montagestunden_Ist"];
      PJ.forEach(p => { z.push([p.id, p.name, "Projekt gesamt", 0, PJH.datum(p.bp), PJH.datum(p.ep), PJH.datum(p.bi), PJH.datum(p.ef), "", "", Math.round(p.fg * 100), p.h_soll, p.h_ist].join(";"));
        p.termine.forEach(t => z.push([p.id, p.name, t.vorgang, t.ebene + 1, PJH.datum(t.plan_von), PJH.datum(t.plan_bis), PJH.datum(t.ist_von), PJH.datum(t.fc_bis),
          t.arbeitstage_plan, t.arbeitstage_fc, Math.round(t.fertig * 100), "", ""].join(";"))); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const p = P();
      return [
        { titel: "Termine und Montagestunden (laufende Projekte)", kopf: ["Projekt", "Status", "Std. Soll", "Std. Ist", "ΔSoll", "Beginn Plan", "Beginn Ist", "Δ Tage", "Ende Plan", "Ende Ist/FC", "Δ Tage"],
          zeilen: zeilen().map(x => [x.name, STATUS[x.status], i0(x.h_soll), i0(x.h_ist), delta((x.h_ist / x.h_soll - 1) * 100, 1) + " %", PJH.datum(x.bp), PJH.datum(x.bi),
            delta(x.bi - x.bp, 0), PJH.datum(x.ep), PJH.datum(x.ef), delta(x.verzug, 0)]) },
        { titel: `Terminplan ${p.id} ${p.name}`, kopf: ["Vorgang", "Plan Beginn", "Plan Ende", "Ist Beginn", "Ende Ist/FC", "Arbeitstage Plan", "Fertig"],
          zeilen: p.termine.map(t => [(t.ebene ? "  " : "") + t.vorgang, PJH.datum(t.plan_von), PJH.datum(t.plan_bis), PJH.datum(t.ist_von), PJH.datum(t.fc_bis), String(t.arbeitstage_plan), zahl(t.fertig * 100, 0) + " %"]) },
      ];
    },
  });
  zeichnen();
})();
