// knobel-term-beet: Beet und Weg. Ein Beet finden, dessen Felder zu den Platten des Wegs am Rand passen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type BeetAngabe, passtBeet, platten } from "@schule/luecken/src/content/knobel/form-beet";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

const LAGEN = { r: "ring", w: "wand", e: "ecke" } as const;
/** „w2.1.-6:6.7.9.4“: Lage (r ringsum, w Hauswand, e Mauerecke) mit Breite des Wegs, Felder = mal · Platten + plus, danach die Seiten der Musterlösung (Stufe 2: zwei Beete, Stufe 3: das größte) */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [beet, seiten] = e.split(":"), [ort, mal, plus] = beet.split("."); return { beet: { lage: LAGEN[ort[0] as keyof typeof LAGEN], weg: +ort[1], mal: +mal, plus: +plus } satisfies BeetAngabe, seiten: seiten.split(".").map(Number) }; });
const EINS = liste(`e1.1.3:2.6 e1.1.4:3.4 e1.1.5:2.8 e1.1.7:4.4 e1.1.8:3.6 e2.1.-6:3.4 e2.1.-5:3.5 e2.1.-2:4.5 e2.1.-1:3.9 e2.1.2:4.7 e2.1.6:4.9 e2.1.8:6.6 r1.1.-6:3.4 r1.1.-5:3.5 r1.1.-2:4.5 r1.1.0:4.6 r1.1.1:5.5 r1.1.2:4.7 r1.1.3:3.13 r1.1.5:3.15
  r1.1.6:4.9 r1.1.8:6.6 w1.1.-6:1.3 w1.1.-3:3.2 w1.1.-2:3.3 w1.1.0:4.3 w1.1.1:3.6 w1.1.2:4.4 w1.1.4:4.5 w1.1.6:4.6`);
const ZWEI = liste(`e1.2.0:3.8.4.5 e2.1.-4:3.6.4.4 e2.1.0:3.10.4.6 e2.1.1:3.11.5.5 e2.1.7:3.17.5.7 e2.2.0:7.12.8.10 r1.2.0:7.12.8.10 r2.1.-6:5.30.6.17 r2.1.-2:7.14.9.10 r2.1.1:5.37.7.15 r2.1.2:5.38.6.21 r2.1.3:5.39.9.11 r2.1.4:8.13.10.10
  r2.1.7:5.43.7.17 r2.1.8:8.14.9.12 w1.1.-2:3.3.4.2 w1.1.-1:3.4.5.2 w1.1.2:4.4.5.3 w1.1.4:4.5.6.3 w1.1.5:3.10.5.4 w1.1.6:4.6.7.3 w1.1.8:5.5.6.4 w2.1.-6:6.7.9.4 w2.1.-3:5.15.17.3 w2.1.-2:6.9.11.4 w2.1.-1:7.7.9.5 w2.1.1:5.19.21.3
  w2.1.3:5.21.23.3 w2.1.4:8.7.9.6 w2.1.7:5.25.27.3`);
const GROESSTES = liste(`e2.3.0:7.54 e3.1.0:4.21 e3.1.2:4.23 e3.2.0:7.60 r1.2.0:5.28 r1.3.0:7.54 r2.1.-4:5.32 r2.1.0:5.36 r2.1.8:5.44 r3.1.-6:7.72 r3.1.-4:7.74 r3.1.-2:7.76 r3.1.3:7.81 r3.1.4:7.82 r3.1.8:7.86 w1.3.0:7.27 w2.1.4:5.22 w2.1.5:5.23
  w2.1.8:5.26 w2.2.0:9.52 w3.1.-6:7.33 w3.1.-3:7.36 w3.1.-2:7.37 w3.1.-1:7.38 w3.1.0:7.39 w3.1.2:7.41 w3.1.3:7.42 w3.1.4:7.43 w3.1.6:7.45 w3.1.8:7.47`);
const BIS = 99;

const felder = (n: number) => `${n} ${n === 1 ? "Feld" : "Felder"}`, feldern = (n: number) => `${n} ${n === 1 ? "Feld" : "Feldern"}`;
/** alle passenden Beete; gedreht zählt nur an der Hauswand extra */
function alle(beet: BeetAngabe): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a <= BIS; a++) for (let b = beet.lage === "wand" ? 1 : a; b <= BIS; b++) if (passtBeet(beet, a, b)) out.push([a, b]);
  return out;
}
const ORT = { ring: "Um das Beet führt ein Weg", wand: "Das Beet liegt an einer Hauswand, der Weg um die anderen Seiten ist", ecke: "Das Beet liegt in einer Mauerecke, der Weg daran ist" } as const;
const lageSatz = ({ lage, weg }: BeetAngabe) => `${ORT[lage]}${lage === "ring" ? "," : ""} ${weg} ${weg === 1 ? "Platte" : "Platten"} breit.`;
function zielSatz({ mal, plus }: BeetAngabe, viele: boolean): string {
  const hat = viele ? "haben" : "hat", die = viele ? "die" : "das";
  if (mal > 1) return `${die} ${mal === 2 ? "doppelt" : "dreimal"} so viele Felder ${hat} wie der Weg Platten`;
  return plus === 0 ? `${die} genauso viele Felder ${hat} wie der Weg Platten` : `${die} genau ${felder(Math.abs(plus))} ${plus > 0 ? "mehr" : "weniger"} ${hat} als der Weg Platten`;
}
/** Mit der Seite a fest: „3b = 2 · (b + 4)“ bzw. „2b = b + 3 + 3“; Platten sind linear in b */
function gleichung(beet: BeetAngabe, a: number): string {
  const fest = platten(beet, a, 0), je = platten(beet, a, 1) - fest, mitB = (n: number) => (n === 1 ? "b" : `${n}b`), rechts = `${mitB(je)} + ${fest}`;
  return `${mitB(a)} = ${beet.mal > 1 ? `${beet.mal} · (${rechts})` : `${rechts}${beet.plus ? ` ${beet.plus > 0 ? "+" : "−"} ${Math.abs(beet.plus)}` : ""}`}`;
}
/** Bei dieser Breite wächst der Weg (mal genommen) genau so schnell wie das Beet: ab hier abwärts klappt es nie */
const zuSchmal = ({ lage, weg, mal }: BeetAngabe) => (lage === "ecke" ? 1 : 2) * weg * mal;

function erzeuge(level: Level, rng: Rng): Draft {
  const { beet, seiten } = pick(rng, level === 1 ? EINS : level === 2 ? ZWEI : GROESSTES), wand = beet.lage === "wand", [a, b] = seiten, g = zuSchmal(beet);
  const paare = Array.from({ length: seiten.length / 2 }, (_, i) => i), namen = wand ? ["an der Wand", "nach vorn"] : ["Breite", "Länge"];
  const nie = wand ? `Mit ${feldern(g)} an der Wand klappt es nie, egal wie weit das Beet nach vorn reicht.` : `Ein Beet, das nur ${felder(g)} breit ist, klappt nie, egal wie lang es ist.`;
  const basis = {
    brett: { art: "zahlen" as const, form: "beet" as const, beet, felder: paare.flatMap((i) => namen.map((n, k) => ({ name: `${"ab"[k]}${i + 1}`, titel: `${paare.length > 1 ? `Beet ${i + 1}, ` : ""}${n}`, stellen: 2, von: 1, bis: BIS }))) },
    loesung: { art: "zahlen" as const, texte: seiten.map(String) }, regelzeile: "Eine Platte ist so groß wie ein Feld.", ablauf: { dauer: 1.6 }, formeln: true,
    verlauf: { titel: "Geprüft: Felder und Platten", hoechstens: 6, zeile: { m: "beet.zeile" }, erst: "geprueft" as const },
  };
  if (level === 1) {
    const einzig = alle(beet).length === 1;
    return knobelAufgabe({
      ...basis, regeln: [{ r: "beet.passt" }], frage: `${lageSatz(beet)} Finde ein Beet, ${zielSatz(beet, false)}.`,
      tipps: ["Probiere ein kleines Beet und ein großes. Was wächst schneller, das Beet oder der Weg?", "Lass eine Seite gleich und verlängere nur die andere. Wie viel kommt bei Beet und Weg jedes Mal dazu?", wand ? `${einzig ? "Das Beet liegt" : "Bei einer Lösung liegt das Beet"} mit ${feldern(a)} an der Wand.` : `${einzig ? `Eine Seite ist` : "Bei einer Lösung ist eine Seite"} ${felder(a)} lang.`],
      weg: [
        { titel: "Eine Seite festlegen", text: `Lege eine Seite fest, zum Beispiel ${felder(a)}. Die andere ist b Felder lang. Dann muss gelten`, rechnung: [gleichung(beet, a)] },
        { titel: "Nachzählen", text: `Das stimmt für b = ${b}. Der Weg hat dann ${platten(beet, a, b)} Platten, das Beet ${felder(a * b)}.` },
      ],
      ueberraschung: nie,
    });
  }
  if (level === 2) {
    return knobelAufgabe({
      ...basis, regeln: [{ r: "beet.passt" }, { r: "beet.verschieden" }], frage: `${lageSatz(beet)} Finde zwei verschiedene Beete, ${zielSatz(beet, true)}.`,
      tipps: ["Lass eine Seite gleich und verlängere nur die andere. Bei welchen Breiten holt das Beet den Weg ein?", "Nimm eine feste Breite und nenne die andere Seite b. Stelle dafür eine Gleichung auf.", wand ? `Bei einem der Beete liegen ${felder(a)} an der Wand.` : `Bei einem der Beete ist eine Seite ${felder(a)} lang.`],
      weg: paare.flatMap((i) => [
        { titel: i ? "Eine andere Breite" : "Eine Seite festlegen", text: `${i ? "" : "Lege eine Seite fest und nenne die andere b. "}Bei ${feldern(seiten[2 * i])} muss gelten`, rechnung: [gleichung(beet, seiten[2 * i])] },
        { titel: i ? "Das zweite Beet" : "Das erste Beet", text: `Das ergibt b = ${seiten[2 * i + 1]}.` },
      ]),
      ueberraschung: nie,
    });
  }
  const weitere = alle(beet).filter(([c, d]) => c * d < a * b), kleinstes = Math.min(...weitere.map(([c, d]) => c * d));
  return knobelAufgabe({
    ...basis, regeln: [{ r: "beet.passt" }, { r: "beet.groesstes", ziel: a * b, weiter: true }], frage: `${lageSatz(beet)} Finde das größte Beet, ${zielSatz(beet, false)}.`,
    tipps: ["Finde erst irgendein Beet, bei dem es stimmt. Probiere dann ein schmaleres.", "Je schmaler das Beet, desto länger muss es werden. Bis zu welcher Breite holt es den Weg gerade noch ein?", wand ? `Beim größten Beet liegen ${felder(a)} an der Wand.` : `Beim größten Beet ist eine Seite ${felder(a)} lang.`],
    weg: [
      { titel: "Möglichst schmal", text: `Je schmaler das Beet, desto länger muss es sein. Bei ${feldern(a)}${wand ? " an der Wand" : ""} muss gelten`, rechnung: [gleichung(beet, a)] },
      { titel: "Das größte Beet", text: `Das ergibt b = ${b}, das Beet hat ${felder(a * b)}.` },
      { titel: "Schmaler geht nicht", text: nie },
    ],
    ueberraschung: `Es gibt noch ${weitere.length} kleinere Beete, bei denen es stimmt. Das kleinste hat ${kleinstes} Felder.`,
  });
}

export const beet = raetselBlock("knobel-term-beet", erzeuge);
