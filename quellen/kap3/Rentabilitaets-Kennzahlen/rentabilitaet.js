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
/* Abb. 3.82 „Rentabilitäts-Kennzahlen“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px, Cockpit Leitung operativ.
   Links die drei Rentabilitäten (ROI, Eigenkapital-, Gesamtkapitalrentabilität) über 2024–2027 mit Plan 2027, rechts
   die Ergebnisrechnung vom EBITDA zum Jahresüberschuss als Tabelle (Jahre, Plan 2027, Abweichung nach Wirkung) und
   darunter EBITDA, EBIT und Jahresüberschuss als Säulen mit Plan. Daten: rentabilitaet.json (daten_rentabilitaet.py,
   kennzahlen() und GuV des Cockpit-Basismodells). Datenschnitt Zeitraum: Januar–Juni (Ist, annualisiert) oder
   Gesamtjahr (2027 = Hochrechnung). Klick auf ein Jahr hebt es in allen Diagrammen hervor, Klick auf eine Zeile
   hebt sie hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, wirkung } = DK;
  const J = DATA.jahre, N = J.length, STICH = N - 1;
  const S = { per: "h1", jahr: null, zeile: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.jahr != null || S.zeile != null)) { S.jahr = S.zeile = null; zeichnen(); } });
  const waehlen = (feld, key) => { S[feld] = S[feld] === key ? null : key; zeichnen(); };
  const X = () => DATA[S.per];
  const QUOTEN = [
    { key: "roi", name: "ROI", formel: "Betriebsergebnis / Ø betriebsnotwendiges Vermögen" },
    { key: "eigenkapitalrentabilitaet", name: "Eigenkapitalrentabilität", formel: "Jahresüberschuss / Ø Eigenkapital" },
    { key: "gesamtkapitalrentabilitaet", name: "Gesamtkapitalrentabilität", formel: "(Jahresüberschuss + Zinsaufwand) / Ø Gesamtkapital" },
  ];
  const ZEILEN = [
    { key: "ebitda", label: "EBITDA", art: "s", richtung: 1 },
    { key: "abschreibungen", label: "Abschreibungen", art: "p", richtung: -1 },
    { key: "ebit", label: "EBIT (Betriebsergebnis)", art: "s", richtung: 1 },
    { key: "finanzergebnis", label: "Finanzergebnis", art: "p", richtung: 1 },
    { key: "ergebnis_vor_steuern", label: "Ergebnis vor Steuern", art: "s", richtung: 1 },
    { key: "steuern", label: "Steuern", art: "p", richtung: -1 },
    { key: "jahresueberschuss", label: "Jahresüberschuss", art: "s", richtung: 1, letzte: true },
  ];
  const SAEULEN = ["ebitda", "ebit", "jahresueberschuss"];
  const pc = v => zahl(v * 100, 1), mi = v => zahl(v / 1000, 1), dm = v => delta(v / 1000, 1);
  const art = () => J.map((_, i) => (S.per === "jahr" && i === STICH ? "fc" : "ist"));
  const perName = () => (S.per === "h1" ? "Januar–Juni" : "Gesamtjahr");
  const jahrName = i => (S.per === "jahr" && i === STICH ? `${J[i]} (Hochrechnung)` : `${S.per === "h1" ? "Januar–Juni " : ""}${J[i]}`);

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "fc", "gut", "schlecht"], untertitel: "Unternehmen · Januar–Juni, annualisiert" });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["h1", "Januar–Juni"], ["jahr", "Gesamtjahr"]], wert: S.per,
    onChange: w => { S.per = w; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Geltung");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Unternehmen (Bilanzkennzahlen ohne Business-Unit-Bezug) · 2027 Gesamtjahr = Ist + Forecast");
  const LB = 380, TX = 16 + LB + 24, TB = 1008 - TX;
  const bQ = DK.box("v-quoten", 16, 130, LB, 512);
  el("div", { class: "rh-vlinie", style: `left:${16 + LB + 12}px;top:130px;height:512px` }, document.getElementById("seite"));
  const bT = DK.box("v-ergebnis", TX, 130, TB, 262);
  DK.haarlinie(399, TX, 16);
  const bS = DK.box("v-saeulen", TX, 407, TB, 235);

  /* ---------- Rentabilitäten ---------- */
  function quoten(v) {
    const x = X(), H = v.hoehe, h = Math.floor(H / 3);
    const svg = sv("svg", { width: v.breite, height: H, role: "img", "aria-label": "Rentabilitäten 2024 bis 2027" }, v.flaeche);
    QUOTEN.forEach((q, k) => {
      const y = k * h, ist = x.ist[q.key], plan = x.plan[q.key], i = S.jahr ?? STICH;
      const g = sv("g", { id: "q-" + q.key }, svg);
      sv("text", { x: 0, y: y + 14, style: "font-weight:bold" }, g, q.name);
      sv("text", { x: 0, y: y + 44, style: "font-weight:bold;font-size:26px" }, g, pc(ist[i]) + NBSP + "%");
      const ref = i === STICH ? plan[i] : (i > 0 ? ist[i - 1] : null), d = ref == null ? null : (ist[i] - ref) * 100;
      const t = sv("text", { x: 0, y: y + 64, class: "muted" }, g, (i === STICH ? "ΔPL " : "ΔVJ "));
      sv("tspan", { style: `font-weight:bold;fill:${d == null ? "var(--text)" : LH.farbe(wirkung(d, 1, 1))}` }, t, d == null ? "–" : delta(d, 1, NBSP + "%-Pkt."));
      if (i === STICH) sv("text", { x: 0, y: y + 82, class: "muted" }, g, `Plan ${pc(plan[i])}${NBSP}%`);
      LH.jahre(svg, { x: 150, y: y + 4, breite: v.breite - 150, hoehe: h - 22, werte: ist.map(w => w * 100), plan: plan.map(w => (w == null ? null : w * 100)),
        art: art(), jahre: J, fmt: w => zahl(w, 1), auswahl: S.jahr, stich: STICH, onClick: j => waehlen("jahr", j), id: "qs-" + q.key,
        tooltip: j => [`${q.name}, ${jahrName(j)}`, q.formel + (S.per === "h1" ? " (annualisiert)" : ""),
          `${pc(ist[j])} %` + (plan[j] != null ? ` · Plan ${pc(plan[j])} % · ΔPL ${delta((ist[j] - plan[j]) * 100, 1)} %-Pkt.` : " · Plan nicht geführt (Planbilanz ab 2027)"),
          j > 0 ? `ΔVJ ${delta((ist[j] - ist[j - 1]) * 100, 1)} %-Pkt.` : "", "Klick hebt das Jahr hervor"] });
      if (k > 0) sv("line", { x1: 0, x2: v.breite, y1: y - 8.5, y2: y - 8.5, stroke: "#EFEFEF", "stroke-width": 1 }, svg);
    });
  }
  function botschaftQ() {
    const x = X(), r = x.ist.roi, p = x.plan.roi[STICH], i = S.jahr;
    if (i != null && i !== STICH) return LH.passt([`${jahrName(i)}: ROI ${pc(r[i])} %, Eigenkapitalrentabilität ${pc(x.ist.eigenkapitalrentabilitaet[i])} %`, `${J[i]}: ROI ${pc(r[i])} %`], LB);
    return LH.passt([`ROI 2027 ${pc(r[STICH])} % statt ${pc(p)} % Plan – halb so hoch wie ${J[STICH - 1]}`, `ROI ${pc(r[STICH])} % statt ${pc(p)} % im Plan`]
      .filter((t, k) => k > 0 || r[STICH] < 0.6 * r[STICH - 1]), LB);
  }

  /* ---------- Ergebnisrechnung ---------- */
  function zeilen() {
    const x = X();
    return ZEILEN.map(z => {
      const ist = x.ist[z.key], plan = x.plan[z.key][STICH], w = { plan, dpl: (ist[STICH] - plan) / 1000,
        dplp: plan && ist[STICH] * plan > 0 ? (ist[STICH] - plan) / Math.abs(plan) * 100 : null };
      J.forEach((_, i) => { w["j" + i] = ist[i]; });
      return { ...z, werte: w, ist, planReihe: x.plan[z.key] };
    });
  }
  function botschaftT(z) {
    const k = Object.fromEntries(z.map(r => [r.key, r]));
    if (S.zeile) { const r = k[S.zeile];
      return LH.passt([`${r.label} 2027: ${mi(r.ist[STICH])} Mio. €, ${delta(r.werte.dpl, 1)} zum Plan und ${dm(r.ist[STICH] - r.ist[STICH - 1])} zum Vorjahr`], TB); }
    const j = k.jahresueberschuss, e = k.ebit;
    return LH.passt([`Jahresüberschuss 2027 ${mi(j.ist[STICH])} statt ${mi(j.werte.plan)} Mio. € Plan – die Lücke entsteht im EBIT (${delta(e.werte.dpl, 1)}), nicht im Finanzergebnis`,
                     `Jahresüberschuss 2027 ${mi(j.ist[STICH])} statt ${mi(j.werte.plan)} Mio. € Plan – EBIT ${delta(e.werte.dpl, 1)}`], TB);
  }
  function saeulen(v, z) {
    const b = Math.floor(v.breite / 3), svg = sv("svg", { width: v.breite, height: v.hoehe, role: "img", "aria-label": "EBITDA, EBIT und Jahresüberschuss 2024 bis 2027" }, v.flaeche);
    SAEULEN.forEach((key, k) => {
      const r = z.find(q => q.key === key), x0 = k * b;
      sv("text", { x: x0, y: 14, style: "font-weight:bold" }, svg, key === "ebit" ? "EBIT" : r.label);
      LH.jahre(svg, { x: x0, y: 20, breite: b - 22, hoehe: v.hoehe - 20, werte: r.ist.map(w => w / 1000), plan: r.planReihe.map(w => w / 1000),
        art: art(), jahre: J, fmt: w => zahl(w, 1), auswahl: S.jahr, stich: STICH, onClick: j => waehlen("jahr", j), id: "es-" + key,
        tooltip: j => [`${r.label}, ${jahrName(j)}`, `${mi(r.ist[j])} Mio. € · Plan ${mi(r.planReihe[j])} · ΔPL ${dm(r.ist[j] - r.planReihe[j])}`,
          j > 0 ? `ΔVJ ${dm(r.ist[j] - r.ist[j - 1])}` : "", "Klick hebt das Jahr hervor"] });
    });
  }

  function zeichnen() {
    L.kopfNeu({ untertitel: `Unternehmen · ${S.per === "h1" ? "Januar–Juni, Rentabilitäten annualisiert" : "Gesamtjahr, 2027 Hochrechnung"}` });
    let v = DK.visual(bQ, { titel: `Rentabilität ${J[0]}–${J[STICH]}`, einheit: "%", botschaft: botschaftQ() });
    quoten(v);
    const z = zeilen(), kopf27 = S.per === "jahr" ? "HR 2027" : "2027";
    v = DK.visual(bT, { titel: `Ergebnisrechnung ${perName()}`, einheit: "Mio. €", botschaft: botschaftT(z) });
    LH.tabelle(v.flaeche, { breite: TB, zeilenhoehe: 23, auswahl: S.zeile, onClick: k => waehlen("zeile", k), zeilen: z,
      spalten: [{ key: "label", titel: "Mio. €", breite: TB - 3 * 50 - 62 - 54 - 120, typ: "label", id: "sp-pos" },
        ...J.slice(0, STICH).map((j, i) => ({ key: "j" + i, titel: String(j), breite: 50, typ: "zahl", fmt: mi })),
        { key: "j" + STICH, titel: kopf27, breite: 62, typ: "zahl", fmt: mi, marker: S.per === "jahr" ? "fc" : "ist", id: "sp-ist" },
        { key: "plan", titel: "Plan", breite: 54, typ: "zahl", fmt: mi, marker: "plan" },
        { key: "dpl", titel: "ΔPL", breite: 120, typ: "delta", fmt: w => delta(w, 1), nk: 1, id: "sp-dpl" }],
      tooltip: r => [`${r.label}, ${perName()}, Mio. €`, J.map((j, i) => `${j}: ${mi(r.ist[i])}`).join(" · "), `Plan 2027 ${mi(r.werte.plan)} · ΔPL ${delta(r.werte.dpl, 1)}`,
        r.key === "ebit" ? "EBIT = Betriebsergebnis der Erfolgsanalyse" : r.key === "steuern" ? "Ertragsteuern und sonstige Steuern" : "", "Klick hebt hervor"] });
    v = DK.visual(bS, { titel: `Ergebnisgrößen ${J[0]}–${J[STICH]}`, einheit: "Mio. €",
      botschaft: (() => { const e = z.find(r => r.key === "ebitda"), i = S.jahr ?? STICH;
        return LH.passt([`${jahrName(i)}: EBITDA ${mi(e.ist[i])} Mio. € – Plan ${mi(e.planReihe[i])}${i > 0 ? `, Vorjahr ${mi(e.ist[i - 1])}` : ""}`, `EBITDA ${mi(e.ist[i])}, Plan ${mi(e.planReihe[i])}`], TB); })() });
    saeulen(v, z);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-quoten", anker: "links", versatz: [LB + 4, 20], regel: "SAY – Botschaft vermitteln", titel: "Aussage je Visual",
        text: "Jedes Visual sagt, was die Zahlen bedeuten: Der ROI liegt 2027 bei 10,5 % statt 25,5 % – und die Lücke entsteht im EBIT, nicht im Finanzergebnis. Die Sätze werden aus den Daten berechnet. Das Original hatte neun Diagrammtitel ohne Aussage." },
      { nr: 2, ziel: "v-ergebnis", anker: "links", versatz: [TB + 4, 20], regel: "CONDENSE – Rechenweg zeigen", titel: "Vom EBITDA zum Jahresüberschuss",
        text: "EBITDA, EBIT, Finanzergebnis und Jahresüberschuss stehen als Rechnung untereinander. Das Original verteilte sie auf zwei Spalten („GuV-Analyse“, „Erfolgs-Analyse“) mit je drei Einzeldiagrammen, deren Zahlen nicht zueinander passten (EBIT 229, Betriebsergebnis 22 Mio. €)." },
      { nr: 3, ziel: "qs-roi", anker: "links", versatz: [40, 14], regel: "UNIFY – Semantische Notation", titel: "Ist, Plan, Hochrechnung",
        text: "Ist anthrazit, Plan als Rahmen links daneben, die Hochrechnung 2027 (Gesamtjahr) grau. Das Original zeichnete den Plan als blaue Linie über die Säulen und das laufende Jahr gelb. Für die Rentabilitäten gibt es einen Plan erst ab 2027 (Planbilanz)." },
      { nr: 4, ziel: "es-ebitda", anker: "links", versatz: [60, 30], regel: "CHECK – Visuelle Integrität", titel: "Achsen ab null",
        text: "Alle Säulen beginnen bei null. Im Original begannen die Achsen von Finanzergebnis (120) und betriebsfremdem Ergebnis (44) weit über null – 53 und 56 wirkten wie eins zu zwei. Jedes Diagramm hat seinen eigenen Maßstab, die Werte stehen an den Säulen." },
      { nr: 5, ziel: "sp-dpl", versatz: [0, -2], regel: "EXPRESS – Abweichung zeigen", titel: "ΔPL nach Wirkung",
        text: "Die Abweichung des Jahres 2027 zum Plan steht als Zahl und Balken: Rot ist ungünstig, Blaugrün günstig – bei Abschreibungen und Steuern ist ein geringerer Wert günstig." },
      { nr: 6, ziel: "q-eigenkapitalrentabilitaet", anker: "links", versatz: [138, -6], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Achsen und Legenden",
        text: "Wertachsen, Gitternetz, Diagrammrahmen und neun gleiche Legenden entfallen; die Legende steht einmal im Kopf. Die Kennzahl des Stichjahres steht groß neben dem Verlauf, mit Abweichung in Prozentpunkten." },
      { nr: 7, ziel: "filter", versatz: [-760, 2], regel: "STRUCTURE – Vergleichbares vergleichen", titel: "Zeitraum wählen",
        text: "Januar–Juni vergleicht gleiche Halbjahre (Rentabilitäten annualisiert, ROI 10,5 % wie im Start-Cockpit), Gesamtjahr zeigt 2027 als Hochrechnung aus Ist und Forecast. Das Original stellte den Halbjahreswert 2025 neben volle Vorjahre. Der Filter Business Unit entfällt: Bilanzkennzahlen gibt es nur für das Unternehmen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Kennzahlen 19,5 pt. Datenmodell: Tabelle Kennzahlen (Zeitraum, Jahr, Szenario, Rentabilitäten, Ergebnisgrößen) wie in der CSV-Datei; Zeilen der Ergebnisrechnung als Dimensionstabelle mit Reihenfolge und Wirkung.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-760, 2], titel: "Datenschnitt Zeitraum", visual: "Datenschnitt (Kachel, Einfachauswahl)", felder: "Zeitraum (Januar–Juni, Gesamtjahr)" },
      { id: "B", ziel: "q-roi", anker: "links", versatz: [138, -6], titel: "Kennzahl des Stichjahres", visual: "Karte (neu) mit Referenzbeschriftung (3×)",
        felder: "ROI, Eigenkapital-, Gesamtkapitalrentabilität 2027; Referenz: ΔPL in %-Pkt. und Plan", format: "Wert 19,5 pt fett; ΔPL bedingt #00806B / #C62828" },
      { id: "C", ziel: "qs-roi", anker: "links", versatz: [40, 14], titel: "Verlauf der Rentabilität", visual: "Gruppiertes Säulendiagramm (3×)",
        felder: "X: Jahr; Werte: Plan, Ist", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Hochrechnung #8F8F8F (bedingte Farbe); Achse ab 0, Y-Achse und Gitternetz aus, Datenbeschriftung ein" },
      { id: "D", ziel: "v-ergebnis", anker: "links", versatz: [TB + 4, 20], titel: "Ergebnisrechnung", visual: "Matrix",
        felder: "Zeilen: Position; Spalten: Jahr (Ist), dazu Measures Plan 2027, ΔPL, ΔPL %", format: "ΔPL mit Datenbalken; Schriftfarbe über Measure Wirkung; Zwischensummen fett" },
      { id: "E", ziel: "es-ebitda", anker: "links", versatz: [60, 30], titel: "Ergebnisgrößen", visual: "Gruppiertes Säulendiagramm (3×)",
        felder: "X: Jahr; Werte: Plan, Ist (EBITDA, EBIT, Jahresüberschuss)", format: "wie C" },
    ],
    theme: DK.thema(),
    csv: { name: "rentabilitaet_daten.csv", text: () => {
      const d = v => (v == null ? "" : String(v).replace(".", ","));
      const z = ["Zeitraum;Jahr;Szenario;ROI;Eigenkapitalrentabilitaet;Gesamtkapitalrentabilitaet;EBITDA_TEUR;Abschreibungen_TEUR;EBIT_TEUR;Finanzergebnis_TEUR;Ergebnis_vor_Steuern_TEUR;Steuern_TEUR;Jahresueberschuss_TEUR"];
      [["h1", "Januar–Juni"], ["jahr", "Gesamtjahr"]].forEach(([p, name]) => J.forEach((j, i) => ["ist", "plan"].forEach(sz => {
        const a = sz === "plan" ? "Plan" : (p === "jahr" && i === STICH ? "Hochrechnung" : "Ist");
        z.push([name, j, a, ...[...DATA.quoten, ...DATA.ergebnis].map(f => d(DATA[p][sz][f][i]))].join(";"));
      })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const x = X(), z = zeilen();
      return [
        { titel: `Rentabilität ${perName()} (%)`, kopf: ["Kennzahl", ...J.map(String), "Plan 2027", "ΔPL %-Pkt."],
          zeilen: QUOTEN.map(q => [q.name, ...x.ist[q.key].map(pc), pc(x.plan[q.key][STICH]), delta((x.ist[q.key][STICH] - x.plan[q.key][STICH]) * 100, 1)]) },
        { titel: `Ergebnisrechnung ${perName()} (Mio. €)`, kopf: ["Position", ...J.map(String), "Plan 2027", "ΔPL"],
          zeilen: z.map(r => [r.label, ...r.ist.map(mi), mi(r.werte.plan), delta(r.werte.dpl, 1)]) },
        { titel: `Plan ${perName()} (Mio. €)`, kopf: ["Position", ...J.map(String)], zeilen: z.map(r => [r.label, ...r.planReihe.map(mi)]) },
      ];
    },
  });
  zeichnen();
})();
