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
/* PROFIL-ANFANG */
/* Bewertungsprofil – gemeinsamer Baustein der Abb. 3.99 (Umweltanalyse), 3.100 (Marktanalyse) und 3.102
   (Unternehmensanalyse); in allen drei Seiten identisch (Paket strategie_a), nicht Teil des Rahmens.
   PROFIL.tabelle(ziel, {breite, spalten, kopf, zeilen, zeilenhoehe, blass(z), onClick(key), tooltip(z), guenstig(z)})
     spalten: {label: [x, b], lage: [x, b], marke: x, skala: [x, b], gewicht: x (rechtsbündig), punkte: x (rechtsbündig)}
     zeilen:  {key, typ: "gruppe" | "unter" | "blatt" | "summe", label, einzug, lage, marke, ist, vgl, gewicht, punkte, id}
     Skala 1–10: Ist als gefüllter Punkt, Vergleich als Kreis, Verbindung gefärbt nach Wirkung (guenstig(z) > 0 blaugrün).
   PROFIL.balken(ziel, {breite, zeilen: [{key, label, wert, art: "ist" | "vj" | "plan" | "wb", fett, id}], max, fmt,
                        zeilenhoehe, labelBreite, blass(z), onClick(key), tooltip(z)}) – Balken ab Null auf festem Maßstab. */
const PROFIL = (() => {
  "use strict";
  const { sv, tw, zahl, NBSP, FARBE } = DK;
  const KOPF = 22;
  const linie = (g, x1, x2, y, farbe) => sv("line", { x1, x2, y1: y + 0.5, y2: y + 0.5, stroke: farbe, "stroke-width": 1 }, g);
  function tabelle(ziel, o) {
    const ZH = o.zeilenhoehe || 19, W = o.breite, X = o.spalten, n = o.zeilen.length, H = KOPF + n * ZH + 2;
    const svg = sv("svg", { width: W, height: H, role: "img", "aria-label": o.aria || "Bewertungsprofil" }, ziel);
    const sx = v => X.skala[0] + (v - 1) / 9 * X.skala[1];
    const kopf = sv("g", o.kopfId ? { id: o.kopfId } : {}, svg), K = o.kopf;
    sv("text", { x: X.label[0], y: 13, class: "muted" }, kopf, K.label);
    if (X.lage) sv("text", { x: X.lage[0], y: 13, class: "muted" }, kopf, K.lage);
    if (X.marke != null) sv("text", { x: X.marke, y: 13, "text-anchor": "middle", class: "muted" }, kopf, K.marke);
    const gs = sv("g", o.skalaId ? { id: o.skalaId } : {}, kopf);
    sv("text", { x: sx(1), y: 13, "text-anchor": "middle", class: "muted" }, gs, "1");
    sv("text", { x: sx(5.5), y: 13, "text-anchor": "middle", class: "muted" }, gs, K.skala || "Bewertung");
    sv("text", { x: sx(10), y: 13, "text-anchor": "middle", class: "muted" }, gs, "10");
    if (X.gewicht != null) sv("text", { x: X.gewicht, y: 13, "text-anchor": "end", class: "muted" }, kopf, K.gewicht || "Gewicht");
    sv("text", { x: X.punkte, y: 13, "text-anchor": "end", class: "muted" }, kopf, K.punkte || "Punkte");
    linie(svg, 0, W, KOPF - 2, "var(--ac)");
    [1, 4, 7, 10].forEach(t => sv("line", { x1: sx(t), x2: sx(t), y1: KOPF, y2: KOPF + n * ZH, stroke: "#E4E4E4", "stroke-width": 1 }, svg));
    o.zeilen.forEach((z, i) => {
      const y = KOPF + i * ZH, yc = y + ZH / 2, fett = z.typ === "gruppe" || z.typ === "summe";
      const klick = o.onClick && z.typ === "blatt";
      const g = sv("g", { class: (klick ? "dk-klick" : "") + (o.blass && o.blass(z) ? " dk-blass" : ""), ...(z.id ? { id: z.id } : {}) }, svg);
      if (i > 0) linie(g, 0, W, y - 1, z.typ === "summe" ? "var(--ac)" : z.typ === "gruppe" ? "#9A9A9A" : "#EFEFEF");
      const st = fett ? "font-weight:bold" : "";
      const xl = X.label[0] + (z.einzug || 0);
      if (tw(z.label, 14, fett) > X.label[1] - (z.einzug || 0)) console.error("Profil: Bezeichnung zu breit: " + z.label);
      sv("text", { x: xl, y: yc, dy: "0.35em", style: st }, g, z.label);
      if (X.lage && z.lage) {
        if (tw(z.lage) > X.lage[1]) console.error("Profil: Text zu breit: " + z.lage);
        sv("text", { x: X.lage[0], y: yc, dy: "0.35em", class: fett || z.typ === "unter" ? "muted" : "" }, g, z.lage);
      }
      if (X.marke != null && z.marke) sv("text", { x: X.marke, y: yc, dy: "0.35em", "text-anchor": "middle" }, g, z.marke);
      if (z.ist != null) {
        if (z.vgl != null && Math.abs(z.vgl - z.ist) >= 0.05) {
          const w = o.guenstig ? o.guenstig(z) : z.ist - z.vgl;
          sv("line", { x1: sx(z.ist), x2: sx(z.vgl), y1: yc + 0.5, y2: yc + 0.5, stroke: w > 0 ? FARBE.gut : FARBE.schlecht, "stroke-width": 3 }, g);
        }
        if (z.vgl != null) sv("circle", { cx: sx(z.vgl), cy: yc + 0.5, r: 4, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1.5 }, g);
        sv("circle", { cx: sx(z.ist), cy: yc + 0.5, r: fett ? 5 : 4.5, fill: FARBE.ist }, g);
      }
      if (X.gewicht != null && z.gewicht != null) sv("text", { x: X.gewicht, y: yc, dy: "0.35em", "text-anchor": "end", style: st }, g, zahl(z.gewicht * 100, 0) + NBSP + "%");
      if (z.punkte != null) sv("text", { x: X.punkte, y: yc, dy: "0.35em", "text-anchor": "end", style: st }, g, zahl(z.punkte, 2));
      const hit = sv("rect", { x: 0, y, width: W, height: ZH, fill: "transparent" }, g);
      if (klick) hit.addEventListener("click", () => o.onClick(z.key));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(z));
    });
    return { svg, hoehe: H };
  }
  function balken(ziel, o) {
    const ZH = o.zeilenhoehe || 21, W = o.breite, n = o.zeilen.length, max = o.max || 10;
    const svg = sv("svg", { width: W, height: n * ZH, role: "img", "aria-label": o.aria || "Balkendiagramm" }, ziel);
    const lw = o.labelBreite || Math.ceil(Math.max(...o.zeilen.map(z => tw(z.label, 14, z.fett)))) + 10;
    const vw = Math.ceil(Math.max(...o.zeilen.map(z => tw(o.fmt(z.wert), 14, true)))) + 8, pw = W - lw - vw;
    const FARBEN = { ist: "var(--ac)", vj: "var(--py)", wb: "#A9A9A9" };
    o.zeilen.forEach((z, i) => {
      const y = i * ZH, yc = y + ZH / 2, bh = Math.round(ZH * 0.62), b = Math.max(1, z.wert / max * pw);
      const g = sv("g", { class: (o.onClick ? "dk-klick" : "") + (o.blass && o.blass(z) ? " dk-blass" : ""), ...(z.id ? { id: z.id } : {}) }, svg);
      if (tw(z.label, 14, z.fett) > lw - 6) console.error("Profil: Balkenbeschriftung zu breit: " + z.label);
      sv("text", { x: 0, y: yc, dy: "0.35em", style: z.fett ? "font-weight:bold" : "" }, g, z.label);
      if (z.art === "plan") sv("rect", { x: lw + 0.5, y: yc - bh / 2 + 0.5, width: Math.max(0, b - 1), height: bh - 1, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      else sv("rect", { x: lw, y: yc - bh / 2, width: b, height: bh, fill: FARBEN[z.art] || FARBEN.ist }, g);
      sv("text", { x: lw + b + 5, y: yc, dy: "0.35em", style: z.fett ? "font-weight:bold" : "" }, g, o.fmt(z.wert));
      const hit = sv("rect", { x: 0, y, width: W, height: ZH, fill: "transparent" }, g);
      if (o.onClick) hit.addEventListener("click", () => o.onClick(z.key));
      if (o.tooltip) RAHMEN.tooltip(hit, () => o.tooltip(z));
    });
    sv("line", { x1: lw - 0.5, x2: lw - 0.5, y1: 0, y2: n * ZH, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    return svg;
  }
  return { tabelle, balken, KOPF };
})();
/* PROFIL-ENDE */
/* Abb. 3.99 „Umweltanalyse in Form der PEST-Analyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Oben die Umweltattraktivität (Punkte = Gewicht × Bewertung) nach den vier Bereichen und im Zeitvergleich mit drei
   Szenarien 2030, unten die 24 Umweltfaktoren mit Lage, Chance/Risiko, Bewertungsprofil 1–10, Gewicht und Punkten.
   Daten: umwelt.json aus daten_umwelt.py (Bereichsmodul strategie_a). Datenschnitt Vergleich (Vorjahr oder Szenario
   2030) wirkt auf alle Visuals; Klick auf einen Bereich oder Faktor hebt hervor und filtert, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, tw } = DK;
  const BER = DATA.bereiche, FAK = DATA.faktoren;
  const VGL = [["vj", "Vorjahr 2026", "Vorjahr"], ["pess", "2030 pessimistisch", "pessimistisches Szenario 2030"],
               ["real", "2030 realistisch", "realistisches Szenario 2030"], ["opt", "2030 optimistisch", "optimistisches Szenario 2030"]];
  const S = { vgl: "real", auswahl: null, sort: null };          // auswahl: {typ: "bereich" | "faktor", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const z2 = v => zahl(v, 2), z1 = v => zahl(v, 1);
  const berName = k => BER.find(b => b.key === k).name;
  const fakVon = Object.fromEntries(FAK.map(f => [f.key, f]));
  const vglText = () => VGL.find(v => v[0] === S.vgl);
  const punkte = (fs, feld) => fs.reduce((s, f) => s + f.gewicht * f[feld], 0);
  const gewicht = fs => fs.reduce((s, f) => s + f.gewicht, 0);
  // Wirkung: gegenüber dem Vorjahr zählt Ist − Vorjahr, gegenüber einem Szenario Szenario − Ist
  const diff = (ist, vgl) => (S.vgl === "vj" ? ist - vgl : vgl - ist);
  const aktBereich = () => (S.auswahl ? (S.auswahl.typ === "bereich" ? S.auswahl.key : fakVon[S.auswahl.key].bereich) : null);
  const MARKE = { O: "C", T: "R" }, MARKE_TEXT = { O: "Chance", T: "Risiko" };

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Unternehmen · Bewertung 2027" });
  DK.schnitt(L.filter, "Vergleich", "knoepfe", { optionen: VGL.map(v => [v[0], v[1]]), wert: S.vgl,
    onChange: w => { S.vgl = w; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Bewertung");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "1 = kritisch, 10 = günstig · C Chance, R Risiko");
  const HB = 486;
  const bB = DK.box("v-bereiche", 16, 130, HB, 168);
  const bS = DK.box("v-szenarien", 16 + HB + 20, 130, HB, 168);
  DK.haarlinie(306);
  const bF = DK.box("v-faktoren", 16, 314, 992, 328);

  /* ---------- Berechnung ---------- */
  function bereiche() {
    return BER.map(b => { const fs = FAK.filter(f => f.bereich === b.key);
      return { key: b.key, name: b.name, gewicht: gewicht(fs), ist: punkte(fs, "ist"), vgl: punkte(fs, S.vgl) }; });
  }
  function reihe() {                 // Werte für Zeitvergleich und Szenarien: Gesamt, Bereich (Ø Bewertung) oder Faktor
    const felder = [["vj", "Vorjahr 2026", "vj"], ["ist", "Ist 2027", "ist"], ["pess", "2030 pessimistisch", "plan"],
                    ["real", "2030 realistisch", "plan"], ["opt", "2030 optimistisch", "plan"]];
    let fn, was, einheit;
    if (S.auswahl && S.auswahl.typ === "faktor") { const f = fakVon[S.auswahl.key]; fn = k => f[k]; was = f.name; einheit = "Bewertung"; }
    else if (S.auswahl) { const fs = FAK.filter(f => f.bereich === S.auswahl.key); fn = k => punkte(fs, k) / gewicht(fs); was = berName(S.auswahl.key); einheit = "Ø Bewertung"; }
    else { fn = k => punkte(FAK, k); was = "Umweltattraktivität"; einheit = "Punkte"; }
    return { was, einheit, zeilen: felder.map(([k, label, art]) => ({ key: k, label, art, wert: fn(k), fett: k === "ist" || k === S.vgl })) };
  }

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  function botschaftBereiche(bs) {
    const ist = punkte(FAK, "ist"), vgl = punkte(FAK, S.vgl), d = diff(ist, vgl);
    const a = aktBereich();
    if (a) { const b = bs.find(x => x.key === a), db = diff(b.ist, b.vgl);
      return passt([`${b.name}: ${z2(b.ist)} Punkte bei ${zahl(b.gewicht * 100, 0)}${NBSP}% Gewicht; ${vglText()[2]} ${z2(b.vgl)} (${delta(db, 2)})`,
                    `${b.name}: ${z2(b.ist)} Punkte; ${vglText()[1]} ${z2(b.vgl)}`], HB); }
    const g = bs.slice().sort((x, y) => diff(x.ist, x.vgl) - diff(y.ist, y.vgl))[0];
    if (S.vgl === "vj") return passt([`${z2(ist)} von 10 Punkten, ${delta(d, 2)} zum Vorjahr – vor allem ${g.name} schwächer`, `${z2(ist)} von 10 Punkten, ${delta(d, 2)} zum Vorjahr`], HB);
    return passt([`Heute ${z2(ist)} von 10 Punkten; ${vglText()[2]}: ${z2(vgl)} (${delta(d, 2)})`, `Heute ${z2(ist)} Punkte; ${vglText()[1]}: ${z2(vgl)}`], HB);
  }
  function botschaftSzenarien(r) {
    const w = Object.fromEntries(r.zeilen.map(z => [z.key, z.wert])), f = r.einheit === "Punkte" ? z2 : z1;
    return passt([`${r.was}: 2030 zwischen ${f(w.pess)} und ${f(w.opt)}, realistisch ${f(w.real)} – heute ${f(w.ist)}`,
                  `2030 zwischen ${f(w.pess)} und ${f(w.opt)}, heute ${f(w.ist)}`], HB);
  }
  function botschaftFaktoren() {
    if (S.auswahl && S.auswahl.typ === "faktor") { const f = fakVon[S.auswahl.key];
      return passt([`${f.name} (${f.lage}): Bewertung ${f.ist}, ${vglText()[2]} ${f[S.vgl]} – Gewicht ${zahl(f.gewicht * 100, 0)}${NBSP}%, ${z2(f.gewicht * f.ist)} Punkte`], 992); }
    const a = aktBereich(), fs = FAK.filter(f => !a || f.bereich === a);
    const besser = fs.filter(f => diff(f.ist, f[S.vgl]) > 0), schl = fs.filter(f => diff(f.ist, f[S.vgl]) < 0);
    const g = schl.slice().sort((x, y) => diff(x.ist, x[S.vgl]) * x.gewicht - diff(y.ist, y[S.vgl]) * y.gewicht)[0];
    const wer = a ? berName(a) + ": " : "";
    const fak = n => n + (n === 1 ? " Faktor" : " Faktoren"), gross = t => t[0].toUpperCase() + t.slice(1);
    const kopf = S.vgl === "vj" ? `${wer}Gegenüber 2026: ${fak(schl.length)} schlechter, ${besser.length} besser bewertet`
                                : `${wer}${gross(vglText()[2])}: ${fak(besser.length)} besser, ${schl.length} schlechter als heute`;
    const zus = g ? ` – größter Rückgang: ${g.name} (${S.vgl === "vj" ? g.vj + " → " + g.ist : g.ist + " → " + g[S.vgl]})` : "";
    return passt([kopf + zus, kopf], 992);
  }

  /* ---------- Faktortabelle in zwei Hälften ---------- */
  const SP = { label: [0, 150], lage: [154, 120], marke: 286, skala: [311, 79], gewicht: 436, punkte: 480 };
  function faktorZeilen(keys) {
    const out = [];
    keys.forEach(bk => {
      const fs = FAK.filter(f => f.bereich === bk), g = gewicht(fs);
      out.push({ key: bk, typ: "gruppe", label: berName(bk), bereich: bk, ist: punkte(fs, "ist") / g, vgl: punkte(fs, S.vgl) / g, gewicht: g, punkte: punkte(fs, "ist"), id: "gr-" + bk });
      fs.forEach(f => out.push({ key: f.key, typ: "blatt", label: f.name, einzug: 6, lage: f.lage, marke: MARKE[f.ot], bereich: bk, ist: f.ist, vgl: f[S.vgl],
                                 gewicht: f.gewicht, punkte: f.gewicht * f.ist, id: "fa-" + f.key, f }));
    });
    return out;
  }
  function faktorTabelle(flaeche) {
    const a = aktBereich();
    [["P", "W"], ["S", "T"]].forEach((keys, i) => {
      const d = el("div", { style: `position:absolute;left:${i * 512}px;top:0;width:480px`, id: "fa-haelfte-" + i }, flaeche);
      PROFIL.tabelle(d, { breite: 480, spalten: SP, zeilenhoehe: 18, skalaId: "fa-skala-" + i, aria: "Umweltfaktoren mit Bewertungsprofil",
        kopf: { label: "Faktor", lage: "Lage 2027", marke: "C/R", skala: "bis", gewicht: "Gew.", punkte: "Pkt." }, zeilen: faktorZeilen(keys),
        guenstig: z => diff(z.ist, z.vgl),
        blass: z => (S.auswahl ? (S.auswahl.typ === "faktor" ? z.key !== S.auswahl.key : z.bereich !== a) : false),
        onClick: k => waehlen("faktor", k),
        tooltip: z => (z.typ === "gruppe"
          ? [z.label, `Gewicht ${zahl(z.gewicht * 100, 0)}${NBSP}% · ${z2(z.punkte)} Punkte`, `Ø Bewertung ${z1(z.ist)} · ${vglText()[1]} ${z1(z.vgl)}`]
          : [`${z.label}: ${z.lage}`, `${berName(z.bereich)}${z.f.ot ? " · " + MARKE_TEXT[z.f.ot] : ""}`, `Bewertung 2027: ${z.f.ist} · Vorjahr ${z.f.vj}`,
             `2030: pessimistisch ${z.f.pess} · realistisch ${z.f.real} · optimistisch ${z.f.opt}`,
             `Gewicht ${zahl(z.gewicht * 100, 0)}${NBSP}% × Bewertung ${z.f.ist} = ${z2(z.punkte)} Punkte`, "Klick zeigt den Faktor im Zeitvergleich"]) });
    });
    el("div", { class: "rh-vlinie", style: "left:496px;top:0;height:276px" }, flaeche);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `Unternehmen · Bewertung 2027 gegenüber ${vglText()[1].replace("Vorjahr 2026", "dem Vorjahr").replace("2030 ", "Szenario 2030 ")}` });
    let bs = bereiche();
    let v = DK.visual(bB, { titel: "Umweltattraktivität nach Bereichen", einheit: "Punkte", botschaft: botschaftBereiche(bs) });
    const zeilen = bs.map(b => ({ key: b.key, label: b.name, werte: { gewicht: b.gewicht, ist: b.ist, vgl: b.vgl, d: diff(b.ist, b.vgl) } }));
    if (S.sort) zeilen.sort((x, y) => (S.sort.key === "label" ? x.label.localeCompare(y.label, "de") : x.werte[S.sort.key] - y.werte[S.sort.key]) * (S.sort.ab ? -1 : 1));
    const gi = punkte(FAK, "ist"), gv = punkte(FAK, S.vgl);
    zeilen.push({ key: "summe", label: "Umweltattraktivität", summe: true, werte: { gewicht: 1, ist: gi, vgl: gv, d: diff(gi, gv) } });
    DK.matrix(v.flaeche, { zeilen, zeilenhoehe: 19, auswahl: aktBereich(), onClick: k => waehlen("bereich", k),
      sortierung: S.sort, onSort: k => { S.sort = S.sort && S.sort.key === k ? (S.sort.ab ? null : { key: k, ab: true }) : { key: k, ab: false }; zeichnen(); },
      spalten: [{ key: "label", titel: "Bereich" }, { key: "gewicht", titel: "Gewicht", breite: 70, fmt: x => zahl(x * 100, 0) + NBSP + "%" },
                { key: "ist", titel: "Ist 2027", breite: 76, fmt: z2 }, { key: "vgl", titel: S.vgl === "vj" ? "Vorjahr" : "2030", breite: 70, fmt: z2, id: "sp-vgl" },
                { key: "d", titel: S.vgl === "vj" ? "ΔVJ" : "Δ zu Ist", breite: 130, typ: "delta", richtung: 1, nk: 2, textBreite: 52, id: "sp-delta" }],
      tooltip: z => [z.label, `Gewicht ${zahl(z.werte.gewicht * 100, 0)}${NBSP}% · Ist 2027 ${z2(z.werte.ist)} Punkte`, `${vglText()[1]} ${z2(z.werte.vgl)} Punkte (${delta(z.werte.d, 2)})`,
                     `Ø Bewertung ${z1(z.werte.ist / z.werte.gewicht)} von 10`, "Klick filtert die Faktoren"] });
    const r = reihe();
    v = DK.visual(bS, { titel: "Zeitvergleich und Szenarien 2030", einheit: r.einheit, botschaft: botschaftSzenarien(r) });
    PROFIL.balken(v.flaeche, { breite: v.breite, zeilen: r.zeilen.map(z => ({ ...z, id: "sz-" + z.key })), max: 10, zeilenhoehe: 22, labelBreite: 150,
      fmt: r.einheit === "Bewertung" ? x => zahl(x, 0) : r.einheit === "Punkte" ? z2 : z1, aria: "Zeitvergleich und Szenarien",
      tooltip: z => [`${r.was}, ${z.label}`, `${r.einheit} ${r.einheit === "Punkte" ? z2(z.wert) : z1(z.wert)} von 10`, z.key === S.vgl ? "gewählter Vergleich" : ""] });
    v = DK.visual(bF, { titel: "Umweltfaktoren", einheit: "Bewertung 1–10, Gewicht und Punkte", botschaft: botschaftFaktoren() });
    faktorTabelle(v.flaeche);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-bereiche", versatz: [-4, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Jedes Visual trägt einen berechneten Satz: wie attraktiv die Umwelt heute ist, wohin die Szenarien führen und welche Faktoren sich ändern. Das Original zeigte nur „Umweltattraktivität 6,12“ in Grün." },
      { nr: 2, ziel: "gr-P", anker: "links", versatz: [200, 2], regel: "EXPRESS – Passende Darstellung", titel: "Profil mit Vergleich statt Punktraster",
        text: "Jeder Faktor steht als Punkt auf der Skala 1–10, der Kreis zeigt den gewählten Vergleich (Vorjahr oder Szenario 2030), die Verbindung die Veränderung. Im Original lag ein Punkt in einem Raster aus zehn Spalten; die Szenarien standen nur als Zahlenkolonnen daneben." },
      { nr: 3, ziel: "sz-real", anker: "links", versatz: [424, 1], regel: "UNIFY – Semantische Notation", titel: "Ist, Vorjahr und Szenarien wie überall",
        text: "Ist anthrazit, Vorjahr hellgrau, Szenarien wie Planwerte weiß mit Kontur; Veränderungen blaugrün (günstiger) oder rot (kritischer). Das Original markierte Abweichungen mit roten und grünen Rähmchen und nutzte im Diagramm eine rote Linie ohne erklärte Bedeutung." },
      { nr: 4, ziel: "sp-delta", versatz: [0, -4], regel: "CHECK – Visuelle Integrität", titel: "Abweichung mit Richtung",
        text: "Die Abweichung ist als „Szenario minus Ist“ bzw. „Ist minus Vorjahr“ benannt und nach ihrer Wirkung gefärbt; alle Balken einer Spalte haben einen Maßstab. Im Original hieß die Spalte „Δ Ø Szen.“ und verglich mit dem Mittel dreier Szenarien, das keinem Szenario entspricht. Die Jahresangabe „2021“ ist auf 2027 fortgeschrieben." },
      { nr: 5, ziel: "gr-S", anker: "links", versatz: [200, 2], regel: "CONDENSE – Informationsdichte", titel: "24 Faktoren auf einen Blick",
        text: "Die Faktoren stehen in zwei Spaltenblöcken ohne Bildlaufleiste; die Bereichszeilen tragen Gewicht, Ø Bewertung und Punkte. Die Punktwerte der Szenarien je Faktor stehen im Tooltip und in der Wertetabelle." },
      { nr: 6, ziel: "filter", versatz: [-20, 10], regel: "STRUCTURE – Inhalte ordnen", titel: "Vom Ergebnis zum Faktor",
        text: "Oben das Ergebnis nach Bereichen und im Zeitvergleich, unten die Faktoren in der Reihenfolge P-E-S-T. Der Datenschnitt „Vergleich“ ersetzt das Auswahlfeld „Bewertung“ des Originals und wirkt auf alle drei Visuals; ein Klick auf Bereich oder Faktor zeigt dessen Entwicklung." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Raster und Symbole",
        text: "Stempel, Gitterlinien, Symbole zum Löschen, Anlegen und Bearbeiten und die grauen Felder für „O“ und „T“ entfallen; Chance und Risiko stehen als C und R (wie in der Balanced Chance and Risk Card)." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabelle Faktor (Bereich, Faktor, Lage, Chance/Risiko, Gewicht) und Tabelle Bewertung (Faktor, Stand: Vorjahr, Ist, 2030 pessimistisch/realistisch/optimistisch, Bewertung); Measure Punkte = SUMX(Faktor, Gewicht × Bewertung).",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Start-Cockpit, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitt Vergleich", visual: "Datenschnitt (Kachel, Einfachauswahl)",
        felder: "Vergleichsstand aus einer unverbundenen Tabelle (Vorjahr 2026, 2030 pessimistisch, realistisch, optimistisch)", hinweis: "Measure Punkte Vergleich = CALCULATE([Punkte], TREATAS(VALUES(Vergleich[Stand]), Bewertung[Stand]))." },
      { id: "C", ziel: "v-bereiche", versatz: [-4, 0], titel: "Umweltattraktivität nach Bereichen", visual: "Matrix",
        felder: "Zeilen: Bereich; Werte: Gewicht, Punkte Ist, Punkte Vergleich, Abweichung", format: "Abweichung mit Datenbalken, positiv #00806B, negativ #C62828; Summenzeile fett" },
      { id: "D", ziel: "v-szenarien", versatz: [-4, 0], titel: "Zeitvergleich und Szenarien", visual: "Gruppiertes Balkendiagramm",
        felder: "Y-Achse: Stand; X-Achse: Punkte", format: "X-Achse fest 0–10; Farben je Stand: Vorjahr #C9C9C9, Ist #3A3F44, Szenarien weiß mit Rahmen #3A3F44; Datenbeschriftung an" },
      { id: "E", ziel: "v-faktoren", versatz: [-4, 0], titel: "Umweltfaktoren", visual: "Matrix und Punktdiagramm (je Block)",
        felder: "Matrix: Bereich, Faktor, Lage, C/R, Gewicht, Punkte. Punktdiagramm: X = Bewertung (1–10), Y = Faktor; Reihen Ist (gefüllt) und Vergleich (nur Kontur)",
        format: "Zeilenhöhe der Matrix und Kategorienabstand des Punktdiagramms angleichen", hinweis: "Verbindung als Fehlerbalken der Reihe Ist (Grenze = Vergleich); Farbe über ein Measure nach Vorzeichen." },
    ],
    theme: DK.thema(),
    csv: { name: "umweltanalyse_daten.csv", text: () => {
      const z = ["Bereich;Faktor;Lage_2027;Chance_Risiko;Gewicht;Bewertung_Ist_2027;Bewertung_Vorjahr_2026;Bewertung_2030_pessimistisch;Bewertung_2030_realistisch;Bewertung_2030_optimistisch;Punkte_Ist_2027"];
      FAK.forEach(f => z.push([berName(f.bereich), f.name, f.lage, MARKE_TEXT[f.ot] || "", z2(f.gewicht), f.ist, f.vj, f.pess, f.real, f.opt, z2(f.gewicht * f.ist)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const bs = bereiche(), r = reihe();
      return [
        { titel: `Umweltattraktivität nach Bereichen (Punkte) – Vergleich: ${vglText()[1]}`, kopf: ["Bereich", "Gewicht", "Ist 2027", "Vergleich", "Δ"],
          zeilen: bs.map(b => [b.name, zahl(b.gewicht * 100, 0) + " %", z2(b.ist), z2(b.vgl), delta(diff(b.ist, b.vgl), 2)])
            .concat([["Umweltattraktivität", "100 %", z2(punkte(FAK, "ist")), z2(punkte(FAK, S.vgl)), delta(diff(punkte(FAK, "ist"), punkte(FAK, S.vgl)), 2)]]) },
        { titel: `Zeitvergleich und Szenarien – ${r.was} (${r.einheit})`, kopf: ["Stand", r.einheit], zeilen: r.zeilen.map(z => [z.label, z2(z.wert)]) },
        { titel: "Umweltfaktoren (Bewertung 1–10)", kopf: ["Faktor", "Lage", "C/R", "Gew.", "Ist", "VJ", "pess.", "real.", "opt.", "Punkte"],
          zeilen: FAK.filter(f => !aktBereich() || f.bereich === aktBereich()).map(f => [f.name, f.lage, MARKE[f.ot] || "", zahl(f.gewicht * 100, 0) + " %", String(f.ist), String(f.vj), String(f.pess), String(f.real), String(f.opt), z2(f.gewicht * f.ist)]) },
      ];
    },
  });
  zeichnen();
})();
