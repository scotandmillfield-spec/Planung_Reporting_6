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
/* Abb. 3.118 „Vertrieb: Konditionen“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Konditionen in % vom Listenumsatz (Rabatte, Skonti, Boni, gesamt) als Bullet-Charts gegen Plan und Vorjahr,
   Wasserfall vom Listenumsatz über den Umsatz zum Netto-Erlös und darunter Kundengruppe › Kunde mit Listenumsatz,
   Konditionen und Netto-Erlös (Januar–Juni 2027, Produktgeschäft). Daten: konditionen.json aus daten_konditionen.py.
   Datenschnitte Region, Kundentyp, Verkäufer; Klick auf eine Zeile filtert die Diagramme, Klick auf eine Konditionsart
   hebt sie hervor und stellt die Quotenspalte der Tabelle um, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, TYP = DATA.typen, KG = DATA.kundengruppen, VK = DATA.verkaeufer, KD = DATA.kunden, Z = DATA.zeilen;
  const S = { region: "alle", typ: "alle", vk: "alle", auswahl: null, art: null, offen: "kg0", sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.auswahl || S.art)) { S.auswahl = null; S.art = null; zeichnen(); } });
  const waehlen = key => { S.auswahl = S.auswahl === key ? null : key; zeichnen(); };
  const artWaehlen = key => { S.art = S.art === key ? null : key; zeichnen(); };
  const ARTEN = { rab: ["Rabatte", 1], sk: ["Skonti", 3], bo: ["Boni", 4] };

  /* ---------- Daten ---------- */
  const leer = () => [0, 1, 2].map(() => new Float64Array(5));
  const plus = (a, b) => a.forEach((r, j) => r.forEach((_, i) => { r[i] += b[j][i]; }));
  const passtFilter = z => (S.region === "alle" || z[1] === +S.region) && (S.typ === "alle" || z[3] === +S.typ) && (S.vk === "alle" || z[4] === +S.vk);
  function quoten(r) {
    const q = j => { const x = r[j], lu = x[0]; return lu > 0 ? { rab: x[1] / lu, sk: x[3] / lu, bo: x[4] / lu, ges: (x[1] + x[3] + x[4]) / lu } : null; };
    return { ist: q(0), vj: q(1), plan: q(2) };
  }
  function werte(r) {
    const x = r[0], q = quoten(r), art = S.art && ARTEN[S.art] ? S.art : "ges";
    return { lu: x[0], rab: x[1], u: x[2], sk: x[3], bo: x[4], nn: x[2] - x[3] - x[4], q,
      kq: q.ist ? q.ist[art] : null, dkq: q.ist && q.vj ? (q.ist[art] - q.vj[art]) * 100 : null };
  }
  function baum() {
    const kg = KG.map((n, i) => ({ key: "kg" + i, label: n, ebene: 1, r: leer(), kinder: [] })), ges = { key: "ges", label: "Gesamt", ebene: 0, r: leer(), kinder: [] };
    const ka = leer();
    Z.forEach(z => { if (!passtFilter(z)) return;
      const kn = { key: "k" + z[0], label: KD[z[0]] + (z[3] === 0 ? " (KA)" : ""), ebene: 2, r: z[5].map(x => Float64Array.from(x)), kinder: [], ka: z[3] === 0 };
      kg[z[2]].kinder.push(kn); plus(kg[z[2]].r, kn.r); plus(ges.r, kn.r); if (z[3] === 0) plus(ka, kn.r); });
    kg.forEach(g => { if (g.kinder.length) ges.kinder.push(g); });
    const setzen = k => { k.w = werte(k.r); k.kinder.forEach(setzen); };
    setzen(ges);
    return { ges, ka: werte(ka) };
  }
  const finde = (k, key) => (k.key === key ? k : k.kinder.map(x => finde(x, key)).find(Boolean));
  const MAXK = 6;
  function sichtbar(ges) {
    const out = [ges], sortiert = ks => (S.sort ? ks.slice().sort((a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key]; return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; })
      : ks.slice().sort((a, b) => b.w.lu - a.w.lu));
    (S.sort ? sortiert(ges.kinder) : ges.kinder).forEach(g => {
      out.push(g);
      if (S.offen !== g.key) return;
      const ks = sortiert(g.kinder);
      ks.slice(0, MAXK).forEach(x => out.push(x));
      if (ks.length > MAXK) { const r = leer(); ks.slice(MAXK).forEach(x => plus(r, x.r));
        out.push({ key: "rest" + g.key, label: `übrige ${ks.length - MAXK} Kunden`, ebene: 2, r, kinder: [], rest: true, w: werte(r) }); }
    });
    return out;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Produktgeschäft (ohne Objektprojekte) · Januar–Juni 2027 kumuliert" });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150,
    onChange: w => { S.region = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kundentyp", "dropdown", { optionen: [["alle", "Alle"], ...TYP.map((n, i) => [String(i), n])], wert: S.typ, breite: 150,
    onChange: w => { S.typ = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Verkäufer", "dropdown", { optionen: [["alle", "Alle"], ...VK.map((n, i) => [String(i), n])], wert: S.vk, breite: 170,
    onChange: w => { S.vk = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Konditionen");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "Rabatte + Skonti + Boni, in % vom Listenumsatz");
  const bQ = DK.box("v-quoten", 16, 130, 486, 176);
  const bW = DK.box("v-wasserfall", 522, 130, 486, 176);
  DK.haarlinie(312);
  const bT = DK.box("v-tabelle", 16, 320, 992, 322);
  const passt = VB.passt;
  const t0 = v => zahl(v, 0), p2 = v => (v == null ? "–" : zahl(v * 100, 2)), p1 = v => (v == null ? "–" : zahl(v * 100, 1)), d1 = v => (v == null ? "–" : delta(v, 1)), mio = v => zahl(v / 1000, 1);
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");

  /* ---------- Wasserfall ---------- */
  function wasserfall(flaeche, breite, hoehe, w, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Wasserfall Konditionen" }, flaeche);
    const sch = [["lu", "Listenumsatz", w.lu, 0, true], ["rab", "Rabatte", w.rab, w.lu - w.rab, false], ["u", "Umsatz", w.u, 0, true],
      ["sk", "Skonti", w.sk, w.u - w.sk, false], ["bo", "Boni", w.bo, w.u - w.sk - w.bo, false], ["nn", "Netto-Erlös", w.nn, 0, true]];
    const oben = 16, unten = 20, PH = hoehe - oben - unten, slot = breite / 6, bw = Math.min(40, slot * 0.5), max = Math.max(1e-9, w.lu), ks = PH / max, basis = oben + PH;
    const gS = sv("g", { id: "w-saeulen" }, svg), aktiv = S.art;
    sch.forEach(([key, name, v, von, summe], i) => {
      const cx = slot * i + slot / 2, blass = aktiv && !(aktiv === key || ((aktiv === "ges" || aktiv === "nn") && ARTEN[key]));
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS), h = Math.max(summe ? 0.5 : 2, v * ks), y = basis - (von + v) * ks;
      sv("rect", { x: cx - bw / 2, y: summe ? basis - v * ks : y, width: bw, height: h, fill: summe ? FARBE.ist : "#A9A9A9" }, g);
      sv("text", { x: cx, y: (summe ? basis - v * ks : y) - 4, "text-anchor": "middle", style: summe ? "font-weight:bold" : "" }, g, (summe ? "" : "−") + mio(v));
      sv("text", { x: cx, y: hoehe - 2, "text-anchor": "middle" }, g, name);
      if (i < 5) { const nxt = summe ? v : von; sv("line", { x1: cx + bw / 2, x2: cx + slot - bw / 2, y1: basis - nxt * ks + 0.5, y2: basis - nxt * ks + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg); }
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => artWaehlen(key));
      RAHMEN.tooltip(hit, () => [`${name} – ${k.label}`, `${summe ? "" : "−"}${mio(v)}${NBSP}Mio. € (${t0(v)}${NBSP}Tsd. €)`,
        `${p2(w.lu ? v / w.lu : null)}${NBSP}% vom Listenumsatz`, ARTEN[key] ? "Klick hebt die Konditionsart hervor" : key === "nn" ? "Klick hebt alle Konditionen hervor" : "Klick hebt die Stufe hervor"]);
    });
    sv("line", { x1: 0, x2: breite, y1: basis + 0.5, y2: basis + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const { ges, ka } = baum(), zeilen = sichtbar(ges), k = (S.auswahl && finde(ges, S.auswahl)) || ges, w = k.w, q = w.q;
    let v = DK.visual(bQ, { titel: "Konditionen", einheit: "% vom Listenumsatz", botschaft: "" });
    if (q.ist) {
      RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, spalten: [["Ist", 64], ["ΔPL", 100], ["ΔVJ", 100]], labelBreite: 112,
        zeilen: [["rab", "Rabatte"], ["sk", "Skonti"], ["bo", "Boni"], ["ges", "Konditionen"]].map(([key, label]) => ({ key, label, ist: q.ist[key], plan: q.plan ? q.plan[key] : null,
          vj: q.vj ? q.vj[key] : null, fmt: p2, prozent: true, richtung: -1, hinweis: key === "ges" ? "Rabatte + Skonti + Boni" : "Anstieg ungünstig (Erlösschmälerung)" })),
        auswahl: ARTEN[S.art] || S.art === "ges" ? S.art : S.art === "nn" ? "ges" : S.art ? "keine" : null, onClick: key => artWaehlen(key) });
      const d = ["rab", "sk", "bo"].map(x => (q.vj ? q.ist[x] - q.vj[x] : 0)), im = d.indexOf(Math.max(...d)), dv = q.vj ? (q.ist.ges - q.vj.ges) * 100 : null;
      bQ.querySelector(".dk-botschaft").textContent = passt([
        `${wer(k)}${p1(q.ist.ges)}${NBSP}% vom Listenumsatz, ${d1(dv)}${NBSP}%-Pkt. zum Vorjahr` + (d[im] > 0.00005 ? ` – Anstieg vor allem ${ARTEN[["rab", "sk", "bo"][im]][0]}` : ""),
        `${p1(q.ist.ges)}${NBSP}% vom Listenumsatz, ${d1(dv)}${NBSP}%-Pkt. zum Vorjahr` + (d[im] > 0.00005 ? `, vor allem ${ARTEN[["rab", "sk", "bo"][im]][0]}` : ""),
        `${p1(q.ist.ges)}${NBSP}% vom Listenumsatz (${d1(dv)}${NBSP}%-Pkt. zum Vorjahr)`], 486);
    } else bQ.querySelector(".dk-botschaft").textContent = "Keine Umsätze in dieser Auswahl";
    v = DK.visual(bW, { titel: "Vom Listenumsatz zum Netto-Erlös", einheit: "Mio. €", botschaft: "" });
    if (w.lu) wasserfall(v.flaeche, v.breite, v.hoehe, w, k);
    bW.querySelector(".dk-botschaft").textContent = !w.lu ? "Keine Umsätze in dieser Auswahl" :
      passt([`${wer(k)}Vom Listenumsatz ${mio(w.lu)}${NBSP}Mio. € bleiben ${mio(w.nn)}${NBSP}Mio. € Netto-Erlös (${p1(w.nn / w.lu)}${NBSP}%)`,
             `Netto-Erlös ${mio(w.nn)}${NBSP}Mio. € = ${p1(w.nn / w.lu)}${NBSP}% vom Listenumsatz`], 486);
    const kunden = zeilen.filter(z => z.ebene === 2 && !z.rest && z.w.kq != null), top = kunden.length ? kunden.reduce((a, b) => (a.w.kq > b.w.kq ? a : b)) : null;
    const artName = S.art && ARTEN[S.art] ? ARTEN[S.art][0] : "Konditionen";
    const SP = [
      { key: "lu", titel: "Listenumsatz", breite: 98, fmt: t0 }, { key: "rab", titel: "Rabatte", breite: 80, fmt: t0, id: "sp-rab" },
      { key: "u", titel: "Umsatz", breite: 86, fmt: t0, fett: true }, { key: "sk", titel: "Skonti", breite: 70, fmt: t0 }, { key: "bo", titel: "Boni", breite: 74, fmt: t0 },
      { key: "nn", titel: "Netto-Erlös", breite: 94, fmt: t0, id: "sp-nn" },
      { key: "kq", titel: artName + " %", breite: 136, typ: "balken", fmt: p1, max: S.art === "sk" ? 0.03 : S.art === "bo" ? 0.08 : S.art === "rab" ? 0.2 : 0.25, textBreite: 44, id: "sp-kq" },
      { key: "dkq", titel: "ΔVJ %-Pkt.", breite: 136, typ: "delta", fmt: d1, richtung: -1, nk: 1, textBreite: 44, max: 1, id: "sp-dkq" },
    ];
    AKT = { zeilen, k, w, SP };
    v = DK.visual(bT, { titel: "Konditionen nach Kunden Januar–Juni 2027", einheit: `Tsd. €, ${artName} in % vom Listenumsatz`,
      botschaft: !top ? "Keine Umsätze in dieser Auswahl" :
        passt([`Höchste Quote: ${top.label} mit ${p1(top.w.kq)}${NBSP}%` + (ka.q.ist && ka.q.vj ? `; Key Accounts ${p1(ka.q.ist[S.art && ARTEN[S.art] ? S.art : "ges"])}${NBSP}% nach ${p1(ka.q.vj[S.art && ARTEN[S.art] ? S.art : "ges"])}${NBSP}% im Vorjahr` : ""),
               `Höchste Quote: ${top.label} mit ${p1(top.w.kq)}${NBSP}%`], 992) });
    VB.tabelle(v.flaeche, { breite: 992, kopf: "Kundengruppe › Kunde", kopfId: "sp-kunde", spalten: SP, zeilenhoehe: 18,
      zeilen: zeilen.map(z => ({ ...z, auf: z.ebene === 1 ? S.offen === z.key : undefined, eltern: z.ebene === 1 })),
      auswahl: S.auswahl, onClick: key => waehlen(key), onAuf: key => { S.offen = S.offen === key ? null : key; zeichnen(); },
      sort: S.sort, onSort: key => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); },
      tooltip: z => { const y = z.w, qq = y.q; return [z.label, `Listenumsatz ${t0(y.lu)} − Rabatte ${t0(y.rab)} = Umsatz ${t0(y.u)} Tsd. €`,
        `− Skonti ${t0(y.sk)} − Boni ${t0(y.bo)} = Netto-Erlös ${t0(y.nn)} Tsd. €`,
        qq.ist ? `Rabatte ${p2(qq.ist.rab)} · Skonti ${p2(qq.ist.sk)} · Boni ${p2(qq.ist.bo)} % vom Listenumsatz` : "",
        qq.vj ? `Vorjahr: Konditionen ${p2(qq.vj.ges)}${NBSP}% · Plan ${qq.plan ? p2(qq.plan.ges) : "–"}${NBSP}%` : "Vorjahr: kein Umsatz",
        z.ebene === 0 || z.rest ? "" : "Klick filtert die Diagramme" + (z.ebene === 1 ? ", Dreieck klappt auf" : "")]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-quoten", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen die Konditionsquote mit ihrer Veränderung zum Vorjahr, den Netto-Erlös als Anteil am Listenumsatz und den Kunden mit der höchsten Quote – berechnet für Region, Kundentyp, Verkäufer und Auswahl. Das Original hieß „Konditionen in %“." },
      { nr: 2, ziel: "bu-ges", anker: "links", versatz: [134, -6], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts mit Plan und Vorjahr",
        text: "Rabatt-, Skonto- und Boniquote stehen als Bullet-Chart (Ist anthrazit, Vorjahr grau, Plan als Strich) mit Abweichungen in %-Pkt. Das Original zeigte drei blaue Säulen ohne Vergleich." },
      { nr: 3, ziel: "v-wasserfall", versatz: [0, 0], regel: "CHECK – Visuelle Integrität", titel: "Wasserfall ab null",
        text: "Der Wasserfall beginnt bei null und führt vom Listenumsatz über Rabatte zum Umsatz und über Skonti und Boni zum Netto-Erlös; Zwischensummen anthrazit, Abzüge grau. Das Original nannte die Stufen VK-Brutto, VK-Netto und Netto-Netto und zeigte eine Legende „Veränderung, Kundengr. 1“." },
      { nr: 4, ziel: "sp-dkq", versatz: [0, -4], regel: "UNIFY – Semantische Notation", titel: "Abweichung nach Wirkung",
        text: "Steigende Konditionen schmälern den Erlös und sind rot, sinkende blaugrün, mit einem Maßstab um die Nulllinie. Das Original füllte die Spalte ΔNN-VKB% durchgehend rot, obwohl sie nur den Abstand zum Listenumsatz zeigte." },
      { nr: 5, ziel: "sp-kq", versatz: [0, -4], regel: "CONDENSE – Informationsdichte", titel: "Quote je Konditionsart",
        text: "Ein Klick auf Rabatte, Skonti oder Boni hebt die Art in beiden Diagrammen hervor und stellt die Quotenspalte der Tabelle auf diese Art um." },
      { nr: 6, ziel: "z-kg0", anker: "links", versatz: [230, -2], regel: "STRUCTURE – Inhalte ordnen", titel: "Kundengruppe › Kunde",
        text: "Kundengruppen klappen auf; je Gruppe stehen die sechs umsatzstärksten Kunden, die übrigen in einer Zeile. Key Accounts sind mit (KA) gekennzeichnet." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gitternetz und Datumsfelder",
        text: "Gitternetz, Achsen mit Nachkommastellen (0,00 %) und Rahmen entfallen. Organisation, Produktgruppe und Datum von/bis verschwinden aus den Filtern; der Zeitraum steht im Untertitel." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Absatz (Kunde, Artikel, Monat, Listenumsatz, Rabatt, Umsatz, Skonto, Bonus) mit Szenario (Ist, Plan) und Kalender.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Kunde[Region]; Kunde[Kundentyp]; Verkäufer[Name]" },
      { id: "B", ziel: "v-quoten", versatz: [-40, 0], titel: "Konditionen in %", visual: "Gruppiertes Balkendiagramm (Ist schmal vor Vorjahr breit) mit Fehlerbalken für den Plan; Tabelle für die Abweichungen",
        felder: "Rabattquote = DIVIDE([Rabatte]; [Listenumsatz]), ebenso Skonti, Boni, gesamt; Vorjahr mit SAMEPERIODLASTYEAR", format: "Ist #3A3F44, Vorjahr #C9C9C9, Plan #1A1A1A" },
      { id: "C", ziel: "v-wasserfall", versatz: [-40, 0], titel: "Wasserfall", visual: "Wasserfalldiagramm",
        felder: "Kategorie: Listenumsatz, Rabatte, Skonti, Boni (Tabelle mit Sortierung); Werte negativ für Abzüge; Gesamtsumme = Netto-Erlös", format: "Zunahme #3A3F44, Abnahme #A9A9A9, Summe #3A3F44; Zwischensumme Umsatz als eigene Kategorie" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Kunden", visual: "Matrix",
        felder: "Zeilen: Kundengruppe › Kunde (Top N 6 je Gruppe); Werte: Listenumsatz, Rabatte, Umsatz, Skonti, Boni, Netto-Erlös, Konditionsquote, ΔVJ %-Pkt.",
        format: "Quote: Datenbalken #3A3F44; ΔVJ: Datenbalken negativ #00806B, positiv #C62828" },
    ],
    theme: DK.thema(),
    csv: { name: "konditionen_daten.csv", text: () => {
      const z = ["Kunde;Region;Kundengruppe;Kundentyp;Verkaeufer;Szenario;Zeitraum;Listenumsatz_TEUR;Rabatte_TEUR;Umsatz_TEUR;Skonti_TEUR;Boni_TEUR;Netto_Erloes_TEUR"], c = VB.csvZahl;
      Z.forEach(([kd, r, kg, t, vk, wr]) => [["Ist", "Jan-Jun 2027"], ["Vorjahr", "Jan-Jun 2026"], ["Plan", "Jan-Jun 2027"]].forEach(([sz, zr], j) => {
        const x = wr[j]; z.push([KD[kd], REG[r], KG[kg], TYP[t], VK[vk], sz, zr, ...x.map(c), c(Math.round((x[2] - x[3] - x[4]) * 100) / 100)].join(";")); }));
      return z.join("\r\n"); } },
    tabellen: () => { const { zeilen, k, w, SP } = AKT, q = w.q;
      return [
        { titel: `Konditionen in % vom Listenumsatz – ${k.label}`, kopf: ["Konditionsart", "Ist", "Plan", "Vorjahr"],
          zeilen: [["rab", "Rabatte"], ["sk", "Skonti"], ["bo", "Boni"], ["ges", "Konditionen gesamt"]].map(([x, n]) => [n, q.ist ? p2(q.ist[x]) : "–", q.plan ? p2(q.plan[x]) : "–", q.vj ? p2(q.vj[x]) : "–"]) },
        { titel: "Vom Listenumsatz zum Netto-Erlös (Mio. €)", kopf: ["Stufe", "Wert"], zeilen: [["Listenumsatz", mio(w.lu)], ["Rabatte", "−" + mio(w.rab)], ["Umsatz", mio(w.u)], ["Skonti", "−" + mio(w.sk)], ["Boni", "−" + mio(w.bo)], ["Netto-Erlös", mio(w.nn)]] },
        { titel: "Konditionen nach Kunden Januar–Juni 2027 (Tsd. €, %)", kopf: ["Knoten", ...SP.map(s => s.titel)], zeilen: zeilen.map(z => [NBSP.repeat(2 * z.ebene) + z.label, ...SP.map(s => s.fmt(z.w[s.key]))]) },
      ]; },
  });
  zeichnen();
})();
