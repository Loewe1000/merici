// knobel-wurzel-quadrat: Alle an einem Fleck. Einen Papierstreifen dreimal knicken, aus x wird √((x − Knick)²), bis alle Käfer übereinander sitzen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { bereich, mitMinus, nach } from "@schule/luecken/src/content/knobel/art-faltstreifen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/** „0379c“: Käfer auf den geraden Stellen −12 (0), −10 (1) … 12 (c); hinter dem Punkt die Spinne bzw. das Blatt. Stufe 1: 2 bis 6 Lösungen,
 *  Stufe 2: genau 2 (ohne Spinne mehr), Stufe 3: 2 oder 3; vor dem letzten Knick sind immer genau zwei Stellen besetzt */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => e.split("."));
const stelle = (c: string) => 2 * parseInt(c, 13) - 12;
const FUENF = liste(`0127a 0139b 0139c 013ac 0146a 0147b 0159c 02369 023ac 0247b 02568 02678 02679 0268b 02789 0289a 029ab 029ac 0346a 03479 0356b 0357a 0359c 03678 03679 0369a 0379c 037ab 0458c 0469a 0478c
  047ab 0567b 0578c 057bc 1237a 1238a 1239c 123ac 12469 1249b 1258a 1258c 1268b 1348b 1356a 1357c 1368c 1378a 1378c 1379c 139ab 1457a 1459c 14689 1468b 146ac 14789 147ac 1489c 149ab 149bc
  14abc 1568a 156ac 1578b 1578c 157ab 157ac 158ac 1678c 2347a 2379c 2458a 2459b 2459c 2478a 2489a 2567a 2578b 2589a 258ab 258bc 3458b 3459b 346ac 3479c 3578c 35abc 3678c 368ac 368bc 369ac
  3789c 4569c 46abc`);
const SPINNE = liste(`012378.6 01239a.8 0123bc.a 013568.4 013679.8 013689.4 01378a.5 01379a.6 01389b.2 0138ab.2 014578.3 01459a.6 0145ab.7 0145bc.7 01478b.5 0147ab.6 01489c.b 015678.2 015689.4 01569a.4 016789.2
  01679a.4 0167ab.5 0167bc.5 023578.6 02358a.b 023679.a 02378a.b 0238ab.7 02469b.7 02569b.3 02579b.4 0268ac.4 034569.8 03467a.1 0347ab.1 03489c.1 03579c.a 04578c.b 0478bc.1 1234ab.c 1234bc.a
  124589.6 124689.3 12478a.3 1249ac.b 1249bc.a 125689.4 1257ab.6 12589c.6 126789.0 12679a.5 1278ab.5 1278bc.5 1289ab.0 1289bc.4 129abc.3 1346ac.7 13478a.2 13489b.a 1367ac.4 13689b.0 14578b.0
  14679a.2 14679c.a 2345ab.9 2345bc.a 23569a.7 2356bc.8 2358ab.4 2359bc.a 23679a.5 2368bc.9 2378ab.5 2378bc.6 2389ab.4 2389bc.5 239abc.4 24579a.6 2458ab.1 2459ac.b 25678b.1 25689c.1 3456ab.9
  34679c.8 34689b.a 3468ab.9 3478ab.6 3489bc.6 3569ac.2 3569bc.a 3689bc.2 4578bc.9 4579bc.a 4589bc.7 459abc.3`);
const BLATT = liste(`01368.2 01379.2 0138a.2 0139b.2 0167c.5 02369.2 0237a.2 0238b.2 0239c.2 02459.2 0256b.2 02578.2 0259c.3 02679.2 0267b.2 0267b.4 0278a.2 0279a.2 028ab.2 029ac.2 03478.3 0348b.3 0348c.3
  0356b.2 0357c.2 0358a.3 0359c.3 0369a.3 0369b.2 0369b.3 0378a.2 0378c.4 0379c.2 0379c.3 037ab.3 039ac.2 04579.2 0459b.2 047bc.4 0489c.3 056bc.5 12569.3 1258b.3 13479.2 1347a.2 1348a.2
  1349c.2 13679.2 1369c.2 1389b.2 138ab.2 14589.3 1458a.2 1458a.3 1469a.3 1469b.3 1469c.2 1478a.2 1479a.2 1479c.2 147ab.3 147ac.2 147ac.3 148bc.3 149bc.2 1568a.2 156ab.4 156ac.2 156ac.4
  1679c.2 167ac.2 2358a.2 2359c.2 2369c.3 2459c.2 2467b.2 2478a.2 2478b.2 2489b.2 248ab.2 2569b.2 2589b.2 259bc.2 3469b.2 346ac.2 3479c.3 3569b.2 3589c.3 367ac.2 368bc.3 369bc.2 4579c.2
  469ac.2 469bc.2 478bc.3 479bc.2`);

/** alle Folgen von drei Knicken */
function loesungen(kaefer: number[], spinne?: number, blatt?: number): number[][] {
  const out: number[][] = [];
  const weiter = (stellen: number[], sp: number | undefined, knicke: number[]) => {
    const nr = knicke.length;
    if (nr === 3) { if (stellen.length === 1 && (blatt === undefined || stellen[0] === blatt)) out.push(knicke); return; }
    const [von, bis] = bereich(nr);
    for (let k = von; k <= bis; k++) {
      const neu = [...new Set(stellen.map((x) => Math.abs(x - k)))], s = sp === undefined ? undefined : Math.abs(sp - k);
      if (neu.length <= 2 ** (2 - nr) && (s === undefined || !neu.includes(s))) weiter(neu, s, [...knicke, k]);
    }
  };
  weiter(kaefer, spinne, []);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [text, extra] = pick(rng, level === 1 ? FUENF : level === 2 ? SPINNE : BLATT), kaefer = [...text].map(stelle), spinne = level === 2 ? stelle(extra) : undefined, blatt = level === 3 ? Number(extra) : undefined;
  const alle = loesungen(kaefer, spinne, blatt), eigen = pick(rng, alle), stand = (knicke: number[]) => ({ art: "faltstreifen" as const, knicke });
  const drei = tippDrei(alle, eigen, stand, (l) => `Der erste Knick ist bei ${mitMinus(l[0])}.`, (l) => `Bei einer Lösung ist der erste Knick bei ${mitMinus(l[0])}.`);
  const mitte = "Zwei Käfer landen aufeinander, wenn der Knick genau in ihrer Mitte liegt.";
  return knobelAufgabe({
    frage: level === 1 ? "Fünf Käfer sitzen auf einem Papierstreifen. Knicke ihn dreimal, bis alle auf derselben Stelle sitzen." : level === 2 ? "Knicke den Streifen dreimal, bis alle sechs Käfer auf derselben Stelle sitzen. Keiner darf auf der Spinne landen." : `Knicke den Streifen dreimal, bis alle fünf Käfer auf der ${blatt} sitzen. Dort liegt ein Blatt.`,
    regelzeile: "Der Knick bei k wird zur neuen 0. Aus x wird √((x − k)²).",
    brett: { art: "faltstreifen", kaefer, knicke: 3, ...(spinne === undefined ? {} : { spinne }), ...(blatt === undefined ? {} : { blatt }) },
    regeln: [...(level === 2 ? [{ r: "falten.spinne" }] : []), { r: "falten.fleck" }, ...(level === 3 ? [{ r: "falten.blatt" }] : [])], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.2 },
    tipps: [
      level === 1 ? "Wo landet ein Käfer, der links vom Knick sitzt? Vergleiche seinen Abstand zum Knick vorher und nachher." : level === 2 ? `${mitte} Für die Spinne gilt das auch.` : "Denk rückwärts. Auf wie vielen Stellen dürfen die Käfer vor dem letzten Knick noch sitzen, und wie weit sind die auseinander?",
      level === 1 ? `${mitte} Such einen Knick, der in der Mitte von mehreren Paaren liegt.` : level === 2 ? "Denk rückwärts. Vor dem letzten Knick dürfen höchstens zwei Stellen besetzt sein, vor dem zweiten höchstens vier." : `Vor dem letzten Knick müssen zwei Stellen besetzt sein, die genau ${2 * blatt!} auseinander liegen. Der Knick kommt in die Mitte.`,
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Die Mitte", text: `${mitte} ${level === 3 ? `Vor dem letzten Knick müssen es zwei Stellen mit Abstand ${2 * blatt!} sein.` : "Gute Knicke bringen mehrere Paare auf einmal zusammen."}` },
      ...eigen.map((k, i) => ({ titel: `Knick ${i + 1}`, text: `Knick bei ${mitMinus(k)}, danach sitzen die Käfer auf`, rechnung: [[...new Set(kaefer.map((x) => nach(x, eigen, i + 1)))].sort((a, b) => a - b).join(", ")] })),
      ...(spinne === undefined ? [] : [{ titel: "Die Spinne", text: "Sie sitzt nacheinander auf", rechnung: [[0, 1, 2, 3].map((i) => mitMinus(nach(spinne, eigen, i))).join(", ")] }]),
    ],
    ...(level === 3 ? { ueberraschungen: [{ text: `Vor dem letzten Knick saßen deine Käfer auf {1} und {2}. Diese Stellen lagen genau ${2 * blatt!} auseinander, doppelt so weit wie das Blatt von der 0.`, werte: [{ m: "falten.vorher", nr: 0 }, { m: "falten.vorher", nr: 1 }] }] }
      : { ueberraschung: level === 1 ? "√((x − 3)²) ist nicht einfach x − 3, sondern der Abstand von x zur 3. Darum landen 1 und 5 auf derselben Stelle." : "Mit drei Knicken lassen sich höchstens 8 verschiedene Stellen zu einer machen, denn jeder Knick legt höchstens je zwei aufeinander." }),
  });
}
export const faltstreifen = raetselBlock("knobel-wurzel-quadrat", erzeuge);
