// Kapitel „Energie“ (Physik, Klasse 7), Abschnitt 4 „Energie an die Umgebung“: abknickende Pfeile, thermische Energie oder Schall
// erwünscht bzw. an die Umgebung, „Wo ist die Energie am Ende?“.
// Grundlage: docs/physik/MATERIAL-ENERGIE-7.md 3.5 und 3.6, Konzept docs/physik/AUFGABEN-ENERGIE-7.md. Jede Aufgabe zeigt
// etwas, das sich bewegt: Energiepakete im Flussdiagramm, Szenen.
// Die Geräte kommen aus der gemeinsamen Tabelle (energie-geraete.ts). Die Umgebung ist nie ein Kästchen (sie wandelt nicht um):
// „in der Umgebung“ steht im Text, im Diagramm nur die gestrichelten Pfeile.
// Haushaltsgeräte (Föhn, Staubsauger …) stehen nur hier (WAERME), nicht in der Tabelle.
import { envChoice } from "../flow";
import type { BlockDef, Content, EnergyForm, FlowBox, Level, MistakeDetail, NumberGap, Rng } from "../types";
import { bold, cap, choice, choiceFixed, flowShow, line, nm, ohneOffenenSchall, pick, pickNeu, randInt, sample, scene, schallOffen, selectFixed, selectOf, shuffled, step, text } from "./energie-45-util";
import { keyless } from "@schule/luecken/src/content/helpers";
import { GERAETE_TABELLE, SPEICHER, SPEICHER_SATZ, type GeraetDef } from "./energie-geraete";
import { burn } from "./energie-zufall";

type FlowNode = Extract<Content, { t: "flow" }>;
type FlowLink = FlowNode["chain"][number];
type Mistake = { option: EnergyForm | string; message: string } & MistakeDetail;
type NumberMistake = NonNullable<NumberGap["mistakes"]>[number];

const GT = GERAETE_TABELLE;
type GKey = keyof typeof GERAETE_TABELLE;

/** Umgebungsenergiearten eines Geräts aus der Tabelle nach der Schall-Regel (bei Generator, Dynamo, Pumpe, Wasserrad nie Schall) */
const envOfKey = (key: GKey): EnergyForm[] => ohneOffenenSchall(GT[key].name, GT[key].env);

/** „thermische Energie“ → „thermischer Energie“ (Dativ), Zusammensetzungen bleiben */
const dat = (form: EnergyForm): string => nm(form).replace(/^(\w+)e Energie$/, "$1er Energie");

// ---------------------------------------------------------------------------
// Geräte: Zeilen der Tabelle (Wandler) und Haushaltsgeräte (nur hier); outs = abgegebene Energiearten (normale Pfeile)

interface Dev {
  name: string;
  /** Zusatz unter dem Namen („(Turbine)“) – steht auch im Text, damit Diagramm und Satz übereinstimmen */
  sub?: string;
  det: "der" | "die" | "das";
  from: EnergyForm;
  outs: EnergyForm[];
  env: EnergyForm[];
  /** Verb für das Geräusch („brummt“) */
  sound?: string;
  picture?: string;
  /** Name im Satz, wenn er vom Kästchen abweicht (nur der Zusatz fällt weg) */
  say?: string;
  /** „Es …“ – wofür das Gerät da ist (nur Haushaltsgeräte und Schall-Geräte) */
  use?: string;
  /** Energiearten, für die das Gerät keine eindeutige Aufgabe hat (nicht fragen) */
  skip?: EnergyForm[];
}

const devG = (key: GKey, extra: Partial<Dev> = {}): Dev => {
  const g: GeraetDef = GT[key];
  return {
    name: g.name, ...(g.sub ? { sub: g.sub } : {}), det: g.det, from: g.from, outs: [g.to], env: ohneOffenenSchall(g.name, g.env),
    ...(g.sound ? { sound: g.sound } : {}), ...(g.picture !== undefined ? { picture: g.picture } : {}), ...(key === "auto" ? { say: "Auto" } : {}), ...extra,
  };
};
/** „Wasserrad (Turbine)“, „Auto (fährt bergauf)“ – wie im Kästchen */
const label = (d: { name: string; sub?: string; say?: string }) => d.say ?? (d.sub ? `${d.name} ${d.sub}` : d.name);
const boxOfD = (d: Dev, env?: FlowBox["env"]): FlowBox => ({
  name: d.name, ...(d.sub ? { sub: d.sub } : {}), ...(d.picture !== undefined ? { picture: d.picture } : {}), ...(env !== undefined ? { env } : {}),
});
const boxOfG = (key: GKey, env?: FlowBox["env"]): FlowBox => boxOfD(devG(key), env);
const outArrow = (d: Dev): FlowLink => (d.outs.length === 1 ? d.outs[0] : [...d.outs]) as FlowLink;
const outText = (d: Dev) => d.outs.map((form) => nm(form)).join(" und ");

const pron = (det: "der" | "die" | "das") => (det === "die" ? "sie" : det === "der" ? "er" : "es");
/** „beim Toaster“, „bei der Glühlampe“ */
const bei = (d: { det: "der" | "die" | "das"; name: string; sub?: string; say?: string }) => `${d.det === "die" ? "bei der" : "beim"} ${label(d)}`;
const Bei = (d: { det: "der" | "die" | "das"; name: string; sub?: string; say?: string }) => cap(bei(d));

/** „Der Ventilator wird warm und rauscht.“ – was an die Umgebung geht, in einem Satz */
function envSentence(d: Dev): string {
  const warm = d.env.includes("thermisch"), noisy = d.env.includes("schall");
  const who = `${cap(d.det)} ${label(d)}`;
  const goal = d.outs.includes("schall") ? " Die Schallenergie ist hier das Ziel: Sie steht auf dem normalen Pfeil."
    : d.outs.includes("thermisch") ? " Die thermische Energie ist hier das Ziel: Sie steht auf dem normalen Pfeil." : "";
  if (warm && noisy) return `${who} wird warm (thermische Energie) und ${d.sound ?? "macht Geräusche"} (Schallenergie). Beides geht an die Umgebung.`;
  if (warm) return `${who} wird warm: thermische Energie geht an die Umgebung.${goal}`;
  if (noisy) return `${who} ${d.sound ?? "macht Geräusche"} (Schallenergie). Das geht an die Umgebung.${goal}`;
  return `${who} gibt hier nichts an die Umgebung ab.${goal}`;
}

/** Lösungsweg-Zeile eines Geräts: Eingang, Ausgang, Umgebung */
const deviceLine = (d: Dev) => line(d.name, `${cap(d.det)} ${label(d)} nimmt ${nm(d.from)} auf und gibt ${outText(d)} ab. ${envSentence(d)}`);

// ---------------------------------------------------------------------------
// Ketten aus Geräten und Speichern. Ein Speicher in der Mitte steht zweimal („(wird geladen)“ / „(gibt ab)“), dazwischen
// die gespeicherte Energieart; am Anfang oder Ende einer Kette käme er nicht vor (diese Ketten beginnen und enden mit Geräten).

interface StoreSpec { store: keyof typeof SPEICHER; load: string; give: string; /** Energieart, die der Speicher beim Abgeben weitergibt */ out: EnergyForm }
type Part = GKey | StoreSpec;
const isStore = (part: Part): part is StoreSpec => typeof part !== "string";
const devicesOf = (parts: Part[]): GKey[] => parts.filter((part): part is GKey => !isStore(part));
const store = (key: keyof typeof SPEICHER, out: EnergyForm): StoreSpec => ({ store: key, load: "(wird geladen)", give: "(gibt ab)", out });
const partName = (part: Part) => (isStore(part) ? SPEICHER[part.store].name : GT[part].name);

/** Passt die Kette zusammen: Ausgang eines Teils = Eingang des nächsten; sie beginnt und endet mit einem Gerät */
function partsFit(parts: Part[]): boolean {
  let current: EnergyForm | null = null;
  return parts.every((part, i) => {
    if (isStore(part)) { current = part.out; return i > 0 && i < parts.length - 1; }
    if (i > 0 && GT[part].from !== current) return false;
    current = GT[part].to;
    return true;
  });
}

/** Diagramm einer Kette; envOf liefert je Gerät die Umgebungspfeile (feste Liste oder Lücke), Speicher haben keine */
function partsChain(parts: Part[], envOf: (key: GKey) => FlowBox["env"]): FlowNode["chain"] {
  const chain: FlowNode["chain"] = [GT[parts[0] as GKey].from];
  for (const part of parts) {
    if (isStore(part)) {
      const s: { name: string; stored: EnergyForm; picture?: string } = SPEICHER[part.store];
      const box = (sub: string): FlowBox => ({ name: s.name, sub, storage: true, ...(s.picture !== undefined ? { picture: s.picture } : {}) });
      chain.push(box(part.load), s.stored, box(part.give), part.out);
    } else chain.push(boxOfG(part, envOf(part)), GT[part].to);
  }
  return chain;
}

/** Lösungsweg-Zeilen zu einer Kette: je Teil eine Zeile, am Ende das fertige Diagramm */
function partsWorked(parts: Part[], chain: FlowNode["chain"]) {
  const lines = parts.map((part) => {
    if (isStore(part)) {
      const s = SPEICHER[part.store];
      return line(s.name, `${SPEICHER_SATZ} Im Diagramm steht der Speicher zweimal: ${part.load} und ${part.give}. Auf dem Pfeil dazwischen steht die gespeicherte Energieart: ${nm(s.stored)}. Für den Speicher zeichnen wir hier keinen gestrichelten Pfeil.`);
    }
    return deviceLine(devG(part));
  });
  lines.push(line("Gestrichelte Pfeile", "Was an die Umgebung geht, zeichnen wir als gestrichelten Pfeil, der nach unten abknickt. Sieh zu, wie die Energiepakete abzweigen.", [flowShow(chain)]));
  return lines;
}

// ===========================================================================
// 10. abknickende-pfeile – Energie an die Umgebung

/** Hinweise zu den Optionen einer Umgebungs-Auswahl (genaue Menge): falsch Mitgewähltes und Vergessenes */
function envMistakes(d: Dev, options: EnergyForm[]): Mistake[] {
  const out: Mistake[] = [];
  const who = `${cap(d.det)} ${label(d)}`;
  const GOAL_CODE: Partial<Record<EnergyForm, string>> = { schall: "umgebung.schall-zu-viel", strahlung: "umgebung.strahlung", bewegung: "umgebung.bewegung", thermisch: "umgebung.ziel-thermisch" };
  for (const form of options) {
    const right = d.env.includes(form);
    if (right && form === "thermisch") out.push({ option: form, message: `Es fehlt noch eine Energieart. ${who} arbeitet: Was spürst du, wenn du die Hand daran hältst?`, tag: "thermisch vergessen", why: "Fast jeder Energiewandler gibt einen Teil der Energie als thermische Energie an die Umgebung ab: Er wird warm.", code: "umgebung.thermisch-fehlt" });
    else if (right && form === "schall") out.push({ option: form, message: `Es fehlt noch eine Energieart. ${who} läuft: Was nimmst du neben dem Gerät sonst noch wahr?`, tag: "Schall vergessen", why: "Manchmal geht auch Schallenergie an die Umgebung. Wer ein Geräusch hört, hört Energie, die an die Luft abgegeben wird.", code: "umgebung.schall-fehlt" });
    else if (right) continue;
    else if (form === d.from) out.push({ option: form, message: `${cap(nm(form))} nimmt ${d.det === "die" ? "die" : d.det === "der" ? "der" : "das"} ${label(d)} auf. Sie geht nicht an die Umgebung.`, tag: "Eingang als Umgebung", code: "umgebung.eingang" });
    else if (d.outs.includes(form)) out.push({ option: form, message: `${cap(nm(form))} ist hier das Ziel. Sie steht schon auf dem normalen Pfeil.`, tag: "Ziel als Umgebung", code: GOAL_CODE[form] });
    else if (form === "schall" && schallOffen(d.name)) continue;
    else if (form === "schall") out.push({ option: form, message: `${who} ist leise. Schallenergie geht hier nicht an die Umgebung.`, tag: "Schall zu viel", code: "umgebung.schall-zu-viel" });
    else if (form === "strahlung") out.push({ option: form, message: `${who} leuchtet nicht. Strahlungsenergie geht hier nicht an die Umgebung.`, tag: "Strahlung zu viel", code: "umgebung.strahlung" });
    else if (form === "elektrisch") out.push({ option: form, message: d.name === "Muskel" ? "Der Muskel gibt thermische, nicht elektrische Energie ab. Man schwitzt ja." : `Elektrische Energie wird ${d.det === "die" ? "in der" : "im"} ${label(d)} gewandelt. Sie geht nicht an die Umgebung.`, tag: d.name === "Muskel" ? "Muskel: elektrisch" : "elektrisch zu viel", why: d.name === "Muskel" ? "Im Muskel gibt es keinen Strom, der abgegeben wird. Der Körper wird warm und schwitzt: thermische Energie." : undefined, code: d.name === "Muskel" ? "umgebung.muskel-elektrisch" : "umgebung.elektrisch" });
    else if (form === "bewegung") out.push({ option: form, message: `Bewegungsenergie geht ${bei(d)} nicht an die Umgebung.`, tag: "Bewegung zu viel", code: "umgebung.bewegung" });
    else if (form === "chemisch") out.push({ option: form, message: `Chemische Energie steckt in Batterie, Holz oder Benzin. ${Bei(d)} geht sie nicht an die Umgebung.`, tag: "chemisch zu viel", code: "umgebung.chemisch" });
  }
  out.push({ option: "keine", message: `${who} gibt etwas an die Umgebung ab. Was wird warm oder klingt, wenn ${pron(d.det)} läuft?`, tag: "„keine“", code: "umgebung.keine" });
  return out;
}

const ENV_CANDIDATES: EnergyForm[] = ["thermisch", "schall", "strahlung", "elektrisch", "bewegung", "chemisch"];

/** Optionen einer Umgebungs-Auswahl: die richtigen Energiearten plus extra falsche */
function envOptions(rng: Rng, d: Dev, extra: number): EnergyForm[] {
  const wrong = ENV_CANDIDATES.filter((form) => !d.env.includes(form));
  return shuffled(rng, [...d.env, ...sample(rng, wrong, extra)]);
}

/** Schall-Regel: Bei Generator, Dynamo, Pumpe und Wasserrad darf Schallenergie gewählt werden oder nicht (beides richtig) */
const envGap = (rng: Rng, d: Dev, extra: number) => {
  const options = envOptions(rng, d, extra);
  const egal: EnergyForm[] = schallOffen(d.name) && options.includes("schall") ? ["schall"] : [];
  return envChoice(d.env, options, envMistakes(d, options), egal);
};

// ---------------------------------------------------------------------------
// Haushaltsgeräte (nur hier). Werte wie in der Geräte-Tabelle: thermische Energie ist beim Toaster usw. das Ziel;
// Gong, Glocke und Türklingel sind reine Schallziele (Spielmodell ohne Verluste, nie ein Umgebungspfeil), der Lautsprecher gibt thermische Energie an die Umgebung ab.
const WAERME: Dev[] = [
  { name: "Toaster", det: "der", from: "elektrisch", outs: ["thermisch"], env: [], use: "röstet Brot" },
  { name: "Bügeleisen", det: "das", from: "elektrisch", outs: ["thermisch"], env: [], use: "glättet Wäsche" },
  { name: "Wasserkocher", det: "der", from: "elektrisch", outs: ["thermisch"], env: [], use: "macht Wasser heiß" },
  { name: "Herdplatte", det: "die", from: "elektrisch", outs: ["thermisch"], env: [], use: "kocht das Essen" },
  { name: "Backofen", det: "der", from: "elektrisch", outs: ["thermisch"], env: [], use: "backt einen Kuchen" },
  { name: "Tauchsieder", det: "der", from: "elektrisch", outs: ["thermisch"], env: [], use: "erhitzt Wasser in der Tasse" },
  { name: "Heizlüfter", det: "der", from: "elektrisch", outs: ["thermisch"], env: ["schall"], sound: "rauscht", use: "wärmt das Zimmer" },
  { name: "Föhn", det: "der", from: "elektrisch", outs: ["thermisch", "bewegung"], env: ["schall"], sound: "rauscht", use: "trocknet die Haare" },
  { name: "Glühlampe", det: "die", from: "elektrisch", outs: ["strahlung"], env: ["thermisch"], use: "leuchtet" },
  { name: "Laptop", det: "der", from: "elektrisch", outs: ["strahlung"], env: ["thermisch"], use: "zeigt ein Bild" },
  { name: "Computer", det: "der", from: "elektrisch", outs: ["strahlung"], env: ["thermisch"], use: "zeigt ein Spiel" },
  { name: "Bohrmaschine", det: "die", from: "elektrisch", outs: ["bewegung"], env: ["thermisch", "schall"], sound: "dröhnt", use: "bohrt Löcher" },
  { name: "Kreissäge", det: "die", from: "elektrisch", outs: ["bewegung"], env: ["thermisch", "schall"], sound: "kreischt", use: "sägt Bretter" },
  { name: "Staubsauger", det: "der", from: "elektrisch", outs: ["bewegung"], env: ["thermisch", "schall"], sound: "brummt", use: "saugt Staub" },
  { name: "Mixer", det: "der", from: "elektrisch", outs: ["bewegung"], env: ["thermisch", "schall"], sound: "brummt", use: "rührt den Teig" },
  { name: "Schleifmaschine", det: "die", from: "elektrisch", outs: ["bewegung"], env: ["thermisch", "schall"], sound: "kreischt", use: "schleift Holz" },
  { name: "Ventilator", det: "der", from: "elektrisch", outs: ["bewegung"], env: ["thermisch", "schall"], sound: "rauscht", use: "bewegt die Luft" },
  { name: "Fernseher", det: "der", from: "elektrisch", outs: ["strahlung", "schall"], env: ["thermisch"], use: "zeigt einen Film", skip: ["schall"] },
  { name: "Lautsprecher", det: "der", from: "elektrisch", outs: ["schall"], env: ["thermisch"], use: "spielt Musik" },
  { name: "Radio", det: "das", from: "elektrisch", outs: ["schall"], env: ["thermisch"], use: "spielt Nachrichten" },
  { name: "Türklingel", det: "die", from: "elektrisch", outs: ["schall"], env: [], use: "meldet Besuch" },
  { name: "Glocke", det: "die", from: "bewegung", outs: ["schall"], env: [], use: "läutet zur Pause" },
  { name: "Gong", det: "der", from: "bewegung", outs: ["schall"], env: [], use: "ruft zum Essen" },
];
/**
 * Weitere Geräte, bei denen eine der beiden Energiearten (thermisch, Schall) das Ziel ist und die andere an die Umgebung geht. Sie kommen nur im
 * „neuen Gerät“ von Stufe 3 vor und streuen die Auswahl (vorher stand der Heizlüfter dort in jeder vierten bis zweiten Aufgabe).
 */
const NEU_WAERME: Dev[] = [
  { name: "Kaffeemaschine", det: "die", from: "elektrisch", outs: ["thermisch"], env: ["schall"], sound: "gurgelt", use: "brüht Kaffee" },
  { name: "Wäschetrockner", det: "der", from: "elektrisch", outs: ["thermisch"], env: ["schall"], sound: "brummt", use: "trocknet Wäsche" },
  { name: "Wecker", det: "der", from: "elektrisch", outs: ["schall"], env: ["thermisch"], use: "weckt dich" },
  { name: "Musikbox", det: "die", from: "elektrisch", outs: ["schall"], env: ["thermisch"], use: "spielt Lieder" },
];
const byName = (name: string): Dev => {
  const found = WAERME.find((w) => w.name === name);
  if (!found) throw new Error("Gerät fehlt: " + name);
  return found;
};

/** Geräte für abknickende-pfeile Stufe 1: je Gerät zwei kleine Szenen (Wasserrad und Auto mit Zusatz wie im Kästchen) */
const S1_POOL: { dev: Dev; scenes: string[] }[] = [
  { dev: devG("gluehlampe"), scenes: ["Über dem Schreibtisch brennt eine Glühlampe.", "Im Flur leuchtet eine Glühlampe."] },
  { dev: devG("muskel"), scenes: ["Beim Radfahren arbeiten die Muskeln.", "Beim Treppensteigen arbeiten die Muskeln."] },
  { dev: devG("solarzelle"), scenes: ["Auf dem Dach liegt eine Solarzelle in der Sonne.", "Ein Taschenrechner hat eine Solarzelle."] },
  { dev: devG("ventilator"), scenes: ["Im heißen Klassenzimmer läuft ein Ventilator.", "Im Sommer steht ein Ventilator im Wohnzimmer."] },
  { dev: devG("motor"), scenes: ["Ein Spielzeugauto wird von einem Elektromotor angetrieben.", "In der Modelleisenbahn treibt ein Elektromotor die Lok an."] },
  { dev: devG("automotor"), scenes: ["Das Auto fährt los, der Automotor läuft.", "Der Automotor springt an."] },
  { dev: devG("lautsprecher"), scenes: ["Im Wohnzimmer spielt ein Lautsprecher Musik.", "Der Lautsprecher am Radio spielt ein Lied."] },
  { dev: devG("wasserrad"), scenes: ["Das Wasser eines Baches dreht ein Wasserrad (Turbine).", "An der alten Mühle fällt Wasser auf ein Wasserrad (Turbine)."] },
  { dev: devG("pumpe"), scenes: ["Eine Pumpe fördert Wasser nach oben.", "Auf der Baustelle pumpt eine Pumpe Wasser hinauf."] },
  { dev: devG("windkraft"), scenes: ["Auf dem Hügel dreht sich eine Windkraftanlage.", "Am Meer steht eine große Windkraftanlage im Wind."] },
  { dev: byName("Heizlüfter"), scenes: ["Im kalten Bad läuft ein Heizlüfter.", "Ein Heizlüfter wärmt das Gartenhaus."] },
  { dev: byName("Föhn"), scenes: ["Nach dem Duschen läuft der Föhn.", "Im Bad trocknet ein Föhn die Haare."] },
  { dev: byName("Staubsauger"), scenes: ["Im Flur läuft der Staubsauger.", "Am Samstag saugt der Staubsauger das Zimmer."] },
  { dev: byName("Bohrmaschine"), scenes: ["Im Werkraum bohrt eine Bohrmaschine ein Loch.", "Papa bohrt mit der Bohrmaschine ein Loch in die Wand."] },
  { dev: byName("Laptop"), scenes: ["Du schreibst einen Text am Laptop.", "Auf dem Schreibtisch läuft ein Laptop."] },
  { dev: byName("Mixer"), scenes: ["In der Küche rührt ein Mixer den Teig.", "Zum Geburtstag mixt der Mixer eine Creme."] },
];

const FLOW_CONTEXT = (d: Dev): string => "umgebung: " + d.name;

const CHAINS2: { parts: GKey[]; stories: string[] }[] = [
  { parts: ["muskel", "generator"], stories: ["Du kurbelst an einem Handgenerator.", "Mit der Hand kurbelst du einen kleinen Generator.", "Im Werkunterricht drehst du die Kurbel eines Generators."] },
  { parts: ["automotor", "generator"], stories: ["Im Auto dreht der Automotor den Generator (die Lichtmaschine).", "Bei laufendem Motor dreht sich im Auto der Generator.", "Der Automotor läuft und treibt dabei den Generator an."] },
  { parts: ["motor", "pumpe"], stories: ["Ein Elektromotor treibt eine Gartenpumpe an, die Wasser in ein hoch liegendes Becken fördert.", "Im Brunnen treibt ein Elektromotor eine Pumpe an.", "Auf der Baustelle pumpt ein Elektromotor Wasser nach oben."] },
  { parts: ["pumpe", "wasserrad"], stories: ["Eine Pumpe fördert Wasser auf einen Hügel. Von dort fällt es auf ein Wasserrad (Turbine).", "Im Park hebt eine Pumpe Wasser nach oben. Es fließt wieder herab und dreht ein Wasserrad (Turbine).", "Am Wasserspiel schiebt eine Pumpe Wasser hinauf. Beim Herabfließen dreht es ein Wasserrad (Turbine)."] },
  { parts: ["windkraft", "motor"], stories: ["Eine Windkraftanlage liefert elektrische Energie für einen Elektromotor.", "Auf der Weide versorgt eine Windkraftanlage einen Elektromotor.", "Ein Elektromotor läuft mit der elektrischen Energie einer Windkraftanlage."] },
  { parts: ["windkraft", "lautsprecher"], stories: ["Eine Windkraftanlage versorgt einen Lautsprecher.", "Auf dem Hof spielt ein Lautsprecher mit der elektrischen Energie einer Windkraftanlage.", "Am Deich läuft ein Lautsprecher mit dem Strom einer kleinen Windkraftanlage."] },
  { parts: ["motor", "auto"], stories: ["Ein Elektromotor zieht ein Spielzeugauto einen Berg hinauf.", "Auf der Rampe fährt ein Spielzeugauto mit einem Elektromotor bergauf.", "Im Modell einer Passstraße zieht ein Elektromotor ein Auto den Berg hinauf."] },
  { parts: ["automotor", "pumpe"], stories: ["Ein Automotor treibt die Pumpe der Feuerwehr an.", "Auf dem Feuerwehrauto läuft der Motor und treibt die Pumpe an.", "Beim Löschen läuft der Automotor und betreibt die Pumpe."] },
];
const CHAINS3: { parts: Part[]; stories: string[] }[] = [
  { parts: ["automotor", "generator", store("akku", "elektrisch"), "lautsprecher"], stories: ["Im Wohnmobil treibt der Automotor einen Generator an. Der lädt einen Akku, und später spielt damit ein Lautsprecher Musik.", "Auf dem Campingplatz lädt ein Generator mit dem Automotor einen Akku. Abends spielt daraus ein Lautsprecher.", "Während der Fahrt lädt der Generator einen Akku. Am Ziel läuft damit ein Lautsprecher."] },
  { parts: ["automotor", "generator", store("akku", "elektrisch"), "led"], stories: ["Das Auto lädt beim Fahren einen Akku. Abends leuchtet damit eine LED im Zelt.", "Der Automotor treibt einen Generator an, der einen Akku lädt. Mit ihm leuchtet später eine LED."] },
  { parts: ["windkraft", store("akku", "elektrisch"), "motor", "pumpe"], stories: ["Eine Windkraftanlage lädt einen Akku. Später versorgt er einen Elektromotor, und der treibt eine Pumpe an.", "Auf der Weide lädt der Wind über eine Windkraftanlage einen Akku. Aus ihm läuft später eine Pumpe mit Elektromotor.", "Eine Windkraftanlage lädt einen Akku. Mit seiner Energie fördert eine Pumpe Wasser nach oben."] },
  { parts: ["solarzelle", store("akku", "elektrisch"), "motor", "auto"], stories: ["Eine Solarzelle lädt einen Akku. Der Akku versorgt einen Elektromotor, und mit ihm fährt ein Auto bergauf.", "Tagsüber lädt eine Solarzelle einen Akku. Abends zieht ein Elektromotor damit ein Auto einen Berg hinauf.", "Auf dem Modellberg lädt eine Solarzelle einen Akku. Er versorgt später den Elektromotor eines Autos."] },
  { parts: ["solarzelle", store("akku", "elektrisch"), "motor", "pumpe"], stories: ["Eine Solarzelle lädt einen Akku. Später versorgt er einen Elektromotor, und der treibt eine Pumpe an.", "Im Garten lädt eine Solarzelle einen Akku. Mit ihm läuft abends die Pumpe eines Teichs."] },
  { parts: ["windkraft", "motor", "pumpe"], stories: ["Eine Windkraftanlage liefert elektrische Energie für einen Elektromotor. Der betreibt eine Pumpe, die Wasser nach oben fördert.", "Auf dem Feld versorgt eine Windkraftanlage einen Elektromotor. Dieser treibt eine Pumpe an."] },
  { parts: ["motor", "pumpe", "wasserrad"], stories: ["Ein Elektromotor treibt eine Pumpe an, die Wasser nach oben fördert. Es fließt herab und dreht ein Wasserrad (Turbine).", "Im Park läuft ein Wasserspiel: Ein Elektromotor treibt eine Pumpe an, das Wasser dreht danach ein Wasserrad (Turbine).", "Eine Pumpe mit Elektromotor hebt das Wasser. Oben fällt es auf ein Wasserrad (Turbine)."] },
];

/** Ketten für den Vergleich in Stufe 3: drei Geräte ohne Speicher (nicht zu breit) */
const VERGLEICH: GKey[][] = [
  ["muskel", "generator", "lautsprecher"], ["muskel", "generator", "motor"], ["automotor", "generator", "lautsprecher"], ["windkraft", "motor", "pumpe"],
  ["windkraft", "motor", "auto"], ["solarzelle", "motor", "auto"], ["solarzelle", "motor", "pumpe"], ["motor", "pumpe", "wasserrad"],
];
for (const c of [...CHAINS2, ...CHAINS3, ...VERGLEICH.map((parts) => ({ parts }))]) if (!partsFit(c.parts)) throw new Error("Kette passt nicht zusammen: " + c.parts.map((p) => (isStore(p) ? p.store : p)).join(", "));

const listAnd = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`);

/** Gestrichelte Pfeile einer Kette (Summe der Umgebungspfeile aller Geräte) */
const envCount = (parts: Part[]) => devicesOf(parts).reduce((sum, key) => sum + envOfKey(key).length, 0);
const boxCount = (parts: Part[]) => parts.reduce((sum, part) => sum + (isStore(part) ? 2 : 1), 0);

/** Wohin geht die abgeknickte Energie? (Lückenwahl, ohne Prämisse im Satz) */
const whereGoneGap = (rng: Rng) => selectOf(rng, ["steckt in der Umgebung", "ist verschwunden", "steckt im letzten Gerät"], "steckt in der Umgebung", {
  "ist verschwunden": { message: "Energie kann weder erzeugt noch vernichtet werden. Sie ist nur nicht mehr nutzbar.", tag: "verschwunden", why: "Energie kann weder erzeugt noch vernichtet werden. Die abgeknickte Energie steckt als thermische Energie in der Umgebung.", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "ende.verschwunden" },
  "steckt im letzten Gerät": { message: "Die gestrichelten Pfeile zeigen weg von der Kette, in die Umgebung. Im letzten Gerät steckt nur, was am Ende ankommt.", tag: "im letzten Gerät" },
});

// --- Stufe 3, Variante A: Glühlampe gegen LED (mit ganzen Kästchen, MATERIAL 3.5) -----------------------------------------

const LAMP_GLUEH = 20, LAMP_LED = 3;
const strip = (title: string, n: number, umgebung: boolean): Content => ({
  t: "kaestchen", title, cells: Array.from({ length: n }, (_, i): "strahlung" | "umgebung" | null => (i === 0 ? "strahlung" : umgebung ? "umgebung" : null)),
});

function lampenVergleich(rng: Rng) {
  const lampen = (key: GKey): Content => flowShow(["elektrisch", boxOfG(key, [...GT[key].env]), "strahlung"]);
  const order = rng() < 0.5 ? (["gluehlampe", "led"] as const) : (["led", "gluehlampe"] as const);
  const shown: Content[] = order.flatMap((key) => [text(bold(GT[key].name)), lampen(key)]);
  const both = order.map((key) => lampen(key));
  const intro = pick(rng, ["Zwei Lampen stehen nebeneinander auf dem Tisch.", "Du vergleichst eine alte und eine neue Lampe.", "Im Bastelraum hängen zwei Lampen."]);
  // die Optionen stehen in der Reihenfolge, in der die Lampen gezeigt werden
  const lampOption = (key: "gluehlampe" | "led") => key === "gluehlampe"
    ? { text: "Glühlampe", ok: true }
    : { text: "LED", message: "Die LED wird kaum warm. Bei ihr geht weniger Energie an die Umgebung.", detail: { tag: "LED gibt mehr ab", code: "umgebung.led-mehr" } };
  const which = choiceFixed(order.map(lampOption));
  const gap1: NumberGap = { gap: "number", answer: LAMP_GLUEH - 1, mistakes: [
    { value: LAMP_GLUEH, message: "20 Kästchen nimmt die Lampe auf. Eines davon wird Strahlungsenergie.", tag: "Strahlung mitgezählt", code: "umgebung.led-kaestchen" },
    { value: 1, message: "Das eine Kästchen ist die Strahlungsenergie. Gesucht sind die übrigen Kästchen.", tag: "Strahlung statt Rest", code: "umgebung.led-kaestchen" },
  ] };
  const gap2: NumberGap = { gap: "number", answer: LAMP_LED - 1, mistakes: [
    { value: LAMP_LED, message: "3 Kästchen nimmt die LED auf. Eines davon wird Strahlungsenergie.", tag: "Strahlung mitgezählt", code: "umgebung.led-kaestchen" },
    { value: 1, message: "Das eine Kästchen ist die Strahlungsenergie. Gesucht sind die übrigen Kästchen.", tag: "Strahlung statt Rest", code: "umgebung.led-kaestchen" },
  ] };
  const why = choice(rng, [
    { text: "Die Glühlampe gibt 19 von 20 Kästchen an die Umgebung, die LED nur 2 von 3.", ok: true },
    { text: "Die LED nimmt gar keine elektrische Energie auf.", message: "Auch die LED braucht elektrische Energie: 3 Kästchen. Im Diagramm geht ein Pfeil hinein.", detail: { tag: "LED ohne Strom", code: "umgebung.led-strom" } },
    { text: "Beide leuchten gleich hell, also geben beide gleich viel an die Umgebung ab.", message: "Gleich hell heißt nur: gleich viel Strahlungsenergie, 1 Kästchen. Die Glühlampe braucht dafür 20 Kästchen, die LED 3.", detail: { tag: "gleich hell, gleich warm", code: "umgebung.led-gleich" } },
    { text: "Die Glühlampe strahlt mehr Licht aus, und das Licht geht an die Umgebung.", message: "Das Licht ist das Ziel der Lampe. Beide leuchten gleich hell: je 1 Kästchen Strahlungsenergie.", detail: { tag: "Licht als Abgabe", code: "umgebung.led-licht" } },
  ]);
  return {
    context: "umgebung: Glühlampe-LED",
    intro: [text(intro)],
    steps: [
      step(
        "Beide Lampen leuchten gleich hell. Welche gibt mehr Energie an die Umgebung ab? Tippe sie an.",
        [...shown, which],
        "Halte die Hand in die Nähe der leuchtenden Glühlampe und der leuchtenden LED. Was spürst du?",
        [
          line("Beide Diagramme lesen", "Bei beiden Lampen wird elektrische Energie zu Strahlungsenergie. Bei beiden geht auch thermische Energie an die Umgebung.", both),
          line("Gleich hell", "Gleich hell heißt: Beide geben gleich viel Strahlungsenergie ab. Die Glühlampe braucht dafür viel mehr elektrische Energie als die LED."),
          line("Der Rest", "Der Rest strömt als thermische Energie in die Umgebung. Die Glühlampe wird heiß, die LED nur wenig warm. Darum gibt die Glühlampe mehr Energie an die Umgebung ab."),
        ],
        "Die Glühlampe gibt mehr Energie an die Umgebung ab.",
      ),
      step(
        "Rechne in ganzen Kästchen. Tippe die Zahlen ein.",
        [
          text(`Beide Lampen leuchten gleich hell: Das ist 1 Kästchen Strahlungsenergie. Dafür nimmt die Glühlampe etwa ${LAMP_GLUEH} Kästchen elektrische Energie auf, die LED etwa ${LAMP_LED} (gerundete Werte).`),
          strip("Glühlampe", LAMP_GLUEH, false),
          text("Glühlampe: 1 Kästchen Strahlungsenergie und ", gap1, " Kästchen an die Umgebung."),
          strip("LED", LAMP_LED, false),
          text("LED: 1 Kästchen Strahlungsenergie und ", gap2, " Kästchen an die Umgebung."),
        ],
        "Die Lampe nimmt elektrische Energie auf. Ein Kästchen davon wird zu Strahlungsenergie. Was bleibt übrig?",
        [
          line("Glühlampe", `${LAMP_GLUEH} Kästchen elektrische Energie, davon 1 Kästchen Strahlungsenergie. Der Rest geht an die Umgebung.`, [strip("Glühlampe", LAMP_GLUEH, true)], [`${LAMP_GLUEH} − 1 = ${LAMP_GLUEH - 1}`]),
          line("LED", `${LAMP_LED} Kästchen elektrische Energie, davon 1 Kästchen Strahlungsenergie. Der Rest geht an die Umgebung.`, [strip("LED", LAMP_LED, true)], [`${LAMP_LED} − 1 = ${LAMP_LED - 1}`]),
        ],
        `Glühlampe: ${LAMP_GLUEH - 1} Kästchen an die Umgebung. LED: ${LAMP_LED - 1} Kästchen an die Umgebung.`,
      ),
      step(
        "Tippe die passende Begründung an.",
        [why],
        "Beide Lampen geben gleich viel Licht ab. Wie viele Kästchen gehen jeweils an die Umgebung?",
        [line("Begründung", `Die Glühlampe wird heiß: ${LAMP_GLUEH - 1} von ${LAMP_GLUEH} Kästchen strömen als thermische Energie in die Umgebung. Bei der LED sind es nur ${LAMP_LED - 1} von ${LAMP_LED}.`)],
        `Die Glühlampe gibt ${LAMP_GLUEH - 1} von ${LAMP_GLUEH} Kästchen an die Umgebung, die LED nur ${LAMP_LED - 1} von ${LAMP_LED}.`,
      ),
    ],
  };
}

// --- Stufe 3, Variante B: zwei Ketten mit gleich viel Energie am Anfang ----------------------------------------------------

function kettenVergleich(rng: Rng) {
  const parts: Part[] = pick(rng, VERGLEICH);
  const shortParts: Part[] = devicesOf(parts).slice(0, 2);
  const [a, b] = rng() < 0.5 ? [shortParts, parts] : [parts, shortParts];
  const nameOf = (list: Part[]) => list.map(partName).join(" → ");
  const countA = envCount(a), countB = envCount(b);
  const chainOf = (list: Part[]) => partsChain(list, (key) => envOfKey(key));
  const filledOf = chainOf;
  const lessAt = countA > countB ? "Kette A" : "Kette B";
  // „nutzbare“ Energie: Insgesamt bleibt die Energie gleich, es geht um das, was am Ende der Kette noch ankommt (früherer Wortlaut: Fingerabdruck)
  const vergleichOptionen = (beiden: string) => ["Kette A", "Kette B", beiden].map((t) => t === lessAt
    ? { text: t, ok: true }
    : t === beiden
      ? { text: t, message: "Jedes Gerät gibt einen Teil der Energie an die Umgebung ab. Die beiden Ketten geben nicht gleich viel ab. Was abknickt, kommt am Ende nicht mehr an.", detail: { tag: "gleich viel", code: "umgebung.vergleich-gleich" } }
      : { text: t, message: `Bei ${t} geben die Geräte zusammen weniger Energie an die Umgebung ab als bei der anderen Kette. Was abknickt, kommt am Ende nicht mehr an.`, detail: { tag: "falsche Kette", code: "umgebung.vergleich-kette" } });
  const lessNew = choiceFixed(vergleichOptionen("Bei beiden kommt gleich viel nutzbare Energie an."));
  const lessChoice = { ...lessNew, keyAs: [choiceFixed(vergleichOptionen("Bei beiden kommt gleich viel an."))] } as Content;
  // Schritt 2 nennt Kette A und Kette B: beide Diagramme stehen wieder da (nur Darstellung, zählt nicht zum Fingerabdruck)
  const beideKetten: Content[] = [
    keyless(text(bold(`Kette A: ${nameOf(a)}`))), keyless({ t: "flow", chain: filledOf(a), animate: "never" }),
    keyless(text(bold(`Kette B: ${nameOf(b)}`))), keyless({ t: "flow", chain: filledOf(b), animate: "never" }),
  ];
  const sentence = whereGoneGap(rng);
  return {
    context: "umgebung: Vergleich " + devicesOf(parts).map((key) => GT[key].name).join("-"),
    intro: [text(pick(rng, ["Zwei Anlagen bekommen am Anfang gleich viel Energie.", "Du vergleichst zwei Energieketten. Beide starten mit gleich viel Energie.", "In der Werkstatt stehen zwei Aufbauten. Beide werden mit gleich viel Energie gestartet.", "Zwei Gruppen bauen eine Energiekette. Beide Ketten bekommen am Anfang gleich viel Energie.", "Im Labor laufen zwei Anlagen. Die Energie am Anfang ist bei beiden gleich groß."]))],
    steps: [
      step(
        "Beide Ketten bekommen am Anfang gleich viel Energie. Bei welcher Kette kommt am Ende weniger nutzbare Energie an? Tippe sie an.",
        [...beideKetten, lessChoice],
        "Vergleiche die gestrichelten Pfeile der beiden Ketten. Was abknickt, geht nicht in das nächste Gerät.",
        [
          line("Kette A", `${devicesOf(a).map((key) => `${GT[key].name}: ${listAnd(envOfKey(key).map(nm))}`).join(", ")}.`, [flowShow(chainOf(a))]),
          line("Kette B", `${devicesOf(b).map((key) => `${GT[key].name}: ${listAnd(envOfKey(key).map(nm))}`).join(", ")}.`, [flowShow(chainOf(b))]),
          line("Vergleichen", `Jedes Gerät gibt Energie an die Umgebung ab. Bei ${lessAt} gehen insgesamt mehr Energiearten an die Umgebung. Dort bleibt für das Ende der Kette weniger nutzbare Energie übrig.`),
        ],
        `${lessAt}: Dort knicken mehr Pfeile ab, am Ende kommt weniger nutzbare Energie an.`,
        { keyInstruction: "Beide Ketten bekommen am Anfang gleich viel Energie. Bei welcher Kette kommt am Ende weniger Energie an? Tippe sie an." },
      ),
      step(
        "Ergänze den Satz. Wähle aus der Liste.",
        [text("Die Energie, die auf den gestrichelten Pfeilen abknickt, ", sentence, ".")],
        "Wohin zeigen die gestrichelten Pfeile?",
        [line("Die abgeknickte Energie", "Die Energie ist nicht weg: Anfangsenergie = Energie am Ende + Energie in der Umgebung. Sie ist nur nicht mehr nutzbar.")],
        "Die abgeknickte Energie steckt in der Umgebung.",
      ),
    ],
  };
}

/** Tipp „Was spürst du?“ passend zum Gerät: Eine Windkraftanlage, eine Solarzelle in der Sonne oder einen Muskel fasst man nicht wie ein Küchengerät an */
const TIPP_SPUEREN: Record<string, string> = {
  Windkraftanlage: "Eine Windkraftanlage kannst du nicht anfassen. Was hörst du, wenn du neben ihr stehst? Was wird in ihren Teilen warm?",
  Glühlampe: "Halte die Hand in die Nähe einer leuchtenden Glühlampe. Was spürst du?",
  Muskel: "Was spürst du an deinem Körper, wenn du dich anstrengst?",
  Solarzelle: "Was spürst du, wenn du die Hand auf eine Solarzelle legst, die lange in der Sonne lag?",
  Wasserrad: "Was spürst du an einem Wasserrad, das sich lange gedreht hat?",
  Automotor: "Halte die Hand in die Nähe eines Automotors, der schon eine Weile läuft. Was spürst du? Was hörst du?",
};

function abknickendePfeile(level: Level, rng: Rng) {
  burn(rng, "abknickend");
  if (level === 1) {
    const { dev: d, scenes } = pick(rng, S1_POOL);
    const gap = envGap(rng, d, 1);
    const chain: FlowNode["chain"] = [d.from, boxOfD(d, gap), outArrow(d)];
    const solved: FlowNode["chain"] = [d.from, boxOfD(d, [...d.env]), outArrow(d)];
    return {
      context: FLOW_CONTEXT(d),
      intro: [text(pick(rng, scenes))],
      steps: [step(
        `Welche Energie geht ${bei(d)} an die Umgebung? Wähle eine oder mehrere Energiearten aus.`,
        [{ t: "flow", chain, animate: "always" }, text("Gestrichelte Pfeile zeigen Energie, die an die Umgebung geht.")],
        TIPP_SPUEREN[d.name] ?? (d.env.includes("schall") ? "Was spürst du, wenn du das Gerät anfasst? Was hörst du?" : "Was spürst du, wenn du das Gerät anfasst, nachdem es eine Weile gearbeitet hat?"),
        [deviceLine(d), line("Gestrichelte Pfeile", "Was an die Umgebung geht, zeichnen wir als gestrichelten Pfeil, der nach unten abknickt. Sieh zu, wie die Energiepakete abzweigen.", [flowShow(solved)])],
        envSentence(d),
        { keyInstruction: `Tippe alle Energiearten an, die ${bei(d)} an die Umgebung gehen.` },
      )],
    };
  }
  if (level === 2) {
    const { parts, stories } = pick(rng, CHAINS2);
    const chain = partsChain(parts, (key) => envGap(rng, devG(key), 3));
    return {
      context: "umgebung: " + parts.map((key) => GT[key].name).join("-"),
      intro: [text(pick(rng, stories))],
      steps: [step(
        "Tippe bei jedem Gerät alle Energiearten an, die an die Umgebung gehen.",
        [{ t: "flow", chain, animate: "solved" }],
        "Frag dich bei jedem Gerät: Was wird warm? Was klingt? Was davon ist nicht das Ziel?",
        partsWorked(parts, partsChain(parts, (key) => envOfKey(key))),
        parts.map((key) => envSentence(devG(key))).join(" "),
      )],
    };
  }
  // Stufe 3: Glühlampe gegen LED (mit ganzen Kästchen), zwei Ketten mit gleich viel Energie am Anfang oder eine lange Kette zählen und deuten
  const pickVariant = rng();
  if (pickVariant < 0.34) return lampenVergleich(rng);
  if (pickVariant < 0.67) return kettenVergleich(rng);
  const { parts, stories } = pick(rng, CHAINS3);
  const devices = devicesOf(parts);
  const chain = partsChain(parts, (key) => envGap(rng, devG(key), 2));
  const boxes = boxCount(parts);
  const filled = partsChain(parts, (key) => envOfKey(key));
  const warumAbknickt = choice(rng, [
    { text: "Kein Gerät wandelt alle Energie in sein Ziel um. Ein Teil geht nebenbei an die Umgebung.", ok: true },
    { text: "Die Geräte machen die Energie weg. Was abknickt, gibt es nicht mehr.", message: "Energie verschwindet nie. Sie wird umgewandelt und steckt danach in der Umgebung.", detail: { tag: "weg", why: "Energie kann weder erzeugt noch vernichtet werden.", code: "ende.verschwunden" } },
    { text: "Die Pfeile knicken ab, weil die Kette zu lang ist.", message: "Auch bei einem einzigen Gerät geht Energie an die Umgebung. Die Länge der Kette spielt dafür keine Rolle.", detail: { tag: "Kette zu lang" } },
    { text: "Nur Geräte, die kaputt sind, geben Energie an die Umgebung ab.", message: "Das tun auch Geräte, die heil sind: Sie werden warm oder machen Geräusche.", detail: { tag: "kaputt" } },
  ]);
  const moreGap = selectFixed(["mehr", "weniger", "gleich viel"], "weniger", {
    mehr: { message: "Was bei den Geräten abknickt, kommt nicht mehr am Ende an. Es kann nicht mehr werden.", tag: "am Ende mehr", code: "umgebung.ende-mehr" },
    "gleich viel": { message: "Die Energie ist nicht weg, aber ein Teil ist abgeknickt. Am Ende bleibt weniger nutzbare Energie.", tag: "am Ende gleich", why: "Anfangsenergie = Energie am Ende + Energie in der Umgebung. Geht ein Teil in die Umgebung, bleibt am Ende weniger.", code: "umgebung.ende-gleich" },
  });
  const sentence = whereGoneGap(rng);
  return {
    context: "umgebung: " + devices.map((key) => GT[key].name).join("-"),
    intro: [text(pick(rng, stories))],
    steps: [
      step(
        "Tippe bei jedem Gerät alle Energiearten an, die an die Umgebung gehen.",
        [{ t: "flow", chain, animate: "solved" }],
        `Geh die Kette von links nach rechts durch. Jedes Gerät hat einen eigenen Abzweig.${boxes !== devices.length ? " Ein Speicher hat hier keinen." : ""}`,
        partsWorked(parts, filled),
        devices.map((key) => envSentence(devG(key))).join(" "),
      ),
      step(
        "Warum knickt bei jedem Gerät Energie ab? Tippe die richtige Begründung an.",
        [{ t: "flow", chain: filled, animate: "always" }, warumAbknickt],
        "Frag dich bei einem Gerät der Kette: Was wird warm? Was klingt? Gehört das zum Ziel des Geräts?",
        [
          line("Neben dem Ziel", "Jedes Gerät soll eine bestimmte Energieart abgeben (das Ziel, auf dem normalen Pfeil). Nebenbei wird es warm oder macht Geräusche. Diese Energie geht an die Umgebung (gestrichelter Pfeil)."),
          line("Beispiel", devices.map((key) => envSentence(devG(key))).join(" "), [flowShow(filled)]),
        ],
        "Kein Gerät wandelt alle Energie in sein Ziel um: Ein Teil geht nebenbei als thermische Energie oder Schallenergie an die Umgebung.",
      ),
      step(
        "Ergänze die Sätze. Wähle jeweils aus der Liste.",
        // „nutzbare“ Energie (früherer Wortlaut ohne das Wort: Fingerabdruck)
        [{ ...text("Am Anfang geht eine bestimmte Menge Energie in die Kette hinein. Am Ende kommt ", moreGap, " nutzbare Energie an. Die Energie, die auf den gestrichelten Pfeilen abknickt, ", sentence, "."),
          keyAs: [text("Am Anfang geht eine bestimmte Menge Energie in die Kette hinein. Am Ende kommt ", moreGap, " Energie an. Die Energie, die auf den gestrichelten Pfeilen abknickt, ", sentence, ".")] } as Content],
        "Was bei jedem Gerät abknickt, fehlt im nächsten Gerät. Wohin zeigt der gestrichelte Pfeil?",
        [
          line("Jedes Gerät gibt ab", "Jeder Energiewandler gibt einen Teil der Energie an die Umgebung ab. Das ist die Energie auf den gestrichelten Pfeilen."),
          line("Die Summe bleibt", `Die Energie ist nicht weg: Anfangsenergie = Energie am Ende + Energie in der Umgebung. Diese Kette hat ${devices.length} Wandler, und jeder gibt einen Teil ab.`, [flowShow(filled)]),
        ],
        "Am Ende kommt weniger nutzbare Energie an. Die abgeknickte Energie steckt in der Umgebung.",
      ),
    ],
  };
}
export const abknickendePfeileBlock: BlockDef = { id: "abknickende-pfeile", levels: [1, 2, 3], generate: abknickendePfeile };

// ===========================================================================
// 11. erwuenscht-oder-umgebung – ist die thermische Energie (oder der Schall) das Ziel des Geräts?

/** Geräte, bei denen die Energieart das Ziel ist (normaler Pfeil) bzw. an die Umgebung geht (gestrichelter Pfeil) */
const wantedPool = (form: EnergyForm) => WAERME.filter((w) => !w.skip?.includes(form) && w.outs.includes(form));
const unwantedPool = (form: EnergyForm) => WAERME.filter((w) => !w.skip?.includes(form) && w.env.includes(form));
const isWanted = (w: Dev, form: EnergyForm) => w.outs.includes(form);
/** Geräte, bei denen eine der beiden Energiearten (thermisch, Schall) das Ziel ist und die andere an die Umgebung geht */
const TRANSFER = WAERME.filter((w) => !w.skip && ((isWanted(w, "thermisch") && w.env.includes("schall")) || (isWanted(w, "schall") && w.env.includes("thermisch"))));

/** Diagramm eines Geräts: ist die Energieart erwünscht, ist sie ein normaler Pfeil, sonst ein gestrichelter Abzweig */
function waermeFlowShow(w: Dev): Content {
  return { t: "flow", chain: [w.from, boxOfD(w, w.env.length ? [...w.env] : undefined), outArrow(w)] as FlowNode["chain"], animate: "always" };
}

const WANTED_WORDS = ["erwünscht", "an die Umgebung"];

/** mitGrund = false: nur die Einordnung (Ziel oder Umgebung), ohne „wofür das Gerät da ist“ (der Grund ist die Frage des nächsten Schritts) */
function waermeLine(w: Dev, form: EnergyForm, mitGrund = true) {
  const E = nm(form);
  if (!mitGrund) {
    return isWanted(w, form)
      ? line(w.name, `${cap(w.det)} ${w.name}: ${cap(E)} ist **erwünscht** und steht auf einem normalen Pfeil.`, [waermeFlowShow(w)])
      : line(w.name, `${cap(w.det)} ${w.name}: ${cap(E)} geht **an die Umgebung** und steht auf einem gestrichelten Pfeil.`, [waermeFlowShow(w)]);
  }
  return isWanted(w, form)
    ? line(w.name, `${cap(w.det)} ${w.name} ${w.use}. Das Ziel ist ${E}: Sie ist **erwünscht** und steht auf einem normalen Pfeil.`, [waermeFlowShow(w)])
    : line(w.name, `${cap(w.det)} ${w.name} ${w.use}. ${cap(E)} ist dafür nicht gedacht: Sie geht **an die Umgebung** und steht auf einem gestrichelten Pfeil.`, [waermeFlowShow(w)]);
}

function waermeOptions(w: Dev, form: EnergyForm) {
  const isTherm = form === "thermisch";
  const wanted = isWanted(w, form);
  const E = `die ${nm(form)}`;
  return selectFixed(WANTED_WORDS, wanted ? "erwünscht" : "an die Umgebung", {
    [wanted ? "an die Umgebung" : "erwünscht"]: wanted
      ? { message: isTherm ? `${cap(w.det)} ${w.name} soll warm werden. Dafür ist ${pron(w.det)} da.` : `${cap(w.det)} ${w.name} soll klingen. Dafür ist ${pron(w.det)} da.`, tag: isTherm ? "Wärme als Abfall" : "Schall als Abfall", why: isTherm ? "Nicht jede thermische Energie geht an die Umgebung. Beim Toaster, Föhn oder Bügeleisen ist sie das Ziel." : "Nicht jeder Schall geht an die Umgebung. Beim Lautsprecher, bei der Glocke oder beim Gong ist Schallenergie das Ziel.", code: isTherm ? "umgebung.waerme-abfall" : "umgebung.schall-abfall" }
      : { message: `${cap(w.det)} ${w.name} ${w.use}. Dafür ist ${E} nicht das Ziel.`, tag: "Ziel verwechselt", why: isTherm ? "Wird ein Gerät warm, obwohl es etwas anderes tun soll, geht diese thermische Energie an die Umgebung." : "Macht ein Gerät Geräusche, obwohl es etwas anderes tun soll, geht diese Schallenergie an die Umgebung.", code: isTherm ? "umgebung.waerme-ziel" : "umgebung.schall-ziel" },
  });
}

/** Stufe 2, Schritt 2: der Grund (statt der Wiederholung von Schritt 1) */
function reasonChoice(rng: Rng, w: Dev, form: EnergyForm) {
  const E = nm(form);
  const wanted = isWanted(w, form);
  const other = pick(rng, wanted ? unwantedPool(form) : wantedPool(form));
  const who = `${cap(w.det)} ${w.name}`;
  if (wanted) {
    return choice(rng, [
      { text: `${who} ${w.use}. Dafür braucht ${pron(w.det)} die ${E}.`, ok: true },
      { text: `${who} gibt die ${E} nebenbei ab.`, message: `Nein: ${who} ${w.use}. Dafür ist die ${E} gewollt.`, detail: { tag: "Ziel als Nebenprodukt", code: isWanted(w, "schall") ? "umgebung.schall-abfall" : "umgebung.waerme-abfall" } },
      { text: `Die ${E} ist bei jedem Gerät das Ziel.`, message: `Nicht bei jedem Gerät: ${Bei(other)} geht sie an die Umgebung.`, detail: { tag: "immer erwünscht", code: "umgebung.immer-ziel" } },
    ]);
  }
  return choice(rng, [
    { text: `${who} ${w.use}. Dafür braucht ${pron(w.det)} die ${E} nicht.`, ok: true },
    { text: `${who} gibt gar keine ${E} ab.`, message: `Doch: ${who} gibt die ${E} ab. Die Frage ist nur, ob das gewollt ist.`, detail: { tag: "nichts abgegeben" } },
    { text: `Die ${E} geht bei jedem Gerät an die Umgebung.`, message: `Nicht bei jedem Gerät: ${Bei(other)} ist sie das Ziel.`, detail: { tag: "immer Umgebung", code: "umgebung.immer-umgebung" } },
  ]);
}

function erwuenscht(level: Level, rng: Rng) {
  burn(rng, "erwuenscht");
  if (level === 1) {
    const form: EnergyForm = "thermisch";
    const nWanted = randInt(rng, 1, 2);
    const items = shuffled(rng, [...sample(rng, wantedPool(form), nWanted), ...sample(rng, unwantedPool(form), 3 - nWanted)]);
    const gaps = items.map((w) => waermeOptions(w, form));
    return {
      context: "erwünscht: " + items.map((w) => w.name).join("-"),
      steps: [step(
        "Wähle für jedes Gerät: Ist die thermische Energie erwünscht oder geht sie an die Umgebung?",
        [{ t: "table", head: [["Gerät"], ["Was macht das Gerät?"], ["Die thermische Energie ist …"]], rows: items.map((w, i) => [[w.name], [w.use ?? ""], [gaps[i]]]) }],
        "Was soll das Gerät tun? Hilft dabei die thermische Energie?",
        [
          line("Wofür ist das Gerät da?", "Frag dich bei jedem Gerät: Was soll es tun? Ist die thermische Energie dafür nötig?"),
          ...items.map((w) => waermeLine(w, form)),
        ],
        items.map((w) => `${w.name}: ${isWanted(w, form) ? "erwünscht" : "an die Umgebung"}`).join(" · "),
        { keyInstruction: "Wähle für jedes Gerät aus der Liste: Ist die thermische Energie erwünscht oder geht sie an die Umgebung?" },
      )],
    };
  }
  if (level === 2) {
    // meistens die thermische Energie, manchmal der Schall (Ziel beim Lautsprecher, Gong und bei der Glocke, nebenbei bei der Bohrmaschine)
    const form: EnergyForm = rng() < 0.35 ? "schall" : "thermisch";
    const E = `die ${nm(form)}`;
    const wantedAll = wantedPool(form);
    const nWanted = randInt(rng, 1, 3);
    const group = shuffled(rng, [...sample(rng, wantedAll, nWanted), ...sample(rng, unwantedPool(form), 4 - nWanted)]);
    const right = group.filter((w) => !isWanted(w, form));
    const chosen = pick(rng, group);
    const pickChoice = choice(rng, group.map((w) => ({
      text: `${w.name} (${w.use})`,
      ok: !isWanted(w, form),
      message: `${cap(w.det)} ${w.name} ${w.use}. Dafür ist ${E} das Ziel.`,
      missing: `Auch ${bei(w)} geht ${E} an die Umgebung.`,
      detail: { tag: isWanted(w, form) ? (form === "thermisch" ? "Wärme als Abfall" : "Schall als Abfall") : "vergessen", why: isWanted(w, form) ? (form === "thermisch" ? "Wenn ein Gerät warm werden soll, ist die thermische Energie keine Energie an die Umgebung." : "Wenn ein Gerät klingen soll, ist die Schallenergie keine Energie an die Umgebung.") : undefined },
    })), true);
    const wanted = isWanted(chosen, form);
    return {
      context: "erwünscht: " + group.map((w) => w.name).join("-"),
      steps: [
        step(
          `Bei welchen Geräten strömt ${E} nur nebenbei in die Umgebung? Tippe alle an.`,
          [pickChoice],
          "Das Ziel ist das, wofür das Gerät da ist. Wozu ist jedes Gerät da? Was davon strömt nur nebenbei in die Umgebung?",
          [
            line("Das Ziel suchen", `Frag dich bei jedem Gerät: Was soll es tun? Kommt ${E} dabei gewollt heraus?`),
            ...group.map((w) => waermeLine(w, form, false)),
          ],
          `An die Umgebung: ${right.map((w) => w.name).join(", ")}.`,
        ),
        step(
          `Warum ist ${E} ${bei(chosen)} ${wanted ? "das Ziel" : "nicht das Ziel"}? Tippe den Grund an.`,
          [reasonChoice(rng, chosen, form)],
          `Was soll ${chosen.det} ${chosen.name} tun? Braucht ${pron(chosen.det)} dafür ${E}?`,
          [
            line("Der Grund", `${cap(chosen.det)} ${chosen.name} ${chosen.use}. ${wanted ? `Dafür braucht ${pron(chosen.det)} die ${nm(form)}.` : `Dafür braucht ${pron(chosen.det)} die ${nm(form)} nicht.`}`),
            waermeLine(chosen, form),
          ],
          wanted ? `${chosen.name}: Ziel, normaler Pfeil.` : `${chosen.name}: an die Umgebung, gestrichelter Pfeil.`,
        ),
      ],
    };
  }
  // Stufe 3: zwei Geräte über ihren Zweck vergleichen, daraus die Pfeile ableiten, dann ein Gerät mit zwei Energiearten beurteilen
  const form: EnergyForm = rng() < 0.45 ? "schall" : "thermisch";
  const E = nm(form);
  const wanted = pick(rng, wantedPool(form)), unwanted = pick(rng, unwantedPool(form));
  const [first, second] = rng() < 0.5 ? [wanted, unwanted] : [unwanted, wanted];
  const t = pick(rng, [...TRANSFER.filter((w) => w !== wanted && w !== unwanted), ...NEU_WAERME.filter((w) => !w.skip && ((isWanted(w, "thermisch") && w.env.includes("schall")) || (isWanted(w, "schall") && w.env.includes("thermisch"))))]);
  const pair = choiceFixed([
    { text: first.name, ok: first === wanted, message: first === wanted ? undefined : `${cap(first.det)} ${first.name} ${first.use}. Braucht ${pron(first.det)} dafür die ${E}?`, detail: { tag: "vertauscht", code: "umgebung.vertauscht" } },
    { text: second.name, ok: second === wanted, message: second === wanted ? undefined : `${cap(second.det)} ${second.name} ${second.use}. Braucht ${pron(second.det)} dafür die ${E}?`, detail: { tag: "vertauscht", code: "umgebung.vertauscht" } },
    { text: "Bei beiden", message: `Frag dich bei jedem der beiden Geräte einzeln: Wozu ist es da?`, detail: { tag: "beide erwünscht", code: "umgebung.beide-ziel" } },
    { text: "Bei keinem", message: `Frag dich bei jedem der beiden Geräte einzeln: Wozu ist es da? Hilft ihm dabei die ${E}?`, detail: { tag: "beide Umgebung", code: "umgebung.beide-umgebung" } },
  ]);
  const NORMAL = "einem normalen Pfeil", DASHED = "einem gestrichelten, abknickenden Pfeil";
  const arrowGap = (w: Dev) => selectFixed([NORMAL, DASHED], isWanted(w, form) ? NORMAL : DASHED, {
    [isWanted(w, form) ? DASHED : NORMAL]: { message: isWanted(w, form) ? `${Bei(w)} ist ${E} das Ziel. Erwünschte Energie steht auf einem normalen Pfeil.` : `${Bei(w)} geht ${E} an die Umgebung. Sie knickt als gestrichelter Pfeil nach unten ab.`, tag: "Pfeil falsch gewählt", code: "umgebung.pfeil" },
  });
  const gapT1 = waermeOptions(t, "thermisch"), gapT2 = waermeOptions(t, "schall");
  return {
    context: "erwünscht: " + first.name + "-" + second.name + "-" + t.name,
    steps: [
      step(
        `${cap(first.det)} ${first.name} ${first.use}. ${cap(second.det)} ${second.name} ${second.use}. Beide geben ${E} ab. Bei welchem Gerät ist sie das Ziel? Tippe es an.`,
        [pair],
        "Wozu ist jedes der beiden Geräte da? Braucht es dafür diese Energie?",
        [
          line("Zweck erkennen", `${cap(wanted.det)} ${wanted.name} ${wanted.use}: dafür braucht ${pron(wanted.det)} die ${E}. ${cap(unwanted.det)} ${unwanted.name} ${unwanted.use}: dafür ist sie nicht gedacht.`),
        ],
        `${wanted.name}: erwünscht. ${unwanted.name}: an die Umgebung.`,
      ),
      step(
        "Entscheide bei jedem Pfeil: normal oder gestrichelt? Wähle jeweils aus der Liste.",
        [text(`${Bei(first)} steht die ${E} auf `, arrowGap(first), `, ${bei(second)} steht sie auf `, arrowGap(second), ".")],
        "Erwünschte Energie geht geradeaus weiter. Was knickt ab?",
        [line("Pfeile ableiten", `${Bei(wanted)} ist die ${E} das Ziel: Sie geht geradeaus weiter. ${Bei(unwanted)} ist sie nicht gedacht: Sie knickt als gestrichelter Pfeil nach unten ab.`, [waermeFlowShow(first), waermeFlowShow(second)])],
        `${wanted.name}: normaler Pfeil. ${unwanted.name}: gestrichelter, abknickender Pfeil.`,
      ),
      step(
        `Ein neues Gerät: ${cap(t.det)} ${t.name} ${t.use}. Ergänze den Satz. Wähle jeweils aus der Liste.`,
        [text(`${cap(t.det)} ${t.name} ${t.use}. Die thermische Energie ist dabei `, gapT1, ". Die Schallenergie ist dabei ", gapT2, ".")],
        `Wozu ist ${t.det} ${t.name} da? Was davon ist gewollt, was geschieht nebenbei?`,
        [waermeLine(t, "thermisch"), waermeLine(t, "schall")],
        `${t.name}: ${isWanted(t, "thermisch") ? "thermische Energie erwünscht, Schallenergie an die Umgebung" : "Schallenergie erwünscht, thermische Energie an die Umgebung"}.`,
      ),
    ],
  };
}

export const erwuenschtBlock: BlockDef = { id: "erwuenscht-oder-umgebung", levels: [1, 2, 3], generate: erwuenscht };

// ===========================================================================
// 13. wo-ist-die-energie – am Ende einer Kette oder Bewegung

type SceneId = "skatepark" | "pendel" | "flummi" | "trampolin" | "bogen" | "aufziehauto" | "fahrrad";
/** Eine Szene mit ihren eigenen Wärmeorten und Wörtern (kein Skatepark-Baustein in den anderen Szenen) */
interface Body {
  scene: SceneId;
  who: string;
  ends: string[];
  /** wo es am Anfang hoch ist (für falsche Optionen) */
  high: string;
  /** wo es am Ende warm wird */
  warm: string;
  start: string;
  mid: string;
  /** Spannenergie kommt in der Szene vor (Ball, Sprungtuch) */
  spann?: string;
  /** Rückmeldung und Stichwort, wenn der Ablenker `spann` nicht „Spannenergie“ heißt */
  spannNein?: string;
  spannTag?: string;
  /** neue Szenen mit einmaligem Ablauf: eigene falsche Antworten (je Satz eine Auswahl), Tipp und Satz zum Anschauen */
  falsch?: { text: string; message: string; detail: { tag: string } }[][];
  hinweis?: string;
  anschauen?: string;
}
const BODIES: Body[] = [
  { scene: "skatepark", who: "Die Skaterin", high: "oben am Rand der Halfpipe", warm: "Bahn, Rollen und Luft sind ein wenig wärmer",
    ends: ["rollt in der Halfpipe hin und her und bleibt am Ende stehen", "fährt in der Halfpipe immer langsamer und steht am Ende still", "pendelt in der Halfpipe aus und kommt unten zum Stehen"],
    start: "Am Anfang steht die Skaterin hoch oben am Rand: Die Energie steckt im Konto der Höhenenergie.",
    mid: "Bei jeder Fahrt durch die Halfpipe wird ein bisschen Bewegungsenergie zu thermischer Energie (in der Physik: durch Reibung). Bahn, Rollen und Luft werden ein wenig wärmer." },
  { scene: "pendel", who: "Die Kugel am Faden", high: "ganz oben an der Seite", warm: "Faden, Aufhängung und Luft sind ein wenig wärmer",
    ends: ["schwingt hin und her und hängt am Ende still", "schwingt immer weniger weit und hängt am Ende senkrecht", "pendelt aus und bleibt unten ruhig hängen"],
    start: "Am Anfang ist die Kugel seitlich hoch gehoben: Die Energie steckt im Konto der Höhenenergie.",
    mid: "Bei jedem Schwung wird ein bisschen Bewegungsenergie zu thermischer Energie (in der Physik: durch Reibung an der Aufhängung und in der Luft). Faden, Aufhängung und Luft werden ein wenig wärmer." },
  { scene: "flummi", who: "Der Flummi", high: "hoch oben in der Luft", warm: "Ball, Boden und Luft sind ein wenig wärmer",
    ends: ["springt immer weniger hoch und bleibt am Ende liegen", "hüpft immer niedriger und liegt am Ende ruhig auf dem Boden", "prallt immer schwächer auf und bleibt am Ende am Boden"],
    start: "Am Anfang ist der Flummi hoch oben: Die Energie steckt im Konto der Höhenenergie.",
    mid: "Beim Aufprall wird der Ball kurz zusammengedrückt, dann springt er wieder hoch. Bei jedem Aufprall und im Flug durch die Luft wird ein bisschen Bewegungsenergie zu thermischer Energie (in der Physik: durch Reibung). Ball, Boden und Luft werden ein wenig wärmer.",
    spann: "Als Spannenergie im Ball." },
  { scene: "trampolin", who: "Das Kind auf dem Trampolin", high: "hoch über dem Sprungtuch", warm: "Sprungtuch, Federn und Luft sind ein wenig wärmer",
    ends: ["springt immer weniger hoch und steht am Ende still", "federt immer schwächer und steht am Ende ruhig auf dem Sprungtuch", "hüpft immer niedriger und bleibt am Ende auf dem Tuch stehen"],
    start: "Am Anfang ist das Kind hoch oben: Die Energie steckt im Konto der Höhenenergie.",
    mid: "Beim Eindrücken wird Bewegungsenergie zu Spannenergie im Sprungtuch und in den Federn, beim Hochfedern wieder zu Bewegungsenergie. Jedes Mal wird ein bisschen davon zu thermischer Energie (in der Physik: durch Reibung). Sprungtuch, Federn und Luft werden ein wenig wärmer.",
    spann: "Als elektrische Energie in den Federn.", spannNein: "Am Ende gibt es kein Kabel und keinen Strom. In den Federn steckt keine elektrische Energie.", spannTag: "elektrische Energie" },
];

/**
 * Szenen mit einmaligem Ablauf (kein Hin und Her): Sie kommen nur in einem Teil der Aufgaben vor (pickNeu), damit die Aufgaben der
 * anderen Szenen unverändert bleiben. Die Energie endet auch hier als thermische Energie in der Umgebung.
 */
const falschE = (text: string, message: string, tag: string) => ({ text, message, detail: { tag } });
const NEU_BODIES: Body[] = [
  { scene: "bogen", who: "Der Pfeil", high: "ganz oben in der Luft", warm: "Pfeil, Boden und Luft sind ein wenig wärmer",
    ends: ["wird nach oben geschossen, fällt wieder herunter und liegt am Ende still im Gras", "fliegt steil nach oben, fällt zurück und bleibt im Boden liegen"],
    start: "Am Anfang ist der Bogen gespannt: Die Energie steckt als Spannenergie im Bogen.",
    mid: "Beim Abschuss wird die Spannenergie zu Bewegungsenergie. Beim Steigen wird sie zu Höhenenergie, beim Fallen wieder zu Bewegungsenergie. Beim Aufprall wird die Bewegungsenergie zu thermischer Energie. Pfeil, Boden und Luft werden ein wenig wärmer.",
    falsch: [
      [falschE("Als Spannenergie im Bogen.", "Der Bogen ist längst entspannt. Seine Spannenergie ist im Pfeil angekommen.", "Spannenergie")],
      [falschE("Als Höhenenergie, weil der Pfeil so hoch geflogen ist.", "Am Ende liegt der Pfeil im Gras. Dort gibt es keine Höhenenergie mehr.", "Höhenenergie")],
      [falschE("Als Bewegungsenergie, die man nicht sieht.", "Am Ende liegt der Pfeil still. Dann gibt es keine Bewegungsenergie mehr.", "Bewegungsenergie")],
      [falschE("Als Spannenergie im Bogen.", "Der Bogen ist längst entspannt. Seine Spannenergie ist im Pfeil angekommen.", "Spannenergie"), falschE("Als Höhenenergie, weil der Pfeil so hoch geflogen ist.", "Am Ende liegt der Pfeil im Gras. Dort gibt es keine Höhenenergie mehr.", "Höhenenergie")],
    ],
    hinweis: "Am Anfang steckt die Energie im gespannten Bogen. Was wird beim Aufprall ein wenig wärmer?",
    anschauen: "Spiele die Szene noch einmal ab. Rechts siehst du: Die Spannenergie wird zuerst zu Bewegungs- und Höhenenergie, am Ende wächst die Säule für thermische Energie." },
  { scene: "aufziehauto", who: "Das Aufziehauto", high: "", warm: "Räder, Getriebe, Boden und Luft sind ein wenig wärmer",
    ends: ["fährt los, bis die Feder leer ist, rollt aus und bleibt am Ende stehen", "fährt eine Weile, wird langsamer und steht am Ende still"],
    start: "Am Anfang ist die Feder aufgezogen: Die Energie steckt als Spannenergie in der Feder.",
    mid: "Die Feder gibt ihre Spannenergie ab. Ein Teil wird Bewegungsenergie, ein Teil wird gleich thermische Energie (in der Physik: durch Reibung in Getriebe und Rädern). Beim Ausrollen wird auch der Rest der Bewegungsenergie zu thermischer Energie. Räder, Getriebe, Boden und Luft werden ein wenig wärmer.",
    falsch: [
      [falschE("Als Spannenergie in der Feder.", "Die Feder ist leer. Ihre Spannenergie hat sie längst abgegeben.", "Spannenergie")],
      [falschE("Als Bewegungsenergie, die man nicht sieht.", "Am Ende steht das Auto still. Dann gibt es keine Bewegungsenergie mehr.", "Bewegungsenergie")],
      [falschE("Als Spannenergie in der Feder.", "Die Feder ist leer. Ihre Spannenergie hat sie längst abgegeben.", "Spannenergie"), falschE("Als Bewegungsenergie, die man nicht sieht.", "Am Ende steht das Auto still. Dann gibt es keine Bewegungsenergie mehr.", "Bewegungsenergie")],
    ],
    hinweis: "Am Anfang steckt die Energie in der aufgezogenen Feder. Was wird beim Fahren ein wenig wärmer?",
    anschauen: "Spiele die Szene noch einmal ab. Rechts siehst du: Die Säule für Spannenergie wird kleiner, die für Bewegungsenergie wächst kurz, und die für thermische Energie wächst immer weiter." },
  { scene: "fahrrad", who: "Das Fahrrad", high: "", warm: "Bremsen, Reifen, Straße und Luft sind ein wenig wärmer",
    ends: ["rollt einen Hügel hinunter und bremst unten bis zum Stillstand", "fährt ohne zu treten den Hügel hinunter und bremst unten, bis es steht"],
    start: "Am Anfang steht das Fahrrad oben auf dem Hügel: Die Energie steckt als Höhenenergie.",
    mid: "Beim Rollen wird Höhenenergie zu Bewegungsenergie. Dabei strömt schon etwas thermische Energie in die Umgebung (Rollreibung, Luft). Beim Bremsen wird die Bewegungsenergie zu thermischer Energie in Bremsen und Reifen.",
    falsch: [
      [falschE("Als Höhenenergie oben auf dem Hügel.", "Das Fahrrad steht unten. Dort gibt es keine Höhenenergie mehr.", "Höhenenergie")],
      [falschE("Als Bewegungsenergie, die man nicht sieht.", "Am Ende steht das Fahrrad still. Dann gibt es keine Bewegungsenergie mehr.", "Bewegungsenergie")],
      [falschE("Als Höhenenergie oben auf dem Hügel.", "Das Fahrrad steht unten. Dort gibt es keine Höhenenergie mehr.", "Höhenenergie"), falschE("Als Bewegungsenergie, die man nicht sieht.", "Am Ende steht das Fahrrad still. Dann gibt es keine Bewegungsenergie mehr.", "Bewegungsenergie")],
    ],
    hinweis: "Am Anfang steckt die Energie in der Höhe. Was wird beim Bremsen warm?",
    anschauen: "Spiele die Szene noch einmal ab. Rechts siehst du: Die Höhenenergie wird Bewegungsenergie, beim Bremsen wächst die Säule für thermische Energie." },
];

const heatWorked = (b: Body) => [
  line("Wo steckt die Energie am Anfang?", b.start),
  line("Was passiert unterwegs?", b.mid),
  line("Am Ende", "Am Ende steht alles still. Die ganze Energie steckt jetzt als **thermische Energie in der Umgebung**. Sie ist nicht verschwunden."),
];

interface EndChain {
  name: string;
  det: "der" | "die" | "das";
  chain: FlowNode["chain"];
  where: string;
  /** Einstiegssätze (verschiedene Fassungen derselben Szene) */
  questions: string[];
  /** was am Ende mit der Energie geschieht (Lösungsweg) */
  end: string;
  /** letzte Energieart, die man sieht (die falsche „bleibt“-Antwort) */
  last: EnergyForm;
  hint: string;
  levels: (2 | 3)[];
  /** Stufe 2: der genaue Ort, an dem die Energie als thermische Energie steckt (Satzteil mit „in“), und zwei Orte, die hier nicht stimmen */
  ort?: string;
  falsch?: [string, string];
}
/** früherer Wortlaut geänderter Einleitungen: der Fingerabdruck bleibt */
const FRAGE_ALT = new Map<string, string>([
  ["Die Lampe leuchtet eine Stunde lang. Wo steckt die Energie danach?", "Du machst im Zimmer das Licht an. Es wird hell."],
  ["Der Lautsprecher spielt ein Lied. Dann wird er ausgeschaltet.", "Das Radio spielt ein Lied. Dann wird es ausgeschaltet."],
]);
const frage = (q: string): Content => (FRAGE_ALT.has(q) ? ({ ...text(q), keyAs: [text(FRAGE_ALT.get(q)!)] } as Content) : text(q));
const END_CHAINS: EndChain[] = [
  { name: "Gong", det: "der", chain: ["bewegung", boxOfG("gong", []), "schall"], where: "die Luft im Raum", last: "schall", levels: [2, 3], ort: "in der Luft im Raum", falsch: ["in der Luft draußen vor dem Haus", "im Schlägel, mit dem du den Gong anschlägst"],
    questions: ["Der Gong schwingt noch ein bisschen nach und wird dann still.", "Du schlägst den Gong an. Nach einer Weile ist er nicht mehr zu hören.", "Der Gong ruft zum Essen. Danach wird es im Raum wieder still."],
    end: "Der Gong schwingt aus. Der Schall verklingt und gibt seine Energie an die Luft ab. Die Luft ist winzig wärmer.", hint: "Was geschieht mit dem Schall, wenn er verklingt?" },
  { name: "Glocke", det: "die", chain: ["bewegung", boxOfG("glocke", []), "schall"], where: "Luft und Wände", last: "schall", levels: [2, 3], ort: "in der Luft und den Wänden", falsch: ["in der Luft draußen vor dem Haus", "im Seil, an dem du ziehst"],
    questions: ["Die Pausenglocke läutet. Nach einer Weile ist sie wieder still.", "Du ziehst an der Glocke. Sie klingt und verstummt dann.", "Die Glocke im Hof schlägt zwölf Mal. Dann ist es still."],
    end: "Die Glocke schwingt aus. Der Schall verklingt und gibt seine Energie an die Luft und die Wände ab. Beide sind winzig wärmer.", hint: "Was geschieht mit dem Schall, wenn er verklingt?" },
  { name: "Lautsprecher", det: "der", chain: ["elektrisch", boxOfG("lautsprecher", [...GT.lautsprecher.env]), "schall"], where: "Luft und Wände", last: "schall", levels: [2, 3], ort: "in der Luft und den Wänden", falsch: ["in der Steckdose", "im Kraftwerk, das den Strom liefert"],
    questions: ["Der Lautsprecher spielt einen Ton, dann wird er ausgeschaltet. Der Ton verklingt im Zimmer.", "Der Lautsprecher spielt ein Lied. Dann wird er ausgeschaltet.", "Auf der Feier läuft Musik aus dem Lautsprecher. Dann ist die Feier vorbei.", "Die Lautsprecherbox gibt noch einen letzten Ton von sich und schweigt dann.", "Der Lehrer spielt einen Ton mit dem Lautsprecher vor. Danach schaltet er ihn aus."],
    end: "Der Lautsprecher wird beim Spielen warm: Diese thermische Energie ist schon an die Umgebung gegangen. Der Ton verklingt und gibt seine Energie an die Luft und die Wände ab. Beide sind winzig wärmer.", hint: "Was geschieht mit dem Ton, wenn er verklingt?" },
  { name: "Glühlampe", det: "die", chain: ["elektrisch", boxOfG("gluehlampe", [...GT.gluehlampe.env]), "strahlung"], where: "Wände und Möbel", last: "strahlung", levels: [2, 3], ort: "in den Wänden und Möbeln", falsch: ["im Lichtschalter", "in der Steckdose"],
    questions: ["Die Lampe leuchtet, das Licht trifft auf Wände und Möbel.", "Die Lampe leuchtet eine Stunde lang. Wo steckt die Energie danach?", "In der Küche brennt eine Glühlampe. Das Licht fällt auf den Tisch.", "Abends leuchtet die Lampe im Flur, dann wird sie ausgeschaltet."],
    end: "Das Licht trifft auf Wände und Möbel. Sie nehmen die Strahlungsenergie auf und werden winzig wärmer.", hint: "Was geschieht mit dem Licht, wenn es auf eine Wand trifft?" },
  { name: "LED", det: "die", chain: ["elektrisch", boxOfG("led", [...GT.led.env]), "strahlung"], where: "Wände und Möbel", last: "strahlung", levels: [2, 3], ort: "in den Wänden und Möbeln", falsch: ["im Lichtschalter", "in der Steckdose"],
    questions: ["Die neue LED-Lampe leuchtet im Wohnzimmer.", "Eine LED an der Tischkante beleuchtet das Buch.", "Die LED im Treppenhaus geht an. Ihr Licht trifft die Wand."],
    end: "Das Licht trifft auf Wände und Möbel. Sie nehmen die Strahlungsenergie auf und werden winzig wärmer.", hint: "Was geschieht mit dem Licht, wenn es auf eine Wand trifft?" },
  { name: "Ventilator", det: "der", chain: ["elektrisch", boxOfG("ventilator", [...GT.ventilator.env]), "bewegung"], where: "Luft und Möbel im Zimmer", last: "bewegung", levels: [2, 3], ort: "in der Luft und den Möbeln im Zimmer", falsch: ["im Stecker des Ventilators", "in der Luft draußen vor dem Fenster"],
    questions: ["Der Ventilator bläst Luft ins Zimmer. Dann wird er ausgeschaltet.", "Im Sommer läuft der Ventilator. Am Abend schaltest du ihn aus.", "Der Ventilator dreht sich noch kurz und steht dann still."],
    end: "Die bewegte Luft wird langsamer und kommt zur Ruhe. Sie gibt ihre Energie an die Luft und die Möbel im Zimmer ab. Beide sind winzig wärmer.", hint: "Was geschieht mit der bewegten Luft, wenn der Ventilator steht?" },
  { name: "Bremse", det: "die", chain: ["bewegung", { name: "Bremse", env: [], picture: "" }, "thermisch"], where: "Bremsscheibe und Bremsbeläge", last: "bewegung", levels: [2],
    ort: "in der Bremsscheibe und den Bremsbelägen", falsch: ["im Benzintank", "in den Scheiben des Autos"],
    questions: ["Das Auto bremst bis zum Stillstand.", "Der Zug bremst vor dem Bahnhof und steht dann.", "Du trittst auf die Bremse, bis das Auto steht."],
    end: "Beim Bremsen wird die Bewegungsenergie zu thermischer Energie. Bremsscheibe und Bremsbeläge werden heiß.", hint: "Was wird beim Bremsen heiß?" },
  { name: "Herdplatte", det: "die", chain: ["elektrisch", boxOfD(byName("Herdplatte"), []), "thermisch"], where: "Wasser im Topf", last: "thermisch", levels: [2],
    ort: "im Wasser im Topf", falsch: ["im Stromkabel der Herdplatte", "in der Luft draußen vor dem Fenster"],
    questions: ["Die Herdplatte erhitzt einen Topf Wasser. Dann wird sie ausgeschaltet.", "Die Herdplatte macht das Wasser im Topf heiß. Du schaltest sie ab."],
    end: "Die Herdplatte gibt thermische Energie an den Topf und das Wasser ab. Das Wasser wird heiß.", hint: "Was wird heiß, wenn die Herdplatte arbeitet?" },
  { name: "Fahrradbremse", det: "die", chain: ["bewegung", { name: "Fahrradbremse", env: ["schall"], picture: "" }, "thermisch"], where: "Bremse und Reifen", last: "bewegung", levels: [3],
    questions: ["Du bremst dein Fahrrad bis zum Stillstand. Die Bremse quietscht dabei.", "Bergab ziehst du die Fahrradbremse, bis das Rad steht. Sie quietscht."],
    end: "Beim Bremsen wird die Bewegungsenergie zu thermischer Energie. Bremse und Reifen sind wärmer, die Luft hat den Schall aufgenommen.", hint: "Was wird beim Bremsen warm?" },
  { name: "Autoradio", det: "das", chain: partsChain(["automotor", "generator", "lautsprecher"], (key) => envOfKey(key)), where: "Motor, Luft und Sitze im Auto", last: "schall", levels: [3],
    questions: ["Im Auto spielt das Radio Musik. Dann wird der Motor ausgeschaltet.", "Auf der Fahrt läuft das Autoradio. Am Ziel wird es still."],
    end: "Der Ton verklingt und gibt seine Energie an die Luft und die Sitze ab. Dazu kommt alles, was unterwegs abgeknickt ist.", hint: "Was geschieht mit dem Ton? Wohin ging die Energie unterwegs?" },
];

/** Rückmeldung zur falschen Energieart am Ende – passend zum Gerät (Gong und Lautsprecher leuchten nicht, die Lampe klingt nicht) */
function lastMessage(e: EndChain, form: EnergyForm): string {
  const who = `${cap(e.det)} ${e.name}`;
  if (form === "schall") return e.last === "schall" ? "Der Ton verklingt, aber die Energie ist dann nicht weg: Die Luft wird ein winziges bisschen wärmer." : `${who} macht hier keinen Schall, der am Ende bleibt.`;
  if (form === "strahlung") return e.last === "strahlung" ? "Licht wird von Wänden und Gegenständen aufgenommen. Dabei werden sie winzig warm." : `${who} leuchtet nicht. Strahlungsenergie spielt hier keine Rolle.`;
  if (form === "bewegung") return e.last === "bewegung" ? (e.name === "Ventilator" ? "Die Luft kommt zur Ruhe. Dann gibt es keine Bewegungsenergie mehr." : "Das Rad steht still. Dann gibt es keine Bewegungsenergie mehr.") : `Am Ende ist alles still. Bewegungsenergie steckt in ${e.det === "die" ? "der" : "dem"} ${e.name} nicht mehr.`;
  return "";
}

/** Summe aller Konten bzw. aller Energie am Ende: genauso groß wie am Anfang */
function sumGap(everything: string) {
  return selectFixed(["kleiner als am Anfang", "genauso groß wie am Anfang", "größer als am Anfang"], "genauso groß wie am Anfang", {
    "kleiner als am Anfang": { message: `Zähle ${everything} mit. Dann fehlt nichts.`, tag: "Summe kleiner", why: "Die Energie ist nicht weniger geworden, sie steckt nur in einem anderen Konto (T).", code: "ende.summe-kleiner" },
    "größer als am Anfang": { message: "Energie kann nicht erzeugt werden. Die Summe bleibt gleich.", tag: "Summe größer", code: "ende.summe-groesser" },
  });
}

/**
 * Stufe 2, zweite Art: Situationen, in denen die Energie am Ende NICHT als Wärme steckt, sondern gespeichert ist
 * (Höhenenergie, Spannenergie, chemische Energie). Sie stehen gemischt mit den Fällen, die in Wärme enden.
 */
interface Speicherfall {
  name: string;
  stories: string[];
  form: EnergyForm;
  /** Satzteil nach der Energieart: „im Buch oben auf dem Regal“ */
  ort: string;
  falsch: [string, string];
  hint: string;
  end: string;
  weiter: { frage: string; richtig: string; falsch: { text: string; message: string; tag: string }[]; erklaert: string };
}
const SPEICHERFAELLE: Speicherfall[] = [
  { name: "Buch", stories: ["Du hebst ein Buch auf das oberste Regalbrett und lässt es dort liegen.", "Du legst ein schweres Buch oben auf den Schrank. Es bleibt dort liegen."],
    form: "hoehe", ort: "im Buch oben auf dem Regal", falsch: ["im Regalbrett", "in der Luft im Zimmer"],
    hint: "Wird hier etwas warm, oder wartet die Energie nur?",
    end: "Das Buch liegt hoch oben. Dort steckt die Energie als Höhenenergie im Buch. Nichts reibt, nichts wird warm.",
    weiter: { frage: "Das Buch rutscht vom Regal und fällt. Was geschieht mit der Höhenenergie?", richtig: "Sie wird zu Bewegungsenergie.",
      falsch: [
        { text: "Sie wird zu Spannenergie.", message: "Nichts wird gespannt oder zusammengedrückt. Das Buch fällt und wird schneller.", tag: "Spannenergie" },
        { text: "Sie bleibt Höhenenergie, auch wenn das Buch unten liegt.", message: "Höhenenergie hängt von der Höhe ab. Unten ist sie klein.", tag: "Höhenenergie bleibt" },
        { text: "Sie verschwindet beim Fallen.", message: "Energie verschwindet nie. Sie wird nur in eine andere Energieart umgewandelt.", tag: "verschwunden" },
      ], erklaert: "Beim Fallen wird die Höhenenergie kleiner und die Bewegungsenergie größer." } },
  { name: "Bogen", stories: ["Der Bogen ist gespannt, der Pfeil liegt an der Sehne. Du hältst alles fest.", "Du spannst den Bogen und zielst. Noch lässt du die Sehne nicht los."],
    form: "spann", ort: "im gespannten Bogen", falsch: ["in der Pfeilspitze", "im Köcher"],
    hint: "Wird hier etwas warm, oder wartet die Energie nur?",
    end: "Der Bogen ist verbogen. Dort steckt die Energie als Spannenergie. Solange du festhältst, wird nichts warm.",
    weiter: { frage: "Du lässt die Sehne los. Was geschieht mit der Spannenergie?", richtig: "Sie wird zu Bewegungsenergie des Pfeils.",
      falsch: [
        { text: "Sie bleibt im Bogen, auch wenn die Sehne locker ist.", message: "Ein entspannter Bogen hat keine Spannenergie mehr. Sie ist im Pfeil angekommen.", tag: "bleibt im Bogen" },
        { text: "Sie wird zu chemischer Energie.", message: "Chemische Energie steckt in Stoffen wie Batterie oder Holz, nicht im Bogen.", tag: "chemisch" },
        { text: "Sie verschwindet, sobald du loslässt.", message: "Energie verschwindet nie. Sie wird nur in eine andere Energieart umgewandelt.", tag: "verschwunden" },
      ], erklaert: "Der Bogen entspannt sich und der Pfeil bekommt Bewegungsenergie." } },
  { name: "Taschenlampe", stories: ["Die Taschenlampe liegt ausgeschaltet in der Schublade. Die Batterie ist voll.", "Du hast die Taschenlampe ausgeschaltet. In der Batterie ist noch viel Energie."],
    form: "chemisch", ort: "in der Batterie", falsch: ["im Schalter", "im Lampenglas"],
    hint: "Die Lampe ist aus. Wird dabei etwas warm?",
    end: "Die Lampe ist aus. Die Energie wartet als chemische Energie in der Batterie.",
    weiter: { frage: "Du schaltest die Lampe ein. Was geschieht zuerst mit der Energie der Batterie?", richtig: "Sie wird zu elektrischer Energie.",
      falsch: [
        { text: "Sie wird zu Bewegungsenergie.", message: "Die Lampe bewegt sich nicht. In den Drähten fließt Strom.", tag: "Bewegungsenergie" },
        { text: "Sie wird direkt zu Licht, ohne Strom.", message: "Zuerst fließt Strom (elektrische Energie) zur Lampe. Erst dort entsteht das Licht.", tag: "ohne Strom" },
        { text: "Sie bleibt chemische Energie, auch wenn die Lampe leuchtet.", message: "Wenn die Lampe leuchtet, wird die chemische Energie der Batterie kleiner.", tag: "bleibt chemisch" },
      ], erklaert: "Die Batterie wandelt chemische Energie in elektrische Energie um." } },
  { name: "Stausee", stories: ["Hinter der Staumauer steht das Wasser hoch. Die Schleusen sind zu.", "Der Stausee ist voll. Das Wasser wird von der Mauer gehalten."],
    form: "hoehe", ort: "im Wasser des Stausees", falsch: ["in der Staumauer", "im Fluss unterhalb der Mauer"],
    hint: "Das Wasser steht still. Wird dabei etwas warm?",
    end: "Das Wasser steht hoch. Dort steckt die Energie als Höhenenergie im Wasser des Stausees.",
    weiter: { frage: "Die Schleusen werden geöffnet. Das Wasser stürzt nach unten. Was geschieht mit der Höhenenergie?", richtig: "Sie wird zu Bewegungsenergie des Wassers.",
      falsch: [
        { text: "Sie wird zu Spannenergie in der Staumauer.", message: "Die Mauer wird nicht gespannt. Das Wasser fließt hinunter und wird schneller.", tag: "Spannenergie" },
        { text: "Sie bleibt im See, weil der Stausee voll bleibt.", message: "Das Wasser fließt nach unten. Seine Höhe und damit die Höhenenergie werden kleiner.", tag: "Höhenenergie bleibt" },
        { text: "Sie wird zu chemischer Energie im Wasser.", message: "Chemische Energie steckt in Stoffen wie Batterie oder Holz, nicht im fallenden Wasser.", tag: "chemisch" },
      ], erklaert: "Beim Herabfließen wird die Höhenenergie zu Bewegungsenergie." } },
  { name: "Aufziehauto", stories: ["Du ziehst das Spielzeugauto auf und hältst es noch fest.", "Das Aufziehauto ist ganz aufgezogen. Du hältst es am Boden fest."],
    form: "spann", ort: "in der Feder im Auto", falsch: ["in den Rädern", "im Schlüssel zum Aufziehen"],
    hint: "Das Auto steht still. Wird dabei etwas warm?",
    end: "Die Feder ist zusammengedreht. Dort steckt die Energie als Spannenergie. Solange du festhältst, wird nichts warm.",
    weiter: { frage: "Du lässt das Auto los. Was geschieht mit der Spannenergie?", richtig: "Sie wird zu Bewegungsenergie.",
      falsch: [
        { text: "Sie wird zu chemischer Energie.", message: "Chemische Energie steckt in Stoffen wie Batterie oder Holz. Eine Feder ist nur gespannt.", tag: "chemisch" },
        { text: "Sie wird zu Höhenenergie.", message: "Das Auto fährt waagerecht über den Boden. Seine Höhe ändert sich nicht.", tag: "Höhenenergie" },
        { text: "Sie bleibt in der Feder, auch wenn das Auto fährt.", message: "Die Feder entspannt sich, während das Auto fährt. Ihre Spannenergie wird kleiner.", tag: "bleibt in der Feder" },
      ], erklaert: "Die Feder entspannt sich und das Auto bekommt Bewegungsenergie." } },
  { name: "Holz", stories: ["Neben dem Kamin liegt ein Stapel Holz. Noch brennt nichts.", "Im Schuppen liegt trockenes Brennholz. Es ist kalt und still."],
    form: "chemisch", ort: "im Holz", falsch: ["im Kamin", "in der Luft im Zimmer"],
    hint: "Es brennt noch nichts. Was steckt trotzdem im Holz?",
    end: "Das Holz liegt kalt da. Die Energie steckt als chemische Energie im Holz.",
    weiter: { frage: "Du zündest das Holz an. Was geschieht mit der chemischen Energie?", richtig: "Sie wird zu thermischer Energie und Strahlungsenergie.",
      falsch: [
        { text: "Sie wird zu Höhenenergie.", message: "Das Holz steigt nicht nach oben. Es brennt und wird heiß.", tag: "Höhenenergie" },
        { text: "Sie bleibt im Holz, denn Holz ist ein fester Stoff.", message: "Beim Verbrennen wird die chemische Energie des Holzes kleiner. Das Holz wird zu Asche.", tag: "bleibt im Holz" },
        { text: "Sie wird zu Spannenergie.", message: "Nichts wird gespannt. Das Feuer wärmt und leuchtet.", tag: "Spannenergie" },
      ], erklaert: "Beim Verbrennen wird die chemische Energie zu thermischer Energie und Strahlungsenergie (Wärme und Licht)." } },
];
const FORM_FALSCH: Partial<Record<EnergyForm, { message: string; tag: string }>> = {
  thermisch: { message: "Hier wird nichts warm. Die Energie wartet noch.", tag: "thermisch statt gespeichert" },
  bewegung: { message: "Es bewegt sich nichts. Bewegungsenergie steckt nur in etwas, das sich bewegt.", tag: "Bewegung statt gespeichert" },
  elektrisch: { message: "Hier fließt kein Strom.", tag: "elektrisch statt gespeichert" },
  schall: { message: "Hier klingt nichts. Schallenergie gibt es nur, solange etwas klingt.", tag: "Schall statt gespeichert" },
  strahlung: { message: "Hier leuchtet nichts. Strahlungsenergie gibt es nur, solange etwas leuchtet.", tag: "Strahlung statt gespeichert" },
};
function speicherAufgabe(rng: Rng) {
  const c = pick(rng, SPEICHERFAELLE);
  const wrongForms = sample(rng, (["thermisch", "bewegung", "elektrisch", "schall", "strahlung"] as EnergyForm[]).filter((f) => f !== c.form), 2);
  const formGap = selectOf(rng, [nm(c.form), ...wrongForms.map((f) => nm(f))], nm(c.form), Object.fromEntries(wrongForms.map((f) => [nm(f), { ...FORM_FALSCH[f]! }])));
  const ortGap = selectOf(rng, [c.ort, ...c.falsch, "nirgends mehr"], c.ort, {
    [c.falsch[0]]: { message: `Dort steckt die Energie nicht. ${c.hint}`, tag: "falscher Ort" },
    [c.falsch[1]]: { message: `Dort steckt die Energie nicht. ${c.hint}`, tag: "falscher Ort" },
    "nirgends mehr": { message: "Energie kann nicht verschwinden. Sie muss irgendwo sein.", tag: "verschwunden", why: "Energie kann weder erzeugt noch vernichtet werden.", code: "ende.verschwunden" },
  });
  const next = choice(rng, [
    { text: c.weiter.richtig, ok: true },
    ...c.weiter.falsch.map((w) => ({ text: w.text, message: w.message, detail: { tag: w.tag } })),
  ]);
  return {
    context: `Ende: ${c.name}`,
    intro: [text(pick(rng, c.stories))],
    steps: [
      step(
        "Wo steckt die Energie jetzt? Ergänze den Satz. Wähle jeweils aus der Liste.",
        [text("Die Energie steckt jetzt als ", formGap, " ", ortGap, ".")],
        c.hint,
        [
          line("Am Ende", c.end),
          line("Nicht jede Energie endet als Wärme", "Solange nichts reibt oder bremst, wird nichts warm. Die Energie bleibt gespeichert, bis etwas losgelassen oder eingeschaltet wird."),
        ],
        `Die Energie steckt als ${nm(c.form)} ${c.ort}.`,
      ),
      step(
        `${c.weiter.frage} Tippe die richtige Antwort an.`,
        [next],
        "Die gespeicherte Energie wird weitergegeben, sobald etwas losgelassen oder eingeschaltet wird. Wohin?",
        [line("Die Umwandlung", c.weiter.erklaert)],
        c.weiter.erklaert,
      ),
    ],
  };
}

function woIstDieEnergie(level: Level, rng: Rng) {
  burn(rng, "woist");
  if (level === 1) {
    const b = pickNeu(rng, BODIES, NEU_BODIES, 0.3);
    const ends = pick(rng, b.ends);
    const question = pick(rng, ["Wo ist die Energie jetzt?", "Wohin ist die Energie gegangen?"]);
    const high = { text: `Als Höhenenergie ${b.high}.`, message: "Am Ende ist alles ganz unten. Dort gibt es keine Höhenenergie mehr.", detail: { tag: "Höhenenergie" } };
    const move = { text: "Als Bewegungsenergie, die man nicht sieht.", message: "Am Ende steht alles still, also gibt es keine Bewegungsenergie mehr.", detail: { tag: "Bewegungsenergie" } };
    const spann = b.spann ? { text: b.spann, message: b.spannNein ?? "Am Ende ist nichts mehr gespannt oder zusammengedrückt. Spannenergie steckt dort nicht mehr.", detail: { tag: b.spannTag ?? "Spannenergie" } } : null;
    const wrongSets = b.falsch ? pick(rng, b.falsch) : pick(rng, [[high], [move], [high, move], ...(spann ? [[spann], [high, spann]] : [])]);
    const options = choice(rng, [
      { text: "Als thermische Energie in der Umgebung.", ok: true },
      { text: "Sie ist verschwunden.", message: "Energie verschwindet nie. Sie wird nur in eine andere Energieart umgewandelt.", detail: { tag: "verschwunden", why: "Energie kann weder erzeugt noch vernichtet werden. Am Ende steckt sie in der Umgebung.", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "ende.verschwunden" } },
      ...wrongSets,
    ]);
    return {
      context: `Ende: ${b.who}`,
      steps: [step(
        `${b.who} ${ends}. ${question} Tippe die richtige Antwort an.`,
        [scene({ scene: b.scene, friction: true, status: false, caption: "Spiele die Szene ab und sieh genau hin." }), options],
        b.hinweis ?? "Am Anfang steckt die Energie in der Höhe. Was wird unterwegs ein wenig wärmer?",
        [...heatWorked(b), line("Anschauen", b.anschauen ?? "Spiele die Szene noch einmal ab. Rechts siehst du: Die Säulen für Höhen- und Bewegungsenergie werden kleiner, die für thermische Energie wächst.", [scene({ scene: b.scene, friction: true, showKonten: true })])],
        "Die Energie ist nicht verschwunden: Sie steckt als thermische Energie in der Umgebung.",
      )],
    };
  }
  if (level === 2) {
    if (rng() < 0.4) return speicherAufgabe(rng);
    const e = pick(rng, END_CHAINS.filter((c) => c.levels.includes(2)));
    if (!e.ort || !e.falsch) throw new Error("Ort fehlt: " + e.name);
    const ort = e.ort, falschOrte = e.falsch;
    const formGap = selectOf(rng, [nm("thermisch"), nm("schall"), nm("strahlung"), nm("bewegung")], nm("thermisch"), {
      [nm("schall")]: { message: lastMessage(e, "schall"), tag: e.last === "schall" ? "Schall bleibt" : "Schall zu viel", why: e.last === "schall" ? "Wenn ein Ton verklingt, gibt er seine Energie an die Luft ab. Am Ende ist es thermische Energie." : undefined },
      [nm("strahlung")]: { message: lastMessage(e, "strahlung"), tag: e.last === "strahlung" ? "Strahlung bleibt" : "Strahlung zu viel" },
      [nm("bewegung")]: { message: lastMessage(e, "bewegung"), tag: e.last === "bewegung" ? "Bewegung bleibt" : "Bewegung zu viel" },
    });
    const whereGap = selectOf(rng, [ort, ...falschOrte, "nirgends mehr"], ort, {
      [falschOrte[0]]: { message: `Dort kommt hier keine Energie an. ${e.hint}`, tag: "falscher Ort" },
      [falschOrte[1]]: { message: `Dort kommt hier keine Energie an. ${e.hint}`, tag: "falscher Ort" },
      "nirgends mehr": { message: "Energie kann nicht verschwinden. Sie muss irgendwo sein.", tag: "verschwunden", why: "Energie kann weder erzeugt noch vernichtet werden.", code: "ende.verschwunden" },
    });
    const start = pick(rng, [6, 8, 10, 12]);
    const numberGap: NumberGap = { gap: "number", answer: start, mistakes: Array.from({ length: start * 2 + 1 }, (_, value) => value).filter((value) => value !== start).map((value): NumberMistake =>
      value === 0 ? { value, message: "Null Kästchen hieße: Die Energie ist weg. Energie kann nicht weg sein.", tag: "Energie weg", code: "ende.verschwunden" }
        : value < start ? { value, message: `Am Anfang waren es ${start} Kästchen. Wie viele davon stecken am Ende in der Umgebung?`, tag: "zu wenig" }
          : { value, message: "So viel Energie war am Anfang gar nicht da. Energie kann nicht erzeugt werden.", tag: "zu viel", code: "ende.summe-groesser" }) };
    return {
      context: `Ende: ${e.name}`,
      intro: [frage(pick(rng, e.questions))],
      steps: [
        step(
          "Ergänze den Satz. Wähle jeweils aus der Liste.",
          [{ t: "flow", chain: e.chain, animate: "always" }, text("Am Ende steckt die Energie als ", formGap, " ", whereGap, ".")],
          e.hint,
          [
            line("Die Kette", "Die Kette zeigt, wohin die Energie fließt. Mit dem letzten Pfeil ist die Energie noch nicht zu Ende: Der Ton, das Licht oder die Bewegung wirken weiter."),
            line("Am Ende", `${e.end} Die Energie steckt als **thermische Energie** ${ort}.`, [flowShow(e.chain)]),
          ],
          `Am Ende steckt die Energie als thermische Energie ${ort}.`,
        ),
        step(
          "Rechne in ganzen Kästchen. Tippe die Zahl ein.",
          [text(`Am Anfang stecken ${start} Kästchen Energie in der Kette. Am Ende ist alles still. Wie viele Kästchen Energie stecken jetzt zusammen in der Umgebung? `, numberGap, " Kästchen.")],
          `Am Anfang stecken ${start} Kästchen in der Kette. Kann davon etwas verschwinden, wenn ${e.det} ${e.name} still wird?`,
          [line("Rechnung", `Energie kann weder erzeugt noch vernichtet werden. Die ${start} Kästchen vom Anfang stecken am Ende in der Umgebung.`, [flowShow(e.chain)], [`${start} Kästchen = ${start} Kästchen`])],
          `Alle ${start} Kästchen stecken in der Umgebung.`,
        ),
      ],
    };
  }
  // Stufe 3: den Vorgang in Sätzen beschreiben – oder eine lange Kette bis zum Ende verfolgen
  if (rng() < 0.5) {
    const b = pick(rng, BODIES);
    const startGap = selectOf(rng, [nm("hoehe"), nm("bewegung"), nm("thermisch")], nm("hoehe"), {
      [nm("bewegung")]: { message: `Am Anfang ist ${b.who.charAt(0).toLowerCase()}${b.who.slice(1)} oben und in Ruhe. Die Energie steckt in der Höhe.`, tag: "Start: Bewegung", code: "ende.start-bewegung" },
      [nm("thermisch")]: { message: "Am Anfang ist noch nichts erwärmt. Thermische Energie kommt erst unterwegs dazu.", tag: "Start: thermisch", code: "ende.start-thermisch" },
    });
    const moveGap = selectOf(rng, [nm("bewegung"), nm("chemisch"), nm("strahlung")], nm("bewegung"), {
      [nm("chemisch")]: { message: "Chemische Energie steckt in Batterien oder Holz, nicht in dieser Bewegung.", tag: "chemisch statt Bewegung" },
      [nm("strahlung")]: { message: `Hier leuchtet nichts. Auf dem Weg nach unten wird ${b.who.charAt(0).toLowerCase()}${b.who.slice(1)} schneller.`, tag: "Strahlung statt Bewegung" },
    });
    const heatGap = selectOf(rng, [dat("thermisch"), dat("chemisch"), dat("elektrisch")], dat("thermisch"), {
      [dat("chemisch")]: { message: "Chemische Energie steckt in Stoffen wie Holz. Hier wird etwas ein wenig warm.", tag: "chemisch statt thermisch" },
      [dat("elektrisch")]: { message: "Hier fließt kein Strom. Was wird unterwegs ein wenig warm?", tag: "elektrisch statt thermisch" },
    });
    const endGap = selectOf(rng, ["in der Umgebung", "nirgends mehr", "noch immer in der Höhe"], "in der Umgebung", {
      "nirgends mehr": { message: "Energie verschwindet nie. Sie steckt irgendwo.", tag: "verschwunden", why: "Energie kann weder erzeugt noch vernichtet werden.", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "ende.verschwunden" },
      "noch immer in der Höhe": { message: "Unten steht alles still. Höhenenergie hängt von der Höhe ab, und die ist unten klein.", tag: "Höhenenergie" },
    });
    return {
      context: `Ende: ${b.who}`,
      steps: [
        step(
          `${b.who} ${pick(rng, b.ends)}. Beschreibe den Vorgang: Ergänze die Sätze. Wähle jeweils aus der Liste.`,
          [scene({ scene: b.scene, friction: true, status: false, caption: "Spiele die Szene ab und sieh genau hin." }),
            text("Am Anfang steckt die Energie als ", startGap, ". Während der Bewegung wird sie zu ", moveGap, ". Ein kleiner Teil davon wird jedes Mal zu ", heatGap, ". Am Ende steht alles still, und die ganze Energie steckt ", endGap, ".")],
          "Wohin ist die Energie unterwegs gegangen? Wo steckt sie am Ende?",
          [...heatWorked(b), line("Zum Anschauen", `Spiele die Szene noch einmal ab: Rechts wächst die Säule für die thermische Energie. In der Umgebung heißt hier: ${b.warm}.`, [scene({ scene: b.scene, friction: true, showKonten: true })])],
          "Höhenenergie → Bewegungsenergie, davon jedes Mal ein kleiner Teil → thermische Energie. Am Ende steckt alle Energie in der Umgebung.",
        ),
        step(
          "Ergänze den Satz.",
          [text("Zählt man alle Konten mit (auch das für die thermische Energie), ist die Summe am Ende ", sumGap("auch das Konto für die thermische Energie"), ".")],
          `Wo steckt die Energie am Ende, wenn ${b.who.charAt(0).toLowerCase() + b.who.slice(1)} still steht? Zähle alle Konten zusammen.`,
          [
            line("Die Summe", "Am Anfang steckt alles in einem Konto. Am Ende steckt alles in dem Konto für thermische Energie. Die Summe aller Konten ist gleich."),
            line("Warum", "Energie kann weder erzeugt noch vernichtet werden. Sie wird nur umgewandelt.", [scene({ scene: b.scene, friction: true, showKonten: true })]),
          ],
          "Die Summe bleibt gleich: Energie kann weder erzeugt noch vernichtet werden.",
        ),
      ],
    };
  }
  const e = pick(rng, END_CHAINS.filter((c) => c.levels.includes(3)));
  const lastForm: EnergyForm = e.last;
  const where = choice(rng, [
    { text: `Als thermische Energie in der Umgebung (${e.where}).`, ok: true },
    { text: `Als ${nm(lastForm)}, die noch lange bleibt.`, message: lastMessage(e, lastForm), detail: { tag: `${nm(lastForm)} bleibt` } },
    { text: "Sie ist weg, denn man hört und sieht nichts mehr.", message: "Man bemerkt sie nicht mehr, aber Energie kann nicht verschwinden.", detail: { tag: "Energie weg", why: "Energie kann weder erzeugt noch vernichtet werden.", code: "ende.verschwunden" } },
    { text: "Als chemische Energie in der Luft.", message: "Chemische Energie steckt in Batterien oder Holz, nicht in der Luft.", detail: { tag: "chemisch" } },
  ]);
  return {
    context: `Ende: ${e.name}`,
    intro: [frage(pick(rng, e.questions))],
    steps: [
      step(
        "Wo ist die Energie jetzt? Tippe die richtige Erklärung an.",
        [{ t: "flow", chain: e.chain, animate: "always" }, where],
        e.hint,
        [
          line("Die Kette", "Mit dem letzten Pfeil ist die Kette zu Ende. Der Ton, das Licht oder die Bewegung wirken aber noch weiter, bis nichts mehr zu hören, zu sehen oder zu spüren ist."),
          line("Am Ende", `${e.end} Alles wird ein winziges bisschen wärmer: thermische Energie in der Umgebung.`, [flowShow(e.chain)]),
        ],
        "Am Ende steckt die Energie als thermische Energie in der Umgebung.",
      ),
      step(
        "Ergänze den Satz.",
        [text("Zählt man alles mit (auch die Energie in der Umgebung), ist die Summe am Ende ", sumGap("auch die Energie in der Umgebung"), ".")],
        "Zähle die Energie in der Kette und die Energie in der Umgebung zusammen. Ist das mehr, weniger oder gleich viel wie am Anfang?",
        [
          line("Die Summe", "Am Anfang kommt die Energie in die Kette. Unterwegs und am Ende steckt sie in der Umgebung. Zusammengezählt ist es gleich viel."),
          line("Warum", "Energie kann weder erzeugt noch vernichtet werden, nur umgewandelt.", [flowShow(e.chain)]),
        ],
        "Die Summe bleibt gleich: Energie kann weder erzeugt noch vernichtet werden.",
      ),
    ],
  };
}
export const woIstDieEnergieBlock: BlockDef = { id: "wo-ist-die-energie", levels: [1, 2, 3], generate: woIstDieEnergie };

export const energie4Blocks: BlockDef[] = [abknickendePfeileBlock, erwuenschtBlock, woIstDieEnergieBlock];
