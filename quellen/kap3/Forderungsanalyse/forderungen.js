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
/* VB-HELFER-ANFANG – gemeinsame Bausteine der Vertriebsseiten Abb. 3.115–3.122 (lokale Kopie je Seite, nicht Teil
   des Werkzeugs): VB.tabelle (Matrix mit Hierarchie, Datenbalken, Abweichungsbalken, Sparkline, Sortierung) und
   VB.saeulen (Säulen je Periode mit Vorjahr, Planstrich, Gegenwert nach unten und Textzeilen). */
const VB = (() => {
  "use strict";
  const { el, sv, tw, wirkung, FARBE } = DK;
  el("style", {}, document.head, `
    table.vb { table-layout: fixed; width: auto; }
    table.vb th, table.vb td { padding-left: 5px; padding-right: 5px; overflow: hidden; }
    table.vb td { height: var(--zh, 19px); }
    table.vb td.vb-label, table.vb th.vb-label { text-align: left; padding-left: 0; text-overflow: ellipsis; }
    table.vb th.vb-links { text-align: left; }
    table.vb th.vb-gruppe { text-align: center; color: var(--text); border-bottom: 1px solid #9A9A9A; }
    table.vb th.vb-leer { border-bottom: none; }
    table.vb .vb-zu { display: inline-block; width: 14px; cursor: pointer; color: var(--muted); }
    table.vb tr.vb-gesamt td { font-weight: bold; border-bottom: 1px solid #9A9A9A; }
    table.vb tr.vb-eltern td.vb-label { font-weight: bold; }
    table.vb tr.vb-rest td { color: var(--muted); }
    table.vb td.dk-dbalken { padding: 0 3px; }
    table.vb td.vb-text { text-align: left; }`);

  /* o: {breite, kopf, spalten: [{key, titel, breite, typ?: "balken" | "delta" | "dtext" | "spark" | "text", fmt, max?,
     richtung?, nk?, textBreite?, fett?, id?}], gruppen?: [{titel, n, id?}], zeilen: [{key, label, ebene (0 = Gesamt),
     w: {key: Wert}, auf?: true | false (Dreieck), eltern?, rest?, fest? (nicht klickbar)}], auswahl, onClick(key),
     onAuf(key), sort: {key, ab} | null, onSort(key | null), tooltip(z), zeilenhoehe?, einzug? (px je Ebene)} */
  function tabelle(ziel, o) {
    const SP = o.spalten, lb = o.breite - SP.reduce((s, x) => s + x.breite, 0), ez = o.einzug ?? 14;
    const t = el("table", { class: "dk-matrix vb", style: o.zeilenhoehe ? `--zh:${o.zeilenhoehe}px` : "" }, ziel), cg = el("colgroup", {}, t);
    el("col", { style: `width:${lb}px` }, cg);
    SP.forEach(s => el("col", { style: `width:${s.breite}px` }, cg));
    const th = el("thead", {}, t);
    if (o.gruppen) {
      const g = el("tr", {}, th);
      el("th", { class: "vb-leer" }, g, "");
      o.gruppen.forEach(x => { const a = { colspan: String(x.n), class: x.titel ? "vb-gruppe" : "vb-leer" }; if (x.id) a.id = x.id; el("th", a, g, x.titel || ""); });
    }
    const k = el("tr", {}, th);
    const sortKopf = (e, key) => { if (DK.PRINT || !o.onSort) return;
      e.classList.add("dk-sortierbar"); e.title = key ? "Klick sortiert" : "Klick stellt die Ausgangsreihenfolge wieder her";
      e.addEventListener("click", () => o.onSort(key));
      if (o.sort && o.sort.key === key) e.appendChild(document.createTextNode(o.sort.ab ? " ▾" : " ▴")); };
    sortKopf(el("th", { class: "vb-label", id: o.kopfId || "sp-label" }, k, o.kopf || ""), null);
    SP.forEach(s => { const a = { class: s.typ && s.typ !== "dtext" ? "vb-links" : "" }; if (s.id) a.id = s.id; sortKopf(el("th", a, k, s.titel), s.typ === "spark" || s.typ === "text" ? undefined : s.key); });
    const max = {};
    SP.forEach(s => { if (s.typ === "balken" || s.typ === "delta")
      max[s.key] = s.max || Math.max(1e-9, ...o.zeilen.map(z => Math.abs(z.w[s.key] ?? 0))); });
    const tb = el("tbody", {}, t);
    o.zeilen.forEach(z => {
      const ges = z.ebene === 0, klick = !ges && !z.rest && !z.fest && o.onClick;
      const tr = el("tr", { class: (ges ? "vb-gesamt" : (klick ? "dk-zeile " : "") + "vb-e" + z.ebene) + (z.eltern ? " vb-eltern" : "") + (z.rest ? " vb-rest" : "") +
        (!ges && o.auswahl != null && o.auswahl !== z.key ? " dk-blass" : ""), id: "z-" + z.key }, tb);
      const td = el("td", { class: "vb-label", title: z.label, style: `padding-left:${Math.max(0, z.ebene - 1) * ez}px` }, tr);
      if (z.auf !== undefined) {
        const zu = el("span", { class: "vb-zu", role: "button", "aria-label": z.auf ? "zuklappen" : "aufklappen" }, td, z.auf ? "▾" : "▸");
        zu.addEventListener("click", ev => { ev.stopPropagation(); o.onAuf(z.key); });
      } else if (o.onAuf && !ges) el("span", { class: "vb-zu" }, td, "");
      td.appendChild(document.createTextNode(z.label));
      SP.forEach(s => {
        const v = z.w[s.key];
        if (s.typ === "text") { el("td", { class: "vb-text" }, tr, v == null ? "" : String(v)); return; }
        if (!s.typ) { el("td", { style: s.fett ? "font-weight:bold" : "" }, tr, v == null ? "–" : s.fmt(v)); return; }
        if (s.typ === "dtext") { const kl = v == null ? "neutral" : wirkung(v, s.richtung ?? 1, s.nk ?? 1);
          el("td", { class: kl === "neutral" ? "" : kl }, tr, v == null ? "–" : s.fmt(v)); return; }
        const c = el("td", { class: "dk-dbalken" }, tr), W = s.breite - 6, H = 16, svg = sv("svg", { width: W, height: H, style: "display:block" }, c);
        if (s.typ === "spark") {
          const a = v || [], m = Math.max(1e-9, ...a.map(x => Math.abs(x || 0))), sw = Math.min(8, (W - 4) / Math.max(1, a.length)), x0 = (W - sw * a.length) / 2;
          a.forEach((x, i) => { const h = Math.max(1, Math.abs(x || 0) / m * (H - 2));
            sv("rect", { x: x0 + i * sw + 1, y: H - 1 - h, width: sw - 2, height: h, fill: i === a.length - 1 ? FARBE.ist : "#A9A9A9" }, svg); });
          return;
        }
        const txtW = s.textBreite || 48;
        sv("text", { x: txtW - 6, y: H / 2, dy: "0.35em", "text-anchor": "end", style: `font-size:14px;font-weight:${ges ? "bold" : "normal"}` }, svg, v == null ? "–" : s.fmt(v));
        if (s.typ === "balken") {
          if (v != null) { const voll = W - txtW - 2, b = Math.min(Math.abs(v), max[s.key]) / max[s.key] * voll;
            sv("rect", { x: txtW, y: (H - 10) / 2, width: Math.max(1, b), height: 10, fill: s.farbe || FARBE.ist }, svg);
            if (Math.abs(v) > max[s.key] * 1.0001) sv("rect", { x: txtW + b - 5, y: (H - 10) / 2 - 1, width: 2, height: 12, fill: "#FFFFFF" }, svg); }
          sv("line", { x1: txtW, x2: txtW, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
        } else {                                    // delta: Abweichungsbalken um die Nulllinie, Farbe nach Wirkung
          const halb = (W - txtW - 4) / 2, x0 = txtW + 2 + halb;
          if (v != null) { const b = Math.min(Math.abs(v), max[s.key]) / max[s.key] * halb, kl = wirkung(v, s.richtung ?? 1, s.nk ?? 1);
            if (b >= 0.5) sv("rect", { x: v < 0 ? x0 - b : x0, y: (H - 10) / 2, width: b, height: 10, fill: FARBE[kl] }, svg);
            if (Math.abs(v) > max[s.key] * 1.0001) sv("rect", { x: v < 0 ? x0 - b + 3 : x0 + b - 5, y: (H - 10) / 2 - 1, width: 2, height: 12, fill: "#FFFFFF" }, svg); }
          sv("line", { x1: x0, x2: x0, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
        }
      });
      if (klick) tr.addEventListener("click", () => o.onClick(z.key));
      if (o.tooltip) RAHMEN.tooltip(tr, () => o.tooltip(z));
    });
    return t;
  }

  /* Säulen je Periode. o: {breite, hoehe, n, label(i), ist: [..], vj?, plan? (Strich), unten? (Gegenwert nach unten,
     grau), farbe?(i), fmt, fmtUnten?, auswahl (i | null), onClick(i), tooltip(i), fett?(i), links? (px für
     Zeilentitel), titelOben?, titelUnten?, zeilen?: [{titel, text(i)}], linie?: {wert, text}, id?, bw?, max?} */
  function saeulen(flaeche, o) {
    const W = o.breite, H = o.hoehe, links = o.links || 0, zl = o.zeilen || [], n = o.n;
    const oben = 16, unten = 18 + zl.length * 17, slot = (W - links) / n, bw = Math.min(o.bw || 22, slot * 0.56);
    const hat = a => a && a.some(v => v != null);
    const maxO = o.max || Math.max(1e-9, ...[...o.ist, ...(o.vj || []), ...(o.plan || []), o.linie ? o.linie.wert : 0].filter(v => v != null));
    const maxU = hat(o.unten) ? Math.max(1e-9, ...o.unten.filter(v => v != null)) : 0;
    const minN = Math.min(0, ...[...o.ist, ...(o.vj || []), ...(o.plan || [])].filter(v => v != null));   // negative Werte
    const PH = H - oben - unten - (maxU ? 15 : 0) - (minN < 0 ? 14 : 0), ks = PH / (maxO - minN + maxU), basis = oben + maxO * ks;
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": o.aria || "Säulendiagramm" }, flaeche);
    if (o.titelOben) sv("text", { x: 0, y: basis - 6, class: "muted" }, svg, o.titelOben);
    if (o.titelUnten) sv("text", { x: 0, y: basis + 16, class: "muted" }, svg, o.titelUnten);
    const yAchse = H - zl.length * 17 - 3;
    zl.forEach((z, j) => sv("text", { x: 0, y: yAchse + 17 * (j + 1), class: "muted", id: z.id || null }, svg, z.titel));
    if (o.linie) { const y = basis - o.linie.wert * ks;                        // Ziellinie hinter den Säulen
      sv("line", { x1: links, x2: W, y1: y, y2: y, stroke: "#1A1A1A", "stroke-width": 1.5, id: o.linie.id || null }, svg);
      if (o.linie.text) sv("text", { x: 0, y: y + 5, class: "muted" }, svg, o.linie.text); }
    const halo = o.linie ? ";paint-order:stroke;stroke:#FFFFFF;stroke-width:4px;stroke-linejoin:round" : "";
    const gS = sv("g", o.id ? { id: o.id } : {}, svg), vjDa = hat(o.vj);
    for (let i = 0; i < n; i++) {
      const cx = links + slot * i + slot / 2, fett = o.fett && o.fett(i) ? "font-weight:bold" : "";
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (o.auswahl != null && o.auswahl !== i ? " dk-blass" : "") }, gS);
      const xi = cx - bw / 2 + (vjDa ? 3 : 0), v = o.ist[i], p = o.plan ? o.plan[i] : null;
      if (vjDa && o.vj[i] != null) sv("rect", { x: cx - bw / 2 - 4, y: basis - Math.max(0, o.vj[i]) * ks, width: bw, height: Math.abs(o.vj[i]) * ks, fill: FARBE.vj }, g);
      if (v != null) sv("rect", { x: xi, y: basis - Math.max(0, v) * ks, width: bw, height: Math.max(0.5, Math.abs(v) * ks), fill: o.farbe ? o.farbe(i) : FARBE.ist }, g);
      if (p != null) sv("line", { x1: cx - bw / 2 - 6, x2: cx + bw / 2 + 6, y1: basis - p * ks, y2: basis - p * ks, stroke: "#1A1A1A", "stroke-width": 2 }, g);
      const top = Math.max(v ?? 0, p ?? 0, vjDa && o.zahlUeberVj ? o.vj[i] ?? 0 : 0);
      if (v != null && !o.ohneZahl) sv("text", { x: vjDa ? xi + bw / 2 : cx, y: v < 0 ? basis - Math.min(v, vjDa ? o.vj[i] ?? 0 : 0) * ks + 13 : basis - top * ks - 4, "text-anchor": "middle", style: fett + halo }, g, o.fmt(v));
      if (maxU && o.unten[i] != null) {
        sv("rect", { x: xi, y: basis, width: bw, height: o.unten[i] * ks, fill: "#A9A9A9" }, g);
        sv("text", { x: cx, y: basis + o.unten[i] * ks + 13, "text-anchor": "middle" }, g, (o.fmtUnten || o.fmt)(o.unten[i]));
      }
      sv("text", { x: cx, y: yAchse, "text-anchor": "middle", style: fett }, g, o.label(i));
      zl.forEach((z, j) => sv("text", { x: cx, y: yAchse + 17 * (j + 1), "text-anchor": "middle", class: "muted", style: fett }, g, z.text(i)));
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(i));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(i));
    }
    sv("line", { x1: links, x2: W, y1: basis + 0.5, y2: basis + 0.5, stroke: maxU ? "#FFFFFF" : "#8C8C8C", "stroke-width": maxU ? 2 : 1 }, svg);
    return svg;
  }
  const passt = (texte, b) => texte.find(t => tw(t) <= b - 2) || texte[texte.length - 1];
  const csvZahl = x => String(x).replace(".", ",");
  return { tabelle, saeulen, passt, csvZahl };
})();
/* VB-HELFER-ENDE */
/* Abb. 3.122 „Forderungsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Offene Forderungen am 30.06.2027 nach Fälligkeit gegen den Vorjahresstichtag, Anteil fristgerecht bezahlter
   Rechnungen je Monat, Debitorenziel je Monat und darunter Kunde › offene Rechnung mit Fälligkeitsklassen und
   Mahnstufe. Daten: forderungen.json aus daten_forderungen.py (Bereichsmodul Vertrieb, Teil b; Σ = Forderungen LuL der
   Bilanz). Datenschnitte Region, Kundengruppe, Kundentyp; Klick auf einen Kunden filtert die Diagramme, das Dreieck
   zeigt seine Rechnungen, Klick auf eine Säule hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, KG = DATA.kundengruppen, TYP = DATA.typen, KN = DATA.kunden, KD = DATA.kunden_daten, OP = DATA.op, ST = DATA.stichtag;
  const KT = DATA.kalendertage, MG = DATA.mahngrenzen, FT = DATA.ftyp, FTL = { WR: "Warenrechnung", TS: "Teilschlussrechnung", SR: "Schlussrechnung" };
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const KL = ["nicht fällig", "1–10", "11–20", "21–30", "über 30"], MAXZ = 13, MAXR = 5;
  const S = { region: "alle", kg: "alle", typ: "alle", auswahl: null, hl: null, offen: "auto", sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.auswahl || S.hl)) { S.auswahl = null; S.hl = null; zeichnen(); } });
  const datum = t => { const d = new Date(2024, 0, 1 + t); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };
  const klasse = t => (t <= 0 ? 0 : t <= 10 ? 1 : t <= 20 ? 2 : t <= 30 ? 3 : 4);
  const mahn = t => MG.filter(g => t >= g).length;

  /* ---------- Daten ---------- */
  const opKunde = {};
  OP.forEach(([ft, nr, k, rd, fd, b]) => (opKunde[k] = opKunde[k] || []).push({ ft: FT[ft], nr, rd, fd, b, t: ST - fd }));
  function knoten(key, label, ebene) {
    return { key, label, ebene, kinder: [], k: [0, 0, 0, 0, 0], vj: [0, 0, 0, 0, 0], za: [new Float64Array(24), new Float64Array(24)], fo: new Float64Array(18), um: new Float64Array(18), mahn: 0, rech: [], n: 0 };
  }
  function addKunde(z, x) {
    const [k, , , , , vj, za, fo, um] = x;
    vj.forEach((v, i) => { z.vj[i] += v; }); za.forEach((r, j) => r.forEach((v, i) => { z.za[j][i] += v; }));
    fo.forEach((v, i) => { z.fo[i] += v; }); um.forEach((v, i) => { z.um[i] += v; });
    (opKunde[k] || []).forEach(r => { z.k[klasse(r.t)] += r.b; z.mahn = Math.max(z.mahn, mahn(r.t)); z.n++; });
  }
  function werte(z) {
    const offen = z.k.reduce((a, b) => a + b, 0), ueb = offen - z.k[0], offen0 = z.vj.reduce((a, b) => a + b, 0), ueb0 = offen0 - z.vj[0];
    const dso = ms => { const u = ms.reduce((s, i) => s + z.um[i], 0); return u > 0 ? ms.reduce((s, i) => s + z.fo[i], 0) / ms.length / u * ms.reduce((s, i) => s + KT[i], 0) : null; };
    const fr = (a, b) => { let x = 0, y = 0; for (let i = a; i < b; i++) { x += z.za[1][i]; y += z.za[0][i]; } return y > 0 ? x / y : null; };
    return { offen, ueb, uebQ: offen > 0 ? ueb / offen : null, ueb0, uebQ0: offen0 > 0 ? ueb0 / offen0 : null, k0: z.k[0], k1: z.k[1], k2: z.k[2], k3: z.k[3], k4: z.k[4],
      mahn: z.mahn, dso: dso([12, 13, 14, 15, 16, 17]), dso0: dso([0, 1, 2, 3, 4, 5]), dsoM: Array.from({ length: 6 }, (_, j) => dso([12 + j])), dsoM0: Array.from({ length: 6 }, (_, j) => dso([j])),
      fr: fr(18, 24), fr0: fr(6, 12), frM: Array.from({ length: 12 }, (_, j) => fr(12 + j, 13 + j)), frM0: Array.from({ length: 12 }, (_, j) => fr(j, j + 1)), n: z.n };
  }
  function daten() {
    const ges = knoten("ges", "Gesamt", 0), kunden = [];
    KD.forEach(x => {
      const [k, r, g, t] = x;
      if (S.region !== "alle" && r !== +S.region) return;
      if (S.kg !== "alle" && g !== +S.kg) return;
      if (S.typ !== "alle" && t !== +S.typ) return;
      const z = knoten("k" + k, KN[k] + (t === 0 ? " (KA)" : ""), 1); z.kid = k; z.ziel = x[4];
      addKunde(z, x); addKunde(ges, x); z.w = werte(z);
      if (z.w.offen > 0.0005) kunden.push(z);
    });
    ges.w = werte(ges);
    return { ges, kunden };
  }
  function zeilen(ges, kunden) {
    const ord = kunden.slice().sort(S.sort ? (a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key]; return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; }
      : (a, b) => b.w.ueb - a.w.ueb || b.w.offen - a.w.offen);
    const offen = S.offen === "auto" ? (ord[0] && ord[0].key) : S.offen;
    const out = [ges], kap = MAXZ - 2;
    let used = 0, i = 0;
    for (; i < ord.length; i++) {
      const z = ord[i], rech = (opKunde[z.kid] || []).slice().sort((a, b) => (b.t > 0) - (a.t > 0) || (a.t > 0 ? b.b - a.b : a.fd - b.fd));
      const aufgeklappt = z.key === offen, nR = aufgeklappt ? Math.min(MAXR, rech.length) + (rech.length > MAXR ? 1 : 0) : 0;
      if (used + 1 + nR > kap + (i === ord.length - 1 ? 1 : 0)) break;
      out.push({ ...z, auf: rech.length ? aufgeklappt : undefined, eltern: true }); used += 1;
      if (!aufgeklappt) continue;
      rech.slice(0, MAXR).forEach(r => { const w = { typ: r.ft, faellT: datum(r.fd), offen: r.b, mahn: mahn(r.t), uebQ: null }; KL.forEach((_, c) => { w["k" + c] = klasse(r.t) === c ? r.b : 0; });
        out.push({ key: "r" + r.nr, label: r.nr, ebene: 2, fest: true, r, w }); used++; });
      if (rech.length > MAXR) { const rest = rech.slice(MAXR), w = { offen: 0, mahn: 0, uebQ: null }; KL.forEach((_, c) => { w["k" + c] = 0; });
        rest.forEach(r => { w.offen += r.b; w["k" + klasse(r.t)] += r.b; w.mahn = Math.max(w.mahn, mahn(r.t)); });
        out.push({ key: "rr" + z.key, label: `übrige ${rest.length} Rechnungen`, ebene: 2, rest: true, w }); used++; }
    }
    if (i < ord.length) { const rest = ord.slice(i), w = { offen: 0, mahn: 0, ueb: 0 }; KL.forEach((_, c) => { w["k" + c] = rest.reduce((s, z) => s + z.w["k" + c], 0); });
      w.offen = rest.reduce((s, z) => s + z.w.offen, 0); w.ueb = w.offen - w.k0; w.uebQ = w.offen > 0 ? w.ueb / w.offen : null; w.mahn = Math.max(0, ...rest.map(z => z.w.mahn));
      out.push({ key: "restk", label: `übrige ${rest.length} Kunden`, ebene: 1, rest: true, w }); }
    return { out, offen };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj"], untertitel: "Forderungen aus Lieferungen und Leistungen · Stichtag 30.06.2027, Vorjahr 30.06.2026" });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150, onChange: w => { S.region = w; S.auswahl = null; S.offen = "auto"; zeichnen(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])], wert: S.kg, breite: 210, onChange: w => { S.kg = w; S.auswahl = null; S.offen = "auto"; zeichnen(); } });
  DK.schnitt(L.filter, "Kundentyp", "dropdown", { optionen: [["alle", "Alle"], ...TYP.map((n, i) => [String(i), n])], wert: S.typ, breite: 150, onChange: w => { S.typ = w; S.auswahl = null; S.offen = "auto"; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Mahnstufe");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, `ab ${MG[0]}, ${MG[1]}, ${MG[2]} Tagen über Fälligkeit: 1, 2, 3`);
  const bF = DK.box("v-faellig", 16, 130, 372, 176), bZ = DK.box("v-zahlung", 408, 130, 340, 176), bD = DK.box("v-dso", 768, 130, 240, 176);
  DK.haarlinie(312);
  const bT = DK.box("v-tabelle", 16, 320, 992, 322);
  const passt = VB.passt;
  const t0 = v => (v == null ? "–" : zahl(v, 0)), tb = v => (v ? zahl(v, 0) : ""), p0 = v => (v == null ? "–" : zahl(v * 100, 0)), p1 = v => (v == null ? "–" : zahl(v * 100, 1));
  const n1 = v => (v == null ? "–" : zahl(v, 1)), mio = v => zahl(v / 1000, 1);
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");
  const hl = typ => (S.hl && S.hl.typ === typ ? S.hl.i : null);
  const hlSetzen = (typ, i) => { S.hl = S.hl && S.hl.typ === typ && S.hl.i === i ? null : { typ, i }; zeichnen(); };

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const { ges, kunden } = daten(), sel = (S.auswahl && kunden.find(z => z.key === S.auswahl)) || ges, w = sel.w;
    let v = DK.visual(bF, { titel: "Offene Forderungen nach Fälligkeit", einheit: "Mio. €", botschaft: "" });
    VB.saeulen(v.flaeche, { breite: v.breite, hoehe: v.hoehe, n: 5, id: "f-saeulen", label: i => KL[i], ist: [w.k0, w.k1, w.k2, w.k3, w.k4], vj: sel.vj.slice(), fmt: mio, bw: 26,
      auswahl: hl("klasse"), onClick: i => hlSetzen("klasse", i), fett: i => i === 4,
      tooltip: i => [`${KL[i]}${i ? " Tage überfällig" : ""} – ${sel.label}`, `30.06.2027: ${t0(w["k" + i])}${NBSP}Tsd. € · 30.06.2026: ${t0(sel.vj[i])}${NBSP}Tsd. €`,
        `${p1(w.offen ? w["k" + i] / w.offen : null)}${NBSP}% der offenen Forderungen`, "Klick hebt die Klasse hervor"] });
    bF.querySelector(".dk-botschaft").textContent = !w.offen ? "Keine offenen Forderungen in dieser Auswahl" :
      passt([`${wer(sel)}${mio(w.ueb)}${NBSP}Mio. € überfällig = ${p0(w.uebQ)}${NBSP}% der Forderungen (Vorjahr ${p0(w.uebQ0)}${NBSP}%)`,
             `${mio(w.ueb)}${NBSP}Mio. € überfällig = ${p0(w.uebQ)}${NBSP}% (Vorjahr ${p0(w.uebQ0)}${NBSP}%)`], 372);
    v = DK.visual(bZ, { titel: "Fristgerecht bezahlt", einheit: "% des Zahlungseingangs", botschaft: "" });
    VB.saeulen(v.flaeche, { breite: v.breite, hoehe: v.hoehe, n: 12, id: "z-saeulen", label: i => MON[(6 + i) % 12], ist: w.frM.map(x => (x == null ? null : x * 100)),
      vj: w.frM0.map(x => (x == null ? null : x * 100)), fmt: x => zahl(x, 0), fett: i => i === 11, max: 100, auswahl: hl("monat"), onClick: i => hlSetzen("monat", i),
      tooltip: i => [`Zahlungseingang ${RAHMEN.monat(30 + i)} ${RAHMEN.jahr(30 + i)} – ${sel.label}`, `fristgerecht ${p1(w.frM[i])}${NBSP}% · Vorjahresmonat ${p1(w.frM0[i])}${NBSP}%`,
        `Zahlungen ${t0(sel.za[0][12 + i])}${NBSP}Tsd. €, davon fristgerecht ${t0(sel.za[1][12 + i])}`, "Klick hebt den Monat hervor"] });
    bZ.querySelector(".dk-botschaft").textContent = w.fr == null ? "Keine Zahlungen in dieser Auswahl" :
      passt([`Januar–Juni ${p0(w.fr)}${NBSP}% fristgerecht nach ${p0(w.fr0)}${NBSP}% im Vorjahr`, `Jan–Jun ${p0(w.fr)}${NBSP}% (Vorjahr ${p0(w.fr0)}${NBSP}%)`], 340);
    v = DK.visual(bD, { titel: "Debitorenziel", einheit: "Tage", botschaft: "" });
    VB.saeulen(v.flaeche, { breite: v.breite, hoehe: v.hoehe, n: 6, id: "d-saeulen", label: i => MON[i], ist: w.dsoM, vj: w.dsoM0, fmt: x => zahl(x, 0), fett: i => i === 5, bw: 18,
      auswahl: hl("dso"), onClick: i => hlSetzen("dso", i),
      tooltip: i => [`Debitorenziel ${RAHMEN.monat(36 + i)} 2027 – ${sel.label}`, `${n1(w.dsoM[i])} Tage · Vorjahresmonat ${n1(w.dsoM0[i])} Tage`,
        `Forderungen Monatsende ${t0(sel.fo[12 + i])} / Umsatz ${t0(sel.um[12 + i])} Tsd. € × ${KT[12 + i]} Tage`, "Klick hebt den Monat hervor"] });
    bD.querySelector(".dk-botschaft").textContent = w.dso == null ? "Kein Umsatz in dieser Auswahl" : passt([`Jan–Jun ${n1(w.dso)} Tage, Vorjahr ${n1(w.dso0)}`, `${n1(w.dso)} Tage (VJ ${n1(w.dso0)})`], 240);
    const { out, offen } = zeilen(ges, kunden);
    const m3 = kunden.filter(z => z.w.mahn === 3).length, m2 = kunden.filter(z => z.w.mahn === 2).length, top = kunden.length ? kunden.reduce((a, b) => (a.w.ueb > b.w.ueb ? a : b)) : null;
    const SP = [
      { key: "typ", titel: "Typ", breite: 44, typ: "text" }, { key: "faellT", titel: "fällig", breite: 92, typ: "text" },
      { key: "offen", titel: "offen", breite: 80, fmt: t0, fett: true }, { key: "k0", titel: "nicht fällig", breite: 92, fmt: tb },
      { key: "k1", titel: "1–10", breite: 70, fmt: tb }, { key: "k2", titel: "11–20", breite: 70, fmt: tb }, { key: "k3", titel: "21–30", breite: 70, fmt: tb }, { key: "k4", titel: "über 30", breite: 76, fmt: tb, id: "sp-k4" },
      { key: "uebQ", titel: "überfällig %", breite: 118, typ: "balken", fmt: p0, max: 1, textBreite: 36, id: "sp-uebq" },
      { key: "mahn", titel: "Mahnstufe", breite: 84, fmt: x => (x ? String(x) : "–"), id: "sp-mahn" },
    ];
    AKT = { out, sel, w, SP };
    v = DK.visual(bT, { titel: "Offene Forderungen nach Kunden am 30.06.2027", einheit: "Tsd. €, größte Überfälligkeit zuerst",
      botschaft: !top ? "Keine offenen Forderungen in dieser Auswahl" :
        passt([`${m3} Kunden in Mahnstufe 3, ${m2} in Stufe 2; größte Überfälligkeit ${top.label} mit ${t0(top.w.ueb)}${NBSP}Tsd. € (${p0(top.w.uebQ)}${NBSP}% seiner Forderungen)`,
               `${m3} Kunden in Mahnstufe 3; größte Überfälligkeit ${top.label}`], 992) });
    VB.tabelle(v.flaeche, { breite: 992, kopf: "Kunde › Rechnung", kopfId: "sp-kunde", spalten: SP, zeilenhoehe: 17,
      gruppen: [{ titel: "", n: 4 }, { titel: "überfällig, Tage", n: 4, id: "sp-gueb" }, { titel: "", n: 2 }],
      zeilen: out, auswahl: S.auswahl, onClick: key => { S.auswahl = S.auswahl === key ? null : key; zeichnen(); },
      onAuf: key => { S.offen = offen === key ? null : key; zeichnen(); },
      sort: S.sort, onSort: key => { S.sort = key && !["typ", "faellT"].includes(key) ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); },
      tooltip: z => (z.r ? [`${FTL[z.r.ft]} ${z.r.nr}`, `Rechnungsdatum ${datum(z.r.rd)} · fällig ${datum(z.r.fd)}`, `${t0(z.r.b)}${NBSP}Tsd. € offen, ${z.r.t > 0 ? z.r.t + " Tage überfällig" : "noch nicht fällig"}`, `Mahnstufe ${mahn(z.r.t) || "–"}`]
        : z.ebene === 0 || z.rest ? [z.label, `offen ${t0(z.w.offen)}${NBSP}Tsd. €, überfällig ${p1(z.w.uebQ)}${NBSP}%`]
        : [z.label, `offen ${t0(z.w.offen)}${NBSP}Tsd. € in ${z.w.n} Rechnungen · überfällig ${t0(z.w.ueb)} (${p1(z.w.uebQ)}${NBSP}%)`,
          `Zahlungsziel ${z.ziel} Tage · Debitorenziel ${n1(z.w.dso)} Tage (Vorjahr ${n1(z.w.dso0)})`, `fristgerecht bezahlt ${p1(z.w.fr)}${NBSP}% (Vorjahr ${p1(z.w.fr0)}${NBSP}%) · höchste Mahnstufe ${z.w.mahn || "–"}`,
          "Klick filtert die Diagramme, Dreieck zeigt die Rechnungen"]) });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-faellig", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen den überfälligen Anteil gegen den Vorjahresstichtag, die Zahlungsmoral, das Debitorenziel und die Kunden in hohen Mahnstufen – berechnet für Region, Kundengruppe, Kundentyp und Auswahl. Das Original hieß „überfällig nach Tagesklassen“." },
      { nr: 2, ziel: "f-saeulen", anker: "links", versatz: [80, -10], regel: "UNIFY – Semantische Notation", titel: "Anthrazit statt Gelb bis Rot",
        text: "Alle Fälligkeitsklassen stehen anthrazit vor dem Vorjahresstichtag (grau); der Anstieg wird durch den Vergleich sichtbar. Das Original färbte die Klassen von Hellgelb bis Rot und die Tabellenzellen in denselben Tönen." },
      { nr: 3, ziel: "z-saeulen", anker: "links", versatz: [60, -10], regel: "EXPRESS – Passende Darstellung", titel: "Säulen statt Torte",
        text: "Der Anteil fristgerecht bezahlter Rechnungen steht als Säule je Monat vor dem Vorjahresmonat. Das Original zeigte eine rot-grüne Torte „Zahlungsverhalten fristgerecht/überfällig“ ohne Zeitbezug." },
      { nr: 4, ziel: "v-dso", anker: "links", versatz: [120, 50], regel: "CONDENSE – Informationsdichte", titel: "Debitorenziel ergänzt",
        text: "Das Debitorenziel je Monat (Forderungen / Umsatz × Kalendertage) verbindet die Seite mit dem Start-Cockpit der Leitung (39,6 Tage nach 30,8 im Vorjahr)." },
      { nr: 5, ziel: "sp-mahn", anker: "links", versatz: [30, -4], regel: "CHECK – Visuelle Integrität", titel: "Mahnstufe als Zahl, Summen stimmen",
        text: "Die Mahnstufe folgt einer Regel (ab 11, 21, 31 Tagen) und steht als Zahl statt als Ampelsymbol; Σ offene Rechnungen = Forderungen der Bilanz (33,7 Mio. €). Im Original passten Zeilen und Summen nicht zusammen (Kunde 4: offen 68.360, überfällig 56.000 + 12.360 bei Fälligkeit nach dem Stichtag)." },
      { nr: 6, ziel: "sp-gueb", versatz: [0, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Kunde › Rechnung",
        text: "Kunden stehen nach Überfälligkeit geordnet; das Dreieck zeigt die fünf größten überfälligen Rechnungen (danach die noch nicht fälligen). Rechnungstypen: WR Warenrechnung, TS Teilschluss-, SR Schlussrechnung der Objektprojekte." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Knopf und Doppelungen",
        text: "Der Knopf „Link zur OP-Buchhaltung“ entfällt (im Nachbau Drillthrough); Spalten Zahlung und fristgerecht wandern in Diagramm und Tooltip, Datumsangaben auf 2027 verschoben, Firma und Organisation aus den Filtern entfernt." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle offene Posten (Rechnung, Typ, Kunde, Rechnungsdatum, Fälligkeit, Betrag, Zahlungsdatum), Kalender, Kunde; Tage überfällig und Mahnstufe als berechnete Spalten zum Stichtag.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Kunde[Region]; Kunde[Kundengruppe]; Kunde[Kundentyp]" },
      { id: "B", ziel: "v-faellig", versatz: [-40, 0], titel: "Fälligkeit", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Fälligkeitsklasse (Tabelle mit Sortierspalte); Y: Offen zum Stichtag, Offen zum Vorjahresstichtag", format: "Ist #3A3F44, Vorjahr #C9C9C9" },
      { id: "C", ziel: "v-zahlung", versatz: [-40, 0], titel: "Fristgerecht bezahlt", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Zahlungsmonat; Y: DIVIDE(CALCULATE([Zahlungen]; Zahlung <= Fälligkeit); [Zahlungen])", format: "wie B" },
      { id: "D", ziel: "v-dso", versatz: [-40, 0], titel: "Debitorenziel", visual: "Gruppiertes Säulendiagramm", felder: "DIVIDE([Forderungen Monatsende]; [Umsatz]) × Kalendertage", format: "wie B" },
      { id: "E", ziel: "v-tabelle", versatz: [-40, 0], titel: "Offene Posten", visual: "Matrix; Drillthrough auf eine Seite mit allen offenen Posten",
        felder: "Zeilen: Kunde › Rechnung; Werte: Typ, Fälligkeit, offen, Klassen (Spalten), überfällig %, MAX(Mahnstufe)", format: "überfällig %: Datenbalken #3A3F44, Minimum 0, Maximum 1" },
    ],
    theme: DK.thema(),
    csv: { name: "forderungsanalyse_daten.csv", text: () => {
      const z = ["Rechnung;Typ;Kunde;Region;Kundengruppe;Kundentyp;Rechnungsdatum;Faelligkeit;Betrag_TEUR;Tage_ueberfaellig;Mahnstufe"], kd = {};
      KD.forEach(x => { kd[x[0]] = x; });
      OP.forEach(([ft, nr, k, rd, fd, b]) => { const x = kd[k]; z.push([nr, FT[ft], KN[k], REG[x[1]], KG[x[2]], TYP[x[3]], datum(rd), datum(fd), VB.csvZahl(b), Math.max(0, ST - fd), mahn(ST - fd)].join(";")); });
      return z.join("\r\n"); } },
    tabellen: () => { const { out, sel, w, SP } = AKT;
      return [
        { titel: `Offene Forderungen nach Fälligkeit (Tsd. €) – ${sel.label}`, kopf: ["Klasse", "30.06.2027", "30.06.2026"], zeilen: KL.map((k, i) => [k, t0(w["k" + i]), t0(sel.vj[i])]) },
        { titel: "Fristgerecht bezahlt je Monat (%)", kopf: ["Monat", "Ist", "Vorjahresmonat"], zeilen: w.frM.map((x, i) => [`${RAHMEN.monat(30 + i)} ${RAHMEN.jahr(30 + i)}`, p1(x), p1(w.frM0[i])]) },
        { titel: "Debitorenziel je Monat (Tage)", kopf: ["Monat", "Ist", "Vorjahresmonat"], zeilen: w.dsoM.map((x, i) => [`${RAHMEN.monat(36 + i)} 2027`, n1(x), n1(w.dsoM0[i])]) },
        { titel: "Offene Forderungen nach Kunden (Tsd. €)", kopf: ["Knoten", ...SP.map(s => s.titel)], zeilen: out.map(z => [NBSP.repeat(2 * z.ebene) + z.label, ...SP.map(s => (s.typ === "text" ? z.w[s.key] ?? "" : s.fmt(z.w[s.key])))]) },
      ]; },
  });
  zeichnen();
})();
