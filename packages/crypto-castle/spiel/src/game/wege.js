// Wegenetz am Boden: trägt Lichtspur, Zielmarke, Kolks Flug in Räumen und die Prüfung, ob ein Ziel zu Fuß erreichbar ist.
//   const W = createWege({ anbau, boden(x, z, y), koerper(), tuerAuf(id), innen?(x, y, z) })
//     anbau    ANBAU aus world.js: { wege: [{ id, punkte: [[x, y, z] …], tuer?, flug? }], ersetzt: [ids] }     boden  Höhe unter (x, z), von y aus erreichbar (E.floorAt)
//     koerper  Kollisionskörper (E.colliders)     tuerAuf  Tür offen oder Schritt gelöst     innen  true, wo Kolk am Netz fliegen soll
//   W.weg(von, nach, offen?)   [[x, y, z] …] bis vor das Ziel oder null. von, nach: [x, y, z] oder { x, y, z }. offen(id) überschreibt tuerAuf
//   W.bisTuer(von, nach)       { punkte, tuer } bis zur ersten geschlossenen Tür auf dem Weg (tuer null: frei) oder null
//   W.route(von, nach)         { punkte, zu, tueren: [{ id, i, a, b }] } der Weg, endet notfalls vor der ersten geschlossenen Tür (zu). tueren: Kanten mit Tür unterwegs, i = Nummer des Punkts davor
//   W.platzVor(ziel, von)      [x, y, z] Stehplatz am Ziel, der von am nächsten liegt, oder null
//   W.steht(x, y, z)           Bodenhöhe, wenn die Figur dort Platz hat, sonst null
//   W.flugnetz()               { nodes: [{ p: [x, y, z], out }], links: [[Nummern]] } für Kolk
//   W.kanten                   [{ a, b, id, tuer, flug }] mit Punkten, W.fehler: Punkte ohne Boden (für dev/laufkette.mjs)
// Enden zweier Wege, die näher als 0,4 m liegen, sind verbunden. Die Höhe eines Punktes ist nur ein Anhalt, es gilt der Boden darunter.
const { hypot, abs, min, max, ceil, sin, cos, PI, atan2 } = Math, P3 = p => (Array.isArray(p) ? p : [p.x, p.y, p.z]), R = 0.33, STUFE = 0.62;

// Netz der heutigen Burg. Wer umbaut, liefert eigene Wege und nennt die alte Kennung in ANBAU.ersetzt
const TX = 0, TZ = -42.5, tw = (a, r, y) => [TX + sin(a) * r, y, TZ + cos(a) * r], TREPPE = Array.from({ length: 20 }, (_, k) => tw(0.571 + PI * 3 * k / 19, 2.7, 9 * k / 19));
export const NETZ = [
  { id: 'vorburg', punkte: [[0, 0, 50], [0.4, 0, 45], [-0.4, 0, 40.5], [0.4, 0, 37], [0.8, 0, 33.6], [0, 0, 28], [0, 0, 23], [0, 0, 17], [0, 0, 12.5], [0, 0, 8.6], [1.7, 0, 7.6], [1.7, 0, 5], [1.7, 0, 0], [1.7, 0, -4.4], [0, 0, -8.6]] }, { id: 'vorburg', punkte: [[0, 0, -8.6], [0, 0, -12]], tuer: 'tor_turm' },
  { id: 'vorburg', punkte: [[1.7, 0, 0], [0.6, 0, -1.5], [-2.4, 0, -1], [-6, 0, 0.6], [-10.6, 0, 1]] }, { id: 'vorburg', punkte: [[-10.6, 0, 1], [-14.5, 0, 1]], tuer: 'tor_burghof' },
  { id: 'vorburg', punkte: [[1.7, 0, 0], [6, 0, 0], [10.6, 0, 0]] }, { id: 'vorburg', punkte: [[10.6, 0, 0], [14.5, 0, 0]], tuer: 'tor_gruft' },
  { id: 'vorburg', punkte: [[-0.4, 0, 40.5], [-4, 0, 41.3], [-7, 0, 42], [-12, 0, 43.6], [-16, 0, 45], [-21.5, 0, 46], [-27, 0, 46.6], [-32, 0, 46.4], [-37, 0, 45.9], [-41.5, 0, 44.4], [-46, 0, 42.6], [-51, 0, 41], [-54, 0, 40.2]] },
  { id: 'burghof', punkte: [[-14.5, 0, 1], [-19, 0, 1], [-24, 0, 0.4], [-28, 0, -2.6], [-33, 0, -2.6], [-34.6, 0, 0], [-35.6, 0, 5], [-36, 0, 9], [-36, 0, 12.4]] },
  { id: 'burghof', punkte: [[-33, 0, -2.6], [-38, 0, -4.4], [-41, 0, -7], [-41, 0, -10.4]] },
  { id: 'brunnen', punkte: [[-36, 0, 12.4], [-36, 0, 15.2]], tuer: 'gate894' },
  { id: 'brunnen', punkte: [[-36, 0, 15.2], [-34, 0, 15], [-31, 0, 15]] },
  { id: 'brunnen', punkte: [[-31, 0, 15], [-31, 0, 16.6], [-31, -2.5, 20], [-31, -5, 24.4], [-33.5, -5, 24.6], [-36, -5, 23.4]], tuer: 'well', flug: 1.9 },
  { id: 'gewoelbe', punkte: [[-41, 0, -10.4], [-41, 0, -13.6]], tuer: 'chain371' },
  { id: 'gewoelbe', punkte: [[-41, 0, -13.6], [-40.6, 0, -18.6], [-36.8, 0, -18.35], [-33.6, 0, -18.35], [-29.5, 0, -19], [-24, 0, -19], [-20.6, 0, -18.2], [-17.8, 0, -17.6]], flug: 1.8 },
  { id: 'dezimalhof', punkte: [[0, 0, -12], [1.5, 0, -15], [1.5, 0, -20], [2.4, 0, -25], [0, 0, -29.8]] },
  { id: 'dezimalhof', punkte: [[1.5, 0, -20], [5.2, 0, -21.7], [7, 0, -22.7], [8.4, 0, -23]] },
  { id: 'dezimalhof', punkte: [[1.5, 0, -15], [-4, 0, -16.5], [-7, 0, -19.4], [-7, 0, -22.6]] },
  { id: 'binaerplatz', punkte: [[8.4, 0, -23], [12.4, 0, -23]], tuer: 'iron' },
  { id: 'turm', punkte: [[0, 0, -29.8], [0, 0, -34]], tuer: 'wood123' },
  { id: 'turm', punkte: [[0, 0, -34], tw(0.35, 6.4, 0), tw(0.5, 4.2, 0)] },
  { id: 'turm', punkte: [tw(0.5, 4.2, 0), ...TREPPE, tw(4.3, 2.9, 9), [-3.1, 9, -42.5]], flug: 1.6 },
  { id: 'turm', punkte: [[-3.1, 9, -42.5], [-5.3, 9, -43]], tuer: 'tz', flug: 1.7 },
  { id: 'turm', punkte: [[-5.3, 9, -43], [-5.6, 9, -46.8], [-2.7, 9, -47.4], [-1.7, 9, -49.5]], flug: 1.8 },
  { id: 'turm', punkte: [[-1.7, 9, -49.5], [1.8, 9, -49.5]], tuer: 'delta', flug: 1.7 },
  { id: 'turm', punkte: [[1.8, 9, -49.5], [5.6, 9, -46], [6.6, 9, -42.5]], flug: 1.8 },
  { id: 'friedhof', punkte: [[14.5, 0, 0], [20, 0, 0], [25, 0, 0], [27.4, 0, 0]] },
  { id: 'gruft', punkte: [[27.4, 0, 0], [30.6, 0, 0]], tuer: 'ivy' },
  { id: 'gruft', punkte: [[30.6, 0, 0], [31.6, 0, 0]] },
  { id: 'gruft', punkte: [[31.6, 0, 0], [33.6, -1.1, 0], [36.4, -3.1, 0], [40, -5.6, 0], [43.4, -7, 0]], tuer: 'gitter', flug: 1.8 },
  { id: 'gruft', punkte: [[43.4, -7, 0], [48, -7, 0], [52.4, -7, 0]] },
  { id: 'gruft', punkte: [[52.4, -7, 0], [55.4, -7, 0]], tuer: 'mitm', flug: 1.9 },
  { id: 'gruft', punkte: [[55.4, -7, 0], [61, -7, 0], [66.4, -7, 0]] },
  { id: 'gruft', punkte: [[66.4, -7, 0], [69.4, -7, 0]], tuer: 'cert', flug: 1.9 },
  { id: 'gruft', punkte: [[69.4, -7, 0], [75, -7, 0], [80.4, -7, 0]] },
  { id: 'gruft', punkte: [[80.4, -7, 0], [82.9, -7, 0]], tuer: 'sig', flug: 1.9 },
  { id: 'gruft', punkte: [[82.9, -7, 0], [84, -7, -1.3], [86, -7, -0.4], [89, -7, 0], [93.4, -7, 0]] },
  { id: 'hoehle', punkte: [[-54, 0, 40.2], [-59.4, 0, 40]] },
  { id: 'hoehle', punkte: [[-59.4, 0, 40], [-63, 0, 40]], tuer: 'p1' }, { id: 'hoehle', punkte: [[-63, 0, 40], [-65.4, 0, 40]] },
  { id: 'hoehle', punkte: [[-65.4, 0, 40], [-69, 0, 40]], tuer: 'p2' }, { id: 'hoehle', punkte: [[-69, 0, 40], [-71.4, 0, 40]] },
  { id: 'hoehle', punkte: [[-71.4, 0, 40], [-75, 0, 40]], tuer: 'p3' },
  { id: 'hoehle', punkte: [[-75, 0, 40], [-79, 0, 40], [-83, 0, 40], [-87, 0, 40], [-91, 0, 40], [-95, 0, 39], [-100, 0, 38]] },
  { id: 'hoehle', punkte: [[-91, 0, 40], [-93.6, 0, 41.4], [-94.7, 0, 44.6], [-94.4, 0, 47.4], [-92, 0, 50], [-94, 0, 53.6], [-96, 0, 57], [-96, 0, 60.4], [-96, 0, 64], [-96, 0, 69]] },
];

export function createWege({ anbau = {}, boden = (x, z, y) => y, koerper = () => [], tuerAuf = () => true, innen = () => true } = {}) {
  const weg = new Set(anbau.ersetzt || []), quelle = [...NETZ.filter(w => !weg.has(w.id)), ...(anbau.wege || [])], K = [], ecken = [], kanten = [], fehler = [];
  // ------------------------------------------------------------ Netz: Punkte auf den Boden setzen, lange Stücke teilen, Enden verbinden
  const neu = (p, id) => { let y = NaN, ok = false; for (const d of [0.35, 1.5, 3, 6]) { y = boden(p[0], p[2], p[1] + d); if ((ok = Number.isFinite(y) && abs(y - p[1]) < 3 + d)) break; } if (!ok) fehler.push({ id, punkt: p, grund: 'kein Boden' }); ecken.push([p[0], ok ? y : p[1], p[2]]); return ecken.length - 1; };
  const enden = [];
  for (const w of quelle) { let vor = -1; (w.punkte || []).forEach((p, i, L) => { const n = neu(p, w.id); if (i) { const a = L[i - 1], d = hypot(p[0] - a[0], p[2] - a[2]), t = ceil(d / 6); if (d > 6.05) fehler.push({ id: w.id, punkt: p, grund: `${d.toFixed(1)} m lang` }); let q = vor; for (let k = 1; k < t; k++) { const f = k / t, z = neu([a[0] + (p[0] - a[0]) * f, a[1] + (p[1] - a[1]) * f, a[2] + (p[2] - a[2]) * f], w.id); kanten.push({ i: q, j: z, id: w.id, tuer: w.tuer, flug: w.flug }); q = z; } kanten.push({ i: q, j: n, id: w.id, tuer: w.tuer, flug: w.flug }); } if (!i || i === L.length - 1) enden.push(n); vor = n; }); }
  const chef = ecken.map((_, i) => i), wurzel = i => (chef[i] === i ? i : (chef[i] = wurzel(chef[i])));
  for (const e of enden) ecken.forEach((q, i) => { if (i !== e && hypot(q[0] - ecken[e][0], q[2] - ecken[e][2]) < 0.4 && abs(q[1] - ecken[e][1]) < 1.2) chef[wurzel(e)] = wurzel(i); });
  for (const k of kanten) { k.i = wurzel(k.i); k.j = wurzel(k.j); k.a = ecken[k.i]; k.b = ecken[k.j]; k.l = hypot(k.b[0] - k.a[0], k.b[1] - k.a[1], k.b[2] - k.a[2]); (K[k.i] ||= []).push(k); (K[k.j] ||= []).push(k); }

  // ------------------------------------------------------------ Hat die Figur Platz? Kommt sie geradeaus von a nach b?
  let nah = [], nx = 1e9, nz = 1e9; const um = (x, z) => { if (abs(x - nx) + abs(z - nz) < 3) return nah; nx = x; nz = z; const r = 6; return (nah = koerper().filter(c => c.ring || c.mobil || (c.circle ? abs(c.cx - x) < r + c.r && abs(c.cz - z) < r + c.r : c.x0 < x + r && c.x1 > x - r && c.z0 < z + r && c.z1 > z - r))); };
  function platz(x, y, z) {
    for (const c of um(x, z)) { if (!c.on || c.y1 <= y + 0.3 || c.y0 >= y + 1.8) continue;
      if (c.ring) { const dx = x - c.cx, dz = z - c.cz, d = hypot(dx, dz); if (d <= c.rIn - R || d >= c.rOut + R) continue; const an = atan2(dx, dz); if (c.gaps.some(g => abs(((an - g.a + PI * 3) % (PI * 2)) - PI) < g.half && (g.y1 === undefined || y < g.y1))) continue; return false; }
      if (c.circle) { if (hypot(x - c.cx, z - c.cz) < c.r + R) return false; continue; }
      const dx = x - max(c.x0, min(x, c.x1)), dz = z - max(c.z0, min(z, c.z1)); if (dx * dx + dz * dz < R * R) return false; }
    return true;
  }
  const steht = (x, y, z) => { const h = boden(x, z, y); return Number.isFinite(h) && abs(h - y) < STUFE + 1.2 && platz(x, h, z) ? h : null; };
  function gerade(a, b, s = 0.3) { const d = hypot(b[0] - a[0], b[2] - a[2]), n = max(1, ceil(d / s)); let y = a[1]; for (let i = 1; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[2] + (b[2] - a[2]) * i / n, h = boden(x, z, y); if (!Number.isFinite(h) || abs(h - y) > 0.45 + 0.1 * (d / n) || !platz(x, h, z)) return false; y = h; } return abs(y - b[1]) < 0.7; }
  const fuss = (p, k) => { const dx = k.b[0] - k.a[0], dz = k.b[2] - k.a[2], q = dx * dx + dz * dz, t = q < 1e-6 ? 0 : max(0, min(1, ((p[0] - k.a[0]) * dx + (p[2] - k.a[2]) * dz) / q)); return { k, t, p: [k.a[0] + dx * t, k.a[1] + (k.b[1] - k.a[1]) * t, k.a[2] + dz * t] }; };
  // Vom Platz p auf das Netz: erst geradeaus, sonst mit einer kleinen Rastersuche um Möbel herum
  function anschluss(start, frei) {
    const p = start[0], L = kanten.filter(k => !k.tuer || frei(k.tuer)).map(k => fuss(p, k)).filter(f => abs(f.p[1] - p[1]) < 3.4).map(f => Object.assign(f, { d: hypot(f.p[0] - p[0], f.p[2] - p[2]) })).filter(f => f.d < 22).sort((a, b) => a.d - b.d);
    for (const s of start.slice(0, 4)) for (const f of L.slice(0, 10)) if (f.d < 0.3 || gerade(s, f.p)) return { ...f, spur: [s, f.p] };
    const Z = 0.35, X = p[0], Y = p[2], key = (i, j) => i * 1000 + j, da = new Map(), S = []; for (const s of start) { const i = Math.round((s[0] - X) / Z), j = Math.round((s[2] - Y) / Z); if (!da.has(key(i, j))) { da.set(key(i, j), null); S.push({ i, j, y: s[1], p: s, vor: null }); } }
    const ziel = L.slice(0, 60); for (let n = 0; n < S.length && n < 4000; n++) { const c = S[n]; for (const f of ziel) { const g = fuss(c.p, f.k), d = hypot(g.p[0] - c.p[0], g.p[2] - c.p[2]); if (d > 0.9 || abs(g.p[1] - c.p[1]) > 0.8 || (d > 0.3 && !gerade(c.p, g.p))) continue; let q = c; const w = []; while (q) { w.unshift(q.p); q = q.vor; } return { ...g, spur: glatt([...w, g.p]) }; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = c.i + di, j = c.j + dj, k = key(i, j); if (abs(i) > 40 || abs(j) > 40 || da.has(k)) continue; const q = [X + i * Z, 0, Y + j * Z], h = boden(q[0], q[2], c.y); if (!Number.isFinite(h) || abs(h - c.y) > STUFE) continue; /* so hoch, wie die Figur steigt */ da.set(k, 1); if (!platz(q[0], h, q[2])) continue; q[1] = h; S.push({ i, j, y: h, p: q, vor: c }); } }
    return null;
  }
  const glatt = L => { const o = [L[0]]; let i = 0; while (i < L.length - 1) { let j = min(L.length - 1, i + 24); while (j > i + 1 && !gerade(L[i], L[j])) j--; o.push(L[j]); i = j; } return o; };
  // Stehplätze vor einem Ziel: so nah, dass man es bedienen kann. Das Ziel selbst (Apparat, Truhe, Zettel) steht meist an oder in einer Wand
  function vor(z) { const o = []; for (const r of [0, 0.7, 1.1, 1.5, 1.9, 2.4, 3]) for (let k = 0; k < (r ? 16 : 1); k++) { const a = k * PI / 8, x = z[0] + sin(a) * r, q = z[2] + cos(a) * r; for (const y of [z[1], z[1] - 1.7]) { const h = steht(x, y, q); if (h === null || z[1] - h > 3.6 || h - z[1] > 1) continue; if (sicht([x, h + 1.4, q], z)) o.push([x, h, q]); break; } } return o; }
  // Auf dem letzten Dreiviertelmeter darf das Ziel in seiner Wand oder seinem Gerät stecken. Kommt danach wieder Luft, war es eine fremde Wand
  function sicht(a, b) {
    const d = hypot(b[0] - a[0], b[2] - a[2]), n = ceil(d / 0.12); let drin = false;
    const zu = (x, y, z) => { for (const c of um(x, z)) { if (!c.on || c.y1 < y || c.y0 > y || c.y1 - c.y0 < 1.9) continue; if (c.ring) { const r = hypot(x - c.cx, z - c.cz); if (r > c.rIn && r < c.rOut) { const an = atan2(x - c.cx, z - c.cz); if (!c.gaps.some(g => abs(((an - g.a + PI * 3) % (PI * 2)) - PI) < g.half)) return true; } } else if (c.circle ? hypot(x - c.cx, z - c.cz) < c.r : x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true; } return false; };
    for (let i = 1; i <= n; i++) { const t = i / n; if (zu(a[0] + (b[0] - a[0]) * t, a[1] + (max(b[1], a[1] - 1) - a[1]) * t, a[2] + (b[2] - a[2]) * t)) { if (d * (1 - t) > 0.75) return false; drin = true; } else if (drin) return false; } return true;
  }

  function suche(von, nach, frei) {
    const a = P3(von), b = P3(nach), V = vor(b); nx = 1e9; if (!V.length) return null; const h = boden(a[0], a[2], a[1] + 0.3), S = [a[0], Number.isFinite(h) && abs(h - a[1]) < 1.5 ? h : a[1], a[2]];
    if (hypot(S[0] - b[0], S[2] - b[2]) < 2.6 && abs(b[1] - S[1]) < 3 && sicht([S[0], S[1] + 1.4, S[2]], b)) return { punkte: [S, S], kanten: [] }; // steht schon davor
    for (const v of [...V].sort((p, q) => hypot(p[0] - S[0], p[2] - S[2]) - hypot(q[0] - S[0], q[2] - S[2])).slice(0, 8)) if (hypot(v[0] - S[0], v[2] - S[2]) < 9 && abs(v[1] - S[1]) < 2 && gerade(S, v)) return { punkte: [S, v], kanten: [] };
    const A = anschluss([S], frei), Z = A && anschluss(V, frei); if (!Z) return null; if (A.k === Z.k) return { punkte: putz([...A.spur, ...[...Z.spur].reverse()]), kanten: [A.k] };
    const dist = new Map(), her = new Map(), auf = new Set(), setze = (n, d, k, v) => { if (d < (dist.get(n) ?? 1e9)) { dist.set(n, d); her.set(n, [k, v]); auf.add(n); } }; setze(A.k.i, A.t * A.k.l, A.k, -1); setze(A.k.j, (1 - A.t) * A.k.l, A.k, -1);
    while (auf.size) { let u = -1; for (const n of auf) if (u < 0 || dist.get(n) < dist.get(u)) u = n; auf.delete(u); for (const k of K[u]) if (!k.tuer || frei(k.tuer)) setze(k.i === u ? k.j : k.i, dist.get(u) + k.l, k, u); }
    const di = (dist.get(Z.k.i) ?? 1e9) + Z.t * Z.k.l, dj = (dist.get(Z.k.j) ?? 1e9) + (1 - Z.t) * Z.k.l; if (min(di, dj) >= 1e9) return null; let n = di <= dj ? Z.k.i : Z.k.j; const mitte = [], kk = [Z.k]; while (n >= 0) { mitte.unshift(ecken[n]); const [k, v] = her.get(n); kk.unshift(k); n = v; }
    return { punkte: putz([...A.spur, ...mitte, ...[...Z.spur].reverse()]), kanten: kk };
  }
  const putz = L => { const o = L.filter((p, i) => !i || hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1], p[2] - L[i - 1][2]) > 0.05); return o.map(p => p.map(v => +v.toFixed(3))); };
  const nahe = (p, q) => hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.05;
  // Abseits aller Wege (im Wald, auf einem Sims): geradeaus zum nächsten Punkt des Netzes, von dem es weitergeht. Nur für route(), weg() bleibt streng
  function zurueck(von, nach) {
    const p = P3(von), L = kanten.map(k => fuss(p, k)).filter(f => abs(f.p[1] - p[1]) < 5).sort((a, b) => hypot(a.p[0] - p[0], a.p[2] - p[2]) - hypot(b.p[0] - p[0], b.p[2] - p[2]));
    for (const f of L.slice(0, 3)) { const r = W.route(f.p, nach, false); if (r) return { ...r, punkte: [p.slice(0, 3), ...r.punkte], tueren: r.tueren.map(t => ({ ...t, i: t.i + 1 })) }; } return null;
  }
  const W = {
    kanten, fehler, steht, gerade,
    weg: (von, nach, offen = tuerAuf) => suche(von, nach, offen)?.punkte ?? null,
    bisTuer(von, nach) { const s = suche(von, nach, () => true); if (!s) return null; const zu = s.kanten.find(k => k.tuer && !tuerAuf(k.tuer)); if (!zu) return { punkte: s.punkte, tuer: null }; const m = s.punkte.findIndex(p => nahe(p, zu.a) || nahe(p, zu.b)); return { punkte: m < 0 ? s.punkte.slice(0, 1) : s.punkte.slice(0, m + 1), tuer: zu.tuer }; },
    route(von, nach, abseits = true) {
      let s = suche(von, nach, tuerAuf), zu = null; if (!s) { const b = W.bisTuer(von, nach); if (!b) return abseits ? zurueck(von, nach) : null; s = { punkte: b.punkte, kanten: [] }; zu = b.tuer; if (!zu) return null; }
      const tueren = []; for (const k of s.kanten) { if (!k.tuer || tueren.some(t => t.id === k.tuer)) continue; const i = s.punkte.findIndex(p => nahe(p, k.a) || nahe(p, k.b)); if (i >= 0) tueren.push({ id: k.tuer, i, a: k.a, b: k.b }); }
      // Anfang und Ende gestrafft: Wer mitten im Raum steht, geht geradeaus los und nicht erst zurück auf den Weg
      const L = s.punkte, l = L.length - 1, erste = min(l, 8, tueren[0]?.i ?? l), letzte = max(0, l - 8, tueren.length ? tueren[tueren.length - 1].i + 1 : 0); let a = erste, e = letzte; while (a > 1 && !gerade(L[0], L[a])) a--; e = max(e, a); while (e < l - 1 && !gerade(L[e], L[l])) e++;
      return { punkte: L.filter((_, i) => !i || i === l || (i >= a && i <= e)), zu, tueren: tueren.map(t => ({ ...t, i: t.i && t.i - max(0, a - 1) })) };
    },
    platzVor(ziel, von) { const b = P3(ziel), a = P3(von), h = hypot; nx = 1e9; let gut = null, d = 1e9; for (const v of vor(b)) { const q = h(v[0] - b[0], v[2] - b[2]) * 1.6 + 0.25 * h(v[0] - a[0], v[2] - a[2]); if (q < d) { d = q; gut = v; } } return gut; },
    flugnetz() { // Punkte in Räumen samt dem ersten Punkt davor unter freiem Himmel
      const drin = i => innen(ecken[i][0], ecken[i][1] + 1.6, ecken[i][2]), nr = new Map(), nodes = [], links = [], hoch = new Map(); for (const k of kanten) for (const i of [k.i, k.j]) hoch.set(i, min(hoch.get(i) ?? 9, k.flug ?? 2.1));
      const n = i => { if (!nr.has(i)) { nr.set(i, nodes.length); const [x, y, z] = ecken[i]; nodes.push({ p: [x, y + hoch.get(i), z], out: !drin(i) }); links.push([]); } return nr.get(i); };
      for (const k of kanten) { if (!drin(k.i) && !drin(k.j)) continue; const a = n(k.i), b = n(k.j); links[a].push(b); links[b].push(a); } return { nodes, links };
    },
  };
  return W;
}
