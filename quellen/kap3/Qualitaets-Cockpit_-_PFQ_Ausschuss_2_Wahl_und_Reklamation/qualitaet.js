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
/* Abb. 3.136 „Qualitäts-Cockpit – PFQ Ausschuss, 2. Wahl und Reklamation“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Produktionsfehlerquote und ihre Teile: oben links PFQ, Ausschuss-, 2.-Wahl- und Reklamationsquote als Bullet-Charts
   (Ist, Plan, Vorjahr), oben rechts dieselben Quoten je Monat 2027 gegen Plan, unten die Qualitätsmatrix nach
   Produktgruppen bzw. Artikeln.
   Daten: qualitaet.json aus daten_qualitaet.py (Mengen des Cockpit-Modells). Datenschnitte Werk und Produktgruppe.
   Klick auf eine Zeile filtert die oberen Visuals, Klick auf Kennzahl oder Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const ART = DATA.artikel.map((a, i) => ({ ...a, i })), PG = DATA.pg, AG = DATA.ag, WERKE = DATA.werke;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"];
  const FELD = ["brutto", "gut", "ausschuss", "zweite_wahl", "reklamation"];
  const S = { werk: "alle", pg: "alle", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 2) => zahl(v * 100, nk) + NBSP + "%";
  const dp = (a, b) => delta((a - b) * 100, 2, NBSP + "%-P.");
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  const H1 = [12, 13, 14, 15, 16, 17], VJ = [0, 1, 2, 3, 4, 5], PL = [0, 1, 2, 3, 4, 5];

  /* ---------- Daten ---------- */
  const imFilter = a => (S.werk === "alle" || a.werk === +S.werk) && (S.pg === "alle" || a.pg === +S.pg);
  const artikel = () => ART.filter(imFilter);
  const bereichName = () => (S.pg !== "alle" ? PG[+S.pg] : S.werk === "alle" ? "Produktion gesamt" : WERKE[+S.werk]);
  function werte(arts, sz, ix) {
    const o = {};
    FELD.forEach(f => { o[f] = arts.reduce((s, a) => s + ix.reduce((u, i) => u + a[sz][f][i], 0), 0); });
    const b = o.brutto || 1;
    o.fehler = o.ausschuss + o.zweite_wahl + o.reklamation;
    o.pfq = o.fehler / b; o.aq = o.ausschuss / b; o.zq = o.zweite_wahl / b; o.rq = o.reklamation / b; o.gq = o.gut / b;
    return o;
  }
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
    return s ? { arts: s.arts, name: s.label.trim() } : { arts: artikel(), name: bereichName() };
  }
  const QUOTEN = [["pfq", "Produktionsfehlerquote", "(Ausschuss + 2. Wahl + Reklamation) / Bruttomenge"], ["aq", "Ausschussquote", "Ausschuss / Bruttomenge"],
                  ["zq", "2.-Wahl-Quote", "2. Wahl / Bruttomenge"], ["rq", "Reklamationsquote", "Reklamationen / Bruttomenge"]];

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Produktion gesamt · Januar–Juni 2027 kumuliert" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.pg !== "alle" && !ART.some(a => a.pg === +S.pg && (w === "alle" || a.werk === +w))) S.pg = "alle";
                       S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const pgs = PG.map((p, i) => [String(i), p]).filter(([i]) => ART.some(a => a.pg === +i && (S.werk === "alle" || a.werk === +S.werk)));
    DK.schnitt(L.filter, "Produktgruppe", "dropdown", { optionen: [["alle", "Alle Produktgruppen"], ...pgs], wert: S.pg, breite: 250,
      onChange: w => { S.pg = w; S.auswahl = null; S.sort = null; zeichnen(); } });
    const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
    el("label", {}, info, "Zeitraum");
    el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027");
  }
  filterZeichnen();
  const WL = 396, WR = 992 - WL - 24;
  const bKz = DK.box("v-kennzahlen", 16, 130, WL, 234);
  const bMo = DK.box("v-monate", 16 + WL + 24, 130, WR, 234);
  DK.haarlinie(370);
  const bMx = DK.box("v-matrix", 16, 378, 992, 264);

  /* ---------- Kennzahlen (kompakt: Name, Ist, ΔPL; Balken mit Vorjahr und Plan-Strich) ---------- */
  function kennzahlen(f) {
    const i = werte(f.arts, "ist", H1), p = werte(f.arts, "plan", PL), v = werte(f.arts, "ist", VJ);
    return { i, p, v, zeilen: QUOTEN.map(([k, label, formel]) => ({ key: k, label, formel, ist: i[k], plan: p[k], vj: v[k] })) };
  }
  function kzDiagramm(ziel, breite, hoehe, zl, f, k) {
    const rh = Math.floor(hoehe / zl.length), svg = sv("svg", { width: breite, height: rh * zl.length, role: "img", "aria-label": "Fehlerquoten" }, ziel);
    const max = Math.max(...zl.flatMap(z => [z.ist, z.plan, z.vj])) * 1.08;      // ein Maßstab für alle Quoten
    zl.forEach((z, j) => {
      const y = j * rh, blass = S.auswahl && S.auswahl.typ === "kz" && S.auswahl.key !== z.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "bu-" + z.key }, svg);
      const kl = DK.wirkung((z.ist - z.plan) * 100, -1, 2);
      sv("text", { x: 0, y: y + 13, style: "font-weight:bold" }, g, z.label);
      sv("text", { x: breite - 86, y: y + 13, "text-anchor": "end", style: "font-weight:bold" }, g, pc(z.ist));
      sv("text", { x: breite, y: y + 13, "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, dp(z.ist, z.plan));
      const sx = v => v / max * breite, yb = y + 31;
      sv("rect", { x: 0, y: yb - 7, width: sx(z.vj), height: 14, fill: FARBE.vj }, g);
      sv("rect", { x: 0, y: yb - 3, width: sx(z.ist), height: 6, fill: FARBE.ist }, g);
      sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yb - 10, y2: yb + 10, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("line", { x1: 0.5, x2: 0.5, y1: yb - 10, y2: yb + 10, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("kz", z.key));
      RAHMEN.tooltip(hit, () => [`${z.label} – ${f.name}`, z.formel, `Ist ${pc(z.ist)} · Plan ${pc(z.plan)} · Vorjahr ${pc(z.vj)}`,
        `Bruttomenge ${zahl(k.i.brutto, 0)} Stück, fehlerhaft ${zahl(k.i.fehler, 0)} Stück`, "Klick hebt hervor"]);
    });
  }
  function botschaftKz(k) {
    if (S.auswahl && S.auswahl.typ === "kz") { const z = k.zeilen.find(x => x.key === S.auswahl.key); return passt([`${z.label} ${pc(z.ist)}, Plan ${pc(z.plan)}, Vorjahr ${pc(z.vj)}`], WL); }
    const t = k.zeilen.slice(1).sort((a, b) => (b.ist - b.plan) - (a.ist - a.plan))[0];
    return passt([`PFQ ${pc(k.i.pfq, 1)} statt ${pc(k.p.pfq, 1)} – Treiber ${t.label}`, `PFQ ${pc(k.i.pfq, 1)} statt ${pc(k.p.pfq, 1)}`], WL);
  }

  /* ---------- Quoten je Monat (kleine Vielfache, Plan als Rahmen) ---------- */
  function monate(f) {
    const ist = H1.map(i => werte(f.arts, "ist", [i])), plan = PL.map(i => werte(f.arts, "plan", [i])), vj = VJ.map(i => werte(f.arts, "ist", [i]));
    return QUOTEN.map(([k, label]) => ({ key: k, label, ist: ist.map(x => x[k]), plan: plan.map(x => x[k]), vj: vj.map(x => x[k]), menge: ist.map(x => k === "pfq" ? x.fehler : x[{ aq: "ausschuss", zq: "zweite_wahl", rq: "reklamation" }[k]]) }));
  }
  function monatsDiagramm(ziel, breite, hoehe, reihen) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Fehlerquoten je Monat" }, ziel);
    const lw = 150, n = reihen.length, rh = Math.floor((hoehe - 16) / n), slot = (breite - lw) / 6, bw = Math.min(14, slot * 0.3);
    const max = Math.max(...reihen[0].ist, ...reihen[0].plan) * 1.1;            // PFQ bestimmt den gemeinsamen Maßstab
    reihen.forEach((r, j) => {
      const y0 = j * rh, PH = rh - 8, sy = v => y0 + 4 + PH - Math.min(v, max) / max * PH;
      const g0 = sv("g", { id: "mo-" + r.key }, svg);
      sv("text", { x: 0, y: y0 + rh / 2 - 8, dy: "0.35em", style: j === 0 ? "font-weight:bold" : "" }, g0, r.label.replace("Produktionsfehlerquote", "PFQ"));
      sv("text", { x: 0, y: y0 + rh / 2 + 9, dy: "0.35em", class: "muted" }, g0, `Juni ${pc(r.ist[5])}`);
      for (let i = 0; i < 6; i++) {
        const cx = lw + slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
        const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
        sv("rect", { x: cx - bw - 0.5, y: sy(r.plan[i]) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(r.plan[i]) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
        sv("rect", { x: cx + 0.5, y: sy(r.ist[i]), width: bw, height: sy(0) - sy(r.ist[i]), fill: FARBE.ist }, g);
        sv("text", { x: cx + bw + 3, y: sy(r.ist[i]) + 2, dy: "0.35em" }, g, zahl(r.ist[i] * 100, 1));
        if (j === n - 1) sv("text", { x: cx, y: hoehe - 2, "text-anchor": "middle" }, g, MON[i]);
        const hit = sv("rect", { x: lw + slot * i, y: y0, width: slot, height: rh, fill: "transparent" }, g);
        hit.addEventListener("click", () => waehlen("monat", i));
        RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 – ${r.label}`, `Ist ${pc(r.ist[i])} (${zahl(r.menge[i], 0)} Stück) · Plan ${pc(r.plan[i])} · Vorjahr ${pc(r.vj[i])}`, "Klick hebt den Monat hervor"]);
      }
      sv("line", { x1: lw, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, g0);
    });
  }
  function botschaftMo(r) {
    if (S.auswahl && S.auswahl.typ === "monat") { const i = S.auswahl.key; return passt([`${RAHMEN.monat(i)}: PFQ ${pc(r[0].ist[i])}, Ausschuss ${pc(r[1].ist[i])}, 2. Wahl ${pc(r[2].ist[i])}, Reklamation ${pc(r[3].ist[i])}`], WR); }
    const hi = r[0].ist.indexOf(Math.max(...r[0].ist));
    return passt([`Höchste PFQ im ${RAHMEN.monat(hi)} (${pc(r[0].ist[hi])}); Ausschuss in jedem Monat über Plan`, `Höchste PFQ im ${RAHMEN.monat(hi)}`].filter((t, j) => j || r[1].ist.every((v, i) => v > r[1].plan[i])), WR);
  }

  /* ---------- Matrix ---------- */
  function spalten(eh) {
    const m = v => eh.f(v), q = v => zahl(v * 100, 2);
    return [
      { key: "label", titel: S.pg === "alle" ? "Produktgruppe" : "Artikel" },
      { key: "brutto", titel: "Prod.-Menge", breite: 92, fmt: m },
      { key: "gut", titel: "Gutmenge", breite: 82, fmt: m },
      { key: "ausschuss", titel: "Ausschuss", breite: 78, fmt: v => zahl(v, 0) },
      { key: "zweite_wahl", titel: "2. Wahl", breite: 66, fmt: v => zahl(v, 0) },
      { key: "reklamation", titel: "Reklam.", breite: 66, fmt: v => zahl(v, 0) },
      { key: "aq", titel: "Aussch. %", breite: 78, fmt: q },
      { key: "zq", titel: "2. W. %", breite: 66, fmt: q },
      { key: "rq", titel: "Rekl. %", breite: 66, fmt: q },
      { key: "pfq", titel: "PFQ %", breite: 62, fmt: q, id: "sp-pfq" },
      { key: "dpfq", titel: "ΔPL %-Pkt.", breite: 104, typ: "delta", richtung: -1, nk: 2, id: "sp-dpfq" } ];
  }
  function matrixZeilen() {
    const z = zeilen().map(x => { const w = werte(x.arts, "ist", H1), p = werte(x.arts, "plan", PL);
      return { ...x, werte: { ...w, dpfq: (w.pfq - p.pfq) * 100, pfqPlan: p.pfq, bruttoPlan: p.brutto } }; });
    if (S.sort && S.pg === "alle") {
      const k = S.sort.key;
      z.sort((a, b) => (k === "label" ? a.label.localeCompare(b.label, "de") : a.werte[k] - b.werte[k]) * (S.sort.ab ? -1 : 1));
    }
    return z;
  }
  function botschaftMx(z) {
    if (S.auswahl && S.auswahl.typ === "zeile") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label.trim()}: PFQ ${pc(x.werte.pfq)} (Plan ${pc(x.werte.pfqPlan)}), ${zahl(x.werte.fehler, 0)} fehlerhafte Stück, davon ${zahl(x.werte.ausschuss, 0)} Ausschuss`], 992);
    }
    const s = z.filter(x => !x.gruppe || S.pg === "alle").sort((a, b) => b.werte.dpfq - a.werte.dpfq);
    if (s.length < 2) return "";
    return passt([`Größter Anstieg der PFQ gegenüber Plan: ${s[0].label.trim()} (${delta(s[0].werte.dpfq, 2, NBSP + "%-Pkt.")}); ${s.filter(x => x.werte.dpfq > 0.005).length} von ${s.length} Zeilen über Plan`,
                  `Größter Anstieg: ${s[0].label.trim()} (${delta(s[0].werte.dpfq, 2, NBSP + "%-Pkt.")})`], 992);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${bereichName()} · Januar–Juni 2027 kumuliert` });
    const f = fokus(), k = kennzahlen(f);
    let v = DK.visual(bKz, { titel: "Fehlerquoten", einheit: "% der Bruttomenge, ΔPL", botschaft: botschaftKz(k) });
    kzDiagramm(v.flaeche, v.breite, v.hoehe, k.zeilen, f, k);
    const r = monate(f);
    v = DK.visual(bMo, { titel: "Fehlerquoten je Monat 2027", einheit: "%, Plan als Rahmen", botschaft: botschaftMo(r) });
    monatsDiagramm(v.flaeche, v.breite, v.hoehe, r);
    const z = matrixZeilen(), ges = werte(artikel(), "ist", H1), gp = werte(artikel(), "plan", PL);
    const eh = Math.max(...z.map(x => x.werte.brutto)) >= 100000 ? { t: "Tsd. Stück", f: x => zahl(x / 1000, 1) } : { t: "Stück", f: x => zahl(x, 0) };
    v = DK.visual(bMx, { titel: "Qualität nach " + (S.pg === "alle" ? "Produktgruppen" : PG[+S.pg]), einheit: `Mengen in ${eh.t}, Fehler in Stück, Quoten in %`, botschaft: botschaftMx(z) });
    DK.matrix(v.flaeche, { spalten: spalten(eh), zeilenhoehe: 18,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })),
               { key: "summe", label: "Summe", werte: { ...ges, dpfq: (ges.pfq - gp.pfq) * 100 }, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : null, onClick: key => waehlen("zeile", key),
      sortierung: S.pg === "alle" ? S.sort : null,
      onSort: S.pg === "alle" ? key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); } : null,
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte; return [`${x.label.trim()} – ${y.info}`,
        `Produktionsmenge ${zahl(w.brutto, 0)} Stück (Plan ${zahl(w.bruttoPlan, 0)}), Gutmenge ${zahl(w.gut, 0)} = ${pc(w.gq)}`,
        `Ausschuss ${zahl(w.ausschuss, 0)} (${pc(w.aq)}) · 2. Wahl ${zahl(w.zweite_wahl, 0)} (${pc(w.zq)}) · Reklamation ${zahl(w.reklamation, 0)} (${pc(w.rq)})`,
        `PFQ ${pc(w.pfq)} · Plan ${pc(w.pfqPlan)}`, "Klick filtert die oberen Visuals"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Wo die Fehler entstehen",
        text: "Die Botschaften nennen die PFQ gegenüber Plan mit dem stärksten Treiber (Ausschuss), den schlechtesten Monat und die Produktgruppe mit dem größten Anstieg. Das Original zeigte „Produktionsfehlerquote 1,6 %“ in Grün, obwohl sie über Plan lag." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Mehr Fehler = rot",
        text: "Alle Quoten haben umgekehrte Wirkung: ein Anstieg ist rot. Plan als Rahmen bzw. Strich, Vorjahr hellgrau. Im Original standen grüne Prod.-Mengen neben roten Gutmengen und eine rote PFQ-Linie, die Spalte GM % war rot-gelb-grün gefärbt." },
      { nr: 3, ziel: "bu-aq", anker: "links", versatz: [175, 0], regel: "EXPRESS – Passende Darstellung", titel: "Ein Maßstab für alle Quoten",
        text: "PFQ und Teilquoten teilen einen Maßstab, die Teile addieren sich sichtbar zur PFQ. Im Original lagen Mengen in Stück (Linien) und die PFQ in % auf zwei Achsen, die Säulenachse begann bei 950." },
      { nr: 4, ziel: "mo-pfq", anker: "links", versatz: [80, -2], regel: "EXPRESS – Passende Darstellung", titel: "Monate als kleine Vielfache",
        text: "Die Monatswerte der vier Quoten stehen untereinander mit Plan als Rahmen; Juni steht links als Zahl. Das Original zeigte absolute fehlerhafte Mengen als Linien – bei schwankender Produktionsmenge irreführend." },
      { nr: 5, ziel: "sp-pfq", versatz: [4, -20], regel: "CHECK – Visuelle Integrität", titel: "Mengen aus dem Modell",
        text: "Brutto-, Gutmengen und Fehler stammen aus dem Cockpit-Modell; die PFQ von 1,6 % ist dieselbe wie im Start-Cockpit und auf der Seite Gesamtanlageneffektivität (Qualitätsrate 98,7 %). Die Fehlerursachen zu diesen Mengen zeigt die folgende Seite." },
      { nr: 6, ziel: "v-matrix", versatz: [0, 0], regel: "CONDENSE – Informationsdichte", titel: "Abweichung statt Kästchen",
        text: "Die Abweichung der PFQ vom Plan steht als Balken in %-Punkten; Plan-Menge und Gutmengenquote stehen im Tooltip. Im Original zeigten kleine farbige Rahmen je Quote nur die Größe, keine Bewertung." },
      { nr: 7, ziel: "filter", versatz: [-120, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Produktgruppe › Artikel",
        text: "Die Matrix zeigt Produktgruppen; über den Datenschnitt Produktgruppe erscheinen Artikelgruppen und Artikel. Spalten von der Menge über die Fehlerarten zu den Quoten." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Doppelachse und Stempel",
        text: "Zweite Achse, Legenden, Gitternetz, farbige Datenbalken in jeder Quote und der Stempel entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Produktion (Szenario, Artikel, Monat, Brutto-, Gutmenge, Ausschuss, 2. Wahl, Reklamation) wie in der CSV-Datei, Dimension Artikel (Werk, Produktgruppe, Artikelgruppe).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-120, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Werk, Datenschnitt (Dropdown) Produktgruppe", felder: "Werk; Produktgruppe" },
      { id: "B", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Fehlerquoten", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44), Plan als Fehlerbalken", hinweis: "PFQ = DIVIDE([Ausschuss] + [2. Wahl] + [Reklamation], [Bruttomenge]); gemeinsame X-Achse für alle Quoten." },
      { id: "C", ziel: "v-monate", versatz: [0, 0], titel: "Fehlerquoten je Monat", visual: "Gruppiertes Säulendiagramm mit kleinen Vielfachen (Zeilen: Kennzahl)", felder: "X: Monat; Werte: Plan, Ist", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44; gemeinsame Y-Achse" },
      { id: "D", ziel: "v-matrix", versatz: [-40, 0], titel: "Qualität", visual: "Matrix",
        felder: "Zeilen: Produktgruppe, Artikelgruppe, Artikel; Werte: Prod.-Menge, Gutmenge, Ausschuss, 2. Wahl, Reklamation, Quoten, PFQ, ΔPL", format: "ΔPL: Datenbalken mit Achse, positiv #C62828, negativ #00806B" },
    ],
    theme: DK.thema(),
    csv: { name: "qualitaet_pfq_daten.csv", text: () => {
      const z = ["Szenario;Werk;Produktgruppe;Artikelgruppe;Artikel;Bezeichnung;Jahr;Monat;Bruttomenge_Stk;Gutmenge_Stk;Ausschuss_Stk;Zweite_Wahl_Stk;Reklamation_Stk"];
      ART.forEach(a => [["ist", 24], ["plan", 36]].forEach(([sz, m0]) => a[sz].brutto.forEach((_, i) => { const m = m0 + i;
        z.push([sz === "plan" ? "Plan" : "Ist", WERKE[a.werk], PG[a.pg], AG[a.ag].name, a.id, a.name, 2024 + Math.floor(m / 12), m % 12 + 1, ...FELD.map(f => a[sz][f][i])].join(";")); })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const f = fokus(), k = kennzahlen(f), r = monate(f), z = matrixZeilen();
      return [
        { titel: `Fehlerquoten Januar–Juni 2027 – ${f.name}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"], zeilen: k.zeilen.map(x => [x.label, pc(x.ist), pc(x.plan), pc(x.vj)]) },
        { titel: "Fehlerquoten je Monat 2027 (%, Ist | Plan)", kopf: ["Monat", ...r.map(x => x.label)], zeilen: MON.map((m, i) => [m, ...r.map(x => zahl(x.ist[i] * 100, 2) + " | " + zahl(x.plan[i] * 100, 2))]) },
        { titel: "Qualität (Stück, %)", kopf: ["Zeile", "Prod.-Menge", "Gutmenge", "Ausschuss", "2. Wahl", "Reklamation", "Aussch. %", "2. W. %", "Rekl. %", "PFQ %", "Plan PFQ %"],
          zeilen: z.map(x => { const w = x.werte; return [x.label.trim(), zahl(w.brutto, 0), zahl(w.gut, 0), zahl(w.ausschuss, 0), zahl(w.zweite_wahl, 0), zahl(w.reklamation, 0), zahl(w.aq * 100, 2), zahl(w.zq * 100, 2), zahl(w.rq * 100, 2), zahl(w.pfq * 100, 2), zahl(w.pfqPlan * 100, 2)]; }) },
      ];
    },
  });
  zeichnen();
})();
