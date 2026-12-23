// Alle Aufgaben eines Bereichs zu Fuß: Die Figur geht über das Wegenetz (src/game/wege.js) mit Kollision von Station zu Station, löst sie über testSolve und geht weiter.
// Zugebaute Türen, Möbel im Weg und eine falsche Raumfolge fallen nur so auf. Auch die Zettel und Dinge der Teilschritte müssen zu Fuß erreichbar sein.
//   node cc.mjs packages/crypto-castle/pruefen/laufkette.mjs --url 'http://localhost:PORT/?k=…' --out ordner --q niedrig --limit 900
//   AB=5 BIS=9  nur die Schritte 5 bis 9 (davor wird gelöst und an den fünften gesprungen)     KANTEN=1  geht zuerst jede Kante des Netzes in beide Richtungen ab (alle Türen offen), dann Schluss
// Dabei wird gemessen, wie nah ein bewegtes Türblatt der Kamera kommt: Unter 0,5 m schwingt die Tür in die Figur (dir umdrehen oder heben).
//   SCHNELL=1   löst sofort statt über testSolve
const E = process.env, AB = +E.AB || 1, BIS = +E.BIS || 999;
export default async p => {
  await p.reset(); await p.eval('cc.play(); cc.cine.skip()'); const js = async t => JSON.parse(await p.eval(`JSON.stringify(${t})`)), t0 = Date.now(); let schlecht = 0; const klage = (...a) => { schlecht++; console.log('SCHLECHT', ...a); };
  for (const f of await js('cc.wege.fehler')) klage('Netz', f.id, JSON.stringify(f.punkt), f.grund);
  if (E.KANTEN) {
    await p.eval("for (const s of cc.plan()) for (const d of s.done) if (!d.startsWith('frag:')) cc.solve(d)"); await p.wait(6500); await p.eval('cc.cine.skip(); for (const id in cc.E.doors) cc.E.openDoor(id, true)'); await p.wait(600); // auch die Türen, die heute nicht gewählt sind
    const L = await js("cc.wege.kanten.flatMap(k => [[k.a, k.b], [k.b, k.a]].filter(([a, b]) => !cc.wege.gerade(a, b, 0.12)).map(([a, b]) => [k.id, a, b]))"); for (const [id, a, b] of L) klage('Kante', id, JSON.stringify(a), 'nach', JSON.stringify(b));
    console.log('KANTEN', await p.eval('cc.wege.kanten.length'), 'schlecht', schlecht); return;
  }
  await p.eval(`(() => { const alt = {}, v = new cc.THREE.Vector3(), b = new cc.THREE.Box3(); window.tuerNah = {}; const f = () => { for (const [id, d] of Object.entries(cc.E.doors)) { const k = [d.pivot.rotation.y, d.parts.position.x, d.parts.position.y, d.parts.position.z].map(q => q.toFixed(3)).join(); if (alt[id] !== undefined && alt[id] !== k && d.parts.visible) { d.pivot.updateMatrixWorld(true); d.parts.traverse(m => { if (!m.isMesh) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); tuerNah[id] = Math.min(tuerNah[id] ?? 99, b.copy(m.geometry.boundingBox).distanceToPoint(m.worldToLocal(v.copy(cc.camera.position)))); }); } alt[id] = k; } requestAnimationFrame(f); }; f(); })()`);
  const plan = await js('cc.plan()'); let n = 0, meter = 0;
  for (const s of plan) for (const d of [].concat(s.done)) {
    n++; if (n > BIS) break; const frag = d.startsWith('frag:'), geloest = () => p.eval(frag ? `cc.state.frags.includes('${d.slice(5)}')` : `cc.api.isSolved('${d}')`), nimm = `(()=>{ const f = '${d.slice(5)}', m = cc.B.fehlt(f, cc.api.isSolved); if (m.length) return 'fehlt ' + m; cc.api.pickup(f, { eule: 'owl_frag', tribar: 'tribar_frag', mond: 'moon_frag' }[f]); return 'ok'; })()`;
    await p.eval("cc.cine.skip(); document.getElementById('modal').hidden || cc.closeModal(); cc.play()");
    if (n < AB) { await p.eval(frag ? nimm : `cc.solve('${d}')`); await p.wait(60); if (n === AB - 1) { await p.wait(3500); const t = s.target; await p.eval(`cc.cine.skip(); (()=>{ const W = cc.wege, T = [${t}]; for (const r of [1.2, 1.8, 2.6]) for (let k = 0; k < 16; k++) { const x = T[0] + Math.sin(k * Math.PI / 8) * r, z = T[2] + Math.cos(k * Math.PI / 8) * r, h = W.steht(x, T[1] - 1.4, z); if (h !== null) { cc.goto(x, h, z); return; } } })()`); } continue; }
    if (await geloest()) { console.log('ok      ', String(s.id).padEnd(4), d.padEnd(11), 'schon gelöst'); continue; }
    const g = frag ? await js(`cc.geh([${s.target}])`) : await js(`cc.geh('${d}')`); meter += g.meter; if (!g.ok) { klage(String(s.id).padEnd(4), d.padEnd(11), 'Weg:', g.grund, 'steht bei', g.wo.join(' '), g.bei ? 'vor ' + g.bei.join(' ') : '', g.tuer ? 'Tür ' + g.tuer : ''); await p.eval(`cc.goto(${s.target[0]}, ${s.target[1]}, ${s.target[2]}, 0, 0)`); }
    // Teilschritte: jedes Ziel (Zettel, Ding, Tür) muss von hier aus erreichbar sein
    for (const [t, weg] of await js(`(cc.F.plan(cc.F.schrittZu('${d}') || { done: ['-'], teile: [] }) || []).flatMap(ph => ph.teile).filter(t => typeof t.ziel === 'string').map(t => { const z = cc.F.finde(t.ziel, '${d}'); return [t.id + ' ' + t.ziel, z ? cc.F.erreichbar(cc.player, z.p) : 'fehlt']; })`)) if (weg !== true) klage(String(s.id).padEnd(4), d.padEnd(11), 'Teilschritt', t, weg === false ? 'nicht erreichbar' : 'Ziel fehlt');
    const r = frag ? await p.eval(nimm) : E.SCHNELL ? await p.eval(`cc.solve('${d}'), 'ok'`) : await p.eval(`Promise.race([cc.auto('${d}'), new Promise(r => setTimeout(() => r('zu langsam'), 45000))]).catch(e => 'FEHLER ' + e.stack)`);
    let ok = false; for (let i = 0; i < 60 && !ok; i++) { await p.wait(150); ok = await geloest(); } if (!ok) { klage(String(s.id).padEnd(4), d.padEnd(11), 'nicht gelöst:', r); await p.eval(`cc.solve('${d}')`).catch(() => {}); } else if (g.ok) console.log('ok      ', String(s.id).padEnd(4), d.padEnd(11), g.meter + ' m');
    await p.wait(1900); // bis die Tür offen ist
  }
  for (const [id, d] of Object.entries(await js('tuerNah'))) if (d < 0.5) klage('Tür', id, 'kommt der Figur auf', d.toFixed(2), 'm nahe');
  const err = p.errors(); if (err.length) klage('Konsole', JSON.stringify(err).slice(0, 600)); console.log('ENDE', schlecht, 'schlecht', Math.round(meter) + ' m', Math.round((Date.now() - t0) / 1000) + ' s');
};
