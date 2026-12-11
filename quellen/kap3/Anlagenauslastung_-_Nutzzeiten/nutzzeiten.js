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
/* Abb. 3.130 „Anlagenauslastung – Nutzzeiten“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Auslastung und Nutzzeiten je Anlage: links die Matrix der 16 Anlagen (Plankapazität, Belegungszeit,
   Auslastungsgrad zur Plankapazität, Anlagenauslastungsgrad zur Kalenderzeit, Lauf- und Rüstzeit, Rüstquote),
   rechts die Kennzahlen als Bullet-Charts und der Monatsverlauf 2027 von Belegungszeit und Kapazität.
   Daten: nutzzeiten.json aus daten_nutzzeiten.py (Anlagenzeiten des Cockpit-Modells). Datenschnitte Werk,
   Anlagengruppe und Zeitraum (Juni bzw. Januar–Juni 2027). Klick auf eine Anlage filtert Kennzahlen und Verlauf,
   Klick auf Kennzahl oder Monat hebt hervor, Esc hebt auf; Tabelle sortierbar. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const AN = DATA.anlagen.map((a, i) => ({ ...a, i })), GR = DATA.gruppen, WERKE = DATA.werke;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const FELD = ["kalender", "schicht", "plankap", "belegung", "laufzeit", "ruestzeit", "stoerzeit"];
  const S = { werk: "alle", gruppe: "alle", zeit: "h1", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 1) => zahl(v * 100, nk) + NBSP + "%";
  const dp = (a, b) => delta((a - b) * 100, 1, NBSP + "%-Pkt.");
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];

  /* ---------- Daten ---------- */
  const anlagen = () => AN.filter(a => (S.werk === "alle" || a.werk === +S.werk) && (S.gruppe === "alle" || a.gruppe === +S.gruppe));
  const auswahlName = () => (S.gruppe !== "alle" ? GR[+S.gruppe] : S.werk === "alle" ? "Alle Anlagen" : WERKE[+S.werk]);
  const zeitName = () => (S.zeit === "h1" ? "Januar–Juni 2027" : "Juni 2027");
  const idx = () => (S.zeit === "h1" ? { ist: [12, 13, 14, 15, 16, 17], plan: [0, 1, 2, 3, 4, 5], vj: [0, 1, 2, 3, 4, 5] } : { ist: [17], plan: [5], vj: [5] });
  function zeiten(arts, sz, ix) {
    const o = {};
    FELD.forEach(f => { o[f] = arts.reduce((s, a) => s + ix.reduce((t, i) => t + a[sz][f][i], 0), 0); });
    o.ag = o.plankap ? o.belegung / o.plankap : 0; o.aag = o.kalender ? o.belegung / o.kalender : 0;
    o.sg = o.schicht ? o.belegung / o.schicht : 0; o.rq = o.belegung ? o.ruestzeit / o.belegung : 0;
    o.frei = o.plankap - o.belegung;
    return o;
  }
  function fokus() {
    const s = S.auswahl && S.auswahl.typ === "anlage" ? AN.find(a => "a" + a.i === S.auswahl.key) : null;
    return s ? { arts: [s], name: s.name } : { arts: anlagen(), name: auswahlName() };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Alle Anlagen · Januar–Juni 2027" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.gruppe !== "alle" && !AN.some(a => a.gruppe === +S.gruppe && (w === "alle" || a.werk === +w))) S.gruppe = "alle";
                       S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const gr = GR.map((g, i) => [String(i), g]).filter(([i]) => AN.some(a => a.gruppe === +i && (S.werk === "alle" || a.werk === +S.werk)));
    DK.schnitt(L.filter, "Anlagengruppe", "dropdown", { optionen: [["alle", "Alle Anlagengruppen"], ...gr], wert: S.gruppe, breite: 250,
      onChange: w => { S.gruppe = w; S.auswahl = null; zeichnen(); } });
    DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["m6", "Juni 2027"], ["h1", "Januar–Juni 2027"]], wert: S.zeit,
      onChange: w => { S.zeit = w; zeichnen(); } });
  }
  filterZeichnen();
  const WL = 628, WR = 992 - WL - 24;
  const bMx = DK.box("v-anlagen", 16, 130, WL, 512);
  const bKz = DK.box("v-kennzahlen", 16 + WL + 24, 130, WR, 196);
  el("div", { class: "dk-haar", style: `top:334px;left:${16 + WL + 24}px;right:16px` }, document.getElementById("seite"));
  const bVl = DK.box("v-verlauf", 16 + WL + 24, 342, WR, 300);
  el("div", { class: "rh-vlinie", style: `left:${16 + WL + 12}px;top:130px;height:512px` }, document.getElementById("seite"));

  /* ---------- Matrix der Anlagen ---------- */
  const h = v => zahl(v, 0);
  const SP = [
    { key: "label", titel: "Anlage" },
    { key: "plankap", titel: "Plankap.", breite: 66, fmt: h, id: "sp-plankap" },
    { key: "belegung", titel: "Belegung", breite: 70, fmt: h },
    { key: "ag", titel: "Auslastung", breite: 92, typ: "anteil", id: "sp-ag" },
    { key: "aag", titel: "Kalenderzeit", breite: 92, typ: "anteil", id: "sp-aag" },
    { key: "ruestzeit", titel: "Rüstzeit", breite: 64, fmt: h },
    { key: "rq", titel: "Rüstq.", breite: 56, fmt: v => zahl(v * 100, 1), id: "sp-rq" } ];
  function matrixZeilen() {
    const ix = idx().ist;
    let z = anlagen().map(a => ({ key: "a" + a.i, label: a.name, a, werte: zeiten([a], "ist", ix), trenner: false }));
    if (S.sort) {
      const k = S.sort.key;
      z.sort((x, y) => (k === "label" ? x.label.localeCompare(y.label, "de") : x.werte[k] - y.werte[k]) * (S.sort.ab ? -1 : 1));
    } else z.forEach((x, j) => { x.trenner = j > 0 && z[j - 1].a.gruppe !== x.a.gruppe; });
    return z;
  }
  function botschaftMx(z, alle) {
    if (S.auswahl && S.auswahl.typ === "anlage") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label}: ${pc(x.werte.ag)} der Plankapazität belegt, Rüstquote ${pc(x.werte.rq)}, Störzeit ${h(x.werte.stoerzeit)} h`,
                           `${x.label}: ${pc(x.werte.ag)} der Plankapazität, Rüstquote ${pc(x.werte.rq)}`], WL);
    }
    const s = z.slice().sort((a, b) => b.werte.ag - a.werte.ag), voll = z.filter(x => x.werte.ag >= 0.95).length;
    if (s.length < 2) return "";
    return passt([`${voll} von ${z.length} Anlagen zu mindestens 95 % belegt; am höchsten ${s[0].label} (${pc(s[0].werte.ag, 0)}), am niedrigsten ${s[s.length - 1].label} (${pc(s[s.length - 1].werte.ag, 0)})`,
                  `${voll} von ${z.length} Anlagen ≥ 95 % belegt; niedrigste: ${s[s.length - 1].label} (${pc(s[s.length - 1].werte.ag, 0)})`], WL);
  }

  /* ---------- Bullet-Charts ---------- */
  function kennzahlen(f) {
    const ix = idx(), i = zeiten(f.arts, "ist", ix.ist), p = zeiten(f.arts, "plan", ix.plan), v = zeiten(f.arts, "ist", ix.vj);
    return { i, p, v, zeilen: [
      { key: "aag", label: "Anlagenauslastungsgrad", einheit: "%, Belegung / Kalenderzeit", ist: i.aag, plan: p.aag, vj: v.aag, fmt: pc, prozent: true, richtung: 1,
        hinweis: `Belegung ${h(i.belegung)} h von ${h(i.kalender)} h Kalenderzeit (maximale technische Kapazität)` },
      { key: "ag", label: "Auslastungsgrad", einheit: "%, Belegung / Plankapazität", ist: i.ag, plan: p.ag, vj: v.ag, fmt: pc, prozent: true, richtung: 1,
        hinweis: `Plankapazität ${h(i.plankap)} h = Schichtkapazität ${h(i.schicht)} h − geplante Instandhaltung; zur Schichtkapazität ${pc(i.sg)}` },
      { key: "rq", label: "Rüstquote", einheit: "%, Rüstzeit / Belegung", ist: i.rq, plan: p.rq, vj: v.rq, fmt: pc, prozent: true, richtung: -1,
        hinweis: `Rüstzeit ${h(i.ruestzeit)} h, Störzeit ${h(i.stoerzeit)} h, Laufzeit ${h(i.laufzeit)} h` } ] };
  }
  /* Kompakte Bullet-Charts: Zeile 1 Name, Ist und ΔPL; Zeile 2 Balken (Vorjahr grau, Ist anthrazit, Plan als Strich) */
  function kzDiagramm(ziel, breite, hoehe, zl, f) {
    const rh = Math.floor(hoehe / zl.length), svg = sv("svg", { width: breite, height: rh * zl.length, role: "img", "aria-label": "Kennzahlen der Anlagen" }, ziel);
    zl.forEach((z, j) => {
      const y = j * rh, blass = S.auswahl && S.auswahl.typ === "kz" && S.auswahl.key !== z.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "bu-" + z.key }, svg);
      const kl = DK.wirkung((z.ist - z.plan) * 100, z.richtung, 1);
      sv("text", { x: 0, y: y + 12, style: "font-weight:bold" }, g, z.label);
      sv("text", { x: breite - 84, y: y + 12, "text-anchor": "end", style: "font-weight:bold" }, g, pc(z.ist));
      sv("text", { x: breite, y: y + 12, "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, dp(z.ist, z.plan).replace("-Pkt.", ""));
      const max = Math.max(z.ist, z.plan, z.vj) * 1.1, sx = v => v / max * breite, yb = y + 30;
      sv("rect", { x: 0, y: yb - 7, width: sx(z.vj), height: 14, fill: FARBE.vj }, g);
      sv("rect", { x: 0, y: yb - 3, width: sx(z.ist), height: 6, fill: FARBE.ist }, g);
      sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yb - 10, y2: yb + 10, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("line", { x1: 0.5, x2: 0.5, y1: yb - 10, y2: yb + 10, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("kz", z.key));
      RAHMEN.tooltip(hit, () => [`${z.label} (${z.einheit}) – ${f.name}`, `Ist ${pc(z.ist)} · Plan ${pc(z.plan)} · Vorjahr ${pc(z.vj)}`,
        `ΔPL ${dp(z.ist, z.plan)} · ΔVJ ${dp(z.ist, z.vj)}`, z.hinweis, "Klick hebt hervor"]);
    });
  }
  function botschaftKz(k) {
    const z = Object.fromEntries(k.zeilen.map(x => [x.key, x]));
    if (S.auswahl && S.auswahl.typ === "kz") { const x = z[S.auswahl.key]; return passt([`${x.label} ${pc(x.ist)}: ${dp(x.ist, x.plan)} zum Plan`], WR); }
    return passt([`Auslastungsgrad ${pc(z.ag.ist)}, ${dp(z.ag.ist, z.ag.plan)} zum Plan`, `Auslastungsgrad ${pc(z.ag.ist)}`], WR);
  }

  /* ---------- Monatsverlauf 2027: Belegungszeit gegen Plan, Plankapazität als Linie ---------- */
  function verlauf(f) {
    const r = (sz, off, feld) => MON.map((_, i) => f.arts.reduce((s, a) => s + a[sz][feld][off + i], 0));
    return { bel: r("ist", 12, "belegung"), plan: r("plan", 0, "belegung"), pk: r("ist", 12, "plankap"), sch: r("ist", 12, "schicht"), kal: r("ist", 12, "kalender") };
  }
  function verlaufDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Belegungszeit und Kapazität je Monat 2027" }, ziel);
    const rechts = 52, oben = 10, unten = 20, PW = breite - rechts, PH = hoehe - oben - unten, slot = PW / 12, bw = Math.min(10, slot * 0.36);
    const max = Math.max(...d.bel, ...d.plan, ...d.sch) * 1.04, sy = v => oben + PH - v / max * PH;
    const gS = sv("g", { id: "vl-saeulen" }, svg);
    const zeitIx = S.zeit === "h1" ? [0, 1, 2, 3, 4, 5] : [5];
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw - 0.5, y: sy(d.plan[i]) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(d.plan[i]) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 0.5, y: sy(d.bel[i]), width: bw, height: sy(0) - sy(d.bel[i]), fill: i < 6 ? FARBE.ist : FARBE.fc }, g);
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: zeitIx.includes(i) ? "font-weight:bold" : "" }, g, MON[i][0]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i < 6 ? "Ist" : "Forecast"})`, `Belegung ${h(d.bel[i])} h · Plan ${h(d.plan[i])} h`,
        `Plankapazität ${h(d.pk[i])} h (${pc(d.bel[i] / d.pk[i])} belegt) · Schichtkapazität ${h(d.sch[i])} h · Kalenderzeit ${h(d.kal[i])} h`, "Klick hebt den Monat hervor"]);
    }
    // Beschriftung rechts mit mindestens 16 px Abstand (Schicht oben, Plankapazität darunter)
    let ys = sy(d.sch[11]), yp = sy(d.pk[11]);
    if (yp - ys < 16) { const m = (ys + yp) / 2; ys = m - 8; yp = m + 8; }
    const linie = (w, attrs, id, label, yl) => {
      const g = sv("g", { id }, svg);
      const pts = []; w.forEach((v, i) => { pts.push(`${slot * i},${sy(v)}`, `${slot * (i + 1)},${sy(v)}`); });
      sv("polyline", { points: pts.join(" "), fill: "none", ...attrs }, g);
      sv("text", { x: PW + 4, y: yl, dy: "0.35em", class: "muted" }, g, label);
    };
    linie(d.sch, { stroke: "#8C8C8C", "stroke-width": 1 }, "vl-schicht", "Schicht", ys);
    linie(d.pk, { stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, "vl-plankap", "Plankap.", yp);
    sv("line", { x1: 0, x2: PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }
  function botschaftVl(d) {
    if (S.auswahl && S.auswahl.typ === "monat") { const i = S.auswahl.key; return passt([`${RAHMEN.monat(i)}: ${pc(d.bel[i] / d.pk[i], 0)} der Plankapazität belegt`], WR); }
    const ist = d.bel.slice(6, 9).reduce((a, b) => a + b, 0) / d.pk.slice(6, 9).reduce((a, b) => a + b, 0);
    return passt([`Forecast Juli–September: ${pc(ist, 0)} der Plankapazität`, `Forecast Q3 ${pc(ist, 0)}`], WR);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${auswahlName()} · ${zeitName()}` });
    const z = matrixZeilen(), alle = zeiten(anlagen(), "ist", idx().ist);
    let v = DK.visual(bMx, { titel: "Nutzzeiten und Auslastung je Anlage", einheit: "h bzw. %", botschaft: botschaftMx(z, alle) });
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 24,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })), { key: "summe", label: "Summe", werte: alle, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "anlage" ? S.auswahl.key : null, onClick: key => waehlen("anlage", key),
      sortierung: S.sort, onSort: key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); },
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte; return [`${y.a.id} ${x.label} – ${GR[y.a.gruppe]}, ${WERKE[y.a.werk]}, ${y.a.schichten} Schichten`,
        `Kalenderzeit ${h(w.kalender)} h · Schichtkapazität ${h(w.schicht)} h · Plankapazität ${h(w.plankap)} h`,
        `Belegung ${h(w.belegung)} h = Laufzeit ${h(w.laufzeit)} + Rüstzeit ${h(w.ruestzeit)} + Störzeit ${h(w.stoerzeit)}`,
        `Auslastung zur Plankapazität ${pc(w.ag)}, zur Schichtkapazität ${pc(w.sg)}, zur Kalenderzeit ${pc(w.aag)}`,
        w.frei < 0 ? `Zusatzschichten ${h(-w.frei)} h` : `Freie Plankapazität ${h(w.frei)} h`, "Klick filtert Kennzahlen und Verlauf"]; } });
    const f = fokus(), k = kennzahlen(f);
    v = DK.visual(bKz, { titel: "Kennzahlen", einheit: "% (ΔPL in %-Pkt.)", botschaft: botschaftKz(k) });
    kzDiagramm(v.flaeche, v.breite, v.hoehe, k.zeilen, f);
    const d = verlauf(f);
    v = DK.visual(bVl, { titel: "Belegungszeit 2027", einheit: "Stunden", botschaft: botschaftVl(d) });
    verlaufDiagramm(v.flaeche, v.breite, v.hoehe, d);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-anlagen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jeder Tabelle",
        text: "Die Botschaften nennen, wie viele Anlagen fast voll belegt sind, welche am höchsten und niedrigsten ausgelastet ist und was der Forecast für das 3. Quartal erwarten lässt. Das Original zeigte nur „Auslastungsgrad 58,9 %“ in Schwarz – ohne Vergleich." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Szenarien wie im ganzen Cockpit",
        text: "Ist anthrazit, Forecast grau, Plan als Rahmen bzw. Strich, Vorjahr hellgrau; die Plankapazität ist gestrichelt, die Schichtkapazität dünn. Im Original war der Plan eine blaue Fläche, die Kapazitäten hellblaue Flächen, und die Tabelle nutzte eine Rot-Gelb-Grün-Skala." },
      { nr: 3, ziel: "sp-ag", versatz: [0, 440], regel: "EXPRESS – Passende Darstellung", titel: "Auslastung als Balken ab null",
        text: "Die Auslastung zur Plankapazität und zur Kalenderzeit steht als Balken von 0 bis 100 % neben der Zahl – vergleichbar über alle Anlagen. Im Original waren es farbig gefüllte Zellen, deren Farbe ohne Legende von 59 % (rot) bis 91 % (grün) reichte." },
      { nr: 4, ziel: "vl-saeulen", anker: "links", versatz: [40, 10], regel: "EXPRESS – Passende Darstellung", titel: "Säulen statt gestapelter Flächen",
        text: "Die Belegungszeit je Monat steht als Säule vor dem Plan, die Kapazitäten als Stufenlinien. Im Original waren Ist, Plan, 2-Schicht-Kapazität und Maximum als gestapelte Flächen gezeichnet – die Flächen addierten sich, obwohl die Größen ineinander enthalten sind, und die Ist-Fläche fiel ab Juli auf null." },
      { nr: 5, ziel: "bu-aag", anker: "links", versatz: [210, -2], regel: "CHECK – Visuelle Integrität", titel: "Zwei Kennzahlen sauber getrennt",
        text: "Anlagenauslastungsgrad (Belegung / Kalenderzeit, 58,9 %) und Auslastungsgrad (Belegung / Plankapazität, 91,6 %) stehen getrennt und mit Formel. Im Original hieß 58,9 % „Auslastungsgrad“, die Tabelle zeigte daneben 77,1 % „Auslastung zur Plan-Kapazität“ – zwei Bezugsgrößen unter einem Namen." },
      { nr: 6, ziel: "sp-plankap", versatz: [0, 440], regel: "CONDENSE – Informationsdichte", titel: "Elf Spalten auf acht",
        text: "Kalender- und Schichtkapazität, die Auslastung zur Schichtkapazität sowie Lauf- und Störzeit stehen im Tooltip; die Tabelle behält Plankapazität, Belegung, beide Auslastungsgrade, Rüstzeit und Rüstquote. Die Anlagen tragen ihre Namen statt „Anlage 1 … 16“ und sind nach Anlagengruppen gegliedert." },
      { nr: 7, ziel: "filter", versatz: [-180, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Monat oder Halbjahr",
        text: "Der Zeitraum lässt sich zwischen Juni und Januar–Juni umschalten (im Original „Datum von/bis“ für Juni); Werk und Anlagengruppe filtern die Anlagen. Ein Klick auf eine Anlage zeigt ihre Kennzahlen und ihren Verlauf." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Schaltflächen und Stempel",
        text: "Die Schaltflächen „Leerzeiten und Instandhaltung“ und „Anlagenkosten“ sind durch die Navigation der Lernplattform ersetzt, Stempel, Gitternetz und Flächenlegende entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Anlagenzeiten (Szenario, Anlage, Monat, Kalender-, Schicht-, Plankapazität, Belegungs-, Lauf-, Rüst-, Störzeit) wie in der CSV-Datei, Dimension Anlage (Werk, Anlagengruppe, Schichten).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-180, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Werk und Zeitraum, Datenschnitt (Dropdown) Anlagengruppe",
        felder: "Werk; Anlagengruppe; Zeitraum (berechnete Tabelle mit „Juni 2027“ und „Januar–Juni 2027“)" },
      { id: "B", ziel: "v-anlagen", versatz: [0, 0], titel: "Auslastung und Nutzzeiten je Anlage", visual: "Tabelle",
        felder: "Anlage; Plankapazität, Belegungszeit, Auslastungsgrad, Anlagenauslastungsgrad, Rüstzeit, Rüstquote",
        format: "Auslastungsgrade: Datenbalken #3A3F44, Minimum 0, Maximum 1", hinweis: "Auslastungsgrad = DIVIDE(SUM(Belegungszeit), SUM(Plankapazität))." },
      { id: "C", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Kennzahlen", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44), Fehlerbalken Plan; Rüstquote mit umgekehrter Wirkung" },
      { id: "D", ziel: "v-verlauf", versatz: [0, 0], titel: "Belegungszeit 2027", visual: "Kombiniertes Säulen- und Liniendiagramm",
        felder: "X: Monat; Säulen: Plan, Ist/Forecast Belegungszeit; Linien: Plankapazität, Schichtkapazität",
        format: "Plan weiß mit Rahmen, Ist #3A3F44, Forecast #8F8F8F; Plankapazität gestrichelt #1A1A1A, Schichtkapazität #8C8C8C", hinweis: "Linientyp „Schritt“ für die Kapazitäten." },
    ],
    theme: DK.thema(),
    csv: { name: "anlagen_nutzzeiten_daten.csv", text: () => {
      const z = ["Szenario;Werk;Anlagengruppe;Anlage;Bezeichnung;Schichten;Jahr;Monat;" + FELD.map(f => f + "_h").join(";")];
      AN.forEach(a => [["ist", 24], ["plan", 36]].forEach(([sz, m0]) => a[sz].plankap.forEach((_, i) => { const m = m0 + i;
        z.push([sz === "plan" ? "Plan" : m <= 41 ? "Ist" : "Forecast", WERKE[a.werk], GR[a.gruppe], a.id, a.name, a.schichten, 2024 + Math.floor(m / 12), m % 12 + 1,
          ...FELD.map(f => String(a[sz][f][i]).replace(".", ","))].join(";")); })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const z = matrixZeilen(), alle = zeiten(anlagen(), "ist", idx().ist), f = fokus(), k = kennzahlen(f), d = verlauf(f);
      return [
        { titel: `Auslastung und Nutzzeiten ${zeitName()} (h)`, kopf: ["Anlage", "Kalenderzeit", "Schichtkap.", "Plankap.", "Belegung", "zur Plankap. %", "zur Kalenderzeit %", "Laufzeit", "Rüstzeit", "Störzeit", "Rüstquote %"],
          zeilen: [...z, { label: "Summe", werte: alle }].map(x => { const w = x.werte; return [x.label, h(w.kalender), h(w.schicht), h(w.plankap), h(w.belegung), zahl(w.ag * 100, 1), zahl(w.aag * 100, 1), h(w.laufzeit), h(w.ruestzeit), h(w.stoerzeit), zahl(w.rq * 100, 1)]; }) },
        { titel: `Kennzahlen – ${f.name}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"], zeilen: k.zeilen.map(x => [x.label, pc(x.ist), pc(x.plan), pc(x.vj)]) },
        { titel: "Belegungszeit und Kapazität 2027 (h)", kopf: ["Monat", "Belegung Ist/FC", "Belegung Plan", "Plankapazität", "Schichtkapazität"],
          zeilen: MON.map((m, i) => [m + (i < 6 ? "" : " (FC)"), h(d.bel[i]), h(d.plan[i]), h(d.pk[i]), h(d.sch[i])]) },
      ];
    },
  });
  zeichnen();
})();
