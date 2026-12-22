// Pausierte Übungen fortsetzen, in allen vier Fächern mit demselben Test (Aufruf: npm run test:ui in der App): Die Sitzung liefert nach dem
// Laden dieselbe laufende Aufgabe und zählt weiter. Wie die Runde im Rahmen aussieht (Stand im alten und neuen Format), prüfen
// packages/luecken/src/logic/fortsetzen.test.ts (Mathe, Physik) und src/ui/fortsetzen.test.ts (Informatik, Musik).
import { test } from "node:test";
import assert from "node:assert/strict";
import { blockDefs } from "@app/src/content/blocks/index";
import { BlockSession } from "@app/src/content/session";

test("die Sitzung einer Übung geht nach dem Laden mit derselben Aufgabe weiter und zählt weiter", () => {
  const stride = Math.max(1, Math.floor(blockDefs.length / 25));
  const auswahl = blockDefs.filter((_, i) => i % stride === 0);
  assert.ok(auswahl.length > 5);
  for (const def of auswahl) {
    const session = new BlockSession({ block: def, count: 5, startLevel: def.levels[0], seed: 11 } as never);
    session.next();
    session.record("first" as never);
    const laufend = session.next()!;
    const wieder = BlockSession.restore(def as never, JSON.parse(JSON.stringify(session.snapshot())));
    assert.equal(wieder.items.length, 1, def.id);
    assert.equal((wieder.snapshot().current as { task: { key: string } } | null)?.task.key, (laufend.task as { key: string }).key, def.id);
  }
});
