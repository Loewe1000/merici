// Krämerladen im Dezimalhof: Texte zum Schreibpult (strich) und zum Prüfrad (pruefrad). Aufbau wie in den anderen Dateien dieses Ordners, siehe index.js
export const DOCS_LADEN = {};
export const RELATED_LADEN = { strich: ['fund2', 'lern_strich'], pruefrad: ['ean_info', 'isbn_info'] };
export const SPRUECHE_LADEN = {};

// Eine Ziffer im Strichcode: sieben gleich breite Felder. an: Felder mit Strich
const felder = (x, X, Y, b, h, an) => { for (let i = 0; i < 7; i++) if (an[i] === '1') x.fillRect(X + i * b, Y, b, h); x.strokeRect(X, Y, 7 * b, h); };
const klecks = (x, X, Y, r) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? r * 0.55 : 0; x.beginPath(); x.ellipse(X + Math.cos(a) * d, Y + Math.sin(a) * d, r * (i ? 0.38 : 0.7), r * (i ? 0.34 : 0.66), a, 0, 7); x.fill(); } };
const zehner = s => (x, w, h, Z) => { Z.handText(x, s, 120, 116, 76, 140); klecks(x, 236, 114, 38); Z.arrow(x, 290, 116, 350, 116, 20); Z.handText(x, '? 0', 412, 114, 76, 116); x.beginPath(); x.moveTo(362, 156); x.lineTo(464, 156); x.stroke(); };
const zaehlen = (x, w, h, Z) => { x.beginPath(); x.moveTo(96, 140); x.lineTo(416, 140); for (let i = 0; i <= 10; i++) { const X = 96 + i * 32, l = i % 10 ? 12 : 24; x.moveTo(X, 140 - l); x.lineTo(X, 140 + l); } x.stroke(); Z.kreis(x, 288, 140, 12, true); Z.arrow(x, 292, 92, 412, 92, 20); };
const rad11 = (x, w, h, Z) => { const X = w / 2; Z.kreis(x, X, 114, 50); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.moveTo(X + Math.cos(a) * 50, 114 + Math.sin(a) * 50); x.lineTo(X + Math.cos(a) * 65, 114 + Math.sin(a) * 65); x.stroke(); } Z.handText(x, '11', X, 116, 62, 90); };
const nummer = (n, t) => ({ text: `Welches Zeichen steckt unter dem Klecks von Nummer ${n}?`, format: t });
const WAEHLEN = 'Wähle Gewichte und Rad, kurbele durch und stelle eine Ziffer oder X ein.';

export const SCHRITTE_LADEN = {
  strich: {
    name: 'Der zerrissene Strichcode', ort: 'Krämerladen', target: [-7.0, 0, -20.6], bereich: { x: [-9.6, 4], z: [-28, -13] }, lern: 'lern_strich',
    auftrag: 'Ergänze Emils Frachtbrief und stelle die vier Ziffern im Krämerladen links im Hof ein.',
    ankunft: 'Im Brunnen lag Emils Frachtbrief, vier Ziffern sind verwischt. Füll ihn aus, die Streifen verraten sie.',
    teile: [
      { id: 'brief', text: 'Frachtbrief aus dem Brunnen nehmen', wenn: 'gelesen:fund2', ziel: 'zettel:fund2', schimmer: ['zettel:fund2'] },
      { id: 'pult', text: 'Vier Ziffern am Pult einstellen', wenn: 'geloest', ziel: [-8.7, 1.4, -20.6], schimmer: [], blatt: 'fund2' }],
    frage: { text: 'Welche drei Ziffern fehlen unter den Streifen, und wie heißt die Prüfziffer?', format: 'Stelle vier Ziffern ein, von links nach rechts.' },
    tipps: ['Eine Ziffer ist sieben Felder breit.', 'Vergleiche das erste leere Kästchen mit der Mustertabelle.', 'Die erste ist 4. Mit allen drei Ziffern ist die Summe der zwölf 93. Was fehlt bis zum nächsten Zehner?'],
    leucht: { an: 'welt', ort: [-9.485, 2.3, -20.15], ry: Math.PI / 2, b: 0.76, text: ['Eine Ziffer ist\nsieben Felder breit', 'Kästchen für\nKästchen vergleichen'], bild: [
      (x, w, h, Z) => { felder(x, w / 2 - 126, 62, 36, 70, '1100110'); for (let i = 0; i < 7; i++) Z.handText(x, String(i + 1), w / 2 - 108 + i * 36, 156, 34, 34); },
      (x, w, h, Z) => { felder(x, 40, 76, 20, 78, '1101100'); Z.arrow(x, 198, 115, 250, 115, 20); for (let i = 0; i < 3; i++) { Z.handText(x, String(i), 286, 66 + i * 44, 38, 40); felder(x, 314, 50 + i * 44, 14, 32, ['1110010', '1100110', '1101100'][i]); } Z.kreis(x, 286, 154, 21); }] },
  },
  pruefrad: {
    name: 'Prüfrad', ort: 'Krämerladen', target: [-7.0, 0, -22.6], bereich: { x: [-9.6, -4], z: [-25, -18.5] }, lern: 'ean_info',
    auftrag: 'Finde am Prüfrad im Krämerladen die drei verklecksten Zeichen.',
    ankunft: 'Auf drei Waren ist ein Zeichen verkleckst. Das Prüfrad summiert, du sagst, was fehlt.',
    teile: [
      { id: 'n1', text: 'Nummer 1 prüfen', wenn: 'melde:nr1', ziel: 'ding:nummer1', schimmer: ['ding:nummer1', 'ding:kurbel', 'ding:walze1'], frage: nummer(1, 'Gewichte und Rad sind schon gewählt. Kurbele durch und stelle eine Ziffer ein.'),
        tipps: ['Was fehlt bis zum nächsten Zehner?', 'EAN: Die Prüfziffer ist der Abstand der Summe zum nächsten Zehner.', 'Die Summe ist 86. Was fehlt bis 90?'] },
      { id: 'n2', text: 'Nummer 2 prüfen', wenn: 'melde:nr2', ziel: 'ding:nummer2', schimmer: ['ding:nummer2', 'zettel:isbn_info'], blatt: 'isbn_info', frage: nummer(2, 'Das ist eine ISBN. Wie sie rechnet, steht rechts. Wähle danach Gewichte und Rad.'),
        tipps: ['Das ist eine ISBN. Sie rechnet anders als eine EAN.', 'ISBN: Die Prüfziffer ist der Rest bei 11. Ist der Rest 10, heißt sie X.', '208 = 18 · 11 + 10. Wie schreibt eine ISBN die 10?'], leucht: { text: ['ISBN: Rest beim\nTeilen durch 11', 'Rest 10\nheißt X'], bild: [rad11, (x, w, h, Z) => { Z.handText(x, '10', 150, 114, 84, 120); Z.arrow(x, 222, 114, 296, 114, 20); Z.handText(x, 'X', 366, 114, 92, 100); }] } },
      { id: 'n3', text: 'Nummer 3 prüfen', wenn: 'geloest', ziel: 'ding:nummer3', schimmer: ['ding:nummer3'], blatt: 'ean_info', frage: nummer(3, WAEHLEN),
        tipps: ['Was fehlt bis zum nächsten Zehner?', 'EAN: Der Klecks liegt mitten in der Nummer. Schau, welches Gewicht unter ihm steht.', 'Ohne Klecks sind es 73, und der Klecks zählt einfach. Was fehlt bis 80?'], leucht: { text: ['Was fehlt bis zum\nnächsten Zehner?', 'Welches Gewicht\nhat der Klecks?'], bild: [zehner('… +'), (x, w, h, Z) => { [1, 3, 1, 3].forEach((g, i) => { Z.handText(x, String(g), 118 + i * 92, 58, 52, 70); if (i === 2) klecks(x, 302, 130, 27); else x.strokeRect(101 + i * 92, 108, 34, 44); }); }] } }],
    leucht: { an: 'welt', ort: [-9.485, 2.0, -23.94], ry: Math.PI / 2, b: 0.98, unter: true, text: ['Was fehlt bis zum\nnächsten Zehner?', 'Zähl von der Summe\nbis zur Null'], bild: [zehner('86 +'), zaehlen] }, // Nummer 2 und 3 haben eigene Bilder
  },
};

export const LOESUNGEN_LADEN = {
  strich: '4637. Gefragt sind die Ziffern 9, 11, 12 und 13 der Nummer 2 315809 149637. Probe mit der Prüfziffer: Die ersten zwölf Ziffern ergeben mit den Gewichten 1 und 3 die Summe 93, bis 100 fehlen 7.',
  pruefrad: '4X7, jede Nummer wird einzeln geprüft. 1. EAN 400613380009▪: gewichtete Summe 86, bis 90 fehlen 4. 2. ISBN 3-446-19309-▪: Summe 208 = 18 · 11 + 10, Rest 10 schreibt man X. 3. EAN 978300▪005124: Summe ohne Klecks 73, der Platz zählt einfach, bis 80 fehlen 7.',
};
