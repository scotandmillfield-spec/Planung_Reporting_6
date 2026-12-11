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
/* Abb. 3.117 „Vertrieb: Verkaufspreisanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Preisindex des eigenen VK-Netto, des Listenpreises und der Marktpreise (Ø VK-Netto 2026 = 100, feste Mengen 2026),
   Veränderung von VK-Netto und Zinkpreis zum Vorjahresmonat und darunter die Preis-Mengen-Zerlegung der
   Umsatzveränderung Januar–Juni 2027 zum Vorjahr nach Produktgruppe › Artikelgruppe. Daten: preise.json aus
   daten_preise.py (Produktgeschäft). Datenschnitte Region und Kundentyp; Klick auf eine Zeile filtert die Diagramme,
   das Dreieck klappt eine Produktgruppe auf, Klick auf einen Monat hebt ihn hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, TYP = DATA.typen, PG = DATA.pg, AG = DATA.ag, ART = DATA.artikel, LP = DATA.listenpreis, MP = DATA.markt, ZN = DATA.zink, Z = DATA.zeilen, M0 = DATA.m0;
  const NM = 18, NA = ART.length;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { region: "alle", typ: "alle", auswahl: null, offen: "pg5", sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };

  /* ---------- Daten: Menge und Umsatz je Artikel und Monat in der Filterung ---------- */
  function artikelReihen() {
    const q = Array.from({ length: NA }, () => new Float64Array(NM)), u = Array.from({ length: NA }, () => new Float64Array(NM));
    Z.forEach(([r, t, a, mq, mu]) => {
      if (S.region !== "alle" && r !== +S.region) return;
      if (S.typ !== "alle" && t !== +S.typ) return;
      for (let i = 0; i < NM; i++) { q[a][i] += mq[i]; u[a][i] += mu[i] * 1000; }       // u in €
    });
    return { q, u };
  }
  const su = (a, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]; return s; };
  /* Kennzahlen eines Knotens (Liste von Artikeln) */
  function werte(arts, R) {
    let u0 = 0, u1 = 0, pe = 0, me = 0, mk1 = 0, q1p0 = 0;
    const idx = { vk: new Float64Array(NM), lp: new Float64Array(NM), mp: new Float64Array(NM), d: new Float64Array(NM), dVor: new Float64Array(NM) };
    let basis = 0;
    arts.forEach(a => {
      const q = R.q[a], u = R.u[a], q26 = su(q, 0, 12), u26 = su(u, 0, 12), p26 = q26 ? u26 / q26 : null;
      const qa0 = su(q, 0, 6), qa1 = su(q, 12, 18), ua0 = su(u, 0, 6), ua1 = su(u, 12, 18);
      u0 += ua0; u1 += ua1;
      if (qa0 && qa1) { const p0 = ua0 / qa0, p1 = ua1 / qa1; pe += (p1 - p0) * qa1; me += (qa1 - qa0) * p0; q1p0 += qa1 * p0; }
      else if (qa1) me += ua1; else me -= ua0;
      if (qa1) mk1 += qa1 * su(MP[a], 12, 18) / 6;
      if (!p26) return;
      basis += q26 * p26;
      for (let i = 0; i < NM; i++) {
        const p = q[i] ? u[i] / q[i] : p26;
        idx.vk[i] += q26 * p; idx.lp[i] += q26 * LP[a][i < 12 ? 0 : 1]; idx.mp[i] += q26 * MP[a][i];
        if (i >= 12 && q[i] && q[i - 12]) { idx.d[i] += q[i] * (u[i] / q[i]); idx.dVor[i] += q[i] * (u[i - 12] / q[i - 12]); }
      }
    });
    const lp26 = arts.reduce((s, a) => { const q26 = su(R.q[a], 0, 12); return s + (q26 && su(R.u[a], 0, 12) ? q26 * LP[a][0] : 0); }, 0);
    const reihe = k => Array.from(idx[k], x => (basis ? x / basis * 100 : null));
    return { u0, u1, du: u0 ? (u1 / u0 - 1) * 100 : null, pe, me, dp: q1p0 ? pe / q1p0 * 100 : null,
      dm: u0 && q1p0 ? (q1p0 / u0 - 1) * 100 : null, markt: mk1 ? (u1 / mk1 - 1) * 100 : null,
      vk: reihe("vk"), mp: reihe("mp"), lp: Array.from(idx.lp, x => (lp26 ? x / lp26 * 100 : null)),
      dvk: Array.from(idx.d, (x, i) => (i >= 12 && idx.dVor[i] ? (x / idx.dVor[i] - 1) * 100 : null)) };
  }
  function baum(R) {
    const ag = AG.map(([n, p], i) => ({ key: "ag" + i, label: n, ebene: 2, arts: [], kinder: [], pg: p }));
    ART.forEach((x, a) => ag[x[2]].arts.push(a));
    const pg = PG.map((n, i) => ({ key: "pg" + i, label: n, ebene: 1, arts: [], kinder: [] }));
    ag.forEach(x => { pg[x.pg].kinder.push(x); pg[x.pg].arts.push(...x.arts); });
    const ges = { key: "ges", label: "Gesamt", ebene: 0, arts: ART.map((_, a) => a), kinder: pg };
    const setzen = k => { k.w = werte(k.arts, R); k.kinder.forEach(setzen); };
    setzen(ges);
    return ges;
  }
  const finde = (k, key) => (k.key === key ? k : k.kinder.map(x => finde(x, key)).find(Boolean));
  function sichtbar(ges) {
    const out = [];
    const lauf = k => { if (k.ebene > 0 && !k.w.u0 && !k.w.u1) return; out.push(k);
      if (k.ebene === 0 || S.offen === k.key) { let ks = k.kinder;
        if (S.sort) ks = ks.slice().sort((a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key]; return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; });
        ks.forEach(lauf); } };
    lauf(ges);
    return out;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "gut", "schlecht"], untertitel: "Produktgeschäft · Preise Januar 2026 bis Juni 2027, Zerlegung Januar–Juni 2027 zum Vorjahr" });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150,
    onChange: w => { S.region = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kundentyp", "dropdown", { optionen: [["alle", "Alle"], ...TYP.map((n, i) => [String(i), n])], wert: S.typ, breite: 150,
    onChange: w => { S.typ = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Preisindex");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "Mengen 2026 zu Preisen des Monats / Umsatz 2026 (Ø VK-Netto 2026 = 100)");
  const bI = DK.box("v-index", 16, 130, 610, 180);
  const bZ = DK.box("v-zink", 646, 130, 362, 180);
  DK.haarlinie(316);
  const bT = DK.box("v-tabelle", 16, 324, 992, 318);
  const passt = VB.passt;
  const n0 = v => zahl(v, 0), n1 = v => (v == null ? "–" : zahl(v, 1)), d1 = v => (v == null ? "–" : delta(v, 1));
  const tsd = v => zahl(v / 1000, 0), dT = v => (v == null ? "–" : delta(v / 1000, 0));
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");
  const mLab = i => MON[(M0 + i) % 12];
  const mName = i => `${RAHMEN.monat(M0 + i)} ${RAHMEN.jahr(M0 + i)}`;
  const blassMonat = i => S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;

  /* ---------- Liniendiagramm Preisindex ---------- */
  function indexChart(flaeche, breite, hoehe, w, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Preisindex" }, flaeche);
    const links = 4, rechts = 128, oben = 10, unten = 36, PW = breite - links - rechts, PH = hoehe - oben - unten, slot = PW / NM;
    const reihen = [{ key: "mp", text: "Markt", farbe: "#8F8F8F", breite: 2 }, { key: "lp", text: "Listenpreis", farbe: "#3A3F44", breite: 1.5, strich: "5 4" },
      { key: "vk", text: "VK-Netto", farbe: "#3A3F44", breite: 3 }];
    const alle = reihen.flatMap(r => w[r.key].filter(v => v != null));
    if (!alle.length) return;
    let lo = Math.min(100, ...alle), hi = Math.max(100, ...alle); const pad = Math.max(1, (hi - lo) * 0.12); lo -= pad; hi += pad;
    const y = v => oben + (hi - v) / (hi - lo) * PH, x = i => links + slot * i + slot / 2;
    sv("line", { x1: links, x2: links + PW, y1: y(100), y2: y(100), stroke: "#BDBDBD", "stroke-width": 1, "stroke-dasharray": "2 3" }, svg);
    const ends = [];
    reihen.forEach(r => {
      const pts = w[r.key].map((v, i) => (v == null ? null : `${x(i)},${y(v)}`)).filter(Boolean).join(" ");
      sv("polyline", { points: pts, fill: "none", stroke: r.farbe, "stroke-width": r.breite, "stroke-dasharray": r.strich || "none", "stroke-linejoin": "round" }, svg);
      ends.push({ r, v: w[r.key][NM - 1], y: y(w[r.key][NM - 1]) });
    });
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    const lg = sv("g", { id: "i-legende" }, svg);
    ends.forEach(e => sv("text", { x: links + PW + 6, y: e.y, dy: "0.35em", style: e.r.key === "vk" ? "font-weight:bold" : "" }, lg, `${e.r.text} ${n1(e.v)}`));
    const gS = sv("g", { id: "i-punkte" }, svg), sel = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : null;
    for (let i = 0; i < NM; i++) {
      const g = sv("g", { class: "dk-klick" + (blassMonat(i) ? " dk-blass" : "") }, gS), v = w.vk[i];
      if (v != null) sv("circle", { cx: x(i), cy: y(v), r: i === sel ? 5 : 3, fill: "#3A3F44" }, g);
      if (i === sel && v != null) sv("text", { x: x(i), y: y(Math.max(v, w.mp[i] ?? v, w.lp[i] ?? v)) - 8, "text-anchor": "middle", style: "font-weight:bold" }, g, n1(v));
      sv("text", { x: x(i), y: hoehe - 20, "text-anchor": "middle", style: i === NM - 1 ? "font-weight:bold" : "" }, g, mLab(i).slice(0, 1));
      const hit = sv("rect", { x: x(i) - slot / 2, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${mName(i)} – ${k.label}`, `VK-Netto ${n1(w.vk[i])} · Listenpreis ${n1(w.lp[i])} · Markt ${n1(w.mp[i])}`,
        "Index: Ø VK-Netto 2026 = 100, Mengen 2026", "Klick hebt den Monat hervor"]);
    }
    sv("text", { x: x(0) - slot / 2, y: hoehe - 2 }, svg, "2026");
    sv("text", { x: x(12) - slot / 2, y: hoehe - 2 }, svg, "2027");
    sv("line", { x1: x(12) - slot / 2, x2: x(12) - slot / 2, y1: oben, y2: hoehe, stroke: "#D9D9D9", "stroke-width": 1 }, svg);
  }
  /* ---------- Veränderung zum Vorjahresmonat: VK-Netto und Zinkpreis ---------- */
  function zinkChart(flaeche, breite, hoehe, w, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Veränderung zum Vorjahresmonat" }, flaeche);
    const links = 0, oben = 16, unten = 20, slot = (breite - links) / 6, bw = Math.min(20, slot * 0.3);
    const vk = w.dvk.slice(12), zn = ZN.slice(12).map((z, i) => (z / ZN[i] - 1) * 100);
    const lo = Math.min(0, ...vk.filter(v => v != null)), hi = Math.max(1e-9, ...zn, ...vk.filter(v => v != null));
    const PH = hoehe - oben - unten - (lo < 0 ? 14 : 0), ks = PH / (hi - lo), y0 = oben + hi * ks;
    const gS = sv("g", { id: "z-saeulen" }, svg);
    for (let i = 0; i < 6; i++) {
      const cx = links + slot * i + slot / 2, g = sv("g", { class: "dk-klick" + (blassMonat(12 + i) ? " dk-blass" : "") }, gS);
      const v = vk[i] ?? 0;
      sv("rect", { x: cx - bw - 1, y: v >= 0 ? y0 - v * ks : y0, width: bw, height: Math.max(0.5, Math.abs(v) * ks), fill: FARBE.ist }, g);
      sv("rect", { x: cx + 1, y: y0 - zn[i] * ks, width: bw, height: zn[i] * ks, fill: "#A9A9A9" }, g);
      sv("text", { x: cx - bw / 2 - 1, y: v >= 0 ? y0 - v * ks - 4 : y0 - v * ks + 14, "text-anchor": "middle" }, g, n1(vk[i]));
      sv("text", { x: cx + bw / 2 + 1, y: y0 - zn[i] * ks - 4, "text-anchor": "middle" }, g, zahl(zn[i], 0));
      sv("text", { x: cx, y: hoehe - 2, "text-anchor": "middle", style: i === 5 ? "font-weight:bold" : "" }, g, mLab(12 + i));
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", 12 + i));
      RAHMEN.tooltip(hit, () => [`${mName(12 + i)} zum Vorjahresmonat – ${k.label}`, `VK-Netto ${d1(vk[i])}${NBSP}% (Mengen des Monats, Preise Vorjahresmonat)`,
        `Zinkpreis Börse ${d1(zn[i])}${NBSP}% (${n0(ZN[12 + i])} €/t nach ${n0(ZN[i])} €/t)`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: links, x2: breite, y1: y0 + 0.5, y2: y0 + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    const lg = sv("g", { id: "z-legende" }, svg);
    [[FARBE.ist, "VK-Netto", 0], ["#A9A9A9", "Zinkpreis Börse", 92]].forEach(([f, t, dx]) => {
      sv("rect", { x: dx, y: 0, width: 10, height: 10, fill: f }, lg); sv("text", { x: dx + 14, y: 10, class: "muted" }, lg, t); });
    return { vk, zn };
  }

  /* ---------- Tabelle ---------- */
  const SP = [
    { key: "u0", titel: "Umsatz VJ", breite: 92, fmt: tsd }, { key: "u1", titel: "Umsatz Ist", breite: 92, fmt: tsd, fett: true },
    { key: "du", titel: "ΔVJ %", breite: 70, typ: "dtext", fmt: d1, richtung: 1, nk: 1 },
    { key: "pe", titel: "Preiseffekt", breite: 156, typ: "delta", fmt: dT, richtung: 1, nk: 0, textBreite: 58, id: "sp-preis" },
    { key: "me", titel: "Mengeneffekt", breite: 156, typ: "delta", fmt: dT, richtung: 1, nk: 0, textBreite: 58, id: "sp-menge" },
    { key: "dp", titel: "Preis %", breite: 76, typ: "dtext", fmt: d1, richtung: 1, nk: 1 },
    { key: "dm", titel: "Menge %", breite: 80, typ: "dtext", fmt: d1, richtung: 1, nk: 1 },
    { key: "markt", titel: "zum Markt %", breite: 100, fmt: d1, id: "sp-markt" },
  ];

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const R = artikelReihen(), ges = baum(R), zeilen = sichtbar(ges);
    const k = (S.auswahl && S.auswahl.typ === "knoten" && finde(ges, S.auswahl.key)) || ges, w = k.w;
    const mm = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : NM - 1;
    let v = DK.visual(bI, { titel: "Preisindex", einheit: "Ø VK-Netto 2026 = 100", botschaft: "" });
    indexChart(v.flaeche, v.breite, v.hoehe, w, k);
    const abst = w.vk[mm] != null && w.mp[mm] != null ? (w.vk[mm] / w.mp[mm] - 1) * 100 : null;
    bI.querySelector(".dk-botschaft").textContent = w.vk[mm] == null ? "Keine Umsätze in dieser Auswahl" :
      passt([`${wer(k)}${RAHMEN.monat(M0 + mm)} ${RAHMEN.jahr(M0 + mm)} VK-Netto ${n1(w.vk[mm])}, Markt ${n1(w.mp[mm])}: eigener Preis ${d1(abst)}${NBSP}% zum Markt`,
             `${mLab(mm)} ${RAHMEN.jahr(M0 + mm)}: VK-Netto ${n1(w.vk[mm])}, Markt ${n1(w.mp[mm])} (${d1(abst)}${NBSP}%)`], 610);
    v = DK.visual(bZ, { titel: "Veränderung zum Vorjahresmonat", einheit: "%", botschaft: "" });
    const zc = zinkChart(v.flaeche, v.breite, v.hoehe, w, k), j = Math.max(0, mm - 12);
    bZ.querySelector(".dk-botschaft").textContent = zc.vk[j] == null ? "Keine Umsätze in dieser Auswahl" :
      passt([`${mLab(12 + j)}: Zink ${d1(zc.zn[j])}${NBSP}%, VK-Netto nur ${d1(zc.vk[j])}${NBSP}%`, `Zink ${d1(zc.zn[j])}${NBSP}%, VK-Netto ${d1(zc.vk[j])}${NBSP}%`], 362);
    const pg = ges.kinder.filter(x => x.w.u1 && x.w.dp != null), lo = pg.length ? pg.reduce((a, b) => (a.w.dp < b.w.dp ? a : b)) : null;
    AKT = { zeilen, k, w, zc };
    const mx = Math.max(1, ...zeilen.filter(z => z.ebene > 0).flatMap(z => [Math.abs(z.w.pe), Math.abs(z.w.me)]));
    SP[3].max = mx; SP[4].max = mx;                         // ein Maßstab für Preis- und Mengeneffekt, ohne Gesamtzeile
    v = DK.visual(bT, { titel: "Preis-Mengen-Zerlegung Januar–Juni 2027", einheit: "Tsd. €, Veränderung zum Vorjahr in %, eigener Preis zum Marktpreis in %",
      botschaft: !lo ? "Keine Umsätze in dieser Auswahl" :
        passt([`Umsatz ${dT(ges.w.u1 - ges.w.u0)}${NBSP}Tsd. € zum Vorjahr: Preise ${dT(ges.w.pe)}, Mengen ${dT(ges.w.me)}; geringste Preiserhöhung ${lo.label} (${d1(lo.w.dp)}${NBSP}%)`,
               `Umsatz ${dT(ges.w.u1 - ges.w.u0)}${NBSP}Tsd. €: Preise ${dT(ges.w.pe)}, Mengen ${dT(ges.w.me)}`], 992) });
    VB.tabelle(v.flaeche, { breite: 992, kopf: "Produkthierarchie", kopfId: "sp-hier", spalten: SP, zeilenhoehe: 18,
      zeilen: zeilen.map(z => ({ ...z, auf: z.ebene === 1 ? S.offen === z.key : undefined, eltern: z.ebene === 1 })),
      auswahl: S.auswahl && S.auswahl.typ === "knoten" ? S.auswahl.key : null, onClick: key => waehlen("knoten", key),
      onAuf: key => { S.offen = S.offen === key ? null : key; zeichnen(); },
      sort: S.sort, onSort: key => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); },
      tooltip: z => { const y = z.w; return [z.label, `Umsatz Januar–Juni ${tsd(y.u1)}${NBSP}Tsd. € (Vorjahr ${tsd(y.u0)}, ${d1(y.du)}${NBSP}%)`,
        `Preiseffekt ${dT(y.pe)} = Δ Preis × Menge 2027 · Mengeneffekt ${dT(y.me)} = Δ Menge × Preis 2026`,
        `Preise ${d1(y.dp)}${NBSP}% · Mengen ${d1(y.dm)}${NBSP}% · eigener Preis ${d1(y.markt)}${NBSP}% zum Markt`, z.ebene === 0 ? "" : "Klick filtert die Diagramme" + (z.ebene === 1 ? ", Dreieck klappt auf" : "")]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-zink", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen den eigenen Preis zum Markt, den Abstand der Preiserhöhung zum Zinkpreis und die Zerlegung der Umsatzveränderung in Preis- und Mengeneffekt – berechnet für Region, Kundentyp und Auswahl. Das Original hieß nur „Preisentwicklung“." },
      { nr: 2, ziel: "i-legende", anker: "links", versatz: [6, -10], regel: "CHECK – Visuelle Integrität", titel: "Index statt Durchschnittspreis",
        text: "Ein Durchschnittspreis über 60 Artikel von 1,90 € bis 380 € hängt vom Mix ab. Der Index bewertet die Mengen 2026 mit den Preisen des Monats (Ø VK-Netto 2026 = 100); Listen- und Marktpreis stehen auf derselben Basis. Das Original zeigte „VK Brutto 12,7 €“ für das Gesamtsortiment." },
      { nr: 3, ziel: "z-legende", anker: "links", versatz: [6, 2], regel: "EXPRESS – Passende Darstellung", titel: "Eine Achse statt zwei",
        text: "VK-Netto und Zinkpreis stehen als Veränderung zum Vorjahresmonat nebeneinander auf einer Prozentachse. Das Original mischte Δ % VK-Netto, Δ % Zink und den Zinkpreis in €/t mit zwei Achsen und Monatsachse bis Dezember ohne Werte." },
      { nr: 4, ziel: "sp-preis", versatz: [0, -4], regel: "CONDENSE – Informationsdichte", titel: "Preis- und Mengeneffekt in Tsd. €",
        text: "Je Knoten eine Zeile: Umsatz, Veränderung und ihre Zerlegung (Preiseffekt + Mengeneffekt = Δ Umsatz), beide Effekte mit einem Maßstab (die Gesamtzeile ist gekappt). Das Original führte je Artikel drei Zeilen (Ø Netto, Menge, Volumen) und bezeichnete den Verkaufsumsatz als „EK-Volumen“." },
      { nr: 5, ziel: "sp-menge", versatz: [0, -4], regel: "UNIFY – Semantische Notation", titel: "Abweichungen nach Wirkung",
        text: "Steigende Preise und Mengen sind für den Vertrieb günstig (Blaugrün), sinkende ungünstig (Rot) – einheitlich in allen Spalten. Das Original färbte Preise rot und orange, Mengen magenta und Volumen hellblau." },
      { nr: 6, ziel: "sp-markt", versatz: [-10, -26], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Leermonate und Gitternetz",
        text: "Die Diagramme enden im Juni 2027 statt Juli bis Dezember leer zu zeigen; Gitternetz, Achsen und Legendenblöcke entfallen. Firma und Organisation verschwinden aus den Filtern." },
      { nr: 7, ziel: "z-pg5", anker: "links", versatz: [240, -2], regel: "STRUCTURE – Inhalte ordnen", titel: "Hierarchie aufklappbar",
        text: "Produktgruppe und Artikelgruppe klappen per Dreieck auf; ein Klick auf eine Zeile zeigt die Preisindizes dieses Knotens. Artikelpreise in €/Stück stehen in der CSV." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Absatz (Kunde, Artikel, Monat, Menge, Umsatz), Artikel mit Listenpreis je Jahr, Marktpreise je Artikel und Monat, Zinkpreis je Monat.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Kunde[Region]; Kunde[Kundentyp]" },
      { id: "B", ziel: "v-index", versatz: [-40, 0], titel: "Preisindex", visual: "Liniendiagramm",
        felder: "X: Monat; Y: Index VK-Netto = DIVIDE(SUMX(Artikel; [Menge 2026] × [Preis des Monats]); [Umsatz 2026]) × 100, ebenso Listenpreis und Markt",
        format: "VK-Netto #3A3F44 3 px mit Markierung, Listenpreis #3A3F44 gestrichelt, Markt #8F8F8F; Datenbeschriftung nur letzter Wert; Konstante Linie 100" },
      { id: "C", ziel: "v-zink", versatz: [-40, 0], titel: "Veränderung zum Vorjahresmonat", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat 2027; Y: Δ VK-Netto % = DIVIDE(SUMX(Artikel; [Menge] × [Preis]); SUMX(Artikel; [Menge] × [Preis VJ])) − 1; Δ Zink %", format: "VK-Netto #3A3F44, Zink #A9A9A9" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Preis-Mengen-Zerlegung", visual: "Matrix",
        felder: "Zeilen: Produktgruppe › Artikelgruppe; Werte: Umsatz VJ, Umsatz, ΔVJ %, Preiseffekt = SUMX(Artikel; ([Preis] − [Preis VJ]) × [Menge]), Mengeneffekt = SUMX(Artikel; ([Menge] − [Menge VJ]) × [Preis VJ]), Preis %, Menge %, zum Markt %",
        format: "Preis- und Mengeneffekt: Datenbalken negativ #C62828, positiv #00806B, Achse in der Mitte" },
    ],
    theme: DK.thema(),
    csv: { name: "verkaufspreisanalyse_daten.csv", text: () => {
      const z = ["Region;Kundentyp;Produktgruppe;Artikelgruppe;Artikel;Monat;Menge_Stueck;Umsatz_VK_Netto_TEUR;Listenpreis_EUR;Marktpreis_EUR;Zinkpreis_EUR_t"], c = VB.csvZahl;
      Z.forEach(([r, t, a, q, u]) => { const ar = ART[a]; for (let i = 0; i < NM; i++) { if (!q[i] && !u[i]) continue; const m = M0 + i;
        z.push([REG[r], TYP[t], PG[AG[ar[2]][1]], AG[ar[2]][0], ar[0] + " " + ar[1], `${RAHMEN.jahr(m)}-${String(m % 12 + 1).padStart(2, "0")}`, q[i], c(u[i]), c(LP[a][i < 12 ? 0 : 1]), c(MP[a][i]), ZN[i]].join(";")); } });
      return z.join("\r\n"); } },
    tabellen: () => { const { zeilen, k, w, zc } = AKT;
      return [
        { titel: `Preisindex (Ø VK-Netto 2026 = 100) – ${k.label}`, kopf: ["Monat", "VK-Netto", "Listenpreis", "Markt"], zeilen: w.vk.map((x, i) => [mName(i), n1(x), n1(w.lp[i]), n1(w.mp[i])]) },
        { titel: "Veränderung zum Vorjahresmonat (%)", kopf: ["Monat", "VK-Netto", "Zinkpreis"], zeilen: zc.vk.map((x, i) => [mName(12 + i), d1(x), d1(zc.zn[i])]) },
        { titel: "Preis-Mengen-Zerlegung Januar–Juni 2027 (Tsd. €, %)", kopf: ["Knoten", ...SP.map(s => s.titel)],
          zeilen: zeilen.map(z => [NBSP.repeat(2 * z.ebene) + z.label, ...SP.map(s => s.fmt(z.w[s.key]))]) },
      ]; },
  });
  zeichnen();
})();
