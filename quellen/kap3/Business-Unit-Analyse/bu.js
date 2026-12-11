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
/* HELFER-LEITUNG-A-ANFANG */
/* Gemeinsame Bausteine der Leitungsseiten des Pakets leitung_a (Abb. 3.81–3.83, 3.85–3.88) – in jede Seite kopiert,
   damit Monatsdiagramme, Tabellen und Mini-Säulen überall gleich aussehen. Erwartet dashkit (DK) und RAHMEN.
   LH.monate(ziel, {...})   Monatssäulen: Plan als Rahmen, Ist anthrazit, Forecast grau, Vorjahr als Strich
   LH.tabelle(ziel, {...})  Rechenschema mit Abweichungsbalken nach Wirkung, Zeilen wählbar
   LH.jahre(svg, {...})     Mini-Säulen über Jahre (Plan als Rahmen daneben)
   LH.spark(ziel, {...})    Sparkline als Mini-Säulen über zwölf Monate, Plan als Strich
   LH.bullet(ziel, {...})   einzeilige Bullet-Charts für schmale Spalten (Ist, Plan als Strich, Vorjahr grau, ΔPL) */
const LH = (() => {
  "use strict";
  const { el, sv, tw, zahl, delta, wirkung, FARBE, NBSP } = DK;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const passt = (texte, b, px = 14) => texte.find(t => tw(t, px) <= b) || texte[texte.length - 1];
  const kum = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + (v || 0)), o), []);
  const sum = (w, bis) => w.slice(0, bis + 1).reduce((a, b) => a + (b || 0), 0);
  const farbe = kl => (kl === "neutral" ? "var(--text)" : FARBE[kl]);
  const HALO = "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px";
  el("style", {}, document.head, `
    table.lh-tab { table-layout: fixed; }
    .lh-tab th, .lh-tab td { padding: 0 6px; overflow: hidden; }
    .lh-tab th:first-child, .lh-tab td:first-child { padding-left: 0; text-overflow: ellipsis; }
    .lh-tab thead th { height: 24px; vertical-align: bottom; padding-bottom: 8px; position: relative; }
    .lh-tab td.lh-db { padding: 0 2px 0 6px; }
    .lh-tab tr.lh-summe td { font-weight: bold; border-top: 1px solid #9A9A9A; }
    .lh-tab tr.lh-letzte td { border-bottom: 1px solid var(--ac); }
    .lh-tab tr.lh-gewaehlt td { background: var(--flaeche); }
    .lh-tab th.lh-ist::after, .lh-tab th.lh-plan::after, .lh-tab th.lh-vj::after, .lh-tab th.lh-fc::after {
      content: ""; position: absolute; left: 12px; right: 6px; bottom: 2px; height: 4px; }
    .lh-tab th.lh-ist::after { background: var(--ac); }
    .lh-tab th.lh-plan::after { background: #FFFFFF; box-shadow: inset 0 0 0 1px var(--ac); }
    .lh-tab th.lh-vj::after { background: var(--py); }
    .lh-tab th.lh-fc::after { background: var(--fc); }
    .lh-tab td.lh-ein1 { padding-left: 14px; } .lh-tab td.lh-ein2 { padding-left: 28px; }
    .dk-panel dd { overflow-wrap: anywhere; }
    .dk-panel table.dk-matrix td:first-child { white-space: normal; }`);

  /* ---------- Monatssäulen eines Jahres ----------
     o: breite, hoehe, hr[12] (Ist bis o.istBis, danach Forecast; null = kein Wert), plan[12] | null, vj[12] | null,
     fmt(v), beschriften [Monatsindizes], auswahl (Index | null), onClick(i), tooltip(i) → Zeilen, linie {wert, text},
     id (Präfix der Gruppen-IDs), rechts (Rand für die Linienbeschriftung) */
  function monate(ziel, o) {
    const B = o.breite, H = o.hoehe, rechts = o.rechts || 0, oben = 20, unten = 20;
    const PW = B - rechts, PH = H - oben - unten, istBis = o.istBis ?? 5;
    const svg = sv("svg", { width: B, height: H, role: "img", "aria-label": o.aria || "Monatswerte" }, ziel);
    const alle = [...o.hr, ...(o.plan || []), ...(o.vj || []), o.linie ? o.linie.wert : 0].filter(v => v != null);
    const lo = Math.min(0, ...alle), hi = Math.max(0, ...alle);
    const sp = (hi - lo) || 1, sy = v => oben + PH - (v - lo + (lo < 0 ? sp * 0.04 : 0)) / (sp * (lo < 0 ? 1.08 : 1.04)) * PH;
    const slot = PW / 12, bw = Math.max(5, Math.min(22, Math.floor(slot * 0.38)));
    const gS = sv("g", { id: (o.id || "ms") + "-saeulen" }, svg), gV = sv("g", { id: (o.id || "ms") + "-vj" }, svg);
    const label = new Set(o.beschriften || [istBis]);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = o.auswahl != null && o.auswahl !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      const a = o.hr[i], p = o.plan ? o.plan[i] : null, v = o.vj ? o.vj[i] : null;
      const x1 = p == null ? cx - bw / 2 : cx + 1;
      if (p != null) sv("rect", { x: cx - bw - 1 + 0.5, y: Math.min(sy(p), sy(0)) + 0.5, width: bw - 1,
        height: Math.max(0, Math.abs(sy(0) - sy(p)) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      if (a != null) sv("rect", { x: x1, y: Math.min(sy(a), sy(0)), width: bw, height: Math.abs(sy(0) - sy(a)),
        fill: i <= istBis ? FARBE.ist : FARBE.fc }, g);
      if (v != null) sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, gV);
      if (a != null && (label.has(i) || o.auswahl === i)) {
        const t = o.fmt(a), w = tw(t, 14, true);
        // Beschriftung über allen Säulen und Strichen, die sie waagerecht überdeckt (auch der Nachbarmonate)
        const xl = Math.max(w / 2, Math.min(PW - w / 2, cx));
        let yl = sy(0);
        for (let k = 0; k < 12; k++) {
          const ck = slot * k + slot / 2;
          if (ck + bw + 3 < xl - w / 2 || ck - bw - 3 > xl + w / 2) continue;
          [o.hr[k], o.plan ? o.plan[k] : null].forEach(x => { if (x != null) yl = Math.min(yl, sy(x)); });
          if (o.vj && o.vj[k] != null) yl = Math.min(yl, sy(o.vj[k]) - 2);
        }
        yl -= 5;
        if (o.linie && yl - 13 <= sy(o.linie.wert) + 2 && yl + 4 >= sy(o.linie.wert) - 2) yl = sy(o.linie.wert) - 6;
        sv("text", { x: xl, y: Math.max(12, yl), "text-anchor": "middle", style: HALO + ";font-weight:bold" }, g, t);
      }
      sv("text", { x: cx, y: H - 4, "text-anchor": "middle", class: i === o.auswahl ? "" : "muted",
                   style: i === o.auswahl ? "font-weight:bold" : "" }, g, slot >= 30 ? MON[i] : MON[i][0]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(i));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(i));
    }
    sv("line", { x1: 0, x2: PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    if (o.linie) {
      const gF = sv("g", { id: (o.id || "ms") + "-linie" }, svg), y = sy(o.linie.wert);
      sv("line", { x1: 0, x2: PW + 4, y1: y, y2: y, stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, gF);
      sv("text", { x: PW + 10, y: y - 9, dy: "0.35em" }, gF, o.linie.text);
      sv("text", { x: PW + 10, y: y + 9, dy: "0.35em", style: "font-weight:bold" }, gF, o.fmt(o.linie.wert));
    }
    return svg;
  }

  /* ---------- Rechenschema als Tabelle ----------
     o.spalten: [{key, titel, breite, typ: "label" | "zahl" | "delta" | "pz" | "anteil", fmt, nk, marker, id, von}]
       delta: Zahl + Balken an einer Nulllinie, Farbe nach Wirkung der Zeile; pz: Zahl in der Farbe der Spalte „von“;
       anteil: Zahl (Prozent) + Balken ab null. o.zeilen: [{key, label, art: "s" | "p", richtung, werte, einzug, letzte}].
     o.auswahl (key | null), o.onClick(key), o.tooltip(zeile), o.zeilenhoehe, o.breite */
  function tabelle(ziel, o) {
    ziel.textContent = "";
    const zh = o.zeilenhoehe || 18, H = zh - 2, TXT = o.textBreite || 46;
    const t = el("table", { class: "dk-matrix lh-tab", style: `width:${o.breite}px` }, ziel);
    const cg = el("colgroup", {}, t);
    o.spalten.forEach(s => el("col", { style: `width:${s.breite}px` }, cg));
    const kopf = el("tr", {}, el("thead", {}, t));
    o.spalten.forEach(s => {
      const th = el("th", { ...(s.id ? { id: s.id } : {}), class: s.marker ? "lh-" + s.marker : "",
        style: s.typ === "delta" || s.typ === "anteil" ? "text-align:left" : "" }, kopf);
      if (s.typ === "delta" || s.typ === "anteil") el("span", { style: `display:inline-flex;justify-content:flex-end;width:${TXT - 6}px` }, th, s.titel);
      else th.textContent = s.titel;
    });
    const tb = el("tbody", {}, t);
    const skala = {};
    o.spalten.filter(s => s.typ === "delta" || s.typ === "anteil").forEach(s => {
      const w = o.zeilen.map(z => z.werte[s.key]).filter(v => v != null);
      skala[s.key] = { neg: Math.max(0, ...w.map(v => -v)), pos: Math.max(0, ...w) };
    });
    o.zeilen.forEach(z => {
      const blass = o.auswahl != null && o.auswahl !== z.key;
      const tr = el("tr", { class: "dk-zeile" + (z.art === "s" ? " lh-summe" : "") + (z.letzte ? " lh-letzte" : "") +
        (blass ? " dk-blass" : "") + (o.auswahl === z.key ? " lh-gewaehlt" : ""), style: `height:${zh}px` }, tb);
      o.spalten.forEach(s => {
        const v = z.werte[s.key], st = `height:${zh}px;`;
        if (s.typ === "label") {
          el("td", { style: st, class: z.einzug ? "lh-ein" + z.einzug : "", title: z.label }, tr, z.label);
          if (tw(z.label, 14, z.art === "s") > s.breite - 6 - 14 * (z.einzug || 0)) console.error("Tabelle: Bezeichnung zu lang: " + z.label);
          return;
        }
        if (s.typ === "zahl") { el("td", { style: st }, tr, v == null ? "–" : s.fmt(v)); return; }
        const kl = wert => (wert == null ? "neutral" : wirkung(wert, z.richtung, s.nk ?? 1));
        if (s.typ === "pz") {
          const ref = s.von ? z.werte[s.von] : v;
          el("td", { style: st + `color:${farbe(ref == null || v == null ? "neutral" : wirkung(ref, z.richtung, 1))}` }, tr, v == null ? "–" : s.fmt(v));
          return;
        }
        const td = el("td", { class: "lh-db", style: st }, tr), W = s.breite - 8;
        const svg = sv("svg", { width: W, height: H, style: "display:block" }, td);
        const sk = skala[s.key], k0 = (W - TXT - 6) / Math.max(sk.neg + sk.pos, 1e-9), mitte = TXT + 2 + sk.neg * k0;
        const k1 = s.typ === "anteil" ? "neutral" : kl(v);
        sv("text", { x: TXT - 6, y: H / 2, dy: "0.35em", "text-anchor": "end",
          style: `font-size:14px;fill:${farbe(k1)};font-weight:${z.art === "s" ? "bold" : "normal"}` }, svg, v == null ? "–" : s.fmt(v));
        if (v == null) return;
        const bw = Math.abs(v) * k0;
        if (bw > 0.3) sv("rect", { x: v >= 0 ? mitte : mitte - bw, y: (H - 9) / 2, width: bw, height: 9,
          fill: s.typ === "anteil" ? FARBE.ist : (k1 === "neutral" ? "#8F8F8F" : FARBE[k1]) }, svg);
        sv("line", { x1: mitte, x2: mitte, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      });
      if (o.onClick) tr.addEventListener("click", () => o.onClick(z.key));
      if (o.tooltip) RAHMEN.tooltip(tr, () => o.tooltip(z));
    });
    return t;
  }

  /* ---------- Mini-Säulen über Jahre (in ein bestehendes SVG) ----------
     o: x, y (Oberkante), breite, hoehe (inkl. Jahreszeile), werte[n], plan[n] (null = kein Plan), art[n] ("ist" | "fc"),
     jahre[n], fmt (für Beschriftung; ohne fmt keine Werte über den Säulen), auswahl, onClick(i), tooltip(i), stich */
  function jahre(svg, o) {
    const n = o.werte.length, slot = o.breite / n, unten = 18, oben = o.fmt ? 16 : 2;
    const alle = [...o.werte, ...(o.plan || [])].filter(v => v != null);
    const lo = Math.min(0, ...alle), hi = Math.max(0, ...alle), sp = (hi - lo) || 1;
    const PH = o.hoehe - unten - oben - (lo < 0 && o.fmt ? 14 : 0);
    const sy = v => o.y + oben + PH - (v - lo) / sp * PH;
    const hatPlan = o.plan && o.plan.some(v => v != null);
    const bw = Math.max(6, Math.min(20, Math.floor(slot * (hatPlan ? 0.36 : 0.6))));
    const g0 = sv("g", o.id ? { id: o.id } : {}, svg);
    for (let i = 0; i < n; i++) {
      const cx = o.x + slot * i + slot / 2, blass = o.auswahl != null && o.auswahl !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
      const a = o.werte[i], p = o.plan ? o.plan[i] : null;
      const xa = p != null ? cx + 1 : (hatPlan ? cx + 1 : cx - bw / 2);
      if (p != null) sv("rect", { x: cx - bw - 1 + 0.5, y: Math.min(sy(p), sy(0)) + 0.5, width: bw - 1,
        height: Math.max(0, Math.abs(sy(0) - sy(p)) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      if (a != null) sv("rect", { x: xa, y: Math.min(sy(a), sy(0)), width: bw, height: Math.max(1, Math.abs(sy(0) - sy(a))),
        fill: (o.art && o.art[i] === "fc") ? FARBE.fc : FARBE.ist }, g);
      if (o.fmt && a != null) sv("text", { x: xa + bw / 2, y: a >= 0 ? sy(a) - 4 : sy(a) + 14, "text-anchor": "middle",
        style: HALO + (i === (o.stich ?? n - 1) ? ";font-weight:bold" : "") }, g, o.fmt(a));
      sv("text", { x: cx, y: o.y + o.hoehe - 3, "text-anchor": "middle", class: i === (o.auswahl ?? o.stich ?? n - 1) ? "" : "muted",
        style: i === (o.auswahl ?? o.stich ?? n - 1) ? "font-weight:bold" : "" }, g, "’" + String(o.jahre[i]).slice(2));
      const hit = sv("rect", { x: o.x + slot * i, y: o.y, width: slot, height: o.hoehe, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", ev => { ev.stopPropagation(); o.onClick(i); });
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(i));
    }
    sv("line", { x1: o.x, x2: o.x + o.breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, g0);
    return g0;
  }

  /* ---------- Sparkline: zwölf Mini-Säulen, Plan als Strich ----------
     o: breite, hoehe, werte[12] (null = kein Wert), plan[12] | null, istBis, auswahl, onClick(i), tooltip(i), id */
  function spark(ziel, o) {
    const B = o.breite, H = o.hoehe, unten = 18, oben = 3, PH = H - unten - oben, istBis = o.istBis ?? 5;
    const svg = sv("svg", { width: B, height: H, role: "img", "aria-label": o.aria || "Verlauf 2027", ...(o.id ? { id: o.id } : {}) }, ziel);
    const alle = [...o.werte, ...(o.plan || [])].filter(v => v != null);
    const lo = Math.min(0, ...alle), hi = Math.max(0, ...alle), sp = (hi - lo) || 1;
    const sy = v => oben + PH - (v - lo) / sp * PH;
    const slot = B / 12, bw = Math.max(4, Math.floor(slot * 0.56));
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = o.auswahl != null && o.auswahl !== i;
      const klick = o.onClick && i <= istBis;
      const g = sv("g", { class: (klick ? "dk-klick" : "") + (blass ? " dk-blass" : "") }, svg);
      const a = o.werte[i], p = o.plan ? o.plan[i] : null;
      if (a != null) sv("rect", { x: cx - bw / 2, y: Math.min(sy(a), sy(0)), width: bw, height: Math.max(1, Math.abs(sy(0) - sy(a))),
        fill: i <= istBis ? FARBE.ist : FARBE.fc }, g);
      if (p != null) sv("line", { x1: cx - bw / 2 - 2, x2: cx + bw / 2 + 2, y1: sy(p), y2: sy(p), stroke: "#1A1A1A", "stroke-width": 2 }, g);
      sv("text", { x: cx, y: H - 3, "text-anchor": "middle", class: i === (o.auswahl ?? istBis) ? "" : "muted",
        style: i === (o.auswahl ?? istBis) ? "font-weight:bold" : "" }, g, MON[i][0]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      if (klick) hit.addEventListener("click", () => o.onClick(i));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(i));
    }
    sv("line", { x1: 0, x2: B, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return svg;
  }

  /* ---------- Bullet-Charts einzeilig ----------
     o: breite, hoehe, labelBreite, istBreite, deltaBreite, zeilen [{key, label, ist, plan, vj, fmt, richtung, dfmt(d)}],
     auswahl, onClick(key), tooltip(z) */
  function bullet(ziel, o) {
    const W = o.breite, kopfH = 18, n = o.zeilen.length, rh = Math.floor((o.hoehe - kopfH) / n);
    const svg = sv("svg", { width: W, height: kopfH + rh * n, role: "img", "aria-label": o.aria || "Bullet-Charts" }, ziel);
    const lw = o.labelBreite, iw = o.istBreite || 58, dw = o.deltaBreite || 92, bw = W - lw - iw - dw - 6;
    const kopf = sv("g", { id: (o.id || "bl") + "-kopf" }, svg);
    sv("text", { x: lw + bw + 6 + iw, y: 12, "text-anchor": "end", class: "muted" }, kopf, "Ist");
    sv("text", { x: W, y: 12, "text-anchor": "end", class: "muted" }, kopf, "ΔPL");
    o.zeilen.forEach((z, i) => {
      const y = kopfH + i * rh, yc = y + rh / 2, blass = o.auswahl != null && o.auswahl !== z.key;
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (blass ? " dk-blass" : ""), id: (o.id || "bl") + "-" + z.key }, svg);
      sv("text", { x: 0, y: yc, dy: "0.35em", style: "font-weight:bold" }, g, z.label);
      const werte = [z.ist, z.plan, z.vj].filter(v => v != null);
      const lo = Math.min(0, ...werte), hi = Math.max(0, ...werte) * 1.08 || 1;
      const sx = v => lw + (v - lo) / (hi - lo) * bw, bh = Math.min(20, rh * 0.62);
      if (z.vj != null) sv("rect", { x: Math.min(sx(0), sx(z.vj)), y: yc - bh / 2, width: Math.abs(sx(z.vj) - sx(0)), height: bh, fill: FARBE.vj }, g);
      sv("rect", { x: Math.min(sx(0), sx(z.ist)), y: yc - bh / 6, width: Math.abs(sx(z.ist) - sx(0)), height: bh / 3, fill: FARBE.ist }, g);
      if (z.plan != null) sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yc - bh / 2 - 3, y2: yc + bh / 2 + 3, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("line", { x1: sx(0), x2: sx(0), y1: yc - bh / 2 - 4, y2: yc + bh / 2 + 4, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      sv("text", { x: lw + bw + 6 + iw, y: yc, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold" }, g, z.fmt(z.ist));
      const d = z.plan == null ? null : z.ist - z.plan, kl = d == null ? "neutral" : wirkung(z.dwert ? z.dwert(d) : d, z.richtung ?? 1, 1);
      sv("text", { x: W, y: yc, dy: "0.35em", "text-anchor": "end", style: `fill:${farbe(kl)}` }, g, d == null ? "–" : z.dfmt(d));
      if (tw(z.label, 14, true) > lw - 4) console.error("Bullet: Bezeichnung zu lang: " + z.label);
      const hit = sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(z.key));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(z));
    });
    return svg;
  }

  return { MON, passt, kum, sum, farbe, monate, tabelle, jahre, spark, bullet, HALO };
})();
/* HELFER-LEITUNG-A-ENDE */
/* Abb. 3.86 „Business-Unit-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px, Cockpit Leitung operativ.
   Deckungsbeitragsrechnung nach Business Units: rechts das Rechenschema mit einer Spalte je Business Unit, „ohne BU“
   (Zentrale) und Gesamt; links der Anteil der Business Units an der Gesamtleistung (statt Kreisdiagramm) und der
   Verlauf 2027 je Monat und kumuliert. Daten: bu.json aus daten_bu.py (DB-Rechnung des Cockpit-Basismodells).
   Datenschnitte Werteart (Ist, Plan, Vorjahr, ΔPL, ΔVJ), Monat, Zeitraum. Klick auf eine Business Unit filtert die
   Diagramme, Klick auf eine Zeile zeigt ihren Verlauf, Klick auf einen Monat hebt ihn hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, tw } = DK;
  const BU = DATA.bu, ID = DATA.bu_id, W = DATA.werte, IST_BIS = DATA.ist_bis;
  const SCHEMA = DATA.schema.map(([key, label, art, vz, richtung], j) => ({ j, key, label, art, vz, richtung }));
  const KURZ = { db3: "DB III (Ergebnis BU)", sonstige_ertraege: "Sonstige betr. Erträge", fertigung: "Var. Fertigungskosten",
    mgk: "Material-GK", fgk: "Fertigungs-GK", vwgk: "Verwaltungs-GK", vtgk: "Vertriebs-GK" };
  const IDX = Object.fromEntries(SCHEMA.map(z => [z.key, z.j]));
  const ART = { ist: "Ist", plan: "Plan", vj: "Vorjahr", dpl: "ΔPL", dvj: "ΔVJ" };
  const S = { art: "ist", monat: IST_BIS, kum: true, bu: null, zeile: null, mon: null };
  const hatAuswahl = () => S.bu != null || S.zeile != null || S.mon != null;
  addEventListener("keydown", e => { if (e.key === "Escape" && hatAuswahl()) { S.bu = S.zeile = S.mon = null; zeichnen(); } });
  const waehlen = (feld, key) => { S[feld] = S[feld] === key ? null : key; zeichnen(); };

  /* ---------- Daten ---------- */
  const reihe = (sz, j, bs) => Array.from({ length: 12 }, (_, i) => bs.reduce((s, b) => s + W[sz][b][j][i], 0) / 1000);
  const wert = (sz, j, bs) => { const r = reihe(sz, j, bs); return S.kum ? LH.sum(r, S.monat) : r[S.monat]; };
  const ALLE = [0, 1, 2, 3, 4, 5, 6];
  const zeitraum = () => (S.kum && S.monat > 0 ? RAHMEN.zeitraum(36, 36 + S.monat) : RAHMEN.zeitraum(36 + S.monat, 36 + S.monat));
  const zeitKurz = () => (S.kum && S.monat > 0 ? `Jan–${LH.MON[S.monat]}` : LH.MON[S.monat]);
  const mi = v => zahl(v, 1), dm = v => delta(v, 1);
  const istDelta = () => S.art === "dpl" || S.art === "dvj";
  // Wert einer Zelle in der gewählten Werteart; Quoten als Anteil
  function zelle(j, bs, quote) {
    const f = sz => (quote ? (wert(sz, 0, bs) ? wert(sz, j, bs) / wert(sz, 0, bs) * 100 : null) : wert(sz, j, bs));
    if (S.art === "dpl" || S.art === "dvj") { const a = f("hr"), b = f(S.art === "dpl" ? "plan" : "vj"); return a == null || b == null ? null : a - b; }
    return f(S.art === "ist" ? "hr" : S.art);
  }
  const SPALTEN_BU = [...ALLE.map(b => ({ key: "b" + b, bs: [b] })), { key: "ges", bs: ALLE }];
  function schema() {
    const z = SCHEMA.map(s => ({ key: s.key, label: KURZ[s.key] || s.label, voll: s.label, art: s.art, richtung: s.richtung, quote: false, j: s.j }));
    z.push({ key: "q1", label: "DB-I-Quote, %", voll: "DB-I-Quote (DB I in % der Gesamtleistung)", art: "p", richtung: 1, quote: true, j: IDX.db1 });
    z.push({ key: "q3", label: "DB-III-Quote, %", voll: "DB-III-Quote (DB III in % der Gesamtleistung)", art: "p", richtung: 1, quote: true, j: IDX.db3, letzte: true });
    z.forEach(r => {
      r.werte = {};
      SPALTEN_BU.forEach(c => {
        const leer = r.quote && c.key === "b6";                    // Zentrale: Quote ohne Aussage
        const v = leer ? null : zelle(r.j, c.bs, r.quote);
        r.werte[c.key + "_n"] = istDelta() && v != null ? v : 0;
        r.werte[c.key] = v == null ? null : (istDelta() ? delta(v, 1) : zahl(v, 1));
      });
    });
    return z;
  }
  function anteile() {
    const ges = wert("hr", 0, ALLE);
    return ALLE.map(b => { const gl = wert("hr", 0, [b]), d1 = wert("hr", IDX.db1, [b]);
      return { key: b, label: b < 6 ? `${ID[b]} ${BU[b]}` : "ohne BU (Zentrale)", wert: gl / ges * 100, gl, quote: gl ? d1 / gl * 100 : null,
               plan: wert("plan", 0, [b]), vj: wert("vj", 0, [b]) }; });
  }
  const zeile = () => SCHEMA.find(z => z.key === (S.zeile && IDX[S.zeile] != null ? S.zeile : "gesamtleistung"));
  const einheiten = () => (S.bu == null ? ALLE : [S.bu]);
  const buName = () => (S.bu == null ? "Unternehmen" : S.bu < 6 ? BU[S.bu] : "ohne BU (Zentrale)");

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Januar–Juni 2027 kumuliert · Ist" });
  DK.schnitt(L.filter, "Werteart", "knoepfe", { optionen: Object.entries(ART), wert: S.art,
    onChange: w => { S.art = w; zeichnen(); } });
  DK.schnitt(L.filter, "Monat", "dropdown", { breite: 130,
    optionen: LH.MON.slice(0, IST_BIS + 1).map((_, i) => [String(i), RAHMEN.monat(i) + " 2027"]), wert: String(S.monat),
    onChange: w => { S.monat = +w; zeichnen(); } });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["m", "Monat"], ["k", "kumuliert ab Januar"]], wert: "k",
    onChange: w => { S.kum = w === "k"; zeichnen(); } });
  const LB = 372, TX = 16 + LB + 24, TB = 1008 - TX;
  const bAnt = DK.box("v-anteil", 16, 130, LB, 204);
  DK.haarlinie(341, 16, 1024 - 16 - LB);
  const bMon = DK.box("v-monat", 16, 349, LB, 144);
  DK.haarlinie(500, 16, 1024 - 16 - LB);
  const bKum = DK.box("v-kum", 16, 508, LB, 134);
  el("div", { class: "rh-vlinie", style: `left:${16 + LB + 12}px;top:130px;height:512px` }, document.getElementById("seite"));
  const bTab = DK.box("v-schema", TX, 130, TB, 512);
  const SPALTEN = [{ key: "label", titel: "Mio. €", breite: TB - 6 * 52 - 64 - 60, typ: "label", id: "sp-pos" },
    ...ALLE.map(b => ({ key: "b" + b, titel: ID[b], breite: b < 6 ? 52 : 64, typ: "pz", fmt: v => v, von: "b" + b + "_n", id: "sp-b" + b })),
    { key: "ges", titel: "Gesamt", breite: 60, typ: "pz", fmt: v => v, von: "ges_n", id: "sp-ges" }];

  /* ---------- Botschaften ---------- */
  function botschaftSchema(z) {
    if (S.zeile) {
      const r = z.find(x => x.key === S.zeile), best = ALLE.slice(0, 6).map(b => [b, zelle(r.j, [b], r.quote)]).sort((a, b) => b[1] - a[1]);
      return LH.passt([`${r.voll} (${ART[S.art]}): höchster Wert ${BU[best[0][0]]} ${zahl(best[0][1], 1)}, niedrigster ${BU[best[5][0]]} ${zahl(best[5][1], 1)}`,
                       `${r.label}: ${ID[best[0][0]]} ${zahl(best[0][1], 1)} bis ${ID[best[5][0]]} ${zahl(best[5][1], 1)}`], TB);
    }
    const d3 = ALLE.slice(0, 6).map(b => [b, wert("hr", IDX.db3, [b])]).filter(x => x[1] < -0.05).sort((a, b) => a[1] - b[1]);
    if (!d3.length) return LH.passt([`Alle Business Units mit positivem DB III – Betriebsergebnis ${mi(wert("hr", IDX.betriebsergebnis, ALLE))} Mio. €`], TB);
    return LH.passt([`DB III negativ: ${d3.map(x => `${BU[x[0]]} ${mi(x[1])}`).join(", ")} Mio. € – Betriebsergebnis ${mi(wert("hr", IDX.betriebsergebnis, ALLE))}`,
                     `DB III negativ: ${d3.map(x => `${ID[x[0]]} ${mi(x[1])}`).join(", ")} Mio. €`], TB);
  }
  function botschaftAnteil(a) {
    const g = a.slice(0, 6).sort((x, y) => y.wert - x.wert)[0];
    return LH.passt([`${BU[g.key]} am größten (${zahl(g.wert, 0)} %), DB-I-Quote ${zahl(g.quote, 1)} %`, `${ID[g.key]} am größten: ${zahl(g.wert, 0)} %`], LB);
  }

  /* ---------- Zeichnen ---------- */
  function reihen(kumuliert) {
    const j = zeile().j, f = kumuliert ? LH.kum : (x => x), bs = einheiten();
    return { hr: f(reihe("hr", j, bs)), plan: f(reihe("plan", j, bs)), vj: f(reihe("vj", j, bs)) };
  }
  const titel = (lang, kurz, b) => [lang, kurz].find(t => tw(t, 16, true) <= b) || kurz;
  function zeichnen() {
    L.kopfNeu({ untertitel: `${zeitraum()}${S.kum && S.monat > 0 ? " kumuliert" : ""} · ${ART[S.art]}` });
    const a = anteile();
    let v = DK.visual(bAnt, { titel: `Gesamtleistung ${zeitKurz()} 2027`, einheit: "Anteil in %", botschaft: botschaftAnteil(a) });
    DK.balken(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilenhoehe: 21, zeilen: a, fmt: x => zahl(x, 1), auswahl: S.bu,
      onClick: k => waehlen("bu", k), aria: "Anteil der Business Units an der Gesamtleistung",
      tooltip: x => [x.label, `Gesamtleistung ${mi(x.gl)} Mio. € = ${zahl(x.wert, 1)} % des Unternehmens`, `Plan ${mi(x.plan)} · Vorjahr ${mi(x.vj)}`,
        x.key < 6 ? `DB-I-Quote ${zahl(x.quote, 1)} %` : "Aktivierte Eigenleistungen der Zentrale", "Klick filtert die Diagramme"] });
    const zl = zeile(), name = KURZ[zl.key] || zl.label, rm = reihen(false), rk = reihen(true);
    const tipp = (r, kumuliert) => i => [`${zl.label}, ${kumuliert ? "Januar–" : ""}${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})`,
      `${mi(r.hr[i])} Mio. € · Plan ${mi(r.plan[i])} · Vorjahr ${mi(r.vj[i])}`, `ΔPL ${dm(r.hr[i] - r.plan[i])} · ΔVJ ${dm(r.hr[i] - r.vj[i])}`, buName(), "Klick hebt den Monat hervor"];
    const gB = LB - tw(", Mio. €", 16), i0 = S.mon ?? S.monat, wer = S.bu == null ? "" : ID[S.bu] + ": ";
    v = DK.visual(bMon, { titel: titel(`${name} je Monat`, "Monatswerte 2027", gB), einheit: "Mio. €",
      botschaft: LH.passt([`${wer}${RAHMEN.monat(i0)} ${mi(rm.hr[i0])}: ${dm(rm.hr[i0] - rm.plan[i0])} zum Plan, ${dm(rm.hr[i0] - rm.vj[i0])} zum Vorjahr`,
                           `${wer}${LH.MON[i0]} ${mi(rm.hr[i0])}: ${dm(rm.hr[i0] - rm.plan[i0])} zum Plan`], LB) });
    LH.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ...rm, istBis: IST_BIS, fmt: mi, beschriften: [S.monat], id: "mo",
      auswahl: S.mon, onClick: i => waehlen("mon", i), tooltip: tipp(rm, false), aria: zl.label + " je Monat 2027" });
    v = DK.visual(bKum, { titel: titel(`${name} kumuliert`, "Kumuliert 2027", gB), einheit: "Mio. €",
      botschaft: LH.passt([`${wer}Forecast Dezember ${mi(rk.hr[11])} – ${dm(rk.hr[11] - rk.plan[11])} zum Plan ${mi(rk.plan[11])}`,
                           `${wer}Forecast Dez ${mi(rk.hr[11])}, Plan ${mi(rk.plan[11])}`], LB) });
    LH.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ...rk, istBis: IST_BIS, fmt: mi, beschriften: [S.monat, 11], id: "ku",
      auswahl: S.mon, onClick: i => waehlen("mon", i), tooltip: tipp(rk, true), aria: zl.label + " kumuliert 2027" });
    const z = schema();
    v = DK.visual(bTab, { titel: `DB-Rechnung nach Business Unit ${zeitKurz()} 2027`, einheit: `Mio. €, ${ART[S.art]}`, botschaft: botschaftSchema(z) });
    LH.tabelle(v.flaeche, { breite: TB, spalten: SPALTEN, zeilen: z, zeilenhoehe: 20, auswahl: S.zeile, onClick: k => waehlen("zeile", k),
      tooltip: r => [r.voll + (r.quote ? "" : ", Mio. €") + ` – ${ART[S.art]}`, ...ALLE.slice(0, 6).map(b => `${ID[b]} ${BU[b]}: ${r.werte["b" + b] ?? "–"}`),
        `Gesamt: ${r.werte.ges}`, r.quote ? "" : "Klick zeigt den Verlauf 2027"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-schema", anker: "links", versatz: [TB + 4, 20], regel: "SAY – Botschaft vermitteln", titel: "Aussage über dem Schema",
        text: "Der Satz nennt, was der Vergleich der Business Units zeigt: Auszugssysteme und Objektprojekte schließen mit negativem DB III. Er wird aus den Daten berechnet und folgt Monat, Zeitraum und gewählter Zeile. Das Original zeigte nur die Zahlenmatrix." },
      { nr: 2, ziel: "v-anteil", anker: "links", versatz: [LB + 4, 0], regel: "EXPRESS – Passende Darstellung", titel: "Balken statt Kreisdiagramm",
        text: "Die Anteile an der Gesamtleistung stehen als Balken in der Reihenfolge der Business Units, direkt beschriftet. Das Original nutzte ein Kreisdiagramm mit sechs Segmenten in sechs Farben und einer Legende daneben – Winkel lassen sich schlecht vergleichen, 16 % und 17 % waren nicht zu unterscheiden." },
      { nr: 3, ziel: "sp-b2", versatz: [0, -2], regel: "UNIFY – Einheitliche Begriffe", titel: "Kürzel der Business Units",
        text: "Die Spalten tragen die Kürzel der Stammdaten (AT Antriebstechnik, LT Lineartechnik, SV Service); das Balkendiagramm links nennt die vollen Namen. Das Original nannte die Einheiten „BU HB 1“ bis „BU SB 2“ ohne Erklärung." },
      { nr: 4, ziel: "filter", versatz: [-640, 2], regel: "CONDENSE – Mehrere Sichten, eine Tabelle", titel: "Werteart umschalten",
        text: "Der Datenschnitt Werteart zeigt dieselbe Matrix als Ist, Plan, Vorjahr oder als Abweichung ΔPL und ΔVJ – Abweichungen farbig nach Wirkung (Kostenanstieg rot). Im Original war nur „Ist“ wählbar; die Abweichung je Business Unit fehlte." },
      { nr: 5, ziel: "sp-pos", versatz: [-40, -2], regel: "STRUCTURE – Inhalte ordnen", titel: "Schema wie in der Erfolgsanalyse",
        text: "Zeilen und Zwischensummen entsprechen der Erfolgsanalyse (Abb. 3.85): Gesamtleistung bis DB III je Business Unit, zentrale Kosten und sonstige Erträge nur „ohne BU“. Die Quoten stehen als eigene Zeilen statt in rot-gelb-grün gefüllten Zellen." },
      { nr: 6, ziel: "v-monat", anker: "links", versatz: [LB + 4, 0], regel: "CONDENSE – Zusammenhang herstellen", titel: "Diagramme folgen der Auswahl",
        text: "Ein Klick auf eine Business Unit im Balkendiagramm filtert die Verlaufsdiagramme, ein Klick auf eine Zeile der Matrix zeigt deren Verlauf (etwa DB I der Auszugssysteme). Ohne Auswahl steht die Gesamtleistung des Unternehmens." },
      { nr: 7, ziel: "ku-saeulen", anker: "links", versatz: [150, 16], regel: "CHECK – Visuelle Integrität", titel: "Achse ab null, Forecast grau",
        text: "Die Säulen beginnen bei null; das Original schnitt die Achse der Monatswerte bei 125 ab, sodass 3 % Unterschied wie eine Verdopplung wirkten, und ließ die kumulierte Ist-Säule ab Juli stehen. Juli bis Dezember zeigen jetzt den Forecast." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle DB-Rechnung (Szenario, Monat, Business Unit, eine Spalte je Zeile des Schemas) wie in der CSV-Datei; Dimensionstabellen Business Unit (Kürzel, Name) und Schemazeile (Reihenfolge, Wirkung).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-640, 2], titel: "Datenschnitte", visual: "Datenschnitt (Kachel) für Werteart und Zeitraum, Datenschnitt (Dropdown) für Monat",
        felder: "Werteart als getrennte Tabelle (Ist, Plan, Vorjahr, ΔPL, ΔVJ) oder als Feldparameter", hinweis: "Measure Anzeige = SWITCH( SELECTEDVALUE( Werteart[Art] ); \"Plan\"; [Plan]; \"ΔPL\"; [Ist] − [Plan]; … )." },
      { id: "B", ziel: "v-anteil", anker: "links", versatz: [LB + 4, 0], titel: "Anteil an der Gesamtleistung", visual: "Gruppiertes Balkendiagramm",
        felder: "Y-Achse: Business Unit (Kürzel und Name, nach Stammdaten sortiert); X-Achse: Anteil = DIVIDE( [Gesamtleistung]; CALCULATE( [Gesamtleistung]; ALL( BusinessUnit ) ) )", format: "Balken #3A3F44, Datenbeschriftung außen, Achsen aus" },
      { id: "C", ziel: "v-monat", anker: "links", versatz: [LB + 4, 0], titel: "Verlauf je Monat und kumuliert", visual: "Gruppiertes Säulendiagramm (2×)",
        felder: "X: Monat; Werte: Plan, Ist/Forecast (kumuliert über TOTALYTD); Vorjahr als Linie", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F; Y-Achse ab 0" },
      { id: "D", ziel: "v-schema", anker: "links", versatz: [TB + 4, 20], titel: "DB-Rechnung nach Business Unit", visual: "Matrix",
        felder: "Zeilen: Schemazeile; Spalten: Business Unit (Kürzel) mit Spaltensumme „Gesamt“; Werte: Measure Anzeige",
        format: "Zwischensummen fett; bei ΔPL/ΔVJ Schriftfarbe nach Wirkung (#00806B / #C62828) über bedingte Formatierung", hinweis: "Quoten als eigene Schemazeilen mit DIVIDE( [DB I]; [Gesamtleistung] ); die Spaltensumme rechnet die Quote neu." },
    ],
    theme: DK.thema(),
    csv: { name: "business_unit_analyse_daten.csv", text: () => {
      const name = { hr: "Ist/Forecast 2027", plan: "Plan 2027", vj: "Ist 2026" };
      const z = ["Szenario;Jahr;Monat;Art;Business_Unit;" + SCHEMA.map(s => s.label.replace(/ /g, "_") + "_TEUR").join(";")];
      ["hr", "plan", "vj"].forEach(sz => { for (let i = 0; i < 12; i++) BU.forEach((b, bi) => {
        const art = sz === "hr" ? (i <= IST_BIS ? "Ist" : "Forecast") : sz === "plan" ? "Plan" : "Ist";
        z.push([name[sz], sz === "vj" ? 2026 : 2027, i + 1, art, b, ...SCHEMA.map(s => String(W[sz][bi][s.j][i]).replace(".", ","))].join(";"));
      }); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const z = schema(), a = anteile(), rm = reihen(false), rk = reihen(true), zl = zeile();
      return [
        { titel: `DB-Rechnung nach Business Unit, ${zeitraum()} (Mio. €, ${ART[S.art]})`, kopf: ["Zeile", ...ID, "Gesamt"],
          zeilen: z.map(r => [r.voll, ...SPALTEN_BU.map(c => r.werte[c.key] ?? "–")]) },
        { titel: `Gesamtleistung ${zeitraum()}`, kopf: ["Business Unit", "Mio. €", "Anteil %", "DB-I-Quote %"],
          zeilen: a.map(x => [x.label, mi(x.gl), zahl(x.wert, 1), x.quote == null ? "–" : zahl(x.quote, 1)]) },
        { titel: `${zl.label} 2027 (Mio. €) – ${buName()}`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr", "Ist/FC kum.", "Plan kum."],
          zeilen: LH.MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), mi(rm.hr[i]), mi(rm.plan[i]), mi(rm.vj[i]), mi(rk.hr[i]), mi(rk.plan[i])]) },
      ];
    },
  });
  zeichnen();
})();
