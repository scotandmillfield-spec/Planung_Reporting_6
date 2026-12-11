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
/* Abb. 3.129 „Gesamtanlageneffektivität“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   OEE = Verfügbarkeit × Leistungsgrad × Qualitätsrate: oben links die vier Kennzahlen Januar–Juni 2027 als
   Bullet-Charts (Ist, Plan, Vorjahr), unten links die Zerlegung der Plankapazität bis zur Gutzeit (Wasserfall in % der
   Plankapazität, Ist und Plan), rechts der Monatsverlauf 2027 aller vier Grade (Plan als Rahmen, Ist anthrazit).
   Daten: oee.json aus daten_oee.py (Anlagenzeiten des Cockpit-Modells). Datenschnitte Werk, Anlagengruppe, Anlage
   wirken auf alle Visuals. Klick auf Kennzahl, Verluststufe oder Monat hebt hervor, Esc hebt auf. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE } = DK;
  const AN = DATA.anlagen, GR = DATA.gruppen, WERKE = DATA.werke;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const FELD = ["plankap", "belegung", "laufzeit", "ruestzeit", "stoerzeit", "sollzeit", "gutzeit"];
  const S = { werk: "alle", gruppe: "alle", anlage: "alle", auswahl: null };
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = (v, nk = 1) => zahl(v * 100, nk) + NBSP + "%";
  const dp = (a, b) => delta((a - b) * 100, 1, NBSP + "%-Pkt.");
  const passt = (texte, b) => texte.find(t => tw(t) <= b) || texte[texte.length - 1];

  /* ---------- Auswahl und Kennzahlen ---------- */
  const imWerkGruppe = a => (S.werk === "alle" || a.werk === +S.werk) && (S.gruppe === "alle" || a.gruppe === +S.gruppe);
  const anlagen = () => AN.filter((a, i) => imWerkGruppe(a) && (S.anlage === "alle" || i === +S.anlage));
  const auswahlName = () => (S.anlage !== "alle" ? AN[+S.anlage].name : S.gruppe !== "alle" ? GR[+S.gruppe] : S.werk === "alle" ? "Alle Anlagen" : WERKE[+S.werk]);
  function zeiten(sz, idx) {
    const o = {};
    FELD.forEach(f => { o[f] = anlagen().reduce((s, a) => s + idx.reduce((t, i) => t + a[sz][f][i], 0), 0); });
    o.vg = o.plankap ? o.laufzeit / o.plankap : 0; o.lg = o.laufzeit ? o.sollzeit / o.laufzeit : 0;
    o.qr = o.sollzeit ? o.gutzeit / o.sollzeit : 0; o.oee = o.plankap ? o.gutzeit / o.plankap : 0;
    return o;
  }
  const H1 = [12, 13, 14, 15, 16, 17], VJ = [0, 1, 2, 3, 4, 5], PL = [0, 1, 2, 3, 4, 5];
  const GRADE = [["oee", "OEE", "%, Gutzeit / Plankapazität"], ["vg", "Verfügbarkeit", "%, Laufzeit / Plankapazität"],
                 ["lg", "Leistungsgrad", "%, Sollzeit / Laufzeit"], ["qr", "Qualitätsrate", "%, Gut- / Bruttomenge"]];

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "gut", "schlecht"], untertitel: "Alle Anlagen · Januar–Juni 2027 kumuliert" });
  function filterZeichnen() {
    L.filter.textContent = "";
    DK.schnitt(L.filter, "Werk", "knoepfe", { optionen: [["alle", "Alle"], ["0", WERKE[0]], ["1", WERKE[1]]], wert: S.werk,
      onChange: w => { S.werk = w; if (S.gruppe !== "alle" && !AN.some(a => a.gruppe === +S.gruppe && (w === "alle" || a.werk === +w))) S.gruppe = "alle";
                       S.anlage = "alle"; S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const gr = GR.map((g, i) => [String(i), g]).filter(([i]) => AN.some(a => a.gruppe === +i && (S.werk === "alle" || a.werk === +S.werk)));
    DK.schnitt(L.filter, "Anlagengruppe", "dropdown", { optionen: [["alle", "Alle Anlagengruppen"], ...gr], wert: S.gruppe, breite: 230,
      onChange: w => { S.gruppe = w; S.anlage = "alle"; S.auswahl = null; filterZeichnen(); zeichnen(); } });
    const an = AN.map((a, i) => [String(i), `${a.id} ${a.name}`]).filter(([i]) => imWerkGruppe(AN[+i]));
    DK.schnitt(L.filter, "Anlage", "dropdown", { optionen: [["alle", "Alle Anlagen"], ...an], wert: S.anlage, breite: 260,
      onChange: w => { S.anlage = w; S.auswahl = null; zeichnen(); } });
    const info = el("div", { class: "dk-schnitt", style: "color:var(--muted)" }, L.filter);
    el("label", {}, info, "Zeitraum");
    el("div", { style: "height:30px;line-height:30px;color:var(--text)" }, info, "Januar–Juni 2027");
  }
  filterZeichnen();
  const WL = 474, WR = 992 - WL - 24;
  const bKz = DK.box("v-kennzahlen", 16, 130, WL, 212);
  el("div", { class: "dk-haar", style: `top:350px;left:16px;width:${WL}px` }, document.getElementById("seite"));
  const bWf = DK.box("v-zerlegung", 16, 358, WL, 284);
  const bMo = DK.box("v-monate", 16 + WL + 24, 130, WR, 512);
  el("div", { class: "rh-vlinie", style: `left:${16 + WL + 12}px;top:130px;height:512px` }, document.getElementById("seite"));

  /* ---------- Bullet-Charts ---------- */
  function kennzahlen() {
    const i = zeiten("ist", H1), p = zeiten("plan", PL), v = zeiten("ist", VJ);
    return { i, p, v, zeilen: GRADE.map(([k, label, einheit]) => ({ key: k, label, einheit, ist: i[k], plan: p[k], vj: v[k], fmt: pc, prozent: true, richtung: 1,
      hinweis: k === "oee" ? `${pc(i.vg)} × ${pc(i.lg)} × ${pc(i.qr)} = ${pc(i.oee)}` : k === "qr" ? "Qualitätsrate des Unternehmens im Monat (für alle Anlagen gleich)" : "" })) };
  }
  function botschaftKz(k) {
    const z = Object.fromEntries(k.zeilen.map(x => [x.key, x]));
    if (S.auswahl && S.auswahl.typ === "kz") {
      const x = z[S.auswahl.key];
      return passt([`${x.label} ${pc(x.ist)}: ${dp(x.ist, x.plan)} zum Plan, ${dp(x.ist, x.vj)} zum Vorjahr`, `${x.label}: ${dp(x.ist, x.plan)} zum Plan`], WL);
    }
    const t = ["vg", "lg", "qr"].map(key => z[key]).sort((a, b) => (a.ist - a.plan) - (b.ist - b.plan))[0];
    return passt([`OEE ${pc(z.oee.ist)} statt ${pc(z.oee.plan)} – Treiber ${t.label} (${dp(t.ist, t.plan)} zum Plan)`,
                  `OEE ${pc(z.oee.ist)}, Treiber ${t.label} ${dp(t.ist, t.plan)}`], WL);
  }

  /* ---------- Zerlegung der Plankapazität (waagerechter Wasserfall, % der Plankapazität) ---------- */
  function stufen(x) {
    const pk = x.plankap || 1;
    return [
      { key: "pk", label: "Plankapazität", wert: 1, summe: true },
      { key: "ruest", label: "Rüstzeit", wert: -x.ruestzeit / pk },
      { key: "stoer", label: "Störzeit", wert: -x.stoerzeit / pk },
      { key: "leer", label: "Leerzeit (Saldo)", wert: -(x.plankap - x.belegung) / pk },
      { key: "lauf", label: "Laufzeit = Verfügbarkeit", wert: x.vg, summe: true },
      { key: "leist", label: "Leistungsverlust", wert: -(x.laufzeit - x.sollzeit) / pk },
      { key: "soll", label: "Sollzeit", wert: x.sollzeit / pk, summe: true },
      { key: "qual", label: "Qualitätsverlust", wert: -(x.sollzeit - x.gutzeit) / pk },
      { key: "gut", label: "Gutzeit = OEE", wert: x.oee, summe: true } ];
  }
  function zerlegung(ziel, breite, hoehe, k) {
    const si = stufen(k.i), sp = stufen(k.p), n = si.length, kopf = 18, rh = Math.floor((hoehe - kopf) / n), bh = Math.round(rh * 0.6);
    const svg = sv("svg", { width: breite, height: kopf + rh * n, role: "img", "aria-label": "Zerlegung der Plankapazität bis zur OEE" }, ziel);
    const lw = 170, rw = 100, PW = breite - lw - rw, lo = Math.min(0, ...si.map((s, j) => si.slice(0, j + 1).reduce((a, b) => a + (b.summe ? 0 : b.wert), 0)));
    const sx = v => lw + (v - Math.min(lo, 0)) / (1 - Math.min(lo, 0)) * PW;
    const g0 = sv("g", { id: "wf-kopf" }, svg);
    sv("text", { x: lw + PW + 54, y: 12, "text-anchor": "end", class: "muted" }, g0, "Ist");
    sv("text", { x: breite, y: 12, "text-anchor": "end", class: "muted" }, g0, "ΔPL");
    let stand = 0;
    si.forEach((s, j) => {
      const y = kopf + j * rh, yc = y + rh / 2, blass = S.auswahl && S.auswahl.typ === "stufe" && S.auswahl.key !== s.key;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "wf-" + s.key }, svg);
      sv("text", { x: 0, y: yc, dy: "0.35em", style: s.summe ? "font-weight:bold" : "" }, g, s.label);
      if (s.summe) {
        sv("rect", { x: sx(0), y: yc - bh / 2, width: Math.max(1, sx(s.wert) - sx(0)), height: bh, fill: FARBE.ist }, g);
        stand = s.wert;
      } else {
        const neu = stand + s.wert;
        sv("rect", { x: Math.min(sx(neu), sx(stand)), y: yc - bh / 2, width: Math.max(1, Math.abs(sx(stand) - sx(neu))), height: bh, fill: "#A9A9A9" }, g);
        sv("line", { x1: sx(stand) + 0.5, x2: sx(stand) + 0.5, y1: yc - rh / 2, y2: yc - bh / 2, stroke: "#8C8C8C", "stroke-width": 1 }, g);
        stand = neu;
      }
      // Plan als Strich am Ende der Stufe (Summen) bzw. Verlust laut Plan im Tooltip
      if (s.summe) sv("line", { x1: sx(sp[j].wert), x2: sx(sp[j].wert), y1: yc - bh / 2 - 3, y2: yc + bh / 2 + 3, stroke: "#1A1A1A", "stroke-width": 2.5 }, g);
      sv("text", { x: lw + PW + 54, y: yc, dy: "0.35em", "text-anchor": "end", style: s.summe ? "font-weight:bold" : "" }, g, (s.summe ? "" : "−") + zahl(Math.abs(s.wert) * 100, 1));
      if (j > 0) {
        const d = (s.wert - sp[j].wert) * 100, kl = DK.wirkung(d, 1, 1);
        sv("text", { x: breite, y: yc, dy: "0.35em", "text-anchor": "end", style: `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}` }, g, delta(d, 1));
      }
      const hit = sv("rect", { x: 0, y, width: breite, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("stufe", s.key));
      RAHMEN.tooltip(hit, () => [`${s.label} – ${auswahlName()}`, `Ist ${pc(Math.abs(s.wert))} der Plankapazität · Plan ${pc(Math.abs(sp[j].wert))}`,
        s.key === "leer" ? "Plankapazität − Belegungszeit; negativ bei Zusatzschichten" : s.key === "leist" ? "Laufzeit − Sollzeit (langsamer als Sollgeschwindigkeit, Kurzstillstände)" :
        s.key === "qual" ? "Sollzeit für Ausschuss und 2. Wahl" : "", `Plankapazität ${zahl(k.i.plankap, 0)} h`, "Klick hebt hervor"]);
    });
    sv("line", { x1: sx(0) + 0.5, x2: sx(0) + 0.5, y1: kopf, y2: kopf + rh * n, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }
  function botschaftWf(k) {
    const si = stufen(k.i), sp = stufen(k.p);
    if (S.auswahl && S.auswahl.typ === "stufe") {
      const j = si.findIndex(s => s.key === S.auswahl.key), s = si[j];
      return passt([`${s.label}: ${pc(Math.abs(s.wert))} der Plankapazität, Plan ${pc(Math.abs(sp[j].wert))}`], WL);
    }
    const v = si.map((s, j) => ({ s, d: s.summe ? 0 : (s.wert - sp[j].wert) })).sort((a, b) => a.d - b.d)[0];
    return passt([`Größter Mehrverlust: ${v.s.label} ${pc(-v.s.wert)} statt ${pc(-sp[si.indexOf(v.s)].wert)} der Kapazität`,
                  `Größter Mehrverlust: ${v.s.label} (${delta(v.d * 100, 1, NBSP + "%-Pkt.")})`], WL);
  }

  /* ---------- Monatsverlauf 2027 (kleine Vielfache) ---------- */
  function monate() {
    const ist = H1.map(i => zeiten("ist", [i])), plan = MON.map((_, i) => zeiten("plan", [i])), vj = VJ.map(i => zeiten("ist", [i]));
    return GRADE.map(([k, label]) => ({ key: k, label, ist: ist.map(x => x[k]), plan: plan.map(x => x[k]), vj: vj.map(x => x[k]) }));
  }
  function monatsDiagramm(ziel, breite, hoehe, reihen) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "OEE und Teilgrade je Monat 2027" }, ziel);
    const n = reihen.length, rh = Math.floor((hoehe - 18) / n), lw = 0, slot = (breite - lw) / 12, bw = Math.min(12, slot * 0.36);
    reihen.forEach((r, j) => {
      const y0 = j * rh, oben = y0 + 36, PH = rh - 42;
      const sy = v => oben + PH - Math.max(0, v) * PH;              // Skala 0–100 %
      const g0 = sv("g", { id: "mo-" + r.key }, svg);
      sv("text", { x: 0, y: y0 + 13, style: "font-weight:bold" }, g0, r.label);
      const jun = r.ist[5];
      sv("text", { x: breite, y: y0 + 13, "text-anchor": "end" }, g0, `Juni ${pc(jun)} (Plan ${pc(r.plan[5])})`);
      for (let i = 0; i < 12; i++) {
        const cx = lw + slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
        const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, g0);
        sv("rect", { x: cx - bw - 0.5, y: sy(r.plan[i]) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(r.plan[i]) - 1), fill: "#FFFFFF", stroke: "var(--ac)", "stroke-width": 1 }, g);
        if (i < 6) {
          sv("rect", { x: cx + 0.5, y: sy(r.ist[i]), width: bw, height: sy(0) - sy(r.ist[i]), fill: FARBE.ist }, g);
          sv("text", { x: cx, y: sy(Math.max(r.ist[i], r.plan[i])) - 4, "text-anchor": "middle" }, g, zahl(r.ist[i] * 100, 0));
        }
        if (j === n - 1) sv("text", { x: cx, y: hoehe - 3, "text-anchor": "middle" }, g, MON[i]);
        const hit = sv("rect", { x: lw + slot * i, y: y0, width: slot, height: rh, fill: "transparent" }, g);
        hit.addEventListener("click", () => waehlen("monat", i));
        RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 – ${r.label}`, i < 6 ? `Ist ${pc(r.ist[i])} · Plan ${pc(r.plan[i])} · Vorjahr ${pc(r.vj[i])}` : `Plan ${pc(r.plan[i])} (Ist liegt noch nicht vor)`,
          i < 6 ? `Abweichung zum Plan ${dp(r.ist[i], r.plan[i])}` : "", "Klick hebt den Monat hervor"]);
      }
      sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, g0);
    });
  }
  function botschaftMo(r) {
    const o = r[0];
    if (S.auswahl && S.auswahl.typ === "monat") {
      const i = S.auswahl.key;
      return i < 6 ? passt([`${RAHMEN.monat(i)}: OEE ${pc(o.ist[i])} (Plan ${pc(o.plan[i])}), Verfügbarkeit ${pc(r[1].ist[i])}, Leistungsgrad ${pc(r[2].ist[i])}`,
                            `${RAHMEN.monat(i)}: OEE ${pc(o.ist[i])} (Plan ${pc(o.plan[i])})`], WR)
                   : `${RAHMEN.monat(i)}: Plan-OEE ${pc(o.plan[i])}`;
    }
    const q1 = (o.ist[0] + o.ist[1] + o.ist[2]) / 3, q2 = (o.ist[3] + o.ist[4] + o.ist[5]) / 3;
    return passt([`OEE im 2. Quartal ${pc(q2)} nach ${pc(q1)} im 1. Quartal – Leistungsgrad ${r[2].ist[5] < r[2].plan[5] ? "unter" : "über"} Plan`,
                  `OEE 2. Quartal ${pc(q2)} nach ${pc(q1)}`], WR);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    L.kopfNeu({ untertitel: `${auswahlName()} · Januar–Juni 2027 kumuliert` });
    const k = kennzahlen();
    let v = DK.visual(bKz, { titel: "OEE = Verfügbarkeit × Leistung × Qualität", einheit: "%", botschaft: botschaftKz(k) });
    RAHMEN.bullet(v.flaeche, { breite: v.breite, hoehe: v.hoehe, zeilen: k.zeilen, labelBreite: 176, spalten: [["Ist", 58], ["ΔPL", 88], ["ΔVJ", 88]],
      auswahl: S.auswahl && S.auswahl.typ === "kz" ? S.auswahl.key : null, onClick: key => waehlen("kz", key) });
    v = DK.visual(bWf, { titel: "Von der Plankapazität zur OEE", einheit: "% der Plankapazität", botschaft: botschaftWf(k) });
    zerlegung(v.flaeche, v.breite, v.hoehe, k);
    const r = monate();
    v = DK.visual(bMo, { titel: "OEE und Teilgrade 2027 je Monat", einheit: "%", botschaft: botschaftMo(r) });
    monatsDiagramm(v.flaeche, v.breite, v.hoehe, r);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-kennzahlen", versatz: [0, 0], regel: "SAY – Botschaft vermitteln", titel: "Treiber benennen",
        text: "Die Botschaft nennt die OEE gegenüber Plan und den Teilgrad, der sie am stärksten senkt; die Zerlegung nennt den größten Mehrverlust. Das Original zeigte nur die Werte in Rot oder Grün neben dem Titel." },
      { nr: 2, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Plan als Rahmen, Ist anthrazit",
        text: "In allen Visuals ist Ist anthrazit und der Plan ein Rahmen bzw. Strich, das Vorjahr hellgrau; Abweichungen sind nach Wirkung gefärbt. Im Original waren Plan blau, Ist schwarz, der Durchschnitt eine grüne Linie und die vier Grade in der Liniengrafik violett, rot, orange und dunkelblau." },
      { nr: 3, ziel: "wf-leer", anker: "links", versatz: [150, 0], regel: "EXPRESS – Passende Darstellung", titel: "Zerlegung statt Liniengrafik",
        text: "Der Wasserfall zeigt den Mechanismus der OEE: Von der Plankapazität gehen Rüst-, Stör- und Leerzeit ab (Verfügbarkeit), dann der Leistungs- und der Qualitätsverlust; übrig bleibt die Gutzeit = OEE. Das Original zeigte vier Linien GAE, VG, LG und QR auf einer Achse – das Produkt der Faktoren war nicht zu sehen." },
      { nr: 4, ziel: "mo-oee", versatz: [-200, 18], regel: "CONDENSE – Informationsdichte", titel: "Vier Verläufe in einem Raster",
        text: "Die Monatswerte der vier Grade stehen als kleine Vielfache mit gleicher Skala 0–100 % untereinander; der Juniwert steht rechts als Zahl. Das Original brauchte dafür vier Säulendiagramme mit eigener Legende und konstanter Durchschnittslinie." },
      { nr: 5, ziel: "wf-gut", anker: "links", versatz: [150, 0], regel: "CHECK – Visuelle Integrität", titel: "Werte aus einem Modell",
        text: "Verfügbarkeit, Leistungsgrad und Qualitätsrate sind aus den Anlagenzeiten des Cockpit-Modells berechnet; ihr Produkt ergibt die OEE von 46,3 % wie im Start-Cockpit. Im Original stand im Juli bis Dezember ein Ist von 0 % bzw. eine konstante Qualitätsrate von 94 %, die Kennzahl lautete 89 %." },
      { nr: 6, ziel: "bu-oee", anker: "links", versatz: [206, -22], regel: "EXPRESS – Passende Darstellung", titel: "Bullet-Charts statt Balken mit Linie",
        text: "Die vier Kennzahlen sind Bullet-Charts mit Plan als Strich und Vorjahr als grauem Balken. Das Original nutzte vier Balken mit roter Querlinie, die Achsen reichten unterschiedlich weit." },
      { nr: 7, ziel: "filter", versatz: [-60, 14], regel: "STRUCTURE – Inhalte ordnen", titel: "Werk › Anlagengruppe › Anlage",
        text: "Die Datenschnitte folgen der Anlagenhierarchie; die Liste der Anlagen passt sich der gewählten Gruppe an. Filter wie Firma, BU, Produktionsbereich und Kostenstelle aus dem Original entfallen, weil sie dieselbe Auswahl doppelt abbildeten." },
      { nr: 8, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Gitter und Legenden",
        text: "Gitternetz, Achsen mit 10-%-Schritten, sechs Legenden und der Stempel entfallen. Die Formel steht im Titel des ersten Visuals statt als Diagrammtitel „GAE = VG x LG x QR“." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Faktentabelle Anlagenzeiten (Szenario, Anlage, Monat, Plankapazität, Belegungs-, Lauf-, Rüst-, Stör-, Soll- und Gutzeit) wie in der CSV-Datei, Dimension Anlage (Werk, Anlagengruppe).",
    nachbau: [
      { id: "A", ziel: "filter", versatz: [-60, 14], titel: "Datenschnitte", visual: "Datenschnitt (Kacheln) Werk, Datenschnitt (Dropdown) Anlagengruppe und Anlage",
        felder: "Werk; Anlagengruppe; Anlage", hinweis: "Mit „Datenschnitte synchronisieren“ filtern sich die Dropdowns gegenseitig." },
      { id: "B", ziel: "v-kennzahlen", versatz: [0, 0], titel: "OEE und Teilgrade", visual: "Gruppiertes Balkendiagramm je Kennzahl mit Fehlerbalken",
        felder: "Vorjahr (#C9C9C9, breit), Ist (#3A3F44), Fehlerbalken Plan; Tabelle rechts: Ist, ΔPL, ΔVJ",
        hinweis: "OEE = DIVIDE(SUM(Gutzeit), SUM(Plankapazität)); Verfügbarkeit = DIVIDE(SUM(Laufzeit), SUM(Plankapazität)); Leistungsgrad = DIVIDE(SUM(Sollzeit), SUM(Laufzeit))." },
      { id: "C", ziel: "v-zerlegung", versatz: [0, 0], titel: "Von der Plankapazität zur OEE", visual: "Wasserfalldiagramm (waagerecht: gestapeltes Balkendiagramm mit transparenter Basisreihe)",
        felder: "Kategorie: Stufe (Tabelle mit Reihenfolge); Werte: Anteil an der Plankapazität; Summen als eigene Reihe", format: "Summen #3A3F44, Verluste #A9A9A9; Plan als Fehlerbalken" },
      { id: "D", ziel: "v-monate", versatz: [0, 0], titel: "OEE und Teilgrade je Monat", visual: "Gruppiertes Säulendiagramm mit kleinen Vielfachen (Zeilen: Kennzahl über Feldparameter)",
        felder: "X: Monat; Werte: Plan, Ist", format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44; Y-Achse fest 0–100 %, ausgeblendet; Datenbeschriftung Ist" },
    ],
    theme: DK.thema(),
    csv: { name: "gesamtanlageneffektivitaet_daten.csv", text: () => {
      const z = ["Szenario;Werk;Anlagengruppe;Anlage;Bezeichnung;Jahr;Monat;" + FELD.map(f => f + "_h").join(";")];
      AN.forEach(a => [["ist", 24], ["plan", 36]].forEach(([sz, m0]) => a[sz].plankap.forEach((_, i) => { const m = m0 + i;
        z.push([sz === "ist" ? "Ist" : "Plan", WERKE[a.werk], GR[a.gruppe], a.id, a.name, 2024 + Math.floor(m / 12), m % 12 + 1, ...FELD.map(f => String(a[sz][f][i]).replace(".", ","))].join(";")); })));
      return z.join("\r\n"); } },
    tabellen: () => {
      const k = kennzahlen(), r = monate(), si = stufen(k.i), sp = stufen(k.p);
      return [
        { titel: `OEE und Teilgrade Januar–Juni 2027 – ${auswahlName()}`, kopf: ["Kennzahl", "Ist", "Plan", "Vorjahr", "ΔPL", "ΔVJ"],
          zeilen: k.zeilen.map(x => [x.label, pc(x.ist), pc(x.plan), pc(x.vj), dp(x.ist, x.plan), dp(x.ist, x.vj)]) },
        { titel: "Von der Plankapazität zur OEE (% der Plankapazität)", kopf: ["Stufe", "Ist", "Plan"], zeilen: si.map((s, j) => [s.label, zahl(s.wert * 100, 1), zahl(sp[j].wert * 100, 1)]) },
        { titel: "OEE und Teilgrade je Monat 2027 (%, Ist | Plan)", kopf: ["Monat", ...r.map(x => x.label)],
          zeilen: MON.map((m, i) => [m, ...r.map(x => (i < 6 ? zahl(x.ist[i] * 100, 1) : "–") + " | " + zahl(x.plan[i] * 100, 1))]) },
      ];
    },
  });
  zeichnen();
})();
