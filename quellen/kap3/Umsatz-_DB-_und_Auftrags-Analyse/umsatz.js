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
/* Abb. 3.87 „Umsatz-, DB- und Auftrags-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px, Cockpit Leitung
   operativ. Eine Seite für drei Kennzahlen (Datenschnitt Kennzahl: Umsatz, DB I, Auftragseingang): oben der Verlauf
   2027 je Monat und kumuliert (Ist, Forecast, Plan als Rahmen, Vorjahr als Strich), unten die aufklappbare Hierarchie
   Produktgruppe › Artikelgruppe › Artikel oder Kundengruppe › Kunde mit Monat und kumuliert ab Januar.
   Daten: umsatz.json aus daten_umsatz.py (Würfel Kunde × Artikel × Monat; Produkthierarchie und Werte aus
   bereich_vertrieb_a, Auftragseingang aus bereich_leitung_a). Datenschnitte Kennzahl, Region, Kundengruppe,
   Kundentyp, Verkäufer, Monat. Klick auf eine Zeile zeigt ihren Verlauf in den Diagrammen, Klick auf das Dreieck
   klappt auf, Klick auf einen Monat hebt ihn hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, wirkung, FARBE } = DK;
  const D = DATA, IST_BIS = D.ist_bis, N_PROD = D.n_prod;
  const KZ = { u: "Umsatz", d: "DB I", a: "Auftragseingang" };
  const HIER = { p: "Produkte", k: "Kunden" };
  const S = { kz: "u", region: "alle", kg: "alle", typ: "alle", vk: "alle", monat: IST_BIS, hier: "p", auf: new Set(), zeile: null, mon: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && (S.zeile != null || S.mon != null)) { S.zeile = S.mon = null; zeichnen(); } });

  /* ---------- Würfel filtern und aggregieren ---------- */
  const imFilter = k => { const c = D.kunden[k];
    return (S.region === "alle" || c[2] === +S.region) && (S.kg === "alle" || c[1] === +S.kg) && (S.typ === "alle" || c[3] === +S.typ) &&
           (S.vk === "alle" || c[4] === +S.vk); };
  function serie(i) {                           // {hr, plan, vj} je Objekt in Tsd. € oder null (kein Auftragseingang)
    const u = D.u[i], d = D.d[i], a = D.a[i], t = x => x / 1000;
    if (S.kz === "u") return { vj: u.slice(0, 12).map(t), hr: u.slice(12, 24).map(t), plan: u.slice(24, 36).map(t) };
    if (S.kz === "d") return { vj: d.slice(0, 12).map(t), hr: d.slice(12, 24).map(t), plan: d.slice(24, 36).map(t) };
    if (!a) return null;
    return { vj: a.slice(0, 12).map(t), hr: [...a.slice(12, 18), ...u.slice(18, 24)].map(t), plan: u.slice(24, 36).map(t) };
  }
  function pfad(k, a) {
    if (S.hier === "k") return ["G", "g" + D.kunden[k][1], "k" + k];
    const ag = D.art[a][2];
    return ["G", "p" + D.ag[ag][1], "a" + ag, "x" + a];
  }
  function aggregieren() {
    const A = {};
    D.obj.forEach(([k, a], i) => {
      if (!imFilter(k)) return;
      const s = serie(i);
      pfad(k, a).forEach(key => {
        const z = A[key] || (A[key] = { hr: Array(12).fill(0), plan: Array(12).fill(0), vj: Array(12).fill(0), n: 0, leer: true });
        if (!s) return;
        z.n++; z.leer = false;
        for (let m = 0; m < 12; m++) { z.hr[m] += s.hr[m]; z.plan[m] += s.plan[m]; z.vj[m] += s.vj[m]; }
      });
    });
    return A;
  }
  const NAME = key => {
    const t = key[0], i = +key.slice(1);
    if (key === "G") return "Gesamt";
    if (t === "p") return D.pg[i];
    if (t === "a") return D.ag[i][0];
    if (t === "x") return i >= N_PROD ? D.art[i][1] : `${D.art[i][0]} ${D.art[i][1]}`;
    if (t === "g") return D.kundengruppen[i];
    return D.kunden[i][0];
  };
  function kinder(key, A) {
    const t = key[0], i = +key.slice(1);
    let ks = [];
    if (key === "G") ks = S.hier === "p" ? D.pg.map((_, j) => "p" + j) : D.kundengruppen.map((_, j) => "g" + j);
    else if (t === "p") ks = D.ag.map((x, j) => [x, j]).filter(([x]) => x[1] === i).map(([, j]) => "a" + j);
    else if (t === "a") ks = D.art.map((x, j) => [x, j]).filter(([x]) => x[2] === i).map(([, j]) => "x" + j);
    else if (t === "g") ks = D.kunden.map((x, j) => [x, j]).filter(([x]) => x[1] === i).map(([, j]) => "k" + j);
    return ks.filter(k => A[k]);
  }
  function zeilen(A) {
    const out = [];
    const besuch = (key, ebene) => {
      if (!A[key]) return;
      const ks = kinder(key, A);
      out.push({ key, ebene, name: NAME(key), auf: key === "G" || S.auf.has(key), hatKinder: ks.length > 0 && key !== "G", z: A[key] });
      if (key === "G" || S.auf.has(key)) ks.forEach(k => besuch(k, ebene + 1));
    };
    besuch("G", 0);
    return out;
  }
  const werte = z => {
    if (z.leer) return null;
    const m = S.monat, s = (r) => LH.sum(r, m);
    return { m: { vj: z.vj[m], plan: z.plan[m], ist: z.hr[m] }, k: { vj: s(z.vj), plan: s(z.plan), ist: s(z.hr) } };
  };
  const pz = (a, b) => (b > 0 && a >= 0 ? (a - b) / b * 100 : null);
  const te = v => zahl(v, 0), dt = v => delta(v, 0);
  const filterText = () => [S.region !== "alle" ? D.regionen[+S.region] : "", S.kg !== "alle" ? D.kundengruppen[+S.kg] : "",
    S.typ !== "alle" ? D.typen[+S.typ] : "", S.vk !== "alle" ? D.verkaeufer[+S.vk][0] : ""].filter(Boolean);

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Umsatz · alle Kunden" });
  const neu = () => { S.zeile = null; S.mon = null; zeichnen(); };
  DK.schnitt(L.filter, "Kennzahl", "dropdown", { breite: 150, optionen: Object.entries(KZ), wert: S.kz, onChange: w => { S.kz = w; neu(); } });
  DK.schnitt(L.filter, "Region", "dropdown", { breite: 118, optionen: [["alle", "Alle"], ...D.regionen.map((n, i) => [String(i), n])], wert: S.region,
    onChange: w => { S.region = w; if (S.vk !== "alle" && w !== "alle" && D.verkaeufer[+S.vk][1] !== +w) { S.vk = "alle"; selVk.value = "alle"; } vkOptionen(); neu(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { breite: 196, optionen: [["alle", "Alle"], ...D.kundengruppen.map((n, i) => [String(i), n])], wert: S.kg,
    onChange: w => { S.kg = w; neu(); } });
  DK.schnitt(L.filter, "Kundentyp", "dropdown", { breite: 124, optionen: [["alle", "Alle"], ...D.typen.map((n, i) => [String(i), n])], wert: S.typ,
    onChange: w => { S.typ = w; neu(); } });
  const selVk = DK.schnitt(L.filter, "Verkäufer", "dropdown", { breite: 136, optionen: [["alle", "Alle"], ...D.verkaeufer.map((v, i) => [String(i), v[0]])], wert: S.vk,
    onChange: w => { S.vk = w; neu(); } });
  function vkOptionen() {                       // Verkäufer der gewählten Region
    [...selVk.options].forEach(o => { o.hidden = o.value !== "alle" && S.region !== "alle" && D.verkaeufer[+o.value][1] !== +S.region; });
  }
  DK.schnitt(L.filter, "Monat", "dropdown", { breite: 112,
    optionen: LH.MON.slice(0, IST_BIS + 1).map((_, i) => [String(i), RAHMEN.monat(i)]), wert: String(S.monat), onChange: w => { S.monat = +w; neu(); } });
  const bMon = DK.box("v-monat", 16, 130, 486, 172), bKum = DK.box("v-kum", 522, 130, 486, 172);
  el("div", { class: "rh-vlinie", style: "left:512px;top:130px;height:172px" }, document.getElementById("seite"));
  DK.haarlinie(309);
  const bTab = DK.box("v-hier", 16, 316, 992, 326);
  el("style", {}, document.head, `
    table.rk-tab { table-layout: fixed; width: 992px; }
    .rk-tab th, .rk-tab td { padding: 0 5px; overflow: hidden; white-space: nowrap; }
    .rk-tab th:first-child, .rk-tab td:first-child { padding-left: 0; text-overflow: ellipsis; }
    .rk-tab td { height: 19px; }
    .rk-tab tr.rk-gruppe th { height: 18px; border-bottom: none; text-align: center; vertical-align: bottom; padding: 0 0 0 10px; }
    .rk-tab tr.rk-gruppe th div { border-bottom: 1px solid #9A9A9A; padding-bottom: 1px; }
    .rk-tab tr.rk-kopf th { height: 24px; vertical-align: bottom; padding-bottom: 8px; position: relative; }
    .rk-tab th.rk-neu, .rk-tab td.rk-neu { padding-left: 14px; }
    .rk-tab tr.rk-ges td { font-weight: bold; border-bottom: 1px solid #9A9A9A; }
    .rk-tab tr.rk-e1 td.rk-n { font-weight: bold; }
    .rk-tab span.rk-auf { display: inline-block; width: 14px; color: var(--muted); cursor: pointer; }
    .rk-tab td.rk-db { padding: 0 2px 0 5px; }
    .rk-tab tr.lh-gewaehlt td { background: var(--flaeche); }
    .rk-tab th.lh-ist::after, .rk-tab th.lh-plan::after, .rk-tab th.lh-vj::after {
      content: ""; position: absolute; left: 10px; right: 5px; bottom: 2px; height: 4px; }
    .rk-tab th.lh-ist::after { background: var(--ac); }
    .rk-tab th.lh-plan::after { background: #FFFFFF; box-shadow: inset 0 0 0 1px var(--ac); }
    .rk-tab th.lh-vj::after { background: var(--py); }
    .rk-tab th.rk-neu.lh-vj::after { left: 18px; }`);
  const W_LAB = 262, SP = [["vj", "Vorjahr", 64, "lh-vj"], ["plan", "Plan", 64, "lh-plan"], ["ist", "Ist", 66, "lh-ist"], ["dvj", "ΔVJ %", 56], ["dpl", "ΔPL", 115]];

  /* ---------- Tabelle ---------- */
  function tabelle(ziel, rows) {
    ziel.textContent = "";
    const t = el("table", { class: "dk-matrix rk-tab" }, ziel);
    const cg = el("colgroup", {}, t);
    el("col", { style: `width:${W_LAB}px` }, cg);
    [0, 1].forEach(() => SP.forEach(s => el("col", { style: `width:${s[2]}px` }, cg)));
    const th = el("thead", {}, t), gr = el("tr", { class: "rk-gruppe" }, th);
    el("th", {}, gr);
    const mo = RAHMEN.monat(S.monat) + " 2027", ku = S.monat === 0 ? "Januar 2027 kumuliert" : RAHMEN.zeitraum(36, 36 + S.monat) + " kumuliert";
    el("div", {}, el("th", { colspan: SP.length, id: "gr-monat" }, gr), mo);
    el("div", {}, el("th", { colspan: SP.length, id: "gr-kum" }, gr), ku);
    const kr = el("tr", { class: "rk-kopf" }, th);
    el("th", { style: "text-align:left", id: "sp-hier" }, kr, `${S.hier === "p" ? "Produkthierarchie" : "Kundengruppe › Kunde"}, Tsd. €`);
    [0, 1].forEach(p => SP.forEach((s, j) => {
      const c = el("th", { class: [(s[3] || ""), j === 0 && p === 1 ? "rk-neu" : ""].join(" "), style: s[0] === "dpl" ? "text-align:left" : "",
        ...(s[0] === "dpl" && p === 1 ? { id: "sp-dpl" } : {}) }, kr);
      if (s[0] === "dpl") el("span", { style: "display:inline-flex;justify-content:flex-end;width:44px" }, c, s[1]); else c.textContent = s[1];
    }));
    const tb = el("tbody", {}, t);
    const W = rows.map(r => werte(r.z));
    const skala = p => { const v = rows.map((r, i) => (r.key === "G" || !W[i] ? 0 : Math.abs(W[i][p].ist - W[i][p].plan))); return Math.max(1e-9, ...v); };
    const sk = { m: skala("m"), k: skala("k") };
    rows.forEach((r, i) => {
      const w = W[i], blass = S.zeile != null && S.zeile !== r.key;
      const tr = el("tr", { class: "dk-zeile rk-e" + r.ebene + (r.key === "G" ? " rk-ges" : "") + (blass ? " dk-blass" : "") + (S.zeile === r.key ? " lh-gewaehlt" : "") }, tb);
      const td = el("td", { class: "rk-n", style: `padding-left:${Math.max(0, r.ebene - 1) * 16}px`, title: r.name }, tr);
      if (r.hatKinder) {
        const a = el("span", { class: "rk-auf", role: "button", "aria-label": (r.auf ? "Zuklappen: " : "Aufklappen: ") + r.name }, td, r.auf ? "▾" : "▸");
        a.addEventListener("click", ev => { ev.stopPropagation(); if (S.auf.has(r.key)) S.auf.delete(r.key); else S.auf.add(r.key); zeichnen(); });
      } else if (r.ebene > 0) el("span", { class: "rk-auf" }, td, "");
      td.appendChild(document.createTextNode(r.name));
      ["m", "k"].forEach((p, pi) => SP.forEach((s, j) => {
        const cls = j === 0 && pi === 1 ? "rk-neu" : "";
        if (!w) { el("td", { class: cls }, tr, "–"); return; }
        const x = w[p];
        if (s[0] === "dvj") { const v = pz(x.ist, x.vj); el("td", { class: cls, style: `color:${v == null ? "var(--text)" : LH.farbe(wirkung(v, 1, 1))}` }, tr, v == null ? "–" : delta(v, 1)); return; }
        if (s[0] !== "dpl") { el("td", { class: cls }, tr, te(x[s[0]])); return; }
        const d = x.ist - x.plan, kl = wirkung(d, 1, 0), c = el("td", { class: "rk-db" }, tr), BW = s[2] - 7, H = 17;
        const g = sv("svg", { width: BW, height: H, style: "display:block" }, c);
        sv("text", { x: 44, y: H / 2, dy: "0.35em", "text-anchor": "end", style: `font-size:14px;fill:${LH.farbe(kl)};font-weight:${r.key === "G" ? "bold" : "normal"}` }, g, dt(d));
        const mitte = 48 + (BW - 48) / 2, len = Math.min(1, Math.abs(d) / sk[p]) * ((BW - 48) / 2 - 1);
        if (r.key !== "G" && len > 0.3) sv("rect", { x: d >= 0 ? mitte : mitte - len, y: (H - 9) / 2, width: len, height: 9, fill: kl === "neutral" ? "#8F8F8F" : FARBE[kl] }, g);
        sv("line", { x1: mitte, x2: mitte, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      }));
      if (tw(r.name, 14, r.ebene <= 1) + Math.max(0, r.ebene - 1) * 16 + 14 > W_LAB - 4) console.error("Hierarchie: Bezeichnung zu lang: " + r.name);
      tr.addEventListener("click", () => { S.zeile = S.zeile === r.key ? null : r.key; zeichnen(); });
      RAHMEN.tooltip(tr, () => !w ? [r.name, "Kein Auftragseingang (Objektprojekte führen ihn im Projekt-Cockpit)"] : [
        `${r.name} – ${KZ[S.kz]}, Tsd. €`,
        `${RAHMEN.monat(S.monat)}: Ist ${te(w.m.ist)} · Plan ${te(w.m.plan)} · Vorjahr ${te(w.m.vj)}`,
        `Kumuliert: Ist ${te(w.k.ist)} · Plan ${te(w.k.plan)} · Vorjahr ${te(w.k.vj)}`,
        `ΔPL ${dt(w.k.ist - w.k.plan)}${pz(w.k.ist, w.k.plan) == null ? "" : ` (${delta(pz(w.k.ist, w.k.plan), 1)} %)`} · ΔVJ ${dt(w.k.ist - w.k.vj)}`,
        S.kz === "a" ? "Plan = Plan-Umsatz (Annahme Book-to-Bill 1,0)" : "", "Klick zeigt den Verlauf in den Diagrammen"]);
    });
  }

  /* ---------- Botschaften ---------- */
  function botschaftTab(A) {
    const ebene1 = kinder("G", A).map(k => ({ k, w: werte(A[k]) })).filter(x => x.w);
    const unter = ebene1.filter(x => x.w.k.ist < x.w.k.plan), wort = S.hier === "p" ? "Produktgruppen" : "Kundengruppen";
    if (!ebene1.length) return "Keine Werte für diese Auswahl";
    const g = ebene1.slice().sort((a, b) => (a.w.k.ist - a.w.k.plan) - (b.w.k.ist - b.w.k.plan))[0], d = g.w.k.ist - g.w.k.plan;
    const zeit = S.monat === 0 ? "Januar" : `Jan–${LH.MON[S.monat]}`;
    if (d >= 0) return LH.passt([`${zeit}: alle ${wort} auf oder über Plan`], 992);
    return LH.passt([`${zeit}: ${unter.length} von ${ebene1.length} ${wort} unter Plan – größte Lücke ${NAME(g.k)} (${dt(d)} Tsd. €${pz(g.w.k.ist, g.w.k.plan) == null ? "" : `, ${delta(pz(g.w.k.ist, g.w.k.plan), 1, NBSP + "%")}`})`,
                     `${zeit}: größte Lücke ${NAME(g.k)} (${dt(d)} Tsd. €)`], 992);
  }
  const knoten = A => A[S.zeile] || A.G;

  function zeichnen() {
    const A = aggregieren(), ft = filterText();
    L.kopfNeu({ untertitel: LH.passt([`${KZ[S.kz]} · ${ft.length ? ft.join(", ") : "alle Kunden"}`, `${KZ[S.kz]} · ${ft.length} Datenschnitte aktiv`], 400) });
    const z = A.G ? knoten(A) : { hr: Array(12).fill(0), plan: Array(12).fill(0), vj: Array(12).fill(0), leer: true };
    const name = S.zeile && A[S.zeile] ? NAME(S.zeile) : (ft.length ? "Auswahl" : "Gesamt"), kz = KZ[S.kz];
    const tl = (t, b) => (tw(t, 16, true) <= b ? t : `${kz} 2027`);
    const kum = { hr: LH.kum(z.hr), plan: LH.kum(z.plan), vj: LH.kum(z.vj) }, i0 = S.mon ?? S.monat;
    const p = (a, b) => (pz(a, b) == null ? "–" : delta(pz(a, b), 1, NBSP + "%"));
    const tipp = (r, k) => i => [`${name}: ${kz}, ${k ? "Januar–" : ""}${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})`,
      `${te(r.hr[i])} Tsd. € · Plan ${te(r.plan[i])} · Vorjahr ${te(r.vj[i])}`, `ΔPL ${dt(r.hr[i] - r.plan[i])} · ΔVJ ${dt(r.hr[i] - r.vj[i])}`,
      S.kz === "a" && i > IST_BIS ? "Forecast = Forecast-Umsatz" : "", "Klick hebt den Monat hervor"];
    let v = DK.visual(bMon, { titel: tl(`${kz} je Monat 2027${name === "Gesamt" ? "" : " – " + name}`, 470 - tw(", Tsd. €", 16)), einheit: "Tsd. €",
      botschaft: z.leer ? "Kein Auftragseingang für diese Auswahl" : LH.passt([`${RAHMEN.monat(i0)} ${te(z.hr[i0])} Tsd. € – ${p(z.hr[i0], z.plan[i0])} zum Plan, ${p(z.hr[i0], z.vj[i0])} zum Vorjahr`,
        `${LH.MON[i0]} ${te(z.hr[i0])}: ${p(z.hr[i0], z.plan[i0])} zum Plan`], 486) });
    LH.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, hr: z.hr, plan: z.plan, vj: z.vj, istBis: IST_BIS, fmt: te, beschriften: [S.monat], id: "mo",
      auswahl: S.mon, onClick: i => { S.mon = S.mon === i ? null : i; zeichnen(); }, tooltip: tipp(z, false), aria: kz + " je Monat 2027" });
    const m = S.monat, bb = S.kz === "a" && !z.leer ? (() => { const u = knotenUmsatz(); return u ? `, Book-to-Bill ${zahl(kum.hr[m] / u, 2)}` : ""; })() : "";
    v = DK.visual(bKum, { titel: tl(`${kz} kumuliert 2027${name === "Gesamt" ? "" : " – " + name}`, 470 - tw(", Tsd. €", 16)), einheit: "Tsd. €",
      botschaft: z.leer ? "–" : LH.passt([`bis ${RAHMEN.monat(m)} ${te(kum.hr[m])} (${p(kum.hr[m], kum.plan[m])} zum Plan${bb}); Forecast Dez ${te(kum.hr[11])}, Plan ${te(kum.plan[11])}`,
        `bis ${RAHMEN.monat(m)} ${te(kum.hr[m])} (${p(kum.hr[m], kum.plan[m])} zum Plan)${bb}`], 486) });
    LH.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, ...kum, istBis: IST_BIS, fmt: te, beschriften: [S.monat, 11], id: "ku",
      auswahl: S.mon, onClick: i => { S.mon = S.mon === i ? null : i; zeichnen(); }, tooltip: tipp(kum, true), aria: kz + " kumuliert 2027" });
    v = DK.visual(bTab, { titel: `${kz} nach ${S.hier === "p" ? "Produkthierarchie" : "Kunden"}`, einheit: "Tsd. €, Monat und kumuliert ab Januar", botschaft: botschaftTab(A),
      schalter: { optionen: Object.entries(HIER), wert: S.hier, onChange: w => { S.hier = w; S.zeile = null; S.auf.clear(); zeichnen(); } } });
    tabelle(v.flaeche, zeilen(A));
    if (DK._ebenenNeu) DK._ebenenNeu();
  }
  function knotenUmsatz() {                       // Umsatz kumuliert des gewählten Knotens (für Book-to-Bill)
    const alt = S.kz; S.kz = "u"; const A = aggregieren(); S.kz = alt;
    const z = A[S.zeile] || A.G; return z ? LH.sum(z.hr, S.monat) : 0;
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-hier", anker: "links", versatz: [700, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze unter den Titeln nennen Stand und Lücke: Umsatz Januar–Juni 3,4 % unter Plan, zehn von elf Produktgruppen unter Plan, größte Lücke bei den Schubkastenführungen. Sie werden aus den Daten berechnet und folgen allen Datenschnitten. Das Original hatte nur Titel." },
      { nr: 2, ziel: "filter", versatz: [0, 20], regel: "CONDENSE – Eine Seite, drei Kennzahlen", titel: "Kennzahl wählen",
        text: "Umsatz, DB I und Auftragseingang teilen dieselbe Seite: Der Datenschnitt Kennzahl schaltet Diagramme und Hierarchie um. Beim Auftragseingang zeigt der kumulierte Verlauf zusätzlich das Book-to-Bill-Verhältnis. Die Datenschnitte Region, Kundengruppe, Kundentyp und Verkäufer wirken auf alle Visuals." },
      { nr: 3, ziel: "sp-dpl", versatz: [0, -2], regel: "UNIFY – Semantische Notation", titel: "Abweichung nach Wirkung",
        text: "Die Planabweichung steht als Zahl und Balken – blaugrün über, rot unter Plan –, die Vorjahresabweichung als Prozentzahl in denselben Farben. Das Original füllte die Zellen mit einer Rot-Gelb-Grün-Skala („ΩPL%“) und färbte Balken nach dem Vorzeichen." },
      { nr: 4, ziel: "sp-hier", anker: "links", versatz: [222, -4], regel: "STRUCTURE – Hierarchie zeigen", titel: "Aufklappbare Hierarchie",
        text: "Produktgruppe › Artikelgruppe › Artikel (oder Kundengruppe › Kunde, Schalter im Titel) lassen sich über das Dreieck aufklappen; Einrückung statt „+“-Präfixe. Die Objektprojekte bilden eine eigene Gruppe, damit „Gesamt“ dem Umsatz des Start-Cockpits entspricht (128,0 Mio. €)." },
      { nr: 5, ziel: "mo-saeulen", anker: "links", versatz: [330, -24], regel: "EXPRESS – Szenarien vergleichen", titel: "Plan, Ist, Forecast, Vorjahr",
        text: "Plan als Rahmen, Ist anthrazit, Forecast grau, Vorjahr als Strich. Im Original lag der Plan als blaue Linie, der Forecast als gelbe Linie über den Säulen; im kumulierten Diagramm fehlte das Ist ab Juli, das Vorjahr stand als graue Säule ohne Ist daneben." },
      { nr: 6, ziel: "ku-saeulen", anker: "links", versatz: [140, 30], regel: "CHECK – Visuelle Integrität", titel: "Eine Zahlenbasis",
        text: "Diagramme, Gesamtzeile und Hierarchie stammen aus demselben Würfel Kunde × Artikel × Monat: Gesamt Umsatz 128.002 Tsd. € = Start-Cockpit, DB I 20.375 Tsd. € = DB I der Business Units. Im Original passten Diagramme (rund 6.000 Tsd. € je Monat) und Tabelle (1.093 Tsd. €) nicht zusammen, Artikel ergaben nicht die Gruppensummen." },
      { nr: 7, ziel: "gr-kum", anker: "links", versatz: [-20, -2], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Zwei Zeiträume, fünf Spalten",
        text: "Je Zeitraum Vorjahr, Plan, Ist, ΔVJ % und ΔPL; die doppelten Abweichungsspalten (absolut und Prozent für Vorjahr und Plan) und die Planerfüllung „ΩPL%“ entfallen, Details stehen im Tooltip. Filter „Firma“ und „Jahr“ entfallen (ein Unternehmen, Berichtsjahr 2027)." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Kunde × Artikel × Monat (Umsatz, DB I, Auftragseingang je Szenario) wie in der CSV-Datei; Dimensionen Kunde (Kundengruppe, Kundentyp, Region, Verkäufer) und Artikel (Produktgruppe, Artikelgruppe). Kennzahl als Feldparameter.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [0, 20], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) je Merkmal; Feldparameter „Kennzahl“ als Datenschnitt",
        felder: "Kennzahl (Umsatz, DB I, Auftragseingang); Region; Kundengruppe; Kundentyp; Verkäufer; Monat", hinweis: "Verkäufer-Datenschnitt über die Beziehung Kunde → Verkäufer automatisch auf die Region eingeschränkt." },
      { id: "B", ziel: "v-monat", anker: "links", versatz: [470, 0], titel: "Verlauf je Monat", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Plan, Ist/Forecast (Feldparameter); Vorjahr als Linie", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Stichtag)" },
      { id: "C", ziel: "v-kum", anker: "links", versatz: [470, 0], titel: "Verlauf kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: TOTALYTD von Plan, Ist/Forecast und Vorjahr", format: "wie B; Datenbeschriftung nur Stichmonat und Dezember", hinweis: "Book-to-Bill = DIVIDE( [Auftragseingang kum.]; [Umsatz kum.] )." },
      { id: "D", ziel: "v-hier", anker: "links", versatz: [700, 0], titel: "Hierarchie", visual: "Matrix mit Drilldown (Schrittweise erweitern)",
        felder: "Zeilen: Produktgruppe › Artikelgruppe › Artikel bzw. Kundengruppe › Kunde (Lesezeichen für den Schalter); Werte je Zeitraum: Vorjahr, Plan, Ist, ΔVJ %, ΔPL",
        format: "ΔPL mit Datenbalken (positiv/negativ), Schriftfarbe nach Wirkung #00806B / #C62828; Zeitraum „kumuliert“ als Measures mit TOTALYTD", hinweis: "Plan-Auftragseingang = Plan-Umsatz (Annahme des Modells)." },
    ],
    theme: DK.thema(),
    csv: { name: "umsatz_db_auftrag_daten.csv", text: () => {
      const z = ["Monat_2027;Art;Kunde;Kundengruppe;Kundentyp;Region;Verkaeufer;Produktgruppe;Artikelgruppe;Artikel;Umsatz_Ist_FC_TEUR;Umsatz_Plan_TEUR;Umsatz_Vorjahr_TEUR;DB_I_Ist_FC_TEUR;DB_I_Plan_TEUR;DB_I_Vorjahr_TEUR;Auftragseingang_Ist_TEUR;Auftragseingang_Vorjahr_TEUR"];
      const f = v => (v / 1000).toFixed(1).replace(".", ",");
      D.obj.forEach(([k, a], i) => {
        const c = D.kunden[k], ag = D.art[a][2], u = D.u[i], d = D.d[i], ae = D.a[i];
        const kopf = [c[0], D.kundengruppen[c[1]], D.typen[c[3]], D.regionen[c[2]], D.verkaeufer[c[4]][0], D.pg[D.ag[ag][1]], D.ag[ag][0], `${D.art[a][0]} ${D.art[a][1]}`];
        for (let m = 0; m < 12; m++) {
          if (!(u[m] || u[12 + m] || u[24 + m] || d[12 + m] || (ae && (ae[m] || (m < 6 && ae[12 + m]))))) continue;
          z.push([m + 1, m <= IST_BIS ? "Ist" : "Forecast", ...kopf, f(u[12 + m]), f(u[24 + m]), f(u[m]), f(d[12 + m]), f(d[24 + m]), f(d[m]),
                  ae && m <= IST_BIS ? f(ae[12 + m]) : "", ae ? f(ae[m]) : ""].join(";"));
        }
      });
      return z.join("\r\n"); } },
    tabellen: () => {
      const A = aggregieren(), z = A.G || { hr: [], plan: [], vj: [] }, r = zeilen(A);
      return [
        { titel: `${KZ[S.kz]} 2027 je Monat (Tsd. €) – ${S.zeile && A[S.zeile] ? NAME(S.zeile) : "Gesamt"}`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: LH.MON.map((mo, i) => { const x = knoten(A) || z; return [mo + (i <= IST_BIS ? "" : " (FC)"), te(x.hr[i] || 0), te(x.plan[i] || 0), te(x.vj[i] || 0)]; }) },
        { titel: `${KZ[S.kz]} nach ${HIER[S.hier]} (Tsd. €), ${RAHMEN.monat(S.monat)} und kumuliert`, kopf: ["Zeile", "VJ Monat", "Plan Monat", "Ist Monat", "VJ kum.", "Plan kum.", "Ist kum.", "ΔPL kum."],
          zeilen: r.map(x => { const w = werte(x.z); return w ? ["  ".repeat(x.ebene) + x.name, te(w.m.vj), te(w.m.plan), te(w.m.ist), te(w.k.vj), te(w.k.plan), te(w.k.ist), dt(w.k.ist - w.k.plan)] : [x.name, "–", "–", "–", "–", "–", "–", "–"]; }) },
      ];
    },
  });
  vkOptionen();
  zeichnen();
})();
