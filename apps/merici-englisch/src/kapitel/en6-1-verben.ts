// Verben von en6-1: regelmäßige (mit Schreibregel) und unregelmäßige Formen.

export type Regel = "ed" | "d" | "doppelt" | "ied" | "vokal-y";

export interface Regelverb {
  base: string;
  regel: Regel;
  past: string;
  s: string;
  ing: string;
}

const endetZischend = (b: string) => /(ch|sh|s|x|o)$/.test(b);
const sForm = (b: string) => (/[^aeiou]y$/.test(b) ? `${b.slice(0, -1)}ies` : endetZischend(b) ? `${b}es` : `${b}s`);
const ingForm = (b: string, r: Regel) => (r === "d" ? `${b.slice(0, -1)}ing` : r === "doppelt" ? `${b}${b.slice(-1)}ing` : `${b}ing`);
const pastForm = (b: string, r: Regel) =>
  r === "d" ? `${b}d` : r === "doppelt" ? `${b}${b.slice(-1)}ed` : r === "ied" ? `${b.slice(0, -1)}ied` : `${b}ed`;

const liste: Record<Regel, string> = {
  ed: "walk watch help visit open listen clean cook look ask start want paint jump climb call work talk wash finish brush pick answer wait laugh camp pack rain fix mix snow relax need",
  d: "like love dance move live use arrive close bake smile hope save share decide invite phone skate race",
  doppelt: "stop plan drop hug shop chat clap skip jog nod grab tap hop trip drag slip pat wag zip",
  ied: "try tidy study carry cry hurry copy worry dry fry empty reply",
  "vokal-y": "play stay enjoy spray obey annoy",
};

export const REGELVERBEN: readonly Regelverb[] = (Object.keys(liste) as Regel[]).flatMap((regel) =>
  liste[regel].split(" ").map((base) => ({ base, regel, past: pastForm(base, regel), s: sForm(base), ing: ingForm(base, regel) })),
);

export function regelverb(base: string): Regelverb {
  const v = REGELVERBEN.find((x) => x.base === base);
  if (!v) throw new Error(`Unbekanntes Verb ${base}`);
  return v;
}

export interface Irregverb {
  base: string;
  past: string;
  /** Partizip (dritte Form) */
  pp: string;
  s: string;
  /** falsche regelmäßige Bildung */
  reg: string;
  de: string;
}

const irreg = `go went gone goes goed gehen|see saw seen sees seed sehen|have had had has haved haben|take took taken takes taked nehmen|eat ate eaten eats eated essen|buy bought bought buys buyed kaufen|make made made makes maked machen|come came come comes comed kommen|get got got gets getted bekommen|meet met met meets meeted treffen|write wrote written writes writed schreiben|find found found finds finded finden|give gave given gives gived geben|swim swam swum swims swimmed schwimmen|run ran run runs runned rennen|drink drank drunk drinks drinked trinken|sing sang sung sings singed singen|sleep slept slept sleeps sleeped schlafen|leave left left leaves leaved verlassen|tell told told tells telled erzählen|say said said says sayed sagen|think thought thought thinks thinked denken|bring brought brought brings bringed bringen|catch caught caught catches catched fangen|ride rode ridden rides rided reiten|drive drove driven drives drived fahren|fly flew flown flies flyed fliegen|draw drew drawn draws drawed zeichnen|win won won wins winned gewinnen|lose lost lost loses losed verlieren|sit sat sat sits sitted sitzen|stand stood stood stands standed stehen|wear wore worn wears weared tragen (Kleidung)|know knew known knows knowed wissen|throw threw thrown throws throwed werfen|feel felt felt feels feeled fühlen|build built built builds builded bauen|send sent sent sends sended schicken|hear heard heard hears heared hören|break broke broken breaks breaked zerbrechen|forget forgot forgotten forgets forgetted vergessen|speak spoke spoken speaks speaked sprechen|fall fell fallen falls falled fallen|feed fed fed feeds feeded füttern|keep kept kept keeps keeped behalten`;

export const IRREGVERBEN: readonly Irregverb[] = irreg.split("|").map((z) => {
  const [base, past, pp, s, reg, ...de] = z.split(" ");
  return { base, past, pp, s, reg, de: de.join(" ") };
});

export function irregverb(base: string): Irregverb {
  const v = IRREGVERBEN.find((x) => x.base === base);
  if (!v) throw new Error(`Unbekanntes Verb ${base}`);
  return v;
}
