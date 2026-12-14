// Test-Rechner für die Job-Tests (kennzahlen-job.test.ts): Eintrag per Import, im Rechen-Thread über
// ClassComputeDeps.kennzahlenModul. Verhalten über die Auftragsdaten: Teilauftrag `classId` = "test:<modus>:<ms>", Liste
// `optionen.modus` und `optionen.ms`. Modi: schlafen (blockiert den Thread), fehler (wirft), absturz (beendet den Thread).
import { isMainThread } from "node:worker_threads";
import { registerKennzahlenRechner } from "../../kennzahlen/rechner.ts";

const schlafen = (ms: number) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };

function verhalten(modus: string, ms: number) {
  if (modus === "schlafen") schlafen(ms);
  else if (modus === "fehler") throw new Error("Testfehler im Rechner");
  else if (modus === "absturz") { if (isMainThread) throw new Error("Absturz nur im Rechen-Thread"); process.exit(1); }
}

registerKennzahlenRechner({
  klasse(_env, job) {
    const [, modus = "", ms = "0"] = job.classId.startsWith("test:") ? job.classId.split(":") : [];
    verhalten(modus, Number(ms));
    return JSON.stringify({ art: "klasse", classId: job.classId, von: job.range.from });
  },
  liste(_env, kontexte, job) {
    verhalten(String(job.optionen?.modus ?? ""), Number(job.optionen?.ms ?? 0));
    return JSON.stringify({
      art: "liste", gruppe: job.gruppe,
      kinder: [...kontexte.entries()].map(([id, ctx]) => ({ id, name: ctx.students[0]?.name, runden: ctx.data.get(id)?.rounds.length ?? 0, verteilt: ctx.distributed.length })),
    });
  },
});
