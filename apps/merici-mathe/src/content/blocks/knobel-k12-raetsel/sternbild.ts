// knobel-qvek-wuerfel: Das Sternbild. Alle Raumdiagonalen eines Würfels haben dieselbe Mitte, also verrät er sich durch Paare mit gleicher Koordinatensumme.
// Fassungen: Koordinatenachsen vertauschen und spiegeln (48), dazu wird die Reihenfolge der Sterne gemischt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { paare, type SternbildBrett, STERNNAMEN, wuerfelKante } from "@schule/luecken/src/content/knobel/art-sternbild";
import { abstand2, ortText, plus3, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { reihung, zahlwort } from "../knobel-k10-raetsel/fassungen";
import { raumlage, raumpunkte } from "./raumlage";

// vorn die größte Koordinate, danach je Stern drei Ziffern
const ZWOELF = eintraege(`5543215532023353103414141202320235305 5230533325352254144404411301232022203 5011510144411203352141533325230022235
  7741371017746406673031726036376611401 7407032402372003505742340466037377747 7372003635053357152754704450400072307
  7401371031042746036153440016406741376 5532223202414141353235550023455112320 5451202244414353023330235320532141455
  5303422055252522033330311444111524225 5111050303225252233020033330054444522 5101320141532235243202353404023414045
  7045300475540730040306305114476470735 7302047307477737356732472306042455760 5211325144352542533400230411452203022
  5141320353540532425323050202235023414 7204730704247162747230273516426773034 5202532211353023141104320414431235553
  7045735721475265125730040305300162470 5225431335330252033044522111542303444 5411532533325144230323022232352203453
  5141254023115331542235414532202320353 7302701477737042307472732671227327047 5022213444513344411144533230352203325
  5245411230022203325553533050144130352 5202353235320301023141130203001532414 5402532205202414353141502235101023320
  7732604014477737337530472307047302042 5412523335220514114302253032130441451 7413377742703747407037732032402634372`);
const SECHZEHN = eintraege(`8637874026722304341375838457221804841338542875183 6542420212202362245551330424363033063433155213151 6235224551323142540633363040330412523333445252415
  6314341116522133466255463655661644436141636514163 8558804728155703733451226105508854314202645401057 6155134431623123545326534353145602212104223401404
  6341463346431541225522236311133255644466432436314 8774075411613025625724186651371837136321478174428 8226125524415155471580844025870410543585150845840
  6442541326404212223623431353545121315145653636134 6364246213223445143543546152334331034323425132254 8378023774024471648725762755775421151328074743025
  6313404444626623653212326134322545526231323353431 6111444532202232235423320414141023535020351313353 8102037162377327023470774585724417524273073380420
  6440122144033254111225301030444633303411252522330 6416551222633361336141363121555155414656622144441 6364152213246335535366543034552331621425211042324
  6562214021323241544033256015321211115422336155363 6055552511111303040252444221456515225330522500033 6331126143364213245334152335425034543421246451242
  6111303033222444003241436522330021343252314225534 6252352104533411022325144203230320235052303234015 8347580847252437617260350313641813384884516850760
  6212245523151450542545052330424033363333125631030 8478571718124174321825182157521875817428666464333 6321403516241436354632125314542133502624215432406
  6435640254643255250462525132313243123652310340521 6542034024606523321533015415411314142203354206236 8705802070380750755045363410385040630415537165432`);
const ZWEI = eintraege(`8050550481084513013034338735584047388415547785431 8405030740370035835375107830575874145400570140745 7446143623364531225625743413234331634564432352552
  7733532446324720463651265473143512654430351545242 7530311644534452125722313233475043425346503231264 8427520477173320024074570723020611874123370773824
  6414141033225041522444303114441034330111252411144 7243643152422373561234304455634407340337125252516 8387343337480734514083057784040540033014557583430
  6222013313552502225555346464525255522134643431252 7441372423345153753635244456574564541642362450231 6321415203322024412145236115533354025442142112445
  8511185651685148151164418865114815561614648468237 8153843418588751478623503413158508583133138473848 7362213154123335241240632453302420421543514032221
  6260534346125455422231264425122043152155002452313 7146024205173446535203143232476176327443354473413 7254133251745345475430524442336312642663557620463
  6515421454245303341336124215362545242633512542212 8562477471421874528578824175570588173123427125520 7204377545134534023623231326353145412535212404431
  7724536233532646421505642313503454601427403315235 6123212512426215634542030453331245545515242304531 8130675630357638641647175138104141604673147173227
  7335453123217632517241544244214302547043514420247 6621414325360533114411111022203141352444230144441 6424121154362151161124032661451421240335543454213
  8758388114511048661418164413815043865468753383561 7513243462435654540104340132313521732321643610254 7440632123514221111302413241420362143453335554427`);

type Paar = [number, number];
/** Paare mit gleicher Koordinatensumme, die häufigste zuerst; nur Summen, die mindestens viermal vorkommen */
function summen(p: readonly V3[]): { summe: V3; paare: Paar[] }[] {
  const nach = new Map<string, { summe: V3; paare: Paar[] }>();
  for (const [i, j] of paare(p.map((_, k) => k))) { const summe = plus3(p[i], p[j]), e = nach.get(summe.join()) ?? { summe, paare: [] }; e.paare.push([i, j]); nach.set(summe.join(), e); }
  return [...nach.values()].filter((e) => e.paare.length > 3).sort((a, b) => b.paare.length - a.paare.length);
}
/** alle Würfel in der Wolke: vier Paare mit gleicher Summe und gleicher Länge */
function wuerfelIn(p: readonly V3[]): { ecken: number[]; diagonalen: Paar[]; summe: V3 }[] {
  return summen(p).flatMap(({ summe, paare: l }) => l.flatMap((a, i) => l.slice(i + 1).flatMap((b, j) => l.slice(i + j + 2).flatMap((c, k) => l.slice(i + j + k + 3).flatMap((d) => {
    const diagonalen = [a, b, c, d], ecken = diagonalen.flat().sort((x, y) => x - y);
    return wuerfelKante(ecken.map((e) => p[e])) ? [{ ecken, diagonalen, summe }] : [];
  })))));
}
const zeilen = (l: readonly Paar[]) => l.map(([a, b]) => `${STERNNAMEN[a]} und ${STERNNAMEN[b]}`).join("\n"), namen = (l: readonly number[]) => l.map((i) => STERNNAMEN[i]);

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, level === 1 ? ZWOELF : level === 2 ? SECHZEHN : ZWEI), feld = +roh[0], lage = raumlage(rng, 0, feld), sterne = shuffle(rng, raumpunkte(roh.slice(1))).map(lage);
  const brett: SternbildBrett = { art: "sternbild", feld, sterne, farben: level === 3 ? 2 : 1 }, [w, w2] = wuerfelIn(sterne), d2 = (i: number, j: number) => abstand2(sterne[i], sterne[j]), kante2 = wuerfelKante(w.ecken.map((i) => sterne[i]))!, kante = Math.sqrt(kante2);
  const start = { titel: "Eine Mitte", text: "Gegenüberliegende Ecken eines Würfels haben alle dieselbe Mitte. Die Summe ihrer Ortsvektoren ist also immer gleich." };
  if (level < 3) {
    const { paare: gleich } = summen(sterne).find((s) => s.summe.join() === w.summe.join())!, lang = gleich.filter(([a, b]) => d2(a, b) === 3 * kante2), [a, b] = pick(rng, w.diagonalen), ab = w.ecken[0], nachbarn = w.ecken.filter((i) => d2(ab, i) === kante2), kanten = paare(w.ecken).filter(([i, j]) => d2(i, j) === kante2), [k1, k2] = pick(rng, kanten);
    return knobelAufgabe({
      frage: level === 1 ? "Acht dieser zwölf Sterne sind die Ecken eines Würfels. Tippe sie an." : "Acht dieser 16 Sterne sind die Ecken eines Würfels. Tippe sie an.",
      regelzeile: "Der Würfel steht schief. Die Koordinaten aller Sterne stehen in der Liste.",
      brett, regeln: [{ r: "sternbild.wuerfel" }], loesung: { art: "sternbild", farben: sterne.map((_, i) => (w.ecken.includes(i) ? 1 : 0)) }, formeln: true, ablauf: { dauer: 3.6 },
      tipps: [
        "Dreh die Wolke langsam. Aus welcher Richtung liegen Sterne in geraden Reihen hintereinander?",
        "Alle vier Raumdiagonalen haben dieselbe Mitte. Suche Paare von Sternen, deren Ortsvektoren dieselbe Summe haben.",
        level === 1 ? `${STERNNAMEN[a]} und ${STERNNAMEN[b]} sind zwei Ecken, die sich im Würfel gegenüberliegen.` : `Eine Kante des Würfels läuft von ${STERNNAMEN[k1]} nach ${STERNNAMEN[k2]}.`,
      ],
      weg: [
        start,
        { titel: "Gleiche Summe", text: `Hier kommt die Summe ${ortText(w.summe)} mehrmals vor:\n${zeilen(gleich)}` },
        { titel: "Gleich lang", text: gleich.length === 4 ? `Alle vier Paare sind gleich weit auseinander, jedes √${3 * kante2}. Es sind die Raumdiagonalen.` : `Nicht jedes dieser Paare ist eine Raumdiagonale. ${lang.length > 4 ? `${lang.length} Paare sind √${3 * kante2} auseinander. Der Abstand ${kante} zwischen ihren Enden kommt nur bei diesen vier oft genug vor:` : `Nur vier Paare sind gleich weit auseinander, jedes √${3 * kante2}:`}\n${zeilen(w.diagonalen)}` },
        { titel: "Probe", text: `Von ${STERNNAMEN[ab]} aus sind ${reihung(namen(nachbarn))} genau ${kante} entfernt, und die drei Vektoren stehen paarweise senkrecht.` },
      ],
      ueberraschung: level === 1 ? "Hat ein Würfel lauter ganzzahlige Ecken, dann ist auch seine Kante ganzzahlig, egal wie schief er steht." : `${zahlwort(gleich.length).replace(/^./, (c) => c.toUpperCase())} Paare haben dieselbe Mitte, aber nur vier davon sind Raumdiagonalen des Würfels.`,
    });
  }
  const beide = w.ecken.filter((i) => w2.ecken.includes(i)), eine = w.summe.join() === w2.summe.join(), rest = sterne.length - w.ecken.length - w2.ecken.length + beide.length, je = d2(beide[0], beide.at(-1)!) / kante2;
  const beideWuerfel = `${namen(w.ecken).join(", ")}\n${namen(w2.ecken).join(", ")}`;
  return knobelAufgabe({
    frage: "In der Wolke stecken zwei gleich große Würfel ineinander. Färbe die Ecken des einen rot, die des anderen blau.",
    regelzeile: beide.length === 1 ? `Ein Stern gehört zu beiden Würfeln, ${rest === 1 ? "einer" : "zwei"} zu keinem.` : `Zwei Sterne gehören zu beiden Würfeln, ${rest === 1 ? "einer" : "zwei"} zu keinem.`,
    brett, regeln: [{ r: "sternbild.wuerfel" }], loesung: { art: "sternbild", farben: sterne.map((_, i) => (w.ecken.includes(i) ? 1 : 0) + (w2.ecken.includes(i) ? 2 : 0)) }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      eine ? "Die beiden gemeinsamen Ecken liegen sich in beiden Würfeln gegenüber. Was heißt das für die Mitten der Würfel?" : "Addiere die Ortsvektoren von zwei Sternen. Kommt dieselbe Summe bei einem anderen Paar noch einmal vor?",
      eine ? `Beide Würfel haben dieselbe Mitte. Suche alle Paare, deren Ortsvektoren dieselbe Summe haben, und sortiere sie dann mit der Kantenlänge ${kante}.` : "Gegenüberliegende Ecken eines Würfels haben alle dieselbe Summe. Suche Summen, die viermal vorkommen, jeder Würfel hat seine eigene.",
      beide.length === 1 ? `Die gemeinsame Ecke ist ${STERNNAMEN[beide[0]]}.` : `Die gemeinsamen Ecken sind ${reihung(namen(beide))}.`,
    ],
    weg: eine ? [
      { titel: "Eine Mitte", text: "Beide Würfel haben eine gemeinsame Raumdiagonale, also dieselbe Mitte." },
      { titel: "Gleiche Summe", text: `Paare mit der Summe ${ortText(w.summe)}:\n${zeilen(summen(sterne).find((s) => s.summe.join() === w.summe.join())!.paare)}` },
      { titel: "Sortieren", text: `${reihung(namen(beide))} gehören zu beiden. Von ${STERNNAMEN[beide[0]]} aus sind sechs Sterne genau ${kante} entfernt. Je drei davon stehen paarweise senkrecht, sie gehören zum selben Würfel.` },
      { titel: "Die Würfel", text: beideWuerfel },
    ] : [
      start,
      { titel: "Erste Summe", text: `Die Summe ${ortText(w.summe)} kommt mindestens viermal vor. Gleich lang sind diese Paare, jedes √${3 * kante2}:\n${zeilen(w.diagonalen)}` },
      { titel: "Zweite Summe", text: `Die Summe ${ortText(w2.summe)} auch:\n${zeilen(w2.diagonalen)}` },
      { titel: "Die Würfel", text: `Das sind die Raumdiagonalen der beiden Würfel:\n${beideWuerfel}` },
    ],
    ueberraschung: eine ? `Alle ${w.ecken.length + w2.ecken.length - beide.length} Ecken liegen auf einer einzigen Kugel, denn beide Würfel haben dieselbe Raumdiagonale.`
      : beide.length === 1 ? "Zwei Summen genügen für 16 Sterne: Jeder Würfel verrät sich durch seine Mitte." : `Die gemeinsamen Sterne ${reihung(namen(beide))} sind in beiden Würfeln die Enden einer ${je === 1 ? "Kante" : "Flächendiagonale"}.`,
  });
}
export const sternbild = raetselBlock("knobel-qvek-wuerfel", erzeuge);
