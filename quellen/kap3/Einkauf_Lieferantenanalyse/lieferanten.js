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
/* Abb. 3.146 „Einkauf: Lieferantenanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links das kumulierte EK-Volumen 2027 der Auswahl (Ist/Forecast vor Plan, Vorjahr als Strich), rechts das
   Lieferantenportfolio (Liefertreue gegen Reklamationsquote, Kreisfläche = EK-Volumen, Ziellinien), unten die
   Lieferanten mit EK-Volumen Plan/Ist, Bestellungen, Saving-Quote, Liefertreue, Lieferzeit und Reklamationsquote;
   Klick auf einen Lieferanten (Zeile oder Kreis) zeigt seine Einkaufsartikel und filtert das Diagramm, Spaltenköpfe
   sortieren, Esc hebt auf. Datenschnitte Warengruppe, Einkäufer, Lieferantenland, Monat (kumuliert bis).
   Daten: lieferanten.json aus daten_lieferanten.py (Basismodell + Bereichsmodul Einkauf). */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const WG = DATA.wg, IST_BIS = DATA.ist_bis, ZI = DATA.ziele;
  const ART = DATA.artikel.map(([name, wg]) => ({ name, wg }));
  const LIEF = DATA.lieferanten.map(([name, wg, ek, land, region], li) => ({ li, name, wg, ek, land, region, kurz: name.replace("Lieferant ", "") }));
  const Z = DATA.zeilen;   // [Szenario 0 hr | 1 plan | 2 vj, Monat, Lieferant, Artikel, EK-Vol., VB, Bestellungen, Lieferungen, pünktlich, LZ-Tage, Reklamationen]
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const TOP = 10;
  const S = { wg: "alle", ek: "alle", land: "alle", monat: IST_BIS, auswahl: null, sort: { key: "ist", ab: true } };   // auswahl: {typ: "lief" | "art", li, e?}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const t0 = v => zahl(v, 0), mi = v => zahl(v / 1000, 1), q1 = v => (v == null ? "–" : zahl(v * 100, 1));
  const pct = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : null);
  const dl = (v, nk, suffix = "") => (v == null || !isFinite(v) ? "–" : delta(v, nk, suffix));
  const lage = (a, b) => (b ? `${zahl(Math.abs(pct(a, b)), 1)}${NBSP}% ${a >= b ? "über" : "unter"}` : "ohne");

  /* ---------- Verdichtung ---------- */
  const passt = z => (S.wg === "alle" || LIEF[z[2]].wg === +S.wg) && (S.ek === "alle" || LIEF[z[2]].ek === +S.ek) && (S.land === "alle" || LIEF[z[2]].land === +S.land);
  function kennwerte(filter) {
    const k = { ist: 0, plan: 0, vj: 0, vb: 0, best: 0, lief: 0, pk: 0, lz: 0, rekl: 0 };
    Z.forEach(z => {
      if (!passt(z) || !filter(z) || z[1] > S.monat) return;
      if (z[0] === 0) { k.ist += z[4]; k.vb += z[5]; k.best += z[6]; k.lief += z[7]; k.pk += z[8]; k.lz += z[9]; k.rekl += z[10]; }
      else if (z[0] === 1) k.plan += z[4]; else k.vj += z[4];
    });
    k.dplp = pct(k.ist, k.plan); k.sq = k.vb ? (k.vb - k.ist) / k.vb : null;
    k.treue = k.lief ? k.pk / k.lief : null; k.zeit = k.lief ? k.lz / k.lief : null; k.rq = k.lief ? k.rekl / k.lief : null;
    return k;
  }
  function lieferanten() {
    const ls = [...new Set(Z.filter(z => passt(z) && z[0] === 0 && z[1] <= S.monat && z[4] > 0).map(z => z[2]))];
    return ls.map(li => ({ li, k: kennwerte(z => z[2] === li) }));
  }
  function sortiert(liste) {
    const { key, ab } = S.sort;
    return liste.slice().sort((a, b) => {
      if (key === "label") return a.li - b.li;
      if (key === "wgname") return LIEF[a.li].wg - LIEF[b.li].wg || b.k.ist - a.k.ist;
      const x = a.k[key], y = b.k[key];
      if (x == null) return 1; if (y == null) return -1;
      return ab ? y - x : x - y;
    });
  }
  function tabelle(liste) {
    const sel = S.auswahl ? S.auswahl.li : null;
    const arts = sel == null ? [] : [...new Set(Z.filter(z => z[2] === sel && passt(z) && z[0] === 0 && z[1] <= S.monat && z[4] > 0).map(z => z[3]))]
      .map(e => ({ e, k: kennwerte(z => z[2] === sel && z[3] === e) })).sort((a, b) => b.k.ist - a.k.ist).slice(0, 4);
    const sorted = sortiert(liste);
    let zeigen = sorted.slice(0, Math.max(4, TOP - arts.length));
    if (sel != null && !zeigen.some(x => x.li === sel)) zeigen = zeigen.slice(0, -1).concat(sorted.filter(x => x.li === sel));
    const zeilen = [];
    zeigen.forEach(x => {
      zeilen.push({ key: "l" + x.li, typ: "lief", li: x.li, label: LIEF[x.li].name, name: LIEF[x.li].name, werte: { ...x.k, wgname: WG[LIEF[x.li].wg] } });
      if (x.li === sel) arts.forEach(a => zeilen.push({ key: "a" + x.li + "-" + a.e, typ: "art", li: x.li, e: a.e, label: NBSP.repeat(4) + ART[a.e].name, name: `${ART[a.e].name} von ${LIEF[x.li].name}`, werte: { ...a.k, wgname: "" } }));
    });
    const rest = liste.filter(x => !zeigen.some(y => y.li === x.li));
    if (rest.length) {
      const set = new Set(rest.map(x => x.li));
      zeilen.push({ key: "rest", typ: "rest", label: `übrige ${rest.length} Lieferanten`, name: `übrige ${rest.length} Lieferanten`, werte: { ...kennwerte(z => set.has(z[2])), wgname: "" } });
    }
    zeilen.push({ key: "gesamt", summe: true, label: "Gesamt", name: "Gesamt", werte: { ...kennwerte(() => true), wgname: "" } });
    return zeilen;
  }
  function reihen(filter) {
    const r = [0, 1, 2].map(() => new Array(12).fill(0));
    Z.forEach(z => { if (passt(z) && filter(z)) r[z[0]][z[1]] += z[4]; });
    const kum = a => a.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
    return { hr: kum(r[0]), plan: kum(r[1]), vj: kum(r[2]) };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Warengruppe", "dropdown", { optionen: [["alle", "Alle Warengruppen"], ...WG.map((n, i) => [String(i), n])], wert: S.wg, breite: 190, onChange: v => { S.wg = v; neu(); } });
  DK.schnitt(L.filter, "Einkäufer", "dropdown", { optionen: [["alle", "Alle Einkäufer"], ...DATA.einkaeufer.map((n, i) => [String(i), n])], wert: S.ek, breite: 150, onChange: v => { S.ek = v; neu(); } });
  DK.schnitt(L.filter, "Lieferantenland", "dropdown", { optionen: [["alle", "Alle Länder"], ...DATA.laender.map((n, i) => [String(i), n])], wert: S.land, breite: 130, onChange: v => { S.land = v; neu(); } });
  DK.schnitt(L.filter, "Kumuliert bis Monat 2027", "knoepfe", { optionen: MON.slice(0, IST_BIS + 1).map((n, i) => [i, n]), wert: S.monat, onChange: v => { S.monat = v; zeichnen(); } });
  const bKum = DK.box("v-kum", 16, 130, 486, 190);
  const bPf = DK.box("v-portfolio", 522, 130, 486, 190);
  DK.haarlinie(327);
  const bTab = DK.box("v-tabelle", 16, 334, 992, 308);

  /* ---------- Säulen kumuliert ---------- */
  function saeulen(ziel, breite, hoehe, d, name) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "EK-Volumen kumuliert" }, ziel);
    const oben = 20, unten = 20, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(20, slot * 0.36);
    const max = Math.max(...d.hr, ...d.plan, ...d.vj, 1e-9) * 1.02, sy = v => oben + PH - v / max * PH, gross = max > 3000;
    const f = v => (gross ? mi(v) : t0(v));
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, g = sv("g", i === 0 ? { id: "kum-erste" } : {}, svg);
      const p = d.plan[i], a = d.hr[i], v = d.vj[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx, y: Math.min(sy(a), sy(p), sy(v) - 2) - 4, "text-anchor": "middle", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (i === S.monat ? ";font-weight:bold" : "") }, g, f(a));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: i === S.monat ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})${name ? ", " + name : ""}`,
        `EK-Volumen kumuliert ${t0(a)} T€ · Plan ${t0(p)} · Vorjahr ${t0(v)}`, `ΔPL ${dl(pct(a, p), 1, NBSP + "%")} · ΔVJ ${dl(pct(a, v), 1, NBSP + "%")}`]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return gross ? "Mio. €" : "T€";
  }

  /* ---------- Tabelle ---------- */
  const SP = [
    { key: "label", titel: "Lieferant", breite: 196, id: "sp-name" }, { key: "wgname", titel: "Warengruppe", breite: 140, typ: "text" },
    { key: "plan", titel: "Plan T€", breite: 66, fmt: t0 }, { key: "ist", titel: "Ist T€", breite: 66, fmt: t0, id: "sp-ist" },
    { key: "dplp", titel: "ΔPL %", breite: 64, fmt: v => delta(v, 1) }, { key: "best", titel: "Bestell.", breite: 66, fmt: t0 },
    { key: "sq", titel: "Saving %", breite: 72, fmt: q1 }, { key: "treue", titel: "Liefertreue %", breite: 118, typ: "anteil", textBreite: 46, id: "sp-treue" },
    { key: "zeit", titel: "Lieferzeit Tage", breite: 104, fmt: v => zahl(v, 1), id: "sp-zeit" }, { key: "rq", titel: "Reklam. %", breite: 86, fmt: q1, id: "sp-rq" },
  ];
  function tabelleZeichnen(ziel, zeilen) {
    const t = DK.matrix(ziel, { spalten: SP, zeilen, zeilenhoehe: 18, sortierung: S.sort, onClick: klickZeile,
      onSort: key => { S.sort = S.sort.key === key ? { key, ab: !S.sort.ab } : { key, ab: true }; zeichnen(); },
      tooltip: z => { const k = z.werte; return [z.name + (z.typ === "lief" ? ` – ${WG[LIEF[z.li].wg]}, ${LIEF[z.li].region} (${DATA.laender[LIEF[z.li].land]}), Einkäufer ${DATA.einkaeufer[LIEF[z.li].ek]}` : ""),
        `EK-Volumen Januar–${RAHMEN.monat(S.monat)} ${t0(k.ist)} T€ · Plan ${t0(k.plan)} · Vorjahr ${t0(k.vj)}`,
        `${t0(k.best)} Bestellungen, Saving-Quote ${q1(k.sq)} % (Ziel ${q1(ZI.saving)} %)`,
        `Liefertreue ${q1(k.treue)} % (Ziel ${q1(ZI.liefertreue)} %), Lieferzeit ${k.zeit == null ? "–" : zahl(k.zeit, 1)} Tage, ${t0(k.rekl)} Reklamationen = ${q1(k.rq)} % (Ziel ${q1(ZI.reklamation)} %)`,
        z.typ === "lief" ? "Klick zeigt die Einkaufsartikel und filtert das Diagramm" : z.typ === "art" ? "Klick filtert das Diagramm" : ""].filter(Boolean); } });
    const a = S.auswahl;
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = zeilen[r], k = z.werte, c = tr.cells;
      const farbe = (td, d, richt) => { const kl = d == null ? "neutral" : wirkung(d, richt, 1); if (kl !== "neutral") td.style.color = FARBE[kl]; };
      farbe(c[4], k.dplp, -1); farbe(c[6], k.sq == null ? null : (k.sq - ZI.saving) * 100, 1);
      farbe(c[8], k.zeit == null ? null : k.zeit - ZI.lieferzeit, -1); farbe(c[9], k.rq == null ? null : (k.rq - ZI.reklamation) * 100, -1);
      const tx = c[7].querySelector("text"); if (tx) tx.textContent = q1(k.treue);
      const svg = c[7].querySelector("svg");                                 // Ziellinie 90 % im Datenbalken
      if (svg) { const W = +svg.getAttribute("width"), x = 46 + ZI.liefertreue * (W - 48); sv("line", { x1: x, x2: x, y1: 1, y2: 14, stroke: "#1A1A1A", "stroke-width": 1.5 }, svg); }
      if (z.typ === "art") c[0].style.color = "var(--muted)";
      if (z.typ === "rest") tr.classList.replace("dk-zeile", "dk-rest");
      if (a && !z.summe && z.typ !== "rest" && !(z.li === a.li && (a.typ === "lief" || z.typ === "lief" || z.e === a.e))) tr.classList.add("dk-blass");
      if (a && a.typ === "art" && z.typ === "art" && z.e !== a.e) tr.classList.add("dk-blass");
    });
  }
  function klickZeile(key) {
    if (key === "rest") return;
    if (key[0] === "l") { const li = +key.slice(1); S.auswahl = S.auswahl && S.auswahl.typ === "lief" && S.auswahl.li === li ? null : { typ: "lief", li }; }
    else { const [li, e] = key.slice(1).split("-").map(Number); S.auswahl = S.auswahl && S.auswahl.typ === "art" && S.auswahl.e === e ? { typ: "lief", li } : { typ: "art", li, e }; }
    zeichnen();
  }

  /* ---------- Botschaften ---------- */
  const passtT = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaftKum(d, name, einheit) {
    const i = S.monat, f = einheit === "Mio. €" ? mi : t0, wer = name ? name + ": " : "", bis = i === 0 ? "Januar" : `Jan–${MON[i]}`;
    return passtT([`${wer}${bis} ${f(d.hr[i])} ${einheit} – ${lage(d.hr[i], d.plan[i])} Plan; Jahr ${f(d.hr[11])} (Plan ${f(d.plan[11])})`,
                   `${wer}${bis} ${f(d.hr[i])} ${einheit}, ${dl(pct(d.hr[i], d.plan[i]), 1, NBSP + "%")} zum Plan`], 486);
  }
  function botschaftPf(liste) {
    const n = liste.length, gut = liste.filter(x => x.k.treue >= ZI.liefertreue && x.k.rq <= ZI.reklamation).length;
    const krit = liste.filter(x => x.k.treue < ZI.liefertreue && x.k.rq > ZI.reklamation), vol = krit.reduce((s, x) => s + x.k.ist, 0), ges = liste.reduce((s, x) => s + x.k.ist, 0);
    return passtT([`${gut} von ${n} Lieferanten erfüllen beide Ziele; ${krit.length} verfehlen beide (${zahl(vol / ges * 100, 0)}${NBSP}% des Volumens)`,
                   `${gut} von ${n} Lieferanten erfüllen beide Ziele`], 486);
  }
  function botschaftTab(liste) {
    if (!liste.length) return "Keine Lieferanten in dieser Auswahl";
    const top = liste.slice().sort((a, b) => b.k.ist - a.k.ist).slice(0, 5), anteil = top.reduce((s, x) => s + x.k.ist, 0) / liste.reduce((s, x) => s + x.k.ist, 0);
    const schlecht = liste.slice().sort((a, b) => a.k.treue - b.k.treue)[0];
    return passtT([`Die fünf größten Lieferanten bündeln ${zahl(anteil * 100, 0)}${NBSP}% des EK-Volumens; niedrigste Liefertreue: ${LIEF[schlecht.li].name} mit ${q1(schlecht.k.treue)}${NBSP}% (${t0(schlecht.k.ist)} T€)`,
                   `Die fünf größten Lieferanten bündeln ${zahl(anteil * 100, 0)}${NBSP}% des EK-Volumens`], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    L.kopfNeu({ untertitel: `Januar–${RAHMEN.monat(S.monat)} 2027 kumuliert · Ziele: Liefertreue ${q1(ZI.liefertreue)} %, Reklamationen ${q1(ZI.reklamation)} %` });
    const liste = lieferanten(), zeilen = tabelle(liste), a = S.auswahl;
    const filt = !a ? () => true : a.typ === "lief" ? z => z[2] === a.li : z => z[2] === a.li && z[3] === a.e;
    const name = !a ? "" : a.typ === "lief" ? LIEF[a.li].name : `${ART[a.e].name} (${LIEF[a.li].kurz})`;
    const d = reihen(filt);
    STAND = { liste, zeilen, d, name };
    let v = DK.visual(bKum, { titel: "EK-Volumen kumuliert 2027", einheit: Math.max(...d.hr, ...d.plan) > 3000 ? "Mio. €" : "T€", botschaft: "" });
    const einheit = saeulen(v.flaeche, v.breite, v.hoehe, d, name);
    bKum.querySelector(".dk-botschaft").textContent = botschaftKum(d, name, einheit);
    v = DK.visual(bPf, { titel: "Lieferantenportfolio", einheit: "Liefertreue und Reklamationsquote in %", botschaft: botschaftPf(liste) });
    const maxR = Math.max(0.4, ...liste.map(x => x.k.rq || 0));
    const yMax = Math.ceil(maxR * 10) / 10;
    DK.streuung(v.flaeche, { breite: v.breite, hoehe: v.hoehe, rMax: 14, rMin: 3,
      punkte: liste.map(x => ({ key: x.li, x: x.k.treue * 100, y: x.k.rq * 100, g: x.k.ist, label: x.k.ist >= 4500 ? LIEF[x.li].kurz : "" })),
      x: { min: 40, max: 100, ticks: [40, 60, 80, 100], titel: "Liefertreue %", fmt: v => zahl(v, 0) },
      y: { min: 0, max: yMax * 100, ticks: [0, yMax * 50, yMax * 100], titel: "Reklamationsquote %", fmt: v => zahl(v, 0) },
      linien: { x: ZI.liefertreue * 100, y: ZI.reklamation * 100 }, felder: [{ ecke: "ur", text: "Ziele erfüllt" }, { ecke: "ol", text: "kritisch" }],
      auswahl: a ? p => p.key === a.li : null, onClick: li => { S.auswahl = S.auswahl && S.auswahl.li === li ? null : { typ: "lief", li }; zeichnen(); },
      tooltip: p => { const x = liste.find(y => y.li === p.key).k; return [`${LIEF[p.key].name} – ${WG[LIEF[p.key].wg]}`, `Liefertreue ${q1(x.treue)} % · Reklamationsquote ${q1(x.rq)} %`,
        `EK-Volumen ${t0(x.ist)} T€ (Kreisfläche)`, "Klick zeigt die Einkaufsartikel"]; } });
    v = DK.visual(bTab, { titel: `Lieferanten Januar–${RAHMEN.monat(S.monat)} 2027`, einheit: "EK-Volumen in T€", botschaft: botschaftTab(liste), abstand: 2 });
    tabelleZeichnen(v.flaeche, zeilen);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Konzentration und Schwachstelle im Satz",
        text: "Über der Tabelle stehen der Anteil der fünf größten Lieferanten und der Lieferant mit der niedrigsten Liefertreue; über dem Portfolio, wie viele Lieferanten beide Ziele erfüllen. Das Original lieferte nur Zahlen und Farbskalen." },
      { nr: 2, ziel: "v-portfolio", versatz: [0, 20], regel: "EXPRESS – Passende Darstellung", titel: "Portfolio statt zweitem Volumendiagramm",
        text: "Das Streudiagramm stellt Liefertreue und Reklamationsquote je Lieferant gegenüber, die Kreisfläche zeigt das EK-Volumen; die gestrichelten Ziellinien teilen es in Felder. Im Original zeigte das zweite Diagramm nur noch einmal das EK-Volumen, kumuliert." },
      { nr: 3, ziel: "v-tabelle", anker: "links", versatz: [570, 0], regel: "UNIFY – Semantische Notation", titel: "Farbe nach Ziel statt Ampelskala",
        text: "Liefertreue als Balken mit Ziellinie 90 %, Lieferzeit, Saving- und Reklamationsquote rot oder blaugrün gegen ihr Ziel, ΔPL % rot bei Mehrvolumen. Das Original nutzte für jede Spalte eine eigene Farbskala (Rot-Gelb-Grün, Blau, Rot)." },
      { nr: 4, ziel: "v-kum", versatz: [0, 20], regel: "CHECK – Visuelle Integrität", titel: "Volumen passt zum Start-Cockpit",
        text: "Das kumulierte EK-Volumen aller Lieferanten ist 71,5 Mio. € bis Juni wie im Start-Cockpit; der Forecast reicht bis Dezember. Im Original lag die Summe der Lieferanten bei 8,6 Mio. €, das Diagramm bei 1,5 Mio. €." },
      { nr: 5, ziel: "sp-name", versatz: [-40, 18], regel: "CONDENSE – Informationsdichte", titel: "Eine Tabelle mit Drill-down",
        text: "Die zweite Tabelle des Originals (Artikel eines Lieferanten) ist in die erste integriert: Ein Klick auf einen Lieferanten zeigt seine Einkaufsartikel darunter. Kleinere Lieferanten sind als „übrige“ zusammengefasst." },
      { nr: 6, ziel: "v-tabelle", anker: "links", versatz: [470, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Sortierbar nach jeder Spalte",
        text: "Standard ist das EK-Volumen absteigend; jeder Spaltenkopf sortiert neu, etwa nach Liefertreue oder Reklamationsquote. Die Sortierpfeile des Originals in eigenen Zeilen entfallen." },
      { nr: 7, ziel: "v-tabelle", anker: "links", versatz: [520, 0], regel: "CHECK – Visuelle Integrität", titel: "Keine Durchschnittspreise über Einheiten",
        text: "Die Spalten „EK-Mengen“ und „Ø EK-Netto“ des Originals entfallen: Ein Lieferant liefert Artikel in t, Stück oder Stunden, Summen und Durchschnitte darüber sind nicht aussagefähig. Preise je Artikel zeigt die Einkaufspreisanalyse." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel und Filterballast",
        text: "Stempel, Gitternetz, Legenden und die Filterfelder Organisation, Bestelltyp, Region, Lieferantengruppe und Jahr entfallen; Warengruppe, Einkäufer, Land und Monat bleiben." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Einkauf (Monat, Szenario, Lieferant, Einkaufsartikel, EK-Volumen, Verhandlungsbasis, Bestellungen, Lieferungen, pünktlich, Lieferzeit-Tage, Reklamationen) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [20, 30], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown, Kachel)", felder: "Warengruppe, Einkäufer, Lieferantenland, Monat" },
      { id: "B", ziel: "v-kum", versatz: [-40, 0], titel: "EK-Volumen kumuliert", visual: "Gruppiertes Säulendiagramm", felder: "X: Monat; Werte: kumulierte Measures Plan und Ist/Forecast; Vorjahr als Fehlerbalken",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F" },
      { id: "C", ziel: "v-portfolio", versatz: [-40, 0], titel: "Lieferantenportfolio", visual: "Punktdiagramm",
        felder: "Werte: Lieferant; X: Liefertreue; Y: Reklamationsquote; Größe: EK-Volumen", format: "Punkte #3A3F44, 80 % Deckkraft; Konstante Linien X = 90 %, Y = 10 % gestrichelt" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Lieferantentabelle", visual: "Matrix",
        felder: "Zeilen: Lieferant, Einkaufsartikel (Drill-down); Werte: Warengruppe, Plan, Ist, ΔPL %, Bestellungen, Saving %, Liefertreue, Lieferzeit, Reklamationsquote",
        format: "Liefertreue: Datenbalken #3A3F44; übrige Spalten: Schriftfarbe gegen Ziel #00806B / #C62828", hinweis: "„Übrige“ über eine Top-N-Gruppe (Gruppierung im Datenmodell oder Measure mit TOPN)." },
    ],
    theme: DK.thema(),
    csv: { name: "lieferantenanalyse_daten.csv", text: () => {
      const z = ["Szenario;Jahr;Monat;Art;Lieferant;Warengruppe;Einkaeufer;Einkaufsartikel;EK_Volumen_TEUR;Verhandlungsbasis_TEUR;Bestellungen;Lieferungen;Lieferungen_puenktlich;Lieferzeit_Tage_Summe;Reklamationen"];
      const n = ["Ist/Forecast 2027", "Plan 2027", "Ist 2026"];
      Z.forEach(([s, i, li, e, ...v]) => z.push([n[s], s === 2 ? 2026 : 2027, i + 1, s === 0 ? (i <= IST_BIS ? "Ist" : "Forecast") : s === 1 ? "Plan" : "Ist",
        LIEF[li].name, WG[LIEF[li].wg], DATA.einkaeufer[LIEF[li].ek], ART[e].name, ...v.map(fz)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const { liste, d, name } = STAND;
      return [
        { titel: "EK-Volumen kumuliert 2027 (T€)" + (name ? " – " + name : ""), kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"], zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), t0(d.hr[i]), t0(d.plan[i]), t0(d.vj[i])]) },
        { titel: `Alle Lieferanten Januar–${RAHMEN.monat(S.monat)} 2027`, kopf: ["Lieferant", "Warengruppe", "Plan T€", "Ist T€", "ΔPL %", "Bestellungen", "Saving %", "Liefertreue %", "Lieferzeit", "Reklamationsquote %"],
          zeilen: sortiert(liste).map(x => [LIEF[x.li].name, WG[LIEF[x.li].wg], t0(x.k.plan), t0(x.k.ist), dl(x.k.dplp, 1), t0(x.k.best), q1(x.k.sq), q1(x.k.treue), x.k.zeit == null ? "–" : zahl(x.k.zeit, 1), q1(x.k.rq)]) },
      ];
    },
  });
  zeichnen();
})();
