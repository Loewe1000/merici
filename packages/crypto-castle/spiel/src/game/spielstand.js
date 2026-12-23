// Spielstand: zählen und zusammenlegen (läuft auch in node), dazu die Rückfrage mit Knöpfen. Gespeichert wird im Merici-Konto (konto.js).
//   zaehle(state, B) → [gelöst, alle], ohne freiwillige     mehr(a, b) → true, wenn in a etwas steht, das in b fehlt     verschmelze(a, b) → neuer state
//   frage(text, knoepfe, esc) → Promise auf die Nummer des Knopfs. Esc zählt als Knopf „esc“, sonst als der letzte
export const zaehle = (state, B) => { const p = B.steps.filter(s => !s.frei), hat = d => (d.startsWith('frag:') ? state.frags || [] : state.solved).includes(d.replace('frag:', '')); return [p.filter(s => s.done.every(hat)).length, p.length]; };
const LISTEN = ['solved', 'frags', 'read'];
export const mehr = (a, b) => LISTEN.some(k => (a[k] || []).some(x => !(b[k] || []).includes(x))) || !!(a.memo && !(b.memo || '').includes(a.memo));
const neuerLauf = () => Math.random().toString(36).slice(2, 10);
export function verschmelze(a, b) {
  const [alt, neu] = (a.wann || 0) > (b.wann || 0) ? [b, a] : [a, b], alle = k => [...new Set([...(alt[k] || []), ...(neu[k] || [])])], hoch = (x = {}, y = {}) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(k => [k, Math.max(+x[k] || 0, +y[k] || 0)]));
  const memo = !alt.memo || (neu.memo || '').includes(alt.memo) ? neu.memo : !neu.memo || alt.memo.includes(neu.memo) ? alt.memo : alt.memo + '\n' + neu.memo; // Notizen untereinander, nichts doppelt
  return { ...alt, ...neu, ...Object.fromEntries(LISTEN.map(k => [k, alle(k)])), hints: hoch(alt.hints, neu.hints), qtime: hoch(alt.qtime, neu.qtime), flags: { ...alt.flags, ...neu.flags }, time: Math.max(alt.time || 0, neu.time || 0), memo: (memo || '').slice(0, 2000), fassung: Math.min(alt.fassung || 0, neu.fassung || 0), lauf: neuerLauf() };
}

// ------------------------------------------------------------ Im Browser
const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const CSS = `.sp-frage{border:1px solid rgba(232,192,104,.5);border-radius:4px;background:#0e1017;color:#f3e8cf;padding:1.4rem 1.7rem;max-width:min(36rem,92vw);font:1.15rem/1.45 var(--lese,Georgia),Georgia,serif;box-shadow:0 18px 60px rgba(0,0,0,.7)}.sp-frage::backdrop{background:rgba(4,5,9,.72)}.sp-frage p{margin:0 0 1.1rem}.sp-frage div{display:flex;flex-wrap:wrap;gap:.7rem}.sp-frage button{font:600 1.05rem var(--lese,Georgia),Georgia,serif;padding:.6rem 1.1rem;min-height:2.75rem}`;
const stil = () => { if (!document.getElementById('spcss')) document.head.append(el('style', { id: 'spcss', textContent: CSS })); };
export const frage = (text, knoepfe, esc = knoepfe.length - 1) => new Promise(r => { stil(); const d = el('dialog', { className: 'sp-frage' }), z = el('div'), fertig = n => { d.remove(); r(n); }; d.setAttribute('aria-label', 'Rückfrage'); knoepfe.forEach((t, n) => z.append(el('button', { type: 'button', textContent: t, className: n ? 'ghost' : '', onclick: () => fertig(n) }))); d.append(el('p', { textContent: text }), z); d.oncancel = e => { e.preventDefault(); fertig(esc); }; for (const t of ['keydown', 'keyup']) d.addEventListener(t, e => e.stopPropagation()); document.body.append(d); d.showModal(); });
