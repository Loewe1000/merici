// Schreibt Themen und Aufgaben der vier Bereiche für Merici: node packages/crypto-castle/aufgaben.mjs (mit --pruefe: nur vergleichen).
// Merici lädt den Code des Spiels nicht. Der Server braucht nur, welche Themen es gibt und welche Aufgaben, Minuten und Fundstücke zu einer Auswahl gehören.
// Jede mögliche Auswahl steht darin, die Regeln dafür kennt nur das Spiel. Ändert sich die Auswahl einer Klasse, bleiben Spielstände gültig: Gelöstes zählt, Neues ist offen.
import { readFileSync, writeFileSync } from 'node:fs';
const { baue, blattFuer, leseWahl, wahlCode, FOLGE, KAPITEL } = await import('./spiel/src/chapters.js'), { SCHRITTE_RAUM } = await import('./spiel/src/inhalt/index.js');
const STANDARD = 'c12345-s124-a123'; // Themen, solange die Lehrkraft nichts eingestellt hat
const BEREICHE = { 'burg-turm': 'cod', 'burg-hof': 'sym', 'burg-gruft': 'asy', 'burg-hoehle': null }; // null: Finale mit den Themen der anderen
const ZIEL = new URL('../kurse/src/burg/aufgaben.generated.ts', import.meta.url);

const plan = (w, n) => baue(w, { schritte: SCHRITTE_RAUM, blatt: 'qr', n }), alle = new Set(FOLGE);
/** Alle gültigen Auswahlen eines Kapitels, z. B. c1, c12, c123 … */
const auswahlen = k => { const ms = Object.keys(KAPITEL[k].module); return [...new Set(Array.from({ length: 1 << ms.length }, (_, b) => wahlCode(leseWahl(KAPITEL[k].kz + ms.filter((_, i) => b >> i & 1).join('')))))].sort(); };
const mitHoehle = () => FOLGE.reduce((bisher, k) => bisher.flatMap(l => [l, ...auswahlen(k).map(x => [...l, x])]), [[]]).filter(l => l.length).map(l => l.join('-')).sort();

const daten = Object.fromEntries(Object.entries(BEREICHE).map(([id, k]) => {
  const aufgaben = [], plaene = new Map();
  for (const wahl of k ? auswahlen(k) : mitHoehle()) {
    const w = leseWahl(k ? wahl : wahl + '-f2', k ? '' : wahl.replace(/[^csa]/g, '')), B = plan(w, alle);
    const liste = B.steps.filter(s => !s.frei).map(s => { let i = aufgaben.findIndex(a => a.id === s.id); if (i < 0) i = aufgaben.push({ id: s.id, name: s.name, loest: s.done, ...(k ? { thema: KAPITEL[k].kz + s.m } : {}) }) - 1; return i; });
    const p = JSON.stringify({ neu: B.min, ueben: plan(w, new Set()).min, fundstuecke: B.blaetter.map(nr => blattFuer(nr, w)), aufgaben: liste });
    plaene.set(p, [...(plaene.get(p) || []), wahl]);
  }
  const min = Object.fromEntries(k ? plan(leseWahl(KAPITEL[k].kz + Object.keys(KAPITEL[k].module).join('')), alle).steps.map(s => [s.id, s.min]) : []);
  const themen = k ? Object.entries(KAPITEL[k].module).map(([m, M]) => ({ id: KAPITEL[k].kz + m, name: M.name, minuten: aufgaben.filter(a => a.thema === KAPITEL[k].kz + m).reduce((s, a) => s + min[a.id], 0), ...(M.pflicht ? { pflicht: true } : {}), ...(M.braucht ? { braucht: M.braucht.map(n => KAPITEL[k].kz + n) } : {}) })) : [];
  const fest = k ? KAPITEL[k].weg : 0;
  // Die Oberfläche rechnet die Minuten einer Auswahl aus den Themen zusammen
  if (k) for (const [p, wahlen] of plaene) for (const wahl of wahlen) { const s = fest + themen.filter(t => wahl.includes(t.id[1])).reduce((a, t) => a + t.minuten, 0); if (s !== JSON.parse(p).neu) throw new Error(`${wahl}: ${s} statt ${JSON.parse(p).neu} Minuten`); }
  return [id, { fest, themen, aufgaben: aufgaben.map(({ thema, ...a }) => a), plaene: [...plaene].map(([p, wahlen]) => ({ ...JSON.parse(p), wahlen: wahlen.join(' ') })) }];
}));
const zeilen = l => (l.length ? `[\n${l.map(x => `      ${JSON.stringify(x)},\n`).join('')}    ]` : '[]');
const text = `// Erzeugt von packages/crypto-castle/aufgaben.mjs, nicht von Hand ändern.
import type { BurgBereichId } from "./ids.ts";
import type { BurgBereichDaten } from "./stand.ts";

export const BURG_STANDARD = ${JSON.stringify(STANDARD)};
export const BURG_BEREICHE: Record<BurgBereichId, BurgBereichDaten> = {
${Object.entries(daten).map(([id, d]) => `  ${JSON.stringify(id)}: {\n    fest: ${d.fest},\n    themen: ${zeilen(d.themen)},\n    aufgaben: ${zeilen(d.aufgaben)},\n    plaene: ${zeilen(d.plaene)},\n  },\n`).join('')}};
`;
if (process.argv.includes('--pruefe')) { let alt = ''; try { alt = readFileSync(ZIEL, 'utf8'); } catch { /* fehlt */ } if (alt !== text) { console.error('aufgaben.generated.ts ist veraltet: node packages/crypto-castle/aufgaben.mjs'); process.exit(1); } console.log('aufgaben.generated.ts ist aktuell'); }
else { writeFileSync(ZIEL, text); for (const [id, d] of Object.entries(daten)) console.log(id, d.themen.map(t => `${t.name} ${t.minuten} min`).join(' · '), '|', d.plaene.length, 'Pläne für', d.plaene.reduce((n, p) => n + p.wahlen.split(' ').length, 0), 'Auswahlen'); }
