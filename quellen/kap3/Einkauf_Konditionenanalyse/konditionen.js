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
/* Abb. 3.145 „Einkauf: Konditionenanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links die Einsparung gegenüber der Verhandlungsbasis als Wasserfall (Saving, Skonto, Bonus, Einsparung gesamt),
   rechts die Konditionen in % der Verhandlungsbasis als Bullet-Charts (Ist, Plan, Vorjahr), unten Warengruppe ›
   Lieferant mit Verhandlungsbasis, Saving, EK-Netto, Skonto, Bonus, EK-NN, Einsparung und Zahlungsziel.
   Konditionen sind Einsparungen: höhere Quoten sind günstig. Datenschnitte Einkäufer, Lieferantenland, Zeitraum.
   Klick auf eine Warengruppe klappt ihre Lieferanten auf und filtert die oberen Visuals, Klick auf einen Lieferanten
   filtert sie ebenfalls, Esc hebt auf. Daten: konditionen.json aus daten_konditionen.py. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const WG = DATA.wg, ZIEL = DATA.saving_ziel;
  const LIEF = DATA.lieferanten.map(([name, wg, ek, land, skonto, bonus, ziel], li) => ({ li, name, wg, ek, land, skonto, bonus, ziel }));
  const Z = DATA.zeilen;                     // [Szenario 0 Ist | 1 Plan | 2 VJ, Monat 0–5, Lieferant, VB, EK-Netto, Skonto, Bonus, EK-NN]
  const MAX = 5;
  const S = { ek: "alle", land: "alle", zeit: "kum", offen: 0, auswahl: null };   // auswahl: {typ: "wg" | "lief" | "rest", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const t0 = v => zahl(v, 0), mi = v => zahl(v / 1000, 1), q1 = v => (v == null ? "–" : zahl(v * 100, 1));
  const pc = v => zahl(v * 100, 1) + NBSP + "%";

  /* ---------- Verdichtung ---------- */
  const passt = z => (S.ek === "alle" || LIEF[z[2]].ek === +S.ek) && (S.land === "alle" || LIEF[z[2]].land === +S.land) && (S.zeit === "kum" || z[1] === 5);
  function summen() {                                         // [Lieferant][Szenario] = [VB, EKN, Sk, Bo, EKNN]
    const w = LIEF.map(() => [0, 1, 2].map(() => [0, 0, 0, 0, 0]));
    Z.forEach(z => { if (passt(z)) for (let j = 0; j < 5; j++) w[z[2]][z[0]][j] += z[3 + j]; });
    return w;
  }
  function werte(w, ls, s = 0) {
    const t = [0, 0, 0, 0, 0];
    ls.forEach(li => { for (let j = 0; j < 5; j++) t[j] += w[li][s][j]; });
    const [vb, ekn, sk, bo, eknn] = t;
    return { vb, saving: vb - ekn, ekn, sk, bo, eknn, einsp: vb - eknn,
             sq: vb ? (vb - ekn) / vb : null, skq: vb ? sk / vb : null, boq: vb ? bo / vb : null, eq: vb ? (vb - eknn) / vb : null };
  }
  const aktiv = (w, li) => w[li].some(x => x[0] > 0);
  function tabelle(w) {
    const zeilen = [], alle = [];
    WG.forEach((name, g) => {
      const ls = LIEF.filter(l => l.wg === g && aktiv(w, l.li)).map(l => l.li);
      if (!ls.length) return;
      alle.push(...ls);
      const offen = S.offen === g;
      zeilen.push({ key: "w" + g, typ: "wg", wg: g, ls, label: (offen ? "▾ " : "▸ ") + name, name, werte: { ...werte(w, ls), ziel: null } });
      if (!offen) return;
      const sort = ls.map(li => ({ li, k: werte(w, [li]) })).sort((a, b) => b.k.vb - a.k.vb);
      const zeigen = sort.length > MAX ? sort.slice(0, MAX - 1) : sort;
      zeigen.forEach(x => zeilen.push({ key: "l" + x.li, typ: "lief", wg: g, ls: [x.li], label: NBSP.repeat(6) + LIEF[x.li].name, name: LIEF[x.li].name, werte: { ...x.k, ziel: LIEF[x.li].ziel } }));
      if (zeigen.length < sort.length) {
        const rest = sort.slice(zeigen.length).map(x => x.li);
        zeilen.push({ key: "u" + g, typ: "rest", wg: g, ls: rest, label: NBSP.repeat(6) + `übrige ${rest.length} Lieferanten`, name: `übrige ${rest.length} Lieferanten ${name}`, werte: { ...werte(w, rest), ziel: null } });
      }
    });
    zeilen.push({ key: "gesamt", summe: true, ls: alle, label: "Gesamt", name: "Gesamt", werte: { ...werte(w, alle), ziel: null } });
    return { zeilen, alle };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Einkäufer", "dropdown", { optionen: [["alle", "Alle Einkäufer"], ...DATA.einkaeufer.map((n, i) => [String(i), n])],
    wert: S.ek, breite: 170, onChange: v => { S.ek = v; neu(); } });
  DK.schnitt(L.filter, "Lieferantenland", "dropdown", { optionen: [["alle", "Alle Länder"], ...DATA.laender.map((n, i) => [String(i), n])],
    wert: S.land, breite: 150, onChange: v => { S.land = v; neu(); } });
  DK.schnitt(L.filter, "Zeitraum 2027", "knoepfe", { optionen: [["monat", "Juni"], ["kum", "Januar–Juni"]], wert: S.zeit, onChange: v => { S.zeit = v; neu(); } });
  const bWf = DK.box("v-einsparung", 16, 130, 486, 190);
  const bKq = DK.box("v-quoten", 522, 130, 486, 190);
  DK.haarlinie(327);
  const bTab = DK.box("v-tabelle", 16, 334, 992, 308);

  /* ---------- Wasserfall: Saving + Skonto + Bonus = Einsparung gesamt ---------- */
  function wasserfall(ziel, breite, hoehe, k, p) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Einsparung gegenüber Verhandlungsbasis" }, ziel);
    const oben = 22, unten = 22, PH = hoehe - oben - unten, slot = breite / 4, bw = Math.min(60, slot * 0.46);
    const max = Math.max(k.einsp, p.einsp, 1e-9) * 1.1, sy = v => oben + PH - v / max * PH;
    const sp = [{ key: "saving", label: "Saving", von: 0, bis: k.saving, pl: p.saving },
                { key: "sk", label: "Skonto", von: k.saving, bis: k.saving + k.sk, pl: p.sk },
                { key: "bo", label: "Bonus", von: k.saving + k.sk, bis: k.einsp, pl: p.bo },
                { key: "ges", label: "Einsparung gesamt", von: 0, bis: k.einsp, pl: p.einsp, summe: true }];
    const g0 = sv("g", { id: "wf-saeulen" }, svg);
    sp.forEach((s, i) => {
      const cx = slot * i + slot / 2, g = sv("g", {}, g0), y1 = sy(s.bis), y2 = sy(s.von);
      sv("rect", { x: cx - bw / 2, y: y1, width: bw, height: Math.max(1, y2 - y1), fill: s.summe ? FARBE.ist : "#A9A9A9" }, g);
      if (!s.summe) sv("line", { x1: cx + bw / 2, x2: cx + slot - bw / 2, y1, y2: y1, stroke: "#8C8C8C", "stroke-width": 1 }, g);
      sv("text", { x: cx, y: y1 - 5, "text-anchor": "middle", style: s.summe ? "font-weight:bold" : "" }, g, mi(s.bis - s.von));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, s.label);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      RAHMEN.tooltip(hit, () => [s.label + (STAND.name ? ", " + STAND.name : ""), `Ist ${t0(s.bis - s.von)} T€ · Plan ${t0(s.pl)} T€`,
        `${pc((s.bis - s.von) / k.vb)} der Verhandlungsbasis (${mi(k.vb)} Mio. €)`, s.summe ? `EK-NN ${mi(k.eknn)} Mio. € = Verhandlungsbasis − Einsparung` : ""].filter(Boolean));
    });
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Tabelle ---------- */
  const SP = [
    { key: "label", titel: "Warengruppe › Lieferant", breite: 200, id: "sp-name" },
    { key: "vb", titel: "Verh.-Basis", breite: 82, fmt: t0 }, { key: "saving", titel: "Saving", breite: 66, fmt: t0, id: "sp-saving" },
    { key: "sq", titel: "Saving %", breite: 72, fmt: q1, id: "sp-sq" }, { key: "ekn", titel: "EK-Netto", breite: 76, fmt: t0 },
    { key: "sk", titel: "Skonto", breite: 64, fmt: t0 }, { key: "bo", titel: "Bonus", breite: 64, fmt: t0 }, { key: "eknn", titel: "EK-NN", breite: 76, fmt: t0, id: "sp-eknn" },
    { key: "einsp", titel: "Einsparung", breite: 84, fmt: t0 }, { key: "eq", titel: "Einsparung %", breite: 96, typ: "anteil", textBreite: 46, id: "sp-eq" },
    { key: "ziel", titel: "Zahlungsziel", breite: 98, fmt: v => zahl(v, 0) + NBSP + "Tage", id: "sp-ziel" },
  ];
  function tabelleZeichnen(ziel, tab) {
    const a = S.auswahl ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const maxEq = Math.max(...tab.zeilen.filter(z => !z.summe && z.werte.eq != null).map(z => z.werte.eq), 1e-9);
    const zeilen = tab.zeilen.map(z => ({ ...z, werte: { ...z.werte, eq: z.werte.eq == null ? null : z.werte.eq / maxEq, eqEcht: z.werte.eq } }));
    const t = DK.matrix(ziel, { spalten: SP, zeilen, zeilenhoehe: 18, onClick: klick,
      tooltip: z => { const x = z.werte; return [z.name, `Verhandlungsbasis ${t0(x.vb)} T€ − Saving ${t0(x.saving)} = EK-Netto ${t0(x.ekn)} T€`,
        `− Skonto ${t0(x.sk)} − Bonus ${t0(x.bo)} = EK-NN ${t0(x.eknn)} T€`, `Saving-Quote ${q1(x.sq)} % (Ziel ${q1(ZIEL)} %), Skonto ${q1(x.skq)} %, Bonus ${q1(x.boq)} %, Einsparung ${q1(x.eqEcht)} %`,
        z.typ === "lief" ? `Vereinbart: Skonto ${q1(LIEF[z.ls[0]].skonto)} %, Bonus ${q1(LIEF[z.ls[0]].bonus)} %, Zahlungsziel ${LIEF[z.ls[0]].ziel} Tage` : "",
        z.typ === "wg" ? "Klick klappt die Lieferanten auf und filtert die oberen Visuals" : "Klick filtert die oberen Visuals"].filter(Boolean); } });
    [...t.tBodies[0].rows].forEach((tr, r) => {
      const z = zeilen[r];
      const sq = tr.cells[3]; if (z.werte.sq != null) { const kl = wirkung(z.werte.sq - ZIEL, 1, 3); if (kl !== "neutral") sq.style.color = FARBE[kl]; }
      const eq = tr.cells[9].querySelector("text"); if (eq) eq.textContent = z.werte.eqEcht == null ? "–" : zahl(z.werte.eqEcht * 100, 1);
      if (z.typ === "wg") tr.cells[0].style.fontWeight = "bold";
      if (a && !z.summe && !(z.key === a.key || (a.typ === "wg" && z.wg === a.wg))) tr.classList.add("dk-blass");
    });
  }
  function klick(key) {
    if (key[0] === "w") { const g = +key.slice(1); if (S.auswahl && S.auswahl.key === key) S.auswahl = null; else { S.auswahl = { typ: "wg", key }; S.offen = g; } }
    else S.auswahl = S.auswahl && S.auswahl.key === key ? null : { typ: key[0] === "l" ? "lief" : "rest", key };
    zeichnen();
  }

  /* ---------- Botschaften ---------- */
  const passtT = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];
  function botschaftWf(k, name) {
    const wer = name ? name + ": " : "";
    return passtT([`${wer}${mi(k.einsp)} Mio. € = ${pc(k.eq)} der Verhandlungsbasis (${mi(k.vb)} → EK-NN ${mi(k.eknn)} Mio. €)`,
                   `${wer}${mi(k.einsp)} Mio. € = ${pc(k.eq)} der Verhandlungsbasis`], 486);
  }
  function botschaftKq(k, p, v) {
    const d = (a, b) => delta((a - b) * 100, 1, NBSP + "%-Pkt.");
    return passtT([`Saving-Quote ${pc(k.sq)} (${d(k.sq, p.sq)} zum Ziel), Bonus-Quote ${d(k.boq, p.boq)} zum Plan`,
                   `Saving-Quote ${pc(k.sq)}, ${d(k.sq, p.sq)} zum Ziel`], 486);
  }
  function botschaftTab(w, tab) {
    const ls = tab.alle.map(li => ({ li, k: werte(w, [li]) })).filter(x => x.k.vb > 50).sort((a, b) => a.k.sq - b.k.sq);
    if (!ls.length) return "Keine Einkäufe in dieser Auswahl";
    const unter = ls.filter(x => x.k.sq < ZIEL - 0.0005), low = ls[0], ohne = ls.filter(x => x.k.sk === 0).length;
    return passtT([`${unter.length} von ${ls.length} Lieferanten unter dem Saving-Ziel von ${pc(ZIEL)}, am niedrigsten ${LIEF[low.li].name} (${pc(low.k.sq)}); ${ohne} Lieferanten ohne Skonto`,
                   `${unter.length} von ${ls.length} Lieferanten unter dem Saving-Ziel von ${pc(ZIEL)}`], 992);
  }

  /* ---------- Zeichnen ---------- */
  let STAND = { name: "" };
  function zeichnen() {
    const zr = S.zeit === "kum" ? "Januar–Juni 2027 kumuliert" : "Juni 2027";
    L.kopfNeu({ untertitel: `Konditionen in % der Verhandlungsbasis · ${zr} · Plan 2027, Vorjahr 2026` });
    const w = summen(), tab = tabelle(w);
    const az = S.auswahl ? tab.zeilen.find(x => x.key === S.auswahl.key) : null;
    const ls = az ? az.ls : tab.alle, name = az ? az.name : "";
    const k = werte(w, ls, 0), p = werte(w, ls, 1), v = werte(w, ls, 2);
    STAND = { w, tab, k, p, v, name };
    let vis = DK.visual(bWf, { titel: `Einsparung gegenüber Verhandlungsbasis`, einheit: "Mio. €", botschaft: botschaftWf(k, name) });
    wasserfall(vis.flaeche, vis.breite, vis.hoehe, k, p);
    vis = DK.visual(bKq, { titel: "Konditionen", einheit: "% der Verhandlungsbasis", botschaft: botschaftKq(k, p, v) });
    const zeile = (key, label, f) => ({ key, label, einheit: "", ist: k[f], plan: p[f], vj: v[f], fmt: pc, prozent: true, richtung: 1,
      hinweis: key === "sq" ? `Plan = Ziel 2027 (${pc(ZIEL)})` : "Höhere Quote = mehr Einsparung (günstig)" });
    RAHMEN.bullet(vis.flaeche, { breite: vis.breite, hoehe: vis.hoehe, labelBreite: 146, spalten: [["Ist", 58], ["ΔPL", 90], ["ΔVJ", 90]],
      zeilen: [zeile("sq", "Saving-Quote", "sq"), zeile("skq", "Skonto-Quote", "skq"), zeile("boq", "Bonus-Quote", "boq"), zeile("eq", "Einsparung gesamt", "eq")] });
    vis = DK.visual(bTab, { titel: "Konditionen nach Warengruppen und Lieferanten", einheit: "T€, Quoten in % der Verhandlungsbasis", botschaft: botschaftTab(w, tab), abstand: 2 });
    tabelleZeichnen(vis.flaeche, tab);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  const fz = v => String(v).replace(".", ",");
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-tabelle", versatz: [0, 20], regel: "SAY – Botschaft vermitteln", titel: "Wer verfehlt das Saving-Ziel",
        text: "Über der Tabelle steht, wie viele Lieferanten unter dem Saving-Ziel von 3 % liegen und wer ohne Skonto liefert – die Ansatzpunkte für die nächsten Verhandlungen. Das Original zeigte Werte ohne Aussage." },
      { nr: 2, ziel: "v-einsparung", versatz: [0, 20], regel: "EXPRESS – Passende Darstellung", titel: "Wasserfall der Einsparung",
        text: "Saving, Skonto und Bonus addieren sich zur Einsparung gesamt; der Wasserfall beginnt bei null und zeigt nur die Einsparung. Der Wasserfall des Originals begann bei der Verhandlungsbasis – die Schritte von 1 bis 7 % waren auf der vollen Achse kaum zu sehen und rot gefüllt, obwohl sie Einsparungen sind." },
      { nr: 3, ziel: "bu-kopf", versatz: [-290, 0], regel: "EXPRESS – Passende Darstellung", titel: "Quoten als Bullet-Charts mit Plan und Vorjahr",
        text: "Die vier Quoten stehen als Bullet-Charts mit Plan (Strich) und Vorjahr (grauer Balken) und den Abweichungen in %-Punkten. Das Original zeigte die Quoten als vier blaue Säulen ohne Vergleich." },
      { nr: 4, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Einsparung ist günstig",
        text: "Höhere Konditionsquoten sind blaugrün, niedrigere rot; die Saving-Quote je Lieferant ist gegen das Ziel von 3 % gefärbt. Die Wasserfallschritte sind neutral grau, weil sie Bestandteile und keine Abweichungen sind." },
      { nr: 5, ziel: "v-tabelle", anker: "links", versatz: [722, 0], regel: "CHECK – Visuelle Integrität", titel: "Rechenweg in den Spalten",
        text: "Die Spalten folgen dem Rechenweg Verhandlungsbasis − Saving = EK-Netto − Skonto − Bonus = EK-NN; Summen und Quoten stimmen mit dem Start-Cockpit überein (Saving-Quote 3,1 %, EK-Volumen 71,5 Mio. €). Im Original lag die Einsparung bei 12–16 % und passte nicht zur Saving-Quote des Start-Cockpits." },
      { nr: 6, ziel: "sp-ziel", versatz: [-50, 18], regel: "CONDENSE – Informationsdichte", titel: "Zahlungsziel ergänzt",
        text: "Das vereinbarte Zahlungsziel steht je Lieferant in der Tabelle, die vereinbarten Skonto- und Bonussätze im Tooltip – Konditionen auf einen Blick." },
      { nr: 7, ziel: "sp-name", versatz: [-40, 18], regel: "STRUCTURE – Inhalte ordnen", titel: "Lieferanten nach Warengruppe",
        text: "Lieferanten sind ihrer Warengruppe zugeordnet und klappen je Gruppe auf (im Druck die Metalle; ab fünf Lieferanten die größten vier und „übrige“). Im Original hießen die Gruppen „Lieferantengr. I“ ohne Bedeutung." },
      { nr: 8, ziel: "filter", anker: "links", versatz: [574, 30], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Drei Datenschnitte",
        text: "Einkäufer, Lieferantenland und Zeitraum genügen; Organisation, Bestelltyp, Produktgruppe und die Datumsfelder des Originals entfallen, ebenso Stempel, Gitternetz und Datenbeschriftungen mit zwei Nachkommastellen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Einkauf (Monat, Szenario, Lieferant, Verhandlungsbasis, EK-Netto, Skonto, Bonus, EK-NN) wie in der CSV-Datei; Dimension Lieferant mit Warengruppe, Einkäufer, Land und Konditionen.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [574, 30], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown, Kachel)", felder: "Einkäufer, Lieferantenland, Zeitraum" },
      { id: "B", ziel: "v-einsparung", versatz: [-40, 0], titel: "Wasserfall Einsparung", visual: "Wasserfalldiagramm",
        felder: "Kategorie: Saving, Skonto, Bonus (Hilfstabelle); Werte: Measures je Kategorie; Gesamtsumme ein", format: "Zunahme #A9A9A9, Summe #3A3F44" },
      { id: "C", ziel: "v-quoten", versatz: [-40, 0], titel: "Quoten als Bullet-Charts", visual: "Gruppiertes Balkendiagramm mit Fehlerbalken je Quote",
        felder: "Ist (#3A3F44), Vorjahr (#C9C9C9, breiter), Plan als Fehlerbalken; Tabelle Ist, ΔPL, ΔVJ", hinweis: "Quoten = DIVIDE([Saving] bzw. [Skonto], [Bonus]; [Verhandlungsbasis])." },
      { id: "D", ziel: "v-tabelle", versatz: [-40, 0], titel: "Warengruppen und Lieferanten", visual: "Matrix",
        felder: "Zeilen: Warengruppe, Lieferant; Werte: Verhandlungsbasis, Saving, Saving %, EK-Netto, Skonto, Bonus, EK-NN, Einsparung, Einsparung %, Zahlungsziel",
        format: "Saving %: Schriftfarbe gegen Ziel 3 % (#00806B / #C62828); Einsparung %: Datenbalken #3A3F44" },
    ],
    theme: DK.thema(),
    csv: { name: "konditionenanalyse_daten.csv", text: () => {
      const z = ["Szenario;Monat;Lieferant;Warengruppe;Einkaeufer;Verhandlungsbasis_TEUR;EK_Netto_TEUR;Skonto_TEUR;Bonus_TEUR;EK_NN_TEUR"];
      const n = ["Ist 2027", "Plan 2027", "Ist 2026"];
      Z.forEach(([s, m, li, ...v]) => z.push([n[s], m + 1, LIEF[li].name, WG[LIEF[li].wg], DATA.einkaeufer[LIEF[li].ek], ...v.map(fz)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => {
      const { tab, k, p, v } = STAND;
      return [
        { titel: "Einsparung (T€)", kopf: ["", "Ist", "Plan", "Vorjahr"], zeilen: [["Verhandlungsbasis", t0(k.vb), t0(p.vb), t0(v.vb)], ["Saving", t0(k.saving), t0(p.saving), t0(v.saving)],
          ["Skonto", t0(k.sk), t0(p.sk), t0(v.sk)], ["Bonus", t0(k.bo), t0(p.bo), t0(v.bo)], ["Einsparung gesamt", t0(k.einsp), t0(p.einsp), t0(v.einsp)], ["EK-NN", t0(k.eknn), t0(p.eknn), t0(v.eknn)]] },
        { titel: "Quoten (% der Verhandlungsbasis)", kopf: ["", "Ist", "Plan", "Vorjahr"], zeilen: [["Saving-Quote", "sq"], ["Skonto-Quote", "skq"], ["Bonus-Quote", "boq"], ["Einsparung gesamt", "eq"]].map(([n, f]) => [n, q1(k[f]), q1(p[f]), q1(v[f])]) },
        { titel: "Warengruppen und Lieferanten (T€)", kopf: ["Zeile", "Verh.-Basis", "Saving", "Saving %", "EK-Netto", "Skonto", "Bonus", "EK-NN", "Einsparung", "Einsparung %"],
          zeilen: tab.zeilen.map(z => [z.label.replace(/^[▾▸] /, "").trim(), t0(z.werte.vb), t0(z.werte.saving), q1(z.werte.sq), t0(z.werte.ekn), t0(z.werte.sk), t0(z.werte.bo), t0(z.werte.eknn), t0(z.werte.einsp), q1(z.werte.eq)]) },
      ];
    },
  });
  zeichnen();
})();
