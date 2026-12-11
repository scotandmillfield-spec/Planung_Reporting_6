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
/* Abb. 3.137 „Qualitäts-Cockpit – Fehlerart/Fehlergrund“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Ursachen der fehlerhaften Mengen: links die neun Fehlergründe in vier Kategorien als Balken (Ist, Vorjahr als
   Strich, Anteil), rechts oben die Kategorien je Monat 2027 als kleine Vielfache, rechts unten die Fehlergründe je
   Monat als Matrix mit Abweichung zum Vorjahr.
   Daten: fehler.json aus daten_fehler.py (Fehlerfälle des Bereichsmoduls Produktion, abgestimmt auf die Mengen des
   Cockpit-Modells). Datenschnitte Fehlerart, Werk, Kennzahl (Menge oder Meldungen). Klick auf einen Fehlergrund filtert
   den Monatsverlauf, Klick auf Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const KAT = DATA.kategorien, GR = DATA.gruende, ARTEN = DATA.arten, WERKE = DATA.werke, PGW = DATA.pg_werk;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"];
  const H1 = [12, 13, 14, 15, 16, 17], VJ = [0, 1, 2, 3, 4, 5];
  const S = { art: "alle", werk: "alle", kz: "menge", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 0) => zahl(v * 100, nk) + NBSP + "%";
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  const f0 = v => zahl(v, 0);

  /* ---------- Daten ---------- */
  const spalte = () => (S.kz === "menge" ? 4 : 5);
  const imFilter = z => (S.art === "alle" || z[2] === +S.art) && (S.werk === "alle" || PGW[z[1]] === +S.werk);
  function summe(ms, grund = null, kat = null) {
    const c = spalte();
    return DATA.zeilen.reduce((s, z) => s + (ms.includes(z[0]) && imFilter(z) && (grund == null || z[3] === grund) && (kat == null || GR[z[3]].kategorie === kat) ? z[c] : 0), 0);
  }
  const auswahlName = () => [S.art === "alle" ? "Alle Fehlerarten" : ARTEN[+S.art], S.werk === "alle" ? null : WERKE[+S.werk]].filter(Boolean).join(", ");
  const einheit = () => (S.kz === "menge" ? "Stück" : "Meldungen");
  const gewaehlt = () => (S.auswahl && S.auswahl.typ === "grund" ? +S.auswahl.key.slice(1) : null);

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj", "gut", "schlecht"], untertitel: "Alle Fehlerarten · Januar–Juni 2027" });
  DK.schnitt(L.filter, "Fehlerart", "knoepfe", { optionen: [["alle", "Alle"], ...ARTEN.map((a, i) => [String(i), a])], wert: S.art,
    onChange: w => { S.art = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
    onChange: w => { S.werk = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Kennzahl", "knoepfe", { optionen: [["menge", "Menge"], ["faelle", "Meldungen"]], wert: S.kz,
    onChange: w => { S.kz = w; zeichnen(); } });
  const WL = 474, WR = 992 - WL - 24;
  const bGr = DK.box("v-gruende", 16, 130, WL, 250);
  const bKa = DK.box("v-kategorien", 16 + WL + 24, 130, WR, 250);
  DK.haarlinie(388);
  const bMx = DK.box("v-matrix", 16, 396, 992, 246);

  /* ---------- Fehlergründe nach Kategorie (Balken, Vorjahr als Strich) ---------- */
  function gruende() {
    const ges = summe(H1) || 1, gesVj = summe(VJ) || 1, out = [];
    KAT.forEach((k, ki) => {
      out.push({ key: "k" + ki, label: k, kat: true, ist: summe(H1, null, ki), vj: summe(VJ, null, ki), ges, gesVj });
      GR.forEach((g, gi) => { if (g.kategorie === ki) out.push({ key: "g" + gi, gi, label: g.name, ist: summe(H1, gi), vj: summe(VJ, gi), ges, gesVj }); });
    });
    return out;
  }
  function grundDiagramm(ziel, breite, hoehe, alle) {
    const r = alle.filter(x => !x.kat), rh = Math.floor(hoehe / r.length), svg = sv("svg", { width: breite, height: rh * r.length, role: "img", "aria-label": "Fehler nach Grund" }, ziel);
    const lw = 214, vw = 104, PW = breite - lw - vw, max = Math.max(...r.filter(x => !x.kat).flatMap(x => [x.ist, x.vj]), 1), sx = v => lw + v / max * PW;
    const sel = gewaehlt();
    r.forEach((x, j) => {
      const y = j * rh, yc = y + rh / 2;
      if (j > 0 && GR[r[j - 1].gi].kategorie !== GR[x.gi].kategorie)
        sv("line", { x1: 0, x2: breite, y1: y + 0.5, y2: y + 0.5, stroke: "#9A9A9A", "stroke-width": 1 }, svg);
      const blass = sel != null && sel !== x.gi;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "gr-" + x.key }, svg);
      sv("text", { x: 0, y: yc, dy: "0.35em" }, g, x.label);
      sv("rect", { x: lw, y: yc - 7, width: Math.max(1, sx(x.ist) - lw), height: 14, fill: FARBE.ist }, g);
      sv("line", { x1: sx(x.vj), x2: sx(x.vj), y1: yc - 10, y2: yc + 10, stroke: "var(--py)", "stroke-width": 3 }, g);
      const d = x.vj ? (x.ist - x.vj) / x.vj * 100 : 0, kl = DK.wirkung(d, -1, 0);
      sv("text", { x: breite - 46, y: yc, dy: "0.35em", "text-anchor": "end" }, g, f0(x.ist));
      sv("text", { x: breite, y: yc, dy: "0.35em", "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, delta(d, 0, NBSP + "%"));
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("grund", x.key));
      RAHMEN.tooltip(hit, () => [`${x.label} (${KAT[GR[x.gi].kategorie]})`, `Januar–Juni 2027: ${f0(x.ist)} ${einheit()} = ${pc(x.ist / x.ges, 1)} · Vorjahr ${f0(x.vj)} = ${pc(x.vj / x.gesVj, 1)}`,
        `Veränderung zum Vorjahr ${delta(d, 1, NBSP + "%")}`, auswahlName(), "Klick filtert den Monatsverlauf"]);
    });
  }
  function botschaftGr(r) {
    const e = r.filter(x => !x.kat);
    if (gewaehlt() != null) { const x = e.find(y => y.gi === gewaehlt()); return passt([`${x.label}: ${f0(x.ist)} ${einheit()} (${pc(x.ist / x.ges)}), Vorjahr ${f0(x.vj)}`], WL); }
    const top = e.slice().sort((a, b) => b.ist - a.ist)[0], st = e.slice().sort((a, b) => (b.ist - b.vj) - (a.ist - a.vj))[0];
    return passt([`Häufigster Grund ${top.label} (${pc(top.ist / top.ges)}); stärkster Anstieg: ${st.label}`, `Häufigster Grund: ${top.label} (${pc(top.ist / top.ges)})`], WL);
  }

  /* ---------- Kategorien je Monat (kleine Vielfache) ---------- */
  function kategorienMonat() {
    const g = gewaehlt();
    return KAT.map((k, ki) => ({ ki, label: k, ist: H1.map(m => summe([m], g != null && GR[g].kategorie === ki ? g : null, g != null && GR[g].kategorie !== ki ? -1 : ki)),
                                 vj: VJ.map(m => summe([m], g != null && GR[g].kategorie === ki ? g : null, g != null && GR[g].kategorie !== ki ? -1 : ki)) }));
  }
  function katDiagramm(ziel, breite, hoehe, r) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Fehlerkategorien je Monat" }, ziel);
    const n = r.length, cw = Math.floor((breite - (n - 1) * 14) / n), max = Math.max(...r.flatMap(x => [...x.ist, ...x.vj]), 1);
    const oben = 36, unten = 18, PH = hoehe - oben - unten, sy = v => oben + PH - v / max * PH;
    r.forEach((x, j) => {
      const x0 = j * (cw + 14), slot = cw / 6, bw = Math.min(12, slot * 0.55);
      const g0 = sv("g", { id: "ka-" + j }, svg);
      sv("text", { x: x0, y: 12, style: "font-weight:bold" }, g0, x.label.replace("Schlechtes Einsatzmaterial", "Einsatzmaterial").replace("Fehlerhafter Auftrag", "Auftrag").replace("Maschineller Fehler", "Maschine"));
      sv("text", { x: x0, y: 28, class: "muted" }, g0, `${f0(x.ist.reduce((a, b) => a + b, 0))}`);
      for (let i = 0; i < 6; i++) {
        const cx = x0 + slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
        const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
        sv("rect", { x: cx - bw / 2, y: sy(x.ist[i]), width: bw, height: sy(0) - sy(x.ist[i]), fill: FARBE.ist }, g);
        sv("line", { x1: cx - bw / 2 - 2, x2: cx + bw / 2 + 2, y1: sy(x.vj[i]), y2: sy(x.vj[i]), stroke: "var(--py)", "stroke-width": 3 }, g);
        sv("text", { x: cx, y: hoehe - 3, "text-anchor": "middle" }, g, MON[i][0]);
        const hit = sv("rect", { x: x0 + slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
        hit.addEventListener("click", () => waehlen("monat", i));
        RAHMEN.tooltip(hit, () => [`${x.label} – ${RAHMEN.monat(i)} 2027`, `${f0(x.ist[i])} ${einheit()} · Vorjahr ${f0(x.vj[i])}`, auswahlName(), "Klick hebt den Monat hervor"]);
      }
      sv("line", { x1: x0, x2: x0 + cw, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, g0);
    });
  }
  function botschaftKa(r) {
    if (S.auswahl && S.auswahl.typ === "monat") { const i = S.auswahl.key; return passt([`${RAHMEN.monat(i)}: ` + r.map(x => `${x.label.split(" ").pop()} ${f0(x.ist[i])}`).join(", ")], WR); }
    const m = r[1], hi = m.ist.indexOf(Math.max(...m.ist));
    return passt([`Einsatzmaterial-Fehler mit Spitze im ${RAHMEN.monat(hi)} (${f0(m.ist[hi])} ${einheit()}, Vorjahr ${f0(m.vj[hi])})`, `Einsatzmaterial: Spitze im ${RAHMEN.monat(hi)}`], WR);
  }

  /* ---------- Matrix: Fehlergründe je Monat ---------- */
  function matrixZeilen() {
    const tot = summe(H1) || 1;
    return GR.map((g, gi) => { const w = { ges: summe(H1, gi), vjg: summe(VJ, gi), kat: KAT[g.kategorie] }; w.anteil = w.ges / tot;
      H1.forEach((m, i) => { w["m" + i] = summe([m], gi); }); w.dvj = w.vjg ? (w.ges - w.vjg) / w.vjg * 100 : null;
      return { key: "g" + gi, label: g.name, werte: w, trenner: gi > 0 && GR[gi - 1].kategorie !== g.kategorie }; });
  }
  const SP = [{ key: "label", titel: "Fehlergrund" }, ...MON.map((m, i) => ({ key: "m" + i, titel: m, breite: 70, fmt: f0 })),
    { key: "ges", titel: "Januar–Juni", breite: 92, fmt: f0 }, { key: "anteil", titel: "Anteil", breite: 100, typ: "anteil", id: "sp-anteil" },
    { key: "dvj", titel: "ΔVJ %", breite: 110, typ: "delta", richtung: -1, nk: 0, id: "sp-dvj" }];

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${auswahlName()} · Januar–Juni 2027` });
    const r = gruende();
    let v = DK.visual(bGr, { titel: "Fehler nach Kategorie und Grund", einheit: `${einheit()}, rechts ΔVJ`, botschaft: botschaftGr(r) });
    grundDiagramm(v.flaeche, v.breite, v.hoehe, r);
    const ka = kategorienMonat();
    v = DK.visual(bKa, { titel: "Kategorien je Monat 2027", einheit: einheit() + (gewaehlt() != null ? " – " + GR[gewaehlt()].name : ""), botschaft: botschaftKa(ka) });
    katDiagramm(v.flaeche, v.breite, v.hoehe, ka);
    const z = matrixZeilen(), ges = { ges: summe(H1), anteil: 1, kat: "", dvj: (summe(H1) - summe(VJ)) / (summe(VJ) || 1) * 100 };
    H1.forEach((m, i) => { ges["m" + i] = summe([m]); });
    v = DK.visual(bMx, { titel: "Fehlergründe je Monat 2027", einheit: einheit(), botschaft: passt([`Gesamt ${delta(ges.dvj, 1, NBSP + "%")} zum Vorjahr; ${z.filter(x => (x.werte.dvj ?? 0) > 0.5).length} von ${z.length} Gründen nehmen zu`], 992) });
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 17, zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte, trenner: x.trenner })), { key: "summe", label: "Summe", werte: ges, summe: true }],
      auswahl: gewaehlt() != null ? "g" + gewaehlt() : null, onClick: key => waehlen("grund", key),
      tooltip: x => [`${x.label} (${KAT[GR[+x.key.slice(1)].kategorie]})`, `Januar–Juni 2027 ${f0(x.werte.ges)} ${einheit()}, Vorjahr ${f0(x.werte.vjg)}`, "Klick filtert den Monatsverlauf"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-gruende", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Häufigster Grund und Anstieg",
        text: "Die Botschaften nennen den häufigsten Fehlergrund, den stärksten Anstieg gegenüber dem Vorjahr und die Spitze der Materialfehler im Frühjahr (Zinklegierung). Das Original zeigte neun Linien und eine Treemap ohne Aussage." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Ist anthrazit, Vorjahr grau",
        text: "Alle Balken sind anthrazit, das Vorjahr ein grauer Strich; eine Zunahme der Fehler zum Vorjahr ist rot. Im Original hatte jede Kategorie eine eigene Farbe (Rot, Blau, Grün, Violett) und jeder Grund eine eigene Linienfarbe." },
      { nr: 3, ziel: "gr-g6", anker: "links", versatz: [200, 0], regel: "EXPRESS – Passende Darstellung", titel: "Balken statt Treemap",
        text: "Die Fehlergründe stehen als Balken, nach Kategorien gegliedert (Linien zwischen den Kategorien), Summe und Anteil je Kategorie in den kleinen Diagrammen. In der Treemap des Originals ließen sich Flächen kaum vergleichen, kleine Gründe („Fehlende Information“) waren unlesbar." },
      { nr: 4, ziel: "ka-0", anker: "links", versatz: [60, 44], regel: "EXPRESS – Passende Darstellung", titel: "Kategorien als kleine Vielfache",
        text: "Der Monatsverlauf steht je Kategorie in einem kleinen Säulendiagramm mit gemeinsamem Maßstab und Vorjahr als Strich. Das Original überlagerte neun Linien in einem Diagramm mit Legende." },
      { nr: 5, ziel: "sp-dvj", versatz: [0, 0], regel: "CHECK – Visuelle Integrität", titel: "Mengen stimmen mit der PFQ",
        text: "Die Summe der fehlerhaften Mengen entspricht Ausschuss, 2. Wahl und Reklamationen auf der Seite Qualität (162.161 Stück im 1. Halbjahr). Die Anzahl Meldungen ist umschaltbar. Im Original lagen die Werte zwischen 0 und 9 Fällen – ohne Bezug zu den Mengen." },
      { nr: 6, ziel: "sp-anteil", versatz: [0, 0], regel: "CONDENSE – Informationsdichte", titel: "Werte als Matrix",
        text: "Die Monatswerte je Fehlergrund stehen als Matrix mit Summe, Anteil als Balken und Veränderung zum Vorjahr – lesbar statt neun sich kreuzender Linien." },
      { nr: 7, ziel: "filter", versatz: [-60, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Fehlerart, Werk, Kennzahl",
        text: "Die Datenschnitte filtern nach Fehlerart (die „F-Kategorie“ des Originals) und Werk und schalten zwischen Menge und Meldungen um. Ein Klick auf einen Fehlergrund zeigt seinen Verlauf." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Legenden und Farbflächen",
        text: "Zwei Legenden, Gitternetz, farbige Flächen und der Stempel entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Fehlermeldungen (Monat, Produktgruppe, Fehlerart, Fehlergrund, Menge, Meldungen) wie in der CSV-Datei, Dimension Fehlergrund (Kategorie, Grund).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-60, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Fehlerart, Werk; Feldparameter Menge/Meldungen", felder: "Fehlerart; Werk; Kennzahl" },
      { id: "B", ziel: "v-gruende", versatz: [0, 0], titel: "Fehler nach Kategorie und Grund", visual: "Gruppiertes Balkendiagramm mit Hierarchie (Kategorie › Grund)",
        felder: "Y: Kategorie, Grund; X: Menge; Vorjahr als Fehlerbalken", format: "Balken #3A3F44, Vorjahr #C9C9C9; Datenbeschriftung; ΔVJ als zweite Beschriftung nach Wirkung" },
      { id: "C", ziel: "v-kategorien", versatz: [0, 0], titel: "Kategorien je Monat", visual: "Säulendiagramm mit kleinen Vielfachen (Spalten: Kategorie)", felder: "X: Monat; Wert: Menge; Vorjahr als Linie nur mit Markierungen" },
      { id: "D", ziel: "v-matrix", versatz: [0, 0], titel: "Fehlergründe je Monat", visual: "Matrix", felder: "Zeilen: Grund; Spalten: Monat; Werte: Menge; Summe; ΔVJ", format: "ΔVJ: Datenbalken mit Achse, positiv #C62828, negativ #00806B" },
    ],
    theme: DK.thema(),
    csv: { name: "qualitaet_fehlerursachen_daten.csv", text: () => {
      const z = ["Jahr;Monat;Produktgruppe;Fehlerart;Fehlerkategorie;Fehlergrund;Menge_Stk;Meldungen"];
      DATA.zeilen.forEach(r => z.push([2026 + Math.floor(r[0] / 12), r[0] % 12 + 1, DATA.pg[r[1]], ARTEN[r[2]], KAT[GR[r[3]].kategorie], GR[r[3]].name, r[4], r[5]].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const r = gruende(), ka = kategorienMonat(), z = matrixZeilen();
      return [
        { titel: `Fehler nach Kategorie und Grund Januar–Juni 2027 (${einheit()}) – ${auswahlName()}`, kopf: ["Kategorie / Grund", "Ist", "Anteil %", "Vorjahr", "ΔVJ %"],
          zeilen: r.map(x => [x.kat ? x.label : "   " + x.label, f0(x.ist), zahl(x.ist / x.ges * 100, 1), f0(x.vj), x.vj ? delta((x.ist - x.vj) / x.vj * 100, 1) : "–"]) },
        { titel: `Kategorien je Monat 2027 (${einheit()}, Ist | Vorjahr)`, kopf: ["Monat", ...ka.map(x => x.label)], zeilen: MON.map((m, i) => [m, ...ka.map(x => `${f0(x.ist[i])} | ${f0(x.vj[i])}`)]) },
        { titel: `Fehlergründe je Monat (${einheit()})`, kopf: ["Grund", ...MON, "Σ", "Vorjahr", "ΔVJ %"], zeilen: z.map(x => [x.label, ...MON.map((_, i) => f0(x.werte["m" + i])), f0(x.werte.ges), f0(x.werte.vjg), x.werte.dvj == null ? "–" : delta(x.werte.dvj, 1)]) },
      ];
    },
  });
  zeichnen();
})();
