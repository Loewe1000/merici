// knobel-k11-faktor: Durch die Ringe. Wer die Nullstellen setzt, lenkt den ganzen Graphen. Er soll an allen Ringstellen gleich hoch sein, wie hoch, bleibt offen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { produkt, RAND } from "@schule/luecken/src/content/knobel/nullstellen";
import type { RingeBrett, RingeStand } from "@schule/luecken/src/content/knobel/art-ringe";
import type { Level, Rng } from "../../types";
import { merke } from "../knobel-k5-raetsel/suche";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { coin, type Draft, fmt, pick, raetselBlock, randInt } from "../util-knobel5";

/** Ringstellen; in Stufe 1 die feste Nullstelle; alle Nullstellen einer Lösung. Je Zeichen eine Stelle, 0 = −8, 8 = 0, g = 8 */
const RAETSEL: Record<Level, string> = {
  1: `
    09f:7:17g, 09d:4:34f, 0bc:f:26f, 68g:4:4ce, 45g:a:1ae, 18f:0:0bd, 07f:3:33g, aef:b:bcg, 17g:f:09f, 26g:0:0ae, 24f:7:07e, bcg:a:aef, 9de:f:abf,
    abf:9:9de, 07e:4:24f, 7cf:9:99g, 5ac:d:68d, 7af:6:6dd, 4bf:5:59g, 29a:c:45c, 3cd:9:49f, 459:3:378, 267:8:348, 35a:9:279, 17a:b:25b, 38e:c:2bc,
    36c:b:28b, 89g:e:6de`,
  2: `
    189:34b, 38g:2af, 168:249, 38b:55c, 18c:26d, 23a:078, 126:045, 138:057, 149:077, 5be:69f, 378:459, 37e:29d, 0ae:26g, 16c:09a, 2bc:38e, 45f:1bc,
    47d:39c, 08d:16e, 08a:24c, 0ab:34e, 19g:0dd, 47g:2be, 67g:4af, 35g:0bd, 26f:0bc, 1ce:29g, 2be:47g, 06b:23c`,
  3: `
    2569:3388, 39ag:46df, 28ag:44ee, 239a:166b, 24df:16bg, 269d:34bc, 24bd:178e, 56de:48bf, 16bg:24df, 14cf:079g, 079g:14cf, 9cdg:aaff, 0347:1166,
    56cd:499e, 289f:35ce, 068e:22cc, 48bf:56de, 35ce:289f, 129a:047b, 05af:13ce, 13ce:05af, 367a:4499, 78ef:6bbg, 37ae:45cd, 178e:24bd, 13ac:067d,
    179f:33dd, 45cd:37ae`,
};
const stellen = (s: string) => [...s].map((z) => parseInt(z, 36) - RAND);

/** alle Nullstellenmengen mit gleicher Höhe an allen Ringstellen, nicht 0 */
const suche = merke((json: string): number[][] => {
  const { ringe, anzahl, fest } = JSON.parse(json) as RingeBrett, out: number[][] = [];
  const rec = (l: number[], ab: number) => {
    if (l.length === anzahl) { const h = produkt(l, ringe[0]); if (h !== 0 && ringe.every((x) => produkt(l, x) === h) && (fest === undefined || l.includes(fest))) out.push([...l]); return; }
    for (let a = ab; a <= RAND; a++) { l.push(a); rec(l, a); l.pop(); }
  };
  rec([], -RAND);
  return out;
});
/** Koeffizienten von (x − a) · (x − b) · …, höchste Potenz zuerst */
const ausmultipliziert = (l: readonly number[]): number[] => l.reduce<number[]>((k, a) => [...k, 0].map((c, i) => c - (i ? a * k[i - 1] : 0)), [1]);
const HOCH = ["", "x", "x²", "x³", "x⁴"];
const summe = (k: readonly number[]): string => k.map((c, i) => { const p = k.length - 1 - i, b = Math.abs(c); return c === 0 ? "" : `${i ? (c < 0 ? " − " : " + ") : ""}${b === 1 && p ? "" : b}${HOCH[p]}`; }).join("");
const klammern = (l: readonly number[]): string => [...l].sort((a, b) => a - b).map((a) => (a ? `(x ${a < 0 ? "+" : "−"} ${Math.abs(a)})` : "x")).join(" · ");
const ZAHL = ["", "", "zwei", "drei", "vier"];

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(":").map(stellen), alles = teile.flat(), quer = coin(rng) ? -1 : 1, werte = alles.map((x) => quer * x);
  // verschoben bleibt es dasselbe Rätsel mit anderen Zahlen
  const um = randInt(rng, -RAND - Math.min(...werte), RAND - Math.max(...werte)), d = (l: number[]) => l.map((x) => quer * x + um).sort((a, b) => a - b), ringe = d(teile[0]), n = ringe.length, fest = level === 1 ? d(teile[1])[0] : undefined;
  const brett: RingeBrett = { art: "ringe", ringe, anzahl: n, ...(fest === undefined ? {} : { fest }) }, alle = suche(JSON.stringify(brett)), eigen = pick(rng, alle);
  const ohne = (l: number[]) => { if (fest === undefined) return l; const i = l.indexOf(fest); return l.filter((_, k) => k !== i); }, stand = (l: number[]): RingeStand => ({ art: "ringe", nullstellen: ohne(l) });
  // die Stelle, die in den meisten Lösungen steckt
  const eine = (l: number[]) => [...ohne(l)].sort((a, b) => alle.filter((q) => ohne(q).includes(b)).length - alle.filter((q) => ohne(q).includes(a)).length)[0];
  const drei = tippDrei(alle, eigen, stand, (l) => `Eine Nullstelle liegt bei ${fmt(eine(l))}.`, (l) => `Bei einer Lösung liegt eine Nullstelle bei ${fmt(eine(l))}.`), s = ringe.reduce((a, b) => a + b, 0), hoehe = produkt(eigen, ringe[0]);
  return knobelAufgabe({
    frage: `${n === 3 ? "Drei" : "Vier"} Ringe hängen an einer waagerechten Stange. ${fest === undefined ? `Setze ${ZAHL[n]} Nullstellen` : `Setze zwei Nullstellen zu der festen bei ${fmt(fest)} dazu`}, sodass der Graph durch alle Ringe läuft.`,
    regelzeile: "Nullstellen dürfen zusammenfallen, dafür zweimal antippen. Die Stange rutscht auf jede Höhe, nur nicht auf die x-Achse.",
    brett, regeln: [{ r: "ringe.durch" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      "Stelle dir vor, die Stange läge auf der x-Achse. Welche Nullstellen hätte der Graph? Was ändert sich, wenn sie höher rutscht?",
      `Nach oben oder unten schieben ändert nur die letzte Zahl im Term. Die Summe der Nullstellen bleibt also ${fmt(s)}, wie bei den Ringstellen.`,
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      { titel: "Die Stange auf die x-Achse legen", text: "Schiebe den Graphen in Gedanken so weit, dass die Stange auf der x-Achse liegt. Dann sind die Ringstellen selbst die Nullstellen. Der verschobene Graph gehört also zu:", rechnung: [klammern(ringe), `= ${summe(ausmultipliziert(ringe))}`] },
      { titel: "Was gleich bleibt", text: `Beim Verschieben ändert sich nur die letzte Zahl. Gesucht sind ${ZAHL[n]} ganze Nullstellen, die sonst dasselbe ergeben. Zusammengezählt ergeben sie also so viel wie die Ringstellen, nämlich ${fmt(s)}.` },
      { titel: "Passende Nullstellen", text: `Es ${alle.length > 1 ? "passen zum Beispiel" : "passen"} ${reihung(eigen.map((x) => fmt(x)))}:`, rechnung: [klammern(eigen), `= ${summe(ausmultipliziert(eigen))}`] },
      { titel: "Höhe der Stange", text: `Die letzten Zahlen unterscheiden sich um ${Math.abs(hoehe)}. Die Stange hängt auf der Höhe ${fmt(hoehe)}.` },
    ],
    ueberraschungen: [
      { wenn: [{ r: "ringe.unten" }], text: `Schiebe den Graphen um {1} nach oben, und seine Nullstellen liegen genau bei ${reihung(ringe.map((x) => fmt(x)))}.`, werte: [{ m: "ringe.weit" }] },
      { text: `Schiebe den Graphen um {1} nach unten, und seine Nullstellen liegen genau bei ${reihung(ringe.map((x) => fmt(x)))}.`, werte: [{ m: "ringe.weit" }] },
    ],
  });
}

export const durchDieRinge = raetselBlock("knobel-k11-faktor", erzeuge);
