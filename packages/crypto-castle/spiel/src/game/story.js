// Erzählung: Vorspann, Kolks Kommentare, Wappenfeuer, Kapitelkarte, Rollentausch und Abspann. Die Einweisung steht in einweisung.js.
// createStory({ say, cine, api, raven, audio, state, save, player, camera, scene, E, fx, openCard, Q, B }) -> { schluss() (Kapitel oder Finale geschafft), intro(), onArea(name|null), onSolve(id), onFrag(name), onFocus(id), ending(), update(dt, t, { active, area, zone }) }
// Jede Zeile fällt höchstens einmal (gemerkt in state.flags). Kolk ist trocken, aber nie herablassend.
import * as THREE from 'three';
import { KAPITEL } from '../chapters.js';
import { wusstest } from './geschichten.js';

// Was man am Schloss gerade gelernt hat, je ein bis zwei Sätze
export const LEARNED = {
  chest2: 'Geheimzeichen sehen wild aus. Trotzdem steht jedes Zeichen immer für denselben Buchstaben.',
  chest517: 'Vigenère: derselbe Buchstabe, je nach Stelle anders verschlüsselt. Einfaches Zählen hilft da nicht mehr.',
  iron: 'Zwei Zeichen reichen für jede Zahl. Man braucht nur mehr Stellen.',
  wood123: 'Sieben Feuer, sieben Bit. Damit kommt man von 0 bis 127.',
  tz: 'Eine Hexadezimalziffer ersetzt genau vier Bit. Deshalb rechnen Informatiker freiwillig mit sechzehn Ziffern.',
  delta: 'Dezimal, dual, hexadezimal: Die Zahl bleibt dieselbe, nur die Schreibweise wechselt.',
  p1: 'Caesar kann auch Ziffern. Sicherer wird er davon nicht.',
  p2: '1529 braucht dual elf Stellen. Dezimal sind es vier, dafür kann man es nicht mit Feuern schreiben.',
  chestA: 'Ein Bild aus Nullen und Einsen. Ob Bits ein Bild, eine Zahl oder ein Text sind, legt erst der Code fest.',
  strich: 'Der Scanner an der Kasse macht genau das. Nur beschwert er sich lauter, wenn die Prüfziffer nicht passt.',
  pruefrad: 'EAN und ISBN. Beide finden jede einzelne falsche Ziffer. Zahlendreher findet nur die ISBN immer.',
  gutachten: 'Geheim sein muss nur der Schlüssel, nie das Verfahren. Das hat Kerckhoffs 1883 aufgeschrieben, und es stimmt noch.',
  kahn: 'Berts Antwort kam in deinem Schloss. Öffnen konntest nur du, transportiert hat sie Emil.',
  ketten: 'Jede Kette hatte eine andere Schwäche. Man muss nur die richtige Frage stellen.',
};
const AREAS = {
  burghof: 'Der Burghof. Hier geht es um Geheimschriften, bei denen beide denselben Schlüssel haben.',
  turm: 'Der Burgturm. Hier werden Zahlen, Buchstaben und Bilder zu Nullen und Einsen.',
  gruft: 'Die Gruft. Hier hat jeder zwei Schlüssel: einen öffentlichen und einen privaten.',
};
const CREST = { eule: { name: 'Eule', color: 0xff3a22, at: [-2.9, 1.7] }, tribar: { name: 'Tribar', color: 0x35ff52, at: [2.9, 1.7] }, mond: { name: 'Mond', color: 0x3f7dff, at: [0, -3.3] } };
const MIX = { 'eule,tribar': 'Rot und Grün. Wo sich beide treffen, wird es gelb. Additive Farbmischung, nur ohne Bildschirm.', 'eule,mond': 'Rot und Blau. Dazwischen wird es magenta, additive Farbmischung ohne Bildschirm.', 'mond,tribar': 'Grün und Blau. Dazwischen wird es cyan, additive Farbmischung ohne Bildschirm.' };

export function createStory({ say, cine, api, raven, audio, state, save, player: P, camera, scene, E, fx, openCard, Q, B }) {
  const W = B.wappen.length, ZAHL = ['', 'ein', 'zwei', 'drei'][W], WAPPEN = W === 1 ? 'Ein Wappen' : `${W === 2 ? 'Zwei' : 'Drei'} Wappen`, ORT = { cod: 'geradeaus der Turm', sym: 'links der Burghof', asy: 'rechts die Gruft' }, F0 = !B.w.f, OFFEN = B.spiel.length, NUR = !OFFEN; // OFFEN: Wappen, die heute noch zu holen sind; NUR: alle geschenkt, es geht gleich in die Höhle
  const F = state.flags, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, queue = [], danach = []; let nachtrag = 0, end = 0, busy = false, last = -99, now = 0;
  const kolk = (text, dur, o) => say('Kolk', text, dur, o), once = (k, text, wait = 0.6) => { if (F['s_' + k]) return false; F['s_' + k] = true; queue.push({ text, wait }); return true; };
  const offenes = () => B.steps.filter(s => s.frei && !s.done.every(d => api.isSolved(d) || d.startsWith('frag:'))); // Freiwilliges, das heute noch wartet
  const talking = () => document.getElementById('subs')?.className === 'show';

  // ---- Wappenfeuer: drei Schalen am Wegweiser, sie brennen erst mit dem Wappen
  const fires = {}; for (const [k, c] of Object.entries(CREST).filter(([k]) => B.wappen.includes(k))) { const [x, z] = c.at; E.model('bl_brazier', { x, y: 0.03, z }); E.colliderC(x, z, 0.45, 0, 1.3); const owner = new THREE.Group(); owner.position.set(x, 1.45, z); owner.visible = false; scene.add(owner);
    const l = E.light({ position: new THREE.Vector3(x, 1.95, z), color: new THREE.Color(c.color), intensity: 0, distance: 15, decay: 1.3, owner }), m = new THREE.Object3D(); owner.add(m); fires[k] = { owner, l, f: { m, l, i: 0, p: x * 3, x, y: 1.32, z, s: 1.25, on: false, owner, color: c.color } }; E.flames.push(fires[k].f); }
  const burn = k => { const f = fires[k]; if (f) { f.owner.visible = true; f.f.i = 24; f.f.on = true; f.l.intensity = 24; } }; state.frags.forEach(burn);

  const KAMMERN = [[43, 53.4, 'mitm'], [54.6, 67.4, 'cert'], [68.6, 81.4, 'sig']], offen = i => B.steps.some(s => s.done.includes(KAMMERN[i][2])); // Kammern unter der Gruft und das Schloss, das sie heute verlangen

  // ---- Abspann
  // Nur, was wirklich gelöst wurde: Jeder Satzteil hängt an seiner Station (module.kann in chapters.js)
  const und = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l.at(-1) : l[0]), kann = o => o.split('|').some(d => state.solved.includes(d));
  const gelernt = () => { const l = B.spiel.flatMap(k => B.w[k].map(m => KAPITEL[k].module[m].kann.filter(([o]) => kann(o)).map(([, s]) => s))).filter(t => t.length).map(t => (t.some(s => / und |, /.test(s)) ? t.join('; ') : und(t)) + '.'); return !l.length ? '' : `<h3>Das kannst du jetzt</h3><ul class="kann${l.length > 8 ? ' drei' : l.length > 4 ? ' zwei' : ''}">${l.map(x => `<li>${x}</li>`).join('')}</ul>`; };
  const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} Std. ${m} Min.` : `${m} Min.`; };
  function card() { const kannst = gelernt(), O = offenes(), g = !kannst.includes('drei') && wusstest(F0 ? B.kap.find(k => KAPITEL[k].wappen === state.frags.at(-1)) : 'f', B.w);
    openCard({ title: F0 ? (W === 1 ? `Geschafft: ${KAPITEL[B.kap[0]].name}` : 'Geschafft: alle Wappen') : 'Die Nacht ist vorbei', cls: 'finale' + (kannst.includes('drei') ? ' breit' : ''), html: `<p>${F0 ? '' : 'Der Schatz ist gefunden: '}${F0 ? WAPPEN : ZAHL + ' Wappen'}, ${state.solved.length === 1 ? 'ein geöffnetes Schloss und das Wissen, warum es aufgegangen ist' : `${state.solved.length} geöffnete Schlösser und das Wissen, warum sie aufgegangen sind`}. ${F.mitCode ? 'Spielzeit seit dem Laden' : 'Spielzeit'}: ${clock(state.time)}</p>${kannst}${g ? `<h3>Wusstest du? ${g[0]}</h3><p>${g[1]}</p>` : ''}${O.length ? `<p class="nochoffen"><b>Noch offen:</b> ${und(O.map(s => s.name))}. Du kannst gleich weiterspielen.</p>` : ''}`, knoepfe: O.length ? [['Weiterspielen', 'zu'], ['Zurück zu Merici', 'merici']] : [['Zurück zu Merici', 'merici'], ['Umsehen', 'zu']] }, () => { F.ended = true; F.wach = O.length > 0; save(); kolk(O.length ? `Es ist hell, aber eins ist noch offen: ${und(O.map(s => s.name))}. Mit <kbd>H</kbd> zeige ich dir den Weg.` : 'Es ist hell. Ich gehe schlafen. Du solltest das auch tun.'); }); }
  // Nach jedem Wappen: eine wahre Geschichte
  function kapitelkarte(f) { const k = B.kap.find(k => KAPITEL[k].wappen === f), g = wusstest(k, B.w); openCard({ title: `Kapitel geschafft: ${KAPITEL[k].name}`, cls: 'kapitelkarte', html: `${g ? `<h3>Wusstest du? ${g[0]}</h3><p>${g[1]}</p>` : ''}`, knoepfe: [['Weiter', 'zu']] }, () => { busy = false; }); }
  function ending() { if (busy) return; busy = true; audio.mood && audio.mood('morgen'); const s = (from, to, look, lookTo, dur, who, text) => ({ from, to: calm ? from : to, look, lookTo: calm ? look : lookTo, dur, who, text });
    cine.play([...(F0 ? [] : [s([-95.2, 2.0, 60], [-95.4, 2.2, 66.5], [-92, 3, 90], [-84, 6, 100], 4, '', 'Draußen wird es hell.')]), s([-34, 13, 84], [-22, 17, 76], [-6, 9, 0], [0, 10, -12], 4, 'Kolk', F0 ? (W === 1 ? 'Dein Wappen brennt in der Vorburg, und draußen wird es hell.' : 'Alle Feuer brennen, und draußen wird es hell.') : `${WAPPEN}, ein Schatz und niemand, der mitgelesen hat.`), s([44, 9, 58], [30, 21, 74], [2, 9, -10], [0, 17, -34], 4, 'Kolk', 'Gut gemacht. Das sage ich nicht oft, es ist ja meistens keiner da.')], () => { busy = false; card(); }); }

  const S = {
    nachFazit(f) { S.lernt ? danach.push(f) : f(); }, // erst der Satz zum gelösten Rätsel, dann der neue Auftrag
    fires, queue, get lernt() { return queue.some(q => q.learned); }, // ein Lernsatz steht noch aus
    ending, card, schluss() { if (!F.ended && !end) end = 0.001; },
    // Vorspann: eine Fahrt vom Himmel bis zu den eigenen Augen, höchstens 5 s. Jeder Klick überspringt sie
    intro(danach) { const y = P.y + P.eye; busy = true; cine.play([{ from: [15, 11, 58], to: calm ? [15, 11, 58] : [P.x, y, P.z], look: [-3, 7.5, 0], lookTo: calm ? [-3, 7.5, 0] : [P.x, y, P.z - 12], dur: 4.8, who: 'Kolk', text: F0 ? `${WAPPEN}, eine Nacht, eine Burg voller Codes. Ich bin Kolk und helfe dir.` : NUR ? 'Der Schatz liegt in der Höhle, hinter vielen Codes. Ich bin Kolk und helfe dir.' : `${WAPPEN}, ein Schatz, eine Burg voller Codes. Ich bin Kolk und helfe dir.` }], () => { busy = false; F.introDone = true; save(); camera.rotation.set(0, 0, 0); danach && danach(); }); },
    onArea(a) { if (!a || !F.begun || !F.tutDone) return; if (a === 'hoehle') { const n = state.frags.length; if (F0) { once('hoehle_zu', 'Die Höhle bleibt heute zu. Die Aussicht am Weg war trotzdem hübsch.', 1.2); return; }
      once(n < W ? 'hoehle0' : 'hoehle', n < W ? (W === 1 ? 'Ein Portal ist noch zu, und es will dein Wappen sehen. Das liegt noch in der Burg.' : `${W === 2 ? 'Zwei' : 'Drei'} Portale sind noch zu, und jedes will ein Wappen sehen. Du hast ${['keins', 'eins', 'zwei'][n]}. Die Aussicht am Weg war trotzdem hübsch.`) : W === 1 ? 'Ein Portal, ein Wappen. Dahinter liegt, wofür die Boten geritten sind.' : `${W === 2 ? 'Zwei' : 'Drei'} Portale, ${ZAHL} Wappen. Dahinter liegt, wofür die Boten geritten sind.`, 1.2); } else if (!B.quests[a]) { if (!B.geschenkt.length || !B.kap.some(k => KAPITEL[k].area === a)) once(a + '_zu', 'Hier ist heute nichts zu tun. Mit <kbd>H</kbd> zeige ich dir, wo es weitergeht.', 1.2); } else if (AREAS[a]) once(a, AREAS[a], 1.2); },
    onSolve(id) { for (let i = queue.length - 1; i >= 0; i--) if (queue[i].learned) queue.splice(i, 1); /* nur der jüngste Kommentar zählt */ const satz = LEARNED[id]; if (satz && once('l_' + id, satz, id === 'treasure' ? 0.2 : 3)) { const q = queue.pop(); q.learned = true; queue.unshift(q); } /* erst antwortet die Burg, dann kommt der Lernsatz vor allem anderen */ if (F.ended && F.wach && !offenes().length) { F.wach = false; nachtrag = 1; } },
    onFrag(k) { const c = CREST[k]; if (!c) return; const n = state.frags.length, [x, z] = c.at, [cx, cz] = k === 'mond' ? [3.1, -3.7] : k === 'eule' ? [-3.6, 0.6] : [3.4, 4.2]; burn(k); busy = true; const from = [x + cx, 2.5, z + cz], to = calm ? from : [x + cx * 0.78, 2.1, z + cz * 0.8]; E.shadowDirty = 2; fx.burst('fire', new THREE.Vector3(x, 1.5, z)); audio.play('fire', { pos: new THREE.Vector3(x, 1.5, z) });
      cine.play([{ from, to, look: [x, 1.5, z], lookTo: [x, 1.7, z], dur: 3.8, who: 'Kolk', text: `Das Wappen der ${k === 'eule' ? 'Eule' : k === 'mond' ? 'Mondsichel' : 'unmöglichen Balken'}. In der Vorburg brennt jetzt ein Feuer dafür.` }], () => { busy = false; const pair = [...state.frags].sort().join(','); if (n === 2 && MIX[pair]) once('mix2', MIX[pair]); if (n === 3) once('mix3', 'Rot, Grün und Blau. Zusammen fast weiß.'); if (!end) kapitelkarte(k); /* sonst folgt gleich das Abschlussfenster */ if (n === W && !F0) once('weg', `${W === 1 ? 'Mehr brauchst du heute nicht' : 'Das war das letzte'}. Der Weg zur Höhle führt vor dem Tor nach Westen, die Klippe entlang.`); if (n < W || !F0) once('swap' + n, ['Zu zweit unterwegs? Dann tauscht jetzt: Eine Person steuert, die andere rechnet im Heft.', 'Wieder ein Wappen, wieder tauschen: Wer eben gesteuert hat, nimmt jetzt das Heft.', 'Letzter Tausch vor der Höhle: Wer gerechnet hat, darf jetzt steuern.'][n === W ? 2 : Math.min(1, n - 1)], 1.2); save(); }); },
    update(dt, t, { active }) {
      if (active && P.y < -4 && B.w.asy) { const i = KAMMERN.findIndex(([a, b]) => P.x > a && P.x < b); if (i >= 0 && !offen(i)) once('kammer_zu', KAMMERN.some((_, j) => j > i && offen(j)) ? 'In dieser Kammer ist heute nichts zu tun. Geh weiter in die nächste.' : 'In diesen Kammern ist heute nichts zu tun. Geh durch bis zur Krypta.', 0.4); }
      now += dt;
      if (end) { if (active) end += dt; if (end > 2.4 && active && !busy && !queue.length && (end > 14 || !talking())) { end = 0; ending(); } }
      if (nachtrag && active && !busy && !queue.length && !talking() && (nachtrag += dt) > 3) { nachtrag = 0; card(); }
      if (queue.length && !cine.shots && !busy && (active || queue[0].wait > 0)) { const q = queue[0]; if (active) q.wait -= dt; if (q.wait <= 0 && now - last > 0.4) { queue.shift(); last = now; kolk(q.text, 0, { vor: !!q.learned }); if (!S.lernt) danach.splice(0).forEach(f => f()); } }
    },
  };
  return S;
}
