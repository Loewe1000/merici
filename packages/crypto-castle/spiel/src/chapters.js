// Kapitel, Module, Schritte und Finale als Daten, dazu Auswahl (Link ?k=…), Spielplan und Speichercode.
// Kein three.js, kein DOM: alles in node prüfbar (dev/system_test.mjs). 
//
// Schritt: id       Kennung für Tipps und Zeiten, wird nie neu vergeben
//          m        Modul im Kapitel
//          done     Schloss, das der Schritt öffnet ('frag:name' = Wappen genommen)
//          nach     was vorher offen sein muss. Freie Schlösser dazwischen werden übersprungen, die Kette dahinter bleibt.
//          art      'raum' Station im Raum | 'nah' Apparat mit Kamerafahrt | 'pult' Ergebnis eines Fundstücks einstellen (bei bl=aus frei)
//          min      geschätzte Minuten im Modus „üben“;  lernt  Lernblätter der Station (+2 min je Blatt im Modus „neu“);  blatt  Nummer des Fundstücks (inhalt/fund.js)
//   module.kann  [[Station, Satzteil], …] für „Das kannst du jetzt“: erscheint nur, wenn die Station gelöst ist. 'a|b' = eine davon genügt
//          frei     freiwillig: zählt nicht für das Wappen;  koppel  abgewählt öffnet das Schloss erst nach seinen Vorgängern
//
// Namen, Ziele und alle Texte stehen in src/inhalt/<gebiet>.js: SCHRITTE_… = { schloss: { name, ort, min, target, auftrag, ankunft, bereich, lern, leucht, teile, frage, tipps, danach, phasen } }, Felder in game/fuehrung.js.
// baue legt beides zusammen.
import { FUND } from './inhalt/fund.js';

export const FOLGE = ['cod', 'sym', 'asy'];
export const KAPITEL = {
  cod: { kz: 'c', area: 'turm', name: 'Codierung', ort: 'Burgturm', wappen: 'tribar', wname: 'Tribar', portal: 'p2', tor: 'tor_turm', weg: 8,
    module: {
      1: { name: 'Dualzahlen, Pixelbild, Lauflänge', pflicht: true, kann: [['iron|wood123', 'Zahlen dual schreiben und lesen'], ['kugeln', 'ein Bild als Bitfolge beschreiben und mit Lauflängen kürzen'], ['rolle', 'den Speicherbedarf zweier Darstellungen vergleichen']] },
      2: { name: 'ASCII und Hexadezimal', kann: [['orgel', 'Text als Folge von Bytes lesen'], ['tz', 'zwischen dezimal und hexadezimal umrechnen']] },
      3: { name: 'RGB-Farben', braucht: [2], kann: [['rgb', 'eine Farbe aus drei Byte mischen und ihren Hexcode lesen']] },
      4: { name: 'Huffman-Baum', kann: [['mobile', 'einen Huffman-Baum bauen und erklären, warum häufige Zeichen kurze Codes bekommen']] },
      5: { name: 'Fehler finden: Parität, Strichcode, Prüfziffern', braucht: [2], kann: [['schach', 'mit Paritätsbits einen gekippten Bitwert finden'], ['strich', 'einen Strichcode lesen'], ['strich|pruefrad', 'mit Prüfziffern Lese- und Tippfehler aufdecken']] },
      6: { name: 'Hammingcode, Zahlensysteme umrechnen', braucht: [2, 5], kann: [['ringe', 'mit dem Hammingcode einen gekippten Bitwert finden und berichtigen'], ['delta', 'eine Zahl in jedes der drei Zahlensysteme umrechnen']] } },
    steps: [
      { id: 't1', m: 1, done: 'iron', nach: [], art: 'nah', min: 5, lernt: ['lern_dual'] },
      { id: 'c1', m: 1, done: 'kugeln', nach: ['iron'], art: 'raum', min: 10, lernt: ['lern_lauf'] },
      { id: 'cR', m: 1, done: 'rolle', nach: ['kugeln'], art: 'pult', min: 9, blatt: 'F1' },
      { id: 't2', m: 1, done: 'wood123', nach: ['iron', 'kugeln', 'rolle'], art: 'nah', min: 4 },
      { id: 'c2', m: 2, done: 'orgel', nach: ['wood123'], art: 'nah', min: 6, lernt: ['lern_ascii'] },
      { id: 'c3', m: 4, done: 'mobile', nach: ['wood123', 'orgel'], art: 'raum', min: 12, lernt: ['anna_huffman'] },
      { id: 'c4', m: 5, done: 'schach', nach: ['kugeln', 'orgel', 'mobile'], art: 'raum', min: 10, lernt: ['lern_paritaet'] },
      { id: 'c7', m: 5, done: 'strich', nach: ['schach'], art: 'pult', min: 9, blatt: 'F2', lernt: ['lern_strich'] },
      { id: 'c5', m: 5, done: 'pruefrad', nach: ['strich'], art: 'nah', min: 8, lernt: ['ean_info'] },
      { id: 'c6', m: 6, done: 'ringe', nach: ['kugeln', 'pruefrad'], art: 'raum', min: 8, lernt: ['lern_hamming'] },
      { id: 't3', m: 2, done: 'tz', nach: ['wood123', 'orgel', 'mobile', 'schach', 'strich', 'pruefrad', 'ringe'], art: 'nah', min: 6, lernt: ['lern_hex'] },
      { id: 't4', m: 6, done: 'delta', nach: ['tz'], art: 'nah', min: 5 },
      { id: 't5', m: 3, done: 'rgb', nach: ['tz', 'delta'], art: 'nah', min: 7, lernt: ['lern_rgb'] },
      { id: 'cW', m: 1, done: 'frag:tribar', nach: 'alle', art: 'raum', min: 1 } ] },
  sym: { kz: 's', area: 'burghof', name: 'Symmetrische Verschlüsselung', ort: 'Burghof', wappen: 'eule', wname: 'Eulen', portal: 'p1', tor: 'tor_burghof', weg: 6,
    module: {
      1: { name: 'Transposition, Caesar, Schlüsselraum', pflicht: true, kann: [['gate894|regale', 'Transposition und Substitution unterscheiden'], ['well', 'einen Caesar-Text mit dem Schlüssel entschlüsseln'], ['strukto', 'ein Verfahren als Struktogramm beschreiben'], ['chest25|burgen', 'begründen, warum zu wenige Schlüssel unsicher sind']] },
      2: { name: 'Häufigkeitsanalyse', kann: [['owl', 'einen Geheimtext mit der Häufigkeitsanalyse lesen, ohne den Schlüssel zu kennen'], ['gutachten', 'Verfahren nach ihrer Sicherheit beurteilen']] },
      3: { name: 'Mehr Übung: Caesar-Schlüssel erschließen, Freimaurer-Schrift', kann: [['chain371', 'einen Caesar-Schlüssel aus einem bekannten Buchstabenpaar bestimmen'], ['chest2', 'eine Geheimschrift von einer Verschlüsselung mit Schlüssel unterscheiden']] },
      4: { name: 'Vigenère', braucht: [2], kann: [['chest517', 'mit dem Vigenère-Quadrat entschlüsseln und sagen, warum einfaches Zählen dort nicht hilft']] } },
    steps: [
      { id: 's1', m: 1, done: 'gate894', nach: [], art: 'raum', min: 8, lernt: ['skytale_info'] },
      { id: 's2', m: 1, done: 'well', nach: ['gate894'], art: 'raum', min: 10, lernt: ['lern_caesar'] },
      { id: 'sP', m: 1, done: 'strukto', nach: ['well'], art: 'nah', min: 8, lernt: ['lern_strukt'] },
      { id: 'b3', m: 3, done: 'chain371', nach: ['strukto'], art: 'nah', min: 6, koppel: true },
      { id: 's4', m: 1, done: 'chest25', nach: ['strukto', 'chain371'], art: 'nah', min: 6, lernt: ['lern_raum'] },
      { id: 'b5', m: 3, done: 'chest2', nach: ['chest25'], art: 'nah', min: 7 },
      { id: 's5', m: 1, done: 'regale', nach: ['chest25', 'chest2'], art: 'raum', min: 10, lernt: ['gw_spalten'] },
      { id: 's7', m: 1, done: 'burgen', nach: ['regale'], art: 'raum', min: 15, blatt: 'F3' },
      { id: 'b7', m: 2, done: 'bench', nach: ['burgen'], art: 'nah', min: 9, lernt: ['lern_haeuf'] },
      { id: 'b8', m: 2, done: 'owl', nach: ['bench'], art: 'nah', min: 12 },
      { id: 's10', m: 2, done: 'gutachten', nach: ['owl'], art: 'pult', min: 9, blatt: 'F4' },
      { id: 'b6', m: 4, done: 'chest517', nach: ['gutachten'], art: 'nah', min: 18, lernt: ['lern_vig'] },
      { id: 'sW', m: 1, done: 'frag:eule', nach: 'alle', art: 'raum', min: 1 } ] },
  asy: { kz: 'a', area: 'gruft', name: 'Asymmetrische Verschlüsselung', ort: 'Gruft', wappen: 'mond', wname: 'Mond', portal: 'p3', tor: 'tor_gruft', weg: 6,
    module: {
      1: { name: 'Schloss und Schlüssel, Hybridverfahren', pflicht: true, kann: [['ivy', 'erklären, was öffentlicher und privater Schlüssel tun'], ['gitter', 'ausrechnen, wie viele Schlüssel eine Gruppe braucht'], ['fracht', 'begründen, warum man große Nachrichten hybrid verschlüsselt']] },
      2: { name: 'Man-in-the-Middle, Zertifikat', kann: [['mitm', 'den Man-in-the-Middle-Angriff beschreiben'], ['cert', 'einen öffentlichen Schlüssel mit einem Zertifikat prüfen']] },
      3: { name: 'Hashwert und Signatur', braucht: [2], kann: [['altar', 'mit einem Hashwert erkennen, ob eine Nachricht verändert wurde'], ['sig', 'mit einer Signatur prüfen, von wem eine Nachricht stammt']] } },
    steps: [
      { id: 'g1', m: 1, done: 'ivy', nach: [], art: 'raum', min: 12, lernt: ['lern_symm', 'lern_asym'] },
      { id: 'a1', m: 1, done: 'gitter', nach: ['ivy'], art: 'pult', min: 7, blatt: 'F5' },
      { id: 'g2', m: 2, done: 'mitm', nach: ['ivy', 'gitter'], art: 'raum', min: 7, lernt: ['lern_mitm'] },
      { id: 'g3', m: 2, done: 'cert', nach: ['mitm'], art: 'raum', min: 7, lernt: ['lern_zert'] },
      { id: 'g5', m: 3, done: 'altar', nach: ['cert'], art: 'nah', min: 6, lernt: ['lern_hash'] },
      { id: 'g4', m: 3, done: 'sig', nach: ['cert', 'altar'], art: 'raum', min: 8, lernt: ['lern_sig'] },
      { id: 'g7', m: 1, done: 'fracht', nach: ['gitter', 'cert', 'sig', 'altar'], art: 'raum', min: 7, lernt: ['hybrid_info'] },
      { id: 'g6', m: 1, done: 'quiz', nach: ['ivy', 'sig', 'altar', 'fracht'], art: 'nah', min: 5 },
      { id: 'aW', m: 1, done: 'frag:mond', nach: 'alle', art: 'raum', min: 1 } ] },
};
// Finale: Portale der gewählten Kapitel, dann höchstens eine Uferstation je Kapitel, dann die Schatzkiste
export const FINALE = { area: 'hoehle', weg: 4,
  // in dieser Folge stehen die Bögen im Höhlengang
  portale: [
    { id: 'hp1', k: 'sym', done: 'p1', art: 'nah', min: 3 },
    { id: 'hp2', k: 'cod', done: 'p2', art: 'nah', min: 3 },
    { id: 'hp3', k: 'asy', done: 'p3', art: 'nah', min: 3 }],
  prahl: { id: 'hP', k: null, done: 'prahl', art: 'pult', min: 3, blatt: 'F6' },
  ufer: [
    { id: 'h3', k: 'cod', wenn: w => w.cod.includes(2), done: 'chestB', art: 'nah', min: 6 },
    { id: 'h2', k: 'cod', wenn: w => !w.cod.includes(2), done: 'chestA', art: 'nah', min: 6 },
    { id: 'h7', k: 'asy', wenn: () => true, done: 'kahn', art: 'raum', min: 6 }],
  ketten: { id: 'h10', k: null, done: 'ketten', art: 'raum', min: 8 },
  treasure: { id: 'h4', k: 'cod', done: 'treasure', art: 'nah', min: 8 } };
// Tafeln an den Ketten. passt: alle Werkzeuge, die fachlich gehen. Das Zählbrett liegt nur aus, wenn die Häufigkeitsanalyse dran war, sonst wäre Caesar doppelt lösbar.
export const TAFELN = [
  { id: 'caesar', k: 'sym', m: 1, passt: ['bund', 'zaehlbrett'], text: 'Alle Buchstaben um dieselbe Zahl verschoben. Die Zahl kennt keiner.' },
  { id: 'subst', k: 'sym', m: 2, passt: ['zaehlbrett'], text: 'Jeder Buchstabe hat sein eigenes Geheimzeichen. Es gibt rund 4 · 10²⁶ solche Tafeln. Der Brief war sehr lang.' },
  { id: 'schild', k: 'asy', m: 2, passt: ['schild'], text: 'Offenes Schnappschloss, am Bügel ein Schild: Bert.' },
  { id: 'hash', k: 'asy', m: 3, passt: ['muehle'], text: 'Der Brief kam mit seinem Hashwert. Ein Siegel hielt man für übertrieben.' },
  { id: 'skytale', k: 'sym', m: 1, passt: ['staebe'], text: 'Kein Buchstabe ersetzt, nur der Platz getauscht. Das Band lief um einen Stab.' },
  { id: 'riegel', k: 'asy', m: 1, passt: ['wachs'], text: 'Riegelschloss, sehr stark. Der zweite Schlüssel fuhr offen mit.' },
  { id: 'zeichen', k: 'sym', m: 3, passt: ['zeichentafel', 'zaehlbrett'], text: 'Alle Briefe der Loge benutzen dieselbe Zeichentafel. Einen Schlüssel gibt es nicht.' },
  { id: 'zera', k: 'asy', m: 2, passt: ['ausweis'], text: 'Zera siegelte für jeden, der freundlich fragte.' }];
export const WERKZEUGE = { bund: 'Schlüsselbund mit 25 Schlüsseln', zaehlbrett: 'Zählbrett für Häufigkeiten', schild: 'zweites Namensschild und eigenes Schloss', muehle: 'Hash-Mühle', staebe: 'Bündel verschieden dicker Stäbe', wachs: 'Wachs für einen Abdruck', zeichentafel: 'abgeschriebene Zeichentafel', ausweis: 'falscher Ausweis', brecheisen: 'Brecheisen' };
// → { tafeln: höchstens vier, werkzeuge: je Tafel eins und ein Irrläufer aus den gewählten Themen, sonst das Brecheisen } oder null, wenn weniger als drei Tafeln möglich sind
export function kettenFuer(w) {
  const tafeln = TAFELN.filter(t => w[t.k].includes(t.m)).slice(0, 4); if (tafeln.length < 3) return null;
  const werkzeuge = tafeln.map(t => t.passt[0]), mehr = TAFELN.filter(t => w[t.k].includes(t.m)).flatMap(t => t.passt).filter(z => !werkzeuge.includes(z) && !tafeln.some(t => t.passt.includes(z))); return { tafeln, werkzeuge: [...werkzeuge, mehr[0] || 'brecheisen'] };
}
// Fassung eines Fundstücks, die zur Auswahl passt (werkstatt/fund/bauen.sh): F3 ohne Geheimzeichen (b), ohne Häufigkeitsanalyse (c), ohne beides (d). F6 nur mit den Wappen der gewählten Bereiche (F6c, F6cs …)
export const blattFuer = (nr, w) => {
  if (nr === 'F3') return nr + ['', 'b', 'c', 'd'][(w.sym.includes(3) ? 0 : 1) + (w.sym.includes(2) ? 0 : 2)];
  if (nr === 'F6') { const da = ['cod', 'sym', 'asy'].filter(k => w[k].length); return da.length % 3 ? nr + da.map(k => KAPITEL[k].kz).join('') : nr; }
  return nr;
};
export const VORLAGEN = [
  { id: 'beides', name: 'Codierung + Verschlüsselung', code: 'c1235-s12-a123-f2', text: 'Alle drei Kapitel und das Finale in der Höhle.' },
  { id: 'krypto', name: 'Nur Verschlüsselung', code: 's12-a123-f2', text: 'Symmetrisch und asymmetrisch, mit Finale.' },
  { id: 'grund', name: 'Codierung und Caesar', code: 'c123-s12', text: 'Der Einstieg: Zeichen, Farben und einfache Verschlüsselung.' },
  { id: 'grundplus', name: 'Codierung ganz und Caesar', code: 'c123456-s12', text: 'Mit Huffman, Prüfziffern und Hammingcode.' },
  { id: 'code', name: 'Nur Codierung', code: 'c12345', text: 'Der Burgturm: Bits, Zeichen, Farben, Fehler finden.' },
  { id: 'sym', name: 'Nur symmetrisch', code: 's12', text: 'Burghof und Gewölbe: von Caesar bis zur Häufigkeitsanalyse.' },
  { id: 'asy', name: 'Nur asymmetrisch', code: 'a123', text: 'Die Gruft: Schlüsselpaare, Zertifikat, Signatur.' },
  { id: 'alles', name: 'Alles', code: 'c123456-s1234-a123-f2', text: 'Jedes Modul, auch die Vertiefungen.' }];

// Teile eines Links, die es nicht gibt ('x12', 's9', 'f3'). Leer = alles verstanden
const TEILER = /[-_,;.+\s]+/, teile = txt => String(txt || '').toLowerCase().split(TEILER).filter(Boolean);
export const unbekannt = txt => teile(txt).filter(t => !(/^f[0-2]?$/.test(t) || /^g[csa]+$/.test(t) || /^[csa]\d*$/.test(t) && [...t.slice(1)].every(n => KAPITEL[kapVon(t[0])].module[n])));
// ---- Auswahl: 'c12-s1-a123-f2' ↔ { cod: [1,2], sym: [1], asy: [1,2,3], f: 2, g: [] }.  f: 0 ohne, 1 kurz, 2 ganz.  g: Kapitel, deren Wappen schon da ist ('cs' oder als Teil '-gcs')
const kapVon = z => FOLGE.find(k => KAPITEL[k].kz === z);
export function leseWahl(txt, geschenkt = '') {
  const w = { cod: [], sym: [], asy: [], f: 0, g: [] }; let g = String(geschenkt || '').toLowerCase();
  const setze = (k, ns) => { const M = KAPITEL[k].module, s = new Set(ns.filter(n => M[n])); for (const n in M) if (M[n].pflicht) s.add(+n); for (let i = 0; i < 6; i++) for (const n of [...s]) for (const b of M[n].braucht || []) s.add(b); w[k] = [...s].sort((a, b) => a - b); };
  for (const t of teile(txt)) {
    if (/^f[0-2]?$/.test(t)) w.f = +(t[1] ?? 2); else if (/^g[csa]+$/.test(t)) g += t.slice(1); else if (/^[csa]\d*$/.test(t)) setze(kapVon(t[0]), [...t.slice(1)].map(Number)); }
  if (w.f) for (const k of FOLGE) if (g.includes(KAPITEL[k].kz)) { if (!w[k].length) setze(k, []); w.g.push(k); } // ohne Finale ist ein geschenktes Wappen sinnlos
  return FOLGE.some(k => w[k].length) ? w : null;
}
export const wahlCode = w => FOLGE.filter(k => w[k].length).map(k => KAPITEL[k].kz + w[k].join('')).concat(w.f ? 'f' + w.f : []).join('-');
export const geschenkCode = w => w.g.map(k => KAPITEL[k].kz).join('');
export const wahlKennung = w => wahlCode(w) + (w.g.length ? '-g' + geschenkCode(w) : ''); // eindeutig, für den Spielstand; leseWahl versteht sie
// Link zum Spiel: nur Abweichungen vom Üblichen stehen darin. n: Set der Kapitel, die neu sind (alle anderen werden nur geübt)
export function wahlLink(w, { bl = 'qr', b = '', t = '', l = false, n, konto = '' } = {}) { const p = [...(konto ? [['konto', konto]] : []), ['k', wahlCode(w)]]; if (w.g.length) p.push(['g', geschenkCode(w)]); if (bl !== 'qr') p.push(['bl', bl]); if (b) p.push(['b', b]); if (t) p.push(['t', t]); if (l) p.push(['l', '1']); if (n && (konto || FOLGE.some(k => w[k].length && !w.g.includes(k) && !n.has(k)))) p.push(['n', FOLGE.filter(k => n.has(k)).map(k => KAPITEL[k].kz).join('') || '0']); return '?' + p.map(([k, v]) => k + '=' + encodeURIComponent(v).replace(/%2F/g, '/').replace(/%3A/g, ':')).join('&'); }

// Alles, was im Link steht. n: Set der Kapitel, die neu gelernt werden (fehlt n=: alle; n=cs: nur diese; n=0: keins). t: Sekunden bis Tipp 1 oder 0. l: Lauscher (nur mit l=1). b: Ordner des Spiels im Netz. blatt: 'qr' zeigt Adresse und QR-Code, 'druck' „liegt gedruckt bei deiner Lehrkraft“, 'aus' öffnet die Pulte.
// Auf dem eigenen Rechner (localhost, file) gibt es ohne b= nie einen QR-Code, den ein Handy ohnehin nicht öffnen könnte.
export function leseLink(ort) {
  const u = new URL(ort), q = new URLSearchParams([...u.searchParams].map(([k, v]) => [k.toLowerCase(), v])), lokal = u.protocol === 'file:' || /^(localhost|127\.[\d.]+|\[?::1\]?|.*\.local)$/.test(u.hostname), zahlT = parseInt(q.get('t'), 10); let b = '';
  const nn = q.has('n') ? String(q.get('n')).toLowerCase() : 'csa';
  try { const r = q.get('b') && new URL(/^https?:/.test(q.get('b')) ? q.get('b') : 'https://' + q.get('b')); if (r && /^https?:$/.test(r.protocol)) b = r.href.replace(/[?#].*$/, '').replace(/\/?$/, '/').replace(/blaetter\/$/, ''); /* bis Fassung 5 zeigte b auf den Ordner der Blätter */ } catch (e) { /* unbrauchbare Adresse */ }
  const blo = (q.get('bl') || '').trim().toLowerCase(), bl = ['qr', 'druck', 'aus'].includes(blo) ? blo : 'qr', blatt = bl === 'qr' && !b && lokal ? 'druck' : bl;
  return { w: leseWahl(q.get('k'), q.get('g')), fehler: unbekannt(q.get('k')), bl, b, blatt, basis: b || new URL('.', u.href.replace(/[?#].*$/, '')).href, lokal, hier: lokal && !/\.local$/.test(u.hostname), t: zahlT >= 5 && zahlT <= 1800 ? zahlT : 0, l: q.get('l') === '1', n: new Set(FOLGE.filter(k => nn.includes(KAPITEL[k].kz))), konto: q.get('konto') || '' };
}
// Adresse eines Fundstücks (nr 'F1' … 'F6') oder '' wenn es keine Datei hat
export const fundZu = nr => Object.values(FUND).find(f => f.nr === nr) || null;
export const blattUrl = (L, nr) => { const p = fundZu(nr)?.pdf?.(L); return p ? new URL(p, L.basis).href : ''; };
export const blattSatz = L => (L.blatt === 'aus' ? '' : L.blatt === 'druck' ? 'Fülle es auf Papier aus. Ein kariertes Blatt genügt.' : 'Scanne den Code mit dem iPad und schreib darauf. Oder rechne auf Papier.');

// ---- Aus der Auswahl wird das Spiel. opt: blatt 'qr' | 'druck' | 'aus', schritte = Texte aus src/inhalt, n = Set der neuen Kapitel (Vorgabe: alle, wie im Link)
const FELDER = ['ort', 'auftrag', 'ankunft', 'bereich', 'lern', 'leucht', 'teile', 'frage', 'tipps', 'danach', 'phasen'];
export function baue(w, { blatt = 'druck', schritte = {}, n: neue = new Set(FOLGE) } = {}) {
  const frei = new Set(), weg = new Set(), koppel = {}, plan = [], quests = {}, klammern = {}, bekannt = {};
  const vor = s => (Array.isArray(s.nach) ? s.nach : []);
  // Minuten: „neu“ kostet je Lernblatt 2 mehr, minUeben gilt, wenn beim Üben Stufen entfallen. Welche Blätter eine Station hat, sagt schritte (lern, phasen[].lern), sonst lernt
  const minuten = (s, n, k) => { const l = [n.lern, ...(n.phasen || []).map(p => p.lern)].filter(Boolean), b = l.length ? l : s.lernt || []; return (k && !neue.has(k) && n.minUeben || n.min || s.min) + (k && neue.has(k) && !w.g.includes(k) ? b.length * 2 : 0); };
  const voll = (s, k = s.k) => { const n = schritte[s.done] || {}, auftrag = n.auftrag || n.phasen?.[0].auftrag, l = n.tipps || n.phasen?.[0].tipps || n.teile?.find(t => t.tipps)?.tipps;
    return { ...s, ...Object.fromEntries(FELDER.filter(f => n[f] !== undefined).map(f => [f, n[f]])), id: s.id, done: [s.done], name: n.name || s.done, min: minuten(s, n, k), auftrag, target: n.target, tipps: l, kapitel: k || 'finale' }; };
  const kette = (d, seen = new Set()) => { if (seen.has(d)) return []; seen.add(d); return frei.has(d) ? vor(bekannt[d] || {}).flatMap(x => kette(x, seen)) : [d]; }; // freie Schlösser überspringen
  const ordne = (steps, offen) => { const rest = [...steps], out = [], da = new Set(offen); while (rest.length) { let i = rest.findIndex(s => s.nach.every(d => da.has(d))); if (i < 0) i = 0; /* Test meldet das */ const [s] = rest.splice(i, 1); out.push(s); s.done.forEach(d => da.add(d)); } return out; };
  for (const k of FOLGE) for (const s of KAPITEL[k].steps) bekannt[s.done] = s;
  const kap = FOLGE.filter(k => w[k].length), spiel = kap.filter(k => !w.g.includes(k)), n = kap.length;
  for (const k of FOLGE) { const K = KAPITEL[k]; if (!w[k].length) { K.steps.forEach(s => s.done.startsWith('frag:') || weg.add(s.done)); continue; }
    if (w.g.includes(k)) { K.steps.forEach(s => frei.add(s.done)); continue; }
    const akt = []; for (const s of K.steps) { const drin = w[k].includes(s.m); if (drin) plan.push(s.done); if (drin && !(s.art === 'pult' && blatt === 'aus')) akt.push(s); else frei.add(s.done); }
    const W = 'frag:' + K.wappen, pflicht = akt.filter(s => !s.frei && s.done !== W).map(s => s.done);
    for (const s of K.steps) if (s.koppel && frei.has(s.done)) { const v = [...new Set(kette(s.done))]; if (v.length) koppel[s.done] = v; }
    const steps = akt.map(s => ({ ...voll(s, k), nach: s.done === W ? pflicht : [...new Set(vor(s).flatMap(d => kette(d)))] }));
    quests[K.area] = { title: `${K.ort} – ${K.name}`, kapitel: k, steps: ordne(steps, frei) }; klammern[K.wappen] = quests[K.area].steps.filter(s => pflicht.includes(s.done[0])).map(s => ({ id: s.done[0], name: s.name })); }
  // Finale
  const F = FINALE, kisten = [...F.ufer, F.ketten, F.treasure]; let ketten = null;
  if (!w.f) { for (const k of FOLGE) weg.add(KAPITEL[k].portal); weg.add(F.prahl.done); kisten.forEach(s => weg.add(s.done)); }
  else {
    for (const k of FOLGE) if (!w[k].length) frei.add(KAPITEL[k].portal);
    // Portale der gewählten Kapitel nacheinander, dann das Pult, dann die Uferstationen nacheinander, zuletzt die Kiste. Freies wird übersprungen
    const st = [], T = F.portale.filter(s => w[s.k].length), wap = kap.map(k => 'frag:' + KAPITEL[k].wappen); T.forEach((s, i) => st.push({ ...voll(s, 'finale'), nach: [...wap, ...(i ? [T[i - 1].done] : [])] })); plan.push(...T.map(s => s.done), F.prahl.done);
    let vor1 = T.map(s => s.done); if (blatt !== 'aus') { st.push({ ...voll(F.prahl, 'finale'), min: Math.min(7, (schritte.prahl?.min || F.prahl.min) + 2 * n), nach: vor1 }); vor1 = [F.prahl.done]; } else frei.add(F.prahl.done);
    ketten = w.cod.includes(5) ? null : kettenFuer(w);
    const ufer = w.f === 2 ? F.ufer.filter(s => w[s.k].length && s.wenn(w)) : [], kiste = w.cod.includes(5) ? F.treasure : ketten ? F.ketten : null, soll = [...ufer, ...(kiste ? [kiste] : [])]; plan.push(...soll.map(s => s.done));
    for (const s of ufer) { st.push({ ...voll(s, 'finale'), nach: vor1 }); vor1 = [s.done]; } if (kiste) st.push({ ...voll(kiste, 'finale'), nach: vor1 });
    const an = new Set(st.flatMap(s => s.done)); for (const s of kisten) if (!an.has(s.done)) (['chestA', 'chestB'].includes(s.done) ? frei : weg).add(s.done); // in den Ufertruhen liegen Tabellen, sie stehen dann offen
    quests.hoehle = { title: 'Höhle im Burgfelsen – Finale', kapitel: 'finale', steps: st };
  }
  const steps = Object.values(quests).flatMap(q => q.steps), muss = steps.filter(s => !s.frei).flatMap(s => s.done), wappen = kap.map(k => KAPITEL[k].wappen), blattAus = blatt === 'aus';
  const blaetter = [...new Set(steps.map(s => s.blatt).filter(Boolean))].sort(); // Nummern der Fundstücke dieser Auswahl
  return { w, code: wahlCode(w), kennung: wahlKennung(w), kap, spiel, quests, steps, frei, weg, koppel, plan, klammern, ketten, wappen, neue: new Set(spiel.filter(k => neue.has(k))), geschenkt: w.g.map(k => KAPITEL[k].wappen), blatt, blattAus, blaetter, locks: steps.flatMap(s => s.done),
    min: steps.reduce((a, s) => a + s.min, 0) + spiel.reduce((a, k) => a + KAPITEL[k].weg, 0) + (w.f ? F.weg : 0),
    kisteDanach: !!w.f && !steps.some(s => s.done.includes('treasure')), // die Schatzkiste öffnet sich mit dem letzten Schritt
    fehlt: (f, hat) => (klammern[f] || []).filter(x => !hat(x.id)).map(x => x.name), // offene Klammern um ein Wappen
    fertig: hat => (w.f ? quests.hoehle.steps.flatMap(s => s.done) : muss).every(hat), alles: hat => muss.every(hat) };
}
// In welchem Bereich steht die Spielerin / der Spieler?
export function strandAt(x, y, z) {
  if (x < -50 && z > 29) return 'hoehle'; // sonst gelten die Mauern: Wer außen herumläuft, ist in keinem Bereich
  if (x < -12.5 && x > -46.5 && z > -26.5 && (z < 14.5 || (x < -26 && z < 30.5))) return 'burghof';
  if (x > 12.5 && z > -10.5 && z < 10.5 && (x < 36.5 || y < -1)) return 'gruft';
  if (z < -10.5 && ((x > -10.5 && x < 28.5 && z > -32.5) || Math.hypot(x, z + 42.5) < 10)) return 'turm';
  return null;
}
export const DOPPELSTUNDE = 70; // Minuten Spielzeit in einer Doppelstunde
const REST = 15; // für so wenige Minuten beginnt keine neue Doppelstunde, sie hängen an der vorigen
// Haltepunkte: neuer Block, sobald die Spielzeit überschritten wäre. Ein neues Kapitel beginnt neu, wenn weniger als 25 min übrig sind
export function plane(B, netto = DOPPELSTUNDE) { const out = []; let t = 1e9; for (const q of Object.values(B.quests)) q.steps.forEach((s, i) => { const m = s.min + (i ? 0 : q.kapitel === 'finale' ? FINALE.weg : KAPITEL[q.kapitel].weg); if (t + m > netto || (!i && netto - t < 25)) { out.push({ min: 0, steps: [] }); t = 0; } out.at(-1).steps.push(s.id); out.at(-1).min = t += m; });
  if (out.length > 1 && out.at(-1).min < REST) { const r = out.pop(), v = out.at(-1); v.steps.push(...r.steps); v.min += r.min; } return out; }
export const zeitText = min => { const r = Math.max(5, Math.round(min / 5) * 5); return r < 100 ? `etwa ${r} min` : `etwa ${String(Math.round(r / 30) / 2).replace('.', ',')} Stunden`; };

// ---- Speichercode: Fassung (5 Bit), Auswahl (20 Bit: 6 + 4 + 3 Module, 2 Finale, 3 geschenkt, 1 Blätter aus, 1 leer), je geplantem Schloss 1 Bit, 2 Prüfzeichen.
// Er hängt nur von der Auswahl ab. Die Anzeige zeigt keinen Code mehr, aber alte bleiben lesbar: Der Bitplan von Fassung 2 steht darum fest hier und kennt die später dazugekommenen Schritte nicht.
const PLAN2 = { cod: [['iron', 1], ['kugeln', 1], ['wood123', 1], ['orgel', 2], ['mobile', 4], ['tz', 2], ['delta', 6], ['rgb', 3], ['schach', 5], ['strich', 5], ['pruefrad', 5], ['ringe', 6], ['frag:tribar', 1]],
  sym: [['gate894', 1], ['well', 1], ['chain371', 3], ['chest25', 1], ['regale', 1], ['chest2', 3], ['burgen', 1], ['bench', 2], ['owl', 2], ['gutachten', 2], ['frag:eule', 1], ['chest517', 4]],
  asy: [['ivy', 1], ['gitter', 1], ['mitm', 2], ['cert', 2], ['altar', 3], ['sig', 3], ['fracht', 1], ['quiz', 1], ['frag:mond', 1]] };
export function plan2(w) {
  const p = FOLGE.filter(k => !w.g.includes(k)).flatMap(k => PLAN2[k].filter(([, m]) => w[k].includes(m)).map(([d]) => d)); if (!w.f) return p; p.push(...FOLGE.filter(k => w[k].length).map(k => KAPITEL[k].portal));
  if (w.f === 2) { if (w.cod.length) p.push(w.cod.includes(2) ? 'chestB' : 'chestA'); if (w.asy.length) p.push('kahn'); } if (w.cod.includes(5)) p.push('treasure'); else if (kettenFuer(w)) p.push('ketten'); return p;
}
// Alter Spielstand ohne state.fassung: Schritte, die es früher nicht gab und an denen man schon vorbei ist, gelten als gelöst. Wirklich offene Stationen und Wappen bleiben offen. → neue Liste solved
export function nachziehen(solved, B, frags = []) {
  const alt = new Set(plan2(B.w)), hat = new Set([...solved, ...frags.map(f => 'frag:' + f)]), haengt = d => { const seen = new Set([d]), q = [d]; while (q.length) { const x = q.pop(); for (const s of B.steps) if (s.nach.includes(x)) for (const y of s.done) if (!seen.has(y)) { seen.add(y); q.push(y); } } seen.delete(d); return [...seen]; };
  return [...solved, ...B.steps.filter(s => !s.frei).flatMap(s => s.done).filter(d => !hat.has(d) && !alt.has(d) && !d.startsWith('frag:') && haengt(d).some(x => hat.has(x)))];
}
export const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FASSUNG = 2, KOPF = 20, bin = (n, l) => [...n.toString(2).padStart(l, '0')].map(Number), zahl = b => parseInt(b.join(''), 2), pruef = v => v.reduce((s, x) => (s * 33 + x + 7) % 1024, 5), modNr = k => Object.keys(KAPITEL[k].module).map(Number);
export function macheCode(B, hat) {
  const bits = [...FOLGE.flatMap(k => modNr(k).map(n => +B.w[k].includes(n))), ...bin(B.w.f, 2), ...FOLGE.map(k => +B.w.g.includes(k)), +B.blattAus, 0, ...plan2(B.w).map(d => +!!hat(d))]; while (bits.length % 5) bits.push(0);
  const v = [FASSUNG]; for (let i = 0; i < bits.length; i += 5) v.push(zahl(bits.slice(i, i + 5))); const p = pruef(v); return [...v, p >> 5, p & 31].map(x => B32[x]).join('').replace(/(....)(?=.)/g, '$1-');
}
export function leseCode(txt) { // → { code (k), g, kennung, blattAus, geloest: [Schloss, …] } oder null
  const v = [...String(txt || '').toUpperCase().replace(/[^A-Z0-9]/g, '')].map(c => B32.indexOf(c)); if (v.length < 8 || v.includes(-1)) return null;
  const p = pruef(v.slice(0, -2)); if (v[0] !== FASSUNG || p >> 5 !== v.at(-2) || (p & 31) !== v.at(-1)) return null;
  const b = v.slice(1, -2).flatMap(x => bin(x, 5)), roh = { f: 0, g: [] }; let i = 0; for (const k of FOLGE) { roh[k] = modNr(k).filter((_, j) => b[i + j]); i += modNr(k).length; } roh.f = zahl(b.slice(i, i + 2)); i += 2; roh.g = FOLGE.filter((_, j) => b[i + j]); i += 3;
  const w = roh.f < 3 && leseWahl(wahlKennung(roh)); if (!w || wahlKennung(w) !== wahlKennung(roh) || b[KOPF - 1]) return null;
  const B = baue(w, { blatt: b[i] ? 'aus' : 'druck' }), plan = plan2(w), rest = b.slice(KOPF); if (rest.length !== Math.ceil((KOPF + plan.length) / 5) * 5 - KOPF || rest.slice(plan.length).some(Boolean)) return null;
  return { code: B.code, g: geschenkCode(w), kennung: B.kennung, blattAus: B.blattAus, geloest: plan.filter((_, j) => rest[j]) };
}
