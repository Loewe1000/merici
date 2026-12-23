// Satzbausteine: sinnvolle Sätze aus Subjekt, Objekt und Prädikat (mit deutscher Übersetzung).
import type { Zufall } from "@app/src/content/sprache/zufall";
import { deutsch, form, gross, n, NOMEN_AO, type Nomen, type Zahl } from "./la6-1-basis";
import { A_VERBEN, E_VERBEN, type Verb } from "./la6-1-verben";

const PERSONEN_NOM = ["puella", "serva", "domina", "filia", "amica", "femina", "ancilla", "discipula", "magistra", "avia", "amicus", "dominus", "servus", "filius", "nuntius", "medicus", "discipulus", "avus", "coquus", "puer"];
export const PERSONEN: readonly Nomen[] = PERSONEN_NOM.map(n);
export const istPerson = (x: Nomen): boolean => PERSONEN.includes(x) && NOMEN_AO.includes(x);

const verb = (inf: string): Verb => [...A_VERBEN, ...E_VERBEN].find((v) => v.inf === inf)!;
const tiere = ["equus", "asinus", "columba", "lupus"];

/** Verb mit den Objekten, die dazu passen. `deutsch`: eigene Formen [er, sie, ich, du, wir, ihr], wenn sie von der Vokabel abweichen */
interface Handlung { verb: Verb; objekte: readonly Nomen[]; deutsch?: readonly string[] }

const h = (inf: string, objekte: readonly string[], deutschFormen?: string): Handlung => ({
  verb: verb(inf),
  objekte: objekte.map(n),
  ...(deutschFormen ? { deutsch: deutschFormen.split(",").map((s) => s.trim()) } : {}),
});

export const HANDLUNGEN: readonly Handlung[] = [
  h("videre", [...PERSONEN_NOM, ...tiere, "villa", "porta", "statua", "epistula", "lucerna", "templum", "theatrum", "monumentum", "donum"]),
  h("vocare", [...PERSONEN_NOM, "equus"]),
  h("salutare", PERSONEN_NOM),
  h("laudare", [...PERSONEN_NOM, "equus"]),
  h("portare", ["epistula", "tabula", "lucerna", "mensa", "sella", "pila", "cibus", "gladius", "rosa", "donum", "poculum", "ovum", "scutum"]),
  h("spectare", ["statua", "villa", "porta", "equus", "asinus", "columba", "ludus", "rosa", "templum", "theatrum", "monumentum"]),
  h("exspectare", PERSONEN_NOM),
  h("timere", ["lupus", "dominus", "domina"]),
  h("intrare", ["villa", "hortus", "templum", "theatrum", "atrium", "cubiculum", "forum", "oppidum"], "betritt, betreten, betrete, betrittst, betreten, betretet"),
];

export interface Satz {
  s: Nomen;
  sz: Zahl;
  o: Nomen;
  oz: Zahl;
  h: Handlung;
}

export const subjekt = (x: Satz): string => form(x.s, "nom", x.sz);
export const objekt = (x: Satz): string => form(x.o, "akk", x.oz);
export const praedikat = (x: Satz): string => x.h.verb.formen[x.sz === "sg" ? 2 : 5];

/** deutsches Prädikat der 3. Person */
const dePraed = (handlung: Handlung, z: Zahl): string =>
  handlung.deutsch ? handlung.deutsch[z === "sg" ? 0 : 1] : handlung.verb.de[z === "sg" ? 2 : 5].split(" ").slice(1).join(" ");

/** Prädikat ohne ausgedrücktes Subjekt: Person 0 bis 5 */
export function dePerson(handlung: Handlung, person: number): string {
  const pronomen = ["ich", "du", "er/sie", "wir", "ihr", "sie"][person];
  if (!handlung.deutsch) return handlung.verb.de[person];
  const [er, sie, ich, du, wir, ihr] = handlung.deutsch;
  return `${pronomen} ${[ich, du, er, wir, ihr, sie][person]}`;
}

/** Übersetzung mit Subjekt; `adverb` steht nach dem Prädikat */
export function uebersetzung(x: Satz, adverb = ""): string {
  return `${gross(deutsch(x.s, "nom", x.sz))} ${dePraed(x.h, x.sz)}${adverb ? ` ${adverb}` : ""} ${deutsch(x.o, "akk", x.oz)}.`;
}

/** Lateinischer Satz; `objektZuerst` stellt das Objekt an den Anfang */
export function latein(x: Satz, objektZuerst = false, adverb = ""): string {
  const teile = objektZuerst ? [objekt(x), subjekt(x), adverb, praedikat(x)] : [subjekt(x), adverb, objekt(x), praedikat(x)];
  return `${gross(teile.filter(Boolean).join(" "))}.`;
}

export interface SatzWahl {
  sz?: Zahl;
  oz?: Zahl;
  /** nur Objekte, die Personen sind */
  person?: boolean;
  /** Neutra als Objekt zulassen (Standard: nein) */
  neutrum?: boolean;
  /** dieses Substantiv nicht verwenden */
  ohne?: readonly Nomen[];
}

export function satz(rng: Zufall, wahl: SatzWahl = {}): Satz {
  const passt = (o: Nomen) => (wahl.neutrum || o.klasse !== "n") && (!wahl.person || PERSONEN.includes(o)) && !wahl.ohne?.includes(o);
  const moeglich = HANDLUNGEN.filter((x) => x.objekte.some(passt));
  const handlung = rng.pick(moeglich);
  const o = rng.pick(handlung.objekte.filter(passt));
  // nie dieselbe Vokabel oder dasselbe Paar (amicus/amica) auf beiden Seiten
  const stamm = (x: Nomen) => x.nom.replace(/(us|um|a)$/, "");
  const s = rng.pick(PERSONEN.filter((p) => stamm(p) !== stamm(o) && !wahl.ohne?.includes(p)));
  return { s, sz: wahl.sz ?? (rng.next() < 0.6 ? "sg" : "pl"), o, oz: wahl.oz ?? (rng.next() < 0.6 ? "sg" : "pl"), h: handlung };
}
