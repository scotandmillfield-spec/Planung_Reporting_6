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
/* PERSONAL-ANFANG */
/* Gemeinsame Bausteine der Personalseiten (Kap. 3.9, Abb. 3.159–3.177) – Version 1.0.
   Quelle: quellen/kap3/_cockpit/personal_bausteine.js; in die Seiten kopiert mit
   `python3 bereich_personal_a.py --bausteine` – in der Seite nicht ändern. Erwartet DK, RAHMEN und
   DATA.kst [{id, name, b, fert}], DATA.bereiche [Name].
   PERS.schnitte(filter, S, neu) · PERS.ks(S) · PERS.ksVon(key) · PERS.name(S) · PERS.orgZeilen(S, fn) ·
   PERS.tabelle(ziel, o) · PERS.monate(ziel, o) · PERS.wasserfall(ziel, o) · PERS.passt(texte, b) · PERS.csv(kopf, zeilen) */
const PERS = (() => {
  "use strict";
  const { el, sv, tw, zahl, delta, wirkung, FARBE, NBSP } = DK;
  const KST = DATA.kst, BER = DATA.bereiche;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  el("style", {}, document.head, `
    table.ps-tab { border-collapse: collapse; font-size: 14px; table-layout: fixed; }
    .ps-tab th { font-weight: normal; color: var(--muted); text-align: right; padding: 0 6px 3px; white-space: nowrap;
      border-bottom: 1px solid var(--ac); vertical-align: bottom; }
    .ps-tab th.ps-gr { text-align: center; font-weight: bold; color: var(--text); border-bottom: none; padding-bottom: 1px; }
    .ps-tab td { text-align: right; padding: 0 6px; white-space: nowrap; font-variant-numeric: tabular-nums;
      border-bottom: 1px solid #EFEFEF; overflow: hidden; }
    .ps-tab th:first-child, .ps-tab td:first-child { text-align: left; padding-left: 0; }
    .ps-tab td.ps-l { text-align: left; } .ps-tab .ps-li { border-left: 1px solid var(--linie); }
    .ps-tab tr.ps-e0 td { font-weight: bold; border-bottom-color: #9A9A9A; } .ps-tab tr.ps-e1 td:first-child { font-weight: bold; }
    .ps-tab tr.ps-e2 td:first-child { padding-left: 14px; } .ps-tab tr.ps-e3 td:first-child { padding-left: 28px; }
    .ps-tab tr.dk-zeile { cursor: pointer; } .ps-tab tr.dk-zeile:hover td { background: var(--flaeche); }
    .ps-tab tr.dk-blass td { opacity: .32; } .ps-tab td.ps-b { padding: 0 2px; }`);

  /* ---------- Organisation: Datenschnitte Bereich und Kostenstelle ---------- */
  const kstName = i => KST[i].id + " " + KST[i].name;
  function schnitte(filter, S, neu, o = {}) {
    S.bereich = S.bereich ?? "alle"; S.kst = S.kst ?? "alle";
    const kOpt = () => [["alle", "Alle Kostenstellen"], ...KST.map((k, i) => [String(i), kstName(i)])
      .filter(([i]) => S.bereich === "alle" || KST[+i].b === +S.bereich)];
    const sb = DK.schnitt(filter, "Bereich", "dropdown", { optionen: [["alle", "Unternehmen"], ...BER.map((b, i) => [String(i), b])],
      wert: S.bereich, breite: o.bBreite || 150, onChange: w => { S.bereich = w; S.kst = "alle"; fuellen(); S.auswahl = null; neu(); } });
    const sk = DK.schnitt(filter, "Kostenstelle", "dropdown", { optionen: kOpt(), wert: S.kst, breite: o.kBreite || 268,
      onChange: w => { S.kst = w; S.auswahl = null; neu(); } });
    function fuellen() { sk.textContent = ""; kOpt().forEach(([w, t]) => { const op = el("option", { value: w }, sk, t); if (w === S.kst) op.selected = true; }); }
    return { sb, sk };
  }
  const alle = () => KST.map((_, i) => i);
  const ksBereich = b => alle().filter(i => KST[i].b === +b);
  const ks = S => (S.kst !== "alle" ? [+S.kst] : S.bereich !== "alle" ? ksBereich(S.bereich) : alle());
  const ksVon = key => (key === "u" ? alle() : key[0] === "b" ? ksBereich(key.slice(1)) : [+key.slice(1)]);
  const nameVon = key => (key === "u" ? "Unternehmen" : key[0] === "b" ? BER[+key.slice(1)] : kstName(+key.slice(1)));
  const name = S => (S.kst !== "alle" ? kstName(+S.kst) : S.bereich !== "alle" ? "Bereich " + BER[+S.bereich] : "Unternehmen");
  const keyVon = S => (S.kst !== "alle" ? "k" + S.kst : S.bereich !== "alle" ? "b" + S.bereich : "u");
  /* Zeilen Unternehmen › Bereich › Kostenstellen des geöffneten Bereichs; fn(ksListe, key) → werte */
  function orgZeilen(S, fn, o = {}) {
    const offen = S.bereich !== "alle" ? +S.bereich : (o.offen ?? 0);
    const z = [{ key: "u", label: "Unternehmen", ebene: 0, werte: fn(alle(), "u") }];
    BER.forEach((b, bi) => {
      const kk = ksBereich(bi).filter(o.nur || (() => true));
      if (!kk.length) return;
      z.push({ key: "b" + bi, label: b, ebene: 1, werte: fn(kk, "b" + bi) });
      if (bi === offen && (kk.length > 1 || o.immer)) kk.forEach(i => z.push({ key: "k" + i, label: kstName(i), ebene: 2, werte: fn([i], "k" + i) }));
    });
    return z;
  }

  /* ---------- Tabelle: Spaltentypen zahl (fmt), text, delta (Balken nach Wirkung), balken (ab Null) ---------- */
  function tabelle(ziel, o) {
    ziel.textContent = "";
    const zh = o.zeilenhoehe || 17;
    const t = el("table", { class: "ps-tab", style: `width:${o.breite}px` }, ziel);
    const cg = el("colgroup", {}, t);
    const rest = o.breite - o.spalten.slice(1).reduce((s, c) => s + c.breite, 0);
    o.spalten.forEach((c, j) => el("col", { style: `width:${j ? c.breite : rest}px` }, cg));
    const th = el("thead", {}, t);
    if (o.gruppen) {
      const tr = el("tr", {}, th); el("th", {}, tr, "");
      o.gruppen.forEach(([text, n]) => el("th", { colspan: n, class: "ps-gr" + (text ? " ps-li" : "") }, tr, text));
    }
    const kopf = el("tr", {}, th);
    o.spalten.forEach((c, j) => {
      const h = el("th", { class: c.linie ? "ps-li" : "", style: c.typ === "text" ? "text-align:left" : c.typ === "delta" || c.typ === "balken" ? "text-align:center" : "" }, kopf, c.titel);
      if (c.id) h.id = c.id;
    });
    const tb = el("tbody", {}, t);
    const span = {};
    o.spalten.forEach(c => {
      if (c.typ !== "delta" && c.typ !== "balken") return;
      const w = o.zeilen.filter(z => z.ebene >= (c.skalaAb ?? 1) && z.werte[c.key] != null).map(z => z.werte[c.key]);
      span[c.key] = { neg: Math.max(0, ...w.map(v => -v)), pos: Math.max(0, ...w) };
    });
    o.zeilen.forEach(z => {
      const blass = o.auswahl != null && o.auswahl !== z.key;
      const tr = el("tr", { class: `ps-e${z.ebene}` + (z.klick === false ? "" : " dk-zeile") + (blass ? " dk-blass" : "") }, tb);
      if (z.id) tr.id = z.id;
      o.spalten.forEach((c, j) => {
        const st = `height:${zh}px;line-height:${zh - 1}px`, cl = c.linie ? "ps-li " : "";
        if (j === 0) { el("td", { style: st, title: z.label }, tr, z.label); return; }
        const v = z.werte[c.key];
        if (c.typ === "text") { el("td", { class: cl + "ps-l", style: st }, tr, v ?? ""); return; }
        if (c.typ !== "delta" && c.typ !== "balken") { el("td", { class: cl, style: st }, tr, v == null ? "–" : c.fmt(v)); return; }
        const td = el("td", { class: cl + "ps-b", style: st }, tr);
        const W = c.breite - 4, H = zh - 2, svg = sv("svg", { width: W, height: H, style: "display:block" }, td);
        const txtW = c.textBreite || 52, sp = span[c.key], grenze = z.ebene < (c.skalaAb ?? 1);
        const k = (W - txtW - 4) / Math.max(sp.neg + sp.pos, 1e-9), mitte = txtW + 2 + sp.neg * k;
        const kl = v == null || c.typ === "balken" ? "neutral" : wirkung(v, c.richtung, c.nk ?? 1);
        const farbe = c.typ === "balken" ? FARBE.ist : kl === "neutral" ? (c.richtung ? "var(--text)" : FARBE.ist) : FARBE[kl];
        sv("text", { x: txtW - 5, y: H / 2, dy: "0.35em", "text-anchor": "end",
                     style: `font-size:14px;fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]};font-weight:${z.ebene === 0 ? "bold" : "normal"}` },
           svg, v == null ? "–" : c.fmt ? c.fmt(v) : delta(v, c.nk ?? 1));
        if (v != null && !grenze) { const b = Math.min(Math.abs(v) * k, W - txtW - 4);
          sv("rect", { x: v >= 0 ? mitte : mitte - b, y: (H - 9) / 2, width: b, height: 9, fill: farbe }, svg); }
        sv("line", { x1: mitte, x2: mitte, y1: 1, y2: H - 1, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      });
      if (z.klick !== false && o.onClick) tr.addEventListener("click", () => o.onClick(z.key));
      if (z.klick !== false && o.tooltip) RAHMEN.tooltip(tr, () => o.tooltip(z));
    });
    return t;
  }

  /* ---------- Monatssäulen 2027: Ist anthrazit / Forecast grau, Plan als Rahmen daneben, Vorjahr als Strich ----------
     o: {breite, hoehe, werte[12], plan[12]?, vj[12]?, istBis, fmt, auswahl, onClick(i), tooltip(i), rechts?: [[text, wert, klasse]],
         stapel?: [[..12], …] mit stapelNamen (Segmente einer Säule, statt werte), abw?: true (ΔPlan-Zeile über den Säulen), id} */
  function monate(ziel, o) {
    const W = o.breite, H = o.hoehe, n = 12;
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": o.aria || "Monatswerte" }, ziel);
    const links = o.stapel ? Math.ceil(Math.max(...o.stapelNamen.map(t => tw(t)))) + 10 : 0;
    const rechts = o.rechts ? Math.ceil(Math.max(...o.rechts.map(r => tw(r[0])))) + 14 : 0;
    const abwH = o.abw ? (o.abwH || 34) : 0, aMit = abwH / 2, aAmp = Math.max(3, abwH / 2 - 14), oben = 18 + abwH, unten = 20, PW = W - links - rechts, PH = H - oben - unten;
    const sum = i => (o.stapel ? (o.stapel.every(r => r[i] == null) ? null : o.stapel.reduce((s, r) => s + (r[i] || 0), 0)) : o.werte[i]);
    const alleW = [...Array(n).keys()].map(sum).concat(o.plan || [], o.vj || []).filter(v => v != null);
    const max = Math.max(...alleW, 1e-9) * 1.02, sy = v => oben + PH - v / max * PH;
    const slot = PW / n, bw = Math.min(24, slot * (o.plan ? 0.36 : 0.6)), vb = o.plan ? bw + 3 : bw / 2 + 4;
    const gS = sv("g", { id: o.id || "ps-saeulen" }, svg);
    let dMax = 1e-9;
    if (o.abw) for (let i = 0; i < n; i++) if (o.plan[i] != null && sum(i) != null) dMax = Math.max(dMax, Math.abs(sum(i) - o.plan[i]));
    for (let i = 0; i < n; i++) {
      const v = sum(i);
      if (v == null) { const cx0 = links + slot * i + slot / 2;
        if (o.vj && o.vj[i] != null) sv("line", { x1: cx0 - vb, x2: cx0 + vb, y1: sy(o.vj[i]), y2: sy(o.vj[i]), stroke: "var(--py)", "stroke-width": 3 }, svg);
        sv("text", { x: cx0, y: H - 4, "text-anchor": "middle", class: "muted" }, svg, MON[i]); continue; }
      const cx = links + slot * i + slot / 2, blass = o.auswahl != null && o.auswahl !== i, fc = i > o.istBis;
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (blass ? " dk-blass" : "") }, gS);
      const x = o.plan ? cx + 1 : cx - bw / 2;
      if (o.plan && o.plan[i] != null) sv("rect", { x: cx - bw - 1 + 0.5, y: sy(o.plan[i]) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(o.plan[i]) - 1),
        fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      if (o.stapel) { let y = sy(0);
        o.stapel.forEach((r, s) => { const h = (r[i] || 0) / max * PH;
          sv("rect", { x, y: y - h, width: bw, height: h, fill: fc ? FARBE.fc : FARBE.ist }, g);
          if (s > 0) sv("line", { x1: x - 1, x2: x + bw + 1, y1: y, y2: y, stroke: "#FFFFFF", "stroke-width": 2 }, g);
          if (i === 0 && h >= 14) sv("text", { x: links - 8, y: y - h / 2, dy: "0.35em", "text-anchor": "end", class: "muted" }, svg, o.stapelNamen[s]);
          y -= h; });
      } else sv("rect", { x, y: sy(v), width: bw, height: sy(0) - sy(v), fill: fc ? FARBE.fc : FARBE.ist }, g);
      if (o.vj && o.vj[i] != null) sv("line", { x1: cx - vb, x2: cx + vb, y1: sy(o.vj[i]), y2: sy(o.vj[i]), stroke: "var(--py)", "stroke-width": 3 }, g);
      const top = Math.min(sy(v), o.plan && o.plan[i] != null ? sy(o.plan[i]) : 1e9, o.vj && o.vj[i] != null ? sy(o.vj[i]) - 2 : 1e9);
      sv("text", { x: x + bw / 2, y: top - 4, "text-anchor": "middle",
                   style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (i === o.istBis ? ";font-weight:bold" : "") }, g, o.fmt(v));
      if (o.abw && o.plan[i] != null) { const d = v - o.plan[i], h = Math.abs(d) / dMax * aAmp, y0 = aMit;
        const kl = wirkung(d, o.richtung || 0, o.nkAbw ?? 1), f = kl === "neutral" ? (fc ? FARBE.fc : FARBE.ist) : FARBE[kl];
        sv("rect", { x: cx - 5, y: d >= 0 ? y0 - h : y0, width: 10, height: h, fill: f }, g);
        const ta = (o.fmtAbw || (x => delta(x, 1)))(d), oben = d >= 0 || ta[0] === "±";
        sv("text", { x: cx, y: oben ? y0 - h - 3 : y0 + h + 12, "text-anchor": "middle", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, ta); }
      sv("text", { x: cx, y: H - 4, "text-anchor": "middle", style: i === o.istBis ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(i));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(i));
    }
    sv("line", { x1: links, x2: links + PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    if (o.abw) { sv("line", { x1: links, x2: links + PW, y1: aMit + 0.5, y2: aMit + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      if (rechts) sv("text", { x: links + PW + 10, y: aMit, dy: "0.35em", class: "muted" }, svg, o.abwTitel || "ΔPlan"); }
    if (o.rechts) { let yl = -99;
      o.rechts.slice().sort((a, b) => b[1] - a[1]).forEach(([text, wert, kl]) => { const y = Math.max(sy(wert), yl + 17); yl = y;
        sv("text", { x: links + PW + 10, y, dy: "0.35em", class: kl || "" }, svg, text); }); }
    return svg;
  }

  /* ---------- Wasserfall (senkrecht): schritte [{label, wert, summe?, teile?: [ist, fc], plan?}] ---------- */
  function wasserfall(ziel, o) {
    const W = o.breite, H = o.hoehe, n = o.schritte.length, oben = 18, unten = o.zweizeilig ? 36 : 20, PH = H - oben - unten;
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": o.aria || "Wasserfall" }, ziel);
    let lauf = 0; const pos = o.schritte.map(s => { if (s.summe) { lauf = s.wert; return [0, s.wert]; } const a = lauf; lauf += s.wert; return [a, lauf]; });
    const ohne0 = pos.flatMap((p, i) => (o.schritte[i].summe ? [p[1]] : p)), hiP = Math.max(...ohne0, 1e-9), loP = Math.min(...ohne0);
    let min = Math.min(0, loP);
    const bruch = o.bruch && loP > 0 && loP - (hiP - loP) * 0.6 > hiP * 0.15;     // Achsenbruch nur bei großem Sockel
    if (bruch) min = loP - (hiP - loP) * 0.6;
    const max = hiP + (hiP - min) * 0.03;
    const sy = v => oben + PH - (v - min) / (max - min) * PH, slot = W / n, bw = Math.min(56, slot * 0.58);
    const g0 = sv("g", { id: o.id || "ps-wasserfall" }, svg);
    o.schritte.forEach((s, i) => {
      const cx = slot * i + slot / 2, [a, b] = pos[i], y1 = sy(Math.max(a, b)), y2 = sy(Math.max(min, Math.min(a, b)));
      const g = sv("g", {}, g0);
      if (s.plan) sv("rect", { x: cx - bw / 2 + 0.5, y: y1 + 0.5, width: bw - 1, height: Math.max(0, y2 - y1 - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      else if (s.teile && Math.abs(s.wert) > 1e-9) { const hi = (y2 - y1) * Math.abs(s.teile[0] / s.wert), unten1 = s.wert < 0;
        sv("rect", { x: cx - bw / 2, y: unten1 ? y1 : y2 - hi, width: bw, height: hi, fill: FARBE.ist }, g);
        sv("rect", { x: cx - bw / 2, y: unten1 ? y1 + hi : y1, width: bw, height: y2 - y1 - hi, fill: FARBE.fc }, g);
      } else sv("rect", { x: cx - bw / 2, y: y1, width: bw, height: Math.max(y2 - y1, s.summe ? 0 : 1), fill: s.farbe || (s.fc ? FARBE.fc : FARBE.ist) }, g);
      if (bruch && s.summe) { const yb = sy(min) - 14;               // Bruchzeichen: zwei weiße Schrägstriche
        [0, 5].forEach(d => sv("line", { x1: cx - bw / 2 - 2, x2: cx + bw / 2 + 2, y1: yb + d + 4, y2: yb + d - 4, stroke: "#FFFFFF", "stroke-width": 2 }, g)); }
      sv("text", { x: cx, y: (s.wert < 0 && !s.summe ? y2 + 14 : y1 - 4), "text-anchor": "middle", style: s.summe ? "font-weight:bold" : "" }, g,
         s.summe ? o.fmt(s.wert) : (o.fmtDelta || (v => delta(v, 1)))(s.wert));
      if (i < n - 1) { const ye = sy(o.schritte[i + 1].summe ? b : b); sv("line", { x1: cx + bw / 2, x2: cx + slot - bw / 2, y1: ye + 0.5, y2: ye + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, g); }
      const zl = String(s.label).split("|");
      zl.forEach((t, j) => sv("text", { x: cx, y: H - unten + 15 + j * 16, "text-anchor": "middle", class: s.summe ? "" : "muted" }, g, t));
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: H, fill: "transparent" }, g);
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(s, i));
    });
    sv("line", { x1: 0, x2: W, y1: sy(min) + 0.5, y2: sy(min) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return svg;
  }

  /* ---------- KPI-Raster (Karten in mehreren Zeilen): items wie DK.kpis ---------- */
  function kpiRaster(ziel, items, spalten = 2) {
    ziel.textContent = "";
    const w = el("div", { style: `display:grid;grid-template-columns:repeat(${spalten},1fr);row-gap:10px` }, ziel);
    items.forEach((k, i) => {
      const c = el("div", { class: "dk-kpi", style: i % spalten ? "" : "border-left:none;padding-left:0" }, w);
      if (k.id) c.id = k.id;
      el("div", { class: "dk-kpi-label" }, c, k.label);
      const wz = el("div", { class: "dk-kpi-wert" }, c, k.wert);
      if (k.einheit) el("span", { class: "dk-kpi-einheit" }, wz, k.einheit);
      const d = el("div", { class: "dk-kpi-delta" }, c, (k.bezug ?? "ΔVJ") + " ");
      el("b", { class: k.klasse || "neutral" }, d, k.delta);
    });
  }

  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const dez = v => (v == null ? "" : String(v).replace(".", ","));
  const csv = (kopf, zeilen) => [kopf.join(";"), ...zeilen.map(z => z.map(dez).join(";"))].join("\r\n");
  const q = (a, b) => (b ? a / b : null);
  const pz = (v, nk = 1) => (v == null ? "–" : zahl(v * 100, nk) + NBSP + "%");
  const pp = (d, nk = 1) => (d == null ? "–" : delta(d * 100, nk, NBSP + "%-Pkt."));
  const NACHBAU_INTRO = "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. ";
  return { MON, KST, BER, schnitte, ks, ksVon, ksBereich, alle, name, nameVon, keyVon, kstName, orgZeilen, tabelle, monate, wasserfall, kpiRaster, passt, csv, dez, q, pz, pp, NACHBAU_INTRO };
})();
/* PERSONAL-ENDE */
/* Abb. 3.162 „Personal: Bestandsplanung“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Planbestandsprognose 2027 in FTE: Bestand 01.01. − Abgänge (planmäßig, unplanmäßig) + Zugänge (planmäßig, Ersatz)
   = Plan-Bestand 31.12.; dazu Mehrarbeit als FTE-Äquivalent. Bewegungen Januar–Juni Ist (anthrazit), Juli–Dezember
   Erwartung (grau). Tabelle Unternehmen › Bereich › Kostenstelle, für kleine Kostenstellen bis auf Personen (erfundene
   Personalnummern). Daten: bestandsplanung.json (daten_bestandsplanung.py; Bereichsmodul Personal). */
(() => {
  "use strict";
  const { zahl, delta } = DK;
  const F = DATA.felder, P = DATA.plan, PE = DATA.personen, KST = PERS.KST, BER = PERS.BER;
  const ix = Object.fromEntries(F.map((f, i) => [f, i]));
  const S = { bereich: "alle", kst: "alle", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = key => { S.auswahl = S.auswahl === key ? null : key; zeichnen(); };
  const sum = (kk, f) => kk.reduce((s, k) => s + P[k][ix[f]], 0);
  const org = () => (S.auswahl && S.auswahl[0] !== "p" ? S.auswahl : PERS.keyVon(S));
  const f1 = v => zahl(v, 1), d1 = v => delta(v, 1);
  function werte(kk) {
    const w = {}; F.forEach(f => { w[f] = sum(kk, f); });
    w.ap = w.abgang_plan_ist + w.abgang_plan_fc; w.au = w.abgang_unplan_ist + w.abgang_unplan_fc;
    w.zp = w.zugang_plan_ist + w.zugang_plan_fc; w.ze = w.zugang_ersatz_ist + w.zugang_ersatz_fc;
    w.mb = w.bestand_3112 + w.mehrarbeit_fte;
    return w;
  }
  const zw = w => ({ b0: w.bestand_0101, ap: w.ap, au: w.au, zp: w.zp, ze: w.ze, b6: w.bestand_3006, b12: w.bestand_3112, mf: w.mehrarbeit_fte, mb: w.mb });

  const L = RAHMEN.seite({ legende: ["ist", "fc"], untertitel: "Unternehmen · FTE · 2027" });
  PERS.schnitte(L.filter, S, zeichnen);
  const info = DK.el("div", { class: "dk-schnitt" }, L.filter);
  DK.el("label", {}, info, "Kennzahl, Jahr"); DK.el("div", { style: "height:30px;line-height:30px" }, info, "FTE, 2027 (Ist bis Juni, Erwartung Juli–Dezember)");
  const bK = DK.box("v-kpi", 16, 132, 196, 216), bW = DK.box("v-wasserfall", 232, 130, 776, 220);
  DK.haarlinie(358);
  const bT = DK.box("v-tabelle", 16, 366, 992, 276);

  function kpis(w) {
    return [
      { id: "k-plan", label: "Plan-Bestand 31.12.", wert: f1(w.bestand_3112), einheit: "FTE", bezug: "zum 01.01.", delta: d1(w.bestand_3112 - w.bestand_0101) },
      { id: "k-ab", label: "Abgänge 2027", wert: f1(-(w.ap + w.au)), einheit: "FTE", bezug: "davon Ist", delta: f1(-(w.abgang_plan_ist + w.abgang_unplan_ist)) },
      { id: "k-zu", label: "Zugänge 2027", wert: f1(w.zp + w.ze), einheit: "FTE", bezug: "davon Ist", delta: f1(w.zugang_plan_ist + w.zugang_ersatz_ist) },
    ];
  }
  function schritte(w) {
    return [
      { label: "Bestand|01.01.2027", wert: w.bestand_0101, summe: true },
      { label: "Abgang|planmäßig", wert: w.ap, teile: [w.abgang_plan_ist, w.abgang_plan_fc] },
      { label: "Abgang|unplanmäßig", wert: w.au, teile: [w.abgang_unplan_ist, w.abgang_unplan_fc] },
      { label: "Zugang|planmäßig", wert: w.zp, teile: [w.zugang_plan_ist, w.zugang_plan_fc] },
      { label: "Zugang|Ersatz", wert: w.ze, teile: [w.zugang_ersatz_ist, w.zugang_ersatz_fc] },
      { label: "Plan-Bestand|31.12.2027", wert: w.bestand_3112, summe: true, fc: true },
      { label: "Mehrarbeit|(FTE)", wert: w.mehrarbeit_fte, teile: [w.mehrarbeit_fte_ist, w.mehrarbeit_fte - w.mehrarbeit_fte_ist] },
      { label: "Plan-Bestand|+ Mehrarbeit", wert: w.mb, summe: true, fc: true },
    ];
  }
  function botschaftW(w, name) {
    const ab = -(w.ap + w.au), zu = w.zp + w.ze;
    return PERS.passt([`${name}: ${f1(ab)} FTE Abgänge (${f1(-w.au)} unplanmäßig) und ${f1(zu)} FTE Zugänge – Plan-Bestand ${f1(w.bestand_3112)} FTE (${d1(w.bestand_3112 - w.bestand_0101)}); Mehrarbeit entspricht weiteren ${f1(w.mehrarbeit_fte)} FTE`,
      `${name}: ${f1(ab)} FTE Abgänge, ${f1(zu)} FTE Zugänge – Plan-Bestand ${f1(w.bestand_3112)} FTE (${d1(w.bestand_3112 - w.bestand_0101)})`], 776);
  }
  const SP = [{ key: "l", titel: "Bereich › Kostenstelle › Person" }, { key: "b0", titel: "01.01.", breite: 84, fmt: f1, linie: true },
    { key: "ap", titel: "planmäßig", breite: 88, fmt: d1, linie: true }, { key: "au", titel: "unplanmäßig", breite: 96, fmt: d1, id: "sp-au" },
    { key: "zp", titel: "planmäßig", breite: 88, fmt: d1, linie: true }, { key: "ze", titel: "Ersatz", breite: 80, fmt: d1 },
    { key: "b6", titel: "30.06. (Ist)", breite: 90, fmt: f1, linie: true }, { key: "b12", titel: "31.12. (Plan)", breite: 96, fmt: f1, id: "sp-b12" },
    { key: "mf", titel: "FTE", breite: 64, fmt: f1, linie: true }, { key: "mb", titel: "Plan + Mehrarb.", breite: 112, fmt: f1 }];
  const GRP = [["Bestand", 1], ["Abgang", 2], ["Zugang", 2], ["Bestand", 2], ["Mehrarbeit", 2]];
  function zeilen() {
    const z = [], zeile = (key, label, ebene, kk) => z.push({ key, label, ebene, werte: zw(werte(kk)) });
    if (S.kst !== "alle" && PE[+S.kst]) {
      const k = +S.kst, b = P[k];
      zeile("k" + k, PERS.kstName(k), 0, [k]);
      PE[k].forEach(p => z.push({ key: "p" + p[0], label: `${p[0]} · ${p[1]}`, ebene: 3, hinweis: p[8],
        werte: { b0: p[2], ap: p[3], au: p[4], zp: p[5], ze: p[6], b6: p[7], b12: p[2] + p[3] + p[4] + p[5] + p[6], mf: null, mb: null } }));
      z.push({ key: "x1", label: "Erwartete unplanmäßige Abgänge Juli–Dezember", ebene: 3, klick: false,
        werte: { b0: null, ap: null, au: b[ix.abgang_unplan_fc], zp: null, ze: null, b6: null, b12: b[ix.abgang_unplan_fc], mf: null, mb: null } });
      z.push({ key: "x2", label: "Geplante Zugänge Juli–Dezember (Stellen offen)", ebene: 3, klick: false,
        werte: { b0: null, ap: null, au: null, zp: b[ix.zugang_plan_fc], ze: b[ix.zugang_ersatz_fc], b6: null, b12: b[ix.zugang_plan_fc] + b[ix.zugang_ersatz_fc], mf: null, mb: null } });
    } else if (S.bereich !== "alle" || S.kst !== "alle") {
      const bi = S.kst !== "alle" ? KST[+S.kst].b : +S.bereich;
      zeile("u", "Unternehmen", 0, PERS.alle()); zeile("b" + bi, BER[bi], 1, PERS.ksBereich(bi));
      PERS.ksBereich(bi).forEach(k => zeile("k" + k, PERS.kstName(k), 2, [k]));
    } else { zeile("u", "Unternehmen", 0, PERS.alle()); BER.forEach((b, bi) => zeile("b" + bi, b, 1, PERS.ksBereich(bi))); }
    return z;
  }
  function botschaftT(z) {
    const kz = z.filter(x => x.ebene >= 1 && x.ebene <= 2 && x.key[0] !== "p");
    const pz = z.filter(x => x.key[0] === "p");
    if (pz.length) { const ab = pz.filter(x => x.werte.ap < 0 || x.werte.au < 0), zu = pz.filter(x => x.werte.zp > 0 || x.werte.ze > 0);
      return `${pz.length} Personen: ${ab.length} Abgänge, ${zu.length} Zugänge bis Juni; ${S.kst !== "alle" ? "offene Zugänge und erwartete Abgänge als eigene Zeilen" : ""}`; }
    const basis = kz.filter(x => x.ebene === (kz.some(x => x.ebene === 2) ? 2 : 1));
    const hi = basis.reduce((a, b) => (b.werte.au < a.werte.au ? b : a));
    return PERS.passt([`Unplanmäßige Abgänge ${f1(-z[0].werte.au)} FTE, davon ${hi.label} ${f1(-hi.werte.au)} FTE; Ersatz ${f1(z[0].werte.ze)} FTE – Kostenstellen bis 10 Köpfe zeigen die Personenebene`,
      `Unplanmäßige Abgänge ${f1(-z[0].werte.au)} FTE, davon ${hi.label} ${f1(-hi.werte.au)} FTE`], 992);
  }

  function zeichnen() {
    L.kopfNeu({ untertitel: `${PERS.name(S)} · FTE · 2027: Ist bis Juni, Erwartung Juli–Dezember` });
    const key = org(), kk = PERS.ksVon(key), w = werte(kk), name = PERS.nameVon(key);
    PERS.kpiRaster(bK, kpis(w), 1);
    let v = DK.visual(bW, { titel: `Planbestandsprognose 2027 – ${name}`, einheit: "FTE", botschaft: botschaftW(w, name) });
    PERS.wasserfall(v.flaeche, { breite: v.breite, hoehe: v.hoehe, schritte: schritte(w), zweizeilig: true, bruch: true, fmt: f1, fmtDelta: d1,
      tooltip: (s, i) => [s.label.replace("|", " "), s.summe ? `${f1(s.wert)} FTE` : `${d1(s.wert)} FTE`,
        s.teile ? `davon Ist Januar–Juni ${d1(s.teile[0])}, Erwartung Juli–Dezember ${d1(s.teile[1])}` : (i === 5 ? "= Forecast Dezember 2027 des Personalmodells" : ""),
        i === 6 ? "Mehrarbeitsstunden 2027 / Sollstunden je FTE" : ""] });
    const z = zeilen();
    v = DK.visual(bT, { titel: "Bestandsplanung nach Bereichen, Kostenstellen und Personen", einheit: "FTE 2027", botschaft: botschaftT(z) });
    PERS.tabelle(v.flaeche, { breite: 992, zeilenhoehe: z.length > 11 ? 15 : 16, spalten: SP, gruppen: GRP, zeilen: z, auswahl: S.auswahl, onClick: waehlen,
      tooltip: x => [x.label, `Bestand 01.01. ${x.werte.b0 == null ? "–" : f1(x.werte.b0)} · Ist 30.06. ${x.werte.b6 == null ? "–" : f1(x.werte.b6)} · Plan 31.12. ${f1(x.werte.b12)}`,
        `Abgänge ${f1((x.werte.ap || 0) + (x.werte.au || 0))} · Zugänge ${f1((x.werte.zp || 0) + (x.werte.ze || 0))}`, x.hinweis || "", x.key[0] === "p" ? "Klick hebt die Person hervor" : "Klick zeigt die Prognose dieser Zeile"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-wasserfall", anker: "links", versatz: [520, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage zur Prognose",
        text: "Über dem Wasserfall steht, wie viele Abgänge zu ersetzen sind und wo der Bestand am Jahresende landet; die Tabelle nennt die Kostenstelle mit den meisten unplanmäßigen Abgängen. Das Original zeigte nur „Plan-Bestand 5,4“." },
      { nr: 2, ziel: "ps-wasserfall", anker: "links", versatz: [130, 60], regel: "UNIFY – Semantische Notation", titel: "Ist und Erwartung getrennt",
        text: "Jede Bewegung teilt sich in Ist Januar–Juni (anthrazit) und Erwartung Juli–Dezember (grau); der Plan-Bestand ist als Forecast grau. Im Original waren Abgänge orange, Zugänge blau und Summen grau – Farben nach Vorzeichen, ohne Unterschied zwischen Ist und Prognose." },
      { nr: 3, ziel: "v-wasserfall", versatz: [-40, 40], regel: "EXPRESS – Passende Darstellung", titel: "Wasserfall mit markiertem Achsenbruch",
        text: "Damit Bewegungen von 20 FTE neben einem Bestand von 1.150 FTE sichtbar bleiben, ist die Achse gekürzt – die Summensäulen tragen dafür ein Bruchzeichen (zwei weiße Schrägstriche); bei kleinen Kostenstellen beginnt der Wasserfall bei null. Gitternetz und Achse entfallen, alle Werte stehen an den Säulen. Mehrarbeit wird als FTE-Äquivalent addiert (Mehrarbeitsstunden / Sollstunden je FTE)." },
      { nr: 4, ziel: "v-kpi", versatz: [-10, 0], regel: "CONDENSE – Informationsdichte", titel: "Drei Kennzahlen mit Bezug",
        text: "Neben dem Plan-Bestand stehen Abgänge und Zugänge des Jahres mit dem bereits eingetretenen Ist-Anteil. So ist ablesbar, wie viel der Prognose noch Erwartung ist." },
      { nr: 5, ziel: "sp-b12", regel: "CHECK – Visuelle Integrität", titel: "Abgestimmt auf Ist und Forecast",
        text: "Bestand 01.01. (1.151,2 FTE) und Ist 30.06. (1.154,4 FTE) stammen aus den Einzelsätzen, der Plan-Bestand 31.12. ist der Forecast des Personalmodells; Bestand + Bewegungen = Plan-Bestand in jeder Zeile. Im Original ergab 1.162,9 − 22,5 − 20,2 + 15,6 + 2,3 nicht 1.138,1." },
      { nr: 6, ziel: "sp-au", regel: "STRUCTURE – Inhalte ordnen", titel: "Unternehmen › Bereich › Kostenstelle › Person",
        text: "Die Zeilen folgen der Organisation; für Kostenstellen bis 10 Köpfe (z. B. 1200 Finanzen und Controlling) zeigt die Auswahl der Kostenstelle die Personen mit erfundener Personalnummer und Beruf, Gründe im Tooltip. Offene Zugänge und erwartete unplanmäßige Abgänge stehen als eigene Zeilen." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel und Zierrat",
        text: "Stempel, Verlaufsfläche, Achsengitter und die doppelte Beschriftung „KST 1 – FTE“ entfallen; der Kopf nennt Auswahl, Kennzahl und Zeitbezug." },
    ],
    nachbauIntro: PERS.NACHBAU_INTRO + "Datenmodell: Bewegungstabelle Personalbestand (Personalnummer, Kostenstelle, Datum, Bewegungsart planmäßiger/unplanmäßiger Abgang, planmäßiger Zugang/Ersatz, FTE, Ist/Erwartung), Bestand zum Stichtag, Mehrarbeitsstunden; Dimension Kostenstelle mit Bereich.",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) für Bereich und Kostenstelle", felder: "Kostenstelle[Bereich], Kostenstelle[Name]" },
      { id: "B", ziel: "v-kpi", versatz: [-10, 0], titel: "Kennzahlen", visual: "Karte (neu) mit Referenzbeschriftung", felder: "Plan-Bestand = [Bestand 01.01.] + SUM(Bewegungen[FTE]); Referenz: davon Ist (Bewegungsdatum ≤ Stichtag)" },
      { id: "C", ziel: "v-wasserfall", versatz: [-40, 0], titel: "Planbestandsprognose", visual: "Wasserfalldiagramm",
        felder: "Kategorie: Bewegungsart (feste Reihenfolge); Aufschlüsselung: Ist/Erwartung; Werte: FTE", format: "Steigerung/Rückgang #3A3F44 (Ist) und #8F8F8F (Erwartung) über die Aufschlüsselung; Summe #8F8F8F",
        hinweis: "Die Summe „Plan-Bestand + Mehrarbeit“ als zweites Wasserfalldiagramm oder als Säule daneben; das Standard-Wasserfalldiagramm kennt nur eine Gesamtsäule." },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Tabelle", visual: "Matrix", felder: "Zeilen: Bereich › Kostenstelle › Personalnummer; Werte: Bestand 01.01., Bewegungen, Ist 30.06., Plan-Bestand 31.12., Mehrarbeit (FTE)", format: "Zeilenzwischensummen oben, Personenebene nur bei Drilldown" },
    ],
    theme: DK.thema(),
    csv: { name: "bestandsplanung_daten.csv", text: () => { const z = KST.map((k, i) => [BER[k.b], PERS.kstName(i), ...P[i]]), y = [];
      PE.forEach((pz, i) => (pz || []).forEach(p => y.push([PERS.kstName(i), ...p])));
      return PERS.csv(["Bereich", "Kostenstelle", ...F], z) + "\r\n\r\n" + PERS.csv(["Kostenstelle", "Personalnummer", "Beruf", "FTE_0101", "Abgang_planmaessig", "Abgang_unplanmaessig", "Zugang_planmaessig", "Zugang_Ersatz", "FTE_3006", "Hinweis"], y); } },
    tabellen: () => { const key = org(), w = werte(PERS.ksVon(key)), z = zeilen(), fm = v => (v == null ? "–" : f1(v));
      return [
        { titel: `Planbestandsprognose 2027 – ${PERS.nameVon(key)} (FTE)`, kopf: ["Schritt", "Wert", "davon Ist", "davon Erwartung"],
          zeilen: schritte(w).map(s => [s.label.replace("|", " "), s.summe ? f1(s.wert) : d1(s.wert), s.teile ? d1(s.teile[0]) : "–", s.teile ? d1(s.teile[1]) : "–"]) },
        { titel: "Bestandsplanung nach Zeilen (FTE)", kopf: ["Zeile", "Bestand 01.01.", "Abgang planmäßig", "Abgang unplanmäßig", "Zugang planmäßig", "Zugang Ersatz", "Bestand 30.06.", "Plan-Bestand 31.12.", "Mehrarbeit FTE", "Plan + Mehrarbeit"], zeilen: z.map(x => [x.label, ...SP.slice(1).map(s => fm(x.werte[s.key]))]) }];
    },
  });
  zeichnen();
})();
