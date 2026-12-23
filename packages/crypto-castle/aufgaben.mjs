// Schreibt die Aufgaben der vier Bereiche für Merici: node packages/crypto-castle/aufgaben.mjs (mit --pruefe: nur vergleichen).
// Merici lädt den Code des Spiels nicht. Server und Oberfläche brauchen nur, welche Aufgaben ein Bereich hat und in welcher Reihenfolge.
// Ändert sich die Auswahl (k) eines Bereichs, bleiben alte Spielstände gültig: gelöste Aufgaben zählen, neue sind offen.
import { readFileSync, writeFileSync } from 'node:fs';
const { baue, leseWahl, FOLGE } = await import('./spiel/src/chapters.js'), { SCHRITTE_RAUM } = await import('./spiel/src/inhalt/index.js');
const BEREICHE = { 'burg-turm': { k: 'c12345' }, 'burg-hof': { k: 's12' }, 'burg-gruft': { k: 'a123' }, 'burg-hoehle': { k: 'c12345-s12-a123-f2', g: 'csa' } };
const ZIEL = new URL('../kurse/src/burg/aufgaben.generated.ts', import.meta.url);
const daten = Object.fromEntries(Object.entries(BEREICHE).map(([id, { k, g = '' }]) => {
  const w = leseWahl(k, g), plan = n => baue(w, { schritte: SCHRITTE_RAUM, blatt: 'qr', n }), B = plan(new Set(FOLGE));
  return [id, { k, g, neu: B.min, ueben: plan(new Set()).min, fundstuecke: B.blaetter, aufgaben: B.steps.map(s => ({ id: s.id, name: s.name, loest: s.done, ...(s.frei ? { freiwillig: true } : {}) })) }];
}));
const text = `// Erzeugt von packages/crypto-castle/aufgaben.mjs, nicht von Hand ändern.
export interface BurgAufgabe { id: string; name: string; /** Schlösser und Wappen („frag:…“), die danach offen sind */ loest: string[]; freiwillig?: boolean }
/** k und g: Auswahl im Spiel; neu und ueben: geschätzte Minuten; fundstuecke: Nummern der Blätter zum Ausfüllen */
export interface BurgBereich { k: string; g: string; neu: number; ueben: number; fundstuecke: string[]; aufgaben: BurgAufgabe[] }
export const BURG_BEREICHE = ${JSON.stringify(daten, null, 2)} satisfies Record<string, BurgBereich>;
export type BurgBereichId = keyof typeof BURG_BEREICHE;
`;
if (process.argv.includes('--pruefe')) { let alt = ''; try { alt = readFileSync(ZIEL, 'utf8'); } catch { /* fehlt */ } if (alt !== text) { console.error('aufgaben.generated.ts ist veraltet: node packages/crypto-castle/aufgaben.mjs'); process.exit(1); } console.log('aufgaben.generated.ts ist aktuell'); }
else { writeFileSync(ZIEL, text); for (const [id, d] of Object.entries(daten)) console.log(id, d.aufgaben.length, 'Aufgaben,', d.neu, 'min neu,', d.ueben, 'min üben,', d.fundstuecke.join(' '), '|', d.aufgaben.map(a => a.name + (a.freiwillig ? '*' : '')).join(' · ')); }
