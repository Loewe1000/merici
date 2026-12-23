// Orte der Burg: Umrisse und Namen für den Burgplan im Notizbuch, für die Schilder der Lichtspur und die Einweisung.
//   const O = createOrte(ANBAU.plan)     O.liste [{ id, name, form, ebene }]     O.bei(x, y, z) → Ort oder null     O.name(x, y, z) → Name oder ''
//   zeichnePlan(leinwand, { liste, ort: { x, y, z, yaw }, ziel: [x, y, z], spur: [[x, y, z] …], stand(o) → 'fertig' | 'offen' | 'spaeter' | 'zu' })
//     Tusche auf Pergament, Norden oben. Links die Burg, rechts drei Nebenkarten: Turmzimmer, unter der Erde (gestrichelt), Höhle. Passt ein Name nicht in seinen Raum, steht dort eine Zahl und der Name in der Liste
// form: zwei Ecken = Rechteck, mehr Punkte = Vieleck, [x, z, r] = Kreis. ebene -1 unter der Erde, 0, 1 oben im Turm. Was ein Gebiet in ANBAU.plan liefert, geht vor
import { F, parchment } from '../content.js';

const { hypot, min, max, abs, PI, sin, cos } = Math;
const EIGENE = [
  { id: 'vorplatz', name: 'Vor dem Tor', form: [[-10, 20], [10, 52]], ebene: 0 }, { id: 'vorburg', name: 'Vorburg', form: [[-12, -10], [12, 12]], ebene: 0 },
  { id: 'burghof', name: 'Burghof', form: [[-46, -12], [-12, 14]], ebene: 0 }, { id: 'brunnenhof', name: 'Brunnenhof', form: [[-46, 14], [-26, 30]], ebene: 0 }, { id: 'brunnenstube', name: 'Brunnenstube', form: [[-44, 19], [-28, 29]], ebene: -1 }, { id: 'gewoelbe', name: 'Emils Gewölbe', form: [[-45.5, -25.5], [-14.5, -12.5]], ebene: 0 },
  { id: 'dezimalhof', name: 'Dezimalhof', form: [[-10, -32], [10, -10]], ebene: 0 }, { id: 'binaerplatz', name: 'Binärplatz', form: [[10, -32], [28, -14]], ebene: 0 }, { id: 'turmhalle', name: 'Turmhalle', form: [0, -42.5, 9.4], ebene: 0 },
  { id: 'absatz', name: 'Absatz', form: [0, -42.5, 4.4], ebene: 1 }, { id: 'turm1', name: 'Turmzimmer 1', form: halb(-1), ebene: 1 }, { id: 'turm2', name: 'Turmzimmer 2', form: halb(1), ebene: 1 },
  { id: 'friedhof', name: 'Friedhof', form: [[12, -10], [36, 10]], ebene: 0 }, { id: 'mausoleum', name: 'Mausoleum', form: [[29.5, -3.5], [36, 3.5]], ebene: 0 },
  { id: 'kammer_a', name: 'Kammer A', form: [[42, -6], [54, 6]], ebene: -1 }, { id: 'kammer_b', name: 'Kammer B', form: [[56, -6], [68, 6]], ebene: -1 }, { id: 'kammer_c', name: 'Kammer C', form: [[70, -6], [82, 6]], ebene: -1 }, { id: 'krypta', name: 'Krypta', form: [[84, -9.5], [102, 9.5]], ebene: -1 },
  { id: 'hoehlengang', name: 'Höhlengang', form: [[-80, 35], [-56, 45]], ebene: 0 }, { id: 'hoehle', name: 'Höhle', form: [-96, 43, 21], ebene: 0 }, { id: 'strand', name: 'Strand', form: [[-110, 63.5], [-82, 74]], ebene: 0 },
];
function halb(s) { const o = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; o.push([s * Math.sin(a) * 9.2, -42.5 + Math.cos(a) * 9.2]); } return o; }
export const kreis = f => typeof f[0] === 'number', kasten = f => (kreis(f) ? [f[0] - f[2], f[1] - f[2], f[0] + f[2], f[1] + f[2]] : [min(...f.map(p => p[0])), min(...f.map(p => p[1])), max(...f.map(p => p[0])), max(...f.map(p => p[1]))]);
const flaeche = f => { const [a, b, c, d] = kasten(f); return (c - a) * (d - b); };
function drin(f, x, z) { if (kreis(f)) return hypot(x - f[0], z - f[1]) <= f[2]; const [a, b, c, d] = kasten(f); if (x < a || x > c || z < b || z > d) return false; if (f.length === 2) return true; let q = false; for (let i = 0, j = f.length - 1; i < f.length; j = i++) if (f[i][1] > z !== f[j][1] > z && x < (f[j][0] - f[i][0]) * (z - f[i][1]) / (f[j][1] - f[i][1]) + f[i][0]) q = !q; return q; }
export function createOrte(plan = []) {
  const deckt = (p, q) => { if (p.ebene !== q.ebene) return false; const [a, b, c, d] = kasten(p.form), [e, f, g, h] = kasten(q.form), s = max(0, min(c, g) - max(a, e)) * max(0, min(d, h) - max(b, f)); return s > 0.4 * flaeche(q.form) && flaeche(p.form) < 3 * flaeche(q.form); };
  const summe = q => plan.filter(p => (p.ebene || 0) === q.ebene).reduce((s, p) => { const [a, b, c, d] = kasten(p.form), [e, f, g, h] = kasten(q.form); return s + max(0, min(c, g) - max(a, e)) * max(0, min(d, h) - max(b, f)); }, 0) > 0.6 * flaeche(q.form);
  const P = plan.map(p => ({ ebene: 0, ...p })), liste = [...EIGENE.filter(e => !P.some(p => p.id === e.id || p.name === e.name || deckt(p, e)) && !(e.id === 'gewoelbe' && summe(e))), ...P];
  const O = { liste, bei(x, y, z) { const e = y < -2 ? -1 : y > 5 ? 1 : 0; let gut = null; for (const o of liste) if (o.ebene === e && drin(o.form, x, z) && (!gut || flaeche(o.form) < flaeche(gut.form))) gut = o; if (gut?.ebene === 1 && hypot(x, z + 42.5) < 4.4) return liste.find(o => o.name === 'Absatz') || gut; return gut; }, name: (x, y, z) => O.bei(x, y, z)?.name || '' };
  return O;
}

// ------------------------------------------------------------ Zeichnung
const TINTE = '#2e1a08', FELD = { fertig: ['rgba(255,246,214,.95)', TINTE, 1], offen: ['rgba(255,236,178,.62)', TINTE, 1], spaeter: ['rgba(120,84,40,.13)', 'rgba(46,26,8,.62)', 0.72], zu: ['rgba(0,0,0,0)', 'rgba(46,26,8,.38)', 0] };
const TREPPEN = [['Kellerhaus', 'Brunnenstube'], ['Mausoleum', 'Kammer A']];
export function zeichnePlan(leinwand, { liste, ort, ziel, spur = [], stand = () => 'offen', ebene = (x, y, z) => (y < -2 ? -1 : y > 5 ? 1 : 0), schrift = 16, wichtig = () => true }) {
  const W = leinwand.width, H = leinwand.height, x = leinwand.getContext('2d'), px = W / 690, S = n => n * px, G = n => n / 16 * schrift * W / (parseFloat(leinwand.style.width) || W); // S: Striche, G: Schrift, nie kleiner als der übrige Text
  parchment(x, W, H, 91); x.lineJoin = x.lineCap = 'round';
  liste = liste.map(o => (o.id === 'vorplatz' ? { ...o, form: [[-10, 20], [10, 42]], echt: o } : o)); const st0 = stand; stand = o => st0(o.echt || o); // der lange Weg vor dem Tor ist gekürzt, sonst werden alle Räume kleiner
  // Ein Streifen vom Pergamentrand bleibt frei. Karten: Räume, Platz auf dem Blatt, Titel
  const hoehle = o => o.ebene === 0 && kasten(o.form)[0] < -52, karten = [{ von: liste.filter(o => o.ebene === 0 && !hoehle(o)), r: [0.045, 0.05, 0.545, 0.9] }, { von: liste.filter(o => o.ebene === 1), r: [0.62, 0.1, 0.335, 0.21], titel: 'Oben im Turm' }, { von: liste.filter(o => o.ebene === -1), r: [0.62, 0.41, 0.335, 0.2], titel: 'Unter der Erde', tief: true }, { von: liste.filter(hoehle), r: [0.62, 0.7, 0.335, 0.24], titel: 'Höhle am Meer' }].filter(k => k.von.some(o => stand(o) !== 'zu'));
  for (const k of karten) { // Weit auseinanderliegende Räume rücken in der Nebenkarte zusammen
    const l = k.von.map(o => ({ o, k: kasten(o.form), dx: 0 })).sort((a, b) => a.k[0] - b.k[0]); if (k.tief) { let bis = l[0].k[2], weg = 0; for (const q of l) { const luecke = q.k[0] - bis; if (luecke > 8) weg += luecke - 5; q.dx = -weg; bis = max(bis, q.k[2]); } const mitte = (q => (q.k[1] + q.k[3]) / 2)(l[l.length - 1]); for (const q of l) q.dz = abs((q.k[1] + q.k[3]) / 2 - mitte) > 15 ? mitte - (q.k[1] + q.k[3]) / 2 : 0; }
    k.l = l; const b = [min(...l.map(q => q.k[0] + q.dx)), min(...l.map(q => q.k[1] + (q.dz || 0))), max(...l.map(q => q.k[2] + q.dx)), max(...l.map(q => q.k[3] + (q.dz || 0)))], [rx, ry, rw, rh] = [k.r[0] * W, k.r[1] * H, k.r[2] * W, k.r[3] * H], m = min(rw / (b[2] - b[0]), rh / (b[3] - b[1]), S(9)); k.m = m; k.x0 = rx + (rw - (b[2] - b[0]) * m) / 2 - b[0] * m; k.y0 = ry + (rh - (b[3] - b[1]) * m) / 2 - b[1] * m; k.rx = rx; k.ry = ry; k.rw = rw; }
  const auf = (k, q, X, Z) => [k.x0 + (X + q.dx) * k.m, k.y0 + (Z + (q.dz || 0)) * k.m], legende = [], text = (s, X, Y, g, farbe = TINTE, fett = '', hof = '') => { x.font = `${fett}${G(g)}px ${F.body}`; x.fillStyle = farbe; x.textAlign = 'center'; x.textBaseline = 'middle'; if (hof) { x.strokeStyle = hof; x.lineWidth = S(5); x.strokeText(s, X, Y); } x.fillText(s, X, Y); };
  const umriss = (k, q) => { const f = q.o.form; x.beginPath(); if (kreis(f)) { const [X, Y] = auf(k, q, f[0], f[1]); x.arc(X, Y, f[2] * k.m, 0, 7); } else { const e = f.length === 2 ? [f[0], [f[1][0], f[0][1]], f[1], [f[0][0], f[1][1]]] : f; e.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...auf(k, q, p[0], p[1]))); x.closePath(); } };
  for (const [oben, unten] of TREPPEN) { // Pfeil vom Eingang zur Nebenkarte, sonst weiß niemand, wie man hinunterkommt. Zuerst gezeichnet: Räume liegen darüber
    const [a, b] = [oben, unten].map(n => karten.flatMap(k => k.l.map(q => ({ k, q }))).find(({ q }) => q.o.name === n && stand(q.o) !== 'zu')); if (!a || !b) continue;
    const [X, Y] = auf(a.k, a.q, a.q.k[2], a.q.k[1] * 0.65 + a.q.k[3] * 0.35), [U, V0] = auf(b.k, b.q, (b.q.k[0] + b.q.k[2]) / 2, b.q.k[3]), V = V0 + S(3); x.strokeStyle = x.fillStyle = '#6b3a12'; x.lineWidth = S(1.8); x.setLineDash([S(5), S(5)]); x.beginPath(); x.moveTo(X, Y); x.bezierCurveTo((X + U) / 2, Y, U, Y, U, V + S(9)); x.stroke(); x.setLineDash([]);
    x.beginPath(); x.moveTo(U, V); x.lineTo(U + S(5), V + S(10)); x.lineTo(U - S(5), V + S(10)); x.closePath(); x.fill(); text('Treppe', (X + 3 * (X + U) / 2 + 4 * U) / 8, (7 * Y + V) / 8 + G(20), 15, '#6b3a12', '', '#d9c08a');
  }
  for (const k of karten) {
    if (k.titel) { x.font = `600 ${G(16)}px ${F.title}`; x.fillStyle = '#6b3a12'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(k.titel, k.rx + k.rw / 2, k.ry - S(9)); }
    const l = k.sortiert = [...k.l].sort((a, b) => flaeche(b.o.form) - flaeche(a.o.form));
    for (const q of l) { const [voll, linie] = FELD[stand(q.o)]; umriss(k, q); if (stand(q.o) !== 'zu') { x.fillStyle = '#e9d5a4'; x.fill(); } x.fillStyle = voll; x.fill(); x.strokeStyle = linie; x.lineWidth = S(stand(q.o) === 'zu' ? 1.2 : 2.2); x.setLineDash(k.tief ? [S(6), S(4)] : []); x.stroke(); x.setLineDash([]); }
  }
  // Spur, Fahne, Standort. Ein Punkt gehört auf die Karte seiner Ebene
  const punkt = (X, Y, Z) => { const e = ebene(X, Y, Z); let gut = null; for (const k of karten) for (const q of k.l) if (q.o.ebene === e) { const [a, b, c, d] = q.k, f = hypot(max(a - X, 0, X - c), max(b - Z, 0, Z - d)); if (!gut || f < gut.f) gut = { f, k, q }; } if (!gut) return null; const r = gut.k.r, [a, b, c, d] = gut.q.k, p = gut.f ? auf(gut.k, gut.q, max(a, min(c, X)), max(b, min(d, Z))) : auf(gut.k, gut.q, X, Z); return gut.f > 25 ? null : { k: gut.k, p: [max(r[0] * W, min((r[0] + r[2]) * W, p[0])), max(r[1] * H, min((r[1] + r[3]) * H, p[1]))] }; };
  x.strokeStyle = '#2b6fc4'; x.lineWidth = S(3); x.setLineDash([S(1), S(7)]); let k0 = null; x.beginPath(); for (const q of spur) { const r = punkt(...q); if (!r) { k0 = null; continue; } x[r.k === k0 ? 'lineTo' : 'moveTo'](...r.p); k0 = r.k; } x.stroke(); x.setLineDash([]);
  const Z = ziel && punkt(...ziel), I = ort && punkt(ort.x, ort.y, ort.z), belegt = [Z && [Z.p[0] - S(4), Z.p[1] - S(28), Z.p[0] + S(19), Z.p[1] + S(3)], I && [I.p[0] - S(9), I.p[1] - S(9), I.p[0] + S(9), I.p[1] + S(9)]].filter(Boolean);
  for (const k of karten) {
    const l = k.sortiert; for (const q of l) { // Name: ein- oder zweizeilig in den Raum, sonst Zahl. Der Schwerpunkt weicht kleineren Räumen aus, die im selben Raum liegen
      const st = stand(q.o); if (st === 'zu') continue; const [a, b, c, d] = q.k, inn = l.filter(r => r !== q && r.k[0] >= a - 0.6 && r.k[1] >= b - 0.6 && r.k[2] <= c + 0.6 && r.k[3] <= d + 0.6), rund = kreis(q.o.form) ? 0.95 : q.o.form.length > 4 ? 0.72 : 0.94, br = (c - a) * k.m * rund + (rund > 0.93 ? S(3) : 0), ho = (d - b) * k.m * 0.9, zeilen = [[q.o.name], q.o.name.split(' ')], farbe = st === 'spaeter' ? 'rgba(46,26,8,.7)' : TINTE, hof = st === 'spaeter' ? '#d2ba85' : '#f3e2b2', frei = (X, Y, w, h, streng = true) => !(streng && belegt.some(([e, f, g, i]) => X + w / 2 > e && X - w / 2 < g && Y + h / 2 > f && Y - h / 2 < i)) && !inn.some(r => { const [e, f] = auf(k, r, r.k[0], r.k[1]), [g, i] = auf(k, r, r.k[2], r.k[3]); return X + w / 2 > e && X - w / 2 < g && Y + h / 2 > f && Y - h / 2 < i; });
      const [mx, my] = auf(k, q, (a + c) / 2, (b + d) / 2); let gut = false; x.font = `${G(16)}px ${F.body}`;
      for (const z of zeilen) { const w = max(...z.map(s => x.measureText(s).width)), h = G(18) * z.length; if (w > br || h > ho) continue; for (const [v, streng] of [0, -0.2, 0.2, -0.3, 0.3, -0.38, 0.38].map(v => [v, true]).concat([0, -0.3, 0.3].map(v => [v, false]))) { const Y = my + v * (d - b) * k.m; if (abs(v) * (d - b) * k.m + h / 2 > (d - b) * k.m / 2 || !frei(mx, Y, w, h, streng)) continue; z.forEach((s, i) => text(s, mx, Y + (i - (z.length - 1) / 2) * G(18), 16, farbe, '', hof)); gut = true; break; } if (gut) break; }
      if (!gut && wichtig(q.o.echt || q.o)) { legende.push(q.o.name); const n = legende.length, rand = (d - b) * k.m / 2 + G(11), u = [...(q.o.form.length > 4 ? [-0.3, 0.3] : [0, -0.3, 0.3]).map(v => my + v * (d - b) * k.m), ...(k.tief ? [my + rand, my - rand] : [])].find(Y => frei(mx, Y, G(14), G(16))) ?? my; text(String(n), mx, u, 16, farbe, '700 ', hof); belegt.push([mx - G(8), u - G(7), mx + G(8), u + G(7)]); }
    }
  }
  if (Z) { const [X, Y] = Z.p; x.strokeStyle = TINTE; x.lineWidth = S(2.4); x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y - S(26)); x.stroke(); x.beginPath(); x.moveTo(X, Y - S(26)); x.lineTo(X + S(17), Y - S(20)); x.lineTo(X, Y - S(13)); x.closePath(); x.fillStyle = '#e0a52c'; x.fill(); x.lineWidth = S(1.6); x.stroke(); }
  if (I) { const [X, Y] = I.p, a = ort.yaw || 0; x.save(); x.translate(X, Y); x.rotate(-a); x.fillStyle = 'rgba(200,30,20,.28)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, S(26), -PI / 2 - 0.5, -PI / 2 + 0.5); x.closePath(); x.fill(); x.restore(); x.beginPath(); x.arc(X, Y, S(6), 0, 7); x.fillStyle = '#c81e14'; x.fill(); x.lineWidth = S(2); x.strokeStyle = '#fff3d8'; x.stroke(); }
  // Windrose
  const wx = W * 0.075, wy = H * 0.1; x.strokeStyle = x.fillStyle = TINTE; x.lineWidth = S(1.6); x.beginPath(); x.moveTo(wx, wy + S(16)); x.lineTo(wx, wy - S(12)); x.stroke(); x.beginPath(); x.moveTo(wx, wy - S(18)); x.lineTo(wx + S(5), wy - S(6)); x.lineTo(wx - S(5), wy - S(6)); x.closePath(); x.fill(); text('N', wx, wy - S(27), 16);
  return { hier: I && I.p.map(n => n / px), ziel: Z && Z.p.map(n => n / px), legende };
}
