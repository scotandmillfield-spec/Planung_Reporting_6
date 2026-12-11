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
/* Abb. 3.134 „Bestandsmanagement“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Fertigwarenbestand: oben links Bestandswert je Monatsende 2027 (Ist, Forecast, Plan) mit der Reichweite in Tagen,
   oben rechts Kapitalbindungskosten, Lagerdauer und Bestandswert als Bullet-Charts, unten die Bestandsmatrix nach
   Produktgruppen bzw. Artikeln mit reserviertem und verfügbarem Bestand, Mindest- und Höchstbestand.
   Daten: bestand.json aus daten_bestand.py (Cockpit-Modell, Bereichsmodul Produktion). Datenschnitte Lager und
   Produktgruppe. Klick auf eine Zeile filtert Diagramm und Kennzahlen, Klick auf Monat oder Kennzahl hebt hervor,
   Esc hebt auf; Tabelle sortierbar. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const ART = DATA.artikel.map((a, i) => ({ ...a, i })), PG = DATA.pg, AG = DATA.ag, LAGER = DATA.lager, ZINS = DATA.zins, TAGE = DATA.tage;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { lager: "alle", pg: "alle", auswahl: null, sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
  const H1 = [12, 13, 14, 15, 16, 17], VJ = [0, 1, 2, 3, 4, 5], PL = [0, 1, 2, 3, 4, 5];
  const TAGE_H1 = H1.reduce((s, i) => s + TAGE[i], 0), TAGE_VJ = VJ.reduce((s, i) => s + TAGE[i], 0);

  /* ---------- Daten ---------- */
  const imFilter = a => (S.lager === "alle" || a.werk === +S.lager) && (S.pg === "alle" || a.pg === +S.pg);
  const artikel = () => ART.filter(imFilter);
  const bereichName = () => (S.pg !== "alle" ? PG[+S.pg] : S.lager === "alle" ? "Alle Fertigwarenlager" : LAGER[+S.lager]);
  function kenn(arts, sz, ix, tage) {
    const w = sum(arts, a => ix.reduce((s, i) => s + a[sz].wert[i], 0)) / ix.length, hk = sum(arts, a => ix.reduce((s, i) => s + a[sz].hk_abgang[i], 0));
    const ende = ix[ix.length - 1];
    return { wert: w, hk, dauer: hk ? w / hk * tage : 0, kbk: w * ZINS * ix.length / 12, wertEnde: sum(arts, a => a[sz].wert[ende]), bestandEnde: sum(arts, a => a[sz].bestand[ende]) };
  }
  function werte(arts) {
    const k = kenn(arts, "ist", H1, TAGE_H1), kp = kenn(arts, "plan", PL, TAGE_H1);
    const best = sum(arts, a => a.ist.bestand[17]), res = sum(arts, a => Math.min(a.reserv, a.ist.bestand[17]));
    const fa = sum(arts, a => a.fa), dlz = fa ? sum(arts, a => (a.dlz || 0) * a.fa) / fa : null;
    const verf = best - res, mind = sum(arts, a => a.mind);
    return { bestand: best, wert: k.wertEnde, dauer: k.dauer, dauerPlan: kp.dauer, reserv: res, verf, mind, hoechst: sum(arts, a => a.hoechst),
             luecke: sum(arts, a => (a.ist.bestand[17] - Math.min(a.reserv, a.ist.bestand[17])) - a.mind), fa, dlz,
             reichweite: sum(arts, a => a.ist.abgang[18]) ? best / sum(arts, a => a.ist.abgang[18]) * 31 : 0,
             unter: arts.filter(a => a.ist.bestand[17] - Math.min(a.reserv, a.ist.bestand[17]) < a.mind).length };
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
      ga.forEach(a => out.push({ key: "a" + a.i, label: NBSP + NBSP + NBSP + a.name, arts: [a], info: `Artikel ${a.id}, ${LAGER[a.werk]}` }));
    });
    return out;
  }
  function fokus() {
    const s = S.auswahl && S.auswahl.typ === "zeile" ? zeilen().find(x => x.key === S.auswahl.key) : null;
    return s ? { arts: s.arts, name: s.label.trim() } : { arts: artikel(), name: bereichName() };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Alle Fertigwarenlager · Stand 30.06.2027" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Lager", "knoepfe", { optionen: [["alle", "Alle"], ["0", LAGER[0]], ["1", LAGER[1]]], wert: S.lager,
      onChange: w => { S.lager = w; if (S.pg !== "alle" && !ART.some(a => a.pg === +S.pg && (w === "alle" || a.werk === +w))) S.pg = "alle";
                       S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const pgs = PG.map((p, i) => [String(i), p]).filter(([i]) => ART.some(a => a.pg === +i && (S.lager === "alle" || a.werk === +S.lager)));
    DK.schnitt(L.filter, "Produktgruppe", "dropdown", { optionen: [["alle", "Alle Produktgruppen"], ...pgs], wert: S.pg, breite: 240,
      onChange: w => { S.pg = w; S.auswahl = null; S.sort = null; zeichnen(); } });
    const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
    el("label", {}, info, "Zeitraum");
    el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027");
  }
  filterZeichnen();
  const WL = 590, WR = 992 - WL - 24;
  const bVl = DK.box("v-verlauf", 16, 130, WL, 234);
  const bKz = DK.box("v-kennzahlen", 16 + WL + 24, 130, WR, 234);
  DK.haarlinie(370);
  const bMx = DK.box("v-matrix", 16, 378, 992, 264);

  /* ---------- Bestandswert und Reichweite je Monat ---------- */
  function verlauf(f) {
    const r = (sz, off, k) => MON.map((_, i) => sum(f.arts, a => a[sz][k][off + i]));
    const wert = r("ist", 12, "wert"), plan = r("plan", 0, "wert"), vj = r("ist", 0, "wert"), hk = r("ist", 12, "hk_abgang");
    const reich = wert.map((w, i) => { const n = i < 11 ? hk[i + 1] : hk[i]; return n ? w / n * TAGE[12 + Math.min(11, i + 1)] : 0; });
    return { wert, plan, vj, reich, zug: r("ist", 12, "zugang"), abg: r("ist", 12, "abgang") };
  }
  function verlaufDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Bestandswert und Reichweite 2027" }, ziel);
    const links = 76, PW = breite - links - 6, slot = PW / 12, bw = Math.min(14, slot * 0.34);
    const oH = Math.round((hoehe - 20) * 0.66), uTop = oH + 6, uH = hoehe - 20 - uTop;
    const max = Math.max(...d.wert, ...d.plan, ...d.vj) * 1.08, sy = v => 16 + (oH - 16) * (1 - v / max);
    const rmin = Math.min(...d.reich) * 0.9, rmax = Math.max(...d.reich) * 1.05, ry = v => uTop + 14 + (uH - 18) * (1 - (v - rmin) / (rmax - rmin || 1));
    const cx = i => links + slot * i + slot / 2;
    sv("text", { x: 0, y: 16 + (oH - 16) / 2, dy: "0.35em", class: "muted", id: "vl-l1" }, svg, "Bestand");
    sv("text", { x: 0, y: 16 + (oH - 16) / 2 + 17, dy: "0.35em", class: "muted" }, svg, "Mio. €");
    sv("text", { x: 0, y: uTop + 14 + (uH - 18) / 2 - 8, dy: "0.35em", class: "muted", id: "vl-l2" }, svg, "Reichweite");
    sv("text", { x: 0, y: uTop + 14 + (uH - 18) / 2 + 9, dy: "0.35em", class: "muted" }, svg, "Tage");
    const gS = sv("g", { id: "vl-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx(i) - bw - 0.5, y: sy(d.plan[i]) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(d.plan[i]) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx(i) + 0.5, y: sy(d.wert[i]), width: bw, height: sy(0) - sy(d.wert[i]), fill: i < 6 ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx(i) - bw - 2, x2: cx(i) + bw + 2, y1: sy(d.vj[i]), y2: sy(d.vj[i]), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx(i), y: Math.min(sy(d.wert[i]), sy(d.plan[i]), sy(d.vj[i])) - 4, "text-anchor": "middle" }, g, zahl(d.wert[i] / 1000, 1));
      sv("circle", { cx: cx(i), cy: ry(d.reich[i]), r: 3, fill: i < 6 ? "var(--ac)" : "var(--fc)" }, g);
      if (i === 0 || i === 5 || i === 11) sv("text", { x: cx(i), y: ry(d.reich[i]) - 7, "text-anchor": "middle" }, g, zahl(d.reich[i], 0));
      sv("text", { x: cx(i), y: hoehe - 4, "text-anchor": "middle" }, g, MON[i]);
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i < 6 ? "Ist" : "Forecast"})`, `Bestandswert ${zahl(d.wert[i], 0)} Tsd. € · Plan ${zahl(d.plan[i], 0)} · Vorjahr ${zahl(d.vj[i], 0)}`,
        `Zugang ${zahl(d.zug[i], 0)} Stück · Abgang ${zahl(d.abg[i], 0)} Stück`, `Reichweite ${zahl(d.reich[i], 1)} Tage (Herstellkosten des Folgemonats)`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: links, x2: links + PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    sv("polyline", { points: d.reich.slice(0, 6).map((v, i) => `${cx(i)},${ry(v)}`).join(" "), fill: "none", stroke: "var(--ac)", "stroke-width": 2 }, svg);
    sv("polyline", { points: d.reich.slice(5).map((v, i) => `${cx(i + 5)},${ry(v)}`).join(" "), fill: "none", stroke: "var(--fc)", "stroke-width": 2 }, svg);
  }
  function botschaftVl(d, f) {
    if (S.auswahl && S.auswahl.typ === "monat") { const i = S.auswahl.key; return passt([`${RAHMEN.monat(i)}: ${zahl(d.wert[i] / 1000, 1)} Mio. € Bestand, Reichweite ${zahl(d.reich[i], 0)} Tage`], WL); }
    const r = d.wert[5] / d.plan[5] - 1;
    return passt([`Bestand Juni ${delta(r * 100, 1, NBSP + "%")} über Plan, Reichweite von ${zahl(d.reich[0], 0)} auf ${zahl(d.reich[5], 0)} Tage – ${d.wert[11] < d.wert[5] ? "Forecast baut bis Dezember ab" : "Forecast steigt weiter"}`,
                  `Bestand Juni ${delta(r * 100, 1, NBSP + "%")} zum Plan, Reichweite ${zahl(d.reich[5], 0)} Tage`], WL);
  }

  /* ---------- Kompakte Bullet-Charts ---------- */
  function kennzahlen(f) {
    const i = kenn(f.arts, "ist", H1, TAGE_H1), p = kenn(f.arts, "plan", PL, TAGE_H1), v = kenn(f.arts, "ist", VJ, TAGE_VJ);
    const rel = (a, b) => (b ? delta((a - b) / Math.abs(b) * 100, 1, NBSP + "%") : "–");
    return { i, p, v, zeilen: [
      { key: "kbk", label: "Kapitalbindungskosten", ist: i.kbk, plan: p.kbk, vj: v.kbk, fmt: x => zahl(x, 0) + NBSP + "T€", richtung: -1,
        hinweis: `Ø Bestandswert ${zahl(i.wert, 0)} Tsd. € × ${zahl(ZINS * 100, 0)} % p. a. × 6/12` },
      { key: "dauer", label: "Lagerdauer", ist: i.dauer, plan: p.dauer, vj: v.dauer, fmt: x => zahl(x, 1) + NBSP + "Tage", richtung: -1,
        hinweis: `Ø Bestandswert / Herstellkosten des Absatzes (${zahl(i.hk, 0)} Tsd. €) × ${TAGE_H1} Tage` },
      { key: "wertEnde", label: "Bestandswert 30.06.", ist: i.wertEnde, plan: p.wertEnde, vj: v.wertEnde, fmt: x => zahl(x, 0) + NBSP + "T€", richtung: -1,
        hinweis: `${zahl(i.bestandEnde, 0)} Stück zu variablen Herstellkosten` } ].map(z => ({ ...z, dfmt: rel })) };
  }
  function kzDiagramm(ziel, breite, hoehe, zl, f) {
    const rh = Math.floor(hoehe / zl.length), svg = sv("svg", { width: breite, height: rh * zl.length, role: "img", "aria-label": "Kennzahlen Bestand" }, ziel);
    zl.forEach((z, j) => {
      const y = j * rh, blass = S.auswahl && S.auswahl.typ === "kz" && S.auswahl.key !== z.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "bu-" + z.key }, svg);
      const d = (z.ist - z.plan) / Math.abs(z.plan) * 100, kl = DK.wirkung(d, z.richtung, 1);
      sv("text", { x: 0, y: y + 14, style: "font-weight:bold" }, g, z.label);
      sv("text", { x: breite - 76, y: y + 14, "text-anchor": "end", style: "font-weight:bold" }, g, z.fmt(z.ist));
      sv("text", { x: breite, y: y + 14, "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, z.dfmt(z.ist, z.plan));
      const max = Math.max(z.ist, z.plan, z.vj) * 1.1, sx = v => v / max * breite, yb = y + 34;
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
    return passt([`Kapitalbindung ${zahl(z.kbk.ist - z.kbk.plan, 0)} Tsd. € über Plan`, `Kapitalbindung ${z.kbk.dfmt(z.kbk.ist, z.kbk.plan)} zum Plan`], WR);
  }

  /* ---------- Matrix ---------- */
  const st = v => zahl(v, 0);
  const SP = [
    { key: "label", titel: S.pg === "alle" ? "Produktgruppe" : "Artikel" },
    { key: "bestand", titel: "Bestand", breite: 82, fmt: st },
    { key: "wert", titel: "Wert T€", breite: 70, fmt: st },
    { key: "dauer", titel: "Lagerdauer", breite: 84, fmt: v => zahl(v, 1), id: "sp-dauer" },
    { key: "reserv", titel: "Reserviert", breite: 82, fmt: st },
    { key: "verf", titel: "Verfügbar", breite: 82, fmt: st },
    { key: "mind", titel: "Mindest", breite: 74, fmt: st },
    { key: "hoechst", titel: "Höchst", breite: 74, fmt: st },
    { key: "luecke", titel: "Verfügbar − Mindest", breite: 146, typ: "delta", richtung: 1, nk: 0, textBreite: 70, id: "sp-luecke" },
    { key: "fa", titel: "FA", breite: 48, fmt: st },
    { key: "dlz", titel: "Ø DLZ", breite: 58, fmt: v => zahl(v, 1) } ];
  function matrixZeilen() {
    const z = zeilen().map(x => ({ ...x, werte: werte(x.arts) }));
    if (S.sort && S.pg === "alle") {
      const k = S.sort.key;
      z.sort((a, b) => (k === "label" ? a.label.localeCompare(b.label, "de") : (a.werte[k] ?? 0) - (b.werte[k] ?? 0)) * (S.sort.ab ? -1 : 1));
    }
    return z;
  }
  function botschaftMx(z, alle) {
    if (S.auswahl && S.auswahl.typ === "zeile") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label.trim()}: ${st(x.werte.bestand)} Stück, davon ${st(x.werte.reserv)} reserviert; verfügbar ${delta(x.werte.luecke, 0)} Stück zum Mindestbestand, Lagerdauer ${zahl(x.werte.dauer, 1)} Tage`], 992);
    }
    return passt([`${alle.unter} von ${artikel().length} Artikeln haben nach Abzug der Reservierungen weniger als den Mindestbestand verfügbar – trotz Lagerdauer ${zahl(alle.dauer, 1)} statt ${zahl(alle.dauerPlan, 1)} Tagen`,
                  `${alle.unter} von ${artikel().length} Artikeln unter Mindestbestand (verfügbar)`], 992);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${bereichName()} · Stand 30.06.2027` });
    const f = fokus(), d = verlauf(f);
    let v = DK.visual(bVl, { titel: "Fertigwarenbestand und Reichweite 2027", einheit: "Monatsende", botschaft: botschaftVl(d, f) });
    verlaufDiagramm(v.flaeche, v.breite, v.hoehe, d);
    const k = kennzahlen(f);
    v = DK.visual(bKz, { titel: "Kapitalbindung", einheit: "Januar–Juni, ΔPL", botschaft: botschaftKz(k) });
    kzDiagramm(v.flaeche, v.breite, v.hoehe, k.zeilen, f);
    const z = matrixZeilen(), alle = werte(artikel());
    SP[0].titel = S.pg === "alle" ? "Produktgruppe" : "Artikel";
    v = DK.visual(bMx, { titel: "Bestände am 30.06.2027" + (S.pg === "alle" ? " nach Produktgruppen" : " – " + PG[+S.pg]), einheit: "Stück, Lagerdauer und DLZ in Tagen", botschaft: botschaftMx(z, alle) });
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 18,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })), { key: "summe", label: "Summe", werte: alle, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : null, onClick: key => waehlen("zeile", key),
      sortierung: S.pg === "alle" ? S.sort : null,
      onSort: S.pg === "alle" ? key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); } : null,
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte; return [`${x.label.trim()} – ${y.info}`,
        `Bestand ${st(w.bestand)} Stück = ${st(w.wert)} Tsd. € · Lagerdauer ${zahl(w.dauer, 1)} Tage (Plan ${zahl(w.dauerPlan, 1)}) · Reichweite ${zahl(w.reichweite, 0)} Tage`,
        `Reserviert ${st(w.reserv)} (Kundenaufträge bis 14.07.) → verfügbar ${st(w.verf)} Stück; Mindestbestand ${st(w.mind)}, Höchstbestand ${st(w.hoechst)}`,
        `${st(w.fa)} Fertigungsaufträge Januar–Juni, Ø Durchlaufzeit ${w.dlz == null ? "–" : zahl(w.dlz, 1) + " Tage"}`, "Klick filtert Diagramm und Kennzahlen"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-verlauf", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Hoher Bestand, trotzdem knapp",
        text: "Die Botschaften verbinden die Befunde: Der Bestand liegt über Plan und bindet Kapital, nach Abzug der Reservierungen sind dennoch viele Artikel unter dem Mindestbestand. Das Original nannte nur „Kapitalbindungskosten“ ohne Wert." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Plan als Rahmen, Forecast grau",
        text: "Endbestand Ist anthrazit, Forecast grau, Plan als Rahmen, Vorjahr als Strich; die Lücke zum Mindestbestand ist rot, ein Polster blaugrün. Im Original waren Zugang blau, Abgang orange, Plan schwarz umrandet und die Lagerumschlagshäufigkeit rot-gelb-grün eingefärbt." },
      { nr: 3, ziel: "vl-l2", anker: "links", versatz: [62, -24], regel: "EXPRESS – Passende Darstellung", titel: "Bestand und Reichweite getrennt",
        text: "Der Bestandswert steht als Säule, die Reichweite in Tagen als eigene Linie darunter auf derselben Zeitachse. Im Original teilten sich Zugang, Abgang (negativ), Endbestand, Wareneinsatz und Reichweite zwei Achsen in einem Diagramm." },
      { nr: 4, ziel: "sp-luecke", anker: "links", versatz: [110, 22], regel: "EXPRESS – Passende Darstellung", titel: "Lücke zum Mindestbestand als Balken",
        text: "Verfügbarer Bestand minus Mindestbestand steht als Abweichungsbalken: rot, wo nach Abzug der Reservierungen weniger als der Mindestbestand bleibt. Im Original zeigten kleine grüne Kästchen nur, ob Mindest- und Höchstbestand gepflegt waren." },
      { nr: 5, ziel: "bu-dauer", anker: "links", versatz: [120, 0], regel: "CHECK – Visuelle Integrität", titel: "Wertbasierte Lagerdauer",
        text: "Die Lagerdauer rechnet Ø Bestandswert / Herstellkosten des Absatzes × Tage – so lassen sich Scharniere und Hubmodule addieren. Das Original summierte Stückzahlen und Euro in einer Zeile und nannte 69,1 Tage Reichweite bei 26 Tagen Lagerdauer." },
      { nr: 6, ziel: "bu-kbk", anker: "links", versatz: [212, 0], regel: "CONDENSE – Informationsdichte", titel: "Drei Kennzahlen statt eines Balkens",
        text: "Kapitalbindungskosten, Lagerdauer und Bestandswert stehen als kompakte Bullet-Charts mit Plan und Vorjahr. Im Original gab es nur einen Balken ohne Wert mit Achse in Euro." },
      { nr: 7, ziel: "filter", versatz: [-120, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Lager › Produktgruppe › Artikel",
        text: "Die zweite Tabelle des Originals (Lagerorte) ist zum Datenschnitt Lager geworden; die Matrix zeigt Produktgruppen und über den Datenschnitt Artikelgruppen und Artikel." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Doppelachse und Kästchen",
        text: "Zweite Y-Achse, Legende, Gitternetz, Füllstandskästchen, Spalten mit doppelter Aussage (Ø Lagerbestand, Lagerumschlag neben Lagerdauer) und der Stempel entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Bestand (Szenario, Artikel, Monat, Bestand, Bestandswert, Zugang, Abgang, HK des Abgangs) wie in der CSV-Datei, Dimension Artikel (Lager, Produktgruppe, Artikelgruppe, Mindest-, Höchstbestand, Reservierung).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-120, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Lager, Datenschnitt (Dropdown) Produktgruppe", felder: "Lager; Produktgruppe" },
      { id: "B", ziel: "v-verlauf", versatz: [0, 0], titel: "Bestand und Reichweite", visual: "Gruppiertes Säulendiagramm über Liniendiagramm (gleiche X-Achse)",
        felder: "Oben: X Monat, Werte Plan- und Ist/Forecast-Bestandswert, Vorjahr als Linie nur mit Markierungen; unten: Reichweite in Tagen", format: "Plan weiß mit Rahmen, Ist #3A3F44, Forecast #8F8F8F" },
      { id: "C", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Kapitalbindung", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9), Ist (#3A3F44), Plan als Fehlerbalken", hinweis: "Kapitalbindungskosten = AVERAGEX(Monate, [Bestandswert]) × 8 % × 6/12; Lagerdauer = DIVIDE([Ø Bestandswert], [HK Absatz]) × Tage." },
      { id: "D", ziel: "v-matrix", versatz: [0, 0], titel: "Bestände", visual: "Matrix",
        felder: "Zeilen: Produktgruppe, Artikelgruppe, Artikel; Werte: Bestand, Wert, Lagerdauer, Reserviert, Verfügbar, Mindest, Höchst, Verfügbar − Mindest, FA, Ø DLZ",
        format: "Verfügbar − Mindest: Datenbalken mit Achse, negativ #C62828, positiv #00806B" },
    ],
    theme: DK.thema(),
    csv: { name: "bestandsmanagement_daten.csv", text: () => {
      const z = ["Szenario;Lager;Produktgruppe;Artikelgruppe;Artikel;Bezeichnung;Jahr;Monat;Bestand_Stk;Bestandswert_TEUR;Zugang_Stk;Abgang_Stk;HK_Abgang_TEUR;Mindestbestand_Stk;Hoechstbestand_Stk;Reserviert_Stk"];
      const f = v => String(v).replace(".", ",");
      ART.forEach(a => [["ist", 24], ["plan", 36]].forEach(([sz, m0]) => a[sz].bestand.forEach((_, i) => { const m = m0 + i;
        z.push([sz === "plan" ? "Plan" : m <= 41 ? "Ist" : "Forecast", LAGER[a.werk], PG[a.pg], AG[a.ag].name, a.id, a.name, 2024 + Math.floor(m / 12), m % 12 + 1,
          a[sz].bestand[i], f(a[sz].wert[i]), a[sz].zugang[i], a[sz].abgang[i], f(a[sz].hk_abgang[i]), a.mind, a.hoechst, a.reserv].join(";")); })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const f = fokus(), d = verlauf(f), k = kennzahlen(f), z = matrixZeilen();
      return [
        { titel: `Bestandswert und Reichweite 2027 – ${f.name}`, kopf: ["Monat", "Ist/FC T€", "Plan T€", "Vorjahr T€", "Reichweite Tage"], zeilen: MON.map((m, i) => [m + (i < 6 ? "" : " (FC)"), st(d.wert[i]), st(d.plan[i]), st(d.vj[i]), zahl(d.reich[i], 1)]) },
        { titel: "Kapitalbindung Januar–Juni 2027", kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"], zeilen: k.zeilen.map(x => [x.label, x.fmt(x.ist), x.fmt(x.plan), x.fmt(x.vj)]) },
        { titel: "Bestände am 30.06.2027 (Stück)", kopf: ["Zeile", "Bestand", "Wert T€", "Lagerdauer", "Reserviert", "Verfügbar", "Mindest", "Höchst", "Verf. − Mindest", "FA", "Ø DLZ"],
          zeilen: z.map(x => { const w = x.werte; return [x.label.trim(), st(w.bestand), st(w.wert), zahl(w.dauer, 1), st(w.reserv), st(w.verf), st(w.mind), st(w.hoechst), delta(w.luecke, 0), st(w.fa), w.dlz == null ? "–" : zahl(w.dlz, 1)]; }) },
      ];
    },
  });
  zeichnen();
})();
