// knobel-beruehrende-kreise: Das Räderwerk. Zahnräder so auf die Stifte stecken, dass sich alle drehen.
import { knobelAufgabe, type Zelle } from "@schule/luecken/src/content/knobel";
import { raederwerk, stiftName } from "@schule/luecken/src/content/knobel/art-raeder";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Stifte (x, y; der erste ist der Motor) : Radius je Stift (0 = bleibt leer) : Räder, die übrig bleiben; ! = einzige Lösung */
const WERKE: Record<Level, string[]> = {
  1: "3717335787:11312:! 438377a7a5:31211:! 7193339673:11321:! 5592151317:32111:! 64886827a8:31121:! 8327572343:31211:! 632397a325:31211:! 73323612a3:21311:! 5696161882:31112:! 838716a746:31112:! 8387a73337:31122:! 266367a387:23111:! 884784a817:12311:! 5698228296:31221:! 6624262892:31112:! 31a2721135:11213:! 7327337757:32111:! 8527222545:31211:! 8512421614:31211:! 7525912271:32111:! 63233721a3:31211:! 5224228626:21131:! 8581a11242:31112:! 3662967692:32111:! 9712581454:21113:! 7622925272:32111:! 633797a323:32211:! 9235627595:23111:! 17373376a6:11321:! 7333473117:31211:! 5551139215:31121:! 5616149352:31121:! 2216185696:21131:! 77a3a5a734:21113:! 63872667a7:31211:! 5391139327:31112:! 5497581614:32111:! 63a1a337a5:31121:! 4595614192:32111:! 5311278713:31221:!".split(" "),
  2: "656949a86122:311212:1! 572427219429:221131:3! 178323975799:122131:1! 8714821244b2:312121:2! 81a858a454a1:121231:2 5392269623b2:212311:1! a2327277b5b7:122311:1! 975127249354:312112:2! 4381a777a4a1:311221:1! 682822255294:222113:3! 79a73337a377:121321:3! 854842891218:322111:1! 932326795956:321112:3! a7a1a943a477:111322:3! a87692783662:211132:2! 7732a3623537:322111:1! 7734b9a3b731:321211:2! 538727931311:322111:3! 949198447148:212311:1 53a358862888:322111:1! 961642724618:312121:2! 488142a18589:212131:1! 7434a848b4b2:312211:3! 522228862548:211321:1! 555998519215:312121:1! 979332623764:312131:3! 7429b4a82724:311212:3! 68a12823a363:212113:1! 633723a32197:321112:2! 6632262892a6:321121:1! 73713337a7a3:113122:1! 221856821696:213211:1! 62959298b236:221113:1! 575215941722:321211:3! 32793875b5b7:212311:2! 95229152b158:311212:3! 834388411848:312112:1! 4784b2b41242:321112:2! 744824b418b6:322111:2! 965672922622:311122:2!".split(" "),
  3: "36a243a5856278a8:32011212:1! 9836154313589328:20121231:2! 72317811a5a23598:21212130:2! 9674461662224918:30212211:3! 65a8b4616928a222:32011222:2! 37a777a474723279:32110221:1! 439348781645a818:32211021:2! 7723a3b7272553b9:32212011:1! 37a77732627557a3:32121102:2! 47747242a2971235:31122210:2! 348161a884b46828:31122120:1! 2539915295589922:20123211:1! 33a33871a8785373:32211201:1! 9736623932597492:32112102:3! 9838313411936885:22121310:1! a2a7a47214373275:12120321:2! 337178a87336a338:31211022:2! 5618a9168222b4a6:31112202:1! 353172a511a87857:31221120:1! 77b7b94313a32795:31121220:2! 35a2a7a539317278:31021122:1! 83562836338858b8:31202211:1 33a655a3387679a8:31022211:1! 6841732844149421:21022131:3! 212458b3a8742841:12102321:2! 97512427b2225492:31120122:3! 7678a25226b62229:30212121:1! 622729a755a22267:21110223:1! 3629a2b686a98962:30212112:3! 9717471972431392:31210212:2! 88834822184525a8:23221110:2! 73b3b171a8782338:31101222:2! 22b1586425529591:11202231:2! 3373853868a39866:31021221:2! 71683898a3b87333:11222013:3! 74416248a821b424:31022112:1! 226965a253a86128:21320212:1! 56a9a6a216377222:31221012:1! 57221952921775a7:31122102:2! 92b5471732621997:20212113:2!".split(" "),
};
const ZAHL = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht"];

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, WERKE[level]), [orte, radien, rest] = eintrag.replace("!", "").split(":"), zahlen = (s: string) => [...s].map((z) => parseInt(z, 36));
  const stifte = orte.match(/../g)!.map((p) => zahlen(p) as Zelle), raeder = zahlen(radien), vorrat = [...raeder.filter(Boolean), ...zahlen(rest)].sort((p, q) => p - q), leer = raeder.indexOf(0), n = stifte.length;
  const { paare } = raederwerk({ stifte }, raeder), wo = (i: number) => (i === 0 ? "Motor" : `Stift ${stiftName(i)}`), schraeg = ([i, j]: [number, number]) => stifte[i][0] !== stifte[j][0] && stifte[i][1] !== stifte[j][1];
  // Weg: vom Paar mit nur einer Möglichkeit (Abstand 2 oder 6) aus von Rad zu Rad
  const anfang = paare.find(([i, j]) => raeder[i] + raeder[j] === 2) ?? paare.find(([i, j]) => raeder[i] + raeder[j] === 6) ?? paare[0], da = new Set(anfang), schritte: [number, number][] = [];
  for (let neu = true; neu;) { neu = false; for (const [i, j] of paare) if (da.has(i) !== da.has(j)) { schritte.push(da.has(i) ? [i, j] : [j, i]); da.add(i); da.add(j); neu = true; } }
  const abstand = raeder[anfang[0]] + raeder[anfang[1]], einzig = abstand === 2 || abstand === 6;
  return knobelAufgabe({
    frage: level === 1 ? `Stecke alle ${ZAHL[n]} Räder auf. Wenn der Motor läuft, sollen sich alle drehen.`
      : level === 2 ? `Besetze alle ${ZAHL[n]} Stifte, ein Rad bleibt übrig. Wenn der Motor läuft, sollen sich alle Räder drehen.`
        : `${n} Stifte, ${vorrat.length} Räder: Ein Stift bleibt leer und ein Rad bleibt übrig. Alle anderen Räder sollen sich drehen.`,
    regelzeile: "Räder greifen ineinander, wenn sie sich genau berühren.",
    brett: { art: "raeder", breite: level === 1 ? 11 : 12, hoehe: level === 1 ? 9 : 10, stifte, vorrat }, formeln: true, ablauf: { dauer: 1.2 }, loesung: { art: "raeder", raeder },
    regeln: [{ r: "raeder.frei" }, { r: "raeder.ring" }, { r: "raeder.drehen" }, { r: "raeder.voll", ziel: level === 3 ? 1 : 0 }],
    tipps: [
      level === 1 ? "Zähle die Kästchen zwischen zwei Stiften." : level === 2 ? "Welche zwei Stifte liegen am engsten beieinander?" : "Ein Stift stört. Neben welchem ist kein Platz mehr?",
      level === 1 ? "Beide Radien zusammen sind so lang wie der Abstand." : level === 3 ? "Beginne am engsten Paar. Von dort liegt vieles fest."
        : paare.some(schraeg) ? "Auch schräg geht es: 3 Kästchen zur Seite und 4 nach oben ergeben den Abstand 5." : "Beginne dort, wo nur eine Größe passt.",
      level === 3 ? `${eintrag.endsWith("!") ? "Der" : "Bei einer Lösung bleibt der"} Stift ${stiftName(leer)}${eintrag.endsWith("!") ? " bleibt" : ""} leer.` : `Auf den Motor gehört ein Rad mit Radius ${raeder[0]}.`,
    ],
    weg: [
      { titel: "Das engste Paar", text: `Zwischen ${wo(anfang[0])} und ${wo(anfang[1])} liegen ${abstand} Kästchen. ${einzig ? "Das geht nur auf eine Art." : "Eine Möglichkeit ist diese."}`, rechnung: [`${abstand} = ${raeder[anfang[0]]} + ${raeder[anfang[1]]}`] },
      { titel: "Von Rad zu Rad", text: schritte.map(([i, j]) => `Von ${wo(i)} bis ${wo(j)} sind es ${schraeg([i, j]) ? "schräg " : ""}${raeder[i] + raeder[j]}, also bekommt ${wo(j)} Radius ${raeder[j]}.`).join(" ") },
      ...(leer >= 0 ? [{ titel: "Der leere Stift", text: `Neben den anderen Rädern ist für ${wo(leer)} kein passendes Rad mehr da. Er bleibt leer.` }] : []),
    ],
    ueberraschung: "Räder, die sich berühren, drehen sich immer in entgegengesetzte Richtungen.",
  });
}

export const raederwerkRaetsel = raetselBlock("knobel-beruehrende-kreise", erzeuge);
