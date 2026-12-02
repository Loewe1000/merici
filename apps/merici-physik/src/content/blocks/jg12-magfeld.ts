// Jahrgang 12, Kapitel 2 „Magnetisches Feld“ (Block-IDs magf-*, hall-*; Katalog docs/physik/plan/KATALOG-JG12-13.md).
// Alle Blöcke haben drei Stufen. Nutzt die gebauten Formate feldlinien, dreifinger-regel, ggfra, messreihe,
// versuch-planen und messunsicherheit.
import type { BlockDef, Content, DreifingerGap, FeldQuelle, Rng } from "../types";
import { RAUM_RICHTUNGEN } from "../types";
import { kompassGap, richtungGap, bildGap } from "../physik/feldcheck";
import { dreifingerLoesung, RAUM_NAME } from "../physik/dreifinger";
import { messreihe, type MessreiheSpec } from "../physik/messreihe";
import { messunsicherheit } from "../physik/rechenformate";
import { versuchPlanen } from "../physik/begriffsformate";
import { intro, step, wahl, zuordnen, uMath, texZahl } from "../physik/formatkit";
import { gleichungMath } from "../physik/formelLatex";
import {
  R, between, block, fragen, frageSchritt, gg, pick, pickN, rechnen, rund, sg, shuffled, umrechnen, umrechnenSchritt,
  type Frage, type Gen, type Rel,
} from "./jg12-kit";
import { KONST_E, KONST_ME, KONST_MP, KT } from "./jg12-elfeld";

const de = (n: number) => String(n).replace(".", ",");
/** Hält den Fingerabdruck fest, wenn sich nur der Text einer Auswahloption ändert (neu → alt). */
const altOptionen = (content: Content[], alt: Record<string, string>): Content[] => content.map((c) => {
  if (c.t !== "choice") return c;
  const options = c.options.map((o) => alt[o] ?? o);
  if (options.every((o, i) => o === c.options[i])) return c;
  return { ...c, keyAs: [{ ...c, options, keyAs: undefined } as Content] } as Content;
});
const altSteps = <T extends { content: Content[] }>(steps: T[], alt: Record<string, string>): T[] =>
  steps.map((s) => ({ ...s, content: altOptionen(s.content, alt) }));
export const MU0 = 1.25663706e-6;
export const KT_MU0 = sg(MU0, "T·m/A", "μ_0", 4);

// ===========================================================================
// Dreifinger-Hilfen

/** Achse einer Raumrichtung: 0 senkrecht, 1 waagerecht, 2 zur Betrachterin */
export const achse = (i: number) => [0, 0, 1, 1, 2, 2][i]!;
export const richtungen = (rng: Rng): [number, number] => {
  const a = between(rng, 0, 5);
  const b = pick(rng, [0, 1, 2, 3, 4, 5].filter((i) => achse(i) !== achse(a)));
  return [a, b];
};
export const rn = (i: number) => RAUM_NAME[RAUM_RICHTUNGEN[i]!];
export const RZ = ["↑", "↓", "←", "→", "⊗", "⊙"];
export const dfGap = (ladung: "positiv" | "negativ", gegeben: DreifingerGap["gegeben"], gesucht: DreifingerGap["gesucht"]): DreifingerGap => ({ gap: "dreifinger", ladung, gegeben, gesucht });
export const dfStep = (instruction: string, gap: DreifingerGap, stromName: string, hint: string, explanation: string) =>
  step(instruction, [{ t: "dreifinger", draw: gap, stromName }], hint, explanation);

// ===========================================================================
// 2.1 Das magnetische Feld

// ---- magf-kompass-richtung
interface KompassQuelle {
  text: string;
  satz: string;
  tipp: string;
  q: FeldQuelle;
  plaetze: [number, number][];
}

const STAB_P: [number, number][] = [[60, 150], [200, 88], [340, 150], [200, 212]];
const HUF_P: [number, number][] = [[200, 40], [96, 100], [304, 100], [200, 200]];
const ERDE_P: [number, number][] = [[110, 150], [290, 150], [200, 40], [200, 262]];
const LEITER_P: [number, number][] = [[200, 90], [275, 150], [200, 210], [125, 150]];
const SPULE_P: [number, number][] = [[200, 150], [50, 150], [350, 150], [200, 70]];

const stabQuelle = (nord: "links" | "rechts", plaetze: [number, number][]): KompassQuelle => ({
  text: `des Stabmagneten mit Nordpol ${nord}`,
  satz: `Der Stabmagnet liegt mit dem Nordpol ${nord}.`,
  tipp: "Außerhalb des Magneten laufen die Feldlinien vom Nordpol zum Südpol. Der rote Nadelpol zeigt in Feldrichtung.",
  q: { art: "stab", nord }, plaetze,
});
const hufQuelle = (nord: "links" | "rechts", plaetze: [number, number][]): KompassQuelle => ({
  text: `des Hufeisenmagneten mit Nordpol ${nord}`,
  satz: `Der Hufeisenmagnet liegt mit dem Nordpol ${nord}.`,
  tipp: "Zwischen den Polen laufen die Feldlinien vom Nordpol zum Südpol. Der rote Nadelpol zeigt in Feldrichtung.",
  q: { art: "hufeisen", nord }, plaetze,
});
const MAG_QUELLEN: KompassQuelle[] = [
  stabQuelle("links", STAB_P), stabQuelle("links", STAB_P.slice(0, 2)), stabQuelle("links", STAB_P.slice(2)), stabQuelle("links", STAB_P.slice(1, 3)),
  stabQuelle("rechts", STAB_P), stabQuelle("rechts", STAB_P.slice(0, 3)), stabQuelle("rechts", STAB_P.slice(1, 4)),
  hufQuelle("links", HUF_P), hufQuelle("links", HUF_P.slice(0, 2)), hufQuelle("links", HUF_P.slice(1, 4)),
  hufQuelle("rechts", HUF_P), hufQuelle("rechts", HUF_P.slice(0, 3)),
  { text: "der Erde", satz: "Die Kompassnadel liegt im Magnetfeld der Erde.", tipp: "Der magnetische Nordpol der Erde liegt im geografischen Norden. Der rote Nadelpol zeigt dorthin.", q: { art: "erde" }, plaetze: ERDE_P },
  { text: "der Erde", satz: "Die Kompassnadel liegt im Magnetfeld der Erde.", tipp: "Der magnetische Nordpol der Erde liegt im geografischen Norden. Der rote Nadelpol zeigt dorthin.", q: { art: "erde" }, plaetze: ERDE_P.slice(0, 2) },
  { text: "der Erde", satz: "Die Kompassnadel liegt im Magnetfeld der Erde.", tipp: "Der magnetische Nordpol der Erde liegt im geografischen Norden. Der rote Nadelpol zeigt dorthin.", q: { art: "erde" }, plaetze: ERDE_P.slice(1, 4) },
];

const leiterQuelle = (strom: "heraus" | "hinein", plaetze: [number, number][]): KompassQuelle => ({
  text: `um den Leiter, in dem der Strom ${strom === "heraus" ? "aus der Zeichenebene heraus" : "in die Zeichenebene hinein"} fließt (${strom === "heraus" ? "⊙" : "⊗"})`,
  satz: `Der gerade Leiter steht senkrecht auf der Zeichenebene, der Strom fließt ${strom === "heraus" ? "zu dir hin" : "von dir weg"}.`,
  tipp: "Rechte-Hand-Regel: Der Daumen zeigt in Stromrichtung, die Finger zeigen die Feldrichtung.",
  q: { art: "leiter", strom }, plaetze,
});
const spuleQuelle = (vorne: "oben" | "unten", plaetze: [number, number][]): KompassQuelle => ({
  text: `der Spule, in deren vorderen Windungen der Strom nach ${vorne} fließt`,
  satz: `Bei der Spule fließt der Strom in den vorderen Windungen nach ${vorne}.`,
  tipp: "Rechte-Hand-Regel für die Spule: Die Finger zeigen in die Stromrichtung, der Daumen zeigt zum Nordpol.",
  q: { art: "spule", vorne }, plaetze,
});
const LEITER_QUELLEN: KompassQuelle[] = [
  leiterQuelle("heraus", LEITER_P), leiterQuelle("heraus", LEITER_P.slice(0, 2)), leiterQuelle("heraus", LEITER_P.slice(2)), leiterQuelle("heraus", LEITER_P.slice(1, 3)),
  leiterQuelle("hinein", LEITER_P), leiterQuelle("hinein", LEITER_P.slice(0, 2)), leiterQuelle("hinein", LEITER_P.slice(1, 4)),
  spuleQuelle("oben", SPULE_P), spuleQuelle("oben", SPULE_P.slice(0, 2)), spuleQuelle("oben", SPULE_P.slice(2)),
  spuleQuelle("unten", SPULE_P), spuleQuelle("unten", SPULE_P.slice(0, 3)),
];

const kompassStep = (rng: Rng, x: KompassQuelle) => step(
  `${x.satz} ${pick(rng, [
    "Drehe jede Nadel in die Feldrichtung. Der rote Teil ist der Nordpol der Nadel.",
    "Stelle jede Nadel so ein, dass ihr roter Nordpol in die Feldrichtung zeigt.",
    "Wohin zeigen die Nadeln? Drehe sie in die Feldrichtung.",
  ])}`,
  [{ t: "feldlinien", quelle: x.q, draw: kompassGap(x.q, x.plaetze) }],
  x.tipp,
  `Der rote Nordpol der Nadel zeigt in Feldrichtung. ${x.tipp}`,
);
const kompassL1: Gen = (rng) => {
  const q = pickN(rng, MAG_QUELLEN, 2);
  return { intro: [], steps: q.map((x) => kompassStep(rng, x)), context: q.map((x) => x.q.art).join("+") };
};
const kompassL2: Gen = (rng) => {
  const q = pickN(rng, LEITER_QUELLEN, 2);
  return { intro: [], steps: q.map((x) => kompassStep(rng, x)), context: q.map((x) => x.q.art).join("+") };
};
const KOMPASS_3: Frage[] = [
  {
    f: "Eine Kompassnadel liegt unter einem geraden Leiter, in dem kein Strom fließt. Sie zeigt nach Norden. Wohin schlägt sie aus, wenn der Strom eingeschaltet wird und das Feld des Leiters gleich stark wie das Erdfeld ist?",
    r: "Sie dreht sich um etwa 45 Grad.",
    w: [
      { text: "Sie bleibt in Nordrichtung, weil das Erdfeld stärker ist.", grund: "Beide Felder sind gleich stark. Die Nadel zeigt in die Summe beider Felder." },
      { text: "Sie dreht sich um 90 Grad.", grund: "90 Grad wären es nur, wenn das Erdfeld fehlte. Es ist aber noch da." },
      { text: "Sie dreht sich um 180 Grad.", grund: "180 Grad hieße, das Leiterfeld zeigt genau entgegen dem Erdfeld. Es steht aber senkrecht dazu." },
    ],
    h: "Die Nadel zeigt in Richtung des Gesamtfeldes aus beiden Quellen. Zeichne die beiden Pfeile.",
    e: "Zwei gleich lange, senkrechte Pfeile haben als Summe einen Pfeil unter 45 Grad.",
  },
  {
    f: "Zwei gleiche Stabmagnete liegen so, dass ihre Nordpole einander zugewandt sind. Wie zeigt eine Kompassnadel genau in der Mitte zwischen den Nordpolen?",
    r: "Es gibt dort keine Vorzugsrichtung, das Feld ist null.",
    w: [
      { text: "Der rote Pol der Nadel zeigt zum linken Nordpol.", grund: "In der Mitte sind beide Felder gleich stark und entgegengesetzt; eines allein setzt sich nicht durch." },
      { text: "Der rote Pol der Nadel zeigt zum rechten Nordpol.", grund: "In der Mitte sind beide Felder gleich stark und entgegengesetzt; eines allein setzt sich nicht durch." },
      { text: "Die Nadel zeigt senkrecht zur Verbindungslinie.", grund: "Die Felder beider Magnete liegen auf der Verbindungslinie, nicht quer dazu." },
    ],
    h: "Überlege, welche Richtung die Feldlinien beider Nordpole in der Mitte haben.",
    e: "In der Mitte heben sich die Felder beider Magnete auf.",
  },
  {
    f: "Zwei gleiche Stabmagnete liegen mit entgegengesetzten Polen einander zugewandt, Nordpol gegenüber Südpol. In welche Richtung zeigt die Nadel genau in der Mitte?",
    r: "Vom Nordpol zum Südpol des anderen Magneten.",
    w: [
      { text: "Quer zur Verbindungslinie.", grund: "Die Feldlinien laufen auf der Verbindungslinie der Pole." },
      { text: "Entgegengesetzt zur Verbindungslinie, vom Südpol zum Nordpol.", grund: "Außen laufen die Feldlinien vom Nordpol zum Südpol, nicht umgekehrt." },
      { text: "Es gibt keine Vorzugsrichtung.", grund: "Beide Felder zeigen in der Mitte in dieselbe Richtung und addieren sich." },
    ],
    h: "Feldlinien verlaufen außen vom Nordpol zum Südpol. Betrachte beide Magnete.",
    e: "Beide Felder haben in der Mitte die gleiche Richtung und addieren sich.",
  },
  {
    f: "Im Erdfeld zeigt eine Kompassnadel nach Norden. Du stellst einen Stabmagneten so neben die Nadel, dass sein Nordpol auf die Nadel zeigt. Wie ändert sich die Richtung des roten Poles?",
    r: "Der rote Pol dreht sich vom Nordpol des Magneten weg.",
    w: [
      { text: "Der rote Pol dreht sich zum Nordpol des Magneten hin.", grund: "Gleichnamige Pole stoßen sich ab: Der rote Nadelpol wird abgestoßen." },
      { text: "Die Nadel bleibt unverändert.", grund: "Der Magnet ist stärker als das Erdfeld und dreht die Nadel." },
      { text: "Die Nadel kippt senkrecht aus der Ebene.", grund: "Das Feld des Magneten liegt in der Ebene; die Nadel bleibt in der Ebene." },
    ],
    h: "Gleichnamige Magnetpole stoßen sich ab.",
    e: "Der rote Nadelpol ist ein Nordpol, er wird vom Nordpol des Magneten abgestoßen.",
  },
  {
    f: "Ein Leiter verläuft senkrecht durch die Zeichenebene, der Strom fließt zu dir hin (⊙). Du hältst eine Kompassnadel rechts vom Leiter in der Zeichenebene. Wohin zeigt der rote Pol, wenn das Leiterfeld viel stärker ist als das Erdfeld?",
    r: "Nach oben.",
    w: [
      { text: "Nach unten.", grund: "Die Feldlinien laufen bei Strom zu dir hin gegen den Uhrzeigersinn." },
      { text: "Nach links, zum Leiter hin.", grund: "Die Feldlinien sind Kreise um den Leiter. Wohin zeigen sie rechts vom Leiter? Nimm die Rechte-Hand-Regel." },
      { text: "Nach rechts, vom Leiter weg.", grund: "Rechts vom Leiter verläuft die Feldlinie senkrecht, nicht radial nach außen." },
    ],
    h: "Rechte-Hand-Regel: Daumen zu dir hin. Welche Richtung haben die Finger rechts vom Leiter?",
    e: "Rechts vom Leiter zeigen die Feldlinien nach oben.",
  },
  {
    f: "Eine Spule und ein Stabmagnet liegen nebeneinander. Die Spule ist abgeschaltet. Was zeigt eine Kompassnadel zwischen ihnen?",
    r: "Nur das Feld des Stabmagneten und der Erde.",
    w: [
      { text: "Das Feld der Spule, weil sie Kupfer enthält.", grund: "Kupfer allein erzeugt kein Magnetfeld; erst der Strom erzeugt es." },
      { text: "Gar keine Richtung, weil die Spule alles abschirmt.", grund: "Eine abgeschaltete Spule schirmt das Feld des Magneten nicht ab." },
      { text: "Immer nach Norden.", grund: "Der Stabmagnet in der Nähe dreht die Nadel aus der Nordrichtung." },
    ],
    h: "Ohne Strom entsteht kein Magnetfeld in der Spule.",
    e: "Nur Ströme erzeugen ein Feld in der Spule; der Magnet bestimmt die Nadelrichtung.",
  },
  {
    f: "Ein gerader Leiter verläuft waagerecht in der Zeichenebene, der Strom fließt nach rechts. Über dem Leiter liegt eine Kompassnadel. In welche Richtung zeigt ihr roter Pol?",
    r: "Aus der Zeichenebene heraus (⊙).",
    w: [
      { text: "In die Zeichenebene hinein (⊗).", grund: "Rechte-Hand-Regel: Daumen nach rechts, die Finger zeigen über dem Leiter aus der Ebene heraus." },
      { text: "Nach rechts, in Stromrichtung.", grund: "Die Feldlinien stehen senkrecht auf dem Leiter, nicht parallel zu ihm." },
      { text: "Nach oben.", grund: "Über dem Leiter zeigt die Feldlinie aus der Zeichenebene heraus, nicht nach oben." },
    ],
    h: "Rechte-Hand-Regel: Daumen in Stromrichtung, die Finger zeigen die Feldrichtung.",
    e: "Über dem Leiter zeigt das Feld aus der Zeichenebene heraus.",
  },
  {
    f: "Eine Kompassnadel liegt neben einem Stabmagneten und zeigt schräg. Du nimmst den Magneten weit weg. Wohin zeigt die Nadel danach?",
    r: "Nach Norden, in Richtung des Erdfeldes.",
    w: [
      { text: "In die Richtung, in die der Magnet zeigte.", grund: "Ohne den Magneten bleibt nur das Erdfeld übrig." },
      { text: "Sie bleibt schräg stehen.", grund: "Die Ausrichtung kam vom Magneten; ohne ihn richtet das Erdfeld die Nadel." },
      { text: "Sie zeigt nach unten.", grund: "Die Nadel bleibt waagerecht und folgt dem Erdfeld." },
    ],
    h: "Welches Feld bleibt übrig, wenn der Magnet weit weg ist?",
    e: "Ohne den Magneten richtet allein das Erdfeld die Nadel nach Norden aus.",
  },
  {
    f: "Zwei Kompassnadeln liegen auf derselben Feldlinie, die eine näher am Nordpol, die andere weiter weg. Wie zeigen die Nadeln?",
    r: "Beide zeigen in dieselbe Richtung.",
    w: [
      { text: "Sie zeigen entgegengesetzt.", grund: "Auf einer Feldlinie zeigt die Nadel überall in Feldrichtung." },
      { text: "Sie zeigen senkrecht zueinander.", grund: "Beide Nadeln folgen derselben Feldlinie, also derselben Richtung." },
      { text: "Die hintere Nadel zeigt gar nicht.", grund: "Auch weiter weg vom Pol ist das Feld vorhanden und richtet die Nadel aus." },
    ],
    h: "Auf einer Feldlinie zeigt die Nadel in Feldrichtung.",
    e: "Die Feldrichtung ist auf einer Feldlinie überall gleich.",
  },
  {
    f: "Du drehst einen Hufeisenmagneten um 180 Grad, sodass Nord- und Südpol die Plätze tauschen. Eine Kompassnadel liegt zwischen den Polen. Was geschieht?",
    r: "Die Nadel dreht sich um 180 Grad.",
    w: [
      { text: "Die Nadel bleibt gleich.", grund: "Das Feld zeigt nach dem Drehen in die entgegengesetzte Richtung." },
      { text: "Die Nadel dreht sich um 90 Grad.", grund: "Das Feld kehrt sich vollständig um, nicht nur um 90 Grad." },
      { text: "Die Nadel zeigt danach nach Norden.", grund: "Das Feld des Magneten ist viel stärker als das Erdfeld." },
    ],
    h: "Das Feld zwischen den Polen zeigt vom Nordpol zum Südpol.",
    e: "Nach dem Drehen zeigt das Feld in die entgegengesetzte Richtung; die Nadel folgt ihm.",
  },
];

// ---- magf-feldlinien-leiter
const LS_BILD: { text: string; q: FeldQuelle }[] = [
  { text: "eines geraden Leiters, in dem der Strom aus der Zeichenebene heraus fließt", q: { art: "leiter", strom: "heraus" } },
  { text: "eines geraden Leiters, in dem der Strom in die Zeichenebene hinein fließt", q: { art: "leiter", strom: "hinein" } },
  { text: "einer Spule, in deren vorderen Windungen der Strom nach oben fließt", q: { art: "spule", vorne: "oben" } },
  { text: "einer Spule, in deren vorderen Windungen der Strom nach unten fließt", q: { art: "spule", vorne: "unten" } },
];
const leiterBild: Gen = (rng) => {
  const ziel = pick(rng, LS_BILD);
  const andere = pickN(rng, [{ art: "stab", nord: "links" }, { art: "stab", nord: "rechts" }, { art: "leiter", strom: "heraus" }, { art: "leiter", strom: "hinein" }, { art: "spule", vorne: "oben" }, { art: "spule", vorne: "unten" }].filter((x) => JSON.stringify(x) !== JSON.stringify(ziel.q)) as FeldQuelle[], 2);
  const bilder = shuffled(rng, [{ ...ziel.q }, { ...ziel.q, umgekehrt: true }, ...andere]) as (FeldQuelle & { umgekehrt?: boolean })[];
  const richtig = bilder.findIndex((b) => !b.umgekehrt && JSON.stringify(b) === JSON.stringify(ziel.q));
  return { intro: [], context: ziel.q.art, steps: [step(`Welches Bild zeigt das Magnetfeld ${ziel.text}?`, [{ t: "feldlinien", draw: bildGap(bilder, richtig) }],
    "Nutze die Rechte-Hand-Regel: Beim geraden Leiter zeigt der Daumen in Stromrichtung, die Finger zeigen die Feldrichtung. Bei der Spule zeigen die Finger in Stromrichtung, der Daumen zum Nordpol.", ziel.q.art === "leiter" ? "Die Feldlinien des Leiters sind geschlossene Kreise um den Leiter. Ihre Richtung folgt aus der Rechte-Hand-Regel." : "Im Inneren der Spule laufen die Feldlinien gerade, außen in Bögen vom Nord- zum Südpol.")] };
};
const leiterRichtung: Gen = (rng) => {
  const q = pickN(rng, LS_BILD, 2);
  const frage = (x: { text: string }) => pick(rng, [
    `Ergänze die Richtung der Feldlinien ${x.text}. Tippe jede Marke an, bis der Pfeil richtig zeigt.`,
    `In welche Richtung laufen die Feldlinien ${x.text}? Tippe jede Marke an.`,
    `Stelle an jeder Marke die Feldrichtung ${x.text} ein.`,
  ]);
  return { intro: [], context: q[0]!.q.art, steps: q.map((x, i) => step(frage(x),
    [{ t: "feldlinien", quelle: x.q, draw: richtungGap(x.q, i === 0 ? 3 : between(rng, 2, 4)) }],
    x.q.art === "leiter" ? "Rechte-Hand-Regel: Daumen in Stromrichtung, die Finger krümmen sich in Feldrichtung." : "Rechte-Hand-Regel: Finger in Stromrichtung, der Daumen zeigt zum Nordpol. Innen verlaufen die Feldlinien zum Nordpol.",
    x.q.art === "leiter" ? "Strom aus der Ebene heraus: gegen den Uhrzeigersinn. Strom in die Ebene hinein: im Uhrzeigersinn." : "Innerhalb der Spule zeigt das Feld zum Nordpol, außen verlaufen die Feldlinien vom Nordpol zum Südpol zurück.")) };
};
const LEITER_3: Frage[] = [
  {
    f: "Zwei lange, parallele Leiter führen Strom in dieselbe Richtung. Wie ist das Magnetfeld in der Mitte zwischen ihnen?",
    r: "Die Felder heben sich in der Mitte auf.",
    w: [
      { text: "Die Felder addieren sich, das Feld ist doppelt so stark.", grund: "Zwischen gleichgerichteten Strömen zeigen die Felder in entgegengesetzte Richtungen." },
      { text: "Das Feld ist in der Mitte am stärksten.", grund: "In der Mitte heben sich die Felder auf; dort ist es am schwächsten." },
      { text: "Zwischen den Leitern gibt es kein Magnetfeld.", grund: "Neben den Leitern gibt es ein Feld; nur in der Mitte ist die Summe null." },
    ],
    h: "Zeichne die Kreise um beide Leiter und die Richtung zwischen ihnen.",
    e: "Zwischen zwei gleichgerichteten Strömen zeigen die Felder in entgegengesetzte Richtungen und heben sich in der Mitte auf.",
  },
  {
    f: "Zwei lange, parallele Leiter führen gleich große Ströme in entgegengesetzte Richtungen. Wie ist das Feld in der Mitte zwischen ihnen?",
    r: "Die Felder addieren sich, das Feld ist stark.",
    w: [
      { text: "Die Felder heben sich auf, das Feld ist null.", grund: "Bei Gegenstrom zeigen beide Felder zwischen den Leitern in dieselbe Richtung." },
      { text: "Das Feld ist so stark wie bei einem Leiter.", grund: "Beide Felder wirken in dieselbe Richtung und addieren sich." },
      { text: "Es gibt zwischen den Leitern kein Feld.", grund: "Gerade zwischen Gegenströmen ist das Feld besonders stark." },
    ],
    h: "Beachte die Rechte-Hand-Regel für beide Leiter.",
    e: "Bei Gegenstrom zeigen beide Felder zwischen den Leitern in dieselbe Richtung.",
  },
  {
    f: "Zwei Leiter mit Gegenstrom liegen nebeneinander, es sind Hin- und Rückleiter eines Kabels. Wie ist das Feld weit außerhalb?",
    r: "Es ist schwach, weil sich die Felder fast aufheben.",
    w: [
      { text: "Es ist doppelt so stark wie bei einem Leiter.", grund: "Außen sind die Beträge fast gleich und die Richtungen entgegengesetzt." },
      { text: "Es ist stärker als das Feld zwischen den Leitern.", grund: "Zwischen den Leitern addieren sich die Felder; außen heben sie sich fast auf." },
      { text: "Es ist unendlich groß.", grund: "Mit dem Abstand wird das Feld schwächer, nicht größer." },
    ],
    h: "Aus großer Entfernung liegen beide Leiter praktisch an derselben Stelle.",
    e: "Außen sind die Beträge fast gleich, die Richtungen entgegengesetzt.",
  },
  {
    f: "Welche Form haben die Feldlinien um einen langen, geraden Leiter?",
    r: "Konzentrische Kreise um den Leiter.",
    w: [
      { text: "Gerade Linien, die parallel zum Leiter verlaufen.", grund: "Die Feldlinien stehen senkrecht auf dem Leiter und sind geschlossen." },
      { text: "Radiale Linien vom Leiter weg.", grund: "Das Feld hat keinen Anfang und kein Ende; es läuft im Kreis." },
      { text: "Spiralen entlang des Leiters.", grund: "Die Feldlinien sind geschlossene Kreise in Ebenen senkrecht zum Leiter." },
    ],
    h: "Das Feld hat keinen Anfang und kein Ende.",
    e: "Die Feldlinien sind geschlossene Kreise um den Leiter.",
  },
  {
    f: "Wie verlaufen die Feldlinien im Inneren einer langen Spule?",
    r: "Parallel zur Achse, fast homogen.",
    w: [
      { text: "Als Kreise um die Achse.", grund: "Im Inneren laufen die Feldlinien gerade parallel zur Achse." },
      { text: "Radial nach außen.", grund: "Das Feld zeigt im Inneren entlang der Achse, nicht nach außen." },
      { text: "Gar nicht, innen ist kein Feld.", grund: "Gerade im Inneren ist das Feld der Spule besonders stark." },
    ],
    h: "Das Spuleninnere ähnelt dem Feld zwischen den Platten eines Kondensators.",
    e: "Im Inneren einer langen Spule ist das Feld nahezu homogen.",
  },
  {
    f: "Du kehrst die Stromrichtung in einer Spule um. Was geschieht mit dem Magnetfeld?",
    r: "Das Feld kehrt seine Richtung um.",
    w: [
      { text: "Das Feld bleibt gleich.", grund: "Die Rechte-Hand-Regel verknüpft Stromrichtung und Feldrichtung." },
      { text: "Das Feld verschwindet.", grund: "Der Strom fließt weiter, nur in die andere Richtung." },
      { text: "Das Feld wird doppelt so stark.", grund: "Die Stromstärke bleibt gleich; nur die Richtung ändert sich." },
    ],
    h: "Die Rechte-Hand-Regel verknüpft Stromrichtung und Feldrichtung.",
    e: "Umpolen vertauscht Nord- und Südpol der Spule.",
  },
  {
    f: "Ein gerader Leiter verläuft in der Zeichenebene senkrecht nach oben, der Strom fließt nach oben. Rechts vom Leiter liegt ein Punkt. In welche Richtung zeigt dort das Magnetfeld?",
    r: "In die Zeichenebene hinein (⊗).",
    w: [
      { text: "Aus der Zeichenebene heraus (⊙).", grund: "Rechte-Hand-Regel: Daumen nach oben, die Finger zeigen rechts vom Leiter in die Ebene hinein." },
      { text: "Nach oben, in Stromrichtung.", grund: "Die Feldlinien stehen senkrecht auf dem Leiter, nicht parallel zu ihm." },
      { text: "Nach rechts, vom Leiter weg.", grund: "Die Feldlinien sind Kreise um den Leiter; rechts verläuft die Tangente in die Ebene hinein." },
    ],
    h: "Rechte-Hand-Regel: Daumen in Stromrichtung, die Finger zeigen die Feldrichtung.",
    e: "Rechts vom Leiter zeigt das Feld in die Zeichenebene hinein.",
  },
  {
    f: "Bei einer Spule liegt der Nordpol links. Wie verlaufen die Feldlinien außerhalb der Spule?",
    r: "Vom Nordpol links zum Südpol rechts.",
    w: [
      { text: "Vom Südpol links zum Nordpol rechts.", grund: "Außen laufen die Feldlinien immer vom Nordpol zum Südpol." },
      { text: "Nur im Inneren der Spule.", grund: "Das Feld existiert auch außerhalb; dort laufen die Linien zurück." },
      { text: "Kreisförmig um die Spulenachse.", grund: "Das gilt für einen geraden Leiter, nicht für die Spule." },
    ],
    h: "Außen verlaufen die Feldlinien vom Nordpol zum Südpol.",
    e: "Außen laufen die Feldlinien vom Nordpol links zum Südpol rechts zurück.",
  },
  {
    f: "Zwei gleiche Spulen liegen auf derselben Achse hintereinander. In der zweiten Spule fließt der Strom entgegengesetzt zur ersten. Wie ist das Feld zwischen den Spulen?",
    r: "Es ist schwach, die Felder heben sich auf.",
    w: [
      { text: "Es ist doppelt so stark.", grund: "Die Felder der beiden Spulen zeigen zwischen ihnen in entgegengesetzte Richtungen." },
      { text: "Es ist stärker als bei einer einzelnen Spule.", grund: "Bei entgegengesetztem Strom heben sich die Felder teilweise auf." },
      { text: "Es zeigt nach außen.", grund: "Das Feld liegt auf der Spulenachse, nicht quer dazu." },
    ],
    h: "Betrachte die Richtung des Feldes jeder Spule auf der gemeinsamen Achse.",
    e: "Bei entgegengesetzten Strömen zeigen die Felder zwischen den Spulen in entgegengesetzte Richtungen.",
  },
  {
    f: "Du verdoppelst die Stromstärke in einer langen Spule. Was geschieht mit der Flussdichte im Inneren?",
    r: "Sie wird doppelt so stark.",
    w: [
      { text: "Sie halbiert sich.", grund: "Die Flussdichte wächst mit der Stromstärke." },
      { text: "Sie wird viermal so stark wie vorher.", grund: "Die Flussdichte ist proportional zur Stromstärke, nicht zu ihrem Quadrat." },
      { text: "Sie bleibt gleich.", grund: "Die Stromstärke geht in die Formel der Spule ein." },
    ],
    h: "Die Flussdichte einer Spule ist proportional zur Stromstärke.",
    e: "Doppelte Stromstärke gibt doppelte Flussdichte.",
  },
  {
    f: "Du verdoppelst den Abstand von einem langen geraden Leiter. Was geschieht mit der Flussdichte?",
    r: "Sie halbiert sich.",
    w: [
      { text: "Sie verdoppelt sich.", grund: "Mit dem Abstand wird das Feld schwächer." },
      { text: "Sie viertelt sich.", grund: "Die Flussdichte nimmt mit der ersten Potenz des Abstands ab." },
      { text: "Sie bleibt gleich.", grund: "Das Feld eines Leiters hängt vom Abstand ab." },
    ],
    h: "Die Flussdichte eines geraden Leiters nimmt mit dem Abstand ab.",
    e: "Doppelter Abstand gibt halbe Flussdichte.",
  },
];

// ---- magf-leiterkraft
const kraftL1: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const gap = dfGap("positiv", { strom: s, feld: f }, ["kraft"]);
  const o = dreifingerLoesung(gap);
  const ort = pick(rng, [
    "Ein Leiter hängt in einer Stromwaage.",
    "Ein Leiterstück liegt zwischen den Polen eines Magneten.",
    "Ein Draht schwingt in einem Versuch zur Leiterschaukel.",
    "Ein Leiter ist in einem Lautsprecher montiert.",
  ]);
  return { intro: [], context: "Richtung der Kraft", steps: [dfStep(`${ort} Die technische Stromrichtung zeigt ${rn(s)}, das Magnetfeld zeigt ${rn(f)}. In welche Richtung wirkt die Kraft auf den Leiter?`, gap, "Strom im Leiter",
    "Rechte Hand: Daumen in Stromrichtung, Zeigefinger in Feldrichtung, der Mittelfinger zeigt die Kraft.", `Daumen ${RZ[s]}, Zeigefinger ${RZ[f]}: Der Mittelfinger zeigt ${rn(o.kraft)} (${RZ[o.kraft]}).`)] };
};
const kraftL2: Gen = (rng) => {
  const B = pick(rng, [20, 40, 50, 80, 100, 150, 200, 300]), I = pick(rng, [1, 2, 3, 4, 5, 8, 10]), l = pick(rng, [2, 3, 4, 5, 8, 10]);
  return rechnen(rng, {
    stufe: 2, rel: R.FBIL, ziel: "F", context: "Betrag der Kraft",
    vals: { B: [B, "mT"], I: [I, "A"], l: [l, "cm"] }, einheit: "mN", units: ["mN", "N", "µN", "mT"],
    vor: [umrechnenSchritt([{ symbol: "B", wert: B, von: "mT", nach: "T" }, { symbol: "l", wert: l, von: "cm", nach: "m" }])],
    aufgabe: `Ein Leiterstück der Länge ${sg(l, "cm", "l")} steht senkrecht zu einem homogenen Magnetfeld mit ${sg(B, "mT", "B")}, es fließt der Strom ${sg(I, "A", "I")}. Wie groß ist die Kraft auf den Leiter?`,
    tipp: "Setze die umgerechneten Werte in die Formel für die Leiterkraft ein und rechne aus.",
  });
};
const kraftL3: Gen = (rng) => {
  const alpha = pick(rng, [30, 45, 60]);
  const B = pick(rng, [50, 80, 100, 150, 200]), I = pick(rng, [2, 3, 4, 5, 6]), l = pick(rng, [5, 8, 10, 12]);
  const sin = Math.sin((alpha * Math.PI) / 180);
  const Bp = rund(B * 1e-3 * sin, 4);
  const F = rund(Bp * I * l * 1e-2 * 1000, 3);
  return {
    context: "Winkel zwischen B und Leiter",
    intro: intro(`Ein gerader Leiter der Länge ${sg(l, "cm", "l")} liegt im Magnetfeld mit ${sg(B, "mT", "B")}. Er bildet mit den Feldlinien den Winkel $\\alpha = ${alpha}^{\\circ}$. Es fließt der Strom ${sg(I, "A", "I")}.`),
    steps: [
      umrechnenSchritt([{ symbol: "B", wert: B, von: "mT", nach: "T" }, { symbol: "l", wert: l, von: "cm", nach: "m" }]),
      step("Es gilt $B_{\\perp} = B \\cdot \\sin(\\alpha)$. Wie groß ist die Komponente des Magnetfeldes senkrecht zum Leiter?",
        [{ t: "groesse", draw: { gap: "groesse", answer: Bp, unit: "T", unitMode: "any", relTolerance: 0.02, label: "$B_{\\perp} =$", units: ["T", "mT", "µT", "A"] } }],
        `Berechne $\\sin(${alpha}^{\\circ})$ mit dem Taschenrechner.`,
        `$B_{\\perp} = ${texZahl(B / 1000)}\\,\\mathsf{T} \\cdot \\sin(${alpha}^{\\circ})$ ergibt ${sg(Bp, "T")}.`,
        { keyInstruction: "Wie groß ist die Komponente des Magnetfeldes senkrecht zum Leiter? Es gilt $B_{\\perp} = B \\cdot \\sin(\\alpha)$." }),
      step("Es gilt $F = B_{\\perp} \\cdot I \\cdot l$. Wie groß ist die Kraft auf den Leiter?",
        [{ t: "groesse", draw: { gap: "groesse", answer: F, unit: "mN", unitMode: "any", relTolerance: 0.03, label: "$F =$", units: ["mN", "N", "µN", "T"] } }],
        "Setze die umgerechneten Werte ein und rechne aus.",
        `$F = ${texZahl(Bp)}\\,\\mathsf{T} \\cdot ${I}\\,\\mathsf{A} \\cdot ${texZahl(l / 100)}\\,\\mathsf{m}$ ergibt ${sg(F, "mN", "F")}. Bei $\\alpha = 90^{\\circ}$ wäre die Kraft am größten.`,
        { keyInstruction: "Wie groß ist die Kraft auf den Leiter? Es gilt $F = B_{\\perp} \\cdot I \\cdot l$." }),
    ],
  };
};

// ===========================================================================
// 2.2 Quantitative Beschreibung des Magnetfelds

const BDEF: Rel = { gl: "B = F / (I · l)", links: "B", rechts: "F/(I*l)", sym: ["B", "F", "I", "l"], loes: { F: "B*I*l", I: "F/(B*l)", l: "F/(B*I)" },
  falsch: [{ gleichung: "B = (F · I) / l", grund: "Die Flussdichte ist die Kraft je Stromstärke und Länge: $I$ und $l$ stehen beide im Nenner." }, { gleichung: "B = F · I · l", grund: "Die Kraft wird durch $I \\cdot l$ geteilt, nicht damit multipliziert." }, { gleichung: "B = (I · l) / F", grund: "Zähler und Nenner sind vertauscht: Die Kraft steht oben." }] };
const defL1: Gen = (rng) => {
  const F = pick(rng, [2, 3, 4, 6, 8, 10, 12, 20]), I = pick(rng, [1, 2, 4, 5]), l = pick(rng, [2, 4, 5, 10]);
  return gg(rng, { rel: BDEF, ziel: "B", vals: { F: [F, "mN"], I: [I, "A"], l: [l, "cm"] }, stufe: 1, einheit: "mT", units: ["mT", "T", "µT", "mN"], context: "B berechnen", namen: { B: "magnetische Flussdichte", l: "Länge im Feld" },
    zusammen: true, antwortsatz: false,
    aufgabe: `Ein Leiterstück der Länge ${sg(l, "cm", "l")} steht senkrecht zu einem homogenen Magnetfeld. Bei der Stromstärke ${sg(I, "A", "I")} wirkt auf den Leiter die Kraft ${sg(F, "mN", "F")}. Wie groß ist die magnetische Flussdichte?`,
    antwort: "Die magnetische Flussdichte beträgt {wert}." });
};
const DEF_FAELLE: { wert: number; von: string; nach: string }[] = [
  { wert: 0.2, von: "mT", nach: "µT" }, { wert: 0.35, von: "mT", nach: "µT" }, { wert: 0.5, von: "mT", nach: "µT" },
  { wert: 1.2, von: "mT", nach: "µT" }, { wert: 2.5, von: "mT", nach: "µT" }, { wert: 4.7, von: "mT", nach: "µT" },
  { wert: 8, von: "mT", nach: "µT" }, { wert: 12, von: "mT", nach: "µT" }, { wert: 25, von: "mT", nach: "µT" },
  { wert: 40, von: "mT", nach: "µT" }, { wert: 0.2, von: "T", nach: "mT" }, { wert: 0.05, von: "T", nach: "mT" },
  { wert: 0.002, von: "T", nach: "µT" }, { wert: 300, von: "µT", nach: "mT" }, { wert: 1500, von: "µT", nach: "mT" },
];
const DEF_FRAGEN: Frage[] = [
  {
    f: "Welche Größe im Nenner von $B = \\frac{F}{I \\cdot l}$ entspricht in der Analogie der Probeladung $q$ von $E = \\frac{F}{q}$?",
    r: "Das Produkt $I \\cdot l$.",
    w: [
      { text: "Die Kraft $F$.", grund: "Die Kraft steht in beiden Formeln im Zähler, nicht im Nenner." },
      { text: "Die Länge $l$ allein.", grund: "Die Probeladung entspricht dem Produkt aus Stromstärke und Länge." },
      { text: "Die Spannung $U$.", grund: "Die Spannung kommt in der Formel für $B$ nicht vor." },
    ],
    h: "Beide Feldstärken sind eine Kraft je Probe.",
    e: "Ein Leiterstück der Länge $l$ mit der Stromstärke $I$ spielt die Rolle der Probeladung.",
  },
  {
    f: "Welche Einheit hat die magnetische Flussdichte?",
    r: "Tesla (T).",
    w: [
      { text: "Newton (N).", grund: "Newton ist die Einheit der Kraft, nicht der Flussdichte." },
      { text: "Ampere (A).", grund: "Ampere ist die Einheit der Stromstärke." },
      { text: "Volt (V).", grund: "Volt ist die Einheit der Spannung." },
    ],
    h: "Die Einheit steht im Katalog neben der Größe.",
    e: "Die magnetische Flussdichte wird in Tesla gemessen.",
  },
  {
    f: "Wie ist ein Tesla definiert?",
    r: "$1\\,\\mathsf{T} = 1\\,\\mathsf{\\frac{N}{A \\cdot m}}$.",
    w: [
      { text: "$1\\,\\mathsf{T} = 1\\,\\mathsf{\\frac{N \\cdot m}{A}}$.", grund: "Die Länge steht im Nenner, nicht im Zähler." },
      { text: "$1\\,\\mathsf{T} = 1\\,\\mathsf{\\frac{A \\cdot m}{N}}$.", grund: "Zähler und Nenner sind vertauscht." },
      { text: "$1\\,\\mathsf{T} = 1\\,\\mathsf{N \\cdot A \\cdot m}$.", grund: "Die Kraft wird durch Stromstärke und Länge geteilt." },
    ],
    h: "Setze die Einheiten von $F$, $I$ und $l$ in $B = \\frac{F}{I \\cdot l}$ ein.",
    e: "$1\\,\\mathsf{T} = 1\\,\\mathsf{\\frac{N}{A \\cdot m}}$.",
  },
  {
    f: "Auf einen Leiter der Länge 1 m wirkt bei 1 A im Magnetfeld die Kraft 1 N. Wie groß ist die Flussdichte?",
    r: "1 T.",
    w: [
      { text: "1 N.", grund: "Gesucht ist die Flussdichte, nicht die Kraft." },
      { text: "1 A/m.", grund: "Die Einheit der Flussdichte ist Tesla, nicht Ampere je Meter." },
      { text: "0,5 T.", grund: "Setze $F = 1\\,\\mathsf{N}$, $I = 1\\,\\mathsf{A}$ und $l = 1\\,\\mathsf{m}$ ein." },
    ],
    h: "Wie hängt die Flussdichte von Kraft, Strom und Länge ab?",
    e: "$B = \\frac{1\\,\\mathsf{N}}{1\\,\\mathsf{A} \\cdot 1\\,\\mathsf{m}} = 1\\,\\mathsf{T}$.",
  },
  {
    f: "Welche Größe beschreibt die magnetische Flussdichte?",
    r: "Die Kraft je Stromstärke und Länge.",
    w: [
      { text: "Die Kraft mal Stromstärke und Länge.", grund: "Die Kraft wird durch Stromstärke und Länge geteilt." },
      { text: "Die Ladung je Zeit.", grund: "Das ist die Stromstärke." },
      { text: "Die Energie je Ladung.", grund: "Das ist die Spannung." },
    ],
    h: "Lies die Formel $B = \\frac{F}{I \\cdot l}$ als Wort.",
    e: "Die Flussdichte ist die Kraft je Stromstärke und Länge.",
  },
  {
    f: "Warum steht die Länge im Nenner von $B = \\frac{F}{I \\cdot l}$?",
    r: "Weil ein längerer Leiter mehr Kraft spürt.",
    w: [
      { text: "Weil die Länge die Kraft verringert.", grund: "Ein längerer Leiter im Feld spürt mehr Kraft, nicht weniger." },
      { text: "Weil die Flussdichte mit der Länge wächst.", grund: "Bei gleicher Kraft wird die Flussdichte mit längerem Leiter kleiner." },
      { text: "Weil die Länge keine Rolle spielt.", grund: "Die Länge steht ausdrücklich in der Formel." },
    ],
    h: "Bei gleicher Flussdichte: Was passiert mit der Kraft, wenn der Leiter länger wird?",
    e: "Bei gleichem $B$ und $I$ wächst die Kraft mit der Länge. Also gilt $B = \\frac{F}{I \\cdot l}$.",
  },
  {
    f: "Die Kraft auf einen Leiter im Magnetfeld ist null. Was ist eine mögliche Ursache?",
    r: "Der Leiter liegt parallel zum Feld.",
    w: [
      { text: "Die Stromstärke ist besonders groß.", grund: "Eine große Stromstärke würde die Kraft vergrößern." },
      { text: "Die Flussdichte ist besonders groß.", grund: "Eine große Flussdichte würde die Kraft vergrößern." },
      { text: "Der Leiter ist besonders lang.", grund: "Ein langer Leiter im Feld spürt eine große Kraft." },
    ],
    h: "Die Kraft hängt vom Winkel zwischen Leiter und Feld ab.",
    e: "Bei parallelem Verlauf ist der Winkel null. Dann verschwindet die Kraft.",
  },
  {
    f: "Bei gleicher Kraft wird die Stromstärke verdoppelt. Was geschieht mit der Flussdichte?",
    r: "B halbiert sich.",
    w: [
      { text: "B verdoppelt sich.", grund: "$I$ steht im Nenner: Größere Stromstärke bedeutet kleinere Flussdichte." },
      { text: "B bleibt gleich.", grund: "Die Flussdichte hängt von der Stromstärke ab." },
      { text: "B vervierfacht sich.", grund: "Die Stromstärke geht in der ersten Potenz ein." },
    ],
    h: "Lies $B = \\frac{F}{I \\cdot l}$: Was macht eine größere Stromstärke mit $B$?",
    e: "Doppelte Stromstärke halbiert die Flussdichte bei gleicher Kraft.",
  },
  {
    f: "Welche Einheit ist gleichwertig zu $1\\,\\mathsf{T}$?",
    r: "$1\\,\\mathsf{\\frac{V \\cdot s}{m^2}}$.",
    w: [
      { text: "$1\\,\\mathsf{\\frac{V \\cdot m^2}{s}}$.", grund: "Der Fluss ist Spannung mal Zeit; die Fläche steht im Nenner." },
      { text: "$1\\,\\mathsf{\\frac{s}{V \\cdot m^2}}$.", grund: "Zähler und Nenner sind vertauscht." },
      { text: "$1\\,\\mathsf{V \\cdot s \\cdot m^2}$.", grund: "Die Fläche steht im Nenner, nicht im Zähler." },
    ],
    h: "Ersetze $1\\,\\mathsf{N}$ durch $1\\,\\mathsf{\\frac{J}{m}}$ und $1\\,\\mathsf{J}$ durch $1\\,\\mathsf{V \\cdot A \\cdot s}$.",
    e: "$1\\,\\mathsf{T} = 1\\,\\mathsf{\\frac{N}{A \\cdot m}} = 1\\,\\mathsf{\\frac{V \\cdot s}{m^2}}$.",
  },
  {
    f: "Warum ist die magnetische Flussdichte ein Vektor?",
    r: "Sie hat einen Betrag und eine Richtung.",
    w: [
      { text: "Sie hat nur einen Betrag und keine Richtung.", grund: "Die Richtung der Feldlinien gehört zur Flussdichte." },
      { text: "Sie ist immer negativ und zeigt nach unten.", grund: "Die Flussdichte kann in jede Richtung zeigen; das Vorzeichen hängt von der Orientierung ab." },
      { text: "Sie hat die Einheit Newton und ist eine Kraft.", grund: "Die Flussdichte hat die Einheit Tesla, nicht Newton." },
    ],
    h: "Ein Vektor hat Betrag und Richtung.",
    e: "Die Flussdichte beschreibt Stärke und Richtung des Magnetfeldes.",
  },
];
const defL2: Gen = (rng) => {
  const f = pick(rng, DEF_FAELLE);
  const ziel = rund(umrechnen(f.wert, f.von, f.nach), 6);
  const q = pick(rng, DEF_FRAGEN);
  return {
    context: "Einheiten und Definition",
    intro: intro("Die magnetische Flussdichte beschreibt, wie stark ein Magnetfeld wirkt. Vergleiche sie mit der elektrischen Feldstärke."),
    steps: [
      step(`Rechne ${sg(f.wert, f.von, "B")} in die Einheit ${uMath(f.nach)} um.`,
        [{ t: "groesse", draw: { gap: "groesse", answer: ziel, unit: f.nach, unitMode: "exact", relTolerance: 0.005, label: "$B =$", units: [f.nach, f.von] } }],
        "Eine Einheit mit Vorsatz steht für eine Zehnerpotenz. Rechne über die Einheit $\\mathsf{T}$ um.",
        `${sg(f.wert, f.von, "B")} sind ${sg(ziel, f.nach, "B")}.`),
      frageSchritt(rng, q),
    ],
  };
};
const defL3: Gen = (rng) => {
  const l = pick(rng, [4, 5, 8, 10]); // cm
  const B = pick(rng, [20, 30, 40, 50, 80, 100, 150]); // mT
  const xs = [1, 2, 3, 4, 5, 6];
  const spec: MessreiheSpec = {
    aufgabe: `Mit einer Stromwaage misst du die Kraft auf einen Leiter der Länge ${sg(l, "cm", "l")} im homogenen Feld eines Magneten bei verschiedenen Stromstärken. Bestimme aus den Messwerten die magnetische Flussdichte.`,
    stufe: 3, x: { symbol: "I", name: "Stromstärke", einheit: "A" }, y: { symbol: "F", name: "Kraft", einheit: "mN" }, xs, modell: "proportional", params: [B * l / 100], rauschen: 0.03,
    steigung: { einheit: "mN/A", units: ["mN/A", "N/A", "A/mN"] },
    deutung: {
      frage: "Was bedeutet die Steigung im Diagramm der Kraft gegen die Stromstärke?",
      richtig: "Die Steigung ist $B \\cdot l$, also die Kraft je Ampere.",
      falsch: [
        { text: "Die Steigung ist die Stromstärke, bei der die Kraft genau 1 mN beträgt.", grund: "Die Steigung hat die Einheit mN/A, also Kraft je Stromstärke, nicht Stromstärke." },
        { text: "Die Steigung ist die Länge des Leiters.", grund: "Die Steigung hat die Einheit mN/A; die Länge hat die Einheit cm." },
        { text: "Die Steigung ist die Spannung der Quelle.", grund: "Die Steigung hat die Einheit mN/A; die Spannung hat die Einheit V." },
      ],
    },
  };
  const a = messreihe(spec, rng);
  const bWert = rund((a.steigung / l) * 100, 3);
  const mTex = a.steigung.toFixed(3).replace(".", "{,}");
  const ergebnis = step(`Es gilt $B = \\frac{m}{l}$ mit $l = ${l}\\,\\mathsf{cm}$. Wie groß ist die magnetische Flussdichte aus der Steigung?`,
    [{ t: "groesse", draw: { gap: "groesse", answer: bWert, unit: "mT", unitMode: "any", relTolerance: a.relTol, label: "$B =$", units: ["mT", "T", "µT", "mN/A"] } }],
    "Setze die Steigung in die Formel ein. Achte auf die Einheit.",
    `$B = \\frac{${mTex}\\,\\mathsf{mN/A}}{${l}\\,\\mathsf{cm}}$ ergibt ${sg(bWert, "mT", "B")}.`,
    { keyInstruction: `Berechne die magnetische Flussdichte aus der Steigung. Es gilt $B = \\frac{m}{l}$ mit $l = ${l}\\,\\mathsf{cm}$.` });
  return { intro: a.intro, steps: altSteps([...a.steps, ergebnis], {
    "Die Steigung ist die Stromstärke, bei der die Kraft genau 1 mN beträgt.": "Die Steigung ist die Stromstärke bei der Kraft 1 mN.",
  }), context: "Stromwaage" };
};

// ---- magf-stromwaage-planen
const waageAufbau = [
  { teil: "Stromquelle", rolle: "liefert den einstellbaren Strom durch den Leiter" }, { teil: "Magnet (Hufeisenmagnet)", rolle: "erzeugt das homogene Magnetfeld" },
  { teil: "Regelwiderstand", rolle: "stellt die Stromstärke in kleinen Schritten ein" }, { teil: "Stativ mit Aufhängung", rolle: "hält den Leiter beweglich im Feld" }, { teil: "Polschuhe", rolle: "machen das Feld zwischen den Polen möglichst homogen" },
  { teil: "Leiterschaukel oder Leiterschleife", rolle: "trägt den Strom im Feld und erfährt die Kraft" }, { teil: "Waage oder Kraftmesser", rolle: "misst die Kraft auf den Leiter" }, { teil: "Amperemeter", rolle: "misst die Stromstärke im Leiter" },
];
const waageL1: Gen = (rng) => {
  const t = pickN(rng, waageAufbau, between(rng, 3, 4));
  return { context: "Aufbau", intro: intro("Mit einer Stromwaage untersuchst du die Kraft auf einen stromdurchflossenen Leiter im Magnetfeld."),
    steps: [step("Ordne jedem Bauteil der Stromwaage seine Aufgabe zu.", [zuordnen(rng, t.map((x) => ({ links: x.teil, rechts: x.rolle })), pickN(rng, waageAufbau.filter((x) => !t.includes(x)), 1).map((x) => x.rolle))],
      "Überlege, welche Größe das Bauteil liefert oder misst.", t.map((x) => `${x.teil}: ${x.rolle}.`).join(" "))] };
};
const WAAGE_VAR = [
  { frage: "Hängt die Kraft auf den Leiter von der Stromstärke ab?", veraendern: "die Stromstärke", messen: "die Kraft auf den Leiter", gleich: ["die Länge des Leiters im Feld", "die Stärke des Magnetfeldes", "die Neigung des Leiters gegenüber den Feldlinien"] },
  { frage: "Hängt die Kraft auf den Leiter von seiner Länge im Feld ab?", veraendern: "die Länge des Leiters im Feld", messen: "die Kraft auf den Leiter", gleich: ["die Stromstärke", "die Stärke des Magnetfeldes", "die Neigung des Leiters gegenüber den Feldlinien"] },
  { frage: "Hängt die Kraft auf den Leiter von der Stärke des Magnetfeldes ab?", veraendern: "die Stärke des Magnetfeldes", messen: "die Kraft auf den Leiter", gleich: ["die Stromstärke", "die Länge des Leiters im Feld", "die Neigung des Leiters gegenüber den Feldlinien"] },
  { frage: "Hängt die Kraft auf den Leiter von seiner Neigung gegenüber den Feldlinien ab?", veraendern: "die Neigung des Leiters gegenüber den Feldlinien", messen: "die Kraft auf den Leiter", gleich: ["die Stromstärke", "die Länge des Leiters im Feld", "die Stärke des Magnetfeldes"] },
  { frage: "Wächst die Masse auf der Waagschale mit der Stromstärke?", veraendern: "die Stromstärke", messen: "die Masse auf der Waagschale", gleich: ["die Länge des Leiters im Feld", "die Stärke des Magnetfeldes", "die Neigung des Leiters gegenüber den Feldlinien"] },
  { frage: "Wächst die Masse auf der Waagschale mit der Länge des Leiters im Feld?", veraendern: "die Länge des Leiters im Feld", messen: "die Masse auf der Waagschale", gleich: ["die Stromstärke", "die Stärke des Magnetfeldes", "die Neigung des Leiters gegenüber den Feldlinien"] },
  { frage: "Wächst die Masse auf der Waagschale mit der Stärke des Magnetfeldes?", veraendern: "die Stärke des Magnetfeldes", messen: "die Masse auf der Waagschale", gleich: ["die Stromstärke", "die Länge des Leiters im Feld", "die Neigung des Leiters gegenüber den Feldlinien"] },
  { frage: "Wächst die Masse auf der Waagschale mit der Neigung des Leiters gegenüber den Feldlinien?", veraendern: "die Neigung des Leiters gegenüber den Feldlinien", messen: "die Masse auf der Waagschale", gleich: ["die Stromstärke", "die Länge des Leiters im Feld", "die Stärke des Magnetfeldes"] },
];
const waageL2: Gen = (rng) => {
  const v = pick(rng, WAAGE_VAR);
  const geraete = [
    { groesse: "Stromstärke", geraet: "Amperemeter" },
    v.messen === "die Masse auf der Waagschale" ? { groesse: "Masse auf der Waagschale", geraet: "Waage" } : { groesse: "Kraft auf den Leiter", geraet: "Kraftmesser" },
    { groesse: "Länge des Leiters", geraet: "Lineal" },
  ];
  const a = versuchPlanen({ frage: v.frage, phasen: [`Frage: ${v.frage}`, pick(rng, [`Vermutung: Je größer ${v.veraendern}, desto größer ${v.messen}.`, `Vermutung: Wenn ${v.veraendern} wächst, wächst auch ${v.messen}.`, `Vermutung: ${v.messen} wird größer, wenn ${v.veraendern} wächst.`]), pick(rng, ["Aufbau: Leiterschaukel im Magnetfeld, Stromquelle, Amperemeter und Kraftmesser.", "Aufbau: Leiter an einer Stromwaage zwischen den Polen eines Magneten, dazu Netzgerät und Amperemeter.", "Aufbau: Leiterschleife an einer Waage im Feld, Stromquelle mit Regler und Strommesser."]), `Durchführung: Du änderst ${v.veraendern} in Schritten und misst jedes Mal ${v.messen}.`, `Auswertung: Du trägst ${v.messen} gegen die veränderte Größe in ein Diagramm ein.`],
    veraendern: v.veraendern, messen: v.messen, gleich: v.gleich, geraete, extraGeraete: ["Voltmeter", "Thermometer"] }, rng);
  return { intro: intro(pick(rng, ["Mit einer Stromwaage untersuchst du die Kraft auf einen stromdurchflossenen Leiter im Magnetfeld.", "Du planst einen Versuch mit der Stromwaage: Ein Leiter hängt in einem Magnetfeld und wird von Strom durchflossen.", "Im Praktikum steht eine Stromwaage mit Hufeisenmagnet, Leiterschleife und Kraftmesser bereit.", "Eine Leiterschaukel hängt zwischen den Polen eines Magneten. Du untersuchst die Kraft auf sie.", "Mit einem Magneten, einer Leiterschleife und einer Waage untersuchst du die Kraft auf stromdurchflossene Leiter."])), steps: [a.steps[1]!, a.steps[3]!], context: v.veraendern };
};
const waageL3: Gen = (rng) => {
  const werte = Array.from({ length: 5 }, () => pick(rng, [4.8, 5.0, 5.2, 5.1, 4.9, 5.3, 5.0, 4.7]));
  const a = messunsicherheit({
    stufe: 3, aufgabe: "Du liest bei der Stromwaage fünfmal die Kraft ab, die bei gleicher Stromstärke auf den Leiter wirkt.", symbol: "F", name: "Kraft", einheit: "mN", werte,
    quellen: [{ text: "Der Nullpunkt des Kraftmessers ist verstellt", art: "systematisch" }, { text: "Die Stromstärke schwankt leicht von Messung zu Messung", art: "zufällig" }, { text: "Das Amperemeter zeigt immer 3 % zu viel an", art: "systematisch" }, { text: "Du liest die Skala mal von links, mal von rechts ab", art: "zufällig" }],
  }, rng);
  return { intro: a.intro, steps: a.steps, context: "Messunsicherheit" };
};

// ---- magf-lorentz
const FLOR: Rel = { gl: "F = q · v · B", links: "F", rechts: "q*v*B", sym: ["F", "q", "v", "B"], loes: { v: "F/(q*B)", B: "F/(q*v)" },
  falsch: [{ gleichung: "F = (q · v) / B", grund: "Die Lorentzkraft wächst mit der Flussdichte: $B$ steht im Zähler." }, { gleichung: "F = q · B", grund: "Die Geschwindigkeit fehlt: Ruhende Ladungen spüren keine Lorentzkraft." }, { gleichung: "F = (q · B) / v", grund: "Je schneller das Teilchen, desto größer die Kraft: $v$ steht im Zähler." }] };
const lorL1: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const gap = dfGap("negativ", { strom: s, feld: f }, ["kraft"]);
  const o = dreifingerLoesung(gap);
  return { intro: [], context: "negativ", steps: [dfStep(`Ein Elektron bewegt sich ${rn(s)} durch ein Magnetfeld, das ${rn(f)} zeigt. In welche Richtung wirkt die Lorentzkraft?`, gap, "Elektron",
    "Wende die Regel wie für eine positive Ladung an und kehre dann um, denn das Elektron ist negativ.", `Für eine positive Ladung käme die Kraft ${rn(dreifingerLoesung({ ...gap, ladung: "positiv" }).kraft)}. Das Elektron ist negativ: Die Kraft zeigt ${rn(o.kraft)}.`)] };
};
const lorL2: Gen = (rng) => {
  const t = pick(rng, ["Elektron", "Proton"]);
  const proton = t === "Proton";
  // Elektronen: v in km/s, B in mT, Kraft im fN-Bereich. Protonen: B in T, damit die Kraft im pN-Bereich liegt.
  const v = proton ? pick(rng, [1000, 2000, 4000, 8000]) : pick(rng, [10000, 20000, 30000, 50000, 80000]);
  const B = proton ? pick(rng, [1, 3, 5, 7]) : pick(rng, [1, 2, 5, 10, 20, 50]);
  const BE = proton ? "T" : "mT";
  const TT = proton ? { m: KONST_MP, mt: KT.mp } : { m: KONST_ME, mt: KT.me };
  const vor = [umrechnenSchritt([{ symbol: "v", wert: v, von: "km/s", nach: "m/s" }, ...(proton ? [] : [{ symbol: "B", wert: B, von: "mT", nach: "T" }])])];
  return rechnen(rng, { stufe: 2, rel: FLOR, ziel: "F", context: "Betrag der Lorentzkraft", vals: { q: [KONST_E, "C"], v: [v, "km/s"], B: [B, BE] }, einheit: proton ? "pN" : "fN", units: proton ? ["pN", "nN", "µN", "N"] : ["fN", "pN", "nN", "N"],
    vor,
    aufgabe: `Ein ${t} fliegt mit ${sg(v, "km/s", "v")} senkrecht zu den Feldlinien durch ein Magnetfeld mit ${sg(B, BE, "B")}. Die Elementarladung ist ${KT.e}, die Masse des ${t}s ist ${TT.mt}. Wie groß ist die Lorentzkraft?`,
    tipp: "Setze die umgerechneten Werte in die Formel für die Lorentzkraft ein und rechne aus." });
};
const lorL3: Gen = (rng) => {
  const [s, f] = richtungen(rng);
  const neg = rng() < 0.5;
  const pos = dreifingerLoesung(dfGap("positiv", { strom: s, feld: f }, ["kraft"])).kraft;
  const opp = (i: number) => i ^ 1;
  const tatsaechlich = neg ? opp(pos) : pos;
  const richtig = neg
    ? "Negativ: Die Ablenkung zeigt entgegen der Vorhersage."
    : "Positiv: Die Ablenkung folgt der Vorhersage für ein positives Teilchen.";
  const falsch = neg
    ? [
      { text: "Positiv: Die Ablenkung folgt der Vorhersage für ein positives Teilchen.", grund: "Die beobachtete Ablenkung ist entgegengesetzt, also ist die Ladung negativ." },
      { text: "Das Vorzeichen lässt sich aus der Ablenkung nicht bestimmen.", grund: "Vergleiche die beobachtete Richtung mit der Vorhersage für eine positive Ladung." },
      { text: "Neutral: Ein ungeladenes Teilchen würde geradeaus fliegen.", grund: "Das Teilchen wird abgelenkt, ist also geladen." },
    ]
    : [
      { text: "Negativ: Die Ablenkung ist entgegengesetzt zur Vorhersage für ein positives Teilchen.", grund: "Die beobachtete Ablenkung stimmt mit der Vorhersage überein, also ist die Ladung positiv." },
      { text: "Das Vorzeichen lässt sich aus der Ablenkung nicht bestimmen.", grund: "Vergleiche die beobachtete Richtung mit der Vorhersage für eine positive Ladung." },
      { text: "Neutral: Ein ungeladenes Teilchen würde geradeaus fliegen.", grund: "Das Teilchen wird abgelenkt, ist also geladen." },
    ];
  return { context: neg ? "Elektron erkannt" : "positives Teilchen erkannt", intro: intro(`Ein Teilchen fliegt ${rn(s)} durch ein Magnetfeld, das ${rn(f)} zeigt. Es wird ${rn(tatsaechlich)} abgelenkt.`),
    steps: [
      dfStep("Für eine positive Ladung gilt die Regel mit der rechten Hand. In welche Richtung würde ein positives Teilchen abgelenkt?", dfGap("positiv", { strom: s, feld: f }, ["kraft"]), "Teilchen", "Rechte Hand: Daumen in Bewegungsrichtung, Zeigefinger in Feldrichtung.", `Ein positives Teilchen würde ${rn(pos)} abgelenkt.`),
      step("Welches Vorzeichen hat die Ladung des Teilchens?", [wahl(rng, richtig, falsch)],
        "Vergleiche die beobachtete Ablenkung mit der Vorhersage für eine positive Ladung.", neg ? "Die beobachtete Ablenkung ist entgegengesetzt: Die Ladung ist negativ." : "Die beobachtete Ablenkung stimmt mit der Vorhersage überein: Die Ladung ist positiv."),
    ] };
};

// ---- magf-kreisbahn
const RAD: Rel = { gl: "r = (m · v) / (q · B)", links: "r", rechts: "m*v/(q*B)", sym: ["r", "m", "v", "q", "B"], loes: { v: "r*q*B/m", B: "m*v/(q*r)", m: "r*q*B/v" },
  falsch: [{ gleichung: "r = (q · B) / (m · v)", grund: "Zähler und Nenner sind vertauscht: Der Radius wächst mit Masse und Geschwindigkeit." }, { gleichung: "r = (m · v) · (q · B)", grund: "Je stärker das Feld und je größer die Ladung, desto enger die Bahn: $q \\cdot B$ steht im Nenner." }, { gleichung: "r = (m · v^2) / (q · B)", grund: "Die Geschwindigkeit steht nur in der ersten Potenz." }] };
const kreisL1: Gen = (rng) => {
  const t = pick(rng, ["Elektron", "Proton"] as const);
  const v = t === "Elektron" ? pick(rng, [10000, 20000, 30000, 50000]) : pick(rng, [100, 200, 300, 500]);
  const B = pick(rng, [1, 2, 5, 10, 20]);
  return {
    intro: intro(`Ein ${t} fliegt mit ${sg(v, "km/s", "v")} senkrecht zu den Feldlinien in ein homogenes Magnetfeld mit ${sg(B, "mT", "B")}.`),
    context: t,
    steps: [
      step("Welche Form hat die Bahn?", [wahl(rng, "Ein Kreis.", [
        { text: "Eine Gerade.", grund: "Die Lorentzkraft steht senkrecht zur Bewegung und lenkt das Teilchen ab." },
        { text: "Eine Parabel.", grund: "Die Kraft steht senkrecht zur Bewegung, ihre Richtung dreht sich mit. Welche Bahn entsteht dann?" },
        { text: "Eine Spirale.", grund: "Das Feld ist homogen und der Betrag der Geschwindigkeit bleibt gleich; der Radius bleibt konstant." },
      ])],
      "Überlege, in welche Richtung die Kraft wirkt, und ob sie sich ändert.",
      "Die Lorentzkraft steht immer senkrecht zur Bewegung. Sie ändert nur die Richtung, nicht den Betrag der Geschwindigkeit: Es entsteht eine Kreisbahn."),
      step("Warum bleibt der Betrag der Geschwindigkeit auf der Bahn gleich?", [wahl(rng, "Weil die Lorentzkraft senkrecht zur Geschwindigkeit steht.", [
        { text: "Weil die Lorentzkraft zu klein ist, um etwas zu ändern.", grund: "Sie krümmt die Bahn, ändert aber nur die Richtung der Geschwindigkeit." },
        { text: "Weil die Lorentzkraft in Bewegungsrichtung zeigt.", grund: "Sie steht senkrecht zur Bewegung; in Bewegungsrichtung würde sie schneller machen." },
        { text: "Weil das Magnetfeld das Teilchen bremst.", grund: "Ein Magnetfeld verrichtet an einem bewegten geladenen Teilchen keine Arbeit." },
      ])],
      "Wie steht die Lorentzkraft zur Bewegungsrichtung?",
      "Eine Kraft senkrecht zur Bewegung ändert nur die Richtung der Geschwindigkeit: gleichförmige Kreisbewegung."),
    ],
  };
};
const kreisL2: Gen = (rng) => {
  const t = pick(rng, ["Elektron", "Proton"] as const);
  const v = t === "Elektron" ? pick(rng, [10000, 20000, 30000, 50000]) : pick(rng, [100, 200, 500, 1000]);
  const B = pick(rng, [1, 2, 5, 10, 20]);
  const TT = t === "Elektron" ? { m: KONST_ME, mt: KT.me } : { m: KONST_MP, mt: KT.mp };
  return rechnen(rng, { stufe: 2, rel: RAD, ziel: "r", context: "Radius " + t, vals: { m: [TT.m, "kg"], v: [v, "km/s"], q: [KONST_E, "C"], B: [B, "mT"] }, einheit: "cm", units: ["cm", "mm", "m", "mT"],
    vor: [umrechnenSchritt([{ symbol: "v", wert: v, von: "km/s", nach: "m/s" }, { symbol: "B", wert: B, von: "mT", nach: "T" }])],
    aufgabe: `Ein ${t} fliegt mit ${sg(v, "km/s", "v")} senkrecht zu den Feldlinien durch ein homogenes Magnetfeld mit ${sg(B, "mT", "B")}. Die Elementarladung ist ${KT.e}, die Masse des ${t}s ist ${TT.mt}. Welchen Radius hat die Kreisbahn?`,
    tipp: "Setze die umgerechneten Werte in die Formel für den Bahnradius ein und rechne aus." });
};
const kreisL3: Gen = (rng) => {
  const faelle = [
    { t: "Die Geschwindigkeit wird verdoppelt (Feld gleich).", k: 2, f: 2 },
    { t: "Die Geschwindigkeit wird halbiert (Feld gleich).", k: 0.5, f: 0.5 },
    { t: "Die Flussdichte wird verdoppelt (Geschwindigkeit gleich).", k: 2, f: 0.5 },
    { t: "Die Flussdichte wird verdreifacht (Geschwindigkeit gleich).", k: 3, f: 1 / 3 },
    { t: "Geschwindigkeit und Flussdichte werden beide verdoppelt.", k: 2, f: 1 },
    { t: "Die Geschwindigkeit wird verdoppelt und die Flussdichte halbiert.", k: 2, f: 4 },
  ];
  const a = pick(rng, faelle);
  const ft = (f: number) => f === 1 ? "Er bleibt gleich." : f === 2 ? "Er wird doppelt so groß." : f === 4 ? "Er wird 4-mal so groß." : f === 0.5 ? "Er halbiert sich." : f === 0.25 ? "Er sinkt auf ein Viertel." : f === 3 ? "Er wird dreimal so groß." : f === 1 / 3 ? "Er sinkt auf ein Drittel." : f === 9 ? "Er wird 9-mal so groß." : f === 1 / 9 ? "Er sinkt auf ein Neuntel." : f === 8 ? "Er wird 8-mal so groß." : `Er ändert sich um den Faktor ${de(f)}.`;
  const fx = (x: number) => x === 1 / 3 ? "$\\frac{1}{3}$" : x === 1 / 9 ? "$\\frac{1}{9}$" : de(x);
  const kandidaten = [...new Set([a.k, 1 / a.k, a.k * a.k, 1 / (a.k * a.k), 1, 2, 0.5, 4, 0.25, 3, 1 / 3, 9, 1 / 9, 8])].filter((x) => Math.abs(x - a.f) > 1e-9);
  const falsch = kandidaten.slice(0, 3).map((x) => ({ text: ft(x), grund: `Der Faktor ${fx(x)} passt nicht: Im Zähler steht $v$, im Nenner $B$.` }));
  const B = pick(rng, [0.5, 1, 2, 5, 10]);
  const TT = rund(2 * Math.PI * KONST_ME / (KONST_E * B * 1e-3) * 1e9, 3);
  return { context: "Veränderung und Umlaufdauer", intro: intro(`Ein Elektron läuft auf einer Kreisbahn im Magnetfeld. Für den Radius gilt ${gleichungMath(RAD.gl, RAD.sym)}.`),
    steps: [
      step(`${a.t} Wie ändert sich der Radius der Bahn?`, [wahl(rng, ft(a.f), falsch)], "Setze die Änderung in die Formel ein. Welche Größen stehen im Zähler, welche im Nenner?", `Der Radius ändert sich um den Faktor ${a.f === 1 / 3 ? "$\\frac{1}{3}$" : de(a.f)}.`),
      step("Wovon hängt die Umlaufdauer $T = \\frac{2 \\cdot \\pi \\cdot r}{v}$ nicht ab?", [wahl(rng, "Von der Geschwindigkeit.", [
        { text: "Von der Masse des Teilchens.", grund: "Es gilt $T = \\frac{2 \\cdot \\pi \\cdot m}{q \\cdot B}$: die Masse geht ein." },
        { text: "Von der Flussdichte $B$.", grund: "Es gilt $T = \\frac{2 \\cdot \\pi \\cdot m}{q \\cdot B}$: $B$ geht ein." },
        { text: "Von der Ladung des Teilchens.", grund: "Es gilt $T = \\frac{2 \\cdot \\pi \\cdot m}{q \\cdot B}$: die Ladung geht ein." },
      ])],
      "Setze den Bahnradius in die Formel für die Umlaufdauer ein.", "$T = \\frac{2 \\cdot \\pi \\cdot m}{q \\cdot B}$: Die Geschwindigkeit kürzt sich weg. Schnellere Teilchen laufen auf größeren Kreisen und brauchen gleich lange."),
      step("Rechne die Flussdichte in Tesla um.",
        [{ t: "groesse", draw: { gap: "groesse", answer: B / 1000, unit: "T", unitMode: "exact", relTolerance: 0.005, label: "$B =$", units: ["T", "mT"] } }],
        "Teile den Wert in mT durch 1000.",
        `${sg(B, "mT", "B")} sind ${sg(B / 1000, "T", "B")}.`),
      step(`Berechne die Umlaufdauer eines Elektrons bei ${sg(B, "mT", "B")}. Es gilt $T = \\frac{2 \\cdot \\pi \\cdot m}{e \\cdot B}$ mit ${KT.me} und ${KT.e}.`, [{ t: "groesse", draw: { gap: "groesse", answer: TT, unit: "ns", unitMode: "any", relTolerance: 0.03, label: "$T =$", units: ["ns", "µs", "ms", "mT"] } }],
        "Setze die umgerechnete Flussdichte, die Masse und die Ladung ein.", `$T = \\frac{2 \\cdot \\pi \\cdot m}{e \\cdot B}$ ergibt ${sg(TT, "ns", "T")}.`),
    ] };
};

// ---- magf-teilchen-transfer
const TEILCHEN_T: { n: string; m: number; q: number; dativ: string }[] = [
  { n: "Proton", m: 1.007, q: 1, dativ: "einem Proton" }, { n: "Deuteron", m: 2.014, q: 1, dativ: "einem Deuteron" }, { n: "α-Teilchen", m: 4.0015, q: 2, dativ: "einem α-Teilchen" }, { n: "Helium-Ion He⁺", m: 4.0026, q: 1, dativ: "einem Helium-Ion He⁺" },
  { n: "Lithium-Ion Li⁺", m: 7.016, q: 1, dativ: "einem Lithium-Ion Li⁺" }, { n: "Neon-Ion Ne⁺", m: 19.99, q: 1, dativ: "einem Neon-Ion Ne⁺" }, { n: "Kohlenstoff-Ion C²⁺", m: 12, q: 2, dativ: "einem Kohlenstoff-Ion C²⁺" }, { n: "Argon-Ion Ar⁺", m: 39.96, q: 1, dativ: "einem Argon-Ion Ar⁺" },
];
const transferL1: Gen = (rng) => {
  const ts = pickN(rng, ["Proton", "α-Teilchen", "Lithium-Ion Li⁺", "Neon-Ion Ne⁺"], 2);
  return { intro: [], context: ts[0]!, steps: ts.map((t) => {
    const [s, f] = richtungen(rng);
    const gap = dfGap("positiv", { strom: s, feld: f }, ["kraft"]);
    const o = dreifingerLoesung(gap);
    return dfStep(`Ein ${t} fliegt ${rn(s)} durch ein Magnetfeld, das ${rn(f)} zeigt. In welche Richtung wirkt die Kraft?`, gap, t, "Das Teilchen ist positiv geladen: Rechte Hand, Daumen in Bewegungsrichtung, Zeigefinger in Feldrichtung, Mittelfinger zeigt die Kraft.", `Die Kraft zeigt ${rn(o.kraft)}.`);
  }) };
};
const transferL2: Gen = (rng) => {
  const [a, b] = pickN(rng, TEILCHEN_T, 2);
  const verh = rund((b!.m / b!.q) / (a!.m / a!.q), 3);
  const ladung = (q: number) => q === 1 ? "$e$" : `$${q}e$`;
  return { context: `${a!.n} und ${b!.n}`, intro: intro(`Das ${a!.n} und das ${b!.n} fliegen mit derselben Geschwindigkeit senkrecht in dasselbe homogene Magnetfeld. Das ${a!.n} hat die Masse ${de(a!.m)} u und die Ladung ${ladung(a!.q)}, das ${b!.n} die Masse ${de(b!.m)} u und die Ladung ${ladung(b!.q)}.`),
    steps: [
      step("Wovon hängt der Radius bei gleichem $v$ und $B$ ab?", [wahl(rng, "Vom Verhältnis $m/q$ aus Masse und Ladung.", [
        { text: "Nur von der Masse: Der Radius wächst mit $m$.", grund: "Die Ladung geht ebenfalls ein: Eine größere Ladung bedeutet eine stärkere Kraft und einen kleineren Radius." },
        { text: "Nur von der Ladung: Der Radius wächst mit $q$.", grund: "Die Masse geht ebenfalls ein: Ein schwereres Teilchen läuft auf einem größeren Kreis." },
        { text: "Vom Produkt aus Masse und Ladung.", grund: "Die Ladung steht im Nenner, die Masse im Zähler." },
      ])],
      "Welche Größen bleiben beim Übergang gleich? Betrachte die Formel für den Bahnradius.", "Bei gleichem $v$ und $B$ gilt $r \\sim \\frac{m}{q}$."),
      step(`Der Radius beim ${b!.n} ist wie oft so groß wie der Radius beim ${a!.n}?`, [{ t: "text", parts: ["Verhältnis: ", { gap: "number", answer: verh, decimal: true, relTolerance: 0.05 }] }],
        "Bilde den Quotienten aus $\\frac{m}{q}$ des zweiten und $\\frac{m}{q}$ des ersten Teilchens.", `$\\frac{m_{2} / q_{2}}{m_{1} / q_{1}}$ ergibt etwa ${de(verh)}.`),
    ] };
};
const RAD_M: Rel = { ...RAD, gl: "m · v = q · B · r", links: "", rechts: "q*B*r/v", sym: ["m", "q", "B", "r", "v"], loes: { m: "q*B*r/v" }, falsch: [{ gleichung: "m · v = (q · B) / r", grund: "Der Radius steht im Zähler: Größere Bahnen gehören zu größeren Massen." }, { gleichung: "m = q · B · r · v", grund: "Die Geschwindigkeit steht im Nenner: Bei gleicher Masse laufen schnellere Teilchen auf größeren Kreisen." }, { gleichung: "m · r = q · B · v", grund: "Der Radius steht auf der Seite mit der Ladung und dem Magnetfeld, die Masse auf der Seite der Geschwindigkeit." }] };
const transferL3: Gen = (rng) => {
  const B = pick(rng, [0.2, 0.4, 0.5, 0.8, 1]), v = pick(rng, [100, 200, 250, 400, 500]), r = pick(rng, [5, 8, 10, 12, 15, 20]);
  return rechnen(rng, { stufe: 3, rel: RAD_M, ziel: "m", context: "Massenspektrometer",
    vals: { q: [KONST_E, "C"], B: [B, "T"], r: [r, "cm"], v: [v, "km/s"] }, einheit: "u", units: ["u", "kg", "g", "T"],
    vor: [umrechnenSchritt([{ symbol: "r", wert: r, von: "cm", nach: "m" }, { symbol: "v", wert: v, von: "km/s", nach: "m/s" }])],
    aufgabe: `In einem Massenspektrometer treten einfach positiv geladene Ionen mit der Geschwindigkeit ${sg(v, "km/s", "v")} aus einem Wien-Filter in ein homogenes Magnetfeld mit ${sg(B, "T", "B")} ein. Sie laufen auf einem Halbkreis mit dem Radius ${sg(r, "cm", "r")}. Die Elementarladung ist ${KT.e}. Welche Masse hat ein Ion? Gib sie in der atomaren Masseneinheit $\\mathsf{u}$ an ($1\\,\\mathsf{u} = 1{,}661 \\cdot 10^{-27}\\,\\mathsf{kg}$).`, relTol: 0.03, tipp: "Setze die umgerechneten Werte ein und rechne aus." });
};

// ===========================================================================
// 2.3 Der Hall-Effekt

const seiteName = ["obere", "untere", "linke", "rechte", "hintere", "vordere"];
const hallEntstehung1: Gen = (rng) => {
  const s = pick(rng, [0, 1, 2, 3]); // Bewegung der Elektronen in der Zeichenebene
  const f = pick(rng, [4, 5]); // Magnetfeld senkrecht zur Zeichenebene
  const gap = dfGap("negativ", { strom: s, feld: f }, ["kraft"]);
  const o = dreifingerLoesung(gap).kraft;
  const szene = pick(rng, ["ein dünnes Metallplättchen", "eine dünne Metallfolie", "ein schmales Metallbändchen"]);
  const seite = (i: number) => seiteName[i]!;
  const falschAlt = `Die ${seite(o)} Seite wird positiv, die ${seite(o ^ 1)} Seite negativ.`;
  const falschNeu = `${falschAlt.slice(0, -1)}, weil die Elektronen zur positiven Seite wandern.`;
  return { context: "Pluspol bestimmen", intro: intro(`Durch ${szene} fließt Strom. Die Elektronen bewegen sich ${rn(s)}, das Magnetfeld zeigt ${rn(f)}. Die Lorentzkraft verschiebt die Elektronen zu einer Seite des Materials.`),
    steps: altSteps([
      dfStep("In welche Richtung wirkt die Lorentzkraft auf die Elektronen?", gap, "Elektronen", "Elektronen sind negativ: Wende die Regel für positive Ladung an und kehre um.", `Die Kraft auf die Elektronen zeigt ${rn(o)}.`),
      step("Welche Seite wird negativ, welche positiv?", [wahl(rng, `Die ${seite(o)} Seite wird negativ, die ${seite(o ^ 1)} Seite positiv.`, [
        { text: falschNeu, grund: `„${falschNeu}“ stimmt nicht: Dort sammeln sich die Elektronen, diese Seite wird negativ.` },
        { text: "Beide Seiten bleiben neutral.", grund: "„Beide Seiten bleiben neutral.“ stimmt nicht: Die Elektronen werden zu einer Seite gedrückt; dort überwiegen sie, auf der anderen Seite fehlen sie." },
        { text: "Das Material wird als Ganzes negativ geladen.", grund: "„Das Material wird als Ganzes negativ geladen.“ stimmt nicht: Die Elektronen werden nur verschoben; die Gesamtladung bleibt null." },
      ])],
      "Wo sammeln sich die Elektronen?", "Die Elektronen häufen sich auf der Seite an, zu der die Kraft zeigt. Dort entsteht der Minuspol, gegenüber der Pluspol."),
    ], { [falschNeu]: falschAlt }) };
};
const HALL_2: Frage[] = [
  {
    f: "Warum steigt die Hallspannung nicht immer weiter an, obwohl die Lorentzkraft die Ladungsträger weiter zur Seite drückt?",
    r: "Die Ladungen bauen ein elektrisches Gegenfeld auf.",
    w: [
      { text: "Die Ladungsträger werden irgendwann aufgebraucht.", grund: "Die Ladungsträger bleiben im Material; sie werden nur verschoben." },
      { text: "Das Magnetfeld schwächt sich mit der Zeit ab.", grund: "Das äußere Magnetfeld bleibt bestehen; es ist nicht die Ursache." },
      { text: "Die Lorentzkraft wird bei höherer Spannung kleiner.", grund: "Die Lorentzkraft hängt von Geschwindigkeit und Feld ab, nicht von der Hallspannung." },
    ],
    h: "Getrennte Ladungen erzeugen ein elektrisches Feld.",
    e: "Im Gleichgewicht gilt $F_{\\mathrm{el}} = F_{\\mathrm{L}}$. Dann werden keine Ladungsträger mehr zur Seite gedrückt.",
  },
  {
    f: "Welche Gleichung beschreibt das Kräftegleichgewicht an den Ladungsträgern?",
    r: "$q \\cdot E_{\\mathrm{H}} = q \\cdot v \\cdot B$",
    w: [
      { text: "$E_{\\mathrm{H}} = v + B$", grund: "Die Kräfte werden gleichgesetzt, nicht die Größen addiert." },
      { text: "$q \\cdot E_{\\mathrm{H}} = \\frac{q \\cdot v}{B}$", grund: "Die Lorentzkraft ist $q \\cdot v \\cdot B$, nicht $q \\cdot v / B$." },
      { text: "$q \\cdot U_{\\mathrm{H}} = v \\cdot B$", grund: "Links steht die elektrische Feldstärke, nicht die Spannung." },
    ],
    h: "Links steht die elektrische Kraft, rechts die Lorentzkraft.",
    e: "$F_{\\mathrm{el}} = q \\cdot E_{\\mathrm{H}}$ und $F_{\\mathrm{L}} = q \\cdot v \\cdot B$ sind im Gleichgewicht gleich.",
  },
  {
    f: "Die Hallspannung wird zwischen zwei Seiten des Plättchens gemessen. Wie liegen die Messpunkte zur Stromrichtung?",
    r: "Quer zu Strom und Magnetfeld.",
    w: [
      { text: "In Stromrichtung vorn und hinten.", grund: "In Stromrichtung entsteht keine Hallspannung; die Ladungen werden quer abgelenkt." },
      { text: "Parallel zum Magnetfeld.", grund: "Die Lorentzkraft wirkt senkrecht zum Magnetfeld." },
      { text: "Es spielt keine Rolle, wo gemessen wird.", grund: "Nur quer zu Strom und Feld ist die Hallspannung messbar." },
    ],
    h: "Die Lorentzkraft wirkt senkrecht zu Strom und Feld.",
    e: "Die Ladungen werden senkrecht zu $v$ und $B$ verschoben, dort entsteht die Spannung.",
  },
  {
    f: "Was geschieht mit der Hallspannung, wenn das Magnetfeld ausgeschaltet wird?",
    r: "Sie verschwindet.",
    w: [
      { text: "Sie bleibt bestehen.", grund: "Ohne Magnetfeld gibt es keine Lorentzkraft mehr." },
      { text: "Sie verdoppelt sich.", grund: "Ohne Magnetfeld wird die Hallspannung null. Sie wird nicht größer." },
      { text: "Sie wechselt das Vorzeichen.", grund: "Ohne Feld gibt es keine Vorzugsrichtung und keine Spannung." },
    ],
    h: "Ohne Magnetfeld gibt es keine Lorentzkraft.",
    e: "Ohne $B$ ist $U_{\\mathrm{H}} = B \\cdot v \\cdot b = 0$.",
  },
  {
    f: "Welche Kraft wirkt auf die Ladungsträger im Gleichgewicht quer zur Stromrichtung insgesamt?",
    r: "Keine.",
    w: [
      { text: "Nur die Lorentzkraft.", grund: "Im Gleichgewicht wirkt zusätzlich die elektrische Kraft des Gegenfeldes." },
      { text: "Nur die elektrische Kraft.", grund: "Im Gleichgewicht wirkt zusätzlich die Lorentzkraft." },
      { text: "Die doppelte Lorentzkraft.", grund: "Die elektrische Kraft ist gleich groß und entgegengesetzt, nicht doppelt." },
    ],
    h: "Im Gleichgewicht bleiben die Ladungsträger auf ihrer Bahn.",
    e: "Die Ladungsträger fließen dann geradeaus weiter, die Hallspannung ist konstant.",
  },
  {
    f: "Wie hängt das elektrische Gegenfeld $E_{\\mathrm{H}}$ mit der Hallspannung zusammen?",
    r: "Ihr Betrag ist $U_{\\mathrm{H}}/b$.",
    w: [
      { text: "$E_{\\mathrm{H}} = U_{\\mathrm{H}} \\cdot b$", grund: "Die Feldstärke ist Spannung durch Abstand, nicht mal Abstand." },
      { text: "$E_{\\mathrm{H}} = \\frac{b}{U_{\\mathrm{H}}}$", grund: "Zähler und Nenner sind vertauscht." },
      { text: "$E_{\\mathrm{H}} = U_{\\mathrm{H}} + b$", grund: "Feldstärke und Spannung werden geteilt, nicht addiert." },
    ],
    h: "Wie hängen Feldstärke und Spannung im Plattenkondensator zusammen?",
    e: "Wie beim Plattenkondensator gilt $E = \\frac{U}{d}$, hier mit dem Abstand $b$ der Seiten.",
  },
  {
    f: "Warum misst man die Hallspannung quer zur Stromrichtung und nicht in Stromrichtung?",
    r: "Weil die Lorentzkraft quer zu Strom und Feld wirkt.",
    w: [
      { text: "Weil in Stromrichtung kein Strom fließt.", grund: "In Stromrichtung fließt der Strom gerade; dort entsteht keine Querspannung." },
      { text: "Weil das Magnetfeld nur quer wirkt.", grund: "Das Magnetfeld kann jede Richtung haben; entscheidend ist die Querkraft." },
      { text: "Weil die Spannung in Stromrichtung immer null ist.", grund: "In Stromrichtung fällt nur die ohmsche Spannung ab, nicht die Hallspannung." },
    ],
    h: "Die Lorentzkraft steht senkrecht zu Bewegungsrichtung und Feld.",
    e: "Die Ladungen werden quer abgelenkt; dort baut sich das Gegenfeld auf.",
  },
  {
    f: "Eine Hallsonde wird in ein Magnetfeld gehalten, die Anzeige bleibt null. Was ist eine mögliche Ursache?",
    r: "Der Strom durch die Sonde ist ausgeschaltet.",
    w: [
      { text: "Das Magnetfeld ist zu stark eingestellt.", grund: "Ein stärkeres Feld würde die Hallspannung vergrößern." },
      { text: "Die Sonde ist zu dünn.", grund: "Die Dicke beeinflusst den Betrag, aber ohne Strom bleibt die Spannung null." },
      { text: "Die Sonde ist zu warm.", grund: "Wärme allein erklärt eine Anzeige von null nicht." },
    ],
    h: "Die Hallspannung braucht einen Strom durch die Sonde.",
    e: "Ohne Strom gibt es keine Lorentzkraft auf die Ladungsträger und keine Hallspannung.",
  },
  {
    f: "Warum verwendet man für Hallsonden Halbleiter und keine Metalle?",
    r: "Weil sie bei gleichem Strom mehr Hallspannung liefern.",
    w: [
      { text: "Weil Metalle das Magnetfeld nicht durchlassen und deshalb keine Hallspannung entsteht.", grund: "Metalle lassen Magnetfelder durch; sie haben nur viele freie Elektronen." },
      { text: "Weil Halbleiter keinen Strom leiten.", grund: "Halbleiter leiten Strom, nur schwächer als Metalle." },
      { text: "Weil Metalle zu schwer sind.", grund: "Das Gewicht ist für die Hallspannung nicht entscheidend." },
    ],
    h: "Bei wenigen Ladungsträgern müssen sie sich bei gleichem Strom schneller bewegen.",
    e: "Größere Geschwindigkeit gibt größere Hallspannung: $U_{\\mathrm{H}} = B \\cdot v \\cdot b$.",
  },
  {
    f: "Die Hallspannung wird bei gleichem Magnetfeld größer, wenn ...",
    r: "der Strom durch das Plättchen größer wird.",
    w: [
      { text: "das Plättchen dicker wird.", grund: "Bei größerer Dicke sinkt die Hallspannung bei gleichem Strom." },
      { text: "die Ladungsträger langsamer werden.", grund: "Langsamere Ladungsträger geben eine kleinere Hallspannung." },
      { text: "man die Stromrichtung umkehrt.", grund: "Das kehrt das Vorzeichen um, nicht den Betrag." },
    ],
    h: "Mehr Strom bedeutet bei gleicher Trägerdichte eine größere Geschwindigkeit.",
    e: "Mit größerem Strom wächst $v$ und damit $U_{\\mathrm{H}} = B \\cdot v \\cdot b$.",
  },
];
const HALL_3: Frage[] = [
  {
    f: "Ein Plättchen leitet mit positiven Ladungsträgern (Löchern). Die technische Stromrichtung und das Magnetfeld sind genauso wie bei einem Plättchen mit Elektronen. Wie unterscheidet sich die Hallspannung?",
    r: "Das Vorzeichen kehrt sich um.",
    w: [
      { text: "Das Vorzeichen ist gleich.", grund: "Bei gleichem Vorzeichen wäre die Seite wie bei den Elektronen negativ. Die Löcher sind dort aber positiv geladen." },
      { text: "Es entsteht keine Hallspannung.", grund: "Eine Hallspannung entsteht auch mit Löchern: Die Lorentzkraft drückt sie zur Seite." },
      { text: "Der Betrag ist doppelt so groß.", grund: "Der Betrag hängt von Ladung, Geschwindigkeit und Feld ab, nicht von der Trägerart." },
    ],
    h: "Bei gleicher technischer Stromrichtung bewegen sich Elektronen und Löcher entgegengesetzt. Was folgt daraus für die Richtung der Lorentzkraft?",
    e: "Die Löcher laufen in Stromrichtung, die Elektronen entgegen. Bewegungsrichtung und Vorzeichen sind beide entgegengesetzt, deshalb zeigt die Lorentzkraft für beide zur selben Seite. Dort sammeln sich Löcher statt Elektronen: Die Seite ist positiv statt negativ, die Hallspannung kehrt ihr Vorzeichen um.",
  },
  {
    f: "Mit dem Vorzeichen der Hallspannung kann man herausfinden ...",
    r: "ob die Träger positiv oder negativ sind.",
    w: [
      { text: "wie warm das Material bei der Messung ist.", grund: "Die Temperatur ändert den Betrag, nicht das Vorzeichen der Hallspannung." },
      { text: "wie schwer das Material im Vergleich zu Wasser ist.", grund: "Die Dichte hat nichts mit dem Vorzeichen der Hallspannung zu tun." },
      { text: "welche Farbe das Material im Licht hat.", grund: "Die Farbe hängt vom Licht ab, nicht von der Ladung der Träger." },
    ],
    h: "Das Vorzeichen hängt von der Ladung der Träger ab.",
    e: "Aus dem Vorzeichen von $U_{\\mathrm{H}}$ folgt die Art der Ladungsträger (Elektronen oder Löcher).",
  },
  {
    f: "Du drehst das Magnetfeld um, Nord- und Südpol sind vertauscht. Was geschieht mit der Hallspannung?",
    r: "Sie wechselt das Vorzeichen.",
    w: [
      { text: "Sie bleibt unverändert.", grund: "Die Lorentzkraft wechselt mit dem Feld die Richtung." },
      { text: "Sie verschwindet.", grund: "Das Feld ist weiterhin vorhanden, nur umgekehrt." },
      { text: "Sie wird doppelt so groß.", grund: "Der Betrag bleibt gleich; nur die Richtung ändert sich." },
    ],
    h: "Die Lorentzkraft wechselt die Richtung.",
    e: "Bei umgekehrtem $B$ werden die Ladungsträger zur anderen Seite gedrückt.",
  },
  {
    f: "Das Plättchen wird mit Elektronen als Ladungsträgern betrieben. Du kehrst die Stromrichtung um. Was geschieht mit dem Vorzeichen der Hallspannung?",
    r: "Es wechselt das Vorzeichen.",
    w: [
      { text: "Es bleibt gleich.", grund: "Umgekehrter Strom bedeutet umgekehrte Bewegungsrichtung der Elektronen." },
      { text: "Es gibt keine Hallspannung mehr.", grund: "Der Strom fließt weiter, nur in die andere Richtung." },
      { text: "Der Betrag verdoppelt sich.", grund: "Die Stromstärke bleibt gleich; nur die Richtung ändert sich." },
    ],
    h: "Prüfe die Dreifinger-Regel mit umgekehrter Bewegungsrichtung.",
    e: "Umgekehrter Strom bedeutet umgekehrte Lorentzkraft, also vertauschte Pole.",
  },
  {
    f: "Metalle haben viele freie Elektronen, Halbleiter nur wenige. Was bedeutet das für die Hallspannung bei gleichem Strom?",
    r: "Im Halbleiter ist sie viel größer.",
    w: [
      { text: "Im Metall ist sie viel größer.", grund: "Viele Ladungsträger bewegen sich bei gleichem Strom langsamer und geben eine kleinere Hallspannung." },
      { text: "Sie ist in beiden gleich.", grund: "Die Trägerdichte beeinflusst die Geschwindigkeit und damit die Hallspannung." },
      { text: "Im Halbleiter gibt es keine Hallspannung.", grund: "Auch Halbleiter haben bewegliche Ladungsträger und zeigen den Hall-Effekt." },
    ],
    h: "Bei gleicher Stromstärke braucht man bei weniger Trägern eine größere Driftgeschwindigkeit.",
    e: "$U_{\\mathrm{H}} = B \\cdot v \\cdot b$ mit größerem $v$ bei wenigen Trägern. Deshalb nutzt man Halbleiter in Hallsonden.",
  },
  {
    f: "Ein Plättchen leitet mit Löchern. Stromrichtung und Magnetfeld liegen wie bei einem Elektronenplättchen. Wohin werden die Löcher abgelenkt?",
    r: "Zur selben Seite wie die Elektronen, positiv.",
    w: [
      { text: "Zur anderen Seite als die Elektronen.", grund: "Bewegungsrichtung und Ladungsvorzeichen sind beide umgekehrt; die Kraft zeigt deshalb zur selben Seite." },
      { text: "Sie werden nicht abgelenkt.", grund: "Auch Löcher sind geladen und spüren die Lorentzkraft." },
      { text: "Sie werden in Stromrichtung beschleunigt.", grund: "Die Lorentzkraft steht senkrecht zur Bewegung." },
    ],
    h: "Prüfe die Dreifinger-Regel für ein positives Teilchen, das sich in Stromrichtung bewegt.",
    e: "Die Löcher laufen in Stromrichtung, die Elektronen entgegen. Bewegungsrichtung und Vorzeichen sind beide umgekehrt, deshalb zeigt die Lorentzkraft für beide zur selben Seite. Dort sammeln sich Löcher: Die Seite ist positiv.",
  },
  {
    f: "Eine Hallsonde misst in einem Magnetfeld eine Spannung. Du drehst die Sonde um 180 Grad um die Stromrichtung. Was geschieht?",
    r: "Das Vorzeichen wechselt.",
    w: [
      { text: "Die Spannung bleibt gleich.", grund: "Mit der Sonde dreht sich die Richtung des Feldes relativ zum Plättchen um." },
      { text: "Die Spannung verschwindet.", grund: "Das Feld ist weiterhin vorhanden, nur anders orientiert." },
      { text: "Der Betrag verdoppelt sich.", grund: "Der Betrag bleibt gleich; nur das Vorzeichen ändert sich." },
    ],
    h: "Beachte, wie das Magnetfeld relativ zum Plättchen liegt.",
    e: "Bei umgekehrtem Feld wechselt die Hallspannung das Vorzeichen.",
  },
  {
    f: "Warum braucht man für die Hallspannung ein Magnetfeld senkrecht zur Stromrichtung?",
    r: "Weil die Lorentzkraft senkrecht zu Strom und Feld wirkt.",
    w: [
      { text: "Weil das Feld sonst nicht durch das Plättchen kommt.", grund: "Auch ein schräges Feld durchdringt das Plättchen; nur die Querkraft fehlt." },
      { text: "Weil der Strom sonst nicht fließt.", grund: "Der Strom fließt unabhängig von der Feldrichtung." },
      { text: "Weil die Hallspannung dann besonders klein ist.", grund: "Bei parallelem Feld verschwindet die Querkraft; gesucht ist die senkrechte Komponente." },
    ],
    h: "Die Lorentzkraft steht senkrecht zu Bewegungsrichtung und Feld.",
    e: "Nur die Feldkomponente senkrecht zum Strom erzeugt eine Querkraft und damit eine Hallspannung.",
  },
  {
    f: "In einem Metall ist die Hallspannung sehr klein. Warum?",
    r: "Weil sich viele Elektronen nur langsam bewegen.",
    w: [
      { text: "Weil es im Metall kein Magnetfeld gibt.", grund: "Das äußere Magnetfeld durchdringt das Metall." },
      { text: "Weil die Elektronen im Metall zu schwer sind.", grund: "Die Masse ist bei allen Elektronen gleich; entscheidend ist ihre Geschwindigkeit." },
      { text: "Weil Metalle keine Ladungsträger haben.", grund: "Metalle haben viele freie Elektronen." },
    ],
    h: "Bei gleichem Strom teilt sich die Bewegung auf viele Träger auf.",
    e: "Viele Träger bedeuten kleine Driftgeschwindigkeit und damit kleine Hallspannung.",
  },
  {
    f: "Wozu dient eine Hallsonde in der Nähe eines stromdurchflossenen Leiters?",
    r: "Sie misst die Flussdichte des Leiterfeldes.",
    w: [
      { text: "Sie misst die Stromstärke im Leiter direkt.", grund: "Die Sonde misst das Magnetfeld; daraus lässt sich der Strom indirekt bestimmen." },
      { text: "Sie misst die Spannung des Leiters.", grund: "Die Hallspannung der Sonde hängt vom Magnetfeld ab, nicht von der Leiterspannung." },
      { text: "Sie misst die Temperatur des Leiters.", grund: "Die Hallspannung ist kein Thermometer." },
    ],
    h: "Die Hallspannung wächst mit der Flussdichte.",
    e: "Bei fester Sonde und festem Strom ist die Hallspannung ein Maß für $B$.",
  },
];

const hallFragen2: Gen = (rng) => {
  const t = fragen(rng, HALL_2);
  const steps = t.steps.map((s) => s.instruction === "Die Hallspannung wird bei gleichem Magnetfeld größer, wenn ..."
    ? { ...s, instruction: "Wann wird die Hallspannung bei gleichem Magnetfeld größer?", keyInstruction: s.instruction }
    : s);
  return { ...t, steps: altSteps(steps, {
    "Weil Metalle das Magnetfeld nicht durchlassen und deshalb keine Hallspannung entsteht.": "Weil Metalle das Magnetfeld nicht durchlassen.",
  }) };
};
const hallFragen3: Gen = (rng) => {
  const t = fragen(rng, HALL_3);
  return { ...t, steps: t.steps.map((s) => s.instruction === "Mit dem Vorzeichen der Hallspannung kann man herausfinden ..."
    ? { ...s, instruction: "Was kann man mit dem Vorzeichen der Hallspannung herausfinden?", keyInstruction: s.instruction }
    : s) };
};
const hallEntstehung: Gen[] = [hallEntstehung1, hallFragen2, hallFragen3];

export const magfeldABlocks: BlockDef[] = [
  block("magf-kompass-richtung", kompassL1, kompassL2, (rng) => fragen(rng, KOMPASS_3)),
  block("magf-feldlinien-leiter", leiterBild, leiterRichtung, (rng) => {
    const t = fragen(rng, LEITER_3);
    return { ...t, steps: altSteps(t.steps, {
      "Sie wird viermal so stark wie vorher.": "Sie wird viermal so stark.",
      "Gerade Linien, die parallel zum Leiter verlaufen.": "Gerade Linien parallel zum Leiter.",
    }) };
  }),
  block("magf-leiterkraft", kraftL1, kraftL2, kraftL3),
  block("magf-definition", defL1, defL2, defL3),
  block("magf-stromwaage-planen", waageL1, waageL2, waageL3),
  block("magf-lorentz", lorL1, lorL2, lorL3),
  block("magf-kreisbahn", kreisL1, kreisL2, kreisL3),
  block("magf-teilchen-transfer", transferL1, transferL2, transferL3),
  block("hall-entstehung", hallEntstehung[0]!, hallEntstehung[1]!, hallEntstehung[2]!),
];