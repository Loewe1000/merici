// Texte zu: Riemen am Pfahl (gate894), Kellertür (well), Emils Maschine (strukto), Ketten-Tresor (chain371). Exporte DOCS_…, RELATED_…, SPRUECHE_…, SCHRITTE_…, LOESUNGEN_… (siehe index.js)
import { F, parchment, wood, stoneBg, wrap } from '../content.js';

// Blatt mit Überschrift und Fließtext, Schrift so groß, wie es passt. bild(ctx, W, y0) → y zeichnet unter die Überschrift.
function blatt(titel, text, { grund = 'paper', aspect = 1, seed = 5, font, bild, area = 'Burghof', pin = [0.06, 0.16, 0.88, 0.5] } = {}) {
  return { title: titel, aspect, area, material: grund, modul: 's1', pin, draw(c, W, H) {
    if (grund === 'wood') wood(c, W, H, seed); else if (grund === 'stone') stoneBg(c, W, H, seed); else parchment(c, W, H, seed);
    const m = W * 0.095, fam = font || (grund === 'paper' ? F.body : F.title), dick = grund === 'paper' ? '' : '600 ', oben = H * 0.05 + 62; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#3b220d';
    let g = 58; const kopf = () => (c.font = grund === 'paper' ? `${g}px ${F.black}` : `600 ${g * 0.85}px ${F.title}`); kopf(); while (c.measureText(titel).width > W - 2 * m && g > 20) { g -= 2; kopf(); } wrap(c, titel, m, oben, W - 2 * m, g, 'center');
    c.strokeStyle = 'rgba(59,34,13,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.24, oben + 24); c.quadraticCurveTo(W / 2, oben + 30, W * 0.76, oben + 22); c.stroke(); const y0 = bild ? bild(c, W, oben + 40) : oben + 40, frei = H - y0 - m * 0.8; let s = 54; for (; s > 18; s--) { c.font = `${dick}${s}px ${fam}`; if (wrap(c, text, m, 0, W - 2 * m, s * 1.3, 'left', true) <= frei) break; } c.fillStyle = '#2e1a08'; wrap(c, text, m, y0 + s, W - 2 * m, s * 1.3);
  } };
}
// Stab mit aufgewickeltem Streifen, daneben derselbe Streifen abgewickelt. Beispielwort BURGGRABEN mit drei Buchstaben je Windung
function skytale(c, W, y) {
  const T = 'BURGGRABEN', n = 3, h = Math.ceil(T.length / n), sp = ['BURG', 'GRA', 'BEN'], R = 62, x0 = W * 0.29, b = 58, y0 = y + 30; c.save(); c.fillStyle = '#8a5a2e'; c.fillRect(x0 - 104, y0 - 16, 208, h * b + 34); c.fillStyle = 'rgba(40,18,4,.35)'; c.fillRect(x0 + 66, y0 - 16, 38, h * b + 34); c.fillStyle = '#6b4322'; c.fillRect(x0 - 116, y0 - 32, 232, 20); c.fillRect(x0 - 116, y0 + h * b + 12, 232, 20);
  c.textAlign = 'center'; c.font = `bold 42px ${F.mono}`; for (let z = 0; z < h; z++) { c.fillStyle = '#ecd6a4'; c.strokeStyle = '#4a2a10'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 - 104, y0 + z * b); c.lineTo(x0 + 104, y0 + z * b + 14); c.lineTo(x0 + 104, y0 + z * b + b - 8); c.lineTo(x0 - 104, y0 + z * b + b - 22); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2e1a08'; for (let s = 0; s < n; s++) if (sp[s][z]) c.fillText(sp[s][z], x0 + (s - 1) * R, y0 + z * b + 37 + s * 4); }
  const x1 = W * 0.7, r = []; for (let z = 0; z < h; z++) for (const s of sp) if (s[z]) r.push(s[z]); c.font = `italic 34px ${F.body}`; c.fillStyle = '#2e1a08'; c.fillText('Am Stab: von oben nach unten', x1, y0 + 26); c.fillText('Abgewickelt:', x1, y0 + 118); c.fillStyle = '#ecd6a4'; const f = 44; c.fillRect(x1 - r.length * f / 2 - 6, y0 + 138, r.length * f + 12, 56); c.strokeRect(x1 - r.length * f / 2 - 6, y0 + 138, r.length * f + 12, 56); c.fillStyle = '#2e1a08'; c.font = `bold 38px ${F.mono}`; r.forEach((z, i) => c.fillText(z, x1 + (i - (r.length - 1) / 2) * f, y0 + 179)); c.font = `bold 38px ${F.mono}`; c.fillText('BURGGRABEN', x1, y0 + 70); c.restore(); return y0 + h * b + 44;
}

export const DOCS_HOF = {
  riemen_brief: { ...blatt('Lieber Bert!', 'Drei Riemen liegen offen im Hof, jeder nennt eine Ziffer für das Eisentor. Alle dürfen sie sehen, auch Emil. Ohne den richtigen Pfahl liest er nur Buchstabensalat.\n\nWickle den roten um den Pfahl, an dem er nach genau fünf Buchstaben einmal herum ist. Für den grünen nimm den nächstdickeren Pfahl, für den blauen den dicksten. Lies von oben nach unten, Spalte für Spalte.\n\nVerrate niemandem, welche Pfähle es sind. Auch nicht dem Boten.\n\nDeine Anna', { aspect: 1.2, seed: 21, font: F.hand }), title: 'Brief an Bert', wo: 'im Loch im Stamm der Eiche' },
  skytale_info: { ...blatt('Die Skytale', 'So sollen schon die Spartaner geheime Befehle verschickt haben: Streifen um einen Stab wickeln, den Text von oben nach unten daraufschreiben, abwickeln, losschicken.\n\nKein Buchstabe wird ersetzt. Alle wechseln nur ihren Platz. Das heißt Transposition.\n\nDer Schlüssel ist der Umfang des Stabes. Sender und Empfänger brauchen gleich dicke Stäbe. Lücken zwischen den Wörtern lässt man weg.', { aspect: 1.04, seed: 9, bild: skytale, pin: [0.05, 0.13, 0.9, 0.34] }), lern: true },
  caesar_sign: { title: 'Schild an der Kellertür', aspect: 0.42, area: 'Burghof', material: 'wood', modul: 's1', pin: [0.02, 0.05, 0.96, 0.9], draw(c, W, H) {
    wood(c, W, H, 7); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff0c8'; const z = (t, y, g, f = F.title, d = '700') => { do c.font = `${d} ${g}px ${f}`; while (c.measureText(t).width > W * 0.9 && --g > 10); c.fillText(t, W / 2, H * y); };
    z('Geheimwort', 0.23, W * 0.066); z('JXOOL', 0.56, W * 0.15, F.mono); z('Der Schlüssel ist der von Caesar selbst.', 0.83, W * 0.058); c.textAlign = 'left';
  } },
  // Wo der Schlüssel wirklich steht: als drei Buchstabenpaare in Stein, nicht als Zahl
  caesar_stein: { title: 'Inschrift an der Quelle', wo: 'über der Wandquelle', aspect: 0.72, area: 'Brunnenhof', material: 'stone', modul: 's1', pin: [0.04, 0.05, 0.92, 0.9], draw(c, W, H) {
    stoneBg(c, W, H, 11); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const z = (t, y, g, f = F.title, d = '600') => { do c.font = `${d} ${g}px ${f}`; while (c.measureText(t).width > W * 0.88 && --g > 10); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillText(t, W / 2 + 2, H * y + 2); c.fillStyle = '#1d1712'; c.fillText(t, W / 2, H * y); };
    z('GAIUS JULIUS CAESAR', 0.2, W * 0.076, F.title, '700'); z('Aus Angst vor fremden Augen schrieb er', 0.36, W * 0.05); z('D statt A,  E statt B,  F statt C', 0.58, W * 0.074, F.title, '700'); z('und so weiter bis zum Z.', 0.74, W * 0.05); z('Er blieb sein Leben lang dabei.', 0.88, W * 0.05); c.textAlign = 'left';
  } },
};
export const RELATED_HOF = { gate894: ['riemen_brief', 'skytale_info'], well: ['caesar_sign', 'caesar_stein', 'lern_caesar'], strukto: ['lern_strukt'], chain371: ['shaft_scroll', 'lern_caesar'] };
export const SPRUECHE_HOF = {
  gate894: 'Alle Buchstaben sind noch da, sie standen nur woanders. Das heißt Transposition. Der Schlüssel war die Dicke des Pfahls.',
  well: 'Jeder Buchstabe wurde durch einen anderen ersetzt, alle um gleich viele Stellen. Das heißt Substitution. Zum Entschlüsseln ging es mit demselben Schlüssel zurück.',
  strukto: 'Kurz geschrieben: p = (p + k) mod 26.',
  chain371: 'Bert hat den Schlüssel nicht aufgeschrieben, aber ein Buchstabenpaar verraten. Das genügt bei Caesar schon.',
};

// Zeichnungen für die Leuchtschrift (512 x 320, siehe game/zeichen.js)
const scheibe = (x, cx, cy, r, innen, Z) => { Z.kreis(x, cx, cy, r); Z.kreis(x, cx, cy, r * 0.66); Z.kreis(x, cx, cy, r * 0.3); Z.handText(x, 'A', cx, cy - r * 0.83, r * 0.36, 60); if (innen === '?') Z.fragezeichen(x, cx, cy - r * 0.48, r * 0.11); else Z.handText(x, innen, cx, cy - r * 0.48, r * 0.36, 60); for (const s of [-1, 1]) { x.beginPath(); for (const f of [0.3, 1]) x[f < 1 ? 'moveTo' : 'lineTo'](cx + Math.sin(s * 0.3) * r * f, cy - Math.cos(0.3) * r * f); x.stroke(); } };
const LEUCHT = {
  gate894: { an: 'welt', ort: [-20.63, 0.075, -4.15], rx: -Math.PI / 2, b: 1.7, text: ['Nichts ersetzt,\nnur vertauscht', 'Spalte für Spalte\nnach unten lesen'], bild: [
    (x, w, h, Z) => { Z.kacheln(x, w / 2, h * 0.34, 'ABCD', 66); Z.arrow(x, w * 0.31, h * 0.17, w * 0.56, h * 0.17, 18, 0.3); Z.arrow(x, w * 0.69, h * 0.51, w * 0.44, h * 0.51, 18, 0.3); },
    (x, w, h, Z) => { const a = w * 0.3, b = w * 0.56; x.strokeRect(a, h * 0.14, b - a, h * 0.42); for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(a, h * (0.19 + i * 0.12)); x.lineTo(b, h * (0.26 + i * 0.12)); x.stroke(); } Z.klammer(x, a, b, h * 0.12, 14); Z.arrow(x, w * 0.68, h * 0.14, w * 0.68, h * 0.55, 24); }] },
  well: { an: 'welt', ort: [-24.31, 0.085, -4.03], rx: -Math.PI / 2, ry: 2.11, b: 1.9, text: ['Zurück im Alphabet', 'Innen suchen,\naußen ablesen'], bild: [
    (x, w, h, Z) => { Z.kacheln(x, w * 0.3, h * 0.44, 'A', 92); Z.kacheln(x, w * 0.7, h * 0.44, 'D', 92); Z.arrow(x, w * 0.59, h * 0.44, w * 0.41, h * 0.44, 26); },
    (x, w, h, Z) => { const cx = w / 2, cy = h * 0.05 + 420; for (const r of [280, 345, 410]) { x.beginPath(); x.arc(cx, cy, r, -Math.PI * 0.62, -Math.PI * 0.38); x.stroke(); } Z.handText(x, 'A', cx - 34, cy - 377, 50, 60); Z.handText(x, 'D', cx - 34, cy - 312, 50, 60); Z.arrow(x, cx + 34, cy - 300, cx + 34, cy - 390, 20); }] },
  strukto: { an: 'welt', ort: [-45.44, -2.75, 25.33], ry: Math.PI / 2, b: 1.35, unter: true, text: ['Was tust du zuerst,\nvon Hand?', 'Erst die Nummer,\nzuletzt schreiben'], bild: [
    (x, w, h, Z) => { Z.kacheln(x, w * 0.28, h * 0.36, 'Z', 92); Z.arrow(x, w * 0.41, h * 0.36, w * 0.6, h * 0.36, 26); Z.fragezeichen(x, w * 0.72, h * 0.35, 46); },
    (x, w, h, Z) => { for (let i = 0; i < 4; i++) x.strokeRect(w * 0.3, h * (0.08 + i * 0.118), w * 0.4, h * 0.1); Z.handText(x, 'Nr.', w / 2, h * 0.133, 32, 150); for (const i of [1, 2]) Z.fragezeichen(x, w / 2, h * (0.126 + i * 0.118), 10); x.lineWidth = 5; x.beginPath(); x.moveTo(w * 0.43, h * 0.52); x.quadraticCurveTo(w * 0.5, h * 0.45, w * 0.58, h * 0.445); x.quadraticCurveTo(w * 0.56, h * 0.51, w * 0.46, h * 0.5); x.stroke(); }] },
  chain371: { an: 'welt', ort: [-42.46, 2.35, -9.75], ry: Math.PI / 2, b: 0.95, text: ['Was steht unter dem A?', 'V unter A, dann ablesen'], bild: [
    (x, w, h, Z) => scheibe(x, w / 2, h * 0.43, 104, '?', Z), (x, w, h, Z) => { scheibe(x, w * 0.44, h * 0.43, 104, 'V', Z); Z.arrow(x, w * 0.72, h * 0.6, w * 0.72, h * 0.22, 24); }] },
};

export const HOFLAUF = { ziel: [-19.5, 0, -0.1], wohin: 'Lederriemen' }; // wohin es bei den drei Riemen gerade geht, stellt raum/hof_riemen.js ein
// wohin: Name am gelben Zeichen, wenn der Teilschritt woanders liegt als das Schloss
export const SCHRITTE_HOF = {
  gate894: { name: 'Riemen am Pfahl', ort: 'Burghof', min: 10, lern: 'skytale_info', target: [-28.4, 0, 2.2], bereich: { x: [-46, -12], z: [-12, 14] },
    ankunft: 'Das Eisentor will drei Ziffern. Anna hat sie für Bert in diesem Hof gelassen, auf drei Lederriemen. Lesen kann man darauf aber nur Buchstabensalat.',
    phasen: [
      { id: 'weg', auftrag: 'Geh durch das Tor mit den Eulen in den Burghof.', frage: { text: 'Wie kommst du in den Burghof?', format: 'Geh durch das Tor mit den Eulen.' },
        teile: [{ id: 'hin', text: 'In den Burghof gehen', wenn: z => (z.wo && z.wo.x < -12.5) || !!z.werte.genommen || !!z.werte.lesbar, ziel: [-15, 0, 1], wohin: 'Burghof', schimmer: [] }],
        tipps: ['Über jedem Tor der Vorburg steht, wohin es führt.', 'Das Tor mit den Eulen liegt im Westen, neben dem Stall.', 'Folge dem gelben Zeichen durch das Tor.'] },
      { id: 'riemen', lern: 'skytale_info',
        auftrag: 'Öffne das Eisentor. Die drei Ziffern dafür stehen auf drei Lederriemen im Hof.',
        teile: [
          { id: 'riemen', text: 'Einen Lederriemen finden', wenn: 'melde:genommen', ziel: [-19.5, 0, -0.1], wohin: 'Lederriemen', schimmer: ['ding:riemen_*'] },
          { id: 'wickeln', text: 'Drei Riemen entziffern', wenn: 'melde:gelesen', zaehler: 3, get ziel() { return HOFLAUF.ziel; }, get wohin() { return HOFLAUF.wohin; }, schimmer: ['ding:riemen_*', 'ding:pfahl*'] },
          { id: 'tor', text: 'Das Eisentor öffnen', wenn: 'geloest', ziel: 'ding:walze2', wohin: 'Eisentor', schimmer: ['ding:walze*', 'ding:pruefen'],
            tipps: ['Jeder Riemen nennt eine Ziffer und sagt, die wievielte sie ist.', 'Die erste Ziffer kommt nach links. Du kannst jeden Riemen noch einmal lesen.', 'Der rote Riemen nennt die ACHT, der grüne die NEUN, der blaue die VIER.'] }],
        frage: { text: 'Welche drei Ziffern öffnen das Eisentor?', format: '' },
        tipps: ['Kein Buchstabe wurde ersetzt. Sie stehen nur am falschen Platz.', 'Welche Pfähle passen, steht in Annas Brief an Bert. Er steckt im Loch im Stamm der Eiche.', 'Rot gehört an den Pfahl mit 5 Buchstaben Umfang, Grün an den mit 6, Blau an den mit 7.'] }],
    danach: SPRUECHE_HOF.gate894, leucht: LEUCHT.gate894 },
  well: { name: 'Kellertür', ort: 'Brunnenhof', min: 10, target: [-34.3, 0, 17.5], bereich: { x: [-46, -26], z: [14.6, 30], y: [-1, 4] },
    auftrag: 'Öffne die Kellertür im Brunnenhof.',
    ankunft: 'Die Kellertür öffnet nur ein Wort. Auf dem Schild daneben steht es, aber verschlüsselt.',
    phasen: [
      { id: 'schild', auftrag: 'Finde heraus, was die Kellertür verlangt.', frage: { text: 'Was steht auf dem Schild an der Kellertür?', format: '' },
        teile: [{ id: 'schild', text: 'Schild an der Kellertür lesen', wenn: 'gelesen:caesar_sign', ziel: 'zettel:caesar_sign', schimmer: ['zettel:caesar_sign'] }],
        tipps: ['Die Kellertür liegt im Brunnenhof, gleich hinter dem Eisentor.', 'Das Schild hängt über den fünf Buchstabenwalzen neben der Tür.', 'Geh nah an das Schild und klick darauf.'] },
      { id: 'wort', lern: 'lern_caesar', auftrag: 'Entschlüssle das Geheimwort und öffne damit die Kellertür.',
        teile: [
          { id: 'schluessel', text: 'Den Schlüssel herausfinden', wenn: 'gelesen:caesar_stein', still: true, ziel: 'zettel:caesar_stein', wohin: 'Inschrift', schimmer: ['zettel:caesar_stein'],
            tipps: ['Auf dem Schild steht, von wem der Schlüssel stammt.', 'Caesars Name steht hier im Brunnenhof in Stein. Such die Mauern ab.', 'Die Inschrift hängt über der Wandquelle. Von A bis D sind es drei Stellen, also ist es Schlüssel 3.'] },
          { id: 'wort', text: 'Das Geheimwort entschlüsseln', wenn: 'melde:wort', ziel: [-24.2, 0, -3.2], wohin: 'Großes Rad', schimmer: ['ding:winde', 'ding:ring'] },
          { id: 'tuer', text: 'Die Kellertür öffnen', wenn: 'geloest', ziel: 'ding:tuerwalze3', wohin: 'Kellertür', schimmer: ['ding:tuerwalze*', 'ding:pruefen'] }],
        frage: { text: 'Wie heißt das Geheimwort im Klartext?', format: 'Stelle fünf Buchstaben ein, dann prüfe.' },
        tipps: ['Unter der Eiche im Burghof liegt ein großes Rad mit zwei Buchstabenringen. Damit geht es leichter als im Kopf.', 'Zum Entschlüsseln gehst du im Alphabet zurück: auf dem inneren Ring suchen, außen ablesen.', 'Stelle innen D unter außen A. J wird G, X wird U. Mach mit O, O und L weiter.'] }],
    danach: SPRUECHE_HOF.well, leucht: LEUCHT.well },
  strukto: { name: 'Emils Maschine', ort: 'Emils Werkstatt', min: 8, target: [-43.2, -5, 23.2], bereich: { x: [-45.5, -33], z: [20, 26], y: [-6, -2] },
    auftrag: 'Baue an Emils Maschine das Struktogramm für die Caesar-Verschlüsselung zusammen.',
    ankunft: 'Emils Maschine soll für ihn verschlüsseln, aber ihre vier Befehle sind durcheinandergeraten. Leg sie in die richtige Reihenfolge.',
    phasen: [
      { id: 'weg', auftrag: 'Geh durch die Kellertür und die Treppe hinunter in Emils Werkstatt.', frage: { text: 'Wo ist Emils Werkstatt?', format: 'Geh durch die offene Kellertür die Treppe hinunter.' },
        teile: [{ id: 'hin', text: 'Die Treppe hinuntergehen', wenn: z => (z.wo && z.wo.y < -3) || !!z.werte.belegt, ziel: [-43.4, -5, 23.2], wohin: 'Emils Werkstatt', schimmer: [] }],
        tipps: ['Die Kellertür im Brunnenhof steht jetzt offen.', 'Hinter der Kellertür führt eine Treppe nach unten.', 'Folge dem gelben Zeichen durch die Tür und die Treppe hinunter.'] },
      { id: 'bauen', lern: 'lern_strukt', auftrag: 'Baue an Emils Maschine das Struktogramm für die Caesar-Verschlüsselung zusammen.',
        teile: [
          { id: 'legen', text: 'Vier Platten einlegen', wenn: 'melde:belegt', zaehler: 4, ziel: [-43.4, -5, 23.2], schimmer: ['ding:platte*'] },
          { id: 'kurbeln', text: 'Kurbel drehen und das Band lesen', wenn: 'melde:laeufe', ziel: [-43.4, -5, 23.2], schimmer: ['ding:kurbel'], frage: { text: 'Dreh die Kurbel und schau zu. Was macht die Maschine aus ZUG?', format: 'Klick auf „Kurbel drehen“.' } },
          { id: 'richtig', text: 'Reihenfolge verbessern, bis das Band stimmt', wenn: 'geloest', ziel: [-43.4, -5, 23.2], schimmer: ['ding:platte*', 'ding:kurbel'], frage: { text: 'Welche Platte liegt noch falsch? Tausche sie und dreh die Kurbel noch einmal.', format: 'Zum Tauschen erst die eine Platte anklicken, dann die andere.' } }],
        frage: { text: 'In welcher Reihenfolge muss die Maschine arbeiten? Lege die vier Platten ein.', format: 'Klick auf eine Platte, dann auf einen Platz.' },
        tipps: ['Verschlüssle Z mit Schlüssel 3 von Hand. Was tust du zuerst?', 'Erst die Nummer, zuletzt schreiben. Dazwischen liegen Addieren und Prüfen. Wann kann p größer als 25 werden?', 'Nummer holen, k addieren. Zwei Platten sind übrig, eine davon schreibt. Kann sie vor der Prüfung kommen?'] }],
    danach: SPRUECHE_HOF.strukto, leucht: LEUCHT.strukto },
  chain371: { name: 'Ketten-Tresor', ort: 'Kettentür', min: 6, target: [-41, 0, -10.5], bereich: { x: [-43.5, -38.5], z: [-12, -8.5], y: [-1, 4] },
    auftrag: 'Finde die drei Zahlen für den Tresor an der Kettentür.',
    ankunft: 'Drei Zahlen öffnen den Tresor. Bert hat sie verschlüsselt neben die Tür gehängt. Den Schlüssel hat er nicht dazugeschrieben, aber sieh dir sein Pergament genau an.',
    teile: [
      { id: 'lesen', text: 'Pergament lesen', wenn: 'gelesen:shaft_scroll', ziel: 'zettel:shaft_scroll', schimmer: ['zettel:shaft_scroll'] },
      { id: 'zahlen', text: 'Den Tresor öffnen', wenn: 'geloest', ziel: [-41, 0, -10.5], schimmer: ['ding:fenster*'] }],
    frage: { text: 'Welche drei Zahlen öffnen den Tresor?', format: 'Mit „Großes Rad ansehen“ schaust du vom Tresor aus auf das Rad im Hof.' },
    tipps: ['Das Bild auf dem Pergament verrät, welcher Buchstabe unter A steht. Das große Rad im Hof kannst du genauso einstellen.', 'Stelle am großen Rad V unter A, das ist Schlüssel 21. Suche Y innen und lies außen ab: D.', 'YMZD heißt DREI. Es folgen zwei weitere Zahlwörter.'],
    danach: SPRUECHE_HOF.chain371, leucht: LEUCHT.chain371 },
};
export const LOESUNGEN_HOF = {
  gate894: '894. Drei Riemen, drei Pfähle. Rot (DSFSEITFTAEEEECEZRIHRIINT) passt an Pfahl 3 mit Umfang 5: DIE ERSTE ZIFFER IST EINE ACHT. Grün (DEIRENIIFIIEETFSNUZEETENWZ) passt an Pfahl 1 mit Umfang 6: DIE ZWEITE ZIFFER IST EINE NEUN. Blau (DREFSNIIIZETEEETIREVRDTFII) passt an Pfahl 4 mit Umfang 7: DIE DRITTE ZIFFER IST EINE VIER. Pfahl 2 mit Umfang 4 passt zu keinem. Die Ziffern kommen an den Walzenkasten rechts vom Eisentor.',
  well: 'GULLI. Caesar mit Schlüssel 3. Er steht nur als Buchstabenpaar auf der Inschrift über der Wandquelle im Brunnenhof (D statt A): innen steht das D beim äußeren A. Zurück geht es J → G, X → U, O → L, O → L, L → I. Gedreht wird das große Rad an der Winde neben der Eiche, es steht anfangs auf Schlüssel 7. Wer noch einmal vorwärts schiebt, erhält MARRO.',
  strukto: 'Reihenfolge in der Schleife: p = Nummer des Buchstabens, dann p = p + k, dann die Verzweigung p > 25 mit p = p - 26, zuletzt schreiben. Aus ZUG wird mit k = 3 dann CXJ. Wer vor der Prüfung schreibt, erhält bei Z die Nummer 28.',
  chain371: '371. Auf der gemalten Scheibe steht V unter A, also Schlüssel 21. Das große Rad im Hof so einstellen und vom Tresor aus ablesen. YMZD NDZWZI ZDIN heißt DREI SIEBEN EINS. Drei Ziffern in die Fenster stellen, dann das Griffrad drehen.',
};
