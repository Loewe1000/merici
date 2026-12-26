// Alle Sätze des Spiels an einer Stelle. Kurz, sachlich, mit Zahlen.
import { formel, op } from "../../spielwerk/satz.js";
import { begruende, passt, regelWort, STRAFE } from "./regeln.js";

/** Aufschrift einer Regel: „3“ oder „3, nicht 9“ */
export const regelKurz = (regel) => regel.replace(/(\d+)-(\d+)/, "$1, nicht $2");
export const portionen = (n) => `${n} ${n === 1 ? "Portion" : "Portionen"}`;
/** Rechnungen im Satz in der Matheschrift, brechen nicht um */
export const setze = (text) => text.replace(/\d+(?: [+·] \d+)+(?: = \d+)?/g, (t) => formel(t.replace(/ ([+·=]) /g, (_, z) => op(z))));

/** „Muff spuckt 110 aus, aber 110 endet auf 0 und ist darum durch 2 teilbar.“ Beginnt mit dem Tipp, den das Kind genannt hat. */
const widerlegt = (name, e) => `${name} ${e.frisst ? `frisst ${e.zahl}` : `spuckt ${e.zahl} aus`}, aber ${setze(begruende(e.tipp, e.zahl))}`;
export const anf = (regel) => `„durch ${regelKurz(regel)}“`;

export const satz = {
  gefressen: (name, n) => `${name} frisst ${n}. Streiche die Regeln, zu denen ${n} nicht passt.`,
  ausgespuckt: (name, n) => `${name} spuckt ${n} aus. Streiche die Regeln, zu denen ${n} passt.`,
  eine: (regel) => `Übrig ist „${regelWort(regel)}“. Ein falscher Tipp kostet ${STRAFE} Portionen.`,
  alle: () => `Keine Portion mehr. Streiche, bis eine Regel übrig bleibt.`,
  keine: () => `Du hast alle Regeln gestrichen. Tippe eine an, um sie zurückzuholen.`,
  kurz: (name, stellen, da) =>
    `${name} frisst nur Zahlen mit ${stellen} Stellen. ${stellen - da === 1 ? "Eine Ziffer fehlt" : `${stellen - da} Ziffern fehlen`} noch.`,
  zuerst: (regel) => `Zuerst fällt ${anf(regel)} weg. Tippe diese Regel an.`,
  richtig: (name, regel, weiter) =>
    `Stimmt. ${name} frisst nur Zahlen, die ${regelWort(regel)} teilbar sind.${weiter ? " Kein anderer Gast hat diese Regel." : ""}`,
  holt: (name, tipp) => `${anf(tipp)} ist nicht die Regel von ${name}. Jetzt probiert ${name} selbst eine Zahl.`,
  falsch: (name, e) => `<span class="lang">Nicht ${anf(e.tipp)}. ${widerlegt(name, e)}</span>`,
};
/** Ergebnis nach dem letzten falschen Tipp: was war falsch, was hat es gekostet, was wäre richtig gewesen */
export const verloren = (name, regel, e, allein) => {
  const rest = !e.hatte ? "du hattest keine mehr" : e.hatte < STRAFE ? `du hattest nur noch ${e.hatte}` : `und du hattest noch ${STRAFE}`;
  return [
    `Dein letzter Tipp war ${anf(e.tipp)}. ${widerlegt(name, e)}`,
    `Ein falscher Tipp kostet ${STRAFE} Portionen, ${rest}.`,
    `${name} frisst nur Zahlen, die ${regelWort(regel)} teilbar sind. ` +
      `Beim nächsten Versuch ${allein ? `hat ${name} eine neue Regel` : "haben alle Gäste neue Regeln"}.`,
  ];
};
/**
 * Wie sicher waren die Tipps? tipps: [{ name, tipp, andere }]
 * andere = Regeln, die nach den Notizen auch noch gepasst hätten, null = der Tipp war falsch.
 * Leer, wenn jeder Tipp belegt war.
 */
export const geraten = (tipps) => {
  const falsch = tipps.filter((t) => !t.andere),
    glueck = tipps.find((t) => t.andere?.length);
  if (falsch.length) return falsch.length === 1 ? "Ein Tipp war falsch." : `${falsch.length} Tipps waren falsch.`;
  return glueck ? `Der Tipp bei ${glueck.name} war geraten. Nach deinen Notizen hätte auch ${anf(glueck.andere[0])} gepasst.` : "";
};
/** „frisst 12, denn 12 hat die Quersumme 1 + 2 = 3.“ */
export const grundSatz = (b) => (b ? `${b.frisst ? `frisst ${b.n}` : `spuckt ${b.n} aus`}, denn ${b.grund}` : "");
/** Belege aus den Notizen: je eine gefressene und eine ausgespuckte Zahl mit Grund */
export function belege(gast) {
  const waehle = (l) => [...l].sort((a, b) => String(b).length - String(a).length || b - a)[0];
  return [waehle(gast.gefressen), waehle(gast.ausgespuckt)].filter((n) => n !== undefined).map((n) => ({ n, frisst: passt(gast.regel, n),
    grund: setze(begruende(gast.regel, n)) }));
}
