// Kern des Spiels. Welche Kapitel heute gespielt werden, steht im Link (?k=…) und wird in chapters.js zum Spielplan B:
//   B.locks  heute zu lösen · B.frei  offen, ohne dass jemand etwas tut (abgewählt oder noch nicht gebaut) · B.weg  bleibt zu, der Teil ist heute nicht dran
// Raumrätsel (src/raum), Pulte und Texte dazu (src/inhalt) werden dazugeladen.
// Wer dran ist, welcher Teilschritt gilt und welche Tipps frei sind, weiß allein game/fuehrung.js (F). In die Anzeige schreibt game/schirm.js (S), Maus und Klicks verteilt game/zeiger.js (Z), Notizbuch und Lesen macht game/buch.js (N), die ersten fünf Schritte game/einweisung.js (W).
// api für Welt und Rätsel: isSolved, istFrei, istWeg, unbenutzt, zustand(id), istDran(id, teil?), melde(id, name, wert), nenne(id, name, obj), versuch(id, sig), apparat(id), fehlt(wappen), darfNehmen(wappen), vorher(id), showDoc, lock, pickup, toast, say, solve, fahrt, cine, raven, B
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Engine, loadModels } from './engine.js';
import { DOCS, loadFonts, einrichten, zettelDran, imRegal, nurNachschlagen } from './content.js';
import { buildWorld, SPAWN, zoneAt, MODEL_LIST, ANBAU } from './world.js';
import { FOLGE, KAPITEL, baue, leseLink, nachziehen, strandAt, wahlLink } from './chapters.js';
import { heute, modus, nurNeu, plan } from './startseite.js';
import { konto } from './game/konto.js';
import { packe, createNachschub } from './gfx/knapp.js';
import { Q, firstRun, suggest, wacheKontext, meldeAusfall, kontext, TABLET } from './gfx/quality.js';
const first = firstRun(); // vor dem ersten Speichern der Stufe auswerten
import { initMaterials } from './gfx/materials.js';
import { createSky } from './gfx/sky.js';
import { createLightPool, visibleChain } from './gfx/lights.js';
import { createFx } from './gfx/fx.js';
import { createPost } from './gfx/post.js';
import { createNature } from './gfx/nature.js';
import { createViewmodel } from './gfx/viewmodel.js';
import { MechManager, setupMechEnv } from './mech/core.js';
import { placeMechs, RELATED } from './mech/placement.js';
import { createPlayer } from './game/player.js';
import { createAudio } from './game/audio.js';
import { createRaven } from './game/raven.js';
import { createWege } from './game/wege.js';
import { createMarken } from './game/marken.js';
import { createOrte } from './game/burgplan.js';
import { createShadows } from './game/shadows.js';
import { createGhostlight } from './game/ghostlight.js';
import { createBuch } from './game/buch.js';
import { createEinweisung } from './game/einweisung.js';
import { createStory, LEARNED } from './game/story.js';
import { TOOLS } from './game/tools.js';
import { createSchirm } from './game/schirm.js';
import { createZeiger } from './game/zeiger.js';
import { createFuehrung } from './game/fuehrung.js';
import { stelleEin } from './game/ipad.js';
import { frage } from './game/spielstand.js';
import { oeffneFeld } from './game/lehrkraftfeld.js';
import { createWahl } from './game/wahl.js';
import { RAD } from './raum/hof_regeln.js';
import { createTippblick } from './game/tippblick.js';
import * as messen from './game/messen.js';
import { I, sag, wandle } from './game/eingabe.js';
import { createLupe } from './game/lupe.js';

const $ = id => document.getElementById(id);
const S = createSchirm({ pause: () => mode === 'menu' || mode === 'modal' });
const store = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } };

// ------------------------------------------------------------ Auswahl und Spielplan
const L = leseLink(location.href), dazu = f => import(f); // fehlt eine Datei, bricht das Laden ab und index.html versucht es neu: lieber kein Spiel als eines ohne Stationen
const [raumJs, raumIdx, inhalt, pultJs] = await Promise.all(['./raum/raum.js', './raum/index.js', './inhalt/index.js', './mech/blattpult.js'].map(dazu));
await inhalt.bereit; // Bilder der Pergamente
const RAUM = (raumJs.createRaum && raumIdx.RAUM) || {}, schritte = {};
for (const [n, v] of Object.entries(inhalt)) { if (!v || typeof v !== 'object') continue; if (n.startsWith('DOCS')) Object.assign(DOCS, v); else if (n.startsWith('RELATED')) Object.assign(RELATED, v); else if (n.startsWith('SPRUECHE')) for (const id in v) LEARNED[id] = v[id]; else if (n.startsWith('SCHRITTE')) Object.assign(schritte, v); }
const B = baue(L.w, { n: L.n, blatt: L.blatt, schritte }), QUESTS = B.quests; einrichten(B);
const dran = id => !!DOCS[id] && zettelDran(id, B); // gehört der Zettel zur heutigen Auswahl?
const TIPP1 = L.t || (store('cryptocastle3d-fast', '0') === '1' ? 60 : 150); // Sekunden bis zum ersten Tipp

const K = konto(); // Merici-Konto: Auswahl, Spielstand und Rolle kommen vom Server (start.js öffnet es)
let state = { solved: [], read: [], frags: [], pos: null, hints: {}, qtime: {}, mech: {}, flags: {}, time: 0 };
if (K.stand) state = { ...state, ...K.stand };
state.n = FOLGE.filter(k => L.n.has(k)).map(k => KAPITEL[k].kz).join('') || '0'; // neu lernen oder üben: gilt beim nächsten Öffnen weiter (start.js)
const nachgeholt = (state.sieg || []).filter(id => !state.solved.includes(id)); state.solved.push(...nachgeholt); delete state.sieg; // gewonnen, aber mitten in der Schlussszene geschlossen: zählt
if (state.fassung !== 6) { if (state.solved.length) state.solved = nachziehen(state.solved, B, state.frags); state.fassung = 6; } // Stand von früher: Schritte, die es damals nicht gab und deren Nachfolger gelöst sind, gelten als gelöst
for (const f of B.geschenkt) { if (!state.frags.includes(f)) state.frags.push(f); const z = { eule: 'owl_frag', tribar: 'tribar_frag', mond: 'moon_frag' }[f]; if (!state.read.includes(z)) state.read.push(z); } // Wappen aus einer früheren Stunde, samt Zahl auf der Rückseite
if (state.flags.ausCode) { delete state.flags.ausCode; for (const id of [...state.solved.flatMap(d => RELATED[d] || []), ...state.frags.map(f => ({ eule: 'owl_frag', tribar: 'tribar_frag', mond: 'moon_frag' })[f])]) if (dran(id) && !state.read.includes(id)) state.read.push(id); } // ein Speichercode kennt keine Zettel: was zu gelösten Schlössern gehört, gilt als gelesen

// Zustand eines Schlosses. Gekoppelte Schlösser (abgewählt, stehen aber im Weg) gehen erst mit ihren Vorgängern auf
const geloest = id => (id.startsWith('frag:') ? state.frags.includes(id.slice(5)) : state.solved.includes(id));
const stepDone = st => st.done.every(geloest), pflicht = B.steps.filter(s => !s.frei), save = () => { if (noSave || probe.an) return; state.wann = Date.now(); state.stand = [pflicht.filter(stepDone).length, pflicht.length]; K.sichere(state); };
let noSave = false; const probe = { an: false }; // probe: Lehrkraft-Werkzeug offen, dann wird nichts gespeichert
// Der Server kennt einen neueren Stand: Dieses Fenster hört auf zu speichern. Beim Neuladen wird zusammengelegt, was gelöst und gelesen ist
const HALT = { weiter: ['Dein Spielstand hat sich geändert', 'Du hast in einem anderen Fenster weitergespielt, oder deine Lehrkraft hat dir weitergeholfen. Lade neu, dann geht es mit allem weiter.'], neu: ['Hier wurde neu begonnen', 'Du hast diesen Bereich in einem anderen Fenster neu begonnen. Lade neu, dann geht es dort weiter.'], konto: ['Jemand anderes ist angemeldet', 'In Merici ist jetzt ein anderes Konto angemeldet. Hier wird darum nichts mehr gespeichert. Lade neu, dann öffnet sich der Spielstand des neuen Kontos.'] };
K.bei('konflikt', art => { if (noSave) return; noSave = true; setTimeout(() => { if (mm.active) mm.blur(); openCard({ title: HALT[art][0], html: `<p>${HALT[art][1]}</p>`, knoepfe: [['Neu laden', () => location.reload()]], fest: true }); }, 0); });
K.bei('lage', (gut, satz) => { toast(satz); melde(satz, !gut); });
const sieg = id => { if (geloest(id) || (state.sieg ||= []).includes(id)) return; state.sieg.push(id); save(); S.entwarne(); }; // Der Sieg zählt sofort und dauerhaft, solve() folgt erst nach der Schlussszene des Rätsels
const istFrei = id => B.frei.has(id) && (!B.koppel[id] || B.koppel[id].every(geloest)), offen = id => geloest(id) || istFrei(id), fertig = () => B.fertig(offen);
const kennt = id => state.read.includes(id) || imRegal(id, B, offen); // gelesen, oder ein Blatt, das nirgends hängt und inzwischen im Notizbuch liegt
stelleEin({ L, B, state, offen });

// ------------------------------------------------------------ Laden
const progress = (txt, k) => { const l = $('ldtext'); if (l) l.textContent = txt; const b = $('ldbar'); if (b) b.style.width = Math.round(k * 100) + '%'; };
const breath = () => new Promise(r => setTimeout(r, 0));
await loadFonts();
await loadModels(MODEL_LIST, (d, n) => progress('Steine werden herbeigeschafft …', 0.6 * d / n));

let laeuft = false; // die Burg steht, ab jetzt darf gespeichert werden
messen.lausche(); let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch (e) { meldeAusfall(); throw e; }
wacheKontext(renderer, { sichern: () => { if (!laeuft) return; if (mode !== 'menu') rememberPos(); save(); } });
renderer.setPixelRatio(Math.min(devicePixelRatio, Q.pr)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = Q.shadow > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; // Schatten nur neu berechnen, wenn sich etwas bewegt
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.06, 700); camera.rotation.order = 'YXZ'; scene.add(camera);
const audio = createAudio({ stumm: TABLET });
progress('Mauern werden gemörtelt …', 0.65); await breath();
await initMaterials(renderer, Q); setupMechEnv(renderer);
const sky = createSky(scene, renderer, Q); sky.onThunder = () => setTimeout(() => audio.play('thunder', { vol: 0.5 }), 1800);

// ------------------------------------------------------------ Einstellungen
let bright = Math.min(2.4, Math.max(0.6, parseFloat(store('cryptocastle3d-bright', '1')) || 1));
function setBright(v, st = true) { bright = v; renderer.toneMappingExposure = 1.1 * Math.pow(v, 1.25); $('bright').value = v; $('brightv').textContent = Math.round(v * 100) + ' %'; if (st) keep('cryptocastle3d-bright', v); }
$('bright').addEventListener('input', e => setBright(parseFloat(e.target.value))); setBright(bright, false);
$('quality').value = Q.name; $('quality').addEventListener('change', e => { keep('cryptocastle3d-quality', e.target.value); save(); location.reload(); });
const showVol = () => { const v = audio.muted ? 0 : audio.volume; $('vol').value = v; $('volv').textContent = Math.round(v * 100) + ' %'; $('s-ton').textContent = v ? 'Ton ausschalten' : 'Ton einschalten'; }; $('s-ton').hidden = !TABLET; showVol(); $('vol').addEventListener('input', e => { audio.setVolume(parseFloat(e.target.value)); showVol(); }); $('s-ton').onclick = e => { e.currentTarget.blur(); if (audio.muted || audio.volume) audio.toggleMute(); else audio.setVolume(0.7); showVol(); };
let sens = parseFloat(store('cryptocastle3d-sens', '1')) || 1;
const showSens = () => ($('sensv').textContent = Math.round(sens * 100) + ' %'); $('sens').value = sens; showSens(); $('sens').addEventListener('input', e => { sens = parseFloat(e.target.value); keep('cryptocastle3d-sens', sens); showSens(); });
let spooks = store('cryptocastle3d-spooks', '1') === '1'; $('spooks').checked = spooks; $('spooks').addEventListener('change', e => { spooks = e.target.checked; keep('cryptocastle3d-spooks', spooks ? '1' : '0'); shadows.setEnabled(spooks); }); $('spooks').closest('label').hidden = !L.l;
const setText = v => document.documentElement.style.setProperty('--tg', v); $('textgr').value = store('cryptocastle3d-text', '1'); if (!$('textgr').value) $('textgr').value = '1'; setText($('textgr').value); $('textgr').addEventListener('change', e => { keep('cryptocastle3d-text', e.target.value); setText(e.target.value); });

// ------------------------------------------------------------ Welt
progress('Die Burg wächst aus dem Fels …', 0.72); await breath();
const E = new Engine(scene), fragHandlers = {}, inBurg = id => dran(id) && !nurNachschlagen(id, B) /* hängt oder liegt heute in der Burg */, haengt = id => inBurg(id) && !!E.docMeshes[id]?.length;
const F = createFuehrung({ B, state, save, offen, geloest, gelesen: kennt, haengt, wo: () => P, t: TIPP1, weg: (von, nach) => wege.weg(von, nach), fehlt: s => fehlzettel(s), vorweg: () => (W ? W.schritt() : null) }), zettelMerk = { s: null, bis: 0, d: null }; let W = null;
const fuehrung = { zustand: F.zustand, istDran: F.dran, melde: F.melde, nenne: F.nenne, versuch: F.versuch, vergiss: F.vergiss };
const api = { dran: inBurg, ...fuehrung, showDoc, lock: openLock, quiz: () => openLock('quiz'), pickup, toast, say, isSolved: offen, istFrei, istWeg: id => B.weg.has(id), unbenutzt: id => B.weg.has(id) || B.frei.has(id), solve: id => solve(id), focus: id => openLock(id), B, fehlt: f => B.fehlt(f, offen), darfNehmen: f => !B.fehlt(f, offen).length, vorher, apparat: id => mm.has(id) && mm.usable(id), hasFrag: f => state.frags.includes(f), onFrag: (f, fn) => (fragHandlers[f] ||= []).push(fn) };
buildWorld(E, api);
const P = createPlayer({ E, camera, spawn: SPAWN, audio });
const mm = new MechManager({ camera, scene, dom: renderer.domElement, audio, toast, leise: () => S.fehler(null), solve, isSolved: api.isSolved, load: id => state.mech[id], save: (id, d) => { state.mech[id] = d; save(); }, onFocus: mechFocus, onLeave: stationAus, onBlur: mechBlur, B, lies: id => showDoc(id), ...fuehrung });
mm.host.fx = { burst: (...a) => fx.burst(...a) }; // Funken und Staub an den Einzelapparaten (ctx.fx in mech/core.js)
api.sieg = mm.host.sieg = id => { sieg(id); lichtAn(false); S.entwarne(); if (mode === 'focus') S.sayStop(); }; // gewonnen: Fehlermeldung, Kolks letzter Rat und die Hilfe gelten nicht mehr
placeMechs({ mm, E, api, B, raum: RAUM, pult: pultJs.blattpult });
const keys = {}, R = raumJs.createRaum && raumIdx.RAUM ? raumJs.createRaum({ scene, camera, E, api, audio, fx: { burst: (...a) => fx.burst(...a) }, state, save, player: P, toast, say, tasten: keys, B,
  sitz: { hinein: s => stationAn(s.id, s), hinaus: () => { stationAus(); ntX = 1e9; lockPointer(); }, rand: () => S.rand(), punkt: () => Z.punkt(), liegt: () => Z.liegt, liest: () => mode === 'modal', darf: () => mode === 'play' && !cine.shots },
  griff: g => { if (g) Z.frei(); else if (mode === 'play') lockPointer(); }, ruck: () => { P.kick = Math.max(P.kick, 0.5); } }) : null; // Zeiger frei, solange etwas angepackt ist
if (R) for (const [id, [make, platz]] of Object.entries(RAUM)) { try { R.add(id, make, platz); if (state.solved.includes(id)) R.setSolved(id, true); else if (B.frei.has(id) || B.weg.has(id)) R.setUnbenutzt && R.setUnbenutzt(id); } catch (e) { console.error('Raumrätsel', id, e); } }
// Zettel, die heute nicht dazugehören, verschwinden (auch aus Truhen, die sich später öffnen)
const raeumeAuf = () => { for (const id in E.docMeshes) if (!inBurg(id)) for (const g of E.docMeshes[id]) g.visible = false; };
// Tore: gewählte Kapitel stehen offen, auch geschenkte (dort hängen Blätter, die das Finale braucht), alle anderen sind zu. Dann alles, was heute frei ist, dann der Spielstand
for (const k of FOLGE) { const t = KAPITEL[k].tor; if (E.doors[t]) { if (B.kap.includes(k)) E.openDoor(t, true); else E.closeDoor?.(t, true); } }
const kopplung = still => { for (const id in B.koppel) if (!aufgemacht.has(id) && istFrei(id)) { aufgemacht.add(id); E.applySolve(id, still); } }, aufgemacht = new Set();
for (const id of B.frei) if (!id.startsWith('frag:') && !B.koppel[id]) E.applySolve(id, true);
state.solved.forEach(id => { E.applySolve(id, true); mm.markSolved(id, true); }); kopplung(true); if (B.kisteDanach && fertig()) E.applySolve('treasure', true); raeumeAuf();
const abgehaengt = new Set() /* Zettel, die gerade rechts am Brett statt an der Wand hängen */, blattP = new THREE.Vector3(), blattWeite = g => (g ? g.getWorldPosition(blattP).distanceTo(P) : Infinity), blatt = id => { const l = E.docMeshes[id] || [], da = l.filter(g => visibleChain(g) || abgehaengt.has(g)); return (da.length ? da : l).reduce((a, g) => (a && blattWeite(a) <= blattWeite(g) ? a : g), null); }; // Manche Zettel hängen zweimal, es gilt der nähere
F.orte({ zettel: blatt, tuer: id => E.doors[id]?.pivot });
F.on('wartet', (id, w, sofort) => { if (R) R.setWartet(id, w, sofort); mm.setWartet(id, w, sofort); E.meldeDran(id, !w, sofort); }); F.start(); F.neu(); for (const id in E.dranFn || {}) if (!(id in E.dranStand)) E.meldeDran(id, F.zustand(id) !== 'wartet', true); // heute nicht gewählt: nichts bleibt verdeckt
state.frags.forEach(f => (fragHandlers[f] || []).forEach(fn => fn()));
progress('Fackeln werden entzündet …', 0.85); await breath();
const lights = createLightPool(scene, E, Q);
const nature = createNature({ scene, E, Q, camera });
const fx = createFx({ scene, camera, E, Q });
const view = createViewmodel({ camera, Q });
const ghost = createGhostlight({ scene, E, camera, audio });
const shadows = createShadows({ scene, E, player: P, camera, audio, Q, blocked: lights.blocked, onHit: shadowHit, onBanish: p => { fx.burst('magic', p); state.flags.banished = (state.flags.banished || 0) + 1; } }); shadows.setEnabled(spooks);
const wege = createWege({ anbau: ANBAU, boden: (x, z, y) => E.floorAt(x, z, y), koerper: () => E.colliders, tuerAuf: id => !!E.doors[id]?.open || offen(id), innen: (x, y, z) => y < -0.5 || zoneAt(x, Math.min(y, 4), z) !== 'out' });
const raven = createRaven({ scene, E, camera, audio, say, player: P, Q });
const post = createPost(renderer, scene, camera, Q), orte = createOrte(ANBAU.plan);
const marken = createMarken({ scene, E, camera, post, wege, F, S, P, raum: orte.name, wurzel: id => mm.items.get(id)?.mech.group || null,
  titel: z => { const n = String(z.name); return n.startsWith('ort:') ? F.schritt?.ort || F.schritt?.name || '' : n.startsWith('zettel:') ? (F.teil?.id === 'lern' && !z.fehlt ? 'Erklärung: ' : '') + (DOCS[n.slice(7)]?.title || 'Zettel').replace(/[!.,]$/, '') : F.teil?.wohin || F.phase?.name || F.schritt?.name || ''; } });
for (const g of E.ghosts || []) g.userData.baseY = g.position.y;

// ------------------------------------------------------------ Kamerafahrten: cine.play([{ from, to, look, lookTo, dur, text }], fertig)
const cine = { shots: null, i: 0, t: 0, done: null,
  play(shots, done) { sayStop(); lichtAn(false); cine.shots = shots; cine.i = 0; cine.t = 0; cine.done = done; document.body.classList.add('cine'); if (shots[0].text) say(shots[0].who || '', shots[0].text, shots[0].dur); },
  skip() { if (!cine.shots) return; cine.shots = null; document.body.classList.remove('cine'); sayStop(); const d = cine.done; cine.done = null; d && d(); },
  update(dt) { const s = cine.shots[cine.i], v = a => new THREE.Vector3(...a); cine.t += dt; const k = Math.min(1, cine.t / s.dur), e = s.linear ? k : k * k * (3 - 2 * k); camera.position.lerpVectors(v(s.from), v(s.to || s.from), e); camera.lookAt(v(s.look).lerp(v(s.lookTo || s.look), e)); if (s.bild) s.bild(k); if (k >= 1) { cine.i++; cine.t = 0; const n = cine.shots[cine.i]; if (!n) cine.skip(); else if (n.text) say(n.who || '', n.text, n.dur); } } };
Object.assign(api, { cine, raven }); // für Schlussszenen der Rätsel (raum/finale_schluss.js); eine Einstellung darf statt from/to auch bild(k) haben
api.fahrt = shots => { if (mode !== 'play' || cine.shots || mm.active) return false; const [zx, , zz] = shots.at(-1).look; cine.play(shots, () => camera.rotation.set(0, Math.atan2(P.x - zx, P.z - zz), 0)); return true; }; // kurze Kamerafahrt eines Rätsels, nur wenn gerade gelaufen wird; danach schaut die Figur zum gezeigten Ort
const story = createStory({ say, cine, api, raven, audio, state, save, player: P, camera, scene, E, fx, openCard, Q, B });

// ------------------------------------------------------------ Steuerung
if (state.pos && FOLGE.some(k => !B.kap.includes(k) && KAPITEL[k].area === strandAt(state.pos.x, state.pos.y, state.pos.z))) state.pos = null; // ältere Spielstände können hinter einem Tor liegen, das heute zu ist
if (state.pos) { P.x = state.pos.x; P.z = state.pos.z; P.y = state.pos.y; }
camera.rotation.set(0, state.pos ? state.pos.yaw : SPAWN.yaw, 0);
// An den Eingang des Bereichs, in dem man gerade ist: Knopf „Ich stecke fest“, und beim Laden, wenn der gespeicherte Platz nach einem Umbau nicht mehr taugt
const EINGANG = { burghof: [-14.5, 1, Math.PI / 2], turm: [0, -13, 0], gruft: [14.5, 0, -Math.PI / 2], hoehle: [-57, 40, Math.PI / 2] }, eingang = () => EINGANG[strandAt(P.x, P.y, P.z)] || (P.z > 16 ? [SPAWN.x, SPAWN.z, SPAWN.yaw] : [0, 8, 0]);
function zumEingang() { const [x, z, yaw] = eingang(); P.x = x; P.z = z; P.y = Math.max(0, E.floorAt(x, z, 3)); P.vx = P.vz = P.vy = 0; P.resetNear(); P.resolve(); P.settle(0, true); camera.rotation.set(0, yaw, 0); }
function pruefePlatz() { // Figur in einem Körper, ohne Boden, oder das Ziel ist von hier aus zu Fuß nicht zu erreichen (vom Eingang aus aber schon)
  const h = E.floorAt(P.x, P.z, P.y), hier = Number.isFinite(h) && P.y - h > -0.4 && P.y - h < 1.5 && wege.steht(P.x, P.y, P.z) !== null, ziel = F.hilfe()?.ziel; let grund = hier ? '' : 'Platz'; if (hier && ziel && !F.erreichbar(P, ziel)) { const [x, z] = eingang(); if (F.erreichbar([x, Math.max(0, E.floorAt(x, z, 3)), z], ziel)) grund = 'Weg'; }
  if (grund) zumEingang(); return grund;
}
const umgesetzt = state.pos ? pruefePlatz() : ''; P.settle(0, true);
const N = createBuch({ B, F, S, DOCS, RELATED, LEARNED, orte, wege, P, state, save, kennt, dran, geloest, offen, blick: () => camera.rotation.y, url: id => E.docUrl(id), leinwand: (id, texte) => E.docCanvas(id, texte), nachschlagen: id => imRegal(id, B, offen), bereich: strandAt, kapitelZu: b => (b === 'hoehle' ? !B.w.f : !B.kap.some(k => KAPITEL[k].area === b)), werkzeuge: () => myTools(), stelle: (el, w) => werkzeug(w, el),
  fenster: openModal, zu: () => closeModal(), danachOffen: f => { modalAfter = f; }, klang: n => audio.play(n), });
W = createEinweisung({ state, save, P, camera, raven, say, F, E, kennt, rand: N.rand }); if (state.solved.length || state.flags.introDone && !state.flags.einw) state.flags.tutDone = true; // wer schon spielt, braucht keine Einweisung
const controls = new PointerLockControls(camera, document.body); controls.pointerSpeed = sens; controls.minPolarAngle = 0.12; controls.maxPolarAngle = Math.PI - 0.12;
let mode = 'menu', testPlay = false, am = null; // mode: menu | play | focus (an einer Station) | modal · am: die offene Station { id, sitz? }
const greift = () => !!(R && R.griffe.aktiv), hochkant = () => I.finger && innerHeight > innerWidth /* das Bild sagt dann „Dreh dein iPad quer“ */, locked = () => controls.isLocked || testPlay || I.finger || Z.art === 'frei' || greift(), playing = () => mode === 'play' && locked() && !cine.shots && !hochkant();
const Z = createZeiger({ dom: renderer.domElement, controls, camera, tempo: () => sens, lage: () => (mode === 'play' ? (greift() ? 'griff' : 'laufen') : am && am.sitz && mode === 'focus' ? 'station' : '') });
function lockPointer() { mode = 'play'; $('start').hidden = true; $('hud').hidden = false; $('veil').hidden = true; if (!testPlay && !greift()) Z.fange(); }
controls.pointerSpeed = sens; $('sens').addEventListener('input', () => (controls.pointerSpeed = sens));
controls.addEventListener('lock', () => { $('veil').hidden = true; if (mode !== 'play' || greift()) Z.frei(); });
Z.on('weg', e => { if (mode !== 'play' || greift() || I.finger) return; if (e.art === 'verloren') showPause(); else if (e.art === 'gewollt') Z.fange(); else $('veil').hidden = false; }); // gewollt: Das Spiel hat die Maus selbst freigegeben und braucht sie schon wieder
Z.on('art', () => { $('veil').hidden = true; document.body.classList.add('mausfrei'); say('Kolk', 'Dein Browser hält die Maus nicht fest. Halte die linke Taste und zieh, dann schaust du dich um. Ein kurzer Klick tut etwas.', 0, { vor: true }); });
$('veil').addEventListener('click', () => lockPointer());
// Wechsel zwischen Finger und Maus mitten im Spiel: Die Maus muss erst wieder gefangen werden, der Finger braucht sie nicht
I.bei(finger => { Z.los(); lupe.weg(); if (finger) { $('veil').hidden = true; Z.frei(); } else if (mode === 'play' && !locked()) $('veil').hidden = false; });
for (const id of ['modal', 'pins', 'start']) wandle($(id)); for (const n of ['gesturestart', 'gesturechange']) addEventListener(n, e => e.preventDefault(), { passive: false }); // zwei Finger vergrößern sonst die ganze Seite
{ const w = document.documentElement, geht = w.requestFullscreen || w.webkitRequestFullscreen, voll = () => document.fullscreenElement || document.webkitFullscreenElement, b = $('s-voll'), zeig = () => { b.textContent = voll() ? 'Vollbild beenden' : 'Vollbild'; document.body.classList.toggle('voll', !!voll()); }; b.hidden = !geht || mqS(); zeig(); b.onclick = () => { b.blur(); if (voll()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const p = geht.call(w); p?.catch?.(() => { b.hidden = true; }); } }; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, zeig); }
function mqS() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } // vom Startbildschirm geöffnet: ist schon Vollbild
function showPause() {
  const b = !!state.flags.begun; mode = 'menu'; $('start').hidden = false; $('play').textContent = b ? 'Weiterspielen' : 'Spiel starten'; for (const i of ['fest', 's-buch', 's-stand']) $(i).hidden = !b; $('s-einw').hidden = !!state.flags.tutDone; $('heute').hidden = imSpiel; $('s-titel').hidden = $('s-pause').hidden = !imSpiel; if (imSpiel) $('play').textContent = 'Weiter'; feld('');
  $('modus').hidden = b || !B.spiel.length; if (!$('modus').hidden) modus($('modus'), nurNeu(L.n, B.spiel), v => location.replace(wahlLink(L.w, { ...L, t: L.t || '', n: new Set(v ? B.spiel : []) })), Object.fromEntries([true, false].map(v => [v, plan(L.w, { blatt: L.bl, n: new Set(v ? B.spiel : []) }).min])));
  if (!imSpiel) heute($('heute'), B, geloest); S.hand([]); Object.keys(keys).forEach(k => (keys[k] = false)); }
let imSpiel = false; const melde = (text, bad = false) => { const e = $('s-melde'); e.textContent = text; e.hidden = !text; e.style.color = bad ? 'var(--blood)' : '#a9dc94'; }, feld = n => { for (const f of ['stand', 'einst']) $('feld-' + f).hidden = f !== n || !$('feld-' + f).hidden; $('start').classList.toggle('feld', !$('feld-stand').hidden || !$('feld-einst').hidden); melde(''); };
function los() { imSpiel = true; audio.unlock(); lockPointer(); if (!state.flags.begun) { state.flags.begun = true; save(); story.intro(); } }
$('play').onclick = los; $('start').addEventListener('click', e => { if (e.target === $('start') && imSpiel) los(); }); $('s-einst').onclick = () => feld('einst'); $('s-stand').onclick = () => feld('stand'); $('s-buch').onclick = () => N.oeffne();
// Zurück zu Merici: erst speichern, dann die Seite wechseln. Antwortet der Server nicht, geht es nach drei Sekunden trotzdem (die Kopie im Browser bleibt)
async function heim() { if (!probe.an && !noSave && state.flags.begun) { rememberPos(); save(); } noSave = true; await Promise.race([K.fertig(), new Promise(r => setTimeout(r, 3000))]); location.href = K.zurueck; }
$('s-merici').onclick = heim;
$('s-einw').onclick = () => { W.beenden(); los(); }; $('quest').addEventListener('click', e => { if (e.target.className === 'ueber') W.beenden(); });
{ const f = $('feld-stand'), p = document.createElement('p'), z = document.createElement('div'), knopf = (t, tu) => { const b = document.createElement('button'); b.className = 'ghost'; b.textContent = t; b.onclick = () => { b.blur(); tu(); }; z.append(b); }; z.className = 'row'; f.append(p, z);
  p.textContent = sag('Dein Spielstand liegt in deinem Merici-Konto. Du kannst an jedem ⟦Computer|Gerät⟧ weiterspielen.');
  knopf('Neu beginnen', async () => { if (probe.an) { melde('Beende zuerst das Lehrkraft-Werkzeug.', true); return; } if (await frage('Soll dein Spielstand in diesem Bereich gelöscht werden? Das lässt sich nicht rückgängig machen. Was du in Merici geschafft hast, bleibt.', ['Abbrechen', 'Löschen und neu beginnen'], 0) < 1) return; if (await K.neu()) { noSave = true; location.reload(); } else melde('Das hat nicht geklappt. Merici ist gerade nicht erreichbar.', true); });
  if (K.lehrkraft) knopf('Lehrkraft-Werkzeug', lehrkraft); }
showPause(); if (Z.art === 'frei') document.body.classList.add('mausfrei');
$('fest').onclick = () => { if (R && R.haelt) R.lass(); P.lass(); const k = strandAt(P.x, P.y, P.z); zumEingang(); ntX = 1e9; rememberPos(); save(); los(); toast(k ? 'Du stehst wieder am Eingang. Alles Gelöste bleibt.' : 'Du stehst wieder auf festem Boden.'); };

const tippt = () => { const e = document.activeElement; return !!e && (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/range|checkbox|radio|button/.test(e.type))); }; // jemand schreibt gerade in ein Feld
const verlasse = () => { if (mm.active) mm.blur(); else if (R) R.sitz.zu(); };
Z.on('taste', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return false; if (tippt()) { if (e.code === 'Escape') { document.activeElement.blur(); return true; } return false; }
  if (cine.shots && mode === 'play') { if (['Space', 'Enter', 'KeyE', 'Escape'].includes(e.code)) { cine.skip(); return true; } return false; }
  S.taste(e.code, true); if (mode === 'modal') { if (!festZu && ['Escape', 'KeyE', 'KeyQ', 'KeyN', 'Tab'].includes(e.code) && !e.repeat) { closeModal(); return true; } return false; }
  if (mode === 'focus') {
    if (e.code === 'KeyN' || e.code === 'Tab') { if (!e.repeat) N.oeffne(); return true; } if (e.code === 'KeyH' || e.code === 'KeyF') { if (!e.repeat) hilfe(); return true; }
    if (erst && ['KeyE', 'Space', 'Enter'].includes(e.code)) { if (!e.repeat) erst(); return true; }
    return am?.sitz ? R.sitz.key(e) : mm.key(e); } // A D wählen, W S verstellen, E bestätigen, Q weg: raum/sitz.js und mech/core.js
  if (mode === 'play' && !locked() && !['Escape', 'Tab'].includes(e.code)) lockPointer(); // jede Taste nimmt das Spiel wieder auf
  if (mode !== 'play') return false; if (e.code === 'Escape') { if (greift()) R.lass(); else if (Z.art === 'frei' || !locked()) showPause(); return true; }
  keys[e.code] = true; if (!playing()) return false; if (R && R.key(e)) return true; // ein angepacktes Rad nimmt seine Tasten zuerst
  const mit = ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code); if (e.repeat) return mit;
  if (e.code === 'KeyE') useTarget(); if (e.code === 'KeyN' || e.code === 'Tab') N.oeffne(); if (e.code === 'KeyH' || e.code === 'KeyF') hilfe(); return mit;
});
addEventListener('keyup', e => { keys[e.code] = false; S.taste(e.code, false); });
Z.on('klick', () => { if (cine.shots) cine.skip(); else if (am?.sitz) { S.fehler(null); R.sitz.klick(); } else if (playing() && !greift()) { hover = currentTarget(); const fern = !hover && currentTarget(9); if (fern) toast(I.finger ? `${fern.label.replace(/<[^>]+>/g, '')}: Geh näher heran.` : 'Geh näher heran, dann klick noch einmal.'); useTarget(); } });
Z.on('zug', e => (am?.sitz ? R.sitz.zug(e) : e.phase === 'zieht' && Z.schau(e.dx, e.dy)));
Z.on('rad', e => { if (e.ziel !== renderer.domElement && e.ziel !== document.body && e.ziel !== document.documentElement) return; if (am?.sitz) R.sitz.rad(e.dy); else if (R && playing()) R.wheel(e.dy, e.modus); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => Object.keys(keys).forEach(k => (keys[k] = false)));
for (const n of ['orientationchange', 'resize']) addEventListener(n, () => { if (I.finger) { Z.los(); mm.los(); clearTimeout(drehT); drehT = setTimeout(() => dispatchEvent(new Event('groesse')), 350); } }); let drehT = 0; // Safari nennt beim Drehen erst die alten Maße
for (const n of ['resize', 'groesse']) addEventListener(n, () => { if (!R || !R.sitz.offen) { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } renderer.setSize(innerWidth, innerHeight); post.setSize(); });
addEventListener('visibilitychange', () => { if (document.hidden) { mm.los(); K.fertig(); } }); addEventListener('pointerup', () => { if (imSpiel) audio.unlock(); }, true); // nach Anruf oder App-Wechsel gibt Safari den Ton erst beim nächsten Tipp wieder frei
addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // mit „Zurück“ aus dem Speicher des Browsers geholt: Diese Seite speichert nicht mehr
addEventListener('pagehide', () => { if (!noSave && !probe.an && state.flags.begun) { rememberPos(); save(); K.schluss(); } });

// ------------------------------------------------------------ Anvisieren
const ray = new THREE.Raycaster(), tSphere = new THREE.Sphere(); let nearT = [], ntX = 1e9, ntZ = 1e9, ntY = 1e9;
// Ziele sind lebendig: Türen, Zettel und Raumrätsel dürfen jederzeit dazukommen. Raumrätsel werden jedes Mal frisch gelesen, denn ihre Teile wandern
let targets = [], tn = -1; const kugel = o => { if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); return o.boundingSphere; } if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere; };
const nah = (o, p) => { tSphere.copy(kugel(o)).applyMatrix4(o.matrixWorld); return tSphere.center.distanceTo(p) < 7 + tSphere.radius; };
function festeZiele() { const n = E.interactables.length * 1e5 + E.solids.length; if (n !== tn) { tn = n; ntX = 1e9; targets = [...new Set([...E.interactables, ...E.solids])]; } const p = camera.position; if (Math.abs(p.x - ntX) + Math.abs(p.z - ntZ) + Math.abs(p.y - ntY) < 1.5) return nearT; ntX = p.x; ntZ = p.z; ntY = p.y;
  nearT = targets.filter(o => nah(o, p)); return nearT; }
function nearTargets() { const f = festeZiele(); if (!R || !R.targets) return f; const r = [...R.targets].filter(o => nah(o, camera.position)); return r.length ? [...new Set([...f, ...r])] : f; }
// Was noch nicht dran ist, ist kein Ziel. Felder an einem Welt-Ding (E.interact): schritt: Schloss, teil: ab diesem Teilschritt. Ist der Schritt geschafft, ist es auch keins mehr, außer mit immer: true
const darfZiel = it => !it.schritt || F.dran(it.schritt, it.teil) || (!!it.immer && offen(it.schritt));
function currentTarget(weit = 3.4) {
  ray.setFromCamera(Z.punkt(), camera); ray.far = Math.max(weit, 5.5); // große Tafeln an der Wand (it.weit) liest man auch von weiter weg
  for (const h of ray.intersectObjects(nearTargets(), false)) { if (!visibleChain(h.object)) continue; const it = h.object.userData.interact; if (!it || h.distance > Math.max(weit, it.weit || 0)) return null;
    const label = darfZiel(it) ? (typeof it.label === 'function' ? it.label(h) : it.label) : null; if (!label) { if (h.object.userData.col && h.object.userData.col.on) return null; continue; } return { it, label, obj: h.object, hit: h }; }
  return null;
}
let hover = null, frameNo = 0;
function useTarget() { if (!hover) return; const h = hover; hover = null; h.it.use(h.hit); }
const outlineTarget = o => (!o ? [] : o.material && o.material.visible === false && o.parent ? [o.parent] : [o]);

// ------------------------------------------------------------ Apparate (Nahansicht)
const TOR = { tor_turm: 'cod', tor_burghof: 'sym', tor_gruft: 'asy', p1: 'sym', p2: 'cod', p3: 'asy' };
function warumZu(id) { // Satz, den eine verschlossene Stelle sagt, wenn dort kein Apparat hängt
  if (R && R.has(id) && !B.weg.has(id)) return R.wo(id); if (id === 'treasure' && B.kisteDanach) return B.ketten ? 'Die Ketten halten den Deckel fest. Werkzeuge liegen auf der Bank davor.' : 'Die Kiste öffnet sich mit dem letzten Rätsel davor.';
  if (TOR[id] && id[0] === 't') return `${KAPITEL[TOR[id]].ort}: heute geschlossen.`; if (B.weg.has(id)) return FOLGE.some(k => KAPITEL[k].portal === id) || !B.w.f && strandAt(P.x, P.y, P.z) === 'hoehle' ? 'Die Höhle bleibt heute zu.' : 'Dieser Teil der Burg ist heute nicht dran.';
  if (B.koppel[id]) return `Hier ist heute kein eigenes Schloss. Die Tür geht auf, sobald du fertig bist mit: ${B.koppel[id].map(d => B.steps.find(s => s.done.includes(d))?.name).filter(Boolean).join(', ')}.`; return 'Dieser Apparat fehlt noch: ' + id; }
function vorher(id) { const s = B.quests.hoehle?.steps.find(s => s.done.includes(id)); return s && !/^p\d$/.test(id) ? B.steps.filter(x => x !== s && x.done.some(d => s.nach.includes(d) && !offen(d))).map(x => x.name) : []; }
const spaeter = id => { const t = F.schritt?.target; if (state.flags['z_' + id] || (t && Math.hypot(t[0] - P.x, t[1] - P.y, t[2] - P.z) < 10)) return; /* steht man schon an der Station, führt der Satz nur in die Irre */ state.flags['z_' + id] = true; say('Kolk', `Hier geht es später weiter.${F.schritt ? ` Jetzt ist das dran: ${F.schritt.name}.` : ''}`); }; // je Ort einmal
function openLock(id) { if (mode !== 'play') return; const l = vorher(id); if (l.length && B.locks.includes(id)) { audio.play('jam'); toast(`${id === 'treasure' ? 'An der Kiste hängt noch ein Riegel.' : 'Hier geht es noch nicht weiter.'} Es fehlt: ${l.join(', ')}.`, { dur: 5200 }); return; } const w = /^p[123]$/.test(id) && B.locks.includes(id) && KAPITEL[TOR[id]].wappen; if (w && !state.frags.includes(w)) { toast(`Dieses Portal wartet auf dein ${KAPITEL[TOR[id]].wname}-Wappen.`); return; } if (F.zustand(id) === 'wartet') { toast(`Hier geht es später weiter.${F.schritt ? ` Zuerst ist das dran: ${F.schritt.name}.` : ''}`); return; } if (!mm.usable(id)) { if (!mm.has(id) && !istFrei(id)) toast(warumZu(id), { dur: 5200 }); return; } mode = 'focus'; if (!mm.focus(id)) mode = 'play'; }
let pinned = null;
// An einer Station: Zeiger frei, die Auftragskarte wird zur Frageleiste oben, rechts das Zettelbrett, unten „Zurück“, die Knöpfe, Notizbuch und Hilfe
function stationAn(id, sitz = null) { mode = 'focus'; am = { id, sitz }; Z.frei(); hover = null; Object.keys(keys).forEach(k => (keys[k] = false)); F.station(id); S.anStation(F.schrittZu(id)?.id); if (N.rand() === W.brief) N.hefte(null); $('focus').hidden = false; document.body.classList.add('focus'); document.body.classList.toggle('sitz', !!sitz); pinned = null; stationZeigen(); brett(id); setzeRand(); if (!state.flags.s_station) { state.flags.s_station = true; say('Kolk', '⟦Klick mit der Maus oder nimm die Tasten: <kbd>A</kbd> <kbd>D</kbd> wählen, <kbd>W</kbd> <kbd>S</kbd> verstellen, <kbd>E</kbd> bestätigt, <kbd>Q</kbd> bringt dich weg.|Tipp an, was du bewegen willst. Ist es klein, leg den Finger auf, schieb ihn hin und lass dann los. „Zurück“ bringt dich weg.⟧'); } }
function mechFocus(id, m) { for (const d of m.zeigt || []) if (dran(d) && !state.read.includes(d)) { state.read.push(d); save(); } /* steht auf dem Apparat selbst */ stationAn(id); }
function stationAus() { am = null; erst = null; tippblick.weg(); S.neuerSchritt(F.schritt?.id); F.station(null); S.station(null); $('focus').hidden = true; document.body.classList.remove('focus'); wandzettel([]); setzeRand(); S.entwarne(); }
let erst = null; // vor dem Rätsel ist ein Zettel zu lesen: Das tut dann auch E
function stationZeigen() { // Frage: ein Zettel, der jetzt zu lesen ist, dann die eigene des Sitzes, die des Teilschritts, die des Apparats, sonst der Auftrag
  if (!am) return; const m = am.sitz ? null : mm.active?.mech, k = F.karte(), s = F.schrittZu(am.id), w = x => (typeof x === 'function' ? x() : x), ruht = k.geschafft || (s && geloest(am.id)) /* gelöst und noch einmal geöffnet (freie Fahrt): Die Karte gehört schon zum nächsten Auftrag */, z = ruht ? null : leseblatt(s), eigen = (am.sitz && w(am.sitz.o.frage)) || (F.schritt === s && F.teil?.frage && F.frage(am.id));
  const q = z?.weit ? { text: `Dir fehlt noch etwas: „${titel(z.id)}“.`, format: 'Such danach. Kommst du nicht weiter, zeigt dir das Geisterlicht den Weg.' } : z?.lern ? { text: 'Lies zuerst die Erklärung.', format: 'Klick unten auf „Erklärung lesen“.' } : eigen?.text ? eigen : F.frage(am.id) ? { ...F.frage(am.id), ...eigen } : (m && w(m.frage)) || { text: k.geschafft || !s ? '' : k.satz, format: m ? m.help : '' }, l = tippblick.an ? [] : am.sitz ? R.sitz.knoepfe() : mm.knoepfe();
  S.station({ titel: (am.sitz ? am.sitz.titel : m?.title) || s?.name || '', frage: q, eigen: !!(eigen || z), teile: ruht ? [] : k.teile, stufe: ruht ? null : k.stufe, tipps: ruht ? [] : k.tipps });
  const taste = L => { const klickt = am.sitz ? R.sitz.klickt : mm.klickt; return L.map(b => (b.haupt ? { ...b, taste: klickt ? 'Enter' : 'E' } : b)); }; // E klickt gerade etwas an: Dann bestätigt die Eingabetaste
  erst = null; S.hand(tippblick.an ? [{ text: 'Weiter rätseln', haupt: true, taste: 'E', tu: tippblick.zu }] : z && !l.some(b => b.haupt && /lesen$/.test(b.text)) ? [{ text: z.weit ? 'Weg zeigen' : z.lern ? 'Erklärung lesen' : `„${titel(z.id)}“ lesen`, haupt: true, taste: 'E', tu: (erst = () => { if (z.weit) return wegZum(); pinned = z.lern ? null : z.id; showDoc(z.id); }) }, ...l.filter(b => b.info).slice(0, 1)] : taste(l));
}
// Blatt, das der aktuelle Teilschritt lesen lässt: { id, lern, weit, wo }. Hängt es hier, geht es mit einem Klick auf; weit: Finden gehört dazu, dann steht da, wo es ist. teil.holen: true oder false legt das fest
const titel = id => DOCS[id].title.replace(/[!.,]$/, ''), inReichweite = id => { const g = blatt(id); return blattWeite(g) < 7 && (visibleChain(g) || abgehaengt.has(g)); };
function leseblatt(s) { const T = s && F.schritt === s && F.teil, id = T && /^gelesen:(.+)/.exec(T.wenn)?.[1]; if (!id || T.still || kennt(id)) return null; const lern = T.id === 'lern', weit = T.holen ?? (!lern && !inReichweite(id)), g = F.finde('zettel:' + id); return { id, lern, weit, wo: weit && g ? orte.name(...g.p) : '' }; }
function wegZum() { verlasse(); lichtAn(true); marken.neu(); }
let randSig = ''; function setzeRand() { const r = S.rand(), s = [r.oben, r.rechts, r.unten].join(); if (s !== randSig) { randSig = s; mm.setRand(r); } }
function wandzettel(ids) { for (const g of abgehaengt) g.visible = true; abgehaengt.clear(); for (const id of ids) for (const g of E.docMeshes[id] || []) if (g.visible) { g.visible = false; abgehaengt.add(g); } raeumeAuf(); } // Was rechts angeheftet ist, hängt nicht noch einmal an der Wand
function mechBlur() { ntX = 1e9; lockPointer(); }
$('f-back').onclick = e => { e.currentTarget.blur(); verlasse(); }; $('t-hilfe').onclick = e => { e.currentTarget.blur(); hilfe(); }; $('t-buch').onclick = e => { e.currentTarget.blur(); N.oeffne(); }; $('t-pause').onclick = e => { e.currentTarget.blur(); if (greift()) R.lass(); if (mode === 'play') showPause(); }; $('t-tat').onclick = e => { e.currentTarget.blur(); if (cine.shots) return cine.skip(); if (playing() && !greift()) { hover = currentTarget(); useTarget(); } };
{ const b = $('brettzu'); b.onclick = () => { b.blur(); const zu = document.body.classList.toggle('brettzu'); b.textContent = zu ? 'Zettel zeigen' : 'Zettel einklappen'; audio.play('paper'); setzeRand(); }; }
const myTools = () => TOOLS.filter(t => offen(t.needs) && B.kap.some(k => KAPITEL[k].steps.some(s => s.done === t.needs))), werkzeug = (t, el = $('tool')) => t.open(el, t.st, { hex: B.w.cod.includes(2) && offen('tz') });
function brett(id) { // Zettelbrett: Fundstücke und Werkzeuge zur Station, dazu der Zettel vom Rand. Was hier hängt, muss niemand erst abholen: Ein Klick auf den Reiter liest es. Ungelesenes wartet, bis die Erklärung gelesen ist, sonst gälte sie als erledigt
  if (am?.sitz?.o.brett === false && !N.rand()) { wandzettel([]); $('pinwrap').hidden = true; return setzeRand(); } // das große Rad braucht das ganze Bild. Was man selbst an den Rand geheftet hat, bleibt
  const jetzt = /^gelesen:(.+)/.exec(F.teil?.wenn)?.[1], rel = [...new Set([...(am?.sitz?.o.zettel || []), ...(RELATED[id] || [])])].filter(dran), wartet = d => d === jetzt || F.teil?.id === 'lern' && !kennt(d), own = rel.filter(d => kennt(d) || !wartet(d) && inReichweite(d)), fehlt = rel.filter(d => !own.includes(d) && !wartet(d) && haengt(d) && !F.phase?.teile.some(T => T.still && T.wenn === 'gelesen:' + d) && (!DOCS[d].lern || F.schrittZu(id)?.lern === d)), have = [...new Set([...own, N.rand()])].filter(Boolean), tools = myTools().filter(t => t.for.includes(id)), dazu = own.find(d => kennt(d) && !DOCS[d].lern) /* neben dem Werkzeug bleibt das Fundstück zu sehen */, box = $('pins'); wandzettel(have); $('pinwrap').hidden = !tools.length && !have.length && !fehlt.length; if ($('pinwrap').hidden) return setzeRand();
  if (pinned === null) pinned = own.find(d => d === F.teil?.blatt) || own.find(d => N.rand() === d && !DOCS[d].lern) || own.find(d => !DOCS[d].lern) /* der Auftrag liegt oben, die Erklärung ist einen Klick weiter */ || own.find(kennt) || have[0] || (tools[0] ? '#' + tools[0].id : ''); if (DOCS[pinned] && !state.read.includes(pinned) && !nurNachschlagen(pinned, B)) { state.read.push(pinned); save(); } const tool = tools.find(t => '#' + t.id === pinned);
  const name = d => { const t = DOCS[d].title, g = have.filter(x => DOCS[x].title === t); return g.length > 1 ? `${t} ${g.indexOf(d) + 1}` : t; }; // vier Kreidezeichnungen heißen gleich
  box.innerHTML = `<div class="tabs">${have.map(d => `<button data-d="${d}" class="${d === pinned ? 'on' : ''}">${name(d)}</button>`).join('')}${tools.map(t => `<button data-d="#${t.id}" class="tl ${'#' + t.id === pinned ? 'on' : ''}">${t.title}</button>`).join('')}</div>` + fehlt.map(d => `<p class="miss">„${titel(d)}“ fehlt dir noch.${licht.an ? ` Ort: ${DOCS[d].wo || orte.name(...F.finde('zettel:' + d).p) || 'in der Nähe'}.` : ''}</p>`).join('') + (tool ? '<div id="tool"></div>' + (dazu ? `<img class="dazu" alt="${S.roh(DOCS[dazu].title)}" src="${E.docUrl(dazu)}">` : '') : pinned ? `<img alt="${S.roh(DOCS[pinned].title)}" src="${E.docUrl(pinned)}"><p class="klick">⟦Ein Klick macht den Zettel groß.|Tipp auf den Zettel, dann wird er groß.⟧</p>` : '');
  if (tool) werkzeug(tool); const bild = box.querySelector(':scope > img'); if (bild) { bild.onload = setzeRand; bild.onclick = () => { audio.play('paper'); N.lies(tool ? dazu : pinned); }; }
  box.querySelectorAll('.tabs button').forEach(b => (b.onclick = () => { b.blur(); pinned = b.dataset.d; audio.play('paper'); brett(id); })); setzeRand();
}

// ------------------------------------------------------------ Fenster
let modalAfter = null, festZu = false; // festZu: Fenster ohne Ausweg (zweites Fenster offen)
function openModal(build, cls = '') { festZu = false; mode = 'modal'; Object.keys(keys).forEach(k => (keys[k] = false)); if (document.pointerLockElement) document.exitPointerLock(); $('start').hidden = true; const body = $('m-body'); body.innerHTML = ''; $('modal').className = cls; $('modal').hidden = false; build(body); }
function closeModal() { $('modal').hidden = true; audio.play('paper', { rate: 0.8 }); const f = modalAfter; modalAfter = null; if (f) f(); else weiter(); } // an der Station geht es dort weiter
const weiter = () => { if (am) { mode = 'focus'; brett(am.id); } else if (imSpiel || testPlay) lockPointer(); else showPause(); };
$('m-close').onclick = closeModal; for (const typ of ['mousedown', 'click']) $('modal').addEventListener(typ, e => { if (I.finger !== (typ === 'click')) return; /* am Finger erst der fertige Tipp */ if (e.target.id === 'modal' && !festZu || e.target.classList.contains('lesen') || $('modal').classList.contains('doc') && e.target.classList.contains('card')) closeModal(); });
function showDoc(id, zurueck) { if (!DOCS[id] || !dran(id)) return; if (!state.read.includes(id) && !nurNachschlagen(id, B)) { state.read.push(id); save(); } audio.play('paper'); N.lies(id, zurueck); }
// Karte mit Überschrift, Text und Knöpfen: openCard({ title, html, cls, knoepfe: [[Text, 'zu' | 'merici' | Funktion] …], fest }, danach). Der erste Knopf ist der wichtige
function openCard({ title, html, cls = '', knoepfe = [], fest = false }, after) {
  openModal(b => { b.innerHTML = `<h2>${title}</h2>${html}${knoepfe.length ? '<div class="row knoepfe"></div>' : ''}`;
    knoepfe.forEach(([text, tu], i) => { const k = document.createElement('button'); k.textContent = text; k.className = i ? 'ghost' : ''; k.onclick = () => { k.blur(); if (tu === 'zu') closeModal(); else if (tu === 'merici') heim(); else tu(); }; b.lastElementChild.append(k); }); }, 'cardbox ' + cls); festZu = fest; if (after) modalAfter = () => { weiter(); after(); }; }
function pickup(f, docId) { if (state.frags.includes(f)) return; const l = B.fehlt(f, offen); if (l.length) { audio.play('jam'); toast(`Klammern halten das Wappen fest. ${l.length > 2 ? `Löse zuerst noch ${l.length} Aufgaben in diesem Bereich` : `Löse noch: ${l.join(', ')}`}.`, {}); return; } state.frags.push(f); save(); (fragHandlers[f] || []).forEach(fn => fn()); F.geloest('frag:' + f); audio.play('crest'); showDoc(docId); modalAfter = () => { lockPointer(); story.onFrag(f); if (fertig()) story.schluss(); }; }
function toast(msg, o) { if (am && mode === 'focus' && o?.bad) S.fehler(msg); else S.toast(msg, o); } // an der Station steht die Rückmeldung in der Frageleiste
N.zeigeRand();
function say(who, text, dur, o) { S.say(who, text, dur, o); }
function sayStop() { S.sayStop(); }

function solve(id) { if (state.solved.includes(id) || istFrei(id)) return; state.solved.push(id); if (state.sieg) state.sieg = state.sieg.filter(x => x !== id); save(); E.applySolve(id, false); mm.markSolved(id, false); if (R && R.has(id)) R.setSolved(id, false); setTimeout(() => kopplung(false), 900); if (fertig()) { if (B.kisteDanach) setTimeout(() => E.applySolve('treasure', false), 2600); /* erst das Portal oder Berts Satz, dann die Kiste */ story.schluss(); } setTimeout(raeumeAuf, 0); geloestT = state.time; lichtAn(false); S.entwarne(); S.fehler(null); P.kick = 0.8; F.geloest(id); if (id !== 'quiz') story.onSolve(id); const gift = TOOLS.find(t => t.needs === id && myTools().includes(t)); if (gift) S.danach(() => say('Kolk', `Neues Werkzeug: ${gift.title}. Es liegt im Notizbuch unter „Nachschlagen“ und rechts an passenden Stationen.`)); }
let geloestT = -99;
const amRaetsel = () => !!R && (R.haelt || [...R.items.values()].some(it => it.zustand === 'aktiv' && Math.abs(it.root.position.y - P.y) < 4 && Math.hypot(it.root.position.x - P.x, it.root.position.z - P.z) < (it.platz.radius || 8) + 2));
function shadowHit(dx, dz) { P.push(dx, dz, 9); P.kick = 1; hurt = 1; audio.play('hit'); state.flags.hits = (state.flags.hits || 0) + 1; toast('Ein Lauscher hat deine Laterne gelöscht!', { bad: true }); }
let hurt = 0;

// ------------------------------------------------------------ Aufgaben und Tipps
const nightProgress = () => (fertig() ? 1 : 0.62 * pflicht.filter(stepDone).length / pflicht.length);
for (const s of B.steps) if (s.danach) for (const id of s.done) LEARNED[id] = s.danach; // eigener Satz nach dem Lösen
let areaNow = '', fuehrT = 0;
const zettelZu = s => [s.lern, ...s.done.flatMap(d => RELATED[d] || []), ...(s.teile || []).map(t => /^gelesen:(.+)/.exec(t.wenn)?.[1])], raeumeRand = (s, alt) => { const id = N.rand(); if (id && alt && stepDone(alt) && zettelZu(alt).includes(id) && !(s && zettelZu(s).includes(id))) N.hefte(null); }; // Der Zettel am Rand gehört zu einer gelösten Aufgabe: Er kommt ins Notizbuch zurück
const hierher = () => `${F.schritt?.id}/${F.teil?.id}`; // zu diesem Teilschritt gehört ein Satz
F.on('tipp', () => { if (!licht.an || F.tipps().gesagt > 1) return; const n = F.zeige(2); if (n) say('Kolk', F.tipps().alle[n - 1], am ? 14 : 0, { vor: true, statt: true, fuer: hierher() }); }); // bei brennendem Licht kommt ein neuer Tipp von selbst
F.on('ankunft', s => s.ankunft && story.nachFazit(() => F.schritt === s && say('Kolk', s.ankunft, 0, { vor: true, fuer: s.id }))); F.on('schritt', (s, alt) => { S.neuerSchritt(s?.id); raeumeRand(s, alt); }); F.on('angebot', () => !licht.an && say('Kolk', `Hängst du fest? Drück <kbd>H</kbd>, dann bekommst du einen Tipp.`, 0, { fuer: F.schritt.id })); F.on('vormachen', angebotVormachen);
F.on('teil', (T, { schritt, neu, erst }) => { S.fehler(null); S.neuerSchritt(schritt.id, T.id); if (neu.length && !erst) audio.play('ratchet', { vol: 0.4, rate: 1.3 }); if (am && T.blatt) setTimeout(() => { if (am && mode === 'focus' && F.teil === T) { pinned = null; brett(am.id); } }, 500); }); // ein neuer Teilschritt holt sein Blatt nach vorn, sobald es hängt
function fuehre(dt) {
  const k = strandAt(P.x, P.y, P.z); if (k !== areaNow) { areaNow = k; if (k) F.bereich(k); story.onArea(k); }
  F.update(dt, { laeuft: !document.hidden && !cine.shots && (playing() || mode === 'focus' || mode === 'modal') }); if ((fuehrT -= dt) > 0) return; fuehrT = 0.12;
  if (licht.an) F.zeige(2); S.karte(F.karte()); S.tasten({ hilfe: TUT[hTut()], neu: hatTipp(), an: licht.an }); tippfelder(); if (am) { stationZeigen(); setzeRand(); } else { S.hand((mode === 'play' && R && R.griffe.knoepfe()) || []); if (playing()) vorTuer(); }
}
// Wer vor einer geschlossenen Tür steht, hört einmal, dass sie später dran ist
const blickT = new THREE.Vector3(), zurT = new THREE.Vector3(); let tuerN = 0;
function vorTuer() { if (++tuerN % 4) return; camera.getWorldDirection(blickT); for (const [id, d] of Object.entries(E.doors)) { if (d.open || state.flags['z_' + id]) continue; d.col.cx === undefined ? zurT.set((d.col.x0 + d.col.x1) / 2, P.y, (d.col.z0 + d.col.z1) / 2) : zurT.set(d.col.cx, P.y, d.col.cz); const l = Math.hypot(zurT.x - P.x, zurT.z - P.z); if (l > 2.4 || Math.abs((d.col.y0 + d.col.y1) / 2 - P.y) > 3 || (blickT.x * (zurT.x - P.x) + blickT.z * (zurT.z - P.z)) / (l || 1) < 0.8 || F.zustand(id) === 'aktiv') continue;
  if (TOR[id] || B.weg.has(id)) { state.flags['z_' + id] = true; say('Kolk', warumZu(id)); } else if (F.zustand(id) === 'wartet') spaeter(id); else continue; return; } } // Türen ohne eigenes Schloss schweigen
// Zettel, der zu diesem Schritt gehört, noch nicht gefunden ist und zu Fuß zu erreichen ist. Die Wegsuche ist teuer, darum gilt die Antwort zwei Sekunden
function fehlzettel(s) {
  const l = s.done.includes('quiz') ? [] : (RELATED[s.done[0]] || []).filter(d => !DOCS[d].lern && !kennt(d) && haengt(d)); if (!l.length) return null; const m = zettelMerk, jetzt = performance.now(); if (m.s === s && jetzt < m.bis && (!m.d || !kennt(m.d))) return m.d;
  m.s = s; m.bis = jetzt + 2000; return (m.d = l.find(d => { const g = E.docMeshes[d].find(visibleChain); return g && wege.weg(P, g.getWorldPosition(new THREE.Vector3()).toArray()); }) || null); }
const inMin = s => { const m = Math.max(1, Math.ceil(s / 60)); return m === 1 ? 'einer Minute' : m + ' Minuten'; };
// Hilfe ist das blaue Licht. Ein Druck auf H: Licht an (Spur, Zeichen, Tippfelder, Kolk sagt Teilschritt oder Tipp) → Kolk sagt den dritten Tipp, wenn er frei ist → Licht aus, spätestens nach 90 s. An der Station fährt die Kamera dabei vor die beiden Tippfelder, freie Tipps und Siegel mit Restzeit. Zurück am Gerät ist das Licht aus: Beim Arbeiten liegt keine Leuchtschrift halb unter dem Zettelbrett
const licht = { an: false, rest: 0 }, TUT = { hilfe: 'Hilfe', tipps: 'Tipps ansehen', fragen: 'Kolk fragen', aus: 'Licht aus' }, hatTipp = () => { const T = F.tipps(); return licht.an ? T.stufe > 2 && T.gesagt < 3 : T.neu; }, hTut = () => (!licht.an ? 'hilfe' : hatTipp() ? 'fragen' : am && !tippblick.an && !S.hilft ? 'tipps' : 'aus');
const lichtAn = v => { if (!v && !licht.an) return; licht.an = v; licht.rest = 90; ghost.an(v); }, lichtUhr = dt => { if (licht.an && !am && mode === 'play' && !cine.shots && (licht.rest -= dt) <= 0) lichtAn(false); };
const tippblick = createTippblick({ E, scene, camera, rand: () => S.rand(true), kurz: an => S.kurz(an), zurueck: () => { lichtAn(false); if (am) stationZeigen(); }, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches });
RAD.zeig = () => { if (am) tippblick.flaeche({ ...RAD.flaeche(), zurueck: () => am && stationZeigen() }); }; // Emils Tresor: das große Rad im Hof von oben ansehen
const lupe = createLupe(renderer.domElement), wahl = createWahl(), punkt = s => (/[.!?]$/.test(s) ? s : s + '.');
function hilfe() {
  if (tippblick.an) return tippblick.zu(); const tut = hTut(), h = F.hilfe(); if (W.beiH()) { lichtAn(true); marken.neu(); return; } S.sayStop(); if (am && geloest(am.id) && !am.sitz?.o.dient?.()) { say('Kolk', 'Das hier ist schon gelöst. Mit <kbd>Q</kbd> gehst du zurück und zum nächsten Auftrag.', 0, { vor: true }); return; } if (tut === 'aus') { raven.dismiss(); lichtAn(false); return; } lichtAn(true); if (!h) { say('Kolk', 'Hier ist alles erledigt. Schau dich in Ruhe um.', 0, { vor: true }); return; }
  const id = h.schritt.done[0], sagt = (s, dur = 0) => { S.karte(F.karte()); if (am) stationZeigen(); say('Kolk', s, dur, { vor: true, fuer: hierher() }); if (!am && h.ziel && !h.schritt.einweisung) raven.hintTo(h.ziel); }; // in der Einweisung sitzt der Rabe schon da, wo er hingehört
  const fahre = () => { tippfelder(); if (am && feldL && !feldL.ersatz) tippblick.zeig(ghost.feldVon(feldId)); }, vor = F.tipps();
  if (tut === 'fragen' || am && vor.stufe > 2 && vor.gesagt === 2) { F.zeige(3); state.hints[id] = 3; save(); fahre(); sagt(vor.alle[2], 14); return; }
  const n = F.zeige(2); if (n > (state.hints[id] || 0)) { state.hints[id] = n; save(); } marken.neu();
  if (h.fehlt && !am) return sagt(`Dir fehlt noch ein Zettel: „${titel(h.fehlt)}“. Folge dem Licht.`); fahre(); if (n && am) return sagt(vor.alle[n - 1], 14);
  const T = F.tipps(), lern = h.teil.id === 'lern', warte = lern || n || h.warte === null ? (n ? ' Dein Tipp steht oben auf der Karte.' : '') : ` Der erste Tipp kommt in etwa ${inMin(h.warte)}.${am ? ' Probier so lange weiter.' : ''}`; sagt((am || h.ziel && Math.hypot(h.ziel[0] - P.x, h.ziel[2] - P.z) < 4 ? '' : 'Folge dem Licht. ') + (lern ? 'Lies zuerst die Erklärung.' : punkt(h.text)) + warte);
}
// Tippfelder der Station, die dran ist. Fehlt die Zeichnung, steht der Tipptext auf dem Boden vor dem Ziel
let feldId = '', feldL = null; const ohneBild = new Map(), vorab = new Set() /* von cc.leucht gezeigt */;
function tippfelder() {
  const s = F.schritt, id = s && (s.done.find(d => !geloest(d)) || s.done[0]), l = s && !id.startsWith('frag:') ? F.teil.leucht || F.phase.leucht || F.phase.teile.find(T => T.leucht)?.leucht || ersatz(s) : null; if (id !== feldId || l !== feldL) { if (feldId && !vorab.has(feldId)) ghost.felder(feldId, null); feldId = id || ''; feldL = l; if (l) { const g = l.an === 'welt' ? null : stationNetz(id); if (l.an !== 'welt' && !g) feldL = null; else ghost.felder(id, l, g); } }
  if (!feldL || vorab.has(id)) return; const T = F.tipps(); for (const k of [1, 2]) if (T.alle[k - 1]) ghost.tipp(id, k, T.stufe >= k ? 'frei' : 'siegel', T.stufe >= k ? null : F.warteAuf(k));
}
const stationNetz = id => R?.items.get(id)?.root || mm.items.get(id)?.mech.group || null;
function ersatz(s) { const T = F.tipps().alle; if (!T.length) return null; const key = s.id + F.teil.id + F.phase.id; if (ohneBild.has(key)) return ohneBild.get(key); if (!T[0]) return null; const g = stationNetz(s.done.find(d => !geloest(d)) || s.done[0]), z = g ? g.getWorldPosition(new THREE.Vector3()).toArray() : F.ziel().p, p = wege.platzVor(F.ziel().p, P); if (!p) return null; const a = Math.atan2(p[0] - z[0], p[2] - z[2]), e = Math.hypot(p[0] - z[0], p[2] - z[2]), b = 1, k = Math.min(0.2, e), r = [Math.cos(a), -Math.sin(a)]; const l = { an: 'welt', ort: [p[0] - Math.sin(a) * k - r[0] * 0.53 * b, p[1] + 0.02, p[2] - Math.cos(a) * k - r[1] * 0.53 * b], ry: a, rx: -Math.PI / 2, b, text: T.slice(0, 2), ersatz: true }; ohneBild.set(key, l); return l; }
// Nach dem dritten Tipp und weiteren vier Minuten: genau diesen Teilschritt vormachen. Die Aufgabe schließt man selbst ab
function angebotVormachen(s, T) {
  if (cine.shots) return; const id = s.done.find(d => !geloest(d)) || s.done[0]; const ja = () => { closeModal(); const z = String(T.wenn || '').split(':'); if (z[0] === 'gelesen') return showDoc(z[1]); const it = R?.items.get(id), m = mm.items.get(id)?.mech, f = it?.raetsel?.vormachen || m?.vormachen; if (f) { f.call(it?.raetsel || m, T.id); say('Kolk', 'So geht dieser Schritt. Den Rest schaffst du.', 0, { vor: true }); return; } cc.auto(id); S.danach(() => say('Kolk', 'So sieht die Lösung aus. Schau sie dir in Ruhe an.')); };
  openCard({ title: 'Soll ich dir diesen Schritt vormachen?', html: `<p>${punkt(T.allein ? F.phase.auftrag : T.text)}</p>`, knoepfe: [['Ja, zeig es mir', ja], ['Ich versuche es noch', 'zu']] });
}

// ------------------------------------------------------------ Werkzeug für Lehrkräfte (Pause, Spielstand). Bis zum Neuladen wird nichts gespeichert
function lehrkraft() {
  if (probe.an) return; if (state.flags.begun) save(); probe.an = true; if (!state.flags.tutDone) W.beenden(); api.oeffneLabor();
  const bereich = new Map(Object.entries(QUESTS).flatMap(([k, q]) => q.steps.map(s => [s, k]))), schritt = id => B.steps.find(s => s.id === id), auf = () => { if (mode === 'focus') verlasse(); if (R && R.haelt) R.lass(); };
  const einer = d => { if (geloest(d)) return; if (d.startsWith('frag:')) { const f = d.slice(5); state.frags.push(f); (fragHandlers[f] || []).forEach(fn => fn()); } else { state.solved.push(d); E.applySolve(d, true); mm.markSolved(d, true); if (R && R.has(d)) R.setSolved(d, true); }
    for (const z of [...(RELATED[d] || []), ...(d.startsWith('frag:') ? [{ eule: 'owl_frag', tribar: 'tribar_frag', mond: 'moon_frag' }[d.slice(5)]] : [])]) if (dran(z) && !state.read.includes(z)) state.read.push(z); };
  const loeseStill = ids => { const n = B.steps.filter(stepDone).length; auf(); for (const id of ids) schritt(id)?.done.forEach(einer); kopplung(true); if (B.kisteDanach && fertig()) E.applySolve('treasure', true); raeumeAuf(); F.start(); marken.neu(); E.shadowDirty = 3; return B.steps.filter(stepDone).length - n; };
  const davor = (s, l = new Set()) => { for (const d of s.nach || []) { const v = B.steps.find(x => x.done.includes(d)); if (v && !l.has(v)) { davor(v, l); l.add(v); } } return l; }, offenDavor = s => [...davor(s)].filter(x => !stepDone(x));
  oeffneFeld({ loeseStill, schritte: () => B.steps.map(s => ({ id: s.id, name: s.name, bereich: bereich.get(s), geloest: stepDone(s), dran: s === F.schritt })),
    toreAuf() { for (const [id, d] of Object.entries(E.doors)) { const c = d.col, k = strandAt(c.cx ?? (c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, c.cz ?? (c.z0 + c.z1) / 2) || FOLGE.map(k => KAPITEL[k]).find(K => K.tor === id)?.area; if (!d.open && !(k && (k === 'hoehle' ? !B.w.f : !B.kap.some(x => KAPITEL[x].area === k)))) E.openDoor(id, true); } F.alleDran(); marken.neu(); }, davor: id => (schritt(id) ? offenDavor(schritt(id)).length : 0),
    springe(id) { const s = schritt(id); if (!s) return; const n = loeseStill(offenDavor(s).map(x => x.id)); const p = wege.platzVor(s.target, P) || s.target; P.lass(); cc.goto(p[0], p[1], p[2], Math.atan2(p[0] - s.target[0], p[2] - s.target[2])); F.bereich(bereich.get(s)); imSpiel = true; lockPointer(); return n; },
    beende: () => location.reload() });
}

// ------------------------------------------------------------ Schleife
const FLOOR = z => (z === 'out' && P.x < -82 && P.x > -110 && P.z > 62 ? 'sand' : Math.abs(P.x) < 2.2 && P.z > 15.6 && P.z < 19.6 ? 'wood' : Math.abs(P.x) < 2.3 && P.z >= 12 && P.z < 27.1 ? 'stone' : z === 'cave' ? (P.x < -87 && P.z > 62 ? 'sand' : 'rock') : z === 'dark' ? 'stone' : z === 'indoor' ? (P.y > 8 ? 'wood' : 'stone') : (P.x > -46 && P.x < 28 && P.z > -32 && P.z < 14 && !(P.x > 12 && P.z > -10)) ? 'stone' : 'grass');
let zone = 'out'; P.onStep = v => audio.play('step_' + FLOOR(zone), { vol: v });
const HAND = { out: 2.2, indoor: 2.6, cave: 3.0, dark: 3.2 }; let lampOut = 0, yawPrev = 0, dawn = nightProgress(), adapt = { n: 0, sum: 0, pr: renderer.getPixelRatio(), cool: 2, zaeh: 0, starr: false };
const laufTasten = () => { if (Z.lauf && !greift()) return { lauf: Z.lauf }; if (Z.art !== 'frei' || greift()) return keys; const d = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0); return d ? { ...keys, ArrowLeft: false, ArrowRight: false } : keys; }; // im Zeigerbetrieb drehen Pfeil links und rechts
function frame(dt, t, instant = false) {
  const act = playing(); Z.kreuz.zeige(I.finger && act); if (Z.lauf?.w > 0.5 && greift()) R.lass(); /* weglaufen lässt los */ if (act && Z.art === 'frei' && !greift() && (keys.ArrowLeft || keys.ArrowRight)) Z.schau(((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 900 / sens, 0);
  if (mode !== 'menu' && !cine.shots) state.time += dt;
  if (mode === 'play' && !cine.shots) { P.update(dt, laufTasten(), act && !(R && R.haelt)); P.eyePos(camera.position, t); } else if (cine.shots) cine.update(dt);
  zone = zoneAt(P.x, P.y, P.z); mm.update(dt, t); if (R) R.update(dt, t); tippblick.update(dt); mm.lamp.intensity *= 1 - 0.85 * tippblick.grad; // vor der Leuchtschrift ist es dunkel, sonst ist sie auf heller Wand blass
  if ((++shadowI >= 3 && !adapt.starr) || instant) if (E.shadowDirty > 0 || E.anims.some(a => a.shadow)) { shadowI = 0; renderer.shadowMap.needsUpdate = true; E.shadowDirty = Math.max(0, E.shadowDirty - 2); } // höchstens jedes dritte Bild; was dazwischen gemeldet wird, bleibt stehen und wird nachgeholt
  E.update(dt, t); for (const g of E.ghosts || []) g.position.y = g.userData.baseY + Math.sin(t * 1.6) * 0.15;
  dawn += (nightProgress() - dawn) * Math.min(1, dt * 0.35);
  sky.update(dt, t, { camPos: camera.position, zone: cine.shots ? zoneAt(camera.position.x, camera.position.y - 1.6, camera.position.z) : zone, dawn, bright, instant }); lights.update(camera.position, dt);
  hurt = Math.max(0, hurt - dt * 0.8); lampOut = hurt > 0 ? 2.2 : Math.max(0, lampOut - dt);
  const fire = lights.nearestFire(camera.position); ghost.update(dt, t, { weit: am ? 1 : 0, aus: lampOut > 0 }); lichtUhr(dt);
  const yr = camera.rotation.y - yawPrev; yawPrev = camera.rotation.y;
  view.update(dt, t, { speed: P.speed, bob: P.bob, ghost: ghost.level, tipp: hatTipp(), out: lampOut > 0, hidden: mode === 'focus' || !!cine.shots || mode === 'modal', nah: !!am && !am.sitz, yawRate: Math.abs(yr) > 1 ? 0 : yr / Math.max(dt, 1e-3), base: tippblick.oben ? 17 : tippblick.an ? 0.6 : R?.sitz.weite ? Math.max(3.6, HAND[zone]) * Math.max(1, Math.min(3, R.sitz.weite / 2.2)) * (R.sitz.offen.o.hell || 1) : mode === 'focus' ? 1.4 : HAND[zone] }); // vor der Leuchtschrift und dicht vor einem Apparat brennt sie schwächer, sonst blendet sie · im Sitz leuchtet die Laterne stärker, je weiter das Gerät weg ist: Alles soll lesbar sein
  shadows.update(dt, t, { ghost: ghost.level, active: act && L.l && !(R && R.haelt), solved: lauscherAb(), ruhig: state.time - geloestT < 20 || amRaetsel() }); raven.update(dt, t, { active: act, area: areaNow, station: mode === 'focus' }); story.update(dt, t, { active: act, area: areaNow, zone });
  nature.update(dt, t, { zone, dawn, flash: sky.flash }); fx.update(dt, t, { zone, flash: sky.flash, dawn }); W.update(dt, { laeuft: act, regt: P.speed > 0.2 || Math.abs(yr) > 1e-4 }); fuehre(dt); S.update(dt, { lernt: story.lernt, frei: act || mode === 'focus' }); if (R && !state.flags.s_tasche && (R.tragen.hand || R.tragen.tasche.some(Boolean))) { state.flags.s_tasche = true; say('Kolk', 'Was du trägst, siehst du unten. Klick auf einen passenden Platz, dann legst du es ab.', 0, { vor: true }); }
  audio.update(dt, t, { camera, zone, area: areaNow, dawn, danger: shadows.nearest < 9 ? 1 - shadows.nearest / 9 : 0, fireDist: fire, player: P, mode });
  marken.update(dt, t, { geht: mode === 'play' && !cine.shots, an: licht.an, blau: ghost.level });
  if (!act || (R && R.haelt)) hover = null; else if ((frameNo++ & 1) === 0) hover = currentTarget();
  wahl.zeige(mode !== 'focus' || tippblick.grad > 0 ? null : mm.active ? mm.rahmen() : R && R.sitz.offen ? R.sitz.rahmen() : null); const zeigt = R && R.sitz.offen ? R.sitz.zeigt : hover; const leuchtet = R ? R.sitz.leuchtet : []; post.outline(leuchtet.length ? leuchtet : mm.active ? mm.highlight() : zeigt && zeigt.it.raum && R && R.umriss ? R.umriss(zeigt) : outlineTarget(zeigt && zeigt.obj)); post.set({ ghost: ghost.level * (am ? 0.4 : 1), hurt, dawn, focus: mode === 'focus' ? 1 : 0, danger: shadows.nearest < 5 ? 1 - shadows.nearest / 5 : 0, zone });
  S.tat(hover ? hover.label : ''); if (R && R.sitz.offen) renderer.domElement.style.cursor = R.sitz.hover ? (R.sitz.hover.it.zieh ? 'grab' : 'pointer') : 'default';
  post.render(dt, t); lupe.zeige(!I.finger || mode !== 'focus' || tippblick.an ? null : mm.active ? mm.finger() : R && R.sitz.offen ? R.sitz.finger() : null);
}
let shadowI = 0;
function rememberPos() { if (cine.shots) return; state.pos = { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), yaw: +camera.rotation.y.toFixed(3) }; const heim = mm.active ? mm.home.q : R && R.sitz.offen ? R.sitz.heim.q : null; if (heim) { const e = new THREE.Euler().setFromQuaternion(heim, 'YXZ'); state.pos.yaw = +e.y.toFixed(3); } }
// Automatische Auflösung: wird es zu langsam, sinkt die Pixeldichte in Stufen (und steigt später wieder). An der Station steht das Bild still und alles muss lesbar sein: Dort gilt mindestens ein Bildpunkt je Pixel
function dichte(p) { adapt.pr = p; renderer.setPixelRatio(p); post.composer.setPixelRatio(p); adapt.cool = 2; }
function autoRes(raw) { const steh = Math.min(devicePixelRatio, Q.station || Math.min(1, Q.pr)); if (am && !adapt.lauf && adapt.pr < steh) { adapt.lauf = adapt.pr; dichte(steh); } else if (!am && adapt.lauf) { dichte(adapt.lauf); adapt.lauf = 0; } if (raw > 0.2 || document.hidden) return; adapt.n++; adapt.sum += raw; if (adapt.sum < 1.2) return; const ms = 1000 * adapt.sum / adapt.n; adapt.n = 0; adapt.sum = 0; if (adapt.cool > 0) { adapt.cool--; return; }
  const max = Math.min(devicePixelRatio, am && Q.station || Q.pr), min = Math.min(max, am ? 1 : Q.min || 0.6); let p = adapt.pr; if (ms > 21) p = Math.max(min, p * 0.86); else if (ms < 17.4 && p < max && (adapt.good = (adapt.good || 0) + 1) > 6) { p = Math.min(max, p * 1.08); adapt.good = 0; }
  if (Q.name === 'tablet' && !am && ms > 40 && adapt.pr <= min + 0.01) { if (++adapt.zaeh === 4) adapt.starr = true; /* Schatten bleiben stehen */ else if (adapt.zaeh === 12) { keep('cryptocastle3d-quality', 'niedrig'); toast('Beim nächsten Start läuft das Spiel mit der Grafikstufe „Niedrig“ flüssiger.'); } } else if (ms < 34) adapt.zaeh = Math.min(adapt.zaeh, 0);
  if (Math.abs(p - adapt.pr) > 0.01) dichte(p); }
const lauscherAb = () => (state.frags.length ? [...state.solved, ...state.frags] : state.solved); // Lauscher erscheinen nach gelösten Schlössern, nie bloß weil etwas frei ist. Wer etwas angepackt hat, wird nicht angegriffen
const clock = new THREE.Clock(); let saveT = 0, manual = false;
function loop() { if (kontext.weg) return; requestAnimationFrame(loop); const raw = clock.getDelta(); if (manual) return; const dt = Math.min(raw, 0.05); autoRes(raw); /* vor dem Zeichnen: Eine neue Größe leert die Leinwand, sonst blitzt ein leeres Bild auf */ frame(dt, clock.elapsedTime); nachschub.takt(camera.position, dt); saveT += dt; if (saveT > 2 && mode !== 'menu') { saveT = 0; rememberPos(); save(); } }
progress('Der Mond geht auf …', 0.95); await breath(); P.eyePos(camera.position, 0);
if (Q.name === 'niedrig') scene.traverse(o => { const m = o.material; if (m && m.isShaderMaterial && m.toneMapped !== false && !m.fragmentShader.includes('colorspace_fragment')) { m.fragmentShader = m.fragmentShader.replace(/}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); m.needsUpdate = true; } }); // ohne Nachbearbeitung müssen eigene Shader selbst umrechnen
E.update(0, 0); const gepackt = packe(scene); await post.warm(k => progress('Der Mond geht auf …', 0.95 + 0.05 * k)); // alle Räume einmal zeichnen, sonst ruckelt es beim ersten Betreten
const nachschub = createNachschub(scene, renderer);
frame(0.016, 0, true); laeuft = true; if (state.flags.begun) save(); $('loading').remove(); messen.zeige({ renderer, stufe: Q.name, zone: () => strandAt(P.x, P.y, P.z) || zone }); if (R && R.hud && !R.hud.isConnected) $('zeile').append(R.hud); if (fertig() && !state.flags.ended) story.schluss(); loop();
for (const id of nachgeholt) story.onSolve(id); // Kolks Satz dazu kommt nach dem Laden
if (first) suggest(renderer).then(r => { keep('cryptocastle3d-quality', r.name); if (r.name !== Q.name) toast(r.text); });

// ------------------------------------------------------------ Testzugang (Konsole) für Lehrkräfte und Entwicklung
//  Auf diesem Rechner immer da, sonst erst nach dem Code für Lehrkräfte (api.oeffneLabor).
//  cc.solve('gate894')  Schloss öffnen · cc.goto(x, y, z, yaw, pitch) · cc.unlockArea('burghof'|'turm'|'gruft'|'hoehle') · cc.focus('well') · cc.auto('well') löst einen Apparat vorführend
let testT = 100;
// Zu Fuß über das Wegenetz: Schritt ('well'), Zettel ('zettel:caesar_sign'), Tür ('tuer:iron') oder [x, y, z]. Läuft sofort durch, mit Kollision wie im Spiel, ohne Türen zu öffnen.
// → { ok, wo: [x, y, z], meter, grund? }     grund: 'kein Weg' | 'hängt'
function geh(ziel) {
  const s = typeof ziel === 'string' ? B.steps.find(x => x.done.includes(ziel)) : null, T = Array.isArray(ziel) ? ziel : s ? s.target : F.finde(ziel)?.p, wo = () => [P.x, P.y, P.z].map(v => +v.toFixed(2)); if (!T) return { ok: false, wo: wo(), meter: 0, grund: 'unbekannt' };
  const L = wege.weg(P, T); if (!L) return { ok: false, wo: wo(), meter: 0, grund: 'kein Weg', tuer: wege.bisTuer(P, T)?.tuer ?? null }; let m = 0; P.lass(); P.vx = P.vz = 0;
  for (const p of L) { let still = 0, d = Math.hypot(p[0] - P.x, p[2] - P.z); for (let i = 0; i < 1500 && d > 0.22; i++) { const x = P.x, z = P.z; camera.rotation.set(0, Math.atan2(P.x - p[0], P.z - p[2]), 0); P.update(1 / 60, { KeyW: true }, true); m += Math.hypot(P.x - x, P.z - z); const n = Math.hypot(p[0] - P.x, p[2] - P.z); still = n > d - 0.004 ? still + 1 : 0; d = n; if (still > 60) return { ok: false, wo: wo(), meter: +m.toFixed(1), grund: 'hängt', bei: p }; } }
  const st = s && (R?.items.get(ziel)?.root || mm.items.get(ziel)?.mech.group), A = st && Math.hypot(T[0] - P.x, T[2] - P.z) < 1 ? st.getWorldPosition(new THREE.Vector3()).toArray() : T; if (A !== T) A[1] = Math.max(A[1], P.y + 1.1); /* am Standplatz: Blick zum Apparat */
  const y = Math.min(A[1], P.y + 1.6), e = Math.atan2(y - P.y - P.eye, Math.hypot(A[0] - P.x, A[2] - P.z)); P.vx = P.vz = 0; camera.rotation.set(e, Math.atan2(P.x - A[0], P.z - A[2]), 0); return { ok: true, wo: wo(), meter: +m.toFixed(1) };
}
// Tippfeld einer Station sofort zeigen (stufe 1 oder 2, art 'frei' oder 'siegel'), mit blauem Licht und ohne Wartezeit. leuchtMass misst danach im aktuellen Bild: { feld: [{ stufe, px (Höhe eines Buchstabens), imBild, davor (Name dessen, was es verdeckt) }] }
function leucht(id, stufe = 1, art = 'frei') {
  const s = B.steps.find(x => x.done.includes(id)), l = s && (s === F.schritt && (F.teil.leucht || F.phase.leucht) || F.plan(s).flatMap(p => [...p.teile.map(t => t.leucht), p.leucht]).find(Boolean)); if (!l) return 'ohne leucht'; const g = l.an === 'welt' ? null : stationNetz(id); if (l.an !== 'welt' && !g) return 'Station steht nicht';
  ghost.fest = true; if (feldId === id) { feldId = ''; feldL = null; } vorab.add(id); ghost.felder(id, l, g); ghost.tipp(id, stufe, art, 150); licht.an = true; licht.rest = 1e9; ghost.an(true); return 'ok';
}
function leuchtMass(id) {
  const v = new THREE.Vector3(), ray = new THREE.Raycaster(); ray.camera = camera; camera.updateMatrixWorld(); return { feld: ghost.feldVon(id).filter(i => i.was).map(i => { const m = i.mesh; m.updateWorldMatrix(true, false); const auf = (x, y) => v.set(x, y, 0).applyMatrix4(m.matrixWorld).clone(), S = p => { const q = p.clone().project(camera); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight, q.z]; }, a = S(auf(0, 0.5)), b = S(auf(0, -0.5)), ecken = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => S(auf(x, y))); const davor = new Set();
    for (const [x, y] of [[0, 0], [-0.42, 0.4], [0.42, 0.4], [-0.42, -0.4], [0.42, -0.4], [0, -0.35]]) { const p = auf(x, y), d = p.distanceTo(camera.position); ray.set(camera.position, p.sub(camera.position).normalize()); ray.far = d - 0.05; for (const t of ray.intersectObjects(scene.children, true)) { const o = t.object, mt = Array.isArray(o.material) ? o.material[0] : o.material; if (!mt || mt.visible === false || mt.isShaderMaterial || o.isSprite || o.isPoints || !visibleChain(o)) continue; let n = o; while (n && !n.name) n = n.parent; davor.add(n?.name || o.type); break; } }
    return { stufe: i.stufe, px: +(Math.hypot(a[0] - b[0], a[1] - b[1]) * 56 / 320 * 0.62).toFixed(1), imBild: ecken.every(q => q[2] < 1 && q[0] >= 0 && q[0] <= innerWidth && q[1] >= 0 && q[1] <= innerHeight), davor: [...davor] }; }) };
}
const cc = { gepackt, nachschub, tippblick, wege, umgesetzt, geh, leucht, leuchtMass, F, S, Z, N, W, B, R, L, dran, plan: () => B.steps.map(s => ({ id: s.id, done: s.done, target: s.target, name: s.name })), player: P, camera, E, state, api, solve, scene, renderer, mm, ghost, shadows, raven, story, cine, audio, post, fx, nature, THREE, lights, sky, view,
  info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, pr: renderer.getPixelRatio() }),
  goto: (x, y, z, yaw = 0, pitch = 0) => { P.x = x; P.y = y; P.z = z; P.vx = P.vz = P.vy = 0; P.resetNear(); P.settle(0, true); camera.rotation.set(pitch, yaw, 0); P.eyePos(camera.position, 0); E.update(5, testT); testT += 0.37; for (let i = 0; i < 12; i++) lights.update(camera.position, 0.4); ntX = 1e9; frameNo = 0; E.shadowDirty = 1; frame(0.016, testT, true); hover = currentTarget(); },
  target: () => currentTarget()?.label ?? null, use: () => { hover = currentTarget(); useTarget(); return mode; }, mode: () => mode, focus: id => openLock(id), blur: () => verlasse(), autoFocus: id => mm.items.get(id),
  auto: async id => { cine.skip(); if (!$('modal').hidden) closeModal(); const it = mm.items.get(id); if (!it && R && R.has(id)) { if (F.zustand(id) === 'wartet') R.setWartet(id, false, true); await R.testSolve(id); return 'ok'; } if (!it) return 'fehlt'; if (it.wartet) mm.setWartet(it.lock, false, true); await it.mech.testSolve(); return 'ok'; },
  walkTo: (x, z) => { for (let i = 0; i < 6000; i++) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d < 0.05) break; const s = Math.min(0.1, d); P.x += (dx / d) * s; P.resolve(); P.z += (dz / d) * s; P.resolve(); P.settle(0.02); } return [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2)]; },
  setBright, play: () => { testPlay = imSpiel = true; state.flags.begun = true; if (!state.flags.tutDone) W.beenden(); $('modal').hidden = true; lockPointer(); return mode; }, hideUI: () => { $('start').hidden = true; $('hud').hidden = false; }, closeModal, takeHint: hilfe, quest: () => { const k = F.karte(); return [k.ort + (k.nr ? ` Aufgabe ${k.nr} von ${k.von}` : k.frei ? ' freiwillig' : ''), k.satz, ...k.teile.map(x => ({ fertig: '✓ ', jetzt: '▸ ' }[x.zustand] || '· ') + x.text + (x.zahl ? ` ${x.zahl[0]} von ${x.zahl[1]}` : '')), ...(k.tipps || [])].join('\n'); },
  addTime: s => { if (F.lage) F.update(s); }, ziele: () => { const l = new Map(); for (const o of [...E.interactables, ...(R ? R.targets : [])]) { const it = o.userData.interact; if (!it || !visibleChain(o) || !darfZiel(it) || !nah(o, camera.position)) continue; const x = typeof it.label === 'function' ? it.label({ object: o, point: o.getWorldPosition(new THREE.Vector3()), instanceId: 0 }) : it.label; if (x) l.set(x, (l.get(x) || 0) + 1); } return [...l]; }, // Beschriftungen im Umkreis von 7 m
  unlockArea: a => (QUESTS[a]?.steps || []).forEach(st => st.done.forEach(d => { if (!d.startsWith('frag:')) solve(d); else if (!state.frags.includes(d.slice(5))) { state.frags.push(d.slice(5)); (fragHandlers[d.slice(5)] || []).forEach(f => f()); F.start(); save(); } })),
  ghostOn: v => { licht.an = !!v; licht.rest = 1e9; ghost.an(licht.an); }, licht, marken, orte, hTut, manual: v => { manual = v; }, step: (n = 1, dt = 0.016) => { for (let i = 0; i < n; i++) { testT += dt; frame(dt, testT); } },
  gpu: (n = 40) => { const gl = renderer.getContext(), px = new Uint8Array(4); manual = true; const f = () => { testT += 0.016; frame(0.016, testT); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; for (let i = 0; i < 5; i++) f(); const t0 = performance.now(); for (let i = 0; i < n; i++) f(); const ms = (performance.now() - t0) / n; manual = false; return +ms.toFixed(2); } };
api.oeffneLabor = () => (window.cc = cc); if (L.hier) window.cc = cc;
