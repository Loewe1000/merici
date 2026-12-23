// Werkzeug, das man sich verdient: das Rechenbrett (nach der Eisentür). Erscheint rechts neben dem Apparat und im Notizbuch.
function board(box, st, { hex } = {}) { // Rechenbrett: Stellenwerte 128…1. Hexadezimal erst nach dem Aufzug, sonst nähme es ihm die Aufgabe ab
  const draw = () => { const v = st.b.reduce((s, b, i) => s + b * (128 >> i), 0); box.innerHTML = `<div class="abacus">${st.b.map((b, i) => `<button data-i="${i}" class="${b ? 'on' : ''}"><small>${128 >> i}</small>${b}</button>`).join('')}</div><p class="sum">Summe ${v}${hex ? ` <span>hexadezimal ${v.toString(16).toUpperCase().padStart(2, '0')}</span>` : ''}</p>`;
    box.querySelectorAll('[data-i]').forEach(b => (b.onclick = () => { st.b[+b.dataset.i] ^= 1; draw(); })); }; draw();
}
export const TOOLS = [
  { id: 'board', title: 'Rechenbrett', needs: 'iron', for: ['orgel', 'tz', 'delta', 'rgb', 'chestB'], open: board, st: { b: [0, 0, 0, 0, 0, 0, 0, 0] } },
];
