// Rechenregeln für den Burghof, ohne three.js (in node getestet): drei Skytale-Riemen, Caesar am Rad, Prüfsätze.
export const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', rest = (n, m) => ((n % m) + m) % m;

// ---------------------------------------------------------------- Station 1: drei Riemen und vier Pfähle
// Jeder Riemen nennt eine Ziffer und gehört an einen anderen Pfahl. Der Schlüssel ist der Umfang des Pfahls in Buchstaben, er steht im Brief in der Eiche
export const ZAHL = '894', UMFAENGE = [6, 4, 5, 7]; // Umfang der vier Pfähle, Reihenfolge wie PF in hof_riemen.js
// Spalten eines Textes, wenn nach n Zeichen eine neue Windung beginnt. Von oben nach unten liest man eine Spalte, dann die nächste rechts daneben.
export const spalten = (text, n) => Array.from({ length: n }, (_, s) => [...text].filter((_, i) => i % n === s).join(''));
// So entsteht ein Riemen: Text in Spalten schreiben, zeilenweise (also längs des Riemens) ablesen
export function beschreibe(klar, n) { const h = Math.ceil(klar.length / n), voll = klar.length % n || n, sp = []; let p = 0; for (let s = 0; s < n; s++) { const l = s < voll ? h : h - 1; sp.push(klar.slice(p, p + l)); p += l; } let r = ''; for (let z = 0; z < h; z++) for (const s of sp) r += s[z] || ''; return r; }
export const RIEMEN = [
  { id: 'rot', gross: 'Roter Riemen', der: 'Der rote Riemen', wen: 'den roten Riemen', klar: 'DIEERSTEZIFFERISTEINEACHT', umfang: 5 },
  { id: 'gruen', gross: 'Grüner Riemen', der: 'Der grüne Riemen', wen: 'den grünen Riemen', klar: 'DIEZWEITEZIFFERISTEINENEUN', umfang: 6 },
  { id: 'blau', gross: 'Blauer Riemen', der: 'Der blaue Riemen', wen: 'den blauen Riemen', klar: 'DIEDRITTEZIFFERISTEINEVIER', umfang: 7 },
].map(r => ({ ...r, text: beschreibe(r.klar, r.umfang), pfahl: UMFAENGE.indexOf(r.umfang) }));

export const FELD = 0.4, BREIT = 0.235, GANG = 0.262, OBEN = 2.3; // Meter: Länge je Buchstabe, Breite des Riemens, Höhe einer Windung, Mitte der obersten Windung
export const radius = n => n * FELD / (2 * Math.PI);
// Lage des Riemens am Pfahl: Winkel und Höhe an der Stelle u (in Buchstaben), rho = Winkel des Nagels. Winkel mit sin = x, cos = z, wachsend heißt für den Betrachter nach rechts.
export const amUmfang = (u, n, rho) => ({ a: rho + u / n * 2 * Math.PI, y: OBEN - u / n * GANG });

const STELLE = ['erste', 'zweite', 'dritte'];
export function pruefeTor(z, gelesen = [true, true, true]) { // nennt die erste falsche Stelle, nie die Ziffer. Fehlt noch ein Riemen, sagt es das statt der Stelle
  const falsch = [...ZAHL].map((c, j) => (c !== z[j] ? j : -1)).filter(j => j >= 0), i = falsch.find(j => gelesen[j]) ?? falsch[0] ?? -1, n = gelesen.filter(x => !x).length;
  if (i >= 0 && !gelesen[i]) return { ok: false, sig: z, msg: `Was du schon gelesen hast, stimmt. ${n === 1 ? 'Ein Riemen fehlt' : 'Zwei Riemen fehlen'} dir noch.` };
  return i < 0 ? { ok: true, sig: z } : { ok: false, sig: z, msg: `Die ${STELLE[i]} Ziffer stimmt nicht. Lies noch einmal, was der Riemen dazu sagt.` };
}

// ---------------------------------------------------------------- Station 2: Rad unter der Eiche
// Stand des großen Rades für alle, die es brauchen (Ketten-Tresor): s = innerer Buchstabe beim äußeren A als Zahl. tresor(): braucht ihn gerade der Tresor? · zeig: Blick von oben, danach zurück zur Station id
export const RAD = { s: 7, tresor: null, zeig: null };
export const GEHEIM = 'JXOOL', VERSCHIEBUNG = 3, START = 7; // zu Beginn steht außen A, innen H
export const caesar = (t, k) => [...t].map(c => A[rest(A.indexOf(c) + k, 26)]).join('');
export const WORT = caesar(GEHEIM, -VERSCHIEBUNG);
// Rad: s = innerer Buchstabe beim äußeren A. Außen steht der Klartext, innen der Geheimtext.
export const aussenBei = (innen, s) => A[rest(A.indexOf(innen) - s, 26)];

export function pruefeKette(w) { // w: fünf Zeichen, '·' = leere Walze
  if (w === WORT) return { ok: true, art: 'richtig', sig: w }; const nein = (art, msg) => ({ ok: false, art, msg, sig: w }), leer = w.indexOf('·');
  if (leer >= 0) return nein('leer', `Walze ${leer + 1} ist noch leer.`);
  if (w === GEHEIM) return nein('geheim', 'Das ist der Geheimtext selbst. Am Rad steht der Klartext auf dem äußeren Ring.');
  const v = [...w].map((c, i) => rest(A.indexOf(GEHEIM[i]) - A.indexOf(c), 26)), gleich = v.every(x => x === v[0]);
  if (gleich && v[0] === 26 - VERSCHIEBUNG) return nein('vorwaerts', 'Du hast noch einmal vorwärts geschoben, wie beim Verschlüsseln. Zurück geht es andersherum: innen suchen, außen ablesen.');
  if (gleich) return nein('schluessel', 'Du hast alle fünf Buchstaben gleich weit verschoben, aber nicht mit dem richtigen Schlüssel. Wer hat ihn verraten?');
  const i = v.findIndex(x => x !== VERSCHIEBUNG); return nein('gemischt', `Walze ${i + 1}: Der Buchstabe unter ${GEHEIM[i]} passt nicht. Suche ${GEHEIM[i]} innen und lies außen ab.`);
}
