// Selbsttest des Übersetzers (kodier/luecken.ts): Für jede Übung und mehrere Seeds muss die Lückenaufgabe dasselbe sagen wie die
// Kodier-Aufgabe, aus der sie entsteht: gleicher Fingerabdruck wie vor der Umstellung, gleiche Urteile, Rückmeldungen und Fehlercodes, und
// frühere Protokolle und Entwürfe müssen sich ohne Verlust umwandeln lassen.
import type { Task } from "@schule/kern/src/content/exercise";
import type { LueckenData } from "@schule/luecken/src/adapter";
import type { Content, Step } from "@schule/luecken/src/content/types";
import { checkGap, collectGaps, emptyInput, solutionInput } from "./check";
import { blockDefs } from "./blocks";
import { contentKey, dataKey, taskFromSeed, taskKey } from "./registry";
import type { Aufgabe } from "./kodier/aufgaben";
import { falscheAntwort, richtigeAntwort } from "./kodier/antworten";
import { kodierAufgabeVon, kodierInhaltOf, kodierKeyOf } from "./kodier/defs";
import { alsEingabe, alsEntwurf, alsKodierLog, alsProtokoll, ausEingabe, fehlerDetail, gemeinsameForm, istOffen, KODIER_KIND, leereEingabeVon, pruefeEingabe } from "./kodier/luecken";
import { kodierSummary, type KodierLog } from "./kodier/zusammenfassung";

const sortiert = (x: unknown): unknown => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sortiert(v)])) : Array.isArray(x) ? x.map(sortiert) : x);
/** gleicher Inhalt, die Reihenfolge der Felder zählt nicht */
const gleich = (a: unknown, b: unknown) => JSON.stringify(sortiert(a)) === JSON.stringify(sortiert(b));

export function pruefeGemeinsamesFormat(seeds = 12): { fehler: string[]; aufgaben: number; antworten: number } {
  const fehler: string[] = [];
  let aufgaben = 0;
  let antworten = 0;
  for (const def of blockDefs) for (let s = 1; s <= seeds; s++) {
    const seed = Math.imul(s, 2654435761) >>> 0;
    const pruefe = (ok: boolean, text: string) => { if (!ok && fehler.length < 200) fehler.push(`${def.id} Seed ${seed}: ${text}`); };
    aufgaben++;
    const task = taskFromSeed(def, 1, seed) as Task<LueckenData<Content, Step>>;
    const a = kodierAufgabeVon(task as Task) as Aufgabe | null;
    if (!a) { pruefe(false, "Kodier-Aufgabe nicht wiedergefunden"); continue; }
    pruefe(task.kind === "luecken", "Art ist nicht „luecken“");
    pruefe(task.key === taskKey({ kind: KODIER_KIND, data: a as unknown }, { keyOf: (d) => kodierKeyOf(d as Aufgabe) }), "Fingerabdruck hat sich geändert");
    pruefe(contentKey(task as Task, def) === dataKey(KODIER_KIND, kodierInhaltOf(a)), "Schlüssel der Wiederholungssperre hat sich geändert");
    // frühere Speicherung: gleiche Aufgabe in der gemeinsamen Form
    pruefe(gleich(gemeinsameForm({ ...task, kind: KODIER_KIND, data: a }), { ...task }), "frühere Aufgabe wird anders umgewandelt");
    const { steps } = task.data;
    const [step] = steps;
    const gaps = steps.length === 1 ? collectGaps(step) : [];
    if (gaps.length !== 1) { pruefe(false, `${steps.length} Schritte und ${gaps.length} Lücken statt je einer`); continue; }
    const gap = gaps[0];
    pruefe(!!step.instruction && !!step.hint && step.hintMore?.length === 2 && !!step.explanation, "Text fehlt");
    pruefe(checkGap(gap, solutionInput(gap)).status === "ok", "Lösung gilt nicht als richtig");
    // Zeigt ein Gerät schon am Anfang das Ziel, ist die Startstellung eine Antwort
    const startIstLoesung = a.format === "E" && Object.keys(leereEingabeVon(a)).length > 0;
    pruefe(checkGap(gap, emptyInput(gap)).status === (startIstLoesung ? "ok" : "empty"), "leer gilt nicht als leer");
    const loesung = richtigeAntwort(a);
    pruefe(checkGap(gap, alsEingabe(a, loesung)).status === "ok", "richtige Antwort gilt als falsch");
    for (let v = 0; v < 8; v++) {
      antworten++;
      const e = falscheAntwort(a, v);
      const input = alsEingabe(a, e);
      const p = pruefeEingabe(a, e);
      const urteil = checkGap(gap, input);
      const soll = p.richtig ? "ok" : istOffen(p) ? "empty" : "error";
      pruefe(urteil.status === soll, `falsche Antwort ${v}: ${urteil.status} statt ${soll} (${p.fehlercode})`);
      pruefe(gleich(ausEingabe(a, input), e), `falsche Antwort ${v}: Eingabe geht beim Umwandeln verloren`);
      if (urteil.status !== "error" || soll !== "error") continue;
      // Mehrfachauswahl: „gemischt“ (etwas zu viel und etwas vergessen) meldet jetzt zuerst das, was zu viel ist
      if (p.fehlercode === "auswahl-gemischt") { pruefe(!!urteil.message && !!urteil.code, `falsche Antwort ${v}: keine Rückmeldung`); continue; }
      const d = fehlerDetail(a, p);
      pruefe(urteil.code === d.code && urteil.tag === d.tag, `falsche Antwort ${v}: Code ${urteil.code} statt ${d.code}`);
      // Zuordnen: Früher stand die Zahl der richtigen Paare davor, jetzt sind die falschen Zeilen markiert
      const satz = (p.hinweis ?? "").replace(/^\d+ von \d+ Zuordnungen stimmen\. /, "");
      pruefe(urteil.message === satz, `falsche Antwort ${v}: „${urteil.message}“ statt „${satz}“`);
    }
    // früheres Protokoll → neue Form → Textfassung bleibt gleich
    for (const ergebnis of ["first", "failed"] as const) {
      const log: KodierLog = { v: 1, ergebnis, versuche: ergebnis === "first" ? 1 : 2, tipps: ergebnis === "first" ? 0 : 2, antwort: ergebnis === "first" ? loesung : falscheAntwort(a, 0) };
      const vorher = kodierSummary(a, log);
      const nachher = kodierSummary(a, alsKodierLog(a, alsProtokoll(a, log)));
      pruefe(nachher === vorher, `Protokoll (${ergebnis}) sagt nach dem Umwandeln etwas anderes: „${nachher}“ statt „${vorher}“`);
    }
    const stand = alsEntwurf(a, { antwort: falscheAntwort(a, 0), versuche: 1, tipps: 1 });
    pruefe(stand?.stepIdx === 0 && (stand.runs[0] as { errors: number }).errors === 1 && stand.hintLevel === 1, "Entwurf einer pausierten Runde geht verloren");
  }
  return { fehler, aufgaben, antworten };
}
