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
/* Abb. 3.138 „Einkauf: Start-Cockpit“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Einstieg in das Einkaufs-Controlling: fünf Kernkennzahlen als Bullet-Charts (EK-Volumen je FTE, Saving-Quote,
   Kosten je Bestellvorgang, Liefertreue und Lieferzeit der Lieferanten), das kumulierte EK-Volumen 2027 gegen Plan
   und Vorjahr und rechts die Navigation zu den Einkaufsanalysen (Abb. 3.139–3.149) und den übrigen Bereichen.
   Daten: start_einkauf.json aus daten_start_einkauf.py (Basismodell + Bereichsmodul Einkauf). Datenschnitt
   Warengruppe: EK-Volumen, Saving-Quote, Liefertreue und Lieferzeit je Warengruppe; EK-Volumen je FTE und Kosten je
   Bestellvorgang gelten für den gesamten Einkauf. Klick auf eine Kennzahl oder einen Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const WG = DATA.wg, Rh = DATA.reihen, H1 = DATA.h1, GES = DATA.gesamt, ZIEL = DATA.ziele, IST_BIS = DATA.ist_bis;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { wg: "alle", auswahl: null };            // auswahl: {typ: "kz" | "monat", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };

  /* ---------- Daten nach Warengruppe ---------- */
  const gruppen = () => (S.wg === "alle" ? WG.map((_, i) => i) : [+S.wg]);
  const reihe = sz => Array.from({ length: 12 }, (_, i) => gruppen().reduce((s, g) => s + Rh[sz][g][i], 0));
  const kumuliert = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
  const h1 = (sz, gs = gruppen()) => gs.reduce((s, g) => s.map((v, j) => v + H1[sz][g][j]), [0, 0, 0, 0, 0, 0]);
  const wgName = () => (S.wg === "alle" ? "alle Warengruppen" : WG[+S.wg]);
  const pc = v => zahl(v * 100, 1) + NBSP + "%";
  const mi = v => zahl(v / 1000, 1);
  const pDelta = (a, b) => delta((a - b) / Math.abs(b) * 100, 1, NBSP + "%");

  function kennzahlen() {
    const alle = WG.map((_, i) => i);
    const x = { ist: h1("ist"), plan: h1("plan"), vj: h1("vj") };          // [VB, EK, Best., Lief., pünktl., LZ-Tage]
    const g = { ist: h1("ist", alle), plan: h1("plan", alle), vj: h1("vj", alle) };
    const gesamt = S.wg === "alle" ? "" : ", gesamt";
    const nur = S.wg === "alle" ? "" : "Gilt für den gesamten Einkauf (nicht je Warengruppe)";
    const fte = sz => g[sz][1] / GES[sz].fte, kb = sz => GES[sz].kosten * 1000 / g[sz][2];
    const sq = sz => (x[sz][0] - x[sz][1]) / x[sz][0];
    return [
      { key: "fte", label: "EK-Volumen je FTE", einheit: "Mio. €, Einkauf" + gesamt, ist: fte("ist"), plan: fte("plan"), vj: fte("vj"),
        fmt: v => zahl(v / 1000, 2), richtung: 1,
        hinweis: nur || `EK-Volumen ${mi(g.ist[1])} Mio. € / Ø ${zahl(GES.ist.fte, 2)} FTE der Kostenstelle Einkauf` },
      { key: "saving", label: "Saving-Quote", einheit: "% der Verhandlungsbasis", ist: sq("ist"), plan: sq("plan"), vj: sq("vj"),
        fmt: pc, prozent: true, richtung: 1, hinweis: `Saving ${zahl((x.ist[0] - x.ist[1]) / 1000, 2)} Mio. €; Plan = Ziel 2027 (${pc(ZIEL.saving_quote)})` },
      { key: "kosten", label: "Kosten je Bestellung", einheit: "€, Bestellvorgang" + gesamt, ist: kb("ist"), plan: kb("plan"), vj: kb("vj"),
        fmt: v => zahl(v, 0), richtung: -1,
        hinweis: nur || `Kosten Einkauf ${zahl(GES.ist.kosten, 0)} T€ / ${zahl(g.ist[2], 0)} Bestellungen` },
      { key: "treue", label: "Liefertreue", einheit: "%, Lieferanten", ist: x.ist[4] / x.ist[3], plan: ZIEL.liefertreue_lieferanten,
        vj: x.vj[4] / x.vj[3], fmt: pc, prozent: true, richtung: 1,
        hinweis: `${zahl(x.ist[4], 0)} von ${zahl(x.ist[3], 0)} Lieferungen pünktlich; Plan = Ziel 2027` },
      { key: "zeit", label: "Lieferzeit", einheit: "Tage, Ø Lieferanten", ist: x.ist[5] / x.ist[3], plan: ZIEL.lieferzeit_lieferanten,
        vj: x.vj[5] / x.vj[3], fmt: v => zahl(v, 1), richtung: -1, hinweis: "Bestellung bis Wareneingang; Plan = Ziel 2027" },
    ];
  }

  /* ---------- EK-Volumen kumuliert ---------- */
  function volumen() {
    const out = {};
    ["hr", "plan", "vj"].forEach(sz => { const m = reihe(sz); out[sz] = { m, kum: kumuliert(m) }; });
    return out;
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], navigation: "spalte",
                           untertitel: "Alle Warengruppen · Januar–Juni 2027 kumuliert" });
  const W = L.inhalt.b;
  DK.schnitt(L.filter, "Warengruppe", "dropdown", {
    optionen: [["alle", "Alle Warengruppen"], ...WG.map((n, i) => [String(i), n])], wert: S.wg, breite: 290,
    onChange: w => { S.wg = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Zeitraum");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027 kumuliert, Forecast bis Dezember");
  const bKz = DK.box("v-kennzahlen", 16, 130, W, 246);
  DK.haarlinie(384, 16, 1024 - 16 - W);
  const bEk = DK.box("v-volumen", 16, 392, W, 250);

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  function botschaftKz(z) {
    const k = Object.fromEntries(z.map(x => [x.key, x]));
    const dt = (x, r) => (x.prozent ? delta((x.ist - r) * 100, 1, NBSP + "%-Pkt.") : pDelta(x.ist, r));
    if (S.auswahl && S.auswahl.typ === "kz") {
      const x = k[S.auswahl.key];
      return passt([`${x.label}: ${x.fmt(x.ist)} ${x.einheit.split(",")[0]}, ${dt(x, x.plan)} gegenüber ${x.key === "fte" || x.key === "kosten" ? "Plan" : "Ziel"} und ${dt(x, x.vj)} gegenüber Vorjahr`,
                    `${x.label}: ${x.fmt(x.ist)}, ${dt(x, x.plan)} zum Plan, ${dt(x, x.vj)} zum Vorjahr`], W);
    }
    const wer = S.wg === "alle" ? "" : WG[+S.wg] + ": ";
    return passt([
      `${wer}Liefertreue ${pc(k.treue.ist)} statt ${pc(k.treue.plan)} Ziel, Lieferzeit ${zahl(k.zeit.ist, 1)} Tage – Saving-Quote ${pc(k.saving.ist)} (Ziel ${pc(k.saving.plan)})`,
      `${wer}Liefertreue ${pc(k.treue.ist)} statt ${pc(k.treue.plan)} Ziel, Saving-Quote ${pc(k.saving.ist)}`], W);
  }
  function botschaftEk(d) {
    if (S.auswahl && S.auswahl.typ === "monat") {
      const i = S.auswahl.key, art = i <= IST_BIS ? "Ist" : "Forecast";
      return passt([`${RAHMEN.monat(i)} 2027 (${art}): kumuliert ${mi(d.hr.kum[i])} Mio. €, ${pDelta(d.hr.kum[i], d.plan.kum[i])} zum Plan und ${pDelta(d.hr.kum[i], d.vj.kum[i])} zum Vorjahr`,
                    `${RAHMEN.monat(i)}: ${mi(d.hr.kum[i])} Mio. € (Plan ${mi(d.plan.kum[i])}, Vorjahr ${mi(d.vj.kum[i])})`], W);
    }
    const wer = S.wg === "alle" ? "" : WG[+S.wg] + ": ";
    const h = d.hr.kum[IST_BIS], p = d.plan.kum[IST_BIS], j = d.hr.kum[11], pj = d.plan.kum[11];
    const lage = (a, b) => (a >= b ? "über" : "unter");
    return passt([`${wer}Januar–Juni ${pDelta(h, p).replace(/^[+−]/, "")} ${lage(h, p)} Plan, Hochrechnung 2027 ${mi(j)} Mio. € – ${pDelta(j, pj).replace(/^[+−]/, "")} ${lage(j, pj)} Plan (${mi(pj)})`,
                  `${wer}Jan–Jun ${pDelta(h, p)} zum Plan, Jahr ${mi(j)} Mio. € (${pDelta(j, pj)} zum Plan)`], W);
  }

  /* ---------- Säulen: EK-Volumen kumuliert (Plan als Rahmen, Ist/Forecast daneben), Vorjahr als Strich ---------- */
  function ekDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "EK-Volumen kumuliert 2027" }, ziel);
    const rechts = 104, oben = 22, unten = 22, PW = breite - rechts, PH = hoehe - oben - unten;
    const max = Math.max(...d.hr.kum, ...d.plan.kum, ...d.vj.kum) * 1.04;
    const sy = v => oben + PH - v / max * PH, slot = PW / 12, bw = Math.min(22, slot * 0.38);
    const gS = sv("g", { id: "ek-saeulen" }, svg), gV = sv("g", { id: "ek-vj" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      const p = d.plan.kum[i], a = d.hr.kum[i], v = d.vj.kum[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1),
                   fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, gV);
      sv("text", { x: cx + 1 + bw / 2, y: Math.min(sy(a), sy(p), sy(v) - 2) - 5, "text-anchor": "middle",
                   style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (i === IST_BIS ? ";font-weight:bold" : "") }, g, mi(a));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: i === IST_BIS ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}), ${wgName()}`,
        `EK-Volumen kumuliert ${mi(a)} Mio. € · Plan ${mi(p)} · Vorjahr ${mi(v)}`,
        `Im Monat ${mi(d.hr.m[i])} Mio. € · Plan ${mi(d.plan.m[i])} · Vorjahr ${mi(d.vj.m[i])}`,
        `ΔPL ${pDelta(a, p)} · ΔVJ ${pDelta(a, v)}`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    // Jahreswerte direkt rechts beschriftet: Plan und Vorjahr Dezember (ausweichen, wenn zu nah)
    const gJ = sv("g", { id: "ek-jahr" }, svg);
    let yp = sy(d.plan.kum[11]), yv = sy(d.vj.kum[11]);
    if (yv - yp < 18) { const m = (yp + yv) / 2; yp = m - 9; yv = m + 9; }
    sv("text", { x: PW + 10, y: yp, dy: "0.35em" }, gJ, "Plan " + mi(d.plan.kum[11]));
    sv("text", { x: PW + 10, y: yv, dy: "0.35em", class: "muted" }, gJ, "Vorjahr " + mi(d.vj.kum[11]));
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${S.wg === "alle" ? "Alle Warengruppen" : WG[+S.wg]} · Januar–Juni 2027 kumuliert` });
    const z = kennzahlen();
    let v = DK.visual(bKz, { titel: "Kernkennzahlen Einkauf Januar–Juni 2027", einheit: "Ist gegenüber Plan bzw. Ziel und Vorjahr", botschaft: botschaftKz(z) });
    RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: z, labelBreite: 196,
      spalten: [["Ist", 74], ["ΔPL", 104], ["ΔVJ", 104]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: k => waehlen("kz", k) });
    const d = volumen();
    v = DK.visual(bEk, { titel: "EK-Volumen kumuliert 2027", einheit: "Mio. €", botschaft: botschaftEk(d) });
    ekDiagramm(v.flaeche, v.breite, v.hoehe, d);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", anker: "links", versatz: [560, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Unter jedem Titel steht, was die Zahlen bedeuten: Liefertreue weit unter Ziel, Saving-Quote im Ziel; EK-Volumen im Halbjahr über, in der Hochrechnung unter Plan. Die Sätze werden aus den Daten berechnet und folgen dem Datenschnitt. Das Original zeigte nur Werte in Rot oder Grün." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Szenarien und Wirkung einheitlich",
        text: "Ist anthrazit, Plan als Strich bzw. Rahmen, Vorjahr hellgrau, Forecast grau; Abweichungen blaugrün (günstig) oder rot (ungünstig) nach ihrer Wirkung – eine längere Lieferzeit und höhere Kosten je Bestellung sind ungünstig. Im Original waren Plan blau, Vorjahr grau, Ist schwarz, und die Lieferzeit stand grün neben der roten Liefertreue." },
      { nr: 3, ziel: "bu-saving", anker: "links", versatz: [196, -14], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts statt Balken mit Linie",
        text: "Jede Kennzahl ist ein Bullet-Chart: schmaler Ist-Balken, Vorjahr als breiter grauer Balken, Plan bzw. Ziel als Strich – rechts Ist und die Abweichungen als Zahl. Im Original lag eine rote Linie unbekannter Bedeutung über jedem Balken, und die Achsen begannen teils unter null (Saving-Quote ab −1 %)." },
      { nr: 4, ziel: "bu-kopf", versatz: [-330, 0], regel: "CONDENSE – Informationsdichte", titel: "Fünf Kennzahlen in einem Visual",
        text: "Die fünf Kennzahlen stehen untereinander mit gemeinsamen Spalten für Ist, ΔPL und ΔVJ. Das Original verteilte sie auf fünf Einzeldiagramme mit eigenen Achsen und Zahlenformaten (0,00 neben 0 % und 50,000)." },
      { nr: 5, ziel: "bu-kosten", versatz: [-150, -14], regel: "CHECK – Visuelle Integrität", titel: "Eine Zahlenbasis",
        text: "Alle Werte kommen aus dem gemeinsamen Datenmodell des Cockpits: EK-Volumen 71,5 Mio. €, Liefertreue 73,5 % und Saving-Quote 3,1 % sind dieselben Zahlen wie in Einkaufs-, Lieferanten- und Konditionenanalyse. Die Werte des Originals – 209 T€ EK-Volumen je Mitarbeiter und 8,42 € je Bestellvorgang – passten nicht zu einem Einkaufsvolumen von über 70 Mio. € im Halbjahr." },
      { nr: 6, ziel: "ek-saeulen", anker: "links", versatz: [40, 4], regel: "EXPRESS – Passende Darstellung", titel: "Kumulierte Säulen mit Forecast",
        text: "Das kumulierte EK-Volumen steht als Säule vor dem Plan (Rahmen), das Vorjahr als Strich; Juli bis Dezember zeigt der Forecast in Grau. Plan- und Vorjahreswert des Jahres stehen direkt am Ende der Reihe statt in einer Legende. Im Original endete das Ist im Juni ohne Hochrechnung, der Plan war eine durchgehende Linie." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel, Schatten und Verläufe",
        text: "Stempel „BI-Controlling“, Info-Symbol, blaue Verlaufsflächen und schattierte Schaltflächen entfallen. Der Kopf zeigt die Brotkrume „Bereich › Seite“ und den Stand; die Reiter „Operativ, Strategisch, Planung“ ersetzt die Navigation zu den Bereichen." },
      { nr: 8, ziel: "rh-nav-liste", anker: "links", versatz: [-4, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Navigation als gegliederte Liste",
        text: "Rechts stehen die elf Einkaufsanalysen in der Reihenfolge des Buches und darunter die übrigen Bereiche – als Links statt 13 schattierter Schaltflächen in vier Gruppen. „Kosten“ und „Kommentar“ haben keine eigene Seite und entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Einkauf (Monat, Szenario, Lieferant, Einkaufsartikel, Verhandlungsbasis, EK-Netto, Bestellungen, Lieferungen, pünktlich, Lieferzeit-Tage) mit den Dimensionen Warengruppe, Lieferant und Einkäufer; Kosten und FTE der Kostenstelle Einkauf aus der Kostenstellenrechnung.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche mit Seitennavigation zum Startmenü, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", titel: "Datenschnitt Warengruppe", visual: "Datenschnitt (Dropdown, Einfachauswahl)",
        felder: "Warengruppe; Wert „Alle“ über „Alle auswählen“", hinweis: "EK-Volumen je FTE und Kosten je Bestellung per „Interaktionen bearbeiten“ vom Datenschnitt ausnehmen." },
      { id: "C", ziel: "v-kennzahlen", versatz: [-60, 0], titel: "Kernkennzahlen als Bullet-Charts", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Werte: Vorjahr (breiter Balken #C9C9C9) und Ist (#3A3F44, Überlappung 100 %); Fehlerbalken: Plan bzw. Ziel als Strich; Tabelle rechts: Ist, ΔPL, ΔVJ",
        format: "Bedingte Schriftfarbe der Abweichungen nach Wirkung (Lieferzeit und Kosten je Bestellung: Anstieg ungünstig): #00806B / #C62828",
        hinweis: "Measures: Saving-Quote = DIVIDE([Verhandlungsbasis] − [EK-Volumen]; [Verhandlungsbasis]); Liefertreue = DIVIDE([pünktlich]; [Lieferungen]); Kosten je Bestellung = DIVIDE([Kosten Einkauf] × 1000; [Bestellungen])." },
      { id: "D", ziel: "v-volumen", versatz: [-60, 0], titel: "EK-Volumen kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: EK-Volumen kumuliert Plan, EK-Volumen kumuliert Ist/Forecast (Measure mit DATESYTD); Linie: Vorjahr",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Monat ≤ Stichtag); Überlappung 30 %",
        hinweis: "Plan- und Vorjahreswert des Jahres als Datenbeschriftung nur am letzten Punkt (Reihenbeschriftung)." },
      { id: "E", ziel: "rh-nav-liste", anker: "links", versatz: [-4, 0], titel: "Navigation", visual: "Seitennavigator bzw. Schaltflächen mit Aktion „Seitennavigation“",
        felder: "Analyseseiten des Einkaufs, Start-Cockpits der übrigen Bereiche, Startmenü", format: "Text 10,5 pt, unterstrichen, ohne Füllung und Schatten" },
    ],
    theme: DK.thema(),
    csv: { name: "start_cockpit_einkauf_daten.csv", text: () => {
      const z = ["Szenario;Jahr;Monat;Art;Warengruppe;EK_Volumen_TEUR"];
      const name = { hr: "Ist/Forecast 2027", plan: "Plan 2027", vj: "Ist 2026" };
      ["hr", "plan", "vj"].forEach(sz => { for (let i = 0; i < 12; i++) WG.forEach((w, g) => {
        const art = sz === "hr" ? (i <= IST_BIS ? "Ist" : "Forecast") : sz === "plan" ? "Plan" : "Ist";
        z.push([name[sz], sz === "vj" ? 2026 : 2027, i + 1, art, w, String(Rh[sz][g][i]).replace(".", ",")].join(";"));
      }); });
      z.push("");
      z.push("Szenario Jan–Jun;Warengruppe;Verhandlungsbasis_TEUR;EK_Volumen_TEUR;Bestellungen;Lieferungen;Lieferungen_puenktlich;Lieferzeit_Tage_Summe");
      ["ist", "plan", "vj"].forEach(sz => WG.forEach((w, g) => z.push([sz === "ist" ? "Ist 2027" : sz === "plan" ? "Plan 2027" : "Ist 2026", w,
        ...H1[sz][g].map(v => String(v).replace(".", ","))].join(";"))));
      ["ist", "plan", "vj"].forEach(sz => z.push(`Kostenstelle Einkauf ${sz === "ist" ? "Ist 2027" : sz === "plan" ? "Plan 2027" : "Ist 2026"};Kosten_TEUR ${String(GES[sz].kosten).replace(".", ",")};FTE ${String(GES[sz].fte).replace(".", ",")}`));
      return z.join("\r\n"); } },
    tabellen: () => {
      const z = kennzahlen(), d = volumen();
      const dt = (x, r) => (x.prozent ? delta((x.ist - r) * 100, 1) + " %-Pkt." : delta((x.ist - r) / Math.abs(r) * 100, 1) + " %");
      return [
        { titel: `Kernkennzahlen Einkauf Januar–Juni 2027 – ${wgName()}`, kopf: ["Kennzahl", "Ist", "Plan/Ziel", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: z.map(x => [`${x.label} (${x.einheit.split(",")[0]})`, x.fmt(x.ist), x.fmt(x.plan), x.fmt(x.vj), dt(x, x.plan), dt(x, x.vj)]) },
        { titel: `EK-Volumen kumuliert 2027 (Mio. €) – ${wgName()}`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), mi(d.hr.kum[i]), mi(d.plan.kum[i]), mi(d.vj.kum[i])]) },
      ];
    },
  });
  zeichnen();
})();
