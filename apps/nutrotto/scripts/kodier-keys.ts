// Fingerabdrücke der Codier-Übungen (Seeds 1–30): npx tsx scripts/kodier-keys.ts > datei
import { getBlockDef, taskFromSeed, taskKey } from "../src/content/index.ts";
import { KATALOG } from "../src/content/kodier/katalog.ts";

for (const e of KATALOG) {
  const def = getBlockDef(e.id)!;
  for (let seed = 1; seed <= 30; seed++) console.log(`${e.id}\t${seed}\t${taskKey(taskFromSeed(def, 1, seed), def)}`);
}
