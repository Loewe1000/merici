// Texte zu allen Schritten des Finales: Portale (p1 bis p3), Emils Prahlerei (prahl), Ufer (chestA, chestB, kahn), Schatzkiste (ketten oder treasure). Muss auch in node ladbar sein: Die Auswahl steht im Link, ohne Link gilt „alles gewählt“.
import { F, parchment, wrap, drawShield } from '../content.js';
import { leseLink, kettenFuer, blattFuer } from '../chapters.js';
import { fassung } from './fund.js';
import { LETZTER, prahlFrage, prahlTeile } from '../raum/finale_regeln.js';

export const WAHL = (() => { let l = null; try { l = leseLink(location.href).w; } catch (e) { /* node */ } return l || { sym: [1, 2, 3], cod: [1, 2, 3, 4, 5], asy: [1, 2, 3], f: 2, g: [] }; })();
for (const [id, nr] of [['fund3', 'F3'], ['fund6', 'F6']]) fassung(id, blattFuer(nr, WAHL)); // Fundstücke zeigen nur, was zur Auswahl gehört
const w = WAHL, siegel = w.asy.includes(3), kassette = w.asy.length > 0 && !siegel;
const kopf = (x, W, t, y, px) => { x.fillStyle = '#3b220d'; x.textBaseline = 'alphabetic'; x.font = `${px * 1.18}px ${F.black}`; const m = x.measureText(t).width; if (m > W * 0.84) x.font = `${px * 1.18 * W * 0.84 / m}px ${F.black}`; x.textAlign = 'center'; x.fillText(t, W / 2, y); x.textAlign = 'left'; x.strokeStyle = 'rgba(59,34,13,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * 0.22, y + 24); x.quadraticCurveTo(W * 0.5, y + 30, W * 0.78, y + 22); x.stroke(); };

export const DOCS_FINALE = {};
if (kassette) DOCS_FINALE.moon_frag = { title: 'Teil-Fragment: Mond-Wappen', aspect: 0.85, area: 'Fragmente', modul: '%mond', pin: [0.07, 0.17, 0.86, 0.42], draw(x, W, H) {
  parchment(x, W, H, 52); kopf(x, W, 'Kapitel geschafft!', 84, 42); const c = document.createElement('canvas'); c.width = 300; c.height = 340; drawShield(c.getContext('2d'), 300, 340, 'mond', false); x.drawImage(c, 80, 160, 300, 340);
  x.fillStyle = '#3b220d'; x.font = `600 40px ${F.title}`; x.fillText('Mond-Wappen', 430, 250); x.font = `30px ${F.body}`; x.fillText('Kennzahl deines Schlüsselpaars:', 430, 320); x.font = `bold 110px ${F.mono}`; x.fillStyle = '#7a1a0a'; x.fillText('207', 430, 440); x.fillStyle = '#3b220d'; x.font = `italic 30px ${F.body}`;
  wrap(x, `Dein offenes Schloss trägt sie auch. Wer dir etwas Geheimes schicken will, benutzt es. ${w.f ? 'Am Portal des Mondes wartet Post auf dich.' : 'In einer späteren Stunde wartet am Portal des Mondes Post auf dich.'}`, 80, 575, W - 160, 38); } };

DOCS_FINALE.bert_stern = { title: 'Berts Antwort', aspect: 1.28, W: 800, area: 'Höhle', material: 'paper', modul: '@kahn', draw(x, W, H) {
  parchment(x, W, H, 61); x.fillStyle = '#3b220d'; x.textAlign = 'center'; x.font = `52px ${F.body}`; x.fillText('Das letzte Zeichen:', W / 2, 190); x.font = `700 120px ${F.title}`; x.fillText('STERN', W / 2, 690); x.font = `52px ${F.body}`; wrap(x, 'Er geht über der Schatzkiste auf.', W / 2, 780, W * 0.7, 62); x.font = `700 60px ${F.title}`; x.fillText('Bert', W * 0.72, 940);
  x.fillStyle = '#b5761a'; x.beginPath(); for (let i = 0; i < 16; i++) { const r = 160 * (i % 2 ? 0.42 : i % 4 ? 0.78 : 1), a = i * Math.PI / 8; x.lineTo(W / 2 + Math.sin(a) * r, 400 - Math.cos(a) * r); } x.fill(); x.textAlign = 'left'; } };

export const RELATED_FINALE = { p1: ['owl_frag'], p2: ['tribar_frag', 'd2b_info'], p3: kassette ? ['moon_frag'] : ['moon_frag', 'sig_info'], chestA: ['binary_board'], chestB: ['bottle', 'ascii_table'], treasure: ['ean_info', 'isbn_info'] };
export const SPRUECHE_FINALE = { chestB: 'Vier Byte, vier Buchstaben. Geheim war daran nichts. ASCII ist eine Tabelle, kein Schloss.', treasure: 'Prüfziffern halten keine Diebe ab, sie finden Tippfehler. Und noch etwas. ' + LETZTER(w), p3: kassette ? 'Das Schloss war offen für alle. Der Schlüssel dazu hing die ganze Zeit nur bei dir.' : 'Das Siegel passt zu Berts öffentlichem Schlüssel. Siegeln konnte nur er, prüfen kann jeder.' };

// ---------------------------------------------------------------- Leuchtschrift: Zeichnungen für 512 x 320, frei ist die Fläche zwischen y 50 und 180
const OST = Math.PI / 2, TAFEL = { an: 'station', ort: [1.27, 0.33, -0.028], b: 0.78, unter: true }; // glatte Felsplatte neben jeder Stele (schriftplatte in mech/finale.js)
const streich = (x, x0, y0, x1, y1) => { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
const wuerfel = (x, Z, X, Y, s, an, n = 3) => { for (let i = 0; i < an.length; i++) { const a = X + i % n * s, b = Y + Math.floor(i / n) * s; x.strokeRect(a, b, s, s); if (an[i] === '1') x.fillRect(a + s * 0.2, b + s * 0.2, s * 0.6, s * 0.6); } };
const boot = (x, X, Y, s) => { x.beginPath(); x.moveTo(X - s, Y); x.lineTo(X + s, Y); x.quadraticCurveTo(X + s * 0.75, Y + s * 0.5, X + s * 0.45, Y + s * 0.5); x.lineTo(X - s * 0.45, Y + s * 0.5); x.quadraticCurveTo(X - s * 0.75, Y + s * 0.5, X - s, Y); x.stroke(); };
const klecksig = (x, X, Y, r) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? r * 0.55 : 0; x.beginPath(); x.ellipse(X + Math.cos(a) * d, Y + Math.sin(a) * d, r * (i ? 0.38 : 0.7), r * (i ? 0.34 : 0.66), a, 0, 7); x.fill(); } };
const kopfBild = (x, X, Y, s) => { x.beginPath(); x.arc(X, Y, s * 0.42, 0, 7); x.stroke(); x.beginPath(); x.arc(X, Y + s * 1.15, s * 0.72, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); };

// Tipps zu den Ketten: zwei Fragen an genau diese Tafel mit Zeichnung, dann der Anfang der Lösung
const RAT = {
  caesar: ['Wie viele Schlüssel gibt es hier?', 'Weiter als 25 Stellen verschiebt niemand.', (x, W, h, Z) => { ['A', 'B', 'C', '…', 'Z'].forEach((c, i) => Z.handText(x, c, 116 + i * 70, 92, 54, 60)); Z.arrow(x, 116, 150, 396, 150, 20); }],
  subst: ['Welche Buchstaben kommen oft vor?', 'Jedes E bekommt dasselbe Zeichen.', (x, W, h, Z) => { [34, 96, 22, 50, 40, 18, 30].forEach((s, i) => x.strokeRect(120 + i * 40, 160 - s, 26, s)); Z.fragezeichen(x, 230, 82, 26); }],
  schild: ['Woher weißt du, wem das Schloss gehört?', 'Ein Schild kann jeder schreiben.', (x, W, h, Z) => { Z.schloss(x, 164, 116, 54, true); x.strokeRect(250, 84, 160, 66); Z.handText(x, 'Bert ?', 330, 118, 48, 140); }],
  hash: ['Wer kann den Hashwert ausrechnen?', 'Zu einem neuen Brief gehört ein neuer Hashwert.', (x, W, h, Z) => { for (const y of [80, 148]) { x.strokeRect(126, y - 26, 66, 52); streich(x, 138, y - 8, 180, y - 8); streich(x, 138, y + 8, 170, y + 8); Z.arrow(x, 212, y, 296, y, 18); Z.handText(x, '#', 344, y, 58, 60); } }],
  skytale: ['Was war hier der Schlüssel?', 'Geheim ist nur, wie dick der Stab ist.', (x, W, h, Z) => { [18, 28, 38, 48].reduce((X, r) => (Z.kreis(x, X + r, 112, r), X + 2 * r + 22), 92); }],
  riegel: ['Wie kam der Schlüssel zum Empfänger?', 'Wer ihn unterwegs sieht, kann ihn nachmachen.', (x, W, h, Z) => { Z.schluessel(x, 156, 116, 48); Z.arrow(x, 226, 116, 292, 116, 20); Z.schluessel(x, 366, 116, 48); }],
  zeichen: ['Wechselt die Tafel jemals?', 'Wer sie einmal sieht, liest jeden Brief.', (x, W, h, Z) => { wuerfel(x, Z, 104, 70, 30, '101011010'); Z.arrow(x, 212, 114, 270, 114, 18); for (const y of [80, 116, 152]) streich(x, 296, y, 410, y); }],
  zera: ['Was prüft Zera, bevor sie siegelt?', 'Sie glaubt, was man ihr erzählt.', (x, W, h, Z) => { kopfBild(x, 150, 98, 50); Z.arrow(x, 216, 112, 286, 112, 18); Z.siegel(x, 358, 112, 48); Z.fragezeichen(x, 150, 96, 14); }],
}, zeile = s => { const l = s.split(' '), i = l.map((_, i) => i).slice(1).sort((a, b) => Math.abs(l.slice(0, a).join(' ').length - s.length / 2) - Math.abs(l.slice(0, b).join(' ').length - s.length / 2))[0]; return l.slice(0, i).join(' ') + '\n' + l.slice(i).join(' '); }, geheim = (x, W, h, Z) => { Z.schloss(x, 200, 118, 58); Z.fragezeichen(x, 330, 112, 46); };
const K = kettenFuer(w), ANFANG = { caesar: 'Bei der verschobenen Schrift reichen 25 Versuche.', subst: 'Der lange Brief verrät sich durch seine häufigsten Zeichen.', schild: 'Ein Name auf einem Schild beweist nichts. Häng ein zweites daneben.', hash: 'Einen Hashwert kann jeder ausrechnen, auch zu einem gefälschten Brief.', skytale: 'Probiere bei dem Band einfach andere Stäbe.', riegel: 'Der Schlüssel fuhr offen mit. Davon kann man einen Abdruck nehmen.', zeichen: 'Eine Tafel, die nie wechselt, braucht man nur einmal abzuschreiben.', zera: 'Zera fragt freundlich. Einen Ausweis prüft sie nicht.' };
const P = prahlTeile(w), hatT = P.filter(p => p.k !== 'asy'), mond = P.some(p => p.k === 'asy');
const GANG = z => ({ ort: 'Höhlengang', bereich: { x: [z - 5.6, z], z: [35, 45] } });
// Zeichnungen zum Prüfrad: Gewichte über den ersten Stellen (fehlt eine, sitzt dort der Klecks), Summe ohne Klecks
const gewichte = (g, z) => (x, W, h, Z) => { [...g].forEach((c, i) => { const X = W / 2 - 92.4 + i * 61.6; Z.handText(x, c, X, 78, 46, 50); z[i] ? Z.kacheln(x, X, 144, z[i], 54) : klecksig(x, X, 144, 26); }); }, ohneKlecks = z => (x, W, h, Z) => { Z.kacheln(x, W / 2 - 40, 82, z, 50); klecksig(x, W / 2 + 80, 82, 26); streich(x, 136, 122, 376, 122); Z.handText(x, 'Summe ?', W / 2, 154, 48, 200); };
const RADWAHL = 'Wähle Gewichte und Rad, kurbele durch und stell das Zeichen ein.';
export const SCHRITTE_FINALE = {
  p1: { ...GANG(-53.5), name: 'Portal der Eule', target: [-59, 0, 40], auftrag: 'Weck das Eulen-Portal mit der Zahl auf deinem Wappen.',
    ankunft: 'Jemand hat deine Zahl verschoben, jede Ziffer gleich weit.',
    teile: [{ id: 'zahl', text: 'Ring drehen und Portal wecken', wenn: 'geloest', ziel: 'ding:ring', schimmer: ['ding:ring'] }],
    frage: { text: 'Um wie viele Stellen ist die Zahl auf deinem Wappen verschoben?', format: 'Dreh am Ring und klick auf Prüfen.' },
    tipps: ['Vergleiche nur die erste Ziffer.', 'Nach der 9 kommt die 0.', 'Von 0 zurück zur 7: Wie viele Schritte sind das?'],
    leucht: { ...TAFEL, text: ['Nur die erste\nZiffer vergleichen', 'Nach der 9\nkommt die 0'], bild: [
      (x, W, h, Z) => { Z.handText(x, '0 4 7 4', W / 2, 82, 58, 240); Z.handText(x, '7 1 4 1', W / 2, 150, 58, 240); x.beginPath(); x.ellipse(W / 2 - 66, 116, 30, 66, 0, 0, 7); x.stroke(); },
      (x, W, h, Z) => { Z.handText(x, '7  8  9', 164, 116, 62, 170); Z.handText(x, '0  1  2', 352, 116, 62, 170); Z.arrow(x, 226, 82, 296, 82, 20, 0.45); }] } },
  p2: { ...GANG(-61.6), name: 'Portal des Tribars', target: [-65, 0, 40], auftrag: 'Weck das Tribar-Portal mit deiner Zahl als Dualzahl.',
    ankunft: 'Elf Runen, elf Bits. Leuchtet eine Rune, zählt ihr Stellenwert.',
    teile: [{ id: 'zahl', text: 'Runen einstellen und Portal wecken', wenn: 'geloest', ziel: 'ding:rune6', schimmer: ['ding:rune*'] }],
    frage: { text: 'Wie lautet die Zahl auf deinem Wappen als Dualzahl?', format: 'Klick die elf Runen an, links 1024, rechts 1.' },
    tipps: ['Welcher Stellenwert passt zuerst in 1529?', 'Zieh ab und such den nächstkleineren.', '1024 und 256 leuchten, 512 bleibt dunkel. Dann fehlen noch 249.'],
    leucht: { ...TAFEL, text: ['Welcher Wert\npasst zuerst?', 'Abziehen, dann der\nnächstkleinere'], bild: [
      (x, W, h, Z) => { for (let i = 0; i < 11; i++) x.strokeRect(66 + i * 36, 94, 24, 46); Z.kreis(x, 78, 117, 42); },
      (x, W, h, Z) => { Z.handText(x, '1529 – 1024', W / 2, 82, 56, 300); streich(x, 130, 112, 382, 112); Z.handText(x, '505', 300, 146, 56, 120); Z.arrow(x, 344, 146, 402, 146, 18); }] } },
  p3: { ...GANG(-67.6), name: 'Portal des Mondes', target: [-71, 0, 40], auftrag: kassette ? 'Weck das Mond-Portal mit der Zahl aus deiner eigenen Kassette.' : 'Weck das Mond-Portal mit der Zahl, die wirklich von Bert kommt.',
    ankunft: kassette ? 'Drei Kassetten. Eine gehört dir.' : 'Drei Zahlen, drei Siegel. Nur eins ist von Bert.',
    teile: [{ id: 'zahl', text: kassette ? 'Eigene Kassette öffnen, Zahl einstellen' : 'Berts Zahl finden und das Portal wecken', wenn: 'geloest', ziel: 'ding:siegel2', schimmer: ['ding:siegel*', 'ding:schluessel*'] }],
    frage: kassette ? { text: 'Welche Kassette öffnet dein Schlüssel 207?', format: 'Stelle ihre vier Ziffern ein.' } : { text: 'Welche Zahl hat Bert gesiegelt?', format: 'Klick einen öffentlichen Schlüssel an, dann ein Siegel. Stelle die vier Ziffern ein.' },
    tipps: kassette ? ['Welches Schloss gehört zu deinem Schlüssel?', 'Vergleiche die Zahlen auf den Schlössern mit der Zahl auf deinem Schlüssel.', 'Schloss und Schlüssel tragen dieselbe Zahl.'] : ['Wessen Schlüssel prüft Berts Siegel?', 'Prüfe alle drei mit Berts öffentlichem Schlüssel.', 'Siegel I stammt von Anna. Prüfe die beiden anderen mit Berts öffentlichem Schlüssel.'],
    leucht: { ...TAFEL, text: kassette ? ['Welche ist deine?', 'Vergleiche die Zahlen'] : ['Wessen Schlüssel\nprüft das?', 'Alle drei mit\nBerts Schlüssel'], bild: kassette ? [
      (x, W, h, Z) => { for (let i = 0; i < 3; i++) { x.strokeRect(82 + i * 92, 86, 74, 66); Z.schloss(x, 119 + i * 92, 120, 18); } Z.schluessel(x, 412, 120, 32); },
      (x, W, h, Z) => { Z.schloss(x, 156, 116, 56); Z.handText(x, '=', W / 2, 118, 70, 60); Z.schluessel(x, 360, 100, 46); Z.handText(x, '207', 366, 154, 44, 90); Z.handText(x, '207', 156, 196, 40, 90); }] : [
      (x, W, h, Z) => { Z.siegel(x, 160, 116, 52); Z.schluessel(x, 340, 116, 50); Z.fragezeichen(x, 440, 112, 34); },
      (x, W, h, Z) => { for (let i = 0; i < 3; i++) Z.siegel(x, 130 + i * 126, 92, 36); Z.schluessel(x, 118, 158, 26); Z.handText(x, 'B', 82, 158, 26, 30); Z.arrow(x, 170, 160, 400, 160, 20); }] } },
  prahl: { name: 'Emils Prahlerei', ort: 'Höhlengang', min: 8, target: [-77.3, 0, 38.6], bereich: { x: [-81, -73.6], z: [35, 45] }, auftrag: 'Prüfe Emils Prahlerei am Pult hinter dem letzten Portal und stelle die Summen der wahren Sätze ein.',
    ankunft: 'Emil prahlt, er habe alles verstanden, aber nur ein Teil stimmt. Wer die wahren Sätze findet, kennt auch die Summen.',
    teile: [{ id: 'blatt', text: 'Emils Pergament nehmen', wenn: 'gelesen:fund6', ziel: 'zettel:fund6', schimmer: ['zettel:fund6'] }, { id: 'summe', text: 'Je Wappen eine Zahl einstellen', wenn: 'geloest', ziel: [-77.3, 1.4, 37.1], schimmer: [] }],
    frage: prahlFrage(w),
    tipps: ['Welche Sätze könntest du in dieser Burg beweisen?', w.g.length ? 'Lies nur das unterstrichene Wort. Schlag im Notizbuch unter Nachschlagen nach.' : 'Lies nur das unterstrichene Wort und denk an die Station, an der du es benutzt hast.',
      `${hatT.length ? (hatT.map(p => p.bei).join(' und ') + ' ist der erste Satz wahr').replace(/^b/, 'B') + (mond ? ', beim Mond ist er falsch' : '') : 'Beim Mond ist der erste Satz falsch'}. ${hatT.length ? 'Such je Wappen den zweiten wahren Satz' + (mond ? ' (beim Mond beide)' : '') : 'Such die beiden wahren'}.`],
    danach: 'Die Hälfte war gelogen. Für Emil ist das eine gute Quote.',
    leucht: { an: 'welt', ort: [-77.98, 2.79, 36.47], ry: 0, b: 1.3, text: ['Was davon kannst\ndu beweisen?', 'Lies nur das\nunterstrichene Wort'], bild: [
      (x, W, h, Z) => { x.beginPath(); x.ellipse(W / 2, 102, 118, 52, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(186, 146); x.lineTo(150, 184); x.lineTo(226, 152); x.stroke(); Z.fragezeichen(x, W / 2, 98, 30); },
      (x, W, h, Z) => { for (const [a, b, y] of [[86, 210, 80], [330, 430, 80], [86, 300, 156]]) streich(x, a, y, b, y); Z.handText(x, 'Wort', 270, 72, 54, 110); streich(x, 222, 102, 318, 102); Z.arrow(x, 270, 170, 270, 118, 18); }] } },
  chestB: { name: 'Strandorgel', ort: 'Höhle', target: [-105.5, 0, 50], bereich: { x: [-112, -82], z: [24, 80] }, auftrag: 'Hol die Flaschenpost vom Strand und stell ihr Wort an der Strandorgel ein.',
    ankunft: 'Am Strand liegt eine Flasche mit vier Bytes. Jedes Byte ist ein Buchstabe, die Orgel will das Wort.',
    teile: [{ id: 'flasche', text: 'Die Flaschenpost finden', wenn: 'gelesen:bottle', ziel: [-95, 0, 70], wohin: 'Flasche am Strand', schimmer: ['zettel:bottle'] }, { id: 'orgel', text: 'Das Wort einstellen', wenn: 'geloest', ziel: 'ding:walze1', schimmer: ['ding:walze*'] }],
    frage: { text: 'Welches Wort ergeben die vier Bytes? Stelle vier Buchstaben ein.', format: 'Die Bytes stehen auf der Flaschenpost.' },
    tipps: ['Lies jedes Byte als Zahl.', '01000001 ist 65, also A. Zähl von dort weiter.', '77, 79, 78, 68: Der erste ist M.'],
    leucht: { an: 'welt', ort: [-107.33, 2.05, 48.3], ry: OST, b: 0.84, unter: true, text: ['Jedes Byte ist\neine Zahl', 'Von A aus\nweiterzählen'], bild: [
      (x, W, h, Z) => { Z.kugeln(x, 170, 116, '01000001', 11); Z.arrow(x, 304, 116, 360, 116, 20); Z.handText(x, '65', 414, 116, 74, 100); },
      (x, W, h, Z) => { ['A', 'B', 'C'].forEach((c, i) => { Z.handText(x, String(65 + i), 130 + i * 110, 78, 50, 80); Z.handText(x, c, 130 + i * 110, 142, 64, 80); if (i) Z.arrow(x, 60 + i * 110, 142, 96 + i * 110, 142, 14); }); Z.arrow(x, 390, 142, 432, 142, 14); }] } },
  chestA: { name: 'Pixeltafel', ort: 'Höhle', target: [-105.5, 0, 30], bereich: { x: [-112, -82], z: [24, 60] }, auftrag: 'Übertrag das Bild der Planke auf die Pixeltafel am Strand.',
    ankunft: 'Auf der Planke stehen Einsen und Nullen, auf der Tafel liegen helle und dunkle Steine. Leg das Bild der Planke nach.',
    teile: [{ id: 'planke', text: 'Die Planke finden', wenn: 'gelesen:binary_board', ziel: 'zettel:binary_board', schimmer: ['zettel:binary_board'] }, { id: 'bild', text: 'Bild auf die Tafel legen', wenn: 'geloest', ziel: 'ding:stein23', schimmer: ['ding:stein*'] }],
    frage: { text: 'Welche Steine sind hell? 1 heißt hell, 0 heißt dunkel.', format: 'Klick die Steine an.' },
    tipps: ['Jede Zeile der Planke ergibt ein ganzes Bild.', 'Je drei Zeichen sind eine Reihe, fünf Reihen sind eine Ziffer.', 'Die erste Ziffer beginnt mit 101, 101, 111.'],
    leucht: { an: 'welt', ort: [-107.33, 2.32, 28.05], ry: OST, b: 0.84, unter: true, text: ['Jede Zeile\nein Bild', 'je drei Zeichen\neine Reihe'], bild: [
      (x, W, h, Z) => { for (let i = 0; i < 3; i++) { Z.handText(x, '1 0 1 …', 140, 76 + i * 44, 38, 120); Z.arrow(x, 216, 76 + i * 44, 276, 76 + i * 44, 14); x.strokeRect(300 + i * 52, 80, 38, 66); } },
      (x, W, h, Z) => { Z.handText(x, '1 0 1  1 1 1', 160, 92, 48, 190); Z.klammer(x, 78, 146, 118, 18, true); Z.klammer(x, 172, 240, 118, 18, true); Z.arrow(x, 270, 104, 322, 104, 18); wuerfel(x, Z, 352, 52, 26, '101101111001001'); }] } },
  kahn: { name: 'Berts Kahn', ort: 'Höhle', target: [-91.8, 0, 42.9], bereich: { x: [-112, -82], z: [24, 60] }, auftrag: 'Schick Bert am Wasser einen geheimen Brief, auf den er dir geheim antworten kann.',
    ankunft: 'Bert sitzt drüben und kennt das letzte Zeichen, Emil steht dazwischen und liest alles Offene. Schick Bert einen Brief und dazu etwas, womit er dir geheim antworten kann.',
    teile: [{ id: 'brief', text: siegel ? 'Den Brief vorbereiten' : 'Brief in die Truhe legen', wenn: 'melde:brief', ziel: 'ding:brief', schimmer: siegel ? ['ding:brief', 'ding:stempel'] : ['ding:brief'], frage: { text: siegel ? 'Woran erkennt Bert, dass der Brief von dir ist?' : 'Was soll Bert von dir erfahren?', format: siegel ? 'Bereite den Brief so vor, dass Bert sicher sein kann, dann leg ihn in die Truhe.' : 'Leg den Brief in die Truhe.' } },
      { id: 'antwort', text: 'Etwas für Berts Antwort dazulegen', wenn: 'melde:dazu', ziel: 'ding:meins1', schimmer: ['ding:meins1', 'ding:key'], frage: { text: 'Womit kann Bert dir geheim antworten?', format: 'Klick auf dein offenes Schloss oder auf deinen Schlüssel.' } },
      { id: 'los', text: 'Truhe abschließen und losschicken', wenn: 'melde:zurueck', ziel: 'ding:berts', schimmer: ['ding:berts', 'ding:meins2'], frage: { text: 'Welches Schloss kommt vor die Truhe?', format: 'Wähl ein Schloss, dann schick den Kahn los.' } },
      { id: 'lesen', text: 'Berts Antwort aufschließen', wenn: 'geloest', ziel: 'ding:truhe', schimmer: ['ding:truhe', 'ding:key'], frage: { text: 'Womit öffnest du Berts Antwort?', format: 'Klick an, was die Truhe öffnet.' } }],
    tipps: ['Wie die Botenbahn, nur hin und zurück.', 'Hin: Schloss des Empfängers. Zurück: dein offenes Schloss.', 'Bert soll dein Schloss 207 zudrücken können. Welches Schloss schützt dann den Hinweg?'],
    leucht: { an: 'station', ort: [-0.15, 0.45, 0.34], b: 0.84, text: ['Hin und zurück', 'Hin: sein Schloss.\nZurück: deins'], bild: [
      (x, W, h, Z) => { boot(x, W / 2, 116, 62); Z.arrow(x, 170, 72, 342, 72, 20); Z.arrow(x, 342, 182, 170, 182, 20); },
      (x, W, h, Z) => { boot(x, W / 2, 112, 44); Z.arrow(x, 148, 84, 214, 84, 16); Z.schloss(x, 104, 92, 30); Z.handText(x, 'B', 104, 142, 30, 30); Z.arrow(x, 296, 146, 364, 146, 16); Z.schloss(x, 408, 122, 30, true); }] } },
  ketten: K && { name: 'Ketten der Schatzkiste', ort: 'Höhle', target: [-94.2, 0.6, 43], bereich: { x: [-101, -88], z: [36, 50] }, auftrag: 'Brich die Ketten der Schatzkiste: Finde zu jeder den Schwachpunkt.',
    ankunft: 'Jede Kette steht für ein Verfahren mit einer Schwäche. Lies die Tafel und wähl das Werkzeug, das genau dort ansetzt.',
    teile: K.tafeln.map((t, i) => ({ id: 'kette' + (i + 1), text: `Kette ${i + 1} brechen`, wenn: i === K.tafeln.length - 1 ? 'geloest' : 'melde:kette' + (i + 1), ziel: 'ding:tafel' + (i + 1), schimmer: ['ding:tafel' + (i + 1)], frage: { text: `„${t.text}“`, format: 'Womit bricht man diesen Schutz? Klick ein Werkzeug an.' }, tipps: [...RAT[t.id].slice(0, 2), ANFANG[t.id]], leucht: { text: RAT[t.id].slice(0, 2).map(zeile), bild: [geheim, RAT[t.id][2]] } })),
    leucht: { an: 'station', ort: [1.205, 0.88, 0.44], ry: OST, b: 0.82 } },
  treasure: { name: 'Prüfrad der Schatzkiste', ort: 'Höhle', target: [-94.2, 0.6, 43], bereich: { x: [-101, -88], z: [36, 50] }, auftrag: 'Ergänze am Prüfrad drei verkleckste Nummern.',
    ankunft: 'Drei Nummern, drei Kleckse. Das Prüfzeichen verrät, was darunter stand.',
    teile: [
      { id: 'n1', text: '1. EAN ergänzen', wenn: 'melde:nr1', ziel: 'ding:nummer1', schimmer: ['ding:nummer1'], frage: { text: 'Welche Ziffer fehlt in dieser EAN?', format: RADWAHL }, tipps: ['Welche Gewichte gehören dazu?', 'Rechne die Summe ohne Klecks.', 'Die Summe ist 92. Was fehlt bis 100?'], leucht: { text: ['Welche Gewichte\ngehören dazu?', 'Erst ohne\nKlecks rechnen'], bild: [gewichte('1313', '4260'), ohneKlecks('678')] } },
      { id: 'n2', text: 'ISBN ergänzen', wenn: 'melde:nr2', ziel: 'ding:nummer2', schimmer: ['ding:nummer2'], frage: { text: 'Welches Prüfzeichen fehlt dieser ISBN?', format: RADWAHL }, tipps: ['Welche Gewichte gehören dazu?', 'Rechne die Summe ohne Klecks.', '152 = 13 · 11 + ? Der Rest ist das Prüfzeichen.'], leucht: { text: ['ISBN: Gewichte\n1, 2, 3 bis 9', 'Erst ohne\nKlecks rechnen'], bild: [gewichte('1234', '3860'), ohneKlecks('345')] } },
      { id: 'n3', text: '2. EAN ergänzen', wenn: 'geloest', ziel: 'ding:nummer3', schimmer: ['ding:nummer3'], frage: { text: 'Welche Ziffer fehlt in dieser EAN?', format: RADWAHL }, tipps: ['Welches Gewicht hat der Klecks?', 'Rechne die Summe ohne Klecks.', 'Ohne Klecks sind es 91, und der Klecks zählt dreifach. 91 plus dreimal welche Ziffer endet auf 0?'], leucht: { text: ['Welches Gewicht\nhat der Klecks?', 'Erst ohne\nKlecks rechnen'], bild: [gewichte('1313', '978'), ohneKlecks('978')] } }],
    leucht: { an: 'station', ort: [1.32, 0.3, -0.028], b: 0.72, unter: true } },
};
for (const id in SCHRITTE_FINALE) if (!SCHRITTE_FINALE[id]) delete SCHRITTE_FINALE[id];

export const LOESUNGEN_FINALE = {
  p1: '7141. In der Schwelle steht 0474, jede Ziffer um 3 verschoben. Den inneren Ring um 3 zurückdrehen: 0 → 7, 4 → 1, 7 → 4, 4 → 1.',
  p2: '10111111001. Auf dem Fragment des Tribar-Wappens steht 1529 = 1024 + 256 + 128 + 64 + 32 + 16 + 8 + 1.',
  chestB: 'MOND = 77 79 78 68 = 01001101 01001111 01001110 01000100.',
  chestA: '421. Jede Zeile der Planke ist eine Ziffer aus fünf Reihen zu drei Bit: 4 = 101 101 111 001 001, 2 = 111 001 111 100 111, 1 = 001 011 101 001 001. Eine 1 ist ein heller Stein, eine 0 ein dunkler.',
  treasure: '8, 9, 3, jede Nummer wird einzeln geprüft. 1. EAN 426012345678▪: gewichtete Summe 92, bis 100 fehlen 8. 2. ISBN 3-86012-345-▪: Summe 152 = 13 · 11 + 9, Rest 9. 3. EAN 978▪161484100: Summe ohne Klecks 91, der Platz zählt dreifach, 3 · 3 = 9 füllt auf 100 auf.',
}; // p3, prahl, kahn und ketten hängen von der Auswahl ab, sie stehen in loesungen.js
