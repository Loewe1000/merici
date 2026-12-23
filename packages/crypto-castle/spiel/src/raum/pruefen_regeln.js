// Regeln von Lichttisch, Hash-Mühle und Prüfpult. Reine Funktionen ohne three.js, in node prüfbar.
// Zahlen: n = 33, e = 3, d = 7, Siegelzahl 5 ↔ Prüfzahl 26.
const mod = (a, n) => ((a % n) + n) % n;

// ------------------------------------------------------------ Prüfpult: stark vereinfachte Prüfzahl und Siegel
// Platz mal Buchstabenwert (A = 1 … Z = 26), Leerzeichen zählen nicht mit, Rest bei 33
export const pruefzahl = text => [...text.toUpperCase()].filter(c => c >= 'A' && c <= 'Z').reduce((s, c, i) => s + (i + 1) * (c.charCodeAt(0) - 64), 0) % 33;
export function hoch(a, e, n) { let r = 1; for (let i = 0; i < e; i++) r = r * a % n; return r; }
export const PAARE = { bert: { name: 'Bert', n: 33, e: 3, d: 7 }, emil: { name: 'Emil', n: 55, e: 3, d: 27 } };
export const ausSiegel = (siegel, wer) => hoch(siegel, PAARE[wer].e, PAARE[wer].n);      // geht mit der öffentlichen Scheibe
export const BRIEFE = [
  { nr: 'I', text: 'ERST FUENF LINKS', siegel: 4, art: 'geaendert' },   // Siegel von Brief IV, unter einen anderen Text geklebt
  { nr: 'II', text: 'DANN ZWEI RECHTS', siegel: 5, art: 'echt' },
  { nr: 'III', text: 'ERST SECHS RECHTS', siegel: 9, art: 'emil' },
  { nr: 'IV', text: 'ERST VIER LINKS', siegel: 4, art: 'echt' },
];
// Was die beiden Fenster zeigen. scheibe: 'bert' | 'emil'
export const fenster = (brief, scheibe) => ({ links: pruefzahl(brief.text), rechts: ausSiegel(brief.siegel, scheibe) });
// So urteilt, wer richtig prüft: erst Berts Scheibe, dann Emils
export const urteile = b => { const g = s => { const f = fenster(b, s); return f.links === f.rechts; }; return g('bert') ? 'echt' : g('emil') ? 'emil' : 'geaendert'; };
// Ein Urteil über Brief i. probiert: { bert, emil } = welche Scheiben an diesem Brief schon gekurbelt wurden. Erst muss bewiesen sein, was man behauptet
export const URTEIL = { echt: 'Echt', emil: 'Von Emil', geaendert: 'Verändert' };
export function pruefeUrteil(i, u, probiert) {
  const b = BRIEFE[i], fehlt = { echt: ['bert'], emil: ['emil'], geaendert: ['bert', 'emil'] }[u].find(s => !probiert[s]); if (fehlt) return { ok: false, msg: `Du hast ${PAARE[fehlt].name}s Scheibe noch nicht probiert.` };
  if (u === b.art) return { ok: true }; const s = u !== 'geaendert' ? { echt: 'bert', emil: 'emil' }[u] : b.art === 'echt' ? 'bert' : 'emil', f = fenster(b, s);
  return { ok: false, msg: `Mit ${PAARE[s].name}s Scheibe steht links ${f.links} und rechts ${f.rechts}. Das passt nicht zu „${URTEIL[u]}“.` };
}
// Torrad: aus einzelnen Rasten (−1 links, +1 rechts) werden Drehungen [[Richtung, Anzahl], …]
export function spurDazu(spur, r) { const s = spur.map(x => [...x]), l = s.at(-1); if (l && l[0] === r) l[1]++; else s.push([r, 1]); return s; }
const ZAHLWORT = ['NULL', 'EINS', 'ZWEI', 'DREI', 'VIER', 'FUENF', 'SECHS', 'SIEBEN', 'ACHT'];
export const drehung = text => { const [, zahl, richtung] = text.split(' '); return [richtung === 'LINKS' ? -1 : 1, ZAHLWORT.indexOf(zahl)]; };
export const ZIEL = ['ERST', 'DANN'].map(a => drehung(BRIEFE.find(b => b.art === 'echt' && b.text.startsWith(a)).text));
export const windeOk = spur => JSON.stringify(spur) === JSON.stringify(ZIEL);
// Geurteilt wird, sobald es nicht mehr stimmen kann: nach dem Richtungswechsel oder nach mehr als sieben Rasten am Stück
export const windeStand = spur => (windeOk(spur) ? 'fertig' : !spur.length || (spur.length === 1 && spur[0][1] <= 7) ? 'offen' : spur.length === 2 && String(spur[0]) === String(ZIEL[0]) && spur[1][1] < ZIEL[1][1] ? 'offen' : 'falsch');

// ------------------------------------------------------------ Lichttisch: Siegel mit vier Löchern auf zwölf Plätzen
export const ZERA = [0, 1, 3, 7], NACHBAU = ZERA.map(x => mod(-x, 12)).sort((a, b) => a - b); // Emil hat vom Abdruck abgeschaut: spiegelverkehrt
export const URKUNDEN = [
  { nr: 'I', name: 'BERT', kennzahl: 731, schloss: 731, muster: NACHBAU, dreh: 5, grund: 'siegel' },
  { nr: 'II', name: 'EMIL', kennzahl: 614, schloss: 614, muster: ZERA, dreh: 9, grund: 'name' },
  { nr: 'III', name: 'BERT', kennzahl: 582, schloss: 641, muster: ZERA, dreh: 2, grund: 'zahl' },
  { nr: 'IV', name: 'BERT', kennzahl: 582, schloss: 582, muster: ZERA, dreh: 7, grund: null },
];
export const GRUENDE = { siegel: 'SIEGEL FALSCH', name: 'FALSCHER NAME', zahl: 'FALSCHE ZAHL' };
export const loecher = u => u.muster.map(p => mod(p + u.dreh, 12));
// Helligkeit je Siegelloch bei Scheibenstellung v (auch zwischen den Rasten): [[Platz, 0 … 1], …]
export function licht(u, v) { const S = ZERA.map(p => p + v); return loecher(u).map(p => [p, Math.max(0, ...S.map(s => { let d = mod(p - s, 12); if (d > 6) d = 12 - d; return Math.max(0, 1 - d / 0.42); }))]); }
export const punkte = (u, v) => licht(u, v).filter(x => x[1] > 0.6).length;
// Scheibenstellung mit den meisten Lichtpunkten
export const besteStellung = u => Array.from({ length: 12 }, (_, v) => v).reduce((b, v) => (punkte(u, v) > punkte(u, b) ? v : b), 0);
// Rückmeldung zu einem falschen Urteil über Urkunde i
export const urteilsSatz = i => ['Zähl die Lichtpunkte. Zeras Siegel zeigt vier.', 'Das Siegel ist echt. Aber für wen hat Zera gebürgt?', 'Vergleiche die Zahl der Urkunde mit der Zahl am Schloss.', 'Vier Punkte, Bert, 582 und 582. Was stört dich?'][i];

// ------------------------------------------------------------ Hash-Mühle: vereinfachte Hashfunktion, 8 Hexziffern (FNV-1a mit zweitem Zustand, Schluss nach MurmurHash3)
export function hash8(s) { let a = 0x811c9dc5, b = 0x9e3779b9; for (const c of new TextEncoder().encode(s)) { a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ (a >>> 15) ^ c, 0x85ebca6b); b = (b << 13) | (b >>> 19); } a ^= b; a = Math.imul(a ^ (a >>> 16), 0x85ebca6b); a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35); return ((a ^ (a >>> 16)) >>> 0).toString(16).toUpperCase().padStart(8, '0'); }
export const FASSUNGEN = ['Öffne das Tor, nicht warten! Bert', 'Öffne das Tor nicht, warte! Bert', 'Öffne das Tor nicht, warten! Bert', 'Öffne das Tor nicht, wartet! Bert'];
export const ECHT = 2, NOTIERT = hash8(FASSUNGEN[ECHT]);
export const paare = (h, n = 4) => [0, 1, 2, 3].map(i => (i < n ? h.slice(i * 2, i * 2 + 2) : '··')).join(' ');
