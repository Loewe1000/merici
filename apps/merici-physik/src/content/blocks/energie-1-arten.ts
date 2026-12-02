// Kapitel „Energie“ (Physik 7), Abschnitt 1 „Energiearten“: Energiearten erkennen und Je-desto-Aussagen zu den Stationen.
// Grundlage: docs/physik/AUFGABEN-ENERGIE-7.md und MATERIAL-ENERGIE-7.md (2, 3.1, 3.2). Fachsprache: nur die neun Energiearten des
// Unterrichts, nie Lichtenergie, Wärmeenergie, Lageenergie, Elektroenergie. (Die frühere Übung „Fachwörter richtig verwenden“ ist gestrichen.)
// Bilder (Situationen, Stationen): public/bilder/<Name>.webp, im Inhalt als Bild-Knoten.
import { energySelect, envChoice } from "../flow";
import type { BlockDef, Content, EnergyForm, Inline, Level, Rng, SelectGap } from "../types";
import { bildvergleichTask } from "./energie-bildvergleich";
import { GERAETE_TABELLE, SPEICHER_SATZ } from "./energie-geraete";
import { ohneOffenenSchall, schallOffen } from "./energie-45-util";
import {
  arrowMistakes, boxOf, burn, cap, choiceOf, E, FORMS, FORMS8, formOptions, G, kette, line, listWords, pick, sample, scene,
  selectOf, shuffled, step, text, withArt,
  type Glied, type Kette, type NM, type Opt,
} from "./util-energie";

type Gen = ReturnType<BlockDef["generate"]>;
type Flow = Extract<Content, { t: "flow" }>;

// ---------------------------------------------------------------------------
// Merksätze (für Lösungswege)

const FACT: Record<EnergyForm, string> = {
  hoehe: "Je höher ein Körper liegt, desto mehr Höhenenergie hat er.",
  bewegung: "Je schneller ein Körper ist, desto mehr Bewegungsenergie hat er.",
  spann: "Ein gespannter oder zusammengedrückter Körper (Feder, Ball, Gummiband) hat Spannenergie.",
  strahlung: "Licht und Sonnenstrahlung tragen Strahlungsenergie. Jede Lampe sendet sie aus, nicht nur die Sonne.",
  schall: "Schall (Musik, Knall, Klingeln) trägt Schallenergie.",
  thermisch: "Je heißer etwas ist, desto mehr thermische Energie steckt darin.",
  elektrisch: "Strom trägt elektrische Energie.",
  chemisch: "Batterie, Nahrung, Holz und Benzin speichern chemische Energie.",
  kern: "Kernenergie steckt im Atomkern.",
};

/** Woran man die Energieart erkennt, für Rückmeldungen zu Energiearten, die an dieser Stelle nicht passen */
const DESC: Record<EnergyForm, string> = {
  hoehe: "Höhenenergie hat ein Körper, der hoch liegt.",
  bewegung: "Bewegungsenergie hat ein Körper, der sich bewegt.",
  spann: "Spannenergie steckt in etwas Gedehntem oder Zusammengedrücktem.",
  strahlung: "Strahlungsenergie trägt das Licht.",
  schall: "Schallenergie tragen Töne und Geräusche.",
  thermisch: "Thermische Energie steckt in etwas Heißem.",
  elektrisch: "Elektrische Energie fließt als Strom durch ein Kabel.",
  chemisch: "Chemische Energie steckt in Batterie, Nahrung oder Holz.",
  kern: "Kernenergie steckt im Atomkern. Der spielt hier keine Rolle.",
};

const lcFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
// ---------------------------------------------------------------------------
// 1. energiearten-erkennen

interface FItem { id: string; g: Glied; in: EnergyForm; out: EnergyForm; who: string; text: string; q0: string; q1: string; extra?: boolean; note?: string }

const plain = (g: Glied) => boxOf({ ...g, env: undefined });

const FITEMS: FItem[] = [
  { id: "solarzelle", g: G.solarzelle, in: "strahlung", out: "elektrisch", who: "Die Solarzelle", text: "Die Sonne scheint auf eine Solarzelle.", q0: "Welche Energieart kommt von der Sonne?", q1: "Welche Energieart gibt die Solarzelle ab?" },
  { id: "lampe", g: G.lampe, in: "elektrisch", out: "strahlung", who: "Die Glühlampe", text: "Eine Glühlampe leuchtet.", q0: "Welche Energieart braucht die Lampe zum Leuchten?", q1: "Welche Energieart gibt die Lampe als Licht ab?" },
  { id: "lautsprecher", g: G.lautsprecher, in: "elektrisch", out: "schall", who: "Der Lautsprecher", text: "Ein Lautsprecher spielt Musik.", q0: "Welche Energieart braucht der Lautsprecher?", q1: "Welche Energieart gibt er ab, damit du Musik hörst?" },
  { id: "herdplatte", g: G.herdplatte, in: "elektrisch", out: "thermisch", who: "Die Herdplatte", text: "Eine Herdplatte wird heiß.", q0: "Welche Energieart braucht die Herdplatte?", q1: "Welche Energieart gibt sie ab, damit der Topf warm wird?" },
  { id: "ventilator", g: G.ventilator, in: "elektrisch", out: "bewegung", who: "Der Ventilator", text: "Ein Ventilator dreht sich.", q0: "Welche Energieart braucht der Ventilator?", q1: "Welche Energieart haben die sich drehenden Flügel?" },
  { id: "muskel", g: G.muskel, in: "chemisch", out: "bewegung", who: "Der Muskel", text: "Du drehst eine Handkurbel.", q0: "Welche Energieart steckt in deiner Nahrung? Der Muskel nimmt sie auf.", q1: "Welche Energieart gibt der Muskel an die Kurbel ab?" },
  { id: "windkraft", g: G.windkraft, in: "bewegung", out: "elektrisch", who: "Die Windkraftanlage", text: "Der Wind dreht eine Windkraftanlage.", q0: "Welche Energieart hat der Wind?", q1: "Welche Energieart gibt die Anlage ab?" },
  { id: "wasserrad", g: G.wasserrad, in: "hoehe", out: "bewegung", who: "Das Wasserrad", text: "Wasser fällt von oben auf ein Wasserrad.", q0: "Welche Energieart hat das Wasser oben?", q1: "Welche Energieart gibt das Wasserrad ab?" },
  { id: "motor", g: G.motor, in: "elektrisch", out: "bewegung", who: "Der Elektromotor", text: "Ein Elektromotor dreht eine Welle.", q0: "Welche Energieart braucht der Elektromotor?", q1: "Welche Energieart hat die sich drehende Welle?" },
  { id: "dynamo", g: G.dynamo, in: "bewegung", out: "elektrisch", who: "Der Dynamo", text: "Du treibst einen Dynamo mit einer Handkurbel an.", q0: "Welche Energieart braucht der Dynamo?", q1: "Welche Energieart gibt der Dynamo ans Kabel ab?" },
  { id: "led", g: G.led, in: "elektrisch", out: "strahlung", who: "Die LED", text: "Eine LED leuchtet.", q0: "Welche Energieart braucht die LED?", q1: "Welche Energieart gibt die LED als Licht ab?" },
  { id: "gong", g: G.gong, in: "bewegung", out: "schall", who: "Der Gong", text: "Eine Kugel schlägt an einen Gong.", q0: "Welche Energieart hat die Kugel?", q1: "Welche Energieart hörst du?" },
  { id: "batterie", g: G.batterie, in: "chemisch", out: "elektrisch", who: "Die Batterie", text: "Eine Batterie liefert Strom.", q0: "Welche Energieart steckt in der Batterie?", q1: "Welche Energieart liefert die Batterie ans Kabel?" },
  {
    id: "pumpe", g: G.pumpe, in: "bewegung", out: "hoehe", who: "Die Handpumpe", text: "Mit einer Handpumpe pumpst du Wasser nach oben.",
    q0: "Welche Energieart bekommt die Pumpe von deiner Hand?", q1: "Welche Energieart gibt die Pumpe an das Wasser ab?", extra: true,
    note: "Deine Hand gibt der Pumpe Bewegungsenergie. Die Pumpe hebt das Wasser: Es liegt danach höher.",
  },
];

/** Rückmeldungen zu den falschen Optionen eines Geräts (jede falsche Option bekommt eine) */
function itemMistakes(it: FItem, ask: 0 | 1, answer: EnergyForm, other: EnergyForm, options: readonly EnergyForm[], both = false): NM[] {
  const dev = lcFirst(withArt(it.g.name));
  return options.filter((o) => o !== answer).map((o): NM => {
    if (it.id === "batterie") {
      if (ask === 0 && o === "elektrisch") return { option: o, tag: "Batterie ↔ Strom", code: "ener.batterie-elektrisch", message: "Die Batterie liefert elektrische Energie. Gespeichert ist in ihr aber chemische Energie." };
      if (ask === 1 && o === "chemisch") return { option: o, tag: "gespeicherte Art", message: "Das steckt in der Batterie. Gefragt ist, was sie ans Kabel abgibt." };
    }
    if (it.id === "muskel" && ask === 0) {
      const food: Partial<Record<EnergyForm, string>> = {
        elektrisch: "In Nahrung steckt kein Strom. Dein Muskel hängt an keinem Kabel.",
        thermisch: "Nahrung muss nicht heiß sein, damit Energie in ihr steckt.",
        bewegung: "Bewegung gibt der Muskel ab. Gefragt ist, was in der Nahrung steckt.",
        hoehe: "Nahrung liegt nicht hoch. Gefragt ist die Energie, die in ihr steckt.",
        spann: "Nahrung ist nicht gedehnt. Gefragt ist die Energie, die in ihr gespeichert ist.",
        strahlung: "Nahrung leuchtet nicht. Gefragt ist die Energie, die in ihr gespeichert ist.",
        schall: "Nahrung macht keine Töne. Gefragt ist die Energie, die in ihr gespeichert ist.",
      };
      return { option: o, tag: "Nahrung", message: food[o] ?? DESC[o] };
    }
    if (it.id === "muskel" && ask === 1 && o === "chemisch") return { option: o, tag: "gespeicherte Art", message: "Diese Energieart steckt in der Nahrung. Gefragt ist, was der Muskel an die Kurbel abgibt." };
    if (it.id === "pumpe") {
      if (ask === 1 && o === "bewegung") return { option: o, tag: "Pumpe", message: "Bewegungsenergie bekommt die Pumpe von deiner Hand. Wo ist das Wasser danach?" };
      if (ask === 0 && o === "hoehe") return { option: o, tag: "Pumpe", message: "Höhenenergie hat das Wasser erst, nachdem die Pumpe es gehoben hat. Was bekommt die Pumpe vorher?" };
      if (ask === 0 && o === "elektrisch") return { option: o, tag: "Pumpe", message: "Eine Handpumpe hängt an keinem Kabel. Was gibt deine Hand an die Pumpe weiter?" };
    }
    if (o === other && both) return { option: o, tag: "Pfeile vertauscht", message: ask === 0 ? "Diese Energieart gibt das Gerät ab. Gesucht ist, was es aufnimmt." : "Diese Energieart nimmt das Gerät auf. Gesucht ist, was es abgibt." };
    if (o === other) return { option: o, tag: "Pfeile vertauscht", message: "Diese Energieart steht schon auf dem anderen Pfeil. Ein Wandler ändert die Energieart." };
    if (ask === 1 && it.g.env?.includes(o)) return { option: o, tag: "Umgebung", message: "Diese Energieart geht nebenbei an die Umgebung. Gefragt ist die Energieart, die genutzt wird." };
    return { option: o, tag: "andere Energieart", message: `${DESC[o]} ${ask === 0 ? `Nimmt ${dev} das auf?` : `Gibt ${dev} das ab?`}` };
  });
}

function flowItemTask(rng: Rng, level: Level, it: FItem): Gen {
  // Stufe 2: beide Pfeile sind leer, das Gerät steht da. Stufe 1: ein Pfeil.
  const both = level === 2;
  const ask = rng() < 0.5 ? 0 : 1;
  const answer = ask === 0 ? it.in : it.out;
  const other = ask === 0 ? it.out : it.in;
  const options = shuffled(rng, formOptions(rng, answer, level === 1 ? 3 : 6, [other, ...(it.g.env ?? [])], FORMS8));
  const gap = energySelect(answer, options, itemMistakes(it, ask, answer, other, options, both));
  let otherGap: Flow["chain"][number] = other;
  if (both) {
    const otherOptions = shuffled(rng, formOptions(rng, other, 6, [answer, ...(it.g.env ?? [])], FORMS8));
    otherGap = energySelect(other, otherOptions, itemMistakes(it, ask === 0 ? 1 : 0, other, answer, otherOptions, true));
  }
  const chain: Flow["chain"] = ask === 0 ? [gap, plain(it.g), otherGap] : [otherGap, plain(it.g), gap];
  const full: Flow = { t: "flow", animate: "always", chain: ask === 0 ? [answer, plain(it.g), other] : [other, plain(it.g), answer] };
  const flow: Flow = { t: "flow", animate: level === 1 ? "always" : "solved", chain };
  const tip = it.id === "batterie" ? "Was speichert die Batterie? Was gibt sie ans Kabel ab?"
    : both ? "Das Gerät gibt eine andere Energieart ab, als es aufnimmt. Was kommt links hinein, was geht rechts heraus?"
    : it.id === "muskel" && ask === 0 ? "Was steckt in Essen, bevor du es verdaust?"
    : ask === 0 ? "Denk daran, was das Gerät aufnimmt, bevor es etwas abgibt." : "Das Gerät gibt eine andere Energieart ab, als es aufnimmt.";
  const verb = it.id === "batterie" ? `${it.who} speichert ${E(it.in)} und gibt ${E(it.out)} ab.` : `${it.who} nimmt ${E(it.in)} auf und gibt ${E(it.out)} ab.`;
  return {
    context: `gerät: ${it.id}`,
    intro: [text(it.text)],
    steps: [step(both ? NO_COUNT : `${ask === 0 ? it.q0 : it.q1} Ordne sie dem leeren Pfeil zu.`, [flow], tip,
      verb, {
      worked: [
        line("Die Kette", `${verb}${it.note ? ` ${it.note}` : ""}`, [full]),
        ...(both ? [it.in, it.out].map((f) => line(cap(E(f)), FACT[f])) : [line("Merke", FACT[answer])]),
      ],
    })],
  };
}


/**
 * Pfeil-Lücken wie in der Energiemaschine: Das Kind ordnet den leeren Pfeilen Energiearten zu (die Oberfläche lässt sie ziehen).
 * Leicht: ein Gerät oder eine Situation, ein Pfeil, wenige Energiearten. Mittel: alle Energiearten, Situationen mit genauem Hinsehen.
 * Schwer: mehrere Pfeile gleichzeitig (auch mehrere Ausgänge am Ende), Energie an die Umgebung.
 */
const ALLE = FORMS;
const NO_COUNT = "Ordne jedem leeren Pfeil seine Energieart zu.";

/** Situation aus dem Alltag: Kette mit Bild (Dateiname in public/bilder, ohne Endung) */
interface Sit extends Kette { img?: string; alt?: string; tier: 1 | 2 | 3;
  /** Stufe 3 mit mehreren Ausgängen am Ende: Tipp passend zur Situation (sonst der allgemeine) */
  tip?: string }
const TIPS: Record<string, string> = {
  lagerfeuer: "Was siehst du am Feuer, und was passiert mit dem Topf darüber?",
  foehn: "Was macht die strömende Luft? Und wie fühlt sie sich auf der Hand an?",
  gasherd: "Was siehst du an der Flamme, und was spürst du über ihr?",
  fernseher: "Was siehst du, und was hörst du?",
  rakete: "Was macht die Rakete selbst, was siehst du, und was hörst du?",
};
const bx = (name: string, sub?: string, env: EnergyForm[] = [], storage = false): Glied => ({ name, ...(sub ? { sub } : {}), picture: "", ...(storage ? { storage } : {}), ...(env.length ? { env } : {}) });
const sit = (id: string, tier: 1 | 2 | 3, text: string, arrows: Kette["arrows"], glieder: Glied[], img?: string, alt?: string): Sit => ({ id, ctx: id, tier, text, arrows, glieder, ...(img ? { img, alt: alt ?? text } : {}) });

const SITS: Sit[] = [
  sit("schaukel", 1, "Ein Kind sitzt ganz oben auf der Schaukel, lässt los und schwingt hinunter.", ["hoehe", "bewegung"], [bx("Schaukel", "(schwingt hinunter)", ["thermisch"])], "schaukel", "Ein Kind sitzt oben auf einer Schaukel."),
  sit("skaterin", 1, "Eine Skaterin steht oben an der Halfpipe und rollt hinunter.", ["hoehe", "bewegung"], [bx("Skaterin", "(rollt hinunter)", ["thermisch"])], "skaterin", "Eine Skaterin steht oben an der Halfpipe."),
  sit("achterbahn", 1, "Der Wagen der Achterbahn steht ganz oben und rast los.", ["hoehe", "bewegung"], [bx("Achterbahnwagen", "(rast hinunter)", ["thermisch", "schall"])], "achterbahn", "Der Wagen einer Achterbahn steht oben."),
  sit("schreibtischlampe", 1, "Die Schreibtischlampe leuchtet.", ["elektrisch", "strahlung"], [G.lampe], "schreibtischlampe", "Eine leuchtende Schreibtischlampe."),
  sit("lautsprecher", 1, "Aus dem Lautsprecher kommt Musik.", ["elektrisch", "schall"], [G.lautsprecher], "lautsprecher-musik", "Ein Lautsprecher spielt Musik."),
  sit("tee", 1, "Der Wasserkocher macht Wasser heiß. Damit wird eine Tasse Tee aufgegossen.", ["elektrisch", "thermisch"], [G.wasserkocher], "tee", "Eine Tasse Tee mit Teebeutel."),
  sit("apfelbrot", 1, "Du isst einen Apfel und ein Brot und läufst dann los.", ["chemisch", "bewegung"], [G.muskel], "apfel-brot", "Ein Apfel und ein Brot."),
  sit("solardach", 2, "Die Sonne scheint auf das Dach mit Solarzellen. Im Haus geht das Licht an.", ["strahlung", "elektrisch", "strahlung"], [G.solarzelle, G.led], "solardach", "Die Sonne scheint auf ein Haus mit Solarzellen auf dem Dach."),
  sit("gitarre", 2, "Du zupfst eine Gitarrensaite, und es erklingt ein Ton.", ["chemisch", "bewegung", "schall"], [G.muskel, bx("Gitarre", "(Saite schwingt)", ["thermisch"])], "gitarre", "Eine schwingende Gitarrensaite."),
  sit("wasserfall", 2, "Ein Wasserfall treibt ein Wasserrad an. Das Wasserrad dreht einen Generator.", ["hoehe", "bewegung", "elektrisch"], [G.wasserrad, G.generator], "wasserfall", "Wasser stürzt einen Wasserfall hinunter."),
  { ...kette("bogen"), tier: 2, img: "bogen", alt: "Ein gespannter Bogen." },
  { ...kette("aufziehauto"), tier: 2, img: "aufziehauto", alt: "Ein Aufziehauto mit sichtbarer Feder." },
  { ...kette("fahrrad"), tier: 2, img: "radfahrer", alt: "Ein Radfahrer fährt schnell." },
  sit("trampolin", 2, "Ein Kind landet auf dem Trampolin und wird wieder hochgeschleudert.", ["bewegung", "spann", "bewegung"],
    [bx("Sprungtuch", "(wird gedehnt)", [], true), bx("Sprungtuch", "(gibt ab)", [], true)], "trampolin", "Ein Kind steht auf dem Trampolin und drückt das Sprungtuch nach unten."),
  { id: "akkuhandy", ctx: "akkuhandy", tier: 2, img: "akku-handy", alt: "Ein Handy am Ladekabel, daneben zwei Batterien.", text: "Ein Handy wird geladen. Danach zeigt sein Bildschirm ein Bild.",
    arrows: ["elektrisch", "chemisch", "elektrisch", "strahlung"],
    glieder: [{ name: "Handy-Akku", sub: "(wird geladen)", storage: true, picture: "batterie" }, { name: "Handy-Akku", sub: "(gibt ab)", storage: true, picture: "batterie" }, bx("Bildschirm", undefined, ["thermisch"])] },
  sit("lagerfeuer", 3, "Unter dem Topf brennt ein Lagerfeuer. Das Feuer leuchtet, und der Topf wird heiß.", ["chemisch", ["thermisch", "strahlung"]], [bx("Lagerfeuer", "(brennt)")], "lagerfeuer", "Ein Lagerfeuer mit einem Topf darüber."),
  sit("foehn", 3, "Du hältst die Hand vor einen laufenden Föhn: Warme Luft strömt heraus.", ["elektrisch", ["thermisch", "bewegung"]], [bx("Föhn", "(läuft)", ["schall"])], "foehn", "Ein Föhn bläst warme Luft."),
  sit("gasherd", 3, "Auf dem Gasherd brennt eine Flamme. Man sieht sie leuchten, und die Luft darüber wird heiß.", ["chemisch", ["thermisch", "strahlung"]], [bx("Gasflamme", "(brennt)")], "gasherd", "Ein Gasherd mit brennender Flamme."),
  sit("fernseher", 3, "Der Fernseher läuft. Du siehst ein Bild und hörst den Ton.", ["elektrisch", ["strahlung", "schall"]], [bx("Fernseher", "(läuft)", ["thermisch"])], "fernseher", "Ein laufender Fernseher."),
  sit("rakete", 3, "Die Feuerwerksrakete startet: Sie steigt auf, funkelt und knallt.", ["chemisch", ["bewegung", "strahlung", "schall"]], [bx("Feuerwerksrakete", "(startet)")], "feuerwerksrakete", "Eine Feuerwerksrakete startet."),
];

/** frühere Wortlaute der Situationstexte (neu → früher), nur für den Fingerabdruck */
const SIT_TEXT_FRUEHER: Record<string, string> = {
  "Der Wasserkocher macht Wasser heiß. Damit wird eine Tasse Tee aufgegossen.": "Der Wasserkocher macht Wasser für den Tee heiß.",
  "Auf dem Gasherd brennt eine Flamme. Man sieht sie leuchten, und die Luft darüber wird heiß.": "Auf dem Gasherd brennt eine Flamme unter dem Topf. Man sieht sie leuchten, und der Topf wird heiß.",
  "Ein Kind landet auf dem Trampolin und wird wieder hochgeschleudert.": "Eine Springerin landet auf dem Trampolin und wird wieder hochgeschleudert.",
};

const lastOf = (s: Kette): EnergyForm | EnergyForm[] => s.arrows[s.glieder.length];

/** Rückmeldung zu einer falschen Energieart auf einem Pfeil der Situation (arrowMistakes kennt die Stolpersteine, der Rest bekommt die allgemeine Meldung) */
function sitMistakes(s: Kette, i: number, answer: EnergyForm, options: readonly EnergyForm[], atEnd = false): NM[] {
  const n = s.glieder.length;
  const list = lastOf(s);
  if (atEnd && Array.isArray(list)) {
    const g = s.glieder[n - 1];
    return options.filter((o) => !list.includes(o)).map((o): NM => o === s.arrows[n - 1]
      ? { option: o, tag: "Energie vor dem Gerät", message: `Diese Energieart geht in ${lcFirst(withArt(g.name)).replace(/^der /, "den ")} hinein. Gesucht ist, was es abgibt.` }
      : { option: o, tag: "andere Energieart", message: `${DESC[o]} ${withArt(g.name)} gibt sie hier nicht ab.` });
  }
  // Am ersten Pfeil führt der Pfeil ins Gerät hinein: der Hinweis auf abknickende thermische Energie passt dort nicht
  const given = arrowMistakes(s, i, options).filter((m) => !(i === 0 && m.code === "ener.thermisch-statt"));
  const left = i > 0 ? s.glieder[i - 1] : undefined;
  const right = i < n ? s.glieder[i] : undefined;
  const extra = options.filter((o) => o !== answer && !given.some((m) => m.option === o)).map((o): NM => {
    if (left?.env?.includes(o)) return { option: o, tag: "Umgebung", message: `Diese Energieart geht nebenbei an die Umgebung. Auf dem Pfeil steht, was ${lcFirst(withArt(left.name))} weitergibt.` };
    if (s.arrows.some((a) => a === o)) return { option: o, tag: "falsche Stelle", message: `${DESC[o]} Sie gehört an eine andere Stelle der Kette.` };
    return { option: o, tag: "andere Energieart", message: `${DESC[o]} ${right ? `${withArt(right.name)} nimmt sie hier nicht auf.` : "Sie passt hier nicht."}` };
  });
  return [...given, ...extra];
}

/** Optionen: die Antworten, dazu Verwechslungen aus der Nachbarschaft, dann Zufälliges */
function optionsFor(rng: Rng, answers: readonly EnergyForm[], count: number, prefer: readonly EnergyForm[], pool: readonly EnergyForm[]): EnergyForm[] {
  const out = formOptions(rng, answers[0], Math.max(count, answers.length), [...answers.slice(1), ...prefer], pool);
  for (const a of answers) if (!out.includes(a)) out.push(a);
  return shuffled(rng, out);
}

/** Tipp zur Lücke: am ersten Pfeil gibt es kein Gerät links (der Pfeil führt hinein), am letzten keins rechts */
function gapTip(s: Sit, gapAt: readonly number[]): string {
  const n = s.glieder.length;
  const who = lcFirst(withArt(s.glieder[0].name));
  if (gapAt.length === 1 && gapAt[0] === 0) {
    if (s.arrows[0] === "hoehe") return `Wo steht ${who} am Anfang? Welche Energie steckt dort, bevor es losgeht? Der Pfeil führt hinein.`;
    return s.arrows[0] === "elektrisch" ? `Was nimmt ${who} auf? Denk an das Kabel.` : `Was braucht ${who}, um zu arbeiten? Der Pfeil führt hinein.`;
  }
  if (gapAt.length === 1 && gapAt[0] === n) return `Was gibt ${lcFirst(withArt(s.glieder[n - 1].name))} ab? Der Pfeil führt aus dem Gerät heraus.`;
  return "Der Pfeil zeigt, was das Gerät davor abgibt und das Gerät danach aufnimmt.";
}

function sitTask(rng: Rng, level: Level, s: Sit): Gen {
  const n = s.glieder.length;
  const list = lastOf(s);
  const single = s.arrows.map((a, i) => (Array.isArray(a) ? -1 : i)).filter((i) => i >= 0);
  let gapAt: number[];
  // Stufe 2: mindestens zwei Lücken (eine einzelne Lücke in einer langen Kette ist nicht schwerer als Stufe 1)
  if (level === 1) gapAt = [pick(rng, single)];
  else if (level === 2) gapAt = shuffled(rng, single).slice(0, 2).sort((a, b) => a - b);
  else if (Array.isArray(list)) gapAt = rng() < 0.5 ? [0] : [];
  else gapAt = single.length <= 3 ? single : shuffled(rng, single).slice(0, single.length - 1).sort((a, b) => a - b);
  const pool = level === 1 ? FORMS8 : ALLE;
  const count = level === 1 ? 3 : ALLE.length;
  const chain: Flow["chain"] = [];
  const arrowAt = (i: number): Flow["chain"][number] => {
    const answer = s.arrows[i] as EnergyForm;
    if (!gapAt.includes(i)) return answer;
    const prefer = [s.arrows[i - 1], s.arrows[i + 1]].filter((f): f is EnergyForm => typeof f === "string" && f !== answer);
    const options = optionsFor(rng, [answer], count, prefer, pool);
    return energySelect(answer, options, sitMistakes(s, i, answer, options));
  };
  s.glieder.forEach((g, i) => { chain.push(arrowAt(i)); chain.push(level === 1 ? plain(g) : boxOf(g)); });
  // Mehrere Ausgänge am Ende (Stufe 3): alle Pfeile der Liste sind Lücken, in beliebiger Reihenfolge; sie müssen verschieden sein
  if (Array.isArray(list) && level === 3) {
    const options = optionsFor(rng, list, ALLE.length, [s.arrows[n - 1] as EnergyForm], ALLE);
    const all = list.map((answer) => energySelect(answer, options, sitMistakes(s, n, answer, options, true)));
    all.forEach((gap, k) => {
      gap.accept = list.map((f) => options.indexOf(f)).filter((x) => x !== gap.answer);
      gap.differs = { gaps: all.map((_, j) => gapAt.length + j).filter((j) => j !== gapAt.length + k), message: "Am Ende gehören verschiedene Energiearten auf die Pfeile. Diese Energieart steht schon auf einem anderen Pfeil.", tag: "doppelt" };
    });
    chain.push(all);
  } else chain.push(Array.isArray(list) ? list : arrowAt(n));
  const shown = (a: EnergyForm | EnergyForm[]) => (Array.isArray(a) ? `${listWords(a.map(E))} gleichzeitig` : E(a));
  const sentence = `Auf den Pfeilen stehen der Reihe nach: ${s.arrows.map(shown).join(", dann ")}.`;
  const answers = [...gapAt.map((i) => s.arrows[i] as EnergyForm), ...(Array.isArray(list) && level === 3 ? list : [])];
  const hasStore = s.glieder.some((g) => g.storage);
  // Das Diagramm im Lösungsweg ist das der Aufgabe, ausgefüllt (gleiche Kästchen, gleiche Pfeile an die Umgebung)
  const solvedChain: Flow["chain"] = [];
  s.glieder.forEach((g, i) => { solvedChain.push(s.arrows[i] as EnergyForm, level === 1 ? plain(g) : boxOf(g)); });
  solvedChain.push(s.arrows[n] as EnergyForm | EnergyForm[]);
  const solvedFlow: Flow = { t: "flow", animate: "always", chain: solvedChain };
  // Text an das Bild angepasst (Bild-Text-Abgleich Runde 8): der Fingerabdruck bleibt der des früheren Textes
  const frueher = SIT_TEXT_FRUEHER[s.text];
  const intro: Content[] = [...(s.img ? [{ t: "image", src: `/bilder/${s.img}.webp`, alt: s.alt ?? s.text, side: true, keyAs: [] } as unknown as Content] : []), frueher ? ({ ...text(s.text), keyAs: [text(frueher)] } as Content) : text(s.text)];
  return {
    context: `situation: ${s.id}`,
    intro,
    steps: [step(answers.length > 1 ? NO_COUNT : "Ordne dem leeren Pfeil seine Energieart zu.", [{ t: "flow", animate: level === 1 ? "always" : "solved", chain }],
      Array.isArray(list) && level === 3 ? (TIPS[s.id] ?? "Das Gerät gibt mehrere Energiearten gleichzeitig ab. Was siehst du, was hörst du, was spürst du?")
        : hasStore && gapAt.some((i) => i > 0 && i < n && !!s.glieder[i - 1].storage && !!s.glieder[i].storage) ? "Ein Speicher steht zweimal im Diagramm. Auf dem Pfeil dazwischen steht die Energieart, die er aufbewahrt."
          : gapTip(s, gapAt),
      sentence, {
      worked: [
        line("Die Kette", sentence, [solvedFlow]),
        ...(hasStore ? [line("Speicher", SPEICHER_SATZ)] : []),
        ...[...new Set(answers)].slice(0, 4).map((f) => line(cap(E(f)), FACT[f])),
      ],
    })],
  };
}

/** Stufe 3: Energie an die Umgebung. Ausgang (Pfeil) und Umgebungs-Pfeile in einem Diagramm */
const ENV_DEVICES = ["lampe", "motor", "ventilator", "dynamo", "generator", "solarzelle", "lautsprecher", "muskel", "windkraft", "wasserrad", "led"] as const;
function envTask(rng: Rng): Gen {
  const g = G[pick(rng, ENV_DEVICES)];
  const dev = Object.values(GERAETE_TABELLE).find((d) => d.name === g.name)!;
  // Schall-Regel: bei Generator, Dynamo, Pumpe und Wasserrad nie ein Schallpfeil; gewählt oder nicht, beides richtig
  const env: EnergyForm[] = ohneOffenenSchall(g.name, dev.env);
  const rest = [dev.from, dev.to, ...shuffled(rng, FORMS8.filter((f) => f !== dev.from && f !== dev.to))].filter((f) => !env.includes(f));
  const opts = shuffled(rng, [...env, ...rest.slice(0, 5 - env.length)]);
  const outOptions = optionsFor(rng, [dev.to], ALLE.length, [dev.from, ...env], ALLE);
  const outGap = energySelect(dev.to, outOptions, outOptions.filter((o) => o !== dev.to).map((o): NM =>
    o === dev.from ? { option: o, tag: "Pfeile vertauscht", message: "Diese Energieart nimmt das Gerät auf. Gesucht ist, was es abgibt." }
      : env.includes(o) ? { option: o, tag: "Umgebung", message: "Diese Energieart geht nebenbei an die Umgebung. Auf dem Pfeil steht, was genutzt wird." }
        : { option: o, tag: "andere Energieart", message: `${DESC[o]} ${withArt(g.name)} gibt sie hier nicht ab.` }));
  // Stufe 3: auch der Pfeil vor dem Gerät ist leer (sonst bliebe nur ein Pfeil und die Umgebung zu füllen)
  const inOptions = optionsFor(rng, [dev.from], ALLE.length, [dev.to, ...env], ALLE);
  const inGap = energySelect(dev.from, inOptions, inOptions.filter((o) => o !== dev.from).map((o): NM =>
    o === dev.to ? { option: o, tag: "Pfeile vertauscht", message: "Diese Energieart gibt das Gerät ab. Gesucht ist, was es aufnimmt." }
      : env.includes(o) ? { option: o, tag: "Umgebung", message: "Diese Energieart geht nebenbei an die Umgebung. Auf dem Pfeil davor steht, was das Gerät aufnimmt." }
        : { option: o, tag: "andere Energieart", message: `${DESC[o]} Nimmt ${lcFirst(withArt(g.name))} das auf?` }));
  const who = lcFirst(withArt(g.name));
  const mistakes: NM[] = [
    ...opts.filter((o) => !env.includes(o)).map((o): NM => (o === dev.to || o === dev.from
      ? { option: o, tag: "genutzte Art", message: `${cap(E(o))} nimmt ${who} auf oder gibt sie ab. An die Umgebung geht etwas anderes.` }
      : { option: o, tag: "andere Energieart", message: `${DESC[o]} ${withArt(g.name)} gibt sie nicht an die Umgebung ab.` })),
    ...env.map((f): NM => ({ option: f, tag: "vergessen", message: "Es fehlt noch etwas." })),
  ];
  const egal: EnergyForm[] = schallOffen(g.name) && opts.includes("schall") ? ["schall"] : [];
  const envGap = envChoice(env, opts, mistakes.filter((m) => !egal.includes(m.option)), egal);
  const full: Flow = { t: "flow", animate: "always", chain: [dev.from, boxOf(g), dev.to] };
  const sentence = `${withArt(g.name)} nimmt ${E(dev.from)} auf und gibt ${E(dev.to)} ab. An die Umgebung strömt ${listWords(env.map(E))}.`;
  return {
    context: `umgebung: ${g.name}`,
    intro: [text(`${withArt(g.name)} läuft.`)],
    steps: [step("Ziehe die passende Energieart auf jeden leeren Pfeil. Ziehe auf das untere Feld alle Energiearten, die nebenbei an die Umgebung gehen, oder „keine“.",
      [{ t: "flow", animate: "solved", chain: [inGap, boxOf({ ...g, env: undefined }, { env: envGap }), outGap] }],
      "Die Energie, für die das Gerät da ist, und die Energie an die Umgebung sind verschieden. Was spürst du am laufenden Gerät, was hörst du?", sentence, {
      // Hinweise zu den vergessenen Energiearten: erst im Lösungsweg
      worked: [
        line("Die Kette", sentence, [full]),
        ...env.map((f) => line(cap(E(f)), f === "schall" ? `${withArt(g.name)} macht Geräusche. Schall trägt Schallenergie in die Umgebung.` : f === "thermisch" ? `Wenn ${who} läuft, wird es warm. Die thermische Energie strömt in die Umgebung.` : `Auch ${E(f)} strömt in die Umgebung.`)),
        line("Umgebung", "Die Energie in der Umgebung ist nicht weg. Man kann sie nur nicht mehr nutzen."),
      ],
    })],
  };
}

const erkennen: BlockDef = {
  id: "energiearten-erkennen",
  levels: [1, 2, 3],
  generate: (level, rng) => {
    burn(rng, "erkennen");
    if (level === 3) {
      // mehrere Ausgänge am Ende (Lagerfeuer, Gasherd, Rakete …) in mehr als der Hälfte der Aufgaben, damit sie in jeder Runde vorkommen
      const r = rng();
      if (r < 0.2) return envTask(rng);
      if (r < 0.75) return sitTask(rng, 3, pick(rng, SITS.filter((s) => s.tier === 3)));
      return sitTask(rng, 3, pick(rng, SITS.filter((s) => s.tier === 2 && s.arrows.length >= 3 && !Array.isArray(lastOf(s)))));
    }
    if (rng() < 0.4) return flowItemTask(rng, level, pick(rng, FITEMS.filter((it) => level === 2 || !it.extra)));
    return sitTask(rng, level, pick(rng, SITS.filter((s) => (level === 1 ? s.tier === 1 : s.tier === 2))));
  },
};

// ---------------------------------------------------------------------------
// 3. je-desto
// Stufe 1: Je-desto-Satz mit einer Lücke (das, was man ändert, steht im Satz). Stufe 2: zwei Wirkungen derselben Änderung, ohne Beobachtungstext.
// Stufe 3: Energiearten (Fachwörter) in den Lücken, danach die passende Je-desto-Aussage zur Situation.

/** Alternative für eine Lücke: richtige Option, falsche Optionen mit Rückmeldung */
type Wrong = [label: string, message: string];
interface Alt { r: string; w: Wrong[] }
const O = (r: string, ...w: Wrong[]): Alt => ({ r, w });

/** Richtungswörter: [Richtung wie bei „mehr“, Gegenrichtung]; beide Richtungen sind im Je-desto-Satz richtig, solange sie zusammenpassen */
type Dir = readonly [string, string];
const D = {
  mehr: ["mehr", "weniger"], schneller: ["schneller", "langsamer"], weiter: ["weiter", "weniger weit"],
  staerker: ["stärker", "schwächer"], hoeher: ["höher", "niedriger"], kuerzer: ["kürzer", "länger"],
  heller: ["heller", "dunkler"], tiefer: ["tiefer", "höher"],
} as const satisfies Record<string, Dir>;

/** Wirkung einer Änderung: „desto <Lücke><after>“; why steht in den Rückmeldungen und im Lösungsweg */
interface Eff { dir: Dir; after: string; why: string; hint: string; /** eigene Rückmeldung, wenn die Richtung nicht zum Satzanfang passt (sonst JD_RICHTUNG) */ rich?: string }
const eff = (dir: Dir, after: string, why: string, hint: string, rich?: string): Eff => ({ dir, after, why, hint, ...(rich ? { rich } : {}) });

type Cause = readonly [pre: string, dir: Dir, post: string];
interface Station { id: string; title: string; ctx: string; visual?: () => Content; revealsChain: boolean; setup?: string; /** Satzanfang bei Stufe 1 und 2: Text vor dem Richtungswort, die beiden Richtungswörter, Text danach */ cause: Cause; effects: Eff[] }

const flowOfBox = (name: string, sub: string) => ({ name, sub, picture: "" });

const STATIONS: Record<string, Station> = {
  ball: { id: "ball", title: "Der Ball rollt", ctx: "Station Ball rollt", revealsChain: true, cause: ["Je ", ["höher", "niedriger"], " der Ball startet,"],
    visual: () => ({ t: "flow", animate: "always", chain: ["hoehe", flowOfBox("Ball", "(rollt die Rampe hinab)"), "bewegung", flowOfBox("Klotz", "(wird geschoben)"), "thermisch"] }),
    effects: [
      eff(D.schneller, " ist er unten", "Aus mehr Höhenenergie wird mehr Bewegungsenergie.", "Aus Höhenenergie wird beim Rollen Bewegungsenergie."),
      eff(D.weiter, " schiebt er den Klotz", "Unten hat der Ball mehr Bewegungsenergie. Er schiebt den Klotz weiter.", "Denk an deine Versuche: Welcher Start hat den Klotz am weitesten geschoben?"),
      eff(D.mehr, " Höhenenergie hat er oben", "Je höher ein Körper liegt, desto mehr Höhenenergie hat er.", "Oben ruht der Ball. Wovon hängt seine Energie dort ab?"),
    ] },
  ball2: { id: "ball2", title: "Der Ball rollt 2", ctx: "Station Ball rollt 2", revealsChain: true, setup: "Eine leichte und eine schwere Kugel rollen von derselben Höhe die Rampe hinab und stoßen einen Klotz an.",
    cause: ["Bei gleicher Starthöhe gilt: Je ", ["schwerer", "leichter"], " die Kugel ist,"],
    visual: () => ({ t: "flow", animate: "always", chain: ["hoehe", flowOfBox("Kugel", "(leicht oder schwer)"), "bewegung", flowOfBox("Klotz", "(wird geschoben)"), "thermisch"] }),
    effects: [
      eff(D.mehr, " Bewegungsenergie hat sie unten", "Die schwerere Kugel hat bei gleicher Höhe mehr Energie.", "Was ist beim Versuch mit den beiden Kugeln passiert?"),
      eff(D.weiter, " schiebt sie den Klotz", "Mit mehr Bewegungsenergie schiebt sie den Klotz weiter.", "Welche Kugel hat den Klotz im Versuch weiter geschoben?"),
      eff(D.mehr, " Höhenenergie hat sie oben", "Eine schwerere Kugel hat in der gleichen Höhe mehr Höhenenergie.", "Beide Kugeln liegen oben gleich hoch. Wovon hängt die Höhenenergie noch ab?"),
    ] },
  federmasse: { id: "federmasse", title: "Die Feder mit Massestücken", ctx: "Station Feder mit Massestücken", revealsChain: false, setup: "Am Stativ hängt eine Feder. Du hängst nacheinander ein leichtes, ein mittleres und ein schweres Massestück an.",
    cause: ["Je ", ["schwerer", "leichter"], " das Massestück ist,"],
    effects: [
      eff(D.staerker, " wird die Feder gedehnt", "Ein schwereres Stück zieht stärker nach unten.", "Stell dir vor, du hängst ein leichtes und ein schweres Stück an die Feder."),
      eff(D.mehr, " Spannenergie steckt in der Feder", "Eine stärker gedehnte Feder hat mehr Spannenergie.", "Was steckt in einer Feder, die stark gedehnt ist?"),
      eff(D.tiefer, " hängt das Massestück", "Die Feder wird stärker gedehnt, das Stück hängt tiefer.", "Was passiert mit der Feder, wenn das Stück schwerer wird?"),
    ] },
  feder: { id: "feder", title: "Die Feder", ctx: "Station Feder", revealsChain: false, visual: () => scene("federpendel", "3", { stops: true }), cause: ["Je ", ["stärker", "schwächer"], " die Feder gedehnt ist,"],
    effects: [
      eff(D.mehr, " Spannenergie steckt in ihr", "Je stärker eine Feder verformt ist, desto mehr Spannenergie steckt in ihr.", "Was steckt in einer Feder, die stark gedehnt ist?"),
      eff(D.schneller, " schnellt sie nach dem Loslassen zurück", "Aus mehr Spannenergie wird mehr Bewegungsenergie.", "Was passiert, wenn du eine stark gedehnte Feder loslässt?"),
      eff(D.mehr, " Bewegungsenergie kann sie abgeben", "Aus der Spannenergie wird beim Loslassen Bewegungsenergie.", "Was steckt in der Feder, wenn sie gedehnt ist?"),
    ] },
  ballon: { id: "ballon", title: "Das Luftballonfahrzeug", ctx: "Station Luftballonfahrzeug", revealsChain: true, cause: ["Je ", ["mehr", "weniger"], " Luft im Ballon ist,"],
    visual: () => ({ t: "flow", animate: "always", chain: ["spann", { name: "Luftballon", picture: "", storage: true, sub: "(gibt ab)" }, "bewegung"] }),
    effects: [
      eff(D.staerker, " ist die Gummihaut gedehnt", "Mehr Luft dehnt die Gummihaut stärker.", "Was passiert, wenn du den Ballon nur halb aufbläst?"),
      eff(D.mehr, " Spannenergie ist im Ballon gespeichert", "Die Gummihaut ist stärker gedehnt. Dort steckt mehr Spannenergie.", "Was passiert mit der Gummihaut, wenn mehr Luft im Ballon ist?"),
      eff(D.weiter, " fährt das Fahrzeug", "Mehr Spannenergie im Ballon ergibt mehr Bewegungsenergie. Das Fahrzeug fährt weiter.", "Was gibt der Ballon beim Losfahren ab?"),
    ] },
  skate: { id: "skate", title: "Der Skatepark", ctx: "Station Skatepark", revealsChain: false, setup: "Die Szene läuft „wie in echt“, also mit Reibung.", visual: () => scene("skatepark", "C", { friction: true, heatmap: true }), cause: ["Je ", ["rauer", "glatter"], " die Bahn ist,"],
    effects: [
      eff(D.kuerzer, " rollt die Skaterin", "Auf einer raueren Bahn wird mehr Bewegungsenergie zu thermischer Energie. Die Skaterin bleibt früher stehen.", "Tippe auf den Abspielen-Knopf: Was passiert mit dem Tempo der Skaterin?",
        "Das passt nicht zum Satzanfang. Wie verändert sich der Weg der Skaterin, wenn die Bahn rauer ist?"),
      eff(D.mehr, " thermische Energie steckt in der Umgebung", "Bewegungsenergie wird zu thermischer Energie. Bahn, Rollen und Luft werden wärmer.", "Tippe auf den Knopf mit dem Thermometer."),
      eff(D.mehr, " Bewegungsenergie wird zu thermischer Energie", "Bei einer raueren Bahn wird mehr Bewegungsenergie zu thermischer Energie.", "Wohin geht die Bewegungsenergie der Skaterin? Tippe auf den Knopf mit dem Thermometer."),
    ] },
  skateHoch: { id: "skateHoch", title: "Der Skatepark", ctx: "Station Skatepark", revealsChain: false, setup: "Die Skaterin startet an verschiedenen Stellen der Halfpipe.", visual: () => scene("skatepark", "A", { stops: true }), cause: ["Je ", ["höher", "niedriger"], " die Skaterin startet,"],
    effects: [
      eff(D.mehr, " Höhenenergie hat sie am Start", "Je höher ein Körper liegt, desto mehr Höhenenergie hat er.", "Wovon hängt die Energie einer ruhenden Skaterin oben ab?"),
      eff(D.schneller, " ist sie unten", "Aus mehr Höhenenergie wird mehr Bewegungsenergie.", "Aus Höhenenergie wird Bewegungsenergie."),
      eff(D.mehr, " Bewegungsenergie hat sie unten", "Die Höhenenergie vom Start wird beim Hinunterrollen zu Bewegungsenergie.", "Was passiert mit der Höhenenergie beim Hinunterrollen?"),
    ] },
  alurohr: { id: "alurohr", title: "Das Alurohr", ctx: "Station Alurohr", revealsChain: true, cause: ["Je ", ["länger", "kürzer"], " der Weg des Magneten im Alurohr ist,"],
    visual: () => ({ t: "flow", animate: "always", chain: ["hoehe", { name: "Alurohr", sub: "(Magnet fällt hindurch)", picture: "" }, "thermisch"] }),
    effects: [
      eff(D.mehr, " Höhenenergie gibt der Magnet ab", "Auf dem längeren Weg fällt der Magnet tiefer. Er gibt mehr Höhenenergie ab.", "Der Magnet fällt tiefer. Was passiert dabei mit seiner Höhenenergie?"),
      eff(D.mehr, " thermische Energie steckt danach in der Umgebung", "Der Magnet wird im Alurohr nicht immer schneller. Seine Höhenenergie wird zu thermischer Energie.", "Der Magnet wird im Rohr nicht immer schneller. Wo bleibt seine Energie?"),
    ] },
  solar: { id: "solar", title: "Die Solarzelle", ctx: "Station Solarzelle", revealsChain: true, cause: ["Je ", ["mehr", "weniger"], " Licht auf die Solarzelle fällt,"],
    visual: () => ({ t: "flow", animate: "always", chain: ["strahlung", boxOf(G.solarzelle), "elektrisch", boxOf(G.led), "strahlung"] }),
    effects: [
      eff(D.mehr, " Strahlungsenergie trifft auf die Solarzelle", "Hellere Lampen senden mehr Strahlungsenergie aus.", "Was kommt bei hellerem Licht auf der Solarzelle an?"),
      eff(D.mehr, " elektrische Energie gibt die Solarzelle ab", "Die Solarzelle wandelt um, was sie bekommt. Mehr Strahlungsenergie ergibt mehr elektrische Energie.", "Die Solarzelle ist ein Wandler: Was kommt hinein, was kommt heraus?"),
      eff(D.heller, " leuchtet die LED", "Mehr elektrische Energie für die LED ergibt mehr Strahlungsenergie.", "Was ändert sich an der LED, wenn du die Solarzelle abdeckst?"),
    ] },
  flummi: { id: "flummi", title: "Der Flummi", ctx: "Station Flummi", revealsChain: false, setup: "Ein Flummi fällt aus verschiedenen Höhen auf den Boden.", visual: () => scene("flummi", "3", { stops: true }), cause: ["Je ", ["höher", "niedriger"], " der Flummi startet,"],
    effects: [
      eff(D.schneller, " ist er am Boden", "Aus mehr Höhenenergie wird mehr Bewegungsenergie.", "Aus Höhenenergie wird beim Fallen Bewegungsenergie."),
      eff(D.staerker, " wird er am Boden zusammengedrückt", "Mit mehr Bewegungsenergie wird er stärker zusammengedrückt.", "Was passiert mit dem Flummi, wenn er schneller aufprallt?"),
      eff(D.hoeher, " springt er wieder hoch", "Aus mehr Spannenergie wird mehr Bewegungsenergie. Er springt höher.", "Was gibt der zusammengedrückte Flummi beim Zurückfedern ab?"),
      eff(D.mehr, " Höhenenergie hat er am Start", "Je höher ein Körper liegt, desto mehr Höhenenergie hat er.", "Wovon hängt die Energie des ruhenden Flummis oben ab?"),
    ] },
  trampolin: { id: "trampolin", title: "Das Trampolin", ctx: "Station Trampolin", revealsChain: false, setup: "Eine Springerin springt aus verschiedenen Höhen auf das Trampolin.", visual: () => scene("trampolin", "4", { stops: true }), cause: ["Je ", ["tiefer", "weniger tief"], " die Springerin ins Sprungtuch sinkt,"],
    effects: [
      eff(D.staerker, " ist das Tuch gedehnt", "Tiefer heißt: Das Tuch wird stärker nach unten gedehnt.", "Wie verändert sich das Tuch, wenn die Springerin tiefer sinkt?"),
      eff(D.mehr, " Spannenergie steckt im Tuch", "Ein stärker gedehntes Tuch hat mehr Spannenergie.", "Was steckt in einem Tuch, das stark gedehnt ist?"),
      eff(D.hoeher, " fliegt sie danach", "Aus mehr Spannenergie wird mehr Bewegungsenergie. Sie fliegt höher.", "Was gibt das gedehnte Tuch beim Zurückfedern ab?"),
    ] },
  katapult: { id: "katapult", title: "Das Federkatapult", ctx: "Station Federkatapult", revealsChain: false, setup: "Du spannst die Feder eines kleinen Katapults und lässt eine Kugel los.", cause: ["Je ", ["stärker", "schwächer"], " du die Feder spannst,"],
    effects: [
      eff(D.mehr, " Spannenergie steckt in ihr", "Je stärker eine Feder verformt ist, desto mehr Spannenergie steckt in ihr.", "Was steckt in einer Feder, die stark gedehnt ist?"),
      eff(D.schneller, " fliegt die Kugel los", "Aus mehr Spannenergie wird mehr Bewegungsenergie.", "Was gibt die Feder beim Loslassen an die Kugel ab?"),
      eff(D.weiter, " fliegt die Kugel", "Mit mehr Bewegungsenergie fliegt die Kugel weiter.", "Welche Kugel fliegt weiter: die schnellere oder die langsamere?"),
    ] },
  stausee: { id: "stausee", title: "Der Stausee", ctx: "Station Stausee", revealsChain: false, setup: "Ein hoch gelegener Stausee ist mit Wasser gefüllt.", cause: ["Je ", ["mehr", "weniger"], " Wasser im Stausee liegt,"],
    effects: [
      eff(D.mehr, " Höhenenergie ist dort gespeichert", "Mehr Wasser liegt hoch und hat zusammen mehr Höhenenergie.", "Was hat Wasser, das hoch liegt?"),
      eff(D.mehr, " elektrische Energie lässt sich später daraus gewinnen", "Das Wasser treibt später Wasserrad und Generator an. Mehr gespeicherte Energie liefert mehr Strom.", "Was passiert mit dem Wasser, wenn der Stausee später geöffnet wird?"),
    ] },
  pendel: { id: "pendel", title: "Das Pendel", ctx: "Station Pendel", revealsChain: false, setup: "Eine Pendelkugel wird unterschiedlich weit zur Seite gezogen und losgelassen.", visual: () => scene("pendel", "A", { stops: true }), cause: ["Je ", ["weiter", "weniger weit"], " die Pendelkugel zur Seite gezogen wird,"],
    effects: [
      eff(D.mehr, " Höhenenergie hat sie ganz außen", "Weiter außen liegt die Kugel höher. Dort hat sie mehr Höhenenergie.", "Wie hoch liegt die Kugel, wenn sie weiter außen ist?"),
      eff(D.schneller, " ist sie ganz unten", "Aus mehr Höhenenergie wird mehr Bewegungsenergie.", "Aus Höhenenergie wird beim Schwingen Bewegungsenergie."),
      eff(D.hoeher, " schwingt sie auf der anderen Seite", "Mit mehr Bewegungsenergie unten schwingt sie wieder höher.", "Was passiert mit der Bewegungsenergie, wenn die Kugel wieder aufsteigt?"),
    ] },
};

/** nur Stufe 2: zwei Wirkungen, die nicht aus einer einzelnen Richtung folgen; das gleiche Tempo ist Beobachtung aus dem Versuch, nicht Frage */
function sameSpeedTask(rng: Rng): Gen {
  const st = STATIONS.ball2;
  const energy = O("mehr", ["weniger", "Beide sind gleich schnell, aber die schwere Kugel hat mehr Masse. Hat sie dann weniger Bewegungsenergie?"], ["gleich viel", "Das Tempo ist gleich, aber nicht die Masse. Bewegungsenergie hängt auch von der Masse ab."]);
  const push = O("weiter", ["weniger weit", "Die schwere Kugel hat mehr Bewegungsenergie. Schiebt sie den Klotz dann weniger weit?"], ["genauso weit", "Wer mehr Bewegungsenergie hat, kann den Klotz weiter schieben."]);
  const observed = "Im Versuch siehst du: Unten sind beide Kugeln gleich schnell.";
  const sentence = "Die schwere Kugel hat unten mehr Bewegungsenergie als die leichte und schiebt den Klotz weiter.";
  return {
    context: st.ctx,
    intro: [text(`Station: ${st.title}. ${st.setup}`), st.visual!()],
    steps: [step("Ergänze die Aussage. Wähle in jeder Lücke aus der Liste.", [text(observed), text("Die schwere Kugel hat unten ", selectAlt(rng, energy), " Bewegungsenergie als die leichte und schiebt den Klotz ", selectAlt(rng, push), ".")],
      "Beide sind unten gleich schnell. Wovon hängt Bewegungsenergie außer dem Tempo noch ab?", sentence, {
      worked: [line("Die Aussage", sentence), line("Warum?", "Bewegungsenergie hängt vom Tempo und von der Masse ab. Beide Kugeln sind unten gleich schnell, aber die schwere hat mehr Masse und deshalb mehr Bewegungsenergie. Damit schiebt sie den Klotz weiter.", [st.visual!()])],
    })],
  };
}

/** Stufe 3: eine Energieart ist die Lücke; zu jeder Lücke gibt es gezielte Hinweise für die typischen falschen Energiearten (sonst: was gemeint ist) */
interface F { f: EnergyForm; h?: Partial<Record<EnergyForm, string>>; /** „Gesucht ist die Energieart …“ */ g: string }
const F = (f: EnergyForm, g: string, h?: Partial<Record<EnergyForm, string>>): F => ({ f, g, h });
/** Stufe 3, zweiter Schritt: Je-desto-Aussage zur Situation; wheres[i] gehört zur i-ten Lücke (null = nicht fragen) */
interface Jd { cause: string; wheres: (string | null)[] }
interface Frame3 { /** Begründung der Je-desto-Aussage zu jeder Lücke (Schritt 2), in der Reihenfolge von jd.wheres */ why2?: (string | null)[]; st: string; parts: (string | F)[]; expl: string; hint: string; jd: Jd; /** nicht anbieten (z. B. Schall, wenn die Szene nichts Hörbares zeigt) */ skip?: EnergyForm[] }

const FRAMES3: Frame3[] = [
  { st: "ball", hint: "Oben ruht der Ball, unten ist er schnell.",
    parts: ["Je höher der Ball startet, desto mehr ", F("hoehe", "des ruhenden Balls oben", { bewegung: "Oben ruht der Ball noch. Wovon hängt seine Energie dort ab?" }), " hat er oben und desto mehr ", F("bewegung", "des Balls unten", { hoehe: "Unten liegt der Ball tief. Jetzt ist er schnell.", thermisch: "Der Ball ist unten schnell, nicht heiß. Warm wird es nur ein wenig." }), " hat er unten."],
    expl: "Oben hat der Ball Höhenenergie, unten Bewegungsenergie. Je höher der Start, desto mehr von beidem.",
    jd: { cause: "Je höher der Ball startet,", wheres: [" hat er oben", " hat er unten"] }, why2: ["Je höher der Ball startet, desto höher liegt er oben. Je höher ein Körper liegt, desto mehr Höhenenergie hat er.", "Aus der Höhenenergie wird beim Rollen Bewegungsenergie. Mit mehr Höhenenergie oben hat der Ball unten mehr Bewegungsenergie."] },
  { st: "ball", hint: "Der Klotz rutscht und wird langsamer. Wo bleibt seine Bewegung?",
    parts: ["Oben hat der Ball ", F("hoehe", "des ruhenden Balls oben", { bewegung: "Oben ruht der Ball noch. Seine Energie steckt in seiner Höhe." }), ", unten ", F("bewegung", "des Balls unten", { hoehe: "Unten liegt der Ball tief. Jetzt ist er schnell." }), ". Der Klotz rutscht und bleibt stehen: Seine Bewegungsenergie steckt danach als ", F("thermisch", "von Klotz und Boden nach dem Stehenbleiben", { bewegung: "Diese Energieart hatte der Klotz vorher. Gesucht ist, was nach dem Stehenbleiben in Klotz und Boden steckt." }), " in Klotz und Boden."],
    expl: "Der Ball wandelt Höhenenergie in Bewegungsenergie um. Der Klotz bleibt stehen: Seine Bewegungsenergie steckt dann als thermische Energie in Klotz und Boden.",
    jd: { cause: "Je höher der Ball startet,", wheres: [" hat er oben", " hat er unten", " steckt danach in Klotz und Boden"] }, why2: ["Je höher der Ball startet, desto höher liegt er oben. Je höher ein Körper liegt, desto mehr Höhenenergie hat er.", "Aus der Höhenenergie wird beim Rollen Bewegungsenergie. Mit mehr Höhenenergie oben hat der Ball unten mehr Bewegungsenergie.", "Je mehr Bewegungsenergie der Klotz hatte, desto mehr thermische Energie steckt danach in Klotz und Boden."] },
  { st: "feder", hint: "Woran erkennst du, dass in der Feder Energie steckt?",
    parts: ["Wird die Feder stärker gedehnt, steckt mehr ", F("spann", "einer gedehnten Feder", { hoehe: "Die Feder liegt nicht höher. Ihre Energie steckt in der Verformung.", bewegung: "Die gedehnte Feder bewegt sich noch nicht. Ihre Energie steckt in der Verformung." }), " in ihr. Lässt man sie los, wird daraus ", F("bewegung", "der losgelassenen Feder", { spann: "Diese Energieart hatte die Feder vorher. Gesucht ist, was nach dem Loslassen kommt." }), "."],
    expl: "Eine gedehnte Feder hat Spannenergie. Beim Loslassen wird sie zu Bewegungsenergie.",
    jd: { cause: "Je stärker die Feder gedehnt wird,", wheres: [" steckt in ihr", " hat sie nach dem Loslassen"] }, why2: ["Je stärker die Feder gedehnt wird, desto mehr Spannenergie steckt in ihr.", "Aus mehr Spannenergie wird beim Loslassen mehr Bewegungsenergie."] },
  { st: "ballon", hint: "Wodurch steckt Energie im Ballon? Was gibt er beim Losfahren ab?",
    parts: ["Der aufgeblasene Ballon ist ein Energiespeicher. Er speichert ", F("spann", "des aufgeblasenen Ballons", { bewegung: "Solange das Fahrzeug steht, bewegt sich nichts. Die Energie steckt im gedehnten Gummi.", elektrisch: "Der Ballon hängt an keinem Kabel. Die Energie steckt im gedehnten Gummi." }), ". Beim Losfahren wird daraus ", F("bewegung", "des fahrenden Fahrzeugs", { spann: "Diese Energieart speichert der Ballon vorher. Gesucht ist, was beim Losfahren da ist." }), "."],
    expl: "Der Ballon speichert Spannenergie. Beim Losfahren wird sie zu Bewegungsenergie des Fahrzeugs.",
    jd: { cause: "Je mehr Luft im Ballon ist,", wheres: [" steckt in ihm", " hat das Fahrzeug beim Losfahren"] }, why2: ["Mehr Luft dehnt die Gummihaut stärker. Darum steckt mehr Spannenergie im Ballon.", "Aus mehr Spannenergie wird beim Losfahren mehr Bewegungsenergie."] },
  { st: "skate", hint: "Was wird an Bahn, Rollen und Luft ein wenig anders?", skip: ["schall"],
    parts: ["Läuft die Szene „wie in echt“, wird die ", F("bewegung", "der Skaterin, die langsamer wird", { thermisch: "Thermische Energie wird größer, nicht kleiner. Was wird kleiner, weil die Skaterin langsamer wird?", hoehe: "Gesucht ist die Energie, die kleiner wird, weil die Skaterin langsamer wird." }), " der Skaterin kleiner. Dafür wird die ", F("thermisch", "von Bahn, Rollen und Luft", { bewegung: "Diese Energieart wird kleiner. Gesucht ist die Energie, die dafür größer wird." }), " in der Umgebung größer."],
    expl: "Auf der Bahn wird Bewegungsenergie in thermische Energie umgewandelt. Die Summe bleibt gleich.",
    jd: { cause: "Je rauer die Bahn ist,", wheres: [null, " steckt danach in der Umgebung"] }, why2: [null, "Auf einer raueren Bahn wird mehr Bewegungsenergie zu thermischer Energie. Darum steckt danach mehr thermische Energie in der Umgebung."] },
  { st: "alurohr", hint: "Der Magnet fällt, wird aber nicht immer schneller. Wohin geht die Energie?", skip: ["schall"],
    parts: ["Beim Fallen im Alurohr wird die ", F("hoehe", "des fallenden Magneten", { bewegung: "Der Magnet bleibt im Rohr etwa gleich schnell. Was ändert sich beim Fallen sonst noch an ihm?" }), " des Magneten kleiner. Er wird dabei nicht schneller: Die Energie steckt danach als ", F("thermisch", "der Umgebung nach dem Fallen", { bewegung: "Der Magnet wird im Alurohr nicht schneller. Seine Energie wird zu etwas anderem.", elektrisch: "In einem Kabel fließt hier nichts. Wo wird es ein wenig wärmer?" }), " in der Umgebung."],
    expl: "Der Magnet wird im Alurohr nicht schneller. Seine Höhenenergie wird zu thermischer Energie, das Rohr wird ein klein wenig wärmer.",
    jd: { cause: "Je länger der Weg des Magneten im Alurohr ist,", wheres: [" gibt der Magnet ab", " steckt danach in der Umgebung"] }, why2: ["Auf dem längeren Weg fällt der Magnet tiefer. Darum gibt er mehr Höhenenergie ab.", "Die abgegebene Höhenenergie wird zu thermischer Energie. Darum steckt danach mehr thermische Energie in der Umgebung."] },
  { st: "solar", hint: "Was kommt von der Lampe, was fließt durch das Kabel?",
    parts: ["Die Solarzelle nimmt ", F("strahlung", "des Lampenlichts", { elektrisch: "Die Solarzelle gibt etwas an die LED ab. Was kommt aber von der Lampe bei ihr an?", thermisch: "Die Lampe wird auch warm, aber die Solarzelle braucht Licht." }), " auf und gibt ", F("elektrisch", "des Stroms im Kabel zur LED", { strahlung: "Das kommt von der Lampe bei der Solarzelle an. Was fließt durch das Kabel zur LED?", chemisch: "Eine Solarzelle ist keine Batterie. Was fließt durch das Kabel?", thermisch: "Ein wenig thermische Energie geht an die Umgebung. Was soll die LED zum Leuchten bekommen?" }), " an die LED ab."],
    expl: "Die Solarzelle wandelt Strahlungsenergie in elektrische Energie um. Die LED macht daraus wieder Strahlungsenergie.",
    jd: { cause: "Je heller die Lampe die Solarzelle beleuchtet,", wheres: [" trifft auf die Solarzelle", " gibt die Solarzelle ab"] }, why2: ["Eine hellere Lampe sendet mehr Strahlungsenergie aus. Darum trifft mehr davon auf die Solarzelle.", "Die Solarzelle wandelt um, was sie bekommt. Mit mehr Strahlungsenergie gibt sie mehr elektrische Energie ab."] },
  { st: "rakete", hint: "Der Gasdruck in der Dose wirkt wie ein gespannter Ballon.",
    parts: ["In der Brausetablette steckt ", F("chemisch", "der Brausetablette", { elektrisch: "In der Dose gibt es kein Kabel. Was steckt in der Brausetablette?", thermisch: "Heiß wird die Dose kaum. Was steckt in der Brausetablette?" }), ". Sie löst sich auf, und der Gasdruck in der Dose speichert ", F("spann", "des Gasdrucks in der Dose", { bewegung: "Solange die Dose zu ist, bewegt sich nichts. Der Druck wirkt wie ein gespannter Ballon.", chemisch: "Diese Energieart steckt vorher in der Tablette. Gesucht ist die Energie des Gasdrucks." }), ". Dann schießt die Rakete los und hat ", F("bewegung", "der losfliegenden Rakete", { spann: "Diese Energieart hatte der Gasdruck vorher. Gesucht ist, was die Rakete beim Losschießen hat." }), "."],
    expl: "Aus chemischer Energie wird Gasdruck mit Spannenergie. Beim Losschießen wird daraus Bewegungsenergie.",
    jd: { cause: "Je mehr Gas in der Dose entsteht,", wheres: [null, " steckt im Gasdruck", " hat die Rakete beim Losschießen"] }, why2: [null, "Mehr Gas drückt stärker. Darum steckt mehr Spannenergie im Gasdruck.", "Aus mehr Spannenergie im Gasdruck wird beim Losschießen mehr Bewegungsenergie."] },
  { st: "stausee", hint: "Das Wasser im See ruht. Was hat es trotzdem?",
    parts: ["Ein Stausee liegt hoch über dem Tal. Das Wasser speichert ", F("hoehe", "des ruhenden Wassers im See", { bewegung: "Ruhendes Wasser bewegt sich nicht. Wovon hängt seine Energie ab, wenn es hoch liegt?", chemisch: "Wasser ist kein Brennstoff. Warum hat das ruhende Wasser Energie?" }), ". Fließt es durch ein Rohr ins Tal, wird daraus ", F("bewegung", "des strömenden Wassers", { hoehe: "Diese Energieart hatte das Wasser vorher im See. Gesucht ist, was es beim Strömen hat." }), "."],
    expl: "Der Stausee ist ein Energiespeicher: Das Wasser speichert Höhenenergie. Beim Strömen wird sie zu Bewegungsenergie.",
    jd: { cause: "Je mehr Wasser im Stausee liegt,", wheres: [" ist dort gespeichert", " hat das Wasser unten im Tal"] }, why2: ["Mehr Wasser liegt hoch. Zusammen hat es mehr Höhenenergie.", "Aus mehr Höhenenergie wird beim Strömen mehr Bewegungsenergie."] },
  { st: "trampolin", hint: "Am tiefsten Punkt ruht die Springerin einen Moment. Was ist dann gedehnt?",
    parts: ["Am tiefsten Punkt ist das Sprungtuch gedehnt: Dort steckt ", F("spann", "des gedehnten Sprungtuchs", { bewegung: "Am tiefsten Punkt ruht die Springerin kurz. Ihre Energie steckt im gedehnten Tuch.", hoehe: "Am tiefsten Punkt liegt die Springerin tief. Die Energie steckt im gedehnten Tuch." }), ". Beim Abheben wird daraus ", F("bewegung", "der abhebenden Springerin", { spann: "Diese Energieart steckt vorher im Tuch. Gesucht ist, was die Springerin beim Abheben hat." }), ", weiter oben ", F("hoehe", "der Springerin ganz oben", { bewegung: "Ganz oben ruht die Springerin einen Moment. Ihre Energie hängt dort von ihrer Höhe ab." }), "."],
    expl: "Im gedehnten Tuch steckt Spannenergie. Beim Abheben wird daraus Bewegungsenergie, weiter oben Höhenenergie.",
    jd: { cause: "Je tiefer die Springerin ins Sprungtuch sinkt,", wheres: [" steckt im Tuch", " hat sie beim Abheben", " hat sie ganz oben"] }, why2: ["Wer tiefer sinkt, dehnt das Tuch stärker. In einem stärker gedehnten Tuch steckt mehr Spannenergie.", "Aus der Spannenergie im Tuch wird beim Abheben Bewegungsenergie. Mehr Spannenergie ergibt mehr Bewegungsenergie.", "Beim Aufsteigen wird die Bewegungsenergie zu Höhenenergie. Wer mit mehr Bewegungsenergie abhebt, steigt höher und hat ganz oben mehr Höhenenergie."] },
  { st: "pendel", hint: "Ganz außen ruht die Kugel kurz. Unten ist sie am schnellsten.",
    parts: ["Ganz außen steckt die Energie der Pendelkugel in ihrer ", F("hoehe", "der ganz außen ruhenden Kugel", { bewegung: "Ganz außen ruht die Kugel kurz. Wovon hängt ihre Energie dort ab?" }), ". Beim Durchschwingen unten hat sie ", F("bewegung", "der unten schnellen Kugel", { hoehe: "Unten liegt die Kugel am tiefsten. Jetzt ist sie am schnellsten." }), "."],
    expl: "Ganz außen hat die Kugel Höhenenergie, unten Bewegungsenergie. Weiter außen ist von beidem mehr im Spiel.",
    jd: { cause: "Je weiter die Pendelkugel zur Seite gezogen wird,", wheres: [" hat sie ganz außen", " hat sie ganz unten"] }, why2: ["Weiter außen liegt die Kugel höher. Darum hat sie dort mehr Höhenenergie.", "Aus mehr Höhenenergie ganz außen wird unten mehr Bewegungsenergie."] },
  { st: "katapult", hint: "Die gespannte Feder ruht noch. Nach dem Loslassen fliegt die Kugel.",
    parts: ["In der gespannten Feder steckt ", F("spann", "der gespannten Feder", { bewegung: "Die gespannte Feder ruht noch. Ihre Energie steckt in der Verformung." }), ". Nach dem Loslassen hat die Kugel ", F("bewegung", "der losfliegenden Kugel", { spann: "Diese Energieart steckte vorher in der Feder. Gesucht ist, was die Kugel nach dem Loslassen hat." }), ", beim Aufsteigen wird daraus ", F("hoehe", "der aufsteigenden Kugel", { spann: "Die Feder ist längst entspannt. Gesucht ist, was die Kugel mit der Höhe bekommt." }), "."],
    expl: "Aus Spannenergie wird Bewegungsenergie, beim Aufsteigen wird daraus Höhenenergie.",
    jd: { cause: "Je stärker du die Feder spannst,", wheres: [" steckt in der Feder", " hat die Kugel nach dem Loslassen", " hat die Kugel ganz oben"] }, why2: ["Je stärker du die Feder spannst, desto mehr Spannenergie steckt in ihr.", "Aus mehr Spannenergie wird nach dem Loslassen mehr Bewegungsenergie.", "Beim Aufsteigen wird die Bewegungsenergie zu Höhenenergie. Mit mehr Bewegungsenergie steigt die Kugel höher."] },
];

function selectAlt(rng: Rng, a: Alt): SelectGap {
  return selectOf(rng, [
    { label: a.r, ok: true },
    ...a.w.map(([label, message], i): Opt => ({ label, ok: false, wrong: { tag: i === 0 ? "andere Richtung" : "keine Änderung", message } })),
  ]);
}

/** Stationen mit fertigem Bild (public/bilder/<Kennung>.webp); weitere Stationen zeigen nur die Szene oder das Diagramm */
const STATION_IMAGES = new Set(["ball", "ball2", "federmasse", "ballon", "feder", "katapult", "alurohr", "solar", "stausee"]);

function stationIntro(st: Station, visual: boolean): Content[] {
  return [
    ...(STATION_IMAGES.has(st.id) ? [{ t: "image", src: `/bilder/${st.id}.webp`, alt: `Station: ${st.title}`, side: true, keyAs: [] } as unknown as Content] : []),
    text(`Station: ${st.title}.${st.setup ? ` ${st.setup}` : ""}`),
    ...(visual && st.visual ? [st.visual()] : []),
  ];
}

const JD_RICHTUNG = "Schau auf das Wort am Satzanfang: Je mehr, desto mehr, und je weniger, desto weniger. Passen beide Wörter zusammen?";
/** Wirkung mit einer Energieart: die Frage geht an die Energie, nicht an das Wort */
const JD_RICHTUNG_ENERGIE = "Was passiert im ersten Teil des Satzes: mehr oder weniger? Und was folgt daraus für die Energie: mehr oder weniger?";

/**
 * Je-desto in beide Richtungen: Der Satzanfang ist eine Lücke („Je höher …“ oder „Je niedriger …“), die Wörter nach „desto“ müssen
 * dazu passen. Jede stimmige Fassung ist richtig, die gemischte („Je höher …, desto weniger …“) nicht.
 */
function frameTask12(rng: Rng, level: 1 | 2): Gen {
  const st = pick(rng, Object.values(STATIONS));
  const k = level === 1 ? 1 : 2;
  let effs = sample(rng, st.effects, k);
  // Stufe 2: mindestens eine Wirkung nennt eine Energieart (sonst bleibt der Satz ohne Fachwort)
  if (level === 2 && !effs.some((e) => /nergie/.test(e.after))) {
    const mitEnergie = st.effects.filter((e) => /nergie/.test(e.after));
    if (mitEnergie.length) effs = [effs[0], pick(rng, mitEnergie)];
  }
  const flip = rng() < 0.5;
  /** Lücke mit den zwei Richtungswörtern; beide Richtungen zählen, wenn sie zum Satzanfang passen */
  const dirGap = (dir: Dir, follows?: SelectGap["follows"]): SelectGap => {
    const options = flip ? [dir[1], dir[0]] : [dir[0], dir[1]];
    return { gap: "select", options, answer: options.indexOf(dir[0]), accept: [options.indexOf(dir[1])], ...(follows ? { follows } : {}) };
  };
  const [pre, causeDir, post] = st.cause;
  const parts: Inline[] = [pre, dirGap(causeDir), post];
  const sentence = (pos: boolean) => `${pre}${pos ? causeDir[0] : causeDir[1]}${post}` + effs.map((e, i) => ` ${i === 0 ? "desto" : "und desto"} ${pos ? e.dir[0] : e.dir[1]}${e.after}`).join("") + ".";
  effs.forEach((e, i) => {
    parts.push(` ${i === 0 ? "desto" : "und desto"} `, dirGap(e.dir, { gap: 0, message: e.rich ?? (/nergie/.test(e.after) ? JD_RICHTUNG_ENERGIE : JD_RICHTUNG), tag: "Richtung passt nicht", code: "jd.richtung" }), `${e.after}${i === effs.length - 1 ? "." : ""}`);
  });
  return {
    context: st.ctx,
    intro: stationIntro(st, true),
    steps: [step("Ergänze die Je-desto-Aussage. Wähle in jeder Lücke aus der Liste. Es gibt mehr als eine richtige Aussage: Die Wörter müssen zusammenpassen.", [text(...parts)], effs.map((e) => e.hint).join(" "), sentence(true), {
      worked: [
        line("Die Aussage", sentence(true)),
        line("Auch richtig", `${sentence(false)} Je-desto-Sätze gelten in beide Richtungen.`),
        line("Warum?", effs.map((e) => e.why).join(" "), st.visual ? [st.visual()] : undefined),
      ],
    })],
  };
}

function frameTask3(rng: Rng): Gen {
  const f = pick(rng, FRAMES3);
  const st = STATIONS[f.st];
  const forms = f.parts.filter((p): p is F => typeof p !== "string").map((p) => p.f);
  const pool = FORMS8.filter((x) => !(f.skip ?? []).includes(x));
  const parts: Inline[] = f.parts.map((p) => {
    if (typeof p === "string") return p;
    const options = formOptions(rng, p.f, 4, forms.filter((q) => q !== p.f), pool);
    return selectOf(rng, options.map((x): Opt => ({
      label: E(x), ok: x === p.f,
      wrong: x === p.f ? undefined : { tag: "passt hier nicht", message: p.h?.[x] ?? `${DESC[x]} Gesucht ist die Energieart ${p.g}.` },
    })));
  });
  const sentence = f.parts.map((p) => (typeof p === "string" ? p : E(p.f))).join("");
  // zweiter Schritt: Je-desto-Aussage zu einer der Lücken (richtige Energieart, richtige Richtung)
  const fs = f.parts.filter((p): p is F => typeof p !== "string");
  const idx = f.jd.wheres.map((w, i) => (w === null ? -1 : i)).filter((i) => i >= 0);
  const i = pick(rng, idx);
  const target = fs[i], where = f.jd.wheres[i]!;
  const wrongForm = (shuffled(rng, Object.keys(target.h ?? {}) as EnergyForm[]).find((x) => x !== target.f && !(f.skip ?? []).includes(x))) ?? pick(rng, pool.filter((x) => x !== target.f));
  const stmt = (more: string, form: EnergyForm) => `${f.jd.cause} desto ${more} ${E(form)}${where}.`;
  const right = stmt("mehr", target.f);
  return {
    context: st.ctx,
    intro: stationIntro(st, !st.revealsChain),
    steps: [
      step("Ergänze die Aussage mit den richtigen Fachwörtern. Wähle in jeder Lücke aus der Liste.", [text(...parts)], f.hint, sentence, {
        worked: [line("Die Aussage", sentence), line("Warum?", f.expl, st.visual ? [st.visual()] : undefined)],
      }),
      step("Welche Je-desto-Aussage zur Situation stimmt? Tippe sie an.", [choiceOf(rng, [
        { label: right, ok: true },
        { label: stmt("weniger", target.f), ok: false, wrong: { tag: "Richtung passt nicht", message: "Lies den Satz noch einmal. Passt „weniger“ zu dem, was im ersten Teil des Satzes passiert?" } },
        { label: stmt("mehr", wrongForm), ok: false, wrong: { tag: "andere Energieart", message: target.h?.[wrongForm] ?? `${DESC[wrongForm]} Gesucht ist die Energieart ${target.g}.` } },
      ])], "Prüfe zwei Dinge: Stimmt die Energieart? Wird im Satz das Richtige mehr oder weniger?", right, {
        worked: [line("Die Aussage", right), line("Warum?", f.why2?.[i] ?? f.expl)],
      }),
    ],
  };
}

const jeDesto: BlockDef = {
  id: "je-desto",
  levels: [1, 2, 3],
  generate: (level, rng) => {
    burn(rng, "jedesto");
    if (level === 3) return frameTask3(rng);
    if (level === 2 && rng() < 0.12) return sameSpeedTask(rng);
    // Stufe 1: ein Teil der Aufgaben vergleicht zwei Bilder (Höhe, Dehnung, Masse) und fragt danach den Je-desto-Satz ab
    if (level === 1 && rng() < 0.4) return bildvergleichTask(rng);
    return frameTask12(rng, level);
  },
};

export const energie1Blocks: BlockDef[] = [erkennen, jeDesto];
