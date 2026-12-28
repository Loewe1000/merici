// knobel-qvek-schnitt: Eine Schnur für alle. Schaut man genau längs einer Stange, ist sie nur noch ein Punkt, und aus dem Raum wird ein Blatt Papier.
// Gespeichert sind die Stangen (Marke 0, Schritt + 1 je Koordinate); Achsen, Farben und Zählrichtung der Marken werden dazu gewürfelt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { faden, FARBNAMEN, perle, perlen, type SchnurBrett, schnurLoesungen, type Stange } from "@schule/luecken/src/content/knobel/art-schnur";
import { gekuerzt, minus3, ortText, plus3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, retry, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { raumlage, raumpunkte, vektorTex } from "./raumlage";

const ACHSEN = eintraege(`210121441112124211 610121122211001112 401112134211015121 112121330112106211 051112033211602121 061211441112604121 400112311121163211
  006211221112010121 300112414121166211 140211320112504121 606121421112010211 040112134211606121 010121231112156211 106211421112210121
  050211130112006121 011121143211461112 105211213121060112 100121231112156211 024211302121640112 641112033211011121 216121431112120211
  601112403121160211 016211531112600121 510121330112046211 056211231112404121 166211141112000121 616121134211021112 130211212121051112
  601112123211015121 601112014211002121`);
const SCHIEF = eintraege(`180102850012577101 158110781002307120 730011002221800012 270102815021817121 848011077200768010 188210758010028211 017210071202451112
  882101104221060212 151112831012807021 108210104221021112 786101860012080211 170101480102188210 750011037210772101 008221100222814121
  500112106221377100 008120078200418121 661112810022083101 578110181202810012 702011671102080212 080101751012600122 816121687100870011
  148211878000482101 501121011212108120 510121130212101112 067211148210581101 508121758010781112 217110030212880101 430112013221750011
  088201101222820112 161211411122700012`);
const VIER = eintraege(`172211784001512122188201 872102688100412121080201 076211082202878000018210 877001812022705021072102 110121376100237210727120 888101117221681002001122
  281201620022775001862002 688000727020402121760001 207121152212686100860102 857011288200420122681001 800021501122718010007220 126121162212517120210221
  856110882001427120080212 812112708020228120068100 181101613021127220877001 611011131212208120076210 162102832012827021222222 080201371102766011888001
  100112361102745011710122 106210267200672102162212 712011270202757010128221 182112776010516120860001 718110836010866001888000 401121252212705021102122
  578110814021668000612012 017110278100054211876010 870102885001156210021122 760101812021348110168100 227121025221763011816120 821112681102476101078200`);

function brettAus(level: Level, rng: Rng): SchnurBrett {
  const feld = level === 1 ? 6 : 8, marken = level === 1 ? 6 : level === 2 ? 8 : 7, um = raumlage(rng, 0, feld), z = raumpunkte(pick(rng, level === 1 ? ACHSEN : level === 2 ? SCHIEF : VIER));
  const stangen = Array.from({ length: z.length / 2 }, (_, i): Stange => {
    const p = um(z[2 * i]), s: Stange = { p, u: minus3(um(plus3(z[2 * i], z[2 * i + 1].map((x) => x - 1))), p) };
    return coin(rng) ? { p: perle(s, marken - 1), u: s.u.map((x) => -x || 0) as Stange["u"] } : s;
  });
  return { art: "schnur", feld, marken, stangen: shuffle(rng, stangen) };
}

function erzeuge(level: Level, rng: Rng): Draft {
  // alle Perlen gleich weit geschoben darf nicht schon passen
  const { brett, alle } = retry(() => { const b = brettAus(level, rng), l = schnurLoesungen(b); return l.length && !l.some((x) => new Set(x).size === 1) ? { brett: b, alle: l } : null; });
  const eigen = pick(rng, alle), stand = (lagen: number[]) => ({ art: "schnur" as const, lagen }), orte = perlen(brett, eigen), folge = faden(orte), nr = level === 3 ? 0 : 1;
  const sitzt = (l: number[]) => `sitzt die ${FARBNAMEN[nr]}e Perle bei ${ortText(perle(brett.stangen[nr], l[nr]))}.`;
  const drei = tippDrei(alle, eigen, stand, (l) => `Bei ${alle.length > 1 ? "jeder" : "der"} Lösung ${sitzt(l)}`, (l) => `Bei einer Lösung ${sitzt(l)}`);
  const name = (k: number) => FARBNAMEN[folge[k]], schritte = folge.slice(1).map((s, k) => {
    const v = minus3(orte[s], orte[folge[k]]), kurz = gekuerzt(v), mal = v.find((x) => x !== 0)! / kurz.find((x) => x !== 0)!;
    return `$\\text{${name(k)} nach ${name(k + 1)}}\\quad ${vektorTex(v)}${mal === 1 ? "" : ` = ${mal} \\cdot ${vektorTex(kurz)}`}$`;
  });
  return knobelAufgabe({
    frage: `Spanne eine gerade Schnur, die alle ${level === 3 ? "vier" : "drei"} Stangen berührt. Schieb dafür auf jeder Stange die Perle an die richtige Stelle.`,
    regelzeile: `Die Schnur läuft durch die Perlen. Jede Stange hat ${brett.marken} Marken.`,
    brett, regeln: [{ r: "schnur.gerade" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.6 },
    tipps: [
      "Schau genau in Richtung einer Stange. Dann ist sie nur noch ein Punkt. Wo muss die Schnur im Bild durchlaufen?",
      level === 3 ? "Nimm zuerst nur drei Stangen. Zu jeder Stelle auf der ersten gibt es höchstens eine Schnur über die beiden anderen. Die vierte entscheidet." : "Halte eine Perle fest und wandere mit der zweiten. Die Vektoren von Perle zu Perle müssen Vielfache voneinander sein.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Bedingung", text: "Die Perlen liegen auf einer Geraden, wenn die Vektoren von Perle zu Perle Vielfache voneinander sind." },
      { titel: "Suchen", text: `Schau längs der ${name(0)}en Stange. Sie ist jetzt ein Punkt, und jede Gerade durch ihn ist eine mögliche Schnur. Nur bei wenigen trifft sie die anderen Stangen genau auf Marken.` },
      { titel: "Vergleichen", text: "Bei dieser Schnur passen die Vektoren zusammen.", rechnung: schritte },
      { titel: "Perlen", text: "Die Perlen sitzen dann hier.", rechnung: folge.map((s, k) => `$\\text{${name(k)}}\\quad (${orte[s].join(" \\mid ")})$`) },
    ],
    ueberraschung: level === 3 ? "Zu vier Stangen, die kreuz und quer stehen, gibt es fast immer höchstens zwei solche Geraden." : "Schau genau an der Schnur entlang. Alle drei Stangen kreuzen sich dann in einem einzigen Punkt.",
  });
}
export const eineSchnur = raetselBlock("knobel-qvek-schnitt", erzeuge);
