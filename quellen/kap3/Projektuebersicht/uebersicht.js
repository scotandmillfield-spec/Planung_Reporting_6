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
/* Abb. 3.151 „Projektübersicht“ und Abb. 3.152 „Projektübersicht mit Kontextmenü“ (6. Auflage, Kap. 3.9) –
   Dashboard 1024 × 646 px. Multiprojekt-Übersicht der 20 Objektprojekte: Gesamtwert, DB II laut Forecast, CPI und
   SPI, Fertigstellung, Terminverzug, Fakturierung, kumulierter Cashflow und Risikoindex zum 30.06.2027.
   Derselbe Code für beide Abbildungen; DATA.menue schaltet das Kontextmenü ein (Abb. 3.152): Klick oder Rechtsklick
   auf eine Zeile öffnet die Absprünge zum Einzelprojekt (Abb. 3.153–3.157), im Druck ist das Menü geöffnet.
   Daten: uebersicht.json aus daten_uebersicht.py (Bereichsmodul Projekte). Klick auf eine Zeile hebt hervor,
   Klick auf einen Spaltenkopf sortiert, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, tw } = DK;
  const NL = DATA.nl, GT = DATA.gt, KG = DATA.kg, PL = DATA.pl, PJ = DATA.projekte, MENUE = DATA.menue, SEITEN = DATA.seiten;
  const STATUS = { "in Arbeit": "Umsetzung", "abgeschlossen": "erledigt" };
  const S = { nl: "alle", pl: "alle", gt: "alle", kg: "alle", st: "alle", auswahl: null, vonKlick: false, menue: null, sort: null };
  if (MENUE) { S.auswahl = DATA.standard; S.menue = { key: DATA.standard, x: null, y: null }; }
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.auswahl || S.menue)) { S.auswahl = null; S.menue = null; zeichnen(); } });
  const i0 = v => zahl(v, 0), i2 = v => zahl(v, 2);
  const summe = (a, f) => a.reduce((s, x) => s + f(x), 0);

  /* ---------- Daten ---------- */
  function zeilen() {
    const r = PJ.filter(p => (S.nl === "alle" || p.nl === +S.nl) && (S.pl === "alle" || p.pl === S.pl) &&
      (S.gt === "alle" || p.gt === +S.gt) && (S.kg === "alle" || p.kg === S.kg) && (S.st === "alle" || p.status === S.st));
    const wert = { name: p => p.name, status: p => (p.status === "in Arbeit" ? 0 : 1), gw: p => p.gw, db: p => p.db2fc, cpi: p => p.cpi,
                   spi: p => p.spi, fg: p => p.fg, verzug: p => p.verzug, fakt: p => p.fakt / p.gw, cf: p => p.cf, risiko: p => p.rn };
    if (S.sort) {
      const f = wert[S.sort.key], v = S.sort.ab ? -1 : 1;
      r.sort((a, b) => (typeof f(a) === "string" ? f(a).localeCompare(f(b), "de") : f(a) - f(b)) * v || a.id.localeCompare(b.id));
    } else r.sort((a, b) => wert.status(a) - wert.status(b) || (a.status === "in Arbeit" ? a.id.localeCompare(b.id) : b.id.localeCompare(a.id)));
    return r;
  }
  const werte = p => ({ status: STATUS[p.status], gw: p.gw, db: p.db2fc, cpi: p.cpi, spi: p.spi, fg: p.fg, verzug: p.verzug,
                        fakt: p.fakt / p.gw, cf: p.cf, risiko: p.rn });
  function summenzeile(r) {
    if (!r.length) return null;
    const gw = summe(r, p => p.gw);
    return { status: "", gw, db: summe(r, p => p.db2fc), cpi: summe(r, p => p.ev) / summe(r, p => p.ac), spi: summe(r, p => p.ev) / summe(r, p => p.pv),
             fg: summe(r, p => p.leistung) / gw, verzug: summe(r, p => p.verzug) / r.length, fakt: summe(r, p => p.fakt) / gw,
             cf: summe(r, p => p.cf), risiko: summe(r, p => p.rn) / r.length };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "gut", "schlecht"], untertitel: "Objektprojekte · Kennzahlen zum 30.06.2027" });
  const dd = (label, key, opt, breite) => DK.schnitt(L.filter, label, "dropdown", { breite,
    optionen: [["alle", "Alle"], ...opt], wert: "alle", onChange: v => { S[key] = v; S.auswahl = null; S.menue = null; zeichnen(); } });
  dd("Niederlassung", "nl", NL.map((n, i) => [String(i), n]), 150);
  dd("Projektleiter", "pl", PL.map(n => [n, n]), 150);
  dd("Gebäudetyp", "gt", GT.map((n, i) => [String(i), n]), 150);
  dd("Auftraggeber", "kg", KG.map(n => [n, n]), 220);
  dd("Status", "st", [["in Arbeit", "Umsetzung"], ["abgeschlossen", "erledigt"]], 130);
  const bTab = DK.box("v-uebersicht", 16, 130, 992, 512);

  const SPALTEN = [
    { key: "name", titel: "Projekt", breite: 204, id: "sp-projekt" },
    { key: "status", titel: "Status", breite: 86, typ: "text", id: "sp-status" },
    { key: "gw", titel: "Wert", breite: 80, fmt: i0, id: "sp-wert" },
    { key: "db", titel: "DB II FC", breite: 100, typ: "delta", richtung: 1, nk: 0, fmt: i0, textBreite: 50, id: "sp-db" },
    { key: "cpi", titel: "CPI", breite: 48, typ: "farbzahl", basis: 1, richtung: 1, nk: 2, fmt: i2, id: "sp-cpi" },
    { key: "spi", titel: "SPI", breite: 48, typ: "farbzahl", basis: 1, richtung: 1, nk: 2, fmt: i2 },
    { key: "fg", titel: "Fertigstellung", breite: 100, typ: "anteil", textBreite: 50, id: "sp-fg" },
    { key: "verzug", titel: "Verzug", breite: 100, typ: "delta", richtung: -1, nk: 0, textBreite: 46, id: "sp-verzug" },
    { key: "fakt", titel: "Fakturierung", breite: 100, typ: "anteil", textBreite: 50 },
    { key: "cf", titel: "Cashflow", breite: 70, fmt: i0, id: "sp-cf" },
    { key: "risiko", titel: "Index", breite: 56, fmt: i0, id: "sp-risiko" },
  ];
  const GRUPPEN = [{ titel: "", n: 2 }, { titel: "Auftrag", n: 1 }, { titel: "Erfolg", n: 2, id: "gr-erfolg" }, { titel: "Leistung", n: 2, id: "gr-leistung" },
                   { titel: "Termin", n: 1, id: "gr-termin" }, { titel: "Finanzen", n: 2, id: "gr-finanzen" }, { titel: "Risiko", n: 1 }];

  /* ---------- Botschaft, Tooltip ---------- */
  function botschaft(r) {
    if (!r.length) return "keine Projekte in dieser Auswahl";
    const a = S.auswahl && r.find(p => p.id === S.auswahl);
    if (a) return PJH.passt([
      `${a.name}: ${zahl(a.fg * 100, 0)}${NBSP}% fertig, CPI ${i2(a.cpi)}, SPI ${i2(a.spi)}, Ende ${delta(a.verzug, 0)} Tage zum Plan, DB II laut Forecast ${i0(a.db2fc)} T€`,
      `${a.name}: CPI ${i2(a.cpi)}, SPI ${i2(a.spi)}, ${delta(a.verzug, 0)} Tage, DB II FC ${i0(a.db2fc)} T€`], 992);
    const lauf = r.filter(p => p.status === "in Arbeit"), verlust = r.filter(p => p.db2fc < -0.5);
    const spaet = lauf.slice().sort((x, y) => y.verzug - x.verzug)[0];
    const t1 = `${verlust.length} von ${r.length} Projekten decken ihre Gemeinkosten nicht (DB II < 0)`;
    return PJH.passt([spaet && spaet.verzug > 0 ? `${t1}; größter Verzug in Umsetzung: ${spaet.name} (${delta(spaet.verzug, 0)} Tage)` : t1, t1], 992);
  }
  const tip = p => [`${p.id} ${p.name}`, `${STATUS[p.status]} · ${GT[p.gt]} · Niederlassung ${NL[p.nl]}`,
    `${p.pl} (Projektleitung), ${p.bauleiter} (Bauleitung)`, `${p.kunde}, ${p.kg}`,
    `Auftragswert ${i0(p.aw)} + Nachträge ${i0(p.nt)} = ${i0(p.gw)} T€`,
    `Plan ${PJH.datum(p.bp)}–${PJH.datum(p.ep)}, ${p.status === "in Arbeit" ? "Forecast" : "Ist"} ${PJH.datum(p.bi)}–${PJH.datum(p.ef)}`,
    `Planwert ${i0(p.pv)} · Fertigstellungswert ${i0(p.ev)} · Istkosten ${i0(p.ac)} T€`,
    `Risikoindex netto ${p.rn} (brutto ${p.rb})`, MENUE ? "Klick öffnet das Kontextmenü" : "Klick hebt hervor"];

  /* ---------- Kontextmenü (Abb. 3.152) ---------- */
  el("style", {}, document.head, `
    .pj-menue { position: absolute; z-index: 15; width: 252px; background: #FFFFFF; border: 1px solid #6E747A; font-size: 14px; padding: 4px 0; }
    .pj-menue .pj-m-kopf { padding: 3px 12px 5px; border-bottom: 1px solid var(--linie); margin-bottom: 3px; }
    .pj-menue .pj-m-kopf b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pj-menue .pj-m-kopf span { color: var(--muted); }
    .pj-menue .pj-m-gruppe { padding: 5px 12px 1px; color: var(--muted); }
    .pj-menue a { display: block; padding: 2px 12px 2px 24px; color: var(--text); text-decoration: none; white-space: nowrap; }
    body:not(.print) .pj-menue a:hover { background: #EFEFEF; text-decoration: underline; }`);
  const MENUE_EINTRAEGE = [
    ["Einzelprojekt-Controlling", [["Projektinformationen, Maßnahmen", "3.153", true], ["Projekterfolg", "3.154", true], ["Projekttermine", "3.155", true],
                                   ["Projekt-Finanzen", "3.156", true], ["Projekt-Risiken", "3.157", true]]],
    ["Multiprojekt-Controlling", [["Projektressourcen", "3.158", false], ["Start-Cockpit Projekte", "3.150", false]]],
    ["Strategisches Controlling", [["Strategisches Projektportfolio", "Strategisches_Projektportfolio", false],
                                   ["Strategische Projektroadmap", "Projektroadmap_Uebersicht", false]]],
  ];
  function menue() {
    const alt = document.getElementById("pj-menue");
    if (alt) alt.remove();
    if (!MENUE || !S.menue) return;
    const p = PJ.find(x => x.id === S.menue.key), tr = document.getElementById("z-" + S.menue.key);
    if (!p || !tr) return;
    const seite = document.getElementById("seite"), sr = seite.getBoundingClientRect(), sk = sr.width / 1024;
    const m = el("div", { class: "pj-menue", id: "pj-menue", role: "menu", "aria-label": "Kontextmenü " + p.name }, seite);
    const k = el("div", { class: "pj-m-kopf" }, m);
    el("b", {}, k, p.name);
    el("span", {}, k, `${p.id} · ${STATUS[p.status]}`);
    MENUE_EINTRAEGE.forEach(([gruppe, eintraege]) => {
      el("div", { class: "pj-m-gruppe" }, m, gruppe);
      eintraege.forEach(([text, ziel, mitProjekt]) => {
        const stem = SEITEN[ziel] || ziel;
        el("a", { href: PJH.seite(stem, mitProjekt ? p.id : null), role: "menuitem" }, m, text);
      });
    });
    const r = tr.getBoundingClientRect();
    let x = S.menue.x == null ? 214 : (S.menue.x - sr.left) / sk, y = S.menue.y == null ? (r.bottom - sr.top) / sk - 3 : (S.menue.y - sr.top) / sk;
    x = Math.max(8, Math.min(x, 1024 - m.offsetWidth - 8));
    y = Math.max(8, Math.min(y, 646 - m.offsetHeight - 6));
    m.style.left = x + "px"; m.style.top = y + "px";
    m.addEventListener("click", ev => ev.stopPropagation());
  }
  if (MENUE) document.addEventListener("click", ev => {
    if (S.menue && !ev.target.closest("tr.dk-zeile") && !ev.target.closest("#pj-menue") && !ev.target.closest("select") &&
        ev.target.closest("#seite")) { S.menue = null; S.auswahl = null; zeichnen(); }
  });

  /* ---------- Zeichnen ---------- */
  function klick(key, ev) {
    const gleich = S.auswahl === key && S.vonKlick;
    S.auswahl = gleich ? null : key; S.vonKlick = !gleich;
    S.menue = MENUE && !gleich ? { key, x: ev && ev.clientX ? ev.clientX + 4 : null, y: ev && ev.clientY ? ev.clientY + 4 : null } : null;
    zeichnen();
  }
  function zeichnen() {
    const fil = [S.nl !== "alle" && "Niederlassung " + NL[+S.nl], S.pl !== "alle" && S.pl, S.gt !== "alle" && GT[+S.gt],
                 S.st !== "alle" && STATUS[S.st]].filter(Boolean).slice(0, 2);
    L.kopfNeu({ untertitel: `Objektprojekte${fil.length ? " · " + fil.join(" · ") : ""} · Kennzahlen zum 30.06.2027` });
    const r = zeilen(), su = summenzeile(r);
    const v = DK.visual(bTab, { titel: "Projektübersicht", einheit: "Wert, DB II laut Forecast und Cashflow in T€, Verzug in Tagen", botschaft: botschaft(r) });
    const z = r.map((p, i) => ({ key: p.id, id: "z-" + p.id, label: p.name, werte: werte(p),
      trenner: !S.sort && i > 0 && r[i - 1].status !== p.status }));
    if (su) z.push({ key: "summe", id: "z-summe", label: r.length === PJ.length ? "Alle Projekte" : `Auswahl (${r.length})`, werte: su, summe: true });
    PJH.tabelle(v.flaeche, { spalten: SPALTEN, gruppen: GRUPPEN, zeilen: z, zeilenhoehe: 20, auswahl: S.auswahl, markieren: MENUE,
      ohneBlass: MENUE && !S.vonKlick, onClick: klick, onKontext: MENUE ? klick : null,
      tooltip: zl => (zl.summe ? null : tip(PJ.find(p => p.id === zl.key))), sortierung: S.sort,
      onSort: key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; S.menue = null; zeichnen(); } });
    menue();
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const regeln = [
    { nr: 1, ziel: "v-uebersicht", anker: "links", versatz: [624, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über der Tabelle",
      text: "Unter dem Titel steht, wie viele Projekte ihre Gemeinkosten nicht decken und welches laufende Projekt am weitesten hinter dem Plan liegt; nach einem Klick beschreibt der Satz das gewählte Projekt. Das Original ließ die Deutung von 21 Zeilen mit je neun gefärbten Zellen dem Leser." },
    { nr: 2, ziel: "gr-erfolg", versatz: [0, -3], regel: "UNIFY – Semantische Notation", titel: "Farbe nur für die Wirkung",
      text: "CPI und SPI unter 1,00 sind rot, darüber blaugrün; der Terminverzug ist rot, ein früheres Ende blaugrün. Das Original färbte jede Zelle auf einer Rot-Gelb-Grün-Skala – auch Fertigstellungs- und Fakturierungsgrad, die keine Abweichung sind – und zeigte Verzug als negative Zahl." },
    { nr: 3, ziel: "gr-termin", versatz: [18, -3], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken an der Nulllinie",
      text: "DB II laut Forecast und Terminverzug sind Balken an einer sichtbaren Nulllinie mit einem Maßstab je Spalte; Fertigstellung und Fakturierung sind Balken ab Null. Im Original verdeckten die Balken des Terminverzugs die Zahlen, und die Rahmen des Fertigstellungsgrads hatten keinen erkennbaren Maßstab." },
    { nr: 4, ziel: "gr-leistung", versatz: [0, -3], regel: "STRUCTURE – Inhalte ordnen", titel: "Gruppen wie im Projekt-Controlling",
      text: "Die Spalten folgen den Sichten des Einzelprojekt-Controllings: Erfolg, Leistung, Termin, Finanzen, Risiko – in dieser Reihenfolge stehen auch die Analyseseiten. Die Projekte sind nach Status gruppiert (Umsetzung vor erledigt), jeder Spaltenkopf sortiert neu." },
    { nr: 5, ziel: "gr-finanzen", versatz: [0, -3], regel: "CHECK – Visuelle Integrität", titel: "Eine Zahlenbasis",
      text: "Alle Werte stammen aus dem Datenmodell des Cockpits: Leistung und Kosten der 20 Projekte ergeben die Business Unit Objektprojekte der Erfolgsrechnung. CPI = Fertigstellungswert / Istkosten, SPI = Fertigstellungswert / Planwert. Im Original passten DB, Cashflow und Risikoindex der Übersicht nicht zu den Einzelseiten." },
    { nr: 6, ziel: "z-summe", anker: "links", versatz: [150, 0], regel: "CONDENSE – Informationsdichte", titel: "Summenzeile und Details im Tooltip",
      text: "Die Summenzeile verdichtet die Auswahl (CPI und SPI aus den Summen, Verzug und Risikoindex als Mittelwert). Kunde, Verantwortliche, Termine und Nachträge stehen im Tooltip statt in zusätzlichen Spalten." },
    { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gitter, Filterknöpfe und Stempel",
      text: "Zellrahmen, Filterpfeile in jedem Spaltenkopf, das Pluszeichen vor jedem Projekt und der Stempel entfallen; Projektnummern stehen im Tooltip. Die acht Filterfelder des Originals sind fünf Datenschnitte; Monat und Jahr nennt der Stand im Kopf." },
  ];
  if (MENUE) regeln.push({ nr: 8, ziel: "pj-menue", versatz: [0, 2], regel: "STRUCTURE – Inhalte ordnen", titel: "Kontextmenü als Absprung",
    text: "Ein Klick oder Rechtsklick auf ein Projekt öffnet die Absprünge: zu den Seiten des Einzelprojekts (das Projekt wird mitgegeben), zum Multiprojekt- und zum strategischen Controlling. Das Original zeigte zwei Ebenen schattierter Schaltflächen; hier ist es eine gegliederte Liste. „Projektplanung“ und „Leistung/Qualität“ haben keine eigene Seite und entfallen." });
  const nachbau = [
    { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
      felder: "Bereich als Schaltfläche zum Start-Cockpit Projekte, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
    { id: "B", ziel: "filter", titel: "Datenschnitte", visual: "Datenschnitt (Dropdown, Einfachauswahl)",
      felder: "Projekt[Niederlassung], Projekt[Projektleiter], Projekt[Gebäudetyp], Projekt[Auftraggeber], Projekt[Status]" },
    { id: "C", ziel: "sp-projekt", versatz: [-70, -4], titel: "Projektübersicht", visual: "Tabelle",
      felder: "Projekt, Status, Gesamtwert, DB II Forecast, CPI, SPI, Fertigstellungsgrad, Terminverzug, Fakturierungsgrad, Cashflow kumuliert, Risikoindex netto",
      format: "Datenbalken: DB II und Terminverzug (positiv/negativ, Achse sichtbar; Farben #00806B / #C62828 nach Wirkung), Fertigstellung und Fakturierung (Minimum 0, Maximum 1, #3A3F44); CPI und SPI mit bedingter Schriftfarbe (< 1 #C62828, > 1 #00806B); Gesamtzeile ein",
      hinweis: "CPI = DIVIDE([Fertigstellungswert]; [Istkosten]), SPI = DIVIDE([Fertigstellungswert]; [Planwert]); Fertigstellungswert = Fertigstellungsgrad × Plankosten. Gruppenüberschriften über Textfelder oder eine Matrix mit Spaltengruppen." },
    { id: "D", ziel: "v-uebersicht", anker: "links", versatz: [624, 0], titel: "Kernaussage", visual: "Textfeld mit dynamischem Wert",
      felder: "Text-Measure aus COUNTROWS(FILTER(Projekt; [DB II Forecast] < 0)) und TOPN(1; laufende Projekte; [Terminverzug])", format: "10,5 pt, #4D4D4D" },
  ];
  if (MENUE) nachbau.push({ id: "E", ziel: "pj-menue", versatz: [0, 2], titel: "Kontextmenü", visual: "Drillthrough (Rechtsklick › Drillthrough) bzw. Schaltflächen mit Aktion „Drillthrough“",
    felder: "Drillthrough-Feld Projekt[Projekt_Nr] auf den Seiten Projektinformationen, Projekterfolg, Projekttermine, Projekt-Finanzen, Projekt-Risiken",
    hinweis: "Power BI zeigt die Zielseiten automatisch im Rechtsklick-Menü der Tabelle und übergibt das Projekt als Filter. Seiten ohne Projektbezug über den Seitennavigator." });
  DK.ebenen({
    regeln, nachbau,
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Dimension Projekt mit den Kennzahlen zum Stichtag wie in der CSV-Datei (eine Zeile je Projekt).",
    theme: DK.thema(),
    csv: { name: MENUE ? "projektuebersicht_kontextmenue_daten.csv" : "projektuebersicht_daten.csv", text: () => {
      const c = v => (v == null ? "" : String(v).replace(".", ","));
      const z = ["Projekt_Nr;Projekt;Niederlassung;Projektleiter;Gebaeudetyp;Kunde;Auftraggeber;Status;Auftragswert_TEUR;Nachtraege_TEUR;Gesamtwert_TEUR;DB_II_Forecast_TEUR;Planwert_PV_TEUR;Fertigstellungswert_EV_TEUR;Istkosten_AC_TEUR;CPI;SPI;Fertigstellungsgrad;Beginn_Plan;Beginn_Ist;Ende_Plan;Ende_Forecast;Terminverzug_Tage;Fakturiert_TEUR;Zahlungen_TEUR;Cashflow_kumuliert_TEUR;Risikoindex_brutto;Risikoindex_netto"];
      PJ.forEach(p => z.push([p.id, p.name, NL[p.nl], p.pl, GT[p.gt], p.kunde, p.kg, STATUS[p.status], c(p.aw), c(p.nt), c(p.gw), c(p.db2fc), c(p.pv), c(p.ev),
        c(p.ac), c(p.cpi), c(p.spi), c(p.fg), PJH.datum(p.bp), PJH.datum(p.bi), PJH.datum(p.ep), PJH.datum(p.ef), p.verzug, c(p.fakt), c(p.erhalten), c(p.cf), p.rb, p.rn].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const r = zeilen(), su = summenzeile(r);
      const zl = (n, w) => [n, w.status, i0(w.gw), i0(w.db), i2(w.cpi), i2(w.spi), zahl(w.fg * 100, 0) + " %", delta(w.verzug, 0), zahl(w.fakt * 100, 0) + " %", i0(w.cf), i0(w.risiko)];
      return [{ titel: "Projektübersicht zum 30.06.2027 (T€, Tage)", kopf: ["Projekt", "Status", "Wert", "DB II FC", "CPI", "SPI", "Fertigst.", "Verzug", "Fakt.", "Cashflow", "Risikoindex"],
        zeilen: r.map(p => zl(p.name, werte(p))).concat(su ? [zl("Summe", su)] : []) }];
    },
  });
  zeichnen();
})();
