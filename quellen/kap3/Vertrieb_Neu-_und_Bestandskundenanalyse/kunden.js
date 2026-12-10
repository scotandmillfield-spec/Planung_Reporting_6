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
/* Abb. 3.113 „Vertrieb: Neu- und Bestandskundenanalyse“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Links die Kunden nach Status im Juni 2027 (Anzahl und Umsatz mit Anteilen), rechts die Kundenentwicklung der
   letzten zwölf Monate als gestapelte Säulen (aktive und passive Bestandskunden, Neukunden; verlorene Kunden als Zahl
   im Monat des Verlusts), darunter die Kundenliste mit Status, Kunde seit, letztem Umsatz und Umsatz der letzten
   zwölf Monate gegenüber dem Vorjahreszeitraum. Status: neu = Erstumsatz in den letzten 12 Monaten, aktiv = Umsatz in
   den letzten 3 Monaten, passiv = letzter Umsatz vor 3 bis 12 Monaten, verloren = über 12 Monate ohne Umsatz.
   Daten: kunden.json aus daten_kunden.py (Bereichsmodul Vertrieb). Datenschnitte Region und Kundengruppe; Klick auf
   einen Status filtert die Kundenliste, Klick auf einen Monat oder Kunden hebt hervor, Spaltenköpfe sortieren. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const REG = DATA.regionen, KG = DATA.kundengruppen, ST = DATA.status, M0 = DATA.m0;
  const KD = DATA.kunden.map(([name, region, kg, seit, letzter, verlorenIm, status, um, uvj, uges], i) =>
    ({ i, name, region, kg, seit, letzter, verlorenIm, status, um, uvj, uges, u12: um.reduce((a, b) => a + b, 0) }));
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const mName = m => `${MON[((m % 12) + 12) % 12]} ${2024 + Math.floor(m / 12)}`;
  const KURZ = ["neu", "aktiv", "passiv", "verloren"], FARB = ["#7FBFB5", "#3A3F44", "#D4D4D4"], N_ZEILEN = 11;
  const S = { region: "alle", kg: "alle", auswahl: null, sort: null };        // auswahl: {typ: "status" | "monat" | "kunde", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => { S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key }; zeichnen(); };
  const kunden = () => KD.filter(k => (S.region === "alle" || k.region === +S.region) && (S.kg === "alle" || k.kg === +S.kg));
  const t0 = v => zahl(v, 0), pa = v => (v == null ? "–" : zahl(v * 100, 1) + NBSP + "%");
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["gut", "schlecht"], untertitel: "Kundenstatus nach Umsatz (Produkte und Objektprojekte) · Juli 2026 bis Juni 2027" });
  const neu = () => { S.auswahl = null; zeichnen(); };
  DK.schnitt(L.filter, "Region", "dropdown", { optionen: [["alle", "Alle"], ...REG.map((n, i) => [String(i), n])], wert: S.region, breite: 150, onChange: w => { S.region = w; neu(); } });
  DK.schnitt(L.filter, "Kundengruppe", "dropdown", { optionen: [["alle", "Alle"], ...KG.map((n, i) => [String(i), n])], wert: S.kg, breite: 220, onChange: w => { S.kg = w; neu(); } });
  const info = el("div", { class: "dk-schnitt", id: "f-regel", style: "color:var(--muted)" }, L.filter);
  el("label", {}, info, "Status nach Umsatz");
  el("div", { style: "height:30px;line-height:30px;white-space:nowrap" }, info, "neu: Erstumsatz ≤ 12 Monate · aktiv: Umsatz ≤ 3 · passiv: 3–12 · verloren: > 12 Monate");
  const bS = DK.box("v-status", 16, 130, 430, 176);
  const bE = DK.box("v-entwicklung", 466, 130, 542, 176);
  DK.haarlinie(312);
  const bT = DK.box("v-kunden", 16, 320, 992, 322);

  /* ---------- Status im Juni 2027 ---------- */
  function statusDaten(ks) {
    const z = ST.map((name, c) => ({ key: c, name, anzahl: 0, umsatz: 0 }));
    ks.forEach(k => { const c = k.status[11]; if (c < 0) return; z[c].anzahl++; z[c].umsatz += k.um[11]; });
    const n = z.reduce((s, x) => s + x.anzahl, 0), u = z.reduce((s, x) => s + x.umsatz, 0);
    z.forEach(x => { x.aAnz = n ? x.anzahl / n : null; x.aUms = u ? x.umsatz / u : null; });
    return { z, n, u };
  }
  /* ---------- Kundenentwicklung ---------- */
  function entwicklung(ks) {
    return Array.from({ length: 12 }, (_, i) => { const m = M0 + i, c = [0, 0, 0];
      ks.forEach(k => { if (k.status[i] >= 0 && k.status[i] < 3) c[k.status[i]]++; });
      return { m, neu: c[0], aktiv: c[1], passiv: c[2], bestand: c[0] + c[1] + c[2], verloren: ks.filter(k => k.verlorenIm === m).length }; });
  }
  function saeulen(flaeche, breite, hoehe, e) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Kundenentwicklung" }, flaeche);
    const rechts = 118, oben = 16, unten = 34, PW = breite - rechts, PH = hoehe - oben - unten, slot = PW / 12, bw = Math.min(24, slot * 0.66);
    const max = Math.max(1, ...e.map(x => x.bestand)), k = PH / max, basis = oben + PH;
    const gew = S.auswahl && S.auswahl.typ === "monat" ? S.auswahl.key : null, gS = sv("g", { id: "e-saeulen" }, svg);
    let letzte = null;
    e.forEach((x, i) => {
      const cx = slot * i + slot / 2, g = sv("g", { class: "dk-klick" + (gew != null && gew !== x.m ? " dk-blass" : "") }, gS);
      let y = basis; const lagen = {};
      [["aktiv", FARB[1]], ["passiv", FARB[2]], ["neu", FARB[0]]].forEach(([f, farbe], j) => { const h = x[f] * k;
        sv("rect", { x: cx - bw / 2, y: y - h, width: bw, height: h, fill: farbe }, g);
        if (j > 0 && h > 0) sv("line", { x1: cx - bw / 2, x2: cx + bw / 2, y1: y, y2: y, stroke: "#FFFFFF", "stroke-width": 1 }, g);
        lagen[f] = y - h / 2; y -= h; });
      sv("text", { x: cx, y: y - 4, "text-anchor": "middle", style: i === 11 ? "font-weight:bold" : "" }, g, String(x.bestand));
      sv("text", { x: cx, y: basis + 15, "text-anchor": "middle", style: i === 11 ? "font-weight:bold" : "" }, g, MON[x.m % 12]);
      if (x.verloren) sv("text", { x: cx, y: basis + 31, "text-anchor": "middle", style: "fill:var(--schlecht);font-weight:bold" }, g, "−" + x.verloren);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", x.m));
      RAHMEN.tooltip(hit, () => [`${mName(x.m)}: ${x.bestand} Kunden`, `Neukunden ${x.neu} · aktive Bestandskunden ${x.aktiv} · passive ${x.passiv}`,
        `in diesem Monat verloren: ${x.verloren}`, "Klick hebt den Monat hervor"]);
      if (i === 11) letzte = { x, lagen, cx };
    });
    sv("line", { x1: 0, x2: PW, y1: basis + 0.5, y2: basis + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    // direkte Beschriftung der Segmente rechts neben der letzten Säule (Abstand mindestens 17 px)
    const gL = sv("g", { id: "e-legende" }, svg), xl = PW + 8;
    let ys = [["neu", "Neukunden", Math.min(letzte.lagen.neu, oben + 2)], ["passiv", "passiv", 0], ["aktiv", "aktiv", letzte.lagen.aktiv]];
    ys[0][2] = oben + 4; ys[1][2] = oben + 22;
    ys.forEach(([f, t, y], j) => { sv("rect", { x: xl, y: y - 6, width: 11, height: 11, fill: FARB[[0, 2, 1][j]] }, gL);
      sv("text", { x: xl + 16, y, dy: "0.35em" }, gL, `${t} ${letzte.x[f]}`); });
    sv("text", { x: xl, y: basis + 31, style: "fill:var(--schlecht)" }, gL, "− = verloren");
  }

  /* ---------- Zeichnen ---------- */
  let AKT = null;
  function zeichnen() {
    const ks = kunden(), sd = statusDaten(ks), e = entwicklung(ks);
    const gs = S.auswahl && S.auswahl.typ === "status" ? S.auswahl.key : null;
    const nk = sd.z[0], pv = sd.z[2].anzahl + sd.z[3].anzahl;
    let v = DK.visual(bS, { titel: "Kundenstatus Juni 2027", einheit: "Anzahl, Umsatz in Tsd. €",
      botschaft: !sd.n ? "Keine Kunden in dieser Auswahl" :
        passt([`${nk.anzahl} Neukunden bringen ${pa(nk.aUms)} des Umsatzes; ${pv} Kunden passiv oder verloren`, `${nk.anzahl} Neukunden mit ${pa(nk.aUms)} des Umsatzes`], 430) });
    DK.matrix(v.flaeche, {
      spalten: [{ key: "name", titel: "Status", breite: 160 }, { key: "anzahl", titel: "Anzahl", breite: 54, fmt: t0 },
                { key: "aAnz", titel: "Anteil", breite: 78, typ: "anteil", textBreite: 40, id: "s-anteil" }, { key: "umsatz", titel: "Umsatz", breite: 58, fmt: t0 },
                { key: "aUms", titel: "Anteil", breite: 78, typ: "anteil", textBreite: 40 }],
      zeilen: sd.z.map(x => ({ key: x.key, label: x.name, werte: x })).concat([{ key: "ges", label: "Gesamt", summe: true, werte: { anzahl: sd.n, aAnz: null, umsatz: sd.u, aUms: null } }]),
      zeilenhoehe: 22, auswahl: gs, onClick: k => waehlen("status", k),
      tooltip: z => { const x = sd.z[z.key]; return [x.name, `${x.anzahl} Kunden = ${pa(x.aAnz)} der Kunden`, `Umsatz Juni 2027 ${t0(x.umsatz)} Tsd. € = ${pa(x.aUms)}`, "Klick filtert die Kundenliste"]; } });
    const a = e[0], z = e[11], verl = e.reduce((s, x) => s + x.verloren, 0), zug = ks.filter(k => k.seit > M0 && k.seit <= M0 + 11).length;
    v = DK.visual(bE, { titel: "Kundenentwicklung Juli 2026 bis Juni 2027", einheit: "Anzahl",
      botschaft: passt([`Kundenbestand ${delta(z.bestand - a.bestand, 0)} auf ${z.bestand}: ${zug} Kunden gewonnen, ${verl} verloren, ${z.passiv} derzeit passiv`,
                        `Kundenbestand ${delta(z.bestand - a.bestand, 0)} auf ${z.bestand}; ${verl} verloren, ${z.passiv} passiv`], 542) });
    saeulen(v.flaeche, v.breite, v.hoehe, e);
    // Kundenliste
    const liste = ks.filter(k => k.status[11] >= 0 && (gs == null || k.status[11] === gs)).map(k => ({ k, w: {
      status: KURZ[k.status[11]], gruppe: KG[k.kg], region: REG[k.region], seit: k.seit < 0 ? String(2024 + Math.floor(k.seit / 12)) : mName(k.seit),
      letzter: k.letzter < 0 ? "vor 2024" : mName(k.letzter), ohne: k.letzter < 0 ? null : 41 - k.letzter, u12: k.u12, uvj: k.uvj,
      dvj: k.uvj > 0 && k.status[11] !== 0 ? (k.u12 - k.uvj) / k.uvj * 100 : null, uges: k.uges } }));
    const ORD = [0, 2, 3, 1], so = S.sort;
    const zahlKey = { status: x => ORD.indexOf(x.k.status[11]), gruppe: x => x.k.kg, region: x => x.k.region, seit: x => x.k.seit, letzter: x => x.k.letzter, name: x => x.k.i };
    const wertVon = (x, key) => (zahlKey[key] ? zahlKey[key](x) : x.w[key]);
    if (so) liste.sort((p, q) => { const x = wertVon(p, so.key), y = wertVon(q, so.key); return x == null ? 1 : y == null ? -1 : so.ab ? y - x : x - y; });
    else liste.sort((p, q) => ORD.indexOf(p.k.status[11]) - ORD.indexOf(q.k.status[11]) || q.k.u12 - p.k.u12);
    const sicht = liste.slice(0, N_ZEILEN), dreh = liste.filter(x => x.w.dvj != null && x.k.status[11] === 1 && x.w.dvj < -10).length;
    AKT = { sd, e, liste };
    v = DK.visual(bT, { titel: gs == null ? "Kundenliste" : "Kundenliste – " + ST[gs], einheit: `${Math.min(1, sicht.length)}–${sicht.length} von ${liste.length}, Umsatz in Tsd. €`,
      botschaft: !liste.length ? "Keine Kunden in dieser Auswahl" : gs == null && !so ?
        passt([`Zuerst Neukunden, passive und verlorene Kunden; ${dreh} aktive Bestandskunden liegen mehr als 10 % unter dem Vorjahreszeitraum`,
               "Zuerst Neukunden, passive und verlorene Kunden nach Umsatz"], 992) :
        `${liste.length} Kunden mit ${t0(liste.reduce((s, x) => s + x.w.u12, 0))} Tsd. € Umsatz in 12 Monaten; ${dreh} aktive Bestandskunden mehr als 10 % unter Vorjahreszeitraum` });
    DK.matrix(v.flaeche, {
      spalten: [{ key: "name", titel: "Kunde", breite: 96 }, { key: "status", titel: "Status", breite: 76, typ: "text", id: "t-status" },
                { key: "gruppe", titel: "Kundengruppe", breite: 186, typ: "text" }, { key: "region", titel: "Region", breite: 90, typ: "text" },
                { key: "seit", titel: "Kunde seit", breite: 84, fmt: x => x }, { key: "letzter", titel: "Letzter Umsatz", breite: 104, fmt: x => x },
                { key: "ohne", titel: "Monate ohne", breite: 92, fmt: t0, id: "t-ohne" }, { key: "u12", titel: "Umsatz 12 Mon.", breite: 104, fmt: t0 },
                { key: "dvj", titel: "ΔVJ %", breite: 108, typ: "delta", richtung: 1, nk: 1, id: "t-dvj" }, { key: "uges", titel: "seit 2024", breite: 72, fmt: t0 }],
      zeilen: sicht.map(x => ({ key: x.k.i, label: x.k.name, werte: x.w })), auswahl: S.auswahl && S.auswahl.typ === "kunde" ? S.auswahl.key : null,
      onClick: k => waehlen("kunde", k), sortierung: so, onSort: key => { S.sort = so && so.key === key ? (so.ab ? { key, ab: false } : null) : { key, ab: true }; zeichnen(); },
      tooltip: zl => { const x = KD[zl.key], w = sicht.find(q => q.k.i === zl.key).w;
        return [`${x.name} – ${ST[x.status[11]].replace(/n$/, "").replace("Kunde", "Kunde")}`, `${KG[x.kg]}, Region ${REG[x.region]}; Kunde seit ${w.seit}`,
          `Letzter Umsatz ${w.letzter}` + (w.ohne ? ` (${w.ohne} Monate ohne Umsatz)` : ""),
          `Umsatz Jul 2026–Jun 2027 ${t0(x.u12)} Tsd. € · Vorjahreszeitraum ${t0(x.uvj)} · seit 2024 ${t0(x.uges)}`, "Klick hebt den Kunden hervor"]; } });
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-entwicklung", versatz: [0, 22], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Die Sätze nennen den Umsatzanteil der Neukunden, die Veränderung des Kundenbestands mit Zu- und Abgängen und die Bestandskunden mit rückläufigem Umsatz – berechnet für die gewählte Region und Kundengruppe. Das Original nannte nur „Kundenentwicklung“." },
      { nr: 2, ziel: "f-regel", anker: "links", versatz: [-2, 10], regel: "CHECK – Visuelle Integrität", titel: "Status eindeutig definiert",
        text: "Neu, aktiv, passiv und verloren sind aus dem Umsatz abgeleitet und im Kopf erklärt; jeder Kunde hat genau einen Status. Im Original waren die Begriffe nicht definiert, die Summen der vier Diagramme passten nicht zur Kundenliste, und die Achse der Kundenentwicklung war abgeschnitten." },
      { nr: 3, ziel: "s-anteil", versatz: [2, -4], regel: "CONDENSE – Informationsdichte", titel: "Vier Diagramme in einer Tabelle",
        text: "Anzahl, Umsatz und beide Anteile je Status stehen in einer Tabelle mit Anteilsbalken. Das Original brauchte dafür vier Balkendiagramme mit je eigener Legende und Achse." },
      { nr: 4, ziel: "e-legende", versatz: [14, -12], regel: "UNIFY – Semantische Notation", titel: "Keine Signalfarben für Kategorien",
        text: "Aktive Bestandskunden sind anthrazit, passive hellgrau, Neukunden blaugrün; verlorene Kunden stehen als rote Zahl unter dem Monat des Verlusts statt als Stapelsegment – sie gehören nicht mehr zum Bestand. Im Original waren die Segmente grün, hellgrün, gelb und rot mit einer Summenlinie darüber." },
      { nr: 5, ziel: "e-saeulen", anker: "links", versatz: [40, 30], regel: "EXPRESS – Passende Darstellung", titel: "Bestand als Säule, Zeit waagerecht",
        text: "Die Säulen beginnen bei null, die Summe steht über jeder Säule, die Segmente sind rechts direkt beschriftet. Die graue Summenlinie und die Legende des Originals entfallen." },
      { nr: 6, ziel: "t-dvj", versatz: [2, -4], regel: "EXPRESS – Passende Darstellung", titel: "Abweichung statt Symbole",
        text: "Die Kundenliste nennt den Status als Wort, die Monate ohne Umsatz als Zahl und die Veränderung zum Vorjahreszeitraum als Abweichungsbalken. Das Original nutzte Sterne, Kreise, Dreiecke und Rauten ohne Erklärung sowie drei Statusspalten." },
      { nr: 7, ziel: "t-status", versatz: [2, -4], regel: "STRUCTURE – Inhalte ordnen", titel: "Auffällige Kunden zuerst",
        text: "Die Liste beginnt mit Neukunden, passiven und verlorenen Kunden; ein Klick auf einen Status links filtert sie, die Spaltenköpfe sortieren. Kundennamen sind neutral („Kunde 146“) statt Firmennamen." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Umsatz (Kunde, Monat), Dimension Kunde, Kalender; der Status ist ein Measure bzw. eine Monats-Snapshot-Tabelle Kunde × Monat.",
    nachbau: [
      { id: "A", ziel: "filter", anker: "links", versatz: [400, 14], titel: "Datenschnitte", visual: "Datenschnitt (Dropdown)", felder: "Kunde[Region], Kunde[Kundengruppe]" },
      { id: "B", ziel: "v-status", versatz: [-10, 0], titel: "Kunden nach Status", visual: "Tabelle",
        felder: "Status, Anzahl Kunden (DISTINCTCOUNT), Anteil, Umsatz Monat, Anteil", format: "Anteile als Datenbalken #3A3F44 (Minimum 0, Maximum 1)",
        hinweis: "Status je Kunde und Monat: SWITCH(TRUE(); Erstumsatz ≥ EDATE(Monat; −11); \"neu\"; letzter Umsatz ≥ EDATE(Monat; −2); \"aktiv\"; letzter Umsatz ≥ EDATE(Monat; −12); \"passiv\"; \"verloren\")." },
      { id: "C", ziel: "v-entwicklung", versatz: [-40, 0], titel: "Kundenentwicklung", visual: "Gestapeltes Säulendiagramm",
        felder: "X: Monat; Y: Anzahl Kunden; Legende: Status (ohne „verloren“)", format: "aktiv #3A3F44, passiv #D4D4D4, neu #7FBFB5; Summenbeschriftung an; Y-Achse ab 0, ausgeblendet",
        hinweis: "Verlorene Kunden als Karte bzw. Datenbeschriftung eines zweiten Measures unter der Achse." },
      { id: "D", ziel: "v-kunden", versatz: [-40, 0], titel: "Kundenliste", visual: "Tabelle",
        felder: "Kunde, Status, Kundengruppe, Region, Kunde seit, letzter Umsatz, Monate ohne Umsatz, Umsatz 12 Monate, ΔVJ %, Umsatz seit 2024",
        format: "ΔVJ %: Datenbalken positiv #00806B, negativ #C62828", hinweis: "Sortierung nach einer Statusreihenfolge (Spalte „Sortieren nach“)." },
    ],
    theme: DK.thema(),
    csv: { name: "neu_bestandskunden_daten.csv", text: () => {
      const z = ["Kunde;Region;Kundengruppe;Kunde_seit;Letzter_Umsatz;Status_Juni_2027;Umsatz_Jul2026_Jun2027_TEUR;Umsatz_Vorjahreszeitraum_TEUR;Umsatz_seit_2024_TEUR"], f = x => String(Math.round(x * 10) / 10).replace(".", ",");
      KD.forEach(k => z.push([k.name, REG[k.region], KG[k.kg], k.seit < 0 ? 2024 + Math.floor(k.seit / 12) : mName(k.seit), k.letzter < 0 ? "" : mName(k.letzter),
        k.status[11] < 0 ? "" : KURZ[k.status[11]], f(k.u12), f(k.uvj), f(k.uges)].join(";")));
      return z.join("\r\n"); } },
    tabellen: () => [
      { titel: "Kunden nach Status im Juni 2027", kopf: ["Status", "Anzahl", "Anteil", "Umsatz Tsd. €", "Anteil"],
        zeilen: AKT.sd.z.map(x => [x.name, String(x.anzahl), pa(x.aAnz), t0(x.umsatz), pa(x.aUms)]).concat([["Gesamt", String(AKT.sd.n), "", t0(AKT.sd.u), ""]]) },
      { titel: "Kundenentwicklung (Anzahl)", kopf: ["Monat", "Neukunden", "aktiv", "passiv", "Bestand", "verloren im Monat"],
        zeilen: AKT.e.map(x => [mName(x.m), String(x.neu), String(x.aktiv), String(x.passiv), String(x.bestand), String(x.verloren)]) },
      { titel: `Kundenliste (${AKT.liste.length})`, kopf: ["Kunde", "Status", "Kundengruppe", "Region", "Kunde seit", "Letzter Umsatz", "Umsatz 12 Mon.", "ΔVJ %"],
        zeilen: AKT.liste.map(x => [x.k.name, x.w.status, x.w.gruppe, x.w.region, x.w.seit, x.w.letzter, t0(x.w.u12), x.w.dvj == null ? "–" : delta(x.w.dvj, 1)]) },
    ],
  });
  zeichnen();
})();
