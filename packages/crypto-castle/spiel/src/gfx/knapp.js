// Weniger Grafikspeicher für die Stufe „tablet“ (Q.knapp). Auf den anderen Stufen tut diese Datei nichts.
//  packe(scene)        vor dem Vorwärmen: Normalen als Bytes statt Kommazahlen, Texturlage (aU) als ganze Zahlen zu 1/256 m. materials.js erkennt die gepackte Form an aS.x + 128.
//  spaeter(t)          true: Diese Textur geht nicht beim Vorwärmen auf die Grafikkarte, sondern erst in der Nähe.
//  createNachschub(scene, renderer) → { takt(ort, dt), zahl() }   Zettel, Schilder und Beschriftungen kommen beim Näherkommen auf die Grafikkarte und gehen wieder, wenn man lange weit weg ist.
//    Das geht bei jeder Textur, deren Bild sich neu malen lässt (malTextur), deren Zeichenfläche noch da ist oder die komprimiert im Lager liegt (speicher.js).
import * as THREE from 'three';
import { Q } from './quality.js';

const NAH = 20, FERN = 28, RUHE = 8, FEIN = 256;
const kann = t => !!(Q.knapp && t && t.isCanvasTexture && !t.isRenderTargetTexture && (t.faul || !t.fest || t.hole));
export const spaeter = t => kann(t) && !t.hole; // was erst ausgepackt werden muss, geht einmal gleich mit

// Kachelweise zurückschieben, bis die Texturlage in 16 Bit passt. Ein Dreieck wandert immer als Ganzes, sonst risse das Muster. null: geht nicht, dann bleibt es bei Kommazahlen
function lagen(u, s, ix) {
  const n = u.length / 4, out = new Int16Array(u.length), weg = new Float32Array(n * 2), hat = new Uint8Array(n), m = ix ? ix.length : n;
  for (let i = 0; i < m; i += 3) {
    const E = ix ? [ix[i], ix[i + 1], ix[i + 2]] : [i, i + 1, i + 2], alt = E.find(e => hat[e]); let a, b;
    if (alt !== undefined) { a = weg[alt * 2]; b = weg[alt * 2 + 1]; } else { const e = E[0], ku = s[e * 4 + 1] * 0.1 || 1, kv = s[e * 4 + 2] * 0.1 || 1; a = Math.abs(u[e * 4]) > 40 ? Math.round(u[e * 4] / ku) * ku : 0; b = Math.abs(u[e * 4 + 1]) > 40 ? Math.round(u[e * 4 + 1] / kv) * kv : 0; }
    for (const e of E) { if (hat[e]) { if (Math.abs(weg[e * 2] - a) > 1e-3 || Math.abs(weg[e * 2 + 1] - b) > 1e-3) return null; continue; } hat[e] = 1; weg[e * 2] = a; weg[e * 2 + 1] = b; }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const v = Math.round((u[i * 4 + j] - (j < 2 ? weg[i * 2 + j] : 0)) * FEIN); if (v > 32767 || v < -32768) return null; out[i * 4 + j] = v; }
  return out;
}
export function packe(scene) {
  if (!Q.knapp) return null; const neu = new Map(), geos = new Set(), stat = { n: 0, lose: 0, gespart: 0 };
  const tausche = (g, name, alt, a) => { a.onUploadCallback = alt.onUploadCallback; a.usage = alt.usage; a.name = alt.name; g.setAttribute(name, a); };
  // Sammelnetze (raum/sammel.js) und andere bewegte Formen schreiben im Spiel in ihre Listen und erwarten dort Kommazahlen
  const tabu = new Set(); scene.traverse(o => { const s = o.userData.sammel; if (s) { tabu.add(o.geometry); for (const t of s.T) tabu.add(t.geo); } if (o.geometry && (o.userData.dyn || o.geometry.attributes.position?.version > 1)) tabu.add(o.geometry); });
  const gemeinsam = new Map(); // Stücke der gebackenen Welt teilen sich ihre Listen, haben aber je eigene Dreiecke: erst alle Dreiecke einer Liste sammeln
  scene.traverse(o => { const g = o.geometry; if (!g || geos.has(g) || tabu.has(g)) return; geos.add(g); const u = g.attributes.aU; if (u && u.array instanceof Float32Array && u.array.length) { gemeinsam.has(u) ? gemeinsam.get(u).push(g) : gemeinsam.set(u, [g]); } });
  for (const [u, L] of gemeinsam) {
    const s = L[0].attributes.aS; if (!s || !s.array.length || L.some(g => g.attributes.aS !== s)) { stat.lose++; continue; } let ix = null; if (L.some(g => g.index)) { ix = new Uint32Array(L.reduce((k, g) => k + (g.index ? g.index.count : 0), 0)); let k = 0; for (const g of L) if (g.index) { ix.set(g.index.array, k); k += g.index.count; } }
    const v = lagen(u.array, s.array, ix); if (!v) { stat.lose++; continue; }
    for (let i = 0; i < s.array.length; i += 4) s.array[i] += 128; const a = new THREE.BufferAttribute(v, 4); a.gpuType = undefined; for (const g of L) tausche(g, 'aU', u, a); stat.gespart += u.array.byteLength / 2; stat.n++;
    if (u.onUploadCallback !== THREE.BufferAttribute.prototype.onUploadCallback) a.onUpload(() => { a.array = new Int16Array(0); });
  }
  for (const g of geos) { const n = g.attributes.normal; if (!n || n.isInterleavedBufferAttribute || !(n.array instanceof Float32Array) || n.itemSize !== 3 || n.usage !== THREE.StaticDrawUsage || g.morphAttributes.normal) continue;
    let a = neu.get(n); if (!a) { const k = n.count, b = new Int8Array(k * 4); for (let i = 0; i < k; i++) for (let j = 0; j < 3; j++) b[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, n.array[i * 3 + j])) * 127); neu.set(n, (a = new THREE.BufferAttribute(b, 4, true))); stat.gespart += k * 8; } tausche(g, 'normal', n, a); }
  return stat;
}

export function createNachschub(scene, renderer) {
  if (!Q.knapp) return { takt() {}, zahl: () => null }; const L = [], je = new Map(), P = renderer.properties, da = t => !!P.get(t).__webglTexture, k = new THREE.Sphere(), stoffe = new Set(); let zeit = 0, i = 0, pause = 0;
  scene.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material || [])) for (const n of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) { const t = m[n]; if (!kann(t)) continue; let e = je.get(t); if (!e) { je.set(t, (e = { t, netze: [], zuletzt: 0, holt: false })); L.push(e); } if (!e.netze.includes(o)) e.netze.push(o);
    if (!stoffe.has(m)) { stoffe.add(m); const vor = m.onBeforeRender; m.onBeforeRender = function (...a) { for (const e of m.userData.nachschub) { e.zuletzt = zeit; if (e.t.hole && !da(e.t)) hole(e); } vor.apply(this, a); }; } (m.userData.nachschub ||= new Set()).add(e); } });
  const sichtbar = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  // Abstand zum Rand des Netzes: Verschmolzene Schilder haben ihren Ursprung irgendwo in der Burg
  const weit = (e, ort) => { let d = 1e9; for (const o of e.netze) { if (!o.parent || !sichtbar(o)) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); k.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); d = Math.min(d, k.center.distanceTo(ort) - k.radius); } return d; };
  function hole(e) { if (e.holt || !e.t.lager) return; e.holt = true; e.t.hole().then(() => { e.t.dispose(); renderer.initTexture(e.t); }, () => {}).finally(() => { e.holt = false; e.zuletzt = zeit; }); }
  return { L, zahl: () => [L.filter(e => da(e.t)).length, L.length],
    // je Bild höchstens eine Textur holen, sonst ruckelt es beim Betreten eines Raums
    takt(ort, dt) { zeit += dt; if (!L.length || --pause > 0) return; for (let n = 0; n < 16; n++) { const e = L[i = (i + 1) % L.length], hier = da(e.t); if (e.holt || (hier && zeit - e.zuletzt < RUHE)) continue; const d = weit(e, ort); if (!hier && d < NAH) { if (e.t.hole) hole(e); else renderer.initTexture(e.t); e.zuletzt = zeit; pause = 3; return; } if (hier && d > FERN && (!e.t.hole || e.t.lager)) e.t.dispose(); } } };
}
