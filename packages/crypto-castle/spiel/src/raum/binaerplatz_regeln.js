// Regeln zu Kugelfeld, Schachfeld und Drei Ringen: reine Funktionen ohne three.js, in node prüfbar.
// Muster: acht Zeilen zu acht Zeichen, '1' = Kugel oder schwarze Figur.

// ---------------------------------------------------------------- Kugelfeld: Lauflängen, jede Zeile beginnt mit LEER
export const ROLLE = [[4, 1, 3], [3, 2, 3], [2, 4, 2], [1, 6, 1], [0, 8], [0, 3, 2, 3], [1, 2, 2, 2, 1], [2, 4, 2]];
export const ausLaeufen = L => L.map(z => z.map((n, i) => String(i % 2).repeat(n)).join(''));
export const inLaeufe = M => M.map(z => { const o = []; let q = '0', n = 0; for (const c of z) { if (c === q) n++; else { o.push(n); q = c; n = 1; } } o.push(n); return o; });
export const BILD = ausLaeufen(ROLLE);
const gleich = (a, b) => a.join() === b.join(), umkehr = z => [...z].map(c => (c === '1' ? '0' : '1')).join(''), zahl = M => M.join('').split('1').length - 1;
// Zeile 1 und 2 liegen als Beispiel. Eine Zeile zählt als gelegt, sobald so viele Kugeln darin liegen, wie die Rolle sagt. Wo sie liegen, prüft erst der Knopf
export const zeilenVoll = M => M.slice(2).filter((z, i) => zahl([z]) === zahl([BILD[i + 2]])).length;
export function pruefeBild(M) {
  if (gleich(M, BILD)) return { ok: true };
  const f = (msg, zeile = -1) => ({ ok: false, msg, zeile, sig: M.join('') }), j = M.findIndex((z, i) => z !== BILD[i]);
  if (!zahl(M.slice(2))) return f('In den Zeilen 3 bis 8 liegt noch nichts. Fang mit Zeile 3 an.');
  if (M.slice(2).every((z, i) => z === umkehr(BILD[i + 2]))) return f('Leer und Kugel sind vertauscht. Emil zählt immer zuerst die leeren Kuhlen.');
  if ((j === 5 || (j === 4 && zahl(M.slice(5)))) && M[j] === ausLaeufen([ROLLE[j].slice(1)])[0].padEnd(8, '0')) return f('Steht vorn eine 0, sind dort null Kuhlen leer. Dann liegt schon ganz links eine Kugel.', j);
  if (!zahl([M[j]])) return f(`In Zeile ${j + 1} liegt noch nichts.`, j);
  return f(`Zeile ${j + 1} liegt gerade als ${inLaeufe([M[j]])[0].join(' ')}. Auf der Rolle steht etwas anderes.`, j); // die erste falsche Zeile so vorlesen, wie Emil sie schreiben würde
}

// ---------------------------------------------------------------- Schachfeld: sieben ASCII-Zeichen mit gerader Parität in Zeilen und Spalten
export const FELD = ['10100110', '10001011', '10010011', '10101001', '10001011', '01000001', '01101011', '10110010'];
export const GEKIPPT = [7, 6], STEIN = 7; // Zeile, Spalte (ab 1 gezählt) und der richtige Stein am Brunnen
export const kippe = (M, zeile, spalte) => M.map((z, j) => (j === zeile - 1 ? [...z].map((c, i) => (i === spalte - 1 ? (c === '1' ? '0' : '1') : c)).join('') : z));
export const RICHTIG = kippe(FELD, ...GEKIPPT);
export const lies = M => M.slice(0, 7).map(z => String.fromCharCode(parseInt(z.slice(0, 7), 2))).join('');
// Stufe 1: das Feld. Stufe 2: die Seite am Brunnen
export function pruefeFeld(M) {
  const f = msg => ({ ok: false, msg, sig: M.join('') }), weg = []; M.forEach((z, j) => [...z].forEach((c, i) => c !== FELD[j][i] && weg.push([j + 1, i + 1])));
  if (gleich(M, RICHTIG)) return { ok: true };
  if (!weg.length) return f('Noch keine Figur ist umgedreht.');
  if (weg.length > 1) return f('Der Wind hat nur eine einzige gekippt. „Von vorn“ stellt alles zurück.');
  const neu = [weg[0][0] !== GEKIPPT[0] && `Zeile ${weg[0][0]}`, weg[0][1] !== GEKIPPT[1] && `Spalte ${weg[0][1]}`].filter(Boolean);
  return f(neu.length > 1 ? `Jetzt sind ${neu.join(' und ')} ungerade. Vorher waren sie gerade.` : `Jetzt ist ${neu[0]} ungerade. Vorher war sie gerade.`);
}
export const pruefeStein = n => (n === STEIN ? { ok: true } : { ok: false, sig: 'S' + n, msg: n === 5 ? 'Eine 5 stand dort vor dem Umdrehen.' : `Seite ${n} bleibt fest. Lies Zeile 7 noch einmal.` });

// ---------------------------------------------------------------- Drei Ringe: (7,4)-Hammingcode, Steine 1 bis 7
export const RINGE = { A: [1, 3, 5, 7], B: [2, 3, 6, 7], C: [4, 5, 6, 7] }, EMPFANGEN = '0110001', FALSCH = 6;
export const wende = (b, i) => [...b].map((c, k) => (k === i - 1 ? (c === '1' ? '0' : '1') : c)).join('');
export const GESENDET = wende(EMPFANGEN, FALSCH);
export const einsen = b => Object.fromEntries(Object.entries(RINGE).map(([r, L]) => [r, L.filter(i => b[i - 1] === '1').length]));
export const URTEIL = Object.fromEntries(Object.entries(einsen(EMPFANGEN)).map(([r, k]) => [r, k % 2 ? 'ungerade' : 'gerade']));
// Schritt 1: das Urteil über die Nachricht, wie sie ankam (urteil = { A: 'gerade' | 'ungerade' | null, B, C }). Schritt 2: der gewendete Stein
export function pruefeUrteil(urteil) {
  const L = Object.keys(URTEIL), leer = L.filter(r => !urteil[r]), falsch = L.find(r => urteil[r] && urteil[r] !== URTEIL[r]), sig = L.map(r => urteil[r] || '-').join();
  if (falsch) return { ok: false, sig, msg: `Ring ${falsch}: Zähle noch einmal, auch die Steine in den Schnittflächen.` };
  return leer.length ? { ok: false, sig, msg: `Bei Ring ${leer.join(' und ')} fehlt noch dein Urteil: gerade oder ungerade?` } : { ok: true };
}
export function pruefeWende(n) {
  if (n === FALSCH) return { ok: true };
  const f = msg => ({ ok: false, sig: 'W' + n, msg }), gut = Object.keys(RINGE).find(r => URTEIL[r] === 'gerade' && RINGE[r].includes(n)), fehlt = Object.keys(RINGE).find(r => URTEIL[r] === 'ungerade' && !RINGE[r].includes(n));
  return f(gut ? `Stein ${n} liegt auch in Ring ${gut}, und der stimmt.` : `Stein ${n} liegt nicht in Ring ${fehlt}, und der ist auch ungerade.`);
}
