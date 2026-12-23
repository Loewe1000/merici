// Notizbuch und Lesemodus.
//   const N = createBuch({ B, F, S, DOCS, RELATED, LEARNED, orte, wege, P, blick() → Gier, url(id), leinwand(id), state, save, kennt(id), dran(id), nachschlagen(id), offen(id), geloest(id), bereich(x, y, z), kapitelZu(bereich) → true, wenn heute nicht gespielt, werkzeuge(), stelle(el, werkzeug), fenster(bau, klasse), zu(), klang(name), sichern(), danachOffen(fn) })
//   N.oeffne(reiter)   'auftrag' | 'zettel' | 'nach', ohne Angabe: zuletzt offene Seite          N.lies(id, zurueck)   ein Zettel groß. zurueck: Funktion nach dem Schließen
//   N.hefte(id | null) der eine Zettel am Rand (state.rand)    N.rand() → id oder null     N.zeigeRand()     N.schnitt(id) → [x, y, b, h] Ausschnitt, der nie mitten im Absatz endet
import { zeichnePlan } from './burgplan.js';
import { fundAnsicht, ipadKnopf } from './ipad.js';
import { PROBE } from '../inhalt/lernen.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function createBuch(k) {
  const { B, F, S, DOCS, RELATED, LEARNED, orte, wege, P, url, state, save, kennt, dran, nachschlagen, geloest, fenster, zu, klang } = k;
  if (state.rand === undefined) state.rand = (state.pins || []).filter(d => DOCS[d]).at(-1) || null; delete state.pins; delete state.pinSize; // früher hingen bis zu drei
  let reiter = 'zettel'; // N schlägt die Seite auf, die zuletzt offen war, am Anfang die Zettel

  // ------------------------------------------------------------ Ausschnitt für den Rand: höchstens 9,5 von 18 hoch, nie mitten im Satz und nie mitten im Bild
  // Schneiden darf man nur in einer leeren Zeile des Blatts, die nicht zwischen zwei Zeilen desselben Satzes liegt. docCanvas schreibt dafür mit, wo welcher Text steht
  const gemerkt = new Map(), HOECHST = 9.5 / 18;
  function schnitt(id) {
    if (gemerkt.has(id)) return gemerkt.get(id); const d = DOCS[id], [x, y, b, h] = d.pin || [0.05, 0.03, 0.9, 0.94]; let gut = [x, y, b, h];
    if (d.pin || h * d.aspect / b > 0.7) { // nur wenig zu hoch: lieber ganz und etwas kleiner
      const texte = [], c = k.leinwand(id, texte), W = c.width, H = c.height, X = Math.round((x + b * 0.03) * W), br = Math.round(b * 0.94 * W), p = c.getContext('2d').getImageData(X, 0, br, H).data, bis = Math.round(0.975 * H), hell = [], luft = Math.round(b * W * 0.024), platz = HOECHST * b * W; for (let i = 0; i < p.length; i += 404) hell.push(p[i] * 0.3 + p[i + 1] * 0.6 + p[i + 2] * 0.1); hell.sort((a, b) => a - b); const mitte = hell[hell.length >> 1], voll = [], reihen = [];
      for (let r = Math.round(0.025 * H); r < bis; r++) { let n = 0; for (let q = 0; q < br; q += 2) { const i = (r * br + q) * 4; if (Math.abs(p[i] * 0.3 + p[i + 1] * 0.6 + p[i + 2] * 0.1 - mitte) > 75) n++; } if (n > br * 0.004) { const z = voll.at(-1); if (z && r - z[1] < 4) z[1] = r; else voll.push([r, r]); } }
      for (const t of texte.sort((a, b) => a.y - b.y || a.x - b.x)) { const z = reihen.at(-1); if (z && t.y - z.y < 4) { z.text += ' ' + t.text; z.g = Math.max(z.g, t.g); z.x = Math.min(z.x, t.x); } else reihen.push({ ...t }); }
      const satz = []; reihen.forEach((z, i) => { const v = reihen[i - 1]; if (v && !/[.?!:]["“)]?\s*$/.test(v.text) && z.y - v.y < z.g * 1.75 && Math.abs(z.g - v.g) < z.g * 0.15 && Math.abs(z.x - v.x) < W * 0.05) satz.push([v.y - v.g * 0.5, z.y - z.g * 0.2]); });
      const L = voll.filter(z => z[1] - z[0] > 6); if (L.length > 1) {
        const enge = (a, b) => satz.some(s => a > s[0] && b < s[1] + (b - a)), oben = [], unten = [], knapp = l => Math.max(0, 1.7 * luft - l) * 8; /* schmale Lücken liegen meist mitten in einer Zeichnung */ L.forEach((z, i) => { const v = i ? L[i - 1][1] : -99, n = i < L.length - 1 ? L[i + 1][0] : H + 99; if (!enge(v, z[0])) oben.push([z[0] - Math.min(luft, (z[0] - v) / 2), knapp(z[0] - v)]); if (!enge(z[1], n)) unten.push([z[1] + Math.min(luft, (n - z[1]) / 2), knapp(n - z[1])]); });
        const kopf = reihen.length > 1 && reihen[0].g > reihen[1].g * 1.15 ? reihen[0].y + reihen[0].g * 0.3 : 0, will = d.pin ? [y * H, (y + h) * H] : [oben.find(o => o[0] >= kopf)?.[0] ?? 0, 1e9]; let beste = 1e9; // ohne Vorgabe fällt die Überschrift weg
        for (const [o, ko] of oben) for (const [u, ku] of unten) { const l = u - o; if (l < luft * 3) continue; const n = Math.abs(o - will[0]) * (d.pin ? 1 : 3) + (d.pin ? Math.abs(u - will[1]) : Math.abs(platz - l)) + (l > platz ? (l - platz) * 2 : 0) + ko + ku; if (n < beste) { beste = n; gut = [x, Math.max(0, o) / H, b, (Math.min(H, u) - Math.max(0, o)) / H]; } }
      }
    }
    gemerkt.set(id, gut); return gut;
  }
  const hatRand = () => (state.rand && DOCS[state.rand] && dran(state.rand) && kennt(state.rand) ? state.rand : null);
  function zeigeRand() { const id = hatRand(); S.angeheftet(id ? { url: url(id), titel: DOCS[id].title, aspekt: DOCS[id].aspect, kreide: DOCS[id].chalk, schnitt: schnitt(id) } : null); }
  function hefte(id) { state.rand = id; save(); klang('paper'); zeigeRand(); }

  // ------------------------------------------------------------ Lesen
  function lies(id, zurueck) {
    const d = DOCS[id]; fenster(b => {
      b.innerHTML = '<div class="lesen"></div><div class="row"><button id="l-zu">Schließen</button><button id="l-rand" class="ghost"></button></div>'; const l = b.firstElementChild, zeile = b.lastElementChild;
      if (d.fund) fundAnsicht(l, id).replaceWith(zeile); else { l.innerHTML = `<figure class="held${d.chalk ? ' chalk' : ''}"><img alt="${esc(d.title)}" src="${url(id)}" draggable="false"></figure>`; lupe(l.firstElementChild); if (PROBE[id]) { l.classList.add('mit'); PROBE[id](l); } }
      const kn = b.querySelector('#l-rand'), zeig = () => { kn.textContent = hatRand() === id ? 'Vom Rand nehmen' : 'An den Rand heften'; }; zeig(); kn.onclick = () => { kn.blur(); if (hatRand() === id) { hefte(null); zeig(); } else { hefte(id); zu(); } }; b.querySelector('#l-zu').onclick = () => zu();
      if (F.schritt?.einweisung && hatRand() !== id) { kn.className = ''; b.querySelector('#l-zu').className = 'ghost'; } // die Einweisung verlangt gerade das Anheften
    }, 'doc'); if (zurueck) k.danachOffen(zurueck);
  }
  // Klick auf das Blatt: groß und zurück. Ziehen verschiebt, das Mausrad oder zwei Finger zoomen
  function lupe(f) {
    f.style.touchAction = 'none'; const img = f.firstElementChild; let m = 1, x = 0, y = 0, zug = null, paar = null; const F = new Map(), griff = () => { const [a, b] = [...F.values()]; return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }; const stelle = () => { const r = f.getBoundingClientRect(), gx = Math.max(0, (r.width * m - innerWidth * 0.9) / 2 + 40) * (m > 1), gy = Math.max(0, (r.height * m - innerHeight * 0.8) / 2 + 40) * (m > 1); x = Math.max(-gx, Math.min(gx, x)); y = Math.max(-gy, Math.min(gy, y)); img.style.transform = m === 1 ? '' : `translate(${x}px,${y}px) scale(${m})`; f.classList.toggle('gross', m > 1); };
    const zoome = (n, e) => { const r = f.getBoundingClientRect(), px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2; x = px - (px - x) * n / m; y = py - (py - y) * n / m; m = n; if (m === 1) x = y = 0; stelle(); };
    f.onpointerdown = e => { if (e.button) return; e.preventDefault(); f.setPointerCapture(e.pointerId); F.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (F.size === 2) { const g = griff(); paar = { ...g, m }; zug = null; return; } if (F.size > 1) return; zug = { x: e.clientX, y: e.clientY, x0: x, y0: y, weit: 0 }; }; f.onpointermove = e => { if (F.has(e.pointerId)) F.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (paar && F.size >= 2) { const g = griff(); x += g.x - paar.x; y += g.y - paar.y; paar.x = g.x; paar.y = g.y; const n = Math.max(1, Math.min(4, paar.m * g.d / paar.d)); zoome(n, { clientX: g.x, clientY: g.y }); return; } if (!zug) return; zug.weit = Math.max(zug.weit, Math.hypot(e.clientX - zug.x, e.clientY - zug.y)); if (m > 1) { x = zug.x0 + e.clientX - zug.x; y = zug.y0 + e.clientY - zug.y; stelle(); } };
    const ab = e => { F.delete(e.pointerId); if (F.size < 2) { if (paar && m < 1.05) { m = 1; x = y = 0; stelle(); } paar = null; } }; f.onpointerup = e => { ab(e); const z = zug; zug = null; if (z && z.weit < (e.pointerType === 'mouse' ? 6 : 12)) zoome(m > 1 ? 1 : 2, e); }; f.onpointercancel = e => { ab(e); zug = null; }; f.addEventListener('wheel', e => { e.preventDefault(); zoome(Math.max(1, Math.min(4, m * (e.deltaY < 0 ? 1.18 : 1 / 1.18))) < 1.05 ? 1 : Math.max(1, Math.min(4, m * (e.deltaY < 0 ? 1.18 : 1 / 1.18))), e); }, { passive: false });
  }

  // ------------------------------------------------------------ Reiter „Auftrag“
  const ortVon = new Map(); for (const s of B.steps) { const o = orte.liste.find(o => o.schritte?.some(d => s.done.includes(d))) || (s.target && orte.bei(...s.target)); if (o) (ortVon.get(o) || ortVon.set(o, []).get(o)).push(s); }
  const fertig = s => s.done.every(k.offen);
  function stand(o) { const f = o.form, m = typeof f[0] === 'number' ? [f[0], f[1]] : [f.reduce((a, p) => a + p[0], 0) / f.length, f.reduce((a, p) => a + p[1], 0) / f.length], b = k.bereich(m[0], [-6, 0, 9][o.ebene + 1], m[1]); if (b && k.kapitelZu(b)) return 'zu'; const l = (ortVon.get(o) || []).filter(s => !s.frei); return !l.length ? (o.schritte?.length ? 'zu' : 'offen') : l.every(fertig) ? 'fertig' : l.some(s => s.done.some(d => F.zustand(d) === 'aktiv')) ? 'offen' : 'spaeter'; }
  const kurz = q => q.title.split(' – ')[0], pflicht = q => q.steps.filter(x => !x.frei);
  function auftrag(b) {
    const d = F.karte(), s = F.schritt, T = F.tipps(), q = s && !s.einweisung ? Object.values(B.quests).find(q => q.steps.includes(s)) : null;
    b.innerHTML = `<div class="zwei"><div class="links"><div class="gross"><h4>${esc(d.ort)}${d.nr && !d.einweisung ? ` <span>Aufgabe ${d.nr} von ${d.von}</span>` : ''}</h4><p class="qt">${esc(d.satz)}</p>${d.teile.length ? `<ol class="teile">${d.teile.map(t => `<li class="${t.zustand}">${esc(t.text)}${t.zahl ? ` <i>${t.zahl[0]} von ${t.zahl[1]}</i>` : ''}</li>`).join('')}</ol>` : ''}${T.tipps.map(t => `<p class="tip">${esc(t)}</p>`).join('')}</div>${s?.ankunft ? `<h3>Was ist das hier?</h3><p>${esc(s.ankunft)}</p>` : ''}<h3>${q ? esc(kurz(q)) : 'Aufgaben'}</h3><ol class="liste">${(q ? pflicht(q).map(x => [fertig(x) ? 'fertig' : x === s ? 'jetzt' : '', x.name]) : Object.values(B.quests).map(q => { const l = pflicht(q), n = l.filter(fertig).length; return [n === l.length ? 'fertig' : '', `${kurz(q)}: ${n} von ${l.length} gelöst`]; })).map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join('')}</ol></div><figure class="plan"><canvas aria-label="Burgplan"></canvas><figcaption><i class="ich"></i> Du bist hier <i class="fahne"></i> Dein Ziel<ol></ol></figcaption></figure></div>`;
    const z = F.marke() || (F.schritt?.target ? { p: F.schritt.target } : F.ziel()) /* der Ort, nie das Fundstück */, hier = orte.bei(P.x, P.y, P.z), dort = z && orte.bei(...z.p), R = z && (wege.weg(P, z.p) || wege.route?.(P, z.p)?.punkte);
    F.zeige(9); const c = b.querySelector('canvas'), r = c.parentElement.getBoundingClientRect(), dpr = Math.min(2, Math.max(1.4, devicePixelRatio)), rem = parseFloat(getComputedStyle(document.documentElement).fontSize); let br = 0; const male = hoch => { br = Math.max(300, Math.min(r.width, (r.height - hoch) * 1.38)); c.style.width = br + 'px'; c.width = Math.round(br * dpr); c.height = Math.round(c.width / 1.38);
N.plan = zeichnePlan(c, { liste: orte.liste, ort: { x: P.x, y: P.y, z: P.z, yaw: k.blick() }, ziel: z && z.p, spur: dicht(R || []), stand, schrift: rem, wichtig: o => ortVon.has(o) || o === hier || o === dort }); b.querySelector('.plan ol').innerHTML = N.plan.legende.map((n, i) => `<li><b>${i + 1}</b> ${esc(n)}</li>`).join(''); };
    male(2.2 * rem); male(b.querySelector('figcaption').offsetHeight + 0.6 * rem);
  }
  const dicht = R => { const o = []; for (let i = 0; i < R.length; i++) { if (i) { const [a, b] = [R[i - 1], R[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.2); for (let j = 1; j < n; j++) o.push(a.map((v, e) => v + (b[e] - v) * j / n)); } o.push(R[i]); } return o; };

  // ------------------------------------------------------------ Reiter „Zettel“ und „Nachschlagen“
  const blatt = (id, gross) => `<figure class="blatt${gross ? ' gross' : ''}"><button data-lies="${id}" title="Lesen"><img src="${url(id)}" alt="${esc(DOCS[id].title)}"></button><figcaption>${esc(DOCS[id].title)}</figcaption><button class="ghost" data-rand="${id}">${hatRand() === id ? 'Vom Rand nehmen' : 'An den Rand heften'}</button></figure>`;
  const lernVon = new Set(B.steps.filter(s => s.done.every(geloest)).flatMap(s => [s.lern, ...(s.phasen || []).map(p => p.lern)])), frischLern = () => { for (const s of B.steps) if (s.done.every(geloest)) for (const l of [s.lern, ...(s.phasen || []).map(p => p.lern)]) lernVon.add(l); };
  const imNach = id => dran(id) && (nachschlagen(id) || (kennt(id) && (id === 'ascii_table' || (DOCS[id].lern && lernVon.has(id)))));
  const gefunden = () => (frischLern(), state.read.filter(id => DOCS[id] && dran(id) && !imNach(id)));
  function zettel(b) {
    const s = F.schritt, da = gefunden(), hier = [...new Set([...(s ? s.done.flatMap(d => RELATED[d] || []) : []), state.rand])].filter(id => id && DOCS[id] && dran(id) && kennt(id)).slice(0, 3), alt = da.filter(id => !hier.includes(id)).reverse();
    b.innerHTML = `${s ? '<h3>Für diesen Auftrag</h3>' : ''}${hier.length ? `<div class="blaetter">${hier.map(id => blatt(id, true)).join('')}</div>` : s ? '<p>Hier liegt noch nichts. Zettel, die du liest, kommen von selbst hierher.</p>' : ''}${alt.length ? `<details><summary>Frühere Zettel (${alt.length})</summary><div class="blaetter klein">${alt.map(id => blatt(id)).join('')}</div></details>` : ''}<details${state.memo ? ' open' : ''}><summary>Meine Notizen</summary><textarea id="memo" rows="3" maxlength="2000" aria-label="Meine Notizen"></textarea></details>`;
    const m = b.querySelector('#memo'); m.value = state.memo || ''; m.oninput = () => { state.memo = m.value; save(); };
  }
  const gruppe = (name, l) => (l.length ? `<h3>${name}</h3><div class="blaetter klein">${l.map(id => blatt(id)).join('')}</div>` : '');
  function nach(b, werkzeug) {
    frischLern(); const l = Object.keys(DOCS).filter(imNach), w = k.werkzeuge(), merk = B.steps.filter(s => !s.frei && s.done.every(geloest)).map(s => [s.name, LEARNED[s.done[0]]]).filter(x => x[1]), t = w.find(x => x.id === werkzeug);
    b.innerHTML = `${w.length ? `<h3>Werkzeuge</h3><div class="row">${w.map(x => `<button class="${x === t ? '' : 'ghost'}" data-tool="${x.id}">${esc(x.title)}</button>`).join('')}</div>${t ? '<div id="n-tool"></div>' : ''}` : ''}${gruppe('Erklärungen', l.filter(id => !DOCS[id].nachschlagen))}${gruppe('Mehr zu gelösten Aufgaben', l.filter(id => DOCS[id].nachschlagen))}${merk.length ? `<details><summary>Merksätze (${merk.length})</summary><dl>${merk.map(([n, x]) => `<dt>${esc(n)}</dt><dd>${esc(x)}</dd>`).join('')}</dl></details>` : ''}${!l.length && !w.length && !merk.length ? '<p>Hier sammeln sich Erklärungen und Werkzeuge, sobald du die ersten Aufgaben gelöst hast.</p>' : ''}`;
    b.querySelectorAll('[data-tool]').forEach(a => (a.onclick = () => nach(b, a.dataset.tool === werkzeug ? '' : a.dataset.tool))); if (t) k.stelle(b.querySelector('#n-tool'), t); verbinde(b, () => nach(b, werkzeug));
  }
  function verbinde(b, neu) { b.querySelectorAll('[data-lies]').forEach(a => (a.onclick = () => lies(a.dataset.lies, () => N.oeffne(reiter)))); b.querySelectorAll('[data-rand]').forEach(a => (a.onclick = () => { const y = b.scrollTop, auf = b.querySelector('details')?.open; hefte(hatRand() === a.dataset.rand ? null : a.dataset.rand); neu(); const d = b.querySelector('details'); if (d) d.open = auf; b.scrollTop = y; })); }

  const REITER = { auftrag: 'Auftrag', zettel: 'Zettel', nach: 'Nachschlagen' };
  const N = { lies, hefte, rand: hatRand, zeigeRand, schnitt, stand, plan: null,
    oeffne(r = F.schritt?.einweisung ? 'zettel' : reiter) {
      reiter = REITER[r] ? r : 'zettel'; klang('paper'); fenster(b => {
        b.innerHTML = `<nav><div role="tablist">${Object.entries(REITER).map(([n, t]) => `<button role="tab" data-r="${n}" aria-selected="${n === reiter}">${t}</button>`).join('')}</div><div class="fest"><span id="n-ipad"></span><button id="n-zu" class="ghost">Schließen</button></div></nav><main></main>`;
        const m = b.querySelector('main'); b.querySelectorAll('[data-r]').forEach(a => (a.onclick = () => N.oeffne(a.dataset.r))); b.querySelector('#n-zu').onclick = () => zu(); ipadKnopf(b.querySelector('#n-ipad'), { alle: true });
        if (reiter === 'auftrag') auftrag(m); else if (reiter === 'zettel') { const neu = () => { zettel(m); verbinde(m, neu); }; neu(); } else nach(m, '');
      }, 'buch');
    } };
  return N;
}
