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
/* Abb. 3.114 „Vertrieb: Auftragsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Auftragseingang und Abgang (Lieferung = Umsatz) je Monat, Auftragsbestand am Monatsende mit Reichweite und darunter
   die Produkthierarchie Produktgruppe › Artikelgruppe › Artikel mit Umsatz, Auftragseingang, Book-to-Bill,
   Auftragsbestand, Ø Umsatz je Monat und Reichweite. Reichweite = Auftragsbestand / Ø Umsatz je Arbeitstag der letzten
   sechs Monate (Arbeitstage statt Monate: der Bestand reicht rund zwei Wochen). Daten: auftraege.json aus
   daten_auftraege.py (Kundenaufträge des Basismodells, Produktgeschäft). Datenschnitt Region. Klick auf eine Zeile
   filtert die Diagramme, das Dreieck klappt auf oder zu, Klick auf einen Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, PG = DATA.pg, AG = DATA.ag, ART = DATA.artikel, Z = DATA.zeilen, AT = DATA.arbeitstage;
  const MV = DATA.mv, MB = DATA.mb, NV = 18, NB = 13, O = MB - MV + 1;            // O = Index von Juli 2026 in den Bewegungen
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const mName = m => `${RAHMEN.monat(m)} ${RAHMEN.jahr(m)}`;
  const S = { region: "alle", auswahl: null, offen: new Set(["pg4"]), sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  el("style", {}, document.head, `
    table.hm { table-layout: fixed; width: auto; }
    table.hm th, table.hm td { padding-left: 6px; padding-right: 6px; overflow: hidden; }
    table.hm td { height: 19px; }
    table.hm td.hm-label { text-align: left; padding-left: 0; text-overflow: ellipsis; }
    table.hm .hm-zu { display: inline-block; width: 14px; cursor: pointer; color: var(--muted); }
    table.hm tr.hm-gesamt td { font-weight: bold; border-bottom: 1px solid #9A9A9A; }
    table.hm tr.hm-e1 td.hm-label { font-weight: bold; }
    table.hm td.dk-dbalken { padding: 0 3px; }`);

  /* ---------- Daten ---------- */
  const leer = () => [new Float64Array(NV), new Float64Array(NV), new Float64Array(NB)];
  const plus = (a, b) => { a.forEach((x, j) => { for (let i = 0; i < x.length; i++) x[i] += b[j][i]; }); };
  function baum() {
    const a = ART.map(leer);
    Z.forEach(z => { if (S.region !== "alle" && z[1] !== +S.region) return; plus(a[z[0]], [z[2], z[3], z[4]]); });
    const ges = { key: "ges", label: "Gesamt", ebene: 0, r: leer(), kinder: [] };
    const pg = PG.map((n, i) => ({ key: "pg" + i, label: n, ebene: 1, r: leer(), kinder: [] }));
    const ag = AG.map(([n], i) => ({ key: "ag" + i, label: n, ebene: 2, r: leer(), kinder: [] }));
    ART.forEach(([id, n, g], i) => { if (!a[i].some(x => x.some(v => v))) return;
      ag[g].kinder.push({ key: "a" + i, label: `${id} ${n}`, ebene: 3, r: a[i], kinder: [] }); plus(ag[g].r, a[i]); });
    ag.forEach((g, i) => { if (!g.kinder.length) return; pg[AG[i][1]].kinder.push(g); plus(pg[AG[i][1]].r, g.r); });
    pg.forEach(p => { if (!p.kinder.length) return; ges.kinder.push(p); plus(ges.r, p.r); });
    return ges;
  }
  const finde = (k, key) => (k.key === key ? k : k.kinder.map(x => finde(x, key)).find(Boolean));
  const su = (r, a, b) => { let s = 0; for (let i = a; i <= b; i++) s += r[i]; return s; };
  // Reichweite in Arbeitstagen am Ende des Bewegungsmonats i (Index in den Bewegungen): Bestand / Ø Tagesumsatz der letzten 6 Monate
  function reichweite(r, i) { const u = su(r[1], i - 5, i), t = su(AT, i - 5, i); return u > 0 ? r[2][i - O + 1] / (u / t) : null; }
  function werte(r) {
    const umsatz = su(r[1], 12, 17), eingang = su(r[0], 12, 17), bestand = r[2][NB - 1];
    return { umsatz, eingang, btb: umsatz > 0 ? eingang / umsatz : null, bestand, um: umsatz / 6, rw: reichweite(r, 17) };
  }
  function sichtbar(ges) {
    const out = [], setzen = k => { k.w = werte(k.r); k.kinder.forEach(setzen); };
    const lauf = k => { out.push(k);
      if (k.ebene === 0 || S.offen.has(k.key)) { let ks = k.kinder;
        if (S.sort) ks = ks.slice().sort((a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key]; return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; });
        ks.forEach(lauf); } };
    setzen(ges); lauf(ges);
    return out;
  }
  const knoten = ges => (S.auswahl && S.auswahl.typ === "knoten" && finde(ges, S.auswahl.key)) || ges;

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist"], untertitel: "Kundenaufträge des Produktgeschäfts (ohne Objektprojekte) · Juli 2026 bis Juni 2027" });
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 170,
    onChange: w => { S.region = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Reichweite");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "Auftragsbestand / Ø Umsatz je Arbeitstag der letzten sechs Monate");
  const bE = DK.box("v-eingang", 16, 130, 486, 168);
  const bB = DK.box("v-bestand", 522, 130, 486, 168);
  DK.haarlinie(304);
  const bT = DK.box("v-tabelle", 16, 310, 992, 332);

  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const t0 = v => zahl(v, 0), n1 = v => (v == null ? "–" : zahl(v, 1)), n2 = v => (v == null ? "–" : zahl(v, 2));
  function einheit(max) { return max >= 3000 ? { text: "Mio. €", f: v => zahl(v / 1000, 1) } : { text: "Tsd. €", f: v => zahl(v, 0) }; }
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");
  const blassMonat = i => S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;

  /* ---------- Eingang (nach oben) und Abgang (nach unten) ---------- */
  function eingangAbgang(flaeche, breite, hoehe, k, e) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Auftragseingang und Abgang" }, flaeche);
    const links = 62, unten = 18, oben = 15, PH = hoehe - oben - unten - 15, slot = (breite - links) / 12, bw = Math.min(20, slot * 0.6);
    const ein = Array.from(k.r[0]).slice(O), ab = Array.from(k.r[1]).slice(O), max = Math.max(1e-9, ...ein, ...ab), ks = PH / 2 / max, y0 = oben + PH / 2;
    sv("text", { x: 0, y: y0 - 12, class: "muted" }, svg, "Eingang");
    sv("text", { x: 0, y: y0 + 22, class: "muted" }, svg, "Abgang");
    const gS = sv("g", { id: "e-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = links + slot * i + slot / 2, g = sv("g", { class: "dk-klick" + (blassMonat(i) ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw / 2, y: y0 - ein[i] * ks, width: bw, height: ein[i] * ks, fill: FARBE.ist }, g);
      sv("rect", { x: cx - bw / 2, y: y0, width: bw, height: ab[i] * ks, fill: "#A9A9A9" }, g);
      sv("text", { x: cx, y: y0 - ein[i] * ks - 3, "text-anchor": "middle", style: i === 11 ? "font-weight:bold" : "" }, g, e.f(ein[i]));
      sv("text", { x: cx, y: y0 + ab[i] * ks + 13, "text-anchor": "middle" }, g, e.f(ab[i]));
      sv("text", { x: cx, y: hoehe - 2, "text-anchor": "middle", style: i === 11 ? "font-weight:bold" : "" }, g, MON[(MB + 1 + i) % 12]);
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${mName(MB + 1 + i)} – ${k.label}`, `Auftragseingang ${e.f(ein[i])} ${e.text} · Abgang (Umsatz) ${e.f(ab[i])}`,
        `Book-to-Bill ${ab[i] > 0 ? zahl(ein[i] / ab[i], 2) : "–"} · Bestandsveränderung ${delta(ein[i] - ab[i], 0)} Tsd. €`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: links, x2: breite, y1: y0 + 0.5, y2: y0 + 0.5, stroke: "#FFFFFF", "stroke-width": 2 }, svg);
    return { ein, ab };
  }
  /* ---------- Auftragsbestand am Monatsende mit Reichweite ---------- */
  function bestand(flaeche, breite, hoehe, k, e) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Auftragsbestand" }, flaeche);
    const links = 62, oben = 15, unten = 36, PH = hoehe - oben - unten, slot = (breite - links) / 12, bw = Math.min(20, slot * 0.6);
    const be = Array.from(k.r[2]).slice(1), rw = be.map((_, i) => reichweite(k.r, O + i)), max = Math.max(1e-9, ...be), basis = oben + PH;
    sv("text", { x: 0, y: basis - 4, class: "muted" }, svg, "Bestand");
    sv("text", { x: 0, y: hoehe - 2, class: "muted", id: "b-rw" }, svg, "Tage");
    const gS = sv("g", { id: "b-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = links + slot * i + slot / 2, h = be[i] / max * PH, g = sv("g", { class: "dk-klick" + (blassMonat(i) ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw / 2, y: basis - h, width: bw, height: h, fill: FARBE.ist }, g);
      sv("text", { x: cx, y: basis - h - 3, "text-anchor": "middle", style: i === 11 ? "font-weight:bold" : "" }, g, e.f(be[i]));
      sv("text", { x: cx, y: basis + 15, "text-anchor": "middle", style: i === 11 ? "font-weight:bold" : "" }, g, MON[(MB + 1 + i) % 12]);
      sv("text", { x: cx, y: hoehe - 2, "text-anchor": "middle", class: "muted", style: i === 11 ? "font-weight:bold" : "" }, g, n1(rw[i]));
      const hit = sv("rect", { x: links + slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`Ende ${mName(MB + 1 + i)} – ${k.label}`, `Auftragsbestand ${e.f(be[i])} ${e.text}`,
        `Reichweite ${n1(rw[i])} Arbeitstage (Ø Umsatz je Arbeitstag der letzten sechs Monate)`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: links, x2: breite, y1: basis + 0.5, y2: basis + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return { be, rw };
  }

  /* ---------- Hierarchische Matrix ---------- */
  const SP = [
    { key: "umsatz", titel: "Umsatz Jan–Jun", breite: 118, fmt: t0 }, { key: "eingang", titel: "Auftragseingang", breite: 118, fmt: t0 },
    { key: "btb", titel: "Book-to-Bill", breite: 122, fmt: n2, id: "sp-btb" }, { key: "bestand", titel: "Auftragsbestand", breite: 124, fmt: t0, fett: true },
    { key: "um", titel: "Ø Umsatz / Monat", breite: 130, fmt: t0 }, { key: "rw", titel: "Reichweite, Arbeitstage", breite: 174, typ: "balken", id: "sp-rw" },
  ];
  const RMAX = 20;
  function hMatrix(zielEl, zeilen) {
    const lb = 992 - SP.reduce((s, x) => s + x.breite, 0);
    const t = el("table", { class: "dk-matrix hm" }, zielEl), cg = el("colgroup", {}, t);
    el("col", { style: `width:${lb}px` }, cg);
    SP.forEach(s => el("col", { style: `width:${s.breite}px` }, cg));
    const k = el("tr", {}, el("thead", {}, t));
    const sortKopf = (e, key) => { if (DK.PRINT) return;
      e.classList.add("dk-sortierbar"); e.title = key ? "Klick sortiert innerhalb der Ebenen" : "Klick stellt die Reihenfolge der Hierarchie wieder her";
      e.addEventListener("click", () => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); });
      if (S.sort && S.sort.key === key) e.appendChild(document.createTextNode(S.sort.ab ? " ▾" : " ▴")); };
    sortKopf(el("th", { style: "text-align:left;padding-left:0", id: "sp-hier" }, k, "Produkthierarchie, Tsd. €"), null);
    SP.forEach(s => sortKopf(el("th", { ...(s.id ? { id: s.id } : {}), style: s.typ ? "text-align:left" : "" }, k, s.titel), s.key));
    const tb = el("tbody", {}, t), gew = S.auswahl && S.auswahl.typ === "knoten" ? S.auswahl.key : null;
    zeilen.forEach(z => {
      const ges = z.ebene === 0;
      const tr = el("tr", { class: (ges ? "hm-gesamt" : "dk-zeile hm-e" + z.ebene) + (!ges && gew && gew !== z.key ? " dk-blass" : ""), id: "z-" + z.key }, tb);
      const td = el("td", { class: "hm-label", title: z.label, style: `padding-left:${Math.max(0, z.ebene - 1) * 14}px` }, tr);
      if (z.kinder.length && !ges) {
        const zu = el("span", { class: "hm-zu", role: "button", "aria-label": S.offen.has(z.key) ? "zuklappen" : "aufklappen" }, td, S.offen.has(z.key) ? "▾" : "▸");
        zu.addEventListener("click", ev => { ev.stopPropagation(); S.offen.has(z.key) ? S.offen.delete(z.key) : S.offen.add(z.key); zeichnen(); });
      } else if (!ges) el("span", { class: "hm-zu" }, td, "");
      td.appendChild(document.createTextNode(z.label));
      SP.forEach(s => {
        const v = z.w[s.key];
        if (!s.typ) { el("td", { style: s.fett ? "font-weight:bold" : "" }, tr, v == null ? "–" : s.fmt(v)); return; }
        const c = el("td", { class: "dk-dbalken" }, tr), W = s.breite - 6, H = 16, txtW = 44, svg = sv("svg", { width: W, height: H, style: "display:block" }, c);
        sv("text", { x: txtW - 6, y: H / 2, dy: "0.35em", "text-anchor": "end", style: `font-size:14px;font-weight:${ges ? "bold" : "normal"}` }, svg, n1(v));
        if (v != null) { const b = Math.min(v, RMAX) / RMAX * (W - txtW - 2);
          sv("rect", { x: txtW, y: (H - 10) / 2, width: Math.max(1, b), height: 10, fill: FARBE.ist }, svg);
          if (v > RMAX) sv("rect", { x: txtW + b - 5, y: (H - 10) / 2 - 1, width: 2, height: 12, fill: "#FFFFFF" }, svg); }
        sv("line", { x1: txtW, x2: txtW, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      });
      if (!ges) tr.addEventListener("click", () => waehlen("knoten", z.key));
      RAHMEN.tooltip(tr, () => { const w = z.w; return [z.label, `Umsatz Januar–Juni ${t0(w.umsatz)} Tsd. € · Ø je Monat ${t0(w.um)}`,
        `Auftragseingang ${t0(w.eingang)} Tsd. € · Book-to-Bill ${n2(w.btb)}`, `Auftragsbestand 30.06.2027 ${t0(w.bestand)} Tsd. € = ${n1(w.rw)} Arbeitstage Reichweite`,
        ges ? "" : "Klick filtert die Diagramme, Dreieck klappt auf"]; });
    });
  }

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const ges = baum(), zeilen = sichtbar(ges), k = knoten(ges), w = k.w;
    const e = einheit(Math.max(...k.r[0], ...k.r[1], ...k.r[2]));
    const mm = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : 11;
    let v = DK.visual(bE, { titel: "Auftragseingang und Abgang", einheit: e.text, botschaft: "" });
    const ea = eingangAbgang(v.flaeche, v.breite, v.hoehe, k, e);
    bE.querySelector(".dk-botschaft").textContent = !w.umsatz ? "Keine Aufträge in dieser Auswahl" :
      passt([`${wer(k)}${RAHMEN.monat(MB + 1 + mm)} Eingang ${e.f(ea.ein[mm])}, Abgang ${e.f(ea.ab[mm])} – Book-to-Bill ${ea.ab[mm] > 0 ? zahl(ea.ein[mm] / ea.ab[mm], 2) : "–"} (Januar–Juni ${n2(w.btb)})`,
             `${RAHMEN.monat(MB + 1 + mm)}: Book-to-Bill ${ea.ab[mm] > 0 ? zahl(ea.ein[mm] / ea.ab[mm], 2) : "–"} (Januar–Juni ${n2(w.btb)})`], 486);
    v = DK.visual(bB, { titel: "Auftragsbestand am Monatsende", einheit: e.text + ", Reichweite (Tage)", botschaft: "" });
    const bs = bestand(v.flaeche, v.breite, v.hoehe, k, e), hoch = bs.be.indexOf(Math.max(...bs.be));
    bB.querySelector(".dk-botschaft").textContent = !w.umsatz ? "Keine Aufträge in dieser Auswahl" :
      passt([`${wer(k)}Ende ${RAHMEN.monat(MB + 1 + mm)} ${e.f(bs.be[mm])} ${e.text} = ${n1(bs.rw[mm])} Arbeitstage; Höchststand ${MON[(MB + 1 + hoch) % 12]} mit ${e.f(bs.be[hoch])}`,
             `Ende ${RAHMEN.monat(MB + 1 + mm)} ${e.f(bs.be[mm])} ${e.text} = ${n1(bs.rw[mm])} Arbeitstage Reichweite`], 486);
    const pg = ges.kinder.filter(x => x.w.rw != null);
    const lo = pg.length ? pg.reduce((a, b) => (a.w.rw < b.w.rw ? a : b)) : null, hi = pg.length ? pg.reduce((a, b) => (a.w.rw > b.w.rw ? a : b)) : null;
    const unter = pg.filter(x => x.w.btb != null && x.w.btb < 0.995).length;
    AKT = { zeilen, k, ea, bs, e };
    v = DK.visual(bT, { titel: "Aufträge nach Produkthierarchie Januar–Juni 2027", einheit: "Tsd. €, Bestand am 30.06.2027",
      botschaft: !lo ? "Keine Aufträge in dieser Auswahl" :
        passt([`Reichweite ${n1(ges.w.rw)} Arbeitstage: am kürzesten ${lo.label} (${n1(lo.w.rw)}), am längsten ${hi.label} (${n1(hi.w.rw)}); ${unter} von ${pg.length} Produktgruppen bauen Bestand ab`,
               `Reichweite ${n1(ges.w.rw)} Arbeitstage: am kürzesten ${lo.label} (${n1(lo.w.rw)}), am längsten ${hi.label} (${n1(hi.w.rw)})`], 992) });
    hMatrix(v.flaeche, zeilen);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-eingang", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen das Verhältnis von Eingang zu Abgang (Book-to-Bill), den Bestand mit seiner Reichweite und die Produktgruppen mit kürzester und längster Reichweite – berechnet für Region und Auswahl. Das Original hieß nur „Aufträge“." },
      { nr: 2, ziel: "b-rw", anker: "links", versatz: [10, -26], regel: "EXPRESS – Passende Darstellung", titel: "Zwei Diagramme statt Doppelachse",
        text: "Eingang und Abgang stehen sich an einer Nulllinie gegenüber, der Bestand hat ein eigenes Diagramm, die Reichweite steht als Zahl unter jedem Monat. Das Original legte Eingang, negativen Abgang, Endbestand und eine Reichweitenlinie mit zweiter Achse in ein Diagramm." },
      { nr: 3, ziel: "v-eingang", anker: "links", versatz: [330, 0], regel: "UNIFY – Semantische Notation", titel: "Grau statt Blau und Orange",
        text: "Eingang und Bestand sind anthrazit (Ist), der Abgang grau; beide sind direkt beschriftet, eine Legende entfällt. Rot und Blaugrün kommen nicht vor, weil die Seite keine Abweichungen zeigt." },
      { nr: 4, ziel: "sp-rw", versatz: [2, -4], regel: "CHECK – Visuelle Integrität", titel: "Reichweite nachvollziehbar",
        text: "Reichweite = Auftragsbestand / Ø Umsatz je Arbeitstag der letzten sechs Monate, in Arbeitstagen: der Bestand von 9,6 Mio. € reicht rund zehn Arbeitstage (das Original zeigte 3,7 Monate bei gleichem Umsatz und Auftragseingang je Zeile). Balken mit einem Maßstab (0–20 Tage) statt hellblauer Balken hinter der Zahl." },
      { nr: 5, ziel: "sp-btb", anker: "links", versatz: [32, -3], regel: "CONDENSE – Informationsdichte", titel: "Book-to-Bill ergänzt",
        text: "Das Verhältnis Auftragseingang zu Umsatz zeigt je Zeile, ob der Bestand wächst (über 1) oder abgebaut wird. Auftragseingang 116,6 Mio. € und Bestand 9,6 Mio. € entsprechen den Kennzahlen des Basismodells." },
      { nr: 6, ziel: "z-pg4", anker: "links", versatz: [258, -2], regel: "STRUCTURE – Inhalte ordnen", titel: "Hierarchie auf- und zuklappbar",
        text: "Produktgruppe, Artikelgruppe und Artikel klappen per Dreieck auf oder zu; ein Klick auf eine Zeile zeigt beide Diagramme für diesen Knoten. Die Objektprojekte führt der Bereich Projekte mit eigenem Auftragsbestand." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Achsen und Gitternetz",
        text: "Zwei Wertachsen, Gitternetz, Rahmen, Legende und der Punkt „Vormonat“ entfallen; die Werte stehen an den Säulen. Von zehn Filterfeldern bleibt die Region." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Aufträge (Auftrag, Kunde, Artikel, Betrag, Eingangs- und Lieferdatum) mit zwei Beziehungen zum Kalender (Eingang aktiv, Lieferung über USERELATIONSHIP).",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [190, 14], titel: "Datenschnitt Region", visual: "Datenschnitt (Dropdown)", felder: "Kunde[Region]" },
      { id: "B", ziel: "v-eingang", versatz: [-40, 0], titel: "Auftragseingang und Abgang", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Y: Auftragseingang, Abgang negativ (−[Umsatz nach Lieferdatum])", format: "Eingang #3A3F44, Abgang #A9A9A9, Überlappung 100 %; Datenbeschriftung an; Achsen aus" },
      { id: "C", ziel: "v-bestand", versatz: [-40, 0], titel: "Auftragsbestand mit Reichweite", visual: "Säulendiagramm; Matrix mit einer Zeile für die Reichweite",
        felder: "Bestand = CALCULATE(SUM(Betrag); Eingang ≤ Monatsende; Lieferung > Monatsende); Reichweite = DIVIDE([Bestand]; [Umsatz 6 Monate] / [Arbeitstage 6 Monate])",
        hinweis: "Bestand ist eine Stichtagsgröße: Measure mit MAX(Kalender[Datum]) statt Summe über Monate." },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Produkthierarchie", visual: "Matrix",
        felder: "Zeilen: Produktgruppe › Artikelgruppe › Artikel; Werte: Umsatz, Auftragseingang, Book-to-Bill, Auftragsbestand, Ø Umsatz je Monat, Reichweite",
        format: "Reichweite: Datenbalken #3A3F44, Minimum 0, Maximum 20" },
    ],
    theme: DK.thema(),
    csv: { name: "auftragsanalyse_daten.csv", text: () => {
      const z = ["Artikel;Artikelgruppe;Produktgruppe;Region;Monat;Auftragseingang_TEUR;Abgang_Umsatz_TEUR;Auftragsbestand_Monatsende_TEUR"], f = x => String(x).replace(".", ",");
      Z.forEach(([a, r, ein, ab, be]) => { const ar = ART[a];
        for (let i = 0; i < NV; i++) { const m = MV + i;
          z.push([ar[0] + " " + ar[1], AG[ar[2]][0], PG[AG[ar[2]][1]], REG[r], `${RAHMEN.jahr(m)}-${String(m % 12 + 1).padStart(2, "0")}`, f(ein[i]), f(ab[i]), m >= MB ? f(be[m - MB]) : ""].join(";")); } });
      return z.join("\r\n"); } },
    tabellen: () => { const { zeilen, k, ea, bs, e } = AKT;
      return [
        { titel: `Aufträge je Monat (${e.text}) – ${k.label}`, kopf: ["Monat", "Eingang", "Abgang", "Bestand Monatsende", "Reichweite (Arbeitstage)"],
          zeilen: ea.ein.map((_, i) => [mName(MB + 1 + i), e.f(ea.ein[i]), e.f(ea.ab[i]), e.f(bs.be[i]), n1(bs.rw[i])]) },
        { titel: "Aufträge nach Produkthierarchie Januar–Juni 2027 (Tsd. €)", kopf: ["Knoten", "Umsatz", "Auftragseingang", "Book-to-Bill", "Auftragsbestand", "Ø Umsatz/Monat", "Reichweite (AT)"],
          zeilen: zeilen.map(z => [NBSP.repeat(2 * z.ebene) + z.label, t0(z.w.umsatz), t0(z.w.eingang), n2(z.w.btb), t0(z.w.bestand), t0(z.w.um), n1(z.w.rw)]) },
      ]; },
  });
  zeichnen();
})();
