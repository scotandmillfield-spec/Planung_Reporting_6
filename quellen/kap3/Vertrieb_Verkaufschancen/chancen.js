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
/* Abb. 3.116 „Vertrieb: Verkaufschancen“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Verkaufschancen des Produktgeschäfts über sechs Prozessstufen (Aufnahme › Selektion › Projektierung › Angebot ›
   Verhandlung › Auftrag): weitergeführte und ausgeschiedene Chancen je Stufe mit Übergangsquote, Abweichung zum Vorjahr
   und Verweildauer (abgeschlossen Januar–Juni 2027), offene Chancen am 30.06.2027 je Stufe (Pipeline, gewichtet) und
   darunter die Produktgruppen mit Übergangsquoten, Abschlussquote, Laufzeit und Pipeline. Daten: chancen.json aus
   daten_chancen.py (Bereichsmodul Vertrieb, Teil b). Datenschnitte Kennzahl, Region, Kundengruppe; Klick auf eine
   Produktgruppe filtert die Diagramme, Klick auf eine Stufe hebt sie hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, wirkung, FARBE } = DK;
  const ST = DATA.stufen, WK = DATA.wahrscheinlichkeit, REG = DATA.regionen, KG = DATA.kundengruppen, PG = DATA.pg, Z = DATA.zeilen;
  const S = { kenn: "n", region: "alle", kg: "alle", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };

  /* ---------- Daten ---------- */
  const leer = () => ({ p: [0, 1].map(() => [6, 6, 6, 6, 5, 5].map(n => new Float64Array(n))), o: [0, 1, 2].map(() => new Float64Array(6)), ae: 0 });
  const plus = (a, b) => { a.p.forEach((per, p) => per.forEach((r, n) => r.forEach((_, s) => { r[s] += b.p[p][n][s]; })));
    a.o.forEach((r, n) => r.forEach((_, s) => { r[s] += b.o[n][s]; })); a.ae += b.ae; };
  function knotenListe() {
    const pg = PG.map((n, i) => ({ key: "pg" + i, label: n, ebene: 1, r: leer() })), ges = { key: "ges", label: "Gesamt", ebene: 0, r: leer() };
    Z.forEach(([r, kg, g, p, o, ae]) => {
      if (S.region !== "alle" && r !== +S.region) return;
      if (S.kg !== "alle" && kg !== +S.kg) return;
      plus(pg[g].r, { p, o, ae }); plus(ges.r, { p, o, ae });
    });
    return { ges, pg };
  }
  const k0 = () => (S.kenn === "n" ? 0 : 1);
  function werte(r) {
    const o = k0(), per = r.p.map(q => {
      const er = q[o], ve = q[2 + o], tg = Array.from(q[4], (x, s) => (q[5][s] ? x / q[5][s] : null));
      const quote = er.slice(0, 5).map((x, s) => (x > 0 ? er[s + 1] / x : null));
      const tage = tg.every(x => x != null) ? tg.reduce((a, b) => a + b, 0) : null;
      return { er, ve, tg, quote, ab: er[0] > 0 ? er[5] / er[0] : null, tage };
    });
    const [a, v] = per, d = (x, y) => (x != null && y != null ? (x - y) * 100 : null);
    const offen = Array.from(r.o[o]), gew = S.kenn === "n" ? offen.map((x, s) => x * (WK[s] ?? 0)) : Array.from(r.o[2]);
    const w = { a, v, chancen: a.er[0], ab: a.ab, ab0: v.ab, dab: d(a.ab, v.ab), tage: a.tage, offen, gew,
      pipe: offen.reduce((x, y) => x + y, 0), pipeG: gew.reduce((x, y) => x + y, 0), ae: r.ae };
    a.quote.forEach((q, s) => { w["q" + s] = q; w["dq" + s] = d(q, v.quote[s]); });
    return w;
  }
  const passt = VB.passt;
  const n0 = v => zahl(v, 0), n1 = v => (v == null ? "–" : zahl(v, 1)), q1 = v => (v == null ? "–" : zahl(v * 100, 1)), d1 = v => (v == null ? "–" : delta(v, 1));
  const einheit = max => (S.kenn === "n" ? { text: "Anzahl", f: n0, kurz: "" }
    : max >= 3000 ? { text: "Mio. €", f: v => zahl(v / 1000, 1), kurz: NBSP + "Mio. €" } : { text: "Tsd. €", f: n0, kurz: NBSP + "Tsd. €" });
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");
  const blassStufe = s => S.auswahl && S.auswahl.typ === "stufe" && S.auswahl.key !== s;

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "gut", "schlecht"], untertitel: "Produktgeschäft · abgeschlossene Chancen Januar–Juni 2027, offene Chancen am 30.06.2027" });
  DK.schnitt(L.filter, "Kennzahl", "knoepfe", { optionen: [["n", "Anzahl"], ["w", "Wert"]], wert: S.kenn, onChange: w => { S.kenn = w; zeichnen(); } });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150,
    onChange: w => { S.region = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])], wert: S.kg, breite: 210,
    onChange: w => { S.kg = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Übergangsquote");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "Chancen der nächsten Stufe / Chancen der Stufe");
  const bS = DK.box("v-stufen", 16, 130, 610, 208);
  const bP = DK.box("v-pipeline", 646, 130, 362, 208);
  DK.haarlinie(344);
  const bT = DK.box("v-tabelle", 16, 352, 992, 290);

  /* ---------- Stufen: weitergeführt nach oben, ausgeschieden nach unten, Zeilen Quote, ΔVJ, Ø Tage ---------- */
  function stufen(flaeche, breite, hoehe, w, e, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Verkaufschancen je Stufe" }, flaeche);
    const links = 112, oben = 15, unten = 18 + 3 * 17, PH = hoehe - oben - unten - 13, slot = (breite - links) / 6, bw = Math.min(26, slot * 0.4);
    const a = w.a, hoch = ST.map((_, s) => (s < 5 ? a.er[s + 1] : a.er[5])), tief = ST.map((_, s) => (s < 5 ? a.ve[s] : 0));
    const maxO = Math.max(1e-9, ...hoch), maxU = Math.max(1e-9, ...tief), ks = PH / (maxO + maxU), y0 = oben + maxO * ks;
    const lg = sv("g", { id: "s-legende" }, svg);
    [[FARBE.ist, "weiter", y0 - 16], ["#A9A9A9", "ausgeschieden", y0 + 6]].forEach(([f, t, y]) => {
      sv("rect", { x: 0, y, width: 10, height: 10, fill: f }, lg); sv("text", { x: 14, y: y + 10, class: "muted" }, lg, t); });
    const yA = hoehe - 3 * 17 - 3;
    [["Quote %", "s-quote"], ["ΔVJ %-Pkt.", "s-dvj"], ["Ø Tage", "s-tage"]].forEach(([t, id], j) => sv("text", { x: 0, y: yA + 17 * (j + 1), class: "muted", id }, svg, t));
    const gS = sv("g", { id: "s-saeulen" }, svg);
    ST.forEach((name, s) => {
      const cx = links + slot * s + slot / 2, g = sv("g", { class: "dk-klick" + (blassStufe(s) ? " dk-blass" : "") }, gS), letzte = s === 5;
      sv("rect", { x: cx - bw / 2, y: y0 - hoch[s] * ks, width: bw, height: hoch[s] * ks, fill: FARBE.ist }, g);
      if (tief[s]) sv("rect", { x: cx - bw / 2, y: y0, width: bw, height: tief[s] * ks, fill: "#A9A9A9" }, g);
      sv("text", { x: cx, y: y0 - hoch[s] * ks - 3, "text-anchor": "middle", style: letzte ? "font-weight:bold" : "" }, g, e.f(hoch[s]));
      if (tief[s]) sv("text", { x: cx, y: y0 + tief[s] * ks + 13, "text-anchor": "middle" }, g, e.f(tief[s]));
      sv("text", { x: cx, y: yA, "text-anchor": "middle", style: letzte ? "font-weight:bold" : "" }, g, name);
      const q = letzte ? w.ab : w["q" + s], dq = letzte ? w.dab : w["dq" + s], kl = dq == null ? "neutral" : wirkung(dq, 1, 1);
      sv("text", { x: cx, y: yA + 17, "text-anchor": "middle", style: letzte ? "font-weight:bold" : "" }, g, q1(q));
      sv("text", { x: cx, y: yA + 34, "text-anchor": "middle", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}${letzte ? ";font-weight:bold" : ""}` }, g, d1(dq));
      sv("text", { x: cx, y: yA + 51, "text-anchor": "middle", style: letzte ? "font-weight:bold" : "" }, g, n1(letzte ? w.tage : a.tg[s]));
      const hit = sv("rect", { x: links + slot * s, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("stufe", s));
      RAHMEN.tooltip(hit, () => (letzte ? [`Auftrag – ${k.label}`, `gewonnen ${e.f(a.er[5])}${e.kurz} von ${e.f(a.er[0])} aufgenommenen Chancen`,
        `Abschlussquote ${q1(w.ab)}${NBSP}% (Vorjahr ${q1(w.ab0)}${NBSP}%)`, `Ø Laufzeit Aufnahme bis Auftrag ${n1(w.tage)} Tage (Summe der Verweildauern)`,
        `Auftragswert ${zahl(w.ae / 1000, 1)}${NBSP}Mio. €`, "Klick hebt die Stufe hervor"]
        : [`${name} – ${k.label}`, `erreicht ${e.f(a.er[s])}${e.kurz} · weiter ${e.f(a.er[s + 1])} · ausgeschieden ${e.f(a.ve[s])}`,
          `Übergangsquote ${q1(w["q" + s])}${NBSP}% (Vorjahr ${q1(w.v.quote[s])}${NBSP}%, ${d1(w["dq" + s])}${NBSP}%-Pkt.)`,
          `Ø Verweildauer ${n1(a.tg[s])} Tage (Vorjahr ${n1(w.v.tg[s])})`, "Klick hebt die Stufe hervor"]));
    });
    sv("line", { x1: links + slot * 5, x2: links + slot * 5, y1: 4, y2: hoehe, stroke: "#D9D9D9", "stroke-width": 1 }, svg);
    sv("line", { x1: links, x2: breite, y1: y0 + 0.5, y2: y0 + 0.5, stroke: "#FFFFFF", "stroke-width": 2 }, svg);
  }
  /* ---------- Pipeline: offene Chancen je Stufe, Balken und gewichteter Wert ---------- */
  function pipeline(flaeche, breite, hoehe, w, e, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Offene Verkaufschancen" }, flaeche);
    const lb = 104, sp = 76, kopf = 20, n = 5, rh = (hoehe - kopf) / n, bmax = breite - lb - sp - 56, max = Math.max(1e-9, ...w.offen.slice(0, 5));
    sv("text", { x: lb + bmax + 50, y: 13, "text-anchor": "end", class: "muted" }, svg, "offen");
    sv("text", { x: breite, y: 13, "text-anchor": "end", class: "muted", id: "p-gew" }, svg, "gewichtet");
    for (let s = 0; s < n; s++) {
      const y = kopf + s * rh, yc = y + rh / 2, g = sv("g", { class: "dk-klick" + (blassStufe(s) ? " dk-blass" : "") }, svg), b = w.offen[s] / max * bmax;
      sv("text", { x: 0, y: yc, dy: "0.35em" }, g, ST[s]);
      sv("rect", { x: lb, y: yc - 7, width: Math.max(b, w.offen[s] ? 1 : 0), height: 14, fill: FARBE.ist }, g);
      sv("text", { x: lb + bmax + 50, y: yc, dy: "0.35em", "text-anchor": "end" }, g, e.f(w.offen[s]));
      sv("text", { x: breite, y: yc, dy: "0.35em", "text-anchor": "end" }, g, e.f(w.gew[s]));
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("stufe", s));
      RAHMEN.tooltip(hit, () => [`${ST[s]} – ${k.label}`, `offen am 30.06.2027: ${e.f(w.offen[s])}${e.kurz}`,
        `Wahrscheinlichkeit ${zahl(WK[s] * 100, 0)}${NBSP}% → gewichtet ${e.f(w.gew[s])}${e.kurz}`, "Klick hebt die Stufe hervor"]);
    }
    sv("line", { x1: lb, x2: lb, y1: kopf, y2: hoehe, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Tabelle ---------- */
  const SP = [
    { key: "chancen", titel: "Chancen", breite: 78, fmt: n0 },
    ...ST.slice(0, 5).map((t, s) => ({ key: "q" + s, titel: t, breite: [80, 76, 104, 70, 98][s], fmt: q1, id: s === 2 ? "sp-projekt" : undefined })),
    { key: "ab", titel: "Abschlussquote", breite: 118, typ: "balken", fmt: q1, max: 0.3, textBreite: 42, id: "sp-ab" },
    { key: "dab", titel: "ΔVJ", breite: 56, typ: "dtext", fmt: d1, richtung: 1, nk: 1 },
    { key: "tage", titel: "Ø Tage", breite: 66, fmt: n1 },
    { key: "pipe", titel: "offen", breite: 76, fmt: n0, id: "sp-offen" },
  ];

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const { ges, pg } = knotenListe();
    [ges, ...pg].forEach(x => { x.w = werte(x.r); });
    const k = (S.auswahl && S.auswahl.typ === "knoten" && pg.find(x => x.key === S.auswahl.key)) || ges, w = k.w;
    const e = einheit(Math.max(...w.a.er, ...w.offen));
    let v = DK.visual(bS, { titel: "Verkaufschancen je Prozessstufe", einheit: e.text + ", abgeschlossen Januar–Juni 2027", botschaft: "" });
    stufen(v.flaeche, v.breite, v.hoehe, w, e, k);
    const ausf = w.a.quote.map(q => (q == null ? -1 : 1 - q)), sm = ausf.indexOf(Math.max(...ausf));
    bS.querySelector(".dk-botschaft").textContent = !w.chancen ? "Keine Verkaufschancen in dieser Auswahl" :
      passt([`${wer(k)}In der Stufe ${ST[sm]} scheiden die meisten Chancen aus (${zahl(ausf[sm] * 100, 0)}${NBSP}%); ${q1(w.ab)}${NBSP}% werden Auftrag (Vorjahr ${q1(w.ab0)}${NBSP}%)`,
             `In der Stufe ${ST[sm]} scheiden ${zahl(ausf[sm] * 100, 0)}${NBSP}% aus; Abschlussquote ${q1(w.ab)}${NBSP}% (Vorjahr ${q1(w.ab0)}${NBSP}%)`,
             `Stufe ${ST[sm]}: ${zahl(ausf[sm] * 100, 0)}${NBSP}% scheiden aus; Abschlussquote ${q1(w.ab)}${NBSP}%`], 610);
    v = DK.visual(bP, { titel: "Offene Chancen am 30.06.2027", einheit: e.text, botschaft: "" });
    pipeline(v.flaeche, v.breite, v.hoehe, w, e, k);
    bP.querySelector(".dk-botschaft").textContent = !w.pipe ? "Keine offenen Chancen in dieser Auswahl" :
      passt([`${e.f(w.pipe)}${e.kurz} offen, gewichtet ${e.f(w.pipeG)}${e.kurz} (${zahl(w.pipeG / w.pipe * 100, 0)}${NBSP}%)`,
             `offen ${e.f(w.pipe)}, gewichtet ${e.f(w.pipeG)}`], 362);
    const mit = pg.filter(x => x.w.ab != null), hi = mit.length ? mit.reduce((a, b) => (a.w.ab > b.w.ab ? a : b)) : null, lo = mit.length ? mit.reduce((a, b) => (a.w.ab < b.w.ab ? a : b)) : null;
    let zeilen = [ges, ...pg.filter(x => x.w.chancen || x.w.pipe)];
    if (S.sort) zeilen = [ges, ...zeilen.slice(1).sort((a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key]; return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; })];
    AKT = { zeilen, k, w, e };
    v = DK.visual(bT, { titel: "Verkaufschancen nach Produktgruppe", einheit: `${S.kenn === "n" ? "Anzahl" : "Tsd. €"}, Übergangs- und Abschlussquote %, ΔVJ %-Pkt.`,
      botschaft: !hi ? "Keine Verkaufschancen in dieser Auswahl" :
        passt([`Abschlussquote ${q1(ges.w.ab)}${NBSP}% (${d1(ges.w.dab)}${NBSP}%-Pkt. zum Vorjahr): am höchsten ${hi.label} (${q1(hi.w.ab)}${NBSP}%), am niedrigsten ${lo.label} (${q1(lo.w.ab)}${NBSP}%)`,
               `Abschlussquote ${q1(ges.w.ab)}${NBSP}%: am höchsten ${hi.label}, am niedrigsten ${lo.label}`], 992) });
    VB.tabelle(v.flaeche, { breite: 992, kopf: "Produktgruppe", kopfId: "sp-pg", spalten: SP, zeilenhoehe: 17,
      gruppen: [{ titel: "", n: 1 }, { titel: "Übergangsquote je Stufe, abgeschlossen Januar–Juni 2027", n: 5, id: "sp-quoten" }, { titel: "", n: 3 }, { titel: "30.06.", n: 1 }],
      zeilen, auswahl: S.auswahl && S.auswahl.typ === "knoten" ? S.auswahl.key : null, onClick: key => waehlen("knoten", key),
      sort: S.sort, onSort: key => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); },
      tooltip: z => { const y = z.w; return [z.label, `aufgenommen ${e.f(y.chancen)}${e.kurz} · Auftrag ${e.f(y.a.er[5])} · Abschlussquote ${q1(y.ab)}${NBSP}% (Vorjahr ${q1(y.ab0)}${NBSP}%)`,
        "Übergangsquoten: " + ST.slice(0, 5).map((t, s) => `${t} ${q1(y["q" + s])}`).join(" · "),
        `Ø Laufzeit ${n1(y.tage)} Tage · offen 30.06.2027 ${e.f(y.pipe)}, gewichtet ${e.f(y.pipeG)}`, z.ebene === 0 ? "" : "Klick filtert die Diagramme"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-stufen", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen die Stufe mit den meisten Ausfällen, die Abschlussquote gegen das Vorjahr und das gewichtete Volumen der offenen Chancen – berechnet für Kennzahl, Region, Kundengruppe und Produktgruppe. Das Original hieß „Verkaufschancen gewonnen / verloren“." },
      { nr: 2, ziel: "s-legende", anker: "links", versatz: [100, -6], regel: "UNIFY – Semantische Notation", titel: "Grau statt Grün und Rot",
        text: "Weitergeführte Chancen anthrazit nach oben, ausgeschiedene grau nach unten. Ausscheiden ist kein Fehler, sondern der Zweck eines Trichters; Rot und Blaugrün bewerten nur die Abweichung der Quote zum Vorjahr. Das Original färbte gewonnen grün, verloren rot und die Hitrate-Zellen in Ampelfarben." },
      { nr: 3, ziel: "s-quote", anker: "links", versatz: [96, -14], regel: "CONDENSE – Informationsdichte", titel: "Drei Visuals in einem",
        text: "Übergangsquote, Abweichung zum Vorjahr und Ø Verweildauer stehen als Zeilen unter derselben Stufe. Das Original verteilte Hitrate-Tabelle, Säulendiagramm und einen gestapelten Balken der Verweildauer auf drei Visuals mit eigener Legende." },
      { nr: 4, ziel: "s-tage", anker: "links", versatz: [96, 2], regel: "CHECK – Visuelle Integrität", titel: "Quoten, die zueinander passen",
        text: "Übergangsquote = Chancen der nächsten Stufe / Chancen der Stufe; das Produkt aller Quoten ergibt die Abschlussquote (Aufträge / aufgenommene Chancen). Im Original passten 700 gewonnene Aufnahmen und 87 % Hitrate nicht zu 300 Selektionen und 100 % beim Auftrag." },
      { nr: 5, ziel: "p-gew", versatz: [-60, -4], regel: "EXPRESS – Passende Darstellung", titel: "Pipeline ergänzt",
        text: "Die offenen Chancen je Stufe zeigen mit dem nach Wahrscheinlichkeit gewichteten Volumen, was noch zu erwarten ist (Anfrage 5 % … Verhandlung 70 %). Im Original fehlte der Bestand offener Chancen." },
      { nr: 6, ziel: "sp-ab", versatz: [8, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Stufen in Prozessfolge",
        text: "Die Stufen stehen in allen Visuals in derselben Reihenfolge des Vertriebsprozesses; die Tabelle ergänzt die Produktgruppen, ein Klick auf eine Zeile filtert die Diagramme." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Achsen und Legendenblock",
        text: "Wertachse, Gitternetz und die Legenden unter den Diagrammen entfallen; die Werte stehen an den Säulen. Von acht Filterfeldern bleiben Kennzahl, Region und Kundengruppe, der Zeitraum steht im Untertitel." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Verkaufschancen (Chance, Kunde, Artikelgruppe, Wert, erreichte Stufe, Status, Abschlussdatum) und Stufentabelle (Stufe, Reihenfolge, Wahrscheinlichkeit) mit einer Zeile je erreichter Stufe und Verweildauer (Brückentabelle).",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln bzw. Dropdown)", felder: "Feldparameter Kennzahl (Anzahl | Wert); Kunde[Region]; Kunde[Kundengruppe]" },
      { id: "B", ziel: "v-stufen", versatz: [-40, 0], titel: "Chancen je Stufe", visual: "Gestapeltes Säulendiagramm; Matrix mit drei Zeilen darunter",
        felder: "X: Stufe (sortiert nach Reihenfolge); Y: Weiter, −Ausgeschieden; Matrix: Übergangsquote = DIVIDE([Erreicht nächste Stufe]; [Erreicht]), ΔVJ, Ø Verweildauer",
        format: "Weiter #3A3F44, ausgeschieden #A9A9A9; ΔVJ bedingte Schriftfarbe #00806B / #C62828" },
      { id: "C", ziel: "v-pipeline", versatz: [-40, 0], titel: "Offene Chancen", visual: "Gruppiertes Balkendiagramm; Tabelle für den gewichteten Wert",
        felder: "Y: Stufe; X: Offen = CALCULATE([Wert]; Status = \"offen\"); Gewichtet = SUMX(Chancen; [Wert] × RELATED(Stufen[Wahrscheinlichkeit]))", format: "Balken #3A3F44, Datenbeschriftung an" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Produktgruppen", visual: "Matrix",
        felder: "Zeilen: Produktgruppe; Werte: Chancen, Übergangsquote je Stufe, Abschlussquote, ΔVJ, Ø Tage, offen", format: "Abschlussquote: Datenbalken #3A3F44, Minimum 0, Maximum 0,3" },
    ],
    theme: DK.thema(),
    csv: { name: "verkaufschancen_daten.csv", text: () => {
      const z = ["Region;Kundengruppe;Produktgruppe;Zeitraum;Stufe;Erreicht_Anzahl;Erreicht_Wert_TEUR;Verloren_Anzahl;Verloren_Wert_TEUR;Verweiltage_Summe;Verweiltage_Anzahl;Offen_Anzahl;Offen_Wert_TEUR;Offen_gewichtet_TEUR"], c = VB.csvZahl;
      Z.forEach(([r, kg, g, p, o]) => [["Jan-Jun 2027", 0], ["Jan-Jun 2026", 1]].forEach(([nm, i]) => ST.forEach((t, s) => {
        z.push([REG[r], KG[kg], PG[g], nm, t, ...[0, 1, 2, 3].map(n => c(p[i][n][s])), s < 5 ? c(p[i][4][s]) : "", s < 5 ? c(p[i][5][s]) : "",
          ...(i === 0 ? [0, 1, 2].map(n => c(o[n][s])) : ["", "", ""])].join(";")); })));
      return z.join("\r\n"); } },
    tabellen: () => { const { zeilen, k, w, e } = AKT;
      return [
        { titel: `Verkaufschancen je Stufe (${e.text}) – ${k.label}`, kopf: ["Stufe", "erreicht", "weiter", "ausgeschieden", "Quote %", "ΔVJ %-Pkt.", "Ø Tage", "offen 30.06.", "gewichtet"],
          zeilen: ST.map((t, s) => s < 5 ? [t, e.f(w.a.er[s]), e.f(w.a.er[s + 1]), e.f(w.a.ve[s]), q1(w["q" + s]), d1(w["dq" + s]), n1(w.a.tg[s]), e.f(w.offen[s]), e.f(w.gew[s])]
            : [t + " (gesamt)", e.f(w.a.er[0]), e.f(w.a.er[5]), "–", q1(w.ab), d1(w.dab), n1(w.tage), "–", "–"]) },
        { titel: `Verkaufschancen nach Produktgruppe (${S.kenn === "n" ? "Anzahl" : "Tsd. €"})`, kopf: ["Produktgruppe", ...SP.map(s => s.titel)],
          zeilen: zeilen.map(z => [z.label, ...SP.map(s => s.fmt(z.w[s.key]))]) },
      ]; },
  });
  zeichnen();
})();
