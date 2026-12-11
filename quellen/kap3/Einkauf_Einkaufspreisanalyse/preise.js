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
/* Abb. 3.144 „Einkauf: Einkaufspreisanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links der Ø EK-Netto-Preis eines Einkaufsartikels je Monat 2027 (Ist/Forecast vor Plan, Vorjahr als Strich; bei der
   Zinklegierung zusätzlich der Börsenpreis), rechts die Brücke des EK-Volumens Januar–Juni vom Vergleichswert über
   Mengen- und Preiseffekt zum Ist, unten Warengruppe › Einkaufsartikel mit Menge, Ø Preis, EK-Volumen und den
   beiden Effekten. Mengeneffekt = Δ Menge × Vergleichspreis (neutral, folgt der Produktion), Preiseffekt = Δ Preis ×
   Ist-Menge (Anstieg ungünstig). Datenschnitte Einkäufer, Lieferantenland, Vergleich (Vorjahr | Plan), Artikel des
   Preisdiagramms. Klick auf eine Warengruppe klappt sie auf und filtert die Brücke, Klick auf einen Artikel zeigt
   zusätzlich seinen Preisverlauf; Esc hebt auf. Daten: preise.json aus daten_preise.py. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const WG = DATA.wg, IST_BIS = DATA.ist_bis, ZINK = DATA.zink;
  const ART = DATA.artikel.map(([id, name, wg, einheit], e) => ({ e, id, name, wg, einheit }));
  const LIEF = DATA.lieferanten.map(([name, ek, land]) => ({ name, ek, land }));
  const Z = DATA.zeilen;                                     // [Szenario 0 hr | 1 plan | 2 vj, Monat, Lieferant, Artikel, Menge, T€]
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const AKTIV = ART.filter(a => Z.some(z => z[3] === a.e)).map(a => a.e);
  const S = { ek: "alle", land: "alle", ref: "vj", art: 0, offen: 0, auswahl: null };   // auswahl: {typ: "wg" | "artikel", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const t0 = v => zahl(v, 0), mi = v => zahl(v / 1000, 1);
  const pct = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : null);
  const dl = (v, nk, suffix = "") => (v == null || !isFinite(v) ? "–" : delta(v, nk, suffix));
  const preisFmt = v => (v == null ? "–" : zahl(v, v >= 100 ? 0 : v >= 10 ? 1 : 2));
  const REF = { vj: { s: 2, name: "Vorjahr", kurz: "VJ" }, plan: { s: 1, name: "Plan", kurz: "PL" } };

  /* ---------- Verdichtung ---------- */
  const passt = z => (S.ek === "alle" || LIEF[z[2]].ek === +S.ek) && (S.land === "alle" || LIEF[z[2]].land === +S.land);
  function wuerfel() {                                       // [Artikel][Szenario][Monat] = [Menge, T€]
    const w = ART.map(() => [0, 1, 2].map(() => Array.from({ length: 12 }, () => [0, 0])));
    Z.forEach(z => { if (passt(z)) { const c = w[z[3]][z[0]][z[1]]; c[0] += z[4]; c[1] += z[5]; } });
    return w;
  }
  function werte(w, arts, einzel = false) {                  // Januar–Juni, Ist gegen Vergleich
    const r = REF[S.ref].s;
    const o = { q: 0, v: 0, qr: 0, vr: 0, me: 0, pe: 0 };
    arts.forEach(e => {
      let q = 0, v = 0, qr = 0, vr = 0;
      for (let i = 0; i <= IST_BIS; i++) { q += w[e][0][i][0]; v += w[e][0][i][1]; qr += w[e][r][i][0]; vr += w[e][r][i][1]; }
      const pr = qr ? vr / qr : 0;
      o.me += qr ? (q - qr) * pr : v - vr;
      o.pe += qr && q ? (v / q - pr) * q : 0;
      o.q += q; o.v += v; o.qr += qr; o.vr += vr;
    });
    o.dv = pct(o.v, o.vr);
    if (einzel) { o.p = o.q ? o.v / o.q * 1000 : null; o.pr = o.qr ? o.vr / o.qr * 1000 : null; o.dp = pct(o.p, o.pr); o.dq = pct(o.q, o.qr); }
    else { o.p = o.pr = o.dp = o.dq = null; o.q = null; }
    return o;
  }
  function tabelle(w) {
    const zeilen = [], alle = [];
    WG.forEach((name, g) => {
      const arts = AKTIV.filter(e => ART[e].wg === g);
      if (!arts.length) return;
      alle.push(...arts);
      const offen = S.offen === g;
      zeilen.push({ key: "w" + g, typ: "wg", wg: g, arts, label: (offen ? "▾ " : "▸ ") + name, name, werte: { ...werte(w, arts), einheit: "" } });
      if (!offen) return;
      arts.map(e => ({ e, k: werte(w, [e], true) })).sort((a, b) => b.k.v - a.k.v)
        .forEach(x => zeilen.push({ key: "a" + x.e, typ: "artikel", wg: g, arts: [x.e], e: x.e, label: NBSP.repeat(6) + ART[x.e].name, name: ART[x.e].name, werte: { ...x.k, einheit: ART[x.e].einheit } }));
    });
    zeilen.push({ key: "gesamt", summe: true, arts: alle, label: "Gesamt", name: "Gesamt", werte: { ...werte(w, alle), einheit: "" } });
    return { zeilen, alle };
  }
  function preisreihe(w, e) {                                // € je Einheit
    const r = s => Array.from({ length: 12 }, (_, i) => (w[e][s][i][0] ? w[e][s][i][1] / w[e][s][i][0] * 1000 : null));
    return { hr: r(0), plan: r(1), vj: r(2) };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Einkäufer", "dropdown", { optionen: [["alle", "Alle Einkäufer"], ...DATA.einkaeufer.map((n, i) => [String(i), n])],
    wert: S.ek, breite: 160, onChange: v => { S.ek = v; neu(); } });
  DK.schnitt(L.filter, "Lieferantenland", "dropdown", { optionen: [["alle", "Alle Länder"], ...DATA.laender.map((n, i) => [String(i), n])],
    wert: S.land, breite: 140, onChange: v => { S.land = v; neu(); } });
  const sRef = DK.schnitt(L.filter, "Vergleich", "knoepfe", { optionen: [["vj", "Vorjahr"], ["plan", "Plan"]], wert: S.ref, onChange: v => { S.ref = v; zeichnen(); } });
  sRef.id = "s-ref";
  const selArt = DK.schnitt(L.filter, "Artikel im Preisdiagramm", "dropdown", { optionen: AKTIV.map(e => [String(e), ART[e].name]), wert: String(S.art), breite: 230,
    onChange: v => { S.art = +v; zeichnen(); } });
  const bPreis = DK.box("v-preis", 16, 130, 486, 190);
  const bBr = DK.box("v-bruecke", 522, 130, 486, 190);
  DK.haarlinie(327);
  const bTab = DK.box("v-tabelle", 16, 334, 992, 308);

  /* ---------- Preisdiagramm: Plan als Rahmen, Ist/Forecast daneben, Vorjahr als Strich, Börse gestrichelt ---------- */
  function preisDiagramm(ziel, breite, hoehe, d, boerse) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Ø EK-Netto-Preis je Monat" }, ziel);
    const rechts = boerse ? 50 : 0, oben = 20, unten = 20, PW = breite - rechts, PH = hoehe - oben - unten, slot = PW / 12, bw = Math.min(16, slot * 0.34);
    const alle = [...d.hr, ...d.plan, ...d.vj, ...(boerse ? boerse.hr : [])].filter(v => v != null);
    const max = Math.max(...alle, 1e-9) * 1.03, sy = v => oben + PH - v / max * PH;
    const gS = sv("g", { id: "preis-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, g = sv("g", {}, gS);
      const p = d.plan[i], a = d.hr[i], v = d.vj[i];
      if (p != null) sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      if (a != null) sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      if (v != null) sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, g);
      if (i === IST_BIS && a != null) sv("text", { x: cx + 1 + bw / 2, y: Math.min(sy(a), p != null ? sy(p) : 1e9, v != null ? sy(v) - 2 : 1e9) - 4, "text-anchor": "middle",
        style: "font-weight:bold;paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, g, preisFmt(a));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: i === IST_BIS ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}), ${ART[S.art].name}`,
        `Ø EK-Netto ${preisFmt(a)} €/${ART[S.art].einheit} · Plan ${preisFmt(p)} · Vorjahr ${preisFmt(v)}`,
        `ΔPL ${dl(pct(a, p), 1, NBSP + "%")} · ΔVJ ${dl(pct(a, v), 1, NBSP + "%")}`, boerse ? `Börsenpreis Zink ${t0(boerse.hr[i])} €/t (Vorjahr ${t0(boerse.vj[i])})` : ""].filter(Boolean));
    }
    sv("line", { x1: 0, x2: PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    if (boerse) {
      const gB = sv("g", { id: "preis-boerse" }, svg);
      sv("polyline", { points: boerse.hr.map((v, i) => `${slot * i + slot / 2},${sy(v)}`).join(" "), fill: "none", stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, gB);
      sv("text", { x: PW + 6, y: sy(boerse.hr[11]) - 8, dy: "0.35em", class: "muted" }, gB, "Börse");
      sv("text", { x: PW + 6, y: sy(boerse.hr[11]) + 8, dy: "0.35em", class: "muted" }, gB, t0(boerse.hr[11]));
    }
  }

  /* ---------- Brücke: Vergleich → Mengeneffekt → Preiseffekt → Ist ---------- */
  function bruecke(ziel, breite, hoehe, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Brücke EK-Volumen" }, ziel);
    const oben = 22, unten = 22, PH = hoehe - oben - unten, slot = breite / 4, bw = Math.min(64, slot * 0.5);
    const mitte = k.vr + k.me, max = Math.max(k.vr, mitte, k.v, 1e-9) * 1.06, sy = v => oben + PH - v / max * PH;
    const sp = [{ key: "ref", label: REF[S.ref].name, von: 0, bis: k.vr, art: "basis" },
                { key: "menge", label: "Mengeneffekt", von: k.vr, bis: mitte, art: "menge" },
                { key: "preis", label: "Preiseffekt", von: mitte, bis: k.v, art: "preis" },
                { key: "ist", label: "Ist", von: 0, bis: k.v, art: "ist" }];
    const g0 = sv("g", { id: "br-saeulen" }, svg);
    sp.forEach((s, i) => {
      const cx = slot * i + slot / 2, y1 = sy(Math.max(s.von, s.bis)), y2 = sy(Math.min(s.von, s.bis)), g = sv("g", {}, g0);
      const d = s.bis - s.von;
      let fill = FARBE.ist, stroke = "none";
      if (s.art === "basis") { fill = S.ref === "vj" ? "var(--py)" : "#FFFFFF"; stroke = S.ref === "vj" ? "none" : "var(--ac)"; }
      if (s.art === "menge") fill = "#A9A9A9";
      if (s.art === "preis") { const wk = wirkung(d, -1, 0); fill = wk === "neutral" ? "#A9A9A9" : FARBE[wk]; }
      sv("rect", { x: cx - bw / 2 + 0.5, y: y1 + 0.5, width: bw - 1, height: Math.max(1, y2 - y1 - 1), fill, stroke, "stroke-width": 1 }, g);
      if (i < 3) { const ny = sy(s.bis); sv("line", { x1: cx + bw / 2, x2: cx + slot - bw / 2, y1: ny, y2: ny, stroke: "#8C8C8C", "stroke-width": 1 }, g); }
      const txt = s.art === "menge" || s.art === "preis" ? delta(d / 1000, 1) : mi(s.bis);
      sv("text", { x: cx, y: y1 - 5, "text-anchor": "middle", style: s.art === "ist" ? "font-weight:bold" : "" }, g, txt);
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, s.label);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      RAHMEN.tooltip(hit, () => [s.label + (STAND && STAND.name ? ", " + STAND.name : ""), s.art === "menge" ? `Δ Menge × Ø Preis ${REF[S.ref].name}: ${delta(d, 0)} T€ (neutral: folgt der Produktion)` :
        s.art === "preis" ? `Δ Ø Preis × Ist-Menge: ${delta(d, 0)} T€ (${d > 0 ? "ungünstig" : "günstig"})` : `EK-Volumen Januar–Juni ${t0(s.bis)} T€`]);
    });
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Tabelle ---------- */
  const spalten = () => {
    const r = REF[S.ref].kurz;
    return [
      { key: "label", titel: "Warengruppe › Einkaufsartikel", breite: 214, id: "sp-name" },
      { key: "einheit", titel: "Einheit", breite: 66, typ: "text" },
      { key: "q", titel: "Menge", breite: 82, fmt: v => zahl(v, v < 1000 ? 1 : 0) }, { key: "dq", titel: `ΔMenge %`, breite: 76, proz: 0, id: "sp-dq" },
      { key: "p", titel: "Ø Preis €", breite: 72, fmt: preisFmt }, { key: "dp", titel: `ΔPreis %`, breite: 70, proz: -1, id: "sp-dp" },
      { key: "v", titel: "Ist T€", breite: 66, fmt: t0 }, { key: "vr", titel: `${r} T€`, breite: 66, fmt: t0 },
      { key: "me", titel: "Mengeneffekt", breite: 124, typ: "delta", richtung: 0, nk: 0, textBreite: 56, id: "sp-me" },
      { key: "pe", titel: "Preiseffekt", breite: 124, typ: "delta", richtung: -1, nk: 0, textBreite: 56, id: "sp-pe" },
    ].map(s => (s.proz != null ? { ...s, fmt: v => delta(v, 1) } : s));
  };
  function tabelleZeichnen(ziel, tab) {
    const SP = spalten(), a = S.auswahl ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const t = DK.matrix(ziel, { spalten: SP, zeilen: tab.zeilen, zeilenhoehe: 18, onClick: klick,
      tooltip: z => [z.name, `Januar–Juni 2027: EK-Volumen ${t0(z.werte.v)} T€ · ${REF[S.ref].name} ${t0(z.werte.vr)} T€ (${dl(z.werte.dv, 1, NBSP + "%")})`,
        z.typ === "artikel" ? `Menge ${zahl(z.werte.q, 1)} ${ART[z.e].einheit} · Ø Preis ${preisFmt(z.werte.p)} € (${REF[S.ref].name} ${preisFmt(z.werte.pr)} €)` : "Menge und Preis nur je Artikel (verschiedene Einheiten)",
        `Mengeneffekt ${delta(z.werte.me, 0)} T€ · Preiseffekt ${delta(z.werte.pe, 0)} T€`, z.typ === "wg" ? "Klick klappt die Artikel auf und filtert die Brücke" : "Klick filtert Brücke und Preisdiagramm"] });
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = tab.zeilen[r];
      SP.forEach((s, j) => { const v = z.werte[s.key]; if (s.proz && v != null) { const kl = wirkung(v, s.proz, 1); if (kl !== "neutral") tr.cells[j].style.color = FARBE[kl]; } });
      tr.cells[6].style.borderLeft = "1px solid var(--linie)";
      if (z.typ === "wg") tr.cells[0].style.fontWeight = "bold";
      if (a && !z.summe && !(z.key === a.key || (a.typ === "wg" && z.wg === a.wg))) tr.classList.add("dk-blass");
    });
    t.tHead.rows[0].cells[6].style.borderLeft = "1px solid var(--linie)";
  }
  function klick(key) {
    if (key[0] === "w") { const g = +key.slice(1); if (S.auswahl && S.auswahl.key === key) S.auswahl = null; else { S.auswahl = { typ: "wg", key }; S.offen = g; } }
    else { if (S.auswahl && S.auswahl.key === key) S.auswahl = null; else { S.auswahl = { typ: "artikel", key }; S.art = +key.slice(1); selArt.value = String(S.art); } }
    zeichnen();
  }

  /* ---------- Botschaften ---------- */
  const passtT = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaftPreis(d, boerse) {
    const a = ART[S.art], ist = d.hr[IST_BIS], p = d.plan[IST_BIS], v = d.vj[IST_BIS];
    if (ist == null) return "Kein Bezug im Juni 2027";
    const zus = boerse ? `; Börse ${dl(pct(boerse.hr[IST_BIS], boerse.vj[IST_BIS]), 1, NBSP + "%")} zum Vorjahr` : "";
    return passtT([`Juni: ${preisFmt(ist)} €/${a.einheit} – ${dl(pct(ist, p), 1, NBSP + "%")} zum Plan, ${dl(pct(ist, v), 1, NBSP + "%")} zum Vorjahr${zus}`,
                   `Juni: ${preisFmt(ist)} €/${a.einheit}, ${dl(pct(ist, p), 1, NBSP + "%")} zum Plan, ${dl(pct(ist, v), 1, NBSP + "%")} zum Vorjahr`], 486);
  }
  function botschaftBruecke(k, name) {
    const wer = name ? name + ": " : "", tot = k.v - k.vr;
    const anteil = tot ? Math.round(k.pe / tot * 100) : 0;
    return passtT([`${wer}${delta(tot / 1000, 1)} Mio. € zum ${REF[S.ref].name}, davon Preiseffekt ${delta(k.pe / 1000, 1)} Mio. €${tot > 0 && k.pe > 0 ? ` (${anteil}${NBSP}%)` : ""}`,
                   `${wer}Preiseffekt ${delta(k.pe / 1000, 1)}, Mengeneffekt ${delta(k.me / 1000, 1)} Mio. €`], 486);
  }
  function botschaftTab(w, tab) {
    const arts = AKTIV.map(e => ({ e, k: werte(w, [e], true) })).sort((a, b) => b.k.pe - a.k.pe);
    const top = arts[0], low = arts[arts.length - 1], ges = tab.zeilen[tab.zeilen.length - 1].werte;
    return passtT([`Preiseffekt gesamt ${delta(ges.pe, 0)} T€ zum ${REF[S.ref].name}; am stärksten ${ART[top.e].name} ${delta(top.k.pe, 0)} T€ (${dl(top.k.dp, 1, NBSP + "%")} je ${ART[top.e].einheit}), günstigster ${ART[low.e].name} ${delta(low.k.pe, 0)} T€`,
                   `Preiseffekt gesamt ${delta(ges.pe, 0)} T€; am stärksten ${ART[top.e].name} ${delta(top.k.pe, 0)} T€ (${dl(top.k.dp, 1, NBSP + "%")})`], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    L.kopfNeu({ untertitel: `Ø EK-Netto-Preise · Januar–Juni 2027 gegenüber ${REF[S.ref].name} · Forecast bis Dezember` });
    const w = wuerfel(), tab = tabelle(w);
    const az = S.auswahl ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const k = werte(w, az ? az.arts : tab.alle, !!(az && az.typ === "artikel")), name = az ? az.name : "";
    STAND = { w, tab, k, name };
    const d = preisreihe(w, S.art), boerse = S.art === 0 ? ZINK : null;
    let v = DK.visual(bPreis, { titel: `Ø EK-Netto-Preis ${ART[S.art].name} 2027`, einheit: `€/${ART[S.art].einheit}`, botschaft: botschaftPreis(d, boerse) });
    preisDiagramm(v.flaeche, v.breite, v.hoehe, d, boerse);
    v = DK.visual(bBr, { titel: `EK-Volumen Januar–Juni, ${REF[S.ref].name} zu Ist`, einheit: "Mio. €", botschaft: botschaftBruecke(k, name) });
    bruecke(v.flaeche, v.breite, v.hoehe, k);
    v = DK.visual(bTab, { titel: "Preis- und Mengeneffekte nach Warengruppen und Einkaufsartikeln", einheit: "Januar–Juni 2027", botschaft: botschaftTab(w, tab), abstand: 2 });
    tabelleZeichnen(v.flaeche, tab);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Der Preistreiber steht im Satz",
        text: "Über der Tabelle stehen Preiseffekt gesamt, der stärkste Treiber (Zinklegierung) und der günstigste Artikel. Im Original mussten Preis-, Mengen- und Volumenänderungen aus drei Zeilen je Artikel abgelesen werden." },
      { nr: 2, ziel: "v-bruecke", versatz: [0, 20], regel: "EXPRESS – Passende Darstellung", titel: "Brücke statt Prozentspalten",
        text: "Die Brücke zerlegt die Veränderung des EK-Volumens in Mengen- und Preiseffekt; beide addieren sich genau zur Differenz. Das Original zeigte ΔVJ % Preis und ΔVJ % Menge je Artikel ohne Summe – der Anteil des Preises am Anstieg blieb offen." },
      { nr: 3, ziel: "sp-pe", versatz: [-6, 0], regel: "UNIFY – Semantische Notation", titel: "Nur der Preis wird bewertet",
        text: "Der Preiseffekt ist rot (teurer) oder blaugrün (billiger), der Mengeneffekt grau: Mehrmengen folgen der Produktion und sind keine Leistung des Einkaufs. Das Original färbte Preis und Menge mal rot, mal grün, mal blau ohne erkennbare Regel." },
      { nr: 4, ziel: "preis-boerse", anker: "links", versatz: [10, -20], regel: "EXPRESS – Passende Darstellung", titel: "Börsenpreis im selben Maßstab",
        text: "Für die Zinklegierung steht der Börsenpreis als gestrichelte Linie über den Preissäulen – im selben Maßstab in €/t. Das Original verglich prozentuale Veränderungen mit dem absoluten Zinkpreis auf einer zweiten Achse." },
      { nr: 5, ziel: "v-preis", versatz: [0, 20], regel: "CHECK – Visuelle Integrität", titel: "Ein Preis je Artikel und Einheit",
        text: "Preise gibt es nur je Artikel (€/t, €/Stk, €/h); Warengruppen und Gesamt zeigen keine Durchschnittspreise über verschiedene Einheiten. Im Original stand ein „Ø EK-Netto“ von 9,86 € für die Gesamtheit aller Artikel." },
      { nr: 6, ziel: "sp-dq", versatz: [-40, 18], regel: "CONDENSE – Informationsdichte", titel: "Eine Zeile je Artikel",
        text: "Menge, Ø Preis, EK-Volumen und Effekte stehen nebeneinander in einer Zeile statt in drei Zeilen je Artikel; Artikel klappen je Warengruppe auf (im Druck die Metalle)." },
      { nr: 7, ziel: "s-ref", versatz: [4, -18], regel: "STRUCTURE – Inhalte ordnen", titel: "Vergleich wählbar",
        text: "Der Schalter wechselt den Vergleich zwischen Vorjahr und Plan für Brücke und Tabelle. Die Linien „POG“ und „Ø Marktpreise“ des Originals ersetzt der Planpreis als Rahmen und der Börsenpreis als Linie." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Doppelachse und Stempel",
        text: "Zweite Achse, gelb-orange Säulenpaare, Gitternetz, Legenden und Stempel entfallen; die Filterfelder Organisation, Bestelltyp, Produktgruppe, Region und Jahr ebenso." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Einkauf (Monat, Szenario, Lieferant, Einkaufsartikel, Menge, EK-Volumen) wie in der CSV-Datei; Tabelle Börsenpreis Zink je Monat.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [0, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown, Kachel)", felder: "Einkäufer, Lieferantenland, Vergleich (getrennte Tabelle Vorjahr | Plan), Einkaufsartikel",
        hinweis: "Der Vergleich schaltet die Referenz-Measures per SELECTEDVALUE um." },
      { id: "B", ziel: "v-preis", versatz: [-40, 0], titel: "Preisentwicklung", visual: "Gruppiertes Säulendiagramm mit Linie (Linien- und gruppiertes Säulendiagramm, eine Achse)",
        felder: "X: Monat; Säulen: Ø Preis Plan, Ø Preis Ist/Forecast = DIVIDE([EK-Volumen]; [Menge]); Linie: Börsenpreis; Vorjahr als Fehlerbalken",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F, Börse gestrichelt #1A1A1A; sekundäre Achse aus" },
      { id: "C", ziel: "v-bruecke", versatz: [-40, 0], titel: "Brücke Menge/Preis", visual: "Wasserfalldiagramm",
        felder: "Kategorien: Vergleichswert, Mengeneffekt, Preiseffekt, Ist (Hilfstabelle); Werte: Measures je Kategorie",
        format: "Anstieg #C62828 beim Preiseffekt, Mengeneffekt #A9A9A9, Summen #3A3F44",
        hinweis: "Mengeneffekt = SUMX(Artikel; ([Menge] − [Menge Ref]) × [Preis Ref]); Preiseffekt = SUMX(Artikel; ([Preis] − [Preis Ref]) × [Menge])." },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Warengruppen und Artikel", visual: "Matrix",
        felder: "Zeilen: Warengruppe, Einkaufsartikel; Werte: Einheit, Menge, ΔMenge %, Ø Preis, ΔPreis %, EK-Volumen Ist und Referenz, Mengeneffekt, Preiseffekt",
        format: "Effekte als Datenbalken (Preis: positiv #C62828, negativ #00806B; Menge: #A9A9A9)", hinweis: "Menge und Preis auf Warengruppenebene ausblenden (ISINSCOPE)." },
    ],
    theme: DK.thema(),
    csv: { name: "einkaufspreisanalyse_daten.csv", text: () => {
      const z = ["Szenario;Jahr;Monat;Art;Warengruppe;Einkaufsartikel;Einheit;Lieferant;Menge;EK_Volumen_TEUR"];
      const name = ["Ist/Forecast 2027", "Plan 2027", "Ist 2026"];
      Z.forEach(([s, i, li, e, q, v]) => z.push([name[s], s === 2 ? 2026 : 2027, i + 1, s === 0 ? (i <= IST_BIS ? "Ist" : "Forecast") : s === 1 ? "Plan" : "Ist",
        WG[ART[e].wg], ART[e].name, ART[e].einheit, LIEF[li].name, fz(q), fz(v)].join(";")));
      z.push(""); z.push("Boersenpreis Zink EUR/t;" + MON.map((m, i) => `${m} 2027 ${ZINK.hr[i]} (VJ ${ZINK.vj[i]})`).join(";") + `;Plan 2027 ${ZINK.plan}`);
      return z.join("\r\n"); } },
    tabellen: () => {
      const { tab, k, w } = STAND, d = preisreihe(w, S.art);
      return [
        { titel: `Ø EK-Netto-Preis ${ART[S.art].name} (€/${ART[S.art].einheit})`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"].concat(S.art === 0 ? ["Börse"] : []),
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), preisFmt(d.hr[i]), preisFmt(d.plan[i]), preisFmt(d.vj[i])].concat(S.art === 0 ? [t0(ZINK.hr[i])] : [])) },
        { titel: `Brücke EK-Volumen Januar–Juni (T€)`, kopf: ["Schritt", "T€"], zeilen: [[REF[S.ref].name, t0(k.vr)], ["Mengeneffekt", delta(k.me, 0)], ["Preiseffekt", delta(k.pe, 0)], ["Ist", t0(k.v)]] },
        { titel: "Warengruppen und Artikel", kopf: ["Zeile", "Einheit", "Menge", "ΔMenge %", "Ø Preis €", "ΔPreis %", "Ist T€", "Referenz T€", "Mengeneffekt", "Preiseffekt"],
          zeilen: tab.zeilen.map(z => [z.label.replace(/^[▾▸] /, "").trim(), z.werte.einheit || "", z.werte.q == null ? "–" : zahl(z.werte.q, 1), dl(z.werte.dq, 1), preisFmt(z.werte.p), dl(z.werte.dp, 1),
            t0(z.werte.v), t0(z.werte.vr), delta(z.werte.me, 0), delta(z.werte.pe, 0)]) },
      ];
    },
  });
  zeichnen();
})();
