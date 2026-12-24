// Messanzeige für die Entwicklung: ?messen in der Adresse schaltet sie ein (gilt in diesem Browser weiter), ?messen=aus wieder aus.
// Oben links stehen Bildrate, Zeit je Bild, Pixeldichte, Zeichenaufrufe, Dreiecke und der Grafikspeicher. Gezählt wird an den WebGL-Befehlen selbst, darum muss lausche() vor dem Anlegen des Renderers laufen.
//   an                 eingeschaltet?
//   lausche()          WebGL-Befehle mitzählen
//   zeige({ renderer, zone })   Anzeige starten. zone(): Name des Bereichs, je Bereich wird die schlechteste Bildrate behalten
// Beendet das System die Seite, fehlt der Abschied im Speicher des Browsers. Beim nächsten Laden steht dann da, wie lange sie lief und wie viel Speicher sie hatte.
const KEY = 'cryptocastle3d-messen', lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, schreib = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } };
const q = new URLSearchParams(location.search); if (q.has('messen')) schreib(KEY, q.get('messen') === 'aus' ? null : '1');
export const an = q.has('messen') ? q.get('messen') !== 'aus' : lies(KEY) === '1';
export const M = { tex: 0, geo: 0, puffer: 0, n: 0 };
export function lausche() {
  const G = window.WebGL2RenderingContext?.prototype; if (!an || !G || G.gemessen) return; G.gemessen = true;
  const jetzt = new WeakMap(), gross = new WeakMap(), hol = (gl, k) => { let z = jetzt.get(gl); if (!z) jetzt.set(gl, (z = {})); return z[k]; }, setz = (gl, k, v) => { hol(gl, k); jetzt.get(gl)[k] = v; }, haupt = t => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t);
  const merk = (o, art, teil, b) => { if (!o) return; let g = gross.get(o); if (!g) { gross.set(o, (g = { art, teile: new Map(), b: 0 })); M.n++; } const alt = g.teile.get(teil) || 0; g.teile.set(teil, b); g.b += b - alt; M[art] += b - alt; }, weg = o => { const g = o && gross.get(o); if (g) { M[g.art] -= g.b; M.n--; gross.delete(o); } };
  const jePixel = f => ({ 0x881a: 8, 0x8814: 16, 0x8058: 4, 0x8c43: 4, 0x8229: 1, 0x822b: 2, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8c3a: 4, 0x822d: 2, 0x822f: 4 })[f] || 4;
  const um = (n, f) => { const alt = G[n]; if (alt) G[n] = function (...a) { const r = alt.apply(this, a); f(this, a); return r; }; };
  let platz = 0; um('activeTexture', (gl, a) => { platz = a[0]; }); um('bindTexture', (gl, a) => setz(gl, 't' + platz + a[0], a[1])); um('bindBuffer', (gl, a) => setz(gl, 'b' + a[0], a[1])); um('bindRenderbuffer', (gl, a) => setz(gl, 'r', a[1]));
  const tex = (gl, t) => hol(gl, 't' + platz + haupt(t));
  um('texImage2D', (gl, a) => { const b = a.length > 6 ? [a[3], a[4]] : [a[5]?.width || a[5]?.videoWidth || 0, a[5]?.height || 0]; merk(tex(gl, a[0]), 'tex', a[0] + '/' + a[1], b[0] * b[1] * jePixel(a[2])); });
  um('texStorage2D', (gl, a) => { let s = 0; for (let i = 0; i < a[1]; i++) s += Math.max(1, a[3] >> i) * Math.max(1, a[4] >> i); merk(tex(gl, a[0]), 'tex', 0, s * jePixel(a[2]) * (haupt(a[0]) === 0x8513 ? 6 : 1)); });
  um('compressedTexImage2D', (gl, a) => merk(tex(gl, a[0]), 'tex', a[0] + '/' + a[1], a[6]?.byteLength || 0));
  um('generateMipmap', (gl, a) => { const o = tex(gl, a[0]), g = o && gross.get(o); if (g && !g.teile.has('mip') && !g.teile.has(0)) merk(o, 'tex', 'mip', g.b / 3); });
  um('bufferData', (gl, a) => merk(hol(gl, 'b' + a[0]), 'geo', 0, typeof a[1] === 'number' ? a[1] : a[1]?.byteLength || 0));
  um('renderbufferStorage', (gl, a) => merk(hol(gl, 'r'), 'puffer', 0, a[2] * a[3] * jePixel(a[1]))); um('renderbufferStorageMultisample', (gl, a) => merk(hol(gl, 'r'), 'puffer', 0, a[1] * a[3] * a[4] * jePixel(a[2])));
  for (const n of ['deleteTexture', 'deleteBuffer', 'deleteRenderbuffer']) { const alt = G[n]; G[n] = function (o) { weg(o); return alt.call(this, o); }; }
}
export function zeige({ renderer, zone = () => '', stufe = '' }) {
  if (!an) return; const e = document.createElement('pre'), mb = b => (b / 1048576).toFixed(0), LAUF = KEY + '-lauf', alt = JSON.parse(lies(LAUF) || 'null'), start = performance.now(); let n = 0, sum = 0, max = 0, bild = 0, spitze = 0; const zonen = {};
  e.id = 'messen'; e.style.cssText = 'position:fixed;left:50%;top:0;translate:-50% 0;z-index:80;margin:0;padding:4px 10px;font:12px/1.35 ui-monospace,monospace;color:#d8ffd0;background:rgba(0,0,0,.72);pointer-events:none;white-space:pre'; document.body.append(e);
  const vorher = alt && !alt.gut ? `Letztes Mal ohne Abschied beendet: nach ${alt.s} s, ${alt.mb} MB, ${alt.zone}\n` : ''; addEventListener('pagehide', () => schreib(LAUF, JSON.stringify({ gut: true })));
  let t0 = performance.now(); (function tick() { requestAnimationFrame(tick); const t = performance.now(), d = t - t0; t0 = t; if (document.hidden || d > 1000) return; n++; sum += d; max = Math.max(max, d); if (sum < 1000) return;
    const fps = 1000 * n / sum, z = zone(), i = renderer.info, alles = M.tex + M.geo + M.puffer; spitze = Math.max(spitze, alles); if (++bild > 3) { const o = (zonen[z] ||= { min: 1e9, n: 0, s: 0, calls: 0 }); o.min = Math.min(o.min, fps); o.n++; o.s += fps; o.calls = Math.max(o.calls, i.render.calls); } n = 0; sum = 0;
    e.textContent = `${vorher}${fps.toFixed(0)} Bilder/s  längstes ${max.toFixed(0)} ms  ${stufe}  Dichte ${renderer.getPixelRatio().toFixed(2)}  ${renderer.domElement.width}×${renderer.domElement.height}\n${i.render.calls} Aufrufe  ${(i.render.triangles / 1000).toFixed(0)} T Dreiecke  Grafik ${mb(alles)} MB (Texturen ${mb(M.tex)}, Formen ${mb(M.geo)}, Puffer ${mb(M.puffer)}, Spitze ${mb(spitze)})  ${((t - start) / 1000).toFixed(0)} s\n` + Object.entries(zonen).map(([k, o]) => `${k}: ${o.min.toFixed(0)} bis ⌀ ${(o.s / o.n).toFixed(0)}`).join('  '); max = 0;
    schreib(LAUF, JSON.stringify({ s: Math.round((t - start) / 1000), mb: mb(alles), zone: z })); })();
  return { zonen };
}
