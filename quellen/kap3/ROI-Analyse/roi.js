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
/* Abb. 3.83 „ROI-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px, Cockpit Leitung operativ.
   Kennzahlenbaum nach Du Pont in der Bildsprache von Abb. 5.50: ROI = Umsatzrendite × Kapitalumschlag,
   Umsatzrendite = Betriebsergebnis ÷ Umsatz, Betriebsergebnis = DB I − Fixkosten, Kapitalumschlag = Umsatz ÷
   betriebsnotwendiges Vermögen, Vermögen = Umlauf- + Anlagevermögen. Jeder Knoten zeigt den Wert 2027, die
   Abweichung zum Plan nach Wirkung und die Jahre 2024–2027 als Mini-Säulen (Plan 2027 als Rahmen).
   Daten: roi.json (daten_roi.py) – nur die Blätter; alle Knoten rechnet die Seite. Datenschnitt Zeitraum
   (Januar–Juni annualisiert oder Gesamtjahr mit Hochrechnung 2027). Klick auf eine Säule wählt das Jahr für den
   ganzen Baum, Klick auf einen Knoten klappt seine Äste ein und aus, Esc kehrt zu 2027 zurück. */
(() => {
  "use strict";
  const { zahl, delta, wirkung, NBSP, sv, el, tw } = DK;
  const J = DATA.jahre, N = J.length, STICH = N - 1;
  const S = { per: "h1", jahr: null, zu: new Set() };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.jahr != null) { S.jahr = null; zeichnen(); } });
  const jahr = () => (S.jahr == null ? STICH : S.jahr);

  /* ---------- Knoten aus den Blättern ---------- */
  function rechnen(x, n) {                                  // x: {umsatz, db1, fix, av, uv} in Tsd. €
    const be = x.db1 - x.fix, bnv = x.av + x.uv, ros = be / x.umsatz * 100, ku = x.umsatz * 12 / n / bnv;
    return { roi: ros * ku, ros, ku, be: be / 1000, umsatz1: x.umsatz / 1000, umsatz2: x.umsatz / 1000, db1: x.db1 / 1000, fix: x.fix / 1000,
             bnv: bnv / 1000, uv: x.uv / 1000, av: x.av / 1000 };
  }
  function werte() {
    const d = DATA[S.per], ist = J.map((_, i) => rechnen(Object.fromEntries(Object.entries(d.ist).map(([k, v]) => [k, v[i]])), d.monate));
    return { ist, plan: rechnen(d.plan, d.monate) };
  }
  const K = {
    roi: { name: "ROI", einheit: "%", nk: 1, richtung: 1, de: NBSP + "%-Pkt.", kinder: ["ros", "ku"], op: "×", erkl: "Umsatzrendite × Kapitalumschlag" },
    ros: { name: "Umsatzrendite", einheit: "%", nk: 1, richtung: 1, de: NBSP + "%-Pkt.", kinder: ["be", "umsatz1"], op: "÷", erkl: "Betriebsergebnis ÷ Umsatz" },
    ku: { name: "Kapitalumschlag", einheit: "", nk: 2, richtung: 1, de: "", kinder: ["umsatz2", "bnv"], op: "÷", erkl: "Umsatz (auf das Jahr gerechnet) ÷ Ø betriebsnotwendiges Vermögen" },
    be: { name: "Betriebsergebnis", einheit: "Mio. €", nk: 1, richtung: 1, de: "", kinder: ["db1", "fix"], op: "−", erkl: "DB I − Fixkosten" },
    umsatz1: { name: "Umsatz", einheit: "Mio. €", nk: 1, richtung: 1, de: "", erkl: "Fakturierter Umsatz nach Rabatten (auch unter Kapitalumschlag)" },
    umsatz2: { name: "Umsatz", einheit: "Mio. €", nk: 1, richtung: 1, de: "", erkl: "Fakturierter Umsatz nach Rabatten (auch unter Umsatzrendite)" },
    bnv: { name: "Betr. Vermögen", einheit: "Mio. €", nk: 1, richtung: -1, de: "", kinder: ["uv", "av"], op: "+", erkl: "Ø betriebsnotwendiges Vermögen = Umlauf- + Anlagevermögen; ein Anstieg senkt den Kapitalumschlag" },
    db1: { name: "DB I", einheit: "Mio. €", nk: 1, richtung: 1, de: "", erkl: "Gesamtleistung − variable Kosten" },
    fix: { name: "Fixkosten", einheit: "Mio. €", nk: 1, richtung: -1, de: "", erkl: "Gemeinkosten und zentrale Kosten abzüglich sonstiger Erträge (DB I − Betriebsergebnis)" },
    uv: { name: "Umlaufvermögen", einheit: "Mio. €", nk: 1, richtung: -1, de: "", erkl: "Betriebsnotwendig: Ø Vorräte + Forderungen aus Lieferungen und Leistungen" },
    av: { name: "Anlagevermögen", einheit: "Mio. €", nk: 1, richtung: -1, de: "", erkl: "Betriebsnotwendig: Ø immaterielle Vermögensgegenstände + Sachanlagen" },
  };
  const ELTERN = {};
  Object.entries(K).forEach(([id, k]) => (k.kinder || []).forEach(c => { ELTERN[c] = id; }));
  const sichtbar = id => { for (let p = ELTERN[id]; p; p = ELTERN[p]) if (S.zu.has(p)) return false; return true; };

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "fc", "gut", "schlecht"], untertitel: "Unternehmen · Januar–Juni 2027, annualisiert" });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["h1", "Januar–Juni"], ["jahr", "Gesamtjahr"]], wert: S.per,
    onChange: w => { S.per = w; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Lesehilfe");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Knoten: Wert der Periode, darunter Abweichung zum Plan (Stichjahr 2027) bzw. zum Vorjahr; Säulen 2024–2027");
  const bV = DK.box("v-baum", 16, 130, 992, 512);
  el("style", {}, document.head, `#v-baum .kb-knoten { cursor: pointer; } #v-baum .kb-knoten:hover > rect.kb-flaeche { fill: #EFEFEF; }`);
  const NB = 204, NH = 68, X = [0, 262, 525, 788], SLOT = 77;
  const ys = s => s * SLOT;
  const LAGE = { db1: [3, ys(0)], fix: [3, ys(1)], uv: [3, ys(4)], av: [3, ys(5)], be: [2, ys(0.5)], umsatz1: [2, ys(2)], umsatz2: [2, ys(3)], bnv: [2, ys(4.5)],
                 ros: [1, ys(1.25)], ku: [1, ys(3.75)], roi: [0, ys(2.5)] };
  const mitte = id => LAGE[id][1] + NH / 2;
  const artJ = () => J.map((_, i) => (S.per === "jahr" && i === STICH ? "fc" : "ist"));
  const jahrName = i => (S.per === "jahr" && i === STICH ? `${J[i]} (Hochrechnung)` : `${S.per === "h1" ? "Januar–Juni " : ""}${J[i]}`);
  const fmt = (k, v) => zahl(v, k.nk) + (k.einheit === "%" ? NBSP + "%" : "");

  function knoten(svg, id, w) {
    const k = K[id], [sp, y] = LAGE[id], x = X[sp], i = jahr();
    const g = sv("g", { id: "kn-" + id }, svg);
    const kn = sv("g", { class: k.kinder ? "kb-knoten" : "", id: "kopf-" + id }, g);
    sv("rect", { class: "kb-flaeche", x, y, width: NB, height: NH, fill: "#F6F6F6" }, kn);
    const t = sv("text", { x: x + 8, y: y + 16, style: "font-weight:bold" }, kn, k.name);
    if (k.einheit) { t.appendChild(document.createTextNode(", ")); sv("tspan", { class: "muted", style: "font-weight:normal" }, t, k.einheit); }
    const v = w.ist[i][id], ref = i === STICH ? w.plan[id] : (i > 0 ? w.ist[i - 1][id] : null), d = ref == null ? null : v - ref;
    sv("text", { x: x + 8, y: y + 41, style: "font-weight:bold;font-size:22px" }, kn, zahl(v, k.nk));
    const kl = d == null ? "neutral" : wirkung(d, k.richtung, k.nk);
    sv("text", { x: x + 8, y: y + 60, style: `font-weight:bold;fill:${LH.farbe(kl)}` }, kn, d == null ? "–" : delta(d, k.nk, k.de));
    if (tw(k.name + (k.einheit ? ", " + k.einheit : ""), 14, true) > NB - 12) console.error("Knoten: Titel zu lang: " + k.name);
    const hit = sv("rect", { x, y, width: 104, height: NH, fill: "transparent" }, kn);
    if (k.kinder && !DK.PRINT) {
      const kx = x + NB, ky = y + NH / 2;
      sv("circle", { cx: kx, cy: ky, r: 8, fill: "#FFFFFF", stroke: "#3A3F44", "stroke-width": 1 }, kn);
      sv("line", { x1: kx - 4, x2: kx + 4, y1: ky, y2: ky, stroke: "#3A3F44", "stroke-width": 1.5 }, kn);
      if (S.zu.has(id)) sv("line", { x1: kx, x2: kx, y1: ky - 4, y2: ky + 4, stroke: "#3A3F44", "stroke-width": 1.5 }, kn);
    }
    if (k.kinder) kn.addEventListener("click", () => { if (S.zu.has(id)) S.zu.delete(id); else S.zu.add(id); zeichnen(); });
    RAHMEN.tooltip(hit, () => [`${k.name}${k.einheit ? ", " + k.einheit : ""} – ${jahrName(i)}`, k.erkl,
      `${fmt(k, v)} · Plan 2027 ${fmt(k, w.plan[id])}` + (i > 0 ? ` · Vorjahr ${fmt(k, w.ist[i - 1][id])}` : ""),
      d == null ? "" : `${i === STICH ? "ΔPL" : "ΔVJ"} ${delta(d, k.nk, k.de)}` + (k.richtung < 0 ? " (Anstieg ungünstig)" : ""),
      k.kinder ? (S.zu.has(id) ? "Klick klappt die Äste aus" : "Klick klappt die Äste ein") : ""]);
    LH.jahre(g, { x: x + 106, y: y + 20, breite: NB - 112, hoehe: NH - 22, werte: w.ist.map(r => r[id]), plan: J.map((_, j) => (j === STICH ? w.plan[id] : null)),
      art: artJ(), jahre: J, auswahl: S.jahr, stich: STICH, onClick: j => { S.jahr = S.jahr === j ? null : j; zeichnen(); },
      tooltip: j => [`${k.name} · ${jahrName(j)}`, fmt(k, w.ist[j][id]) + (k.einheit === "Mio. €" ? " Mio. €" : ""), j === STICH ? `Plan ${fmt(k, w.plan[id])}` : "",
        j > 0 ? `ΔVJ ${delta(w.ist[j][id] - w.ist[j - 1][id], k.nk, k.de)}` : "", "Klick wählt das Jahr für den ganzen Baum"] });
  }
  function verbindung(svg, id) {
    const k = K[id], sp = LAGE[id][0], xa = X[sp] + NB + 8, xm = (X[sp] + NB + X[sp + 1]) / 2, xe = X[sp + 1];
    const yy = k.kinder.map(mitte), g = sv("g", { id: "vb-" + id }, svg), st = { stroke: "#6E747A", "stroke-width": 1.5, fill: "none" };
    sv("path", { d: `M${xa},${mitte(id)} H${xm}`, ...st }, g);
    sv("path", { d: `M${xm},${yy[0]} V${yy[1]}`, ...st }, g);
    yy.forEach(y => sv("path", { d: `M${xm},${y} H${xe}`, ...st }, g));
    sv("circle", { cx: xm, cy: mitte(id), r: 10, fill: "#FFFFFF", stroke: "#6E747A", "stroke-width": 1.5 }, g);
    sv("text", { x: xm, y: mitte(id), dy: "0.35em", "text-anchor": "middle", style: "font-weight:bold" }, g, k.op);
  }
  function botschaft(w) {
    const i = jahr(), a = w.ist[i], pz = (x, y) => delta((x / y - 1) * 100, 1, NBSP + "%");
    if (i !== STICH) {
      if (i === 0) return `${jahrName(i)}: ROI ${zahl(a.roi, 1)} % = Umsatzrendite ${zahl(a.ros, 1)} % × Kapitalumschlag ${zahl(a.ku, 2)}`;
      const b = w.ist[i - 1];
      return LH.passt([`${jahrName(i)}: ROI ${zahl(a.roi, 1)} % (${delta(a.roi - b.roi, 1)} %-Pkt. zum Vorjahr) = Umsatzrendite ${zahl(a.ros, 1)} % × Kapitalumschlag ${zahl(a.ku, 2)}`], 992);
    }
    const p = w.plan;
    return LH.passt([
      `ROI ${zahl(a.roi, 1)} % statt ${zahl(p.roi, 1)} % Plan: Umsatzrendite ${zahl(a.ros, 1)} statt ${zahl(p.ros, 1)} % (DB I ${delta(a.db1 - p.db1, 1)} Mio. €), Kapitalumschlag ${zahl(a.ku, 2)} statt ${zahl(p.ku, 2)} (Umlaufvermögen ${pz(a.uv, p.uv)})`,
      `ROI ${zahl(a.roi, 1)} % statt ${zahl(p.roi, 1)} % Plan: Umsatzrendite ${zahl(a.ros, 1)} statt ${zahl(p.ros, 1)} %, Kapitalumschlag ${zahl(a.ku, 2)} statt ${zahl(p.ku, 2)}`], 992);
  }
  const REIHE = ["roi", "ros", "ku", "be", "umsatz1", "umsatz2", "bnv", "db1", "fix", "uv", "av"];
  function zeichnen() {
    L.kopfNeu({ untertitel: `Unternehmen · ${S.per === "h1" ? "Januar–Juni, annualisiert" : "Gesamtjahr, 2027 Hochrechnung"}` });
    const w = werte();
    const v = DK.visual(bV, { titel: `ROI-Kennzahlenbaum ${S.per === "h1" ? "Januar–Juni" : "Gesamtjahr"} ${J[jahr()]}`, einheit: "Abweichung zum " + (jahr() === STICH ? "Plan" : "Vorjahr"), botschaft: botschaft(w) });
    const svg = sv("svg", { width: v.breite, height: v.hoehe, role: "img", "aria-label": "ROI-Kennzahlenbaum nach Du Pont" }, v.flaeche);
    REIHE.filter(id => K[id].kinder && sichtbar(id) && !S.zu.has(id)).forEach(id => verbindung(svg, id));
    REIHE.filter(sichtbar).forEach(id => knoten(svg, id, w));
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-baum", anker: "links", versatz: [40, 60], regel: "SAY – Botschaft vermitteln", titel: "Aussage zum Stichjahr",
        text: "Der Satz unter dem Titel führt durch den Baum: ROI 10,5 % statt 25,5 %, weil die Umsatzrendite einbricht (DB I unter Plan) und der Kapitalumschlag sinkt (Umlaufvermögen über Plan). Das Original zeigte elf Diagramme ohne Aussage." },
      { nr: 2, ziel: "vb-roi", anker: "links", versatz: [44, 208], regel: "STRUCTURE – Rechenweg zeigen", titel: "Baum mit Rechenzeichen",
        text: "Die Verbindungen tragen die Rechenart in einem Kreis (×, ÷, −, +). Im Original standen „+“ und „−“ frei neben den Diagrammen – auch dort, wo multipliziert oder dividiert wird –, und zwei Linien liefen in ein gemeinsames Umsatzdiagramm. Der Umsatz steht jetzt unter beiden Ästen." },
      { nr: 3, ziel: "kopf-roi", anker: "links", versatz: [100, -10], regel: "EXPRESS – Vergleich mit Maß", titel: "Wert und Abweichung zum Plan",
        text: "Jeder Knoten nennt den Wert der Periode groß und darunter die Abweichung zum Plan, farbig nach Wirkung: Bei Fixkosten und Vermögen ist ein Anstieg ungünstig. Das Bullet-Chart „ROI % 10,5 %“ des Originals mit roter Linie geht im ROI-Knoten auf." },
      { nr: 4, ziel: "kn-uv", anker: "links", versatz: [210, 4], regel: "UNIFY – Semantische Notation", titel: "Ist, Plan, Hochrechnung",
        text: "Mini-Säulen 2024–2027 in Anthrazit, der Plan 2027 als Rahmen daneben, die Hochrechnung des Gesamtjahres grau – in allen elf Knoten gleich. Das Original nutzte eine blaue Planlinie und Gelb für das laufende Jahr." },
      { nr: 5, ziel: "kn-fix", anker: "links", versatz: [210, 4], regel: "CHECK – Visuelle Integrität", titel: "Eine Zahlenbasis, Achsen ab null",
        text: "Die Blätter kommen aus dem Cockpit-Modell (Umsatz 128,0, DB I 21,0 Mio. €), die Knoten sind daraus gerechnet. Im Original passten die Werte nicht zusammen (Umsatz 1.610 Mio. € bei 128 Mio. € im Start-Cockpit; 28,7 % × 0,4 ergibt nicht 10,5 %), und die Achsen begannen bei 1.450 oder 3.200." },
      { nr: 6, ziel: "kn-db1", anker: "links", versatz: [210, 4], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Achsen, Rahmen, Rollbalken",
        text: "Wertachsen, Gitternetz, Diagrammrahmen, elf Legenden und der Rollbalken am unteren Rand entfallen – der ganze Baum passt auf die Seite. Genaue Werte stehen im Tooltip und in „Werte als Tabelle“." },
      { nr: 7, ziel: "kopf-ku", anker: "links", versatz: [100, -10], regel: "CONDENSE – Bei Bedarf vertiefen", titel: "Jahr wählen, Äste klappen",
        text: "Ein Klick auf eine Säule wählt das Jahr für den ganzen Baum (dann Abweichung zum Vorjahr), ein Klick auf einen Knoten klappt seine Äste ein oder aus; Esc führt zurück zu 2027. Der Datenschnitt wechselt zwischen Januar–Juni (annualisiert) und Gesamtjahr." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Knotenwerte 16,5 pt. Datenmodell: Tabelle Kennzahlen (Zeitraum, Jahr, Szenario, Umsatz, DB I, Fixkosten, betriebsnotwendiges Anlage- und Umlaufvermögen) wie in der CSV-Datei. Der Analysebaum von Power BI zerlegt nur additiv; ein multiplikativer Kennzahlenbaum wird aus Karten, kleinen Säulendiagrammen und Linienformen zusammengesetzt.",
    nachbau: [
      { id: "A", ziel: "kopf-roi", anker: "links", versatz: [100, -10], titel: "Knotenwert", visual: "Karte (neu) mit Referenzbeschriftung (11×)",
        felder: "Betriebsergebnis = [DB I] − [Fixkosten]; Umsatzrendite = DIVIDE( [Betriebsergebnis]; [Umsatz] ); Kapitalumschlag = DIVIDE( [Umsatz] × 12 / [Monate]; [Vermögen] ); ROI = [Umsatzrendite] × [Kapitalumschlag]",
        format: "Wert 16,5 pt fett; Referenzbeschriftung ΔPL mit bedingter Farbe (#00806B / #C62828, bei Fixkosten und Vermögen umgekehrt); Hintergrund #F6F6F6" },
      { id: "B", ziel: "kn-db1", anker: "links", versatz: [210, 4], titel: "Zeitreihe je Knoten", visual: "Gruppiertes Säulendiagramm (11×)",
        felder: "X: Jahr; Werte: Plan, Ist", format: "Ist #3A3F44, Plan weiß mit Rahmen, Hochrechnung #8F8F8F; Achsen und Gitternetz aus, Start bei 0", hinweis: "Klick auf eine Säule filtert per Kreuzfilterung alle Karten auf dieses Jahr." },
      { id: "C", ziel: "vb-ros", anker: "links", versatz: [44, 92], titel: "Verbindungen und Rechenzeichen", visual: "Formen (Linie) und Textfeld", felder: "–", format: "Linien 1,5 pt #6E747A, Kreis mit Rechenzeichen 10,5 pt fett" },
      { id: "D", ziel: "filter", versatz: [-860, 2], titel: "Datenschnitt Zeitraum", visual: "Datenschnitt (Kachel, Einfachauswahl)", felder: "Zeitraum (Januar–Juni, Gesamtjahr)" },
    ],
    theme: DK.thema(),
    csv: { name: "roi_analyse_daten.csv", text: () => {
      const d = (v, nk) => v.toFixed(nk).replace(".", ",");
      const z = ["Zeitraum;Jahr;Szenario;Monate;Umsatz_TEUR;DB_I_TEUR;Fixkosten_TEUR;Betr_Anlagevermoegen_TEUR;Betr_Umlaufvermoegen_TEUR;Umsatzrendite_Prozent;Kapitalumschlag;ROI_Prozent"];
      [["h1", "Januar–Juni"], ["jahr", "Gesamtjahr"]].forEach(([p, name]) => {
        const x = DATA[p], zeile = (j, a, r) => { const k = rechnen(r, x.monate);
          z.push([name, j, a, x.monate, d(r.umsatz, 1), d(r.db1, 1), d(r.fix, 1), d(r.av, 1), d(r.uv, 1), d(k.ros, 2), d(k.ku, 3), d(k.roi, 2)].join(";")); };
        J.forEach((j, i) => zeile(j, p === "jahr" && i === STICH ? "Hochrechnung" : "Ist", Object.fromEntries(Object.entries(x.ist).map(([k, v]) => [k, v[i]]))));
        zeile(J[STICH], "Plan", x.plan);
      });
      return z.join("\r\n"); } },
    tabellen: () => {
      const w = werte(), ids = REIHE.filter(id => id !== "umsatz2");
      return [{ titel: `ROI-Kennzahlenbaum, ${S.per === "h1" ? "Januar–Juni (annualisiert)" : "Gesamtjahr"}`, kopf: ["Kennzahl", ...J.map(String), "Plan 2027", "ΔPL"],
        zeilen: ids.map(id => { const k = K[id]; return [k.name + (k.einheit ? ", " + k.einheit : ""), ...w.ist.map(r => zahl(r[id], k.nk)), zahl(w.plan[id], k.nk), delta(w.ist[STICH][id] - w.plan[id], k.nk)]; }) }];
    },
  });
  zeichnen();
})();
