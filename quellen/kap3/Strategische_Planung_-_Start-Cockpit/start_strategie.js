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
/* Abb. 3.97 „Strategische Planung – Start-Cockpit“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Einstieg der Leitung in das strategische Controlling: nachhaltige Ziele (wirtschaftlich, ökologisch, sozial) mit
   Status quo 2027 und Vision 2030 auf der Skala 1–10, sechs strategische Kennzahlen als Bullet-Charts und rechts die
   Navigation zu den Analysen (Abb. 3.98–3.107), den strategischen Instrumenten (Abb. 3.2–3.5) und den Bereichen.
   Daten: start_strategie.json aus daten_start_strategie.py (Bereichsmodul strategie_a, Kennzahlen aus dem
   Basismodell). Datenschnitt Dimension wirkt auf beide Visuals; Klick auf eine Dimension oder Kennzahl hebt hervor,
   Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const KZ = DATA.kennzahlen, ZIELE = DATA.ziele;
  const S = { dim: "alle", auswahl: null };            // auswahl: {typ: "dim" | "kz", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const dimName = k => ZIELE.find(z => z.key === k).name;
  const FMT = {
    pc: v => zahl(v * 100, 1) + NBSP + "%",
    ae: v => delta(v * 100, 1, NBSP + "%"),
    mio: v => zahl(v / 1000, 2),
  };
  const aktiveDim = () => (S.auswahl ? (S.auswahl.typ === "dim" ? S.auswahl.key : KZ.find(k => k.key === S.auswahl.key).dim) : null);
  const ziele = () => ZIELE.filter(z => S.dim === "alle" || z.key === S.dim);
  const kennzahlen = () => KZ.filter(k => S.dim === "alle" || k.dim === S.dim).map(k => ({ ...k, fmt: FMT[k.fmt] }));
  const dAbw = (k, ref) => (k.prozent ? delta((k.ist - ref) * 100, 1, NBSP + "%-Pkt.") : delta((k.ist - ref) / Math.abs(ref) * 100, 1, NBSP + "%"));

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], navigation: "spalte",
                           untertitel: "Unternehmen · Januar–Juni 2027 · Vision 2030" });
  const W = L.inhalt.b;
  DK.schnitt(L.filter, "Dimension der Nachhaltigkeit", "knoepfe", {
    optionen: [["alle", "Alle"], ...ZIELE.map(z => [z.key, z.name])], wert: S.dim,
    onChange: w => { S.dim = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Zeitraum");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027, Ziele 2027 und 2030");
  const bZiele = DK.box("v-ziele", 16, 130, W, 196);
  DK.haarlinie(334, 16, 1024 - 16 - W);
  const bKz = DK.box("v-kennzahlen", 16, 342, W, 300);

  /* ---------- Navigation: strategische Instrumente (Abb. 3.2–3.5) ergänzen ---------- */
  (() => {
    const vor = [...L.nav.querySelectorAll(".rh-kopf")].find(k => k.textContent === "Weitere Bereiche");
    const kopf = el("div", { class: "rh-kopf", id: "nav-instrumente-kopf" }, null, "Strategische Instrumente");
    const ul = el("ul", { id: "nav-instrumente" });
    L.nav.insertBefore(kopf, vor); L.nav.insertBefore(ul, vor);
    DATA.instrumente.forEach(([text, stem]) => RAHMEN.link(el("li", {}, ul), text, stem));
    if (L.nav.scrollHeight > L.nav.clientHeight + 1) console.error("Start-Cockpit: Navigation passt nicht in die Spalte");
    ul.querySelectorAll("li").forEach(li => { if (li.scrollWidth > li.clientWidth + 1) console.error("Navigationseintrag gekürzt: " + li.textContent); });
  })();

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  function botschaftZiele(zs) {
    const d = aktiveDim();
    if (d && zs.some(z => z.key === d)) {
      const z = zs.find(x => x.key === d);
      return passt([`${z.name}: Status quo ${z.ist} von 10 Punkten, Vision 2030 ${z.ziel} – Lücke ${z.ziel - z.ist} Punkte`,
                    `${z.name}: ${z.ist} Punkte, Vision 2030 ${z.ziel}`], W);
    }
    const g = zs.slice().sort((a, b) => (b.ziel - b.ist) - (a.ziel - a.ist))[0];
    if (zs.length === 1) return `${g.name}: ${g.ziel - g.ist} Punkte Lücke zwischen Status quo (${g.ist}) und Vision 2030 (${g.ziel})`;
    const rest = zs.filter(z => z !== g).map(z => `${z.name.toLowerCase()} ${z.ziel - z.ist}`).join(", ");
    return passt([`Größte Lücke zur Vision 2030: ${g.name}e Ziele mit ${g.ziel - g.ist} Punkten (${rest})`,
                  `Größte Lücke zur Vision 2030: ${g.name}e Ziele, ${g.ziel - g.ist} Punkte`], W);
  }
  function botschaftKz(ks) {
    const k = Object.fromEntries(ks.map(x => [x.key, x]));
    if (S.auswahl && S.auswahl.typ === "kz" && k[S.auswahl.key]) {
      const x = k[S.auswahl.key];
      return passt([`${x.label}: ${x.fmt(x.ist)}, ${dAbw(x, x.plan)} gegenüber ${x.art} (${x.fmt(x.plan)}) und ${dAbw(x, x.vj)} gegenüber Vorjahr`,
                    `${x.label}: ${x.fmt(x.ist)}, ${dAbw(x, x.plan)} zum ${x.art}, ${dAbw(x, x.vj)} zum Vorjahr`], W);
    }
    const n = ks.filter(x => (x.ist - x.plan) * x.richtung < 0).length;
    const teile = [];
    if (k.roi) teile.push(`ROI ${k.roi.fmt(k.roi.ist)} statt ${k.roi.fmt(k.roi.plan)}`);
    if (k.energie) teile.push(`Energieintensität ${k.energie.fmt(k.energie.ist)} statt ${k.energie.fmt(k.energie.plan)}`);
    if (k.zufriedenheit && teile.length < 2) teile.push(`Mitarbeiterzufriedenheit ${k.zufriedenheit.fmt(k.zufriedenheit.ist)} statt ${k.zufriedenheit.fmt(k.zufriedenheit.plan)}`);
    if (k.sozial && teile.length < 2) teile.push(`soziales Engagement ${k.sozial.fmt(k.sozial.ist)} statt ${k.sozial.fmt(k.sozial.plan)} Mio. €`);
    if (k.wachstum && teile.length < 2) teile.push(`Umsatzwachstum ${k.wachstum.fmt(k.wachstum.ist)} statt ${k.wachstum.fmt(k.wachstum.plan)}`);
    const kopf = n === ks.length ? (n === 2 ? "Beide Kennzahlen" : `Alle ${n} Kennzahlen`) + " verfehlen Plan bzw. Ziel" : `${n} von ${ks.length} Kennzahlen verfehlen Plan bzw. Ziel`;
    return passt([`${kopf}: ${teile.join(", ")}`, `${kopf}: ${teile[0]}`, kopf], W);
  }

  /* ---------- Nachhaltige Ziele: Status quo und Vision auf der Skala 1–10 ---------- */
  function umbrechen(text, breite) {
    const out = [""];
    text.split(" ").forEach(w => {
      const t = out[out.length - 1] ? out[out.length - 1] + " " + w : w;
      if (tw(t) <= breite) out[out.length - 1] = t; else out.push(w);
    });
    if (out.length > 2) console.error("Nachhaltige Ziele: Text braucht mehr als zwei Zeilen: " + text);
    return out;
  }
  function zielDiagramm(flaeche, breite, hoehe, zs) {
    const kopfH = 34, rh = Math.min(42, Math.floor((hoehe - kopfH) / zs.length));
    const svg = sv("svg", { width: breite, height: kopfH + rh * zs.length, role: "img", "aria-label": "Nachhaltige Ziele: Bewertung Status quo und Vision" }, flaeche);
    const xT1 = 104, bT = 240, xS = 362, bS = 156, xT2 = 538, bT2 = breite - xT2;
    const sx = v => xS + (v - 1) / 9 * bS;
    const kopf = sv("g", { id: "nz-kopf" }, svg);
    sv("text", { x: xT1, y: 12, class: "muted" }, kopf, "Status quo 2027");
    sv("text", { x: xT2, y: 12, class: "muted" }, kopf, "Vision 2030");
    const skala = sv("g", { id: "nz-skala" }, svg);
    sv("text", { x: xS + bS / 2, y: 12, "text-anchor": "middle", class: "muted" }, skala, "Bewertung");
    [1, 4, 7, 10].forEach(t => sv("text", { x: sx(t), y: 29, "text-anchor": "middle", class: "muted" }, skala, String(t)));
    const d = aktiveDim();
    zs.forEach((z, i) => {
      const y = kopfH + i * rh, yc = y + rh / 2, blass = d && d !== z.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "nz-" + z.key }, svg);
      if (i > 0) sv("line", { x1: 0, x2: breite, y1: y + 0.5, y2: y + 0.5, stroke: "#EFEFEF", "stroke-width": 1 }, g);
      sv("text", { x: 0, y: yc, dy: "0.35em", style: "font-weight:bold" }, g, z.name);
      const zeilen = (text, x, b) => { const t = umbrechen(text, b); t.forEach((s, j) => sv("text", { x, y: yc + (j - (t.length - 1) / 2) * 16, dy: "0.35em" }, g, s)); };
      zeilen(z.status, xT1, bT);
      zeilen(z.vision, xT2, bT2);
      // Skala: Linie 1–10, Lücke als Balken, Status quo gefüllt, Vision als Kreis mit Kontur
      sv("line", { x1: sx(1), x2: sx(10), y1: yc + 0.5, y2: yc + 0.5, stroke: "#C9C9C9", "stroke-width": 1 }, g);
      for (let t = 1; t <= 10; t++) sv("line", { x1: sx(t), x2: sx(t), y1: yc - 3, y2: yc + 4, stroke: "#C9C9C9", "stroke-width": 1 }, g);
      sv("line", { x1: sx(z.ist), x2: sx(z.ziel), y1: yc + 0.5, y2: yc + 0.5, stroke: "#6E747A", "stroke-width": 3 }, g);
      sv("circle", { cx: sx(z.ziel), cy: yc + 0.5, r: 6.5, fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1.5 }, g);
      sv("circle", { cx: sx(z.ist), cy: yc + 0.5, r: 7, fill: FARBE.ist }, g);
      const hell = "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px";
      sv("text", { x: sx(z.ist) - 11, y: yc, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold;" + hell }, g, String(z.ist));
      sv("text", { x: sx(z.ziel) + 11, y: yc, dy: "0.35em", style: hell }, g, String(z.ziel));
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("dim", z.key));
      RAHMEN.tooltip(hit, () => [`${z.name}e Ziele`, `Status quo 2027: ${z.status} (${z.ist} von 10)`,
        `Vision 2030: ${z.vision} (${z.ziel} von 10)`, `Lücke ${z.ziel - z.ist} Punkte`,
        "Kennzahlen: " + KZ.filter(k => k.dim === z.key).map(k => k.label).join(", "), "Klick hebt die Dimension hervor"]);
    });
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${S.dim === "alle" ? "Unternehmen" : dimName(S.dim) + "e Ziele"} · Januar–Juni 2027 · Vision 2030` });
    const zs = ziele(), ks = kennzahlen(), d = aktiveDim();
    let v = DK.visual(bZiele, { titel: "Nachhaltige Ziele", einheit: "Bewertung 1 (kritisch) bis 10 (erreicht)", botschaft: botschaftZiele(zs) });
    zielDiagramm(v.flaeche, v.breite, v.hoehe, zs);
    v = DK.visual(bKz, { titel: "Strategische Kennzahlen Januar–Juni 2027", einheit: "Ist gegenüber Plan bzw. Ziel und Vorjahr", botschaft: botschaftKz(ks) });
    // Hervorhebung: gewählte Kennzahl bzw. alle Kennzahlen der gewählten Dimension
    const zeilen = ks.map(k => ({ ...k }));
    const svg = RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: Math.min(v.hoehe, 20 + zeilen.length * 42), zeilen, labelBreite: 196,
      spalten: [["Ist", 74], ["ΔPL/Ziel", 104], ["ΔVJ", 104]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: k => waehlen("kz", k),
      tooltip: z => [`${z.label}, ${z.einheit}`, `Ist ${z.fmt(z.ist)} · ${z.art} 2027 ${z.fmt(z.plan)} · Vorjahr ${z.fmt(z.vj)}`,
        `Δ${z.art} ${dAbw(z, z.plan)} · ΔVJ ${dAbw(z, z.vj)}`, `Ziel 2030: ${z.ziel2030}`, z.hinweis,
        `${dimName(z.dim)}es Ziel – Klick hebt hervor`] });
    if (S.auswahl && S.auswahl.typ === "dim") zeilen.forEach(z => { if (z.dim !== d) svg.querySelector("#bu-" + z.key).classList.add("dk-blass"); });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-ziele", versatz: [-20, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Unter jedem Titel steht ein aus den Daten berechneter Satz: wo die Lücke zur Vision am größten ist und welche Kennzahlen Plan bzw. Ziel verfehlen. Das Original setzte nur den Ist-Wert farbig neben den Diagrammtitel." },
      { nr: 2, ziel: "nz-skala", anker: "links", versatz: [-6, 0], regel: "EXPRESS – Passende Darstellung", titel: "Lücke auf der Skala statt Ampelfeld",
        text: "Status quo (gefüllter Punkt) und Vision 2030 (Kreis) stehen auf derselben Skala 1–10; der Balken dazwischen zeigt die Lücke. Im Original standen die Bewertungen als Zahl in rot, gelb und grün gefärbten Zellen – ohne Bezug zwischen beiden Spalten." },
      { nr: 3, ziel: "bu-kopf", versatz: [-330, 0], regel: "CONDENSE – Informationsdichte", titel: "Sechs Kennzahlen in einem Visual",
        text: "Die sechs Kennzahlen stehen untereinander mit gemeinsamen Spalten für Ist und Abweichungen, je zwei pro Dimension der Nachhaltigkeit. Das Original zeigte sechs Einzeldiagramme mit eigenen, schräg beschrifteten Achsen." },
      { nr: 4, ziel: "bu-energie", anker: "links", versatz: [196, -14], regel: "CHECK – Visuelle Integrität", titel: "Vorzeichen und Wirkung getrennt",
        text: "Energieintensität und CO₂ steigen (Balken nach rechts), das Ziel liegt links der Nulllinie; die Abweichung ist rot, weil ein Anstieg ungünstig wirkt. Im Original war „Energieeinsparung −5 %“ grün und „CO₂ −2 %“ rot, die Balken liefen auf umgekehrten Achsen. Alle Werte stammen aus dem Datenmodell des Cockpits (ROI 10,5 % wie im operativen Start-Cockpit)." },
      { nr: 5, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Einheitliche Notation",
        text: "Ist anthrazit, Vorjahr hellgrau, Plan bzw. Ziel als Strich; Abweichungen blaugrün (günstig) oder rot (ungünstig). Das Original nutzte eine rote Linie ohne erklärte Bedeutung, blaue und graue Marken und färbte die Ist-Werte rot, gelb oder grün." },
      { nr: 6, ziel: "filter", versatz: [-20, 10], regel: "STRUCTURE – Inhalte ordnen", titel: "Drei Dimensionen als Ordnung",
        text: "Wirtschaftlich, ökologisch, sozial gliedern Ziele und Kennzahlen gleichermaßen; der Datenschnitt wirkt auf beide Visuals. Die Filter „Firma“, „BU/SGE“, „Funktionsbereich“ und „Jahr“ des Originals hatten auf dieser Seite keine Wirkung und entfallen." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel und Schaltflächen",
        text: "Stempel, Verlaufsflächen, Symbole zum Löschen und Bearbeiten sowie die Reiter „Operativ, Strategie, Planung“ entfallen; die Navigation rechts führt zu den Analysen, den strategischen Instrumenten und den übrigen Bereichen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Tabelle „Nachhaltige Ziele“ (Dimension, Text Status quo, Text Vision, Bewertung Ist, Bewertung 2030) und Tabelle „Strategische Kennzahlen“ (Kennzahl, Dimension, Ist, Plan/Ziel, Vorjahr) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich als Schaltfläche zum Startmenü, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [-20, 10], titel: "Datenschnitt Dimension", visual: "Datenschnitt (Kachel, Einfachauswahl)",
        felder: "Dimension (wirtschaftlich, ökologisch, sozial) aus einer Dimensionstabelle, die beide Faktentabellen filtert", format: "Ausgewählt #3A3F44 mit weißer Schrift" },
      { id: "C", ziel: "v-ziele", versatz: [-60, 0], titel: "Nachhaltige Ziele", visual: "Tabelle (Texte) und Punktdiagramm (Skala)",
        felder: "Tabelle: Dimension, Status quo, Vision. Punktdiagramm: X = Bewertung (1–10), Y = Dimension; Reihen Status quo (gefüllt) und Vision 2030 (nur Kontur)",
        format: "X-Achse fest 1–10, Gitternetz aus; Marker 10 px, #3A3F44", hinweis: "Die Lücke als Fehlerbalken der Reihe Status quo (obere Grenze = Vision 2030). Alternativ Hantel-Diagramm aus zwei Linien-Markern." },
      { id: "D", ziel: "v-kennzahlen", versatz: [-60, 0], titel: "Strategische Kennzahlen", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken; Tabelle",
        felder: "Werte: Vorjahr (breiter Balken #C9C9C9) und Ist (#3A3F44, Überlappung 100 %); Plan bzw. Ziel als Fehlerbalken; Tabelle rechts: Ist, ΔPL/Ziel, ΔVJ",
        format: "Bedingte Schriftfarbe der Abweichungen nach Wirkung: #00806B / #C62828", hinweis: "Measure Wirkung = Abweichung × Richtung (+1 bzw. −1 je Kennzahl). Änderungsraten (Energie, CO₂) als Measure gegenüber SAMEPERIODLASTYEAR." },
      { id: "E", ziel: "rh-nav-liste", anker: "links", versatz: [-4, 0], titel: "Navigation", visual: "Seitennavigator bzw. Schaltflächen mit Aktion „Seitennavigation“",
        felder: "Analysen des Bereichs, strategische Instrumente, Start-Cockpits der übrigen Bereiche, Startmenü", format: "Text 10,5 pt, unterstrichen, ohne Füllung und Schatten" },
    ],
    theme: DK.thema(),
    csv: { name: "start_cockpit_strategie_daten.csv", text: () => {
      const z = ["Abschnitt;Dimension;Bezeichnung;Einheit;Ist_2027;Plan_oder_Ziel_2027;Vorjahr_2026;Ziel_2030;Wirkung"];
      ZIELE.forEach(x => z.push(["Nachhaltige Ziele", x.name, "Bewertung", "Punkte 1–10", x.ist, "", "", x.ziel, "Anstieg günstig"].join(";")));
      KZ.forEach(k => { const f = v => (k.fmt === "mio" ? zahl(v / 1000, 2) : zahl(v * 100, 2));
        z.push(["Strategische Kennzahlen", dimName(k.dim), k.label, k.einheit, f(k.ist), f(k.plan), f(k.vj), k.ziel2030, k.richtung > 0 ? "Anstieg günstig" : "Anstieg ungünstig"].join(";")); });
      return z.join("\r\n"); } },
    tabellen: () => [
      { titel: "Nachhaltige Ziele (Bewertung 1–10)", kopf: ["Dimension", "Status quo 2027", "Vision 2030", "Lücke"],
        zeilen: ziele().map(z => [z.name, String(z.ist), String(z.ziel), String(z.ziel - z.ist)]) },
      { titel: "Strategische Kennzahlen Januar–Juni 2027", kopf: ["Kennzahl", "Ist", "Plan/Ziel", "Vorjahr", "ΔPL/Ziel", "ΔVJ"],
        zeilen: kennzahlen().map(k => [`${k.label} (${k.einheit})`, k.fmt(k.ist), k.fmt(k.plan), k.fmt(k.vj), dAbw(k, k.plan), dAbw(k, k.vj)]) },
    ],
  });
  zeichnen();
})();
