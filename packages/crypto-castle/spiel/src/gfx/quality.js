// Grafikstufen. 'hoch' | 'mittel' | 'tablet' | 'niedrig' (im Menü wählbar, wirkt nach dem Neuladen)
//  pr: höchste Pixeldichte · msaa: Kantenglättung im eigenen Bildziel (post.js) · bloom, ao: Nachbearbeitung · shadow: Kantenlänge der Schattenkarte
//  pool: gleichzeitig leuchtende Feuer · dust: Staubkörner · grass: Anteil Gras · detail: 2 = Farb- und Normalentexturen, 1 = nur Farbe, 0 = kleine Farbtextur · fire: Anteil Funken, Rauch und Effektteilchen
//  schrift: Kantenlänge der Zettel-, Schild- und Beschriftungstexturen in der Welt gegenüber „hoch“ (siehe speicher.js). Die Leseansicht bleibt immer scharf
//  station: Pixeldichte an einer Station, dort steht das Bild fast still · min: kleinste Pixeldichte beim Laufen · knapp: Formen und Zettel sparsam auf der Grafikkarte (knapp.js)
const KEY = 'cryptocastle3d-quality';
// Tablet: Finger als Haupteingabe. Das iPad meldet sich als Mac, darum zählt nicht der Name des Geräts. Der Rechner mit Berührungsbildschirm hat eine Maus als Haupteingabe
export const TABLET = navigator.maxTouchPoints > 1 && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const START = TABLET ? 'tablet' : 'mittel'; let name = START; try { name = localStorage.getItem(KEY) || START; } catch (e) { /* kein Speicher */ }
const L = {
  hoch: { pr: 1.5, msaa: 4, bloom: true, ao: true, shadow: 4096, pool: 6, dust: 700, grass: 1, detail: 2, fire: 1, schrift: 1 },
  mittel: { pr: 1, msaa: 2, bloom: true, ao: false, shadow: 2048, pool: 5, dust: 350, grass: 0.45, detail: 1, fire: 0.6, schrift: 0.72 },
  tablet: { pr: 1, station: 1.25, min: 0.8, msaa: 2, bloom: false, ao: false, shadow: 1024, pool: 4, dust: 0, grass: 0.12, detail: 0, fire: 0.45, schrift: 0.62, knapp: true },
  niedrig: { pr: 0.8, msaa: 0, bloom: false, ao: false, shadow: 0, pool: 3, dust: 0, grass: 0.12, detail: 0, fire: 0.35, schrift: 0.5, knapp: TABLET },
};
if (!L[name]) name = START;
export const Q = { name, ...L[name] };
// true, solange noch niemand eine Stufe gewählt hat (dann lohnt sich suggest)
export const firstRun = () => { try { return !localStorage.getItem(KEY); } catch (e) { return false; } };

// Schlägt eine Stufe vor: rechnet rund 200 ms lang ein kleines Testbild und vergleicht mit dem Entwicklungsrechner.
//  suggest(renderer) -> Promise<{ name, factor (wie viel langsamer als der Entwicklungsrechner), gpu, text }>. Stellt nichts um.
const REF = 0.78, COST = { hoch: 2.5, mittel: 1.5 }; // ms je Testbild und ms je Spielbild bei 1920 × 1080 auf dem Entwicklungsrechner
const RANK = ['niedrig', 'tablet', 'mittel', 'hoch'], LABEL = { hoch: 'Hoch', mittel: 'Mittel', tablet: 'Tablet', niedrig: 'Niedrig' };
const GERAET = TABLET ? 'diesem Gerät' : 'diesem Rechner';
export async function suggest(renderer) {
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || '');
  const out = (n, factor) => ({ name: n, factor: +factor.toFixed(2), gpu, text: n === Q.name ? `Die Stufe „${LABEL[n]}“ passt zu ${GERAET}.` : `Auf ${GERAET} läuft das Spiel mit der Stufe „${LABEL[n]}“ ${RANK.indexOf(n) < RANK.indexOf(Q.name) ? 'flüssiger' : 'schöner und trotzdem flüssig'}.` });
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return out('niedrig', 99); // reine Rechenkerne, keine Grafikkarte
  let ms = Infinity;
  try { ms = await bench(gl); } catch (e) { return out('mittel', 1); } finally { renderer.resetState(); }
  const px = innerWidth * innerHeight / (1920 * 1080), pr = k => Math.min(devicePixelRatio || 1, L[k].pr) ** 2, f = ms / REF;
  if (TABLET) return out(f < 3 ? 'mittel' : 'tablet', f); // „mittel“ braucht doppelt so viel Grafikspeicher. Den haben nur Tablets, deren Grafikchip auch schnell ist. Zu langsam für „tablet“ merkt main.js beim Spielen
  for (const k of ['hoch', 'mittel']) if (f * COST[k] * (0.4 + 0.6 * px * pr(k)) < (k === 'hoch' ? 10.5 : 15)) return out(k, f); // „mittel“ darf knapper sein, dort hilft die automatische Pixeldichte
  return out('niedrig', f);
}
async function bench(gl) {
  const S = 1024, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform float u; out vec4 o; void main(){ vec3 p = vec3(gl_FragCoord.xy * 0.01, u), n = normalize(p + 0.1), c = vec3(0.0); for (int i = 0; i < 96; i++) { vec3 l = sin(p + float(i)) * 3.0 - p; float d = dot(l, l) + 0.01; c += max(dot(n, l * inversesqrt(d)), 0.0) * pow(1.0 / d, 0.7); } o = vec4(c, 1.0); }'));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Testbild');
  const t = gl.createTexture(), fb = gl.createFramebuffer(), vao = gl.createVertexArray(), u = gl.getUniformLocation(p, 'u'), px = new Uint8Array(4);
  const draw = n => { // Mischen an: sonst lassen manche Grafikchips die verdeckten Bilder einfach weg
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, S, S); gl.useProgram(p); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); [gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.CULL_FACE, gl.STENCIL_TEST].forEach(c => gl.disable(c)); gl.colorMask(true, true, true, true); const t0 = performance.now(); for (let i = 0; i < n; i++) { gl.uniform1f(u, i * 0.37); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; };
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  let best = Infinity, sum = 0; draw(1); // aufwärmen, dann kleinster von höchstens acht Durchgängen (die Grafikkarte taktet erst hoch)
  for (let k = 0; k < 8 && sum < 260; k++) { const n = best < 1 ? 40 : best < 6 ? 10 : 2, ms = draw(n); sum += ms * n; best = Math.min(best, ms); await new Promise(r => setTimeout(r, 0)); }
  gl.deleteTexture(t); gl.deleteFramebuffer(fb); gl.deleteVertexArray(vao); gl.deleteProgram(p); return best;
}

// Grafikkontext verloren (Treiber zurückgesetzt, Speicher voll, Grafikprozess des Browsers erschöpft). Gleich nach dem Anlegen des Renderers rufen.
//  wacheKontext(renderer, { sichern }): sichern() speichert den Spielstand vor dem Neuladen. Beim ersten Mal lädt das Spiel auf „niedrig“ neu. Hilft das nicht, lag es nicht an der Stufe:
//  Dann gilt wieder die alte Stufe, und der Hinweis nennt, was hilft. Der Kontext wird absichtlich nie wiederhergestellt: Ist der Grafikprozess voll, ginge er sofort wieder verloren, endlos.
const MAL = 'cryptocastle3d-kontext', VOR = 'cryptocastle3d-quality-vor', SAFARI = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent), MAC = /mac/i.test(navigator.platform || navigator.userAgent);
export const kontext = { weg: false };
export function wacheKontext(renderer, { sichern = () => {}, warte = 4 } = {}) {
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.stopImmediatePropagation(); // sonst fordert three.js den Kontext wieder an
    if (kontext.weg) return; kontext.weg = true; renderer.render = renderer.compile = () => {}; if (document.pointerLockElement) document.exitPointerLock();
    let oft = false; try { oft = Date.now() - +(sessionStorage.getItem(MAL) || 0) < 120000; } catch (er) { /* kein Speicher */ }
    meldeAusfall({ sichern, warte: oft ? 0 : warte });
  }, true);
}
// warte > 0: zählt herunter und lädt auf „niedrig“ neu · 0: bleibt stehen und sagt, wie man den Browser neu startet
export function meldeAusfall({ sichern = () => {}, warte = 0 } = {}) {
  const sicher = () => { try { sichern(); } catch (e) { /* Spielstand unverändert */ } }, neu = () => { sicher(); location.reload(); };
  const lade = () => { try { localStorage.setItem(VOR, Q.name); localStorage.setItem(KEY, 'niedrig'); sessionStorage.setItem(MAL, String(Date.now())); } catch (e) { /* kein Speicher */ } neu(); };
  const kasten = document.createElement('div'); kasten.setAttribute('role', 'alertdialog'); kasten.setAttribute('aria-label', 'Grafik ausgefallen'); kasten.style.cssText = 'position:fixed;inset:0;z-index:90;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;text-align:center;background:rgba(7,8,12,.94);color:var(--text,#f3e8cf);font:20px/1.5 var(--body,Georgia,serif)';
  const h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button'); h.style.cssText = 'margin:0;color:var(--gold,#e8c068);font:600 30px var(--head,Georgia,serif)'; p.style.cssText = 'margin:0;max-width:34em'; kasten.append(h, p, b); document.body.append(kasten); b.focus(); sicher();
  if (warte > 0) {
    let s = warte; const sag = () => { p.textContent = `Dein Spielstand ist gespeichert. In ${s} s lädt das Spiel mit der Stufe „Niedrig“ neu.`; }; h.textContent = 'Die Grafik hat ausgesetzt'; b.textContent = 'Jetzt neu laden'; b.onclick = lade; sag();
    const t = setInterval(() => { s--; if (s <= 0) { clearInterval(t); lade(); } else sag(); }, 1000); return;
  }
  try { const v = localStorage.getItem(VOR); if (v && L[v]) localStorage.setItem(KEY, v); localStorage.removeItem(VOR); sessionStorage.removeItem(MAL); } catch (e) { /* kein Speicher */ }
  const wer = SAFARI ? 'Safari' : 'den Browser'; h.textContent = SAFARI ? 'Safari braucht einen Neustart' : 'Der Browser braucht einen Neustart';
  p.textContent = `Der Grafikspeicher ${SAFARI ? 'von Safari' : 'des Browsers'} ist erschöpft. Das passiert vor allem, wenn ${SAFARI ? 'Safari' : 'er'} schon tagelang läuft. Beende ${wer} ganz${TABLET ? ' (streich vom unteren Rand nach oben, halt kurz an und schieb das Bild von Safari nach oben weg)' : MAC ? ' (Befehlstaste + Q)' : ''} und öffne das Spiel dann neu. Ein Fenster zu schließen reicht nicht. Dein Spielstand bleibt erhalten.`;
  b.textContent = 'Trotzdem noch einmal versuchen'; b.onclick = neu;
}
