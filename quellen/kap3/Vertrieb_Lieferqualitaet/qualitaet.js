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
/* Abb. 3.121 „Vertrieb: Lieferqualität“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Reklamations-, Rücklauf- und Gutschriftenquote je Monat Januar–Juni 2027 gegen den Vorjahresmonat (Reklamationsquote
   mit Plan) und darunter Kundengruppe › Kunde mit Liefermenge, Umsatz, Reklamationen, Rückläufen, Gutschriften und
   Stornos (Januar–Juni 2027, Produktgeschäft). Daten: lieferqualitaet.json aus daten_lieferqualitaet.py. Datenschnitte
   Region, Kundengruppe, Kundentyp; Klick auf einen Monat hebt ihn in allen Diagrammen hervor, Klick auf eine Zeile
   filtert die Diagramme, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, KG = DATA.kundengruppen, TYP = DATA.typen, KD = DATA.kunden, PLAN = DATA.plan_rekl, Z = DATA.zeilen, M0 = DATA.m0;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"], NM = 18, H1 = 12, MAXK = 6;
  const S = { region: "alle", kg: "alle", typ: "alle", auswahl: null, monat: null, offen: "kg0", sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.auswahl || S.monat != null)) { S.auswahl = null; S.monat = null; zeichnen(); } });
  const waehlen = key => { S.auswahl = S.auswahl === key ? null : key; zeichnen(); };

  /* ---------- Daten ---------- */
  const leer = () => Array.from({ length: 8 }, () => new Float64Array(NM));
  const plus = (a, b) => a.forEach((r, n) => r.forEach((_, i) => { r[i] += b[n][i]; }));
  const su = (x, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += x[i]; return s; };
  function werte(r) {
    const h = n => su(r[n], H1, NM), v = n => su(r[n], 0, 6), q = (a, b) => (b > 0 ? a / b : null);
    const w = { lm: h(0), u: h(1), f: h(2), rm: h(3), rk: h(4), gs: h(5), sl: h(6), sr: h(7) };
    w.qRekl = q(w.rm, w.lm); w.qRueck = q(w.rk, w.lm); w.qGut = q(w.gs, w.u);
    w.vRekl = q(v(3), v(0)); w.vRueck = q(v(4), v(0)); w.vGut = q(v(5), v(1));
    w.mon = Array.from({ length: 6 }, (_, j) => { const i = H1 + j, k = j;
      return { rekl: q(r[3][i], r[0][i]), rueck: q(r[4][i], r[0][i]), gut: q(r[5][i], r[1][i]), vrekl: q(r[3][k], r[0][k]), vrueck: q(r[4][k], r[0][k]), vgut: q(r[5][k], r[1][k]),
        f: r[2][i], rm: r[3][i], rk: r[4][i], gs: r[5][i], lm: r[0][i] }; });
    return w;
  }
  function baum() {
    const kg = KG.map((n, i) => ({ key: "kg" + i, label: n, ebene: 1, r: leer(), kinder: [] })), ges = { key: "ges", label: "Gesamt", ebene: 0, r: leer(), kinder: [] };
    Z.forEach(([k, r, g, t, z]) => {
      if (S.region !== "alle" && r !== +S.region) return;
      if (S.kg !== "alle" && g !== +S.kg) return;
      if (S.typ !== "alle" && t !== +S.typ) return;
      const kn = { key: "k" + k, label: KD[k] + (t === 0 ? " (KA)" : ""), ebene: 2, r: z.map(x => Float64Array.from(x)), kinder: [] };
      kg[g].kinder.push(kn); plus(kg[g].r, kn.r); plus(ges.r, kn.r);
    });
    ges.kinder = kg.filter(x => x.kinder.length);
    const setzen = k => { k.w = werte(k.r); k.kinder.forEach(setzen); };
    setzen(ges);
    return ges;
  }
  const finde = (k, key) => (k.key === key ? k : k.kinder.map(x => finde(x, key)).find(Boolean));
  function sichtbar(ges) {
    const out = [ges], ord = ks => ks.slice().sort(S.sort ? (a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key]; return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; }
      : (a, b) => b.w.f - a.w.f || b.w.lm - a.w.lm);
    (S.sort ? ord(ges.kinder) : ges.kinder).forEach(g => {
      out.push(g);
      if (S.offen !== g.key) return;
      const ks = ord(g.kinder);
      ks.slice(0, MAXK).forEach(x => out.push(x));
      if (ks.length > MAXK) { const r = leer(); ks.slice(MAXK).forEach(x => plus(r, x.r));
        out.push({ key: "rest" + g.key, label: `übrige ${ks.length - MAXK} Kunden`, ebene: 2, r, kinder: [], rest: true, w: werte(r) }); }
    });
    return out;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj"], untertitel: "Produktgeschäft · Januar–Juni 2027 kumuliert, Monate im Vergleich zum Vorjahresmonat" });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150, onChange: w => { S.region = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])], wert: S.kg, breite: 210, onChange: w => { S.kg = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kundentyp", "dropdown", { optionen: [["alle", "Alle"], ...TYP.map((n, i) => [String(i), n])], wert: S.typ, breite: 150, onChange: w => { S.typ = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Quoten");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "Reklamation, Rücklauf / Liefermenge · Gutschrift / Umsatz");
  const bR = DK.box("v-rekl", 16, 130, 312, 176), bL = DK.box("v-rueck", 356, 130, 312, 176), bG = DK.box("v-gut", 696, 130, 312, 176);
  DK.haarlinie(312);
  const bT = DK.box("v-tabelle", 16, 320, 992, 322);
  const passt = VB.passt;
  const n0 = v => (v == null ? "–" : zahl(v, 0)), q2 = v => (v == null ? "–" : zahl(v * 100, 2)), d2 = v => (v == null ? "–" : delta(v, 2));
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");

  function quoteVisual(box, titel, einheit, k, key, vkey, plan, idp) {
    const w = k.w, v = DK.visual(box, { titel, einheit, botschaft: "" });
    VB.saeulen(v.flaeche, { breite: v.breite, hoehe: v.hoehe, n: 6, id: idp, label: i => MON[i], ist: w.mon.map(x => (x[key] == null ? null : x[key] * 100)),
      vj: w.mon.map(x => (x[vkey] == null ? null : x[vkey] * 100)), fmt: x => zahl(x, 2), fett: i => i === 5, bw: 24,
      plan: plan != null ? PLAN.map(x => x * 100) : null, auswahl: S.monat,
      onClick: i => { S.monat = S.monat === i ? null : i; zeichnen(); },
      tooltip: i => { const x = w.mon[i]; return [`${titel} ${RAHMEN.monat(M0 + H1 + i)} 2027 – ${k.label}`, `${q2(x[key])}${NBSP}% · Vorjahresmonat ${q2(x[vkey])}${NBSP}%${plan != null ? ` · Plan ${q2(plan)}${NBSP}%` : ""}`,
        `Liefermenge ${n0(x.lm)} Stück · ${n0(x.f)} Reklamationen (${n0(x.rm)} Stück) · Rücknahme ${n0(x.rk)} Stück · Gutschrift ${zahl(x.gs, 1)}${NBSP}Tsd. €`, "Klick hebt den Monat hervor"]; } });
    const ist = w["q" + key[0].toUpperCase() + key.slice(1)], vj = w["v" + key[0].toUpperCase() + key.slice(1)];
    box.querySelector(".dk-botschaft").textContent = ist == null ? "Keine Lieferungen in dieser Auswahl" :
      passt([`${wer(k)}Januar–Juni ${q2(ist)}${NBSP}% nach ${q2(vj)}${NBSP}%${plan != null ? `, Plan ${q2(plan)}${NBSP}%` : " im Vorjahr"}`,
             `Januar–Juni ${q2(ist)}${NBSP}% (Vorjahr ${q2(vj)}${NBSP}%)`, `Jan–Jun ${q2(ist)}${NBSP}%`], 312);
  }

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const ges = baum(), zeilen = sichtbar(ges), k = (S.auswahl && finde(ges, S.auswahl)) || ges;
    const planH1 = PLAN.reduce((s, x) => s + x, 0) / PLAN.length;
    quoteVisual(bR, "Reklamationsquote", "%, Strich = Plan", k, "rekl", "vrekl", planH1, "r-saeulen");
    quoteVisual(bL, "Rücklaufquote", "%", k, "rueck", "vrueck", null, "l-saeulen");
    quoteVisual(bG, "Gutschriftenquote", "%", k, "gut", "vgut", null, "g-saeulen");
    const kunden = zeilen.filter(z => z.ebene === 2 && !z.rest && z.w.qRekl != null), top = kunden.length ? kunden.reduce((a, b) => (a.w.qRekl > b.w.qRekl ? a : b)) : null;
    const SP = [
      { key: "lm", titel: "Liefermenge", breite: 92, fmt: n0 }, { key: "u", titel: "Umsatz", breite: 72, fmt: n0 },
      { key: "f", titel: "Fälle", breite: 52, fmt: n0, id: "sp-faelle" }, { key: "rm", titel: "Stück", breite: 62, fmt: n0 },
      { key: "qRekl", titel: "Quote", breite: 90, typ: "balken", fmt: q2, max: 0.008, textBreite: 40, id: "sp-qrekl" },
      { key: "rk", titel: "Stück", breite: 62, fmt: n0 }, { key: "qRueck", titel: "Quote", breite: 90, typ: "balken", fmt: q2, max: 0.008, textBreite: 40 },
      { key: "sl", titel: "Storno", breite: 60, fmt: n0 },
      { key: "gs", titel: "Tsd. €", breite: 62, fmt: v => zahl(v, 0) }, { key: "qGut", titel: "Quote", breite: 90, typ: "balken", fmt: q2, max: 0.008, textBreite: 40, id: "sp-qgut" },
      { key: "sr", titel: "Storno", breite: 60, fmt: n0, id: "sp-sr" },
    ];
    AKT = { zeilen, k, SP };
    const v = DK.visual(bT, { titel: "Lieferqualität nach Kunden Januar–Juni 2027", einheit: "Stück, Tsd. €, Anzahl, Quoten in %",
      botschaft: !top ? "Keine Lieferungen in dieser Auswahl" :
        passt([`Höchste Reklamationsquote: ${top.label} mit ${q2(top.w.qRekl)}${NBSP}% (${n0(top.w.f)} Fälle); Gutschriften gesamt ${zahl(ges.w.gs, 0)}${NBSP}Tsd. € nach ${n0(ges.w.f)} Reklamationen`,
               `Höchste Reklamationsquote: ${top.label} mit ${q2(top.w.qRekl)}${NBSP}%`], 992) });
    VB.tabelle(v.flaeche, { breite: 992, kopf: "Kundengruppe › Kunde", kopfId: "sp-kunde", spalten: SP, zeilenhoehe: 17,
      gruppen: [{ titel: "", n: 2 }, { titel: "Reklamation", n: 3, id: "sp-g-rekl" }, { titel: "Rücklauf", n: 3, id: "sp-g-rueck" }, { titel: "Gutschrift", n: 3, id: "sp-g-gut" }],
      zeilen: zeilen.map(z => ({ ...z, auf: z.ebene === 1 ? S.offen === z.key : undefined, eltern: z.ebene === 1 })),
      auswahl: S.auswahl, onClick: waehlen, onAuf: key => { S.offen = S.offen === key ? null : key; zeichnen(); },
      sort: S.sort, onSort: key => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); },
      tooltip: z => { const y = z.w; return [z.label, `Liefermenge ${n0(y.lm)} Stück · Umsatz ${n0(y.u)} Tsd. €`,
        `Reklamationen ${n0(y.f)} Fälle, ${n0(y.rm)} Stück = ${q2(y.qRekl)}${NBSP}% (Vorjahr ${q2(y.vRekl)}${NBSP}%)`,
        `Rücknahme ${n0(y.rk)} Stück = ${q2(y.qRueck)}${NBSP}% · stornierte Lieferscheine ${n0(y.sl)}`,
        `Gutschriften ${zahl(y.gs, 1)}${NBSP}Tsd. € = ${q2(y.qGut)}${NBSP}% vom Umsatz · stornierte Rechnungen ${n0(y.sr)}`,
        z.ebene === 0 || z.rest ? "" : "Klick filtert die Diagramme" + (z.ebene === 1 ? ", Dreieck klappt auf" : "")]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-rekl", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen jede Quote für Januar–Juni gegen Vorjahr bzw. Plan und den Kunden mit der höchsten Reklamationsquote – berechnet für Region, Kundengruppe, Kundentyp und Auswahl. Das Original setzte nur die Quoten in Ampelfarben über die Bullet-Charts." },
      { nr: 2, ziel: "r-saeulen", anker: "links", versatz: [80, -10], regel: "EXPRESS – Passende Darstellung", titel: "Quoten statt Anzahlen",
        text: "Die Monatsdiagramme zeigen Quoten mit dem Vorjahresmonat, damit der Verlauf unabhängig von der Liefermenge vergleichbar ist; die Reklamationsquote zusätzlich mit dem Plan 0,25 %. Das Original zeigte Bullet-Charts ohne Erklärung der Marken und darunter Anzahlen (Rückläufe, Reklamationen) und Gutschriften in €." },
      { nr: 3, ziel: "v-gut", anker: "links", versatz: [190, 50], regel: "UNIFY – Semantische Notation", titel: "Grau statt Blau, Rot und Orange",
        text: "Alle drei Diagramme nutzen dieselbe Notation: Ist anthrazit, Vorjahr grau, Plan als Linie. Das Original färbte jedes Diagramm anders (blau, rot, orange) und die Quoten nach Ampel (4,0 % grün, 5,7 % gelb, 17,6 % rot) ohne Bezug zu einem Ziel." },
      { nr: 4, ziel: "sp-qrekl", anker: "links", versatz: [40, -4], regel: "CHECK – Visuelle Integrität", titel: "Ein Maßstab für alle Quoten",
        text: "Die drei Quotenspalten teilen den Maßstab 0–0,8 %. Im Original füllten rote Balken die Zellen mit eigener Skala je Spalte (Gutschriftenquote 54,3 % neben Rücklaufquote 12 %); die Quoten passen nun zur Reklamationsquote des Start-Cockpits (0,34 %)." },
      { nr: 5, ziel: "sp-g-rueck", versatz: [0, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Prozessfolge Reklamation › Rücklauf › Gutschrift",
        text: "Die Spaltengruppen folgen dem Reklamationsprozess; je Kundengruppe stehen die sechs Kunden mit den meisten Reklamationen, die übrigen in einer Zeile." },
      { nr: 6, ziel: "sp-sr", anker: "links", versatz: [10, -4], regel: "CONDENSE – Informationsdichte", titel: "Stornos bei ihrer Ursache",
        text: "Stornierte Lieferscheine stehen beim Rücklauf, stornierte Rechnungen bei der Gutschrift; Details im Tooltip." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Filterpfeile und Gitternetz",
        text: "Filterpfeile in den Spaltenköpfen, Gitternetz, Achsen und doppelte Zahlenformate (3 % neben 0,0 %) entfallen; Auftrag, Verkäufer, Produktgruppe und Datum verschwinden aus den Filtern." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabellen Lieferungen (Kunde, Artikel, Monat, Menge, Umsatz) und Reklamationen (Fall, Kunde, Artikel, Datum, Menge, Rücknahme, Gutschrift, Storno Lieferschein, Storno Rechnung).",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Kunde[Region]; Kunde[Kundengruppe]; Kunde[Kundentyp]" },
      { id: "B", ziel: "v-rekl", versatz: [-40, 0], titel: "Quoten je Monat (drei Visuals)", visual: "Gruppiertes Säulendiagramm, Reklamationsquote mit Fehlerbalken für den Plan",
        felder: "X: Monat 2027; Y: Quote = DIVIDE(SUM(Reklamationen[Menge]); SUM(Lieferungen[Menge])), Vorjahr mit SAMEPERIODLASTYEAR; analog Rücklauf und Gutschrift (/ Umsatz)", format: "Ist #3A3F44, Vorjahr #C9C9C9, Plan #1A1A1A" },
      { id: "C", ziel: "v-tabelle", versatz: [-40, 0], titel: "Kunden", visual: "Matrix",
        felder: "Zeilen: Kundengruppe › Kunde (Top N 6 nach Fällen); Werte: Liefermenge, Umsatz, Fälle, Stück, Quote, Rücknahme, Quote, Storno LS, Gutschrift, Quote, Storno RE",
        format: "Quoten: Datenbalken #3A3F44, Minimum 0, Maximum 0,008" },
    ],
    theme: DK.thema(),
    csv: { name: "lieferqualitaet_daten.csv", text: () => {
      const z = ["Kunde;Region;Kundengruppe;Kundentyp;Monat;Liefermenge_Stueck;Umsatz_TEUR;Reklamationen_Anzahl;Reklamationsmenge_Stueck;Ruecknahme_Stueck;Gutschrift_TEUR;Storno_Lieferschein;Storno_Rechnung"];
      Z.forEach(([k, r, g, t, d]) => { for (let i = 0; i < NM; i++) { if (!d.some(x => x[i])) continue; const m = M0 + i;
        z.push([KD[k], REG[r], KG[g], TYP[t], `${RAHMEN.jahr(m)}-${String(m % 12 + 1).padStart(2, "0")}`, ...d.map(x => VB.csvZahl(x[i]))].join(";")); } });
      return z.join("\r\n"); } },
    tabellen: () => { const { zeilen, k, SP } = AKT, w = k.w;
      return [
        { titel: `Quoten je Monat 2027 (%) – ${k.label}`, kopf: ["Monat", "Reklamation", "Vorjahr", "Rücklauf", "Vorjahr", "Gutschrift", "Vorjahr"],
          zeilen: w.mon.map((x, i) => [RAHMEN.monat(M0 + H1 + i), q2(x.rekl), q2(x.vrekl), q2(x.rueck), q2(x.vrueck), q2(x.gut), q2(x.vgut)]) },
        { titel: "Lieferqualität nach Kunden Januar–Juni 2027", kopf: ["Knoten", "Liefermenge", "Umsatz", "Fälle", "Rekl. Stück", "Rekl. %", "Rücknahme", "Rücklauf %", "Storno LS", "Gutschrift", "Gutschrift %", "Storno RE"],
          zeilen: zeilen.map(z => [NBSP.repeat(2 * z.ebene) + z.label, ...SP.map(s => s.fmt(z.w[s.key]))]) },
      ]; },
  });
  zeichnen();
})();
