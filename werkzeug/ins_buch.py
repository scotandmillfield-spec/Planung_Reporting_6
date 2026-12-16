#!/usr/bin/env python3
"""Überführt freigegebene Abbildungen der Inventur ins Buch-Repository.

Aufruf (Pfade anpassen):
    python3 werkzeug/ins_buch.py --buch ../Planung_und_Reporting --status status.csv [--ausfuehren]

  --buch       Arbeitskopie des Buch-Repositorys (drozdzynski-de/Planung_und_Reporting)
  --status     CSV-Export der Google-Tabelle „Abbildungsinventur 6. Auflage – Status“
               (Spalten: Schlüssel, Kapitel, Abbildung, Titel, Art, Status, …)
  --ausfuehren ohne diesen Schalter nur Bericht, nichts wird geschrieben

Was das Skript tut – nur für Einträge mit Status „freigegeben“ oder „Overleaf überführt“:
  1. Steht der Code der Abbildung noch nicht im Buch, wird der Platzhalter ersetzt
     (Marker „% ABB-OFFEN <Nr>“ im Buch = Nummer der Inventur, Bildunterschrift muss passen).
     Neues Label aus der Inventur, alle \\ref auf das alte Label werden nachgezogen.
     Stand im alten Bildtext ein \\cite, bleibt die Quelle als \\cite erhalten.
  2. Jede Einbindung im Buch zeigt auf PNG, nie auf PDF.
  3. Jede eingebundene PNG-Datei wird aus der Inventur ins Buch kopiert, wenn sie dort fehlt
     oder von der Fassung der Inventur abweicht.
Alles andere (zur Prüfung, Klärung nötig, Revision, entfällt …) bleibt unberührt.
Nicht eindeutig zuordenbare Fälle werden nur berichtet, nie geraten.
"""
import argparse, csv, difflib, glob, hashlib, json, os, re, shutil, sys, tempfile

HIER = os.path.dirname(os.path.abspath(__file__))
INV = os.path.dirname(HIER)
STATUS_OK = ("freigegeben", "Overleaf überführt")


def inventur_eintraege():
    """eintraege() aus inventur.py – in einer Kopie, weil inventur.py Dateien umbenennen darf."""
    tmp = tempfile.mkdtemp(prefix="inv_")
    for d in ("werkzeug", "abbildungen", "tabellen", "quellen", "vorschau"):
        if os.path.isdir(os.path.join(INV, d)):
            shutil.copytree(os.path.join(INV, d), os.path.join(tmp, d))
    alt = os.getcwd(); os.chdir(tmp); sys.path.insert(0, os.path.join(tmp, "werkzeug"))
    try:
        import inventur
        return inventur.eintraege()
    finally:
        os.chdir(alt); shutil.rmtree(tmp, ignore_errors=True)


def eingebunden(buch, root="author/book.tex"):
    """Alle .tex-Dateien des Buchs (gestrichen/ ausgenommen)."""
    return [f for f in glob.glob(os.path.join(buch, "author/**/*.tex"), recursive=True) if "/gestrichen/" not in f]


def klammer_ende(s, i):
    d = 0
    for j in range(i, len(s)):
        if s[j] == "{" and s[j - 1] != "\\": d += 1
        elif s[j] == "}" and s[j - 1] != "\\":
            d -= 1
            if d == 0: return j + 1
    return len(s)


def norm(c):
    c = re.sub(r"\\abbnr\s*\{[^}]*\}", "", c)
    c = re.sub(r"\\\w*cite\w*(\[[^\]]*\])*\{[^}]*\}", "", c)
    c = re.sub(r"\(.*?\)", "", c)
    c = re.sub(r"\\[a-zA-Z]+|[{}~]", " ", c)
    return re.sub(r"[^a-zäöüß0-9 ]", "", c.lower()).split(" (")[0].strip()


def bloecke(datei):
    """Gleitobjekte, die noch einen \\platzhalter oder \\platzhalterdatei enthalten.
    Nummer: aus dem Marker „% ABB-OFFEN <Nr>“ direkt darüber, sonst aus \\abbnr{…}.
    Der Marker wird beim Ersetzen mit entfernt, andere Vermerke darüber bleiben stehen."""
    L = open(datei, encoding="utf-8").read().split("\n"); out = []
    i = 0
    while i < len(L):
        if L[i].lstrip().startswith("%") or not re.match(r"\s*\\begin\{(figure|table)\*?\}", L[i]):
            i += 1; continue
        k = i
        while k < len(L) and not re.match(r"\s*\\end\{(figure|table)\*?\}", L[k]): k += 1
        code = "\n".join(x for x in L[i:k + 1] if not x.lstrip().startswith("%"))
        if re.search(r"\\platzhalter(datei)?\b", code):
            a = i; nr = None; j = i - 1
            while j >= 0 and L[j].lstrip().startswith("%"):
                m = re.match(r"% ABB-OFFEN\s+(?:Tab\.\s*)?(\d+\.\d+)\b", L[j])
                if m: a = j; nr = m.group(1); break
                j -= 1
            cap = ""; cm = re.search(r"\\caption(\[[^\]]*\])?\{", code)
            if cm: cap = code[cm.end():klammer_ende(code, cm.end() - 1) - 1]
            if not nr:
                m = re.search(r"\\abbnr\s*\{(?:Tab\.~?)?(\d+\.\d+)\}", cap)
                nr = m.group(1) if m else "?"
            # Vermerke zwischen Marker und \begin bleiben erhalten
            zwischen = [x for x in L[a + 1:i]] if a < i else []
            out.append(dict(datei=datei, a=a, e=k, nr=nr, cap=cap, zwischen=zwischen,
                            labels=re.findall(r"\\label\{([^}]+)\}", code)))
        i = k + 1
    return out


def cite_erhalten(neu_code, alt_cap):
    """Quelle im neuen Bildtext durch die \\cite-Befehle des alten Bildtexts ersetzen."""
    cites = re.findall(r"\\\w*cite\w*(?:\[[^\]]*\])*\{[^}]*\}", alt_cap)
    if not cites: return neu_code, False
    cm = re.search(r"\\caption\{", neu_code); e = klammer_ende(neu_code, cm.end() - 1)
    cap = neu_code[cm.end():e - 1]
    m = re.search(r"\((Quelle:|In Anlehnung an|Entnommen aus|Vgl\.)\s*(.*)\)\s*$", cap)
    if not m: return neu_code, False
    cap2 = cap[:m.start(2)] + " und ".join(cites) + ")"
    return neu_code[:cm.end()] + cap2 + neu_code[e - 1:], True


def png_code(code):
    return re.sub(r"(\{author/content/abbildungen/[^}]+)\.pdf\}", r"\1.png}", code)


def md5(p):
    return hashlib.md5(open(p, "rb").read()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--buch", required=True); ap.add_argument("--status", required=True)
    ap.add_argument("--ausfuehren", action="store_true")
    a = ap.parse_args(); buch = os.path.abspath(a.buch)
    R = list(csv.reader(open(a.status, encoding="utf-8-sig")))
    kopf = R[0]; si = kopf.index("Status"); ki = kopf.index("Schlüssel")
    status = {r[ki]: r[si] for r in R[1:] if len(r) > si}
    E = [e for e in inventur_eintraege() if status.get(e["anker"]) in STATUS_OK and e.get("latex")]
    tex = eingebunden(buch)
    def code_ohne_kommentar():
        return "\n".join("\n".join(x for x in open(f, encoding="utf-8").read().split("\n") if not x.lstrip().startswith("%")) for f in tex)
    bericht = dict(ersetzt=[], offen=[], pdf_zu_png=0, png_neu=[], png_aktualisiert=[], cite=[])

    # 1. fehlende Abbildungen: Platzhalter ersetzen
    alles = code_ohne_kommentar()
    BL = [b for f in tex for b in bloecke(f)]
    plan = {}; labelmap = {}
    for e in E:
        g = re.search(r"\{author/content/(abbildungen/[^}]+)\.(png|pdf)\}", e["latex"])
        if not g or re.search(re.escape(g.group(1)) + r"\.(png|pdf)\}", alles): continue
        # Zählung im Buch kann um eins von der Inventur abweichen (eingeschobene Abbildungen,
        # z. B. „3.9X“). Zulässig: Marker = Nummer oder ±1 mit passender Bildunterschrift (≥ 0,6),
        # sonst gleiche Kapitelnummer und nahezu gleiche Bildunterschrift (≥ 0,86).
        def r(b): return max(difflib.SequenceMatcher(None, norm(b["cap"]), norm(c)).ratio() for c in (e["cap_alt"], e["cap_neu"]))
        def nahe(b):
            try:
                k1, n1 = e["nr"].split("."); k2, n2 = b["nr"].split(".")
                return k1 == k2 and abs(int(n1) - int(n2)) <= 1
            except ValueError:
                return False
        frei = [b for b in BL if not b.get("belegt")]
        exakt = [b for b in frei if b["nr"] == e["nr"] and r(b) >= 0.4]
        ok = sorted([(r(b), b) for b in frei if nahe(b) and r(b) >= 0.6], key=lambda x: -x[0])
        # Gleichstand: die Stelle mit genau derselben Nummer gewinnt
        if len(ok) > 1 and ok[1][0] >= ok[0][0] - 0.05:
            gleich = [x for x in ok if x[1]["nr"] == e["nr"]]
            if len(gleich) == 1: ok = gleich
        if not ok and len(exakt) == 1:
            ok = [(r(exakt[0]), exakt[0])]
        if not ok:
            ok = sorted([(r(b), b) for b in frei if r(b) >= 0.86], key=lambda x: -x[0])
        if not ok or (len(ok) > 1 and ok[1][0] >= ok[0][0] - 0.05):
            bericht["offen"].append(dict(nr=e["nr"], caption=e["cap_neu"], grund="kein passender Platzhalter" if not ok else "mehrere Platzhalter passen gleich gut"))
            continue
        b = ok[0][1]; b["belegt"] = True; code = png_code(e["latex"].rstrip("\n"))
        if b["nr"] != e["nr"]: bericht.setdefault("nummer_abweichend", []).append("%s -> Marker %s" % (e["nr"], b["nr"]))
        code, mit_cite = cite_erhalten(code, b["cap"])
        if mit_cite: bericht["cite"].append(e["nr"])
        neu_lab = re.findall(r"\\label\{([^}]+)\}", code)[0]
        for ol in b["labels"]:
            if ol != neu_lab: labelmap[ol] = neu_lab
        marke = "%% ABB-INVENTUR %s -- übernommen (Status „%s“); ersetzt Platzhalter, bisheriges Label %s" % (e["nr"], status[e["anker"]], ", ".join(b["labels"]) or "–")
        plan.setdefault(b["datei"], []).append((b["a"], b["e"], "\n".join(b["zwischen"] + [marke, code])))
        bericht["ersetzt"].append(dict(nr=e["nr"], caption=e["cap_neu"], datei=os.path.relpath(b["datei"], buch), label=neu_lab))
    if a.ausfuehren:
        for f, ops in plan.items():
            L = open(f, encoding="utf-8").read().split("\n")
            for s, t, block in sorted(ops, reverse=True): L[s:t + 1] = block.split("\n")
            open(f, "w", encoding="utf-8").write("\n".join(L))
        if labelmap:
            pat = re.compile(r"(\\(?:page|auto|name|c|C)?ref\{)(" + "|".join(sorted(map(re.escape, labelmap), key=len, reverse=True)) + r")(\})")
            for f in tex:
                s = open(f, encoding="utf-8").read(); t = pat.sub(lambda m: m.group(1) + labelmap[m.group(2)] + m.group(3), s)
                if t != s: open(f, "w", encoding="utf-8").write(t)

    # 2. PDF -> PNG
    for f in tex:
        L = open(f, encoding="utf-8").read().split("\n"); ch = False
        for i, l in enumerate(L):
            if l.lstrip().startswith("%"): continue
            n = png_code(l)
            if n != l:
                bericht["pdf_zu_png"] += 1; L[i] = n; ch = True
                for k in (i - 1, i - 2, i - 3):
                    if k >= 0 and L[k].startswith("% Vektor-PDF in Originalgröße"):
                        L[k] = L[k].replace("% Vektor-PDF in Originalgröße", "% PNG mit 600 dpi in Originalgröße")
        if ch and a.ausfuehren: open(f, "w", encoding="utf-8").write("\n".join(L))

    # 3. PNG-Dateien kopieren (nur Abbildungen mit Status freigegeben/überführt)
    erlaubt = set()
    for e in E:
        for m in re.finditer(r"abbildungen/[^}]+?\.(?:png|pdf)", e["latex"]): erlaubt.add(m.group(0).rsplit(".", 1)[0] + ".png")
    for p in sorted(set(re.findall(r"\\includegraphics(?:\[[^\]]*\])?\{author/content/(abbildungen/[^}]+\.png)\}", code_ohne_kommentar() if a.ausfuehren else png_code(alles)))):
        q = os.path.join(INV, p); z = os.path.join(buch, "author/content", p)
        if p not in erlaubt or not os.path.exists(q): continue
        if not os.path.exists(z): bericht["png_neu"].append(p)
        elif md5(z) != md5(q): bericht["png_aktualisiert"].append(p)
        else: continue
        if a.ausfuehren: os.makedirs(os.path.dirname(z), exist_ok=True); shutil.copy2(q, z)

    print(json.dumps(bericht, ensure_ascii=False, indent=1))
    print("\n%s: %d ersetzt, %d nicht zugeordnet, %d PDF->PNG, %d PNG neu, %d PNG aktualisiert" % (
        "AUSGEFÜHRT" if a.ausfuehren else "PROBELAUF (nichts geschrieben)", len(bericht["ersetzt"]), len(bericht["offen"]),
        bericht["pdf_zu_png"], len(bericht["png_neu"]), len(bericht["png_aktualisiert"])))


if __name__ == "__main__":
    main()
