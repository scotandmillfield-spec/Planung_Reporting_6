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
/* Abb. 3.148 „Einkauf: Liefertreue“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Oben links Liefertreue, Lieferzeit und Ø Verzug verspäteter Lieferungen als Bullet-Charts (Ist, Ziel, Vorjahr), oben
   rechts die Liefertreue je Monat mit Vorjahr und Ziel, unten die Bestellungen als Einzelsätze mit Bedarfseingang,
   Bestelltermin, bestätigtem Termin, Lieferdatum, Lieferzeit und Verzug (Lieferdatum − bestätigter Termin; positiv =
   verspätet, ungünstig). Datenschnitte Warengruppe, Einkäufer, Lieferant, Zeitraum; Klick auf eine Bestellung wählt
   ihren Lieferanten, Klick auf einen Monat filtert die Bestellungen, Spaltenköpfe sortieren, Esc hebt auf.
   Daten: liefertreue.json aus daten_liefertreue.py (Bestellungen des Basismodells). */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const WG = DATA.wg, ZI = DATA.ziele, T27 = DATA.tag_jan27, T26 = DATA.tag_jan26;
  const ART = DATA.artikel.map(([name, wg]) => ({ name, wg }));
  const LIEF = DATA.lieferanten.map(([name, wg, ek], li) => ({ li, name, wg, ek }));
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"];
  const datum = t => new Date(2024, 0, 1 + t);
  const monatVon = t => { const d = datum(t); return { j: d.getFullYear(), m: d.getMonth() }; };
  const B = DATA.zeilen.map(([nr, li, e, wert, bedarf, bestellt, bestaetigt, geliefert]) => {
    const mj = monatVon(geliefert);
    return { nr, li, e, wert, bedarf, bestellt, bestaetigt, geliefert, j: mj.j, m: mj.m, lz: geliefert - bestellt, verzug: geliefert - bestaetigt };
  });
  const ZEIGEN = 12;
  const S = { wg: "alle", ek: "alle", lief: "alle", zeit: "alle", auswahl: null, sort: { key: "verzug", ab: true } };   // auswahl: {typ: "lief", li} | {typ: "monat", m}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const pc = v => (v == null ? "–" : zahl(v * 100, 1) + NBSP + "%"), z1 = v => (v == null ? "–" : zahl(v, 1));
  const dat = t => { const d = datum(t); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };

  /* ---------- Filter und Kennzahlen ---------- */
  const basis = b => (S.wg === "alle" || ART[b.e].wg === +S.wg) && (S.ek === "alle" || LIEF[b.li].ek === +S.ek) && (S.lief === "alle" || b.li === +S.lief);
  const imZeitraum = b => S.zeit === "alle" || b.m === +S.zeit;
  const lfAuswahl = b => !S.auswahl || S.auswahl.typ !== "lief" || b.li === S.auswahl.li;
  function kennwerte(liste) {
    const n = liste.length, sp = liste.filter(b => b.verzug > 0);
    return { n, treue: n ? liste.filter(b => b.verzug <= 0).length / n : null, zeit: n ? liste.reduce((s, b) => s + b.lz, 0) / n : null,
             spaet: sp.length, verzug: sp.length ? sp.reduce((s, b) => s + b.verzug, 0) / sp.length : null };
  }
  const jahr = (j, f = () => true) => B.filter(b => b.j === j && basis(b) && imZeitraum(b) && lfAuswahl(b) && f(b));

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj", "gut", "schlecht"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Warengruppe", "dropdown", { optionen: [["alle", "Alle Warengruppen"], ...WG.map((n, i) => [String(i), n])], wert: S.wg, breite: 180, onChange: v => { S.wg = v; neu(); } });
  DK.schnitt(L.filter, "Einkäufer", "dropdown", { optionen: [["alle", "Alle Einkäufer"], ...DATA.einkaeufer.map((n, i) => [String(i), n])], wert: S.ek, breite: 140, onChange: v => { S.ek = v; neu(); } });
  DK.schnitt(L.filter, "Lieferant", "dropdown", { optionen: [["alle", "Alle Lieferanten"], ...LIEF.filter(l => B.some(b => b.li === l.li)).map(l => [String(l.li), l.name])], wert: S.lief, breite: 150,
    onChange: v => { S.lief = v; neu(); } });
  DK.schnitt(L.filter, "Lieferdatum 2027", "knoepfe", { optionen: [["alle", "Jan–Jun"], ...MON.map((n, i) => [String(i), n])], wert: S.zeit, onChange: v => { S.zeit = v; neu(); } });
  const bKz = DK.box("v-kennzahlen", 16, 130, 486, 190);
  const bMon = DK.box("v-monat", 522, 130, 486, 190);
  DK.haarlinie(327);
  const bTab = DK.box("v-tabelle", 16, 334, 992, 308);

  /* ---------- Liefertreue je Monat ---------- */
  function monatsDiagramm(ziel, breite, hoehe) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Liefertreue je Monat" }, ziel);
    const rechts = 70, oben = 18, unten = 20, PW = breite - rechts, PH = hoehe - oben - unten, slot = PW / 6, bw = Math.min(30, slot * 0.42);
    const sy = v => oben + PH - v * PH;
    const fl = (j, m) => B.filter(b => b.j === j && b.m === m && basis(b) && lfAuswahl(b));
    const g0 = sv("g", { id: "mon-saeulen" }, svg);
    for (let m = 0; m < 6; m++) {
      const k = kennwerte(fl(2027, m)), v = kennwerte(fl(2026, m)), cx = slot * m + slot / 2;
      const blass = (S.auswahl && S.auswahl.typ === "monat" && S.auswahl.m !== m) || (S.zeit !== "alle" && +S.zeit !== m);
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
      if (k.treue != null) sv("rect", { x: cx - bw / 2, y: sy(k.treue), width: bw, height: sy(0) - sy(k.treue), fill: FARBE.ist }, g);
      if (v.treue != null) sv("line", { x1: cx - bw / 2 - 4, x2: cx + bw / 2 + 4, y1: sy(v.treue), y2: sy(v.treue), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx, y: Math.min(sy(k.treue ?? 0), v.treue != null ? sy(v.treue) - 2 : 1e9, sy(ZI.liefertreue)) - 5, "text-anchor": "middle", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, g, k.treue == null ? "–" : zahl(k.treue * 100, 0));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, MON[m]);
      const hit = sv("rect", { x: slot * m, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.auswahl = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.m === m ? null : { typ: "monat", m }; zeichnen(); });
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(36 + m)} 2027`, `Liefertreue ${pc(k.treue)} (${k.n - k.spaet} von ${k.n} pünktlich) · Vorjahr ${pc(v.treue)}`,
        `Lieferzeit ${z1(k.zeit)} Tage · Ø Verzug der verspäteten ${z1(k.verzug)} Tage`, "Klick filtert die Bestellungen"]);
    }
    sv("line", { x1: 0, x2: PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    const gZ = sv("g", { id: "mon-ziel" }, svg);
    sv("line", { x1: 0, x2: PW + 4, y1: sy(ZI.liefertreue), y2: sy(ZI.liefertreue), stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, gZ);
    sv("text", { x: PW + 10, y: sy(ZI.liefertreue) - 8, dy: "0.35em" }, gZ, "Ziel");
    sv("text", { x: PW + 10, y: sy(ZI.liefertreue) + 9, dy: "0.35em", style: "font-weight:bold" }, gZ, zahl(ZI.liefertreue * 100, 0));
  }

  /* ---------- Bestellungen ---------- */
  function liste() {
    const fm = S.auswahl && S.auswahl.typ === "monat" ? b => b.m === S.auswahl.m : () => true;
    return B.filter(b => b.j === 2027 && basis(b) && imZeitraum(b) && fm(b));
  }
  function sortiert(xs) {
    const { key, ab } = S.sort, k = key === "label" ? "nr" : key;
    return xs.slice().sort((a, b) => (k === "lieferant" ? a.li - b.li : k === "artikel" ? ART[a.e].name.localeCompare(ART[b.e].name) : (ab ? b[k] - a[k] : a[k] - b[k])) || a.nr - b.nr);
  }
  const SP = [
    { key: "label", titel: "Bestellung", breite: 92, id: "sp-nr" }, { key: "lieferant", titel: "Lieferant", breite: 110, typ: "text" },
    { key: "artikel", titel: "Einkaufsartikel", breite: 178, typ: "text" },
    { key: "bedarf", titel: "Bedarf", breite: 90, fmt: dat }, { key: "bestellt", titel: "Bestellt", breite: 90, fmt: dat },
    { key: "bestaetigt", titel: "Bestätigt", breite: 90, fmt: dat, id: "sp-best" }, { key: "geliefert", titel: "Geliefert", breite: 90, fmt: dat },
    { key: "lz", titel: "Lieferzeit Tage", breite: 120, typ: "anteil", textBreite: 34, id: "sp-lz" },
    { key: "verzug", titel: "Verzug Tage", breite: 132, typ: "delta", richtung: -1, nk: 0, textBreite: 36, id: "sp-verzug" },
  ];
  function tabelleZeichnen(ziel, xs) {
    const s = sortiert(xs), zeig = s.slice(0, ZEIGEN), maxLz = Math.max(...B.map(b => b.lz), 1);
    const a = S.auswahl && S.auswahl.typ === "lief" ? S.auswahl.li : null;
    const zeilen = zeig.map(b => ({ key: b.nr, b, label: `B${String(b.nr).padStart(5, "0")}`,
      werte: { lieferant: LIEF[b.li].name, artikel: ART[b.e].name, bedarf: b.bedarf, bestellt: b.bestellt, bestaetigt: b.bestaetigt, geliefert: b.geliefert, lz: b.lz / maxLz, verzug: b.verzug } }));
    if (s.length > ZEIGEN) zeilen.push({ key: "rest", summe: true, label: `+ ${s.length - ZEIGEN}`, werte: { lieferant: "weitere Bestellungen", artikel: "", bedarf: null, bestellt: null, bestaetigt: null, geliefert: null, lz: null, verzug: null } });
    const t = DK.matrix(ziel, { spalten: SP, zeilen, zeilenhoehe: 18, sortierung: S.sort, auswahl: null,
      onSort: key => { S.sort = S.sort.key === key ? { key, ab: !S.sort.ab } : { key, ab: true }; zeichnen(); },
      onClick: nr => { const b = B.find(x => x.nr === nr); S.auswahl = S.auswahl && S.auswahl.typ === "lief" && S.auswahl.li === b.li ? null : { typ: "lief", li: b.li }; zeichnen(); },
      tooltip: z => { const b = z.b; return [`Bestellung ${z.label} – ${LIEF[b.li].name}`, `${ART[b.e].name}, Bestellwert ${zahl(b.wert, 1)} T€`,
        `Bedarf ${dat(b.bedarf)} · bestellt ${dat(b.bestellt)} · bestätigt ${dat(b.bestaetigt)} · geliefert ${dat(b.geliefert)}`,
        `Lieferzeit ${b.lz} Tage, ${b.verzug > 0 ? b.verzug + " Tage verspätet" : b.verzug < 0 ? -b.verzug + " Tage vor Termin" : "termingerecht"}`, "Klick wählt den Lieferanten"]; } });
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = zeilen[r];
      if (z.summe) { [...tr.cells].forEach(td => { td.style.fontWeight = "normal"; td.style.color = "var(--muted)"; }); return; }
      const tx = tr.cells[7].querySelector("text"); if (tx) tx.textContent = zahl(z.b.lz, 0);
      if (a != null && z.b.li !== a) tr.classList.add("dk-blass");
    });
    return s.length;
  }

  /* ---------- Botschaften ---------- */
  const passtT = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaftKz(k, v, name) {
    const wer = name ? name + ": " : "";
    return passtT([`${wer}${k.spaet} von ${k.n} Lieferungen verspätet, im Mittel ${z1(k.verzug)} Tage (Vorjahr ${z1(v.verzug)})`,
                   `${wer}${k.spaet} von ${k.n} Lieferungen verspätet`], 486);
  }
  function botschaftMon() {
    const w = [0, 1, 2, 3, 4, 5].map(m => kennwerte(B.filter(b => b.j === 2027 && b.m === m && basis(b) && lfAuswahl(b))));
    const ok = w.filter(x => x.treue != null && x.treue >= ZI.liefertreue).length;
    const min = w.reduce((b, x, i) => (x.treue != null && (b < 0 || x.treue < w[b].treue) ? i : b), -1);
    if (min < 0) return "Keine Lieferungen in dieser Auswahl";
    return passtT([`${ok === 0 ? "Kein Monat" : ok + " von 6 Monaten"} im Ziel; Tiefpunkt ${RAHMEN.monat(36 + min)} mit ${pc(w[min].treue)}`,
                   `Tiefpunkt ${MON[min]} mit ${pc(w[min].treue)}`], 486);
  }
  function botschaftTab(xs) {
    if (!xs.length) return "Keine Bestellungen in dieser Auswahl";
    const sp = xs.filter(b => b.verzug > 0), je = {};
    sp.forEach(b => { je[b.li] = (je[b.li] || 0) + 1; });
    const top = Object.entries(je).sort((a, b) => b[1] - a[1])[0];
    const max = xs.reduce((m, b) => (b.verzug > m.verzug ? b : m), xs[0]);
    if (!top) return passtT([`Alle ${xs.length} Bestellungen termingerecht geliefert`], 992);
    return passtT([`${sp.length} von ${xs.length} Bestellungen verspätet, die meisten bei ${LIEF[top[0]].name} (${top[1]}); größter Verzug ${max.verzug} Tage (${ART[max.e].name}, ${LIEF[max.li].name})`,
                   `${sp.length} von ${xs.length} Bestellungen verspätet; größter Verzug ${max.verzug} Tage`], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    const zr = S.zeit === "alle" ? "Januar–Juni 2027" : RAHMEN.monat(36 + +S.zeit) + " 2027";
    L.kopfNeu({ untertitel: `Lieferungen der Lieferanten · ${zr} · Ziel ${zahl(ZI.liefertreue * 100, 0)} % Liefertreue, ${zahl(ZI.lieferzeit, 0)} Tage Lieferzeit` });
    const k = kennwerte(jahr(2027)), v = kennwerte(jahr(2026)), name = S.auswahl && S.auswahl.typ === "lief" ? LIEF[S.auswahl.li].name : "";
    let vis = DK.visual(bKz, { titel: "Liefertreue und Lieferzeit", einheit: "Ist gegenüber Ziel und Vorjahr", botschaft: botschaftKz(k, v, name) });
    RAHMEN.bullet(vis.flaeche, { breite: vis.breite, hoehe: vis.hoehe, labelBreite: 150, spalten: [["Ist", 64], ["ΔZiel", 96], ["ΔVJ", 90]],
      zeilen: [{ key: "treue", label: "Liefertreue", einheit: "% pünktlich", ist: k.treue, plan: ZI.liefertreue, vj: v.treue, fmt: pc, prozent: true, richtung: 1, hinweis: "Lieferung bis zum bestätigten Termin" },
               { key: "zeit", label: "Lieferzeit", einheit: "Tage, Ø", ist: k.zeit, plan: ZI.lieferzeit, vj: v.zeit, fmt: z1, richtung: -1, hinweis: "Bestelltermin bis Lieferung" },
               { key: "verzug", label: "Verzug", einheit: "Tage, Ø verspätete", ist: k.verzug, plan: null, vj: v.verzug, fmt: z1, richtung: -1, hinweis: "Lieferdatum − bestätigter Termin; ohne Ziel" }] });
    vis = DK.visual(bMon, { titel: "Liefertreue je Monat 2027", einheit: "%", botschaft: botschaftMon() });
    monatsDiagramm(vis.flaeche, vis.breite, vis.hoehe);
    const xs = liste();
    vis = DK.visual(bTab, { titel: "Bestellungen", einheit: `${S.sort.key === "verzug" && S.sort.ab ? "größter Verzug zuerst, " : ""}Lieferdatum ${S.auswahl && S.auswahl.typ === "monat" ? RAHMEN.monat(36 + S.auswahl.m) + " 2027" : zr}`,
      botschaft: botschaftTab(xs), abstand: 2 });
    tabelleZeichnen(vis.flaeche, xs);
    STAND = { k, v, xs };
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Wer liefert zu spät",
        text: "Über der Tabelle stehen Zahl der verspäteten Bestellungen, der Lieferant mit den meisten Verspätungen und der größte Verzug; über den Bullet-Charts der mittlere Verzug gegenüber dem Vorjahr. Das Original zeigte nur Werte." },
      { nr: 2, ziel: "bu-kopf", versatz: [-290, 0], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts mit Ziel und Vorjahr",
        text: "Liefertreue und Lieferzeit stehen als Bullet-Charts mit Ziel (Strich) und Vorjahr (grauer Balken), ergänzt um den mittleren Verzug der verspäteten Lieferungen. Im Original lag eine rote Linie ohne Bedeutung über den Balken, und die Lieferzeit war grün, obwohl sie über dem Vorjahr lag." },
      { nr: 3, ziel: "v-monat", versatz: [0, 20], regel: "EXPRESS – Passende Darstellung", titel: "Verlauf je Monat ergänzt",
        text: "Die Liefertreue je Monat mit Vorjahresstrich und Ziellinie zeigt, dass kein Monat das Ziel erreicht und die Liefertreue seit Jahresbeginn unter dem Vorjahr liegt. Das Original zeigte nur den Durchschnitt." },
      { nr: 4, ziel: "v-tabelle", anker: "links", versatz: [590, 0], regel: "UNIFY – Semantische Notation", titel: "Verzug positiv = verspätet = rot",
        text: "Der Verzug ist Lieferdatum minus bestätigter Termin: positive Werte sind Verspätungen (rot), negative eine Lieferung vor Termin (blaugrün). Im Original stand eine Verspätung als negative Zahl in einem roten Rahmen." },
      { nr: 5, ziel: "v-tabelle", anker: "links", versatz: [540, 0], regel: "CHECK – Visuelle Integrität", titel: "Ein Maßstab, echte Einzelsätze",
        text: "Lieferzeitbalken teilen einen Maßstab; die Bestellungen sind die Einzelsätze des Datenmodells, aus denen auch die Liefertreue von 73,5 % im Start-Cockpit berechnet wird. Die Zeilen „open“ des Originals entfallen – zum Stichtag ist im Modell keine Lieferung offen." },
      { nr: 6, ziel: "sp-nr", versatz: [-6, 18], regel: "STRUCTURE – Inhalte ordnen", titel: "Größter Verzug zuerst",
        text: "Standard ist die Sortierung nach Verzug, damit die kritischen Bestellungen oben stehen; jeder Spaltenkopf sortiert neu. Von 894 Bestellungen stehen zwölf in der Tabelle, alle in der Lernplattform per Sortierung und Filter erreichbar." },
      { nr: 7, ziel: "filter", anker: "links", versatz: [1000, 30], regel: "CONDENSE – Informationsdichte", titel: "Filter auf Lieferant und Monat",
        text: "Warengruppe, Einkäufer, Lieferant und Monat grenzen die Bestellungen ein; ein Klick auf eine Bestellung wählt ihren Lieferanten für alle Visuals. Die Felder Bestelltyp, Produktgruppe, Region und die Datumsfelder des Originals entfallen." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel und Rahmen",
        text: "Stempel, Gitternetz und die Rahmenbalken des Verzugs entfallen; der Kopf nennt Zeitraum und Ziele." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Bestellungen (Einzelsätze mit Bedarfseingang, Bestelltermin, bestätigtem Termin, Lieferdatum) wie in der CSV-Datei; berechnete Spalten Lieferzeit, Verzug, pünktlich.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [20, 30], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown, Kachel)", felder: "Warengruppe, Einkäufer, Lieferant, Monat des Lieferdatums" },
      { id: "B", ziel: "v-kennzahlen", versatz: [-40, 0], titel: "Bullet-Charts", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Ist #3A3F44, Vorjahr #C9C9C9 (breiter), Ziel als Fehlerbalken; Tabelle Ist, ΔZiel, ΔVJ", hinweis: "Liefertreue = DIVIDE(COUNTROWS(FILTER(Bestellungen; [Verzug] <= 0)); COUNTROWS(Bestellungen))." },
      { id: "C", ziel: "v-monat", versatz: [-40, 0], titel: "Liefertreue je Monat", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Wert: Liefertreue; Vorjahr als Fehlerbalken (SAMEPERIODLASTYEAR)", format: "Säulen #3A3F44; konstante Linie 90 % gestrichelt #1A1A1A" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Bestellungen", visual: "Tabelle",
        felder: "Bestellung, Lieferant, Einkaufsartikel, vier Termine, Lieferzeit, Verzug", format: "Lieferzeit: Datenbalken #3A3F44; Verzug: Datenbalken positiv #C62828, negativ #00806B",
        hinweis: "Top-N-Filter (12) nach Verzug; Sortierung per Spaltenkopf." },
    ],
    theme: DK.thema(),
    csv: { name: "liefertreue_daten.csv", text: () => {
      const z = ["Bestellung;Lieferant;Warengruppe;Einkaeufer;Einkaufsartikel;Bestellwert_TEUR;Bedarfseingang;Bestelltermin;Bestaetigter_Termin;Lieferdatum;Lieferzeit_Tage;Verzug_Tage;puenktlich"];
      B.forEach(b => z.push([b.nr, LIEF[b.li].name, WG[ART[b.e].wg], DATA.einkaeufer[LIEF[b.li].ek], ART[b.e].name, String(b.wert).replace(".", ","), dat(b.bedarf), dat(b.bestellt), dat(b.bestaetigt), dat(b.geliefert), b.lz, b.verzug, b.verzug <= 0 ? 1 : 0].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const { k, v, xs } = STAND;
      return [
        { titel: "Kennzahlen", kopf: ["Kennzahl", "Ist", "Ziel", "Vorjahr"], zeilen: [["Liefertreue", pc(k.treue), pc(ZI.liefertreue), pc(v.treue)], ["Lieferzeit Tage", z1(k.zeit), z1(ZI.lieferzeit), z1(v.zeit)], ["Ø Verzug verspäteter Lieferungen", z1(k.verzug), "–", z1(v.verzug)], ["Lieferungen", zahl(k.n, 0), "–", zahl(v.n, 0)]] },
        { titel: `Bestellungen (${xs.length}), sortiert`, kopf: ["Bestellung", "Lieferant", "Artikel", "Bestellt", "Bestätigt", "Geliefert", "Lieferzeit", "Verzug"],
          zeilen: sortiert(xs).map(b => [b.nr, LIEF[b.li].name, ART[b.e].name, dat(b.bestellt), dat(b.bestaetigt), dat(b.geliefert), b.lz, b.verzug]) },
      ];
    },
  });
  zeichnen();
})();
