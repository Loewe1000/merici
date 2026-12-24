// Regeln der Gewölbe als reine Funktionen, ohne three.js. Prüfen: node src/raum/gewoelbe_regeln.js
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', mod = (a, n) => ((a % n) + n) % n;
export const schiebe = (s, k) => [...s].map(c => (AZ.includes(c) ? AZ[mod(AZ.indexOf(c) + k, 26)] : c)).join('');

// ---------------------------------------------------------------- Spaltentausch
// Rang je Buchstabe des Schlüsselworts nach dem Alphabet, bei Gleichstand von links: KAMIN → 3 1 4 2 5
export const raenge = wort => { const o = [...wort].map((c, i) => [c, i]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])), r = []; o.forEach(([, i], n) => (r[i] = n + 1)); return r; };
export function verschicke(text, wort) { const n = wort.length, t = [...text]; while (t.length % n) t.push('X'); const r = raenge(wort), out = []; r.forEach((k, s) => (out[k - 1] = t.filter((c, i) => i % n === s).join(''))); return out; }
export const zeilen = (spalten, folge) => [...spalten[0]].map((_, z) => folge.map(f => spalten[f][z]).join(''));

export const WORT = 'KAMIN', REGALE = ['WNETEH', 'ISFERS', 'ZIUIRC', 'EKNTIT', 'LFMDEX'];
export const FOLGE = raenge(WORT).map(r => r - 1), START = [1, 4, 0, 3, 2], KRUEGE = [2, 5, 3], KRUGMAX = 6, ORTE = ['LINKS', 'MITTE', 'RECHTS']; // Folge: welches Regal steht an Platz 1, 2 … von links
// nummern = was unter K A M I N eingestellt ist, 0 heißt noch leer. Es kommt keine Auskunft, welche Tafel falsch ist, nur worauf es ankommt
export function pruefeNummern(nummern) {
  const soll = raenge(WORT); if (nummern.some(n => !n)) return { ok: false, leer: true, msg: 'Über jedem Platz fehlt noch eine Nummer.' }; if (gleich(nummern, soll)) return { ok: true };
  if (new Set(nummern).size < soll.length) return { ok: false, msg: 'Jede Nummer kommt nur einmal vor.' };
  if (gleich(nummern, soll.map((_, i) => i + 1))) return { ok: false, msg: 'So stehen die Buchstaben im Wort. Gefragt ist, wie sie im Alphabet aufeinander folgen.' };
  if (gleich(nummern, soll.map(n => soll.length + 1 - n))) return { ok: false, msg: 'Das ist das Alphabet rückwärts. Fang vorn an.' };
  return { ok: false, msg: 'Das ist noch nicht die Reihenfolge des Alphabets. Geh es von A an durch und nimm nur die Buchstaben aus KAMIN.' };
}
const gleich = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// folge = Regalnummern (0 …) von links. fall: eine Reihe mit klarem Denkfehler, dazu sagt das Spiel sofort etwas, sonst erst nach mehreren Tauschen
export function pruefeRegale(folge) {
  if (gleich(folge, FOLGE)) return { ok: true }; const alt = FOLGE.map((_, i) => i), umgekehrt = alt.map(i => FOLGE.indexOf(i));
  const fall = gleich(folge, alt) ? 'So stehen die Regale nach ihrer eigenen Nummer. Es zählt aber die Zahl auf der Tafel darüber.'
    : gleich(folge, umgekehrt) ? 'Fast, aber andersherum. Die Nummer unter dem K sagt, welches Regal ganz links steht.'
    : gleich(folge, [...FOLGE].reverse()) ? 'Die Reihenfolge stimmt, aber von rechts nach links. Geschrieben wurde von links.' : '';
  return { ok: false, fall: !!fall, msg: fall || 'Noch steht nicht jede Spalte unter ihrem Buchstaben. Vergleiche die Zahlen auf den Regalen mit denen am Balken.' };
}
// kruege = Maß im linken, mittleren und rechten Krug
export function pruefeKruege(kruege) {
  if (gleich(kruege, KRUEGE)) return { ok: true }; const i = kruege.findIndex((v, n) => v !== KRUEGE[n]);
  return { ok: false, msg: gleich(kruege, [...KRUEGE].reverse()) ? 'Links und rechts gelten so, wie du vor den Fässern stehst.' : `Der ${['linke', 'mittlere', 'rechte'][i]} Krug stimmt nicht. Suche in der Botschaft das Zahlwort vor ${ORTE[i]}.` };
}

// ---------------------------------------------------------------- Belagerung
// Emil greift nachts an: acht Stunden, zwei Minuten je Schlüssel. Angreifer in der Reihenfolge der drei Fragen.
export const NACHT = 8 * 60 / 2, ANGREIFER = ['kenner', 'bund', 'brett'], ZAHLEN = [0, 4, 5, 22, 23, 25, 26, 120, 3125];
export const fakultaet = n => (n < 2 ? 1 : n * fakultaet(n - 1));
export const BURGEN = {
  skytale: { von: 2, bis: 24, schluessel: 24 - 2 + 1 }, loge: { schluessel: 0 }, caesar: { schluessel: 26 - 1 }, spalten: { n: 5, schluessel: fakultaet(5) },
};
for (const b of Object.values(BURGEN)) b.wer = b.schluessel === 0 ? 'kenner' : b.schluessel <= NACHT ? 'bund' : 'brett';
export const dauer = n => { const m = n * 2; return m < 60 ? `${m} Minuten` : `${m / 60} Stunden`; };
const ZAHLFEHLER = {
  skytale: { 22: 'Umfang 2 und Umfang 24 zählen beide mit. Zähle noch einmal nach.', 4: 'Vier wäre ein einzelner Umfang. Emil weiß nicht, welcher stimmt, und muss jeden probieren.', 25: '25 ist die Zahl der Buchstaben. Gefragt ist, wie viele Umfänge möglich sind.' },
  loge: { 26: 'Es gibt 26 Zeichen, aber nur eine Tabelle. Alle benutzen dieselbe.', '*': 'Die Zeichentafel ist für alle gleich. Welchen Schlüssel soll Emil da probieren?' },
  caesar: { 26: 'Eine der 26 Verschiebungen verschiebt um null. Dann stünde der Klartext schon da.' },
  spalten: { 5: 'Fünf Spalten gibt es. Gefragt ist, in wie vielen Reihenfolgen man sie verschicken kann.', 25: 'Fünf mal fünf stimmt nicht: Für die zweite Stelle sind nur noch vier Spalten übrig.', 3125: 'So käme dieselbe Spalte mehrmals dran. Jede wird nur einmal verschickt.' },
};
export function belagere(burg, wer, zahl) {
  const b = BURGEN[burg], hat = zahl !== null && zahl !== undefined; if (!wer && !hat) return { ok: false, leer: true, msg: 'Vor dieser Burg steht noch niemand. Stelle einen Angreifer und eine Schlüsselzahl auf.' };
  if (!wer) return { ok: false, leer: true, msg: 'Es fehlt noch, wer angreift.' }; if (!hat) return { ok: false, leer: true, msg: 'Es fehlt noch die Zahl der Schlüssel.' };
  if (zahl !== b.schluessel) { const f = ZAHLFEHLER[burg]; return { ok: false, msg: f[zahl] || f['*'] || 'Mit dieser Zahl verrechnet sich der Angreifer. Wie viele Schlüssel gibt es hier wirklich?' }; }
  if (wer === b.wer) return { ok: true, msg: b.schluessel ? `${b.schluessel} Schlüssel, höchstens ${dauer(b.schluessel)}. Die Burg fällt noch in dieser Nacht.` : 'Wer die Zeichentafel kennt, liest sofort mit. Einen Schlüssel gibt es nicht.' };
  if (wer === 'kenner') return { ok: false, msg: 'Der Kenner kennt das Verfahren, aber nicht den Schlüssel. Er steht vor dem Tor und wartet.' };
  if (wer === 'bund') return { ok: false, msg: 'Null Schlüssel und ein ganzer Schlüsselbund? Hier genügt schon jemand, der das Verfahren kennt.' };
  return { ok: false, msg: burg === 'loge' ? 'Das Zählbrett käme auch hinein. Aber einer ist hier schon vorher am Ziel.' : burg === 'caesar' ? `Zählen klappt auch, aber die zweite Frage kommt zuerst: ${b.schluessel} Schlüssel sind in ${dauer(b.schluessel)} durch.` : 'Hier wechseln nur die Plätze. Alle Buchstaben sind noch da, das Zählen verrät keine Reihenfolge.' };
}

// ---------------------------------------------------------------- Prüfung in node
if (typeof process !== 'undefined' && process.argv && process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const { readFileSync } = await import('node:fs'), SUBST = readFileSync(new URL('../content.js', import.meta.url), 'utf8').match(/SUBST = '(.*?)'/)[1]; let n = 0; const ist = (a, b, w) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { console.error('FALSCH', w, JSON.stringify(a), 'statt', JSON.stringify(b)); process.exitCode = 1; } };
  ist(REGALE, ['WNETEH', 'ISFERS', 'ZIUIRC', 'EKNTIT', 'LFMDEX'], 'Regale'); ist(WORT, 'KAMIN', 'Wort'); ist(KRUEGE, [2, 5, 3], 'Krüge'); ist(verschicke('ZWEILINKSFUENFMITTEDREIRECHTS', WORT), REGALE, 'Klartext verschlüsselt'); ist(zeilen(REGALE, FOLGE).join(''), 'ZWEILINKSFUENFMITTEDREIRECHTSX', 'zurück gelesen');
  ist(FOLGE.map(i => i + 1), [3, 1, 4, 2, 5], 'Folge'); ist(verschicke('TREFFENUMACHTUHR', 'BURG'), ['TFMT', 'FUHR', 'ENCH', 'REAU'], 'Muster BURG auf dem Zettel'); ist(verschicke('WACHEKOMMTUMZEHN', 'TURM'), ['HMMN', 'COUH', 'WEMZ', 'AKTE'], 'Beispiel TURM');
  ist(schiebe('SCHLUESSEL KAMIN', 11), 'DNSWFPDDPW VLXTY', 'Truhe'); ist(schiebe('DNSWFPDDPW VLXTY', -11), 'SCHLUESSEL KAMIN', 'Truhe zurück'); ist(START.slice().sort(), [0, 1, 2, 3, 4], 'Start vollständig'); ist(pruefeRegale(START).ok, false, 'Start ist nicht gelöst');
  ist([pruefeRegale(FOLGE), pruefeKruege(KRUEGE)], [{ ok: true }, { ok: true }], 'gelöst'); ist(new Set([...[[0, 1, 2, 3, 4], [1, 3, 0, 2, 4], [...FOLGE].reverse(), [0, 2, 1, 3, 4], [2, 1, 0, 3, 4]].map(pruefeRegale), ...[[3, 5, 2], [0, 0, 0], [2, 3, 5], [2, 5, 1]].map(pruefeKruege)].map(r => r.msg)).size, 8, 'acht eigene Meldungen');
  ist([[3, 1, 4, 2, 5], [3, 1, 4, 2, 0], [3, 1, 4, 2, 2], [1, 2, 3, 4, 5], [3, 5, 2, 4, 1], [2, 1, 4, 3, 5]].map(n => pruefeNummern(n).ok), [true, false, false, false, false, false], 'Nummern'); ist(new Set([[3, 1, 4, 2, 0], [3, 1, 4, 2, 2], [1, 2, 3, 4, 5], [3, 5, 2, 4, 1], [2, 1, 4, 3, 5]].map(n => pruefeNummern(n).msg)).size, 5, 'fünf Meldungen zu den Nummern');
  const alle = Object.keys(BURGEN).map(b => ANGREIFER.flatMap(w => ZAHLEN.filter(z => belagere(b, w, z).ok).map(z => w + z))); ist(alle, [['bund23'], ['kenner0'], ['bund25'], ['bund120']], 'je Burg genau eine Lösung'); for (const b in BURGEN) for (const w of [null, ...ANGREIFER]) for (const z of [null, ...ZAHLEN]) { const r = belagere(b, w, z); if (!r.msg || /undefined|NaN/.test(r.msg)) ist(r.msg, 'Text', b + w + z); }
  ist([23, 25, 120].map(dauer), ['46 Minuten', '50 Minuten', '4 Stunden'], 'Dauer'); const g = [...SUBST].filter(c => AZ.includes(c)); ist(g.length, 386, 'Eulentafel, Länge'); const z = {}; for (const c of g) z[c] = (z[c] || 0) + 1; ist(Object.entries(z).sort((a, b) => b[1] - a[1]).slice(0, 5).map(q => q[0]).join(''), 'IDUQG', 'Eulentafel, häufigste fünf'); console.log(process.exitCode ? 'mit Fehlern' : `${n} Prüfungen in Ordnung`);
}
