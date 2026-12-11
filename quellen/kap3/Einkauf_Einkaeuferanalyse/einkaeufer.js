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
/* Abb. 3.143 „Einkauf: Einkäuferanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   EK-Volumen je Monat und kumuliert 2027 (Ist/Forecast vor Plan, Vorjahr als Strich) und die Tabelle
   Einkäufergruppe › Einkäufer für den kumulierten Zeitraum: Trend, Ist, Plan, Vorjahr, Abweichungen nach Wirkung
   (EK-Volumen: Anstieg ungünstig), Bestellungen, Ø Bestellwert, Saving und Saving-Quote (Ziel 3 %).
   Datenschnitte Warengruppe, Lieferantenland, Monat; Klick auf Gruppe oder Einkäufer filtert die Diagramme, Klick auf
   einen Monat hebt ihn hervor, Esc hebt auf. Daten: einkaeufer.json aus daten_einkaeufer.py. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const WG = DATA.wg, IST_BIS = DATA.ist_bis, GRP = DATA.gruppen, ZIEL = DATA.saving_ziel;
  const EK = DATA.einkaeufer.map(([name, gruppe], b) => ({ b, name, gruppe }));
  const ART = DATA.artikel.map(([name, wg]) => ({ name, wg }));
  const LIEF = DATA.lieferanten.map(([name, ek, land]) => ({ name, ek, land }));
  const Z = DATA.zeilen;                    // [Szenario 0 hr | 1 plan | 2 vj, Monat, Lieferant, Artikel, EK-Volumen, Verhandlungsbasis, Bestellungen]
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { wg: "alle", land: "alle", monat: IST_BIS, auswahl: null };    // auswahl: {typ: "gruppe" | "ek" | "monat", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const mi = v => zahl(v / 1000, 1), t0 = v => zahl(v, 0), t1 = v => zahl(v, 1);
  const pct = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : null);
  const dl = (v, nk, suffix = "") => (v == null || !isFinite(v) ? "–" : delta(v, nk, suffix));
  const pDelta = (a, b) => dl(pct(a, b), 1, NBSP + "%");
  const lage = (a, b) => (b ? `${zahl(Math.abs(pct(a, b)), 1)}${NBSP}% ${a >= b ? "über" : "unter"}` : "ohne");

  /* ---------- Verdichtung: Würfel [Einkäufer][Szenario][Monat] = [EK-Volumen, Verhandlungsbasis, Bestellungen] ---------- */
  function wuerfel() {
    const w = EK.map(() => [0, 1, 2].map(() => Array.from({ length: 12 }, () => [0, 0, 0])));
    Z.forEach(z => {
      if ((S.wg !== "alle" && ART[z[3]].wg !== +S.wg) || (S.land !== "alle" && LIEF[z[2]].land !== +S.land)) return;
      const c = w[LIEF[z[2]].ek][z[0]][z[1]];
      c[0] += z[4]; c[1] += z[5]; c[2] += z[6];
    });
    return w;
  }
  function kennwerte(w, bs) {
    const f = (s, c, von = 0, bis = S.monat) => bs.reduce((x, b) => { for (let i = von; i <= bis; i++) x += w[b][s][i][c]; return x; }, 0);
    const o = { ist: f(0, 0), plan: f(1, 0), vj: f(2, 0), vb: f(0, 1), best: f(0, 2) };
    o.dpl = o.ist - o.plan; o.dplp = pct(o.ist, o.plan); o.dvjp = pct(o.ist, o.vj);
    o.oe = o.best ? o.ist / o.best : null; o.saving = o.vb - o.ist; o.sq = o.vb ? o.saving / o.vb * 100 : null;
    o.trend = Array.from({ length: S.monat + 1 }, (_, i) => f(0, 0, i, i));
    return o;
  }
  function tabelle(w) {
    const zeilen = [], alle = [];
    GRP.forEach((name, g) => {
      const bs = EK.filter(b => b.gruppe === g && w[b.b].some(sz => sz.some(c => c[0]))).map(b => b.b);
      if (!bs.length) return;
      alle.push(...bs);
      zeilen.push({ key: "g" + g, typ: "gruppe", g, bs, label: name, name: "Einkäufergruppe " + name, werte: kennwerte(w, bs) });
      bs.forEach(b => zeilen.push({ key: "b" + b, typ: "ek", g, bs: [b], label: NBSP.repeat(6) + EK[b].name, name: `${EK[b].name} (${name})`, werte: kennwerte(w, [b]) }));
    });
    zeilen.push({ key: "gesamt", summe: true, bs: alle, label: "Gesamt", name: "Gesamt", werte: kennwerte(w, alle) });
    return { zeilen, alle };
  }
  function reihen(w, bs) {
    const r = s => Array.from({ length: 12 }, (_, i) => bs.reduce((x, b) => x + w[b][s][i][0], 0));
    const kum = a => a.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
    const m = { hr: r(0), plan: r(1), vj: r(2) };
    return { m, k: { hr: kum(m.hr), plan: kum(m.plan), vj: kum(m.vj) } };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Warengruppe", "dropdown", { optionen: [["alle", "Alle Warengruppen"], ...WG.map((n, i) => [String(i), n])],
    wert: S.wg, breite: 220, onChange: v => { S.wg = v; neu(); } });
  DK.schnitt(L.filter, "Lieferantenland", "dropdown", { optionen: [["alle", "Alle Länder"], ...DATA.laender.map((n, i) => [String(i), n])],
    wert: S.land, breite: 150, onChange: v => { S.land = v; neu(); } });
  DK.schnitt(L.filter, "Kumuliert bis Monat 2027", "knoepfe", { optionen: MON.slice(0, IST_BIS + 1).map((n, i) => [i, n]), wert: S.monat,
    onChange: v => { S.monat = v; neu(); } });
  const bMon = DK.box("v-monat", 16, 130, 486, 190);
  const bKum = DK.box("v-kum", 522, 130, 486, 190);
  DK.haarlinie(328);
  const bTab = DK.box("v-tabelle", 16, 336, 992, 306);

  /* ---------- Säulen: Plan als Rahmen, Ist/Forecast daneben, Vorjahr als Strich ---------- */
  function saeulen3(ziel, breite, hoehe, d, o) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": o.aria }, ziel);
    const oben = 20, unten = 20, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(20, slot * 0.36);
    const max = Math.max(...d.hr, ...d.plan, ...d.vj, 1e-9) * 1.02, sy = v => oben + PH - v / max * PH;
    const gS = sv("g", { id: o.id + "-saeulen" }, svg), gV = sv("g", { id: o.id + "-vj" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      const p = d.plan[i], a = d.hr[i], v = d.vj[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, gV);
      sv("text", { x: cx, y: Math.min(sy(a), sy(p), sy(v) - 2) - 4, "text-anchor": "middle",
                   style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (i === S.monat ? ";font-weight:bold" : "") }, g, o.fmt(a));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: i === S.monat ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => { S.auswahl = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key === i ? null : { typ: "monat", key: i }; zeichnen(); });
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})${o.name ? ", " + o.name : ""}`,
        `${o.was} ${o.fmt(a)} ${o.einheit} · Plan ${o.fmt(p)} · Vorjahr ${o.fmt(v)}`, `ΔPL ${pDelta(a, p)} · ΔVJ ${pDelta(a, v)}`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Tabelle: Einkäufergruppe › Einkäufer ---------- */
  const SP = [
    { key: "label", titel: "Einkäufergruppe › Einkäufer", breite: 196, id: "sp-name" },
    { key: "trend", titel: "Trend", breite: 64, id: "sp-trend", trend: true },
    { key: "ist", titel: "Ist", breite: 64, fmt: t0 }, { key: "plan", titel: "Plan", breite: 62, fmt: t0 }, { key: "vj", titel: "Vorjahr", breite: 66, fmt: t0 },
    { key: "dpl", titel: "ΔPL", breite: 122, typ: "delta", richtung: -1, nk: 0, textBreite: 56, id: "sp-dpl" },
    { key: "dplp", titel: "ΔPL %", breite: 62, proz: -1 }, { key: "dvjp", titel: "ΔVJ %", breite: 62, proz: -1 },
    { key: "best", titel: "Bestell.", breite: 66, fmt: t0, id: "sp-best" }, { key: "oe", titel: "Ø T€", breite: 58, fmt: t1 },
    { key: "saving", titel: "Saving", breite: 64, fmt: t0, id: "sp-saving" }, { key: "sq", titel: "Saving %", breite: 72, fmt: v => zahl(v, 1), id: "sp-sq" },
  ];
  SP.forEach(s => { if (s.proz) s.fmt = v => delta(v, 1); if (s.trend) s.fmt = () => ""; });
  function tabelleZeichnen(ziel, tab) {
    const a = S.auswahl && S.auswahl.typ !== "monat" ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const t = DK.matrix(ziel, { spalten: SP, zeilen: tab.zeilen, zeilenhoehe: 20, onClick: key => { S.auswahl = S.auswahl && S.auswahl.key === key ? null : { typ: key[0] === "g" ? "gruppe" : "ek", key }; zeichnen(); },
      tooltip: z => [z.name, `Januar–${RAHMEN.monat(S.monat)} 2027: Ist ${t0(z.werte.ist)} T€ · Plan ${t0(z.werte.plan)} · Vorjahr ${t0(z.werte.vj)}`,
        `${t0(z.werte.best)} Bestellungen, Ø ${z.werte.oe == null ? "–" : t1(z.werte.oe)} T€`,
        `Saving ${t0(z.werte.saving)} T€ = ${z.werte.sq == null ? "–" : zahl(z.werte.sq, 1)}${NBSP}% der Verhandlungsbasis (Ziel ${zahl(ZIEL * 100, 1)}${NBSP}%)`,
        "Klick filtert die Diagramme"] });
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = tab.zeilen[r];
      SP.forEach((s, j) => {
        const td = tr.cells[j], v = z.werte[s.key];
        if (s.proz && v != null) { const kl = wirkung(v, s.proz, 1); if (kl !== "neutral") td.style.color = FARBE[kl]; }
        if (s.key === "sq" && v != null) { const kl = wirkung(v - ZIEL * 100, 1, 1); if (kl !== "neutral") td.style.color = FARBE[kl]; }
        if (s.key === "best") td.style.borderLeft = "1px solid var(--linie)";
        if (s.trend) {                                  // Sparkline: Monatswerte Januar bis gewählter Monat, Säulen ab null
          td.textContent = "";
          const n = z.werte.trend.length, mx = Math.max(...z.werte.trend, 1e-9);
          const sp = sv("svg", { width: 48, height: 16, style: "display:block;margin-left:auto" }, td);
          z.werte.trend.forEach((w, i) => { const h = Math.max(w > 0 ? 1 : 0, w / mx * 15); sv("rect", { x: 48 - (n - i) * 8, y: 16 - h, width: 6, height: h, fill: FARBE.ist }, sp); });
        }
      });
      if (z.typ === "gruppe") tr.cells[0].style.fontWeight = "bold";
      if (a && !z.summe && !(z.key === a.key || (a.typ === "gruppe" && z.g === a.g))) tr.classList.add("dk-blass");
    });
    t.tHead.rows[0].cells[8].style.borderLeft = "1px solid var(--linie)";
    return t;
  }

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  const einheitFuer = max => (max >= 3000 ? { e: "Mio. €", f: mi } : { e: "T€", f: t0 });
  function botschaftMonat(r, u, name) {
    const i = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : S.monat, wer = name ? name + ", " : "";
    return passt([`${wer}${RAHMEN.monat(i)}${i <= IST_BIS ? "" : " (Forecast)"}: ${u.f(r.m.hr[i])} ${u.e} – ${lage(r.m.hr[i], r.m.plan[i])} Plan, ${pDelta(r.m.hr[i], r.m.vj[i])} zum Vorjahr`,
                  `${wer}${RAHMEN.monat(i)}: ${u.f(r.m.hr[i])} ${u.e} – ${lage(r.m.hr[i], r.m.plan[i])} Plan`,
                  `${RAHMEN.monat(i)}: ${u.f(r.m.hr[i])} ${u.e}, ${pDelta(r.m.hr[i], r.m.plan[i])} zum Plan`], 486);
  }
  function botschaftKum(r, u, name) {
    const i = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : S.monat, wer = name ? name + ", " : "";
    const bis = i === 0 ? "Januar" : `Jan–${MON[i]}`;
    return passt([`${wer}${bis}: ${u.f(r.k.hr[i])} ${u.e} – ${lage(r.k.hr[i], r.k.plan[i])} Plan; Jahr ${u.f(r.k.hr[11])} (Plan ${u.f(r.k.plan[11])})`,
                  `${bis}: ${u.f(r.k.hr[i])} ${u.e} – ${lage(r.k.hr[i], r.k.plan[i])} Plan; Jahr ${u.f(r.k.hr[11])} (Plan ${u.f(r.k.plan[11])})`,
                  `${bis}: ${u.f(r.k.hr[i])} ${u.e}, ${pDelta(r.k.hr[i], r.k.plan[i])} zum Plan`], 486);
  }
  function botschaftTab(tab) {
    const eks = tab.zeilen.filter(z => z.typ === "ek");
    if (!eks.length) return "Keine Einkäufe in dieser Auswahl";
    const top = eks.slice().sort((a, b) => Math.abs(b.werte.dpl) - Math.abs(a.werte.dpl))[0];
    const sq = eks.filter(z => z.werte.sq != null).sort((a, b) => a.werte.sq - b.werte.sq), min = sq[0], max = sq[sq.length - 1];
    const kurz = z => z.name.replace(/ \(.*$/, "");
    const teil1 = `Größte Planabweichung: ${kurz(top)} ${delta(top.werte.dpl, 0)} T€ (${dl(top.werte.dplp, 1, NBSP + "%")})`;
    return passt([sq.length > 1 ? `${teil1}; Saving-Quote von ${zahl(min.werte.sq, 1)}${NBSP}% (${kurz(min)}) bis ${zahl(max.werte.sq, 1)}${NBSP}% (${kurz(max)}), Ziel ${zahl(ZIEL * 100, 1)}${NBSP}%` : teil1, teil1], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    L.kopfNeu({ untertitel: `EK-Volumen · Januar–${RAHMEN.monat(S.monat)} 2027 kumuliert · Forecast bis Dezember` });
    const w = wuerfel(), tab = tabelle(w);
    const az = S.auswahl && S.auswahl.typ !== "monat" ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const bs = az ? az.bs : tab.alle, name = az ? az.name.replace(/^Einkäufergruppe /, "").replace(/ \(.*$/, "") : "";
    const r = reihen(w, bs);
    const u = einheitFuer(Math.max(...r.k.hr, ...r.k.plan)), um = einheitFuer(Math.max(...r.m.hr, ...r.m.plan) * 6);
    STAND = { tab, r, name };
    let v = DK.visual(bMon, { titel: "EK-Volumen je Monat 2027", einheit: um.e, botschaft: botschaftMonat(r, um, name) });
    saeulen3(v.flaeche, v.breite, v.hoehe, r.m, { id: "mon", aria: "EK-Volumen je Monat", fmt: um.f, einheit: um.e, was: "EK-Volumen", name });
    v = DK.visual(bKum, { titel: "EK-Volumen kumuliert 2027", einheit: u.e, botschaft: botschaftKum(r, u, name) });
    saeulen3(v.flaeche, v.breite, v.hoehe, r.k, { id: "kum", aria: "EK-Volumen kumuliert", fmt: u.f, einheit: u.e, was: "EK-Volumen kumuliert", name });
    v = DK.visual(bTab, { titel: `Einkäufer Januar–${RAHMEN.monat(S.monat)} 2027`, einheit: "EK-Volumen und Saving in T€", botschaft: botschaftTab(tab) });
    tabelleZeichnen(v.flaeche, tab);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", anker: "links", versatz: [560, 0], regel: "SAY – Botschaft vermitteln", titel: "Wer weicht ab, wer verhandelt gut",
        text: "Der Satz über der Tabelle nennt den Einkäufer mit der größten Planabweichung und die Spanne der Saving-Quoten gegenüber dem Ziel von 3 %. Im Original standen zwölf Spalten ohne Aussage." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Wirkung statt Vorzeichen",
        text: "Mehr EK-Volumen als geplant ist rot (Kosten), eine Saving-Quote über Ziel blaugrün. Das Original färbte Mehrvolumen grün und nutzte für ΔPL % eine Rot-Gelb-Grün-Skala; Plan, Ist und Vorjahr folgen jetzt der Notation aller Cockpitseiten." },
      { nr: 3, ziel: "sp-dpl", versatz: [-6, 0], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken mit einem Maßstab",
        text: "ΔPL steht als Zahl mit Balken an einer Nulllinie; alle Einkäufer teilen einen Maßstab. Die Gruppenzeilen sind fett, die Summe steht unten." },
      { nr: 4, ziel: "sp-trend", anker: "links", versatz: [0, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Trend ohne schwarzen Kasten",
        text: "Der Trend zeigt die Monatswerte als kleine Säulen ab null in Anthrazit. Die schwarzen Felder mit blauen Säulen, die grünen Eckmarken und die doppelten Kopfzeilen des Originals entfallen." },
      { nr: 5, ziel: "sp-sq", versatz: [0, -22], regel: "CHECK – Visuelle Integrität", titel: "Saving nachvollziehbar",
        text: "Saving = Verhandlungsbasis − EK-Volumen, Saving-Quote in % der Verhandlungsbasis; die Summe der Einkäufer ergibt die 3,1 % des Start-Cockpits. Im Original passten Saving (173) und Quote (3 %) nicht zu den Einzelwerten, und negative Savings standen ohne Erklärung." },
      { nr: 6, ziel: "v-monat", anker: "links", versatz: [330, 0], regel: "CHECK – Visuelle Integrität", titel: "Diagramme und Tabelle aus einer Quelle",
        text: "Die Säulen zeigen dasselbe EK-Volumen wie die Tabelle und folgen der Auswahl einer Gruppe oder eines Einkäufers. Im Original endeten die Diagramme bei 1,4 Mio. €, während die Tabelle 5,96 Mio. € auswies." },
      { nr: 7, ziel: "v-tabelle", anker: "links", versatz: [700, 0], regel: "CONDENSE – Informationsdichte", titel: "Volumen und Prozess nebeneinander",
        text: "Links das EK-Volumen mit Abweichungen, rechts der Linie die Prozessgrößen: Bestellungen, Ø Bestellwert, Saving. So zeigt eine Zeile Menge, Planung und Verhandlungserfolg eines Einkäufers." },
      { nr: 8, ziel: "sp-name", versatz: [8, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Gruppen nach Beschaffungsfeld",
        text: "Die Einkäufer sind nach Produktionsmaterial, Zukaufteilen und Dienstleistungen gegliedert – überschneidungsfrei und in fester Reihenfolge, statt „Einkäufergr. A/B“ mit „Einkäufer A1“." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Einkauf (Monat, Szenario, Lieferant, Einkaufsartikel, EK-Volumen, Verhandlungsbasis, Bestellungen) wie in der CSV-Datei; Dimension Lieferant mit Einkäufer und Einkäufergruppe.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [0, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) und Datenschnitt (Kachel) für den Monat",
        felder: "Warengruppe, Lieferantenland, Monat", hinweis: "Der Monat begrenzt die kumulierten Measures (DATESYTD), nicht die Zeitachse der Diagramme." },
      { id: "B", ziel: "v-monat", versatz: [-40, 0], titel: "EK-Volumen je Monat", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: EK-Volumen Plan, EK-Volumen Ist/Forecast; Linie bzw. Fehlerbalken: Vorjahr",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F" },
      { id: "C", ziel: "v-kum", versatz: [-40, 0], titel: "EK-Volumen kumuliert", visual: "Gruppiertes Säulendiagramm", felder: "wie B mit kumulierten Measures (TOTALYTD)", format: "wie B" },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Einkäufergruppen und Einkäufer", visual: "Matrix",
        felder: "Zeilen: Einkäufergruppe, Einkäufer; Werte: Sparkline (EK-Volumen nach Monat), Ist, Plan, Vorjahr, ΔPL, ΔPL %, ΔVJ %, Bestellungen, Ø Bestellwert, Saving, Saving-Quote",
        format: "ΔPL: Datenbalken, positiv #C62828, negativ #00806B; Prozentspalten und Saving-Quote: Schriftfarbe nach Wirkung (Quote gegen Ziel 3 %)",
        hinweis: "Saving-Quote = DIVIDE([Verhandlungsbasis] − [EK-Volumen]; [Verhandlungsbasis]); Ø Bestellwert = DIVIDE([EK-Volumen]; [Bestellungen])." },
    ],
    theme: DK.thema(),
    csv: { name: "einkaeuferanalyse_daten.csv", text: () => {
      const z = ["Szenario;Jahr;Monat;Art;Einkaeufergruppe;Einkaeufer;Lieferant;Land;Warengruppe;Einkaufsartikel;EK_Volumen_TEUR;Verhandlungsbasis_TEUR;Bestellungen"];
      const name = ["Ist/Forecast 2027", "Plan 2027", "Ist 2026"];
      Z.forEach(([s, i, li, e, v, vb, n]) => z.push([name[s], s === 2 ? 2026 : 2027, i + 1, s === 0 ? (i <= IST_BIS ? "Ist" : "Forecast") : s === 1 ? "Plan" : "Ist",
        GRP[EK[LIEF[li].ek].gruppe], EK[LIEF[li].ek].name, LIEF[li].name, DATA.laender[LIEF[li].land], WG[ART[e].wg], ART[e].name, fz(v), fz(vb), n].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const { tab, r, name } = STAND, wer = name ? " – " + name : "";
      return [
        { titel: "EK-Volumen je Monat 2027 (T€)" + wer, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr", "kum. Ist/FC", "kum. Plan", "kum. Vorjahr"],
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), t0(r.m.hr[i]), t0(r.m.plan[i]), t0(r.m.vj[i]), t0(r.k.hr[i]), t0(r.k.plan[i]), t0(r.k.vj[i])]) },
        { titel: `Einkäufer Januar–${RAHMEN.monat(S.monat)} 2027 (T€)`, kopf: ["Zeile", "Ist", "Plan", "Vorjahr", "ΔPL", "ΔPL %", "ΔVJ %", "Bestellungen", "Ø T€", "Saving", "Saving %"],
          zeilen: tab.zeilen.map(z => [z.label.trim(), t0(z.werte.ist), t0(z.werte.plan), t0(z.werte.vj), delta(z.werte.dpl, 0), dl(z.werte.dplp, 1), dl(z.werte.dvjp, 1),
            t0(z.werte.best), z.werte.oe == null ? "–" : t1(z.werte.oe), t0(z.werte.saving), z.werte.sq == null ? "–" : zahl(z.werte.sq, 1)]) },
      ];
    },
  });
  zeichnen();
})();
