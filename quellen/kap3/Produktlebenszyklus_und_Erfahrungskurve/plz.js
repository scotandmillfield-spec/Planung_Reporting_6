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
/* Abb. 3.106 „Produktlebenszyklus und Erfahrungskurve“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links die Artikel einer Business Unit mit Umsatz 2027, Anteil, Trend 2024–2027, Alter, Lebenszyklusphase und
   Abstand zum Break-even der Entwicklung (Δ BEP) sowie der Umsatz nach Phase; rechts für den gewählten Artikel der
   Lebenszyklus (Umsatz und kumuliertes Ergebnis seit Markteinführung bis zum Plan 2030) und die Erfahrungskurve
   (variable Stückkosten über der kumulierten Menge gegenüber der Lernkurve 85 %). Daten: plz.json aus daten_plz.py
   (Basismodell 2024–2027, Bereichsmodul strategie_b). Datenschnitte Business Unit und Produkt wirken auf alle Visuals;
   Klick auf einen Artikel zeigt ihn rechts, Klick auf eine Phase oder ein Jahr hebt hervor; Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const ART = DATA.artikel, PH = DATA.phasen;
  const artVon = Object.fromEntries(ART.map(a => [a.id, a]));
  const startProdukt = b => (b === 3 ? "LT20" : ART.filter(a => a.bu === b).sort((x, y) => y.u27 - x.u27)[0].id);
  const S = { bu: 3, produkt: "LT20", auswahl: null, sort: null };    // auswahl: {typ: "artikel" | "phase" | "jahr", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const mio = (v, nk = 1) => zahl(v / 1000, nk), pc = v => zahl(v * 100, 1) + NBSP + "%";
  const produkt = () => artVon[S.auswahl && S.auswahl.typ === "artikel" ? S.auswahl.key : S.produkt];
  const artikel = () => ART.filter(a => a.bu === S.bu);
  const J = j => ({ jahr: j[0], art: j[1], umsatz: j[2], db: j[3], menge: j[4], erg: j[5], sk: j[6], lern: j[7] });

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ titel: "Lebenszyklus und Erfahrungskurve", legende: ["ist", "plan", "fc", "gut", "schlecht"], untertitel: "Hub- und Steuerungsmodule · Umsatz 2027 (Ist Januar–Juni + Forecast)" });
  const selBu = DK.schnitt(L.filter, "Business Unit", "dropdown", { optionen: DATA.bu.map(([b, n]) => [String(b), n]), wert: String(S.bu), breite: 270,
    onChange: w => { S.bu = +w; S.produkt = startProdukt(S.bu); S.auswahl = null; S.sort = null; produktListe(); zeichnen(); } });
  const selPr = DK.schnitt(L.filter, "Produkt", "dropdown", { optionen: [], wert: S.produkt, breite: 290,
    onChange: w => { S.produkt = w; S.auswahl = null; zeichnen(); } });
  function produktListe() {
    selPr.textContent = "";
    artikel().forEach(a => { const o = el("option", { value: a.id }, selPr, `${a.id} ${a.name}`); if (a.id === S.produkt) o.selected = true; });
  }
  produktListe();
  const BL = 560, XR = 16 + BL + 20, BR = 1008 - XR;
  const bA = DK.box("v-artikel", 16, 130, BL, 334);
  DK.haarlinie(472, 16, 1024 - 16 - BL);
  const bP = DK.box("v-phasen", 16, 480, BL, 162);
  el("div", { class: "rh-vlinie", style: `left:${16 + BL + 10}px;top:130px;height:512px` }, document.getElementById("seite"));
  const bL = DK.box("v-plz", XR, 130, BR, 252);
  DK.haarlinie(390, XR, 16);
  const bE = DK.box("v-erfahrung", XR, 398, BR, 244);

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  function botschaftArtikel(as) {
    if (S.auswahl && S.auswahl.typ === "artikel") { const a = artVon[S.auswahl.key];
      return passt([`${a.id} ${a.name}: ${a.phase}, ${zahl(a.alter, 1)} Jahre am Markt, Umsatz ${mio(a.u27)} Mio. €, ${a.be ? "Break-even " + a.be : "Break-even noch offen"}`,
                    `${a.id}: ${a.phase}, ${a.be ? "Break-even " + a.be : "Break-even offen"}`], BL); }
    const ohne = as.filter(a => a.erg < 0), n = p => as.filter(a => a.phase === p).length;
    const haupt = PH.slice().sort((x, y) => n(y) - n(x))[0];
    const t = `${as.length} Artikel, ${n(haupt)} davon in der Phase ${haupt}`;
    return passt([`${t}; ${ohne.length ? `${ohne.length} ${ohne.length === 1 ? "Artikel hat" : "Artikel haben"} die Entwicklungskosten noch nicht verdient` : "alle haben ihre Entwicklungskosten verdient"}`, t], BL);
  }
  function botschaftPhasen(werte) {
    const ges = werte.reduce((s, w) => s + w.wert, 0), sp = werte.filter(w => ["Sättigung", "Rückgang"].includes(w.key)).reduce((s, w) => s + w.wert, 0);
    const top = werte.slice().sort((a, b) => b.wert - a.wert)[0];
    return passt([`${zahl(top.wert / ges * 100, 0)}${NBSP}% des Umsatzes in der Phase ${top.key}, ${zahl(sp / ges * 100, 0)}${NBSP}% in Sättigung oder Rückgang`,
                  `${zahl(top.wert / ges * 100, 0)}${NBSP}% des Umsatzes in der Phase ${top.key}`], BL);
  }
  function botschaftPlz(a, js) {
    if (S.auswahl && S.auswahl.typ === "jahr") { const j = js.find(x => x.jahr === S.auswahl.key);
      if (j) return passt([`${j.jahr} (${j.art === "plan" ? "Plan" : j.art === "hr" ? "Hochrechnung" : "Ist"}): Umsatz ${mio(j.umsatz, 2)} Mio. €, Ergebnis kumuliert ${mio(j.erg, 2)} Mio. €`], BR); }
    const j30 = js[js.length - 1], j27 = js.find(x => x.jahr === 2027);
    return passt([`${a.phase}${a.be ? ", Break-even " + a.be : ", Break-even noch nicht erreicht"}; Umsatz ${mio(j27.umsatz)} → ${mio(j30.umsatz)} Mio. € (Plan 2030)`,
                  `${a.phase}, ${a.be ? "Break-even " + a.be : "ohne Break-even"}`], BR);
  }
  function botschaftEk(a, js) {
    const ist = js.filter(j => j.sk != null), j0 = ist[0], j27 = ist[ist.length - 1], j24 = ist.find(j => j.jahr === 2024) || j0;
    const tief = ist.reduce((m, j) => (j.sk < m.sk ? j : m), ist[0]);
    const ueber = (j27.sk / j27.lern - 1) * 100;
    if (tief.jahr < 2027 && j27.sk > tief.sk * 1.01)
      return passt([`Stückkosten ${delta((j27.sk / j0.sk - 1) * 100, 0, NBSP + "%")} seit ${j0.jahr}, seit ${tief.jahr} wieder ${delta((j27.sk / tief.sk - 1) * 100, 1, NBSP + "%")} – ${zahl(ueber, 0)}${NBSP}% über der Lernkurve`,
                    `Stückkosten seit ${tief.jahr} ${delta((j27.sk / tief.sk - 1) * 100, 1, NBSP + "%")}, ${zahl(ueber, 0)}${NBSP}% über der Lernkurve`], BR);
    return passt([`Stückkosten ${delta((j27.sk / j0.sk - 1) * 100, 0, NBSP + "%")} seit ${j0.jahr}, ${ueber > 0 ? zahl(ueber, 0) + NBSP + "% über" : zahl(-ueber, 0) + NBSP + "% unter"} der Lernkurve 85${NBSP}%`,
                  `Stückkosten ${delta((j27.sk / j0.sk - 1) * 100, 0, NBSP + "%")} seit ${j0.jahr}`], BR);
  }

  /* ---------- Artikeltabelle ---------- */
  const X = { name: 0, umsatz: 284, anteil: 344, trend: 354, alter: 430, phase: 440, bep: BL };
  const SPALTEN = [["name", "Artikel", X.name, "start"], ["u27", "Umsatz", X.umsatz, "end"], ["anteil", "Anteil", X.anteil, "end"], ["trend", "Trend", X.trend, "start"],
                   ["alter", "Alter", X.alter, "end"], ["phase", "Phase", X.phase, "start"], ["erg", "Δ BEP", X.bep, "end"]];
  function tabelle(flaeche, as) {
    const ges = as.reduce((s, a) => s + a.u27, 0), ZH = 20, KOPF = 22;
    let zeilen = as.map(a => ({ ...a, anteil: a.u27 / ges, trend: a.uj[3] / a.uj[0] - 1 }));
    if (S.sort) zeilen.sort((x, y) => { const k = S.sort.key, va = k === "name" ? x.id : x[k], vb = k === "name" ? y.id : y[k];
      return (typeof va === "string" ? va.localeCompare(vb, "de") : va - vb) * (S.sort.ab ? -1 : 1); });
    const svg = sv("svg", { width: BL, height: KOPF + (zeilen.length + 1) * ZH + 2, role: "img", "aria-label": "Artikel der Business Unit" }, flaeche);
    const kopf = sv("g", { id: "ar-kopf" }, svg);
    SPALTEN.forEach(([k, t, x, a]) => {
      const tx = sv("text", { x, y: 13, "text-anchor": a, class: "muted", id: "sp-" + k, style: DK.PRINT ? "" : "cursor:pointer" }, kopf,
                    t + (S.sort && S.sort.key === k ? (S.sort.ab ? " ▾" : " ▴") : ""));
      if (!DK.PRINT) tx.addEventListener("click", () => { S.sort = S.sort && S.sort.key === k ? (S.sort.ab ? null : { key: k, ab: true }) : { key: k, ab: false }; zeichnen(); });
    });
    sv("line", { x1: 0, x2: BL, y1: KOPF - 1.5, y2: KOPF - 1.5, stroke: "var(--ac)", "stroke-width": 1 }, svg);
    const maxU = Math.max(...as.flatMap(a => a.uj));
    const trendBalken = (g, werte, yc, art) => werte.forEach((v, i) => {
      const h = Math.max(1, v / maxU * 14);
      sv("rect", { x: X.trend + i * 11, y: yc + 7 - h, width: 9, height: h, fill: i === 3 ? FARBE.fc : FARBE.ist }, g); });
    const aktivArtikel = produkt().id;
    zeilen.forEach((a, i) => {
      const y = KOPF + i * ZH, yc = y + ZH / 2;
      const blass = S.auswahl && ((S.auswahl.typ === "artikel" && S.auswahl.key !== a.id) || (S.auswahl.typ === "phase" && S.auswahl.key !== a.phase));
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "ar-" + a.id }, svg);
      if (i > 0) sv("line", { x1: 0, x2: BL, y1: y + 0.5, y2: y + 0.5, stroke: "#EFEFEF", "stroke-width": 1 }, g);
      const fett = a.id === aktivArtikel ? "font-weight:bold" : "";
      const name = `${a.id} ${a.name}`;
      if (tw(name, 14, true) > X.umsatz - 44) console.error("PLZ: Artikelname zu breit: " + name);
      sv("text", { x: X.name, y: yc, dy: "0.35em", style: fett }, g, name);
      sv("text", { x: X.umsatz, y: yc, dy: "0.35em", "text-anchor": "end" }, g, mio(a.u27, 2));
      sv("text", { x: X.anteil, y: yc, dy: "0.35em", "text-anchor": "end" }, g, pc(a.anteil));
      trendBalken(g, a.uj, yc);
      sv("text", { x: X.alter, y: yc, dy: "0.35em", "text-anchor": "end" }, g, zahl(a.alter, 1));
      sv("text", { x: X.phase, y: yc, dy: "0.35em" }, g, a.phase);
      sv("text", { x: X.bep, y: yc, dy: "0.35em", "text-anchor": "end", style: `fill:${a.erg < 0 ? FARBE.schlecht : FARBE.gut}` }, g, delta(a.erg / 1000, 2));
      const hit = sv("rect", { x: 0, y, width: BL, height: ZH, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("artikel", a.id));
      RAHMEN.tooltip(hit, () => [`${a.id} ${a.name}`, `${a.phase} · Markteinführung ${zahl(a.start, 1)} · Alter ${zahl(a.alter, 1)} Jahre`,
        `Umsatz 2024–2027: ${a.uj.map(v => mio(v)).join(" / ")} Mio. €`, `DB I 2027 ${mio(a.db27, 2)} Mio. € · Entwicklungskosten ${mio(a.entw, 2)} Mio. €`,
        `Δ BEP (DB I seit Einführung − Entwicklungskosten) ${delta(a.erg / 1000, 2)} Mio. €${a.be ? " · Break-even " + a.be : ""}`, "Klick zeigt den Artikel rechts"]);
    });
    const y = KOPF + zeilen.length * ZH, yc = y + ZH / 2, g = sv("g", { id: "ar-summe" }, svg);
    sv("line", { x1: 0, x2: BL, y1: y + 0.5, y2: y + 0.5, stroke: "var(--ac)", "stroke-width": 1 }, g);
    const sumJ = [0, 1, 2, 3].map(i => as.reduce((s, a) => s + a.uj[i], 0));
    sv("text", { x: X.name, y: yc, dy: "0.35em", style: "font-weight:bold" }, g, "Summe");
    sv("text", { x: X.umsatz, y: yc, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold" }, g, mio(ges, 2));
    sv("text", { x: X.anteil, y: yc, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold" }, g, "100,0" + NBSP + "%");
    sv("text", { x: X.trend, y: yc, dy: "0.35em" }, g, delta((sumJ[3] / sumJ[0] - 1) * 100, 1, NBSP + "%"));
    sv("text", { x: X.alter, y: yc, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold" }, g, zahl(as.reduce((s, a) => s + a.alter * a.u27, 0) / ges, 1));
    const sb = as.reduce((s, a) => s + a.erg, 0);
    sv("text", { x: X.bep, y: yc, dy: "0.35em", "text-anchor": "end", style: `font-weight:bold;fill:${sb < 0 ? FARBE.schlecht : FARBE.gut}` }, g, delta(sb / 1000, 2));
  }

  /* ---------- Umsatz nach Phase ---------- */
  function phasen(flaeche, breite, as) {
    const werte = PH.map(p => ({ key: p, wert: as.filter(a => a.phase === p).reduce((s, a) => s + a.u27, 0), n: as.filter(a => a.phase === p).length }));
    const ZH = 21, lw = 96, vw = 120, pw = breite - lw - vw, max = Math.max(...werte.map(w => w.wert), 1);
    const svg = sv("svg", { width: breite, height: werte.length * ZH, role: "img", "aria-label": "Umsatz nach Lebenszyklusphase" }, flaeche);
    werte.forEach((w, i) => {
      const y = i * ZH, yc = y + ZH / 2, blass = S.auswahl && S.auswahl.typ === "phase" && S.auswahl.key !== w.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "ph-" + i }, svg);
      sv("text", { x: 0, y: yc, dy: "0.35em" }, g, w.key);
      const b = w.wert / max * pw;
      if (w.wert > 0) sv("rect", { x: lw, y: yc - 6, width: Math.max(1, b), height: 12, fill: FARBE.ist }, g);
      sv("text", { x: lw + b + 6, y: yc, dy: "0.35em" }, g, w.wert > 0 ? `${mio(w.wert)} · ${w.n} ${w.n === 1 ? "Artikel" : "Artikel"}` : "–");
      const hit = sv("rect", { x: 0, y, width: breite, height: ZH, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("phase", w.key));
      RAHMEN.tooltip(hit, () => [`Phase ${w.key}`, `Umsatz 2027 ${mio(w.wert, 2)} Mio. € (${w.n} Artikel)`,
        `Planwachstum 2028–2030: ${delta(DATA.plan_wachstum[w.key] * 100, 0, NBSP + "%")} p. a.`, "Klick hebt die Artikel der Phase hervor"]);
    });
    sv("line", { x1: lw - 0.5, x2: lw - 0.5, y1: 0, y2: werte.length * ZH, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return werte;
  }

  /* ---------- Lebenszyklus: Umsatz je Jahr (Säulen) und Ergebnis kumuliert (Linie) ---------- */
  function lebenszyklus(flaeche, breite, hoehe, a, js) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Produktlebenszyklus" }, flaeche);
    const links = 34, rechts = 74, oben = 14, unten = 20, PW = breite - links - rechts, PH_ = hoehe - oben - unten;
    const lo = Math.min(0, ...js.map(j => j.erg)), hi = Math.max(...js.map(j => Math.max(j.umsatz, j.erg))) * 1.08;
    const sy = v => oben + (hi - v) / (hi - lo) * PH_, slot = PW / js.length, bw = Math.min(16, slot * 0.66);
    const schritt = hi - lo > 8000 ? 2000 : hi - lo > 4000 ? 1000 : 500;
    for (let t = Math.ceil(lo / schritt) * schritt; t <= hi; t += schritt)
      sv("text", { x: links - 6, y: sy(t), dy: "0.35em", "text-anchor": "end", class: "muted" }, svg, mio(t, 0));
    const jedes = js.length > 12 ? 2 : 1;
    js.forEach((j, i) => {
      const cx = links + slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "jahr" && S.auswahl.key !== j.jahr;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "lz-" + j.jahr }, svg);
      const y0 = sy(0), y1 = sy(j.umsatz);
      if (j.art === "plan") sv("rect", { x: cx - bw / 2 + 0.5, y: y1 + 0.5, width: bw - 1, height: Math.max(0, y0 - y1 - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      else sv("rect", { x: cx - bw / 2, y: y1, width: bw, height: y0 - y1, fill: j.art === "hr" ? FARBE.fc : FARBE.ist }, g);
      if ((i % jedes === 0 && js.length - i > 1) || j.jahr === 2027 || i === js.length - 1)
        sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", class: "muted", style: j.jahr === 2027 ? "font-weight:bold;fill:var(--text)" : "" }, g, "’" + String(j.jahr).slice(2));
      const hit = sv("rect", { x: cx - slot / 2, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("jahr", j.jahr));
      RAHMEN.tooltip(hit, () => [`${a.id} ${j.jahr} (${j.art === "plan" ? "Plan" : j.art === "hr" ? "Ist Januar–Juni + Forecast" : j.jahr < 2024 ? "Ist, Anlaufkurve" : "Ist"})`,
        `Umsatz ${mio(j.umsatz, 2)} Mio. € · DB I ${mio(j.db, 2)} Mio. €`, `Ergebnis kumuliert ${mio(j.erg, 2)} Mio. € (nach ${mio(a.entw, 2)} Mio. € Entwicklung)`,
        `Menge kumuliert ${zahl(j.menge / 1000, 1)} Tsd. Stück`, "Klick hebt das Jahr hervor"]);
    });
    sv("line", { x1: links, x2: links + PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    const gl = sv("g", { id: "lz-ergebnis" }, svg);
    const pts = js.map((j, i) => [links + slot * i + slot / 2, sy(j.erg)]);
    sv("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: "#1A1A1A", "stroke-width": 1.8 }, gl);
    js.forEach((j, i) => { if (j.art === "plan") sv("circle", { cx: pts[i][0], cy: pts[i][1], r: 2.5, fill: "#FFFFFF", stroke: "#1A1A1A", "stroke-width": 1.2 }, gl);
                           else sv("circle", { cx: pts[i][0], cy: pts[i][1], r: 2.5, fill: "#1A1A1A" }, gl); });
    const pe = pts[pts.length - 1];
    sv("text", { x: pe[0] + 8, y: pe[1] - 8, dy: "0.35em" }, gl, "Ergebnis");
    sv("text", { x: pe[0] + 8, y: pe[1] + 8, dy: "0.35em" }, gl, "kumuliert");
    const ue = js.findIndex(j => j.jahr === 2027);
    sv("text", { x: links + slot * ue + slot / 2, y: sy(js[ue].umsatz) - 6, "text-anchor": "middle", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px", id: "lz-umsatz27" }, svg, mio(js[ue].umsatz));
    if (a.be) { const ib = js.findIndex(j => j.jahr === a.be);              // Break-even: Jahr fett an der Achse
      const t = svg.querySelector(`#lz-${a.be} text`); if (t) t.setAttribute("style", "font-weight:bold;fill:var(--text)");
      else sv("text", { x: links + slot * ib + slot / 2, y: hoehe - 4, "text-anchor": "middle", style: "font-weight:bold" }, svg, "’" + String(a.be).slice(2)); }
  }

  /* ---------- Erfahrungskurve ---------- */
  function erfahrung(flaeche, breite, hoehe, a, js) {
    const ist = js.filter(j => j.sk != null);
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Erfahrungskurve" }, flaeche);
    const links = 34, rechts = 96, oben = 10, unten = 34, PW = breite - links - rechts, PH_ = hoehe - oben - unten;
    const xmax = ist[ist.length - 1].menge * 1.04, ymax = Math.max(...ist.map(j => j.sk)) * 1.12;
    const sx = v => links + v / xmax * PW, sy = v => oben + PH_ - v / ymax * PH_;
    const ys = ymax > 200 ? 50 : ymax > 80 ? 20 : 10;
    for (let t = 0; t <= ymax; t += ys) sv("text", { x: links - 6, y: sy(t), dy: "0.35em", "text-anchor": "end", class: "muted" }, svg, zahl(t, 0));
    const xs = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(s => xmax / 1000 / s <= 6) * 1000;
    for (let t = 0; t <= xmax; t += xs) sv("text", { x: sx(t), y: oben + PH_ + 15, "text-anchor": "middle", class: "muted" }, svg, zahl(t / 1000, 0));
    sv("text", { x: links + PW, y: hoehe - 2, "text-anchor": "end", class: "muted" }, svg, "kumulierte Menge, Tsd. Stück");
    sv("line", { x1: links, x2: links + PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    // Lernkurve 85 % (gestrichelt, fein abgetastet)
    const x0 = ist[0].menge, c0 = ist[0].sk, b = -Math.log2(DATA.lernrate), pts = [];
    for (let k = 0; k <= 40; k++) { const x = x0 + (xmax - x0) * k / 40; pts.push([sx(x), sy(c0 * Math.pow(x / x0, -b))]); }
    const gl = sv("g", { id: "ek-lern" }, svg);
    sv("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: "#8F8F8F", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, gl);
    const pl = pts[pts.length - 1];
    sv("text", { x: pl[0], y: pl[1] + 14, dy: "0.35em", "text-anchor": "end", class: "muted" }, gl, "Lernkurve 85" + NBSP + "%");
    const gi = sv("g", { id: "ek-ist" }, svg);
    sv("polyline", { points: ist.map(j => [sx(j.menge), sy(j.sk)].join(",")).join(" "), fill: "none", stroke: "var(--ac)", "stroke-width": 2 }, gi);
    ist.forEach((j, i) => {
      const blass = S.auswahl && S.auswahl.typ === "jahr" && S.auswahl.key !== j.jahr;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "ek-" + j.jahr }, gi);
      sv("circle", { cx: sx(j.menge), cy: sy(j.sk), r: 3.5, fill: j.art === "hr" ? FARBE.fc : FARBE.ist, stroke: "#FFFFFF", "stroke-width": 1 }, g);
      if (i === 0 || i === ist.length - 1 || j.jahr === 2024)
        sv("text", { x: sx(j.menge) + (i === ist.length - 1 ? 8 : 6), y: sy(j.sk) - (i === ist.length - 1 ? 0 : 10), dy: "0.35em",
                     style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, g, `${j.jahr}: ${zahl(j.sk, 0)}${NBSP}€`);
      const hit = sv("circle", { cx: sx(j.menge), cy: sy(j.sk), r: 9, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("jahr", j.jahr));
      RAHMEN.tooltip(hit, () => [`${a.id} ${j.jahr}${j.jahr < 2024 ? " (vor 2024: Erfahrungskurve)" : j.art === "hr" ? " (Ist Januar–Juni + Forecast)" : ""}`,
        `Variable Stückkosten ${zahl(j.sk, 2)} € (Lernkurve ${zahl(j.lern, 2)} €)`, `Menge kumuliert ${zahl(j.menge / 1000, 1)} Tsd. Stück`, "Klick hebt das Jahr hervor"]);
    });
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const as = artikel(), a = produkt(), js = a.j.map(J);
    selBu.value = String(S.bu);
    L.kopfNeu({ untertitel: `${DATA.bu.find(b => b[0] === S.bu)[1]} · Umsatz 2027 (Ist Januar–Juni + Forecast)` });
    let v = DK.visual(bA, { titel: "Artikel und Lebenszyklusphase", einheit: "Umsatz und Δ BEP in Mio. €, Alter in Jahren", botschaft: botschaftArtikel(as) });
    tabelle(v.flaeche, as);
    v = DK.visual(bP, { titel: "Umsatz 2027 nach Phase", einheit: "Mio. €", botschaft: "" });
    const w = phasen(v.flaeche, v.breite, as);
    bP.querySelector(".dk-botschaft").textContent = botschaftPhasen(w);
    v = DK.visual(bL, { titel: `Lebenszyklus ${a.id}`, einheit: "Umsatz und Ergebnis kum., Mio. €", botschaft: botschaftPlz(a, js) });
    lebenszyklus(v.flaeche, v.breite, v.hoehe, a, js);
    v = DK.visual(bE, { titel: `Erfahrungskurve ${a.id}`, einheit: "variable Stückkosten in €", botschaft: botschaftEk(a, js) });
    erfahrung(v.flaeche, v.breite, v.hoehe, a, js);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-artikel", versatz: [-110, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Jedes Visual trägt einen berechneten Satz: Phasenverteilung der Artikel, Break-even des gewählten Artikels, Abstand der Stückkosten zur Lernkurve. Das Original zeigte nur die Diagrammtitel." },
      { nr: 2, ziel: "sp-trend", versatz: [-8, -18], regel: "EXPRESS – Passende Darstellung", titel: "Trend als Mini-Säulen, Phase als Text",
        text: "Der Umsatztrend 2024–2027 steht als vier kleine Säulen auf gemeinsamem Maßstab (2027 grau als Hochrechnung), die Lebenszyklusphase als Wort. Im Original standen blaue Mini-Säulen in schwarzen Zellen mit eigenem Maßstab je Zeile." },
      { nr: 3, ziel: "lz-ergebnis", anker: "links", versatz: [40, 10], regel: "UNIFY – Semantische Notation", titel: "Ist, Hochrechnung und Plan",
        text: "Umsatzsäulen Ist anthrazit, 2027 grau (Ist Januar–Juni plus Forecast), Plan 2028–2030 weiß mit Kontur; das kumulierte Ergebnis als Linie, das Jahr des Break-even fett an der Achse. Das Original zeigte Plan und Ist von Umsatz und Gewinn als vier farbige Linien über eine Zeitachse mit Jahreszahlen wie „2015, 2016, 2017, 2025, 2026, 2026, 2025“." },
      { nr: 4, ziel: "ek-lern", anker: "links", versatz: [60, 18], regel: "CHECK – Visuelle Integrität", titel: "Erfahrungskurve mit Bezug",
        text: "Die Stückkosten 2024–2027 stammen aus dem Datenmodell des Cockpits; die Lernkurve (85 %) zeigt, wo sie ohne Materialpreisanstieg lägen. Die Y-Achse beginnt bei null. Im Original fiel eine glatte Kurve von 480 auf 150 ohne Bezug zu Jahren oder Produkt." },
      { nr: 5, ziel: "sp-erg", versatz: [-4, -18], regel: "STRUCTURE – Inhalte ordnen", titel: "Δ BEP mit klarer Definition",
        text: "Δ BEP = DB I seit Markteinführung minus Entwicklungskosten; negativ (rot) heißt, die Entwicklung ist noch nicht verdient. Die Tabelle ist nach Artikelnummer geordnet und per Klick auf den Spaltenkopf sortierbar. Im Original standen DB und Entwicklungskosten ohne Einheit und mit uneinheitlichem Zahlenformat nebeneinander." },
      { nr: 6, ziel: "v-phasen", versatz: [-4, 0], regel: "CONDENSE – Informationsdichte", titel: "Portfolio der Phasen",
        text: "Die Verteilung des Umsatzes auf die Lebenszyklusphasen fasst die Tabelle zusammen und zeigt, ob genug junge Produkte nachwachsen; ein Klick hebt die Artikel einer Phase hervor." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Raster, Verläufe und „…“",
        text: "Stempel, Firmenname, Gitternetz, Verlaufsfläche der Erfahrungskurve, schwarze Zellen und Platzhalterzeilen „…“ entfallen; die Tabelle zeigt alle Artikel der gewählten Business Unit." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabelle Artikel (Business Unit, Markteinführung, Phase, Entwicklungskosten) und Faktentabelle Artikel-Jahr (Jahr, Art Ist/Hochrechnung/Plan, Umsatz, DB I, Menge kumuliert, Ergebnis kumuliert, Stückkosten, Lernkurve) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Start-Cockpit, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) für Business Unit und Produkt", felder: "Business Unit; Artikel (gefiltert nach Business Unit)" },
      { id: "C", ziel: "v-artikel", versatz: [-4, 22], titel: "Artikel und Phase", visual: "Tabelle",
        felder: "Artikel, Umsatz 2027, Anteil (Measure), Trend als Sparkline (Umsatz je Jahr 2024–2027), Alter, Phase, Δ BEP", format: "Δ BEP bedingte Schriftfarbe #00806B / #C62828; Summenzeile fett", hinweis: "Sparklines der neuen Tabelle als Säulen, ein Maßstab für alle Zeilen." },
      { id: "D", ziel: "v-phasen", versatz: [-4, 0], titel: "Umsatz nach Phase", visual: "Gruppiertes Balkendiagramm", felder: "Y: Phase (Sortierung nach Phasenfolge); X: Umsatz 2027", format: "#3A3F44, Datenbeschriftung an" },
      { id: "E", ziel: "v-plz", versatz: [-4, 22], titel: "Lebenszyklus", visual: "Linien- und gruppiertes Säulendiagramm",
        felder: "X: Jahr; Säulen: Umsatz (bedingte Farbe nach Art); Linie: Ergebnis kumuliert", format: "Ist #3A3F44, Hochrechnung #8F8F8F, Plan weiß mit Rahmen; Linie #1A1A1A" },
      { id: "F", ziel: "v-erfahrung", versatz: [-4, 0], titel: "Erfahrungskurve", visual: "Liniendiagramm (X-Achse kontinuierlich)",
        felder: "X: Menge kumuliert; Werte: Stückkosten (Ist), Lernkurve (Measure = c₀ × (x/x₀)^log₂ 0,85)", format: "Ist #3A3F44 mit Markierungen, Lernkurve #8F8F8F gestrichelt; Y-Achse ab 0" },
    ],
    theme: DK.thema(),
    csv: { name: "produktlebenszyklus_daten.csv", text: () => {
      const z = ["Artikel;Bezeichnung;Phase;Alter_Jahre;Entwicklungskosten_TEUR;Jahr;Art;Umsatz_TEUR;DB_I_TEUR;Menge_kumuliert;Ergebnis_kumuliert_TEUR;Stueckkosten_EUR;Lernkurve_EUR"];
      ART.forEach(a => a.j.map(J).forEach(j => z.push([a.id, a.name, a.phase, zahl(a.alter, 1), zahl(a.entw, 1).replace(/\./g, ""), j.jahr, j.art, zahl(j.umsatz, 1).replace(/\./g, ""),
        zahl(j.db, 1).replace(/\./g, ""), j.menge, zahl(j.erg, 1).replace(/\./g, ""), j.sk == null ? "" : zahl(j.sk, 2), j.lern == null ? "" : zahl(j.lern, 2)].join(";"))));
      return z.join("\r\n"); } },
    tabellen: () => {
      const as = artikel(), a = produkt(), js = a.j.map(J), ges = as.reduce((s, x) => s + x.u27, 0);
      return [
        { titel: "Artikel (Umsatz und Δ BEP in Mio. €)", kopf: ["Artikel", "Umsatz 2027", "Anteil", "2024", "2025", "2026", "2027", "Alter", "Phase", "Δ BEP"],
          zeilen: as.map(x => [`${x.id} ${x.name}`, mio(x.u27, 2), pc(x.u27 / ges), ...x.uj.map(v => mio(v, 2)), zahl(x.alter, 1), x.phase, delta(x.erg / 1000, 2)]) },
        { titel: `Lebenszyklus und Erfahrungskurve ${a.id} ${a.name}`, kopf: ["Jahr", "Art", "Umsatz Mio. €", "Ergebnis kum.", "Menge kum. Tsd.", "Stückkosten €", "Lernkurve €"],
          zeilen: js.map(j => [String(j.jahr), j.art === "plan" ? "Plan" : j.art === "hr" ? "Hochrechnung" : "Ist", mio(j.umsatz, 2), mio(j.erg, 2), zahl(j.menge / 1000, 1),
                               j.sk == null ? "–" : zahl(j.sk, 2), j.lern == null ? "–" : zahl(j.lern, 2)]) },
      ];
    },
  });
  zeichnen();
})();
