// KI-Chat der Werkstatt mit Werkzeugaufrufen (OpenAI-kompatibles function calling, z. B. DeepSeek): Die KI ändert die
// Vorlage gezielt (vorlage_aendern, JSON-Pfade) statt sie jedes Mal ganz neu zu schreiben, bekommt nach jeder Änderung den
// Prüfbericht als Werkzeug-Ergebnis und bessert selbst nach; Feldbeschreibungen holt sie bei Bedarf aus src/content/types.ts
// (typen_nachschlagen) – so bleibt der Auftrag klein. Gespeichert wird nichts: die Lehrkraft übernimmt den Vorschlag im Editor.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { WorkshopTestReport } from "../src/shared/api-types.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { runTemplateTest } from "@schule/luecken/server/workshop-test-runner.ts";
import { RequestAborted } from "@schule/luecken/server/workshop-safety.ts";
import { MAX_TEMPLATE_BYTES, MAX_TEMPLATE_DEPTH, tooDeep } from "@schule/luecken/server/workshop.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { serverProfil } from "@schule/kern/server/profil.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readFile = (rel: string) => { try { return fs.readFileSync(path.join(root, rel), "utf8"); } catch { return ""; } };

// ---------------------------------------------------------------------------
// Typen nachschlagen: Ausschnitte aus types.ts zu Knoten (t: "table"), Lücken (gap: "number") oder Typnamen (NumberGap)

let typesSource: string | null = null;
const typesLines = () => (typesSource ??= readFile("../../packages/luecken/src/content/types.ts") + "\n" + readFile("src/content/types.ts")).split("\n");

/** Anfang des Kommentarblocks direkt über Zeile i (oder i selbst) */
function commentStart(lines: string[], i: number): number {
  let start = i;
  while (start > 0 && /^\s*(\*|\/\*\*|\/\/)/.test(lines[start - 1])) start--;
  return start;
}

/** ein Block ab Zeile i bis zur schließenden Klammer bzw. bis zum nächsten Union-Glied gleicher Einrückung */
function blockFrom(lines: string[], i: number): string {
  const indent = /^\s*/.exec(lines[i])![0].length;
  let depth = 0;
  let end = i;
  for (; end < lines.length && end < i + 120; end++) {
    for (const ch of lines[end].replace(/\/\/.*$|"[^"]*"/g, "")) { if (ch === "{" || ch === "(") depth++; if (ch === "}" || ch === ")") depth--; }
    if (end > i && depth <= 0 && (/[;}]\s*$/.test(lines[end]) || /^\s*\|/.test(lines[end + 1] ?? "") && /^\s*/.exec(lines[end + 1])![0].length <= indent)) break;
  }
  return lines.slice(commentStart(lines, i), end + 1).join("\n");
}

export function lookupTypes(names: string[]): string {
  const lines = typesLines();
  const out: string[] = [];
  for (const raw of names.slice(0, 8)) {
    const name = String(raw).trim().replace(/^["']|["']$/g, "");
    if (!name) continue;
    // Namen kommen von der KI: nur Bezeichner (kein RegExp aus fremdem Text – sonst ReDoS)
    if (!/^[A-Za-z][A-Za-z0-9_-]{0,40}$/.test(name)) { out.push(`=== ${name.slice(0, 40)} ===\n(ungültiger Name – nur Buchstaben, Ziffern, _ und -)`); continue; }
    let index = lines.findIndex((line) => new RegExp(`^export (interface|type) ${name}\\b`).test(line));
    if (index < 0) index = lines.findIndex((line) => line.includes(`t: "${name}"`) || line.includes(`gap: "${name}"`));
    if (index < 0) { out.push(`=== ${name} ===\n(nicht gefunden – Knotennamen wie "table", Lückennamen wie "number" oder Typnamen wie "NumberGap" angeben)`); continue; }
    // Union-Glied „| {“ über der Fundzeile: dort beginnen
    let start = index;
    for (let j = index; j >= Math.max(0, index - 6); j--) if (/^\s*\|\s*\{/.test(lines[j]) || /^export /.test(lines[j])) { start = j; break; }
    out.push(`=== ${name} ===\n${blockFrom(lines, start).slice(0, 7000)}`);
  }
  return out.join("\n\n") || "(keine Namen angegeben)";
}

/** Übersicht aller Knoten- und Lückenarten (eine Zeile je Art) für den Auftrag */
export function typeIndex(): string {
  const lines = typesLines();
  const kinds = new Map<string, string>();
  lines.forEach((line, i) => {
    const m = /\b(t|gap): "([a-z0-9-]+)"/.exec(line);
    if (!m || kinds.has(`${m[1]}:${m[2]}`)) return;
    const doc = lines.slice(commentStart(lines, i), i).join(" ").replace(/\/\*\*|\*\/|^\s*\*|\s\*\s/g, " ").replace(/\s+/g, " ").trim();
    kinds.set(`${m[1]}:${m[2]}`, doc.slice(0, 140));
  });
  const list = (prefix: string) => [...kinds].filter(([k]) => k.startsWith(prefix)).map(([k, doc]) => `- ${k.slice(prefix.length)}${doc ? `: ${doc}` : ""}`).join("\n");
  return `Inhaltsknoten (t):\n${list("t:")}\n\nLückenarten (gap):\n${list("gap:")}`;
}

// ---------------------------------------------------------------------------
// Änderungen an der Vorlage über Pfade

export interface TemplateEdit { op: "setzen" | "einfuegen" | "entfernen"; pfad: string; wert?: unknown }

const parsePath = (pfad: string): (string | number)[] => {
  const cleaned = pfad.trim().replace(/^\/+/, "");
  if (!cleaned) return [];
  // "/task/steps/0/hint" oder "task.steps[0].hint"
  const parts = cleaned.includes("/") ? cleaned.split("/") : cleaned.replace(/\[(\d+|-)\]/g, ".$1").split(".");
  return parts.filter((p) => p !== "").map((p) => (/^\d+$/.test(p) ? Number(p) : p.replace(/~1/g, "/").replace(/~0/g, "~")));
};

const FORBIDDEN = new Set(["__proto__", "prototype", "constructor"]);

/** wendet Änderungen auf eine Kopie an; wirft mit verständlicher Meldung */
export function applyEdits(template: unknown, edits: TemplateEdit[]): unknown {
  const copy = JSON.parse(JSON.stringify(template ?? {}));
  for (const [n, edit] of edits.entries()) {
    const keys = parsePath(String(edit.pfad ?? ""));
    const where = `Änderung ${n + 1} (${edit.pfad})`;
    if (!keys.length) throw new Error(`${where}: Pfad fehlt – für die ganze Vorlage vorlage_ersetzen benutzen.`);
    if (keys.some((k) => typeof k === "string" && FORBIDDEN.has(k))) throw new Error(`${where}: unzulässiger Pfad.`);
    let parent: unknown = copy;
    keys.slice(0, -1).forEach((key, k) => {
      const next = (parent as Record<string | number, unknown>)?.[key];
      if (next === undefined || next === null || typeof next !== "object") {
        if (edit.op === "entfernen") throw new Error(`${where}: „${key}“ gibt es nicht.`);
        if (Array.isArray(parent) && (typeof key !== "number" || key > parent.length)) throw new Error(`${where}: „${key}“ gibt es in der Liste nicht (sie hat ${parent.length} Einträge).`);
        // fehlende Zwischenobjekte anlegen (z. B. /levels/2/vars – Stufen sind Objekt-Schlüssel); Liste nur vor „-“
        (parent as Record<string | number, unknown>)[key] = keys[k + 1] === "-" ? [] : {};
      }
      parent = (parent as Record<string | number, unknown>)[key];
    });
    const last = keys.at(-1)!;
    // Listen nur an vorhandener Stelle oder direkt dahinter ändern (sonst entstünden riesige, löchrige Listen) und nie „length“
    if (last === "length" || keys.includes("length")) throw new Error(`${where}: unzulässiger Pfad.`);
    if (edit.op !== "entfernen" && Array.isArray(parent) && typeof last === "number" && last > parent.length) throw new Error(`${where}: Index ${last} ist zu groß (Liste hat ${parent.length} Einträge, „-“ hängt an).`);
    if (JSON.stringify(edit.wert ?? null).length > 200_000) throw new Error(`${where}: der neue Wert ist zu groß.`);
    if (edit.op === "entfernen") {
      if (Array.isArray(parent) && typeof last === "number") { if (last >= parent.length) throw new Error(`${where}: Index ${last} gibt es nicht.`); parent.splice(last, 1); }
      else if (parent && typeof parent === "object" && last in parent) delete (parent as Record<string, unknown>)[last as string];
      else throw new Error(`${where}: „${last}“ gibt es nicht.`);
    } else if (edit.op === "einfuegen") {
      if (!Array.isArray(parent)) throw new Error(`${where}: einfügen geht nur in Listen (Pfad endet mit Index oder -).`);
      const at = last === "-" ? parent.length : Number(last);
      if (!Number.isInteger(at) || at < 0 || at > parent.length) throw new Error(`${where}: Index ${String(last)} passt nicht (Länge ${parent.length}).`);
      parent.splice(at, 0, edit.wert);
    } else if (edit.op === "setzen") {
      if (Array.isArray(parent) && last === "-") parent.push(edit.wert);
      else (parent as Record<string | number, unknown>)[last] = edit.wert;
    } else throw new Error(`${where}: unbekannte op „${String(edit.op)}“ (setzen, einfuegen, entfernen).`);
  }
  return copy;
}

// ---------------------------------------------------------------------------
// Auftrag, Werkzeuge, Schleife

const ROLE = `Du bist ${serverProfil.workshopRolle} in Niedersachsen und hilfst Lehrkräften, Übungen für die Lern-App ${profil.name} zu schreiben. Eine Übung ist eine JSON-Vorlage mit Zufallswerten (Format unten).
So arbeitest du:
- Änderungen an der Vorlage machst du NUR über die Werkzeuge: kleine Änderungen mit vorlage_aendern (Pfade wie "/task/steps/0/hint", Listen mit Index, "-" hängt an), eine neue Übung oder einen großen Umbau mit vorlage_ersetzen. Schreibe niemals JSON in deine Textantwort.
- Nach jeder Änderung bekommst du den Prüfbericht. Behebe Fehler selbst (weitere Werkzeugaufrufe), bevor du antwortest. Hinweise zur Vielfalt ernst nehmen.
- Bist du bei Feldern eines Knotens oder einer Lücke unsicher, schlage sie mit typen_nachschlagen nach, statt zu raten. Erfinde keine Felder und Funktionen.
- Deine Textantwort am Ende: kurz, Deutsch, du-Form, sachlich – was du geändert hast und warum (2–4 Sätze). Keine Wiederholung der Vorlage.
- Keine Aufgaben aus Schulbüchern übernehmen, keine Buchnamen, keine Namen echter Personen. Tipps und Fehlerhinweise verraten die Lösung nicht.
- Formeln in der Schreibweise der Vorlage (Feld "notation": "typst" oder TeX).
- Personennamen nur über name("f"), name("m") usw. (nie fest in den Text schreiben) – nur dann greift die Namenssperre der App.
- Ankreuzen, Sortieren und Zuordnen fast immer mit "$shuffle": true; jede Stufe braucht genug Zufall (Pflicht 5, gut 20, besser 60 verschiedene Aufgaben).`;

let systemCache: string | null = null;
/** Auftrag an die KI: Rolle, Formatbeschreibung (wird mit der App ausgeliefert) und Übersicht der Knoten- und Lückenarten */
export function chatSystemPrompt(): string {
  if (systemCache) return systemCache;
  const format = readFile("src/content/workshop/FORMAT.md");
  const index = typeIndex();
  // ohne Formatbeschreibung würde die KI raten – lieber laut scheitern (und nichts Leeres zwischenspeichern)
  if (!format || !index.includes("gap")) throw new HttpError(503, "KI-Chat: Die Formatbeschreibung der Werkstatt fehlt auf dem Server (src/content/workshop/FORMAT.md).");
  return (systemCache = `${ROLE}\n\n=== Format der Vorlage ===\n${format}\n\n=== Alle Knoten- und Lückenarten (Details: typen_nachschlagen) ===\n${index}`);
}

export const CHAT_TOOLS = [
  {
    type: "function",
    function: {
      name: "vorlage_aendern",
      description: "Ändert die aktuelle Vorlage an einzelnen Stellen. Danach kommt der Prüfbericht zurück.",
      parameters: {
        type: "object",
        properties: {
          aenderungen: {
            type: "array",
            description: "Änderungen in Reihenfolge",
            items: {
              type: "object",
              properties: {
                op: { type: "string", enum: ["setzen", "einfuegen", "entfernen"], description: "setzen = Wert ersetzen/neu anlegen; einfuegen = in eine Liste vor dem Index einfügen (\"-\" = ans Ende); entfernen" },
                pfad: { type: "string", description: "JSON-Pfad, z. B. \"/vars/W\", \"/task/steps/0/content/0/parts/1/mistakes/-\", \"/levels/2/label\"" },
                wert: { description: "neuer Wert (beliebiges JSON; bei entfernen weglassen)" },
              },
              required: ["op", "pfad"],
            },
          },
        },
        required: ["aenderungen"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "vorlage_ersetzen",
      description: "Ersetzt die ganze Vorlage (nur für neue Übungen oder große Umbauten). Danach kommt der Prüfbericht zurück.",
      parameters: { type: "object", properties: { vorlage: { type: "object", description: "die vollständige Vorlage (format 1)" } }, required: ["vorlage"] },
    },
  },
  {
    type: "function",
    function: {
      name: "typen_nachschlagen",
      description: "Liefert die genaue Beschreibung (aus src/content/types.ts) zu Knotenarten (z. B. \"table\", \"numberline\"), Lückenarten (z. B. \"number\", \"term\") oder Typnamen (z. B. \"NumberGap\", \"MathContent\", \"Step\", \"WorkedLine\", \"MistakeDetail\").",
      parameters: { type: "object", properties: { namen: { type: "array", items: { type: "string" }, description: "höchstens 8 Namen" } }, required: ["namen"] },
    },
  },
] as const;

export interface ToolCall { id: string; type?: string; function: { name: string; arguments: string } }
export interface ChatMessage { role: "system" | "user" | "assistant" | "tool"; content: string | null; tool_calls?: ToolCall[]; tool_call_id?: string }
export interface CompletionResult { message: ChatMessage; finishReason: string | null }

/** Prüflauf im Kindprozess (Zeit- und Speicherlimit, Warteschlange, Ratenbegrenzung – siehe workshop-test-runner.ts); wirft HttpError 422 bei zu aufwendigen Vorlagen */
export function reportFor(template: unknown, userId?: string, signal?: AbortSignal): Promise<WorkshopTestReport> {
  return runTemplateTest(template, { userId, signal, bucket: "chat" });
}

/** Größe und Tiefe eines Vorschlags der KI wie bei gespeicherten Vorlagen prüfen (vorlage_ersetzen und JSON-Block im Text) – wirft Error mit Meldung */
export function checkProposal(next: unknown) {
  if (!next || typeof next !== "object" || Array.isArray(next)) throw new Error("Die Vorlage muss ein JSON-Objekt sein.");
  if (tooDeep(next)) throw new Error(`Die Vorlage ist zu tief verschachtelt (höchstens ${MAX_TEMPLATE_DEPTH} Ebenen).`);
  if (Buffer.byteLength(JSON.stringify(next)) > MAX_TEMPLATE_BYTES) throw new Error(`Die Vorlage wäre größer als ${MAX_TEMPLATE_BYTES / 1024} KB.`);
}

export function reportText(report: WorkshopTestReport | null | undefined): string {
  if (!report) return "";
  const lines = report.issues.slice(0, 30).map((i) => `- ${i.level === "error" ? "FEHLER" : "Hinweis"}${i.where ? ` (${i.where})` : ""}: ${i.message}`);
  const variety = report.variety.map((v) => `Stufe ${v.level}: ${v.distinct} verschiedene von ${v.tried}`).join("; ");
  return `Ergebnis: ${report.ok ? "bestanden" : "FEHLER"}\n${lines.join("\n") || "- keine Meldungen"}${variety ? `\nVielfalt: ${variety}` : ""}`;
}

/** JSON-Reste aus der Textantwort entfernen (falls die KI doch Code schreibt; auch abgeschnittene Blöcke) */
export function cleanReply(text: string): string {
  return text.replace(/```[\s\S]*?(```|$)/g, "").replace(/\n{3,}/g, "\n\n").trim();
}

const MAX_ROUNDS = 8;
/** so oft bittet der Server nach einer abgeschnittenen Antwort, in kleineren Schritten weiterzumachen */
const MAX_CUT_RETRIES = 2;
const CUT_NUDGE = "[Hinweis des Systems] Deine letzte Antwort wurde wegen der Längengrenze abgeschnitten und nicht ausgeführt. Schreibe die Vorlage nicht als Text und nicht ganz neu: Ändere sie mit vorlage_aendern in mehreren kleinen Aufrufen (je Aufruf nur wenige Pfade, kurze Werte). Antworte am Ende in höchstens drei Sätzen.";

/** Live-Ereignisse der Chat-Schleife (an den Browser gestreamt) */
export type ChatLoopEvent = { t: "round"; n: number } | { t: "step"; text: string } | { t: "status"; text: string };

/**
 * Chat-Schleife: ruft `complete` (ein Anbieter-Aufruf, zählt Verbrauch) bis die KI ohne Werkzeug antwortet.
 * Liefert Antworttext, geänderte Vorlage (oder null) und Protokoll der Schritte.
 */
export async function runChat(
  thread: ChatMessage[],
  startTemplate: unknown,
  complete: (messages: ChatMessage[], signal?: AbortSignal) => Promise<CompletionResult>,
  userId?: string,
  signal?: AbortSignal,
  emit?: (event: ChatLoopEvent) => void,
): Promise<{ reply: string; template: unknown | null; report: WorkshopTestReport | null; steps: string[] }> {
  let working: unknown = startTemplate === undefined ? null : startTemplate;
  let changed = false;
  let report: WorkshopTestReport | null = null;
  const steps: string[] = [];
  /** Schritt protokollieren und live melden */
  const step = (text: string) => { steps.push(text); emit?.({ t: "step", text }); };
  /** Prüflauf mit Live-Hinweis */
  const check = (template: unknown) => { emit?.({ t: "status", text: "Prüft die Vorlage …" }); return reportFor(template, userId, signal); };
  let cutRetries = 0;
  const messages = [...thread];
  /** Überlast (429: zu viele Prüfungen, Kontingent) mitten in der Unterhaltung: Erreichtes zurückgeben statt alles zu verwerfen */
  const partial = (why: string) => ({
    reply: `${changed ? "Ich habe die Vorlage schon geändert, " : "Ich bin "}${changed ? "konnte aber nicht weitermachen" : "nicht weitergekommen"}: ${why}`,
    template: changed ? working : null, report: changed ? report : null, steps: [...steps, why.slice(0, 160)],
  });
  const overload = (error: unknown): error is HttpError => error instanceof HttpError && error.status === 429;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    if (signal?.aborted) throw new RequestAborted();
    emit?.({ t: "round", n: round + 1 });
    let completion: CompletionResult;
    try { completion = await complete(messages, signal); } catch (error) {
      // Kontingent oder Überlast beim Anbieter erst nach der ersten Änderung: das Erreichte nicht wegwerfen
      if (overload(error) && changed) return partial(error.message);
      throw error;
    }
    const { message, finishReason } = completion;
    const calls = message.tool_calls ?? [];
    // abgeschnitten (Längengrenze): unvollständige Werkzeugaufrufe bzw. eine halbe Text-Vorlage nicht ausführen, sondern um
    // kleinere Schritte bitten – statt der Lehrkraft nur „(abgeschnitten)“ zu zeigen
    if (finishReason === "length" && cutRetries < MAX_CUT_RETRIES) {
      const brokenCall = calls.some((call) => { try { JSON.parse(call.function.arguments || "{}"); return false; } catch { return true; } });
      if (!calls.length || brokenCall) {
        cutRetries++;
        step("Antwort war zu lang und wurde abgeschnitten – die KI macht in kleineren Schritten weiter");
        if (!calls.length && message.content) messages.push({ role: "assistant", content: cleanReply(message.content).slice(0, 2000) || "(abgeschnitten)" });
        messages.push({ role: "user", content: CUT_NUDGE });
        continue;
      }
    }
    if (!calls.length) {
      // Anbieter ohne Werkzeuge (oder die KI hält sich nicht daran): ein vollständiger ```json-Block gilt als vorlage_ersetzen
      const block = /```(?:json)?[ \t]*\r?\n([\s\S]*?)```/i.exec(message.content ?? "");
      if (block) {
        try {
          const parsed: unknown = JSON.parse(block[1]);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            checkProposal(parsed);
            working = parsed; changed = true; report = null;
            report = await check(parsed);
            step(`Vorlage als Text geliefert – Prüfung: ${report.ok ? "bestanden" : `${report.issues.filter((i) => i.level === "error").length} Fehler`}`);
          }
        } catch (error) {
          // Abbruch und Überlast (429) nicht verschlucken; ungültiges oder zu großes JSON bleibt unbeachtet
          if (error instanceof RequestAborted) throw error;
          if (overload(error)) return partial(error.message);
          if (!(error instanceof SyntaxError)) step(`Vorlage im Text ignoriert: ${(error as Error).message}`.slice(0, 160));
        }
      }
      let reply = cleanReply(message.content ?? "");
      if (finishReason === "length") reply = (reply ? reply + "\n\n" : "") + "(Die Antwort der KI wurde abgeschnitten.)";
      return { reply: reply || (changed ? "Ich habe die Vorlage geändert." : "Die KI hat keine Antwort geschrieben."), template: changed ? working : null, report: changed ? report : null, steps };
    }
    messages.push({ role: "assistant", content: message.content ?? "", tool_calls: calls });
    for (const call of calls) {
      let result: string;
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(call.function.arguments || "{}"); } catch { args = {}; }
      try {
        if (call.function.name === "typen_nachschlagen") {
          const names = Array.isArray(args.namen) ? args.namen.map(String) : [];
          step(`Nachgeschlagen: ${names.join(", ")}`);
          result = lookupTypes(names);
        } else if (call.function.name === "vorlage_aendern" || call.function.name === "vorlage_ersetzen") {
          let next: unknown;
          if (call.function.name === "vorlage_ersetzen") {
            if (!args.vorlage || typeof args.vorlage !== "object") throw new Error("vorlage fehlt oder ist kein Objekt.");
            next = args.vorlage;
          } else {
            const edits = Array.isArray(args.aenderungen) ? (args.aenderungen as TemplateEdit[]) : null;
            if (!edits?.length) throw new Error("aenderungen fehlt (Liste mit op, pfad, wert).");
            if (working === null) throw new Error("Es gibt noch keine Vorlage – erst vorlage_ersetzen.");
            next = applyEdits(working, edits);
          }
          checkProposal(next);
          // Die Änderung gilt schon, auch wenn die Prüfung gerade nicht laufen darf (429): dann ohne Bericht zurückgeben
          working = next;
          changed = true;
          report = null;
          report = await check(next);
          const errors = report.issues.filter((i) => i.level === "error").length;
          step(`${call.function.name === "vorlage_ersetzen" ? "Vorlage neu geschrieben" : `Vorlage geändert (${(args.aenderungen as unknown[]).length} Stelle${(args.aenderungen as unknown[]).length === 1 ? "" : "n"})`} – Prüfung: ${report.ok ? "bestanden" : `${errors} Fehler`}`);
          result = reportText(report);
        } else {
          result = `Unbekanntes Werkzeug „${call.function.name}“.`;
        }
      } catch (error) {
        if (error instanceof RequestAborted || (error instanceof HttpError && error.status === 503)) throw error;
        if (overload(error)) return partial(error.message);
        result = `Nicht ausgeführt: ${(error as Error).message}`;
        step(`Werkzeugfehler: ${(error as Error).message}`.slice(0, 160));
      }
      messages.push({ role: "tool", tool_call_id: call.id, content: result });
    }
  }
  return { reply: "Ich bin nach mehreren Versuchen nicht fertig geworden – schau dir den Prüfbericht des Vorschlags an.", template: changed ? working : null, report: changed ? report : null, steps };
}
