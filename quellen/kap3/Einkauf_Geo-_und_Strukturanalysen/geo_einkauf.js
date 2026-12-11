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
/* Abb. 3.142 „Einkauf: Geo- und Strukturanalysen“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links eine Kachelkarte der sieben Lieferantenregionen (Deutschland Nord, West, Mitte, Ost, Süd; Österreich; Schweiz –
   ohne Kartenkacheln oder Bibliotheken, Bildsprache wie Abb. 3.112): Flächenhelligkeit = Anteil am Gesamtwert, in der
   Kachel Wert, Anteil, Zahl der Lieferanten und ΔVJ. Rechts die Struktur nach Warengruppen und nach Lieferantenklassen
   (ABC nach EK-Volumen). Schalter Kennzahl (EK-Volumen, Bestellungen). Klick auf eine Region, Warengruppe oder Klasse
   filtert die anderen Visuals, Esc hebt auf. EK-Volumen ist ein Kostenblock: Anstieg zum Vorjahr ungünstig.
   Daten: geo_einkauf.json aus daten_geo_einkauf.py (Basismodell + Bereichsmodul Einkauf), Januar–Juni 2027 und Vorjahr. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const REG = DATA.regionen, WG = DATA.wg, KL = ["A-Lieferanten", "B-Lieferanten", "C-Lieferanten"], Z = DATA.zeilen, GR = DATA.grenzen;
  const S = { kz: "vol", auswahl: null, sort: {} };                  // auswahl: {dim: "region" | "wg" | "kl", key}
  const KZ = { vol: { name: "EK-Volumen", einheit: "Mio. €", j: 4, richtung: -1, fmt: v => zahl(v / 1000, 1), spalte: "Mio. €" },
               best: { name: "Bestellungen", einheit: "Anzahl", j: 5, richtung: 0, fmt: v => zahl(v, 0), spalte: "Anzahl" } };
  const IDX = { region: 1, wg: 2, kl: 3 };
  const NAME = { region: i => REG[i][0], wg: i => WG[i], kl: i => KL[i] };
  const TITEL = { region: "Region", wg: "Warengruppe", kl: "Klasse" };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (dim, key) => { S.auswahl = S.auswahl && S.auswahl.dim === dim && S.auswahl.key === key ? null : { dim, key }; zeichnen(); };
  const FUELL = ["#EFEFEF", "#D4D4D4", "#A9A9A9", "#6E747A", "#3A3F44"], GRENZEN = [10, 15, 20, 25];   // Anteil in %

  /* ---------- Daten ---------- */
  function gruppe(dim, n) {
    const f = S.auswahl && S.auswahl.dim !== dim ? S.auswahl : null, j = KZ[S.kz].j;
    const out = Array.from({ length: n }, (_, i) => ({ key: i, name: NAME[dim](i), wert: 0, vj: 0, lief: 0 }));
    Z.forEach(z => { if (f && z[IDX[f.dim]] !== f.key) return; const x = out[z[IDX[dim]]]; x.wert += z[j]; x.vj += z[j + 2]; if (z[4] > 0) x.lief++; });
    const ges = out.reduce((s, x) => s + x.wert, 0), gvj = out.reduce((s, x) => s + x.vj, 0);
    out.forEach(x => { x.anteil = ges > 0 ? x.wert / ges : null; x.dvj = x.vj > 0 ? (x.wert - x.vj) / x.vj * 100 : null; });
    return { dim, zeilen: out, ges, gvj, dvj: gvj > 0 ? (ges - gvj) / gvj * 100 : null, lief: out.reduce((s, x) => s + x.lief, 0) };
  }
  const p1 = v => (v == null ? "–" : delta(v, 1, NBSP + "%")), pa = v => (v == null ? "–" : zahl(v * 100, 1) + NBSP + "%");
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const filterText = () => (S.auswahl ? `${S.auswahl.dim === "kl" ? "" : TITEL[S.auswahl.dim] + " "}${NAME[S.auswahl.dim](S.auswahl.key)}` : "alle Lieferanten");

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "gut", "schlecht"], untertitel: "Januar–Juni 2027 kumuliert · 29 Lieferanten in Deutschland, Österreich und der Schweiz" });
  DK.schnitt(L.filter, "Kennzahl", "knoepfe", { optionen: [["vol", "EK-Volumen"], ["best", "Bestellungen"]], wert: S.kz, onChange: w => { S.kz = w; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-auswahl" }, L.filter);
  el("label", {}, info, "Auswahl (Klick auf Region, Warengruppe oder Lieferantenklasse)");
  const infoText = el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "");
  const bK = DK.box("v-karte", 16, 130, 456, 512);
  el("div", { class: "rh-vlinie", style: "left:482px;top:130px;height:512px" }, document.getElementById("seite"));
  const bW = DK.box("v-wg", 494, 130, 514, 290);
  DK.haarlinie(428, 494, 16);
  const bA = DK.box("v-kl", 494, 438, 514, 204);

  /* ---------- Kachelkarte ---------- */
  function karte(flaeche, breite, hoehe, g) {
    const kz = KZ[S.kz];
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Kachelkarte der Lieferantenregionen" }, flaeche);
    const legH = 26, gap = 8, kw = Math.floor((breite - 2 * gap) / 3), kh = Math.floor((hoehe - legH - 3 * gap) / 4);
    const lg = sv("g", { id: "k-legende" }, svg);
    sv("text", { x: 0, y: 13, class: "muted" }, lg, "Anteil:");
    let x = 50;
    ["unter 10 %", "10–15 %", "15–20 %", "20–25 %", "ab 25 %"].forEach((t, i) => {
      sv("rect", { x, y: 2, width: 13, height: 13, fill: FUELL[i], stroke: "#9A9A9A", "stroke-width": 0.5 }, lg);
      sv("text", { x: x + 17, y: 13, class: "muted" }, lg, t); x += 17 + tw(t) + 10; });
    const gew = S.auswahl && S.auswahl.dim === "region" ? S.auswahl.key : null;
    g.zeilen.forEach(r => {
      const [name, land, sp, ze] = REG[r.key], x0 = sp * (kw + gap), y0 = legH + ze * (kh + gap);
      const kl = r.anteil == null ? 0 : GRENZEN.filter(q => r.anteil * 100 >= q).length, hell = kl < 3;
      const gg = sv("g", { class: "dk-klick" + (gew != null && gew !== r.key ? " dk-blass" : ""), id: "k-" + r.key }, svg);
      sv("rect", { x: x0, y: y0, width: kw, height: kh, fill: FUELL[kl], stroke: "#9A9A9A", "stroke-width": 0.5 }, gg);
      const tf = hell ? "#1A1A1A" : "#FFFFFF";
      sv("text", { x: x0 + 8, y: y0 + 20, style: `font-weight:bold;fill:${tf}` }, gg, name);
      sv("text", { x: x0 + kw - 8, y: y0 + 20, "text-anchor": "end", style: `fill:${tf}` }, gg, `${r.lief} Lief.`);
      sv("text", { x: x0 + 8, y: y0 + 46, style: `font-size:20px;font-weight:bold;fill:${tf}` }, gg, kz.fmt(r.wert));
      sv("text", { x: x0 + 8, y: y0 + 65, style: `fill:${tf}` }, gg, "Anteil " + pa(r.anteil));
      sv("rect", { x: x0 + 1, y: y0 + kh - 23, width: kw - 2, height: 22, fill: "#FFFFFF" }, gg);
      const w = r.dvj == null ? "neutral" : wirkung(r.dvj, kz.richtung, 1);
      sv("text", { x: x0 + 8, y: y0 + kh - 7, class: "muted" }, gg, "ΔVJ");
      sv("text", { x: x0 + kw - 8, y: y0 + kh - 7, "text-anchor": "end", style: `fill:${w === "neutral" ? "var(--text)" : FARBE[w]}` }, gg, p1(r.dvj));
      const hit = sv("rect", { x: x0, y: y0, width: kw, height: kh, fill: "transparent" }, gg);
      hit.addEventListener("click", () => waehlen("region", r.key));
      RAHMEN.tooltip(hit, () => [`Region ${name} (${land})`, `${kz.name} ${kz.fmt(r.wert)} ${kz.einheit} · Vorjahr ${kz.fmt(r.vj)} · ΔVJ ${p1(r.dvj)}`,
        `Anteil ${pa(r.anteil)} an ${kz.fmt(g.ges)} ${kz.einheit} (${filterText()})`, `${r.lief} Lieferanten: ${Z.filter(z => z[1] === r.key && z[4] > 0 && !(S.auswahl && S.auswahl.dim !== "region" && z[IDX[S.auswahl.dim]] !== S.auswahl.key)).map(z => DATA.lieferanten[z[0]].replace("Lieferant ", "")).join(", ")}`,
        "Klick filtert Warengruppen und Lieferantenklassen"]);
    });
    sv("text", { x: 0, y: legH + 20, class: "muted", id: "k-land" }, svg, "Deutschland");
    sv("text", { x: kw + gap + 4, y: legH + 3 * (kh + gap) + 20, class: "muted" }, svg, "Nachbarländer");
  }

  /* ---------- Strukturtabellen ---------- */
  function struktur(box, g, plural, id, zh) {
    const kz = KZ[S.kz], so = S.sort[g.dim];
    const zs = g.zeilen.filter(x => x.wert > 0 || x.vj > 0);
    if (so) zs.sort((a, b) => { const x = a[so.key], y = b[so.key]; return so.key === "name" ? a.key - b.key : x == null ? 1 : y == null ? -1 : so.ab ? y - x : x - y; });
    const top = zs.filter(x => x.anteil != null).sort((a, b) => b.wert - a.wert);
    const stark = zs.filter(x => x.dvj != null).sort((a, b) => b.dvj - a.dvj);
    let b;
    if (!top.length || g.ges <= 0) b = "Keine Werte in dieser Auswahl";
    else if (g.dim === "kl") b = passt([`${top[0].lief} ${top[0].name} liefern ${pa(top[0].anteil)} ${S.kz === "vol" ? "des EK-Volumens" : "der Bestellungen"}; ${zs.filter(x => x.key === 2).map(x => `${x.lief} C-Lieferanten nur ${pa(x.anteil)}`).join("")}`.replace(/; $/, ""),
                                        `${top[0].lief} ${top[0].name} liefern ${pa(top[0].anteil)}`], 514);
    else b = passt([`${top[0].name} führt mit ${pa(top[0].anteil)}; stärkster Anstieg zum Vorjahr: ${stark[0].name} (${p1(stark[0].dvj)})`, `${top[0].name} führt mit ${pa(top[0].anteil)}`], 514);
    const v = DK.visual(box, { titel: `${kz.name} nach ${plural}`, einheit: `${kz.einheit}, Anteil und ΔVJ in %`, botschaft: b });
    DK.matrix(v.flaeche, {
      spalten: [{ key: "name", titel: TITEL[g.dim], breite: 160 }, { key: "lief", titel: "Lief.", breite: 50, fmt: x => zahl(x, 0), id: id + "-lief" },
                { key: "wert", titel: kz.spalte, breite: 66, fmt: kz.fmt },
                { key: "anteil", titel: "Anteil", breite: 116, typ: "anteil", id: id + "-anteil" },
                { key: "dvj", titel: "ΔVJ %", breite: 118, typ: "delta", richtung: kz.richtung, nk: 1, id: id + "-dvj" }],
      zeilen: zs.map(x => ({ key: x.key, label: x.name, werte: { lief: x.lief, wert: x.wert, anteil: x.anteil, dvj: x.dvj } }))
        .concat([{ key: "ges", label: "Gesamt", summe: true, werte: { lief: g.lief, wert: g.ges, anteil: null, dvj: g.dvj } }]),
      zeilenhoehe: zh, auswahl: S.auswahl && S.auswahl.dim === g.dim ? S.auswahl.key : null, onClick: k => waehlen(g.dim, k),
      sortierung: so, onSort: key => { S.sort[g.dim] = so && so.key === key ? (so.ab ? { key, ab: false } : null) : { key, ab: true }; zeichnen(); },
      tooltip: z => { const x = g.zeilen[z.key]; return [`${g.dim === "kl" ? "" : TITEL[g.dim] + " "}${x.name}`, `${kz.name} ${kz.fmt(x.wert)} ${kz.einheit} · Vorjahr ${kz.fmt(x.vj)} · ΔVJ ${p1(x.dvj)}`,
        `Anteil ${pa(x.anteil)}, ${x.lief} Lieferanten (${filterText()})`,
        g.dim === "kl" ? `Klasse nach EK-Volumen Januar–Juni: A bis ${zahl(GR[0] * 100)} %, B bis ${zahl(GR[1] * 100)} % kumuliert` : "", "Klick filtert die anderen Visuals"].filter(Boolean); } });
  }

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const kz = KZ[S.kz];
    infoText.textContent = S.auswahl ? filterText() + " – Esc hebt auf" : "keine";
    infoText.style.color = S.auswahl ? "var(--text)" : "var(--muted)";
    const r = gruppe("region", REG.length), w = gruppe("wg", WG.length), k = gruppe("kl", 3);
    AKT = { r, w, k };
    const top = r.zeilen.slice().sort((a, b) => b.wert - a.wert)[0];
    const ausl = r.zeilen.filter(x => REG[x.key][1] !== "Deutschland").reduce((a, x) => a + x.wert, 0);
    const schwach = r.zeilen.filter(x => x.wert > 0).sort((a, b) => a.wert - b.wert)[0];
    const v = DK.visual(bK, { titel: `${kz.name} nach Region`, einheit: kz.einheit,
      botschaft: r.ges <= 0 ? "Keine Werte in dieser Auswahl" :
        passt([`Österreich und Schweiz liefern ${pa(ausl / r.ges)}; ${schwach.name} mit ${pa(schwach.anteil)} am schwächsten`,
               `Österreich und Schweiz liefern zusammen ${pa(ausl / r.ges)}`, `${top.name} vorn mit ${pa(top.anteil)}`], 456) });
    karte(v.flaeche, v.breite, v.hoehe, r);
    struktur(bW, w, "Warengruppe", "w", 25);
    struktur(bA, k, "Lieferantenklasse", "a", 25);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-karte", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen den Anteil der Nachbarländer, die führende Warengruppe und das Gewicht der A-Lieferanten – berechnet für Kennzahl und Auswahl. Das Original zeigte nur Titel wie „Anteil nach Warengruppen“." },
      { nr: 2, ziel: "k-0", versatz: [0, 62], regel: "EXPRESS – Passende Darstellung", titel: "Kachelkarte statt Landkarte mit Säulen",
        text: "Sieben gleich große Kacheln in geografischer Anordnung zeigen die Lieferantenregionen; die Helligkeit steht für den Anteil, Wert, Zahl der Lieferanten und ΔVJ stehen in der Kachel. Im Original standen zwei kleine Säulen je Land auf einer farbigen Landkarte; Deutschland war nicht nach Regionen gegliedert." },
      { nr: 3, ziel: "w-anteil", versatz: [4, -4], regel: "EXPRESS – Passende Darstellung", titel: "Balken statt Kreisdiagramme",
        text: "Anteile der Warengruppen und Lieferantenklassen stehen als Balken ab null mit Prozentwert; sieben Warengruppen lassen sich so genau vergleichen. Die beiden Kreisdiagramme des Originals brauchten Legenden und acht Farben." },
      { nr: 4, ziel: "w-dvj", versatz: [4, -4], regel: "UNIFY – Semantische Notation", titel: "Farbe nur für Abweichungen",
        text: "Werte sind anthrazit bzw. grau gestuft; die Veränderung zum Vorjahr ist rot, wenn das EK-Volumen steigt (Kosten), und blaugrün, wenn es sinkt – in Karte und Tabellen gleich, dieselbe Bildsprache wie in der Geo-Analyse des Vertriebs. Im Original bedeutete Blau Menge, Orange Volumen und in den Kreisen jede Farbe etwas anderes." },
      { nr: 5, ziel: "f-auswahl", anker: "links", versatz: [-2, 10], regel: "CONDENSE – Informationsdichte", titel: "Eine Kennzahl, drei Sichten, Kreuzfilter",
        text: "Der Schalter wechselt zwischen EK-Volumen und Bestellungen; ein Klick auf Region, Warengruppe oder Klasse filtert die beiden anderen Visuals. So ersetzt eine Seite die zwölf Filterfelder des Originals und zeigt zusätzlich die Veränderung zum Vorjahr." },
      { nr: 6, ziel: "v-kl", versatz: [0, 0], regel: "CHECK – Visuelle Integrität", titel: "Summen stimmen überein",
        text: "Jede Sicht summiert auf 71,5 Mio. € EK-Volumen wie im Start-Cockpit; die Lieferantenklassen folgen der ABC-Analyse (A bis 80 %, B bis 95 %). Im Original ergaben die Warengruppen 204, die Lieferantengruppen 180 und die Karte 270 Mio. €. Die „EK-Menge in t“ entfällt: Tonnen, Meter und Stück lassen sich nicht addieren." },
      { nr: 7, ziel: "k-land", versatz: [80, -6], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Kein Kartenhintergrund",
        text: "Meere, Nachbarstaaten, Grenzen und Kartenkacheln entfallen; übrig bleiben die Flächen, die Daten tragen. Warengruppen tragen die Bezeichnungen des Datenmodells statt „Kunststoffe, Metall, Holz, Baustoffe“." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle je Lieferant (Region, Warengruppe, ABC-Klasse, EK-Volumen, Bestellungen, Vorjahreswerte) wie in der CSV-Datei; Dimension Region mit den Rasterfeldern Spalte und Zeile.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [250, 14], titel: "Schalter Kennzahl", visual: "Datenschnitt (Kachel) auf einen Feldparameter",
        felder: "Feldparameter Kennzahl: EK-Volumen, Bestellungen", hinweis: "Die Auswahl entsteht durch Kreuzfilter der Visuals (Interaktionen bearbeiten: Filter)." },
      { id: "B", ziel: "v-karte", versatz: [-40, 0], titel: "Kachelkarte der Regionen", visual: "Matrix (Zeilen: Rasterzeile, Spalten: Rasterspalte) oder Formenzuordnung (Shape Map) mit eigener TopoJSON-Datei",
        felder: "Werte: Measure mit Regionsname, Wert, Anteil, Lieferanten (DISTINCTCOUNT) und ΔVJ (mehrzeilig); Hintergrundfarbe: Regel nach Anteil",
        format: "Hintergrund in fünf Stufen #EFEFEF, #D4D4D4, #A9A9A9, #6E747A, #3A3F44; Schrift ab Stufe 4 weiß; ΔVJ mit bedingter Schriftfarbe #C62828 (Anstieg) / #00806B (Rückgang)",
        hinweis: "Ohne Kartenhintergrund; die Kacheln brauchen keine Geodaten und keine Internetverbindung." },
      { id: "C", ziel: "v-wg", versatz: [-40, 0], titel: "Struktur nach Warengruppe", visual: "Tabelle",
        felder: "Warengruppe, Lieferanten, Wert, Anteil (DIVIDE durch ALLSELECTED), ΔVJ %", format: "Anteil: Datenbalken #3A3F44 (Minimum 0, Maximum 1); ΔVJ: Datenbalken positiv #C62828, negativ #00806B" },
      { id: "D", ziel: "v-kl", versatz: [-40, 0], titel: "Struktur nach Lieferantenklasse", visual: "Tabelle", felder: "wie C mit Lieferant[ABC-Klasse]",
        hinweis: "ABC-Klasse als berechnete Spalte der Lieferantentabelle (kumulierter Anteil am EK-Volumen Januar–Juni)." },
    ],
    theme: DK.thema(),
    csv: { name: "geo_strukturanalyse_einkauf_daten.csv", text: () => {
      const z = ["Lieferant;Region;Land;Warengruppe;ABC_Klasse;EK_Volumen_2027_TEUR;Bestellungen_2027;EK_Volumen_VJ_TEUR;Bestellungen_VJ"];
      Z.forEach(([li, r, g, k, ...v]) => z.push([DATA.lieferanten[li], REG[r][0], REG[r][1], WG[g], "ABC"[k], ...v.map(x => String(x).replace(".", ","))].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => [["r", "Region"], ["w", "Warengruppe"], ["k", "Lieferantenklasse"]].map(([q, n]) => ({
      titel: `${KZ[S.kz].name} nach ${n}, Januar–Juni 2027 (${KZ[S.kz].einheit}) – ${filterText()}`, kopf: [n, "Lieferanten", "Ist", "Vorjahr", "Anteil", "ΔVJ"],
      zeilen: AKT[q].zeilen.map(x => [x.name, x.lief, KZ[S.kz].fmt(x.wert), KZ[S.kz].fmt(x.vj), pa(x.anteil), p1(x.dvj)])
        .concat([["Gesamt", AKT[q].lief, KZ[S.kz].fmt(AKT[q].ges), KZ[S.kz].fmt(AKT[q].gvj), "", p1(AKT[q].dvj)]]) })),
  });
  zeichnen();
})();
