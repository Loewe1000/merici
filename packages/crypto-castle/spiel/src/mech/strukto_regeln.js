// Emils Verschlüsselungsmaschine: Struktogramm für Caesar, ohne three.js (in node getestet).
// Vier Platten: N Nummer holen, A Schlüssel addieren, U Verzweigung p > 25, S schreiben. Die Schleife über die Buchstaben ist fest.
export const WORT = 'ZUG', K = 3, PLATTEN = ['S', 'U', 'N', 'A'], ZIEL = 'NAUS'; // PLATTEN: so liegen sie anfangs auf der Ablage
export const TEXT = { N: 'p = Nummer des Buchstabens\n(A = 0, Z = 25)', A: 'p = p + k', U: ['p > 25 ?', 'ja', 'nein', 'p = p - 26', '(nichts)'], S: 'Schreibe den Buchstaben\nmit der Nummer p' };
const zeichen = p => (p >= 0 && p < 26 ? String.fromCharCode(65 + p) : `[${p}]`), nr = c => c.charCodeAt(0) - 65;
export const MELDUNG = {
  gross: 'Eine Nummer 28 gibt es nicht. Wann muss die Maschine prüfen, ob p zu groß ist?',
  klar: 'Heraus kommt der Klartext. Als geschrieben wurde, war der Schlüssel noch nicht addiert.',
  leer: 'p ist noch leer. Woher soll die Maschine die Nummer kennen?',
};
// folge: vier Zeichen. → { schritte: [{ i, platte, buchstabe, p, druck?, halt? }], band: ['C', 'X', 'J'], ok, art, msg }
export function lauf(folge, wort = WORT, k = K) {
  const schritte = [], band = []; let p = null;
  for (let b = 0; b < wort.length; b++) for (let i = 0; i < folge.length; i++) {
    const c = folge[i], s = { i, platte: c, b, buchstabe: wort[b] }; if (c === 'N') p = nr(wort[b]); else if (p === null) { schritte.push({ ...s, p, halt: true }); return { schritte, band, ok: false, art: 'leer', msg: MELDUNG.leer }; }
    if (c === 'A') p += k; if (c === 'U') { s.ja = p > 25; if (s.ja) p -= 26; } if (c === 'S') { s.druck = zeichen(p); band.push(s.druck); } schritte.push({ ...s, p });
  }
  const soll = [...wort].map(c => zeichen((nr(c) + k) % 26)), ok = band.join() === soll.join(), art = ok ? 'richtig' : band.some(x => x.length > 1) ? 'gross' : 'klar'; return { schritte, band, ok, art, msg: ok ? '' : MELDUNG[art] };
}
export const leererPlatz = plaetze => { const i = plaetze.findIndex(x => !x); return i < 0 ? '' : `Platz ${i + 1} ist leer.`; };
