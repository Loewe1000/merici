// Gemeinsame Bausteine der Übungen zum Kapitel „Energie“ (Physik Klasse 7): Geräte mit Ein- und Ausgang, Ketten aus dem Unterricht
// (MATERIAL-ENERGIE-7.md, 3.3–3.6), Hinweise zu den Stolpersteinen und kleine Zufallshelfer. Keine eigenen Aufgaben.
// Fachsprache wie im Unterricht: nie „Lichtenergie“, „Lageenergie“, „Wärmeenergie“, „Elektroenergie“, „verbraucht“, „geht verloren“.
import { deviceSelect, energySelect } from "../flow";
import { ENERGY_FORMS, energyName } from "../physik/energie";
import type { SceneId } from "../physik/scenes";
import { energiesAt } from "../physik/sims";
import type { Content, EnergyForm, FlowBox, FlowContent, Inline, MistakeDetail, Rng, SelectGap, Step, WorkedLine } from "../types";
import { GERAETE_TABELLE, SPEICHER, type GeraetDef, type GeraetKey } from "./energie-geraete";
import { shuffled } from "./util-common";

export { shuffled };
export const E = energyName;
/** Dativ ohne Artikel: „mit thermischer Energie“, „mit Bewegungsenergie“ */
export const dat = (form: EnergyForm): string => energyName(form).replace(/^(\w+)e Energie$/, "$1er Energie");
export type Flow = FlowContent;

export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
export const sample = <T,>(rng: Rng, items: readonly T[], n: number): T[] => shuffled(rng, items).slice(0, n);
export const between = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export { BURN, burn } from "./energie-zufall";

/** alle neun Energiearten (Kernenergie nur als Wort) */
export const FORMS: readonly EnergyForm[] = ENERGY_FORMS;
/** die acht Energiearten, die in Geräten und Szenen vorkommen */
export const FORMS8: readonly EnergyForm[] = ENERGY_FORMS.filter((form) => form !== "kern");

/** Zeile des Lösungswegs */
export const line = (title: string, text: string, show?: Content[], calc?: string[]): WorkedLine => ({ title, text, ...(calc ? { calc } : {}), ...(show ? { show } : {}) });

export function step(instruction: string, content: Content[], hint: string, explanation: string, extra: Partial<Step> = {}): Step {
  return { instruction, content, hint, explanation, ...extra };
}

export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

/** Aufzählung: „a“, „a und b“, „a, b und c“ */
export function listWords(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return items.slice(0, -1).join(", ") + " und " + items[items.length - 1];
}

/** Anfang groß: „elektrische Energie“ → „Elektrische Energie“ */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// Geräte

export interface Glied {
  name: string;
  sub?: string;
  storage?: boolean;
  /** Bildkennung, "" = kein Bild; fehlt = aus dem Namen */
  picture?: string;
  /** Energie an die Umgebung */
  env?: EnergyForm[];
}

/** Gerät mit Ein- und Ausgang (für Wandler-Auswahl und Fehlerhinweise) */
export interface GeraetIO { in: EnergyForm; out: EnergyForm }

/** Was die Wandler aufnehmen und abgeben (nur die nutzbare Energie, ohne Umgebung), abgeleitet aus der gemeinsamen Geräte-Tabelle */
export const IO: Record<string, GeraetIO> = Object.fromEntries(Object.values(GERAETE_TABELLE).map((g) => [g.name, { in: g.from, out: g.to }]));

const DET = { der: "Der", die: "Die", das: "Das" } as const;
/** Artikel (Nominativ) der Geräte und Speicher, abgeleitet aus der Geräte-Tabelle (dazu einige Dinge, die in Ketten vorkommen) */
export const ART: Record<string, string> = {
  ...Object.fromEntries(Object.values(GERAETE_TABELLE).map((g) => [g.name, DET[g.det]])),
  ...Object.fromEntries(Object.values(SPEICHER).map((g) => [g.name, DET[g.det]])),
  Kugel: "Die", Wasserkocher: "Der", Toaster: "Der", Luftballon: "Der", "erwärmte Luft": "Die", Handy: "Das", "Handy-Akku": "Der", Autobatterie: "Die",
  Powerbank: "Die", "E-Bike-Akku": "Der", "Laptop-Akku": "Der", Holzscheit: "Das", Wärmflasche: "Die", Schokoriegel: "Der", Gummimotor: "Der", Schleuder: "Die",
  Gummiband: "Das", Kreisel: "Der", Kohle: "Die", "Taschenlampen-Batterie": "Die", Hochbehälter: "Der", Fahrradreifen: "Der", Uhrgewicht: "Das", Rücklicht: "Das", Sprungtuch: "Das", Bildschirm: "Der", Schaukel: "Die", Skaterin: "Die", Achterbahnwagen: "Der", Gitarre: "Die", Lagerfeuer: "Das", Feuerwerksrakete: "Die", Blitz: "Der", Gasflamme: "Die",
};
export const withArt = (name: string) => `${ART[name] ?? "Der"} ${name}`;

/** Pfeile links und rechts vom Kästchen (für Rückmeldungen, die den Pfeil nennen, der nicht passt) */
export interface ArrowCtx { left?: EnergyForm | EnergyForm[]; right?: EnergyForm | EnergyForm[]; /** das gesuchte Gerät, wenn bekannt (die Rückmeldung nennt es nie, nur ob die Wahl das Gegenteil macht) */ answer?: string }
const firstForm = (x: EnergyForm | EnergyForm[] | undefined): EnergyForm | undefined => (Array.isArray(x) ? x[0] : x);

/**
 * Meldung zu einem falsch gewählten Wandler: nennt den Pfeil, der nicht passt (mit `ctx`), sonst, was das Gerät tut.
 * Ein Wandler passt, wenn er aufnimmt, was der Pfeil davor zeigt, und abgibt, was der Pfeil danach zeigt.
 */
export function deviceMistake(option: string, ctx: ArrowCtx = {}): { option: string; message: string; tag: string; code?: string } | null {
  const io = IO[option];
  if (!io) return null;
  const who = withArt(option);
  const left = firstForm(ctx.left), right = firstForm(ctx.right);
  const doing = `${who} nimmt ${energyName(io.in)} auf und gibt ${energyName(io.out)} ab.`;
  const specific = left !== undefined && left !== io.in
    ? `Der Pfeil davor zeigt ${energyName(left)}. ${who} nimmt aber ${energyName(io.in)} auf.`
    : right !== undefined && right !== io.out
      ? `Der Pfeil danach zeigt ${energyName(right)}. ${who} gibt aber ${energyName(io.out)} ab.`
      : doing;
  if (option === "Generator" || option === "Dynamo" || option === "Elektromotor")
  {
    // Ohne Pfeile daneben: nie den Namen des gesuchten Geräts nennen („Gegenstück zum Generator“ verriete die Lösung). Wer das Gegenteil macht, bekommt die Frage nach der Energieart, die das gesuchte Gerät aufnimmt.
    const ans = ctx.answer ? IO[ctx.answer] : undefined;
    const gegenteil = !!ans && ans.in === io.out && ans.out === io.in;
    const neutral = `${who} macht aus ${dat(io.in)} ${energyName(io.out)}. Prüfe, ob das hier gebraucht wird: Was geht in das Kästchen hinein, was soll herauskommen?`;
    const message = left !== undefined || right !== undefined ? specific
      : gegenteil ? `${who} macht aus ${dat(io.in)} ${energyName(io.out)}. Das ist das Gegenteil von dem, was hier gebraucht wird. Welcher Wandler nimmt ${energyName(io.out)} auf?`
        : neutral;
    return { option, message, tag: "Motor ↔ Generator", code: "ener.motor-generator" };
  }
  return { option, message: specific, tag: "falscher Wandler" };
}

/** Kästchen-Lücke mit Fehlerhinweisen zu allen Optionen, die wir kennen */
export function deviceGap(answer: string, options: string[], ctx: ArrowCtx = {}): SelectGap {
  const mistakes = options.filter((o) => o !== answer).map((o) => deviceMistake(o, ctx)).filter((m): m is NonNullable<typeof m> => !!m);
  return deviceSelect(answer, options, mistakes);
}

/** Glied aus der Geräte-Tabelle: Name, Bild, Umgebung */
/** Schall-Regel: Bei Generator, Dynamo, Pumpe und Wasserrad wird nie ein Schallpfeil an die Umgebung gezeichnet (energie-45-util.ts) */
const SCHALL_NIE: readonly string[] = ["Generator", "Dynamo", "Pumpe", "Wasserrad"];
const dev = (key: GeraetKey): Glied => {
  const g: GeraetDef = GERAETE_TABELLE[key];
  const env = SCHALL_NIE.includes(g.name) ? g.env.filter((f) => f !== "schall") : [...g.env];
  return { name: g.name, ...(g.sub ? { sub: g.sub } : {}), ...(g.picture !== undefined ? { picture: g.picture } : {}), ...(env.length ? { env } : {}) };
};
/** Speicher-Glied (doppelter Rand); `sub` zeigt Laden oder Abgeben */
const store = (key: keyof typeof SPEICHER, sub?: string): Glied => {
  const s: { name: string; picture?: string } = SPEICHER[key];
  return { name: s.name, ...(sub ? { sub } : {}), storage: true, ...(s.picture !== undefined ? { picture: s.picture } : {}) };
};

export const G = {
  solarzelle: dev("solarzelle"),
  motor: dev("motor"),
  generator: dev("generator"),
  dynamo: dev("dynamo"),
  lampe: dev("gluehlampe"),
  led: dev("led"),
  lautsprecher: dev("lautsprecher"),
  herdplatte: dev("herdplatte"),
  heizplatte: dev("heizplatte"),
  ventilator: dev("ventilator"),
  pumpe: dev("pumpe"),
  kerze: dev("kerze"),
  muskel: dev("muskel"),
  windkraft: dev("windkraft"),
  wasserrad: dev("wasserrad"),
  feder: dev("feder"),
  gong: dev("gong"),
  glocke: dev("glocke"),
  auto: dev("auto"),
  windrad: dev("windrad"),
  windraedchen: dev("windraedchen"),
  batterie: store("batterie"),
  akkuLaden: store("akku", "(wird geladen)"),
  akkuAbgeben: store("akku", "(gibt ab)"),
  federLaden: store("feder", "(wird gespannt)"),
  federAbgeben: store("feder", "(gibt ab)"),
  wasserturm: store("wasserturm"),
  bogenLaden: store("bogen", "(wird gespannt)"),
  bogenAbgeben: store("bogen", "(schießt)"),
  spieluhrLaden: store("spieluhr", "(wird aufgezogen)"),
  spieluhrAbgeben: store("spieluhr", "(spielt)"),
  stauseeLaden: store("stausee", "(wird gefüllt)"),
  stauseeAbgeben: store("stausee", "(gibt ab)"),
  luft: { name: "erwärmte Luft", sub: "(steigt auf)" },
  wasserkocher: dev("wasserkocher"),
  foehn: dev("foehn"), toaster: dev("toaster"), buegeleisen: dev("buegeleisen"), heizluefter: dev("heizluefter"), mixer: dev("mixer"),
  akkuschrauber: dev("akkuschrauber"), elektroauto: dev("elektroauto"), taschenlampe: dev("taschenlampe"), radio: dev("radio"),
  fernseher: dev("fernseher"), mikrofon: dev("mikrofon"), pflanze: dev("pflanze"), gasherd: dev("gasherd"), heizkessel: dev("heizkessel"),
  rakete: dev("rakete"), turbine: dev("turbine"), automotor: dev("automotor"),
  kugel: { name: "Kugel", picture: "" },
} satisfies Record<string, Glied>;

/** FlowBox aus einem Glied (env leer = weglassen) */
export function boxOf(g: Glied, over: Partial<FlowBox> = {}): FlowBox {
  return {
    name: g.name,
    ...(g.sub ? { sub: g.sub } : {}),
    ...(g.storage ? { storage: true } : {}),
    ...(g.picture !== undefined ? { picture: g.picture } : {}),
    ...(g.env && g.env.length ? { env: [...g.env] } : {}),
    ...over,
  };
}

// ---------------------------------------------------------------------------
// Ketten aus dem Unterricht

export interface Kette {
  id: string;
  /** Situation in einem Satz (Du-Form-tauglich, ohne Lösung) */
  text: string;
  /** frühere Fassung von `text` (nur für den Fingerabdruck, wenn der Wortlaut später geändert wurde) */
  keyText?: string;
  /** kurzer Name für den Kontext */
  ctx: string;
  /** arrows.length = glieder.length + 1; das letzte darf eine Liste sein */
  arrows: (EnergyForm | EnergyForm[])[];
  glieder: Glied[];
}

export const KETTEN: Kette[] = [
  { id: "taschenlampe", ctx: "Taschenlampe", text: "Eine Taschenlampe mit Batterie leuchtet.", arrows: ["chemisch", "elektrisch", "strahlung"], glieder: [G.batterie, G.lampe] },
  { id: "kurbellampe", ctx: "Kurbellampe", text: "Du kurbelst eine Taschenlampe mit Dynamo.", arrows: ["chemisch", "bewegung", "elektrisch", "strahlung"], glieder: [G.muskel, G.dynamo, G.lampe] },
  { id: "fahrrad", ctx: "Fahrrad", text: "Beim Radfahren leuchtet das Licht, das ein Dynamo mit elektrischer Energie versorgt.", arrows: ["chemisch", "bewegung", "elektrisch", "strahlung"], glieder: [G.muskel, G.dynamo, G.lampe] },
  { id: "solarauto", ctx: "Solarauto", text: "Ein Solarauto fährt einen Berg hinauf.", arrows: ["strahlung", "elektrisch", "bewegung", "hoehe"], glieder: [G.solarzelle, G.motor, G.auto] },
  { id: "kraftwerk", ctx: "Wasserkraftwerk", text: "Ein Wasserkraftwerk liefert Strom für eine Herdplatte.", arrows: ["hoehe", "bewegung", "elektrisch", "thermisch"], glieder: [G.wasserrad, G.generator, G.herdplatte] },
  { id: "windakku", ctx: "Windkraftanlage mit Akku", text: "Eine Windkraftanlage lädt einen Akku. Später leuchtet damit eine LED.", arrows: ["bewegung", "elektrisch", "chemisch", "elektrisch", "strahlung"], glieder: [G.windkraft, G.akkuLaden, G.akkuAbgeben, G.led] },
  { id: "solarventilator", ctx: "Solarventilator", text: "Ein Ventilator wird von einer Solarzelle betrieben.", arrows: ["strahlung", "elektrisch", "bewegung"], glieder: [G.solarzelle, G.ventilator] },
  { id: "solarlampe", ctx: "Solarzelle und LED", text: "Eine Solarzelle lässt eine LED leuchten.", arrows: ["strahlung", "elektrisch", "strahlung"], glieder: [G.solarzelle, G.led] },
  { id: "radio", ctx: "Radio mit Batterie", text: "Ein Radio mit Batterie spielt Musik.", arrows: ["chemisch", "elektrisch", "schall"], glieder: [G.batterie, G.lautsprecher] },
  { id: "aufziehauto", ctx: "Aufziehauto", text: "Du ziehst ein Spielzeugauto auf, dann fährt es los.", arrows: ["chemisch", "bewegung", "spann", "bewegung"], glieder: [G.muskel, G.federLaden, G.federAbgeben] },
  { id: "kurbellautsprecher", ctx: "Handgenerator mit Lautsprecher", text: "Du kurbelst einen Handgenerator. Er betreibt einen kleinen Lautsprecher.", arrows: ["chemisch", "bewegung", "elektrisch", "schall"], glieder: [G.muskel, G.generator, G.lautsprecher] },
  { id: "wasserlampe", ctx: "Wasserkraftwerk mit Lampe", text: "Ein Wasserkraftwerk lässt eine Lampe leuchten.", arrows: ["hoehe", "bewegung", "elektrisch", "strahlung"], glieder: [G.wasserrad, G.generator, G.lampe] },
  { id: "kurbelherd", ctx: "Handgenerator mit Herdplatte", text: "Du kurbelst einen Handgenerator. Er heizt eine kleine Herdplatte.", arrows: ["chemisch", "bewegung", "elektrisch", "thermisch"], glieder: [G.muskel, G.generator, G.herdplatte] },
  { id: "solarakku", ctx: "Solarradio mit Akku", text: "Eine Solarzelle lädt einen Akku. Mit ihm spielt ein Radio Musik.", arrows: ["strahlung", "elektrisch", "chemisch", "elektrisch", "schall"], glieder: [G.solarzelle, G.akkuLaden, G.akkuAbgeben, G.lautsprecher] },
  { id: "bogen", ctx: "Bogen", text: "Du spannst einen Bogen und schießt einen Pfeil ab.", arrows: ["chemisch", "bewegung", "spann", "bewegung"], glieder: [G.muskel, G.bogenLaden, G.bogenAbgeben] },
  { id: "spieluhr", ctx: "Spieluhr", text: "Du ziehst eine Spieluhr auf. Danach spielt sie eine Melodie.", arrows: ["chemisch", "bewegung", "spann", "schall"], glieder: [G.muskel, G.spieluhrLaden, G.spieluhrAbgeben] },
  { id: "windlampe", ctx: "Windkraftanlage mit LED", text: "Eine Windkraftanlage lässt eine LED leuchten.", arrows: ["bewegung", "elektrisch", "strahlung"], glieder: [G.windkraft, G.led] },
  { id: "batteriemotor", ctx: "Spielzeugauto mit Batterie", text: "Ein Spielzeugauto mit Batterie fährt los.", arrows: ["chemisch", "elektrisch", "bewegung"], glieder: [G.batterie, G.motor] },
  { id: "batterieventilator", ctx: "Ventilator mit Batterie", text: "Ein kleiner Ventilator läuft mit Batterie.", arrows: ["chemisch", "elektrisch", "bewegung"], glieder: [G.batterie, G.ventilator] },
  { id: "solarheiz", ctx: "Solarzelle und Heizplatte", text: "Eine Solarzelle heizt eine kleine Heizplatte.", arrows: ["strahlung", "elektrisch", "thermisch"], glieder: [G.solarzelle, G.heizplatte] },
  { id: "handpumpe", ctx: "Handpumpe", text: "Du pumpst mit einer Handpumpe Wasser in einen hoch stehenden Eimer.", arrows: ["chemisch", "bewegung", "hoehe"], glieder: [G.muskel, G.pumpe] },
  { id: "glocke", ctx: "Glocke", text: "Du schlägst mit der Hand gegen eine Glocke. Sie klingt.", arrows: ["chemisch", "bewegung", "schall"], glieder: [G.muskel, G.glocke] },
  { id: "kurbelventilator", ctx: "Handgenerator mit Ventilator", text: "Du kurbelst einen Handgenerator. Er treibt einen Ventilator an.", arrows: ["chemisch", "bewegung", "elektrisch", "bewegung"], glieder: [G.muskel, G.generator, G.ventilator] },
  { id: "solargarten", ctx: "Solar-Gartenlampe", text: "Tagsüber lädt eine Solarzelle einen Akku. Abends leuchtet damit eine Gartenlampe.", arrows: ["strahlung", "elektrisch", "chemisch", "elektrisch", "strahlung"], glieder: [G.solarzelle, G.akkuLaden, G.akkuAbgeben, G.led] },
  { id: "kerzenantrieb", ctx: "Kerzenantrieb", text: "Eine Kerze brennt unter einem Heißluft-Windrädchen. Das Heißluft-Windrädchen dreht sich.", keyText: "Eine Kerze brennt unter einem Windrad. Das Windrad dreht sich.", arrows: ["chemisch", "thermisch", "bewegung"], glieder: [{ ...G.kerze, env: ["strahlung"] }, G.windrad] },
  { id: "pumpspeicher", ctx: "Pumpspeicher", text: "Ein Elektromotor treibt eine Pumpe an, die einen Stausee füllt. Später treibt das Wasser über ein Wasserrad einen Generator an.", arrows: ["elektrisch", "bewegung", "hoehe", "hoehe", "hoehe", "bewegung", "elektrisch"], glieder: [G.motor, G.pumpe, G.stauseeLaden, G.stauseeAbgeben, G.wasserrad, G.generator] },
];

export const kette = (id: string): Kette => KETTEN.find((k) => k.id === id) as Kette;

/** Situationstext der Kette als Inhalt; bei geändertem Wortlaut bleibt die frühere Fassung der Fingerabdruck (keyAs) */
export const kText = (k: Kette): Content => (k.keyText !== undefined ? ({ ...text(k.text), keyAs: [text(k.keyText)] } as Content) : text(k.text));

/** Pfeil i als feste Energieart(en) */
export const arrowOf = (k: Kette, i: number): EnergyForm | EnergyForm[] => k.arrows[i];

/** Kette ohne Lücken */
export function chainOf(k: Kette): FlowContent["chain"] {
  const out: FlowContent["chain"] = [];
  k.glieder.forEach((g, i) => { out.push(k.arrows[i], boxOf(g)); });
  out.push(k.arrows[k.glieder.length]);
  return out;
}

/** Diagramm ohne Lücken (Anzeige) */
export const flowOf = (k: Kette, animate: FlowContent["animate"] = "always"): Content => ({ t: "flow", animate, chain: chainOf(k) });

// ---------------------------------------------------------------------------
// Fehlerhinweise zu den Stolpersteinen (MATERIAL 3.3–3.6)

/** Fehlerhinweis zu einer Energieart-Option (für energySelect) */
export type NM = { option: EnergyForm; message: string } & MistakeDetail;
type Mk = NM;

/**
 * Hinweise für eine Pfeil-Lücke: Pfeil i der Kette k, angebotene Optionen. Ein Hinweis nennt, was der Fehler bedeutet,
 * und verrät die Antwort nur dort, wo es eine Fachaussage ist (Batterie speichert chemische Energie).
 */
export function arrowMistakes(k: Kette, i: number, options: readonly EnergyForm[]): Mk[] {
  const a = k.arrows[i];
  if (Array.isArray(a)) return [];
  const left = i > 0 ? k.glieder[i - 1] : undefined;
  const right = i < k.glieder.length ? k.glieder[i] : undefined;
  const prev = i > 0 ? k.arrows[i - 1] : undefined;
  const next = i < k.arrows.length - 1 ? k.arrows[i + 1] : undefined;
  const out: Mk[] = [];
  for (const o of options) {
    if (o === a) continue;
    if (left?.storage && left.name !== "Akku" && left.sub?.startsWith("(wird") && right?.storage && o === prev && a !== prev)
      out.push({ option: o, tag: "Energie, die hineinfließt", code: "ener.speicher-hinein", message: "Diese Energie fließt in den Speicher hinein. Gesucht ist die Energie, die im Speicher steckt." });
    else if (left?.storage && left.sub && !left.sub.startsWith("(wird") && o === prev && a !== prev)
      out.push({ option: o, tag: "gespeicherte Art", message: "Das steckt im Speicher. Gesucht ist die Energie, die der Speicher jetzt abgibt." });
    else if ((left?.name === "Akku" && left.sub === "(wird geladen)") && a === "chemisch" && o === "elektrisch")
      out.push({ option: o, tag: "Speicherart", code: "ener.akku-elektrisch", message: "Ein Akku speichert chemische Energie. Beim Laden und beim Abgeben wird umgewandelt." });
    else if ((right?.name === "Batterie") && i === 0 && o === "elektrisch")
      out.push({ option: o, tag: "Batterie ↔ Strom", code: "ener.batterie-elektrisch", message: "Eine Batterie speichert chemische Energie. Elektrische Energie gibt sie erst ab." });
    else if ((left?.name === "Dynamo" || left?.name === "Generator") && o === "thermisch" && a === "elektrisch")
      out.push({ option: o, tag: "thermisch statt elektrisch", code: "ener.dynamo-lampe", message: `Seine thermische Energie geht nebenbei als gestrichelter Pfeil an die Umgebung. Was bekommt der nächste Kasten vom ${left.name}?` });
    else if (o === "thermisch" && a !== "thermisch" && !(right?.storage || left?.storage))
      out.push({ option: o, tag: "thermisch statt genutzter Art", code: "ener.thermisch-statt", message: "Am Pfeil steht die Energie, die vom einen Kasten zum nächsten fließt. Ist das hier thermische Energie?" });
    else if (prev !== undefined && o === prev && !Array.isArray(prev) && !(left?.storage))
      out.push({ option: o, tag: "nicht umgewandelt", code: "ener.nicht-gewandelt", message: "Das Gerät wandelt die Energie in eine andere Art um. Diese Art steht schon auf dem Pfeil davor." });
    else if (next !== undefined && o === next && !Array.isArray(next) && !(right?.storage))
      out.push({ option: o, tag: "zu weit gedacht", code: "ener.zu-weit", message: "Das gibt erst der Kasten rechts ab. Gesucht ist die Energie, die er aufnimmt." });
    else if (a === "hoehe" && o === "bewegung")
      out.push({ option: o, tag: "Höhenenergie übersehen", code: "ener.hoehe-bewegung", message: "Das Wasser oben bewegt sich noch nicht. Warum hat es trotzdem Energie?" });
    else if (a === "spann" && o === "bewegung")
      out.push({ option: o, tag: "Spannenergie als Bewegung", code: "ener.spann-bewegung", message: "Die Feder ist zwar gespannt, bewegt sich aber noch nicht. Woran erkennst du trotzdem, dass Energie in ihr steckt?" });
    else if (a === "chemisch" && o === "thermisch" && (right?.name === "Muskel" || right?.name === "Kerze"))
      out.push({ option: o, tag: "Nahrung/Brennstoff", message: "Muskel und Kerze brauchen zuerst Nahrung oder Wachs. Welche Energie steckt darin?" });
  }
  return out;
}

/** Pfeil-Lücke aus der Kette: Pfeil i als Auswahl aus options (die Antwort wird ergänzt), Reihenfolge gemischt */
export function arrowGap(k: Kette, i: number, options: readonly EnergyForm[], rng: Rng): SelectGap {
  const a = k.arrows[i] as EnergyForm;
  const opts = shuffled(rng, options.includes(a) ? options : [...options, a]);
  return energySelect(a, opts, arrowMistakes(k, i, opts));
}

/** zufällige Optionen: die Antwort, dazu `extra` verschiedene aus der Menge, bevorzugt die Nachbarpfeile (typische Verwechslungen) */
export function formOptions(rng: Rng, answer: EnergyForm, count: number, prefer: readonly EnergyForm[] = [], pool: readonly EnergyForm[] = FORMS8): EnergyForm[] {
  const chosen: EnergyForm[] = [answer];
  for (const f of shuffled(rng, prefer)) if (chosen.length < count && !chosen.includes(f) && f !== answer) chosen.push(f);
  for (const f of shuffled(rng, pool)) if (chosen.length < count && !chosen.includes(f)) chosen.push(f);
  return chosen;
}

/** Bewegungsszene (nur Darstellung) */
export const scene = (id: SceneId, focus?: string, extra: Record<string, unknown> = {}): Content => ({ t: "bewegung", scene: id, ...(focus ? { focus } : {}), ...extra } as Content);

/** Energiearten, die an einer Stelle einer Szene vorkommen (Konten H, B, S, C > 0), in der Reihenfolge Höhe, Bewegung, Spann */
export function formsAt(sceneId: SceneId, mark: string): EnergyForm[] {
  const e = energiesAt(sceneId, mark) ?? {};
  const out: EnergyForm[] = [];
  if ((e.H ?? 0) > 0.05) out.push("hoehe");
  if ((e.B ?? 0) > 0.05) out.push("bewegung");
  if ((e.S ?? 0) > 0.05) out.push("spann");
  if ((e.C ?? 0) > 0.05) out.push("chemisch");
  return out;
}

// ---------------------------------------------------------------------------
// Auswahl mit Fehlerhinweisen

export interface Msg { message: string; tag?: string; code?: string }
/** Eine Antwortmöglichkeit: ok = richtig; wrong = Hinweis, wenn sie fälschlich gewählt wird; missing = Hinweis, wenn sie (Mehrfachauswahl) fehlt */
export interface Opt { label: string; ok: boolean; wrong?: Msg; missing?: Msg }

type ChoiceNode = Extract<Content, { t: "choice" }>;

/** Auswahl-Knoten (Reihenfolge gemischt); bei Einfachauswahl genau eine richtige Option */
export function choiceOf(rng: Rng, opts: readonly Opt[], multiple = false): ChoiceNode {
  const list = shuffled(rng, opts);
  const mistakes: NonNullable<ChoiceNode["mistakes"]> = [];
  list.forEach((o, option) => {
    const m = o.ok ? (multiple ? o.missing : undefined) : o.wrong;
    if (m) mistakes.push({ option, message: m.message, ...(m.tag ? { tag: m.tag } : {}), ...(m.code ? { code: m.code } : {}) });
  });
  return { t: "choice", options: list.map((o) => o.label), answer: list.flatMap((o, i) => (o.ok ? [i] : [])), ...(multiple ? { multiple: true } : {}), ...(mistakes.length ? { mistakes } : {}) };
}

/** Auswahl-Lücke im Text (Reihenfolge gemischt), genau eine richtige Option */
export function selectOf(rng: Rng, opts: readonly Opt[]): SelectGap {
  const list = shuffled(rng, opts);
  const mistakes = list.flatMap((o, option) => (!o.ok && o.wrong ? [{ option, message: o.wrong.message, ...(o.wrong.tag ? { tag: o.wrong.tag } : {}), ...(o.wrong.code ? { code: o.wrong.code } : {}) }] : []));
  return { gap: "select", options: list.map((o) => o.label), answer: list.findIndex((o) => o.ok), ...(mistakes.length ? { mistakes } : {}) };
}
