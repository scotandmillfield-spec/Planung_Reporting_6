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
/* Abb. 3.173 „Personal: Qualifikationsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px, Cockpit Personal.
   Pflichtqualifikationen (Nachweise mit Gültigkeit) und Qualifikationsmaßnahmen 2027: Kennzahlen, Tabelle nach
   Bereich › Kostenstelle bzw. – bei gewählter Kostenstelle – Liste der Mitarbeitenden mit offenen Nachweisen und
   Maßnahmen, rechts die Maßnahmen je Qualifikation und ihr Status zum 30.06.2027. Daten: qualifikation.json
   (daten_qualifikation.py; bereich_personal_b.qualifikationen). Datenschnitte Bereich, Kostenstelle,
   Qualifikationsgruppe, Mitarbeitergruppe. Klick auf Balken oder Zeile filtert die übrigen Visuals, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK, { q, pz } = PERS;
  const PE = DATA.personen, NW = DATA.nachweise, MA = DATA.massnahmen, KAT = DATA.katalog, QG = DATA.qgruppen, STA = DATA.status;
  const GR = DATA.gruppen, BE = DATA.berufe, ST = DATA.stichtag;
  const S = { bereich: "alle", kst: "alle", qg: "alle", gruppe: "alle", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const gew = typ => (S.auswahl && S.auswahl.typ === typ ? S.auswahl.key : null);
  const sicht = () => (gew("org") != null ? PERS.ksVon(gew("org")) : PERS.ks(S));
  const sichtName = () => (gew("org") != null ? PERS.nameVon(gew("org")) : PERS.name(S));
  const T0 = new Date(2024, 0, 1), dat = t => (t == null ? "–" : new Date(T0.getTime() + t * 864e5).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }));
  const fehlt = n => n[2] == null || (n[3] != null && n[3] < ST);
  const FARBE_ST = ["var(--schlecht)", "#FFFFFF", "var(--ac)", "var(--ac)", "var(--schlecht)"];

  /* ---------- Filter ---------- */
  function auswahl(ks, ohne) {
    const set = new Set(ks), a = S.auswahl;
    const pOk = p => set.has(PE[p][1]) && (S.gruppe === "alle" || PE[p][2] === +S.gruppe);
    const qOk = qi => (S.qg === "alle" || KAT[qi].gruppe === +S.qg) && (!a || a.typ !== "quali" || ohne === "quali" || a.key === qi);
    const sOk = s => !a || a.typ !== "status" || ohne === "status" || a.key === s;
    const nw = NW.filter(n => pOk(n[0]) && qOk(n[1]));
    const ma = MA.filter(m => pOk(m[0]) && qOk(m[1]) && sOk(m[6]));
    const koepfe = new Set(PE.map((_, i) => i).filter(pOk)).size;
    return { nw, ma, koepfe };
  }
  const kennz = x => { const f = x.nw.filter(fehlt).length, st = STA.map((_, s) => x.ma.filter(m => m[6] === s).length);
    return { koepfe: x.koepfe, nw: x.nw.length, fehlt: f, erf: x.nw.length ? 1 - f / x.nw.length : null, ma: x.ma.length, st,
             kosten: x.ma.reduce((a, m) => a + m[7], 0), kostenIst: x.ma.filter(m => m[6] >= 2).reduce((a, m) => a + m[7], 0) }; };

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "schlecht"], untertitel: "Unternehmen · Stichtag 30.06.2027" });
  PERS.schnitte(L.filter, S, zeichnen);
  DK.schnitt(L.filter, "Qualifikationsgruppe", "dropdown", { optionen: [["alle", "Alle Gruppen"], ...QG.map((g, i) => [String(i), g])], wert: S.qg,
    breite: 190, onChange: v => { S.qg = v; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Mitarbeitergruppe", "dropdown", { optionen: [["alle", "Alle Gruppen"], ...GR.map((g, i) => [String(i), g])], wert: S.gruppe,
    breite: 150, onChange: v => { S.gruppe = v; S.auswahl = null; zeichnen(); } });
  const pg = document.getElementById("seite");
  const bK = DK.box("v-kpi", 16, 132, 644, 68), bT = DK.box("v-tabelle", 16, 216, 644, 426);
  DK.haarlinie(208, 16, 1024 - 660);
  el("div", { class: "rh-vlinie", style: "left:670px;top:130px;height:512px" }, pg);
  const bQ = DK.box("v-quali", 680, 130, 328, 312), bS = DK.box("v-status", 680, 450, 328, 192);
  DK.haarlinie(444, 680, 16);

  /* ---------- Maßnahmen je Qualifikation: gestapelte Balken ---------- */
  function qualiBalken(ziel, B, H, ma) {
    const rows = KAT.map((k, qi) => { const m = ma.filter(x => x[1] === qi);
      return { qi, label: k.name, ok: m.filter(x => x[6] === 2 || x[6] === 3).length, pl: m.filter(x => x[6] === 1).length, rot: m.filter(x => x[6] === 0 || x[6] === 4).length, n: m.length }; })
      .filter(r => r.n > 0 && (S.qg === "alle" || KAT[r.qi].gruppe === +S.qg));
    const svg = sv("svg", { width: B, height: H, role: "img", "aria-label": "Maßnahmen nach Qualifikation" }, ziel);
    if (!rows.length) { sv("text", { x: 0, y: 16, class: "muted" }, svg, "Keine Maßnahmen für diese Auswahl"); return rows; }
    const rh = Math.min(22, Math.floor(H / rows.length)), lw = Math.ceil(Math.max(...rows.map(r => tw(r.label)))) + 10;
    const vw = Math.ceil(Math.max(...rows.map(r => tw(String(r.n))))) + 8, max = Math.max(...rows.map(r => r.n)), pw = B - lw - vw, bh = Math.round(rh * 0.66);
    const g0 = sv("g", { id: "quali-balken" }, svg);
    rows.forEach((r, i) => {
      const y = i * rh, blass = gew("quali") != null && gew("quali") !== r.qi;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
      sv("text", { x: lw - 10, y: y + rh / 2, dy: "0.35em", "text-anchor": "end" }, g, r.label);
      let x = lw;
      [[r.ok, "var(--ac)"], [r.rot, "var(--schlecht)"]].forEach(([v, c]) => { const w = v / max * pw; if (w > 0) sv("rect", { x, y: y + (rh - bh) / 2, width: w, height: bh, fill: c }, g); x += w; });
      const wp = r.pl / max * pw;
      if (wp > 0) sv("rect", { x: x + 0.5, y: y + (rh - bh) / 2 + 0.5, width: Math.max(0, wp - 1), height: bh - 1, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      x += wp;
      sv("text", { x: x + 5, y: y + rh / 2, dy: "0.35em" }, g, zahl(r.n, 0));
      const hit = sv("rect", { x: 0, y, width: B, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("quali", r.qi));
      RAHMEN.tooltip(hit, () => [`${r.label} (${QG[KAT[r.qi].gruppe]})`, `${r.n} Maßnahmen 2027: ${r.ok} durchgeführt, ${r.pl} geplant, ${r.rot} überfällig/durchgefallen`,
        KAT[r.qi].pflicht ? `Pflicht, gültig ${KAT[r.qi].jahre ? KAT[r.qi].jahre + " Jahr(e)" : "unbefristet"}` : "Weiterbildung (keine Pflicht)", `Kosten je Teilnahme ${zahl(KAT[r.qi].kosten, 0)} €`, "Klick filtert die übrigen Visuals"]);
    });
    return rows;
  }

  /* ---------- Tabelle: Organisation oder Mitarbeitende der Kostenstelle ---------- */
  function orgZeilen() {
    const fn = kk => { const k = kennz(auswahl(kk)); return { koepfe: k.koepfe, nw: k.nw, erf: k.erf, fehlt: k.fehlt, ma: k.ma, ue: k.st[0], ge: k.st[1], dg: k.st[2] + k.st[3] + k.st[4] }; };
    const z = [{ key: "u", label: "Unternehmen", ebene: 0, werte: fn(PERS.alle()) }];
    if (S.bereich === "alle") PERS.BER.forEach((b, bi) => { const kk = PERS.ksBereich(bi); if (kk.length) z.push({ key: "b" + bi, label: b, ebene: 1, werte: fn(kk) }); });
    else { const bi = +S.bereich, kk = PERS.ksBereich(bi);
      z.push({ key: "b" + bi, label: PERS.BER[bi], ebene: 1, werte: fn(kk) });
      if (kk.length > 1) kk.forEach(i => z.push({ key: "k" + i, label: PERS.kstName(i), ebene: 2, werte: fn([i]) })); }
    return z;
  }
  function liste() {
    const x = auswahl([+S.kst]), z = [];
    x.nw.filter(fehlt).forEach(n => z.push({ p: n[0], qi: n[1], bis: n[3], status: n[2] == null ? "fehlt" : "abgelaufen", plan: null, ist: null, rang: 0 }));
    x.ma.forEach(m => { const nw = NW.find(n => n[0] === m[0] && n[1] === m[1]);
      z.push({ p: m[0], qi: m[1], bis: nw ? nw[3] : null, status: STA[m[6]], plan: m[2], ist: m[4], rang: m[6] === 0 || m[6] === 4 ? 1 : m[6] === 1 ? 2 : 3 }); });
    z.sort((a, b) => a.rang - b.rang || (a.plan ?? 0) - (b.plan ?? 0) || a.p - b.p);
    return z.map((r, i) => ({ key: "z" + i, label: PE[r.p][0], beruf: BE[PE[r.p][3]], ebene: 4, klick: true,
      werte: { q: KAT[r.qi].name, bis: r.bis == null ? (KAT[r.qi].jahre ? "–" : "unbefristet") : dat(r.bis), plan: dat(r.plan), ist: dat(r.ist), status: r.status }, r }));
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const ks = sicht(), k = kennz(auswahl(ks));
    L.kopfNeu({ untertitel: PERS.passt([`${sichtName()}${S.qg !== "alle" ? " · " + QG[+S.qg] : ""}${S.gruppe !== "alle" ? " · " + GR[+S.gruppe] : ""} · Stichtag 30.06.2027`, `${sichtName()} · 30.06.2027`], 520) });
    PERS.kpiRaster(bK, [
      { id: "k-fehlt", label: "Fehlend/abgelaufen", wert: zahl(k.fehlt, 0), einheit: "Nachweise", bezug: "Erfüllung", delta: k.erf == null ? "–" : zahl(k.erf * 100, 1) + NBSP + "%" },
      { id: "k-ma", label: "Maßnahmen 2027", wert: zahl(k.ma, 0), bezug: "überfällig", delta: zahl(k.st[0], 0), klasse: k.st[0] ? "schlecht" : "neutral" },
      { id: "k-pr", label: "Prüfungen bis 30.06.", wert: zahl(k.st[3] + k.st[4], 0), bezug: "durchgefallen", delta: zahl(k.st[4], 0), klasse: k.st[4] ? "schlecht" : "neutral" },
      { id: "k-ko", label: "Kosten Maßnahmen 2027", wert: zahl(k.kosten / 1000, 0), einheit: "Tsd. €", bezug: "bis 30.06.", delta: zahl(k.kostenIst / 1000, 0) },
    ], 4);
    // Tabelle
    let v;
    if (S.kst === "alle") {
      const zl = orgZeilen(), kk = zl.filter(r => r.ebene > 0), max = kk.length ? kk.reduce((a, b) => (b.werte.fehlt > a.werte.fehlt ? b : a)) : null;
      v = DK.visual(bT, { titel: "Pflichtnachweise und Maßnahmen nach Organisation", einheit: "Anzahl, 30.06.2027",
        botschaft: PERS.passt([`Erfüllung ${k.erf == null ? "–" : zahl(k.erf * 100, 1) + " %"}: ${k.fehlt} Nachweise fehlen oder sind abgelaufen` + (max && max.werte.fehlt ? `, die meisten in ${max.label} (${max.werte.fehlt})` : ""),
                               `${k.fehlt} Nachweise fehlen oder sind abgelaufen`], 644) });
      PERS.tabelle(v.flaeche, { breite: 644, zeilenhoehe: 18, zeilen: zl, auswahl: gew("org"), onClick: kk2 => waehlen("org", kk2),
        spalten: [{ key: "l", titel: "Bereich › Kostenstelle" }, { key: "koepfe", titel: "Köpfe", breite: 50, fmt: x => zahl(x, 0) },
          { key: "nw", titel: "Nachweise", breite: 70, fmt: x => zahl(x, 0), linie: true }, { key: "erf", titel: "Erfüllung %", breite: 100, typ: "balken", fmt: x => zahl(x * 100, 1), textBreite: 46, id: "sp-erf" },
          { key: "fehlt", titel: "fehlend", breite: 60, fmt: x => zahl(x, 0), id: "sp-fehlt" }, { key: "ma", titel: "Maßn.", breite: 76, fmt: x => zahl(x, 0), linie: true },
          { key: "ue", titel: "überfällig", breite: 70, fmt: x => zahl(x, 0) }, { key: "ge", titel: "geplant", breite: 60, fmt: x => zahl(x, 0) }],
        tooltip: z => [z.label, `${z.werte.koepfe} Mitarbeitende, ${z.werte.nw} Pflichtnachweise, Erfüllung ${z.werte.erf == null ? "–" : zahl(z.werte.erf * 100, 1)} %`,
          `${z.werte.fehlt} fehlend oder abgelaufen`, `Maßnahmen 2027: ${z.werte.dg} durchgeführt, ${z.werte.ge} geplant, ${z.werte.ue} überfällig`, "Klick filtert die übrigen Visuals"] });
    } else {
      const zl = liste(), kst = PERS.kstName(+S.kst);
      v = DK.visual(bT, { titel: `Nachweise und Maßnahmen ${kst}`, einheit: "offene zuerst",
        botschaft: PERS.passt([`${k.fehlt} Nachweise fehlen oder sind abgelaufen, ${k.st[0]} Maßnahmen überfällig, ${k.st[1]} geplant`], 644) });
      const box = el("div", { style: `position:absolute;left:0;right:0;top:0;bottom:0;overflow-y:${DK.PRINT ? "hidden" : "auto"}` }, v.flaeche);
      PERS.tabelle(box, { breite: 628, zeilenhoehe: 18, zeilen: zl.length ? zl : [{ key: "leer", label: "Keine offenen Nachweise oder Maßnahmen", ebene: 4, klick: false, werte: {} }],
        auswahl: gew("zeile"), onClick: kk2 => waehlen("zeile", kk2),
        spalten: [{ key: "l", titel: "Personalnr." }, { key: "q", titel: "Qualifikation", breite: 214, typ: "text" }, { key: "bis", titel: "gültig bis", breite: 84 },
          { key: "plan", titel: "Plan", breite: 84 }, { key: "ist", titel: "Ist", breite: 84 }, { key: "status", titel: "Status", breite: 86, typ: "text" }].map(c => (c.fmt || c.typ ? c : { ...c, fmt: x => x })),
        tooltip: z => [`${z.label} · ${z.beruf || ""}`, `${z.werte.q}: ${z.werte.status}`, `gültig bis ${z.werte.bis} · Plan ${z.werte.plan} · Ist ${z.werte.ist}`] });
    }
    // Maßnahmen je Qualifikation
    const xQ = auswahl(ks, "quali");
    v = DK.visual(bQ, { titel: "Maßnahmen 2027 je Qualifikation", einheit: "Anzahl", botschaft: "" });
    const rows = qualiBalken(v.flaeche, v.breite, v.hoehe, xQ.ma), worst = rows.length ? rows.reduce((a, b) => (b.rot > a.rot ? b : a)) : null;
    bQ.querySelector(".dk-botschaft").textContent = worst && worst.rot ? PERS.passt([`Meiste überfällige: ${worst.label} (${worst.rot})`, `Überfällig: ${worst.label}`], 328) : "Keine überfälligen Maßnahmen";
    // Status
    const xS = auswahl(ks, "status"), st = STA.map((_, s) => xS.ma.filter(m => m[6] === s).length), faellig = st[0] + st[2] + st[3] + st[4];
    v = DK.visual(bS, { titel: "Status der Maßnahmen", einheit: "Anzahl, 30.06.2027",
      botschaft: PERS.passt([`${faellig ? zahl((st[2] + st[3]) / faellig * 100, 0) : "–"} % der fälligen Maßnahmen erfüllt`, "Status zum Stichtag"], 328) });
    const g = el("div", { id: "status-balken" }, v.flaeche);
    DK.balken(g, { breite: v.breite, hoehe: v.hoehe, zeilenhoehe: Math.min(26, Math.floor(v.hoehe / 5)), fmt: x => zahl(x, 0), auswahl: gew("status"), onClick: s => waehlen("status", s),
      zeilen: STA.map((s, i) => (i === 1 ? { key: i, label: s, wert: st[i], kontur: "#3A3F44" } : { key: i, label: s, wert: st[i], farbe: FARBE_ST[i] })),
      tooltip: r => [r.label, `${r.wert} Maßnahmen`, ["Planende vor dem Stichtag, nicht durchgeführt", "Beginn nach dem Stichtag", "durchgeführt (ohne Prüfung)", "Prüfung bestanden", "Prüfung nicht bestanden"][r.key], "Klick filtert die übrigen Visuals"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", anker: "links", versatz: [646, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage je Visual",
        text: "Unter jedem Titel steht ein berechneter Satz: Erfüllungsquote der Pflichtnachweise, wo die meisten fehlen, welche Qualifikation die meisten überfälligen Maßnahmen hat. Das Original zeigte eine rote Großzahl „2“ ohne Bezugsgröße." },
      { nr: 2, ziel: "status-balken", anker: "links", versatz: [330, 0], regel: "UNIFY – Semantische Notation", titel: "Plan, Ist, Problem",
        text: "Geplante Maßnahmen stehen als Rahmen (Plan), durchgeführte und bestandene anthrazit (Ist), überfällige und nicht bestandene rot. Das Original nutzte ein Kreisdiagramm in Grautönen und daneben Grün/Rot für bestanden/durchgefallen." },
      { nr: 3, ziel: "quali-balken", anker: "links", versatz: [330, 0], regel: "CONDENSE – Zusammenfassen", titel: "Status je Qualifikation",
        text: "Jeder Balken zeigt die Maßnahmen einer Qualifikation, geteilt nach durchgeführt, überfällig und geplant. Das Original zeigte nur die Anzahl je Qualifikation in Blau; der Status stand in zwei getrennten Diagrammen ohne Bezug zur Qualifikation." },
      { nr: 4, ziel: "k-fehlt", versatz: [10, 30], regel: "EXPRESS – Kennzahl mit Maß", titel: "Anzahl mit Erfüllungsquote",
        text: "Fehlende und abgelaufene Pflichtnachweise stehen mit der Erfüllungsquote als Maß; daneben Maßnahmen, Prüfungen und Kosten. So lässt sich die Zahl einordnen – „2“ fehlende Nachweise sind bei 10 Mitarbeitenden viel, bei 1.000 wenig." },
      { nr: 5, ziel: "sp-erf", versatz: [0, -22], regel: "STRUCTURE – Vom Überblick zum Detail", titel: "Organisation, dann Personen",
        text: "Ohne Kostenstellenwahl zeigt die Tabelle Bereiche und Kostenstellen; mit gewählter Kostenstelle die Mitarbeitenden mit offenen Nachweisen und Maßnahmen, überfällige zuerst. Das Original listete Mitarbeitende einer Kostenstelle ohne Ordnung und ohne Überblick." },
      { nr: 6, ziel: "sp-fehlt", versatz: [0, -22], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Farbflächen",
        text: "Abgelaufene Daten waren im Original rot hinterlegt, der Status in roter Schrift; jetzt steht der Status als Wort und die Zahl der fehlenden Nachweise in einer Spalte. Firma, Beruf, Q-Typ und Stichtag als Filter entfallen (Stichtag 30.06.2027 im Kopf)." },
      { nr: 7, ziel: "filter", versatz: [-120, 30], regel: "CHECK – Begriffe und Zahlen", titel: "Pseudonyme statt Namen",
        text: "Mitarbeitende erscheinen mit Personalnummer und Beruf aus den Einzelsätzen des Cockpits (keine Namen). Die Mitarbeitenden sind dieselben wie in Alters- und Berufsanalyse; Kostenstellen und Gruppen heißen wie im übrigen Personal-Cockpit." },
    ],
    nachbauIntro: PERS.NACHBAU_INTRO + "Datenmodell: Tabellen Nachweise (Person, Qualifikation, gültig von/bis) und Maßnahmen (Person, Qualifikation, Plan, Ist, Status, Kosten) wie in der CSV-Datei, Dimensionen Mitarbeitende und Qualifikationskatalog (Gruppe, Gültigkeit, Pflicht).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-120, 30], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) für Bereich, Kostenstelle, Qualifikationsgruppe, Mitarbeitergruppe", felder: "Bereich › Kostenstelle; Qualifikationsgruppe aus dem Katalog" },
      { id: "B", ziel: "k-fehlt", versatz: [10, 30], titel: "Kennzahlen", visual: "Karte (neu) mit Referenzbeschriftung (4×)",
        felder: "Fehlend = COUNTROWS( FILTER( Nachweise; ISBLANK( [gültig von] ) || [gültig bis] < Stichtag ) ); Erfüllung = 1 − Fehlend / COUNTROWS( Nachweise )" },
      { id: "C", ziel: "v-tabelle", anker: "links", versatz: [646, 22], titel: "Organisation und Personen", visual: "Matrix (Organisation) bzw. Tabelle (Personen, über Drillthrough oder Lesezeichen)",
        felder: "Zeilen: Bereich › Kostenstelle; Werte: Köpfe, Nachweise, Erfüllung (Datenbalken), fehlend, Maßnahmen nach Status", hinweis: "Personenliste: Tabelle mit Sortierung nach Status-Rang und Plan-Datum." },
      { id: "D", ziel: "quali-balken", anker: "links", versatz: [330, 0], titel: "Maßnahmen je Qualifikation", visual: "Gestapeltes Balkendiagramm",
        felder: "Y: Qualifikation; Legende: Statusgruppe (durchgeführt, überfällig, geplant); X: Anzahl", format: "#3A3F44, #C62828, geplant weiß mit Rahmen (Bedingte Formatierung des Rahmens)" },
      { id: "E", ziel: "status-balken", anker: "links", versatz: [330, 0], titel: "Status", visual: "Gruppiertes Balkendiagramm", felder: "Y: Status; X: Anzahl", format: "Bedingte Farbe je Status" },
    ],
    theme: DK.thema(),
    csv: { name: "qualifikation_daten.csv", text: () => PERS.csv(["Satzart", "Personalnummer", "Kostenstelle", "Mitarbeitergruppe", "Beruf", "Qualifikationsgruppe", "Qualifikation", "Gueltig_von", "Gueltig_bis", "Plan_von", "Plan_bis", "Ist_von", "Ist_bis", "Status", "Kosten_EUR"],
      [...NW.map(n => ["Nachweis", PE[n[0]][0], PERS.kstName(PE[n[0]][1]), GR[PE[n[0]][2]], BE[PE[n[0]][3]], QG[KAT[n[1]].gruppe], KAT[n[1]].name, dat(n[2]), n[3] == null ? "" : dat(n[3]), "", "", "", "", fehlt(n) ? (n[2] == null ? "fehlt" : "abgelaufen") : "gültig", ""]),
       ...MA.map(m => ["Maßnahme", PE[m[0]][0], PERS.kstName(PE[m[0]][1]), GR[PE[m[0]][2]], BE[PE[m[0]][3]], QG[KAT[m[1]].gruppe], KAT[m[1]].name, "", "", dat(m[2]), dat(m[3]), dat(m[4]), dat(m[5]), STA[m[6]], m[7]])]) },
    tabellen: () => {
      const ks = sicht(), x = auswahl(ks);
      return [
        { titel: `Pflichtnachweise und Maßnahmen – ${sichtName()}`, kopf: ["Bereich › Kostenstelle", "Köpfe", "Nachweise", "Erfüllung %", "fehlend", "Maßnahmen", "überfällig", "geplant", "durchgeführt"],
          zeilen: orgZeilen().map(z => [z.label, z.werte.koepfe, z.werte.nw, z.werte.erf == null ? "–" : zahl(z.werte.erf * 100, 1), z.werte.fehlt, z.werte.ma, z.werte.ue, z.werte.ge, z.werte.dg]) },
        { titel: "Maßnahmen 2027 je Qualifikation", kopf: ["Qualifikation", "Gruppe", ...STA],
          zeilen: KAT.map((kk, qi) => [kk.name, QG[kk.gruppe], ...STA.map((_, s) => x.ma.filter(m => m[1] === qi && m[6] === s).length)]).filter(r => r.slice(2).some(v => v)) },
      ];
    },
  });
  zeichnen();
})();
