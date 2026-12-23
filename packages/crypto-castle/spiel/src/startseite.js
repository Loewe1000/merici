// Was vor dem Spiel im Vorspann steht. Die Auswahl der Kapitel trifft Merici (?konto=…), eine eigene Startseite gibt es hier nicht.
//   heute(el, B, hat)        Kapitel von heute mit Fortschritt
//   modus(el, neu, tu)       „Ich lerne das neu“ oder „Ich übe“: zwei Knöpfe, neu ist true, false oder null (von Kapitel zu Kapitel verschieden); tu(neu) beim Umschalten
//   plan(w, { blatt, n })    Spielplan mit denselben Namen und Minuten wie im Spiel
import { KAPITEL, VORLAGEN, FOLGE, wahlCode, baue, zeitText } from './chapters.js';
import { drawShield } from './content.js';
import { SCHRITTE_RAUM } from './inhalt/index.js';
export const schilde = el => el.querySelectorAll('canvas[data-w]').forEach(c => drawShield(c.getContext('2d'), c.width, c.height, c.dataset.w, c.dataset.an !== '0'));
export const schild = (k, an = true) => `<canvas width="72" height="82" data-w="${KAPITEL[k].wappen}" data-an="${an ? 1 : 0}" aria-hidden="true"></canvas>`;
export const plan = (w, { blatt = 'druck', n } = {}) => baue(w, { schritte: SCHRITTE_RAUM, blatt, n }); // dieselbe Quelle für Namen und Minuten wie main.js
export const wahlName = w => { const v = VORLAGEN.find(v => v.code === wahlCode(w)); return v ? v.name : FOLGE.filter(k => w[k].length).map(k => KAPITEL[k].name).join(' + '); };

// ------------------------------------------------------------ Kapitel von heute
export function heute(el, B, hat) {
  const gez = B.spiel.map(k => { const q = B.quests[KAPITEL[k].area].steps.filter(s => !s.frei); return [k, KAPITEL[k].name, KAPITEL[k].ort, q.filter(s => s.done.every(hat)).length, q.length]; }), f = B.quests.hoehle, n = B.spiel.length;
  el.innerHTML = `<p class="auftrag">${B.spiel.length ? `Heute: ${n === 1 ? 'ein Wappen' : `${['', '', 'zwei', 'drei'][n]} Wappen`}${B.w.f ? ' und ein Schatz' : ''}, ` : 'Heute: das Finale, '}${zeitText(B.min)} Spielzeit.</p><ul>${gez.map(([k, name, ort, a, z]) => `<li class="${a === z ? 'ok' : ''}">${schild(k, hat('frag:' + KAPITEL[k].wappen))}<b>${name}</b><span>${ort}</span><i>${a}/${z}</i></li>`).join('')}${f ? `<li class="${f.steps.every(s => s.done.every(hat)) ? 'ok' : ''}"><em></em><b>Finale</b><span>Höhle im Burgfelsen</span><i>${f.steps.filter(s => s.done.every(hat)).length}/${f.steps.length}</i></li>` : ''}</ul>`; schilde(el);
}

// ------------------------------------------------------------ neu lernen oder üben
export function modus(el, neu, tu, min = {}) {
  el.className = 'modus'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Neu lernen oder üben');
  el.innerHTML = [[true, 'Ich lerne das neu', 'Mit Erklärungen und Beispielen'], [false, 'Ich übe', 'Ich kenne das schon']].map(([v, t, klein]) => `<button type="button" data-v="${v}" aria-pressed="${v === neu}">${t}<small>${klein}${min[v] ? `, ${zeitText(min[v])}` : ''}</small></button>`).join('');
  el.querySelectorAll('button').forEach(b => (b.onclick = () => { const v = b.dataset.v === 'true'; if (v !== neu) tu(v); }));
}
export const nurNeu = (neue, kap) => (kap.every(k => neue.has(k)) ? true : kap.some(k => neue.has(k)) ? null : false);
