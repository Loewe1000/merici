// Texte zu allen Stationen im Gewölbe: Schlüsselbund-Maschine (chest25), Geheimzeichen (chest2), Regale (regale), Belagerung (burgen), Werkbank und Eulentafel (bench, owl), Gutachten, Eulen-Wappen, Vigenère (chest517)
import { F, parchment, wrap } from '../content.js';
import { WAHL } from './finale.js';

const TINTE = '#2e1a08', ROT = '#8a1c0c';
function kopf(ctx, W, t, y = 120, s = 58) { ctx.fillStyle = '#3b220d'; ctx.textBaseline = 'alphabetic'; do ctx.font = `${s}px ${F.black}`; while (ctx.measureText(t).width > W * 0.84 && --s > 20); ctx.fillText(t, (W - ctx.measureText(t).width) / 2, y); ctx.strokeStyle = 'rgba(59,34,13,0.5)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(W * 0.22, y + 26); ctx.quadraticCurveTo(W * 0.5, y + 32, W * 0.78, y + 24); ctx.stroke(); }
const absatz = (ctx, t, x, y, b, s, { font = F.body, farbe = TINTE, z = 1.28 } = {}) => { ctx.fillStyle = farbe; ctx.font = `${s}px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; return wrap(ctx, t, x, y, b, s * z); };
// Nummer im Kreis links neben dem Absatz
const punkt = (ctx, n, x, y, r = 25) => { ctx.fillStyle = ROT; ctx.beginPath(); ctx.arc(x, y - 14, r, 0, 7); ctx.fill(); ctx.fillStyle = '#f4e3b8'; ctx.font = `bold 34px ${F.mono}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, x, y - 12); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; };
function gitter(ctx, x, y, zeilen, c, h, stil) { zeilen.forEach((z, r) => [...z].forEach((b, s) => { const [bg, fg, f] = stil(r, s); ctx.fillStyle = bg; ctx.fillRect(x + s * c, y + r * h, c, h); ctx.strokeStyle = 'rgba(60,30,10,.65)'; ctx.lineWidth = 2.5; ctx.strokeRect(x + s * c, y + r * h, c, h); ctx.fillStyle = fg; ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b, x + s * c + c / 2, y + r * h + h / 2 + 3); })); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }

export const DOCS_GEWOELBE = {
  gw_wort: { title: 'Berts Karte', aspect: 0.72, W: 900, area: 'Burghof', modul: 's1', nur: 'chest25', pin: [0.05, 0.12, 0.9, 0.5], draw(ctx, W, H) {
    parchment(ctx, W, H, 23); ctx.fillStyle = ROT; ctx.textAlign = 'center'; ctx.font = `bold 76px ${F.mono}`; ctx.fillText('SCHLUESSEL KAMIN', W / 2, 190); ctx.textAlign = 'left';
    absatz(ctx, 'Nach dem zweiten Wort sind meine Regale sortiert.', 110, 320, W - 220, 66, { font: F.hand, farbe: '#5a1d0c', z: 1.1 }); absatz(ctx, 'Bert', W - 250, 520, 200, 70, { font: F.hand, farbe: '#5a1d0c' }); } },
  pig_karte: { title: 'Berts Zeichenkarte', aspect: 0.8, W: 900, area: 'Burghof', modul: 's3', nur: 'chest2', pin: [0.05, 0.12, 0.9, 0.7], draw(ctx, W, H) {
    parchment(ctx, W, H, 29); let y = absatz(ctx, 'ZWEI Gitter, ZWEI noch einmal mit Punkten: Mehr brauchte Emil nicht, um meine Zeichen zu lesen.', 110, 180, W - 220, 62, { font: F.hand, farbe: '#5a1d0c', z: 1.1 });
    y = absatz(ctx, 'Einen Schlüssel gab es nie.', 110, y + 30, W - 220, 62, { font: F.hand, farbe: ROT, z: 1.1 }); absatz(ctx, 'Bert', W - 250, y + 20, 200, 70, { font: F.hand, farbe: '#5a1d0c' }); } },
  gw_spalten: { title: 'Der Spaltentausch', aspect: 1.12, W: 1100, area: 'Burghof', modul: 's1', nur: 'regale', lern: true, pin: [0.05, 0.13, 0.9, 0.5], draw(ctx, W, H) {
    parchment(ctx, W, H, 41); kopf(ctx, W, 'Der Spaltentausch'); let y = absatz(ctx, 'Die Zahlen sagen, wann der Buchstabe im Alphabet an der Reihe ist: B, G, R, U.', 100, 214, W - 200, 44);
    const c = 92, h = 74, x = 110, y0 = y + 4; gitter(ctx, x, y0, ['BURG', '1432', 'TREF', 'FENU', 'MACH', 'TUHR'], c, h, r => (r === 0 ? ['#4a2a12', '#ffe7b0', `bold 52px ${F.mono}`] : r === 1 ? ['rgba(255,240,200,.65)', ROT, `bold 40px ${F.mono}`] : ['rgba(255,245,215,.35)', TINTE, `bold 46px ${F.mono}`]));
    const x2 = 570; absatz(ctx, 'Verschickt wird Spalte für Spalte, von 1 bis 4:', x2, y0 + 40, W - x2 - 90, 42); ['TFMT', 'FUHR', 'ENCH', 'REAU'].forEach((t, i) => { ctx.fillStyle = ROT; ctx.font = `bold 40px ${F.mono}`; ctx.fillText(`${i + 1}`, x2, y0 + 208 + i * 64); ctx.fillStyle = TINTE; ctx.font = `bold 54px ${F.mono}`; ctx.fillText(t, x2 + 60, y0 + 210 + i * 64); });
    y = absatz(ctx, 'Zum Lesen stellst du jede Spalte wieder unter ihre Zahl und liest Zeile für Zeile: TREFFEN UM ACHT UHR.', 100, y0 + 6 * h + 66, W - 200, 44); absatz(ctx, 'Merke: Buchstaben umstellen heißt Transposition.', 100, y + 18, W - 200, 48, { farbe: ROT }); } },
  vig_wort: { title: 'Der Schlüsselzettel', aspect: 0.6, W: 900, area: 'Burghof', modul: 's4', pin: [0.05, 0.12, 0.9, 0.6], draw(ctx, W, H) {
    parchment(ctx, W, H, 46); ctx.fillStyle = TINTE; ctx.textAlign = 'center'; ctx.font = `bold 92px ${F.mono}`; ctx.fillText('VFKOXHVVHO', W / 2, 180); ctx.fillText('ZRUW EXUJ', W / 2, 290); ctx.textAlign = 'left';
    absatz(ctx, 'Mit Caesar verschoben, Schlüssel\u00a03. Bert', 110, 420, W - 200, 60, { font: F.hand, farbe: '#5a1d0c', z: 1.05 }); } },
  vig_brief: { title: 'Bert über Vigenère', aspect: 1, W: 1100, area: 'Burghof', modul: 's4', pin: [0.05, 0.2, 0.9, 0.5], draw(ctx, W, H) {
    parchment(ctx, W, H, 88); kopf(ctx, W, 'Und ohne Schlüsselwort?'); let y = absatz(ctx, 'Dreihundert Jahre lang galt Vigenère als nicht zu knacken. Charles Babbage und Friedrich Kasiski fanden um 1860 doch einen Weg:', 100, 222, W - 200, 42) + 14;
    for (const [n, t] of [['1', 'Suche Buchstabenfolgen, die sich im Geheimtext wiederholen. An der Maschine steht zweimal LVY, im Abstand 24.'], ['2', 'Der Abstand ist meist ein Vielfaches der Schlüssellänge. BURG hat vier Buchstaben, und 24 ist 6 mal 4.'], ['3', 'Bei Länge 4 ist jeder vierte Buchstabe gleich verschoben. Das ist wieder Caesar, und dort hilft Zählen.']]) { punkt(ctx, n, 118, y); y = absatz(ctx, t, 168, y, W - 268, 42) + 14; }
    absatz(ctx, 'Nächstes Mal nehme ich ein längeres Wort. Bert', 100, y + 32, W - 200, 50, { font: F.hand, farbe: '#5a1d0c', z: 1.05 }); } },
};
export const RELATED_GEWOELBE = { chest25: [], chest2: ['pig_info'], regale: ['gw_wort', 'gw_spalten'], burgen: ['fund3'], bench: ['freq_info', 'lern_haeuf'], owl: ['freq_info', 'perm_info'], gutachten: ['fund4'], vig: ['vig_wort', 'lern_vig'], chest517: [] };

export const SPRUECHE_GEWOELBE = {
  chest25: 'Alle Schlüssel probiert, das nennt man Brute Force. Bei 25 reicht dafür eine Kurbel. Das zweite Wort würde ich mir merken.',
  regale: 'Kein Buchstabe war ersetzt, alle standen nur am falschen Platz. Ohne Schlüsselwort hättest du 120 Reihenfolgen schieben müssen.',
  burgen: `Alle gefallen, in einer Nacht. Drüben steht noch eine Burg, die hat ${WAHL.sym.includes(2) ? '26!' : '26 · 25 · 24 · … · 1'} Schlüssel. Mit Probieren wird Emil da nicht fertig.`,
  bench: 'Platz 1 stimmt fast immer. Bei den Plätzen danach helfen in echten Texten eher die Wortbilder.',
  owl: 'Und da fällt auch die letzte Burg. Viele Schlüssel sind nötig. Genug sind sie nicht.',
};

// ---------------------------------------------------------------- Zeichnungen der Leuchtschrift (512 x 320, oben 60 bis 205 frei, darunter steht der Text)
const kreuzTausch = (x, Z) => { for (let i = 0; i < 5; i++) x.strokeRect(116 + i * 58, 88, 44, 112); Z.arrow(x, 138, 78, 254, 78, 18, 0.22); Z.arrow(x, 254, 208, 138, 208, 18, 0.22); };
const wortZiffer = (x, w, h, Z) => { Z.kacheln(x, 200, 116, 'DREI', 46); Z.arrow(x, 308, 116, 352, 116, 10); Z.handText(x, '3', 392, 118, 60, 60); };
const saeulen = (x, H, x0 = 130, b = 40) => H.forEach((h, i) => x.strokeRect(x0 + i * (b + 14), 166 - h * 0.8, b, h * 0.8));
const zelle = (x, cx, cy, s) => { x.beginPath(); x.moveTo(cx + s, cy - s); x.lineTo(cx + s, cy + s); x.lineTo(cx - s, cy + s); x.stroke(); };
const raute = (x, cx, cy, s) => { x.beginPath(); x.moveTo(cx - s, cy); x.lineTo(cx + s, cy); x.moveTo(cx, cy - s); x.lineTo(cx, cy + s); x.stroke(); };
const PI = Math.PI;

// Teilschritte, Fragen und Tipps. Die Meldungen (melde:…) kommen aus raum/gewoelbe.js, mech/cipher.js und mech/bench.js
// Was die Führung vom Stand der Geräte wissen muss: Burg, die dran ist, und die laufende Frage der Vigenère-Maschine
export const mitZeichen = WAHL.sym.includes(3); // Ohne die Freimaurer-Schrift gibt es die Burg der Geheimzeichen nicht
export const mitZaehler = WAHL.sym.includes(2), VIELE = mitZaehler ? '26!' : '26 · 25 · 24 · … · 1'; // Ohne die Häufigkeitsanalyse steht kein Zählbrett auf dem Wagen, und das Ausrufezeichen hat noch niemand erklärt
export const LAUF = { burg: 0, tafel: [0, 1, 2, 3].map(() => ({ ort: [0, 0, 0], ry: 0 })), vig: null };

// Leuchtschrift der Roten Halle: an der leeren Tafel neben der Burg, die dran ist (Platz trägt raum/gewoelbe.js in LAUF.tafel ein)
const malZwei = (x, w, h, Z) => { Z.schluessel(x, 150, 104, 42); Z.kreuz(x, 236, 104, 13); x.beginPath(); x.moveTo(280, 66); x.lineTo(336, 66); x.lineTo(284, 140); x.lineTo(338, 140); x.lineTo(280, 66); x.stroke(); Z.handText(x, '2', 366, 104, 60, 50); };
const BURG = [ // je Burg eigene Tipps
  { text: ['Wie viele Schlüssel\nhatte die Maschine?', 'Anzahl mal 2 Minuten,\nhöchstens 480'], bild: [(x, w, h, Z) => { for (let i = 0; i < 26; i++) { const a = i * PI / 13; x.beginPath(); x.moveTo(210 + Math.cos(a) * 34, 106 + Math.sin(a) * 34); x.lineTo(210 + Math.cos(a) * 52, 106 + Math.sin(a) * 52); x.stroke(); } Z.fragezeichen(x, 332, 106, 46); }, malZwei],
    tipps: ['Wie viele Schlüssel hast du an der Maschine in der Schlüsselkammer gezählt?', '25 Schlüssel, je 2 Minuten. Wer schafft das in 480 Minuten?', 'Der Schlüsselbund probiert alle 25 Schlüssel in 50 Minuten.'] },
  { text: ['Jeder Umfang\nist ein Schlüssel', 'Von 2 bis 24,\nbeide zählen mit'], bild: [(x, w, h, Z) => { x.strokeRect(222, 56, 68, 112); for (const y of [76, 106, 136]) { x.beginPath(); x.moveTo(222, y + 14); x.lineTo(290, y - 6); x.stroke(); } Z.arrow(x, 176, 100, 336, 100, 20, -0.5); }, (x, w, h, Z) => { Z.handText(x, '2, 3, 4 … 24', 256, 100, 84, 340); }],
    tipps: ['Der Schlüssel ist der Umfang des Stabs. Welche Umfänge kommen infrage?', 'Von 2 bis 24, beide zählen mit. Dann mal 2 Minuten.', 'Rechne 24 minus 2 und zähle die 2 mit. Der Schlüsselbund schafft das in einer Nacht.'] },
  { text: ['Gibt es überhaupt\neinen Schlüssel?', 'Wer die Tabelle kennt,\nliest sofort'], bild: [(x, w, h, Z) => { Z.schloss(x, 214, 118, 54); Z.fragezeichen(x, 332, 112, 46); }, (x, w, h, Z) => { zelle(x, 170, 104, 34); Z.arrow(x, 224, 104, 296, 104, 20); Z.auge(x, 356, 104, 44); }],
    tipps: ['Gibt es hier überhaupt einen geheimen Schlüssel?', 'Die Tabelle ist für alle gleich. Wer muss nur das Verfahren kennen?', 'Ohne geheimen Schlüssel ist die Zahl 0. Dann genügt der Kenner.'] },
  { text: ['Erst 5 zur Wahl,\ndann noch 4', '5 · 4 · 3 · 2 · 1,\ndann mal 2 Minuten'], bild: [(x, w, h, Z) => { for (let i = 0; i < 5; i++) x.strokeRect(122 + i * 56, 56, 42, 96); Z.kreuz(x, 143, 104, 14); Z.fragezeichen(x, 199, 104, 26); }, malZwei],
    tipps: ['Für die erste Stelle hast du 5 Spalten zur Wahl. Wie viele für die zweite?', 'Rechne 5 · 4 · 3 · 2 · 1, dann mal 2 Minuten.', '120 Schlüssel dauern 240 Minuten, die Nacht hat 480. Wer schafft das?'] }].filter((_, i) => i !== 2 || mitZeichen).map((b, i) => ({ tipps: b.tipps, leucht: { an: 'station', b: 1.3, unter: true, text: b.text, bild: b.bild, get ort() { return LAUF.tafel[i].ort; }, get ry() { return LAUF.tafel[i].ry; } } }));

// Über zwei Zeilen Schrift bleibt weniger Platz: Zeichnung verkleinert nach oben
const knapp = l => ({ ...l, bild: l.bild.map((f, i) => (l.text[i].includes('\n') ? (x, w, h, Z) => { x.save(); x.translate(w * 0.13, 8); x.scale(0.74, 0.74); f(x, w, h, Z); x.restore(); } : f)) });

export const SCHRITTE_GEWOELBE = {
  chest25: { name: 'Schlüsselbund-Maschine', ort: 'Schlüsselkammer', auftrag: 'Knacke den Caesar-Text an der Maschine in der Schlüsselkammer.', target: [-40.65, 0, -13.5], bereich: { x: [-42.4, -35.5], z: [-15.3, -12.5] }, lern: 'lern_raum',
    ankunft: 'Emil hat einen Caesar-Text abgefangen, aber der Schlüssel fehlt. Das hält ihn nicht auf.',
    leucht: knapp({ an: 'station', ort: [1.2, 0.37, -0.025], b: 0.6, unter: true, text: ['Klingt es\nnach Deutsch?', 'Weiterdrehen,\njede Zeile lesen'], bild: [
      (x, w, h, Z) => { x.beginPath(); x.moveTo(88, 128); x.quadraticCurveTo(120, 88, 146, 104); x.quadraticCurveTo(172, 88, 204, 128); x.quadraticCurveTo(146, 180, 88, 128); x.quadraticCurveTo(146, 142, 204, 128); x.stroke(); for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(196, 128, 34 + i * 20, -0.5, 0.5); x.stroke(); } Z.handText(x, 'XQV?', 350, 96, 62, 130); Z.handText(x, 'WIR!', 350, 168, 62, 130); Z.kreuz(x, 440, 96, 15); Z.haken(x, 440, 168, 17); },
      (x, w, h, Z) => { Z.kreis(x, 150, 132, 54); Z.kreis(x, 150, 132, 9, true); x.beginPath(); x.moveTo(150, 132); x.lineTo(192, 100); x.stroke(); Z.arrow(x, 86, 90, 214, 90, 20, -0.42); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(280, 80 + i * 36); x.lineTo(400, 80 + i * 36); x.stroke(); } Z.arrow(x, 432, 76, 432, 196, 20); }] }),
    teile: [
      { id: 'zeile', text: 'Den Text knacken', wenn: 'melde:zeile', ziel: 'ding:kurbel', schimmer: ['ding:kurbel', 'ding:protokoll'] },
      { id: 'zahl', text: 'Die Schlüssel zählen', wenn: 'geloest', ziel: [-40.5, 1.3, -14.7], schimmer: ['ding:walze*', 'ding:hebel'],
        leucht: knapp({ an: 'station', ort: [1.2, 0.37, -0.025], b: 0.6, unter: true, text: ['Welche Zeile gleicht\ndem Geheimtext?', 'Dieser Schlüssel\nzählt nicht mit'], bild: [
          (x, w, h, Z) => { Z.kacheln(x, 150, 132, 'XQV', 50); Z.arrow(x, 238, 132, 296, 132, 20); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(320, 80 + i * 36); x.lineTo(430, 80 + i * 36); x.stroke(); } Z.fragezeichen(x, 468, 132, 34); },
          (x, w, h, Z) => { Z.kreis(x, 236, 84, 26); for (let i = 0; i < 9; i++) Z.schluessel(x, 150 + i * 22, 146 + Math.sin(i / 8 * PI) * 22, 30, PI / 2 + (4 - i) * 0.14); Z.fragezeichen(x, 388, 134, 40); Z.arrow(x, 366, 158, 336, 166, 16); }] }), frage: { text: 'Wie viele der 26 Schlüssel (0 bis 25) verändern den Text?', format: 'Stelle zwei Ziffern ein und zieh den Hebel.' }, tipps: ['Vergleiche die Zeilen mit dem Geheimtext ganz oben. Welche sieht genauso aus?', 'Schlüssel 0 lässt alles, wie es ist. Er zählt nicht mit.', '26 Schlüssel gibt es, einer ist wirkungslos. Wie viele bleiben?'] }],
    frage: { text: 'Welcher Schlüssel macht daraus Deutsch?', format: 'Dreh die Kurbel und klick die deutsche Zeile an.' },
    tipps: ['Lies jede neue Zeile laut. Klingt sie nach Deutsch?', 'Der Schlüssel ist größer als 5. Dreh weiter und achte auf bekannte Wörter.', 'Die deutsche Zeile beginnt mit SCHL.'] },

  chest2: { name: 'Geheimzeichen', ort: 'Zeichenkammer', auftrag: 'Übersetze die vier Zeichen am Steinschloss in der Zeichenkammer.', target: [-43.7, 0, -13.9], bereich: { x: [-45.5, -42.9], z: [-15.3, -12.5] },
    ankunft: 'Vier seltsame Zeichen stehen auf dem Schloss. Was sie bedeuten, hat jemand in dieser Kammer hinterlassen.',
    leucht: knapp({ an: 'station', ort: [1.02, 0.52, -0.025], b: 0.75, unter: true, text: ['Die Linien\nsind das Zeichen', 'Punkt: zweites Gitter'], bild: [
      (x, w, h, Z) => { raute(x, 160, 132, 26); x.strokeStyle = '#fff'; for (const [a, b] of [[-26, -78], [26, -78], [-26, 26], [26, 26]]) { x.beginPath(); x.moveTo(160 + a, 132 + b); x.lineTo(160 + a, 132 + b + 52); x.stroke(); } for (const [a, b] of [[-78, -26], [-78, 26], [26, -26], [26, 26]]) { x.beginPath(); x.moveTo(160 + a, 132 + b); x.lineTo(160 + a + 52, 132 + b); x.stroke(); } Z.handText(x, 'A', 108, 80, 50, 60); Z.arrow(x, 250, 100, 320, 118, 20, -0.15); zelle(x, 384, 128, 34); Z.handText(x, 'A', 440, 128, 44, 50); },
      (x, w, h, Z) => { zelle(x, 150, 134, 38); Z.kreis(x, 150, 134, 9, true); Z.arrow(x, 212, 134, 286, 134, 22); for (const q of [340, 396]) { x.beginPath(); x.moveTo(q, 62); x.lineTo(q, 206); x.stroke(); } for (const q of [106, 162]) { x.beginPath(); x.moveTo(296, q); x.lineTo(440, q); x.stroke(); } for (let i = 0; i < 9; i++) Z.kreis(x, 316 + (i % 3) * 52, 84 + Math.floor(i / 3) * 50, 5, true); }] }),
    teile: [
      { id: 'gitter', text: 'Herausfinden, was die Zeichen bedeuten', wenn: z => ['pig_info', 'pig_g1', 'pig_g2', 'pig_g3', 'pig_g4'].some(z.gelesen), ziel: 'zettel:pig_g1', schimmer: ['zettel:pig_g1', 'zettel:pig_g2', 'zettel:pig_g3', 'zettel:pig_g4', 'zettel:pig_info'], frage: { text: 'Was bedeuten die vier Zeichen?', format: 'Sieh dich in der Kammer um oder rechts auf dem Brett.' } },
      { id: 'walzen', text: 'Die Zeichen übersetzen', wenn: 'melde:walzen', zaehler: 4, ziel: 'ding:walze1', schimmer: ['ding:walze*'] },
      { id: 'pruefen', text: 'Das Schloss öffnen', wenn: 'geloest', ziel: 'ding:hebel', schimmer: ['ding:hebel'] }],
    frage: { text: 'Welches Wort steht in Geheimzeichen da?', format: 'Stelle unter jedes Zeichen einen Buchstaben ein.' },
    tipps: ['Die Linien um einen Buchstaben sind sein Zeichen.', 'Ein Punkt heißt: zweites Gitter derselben Form.', 'Es ist ein Zahlwort und beginnt mit Z.'] },

  regale: { name: 'Fünf Regale', ort: 'Weinkeller', auftrag: 'Bring die fünf Regale im Weinkeller in die richtige Reihenfolge und lies, was dort steht.', target: [-38.9, 0, -19.4], bereich: { x: [-45.5, -35.5], z: [-25.5, -15.7] }, lern: 'gw_spalten',
    ankunft: 'Bert hat eine Nachricht auf fünf Regale verteilt, ein Regal je Spalte. Das Schlüsselwort heißt KAMIN.',
    leucht: knapp({ an: 'station', ort: [-0.65, 3.84, 0.352], b: 1.24, text: ['Nur die Spalten\nsind vertauscht', 'Regal 1 unter die 1'], bild: [
      (x, w, h, Z) => kreuzTausch(x, Z),
      (x, w, h, Z) => { Z.kacheln(x, 216, 88, 'A', 54); Z.handText(x, '1', 216, 134, 46, 50); Z.arrow(x, 330, 178, 262, 178, 20); x.strokeRect(184, 156, 64, 60); Z.handText(x, '1', 216, 188, 50, 50); x.strokeRect(350, 156, 50, 60); Z.handText(x, '1', 375, 188, 50, 50); }] }),
    teile: [
      { id: 'rang', text: 'Das Schlüsselwort auswerten', wenn: 'melde:rang', ziel: 'ding:tafel2', schimmer: ['ding:tafel*'],
        leucht: { text: ['Wer steht im Alphabet\nam weitesten vorn?', 'A, B, C und so weiter\ndurchgehen'], bild: [
          (x, w, h, Z) => { Z.kacheln(x, 226, 112, 'KAMIN', 46); Z.fragezeichen(x, 392, 112, 34); },
          (x, w, h, Z) => { Z.handText(x, 'A  B  C  D  E', 256, 100, 54, 300); Z.arrow(x, 112, 146, 404, 146, 20); }] } },
      { id: 'folge', text: 'Die Regale ordnen', wenn: 'melde:gestellt', ziel: 'ding:regal3', schimmer: ['ding:regal*'], frage: { text: 'In welcher Reihenfolge standen die Regale?', format: 'Klick zwei Regale an, um sie zu tauschen.' }, tipps: ['Kein Buchstabe wurde ersetzt, nur die Spalten stehen falsch.', 'Regal 1 gehört unter den Buchstaben mit der 1. Danach liest du quer.', 'Von links stehen die Regale 3, 1 und 4. Welche zwei fehlen?'] },
      { id: 'kruege', text: 'Tun, was die Botschaft verlangt', wenn: 'geloest', ziel: 'ding:hahn2', schimmer: ['ding:hahn*'],
        frage: { text: 'Wie viel Maß gehört in welchen Krug?', format: 'Jeder Klick auf einen Hahn füllt ein Maß.' },
        tipps: ['Lies quer über alle fünf Regale. Was steht in der ersten Zeile?', 'Vor LINKS, MITTE und RECHTS steht jeweils ein Zahlwort. Das X am Ende füllt nur auf.', 'ZWEI LINKS, FUENF MITTE. Was steht vor RECHTS?'],
        leucht: knapp({ an: 'station', ort: [-3.32, 2.42, 7.32], ry: PI, b: 1.24, text: ['Zeile für Zeile lesen', 'Die Zahl steht\nvor dem Ort'], bild: [
          (x, w, h, Z) => { for (let i = 0; i < 5; i++) x.strokeRect(116 + i * 58, 72, 44, 134); Z.arrow(x, 96, 104, 428, 104, 22); Z.arrow(x, 96, 158, 428, 158, 22); },
          (x, w, h, Z) => { Z.handText(x, 'EINS', 128, 128, 66, 110); Z.arrow(x, 200, 130, 292, 130, 22); x.beginPath(); x.moveTo(336, 78); x.lineTo(396, 78); x.moveTo(346, 80); x.quadraticCurveTo(352, 104, 332, 122); x.quadraticCurveTo(316, 170, 344, 196); x.lineTo(388, 196); x.quadraticCurveTo(416, 170, 400, 122); x.quadraticCurveTo(380, 104, 386, 80); x.moveTo(406, 126); x.quadraticCurveTo(446, 132, 408, 172); x.stroke(); }] }) }],
    frage: { text: 'Welche Nummer bekommt jeder Buchstabe von KAMIN?', format: '⟦Klick auf eine Tafel oder tippe die Nummer, dann prüf sie.|Tipp auf eine Tafel, bis ihre Nummer stimmt. Dann prüf sie.⟧' },
    tipps: ['Welcher Buchstabe aus KAMIN kommt im Alphabet zuerst?', 'Geh das Alphabet durch: A, B, C und so weiter. Welche Buchstaben davon stecken in KAMIN?', 'Erst A, dann I, dann K. Welche zwei bleiben?'] },

  burgen: { name: 'Belagerte Burgen', ort: 'Rote Halle', auftrag: 'Finde heraus, womit Emil jede Burg in der Roten Halle knackt.', target: [-29.5, 0, -21.6], bereich: { x: [-34.5, -24.5], z: [-25.5, -12.5] },
    ankunft: 'Jede Burg steht für ein Verfahren. Emil hat einen Angriffsplan, aber fertig ist er nicht.',
    teile: [
      { id: 'plan', text: 'Emils Angriffsplan finden', wenn: 'gelesen:fund3', ziel: 'zettel:fund3', schimmer: ['zettel:fund3'] },
      { id: 'burgen', text: 'Die Burgen angreifen', wenn: 'melde:burgen', zaehler: mitZeichen ? 4 : 3, get nr() { return LAUF.burg; }, get leucht() { return BURG[LAUF.burg].leucht; }, get tipps() { return BURG[LAUF.burg].tipps; }, ziel: 'ding:burg', get wohin() { return LAUF.burg ? 'Nächste Burg' : 'Erste Burg'; }, schimmer: ['ding:burg', 'ding:bord'] }],
    frage: { text: 'Wie viele Schlüssel gibt es, und womit kommt Emil zuerst hinein?', format: 'Stell eine Figur und einen Zahlenstein auf, dann greif an.' },
    tipps: ['Der Angriffsplan liegt auf dem Lesepult in der Roten Halle.', 'Folge der Lichtspur bis zum Pult.', 'Stell dich vor das Pult und klick den Plan an.'] },

  bench: { name: 'Werkbank zum Zählen', ort: 'Zählstube', auftrag: 'Zähle an der Werkbank in der Zählstube, welche Buchstaben im Geheimtext am häufigsten sind.', target: [-20.9, 0, -19], bereich: { x: [-23.5, -19.1], z: [-20.8, -12.5] }, lern: 'lern_haeuf',
    ankunft: 'Hier ist jeder Buchstabe beliebig vertauscht, Probieren dauert ewig. Aber mancher Buchstabe verrät sich auch verkleidet.',
    leucht: { an: 'station', ort: [1.4, 0.4, -0.045], b: 0.6, unter: true, text: ['Wer kommt am\nhäufigsten vor?', 'Irgendeins legen,\ndann kurbeln'], bild: [
      (x, w, h, Z) => { saeulen(x, [38, 62, 28, 104, 50]); Z.handText(x, 'E', 306, 56, 46, 50); Z.fragezeichen(x, 344, 56, 20); },
      (x, w, h, Z) => { x.strokeRect(140, 84, 60, 60); Z.handText(x, 'E', 170, 60, 40, 50); x.beginPath(); x.arc(330, 112, 46, 0, 7); x.moveTo(330, 112); x.lineTo(384, 74); x.stroke(); Z.arrow(x, 226, 116, 272, 116, 12); }] },
    teile: [
      { id: 'zaehlen', text: 'Den Text auszählen', wenn: 'melde:gezaehlt', ziel: 'ding:kurbel', schimmer: ['ding:plaettchen', 'ding:kurbel'] },
      { id: 'ordnen', text: 'Die Säulen ordnen', wenn: 'melde:geordnet', ziel: 'ding:ordnen', schimmer: ['ding:ordnen'], frage: { text: 'Welche fünf kommen am häufigsten vor?', format: 'Klick auf Ordnen.' } },
      { id: 'zuordnen', text: 'Fünf Plättchen zuordnen', wenn: 'geloest', ziel: [-19.9, 1.4, -19], schimmer: ['ding:faecher'], frage: { text: 'Welche Geheimbuchstaben stehen für E, N, I, S, R?', format: 'Klick die Plättchen der Reihe nach an, erst das für E.' }, tipps: ['Der häufigste Geheimbuchstabe steht wohl für den häufigsten deutschen.', 'Nach dem Ordnen von links nach rechts ablegen.', 'I unter E, D unter N, U unter I. Q und G bleiben übrig, Q ist häufiger.'],
        leucht: { text: ['Wer kommt am\nhäufigsten vor?', 'Nach dem Ordnen\nvon links ablegen'], bild: [
          (x, w, h, Z) => { saeulen(x, [38, 62, 28, 104, 50]); Z.handText(x, 'E', 306, 56, 46, 50); Z.fragezeichen(x, 344, 56, 20); },
          (x, w, h, Z) => { x.translate(0, -26); saeulen(x, [96, 74, 60, 50, 34], 126); for (let i = 0; i < 5; i++) Z.arrow(x, 146 + i * 54, 170, 146 + i * 54, 190, 9); }] } }],
    frage: { text: 'Welcher Geheimbuchstabe steht wohl für E?', format: 'Leg ein Plättchen und dreh die Kurbel zum Zählen.' },
    tipps: ['Der häufigste Geheimbuchstabe steht wohl für den häufigsten deutschen.', 'Jede Vermutung ist erlaubt. Leg irgendein Plättchen unter das E und kurble.', 'Dreh die Kurbel weiter, bis der ganze Text gezählt ist.'] },

  owl: { name: 'Eulentafel', ort: 'Eulenkammer', auftrag: 'Ergänze an der Tafel in der Eulenkammer die fehlenden Buchstaben und lies den Code.', target: [-16.6, 0, -18.4], bereich: { x: [-18.9, -14.5], z: [-20.8, -12.5] },
    ankunft: 'Deine fünf Buchstaben sind schon eingesetzt. Für den Rest musst du raten, aber klug.',
    leucht: { an: 'station', ort: [-1.6, 0.3, -0.34], b: 0.56, unter: true, text: ['Kurze Wörter zuerst', 'Zahlwörter suchen'], bild: [
      (x, w, h, Z) => { Z.kacheln(x, 256, 98, ' EN', 56); x.strokeRect(164, 70, 56, 56); Z.kacheln(x, 256, 176, ' IR', 56); x.strokeRect(164, 148, 56, 56); },
      (x, w, h, Z) => { Z.kacheln(x, 214, 134, 'SIE EN', 46); x.setLineDash([10, 8]); x.strokeRect(218, 111, 46, 46); x.setLineDash([]); for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(398 + i * 14, 116 + Math.abs(i - 2) * 7); x.lineTo(400 + i * 13, 158); x.stroke(); } x.strokeRect(392, 158, 68, 34); }] },
    teile: [
      { id: 'satz', text: 'Sechs Buchstaben ergänzen', wenn: 'melde:satz', ziel: 'ding:felder', schimmer: ['ding:felder'], frage: { text: 'Wie heißt der Satz?', format: 'Klick ein leeres Feld an, dann einen Buchstaben.' } },
      { id: 'code', text: 'Den Code einstellen', wenn: 'geloest', ziel: 'ding:walze1', schimmer: ['ding:walze*'], tipps: ['Lies die zweite Zeile des Satzes.', 'Aus jedem Zahlwort wird eine Ziffer, aus DREI zum Beispiel 3.', 'Sieben, eins, vier, eins: Stelle 7141 ein.'],
        leucht: { text: ['Die zweite Zeile\nlesen', 'Jedes Zahlwort\nist eine Ziffer'], bild: [
          (x, w, h, Z) => { x.setLineDash([8, 8]); for (const [a, b] of [[106, 80], [200, 50], [264, 50], [328, 76]]) x.strokeRect(a, 66, b, 34); x.setLineDash([]); for (const [a, b] of [[106, 80], [200, 58], [272, 58], [344, 58]]) x.strokeRect(a, 122, b, 40); },
          wortZiffer] } }],
    frage: { text: 'Welche vier Ziffern nennt der Satz?', format: 'Stelle vier Ziffern ein und klick auf Prüfen.' },
    tipps: ['Kurze Wörter zuerst: _EN, _IR.', 'SIE_EN und _IER sind Zahlwörter.', 'N heißt D, A heißt O, M heißt T. F, C und V findest du in den Zahlwörtern.'] },

  gutachten: { name: 'Gutachten für Königin Anna', ort: 'Wappenkammer', auftrag: 'Schreibe am Pult das Gutachten für Königin Anna.', target: [-16.9, 0, -23.5], bereich: { x: [-18.9, -14.5], z: [-25.5, -21] },
    ankunft: 'Vier Händler bieten der Königin ein Verfahren an, alle vier taugen nichts. Sag ihr, warum.',
    leucht: { an: 'station', ort: [1.17, 0.6, -0.44], b: 0.6, unter: true, text: ['Geheim? Wie viele?\nZählbar?', 'Zweimal schieben\nist einmal schieben'], bild: [
      (x, w, h, Z) => { Z.schluessel(x, 122, 136, 42); Z.kreuz(x, 218, 136, 12); Z.handText(x, '123', 280, 136, 62, 90); saeulen(x, [96, 58, 34], 346, 26); },
      (x, w, h, Z) => { Z.arrow(x, 90, 118, 176, 118, 20, -0.3); Z.arrow(x, 180, 118, 262, 118, 20, -0.3); Z.handText(x, '=', 300, 122, 60, 50); Z.arrow(x, 334, 118, 446, 118, 22, -0.3); }] },
    teile: [
      { id: 'blatt', text: 'Das angefangene Gutachten finden', wenn: 'gelesen:fund4', ziel: 'ding:pult', schimmer: ['ding:pult'] },
      { id: 'gruende', text: 'Vier Gründe einstellen', wenn: 'geloest', ziel: 'ding:pult', schimmer: ['ding:pult'] }],
    frage: { text: 'Welcher Grund spricht gegen Angebot A, B, C und D?', format: 'Stelle je eine Nummer von 1 bis 6 ein.' },
    tipps: ['Frage je Angebot: Was ist geheim, wie viele Schlüssel, hilft Zählen?', 'A bleibt eine Verschiebung. Bei D ist der Text sehr lang.', 'A 5: Zweimal schieben ist einmal schieben. B 2: Nur das Verfahren ist geheim. C 3: Zu wenige Schlüssel.'] },

  'frag:eule': { name: 'Eulen-Wappen', ort: 'Wappenkammer', auftrag: `Nimm das Eulen-Wappen aus der offenen Wandnische in der Wappenkammer.${mitZaehler ? '' : ' In den beiden Kammern davor ist heute nichts zu tun.'}`, target: [-16.2, 0, -23.2], bereich: { x: [-18.9, -14.5], z: [-25.5, -21] },
    tipps: ['Die Nische ist in der Ostwand der Wappenkammer.', 'Geh nah an die offene Nische heran.', 'Klick auf das Wappen in der Nische.'],
    ankunft: 'Das Gitter ist offen. Das Wappen gehört dir.',
    teile: [{ id: 'nehmen', text: 'Das Wappen aus der Nische nehmen', wenn: 'geloest', ziel: 'ding:wappen', schimmer: ['ding:wappen'] }] },

  chest517: { name: 'Vigenère-Truhe', ort: 'Vigenère-Kammer', auftrag: 'Entschlüssle den Text in der Vigenère-Kammer und öffne die Truhe neben der Maschine.', target: [-21.3, 0, -23.3], bereich: { x: [-23.5, -19.1], z: [-25.5, -21] }, lern: 'lern_vig',
    ankunft: 'Die Truhe hält das Gitter vor dem Wappen geschlossen. Bert hat das Schlüsselwort selbst noch einmal verschlüsselt.',
    leucht: knapp({ an: 'welt', ort: [-20.05, 2.27, -25.44], b: 0.86, unter: true, text: ['Aus V wird?', 'Nur das letzte Wort'], bild: [
      (x, w, h, Z) => { Z.kacheln(x, 256, 116, 'STUV', 54); Z.arrow(x, 338, 164, 186, 164, 18); Z.handText(x, '3', 262, 192, 44, 50); },
      (x, w, h, Z) => { x.setLineDash([8, 8]); x.strokeRect(92, 72, 328, 40); x.strokeRect(92, 134, 130, 40); x.setLineDash([]); x.strokeRect(252, 130, 168, 48); Z.arrow(x, 336, 218, 336, 188, 12); }] }),
    teile: [
      { id: 'wort', text: 'Das Schlüsselwort herausfinden', wenn: 'melde:wort', ziel: 'zettel:vig_wort', schimmer: ['zettel:vig_wort', 'ding:wort'] },
      { id: 'text', text: 'Sieben Buchstaben von Hand entschlüsseln, den Rest mit der Kurbel', wenn: 'melde:hand', ziel: 'ding:quadrat', schimmer: ['ding:quadrat', 'ding:koepfe'], frage: () => (LAUF.vig ? LAUF.vig() : null), tipps: ['BURG steht immer wieder unter dem Text.', 'Zeile des Schlüsselbuchstabens, darin den Geheimbuchstaben, oben ablesen.', 'Der Text beginnt mit DER CODE. Am Ende stehen drei Zahlwörter, das erste heißt FUENF.'],
        leucht: knapp({ text: ['BURG wiederholt sich', 'Zeile, Geheimbuchstabe,\noben ablesen'], bild: [
      (x, w, h, Z) => { Z.kacheln(x, 256, 96, '        ', 42); for (let i = 0; i < 8; i++) x.strokeRect(68 + i * 47, 78, 42, 42); Z.handText(x, 'B U R G B U R G', 256, 156, 60, 376); Z.klammer(x, 70, 248, 184, 18, true); Z.klammer(x, 262, 440, 184, 18, true); },
      (x, w, h, Z) => { x.strokeRect(186, 66, 140, 140); for (let i = 1; i < 4; i++) { x.globalAlpha = 0.5; x.beginPath(); x.moveTo(186, 66 + i * 35); x.lineTo(326, 66 + i * 35); x.moveTo(186 + i * 35, 66); x.lineTo(186 + i * 35, 206); x.stroke(); x.globalAlpha = 1; } Z.arrow(x, 120, 154, 270, 154, 20); Z.arrow(x, 274, 146, 274, 50, 20); }] }) },
      { id: 'truhe', text: 'Die Truhe öffnen', wenn: 'geloest', ziel: 'ding:walze1', schimmer: ['ding:walze*'], frage: { text: 'Welche drei Ziffern öffnen die Truhe?', format: 'Stelle drei Ziffern ein und klick auf Prüfen.' }, tipps: ['Der Klartext steht auf dem Streifen der Vigenère-Maschine. Lies sein Ende.', 'Jedes Zahlwort ist eine Ziffer.', 'FUENF ist die 5. Welche Ziffern sind EINS und SIEBEN?'],
        leucht: { an: 'welt', unter: true, ort: [-23.44, 2.3, -24.4], ry: PI / 2, b: 0.8, text: ['Das Ende steht\nauf dem Streifen', 'Jedes Zahlwort\nist eine Ziffer'], bild: [
          (x, w, h, Z) => { x.strokeRect(120, 62, 272, 36); for (let i = 0; i < 3; i++) x.strokeRect(166 + i * 64, 122, 50, 56); Z.arrow(x, 340, 80, 384, 80, 10); }, wortZiffer] } }],
    frage: { text: 'Wie heißt das Schlüsselwort?', format: 'Stelle das Wort an den vier Walzen ein.' },
    tipps: ['Der Zettel an der Wand ist mit Caesar verschoben, Schlüssel 3.', 'Geh bei jedem Buchstaben drei Stellen zurück: Aus V wird S.', 'Das letzte Wort auf dem Zettel ist das Schlüsselwort: E wird B, X wird U. Was wird aus U und J?'] },
};

export const LOESUNGEN_GEWOELBE = {
  gutachten: '5236. A: Zweimal schieben ist wieder eine Verschiebung (7 + 15 = 22), Grund 5. B: Geheim ist nur das Verfahren, Grund 2. C: 8! = 40 320 Schlüssel sind für einen Computer wenig, Grund 3. D: 26! Schlüssel, aber Häufigkeiten verraten die Zuordnung, Grund 6. Die Gründe 1 und 4 sind falsch.',
  chest25: 'Schlüssel 11 macht aus DNSWFPDDPW VLXTY den Klartext SCHLUESSEL KAMIN, diese Zeile anklicken. Truhe: 25, denn von 26 Schlüsseln verändert der Schlüssel 0 nichts.',
  chest2: 'ZWEI. Jedes Zeichen am Schloss zeigt die Linien um einen Buchstaben in den vier Gittern an der Wand, ein Punkt gehört zum zweiten Gitter derselben Form.\nFachlich: Es gibt keinen Schlüssel. Wer die Zeichentafel kennt, liest alles mit.',
  regale: 'KAMIN nach dem Alphabet nummeriert: K 3, A 1, M 4, I 2, N 5. Regale von links nach rechts 3 1 4 2 5. Zeilenweise gelesen: ZWEI LINKS FUENF MITTE DREI RECHTS X (X füllt auf). Krüge: links 2, Mitte 5, rechts 3 Maß, dann „Krüge prüfen“.',
  burgen: `Caesar: Schlüsselbund und 25 (50 min). Riemen: Schlüsselbund und 23 (Umfang 2 bis 24, 46 min). ${mitZeichen ? 'Geheimzeichen: Kenner und 0. ' : ''}Spaltentausch: Schlüsselbund und 5 · 4 · 3 · 2 · 1 = 120 (240 min, genau die halbe Nacht). In einer Nacht sind 8 · 60 : 2 = 240 Versuche möglich. ${mitZaehler ? 'Das Zählbrett bleibt übrig: Es bringt die letzte Burg zu Fall, sobald die Eulentafel gelöst ist.' : 'Die letzte Burg bleibt stehen.'}`,
  bench: 'I, D, U, Q, G stehen für E, N, I, S, R (76, 40, 35, 32, 22 von 386 Buchstaben). Die erste Vermutung darf falsch sein.',
  chest517: '517. Der Schlüsselzettel VFKOXHVVHO ZRUW EXUJ heißt mit Caesar und Schlüssel 3 SCHLUESSEL WORT BURG. An der Maschine BURG einstellen, dann je Buchstabe: Zeile des Schlüsselbuchstabens, darin den Geheimbuchstaben, oben ablesen. Der Text endet mit den drei Zahlwörtern FUENF EINS SIEBEN.',
  owl: '7141. Zu ergänzen sind N = D, A = O, M = T, F = C, C = B, V = V. Der Codesatz lautet: NOTIERE DIR DEN CODE SIEBEN-EINS-VIER-EINS.',
};
