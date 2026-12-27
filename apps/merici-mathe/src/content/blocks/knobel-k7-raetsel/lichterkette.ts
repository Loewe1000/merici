// knobel-rat-ungleichung: Die Lichterkette. Zahlenkarten in zwei Ungleichungen legen, bis genau die richtigen Lampen leuchten.
import { bruchKarte, legung } from "@schule/luecken/src/content/knobel";
import { erfuellt, LAMPEN, lichterBrett } from "@schule/luecken/src/content/knobel/bild-lichterkette";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe, reihenfolgen } from "../knobel-k5-raetsel/suche";
import { termAufgabe } from "./rechenkarten";

/** „Karten: Lampen, die leuchten sollen“ */
const LISTEN = [`-8 -3 3 8 11: 1 2 | -9 -3 3 4 9: -2 -1 0 | -3 -2 5 10 11: -1 0 1 | -8 -4 3 8 11: 1 2 | -9 -4 -3 4 11: -3 -2 | -3 -1 2 8 9: 0 1 | -5 -3 1 3 7: -1 0
  | -9 -4 1 5 8: -1 0 | -5 -3 2 4 7: 1 2 3 | -6 -4 1 3 5: 1 2 | -8 -1 3 7 12: 1 2 3 | -7 -4 -2 7 11: -3 -2 -1 | -9 -6 -5 9 12: -2 -1 | -9 -5 2 4 7: 1 2 3
  | -8 -1 6 7 10: -1 0 1 | -9 -7 5 7 11: -1 0 1 | -9 -4 4 9 10: -1 0 | -8 -4 -1 5 12: -2 -1 | -7 -2 5 8 10: -1 0 1 | -6 -5 7 8 11: -2 -1
  | -6 -4 -3 8 11: -3 -2 -1 | -7 -3 -2 5 10: -3 -2 | -9 -3 -1 6 9: -2 -1 | -9 -8 -2 6 7: -3 -2 | -9 -7 5 6 9: -1 0 | -5 -4 -2 7 12: -3 -2 -1
  | -9 -1 8 10 12: 0 1 | -7 -2 3 7 10: -3 -2 -1 | -8 -1 2 3 8: -2 -1 0 | -6 -1 5 8 11: 0 1`, `-4 -1 2 5 7 12: 5 | -9 -3 1 4 6 9: 1 | -9 -8 -5 -2 5 7: -1 | -7 -4 3 4 7 9: -1 | -5 -4 -2 -1 3 12: -2 | -8 -1 2 6 8 11: -5 | -9 -6 -3 1 3 4: 3
  | -5 -2 -1 4 11 12: 0 | -9 -5 1 4 7 12: -1 | -9 -8 -4 -1 2 8: -1 | -9 -7 -4 -1 3 4: -2 | -9 -3 2 3 6 10: 4 | -8 -3 -1 5 6 9: -2 | -4 -3 2 5 11 12: 1
  | -9 -6 -2 2 4 7: -3 | -9 -5 -4 -1 5 10: -2 | -2 -1 3 4 10 12: 3 | -4 -3 -1 4 9 11: 0 | -4 -3 -2 5 9 12: 2 | -6 -1 1 3 4 9: -3 | -9 -6 -1 2 3 8: 2
  | -9 -7 3 4 6 11: 2 | -9 -8 -6 -4 2 8: 3 | -8 -1 1 4 9 10: 1 | -9 -7 -3 8 9 11: 0 | -8 -7 5 6 7 12: 2 | -8 -3 -2 2 4 11: -3 | -6 -5 -1 5 7 11: 0
  | -9 -3 1 5 7 9: 4 | -5 -2 2 6 8 11: -3`, `-6 -5 2 5 9 11 12: 2 | -7 -2 1 2 5 8 10: -4 | -6 -4 -2 -1 5 9 11: -3 | -7 -6 -3 -2 5 7 12: 3 | -9 -8 -5 1 6 11 12: -4 | -6 -4 -1 2 7 9 12: -3
  | -7 -4 -2 3 6 7 8: -5 | -9 -7 -6 -5 -4 1 2: 3 | -5 -4 -3 1 4 7 9: 4 | -7 -6 -4 -3 1 9 11: 2 | -8 -4 -2 2 3 6 9: 3 | -6 -5 1 4 5 9 10: 3
  | -9 -7 -5 1 5 7 8: -3 | -6 -1 3 4 5 8 10: -5 | -9 -6 -5 -3 -1 7 11: -3 | -9 -7 -1 3 6 7 10: 4 | -8 -7 -5 -4 2 3 11: 5 | -5 -4 -2 -1 2 3 12: 4
  | -2 -1 1 3 6 8 10: 4 | -8 -6 -2 -1 2 6 7: -2 | -9 -5 -2 -1 3 5 12: -4 | -7 -6 -3 -1 3 9 11: -5 | -9 -5 -4 -2 -1 3 12: 2 | -6 -4 5 8 10 11 12: 2
  | -9 -8 -4 -3 1 9 12: -6 | -3 -2 1 5 6 7 12: 5 | -9 -3 -2 -1 5 6 10: -4 | -7 -1 1 2 7 9 10: -2 | -2 -1 2 5 10 11 12: 6 | -8 -3 -1 2 3 4 12: -5`].map((l) => l.split("|").map((s) => s.trim()));

type Zeile = number[];
const bild = (z: Zeile): number => LAMPEN.reduce((b, x, i) => b | (erfuellt(z, x) ? 1 << i : 0), 0);
/** alle Lösungen als Zeilenpaare, die mit der kleineren Zahl vor dem x zuerst */
const loesungen = merke((text: string, je: number): [Zeile, Zeile][] => {
  const [karten, lampen] = text.split(":").map((t) => t.trim().split(" ").map(Number)), soll = lampen.reduce((b, x) => b | (1 << LAMPEN.indexOf(x)), 0);
  const zeilen = reihenfolgen(karten, je).map((z) => ({ z, b: bild(z) })).filter(({ b }) => (b & soll) === soll);
  return zeilen.flatMap((p, i) => zeilen.slice(i + 1).filter((q) => (p.b & q.b) === soll && !q.z.some((k) => p.z.includes(k))).map((q): [Zeile, Zeile] => (p.z[0] < q.z[0] ? [p.z, q.z] : [q.z, p.z])));
});
const schreib = (z: Zeile): string => (z.length === 2 ? `${fmt(z[0])} · x < ${fmt(z[1])}` : `${fmt(z[0])} · x + ${z[1] < 0 ? `(${fmt(z[1])})` : fmt(z[1])} < ${fmt(z[2])}`);

function erzeuge(level: Level, rng: Rng): Draft {
  const text = pick(rng, LISTEN[level - 1]), je = level === 3 ? 3 : 2, [karten, ziel] = text.split(":").map((t) => t.trim().split(" ").map(Number)), alle = loesungen(text, je), muster = alle[0], brett = lichterBrett(karten.map((k) => bruchKarte(k)), ziel, je);
  const gleich = alle.every(([a]) => schreib(a) === schreib(muster[0])), vorn = alle.every(([a, b]) => a[0] === muster[0][0] && b[0] === muster[1][0]);
  const verrat = ([a, b]: [Zeile, Zeile]) => (je === 2 ? `${gleich ? "Eine Ungleichung heißt" : "Bei einer Lösung heißt eine Ungleichung"} ${schreib(a)}.` : vorn ? `Die Zahlen ${fmt(a[0])} und ${fmt(b[0])} stehen vor den beiden x.` : `Bei einer Lösung stehen ${fmt(a[0])} und ${fmt(b[0])} vor den beiden x.`);
  const hell = (z: Zeile) => { const an = LAMPEN.filter((x) => erfuellt(z, x)); return an.length === LAMPEN.length ? "Damit leuchten alle Lampen." : z[0] < 0 ? `Damit bleibt alles ab ${fmt(Math.min(...an))} nach rechts hell.` : `Damit bleibt alles ab ${fmt(Math.max(...an))} nach links hell.`; };
  const tipps3 = [...new Map(alle.map((l) => [verrat(l), l])).values()], uebrig = karten.length - 2 * je;
  return termAufgabe({
    frage: `Eine Lampe leuchtet, wenn ihre Zahl für x beide Ungleichungen erfüllt. Lege Karten so, dass nur ${ziel.length > 1 ? `${reihe(ziel.map(fmt))} leuchten` : `die ${fmt(ziel[0])} leuchtet`}.`,
    regelzeile: uebrig === 1 ? "Eine Karte bleibt übrig." : "Zwei Karten bleiben übrig.",
    brett, regeln: [{ r: "lampen.genau", ziel, je }], loesung: legung(brett, muster.flat()), formeln: true, ablauf: { dauer: 2.6, wann: "geloest" },
    tipps: [
      ["Welche Lampen gehen aus, wenn vor dem x eine negative Zahl steht?", "Eine Ungleichung soll links Lampen ausschalten, die andere rechts. Welche kann was?", "Ändere nur die Karte hinter dem Plus. Wohin wandert dann die Grenze?"][level - 1],
      level === 1 ? "Vor einem x muss eine negative Zahl stehen, vor dem anderen eine positive. Dann bleibt nur ein Stück in der Mitte."
        : `Vor ein x gehört eine negative Zahl, vor das andere eine positive. ${level === 2 ? "Die Grenze liegt bei der rechten Zahl geteilt durch die linke." : "Ziehe die Zahl hinter dem Plus auf beiden Seiten ab."}`,
      verrat(muster),
    ],
    ...(tipps3.length > 1 ? { tippJeLoesung: tipps3.map((l) => ({ loesung: legung(brett, l.flat()), tipp: verrat(l) })) } : {}),
    weg: [
      { titel: "Zwei Richtungen", text: "Eine negative Zahl vor dem x schaltet links Lampen aus, eine positive rechts." },
      { titel: "Links ausschalten", text: hell(muster[0]), rechnung: [schreib(muster[0])] },
      { titel: "Rechts ausschalten", text: hell(muster[1]), rechnung: [schreib(muster[1])] },
      { titel: "Beide zusammen", text: `Hell ${ziel.length > 1 ? `bleiben nur ${reihe(ziel.map(fmt))}` : `bleibt nur die ${fmt(ziel[0])}`}.` },
    ],
    ueberraschung: ["Zwei positive Zahlen vor dem x schaffen das nie. Dann leuchtet links von einer hellen Lampe auch jede andere.", "Nicht nur die hellen Zahlen passen. Auch Zahlen ganz dicht daneben erfüllen beide Ungleichungen.", "Die Zahl hinter dem Plus verschiebt nur die Grenze. Welche Seite hell ist, bestimmt das Vorzeichen vor dem x."][level - 1],
  });
}
export const lichterkette = raetselBlock("knobel-rat-ungleichung", erzeuge);
