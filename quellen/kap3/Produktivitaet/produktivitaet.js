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
/* Abb. 3.128 „Produktivität“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Arbeits-, Maschinen- und Materialproduktivität der Fertigung: links die Kennzahlen Januar–Juni 2027 als
   Bullet-Charts (Ist, Plan, Vorjahr) mit der Produktivität der Fertigungsmitarbeiter (produktive / Sollstunden),
   in der Mitte die kumulierte Produktion gegen Plan, rechts der Monatsverlauf der drei Produktivitäten gegen das
   Vorjahr, unten die Matrix nach Produktgruppen bzw. Artikeln.
   Daten: produktivitaet.json aus daten_produktivitaet.py (Bereichsmodul Produktion). Datenschnitte Werk,
   Produktgruppe und Sicht (wertmäßig: Produktionswert zu Planpreisen; mengenmäßig: Gutmenge). Klick auf eine Zeile
   filtert die oberen Visuals, Klick auf Kennzahl oder Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const ART = DATA.artikel.map(([id, name, ag, pg, werk], i) => ({ i, id, name, ag, pg, werk }));
  const PG = DATA.pg, AG = DATA.ag, WERKE = DATA.werke;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const FELD = ["brutto", "gut", "wert", "fs", "ms", "mat"];
  const S = { werk: "alle", pg: "alle", sicht: "wert", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = v => zahl(v * 100, 1) + NBSP + "%";
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];

  /* ---------- Daten ---------- */
  const imFilter = a => (S.werk === "alle" || a.werk === +S.werk) && (S.pg === "alle" || a.pg === +S.pg);
  const artikel = () => ART.filter(imFilter);
  const bereichName = () => (S.pg !== "alle" ? PG[+S.pg] : S.werk === "alle" ? "Produktion gesamt" : WERKE[+S.werk]);
  /* Summe über Artikel und Monate; sz "ist" (i: 0 = Januar 2026 … 23 = Dezember 2027) oder "plan" (0 = Januar 2027) */
  function summe(arts, sz, idx) {
    const o = {};
    FELD.forEach(f => { o[f] = arts.reduce((s, a) => s + idx.reduce((t, i) => t + DATA[sz][a.i][f][i], 0), 0); });
    return kenn(o);
  }
  function kenn(o) {
    const out = S.sicht === "wert" ? o.wert * 1000 : o.gut;              // € bzw. Stück
    o.ap = o.fs ? out / o.fs : 0; o.mp = o.ms ? out / o.ms : 0;
    o.matp = o.mat ? (S.sicht === "wert" ? o.wert / o.mat : o.gut / o.mat) : 0;
    o.gutq = o.brutto ? o.gut / o.brutto : 0;
    return o;
  }
  const H1 = [12, 13, 14, 15, 16, 17], VJ = [0, 1, 2, 3, 4, 5], PL = [0, 1, 2, 3, 4, 5];
  function zeilen() {
    const arts = artikel();
    if (S.pg === "alle")
      return PG.map((p, i) => ({ key: "pg" + i, label: p, arts: arts.filter(a => a.pg === i), info: "Produktgruppe" })).filter(z => z.arts.length);
    const out = [];
    AG.forEach((g, gi) => {
      if (g.pg !== +S.pg) return;
      const ga = arts.filter(a => a.ag === gi);
      if (!ga.length) return;
      out.push({ key: "ag" + gi, label: g.name, arts: ga, info: "Artikelgruppe", trenner: out.length > 0, gruppe: true });
      ga.forEach(a => out.push({ key: "a" + a.i, label: NBSP + NBSP + NBSP + a.name, arts: [a], info: "Artikel " + a.id }));
    });
    return out;
  }
  function fokus() {
    const s = S.auswahl && S.auswahl.typ === "zeile" ? zeilen().find(x => x.key === S.auswahl.key) : null;
    return s ? { arts: s.arts, name: s.label.trim(), teil: true } : { arts: artikel(), name: bereichName(), teil: S.pg !== "alle" };
  }
  /* Einheiten der Sicht */
  const EH = () => (S.sicht === "wert"
    ? { ap: "€ je Fertigungsstunde", mp: "€ je Maschinenstunde", matp: "€ je € Material", apK: "€/h", mpK: "€/h", matpK: "€/€", fap: v => zahl(v, 1), fmp: v => zahl(v, 0), fmat: v => zahl(v, 2) }
    : { ap: "Stück je Fertigungsstunde", mp: "Stück je Maschinenstunde", matp: "Stück je Tsd. € Material", apK: "St./h", mpK: "St./h", matpK: "St./T€",
        fap: v => zahl(v, v >= 100 ? 0 : 1), fmp: v => zahl(v, v >= 100 ? 0 : 1), fmat: v => zahl(v, v >= 100 ? 0 : 1) });

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Produktion gesamt · Januar–Juni 2027 kumuliert" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.pg !== "alle" && !ART.some(a => a.pg === +S.pg && (w === "alle" || a.werk === +w))) S.pg = "alle";
                       S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const pgs = PG.map((p, i) => [String(i), p]).filter(([i]) => ART.some(a => a.pg === +i && (S.werk === "alle" || a.werk === +S.werk)));
    DK.schnitt(L.filter, "Produktgruppe", "dropdown", { optionen: [["alle", "Alle Produktgruppen"], ...pgs], wert: S.pg, breite: 240,
      onChange: w => { S.pg = w; S.auswahl = null; S.sort = null; zeichnen(); } });
    DK.schnitt(L.filter, "Sicht", "knoepfe", { optionen: [["wert", "wertmäßig"], ["menge", "mengenmäßig"]], wert: S.sicht,
      onChange: w => { S.sicht = w; zeichnen(); } });
    const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
    el("label", {}, info, "Zeitraum");
    el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027");
  }
  filterZeichnen();
  const W1 = 478, W2 = 232, W3 = 992 - W1 - W2 - 48;
  const bKz = DK.box("v-kennzahlen", 16, 130, W1, 234);
  const bKu = DK.box("v-kumuliert", 16 + W1 + 24, 130, W2, 234);
  const bMo = DK.box("v-monate", 16 + W1 + W2 + 48, 130, W3, 234);
  DK.haarlinie(370);
  const bMx = DK.box("v-matrix", 16, 378, 992, 264);

  /* ---------- Bullet-Charts ---------- */
  function kennzahlen(f) {
    const i = summe(f.arts, "ist", H1), p = summe(f.arts, "plan", PL), v = summe(f.arts, "ist", VJ), e = EH();
    const pk = DATA.produktivitaet[S.werk];
    return { i, p, v, zeilen: [
      { key: "prod", label: "Produktivität", einheit: "%, produktive / Sollstunden", ist: pk.ist, plan: pk.plan, vj: pk.vj, fmt: pc, prozent: true, richtung: 1,
        hinweis: "Fertigungskostenstellen; gilt für " + (S.werk === "alle" ? "beide Werke" : WERKE[+S.werk]) + ", nicht je Produktgruppe" },
      { key: "ap", label: "Arbeitsproduktivität", einheit: e.ap, ist: i.ap, plan: p.ap, vj: v.ap, fmt: e.fap, richtung: 1,
        hinweis: `${S.sicht === "wert" ? "Produktionswert " + zahl(i.wert, 0) + " Tsd. €" : "Gutmenge " + zahl(i.gut, 0) + " Stück"} / ${zahl(i.fs, 0)} Fertigungsstunden` },
      { key: "mp", label: "Maschinenproduktivität", einheit: e.mp, ist: i.mp, plan: p.mp, vj: v.mp, fmt: e.fmp, richtung: 1,
        hinweis: `Lauf- und Rüstzeit ${zahl(i.ms, 0)} h (Plan ${zahl(p.ms, 0)} h)` },
      { key: "matp", label: "Materialproduktivität", einheit: e.matp, ist: i.matp, plan: p.matp, vj: v.matp, fmt: e.fmat, richtung: 1,
        hinweis: `Materialkosten ${zahl(i.mat, 0)} Tsd. € (Plan ${zahl(p.mat, 0)})` } ] };
  }
  const dProz = (a, b) => (b ? delta((a - b) / Math.abs(b) * 100, 1, NBSP + "%") : "–");
  function botschaftKz(k, f) {
    const z = Object.fromEntries(k.zeilen.map(x => [x.key, x]));
    if (S.auswahl && S.auswahl.typ === "kz") {
      const x = z[S.auswahl.key];
      const d = r => (x.prozent ? delta((x.ist - r) * 100, 1, NBSP + "%-Pkt.") : dProz(x.ist, r));
      return passt([`${x.label}: ${x.fmt(x.ist)}, ${d(x.plan)} zum Plan und ${d(x.vj)} zum Vorjahr`, `${x.label}: ${d(x.plan)} zum Plan`], W1);
    }
    const mehr = k.p.fs ? (k.i.fs - k.p.fs) / k.p.fs * 100 : 0;
    return passt([`Arbeitsproduktivität ${dProz(z.ap.ist, z.ap.plan)} zum Plan: ${delta(mehr, 1, NBSP + "%")} Fertigungsstunden`,
                  `Arbeitsproduktivität ${dProz(z.ap.ist, z.ap.plan)} zum Plan`], W1);
  }

  /* ---------- Kumulierte Produktion gegen Plan ---------- */
  function kumuliert(f) {
    const k = S.sicht === "wert" ? "wert" : "gut", fak = S.sicht === "wert" ? 1e3 : 1;         // € bzw. Stück
    const r = (sz, off) => MON.map((_, i) => f.arts.reduce((s, a) => s + DATA[sz][a.i][k][off + i], 0) * fak);
    const kum = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
    const ist = kum(r("ist", 12)), plan = kum(r("plan", 0)), max = Math.max(...ist, ...plan);
    const eh = max >= 1e6 ? { t: S.sicht === "wert" ? "Mio. €" : "Mio. Stück", f: v => zahl(v / 1e6, max >= 1e8 ? 0 : max >= 1e7 ? 1 : 2) }
                          : { t: S.sicht === "wert" ? "Tsd. €" : "Tsd. Stück", f: v => zahl(v / 1e3, max >= 1e5 ? 0 : 1) };
    return { ist, plan, eh };
  }
  function kumDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Kumulierte Produktion 2027" }, ziel);
    const oben = 34, unten = 20, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(8, slot * 0.4);
    const max = Math.max(...d.ist, ...d.plan, 1), sy = v => oben + PH - v / max * PH;
    const gS = sv("g", { id: "ku-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "kmonat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw, y: sy(d.plan[i]) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(d.plan[i]) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx, y: sy(d.ist[i]), width: bw, height: sy(0) - sy(d.ist[i]), fill: i < 6 ? FARBE.ist : FARBE.fc }, g);
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, MON[i][0]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("kmonat", i));
      RAHMEN.tooltip(hit, () => [`Januar–${RAHMEN.monat(i)} 2027 (${i < 6 ? "Ist" : "Forecast"})`, `${i < 6 ? "Ist" : "Forecast"} ${d.eh.f(d.ist[i])} ${d.eh.t} · Plan ${d.eh.f(d.plan[i])}`,
        `Abweichung ${dProz(d.ist[i], d.plan[i])}`, "Klick hebt hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    const gB = sv("g", { id: "ku-werte" }, svg);
    [[5, "middle"], [11, "end"]].forEach(([i, anker]) => {
      const x = anker === "end" ? breite : slot * i + slot / 2;
      sv("text", { x, y: 12, "text-anchor": anker, class: "muted" }, gB, `Plan ${d.eh.f(d.plan[i])}`);
      sv("text", { x, y: 28, "text-anchor": anker, style: "font-weight:bold" }, gB, d.eh.f(d.ist[i]));
    });
  }

  /* ---------- Monatsverlauf der drei Produktivitäten (Januar–Juni, Vorjahr als Strich) ---------- */
  function monate(f) {
    const e = EH();
    const r = idx => idx.map(i => summe(f.arts, "ist", [i]));
    const a = r(H1), v = r(VJ);
    return [["ap", "Arbeit, " + e.apK, e.fap], ["mp", "Maschine, " + e.mpK, e.fmp], ["matp", "Material, " + e.matpK, e.fmat]]
      .map(([k, label, fmt]) => ({ key: k, label, fmt, ist: a.map(x => x[k]), vj: v.map(x => x[k]) }));
  }
  function monatsDiagramm(ziel, breite, hoehe, reihen) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Produktivität je Monat" }, ziel);
    const n = reihen.length, rh = Math.floor((hoehe - 18) / n), slot = breite / 6, bw = Math.min(16, slot * 0.42);
    reihen.forEach((r, j) => {
      const y0 = j * rh, oben = y0 + 20, PH = rh - 24;
      const lo = Math.min(...r.ist, ...r.vj) * 0.8, hi = Math.max(...r.ist, ...r.vj, 1e-9);
      const sy = v => oben + PH - (v - lo) / (hi - lo || 1) * PH;
      const g0 = sv("g", { id: "mo-" + r.key }, svg);
      sv("text", { x: 0, y: y0 + 12, class: "muted" }, g0, r.label);
      sv("text", { x: breite, y: y0 + 12, "text-anchor": "end", style: "font-weight:bold" }, g0, `${r.fmt(r.ist[0])} → ${r.fmt(r.ist[5])}`);
      for (let i = 0; i < 6; i++) {
        const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
        const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
        sv("rect", { x: cx - bw / 2, y: sy(r.ist[i]), width: bw, height: oben + PH - sy(r.ist[i]), fill: FARBE.ist }, g);
        sv("line", { x1: cx - bw / 2 - 3, x2: cx + bw / 2 + 3, y1: sy(r.vj[i]), y2: sy(r.vj[i]), stroke: "var(--py)", "stroke-width": 3 }, g);
        const hit = sv("rect", { x: slot * i, y: y0, width: slot, height: rh, fill: "transparent" }, g);
        hit.addEventListener("click", () => waehlen("monat", i));
        RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 – ${r.label}`, `Ist ${r.fmt(r.ist[i])} · Vorjahr ${r.fmt(r.vj[i])} (${dProz(r.ist[i], r.vj[i])})`,
          "Säulen beginnen nicht bei null (Ausschnitt je Kennzahl)", "Klick hebt den Monat hervor"]);
      }
      sv("line", { x1: 0, x2: breite, y1: oben + PH + 0.5, y2: oben + PH + 0.5, stroke: "#8C8C8C", "stroke-width": 1, "stroke-dasharray": "2 2" }, g0);
    });
    MON.slice(0, 6).forEach((m, i) => sv("text", { x: slot * i + slot / 2, y: hoehe - 3, "text-anchor": "middle" }, svg, m));
  }

  /* ---------- Matrix ---------- */
  function spalten(eh) {
    const e = EH(), m = v => eh.f(v), t = v => zahl(v, 0);
    return [
      { key: "label", titel: S.pg === "alle" ? "Produktgruppe" : "Artikel" },
      { key: "brutto", titel: "Menge", breite: 66, fmt: m },
      { key: "dpl", titel: "ΔPL %", breite: 92, typ: "delta", richtung: 1, nk: 1, id: "sp-dpl" },
      { key: "gut", titel: "Gutmenge", breite: 76, fmt: m },
      { key: "gutq", titel: "Gut %", breite: 58, fmt: v => zahl(v * 100, 1), id: "sp-gutq" },
      { key: "wert", titel: "Wert", breite: 66, fmt: t, id: "sp-wert" },
      { key: "fs", titel: "Fert.-Std.", breite: 76, fmt: t },
      { key: "ms", titel: "Masch.-Std.", breite: 84, fmt: t },
      { key: "mat", titel: "Material", breite: 68, fmt: t },
      { key: "ap", titel: "Arbeit", breite: 58, fmt: e.fap, id: "sp-ap" },
      { key: "mp", titel: "Maschine", breite: 72, fmt: e.fmp },
      { key: "matp", titel: "Material", breite: 68, fmt: e.fmat } ];
  }
  const werte = arts => { const i = summe(arts, "ist", H1), p = summe(arts, "plan", PL);
    return { ...i, plan: p.brutto, dpl: p.brutto ? (i.brutto - p.brutto) / p.brutto * 100 : 0, apPlan: p.ap }; };
  function matrixZeilen() {
    const z = zeilen().map(x => ({ ...x, werte: werte(x.arts) }));
    if (S.sort && S.pg === "alle") {
      const k = S.sort.key;
      z.sort((a, b) => (k === "label" ? a.label.localeCompare(b.label, "de") : a.werte[k] - b.werte[k]) * (S.sort.ab ? -1 : 1));
    }
    return z;
  }
  function botschaftMx(z) {
    const e = EH();
    if (S.auswahl && S.auswahl.typ === "zeile") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label.trim()}: Menge ${delta(x.werte.dpl, 1, NBSP + "%")} zum Plan, Arbeitsproduktivität ${e.fap(x.werte.ap)} ${e.apK} (Plan ${e.fap(x.werte.apPlan)}), Gutmengenquote ${pc(x.werte.gutq)}`,
                           `${x.label.trim()}: Arbeitsproduktivität ${e.fap(x.werte.ap)} ${e.apK} (Plan ${e.fap(x.werte.apPlan)})`], 992);
    }
    const s = z.filter(x => !x.gruppe || S.pg === "alle").map(x => ({ x, d: x.werte.apPlan ? (x.werte.ap - x.werte.apPlan) / x.werte.apPlan * 100 : 0 })).sort((a, b) => a.d - b.d);
    if (s.length < 2) return "";
    const lo = s[0], hi = s[s.length - 1];
    return passt([`Arbeitsproduktivität zum Plan: ${lo.x.label.trim()} am schwächsten (${delta(lo.d, 1, NBSP + "%")}), ${hi.x.label.trim()} am besten (${delta(hi.d, 1, NBSP + "%")})`,
                  `Arbeitsproduktivität zum Plan: ${lo.x.label.trim()} ${delta(lo.d, 1, NBSP + "%")}, ${hi.x.label.trim()} ${delta(hi.d, 1, NBSP + "%")}`], 992);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${bereichName()} · Januar–Juni 2027 kumuliert` });
    const f = fokus(), k = kennzahlen(f), e = EH();
    let v = DK.visual(bKz, { titel: "Produktivität Januar–Juni 2027", einheit: "Ist, Plan, Vorjahr", botschaft: botschaftKz(k, f) });
    RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: k.zeilen, labelBreite: 196, spalten: [["Ist", 58], ["ΔPL", 82], ["ΔVJ", 82]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: key => waehlen("kz", key) });
    const d = kumuliert(f);
    v = DK.visual(bKu, { titel: "Kum. Produktion", einheit: d.eh.t, botschaft: passt([`Juni ${dProz(d.ist[5], d.plan[5])}, Jahr ${dProz(d.ist[11], d.plan[11])} zum Plan`, `Juni ${dProz(d.ist[5], d.plan[5])} zum Plan`], W2) });
    kumDiagramm(v.flaeche, v.breite, v.hoehe, d);
    const r = monate(f), ap = r[0];
    v = DK.visual(bMo, { titel: "Verlauf je Monat", einheit: "Ist, Vorjahr", botschaft: passt([`Arbeit Juni ${dProz(ap.ist[5], ap.vj[5])} zum Vorjahr`, `Juni ${dProz(ap.ist[5], ap.vj[5])} zum Vorjahr`], W3) });
    monatsDiagramm(v.flaeche, v.breite, v.hoehe, r);
    const z = matrixZeilen(), alle = werte(artikel());
    const max = Math.max(...z.map(x => x.werte.brutto));
    const eh = max >= 100000 ? { t: "Tsd. Stück", f: x => zahl(x / 1000, 1) } : { t: "Stück", f: x => zahl(x, 0) };
    v = DK.visual(bMx, { titel: "Produktion und Produktivität" + (S.pg === "alle" ? " nach Produktgruppen" : " – " + PG[+S.pg]),
                         einheit: `Mengen in ${eh.t}, Wert und Material in Tsd. €, Produktivität in ${e.apK} bzw. ${e.matpK}`, botschaft: botschaftMx(z) });
    DK.matrix(v.flaeche, { spalten: spalten(eh), zeilenhoehe: 18,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })), { key: "summe", label: "Summe", werte: alle, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : null, onClick: key => waehlen("zeile", key),
      sortierung: S.pg === "alle" ? S.sort : null,
      onSort: S.pg === "alle" ? key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); } : null,
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte; return [`${x.label.trim()} – ${y.info}`,
        `Produktionsmenge ${zahl(w.brutto, 0)} Stück (Plan ${zahl(w.plan, 0)}, ${delta(w.dpl, 1, NBSP + "%")}), Gutmenge ${zahl(w.gut, 0)} = ${pc(w.gutq)}`,
        `Produktionswert zu Planpreisen ${zahl(w.wert, 0)} Tsd. € · Material ${zahl(w.mat, 0)} Tsd. €`,
        `${zahl(w.fs, 0)} Fertigungsstunden → ${e.fap(w.ap)} ${e.apK} (Plan ${e.fap(w.apPlan)}) · ${zahl(w.ms, 0)} Maschinenstunden → ${e.fmp(w.mp)} ${e.mpK}`,
        "Klick filtert die oberen Visuals"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Was die Produktivität sagt",
        text: "Die Botschaft verbindet die Kennzahlen: Die Mitarbeiter sind stärker ausgelastet als geplant (Produktivität 68,3 %), aber je Fertigungsstunde entsteht weniger Wert als im Plan – es wurden mehr Stunden für die Menge gebraucht. Das Original zeigte Linien und eine Tabelle ohne Aussage." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Plan als Rahmen, Vorjahr als Strich",
        text: "Ist anthrazit, Forecast grau, Plan als Rahmen bzw. Strich, Vorjahr hellgrau; Abweichungen nach Wirkung. Im Original war der Plan blau und Ist schwarz, die Produktivitätslinien blau und rot ohne Bedeutung der Farbe, die Gutmengenquote lag auf einer Rot-Gelb-Grün-Skala." },
      { nr: 3, ziel: "bu-ap", anker: "links", versatz: [252, -10], regel: "EXPRESS – Passende Darstellung", titel: "Kennzahlen mit Vergleich",
        text: "Arbeits-, Maschinen- und Materialproduktivität stehen als Bullet-Charts mit Plan und Vorjahr und der Abweichung in Prozent. Im Original gab es nur den Verlauf ohne Vergleichswert; ob 1,75 € je Stunde gut oder schlecht ist, blieb offen." },
      { nr: 4, ziel: "mo-ap", anker: "links", versatz: [118, 0], regel: "EXPRESS – Passende Darstellung", titel: "Drei kleine Diagramme statt zweier Achsen",
        text: "Jede Produktivität hat ihr eigenes kleines Säulendiagramm mit dem Vorjahr als Strich und den Werten von Januar und Juni. Das Original legte Arbeits- und Maschinenproduktivität auf eine Achse und die Materialproduktivität auf eine zweite, die bei 12,20 begann und den Rückgang überzeichnete; Legende und Monatsachse überdeckten sich." },
      { nr: 5, ziel: "ku-saeulen", anker: "links", versatz: [40, 40], regel: "CHECK – Visuelle Integrität", titel: "Forecast statt stehender Ist-Säule",
        text: "Die kumulierte Produktion läuft nach Juni als Forecast (grau) weiter. Im Original blieb die Ist-Säule von Juli bis Dezember auf dem Juniwert stehen. Die Werte je Stunde waren dort um den Faktor 1.000 zu klein (73.301 € / 46.739 h = 1,57 € je Stunde)." },
      { nr: 6, ziel: "sp-wert", anker: "links", versatz: [30, 0], regel: "CHECK – Visuelle Integrität", titel: "Konstante Preise",
        text: "Der Produktionswert ist die Gutmenge zu Planpreisen 2027; so zeigt die Produktivität Mengen- und Zeiteffekte, keine Preisänderungen. Die Stunden stammen aus dem Cockpit-Modell (produktive Stunden der Fertigung, Lauf- und Rüstzeit der Anlagen) und sind verursachungsgerecht auf die Artikel verteilt." },
      { nr: 7, ziel: "filter", versatz: [-66, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Wertmäßig oder mengenmäßig",
        text: "Der Umschalter „Sicht“ aus dem Original bleibt und wirkt auf Kennzahlen, Verlauf, kumulierte Produktion und Matrix. Die Matrix zeigt Produktgruppen, über den Datenschnitt Produktgruppe Artikelgruppen und Artikel; die Spalten folgen der Rechnung von der Menge über Einsatzgrößen zur Produktivität." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gitter und Farbskala",
        text: "Gitternetzlinien, Achsenskalen, Diagrammrahmen, die farbig gefüllte Spalte GM % und der Stempel entfallen; Werte sind direkt beschriftet. Die Abweichung der Menge zum Plan ist ein Balken an der Nulllinie statt eines roten oder grünen Kästchens." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Produktion (Szenario, Artikel, Monat, Produktionsmenge, Gutmenge, Produktionswert, Fertigungsstunden, Maschinenstunden, Materialkosten) wie in der CSV-Datei, Dimension Artikel (Werk, Produktgruppe, Artikelgruppe).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-66, 14], titel: "Datenschnitte Werk, Produktgruppe, Sicht", visual: "Datenschnitt (Kacheln), Datenschnitt (Dropdown), Feldparameter als Kacheln",
        felder: "Werk; Produktgruppe; Sicht = Feldparameter mit den Measures wertmäßig bzw. mengenmäßig", hinweis: "Arbeitsproduktivität wertmäßig = DIVIDE([Produktionswert], [Fertigungsstunden]); mengenmäßig = DIVIDE([Gutmenge], [Fertigungsstunden])." },
      { id: "B", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Produktivitätskennzahlen", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44, Überlappung 100 %), Fehlerbalken Plan; Tabelle rechts: Ist, ΔPL, ΔVJ", format: "Abweichungen nach Wirkung #00806B / #C62828",
        hinweis: "Produktivität der Mitarbeiter aus der Stundentabelle des Personals (produktive / Sollstunden), nur nach Werk filterbar." },
      { id: "C", ziel: "v-kumuliert", versatz: [0, 0], titel: "Produktion kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Plan kumuliert, Ist/Forecast kumuliert (DATESYTD)", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F" },
      { id: "D", ziel: "v-monate", versatz: [0, 0], titel: "Verlauf je Monat", visual: "Drei Säulendiagramme (kleine Vielfache)",
        felder: "X: Monat Januar–Juni; Wert: jeweilige Produktivität; Vorjahr als Linie nur mit Markierungen", format: "Säulen #3A3F44, Markierung #C9C9C9; Y-Achse aus, Beschriftung Januar und Juni" },
      { id: "E", ziel: "v-matrix", versatz: [0, 0], titel: "Produktion und Produktivität", visual: "Matrix",
        felder: "Zeilen: Produktgruppe, Artikelgruppe, Artikel; Werte: Plan, Menge, ΔPL %, Gutmenge, Gut %, Wert, Fertigungs- und Maschinenstunden, Material, drei Produktivitäten",
        format: "ΔPL %: Datenbalken mit Achse, positiv #00806B, negativ #C62828" },
    ],
    theme: DK.thema(),
    csv: { name: "produktivitaet_daten.csv", text: () => {
      const z = ["Szenario;Werk;Produktgruppe;Artikelgruppe;Artikel;Bezeichnung;Jahr;Monat;Produktionsmenge_Stk;Gutmenge_Stk;Produktionswert_TEUR;Fertigungsstunden;Maschinenstunden;Materialkosten_TEUR"];
      const f = v => String(v).replace(".", ",");
      [["ist", 24], ["plan", 36]].forEach(([sz, m0]) => ART.forEach(a => { const r = DATA[sz][a.i];
        r.gut.forEach((_, i) => { const m = m0 + i; z.push([sz === "plan" ? "Plan" : m > 41 ? "Forecast" : "Ist", WERKE[a.werk], PG[a.pg], AG[a.ag].name, a.id, a.name,
          2024 + Math.floor(m / 12), m % 12 + 1, r.brutto[i], r.gut[i], f(r.wert[i]), f(r.fs[i]), f(r.ms[i]), f(r.mat[i])].join(";")); }); }));
      return z.join("\r\n"); } },
    tabellen: () => {
      const f = fokus(), k = kennzahlen(f), d = kumuliert(f), r = monate(f), z = matrixZeilen(), e = EH();
      return [
        { titel: `Produktivität Januar–Juni 2027 – ${f.name}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"],
          zeilen: k.zeilen.map(x => [`${x.label} (${x.einheit})`, x.fmt(x.ist), x.fmt(x.plan), x.fmt(x.vj)]) },
        { titel: `Produktion kumuliert 2027 (${d.eh.t})`, kopf: ["Monat", "Ist/FC", "Plan"], zeilen: MON.map((m, i) => [m + (i < 6 ? "" : " (FC)"), d.eh.f(d.ist[i]), d.eh.f(d.plan[i])]) },
        { titel: "Produktivität je Monat (Ist | Vorjahr)", kopf: ["Monat", ...r.map(x => x.label)], zeilen: MON.slice(0, 6).map((m, i) => [m, ...r.map(x => `${x.fmt(x.ist[i])} | ${x.fmt(x.vj[i])}`)]) },
        { titel: "Produktion und Produktivität", kopf: ["Zeile", "Plan (St.)", "Menge (St.)", "ΔPL %", "Gutmenge", "Gut %", "Wert T€", "Fert.-Std.", "Masch.-Std.", "Material T€", e.apK, e.mpK, e.matpK],
          zeilen: z.map(x => { const w = x.werte; return [x.label.trim(), zahl(w.plan, 0), zahl(w.brutto, 0), delta(w.dpl, 1), zahl(w.gut, 0), zahl(w.gutq * 100, 1), zahl(w.wert, 0), zahl(w.fs, 0), zahl(w.ms, 0), zahl(w.mat, 0), e.fap(w.ap), e.fmp(w.mp), e.fmat(w.matp)]; }) },
      ];
    },
  });
  zeichnen();
})();
