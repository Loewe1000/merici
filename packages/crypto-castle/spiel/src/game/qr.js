// QR-Codes ohne fremde Bibliothek: Byte-Modus (UTF-8), Version 1 bis 10, Fehlerkorrektur Stufe M (etwa 15 %).
//   qrMatrix(text) → Array aus Zeilen mit true (dunkel) / false (hell), ohne Ruhezone. Wirft einen Fehler, wenn der Text länger als 213 Byte ist.
//   qrSvg(text, { rand = 4, dunkel, hell }) → SVG als Zeichenkette mit Ruhezone; Größe per CSS (am besten ein Vielfaches der Modulzahl)
//   qrPasst(text) → true, wenn der Text in Version 10 passt

// je Version: [Datenbytes je Block, Zahl der Blöcke, Prüfbytes je Block, Zahl der Blöcke mit einem Datenbyte mehr]
const V = [null, [16, 1, 10], [28, 1, 16], [44, 1, 26], [32, 2, 18], [43, 2, 24], [27, 4, 16], [31, 4, 18], [38, 2, 22, 2], [36, 3, 22, 2], [43, 4, 26, 1]], MITTE = { 7: 22, 8: 24, 9: 26, 10: 28 }; // MITTE: ab Version 7 gibt es Ausrichtungsmuster auch in der Mitte
const bytes = t => [...new TextEncoder().encode(t)], menge = ([nd, nb, , mehr = 0]) => nd * nb + (nd + 1) * mehr, laenge = v => (v > 9 ? 16 : 8), platz = v => menge(V[v]) - (v > 9 ? 3 : 2); // Modus (4 Bit) und Länge (8 oder 16 Bit) gehen ab, auf Byte gerundet
export const qrPasst = t => bytes(t).length <= platz(10);

// Rechnen im Körper GF(256) mit dem Polynom x^8 + x^4 + x^3 + x^2 + 1
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mal = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function pruefbytes(daten, n) { // Rest der Polynomdivision (Reed-Solomon)
  let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, k) => (h[k + 1] ^= mal(c, EXP[i]))); g = h; }
  const r = [...daten, ...new Array(n).fill(0)]; for (let i = 0; i < daten.length; i++) { const f = r[i]; if (f) g.forEach((c, k) => (r[i + k] ^= mal(c, f))); }
  return r.slice(daten.length);
}
const MASKE = [(z, s) => (z + s) % 2 === 0, z => z % 2 === 0, (z, s) => s % 3 === 0, (z, s) => (z + s) % 3 === 0, (z, s) => (Math.floor(z / 2) + Math.floor(s / 3)) % 2 === 0, (z, s) => ((z * s) % 2) + ((z * s) % 3) === 0, (z, s) => (((z * s) % 2) + ((z * s) % 3)) % 2 === 0, (z, s) => (((z + s) % 2) + ((z * s) % 3)) % 2 === 0];

export function qrMatrix(text) {
  const b = bytes(text); let v = 1; while (v <= 10 && b.length > platz(v)) v++; if (v > 10) throw new Error('Text zu lang für einen QR-Code der Version 10');
  const [nd, nb, ne, mehr = 0] = V[v], N = 17 + 4 * v;
  // Bitstrom: Modus 0100, Länge, Daten, Abschluss, Füllbytes
  let bits = '0100' + b.length.toString(2).padStart(laenge(v), '0') + b.map(x => x.toString(2).padStart(8, '0')).join(''); const cap = menge(V[v]) * 8; bits += '0'.repeat(Math.min(4, cap - bits.length)); while (bits.length % 8) bits += '0';
  const D = bits.match(/.{8}/g).map(x => parseInt(x, 2)); for (let i = 0; D.length < cap / 8; i++) D.push(i % 2 ? 0x11 : 0xec);
  // Blöcke bilden und verschränken
  const B = [...Array(nb + mehr)].map((_, i) => { const a = i * nd + Math.max(0, i - nb); return D.slice(a, a + nd + (i >= nb)); }), P = B.map(d => pruefbytes(d, ne)), W = [];
  for (let i = 0; i <= nd; i++) B.forEach(d => i < d.length && W.push(d[i])); for (let i = 0; i < ne; i++) P.forEach(d => W.push(d[i]));
  const strom = W.map(x => x.toString(2).padStart(8, '0')).join('') + '0'.repeat(v > 1 && v < 7 ? 7 : 0);
  // feste Muster: null = noch frei
  const M = [...Array(N)].map(() => Array(N).fill(null)), setz = (z, s, w) => { if (z >= 0 && s >= 0 && z < N && s < N) M[z][s] = w; };
  for (const [z0, s0] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let z = -1; z < 8; z++) for (let s = -1; s < 8; s++) { const r = Math.max(Math.abs(z - 3), Math.abs(s - 3)); setz(z0 + z, s0 + s, r <= 1 || r === 3); }
  const mm = v > 6 ? [6, MITTE[v], N - 7] : v > 1 ? [N - 7] : [], ecke = (a, b) => (a === 6 && (b === 6 || b === N - 7)) || (b === 6 && a === N - 7);
  for (const a of mm) for (const b of mm) if (!ecke(a, b)) for (let z = -2; z < 3; z++) for (let s = -2; s < 3; s++) setz(a + z, b + s, Math.max(Math.abs(z), Math.abs(s)) !== 1);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const f = (v << 12) | r; for (let i = 0; i < 18; i++) { const w = !!((f >> i) & 1), a = Math.floor(i / 3), b = N - 11 + (i % 3); M[a][b] = M[b][a] = w; } } // Nummer der Version
  for (let i = 8; i < N - 8; i++) { M[6][i] ??= i % 2 === 0; M[i][6] ??= i % 2 === 0; }
  const form = m => { let r = m; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const f = ((m << 10) | r) ^ 0x5412; // Stufe M hat die Kennung 00, darum steht hier nur die Maske
    return i => !!((f >> i) & 1); };
  const formSetzen = (A, m) => { const f = form(m); for (let i = 0; i < 15; i++) { const w = f(i); // Bit 0 ist das niedrigste
      A[i < 6 ? i : i < 8 ? i + 1 : N - 15 + i][8] = w; A[8][i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i] = w; } A[N - 8][8] = true; };
  formSetzen(M, 0); const fest = M.map(r => r.map(x => x !== null));
  // Daten im Zickzack von rechts unten
  let k = 0, auf = true; for (let s = N - 1; s > 0; s -= 2, auf = !auf) { if (s === 6) s--; for (let i = 0; i < N; i++) { const z = auf ? N - 1 - i : i; for (const t of [s, s - 1]) if (!fest[z][t]) M[z][t] = strom[k++] === '1'; } }
  // beste Maske nach den vier Strafregeln
  let best = null, tief = Infinity; MASKE.forEach((f, m) => { const A = M.map((r, z) => r.map((x, s) => (fest[z][s] ? x : x !== f(z, s)))); formSetzen(A, m); const p = strafe(A, N); if (p < tief) { tief = p; best = A; } });
  return best;
}
function strafe(A, N) {
  let p = 0, dunkel = 0; const S = A[0].map((_, s) => A.map(r => r[s])), nase = '1011101';
  for (const F of [A, S]) for (const r of F) { const t = r.map(x => (x ? '1' : '0')).join(''); for (const l of t.match(/0+|1+/g)) if (l.length >= 5) p += l.length - 2; for (let i = 0; i + 11 <= N; i++) { const u = t.slice(i, i + 11); if (u === '0000' + nase || u === nase + '0000') p += 40; } }
  for (let z = 0; z < N; z++) for (let s = 0; s < N; s++) { if (A[z][s]) dunkel++; if (z && s && A[z][s] === A[z - 1][s] && A[z][s] === A[z][s - 1] && A[z][s] === A[z - 1][s - 1]) p += 3; }
  return p + 10 * Math.floor(Math.abs((dunkel * 20) / (N * N) - 10));
}
export function qrSvg(text, { rand = 4, dunkel = '#000', hell = '#fff' } = {}) {
  const M = qrMatrix(text), G = M.length + 2 * rand; let d = '';
  M.forEach((r, z) => { for (let s = 0; s < r.length; s++) if (r[s]) { let e = s; while (r[e + 1]) e++; d += `M${s + rand} ${z + rand}h${e - s + 1}v1h-${e - s + 1}z`; s = e; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G} ${G}" shape-rendering="crispEdges"><rect width="${G}" height="${G}" fill="${hell}"/><path d="${d}" fill="${dunkel}"/></svg>`;
}
