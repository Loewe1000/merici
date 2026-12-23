// Selbsttest des Übersetzers (sprache/luecken.ts): Für jede Übung, Stufe und mehrere Seeds muss die Lückenaufgabe dasselbe sagen wie die
// Sprach-Aufgabe, aus der sie entsteht: gleicher Fingerabdruck wie vor der Umstellung, gleiche Urteile, Rückmeldungen und Fehlercodes, und
// frühere Protokolle und Entwürfe müssen sich ohne Verlust umwandeln lassen.
import type { Task } from "@schule/kern/src/content/exercise";
import { checkGap, checkStep, collectGaps, emptyInput, solutionInput } from "./check";
import { blockDefs } from "./blocks";
import { contentKey, taskFromSeed, taskKey } from "./registry";
import type { LueckenData } from "@schule/luecken/src/adapter";
import type { Content, Step } from "@schule/luecken/src/content/types";
import type { Aufgabe, SpracheLog } from "./sprache/aufgaben";
import { falscheAntwort, richtigeAntwort } from "./sprache/antworten";
import { spracheAufgabeVon, spracheInhaltOf, spracheKeyOf } from "./sprache/defs";
import { alsEingabe, alsEntwurf, alsSpracheLog, alsProtokoll, ausEingabe, fehlerDetail, gemeinsameForm, istOffen, SPRACHE_KIND, teile } from "./sprache/luecken";
import { pruefeAufgabe } from "./sprache/pruefen";
import { spracheSummary } from "./sprache/zusammenfassung";
import { dataKey } from "./registry";

const sortiert = (x: unknown): unknown => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sortiert(v)])) : Array.isArray(x) ? x.map(sortiert) : x);
/** gleicher Inhalt, die Reihenfolge der Felder zählt nicht */
const gleich = (a: unknown, b: unknown) => JSON.stringify(sortiert(a)) === JSON.stringify(sortiert(b));

export function pruefeGemeinsamesFormat(seeds = 12): { fehler: string[]; aufgaben: number; antworten: number } {
  const fehler: string[] = [];
  let aufgaben = 0;
  let antworten = 0;
  for (const def of blockDefs) for (const level of def.levels) for (let s = 1; s <= seeds; s++) {
    const seed = Math.imul(s, 2654435761) >>> 0;
    const wo = `${def.id} St. ${level} Seed ${seed}`;
    const pruefe = (ok: boolean, text: string) => { if (!ok && fehler.length < 200) fehler.push(`${wo}: ${text}`); };
    aufgaben++;
    const task = taskFromSeed(def, level, seed) as Task<LueckenData<Content, Step>>;
    const a = spracheAufgabeVon(task as Task) as Aufgabe | null;
    if (!a) { pruefe(false, "Sprach-Aufgabe nicht wiedergefunden"); continue; }
    pruefe(task.kind === "luecken", "Art ist nicht „luecken“");
    pruefe(task.key === taskKey({ kind: SPRACHE_KIND, data: a as unknown }, { keyOf: (d) => spracheKeyOf(d as Aufgabe) }), "Fingerabdruck hat sich geändert");
    pruefe(contentKey(task as Task, def) === dataKey(SPRACHE_KIND, spracheInhaltOf(a)), "Schlüssel der Wiederholungssperre hat sich geändert");
    const liste = teile(a);
    const { steps } = task.data;
    pruefe(steps.length === liste.length, `${steps.length} Schritte statt ${liste.length}`);
    // frühere Speicherung: gleiche Aufgabe in der gemeinsamen Form
    const frueher: Task = { ...task, kind: SPRACHE_KIND, data: a };
    pruefe(gleich(gemeinsameForm(frueher), { ...task }), "frühere Aufgabe wird anders umgewandelt");
    const loesung = richtigeAntwort(a);
    steps.forEach((step, i) => {
      const teil = liste[i];
      const gaps = collectGaps(step);
      if (gaps.length !== 1) return pruefe(false, `Schritt ${i + 1}: ${gaps.length} Lücken statt einer`);
      const gap = gaps[0];
      const schritt = a.format === "C" ? i : undefined;
      pruefe(!!step.instruction && !!step.hint && step.hintMore?.length === 2 && !!step.explanation, `Schritt ${i + 1}: Text fehlt`);
      pruefe(checkGap(gap, solutionInput(gap)).status === "ok", `Schritt ${i + 1}: Lösung gilt nicht als richtig`);
      pruefe(checkGap(gap, emptyInput(gap)).status === "empty", `Schritt ${i + 1}: leer gilt nicht als leer`);
      const richtig = a.format === "C" ? loesung.schritte![i] : loesung;
      pruefe(checkGap(gap, alsEingabe(teil, richtig)).status === "ok", `Schritt ${i + 1}: richtige Antwort gilt als falsch`);
      // weitere richtige Reihenfolgen: erst die Regel des Fachs (checkStep) lässt sie gelten
      if (teil.format === "R") for (const reihe of teil.auchRichtig ?? []) pruefe(checkStep(step, [alsEingabe(teil, { reihe: [...reihe] })])[0]?.status === "ok", `Schritt ${i + 1}: auchRichtig gilt im Player als falsch`);
      for (let v = 0; v < 8; v++) {
        antworten++;
        const e = falscheAntwort(teil, v);
        const input = alsEingabe(teil, e);
        const p = pruefeAufgabe(teil, e);
        const urteil = checkGap(gap, input);
        const soll = p.richtig ? "ok" : istOffen(p) ? "empty" : "error";
        pruefe(urteil.status === soll, `Schritt ${i + 1}, falsche Antwort ${v}: ${urteil.status} statt ${soll}`);
        pruefe(gleich(ausEingabe(teil, input), e), `Schritt ${i + 1}, falsche Antwort ${v}: Eingabe geht beim Umwandeln verloren`);
        if (urteil.status !== "error" || soll !== "error") continue;
        const d = fehlerDetail(a, p, schritt);
        pruefe(urteil.code === d.code && urteil.tag === d.tag, `Schritt ${i + 1}, falsche Antwort ${v}: Code ${urteil.code} statt ${d.code}`);
        // Zuordnen mit mehreren falschen Paaren: früher stand die Anzahl davor, jetzt sind die falschen Zeilen markiert
        const satz = (p.hinweis ?? "").replace(/^\d+ von \d+ (?:Paaren passen|Kärtchen liegen) nicht(?: richtig)?\. /, "");
        pruefe(urteil.message === satz, `Schritt ${i + 1}, falsche Antwort ${v}: „${urteil.message}“ statt „${satz}“`);
      }
    });
    // früheres Protokoll → neue Form → Textfassung bleibt gleich
    for (const ergebnis of ["first", "failed"] as const) {
      const falsch = a.format === "C" ? { schritte: [falscheAntwort(liste[0], 0)] } : falscheAntwort(a, 0);
      const log: SpracheLog = { v: 1, ergebnis, versuche: ergebnis === "first" ? liste.length : 2, tipps: ergebnis === "first" ? 0 : 2, antwort: ergebnis === "first" ? loesung : falsch };
      const neu = alsProtokoll(a, log);
      pruefe(spracheSummary(a, alsSpracheLog(a, neu)).replace(/; Tipps.*$/, "") === spracheSummary(a, log).replace(/; Tipps.*$/, ""), `Protokoll (${ergebnis}) sagt nach dem Umwandeln etwas anderes`);
    }
    const stand = alsEntwurf(a, a.format === "C" ? { schritte: [loesung.schritte![0]], schritt: 1, versuche: [2, 1], tipps: 1 } : { antwort: falscheAntwort(a, 0), versuche: 1, tipps: 1 });
    pruefe(stand?.stepIdx === (a.format === "C" ? 1 : 0) && (stand.runs.at(-1) as { errors: number }).errors === 1 && stand.hintLevel === 1, "Entwurf einer pausierten Runde geht verloren");
  }
  return { fehler, aufgaben, antworten };
}
