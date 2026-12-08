// Für merge.test.ts (Abbruch mitten im Lauf): führt zusammenfuehren in einem eigenen Prozess aus, der von außen hart beendet wird.
// npx tsx packages/kern/server/tests/merge-lauf.ts <ordner>
import { zusammenfuehren } from "../merge/zusammenfuehren.ts";
zusammenfuehren({ ordner: process.argv[2], env: process.env, log: (z) => console.log(z) });
console.log("FERTIG");
