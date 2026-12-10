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
/* Abb. 3.124 „Produktionsprogrammanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Vom Wert des Produktionsprogramms (Gesamtleistung) über die Kosten der Produktion zu DB I und DB II:
   links DB I, DB-I-Quote und DB II als Bullet-Charts (Ist, Plan, Vorjahr), rechts die Brücke Gesamtleistung → DB II
   mit den Abweichungen der Ist-Kosten von der Plankalkulation, unten die Matrix nach Produktgruppen bzw. – bei
   gewählter Produktgruppe – nach Artikelgruppen und Artikeln.
   Daten: produktionsprogramm.json aus daten_produktionsprogramm.py (Bereichsmodul Produktion, abgestimmt auf die
   DB-Rechnung des Cockpit-Modells). Datenschnitte Werk und Produktgruppe; Klick auf eine Zeile filtert Bullet-Charts
   und Brücke, Klick auf Kennzahl oder Brückenstufe hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const F = Object.fromEntries(DATA.felder.map((f, i) => [f, i]));
  const ART = DATA.artikel.map(([id, name, ag, pg, werk], i) => ({ i, id, name, ag, pg, werk }));
  const PG = DATA.pg, AG = DATA.ag, WERKE = DATA.werke;
  const S = { werk: "alle", pg: "alle", auswahl: null, sort: null };   // auswahl: {typ: "zeile" | "kz" | "stufe", key}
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
  function summe(arts, sz) {
    const o = {};
    DATA.felder.forEach((f, j) => { o[f] = arts.reduce((s, a) => s + DATA.zeilen[sz][a.i][j], 0); });
    o.kalk = o.material_kalk + o.fremdleistung_kalk + o.fertigung_kalk;
    o.kosten = o.material + o.fremdleistung + o.fertigung;
    o.dMat = o.material - o.material_kalk; o.dFl = o.fremdleistung - o.fremdleistung_kalk; o.dFert = o.fertigung - o.fertigung_kalk;
    o.quote = o.gesamtleistung ? o.db1 / o.gesamtleistung : 0;
    return o;
  }
  /* Zeilen der Matrix: Produktgruppen oder – bei gewählter Produktgruppe – Artikelgruppen mit ihren Artikeln */
  function zeilen() {
    const arts = artikel();
    if (S.pg === "alle")
      return PG.map((p, i) => ({ key: "pg" + i, label: p.name, arts: arts.filter(a => a.pg === i), info: "Business Unit " + p.bu }))
        .filter(z => z.arts.length);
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
  function fokus() {            // Artikel für Bullet-Charts und Brücke: Zeilenauswahl, sonst der gesamte Filter
    const z = zeilen();
    const s = S.auswahl && S.auswahl.typ === "zeile" ? z.find(x => x.key === S.auswahl.key) : null;
    return s ? { arts: s.arts, name: s.label.trim() } : { arts: artikel(), name: bereichName() };
  }
  const bereichName = () => (S.pg !== "alle" ? PG[+S.pg].name : S.werk === "alle" ? "Produktion gesamt" : WERKE[+S.werk]);

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Produktion gesamt · Januar–Juni 2027 kumuliert" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.pg !== "alle" && !ART.some(a => a.pg === +S.pg && (w === "alle" || a.werk === +w))) S.pg = "alle";
                       S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const pgs = PG.map((p, i) => [String(i), p.name]).filter(([i]) => ART.some(a => a.pg === +i && (S.werk === "alle" || a.werk === +S.werk)));
    DK.schnitt(L.filter, "Produktgruppe", "dropdown", { optionen: [["alle", "Alle Produktgruppen"], ...pgs], wert: S.pg, breite: 250,
      onChange: w => { S.pg = w; S.auswahl = null; S.sort = null; zeichnen(); } });
    const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
    el("label", {}, info, "Zeitraum");
    el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027 kumuliert");
  }
  filterZeichnen();
  const WL = 456, WR = 992 - WL - 24;
  const bKz = DK.box("v-kennzahlen", 16, 130, WL, 234);
  const bBr = DK.box("v-bruecke", 16 + WL + 24, 130, WR, 234);
  DK.haarlinie(370);
  const bMx = DK.box("v-matrix", 16, 378, 992, 264);

  /* ---------- Bullet-Charts ---------- */
  function kennzahlen(f) {
    const i = summe(f.arts, "ist"), p = summe(f.arts, "plan"), v = summe(f.arts, "vj");
    const gross = Math.abs(i.gesamtleistung) >= 10000;
    const geld = x => (gross ? zahl(x / 1000, 1) : zahl(x, 0)), eh = gross ? "Mio. €" : "Tsd. €";
    return { i, p, v, geld, eh, zeilen: [
      { key: "db1", label: "DB I", einheit: eh, ist: i.db1, plan: p.db1, vj: v.db1, fmt: geld, richtung: 1,
        hinweis: "Gesamtleistung − Erlösschmälerungen − Material − Fremdleistung − Fertigung" },
      { key: "quote", label: "DB-I-Quote", einheit: "% der Leistung", ist: i.quote, plan: p.quote, vj: v.quote, fmt: pc, prozent: true, richtung: 1,
        hinweis: `DB I ${geld(i.db1)} / Gesamtleistung ${geld(i.gesamtleistung)} ${eh}` },
      { key: "db2", label: "DB II", einheit: eh, ist: i.db2, plan: p.db2, vj: v.db2, fmt: geld, richtung: 1,
        hinweis: "DB I − Material- und Fertigungsgemeinkosten" } ] };
  }
  function botschaftKz(k, f) {
    const z = Object.fromEntries(k.zeilen.map(x => [x.key, x]));
    const d = (x, r) => (x.prozent ? delta((x.ist - r) * 100, 1, NBSP + "%-Pkt.") : r ? delta((x.ist - r) / Math.abs(r) * 100, 1, NBSP + "%") : "–");
    if (S.auswahl && S.auswahl.typ === "kz") {
      const x = z[S.auswahl.key];
      return passt([`${x.label} ${x.fmt(x.ist)}${x.prozent ? "" : " " + k.eh}: ${d(x, x.plan)} zum Plan, ${d(x, x.vj)} zum Vorjahr`,
                    `${x.label}: ${d(x, x.plan)} zum Plan, ${d(x, x.vj)} zum Vorjahr`], WL);
    }
    return passt([`${f.name}: DB I ${d(z.db1, z.db1.plan)} zum Plan, Quote ${pc(z.quote.ist)} statt ${pc(z.quote.plan)}`,
                  `DB I ${d(z.db1, z.db1.plan)} zum Plan, Quote ${pc(z.quote.ist)} statt ${pc(z.quote.plan)}`,
                  `DB I ${d(z.db1, z.db1.plan)} zum Plan`], WL);
  }

  /* ---------- Brücke Gesamtleistung → DB II (waagerechter Wasserfall) ---------- */
  function stufen(i) {
    return [
      { key: "gl", label: "Gesamtleistung", wert: i.gesamtleistung, summe: true },
      { key: "es", label: "Erlösschmälerungen", wert: -i.erloesschmaelerung },
      { key: "mat", label: "Material", wert: -i.material, kalk: -i.material_kalk },
      { key: "fl", label: "Fremdleistung", wert: -i.fremdleistung, kalk: -i.fremdleistung_kalk },
      { key: "fert", label: "Fertigung", wert: -i.fertigung, kalk: -i.fertigung_kalk },
      { key: "db1", label: "DB I", wert: i.db1, summe: true },
      { key: "mgk", label: "Materialgemeinkosten", wert: -i.mgk },
      { key: "fgk", label: "Fertigungsgemeinkosten", wert: -i.fgk },
      { key: "db2", label: "DB II", wert: i.db2, summe: true } ];
  }
  function bruecke(ziel, breite, hoehe, k) {
    const st = stufen(k.i), n = st.length, rh = Math.floor(hoehe / n), bh = Math.round(rh * 0.62);
    const svg = sv("svg", { width: breite, height: rh * n, role: "img", "aria-label": "Brücke von der Gesamtleistung zum DB II" }, ziel);
    const lw = 164, rw = 132, PW = breite - lw - rw;
    const lo = Math.min(0, k.i.db1, k.i.db2), hi = Math.max(k.i.gesamtleistung, 1);
    const sx = v => lw + (v - lo) / (hi - lo) * PW;
    let stand = 0;
    st.forEach((s, j) => {
      const y = j * rh, yc = y + rh / 2, blass = S.auswahl && S.auswahl.typ === "stufe" && S.auswahl.key !== s.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "br-" + s.key }, svg);
      sv("text", { x: 0, y: yc, dy: "0.35em", style: s.summe ? "font-weight:bold" : "" }, g, s.label);
      let ende;
      if (s.summe) {
        sv("rect", { x: Math.min(sx(0), sx(s.wert)), y: yc - bh / 2, width: Math.max(1, Math.abs(sx(s.wert) - sx(0))), height: bh, fill: FARBE.ist }, g);
        stand = s.wert; ende = Math.max(sx(0), sx(s.wert));
      } else {
        const neu = stand + s.wert, kalkEnde = s.kalk != null ? stand + s.kalk : neu;
        // kalkulatorischer Teil grau; Mehrkosten rot (verlängern die Stufe), Minderkosten blaugrün (nicht verbraucht)
        const grauBis = Math.max(neu, kalkEnde);
        sv("rect", { x: sx(grauBis), y: yc - bh / 2, width: Math.max(1, sx(stand) - sx(grauBis)), height: bh, fill: "#A9A9A9" }, g);
        if (s.kalk != null && Math.abs(sx(neu) - sx(kalkEnde)) >= 0.5)
          sv("rect", { x: Math.min(sx(neu), sx(kalkEnde)), y: yc - bh / 2, width: Math.abs(sx(neu) - sx(kalkEnde)), height: bh,
                       fill: neu < kalkEnde ? FARBE.schlecht : FARBE.gut }, g);
        sv("line", { x1: sx(stand) + 0.5, x2: sx(stand) + 0.5, y1: yc - rh / 2, y2: yc - bh / 2, stroke: "#8C8C8C", "stroke-width": 1 }, g);
        stand = neu; ende = sx(stand - s.wert);
      }
      sv("text", { x: lw + PW + 58, y: yc, dy: "0.35em", "text-anchor": "end", style: s.summe ? "font-weight:bold" : "" }, g, k.geld(s.wert));
      if (s.kalk != null) {
        const d = -(s.wert - s.kalk);                     // Mehrkosten positiv
        const kl = DK.wirkung(d / (k.i.gesamtleistung >= 10000 ? 1000 : 1), -1, k.i.gesamtleistung >= 10000 ? 1 : 0);
        sv("text", { x: breite, y: yc, dy: "0.35em", "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g,
           delta(k.i.gesamtleistung >= 10000 ? d / 1000 : d, k.i.gesamtleistung >= 10000 ? 1 : 0));
      }
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("stufe", s.key));
      RAHMEN.tooltip(hit, () => [s.label + ", " + k.eh, `Ist ${k.geld(s.wert)}` + (s.kalk != null ? ` · kalkulatorisch ${k.geld(s.kalk)}` : ""),
        s.kalk != null ? `Abweichung von der Plankalkulation ${delta(-(s.wert - s.kalk), 0)} Tsd. € (Gutmenge × Plan-Stückkosten 2027)` : "",
        s.summe && s.key !== "gl" ? `${pc(s.wert / k.i.gesamtleistung)} der Gesamtleistung` : "", "Klick hebt hervor"]);
    });
    sv("line", { x1: sx(0) + 0.5, x2: sx(0) + 0.5, y1: 0, y2: rh * n, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return svg;
  }
  function botschaftBr(k) {
    const i = k.i, d = i.kosten - i.kalk, teile = [["Material", i.dMat], ["Fremdleistung", i.dFl], ["Fertigung", i.dFert]];
    const g = v => (Math.abs(i.gesamtleistung) >= 10000 ? delta(v / 1000, 1) : delta(v, 0)) + NBSP + k.eh;
    if (S.auswahl && S.auswahl.typ === "stufe") {
      const s = stufen(i).find(x => x.key === S.auswahl.key);
      return passt([`${s.label}: ${k.geld(Math.abs(s.wert))} ${k.eh} = ${pc(Math.abs(s.wert) / i.gesamtleistung)} der Gesamtleistung` +
                    (s.kalk != null ? `, ${g(-(s.wert - s.kalk))} zur Kalkulation` : "")], WR);
    }
    const top = teile.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
    return passt([`Kosten der Produktion ${g(d)} ${d > 0 ? "über" : "unter"} der Plankalkulation, davon ${top[0]} ${g(top[1])}`,
                  `Kosten ${g(d)} zur Plankalkulation, davon ${top[0]} ${g(top[1])}`, `Kosten ${g(d)} zur Plankalkulation`], WR);
  }

  /* ---------- Matrix ---------- */
  const SP = [
    { key: "label", titel: "Produkthierarchie" },
    { key: "gut", titel: "Gutmenge", breite: 74, fmt: v => zahl(v / 1000, 1) },
    { key: "gl", titel: "Leistung", breite: 76, fmt: v => zahl(v, 0) },
    { key: "kalk", titel: "Kosten kalk.", breite: 90, fmt: v => zahl(v, 0) },
    { key: "dMat", titel: "Δ Material", breite: 98, typ: "delta", richtung: -1, nk: 0, id: "sp-dmat" },
    { key: "dFl", titel: "Δ Fremdleistung", breite: 108, typ: "delta", richtung: -1, nk: 0 },
    { key: "dFert", titel: "Δ Fertigung", breite: 98, typ: "delta", richtung: -1, nk: 0 },
    { key: "db1", titel: "DB I", breite: 66, fmt: v => zahl(v, 0) },
    { key: "quote", titel: "DB-I-Quote", breite: 84, fmt: v => zahl(v * 100, 1), id: "sp-quote" },
    { key: "db2", titel: "DB II", breite: 66, fmt: v => zahl(v, 0) },
    { key: "hk", titel: "Bestand", breite: 70, fmt: v => zahl(v, 0), id: "sp-bestand" } ];
  const werte = arts => { const i = summe(arts, "ist"), p = summe(arts, "plan");
    return { gut: i.gut, gl: i.gesamtleistung, kalk: i.kalk, dMat: i.dMat, dFl: i.dFl, dFert: i.dFert, db1: i.db1, quote: i.quote,
             db2: i.db2, hk: i.hk_bestand, bestand: i.bestand, quotePlan: p.quote, es: i.erloesschmaelerung, mgk: i.mgk, fgk: i.fgk }; };
  function matrixZeilen() {
    let z = zeilen().map(x => ({ ...x, werte: werte(x.arts) }));
    if (S.sort && S.pg === "alle") {
      const k = S.sort.key;
      z.sort((a, b) => (k === "label" ? a.label.localeCompare(b.label, "de") : a.werte[k] - b.werte[k]) * (S.sort.ab ? -1 : 1));
    }
    return z;
  }
  function botschaftMx(z) {
    const e = z.filter(x => !x.gruppe || S.pg === "alle");
    if (S.auswahl && S.auswahl.typ === "zeile") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label.trim()}: DB I ${zahl(x.werte.db1, 0)} Tsd. € = ${pc(x.werte.quote)} der Leistung (Plan ${pc(x.werte.quotePlan)}), Kosten ${delta(x.werte.dMat + x.werte.dFl + x.werte.dFert, 0)} Tsd. € zur Kalkulation`,
                           `${x.label.trim()}: DB-I-Quote ${pc(x.werte.quote)} (Plan ${pc(x.werte.quotePlan)})`], 992);
    }
    if (e.length < 2) return "";
    const s = e.slice().sort((a, b) => a.werte.quote - b.werte.quote), lo = s[0], hi = s[s.length - 1];
    return passt([`${lo.label.trim()} mit der niedrigsten DB-I-Quote (${pc(lo.werte.quote)}, Plan ${pc(lo.werte.quotePlan)}), ${hi.label.trim()} mit der höchsten (${pc(hi.werte.quote)})`,
                  `Niedrigste DB-I-Quote: ${lo.label.trim()} (${pc(lo.werte.quote)}), höchste: ${hi.label.trim()} (${pc(hi.werte.quote)})`], 992);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${bereichName()} · Januar–Juni 2027 kumuliert` });
    const f = fokus(), k = kennzahlen(f);
    let v = DK.visual(bKz, { titel: "Deckungsbeiträge der Produktion", einheit: "Ist, Plan, Vorjahr", botschaft: botschaftKz(k, f) });
    RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: k.zeilen, labelBreite: 112,
      spalten: [["Ist", 62], ["ΔPL", 92], ["ΔVJ", 92]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: key => waehlen("kz", key) });
    v = DK.visual(bBr, { titel: "Von der Gesamtleistung zum DB II", einheit: `${k.eh}, Ist und Δ zur Kalkulation`, botschaft: botschaftBr(k) });
    bruecke(v.flaeche, v.breite, v.hoehe, k);
    const z = matrixZeilen();
    v = DK.visual(bMx, { titel: S.pg === "alle" ? "Produktionsprogramm nach Produktgruppen" : `Produktionsprogramm ${PG[+S.pg].name}`,
                         einheit: "Tsd. € (Gutmenge in Tsd. Stück, DB-I-Quote in %)", botschaft: botschaftMx(z) });
    const alle = werte(artikel());
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 18,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })),
               { key: "summe", label: "Summe", werte: alle, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : null, onClick: key => waehlen("zeile", key),
      sortierung: S.pg === "alle" ? S.sort : null,
      onSort: S.pg === "alle" ? key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); } : null,
      tooltip: x => { const y = z.find(q => q.key === x.key); return [`${x.label.trim()} – ${y.info}`,
        `Gutmenge ${zahl(x.werte.gut, 0)} Stück · Fertigwarenbestand ${zahl(x.werte.bestand, 0)} Stück (${zahl(x.werte.hk, 0)} Tsd. € zu variablen Herstellkosten)`,
        `Leistung ${zahl(x.werte.gl, 0)} − Erlösschmälerungen ${zahl(x.werte.es, 0)} − Kosten ${zahl(x.werte.kalk + x.werte.dMat + x.werte.dFl + x.werte.dFert, 0)} = DB I ${zahl(x.werte.db1, 0)} Tsd. €`,
        `DB-I-Quote ${pc(x.werte.quote)} (Plan ${pc(x.werte.quotePlan)}) · MGK ${zahl(x.werte.mgk, 0)}, FGK ${zahl(x.werte.fgk, 0)} → DB II ${zahl(x.werte.db2, 0)} Tsd. €`,
        "Klick filtert Bullet-Charts und Brücke"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-bruecke", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Aussage je Visual",
        text: "Jedes Visual trägt einen berechneten Satz: Abstand des DB I zum Plan, Mehrkosten gegenüber der Plankalkulation mit dem größten Treiber, schwächste und stärkste Produktgruppe. Das Original nannte nur „Ziel-DB-Erreichung 140 T€“ in Grün; der Balken daneben endete bei 160." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Farbe nach Wirkung",
        text: "Summen (Gesamtleistung, DB I, DB II) anthrazit, kalkulatorische Kosten grau, Mehrkosten gegenüber der Kalkulation rot, Minderkosten blaugrün. Im Original waren alle Kostenstufen rot – auch die geplanten – und die Summen violett; die DB-I-Quote lag auf einer Rot-Gelb-Grün-Skala." },
      { nr: 3, ziel: "br-mat", anker: "links", versatz: [190, -2], regel: "CONDENSE – Informationsdichte", titel: "Kalkulation und Abweichung in einer Stufe",
        text: "Je Kostenart zeigt eine Stufe den kalkulatorischen Teil (grau) und direkt daran die Abweichung (rot oder blaugrün); rechts stehen Ist-Wert und Abweichung als Zahl. Das Original brauchte dafür je zwei Säulen (kalk. Material, Δ Material) und elf Stufen ohne Zahlen." },
      { nr: 4, ziel: "br-db1", versatz: [0, 8], regel: "EXPRESS – Passende Darstellung", titel: "Brücke von oben nach unten",
        text: "Die Brücke läuft wie eine Deckungsbeitragsrechnung von oben nach unten; die Stufennamen stehen ausgeschrieben links statt abgekürzt unter der Achse. Die DB-Erreichung ist ein Bullet-Chart mit Plan und Vorjahr statt eines Balkens mit roter Linie." },
      { nr: 5, ziel: "sp-quote", versatz: [4, -20], regel: "CHECK – Visuelle Integrität", titel: "Abgestimmte Zahlen",
        text: "Leistung und Kosten stammen aus dem Cockpit-Modell: Die Summe des DB I (19,9 Mio. €) ist der DB I der produzierenden Business Units in der Erfolgsanalyse. Im Original zeigten Brücke und Balken nur den markierten Artikel C1.1 (kalk. Umsatz 800 bei 7.550 in der Summenzeile), ohne die Auswahl zu nennen; hier steht sie in Untertitel und Botschaft." },
      { nr: 6, ziel: "sp-dmat", versatz: [0, 180], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken statt Zahlenkolonnen",
        text: "Die Abweichungen von der Plankalkulation stehen als Balken an einer Nulllinie mit einem Maßstab je Spalte; Mehrkosten zeigen nach rechts und sind rot. Die kalkulatorischen Kosten sind zu einer Spalte zusammengefasst, die Einzelwerte stehen im Tooltip." },
      { nr: 7, ziel: "filter", versatz: [-250, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Eine Hierarchieebene je Ansicht",
        text: "Die Matrix zeigt zunächst die zehn Produktgruppen; der Datenschnitt Produktgruppe öffnet deren Artikelgruppen und Artikel. Ein Klick auf eine Zeile filtert Bullet-Charts und Brücke. Das Original mischte Gesamt-, Gruppen- und Artikelzeilen in einer langen, unten abgeschnittenen Liste." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel und Rahmen",
        text: "Stempel, Firmenname im Filter, Gitternetz, Diagrammrahmen und farbige Zellen entfallen. Die Spalten „HK der Produktion“ und „HK der EB Lager“ sind zur Spalte Bestand (Fertigwarenbestand zu variablen Herstellkosten) verdichtet; die Stückzahl steht im Tooltip." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Produktionsprogramm (Szenario, Artikel, Gutmenge, Gesamtleistung, Kosten Ist und kalkulatorisch, DB I, MGK, FGK, DB II) wie in der CSV-Datei, Dimension Artikel mit Werk, Produktgruppe und Artikelgruppe.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-520, 0], titel: "Datenschnitte Werk und Produktgruppe", visual: "Datenschnitt (Kacheln) und Datenschnitt (Dropdown, Einfachauswahl)",
        felder: "Werk; Produktgruppe", hinweis: "Die Matrix wechselt die Ebene über „Drillup/Drilldown“ der Zeilenhierarchie Produktgruppe › Artikelgruppe › Artikel." },
      { id: "B", ziel: "v-kennzahlen", versatz: [-40, 0], titel: "DB I, DB-I-Quote, DB II", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Werte: Vorjahr (#C9C9C9, breit) und Ist (#3A3F44, Überlappung 100 %); Fehlerbalken: Plan; Tabelle rechts: Ist, ΔPL, ΔVJ",
        format: "Abweichungen nach Wirkung #00806B / #C62828", hinweis: "DB-I-Quote = DIVIDE([DB I], [Gesamtleistung]); Abweichung in %-Pkt." },
      { id: "C", ziel: "v-bruecke", versatz: [0, 20], titel: "Brücke Gesamtleistung → DB II", visual: "Wasserfalldiagramm (waagerecht: gestapeltes Balkendiagramm mit transparenter Basisreihe)",
        felder: "Kategorie: Stufe (Tabelle mit Reihenfolge); Werte: Basis (transparent), kalkulatorischer Teil (#A9A9A9), Mehrkosten (#C62828), Minderkosten (#00806B), Summen (#3A3F44)",
        format: "Datenbeschriftung Ist-Wert; Abweichung als zweite Beschriftung", hinweis: "Das Standard-Wasserfalldiagramm zeigt die Aufteilung kalkulatorisch/Abweichung nur über „Aufschlüsselung“; die gestapelten Balken mit Basisreihe bilden sie exakt ab." },
      { id: "D", ziel: "v-matrix", versatz: [-40, 0], titel: "Produktionsprogramm", visual: "Matrix",
        felder: "Zeilen: Produktgruppe, Artikelgruppe, Artikel; Werte: Gutmenge, Gesamtleistung, Kosten kalk., Δ Material, Δ Fremdleistung, Δ Fertigung, DB I, DB-I-Quote, DB II, Bestand HK",
        format: "Δ-Spalten: Datenbalken mit Achse, positiv (Mehrkosten) #C62828, negativ #00806B; Schriftfarbe gleich", hinweis: "Δ = Ist-Kosten − Gutmenge × Plan-Stückkosten des Jahres." },
    ],
    theme: DK.thema(),
    csv: { name: "produktionsprogramm_daten.csv", text: () => {
      const z = ["Szenario;Werk;Business_Unit;Produktgruppe;Artikelgruppe;Artikel;Bezeichnung;" + DATA.felder.join(";")];
      const name = { ist: "Ist Jan–Jun 2027", plan: "Plan Jan–Jun 2027", vj: "Ist Jan–Jun 2026" };
      ["ist", "plan", "vj"].forEach(sz => ART.forEach(a => z.push([name[sz], WERKE[a.werk], PG[a.pg].bu, PG[a.pg].name, AG[a.ag].name, a.id, a.name,
        ...DATA.zeilen[sz][a.i].map(v => String(v).replace(".", ","))].join(";"))));
      return z.join("\r\n"); } },
    tabellen: () => {
      const f = fokus(), k = kennzahlen(f), z = matrixZeilen();
      const dt = (x, r) => (x.prozent ? delta((x.ist - r) * 100, 1) + " %-Pkt." : delta((x.ist - r) / Math.abs(r) * 100, 1) + " %");
      return [
        { titel: `Deckungsbeiträge – ${f.name}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: k.zeilen.map(x => [x.label + (x.prozent ? " (%)" : ` (${k.eh})`), x.fmt(x.ist), x.fmt(x.plan), x.fmt(x.vj), dt(x, x.plan), dt(x, x.vj)]) },
        { titel: `Brücke Gesamtleistung → DB II (${k.eh}) – ${f.name}`, kopf: ["Stufe", "Ist", "kalkulatorisch", "Δ"],
          zeilen: stufen(k.i).map(s => [s.label, k.geld(s.wert), s.kalk != null ? k.geld(s.kalk) : "–", s.kalk != null ? delta(-(s.wert - s.kalk), 0) + " Tsd. €" : "–"]) },
        { titel: "Produktionsprogramm (Tsd. €)", kopf: ["Zeile", "Gutmenge (St.)", "Leistung", "Kosten kalk.", "Δ Mat.", "Δ FL", "Δ Fert.", "DB I", "Quote %", "DB II", "Bestand"],
          zeilen: z.map(x => [x.label.trim(), zahl(x.werte.gut, 0), zahl(x.werte.gl, 0), zahl(x.werte.kalk, 0), delta(x.werte.dMat, 0), delta(x.werte.dFl, 0),
                              delta(x.werte.dFert, 0), zahl(x.werte.db1, 0), zahl(x.werte.quote * 100, 1), zahl(x.werte.db2, 0), zahl(x.werte.hk, 0)]) },
      ];
    },
  });
  zeichnen();
})();
