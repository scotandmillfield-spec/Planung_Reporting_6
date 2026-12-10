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
/* Abb. 3.110 „Vertrieb: Erfolgsanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Vom Bruttoumsatz zum Deckungsbeitrag I: links die Ziel-DB-Erreichung als Bullet-Chart (DB I gegen Plan und
   Vorjahr), rechts die Umsatzspanne als Wasserfall (Umsatz brutto, Rabatte, Umsatz, Erlösschmälerungen, Material,
   Fremdleistung, Rohertrag, Fertigung, DB I), darunter die Produkthierarchie Produktgruppe › Artikelgruppe › Artikel
   mit denselben Stufen, DB I in % vom Umsatz und dessen Abweichung zum Plan. Daten: erfolg.json aus daten_erfolg.py
   (Bereichsmodul Vertrieb). Datenschnitte Region, Kundengruppe, Kundentyp und Zeitraum wirken auf alle Visuals.
   Klick auf eine Zeile filtert Bullet-Chart und Wasserfall, das Dreieck klappt die Ebene auf oder zu, Klick auf eine
   Stufe des Wasserfalls hebt sie hervor, Spaltenköpfe sortieren innerhalb der Ebenen, Esc hebt die Auswahl auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const REG = DATA.regionen, KG = DATA.kundengruppen, TYP = DATA.typen, KD = DATA.kunden;
  const PG = DATA.pg, AG = DATA.ag, ART = DATA.artikel, Z = DATA.zeilen, NF = 12;
  const S = { region: "alle", kg: "alle", typ: "alle", zr: 1, auswahl: null, offen: new Set(["pg4"]), sort: null };
  const ZR = ["Juni 2027", "Januar–Juni 2027"];
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  el("style", {}, document.head, `
    table.hm { table-layout: fixed; width: auto; }
    table.hm th, table.hm td { padding-left: 5px; padding-right: 5px; overflow: hidden; }
    table.hm th { white-space: normal; line-height: 16px; vertical-align: bottom; }
    table.hm td { height: 19px; }
    table.hm td.hm-label { text-align: left; padding-left: 0; text-overflow: ellipsis; }
    table.hm .hm-zu { display: inline-block; width: 14px; cursor: pointer; color: var(--muted); }
    table.hm tr.hm-gesamt td { font-weight: bold; border-bottom: 1px solid #9A9A9A; }
    table.hm tr.hm-e1 td.hm-label { font-weight: bold; }
    table.hm td.dk-dbalken { padding: 0 3px; }`);

  /* ---------- Daten ---------- */
  const passtKunde = k => (S.region === "alle" || KD[k][1] === +S.region) && (S.kg === "alle" || KD[k][2] === +S.kg) &&
                          (S.typ === "alle" || KD[k][3] === +S.typ);
  function baum() {
    const a = ART.map(() => new Float64Array(NF));
    Z.forEach(z => { if (!passtKunde(z[0])) return; const o = a[z[1]], q = z[2 + S.zr]; for (let i = 0; i < NF; i++) o[i] += q[i]; });
    const plus = (x, y) => { for (let i = 0; i < NF; i++) x[i] += y[i]; };
    const ges = { key: "ges", label: "Gesamt", ebene: 0, r: new Float64Array(NF), kinder: [] };
    const pg = PG.map((n, i) => ({ key: "pg" + i, label: n, ebene: 1, r: new Float64Array(NF), kinder: [] }));
    const ag = AG.map(([n], i) => ({ key: "ag" + i, label: n, ebene: 2, r: new Float64Array(NF), kinder: [] }));
    ART.forEach(([id, n, g], i) => { if (!a[i].some(v => v)) return;
      ag[g].kinder.push({ key: "a" + i, label: `${id} ${n}`, ebene: 3, r: a[i], kinder: [] }); plus(ag[g].r, a[i]); });
    ag.forEach((g, i) => { if (!g.kinder.length) return; pg[AG[i][1]].kinder.push(g); plus(pg[AG[i][1]].r, g.r); });
    pg.forEach(p => { if (!p.kinder.length) return; ges.kinder.push(p); plus(ges.r, p.r); });
    return ges;
  }
  const finde = (k, key) => (k.key === key ? k : k.kinder.map(x => finde(x, key)).find(Boolean));
  const q = (a, b) => (b ? a / b : null);
  function werte(r) {
    const [brutto, rabatt, umsatz, schm, mat, fl, fert, bv, uPl, dPl, uVj, dVj] = r;
    const re = umsatz + bv - schm - mat - fl, db = re - fert;
    const w = { brutto, rabatt, umsatz, schm, mat, fl, fert, bv, re, db, uPl, dPl, uVj, dVj,
                rabq: q(rabatt, brutto), req: q(re, umsatz), dbq: q(db, umsatz), dbqPl: q(dPl, uPl), dbqVj: q(dVj, uVj) };
    w.dq = w.dbq != null && w.dbqPl != null ? (w.dbq - w.dbqPl) * 100 : null;
    w.dbq100 = w.dbq == null ? null : w.dbq * 100; w.rabq100 = w.rabq == null ? null : w.rabq * 100;
    w.req100 = w.req == null ? null : w.req * 100;
    return w;
  }
  function sichtbar(ges) {
    const out = [];
    const setzen = k => { k.w = werte(k.r); k.kinder.forEach(setzen); };
    const lauf = k => {
      out.push(k);
      if (k.ebene === 0 || S.offen.has(k.key)) {
        let ks = k.kinder;
        if (S.sort) ks = ks.slice().sort((a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key];
          return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; });
        ks.forEach(lauf);
      }
    };
    setzen(ges); lauf(ges);
    return out;
  }
  const knoten = ges => (S.auswahl && S.auswahl.typ === "knoten" && finde(ges, S.auswahl.key)) || ges;

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"],
                           untertitel: "Vom Bruttoumsatz zum Deckungsbeitrag I · Produkte und Objektprojekte" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])],
    wert: S.region, breite: 150, onChange: w => { S.region = w; neu(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])],
    wert: S.kg, breite: 220, onChange: w => { S.kg = w; neu(); } });
  DK.schnitt(L.filter, "Kundentyp", "knoepfe", { optionen: [["alle", "Alle"], ...TYP.map((n, i) => [String(i), n])],
    wert: S.typ, onChange: w => { S.typ = w; neu(); } });
  DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: ZR.map((n, i) => [i, n]), wert: S.zr, onChange: w => { S.zr = w; neu(); } });
  const bZ = DK.box("v-ziel", 16, 130, 320, 150);
  const bW = DK.box("v-spanne", 356, 130, 652, 150);
  DK.haarlinie(284);
  const bT = DK.box("v-tabelle", 16, 290, 992, 352);

  /* ---------- Formate ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const t0 = v => zahl(v, 0), pc = v => (v == null ? "–" : zahl(v * 100, 1) + NBSP + "%");
  const p1 = v => (v == null ? "–" : zahl(v, 1));
  function einheit(max) { return max >= 3000 ? { text: "Mio. €", f: v => zahl(v / 1000, 1) } : { text: "Tsd. €", f: v => zahl(v, 0) }; }
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");
  const pz = (a, b) => (b ? delta((a - b) / Math.abs(b) * 100, 1, NBSP + "%") : "–");

  /* ---------- Ziel-DB-Erreichung: Bullet-Chart (Ist schmal, Vorjahr breit, Ziel = Plan als Strich) ---------- */
  function ziel(flaeche, breite, hoehe, k, e) {
    const w = k.w, svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Ziel-DB-Erreichung" }, flaeche);
    const max = Math.max(w.db, w.dPl, w.dVj, 1e-9) * 1.04, min = Math.min(0, w.db, w.dPl, w.dVj);
    const sx = v => (v - min) / (max - min) * (breite - 2) + 1, y0 = 8, bh = 30;
    const g = sv("g", { id: "z-bullet" }, svg);
    sv("rect", { x: Math.min(sx(0), sx(w.dVj)), y: y0, width: Math.abs(sx(w.dVj) - sx(0)), height: bh, fill: FARBE.vj }, g);
    sv("rect", { x: Math.min(sx(0), sx(w.db)), y: y0 + bh / 3, width: Math.abs(sx(w.db) - sx(0)), height: bh / 3, fill: FARBE.ist }, g);
    sv("line", { x1: sx(w.dPl), x2: sx(w.dPl), y1: y0 - 5, y2: y0 + bh + 5, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
    sv("line", { x1: sx(0), x2: sx(0), y1: y0 - 4, y2: y0 + bh + 4, stroke: "#8C8C8C", "stroke-width": 1 }, g);
    const t = sv("text", { x: 0, y: y0 + bh + 24, id: "z-werte" }, svg);
    [["Ist ", false], [e.f(w.db), true], [" · Ziel (Plan) ", false], [e.f(w.dPl), true], [" · Vorjahr ", false], [e.f(w.dVj), true]]
      .forEach(([s, fett]) => sv("tspan", fett ? { style: "font-weight:bold" } : { class: "muted", style: "fill:var(--muted)" }, t, s));
    const t2 = sv("text", { x: 0, y: y0 + bh + 46, id: "z-delta" }, svg);
    const dpl = w.dPl ? (w.db - w.dPl) / Math.abs(w.dPl) * 100 : null, dvj = w.dVj ? (w.db - w.dVj) / Math.abs(w.dVj) * 100 : null;
    const farbe = d => (d == null ? "var(--text)" : { gut: FARBE.gut, schlecht: FARBE.schlecht, neutral: "var(--text)" }[wirkung(d, 1, 1)]);
    sv("tspan", { style: "fill:var(--muted)" }, t2, "ΔPL ");
    sv("tspan", { style: "fill:" + farbe(dpl) }, t2, dpl == null ? "–" : delta(dpl, 1, NBSP + "%"));
    sv("tspan", { style: "fill:var(--muted)" }, t2, " · ΔVJ ");
    sv("tspan", { style: "fill:" + farbe(dvj) }, t2, dvj == null ? "–" : delta(dvj, 1, NBSP + "%"));
    RAHMEN.tooltip(svg, () => [`DB I ${ZR[S.zr]} – ${k.label}`, `Ist ${e.f(w.db)} ${e.text} · Ziel (Plan) ${e.f(w.dPl)} · Vorjahr ${e.f(w.dVj)}`,
      `Ziel-DB-Erreichung ${w.dPl > 0 ? zahl(w.db / w.dPl * 100, 1) + NBSP + "%" : "–"}`,
      `DB I in % vom Umsatz: Ist ${pc(w.dbq)} · Plan ${pc(w.dbqPl)} · Vorjahr ${pc(w.dbqVj)}`]);
  }

  /* ---------- Wasserfall der Umsatzspanne ---------- */
  function stufen(w) {
    const s = [
      { key: "brutto", label: ["Umsatz", "brutto"], v: w.brutto, summe: true, hinweis: "Listenumsatz vor Rabatten" },
      { key: "rabatt", label: ["Rabatte"], v: -w.rabatt, hinweis: `Rabattquote ${pc(w.rabq)} vom Bruttoumsatz` },
      { key: "umsatz", label: ["Umsatz"], v: w.umsatz, summe: true, hinweis: "Fakturierter Umsatz nach Rabatten" },
      { key: "schm", label: ["Erlös-", "schmäl."], v: -w.schm, hinweis: "Erlösschmälerungen: Skonti, Boni und Ausgangsfrachten" },
    ];
    if (Math.abs(w.bv) >= 0.5) s.push({ key: "bv", label: ["Bestand", "Projekte"], v: w.bv, hinweis: "Bestandsveränderung unfertiger Objektprojekte (Leistung − Fakturierung)" });
    s.push({ key: "mat", label: ["Material"], v: -w.mat, hinweis: "Materialeinzelkosten" },
           { key: "fl", label: ["Fremd-", "leistung"], v: -w.fl, hinweis: "Fremdleistungen (Lohnbeschichtung, Galvanik, Lohnfertigung, Subunternehmer)" },
           { key: "re", label: ["Rohertrag"], v: w.re, summe: true, hinweis: `Rohertrag ${pc(w.req)} vom Umsatz` },
           { key: "fert", label: ["Fertigung"], v: -w.fert, hinweis: "Variable Fertigungskosten (Projekte: Montage)" },
           { key: "db", label: ["DB I"], v: w.db, summe: true, hinweis: `DB I ${pc(w.dbq)} vom Umsatz (Plan ${pc(w.dbqPl)})` });
    return s;
  }
  function wasserfall(flaeche, breite, hoehe, k, e) {
    const st = stufen(k.w), n = st.length;
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Umsatzspanne" }, flaeche);
    const oben = 17, unten = 34, PH = hoehe - oben - unten, slot = breite / n, bw = Math.min(40, slot * 0.6);
    let lauf = 0; const pos = st.map(s => { const a = s.summe ? 0 : lauf, b = s.summe ? s.v : lauf + s.v; lauf = b; return [a, b]; });
    const max = Math.max(1e-9, ...pos.flat()), min = Math.min(0, ...pos.flat());
    const sy = v => oben + PH - (v - min) / (max - min) * PH;
    const gew = S.auswahl && S.auswahl.typ === "stufe" ? S.auswahl.key : null;
    const gG = sv("g", { id: "w-stufen" }, svg);
    st.forEach((s, i) => {
      const cx = slot * i + slot / 2, [a, b] = pos[i], yo = Math.min(sy(a), sy(b)), h = Math.max(1, Math.abs(sy(a) - sy(b)));
      const g = sv("g", { class: "dk-klick" + (gew && gew !== s.key ? " dk-blass" : ""), id: "w-" + s.key }, gG);
      sv("rect", { x: cx - bw / 2, y: yo, width: bw, height: h, fill: s.summe ? FARBE.ist : "#A9A9A9" }, g);
      if (i < n - 1) sv("line", { x1: cx + bw / 2, x2: cx + slot - bw / 2, y1: sy(b) + 0.5, y2: sy(b) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      sv("text", { x: cx, y: yo - 4, "text-anchor": "middle", style: s.summe ? "font-weight:bold" : "" }, g,
         s.summe ? e.f(s.v) : (s.v > 0 ? "+" : "") + e.f(s.v));
      s.label.forEach((t, j) => sv("text", { x: cx, y: hoehe - unten + 15 + j * 16, "text-anchor": "middle" }, g, t));
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("stufe", s.key));
      RAHMEN.tooltip(hit, () => [`${s.label.join(" ").replace("- ", "")} – ${k.label}`, `${e.f(s.v)} ${e.text} (${zahl(s.v, 0)} Tsd. €)`,
        k.w.umsatz ? `${zahl(Math.abs(s.v) / k.w.umsatz * 100, 1)}${NBSP}% vom Umsatz` : "", s.hinweis, "Klick hebt die Stufe hervor"]);
    });
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return st;
  }

  /* ---------- Hierarchische Matrix ---------- */
  const SP = [
    { key: "brutto", titel: "Umsatz brutto", breite: 62 }, { key: "rabq100", titel: "Rabatt %", breite: 50, fmt: p1 },
    { key: "umsatz", titel: "Umsatz", breite: 62, fett: true }, { key: "schm", titel: "Erlös-schmäl.", breite: 58, id: "sp-schm" },
    { key: "mat", titel: "Material", breite: 62 }, { key: "fl", titel: "Fremd-leistung", breite: 62 },
    { key: "re", titel: "Rohertrag", breite: 70 }, { key: "req100", titel: "in %", breite: 44, fmt: p1 },
    { key: "fert", titel: "Fertigung", breite: 68 }, { key: "db", titel: "DB I", breite: 58, fett: true },
    { key: "dbq100", titel: "DB I in % vom Umsatz", breite: 98, typ: "quote", id: "sp-dbq" },
    { key: "dq", titel: "ΔPL %-Pkt.", breite: 100, typ: "delta", id: "sp-dq" },
  ];
  const DMAX = 10, QMIN = -10, QMAX = 50;         // Maßstäbe: ΔPL ±10 %-Pkt., DB I −10 … 50 % vom Umsatz
  function hMatrix(zielEl, zeilen) {
    const lb = 992 - SP.reduce((s, x) => s + x.breite, 0);
    const t = el("table", { class: "dk-matrix hm" }, zielEl);
    const cg = el("colgroup", {}, t);
    el("col", { style: `width:${lb}px` }, cg);
    SP.forEach(s => el("col", { style: `width:${s.breite}px` }, cg));
    const k = el("tr", {}, el("thead", {}, t));
    const sortKopf = (e, key) => {
      if (DK.PRINT) return;
      e.classList.add("dk-sortierbar"); e.title = key ? "Klick sortiert innerhalb der Ebenen" : "Klick stellt die Reihenfolge der Hierarchie wieder her";
      e.addEventListener("click", () => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); });
      if (S.sort && S.sort.key === key) e.appendChild(document.createTextNode(S.sort.ab ? " ▾" : " ▴"));
    };
    sortKopf(el("th", { style: "text-align:left;padding-left:0", id: "sp-hier" }, k, "Produkthierarchie, Tsd. €"), null);
    SP.forEach(s => sortKopf(el("th", { ...(s.id ? { id: s.id } : {}), style: s.typ ? "text-align:center" : "" }, k, s.titel), s.key));
    const tb = el("tbody", {}, t);
    const gew = S.auswahl && S.auswahl.typ === "knoten" ? S.auswahl.key : null;
    zeilen.forEach(z => {
      const ges = z.ebene === 0;
      const tr = el("tr", { class: (ges ? "hm-gesamt" : "dk-zeile hm-e" + z.ebene) + (!ges && gew && gew !== z.key ? " dk-blass" : ""),
                            id: "z-" + z.key }, tb);
      const td = el("td", { class: "hm-label", title: z.label, style: `padding-left:${Math.max(0, z.ebene - 1) * 14}px` }, tr);
      if (z.kinder.length && !ges) {
        const zu = el("span", { class: "hm-zu", role: "button", "aria-label": S.offen.has(z.key) ? "zuklappen" : "aufklappen" }, td,
                      S.offen.has(z.key) ? "▾" : "▸");
        zu.addEventListener("click", ev => { ev.stopPropagation(); S.offen.has(z.key) ? S.offen.delete(z.key) : S.offen.add(z.key); zeichnen(); });
      } else if (!ges) el("span", { class: "hm-zu" }, td, "");
      td.appendChild(document.createTextNode(z.label));
      SP.forEach(s => {
        const v = z.w[s.key];
        if (!s.typ) { el("td", { style: s.fett ? "font-weight:bold" : "" }, tr, v == null || Math.abs(v) < 0.05 ? "–" : (s.fmt || t0)(v)); return; }
        const c = el("td", { class: "dk-dbalken" }, tr), W = s.breite - 6, H = 16, txtW = 44;
        const svg = sv("svg", { width: W, height: H, style: "display:block" }, c);
        const fw = ges ? "bold" : "normal";
        if (s.typ === "quote") {
          const ks = (W - txtW - 2) / (QMAX - QMIN), null0 = txtW + 1 - QMIN * ks;
          sv("text", { x: txtW - 5, y: H / 2, dy: "0.35em", "text-anchor": "end", style: `font-size:14px;font-weight:${fw}` }, svg, v == null ? "–" : zahl(v, 1));
          if (v != null) { const b = Math.max(QMIN, Math.min(QMAX, v)) * ks;
            sv("rect", { x: b >= 0 ? null0 : null0 + b, y: (H - 10) / 2, width: Math.abs(b), height: 10, fill: FARBE.ist }, svg); }
          sv("line", { x1: null0, x2: null0, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
          return;
        }
        const kl = v == null ? "neutral" : wirkung(v, 1, 1), mitte = txtW + (W - txtW) / 2, ks = (W - txtW - 2) / 2 / DMAX;
        sv("text", { x: txtW - 5, y: H / 2, dy: "0.35em", "text-anchor": "end",
                     style: `font-size:14px;fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]};font-weight:${fw}` }, svg, v == null ? "–" : delta(v, 1));
        if (v != null && !ges) {
          const b = Math.min(Math.abs(v), DMAX) * ks;
          sv("rect", { x: v >= 0 ? mitte : mitte - b, y: (H - 10) / 2, width: b, height: 10, fill: FARBE[kl] }, svg);
          if (Math.abs(v) > DMAX) sv("rect", { x: v >= 0 ? mitte + b - 5 : mitte - b + 3, y: (H - 10) / 2 - 1, width: 2, height: 12, fill: "#FFFFFF" }, svg);
        }
        sv("line", { x1: mitte, x2: mitte, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      });
      if (!ges) tr.addEventListener("click", () => waehlen("knoten", z.key));
      RAHMEN.tooltip(tr, () => { const w = z.w;
        return [z.label, `Umsatz brutto ${t0(w.brutto)} − Rabatte ${t0(w.rabatt)} (${pc(w.rabq)}) = Umsatz ${t0(w.umsatz)} Tsd. €`,
          `Erlösschmälerungen ${t0(w.schm)} · Material ${t0(w.mat)} · Fremdleistung ${t0(w.fl)}` + (Math.abs(w.bv) >= 0.5 ? ` · Bestandsveränderung ${delta(w.bv, 0)}` : ""),
          `Rohertrag ${t0(w.re)} (${pc(w.req)}) − Fertigung ${t0(w.fert)} = DB I ${t0(w.db)} Tsd. €`,
          `DB I in % vom Umsatz: Ist ${pc(w.dbq)} · Plan ${pc(w.dbqPl)} · Vorjahr ${pc(w.dbqVj)}`,
          `DB I Plan ${t0(w.dPl)} · Vorjahr ${t0(w.dVj)} Tsd. €`, ges ? "" : "Klick filtert die Diagramme, Dreieck klappt auf"]; });
    });
  }

  /* ---------- Zeichnen ---------- */
  function botschaftTabelle(ges) {
    const pg = ges.kinder.filter(k => k.w.umsatz > 0 && k.w.dbq != null);
    if (!pg.length) return "Kein Umsatz in dieser Auswahl";
    const lo = pg.reduce((a, b) => (a.w.dbq < b.w.dbq ? a : b)), hi = pg.reduce((a, b) => (a.w.dbq > b.w.dbq ? a : b));
    const unter = pg.filter(k => k.w.dq != null && k.w.dq < -0.05).length;
    const d = lo.w.dq == null ? "" : ` (${delta(lo.w.dq, 1)}${NBSP}%-Pkt. zum Plan)`;
    return passt([`${unter} von ${pg.length} Produktgruppen unter der Plan-Marge – schwächste: ${lo.label} mit ${pc(lo.w.dbq)}${d}, stärkste: ${hi.label} mit ${pc(hi.w.dbq)}`,
                  `Schwächste Marge: ${lo.label} mit ${pc(lo.w.dbq)}${d}; stärkste: ${hi.label} mit ${pc(hi.w.dbq)}`,
                  `Schwächste Marge: ${lo.label} mit ${pc(lo.w.dbq)}${d}`], 992);
  }
  let AKT = null;
  function zeichnen() {
    const ges = baum(), zeilen = sichtbar(ges), k = knoten(ges), w = k.w;
    const e = einheit(w.brutto);
    AKT = { ges, zeilen, k, e };
    const grad = w.dPl > 0 ? zahl(w.db / w.dPl * 100, 0) + NBSP + "%" : null, lk = w.dPl - w.db;
    let v = DK.visual(bZ, { titel: "Ziel-DB-Erreichung", einheit: "DB I, " + e.text,
      botschaft: grad == null ? "Kein Ziel-DB in dieser Auswahl" :
        passt([`${wer(k)}${grad} des Ziels erreicht – ${lk >= 0 ? "es fehlen " + e.f(lk) + " " + e.text : e.f(-lk) + " " + e.text + " über Ziel"}`,
               lk >= 0 ? `${grad} des Ziels – es fehlen ${e.f(lk)} ${e.text}` : `${grad} des Ziels – ${e.f(-lk)} ${e.text} darüber`, `${grad} des Ziels erreicht`], 320) });
    ziel(v.flaeche, v.breite, v.hoehe, k, e);
    v = DK.visual(bW, { titel: "Umsatzspanne " + ZR[S.zr], einheit: e.text, botschaft: "" });
    const st = wasserfall(v.flaeche, v.breite, v.hoehe, k, e);
    const abz = st.filter(s => !s.summe && s.v < 0).reduce((a, b) => (a.v < b.v ? a : b));
    const gs = S.auswahl && S.auswahl.typ === "stufe" ? st.find(s => s.key === S.auswahl.key) : null;
    bW.querySelector(".dk-botschaft").textContent = !w.brutto ? "Kein Umsatz in dieser Auswahl" : gs ?
      passt([`${gs.label.join(" ").replace("- ", "")}: ${e.f(gs.v)} ${e.text} = ${zahl(Math.abs(gs.v) / w.umsatz * 100, 1)}${NBSP}% vom Umsatz – ${gs.hinweis}`,
             `${gs.label.join(" ").replace("- ", "")}: ${e.f(gs.v)} ${e.text} = ${zahl(Math.abs(gs.v) / w.umsatz * 100, 1)}${NBSP}% vom Umsatz`], 652) :
      passt([`${wer(k)}Vom Umsatz bleiben ${pc(w.dbq)} als DB I (Plan ${pc(w.dbqPl)}); größter Abzug: ${abz.label.join(" ").replace("- ", "")} mit ${zahl(-abz.v / w.umsatz * 100, 1)}${NBSP}% vom Umsatz`,
             `${wer(k)}Vom Umsatz bleiben ${pc(w.dbq)} als DB I (Plan ${pc(w.dbqPl)})`, `Vom Umsatz bleiben ${pc(w.dbq)} als DB I (Plan ${pc(w.dbqPl)})`], 652);
    v = DK.visual(bT, { titel: "Erfolg nach Produkthierarchie " + ZR[S.zr], einheit: "Tsd. €, Quoten in %", botschaft: botschaftTabelle(ges) });
    hMatrix(v.flaeche, zeilen);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-spanne", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen den Erreichungsgrad des Ziel-DB, was vom Umsatz als DB I bleibt, und die schwächste Produktgruppe. Sie werden aus den Daten berechnet und folgen Datenschnitten und Auswahl. Das Original nannte nur „Umsatz-Spanne“." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Farbe trägt Bedeutung",
        text: "Summen (Umsatz, Rohertrag, DB I) sind anthrazit wie alle Ist-Werte, Abzüge grau; Rot und Blaugrün stehen nur für Abweichungen zum Plan. Das Original färbte Summen violett und Abzüge orange und die DB-Quote zusätzlich in Rot, Gelb und Grün." },
      { nr: 3, ziel: "z-bullet", anker: "links", versatz: [300, -6], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Chart mit Ziel",
        text: "Der DB I steht als schmaler Balken vor dem Vorjahr (grau), das Ziel – der Plan-DB – als Strich; Werte und Abweichungen stehen darunter. Im Original lag eine rote Linie ohne Erklärung über dem Balken, das Ziel war nur an der Achse abzulesen." },
      { nr: 4, ziel: "w-stufen", anker: "links", versatz: [70, 26], regel: "EXPRESS – Passende Darstellung", titel: "Wasserfall mit beschrifteten Stufen",
        text: "Jede Stufe trägt ihren Wert, Verbindungslinien zeigen den Übergang, Achse und Gitternetz entfallen. Ergänzt sind die Erlösschmälerungen (Skonti, Boni, Frachten) und die Bestandsveränderung der Objektprojekte – damit ergibt der Wasserfall den DB I der Deckungsbeitragsrechnung." },
      { nr: 5, ziel: "sp-dq", versatz: [2, -14], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken statt Farbskala",
        text: "DB I in % vom Umsatz steht als Balken ab der Nulllinie (negative Margen nach links), die Abweichung zur Plan-Marge als Abweichungsbalken nach Wirkung mit festem Maßstab (±10 %-Pkt.). Das Original hinterlegte die DB-Quote mit einer Rot-Gelb-Grün-Skala." },
      { nr: 6, ziel: "z-pg4", anker: "links", versatz: [212, -2], regel: "STRUCTURE – Inhalte ordnen", titel: "Hierarchie auf- und zuklappbar",
        text: "Produktgruppe, Artikelgruppe und Artikel sind eingerückt und klappen per Dreieck auf oder zu; die Spalten folgen der Reihenfolge des Wasserfalls. Ein Klick auf eine Zeile zeigt Bullet-Chart und Wasserfall für diesen Knoten." },
      { nr: 7, ziel: "sp-hier", anker: "links", versatz: [200, 10], regel: "CHECK – Visuelle Integrität", titel: "Rechnung geht auf",
        text: "Umsatz 128,0 Mio. € und DB I 20,4 Mio. € (Januar–Juni) entsprechen dem Start-Cockpit und der Deckungsbeitragsrechnung der Business Units. Im Original passten Diagramm (DB 150) und Tabelle (DB 435) nicht zusammen; die Quote „DB %“ hatte keine genannte Basis." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Erfolg (Kunde, Artikel, Zeitraum, Stufen der Umsatzspanne, Plan- und Vorjahreswerte) wie in der CSV-Datei, Dimensionen Kunde und Artikel.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-40, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown bzw. Kachel, Einfachauswahl)",
        felder: "Kunde[Region], Kunde[Kundengruppe], Kunde[Kundentyp], Zeitraum (Monat bzw. kumuliert)" },
      { id: "B", ziel: "v-ziel", versatz: [-10, 0], titel: "Ziel-DB-Erreichung", visual: "Gruppiertes Balkendiagramm mit Fehlerbalken",
        felder: "Werte: DB I Vorjahr (breit, #C9C9C9), DB I Ist (#3A3F44, Überlappung 100 %); Fehlerbalken bzw. Konstantenlinie: DB I Plan",
        format: "Karte bzw. Textfeld darunter für Ist, Ziel, Vorjahr, ΔPL, ΔVJ mit bedingter Schriftfarbe", hinweis: "DB I = Umsatz + Bestandsveränderung − Erlösschmälerungen − Material − Fremdleistung − Fertigung." },
      { id: "C", ziel: "v-spanne", versatz: [-40, 0], titel: "Umsatzspanne", visual: "Wasserfalldiagramm",
        felder: "Kategorie: Stufe (Hilfstabelle mit Reihenfolge); Y-Achse: Betrag (Abzüge negativ)", format: "Summen #3A3F44, Zunahme/Abnahme #A9A9A9; Datenbeschriftungen an; Achsen und Gitternetz aus",
        hinweis: "Zwischensummen Umsatz und Rohertrag als eigene Kategorien mit „Als Summe festlegen“ bzw. über eine Measure-Tabelle." },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Produkthierarchie", visual: "Matrix",
        felder: "Zeilen: Produktgruppe › Artikelgruppe › Artikel; Werte: Stufen der Umsatzspanne, Rabatt %, Rohertrag %, DB I in % vom Umsatz, ΔPL %-Pkt.",
        format: "DB I %: Datenbalken #3A3F44, Minimum −0,1, Maximum 0,5; ΔPL: Datenbalken positiv #00806B, negativ #C62828, Minimum −10, Maximum 10",
        hinweis: "Quoten als Measures (DIVIDE), nicht als Summe der Zeilen." },
    ],
    theme: DK.thema(),
    csv: { name: "erfolgsanalyse_daten.csv", text: () => {
      const z = ["Kunde;Region;Kundengruppe;Kundentyp;Produktgruppe;Artikelgruppe;Artikel;Zeitraum;Umsatz_brutto_TEUR;Rabatte_TEUR;Umsatz_TEUR;Erloesschmaelerungen_TEUR;Material_TEUR;Fremdleistung_TEUR;Fertigung_TEUR;Bestandsveraenderung_TEUR;Umsatz_Plan_TEUR;DB_I_Plan_TEUR;Umsatz_VJ_TEUR;DB_I_VJ_TEUR"];
      Z.forEach(r => { const kd = KD[r[0]], ar = ART[r[1]];
        ZR.forEach((n, p) => { if (r[2 + p].some(x => x))
          z.push([kd[0], REG[kd[1]], KG[kd[2]], TYP[kd[3]], PG[AG[ar[2]][1]], AG[ar[2]][0], ar[0] + " " + ar[1], n, ...r[2 + p].map(x => String(x).replace(".", ","))].join(";")); }); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const { zeilen, k, e } = AKT, w = k.w;
      return [
        { titel: `Ziel-DB-Erreichung ${ZR[S.zr]} (${e.text}) – ${k.label}`, kopf: ["DB I", "Ist", "Ziel (Plan)", "Vorjahr", "ΔPL", "ΔVJ", "Erreichung"],
          zeilen: [["DB I", e.f(w.db), e.f(w.dPl), e.f(w.dVj), pz(w.db, w.dPl), pz(w.db, w.dVj), w.dPl > 0 ? zahl(w.db / w.dPl * 100, 1) + " %" : "–"]] },
        { titel: `Umsatzspanne ${ZR[S.zr]} (Tsd. €) – ${k.label}`, kopf: ["Stufe", "Betrag", "% vom Umsatz"],
          zeilen: stufen(w).map(s => [s.label.join(" ").replace("- ", ""), zahl(s.v, 0), w.umsatz ? zahl(Math.abs(s.v) / w.umsatz * 100, 1) : "–"]) },
        { titel: `Erfolg nach Produkthierarchie ${ZR[S.zr]} (Tsd. €)`, kopf: ["Knoten", "Umsatz brutto", "Rabatt %", "Umsatz", "Erlösschm.", "Material", "Fremdl.", "Rohertrag", "in %", "Fertigung", "DB I", "DB I %", "ΔPL %-Pkt."],
          zeilen: zeilen.map(z => [NBSP.repeat(2 * z.ebene) + z.label, t0(z.w.brutto), p1(z.w.rabq100), t0(z.w.umsatz), t0(z.w.schm), t0(z.w.mat), t0(z.w.fl), t0(z.w.re), p1(z.w.req100), t0(z.w.fert), t0(z.w.db), p1(z.w.dbq100), z.w.dq == null ? "–" : delta(z.w.dq, 1)]) },
      ];
    },
  });
  zeichnen();
})();
