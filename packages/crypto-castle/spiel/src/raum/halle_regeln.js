// Regeln des Buchstaben-Mobiles: reine Funktionen ohne three.js.
//
// Knoten eines Baums: Sack = 'E' (Text) · Querholz = { q: Nummer 0…3, l: Knoten, r: Knoten }. Eine Last ist ein Knoten, der frei am Balken hängt.
export const SAECKE = { E: 10, N: 7, A: 5, R: 4, B: 2 };          // wie oft der Buchstabe in Annas 28 Buchstaben vorkommt
export const REIHE = ['N', 'B', 'E', 'R', 'A'], HUELSE = 62, LOSUNG = 'BANNER';

export const istSack = n => typeof n === 'string';
export const gewicht = n => (istSack(n) ? SAECKE[n] : gewicht(n.l) + gewicht(n.r));
export const blaetter = n => (istSack(n) ? [n] : [...blaetter(n.l), ...blaetter(n.r)]);
export const balken = n => (istSack(n) ? [] : [n, ...balken(n.l), ...balken(n.r)]);
export const tiefe = n => (istSack(n) ? 0 : 1 + Math.max(tiefe(n.l), tiefe(n.r)));
// links 0, rechts 1: vom Haken bis zum Sack
export const codes = (n, weg = '') => (istSack(n) ? { [n]: weg } : { ...codes(n.l, weg + '0'), ...codes(n.r, weg + '1') });
// Bandlänge = Summe der Zahlen auf allen Querhölzern = Summe aus Anzahl · Codelänge
export const laenge = n => balken(n).reduce((s, b) => s + gewicht(b), 0);
export const schreibe = (n, wort) => { const c = codes(n); return [...wort].map(b => c[b]).join(''); };
export const lies = (n, band) => { let k = n, out = ''; for (const b of band) { k = b === '0' ? k.l : k.r; if (istSack(k)) { out += k; k = n; } } return k === n ? out : null; };

// Lasten verbinden und lösen. L = Liste der Lasten von links nach rechts, liefert immer eine neue Liste.
export const verbinde = (L, i, j, q) => { if (i === j || !L[i] || !L[j]) return L; const neu = { q, l: L[i], r: L[j] }, ziel = Math.min(i, j); return L.flatMap((n, k) => (k === ziel ? [neu] : k === i || k === j ? [] : [n])); };
export const loese = (L, q) => L.flatMap(n => (!istSack(n) && n.q === q ? [n.l, n.r] : [n]));
export const lastVon = (L, wer) => L.findIndex(n => (typeof wer === 'number' ? balken(n).some(b => b.q === wer) : blaetter(n).includes(wer)));
// Ist ein gespeicherter Stand brauchbar? Jeder Sack genau einmal, jedes Querholz höchstens einmal
export const gueltig = L => { try { const s = L.flatMap(blaetter).sort().join(''), q = L.flatMap(balken).map(b => b.q); return s === Object.keys(SAECKE).sort().join('') && new Set(q).size === q.length && q.every(x => x >= 0 && x < 4); } catch (e) { return false; } };
export const muster = () => { const k = (q, l, r) => ({ q, l, r }); return [k(3, k(1, 'A', k(0, 'B', 'R')), k(2, 'N', 'E'))]; }; // Annas Baum

// Was der Knopf „Band messen“ sagt, wenn alles an einem Haken hängt
export function pruefeBaum(baum) { const n = laenge(baum); return n === HUELSE ? { ok: true, n } : { ok: false, n, sig: String(n), msg: `Dein Band misst ${n} Bit, es geht mit ${HUELSE}. Ein Querholz zählt mit seiner Summe.` }; }
// gut = so viele Buchstaben stimmen von vorn, sie bleiben stehen
export function pruefeLosung(text) { if (text === LOSUNG) return { ok: true }; let i = 0; while (text[i] === LOSUNG[i]) i++; return { ok: false, gut: i, sig: text, msg: `Buchstabe ${i + 1} passt nicht. Nach jedem Sack wieder oben beginnen.` }; }
// Annas 28 Buchstaben in fester, gemischter Folge für das lange Band
export const BRIEF = 'ENAERNEBNREANEAERNENEABERNEA';
