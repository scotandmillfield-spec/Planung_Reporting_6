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
/* Abb. 3.133 „Fertigungsmitarbeiter“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Stunden und Leistung der Fertigungsmitarbeiter: oben links Produktivquote, Leistungsgrad, Arbeitsproduktivität und
   Mehrarbeitsquote als Bullet-Charts (Ist, Plan, Vorjahr), oben rechts Soll-, Ist-, produktive und indirekte Stunden
   je Monat 2027, unten die Stundenmatrix der Fertigungskostenstellen.
   Daten: mitarbeiter.json aus daten_mitarbeiter.py (Personal des Cockpit-Modells, Vorgabezeit und Produktionswert aus
   dem Bereichsmodul Produktion). Datenschnitte Werk, Kostenstelle, Zeitraum. Klick auf eine Kostenstelle filtert
   Kennzahlen und Verlauf, Klick auf Kennzahl oder Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const KST = DATA.kst.map((k, i) => ({ ...k, i })), WERKE = DATA.werke;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const FELD = ["fte", "soll", "urlaub", "krank", "sonstige", "mehrarbeit", "ist", "produktiv", "indirekt", "fremd", "vorgabe", "wert"];
  const S = { werk: "alle", kst: "alle", zeit: "h1", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 1) => zahl(v * 100, nk) + NBSP + "%";
  const dp = (a, b) => delta((a - b) * 100, 1, NBSP + "%-Pkt.");
  const h = v => zahl(v, 0);
  const passt = (texte, b) => texte.find(x => tw(x) <= b) || texte[texte.length - 1];

  /* ---------- Daten (Index 0 = Januar 2026) ---------- */
  const stellen = () => KST.filter(k => (S.werk === "alle" || k.werk === +S.werk) && (S.kst === "alle" || k.i === +S.kst));
  const auswahlName = () => (S.kst !== "alle" ? `${KST[+S.kst].id} ${KST[+S.kst].name}` : S.werk === "alle" ? "Fertigung gesamt" : WERKE[+S.werk]);
  const zeitName = () => (S.zeit === "h1" ? "Januar–Juni 2027" : "Juni 2027");
  const idx = () => (S.zeit === "h1" ? { ist: [12, 13, 14, 15, 16, 17], vj: [0, 1, 2, 3, 4, 5] } : { ist: [17], vj: [5] });
  function werte(ks, sz, ix) {
    const o = {};
    FELD.forEach(f => { o[f] = ks.reduce((s, k) => s + ix.reduce((u, i) => u + k[sz][f][i], 0), 0); });
    o.fte = ks.reduce((s, k) => s + k[sz].fte[ix[ix.length - 1]], 0);
    o.pq = o.ist ? o.produktiv / o.ist : 0; o.prod = o.soll ? o.produktiv / o.soll : 0;
    o.lg = o.produktiv ? o.vorgabe / o.produktiv : 0; o.ap = o.produktiv ? o.wert * 1000 / o.produktiv : 0;
    o.mq = o.soll ? o.mehrarbeit / o.soll : 0; o.fehl = o.urlaub + o.krank + o.sonstige; o.anw = o.soll ? o.ist / o.soll : 0;
    o.fq = o.ist + o.fremd ? o.fremd / (o.ist + o.fremd) : 0;
    return o;
  }
  function fokus() {
    const s = S.auswahl && S.auswahl.typ === "kst" ? KST.find(k => "k" + k.i === S.auswahl.key) : null;
    return s ? { ks: [s], name: `${s.id} ${s.name}` } : { ks: stellen(), name: auswahlName() };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Fertigung gesamt · Januar–Juni 2027" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.kst !== "alle" && w !== "alle" && KST[+S.kst].werk !== +w) S.kst = "alle"; S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const ko = KST.filter(k => S.werk === "alle" || k.werk === +S.werk).map(k => [String(k.i), `${k.id} ${k.name}`]);
    DK.schnitt(L.filter, "Kostenstelle", "dropdown", { optionen: [["alle", "Alle Fertigungskostenstellen"], ...ko], wert: S.kst, breite: 270,
      onChange: w => { S.kst = w; S.auswahl = null; zeichnen(); } });
    DK.schnitt(L.filter, "Zeitraum", "knoepfe", { optionen: [["m6", "Juni 2027"], ["h1", "Januar–Juni 2027"]], wert: S.zeit,
      onChange: w => { S.zeit = w; zeichnen(); } });
  }
  filterZeichnen();
  const WL = 474, WR = 992 - WL - 24;
  const bKz = DK.box("v-kennzahlen", 16, 130, WL, 262);
  const bVl = DK.box("v-verlauf", 16 + WL + 24, 130, WR, 262);
  DK.haarlinie(400);
  const bMx = DK.box("v-matrix", 16, 408, 992, 234);

  /* ---------- Bullet-Charts ---------- */
  function kennzahlen(f) {
    const ix = idx(), i = werte(f.ks, "ist", ix.ist), p = werte(f.ks, "plan", ix.ist), v = werte(f.ks, "ist", ix.vj);
    return { i, p, v, zeilen: [
      { key: "pq", label: "Produktivquote", einheit: "%, produktiv / Ist", ist: i.pq, plan: p.pq, vj: v.pq, fmt: pc, prozent: true, richtung: 1,
        hinweis: `Produktiv ${h(i.produktiv)} h von ${h(i.ist)} Iststunden; Produktivität (produktive / Sollstunden) ${pc(i.prod)}` },
      { key: "lg", label: "Leistungsgrad", einheit: "%, Vorgabe / produktiv", ist: i.lg, plan: p.lg, vj: v.lg, fmt: pc, prozent: true, richtung: 1,
        hinweis: `Vorgabezeit ${h(i.vorgabe)} h = Bruttomenge × Plan-Stunden je Stück` },
      { key: "ap", label: "Arbeitsproduktivität", einheit: "€ je produktive Stunde", ist: i.ap, plan: p.ap, vj: v.ap, fmt: x => zahl(x, 1), richtung: 1,
        hinweis: `Produktionswert zu Planpreisen ${h(i.wert)} Tsd. € / ${h(i.produktiv)} h` },
      { key: "mq", label: "Mehrarbeitsquote", einheit: "%, Mehrarbeit / Soll", ist: i.mq, plan: p.mq, vj: v.mq, fmt: pc, prozent: true, richtung: -1,
        hinweis: `Mehrarbeit ${h(i.mehrarbeit)} h; Fremdeinsatz (Leiharbeit) ${h(i.fremd)} h = ${pc(i.fq)}` } ] };
  }
  function botschaftKz(k) {
    const z = Object.fromEntries(k.zeilen.map(x => [x.key, x]));
    if (S.auswahl && S.auswahl.typ === "kz") {
      const x = z[S.auswahl.key], d = r => (x.prozent ? dp(x.ist, r) : delta((x.ist - r) / Math.abs(r) * 100, 1, NBSP + "%"));
      return passt([`${x.label} ${x.fmt(x.ist)}: ${d(x.plan)} zum Plan, ${d(x.vj)} zum Vorjahr`], WL);
    }
    return passt([`Produktivquote ${dp(z.pq.ist, z.pq.plan)} zum Plan, aber Leistungsgrad nur ${pc(z.lg.ist)}`, `Leistungsgrad ${pc(z.lg.ist)}`], WL);
  }

  /* ---------- Stunden je Monat 2027 ---------- */
  const REIHEN = [["soll", "Soll", "#1A1A1A", "4 3", 1.5], ["ist", "Ist", "var(--ac)", "", 2.5], ["produktiv", "produktiv", "var(--ac)", "", 1.5], ["indirekt", "indirekt", "#8C8C8C", "", 1.5]];
  function verlauf(f) {
    const r = {};
    REIHEN.forEach(([k]) => { r[k] = MON.map((_, i) => f.ks.reduce((s, x) => s + x.ist[k][12 + i], 0)); });
    return r;
  }
  function verlaufDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Stunden je Monat 2027" }, ziel);
    const rechts = 112, oben = 8, unten = 20, PW = breite - rechts, PH = hoehe - oben - unten, slot = PW / 12;
    const max = Math.max(...d.soll, ...d.ist) * 1.05, sy = v => oben + PH - v / max * PH, cx = i => slot * i + slot / 2;
    sv("rect", { x: slot * 6, y: 0, width: slot * 6, height: hoehe - 18, fill: "var(--flaeche)" }, svg);
    sv("text", { x: slot * 9, y: (sy(Math.min(...d.produktiv)) + sy(Math.max(...d.indirekt))) / 2, dy: "0.35em", "text-anchor": "middle", class: "muted" }, svg, "Forecast");
    const labels = [];
    REIHEN.forEach(([k, name, farbe, dash, sw]) => {
      const g = sv("g", { id: "vl-" + k }, svg);
      sv("polyline", { points: d[k].map((v, i) => `${cx(i)},${sy(v)}`).join(" "), fill: "none", stroke: farbe, "stroke-width": sw, "stroke-dasharray": dash }, g);
      labels.push({ k, name, y: sy(d[k][11]), v: d[k][11], g });
    });
    labels.sort((a, b) => a.y - b.y);
    for (let j = 1; j < labels.length; j++) if (labels[j].y - labels[j - 1].y < 16) labels[j].y = labels[j - 1].y + 16;
    labels.forEach(l => sv("text", { x: PW + 6, y: l.y, dy: "0.35em" }, l.g, `${l.name} ${zahl(l.v / 1000, 1)}`));
    const gM = sv("g", { id: "vl-monate" }, svg);
    for (let i = 0; i < 12; i++) {
      const blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gM);
      sv("circle", { cx: cx(i), cy: sy(d.ist[i]), r: 3, fill: i < 6 ? "var(--ac)" : "var(--fc)" }, g);
      sv("text", { x: cx(i), y: hoehe - 4, "text-anchor": "middle" }, g, MON[i][0]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i < 6 ? "Ist" : "Forecast"})`, `Soll ${h(d.soll[i])} h · Ist ${h(d.ist[i])} h`,
        `produktiv ${h(d.produktiv[i])} h · indirekt ${h(d.indirekt[i])} h`, `Produktivquote ${pc(d.produktiv[i] / d.ist[i])}`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: PW, y1: oben + PH + 0.5, y2: oben + PH + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }
  function botschaftVl(d) {
    if (S.auswahl && S.auswahl.typ === "monat") { const i = S.auswahl.key; return passt([`${RAHMEN.monat(i)}: ${h(d.ist[i])} Iststunden, davon ${pc(d.produktiv[i] / d.ist[i])} produktiv`], WR); }
    const ue = d.ist.slice(0, 6).reduce((a, b) => a + b, 0) - d.soll.slice(0, 6).reduce((a, b) => a + b, 0);
    return passt([`Iststunden Januar–Juni ${delta(ue / 1000, 1)} Tsd. h zum Soll – ${ue < 0 ? "Fehlzeiten übersteigen die Mehrarbeit" : "Mehrarbeit übersteigt die Fehlzeiten"}`,
                  `Iststunden ${delta(ue / 1000, 1)} Tsd. h zum Soll`], WR);
  }

  /* ---------- Matrix ---------- */
  const SP = [
    { key: "label", titel: "Kostenstelle" },
    { key: "soll", titel: "Soll", breite: 74, fmt: h },
    { key: "ist", titel: "Ist", breite: 74, fmt: h },
    { key: "produktiv", titel: "Produktiv", breite: 80, fmt: h },
    { key: "indirekt", titel: "Indirekt", breite: 74, fmt: h },
    { key: "pqPlan", titel: "PQ Plan", breite: 70, fmt: v => zahl(v * 100, 1) },
    { key: "pq", titel: "PQ Ist", breite: 66, fmt: v => zahl(v * 100, 1), id: "sp-pq" },
    { key: "dpq", titel: "ΔPL %-Pkt.", breite: 98, typ: "delta", richtung: 1, nk: 1, id: "sp-dpq" },
    { key: "mehrarbeit", titel: "Mehrarbeit", breite: 84, fmt: h },
    { key: "fehl", titel: "Fehlzeiten", breite: 80, fmt: h },
    { key: "fremd", titel: "Leiharbeit", breite: 80, fmt: h, id: "sp-fremd" } ];
  function matrixZeilen() {
    const ix = idx().ist;
    return stellen().map(k => { const w = werte([k], "ist", ix), p = werte([k], "plan", ix);
      return { key: "k" + k.i, label: `${k.id} ${k.name}`, k, werte: { ...w, pqPlan: p.pq, dpq: (w.pq - p.pq) * 100 } }; });
  }
  function botschaftMx(z) {
    if (S.auswahl && S.auswahl.typ === "kst") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label}: Produktivquote ${pc(x.werte.pq)} (Plan ${pc(x.werte.pqPlan)}), ${h(x.werte.mehrarbeit)} h Mehrarbeit und ${h(x.werte.fremd)} h Leiharbeit`], 992);
    }
    const ges = werte(stellen(), "ist", idx().ist);
    return passt([`${h(ges.mehrarbeit)} h Mehrarbeit und ${h(ges.fremd)} h Leiharbeit (${pc(ges.fq)} Fremdeinsatz) gleichen ${h(ges.fehl)} h Fehlzeiten aus`,
                  `${h(ges.mehrarbeit)} h Mehrarbeit, ${h(ges.fremd)} h Leiharbeit`], 992);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${auswahlName()} · ${zeitName()}` });
    const f = fokus(), k = kennzahlen(f);
    let v = DK.visual(bKz, { titel: "Leistung der Fertigungsmitarbeiter", einheit: "Ist, Plan, Vorjahr", botschaft: botschaftKz(k) });
    RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: k.zeilen, labelBreite: 170, spalten: [["Ist", 58], ["ΔPL", 88], ["ΔVJ", 88]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: key => waehlen("kz", key) });
    const d = verlauf(f);
    v = DK.visual(bVl, { titel: "Stunden je Monat 2027", einheit: "Tsd. h", botschaft: botschaftVl(d) });
    verlaufDiagramm(v.flaeche, v.breite, v.hoehe, d);
    const z = matrixZeilen(), ix = idx().ist, ges = werte(stellen(), "ist", ix), gp = werte(stellen(), "plan", ix);
    v = DK.visual(bMx, { titel: `Stunden der Fertigungskostenstellen ${zeitName()}`, einheit: "h, Produktivquote (PQ) in %", botschaft: botschaftMx(z) });
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 24,
      zeilen: [...z.map(x => ({ key: x.key, label: x.label, werte: x.werte })), { key: "summe", label: "Summe", werte: { ...ges, pqPlan: gp.pq, dpq: (ges.pq - gp.pq) * 100 }, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "kst" ? S.auswahl.key : null, onClick: key => waehlen("kst", key),
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte; return [`${x.label} – ${WERKE[y.k.werk]}, ${y.k.verantwortlich}`,
        `${zahl(w.fte, 1)} FTE · Soll ${h(w.soll)} h − Urlaub ${h(w.urlaub)} − Krankheit ${h(w.krank)} − Sonstiges ${h(w.sonstige)} + Mehrarbeit ${h(w.mehrarbeit)} = Ist ${h(w.ist)} h`,
        `Anwesenheit ${pc(w.anw)} der Sollstunden · produktiv ${h(w.produktiv)} h, indirekt ${h(w.indirekt)} h`,
        `Leistungsgrad ${pc(w.lg)} · Arbeitsproduktivität ${zahl(w.ap, 1)} €/h · Leiharbeit ${h(w.fremd)} h`, "Klick filtert Kennzahlen und Verlauf"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Auslastung ist nicht Leistung",
        text: "Die Botschaft stellt Produktivquote und Leistungsgrad gegenüber: Die Mitarbeiter sind produktiver eingesetzt als geplant, schaffen in der produktiven Zeit aber weniger als die Vorgabe – Störungen und Einarbeitung von Leiharbeitern. Das Original zeigte Arbeitsproduktivität und Leistungsgrad ohne Aussage." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Wirkung statt Ampel",
        text: "Abweichungen sind nach Wirkung gefärbt (mehr Mehrarbeit ist ungünstig), Plan als Strich, Vorjahr grau, Forecast hinterlegt. Im Original zeigte die Spalte Auslastungsgrad eine Rot-Gelb-Grün-Skala, die Ist-Produktivquote blaue Datenbalken." },
      { nr: 3, ziel: "bu-lg", anker: "links", versatz: [170, -14], regel: "EXPRESS – Passende Darstellung", titel: "Vier Kennzahlen als Bullet-Charts",
        text: "Produktivquote, Leistungsgrad, Arbeitsproduktivität und Mehrarbeitsquote stehen mit Plan und Vorjahr in einem Visual. Im Original waren es zwei Balken mit roter Linie und Achsen bis 70 € bzw. 120 %." },
      { nr: 4, ziel: "vl-soll", anker: "links", versatz: [300, -10], regel: "EXPRESS – Passende Darstellung", titel: "Linien direkt beschriftet",
        text: "Soll-, Ist-, produktive und indirekte Stunden stehen als Linien über das ganze Jahr, die Namen rechts am Linienende statt in einer Legende; der Forecast ist hinterlegt. Das Original zeigte nur Januar bis Juni mit Legende rechts." },
      { nr: 5, ziel: "bu-kopf", anker: "links", versatz: [60, -2], regel: "CHECK – Visuelle Integrität", titel: "Stunden aus dem Personalmodell",
        text: "Soll-, Ist- und produktive Stunden stammen aus dem Personal des Cockpit-Modells: Produktivquote 72,1 % und Produktivität 68,3 % sind dieselben Werte wie im Start-Cockpit und im Personal-Cockpit; die Arbeitsproduktivität (228 €/h) entspricht der Seite Produktivität." },
      { nr: 6, ziel: "v-matrix", versatz: [0, 0], regel: "CONDENSE – Informationsdichte", titel: "Abweichung statt zweiter Balkenspalte",
        text: "Plan- und Ist-Produktivquote stehen als Zahlen, die Abweichung als Balken an der Nulllinie; Fehlzeiten fassen Urlaub, Krankheit und Sonstiges zusammen (Einzelwerte im Tooltip). Neu ist die Spalte Leiharbeit, weil der Fremdeinsatz die Mehrarbeit erklärt." },
      { nr: 7, ziel: "filter", versatz: [-180, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Werk › Kostenstelle",
        text: "Die Datenschnitte führen vom Werk zur Kostenstelle; die Matrix zeigt die fünf Fertigungskostenstellen. Arbeitsplätze und einzelne Mitarbeiter des Originals entfallen – personenbezogene Leistungsdaten gehören nicht in ein Bereichs-Cockpit." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Plus-Spalte und Stempel",
        text: "Die Spalte mit Pluszeichen, Gitternetz, Legende und Stempel entfallen; „Std. mit Zuschlag“ ist Teil der Mehrarbeit." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Stunden (Szenario, Kostenstelle, Monat, FTE, Soll, Urlaub, Krankheit, Sonstiges, Mehrarbeit, Ist, produktiv, indirekt, Fremd, Vorgabezeit, Produktionswert) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-180, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Werk und Zeitraum, Datenschnitt (Dropdown) Kostenstelle", felder: "Werk; Kostenstelle; Zeitraum" },
      { id: "B", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Kennzahlen", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44), Plan als Fehlerbalken; Tabelle rechts: Ist, ΔPL, ΔVJ",
        hinweis: "Leistungsgrad = DIVIDE([Vorgabezeit], [produktive Stunden]); Produktivquote = DIVIDE([produktive Stunden], [Iststunden])." },
      { id: "C", ziel: "v-verlauf", versatz: [0, 0], titel: "Stunden je Monat", visual: "Liniendiagramm", felder: "X: Monat; Werte: Soll, Ist, produktiv, indirekt",
        format: "Soll gestrichelt #1A1A1A, Ist #3A3F44 2,5 px, produktiv #3A3F44, indirekt #8C8C8C; Forecast über Analysebereich schattieren; Reihenbeschriftungen statt Legende" },
      { id: "D", ziel: "v-matrix", versatz: [-40, 0], titel: "Stunden der Kostenstellen", visual: "Matrix",
        felder: "Zeilen: Kostenstelle; Werte: Soll, Ist, produktiv, indirekt, PQ Plan, PQ Ist, ΔPL, Mehrarbeit, Fehlzeiten, Leiharbeit", format: "ΔPL: Datenbalken mit Achse, positiv #00806B, negativ #C62828" },
    ],
    theme: DK.thema(),
    csv: { name: "fertigungsmitarbeiter_daten.csv", text: () => {
      const z = ["Szenario;Kostenstelle;Bezeichnung;Werk;Jahr;Monat;FTE;Sollstunden;Urlaub_h;Krankheit_h;Sonstige_Fehlzeit_h;Mehrarbeit_h;Iststunden;Produktive_h;Indirekte_h;Fremdstunden;Vorgabezeit_h;Produktionswert_TEUR"];
      KST.forEach(k => ["ist", "plan"].forEach(sz => { for (let i = 0; i < 24; i++) { const m = 24 + i;
        z.push([sz === "plan" ? "Plan" : m <= 41 ? "Ist" : "Forecast", k.id, k.name, WERKE[k.werk], 2024 + Math.floor(m / 12), m % 12 + 1, ...FELD.map(f => String(k[sz][f][i]).replace(".", ","))].join(";")); } }));
      return z.join("\r\n"); } },
    tabellen: () => {
      const f = fokus(), k = kennzahlen(f), d = verlauf(f), z = matrixZeilen();
      return [
        { titel: `Kennzahlen ${zeitName()} – ${f.name}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"], zeilen: k.zeilen.map(x => [x.label, x.fmt(x.ist), x.fmt(x.plan), x.fmt(x.vj)]) },
        { titel: "Stunden je Monat 2027 (h)", kopf: ["Monat", "Soll", "Ist", "produktiv", "indirekt"], zeilen: MON.map((m, i) => [m + (i < 6 ? "" : " (FC)"), h(d.soll[i]), h(d.ist[i]), h(d.produktiv[i]), h(d.indirekt[i])]) },
        { titel: `Stunden der Kostenstellen ${zeitName()} (h)`, kopf: ["Kostenstelle", "FTE", "Soll", "Ist", "Produktiv", "Indirekt", "PQ Plan %", "PQ Ist %", "Leistungsgrad %", "Mehrarbeit", "Urlaub", "Krankheit", "Sonstiges", "Leiharbeit"],
          zeilen: z.map(x => { const w = x.werte; return [x.label, zahl(w.fte, 1), h(w.soll), h(w.ist), h(w.produktiv), h(w.indirekt), zahl(w.pqPlan * 100, 1), zahl(w.pq * 100, 1), zahl(w.lg * 100, 1), h(w.mehrarbeit), h(w.urlaub), h(w.krank), h(w.sonstige), h(w.fremd)]; }) },
      ];
    },
  });
  zeichnen();
})();
