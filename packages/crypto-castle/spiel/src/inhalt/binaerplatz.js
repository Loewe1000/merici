// Texte zu Dezimalhof und Binärplatz: Eisengitter (iron), Kugelfeld (kugeln), Emils Nachtbild (rolle), Holztür (wood123), Schachfeld (schach), Drei Ringe (ringe). Exporte DOCS_…, RELATED_…, SPRUECHE_…, SCHRITTE_…, LOESUNGEN_… (siehe index.js)
import { F, parchment, stoneBg, wood, wrap } from '../content.js';

const TINTE = '#33190a';
// Überschrift, Text und dazwischen eine eigene Zeichnung. Der Text schrumpft, bis er passt.
const blatt = (title, text, o = {}) => ({ title, area: 'Burgturm', aspect: 1.2, ...o, text, draw(x, W, H) {
  (o.grund === 'stein' ? stoneBg : o.grund === 'holz' ? (c, w, h) => wood(c, w, h, 3, true) : parchment)(x, W, H); const fg = o.grund === 'holz' ? '#f2dfb4' : o.grund === 'stein' ? '#17130f' : TINTE; x.fillStyle = fg; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  let t = W * 0.078; x.font = `700 ${t}px ${F.title}`; const w = x.measureText(title).width; if (w > W * 0.84) { t *= W * 0.84 / w; x.font = `700 ${t}px ${F.title}`; } x.fillText(title, (W - x.measureText(title).width) / 2, H * 0.115); x.strokeStyle = fg; x.globalAlpha = 0.5; x.lineWidth = W * 0.003; x.beginPath(); x.moveTo(W * 0.2, H * 0.142); x.lineTo(W * 0.8, H * 0.142); x.stroke(); x.globalAlpha = 1;
  const y0 = H * 0.2, y1 = H * (o.bis || 0.94), X = W * 0.09, B = W * 0.82; let s = W * (o.schrift || 0.05); const setz = () => (x.font = `${s}px ${o.hand ? F.hand : F.body}`); setz(); for (let i = 0; i < 30 && y0 + (wrap(x, text, X, y0, B, s * 1.22, 'left', true) - y0) > y1; i++) { s *= 0.96; setz(); } x.fillStyle = fg; wrap(x, text, X, y0 + s * 0.4, B, s * 1.22);
  if (o.bild) { x.save(); o.bild(x, W, H, fg); x.restore(); } } });

const ROLLE = ['4 1 3', '3 2 3', '2 4 2', '1 6 1', '0 8', '0 3 2 3', '1 2 2 2 1', '2 4 2'], PI = Math.PI;
export const DOCS_BINAERPLATZ = {
  deep_book: { title: 'Aufgeschlagenes Buch', area: 'Burgturm', aspect: 0.72, text: '… und als der große Rechner nach siebeneinhalb Millionen Jahren endlich sprach, lautete die Antwort auf alles: 42. Niemand hatte daran gedacht, sich vorher die Frage genau zu überlegen.', draw(x, W, H) {
    parchment(x, W, H, 29); x.fillStyle = TINTE; x.textBaseline = 'alphabetic'; const satz = (t, y, s) => { x.font = `${s}px ${F.body}`; wrap(x, t, W * 0.1, y, W * 0.8, s * 1.25); };
    satz('… und als der große Rechner nach siebeneinhalb Millionen Jahren endlich sprach, lautete die Antwort auf alles:', H * 0.14, W * 0.052); x.fillStyle = '#7a1a0a'; x.textAlign = 'center'; x.font = `700 ${W * 0.25}px ${F.title}`; x.fillText('42', W / 2, H * 0.72); x.textAlign = 'left'; x.fillStyle = TINTE; satz('Niemand hatte daran gedacht, sich vorher die Frage genau zu überlegen.', H * 0.85, W * 0.044); } },
  signalrolle: blatt('Emils Signalrolle', 'Ich zähle in jeder Zeile von links nach rechts und immer abwechselnd: leer, Kugel, leer, Kugel … Jede Zeile beginnt mit LEER. Fängt sie mit einer Kugel an, schreibe ich zuerst eine Null.\n4 1 3 heißt: vier leer, eine Kugel, drei leer.\nZeile 1 liegt ganz oben, gleich bei den Feuern.', { modul: 'c1', aspect: 1.42, bis: 0.52, schrift: 0.05, pin: [0.1, 0.52, 0.8, 0.44],
    bild(x, W, H, fg) { x.fillStyle = fg; const y0 = H * 0.565, d = H * 0.0495; ROLLE.forEach((z, i) => { const y = y0 + i * d; if (i % 2) { x.globalAlpha = 0.09; x.fillRect(W * 0.14, y - d * 0.7, W * 0.72, d); x.globalAlpha = 1; } x.font = `${W * 0.045}px ${F.body}`; x.textAlign = 'left'; x.fillText(`Zeile ${i + 1}`, W * 0.18, y); x.font = `bold ${W * 0.056}px ${F.mono}`; z.split(' ').forEach((n, j) => x.fillText(n, W * (0.44 + j * 0.082), y)); }); } }),
};
export const RELATED_BINAERPLATZ = { iron: ['deep_book', 'lern_dual'], kugeln: ['signalrolle', 'lern_lauf'], rolle: ['fund1'], wood123: ['lern_dual'], schach: ['ascii_table', 'lern_paritaet'], ringe: ['lern_hamming'] };
export const SPRUECHE_BINAERPLATZ = {
  kugeln: 'Eine Flamme aus 35 Kugeln, und die Feuer verstehen sie. Gespart hat Emil hier nichts: Lauflängen lohnen sich erst bei langen gleichen Strecken.',
  ringe: 'Drei Prüfbits, vier Datenbits, und der Fehler verrät selbst, wo er sitzt. Das ist der Hammingcode.',
};

// ---------------------------------------------------------------- Zeichnungen der Leuchtschrift (Leinwand 512 x 320, unten steht der Text)
const schale = (x, cx, cy, s, an) => { x.beginPath(); x.moveTo(cx - s, cy); x.quadraticCurveTo(cx, cy + s * 1.1, cx + s, cy); x.closePath(); x.stroke(); if (an) { x.beginPath(); x.moveTo(cx - s * 0.5, cy - s * 0.25); x.quadraticCurveTo(cx - s * 0.6, cy - s, cx, cy - s * 1.7); x.quadraticCurveTo(cx + s * 0.6, cy - s, cx + s * 0.5, cy - s * 0.25); x.closePath(); x.fill(); } };
const figuren = (x, Z, cx, cy, bits, d = 46) => [...bits].forEach((b, i) => { const X = cx + (i - (bits.length - 1) / 2) * d; if (b === '1') { x.beginPath(); x.moveTo(X, cy - 26); x.lineTo(X + 15, cy + 22); x.lineTo(X - 15, cy + 22); x.closePath(); x.fill(); } else Z.kreis(x, X, cy + 2, 16); });
const RING = [[-34, -18], [34, -18], [0, 38]], ringe3 = (x, Z, cx, cy, s = 1) => RING.forEach(([a, b]) => Z.kreis(x, cx + a * s, cy + b * s, 62 * s));
const HOF = { x: [-10, 10], z: [-32, -11], y: [-1, 4] }, PLATZ = { x: [10, 28], z: [-32, -14], y: [-1, 4] };
export const SCHRITTE_BINAERPLATZ = {
  iron: { name: 'Eisengitter', ort: 'Dezimalhof', min: 5, target: [7, 0, -22.7], bereich: HOF, lern: 'lern_dual', auftrag: 'Geh zum Burgturm und öffne im Hof rechts das Eisengitter mit der Zahl aus dem Buch.',
    ankunft: 'Das Gitter kennt nur Flamme an und Flamme aus. Die Zahl dafür steht im Buch auf dem Lesepult.',
    teile: [{ id: 'buch', text: 'Zahl im Buch lesen', wenn: 'gelesen:deep_book', ziel: 'zettel:deep_book', schimmer: ['zettel:deep_book'] }, { id: 'flammen', text: 'Flammen als Dualzahl stellen', wenn: 'geloest', ziel: 'tuer:iron', schimmer: ['ding:hebel*'] }],
    frage: { text: 'Welche Zahl steht im Buch? Stelle sie als Dualzahl (Binärzahl) ein.', format: 'Acht Stellen, Flamme an = 1, Flamme aus = 0.' },
    tipps: ['Welche Stellenwerte zusammen ergeben die Zahl aus dem Buch?', 'Nimm immer den größten Stellenwert, der noch passt, und zieh ihn ab.', '42 = 32 + 8 + ?. Welche Flamme fehlt noch?'],
    leucht: { an: 'welt', ort: [9.44, 2.1, -20.95], ry: -PI / 2, b: 0.95, unter: true, text: ['Welche Werte ergeben die Zahl?', 'Größter Wert zuerst, dann abziehen'], bild: [
      (x, w, h, Z) => [128, 64, 32, 16, 8, 4, 2, 1].forEach((v, i) => { const X = 64 + i * 55; schale(x, X, 150, 20); Z.handText(x, String(v), X, 206, 34, 52); }),
      (x, w, h, Z) => { schale(x, 130, 130, 44, true); Z.handText(x, 'größte, die passt', 330, 92, 40, 240); Z.arrow(x, 330, 122, 330, 176, 22); Z.handText(x, 'Rest', 330, 204, 44, 200); }] } },
  kugeln: { name: 'Kugelfeld', ort: 'Binärplatz', min: 10, target: [12.6, 0, -22.6], bereich: PLATZ, lern: 'lern_lauf', auftrag: 'Lege auf dem Binärplatz das Bild aus Emils Signalrolle.',
    ankunft: 'Emil schickt Bilder als Zahlen: erst leere Kuhlen, dann Kugeln, dann wieder leere. Von oben siehst du sie am besten.',
    teile: [{ id: 'rolle', text: 'Signalrolle lesen', wenn: 'gelesen:signalrolle', ziel: 'zettel:signalrolle', schimmer: ['zettel:signalrolle'] }, { id: 'legen', text: 'Zeilen 3 bis 8 legen', wenn: 'melde:zeilen', zaehler: 6, ziel: 'ding:feld', schimmer: ['ding:feld'], blatt: 'signalrolle' }, { id: 'pruefen', text: 'Bild prüfen, bis es stimmt', wenn: 'geloest', ziel: 'ding:feld', schimmer: ['ding:feld'] }],
    frage: { text: 'Wo liegen Kugeln? Klicke die Kuhlen an oder ziehe eine Reihe.', format: 'Jede Zeile beginnt mit LEER und hat acht Kuhlen.' },
    tipps: ['Lies Zeile 1 auf der Rolle und vergleiche mit dem Feld.', 'Steht vorn eine 0, beginnt die Zeile mit einer Kugel.', 'Zeile 5 ist ganz voll. Zeile 6: drei Kugeln, zwei leer, drei Kugeln.'],
    leucht: { an: 'welt', ort: [13.9, 0.05, -23.6], rx: -PI / 2, ry: -PI / 2, b: 1.8, text: ['Zeile 1 ist das Muster', '0 vorn: gleich mit Kugel'], bild: [
      (x, w, h, Z) => { Z.handText(x, '4', 168, 88, 66, 60); Z.handText(x, '1', 281, 88, 66, 60); Z.handText(x, '3', 371, 88, 66, 60); Z.kugeln(x, w / 2, 170, '00001000', 17); Z.klammer(x, 76, 260, 206, 16, true); Z.klammer(x, 325, 436, 206, 16, true); },
      (x, w, h, Z) => { Z.handText(x, '0', 100, 88, 66, 60); Z.handText(x, '8', 290, 88, 66, 60); Z.kugeln(x, w / 2, 178, '10000000', 17); Z.arrow(x, 98, 116, 96, 148, 16); }] } },
  rolle: { name: 'Emils Nachtbild', ort: 'Binärplatz', min: 9, target: [12.6, 0, -19.4], bereich: PLATZ, auftrag: 'Berechne auf Emils Nachtbild die Bitzahl und stelle sie am Pult ein.',
    ankunft: 'Unter den Kugeln lag Emils Nachtbild, halb ausgerechnet. Füll es aus, dann weißt du, wie viel seine Nachricht kostet.', danach: 'Nur Zahlen: 150 Bit. Nur Bild: 128. Klug gewechselt: 112.',
    teile: [{ id: 'fund', text: 'Pergament im Kugelkorb lesen', wenn: 'gelesen:fund1', ziel: 'zettel:fund1', schimmer: ['zettel:fund1'] }, { id: 'pult', text: 'Drei Ziffern am Pult einstellen', wenn: 'geloest', ziel: [12.6, 0, -19.4], schimmer: ['ding:pult'] }],
    frage: { text: 'Wie viele Bit hat Emils Nachricht zusammen?', format: 'Stelle drei Ziffern ein und klick auf Prüfen.' },
    tipps: ['Wann ist das Bild kürzer als die Zahlen?', 'Ein Bild kostet je Zeile 16 Bit, eine Zahl kostet 5 Bit. Nimm je Zeile den kürzeren Weg.', 'Die Zeilen kosten 5, 15, 16, 10, 16, 10, 16 und 16. Dazu kommt je Zeile ein Merkbit.'],
    leucht: { an: 'welt', ort: [10.54, 2.75, -18.35], ry: PI / 2, b: 1.45, text: ['Wo ist das Bild kürzer?', 'Bild 16 Bit, jede Zahl 5'], bild: [
      (x, w, h, Z) => { const r = (y, b) => [...b].forEach((c, i) => { const X = 122 + i * 23; x.lineWidth = 4; x.strokeRect(X, y, 20, 34); if (c === '1') x.fillRect(X + 3, y + 3, 14, 28); }); r(84, '0000111111110000'); r(154, '0100110101100101'); Z.fragezeichen(x, 76, 136, 34); },
      (x, w, h, Z) => { x.lineWidth = 4; for (let i = 0; i < 16; i++) x.strokeRect(54 + i * 15, 104, 13, 44); Z.klammer(x, 54, 292, 158, 16, true); Z.handText(x, '16', 173, 200, 48, 80); Z.kacheln(x, 390, 126, '7', 62); Z.klammer(x, 356, 424, 168, 12, true); Z.handText(x, '5', 390, 202, 48, 60); }] } },
  wood123: { name: 'Holztür', ort: 'Dezimalhof', min: 4, target: [0, 0, -29.8], bereich: { x: [-6, 6], z: [-32, -26], y: [-1, 4] }, auftrag: 'Öffne die Holztür zum Turm mit der Zahl der sieben Feuer.',
    ankunft: 'Sieben Feuer, sieben Stellen. Häng für jede 1 den Stein mit ihrem Wert an die Waage.',
    teile: [{ id: 'steine', text: 'Für jede brennende Lampe einen Stein anhängen', wenn: 'melde:steine', zaehler: 6, ziel: 'tuer:wood123', schimmer: ['ding:stein*'] }, { id: 'pruefen', text: 'Zahl prüfen, bis die Tür aufgeht', wenn: 'geloest', ziel: 'tuer:wood123', schimmer: ['ding:stein*'] }],
    frage: { text: 'Die Feuer zeigen 1 1 1 1 0 1 1. Welche Dezimalzahl ist das?', format: 'Hänge für jede 1 den Stein ihrer Stelle an.' },
    tipps: ['Welchen Wert hat die Stelle ganz rechts?', 'Schreib 64 32 16 8 4 2 1 unter die Ziffern.', '64, 32, 16 und 8 gehören dazu. Welche von 4, 2 und 1 auch?'],
    leucht: { an: 'welt', ort: [-3.85, 2.3, -31.44], unter: true, ry: 0, b: 1.4, text: ['Was zählt die Stelle ganz rechts?', 'Werte darunter schreiben'], bild: [
      (x, w, h, Z) => { [...'1111011'].forEach((b, i) => schale(x, 82 + i * 58, 132, 20, b === '1')); Z.fragezeichen(x, 430, 194, 24); },
      (x, w, h, Z) => { [...'1111011'].forEach((b, i) => { schale(x, 82 + i * 58, 128, 19, b === '1'); Z.handText(x, String(64 >> i), 82 + i * 58, 194, 42, 54); }); }] } },
  schach: { name: 'Schachfeld und Brunnen', ort: 'Binärplatz', min: 10, target: [12.6, 0, -22.6], ankunft: 'Schwarz ist 1, und in jeder Zeile und Spalte war die Zahl der schwarzen Figuren gerade. Dann hat der Wind eine Figur umgedreht, such sie.', bereich: PLATZ, danach: 'Zwei gekippte Figuren in derselben Zeile hätte die Prüfsumme der Zeile übersehen.',
    phasen: [
      { id: 'feld', lern: 'lern_paritaet', auftrag: 'Finde auf dem Binärplatz die eine Figur, die der Wind umgedreht hat.',
        teile: [{ id: 'merk', text: 'Ungerade Zeile und Spalte notieren', wenn: 'melde:merk', ziel: 'ding:feld', schimmer: ['ding:feld'], blatt: 'lern_paritaet' }, { id: 'drehen', text: 'Die Figur umdrehen und prüfen', wenn: 'melde:feld', ziel: 'ding:feld', schimmer: ['ding:feld'], blatt: 'lern_paritaet', frage: { text: 'Welche Figur steht in der ungeraden Zeile und in der ungeraden Spalte?', format: 'Klick sie an, dann prüfe.' } }],
        frage: { text: 'In welcher Zeile und welcher Spalte ist die Zahl der schwarzen Figuren ungerade?', format: 'Zähle und notiere am Rand: Klick rechts und unten auf die Tafeln.' },
        tipps: ['Zähle nur schwarze Figuren, Zeile für Zeile.', 'Eine Zeile und eine Spalte sind ungerade. Die gesuchte Figur steht, wo sie sich kreuzen.', 'Zeile 7 hat fünf schwarze Figuren. Welche Spalte hat auch eine ungerade Zahl?'],
        leucht: { an: 'welt', ort: [13.9, 0.05, -23.6], rx: -PI / 2, ry: -PI / 2, b: 1.8, text: ['Nur Schwarze zählen', 'ungerade Zeile, ungerade Spalte'], bild: [
          (x, w, h, Z) => { figuren(x, Z, w / 2, 118, '01001010', 50); for (const i of [1, 4, 6]) { const X = w / 2 + (i - 3.5) * 50; x.beginPath(); x.moveTo(X, 162); x.lineTo(X, 204); x.stroke(); } },
          (x, w, h, Z) => { x.strokeRect(96, 118, 320, 44); x.strokeRect(290, 58, 44, 164); x.save(); x.lineWidth = 9; Z.kreis(x, 312, 140, 15, true); x.restore(); Z.kreis(x, 312, 140, 34); }] } },
      { id: 'brunnen', auftrag: 'Lies die Nachricht auf dem Schachfeld und führe sie am Brunnen im Hof aus.',
        teile: [{ id: 'zeile7', text: 'Nachricht lesen und am Brunnen ausführen', wenn: 'geloest', ziel: 'ding:brunnen', schimmer: ['ding:druck*'], wohin: 'Brunnen', blatt: 'ascii_table' }],
        frage: { text: 'Welche Nachricht ergeben die sieben Zeilen?', format: 'Zeile 1 bis 6 sind schon umgerechnet. Lies Zeile 7 als Dualzahl.' },
        tipps: ['Die achte Figur jeder Zeile ist nur die Prüffigur. Wie viele gehören zum Zeichen?', 'Schwarz ist 1, weiß ist 0. Rechne die sieben Stellen in eine Dezimalzahl um, die ASCII-Tabelle nennt das Zeichen.', '0110111 ist 32 + 16 + 4 + 2 + 1. Welches Zeichen hat diese Nummer?'],
        leucht: { an: 'welt', ort: [0.0, 0.05, -21.5], rx: -PI / 2, ry: PI / 2, b: 1.8, text: ['Die ersten sieben lesen', 'dual, dezimal, ASCII'], bild: [
          (x, w, h, Z) => { figuren(x, Z, w / 2, 112, '01010010', 50); Z.klammer(x, 60, 402, 154, 24, true); Z.handText(x, '7', 231, 206, 52, 60); },
          (x, w, h, Z) => { [64, 32, 16, 8, 4, 2, 1].forEach((v, i) => { const X = 62 + i * 45; Z.handText(x, String(v), X, 84, 36, 44); Z.kreis(x, X, 136, 14); }); Z.arrow(x, 362, 136, 398, 136, 18); x.strokeRect(408, 84, 62, 100); for (const y of [110, 134, 158]) { x.lineWidth = 4; x.beginPath(); x.moveTo(420, y); x.lineTo(458, y); x.stroke(); } }] } },
    ] },
  ringe: { name: 'Drei Ringe', ort: 'Dezimalhof', min: 8, target: [3.2, 0, -21.6], bereich: HOF, lern: 'lern_hamming', auftrag: 'Finde in den drei Ringen im Hof den einen falschen Stein.',
    ankunft: 'Sieben Bit, drei Ringe: In jedem soll die Zahl der hellen Steine gerade sein. Ein Bit ist gekippt, finde es.',
    teile: [{ id: 'urteil', text: 'Ring A, B und C beurteilen', wenn: 'melde:urteil', zaehler: 3, ziel: 'ding:ringe', schimmer: ['ding:tafel*'] },
      { id: 'stein', text: 'Falschen Stein umdrehen', wenn: 'geloest', ziel: 'ding:ringe', schimmer: ['ding:stein*'], frage: { text: 'Welcher Stein liegt in allen ungeraden Ringen und in keinem geraden?', format: 'Klicke ihn an.' } }],
    frage: { text: 'Wie viele helle Steine liegen in Ring A, B und C?', format: 'Stelle je Ring ein: gerade oder ungerade.' },
    tipps: ['Jeder Ring hat vier Steine.', 'A enthält 1, 3, 5, 7. B enthält 2, 3, 6, 7. C enthält 4, 5, 6, 7.', 'B und C sind ungerade, A ist gerade. Welcher Stein liegt in B und C, aber nicht in A?'],
    leucht: { an: 'welt', ort: [2.3, 0.05, -21.75], rx: -PI / 2, b: 1.7, text: ['Vier Steine je Ring', 'In beiden, nicht im dritten'], bild: [
      (x, w, h, Z) => { Z.kreis(x, w / 2, 140, 82); for (const [a, b] of [[-46, -26], [40, -34], [-20, 40], [44, 30]]) Z.kreis(x, w / 2 + a, 140 + b, 14, true); },
      (x, w, h, Z) => { ringe3(x, Z, w / 2, 128); x.save(); x.lineWidth = 11; for (const [a, b] of [[128, 82], [96, 186]]) { x.beginPath(); x.moveTo(w / 2 + a, b - 24); x.lineTo(w / 2 + a, b + 6); x.moveTo(w / 2 + a, b + 23); x.lineTo(w / 2 + a, b + 24); x.stroke(); } x.restore(); }] } },
};
export const LOESUNGEN_BINAERPLATZ = {
  iron: '00101010. Im Buch steht 42 = 32 + 8 + 2, also brennen die Flammen unter 32, 8 und 2. Von links: 0 0 1 0 1 0 1 0.',
  kugeln: 'Läufe ausschreiben (leer, Kugel, leer …), jede Zeile ergibt 8: 00001000, 00011000, 00111100, 01111110, 11111111, 11100111, 01100110, 00111100. Zeile 1 und 2 liegen schon als Beispiel. Das Bild ist eine Flamme aus 35 Kugeln. Danach brennen die Schalen 1111011 = 123 für die Holztür.',
  rolle: '112 Bit. Jede Zeile auf dem kürzeren Weg: Bild 16 Bit oder Zahlen zu je 5 Bit. Die acht Zeilen kosten 5, 15, 16, 10, 16, 10, 16 und 16, zusammen 104. Dazu ein Merkbit je Zeile: 104 + 8 = 112. Zum Vergleich: nur Zahlen 150, nur Bild 128.',
  wood123: '123. Die Lampen an der Tür zeigen 1111011: 64 + 32 + 16 + 8 + 2 + 1. Nur der Stein 4 bleibt liegen, die anderen sechs kommen an die Waage.',
  schach: 'Schwarze Figuren zählen: Nur Zeile 7 (5 Stück) und Spalte 6 (1 Stück) sind ungerade. Die Figur im Kreuzungspunkt umdrehen: Aus 0110101 (Zeichen 5) wird 0110111 (Zeichen 7). Die Zeilen 1 bis 7 lauten jetzt SEITE 7. Am Brunnen im Dezimalhof die Seite 7 drücken.',
  ringe: 'Empfangen 0110001. Ring A (1, 3, 5, 7) hat 2 helle Steine, Ring B (2, 3, 6, 7) hat 3, Ring C (4, 5, 6, 7) hat 1. Also A gerade, B und C ungerade. B und C stören, A nicht: Das trifft nur auf Stein 6 zu. Berichtigt 0110011, Daten (3, 5, 6, 7) = 1011.',
};
