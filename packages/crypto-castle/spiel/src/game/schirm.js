// Schreibt als Einziger in die Anzeige. Sieben Zonen: Auftragskarte, Zettel am Rand, Blickpunkt, Kolk, Hand, zwei Tasten, Zielmarke. An der Station kommen Frageleiste und Zettelbrett dazu.
//   const S = createSchirm({ pause() })     pause: solange true, steht Kolks Warteschlange still (Menü, offenes Fenster)
//   S.karte(d)      d = F.karte() aus fuehrung.js: Ort, „Aufgabe 4 von 9“, ein Satz, höchstens vier Teilschritte, gezeigte Tipps. d.bild: 'maus' | 'tasten' (Einweisung)
//   S.station(d)    an der Station: { titel, frage: { text, format }, eigen, teile, stufe, tipps } oder null beim Verlassen. Die Leiste hat höchstens drei Zeilen: Titel mit „Schritt 2 von 4“, Frage, Form der Antwort
//                   eigen: Die Frage gehört genau zu diesem Teilschritt, dann steht sein Text nicht noch einmal da. Alle Schritte und die gesagten Tipps klappen beim Zeigen oder Klick auf „Schritt 2 von 4“ auf
//   S.fehler(text)  Rückmeldung zu einer falschen Eingabe, in Kolks Zeile · S.fehler(null) nimmt sie weg, sobald man etwas anderes tut
//   S.hand(l)       große Knöpfe unten Mitte: [{ text, haupt?, aus?: false | 'Grund', tu, halten? }], dazwischen darf { info, klein? } stehen          S.tat(text) Beschriftung unter dem Blickpunkt
//   S.marke({ name, meter, x, y, rand } | null)   Zielmarke, x und y von -1 bis 1; rand: außerhalb des Bildes, wird zum Pfeil am Rand. Sie weicht Karte, Zettel, Tasten, Kolk und der Beschriftung am Blickpunkt aus
//   S.tasten({ hilfe, neu, an })   Beschriftung von H: was der nächste Druck tut · neu: ein Tipp ist frei · an: das Licht brennt
//   S.angeheftet({ url, titel, aspekt, kreide?, schnitt: [x, y, b, h] } | null)   der eine Zettel am Rand
//   S.rand(jetzt) → { oben, rechts, unten } in Pixeln, die an der Station frei bleiben müssen (unten: Knöpfe und eine Zeile von Kolk) · S.brett() Breite des Zettelbretts nachmessen
//   S.kurz(an)      Fahrt zur Leuchtschrift: Die Leiste zeigt nur noch die Frage in einer Zeile, das Zettelbrett ist weg
// Kolks Zeile ist der einzige Ort für Meldungen. Fehler schlägt Ankunft und Tipp, die schlagen Geschichte:
//   S.say(wer, text, dauer, { vor, neben, fuer })   vor: kommt als Nächstes dran · neben: Nebensache, weicht allem anderen. Wer zu lange wartet, entfällt
//        fuer: 'schritt' oder 'schritt/teil', zu dem der Satz gehört. Ist ein anderer dran, verschwindet er, auch mitten im Lesen. S.hilft: ein Satz zum Teilschritt steht gerade da
//   S.toast(text, { bad, dur })               Antwort der Burg auf einen Klick: sofort · bad: Fehler
//   S.neuerSchritt(schritt, teil)  was nicht mehr passt, geht weg · S.anStation(schritt)  nur Sätze zu diesem Schritt bleiben · S.sayStop() · S.entwarne() Fehler weg · S.danach(fn) nach allem, was noch zu sagen ist · S.update(dt, { lernt, frei })
import { I, sag } from './eingabe.js';
const $ = id => document.getElementById(id), roh = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), WARTEN = 12;
const MAUS = '<svg class="maus" viewBox="0 0 20 28" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="25" rx="8.5"/><path d="M10 2v10H2V9.5C2 5 5 2 10 2z"/></svg>';
const BILD = { maus: `⟦<div class="bild schwenk"><i>◀</i>${MAUS.replace('<path d="M10 2v10H2V9.5C2 5 5 2 10 2z"/>', '')}<i>▶</i></div>|<div class="bild schwenk"><i>◀</i><b class="finger"></b><i>▶</i></div><p class="klein">Zieh rechts über das Bild.</p>⟧`, klick: `⟦<div class="bild">${MAUS}</div>|<div class="bild"><b class="finger tippt"></b></div>⟧`, tasten: `⟦<div class="bild tasten"><span></span><kbd data-k="KeyW ArrowUp">W</kbd><span></span><kbd data-k="KeyA ArrowLeft">A</kbd><kbd data-k="KeyS ArrowDown">S</kbd><kbd data-k="KeyD ArrowRight">D</kbd></div><p class="klein">Die Pfeiltasten gehen auch.</p>|<div class="bild"><b class="kreuzlein"><i></i></b></div><p class="klein">Schieb links unten in die Richtung, in die du willst.</p>⟧`, h: '⟦<div class="bild tasten eine"><kbd data-k="KeyH">H</kbd></div>|<p class="klein">Der Knopf ist rechts unten.</p>⟧' };
export function createSchirm({ pause = () => false } = {}) {
  const sig = {}, neu = (k, html, el) => { html = sag(html); if (sig[k] === html) return false; sig[k] = html; el.innerHTML = html; return true; };
  const schritte = d => (d.teile && d.teile.length ? `<ol class="teile">${d.teile.map(t => `<li class="${t.zustand}">${roh(t.text)}${t.zahl ? ` <i>${t.zahl[0]} von ${t.zahl[1]}</i>` : ''}</li>`).join('')}</ol>` : ''), tipps = d => (d.tipps && d.tipps.length ? d.tipps.map(t => `<p class="tip">${roh(t)}</p>`).join('') : ''), stufe = d => (d.stufe ? `<span class="stufe">Stufe ${d.stufe[0]} von ${d.stufe[1]}</span>` : '');
  let offen = false, r0 = null, satz = 0, tasten = [], halt = 0, haltI = -1, zonen = [], zonenT = 0, breit = 80;

  // ------------------------------------------------------------ Kolks Zeile, einer nach dem anderen
  const lines = [], spaeter = []; let lineT = 0, jetzt = 0, ruhe = 0;
  function zeig() { const l = lines[0], s = $('subs'); if (!l) { s.className = ''; return; } s.innerHTML = (l.who ? `<b>${l.who}</b> ` : '') + sag(l.text); s.className = 'show' + (l.rang > 2 ? ' bad' : ''); lineT = l.dur; }
  const weiter = () => { lines.shift(); while (lines.length && lines[0].rang < 1 && jetzt - lines[0].seit > WARTEN) lines.shift(); zeig(); }, dauer = t => 2.5 + t.replace(/<[^>]+>/g, '').length * 0.06;
  // rang: 3 Fehler, 2 Antwort auf einen Klick, 1 Tipp und Ankunft, 0 Geschichte, -1 Nebensache
  function sage(who, text, dur, rang, fuer = '') {
    const z = { who, text, dur: dur || dauer(text), rang, fuer, seit: jetzt }, a = lines[0]; if (a && a.text === text) { lineT = Math.max(lineT, z.dur); return; }
    if (rang >= 2) { for (let i = lines.length - 1; i >= 0; i--) if (lines[i].rang >= 2 || lines[i].rang < 0) lines.splice(i, 1); lines.unshift(z); zeig(); return; } // die alte Antwort gilt nicht mehr, ein unterbrochener Satz kommt danach noch einmal
    if (rang < 1) { lines.push(z); if (lines.length === 1) zeig(); return; }
    for (let i = lines.length - 1; i > 0; i--) if (lines[i].rang < 0) lines.splice(i, 1); if (!a) { lines.push(z); zeig(); } else if (a.rang < 0) { lines[0] = z; zeig(); } else { let i = 1; while (lines[i]?.rang >= rang) i++; lines.splice(i, 0, z); if (a.rang < 1) lineT = Math.min(lineT, 1.8); }
  }
  const streiche = bleibt => { const vorn = lines[0]; for (let i = lines.length - 1; i >= 0; i--) if (!bleibt(lines[i], i)) lines.splice(i, 1); if (lines[0] !== vorn) zeig(); };

  let liegt = 0; $('hand').addEventListener('pointerdown', e => { const k = e.target.closest('button'); if (e.pointerType === 'touch' && k && !k.onpointerdown) liegt = e.pointerId + 1; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (liegt === e.pointerId + 1) setTimeout(() => { liegt = 0; }, 60); }, true); // der Klick kommt gleich danach
  addEventListener('pointerdown', e => { const l = $('f-leiste'); if (e.target.id === 'f-schritt') e.preventDefault(); l.classList.toggle('auf', e.target.id === 'f-schritt' && !l.classList.contains('auf')); }, true); // Klick auf „Schritt 2 von 4“ klappt auf und zu, jeder andere zu

  const S = {
    say(who, text, dur, { vor = false, neben = who === 'Lauscher', fuer, statt = false } = {}) { if (statt) streiche(l => l.rang > 1); /* löst ab, was gerade gesagt wird */ sage(who, text, dur, vor ? 1 : neben ? -1 : 0, fuer); }, toast(text, { bad = false, dur = 0 } = {}) { sage('', roh(text), dur / 1000, bad ? 3 : 2); },
    sayStop() { lines.length = 0; zeig(); }, entwarne: () => streiche(l => l.rang < 3), get hilft() { return !!lines[0]?.fuer.includes('/'); },
    neuerSchritt: (schritt = '', teil = '') => streiche((l, i) => (l.fuer ? l.fuer === schritt || l.fuer === schritt + '/' + teil : i === 0 || l.rang > 1)), anStation: schritt => streiche(l => l.fuer.split('/')[0] === schritt && !!schritt), danach(fn, warte = 2) { spaeter.push(fn); ruhe = Math.max(ruhe, warte); }, get spricht() { return lines.length > 0; }, get zeilen() { return lines; },
    update(dt, { lernt = false, frei = true } = {}) { if (pause()) return; jetzt += dt; if (lines.length && (lineT -= dt) <= 0) weiter(); if (spaeter.length && (ruhe -= dt) <= 0 && !lernt && !lines.length && frei) { ruhe = 1.6; spaeter.shift()(); } },

    // ------------------------------------------------------------ Auftragskarte
    karte(d) {
      const html = `<h4>${roh(d.ort)}${d.nr ? ` <span>${d.einweisung ? '' : 'Aufgabe '}${d.nr} von ${d.von}</span>` : d.frei ? ' <span>freiwillig</span>' : ''}</h4>${d.haken ? `<div class="haken" aria-hidden="true">${d.haken.map((h, i) => `<i class="${h ? 'ok' : i === d.nr - 1 ? 'jetzt' : ''}">${h ? '✓' : ''}</i>`).join('')}</div>` : ''}<p class="qt${d.geschafft ? ' fertig' : ''}">${roh(d.satz)}</p>${BILD[d.bild] || ''}${stufe(d)}${schritte(d)}${tipps({ tipps: d.tipps?.slice(-1) })}${d.einweisung ? '<button class="ueber">Einweisung überspringen</button>' : ''}`, el = $('quest'), kopf = d.ort + d.nr + d.satz, erst = sig.kopf === undefined;
      if (neu('karte', html, el) && kopf !== sig.kopf) { sig.kopf = kopf; if (!erst) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
    },
    taste(code, an) { for (const k of document.querySelectorAll('#quest kbd[data-k]')) if (k.dataset.k.split(' ').includes(code)) k.classList.toggle('an', an); }, // gedrückte Taste leuchtet im Bild der Einweisung
    angeheftet(d) {
      const e = $('pinned'); e.hidden = !d; if (!d) { sig.pin = ''; e.textContent = ''; return; } const [x, y, b, h] = d.schnitt, a = h * d.aspekt / b, k = Math.min(1, 9.5 / 18 / a);
      neu('pin', `${y > 0.1 ? `<b>${roh(d.titel)}</b>` : ''}<div class="cut${d.kreide ? ' chalk' : ''}" style="width:${(18 * k).toFixed(3)}rem;height:${(18 * k * a).toFixed(3)}rem"><img alt="${roh(d.titel)}" src="${d.url}" style="width:${(100 / b).toFixed(2)}%;left:${(-100 * x / b).toFixed(2)}%;top:${(-100 * y / h).toFixed(2)}%"></div>`, e);
    },
    station(d) {
      if (!d) { if (!offen) return; offen = false; r0 = null; S.kurz(false); S.hand([]); return; }
      if (!offen) { offen = true; sig.titel = sig.frage = sig.teile = undefined; $('f-leiste').classList.remove('auf'); }
      const f = d.frage || {}, l = d.teile || [], n = l.findIndex(t => t.zustand === 'jetzt'), T = l[n];
      if (neu('titel', `<span>${roh(d.titel)}</span>${stufe(d)}${T ? `${l.length > 1 || d.tipps?.length ? `<button type="button" id="f-schritt">${l.length > 1 ? `Schritt ${n + 1} von ${l.length}` : 'Tipps'}</button>` : ''}${d.eigen || l.length < 2 ? '' : `<b>${roh(T.text)}${T.zahl ? ` <i>${T.zahl[0]} von ${T.zahl[1]}</i>` : ''}</b>`}` : ''}`, $('f-title'))) $('f-teile').style.setProperty('--x', ($('f-schritt')?.offsetLeft || 0) + 'px'); /* die Liste klappt unter ihrem Knopf auf */ neu('teile', schritte(d) + tipps(d), $('f-teile'));
      neu('frage', `${f.text ? `<p class="frage">${roh(f.text)}</p>` : ''}${f.format ? `<p class="format">${roh(f.format)}</p>` : ''}`, $('f-frage'));
    },
    fehler(text) { if (text) sage('', roh(text), Math.max(dauer(text), offen ? 14 : 0), 3); else S.entwarne(); }, // an der Station bleibt sie stehen, bis man etwas tut
    kurz(an) { satz = 0; document.body.classList.toggle('fahrt', an); },
    get station_() { return offen; },
    hand(l) {
      if (liegt) return; // ein Finger liegt auf einem Knopf: Die Leiste wechselt erst, wenn er abhebt, sonst ginge der Tipp verloren
      tasten = l; const s = I.finger + '#' + l.map(b => (b.haupt ? '!' : '') + (b.taste || '') + (b.info ? '~' + b.info + b.klein : b.text) + (b.aus ? '|' + b.aus : '')).join('#'), el = $('hand'); if (sig.hand === s) return; sig.hand = s; el.hidden = !l.length; el.textContent = '';
      l.forEach((b, i) => { if (b.info) { const p = document.createElement('span'); p.className = 'info'; p.textContent = sag(b.info); if (b.klein) { const g = document.createElement('small'); g.textContent = sag(b.klein); p.append(g); } el.append(p); return; } const k = document.createElement('button'); k.type = 'button'; k.textContent = sag(b.text); if (b.taste && !b.aus && !I.finger) { const t = document.createElement('kbd'); t.textContent = b.taste; k.prepend(t); } k.className = b.haupt ? '' : 'ghost'; if (b.aus) { k.classList.add('aus'); k.setAttribute('aria-disabled', 'true'); const g = document.createElement('i'); g.textContent = b.aus === true ? 'Das geht gerade nicht.' : sag(b.aus); k.append(g); }
        const tu = () => { const t = tasten[i]; if (t && !t.aus) { S.entwarne(); t.tu(); } }; if (b.halten) { k.onpointerdown = e => { if (e.button !== 0) return; tu(); clearInterval(halt); haltI = i; halt = setInterval(tu, 300); }; k.onpointerup = k.onpointerleave = k.onpointercancel = () => clearInterval(halt); k.onclick = e => { if (e.detail === 0) tu(); k.blur(); }; } else k.onclick = () => { k.blur(); tu(); }; el.append(k); }); if (!l[haltI]?.halten || l[haltI].aus) clearInterval(halt); // der gehaltene Knopf ist weg: nicht den nächsten an seiner Stelle drücken
    },
    tat(text) { const h = $('hint'), t = text || '', b = $('t-tat'); if (b.dataset.t !== t) { b.dataset.t = t; b.textContent = sag(t.replace(/<[^>]+>/g, '')); b.hidden = !t; } if (h.dataset.t !== t) { h.dataset.t = t; h.innerHTML = t ? MAUS + t : ''; } $('cross').classList.toggle('act', !!t); },
    tasten({ hilfe, neu: frisch, an }) { const b = $('t-hilfe'); neu('hilfe', I.finger ? hilfe : `<kbd>H</kbd> ${hilfe}`, b); b.classList.toggle('neu', !!frisch); b.classList.toggle('an', !!an); },
    marke(d) {
      const e = $('ziel'); if (!d) { e.hidden = true; return; } if (e.hidden) { e.hidden = false; zonenT = 0; } neu('ziel', `<b>${roh(d.name)}${d.name ? ', ' : ''}${d.meter} m</b>`, $('z-text')); const W = innerWidth, H = innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      if (--zonenT < 0) { zonenT = 12; zonen = ['quest', 'pinned', 'tasten', 't-tat', 'subs', 'hand', 'raumhud', 'hint'].map($).filter(q => q && !q.hidden && (q.id !== 'subs' || q.className.includes('show')) && (q.id !== 'hint' || q.dataset.t)).map(q => q.getBoundingClientRect()).filter(r => r.width > 4 && r.height > 4); breit = e.offsetWidth / 2 + rem * 0.4; }
      let X = (d.x + 1) / 2 * W, Y = (1 - d.y) / 2 * H, rand = d.rand; const hoch = 4.6 * rem, m = rem; if (rand) { const dx = d.x * W, dy = -d.y * H, k = 1 / Math.max(Math.abs(dx) / (W - 2 * breit - 2 * m), Math.abs(dy) / (H - hoch - 5 * rem), 1e-6); X = W / 2 + dx * k / 2; Y = H / 2 + dy * k / 2 + hoch / 2; }
      X = Math.max(breit + m, Math.min(W - breit - m, X)); Y = Math.max(hoch + m, Math.min(H - 2.5 * rem, Y));
      for (const r of [...zonen, ...zonen]) { const a = X + breit - r.left, b = r.right - X + breit, o = Y + 0.6 * rem - r.top, u = r.bottom - Y + hoch; if (a <= 0 || b <= 0 || o <= 0 || u <= 0) continue; const w = [[a, r.left > 2 * breit, () => (X -= a)], [b, W - r.right > 2 * breit, () => (X += b)], [o, r.top > hoch, () => (Y -= o)], [u, H - r.bottom > hoch + 2 * rem, () => (Y += u)]].filter(q => q[1]).sort((p, q) => p[0] - q[0])[0]; if (w) { w[2](); if (w[0] > 3 * rem) rand = true; } }
      e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; e.classList.toggle('rand', !!rand); if (rand) $('z-pfeil').style.transform = `rotate(${Math.atan2((1 - d.y) / 2 * H - Y, (d.x + 1) / 2 * W - X) * 180 / Math.PI}deg)`;
    },
    brett() { const p = $('pinwrap'), w = p.hidden ? 0 : Math.ceil(innerWidth - p.getBoundingClientRect().left + 10); document.documentElement.style.setProperty('--panel', w + 'px'); return w; },
    // Das Bild bleibt ruhig: Der Rand wird nur größer, nie kleiner, solange man an der Station ist. jetzt: was gerade wirklich da ist, für die Fahrt zur Leuchtschrift mit kurzer Leiste und Kolks ganzem Satz
    rand(jetzt = false) {
      if (!offen) return { oben: 0, rechts: 0, unten: 0 }; const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), oben = $('f-leiste').offsetHeight, knoepfe = Math.max(4.4 * rem, $('zeile').offsetHeight + 1.4 * rem), unten = knoepfe + 2.9 * rem, rechts = S.brett(); document.documentElement.style.setProperty('--knoepfe', knoepfe + 'px');
      if (jetzt) { satz = Math.max(satz, $('subs').className ? $('subs').offsetHeight + 0.5 * rem : 0); return { oben, unten: Math.max(unten, knoepfe + satz), rechts: 0 }; } return (r0 = r0 && r0.rechts === rechts && r0.H === innerHeight && r0.W === innerWidth ? { ...r0, oben: Math.max(r0.oben, oben), unten: Math.max(r0.unten, unten) } : { oben, unten, rechts, H: innerHeight, W: innerWidth });
    },
    roh,
  };
  return S;
}
