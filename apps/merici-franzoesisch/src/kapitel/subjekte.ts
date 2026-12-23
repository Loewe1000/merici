// Subjekte für être und die Verben auf -er. Stufe 1: Pronomen, Stufe 2: Namen und Nomen, Stufe 3: zusammengesetzt, höflich, mit Zusatz.

export const PERSONEN = ["je", "tu", "il", "nous", "vous", "ils"] as const;
export type Person = (typeof PERSONEN)[number];

export interface Subjekt {
  text: string;
  person: Person;
  /** Pronomen, das dieses Subjekt ersetzt */
  ersatz: string;
  /** deutsche Entsprechung für Tipps, z. B. „einem „wir““ */
  deutsch: string;
  /** Text vor dem Subjekt (höfliche Anrede) */
  anrede: string;
  pronomenSelbst: boolean;
}

const DEUTSCH: Readonly<Record<string, string>> = {
  je: "„ich“", tu: "„du“", il: "„er“", elle: "„sie“ (eine)", on: "„man“ oder „wir“", nous: "„wir“", vous: "„ihr“ oder „Sie“", ils: "„sie“ (mehrere)", elles: "„sie“ (mehrere)",
};

const s = (text: string, person: Person, ersatz: string, anrede = "", pronomenSelbst = false): Subjekt =>
  ({ text, person, ersatz, anrede, pronomenSelbst, deutsch: DEUTSCH[ersatz] });
const p = (text: string, person: Person) => s(text, person, text.toLowerCase(), "", true);

const STUFE1: readonly Subjekt[] = [
  p("Je", "je"), p("Tu", "tu"), p("Il", "il"), p("Elle", "il"), p("On", "il"), p("Nous", "nous"), p("Vous", "vous"), p("Ils", "ils"), p("Elles", "ils"),
];

const STUFE2: readonly Subjekt[] = [
  ...["Tom", "Yanis", "Hugo", "Malik", "Noah", "Mon père", "Mon frère", "Le prof de sport"].map((t) => s(t, "il", "il")),
  ...["Léa", "Amina", "Chloé", "Inès", "Ma mère", "Ma sœur", "La voisine"].map((t) => s(t, "il", "elle")),
  ...["Les garçons", "Mes parents", "Tom et Malik", "Léa et Noah", "Mes copains", "Les enfants", "Hugo et Yanis"].map((t) => s(t, "ils", "ils")),
  ...["Les filles", "Mes sœurs", "Amina et Inès", "Chloé et Sofia", "Les voisines"].map((t) => s(t, "ils", "elles")),
];

const STUFE3: readonly Subjekt[] = [
  ...["Paul et moi", "Ma sœur et moi", "Toi et moi", "Léa et moi", "Mes copains et moi"].map((t) => s(t, "nous", "nous")),
  ...["Toi et Nina", "Toi et ton frère", "Tes parents et toi", "Karim et toi", "Toi et tes copines"].map((t) => s(t, "vous", "vous")),
  ...["Le voisin de mes parents", "Le frère de mes copines", "Le père des filles", "Le prof de mes cousins"].map((t) => s(t, "il", "il")),
  ...["La mère des garçons", "La copine de Tom et Malik"].map((t) => s(t, "il", "elle")),
  ...["Les parents de Sofia", "Les copains de Léa", "Le père et le fils", "Nina et ses frères", "Les amis de mon frère"].map((t) => s(t, "ils", "ils")),
  ...["Les copines d’Hugo", "Les sœurs de Karim", "Amina et sa mère"].map((t) => s(t, "ils", "elles")),
  s("vous", "vous", "vous", "Madame Petit, ", true),
  s("vous", "vous", "vous", "Monsieur Roux, ", true),
];

/** Subjekte einer Stufe für eine Person (Stufe 2 kennt nur er/sie und Mehrzahl) */
export function subjekte(stufe: 1 | 2 | 3, person: Person): readonly Subjekt[] {
  const liste = (stufe === 1 ? STUFE1 : stufe === 2 ? STUFE2 : STUFE3).filter((x) => x.person === person);
  return liste.length ? liste : STUFE1.filter((x) => x.person === person);
}
