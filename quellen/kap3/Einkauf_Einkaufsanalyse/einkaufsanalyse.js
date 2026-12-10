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
/* Abb. 3.139 „Einkauf: Einkaufsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   EK-Volumen je Monat und kumuliert 2027 (Ist/Forecast vor Plan, Vorjahr als Strich) und die Hierarchie
   Warengruppe › Einkaufsartikel mit Monat und kumuliertem Zeitraum: Ist, Plan, Vorjahr, Abweichungen nach Wirkung
   (EK-Volumen ist ein Kostenblock: Anstieg ungünstig). Daten: einkaufsanalyse.json aus daten_einkaufsanalyse.py
   (Basismodell + Bereichsmodul Einkauf). Datenschnitte Einkäufer, Lager, Lieferantenland, Monat wirken auf alle
   Visuals; Klick auf eine Warengruppe klappt ihre Artikel auf und filtert die Diagramme, Klick auf einen Monat hebt
   ihn hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const WG = DATA.wg, IST_BIS = DATA.ist_bis;
  const ART = DATA.artikel.map(([id, name, wg, einheit, lager], e) => ({ e, id, name, wg, einheit, lager }));
  const LIEF = DATA.lieferanten.map(([name, ek, land], li) => ({ li, name, ek, land }));
  const Z = DATA.zeilen;                                   // [Szenario 0 hr | 1 plan | 2 vj, Monat, Lieferant, Artikel, T€]
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const MAX_ARTIKEL = 5;
  const S = { ek: "alle", lager: "alle", land: "alle", monat: IST_BIS, offen: 0, auswahl: null };   // auswahl: {typ: "wg" | "artikel" | "monat", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const mi = v => zahl(v / 1000, 1), t0 = v => zahl(v, 0);
  const pct = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : null);
  const dl = (v, nk, suffix = "") => (v == null || !isFinite(v) ? "–" : delta(v, nk, suffix));
  const pDelta = (a, b) => dl(pct(a, b), 1, NBSP + "%");
  const lage = (a, b) => (b ? `${zahl(Math.abs(pct(a, b)), 1)}${NBSP}% ${a >= b ? "über" : "unter"}` : "ohne");

  /* ---------- Filter und Verdichtung ---------- */
  const passtZeile = z => (S.ek === "alle" || LIEF[z[2]].ek === +S.ek) && (S.land === "alle" || LIEF[z[2]].land === +S.land) &&
    (S.lager === "alle" || (S.lager === "ohne" ? ART[z[3]].lager == null : ART[z[3]].lager === +S.lager));
  // Würfel [Artikel][Szenario][Monat] nach den Datenschnitten
  function wuerfel() {
    const w = ART.map(() => [new Array(12).fill(0), new Array(12).fill(0), new Array(12).fill(0)]);
    Z.forEach(z => { if (passtZeile(z)) w[z[3]][z[0]][z[1]] += z[4]; });
    return w;
  }
  const sum = (a, von, bis) => { let s = 0; for (let i = von; i <= bis; i++) s += a[i]; return s; };
  function kennwerte(w, arts) {                          // Monat und kumuliert bis zum gewählten Monat
    const f = (s, von, bis) => arts.reduce((x, e) => x + sum(w[e][s], von, bis), 0), m = S.monat;
    const o = { m_ist: f(0, m, m), m_plan: f(1, m, m), m_vj: f(2, m, m), k_ist: f(0, 0, m), k_plan: f(1, 0, m), k_vj: f(2, 0, m) };
    o.m_dpl = o.m_ist - o.m_plan; o.m_dvjp = pct(o.m_ist, o.m_vj);
    o.k_dpl = o.k_ist - o.k_plan; o.k_dplp = pct(o.k_ist, o.k_plan); o.k_dvjp = pct(o.k_ist, o.k_vj);
    return o;
  }
  const artikelVon = (w, g) => ART.filter(a => a.wg === g && (sum(w[a.e][0], 0, 11) || sum(w[a.e][1], 0, 11) || sum(w[a.e][2], 0, 11))).map(a => a.e);
  function tabelle(w) {
    const zeilen = [], alle = [];
    WG.forEach((name, g) => {
      const arts = artikelVon(w, g);
      if (!arts.length) return;
      alle.push(...arts);
      const offen = S.offen === g;
      zeilen.push({ key: "w" + g, wg: g, typ: "wg", label: (offen ? "▾ " : "▸ ") + name, name, werte: kennwerte(w, arts), n: arts.length });
      if (!offen) return;
      const sort = arts.map(e => ({ e, k: kennwerte(w, [e]) })).sort((a, b) => b.k.k_ist - a.k.k_ist);
      const zeigen = sort.length > MAX_ARTIKEL ? sort.slice(0, MAX_ARTIKEL - 1) : sort;
      zeigen.forEach(x => zeilen.push({ key: "a" + x.e, wg: g, typ: "artikel", e: x.e, label: NBSP.repeat(6) + ART[x.e].name, name: ART[x.e].name, werte: x.k }));
      if (zeigen.length < sort.length) {
        const rest = sort.slice(zeigen.length).map(x => x.e);
        zeilen.push({ key: "u" + g, wg: g, typ: "rest", label: NBSP.repeat(6) + `übrige ${rest.length} Artikel`, name: `übrige ${rest.length} Artikel ${name}`, werte: kennwerte(w, rest), rest });
      }
    });
    zeilen.push({ key: "gesamt", summe: true, label: "Gesamt", name: "Gesamt", werte: kennwerte(w, alle) });
    return { zeilen, alle };
  }
  // Auswahl in der Tabelle → Artikelmenge für die Diagramme
  function auswahlArtikel(w, tab) {
    const a = S.auswahl;
    if (!a || a.typ === "monat") return { arts: tab.alle, name: "" };
    const z = tab.zeilen.find(x => x.key === a.key);
    if (!z) return { arts: tab.alle, name: "" };
    if (z.typ === "wg") return { arts: artikelVon(w, z.wg), name: z.name };
    if (z.typ === "rest") return { arts: z.rest, name: z.name };
    return { arts: [z.e], name: z.name };
  }
  function reihen(w, arts) {
    const r = s => Array.from({ length: 12 }, (_, i) => arts.reduce((x, e) => x + w[e][s][i], 0));
    const kum = a => a.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
    const m = { hr: r(0), plan: r(1), vj: r(2) };
    return { m, k: { hr: kum(m.hr), plan: kum(m.plan), vj: kum(m.vj) } };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Einkäufer", "dropdown", { optionen: [["alle", "Alle Einkäufer"], ...DATA.einkaeufer.map((n, i) => [String(i), n])],
    wert: S.ek, breite: 170, onChange: v => { S.ek = v; neu(); } });
  DK.schnitt(L.filter, "Lager", "dropdown", { optionen: [["alle", "Alle Lager"], ...DATA.lager.map((n, i) => [String(i), n]), ["ohne", "ohne Lager (Direktbezug)"]],
    wert: S.lager, breite: 220, onChange: v => { S.lager = v; neu(); } });
  DK.schnitt(L.filter, "Lieferantenland", "dropdown", { optionen: [["alle", "Alle Länder"], ...DATA.laender.map((n, i) => [String(i), n])],
    wert: S.land, breite: 150, onChange: v => { S.land = v; neu(); } });
  DK.schnitt(L.filter, "Monat 2027", "knoepfe", { optionen: MON.slice(0, IST_BIS + 1).map((n, i) => [i, n]), wert: S.monat,
    onChange: v => { S.monat = v; neu(); } });
  const bMon = DK.box("v-monat", 16, 130, 486, 160);
  const bKum = DK.box("v-kum", 522, 130, 486, 160);
  DK.haarlinie(297);
  const bTab = DK.box("v-tabelle", 16, 304, 992, 338);

  /* ---------- Säulen: Plan als Rahmen, Ist/Forecast daneben, Vorjahr als Strich ---------- */
  function saeulen3(ziel, breite, hoehe, d, o) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": o.aria }, ziel);
    const oben = 20, unten = 20, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(20, slot * 0.36);
    const max = Math.max(...d.hr, ...d.plan, ...d.vj, 1e-9) * 1.02, sy = v => oben + PH - v / max * PH;
    const gS = sv("g", { id: o.id + "-saeulen" }, svg), gV = sv("g", { id: o.id + "-vj" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      const p = d.plan[i], a = d.hr[i], v = d.vj[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, gV);
      sv("text", { x: cx, y: Math.min(sy(a), sy(p), sy(v) - 2) - 4, "text-anchor": "middle",
                   style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (i === S.monat ? ";font-weight:bold" : "") }, g, o.fmt(a));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: i === S.monat ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.auswahl = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key === i ? null : { typ: "monat", key: i }; zeichnen(); });
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})${o.name ? ", " + o.name : ""}`,
        `${o.was} ${o.fmt(a)} ${o.einheit} · Plan ${o.fmt(p)} · Vorjahr ${o.fmt(v)}`, `ΔPL ${pDelta(a, p)} · ΔVJ ${pDelta(a, v)}`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Tabelle: Warengruppe › Einkaufsartikel ---------- */
  const SP = [
    { key: "label", titel: "Warengruppe › Einkaufsartikel", breite: 226, id: "sp-name" },
    { key: "m_ist", titel: "Ist", breite: 66, fmt: t0, id: "sp-mist" }, { key: "m_dpl", titel: "ΔPL", breite: 118, typ: "delta", richtung: -1, nk: 0, textBreite: 54, id: "sp-mdpl" },
    { key: "m_dvjp", titel: "ΔVJ %", breite: 70, proz: true },
    { key: "k_ist", titel: "Ist", breite: 72, fmt: t0, id: "sp-kist" }, { key: "k_plan", titel: "Plan", breite: 66, fmt: t0 }, { key: "k_vj", titel: "Vorjahr", breite: 70, fmt: t0 },
    { key: "k_dpl", titel: "ΔPL", breite: 130, typ: "delta", richtung: -1, nk: 0, textBreite: 58, id: "sp-kdpl" },
    { key: "k_dplp", titel: "ΔPL %", breite: 70, proz: true }, { key: "k_dvjp", titel: "ΔVJ %", breite: 70, proz: true },
  ];
  SP.forEach(s => { if (s.proz) s.fmt = v => delta(v, 1); });
  function tabelleZeichnen(ziel, tab) {
    const a = S.auswahl && S.auswahl.typ !== "monat" ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const t = DK.matrix(ziel, { spalten: SP, zeilen: tab.zeilen, zeilenhoehe: 18, onClick: klickZeile,
      tooltip: z => [z.name, `Januar–${RAHMEN.monat(S.monat)} 2027: Ist ${t0(z.werte.k_ist)} T€ · Plan ${t0(z.werte.k_plan)} · Vorjahr ${t0(z.werte.k_vj)}`,
        `${RAHMEN.monat(S.monat)}: Ist ${t0(z.werte.m_ist)} T€ · Plan ${t0(z.werte.m_plan)} · Vorjahr ${t0(z.werte.m_vj)}`,
        z.typ === "artikel" ? `${ART[z.e].id}, Einheit ${ART[z.e].einheit}, ${ART[z.e].lager == null ? "ohne Lager (Direktbezug)" : DATA.lager[ART[z.e].lager]}` : z.typ === "wg" ? `${z.n} Einkaufsartikel` : "",
        z.typ === "wg" ? "Klick klappt die Artikel auf und filtert die Diagramme" : "Klick filtert die Diagramme"].filter(Boolean) });
    // Gruppenkopf über den Spalten: Monat | kumuliert
    const kopf = el("tr", {}); t.tHead.insertBefore(kopf, t.tHead.firstChild);
    const th = (n, text, id) => el("th", { colspan: n, id: id || "", style: "text-align:center;border-bottom:none;padding:0 8px 2px;color:var(--text);font-weight:bold" }, kopf, text);
    th(1, "");
    th(3, `${RAHMEN.monat(S.monat)} 2027`, "gr-monat");
    th(6, S.monat === 0 ? "Januar 2027 kumuliert" : `Januar–${RAHMEN.monat(S.monat)} 2027 kumuliert`, "gr-kum");
    // Nachbearbeitung: Prozentspalten nach Wirkung färben, Gruppenabstand, Auswahl, Warengruppen fett
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = tab.zeilen[r];
      SP.forEach((s, j) => {
        const td = tr.cells[j];
        if (s.proz && z.werte[s.key] != null) { const kl = wirkung(z.werte[s.key], -1, 1); if (kl !== "neutral") td.style.color = FARBE[kl]; }
        if (j === 4) td.style.borderLeft = "1px solid var(--linie)";
      });
      if (z.typ === "wg") tr.cells[0].style.fontWeight = "bold";
      if (a && !z.summe && !(z.key === a.key || (a.typ === "wg" && z.wg === a.wg))) tr.classList.add("dk-blass");
    });
    t.tHead.rows[1].cells[4].style.borderLeft = "1px solid var(--linie)";
    return t;
  }
  function klickZeile(key) {
    if (key[0] === "w") {                                   // Warengruppe: aufklappen und auswählen; erneuter Klick hebt auf
      const g = +key.slice(1);
      if (S.auswahl && S.auswahl.key === key) S.auswahl = null; else { S.auswahl = { typ: "wg", key }; S.offen = g; }
    } else S.auswahl = S.auswahl && S.auswahl.key === key ? null : { typ: key[0] === "a" ? "artikel" : "rest", key };
    zeichnen();
  }

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  const einheitFuer = max => (max >= 3000 ? { e: "Mio. €", f: mi } : { e: "T€", f: t0 });
  function botschaftMonat(r, u, name) {
    const i = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : S.monat, wer = name ? name + ", " : "";
    const art = i <= IST_BIS ? "" : " (Forecast)";
    return passt([`${wer}${RAHMEN.monat(i)}${art}: ${u.f(r.m.hr[i])} ${u.e} – ${lage(r.m.hr[i], r.m.plan[i])} Plan, ${pDelta(r.m.hr[i], r.m.vj[i])} zum Vorjahr`,
                  `${RAHMEN.monat(i)}: ${u.f(r.m.hr[i])} ${u.e}, ${pDelta(r.m.hr[i], r.m.plan[i])} zum Plan`], 486);
  }
  function botschaftKum(r, u, name) {
    const i = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : S.monat, wer = name ? name + ", " : "";
    const bis = i === 0 ? "Januar" : `Jan–${MON[i]}`;
    return passt([`${wer}${bis}: ${u.f(r.k.hr[i])} ${u.e} – ${lage(r.k.hr[i], r.k.plan[i])} Plan; Jahr ${u.f(r.k.hr[11])} (Plan ${u.f(r.k.plan[11])})`,
                  `${bis}: ${u.f(r.k.hr[i])} ${u.e} – ${lage(r.k.hr[i], r.k.plan[i])} Plan; Jahr ${u.f(r.k.hr[11])} (Plan ${u.f(r.k.plan[11])})`,
                  `${bis}: ${u.f(r.k.hr[i])} ${u.e}, ${pDelta(r.k.hr[i], r.k.plan[i])} zum Plan`], 486);
  }
  function botschaftTab(w, tab) {
    const wgs = tab.zeilen.filter(z => z.typ === "wg");
    if (!wgs.length) return "Keine Einkäufe in dieser Auswahl";
    const top = wgs.slice().sort((a, b) => Math.abs(b.werte.k_dpl) - Math.abs(a.werte.k_dpl))[0];
    const arts = artikelVon(w, top.wg).map(e => ({ e, k: kennwerte(w, [e]) })).sort((a, b) => Math.abs(b.k.k_dpl) - Math.abs(a.k.k_dpl));
    const ges = tab.zeilen[tab.zeilen.length - 1].werte;
    const kopf = `Gesamt ${delta(ges.k_dpl, 0)} T€ zum Plan; größte Abweichung ${top.name} ${delta(top.werte.k_dpl, 0)} T€ (${dl(top.werte.k_dplp, 1, NBSP + "%")})`;
    return passt([arts.length > 1 ? `${kopf}, davon ${ART[arts[0].e].name} ${delta(arts[0].k.k_dpl, 0)} T€` : kopf, kopf,
                  `Größte Planabweichung: ${top.name} ${delta(top.werte.k_dpl, 0)} T€`], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    L.kopfNeu({ untertitel: `EK-Volumen · ${RAHMEN.monat(S.monat)} 2027 und Januar–${RAHMEN.monat(S.monat)} kumuliert · Forecast bis Dezember` });
    const w = wuerfel(), tab = tabelle(w), aw = auswahlArtikel(w, tab), r = reihen(w, aw.arts);
    const u = einheitFuer(Math.max(...r.k.hr, ...r.k.plan));
    const um = einheitFuer(Math.max(...r.m.hr, ...r.m.plan) * 6);
    STAND = { w, tab, r, name: aw.name };
    let v = DK.visual(bMon, { titel: "EK-Volumen je Monat 2027", einheit: um.e, botschaft: botschaftMonat(r, um, aw.name) });
    saeulen3(v.flaeche, v.breite, v.hoehe, r.m, { id: "mon", aria: "EK-Volumen je Monat", fmt: um.f, einheit: um.e, was: "EK-Volumen", name: aw.name });
    v = DK.visual(bKum, { titel: "EK-Volumen kumuliert 2027", einheit: u.e, botschaft: botschaftKum(r, u, aw.name) });
    saeulen3(v.flaeche, v.breite, v.hoehe, r.k, { id: "kum", aria: "EK-Volumen kumuliert", fmt: u.f, einheit: u.e, was: "EK-Volumen kumuliert", name: aw.name });
    v = DK.visual(bTab, { titel: "EK-Volumen nach Warengruppen und Einkaufsartikeln", einheit: "T€", botschaft: botschaftTab(w, tab), abstand: 2 });
    tabelleZeichnen(v.flaeche, tab);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(Math.round(v * 100) / 100).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", anker: "links", versatz: [560, 0], regel: "SAY – Botschaft vermitteln", titel: "Die größte Abweichung steht im Satz",
        text: "Über der Tabelle steht, wo der Plan verfehlt wird: Metalle liegen über Plan, vor allem die Zinklegierung. Die Sätze über den Diagrammen nennen Monat, Halbjahr und Hochrechnung. Im Original musste der Leser die Aussage aus 14 Zahlenspalten und einer Farbskala selbst suchen." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Szenarien und Wirkung einheitlich",
        text: "Ist anthrazit, Plan als Rahmen, Vorjahr als hellgrauer Strich, Forecast grau. Das EK-Volumen ist ein Kostenblock: Mehr als geplant ist rot, weniger blaugrün. Das Original färbte ein EK-Volumen über Plan grün und unter Plan rot – nach dem Vorzeichen statt nach der Wirkung." },
      { nr: 3, ziel: "sp-kdpl", versatz: [-6, 0], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken statt Farbskala",
        text: "ΔPL steht als Zahl mit Balken an einer Nulllinie, ein Maßstab je Spalte. Das Original zeigte ΔPL % als Index (103,1 %) auf einer Rot-Gelb-Grün-Skala und ΔVJ % als Balken ohne gemeinsamen Maßstab." },
      { nr: 4, ziel: "gr-monat", versatz: [-40, 0], regel: "CONDENSE – Informationsdichte", titel: "Zehn statt vierzehn Spalten",
        text: "Für den Monat genügen Ist, ΔPL und ΔVJ %; Plan und Vorjahr stehen nur beim kumulierten Zeitraum und im Tooltip. Artikel erscheinen erst nach Klick auf ihre Warengruppe – Metalle ist aufgeklappt, weil dort die größte Abweichung liegt." },
      { nr: 5, ziel: "v-monat", anker: "links", versatz: [330, 0], regel: "CHECK – Visuelle Integrität", titel: "Vollständige Zeitachse, eine Zahlenbasis",
        text: "Beide Diagramme zeigen Januar bis Dezember 2027 mit Forecast und beginnen bei null. Im Original begann die Monatsachse im März und lief bis in den August weiter, und Monats- und kumulierte Werte passten nicht zueinander (Juni 1.225 in der Tabelle, 40 im Diagramm). Alle Werte stammen jetzt aus dem Cockpit-Modell: 71,5 Mio. € wie im Start-Cockpit." },
      { nr: 6, ziel: "v-kum", anker: "links", versatz: [345, 0], regel: "EXPRESS – Passende Darstellung", titel: "Plan als Rahmen, Vorjahr als Strich",
        text: "Der Plan steht als leere Säule neben dem Ist, das Vorjahr als Strich darüber – so lässt sich jede Abweichung je Monat ablesen. Das Original zeichnete den Plan als durchgehende blaue Linie über graue und schwarze Säulen." },
      { nr: 7, ziel: "filter", versatz: [-240, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Vier Datenschnitte statt zehn Filterfelder",
        text: "Einkäufer, Lager, Lieferantenland und Monat steuern die Seite. Die Filterfelder Firma, Organisation, Bestelltyp und Jahr des Originals hatten im Beispiel nur einen Wert und entfallen, ebenso Stempel, Rahmen, Gitternetzlinien und Legenden unter den Diagrammen." },
      { nr: 8, ziel: "sp-name", versatz: [8, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Hierarchie Warengruppe › Artikel",
        text: "Die Zeilen folgen der Warengruppenhierarchie des Einkaufs, die Summe steht als letzte Zeile unter einer Linie. Echte Bezeichnungen (Metalle, Zinklegierung) ersetzen „Warengruppe A“ und „Artikel A1.1“." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Einkauf (Monat, Szenario, Lieferant, Einkaufsartikel, EK-Volumen) wie in der CSV-Datei; Dimensionen Einkaufsartikel (Warengruppe, Lager), Lieferant (Einkäufer, Land), Kalender.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [0, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) und Datenschnitt (Kachel) für den Monat",
        felder: "Einkäufer, Lager, Lieferantenland, Monat", hinweis: "Der Monat steuert die Measures „Monat“ und „kumuliert“ (DATESYTD bis zum gewählten Monat), nicht die Zeitachse der Diagramme (Interaktion bearbeiten)." },
      { id: "B", ziel: "v-monat", versatz: [-40, 0], titel: "EK-Volumen je Monat", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: EK-Volumen Plan, EK-Volumen Ist/Forecast; Linie bzw. Fehlerbalken: Vorjahr",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Monat ≤ Stichtag); Datenbeschriftung nur für Ist/Forecast" },
      { id: "C", ziel: "v-kum", versatz: [-40, 0], titel: "EK-Volumen kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "wie B mit kumulierten Measures (TOTALYTD)", format: "wie B" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Warengruppen und Einkaufsartikel", visual: "Matrix",
        felder: "Zeilen: Warengruppe, Einkaufsartikel (Hierarchie, eine Ebene aufklappbar); Werte: Ist, ΔPL, ΔVJ % (Monat) und Ist, Plan, Vorjahr, ΔPL, ΔPL %, ΔVJ % (kumuliert)",
        format: "ΔPL: bedingte Formatierung Datenbalken, positiv #C62828, negativ #00806B (EK-Volumen: Anstieg ungünstig); Prozentspalten: Schriftfarbe nach derselben Regel",
        hinweis: "Zwei Spaltengruppen über eine Berechnungsgruppe oder getrennte Measures mit Präfix; Gesamtzeile unten." },
    ],
    theme: DK.thema(),
    csv: { name: "einkaufsanalyse_daten.csv", text: () => {
      const z = ["Szenario;Jahr;Monat;Art;Warengruppe;Einkaufsartikel;Lieferant;Einkaeufer;Land;Lager;EK_Volumen_TEUR"];
      const name = ["Ist/Forecast 2027", "Plan 2027", "Ist 2026"];
      Z.forEach(([s, i, li, e, v]) => z.push([name[s], s === 2 ? 2026 : 2027, i + 1, s === 0 ? (i <= IST_BIS ? "Ist" : "Forecast") : s === 1 ? "Plan" : "Ist",
        WG[ART[e].wg], ART[e].name, LIEF[li].name, DATA.einkaeufer[LIEF[li].ek], DATA.laender[LIEF[li].land],
        ART[e].lager == null ? "ohne Lager (Direktbezug)" : DATA.lager[ART[e].lager], fz(v)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const { tab, r, name } = STAND, wer = name ? " – " + name : "";
      return [
        { titel: "EK-Volumen je Monat 2027 (T€)" + wer, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr", "kum. Ist/FC", "kum. Plan", "kum. Vorjahr"],
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), t0(r.m.hr[i]), t0(r.m.plan[i]), t0(r.m.vj[i]), t0(r.k.hr[i]), t0(r.k.plan[i]), t0(r.k.vj[i])]) },
        { titel: `EK-Volumen nach Warengruppen (T€), ${RAHMEN.monat(S.monat)} und kumuliert`, kopf: ["Zeile", "Ist Monat", "ΔPL", "ΔVJ %", "Ist kum.", "Plan", "Vorjahr", "ΔPL", "ΔPL %", "ΔVJ %"],
          zeilen: tab.zeilen.map(z => [z.label.replace(/^[▾▸] /, ""), t0(z.werte.m_ist), delta(z.werte.m_dpl, 0), z.werte.m_dvjp == null ? "–" : delta(z.werte.m_dvjp, 1),
            t0(z.werte.k_ist), t0(z.werte.k_plan), t0(z.werte.k_vj), delta(z.werte.k_dpl, 0), z.werte.k_dplp == null ? "–" : delta(z.werte.k_dplp, 1), z.werte.k_dvjp == null ? "–" : delta(z.werte.k_dvjp, 1)]) },
      ];
    },
  });
  zeichnen();
})();
