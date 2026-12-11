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
/* Abb. 3.172 „Personal: Produktivitätsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Produktivität der Fertigung und des Montageservice Januar–Juni 2027: Chargeable ratio, Produktivität,
   Anwesenheits- und Weiterbildungsquote; Chargeable ratio bzw. Produktivität je Monat 2027 mit Plan, Vorjahr und
   Abweichung; Tabelle je Kostenstelle (Anwesenheit, Erfassung, abrechenbare Stunden, Quoten) und Zeitverwendung
   nach Tätigkeitsart. Daten: produktivitaet.json (daten_produktivitaet.py; Basismodell + Bereichsmodul Personal).
   Klick auf Zeile, Tätigkeit oder Monat filtert bzw. hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP } = DK, { MON } = PERS;
  const KS = DATA.ks, W = DATA.werte, KST = PERS.KST;
  const FERT = KS.map((k, j) => j).filter(j => KST[KS[j]].fert), PROJ = KS.map((k, j) => j).filter(j => !KST[KS[j]].fert);
  const S = { kst: "f", kz: "cr", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const aw = typ => (S.auswahl && S.auswahl.typ === typ ? S.auswahl.key : null);
  const jsVon = key => (key === "f" ? FERT : [+key.slice(1)]);
  const nameVon = key => (key === "f" ? "Fertigung" : PERS.kstName(KS[+key.slice(1)]));
  const sichtKey = () => (aw("org") != null ? aw("org") : S.kst);
  const s = (sz, f, js, a, b) => js.reduce((x, j) => { let t = 0; for (let i = a; i <= b; i++) t += W[sz][f][j][i]; return x + t; }, 0);
  function q(sz, js, a, b) { const so = s(sz, "soll", js, a, b), ist = s(sz, "ist", js, a, b), pr = s(sz, "produktiv", js, a, b), ind = s(sz, "indirekt", js, a, b);
    return { cr: ist ? (pr + ind) / ist * 100 : null, pq: so ? pr / so * 100 : null, aq: so ? ist / so * 100 : null }; }
  function werte(js) {
    const a = q("ist", js, 12, 17), p = q("plan", js, 12, 17), v = q("ist", js, 0, 5);
    const ist = s("ist", "ist", js, 12, 17), erf = s("ist", "erfasst", js, 12, 17), abr = s("ist", "produktiv", js, 12, 17) + s("ist", "indirekt", js, 12, 17);
    return { soll: s("ist", "soll", js, 12, 17), ist, aq: a.aq, erf, eq: ist ? erf / ist * 100 : null, abr, cr: a.cr, dcr: a.cr == null || p.cr == null ? null : a.cr - p.cr,
      pq: a.pq, crp: p.cr, crv: v.cr, pqp: p.pq, pqv: v.pq, wb: ist ? s("ist", "weiterbildung", js, 12, 17) / ist * 100 : null, wbv: s("ist", "ist", js, 0, 5) ? s("ist", "weiterbildung", js, 0, 5) / s("ist", "ist", js, 0, 5) * 100 : null, aqp: p.aq, aqv: v.aq };
  }
  const fh = v => zahl(v, 0), f1 = v => (v == null ? "–" : zahl(v, 1));

  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Fertigung · Januar–Juni 2027" });
  DK.schnitt(L.filter, "Kostenstelle", "dropdown", { optionen: [["f", "Fertigung gesamt"], ...KS.map((k, j) => ["k" + j, PERS.kstName(k)])], wert: S.kst, breite: 300,
    onChange: w => { S.kst = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kennzahl (Diagramm)", "knoepfe", { optionen: [["cr", "Chargeable ratio"], ["pq", "Produktivität"]], wert: S.kz, onChange: w => { S.kz = w; zeichnen(); } });
  const bK = DK.box("v-kpi", 16, 132, 330, 150), bM = DK.box("v-monate", 366, 130, 642, 164);
  DK.haarlinie(300);
  const bT = DK.box("v-tabelle", 16, 308, 700, 334), bA = DK.box("v-taetigkeit", 736, 308, 272, 334);
  DK.el("div", { class: "rh-vlinie", style: "left:726px;top:308px;height:334px" }, document.getElementById("seite"));

  function kpis(js) {
    const w = werte(js), d = (x, y, r) => (x == null || y == null ? ["–", "neutral"] : [delta(x - y, 1, NBSP + "%-Pkt."), DK.wirkung(x - y, r, 1)]);
    const proj = js.every(j => !KST[KS[j]].fert);
    const [a, ka] = d(w.cr, w.crp, 1), [b, kb] = d(w.pq, w.pqp, 1), [c, kc] = d(w.aq, w.aqv, 1), [e, ke] = d(w.wb, w.wbv, 0);
    return [
      { id: "k-cr", label: "Chargeable ratio", wert: f1(w.cr), einheit: `% (Plan ${f1(w.crp)})`, bezug: "ΔPL", delta: a, klasse: ka },
      { id: "k-pq", label: proj ? "Produktivität Montage" : "Produktivität", wert: f1(w.pq), einheit: `% (Plan ${f1(w.pqp)})`, bezug: "ΔPL", delta: b, klasse: kb },
      { id: "k-aq", label: "Anwesenheitsquote", wert: f1(w.aq), einheit: "%", delta: c, klasse: kc },
      { id: "k-wb", label: "Weiterbildungsquote", wert: f1(w.wb), einheit: "%", delta: e, klasse: ke },
    ];
  }
  function reihen(js) {
    const v = (sz, i) => q(sz, js, i, i)[S.kz];
    return { ist: MON.map((_, i) => v("ist", 12 + i)), plan: MON.map((_, i) => v("plan", 12 + i)), vj: MON.map((_, i) => v("ist", i)) };
  }
  function botschaftM(r) {
    const n = S.kz === "cr" ? "Chargeable ratio" : "Produktivität";
    if (aw("monat") != null) { const m = aw("monat"); return `${RAHMEN.monat(m)} 2027 (${m <= 5 ? "Ist" : "Forecast"}): ${f1(r.ist[m])} %, Plan ${f1(r.plan[m])} %, Vorjahr ${f1(r.vj[m])} %`; }
    const n6 = r.ist.slice(0, 6).filter((x, i) => x > r.plan[i]).length, d = r.ist.slice(0, 6).reduce((a, b, i) => a + b - r.plan[i], 0) / 6;
    return PERS.passt([`${nameVon(sichtKey())}: ${n} in ${n6} von 6 Monaten über Plan, im Mittel ${delta(d, 1, NBSP + "%-Pkt.")} – hohe Auslastung bei knapper Besetzung`, `${n} in ${n6} von 6 Monaten über Plan (Ø ${delta(d, 1, NBSP + "%-Pkt.")})`], 642);
  }
  function zeilen() {
    const z = [{ key: "f", label: "Fertigung", ebene: 0, werte: werte(FERT) }];
    FERT.forEach(j => z.push({ key: "k" + j, label: PERS.kstName(KS[j]), ebene: 2, werte: werte([j]) }));
    PROJ.forEach(j => z.push({ key: "k" + j, label: PERS.kstName(KS[j]), ebene: 1, werte: werte([j]) }));
    return z;
  }
  const SP = [{ key: "l", titel: "Kostenstelle" }, { key: "ist", titel: "h", breite: 74, fmt: fh, linie: true }, { key: "aq", titel: "% Soll", breite: 56, fmt: f1 },
    { key: "eq", titel: "Erfassung", breite: 76, fmt: f1, linie: true, id: "sp-eq" }, { key: "abr", titel: "h", breite: 74, fmt: fh, linie: true },
    { key: "cr", titel: "CR %", breite: 52, fmt: f1, id: "sp-cr" }, { key: "dcr", titel: "ΔPL %-Pkt.", breite: 92, typ: "delta", richtung: 1, nk: 1, textBreite: 44, id: "sp-dcr" },
    { key: "pq", titel: "Produktivität", breite: 88, fmt: f1, linie: true }];
  const GRP = [["Anwesenheit", 2], ["", 1], ["abrechenbar", 3], ["", 1]];
  function botschaftT(z) {
    const k = z.filter(x => x.ebene === 2), hi = k.reduce((a, b) => ((b.werte.cr ?? 0) > (a.werte.cr ?? 0) ? b : a)), lo = k.reduce((a, b) => ((b.werte.cr ?? 999) < (a.werte.cr ?? 999) ? b : a));
    if (hi.werte.cr - lo.werte.cr < 0.05) { const ph = k.reduce((a, b) => (b.werte.pq > a.werte.pq ? b : a)), pl = k.reduce((a, b) => (b.werte.pq < a.werte.pq ? b : a)), id = x => KST[KS[+x.key.slice(1)]].id;
      return `Chargeable ratio in allen Fertigungskostenstellen ${f1(hi.werte.cr)} %; Produktivität von ${f1(pl.werte.pq)} % (${id(pl)}) bis ${f1(ph.werte.pq)} % (${id(ph)})`; }
    return PERS.passt([`Chargeable ratio von ${f1(lo.werte.cr)} % (${KST[KS[+lo.key.slice(1)]].id}) bis ${f1(hi.werte.cr)} % (${KST[KS[+hi.key.slice(1)]].id})`, `CR ${f1(lo.werte.cr)}–${f1(hi.werte.cr)} %`], 700);
  }
  const TA = [["Produktion", "produktive Stunden der Fertigung"], ["Projekte", "produktive Stunden im Montageservice"], ["Rüsten, Prüfen", "indirekt abrechenbare Stunden"],
    ["Weiterbildung", "Schulungen, Unterweisungen"], ["Nebenzeiten", "Besprechungen, Warte- und Störzeiten"], ["nicht erfasst", "Anwesenheit ohne Zeitbuchung"]];
  function taetigkeit(js) {
    const g = (f, jj) => s("ist", f, jj, 12, 17), fj = js.filter(j => FERT.includes(j)), pj = js.filter(j => PROJ.includes(j));
    const w = [g("produktiv", fj), g("produktiv", pj), g("indirekt", js), g("weiterbildung", js), g("nebenzeiten", js), g("ist", js) - g("erfasst", js)];
    const sum = w.reduce((a, b) => a + b, 0);
    return TA.map(([l, h], i) => ({ key: i, label: l, hinweis: h, wert: w[i], anteil: sum ? w[i] / sum : 0 })).filter(x => x.wert > 0.5);
  }

  function zeichnen() {
    L.kopfNeu({ untertitel: `${nameVon(S.kst)} · Januar–Juni 2027, Forecast bis Dezember` });
    const js = jsVon(sichtKey());
    PERS.kpiRaster(bK, kpis(js));
    const r = reihen(js);
    let v = DK.visual(bM, { titel: `${S.kz === "cr" ? "Chargeable ratio" : "Produktivität"} je Monat 2027`, einheit: S.kz === "cr" ? "% der Anwesenheit" : "% der Sollstunden", botschaft: botschaftM(r) });
    PERS.monate(v.flaeche, { breite: v.breite, hoehe: v.hoehe, werte: r.ist, plan: r.plan, vj: r.vj, istBis: 5, fmt: f1, abw: true, abwH: 34, richtung: 1, abwTitel: "ΔPlan",
      fmtAbw: x => delta(x, 1), auswahl: aw("monat"), onClick: m => waehlen("monat", m), id: "pr-saeulen",
      tooltip: m => [`${RAHMEN.monat(m)} 2027 (${m <= 5 ? "Ist" : "Forecast"}), ${nameVon(sichtKey())}`, `${f1(r.ist[m])} % · Plan ${f1(r.plan[m])} % · Vorjahr ${f1(r.vj[m])} %`, `ΔPL ${delta(r.ist[m] - r.plan[m], 1)} %-Pkt. · ΔVJ ${delta(r.ist[m] - r.vj[m], 1)} %-Pkt.`, "Klick hebt den Monat hervor"] });
    const z = zeilen();
    v = DK.visual(bT, { titel: "Produktivität nach Kostenstellen", einheit: "Januar–Juni 2027, Quoten in %", botschaft: botschaftT(z) });
    PERS.tabelle(v.flaeche, { breite: 700, zeilenhoehe: 26, spalten: SP, gruppen: GRP, zeilen: z, auswahl: aw("org"), onClick: k => waehlen("org", k),
      tooltip: x => [x.label, `Soll ${fh(x.werte.soll)} h · Anwesenheit ${fh(x.werte.ist)} h (${f1(x.werte.aq)} %) · erfasst ${fh(x.werte.erf)} h (${f1(x.werte.eq)} %)`,
        `abrechenbar ${fh(x.werte.abr)} h → Chargeable ratio ${f1(x.werte.cr)} % (Plan ${f1(x.werte.crp)}, Vorjahr ${f1(x.werte.crv)})`,
        `Produktivität ${f1(x.werte.pq)} % (Plan ${f1(x.werte.pqp)}) · Weiterbildung ${f1(x.werte.wb)} %`, "Klick filtert Kennzahlen, Verlauf und Zeitverwendung"] });
    const ta = taetigkeit(js);
    v = DK.visual(bA, { titel: "Zeitverwendung", einheit: "Tsd. Stunden", botschaft: `${zahl((ta[0] || { anteil: 0 }).anteil * 100, 0)} % ${(ta[0] || { label: "" }).label}, Weiterbildung ${zahl(((ta.find(x => x.key === 3) || { anteil: 0 }).anteil) * 100, 1)} %` });
    DK.balken(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilenhoehe: 30, zeilen: ta, fmt: x => zahl(x / 1000, 1), auswahl: aw("ta"), onClick: k => waehlen("ta", k),
      tooltip: x => [x.label, `${fh(x.wert)} h = ${zahl(x.anteil * 100, 1)} % der Anwesenheit`, x.hinweis, "Klick hebt hervor"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-monate", anker: "links", versatz: [426, 0], regel: "SAY – Botschaft vermitteln", titel: "Produktivität über Plan",
        text: "Die Aussagen nennen die Monate über Plan und die Spanne der Chargeable ratio zwischen den Kostenstellen. Das Original zeigte 75,5 % und 2,4 % in Rot ohne Vergleich – obwohl eine hohe Chargeable ratio günstig ist." },
      { nr: 2, ziel: "pr-saeulen", anker: "links", versatz: [24, 66], regel: "EXPRESS – Passende Darstellung", titel: "Quote statt Stunden mit Doppelachse",
        text: "Chargeable ratio bzw. Produktivität stehen je Monat als Säule mit Plan, Vorjahr, Forecast und Abweichung. Das Original kombinierte abrechenbare Stunden (Säulen ab 0 bis 1.400) mit einer Prozentlinie auf zweiter Achse und einem Durchschnitt." },
      { nr: 3, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Anstieg günstig",
        text: "Höhere Chargeable ratio, Produktivität und Anwesenheit sind günstig (blaugrün). Im Original waren die Quoten mit Rot-Gelb-Grün hinterlegt, eine Erfassungsquote von 100 % grün, 86 % rot – ohne erkennbare Grenze." },
      { nr: 4, ziel: "sp-dcr", versatz: [-4, 22], regel: "CHECK – Visuelle Integrität", titel: "Definitionen des Modells",
        text: "Chargeable ratio = (produktive + indirekt abrechenbare Stunden) / Anwesenheit, Produktivität = produktive Stunden / Sollstunden – jeweils Fertigung: 78,3 % und 68,3 % wie im Start-Cockpit. Für Lager, Einkauf und Verwaltung gibt es keine abrechenbaren Stunden; sie entfallen hier (im Original 81–89 %)." },
      { nr: 5, ziel: "v-taetigkeit", versatz: [-10, 0], regel: "CONDENSE – Informationsdichte", titel: "Zeitverwendung nach Tätigkeit",
        text: "Die Anwesenheit ist nach Tätigkeitsarten zerlegt – Produktion, Projekte, Rüsten/Prüfen, Weiterbildung, Nebenzeiten, nicht erfasst – als Balken mit einem Maßstab. Das Original zeigte acht Tätigkeiten mit Verwaltung und Vertrieb, die in Fertigungskostenstellen nicht vorkommen." },
      { nr: 6, ziel: "sp-eq", anker: "links", versatz: [30, 22], regel: "STRUCTURE – Inhalte ordnen", titel: "Vom Soll zur abrechenbaren Stunde",
        text: "Die Spalten folgen der Kette Anwesenheit (Quote zum Soll) → Erfassung → abrechenbare Stunden → Chargeable ratio → Produktivität; der Montageservice steht als eigene Zeile unter der Fertigung." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Farbskala und Stempel",
        text: "Farbskala, Stempel und die doppelte Beschriftung „KST 1010“ entfallen; Indirekte Zeiten stehen im Tooltip und in der Zeitverwendung." },
    ],
    nachbauIntro: PERS.NACHBAU_INTRO + "Datenmodell: Zeitwirtschaft je Kostenstelle und Monat (Soll-, Anwesenheits-, produktive, indirekt abrechenbare Stunden), Zeiterfassung (erfasste Stunden nach Tätigkeitsart), Szenario Ist/Forecast/Plan.",
    nachbau: [
      { id: "A", ziel: "filter", titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) Kostenstelle; Feldparameter Chargeable ratio/Produktivität", felder: "Kostenstelle (gefiltert auf Fertigung und Montageservice)" },
      { id: "B", ziel: "v-kpi", versatz: [-10, 0], titel: "Kennzahlen", visual: "Karte (neu) mit Referenzbeschriftung", felder: "Chargeable ratio = DIVIDE([produktiv] + [indirekt]; [Anwesenheit]); Produktivität = DIVIDE([produktiv]; [Soll])", format: "Referenz bedingt #00806B / #C62828 (Anstieg günstig)" },
      { id: "C", ziel: "v-monate", versatz: [-40, 0], titel: "Quote je Monat", visual: "Gruppiertes Säulendiagramm, darüber Säulendiagramm ΔPlan", felder: "X: Monat; Werte: Plan, Ist/Forecast; Vorjahr als Fehlerbalken", format: "Plan weiß mit Rahmen, Ist #3A3F44, Forecast #8F8F8F" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Tabelle", visual: "Matrix mit Datenbalken", felder: "Zeilen: Kostenstelle; Werte: Anwesenheit, Anwesenheitsquote, Erfassungsquote, abrechenbare Stunden, Chargeable ratio, ΔPL, Produktivität", format: "ΔPL als Datenbalken mit Achse in der Mitte, #00806B / #C62828" },
      { id: "E", ziel: "v-taetigkeit", versatz: [-10, 0], titel: "Zeitverwendung", visual: "Gruppiertes Balkendiagramm", felder: "Y: Tätigkeitsart (feste Reihenfolge); X: Stunden", format: "Balken #3A3F44, Datenbeschriftung außen" },
    ],
    theme: DK.thema(),
    csv: { name: "produktivitaetsanalyse_daten.csv", text: () => { const z = [], F = ["soll", "ist", "produktiv", "indirekt", "erfasst", "weiterbildung", "nebenzeiten"];
      ["ist", "plan"].forEach(sz => { for (let i = 0; i < 24; i++) KS.forEach((k, j) => z.push([sz === "ist" ? "Ist/Forecast" : "Plan", 2026 + Math.floor(i / 12), i % 12 + 1, sz === "plan" ? "Plan" : i < 18 ? "Ist" : "Forecast", PERS.kstName(k), ...F.map(f => (W[sz][f] ? W[sz][f][j][i] : ""))])); });
      return PERS.csv(["Szenario", "Jahr", "Monat", "Art", "Kostenstelle", "Soll_h", "Anwesenheit_h", "produktiv_h", "indirekt_abrechenbar_h", "erfasst_h", "Weiterbildung_h", "Nebenzeiten_h"], z); } },
    tabellen: () => { const js = jsVon(sichtKey()), r = reihen(js), z = zeilen();
      return [
        { titel: `Kennzahlen – ${nameVon(sichtKey())}`, kopf: ["Kennzahl", "Wert", "Vergleich"], zeilen: kpis(js).map(k => [k.label, k.wert + " " + k.einheit, (k.bezug || "ΔVJ") + " " + k.delta]) },
        { titel: "Quote je Monat 2027 (%)", kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"], zeilen: MON.map((x, i) => [x + (i <= 5 ? "" : " (FC)"), f1(r.ist[i]), f1(r.plan[i]), f1(r.vj[i])]) },
        { titel: "Produktivität nach Kostenstellen", kopf: ["Kostenstelle", "Soll h", "Anwesenheit h", "Anwesenheit %", "erfasst h", "Erfassung %", "abrechenbar h", "Chargeable ratio %", "ΔPL %-Pkt.", "Produktivität %", "Weiterbildung %"],
          zeilen: z.map(x => [x.label, fh(x.werte.soll), fh(x.werte.ist), f1(x.werte.aq), fh(x.werte.erf), f1(x.werte.eq), fh(x.werte.abr), f1(x.werte.cr), x.werte.dcr == null ? "–" : delta(x.werte.dcr, 1), f1(x.werte.pq), f1(x.werte.wb)]) },
        { titel: "Zeitverwendung (Stunden)", kopf: ["Tätigkeit", "Stunden", "Anteil %"], zeilen: taetigkeit(js).map(x => [x.label, fh(x.wert), zahl(x.anteil * 100, 1)]) }];
    },
  });
  zeichnen();
})();
