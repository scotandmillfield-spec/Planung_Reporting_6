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
/* Abb. 3.81 „Spitzenkennzahlen im Start-Cockpit“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px, Cockpit Leitung
   operativ. Alternative Darstellung des Start-Cockpits (Abb. 3.80) als Kennzahlenkacheln: sechs Kacheln in einem
   Haarlinien-Raster (Rentabilität, Deckungsbeitrag, Erfolg, Finanzen, Business Unit, Leistung), je Kachel Bereich,
   Verweis auf die Analyseseite, Kennzahl groß, Abweichung zu Plan und Vorjahr nach Wirkung und der Verlauf 2027 als
   Sparkline (kumuliert; Plan als Strich). Ohne Kachelhintergründe, Schatten und Piktogramme.
   Daten: kacheln.json aus daten_kacheln.py (dieselben Werte wie Abb. 3.80). Datenschnitt Business Unit wie im
   Start-Cockpit. Klick auf einen Monat zeigt alle Kacheln kumuliert bis zu diesem Monat, Esc kehrt zu Juni zurück;
   der Verweis in der Kachel führt zur Analyseseite. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, wirkung } = DK;
  const BU = DATA.bu, Rh = DATA.reihen, KUM = DATA.kum, CF = DATA.cf, IST_BIS = DATA.ist_bis, ZIEL = DATA.ziele;
  const S = { bu: "alle", mon: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.mon != null) { S.mon = null; zeichnen(); } });
  const waehlen = i => { S.mon = S.mon === i ? null : i; zeichnen(); };
  const m = () => (S.mon == null ? IST_BIS : S.mon);

  /* ---------- Daten ---------- */
  const einheiten = () => (S.bu === "alle" ? [0, 1, 2, 3, 4, 5, 6] : [+S.bu]);
  const reihe = (sz, kz) => Array.from({ length: 12 }, (_, i) => einheiten().reduce((s, b) => s + Rh[sz][kz][b][i], 0));
  const kumR = (sz, kz) => LH.kum(reihe(sz, kz));
  const quote = sz => { const d = kumR(sz, "db1"), g = kumR(sz, "gesamtleistung"); return d.map((v, i) => (g[i] ? v / g[i] * 100 : 0)); };
  const buName = () => (S.bu === "alle" ? "Unternehmen" : BU[+S.bu]);
  const gilt = (lang, kurz) => (S.bu === "alle" ? lang : kurz + " · Unternehmen");
  const zeit = () => (m() === 0 ? "Januar 2027" : RAHMEN.zeitraum(36, 36 + m())) + (m() > IST_BIS ? " (Forecast)" : "");
  const seite = stem => (RAHMEN.daten.seiten.find(s => s.stem === stem) || {}).titel;
  const mi = v => zahl(v / 1000, 1), pk = v => zahl(v, 1);

  function kacheln() {
    const u = { hr: kumR("hr", "umsatz"), plan: kumR("plan", "umsatz"), vj: kumR("vj", "umsatz") };
    const q = { hr: quote("hr"), plan: quote("plan"), vj: quote("vj") };
    const c = { hr: LH.kum(CF.hr), plan: LH.kum(CF.plan), vj: LH.kum(CF.vj) };
    const x100 = a => a.map(v => (v == null ? null : v * 100));
    const r = { hr: x100(KUM.hr.roi), plan: x100(KUM.plan.roi), vj: x100(KUM.vj.roi) };
    const p = { hr: x100(KUM.hr.produktivitaet), plan: x100(KUM.plan.produktivitaet), vj: x100(KUM.vj.produktivitaet) };
    return [
      { key: "rentabilitaet", bereich: "Rentabilität", ziel: ZIEL.rentabilitaet, link: seite(ZIEL.rentabilitaet), label: gilt("ROI, %, annualisiert", "ROI, %, annualisiert"), r, fmt: pk, art: "pkt", richtung: 1,
        zusatz: i => [`= Umsatzrendite ${zahl(KUM.hr.umsatzrendite[i] * 100, 1)}${NBSP}%`, `× Kapitalumschlag ${zahl(KUM.hr.kapitalumschlag[i], 2)}`],
        satz: (a, pl) => `ROI ${pk(a)} % statt ${pk(pl)} % im Plan` },
      { key: "erfolg", bereich: "Erfolg", ziel: ZIEL.erfolg, link: seite(ZIEL.erfolg), label: "Umsatz kumuliert, Mio. €", r: u, fmt: mi, art: "proz", richtung: 1,
        satz: (a, pl, vj) => (a < pl ? "Unter Plan" : "Über Plan") + (a > vj ? ", über Vorjahr" : ", unter Vorjahr") },
      { key: "finanzen", bereich: "Finanzen", ziel: ZIEL.finanzen, link: seite(ZIEL.finanzen), label: gilt("Operativer Cashflow, Mio. €", "Cashflow, Mio. €"), r: c, fmt: mi, art: "abs", richtung: 1,
        satz: a => (a < 0 ? "Mittelabfluss aus dem Geschäft" : "Mittelzufluss aus dem Geschäft") },
      { key: "bu", bereich: "Business Unit", ziel: ZIEL.bu, link: seite(ZIEL.bu), label: "DB-I-Quote, % der Gesamtleistung", r: q, fmt: pk, art: "pkt", richtung: 1,
        satz: (a, pl) => `${delta(a - pl, 1)} %-Pkt. zum Plan` },
      { key: "leistung", bereich: "Leistung", ziel: ZIEL.leistung, link: "Start-Cockpit Produktion", label: gilt("Produktivität Fertigung, %", "Produktivität, %"), r: p, fmt: pk, art: "pkt", richtung: 1,
        satz: (a, pl) => (a == null ? "Kein Forecast geführt" : `${delta(a - pl, 1)} %-Pkt. zum Plan`) },
    ];
  }
  function dTxt(k, a, ref) {
    if (a == null || ref == null) return ["–", "neutral"];
    if (k.art === "pkt") return [delta(a - ref, 1, NBSP + "%-Pkt."), wirkung(a - ref, k.richtung, 1)];
    if (k.art === "abs") return [delta((a - ref) / 1000, 1, NBSP + "Mio." + NBSP + "€"), wirkung((a - ref) / 1000, k.richtung, 1)];
    const d = (a - ref) / Math.abs(ref) * 100;
    return [delta(d, 1, NBSP + "%"), wirkung(d, k.richtung, 1)];
  }
  function deckung() {
    const out = {};
    ["hr", "plan", "vj"].forEach(sz => { const k = kumR(sz, "db1"), fix = reihe(sz, "fix").reduce((a, b) => a + b, 0), be = k.findIndex(v => v >= fix);
      out[sz] = { kum: k, fix, be: be < 0 ? null : be }; });
    return out;
  }
  const beText = be => (be == null ? "nicht erreicht" : RAHMEN.monat(be));

  /* ---------- Layout: Haarlinien-Raster 2 + 4 ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Unternehmen · Januar–Juni 2027 kumuliert" });
  DK.schnitt(L.filter, "Business Unit", "dropdown", {
    optionen: [["alle", "Alle (Unternehmen)"], ...BU.slice(0, 6).map((n, i) => [String(i), n])], wert: S.bu, breite: 290,
    onChange: w => { S.bu = w; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Spitzenkennzahlen");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Wert kumuliert ab Januar · Verlauf 2027 kumuliert, Plan als Strich · Verweis führt zur Analyse");
  const pg = document.getElementById("seite");
  const G = 20, BK = (992 - 3 * G) / 4, BW = (992 - G) / 2, Y1 = 130, H1 = 246, Y2 = 396, H2 = 246;
  DK.haarlinie(386);
  el("div", { class: "rh-vlinie", style: `left:${16 + BW + G / 2}px;top:${Y1}px;height:${H1}px` }, pg);
  [1, 2, 3].forEach(i => el("div", { class: "rh-vlinie", style: `left:${16 + i * (BK + G) - G / 2}px;top:${Y2}px;height:${H2}px` }, pg));
  const BOX = { rentabilitaet: DK.box("k-rentabilitaet", 16, Y1, BW, H1), db: DK.box("k-db", 16 + BW + G, Y1, BW, H1) };
  ["erfolg", "finanzen", "bu", "leistung"].forEach((k, i) => { BOX[k] = DK.box("k-" + k, 16 + i * (BK + G), Y2, BK, H2); });
  el("style", {}, document.head, `
    .kc-link { position: absolute; left: 0; top: 0; white-space: nowrap; }
    .kc-label { position: absolute; left: 0; top: 26px; color: var(--muted); white-space: nowrap; }
    .kc-wert { position: absolute; left: 0; top: 44px; font-size: 26px; font-weight: bold; white-space: nowrap; }
    .kc-delta { position: absolute; left: 0; white-space: nowrap; color: var(--muted); }
    .kc-delta b { font-weight: bold; } .kc-spark { position: absolute; }`);

  function kachel(k) {
    const box = BOX[k.key], breit = k.key === "rentabilitaet", i = m();
    const a = k.r.hr[i], pl = k.r.plan[i], vj = k.r.vj[i];
    const v = DK.visual(box, { titel: k.bereich, botschaft: LH.passt([k.satz(a, pl, vj)], v0(box)) });
    const f = v.flaeche;
    const ln = el("div", { class: "kc-link", id: "kl-" + k.key }, f);
    RAHMEN.link(ln, k.link, k.ziel);
    ln.appendChild(document.createTextNode(" ›"));
    el("div", { class: "kc-label" }, f, k.label);
    el("div", { class: "kc-wert", id: "kw-" + k.key }, f, a == null ? "–" : k.fmt(a));
    [["ΔPL", pl, 78], ["ΔVJ", vj, 96]].forEach(([n, ref, top]) => {
      const [t, kl] = dTxt(k, a, ref), d = el("div", { class: "kc-delta", style: `top:${top}px` }, f, n + " ");
      el("b", { class: kl }, d, t);
    });
    if (k.zusatz && breit) k.zusatz(Math.min(i, 11)).forEach((t, n) => el("div", { class: "kc-delta", style: `top:${124 + n * 18}px;color:var(--text)` }, f, t));
    const sx = breit ? 250 : 0, sb = breit ? v.breite - 250 : v.breite, sh = breit ? v.hoehe - 10 : v.hoehe - 122, st = breit ? 6 : 120;
    const sp = el("div", { class: "kc-spark", style: `left:${sx}px;top:${st}px` }, f);
    LH.spark(sp, { breite: sb, hoehe: sh, werte: k.r.hr, plan: k.r.plan, istBis: IST_BIS, auswahl: S.mon, onClick: waehlen, id: "sp-" + k.key,
      aria: `${k.label}: Verlauf 2027 kumuliert`,
      tooltip: j => [`${k.bereich}: ${k.label}`, `Januar–${RAHMEN.monat(j)} 2027 (${j <= IST_BIS ? "Ist" : "Forecast"}): ${k.r.hr[j] == null ? "–" : k.fmt(k.r.hr[j])}`,
        `Plan ${k.r.plan[j] == null ? "–" : k.fmt(k.r.plan[j])} · Vorjahr ${k.r.vj[j] == null ? "–" : k.fmt(k.r.vj[j])}`,
        `ΔPL ${dTxt(k, k.r.hr[j], k.r.plan[j])[0]} · ΔVJ ${dTxt(k, k.r.hr[j], k.r.vj[j])[0]}`, j <= IST_BIS ? "Klick zeigt alle Kacheln bis zu diesem Monat" : ""] });
    [k.label, ...(k.zusatz && breit ? k.zusatz(i) : [])].forEach(t => { if (tw(t) > (breit ? 236 : v.breite)) console.error("Kachel: Text zu lang: " + t); });
    if (ln.scrollWidth > v.breite) console.error("Kachel: Verweis zu lang: " + k.link);
  }
  const v0 = box => box.clientWidth;
  function kachelDb() {
    const d = deckung(), box = BOX.db, wer = S.bu === "alle" ? "" : BU[+S.bu] + ": ";
    const v = DK.visual(box, { titel: "Deckungsbeitrag", einheit: "DB I kumuliert und Fixkosten 2027, Mio. €",
      botschaft: LH.passt([`${wer}Break-even voraussichtlich ${d.hr.be == null ? "nicht im laufenden Jahr" : "im " + RAHMEN.monat(d.hr.be)} – Plan: ${beText(d.plan.be)}`,
                           `${wer}Break-even ${beText(d.hr.be)} (Plan ${beText(d.plan.be)})`, `Break-even ${beText(d.hr.be)}`], BW) });
    const ln = el("div", { class: "kc-link", id: "kl-db" }, v.flaeche);
    RAHMEN.link(ln, seite(ZIEL.db), ZIEL.db);
    ln.appendChild(document.createTextNode(" ›"));
    const fl = el("div", { style: "position:absolute;left:0;top:22px" }, v.flaeche);
    LH.monate(fl, { breite: v.breite, hoehe: v.hoehe - 22, hr: d.hr.kum, plan: d.plan.kum, vj: d.vj.kum, istBis: IST_BIS, fmt: mi, rechts: 80, id: "db",
      beschriften: [m(), d.hr.be ?? 11], auswahl: S.mon, onClick: waehlen, linie: { wert: d.hr.fix, text: "Fixkosten" }, aria: "DB I kumuliert und Fixkosten 2027",
      tooltip: i => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}), ${buName()}`, `DB I kumuliert ${mi(d.hr.kum[i])} Mio. € · Plan ${mi(d.plan.kum[i])} · Vorjahr ${mi(d.vj.kum[i])}`,
        `Fixkosten des Jahres ${mi(d.hr.fix)} Mio. € – gedeckt zu ${zahl(d.hr.kum[i] / d.hr.fix * 100, 0)}${NBSP}%`, i === d.hr.be ? "Break-even in diesem Monat" : "", "Klick zeigt alle Kacheln bis zu diesem Monat"] });
    return d;
  }

  function zeichnen() {
    L.kopfNeu({ untertitel: `${buName()} · ${zeit()}${m() > 0 ? " kumuliert" : ""}` });
    kacheln().forEach(kachel);
    kachelDb();
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "k-erfolg", anker: "links", versatz: [BK + 2, 20], regel: "SAY – Botschaft vermitteln", titel: "Ein Satz je Kachel",
        text: "Unter dem Bereichsnamen steht, was die Kennzahl sagt: Umsatz unter Plan, aber über Vorjahr; Break-even erst im Oktober. Die Sätze werden aus den Daten berechnet. Im Original trug die Farbe der Zahl (rot, gelb, grün) die Aussage – ohne Angabe, womit verglichen wird." },
      { nr: 2, ziel: "kw-finanzen", anker: "links", versatz: [130, 6], regel: "UNIFY – Semantische Notation", titel: "Abweichung statt Ampelfarbe",
        text: "Die Kennzahl steht schwarz; farbig sind nur die Abweichungen zu Plan und Vorjahr – blaugrün günstig, rot ungünstig, mit Vorzeichen und Einheit. Das Original färbte die Zahl selbst rot, gelb oder grün und setzte einen Pfeil dazu (Cashflow „40 Mio.“ gelb mit Pfeil nach rechts)." },
      { nr: 3, ziel: "sp-bu", versatz: [0, -22], regel: "EXPRESS – Passende Darstellung", titel: "Sparkline statt Pfeil",
        text: "Der Verlauf 2027 steht als kleine Säulenreihe (kumuliert; Ist anthrazit, Forecast grau), der Plan als Strich je Monat. Das zeigt Richtung und Abstand zum Plan; ein Trendpfeil des Originals zeigte nur „hoch, runter, gleich“." },
      { nr: 4, ziel: "k-rentabilitaet", anker: "links", versatz: [BW - 6, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Kacheln ohne Kacheln",
        text: "Weiße Flächen mit Schatten auf blauem Verlauf, Piktogramme (Kurve, Euro, Geldscheine, Läufer) und die Reiter entfallen. Das Raster entsteht durch Haarlinien und Weißraum – die Kacheloptik bleibt als Ordnung erhalten, nicht als Dekoration." },
      { nr: 5, ziel: "kl-rentabilitaet", versatz: [24, -4], regel: "STRUCTURE – Vom Überblick zum Detail", titel: "Jede Kachel führt zur Analyse",
        text: "Jede Kachel nennt unter der Aussage ihre Analyseseite als Verweis (›): Rentabilität → Rentabilitäts-Kennzahlen, Deckungsbeitrag → Erfolgsanalyse, Finanzen → Cash-Flow-Analyse. In der Lernplattform ist der Verweis ein Link; im Original war die ganze Kachel eine Schaltfläche ohne sichtbares Ziel." },
      { nr: 6, ziel: "db-linie", versatz: [10, -30], regel: "CHECK – Visuelle Integrität", titel: "Dieselben Zahlen wie das Start-Cockpit",
        text: "ROI 10,5 %, Umsatz 128,0 Mio. €, DB-I-Quote 15,9 % und Produktivität 68,3 % sind die Werte der Abb. 3.80. Das Original zeigte 63,3 % Produktivität (Start-Cockpit 68,3 %) und einen Cashflow von 40 Mio. €; im Modell ist der operative Cashflow des Halbjahres negativ." },
      { nr: 7, ziel: "db-saeulen", anker: "links", versatz: [70, 60], regel: "CONDENSE – Ein Monat für alle Kacheln", titel: "Monat wählen",
        text: "Ein Klick auf einen Monat – in der Deckungsbeitragskachel oder in einer Sparkline – stellt alle Kacheln auf den kumulierten Stand dieses Monats; Esc führt zurück zu Juni. Der Datenschnitt Business Unit wirkt wie im Start-Cockpit auf Umsatz, DB-I-Quote und Deckungsbeitrag." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Kacheltitel 12 pt, Kennzahl 19,5 pt. Datenmodell wie das Start-Cockpit: Faktentabelle DB-Rechnung (Monat, Szenario, Business Unit) und Kennzahlentabelle (ROI, Produktivität, Cashflow) wie in der CSV-Datei. Visualrahmen, Hintergrund und Schatten aus; Trennlinien als Formen (Linie 0,75 pt #D9D9D9).",
    nachbau: [
      { id: "A", ziel: "kw-erfolg", anker: "links", versatz: [130, 6], titel: "Kennzahlenkachel", visual: "Karte (neu) mit Referenzbeschriftungen (5×)",
        felder: "Wert: Kennzahl kumuliert (TOTALYTD); Referenzbeschriftungen: ΔPL und ΔVJ", format: "Wert 19,5 pt fett #1A1A1A; Referenzwerte bedingt #00806B / #C62828 nach Wirkung; Kartenhintergrund, Rahmen und Akzentleiste aus",
        hinweis: "Quoten-Abweichungen als %-Pkt.-Measure, Beträge als %-Measure, Cashflow als Differenz in Mio. €." },
      { id: "B", ziel: "sp-erfolg", versatz: [0, -22], titel: "Sparkline", visual: "Gruppiertes Säulendiagramm (klein) mit Fehlerbalken",
        felder: "X: Monat; Wert: Kennzahl kumuliert; Fehlerbalken oder Linie mit Markierung: Plan kumuliert", format: "Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe); Achsen, Titel und Gitternetz aus",
        hinweis: "Alternativ Sparkline der Tabelle/Matrix (Säulen); dort fehlt die Planmarke." },
      { id: "C", ziel: "k-db", anker: "links", versatz: [BW - 6, 0], titel: "Deckungsbeitrag und Break-even", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: DB I kumuliert Plan, Ist/Forecast; Vorjahr als Linie; Fixkosten als konstante Linie", format: "wie Abb. 3.80" },
      { id: "D", ziel: "kl-rentabilitaet", versatz: [24, -4], titel: "Verweis zur Analyseseite", visual: "Schaltfläche (Text) mit Aktion „Seitennavigation“", felder: "Ziel: Analyseseite des Bereichs",
        format: "Text 10,5 pt unterstrichen, ohne Füllung", hinweis: "Zusätzlich lässt sich die Karte selbst als Schaltfläche überlagern (transparente Schaltfläche über der Kachel)." },
      { id: "E", ziel: "filter", versatz: [-640, 2], titel: "Datenschnitt Business Unit", visual: "Datenschnitt (Dropdown, Einfachauswahl)", felder: "Business Unit",
        hinweis: "ROI, Cashflow und Produktivität per „Interaktionen bearbeiten“ vom Datenschnitt ausnehmen." },
    ],
    theme: DK.thema(),
    csv: { name: "spitzenkennzahlen_daten.csv", text: () => {
      const name = { hr: "Ist/Forecast 2027", plan: "Plan 2027", vj: "Ist 2026" }, d = v => (v == null ? "" : String(v).replace(".", ","));
      const z = ["Szenario;Jahr;Monat;Art;Einheit;Umsatz_TEUR;Gesamtleistung_TEUR;DB_I_TEUR;Fixkosten_TEUR;Cashflow_operativ_TEUR;ROI_kumuliert;Produktivitaet_kumuliert"];
      ["hr", "plan", "vj"].forEach(sz => { for (let i = 0; i < 12; i++) {
        const art = sz === "hr" ? (i <= IST_BIS ? "Ist" : "Forecast") : sz === "plan" ? "Plan" : "Ist", j = sz === "vj" ? 2026 : 2027;
        BU.forEach((b, bi) => z.push([name[sz], j, i + 1, art, b, ...["umsatz", "gesamtleistung", "db1", "fix"].map(k => d(Rh[sz][k][bi][i])), "", "", ""].join(";")));
        z.push([name[sz], j, i + 1, art, "Unternehmen", "", "", "", "", d(CF[sz][i]), d(KUM[sz].roi[i]), d(KUM[sz].produktivitaet[i])].join(";"));
      } });
      return z.join("\r\n"); } },
    tabellen: () => {
      const ks = kacheln(), d = deckung(), i = m();
      return [
        { titel: `Spitzenkennzahlen – ${buName()}, ${zeit()}`, kopf: ["Bereich", "Kennzahl", "Ist", "Plan", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: ks.map(k => { const f = v => (v == null ? "–" : k.fmt(v)); return [k.bereich, k.label, f(k.r.hr[i]), f(k.r.plan[i]), f(k.r.vj[i]), dTxt(k, k.r.hr[i], k.r.plan[i])[0], dTxt(k, k.r.hr[i], k.r.vj[i])[0]]; }) },
        { titel: `Deckungsbeitrag: DB I kumuliert 2027 (Mio. €) – ${buName()}`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: LH.MON.map((mo, j) => [mo + (j <= IST_BIS ? "" : " (FC)"), mi(d.hr.kum[j]), mi(d.plan.kum[j]), mi(d.vj.kum[j])])
            .concat([["Fixkosten Jahr", mi(d.hr.fix), mi(d.plan.fix), mi(d.vj.fix)], ["Break-even", beText(d.hr.be), beText(d.plan.be), beText(d.vj.be)]]) },
      ];
    },
  });
  zeichnen();
})();
