// Schreibpult mit Walzen: Hier kommt das Ergebnis eines Fundstücks zurück ins Spiel. Das Pergament liegt auf der Platte und hängt in der Nahansicht rechts auf dem Brett.
//   PULTE.rolle = [{ titel, fund: 'fund1', walzen, loesung, gruppen, fehler, hilfe?, frage? }, platz]      Einträge kommen aus src/raum/<gebiet>.js, placement.js baut sie mit blattpult(eintrag)(ctx)
//     walzen   '0-9' | 'ABC…' | beliebige Zeichenfolge, z. B. '123456'
//     loesung  Zeichenfolge, eine Walze je Zeichen          gruppen  [[Zahl der Walzen, Beschriftung], …] steht unter den Walzen. Beide dürfen Funktionen von B sein
//     frage    nur, wenn der Schritt in src/inhalt keine hat: { text, format } oder Funktion davon
//     fehler   eingabe => Satz oder fester Satz: gezielte Rückmeldung zu genau dieser falschen Eingabe ('104')
//   platz: free: true, dann bleibt das Pergament auch nach dem Lösen ansehbar · gitter: 'tor_x' Raumgitter, das bis zur Lösung zu bleibt. Ursprung = Mitte, der Boden liegt bei y = -BODEN.
import * as THREE from 'three';
import { MM, textMesh } from './core.js';
import { drum, lever, frame, box, cyl, DIGITS, LETTERS } from './drums.js';
import { DOCS } from '../content.js';

export const BODEN = 1.35; // Höhe der Apparatmitte über dem Boden
const SCHRIFT = '"IM Fell English", Georgia, serif';

// ---------------------------------------------------------------- Holz mit Maserung (eine Textur für alle Pulte)
let HOLZ = null;
function holz() {
  if (HOLZ) return HOLZ; const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#5d3a20'; x.fillRect(0, 0, 256, 256);
  let s = 7; const z = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 90; i++) { const y = z() * 256, a = 2 + z() * 5, p = z() * 6; x.strokeStyle = z() < 0.62 ? `rgba(28,14,6,${0.1 + z() * 0.22})` : `rgba(176,120,70,${0.06 + z() * 0.12})`; x.lineWidth = 0.6 + z() * 2; x.beginPath(); for (let u = 0; u <= 256; u += 16) x.lineTo(u, y + Math.sin((u / 256) * 2 * Math.PI + p) * a); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (HOLZ = new THREE.MeshStandardMaterial({ map: t, roughness: 0.72, metalness: 0 }));
}
const brett = (w, h, d, x, y, z) => { const b = box(w, h, d, holz(), x, y, z), u = b.geometry.attributes.uv; for (let i = 0; i < u.count; i++) { const f = Math.floor(i / 4), a = f < 2 ? d : w, c = f === 2 || f === 3 ? d : h; let U = u.getX(i) * a, V = u.getY(i) * c; if (c > a) [U, V] = [V, U]; u.setXY(i, U * 1.3 + f * 0.17, V * 2.2 + y); } return b; };

// Verkleinertes Pergament für die Platte; gemalt wird erst, wenn jemand in der Nähe ist
function pergament(fund, W) {
  const d = DOCS[fund], a = d ? d.aspect : 1.4, w = 384, h = Math.round(w * a), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#e6d6b0'; x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, W * a), new THREE.MeshStandardMaterial({ map: t, color: 0xc9c3b6, roughness: 1 })); m.receiveShadow = true; let los = !d;
  return { mesh: m, H: W * a, lade() { if (los) return; los = true; const g = document.createElement('canvas'), B = d.W || 1000; g.width = B; g.height = Math.round(B * a); const y = g.getContext('2d'); d.draw(y, g.width, g.height); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, w, h); g.width = g.height = 0; t.needsUpdate = true; } };
}

// ---------------------------------------------------------------- das Pult
const zeichen = w => (Array.isArray(w) ? w : !w || w === '0-9' ? DIGITS : /^(ABC|A-Z)/.test(w) && w.length !== 4 ? LETTERS : [...w]);
export const blattpult = o => ctx => {
  const von = x => (typeof x === 'function' ? x(ctx.B) : x), gruppen = von(o.gruppen), code = [...von(o.loesung)], n = code.length, chars = zeichen(o.walzen), g = new THREE.Group(); g.userData.mechRoot = true; ctx.nenne('pult', g);
  const R = 0.2, DW = 0.185, S = 0.212, W = n * S + 0.25, H = 0.4, px = 0, py = 0.16;
  // Kasten mit Walzen und Hebel
  const kasten = new THREE.Group(); kasten.position.set(px, py, 0); g.add(kasten); const fr = frame(W, H, { style: 'holz', rim: 0.04, d: 0.2 }); kasten.add(fr);
  const xw = i => -W / 2 + 0.03 + DW / 2 + i * S, sv = ctx.load() || {}; let wach = false, zt = -1;
  const ds = code.map((c, i) => { const d = drum({ chars, r: R, w: DW, style: 'bone', label: `Walze ${i + 1}`, audio: ctx.audio, start: sv.v && sv.v[i] < chars.length ? sv.v[i] : 0, onChange: () => { if (!wach) return; ctx.save({ v: ds.map(x => x.index) }); ctx.melde('eingestellt', true); } }); d.group.position.set(xw(i), 0, -0.1); kasten.add(d.group); return d; }); wach = true;
  const strichlein = (y, s) => { const m = box(n * S - 0.02, 0.012, 0.012, MM.brass, xw(0) + ((n - 1) * S) / 2, y, 0.125); m.castShadow = false; kasten.add(m); for (const x of [xw(0) - DW / 2 - 0.004, xw(n - 1) + DW / 2 + 0.004]) kasten.add(box(0.012, 0.012, 0.11, MM.brass, x, y, 0.07)); }; strichlein(0.066); strichlein(-0.066); // Lesefenster
  const eingabe = () => ds.map(d => d.char).join(''), L = lever({ audio: ctx.audio, s: 0.95, onPull: () => { const e = eingabe(); if (ctx.check(e === code.join(''), (typeof o.fehler === 'function' ? o.fehler(e) : o.fehler) || 'Das stimmt noch nicht. Geh die Schritte auf dem Pergament noch einmal durch.', e)) zt = 0; } }); L.group.position.set(W / 2 - 0.085, 0, 0.012); kasten.add(L.group);
  // Kopfbrett mit Titel, darunter die Beschriftung der Walzen
  const kopf = brett(W + 0.08, 0.13, 0.05, px, py + H / 2 + 0.105, 0); g.add(kopf); const tt = textMesh(o.titel, W - 0.02, 0.1, { px: 900, fg: '#f3dfae' }); tt.position.set(px, py + H / 2 + 0.105, 0.027); g.add(tt);
  if (gruppen) { const leiste = brett(W + 0.08, 0.075, 0.03, px, py - H / 2 - 0.078, 0.03); g.add(leiste); let i = 0; for (const [k, txt] of gruppen) { const m = textMesh(txt, k * S - 0.012, 0.062, { px: 900, fg: '#f3dfae', font: `600 46px ${SCHRIFT}`, pad: 4 }); m.position.set(px + xw(i) + ((k - 1) * S) / 2, py - H / 2 - 0.078, 0.047); g.add(m); if (i) { const t = box(0.006, 0.06, 0.006, MM.brass, px + xw(i) - S / 2, py - H / 2 - 0.078, 0.047); g.add(t); } i += k; } }
  // schräge Schreibplatte mit Blatt, Feder und Tintenfass
  const platte = new THREE.Group(); platte.position.set(px, -0.305, 0.17); platte.rotation.x = -0.86; g.add(platte); platte.add(brett(W + 0.1, 0.44, 0.035, 0, 0, -0.018), brett(W + 0.1, 0.03, 0.06, 0, -0.22, 0.004));
  const bl = pergament(o.fund, 0.27); bl.mesh.position.set(-0.16, 0.005, 0.004); bl.mesh.rotation.z = 0.05; platte.add(bl.mesh); const drunter = new THREE.Mesh(new THREE.PlaneGeometry(0.27, bl.H), MM.bone); drunter.position.set(-0.14, 0.0, 0.002); drunter.rotation.z = -0.04; platte.add(drunter);
  const fass = cyl(0.03, 0.05, MM.dark, 18, 0.036); fass.rotation.x = 0.86; fass.position.set(W / 2 - 0.12, 0.13, 0.03); const kiel = new THREE.Group(); { const s = cyl(0.0035, 0.26, MM.bone, 8, 0.002); s.position.y = 0.13; const fa = new THREE.Shape(); fa.moveTo(0, 0.07); fa.quadraticCurveTo(0.035, 0.14, 0.012, 0.29); fa.quadraticCurveTo(-0.022, 0.2, 0, 0.07); const fm = new THREE.Mesh(new THREE.ShapeGeometry(fa, 8), new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.9, side: THREE.DoubleSide })); kiel.add(s, fm); } kiel.position.set(W / 2 - 0.12, 0.13, 0.05); kiel.rotation.set(0.86, 0, -0.3); platte.add(fass, kiel);
  const siegel = new THREE.Group(); siegel.add(((m) => { m.rotation.x = Math.PI / 2; return m; })(cyl(0.032, 0.012, new THREE.MeshStandardMaterial({ color: 0x9c1f18, roughness: 0.4 }), 22, 0.036)), ((m) => { m.rotation.x = Math.PI / 2; m.position.z = 0.006; return m; })(cyl(0.021, 0.008, new THREE.MeshStandardMaterial({ color: 0x7d1510, roughness: 0.45 }), 22))); siegel.position.set(-0.075, -0.06, 0.012); siegel.visible = false; platte.add(siegel);
  // Unterbau bis zum Boden
  const u = -0.36 - 0.16, fuss = BODEN + u; g.add(brett(W + 0.02, 0.16, 0.34, px, u + 0.06, 0.04)); for (const s of [-1, 1]) { g.add(brett(0.08, fuss, 0.1, px + s * (W / 2 - 0.08), u - fuss / 2, 0.16), brett(0.08, fuss, 0.1, px + s * (W / 2 - 0.08), u - fuss / 2, -0.09), brett(0.1, 0.07, 0.46, px + s * (W / 2 - 0.08), -BODEN + 0.035, 0.035)); } g.add(brett(W - 0.2, 0.07, 0.04, px, -BODEN + 0.28, 0.035), brett(W + 0.06, 0.5, 0.05, px, -0.12, -0.19));
  const P = [...ds.map(d => d.part), Object.assign(L.part, { enabled: () => ds[0].enabled }), { obj: bl.mesh, label: 'Pergament lesen', onClick: () => ctx.lies(o.fund) }];
  // Lösungsszene: Das Siegel saust auf das Blatt, Wachs und Staub spritzen, der Kasten leuchtet auf
  const SZ = 0.012, FALL = [0.35, 0.62], ort = new THREE.Vector3(), szene = dt => { const v = zt; zt += dt; const k = Math.min(1, Math.max(0, (zt - FALL[0]) / (FALL[1] - FALL[0]))); siegel.visible = zt > FALL[0]; siegel.position.z = SZ + 0.5 * (1 - k * k); siegel.scale.setScalar(1 + 0.9 * (1 - k)); if (v < FALL[1] && zt >= FALL[1]) { g.updateWorldMatrix(true, true); g.worldToLocal(siegel.getWorldPosition(ort)); ctx.audio && (ctx.audio.play('stone'), ctx.audio.play('chime', { vol: 0.7 })); ctx.ruck?.(0.4); ctx.fx?.('dust', ort.x, ort.y, ort.z + 0.03, { scale: 0.25 }); ctx.fx?.('unlock', ort.x, ort.y, ort.z + 0.04, { scale: 0.3 }); } M.lamp = 0.6 + (zt >= FALL[1] ? 0.6 * Math.exp(-(zt - FALL[1]) * 1.8) : 0); };
  const M = { group: g, size: [Math.max(1.3, W + 0.3), 1.1 + (o.kopf || 0)], lamp: 0.6, solveDelay: 2100, view: { y: 0.06 + (o.kopf || 0) / 2, pitch: 0.08 }, title: o.titel, help: o.hilfe || 'Stelle die Walzen ein und zieh dann den Hebel.', frage: o.frage, zeigt: [o.fund], parts: P, drums: ds, lever: L, fund: o.fund,
    update(dt, t, s) { if (s && (s.near || s.focused)) bl.lade(); ds.forEach(d => d.update(dt)); L.update(dt); if (zt >= 0 && zt < 4) szene(dt); },
    onChar(c, sel) { if (!ds[0].enabled || !chars.includes(c)) return false; const da = sel >= 0 && sel < n; ds[da ? sel : 0].set(c); ctx.audio && ctx.audio.play('drum'); return da || { sel: 1 % n }; }, // der Rahmen wandert von selbst weiter
    setSolved(i) { wach = false; ds.forEach((d, k) => { d.set(code[k], i); d.enabled = false; }); siegel.visible = true; siegel.position.z = SZ; siegel.scale.setScalar(1); },
    testSolve() { ds.forEach((d, k) => d.set(code[k])); return new Promise(r => setTimeout(() => { L.pull(); setTimeout(r, 600); }, 200)); } };
  return M;
};

// Muster für dev/mech.html
const demo = (titel, fund, walzen, loesung, gruppen) => blattpult({ titel, fund, walzen, loesung, gruppen, frage: { text: 'Was kommt heraus?', format: 'Stelle die Walzen ein und klick auf Prüfen.' }, fehler: e => `${e} stimmt noch nicht.` });
export const DEMOS = { drei: demo('Emils Nachtbild', 'fund1', '0-9', '112', [[3, 'Bit zusammen']]), vier: demo('Gutachten für Königin Anna', 'fund4', '123456', '5236', [[1, 'A'], [1, 'B'], [1, 'C'], [1, 'D']]) };
