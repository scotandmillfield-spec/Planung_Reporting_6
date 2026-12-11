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
/* Abb. 3.132 „Anlagenauslastung – Anlagekosten zur Auslastung“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Anlagenkosten im Verhältnis zur Nutzung: links je Anlage Anschaffung, Anschaffungskosten, Restbuchwert,
   Anlagenkosten (Abschreibung, Energie, Betriebsstoffe/Werkzeuge, Instandhaltung), Kosten je Belegungsstunde mit
   Abweichung zum Plan und Auslastungsgrad; rechts die Kennzahlen als Bullet-Charts und die Restlaufzeit der Anlagen.
   Daten: anlagenkosten.json aus daten_anlagenkosten.py (Bereichsmodul Produktion, abgestimmt auf die
   Kostenstellenrechnung). Datenschnitte Werk, Anlagengruppe, Zeitraum. Klick auf eine Anlage filtert die Kennzahlen,
   Klick auf Kennzahl oder Restlaufzeitklasse hebt hervor, Esc hebt auf; Tabelle sortierbar. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const AN = DATA.anlagen.map((a, i) => ({ ...a, i })), GR = DATA.gruppen, WERKE = DATA.werke, ARTEN = DATA.arten;
  const KA = Object.keys(ARTEN);
  const S = { werk: "alle", gruppe: "alle", zeit: "h1", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 1) => zahl(v * 100, nk) + NBSP + "%";
  const t = v => zahl(v, 0);
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  const KLASSEN = [["0", "abgeschrieben", 0, 0.05], ["1", "bis 2 Jahre", 0.05, 2], ["2", "2 bis 4 Jahre", 2, 4], ["3", "4 bis 6 Jahre", 4, 6], ["4", "über 6 Jahre", 6, 99]];
  const klasse = a => KLASSEN.find(k => a.rlz >= k[2] && a.rlz < k[3])[0];

  /* ---------- Daten ---------- */
  const anlagen = () => AN.filter(a => (S.werk === "alle" || a.werk === +S.werk) && (S.gruppe === "alle" || a.gruppe === +S.gruppe));
  const auswahlName = () => (S.gruppe !== "alle" ? GR[+S.gruppe] : S.werk === "alle" ? "Alle Anlagen" : WERKE[+S.werk]);
  const zeitName = () => (S.zeit === "h1" ? "Januar–Juni 2027" : "Juni 2027");
  const idx = () => (S.zeit === "h1" ? { ist: [12, 13, 14, 15, 16, 17], plan: [0, 1, 2, 3, 4, 5], vj: [0, 1, 2, 3, 4, 5] } : { ist: [17], plan: [5], vj: [5] });
  function werte(arts, sz, ix) {
    const o = {};
    [...KA, "belegung", "plankap"].forEach(f => { o[f] = arts.reduce((s, a) => s + ix.reduce((u, i) => u + a[sz][f][i], 0), 0); });
    o.kosten = KA.reduce((s, k) => s + o[k], 0);
    o.proH = o.belegung ? o.kosten * 1000 / o.belegung : 0;
    o.ag = o.plankap ? o.belegung / o.plankap : 0;
    o.ak = arts.reduce((s, a) => s + a.ak, 0); o.restwert = arts.reduce((s, a) => s + a.restwert, 0);
    return o;
  }
  function fokus() {
    const s = S.auswahl && S.auswahl.typ === "anlage" ? AN.find(a => "a" + a.i === S.auswahl.key) : null;
    return s ? { arts: [s], name: s.name } : { arts: anlagen(), name: auswahlName() };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Alle Anlagen · Januar–Juni 2027" });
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
  const WL = 648, WR = 992 - WL - 24;
  const bMx = DK.box("v-anlagen", 16, 130, WL, 512);
  const bKz = DK.box("v-kennzahlen", 16 + WL + 24, 130, WR, 196);
  el("div", { class: "dk-haar", style: `top:334px;left:${16 + WL + 24}px;right:16px` }, document.getElementById("seite"));
  const bRl = DK.box("v-restlaufzeit", 16 + WL + 24, 342, WR, 300);
  el("div", { class: "rh-vlinie", style: `left:${16 + WL + 12}px;top:130px;height:512px` }, document.getElementById("seite"));

  /* ---------- Matrix ---------- */
  const SP = [
    { key: "label", titel: "Anlage" },
    { key: "anschaffung", titel: "Anschaffung", breite: 92, typ: "text", id: "sp-ansch" },
    { key: "ak", titel: "AK", breite: 56, fmt: t },
    { key: "restwert", titel: "Restwert", breite: 70, fmt: t },
    { key: "kosten", titel: "Kosten", breite: 62, fmt: t, id: "sp-kosten" },
    { key: "proH", titel: "€/h", breite: 50, fmt: t },
    { key: "dProH", titel: "Δ Plan €/h", breite: 100, typ: "delta", richtung: -1, nk: 0, id: "sp-dproh" },
    { key: "ag", titel: "Ausl.", breite: 52, fmt: v => zahl(v * 100, 0), id: "sp-ag" } ];
  function matrixZeilen() {
    const ix = idx();
    let z = anlagen().map(a => { const w = werte([a], "ist", ix.ist), p = werte([a], "plan", ix.plan);
      const [j, m] = a.anschaffung.split("-");
      return { key: "a" + a.i, label: a.name, a, werte: { ...w, anschaffung: `${m}/${j}`, dProH: w.proH - p.proH, proHPlan: p.proH }, trenner: false }; });
    if (S.sort) {
      const k = S.sort.key;
      z.sort((x, y) => (k === "label" || k === "anschaffung" ? String(x.werte[k] ?? x.label).localeCompare(String(y.werte[k] ?? y.label), "de")
                                                               : x.werte[k] - y.werte[k]) * (S.sort.ab ? -1 : 1));
    } else z.forEach((x, j) => { x.trenner = j > 0 && z[j - 1].a.gruppe !== x.a.gruppe; });
    return z;
  }
  function botschaftMx(z) {
    if (S.auswahl && S.auswahl.typ === "anlage") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label}: ${t(x.werte.proH)} €/h bei ${pc(x.werte.ag, 0)} Auslastung, ${delta(x.werte.dProH, 0)} €/h zum Plan`], WL);
    }
    const s = z.slice().sort((a, b) => b.werte.proH - a.werte.proH);
    if (s.length < 2) return "";
    return passt([`Teuerste Belegungsstunde: ${s[0].label} (${t(s[0].werte.proH)} €/h), günstigste: ${s[s.length - 1].label} (${t(s[s.length - 1].werte.proH)} €/h)`,
                  `Teuerste Stunde: ${s[0].label} (${t(s[0].werte.proH)} €/h)`], WL);
  }

  /* ---------- Kompakte Bullet-Charts ---------- */
  function kennzahlen(f) {
    const ix = idx(), i = werte(f.arts, "ist", ix.ist), p = werte(f.arts, "plan", ix.plan), v = werte(f.arts, "ist", ix.vj);
    const rel = (a, b) => (b ? delta((a - b) / Math.abs(b) * 100, 1, NBSP + "%") : "–");
    return { i, p, v, zeilen: [
      { key: "proh", label: "Kosten je Belegungsstunde", ist: i.proH, plan: p.proH, vj: v.proH, richtung: -1, fmt: x => t(x) + NBSP + "€/h", dfmt: rel, drel: true,
        hinweis: `Anlagenkosten ${t(i.kosten)} Tsd. € / Belegung ${t(i.belegung)} h` },
      { key: "kosten", label: "Anlagenkosten", ist: i.kosten, plan: p.kosten, vj: v.kosten, richtung: -1, fmt: x => t(x) + NBSP + "T€", dfmt: rel, drel: true,
        hinweis: KA.map(k => `${ARTEN[k]} ${t(i[k])}`).join(" · ") + " Tsd. €" },
      { key: "ag", label: "Auslastungsgrad", ist: i.ag, plan: p.ag, vj: v.ag, richtung: 1, fmt: x => pc(x), dfmt: (a, b) => delta((a - b) * 100, 1, NBSP + "%-P."),
        hinweis: `Belegung ${t(i.belegung)} h / Plankapazität ${t(i.plankap)} h` } ] };
  }
  function kzDiagramm(ziel, breite, hoehe, zl, f) {
    const rh = Math.floor(hoehe / zl.length), svg = sv("svg", { width: breite, height: rh * zl.length, role: "img", "aria-label": "Kennzahlen Anlagenkosten" }, ziel);
    zl.forEach((z, j) => {
      const y = j * rh, blass = S.auswahl && S.auswahl.typ === "kz" && S.auswahl.key !== z.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "bu-" + z.key }, svg);
      const d = z.drel ? (z.ist - z.plan) / Math.abs(z.plan) * 100 : (z.ist - z.plan) * 100, kl = DK.wirkung(d, z.richtung, 1);
      sv("text", { x: 0, y: y + 12, style: "font-weight:bold" }, g, z.label);
      sv("text", { x: breite - 78, y: y + 12, "text-anchor": "end", style: "font-weight:bold" }, g, z.fmt(z.ist));
      sv("text", { x: breite, y: y + 12, "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, z.dfmt(z.ist, z.plan));
      const max = Math.max(z.ist, z.plan, z.vj) * 1.1, sx = v => v / max * breite, yb = y + 30;
      sv("rect", { x: 0, y: yb - 7, width: sx(z.vj), height: 14, fill: FARBE.vj }, g);
      sv("rect", { x: 0, y: yb - 3, width: sx(z.ist), height: 6, fill: FARBE.ist }, g);
      sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yb - 10, y2: yb + 10, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("line", { x1: 0.5, x2: 0.5, y1: yb - 10, y2: yb + 10, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("kz", z.key));
      RAHMEN.tooltip(hit, () => [`${z.label} – ${f.name}`, `Ist ${z.fmt(z.ist)} · Plan ${z.fmt(z.plan)} · Vorjahr ${z.fmt(z.vj)}`, z.hinweis, "Klick hebt hervor"]);
    });
  }
  function botschaftKz(k) {
    const z = Object.fromEntries(k.zeilen.map(x => [x.key, x]));
    if (S.auswahl && S.auswahl.typ === "kz") { const x = z[S.auswahl.key]; return passt([`${x.label} ${x.fmt(x.ist)}, Plan ${x.fmt(x.plan)}`], WR); }
    return passt([`Kosten ${z.kosten.dfmt(z.kosten.ist, z.kosten.plan)}, je Stunde ${z.proh.dfmt(z.proh.ist, z.proh.plan)} zum Plan`,
                  `Je Stunde ${z.proh.dfmt(z.proh.ist, z.proh.plan)} zum Plan`], WR);
  }

  /* ---------- Restlaufzeit ---------- */
  function restlaufzeit() {
    const arts = anlagen();
    return KLASSEN.map(([key, label]) => { const a = arts.filter(x => klasse(x) === key); return { key, label, wert: a.length, arts: a }; });
  }
  function botschaftRl(r) {
    if (S.auswahl && S.auswahl.typ === "rlz") { const x = r.find(y => y.key === S.auswahl.key); return passt([`${x.label}: ${x.arts.map(a => a.name).join(", ") || "keine"}`, `${x.label}: ${x.wert} Anlagen`], WR); }
    const bald = r[0].wert + r[1].wert;
    return passt([`${bald} Anlagen sind in höchstens zwei Jahren abgeschrieben`, `${bald} Anlagen bald abgeschrieben`], WR);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${auswahlName()} · ${zeitName()}` });
    const z = matrixZeilen(), ix = idx(), alle = werte(anlagen(), "ist", ix.ist), alleP = werte(anlagen(), "plan", ix.plan);
    let v = DK.visual(bMx, { titel: "Anlagenkosten zur Auslastung je Anlage", einheit: "Tsd. €, €/h, %", botschaft: botschaftMx(z) });
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 24,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })),
               { key: "summe", label: "Summe", werte: { ...alle, anschaffung: "", dProH: alle.proH - alleP.proH }, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "anlage" ? S.auswahl.key : null, onClick: key => waehlen("anlage", key),
      sortierung: S.sort, onSort: key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); },
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte, a = y.a; return [`${a.id} ${x.label} – ${GR[a.gruppe]}, ${WERKE[a.werk]}`,
        `Anschaffung ${w.anschaffung}, AK ${t(a.ak)} Tsd. €, Nutzungsdauer ${a.nd} Jahre, kum. Abschreibung ${t(a.kum_afa)}, Restwert ${t(a.restwert)} Tsd. €, Restlaufzeit ${zahl(a.rlz, 1)} Jahre`,
        "Kosten " + KA.map(k => `${ARTEN[k]} ${zahl(w[k], 1)}`).join(" · ") + " Tsd. €",
        `Belegung ${t(w.belegung)} h → ${t(w.proH)} €/h (Plan ${t(w.proHPlan)} €/h), Auslastungsgrad ${pc(w.ag)}`, "Klick filtert die Kennzahlen"]; } });
    const f = fokus(), k = kennzahlen(f);
    v = DK.visual(bKz, { titel: "Kennzahlen", einheit: "Ist, ΔPL", botschaft: botschaftKz(k) });
    kzDiagramm(v.flaeche, v.breite, v.hoehe, k.zeilen, f);
    const r = restlaufzeit();
    v = DK.visual(bRl, { titel: "Restlaufzeit der Anlagen", einheit: "Anzahl", botschaft: botschaftRl(r) });
    DK.balken(v.flaeche, { breite: v.breite, hoehe: v.hoehe - 4, zeilen: r, fmt: x => zahl(x, 0), aria: "Restlaufzeit der Anlagen",
      auswahl: S.auswahl && S.auswahl.typ === "rlz" ? S.auswahl.key : null, onClick: key => waehlen("rlz", key),
      tooltip: x => [`Restlaufzeit ${x.label} (Stand 30.06.2027)`, `${x.wert} Anlagen` + (x.arts.length ? ": " + x.arts.map(a => a.name).join(", ") : ""),
        `Restwert ${t(x.arts.reduce((s, a) => s + a.restwert, 0))} Tsd. €`, "Klick hebt hervor"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-anlagen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Teure und günstige Stunden",
        text: "Die Botschaften nennen die Anlage mit der teuersten und der günstigsten Belegungsstunde, die Wirkung der Auslastung auf die Stundenkosten und wie viele Anlagen bald abgeschrieben sind. Das Original zeigte „Kosten pro Auftragszeit 39,77 € / h“ in Rot ohne Vergleich." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Kosten steigen = rot",
        text: "Mehrkosten je Stunde gegenüber Plan sind rot, Minderkosten blaugrün; Plan als Strich, Vorjahr hellgrau. Im Original lagen die Kosten je Stunde und die Auslastung auf Rot-Gelb-Grün-Skalen, die Restlaufzeit in sieben Farben." },
      { nr: 3, ziel: "sp-dproh", versatz: [0, 440], regel: "EXPRESS – Passende Darstellung", titel: "Abweichung je Stunde als Balken",
        text: "Die Abweichung der Kosten je Belegungsstunde vom Plan steht als Balken an der Nulllinie – so wird sichtbar, wo höhere Auslastung die Fixkosten verteilt und wo Störungen die Instandhaltung treiben." },
      { nr: 4, ziel: "v-restlaufzeit", versatz: [0, 0], regel: "EXPRESS – Passende Darstellung", titel: "Restlaufzeit in Klassen",
        text: "Die Restlaufzeit steht als Balken in fünf Klassen in natürlicher Reihenfolge, die Anlagen jeder Klasse im Tooltip. Im Original hatte jede Klasse eine eigene Farbe und eine Legende in umgekehrter Reihenfolge." },
      { nr: 5, ziel: "sp-kosten", versatz: [0, 440], regel: "CHECK – Visuelle Integrität", titel: "Kosten aus der Kostenstellenrechnung",
        text: "Abschreibung, Energie, Betriebsstoffe und Instandhaltung sind aus der Kostenstellenrechnung auf die Anlagen geschlüsselt (Energie nach Leistung × Laufzeit, Instandhaltung nach Instandhaltungsstunden); die Summen stimmen mit dem Kostenstellenbericht überein. Im Original passten 345.357 € Anlagenkosten nicht zu 39,77 € je Stunde bei 20.970 h." },
      { nr: 6, ziel: "sp-ansch", versatz: [0, 440], regel: "CONDENSE – Informationsdichte", titel: "Sechzehn Spalten auf acht",
        text: "Nutzungsdauer, Restlaufzeit, kumulierte Abschreibung, Kostenarten, Belegungszeit und Plan-Kosten je Stunde stehen im Tooltip; die Tabelle behält Anschaffung, Anschaffungskosten, Restwert, Kosten, Kosten je Stunde mit Abweichung und Auslastung." },
      { nr: 7, ziel: "filter", versatz: [-180, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Anlagen nach Gruppen",
        text: "Die Anlagen stehen mit Namen nach Anlagengruppen; die Datenschnitte entsprechen den Seiten Nutzzeiten und Leerzeiten. Ein Klick auf eine Anlage zeigt ihre Kennzahlen." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Schaltflächen und Stempel",
        text: "Die Schaltflächen „Nutzzeiten“ und „Leerzeiten und Instandhaltung“ ersetzt die Navigation; Legende, Gitternetz, Euro-Zeichen an jeder Zahl und der Stempel entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Dimension Anlage (Werk, Gruppe, Anschaffung, AK, Nutzungsdauer, Restwert) und Faktentabelle Anlagenkosten (Szenario, Anlage, Monat, Abschreibung, Energie, Betriebsstoffe, Instandhaltung, Belegungszeit, Plankapazität) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-180, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Werk und Zeitraum, Datenschnitt (Dropdown) Anlagengruppe", felder: "Werk; Anlagengruppe; Zeitraum" },
      { id: "B", ziel: "v-anlagen", versatz: [0, 0], titel: "Anlagenkosten je Anlage", visual: "Tabelle",
        felder: "Anlage; Anschaffung, AK, Restwert, Kosten, Kosten je Stunde, Δ Plan, Auslastungsgrad", format: "Δ Plan: Datenbalken mit Achse, positiv #C62828, negativ #00806B",
        hinweis: "Kosten je Stunde = DIVIDE([Anlagenkosten] × 1000, [Belegungszeit])." },
      { id: "C", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Kennzahlen", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken", felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44), Plan als Fehlerbalken" },
      { id: "D", ziel: "v-restlaufzeit", versatz: [0, 0], titel: "Restlaufzeit", visual: "Gruppiertes Balkendiagramm", felder: "Y: Restlaufzeitklasse (berechnete Spalte); X: Anzahl Anlagen", format: "Balken #3A3F44, Datenbeschriftung" },
    ],
    theme: DK.thema(),
    csv: { name: "anlagenkosten_daten.csv", text: () => {
      const z = ["Szenario;Werk;Anlagengruppe;Anlage;Bezeichnung;Anschaffung;AK_TEUR;ND_Jahre;Restwert_30_06_2027_TEUR;Jahr;Monat;Abschreibung_TEUR;Energie_TEUR;Betriebsstoffe_Werkzeuge_TEUR;Instandhaltung_TEUR;Belegungszeit_h;Plankapazitaet_h"];
      const f = v => String(v).replace(".", ",");
      AN.forEach(a => [["ist", 24], ["plan", 36]].forEach(([sz, m0]) => a[sz].afa.forEach((_, i) => { const m = m0 + i;
        z.push([sz === "plan" ? "Plan" : "Ist", WERKE[a.werk], GR[a.gruppe], a.id, a.name, a.anschaffung, a.ak, a.nd, f(a.restwert), 2024 + Math.floor(m / 12), m % 12 + 1,
          ...KA.map(k => f(a[sz][k][i])), f(a[sz].belegung[i]), f(a[sz].plankap[i])].join(";")); })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const z = matrixZeilen(), f = fokus(), k = kennzahlen(f), r = restlaufzeit();
      return [
        { titel: `Anlagenkosten ${zeitName()}`, kopf: ["Anlage", "Anschaffung", "AK T€", "Restwert T€", "Abschreibung", "Energie", "Betriebsst.", "Instandh.", "Kosten T€", "Belegung h", "€/h", "Plan €/h", "Ausl. %"],
          zeilen: z.map(x => { const w = x.werte; return [x.label, w.anschaffung, t(w.ak), t(w.restwert), ...KA.map(q => zahl(w[q], 1)), t(w.kosten), t(w.belegung), t(w.proH), t(w.proHPlan), zahl(w.ag * 100, 1)]; }) },
        { titel: `Kennzahlen – ${f.name}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"], zeilen: k.zeilen.map(x => [x.label, x.fmt(x.ist), x.fmt(x.plan), x.fmt(x.vj)]) },
        { titel: "Restlaufzeit (Anzahl Anlagen)", kopf: ["Klasse", "Anzahl", "Anlagen"], zeilen: r.map(x => [x.label, String(x.wert), x.arts.map(a => a.name).join(", ")]) },
      ];
    },
  });
  zeichnen();
})();
