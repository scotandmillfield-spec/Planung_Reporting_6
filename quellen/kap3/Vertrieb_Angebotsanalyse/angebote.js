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
/* Abb. 3.115 „Vertrieb: Angebotsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Angebotseingang und Entscheidungen (gewonnen, verloren) je Monat mit den offenen Angeboten am Monatsende,
   Trefferquote je Monat gegen den Vorjahresmonat und darunter die Produkthierarchie mit entschiedenen und gewonnenen
   Angeboten, Trefferquote, Bearbeitungsdauer und Verlustgründen (Januar–Juni 2027). Kennzahl Anzahl oder Wert
   (Angebotswert). Daten: angebote.json aus daten_angebote.py (Angebote des Bereichsmoduls Vertrieb, Produktgeschäft).
   Datenschnitte Kennzahl, Region, Kundengruppe. Klick auf eine Zeile filtert die Diagramme, das Dreieck klappt eine
   Produktgruppe auf, Klick auf einen Monat hebt ihn hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, KG = DATA.kundengruppen, PG = DATA.pg, AG = DATA.ag, GR = DATA.gruende, Z = DATA.zeilen, M0 = DATA.m0;
  const NM = 24, J0 = 12, H1 = 18;                       // Index Juli 2026, Januar 2027 in den Monatsreihen
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const GRK = ["Preis", "Lieferzeit", "Technik", "Rahmenvertrag", "verschoben"];
  const S = { kenn: "n", region: "alle", kg: "alle", auswahl: null, offen: "pg5", sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const mName = j => `${RAHMEN.monat(M0 + j)} ${RAHMEN.jahr(M0 + j)}`;

  /* ---------- Daten ---------- */
  const leer = () => ({ m: Array.from({ length: 8 }, () => new Float64Array(NM)), g: new Float64Array(10), d: new Float64Array(4), ae: 0 });
  const plus = (a, z) => { for (let n = 0; n < 8; n++) for (let i = 0; i < NM; i++) a.m[n][i] += z.m[n][i];
    for (let i = 0; i < 10; i++) a.g[i] += z.g[i]; for (let i = 0; i < 4; i++) a.d[i] += z.d[i]; a.ae += z.ae; };
  function baum() {
    const ag = AG.map(([n, p], i) => ({ key: "ag" + i, label: n, ebene: 2, r: leer(), kinder: [], pg: p }));
    Z.forEach(([r, kg, a, m, g, d, ae]) => {
      if (S.region !== "alle" && r !== +S.region) return;
      if (S.kg !== "alle" && kg !== +S.kg) return;
      plus(ag[a].r, { m, g, d, ae });
    });
    const ges = { key: "ges", label: "Gesamt", ebene: 0, r: leer(), kinder: [] };
    const pg = PG.map((n, i) => ({ key: "pg" + i, label: n, ebene: 1, r: leer(), kinder: [] }));
    ag.forEach(x => { pg[x.pg].kinder.push(x); plus(pg[x.pg].r, x.r); });
    pg.forEach(p => { ges.kinder.push(p); plus(ges.r, p.r); });
    return ges;
  }
  const finde = (k, key) => (k.key === key ? k : k.kinder.map(x => finde(x, key)).find(Boolean));
  const su = (a, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]; return s; };
  const off = () => (S.kenn === "n" ? 0 : 1);
  function werte(r) {
    const o = off(), gew = su(r.m[2 + o], H1, NM), ent = gew + su(r.m[4 + o], H1, NM);
    const gew0 = su(r.m[2 + o], 6, 12), ent0 = gew0 + su(r.m[4 + o], 6, 12);
    const tq = ent > 0 ? gew / ent : null, tq0 = ent0 > 0 ? gew0 / ent0 : null;
    const w = { ent, gew, tq, tq0, dtq: tq != null && tq0 != null ? (tq - tq0) * 100 : null,
      dauer: r.d[1] ? r.d[0] / r.d[1] : null, dauer0: r.d[3] ? r.d[2] / r.d[3] : null, ae: r.ae,
      offen: r.m[6 + o][NM - 1] };
    GR.forEach((_, i) => { w["g" + i] = r.g[i + (S.kenn === "n" ? 0 : 5)]; });
    return w;
  }
  function sichtbar(ges) {
    const out = [], setzen = k => { k.w = werte(k.r); k.kinder.forEach(setzen); };
    const lauf = k => { out.push(k);
      if (k.ebene === 0 || S.offen === k.key) { let ks = k.kinder;
        if (S.sort) ks = ks.slice().sort((a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key]; return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; });
        ks.forEach(lauf); } };
    setzen(ges); lauf(ges);
    return out;
  }
  const knoten = ges => (S.auswahl && S.auswahl.typ === "knoten" && finde(ges, S.auswahl.key)) || ges;
  function monate(k) {
    const o = off(), r = k.r, out = [];
    for (let i = 0; i < 12; i++) { const j = J0 + i, g = r.m[2 + o][j], v = r.m[4 + o][j], g0 = r.m[2 + o][j - 12], v0 = r.m[4 + o][j - 12];
      out.push({ j, ein: r.m[o][j], gew: g, ver: v, offen: r.m[6 + o][j], tq: g + v > 0 ? g / (g + v) : null, tq0: g0 + v0 > 0 ? g0 / (g0 + v0) : null }); }
    return out;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj", "gut", "schlecht"], untertitel: "Angebote des Produktgeschäfts · Juli 2026 bis Juni 2027, Tabelle Januar–Juni 2027" });
  DK.schnitt(L.filter, "Kennzahl", "knoepfe", { optionen: [["n", "Anzahl"], ["w", "Wert"]], wert: S.kenn, onChange: w => { S.kenn = w; zeichnen(); } });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150,
    onChange: w => { S.region = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])], wert: S.kg, breite: 210,
    onChange: w => { S.kg = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Trefferquote");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "gewonnene / entschiedene Angebote (Anzahl bzw. Angebotswert)");
  const bA = DK.box("v-angebote", 16, 130, 610, 176);
  const bQ = DK.box("v-treffer", 646, 130, 362, 176);
  DK.haarlinie(312);
  const bT = DK.box("v-tabelle", 16, 320, 992, 322);

  const passt = VB.passt;
  const n0 = v => zahl(v, 0), n1 = v => (v == null ? "–" : zahl(v, 1)), q1 = v => (v == null ? "–" : zahl(v * 100, 1));
  const d1 = v => (v == null ? "–" : delta(v, 1));
  function einheit(max) {
    if (S.kenn === "n") return { text: "Anzahl", f: v => zahl(v, 0), kurz: "" };
    return max >= 3000 ? { text: "Mio. €", f: v => zahl(v / 1000, 1), kurz: NBSP + "Mio. €" } : { text: "Tsd. €", f: v => zahl(v, 0), kurz: NBSP + "Tsd. €" };
  }
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");
  const blassMonat = i => S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
  const GEW = "#6E747A", VERL = "#D4D4D4";

  /* ---------- Eingang (nach oben), gewonnen und verloren (nach unten), offen am Monatsende ---------- */
  function angebote(flaeche, breite, hoehe, mo, e, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Angebote je Monat" }, flaeche);
    const links = 84, oben = 15, unten = 35, PH = hoehe - oben - unten - 13, slot = (breite - links) / 12, bw = Math.min(20, slot * 0.6);
    const maxO = Math.max(1e-9, ...mo.map(x => x.ein)), maxU = Math.max(1e-9, ...mo.map(x => x.gew + x.ver)), ks = PH / (maxO + maxU), y0 = oben + maxO * ks;
    sv("text", { x: 0, y: y0 - 6, class: "muted" }, svg, "Eingang");
    const lg = sv("g", { id: "a-legende" }, svg);
    [[GEW, "gewonnen", 8], [VERL, "verloren", 25]].forEach(([f, t, dy]) => {
      sv("rect", { x: 0, y: y0 + dy - 1, width: 10, height: 10, fill: f }, lg);
      sv("text", { x: 14, y: y0 + dy + 9, class: "muted" }, lg, t); });
    sv("text", { x: 0, y: hoehe - 2, class: "muted", id: "a-offen" }, svg, "offen");
    const gS = sv("g", { id: "a-saeulen" }, svg);
    mo.forEach((x, i) => {
      const cx = links + slot * i + slot / 2, fett = i === 11 ? "font-weight:bold" : "", g = sv("g", { class: "dk-klick" + (blassMonat(i) ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw / 2, y: y0 - x.ein * ks, width: bw, height: x.ein * ks, fill: FARBE.ist }, g);
      sv("rect", { x: cx - bw / 2, y: y0, width: bw, height: x.gew * ks, fill: GEW }, g);
      sv("rect", { x: cx - bw / 2, y: y0 + x.gew * ks, width: bw, height: x.ver * ks, fill: VERL }, g);
      sv("text", { x: cx, y: y0 - x.ein * ks - 3, "text-anchor": "middle", style: fett }, g, e.f(x.ein));
      sv("text", { x: cx, y: y0 + (x.gew + x.ver) * ks + 13, "text-anchor": "middle", style: fett }, g, e.f(x.gew + x.ver));
      sv("text", { x: cx, y: hoehe - 19, "text-anchor": "middle", style: fett }, g, MON[(M0 + x.j) % 12]);
      sv("text", { x: cx, y: hoehe - 2, "text-anchor": "middle", class: "muted", style: fett }, g, e.f(x.offen));
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${mName(x.j)} – ${k.label}`, `Eingang ${e.f(x.ein)}${e.kurz} · entschieden ${e.f(x.gew + x.ver)}`,
        `gewonnen ${e.f(x.gew)} · verloren ${e.f(x.ver)} · Trefferquote ${q1(x.tq)}${NBSP}%`, `offen am Monatsende ${e.f(x.offen)}`, "Klick hebt den Monat hervor"]);
    });
    sv("line", { x1: links, x2: breite, y1: y0 + 0.5, y2: y0 + 0.5, stroke: "#FFFFFF", "stroke-width": 2 }, svg);
  }

  /* ---------- Hierarchische Matrix ---------- */
  function spalten() {
    return [
      { key: "ent", titel: "entschieden", breite: 84, fmt: n0 }, { key: "gew", titel: "gewonnen", breite: 78, fmt: n0 },
      { key: "tq", titel: "Trefferquote", breite: 112, typ: "balken", fmt: q1, max: 0.6, textBreite: 42, id: "sp-tq" },
      { key: "dtq", titel: "ΔVJ", breite: 58, typ: "dtext", fmt: d1, richtung: 1, nk: 1, id: "sp-dtq" },
      { key: "dauer", titel: "Ø Tage", breite: 60, fmt: n1, id: "sp-dauer" },
      ...GRK.map((t, i) => ({ key: "g" + i, titel: t, breite: [62, 72, 66, 106, 84][i], fmt: n0, id: i === 0 ? "sp-preis" : undefined })),
    ];
  }

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const ges = baum(), zeilen = sichtbar(ges), k = knoten(ges), w = k.w, mo = monate(k);
    const e = einheit(Math.max(...mo.map(x => Math.max(x.ein, x.gew + x.ver, x.offen))));
    const mm = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : 11, x = mo[mm];
    let v = DK.visual(bA, { titel: "Angebote je Monat", einheit: e.text + ", offen am Monatsende", botschaft: "" });
    angebote(v.flaeche, v.breite, v.hoehe, mo, e, k);
    bA.querySelector(".dk-botschaft").textContent = !w.ent ? "Keine Angebote in dieser Auswahl" :
      passt([`${wer(k)}${MON[(M0 + x.j) % 12]} Eingang ${e.f(x.ein)}, entschieden ${e.f(x.gew + x.ver)}, davon gewonnen ${e.f(x.gew)}; offen ${e.f(x.offen)}`,
             `${MON[(M0 + x.j) % 12]}: Eingang ${e.f(x.ein)}, entschieden ${e.f(x.gew + x.ver)}, offen ${e.f(x.offen)}`], 610);
    v = DK.visual(bQ, { titel: "Trefferquote je Monat", einheit: "%, " + (S.kenn === "n" ? "Anzahl" : "Angebotswert"), botschaft: "" });
    VB.saeulen(v.flaeche, { breite: v.breite, hoehe: v.hoehe, n: 12, id: "q-saeulen", label: i => MON[(M0 + mo[i].j) % 12],
      ist: mo.map(y => (y.tq == null ? null : y.tq * 100)), vj: mo.map(y => (y.tq0 == null ? null : y.tq0 * 100)), fmt: v2 => zahl(v2, 0),
      fett: i => i === 11, auswahl: S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : null, onClick: i => waehlen("monat", i),
      tooltip: i => [`${mName(mo[i].j)} – ${k.label}`, `Trefferquote ${q1(mo[i].tq)}${NBSP}% · Vorjahresmonat ${q1(mo[i].tq0)}${NBSP}%`,
        `gewonnen ${e.f(mo[i].gew)} von ${e.f(mo[i].gew + mo[i].ver)} entschiedenen Angeboten`, "Klick hebt den Monat hervor"] });
    bQ.querySelector(".dk-botschaft").textContent = w.tq == null ? "Keine Angebote in dieser Auswahl" :
      passt([`${wer(k)}Januar–Juni ${q1(w.tq)}${NBSP}% nach ${q1(w.tq0)}${NBSP}% im Vorjahr (${d1(w.dtq)}${NBSP}%-Pkt.), ${MON[(M0 + x.j) % 12]} ${q1(x.tq)}${NBSP}%`,
             `Januar–Juni ${q1(w.tq)}${NBSP}% nach ${q1(w.tq0)}${NBSP}% im Vorjahr (${d1(w.dtq)}${NBSP}%-Pkt.)`,
             `Januar–Juni ${q1(w.tq)}${NBSP}%, Vorjahr ${q1(w.tq0)}${NBSP}%`], 362);
    const pg = ges.kinder.filter(y => y.w.tq != null), lo = pg.length ? pg.reduce((a, b) => (a.w.tq < b.w.tq ? a : b)) : null;
    const verl = ges.w.ent - ges.w.gew, gi = GR.map((_, i) => ges.w["g" + i]), top = gi.indexOf(Math.max(...gi));
    AKT = { zeilen, k, mo, e, sp: spalten() };
    v = DK.visual(bT, { titel: "Angebote nach Produkthierarchie Januar–Juni 2027", einheit: (S.kenn === "n" ? "Anzahl" : "Angebotswert Tsd. €") + ", Trefferquote %, ΔVJ %-Pkt.",
      botschaft: !lo || !verl ? "Keine Angebote in dieser Auswahl" :
        passt([`Häufigster Verlustgrund ${GR[top]} (${zahl(gi[top] / verl * 100, 0)}${NBSP}% der verlorenen Angebote); niedrigste Trefferquote: ${lo.label} mit ${q1(lo.w.tq)}${NBSP}%`,
               `Häufigster Verlustgrund ${GR[top]} (${zahl(gi[top] / verl * 100, 0)}${NBSP}%); niedrigste Trefferquote ${lo.label}`], 992) });
    VB.tabelle(v.flaeche, { breite: 992, kopf: "Produkthierarchie", kopfId: "sp-hier", spalten: AKT.sp, zeilenhoehe: 17,
      gruppen: [{ titel: "", n: 5 }, { titel: "verloren nach Grund", n: 5, id: "sp-gruende" }],
      zeilen: zeilen.map(z => ({ ...z, auf: z.ebene === 1 ? S.offen === z.key : undefined, eltern: z.ebene === 1 })),
      auswahl: S.auswahl && S.auswahl.typ === "knoten" ? S.auswahl.key : null, onClick: key => waehlen("knoten", key),
      onAuf: key => { S.offen = S.offen === key ? null : key; zeichnen(); },
      sort: S.sort, onSort: key => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); },
      tooltip: z => { const y = z.w, eh = S.kenn === "n" ? "" : NBSP + "Tsd. €";
        return [z.label, `entschieden ${n0(y.ent)}${eh} · gewonnen ${n0(y.gew)} · Trefferquote ${q1(y.tq)}${NBSP}%`,
          `Vorjahr ${q1(y.tq0)}${NBSP}% (${d1(y.dtq)}${NBSP}%-Pkt.) · Auftragseingang ${n0(y.ae)}${NBSP}Tsd. €`,
          `Ø Bearbeitungsdauer ${n1(y.dauer)} Tage (Vorjahr ${n1(y.dauer0)}) · offen 30.06.2027 ${n0(y.offen)}`,
          "verloren: " + GR.map((g, i) => `${g} ${n0(y["g" + i])}`).join(" · "),
          z.ebene === 0 ? "" : "Klick filtert die Diagramme" + (z.ebene === 1 ? ", Dreieck klappt auf" : "")]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-treffer", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen Eingang, Entscheidungen und offene Angebote des gewählten Monats, die Trefferquote gegen das Vorjahr und den häufigsten Verlustgrund – berechnet für Kennzahl, Region, Kundengruppe und Auswahl. Das Original hieß nur „Angebote“." },
      { nr: 2, ziel: "q-saeulen", anker: "links", versatz: [150, 30], regel: "EXPRESS – Passende Darstellung", titel: "Säulen statt Torte",
        text: "Die Trefferquote steht als Säule je Monat vor dem Vorjahresmonat; so wird der Rückgang 2027 sichtbar. Das Original zeigte eine Torte aus Hit- und Lostrate (7,1 % zu 92,9 %) ohne Zeitbezug." },
      { nr: 3, ziel: "v-angebote", versatz: [-150, 0], regel: "UNIFY – Semantische Notation", titel: "Grautöne statt Rot und Grün",
        text: "Eingang anthrazit nach oben, entschiedene Angebote nach unten (gewonnen dunkelgrau, verloren hellgrau), direkt beschriftet. Rot und Blaugrün bewerten nur die Abweichung der Trefferquote zum Vorjahr. Das Original färbte die Linien „gewonnen“ grün und „verloren“ rot." },
      { nr: 4, ziel: "a-offen", anker: "links", versatz: [60, -20], regel: "CHECK – Visuelle Integrität", titel: "Bestand als Zahl, eine Achse",
        text: "Offene Angebote am Monatsende stehen als Zahlenzeile unter den Säulen. Das Original mischte Eingang, negativen Abgang, Endbestand und zwei Linien auf einer Achse von −40 bis 50; der Bestand zählte zudem bei 39 Angeboten nur 14 gewonnene." },
      { nr: 5, ziel: "sp-gruende", versatz: [0, -4], regel: "CONDENSE – Informationsdichte", titel: "Eine Zeile je Knoten",
        text: "Anzahl oder Wert wählt der Datenschnitt Kennzahl; das Original führte für jedes Produkt zwei Zeilen (Anzahl und Umsatz). Verlustgründe nach dem Modell: Preis, Lieferzeit, technische Lösung, Rahmenvertrag eines Wettbewerbers, Projekt verschoben." },
      { nr: 6, ziel: "sp-tq", versatz: [0, -4], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Balken statt Ampelzellen",
        text: "Die Trefferquote steht als Balken mit einem Maßstab (0–60 %), die Abweichung zum Vorjahr nach Wirkung gefärbt. Das Original färbte die Hitrate gelb, grün und rosa und setzte die Bearbeitungsdauer als Rahmenbalken in die Zelle." },
      { nr: 7, ziel: "z-pg5", anker: "links", versatz: [250, -2], regel: "STRUCTURE – Inhalte ordnen", titel: "Hierarchie aufklappbar",
        text: "Produktgruppe und Artikelgruppe klappen per Dreieck auf; ein Klick auf eine Zeile zeigt beide Diagramme für diesen Knoten, die Spaltenköpfe sortieren innerhalb der Ebene." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Angebote (Angebot, Kunde, Artikelgruppe, Angebotsdatum, Entscheidung, Status, Wert, Verlustgrund) mit zwei Beziehungen zum Kalender (Angebotsdatum aktiv, Entscheidung über USERELATIONSHIP). Kennzahl über einen Feldparameter (Anzahl | Wert).",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln bzw. Dropdown)", felder: "Feldparameter Kennzahl; Kunde[Region]; Kunde[Kundengruppe]" },
      { id: "B", ziel: "v-angebote", versatz: [-40, 0], titel: "Angebote je Monat", visual: "Gestapeltes Säulendiagramm",
        felder: "X: Monat; Y: Eingang, −Gewonnen, −Verloren (Entscheidungsmonat); Offen = CALCULATE(COUNTROWS(Angebote); Angebotsdatum ≤ Monatsende; Entscheidung > Monatsende oder leer)",
        format: "Eingang #3A3F44, gewonnen #6E747A, verloren #D4D4D4; Datenbeschriftung an; Achsen aus; Offen als Matrix mit einer Zeile unter dem Diagramm" },
      { id: "C", ziel: "v-treffer", versatz: [-40, 0], titel: "Trefferquote je Monat", visual: "Gruppiertes Säulendiagramm",
        felder: "Trefferquote = DIVIDE([Gewonnen]; [Gewonnen] + [Verloren]); Vorjahr mit SAMEPERIODLASTYEAR", format: "Ist #3A3F44, Vorjahr #C9C9C9, Überlappung 30 %" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Produkthierarchie", visual: "Matrix",
        felder: "Zeilen: Produktgruppe › Artikelgruppe; Werte: Entschieden, Gewonnen, Trefferquote, ΔVJ, Ø Tage = AVERAGEX(Angebote; Entscheidung − Angebotsdatum), Verloren je Verlustgrund (Spalten)",
        format: "Trefferquote: Datenbalken #3A3F44, Minimum 0, Maximum 0,6; ΔVJ: bedingte Schriftfarbe #00806B / #C62828" },
    ],
    theme: DK.thema(),
    csv: { name: "angebotsanalyse_daten.csv", text: () => {
      const z = ["Region;Kundengruppe;Produktgruppe;Artikelgruppe;Monat;Eingang_Anzahl;Eingang_Wert_TEUR;Gewonnen_Anzahl;Gewonnen_Wert_TEUR;Verloren_Anzahl;Verloren_Wert_TEUR;Offen_Monatsende_Anzahl;Offen_Monatsende_Wert_TEUR"];
      Z.forEach(([r, kg, a, m]) => { for (let i = 0; i < NM; i++) { if (!m.some(x => x[i])) continue; const mm = M0 + i;
        z.push([REG[r], KG[kg], PG[AG[a][1]], AG[a][0], `${RAHMEN.jahr(mm)}-${String(mm % 12 + 1).padStart(2, "0")}`, ...m.map(x => VB.csvZahl(x[i]))].join(";")); } });
      return z.join("\r\n"); } },
    tabellen: () => { const { zeilen, k, mo, e, sp } = AKT;
      return [
        { titel: `Angebote je Monat (${e.text}) – ${k.label}`, kopf: ["Monat", "Eingang", "gewonnen", "verloren", "offen Monatsende", "Trefferquote %", "Vorjahresmonat %"],
          zeilen: mo.map(x => [mName(x.j), e.f(x.ein), e.f(x.gew), e.f(x.ver), e.f(x.offen), q1(x.tq), q1(x.tq0)]) },
        { titel: `Angebote nach Produkthierarchie Januar–Juni 2027 (${S.kenn === "n" ? "Anzahl" : "Tsd. €"})`, kopf: ["Knoten", ...sp.map(s => s.titel)],
          zeilen: zeilen.map(z => [NBSP.repeat(2 * z.ebene) + z.label, ...sp.map(s => s.fmt(z.w[s.key]))]) },
      ]; },
  });
  zeichnen();
})();
