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
/* Abb. 3.79 „Startmenü des BI-gestützten Controlling-Cockpits“ (6. Auflage, Kap. 3.9) – Dashboard 1024 × 646 px.
   Einstieg ins Cockpit: links die Leitlinien des Unternehmens (Inhalt wie im Original), rechts die Bereiche des
   Cockpits als Navigation mit je einer Leitkennzahl (Ist Januar–Juni 2027 gegen Plan bzw. Ziel oder Vorjahr) und die
   Gesamtleistung kumuliert 2027. Daten: startmenue.json aus daten_startmenue.py (Cockpit-Basismodell).
   Schalter Vergleich (Plan/Ziel | Vorjahr); Klick auf einen Bereich oder Monat hebt hervor, Esc hebt auf;
   der Name des Bereichs führt zum Start-Cockpit. */
(() => {
  "use strict";
  const { zahl, delta, NBSP, sv, el, tw, FARBE, wirkung } = DK;
  const B = DATA.bereiche.map(([name, stem, inhalt, kz, ist, plan, vj, richtung, art], i) =>
    ({ i, name, stem, inhalt, kz, ist, plan, vj, richtung, art }));
  const GL = DATA.gesamtleistung, IST_BIS = DATA.ist_bis;
  const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const S = { vgl: "plan", auswahl: null };            // auswahl: {typ: "bereich" | "monat", key}
  addEventListener("keydown", e => { if (e.key === "Escape" && S.auswahl) { S.auswahl = null; zeichnen(); } });
  const waehlen = (typ, key) => {
    S.auswahl = S.auswahl && S.auswahl.typ === typ && S.auswahl.key === key ? null : { typ, key };
    zeichnen();
  };
  const pc = v => zahl(v * 100, 1) + NBSP + "%";
  const mi = v => zahl(v / 1000, 1);
  const ref = b => (S.vgl === "plan" ? b.plan : b.vj);
  const refName = b => (S.vgl === "plan" ? b.art : "Vorjahr");
  const dPkt = b => (b.ist - ref(b)) * 100;
  const passt = (texte, w) => texte.find(t => tw(t) <= w) || texte[texte.length - 1];
  const kumuliert = w => w.reduce((o, v) => (o.push((o.length ? o[o.length - 1] : 0) + v), o), []);

  /* ---------- Layout ---------- */
  const L = RAHMEN.seite({ legende: ["ist", "plan", "vj", "fc", "gut", "schlecht"],
                           untertitel: "Unternehmen · Januar–Juni 2027 · Einstieg in die Bereiche" });
  DK.schnitt(L.filter, "Vergleich", "knoepfe", { optionen: [["plan", "Plan bzw. Ziel"], ["vj", "Vorjahr"]], wert: S.vgl,
    onChange: w => { S.vgl = w; zeichnen(); } });
  const sich = el("div", { class: "dk-schnitt", id: "sicherheit" }, L.filter);
  el("label", {}, sich, "Arbeitssicherheit");
  el("div", { style: "height:30px;line-height:30px" }, sich).innerHTML =
    `unfallfrei seit <b>${DATA.unfallfrei_tage}</b> Tagen`;
  const bLl = DK.box("v-leitlinien", 16, 130, 296, 512);
  el("div", { class: "rh-vlinie", style: "left:326px;top:130px;height:512px" }, document.getElementById("seite"));
  const bBer = DK.box("v-bereiche", 340, 130, 668, 268);
  DK.haarlinie(406, 340, 16);
  const bGl = DK.box("v-gl", 340, 414, 668, 228);

  /* ---------- Leitlinien (Text des Originals) ---------- */
  function leitlinien() {
    const v = DK.visual(bLl, { titel: "Unsere Leitlinien" });
    v.flaeche.style.cssText += ";font-size:14px;line-height:19px";
    DATA.leitlinien.forEach(([t, s], i) => {
      const d = el("div", { style: `margin:${i ? 14 : 0}px 0 0` }, v.flaeche);
      el("div", { style: "font-weight:bold" }, d, t);
      el("div", {}, d, s);
    });
    if (v.flaeche.scrollHeight > v.flaeche.clientHeight + 1) console.error("Leitlinien passen nicht in die Box");
  }

  /* ---------- Bereiche mit Leitkennzahl ---------- */
  const SP = { name: 0, inhalt: 140, kz: 318, ist: 540, ref: 606, d: 668 };
  function botschaftBereiche() {
    if (S.auswahl && S.auswahl.typ === "bereich") {
      const b = B[S.auswahl.key];
      return `${b.name}: ${b.kz} ${pc(b.ist)}, ${delta(dPkt(b), 1, NBSP + "%-Pkt.")} gegenüber ${refName(b) === "Vorjahr" ? "Vorjahr" : refName(b) === "Ziel" ? "Ziel" : "Plan"} – Start-Cockpit über den Namen`;
    }
    const hinter = B.filter(b => wirkung(dPkt(b), b.richtung, 1) === "schlecht");
    const schlimm = hinter.slice().sort((a, b) => Math.abs(dPkt(b)) - Math.abs(dPkt(a)))[0];
    const bez = S.vgl === "plan" ? "Plan bzw. Ziel" : "Vorjahr";
    return passt([`${hinter.length} von ${B.length} Leitkennzahlen ungünstiger als ${bez}, am deutlichsten ${schlimm.kz} (${delta(dPkt(schlimm), 1, NBSP + "%-Pkt.")})`,
                  `${hinter.length} von ${B.length} Leitkennzahlen ungünstiger als ${bez}`], bBer.clientWidth);
  }
  function bereiche(v) {
    const W = v.breite, kopfH = 22, rh = 29;
    const svg = sv("svg", { width: W, height: kopfH + rh * B.length, role: "img", "aria-label": "Bereiche des Cockpits" }, v.flaeche);
    const gk = sv("g", { id: "be-kopf" }, svg);
    [["Bereich", SP.name, "start"], ["Inhalte", SP.inhalt, "start"], ["Leitkennzahl", SP.kz, "start"], ["Ist", SP.ist, "end"],
     [S.vgl === "plan" ? "Plan/Ziel" : "Vorjahr", SP.ref, "end"], ["Δ", SP.d, "end"]]
      .forEach(([t, x, a], j) => sv("text", { x, y: 14, "text-anchor": a, class: "muted", id: j === 5 ? "be-delta" : null }, gk, t));
    sv("line", { x1: 0, x2: W, y1: kopfH - 2.5, y2: kopfH - 2.5, stroke: "var(--ac)", "stroke-width": 1 }, svg);
    B.forEach((b, i) => {
      const y = kopfH + i * rh, yc = y + rh / 2, blass = S.auswahl && S.auswahl.typ === "bereich" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : ""), id: "be-" + i }, svg);
      const hit = sv("rect", { x: 0, y, width: W, height: rh, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("bereich", i));
      RAHMEN.tooltip(hit, () => [b.name, `${b.kz} Januar–Juni 2027: ${pc(b.ist)}`,
        `${b.art} 2027: ${pc(b.plan)} · Vorjahr: ${pc(b.vj)}`,
        `Δ${b.art === "Ziel" ? "Ziel" : "PL"} ${delta((b.ist - b.plan) * 100, 1)} %-Pkt. · ΔVJ ${delta((b.ist - b.vj) * 100, 1)} %-Pkt.`,
        b.richtung < 0 ? "Anstieg ungünstig" : "", "Klick hebt hervor, der Name führt zum Start-Cockpit"]);
      if (i < B.length - 1) sv("line", { x1: 0, x2: W, y1: y + rh - 0.5, y2: y + rh - 0.5, stroke: "#EFEFEF", "stroke-width": 1 }, g);
      const a = sv("a", { href: b.stem + ".html", class: "be-link" }, g);
      sv("text", { x: SP.name, y: yc, dy: "0.35em", style: "font-weight:bold;text-decoration:underline" }, a, b.name);
      const t = (x, s, st = "", anker = "start") => sv("text", { x, y: yc, dy: "0.35em", "text-anchor": anker,
                                                                  style: "pointer-events:none;" + st }, g, s);
      t(SP.inhalt, b.inhalt, "fill:var(--muted)");
      t(SP.kz, b.kz);
      t(SP.ist, pc(b.ist), "font-weight:bold", "end");
      t(SP.ref, pc(ref(b)), "", "end");
      const kl = wirkung(dPkt(b), b.richtung, 1);
      t(SP.d, delta(dPkt(b), 1), `fill:${kl === "neutral" ? "var(--text)" : FARBE[kl]}`, "end");
      [[b.name, SP.inhalt - SP.name, true], [b.inhalt, SP.kz - SP.inhalt, false], [b.kz, SP.ist - 58 - SP.kz, false]]
        .forEach(([s, w, f]) => { if (tw(s, 14, f) > w - 8) console.error("Bereiche: Text zu breit: " + s); });
    });
  }

  /* ---------- Gesamtleistung kumuliert ---------- */
  function botschaftGl(k) {
    if (S.auswahl && S.auswahl.typ === "monat") {
      const i = S.auswahl.key;
      return `${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"}): ${mi(k.hr[i])} Mio. € kumuliert – Plan ${mi(k.plan[i])}, Vorjahr ${mi(k.vj[i])}`;
    }
    const i = IST_BIS, dp = (k.hr[i] - k.plan[i]) / k.plan[i] * 100, dv = (k.hr[i] - k.vj[i]) / k.vj[i] * 100;
    const vgl = S.vgl === "plan" ? `${delta(dp, 1, NBSP + "%")} zum Plan` : `${delta(dv, 1, NBSP + "%")} zum Vorjahr`;
    return passt([`${mi(k.hr[i])} Mio. € bis Juni, ${vgl}; Hochrechnung ${mi(k.hr[11])} Mio. € (Plan ${mi(k.plan[11])}, Vorjahr ${mi(k.vj[11])})`,
                  `${mi(k.hr[i])} Mio. € bis Juni, ${vgl}`], bGl.clientWidth);
  }
  function glDiagramm(ziel, breite, hoehe, k) {
    const svg = sv("svg", { width: breite, height: hoehe, role: "img", "aria-label": "Gesamtleistung kumuliert 2027" }, ziel);
    const oben = 18, unten = 22, PH = hoehe - oben - unten, slot = breite / 12, bw = Math.min(20, slot * 0.36);
    const max = Math.max(...k.hr, ...k.plan, ...k.vj) * 1.02, sy = v => oben + PH - v / max * PH;
    const gS = sv("g", { id: "gl-saeulen" }, svg);
    for (let i = 0; i < 12; i++) {
      const cx = slot * i + slot / 2, blass = S.auswahl && S.auswahl.typ === "monat" && S.auswahl.key !== i;
      const g = sv("g", { class: "dk-klick" + (blass ? " dk-blass" : "") }, gS);
      const p = k.plan[i], a = k.hr[i], v = k.vj[i];
      sv("rect", { x: cx - bw - 1 + 0.5, y: sy(p) + 0.5, width: bw - 1, height: Math.max(0, sy(0) - sy(p) - 1), fill: "#FFFFFF",
                   stroke: "var(--ac)", "stroke-width": 1 }, g);
      sv("rect", { x: cx + 1, y: sy(a), width: bw, height: sy(0) - sy(a), fill: i <= IST_BIS ? FARBE.ist : FARBE.fc }, g);
      sv("line", { x1: cx - bw - 3, x2: cx + bw + 3, y1: sy(v), y2: sy(v), stroke: "var(--py)", "stroke-width": 3 }, g);
      if (i % 2 === 1 || i === IST_BIS)
        sv("text", { x: cx + 1, y: Math.min(sy(a), sy(v) - 2) - 5, style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:3px" +
                     (i === IST_BIS ? ";font-weight:bold" : "") }, g, zahl(a / 1000, 0));
      sv("text", { x: cx, y: hoehe - 4, "text-anchor": "middle" }, g, MON[i]);
      const hit = sv("rect", { x: slot * i, y: 0, width: slot, height: hoehe, fill: "transparent" }, g);
      hit.addEventListener("click", () => waehlen("monat", i));
      RAHMEN.tooltip(hit, () => [`${RAHMEN.monat(i)} 2027 (${i <= IST_BIS ? "Ist" : "Forecast"})`,
        `Gesamtleistung kumuliert ${mi(a)} Mio. €`, `Plan ${mi(p)} · Vorjahr ${mi(v)} Mio. €`, "Klick hebt den Monat hervor"]);
    }
    sv("line", { x1: 0, x2: breite, y1: sy(0) + 0.5, y2: sy(0) + 0.5, stroke: "#8C8C8C", "stroke-width": 1 }, svg);
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen() {
    leitlinien();
    let v = DK.visual(bBer, { titel: "Bereiche des Cockpits", einheit: "Leitkennzahl Januar–Juni 2027, Δ in %-Pkt.", botschaft: botschaftBereiche() });
    bereiche(v);
    const k = { hr: kumuliert(GL.hr), plan: kumuliert(GL.plan), vj: kumuliert(GL.vj) };
    v = DK.visual(bGl, { titel: "Gesamtleistung kumuliert 2027", einheit: "Mio. €", botschaft: botschaftGl(k) });
    glDiagramm(v.flaeche, v.breite, v.hoehe, k);
    if (DK._ebenenNeu) DK._ebenenNeu();
  }

  /* ---------- Lernplattform ---------- */
  DK.ebenen({
    regeln: [
      { nr: 1, ziel: "v-bereiche", anker: "links", versatz: [388, 24], regel: "SAY – Botschaft vermitteln", titel: "Aussage statt Schaltflächen",
        text: "Unter den Titeln steht, wie viele Leitkennzahlen ungünstiger als Plan oder Ziel liegen und wo die Gesamtleistung steht. Das Startmenü des Originals zeigte acht Schaltflächen ohne Erklärung und einen Wert ohne Vergleich." },
      { nr: 2, ziel: "be-0", anker: "links", versatz: [-2, 4], regel: "STRUCTURE – Inhalte ordnen", titel: "Bereiche als Liste mit Inhalten",
        text: "Die sieben Bereiche stehen in der Reihenfolge des Buches untereinander, jeweils mit ihren Inhalten; der Name führt zum Start-Cockpit. „Erfolg“ und „Finanzen“ waren im Original eigene Schaltflächen, sind aber Analysen der Leitung (operativ) und dort erreichbar." },
      { nr: 3, ziel: "be-delta", versatz: [-186, -4], regel: "CONDENSE – Informationsdichte", titel: "Eine Leitkennzahl je Bereich",
        text: "Jeder Bereich zeigt eine Leitkennzahl mit Ist, Plan bzw. Ziel und Abweichung – so sieht die Leitung schon beim Einstieg, wo sie weiterlesen sollte. Das Original zeigte nur die Produktivität." },
      { nr: 4, ziel: "kopf-legende", anker: "links", versatz: [-6, -2], regel: "UNIFY – Semantische Notation", titel: "Abweichung nach Wirkung",
        text: "Blaugrün ist günstig, Rot ungünstig – je Kennzahl nach ihrer Wirkungsrichtung: Eine steigende Krankenquote ist ungünstig. Szenarien wie auf allen Cockpitseiten: Ist anthrazit, Plan als Rahmen, Vorjahr hellgrau, Forecast grau." },
      { nr: 5, ziel: "gl-saeulen", anker: "links", versatz: [40, 0], regel: "EXPRESS – Passende Darstellung", titel: "Gruppierte Säulen statt Linien",
        text: "Die kumulierte Gesamtleistung steht als Säule neben dem Plan (Rahmen), der Forecast grau, das Vorjahr als Strich. Das Original mischte Säulen und farbige Linien; der Plan war blau, der Forecast gelb." },
      { nr: 6, ziel: "v-gl", versatz: [-80, 0], regel: "CHECK – Visuelle Integrität", titel: "Unternehmen statt Business Unit",
        text: "Das Startmenü zeigt die Gesamtleistung des Unternehmens aus dem gemeinsamen Datenmodell (132,0 Mio. € bis Juni). Das Original zeigte auf dem Startmenü des Unternehmens die Gesamtleistung einer einzelnen Business Unit („BU HB 1“), deren Werte nicht zu den übrigen Seiten passten." },
      { nr: 7, ziel: "kopf-titel", versatz: [30, 0], regel: "SIMPLIFY – Überflüssiges weglassen", titel: "Ohne Stempel und Symbole",
        text: "Zwei Stempel „BI-Controlling“, Info- und Haussymbol, Pfeil, Verlaufsflächen und die Schaltfläche „zum gesamten Leitbild“ (ohne Ziel) entfallen. Die Leitlinien bleiben als Text; der Kopf zeigt die Brotkrume und den Stand." },
      { nr: 8, ziel: "sicherheit", versatz: [6, -4], regel: "SAY – Botschaft vermitteln", titel: "Arbeitssicherheit als Fakt",
        text: "„Unfallfrei seit 256 Tagen“ bleibt erhalten und steht in der Kopfzeile des Inhalts statt frei unter dem Diagramm." },
    ],
    nachbauIntro: "Seitengröße benutzerdefiniert 1024 × 646 px. Schrift Arial: Beschriftungen 10,5 pt, Visualtitel 12 pt, Berichtstitel 16,5 pt. Datenmodell: Kennzahlentabelle je Bereich (Ist, Plan bzw. Ziel, Vorjahr, Wirkung, Seitenname) und Gesamtleistung je Monat und Szenario wie in der CSV-Datei.",
    nachbau: [
      { id: "A", ziel: "kopf-titel", versatz: [30, 0], titel: "Kopf mit Brotkrume und Stand", visual: "Textfeld", felder: "„Controlling-Cockpit › Startmenü“, Untertitel, Stand als Measure", format: "Titel 16,5 pt fett, Bereich #4D4D4D" },
      { id: "B", ziel: "filter", versatz: [0, 0], titel: "Schalter Vergleich", visual: "Datenschnitt (Kacheln) auf einem Feldparameter", felder: "Feldparameter mit den Measures „Plan bzw. Ziel“ und „Vorjahr“", format: "Ausgewählt: Füllung #3A3F44, Schrift weiß" },
      { id: "C", ziel: "v-leitlinien", versatz: [-20, 0], titel: "Leitlinien", visual: "Textfeld", felder: "Fünf Überschriften fett, Text 10,5 pt", format: "Ohne Rahmen und Hintergrund" },
      { id: "D", ziel: "v-bereiche", versatz: [-60, 0], titel: "Bereiche mit Leitkennzahl", visual: "Tabelle",
        felder: "Bereich (als Web-URL bzw. Schaltfläche mit Seitennavigation), Inhalte, Leitkennzahl, Ist, Vergleich, Δ %-Pkt.",
        format: "Δ mit bedingter Schriftfarbe nach Wirkung (#00806B / #C62828); Wirkung je Zeile als Spalte im Modell", hinweis: "Seitennavigation in Power BI über Schaltflächen oder das Visual „Seitennavigator“; in der Tabelle als Hyperlink nur für veröffentlichte Berichte." },
      { id: "E", ziel: "v-gl", versatz: [-80, 0], titel: "Gesamtleistung kumuliert", visual: "Gruppiertes Säulendiagramm",
        felder: "X: Monat; Werte: Gesamtleistung kumuliert Plan und Ist/Forecast (DATESYTD); Vorjahr als Linie bzw. Fehlerbalken",
        format: "Plan weiß mit Rahmen #3A3F44, Ist #3A3F44, Forecast #8F8F8F, Vorjahr #C9C9C9" },
      { id: "F", ziel: "sicherheit", versatz: [6, -4], titel: "Arbeitssicherheit", visual: "Karte (neu) bzw. Textfeld mit dynamischem Wert", felder: "Measure Tage seit dem letzten meldepflichtigen Unfall" },
    ],
    theme: DK.thema(),
    csv: { name: "startmenue_daten.csv", text: () => {
      const z = ["Bereich;Kennzahl;Ist_Jan_Jun_2027;Plan_oder_Ziel_2027;Art;Vorjahr_Jan_Jun_2026;Wirkung"];
      B.forEach(b => z.push([b.name, b.kz, ...[b.ist, b.plan].map(x => zahl(x * 100, 2)), b.art, zahl(b.vj * 100, 2),
                             b.richtung > 0 ? "Anstieg günstig" : "Anstieg ungünstig"].join(";")));
      z.push("", "Monat;Gesamtleistung_IstFC_2027_TEUR;Art;Gesamtleistung_Plan_2027_TEUR;Gesamtleistung_2026_TEUR");
      for (let i = 0; i < 12; i++) z.push([i + 1, ...[GL.hr[i]].map(x => String(x).replace(".", ",")), i <= IST_BIS ? "Ist" : "Forecast",
                                           String(GL.plan[i]).replace(".", ","), String(GL.vj[i]).replace(".", ",")].join(";"));
      return z.join("\r\n"); } },
    tabellen: () => {
      const k = { hr: kumuliert(GL.hr), plan: kumuliert(GL.plan), vj: kumuliert(GL.vj) };
      return [
        { titel: "Bereiche und Leitkennzahlen Januar–Juni 2027", kopf: ["Bereich", "Leitkennzahl", "Ist", "Plan/Ziel", "Vorjahr", "Δ Plan/Ziel %-Pkt.", "ΔVJ %-Pkt."],
          zeilen: B.map(b => [b.name, b.kz, pc(b.ist), pc(b.plan) + (b.art === "Ziel" ? " (Ziel)" : ""), pc(b.vj), delta((b.ist - b.plan) * 100, 1), delta((b.ist - b.vj) * 100, 1)]) },
        { titel: "Gesamtleistung kumuliert 2027 (Mio. €)", kopf: ["Monat", "Ist/FC", "Plan", "Vorjahr"],
          zeilen: MON.map((m, i) => [m + (i <= IST_BIS ? "" : " (FC)"), mi(k.hr[i]), mi(k.plan[i]), mi(k.vj[i])]) },
      ];
    },
  });
  zeichnen();
})();
