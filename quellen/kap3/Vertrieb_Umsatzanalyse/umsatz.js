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
/* Abb. 3.109 „Vertrieb: Umsatzanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Umsatz je Monat und kumuliert 2027 (Ist, Forecast, Plan, Vorjahr) und darunter die Produkthierarchie
   Produktgruppe › Artikelgruppe › Artikel mit Vorjahr, Plan, Ist und den Abweichungen ΔVJ und ΔPL für den gewählten
   Monat und kumuliert. Daten: umsatz.json aus daten_umsatz.py (Bereichsmodul Vertrieb; Umsatz je Kunde × Artikel ×
   Monat). Datenschnitte Region, Kundengruppe, Kundentyp und Monat wirken auf alle Visuals. Klick auf eine Zeile
   filtert die Diagramme auf diesen Knoten, das Dreieck klappt die Ebene auf oder zu, Klick auf einen Monat hebt ihn
   hervor, Klick auf einen Spaltenkopf sortiert innerhalb der Ebenen, Esc hebt die Auswahl auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const REG = DATA.regionen, KG = DATA.kundengruppen, TYP = DATA.typen, KD = DATA.kunden, IST_BIS = DATA.ist_bis;
  const PG = DATA.pg, AG = DATA.ag, ART = DATA.artikel, Z = DATA.zeilen;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { region: "alle", kg: "alle", typ: "alle", monat: IST_BIS, auswahl: null, offen: new Set(["pg4"]), sort: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  el("style", {}, document.head, `
    table.hm { table-layout: fixed; width: auto; }
    table.hm th, table.hm td { padding-left: 5px; padding-right: 5px; overflow: hidden; }
    table.hm td { height: 19px; }
    table.hm th.hm-gruppe { text-align: center; color: var(--text); border-bottom: 1px solid #9A9A9A; padding-bottom: 2px; }
    table.hm .hm-links { border-left: 1px solid var(--linie); }
    table.hm td.hm-label { text-align: left; padding-left: 0; text-overflow: ellipsis; }
    table.hm .hm-zu { display: inline-block; width: 14px; cursor: pointer; color: var(--muted); }
    table.hm tr.hm-gesamt td { font-weight: bold; border-bottom: 1px solid #9A9A9A; }
    table.hm tr.hm-e1 td.hm-label { font-weight: bold; }
    table.hm td.dk-dbalken { padding: 0 3px; }`);

  /* ---------- Daten: Filter, Summen je Artikel, Knoten der Hierarchie ---------- */
  const passtKunde = k => (S.region === "alle" || KD[k][1] === +S.region) && (S.kg === "alle" || KD[k][2] === +S.kg) &&
                          (S.typ === "alle" || KD[k][3] === +S.typ);
  function jeArtikel() {
    const out = ART.map(() => [new Float64Array(12), new Float64Array(12), new Float64Array(12)]);
    Z.forEach(z => { if (!passtKunde(z[0])) return; const o = out[z[1]];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) o[j][i] += z[2 + j][i]; });
    return out;
  }
  const leer = () => [new Float64Array(12), new Float64Array(12), new Float64Array(12)];
  const plus = (a, b) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) a[j][i] += b[j][i]; };
  function baum() {
    const a = jeArtikel();
    const ges = { key: "ges", label: "Gesamt", ebene: 0, r: leer(), kinder: [] };
    const pg = PG.map((n, i) => ({ key: "pg" + i, label: n, ebene: 1, r: leer(), kinder: [] }));
    const ag = AG.map(([n], i) => ({ key: "ag" + i, label: n, ebene: 2, r: leer(), kinder: [] }));
    ART.forEach(([id, n, g], i) => {
      const k = { key: "a" + i, label: `${id} ${n}`, ebene: 3, r: a[i], kinder: [] };
      if (!k.r.some(x => x.some(v => v))) return;
      ag[g].kinder.push(k); plus(ag[g].r, k.r);
    });
    ag.forEach((g, i) => { if (!g.kinder.length) return; pg[AG[i][1]].kinder.push(g); plus(pg[AG[i][1]].r, g.r); });
    pg.forEach(p => { if (!p.kinder.length) return; ges.kinder.push(p); plus(ges.r, p.r); });
    return ges;
  }
  const finde = (k, key) => (k.key === key ? k : k.kinder.map(x => finde(x, key)).find(Boolean));
  const su = (r, bis) => { let s = 0; for (let i = 0; i <= bis; i++) s += r[i]; return s; };
  const pz = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : null);
  function werte(k) {
    const m = S.monat, [vj, pl, hr] = k.r;
    const w = { mvj: vj[m], mpl: pl[m], mist: hr[m], kvj: su(vj, m), kpl: su(pl, m), kist: su(hr, m) };
    w.mdvj = pz(w.mist, w.mvj); w.mdpl = pz(w.mist, w.mpl); w.kdvj = pz(w.kist, w.kvj); w.kdpl = pz(w.kist, w.kpl);
    return w;
  }
  function sichtbar(ges) {
    const out = [];
    const lauf = k => {
      out.push(k);
      if (k.ebene === 0 || S.offen.has(k.key)) {
        let ks = k.kinder;
        if (S.sort) ks = ks.slice().sort((a, b) => { const x = a.w[S.sort.key], y = b.w[S.sort.key];
          return x == null ? 1 : y == null ? -1 : S.sort.ab ? y - x : x - y; });
        ks.forEach(lauf);
      }
    };
    const setzen = k => { k.w = werte(k); k.kinder.forEach(setzen); };
    setzen(ges); lauf(ges);
    return out;
  }
  const knoten = ges => (S.auswahl && S.auswahl.typ === "knoten" && finde(ges, S.auswahl.key)) || ges;

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"],
                           untertitel: "Umsatz nach Rabatten · Produkte und Objektprojekte" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])],
    wert: S.region, breite: 150, onChange: w => { S.region = w; neu(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])],
    wert: S.kg, breite: 220, onChange: w => { S.kg = w; neu(); } });
  DK.schnitt(L.filter, "Kundentyp", "knoepfe", { optionen: [["alle", "Alle"], ...TYP.map((n, i) => [String(i), n])],
    wert: S.typ, onChange: w => { S.typ = w; neu(); } });
  DK.schnitt(L.filter, "Monat 2027", "dropdown", { optionen: MON.slice(0, IST_BIS + 1).map((n, i) => [String(i), RAHMEN.monat(i)]),
    wert: String(S.monat), breite: 120, onChange: w => { S.monat = +w; neu(); } });
  const bM = DK.box("v-monat", 16, 130, 486, 150);
  const bK = DK.box("v-kum", 522, 130, 486, 150);
  DK.haarlinie(284);
  const bT = DK.box("v-tabelle", 16, 290, 992, 352);

  /* ---------- Formate und Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const p1 = v => (v == null ? "–" : delta(v, 1, NBSP + "%"));
  const t0 = v => zahl(v, 0);
  function einheit(max) { return max >= 3000 ? { text: "Mio. €", f: v => zahl(v / 1000, 1) } : { text: "Tsd. €", f: v => zahl(v, max >= 100 ? 0 : 1) }; }
  const wer = k => (k.ebene === 0 ? "" : k.label + ": ");

  /* ---------- Säulen: Plan als Rahmen, Ist bzw. Forecast gefüllt, Vorjahr als Strich ---------- */
  function saeulen(ziel, breite, hoehe, r, e, id, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Umsatz je Monat" }, ziel);
    const oben = 16, unten = 20, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(13, slot * 0.34);
    const max = Math.max(1e-9, ...r.hr, ...r.pl, ...r.vj) * 1.02;
    const sy = v => oben + PH - Math.max(0, v) / max * PH;
    const gS = sv("g", { id }, svg), gV = sv("g", {}, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, gewaehlt = S.auswahl && S.auswahl.typ === "monat";
      const g = sv("g", { class: "dk-klick" + (gewaehlt && S.auswahl.key !== i ? " dk-blass" : "") }, gS);
      const p = r.pl[i], a = r.hr[i], v = r.vj[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1),
                   fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, gV);
      const fett = i === S.monat;
      sv("text", { x: cx, y: Math.min(sy(a), sy(p), sy(v) - 2) - 4, "text-anchor": "middle",
                   style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (fett ? ";font-weight:bold" : "") }, g, e.f(a));
      sv("text", { x: cx, y: hoehe - 3, "text-anchor": "middle", style: fett ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}) – ${k.label}`,
        `Umsatz ${e.f(a)} ${e.text} · Plan ${e.f(p)} · Vorjahr ${e.f(v)}`, `ΔPL ${p1(pz(a, p))} · ΔVJ ${p1(pz(a, v))}`,
        "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Hierarchische Matrix mit Abweichungsbalken (fester Maßstab, darüber gekappt) ---------- */
  const SP = [
    { key: "mvj", titel: "VJ", breite: 56, fmt: t0 }, { key: "mpl", titel: "Plan", breite: 56, fmt: t0 },
    { key: "mist", titel: "Ist", breite: 56, fmt: t0, fett: true },
    { key: "mdvj", titel: "ΔVJ %", breite: 104, typ: "delta", id: "sp-mdvj" }, { key: "mdpl", titel: "ΔPL %", breite: 104, typ: "delta" },
    { key: "kvj", titel: "VJ", breite: 64, fmt: t0, links: true }, { key: "kpl", titel: "Plan", breite: 64, fmt: t0 },
    { key: "kist", titel: "Ist", breite: 64, fmt: t0, fett: true },
    { key: "kdvj", titel: "ΔVJ %", breite: 108, typ: "delta" }, { key: "kdpl", titel: "ΔPL %", breite: 108, typ: "delta", id: "sp-kdpl" },
  ];
  const DMAX = 20;                         // Maßstab der Abweichungsbalken: ±20 %
  function hMatrix(ziel, zeilen) {
    const lb = 992 - SP.reduce((s, x) => s + x.breite, 0);
    const t = el("table", { class: "dk-matrix hm" }, ziel);
    const cg = el("colgroup", {}, t);
    el("col", { style: `width:${lb}px` }, cg);
    SP.forEach(s => el("col", { style: `width:${s.breite}px` }, cg));
    const th = el("thead", {}, t), g = el("tr", {}, th);
    el("th", { style: "border-bottom:none" }, g, "");
    el("th", { class: "hm-gruppe", colspan: 5, id: "gr-monat" }, g, `${RAHMEN.monat(S.monat)} 2027`);
    el("th", { class: "hm-gruppe hm-links", colspan: 5, id: "gr-kum" }, g,
       S.monat === 0 ? "Januar 2027 kumuliert" : `Januar–${RAHMEN.monat(S.monat)} 2027 kumuliert`);
    const k = el("tr", {}, th);
    const sortKopf = (e, key) => {
      if (DK.PRINT) return;
      e.classList.add("dk-sortierbar"); e.title = key ? "Klick sortiert innerhalb der Ebenen" : "Klick stellt die Reihenfolge der Hierarchie wieder her";
      e.addEventListener("click", () => { S.sort = key ? { key, ab: S.sort && S.sort.key === key ? !S.sort.ab : true } : null; zeichnen(); });
      if (S.sort && S.sort.key === key) e.appendChild(document.createTextNode(S.sort.ab ? " ▾" : " ▴"));
    };
    sortKopf(el("th", { style: "text-align:left;padding-left:0", id: "sp-hier" }, k, "Produkthierarchie, Tsd. €"), null);
    SP.forEach(s => sortKopf(el("th", { ...(s.id ? { id: s.id } : {}), class: s.links ? "hm-links" : "",
                                         style: s.typ === "delta" ? "text-align:center" : "" }, k, s.titel), s.key));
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
        if (s.typ !== "delta") { el("td", { class: s.links ? "hm-links" : "", style: s.fett ? "font-weight:bold" : "" }, tr, v ? s.fmt(v) : "–"); return; }
        const c = el("td", { class: "dk-dbalken" }, tr), W = s.breite - 6, H = 16, txtW = 48;
        const svg = sv("svg", { width: W, height: H, style: "display:block" }, c);
        const kl = v == null ? "neutral" : wirkung(v, 1, 1), mitte = txtW + (W - txtW) / 2, ks = (W - txtW - 2) / 2 / DMAX;
        sv("text", { x: txtW - 5, y: H / 2, dy: "0.35em", "text-anchor": "end",
                     style: `font-size:14px;fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]};font-weight:${ges ? "bold" : "normal"}` },
           svg, v == null ? "–" : delta(v, 1));
        if (v != null && !ges) {
          const b = Math.min(Math.abs(v), DMAX) * ks;
          sv("rect", { x: v >= 0 ? mitte : mitte - b, y: (H - 10) / 2, width: b, height: 10, fill: FARBE[kl] }, svg);
          if (Math.abs(v) > DMAX) { const x = v >= 0 ? mitte + b - 5 : mitte - b + 3;       // gekappt: weiße Kerbe
            sv("rect", { x, y: (H - 10) / 2 - 1, width: 2, height: 12, fill: "#FFFFFF" }, svg); }
        }
        sv("line", { x1: mitte, x2: mitte, y1: 0, y2: H, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
      });
      if (!ges) tr.addEventListener("click", () => waehlen("knoten", z.key));
      RAHMEN.tooltip(tr, () => { const w = z.w, d = (a, b) => delta(a - b, 0) + " Tsd. € (" + p1(pz(a, b)) + ")";
        return [z.label, `${RAHMEN.monat(S.monat)}: Ist ${t0(w.mist)} · Plan ${t0(w.mpl)} · Vorjahr ${t0(w.mvj)} Tsd. €`,
          `ΔPL ${d(w.mist, w.mpl)} · ΔVJ ${d(w.mist, w.mvj)}`,
          `Kumuliert: Ist ${t0(w.kist)} · Plan ${t0(w.kpl)} · Vorjahr ${t0(w.kvj)} Tsd. €`,
          `ΔPL ${d(w.kist, w.kpl)} · ΔVJ ${d(w.kist, w.kvj)}`, ges ? "" : "Klick filtert die Diagramme, Dreieck klappt auf"]; });
    });
  }

  /* ---------- Zeichnen ---------- */
  function botschaftTabelle(ges) {
    const pg = ges.kinder.filter(k => k.w.kpl > 0), unter = pg.filter(k => k.w.kist < k.w.kpl);
    const zr = S.monat === 0 ? "Januar" : `Januar–${RAHMEN.monat(S.monat)}`;
    if (!pg.length) return "Kein Umsatz in dieser Auswahl";
    if (!unter.length) return `${zr}: alle ${pg.length} Produktgruppen erreichen den Plan`;
    const x = unter.reduce((a, b) => (a.w.kist - a.w.kpl < b.w.kist - b.w.kpl ? a : b));
    const lk = `${x.label} (${delta(x.w.kist - x.w.kpl, 0)} Tsd. €, ${p1(x.w.kdpl)})`;
    return passt([`${zr}: ${unter.length} von ${pg.length} Produktgruppen unter Plan – größte Lücke ${lk}; Gesamt ${p1(ges.w.kdpl)} zum Plan, ${p1(ges.w.kdvj)} zum Vorjahr`,
                  `${zr}: ${unter.length} von ${pg.length} Produktgruppen unter Plan – größte Lücke ${lk}`,
                  `${zr}: größte Planlücke ${lk}`], 992);
  }
  let AKT = null;
  function zeichnen() {
    const ges = baum(), zeilen = sichtbar(ges), k = knoten(ges), m = S.monat, [vj, pl, hr] = k.r;
    AKT = { ges, zeilen, k };
    const kum = r => Array.from(r).reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
    const rm = { hr: Array.from(hr), pl: Array.from(pl), vj: Array.from(vj) }, rk = { hr: kum(hr), pl: kum(pl), vj: kum(vj) };
    const em = einheit(Math.max(...rm.hr, ...rm.pl)), ek = einheit(Math.max(...rk.hr, ...rk.pl));
    const mm = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : m, art = mm <= IST_BIS ? "" : " (Forecast)";
    let v = DK.visual(bM, { titel: "Umsatz je Monat 2027", einheit: em.text,
      botschaft: passt([`${wer(k)}${RAHMEN.monat(mm)}${art} ${em.f(rm.hr[mm])} ${em.text} – ${p1(pz(rm.hr[mm], rm.pl[mm]))} zum Plan, ${p1(pz(rm.hr[mm], rm.vj[mm]))} zum Vorjahr`,
                        `${RAHMEN.monat(mm)}${art}: ${p1(pz(rm.hr[mm], rm.pl[mm]))} zum Plan, ${p1(pz(rm.hr[mm], rm.vj[mm]))} zum Vorjahr`], 486) });
    saeulen(v.flaeche, v.breite, v.hoehe, rm, em, "m-saeulen", k);
    v = DK.visual(bK, { titel: "Umsatz kumuliert 2027", einheit: ek.text,
      botschaft: passt([`${wer(k)}bis ${RAHMEN.monat(mm)} ${ek.f(rk.hr[mm])} (${p1(pz(rk.hr[mm], rk.pl[mm]))} zum Plan); Hochrechnung ${ek.f(rk.hr[11])}, Plan ${ek.f(rk.pl[11])}`,
                        `Bis ${RAHMEN.monat(mm)} ${ek.f(rk.hr[mm])} (${p1(pz(rk.hr[mm], rk.pl[mm]))} zum Plan); Hochrechnung ${ek.f(rk.hr[11])}, Plan ${ek.f(rk.pl[11])}`,
                        `Bis ${RAHMEN.monat(mm)} ${p1(pz(rk.hr[mm], rk.pl[mm]))} zum Plan; Hochrechnung ${ek.f(rk.hr[11])}`], 486) });
    saeulen(v.flaeche, v.breite, v.hoehe, rk, ek, "k-saeulen", k);
    v = DK.visual(bT, { titel: "Umsatz nach Produkthierarchie", einheit: "Tsd. €, Abweichungen in % (Balken bis ±20 %)", botschaft: botschaftTabelle(ges) });
    hMatrix(v.flaeche, zeilen);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", anker: "links", versatz: [760, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Jedes Visual trägt einen berechneten Satz: Abweichung des Monats, Stand kumuliert mit Hochrechnung, größte Planlücke in der Hierarchie. Die Sätze folgen den Datenschnitten und der Auswahl. Das Original nannte nur „Umsatz Tsd. €“." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Ein Szenario, eine Darstellung",
        text: "Ist anthrazit, Plan als Rahmen, Vorjahr als hellgrauer Strich, Forecast grau – in beiden Diagrammen gleich. Das Original zeichnete Vorjahr und Ist als Säulen, Plan und Forecast als blaue und gelbe Linie und brauchte je Diagramm eine Legende." },
      { nr: 3, ziel: "sp-mdvj", versatz: [2, -3], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken statt Ampelzellen",
        text: "ΔVJ und ΔPL stehen als Zahl mit Balken an einer Nulllinie, blaugrün für mehr, rot für weniger Umsatz. Ein fester Maßstab (±20 %) macht alle Zeilen und beide Zeiträume vergleichbar; größere Werte sind gekappt (Kerbe). Das Original füllte die Zellen in Rot, Gelb und Grün und mischte Balken mit Zahlen." },
      { nr: 4, ziel: "z-pg4", anker: "links", versatz: [226, -2], regel: "STRUCTURE – Inhalte ordnen", titel: "Hierarchie auf- und zuklappbar",
        text: "Produktgruppe, Artikelgruppe und Artikel sind eingerückt; ein Dreieck klappt jede Ebene auf oder zu. Gesamt steht oben, die Objektprojekte bilden eine eigene Produktgruppe. Im Original waren alle Ebenen fest ausgeklappt und nur an „+“ und Fettdruck zu erkennen." },
      { nr: 5, ziel: "gr-kum", versatz: [0, -3], regel: "CONDENSE – Informationsdichte", titel: "Monat und kumuliert in einer Matrix",
        text: "Je Zeile Vorjahr, Plan, Ist und zwei Abweichungen für den Monat und kumuliert. Die absoluten Abweichungen des Originals stehen im Tooltip; so bleiben zehn statt vierzehn Spalten in 14-px-Schrift lesbar." },
      { nr: 6, ziel: "v-kum", versatz: [0, 0], regel: "CHECK – Visuelle Integrität", titel: "Summen stimmen überein",
        text: "Gesamt kumuliert 128,0 Mio. € entspricht dem Start-Cockpit und der GuV; die Hierarchie summiert sich zeilenweise auf. Im Original ergaben die Artikel nicht die Gruppensummen, „ΩPL%“ zeigte eine Planerfüllung statt einer Abweichung, und die Diagramme (rund 40 Tsd. €) passten nicht zur Tabelle (1.129 Tsd. €)." },
      { nr: 7, ziel: "filter", versatz: [-120, 14], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Vier Datenschnitte statt zehn Felder",
        text: "Region, Kundengruppe, Kundentyp und Monat genügen. Firma, Jahr, Kennzahl, Standort und Verkäufer entfallen (ein Unternehmen, ein Berichtsjahr; der Verkäufer hat eine eigene Seite); die Produktgruppe wird in der Matrix gewählt. Gitternetz, Achsen und Rahmen der Diagramme entfallen, die Werte stehen an den Säulen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Umsatz (Kunde, Artikel, Monat, Szenario, Umsatz) wie in der CSV-Datei, Dimensionen Kunde (Region, Kundengruppe, Kundentyp), Artikel (Produktgruppe, Artikelgruppe) und Kalender.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-60, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown bzw. Kachel, Einfachauswahl)",
        felder: "Kunde[Region], Kunde[Kundengruppe], Kunde[Kundentyp], Kalender[Monat]", hinweis: "Der Monat steuert die Measures „Umsatz Monat“ und „Umsatz kumuliert“ (DATESYTD bis zum gewählten Monat)." },
      { id: "B", ziel: "v-monat", versatz: [-40, 0], titel: "Umsatz je Monat", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Umsatz Plan, Umsatz Ist/Forecast; Fehlerbalken oder Linie ohne Verbindung: Vorjahr",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Monat ≤ Stichtag); Datenbeschriftung nur Ist/Forecast; Achsen und Gitternetz aus" },
      { id: "C", ziel: "v-kum", versatz: [-40, 0], titel: "Umsatz kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "wie B mit kumulierten Measures (TOTALYTD)", format: "wie B" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Produkthierarchie", visual: "Matrix",
        felder: "Zeilen: Produktgruppe › Artikelgruppe › Artikel (Hierarchie, +/−-Symbole); Werte: VJ, Plan, Ist, ΔVJ %, ΔPL % je für Monat und kumuliert",
        format: "Stufenlayout, Gesamt oben; ΔVJ % und ΔPL %: bedingte Formatierung „Datenbalken“, positiv #00806B, negativ #C62828, Achse Mitte, Minimum −0,2, Maximum 0,2",
        hinweis: "Spaltengruppen „Monat“ und „kumuliert“ über eine Berechnungsgruppe oder zwei Measure-Sätze; Klick auf eine Zeile filtert die Diagramme (Kreuzfilter)." },
    ],
    theme: DK.thema(),
    csv: { name: "umsatzanalyse_daten.csv", text: () => {
      const z = ["Kunde;Region;Kundengruppe;Kundentyp;Produktgruppe;Artikelgruppe;Artikel;Monat;Umsatz_VJ_2026_TEUR;Umsatz_Plan_2027_TEUR;Umsatz_Ist_FC_2027_TEUR;Art_2027"];
      const f = x => String(x).replace(".", ",");
      Z.forEach(([k, a, vj, pl, hr]) => { const kd = KD[k], ar = ART[a];
        for (let i = 0; i < 12; i++) if (vj[i] || pl[i] || hr[i])
          z.push([kd[0], REG[kd[1]], KG[kd[2]], TYP[kd[3]], PG[AG[ar[2]][1]], AG[ar[2]][0], ar[0] + " " + ar[1], i + 1, f(vj[i]), f(pl[i]), f(hr[i]), i <= IST_BIS ? "Ist" : "Forecast"].join(";")); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const { zeilen, k } = AKT, [vj, pl, hr] = k.r, m = S.monat;
      const kum = r => Array.from(r).reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
      const kv = kum(vj), kp = kum(pl), kh = kum(hr), p = v => (v == null ? "–" : delta(v, 1));
      return [
        { titel: `Umsatz 2027 je Monat und kumuliert (Tsd. €) – ${k.label}`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr", "kum. Ist/FC", "kum. Plan", "kum. Vorjahr"],
          zeilen: MON.map((n, i) => [n + (i <= IST_BIS ? "" : " (FC)"), t0(hr[i]), t0(pl[i]), t0(vj[i]), t0(kh[i]), t0(kp[i]), t0(kv[i])]) },
        { titel: `Produkthierarchie (Tsd. €) – ${RAHMEN.monat(m)} und kumuliert`, kopf: ["Knoten", "VJ", "Plan", "Ist", "ΔVJ %", "ΔPL %", "kum. VJ", "kum. Plan", "kum. Ist", "ΔVJ %", "ΔPL %"],
          zeilen: zeilen.map(z => [NBSP.repeat(2 * z.ebene) + z.label, t0(z.w.mvj), t0(z.w.mpl), t0(z.w.mist), p(z.w.mdvj), p(z.w.mdpl), t0(z.w.kvj), t0(z.w.kpl), t0(z.w.kist), p(z.w.kdvj), p(z.w.kdpl)]) },
      ];
    },
  });
  zeichnen();
})();
