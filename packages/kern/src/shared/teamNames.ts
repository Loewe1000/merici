// Zufällige Teamnamen für Challenges (packages/kern/docs/CHALLENGES.md, „Teamnamen und Bilder“): Eigenschaft + Tier, nach Alter gestuft,
// nur aus festen Listen (keine freie Eingabe). Läuft auf Server und Client (keine React-Importe); das Bild zum Tier-Schlüssel
// liefert src/ui/challenge/teamIcons.tsx (lucide-react). Fachliche Wörter (Tiernamen im Plural, Eigenschaften ab Klasse 10) kommen
// aus der Weiche `@app/src/shared/teamWords.app` der App; Eigenschaften für Klasse 5 bis 9 sind fachneutral.
import { teamWords } from "@app/src/shared/teamWords.app";


/** Altersstufe für die Namen */
export type NameTier = "young" | "middle" | "older";

/** 5/6 → young, 7 bis 9 → middle, ab 10 → older */
export function tierOf(grade: number): NameTier {
  return grade <= 6 ? "young" : grade <= 9 ? "middle" : "older";
}

/** Tier-Schlüssel → Pluralform für den Namen (aus der Weiche der App, z. B. „Rechenmäuse“) und Altersstufen, in denen es vorkommt */
const ANIMAL_TIERS: Record<string, NameTier[]> = {
  hase: ["young", "middle", "older"],
  eichhoernchen: ["young", "middle", "older"],
  schildkroete: ["young", "middle", "older"],
  schnecke: ["young", "middle", "older"],
  vogel: ["young", "middle", "older"],
  spatz: ["young", "middle"],
  fisch: ["young", "middle", "older"],
  katze: ["young", "middle", "older"],
  hund: ["young", "middle", "older"],
  kaefer: ["young", "middle", "older"],
};

export const TEAM_ANIMALS: Record<string, { plural: string; tiers: NameTier[] }> = Object.fromEntries(
  Object.entries(ANIMAL_TIERS).map(([key, tiers]) => [key, { plural: teamWords.plurals[key] ?? key, tiers }]),
);

/** Eigenschaften (Adjektiv im Plural mit Artikel „Die …“) je Altersstufe */
export const TEAM_ADJECTIVES: Record<NameTier, string[]> = {
  young: [
    "flinken", "fröhlichen", "bunten", "neugierigen", "mutigen",
    "lustigen", "tapferen", "fleißigen", "hüpfenden", "summenden",
    "strahlenden", "glücklichen", "wirbelnden", "zauberhaften", "freundlichen",
    "quirligen", "spielenden", "singenden", "tanzenden", "kuscheligen",
    "funkelnden", "staunenden", "jubelnden", "lachenden", "sprudelnden",
    "bastelnden",
  ],
  middle: [
    "frechen", "wilden", "coolen", "unschlagbaren", "unaufhaltsamen",
    "rasanten", "furchtlosen", "legendären", "mächtigen", "übermütigen",
    "unbesiegbaren", "dreisten", "lässigen", "entspannten", "krassen",
    "ungeschlagenen", "heimlichen", "blitzenden", "schlagfertigen", "waghalsigen",
    "hartnäckigen", "verwegenen", "angriffslustigen", "turbogeladenen",
  ],
  older: teamWords.older,
};

/**
 * Zufälliger Teamname mit Bild: { name: "Die flinken Rechenmäuse", icon: "maus" }.
 * `taken` = schon vergebene Namen und Tiere dieser Challenge (beides soll sich nicht wiederholen).
 * `random` = Zufallsquelle 0…1 (Standard Math.random).
 */
export function randomTeamName(grade: number, taken: { names: Iterable<string>; icons: Iterable<string> }, random: () => number = Math.random): { name: string; icon: string } {
  const tier = tierOf(grade);
  const usedNames = new Set(taken.names);
  const usedIcons = new Set(taken.icons);
  const pick = <T,>(xs: T[]): T => xs[Math.min(xs.length - 1, Math.floor(random() * xs.length))];
  const keys = Object.keys(TEAM_ANIMALS).filter((k) => TEAM_ANIMALS[k].tiers.includes(tier));
  const adjectives = TEAM_ADJECTIVES[tier];
  const nameOf = (adj: string, key: string) => `Die ${adj} ${TEAM_ANIMALS[key].plural}`;
  // 1. Wunsch: neues Tier und neuer Name; 2. Wunsch: wenigstens neuer Name; sonst irgendeine Kombination
  const freeKeys = keys.filter((k) => !usedIcons.has(k));
  for (const pool of [freeKeys, keys]) {
    if (!pool.length) continue;
    for (let i = 0; i < 20; i++) {
      const key = pick(pool), name = nameOf(pick(adjectives), key);
      if (!usedNames.has(name)) return { name, icon: key };
    }
    const all = pool.flatMap((k) => adjectives.map((a) => ({ name: nameOf(a, k), icon: k }))).filter((c) => !usedNames.has(c.name));
    if (all.length) return pick(all);
  }
  const key = pick(keys);
  return { name: nameOf(pick(adjectives), key), icon: key };
}
