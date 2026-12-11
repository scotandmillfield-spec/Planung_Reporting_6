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
/* Abb. 3.141 „Einkauf: XYZ-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Drei Spalten X | Y | Z: oben der Monatsverbrauch eines Artikels der Klasse (Juli 2026 – Juni 2027 als Säulen,
   Vorjahresmonat als Strich, Mittelwert und Band ± eine Standardabweichung), darunter die Artikel der Klasse nach
   Verbrauchswert mit Anteil und Variationskoeffizient (VK = Standardabweichung / Mittelwert der zwölf
   Monatsverbräuche; X ≤ 25 %, Y ≤ 50 %, Z > 50 %). Datenschnitte Warengruppe und Lager; Klick auf einen Artikel
   zeigt seinen Verlauf im Diagramm der Klasse, Klick auf einen Monat hebt ihn hervor, Esc hebt auf.
   Daten: xyz_einkauf.json aus daten_xyz_einkauf.py (Basismodell + Bereichsmodul Einkauf). */
(() => {
  "use strict";
  const { zahl, NBSP, sv, el, tw, FARBE } = DK;
  const WG = DATA.wg, GR = DATA.grenzen;
  const KL = ["X", "Y", "Z"];
  const TEXT = { X: "gleichmäßig", Y: "schwankend", Z: "sporadisch" };
  const BUCH = ["J", "A", "S", "O", "N", "D", "J", "F", "M", "A", "M", "J"];
  const MONAT = i => RAHMEN.zeitraum(18 + i, 18 + i);                       // Index 0 = Juli 2025
  const p1 = v => zahl(v * 100, 1), t0 = v => zahl(v, 0);
  const mg = v => zahl(v, v < 100 ? 1 : 0);
  const stat = w => { const mu = w.reduce((a, b) => a + b, 0) / w.length; const sd = Math.sqrt(w.reduce((a, b) => a + (b - mu) ** 2, 0) / w.length); return { mu, sd, vk: mu ? sd / mu : 0 }; };
  const klasse = vk => (vk <= GR[0] ? "X" : vk <= GR[1] ? "Y" : "Z");
  const ART = DATA.artikel.map(([id, name, wg, einheit, lager, menge, wert], i) => {
    const s = stat(menge.slice(12));
    return { i, id, name, wg, einheit, lager, menge, wert, ...s, klasse: klasse(s.vk), summe: wert.slice(12).reduce((a, b) => a + b, 0), leer: menge.slice(12).filter(v => v === 0).length };
  });
  const S = { wg: "alle", lager: "alle", auswahl: null };                  // auswahl: {typ: "art", key} | {typ: "monat", key: "X3"}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };

  const gefiltert = () => ART.filter(a => (S.wg === "alle" || a.wg === +S.wg) &&
    (S.lager === "alle" || (S.lager === "ohne" ? a.lager == null : a.lager === +S.lager)));
  function klassen() {
    const alle = gefiltert(), ges = alle.reduce((s, a) => s + a.summe, 0);
    return KL.map(k => {
      const liste = alle.filter(a => a.klasse === k).sort((a, b) => b.summe - a.summe);
      const reihe = Array.from({ length: 12 }, (_, i) => liste.reduce((s, a) => s + a.wert[12 + i], 0));
      const summe = liste.reduce((s, a) => s + a.summe, 0);
      return { k, liste, summe, anteil: ges ? summe / ges : 0, vk: liste.length ? stat(reihe).vk : null, ges };
    });
  }

  /* ---------- Layout: drei Spalten ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "vj"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Warengruppe", "dropdown", { optionen: [["alle", "Alle Warengruppen"], ...WG.map((n, i) => [String(i), n])].filter(([w]) => w === "alle" || ART.some(a => a.wg === +w)),
    wert: S.wg, breite: 220, onChange: v => { S.wg = v; neu(); } });
  DK.schnitt(L.filter, "Lager", "dropdown", { optionen: [["alle", "Alle Lager"], ...DATA.lager.map((n, i) => [String(i), n]), ["ohne", "ohne Lager (Direktbezug)"]],
    wert: S.lager, breite: 220, onChange: v => { S.lager = v; neu(); } });
  const info = el("div", { class: "dk-schnitt", id: "s-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Klassen nach Variationskoeffizient (VK) der Monatsverbräuche");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info,
     `X bis ${zahl(GR[0] * 100)}${NBSP}% · Y bis ${zahl(GR[1] * 100)}${NBSP}% · Z über ${zahl(GR[1] * 100)}${NBSP}%`);
  const SB = 318, SX = [16, 353, 690];
  const bD = KL.map((k, i) => DK.box("v-verlauf-" + k, SX[i], 130, SB, 190));
  DK.haarlinie(327);
  const bT = KL.map((k, i) => DK.box("v-liste-" + k, SX[i], 334, SB, 308));
  [343, 680].forEach(x => el("div", { class: "rh-vlinie", style: `left:${x}px;top:130px;height:512px` }, document.getElementById("seite")));

  /* ---------- Verlauf eines Artikels: Säulen ab null, Vorjahresmonat als Strich, Mittelwert, Band ± σ ---------- */
  function verlauf(ziel, breite, hoehe, a, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": `Monatsverbrauch ${a.name}` }, ziel);
    const oben = 18, unten = 34, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(16, slot * 0.6);
    const ist = a.menge.slice(12), vj = a.menge.slice(0, 12);
    const max = Math.max(...ist, ...vj, a.mu + a.sd, 1e-9) * 1.02, sy = v => oben + PH - v / max * PH;
    const lo = Math.max(0, a.mu - a.sd), hi = a.mu + a.sd;
    sv("rect", { id: `band-${k}`, x: 0, y: sy(hi), width: breite, height: sy(lo) - sy(hi), fill: "#EFEFEF" }, svg);
    const gS = sv("g", { id: `saeulen-${k}` }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, key = k + i, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw / 2, y: sy(ist[i]), width: bw, height: sy(0) - sy(ist[i]), fill: FARBE.ist }, g);
      sv("line", { x1: cx - bw / 2 - 3, x2: cx + bw / 2 + 3, y1: sy(vj[i]), y2: sy(vj[i]), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx, y: oben + PH + 15, "text-anchor": "middle" }, g, BUCH[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: oben + PH + 18, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", key));
      RAHMEN.tooltip(hit, () => [`${a.name}, ${MONAT(12 + i)}`, `Verbrauch ${mg(ist[i])} ${a.einheit} = ${t0(a.wert[12 + i])} T€`,
        `Vorjahresmonat ${mg(vj[i])} ${a.einheit}`, `Mittelwert ${mg(a.mu)} · Standardabweichung ${mg(a.sd)} ${a.einheit}`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    sv("line", { x1: slot * 6, x2: slot * 6, y1: oben + PH + 3, y2: hoehe - 2, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    sv("text", { x: slot * 3, y: hoehe - 3, "text-anchor": "middle", class: "muted" }, svg, "2026");
    sv("text", { x: slot * 9, y: hoehe - 3, "text-anchor": "middle", class: "muted" }, svg, "2027");
    const gM = sv("g", { id: `mittel-${k}` }, svg);
    sv("line", { x1: 0, x2: breite, y1: sy(a.mu), y2: sy(a.mu), stroke: "#1A1A1A", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, gM);
    sv("text", { x: breite - 2, y: Math.max(12, sy(hi) - 5), "text-anchor": "end", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" }, gM,
       `Ø ${mg(a.mu)} ± ${mg(a.sd)}`);
  }

  /* ---------- Liste der Klasse ---------- */
  function liste(ziel, K, gewaehlt) {
    ziel.textContent = "";
    const k = K.k, t = el("table", { class: "dk-matrix", style: "table-layout:fixed" }, ziel);
    const kopf = el("tr", {}, el("thead", {}, t));
    [["Artikel", "", "left", "na"], ["T€", 50, "right", "wert"], ["Anteil %", 58, "right", "anteil"], ["VK %", 48, "right", "vk"]]
      .forEach(([text, b, aus, id]) => el("th", { id: `${k}-${id}`, style: `${b ? "width:" + b + "px;" : ""}text-align:${aus};padding:0 3px 4px` + (id === "na" ? ";padding-left:0" : "") }, kopf, text));
    const tb = el("tbody", {}, t), st = "height:18px;padding:0 3px;";
    const a = S.auswahl && S.auswahl.typ === "art" ? S.auswahl.key : null;
    K.liste.forEach(x => {
      const tr = el("tr", { class: "dk-zeile" + (a != null && a !== x.i ? " dk-blass" : "") }, tb);
      el("td", { style: st + "padding-left:0;overflow:hidden;text-overflow:ellipsis" + (gewaehlt === x ? ";font-weight:bold" : ""), title: x.name }, tr, x.name);
      el("td", { style: st }, tr, t0(x.summe));
      el("td", { style: st }, tr, p1(K.ges ? x.summe / K.ges : 0));
      el("td", { style: st }, tr, p1(x.vk));
      tr.addEventListener("click", () => waehlen("art", x.i));
      RAHMEN.tooltip(tr, () => [`${x.name} (${x.id}) – ${x.klasse}-Artikel`, `Verbrauchswert ${t0(x.summe)} T€ in 12 Monaten`,
        `Ø ${mg(x.mu)} ${x.einheit} je Monat, Standardabweichung ${mg(x.sd)}`, `Variationskoeffizient ${p1(x.vk)}${NBSP}%` + (x.leer ? `, ${x.leer} Monate ohne Verbrauch` : ""),
        `${WG[x.wg]}, ${x.lager == null ? "ohne Lager (Direktbezug)" : DATA.lager[x.lager]}`, "Klick zeigt den Verlauf im Diagramm"]);
    });
    if (K.liste.length) {
      const tr = el("tr", { class: "dk-summe" }, tb);
      el("td", { style: st + "padding-left:0" }, tr, `${K.liste.length} ${k}-Artikel`);
      el("td", { style: st }, tr, t0(K.summe));
      el("td", { style: st }, tr, p1(K.anteil));
      el("td", { style: st, title: "Variationskoeffizient des gesamten Verbrauchswerts der Klasse" }, tr, K.vk == null ? "–" : p1(K.vk));
    }
  }

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaftVerlauf(a) {
    const zusatz = a.klasse === "Z" && a.leer ? `, ${a.leer} Monate ohne` : "";
    return passt([`VK ${p1(a.vk)}${NBSP}% – ${TEXT[a.klasse]}er Verbrauch${zusatz}`, `VK ${p1(a.vk)}${NBSP}% – ${TEXT[a.klasse]}${zusatz}`, `VK ${p1(a.vk)}${NBSP}% – ${TEXT[a.klasse]}`], SB);
  }
  function botschaftListe(K) {
    const n = K.liste.length;
    if (!n) return `Kein ${K.k}-Artikel in dieser Auswahl`;
    return passt([`${n} ${K.k}-Artikel mit ${p1(K.anteil)}${NBSP}% des Verbrauchswerts`, `${n} Artikel, ${p1(K.anteil)}${NBSP}% des Werts`], SB);
  }
  const titelVerlauf = (a, k) => [`${k}-Artikel ${a.name}`, a.name].find(x => tw(`${x}, ${a.einheit}`, 16, true) <= SB - 4) || a.name;

  /* ---------- Zeichnen ---------- */
  let STAND = null;
  function zeichnen() {
    L.kopfNeu({ untertitel: "Monatsverbrauch Juli 2026 – Juni 2027 · VK = Standardabweichung / Mittelwert" });
    const Ks = klassen();
    STAND = Ks;
    Ks.forEach((K, i) => {
      const k = K.k;
      const sel = S.auswahl && S.auswahl.typ === "art" ? K.liste.find(x => x.i === S.auswahl.key) : null;
      const a = sel || K.liste[0];
      if (a) {
        const v = DK.visual(bD[i], { titel: titelVerlauf(a, k), einheit: a.einheit, botschaft: botschaftVerlauf(a), abstand: 2 });
        verlauf(v.flaeche, v.breite, v.hoehe, a, k);
      } else DK.visual(bD[i], { titel: `${k}-Artikel`, botschaft: "Kein Artikel in dieser Auswahl" });
      const v = DK.visual(bT[i], { titel: `${k}-Artikel nach Verbrauchswert`, einheit: "T€", botschaft: botschaftListe(K), abstand: 2 });
      liste(v.flaeche, K, a);
    });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-verlauf-X", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Die Klasse wird sichtbar",
        text: "Unter jedem Titel stehen Variationskoeffizient und Verbrauchsverhalten: gleichmäßig (X), schwankend (Y), sporadisch (Z). Das Original zeigte nur den Verlauf eines einzelnen X-Artikels ohne Aussage." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Ist und Vorjahr statt Blau und Orange",
        text: "Die letzten zwölf Monate sind Ist-Säulen in Anthrazit, die zwölf Monate davor der Vorjahresstrich in Hellgrau – dieselbe Notation wie auf allen Cockpitseiten. Im Original lagen eine blaue und eine orange Linie („letzte 01–12 M“, „letzte 13–24 M“) übereinander." },
      { nr: 3, ziel: "v-verlauf-Y", versatz: [0, 20], regel: "EXPRESS – Passende Darstellung", titel: "Mittelwert und Streuband zeigen den VK",
        text: "Die gestrichelte Linie ist der Mittelwert, das graue Band reicht eine Standardabweichung nach oben und unten. Je breiter das Band im Verhältnis zum Mittelwert, desto höher der Variationskoeffizient – die Kennzahl der Tabelle wird im Diagramm ablesbar." },
      { nr: 4, ziel: "v-verlauf-Z", versatz: [0, 20], regel: "CONDENSE – Informationsdichte", titel: "Drei kleine Diagramme statt einem großen",
        text: "Je Klasse ein Diagramm gleicher Bauart über der zugehörigen Liste: Der Vergleich X – Y – Z erklärt die Analyse auf einen Blick. Ein Klick auf einen Artikel der Liste zeigt dessen Verlauf. Das Original füllte die halbe Seite mit einem Liniendiagramm." },
      { nr: 5, ziel: "X-wert", anker: "links", versatz: [0, 0], regel: "CHECK – Visuelle Integrität", titel: "Wert statt Mengen verschiedener Einheiten",
        text: "Tonnen, Meter und Stück lassen sich nicht addieren: Summe und Anteil beruhen auf dem Verbrauchswert in T€, der Variationskoeffizient auf den Mengen je Artikel. Im Original wurden Mengen aller Artikel summiert, und Z-Artikel trugen Koeffizienten bis 891 % in unsortierter Folge." },
      { nr: 6, ziel: "s-regel", versatz: [34, 22], regel: "CHECK – Visuelle Integrität", titel: "Klassengrenzen genannt und berechnet",
        text: "Die Grenzen stehen in der Filterzeile; jede Klasse ergibt sich aus den zwölf Monatsverbräuchen des Datenmodells. Im Original fehlten die Grenzen, und der „Variantenkoeffizient“ eines X-Artikels (21,3 %) lag über dem eines Y-Artikels." },
      { nr: 7, ziel: "v-verlauf-X", versatz: [-149, 172], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Achse, Gitter und Legende",
        text: "Säulen beginnen bei null; Mittelwert und Streuung sind direkt beschriftet, die Monatswerte stehen im Tooltip. Gitternetz, Rahmen, Legende und Stempel des Originals entfallen." },
      { nr: 8, ziel: "v-liste-Y", versatz: [0, 20], regel: "STRUCTURE – Inhalte ordnen", titel: "X | Y | Z in gleicher Ordnung",
        text: "Die drei Spalten sind gleich aufgebaut und nach Verbrauchswert sortiert; die Klassensumme steht unten unter einer Linie (im Original oben). Die Spalte „Mittelwert des Warenverbrauchs“ steht je Artikel im Diagramm und im Tooltip." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Verbrauch (Monat, Einkaufsartikel, Menge, Verbrauchswert) wie in der CSV-Datei; Dimension Einkaufsartikel (Warengruppe, Lager, Einheit).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [0, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown); Textfeld für die Klassengrenzen",
        felder: "Warengruppe, Lager", hinweis: "Klassengrenzen als Was-wäre-wenn-Parameter (25 %, 50 %), damit sie sich ändern lassen." },
      { id: "B", ziel: "v-verlauf-X", versatz: [0, 20], titel: "Monatsverbrauch eines Artikels", visual: "Gruppiertes Säulendiagramm (je Klasse eines)",
        felder: "X: Monat (letzte 12); Wert: Verbrauch Menge; Fehlerbalken bzw. Linie: Verbrauch Vorjahresmonat (SAMEPERIODLASTYEAR)",
        format: "Säulen #3A3F44; Analysebereich: Durchschnittslinie gestrichelt #1A1A1A; Band als zwei konstante Linien (Mittelwert ± Standardabweichung) mit Schattierung #EFEFEF",
        hinweis: "Artikel über Kreuzfilter aus der Liste darunter; ohne Auswahl der wertgrößte Artikel der Klasse (Measure mit TOPN)." },
      { id: "C", ziel: "v-liste-X", versatz: [0, 20], titel: "Artikel der Klasse", visual: "Tabelle (je Klasse eine, visueller Filter Klasse = X, Y bzw. Z)",
        felder: "Einkaufsartikel, Verbrauchswert, Anteil %, VK %",
        format: "Sortierung nach Verbrauchswert absteigend; Summenzeile ein",
        hinweis: "VK % = DIVIDE(STDEVX.P(VALUES(Kalender[Monat]); [Verbrauch Menge]); AVERAGEX(VALUES(Kalender[Monat]); [Verbrauch Menge])); Klasse als berechnete Spalte der Artikeltabelle über SWITCH(TRUE(); [VK] <= 0,25; \"X\"; [VK] <= 0,5; \"Y\"; \"Z\")." },
    ],
    theme: DK.thema(),
    csv: { name: "xyz_analyse_einkauf_daten.csv", text: () => {
      const z = ["Jahr;Monat;Einkaufsartikel;Warengruppe;Lager;Einheit;Verbrauch_Menge;Verbrauchswert_TEUR"];
      ART.forEach(a => a.menge.forEach((m, i) => z.push([2025 + Math.floor((6 + i) / 12), (6 + i) % 12 + 1, a.name, WG[a.wg],
        a.lager == null ? "ohne Lager (Direktbezug)" : DATA.lager[a.lager], a.einheit, fz(m), fz(a.wert[i])].join(";"))));
      return z.join("\r\n"); } },
    tabellen: () => STAND.map(K => ({ titel: `${K.k}-Artikel, Juli 2026 – Juni 2027 (Anteil ${p1(K.anteil)} %)`,
      kopf: ["Artikel", "Einheit", "Ø Monat", "Std.-Abw.", "VK %", "Verbrauchswert T€", "Anteil %"],
      zeilen: K.liste.map(x => [x.name, x.einheit, mg(x.mu), mg(x.sd), p1(x.vk), t0(x.summe), p1(K.ges ? x.summe / K.ges : 0)]) })),
  });
  zeichnen();
})();
