// Luftraum: wo Kolk fliegen kann. Die sichtbare Burg (E.baked, Gelände, Bäume, Kits) wird einmal in ein Gitter aus Würfeln eingetragen, Türen und alles Bewegliche kommen über ihre Kollisionskörper dazu.
// createLuftraum({ scene, E }) →
//   weg(a, b)      Punkte zwischen a und b, ohne a und b selbst (leer: geradeaus), oder null, wenn es keinen Weg gibt
//   frei(a, b, k)  ist die Strecke frei? k = 1: mit einer Zelle Abstand, k = 0: nur nicht hindurch · stecke(p) Punkt in einem Bauteil?
// Gebaut wird beim ersten Aufruf, erst dann ist die Welt verschmolzen.
import * as THREE from 'three';

const Z = 0.4, X0 = -112, Y0 = -9, Z0 = -70, NX = 530, NY = 100, NZ = 380, NXY = NX * NZ, N = NXY * NY, SATZ = 1 << 17, MASKE = SATZ - 1, GRENZE = 60000, KURZ = 14000, KLEIN = 60000, HOCH = [9.6, 13.5, 20, 27];
const bit = () => new Uint32Array((N >> 5) + 1), an = (B, i) => (B[i >> 5] >>> (i & 31)) & 1, setz = (B, i) => { B[i >> 5] |= 1 << (i & 31); };
const zx = x => Math.floor((x - X0) / Z), zy = y => Math.floor((y - Y0) / Z), zz = z => Math.floor((z - Z0) / Z), drin = (i, j, k) => i > 0 && j > 0 && k > 0 && i < NX - 1 && j < NY - 1 && k < NZ - 1, nr = (i, j, k) => j * NXY + k * NX + i;
const RICHTUNG = []; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (let i = -1; i <= 1; i++) if (i || j || k) RICHTUNG.push([i, j, k, Math.hypot(i, j * 1.15, k) * Z]);

export function createLuftraum({ scene, E }) {
  let fest = null, rand = null, zu = null, zuRand = null, stand = '', kleine = new Map(), gemerkt = new Map(); const wege = new Map(), ohne = new Set();
  const L = { dauer: 0 };

  // ------------------------------------------------------------ Eintragen
  function dreieck(B, a, b, c) { // Punkte im Abstand einer halben Zelle: so bleibt kein Loch
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / (Z * 0.5)));
    for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const s = p / n, t = q / n, i = zx(a[0] + ux * s + vx * t), j = zy(a[1] + uy * s + vy * t), k = zz(a[2] + uz * s + vz * t); if (drin(i, j, k)) setz(B, nr(i, j, k)); }
  }
  function netz(B, g, m) {
    const P = g.attributes.position, ix = g.index, e = m.elements, n = P.count, w = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); w[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; w[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; w[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], hol = (t, i) => { t[0] = w[i * 3]; t[1] = w[i * 3 + 1]; t[2] = w[i * 3 + 2]; }, M = ix ? ix.count : n; for (let i = 0; i + 2 < M; i += 3) { hol(a, ix ? ix.getX(i) : i); hol(b, ix ? ix.getX(i + 1) : i + 1); hol(c, ix ? ix.getX(i + 2) : i + 2); dreieck(B, a, b, c); }
  }
  function saum(B) { const R = bit(); for (let w = 0; w < B.length; w++) { if (!B[w]) continue; for (let q = 0; q < 32; q++) if ((B[w] >>> q) & 1) { const i = w * 32 + q; for (let j = -NXY; j <= NXY; j += NXY) for (let k = -NX; k <= NX; k += NX) { const o = i + j + k; if (o > 0 && o < N - 1) { setz(R, o - 1); setz(R, o); setz(R, o + 1); } } } } return R; }
  function baue() {
    const t0 = performance.now(), m = new THREE.Matrix4(), lose = new Set(); fest = bit(); for (const o of E.baked || []) netz(fest, o.geometry, o.matrixWorld); if (E.terrainMesh) netz(fest, E.terrainMesh.geometry, E.terrainMesh.matrixWorld);
    scene.traverse(o => { if (o.userData.kit && o.isMesh && o.geometry.attributes.position?.count) lose.add(o); else if (o.isInstancedMesh && /^baum_/.test(o.name)) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); netz(fest, o.geometry, m.premultiply(o.matrixWorld)); } }); for (const o of lose) netz(fest, o.geometry, o.matrixWorld);
    rand = saum(fest); L.dauer = performance.now() - t0;
  }
  // Türen, Gitter und bewegte Bauteile: neu eintragen, sobald sich eines davon geändert hat
  function aktuell() {
    if (!fest) baue(); let s = 0, n = 0; for (const c of E.colliders) if (c.on && !c.ring) { n++; s = (s * 31 + Math.round((c.circle ? c.cx + c.cz * 3 : c.x0 + c.z1 * 3) * 20) + Math.round(c.y0 * 10) + n) | 0; } const k = n + ':' + s; if (k === stand) return; stand = k; zu = bit(); kleine.clear(); gemerkt.clear(); wege.clear(); ohne.clear();
    for (const c of E.colliders) { if (!c.on || c.ring) continue; const r = c.r || 0, x0 = c.circle ? c.cx - r : c.x0, x1 = c.circle ? c.cx + r : c.x1, z0 = c.circle ? c.cz - r : c.z0, z1 = c.circle ? c.cz + r : c.z1; if (x1 - x0 > 60 || z1 - z0 > 60) continue;
      for (let j = Math.max(1, zy(c.y0 + 0.1)), je = Math.min(NY - 2, zy(Math.min(c.y1, 28) - 0.05)); j <= je; j++) for (let k = Math.max(1, zz(z0)), ke = Math.min(NZ - 2, zz(z1)); k <= ke; k++) for (let i = Math.max(1, zx(x0)), ie = Math.min(NX - 2, zx(x1)); i <= ie; i++) setz(zu, nr(i, j, k)); }
    zuRand = saum(zu);
  }
  const voll = i => an(fest, i) || an(zu, i), eng = i => an(rand, i) || an(zuRand, i);

  // ------------------------------------------------------------ Strecken
  L.stecke = p => { aktuell(); const i = zx(p.x), j = zy(p.y), k = zz(p.z); return drin(i, j, k) && !!voll(nr(i, j, k)); };
  function strecke(a, b, abstand) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dy, dz) / 0.12) || 1; let vor = -1; for (let s = 0; s <= n; s++) { const i = zx(a.x + dx * s / n), j = zy(a.y + dy * s / n), k = zz(a.z + dz * s / n); if (!drin(i, j, k)) continue; const q = nr(i, j, k); if (q === vor) continue; vor = q; if (abstand ? eng(q) : voll(q)) return false; } return true; }
  L.frei = (a, b, abstand = 0) => { aktuell(); return strecke(a, b, abstand); };
  const mitte = q => { const j = Math.floor(q / NXY), r = q - j * NXY, k = Math.floor(r / NX); return new THREE.Vector3(X0 + (r - k * NX + 0.5) * Z, Y0 + (j + 0.5) * Z, Z0 + (k + 0.5) * Z); };
  // Ein Sitzplatz liegt auf einem Bauteil: nächste freie Zelle darüber, sonst daneben. Nie durch ein Dach oder Brett hindurch
  function luft(p) { const i = zx(p.x), k = zz(p.z), j = zy(p.y); if (!drin(i, j, k)) return -1; for (let h = 0; h < 4; h++) if (drin(i, j + h, k) && !voll(nr(i, j + h, k))) return nr(i, j + h, k); for (let h = 0; h < 3; h++) for (const [a, b, c] of RICHTUNG) if (!b && drin(i + a, j + h, k + c) && !voll(nr(i + a, j + h, k + c))) return nr(i + a, j + h, k + c); return -1; }

  // ------------------------------------------------------------ Suche. Verschlossene Räume sind klein: Sie werden einmal ausgeflutet, danach steht sofort fest, dass kein Weg hinausführt
  function raum(q) { // Nummer des abgeschlossenen Raums, negativ: groß, nur zum Teil erkundet. Zwei große können verbunden sein
    if (kleine.has(q)) return kleine.get(q); const S = new Set([q]), Q = [q]; let gross = 0; for (let h = 0; h < Q.length && S.size < KLEIN && !gross; h++) for (const d of [1, -1, NX, -NX, NXY, -NXY]) { const o = Q[h] + d; if (o < 0 || o >= N || S.has(o) || voll(o)) continue; if (kleine.get(o) < 0) gross = kleine.get(o); S.add(o); Q.push(o); } const id = gross || (S.size >= KLEIN ? -q - 1 : q + 1); for (const o of S) kleine.set(o, id); return id;
  }
  const platz = new Int32Array(SATZ), wert = new Float32Array(SATZ), von = new Int32Array(SATZ), fertig = new Uint8Array(SATZ), hF = new Float32Array(SATZ * 2), hQ = new Int32Array(SATZ * 2); let hn = 0;
  const fach = q => { let h = Math.imul(q, 2654435761) >>> 15 & MASKE; while (platz[h] !== -1 && platz[h] !== q) h = h + 1 & MASKE; return h; };
  function rein(f, q) { let i = hn++; while (i) { const p = i - 1 >> 1; if (hF[p] <= f) break; hF[i] = hF[p]; hQ[i] = hQ[p]; i = p; } hF[i] = f; hQ[i] = q; }
  function raus() { const q = hQ[0], f = hF[--hn], w = hQ[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hF[c + 1] < hF[c]) c++; if (hF[c] >= f) break; hF[i] = hF[c]; hQ[i] = hQ[c]; i = c; } hF[i] = f; hQ[i] = w; return q; }
  const frei_oben = (q, h) => { for (let o = q + NXY, e = zy(h) * NXY + NXY; o < e; o += NXY) if (voll(o)) return false; return true; };
  function suche(s, e, grenze = GRENZE) { // e < 0: zur nächsten Stelle unter freiem Himmel
    platz.fill(-1); fertig.fill(0); hn = 0; const ej = Math.floor(e / NXY), er = e - ej * NXY, ek = Math.floor(er / NX), ei = er - ek * NX, schaetz = (i, j, k) => e < 0 ? 0 : Math.hypot(i - ei, j - ej, k - ek) * Z * 1.6; let zahl = 0; { const h = fach(s); platz[h] = s; wert[h] = 0; von[h] = -1; rein(0, s); }
    while (hn) { const q = raus(), h = fach(q); if (fertig[h]) continue; fertig[h] = 1; if (q === e || (e < 0 && frei_oben(q, HOCH[2]))) { const P = []; for (let o = q; o !== -1; o = von[fach(o)]) P.push(o); return P.reverse(); } if (++zahl > grenze) return null;
      const j = Math.floor(q / NXY), r = q - j * NXY, k = Math.floor(r / NX), i = r - k * NX, g = wert[h];
      for (const [a, b, c, d] of RICHTUNG) { const x = i + a, y = j + b, z = k + c; if (!drin(x, y, z)) continue; const o = nr(x, y, z); if (voll(o)) continue; if ((a && b) || (b && c) || (a && c)) if ((a && voll(q + a)) || (b && voll(q + b * NXY)) || (c && voll(q + c * NX))) continue; /* nicht über eine Kante schneiden */ const w = g + d * (eng(o) ? 2.6 : 1), f = fach(o); if (platz[f] === -1) { platz[f] = o; wert[f] = Infinity; } if (fertig[f] || w >= wert[f]) continue; wert[f] = w; von[f] = q; rein(w + schaetz(x, y, z), o); } }
    return null;
  }
  // Weg ins Freie, je Startzelle gemerkt. ohne: Räume, aus denen heute keiner hinausführt
  const hinaus = s => { if (wege.has(s)) return wege.get(s); const id = raum(s), P = ohne.has(id) ? null : suche(s, -1); if (!P) ohne.add(id); wege.set(s, P); return P; };
  function ueber(A, B) { // weite Wege: hinaus, über die Dächer, wieder hinunter
    const p = mitte(A.at(-1)), q = mitte(B.at(-1)), hoch = Math.max(p.y, q.y); for (const h of [hoch + 0.8, ...HOCH]) { if (h < hoch) continue; const u = p.clone().setY(h), v = q.clone().setY(h); if (strecke(p, u, 0) && strecke(u, v, 1) && strecke(v, q, 0)) return [...A.map(mitte), u, v, ...[...B].reverse().map(mitte)]; } return null;
  }
  L.weg = (a, b) => {
    aktuell(); const s = luft(a), e = luft(b); if (s < 0 || e < 0) return null; const key = s + '|' + e; if (gemerkt.has(key)) return gemerkt.get(key)?.map(p => p.clone()) ?? null; const ms = mitte(s), me = mitte(e); let W;
    if (strecke(ms, me, 0) && strecke(ms.clone().setY(ms.y + 0.3), me.clone().setY(me.y + 0.3), 0)) W = [ms, me]; else { const u = raum(s), v = raum(e); if (u !== v && (u > 0 || v > 0)) W = null; else { const A = hinaus(s), B = hinaus(e); if (!A !== !B) W = null; else { const P = suche(s, e, A && ms.distanceTo(me) > 22 ? KURZ : GRENZE / 2); W = P ? P.map(mitte) : A && ueber(A, B); } } }
    if (W) { // Schnur straff ziehen: möglichst mit Abstand, sonst wenigstens frei
      const T = [W[0]]; for (let i = 0; i < W.length - 1;) { let n = i + 1; for (const k of [1, 0]) { for (let j = Math.min(W.length - 1, i + 160); j > n; j = j - i > 24 ? j - 4 : j - 1) if (strecke(W[i], W[j], k)) { n = j; break; } if (n > i + 6 || (k && n > i + 1)) break; } T.push(W[n]); i = n; } W = T;
    }
    if (gemerkt.size > 400) gemerkt.clear(); gemerkt.set(key, W); return W && W.map(p => p.clone());
  };
  return L;
}
