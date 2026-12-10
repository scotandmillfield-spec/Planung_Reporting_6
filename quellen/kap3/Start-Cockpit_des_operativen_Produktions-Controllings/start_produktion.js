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
/* Abb. 3.123 „Start-Cockpit des operativen Produktions-Controllings“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Einstieg in das Produktions-Controlling: fünf Kernkennzahlen als Bullet-Charts (Gesamtanlageneffektivität,
   Anlagenauslastungsgrad, Produktivquote, Produktionsfehlerquote, Termintreue), der kumulierte DB I der Produktion
   2027 gegen Plan und Vorjahr und rechts die Navigation zu den Analyseseiten (Abb. 3.124–3.137) und den übrigen
   Bereichen. Daten: start_produktion.json aus daten_start_produktion.py (Basismodell + bereich_produktion_a.py).
   Datenschnitt Werk wirkt auf alle Visuals. Klick auf eine Kennzahl oder einen Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const KZ = DATA.kz, DB1 = DATA.db1, BU = DATA.bu, WERKE = DATA.werke, IST_BIS = DATA.ist_bis;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { werk: "alle", auswahl: null };          // auswahl: {typ: "kz" | "monat", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = v => zahl(v * 100, 1) + NBSP + "%";
  const mi = v => zahl(v / 1000, 1);
  const werkName = () => (S.werk === "alle" ? "Unternehmen" : WERKE[+S.werk]);

  /* Navigationsspalte: lange Kurztitel aus seiten.json für die 200 px breite Spalte kürzen (volle Caption im Tooltip) */
  const KURZ = { "Produktionsprogramm 3-Monats-Forecast": "3-Monats-Forecast",
    "Werksergebnis/Fertigungskostenstellen": "Fertigungskostenstellen", "Anlagen: Leerzeiten und Instandhaltung": "Anlagen: Leerzeiten",
    "Anlagen: Kosten zur Auslastung": "Anlagen: Kosten", "Qualität: Ausschuss, 2. Wahl, Reklamation": "Qualität: Fehlerquoten",
    "Qualität: Fehlerart/Fehlergrund": "Qualität: Fehlerursachen", "Produktionsprogrammanalyse": "Produktionsprogramm" };
  (RAHMEN.daten.seiten || []).forEach(s => { if (tw(s.titel, 14) > 190 && KURZ[s.titel]) s.titel = KURZ[s.titel]; });

  /* ---------- Kennzahlen ---------- */
  function kennzahlen() {
    const k = KZ[S.werk];
    const z = (key, label, einheit, x, richtung, hinweis) =>
      ({ key, label, einheit, ist: x.ist, plan: x.plan, vj: x.vj, fmt: pc, prozent: true, richtung, hinweis });
    return [
      z("oee", "Gesamtanlageneffektivität", "%, Verfügbarkeit × Leistung × Qualität", k.oee, 1,
        "Laufzeit / Plankapazität × Sollzeit / Laufzeit × Gut- / Bruttomenge"),
      z("anl", "Anlagenauslastungsgrad", "%, Belegungszeit / Kalenderzeit", k.anlagenauslastung, 1,
        `Auslastungsgrad zur Plankapazität ${pc(k.info.auslastungsgrad)} (${k.info.anlagen} Anlagen)`),
      z("pq", "Produktivquote", "%, produktive / Anwesenheitsstunden", k.produktivquote, 1,
        "Fertigungskostenstellen " + (S.werk === "alle" ? "3100–3500" : S.werk === "0" ? "3100–3400" : "3500")),
      z("fq", "Produktionsfehlerquote", "%, Ausschuss, 2. Wahl, Reklamation", k.fehlerquote, -1,
        "(Ausschuss + 2. Wahl + Reklamation) / Bruttomenge"),
      z("tt", "Termintreue", "%, Fertigungsaufträge, Plan = Ziel", k.termintreue, 1,
        `${zahl(k.termintreue.anzahl, 0)} Aufträge, Ø Verzug ${zahl(k.termintreue.verzug, 1)} Tage; Plan = Ziel ${pc(k.termintreue.plan)}`),
    ];
  }

  /* ---------- DB I der Produktion kumuliert ---------- */
  const einheiten = () => BU.map((b, i) => i).filter(i => S.werk === "alle" || BU[i].werk === +S.werk);
  const reihe = sz => Array.from({ length: 12 }, (_, i) => einheiten().reduce((s, b) => s + DB1[sz][b][i], 0));
  const kumuliert = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);
  const deckung = () => ({ hr: kumuliert(reihe("hr")), plan: kumuliert(reihe("plan")), vj: kumuliert(reihe("vj")) });

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"], navigation: "spalte",
                           untertitel: "Unternehmen · Januar–Juni 2027 kumuliert" });
  const W = L.inhalt.b;
  DK.schnitt(L.filter, "Werk", "knoepfe", {
    optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
    onChange: w => { S.werk = w; S.auswahl = null; zeichnen(); } });
  const info = el("div", { class: "dk-schnitt", style: "color:var(--muted);margin-left:28px" }, L.filter);
  el("label", {}, info, "Zeitraum");
  el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027 kumuliert, Forecast bis Dezember");
  const bKz = DK.box("v-kennzahlen", 16, 130, W, 246);
  DK.haarlinie(384, 16, 1024 - 16 - W);
  const bDb = DK.box("v-db", 16, 392, W, 250);

  /* ---------- Botschaften ---------- */
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];
  const dp = (x, r) => delta((x - r) * 100, 1, NBSP + "%-Pkt.");
  function botschaftKz(z) {
    const k = Object.fromEntries(z.map(x => [x.key, x]));
    if (S.auswahl && S.auswahl.typ === "kz") {
      const x = k[S.auswahl.key], ref = x.key === "tt" ? "Ziel" : "Plan";
      return passt([`${x.label}: ${pc(x.ist)}, ${dp(x.ist, x.plan)} gegenüber ${ref} und ${dp(x.ist, x.vj)} gegenüber Vorjahr`,
                    `${x.label}: ${pc(x.ist)} (${ref} ${pc(x.plan)}, Vorjahr ${pc(x.vj)})`], W);
    }
    const gut = z.filter(x => (x.ist - x.plan) * x.richtung > 0.0005).map(x => x.label);
    const t = k.tt, o = k.oee;
    const vorn = gut.length ? `${gut.slice(0, 2).join(" und ")} über Plan, aber ` : "";
    return passt([
      `${vorn}Termintreue ${pc(t.ist)} statt ${pc(t.plan)} – OEE ${pc(o.ist)} ${o.ist < o.plan ? "unter" : "über"} Plan (${pc(o.plan)})`,
      `${vorn}Termintreue ${pc(t.ist)} statt ${pc(t.plan)}`, `Termintreue ${pc(t.ist)} statt ${pc(t.plan)}`], W);
  }
  function botschaftDb(d) {
    if (S.auswahl && S.auswahl.typ === "monat") {
      const i = S.auswahl.key, art = i <= IST_BIS ? "Ist" : "Forecast";
      return passt([`${RAHMEN.monat(i)} 2027 (${art}): DB I kumuliert ${mi(d.hr[i])} Mio. € – Plan ${mi(d.plan[i])}, Vorjahr ${mi(d.vj[i])} Mio. €`,
                    `${RAHMEN.monat(i)}: ${mi(d.hr[i])} Mio. € (Plan ${mi(d.plan[i])}, Vorjahr ${mi(d.vj[i])})`], W);
    }
    const ist = d.hr[IST_BIS], pl = d.plan[IST_BIS], j = d.hr[11], jp = d.plan[11];
    const dpl = (ist - pl) / Math.abs(pl) * 100;
    const wer = S.werk === "alle" ? "" : WERKE[+S.werk] + ": ";
    return passt([`${wer}DB I Januar–Juni ${mi(ist)} Mio. €, ${delta(dpl, 1, NBSP + "%")} zum Plan – Hochrechnung Jahr ${mi(j)} statt ${mi(jp)} Mio. €`,
                  `${wer}DB I ${mi(ist)} Mio. € (${delta(dpl, 1, NBSP + "%")} zum Plan), Jahr ${mi(j)} statt ${mi(jp)}`], W);
  }

  /* ---------- Säulen: DB I kumuliert (Ist/Forecast vor Plan), Vorjahr als Strich ---------- */
  function dbDiagramm(ziel, breite, hoehe, d) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "DB I der Produktion kumuliert 2027" }, ziel);
    const rechts = 92, oben = 18, unten = 22, PW = breite - rechts, PH = hoehe - oben - unten;
    const max = Math.max(...d.hr, ...d.plan, ...d.vj) * 1.06;
    const sy = v => oben + PH - Math.max(0, v) / max * PH, slot = PW / 12, bw = Math.min(22, slot * 0.38);
    const gS = sv("g", { id: "db-saeulen" }, svg), gV = sv("g", { id: "db-vj" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      const p = d.plan[i], a = d.hr[i], v = d.vj[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1),
                   fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, gV);
      const yl = Math.min(sy(a), sy(v) - 2, sy(p)) - 5;
      sv("text", { x: cx + 1 + bw / 2, y: yl, "text-anchor": "middle",
                   style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" + (i === IST_BIS ? ";font-weight:bold" : "") }, g, mi(a));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle", style: i === IST_BIS ? "font-weight:bold" : "" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}), ${werkName()}`,
        `DB I kumuliert ${mi(a)} Mio. € · Plan ${mi(p)} · Vorjahr ${mi(v)}`,
        `Abweichung zum Plan ${delta((a - p) / Math.abs(p) * 100, 1, NBSP + "%")} · zum Vorjahr ${delta((a - v) / Math.abs(v) * 100, 1, NBSP + "%")}`,
        "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: PW, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
    // Jahreswerte rechts: Plan und Vorjahr Dezember (Abstand mindestens 30 px)
    const gE = sv("g", { id: "db-jahr" }, svg);
    let yp = sy(d.plan[11]), yv = sy(d.vj[11]);
    if (Math.abs(yp - yv) < 34) { const m = (yp + yv) / 2; yp = Math.min(m - 17, yp < yv ? m - 17 : m + 17); yv = yp < m ? m + 17 : m - 17; }
    [["Plan", d.plan[11], yp], ["Vorjahr", d.vj[11], yv]].forEach(([t, v, y]) => {
      sv("text", { x: PW + 12, y: y - 8, dy: "0.35em", class: "muted" }, gE, t);
      sv("text", { x: PW + 12, y: y + 9, dy: "0.35em", style: "font-weight:bold" }, gE, mi(v));
    });
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${werkName()} · Januar–Juni 2027 kumuliert` });
    const z = kennzahlen();
    let v = DK.visual(bKz, { titel: "Kernkennzahlen Januar–Juni 2027", einheit: "Ist gegenüber Plan und Vorjahr", botschaft: botschaftKz(z) });
    RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: z, labelBreite: 262,
      spalten: [["Ist", 74], ["ΔPL", 104], ["ΔVJ", 104]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: k => waehlen("kz", k) });
    const d = deckung();
    v = DK.visual(bDb, { titel: "DB I der Produktion kumuliert 2027", einheit: "Mio. €", botschaft: botschaftDb(d) });
    dbDiagramm(v.flaeche, v.breite, v.hoehe, d);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", anker: "links", versatz: [560, 0], regel: "SAY – Botschaft vermitteln", titel: "Aussage über jedem Visual",
        text: "Unter jedem Titel steht ein aus den Daten berechneter Satz: Anlagen und Personal sind stärker ausgelastet als geplant, aber die Termintreue liegt weit unter dem Ziel; der DB I bleibt unter Plan. Die Sätze folgen dem Datenschnitt Werk. Das Original zeigte nur Werte in Rot, Gelb oder Grün neben dem Titel." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Szenarien und Wirkung einheitlich",
        text: "Ist anthrazit, Plan als Strich bzw. Rahmen, Vorjahr hellgrau, Forecast grau; Abweichungen blaugrün (günstig) oder rot (ungünstig) nach ihrer Wirkung – eine steigende Fehlerquote ist ungünstig. Im Original waren Plan blau und Forecast gelb, die Kennzahlenwerte ohne erkennbare Regel rot, gelb oder grün." },
      { nr: 3, ziel: "bu-tt", anker: "links", versatz: [262, -14], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts statt Balken mit Linie",
        text: "Jede Kennzahl ist ein Bullet-Chart: schmaler Ist-Balken, Vorjahr als breiter grauer Balken, Plan (bei der Termintreue das Ziel 90 %) als Strich, rechts Ist und die Abweichungen als Zahl. Im Original lag über jedem Balken eine rote oder grüne Linie unbekannter Bedeutung, die Achsen reichten unterschiedlich weit (−0,5 % bis 4 %, 0 bis 100 %)." },
      { nr: 4, ziel: "bu-kopf", versatz: [-300, 0], regel: "CONDENSE – Informationsdichte", titel: "Fünf Kennzahlen in einem Visual",
        text: "Die fünf Kennzahlen stehen untereinander mit gemeinsamen Spalten für Ist, ΔPL und ΔVJ; die Einheit nennt zugleich die Formel. Das Original verteilte sie auf fünf Einzeldiagramme mit eigenen, schräg beschrifteten Achsen." },
      { nr: 5, ziel: "db-jahr", anker: "links", versatz: [-6, -4], regel: "CHECK – Visuelle Integrität", titel: "Eine Zahlenbasis",
        text: "Alle Werte stammen aus dem gemeinsamen Datenmodell: OEE 46,3 %, Anlagenauslastungsgrad 58,9 % und Fehlerquote 1,6 % wie im Original und auf den Analyseseiten; der DB I der Produktion (19,9 Mio. € Januar–Juni) ist Teil des DB I im Start-Cockpit der Leitung. Im Original passte das „Produktionsergebnis DB 1“ von 34 Mio. € nicht zum Umsatz von 128 Mio. €." },
      { nr: 6, ziel: "db-saeulen", anker: "links", versatz: [40, 4], regel: "EXPRESS – Passende Darstellung", titel: "Kumulierte Säulen statt Linien",
        text: "Der kumulierte DB I steht als Säule (Ist anthrazit, Forecast grau) vor dem Plan (Rahmen), das Vorjahr als Strich; rechts die Jahreswerte. Das Original mischte Säulen (Vorjahr, Ist) mit Linien (Plan, Forecast) in vier Farben, die Ist-Linie verdeckte die Ist-Säulen." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel, Schatten und Verläufe",
        text: "Stempel „BI-Controlling“, Info-Symbol, Verlaufsflächen und schattierte Schaltflächen entfallen. Die Reiter „Operativ, Strategisch, Planung“ ersetzt die Navigation zu den Bereichen; die Schaltfläche „Kommentar“ entfällt, die Aussage steht in den Botschaften." },
      { nr: 8, ziel: "rh-nav-liste", anker: "links", versatz: [-4, 0], regel: "STRUCTURE – Inhalte ordnen", titel: "Navigation in Buchreihenfolge",
        text: "Rechts stehen die Analyseseiten der Produktion in der Reihenfolge des Buches (Programm, Kosten, Produktivität, Anlagen, Personal, Bestände, Termine, Qualität), darunter die übrigen Bereiche. Das Original zeigte 13 schattierte Schaltflächen ohne erkennbare Ordnung; „Umwelt/Sicherheit“ gehört zur strategischen Leitung (Abb. 3.9X)." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle DB-Rechnung (Monat, Szenario, Business Unit, Werk, DB I) und Kennzahlentabelle (Werk, Kennzahl, Ist, Plan/Ziel, Vorjahr) wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "rh-stand", anker: "links", versatz: [-4, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld; Schaltfläche (Aktion: Seitennavigation)",
        felder: "Bereich „Produktion“ als Schaltfläche zum Startmenü, Seitentitel als Text, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", titel: "Datenschnitt Werk", visual: "Datenschnitt (Kacheln, Einfachauswahl)",
        felder: "Werk (Werk Nord, Werk Süd); „Alle“ über „Alle auswählen“", hinweis: "Werk Süd = Antriebstechnik mit Kostenstelle 3500; Werk Nord = übrige Business Units, Kostenstellen 3100–3400." },
      { id: "C", ziel: "v-kennzahlen", versatz: [-60, 0], titel: "Kernkennzahlen als Bullet-Charts", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Werte: Vorjahr (breiter Balken #C9C9C9) und Ist (#3A3F44, Überlappung 100 %); Fehlerbalken: Plan bzw. Ziel als Strich; Tabelle rechts: Ist, ΔPL, ΔVJ",
        format: "Bedingte Schriftfarbe der Abweichungen nach Wirkung: #00806B / #C62828 (Fehlerquote umgekehrt)", hinweis: "Measures: OEE = DIVIDE(Gutzeit, Plankapazität); Termintreue = DIVIDE(Aufträge termintreu, Aufträge mit Plantermin im Zeitraum)." },
      { id: "D", ziel: "v-db", versatz: [-60, 0], titel: "DB I der Produktion kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: DB I kumuliert Plan, DB I kumuliert Ist/Forecast (Measure mit DATESYTD); Vorjahr als Linie ohne Verbindung (nur Markierung)",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F (bedingte Farbe nach Monat ≤ Stichtag); Überlappung 30 %", hinweis: "Jahreswerte Plan und Vorjahr als Datenbeschriftung des letzten Monats." },
      { id: "E", ziel: "rh-nav-liste", anker: "links", versatz: [-4, 0], titel: "Navigation", visual: "Seitennavigator bzw. Schaltflächen mit Aktion „Seitennavigation“",
        felder: "Analyseseiten der Produktion, Start-Cockpits der übrigen Bereiche, Startmenü", format: "Text 10,5 pt, unterstrichen, ohne Füllung und Schatten" },
    ],
    theme: DK.thema(),
    csv: { name: "start_cockpit_produktion_daten.csv", text: () => {
      const z = ["Satzart;Szenario;Jahr;Monat;Art;Werk;Business_Unit;Kennzahl;Wert"];
      const name = { hr: "Ist/Forecast 2027", plan: "Plan 2027", vj: "Ist 2026" };
      ["hr", "plan", "vj"].forEach(sz => { for (let i = 0; i < 12; i++) BU.forEach((b, j) => {
        const art = sz === "hr" ? (i <= IST_BIS ? "Ist" : "Forecast") : sz === "plan" ? "Plan" : "Ist";
        z.push(["DB I", name[sz], sz === "vj" ? 2026 : 2027, i + 1, art, WERKE[b.werk], b.name, "DB_I_TEUR", String(DB1[sz][j][i]).replace(".", ",")].join(";"));
      }); });
      Object.entries(KZ).forEach(([w, k]) => ["oee", "anlagenauslastung", "produktivquote", "fehlerquote", "termintreue"].forEach(n =>
        [["ist", "Ist 2027"], ["plan", n === "termintreue" ? "Ziel 2027" : "Plan 2027"], ["vj", "Ist 2026"]].forEach(([sz, nm]) =>
          z.push(["Kennzahl Jan–Jun", nm, sz === "vj" ? 2026 : 2027, 6, "kumuliert", w === "alle" ? "Unternehmen" : WERKE[+w], "", n, String(k[n][sz]).replace(".", ",")].join(";")))));
      return z.join("\r\n"); } },
    tabellen: () => {
      const z = kennzahlen(), d = deckung();
      return [
        { titel: `Kernkennzahlen Januar–Juni 2027 – ${werkName()}`, kopf: ["Kennzahl", "Ist", "Plan/Ziel", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: z.map(x => [x.label + " (%)", pc(x.ist), pc(x.plan), pc(x.vj), dp(x.ist, x.plan), dp(x.ist, x.vj)]) },
        { titel: `DB I der Produktion kumuliert 2027 (Mio. €) – ${werkName()}`, kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), mi(d.hr[i]), mi(d.plan[i]), mi(d.vj[i])]) },
      ];
    },
  });
  zeichnen();
})();
