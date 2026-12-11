/**
 * Abstimmung der Abbildungsinventur (6. Auflage)
 *
 * Web-App zur Google-Tabelle „Abbildungsinventur 6. Auflage – Status“.
 *   GET   liefert Status und Kommentare aller Abbildungen als JSON (für index.html)
 *   POST  setzt Status, hängt einen Kommentar an und vermerkt Name und Datum (mit Passwort)
 *   Zeit-Trigger (alle 5 Minuten): legt Zeilen für neue Abbildungen an („neue_zeilen“ in rueckmeldungen.json)
 *   und übernimmt die Rückmeldungen der Revisionen aus dem Repository
 *   (werkzeug/abstimmung/rueckmeldungen.json) – Status, Kommentar, „Geändert von: Claude“ – und verschickt
 *   die Benachrichtigung per Mail, wenn eine Abbildung auf „zur Prüfung“ oder „Nächste Version“ gesetzt wurde
 *   (gesammelt: eine Mail, sobald 15 Minuten lang nichts Neues dazugekommen ist).
 *
 * Einrichtung (einmalig, Anleitung auch im README des Repositorys):
 *   1. In der Tabelle: Erweiterungen → Apps Script, diesen Code einfügen, PASSWORT und MAIL_AN unten
 *      eintragen, speichern.
 *   2. Funktion „einrichten“ auswählen und ausführen (legt Auswahlliste, Format, das Blatt „Hinweise“ und den
 *      Zeit-Trigger an und merkt sich Passwort und Mailempfänger in den Skripteigenschaften). Mit „testmail“
 *      lässt sich die Benachrichtigung prüfen, „mailJetztSenden“ schickt anstehende Meldungen sofort.
 *   3. Bereitstellen → Neue Bereitstellung → Typ „Web-App“, Ausführen als „Ich“, Zugriff „Jeder“.
 *   4. Die Web-App-URL in werkzeug/abstimmung.json des Repositorys eintragen.
 * Nach Änderungen am Code: Bereitstellen → Bereitstellungen verwalten → Bearbeiten → Version „Neue Version“
 * (so bleibt die URL gleich). Passwort und Mailempfänger müssen dafür nicht erneut eingetragen werden: Steht
 * unten 'bitte-aendern' bzw. '', gilt das zuletzt mit „einrichten“ gespeicherte.
 */

const PASSWORT = 'bitte-aendern';
// Benachrichtigung bei neuer Fassung („zur Prüfung“, „Nächste Version“): Empfänger, mehrere durch Komma oder Semikolon.
// Leer lassen = keine Mails. Wird mit „einrichten“ gespeichert; zum Abschalten MAIL_AUS = true setzen und einrichten.
const MAIL_AN = '';
const MAIL_AUS = false;
const MAIL_STATUS = ['zur Prüfung', 'Nächste Version'];
const MAIL_RUHE_MIN = 15;                 // Minuten ohne neue Fassung, bevor die gesammelte Mail rausgeht
const INVENTUR = 'https://scotandmillfield-spec.github.io/Planung_Reporting_6/';
const RUECKMELDUNGEN = 'https://raw.githubusercontent.com/scotandmillfield-spec/Planung_Reporting_6/main/werkzeug/abstimmung/rueckmeldungen.json';
const BLATT = 'Status';
const STATUSWERTE = ['offen', 'zur Prüfung', 'Revision', 'Nächste Version', 'Klärung nötig', 'freigegeben',
                     'Overleaf überführt', 'entfällt'];
// frühere Statuswerte → neue (einrichten() stellt vorhandene Zeilen um)
const UMSTELLUNG = { 'in Arbeit': 'offen', 'Änderung nötig': 'Revision' };
const SP = { schluessel: 1, status: 6, kommentare: 7, von: 8, am: 9 };   // Spalten, 1-basiert
const ZONE = 'Europe/Berlin';
const LAUFZEIT_MS = 240000;              // Zeilenanlage je Lauf höchstens 4 Minuten (Grenze 6 Minuten)

/* ---------------- Web-App ---------------- */

function doGet() {
  return antwort_({ ok: true, stand: Utilities.formatDate(new Date(), ZONE, 'dd.MM.yyyy HH:mm'), eintraege: alleLesen_() });
}

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return antwort_({ ok: false, fehler: 'Ungültige Anfrage' });
  }
  if (String(d.passwort || '') !== passwort_()) return antwort_({ ok: false, fehler: 'Passwort falsch' });
  if (d.aktion === 'pruefen') return antwort_({ ok: true });

  const autor = bereinigen_(d.autor).slice(0, 40);
  if (!autor) return antwort_({ ok: false, fehler: 'Name fehlt' });
  if (d.status && STATUSWERTE.indexOf(d.status) < 0) return antwort_({ ok: false, fehler: 'Unbekannter Status' });

  const sperre = LockService.getScriptLock();
  sperre.waitLock(20000);
  try {
    const blatt = blatt_();
    const n = blatt.getLastRow() - 1;
    const schluessel = n > 0 ? blatt.getRange(2, SP.schluessel, n, 1).getValues().map(z => String(z[0])) : [];
    const i = schluessel.indexOf(String(d.schluessel));
    if (i < 0) return antwort_({ ok: false, fehler: 'Abbildung nicht in der Tabelle' });
    const zeile = i + 2;
    const vorher = String(blatt.getRange(zeile, SP.status).getValue() || '');
    if (d.status) blatt.getRange(zeile, SP.status).setValue(d.status);
    const text = bereinigen_(d.kommentar).replace(/\s+/g, ' ').slice(0, 2000);
    if (d.status && d.status !== vorher) vormerken_(blatt, zeile, d.status, text, autor);
    if (text) {
      const zelle = blatt.getRange(zeile, SP.kommentare);
      const alt = String(zelle.getValue() || '');
      const neu = Utilities.formatDate(new Date(), ZONE, 'dd.MM.yyyy') + ' ' + autor + ': ' + text;
      zelle.setValue(alt ? alt + '\n' + neu : neu);
    }
    blatt.getRange(zeile, SP.von).setValue(autor);
    blatt.getRange(zeile, SP.am).setValue(new Date());
    SpreadsheetApp.flush();
    return antwort_({ ok: true, eintrag: zeileLesen_(blatt.getRange(zeile, 1, 1, SP.am).getValues()[0]) });
  } finally {
    sperre.releaseLock();
  }
}

/* ---------------- Direkte Bearbeitung in der Tabelle ---------------- */

// Einfacher Trigger: Wer Status oder Kommentar in der Tabelle selbst ändert, bekommt Datum (und, falls
// Google sie liefert, die Mail-Kennung) in „Geändert von/am“.
function onEdit(e) {
  if (!e || !e.range) return;
  const blatt = e.range.getSheet();
  if (blatt.getName() !== BLATT) return;
  const r0 = e.range.getRow(), r1 = e.range.getLastRow(), c0 = e.range.getColumn(), c1 = e.range.getLastColumn();
  if (r1 < 2 || c1 < SP.status || c0 > SP.kommentare) return;
  let wer = '';
  try { wer = (e.user && e.user.getEmail && e.user.getEmail()) || ''; } catch (err) { wer = ''; }
  for (let r = Math.max(2, r0); r <= r1; r++) {
    blatt.getRange(r, SP.am).setValue(new Date());
    if (wer) blatt.getRange(r, SP.von).setValue(wer.split('@')[0]);
  }
}

/* ---------------- Rückmeldungen der Revisionen ---------------- */

// Läuft per Zeit-Trigger. Claude legt nach jeder umgesetzten Revision einen Eintrag in
// werkzeug/abstimmung/rueckmeldungen.json ab; diese Funktion holt die Datei und trägt neue Einträge ein:
// Kommentar „TT.MM.JJJJ Claude: …“ anhängen, Status setzen (nur wenn er noch auf dem erwarteten Wert steht,
// damit eine zwischenzeitliche Änderung von Hand nicht überschrieben wird), „Geändert von/am“ vermerken.
function rueckmeldungenUebernehmen() {
  let antwort;
  try {
    antwort = UrlFetchApp.fetch(RUECKMELDUNGEN + '?t=' + Date.now(), { muteHttpExceptions: true });
  } catch (err) {
    return;                                              // GitHub nicht erreichbar: beim nächsten Lauf erneut
  }
  if (antwort.getResponseCode() !== 200) return;
  let liste;
  try {
    const daten = JSON.parse(antwort.getContentText());
    try { zeilenAnlegen_(daten.neue_zeilen || []); } catch (err) { console.error(err); }
    liste = daten.eintraege || [];
  } catch (err) {
    return;
  }
  const eigenschaften = PropertiesService.getScriptProperties();
  const erledigt = JSON.parse(eigenschaften.getProperty('rueckmeldungen_erledigt') || '[]');
  const ids = liste.map(r => r && r.id);
  const merken = () => eigenschaften.setProperty('rueckmeldungen_erledigt',      // nur Kennungen, die noch in der
    JSON.stringify(erledigt.filter(id => ids.indexOf(id) >= 0)));               // Datei stehen (hält sie klein)
  const neu = liste.filter(r => r && r.id && r.schluessel && erledigt.indexOf(r.id) < 0);
  if (!neu.length) {
    if (erledigt.some(id => ids.indexOf(id) < 0)) merken();
    return;
  }

  const sperre = LockService.getScriptLock();
  if (!sperre.tryLock(20000)) return;
  try {
    const blatt = blatt_();
    const n = blatt.getLastRow() - 1;
    const schluessel = n > 0 ? blatt.getRange(2, SP.schluessel, n, 1).getValues().map(z => String(z[0])) : [];
    const heute = Utilities.formatDate(new Date(), ZONE, 'dd.MM.yyyy');
    neu.forEach(r => {
      const i = schluessel.indexOf(String(r.schluessel));
      if (i >= 0) {
        const zeile = i + 2;
        const statusZelle = blatt.getRange(zeile, SP.status);
        const jetzt = String(statusZelle.getValue() || '');
        let text = bereinigen_(r.kommentar).replace(/\s+/g, ' ').slice(0, 2000);
        if (r.status && STATUSWERTE.indexOf(r.status) >= 0) {
          if (!r.von || jetzt === r.von) {
            statusZelle.setValue(r.status);
            if (r.status !== jetzt) vormerken_(blatt, zeile, r.status, text, 'Claude');
          } else text += ' (Status nicht geändert, stand auf „' + jetzt + '“)';
        }
        if (text) {
          const zelle = blatt.getRange(zeile, SP.kommentare);
          const alt = String(zelle.getValue() || '');
          const zeileNeu = heute + ' Claude: ' + text;
          zelle.setValue(alt ? alt + '\n' + zeileNeu : zeileNeu);
        }
        blatt.getRange(zeile, SP.von).setValue('Claude');
        blatt.getRange(zeile, SP.am).setValue(new Date());
        erledigt.push(r.id);            // nur wenn die Zeile existiert – sonst beim nächsten Lauf erneut
      }
    });
    SpreadsheetApp.flush();
  } finally {
    sperre.releaseLock();
    merken();                           // auch nach einem Fehler: Erledigtes nicht doppelt eintragen
  }
}

// Neue Abbildungen (z. B. 3.9.8.a): Zeile anlegen, wenn der Schlüssel noch fehlt – hinter der Zeile „nach“
// (sonst am Ende); Format und Auswahlliste kommen von der Zeile darüber. Wiederholt unschädlich.
// Schlüssel einmal lesen, Zeilen der Reihe nach einfügen; nach LAUFZEIT_MS abbrechen, der Rest folgt beim nächsten
// Lauf (Grenze für ein Skript: 6 Minuten). Fehlt die Zeile „nach“ (noch) in der Tabelle, kommt die neue ans Ende.
function zeilenAnlegen_(liste) {
  if (!liste.length) return;
  const start = Date.now();
  const sperre = LockService.getScriptLock();
  if (!sperre.tryLock(20000)) return;
  let angelegt = 0;
  try {
    const blatt = blatt_();
    const heute = Utilities.formatDate(new Date(), ZONE, 'dd.MM.yyyy');
    const n = blatt.getLastRow() - 1;
    const schluessel = n > 0 ? blatt.getRange(2, SP.schluessel, n, 1).getValues().map(z => String(z[0])) : [];
    for (const r of liste) {
      if (Date.now() - start > LAUFZEIT_MS) break;
      if (!r || !r.schluessel || schluessel.indexOf(String(r.schluessel)) >= 0) continue;
      const i = r.nach ? schluessel.indexOf(String(r.nach)) : -1;
      const nach = i >= 0 ? i + 2 : schluessel.length + 1;         // Zeilennummer der Vorgängerzeile
      blatt.insertRowAfter(nach);
      const zeile = nach + 1;
      schluessel.splice(zeile - 2, 0, String(r.schluessel));
      const status = STATUSWERTE.indexOf(r.status) >= 0 ? r.status : 'offen';
      const text = bereinigen_(r.kommentar).replace(/\s+/g, ' ').slice(0, 2000);
      const kapitel = /^\d+$/.test(String(r.kapitel)) ? Number(r.kapitel) : bereinigen_(r.kapitel);
      blatt.getRange(zeile, 1, 1, SP.am).setValues([[String(r.schluessel), kapitel, bereinigen_(r.abbildung),
        bereinigen_(r.titel), bereinigen_(r.art), status, text ? heute + ' Claude: ' + text : '', 'Claude', new Date()]]);
      vormerken_(blatt, zeile, status, text, 'Claude');
      angelegt++;
    }
    SpreadsheetApp.flush();
  } finally {
    sperre.releaseLock();
    if (angelegt) console.log('Neue Zeilen angelegt: ' + angelegt);
  }
}

// Zeit-Trigger alle 5 Minuten: erst Rückmeldungen übernehmen, dann gesammelte Benachrichtigung verschicken
function regelmaessig() {
  try { rueckmeldungenUebernehmen(); } catch (err) { console.error(err); }
  try { benachrichtigen_(false); } catch (err) { console.error(err); }
}

function automatikEinrichten_() {
  ScriptApp.getProjectTriggers()
    .filter(t => ['rueckmeldungenUebernehmen', 'regelmaessig'].indexOf(t.getHandlerFunction()) >= 0)
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('regelmaessig').timeBased().everyMinutes(5).create();
}

/* ---------------- Benachrichtigung per Mail ---------------- */

// Empfängerliste: Komma oder Semikolon als Trenner, Leerzeichen egal
function mailListe_(s) {
  return String(s || '').split(/[;,]/).map(x => x.trim()).filter(Boolean).join(',');
}

function mailAn_() {
  if (MAIL_AUS) return '';
  return mailListe_(MAIL_AN || PropertiesService.getScriptProperties().getProperty('MAIL_AN'));
}

// Neue Fassung in die Warteschlange (Skripteigenschaft) legen; je Abbildung zählt der letzte Stand.
function vormerken_(blatt, zeile, status, text, wer) {
  if (MAIL_STATUS.indexOf(status) < 0 || !mailAn_()) return;
  try {                                 // die Benachrichtigung darf das Speichern nie verhindern
    const kopf = blatt.getRange(1, 1, 1, blatt.getLastColumn()).getValues()[0].map(String);
    const werte = blatt.getRange(zeile, 1, 1, blatt.getLastColumn()).getValues()[0];
    const feld = name => { const i = kopf.indexOf(name); return i >= 0 ? String(werte[i] || '') : ''; };
    const eigenschaften = PropertiesService.getScriptProperties();
    const liste = JSON.parse(eigenschaften.getProperty('mail_warteschlange') || '[]')
      .filter(x => x.schluessel !== String(werte[SP.schluessel - 1]));
    liste.push({ schluessel: String(werte[SP.schluessel - 1]), abbildung: feld('Abbildung'),
                 titel: feld('Titel').slice(0, 90), status: status, text: String(text || '').slice(0, 200), wer: wer,
                 zeit: Date.now() });
    // Eine Skripteigenschaft fasst höchstens 9 KB (Bytes, Umlaute zählen doppelt): Älteste Einträge fallen
    // heraus und zählen in der Mail nur noch als „weitere Abbildungen“.
    let weitere = Number(eigenschaften.getProperty('mail_weitere') || 0);
    while (liste.length > 1 && Utilities.newBlob(JSON.stringify(liste)).getBytes().length > 8000) {
      liste.shift();
      weitere++;
    }
    eigenschaften.setProperty('mail_warteschlange', JSON.stringify(liste));
    eigenschaften.setProperty('mail_weitere', String(weitere));
  } catch (err) {
    console.error(err);
  }
}

// Gesammelte Mail verschicken, sobald MAIL_RUHE_MIN Minuten lang nichts Neues dazugekommen ist (sofort = true: gleich).
function benachrichtigen_(sofort) {
  const an = mailAn_();
  const eigenschaften = PropertiesService.getScriptProperties();
  const liste = JSON.parse(eigenschaften.getProperty('mail_warteschlange') || '[]');
  if (!liste.length) return;
  if (!an) { eigenschaften.deleteProperty('mail_warteschlange'); eigenschaften.deleteProperty('mail_weitere'); return; }
  const juengste = Math.max.apply(null, liste.map(x => x.zeit || 0));
  if (!sofort && Date.now() - juengste < MAIL_RUHE_MIN * 60000) return;
  if (MailApp.getRemainingDailyQuota() < 1) return;

  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  liste.sort((a, b) => String(a.abbildung).localeCompare(String(b.abbildung), 'de', { numeric: true }));
  const weitere = Number(eigenschaften.getProperty('mail_weitere') || 0);
  const betreff = liste.length + weitere === 1
    ? `${liste[0].abbildung || liste[0].schluessel}: ${liste[0].status === 'Nächste Version' ? 'überarbeitete' : 'neue'} Fassung zur Durchsicht`
    : `${liste.length + weitere} Abbildungen zur Durchsicht`;
  const zeilenText = liste.map(x => `- ${x.abbildung || x.schluessel} ${x.titel} – ${x.status}` +
    (x.text ? `\n  ${x.wer}: ${x.text}` : '') + `\n  ${INVENTUR}#${x.schluessel}`);
  const zeilenHtml = liste.map(x => `<li style="margin:0 0 10px"><a href="${INVENTUR}#${encodeURIComponent(x.schluessel)}">` +
    `<b>${esc(x.abbildung || x.schluessel)}</b> ${esc(x.titel)}</a> – ${esc(x.status)}` +
    (x.text ? `<br><span style="color:#5A5F64">${esc(x.wer)}: ${esc(x.text)}</span>` : '') + '</li>');
  const mehr = weitere ? `Dazu ${weitere} weitere Abbildungen – alle in der Inventur.` : '';
  const fuss = 'Durchsicht und Kommentare in der Inventur (Bearbeiten) oder in der Tabelle. ' +
    'Änderungswünsche als Kommentar schreiben und den Status auf „Revision“ setzen.';
  MailApp.sendEmail({
    to: an,
    subject: '[Abbildungsinventur 6. Auflage] ' + betreff,
    name: 'Abbildungsinventur 6. Auflage',
    body: 'Neue Fassungen in der Abbildungsinventur:\n\n' + zeilenText.join('\n\n') + (mehr ? '\n\n' + mehr : '') + '\n\n' + fuss + '\n' + INVENTUR,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1A1A1A">' +
      '<p>Neue Fassungen in der <a href="' + INVENTUR + '">Abbildungsinventur der 6. Auflage</a>:</p>' +
      '<ul style="padding-left:18px">' + zeilenHtml.join('') + '</ul>' + (mehr ? '<p>' + esc(mehr) + '</p>' : '') +
      '<p style="color:#5A5F64;font-size:13px">' + esc(fuss) + '</p></div>',
  });
  eigenschaften.deleteProperty('mail_warteschlange');
  eigenschaften.deleteProperty('mail_weitere');
}

// Gesammelte Benachrichtigung sofort schicken, ohne die Ruhezeit abzuwarten (Funktion auswählen und ausführen).
function mailJetztSenden() {
  rueckmeldungenUebernehmen();
  benachrichtigen_(true);
}

// Zum Ausprobieren: schickt eine Beispielmail an MAIL_AN (Funktion auswählen und ausführen).
function testmail() {
  const an = mailAn_();
  if (!an) throw new Error('MAIL_AN ist leer – Empfänger oben eintragen und „einrichten“ ausführen.');
  MailApp.sendEmail({ to: an, subject: '[Abbildungsinventur 6. Auflage] Test der Benachrichtigung',
    name: 'Abbildungsinventur 6. Auflage',
    body: 'Die Benachrichtigung ist eingerichtet. Neue Fassungen kommen gesammelt, sobald ' + MAIL_RUHE_MIN +
          ' Minuten lang nichts Neues dazugekommen ist.\n' + INVENTUR });
}

/* ---------------- Einrichtung ---------------- */

function einrichten() {
  if (PASSWORT !== 'bitte-aendern') PropertiesService.getScriptProperties().setProperty('PASSWORT', PASSWORT);
  if (MAIL_AN) PropertiesService.getScriptProperties().setProperty('MAIL_AN', mailListe_(MAIL_AN));
  const ss = SpreadsheetApp.getActive();
  const blatt = blatt_();
  if (blatt.getName() !== BLATT) blatt.setName(BLATT);
  const n = Math.max(1, blatt.getLastRow() - 1);

  // frühere Statuswerte umstellen, bevor die Auswahlliste sie sperrt
  const stWerte = blatt.getRange(2, SP.status, n, 1).getValues();
  let umgestellt = false;
  stWerte.forEach(z => { const neu = UMSTELLUNG[String(z[0]).trim()]; if (neu) { z[0] = neu; umgestellt = true; } });
  if (umgestellt) blatt.getRange(2, SP.status, n, 1).setValues(stWerte);

  blatt.setFrozenRows(1);
  blatt.setFrozenColumns(3);
  blatt.getRange(1, 1, n + 1, SP.am).setFontFamily('Arial').setVerticalAlignment('top');
  blatt.getRange(1, 1, 1, SP.am).setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#3A3F44');
  [100, 70, 130, 420, 130, 130, 440, 110, 100].forEach((b, i) => blatt.setColumnWidth(i + 1, b));
  blatt.getRange(2, 4, n, 1).setWrap(true);
  blatt.getRange(2, SP.kommentare, n, 1).setNumberFormat('@').setWrap(true);
  blatt.getRange(2, SP.von, n, 1).setNumberFormat('@');
  blatt.getRange(2, SP.am, n, 1).setNumberFormat('dd.MM.yyyy');

  const statusBereich = blatt.getRange(2, SP.status, n, 1);
  statusBereich.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUSWERTE, true).setAllowInvalid(false).build());
  const regel = (text, farbe) => SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo(text).setFontColor(farbe).setBold(true).setRanges([statusBereich]).build();
  blatt.setConditionalFormatRules([
    regel('freigegeben', '#00806B'), regel('Overleaf überführt', '#00806B'), regel('Revision', '#C62828'),
    regel('Klärung nötig', '#C62828')]);
  if (!blatt.getFilter()) blatt.getRange(1, 1, n + 1, SP.am).createFilter();

  hinweiseAnlegen_(ss);
  automatikEinrichten_();
  regelmaessig();
}

function hinweiseAnlegen_(ss) {
  let h = ss.getSheetByName('Hinweise');
  if (!h) h = ss.insertSheet('Hinweise');
  h.clear();
  const zeilen = [
    ['Statuswerte', ''],
    ['offen', 'noch nicht bearbeitet (dran: Claude)'],
    ['zur Prüfung', 'neue Fassung liegt vor und wartet auf Durchsicht (dran: Durchsicht)'],
    ['Revision', 'Änderungswunsch steht im Kommentar und wird in die nächste Fassung eingearbeitet (dran: Claude)'],
    ['Nächste Version', 'überarbeitete Fassung nach einer Revision liegt vor und wartet auf Durchsicht (dran: Durchsicht)'],
    ['Klärung nötig', 'inhaltliche Frage offen: Antwort als Kommentar, dann Status wieder auf „Revision“ (dran: Autor)'],
    ['freigegeben', 'fertig für das Manuskript, noch nicht im LaTeX-Dokument'],
    ['Overleaf überführt', 'produktiv im LaTeX-Dokument in Overleaf eingebunden – Endzustand'],
    ['entfällt', 'wird in der 6. Auflage nicht mehr verwendet'],
    ['', ''],
    ['Benachrichtigung', 'Wechselt eine Abbildung auf „zur Prüfung“ oder „Nächste Version“ (über die Inventur oder durch Claude), geht eine gesammelte Mail an die in Apps Script eingetragenen Empfänger – sobald 15 Minuten lang nichts Neues dazugekommen ist. Änderungen direkt in der Tabelle lösen keine Mail aus.'],
    ['', ''],
    ['Kommentare', 'je Hinweis eine neue Zeile in der Zelle, beginnend mit Datum und Kürzel, z. B. „06.10.2026 MD: Achsenbeschriftung kürzen“'],
    ['Schlüssel', 'verbindet die Zeile mit der Abbildung in der Inventur; nicht ändern'],
    ['Claude', 'Kommentare mit „Claude:“ melden eine umgesetzte Revision (Status dann „Nächste Version“). Weitere Wünsche als neuen Kommentar darunter schreiben und den Status wieder auf „Revision“ setzen'],
  ];
  h.getRange(1, 1, zeilen.length, 2).setValues(zeilen).setFontFamily('Arial').setVerticalAlignment('top');
  h.getRange('A1:A' + zeilen.length).setFontWeight('bold');
  h.getRange('B1:B' + zeilen.length).setWrap(true);
  h.setColumnWidth(1, 140);
  h.setColumnWidth(2, 620);
}

/* ---------------- Hilfsfunktionen ---------------- */

function passwort_() {
  return PropertiesService.getScriptProperties().getProperty('PASSWORT') || PASSWORT;
}

function blatt_() {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(BLATT) || ss.getSheets()[0];
}

function alleLesen_() {
  const blatt = blatt_();
  const n = blatt.getLastRow() - 1;
  const aus = {};
  if (n < 1) return aus;
  blatt.getRange(2, 1, n, SP.am).getValues().forEach(z => {
    if (z[SP.schluessel - 1]) aus[String(z[SP.schluessel - 1])] = zeileLesen_(z);
  });
  return aus;
}

function zeileLesen_(z) {
  const am = z[SP.am - 1];
  return {
    status: String(z[SP.status - 1] || ''),
    kommentare: String(z[SP.kommentare - 1] || ''),
    von: String(z[SP.von - 1] || ''),
    am: am instanceof Date ? Utilities.formatDate(am, ZONE, 'dd.MM.yyyy') : String(am || ''),
  };
}

// Text ohne führende Formelzeichen, damit nichts als Formel in die Tabelle gelangt
function bereinigen_(s) {
  return String(s == null ? '' : s).trim().replace(/^[=+\-@]+/, '').trim();
}

function antwort_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
