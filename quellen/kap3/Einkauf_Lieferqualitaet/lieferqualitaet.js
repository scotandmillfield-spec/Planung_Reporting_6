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
/* Abb. 3.149 „Einkauf: Lieferqualität“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Drei Kennzahlen je Monat Januar–Juni 2027 mit Vorjahr (Strich) und Ziel (Linie): Reklamationsquote (reklamierte /
   alle Lieferungen), Rücklaufquote (Gutschriften für Rücklieferungen / EK-Volumen) und Gutschriftenquote
   (Gutschriften / Wert der reklamierten Lieferungen, ohne Ziel und ohne Wertung); darunter die Lieferanten mit
   Lieferungen, Reklamationen, EK-Volumen, Rücklieferungen und den drei Quoten. Datenschnitte Warengruppe, Einkäufer,
   Lieferantenland; Klick auf einen Lieferanten filtert die Diagramme, Klick auf einen Monat die Tabelle, Spaltenköpfe
   sortieren, Esc hebt auf. Daten: lieferqualitaet.json aus daten_lieferqualitaet.py. */
(() => {
  "use strict";
  const { zahl, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const WG = DATA.wg, ZI = DATA.ziele;
  const ART = DATA.artikel.map(([name, wg]) => ({ name, wg }));
  const LIEF = DATA.lieferanten.map(([name, wg, ek, land], li) => ({ li, name, wg, ek, land }));
  const Z = DATA.zeilen;            // [Szenario 0 Ist | 2 VJ, Monat, Lieferant, Artikel, Lieferungen, reklamiert, EK-Volumen, Gutschrift, Wert reklamiert]
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"];
  const TOP = 11;
  const KZ = [
    { key: "rq", titel: "Reklamationsquote", einheit: "% der Lieferungen", ziel: ZI.reklamationsquote_lieferanten, richtung: -1, f: k => (k.lief ? k.rekl / k.lief : null) },
    { key: "ruq", titel: "Rücklaufquote", einheit: "% des EK-Volumens", ziel: ZI.ruecklaufquote, richtung: -1, f: k => (k.ekv ? k.gs / k.ekv : null) },
    { key: "gq", titel: "Gutschriftenquote", einheit: "% des reklamierten Werts", ziel: null, richtung: 0, f: k => (k.rw ? k.gs / k.rw : null) },
  ];
  const S = { wg: "alle", ek: "alle", land: "alle", auswahl: null, sort: { key: "rq", ab: true } };   // auswahl: {typ: "lief", li} | {typ: "monat", m}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const q1 = v => (v == null ? "–" : zahl(v * 100, 1)), pc = v => (v == null ? "–" : zahl(v * 100, 1) + NBSP + "%"), t0 = v => zahl(v, 0);

  /* ---------- Verdichtung ---------- */
  const basis = z => (S.wg === "alle" || LIEF[z[2]].wg === +S.wg) && (S.ek === "alle" || LIEF[z[2]].ek === +S.ek) && (S.land === "alle" || LIEF[z[2]].land === +S.land);
  function summe(f) {
    const k = { lief: 0, rekl: 0, ekv: 0, gs: 0, rw: 0 };
    Z.forEach(z => { if (basis(z) && f(z)) { k.lief += z[4]; k.rekl += z[5]; k.ekv += z[6]; k.gs += z[7]; k.rw += z[8]; } });
    KZ.forEach(x => { k[x.key] = x.f(k); });
    return k;
  }
  const lfAuswahl = z => !S.auswahl || S.auswahl.typ !== "lief" || z[2] === S.auswahl.li;
  const mAuswahl = z => !S.auswahl || S.auswahl.typ !== "monat" || z[1] === S.auswahl.m;

  /* ---------- Layout: drei Spalten ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj", "gut", "schlecht"], untertitel: "Januar–Juni 2027 · Vorjahr 2026 · Ziele: Reklamationsquote 10 %, Rücklaufquote 2 %" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Warengruppe", "dropdown", { optionen: [["alle", "Alle Warengruppen"], ...WG.map((n, i) => [String(i), n])], wert: S.wg, breite: 200, onChange: v => { S.wg = v; neu(); } });
  DK.schnitt(L.filter, "Einkäufer", "dropdown", { optionen: [["alle", "Alle Einkäufer"], ...DATA.einkaeufer.map((n, i) => [String(i), n])], wert: S.ek, breite: 160, onChange: v => { S.ek = v; neu(); } });
  DK.schnitt(L.filter, "Lieferantenland", "dropdown", { optionen: [["alle", "Alle Länder"], ...DATA.laender.map((n, i) => [String(i), n])], wert: S.land, breite: 150, onChange: v => { S.land = v; neu(); } });
  const SB = 318, SX = [16, 353, 690];
  const bD = KZ.map((k, i) => DK.box("v-" + k.key, SX[i], 130, SB, 190));
  [343, 680].forEach(x => el("div", { class: "rh-vlinie", style: `left:${x}px;top:130px;height:190px` }, document.getElementById("seite")));
  DK.haarlinie(327);
  const bTab = DK.box("v-tabelle", 16, 334, 992, 308);

  /* ---------- Monatssäulen je Kennzahl ---------- */
  function monate(ziel, breite, hoehe, kz) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": kz.titel + " je Monat" }, ziel);
    const rechts = kz.ziel != null ? 44 : 0, oben = 18, unten = 20, PW = breite - rechts, PH = hoehe - oben - unten, slot = PW / 6, bw = Math.min(24, slot * 0.42);
    const w = [0, 1, 2, 3, 4, 5].map(m => ({ i: summe(z => z[0] === 0 && z[1] === m && lfAuswahl(z))[kz.key], v: summe(z => z[0] === 2 && z[1] === m && lfAuswahl(z))[kz.key] }));
    const max = Math.max(...w.flatMap(x => [x.i || 0, x.v || 0]), kz.ziel || 0, 1e-9) * 1.12, sy = v => oben + PH - v / max * PH;
    const g0 = sv("g", { id: "saeulen-" + kz.key }, svg);
    w.forEach((x, m) => {
      const cx = slot * m + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.m !== m;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
      if (x.i != null) sv("rect", { x: cx - bw / 2, y: sy(x.i), width: bw, height: sy(0) - sy(x.i), fill: FARBE.ist }, g);
      if (x.v != null) sv("line", { x1: cx - bw / 2 - 4, x2: cx + bw / 2 + 4, y1: sy(x.v), y2: sy(x.v), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx, y: Math.min(sy(x.i ?? 0), x.v != null ? sy(x.v) - 2 : 1e9) - 5, "text-anchor": "middle", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, g, x.i == null ? "–" : zahl(x.i * 100, 1));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, MON[m]);
      const hit = sv("rect", { x: slot * m, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.auswahl = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.m === m ? null : { typ: "monat", m }; zeichnen(); });
      RAHMEN.tooltip(hit, () => { const k = summe(z => z[0] === 0 && z[1] === m && lfAuswahl(z)); return [`${kz.titel}, ${RAHMEN.monat(36 + m)} 2027`, `Ist ${pc(x.i)} · Vorjahr ${pc(x.v)}${kz.ziel != null ? " · Ziel " + pc(kz.ziel) : ""}`,
        `${t0(k.rekl)} von ${t0(k.lief)} Lieferungen reklamiert · Gutschriften ${t0(k.gs)} T€ · EK-Volumen ${t0(k.ekv)} T€`, "Klick filtert die Lieferantentabelle"]; });
    });
    sv("line", { x1: 0, x2: PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    if (kz.ziel != null) {
      const gZ = sv("g", { id: "ziel-" + kz.key }, svg);
      sv("line", { x1: 0, x2: PW + 4, y1: sy(kz.ziel), y2: sy(kz.ziel), stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, gZ);
      sv("text", { x: PW + 8, y: sy(kz.ziel) - 8, dy: "0.35em" }, gZ, "Ziel");
      sv("text", { x: PW + 8, y: sy(kz.ziel) + 9, dy: "0.35em", style: "font-weight:bold" }, gZ, zahl(kz.ziel * 100, 0));
    }
  }

  /* ---------- Lieferantentabelle ---------- */
  function lieferanten() {
    const ls = [...new Set(Z.filter(z => z[0] === 0 && basis(z) && mAuswahl(z) && z[4] > 0).map(z => z[2]))];
    return ls.map(li => ({ li, k: summe(z => z[0] === 0 && z[2] === li && mAuswahl(z)), v: summe(z => z[0] === 2 && z[2] === li && mAuswahl(z)) }));
  }
  function sortiert(xs) {
    const { key, ab } = S.sort;
    return xs.slice().sort((a, b) => {
      if (key === "label") return a.li - b.li;
      if (key === "wgname") return LIEF[a.li].wg - LIEF[b.li].wg;
      const x = a.k[key], y = b.k[key]; if (x == null) return 1; if (y == null) return -1;
      return (ab ? y - x : x - y) || b.k.ekv - a.k.ekv;
    });
  }
  const SP = [
    { key: "label", titel: "Lieferant", breite: 130, id: "sp-name" }, { key: "wgname", titel: "Warengruppe", breite: 150, typ: "text" },
    { key: "lief", titel: "Lieferungen", breite: 88, fmt: t0 }, { key: "rekl", titel: "reklamiert", breite: 82, fmt: t0 },
    { key: "rq", titel: "Reklam.-Quote %", breite: 140, typ: "anteil", textBreite: 42, id: "sp-rq" },
    { key: "ekv", titel: "EK-Volumen", breite: 92, fmt: t0 }, { key: "gs", titel: "Rücklieferung", breite: 102, fmt: t0, id: "sp-gs" },
    { key: "ruq", titel: "Rücklauf %", breite: 88, fmt: q1, id: "sp-ruq" }, { key: "gq", titel: "Gutschrift %", breite: 96, fmt: q1, id: "sp-gq" },
  ];
  function tabelleZeichnen(ziel, xs) {
    const s = sortiert(xs), zeig = s.slice(0, TOP), rest = s.slice(TOP), maxRq = Math.max(0.4, ...xs.map(x => x.k.rq || 0));
    const a = S.auswahl && S.auswahl.typ === "lief" ? S.auswahl.li : null;
    const zeile = (key, label, k, extra = {}) => ({ key, label, k, werte: { ...k, rq: k.rq == null ? null : k.rq / maxRq, wgname: "", ...extra } });
    const zeilen = zeig.map(x => ({ ...zeile(x.li, LIEF[x.li].name, x.k, { wgname: WG[LIEF[x.li].wg] }), li: x.li, v: x.v }));
    if (rest.length) { const set = new Set(rest.map(x => x.li)); zeilen.push({ ...zeile("rest", `übrige ${rest.length}`, summe(z => z[0] === 0 && set.has(z[2]) && mAuswahl(z)), { wgname: "Lieferanten" }), rest: true }); }
    zeilen.push({ ...zeile("gesamt", "Gesamt", summe(z => z[0] === 0 && mAuswahl(z))), summe: true });
    const t = DK.matrix(ziel, { spalten: SP, zeilen, zeilenhoehe: 18, sortierung: S.sort,
      onSort: key => { S.sort = S.sort.key === key ? { key, ab: !S.sort.ab } : { key, ab: true }; zeichnen(); },
      onClick: key => { if (key === "rest") return; S.auswahl = S.auswahl && S.auswahl.typ === "lief" && S.auswahl.li === key ? null : { typ: "lief", li: key }; zeichnen(); },
      tooltip: z => [`${z.label}${z.li != null ? " – " + WG[LIEF[z.li].wg] + ", " + DATA.laender[LIEF[z.li].land] + ", Einkäufer " + DATA.einkaeufer[LIEF[z.li].ek] : ""}`,
        `${t0(z.k.rekl)} von ${t0(z.k.lief)} Lieferungen reklamiert = ${pc(z.k.rq)}${z.v ? " (Vorjahr " + pc(z.v.rq) + ")" : ""}`,
        `Rücklieferungen ${t0(z.k.gs)} T€ = ${pc(z.k.ruq)} des EK-Volumens (${t0(z.k.ekv)} T€)`, `Gutschriftenquote ${pc(z.k.gq)} des reklamierten Werts (${t0(z.k.rw)} T€)`,
        z.li != null ? "Klick filtert die Diagramme" : ""].filter(Boolean) });
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = zeilen[r], c = tr.cells;
      const tx = c[4].querySelector("text"); if (tx) tx.textContent = q1(z.k.rq);
      const svg = c[4].querySelector("svg");
      if (svg) { const W = +svg.getAttribute("width"), x = 42 + ZI.reklamationsquote_lieferanten / maxRq * (W - 44); sv("line", { x1: x, x2: x, y1: 1, y2: 14, stroke: "#1A1A1A", "stroke-width": 1.5 }, svg); }
      if (z.k.rq != null) { const kl = wirkung((z.k.rq - ZI.reklamationsquote_lieferanten) * 100, -1, 1); if (kl !== "neutral" && tx) tx.style.fill = FARBE[kl]; }
      if (z.k.ruq != null) { const kl = wirkung((z.k.ruq - ZI.ruecklaufquote) * 100, -1, 1); if (kl !== "neutral") c[7].style.color = FARBE[kl]; }
      if (z.rest) [...c].forEach(td => { td.style.color = "var(--muted)"; });
      if (a != null && !z.summe && !z.rest && z.li !== a) tr.classList.add("dk-blass");
    });
  }

  /* ---------- Botschaften ---------- */
  const passtT = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaftKz(kz, k, v) {
    const i = k[kz.key], vj = v[kz.key];
    if (i == null) return "Keine Lieferungen in dieser Auswahl";
    const zus = kz.ziel != null ? `Ziel ${q1(kz.ziel)}` : "ohne Ziel";
    return passtT([`Jan–Jun ${pc(i)} – ${zus}, Vorjahr ${pc(vj)}`, `Jan–Jun ${pc(i)}, Vorjahr ${pc(vj)}`], SB);
  }
  function botschaftTab(xs) {
    if (!xs.length) return "Keine Lieferanten in dieser Auswahl";
    const ueber = xs.filter(x => x.k.rq > ZI.reklamationsquote_lieferanten), top = xs.slice().sort((a, b) => b.k.rekl - a.k.rekl)[0];
    const ges = xs.reduce((s, x) => s + x.k.rekl, 0);
    return passtT([`${ueber.length} von ${xs.length} Lieferanten über dem Reklamationsziel von ${q1(ZI.reklamationsquote_lieferanten)}${NBSP}%; die meisten Reklamationen bei ${LIEF[top.li].name} (${top.k.rekl} von ${ges}, ${pc(top.k.rq)})`,
                   `${ueber.length} von ${xs.length} Lieferanten über dem Reklamationsziel von ${q1(ZI.reklamationsquote_lieferanten)}${NBSP}%`], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    const name = S.auswahl && S.auswahl.typ === "lief" ? LIEF[S.auswahl.li].name : "";
    const k = summe(z => z[0] === 0 && lfAuswahl(z)), v = summe(z => z[0] === 2 && lfAuswahl(z));
    KZ.forEach((kz, i) => {
      const t = [`${kz.titel}${name ? " " + name.replace("Lieferant ", "L ") : ""}`, kz.titel].find(x => tw(`${x}, ${kz.einheit}`, 16, true) <= SB - 4) || kz.titel;
      const vis = DK.visual(bD[i], { titel: t, einheit: tw(`${t}, ${kz.einheit}`, 16, true) <= SB - 4 ? kz.einheit : "%", botschaft: botschaftKz(kz, k, v) });
      monate(vis.flaeche, vis.breite, vis.hoehe, kz);
    });
    const xs = lieferanten();
    const mon = S.auswahl && S.auswahl.typ === "monat" ? RAHMEN.monat(36 + S.auswahl.m) + " 2027" : "Januar–Juni 2027";
    const vis = DK.visual(bTab, { titel: `Lieferqualität nach Lieferanten, ${mon}`, einheit: "Werte in T€, Quoten in %", botschaft: botschaftTab(xs), abstand: 2 });
    tabelleZeichnen(vis.flaeche, xs);
    STAND = { k, v, xs };
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Wer reklamiert wird",
        text: "Über der Tabelle steht, wie viele Lieferanten über dem Reklamationsziel liegen und wer die meisten Reklamationen verursacht; über jedem Diagramm der Halbjahreswert gegen Ziel und Vorjahr. Das Original zeigte nur Zahlen." },
      { nr: 2, ziel: "v-rq", versatz: [0, 20], regel: "CONDENSE – Informationsdichte", titel: "Kennzahl und Verlauf in einem Visual",
        text: "Je Kennzahl ein Säulendiagramm mit Vorjahresstrich und Ziellinie; der Halbjahreswert steht in der Botschaft. Das Original trennte Bullet-Chart (Quote) und Säulen (absolute Werte) in sechs Visuals mit eigenen Achsen." },
      { nr: 3, ziel: "v-ruq", versatz: [0, 20], regel: "CHECK – Visuelle Integrität", titel: "Quoten auf Wertbasis",
        text: "Die Rücklaufquote bezieht die Gutschriften für Rücklieferungen auf das EK-Volumen – Mengen verschiedener Einheiten (t, m, Stück) lassen sich nicht summieren. Im Original wurden Rücklaufmengen über alle Artikel addiert, und Reklamations- (13,3 %) und Gutschriftenquote (28,8 %) passten nicht zur Tabelle." },
      { nr: 4, ziel: "v-gq", versatz: [0, 20], regel: "UNIFY – Semantische Notation", titel: "Wertung nur mit Ziel",
        text: "Reklamations- und Rücklaufquote sind gegen ihr Ziel gefärbt (rot = überschritten). Die Gutschriftenquote hat kein Ziel und bleibt neutral: Ein hoher Wert heißt, dass ein großer Teil des reklamierten Werts gutgeschrieben wurde. Im Original waren alle drei Werte rot bzw. gelb ohne erkennbare Regel." },
      { nr: 5, ziel: "v-tabelle", anker: "links", versatz: [670, 0], regel: "EXPRESS – Passende Darstellung", titel: "Balken mit Ziellinie",
        text: "Die Reklamationsquote je Lieferant steht als Balken mit Ziellinie bei 10 %; die Zahl ist rot, wenn das Ziel überschritten ist. Im Original füllten rote Balken alle Quotenspalten unabhängig vom Ziel." },
      { nr: 6, ziel: "v-tabelle", anker: "links", versatz: [620, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Höchste Reklamationsquote zuerst",
        text: "Die Lieferanten sind nach Reklamationsquote sortiert, die elf auffälligsten einzeln, die übrigen zusammengefasst; jeder Spaltenkopf sortiert neu. Die Stornospalten des Originals entfallen (im Datenmodell nicht geführt)." },
      { nr: 7, ziel: "filter", anker: "links", versatz: [640, 30], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Drei Datenschnitte",
        text: "Warengruppe, Einkäufer und Lieferantenland genügen; Bestelltyp, Produktgruppe, Region und die Datumsfelder entfallen, ebenso Stempel, Gitternetz und die pastellfarbenen Säulen." },
      { nr: 8, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Ist und Vorjahr wie überall",
        text: "Ist-Säulen anthrazit, Vorjahr als hellgrauer Strich, Ziel als gestrichelte Linie – dieselbe Notation wie auf den übrigen Einkaufsseiten. Das Original nutzte Blau, Dunkelrot und Apricot für drei Kennzahlen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Lieferqualität (Monat, Jahr, Lieferant, Einkaufsartikel, Lieferungen, reklamiert, EK-Volumen, Gutschrift, Wert reklamiert) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [20, 30], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Warengruppe, Einkäufer, Lieferantenland" },
      { id: "B", ziel: "v-rq", versatz: [-40, 0], titel: "Quoten je Monat (dreimal)", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Wert: Quote Ist; Vorjahr als Fehlerbalken (SAMEPERIODLASTYEAR); konstante Linie Ziel", format: "Säulen #3A3F44, Vorjahr #C9C9C9, Ziel gestrichelt #1A1A1A",
        hinweis: "Reklamationsquote = DIVIDE([reklamiert]; [Lieferungen]); Rücklaufquote = DIVIDE([Gutschrift]; [EK-Volumen]); Gutschriftenquote = DIVIDE([Gutschrift]; [Wert reklamiert])." },
      { id: "C", ziel: "v-tabelle", versatz: [-40, 0], titel: "Lieferantentabelle", visual: "Tabelle",
        felder: "Lieferant, Warengruppe, Lieferungen, reklamiert, Reklamationsquote, EK-Volumen, Rücklieferung, Rücklaufquote, Gutschriftenquote",
        format: "Reklamationsquote: Datenbalken #3A3F44; Schriftfarbe der Quoten gegen Ziel #C62828 / #00806B", hinweis: "Top-N-Filter (11) nach Reklamationsquote; Rest als eigene Zeile." },
    ],
    theme: DK.thema(),
    csv: { name: "lieferqualitaet_daten.csv", text: () => {
      const z = ["Jahr;Monat;Lieferant;Warengruppe;Einkaeufer;Einkaufsartikel;Lieferungen;Lieferungen_reklamiert;EK_Volumen_TEUR;Gutschrift_Ruecklieferung_TEUR;Wert_reklamierte_Lieferungen_TEUR"];
      Z.forEach(([s, m, li, e, ...v]) => z.push([s === 0 ? 2027 : 2026, m + 1, LIEF[li].name, WG[LIEF[li].wg], DATA.einkaeufer[LIEF[li].ek], ART[e].name, ...v.map(fz)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const { k, v, xs } = STAND;
      return [
        { titel: "Quoten Januar–Juni", kopf: ["Kennzahl", "Ist", "Ziel", "Vorjahr"], zeilen: KZ.map(x => [x.titel, pc(k[x.key]), x.ziel == null ? "–" : pc(x.ziel), pc(v[x.key])]) },
        { titel: "Lieferanten", kopf: ["Lieferant", "Lieferungen", "reklamiert", "Reklamationsquote", "EK-Volumen T€", "Rücklieferung T€", "Rücklaufquote", "Gutschriftenquote"],
          zeilen: sortiert(xs).map(x => [LIEF[x.li].name, t0(x.k.lief), t0(x.k.rekl), pc(x.k.rq), t0(x.k.ekv), t0(x.k.gs), pc(x.k.ruq), pc(x.k.gq)]) },
      ];
    },
  });
  zeichnen();
})();
