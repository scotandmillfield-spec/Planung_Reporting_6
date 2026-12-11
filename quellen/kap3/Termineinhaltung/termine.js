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
/* Abb. 3.135 „Termineinhaltung“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Termintreue der Fertigungsaufträge: oben links Termintreue, Ø Terminverzug, Ø Δ Fertigungszeit und Ø Δ
   Übergangszeit als Bullet-Charts (Ist, Ziel, Vorjahr), oben rechts die Termintreue je Monat und die Verteilung des
   Verzugs, unten die verspäteten Aufträge mit Terminen und Zeiten.
   Daten: termine.json aus daten_termine.py (Fertigungsaufträge des Bereichsmoduls Produktion). Datenschnitte Werk,
   Kostenstelle, Zeitraum. Klick auf Monat, Verzugsklasse oder Auftrag hebt hervor, Esc hebt auf; Liste sortierbar. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const KST = DATA.kst.map((k, i) => ({ ...k, i })).filter((k, i) => DATA.agg.some(z => z[1] === i));
  const WERKE = DATA.werke, ZIEL = DATA.ziel, BINS = DATA.bins, ART = DATA.artikel;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { werk: "alle", kst: "alle", zeit: "h1", auswahl: null, sort: { key: "verzug", ab: true } };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 1) => zahl(v * 100, nk) + NBSP + "%";
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  const datum = t => { const d = new Date(2024, 0, 1 + t); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.`; };

  /* ---------- Daten (Monatsindex 0 = Januar 2026) ---------- */
  const kstListe = () => KST.filter(k => (S.werk === "alle" || k.werk === +S.werk) && (S.kst === "alle" || k.i === +S.kst)).map(k => k.i);
  const auswahlName = () => (S.kst !== "alle" ? `${DATA.kst[+S.kst].id} ${DATA.kst[+S.kst].name}` : S.werk === "alle" ? "Alle Fertigungsaufträge" : WERKE[+S.werk]);
  const zeitName = () => (S.zeit === "h1" ? "Januar–Juni 2027" : "Juni 2027");
  const idx = () => (S.zeit === "h1" ? { ist: [12, 13, 14, 15, 16, 17], vj: [0, 1, 2, 3, 4, 5] } : { ist: [17], vj: [5] });
  function agg(ms, ks = kstListe()) {
    const o = { n: 0, ok: 0, fertig: 0, verzug: 0, dfz: 0, duz: 0, offen: 0, bins: BINS.map(() => 0) };
    DATA.agg.forEach(z => { if (ms.includes(z[0]) && ks.includes(z[1])) {
      o.n += z[2]; o.ok += z[3]; o.fertig += z[4]; o.verzug += z[5]; o.dfz += z[6]; o.duz += z[7]; o.offen += z[8]; z[9].forEach((b, j) => { o.bins[j] += b; }); } });
    o.tt = o.n ? o.ok / o.n : 0; o.v = o.fertig ? o.verzug / o.fertig : 0; o.fz = o.fertig ? o.dfz / o.fertig : 0; o.uz = o.fertig ? o.duz / o.fertig : 0;
    return o;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Alle Fertigungsaufträge · Januar–Juni 2027" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.kst !== "alle" && w !== "alle" && DATA.kst[+S.kst].werk !== +w) S.kst = "alle"; S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const ko = KST.filter(k => S.werk === "alle" || k.werk === +S.werk).map(k => [String(k.i), `${k.id} ${k.name}`]);
    DK.schnitt(L.filter, "Kostenstelle", "dropdown", { optionen: [["alle", "Alle Kostenstellen"], ...ko], wert: S.kst, breite: 270,
      onChange: w => { S.kst = w; S.auswahl = null; zeichnen(); } });
    DK.schnitt(L.filter, "Plantermin", "knoepfe", { optionen: [["m6", "Juni 2027"], ["h1", "Januar–Juni 2027"]], wert: S.zeit,
      onChange: w => { S.zeit = w; S.auswahl = null; zeichnen(); } });
  }
  filterZeichnen();
  const WL = 400, WR = 992 - WL - 24, WM = Math.floor((WR - 24) * 0.46), WV = WR - 24 - WM;
  const bKz = DK.box("v-kennzahlen", 16, 130, WL, 248);
  const bMo = DK.box("v-monate", 16 + WL + 24, 130, WM, 248);
  const bVt = DK.box("v-verteilung", 16 + WL + 24 + WM + 24, 130, WV, 248);
  DK.haarlinie(386);
  const bLi = DK.box("v-liste", 16, 394, 992, 248);

  /* ---------- Kennzahlen (kompakte Bullet-Charts, Ziel als Strich) ---------- */
  function kennzahlen() {
    const ix = idx(), i = agg(ix.ist), v = agg(ix.vj);
    const tage = x => zahl(x, 1) + NBSP + "Tage", dt = (a, b) => delta(a - b, 1, NBSP + "T.");
    return { i, v, zeilen: [
      { key: "tt", label: "Termintreue", ist: i.tt, ziel: ZIEL, vj: v.tt, fmt: x => pc(x), dfmt: (a, b) => delta((a - b) * 100, 1, NBSP + "%-P."), d: (i.tt - ZIEL) * 100, richtung: 1, max: 1,
        hinweis: `${zahl(i.ok, 0)} von ${zahl(i.n, 0)} Aufträgen bis zum Plantermin fertig; ${zahl(i.offen, 0)} ohne Rückmeldung` },
      { key: "v", label: "Ø Terminverzug", ist: i.v, ziel: 0, vj: v.v, fmt: tage, dfmt: dt, d: i.v, richtung: -1, hinweis: "Isttermin − Plantermin der rückgemeldeten Aufträge" },
      { key: "fz", label: "Ø Δ Fertigungszeit", ist: i.fz, ziel: 0, vj: v.fz, fmt: tage, dfmt: dt, d: i.fz, richtung: -1, hinweis: "Ist- − Plan-Fertigungszeit (Störungen, Leistungsgrad)" },
      { key: "uz", label: "Ø Δ Übergangszeit", ist: i.uz, ziel: 0, vj: v.uz, fmt: tage, dfmt: dt, d: i.uz, richtung: -1, hinweis: "Ist- − Plan-Warte- und Transportzeit zwischen den Arbeitsgängen" } ] };
  }
  function kzDiagramm(ziel, breite, hoehe, zl) {
    const rh = Math.floor(hoehe / zl.length), svg = sv("svg", { width: breite, height: rh * zl.length, role: "img", "aria-label": "Kennzahlen Termineinhaltung" }, ziel);
    const tMax = Math.max(...zl.slice(1).flatMap(z => [z.ist, z.vj]), 0.5) * 1.15;
    zl.forEach((z, j) => {
      const y = j * rh, blass = S.auswahl && S.auswahl.typ === "kz" && S.auswahl.key !== z.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "bu-" + z.key }, svg);
      const kl = DK.wirkung(z.d, z.richtung, 1);
      sv("text", { x: 0, y: y + 13, style: "font-weight:bold" }, g, z.label);
      sv("text", { x: breite - 80, y: y + 13, "text-anchor": "end", style: "font-weight:bold" }, g, z.fmt(z.ist));
      sv("text", { x: breite, y: y + 13, "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, z.dfmt(z.ist, z.ziel));
      const max = z.max || tMax, sx = v => Math.max(0, Math.min(v, max)) / max * breite, yb = y + 32;
      sv("rect", { x: 0, y: yb - 7, width: sx(z.vj), height: 14, fill: FARBE.vj }, g);
      sv("rect", { x: 0, y: yb - 3, width: Math.max(1, sx(z.ist)), height: 6, fill: FARBE.ist }, g);
      sv("line", { x1: sx(z.ziel) + (z.ziel ? 0 : 1.5), x2: sx(z.ziel) + (z.ziel ? 0 : 1.5), y1: yb - 10, y2: yb + 10, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("kz", z.key));
      RAHMEN.tooltip(hit, () => [`${z.label} – ${auswahlName()}`, `Ist ${z.fmt(z.ist)} · Ziel ${z.fmt(z.ziel)} · Vorjahr ${z.fmt(z.vj)}`, z.hinweis, "Klick hebt hervor"]);
    });
  }
  function botschaftKz(k) {
    if (S.auswahl && S.auswahl.typ === "kz") { const z = k.zeilen.find(x => x.key === S.auswahl.key); return passt([`${z.label} ${z.fmt(z.ist)}, Vorjahr ${z.fmt(z.vj)}`], WL); }
    return passt([`Termintreue ${pc(k.i.tt)} statt ${pc(ZIEL)} – Vorjahr ${pc(k.v.tt)}`, `Termintreue ${pc(k.i.tt)} (Ziel ${pc(ZIEL, 0)})`], WL);
  }

  /* ---------- Termintreue je Monat (Ist 2027, Vorjahr als Strich, Ziel als Linie) ---------- */
  function monate() {
    return MON.slice(0, 6).map((m, i) => ({ i, m, ist: agg([12 + i]), vj: agg([i]) }));
  }
  function monatsDiagramm(ziel, breite, hoehe, r) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Termintreue je Monat" }, ziel);
    const oben = 18, unten = 20, PH = hoehe - oben - unten, slot = breite / 6, bw = Math.min(18, slot * 0.45), sy = v => oben + PH - v * PH;
    const gS = sv("g", { id: "mo-saeulen" }, svg);
    r.forEach(x => {
      const cx = slot * x.i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== x.i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw / 2, y: sy(x.ist.tt), width: bw, height: sy(0) - sy(x.ist.tt), fill: FARBE.ist }, g);
      sv("line", { x1: cx - bw / 2 - 3, x2: cx + bw / 2 + 3, y1: sy(x.vj.tt), y2: sy(x.vj.tt), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx, y: sy(x.ist.tt) - 5, "text-anchor": "middle" }, g, zahl(x.ist.tt * 100, 0));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, x.m);
      const hit = sv("rect", { x: slot * x.i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", x.i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(x.i)} 2027 – Plantermin im Monat`, `Termintreue ${pc(x.ist.tt)} (${zahl(x.ist.ok, 0)} von ${zahl(x.ist.n, 0)}) · Vorjahr ${pc(x.vj.tt)}`,
        `Ø Verzug ${zahl(x.ist.v, 1)} Tage · Ø Δ Fertigungszeit ${zahl(x.ist.fz, 1)} · Ø Δ Übergangszeit ${zahl(x.ist.uz, 1)}`, "Klick hebt den Monat hervor"]);
    });
    const g = sv("g", { id: "mo-ziel" }, svg);
    sv("line", { x1: 0, x2: breite, y1: sy(ZIEL), y2: sy(ZIEL), stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, g);
    sv("text", { x: breite, y: sy(ZIEL) - 5, "text-anchor": "end", class: "muted" }, g, "Ziel " + pc(ZIEL, 0));
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Verteilung des Verzugs ---------- */
  function verteilung(k) {
    const lab = b => (b < 0 ? "verfrüht" : b === 0 ? "pünktlich" : b === 6 ? "6+ Tage" : b + (b === 1 ? " Tag" : " Tage"));
    return [...BINS.map((b, j) => ({ key: "b" + j, label: lab(b), wert: k.i.bins[j], farbe: b <= 0 ? FARBE.ist : undefined, b })),
            { key: "offen", label: "überfällig", wert: k.i.offen, b: 99 }];
  }

  /* ---------- Auftragsliste ---------- */
  const SP = [
    { key: "label", titel: "Auftrag" },
    { key: "artikel", titel: "Artikel", breite: 200, typ: "text" },
    { key: "status", titel: "Status", breite: 80, typ: "text" },
    { key: "menge", titel: "Menge", breite: 70, fmt: v => zahl(v, 0) },
    { key: "start", titel: "Start", breite: 62, typ: "text" },
    { key: "plan", titel: "Plantermin", breite: 86, typ: "text", id: "sp-plan" },
    { key: "ist", titel: "Isttermin", breite: 78, typ: "text" },
    { key: "dlz", titel: "DLZ", breite: 48, fmt: v => zahl(v, 0) },
    { key: "verzug", titel: "Verzug", breite: 100, typ: "delta", richtung: -1, nk: 0, id: "sp-verzug" },
    { key: "dfz", titel: "Δ FZ", breite: 54, fmt: v => delta(v, 0) },
    { key: "duz", titel: "Δ ÜZ", breite: 54, fmt: v => delta(v, 0) } ];
  function listenZeilen() {
    const ks = kstListe(), ms = idx().ist.map(m => m - 12);
    let z = DATA.liste.filter(r => ks.includes(r[3]) && ms.includes(r[12] - 12)).map(r => {
      const [nr, a, menge, k, start, wunsch, plan, ist, fzp, fzi, uzp, uzi, m, status] = r;
      return { key: nr, label: nr, r, werte: { artikel: ART[a][1], status: ist == null ? "überfällig" : status, menge, start: datum(start), plan: datum(plan), ist: ist == null ? "–" : datum(ist),
        dlz: ist == null ? null : ist - start, verzug: ist == null ? DATA.stichtag - plan : ist - plan, dfz: fzi == null ? null : fzi - fzp, duz: uzi == null ? null : uzi - uzp,
        wunsch: datum(wunsch), planDlz: fzp + uzp, startTag: start, planTag: plan, kst: DATA.kst[k] } };
    });
    const k = S.sort ? S.sort.key : "verzug";
    const wert = x => (k === "label" ? x.label : k === "plan" ? x.werte.planTag : k === "start" ? x.werte.startTag : x.werte[k] ?? 99);
    z.sort((a, b) => ((typeof wert(a) === "string" ? wert(a).localeCompare(wert(b), "de") : wert(a) - wert(b)) * (S.sort && !S.sort.ab ? 1 : -1)) ||
                     (b.werte.planTag - a.werte.planTag));                    // bei Gleichstand die jüngsten Plantermine zuerst
    return z;
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${auswahlName()} · Plantermin ${zeitName()}` });
    const k = kennzahlen();
    let v = DK.visual(bKz, { titel: "Termineinhaltung", einheit: "Ist, Ziel, Vorjahr", botschaft: botschaftKz(k) });
    kzDiagramm(v.flaeche, v.breite, v.hoehe, k.zeilen);
    const r = monate();
    const mo = S.auswahl && S.auswahl.typ === "monat" ? r[S.auswahl.key] : null;
    v = DK.visual(bMo, { titel: "Termintreue 2027", einheit: "%", botschaft: mo ? passt([`${mo.m}: ${pc(mo.ist.tt, 0)} (Vorjahr ${pc(mo.vj.tt, 0)})`], WM)
      : passt([`${pc(r[0].ist.tt, 0)} im Januar, ${pc(r[5].ist.tt, 0)} im Juni`, `Juni ${pc(r[5].ist.tt, 0)}`], WM) });
    monatsDiagramm(v.flaeche, v.breite, v.hoehe, r);
    const vt = verteilung(k), spaet = vt.filter(x => x.b >= 3 && x.b !== 99).reduce((s, x) => s + x.wert, 0);
    const sel = S.auswahl && S.auswahl.typ === "bin" ? vt.find(x => x.key === S.auswahl.key) : null;
    v = DK.visual(bVt, { titel: "Verzug", einheit: "Anzahl Aufträge", botschaft: sel ? passt([`${sel.label}: ${zahl(sel.wert, 0)} Aufträge (${pc(sel.wert / k.i.n, 0)})`], WV)
      : passt([`${pc(spaet / k.i.n, 0)} mindestens 3 Tage zu spät`, `${zahl(spaet, 0)} ≥ 3 Tage`], WV) });
    DK.balken(v.flaeche, { breite: v.breite, hoehe: v.hoehe - 2, zeilen: vt, fmt: x => zahl(x, 0), aria: "Verteilung des Verzugs",
      auswahl: sel ? sel.key : null, onClick: key => waehlen("bin", key),
      tooltip: x => [x.label, `${zahl(x.wert, 0)} Aufträge = ${pc(x.wert / (k.i.n || 1))}`, x.b === 99 ? "Plantermin überschritten, noch nicht rückgemeldet" : "Isttermin − Plantermin", "Klick hebt hervor"] });
    const z = listenZeilen(), anzahl = z.length;
    v = DK.visual(bLi, { titel: "Verspätete Fertigungsaufträge", einheit: `ab 2 Tagen Verzug oder überfällig (Verzug bis Stichtag), Tage`,
      botschaft: S.auswahl && S.auswahl.typ === "auftrag" ? (x => x ? passt([`${x.label} (${x.werte.artikel}): Verzug ${x.werte.verzug == null ? "offen" : delta(x.werte.verzug, 0) + " Tage"}, davon Fertigung ${x.werte.dfz == null ? "–" : delta(x.werte.dfz, 0)}, Übergang ${x.werte.duz == null ? "–" : delta(x.werte.duz, 0)} Tage`], 992) : "")(z.find(y => y.key === S.auswahl.key))
        : passt([`${zahl(anzahl, 0)} von ${zahl(k.i.n, 0)} Aufträgen mindestens 2 Tage zu spät oder überfällig; Ursache überwiegend die Fertigungszeit (Ø ${delta(k.i.fz, 1)} Tage gegenüber ${delta(k.i.uz, 1)} Tagen Übergang)`], 992) });
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 18, zeilen: z.slice(0, 10).map(x => ({ key: x.key, label: x.label, werte: x.werte })),
      auswahl: S.auswahl && S.auswahl.typ === "auftrag" ? S.auswahl.key : null, onClick: key => waehlen("auftrag", key),
      sortierung: S.sort, onSort: key => { S.sort = S.sort && S.sort.key === key ? (S.sort.ab ? null : { key, ab: true }) : { key, ab: false }; zeichnen(); },
      tooltip: x => { const w = x.werte; return [`${x.label} – ${w.artikel}, Kostenstelle ${w.kst.id} ${w.kst.name}`,
        `Start ${w.start} · Wunschtermin ${w.wunsch} · Plantermin ${w.plan} · Isttermin ${w.ist}`,
        `Durchlaufzeit Plan ${w.planDlz} Tage, Ist ${w.dlz == null ? "–" : w.dlz + " Tage"}; Δ Fertigungszeit ${w.dfz == null ? "–" : delta(w.dfz, 0)}, Δ Übergangszeit ${w.duz == null ? "–" : delta(w.duz, 0)} Tage`,
        `${zahl(w.menge, 0)} Stück · Status ${w.status}` + (w.ist === "–" ? " (Verzug bis Stichtag 30.06.)" : ""), "Klick hebt hervor"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Termintreue mit Ursache",
        text: "Die Botschaften nennen die Termintreue gegenüber Ziel und Vorjahr, den Verlauf von Januar bis Juni, den Anteil stark verspäteter Aufträge und die Ursache (Fertigungs- statt Übergangszeit). Das Original zeigte die Kennzahlen in Rot, Orange und Grün ohne Aussage." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Verzug ist ungünstig",
        text: "Verzug und verlängerte Zeiten sind rot, Ist anthrazit, Vorjahr hellgrau, Ziel als Strich bzw. gestrichelte Linie. Im Original lagen gelbe Linien über den Balken, die Ziele waren blaue Striche unbekannter Bedeutung." },
      { nr: 3, ziel: "bu-v", anker: "links", versatz: [200, 0], regel: "EXPRESS – Passende Darstellung", titel: "Vier Kennzahlen, eine Skala",
        text: "Verzug, Δ Fertigungszeit und Δ Übergangszeit teilen eine Tagesskala ab null, so wird sichtbar, welcher Anteil des Verzugs aus der Fertigung kommt. Im Original reichten die Achsen von −2 bis +2 Tagen mit negativen Balken für Vorjahreswerte." },
      { nr: 4, ziel: "v-verteilung", versatz: [0, 0], regel: "EXPRESS – Passende Darstellung", titel: "Verteilung statt Durchschnitt",
        text: "Die Balken zeigen, wie viele Aufträge pünktlich, verfrüht oder um 1 bis 6+ Tage verspätet fertig wurden und wie viele überfällig sind – der Durchschnitt allein verdeckt die Ausreißer. Im Original fehlte diese Sicht." },
      { nr: 5, ziel: "mo-ziel", anker: "links", versatz: [60, -2], regel: "CHECK – Visuelle Integrität", titel: "Termintreue aus Einzelaufträgen",
        text: "Alle Werte rechnen sich aus den Fertigungsaufträgen des Cockpit-Modells: Termintreue = termintreue Aufträge / Aufträge mit Plantermin im Zeitraum, nicht rückgemeldete gelten als verspätet. 35,0 % stimmen mit dem Start-Cockpit überein. Im Original passten 35 % nicht zur Liste, in der fast alle Aufträge termintreu waren." },
      { nr: 6, ziel: "v-liste", versatz: [0, 0], regel: "CONDENSE – Informationsdichte", titel: "Nur die Ausnahmen",
        text: "Die Liste zeigt die zehn am stärksten verspäteten Aufträge des Filters statt der ersten zwanzig Aufträge; Wunschtermin und Plan-Durchlaufzeit stehen im Tooltip, Warte- und Transportzeit sind zur Übergangszeit zusammengefasst. Ein Klick auf einen Spaltenkopf sortiert neu." },
      { nr: 7, ziel: "filter", versatz: [-180, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Werk, Kostenstelle, Plantermin",
        text: "Die Datenschnitte filtern nach Werk, Kostenstelle des Hauptarbeitsgangs und Monat des Plantermins. Filter wie Anlagennummer, Produkt, Auftragsstatus und Auftragstyp entfallen; der Status steht in der Liste." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gelb und Stempel",
        text: "Gelbe Linien, Achsenbeschriftungen von −2,0 bis 2,0, farbige Rahmen in den Zellen und der Stempel entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Fertigungsaufträge (Auftrag, Artikel, Kostenstelle, Menge, Start, Wunsch-, Plan-, Isttermin, Fertigungs- und Übergangszeit Plan/Ist, Status); die CSV enthält die Monatsaggregate je Kostenstelle.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-180, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Werk und Plantermin, Datenschnitt (Dropdown) Kostenstelle", felder: "Werk; Kostenstelle; Monat des Plantermins" },
      { id: "B", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Kennzahlen", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44), Ziel als Fehlerbalken", hinweis: "Termintreue = DIVIDE(COUNTROWS(FILTER(Aufträge, [Isttermin] <= [Plantermin])), COUNTROWS(Aufträge))." },
      { id: "C", ziel: "v-monate", versatz: [0, 0], titel: "Termintreue je Monat", visual: "Säulendiagramm mit konstanter Linie", felder: "X: Monat des Plantermins; Wert: Termintreue; Vorjahr als Linie nur mit Markierungen", format: "Ziel 90 % als konstante Linie gestrichelt" },
      { id: "D", ziel: "v-verteilung", versatz: [0, 0], titel: "Verteilung des Verzugs", visual: "Gruppiertes Balkendiagramm", felder: "Y: Verzugsklasse (berechnete Spalte); X: Anzahl Aufträge" },
      { id: "E", ziel: "v-liste", versatz: [-40, 0], titel: "Verspätete Aufträge", visual: "Tabelle mit Filter „Top N“ (10 nach Verzug)", felder: "Auftrag, Artikel, Status, Menge, Start, Plantermin, Isttermin, DLZ, Verzug, Δ FZ, Δ ÜZ", format: "Verzug: Datenbalken #C62828" },
    ],
    theme: DK.thema(),
    csv: { name: "termineinhaltung_daten.csv", text: () => {
      const z = ["Jahr;Monat_Plantermin;Kostenstelle;Auftraege;Termintreu;Rueckgemeldet;Summe_Verzug_Tage;Summe_dFertigungszeit_Tage;Summe_dUebergangszeit_Tage;Ohne_Rueckmeldung;" + BINS.map(b => `Verzug_${b}${b === 6 ? "+" : ""}_Tage`).join(";")];
      DATA.agg.forEach(r => z.push([2026 + Math.floor(r[0] / 12), r[0] % 12 + 1, DATA.kst[r[1]].id, ...r.slice(2, 9), ...r[9]].join(";")));
      z.push("");
      z.push("Auftrag;Artikel;Menge;Kostenstelle;Start;Wunschtermin;Plantermin;Isttermin;FZ_Plan;FZ_Ist;UEZ_Plan;UEZ_Ist;Status");
      DATA.liste.forEach(r => z.push([r[0], ART[r[1]][0], r[2], DATA.kst[r[3]].id, datum(r[4]) + "2027", datum(r[5]) + "2027", datum(r[6]) + "2027", r[7] == null ? "" : datum(r[7]) + "2027", r[8], r[9] ?? "", r[10], r[11] ?? "", r[13]].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const k = kennzahlen(), r = monate(), vt = verteilung(k), z = listenZeilen();
      return [
        { titel: `Termineinhaltung ${zeitName()} – ${auswahlName()}`, kopf: ["Kennzahl", "Ist", "Ziel", "Vorjahr"], zeilen: k.zeilen.map(x => [x.label, x.fmt(x.ist), x.fmt(x.ziel), x.fmt(x.vj)]) },
        { titel: "Termintreue je Monat 2027 (%)", kopf: ["Monat", "Aufträge", "Ist", "Vorjahr"], zeilen: r.map(x => [x.m, zahl(x.ist.n, 0), zahl(x.ist.tt * 100, 1), zahl(x.vj.tt * 100, 1)]) },
        { titel: "Verteilung des Verzugs (Anzahl)", kopf: ["Klasse", "Aufträge"], zeilen: vt.map(x => [x.label, zahl(x.wert, 0)]) },
        { titel: `Verspätete Aufträge (${z.length})`, kopf: ["Auftrag", "Artikel", "Status", "Menge", "Start", "Plantermin", "Isttermin", "DLZ", "Verzug", "Δ FZ", "Δ ÜZ"],
          zeilen: z.slice(0, 40).map(x => { const w = x.werte; return [x.label, w.artikel, w.status, zahl(w.menge, 0), w.start, w.plan, w.ist, w.dlz ?? "–", w.verzug ?? "offen", w.dfz ?? "–", w.duz ?? "–"].map(String); }) },
      ];
    },
  });
  zeichnen();
})();
