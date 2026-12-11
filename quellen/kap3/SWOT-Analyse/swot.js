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
/* Abb. 3.103 „SWOT-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   SWOT-Matrix: oben Stärken und Schwächen (Unternehmens- und strategische Planung), links Chancen und Risiken (Umwelt-
   und Marktanalyse), jeweils mit der Bewertung 1–10 der Quelle; in den vier Feldern die Strategien (SO, WO, ST, WT)
   mit dem Stand des zugehörigen Projekts der Projektroadmap. Daten: swot.json aus daten_swot.py (Bereichsmodul
   strategie_b). Datenschnitt Strategietyp wirkt auf alle Felder; Klick auf einen Faktor zeigt die Strategien, die
   ihn nutzen bzw. abwehren, Klick auf eine Strategie ihre Faktoren; Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, NBSP, sv, el, tw, FARBE } = DK;
  const FAK = DATA.faktoren, STR = DATA.strategien;
  const fakVon = Object.fromEntries(FAK.map(f => [f.key, f])), strVon = Object.fromEntries(STR.map(s => [s.key, s]));
  const TYP = { S: "Stärke", W: "Schwäche", O: "Chance", T: "Risiko" };
  const TYPEN = ["SO", "WO", "ST", "WT"];
  const S = { typ: "alle", auswahl: null };              // auswahl: {art: "f" | "s", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (art, key) => { S.auswahl = S.auswahl && S.auswahl.art === art && S.auswahl.key === key ? null : { art, key }; zeichnen(); };
  const pc = v => zahl(v * 100, 0) + NBSP + "%";
  const stand = s => (!s.projekt ? "–" : s.status === "erledigt" ? "erledigt" : s.fertigstellung == null ? s.status : pc(s.fertigstellung));

  /* ---------- Sichtbarkeit: Filter (Strategietyp) und Auswahl ---------- */
  function aktiv() {
    const strat = new Set(STR.filter(s => S.typ === "alle" || s.typ === S.typ).map(s => s.key));
    let fak = new Set(S.typ === "alle" ? FAK.map(f => f.key) : STR.filter(s => strat.has(s.key)).flatMap(s => s.faktoren));
    if (S.auswahl) {
      if (S.auswahl.art === "f") { const st = STR.filter(s => strat.has(s.key) && s.faktoren.includes(S.auswahl.key)).map(s => s.key);
        return { strat: new Set(st), fak: new Set([S.auswahl.key]) }; }
      const s = strVon[S.auswahl.key];
      return { strat: new Set([s.key]), fak: new Set(s.faktoren) };
    }
    return { strat, fak };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist"], untertitel: "Unternehmen · Stand 2027, Strategien bis 2030" });
  DK.schnitt(L.filter, "Strategietyp", "knoepfe", { optionen: [["alle", "Alle"], ...TYPEN.map(t => [t, t])], wert: S.typ,
    onChange: w => { S.typ = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Lesart");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info,
     "Faktoren: Bewertung 1 (kritisch) bis 10 (günstig) aus der Analyse · Strategien: Fertigstellung des Projekts");
  const bM = DK.box("v-swot", 16, 130, 992, 512);

  /* ---------- Botschaft ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  function botschaft(A) {
    if (S.auswahl && S.auswahl.art === "f") { const f = fakVon[S.auswahl.key], n = A.strat.size;
      return passt([`${TYP[f.typ]} „${f.text}“ (Bewertung ${zahl(f.bewertung, 1)}, ${f.quelle}): ${n === 0 ? "keine Strategie" : n === 1 ? "eine Strategie" : n + " Strategien"} ${"SO".includes(f.typ) ? "nutzen" : "adressieren"} sie`], 992); }
    if (S.auswahl) { const s = strVon[S.auswahl.key];
      return passt([`${s.typ}-Strategie „${s.text}“: ${s.projekt ? `Projekt ${s.projekt}, ${stand(s)}` : "noch kein Projekt"} – stützt sich auf ${s.faktoren.length} Faktoren`], 992); }
    const st = STR.filter(s => A.strat.has(s.key)), ohne = st.filter(s => !s.projekt), lauf = st.filter(s => s.fertigstellung != null && s.status !== "erledigt");
    const n = t => st.filter(s => s.typ === t).length;
    const verteilung = TYPEN.filter(t => n(t)).map(t => `${n(t)} ${t}`).join(", ");
    const teile = [`${st.length} Strategien (${verteilung})`];
    if (lauf.length) teile.push(`laufende Projekte im Mittel zu ${pc(lauf.reduce((a, s) => a + s.fertigstellung, 0) / lauf.length)} fertig`);
    if (ohne.length) teile.push(`${ohne.length === 1 ? "eine Strategie" : ohne.length + " Strategien"} ohne Projekt`);
    const fokus = S.typ === "alle" ? ` – Schwerpunkt ${TYPEN.slice().sort((a, b) => n(b) - n(a))[0]}: Schwächen mit Chancen beheben` : "";
    return passt([teile.join("; ") + fokus, teile.join("; "), teile[0]], 992);
  }

  /* ---------- Matrix ---------- */
  const ZH = 16, KH = 20, XL = 0, WL = 302, XS = 318, XW = 664, WS = 328;
  function zelle(g, x, y, b, eintraege, art, A) {
    eintraege.forEach((e, i) => {
      const yc = y + i * ZH + ZH / 2;
      const an = art === "f" ? A.fak.has(e.key) : A.strat.has(e.key);
      const gg = sv("g", { class: "dk-klick" + (an ? "" : " dk-blass"), id: (art === "f" ? "fa-" : "st-") + e.key }, g);
      if (tw(e.text) > b - 74) console.error("SWOT: Text zu breit: " + e.text);
      sv("text", { x, y: yc, dy: "0.35em" }, gg, e.text);
      if (art === "f") {
        sv("text", { x: x + b - 36, y: yc, dy: "0.35em", "text-anchor": "end" }, gg, zahl(e.bewertung, 1));
        sv("rect", { x: x + b - 30, y: yc - 4, width: 3 * e.bewertung, height: 8, fill: FARBE.ist }, gg);
        sv("line", { x1: x + b - 30.5, x2: x + b - 30.5, y1: yc - 7, y2: yc + 7, stroke: "#8C8C8C", "stroke-width": 1 }, gg);
      } else {
        const t = stand(e), zahlwert = e.projekt && e.fertigstellung != null && e.status !== "erledigt";
        sv("text", { x: x + b - 36, y: yc, dy: "0.35em", "text-anchor": "end", class: zahlwert || e.status === "erledigt" ? "" : "muted" }, gg, e.status === "erledigt" ? "100" + NBSP + "%" : t);
        if (e.fertigstellung != null || e.status === "erledigt") {
          const v = e.status === "erledigt" ? 1 : e.fertigstellung;
          sv("rect", { x: x + b - 30, y: yc - 4, width: Math.max(1, 30 * v), height: 8, fill: FARBE.ist }, gg);
        }
        sv("line", { x1: x + b - 30.5, x2: x + b - 30.5, y1: yc - 7, y2: yc + 7, stroke: "#8C8C8C", "stroke-width": 1 }, gg);
      }
      const hit = sv("rect", { x: x - 4, y: yc - ZH / 2, width: b + 8, height: ZH, fill: "transparent" }, gg);
      hit.addEventListener("click", () => waehlen(art, e.key));
      RAHMEN.tooltip(hit, () => (art === "f"
        ? [e.text, `${TYP[e.typ]} · Bewertung ${zahl(e.bewertung, 1)} von 10`, `Quelle: ${e.quelle}`, e.beleg,
           "Strategien: " + (STR.filter(s => s.faktoren.includes(e.key)).map(s => s.text).join("; ") || "keine"), "Klick zeigt die Strategien"]
        : [e.text, `${e.typ}-Strategie`, e.projekt ? `Projekt ${e.projekt} · ${e.status}${e.fertigstellung != null ? " · " + pc(e.fertigstellung) : ""}` : "Noch kein Projekt in der Roadmap",
           e.verantwortung ? "Verantwortung: " + e.verantwortung : "", "Faktoren: " + e.faktoren.map(k => fakVon[k].text).join("; "), "Klick zeigt die Faktoren"]));
    });
  }
  function matrix(flaeche, breite, A) {
    const reihen = [
      { kopf: ["", "Stärken (S)", "Schwächen (W)"], links: [], s: FAK.filter(f => f.typ === "S"), w: FAK.filter(f => f.typ === "W"), art: "f", id: "sw" },
      { kopf: ["Chancen (O)", "SO-Strategien", "WO-Strategien"], links: FAK.filter(f => f.typ === "O"), s: STR.filter(s => s.typ === "SO"), w: STR.filter(s => s.typ === "WO"), art: "s", id: "o" },
      { kopf: ["Risiken (T)", "ST-Strategien", "WT-Strategien"], links: FAK.filter(f => f.typ === "T"), s: STR.filter(s => s.typ === "ST"), w: STR.filter(s => s.typ === "WT"), art: "s", id: "t" },
    ];
    const hoehe = reihen.reduce((a, r) => a + KH + Math.max(r.links.length, r.s.length, r.w.length) * ZH + 5, 0);
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "SWOT-Matrix mit Strategien" }, flaeche);
    let y = 0;
    reihen.forEach((r, ri) => {
      const g = sv("g", { id: "reihe-" + r.id }, svg), n = Math.max(r.links.length, r.s.length, r.w.length);
      if (ri > 0) sv("line", { x1: 0, x2: breite, y1: y - 3.5, y2: y - 3.5, stroke: "#9A9A9A", "stroke-width": 1 }, g);
      [[XL, r.kopf[0], "kopf-l-" + r.id], [XS, r.kopf[1], "kopf-s-" + r.id], [XW, r.kopf[2], "kopf-w-" + r.id]].forEach(([x, t, id]) => {
        if (t) sv("text", { x, y: y + 12, style: "font-weight:bold", id }, g, t); });
      if (ri === 0) {
        sv("text", { x: XL, y: y + 12, class: "muted" }, g, "Unternehmen →");
        sv("text", { x: XL, y: y + 12 + 17, class: "muted" }, g, "Umwelt und Markt ↓");
      }
      const y0 = y + KH;
      zelle(g, XL, y0, WL, r.links, "f", A);
      zelle(g, XS, y0, WS, r.s, r.art, A);
      zelle(g, XW, y0, WS, r.w, r.art, A);
      y = y0 + n * ZH + 5;
    });
    [XS - 9, XW - 9].forEach(x => sv("line", { x1: x + 0.5, x2: x + 0.5, y1: 0, y2: hoehe, stroke: "#D9D9D9", "stroke-width": 1 }, svg));
    return hoehe;
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const A = aktiv();
    L.kopfNeu({ untertitel: `${S.typ === "alle" ? "Alle Strategien" : S.typ + "-Strategien"} · Stand 2027, Strategien bis 2030` });
    const v = DK.visual(bM, { titel: "SWOT-Matrix", einheit: "Bewertung 1–10 und Fertigstellung der Projekte in %", botschaft: botschaft(A) });
    const h = matrix(v.flaeche, v.breite, A);
    if (h > v.hoehe) console.error("SWOT: Matrix zu hoch " + h + " > " + v.hoehe);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-swot", versatz: [-4, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über der Matrix",
        text: "Der Satz fasst zusammen, wie viele Strategien es je Feld gibt, wie weit die Projekte sind und wo Projekte fehlen; bei Auswahl beschreibt er den Faktor oder die Strategie. Das Original war eine reine Textsammlung mit dem großen Titel „SWOT-Analyse“." },
      { nr: 2, ziel: "kopf-l-o", versatz: [44, -4], regel: "CHECK – Visuelle Integrität", titel: "Jeder Faktor mit Beleg",
        text: "Stärken, Schwächen, Chancen und Risiken stammen aus den Analysen des Cockpits und tragen deren Bewertung (1–10); die Quelle steht im Tooltip. So widersprechen sie den Zahlen nicht mehr – im Original stand etwa „Gute Liefertreue“ als Stärke, obwohl die Liefertreue auf 85 % gefallen ist." },
      { nr: 3, ziel: "kopf-s-o", versatz: [44, -4], regel: "EXPRESS – Passende Darstellung", titel: "Projektstand an der Strategie",
        text: "Jede Strategie zeigt den Fertigstellungsgrad ihres Projekts aus der Projektroadmap (Abb. 3.3–3.5) als Zahl und Balken; „–“ markiert Strategien ohne Projekt, die Botschaft zählt sie. Im Original waren die Strategien nur Text mit leeren Ankreuzfeldern." },
      { nr: 4, ziel: "kopf-w-o", versatz: [104, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Klassische SWOT-Ordnung",
        text: "Unternehmenskriterien oben, Umwelt- und Marktkriterien links, die vier Strategiefelder an den Schnittpunkten – wie im Original, aber mit verknüpften Einträgen: Ein Klick auf einen Faktor zeigt die Strategien, die ihn nutzen oder abwehren." },
      { nr: 5, ziel: "kopf-l-t", versatz: [96, -4], regel: "UNIFY – Semantische Notation", titel: "Ein Maßstab für alle Bewertungen",
        text: "Alle Bewertungen haben denselben Balkenmaßstab 0–10 in Anthrazit, alle Fertigstellungsgrade 0–100 %; keine Farbcodierung für Stärken oder Risiken, die Zugehörigkeit ergibt sich aus der Position." },
      { nr: 6, ziel: "filter", versatz: [-20, 10], regel: "CONDENSE – Informationsdichte", titel: "Eine Zeile je Eintrag",
        text: "Kurze Texte in einer Zeile ersetzen die umbrochenen Sätze des Originals (z. B. „Markteinführung neuer Variante des digitalen Produktes LT30 und damit die Sicherung der Technologieführerschaft“); Details stehen im Tooltip. Der Datenschnitt Strategietyp blendet die übrigen Felder ab." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Symbole und Bildlaufleisten",
        text: "Stempel, Symbole zum Löschen, Anlegen und Bearbeiten, Ankreuzfelder, Bildlaufleisten und der Firmenname entfallen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabelle Faktor (Typ, Text, Bewertung, Quelle), Tabelle Strategie (Typ, Text, Projekt) mit Brückentabelle Strategie–Faktor und der Projekttabelle der Roadmap (Status, Fertigstellung).",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Start-Cockpit, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitt Strategietyp", visual: "Datenschnitt (Kachel, Einfachauswahl)", felder: "Strategietyp (SO, WO, ST, WT)",
        hinweis: "Brückentabelle mit bidirektionaler Filterung, damit der Strategietyp auch die Faktoren filtert." },
      { id: "C", ziel: "kopf-s-sw", versatz: [60, -4], titel: "Stärken und Schwächen", visual: "Zwei Tabellen", felder: "Text, Bewertung; Filter Typ = S bzw. W",
        format: "Bewertung mit Datenbalken (Minimum 0, Maximum 10, #3A3F44); ohne Rahmen und Kopfzeilenhintergrund" },
      { id: "D", ziel: "kopf-l-o", versatz: [80, -4], titel: "Chancen und Risiken", visual: "Zwei Tabellen", felder: "Text, Bewertung; Filter Typ = O bzw. T", format: "wie C" },
      { id: "E", ziel: "kopf-s-o", versatz: [90, -4], titel: "Strategiefelder SO, WO, ST, WT", visual: "Vier Tabellen",
        felder: "Strategie, Fertigstellung des Projekts; Filter Strategietyp", format: "Fertigstellung mit Datenbalken (0–1); leeres Projekt als „–“ (Measure)" },
    ],
    theme: DK.thema(),
    csv: { name: "swot_daten.csv", text: () => {
      const z = ["Satzart;Typ;Text;Bewertung_1_10;Quelle;Faktoren;Projekt;Status;Fertigstellung_Prozent"];
      FAK.forEach(f => z.push(["Faktor", TYP[f.typ], f.text, zahl(f.bewertung, 2), f.quelle, "", "", "", ""].join(";")));
      STR.forEach(s => z.push(["Strategie", s.typ, s.text, "", "", s.faktoren.map(k => fakVon[k].text).join(", "), s.projekt || "", s.status || "kein Projekt",
                               s.fertigstellung == null ? "" : Math.round(s.fertigstellung * 100)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const A = aktiv();
      return [
        { titel: "Faktoren (Bewertung 1–10)", kopf: ["Typ", "Faktor", "Bewertung", "Quelle"],
          zeilen: FAK.filter(f => A.fak.has(f.key)).map(f => [TYP[f.typ], f.text, zahl(f.bewertung, 1), f.quelle]) },
        { titel: "Strategien", kopf: ["Typ", "Strategie", "Projekt", "Stand"],
          zeilen: STR.filter(s => A.strat.has(s.key)).map(s => [s.typ, s.text, s.projekt || "kein Projekt", stand(s)]) },
      ];
    },
  });
  zeichnen();
})();
