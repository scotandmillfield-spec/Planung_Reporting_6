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
/* Abb. 3.98 „Strategische Planung“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Je BCR-Feld links die Kriterien des Status quo (Stärke/Schwäche, Bewertung 1–10), rechts die strategischen Ziele
   mit Priorität und die strategischen Projekte mit Fertigstellungsgrad. Beide Seiten teilen ein Zeilenraster, die
   BCR-Felder stehen auf gleicher Höhe. Daten: planung.json aus daten_planung.py (Bereichsmodul strategie_a; Projekte
   aus der Projektroadmap, Abb. 3.3–3.5). Datenschnitte BCR-Feld und Priorität wirken auf beide Visuals; Klick auf ein
   Kriterium zeigt seine Ziele und Projekte, Klick auf ein Ziel oder Projekt die zugehörigen Kriterien; Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, NBSP, sv, el, tw, FARBE } = DK;
  const FELDER = DATA.felder, KRIT = DATA.kriterien, ZIELE = DATA.ziele, PROJ = DATA.projekte;
  const kritVon = Object.fromEntries(KRIT.map(k => [k.key, k]));
  const zielVon = Object.fromEntries(ZIELE.map(z => [z.key, z]));
  const feldName = k => FELDER.find(f => f.key === k).name;
  const S = { feld: "alle", prio: "alle", auswahl: null };       // auswahl: {typ: "k" | "z", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = v => zahl(v * 100, 0) + NBSP + "%";
  const SW = { S: "Stärke", W: "Schwäche" };

  /* ---------- Daten in der aktuellen Filterung ---------- */
  function sicht() {
    const ziele = ZIELE.filter(z => (S.feld === "alle" || z.feld === S.feld) && (S.prio === "alle" || z.prio === +S.prio));
    const bezug = new Set(ziele.flatMap(z => z.kriterien));
    const krit = KRIT.filter(k => (S.feld === "alle" || k.feld === S.feld) && (S.prio === "alle" || bezug.has(k.key)));
    // Zeilenraster: je Feld so viele Zeilen wie die längere Seite braucht
    const gruppen = [];
    let zeile = 0;
    FELDER.forEach(f => {
      const ks = krit.filter(k => k.feld === f.key);
      const ps = [];
      ziele.filter(z => z.feld === f.key).forEach(z => {
        (z.projekte.length ? z.projekte : [null]).forEach((p, i) => ps.push({ ziel: z, projekt: p == null ? null : PROJ[p], erste: i === 0 }));
      });
      const n = Math.max(ks.length, ps.length);
      if (!n) return;
      gruppen.push({ feld: f, start: zeile, n, krit: ks, zeilen: ps });
      zeile += n;
    });
    return { ziele, krit, gruppen, n: zeile, projekte: ziele.flatMap(z => z.projekte.map(p => PROJ[p])) };
  }
  // Hervorhebung: Schlüssel der betroffenen Kriterien und Ziele
  function hervor() {
    if (!S.auswahl) return null;
    if (S.auswahl.typ === "k") return { k: new Set([S.auswahl.key]), z: new Set(ZIELE.filter(z => z.kriterien.includes(S.auswahl.key)).map(z => z.key)) };
    return { k: new Set(zielVon[S.auswahl.key].kriterien), z: new Set([S.auswahl.key]) };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist"], untertitel: "Alle BCR-Felder · Status quo 2027, Ziele bis 2030" });
  DK.schnitt(L.filter, "BCR-Feld", "dropdown", { optionen: [["alle", "Alle"], ...FELDER.map(f => [f.key, f.name])], wert: S.feld, breite: 220,
    onChange: w => { S.feld = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Priorität der Ziele", "knoepfe", { optionen: [["alle", "Alle"], ["1", "1"], ["2", "2"], ["3", "3"]], wert: S.prio,
    onChange: w => { S.prio = w; S.auswahl = null; zeichnen(); } });
  const BL = 438, BR = 532, XR = 16 + BL + 22;
  const bK = DK.box("v-kriterien", 16, 130, BL, 512);
  const bZ = DK.box("v-ziele", XR, 130, BR, 512);
  el("div", { class: "rh-vlinie", style: `left:${16 + BL + 11}px;top:130px;height:512px` }, document.getElementById("seite"));
  const ZH = 19, KOPF = 22;

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const mittel = a => a.reduce((s, v) => s + v, 0) / a.length;
  function botschaftKrit(V) {
    if (S.auswahl && S.auswahl.typ === "k" && V.krit.some(k => k.key === S.auswahl.key)) {
      const k = kritVon[S.auswahl.key], zs = V.ziele.filter(z => z.kriterien.includes(k.key));
      return passt([`${k.text}: ${SW[k.sw]} mit ${k.bewertung} von 10 Punkten – ${zs.length === 1 ? "ein Ziel" : zs.length + " Ziele"}`,
                    `${SW[k.sw]} mit ${k.bewertung} von 10 Punkten, ${zs.length === 1 ? "ein Ziel" : zs.length + " Ziele"}`], BL);
    }
    if (!V.krit.length) return "Keine Kriterien in dieser Auswahl";
    const st = V.krit.filter(k => k.sw === "S").length, sc = V.krit.length - st;
    const felder = V.gruppen.filter(g => g.krit.length).map(g => ({ name: g.feld.name, m: mittel(g.krit.map(k => k.bewertung)) })).sort((a, b) => a.m - b.m);
    const zaehl = `${st} ${st === 1 ? "Stärke" : "Stärken"}, ${sc} ${sc === 1 ? "Schwäche" : "Schwächen"}`;
    if (felder.length < 2) return passt([`${zaehl}; Ø Bewertung ${zahl(felder[0].m, 1)} von 10 Punkten`, zaehl], BL);
    return passt([`${zaehl}; schwächstes Feld: ${felder[0].name} (Ø ${zahl(felder[0].m, 1)})`,
                  `${zaehl}; am schwächsten: ${felder[0].name}`, zaehl], BL);
  }
  function botschaftZiele(V) {
    const fg = ps => ps.filter(p => p.fertigstellung != null);
    if (S.auswahl && S.auswahl.typ === "z" && V.ziele.some(z => z.key === S.auswahl.key)) {
      const z = zielVon[S.auswahl.key], ps = z.projekte.map(p => PROJ[p]), b = fg(ps);
      const t = !ps.length ? "noch kein Projekt" : (ps.length === 1 ? "ein Projekt" : ps.length + " Projekte") + (b.length ? `, Ø Fertigstellung ${pc(mittel(b.map(p => p.fertigstellung)))}` : ", noch Idee");
      return passt([`${z.text}: Priorität ${z.prio}, ${t}`, `Priorität ${z.prio}, ${t}`], BR);
    }
    if (!V.ziele.length) return "Keine Ziele in dieser Auswahl";
    const ps = V.projekte, b = fg(ps), ohne = V.ziele.filter(z => !z.projekte.length).length, ideen = ps.length - b.length;
    const kopf = `${ps.length} Projekte für ${V.ziele.length} Ziele`;
    const teile = [];
    if (b.length) teile.push(`Ø Fertigstellung ${pc(mittel(b.map(p => p.fertigstellung)))}`);
    if (ideen) teile.push(`${ideen} noch Idee`);
    if (ohne) teile.push(`${ohne === 1 ? "ein Ziel" : ohne + " Ziele"} ohne Projekt`);
    return passt([`${kopf}: ${teile.join(", ")}`, `${kopf}: ${teile.slice(0, 2).join(", ")}`, kopf], BR);
  }

  /* ---------- Tabellen als SVG im gemeinsamen Zeilenraster ---------- */
  const linie = (g, x1, x2, y, farbe) => sv("line", { x1, x2, y1: y + 0.5, y2: y + 0.5, stroke: farbe, "stroke-width": 1 }, g);
  const pruef = (t, b, fett) => { if (tw(t, 14, fett) > b) console.error("Strategische Planung: Text zu breit: " + t); return t; };
  function tabelleKrit(flaeche, V, H) {
    const X = { feld: 0, text: 100, sw: 316, wert: 342, bar: 372 }, BB = BL - X.bar - 2;
    const svg = sv("svg", { width: BL, height: KOPF + V.n * ZH + 2, role: "img", "aria-label": "Kriterien des Status quo je BCR-Feld" }, flaeche);
    const kopf = sv("g", { id: "kr-kopf" }, svg);
    [["BCR-Feld", X.feld, "start"], ["Kriterium", X.text, "start"], ["S/W", X.sw + 10, "middle"]].forEach(([t, x, a]) => sv("text", { x, y: 13, "text-anchor": a, class: "muted" }, kopf, t));
    sv("text", { x: X.bar, y: 13, class: "muted", id: "kr-bewertung" }, kopf, "Bewertung");
    linie(svg, 0, BL, KOPF - 2, "var(--ac)");
    V.gruppen.forEach((gr, gi) => {
      const y0 = KOPF + gr.start * ZH;
      if (gi > 0) linie(svg, 0, BL, y0 - 1, "#9A9A9A");
      const worte = gr.feld.name.split(", "), zl = worte.length > 2 && gr.n > 1 ? [worte.slice(0, 2).join(", ") + ",", worte.slice(2).join(", ")] : [gr.feld.name];
      zl.forEach((t, j) => sv("text", { x: X.feld, y: y0 + ZH / 2 + j * 16, dy: "0.35em", style: "font-weight:bold" }, svg, pruef(t, 96, true)));
      gr.krit.forEach((k, i) => {
        const y = y0 + i * ZH, yc = y + ZH / 2, blass = H && !H.k.has(k.key);
        const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "kr-" + k.key }, svg);
        if (i > 0) linie(g, X.text, BL, y - 1, "#EFEFEF");
        sv("text", { x: X.text, y: yc, dy: "0.35em" }, g, pruef(k.text, X.sw - X.text - 6));
        sv("text", { x: X.sw + 10, y: yc, dy: "0.35em", "text-anchor": "middle", style: k.sw === "S" ? "font-weight:bold" : "" }, g, k.sw);
        sv("text", { x: X.wert + 22, y: yc, dy: "0.35em", "text-anchor": "end" }, g, String(k.bewertung));
        sv("rect", { x: X.bar, y: yc - 5, width: k.bewertung / 10 * BB, height: 10, fill: FARBE.ist }, g);
        const hit = sv("rect", { x: X.text, y, width: BL - X.text, height: ZH, fill: "transparent" }, g);
        hit.addEventListener("click", () => waehlen("k", k.key));
        RAHMEN.tooltip(hit, () => [k.text, `${SW[k.sw]} · Bewertung ${k.bewertung} von 10 · ${gr.feld.name}`, k.beleg, k.quelle,
          "Ziele: " + (ZIELE.filter(z => z.kriterien.includes(k.key)).map(z => z.text).join("; ") || "keines"), "Klick zeigt Ziele und Projekte"]);
      });
    });
    sv("line", { x1: X.bar - 0.5, x2: X.bar - 0.5, y1: KOPF, y2: KOPF + V.n * ZH, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }
  function tabelleZiele(flaeche, V, H) {
    const X = { ziel: 0, prio: 222, proj: 258, wert: 438, bar: 482 }, BB = BR - X.bar - 2;
    const svg = sv("svg", { width: BR, height: KOPF + V.n * ZH + 2, role: "img", "aria-label": "Strategische Ziele und Projekte je BCR-Feld" }, flaeche);
    const kopf = sv("g", { id: "zi-kopf" }, svg);
    [["Strategisches Ziel", X.ziel, "start"], ["Prio", X.prio + 14, "middle"], ["Projekt", X.proj, "start"]].forEach(([t, x, a]) => sv("text", { x, y: 13, "text-anchor": a, class: "muted" }, kopf, t));
    sv("text", { x: BR, y: 13, "text-anchor": "end", class: "muted", id: "zi-fg" }, kopf, "Fertigstellung");
    linie(svg, 0, BR, KOPF - 2, "var(--ac)");
    V.gruppen.forEach((gr, gi) => {
      const y0 = KOPF + gr.start * ZH;
      if (gi > 0) linie(svg, 0, BR, y0 - 1, "#9A9A9A");
      gr.zeilen.forEach((r, i) => {
        const y = y0 + i * ZH, yc = y + ZH / 2, z = r.ziel, p = r.projekt, blass = H && !H.z.has(z.key);
        const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: `zi-${z.key}-${i}` }, svg);
        if (i > 0) linie(g, r.erste ? 0 : X.proj, BR, y - 1, "#EFEFEF");
        if (r.erste) {
          sv("text", { x: X.ziel, y: yc, dy: "0.35em" }, g, pruef(z.text, X.prio - 6));
          sv("text", { x: X.prio + 14, y: yc, dy: "0.35em", "text-anchor": "middle", style: z.prio === 1 ? "font-weight:bold" : "" }, g, String(z.prio));
        }
        if (!p) sv("text", { x: X.proj, y: yc, dy: "0.35em", class: "muted" }, g, "kein Projekt");
        else {
          sv("text", { x: X.proj, y: yc, dy: "0.35em" }, g, pruef(p.name, X.wert - X.proj - 4));
          if (p.fertigstellung == null) sv("text", { x: X.bar - 6, y: yc, dy: "0.35em", "text-anchor": "end", class: "muted" }, g, "Idee");
          else {
            sv("text", { x: X.bar - 6, y: yc, dy: "0.35em", "text-anchor": "end" }, g, pc(p.fertigstellung));
            sv("rect", { x: X.bar, y: yc - 5, width: Math.max(1, p.fertigstellung * BB), height: 10, fill: FARBE.ist }, g);
          }
        }
        const hit = sv("rect", { x: 0, y, width: BR, height: ZH, fill: "transparent" }, g);
        hit.addEventListener("click", () => waehlen("z", z.key));
        RAHMEN.tooltip(hit, () => [p ? p.name : z.text, `Ziel: ${z.text} (Priorität ${z.prio}, ${gr.feld.name})`,
          p ? `Status ${p.status} · Fertigstellung ${p.fertigstellung == null ? "–" : pc(p.fertigstellung)}` : "Dem Ziel ist noch kein Projekt zugeordnet",
          p ? `${p.verantwortung} · ${p.gb} · Plan-Kosten ${zahl(p.plan_kosten / 1000, 2)} Mio. €` : "",
          p && p.kostenabweichung != null ? `Kostenabweichung ${DK.delta(p.kostenabweichung, 0)} T€ · Terminverzug ${DK.delta(p.verzug_wochen, 0)} Wochen` : "",
          "Kriterien: " + z.kriterien.map(k => kritVon[k].text).join("; "), "Klick zeigt die Kriterien"]);
      });
    });
    sv("line", { x1: X.bar - 0.5, x2: X.bar - 0.5, y1: KOPF, y2: KOPF + V.n * ZH, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const V = sicht(), H = hervor();
    const teile = [S.feld === "alle" ? "Alle BCR-Felder" : feldName(S.feld)];
    if (S.prio !== "alle") teile.push("Priorität " + S.prio);
    L.kopfNeu({ untertitel: teile.join(" · ") + " · Status quo 2027, Ziele bis 2030" });
    let v = DK.visual(bK, { titel: "Status quo der Kriterien", einheit: "Bewertung 1–10", botschaft: botschaftKrit(V) });
    tabelleKrit(v.flaeche, V, H);
    if (KOPF + V.n * ZH + 2 > v.hoehe) console.error("Strategische Planung: Tabelle zu hoch");
    v = DK.visual(bZ, { titel: "Strategische Ziele und Projekte", einheit: "Fertigstellung in %", botschaft: botschaftZiele(V) });
    tabelleZiele(v.flaeche, V, H);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kriterien", versatz: [-4, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Links steht, wie viele Stärken und Schwächen es gibt und welches Feld am schwächsten bewertet ist, rechts der Stand der Projekte und welche Ziele noch kein Projekt haben. Das Original war eine Liste ohne Aussage." },
      { nr: 2, ziel: "kr-k_zahlung", anker: "links", versatz: [316, 24], regel: "EXPRESS – Passende Darstellung", titel: "Balken statt Ampelfarben",
        text: "Die Bewertung 1–10 steht als Zahl mit Balken auf einem Maßstab. Im Original waren die Zellen rot, gelb und grün gefärbt, dieselbe Farbskala wurde auch für die Priorität benutzt, obwohl sie dort keine Wertung ausdrückt." },
      { nr: 3, ziel: "zi-z_knowhow-1", versatz: [-4, 2], regel: "UNIFY – Semantische Notation", titel: "Ein Maßstab für die Fertigstellung",
        text: "Alle Fertigstellungsgrade haben denselben Maßstab von 0 bis 100 %, als ganze Prozentzahl. Im Original lagen kleine Rahmen unterschiedlicher Größe hinter Werten wie „28,6 %“ und verdeckten sie teilweise; Projekte ohne Wert standen kommentarlos daneben." },
      { nr: 4, ziel: "kr-k_liefertreue", anker: "links", versatz: [120, 19], regel: "STRUCTURE – Inhalte ordnen", titel: "Kriterium, Ziel und Projekt verknüpft",
        text: "Jedes Projekt gehört zu genau einem Ziel, jedes Ziel zu den Kriterien, auf die es antwortet; die BCR-Felder stehen links und rechts auf gleicher Höhe. Ein Klick zeigt die Verbindung. Im Original standen drei Listen nebeneinander, deren Zeilen nur ungefähr zueinander passten." },
      { nr: 5, ziel: "zi-z_subunternehmer-5", anker: "links", versatz: [384, 2], regel: "CHECK – Visuelle Integrität", titel: "Lücken und Datenbasis sichtbar",
        text: "Ziele ohne Projekt sind als „kein Projekt“ ausgewiesen, Ideen ohne Fertigstellungsgrad als „Idee“. Projekte und Fertigstellungsgrade stammen aus der Projektroadmap (Abb. 3.3–3.5), die Bewertungen aus Unternehmensanalyse und Kennzahlen des Cockpits – im Original passten sie nicht zusammen (z. B. „Umsatz stagniert“ bei 8,5 % Wachstum)." },
      { nr: 6, ziel: "filter", versatz: [-20, 10], regel: "CONDENSE – Informationsdichte", titel: "Eine Zeile je Kriterium und Projekt",
        text: "Kurze Texte in einer Zeile statt umbrochener Sätze, dafür alle fünf BCR-Felder auf einer Seite; Belege, Verantwortliche und Kosten stehen im Tooltip. Die Datenschnitte BCR-Feld und Priorität wirken auf beide Seiten." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Symbole und Schaltflächen",
        text: "Stempel, Bildlaufleisten, Symbole zum Löschen, Anlegen und Bearbeiten, die grauen Felder „BCR“ und die sechs Schaltflächen am Fuß entfallen; zu den Analysen führt die Navigation der Lernplattform." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabellen Kriterium (BCR-Feld, Text, Stärke/Schwäche, Bewertung), Ziel (BCR-Feld, Text, Priorität), Projekt (Ziel, Name, Status, Fertigstellung) und eine Brückentabelle Ziel–Kriterium.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Start-Cockpit, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) und Datenschnitt (Kachel)",
        felder: "BCR-Feld (Dimensionstabelle, filtert Kriterien und Ziele); Priorität (Tabelle Ziel)", hinweis: "Die Brückentabelle Ziel–Kriterium mit bidirektionaler Filterung, damit die Priorität auch die Kriterien filtert." },
      { id: "C", ziel: "v-kriterien", versatz: [-4, 0], titel: "Status quo der Kriterien", visual: "Matrix",
        felder: "Zeilen: BCR-Feld, Kriterium; Werte: Stärke/Schwäche, Bewertung", format: "Bewertung mit Datenbalken (Minimum 0, Maximum 10, #3A3F44); Zeilenabstand 3 px, Gitter nur waagerecht #EFEFEF",
        hinweis: "Layout „Tabellarisch“, Zwischensummen aus." },
      { id: "D", ziel: "v-ziele", versatz: [-4, 0], titel: "Ziele und Projekte", visual: "Matrix",
        felder: "Zeilen: BCR-Feld (ausgeblendet), Ziel, Projekt; Werte: Priorität, Fertigstellung", format: "Fertigstellung als Prozent ohne Nachkommastelle mit Datenbalken (Minimum 0, Maximum 1)",
        hinweis: "„Elemente ohne Daten anzeigen“ für Ziele ohne Projekt; Measure Fertigstellung Text = IF(ISBLANK(...), \"Idee\", FORMAT(..., \"0 %\"))." },
    ],
    theme: DK.thema(),
    csv: { name: "strategische_planung_daten.csv", text: () => {
      const z = ["Satzart;BCR_Feld;Kriterium;Staerke_Schwaeche;Bewertung_1_10;Ziel;Prioritaet;Projekt;Status;Fertigstellung_Prozent;Verantwortung"];
      KRIT.forEach(k => z.push(["Kriterium", feldName(k.feld), k.text, SW[k.sw], k.bewertung, "", "", "", "", "", ""].join(";")));
      ZIELE.forEach(x => (x.projekte.length ? x.projekte : [null]).forEach(i => { const p = i == null ? null : PROJ[i];
        z.push(["Ziel und Projekt", feldName(x.feld), x.kriterien.map(k => kritVon[k].text).join(", "), "", "", x.text, x.prio, p ? p.name : "", p ? p.status : "",
                p && p.fertigstellung != null ? Math.round(p.fertigstellung * 100) : "", p ? p.verantwortung : ""].join(";")); }));
      return z.join("\r\n"); } },
    tabellen: () => {
      const V = sicht();
      return [
        { titel: "Status quo der Kriterien (Bewertung 1–10)", kopf: ["BCR-Feld", "Kriterium", "S/W", "Bewertung"],
          zeilen: V.krit.map(k => [feldName(k.feld), k.text, SW[k.sw], String(k.bewertung)]) },
        { titel: "Strategische Ziele und Projekte", kopf: ["BCR-Feld", "Ziel", "Prio", "Projekt", "Fertigstellung"],
          zeilen: V.gruppen.flatMap(g => g.zeilen.map(r => [g.feld.name, r.ziel.text, String(r.ziel.prio), r.projekt ? r.projekt.name : "kein Projekt",
            !r.projekt ? "–" : r.projekt.fertigstellung == null ? "Idee" : pc(r.projekt.fertigstellung)])) },
      ];
    },
  });
  zeichnen();
})();
