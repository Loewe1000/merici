// knobel-k11-parameter: Das Kippbrett. Man baut ein welliges Brett mit drei Mulden, dann wird gekippt: Aus f(x) wird f(x) − a · x.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type KippbrettBrett, type KippbrettStand, kipplauf, mulden } from "@schule/luecken/src/content/knobel/art-kippbrett";
import type { Level, Rng } from "../../types";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { coin, type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/**
 * Größte Höhe, dann Stufe 1: so viele Murmeln bleiben nach dem ersten und zweiten Kippen; Stufe 3: Kippen nach rechts und links (a = 1,5, b = 2,5) und die
 * Mulde, in der alle landen. Danach feste Stellen (Nummer, Höhe) und eine Lösung.
 */
const RAETSEL: Record<Level, string> = {
  1: `
    421:023152:20310212, 410:134271:23132301, 420:033150:31213010, 431:113264:21423243, 432:002240:03230324, 421:103360:10430201, 410:123363:32434232,
    420:013361:10130212, 431:042174:42142324, 432:015070:10103020, 421:002062:01031323, 410:235171:21310101, 420:244371:43413101, 431:235070:10301020,
    432:015174:10103124, 421:012363:10312434, 410:014361:10243412, 420:044470:42324010, 431:003361:01031213, 432:003261:01020313, 421:032463:31432434,
    410:224270:10212010, 420:105070:10102010, 431:124072:12030102, 432:125174:32303124, 421:143362:34031323, 410:133473:23242323, 420:125171:32302101,
    431:305372:10301302, 432:135174:43403124,
    421:113463:31042434, 410:023353:20232323, 420:133362:13231323, 431:033071:30302021, 432:012250:10203020, 421:145371:04041301,
    410:142071:24020101, 420:043074:43402434, 431:002174:02143424, 432:134372:43403402, 421:011454:14042401, 410:015371:10242301,
    420:106370:30213230, 431:113051:31402124, 432:022470:20404130, 421:214171:13141301, 410:214271:10132301, 420:113373:31231323,
    431:336270:20434020, 432:001162:01040324, 421:132063:43032434, 410:234172:41341212, 420:142354:24342412, 431:123451:02040102`,
  2: `
    5:5480:325124010, 5:2470:014251301, 5:0433:425312401, 5:3261:325213101, 5:0551:525131010, 5:1345:034251301, 5:5081:325130121, 5:1445:043251301,
    5:1380:032513010, 5:0032:013251301, 5:2345:013251301, 5:0271:232513010, 5:4365:325134501, 5:1272:325130120, 5:0582:525124012, 5:0333:325312401,
    5:1542:052521301, 5:3152:325132010, 5:2451:014251301, 5:0554:525124010, 5:0354:325124010, 5:4383:325130123, 5:0165:132513501, 5:0145:123251301,
    5:0045:013251301, 5:1432:043251301, 5:5571:325135010, 5:4372:325130120, 5:0364:325135401, 5:0365:325123501,
    5:0260:232513010, 5:0562:525313201, 5:1262:525134201, 5:0253:252513501, 5:3580:132513010, 5:1371:432513012, 5:0552:525212401, 5:1580:052513010,
    5:0454:425134010, 5:2572:325130121, 5:2381:253251301, 5:0555:525135012, 5:0251:234251301, 5:0160:132513012, 5:0580:525135010, 5:1265:425413501,
    5:1461:542513101, 5:1565:252513501, 5:0351:352541301, 5:1364:532513401, 5:0153:142513201, 5:0452:452512401, 5:3182:525124012, 5:2282:242513012`,
  3: `
    4bb1:436083:213031043, 4aa1:033064:312021410, 4ab1:125470:323014202, 4ba1:124380:323032140, 4aa0:033351:301321213, 4bb0:024263:230120314,
    4ba0:014084:120103214, 4ab0:012482:124010202, 4bb1:315374:324103140, 4aa1:123181:323102131, 4ab1:012280:132302020, 4ba1:004062:010203214,
    4aa0:014372:120132324, 4bb0:002343:013031203, 4ba0:024384:201032104, 4ab0:013482:130420102, 4bb1:035382:301303142, 4aa1:235472:043404324,
    4ab1:115370:212303102, 4ba1:023052:202032103, 4aa0:003180:020102130, 4bb0:125271:023032314, 4ba0:034062:302103214, 4ab0:125384:023043424,
    4bb1:134373:434031030, 4aa1:025472:201204324, 4ab1:023381:212302021, 4ba1:436182:102032142, 4aa0:114380:312132130, 4bb0:214460:301042014,
    4bb1:012363:143404314, 4aa1:314382:423132132, 4ab1:031170:312301203, 4ba1:243181:434121041, 4aa0:012250:142010104, 4bb0:226482:412120432,
    4ba0:103181:202121031, 4ab0:247180:304242410, 4bb1:033263:310230314, 4aa1:024273:212021034, 4ab1:245270:434042102, 4ba1:122180:021312140,
    4aa0:004154:030214324, 4bb0:033351:340321204, 4ba0:024183:241210103, 4ab0:025480:240434240, 4bb1:021080:202412140, 4aa1:003373:042302134,
    4ab1:146172:242302124, 4ba1:003061:032020104, 4aa0:015472:130434324, 4bb0:046381:402120321, 4ba0:044171:401010410, 4ab0:043452:412432314`,
};
const WORT = ["keine", "eine", "zwei", "drei"];

function erzeuge(level: Level, rng: Rng): Draft {
  const [kopf, festText, loesungText] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(":"), f = ziffern(festText), quer = coin(rng), eigen = ziffern(loesungText), n = eigen.length;
  if (quer) eigen.reverse();
  const a = (z: string) => (z === "a" ? 1.5 : 2.5), kippen: [number, number] = level === 3 ? [a(kopf[1]), a(kopf[2])] : [1.5, 2.5], [b1, b2] = ziffern(kopf.slice(1, 3)), mulde = level === 3 ? (quer ? 2 - Number(kopf[3]) : Number(kopf[3])) : 0;
  const brett: KippbrettBrett = {
    art: "kippbrett", stellen: n, hoechstens: Number(kopf[0]), kippen, ...(quer ? { links: true } : {}), ziel: level === 1 ? { bleiben: [b1, b2] } : level === 2 ? { tiefe: true } : { sammeln: mulde },
    fest: Array.from({ length: f.length / 2 }, (_, i): [number, number] => [quer ? n - 1 - f[2 * i] : f[2 * i], f[2 * i + 1]]).sort((p, q) => p[0] - q[0]),
  };
  const [hin, her] = quer ? ["links", "rechts"] : ["rechts", "links"], da = mulden(eigen), steigungen = eigen.slice(1).map((h, i) => fmt(h - eigen[i])), hoch = da.map((i) => eigen[i]);
  const ersteFaellt = 3 - b1, zweiteFaellt = b1 - b2, murmel = (k: number) => (k === 3 ? "alle drei" : WORT[k]);
  const zwischen = eigen.map((_, i) => i).find((i) => i > da[0] && i < da[1] && eigen[i - 1] < eigen[i] && eigen[i + 1] < eigen[i])!, name = ["linken", "mittleren", "rechten"][mulde];
  /** Orte der Murmeln nach dem ersten Kippen, das Brett wieder gerade */
  const danach = level === 3 ? kipplauf(brett, eigen).kippen[1].wege.map((w) => w.at(-1)!) : [];
  return knobelAufgabe({
    frage: level === 1 ? `Baue ein Brett mit drei Mulden, in jeder liegt eine Murmel. ${ersteFaellt === 0 ? "Beim ersten Kippen soll noch keine Murmel herunterfallen" : `Beim ersten Kippen ${ersteFaellt === 1 ? "soll genau eine Murmel" : "sollen genau zwei Murmeln"} herunterfallen`}, beim zweiten ${b2 === 0 ? (zweiteFaellt === 1 ? "auch die letzte" : `die ${zweiteFaellt === 2 ? "beiden anderen" : "drei"} zusammen`) : ersteFaellt === 0 ? `genau ${murmel(zweiteFaellt)}` : "noch eine"}.`
      : level === 2 ? "Baue ein Brett mit drei Mulden und je einer Murmel. Beim ersten Kippen soll nur die aus der tiefsten Mulde fallen, beim zweiten nur die aus der zweittiefsten."
        : `Baue ein Brett mit drei Mulden und je einer Murmel. Erst kippt es nach ${hin}, dann nach ${her}. Danach sollen alle drei Murmeln in der ${name} Mulde liegen.`,
    regelzeile: level === 3 ? `Kippen nach rechts macht die Steigung überall um ${fmt(kippen[quer ? 1 : 0])} kleiner, Kippen nach links um ${fmt(kippen[quer ? 0 : 1])} größer. Dazwischen steht das Brett kurz gerade.`
      : `Gekippt wird nach ${hin}. Das macht jede Steigung ${quer ? "größer" : "kleiner"}, beim ersten Mal um 1,5, beim zweiten Mal insgesamt um 2,5.`,
    brett, regeln: [{ r: "kippbrett.kippt" }], loesung: { art: "kippbrett", hoehen: eigen } satisfies KippbrettStand, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? `Eine Murmel fällt, wenn es von ihr nach ${hin} nirgends mehr bergauf geht. Und sie kann in der nächsten Mulde hängen bleiben.`
        : level === 2 ? "Die tiefste Mulde soll zuerst leer sein. Wo auf dem Brett muss sie liegen, damit niemand ihre Murmel auffängt?"
          : `Beim Kippen nach rechts zählt, wie steil es rechts der Mulde hinaufgeht, beim Kippen nach links, wie steil es links hinaufgeht.`,
      level === 1 ? `Entscheidend ist das steilste Stück, das von der Murmel nach ${hin} bergauf führt. Beim ersten Kippen hält sie ein Stück, das um 2 steigt, beim zweiten erst eines um 3.`
        : level === 2 ? `Es kommt nicht auf die Tiefe an, sondern auf das steilste Stück, das von der Murmel nach ${hin} bergauf führt. Die drei Mulden brauchen drei verschiedene: 1, 2 und mindestens 3.`
          : mulde === 1 ? `Ein Weg: Die Murmel ganz ${her} rollt beim ersten Kippen in die Mitte, die ganz ${hin} erst beim zweiten. Herunterfallen darf keine.` : `Beim ersten Kippen muss nur alles auf dem Brett bleiben. Beim zweiten darf allein die ${name.slice(0, -1)} Mulde halten.`,
      `Bei einer Lösung liegen die Mulden bei ${reihung(da)}${level === 1 ? `, und bei ${zwischen} ist das Brett ${eigen[zwischen]} hoch` : level === 2 ? ` und sind ${reihung(hoch)} hoch` : `, und die ${name.slice(0, -1)} ist ${hoch[mulde]} hoch`}.`,
    ],
    weg: [
      level === 3 ? { titel: "Was hält?", text: `Nach rechts hält ein Stück nur, wenn es um mindestens ${Math.ceil(kippen[quer ? 1 : 0])} steigt, nach links nur, wenn es um mindestens ${Math.ceil(kippen[quer ? 0 : 1])} fällt.` }
        : { titel: "Was hält?", text: `Kippen ${quer ? "legt auf jede Steigung dieselbe Zahl drauf" : "zieht von jeder Steigung dieselbe Zahl ab"}. Eine Mulde bleibt nur, wenn danach links von ihr noch Gefälle und rechts von ihr noch Anstieg ist.` },
      level === 1 ? { titel: "Wer rollt wohin?", text: `Lege zuerst fest, welche Mulde welchen Anstieg bekommt, und achte darauf, was von ${her} hineinrollt.` }
        : level === 2 ? { titel: "Wo liegt die tiefste?", text: `Rollt eine Murmel los, fängt jede Mulde weiter ${hin} sie auf, die dann noch besteht. Also werden die Mulden von ${her} nach ${hin} immer tiefer. Das steilste Stück danach ist erst mindestens 3, dann 2, dann 1.` }
          : { titel: "Nach dem ersten Kippen", text: `Steht das Brett wieder gerade, liegen ${new Set(danach).size === 1 ? `alle drei Murmeln bei ${danach[0]}` : `die Murmeln bei ${reihung(danach)}`}.` },
      { titel: "Ein Brett, das passt", text: "Seine Höhen von links nach rechts:", rechnung: [`$${eigen.join("; ")}$`] },
      { titel: "Und seine Steigungen", text: "Die Steigungen dieser Lösung von links nach rechts:", rechnung: [`$${steigungen.join("; ")}$`] },
    ],
    ueberraschung: level === 1 ? "Wie tief eine Mulde ist, zählt gar nicht. Nur das steilste Stück bergauf hält die Murmel fest."
      : level === 2 ? `Kippen macht aus $f(x)$ die Funktion $f(x) ${quer ? "+" : "-"} a \\cdot x$. Ob eine Mulde bleibt, entscheidet die Steigung, nicht die Tiefe.` : "Kippen macht aus $f(x)$ die Funktion $f(x) - a \\cdot x$ oder $f(x) + a \\cdot x$. Links und rechts der Mulde entscheidet je eine andere Steigung.",
  });
}

export const kippbrett = raetselBlock("knobel-k11-parameter", erzeuge);
