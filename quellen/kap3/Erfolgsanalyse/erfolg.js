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
/* Abb. 3.85 „Erfolgsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px, Cockpit Leitung operativ.
   Plan-Ist-Vergleich der Deckungsbeitragsrechnung: links das Rechenschema von der Gesamtleistung bis zum
   Betriebsergebnis (Vorjahr, Plan, Ist, Abweichungen nach Wirkung, Anteil an der Gesamtleistung), rechts die
   Deckungsbeitragsquoten als Bullet-Charts und der Verlauf 2027 je Monat und kumuliert.
   Daten: erfolg.json aus daten_erfolg.py (DB-Rechnung des Cockpit-Basismodells je Business Unit und Monat).
   Datenschnitte Business Unit, Monat, Zeitraum (Monat oder kumuliert ab Januar). Klick auf eine Zeile zeigt ihren
   Verlauf in den beiden Diagrammen, Klick auf einen Monat hebt ihn hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, tw } = DK;
  const BU = DATA.bu, W = DATA.werte, IST_BIS = DATA.ist_bis;
  const SCHEMA = DATA.schema.map(([key, label, art, vz, richtung], j) => ({ j, key, label, art, vz, richtung }));
  const KURZ = { db3: "DB III (Ergebnis BU)", sonstige_ertraege: "Sonstige betr. Erträge" };
  const IDX = Object.fromEntries(SCHEMA.map(z => [z.key, z.j]));
  const S = { bu: "alle", monat: IST_BIS, kum: true, auswahl: null };      // auswahl: {typ: "zeile" | "monat" | "quote", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const gewaehlt = typ => (S.auswahl && S.auswahl.typ === typ ? S.auswahl.key : null);

  /* ---------- Daten ---------- */
  const einheiten = () => (S.bu === "alle" ? [0, 1, 2, 3, 4, 5, 6] : [+S.bu]);
  const reihe = (sz, j) => Array.from({ length: 12 }, (_, i) => einheiten().reduce((s, b) => s + W[sz][b][j][i], 0) / 1000);
  const wert = (sz, j) => { const r = reihe(sz, j); return S.kum ? LH.sum(r, S.monat) : r[S.monat]; };
  const buName = () => (S.bu === "alle" ? "Unternehmen" : BU[+S.bu]);
  const zeitraum = () => (S.kum && S.monat > 0 ? RAHMEN.zeitraum(36, 36 + S.monat) : RAHMEN.zeitraum(36 + S.monat, 36 + S.monat));
  const zeitKurz = () => (S.kum && S.monat > 0 ? `Jan–${LH.MON[S.monat]}` : LH.MON[S.monat]);
  const mi = v => zahl(v, 1), dm = v => delta(v, 1);
  const pz = (a, b) => (b && a * b > 0 ? (a - b) / Math.abs(b) * 100 : null);

  function schema() {
    const gl = wert("hr", 0);
    return SCHEMA.map(z => {
      const ist = wert("hr", z.j), plan = wert("plan", z.j), vj = wert("vj", z.j);
      return { key: z.key, label: KURZ[z.key] || z.label, voll: z.label, art: z.art, richtung: z.richtung,
               letzte: z.key === "betriebsergebnis",
               werte: { ist, plan, vj, dvj: ist - vj, dpl: ist - plan, dplp: pz(ist, plan), ant: gl ? ist / gl * 100 : null } };
    });
  }
  function quoten() {
    const q = (sz, k) => { const g = wert(sz, 0); return g ? wert(sz, IDX[k]) / g : 0; };
    const pk = v => zahl(v * 100, 1) + NBSP + "%", dp = d => delta(d * 100, 1, NBSP + "%-Pkt.");
    return [["db1", "DB-I-Quote"], ["db3", "DB-III-Quote"]].map(([k, label]) => ({ key: k, label, ist: q("hr", k), plan: q("plan", k),
      vj: q("vj", k), fmt: pk, dfmt: dp, dwert: d => d * 100, richtung: 1 }));
  }
  const zeile = () => SCHEMA.find(z => z.key === (gewaehlt("zeile") || "gesamtleistung"));

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Unternehmen · Januar–Juni 2027 kumuliert" });
  DK.schnitt(L.filter, "Business Unit", "dropdown", { breite: 270,
    optionen: [["alle", "Alle (Unternehmen)"], ...BU.slice(0, 6).map((n, i) => [String(i), n])], wert: S.bu,
    onChange: w => { S.bu = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Monat", "dropdown", { breite: 130,
    optionen: LH.MON.slice(0, IST_BIS + 1).map((_, i) => [String(i), RAHMEN.monat(i) + " 2027"]), wert: String(S.monat),
    onChange: w => { S.monat = +w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["m", "Monat"], ["k", "kumuliert ab Januar"]], wert: "k",
    onChange: w => { S.kum = w === "k"; S.auswahl = null; zeichnen(); } });
  const TB = 650, RX = 16 + TB + 24, RB = 1008 - RX;
  const bTab = DK.box("v-schema", 16, 130, TB, 512);
  el("div", { class: "rh-vlinie", style: `left:${16 + TB + 12}px;top:130px;height:512px` }, document.getElementById("seite"));
  const bQuo = DK.box("v-quoten", RX, 130, RB, 122);
  DK.haarlinie(259, RX, 16);
  const bMon = DK.box("v-monat", RX, 267, RB, 182);
  DK.haarlinie(456, RX, 16);
  const bKum = DK.box("v-kum", RX, 464, RB, 178);

  const SPALTEN = [
    { key: "label", titel: "Mio. €", breite: 196, typ: "label", id: "sp-pos" },
    { key: "vj", titel: "Vorjahr", breite: 56, typ: "zahl", fmt: mi, marker: "vj" },
    { key: "plan", titel: "Plan", breite: 52, typ: "zahl", fmt: mi, marker: "plan" },
    { key: "ist", titel: "Ist", breite: 52, typ: "zahl", fmt: mi, marker: "ist", id: "sp-ist" },
    { key: "dvj", titel: "ΔVJ", breite: 54, typ: "pz", fmt: dm, von: "dvj" },
    { key: "dpl", titel: "ΔPL", breite: 122, typ: "delta", fmt: dm, nk: 1, id: "sp-dpl" },
    { key: "dplp", titel: "ΔPL %", breite: 58, typ: "pz", fmt: v => delta(v, 1), von: "dpl" },
    { key: "ant", titel: "% GL", breite: 60, typ: "zahl", fmt: v => zahl(v, 1), id: "sp-ant" },
  ];

  /* ---------- Botschaften ---------- */
  const titel = (lang, kurz, b) => [lang, kurz].find(t => tw(t, 16, true) <= b) || kurz;
  function botschaftSchema(z) {
    const k = Object.fromEntries(z.map(x => [x.key, x.werte]));
    const sel = gewaehlt("zeile");
    if (sel) {
      const x = z.find(r => r.key === sel), w = x.werte;
      return LH.passt([`${x.voll}: ${mi(w.ist)} Mio. €, ${dm(w.dpl)} zum Plan${w.dplp == null ? "" : ` (${delta(w.dplp, 1, NBSP + "%")})`} und ${dm(w.dvj)} zum Vorjahr`,
                       `${x.label}: ${mi(w.ist)} Mio. €, ${dm(w.dpl)} zum Plan, ${dm(w.dvj)} zum Vorjahr`], TB);
    }
    const dVar = k.material.dpl + k.fremdleistung.dpl + k.fertigung.dpl;
    return LH.passt([
      `DB I ${dm(k.db1.dpl)} Mio. € zum Plan: Gesamtleistung ${dm(k.gesamtleistung.dpl)}, variable Kosten ${dm(dVar)} – Betriebsergebnis ${mi(k.betriebsergebnis.ist)} statt ${mi(k.betriebsergebnis.plan)}`,
      `DB I ${dm(k.db1.dpl)} Mio. € zum Plan: Gesamtleistung ${dm(k.gesamtleistung.dpl)}, variable Kosten ${dm(dVar)}`,
      `DB I ${dm(k.db1.dpl)} Mio. € zum Plan`], TB);
  }
  function botschaftQuoten(q) {
    const d = x => delta((x.ist - x.plan) * 100, 1);
    return LH.passt([`DB-I-Quote ${d(q[0])} %-Pkt. zum Plan, DB-III-Quote ${d(q[1])}`, `DB-I-Quote ${d(q[0])} %-Pkt. zum Plan`], RB);
  }
  function botschaftMonat(r) {
    const i = gewaehlt("monat") ?? S.monat, art = i <= IST_BIS ? "" : " (FC)";
    return LH.passt([`${RAHMEN.monat(i)}${art} ${mi(r.hr[i])}: ${dm(r.hr[i] - r.plan[i])} zum Plan, ${dm(r.hr[i] - r.vj[i])} zum Vorjahr`,
                     `${LH.MON[i]}${art} ${mi(r.hr[i])}: ${dm(r.hr[i] - r.plan[i])} zum Plan`], RB);
  }
  function botschaftKum(r) {
    const i = gewaehlt("monat");
    if (i != null) return LH.passt([`Jan–${LH.MON[i]} ${mi(r.hr[i])}: ${dm(r.hr[i] - r.plan[i])} zum Plan, ${dm(r.hr[i] - r.vj[i])} zum VJ`,
                                    `Jan–${LH.MON[i]} ${mi(r.hr[i])}: ${dm(r.hr[i] - r.plan[i])} zum Plan`], RB);
    return LH.passt([`Forecast Dezember ${mi(r.hr[11])} – ${dm(r.hr[11] - r.plan[11])} zum Plan ${mi(r.plan[11])}`,
                     `Forecast Dezember ${mi(r.hr[11])}, Plan ${mi(r.plan[11])}`], RB);
  }

  /* ---------- Zeichnen ---------- */
  function reihen(kumuliert) {
    const j = zeile().j, f = kumuliert ? LH.kum : (x => x);
    return { hr: f(reihe("hr", j)), plan: f(reihe("plan", j)), vj: f(reihe("vj", j)) };
  }
  function zeichnen() {
    L.kopfNeu({ untertitel: `${buName()} · ${zeitraum()}${S.kum && S.monat > 0 ? " kumuliert" : ""}` });
    const z = schema(), zl = zeile(), name = KURZ[zl.key] || zl.label;
    let v = DK.visual(bTab, { titel: `Deckungsbeitragsrechnung ${zeitKurz()} 2027`, einheit: "Mio. €, Ist gegenüber Plan und Vorjahr", botschaft: botschaftSchema(z) });
    LH.tabelle(v.flaeche, { breite: TB, spalten: SPALTEN, zeilen: z, zeilenhoehe: 22, auswahl: gewaehlt("zeile"), onClick: k => waehlen("zeile", k),
      tooltip: r => [r.voll + ", Mio. €", `Ist ${mi(r.werte.ist)} · Plan ${mi(r.werte.plan)} · Vorjahr ${mi(r.werte.vj)}`,
        `ΔPL ${dm(r.werte.dpl)}${r.werte.dplp == null ? "" : ` (${delta(r.werte.dplp, 1)} %)`} · ΔVJ ${dm(r.werte.dvj)}`,
        r.richtung < 0 ? "Kosten: ein Anstieg ist ungünstig" : "", `${zahl(r.werte.ant, 1)} % der Gesamtleistung`, "Klick zeigt den Verlauf 2027"] });
    const q = quoten();
    v = DK.visual(bQuo, { titel: "DB-Quoten", einheit: "% der Gesamtleistung", botschaft: botschaftQuoten(q) });
    LH.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, labelBreite: 104, zeilen: q, id: "bl", auswahl: gewaehlt("quote"),
      onClick: k => waehlen("quote", k),
      tooltip: x => [x.label + ", " + zeitraum(), `Ist ${x.fmt(x.ist)} · Plan ${x.fmt(x.plan)} · Vorjahr ${x.fmt(x.vj)}`,
        `ΔPL ${x.dfmt(x.ist - x.plan)} · ΔVJ ${x.dfmt(x.ist - x.vj)}`, x.key === "db1" ? "DB I / Gesamtleistung" : "DB III (Ergebnis Business Unit) / Gesamtleistung", "Klick hebt hervor"] });
    const rm = reihen(false), rk = reihen(true), tipp = (r, kumuliert) => i => [
      `${name}, ${kumuliert ? "Januar–" : ""}${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})`,
      `${mi(r.hr[i])} Mio. € · Plan ${mi(r.plan[i])} · Vorjahr ${mi(r.vj[i])}`, `ΔPL ${dm(r.hr[i] - r.plan[i])} · ΔVJ ${dm(r.hr[i] - r.vj[i])}`,
      buName(), "Klick hebt den Monat hervor"];
    const gB = RB - tw(", Mio. €", 16);
    v = DK.visual(bMon, { titel: titel(`${name} je Monat`, "Monatswerte 2027", gB), einheit: "Mio. €", botschaft: botschaftMonat(rm) });
    LH.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ...rm, istBis: IST_BIS, fmt: mi, beschriften: [S.monat], id: "mo",
      auswahl: gewaehlt("monat"), onClick: i => waehlen("monat", i), tooltip: tipp(rm, false), aria: name + " je Monat 2027" });
    v = DK.visual(bKum, { titel: titel(`${name} kumuliert`, "Kumuliert 2027", gB), einheit: "Mio. €", botschaft: botschaftKum(rk) });
    LH.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ...rk, istBis: IST_BIS, fmt: mi, beschriften: [S.monat, 11], id: "ku",
      auswahl: gewaehlt("monat"), onClick: i => waehlen("monat", i), tooltip: tipp(rk, true), aria: name + " kumuliert 2027" });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-schema", anker: "links", versatz: [652, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über dem Schema",
        text: "Der Satz unter dem Titel nennt die Ursache der Planabweichung: DB I 5,5 Mio. € unter Plan, weil die Gesamtleistung fehlt und die variablen Kosten steigen. Er wird aus den Daten berechnet und folgt Business Unit, Monat und gewählter Zeile. Das Original zeigte Zahlen ohne Aussage." },
      { nr: 2, ziel: "sp-dpl", versatz: [0, -2], regel: "UNIFY – Semantische Notation", titel: "Abweichung nach Wirkung",
        text: "Blaugrün heißt günstig, Rot ungünstig – bei Kosten ist ein Anstieg rot, bei Leistungen und Deckungsbeiträgen ein Rückgang. Das Original färbte nach dem Vorzeichen (weniger Kosten rot) und legte zusätzlich eine Rot-Gelb-Grün-Skala über die Planerfüllung." },
      { nr: 3, ziel: "sp-ist", anker: "links", versatz: [30, -2], regel: "UNIFY – Szenarien", titel: "Vorjahr, Plan, Ist",
        text: "Die Spaltenköpfe tragen die Szenario-Notation des Cockpits: Vorjahr hellgrau, Plan als Rahmen, Ist anthrazit – wie in den Diagrammen rechts. Im Original standen die Markierungen nur über zwei der Spalten, die Diagramme nutzten Blau und Gelb." },
      { nr: 4, ziel: "v-quoten", anker: "links", versatz: [286, 0], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts für die Quoten",
        text: "DB-I- und DB-III-Quote stehen als Bullet-Charts: Ist als schmaler Balken, Plan als Strich, Vorjahr als grauer Balken, daneben die Abweichung in Prozentpunkten. Im Original lag eine rote Linie ohne Erklärung über dem Balken; die Quoten standen farbig hinterlegt am Tabellenende." },
      { nr: 5, ziel: "v-monat", anker: "links", versatz: [286, 0], regel: "CONDENSE – Zusammenhang herstellen", titel: "Diagramme folgen der Zeile",
        text: "Die beiden Diagramme zeigen den Jahresverlauf der Gesamtleistung – oder jeder anderen Zeile, die im Schema angeklickt wird (etwa Materialkosten oder DB I). So erklärt eine Seite alle 19 Zeilen, ohne 19 Diagramme zu brauchen." },
      { nr: 6, ziel: "ku-saeulen", anker: "links", versatz: [140, 30], regel: "CHECK – Visuelle Integrität", titel: "Forecast statt stehender Säulen",
        text: "Juli bis Dezember zeigen den Forecast in Grau, der Plan steht als Rahmen daneben, das Vorjahr als Strich. Im Original blieb die kumulierte Ist-Säule ab Juli auf dem Juniwert stehen – das sah nach Stillstand aus. Alle Säulen beginnen bei null." },
      { nr: 7, ziel: "sp-pos", versatz: [-60, -2], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ein Schema, eine Zahlenbasis",
        text: "Die Zeilen folgen der DB-Rechnung des Cockpits bis zum Betriebsergebnis; die Sonderzeilen „kalk. Ergebnis“ und „Abweichung Gemeinkosten“ des Originals entfallen, ebenso Rechenzeichen-Spalte, Stempel und Farbflächen. Gesamtleistung 132,0 und DB I 21,0 Mio. € sind dieselben Werte wie im Start-Cockpit." },
      { nr: 8, ziel: "filter", versatz: [-420, 2], regel: "STRUCTURE – Inhalte ordnen", titel: "Datenschnitte, die tragen",
        text: "Business Unit, Monat und Zeitraum wirken auf alle Visuals. Produktgruppe, Region und Kundengruppe des Originals lassen sich unterhalb des DB I nicht zuordnen (Gemeinkosten) – sie stehen in der Umsatz-, DB- und Auftragsanalyse." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle DB-Rechnung (Szenario, Monat, Business Unit, eine Spalte je Zeile des Schemas) wie in der CSV-Datei; Zeilen des Schemas als eigene Dimensionstabelle (Reihenfolge, Vorzeichen, Wirkung), Measures über SWITCH.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-420, 2], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) für Business Unit und Monat, Datenschnitt (Kachel) für Zeitraum",
        felder: "Business Unit; Monat (Einfachauswahl); Zeitraum als getrennte Tabelle mit den Werten „Monat“ und „kumuliert“", hinweis: "Measure Wert = IF( SELECTEDVALUE( Zeitraum[Art] ) = \"kumuliert\"; TOTALYTD( [Betrag]; Kalender[Datum] ); [Betrag] )." },
      { id: "B", ziel: "v-schema", anker: "links", versatz: [652, 0], titel: "Deckungsbeitragsrechnung", visual: "Matrix",
        felder: "Zeilen: Schemazeile (sortiert nach Reihenfolge); Werte: Vorjahr, Plan, Ist, ΔVJ, ΔPL, ΔPL %, % GL",
        format: "ΔPL mit Datenbalken (positiv/negativ, Achse Mitte); Schriftfarbe der Abweichungen über Measure Wirkung = Vorzeichen × Wirkungsrichtung: #00806B / #C62828; Summenzeilen fett über bedingte Formatierung",
        hinweis: "ΔPL % = DIVIDE( [Ist] − [Plan]; ABS( [Plan] ) ); % GL = DIVIDE( [Ist]; CALCULATE( [Ist]; Schema[Zeile] = \"Gesamtleistung\" ) )." },
      { id: "C", ziel: "v-quoten", anker: "links", versatz: [286, 0], titel: "Deckungsbeitragsquoten", visual: "Gruppiertes Balkendiagramm mit Fehlerbalken (je Quote)",
        felder: "Werte: Vorjahr (#C9C9C9, breit) und Ist (#3A3F44, schmal, Überlappung 100 %); Fehlerbalken: Plan als Strich; daneben Karte mit Ist und ΔPL in %-Pkt.",
        hinweis: "Alternativ das zertifizierte Visual „Bullet Chart“ aus AppSource." },
      { id: "D", ziel: "v-monat", anker: "links", versatz: [286, 0], titel: "Verlauf je Monat", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Plan, Ist/Forecast; Fehlerbalken oder Linie: Vorjahr", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe: Monat > Stichtag)",
        hinweis: "Die Schemazeile der Matrix filtert das Diagramm per Kreuzfilterung; ohne Auswahl zeigt ein Measure die Gesamtleistung." },
      { id: "E", ziel: "v-kum", anker: "links", versatz: [286, 0], titel: "Verlauf kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Plan kumuliert, Ist/Forecast kumuliert (TOTALYTD); Vorjahr kumuliert als Linie", format: "wie D; Y-Achse ab 0, Achse und Gitternetz aus, Datenbeschriftung nur Stichmonat und Dezember" },
    ],
    theme: DK.thema(),
    csv: { name: "erfolgsanalyse_daten.csv", text: () => {
      const name = { hr: "Ist/Forecast 2027", plan: "Plan 2027", vj: "Ist 2026" };
      const z = ["Szenario;Jahr;Monat;Art;Business_Unit;" + SCHEMA.map(s => s.label.replace(/ /g, "_") + "_TEUR").join(";")];
      ["hr", "plan", "vj"].forEach(sz => { for (let i = 0; i < 12; i++) BU.forEach((b, bi) => {
        const art = sz === "hr" ? (i <= IST_BIS ? "Ist" : "Forecast") : sz === "plan" ? "Plan" : "Ist";
        z.push([name[sz], sz === "vj" ? 2026 : 2027, i + 1, art, b, ...SCHEMA.map(s => String(W[sz][bi][s.j][i]).replace(".", ","))].join(";"));
      }); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const z = schema(), q = quoten(), rm = reihen(false), rk = reihen(true), zl = zeile();
      return [
        { titel: `Deckungsbeitragsrechnung ${zeitraum()} (Mio. €) – ${buName()}`, kopf: ["Zeile", "Vorjahr", "Plan", "Ist", "ΔVJ", "ΔPL", "ΔPL %", "% GL"],
          zeilen: z.map(r => [r.voll, mi(r.werte.vj), mi(r.werte.plan), mi(r.werte.ist), dm(r.werte.dvj), dm(r.werte.dpl),
                              r.werte.dplp == null ? "–" : delta(r.werte.dplp, 1), r.werte.ant == null ? "–" : zahl(r.werte.ant, 1)]) },
        { titel: "Deckungsbeitragsquoten (% der Gesamtleistung)", kopf: ["Quote", "Ist", "Plan", "Vorjahr", "ΔPL"],
          zeilen: q.map(x => [x.label, x.fmt(x.ist), x.fmt(x.plan), x.fmt(x.vj), x.dfmt(x.ist - x.plan)]) },
        { titel: `${zl.label} 2027 je Monat und kumuliert (Mio. €)`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr", "Ist/FC kum.", "Plan kum.", "Vorjahr kum."],
          zeilen: LH.MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), mi(rm.hr[i]), mi(rm.plan[i]), mi(rm.vj[i]), mi(rk.hr[i]), mi(rk.plan[i]), mi(rk.vj[i])]) },
      ];
    },
  });
  zeichnen();
})();
