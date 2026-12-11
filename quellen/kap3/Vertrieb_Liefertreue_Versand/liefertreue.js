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
/* Abb. 3.120 „Vertrieb: Liefertreue Versand“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Bullet-Charts für Liefertreue (bestätigter Termin), Wunschtermintreue, Ø Lieferzeit und Ø Verzug (Januar–Juni 2027
   gegen Ziel und Vorjahr), Liefertreue je Monat Juli 2026 bis Juni 2027 mit Ziellinie und darunter die verspäteten
   Aufträge des gewählten Monats (größter Verzug zuerst, im Juni mit den am Stichtag überfälligen offenen Aufträgen).
   Daten: liefertreue.json aus daten_liefertreue.py (Kundenaufträge des Basismodells, Produktgeschäft). Datenschnitte
   Region, Kundengruppe, Produktgruppe; Klick auf einen Monat wählt die Auftragsliste, Klick auf eine Kennzahl oder
   einen Auftrag hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, KG = DATA.kundengruppen, PG = DATA.pg, KD = DATA.kunden, ART = DATA.artikel, Z = DATA.zeilen, SP8 = DATA.spaet, M0 = DATA.m0, ST = DATA.stichtag, ZIEL = DATA.ziel;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const MONL = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const NM = 18, J0 = 6, H1 = 12, NL = 12;                       // Juli 2026 = Index 6, Januar 2027 = 12; Liste: 12 Aufträge
  const S = { region: "alle", kg: "alle", pg: "alle", monat: null, kz: null, auftrag: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.monat != null || S.kz || S.auftrag)) { S.monat = null; S.kz = null; S.auftrag = null; zeichnen(); } });
  const datum = t => { const d = new Date(2024, 0, 1 + t); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };
  const monatVon = t => { const d = new Date(2024, 0, 1 + t); return (d.getFullYear() - 2024) * 12 + d.getMonth(); };

  /* ---------- Daten ---------- */
  const passt3 = (r, kg, pg) => (S.region === "alle" || r === +S.region) && (S.kg === "alle" || kg === +S.kg) && (S.pg === "alle" || pg === +S.pg);
  function reihen() {
    const a = Array.from({ length: 6 }, () => new Float64Array(NM));
    Z.forEach(([r, kg, pg, z]) => { if (!passt3(r, kg, pg)) return; for (let n = 0; n < 6; n++) for (let i = 0; i < NM; i++) a[n][i] += z[n][i]; });
    return a;
  }
  const su = (x, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += x[i]; return s; };
  function kennz(a, i0, i1) {
    const n = su(a[0], i0, i1), sp = su(a[4], i0, i1);
    return { n, lt: n ? su(a[1], i0, i1) / n : null, wt: n ? su(a[2], i0, i1) / n : null, lz: n ? su(a[3], i0, i1) / n : null, vz: sp ? su(a[5], i0, i1) / sp : null, sp };
  }
  function liste(mm) {
    const m = M0 + mm, out = SP8.filter(x => { const k = KD[x[1]]; if (!passt3(k[1], k[2], ART[x[2]][2])) return false;
      return x[8] == null ? mm === NM - 1 : monatVon(x[8]) === m; })
      .map(x => ({ key: "a" + x[0], nr: x[0], kunde: KD[x[1]][0], art: `${ART[x[2]][0]} ${ART[x[2]][1]}`, menge: x[3], betrag: x[4], ein: x[5], wunsch: x[6], best: x[7], lief: x[8],
        lz: x[8] == null ? null : x[8] - x[5], vz: (x[8] == null ? ST : x[8]) - x[7] }));
    return out;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj", "gut", "schlecht"], untertitel: "Kundenaufträge des Produktgeschäfts · Januar–Juni 2027, Monate Juli 2026 bis Juni 2027" });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150, onChange: w => { S.region = w; S.auftrag = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])], wert: S.kg, breite: 210, onChange: w => { S.kg = w; S.auftrag = null; zeichnen(); } });
  DK.schnitt(L.filter, "Produktgruppe", "dropdown", { optionen: [["alle", "Alle"], ...PG.map((n, i) => [String(i), n])], wert: S.pg, breite: 210, onChange: w => { S.pg = w; S.auftrag = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Liefertreue");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "Lieferung bis zum bestätigten Termin");
  const bB = DK.box("v-bullet", 16, 130, 486, 176);
  const bM = DK.box("v-monat", 522, 130, 486, 176);
  DK.haarlinie(312);
  const bT = DK.box("v-tabelle", 16, 320, 992, 322);
  const passt = VB.passt;
  const p1 = v => (v == null ? "–" : zahl(v * 100, 1)), n1 = v => (v == null ? "–" : zahl(v, 1)), n0 = v => (v == null ? "–" : zahl(v, 0));

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const a = reihen(), ist = kennz(a, H1, NM), vj = kennz(a, 0, 6), mm = S.monat != null ? J0 + S.monat : NM - 1;
    let v = DK.visual(bB, { titel: "Lieferperformance Januar–Juni 2027", einheit: "%, Tage, Strich = Ziel", botschaft: "" });
    if (ist.n) {
      RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, spalten: [["Ist", 62], ["ΔZiel", 104], ["ΔVJ", 104]], labelBreite: 150,
        zeilen: [{ key: "lt", label: "Liefertreue %", ist: ist.lt, plan: ZIEL.liefertreue, vj: vj.lt, fmt: p1, prozent: true, richtung: 1, hinweis: "Ziel 95 % (Plan-Strich)" },
          { key: "wt", label: "Wunschtermin %", ist: ist.wt, plan: null, vj: vj.wt, fmt: p1, prozent: true, richtung: 1, hinweis: "Lieferung bis zum Wunschtermin des Kunden; kein Ziel" },
          { key: "lz", label: "Ø Lieferzeit, Tage", ist: ist.lz, plan: ZIEL.lieferzeit, vj: vj.lz, fmt: n1, richtung: -1, hinweis: "Eingang bis Lieferung; Ziel 15 Tage, Δ in %" },
          { key: "vz", label: "Ø Verzug, Tage", ist: ist.vz, plan: null, vj: vj.vz, fmt: n1, richtung: -1, hinweis: `verspätete Aufträge: ${n0(ist.sp)} (Vorjahr ${n0(vj.sp)}); Δ in %` }],
        auswahl: S.kz, onClick: key => { S.kz = S.kz === key ? null : key; zeichnen(); } });
      bB.querySelector(".dk-botschaft").textContent = passt([`Liefertreue ${p1(ist.lt)}${NBSP}% statt Ziel 95${NBSP}% (Vorjahr ${p1(vj.lt)}${NBSP}%); ${n0(ist.sp)} Aufträge verspätet, Ø ${n1(ist.vz)} Tage`,
        `Liefertreue ${p1(ist.lt)}${NBSP}% statt 95${NBSP}% (Vorjahr ${p1(vj.lt)}${NBSP}%)`], 486);
    } else bB.querySelector(".dk-botschaft").textContent = "Keine Lieferungen in dieser Auswahl";
    const mo = Array.from({ length: 12 }, (_, i) => kennz(a, J0 + i, J0 + i + 1));
    v = DK.visual(bM, { titel: "Liefertreue je Monat", einheit: "%, Ziel 95 %", botschaft: "" });
    VB.saeulen(v.flaeche, { breite: v.breite, hoehe: v.hoehe, n: 12, id: "m-saeulen", label: i => MON[(M0 + J0 + i) % 12], ist: mo.map(x => (x.lt == null ? null : x.lt * 100)),
      fmt: x => zahl(x, 0), fett: i => J0 + i === mm, linie: { wert: 95, id: "m-ziel" }, auswahl: S.monat, max: 100,
      onClick: i => { S.monat = S.monat === i ? null : i; S.auftrag = null; zeichnen(); },
      tooltip: i => [`${MONL[(M0 + J0 + i) % 12]} ${RAHMEN.jahr(M0 + J0 + i)}`, `Liefertreue ${p1(mo[i].lt)}${NBSP}% (Ziel 95${NBSP}%) · Wunschtermin ${p1(mo[i].wt)}${NBSP}%`,
        `${n0(mo[i].n)} Lieferungen, ${n0(mo[i].sp)} verspätet, Ø Verzug ${n1(mo[i].vz)} Tage`, "Klick zeigt die verspäteten Aufträge des Monats"] });
    const mit = mo.filter(x => x.lt != null), tief = mit.length ? mo.indexOf(mit.reduce((x, y) => (x.lt < y.lt ? x : y))) : -1;
    bM.querySelector(".dk-botschaft").textContent = tief < 0 ? "Keine Lieferungen in dieser Auswahl" :
      passt([...(mo.every(x => x.lt == null || x.lt < 0.95) ? [`Seit ${MONL[(M0 + J0) % 12]} 2026 kein Monat über dem Ziel; am schwächsten ${MONL[(M0 + J0 + tief) % 12]} mit ${p1(mo[tief].lt)}${NBSP}%`] : []),
             `Am schwächsten ${MONL[(M0 + J0 + tief) % 12]} mit ${p1(mo[tief].lt)}${NBSP}%`], 486);
    const alle = liste(mm), gesamt = alle.length, lzD = alle.filter(x => x.lz != null), offen = alle.filter(x => x.lief == null).length;
    let li = alle;
    li = li.slice().sort((x, y) => (S.sort ? ((x[S.sort.key] ?? -1e9) - (y[S.sort.key] ?? -1e9)) * (S.sort.ab ? -1 : 1) : y.vz - x.vz)).slice(0, NL);
    const mN = `${MONL[(M0 + mm) % 12]} ${RAHMEN.jahr(M0 + mm)}`, top = li[0];
    const SP = [
      { key: "kunde", titel: "Kunde", breite: 92, typ: "text" }, { key: "art", titel: "Artikel", breite: 214, typ: "text" },
      { key: "einT", titel: "Eingang", breite: 92, typ: "text" }, { key: "wunschT", titel: "Wunschtermin", breite: 104, typ: "text" },
      { key: "bestT", titel: "bestätigt", breite: 92, typ: "text", id: "sp-best" }, { key: "liefT", titel: "Lieferung", breite: 92, typ: "text" },
      { key: "lz", titel: "Lieferzeit", breite: 106, typ: "balken", fmt: n0, max: 60, textBreite: 34, id: "sp-lz" },
      { key: "vz", titel: "Verzug, Tage", breite: 104, typ: "balken", fmt: n0, max: 40, textBreite: 34, farbe: FARBE.schlecht, id: "sp-vz" },
    ];
    const zeilen = [{ key: "ges", label: `Ø ${n0(gesamt)} Aufträge`, ebene: 0, w: { lz: lzD.length ? lzD.reduce((s, x) => s + x.lz, 0) / lzD.length : null, vz: gesamt ? alle.reduce((s, x) => s + x.vz, 0) / gesamt : null } },
      ...li.map(x => ({ key: x.key, label: `Auftrag ${x.nr}`, ebene: 1, x, w: { ...x, einT: datum(x.ein), wunschT: datum(x.wunsch), bestT: datum(x.best), liefT: x.lief == null ? "offen" : datum(x.lief) } }))];
    AKT = { zeilen, mo, ist, vj, mN, SP };
    v = DK.visual(bT, { titel: `Verspätete Aufträge ${mN}`, einheit: `größter Verzug zuerst, ${NL} von ${n0(gesamt)}`,
      botschaft: !top ? "Keine verspäteten Aufträge in dieser Auswahl" :
        passt([`${n0(gesamt - offen)} von ${n0(mo[mm - J0].n)} Lieferungen verspätet${offen ? `, dazu ${offen} offene Aufträge überfällig` : ""}; größter Verzug ${top.vz} Tage (${top.kunde}, ${top.art})`,
               `${n0(gesamt)} Aufträge verspätet; größter Verzug ${top.vz} Tage (${top.kunde})`], 992) });
    VB.tabelle(v.flaeche, { breite: 992, kopf: "Auftrag", kopfId: "sp-auftrag", spalten: SP, zeilenhoehe: 19, zeilen, auswahl: S.auftrag,
      onClick: key => { S.auftrag = S.auftrag === key ? null : key; zeichnen(); },
      sort: S.sort, onSort: key => { S.sort = key && (key === "lz" || key === "vz") ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); },
      tooltip: z => (z.ebene === 0 ? [`${mN}: ${n0(gesamt)} verspätete Aufträge`, `Ø Lieferzeit ${n1(z.w.lz)} Tage · Ø Verzug ${n1(z.w.vz)} Tage`, offen ? `${offen} am 30.06.2027 noch offen (Verzug bis Stichtag)` : ""]
        : [`Auftrag ${z.x.nr} – ${z.x.kunde}`, `${z.x.art}, ${n0(z.x.menge)} Stück, ${zahl(z.x.betrag, 1)}${NBSP}Tsd. €`,
          `Eingang ${datum(z.x.ein)} · Wunsch ${datum(z.x.wunsch)} · bestätigt ${datum(z.x.best)}`,
          z.x.lief == null ? `offen, ${z.x.vz} Tage über dem bestätigten Termin (Stichtag)` : `geliefert ${datum(z.x.lief)}: Lieferzeit ${z.x.lz} Tage, Verzug ${z.x.vz} Tage`, "Klick hebt den Auftrag hervor"]) });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-monat", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen die Liefertreue gegen Ziel und Vorjahr, den schwächsten Monat und den größten Verzug des gewählten Monats – berechnet für Region, Kundengruppe und Produktgruppe. Das Original setzte nur „Ø Liefertreue 44,4 %“ in Rot über das Diagramm." },
      { nr: 2, ziel: "bu-lt", anker: "links", versatz: [150, -4], regel: "UNIFY – Semantische Notation", titel: "Bullet-Charts im Buchstil",
        text: "Ist anthrazit, Vorjahr grau, Ziel als Strich, Abweichungen nach Wirkung (kürzere Lieferzeit günstig). Das Original zeigte schwarze Balken mit roter Linie, blauen und grauen Marken ohne Erklärung; die Lieferzeit stand grün, obwohl sie über dem Ziel lag." },
      { nr: 3, ziel: "bu-wt", anker: "links", versatz: [150, -4], regel: "CHECK – Visuelle Integrität", titel: "Eine Definition der Liefertreue",
        text: "Liefertreue = Lieferung bis zum bestätigten Termin (wie im Start-Cockpit, 85,1 %); die Wunschtermintreue steht als eigene Zeile daneben. Das Original nannte 44,4 % ohne Definition, die Tabelle maß den Verzug gegen den bestätigten Termin." },
      { nr: 4, ziel: "m-ziel", anker: "links", versatz: [60, -14], regel: "EXPRESS – Passende Darstellung", titel: "Monatsverlauf ergänzt",
        text: "Die Säulen zeigen die Liefertreue je Monat mit der Ziellinie 95 %; ein Klick wählt den Monat der Auftragsliste. Das Original hatte keinen Zeitverlauf." },
      { nr: 5, ziel: "sp-vz", anker: "links", versatz: [40, -4], regel: "CONDENSE – Informationsdichte", titel: "Nur verspätete Aufträge",
        text: "Die Liste zeigt die zwölf größten Verspätungen des Monats, im Juni mit den am Stichtag überfälligen offenen Aufträgen; die Durchschnittszeile gilt für alle verspäteten. Das Original listete alle Aufträge einschließlich pünktlicher und vermischte Verzug und Verfrühung mit Vorzeichen." },
      { nr: 6, ziel: "sp-lz", anker: "links", versatz: [40, -4], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Balken mit einem Maßstab",
        text: "Lieferzeit (0–60 Tage) und Verzug (0–40 Tage) als schmale Balken mit fester Skala; Filterpfeile, Rahmen und die Achsen der Bullet-Charts entfallen." },
      { nr: 7, ziel: "sp-best", anker: "links", versatz: [50, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Termine in Prozessfolge",
        text: "Eingang, Wunschtermin, bestätigter Termin und Lieferung stehen in zeitlicher Reihenfolge; die Spalten Lieferzeit und Verzug sind per Klick sortierbar." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Aufträge (Auftrag, Kunde, Artikel, Eingang, Wunschtermin, bestätigter Termin, Lieferdatum) mit Beziehung Lieferdatum – Kalender.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Kunde[Region]; Kunde[Kundengruppe]; Artikel[Produktgruppe]" },
      { id: "B", ziel: "v-bullet", versatz: [-40, 0], titel: "Lieferperformance", visual: "Gruppiertes Balkendiagramm je Kennzahl (Ist schmal vor Vorjahr breit), Fehlerbalken für das Ziel; Tabelle für die Abweichungen",
        felder: "Liefertreue = DIVIDE(CALCULATE(COUNTROWS(Aufträge); Aufträge[Lieferdatum] <= Aufträge[bestätigter Termin]); COUNTROWS(Aufträge)); Ø Lieferzeit = AVERAGEX(Aufträge; [Lieferdatum] − [Eingang])",
        format: "Ist #3A3F44, Vorjahr #C9C9C9, Ziel #1A1A1A" },
      { id: "C", ziel: "v-monat", versatz: [-40, 0], titel: "Liefertreue je Monat", visual: "Säulendiagramm mit konstanter Linie 95 %", felder: "X: Liefermonat; Y: Liefertreue", format: "Säulen #3A3F44, Linie #1A1A1A" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Verspätete Aufträge", visual: "Tabelle mit Filter Verzug > 0 und Top N 12 nach Verzug",
        felder: "Auftrag, Kunde, Artikel, Eingang, Wunschtermin, bestätigter Termin, Lieferdatum, Lieferzeit, Verzug = [Lieferdatum] − [bestätigter Termin]", format: "Lieferzeit: Datenbalken #3A3F44 (0–60); Verzug: Datenbalken #C62828 (0–40)" },
    ],
    theme: DK.thema(),
    csv: { name: "liefertreue_versand_daten.csv", text: () => {
      const z = ["Auftrag;Kunde;Region;Kundengruppe;Produktgruppe;Artikel;Menge;Betrag_TEUR;Auftragseingang;Wunschtermin;Bestaetigter_Termin;Lieferdatum;Lieferzeit_Tage;Verzug_Tage"];
      SP8.forEach(([nr, k, ar, me, b, e, w, bs, l]) => z.push([nr, KD[k][0], REG[KD[k][1]], KG[KD[k][2]], PG[ART[ar][2]], ART[ar][0] + " " + ART[ar][1], me, VB.csvZahl(b), datum(e), datum(w), datum(bs), l == null ? "offen" : datum(l), l == null ? "" : l - e, (l == null ? ST : l) - bs].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => { const { zeilen, mo, ist, vj, mN, SP } = AKT;
      return [
        { titel: "Lieferperformance Januar–Juni 2027", kopf: ["Kennzahl", "Ist", "Ziel", "Vorjahr"],
          zeilen: [["Liefertreue %", p1(ist.lt), "95,0", p1(vj.lt)], ["Wunschtermintreue %", p1(ist.wt), "–", p1(vj.wt)], ["Ø Lieferzeit Tage", n1(ist.lz), "15,0", n1(vj.lz)], ["Ø Verzug Tage", n1(ist.vz), "–", n1(vj.vz)]] },
        { titel: "Liefertreue je Monat (%)", kopf: ["Monat", "Lieferungen", "verspätet", "Liefertreue"], zeilen: mo.map((x, i) => [`${MONL[(M0 + J0 + i) % 12]} ${RAHMEN.jahr(M0 + J0 + i)}`, n0(x.n), n0(x.sp), p1(x.lt)]) },
        { titel: `Verspätete Aufträge ${mN}`, kopf: ["Auftrag", ...SP.map(s => s.titel)], zeilen: zeilen.map(z => [z.label, ...SP.map(s => (s.typ === "text" ? z.w[s.key] ?? "" : s.fmt(z.w[s.key])))]) },
      ]; },
  });
  zeichnen();
})();
