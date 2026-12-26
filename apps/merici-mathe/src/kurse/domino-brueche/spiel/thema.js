// Thema „Brüche und Dezimalzahlen“ (Klasse 6). Terme: 6/8, 1 1/4, 0,75, 0,(3), 75%, 3:4. Wert immer gekürzt: 3/4, 1 1/4 oder 2.
import { alsBruch, zahlwert } from "../../maulwurf-domino/spiel/formel.js";
import { neben, zeichenBild } from "../../maulwurf-domino/spiel/pixelbild.js";
import { satzHtml } from "../../maulwurf-domino/spiel/schrift.js";

const ggT = (a, b) => (b ? ggT(b, a % b) : a);
function kuerze(z, n) {
  const g = ggT(z, n);
  return n === g ? String(z / g) : `${z / g}/${n / g}`;
}
/** Bruch über 1 als gemischte Zahl, der Nenner bleibt: 125/100 → 1 25/100 */
const gemischt = (z, n) => (z < n ? `${z}/${n}` : z % n ? `${Math.floor(z / n)} ${z % n}/${n}` : String(z / n));
const wert = (text) => gemischt(...alsBruch(zahlwert(text)));
/** Zwischenschritte je Schreibweise. kurz: 40 % gleich als Zehntel, 0,50 = 0,5 = 1/2, Kürzen im Kopf */
function schritte(text, kurz) {
  let m;
  if ((m = /^(\d+)\/(\d+)$/.exec(text))) {
    const g = ggT(+m[1], +m[2]);
    if (+m[1] > +m[2]) return [kuerze(+m[1], +m[2])];
    return kurz || g === 1 ? [] : [`(${m[1]}:${g})/(${m[2]}:${g})`];
  }
  if ((m = /^(\d+):(\d+)$/.exec(text))) return [`${m[1]}/${m[2]}`, kuerze(+m[1], +m[2])];
  if ((m = /^(\d+),\((\d)\)$/.exec(text))) return [":", "/"].map((zeichen) => alsBruch(zahlwert(text)).join(zeichen));
  if ((m = /^(\d+),(\d)0$/.exec(text))) return [`${m[1]},${m[2]}`, ...(kurz ? [] : [`${+(m[1] + m[2])}/10`])];
  if ((m = /^(\d+),(\d+)$/.exec(text))) return [gemischt(+(m[1] + m[2]), 10 ** m[2].length)];
  if ((m = /^(\d+)%$/.exec(text))) {
    if (+m[1] % 100 === 0) return [`${m[1]}/100`];
    const zehntel = +m[1] % 10 ? [] : [gemischt(m[1] / 10, 10)];
    return kurz && zehntel.length ? zehntel : [gemischt(+m[1], 100), ...zehntel];
  }
  return [];
}
const kette = (text, kurz) => [...new Set([text, ...schritte(text, kurz), wert(text)])];

/** Fehlvorstellung: Muster → falscher Term, alles andere rechnet das Kind richtig */
const irrt = (...regeln) => (text) => {
  for (const [muster, falsch] of regeln) {
    const m = muster.exec(text);
    if (m) return wert(falsch(...m.slice(1)) ?? text);
  }
  return wert(text);
};
/** Zähler und Nenner hinter das Komma: 2/5 = 0,25, ein Zähler 1 fällt weg: 1/5 = 0,5. Zehntel und Hundertstel kennt das Kind */
const hinters = (g, z, n) => (/^10+$/.test(n) ? undefined : `${g},${z === "1" ? "" : z}${n}`);

/** Prozentzeichen aus kleinen Steinen, so hoch wie die Ziffern */
const PROZENT = ["ww...ww", "ww..ww.", "....ww.", "...ww..", "..ww...", ".ww..ww", "ww...ww"];

export const THEMA = {
  wert,
  kette,
  /** Tipp zu 40 % und 0,40: nur Hundertstel, die Zehntel stehen im selben Level schon auf Steinen */
  ansatz(text) {
    const m = /^(\d+)(?:%|,(\d0)$)/.exec(text);
    return m && (m[2] ? [gemischt(+(m[1] + m[2]), 100)] : m[1] % 100 ? [gemischt(+m[1], 100)] : null);
  },
  irrtuemer: {
    /** oben und unten gleich viel abziehen: 6/8 = 4/6. Hundertstel schreibt das Kind als Dezimalzahl */
    minus: irrt([/^(\d+)\/(\d+)$/, (z, n) => (n === "100" ? undefined : +z < +n ? `1/${n - z + 1}` : `${z - n + 1}/1`)]),
    /** Komma als Bruchstrich: 1/5 = 0,5  2/5 = 0,25  1 1/4 = 1,4 */
    komma: irrt([/^(\d+)\/(\d+)$/, (z, n) => (+z < +n ? hinters(0, z, n) : undefined)], [/^(\d+) (\d+)\/(\d+)$/, hinters]),
    /** Zehntel und Hundertstel verwechselt: 0,5 = 5 %  0,05 = 50 %  0,2 = 2/100 */
    stelle: irrt([/^0,(\d)$/, (d) => `${d}/100`], [/^0,0(\d)$/, (d) => `${d}/10`]),
    /** Prozentzahl hinter das Komma: 5 % = 0,5 */
    prozent: irrt([/^(\d)%$/, (d) => `0,${d}`]),
    /** größere durch kleinere Zahl: 4 : 5 = 5/4 */
    vertauscht: irrt([/^(\d+):(\d+)$/, (a, b) => `${Math.max(a, b)}/${Math.min(a, b)}`]),
    /** nach der ersten Stelle abgebrochen: 1 : 3 = 0,3 */
    abgebrochen: irrt([/^(\d+),\((\d)\)$/, (g, d) => `${g},${d}`],
      [/^(\d+):(\d+)$/, (a, b) => (100 % (b / ggT(+a, +b)) ? `${Math.floor((10 * a) / b)}/10` : undefined)]),
  },
  karten: {
    komma: { text: "Neu sind Dezimalzahlen. Schreib sie als Zehntel oder Hundertstel, dann kürze:", zeige: "0,4" },
    prozent: { text: "Neu sind Prozente. Prozent heißt Hundertstel:", zeige: "25%" },
    mehr: { text: "Neu sind Werte über 1. Ein Ganzes sind 100 %, 125 % sind also mehr:", zeige: "125%" },
    geteilt: { text: "Neu sind Quotienten. Schreib sie als Bruch, die erste Zahl kommt nach oben:", zeige: "6:8" },
    periode: { text: "Neu sind periodische Dezimalzahlen. Der Strich heißt: Die 3 kommt immer wieder. Das passiert beim Teilen:", zeige: "0,(3)" },
  },
  tracht: { weste: 0x4f8f5b, tief: 0x35673f, fliege: 0xe0a53a },
  einfuehrung: { level: "bruchdomino-1", grund: () => satzHtml("Weil 8 und 10 durch 2 teilbar sind, gilt:") },
  bild: (nr) => neben(zeichenBild([10, 20, 25, 40, 50, 60, 75, 80, 100][Math.min(nr, 9) - 1]), PROZENT),
  brueche: true,
};
