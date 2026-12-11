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
/* Abb. 3.127 „Werksergebnis/Fertigungskostenstellenanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Kostenstellenbericht der flexiblen Plankostenrechnung (vgl. Abb. 3.126): links je Kostenart Plankosten variabel
   und fix, Sollkosten bei Ist-Beschäftigung, Istkosten und Verbrauchsabweichung, darunter verrechnete Plankosten und
   Über-/Unterdeckung; rechts Deckungsgrad, Verbrauchsabweichung und Beschäftigungsgrad sowie der Monatsverlauf der
   gewählten Kostenart (Standard: Personalkosten). Auswahl: einzelne Fertigungskostenstelle, Werk oder alle.
   Daten: kostenstellen.json aus daten_kostenstellen.py (Bereichsmodul Produktion). Bezugsgröße: Belegungszeit der
   Anlagen. Klick auf eine Kostenart zeigt ihren Verlauf, Klick auf Kennzahl oder Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const KST = DATA.kst, ARTEN = DATA.arten, WERKE = DATA.werke;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const H1 = [12, 13, 14, 15, 16, 17], VJ = [0, 1, 2, 3, 4, 5];           // Index 0 = Januar 2026
  const S = { wahl: "alle", auswahl: null, kum: "periodisch" };          // auswahl: {typ: "zeile" | "kz" | "monat", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = v => zahl(v * 100, 1) + NBSP + "%";
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);

  /* ---------- Auswahl und Rechnung ---------- */
  const OPT = [["alle", "Alle Fertigungskostenstellen"], ["w0", "Werk Nord (3100–3400)"], ["w1", "Werk Süd (3500)"],
               ...KST.map((k, i) => ["k" + i, `${k.id} ${k.name}`])];
  const stellen = () => (S.wahl === "alle" ? KST : S.wahl[0] === "w" ? KST.filter(k => k.werk === +S.wahl[1]) : [KST[+S.wahl.slice(1)]]);
  const wahlName = () => OPT.find(o => o[0] === S.wahl)[1];
  const bg = (k, i) => k.bezug.belegung.ist[i] / k.bezug.belegung.plan[i];           // Beschäftigungsgrad des Monats
  /* Monatswerte einer Zeilenmenge (Indizes in ARTEN) über die gewählten Kostenstellen */
  function monat(idx, i) {
    const o = { pv: 0, pf: 0, soll: 0, ist: 0, verr: 0 };
    stellen().forEach(k => idx.forEach(j => { const z = k.zeilen[j], b = bg(k, i);
      o.pv += z.pv[i]; o.pf += z.pf[i]; o.soll += z.pf[i] + z.pv[i] * b; o.ist += z.ist[i]; o.verr += (z.pf[i] + z.pv[i]) * b; }));
    o.plan = o.pv + o.pf;
    return o;
  }
  function zeitraum(idx, ms) {
    const o = { pv: 0, pf: 0, plan: 0, soll: 0, ist: 0, verr: 0 };
    ms.forEach(i => { const m = monat(idx, i); Object.keys(o).forEach(k => { o[k] += m[k]; }); });
    o.d = o.ist - o.soll; o.dp = o.soll ? o.d / o.soll : 0;
    return o;
  }
  const ALLE = ARTEN.map((_, j) => j), grp = g => ALLE.filter(j => ARTEN[j].gruppe === g);
  const BLOCK = { pers: grp("p"), prim: [...grp("p"), ...grp("s")], sek: grp("i"), ges: ALLE };
  function kennzahlen(ms) {
    const g = zeitraum(ALLE, ms), st = stellen();
    const bz = f => ({ ist: sum(st, k => sum(ms, i => k.bezug[f].ist[i])), plan: sum(st, k => sum(ms, i => k.bezug[f].plan[i])) });
    const bel = bz("belegung");
    return { g, bel, lauf: bz("laufzeit"), ruest: bz("ruestzeit"), stoer: bz("stoerzeit"), pk: bz("plankap"),
             deckung: g.verr / g.ist, verbrauch: g.dp, bg: bel.ist / bel.plan, satz: g.plan / bel.plan * 1000, satzIst: g.ist / bel.ist * 1000 };
  }

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], untertitel: "Alle Fertigungskostenstellen · Januar–Juni 2027 kumuliert" });
  DK.schnitt(L.filter, "Kostenstelle", "dropdown", { optionen: OPT, wert: S.wahl, breite: 290,
    onChange: w => { S.wahl = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Verantwortlich");
  const infoV = el("div", { style: "height:30px;line-height:30px;color:var(--text);min-width:140px", id: "f-verantwortlich" }, info, "");
  const info2 = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info2, "Zeitraum · Bezugsgröße");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info2, "Januar–Juni 2027 · Belegungszeit der Anlagen");
  DK.schnitt(L.filter, "Verlauf", "knoepfe", { optionen: [["periodisch", "Monat"], ["kumuliert", "kumuliert"]], wert: S.kum, onChange: w => { S.kum = w; zeichnen(); } });
  const WL = 640, WR = 992 - WL - 24;
  const bMx = DK.box("v-bericht", 16, 130, WL, 512);
  const bKz = DK.box("v-kennzahlen", 16 + WL + 24, 130, WR, 190);
  const bVl = DK.box("v-verlauf", 16 + WL + 24, 336, WR, 306);
  el("div", { class: "dk-haar", style: `top:328px;left:${16 + WL + 24}px;right:16px` }, document.getElementById("seite"));

  /* ---------- Kostenstellenbericht ---------- */
  const fT = v => zahl(v, 0);
  const SP = [
    { key: "label", titel: "Kostenart" },
    { key: "pv", titel: "Plan var.", breite: 70, fmt: fT },
    { key: "pf", titel: "Plan fix", breite: 66, fmt: fT },
    { key: "plan", titel: "Plan", breite: 62, fmt: fT },
    { key: "soll", titel: "Soll", breite: 62, fmt: fT, id: "sp-soll" },
    { key: "ist", titel: "Ist", breite: 62, fmt: fT },
    { key: "d", titel: "ΔSoll", breite: 108, typ: "delta", richtung: -1, nk: 0, id: "sp-delta" },
    { key: "dp", titel: "ΔSoll %", breite: 66, fmt: v => delta(v * 100, 1), id: "sp-dp" } ];
  function bericht() {
    const z = [], zeile = (key, label, idx, extra = {}) => z.push({ key, label, idx, werte: zeitraum(idx, H1), ...extra });
    BLOCK.pers.forEach(j => zeile("a" + j, ARTEN[j].name, [j]));
    zeile("pers", "Personalkosten", BLOCK.pers, { summe: true });
    grp("s").forEach(j => zeile("a" + j, ARTEN[j].name, [j]));
    zeile("prim", "Primärkosten", BLOCK.prim, { summe: true });
    BLOCK.sek.forEach(j => zeile("a" + j, ARTEN[j].name, [j]));
    zeile("ges", "Gesamtkosten nach ILV", ALLE, { summe: true });
    return z.filter(x => x.summe || Math.abs(x.werte.plan) + Math.abs(x.werte.ist) > 0.5);
  }
  function botschaftMx(z, k) {
    if (S.auswahl && S.auswahl.typ === "zeile") {
      const x = z.find(y => y.key === S.auswahl.key);
      if (x) return passt([`${x.label}: Ist ${fT(x.werte.ist)} Tsd. € gegenüber Soll ${fT(x.werte.soll)} – Verbrauchsabweichung ${delta(x.werte.d, 0)} Tsd. € (${delta(x.werte.dp * 100, 1, NBSP + "%")})`,
                           `${x.label}: Verbrauchsabweichung ${delta(x.werte.d, 0)} Tsd. € (${delta(x.werte.dp * 100, 1, NBSP + "%")})`], WL);
    }
    const e = z.filter(x => !x.summe).sort((a, b) => b.werte.d - a.werte.d), hi = e[0], lo = e[e.length - 1];
    return passt([`Verbrauchsabweichung ${delta(k.g.d, 0)} Tsd. €: ${hi.label} ${delta(hi.werte.d, 0)}, ${lo.label} ${delta(lo.werte.d, 0)} Tsd. € zum Soll`,
                  `Verbrauchsabweichung ${delta(k.g.d, 0)} Tsd. €, größter Posten ${hi.label} (${delta(hi.werte.d, 0)})`], WL);
  }

  /* ---------- Kennzahlen (Mini-Bullets: Vorjahr grau, Ist anthrazit, Plan als Strich) ---------- */
  function kzZeilen(k, v) {
    return [
      { key: "deckung", label: "Deckungsgrad", sub: "verrechnete Plankosten / Ist", ist: k.deckung, plan: 1, vj: v.deckung, richtung: 1, max: 1.3,
        tip: `Verrechnete Plankosten ${fT(k.g.verr)} / Istkosten ${fT(k.g.ist)} Tsd. € – ${k.g.verr >= k.g.ist ? "Überdeckung" : "Unterdeckung"} ${fT(Math.abs(k.g.verr - k.g.ist))} Tsd. €` },
      { key: "verbrauch", label: "Verbrauchsabweichung", sub: "(Ist − Soll) / Soll", ist: k.verbrauch, plan: 0, vj: v.verbrauch, richtung: -1, max: 0.06, abw: true,
        tip: `Istkosten ${fT(k.g.ist)} − Sollkosten ${fT(k.g.soll)} = ${delta(k.g.d, 0)} Tsd. €` },
      { key: "bg", label: "Beschäftigungsgrad", sub: "Ist- / Plan-Belegungszeit", ist: k.bg, plan: 1, vj: v.bg, richtung: 1, max: 1.3,
        tip: `Belegungszeit Ist ${fT(k.bel.ist)} h / Plan ${fT(k.bel.plan)} h; Beschäftigungsabweichung ${delta(k.g.soll - k.g.verr, 0)} Tsd. € (Soll − verrechnete Plankosten)` } ];
  }
  function kzDiagramm(ziel, breite, hoehe, zl) {
    const rh = Math.floor(hoehe / zl.length), svg = sv("svg", { width: breite, height: rh * zl.length, role: "img", "aria-label": "Kennzahlen der Kostenstelle" }, ziel);
    const lw = 188, vw = 64, PW = breite - lw - vw - 8;
    zl.forEach((z, j) => {
      const y = j * rh, yc = y + rh / 2, blass = S.auswahl && S.auswahl.typ === "kz" && S.auswahl.key !== z.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "kz-" + z.key }, svg);
      sv("text", { x: 0, y: yc - 8, dy: "0.35em", style: "font-weight:bold" }, g, z.label);
      sv("text", { x: 0, y: yc + 9, dy: "0.35em", class: "muted" }, g, z.sub);
      if (z.abw) {         // Abweichung: Balken von der Nulllinie in der Mitte, Farbe nach Wirkung
        const x0 = lw + PW / 2, k = PW / 2 / z.max, w = Math.max(-z.max, Math.min(z.max, z.ist)) * k;
        const kl = DK.wirkung(z.ist * 100, z.richtung, 1);
        sv("rect", { x: Math.min(x0, x0 + w), y: yc - 6, width: Math.abs(w), height: 12, fill: kl === "neutral" ? FARBE.ist : FARBE[kl] }, g);
        const wv = Math.max(-z.max, Math.min(z.max, z.vj)) * k;
        sv("line", { x1: x0 + wv, x2: x0 + wv, y1: yc - 10, y2: yc + 10, stroke: "var(--py)", "stroke-width": 3 }, g);
        sv("line", { x1: x0, x2: x0, y1: yc - 13, y2: yc + 13, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
        sv("text", { x: breite, y: yc, dy: "0.35em", "text-anchor": "end", style: `font-weight:bold;fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, delta(z.ist * 100, 1, NBSP + "%"));
      } else {
        const sx = v => lw + Math.min(v, z.max) / z.max * PW;
        sv("rect", { x: lw, y: yc - 10, width: sx(z.vj) - lw, height: 20, fill: FARBE.vj }, g);
        sv("rect", { x: lw, y: yc - 4, width: sx(z.ist) - lw, height: 8, fill: FARBE.ist }, g);
        sv("line", { x1: sx(z.plan), x2: sx(z.plan), y1: yc - 13, y2: yc + 13, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
        sv("line", { x1: lw, x2: lw, y1: yc - 13, y2: yc + 13, stroke: "#8C8C8C", "stroke-width": 1 }, g);
        sv("text", { x: breite, y: yc, dy: "0.35em", "text-anchor": "end", style: "font-weight:bold" }, g, pc(z.ist));
      }
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("kz", z.key));
      RAHMEN.tooltip(hit, () => [z.label, `Ist ${z.abw ? delta(z.ist * 100, 1, NBSP + "%") : pc(z.ist)} · Plan ${z.abw ? "±0 %" : pc(z.plan)} · Vorjahr ${z.abw ? delta(z.vj * 100, 1, NBSP + "%") : pc(z.vj)}`, z.tip, "Klick hebt hervor"]);
    });
  }
  function botschaftKz(k, zl) {
    if (S.auswahl && S.auswahl.typ === "kz") {
      const z = zl.find(x => x.key === S.auswahl.key);
      return passt([z.tip, `${z.label}: ${z.abw ? delta(z.ist * 100, 1, NBSP + "%") : pc(z.ist)}`], WR);
    }
    const ue = k.g.verr - k.g.ist;
    return passt([`${ue >= 0 ? "Überdeckung" : "Unterdeckung"} ${fT(Math.abs(ue))} Tsd. € bei ${pc(k.bg)} Beschäftigung`,
                  `${ue >= 0 ? "Überdeckung" : "Unterdeckung"} ${fT(Math.abs(ue))} Tsd. €`], WR);
  }

  /* ---------- Monatsverlauf der gewählten Kostenart ---------- */
  function verlaufZeile(z) {
    const s = S.auswahl && S.auswahl.typ === "zeile" ? z.find(x => x.key === S.auswahl.key) : null;
    return s || z.find(x => x.key === "pers");
  }
  function verlauf(x) {
    let ist = [], ref = [], vj = [];
    for (let i = 0; i < 12; i++) { const m = monat(x.idx, 12 + i), v = monat(x.idx, i);
      ist.push(m.ist); ref.push(i < 6 ? m.soll : m.plan); vj.push(v.ist); }
    if (S.kum === "kumuliert") { const k = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []); ist = k(ist); ref = k(ref); vj = k(vj); }
    return { ist, ref, vj };
  }
  function verlaufDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Monatsverlauf der Kostenart" }, ziel);
    const oben = 34, unten = 20, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(11, slot * 0.4);
    const max = Math.max(...d.ist, ...d.ref, ...d.vj, 1) * 1.02, sy = v => oben + PH - Math.max(0, v) / max * PH;
    const gS = sv("g", { id: "vl-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      sv("rect", { x: cx - bw - 0.5, y: sy(d.ref[i]) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(d.ref[i]) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 0.5, y: sy(d.ist[i]), width: bw, height: sy(0) - sy(d.ist[i]), fill: i < 6 ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 2, x2: cx + bw + 2, y1: sy(d.vj[i]), y2: sy(d.vj[i]), stroke: "var(--py)", "stroke-width": 3 }, g);
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: "font-size:14px" }, g, MON[i][0]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i < 6 ? "Ist" : "Forecast"})${S.kum === "kumuliert" ? ", kumuliert" : ""}`,
        `${i < 6 ? "Ist" : "Forecast"} ${fT(d.ist[i])} Tsd. € · ${i < 6 ? "Soll" : "Plan"} ${fT(d.ref[i])} · Vorjahr ${fT(d.vj[i])}`,
        `Abweichung ${delta(d.ist[i] - d.ref[i], 0)} Tsd. € (${delta((d.ist[i] - d.ref[i]) / (d.ref[i] || 1) * 100, 1, NBSP + "%")})`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    // Beschriftung: Juni (Ist und Soll) und Dezember (Forecast und Plan)
    const gB = sv("g", { id: "vl-werte" }, svg);
    [[5, "Soll"], [11, "Plan"]].forEach(([i, n]) => {
      const cx = slot * i + slot / 2, y = 28;
      sv("text", { x: cx + bw + 2, y: y - 16, "text-anchor": "end", class: "muted" }, gB, `${n} ${fT(d.ref[i])}`);
      sv("text", { x: cx + bw + 2, y, "text-anchor": "end", style: "font-weight:bold" }, gB, fT(d.ist[i]));
    });
  }
  function botschaftVl(x, d) {
    if (S.auswahl && S.auswahl.typ === "monat") {
      const i = S.auswahl.key;
      return passt([`${RAHMEN.monat(i)}: ${fT(d.ist[i])} Tsd. €, ${delta(d.ist[i] - d.ref[i], 0)} zum ${i < 6 ? "Soll" : "Plan"}`], WR);
    }
    const a = d.ist[5] - d.ref[5], j = S.kum === "kumuliert" ? d.ist[11] - d.ref[11] : d.ist.reduce((s, v) => s + v, 0) - d.ref.reduce((s, v) => s + v, 0);
    return passt([`Juni ${delta(a, 0)} Tsd. € zum Soll, Jahr ${delta(j, 0)} erwartet`, `Juni ${delta(a, 0)} Tsd. € zum Soll`], WR);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    const st = stellen();
    L.kopfNeu({ untertitel: `${wahlName()} · Januar–Juni 2027 kumuliert` });
    infoV.textContent = st.length === 1 ? st[0].verantwortlich : [...new Set(st.map(k => k.verantwortlich))].length + " Kostenstellenleiter";
    const k = kennzahlen(H1), kv = kennzahlen(VJ), z = bericht();
    let v = DK.visual(bMx, { titel: "Kostenstellenbericht Januar–Juni 2027", einheit: "Tsd. €", botschaft: botschaftMx(z, k) });
    const leer = { pv: null, pf: null, plan: null, soll: null, d: null, dp: null };
    DK.matrix(v.flaeche, { spalten: SP, zeilenhoehe: 20,
      zeilen: [...z.map(x => ({ key: x.key, label: (x.summe ? "" : NBSP + NBSP) + x.label, werte: x.werte, summe: x.summe })),
               { key: "verr", label: "Verrechnete Plankosten", werte: { ...leer, plan: k.g.plan, ist: k.g.verr }, summe: true },
               { key: "ueber", label: k.g.verr >= k.g.ist ? "Überdeckung" : "Unterdeckung", werte: { ...leer, ist: k.g.verr - k.g.ist }, summe: true },
               { key: "bzg", label: "Belegungszeit (h)", werte: { ...leer, plan: k.bel.plan, soll: k.bel.ist, ist: k.bel.ist }, summe: true },
               { key: "satz", label: "Kostensatz (€/h)", werte: { ...leer, plan: k.satz, ist: k.satzIst }, summe: true }],
      auswahl: S.auswahl && S.auswahl.typ === "zeile" ? S.auswahl.key : null, onClick: key => waehlen("zeile", key),
      tooltip: x => { const y = z.find(q => q.key === x.key), w = x.werte; return [`${y.label} – ${wahlName()}`,
        `Plan ${fT(w.plan)} Tsd. € (variabel ${fT(w.pv)}, fix ${fT(w.pf)})`,
        `Soll = fix + variabel × Beschäftigungsgrad des Monats = ${fT(w.soll)} Tsd. €`,
        `Ist ${fT(w.ist)} Tsd. € → Verbrauchsabweichung ${delta(w.d, 0)} Tsd. € (${delta(w.dp * 100, 1, NBSP + "%")})`,
        ARTEN[y.idx[0]].gruppe === "i" ? "Innerbetriebliche Leistungsverrechnung, als fix geplant" : "", "Klick zeigt den Monatsverlauf"]; } });
    const zl = kzZeilen(k, kv);
    v = DK.visual(bKz, { titel: "Kennzahlen", einheit: "%", botschaft: botschaftKz(k, zl) });
    kzDiagramm(v.flaeche, v.breite, v.hoehe, zl);
    const x = verlaufZeile(z), d = verlauf(x);
    v = DK.visual(bVl, { titel: x.label + " 2027", einheit: "Tsd. €", botschaft: botschaftVl(x, d) });
    verlaufDiagramm(v.flaeche, v.breite, v.hoehe, d);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-bericht", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage statt Kostenstellennummer",
        text: "Die Botschaften nennen die Verbrauchsabweichung mit ihren größten Posten, die Über- oder Unterdeckung und die Abweichung im Juni. Das Original trug als Titel nur „Kostenstelle – 20100 Fertigungskostenstelle A“ und drei Kennzahlen in Ampelfarben." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Mehrkosten rot, Minderkosten blaugrün",
        text: "Abweichungen sind nach ihrer Wirkung gefärbt: Mehrverbrauch gegenüber dem Soll rot, Minderverbrauch blaugrün. Soll bzw. Plan erscheint als Rahmen, Ist anthrazit, Forecast grau, Vorjahr als hellgrauer Strich. Im Original waren alle Abweichungsbalken rot – auch die günstige bei den Rüstlöhnen nur durch ein grünes Kästchen abgesetzt." },
      { nr: 3, ziel: "sp-delta", versatz: [0, 150], regel: "EXPRESS – Passende Darstellung", titel: "Abweichungsbalken mit einem Maßstab",
        text: "Die Verbrauchsabweichung je Kostenart steht als Balken an einer Nulllinie in Tsd. €, daneben in Prozent als Zahl. Das Original zeichnete Prozentbalken: 395,6 % bei den Hilfsstoffen (4 Tsd. €) wirkten größer als 410 % bei den Fertigungslöhnen (49 Tsd. €)." },
      { nr: 4, ziel: "kz-verbrauch", anker: "links", versatz: [228, 8], regel: "EXPRESS – Passende Darstellung", titel: "Kennzahlen als Bullet-Chart",
        text: "Deckungsgrad und Beschäftigungsgrad sind Bullet-Charts mit Plan (100 %) als Strich und Vorjahr als grauem Balken; die Verbrauchsabweichung ist ein Abweichungsbalken um null. Das Original nutzte drei Balken mit roter oder grüner Querlinie und Achsen von −50 % bis 120 %." },
      { nr: 5, ziel: "sp-soll", versatz: [0, 268], regel: "CHECK – Visuelle Integrität", titel: "Rechnung wie in Abb. 3.126",
        text: "Soll = Plan fix + Plan variabel × Beschäftigungsgrad; verrechnete Plankosten = Plankosten × Beschäftigungsgrad; Deckungsgrad = verrechnete Plankosten / Ist. Im Original passten die Werte nicht zusammen: Soll 12.000 bei Plan 70.000 für Fertigungslöhne, Beschäftigungsgrad 80,3 % im Kopf, 80,0 % und 83,3 % in der Tabelle, Leerkosten −133,8 %." },
      { nr: 6, ziel: "v-verlauf", versatz: [0, 0], regel: "CONDENSE – Informationsdichte", titel: "Ein Verlauf, umschaltbar",
        text: "Periodische und kumulierte Sicht teilen sich ein Diagramm (Umschalter „Verlauf“ in der Filterzeile); ein Klick auf eine Kostenart zeigt deren Verlauf statt nur der Personalkosten. Im Original blieb die kumulierte Ist-Säule ab Juli stehen, als wäre das Jahr zu Ende." },
      { nr: 7, ziel: "filter", versatz: [-512, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Vom Werk zur Kostenstelle",
        text: "Die Auswahl führt von allen Fertigungskostenstellen über das Werk zur einzelnen Kostenstelle – das Werksergebnis ist die Summe der Über- und Unterdeckungen. Die Zeilen folgen dem Kostenstellenbogen: Personal, Sachkosten, Primärkosten, innerbetriebliche Leistungsverrechnung, Gesamtkosten, Entlastung." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Vorzeichenspalte und Farbzellen",
        text: "Die Spalte mit Plus- und Minuszeichen, rot und grün gefüllte Zellen, Diagrammrahmen und der Stempel entfallen. Leer- und Nutzkosten stehen als Beschäftigungsabweichung im Tooltip des Beschäftigungsgrads statt in einem eigenen Kennzahlenblock." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Kostenstellenkosten (Kostenstelle, Monat, Kostenart, Plan variabel, Plan fix, Ist) und Bezugsgrößen (Kostenstelle, Monat, Belegungszeit Plan/Ist) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-512, 14], titel: "Auswahl Kostenstelle", visual: "Datenschnitt (Dropdown) auf der Hierarchie Werk › Kostenstelle",
        felder: "Werk, Kostenstelle; Verantwortlicher als Karte", hinweis: "Hierarchie-Datenschnitt mit Einfachauswahl; „Alle“ über „Alle auswählen“." },
      { id: "B", ziel: "v-bericht", versatz: [0, 0], titel: "Kostenstellenbericht", visual: "Matrix",
        felder: "Zeilen: Kostenartengruppe, Kostenart; Werte: Plan variabel, Plan fix, Plan, Soll, Ist, ΔSoll, ΔSoll %",
        format: "ΔSoll: Datenbalken mit Achse, positiv #C62828, negativ #00806B; Zwischensummen fett",
        hinweis: "Soll = SUMX(VALUES(Monat), [Plan fix] + [Plan variabel] × [Beschäftigungsgrad]); Beschäftigungsgrad = DIVIDE([Belegungszeit Ist], [Belegungszeit Plan]). Entlastung und Kostensatz als eigene Measures in einer zweiten Tabelle darunter." },
      { id: "C", ziel: "v-kennzahlen", versatz: [0, 0], titel: "Deckungsgrad, Verbrauchsabweichung, Beschäftigungsgrad", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44, Überlappung 100 %), Plan 100 % als konstante Linie", format: "Verbrauchsabweichung: Balken ab null, Farbe nach Vorzeichen (bedingte Formatierung)" },
      { id: "D", ziel: "v-verlauf", versatz: [0, 0], titel: "Monatsverlauf", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Soll (bis Juni) bzw. Plan, Ist/Forecast; Vorjahr als Linie nur mit Markierungen",
        format: "Soll/Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F", hinweis: "Umschalter Monat/kumuliert über einen Feldparameter (Measure periodisch bzw. DATESYTD)." },
    ],
    theme: DK.thema(),
    csv: { name: "fertigungskostenstellen_daten.csv", text: () => {
      const z = ["Kostenstelle;Bezeichnung;Werk;Jahr;Monat;Art;Kostenart;Plan_variabel_TEUR;Plan_fix_TEUR;Ist_TEUR;Belegungszeit_Plan_h;Belegungszeit_Ist_h"];
      const f = v => String(v).replace(".", ",");
      KST.forEach(k => { for (let i = 0; i < 24; i++) ARTEN.forEach((a, j) => z.push([k.id, k.name, WERKE[k.werk], 2026 + Math.floor(i / 12), i % 12 + 1,
        i < 18 ? "Ist" : "Forecast", a.name, f(k.zeilen[j].pv[i]), f(k.zeilen[j].pf[i]), f(k.zeilen[j].ist[i]), f(k.bezug.belegung.plan[i]), f(k.bezug.belegung.ist[i])].join(";"))); });
      return z.join("\r\n"); } },
    tabellen: () => {
      const k = kennzahlen(H1), kv = kennzahlen(VJ), z = bericht(), x = verlaufZeile(z), d = verlauf(x);
      return [
        { titel: `Kostenstellenbericht Januar–Juni 2027 (Tsd. €) – ${wahlName()}`, kopf: ["Kostenart", "Plan var.", "Plan fix", "Plan", "Soll", "Ist", "ΔSoll", "ΔSoll %"],
          zeilen: [...z.map(y => [y.label, fT(y.werte.pv), fT(y.werte.pf), fT(y.werte.plan), fT(y.werte.soll), fT(y.werte.ist), delta(y.werte.d, 0), delta(y.werte.dp * 100, 1)]),
                   ["Verrechnete Plankosten", "–", "–", fT(k.g.plan), "–", fT(k.g.verr), "–", "–"], ["Über-/Unterdeckung", "–", "–", "–", "–", delta(k.g.verr - k.g.ist, 0), "–", "–"],
                   ["Belegungszeit (h)", "–", "–", fT(k.bel.plan), fT(k.bel.ist), fT(k.bel.ist), delta(k.bel.ist - k.bel.plan, 0), "–"],
                   ["davon Laufzeit / Rüstzeit / Störzeit (h)", "–", "–", `${fT(k.lauf.plan)} / ${fT(k.ruest.plan)} / ${fT(k.stoer.plan)}`, "–", `${fT(k.lauf.ist)} / ${fT(k.ruest.ist)} / ${fT(k.stoer.ist)}`, "–", "–"],
                   ["Kostensatz (€/h)", "–", "–", fT(k.satz), "–", fT(k.satzIst), "–", "–"]] },
        { titel: "Kennzahlen (%)", kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr"],
          zeilen: [["Deckungsgrad", zahl(k.deckung * 100, 1), "100,0", zahl(kv.deckung * 100, 1)], ["Verbrauchsabweichung", delta(k.verbrauch * 100, 1), "±0,0", delta(kv.verbrauch * 100, 1)],
                   ["Beschäftigungsgrad", zahl(k.bg * 100, 1), "100,0", zahl(kv.bg * 100, 1)], ["Kapazitätsauslastung (Belegung / Plankapazität)", zahl(k.bel.ist / k.pk.ist * 100, 1), zahl(k.bel.plan / k.pk.plan * 100, 1), zahl(kv.bel.ist / kv.pk.ist * 100, 1)]] },
        { titel: `${x.label} 2027 (Tsd. €, ${S.kum})`, kopf: ["Monat", "Ist/FC", "Soll/Plan", "Vorjahr"], zeilen: MON.map((m, i) => [m + (i < 6 ? "" : " (FC)"), fT(d.ist[i]), fT(d.ref[i]), fT(d.vj[i])]) },
      ];
    },
  });
  zeichnen();
})();
