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
/* Abb. 3.102 „Unternehmensanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links das Stärken-Schwächen-Profil: 21 Kriterien in elf Bereichen (Absatz mit Unterkriterien) mit Lage, Stärke/
   Schwäche, Bewertungsprofil 1–10 gegen einen wählbaren Vergleich, Gewicht und Punkten; rechts die Wettbewerbsstärke
   gegenüber Vorjahr, Ziel 2030 und den Wettbewerbern A, B, C sowie je Business Unit. Daten: unternehmen.json aus
   daten_unternehmen.py (Bereichsmodul strategie_a). Datenschnitte Business Unit und Vergleich wirken auf alle Visuals;
   Klick auf eine Business Unit filtert, Klick auf ein Kriterium zeigt es in beiden Vergleichen; Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, el, tw } = DK;
  const BU = DATA.bu, KRIT = DATA.kriterien, BER = DATA.bereiche, WB = DATA.wettbewerber;
  const VGL = [["vj", "Vorjahr 2026", "Vorjahr 2026"], ["ziel", "Ziel 2030", "Ziel 2030"], ["wb", "Ø Wettbewerber", "Ø der Wettbewerber"],
               ["a", "A", WB[0]], ["b", "B", WB[1]], ["c", "C", WB[2]]];
  const S = { bu: "alle", vgl: "wb", auswahl: null };            // auswahl: {typ: "bu" | "krit", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const z2 = v => zahl(v, 2), z1 = v => zahl(v, 1);
  const kritVon = Object.fromEntries(KRIT.map(k => [k.key, k]));
  const vglText = () => VGL.find(v => v[0] === S.vgl);
  const eb = () => (S.auswahl && S.auswahl.typ === "bu" ? S.auswahl.key : S.bu);
  const ak = () => (S.auswahl && S.auswahl.typ === "krit" ? kritVon[S.auswahl.key] : null);
  const buName = b => (b === "alle" ? "Unternehmen" : BU[+b]);
  // Wert eines Kriteriums: eigene Stände je Business Unit, Wettbewerber für alle Business Units gleich
  function wert(k, feld, b) {
    if (feld === "wb") return (k.wb[0] + k.wb[1] + k.wb[2]) / 3;
    if (feld === "a" || feld === "b" || feld === "c") return k.wb["abc".indexOf(feld)];
    return b === "alle" ? k.u[feld] : k[feld][+b];
  }
  const summe = (ks, feld, b) => ks.reduce((s, k) => s + k.gewicht * wert(k, feld, b), 0);
  const gewicht = ks => ks.reduce((s, k) => s + k.gewicht, 0);
  const SW_TEXT = { S: "Stärke", W: "Schwäche" };
  const sw = (k, b) => (b === "alle" ? k.sw_u : k.sw[+b]);
  const lage = (k, b) => (b === "alle" ? k.lage_u : k.lage[+b]);

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Unternehmen · Bewertung 2027" });
  const selBu = DK.schnitt(L.filter, "Business Unit", "dropdown", { optionen: [["alle", "Alle (Unternehmen)"], ...BU.map((n, i) => [String(i), n])], wert: S.bu, breite: 270,
    onChange: w => { S.bu = w; S.auswahl = null; zeichnen(); } });
  DK.schnitt(L.filter, "Vergleich (A, B, C = Wettbewerber)", "knoepfe", { optionen: VGL.map(v => [v[0], v[1]]), wert: S.vgl, onChange: w => { S.vgl = w; zeichnen(); } });
  const BT = 600, XR = 16 + BT + 22, BR = 992 - BT - 22;
  const bK = DK.box("v-kriterien", 16, 130, BT, 512);
  el("div", { class: "rh-vlinie", style: `left:${16 + BT + 11}px;top:130px;height:512px` }, document.getElementById("seite"));
  const bV = DK.box("v-vergleich", XR, 130, BR, 206);
  DK.haarlinie(344, XR, 16);
  const bB = DK.box("v-bu", XR, 352, BR, 206);

  /* ---------- Berechnung ---------- */
  function zeilen(b) {
    const out = [];
    const blatt = (k, einzug) => out.push({ key: k.key, typ: "blatt", label: k.name, einzug, lage: lage(k, b), marke: sw(k, b), ist: wert(k, "ist", b), vgl: wert(k, S.vgl, b),
                                            gewicht: k.gewicht, punkte: k.gewicht * wert(k, "ist", b), id: "kr-" + k.key, k });
    BER.forEach(ber => {
      const ks = KRIT.filter(k => k.bereich === ber);
      if (ks.length === 1 && !ks[0].unter) { blatt(ks[0], 0); return; }
      const g = gewicht(ks);
      out.push({ key: ber, typ: "gruppe", label: ber, ist: summe(ks, "ist", b) / g, vgl: summe(ks, S.vgl, b) / g, gewicht: g, punkte: summe(ks, "ist", b), id: "gr-absatz" });
      ks.forEach(k => blatt(k, 8));
    });
    out.push({ key: "summe", typ: "summe", label: "Wettbewerbsstärke", ist: summe(KRIT, "ist", b), vgl: summe(KRIT, S.vgl, b), gewicht: 1, punkte: summe(KRIT, "ist", b), id: "kr-summe" });
    return out;
  }
  function vglReihe(b) {             // eigene Stände und Wettbewerber: Wettbewerbsstärke oder gewähltes Kriterium
    const k = ak(), fn = f => (k ? wert(k, f, b) : summe(KRIT, f, b));
    const felder = [["vj", "Vorjahr 2026", "vj"], ["ist", "Ist 2027", "ist"], ["ziel", "Ziel 2030", "plan"], ["a", WB[0], "wb"], ["b", WB[1], "wb"], ["c", WB[2], "wb"], ["wb", "Ø Wettbewerber", "wb"]];
    return { was: k ? k.name : "Wettbewerbsstärke", einheit: k ? "Bewertung" : "Punkte",
             zeilen: felder.map(([f, label, art]) => ({ key: f, label, art, wert: fn(f), fett: f === "ist" || f === S.vgl, id: "vg-" + f })) };
  }
  function buReihe() {
    const k = ak(), fn = b => (k ? wert(k, "ist", b) : summe(KRIT, "ist", b));
    return { was: k ? k.name : "Wettbewerbsstärke", einheit: k ? "Bewertung" : "Punkte",
             zeilen: [...BU.map((n, i) => ({ key: String(i), label: n, art: "ist", wert: fn(String(i)), fett: eb() === String(i), id: "bu-" + i })),
                      { key: "alle", label: "Unternehmen", art: "ist", wert: fn("alle"), fett: eb() === "alle", id: "bu-alle" }] };
  }

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  function botschaftKrit(zs, b) {
    const k = ak();
    if (k) { const i = wert(k, "ist", b), v = wert(k, S.vgl, b);
      return passt([`${k.name} (${lage(k, b)}): Bewertung ${z1(i)}, ${vglText()[2]} ${z1(v)} (${delta(i - v, 1)})`, `${k.name}: Bewertung ${z1(i)}, ${vglText()[2]} ${z1(v)}`], BT); }
    const s = zs[zs.length - 1], bl = zs.filter(z => z.typ === "blatt");
    const vor = bl.slice().sort((x, y) => (y.ist - y.vgl) * y.gewicht - (x.ist - x.vgl) * x.gewicht);
    const top = vor[0], low = vor[vor.length - 1];
    return passt([`${buName(b)}: ${z2(s.ist)} Punkte, ${delta(s.ist - s.vgl, 2)} zu ${vglText()[2]} – Vorsprung bei ${top.label}, Rückstand bei ${low.label}`,
                  `${buName(b)}: ${z2(s.ist)} Punkte, ${delta(s.ist - s.vgl, 2)} zu ${vglText()[2]} – größter Rückstand: ${low.label}`,
                  `${z2(s.ist)} Punkte, ${delta(s.ist - s.vgl, 2)} zu ${vglText()[2]}`], BT);
  }
  function botschaftVgl(r) {
    const w = Object.fromEntries(r.zeilen.map(z => [z.key, z.wert])), f = r.einheit === "Punkte" ? z2 : z1;
    const beste = [["a", "A"], ["b", "B"], ["c", "C"]].sort((x, y) => w[y[0]] - w[x[0]])[0];
    const lageT = w.ist >= w[beste[0]] ? "vor allen Wettbewerbern" : w.ist >= w.wb ? `über dem Ø der Wettbewerber, hinter ${beste[1]}` : "unter dem Ø der Wettbewerber";
    return passt([`Ist ${f(w.ist)} ${lageT} (${f(w[beste[0]])}); Ziel 2030: ${f(w.ziel)}`, `Ist ${f(w.ist)} ${lageT}`, `Ist ${f(w.ist)}, Ziel 2030 ${f(w.ziel)}`], BR);
  }
  function botschaftBu(r) {
    const bs = r.zeilen.filter(z => z.key !== "alle").slice().sort((x, y) => y.wert - x.wert), f = r.einheit === "Punkte" ? z2 : z1;
    return passt([`Am stärksten: ${bs[0].label} (${f(bs[0].wert)}); am schwächsten: ${bs[5].label} (${f(bs[5].wert)})`,
                  `Vorn: ${bs[0].label} (${f(bs[0].wert)})`, `Spanne ${f(bs[5].wert)} bis ${f(bs[0].wert)}`], BR);
  }

  /* ---------- Zeichnen ---------- */
  const SP = { label: [0, 176], lage: [180, 178], marke: 367, skala: [393, 89], gewicht: 546, punkte: 600 };
  function zeichnen() {
    const b = eb(), k = ak();
    selBu.value = S.bu;
    L.kopfNeu({ untertitel: `${buName(b)} · Bewertung 2027 gegenüber ${vglText()[2].replace("Vorjahr 2026", "dem Vorjahr").replace("Ziel 2030", "dem Ziel 2030").replace("Ø der", "dem Ø der")}` });
    const zs = zeilen(b);
    let v = DK.visual(bK, { titel: "Stärken-Schwächen-Profil", einheit: "Bewertung 1 (sehr schlecht) bis 10 (sehr gut)", botschaft: botschaftKrit(zs, b) });
    const t = PROFIL.tabelle(v.flaeche, { breite: BT, spalten: SP, zeilenhoehe: 18, skalaId: "kr-skala", aria: "Stärken-Schwächen-Profil",
      kopf: { label: "Kriterium", lage: "Lage 2027", marke: "S/W" }, zeilen: zs, guenstig: z => z.ist - z.vgl,
      blass: z => !!k && z.key !== k.key, onClick: key => waehlen("krit", key),
      tooltip: z => (z.typ !== "blatt"
        ? [`${z.label} – ${buName(b)}`, `Gewicht ${zahl(z.gewicht * 100, 0)}${NBSP}% · ${z2(z.punkte)} Punkte`, `Ø Bewertung ${z1(z.ist)} · ${vglText()[2]} ${z1(z.vgl)}`]
        : [`${z.label}: ${z.lage}`, `${buName(b)}${sw(z.k, b) ? " · " + SW_TEXT[sw(z.k, b)] : ""}${z.k.quelle === "modell" ? " · aus Modellgrößen abgeleitet" : ""}`,
           `Bewertung 2027: ${z1(z.ist)} · Vorjahr ${z1(wert(z.k, "vj", b))} · Ziel 2030 ${z1(wert(z.k, "ziel", b))}`,
           `Wettbewerber: A ${z.k.wb[0]} · B ${z.k.wb[1]} · C ${z.k.wb[2]} · Ø ${z1(wert(z.k, "wb", b))}`,
           `Gewicht ${zahl(z.gewicht * 100, 0)}${NBSP}% × Bewertung = ${z2(z.punkte)} Punkte`, "Klick zeigt das Kriterium in den Vergleichen"]) });
    if (t.hoehe > v.hoehe) console.error("Unternehmensanalyse: Tabelle zu hoch");
    const rv = vglReihe(b);
    v = DK.visual(bV, { titel: k ? "Bewertung im Vergleich" : "Wettbewerbsstärke im Vergleich", einheit: k ? k.name : "Punkte", botschaft: botschaftVgl(rv) });
    PROFIL.balken(v.flaeche, { breite: v.breite, zeilen: rv.zeilen, max: 10, zeilenhoehe: 22, labelBreite: 150, fmt: rv.einheit === "Punkte" ? z2 : z1, aria: "Vergleich mit Vorjahr, Ziel und Wettbewerbern",
      tooltip: z => [`${rv.was}, ${z.label}${"abc".includes(z.key) || z.key === "wb" ? "" : " – " + buName(b)}`, `${rv.einheit} ${rv.einheit === "Punkte" ? z2(z.wert) : z1(z.wert)} von 10`,
                     z.key === S.vgl ? "gewählter Vergleich" : "", z.art === "wb" ? "Wettbewerber sind für alle Business Units gleich bewertet" : ""] });
    const rb = buReihe();
    v = DK.visual(bB, { titel: k ? "Bewertung je Business Unit" : "Wettbewerbsstärke je Business Unit", einheit: k ? k.name : "Punkte", botschaft: botschaftBu(rb) });
    PROFIL.balken(v.flaeche, { breite: v.breite, zeilen: rb.zeilen, max: 10, zeilenhoehe: 22, labelBreite: 218, fmt: rb.einheit === "Punkte" ? z2 : z1, aria: "Vergleich der Business Units",
      blass: z => S.auswahl && S.auswahl.typ === "bu" && z.key !== S.auswahl.key, onClick: key => waehlen("bu", key),
      tooltip: z => [`${z.label}: ${rb.was}`, `${rb.einheit} ${rb.einheit === "Punkte" ? z2(z.wert) : z1(z.wert)} von 10`,
                     z.key === "alle" ? "umsatzgewichteter Durchschnitt der Business Units" : `Umsatz 2027 (Hochrechnung) ${z1(DATA.umsatz[+z.key])} Mio. €`, "Klick filtert die Seite"] });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kriterien", versatz: [-4, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen die Wettbewerbsstärke, den Abstand zum gewählten Vergleich und wo Vorsprung und Rückstand am größten sind (gewichtet). Das Original zeigte nur „Wettbewerbsstärke 7,03“ in Grün." },
      { nr: 2, ziel: "gr-absatz", anker: "links", versatz: [230, 5], regel: "EXPRESS – Passende Darstellung", titel: "Stärken-Schwächen-Profil",
        text: "Die eigene Bewertung (Punkt) und der Vergleich (Kreis) stehen auf einer Skala; die Verbindung ist blaugrün, wo das Unternehmen vorn liegt, und rot, wo es zurückliegt. Im Original lag nur der eigene Punkt im Raster, die Wettbewerber standen als rot, gelb und grün gefärbte Punktwerte daneben." },
      { nr: 3, ziel: "vg-wb", anker: "links", versatz: [352, 1], regel: "UNIFY – Semantische Notation", titel: "Eine Notation für alle Vergleiche",
        text: "Ist anthrazit, Vorjahr hellgrau, Ziel 2030 wie ein Planwert weiß mit Kontur, Wettbewerber mittelgrau; Balken auf dem Maßstab 0–10. Rot und Blaugrün bleiben den Abweichungen vorbehalten – im Original färbte eine Ampelskala die Wettbewerberwerte je Zeile." },
      { nr: 4, ziel: "kr-summe", anker: "links", versatz: [230, 5], regel: "CHECK – Visuelle Integrität", titel: "Gewichte ergeben 100 %",
        text: "Die Gewichte summieren sich zu 100 % (im Original zu 101 %), Punkte = Gewicht × Bewertung. Finanzen, Lieferbereitschaft und Marktanteil sind aus dem Datenmodell abgeleitet: Liefertreue 85 % statt „gute Liefertreue“ mit Bewertung 10. Die Wettbewerbsstärke sinkt dadurch von 7,03 auf 6,56." },
      { nr: 5, ziel: "v-bu", versatz: [-4, 0], regel: "CONDENSE – Informationsdichte", titel: "Alle Business Units im Vergleich",
        text: "Die Wettbewerbsstärke aller sechs Business Units steht neben dem Profil; dieselben Werte trägt die McKinsey-Matrix (Abb. 3.105). Das Original zeigte nur „SGE 1“." },
      { nr: 6, ziel: "filter", versatz: [-20, 10], regel: "STRUCTURE – Inhalte ordnen", titel: "Ein Vergleich zur Zeit",
        text: "Der Datenschnitt „Vergleich“ ersetzt das Auswahlfeld „Bewertung“ und die fünf Spalten des Originals (Ø Wettbewerber, Δ, A, B, C): Profil und Botschaft beziehen sich immer auf einen Vergleich, alle Werte nebeneinander zeigt das Balkendiagramm." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Raster, Symbole und Verweise",
        text: "Stempel, Gitterlinien, Bildlaufleisten, Symbole zum Löschen und Bearbeiten sowie die blau unterstrichenen Verweise entfallen; die Gliederung zeigt Einzug statt „+“ und „−“." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabelle Kriterium (Bereich, Kriterium, Gewicht), Tabelle Bewertung (Kriterium, Objekt: Business Unit oder Wettbewerber, Stand, Bewertung, Lage), Tabelle Business Unit (Umsatz als Gewicht). Measure Punkte = SUMX(Kriterium, Gewicht × Bewertung).",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Start-Cockpit, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown) und Datenschnitt (Kachel)",
        felder: "Business Unit; Vergleich aus einer unverbundenen Tabelle (Vorjahr, Ziel, Ø Wettbewerber, A, B, C)", hinweis: "Measure Bewertung Vergleich = SWITCH(SELECTEDVALUE(Vergleich[Key]), …)." },
      { id: "C", ziel: "v-kriterien", versatz: [-4, 0], titel: "Stärken-Schwächen-Profil", visual: "Matrix und Punktdiagramm",
        felder: "Matrix: Bereich, Kriterium, Lage, S/W, Gewicht, Punkte. Punktdiagramm: X = Bewertung (1–10), Y = Kriterium; Reihen Ist (gefüllt) und Vergleich (Kontur)",
        format: "Zeilenhöhe und Kategorienabstand angleichen", hinweis: "Verbindung als Fehlerbalken; Farbe über ein Measure: Ist ≥ Vergleich #00806B, sonst #C62828. S/W als Measure (≥ 7 Stärke, ≤ 4 Schwäche)." },
      { id: "D", ziel: "v-vergleich", versatz: [-4, 0], titel: "Wettbewerbsstärke im Vergleich", visual: "Gruppiertes Balkendiagramm",
        felder: "Y-Achse: Vergleichsobjekt (Vorjahr, Ist, Ziel, Wettbewerber); X-Achse: Punkte", format: "X-Achse fest 0–10; Farben: Vorjahr #C9C9C9, Ist #3A3F44, Ziel weiß mit Rahmen, Wettbewerber #A9A9A9" },
      { id: "E", ziel: "v-bu", versatz: [-4, 0], titel: "Business Units im Vergleich", visual: "Gruppiertes Balkendiagramm",
        felder: "Y-Achse: Business Unit; X-Achse: Punkte", format: "X-Achse fest 0–10, Datenbeschriftung an, #3A3F44", hinweis: "Interaktion „Filter“ auf Profil und Vergleich." },
    ],
    theme: DK.thema(),
    csv: { name: "unternehmensanalyse_daten.csv", text: () => {
      const z = ["Business_Unit;Bereich;Kriterium;Lage_2027;Staerke_Schwaeche;Gewicht;Bewertung_Ist_2027;Bewertung_Vorjahr_2026;Bewertung_Ziel_2030;Wettbewerber_A;Wettbewerber_B;Wettbewerber_C;Punkte_Ist_2027"];
      [...BU.map((_, i) => String(i)), "alle"].forEach(b => KRIT.forEach(k => z.push([buName(b), k.bereich, k.name, lage(k, b), SW_TEXT[sw(k, b)] || "", z2(k.gewicht),
        ...["ist", "vj", "ziel"].map(f => z2(wert(k, f, b))), ...k.wb, zahl(k.gewicht * wert(k, "ist", b), 3)].join(";"))));
      return z.join("\r\n"); } },
    tabellen: () => {
      const b = eb(), rv = vglReihe(b), rb = buReihe();
      return [
        { titel: `Stärken-Schwächen-Profil – ${buName(b)} (Vergleich: ${vglText()[2]})`, kopf: ["Kriterium", "Lage", "S/W", "Gewicht", "Ist", "Vergleich", "Punkte"],
          zeilen: zeilen(b).map(z => [z.label, z.lage || "", z.marke || "", zahl(z.gewicht * 100, 0) + " %", z1(z.ist), z1(z.vgl), z2(z.punkte)]) },
        { titel: `${rv.was} im Vergleich – ${buName(b)} (${rv.einheit})`, kopf: ["Objekt", rv.einheit], zeilen: rv.zeilen.map(z => [z.label, z2(z.wert)]) },
        { titel: `${rb.was} je Business Unit (${rb.einheit})`, kopf: ["Business Unit", rb.einheit], zeilen: rb.zeilen.map(z => [z.label, z2(z.wert)]) },
      ];
    },
  });
  zeichnen();
})();
