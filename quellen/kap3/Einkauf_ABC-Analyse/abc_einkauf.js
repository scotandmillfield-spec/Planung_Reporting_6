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
/* Abb. 3.140 „Einkauf: ABC-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Vier Ranglisten nach EK-Volumen (oder Bestellungen): Einkaufsartikel, Lieferanten, Warengruppen, Einkäufer – je
   mit ABC-Klasse (A bis 80 %, B bis 95 % kumuliert), Anteil, kumuliertem Anteil und Trend Januar–Juni.
   Datenschnitte Kennzahl, Rangfolge (Renner/Penner), Zeitraum, XYZ-Klasse und Lager wirken auf alle Tabellen.
   Klick auf eine Zeile hebt sie hervor und filtert die anderen drei Tabellen, Esc hebt auf.
   Daten: abc_einkauf.json aus daten_abc_einkauf.py (Basismodell + Bereichsmodul Einkauf). */
(() => {
  "use strict";
  const { zahl, NBSP, sv, el, tw, FARBE } = DK;
  const WG = DATA.wg, GR = DATA.grenzen;
  const ART = DATA.artikel.map(([id, name, wg, einheit, lager, xyz], e) => ({ e, id, name, wg, einheit, lager, xyz }));
  const LIEF = DATA.lieferanten.map(([name, ek, wg, land], li) => ({ li, name, ek, wg, land }));
  const EK = DATA.einkaeufer.map(([name, gruppe], b) => ({ b, name, gruppe }));
  const Z = DATA.zeilen;                                   // [Monat 0–5, Lieferant, Artikel, EK-Volumen T€, Bestellungen]
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"];
  const TOP = 9;
  const KZ = { vol: { name: "EK-Volumen", einheit: "T€", gen: "des EK-Volumens", spalte: "T€", idx: 3 },
               best: { name: "Bestellungen", einheit: "Anzahl", gen: "der Bestellungen", spalte: "Anzahl", idx: 4 } };
  const OBJ = {
    art: { titel: "Einkaufsartikel", ein: "Artikel", mehr: "Artikel", von: z => z[2], name: k => ART[k].name, box: "v-art" },
    lief: { titel: "Lieferanten", ein: "Lieferant", mehr: "Lieferanten", von: z => z[1], name: k => LIEF[k].name, box: "v-lief" },
    wg: { titel: "Warengruppen", ein: "Warengruppe", mehr: "Warengruppen", von: z => ART[z[2]].wg, name: k => WG[k], box: "v-wg" },
    ek: { titel: "Einkäufer", ein: "Einkäufer", mehr: "Einkäufer", von: z => LIEF[z[1]].ek, name: k => EK[k].name, box: "v-ek" },
  };
  const S = { kz: "vol", rang: "renner", zeit: "kum", xyz: "alle", lager: "alle", auswahl: null };   // auswahl: {typ, key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const p1 = v => zahl(v * 100, 1), t0 = v => zahl(v, 0);

  /* ---------- Filter und ABC-Berechnung ---------- */
  const schnitt = z => (S.xyz === "alle" || ART[z[2]].xyz === S.xyz) &&
    (S.lager === "alle" || (S.lager === "ohne" ? ART[z[2]].lager == null : ART[z[2]].lager === +S.lager));
  function abc(typ) {
    const o = OBJ[typ], a = S.auswahl, idx = KZ[S.kz].idx, m = new Map();
    Z.forEach(z => {
      if (!schnitt(z)) return;
      if (a && a.typ !== typ && OBJ[a.typ].von(z) !== a.key) return;       // andere Tabellen filtern, die eigene hebt hervor
      const k = o.von(z);
      let x = m.get(k);
      if (!x) m.set(k, x = { key: k, name: o.name(k), wert: 0, trend: [0, 0, 0, 0, 0, 0] });
      x.trend[z[0]] += z[idx];
      if (S.zeit === "kum" || z[0] === 5) x.wert += z[idx];
    });
    const liste = [...m.values()].filter(x => x.wert > 0).sort((x, y) => y.wert - x.wert || x.name.localeCompare(y.name));
    const ges = liste.reduce((s, x) => s + x.wert, 0);
    let kum = 0;
    liste.forEach((x, i) => {
      x.rang = i + 1; x.klasse = kum < GR[0] - 1e-9 ? "A" : kum < GR[1] - 1e-9 ? "B" : "C";
      x.anteil = ges ? x.wert / ges : 0; kum += x.anteil; x.kum = kum;
    });
    const kl = {};
    "ABC".split("").forEach(c => { const xs = liste.filter(x => x.klasse === c); kl[c] = { n: xs.length, anteil: xs.reduce((s, x) => s + x.anteil, 0) }; });
    return { typ, liste, ges, kl };
  }
  // Zeilen der Anzeige: die ersten TOP der Rangfolge einzeln, der Rest je Klasse verdichtet
  function anzeige(r, alle) {
    const folge = S.rang === "renner" ? r.liste : r.liste.slice().reverse();
    if (alle || folge.length <= TOP + 1) return folge.map(x => ({ ...x, einzel: true }));
    const out = folge.slice(0, TOP).map(x => ({ ...x, einzel: true })), rest = folge.slice(TOP);
    (S.rang === "renner" ? ["A", "B", "C"] : ["C", "B", "A"]).forEach(c => {
      const xs = rest.filter(x => x.klasse === c);
      if (!xs.length) return;
      const teil = out.some(x => x.einzel && x.klasse === c);
      out.push({ key: "rest" + c, einzel: false, klasse: c, name: `${teil ? "übrige " : ""}${xs.length} ${c}-${xs.length === 1 ? OBJ[r.typ].ein : OBJ[r.typ].mehr}`,
        wert: xs.reduce((s, x) => s + x.wert, 0), anteil: xs.reduce((s, x) => s + x.anteil, 0), kum: Math.max(...xs.map(x => x.kum)),
        trend: xs.reduce((t, x) => t.map((v, i) => v + x.trend[i]), [0, 0, 0, 0, 0, 0]), n: xs.length });
    });
    return out;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Kennzahl", "knoepfe", { optionen: [["vol", "EK-Volumen"], ["best", "Bestellungen"]], wert: S.kz, onChange: v => { S.kz = v; neu(); } });
  const sRang = DK.schnitt(L.filter, "Rangfolge", "knoepfe", { optionen: [["renner", "Renner"], ["penner", "Penner"]], wert: S.rang, onChange: v => { S.rang = v; neu(); } });
  sRang.id = "s-rang";
  DK.schnitt(L.filter, "Zeitraum 2027", "knoepfe", { optionen: [["monat", "Juni"], ["kum", "Januar–Juni"]], wert: S.zeit, onChange: v => { S.zeit = v; neu(); } });
  const sXyz = DK.schnitt(L.filter, "XYZ-Klasse", "dropdown", { optionen: [["alle", "Alle"], ["X", "X-Artikel"], ["Y", "Y-Artikel"], ["Z", "Z-Artikel"]], wert: S.xyz, breite: 110,
    onChange: v => { S.xyz = v; neu(); } });
  sXyz.id = "s-xyz";
  DK.schnitt(L.filter, "Lager", "dropdown", { optionen: [["alle", "Alle Lager"], ...DATA.lager.map((n, i) => [String(i), n]), ["ohne", "ohne Lager (Direktbezug)"]],
    wert: S.lager, breite: 210, onChange: v => { S.lager = v; neu(); } });
  const BOX = { art: DK.box("v-art", 16, 130, 486, 290), lief: DK.box("v-lief", 522, 130, 486, 290),
                wg: DK.box("v-wg", 16, 432, 486, 210), ek: DK.box("v-ek", 522, 432, 486, 210) };
  DK.haarlinie(426);

  /* ---------- Rangliste mit Klasse, Anteilsbalken und Trend ---------- */
  function rangliste(ziel, r, zeilen) {
    ziel.textContent = "";
    const kz = KZ[S.kz], typ = r.typ, a = S.auswahl && S.auswahl.typ === typ ? S.auswahl.key : null;
    const t = el("table", { class: "dk-matrix", style: "table-layout:fixed" }, ziel);
    const kopf = el("tr", {}, el("thead", {}, t));
    const BW = 46, TW = 46;                                  // Balken Anteil, Trend
    [[OBJ[typ].ein, "", "left", "na"], ["Kl.", 30, "left", "kl"], [kz.spalte, 62, "right", "wert"], ["Anteil %", 44 + BW + 8, "left", "anteil"], ["kum. %", 56, "right", "kum"], ["Trend", TW + 14, "center", "trend"]]
      .forEach(([text, b, aus, id]) => el("th", { id: `${typ}-${id}`, style: `${b ? "width:" + b + "px;" : ""}text-align:${aus};padding:0 6px 4px` + (id === "na" ? ";padding-left:0" : "") }, kopf, text));
    const tb = el("tbody", {}, t);
    const maxAnteil = Math.max(...r.liste.map(x => x.anteil), 1e-9);
    let vorKlasse = null;
    zeilen.forEach(z => {
      const neuKl = z.klasse !== vorKlasse;
      if (neuKl && tb.lastChild) tb.lastChild.classList.add("dk-trenner");
      const tr = el("tr", { class: (z.einzel ? "dk-zeile" : "abc-rest") + (z.einzel && a != null && a !== z.key ? " dk-blass" : "") }, tb);
      const st = "height:18px;padding:0 6px;";
      el("td", { style: st + "padding-left:0;overflow:hidden;text-overflow:ellipsis" + (z.einzel ? "" : ";color:var(--muted)") }, tr, z.name);
      el("td", { style: st + "text-align:left;font-weight:bold" }, tr, neuKl ? z.klasse : "");
      el("td", { style: st }, tr, t0(z.wert));
      const td = el("td", { style: st + "text-align:left" }, tr);
      const svg = sv("svg", { width: 44 + BW, height: 15, style: "display:block" }, td);
      sv("text", { x: 36, y: 7.5, dy: "0.35em", "text-anchor": "end", style: "font-size:14px;fill:var(--text)" }, svg, p1(z.anteil));
      if (z.einzel) sv("rect", { x: 42, y: 3, width: Math.max(1, z.anteil / maxAnteil * BW), height: 9, fill: FARBE.ist }, svg);
      sv("line", { x1: 42, x2: 42, y1: 0, y2: 15, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      el("td", { style: st }, tr, p1(z.kum));
      const tt = el("td", { style: st }, tr), sp = sv("svg", { width: TW, height: 15, style: "display:block;margin:0 auto" }, tt);
      const mx = Math.max(...z.trend, 1e-9);
      z.trend.forEach((v, i) => { const h = Math.max(v > 0 ? 1 : 0, v / mx * 14); sv("rect", { x: i * 8, y: 15 - h, width: 6, height: h, fill: z.einzel ? FARBE.ist : "#8F8F8F" }, sp); });
      if (z.einzel) tr.addEventListener("click", () => waehlen(typ, z.key));
      RAHMEN.tooltip(tr, () => [z.einzel ? `${z.name} – Rang ${z.rang} von ${r.liste.length}, Klasse ${z.klasse}` : z.name,
        `${kz.name} ${t0(z.wert)} ${kz.einheit} = ${p1(z.anteil)}${NBSP}%, kumuliert ${p1(z.kum)}${NBSP}%`,
        `Trend ${MON.map((m, i) => `${m} ${t0(z.trend[i])}`).join(" · ")}`,
        typ === "art" && z.einzel ? `${WG[ART[z.key].wg]}, ${ART[z.key].xyz}-Artikel, ${ART[z.key].lager == null ? "ohne Lager" : DATA.lager[ART[z.key].lager]}` :
          typ === "lief" && z.einzel ? `${WG[LIEF[z.key].wg]}, ${DATA.laender[LIEF[z.key].land]}, Einkäufer ${EK[LIEF[z.key].ek].name}` :
          typ === "ek" && z.einzel ? EK[z.key].gruppe : "",
        z.einzel ? "Klick filtert die anderen Ranglisten" : ""].filter(Boolean));
      vorKlasse = z.klasse;
    });
    return t;
  }

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaft(r) {
    const o = OBJ[r.typ], kz = KZ[S.kz], n = r.liste.length;
    if (!n) return "Keine Einkäufe in dieser Auswahl";
    const a = S.auswahl && S.auswahl.typ === r.typ ? r.liste.find(x => x.key === S.auswahl.key) : null;
    if (a) return passt([`${a.name}: Rang ${a.rang} von ${n}, Klasse ${a.klasse}, ${p1(a.anteil)}${NBSP}% ${kz.gen} (${t0(a.wert)} ${kz.einheit})`,
                         `${a.name}: Rang ${a.rang} von ${n}, Klasse ${a.klasse}, ${p1(a.anteil)}${NBSP}%`], 486);
    if (S.rang === "penner") {
      const c = r.kl.C.n ? "C" : r.kl.B.n ? "B" : "A", letzter = r.liste[n - 1], k = r.kl[c].n;
      const rang = `Letzter Rang: ${letzter.name} mit ${p1(letzter.anteil)}${NBSP}% ${kz.gen}`;
      if (c === "A" || n < 3) return passt([rang, `Letzter Rang: ${letzter.name} (${p1(letzter.anteil)}${NBSP}%)`], 486);
      return passt([`${k} von ${n} ${o.mehr} in Klasse ${c}: ${k === 1 ? "" : "zusammen "}nur ${p1(r.kl[c].anteil)}${NBSP}% ${kz.gen}`,
                    `${k} von ${n} in Klasse ${c}: nur ${p1(r.kl[c].anteil)}${NBSP}% ${kz.gen}`, rang], 486);
    }
    return passt([`${r.kl.A.n} von ${n} ${o.mehr} (Klasse A) bringen ${p1(r.kl.A.anteil)}${NBSP}% ${kz.gen}; Rang 1: ${r.liste[0].name}`,
                  `${r.kl.A.n} von ${n} ${o.mehr} (Klasse A) bringen ${p1(r.kl.A.anteil)}${NBSP}% ${kz.gen}`,
                  `${r.kl.A.n} A-${o.mehr}: ${p1(r.kl.A.anteil)}${NBSP}% ${kz.gen}`], 486);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    const kz = KZ[S.kz];
    L.kopfNeu({ untertitel: `${kz.name} · ${S.zeit === "kum" ? "Januar–Juni 2027 kumuliert" : "Juni 2027"} · Klasse A bis ${zahl(GR[0] * 100)}${NBSP}%, B bis ${zahl(GR[1] * 100)}${NBSP}% kumuliert` });
    STAND = {};
    ["art", "lief", "wg", "ek"].forEach(typ => {
      const r = abc(typ), zeilen = anzeige(r, typ === "wg" || typ === "ek");
      STAND[typ] = r;
      const filter = S.auswahl && S.auswahl.typ !== typ ? " – " + OBJ[S.auswahl.typ].name(S.auswahl.key) : "";
      const v = DK.visual(BOX[typ], { titel: `${OBJ[typ].titel} nach ${kz.name}${filter}`, einheit: kz.einheit, botschaft: botschaft(r), abstand: 2 });
      rangliste(v.flaeche, r, zeilen);
    });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-art", anker: "links", versatz: [440, 0], regel: "SAY – Botschaft vermitteln", titel: "Die Konzentration steht im Satz",
        text: "Über jeder Rangliste steht ihr Ergebnis: wie viele Objekte der Klasse A welchen Anteil des EK-Volumens bringen und wer auf Rang 1 liegt. Im Original gab es vier Tabellen ohne Aussage." },
      { nr: 2, ziel: "art-kl", anker: "links", versatz: [4, 0], regel: "UNIFY – Semantische Notation", titel: "Klassen ohne Ampelfarben",
        text: "Die Klasse steht als Buchstabe in der ersten Zeile jeder Klasse, eine Linie trennt die Klassen. Das Original füllte die Klassenspalte grün, gelb und rot – als wären C-Artikel schlecht. ABC ist eine Rangordnung, keine Bewertung; Rot und Blaugrün bleiben den Abweichungen vorbehalten." },
      { nr: 3, ziel: "art-anteil", versatz: [-2, 0], regel: "EXPRESS – Passende Darstellung", titel: "Anteil als Balken ab null",
        text: "Der Anteil jedes Objekts steht als Zahl mit Balken auf einem gemeinsamen Maßstab je Tabelle; der kumulierte Anteil daneben zeigt die Klassengrenzen bei 80 % und 95 %." },
      { nr: 4, ziel: "v-art", anker: "links", versatz: [175, 236], regel: "CONDENSE – Informationsdichte", titel: "Erste neun einzeln, Rest je Klasse",
        text: "Die ersten neun Ränge stehen einzeln, die übrigen sind je Klasse zusammengefasst – so reicht jede Rangliste bis 100 %. Das Original zeigte 14 Zeilen bis 97,5 % und zusätzlich das kumulierte Volumen als eigene Spalte." },
      { nr: 5, ziel: "v-lief", anker: "links", versatz: [440, 0], regel: "CHECK – Visuelle Integrität", titel: "Vier Sichten, eine Summe",
        text: "Alle vier Ranglisten verteilen dasselbe EK-Volumen von 71,5 Mio. € (Januar–Juni 2027). Im Original summierten sich die Tabellen auf 9,5, 9,3, 9,3 und 11,7 Mio. €, und die Klassengrenzen lagen je Tabelle anders." },
      { nr: 6, ziel: "v-art", versatz: [0, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Trend als schlichte Säulen",
        text: "Der Trend zeigt die sechs Monatswerte Januar bis Juni als kleine Säulen ab null, je Zeile mit eigenem Maßstab. Die schwarzen Kästen mit blauen Säulen des Originals, Rahmen und Stempel entfallen." },
      { nr: 7, ziel: "v-wg", anker: "links", versatz: [440, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Warengruppen statt Lager",
        text: "Artikel, Lieferanten, Warengruppen und Einkäufer sind gleich aufgebaut und überschneidungsfrei. Die Lager-Rangliste des Originals entfällt (zwei Rohstofflager ergeben keine ABC-Verteilung); das Lager ist Datenschnitt, ebenso die XYZ-Klasse für die kombinierte ABC/XYZ-Sicht." },
      { nr: 8, ziel: "s-rang", versatz: [8, -18], regel: "SAY – Botschaft vermitteln", titel: "Renner und Penner",
        text: "Der Schalter kehrt die Rangfolge um: „Renner“ zeigt die größten, „Penner“ die kleinsten Objekte – mit denselben Klassen und kumulierten Anteilen. Im Original war der Schalter ein einzelner Optionsknopf ohne erkennbaren Zustand." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Einkauf (Monat, Lieferant, Einkaufsartikel, EK-Volumen, Bestellungen) wie in der CSV-Datei; Dimensionen Einkaufsartikel (Warengruppe, Lager, XYZ-Klasse) und Lieferant (Einkäufer).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [0, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kachel bzw. Dropdown)",
        felder: "Kennzahl (Feldparameter EK-Volumen | Bestellungen), Rangfolge (getrennte Tabelle Renner | Penner), Zeitraum, XYZ-Klasse, Lager",
        hinweis: "Rangfolge steuert die Sortierung über ein Measure: Rang = RANKX(ALLSELECTED(Objekt); [Kennzahl]; ; DESC bzw. ASC)." },
      { id: "B", ziel: "v-art", versatz: [-30, 0], titel: "Rangliste Einkaufsartikel", visual: "Tabelle",
        felder: "Einkaufsartikel, Klasse, Kennzahl, Anteil %, kum. %, Sparkline (Kennzahl nach Monat)",
        format: "Anteil %: bedingte Formatierung Datenbalken #3A3F44; Sparkline als Säulen #3A3F44; Rasterlinien nur waagerecht #EFEFEF",
        hinweis: "kum. % = DIVIDE(SUMX(FILTER(ALLSELECTED(Artikel); [Kennzahl] >= aktueller Wert); [Kennzahl]); Gesamt); Klasse = SWITCH(TRUE(); [kum. %] − [Anteil %] < 0,8; \"A\"; … < 0,95; \"B\"; \"C\"). Top-N-Filter auf Rang ≤ 9, Rest je Klasse als zweite Tabelle darunter." },
      { id: "C", ziel: "v-lief", versatz: [-30, 0], titel: "Rangliste Lieferanten", visual: "Tabelle", felder: "wie B mit Lieferant", format: "wie B" },
      { id: "D", ziel: "v-wg", versatz: [-30, 0], titel: "Rangliste Warengruppen", visual: "Tabelle", felder: "wie B mit Warengruppe, ohne Top-N-Filter", format: "wie B" },
      { id: "E", ziel: "v-ek", versatz: [-30, 0], titel: "Rangliste Einkäufer", visual: "Tabelle", felder: "wie B mit Einkäufer, ohne Top-N-Filter", format: "wie B",
        hinweis: "Kreuzfilter zwischen den vier Tabellen über „Interaktionen bearbeiten“ (Filter)." },
    ],
    theme: DK.thema(),
    csv: { name: "abc_analyse_einkauf_daten.csv", text: () => {
      const z = ["Jahr;Monat;Warengruppe;Einkaufsartikel;XYZ_Klasse;Lager;Lieferant;Einkaeufer;EK_Volumen_TEUR;Bestellungen"];
      Z.forEach(([m, li, e, v, b]) => z.push([2027, m + 1, WG[ART[e].wg], ART[e].name, ART[e].xyz, ART[e].lager == null ? "ohne Lager (Direktbezug)" : DATA.lager[ART[e].lager],
        LIEF[li].name, EK[LIEF[li].ek].name, String(v).replace(".", ","), b].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => ["art", "lief", "wg", "ek"].map(typ => {
      const r = STAND[typ], kz = KZ[S.kz];
      return { titel: `${OBJ[typ].titel} nach ${kz.name} (${kz.einheit}), ${S.zeit === "kum" ? "Januar–Juni 2027" : "Juni 2027"}`,
        kopf: ["Rang", OBJ[typ].ein, "Klasse", kz.spalte, "Anteil %", "kum. %"],
        zeilen: (S.rang === "renner" ? r.liste : r.liste.slice().reverse()).map(x => [x.rang, x.name, x.klasse, t0(x.wert), p1(x.anteil), p1(x.kum)]) };
    }),
  });
  zeichnen();
})();
