// knobel-aegypt: Brot für alle. Weniger Brote als Kinder, jedes Brot wird in gleich große Stücke geschnitten, jedes Kind bekommt dasselbe.
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { sortenName, stuecke } from "@schule/luecken/src/content/knobel/form-brote";
import type { Level, Rng } from "../../types";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „12:11=2,3,4“: 12 Kinder, 11 Brote, Sorten Hälften, Drittel, Viertel (1 = ganz). Alle Lösungen sucht der Generator. */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [kinder, brote, sorten] = e.split(/[:=]/); return { kinder: +kinder, brote: +brote, sorten: sorten.split(",").map(Number) }; });
const ZWEI = liste(`4:3=2,3,4,6 6:5=2,3,4,6 8:3=2,3,4,5,6,8 8:5=2,3,4,5,6,8 8:6=2,3,4,5,6,8 9:4=2,3,4,5,6,9 10:3=2,3,4,5,6,10 10:6=2,3,4,5,6,10 10:7=2,3,4,5,6,8 12:5=2,3,4,5,6,12
  12:7=2,3,4,5,6,12 12:9=2,3,4,5,6,8 12:10=2,3,4,5,6,8 15:4=2,3,4,5,6,15 15:8=2,3,4,5,6,8 16:3=2,3,4,6,8,16 16:5=2,3,4,5,6,16 16:6=2,3,4,5,6,8 16:9=2,3,4,5,6,16
  16:10=2,3,4,5,6,8 16:12=2,3,4,5,6,8 18:5=2,3,4,5,6,9 18:7=2,3,4,5,6,18 18:8=2,3,4,5,6,9 18:10=2,3,4,5,6,18 18:11=2,3,4,5,6,9 18:15=2,3,4,5,6,8 20:3=2,3,4,6,10,20
  20:6=2,3,4,5,10,20 20:7=2,3,4,5,6,10 20:9=2,3,4,5,6,8 20:11=2,3,4,5,6,20 20:12=2,3,4,5,6,10 20:14=2,3,4,5,6,8 20:15=2,3,4,5,6,8 24:5=2,3,6,8,12,24 24:7=2,3,4,6,8,24
  24:9=2,3,4,6,8,24 24:10=2,3,4,5,6,12 24:11=2,3,4,5,6,8 24:13=2,3,4,5,6,24 24:14=2,3,4,5,6,12 24:15=2,3,4,5,6,8`);
const DREI = liste(`8:7=2,3,4,8 10:8=2,4,5,10 12:6=2,3,4,5,6,12 12:7=2,3,4,5,6,12 12:8=2,3,4,5,6,12 12:9=2,3,4,5,6,12 12:10=2,3,4,5,6,12 12:11=2,3,4,5,6,12 16:7=2,3,4,8,16
  16:11=2,3,4,8,16 16:13=2,3,4,8,16 16:14=2,3,4,8,16 18:6=2,3,4,6,9,18 18:9=2,3,4,6,9,18 18:10=2,3,4,6,9,18 18:11=2,3,4,6,9,18 18:12=2,3,4,6,9,18 18:13=2,3,4,6,9,18
  18:14=2,3,4,6,9,18 18:16=2,3,4,6,9,18 18:17=2,3,4,6,9,18 20:7=2,3,4,5,10,20 20:8=2,3,4,5,10,20 20:10=2,3,4,5,10,20 20:11=2,3,4,5,10,20 20:13=2,3,4,5,10,20
  20:15=2,3,4,5,10,20 20:16=2,3,4,5,10,20 20:17=2,3,4,5,10,20`);
const KRUEMEL = liste(`12:5=2,3,4,6,12 12:7=2,3,4,6,12 12:11=2,3,4,6,12 12:13=1,2,3,4,6,12 12:17=1,2,3,4,6,12 12:19=1,2,3,4,6,12 12:23=1,2,3,4,6,12 20:6=2,4,5,10,20 20:11=2,4,5,10,20
  20:16=2,4,5,10,20 20:21=1,2,4,5,10,20 24:5=2,3,4,6,8,12,24 24:7=2,3,4,6,8,12,24 24:9=2,3,4,6,8,12,24 24:10=2,3,4,6,8,12,24 24:13=2,3,4,6,8,12,24
  24:14=2,3,4,6,8,12,24 24:17=2,3,4,6,8,12,24 24:19=2,3,4,6,8,12,24 24:21=2,3,4,6,8,12,24 24:22=2,3,4,6,8,12,24 30:7=2,3,5,6,10,15,30 30:8=2,3,5,6,10,15,30
  30:11=2,3,5,6,10,15,30 30:14=2,3,5,6,10,15,30 30:16=2,3,5,6,10,15,30 30:19=2,3,5,6,10,15,30 30:22=2,3,5,6,10,15,30 30:23=2,3,5,6,10,15,30`);

/** alle Aufteilungen (Brote je Sorte), bei denen jede benutzte Sorte aufgeht und jedes Kind höchstens hoechstens Stücke einer Sorte bekommt */
export function aufteilungen({ kinder, brote, sorten }: { kinder: number; brote: number; sorten: number[] }, hoechstens: number): number[][] {
  const out: number[][] = [];
  const lege = (i: number, rest: number, bisher: number[]) => {
    if (i === sorten.length) { if (!rest) out.push(bisher); return; }
    for (let stueck = 0; stueck <= hoechstens; stueck++) { const x = (stueck * kinder) / sorten[i]; if (x > rest) break; if (Number.isInteger(x)) lege(i + 1, rest - x, [...bisher, x]); }
  };
  lege(0, brote, []);
  return out;
}
const stand = (l: readonly number[]): StandVon<ZahlenBrett> => ({ art: "zahlen", texte: l.map(String) });

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI : KRUEMEL), { kinder, brote, sorten } = e, je = (l: readonly number[]) => l.reduce((a, x, i) => a + (x * sorten[i]) / kinder, 0);
  const kleinstes = (l: readonly number[]) => Math.max(...sorten.filter((_, i) => l[i]));
  const geht = aufteilungen(e, level === 1 ? 2 : 1).filter((l) => (level === 1 ? je(l) <= 2 : level === 2 ? je(l) === 3 : true)), beste = Math.min(...geht.map(kleinstes));
  const loesungen = level === 3 ? geht.filter((l) => kleinstes(l) === beste) : geht, muster = loesungen[0], mehrere = loesungen.length > 1, ganz = sorten.includes(1);
  const brett: ZahlenBrett = {
    art: "zahlen", form: "brote", brote: { kinder, sorten }, vorrat: { summe: brote, name: "Brote" },
    felder: sorten.map((n) => ({ name: `s${n}`, titel: sortenName(n)[0].toUpperCase() + sortenName(n).slice(1), stell: "stufen", stellen: 2, von: 0, bis: brote })),
  };
  const verrat = (l: readonly number[]): string => { const viele = Math.max(...l), i = l.indexOf(viele); return `Bei ${mehrere ? "einer" : "der"} Lösung ${viele === 1 ? "wird 1 Brot" : `werden ${viele} Brote`} in ${sortenName(sorten[i])} geschnitten.`; };
  const da = muster.flatMap((x, i) => (x ? [{ n: sorten[i], x }] : [])), summe = (l: readonly number[]) => `${l.filter(Boolean).join(" + ")} = ${brote}`, gehen = sorten.filter((n) => kinder % n === 0), nie = sorten.filter((n) => kinder % n);
  const jeSorte = { titel: "Ein Stück für jedes Kind", text: `Von jeder benutzten Sorte braucht man ${kinder} Stücke. So viele Brote sind das:`, rechnung: gehen.filter((n) => n > 1).map((n) => `${kinder} : ${n} = ${kinder / n}`) };
  const nein = nie.length ? [{ titel: "Was nie geht", text: `${kinder} ist nicht durch ${aufzaehlung(nie)} teilbar. ${nie.length === 1 ? "Diese Sorte scheidet" : "Diese Sorten scheiden"} aus.` }] : [];
  const schlechter = geht.filter((l) => kleinstes(l) > beste)[0];
  const frage = `${brote} Brote für ${kinder} Kinder: Schneide jedes Brot in gleich große Stücke.`;
  return knobelAufgabe({
    brett, loesung: stand(muster), formeln: true, ablauf: { dauer: 3 },
    frage: level === 1 ? `${frage} Jedes Kind soll dasselbe bekommen, und zwar höchstens zwei Stücke.`
      : level === 2 ? `${frage} Jedes Kind soll genau drei Stücke bekommen, alle drei verschieden groß.`
        : `${frage} Jedes Kind bekommt lauter verschiedene, und das kleinste soll so groß wie möglich sein.`,
    regeln: [
      { r: "brote.gehtAuf" },
      ...(level === 1 ? [{ r: "brote.stuecke", zahl: 2, hoechstens: true }] : level === 2 ? [{ r: "brote.stuecke", zahl: 3 }, { r: "brote.verschieden", drei: true }]
        : [{ r: "brote.verschieden" }, { r: "bestes", wert: { m: "brote.kleinstes" }, richtung: "klein", ziel: beste, name: "Das kleinste Stück", satz: "Das passt. Dein kleinstes Stück ist 1/{ist}. Es geht noch größer." }]),
    ],
    ...(ganz ? { regelzeile: "Ein ganzes Brot zählt als ein Stück." } : {}),
    ...(level === 3 ? { verlauf: { titel: "Schon gefunden", hoechstens: 2, zeile: { m: "brote.zeile" }, erst: "geprueft" as const } } : {}),
    tipps: level === 1
      ? ["Schneide nur ein paar Brote in Hälften. Für wie viele Kinder reicht das?", `Bekommt jedes Kind ein Stück einer Sorte, brauchst du genau ${kinder} davon.`, verrat(muster)]
      : level === 2
        ? ["Nimm nur eine Sorte. Wie viele Brote sind das bei einem Stück je Kind?", `Schreib zu jeder Sorte: Wie viele Brote ergeben ${kinder} Stücke? Drei dieser Zahlen ergeben zusammen ${brote}.`, verrat(muster)]
        : ["Suche zuerst irgendeine Aufteilung, die aufgeht. Dann schau auf das kleinste Stück.", `Wie viele Brote ergeben ${kinder} Stücke einer Sorte? Probiere dann, ob es ohne das kleinste Stück geht.`, `Bei der besten Lösung ist das kleinste Stück 1/${beste}.`],
    ...(level < 3 && mehrere ? { tippJeLoesung: loesungen.map((l) => ({ loesung: stand(l), tipp: verrat(l) })) } : {}),
    weg: level === 1
      ? da.map(({ n, x }, i) => ({ titel: `Jedes Kind bekommt 1/${n}`, text: i === 0 ? `Dafür braucht man ${stuecke(n, n * x)}. Das ${x === 1 ? "ist 1 Brot" : `sind ${x} Brote`}.` : `${x === 1 ? "1 Brot bleibt" : `${x} Brote bleiben`}. Daraus werden ${stuecke(n, n * x)}, für jedes Kind eins.` }))
      : level === 2
        ? [jeSorte, ...nein, { titel: `Drei Zahlen mit der Summe ${brote}`, text: loesungen.length > 1 ? `Es gibt ${loesungen.length} Möglichkeiten.` : "Es gibt nur eine Möglichkeit.", rechnung: loesungen.map(summe) }]
        : [{ ...jeSorte, ...(ganz ? { text: `Bekommt jedes Kind ein ganzes Brot, sind das ${kinder} Brote. Von den anderen Sorten braucht man ${kinder} Stücke:` } : {}) }, { titel: "Erst irgendeine", text: `Das geht auf, das kleinste Stück ist aber nur 1/${kleinstes(schlechter)}:`, rechnung: [summe(schlechter)] }, { titel: "Dann die beste", text: `Hier ist das kleinste Stück 1/${beste}. Größer geht es nicht.`, rechnung: loesungen.map(summe) }],
    ueberraschung: level === 1 ? "So ähnlich teilten schon die Schreiber im alten Ägypten ihre Brote." : level === 2 ? `Von jeder Sorte, die du benutzt hast, gibt es genau ${kinder} Stücke.` : "Zuerst immer das größte Stück zu nehmen, führt hier nicht zur besten Lösung.",
  });
}

export const brotFuerAlle = raetselBlock("knobel-aegypt", erzeuge);
