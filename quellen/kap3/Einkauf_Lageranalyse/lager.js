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
/* Abb. 3.147 „Einkauf: Lageranalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links der RHB-Bestand zum Monatsende 2027 (Ist bis Juni, Forecast ab Juli, Plan als Rahmen, Vorjahr als Strich) mit
   der Reichweite in Tagen je Monat, rechts die Lagerkennzahlen bis zum gewählten Stichtag (Bestand, Ø Bestand,
   Reichweite, Umschlagshäufigkeit, Lagerdauer, Kapitalbindungskosten) gegen Plan und Vorjahr, unten Warengruppe ›
   Einkaufsartikel. Formeln wie lager_kennzahlen() im Bereichsmodul Einkauf: Umschlag = Verbrauchswert (annualisiert) /
   Ø Bestand, Lagerdauer = 365 / Umschlag, Reichweite = Bestand / Verbrauchswert des Monats × Kalendertage,
   Kapitalbindungskosten = Ø Bestand × 8 % × Monate / 12. Datenschnitte Lager, Warengruppe, Stichtag; Klick auf
   Warengruppe oder Artikel filtert Diagramm und Kennzahlen, Esc hebt auf. Daten: lager.json aus daten_lager.py. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const WG = DATA.wg, IST_BIS = DATA.ist_bis, TAGE = DATA.tage, ZINS = DATA.zins;
  const ART = DATA.artikel.map(([id, name, wg, einheit, lager, menge, best, lief, lz, r], i) => ({ i, id, name, wg, einheit, lager, menge, best, lief, lz,
    r: r.map(([bestand, verbrauch, zugang]) => ({ bestand, verbrauch, zugang })) }));          // r[0] Ist/FC, r[1] Plan, r[2] Vorjahr
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const LKURZ = ["Nord", "Süd"], MAX = 6;
  const S = { lager: "alle", wg: "alle", monat: IST_BIS, offen: 0, auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const t0 = v => zahl(v, 0), mi = v => zahl(v / 1000, 1), z1 = v => (v == null ? "–" : zahl(v, 1));
  const pct = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : null);
  const dl = (v, nk, suffix = "") => (v == null || !isFinite(v) ? "–" : delta(v, nk, suffix));

  /* ---------- Kennzahlen ---------- */
  const gefiltert = () => ART.filter(a => (S.lager === "alle" || a.lager === +S.lager) && (S.wg === "alle" || a.wg === +S.wg));
  function kennzahlen(arts, s, bis = S.monat) {
    const sum = (f, m) => arts.reduce((x, a) => x + a.r[s][f][m], 0);
    const ende = sum("bestand", bis + 1), anfang = sum("bestand", 0);
    let summe = anfang, vw = 0, zw = 0;
    for (let m = 0; m <= bis; m++) { summe += sum("bestand", m + 1); vw += sum("verbrauch", m); zw += sum("zugang", m); }
    const oe = summe / (bis + 2), n = bis + 1, vl = sum("verbrauch", bis);
    const k = { ende, oe, vw, zw, umschlag: oe ? vw * 12 / n / oe : null, reichweite: vl ? ende / vl * TAGE[bis] : null, kbk: oe * ZINS * n / 12 };
    k.dauer = k.umschlag ? 365 / k.umschlag : null;
    return k;
  }
  const reichweiteMonat = (arts, s, m) => { const v = arts.reduce((x, a) => x + a.r[s].verbrauch[m], 0); return v ? arts.reduce((x, a) => x + a.r[s].bestand[m + 1], 0) / v * TAGE[m] : null; };
  function zeileWerte(arts, einzel) {
    const k = kennzahlen(arts, 0), p = kennzahlen(arts, 1);
    const a = einzel ? arts[0] : null;
    return { ...k, drw: k.reichweite != null && p.reichweite != null ? k.reichweite - p.reichweite : null, best: arts.reduce((x, y) => x + y.best.slice(0, S.monat + 1).reduce((s, b) => s + b, 0), 0),
      lz: arts.reduce((x, y) => x + y.lz, 0) / Math.max(1, arts.reduce((x, y) => x + y.lief, 0)), menge: a ? a.menge[S.monat] : null, einheit: a ? a.einheit : "",
      lagername: a ? LKURZ[a.lager] : (new Set(arts.map(y => y.lager)).size > 1 ? "beide" : LKURZ[arts[0].lager]) };
  }
  function tabelle() {
    const zeilen = [], alle = [];
    WG.forEach((name, g) => {
      const arts = gefiltert().filter(a => a.wg === g);
      if (!arts.length) return;
      alle.push(...arts);
      const offen = S.offen === g;
      zeilen.push({ key: "w" + g, typ: "wg", wg: g, arts, label: (offen ? "▾ " : "▸ ") + name, name, werte: zeileWerte(arts, false) });
      if (!offen) return;
      const sort = arts.map(a => ({ a, k: zeileWerte([a], true) })).sort((x, y) => y.k.oe - x.k.oe);
      const zeigen = sort.length > MAX ? sort.slice(0, MAX - 1) : sort;
      zeigen.forEach(x => zeilen.push({ key: "a" + x.a.i, typ: "art", wg: g, arts: [x.a], label: NBSP.repeat(6) + x.a.name, name: x.a.name, werte: x.k }));
      if (zeigen.length < sort.length) { const rest = sort.slice(zeigen.length).map(x => x.a); zeilen.push({ key: "u" + g, typ: "rest", wg: g, arts: rest, label: NBSP.repeat(6) + `übrige ${rest.length} Artikel`, name: `übrige ${rest.length} Artikel ${name}`, werte: zeileWerte(rest, false) }); }
    });
    zeilen.push({ key: "gesamt", summe: true, arts: alle, label: "Gesamt", name: "Gesamt", werte: zeileWerte(alle, false) });
    return { zeilen, alle };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Lager", "dropdown", { optionen: [["alle", "Alle Rohstofflager"], ...DATA.lager.map((n, i) => [String(i), n])], wert: S.lager, breite: 210, onChange: v => { S.lager = v; neu(); } });
  DK.schnitt(L.filter, "Warengruppe", "dropdown", { optionen: [["alle", "Alle Warengruppen"], ...WG.map((n, i) => [String(i), n]).filter(([w]) => ART.some(a => a.wg === +w))], wert: S.wg, breite: 200, onChange: v => { S.wg = v; neu(); } });
  DK.schnitt(L.filter, "Stichtag Monatsende 2027", "knoepfe", { optionen: MON.slice(0, IST_BIS + 1).map((n, i) => [i, n]), wert: S.monat, onChange: v => { S.monat = v; zeichnen(); } });
  const bB = DK.box("v-bestand", 16, 130, 600, 190);
  const bK = DK.box("v-kennzahlen", 636, 130, 372, 190);
  el("div", { class: "rh-vlinie", style: "left:626px;top:130px;height:190px" }, document.getElementById("seite"));
  DK.haarlinie(327);
  const bTab = DK.box("v-tabelle", 16, 334, 992, 308);

  /* ---------- Bestand je Monatsende mit Reichweite ---------- */
  function bestandDiagramm(ziel, breite, hoehe, arts, name) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "RHB-Bestand zum Monatsende" }, ziel);
    const oben = 18, unten = 36, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(18, slot * 0.34);
    const reihe = s => Array.from({ length: 12 }, (_, m) => arts.reduce((x, a) => x + a.r[s].bestand[m + 1], 0));
    const d = { hr: reihe(0), plan: reihe(1), vj: reihe(2) }, gross = Math.max(...d.hr) > 3000, f = gross ? mi : t0;
    const max = Math.max(...d.hr, ...d.plan, ...d.vj, 1e-9) * 1.04, sy = v => oben + PH - v / max * PH;
    const g0 = sv("g", { id: "bestand-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, g = sv("g", {}, g0), p = d.plan[i], a = d.hr[i], v = d.vj[i], rw = reichweiteMonat(arts, 0, i);
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx, y: Math.min(sy(a), sy(p), sy(v) - 2) - 4, "text-anchor": "middle", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (i === S.monat ? ";font-weight:bold" : "") }, g, f(a));
      sv("text", { x: cx, y: oben + PH + 15, "text-anchor": "middle", style: i === S.monat ? "font-weight:bold" : "" }, g, MON[i]);
      sv("text", { x: cx, y: hoehe - 3, "text-anchor": "middle", class: "muted" }, g, rw == null ? "–" : zahl(rw, 0));
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      RAHMEN.tooltip(hit, () => [`Ende ${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})${name ? ", " + name : ""}`,
        `Bestand ${t0(a)} T€ · Plan ${t0(p)} · Vorjahr ${t0(v)}`, `Zugang ${t0(arts.reduce((x, y) => x + y.r[0].zugang[i], 0))} T€ · Verbrauch ${t0(arts.reduce((x, y) => x + y.r[0].verbrauch[i], 0))} T€`,
        `Reichweite ${z1(rw)} Tage (Plan ${z1(reichweiteMonat(arts, 1, i))}, Vorjahr ${z1(reichweiteMonat(arts, 2, i))})`]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return { d, gross };
  }

  /* ---------- Kennzahlentabelle ---------- */
  function kennzahlTabelle(ziel, arts) {
    ziel.textContent = "";
    const k = kennzahlen(arts, 0), p = kennzahlen(arts, 1), v = kennzahlen(arts, 2);
    const t = el("table", { class: "dk-matrix", id: "kz-tabelle" }, ziel), kopf = el("tr", {}, el("thead", {}, t));
    ["Kennzahl", "Ist", "Plan", "Vorjahr", "ΔPL"].forEach((h, i) => el("th", { style: i ? "" : "text-align:left" }, kopf, h));
    const tb = el("tbody", {}, t);
    [["Bestand Stichtag, Mio. €", "ende", v => zahl(v / 1000, 2), 0, "%"], ["Ø Bestand, Mio. €", "oe", v => zahl(v / 1000, 2), 0, "%"],
     ["Reichweite, Tage", "reichweite", z1, -1, "abs"], ["Umschlagshäufigkeit", "umschlag", z1, 1, "abs"],
     ["Lagerdauer, Tage", "dauer", z1, -1, "abs"], ["Kapitalbindungskosten, T€", "kbk", t0, -1, "%"]].forEach(([n, f, fmt, richt, art]) => {
      const tr = el("tr", {}, tb), st = "height:20px";
      el("td", { style: st }, tr, n);
      el("td", { style: st + ";font-weight:bold" }, tr, k[f] == null ? "–" : fmt(k[f]));
      el("td", { style: st }, tr, p[f] == null ? "–" : fmt(p[f]));
      el("td", { style: st }, tr, v[f] == null ? "–" : fmt(v[f]));
      const d = art === "%" ? pct(k[f], p[f]) : (k[f] != null && p[f] != null ? k[f] - p[f] : null);
      const td = el("td", { style: st }, tr, d == null ? "–" : delta(d, 1, art === "%" ? NBSP + "%" : ""));
      const kl = d == null ? "neutral" : wirkung(d, richt, 1); if (kl !== "neutral") td.style.color = FARBE[kl];
      RAHMEN.tooltip(tr, () => [n, `Ist ${k[f] == null ? "–" : fmt(k[f])} · Plan ${p[f] == null ? "–" : fmt(p[f])} · Vorjahr ${v[f] == null ? "–" : fmt(v[f])}`,
        { ende: "Bestand zum Monatsende (Stichtag), zu Einstandspreisen", oe: "Ø der Monatsendbestände einschließlich Dezember 2026", reichweite: "Bestand / Verbrauchswert des Stichtagsmonats × Kalendertage",
          umschlag: "Verbrauchswert (aufs Jahr hochgerechnet) / Ø Bestand", dauer: "365 / Umschlagshäufigkeit", kbk: `Ø Bestand × ${zahl(ZINS * 100, 0)} % kalkulatorische Zinsen × Monate / 12` }[f],
        richt === 0 ? "Bestand ohne Wertung (neutral)" : richt > 0 ? "Anstieg günstig" : "Anstieg ungünstig"]);
    });
    return { k, p, v };
  }

  /* ---------- Artikeltabelle ---------- */
  const SP = [
    { key: "label", titel: "Warengruppe › Einkaufsartikel", breite: 190, id: "sp-name" }, { key: "lagername", titel: "Lager", breite: 56, typ: "text" },
    { key: "mengeText", titel: "Bestand Menge", breite: 104, typ: "text", id: "sp-menge" }, { key: "ende", titel: "Bestand", breite: 70, fmt: t0 },
    { key: "oe", titel: "Ø Bestand", breite: 72, fmt: t0 }, { key: "umschlag", titel: "Umschlag", breite: 70, fmt: z1 },
    { key: "reichweite", titel: "Reichw.", breite: 70, fmt: z1, id: "sp-rw" }, { key: "drw", titel: "ΔPL Tage", breite: 106, typ: "delta", richtung: -1, nk: 1, textBreite: 46, id: "sp-drw" },
    { key: "best", titel: "Bestell.", breite: 60, fmt: t0 }, { key: "lz", titel: "Lieferzeit", breite: 72, fmt: z1 }, { key: "kbk", titel: "Zinsen", breite: 62, fmt: t0, id: "sp-kbk" },
  ];
  function tabelleZeichnen(ziel, tab) {
    const a = S.auswahl ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const zeilen = tab.zeilen.map(z => ({ ...z, werte: { ...z.werte, mengeText: z.werte.menge == null ? "–" : `${zahl(z.werte.menge, z.werte.menge < 1000 ? 1 : 0)} ${z.werte.einheit}` } }));
    const t = DK.matrix(ziel, { spalten: SP, zeilen, zeilenhoehe: 18, onClick: klick,
      tooltip: z => { const k = z.werte; return [z.name + (z.typ === "art" ? ` (${z.arts[0].id}, ${DATA.lager[z.arts[0].lager]})` : ""),
        `Bestand Ende ${RAHMEN.monat(S.monat)} ${t0(k.ende)} T€, Ø ${t0(k.oe)} T€`, `Umschlag ${z1(k.umschlag)} ×, Lagerdauer ${z1(k.dauer)} Tage, Reichweite ${z1(k.reichweite)} Tage (${dl(k.drw, 1)} zum Plan)`,
        `${t0(k.best)} Bestellungen, Ø Lieferzeit ${z1(k.lz)} Tage, Kapitalbindungskosten ${t0(k.kbk)} T€`,
        z.typ === "wg" ? "Klick klappt die Artikel auf und filtert Diagramm und Kennzahlen" : "Klick filtert Diagramm und Kennzahlen"]; } });
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = zeilen[r];
      tr.cells[1].style.color = "var(--muted)"; tr.cells[2].style.textAlign = "right";
      if (z.typ === "wg") tr.cells[0].style.fontWeight = "bold";
      if (a && !z.summe && !(z.key === a.key || (a.typ === "wg" && z.wg === a.wg))) tr.classList.add("dk-blass");
    });
    t.tHead.rows[0].cells[2].style.textAlign = "right";
  }
  function klick(key) {
    if (key[0] === "w") { const g = +key.slice(1); if (S.auswahl && S.auswahl.key === key) S.auswahl = null; else { S.auswahl = { typ: "wg", key }; S.offen = g; } }
    else S.auswahl = S.auswahl && S.auswahl.key === key ? null : { typ: key[0] === "a" ? "art" : "rest", key };
    zeichnen();
  }

  /* ---------- Botschaften ---------- */
  const passtT = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaftBestand(d, gross, name) {
    const i = S.monat, f = gross ? mi : t0, e = gross ? "Mio. €" : "T€", wer = name ? name + ": " : "";
    const spitze = d.hr.slice(0, IST_BIS + 1).reduce((b, v, j) => (v > d.hr[b] ? j : b), 0);
    return passtT([`${wer}Höchststand ${MON[spitze]} ${f(d.hr[spitze])} ${e} (${dl(pct(d.hr[spitze], d.plan[spitze]), 1, NBSP + "%")} zum Plan); Ende ${MON[i]} ${f(d.hr[i])} ${e}`,
                   `${wer}Ende ${MON[i]} ${f(d.hr[i])} ${e}, ${dl(pct(d.hr[i], d.plan[i]), 1, NBSP + "%")} zum Plan`], 600);
  }
  function botschaftKz(r) {
    return passtT([`Ø Bestand ${dl(pct(r.k.oe, r.p.oe), 1, NBSP + "%")} zum Plan – Zinsen ${dl(r.k.kbk - r.p.kbk, 0)} T€`, `Ø Bestand ${dl(pct(r.k.oe, r.p.oe), 1, NBSP + "%")} zum Plan`], 372);
  }
  function botschaftTab(tab) {
    const arts = tab.alle.map(a => ({ a, k: zeileWerte([a], true) })).filter(x => x.k.drw != null).sort((x, y) => y.k.drw - x.k.drw);
    if (!arts.length) return "Keine Artikel in dieser Auswahl";
    const ueber = arts.filter(x => x.k.drw > 0.5), top = arts[0];
    return passtT([`${ueber.length} von ${arts.length} Artikeln mit längerer Reichweite als geplant; am stärksten ${top.a.name} (${dl(top.k.drw, 1)} Tage, Ø Bestand ${t0(top.k.oe)} T€)`,
                   `${ueber.length} von ${arts.length} Artikeln mit längerer Reichweite als geplant`], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    L.kopfNeu({ untertitel: `RHB-Bestände zu Einstandspreisen · Januar–${RAHMEN.monat(S.monat)} 2027 · Plan, Vorjahr` });
    const tab = tabelle(), az = S.auswahl ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const arts = az ? az.arts : tab.alle, name = az ? az.name : "";
    let v = DK.visual(bB, { titel: "RHB-Bestand zum Monatsende 2027", einheit: "darunter Reichweite in Tagen", botschaft: "" });
    const { d, gross } = bestandDiagramm(v.flaeche, v.breite, v.hoehe, arts, name);
    bB.querySelector(".dk-einheit").textContent = (gross ? "Mio. €" : "T€") + ", darunter Reichweite in Tagen";
    bB.querySelector(".dk-botschaft").textContent = botschaftBestand(d, gross, name);
    v = DK.visual(bK, { titel: `Lagerkennzahlen Januar–${MON[S.monat]}`, einheit: name ? name : "", botschaft: "" });
    const r = kennzahlTabelle(v.flaeche, arts);
    bK.querySelector(".dk-botschaft").textContent = botschaftKz(r);
    STAND = { tab, d, r, name };
    v = DK.visual(bTab, { titel: "Lagerkennzahlen nach Warengruppen und Einkaufsartikeln", einheit: `Werte in T€, Reichweite und Lieferzeit in Tagen, Stichtag Ende ${RAHMEN.monat(S.monat)} 2027`, botschaft: botschaftTab(tab), abstand: 2 });
    tabelleZeichnen(v.flaeche, tab);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Wo die Reichweite zu lang ist",
        text: "Über der Tabelle steht, wie viele Artikel länger reichen als geplant und welcher am stärksten; über dem Diagramm der Höchststand des Bestands im Halbjahr. Das Original zeigte Werte ohne Aussage." },
      { nr: 2, ziel: "v-bestand", versatz: [0, 20], regel: "EXPRESS – Passende Darstellung", titel: "Bestand mit Plan und Vorjahr, ohne zweite Achse",
        text: "Der Monatsendbestand steht als Säule vor dem Plan (Rahmen), das Vorjahr als Strich; die Reichweite in Tagen steht als Zahl unter jedem Monat. Das Original mischte Zugang, Abgang und Endbestand als Säulen mit zwei Linien (Ø Wareneinsatz, Reichweite in Monaten) auf zwei Achsen." },
      { nr: 3, ziel: "kz-tabelle", versatz: [0, -24], regel: "CONDENSE – Informationsdichte", titel: "Sechs Kennzahlen statt eines Tachos",
        text: "Bestand, Ø Bestand, Reichweite, Umschlag, Lagerdauer und Kapitalbindungskosten stehen mit Plan, Vorjahr und Abweichung in einer kleinen Tabelle. Das Original zeigte nur die Kapitalbindungskosten als Balken mit roter Linie ohne Einheit." },
      { nr: 4, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Wirkung je Kennzahl",
        text: "Längere Reichweite und Lagerdauer sowie höhere Zinskosten sind rot, ein höherer Umschlag blaugrün; der Bestand selbst ist neutral. Das Original färbte Umschlagshäufigkeiten mit einer Rot-Gelb-Grün-Skala und die Lagerdauer blau." },
      { nr: 5, ziel: "sp-menge", anker: "links", versatz: [44, 18], regel: "CHECK – Visuelle Integrität", titel: "Mengen nur je Artikel, Werte überall",
        text: "Bestandsmengen stehen mit Einheit nur beim Artikel; Summen bilden die Werte in T€. Der Bestand Ende Juni (7,8 Mio. €) entspricht der Bilanzposition RHB. Im Original wurden Tonnen über alle Artikel summiert, und Reichweite (78,9 Tage) und Lagerdauer (27,9 Tage) widersprachen sich." },
      { nr: 6, ziel: "sp-drw", versatz: [-6, 18], regel: "EXPRESS – Passende Darstellung", titel: "Abweichung der Reichweite als Balken",
        text: "Die Abweichung der Reichweite vom Plan in Tagen steht als Balken an einer Nulllinie – so fallen Artikel mit Überbestand sofort auf." },
      { nr: 7, ziel: "sp-name", versatz: [-40, 18], regel: "STRUCTURE – Inhalte ordnen", titel: "Hierarchie und Lager als Datenschnitt",
        text: "Die Zeilen folgen Warengruppe › Einkaufsartikel (Metalle im Druck aufgeklappt). Lagerort und Lagerplatz des Originals werden zum Datenschnitt „Lager“; das Datenmodell führt zwei Rohstofflager ohne Lagerplätze." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel und Doppelspalten",
        text: "Stempel, Gitternetz, Legende, Spalten in Tonnen und Euro nebeneinander sowie die Spalte „Lieferzeit u. Puffer“ mit Pauschalwerten entfallen; die Lieferzeit kommt aus den Bestellungen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Lager (Monat, Szenario, Einkaufsartikel, Bestand Monatsende, Verbrauchswert, Zugangswert) wie in der CSV-Datei; Dimension Einkaufsartikel mit Warengruppe und Lager.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [20, 30], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown, Kachel)", felder: "Lager, Warengruppe, Stichtag (Monat)" },
      { id: "B", ziel: "v-bestand", versatz: [-40, 0], titel: "Bestand und Reichweite", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Bestand Plan, Bestand Ist/Forecast; Vorjahr als Fehlerbalken; Reichweite als Datenbeschriftung bzw. Kategorienbeschriftung (Measure)",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F", hinweis: "Reichweite = DIVIDE([Bestand]; [Verbrauchswert]) × Kalendertage des Monats." },
      { id: "C", ziel: "v-kennzahlen", versatz: [-40, 0], titel: "Lagerkennzahlen", visual: "Tabelle",
        felder: "Kennzahl (Feldparameter oder Berechnungsgruppe), Ist, Plan, Vorjahr, ΔPL", format: "ΔPL mit bedingter Schriftfarbe nach Wirkung",
        hinweis: "Kapitalbindungskosten = [Ø Bestand] × 8 % × Monate / 12." },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Artikeltabelle", visual: "Matrix",
        felder: "Zeilen: Warengruppe, Einkaufsartikel; Werte: Lager, Bestand Menge, Bestand, Ø Bestand, Umschlag, Reichweite, ΔPL Reichweite, Bestellungen, Lieferzeit, Kapitalbindungskosten",
        format: "ΔPL Tage: Datenbalken positiv #C62828, negativ #00806B" },
    ],
    theme: DK.thema(),
    csv: { name: "lageranalyse_daten.csv", text: () => {
      const z = ["Szenario;Jahr;Monat;Art;Lager;Warengruppe;Einkaufsartikel;Bestand_Monatsende_TEUR;Verbrauchswert_TEUR;Zugangswert_TEUR"];
      const n = ["Ist/Forecast 2027", "Plan 2027", "Ist 2026"];
      ART.forEach(a => a.r.forEach((r, s) => { for (let i = 0; i < 12; i++) z.push([n[s], s === 2 ? 2026 : 2027, i + 1, s === 0 ? (i <= IST_BIS ? "Ist" : "Forecast") : s === 1 ? "Plan" : "Ist",
        DATA.lager[a.lager], WG[a.wg], a.name, fz(r.bestand[i + 1]), fz(r.verbrauch[i]), fz(r.zugang[i])].join(";")); }));
      return z.join("\r\n"); } },
    tabellen: () => {
      const { tab, d, r } = STAND;
      return [
        { titel: "RHB-Bestand zum Monatsende 2027 (T€)", kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"], zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), t0(d.hr[i]), t0(d.plan[i]), t0(d.vj[i])]) },
        { titel: `Lagerkennzahlen Januar–${RAHMEN.monat(S.monat)}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"], zeilen: [["Bestand Stichtag T€", "ende"], ["Ø Bestand T€", "oe"], ["Reichweite Tage", "reichweite"], ["Umschlag", "umschlag"], ["Lagerdauer Tage", "dauer"], ["Kapitalbindungskosten T€", "kbk"]]
          .map(([n, f]) => [n, z1(r.k[f]), z1(r.p[f]), z1(r.v[f])]) },
        { titel: "Artikel", kopf: ["Zeile", "Lager", "Bestand T€", "Ø Bestand", "Umschlag", "Reichweite", "ΔPL Tage", "Bestellungen", "Lieferzeit", "Zinsen T€"],
          zeilen: tab.zeilen.map(z => [z.label.replace(/^[▾▸] /, "").trim(), z.werte.lagername, t0(z.werte.ende), t0(z.werte.oe), z1(z.werte.umschlag), z1(z.werte.reichweite), dl(z.werte.drw, 1), t0(z.werte.best), z1(z.werte.lz), t0(z.werte.kbk)]) },
      ];
    },
  });
  zeichnen();
})();
