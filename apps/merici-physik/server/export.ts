// Export des Lernstands: CSV (Klasse je Kapitel bzw. je Übung, ein Kind je Übung × Woche), Daten für die Druckansicht
// der Klasse und der Gesprächsbogen als PDF (Typst auf dem Server). Alles aus denselben Funktionen wie der Bildschirm
// (lernstand.ts). Im Export stehen keine Eingaben, keine Lösungen, keine Uhrzeiten und kein Klassenvergleich.
// Jeder Download wird in export_log protokolliert (nur DASS exportiert wurde).

import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Level } from "../src/content/types.ts";
import type { ItemResult } from "../src/content/progress.ts";
import { applyRun, initialBlockState } from "../src/content/progress.ts";
import { blockZustand, leichtCount, LEVEL_NAME, sharePct, GOAL_TEXT, STATUS_LABEL, SURE_TEXT, type ClassTrio, type LsRange, type TalkSheetOptions, type Trio } from "../src/shared/lernstand.ts";
import { all, get, nowIso, run, type Db } from "./db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { kernVorlage } from "@schule/kern/server/typst-vorlagen.ts";
import {
  addDays, blockTrioFor, forKid, leichtIn, kidChapterDefs, chapterBlocks, classChapters, dayOf, dm, homeworkEntries, isoWeek, itemsOf, kidBlockStatus, kidChapters,
  betterList, teacherTag, kidMistakes, homeworkSummary, unitsFor, nextSteps, mondayOf, roundsOf, startIso, unitState, weekBars, mistakeExample, wdm,
  type ChapterDef, type Ctx, type Student,
} from "./lernstand.ts";
import { mistakeCode } from "../src/content/progress.ts";
import type { Task } from "../src/content/types.ts";
import { taskShort } from "./mcp/tasktext.ts";
import type { TaskFactory } from "./blocks.ts";
import { coverageNeeded, groupStatus, levelStatus, sureNeeded } from "@schule/kern/server/lernstand-rules.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { parseLog } from "@schule/luecken/server/log-compat.ts";

// ---------------------------------------------------------------------------
// Protokoll und Drosselung

export const EXPORTS_PER_HOUR = 30;

export function logExport(db: Db, entry: { teacherId: string; classId: string; studentId?: string | null; format: "csv" | "pdf"; level: string; pseudo?: boolean; range: LsRange }) {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM export_log WHERE teacher_id = ? AND created_at >= ?", entry.teacherId, since)!.n;
  if (Number(recent) >= EXPORTS_PER_HOUR) throw new HttpError(429, `Höchstens ${EXPORTS_PER_HOUR} Exporte je Stunde. Bitte später noch einmal.`);
  run(
    db,
    "INSERT INTO export_log (teacher_id, class_id, student_id, format, level, pseudo, from_day, to_day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    entry.teacherId, entry.classId, entry.studentId ?? null, entry.format, entry.level, entry.pseudo ? 1 : 0, entry.range.from, entry.range.to, nowIso(),
  );
}

// ---------------------------------------------------------------------------
// CSV

/** Eine Zelle nach RFC 4180 mit Semikolon; Formel-Anfänge (= + - @, Tab, CR) bekommen ein vorangestelltes ' */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  if (/[;"\r\n]/.test(text)) text = '"' + text.replace(/"/g, '""') + '"';
  return text;
}

/** UTF-8 mit BOM (Excel erkennt Umlaute), Semikolon, CRLF */
export function toCsv(header: readonly string[], rows: readonly (readonly (string | number | null | undefined)[])[]): string {
  return "﻿" + [header.map(csvCell).join(";"), ...rows.map((row) => row.map(csvCell).join(";"))].join("\r\n") + "\r\n";
}

/** Dateiname: nur a–z, 0–9, Bindestrich (Umlaute umschreiben) */
export function slug(text: string): string {
  return text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "export";
}

const pct = (solved: number, tasks: number) => sharePct(solved, tasks);
const lastDayOf = (items: readonly { at: string }[]) => (items.length ? dayOf(items[items.length - 1].at) : null);

const selfFixed = (items: readonly { ok: boolean; first?: boolean }[]) => {
  const notFirst = items.filter((i) => !i.first);
  return pct(notFirst.filter((i) => i.ok).length, notFirst.length);
};

/** Tipp/Lösungsweg je Übung aus den Protokollen (nur Anteile, keine Eingaben) */
function hintShares(db: Db, kidId: string, range: LsRange): Map<string, { tasks: number; hint: number; solution: number }> {
  const out = new Map<string, { tasks: number; hint: number; solution: number }>();
  const rows = all<{ log_json: string; block_id: string | null }>(db, "SELECT log_json, block_id FROM results WHERE user_id = ? AND log_json IS NOT NULL AND created_at >= ? AND created_at < ?", kidId, startIso(range.from), startIso(addDays(range.to, 1)));
  for (const row of rows) {
    const logs = parseLog(row.log_json);
    if (!logs) continue;
    for (const log of logs) {
      const blockId = (log.task as { blockId?: string } | undefined)?.blockId ?? row.block_id;
      if (!blockId) continue;
      const entry = out.get(blockId) ?? { tasks: 0, hint: 0, solution: 0 };
      entry.tasks++;
      if (log.steps?.some((s) => s.hintOpened)) entry.hint++;
      if (log.steps?.some((s) => s.solutionShown)) entry.solution++;
      out.set(blockId, entry);
    }
  }
  return out;
}

/** Namen oder Nummern (K01 … alphabetisch, nicht nach Leistung) */
const nameOf = (students: readonly Student[], pseudo: boolean) => (kid: Student) => (pseudo ? `K${String(students.indexOf(kid) + 1).padStart(2, "0")}` : kid.name);

/**
 * Klasse je Kapitel: eine Zeile je Kind und Kapitel, nur Zahlen und der Stand (Kritik: weniger Text, aussagekräftigere
 * Zahlen). Übungen je Stand, Menge und Hausaufgaben; Fehlertexte und Prozent je Stufe stehen in der Excel-Datei bzw. App.
 */
export function classChapterCsv(ctx: Ctx, range: LsRange, pseudo: boolean): string {
  const header = ["Kind", "Kapitel", "Stand", "Übungen verteilt", "geübt", "sicher", "auf dem Weg", "davon leicht geschafft", "noch schwierig", "Aufgaben", "Übungstage",
    "HA fällig", "HA erledigt", "HA pünktlich", "HA später", "HA versäumt", "zuletzt geübt"];
  const name = nameOf(ctx.students, pseudo);
  const rows: (string | number | null)[][] = [];
  const defs = classChapters(ctx, range);
  for (const kid of ctx.students) {
    for (const chapter of forKid(ctx, kid.id, defs)) {
      const blocks = chapterBlocks(chapter);
      const ids = new Set(blocks.map((b) => b.id));
      const statuses = blocks.map((b) => kidBlockStatus(ctx, kid.id, b.id, range));
      const items = blocks.flatMap((b) => itemsOf(ctx, kid.id, b.id, range)).sort((a, b) => a.at.localeCompare(b.at));
      const hw = homeworkSummary(unitsFor(ctx, kid.id)
        .filter((u) => u.parts.some((p) => p.blockIds.some((id) => ids.has(id))) && (u.due ?? dayOf(u.createdAt)) >= range.from && dayOf(u.createdAt) <= range.to)
        .map((u) => ({ due: u.due, state: unitState(ctx, kid.id, u).state })), ctx.today);
      const count = (st: string) => statuses.filter((s) => s === st).length;
      rows.push([
        name(kid), chapter.number, STATUS_LABEL[groupStatus(statuses)], chapter.freeOnly ? 0 : blocks.length,
        statuses.filter((s) => s !== "offen").length, count("sicher"), count("weg"), leichtIn(ctx, kid.id, blocks, statuses, range), count("hilfe"),
        items.length, new Set(items.map((i) => dayOf(i.at))).size,
        hw.due, hw.done, hw.onTime, hw.late, hw.missed, lastDayOf(items),
      ]);
    }
  }
  return toCsv(header, rows);
}

/** Klasse je Übung: eine Zeile je Kind und Übung (verteilt oder geübt), Zahlen statt Sätze; die ID steht am Ende */
export function classBlockCsv(db: Db, ctx: Ctx, range: LsRange, pseudo: boolean): string {
  const header = ["Kind", "Kapitel", "Abschnitt", "Übung", "verteilt als", "Stand", "sicher bis Stufe", "Aufgaben", "ohne Lösungsweg %", "Runden",
    "selbst verbessert %", "Tipp %", "Lösungsweg %", "zuletzt geübt", "Übung (ID)"];
  const name = nameOf(ctx.students, pseudo);
  const distributed = new Set(ctx.distributed);
  const released = new Set(all<{ block_id: string }>(db, "SELECT block_id FROM class_releases WHERE class_id = ?", ctx.classId ?? "").map((r) => r.block_id));
  const rows: (string | number | null)[][] = [];
  const defs = classChapters(ctx, range);
  for (const kid of ctx.students) {
    const hints = hintShares(db, kid.id, range);
    // „verteilt als“: Hausaufgabe nur, wenn das Kind sie hatte (Teil-HA)
    const ownHomework = new Set(unitsFor(ctx, kid.id).flatMap((unit) => unit.parts.flatMap((part) => part.blockIds)));
    for (const chapter of defs) {
      for (const section of chapter.sections) {
        for (const b of section.blocks) {
          const items = itemsOf(ctx, kid.id, b.id, range);
          if (!items.length && !distributed.has(b.id)) continue;
          const trio = blockTrioFor(ctx, kid.id, b.id, range);
          const sureUp = ([3, 2, 1] as Level[]).find((level) => trio[level]?.sure);
          const h = hints.get(b.id);
          rows.push([
            name(kid), chapter.number, section.number || section.title, b.title,
            ctx.homeworkByBlock[b.id] && ownHomework.has(b.id) ? "Hausaufgabe"
              : released.has(b.id) || (distributed.has(b.id) && !ctx.homeworkByBlock[b.id]) ? "freiwillig" : "selbst gewählt",
            STATUS_LABEL[kidBlockStatus(ctx, kid.id, b.id, null)], sureUp ? LEVEL_NAME[sureUp] : null,
            items.length, pct(items.filter((i) => i.ok).length, items.length), new Set(items.map((i) => i.run)).size,
            selfFixed(items), h ? pct(h.hint, h.tasks) : null, h ? pct(h.solution, h.tasks) : null, lastDayOf(items), b.id,
          ]);
        }
      }
    }
  }
  return toCsv(header, rows);
}


/** Ein Kind: eine Zeile je Übung und Kalenderwoche mit Aktivität */
export function studentCsv(db: Db, ctx: Ctx, kidId: string, range: LsRange): string {
  const header = ["Kind", "Klasse", "KW", "Woche ab", "Kapitel", "Abschnitt", "Übung (ID)", "Übung", "Runden", "Aufgaben", "davon Hausaufgabe", "leicht: Aufgaben",
    "leicht: ohne Lösungsweg %", "mittel: Aufgaben", "mittel: ohne Lösungsweg %", "schwer: Aufgaben", "schwer: ohne Lösungsweg %", "Tipp %", "Lösungsweg %",
    "selbst verbessert %", "neu gemeistert", "Stand Ende der Woche", "Fehlerarten"];
  const kid = ctx.students.find((s) => s.id === kidId)!;
  const hwRuns = new Set(roundsOf(ctx, kidId, range).filter((r) => r.assignmentId).map((r) => r.id));
  const hintsByWeek = new Map<string, { tasks: number; hint: number; solution: number }>();
  const logs = all<{ log_json: string; block_id: string | null; created_at: string }>(db, "SELECT log_json, block_id, created_at FROM results WHERE user_id = ? AND log_json IS NOT NULL AND created_at >= ? AND created_at < ?", kidId, startIso(range.from), startIso(addDays(range.to, 1)));
  for (const row of logs) {
    const list = parseLog(row.log_json);
    if (!list) continue;
    for (const log of list) {
      const blockId = (log.task as { blockId?: string } | undefined)?.blockId ?? row.block_id;
      if (!blockId) continue;
      const key = blockId + "|" + mondayOf(dayOf(row.created_at));
      const entry = hintsByWeek.get(key) ?? { tasks: 0, hint: 0, solution: 0 };
      entry.tasks++;
      if (log.steps?.some((s) => s.hintOpened)) entry.hint++;
      if (log.steps?.some((s) => s.solutionShown)) entry.solution++;
      hintsByWeek.set(key, entry);
    }
  }
  const rows: (string | number | null)[][] = [];
  for (const chapter of classChapters(ctx, range)) {
    for (const section of chapter.sections) {
      for (const b of section.blocks) {
        const all = itemsOf(ctx, kidId, b.id, null);
        const items = itemsOf(ctx, kidId, b.id, range);
        if (!items.length) continue;
        // Meisterung nachspielen (für „neu gemeistert“ je Woche)
        let state = initialBlockState(b, 1);
        const masteredIn = new Map<string, Level[]>();
        const byRun = new Map<number, typeof all>();
        for (const item of all) (byRun.get(item.run) ?? byRun.set(item.run, []).get(item.run)!).push(item);
        for (const runItems of byRun.values()) {
          const before = state.mastered;
          const results: ItemResult[] = runItems.map((i) => ({ level: i.level, outcome: i.first ? "first" : i.ok ? "second" : "failed" }));
          state = applyRun(state, results, b, runItems[0].at);
          const week = mondayOf(dayOf(runItems[0].at));
          for (let l = before + 1; l <= state.mastered; l++) (masteredIn.get(week) ?? masteredIn.set(week, []).get(week)!).push(l as Level);
        }
        const weeks = [...new Set(items.map((i) => mondayOf(dayOf(i.at))))].sort();
        for (const week of weeks) {
          const own = items.filter((i) => mondayOf(dayOf(i.at)) === week);
          const trio: Trio = {};
          for (const level of b.levels) { const l = own.filter((i) => i.level === level); trio[level] = { tasks: l.length, solved: l.filter((i) => i.ok).length, sure: false, mastered: false }; }
          const cells = ([1, 2, 3] as Level[]).flatMap((level) => { const t = trio[level]; return t ? [t.tasks, t.tasks ? pct(t.solved, t.tasks) : null] : [null, null]; });
          const h = hintsByWeek.get(b.id + "|" + week);
          const endOfWeek = startIso(addDays(week, 7));
          const tags = new Map<string, number>();
          for (const round of roundsOf(ctx, kidId, range)) if (round.blockId === b.id && mondayOf(round.day) === week) for (const m of round.mistakes) { const t = teacherTag(m.code, m.tag); tags.set(t, (tags.get(t) ?? 0) + m.n); }
          rows.push([
            kid.name, ctx.className, isoWeek(week), week, chapter.number, section.number || section.title, b.id, b.title,
            new Set(own.map((i) => i.run)).size, own.length, own.filter((i) => hwRuns.has(i.run)).length, ...cells,
            h ? pct(h.hint, h.tasks) : null, h ? pct(h.solution, h.tasks) : null, selfFixed(own),
            (masteredIn.get(week) ?? []).map((l) => LEVEL_NAME[l]).join("|") || null,
            STATUS_LABEL[kidBlockStatus(ctx, kidId, b.id, range, endOfWeek)],
            [...tags.entries()].sort((x, y) => y[1] - x[1]).map(([tag, n]) => `${tag} ×${n}`).join(", ") || null,
          ]);
        }
      }
    }
  }
  return toCsv(header, rows);
}

// ---------------------------------------------------------------------------
// Gesprächsbogen (Typst)

type Stufe = "geschafft" | "geuebt" | "offen";

/** Stufen für den Druck: geschafft = sicher (Lernstand-Regel 4.1 je Stufe); niedrigere Stufen einer geschafften gelten als geschafft */
function stufen(trio: Trio): { stufen: Stufe[]; pct: (number | null)[] } {
  const out: Stufe[] = ([1, 2, 3] as Level[]).map((level) => {
    const t = trio[level];
    if (!t) return "offen";
    if (t.sure) return "geschafft";
    return t.tasks > 0 ? "geuebt" : "offen";
  });
  for (let i = 2; i > 0; i--) if (out[i] === "geschafft" && trio[i as Level]) out[i - 1] = "geschafft";
  return { stufen: out, pct: ([1, 2, 3] as Level[]).map((level) => { const t = trio[level]; return t && t.tasks ? pct(t.solved, t.tasks) : null; }) };
}


export { blockZustand };

/** Daten für die Typst-Vorlage (Vertrag: packages/kern/typst/gespraechsbogen-beispiel.json). Nur fertige Texte, keine Eingaben. */
/** Beispielaufgabe zu einer Fehlerart (aus dem Generator, nie die Eingabe des Kindes); null, wenn keine Aufgaben erzeugt werden können */
export type TalkExample = (blockId: string, level: Level, code: string) => ReturnType<typeof mistakeExample>;
export const talkExample = (makeTask: TaskFactory | undefined): TalkExample =>
  (blockId, level, code) => mistakeExample(makeTask, blockId, level, code, (task) => taskShort(task as Task, 420), mistakeCode);

/** Aufgabentext für Eltern: nur die Frage, ohne Auswahl, Tabellen und Antwortfeld; zu Langes oder Unlesbares fällt weg (dann bleibt Fehlerart und Regel) */
export function shortQuestion(text: string, max = 100): string | null {
  let t = text.replace(/\s+/g, " ").trim();
  t = t.split(/\s*(?:Optionen:|– Antwort|\|)/)[0].replace(/[:\s]+$/, "").replace(/\s*…$/, "");
  const q = t.indexOf("?");
  if (q >= 0) t = t.slice(0, q + 1);
  if (t.length < 12) return null;
  return t.length <= max ? t : t.slice(0, max - 1).replace(/\s+\S*$/, "") + " …";
}

/**
 * Häufige Fehler des Kindes für den Bogen: dieselbe Fehlerart in mindestens 2 Runden derselben Übung, nur Übungen, die noch
 * nicht sicher sind. Höchstens `max` Einträge, häufigste zuerst. Beispiel = typische Aufgabe mit falscher und richtiger Antwort
 * aus dem Generator (keine Eingabe des Kindes, kein Klassenvergleich).
 */
export function talkMistakes(ctx: Ctx, kidId: string, range: LsRange, max: number, example?: TalkExample) {
  // gleiche Liste und Reihenfolge wie „Das fällt auf“ und „Fürs Gespräch“ (kidMistakes), je Übung nur die häufigste Fehlerart
  const seen = new Set<string>();
  return kidMistakes(ctx, kidId, range)
    .filter((e) => (seen.has(e.blockId) ? false : (seen.add(e.blockId), true)))
    .slice(0, max)
    .map((e) => {
      const ex = example?.(e.blockId, e.level, e.code) ?? null;
      const question = ex ? shortQuestion(ex.task) : null;
      return {
        uebung: ctx.catalog.get(e.blockId)!.title,
        art: e.tag,
        ...(e.rule ? { regel: e.rule } : {}),
        runden: e.rounds,
        selbst: e.fixed,
        zuletzt: wdm(dayOf(e.last)),
        ...(question ? { beispiel: { aufgabe: question, ...(ex?.wrong && ex.right ? { falsch: ex.wrong, richtig: ex.right } : {}) } } : {}),
      };
    });
}

export function talkSheetData(ctx: Ctx, kidId: string, range: LsRange, options: TalkSheetOptions, example?: TalkExample) {
  const kid = ctx.students.find((s) => s.id === kidId)!;
  // dieselben Kapitel wie auf der Seite des Kindes (inkl. frei Geübtem), Basis „geübte Übungen“ (Abnahme M1/M2)
  const defs: ChapterDef[] = kidChapterDefs(ctx, kidId).filter((c) => !c.freeOnly);
  const chapters = kidChapters(ctx, kidId, defs, range);
  const rounds = roundsOf(ctx, kidId, range);
  const hw = homeworkEntries(ctx, kidId, range);
  const weeks = weekBars(ctx, kidId, range, 8);
  const sureBlocks = chapters.flatMap((c) => c.sections.flatMap((s) => s.blocks)).filter((b) => b.status === "sicher");
  const from = { year: Number(range.from.slice(0, 4)) }, to = { year: Number(range.to.slice(0, 4)) };
  const vorname = kid.name.trim().split(/\s+/)[0] ?? kid.name;

  // dieselbe Liste und dieselben Zahlen wie „Fortschritt“ in der App und „besser geworden“ beim Kind
  const better = betterList(ctx, kidId, range);
  const besser = better.slice(0, 3).map((u) => ({
    titel: ctx.catalog.get(u.blockId)!.title, stufe: LEVEL_NAME[u.level],
    vorher: { datum: dm(dayOf(u.firstAt)), richtig: u.before.ok, von: u.before.tasks },
    jetzt: { datum: dm(dayOf(u.lastAt)), richtig: u.now.ok, von: u.now.tasks },
  }));
  const upBlocks = new Set(better.map((u) => u.blockId));

  // „Das übst du als Nächstes“ = dieselbe Liste wie „Das könntest du noch üben“ beim Kind (nextSteps)
  const trios = new Map(chapters.flatMap((c) => c.sections.flatMap((s) => s.blocks)).map((b) => [b.id, b.trio] as const));
  const noch = nextSteps(ctx, kidId, 3).map((n) => ({ titel: n.title, stufen: stufen(trios.get(n.blockId) ?? blockTrioFor(ctx, kidId, n.blockId, range)).stufen, tipp: n.short }));
  let hinweis: string | null = null;
  for (const chapter of chapters.filter((c) => !options.ohneKapitel.includes(c.key))) {
    const open = chapter.sections.flatMap((s) => s.blocks).filter((b) => b.status !== "sicher");
    const help = open.some((b) => b.status === "hilfe");
    if (!hinweis && !help && chapter.status !== "sicher" && chapter.practiced >= coverageNeeded(chapter.total) && sureNeeded(chapter.practiced) - chapter.sure === 1 && open.length) hinweis = `Schaffst du eine davon auf mittel, ist Kapitel ${chapter.number} sicher.`;
  }

  const anyWeek = weeks.some((w) => w.homework + w.free > 0);
  return {
    schueler: { name: kid.name, vorname, klasse: ctx.className },
    zeitraum: { text: `${wdm(range.from)}${from.year !== to.year ? from.year : ""} bis ${wdm(range.to)}${to.year}`, kurz: `${wdm(range.from)} bis ${wdm(range.to)}${to.year}` },
    stand: `${wdm(ctx.today)}${ctx.today.slice(0, 4)}`,
    optionen: {
      geleistet: options.geleistet, wochen: options.wochen && anyWeek, hausaufgabenEinzeln: options.hausaufgabenEinzeln, kapitel: options.kapitel,
      einzelneUebungen: options.einzelneUebungen, zahlenAnStufen: options.zahlenAnStufen, besser: options.besser, nochUeben: options.nochUeben,
      haeufigeFehler: options.haeufigeFehler, ziele: options.ziele, zieleAnzahl: 2, unterschriften: options.unterschriften,
    },
    geleistet: {
      tage: new Set(rounds.map((r) => r.day)).size,
      // Summe der Kapitel – dieselbe Zahl wie in der Kinderliste und auf der Seite des Kindes
      aufgaben: chapters.reduce((n, c) => n + c.tasks, 0),
      freiwillig: rounds.filter((r) => !r.assignmentId).reduce((n, r) => n + r.tasks, 0),
      hausaufgaben: (() => { const c = homeworkSummary(hw, ctx.today); return { erledigt: c.done, faellig: c.due, laufend: c.running, vorzeitig: c.early }; })(),
      sicher: sureBlocks.length,
      aufDemWeg: chapters.flatMap((c) => c.sections.flatMap((s) => s.blocks)).filter((b) => b.status === "weg").length,
      leichtGeschafft: leichtCount(chapters.flatMap((c) => c.sections.flatMap((s) => s.blocks))),
      sicherSchwer: chapters.flatMap((c) => c.sections.flatMap((s) => s.blocks)).filter((b) => b.trio[3]?.sure).length,
    },
    wochen: weeks.map((w) => ({ montag: dm(w.start), hausaufgabe: w.homework, freiwillig: w.free })),
    hausaufgaben: hw.slice(0, 8).map((h) => ({
      titel: h.title, bis: h.due ? wdm(h.due) : "–",
      stand: h.state === "puenktlich" || h.state === "erledigt" ? "erledigt" : h.state === "spaeter" ? `erledigt ${h.doneOn ? wdm(h.doneOn) : ""}`.trim() : h.state === "laeuft" ? "läuft" : "offen",
    })),
    kapitel: chapters.map((c) => ({
      nummer: c.number, titel: c.title, zeigen: !options.ohneKapitel.includes(c.key),
      status: c.status === "sicher" ? "sicher" : c.status === "offen" ? "offen" : c.status === "hilfe" ? "schwierig" : "weg",
      ...(c.partial ? { imGeuebten: true } : {}),
      aufgaben: c.tasks,
      abschnitte: c.sections.map((s) => ({
        titel: s.title,
        uebungen: s.blocks.map((b) => { const st = stufen(b.trio); return { titel: b.title, stufen: st.stufen, zustand: blockZustand(b), ohneLoesungsweg: st.pct, ...(upBlocks.has(b.id) ? { besser: true } : {}) }; }),
      })),
    })),
    besser,
    haeufigeFehler: talkMistakes(ctx, kidId, range, 2, example),
    sicherText: SURE_TEXT,
    zielText: GOAL_TEXT,
    nochUeben: { ...(hinweis ? { hinweis } : {}), uebungen: noch },
  };
}

const TYPST_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "typst");
/** Vorlage austauschbar: Datei in server/typst/ der App oder gemeinsam in packages/kern/typst/ (Standard gespraechsbogen-ideal.typ, früher gespraechsbogen.typ), gewählt über GESPRAECHSBOGEN_VORLAGE */
export function templatePath(name = process.env.GESPRAECHSBOGEN_VORLAGE || "gespraechsbogen-ideal.typ"): string {
  if (!/^[a-z0-9][a-z0-9_-]*\.typ$/i.test(name)) throw new HttpError(500, "Die Vorlage für den Gesprächsbogen ist falsch eingestellt.");
  // eigene Vorlage der App (server/typst) zuerst, sonst die gemeinsame im Kern (packages/kern/typst)
  const own = path.join(TYPST_DIR, name);
  const file = fs.existsSync(own) ? own : kernVorlage(name);
  if (!file) throw new HttpError(500, "Die Vorlage für den Gesprächsbogen fehlt.");
  return file;
}

let running = 0;
const MAX_PARALLEL = 2;
const TIMEOUT_MS = 20_000;

/** Seitenzahl einer PDF-Datei (Seitenobjekte zählen) */
export const pdfPages = (pdf: Buffer) => (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

/**
 * Kompiliert die Vorlage mit den Daten zu einem PDF bzw. zu PNG-Seiten (Vorschau). Typst läuft mit festem --root (eigenes
 * Arbeitsverzeichnis, darin nur Vorlage und Daten), nur mit den mitgelieferten Schriften, mit Zeitlimit und ohne Shell.
 * Nutzereingaben gelangen nur als JSON-Werte in die Vorlage (Typst setzt sie als Text, nie als Markup).
 * PNG: alle Seiten werden erzeugt (Seitenzahl), zurück kommt die erste.
 */
export async function compileTypst(data: unknown, template = templatePath(), format: { png?: { ppi: number } } = {}): Promise<{ file: Buffer; pages: number }> {
  if (running >= MAX_PARALLEL) throw new HttpError(503, "Gerade entstehen schon mehrere Gesprächsbögen. Bitte gleich noch einmal.");
  running++;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mm-bogen-"));
  try {
    fs.copyFileSync(template, path.join(dir, "bogen.typ"));
    fs.writeFileSync(path.join(dir, "daten.json"), JSON.stringify({ ...(data as object), app: { name: profil.name, fach: profil.fach } }));
    const bin = process.env.TYPST_BIN || "typst";
    const out = format.png ? path.join(dir, "seite-{p}.png") : path.join(dir, "bogen.pdf");
    const args = ["compile", "--root", dir, "--font-path", path.join(TYPST_DIR, "fonts"), "--ignore-system-fonts", "--input", "daten=daten.json"];
    if (format.png) args.push("--format", "png", "--ppi", String(Math.round(format.png.ppi)));
    args.push(path.join(dir, "bogen.typ"), out);
    await new Promise<void>((resolve, reject) => {
      execFile(
        bin, args,
        { timeout: TIMEOUT_MS, killSignal: "SIGKILL", maxBuffer: 1024 * 1024, env: { PATH: process.env.PATH ?? "", HOME: dir, TYPST_PACKAGE_CACHE_PATH: dir } },
        (error, _stdout, stderr) => {
          if (!error) return resolve();
          const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
          if (!missing) console.error(`[export] Typst fehlgeschlagen: ${String(stderr).slice(0, 600)}`);
          reject(new HttpError(missing ? 503 : 500, missing ? "Der PDF-Export ist auf diesem Server noch nicht eingerichtet (Typst fehlt)." : "Der Gesprächsbogen konnte nicht erzeugt werden."));
        },
      );
    });
    if (format.png) {
      const pages = fs.readdirSync(dir).filter((f) => /^seite-\d+\.png$/.test(f)).sort((x, y) => Number(x.match(/\d+/)![0]) - Number(y.match(/\d+/)![0]));
      return { file: fs.readFileSync(path.join(dir, pages[0])), pages: pages.length };
    }
    const pdf = fs.readFileSync(path.join(dir, "bogen.pdf"));
    return { file: pdf, pages: pdfPages(pdf) };
  } finally {
    running--;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Gesprächsbogen als PDF oder PNG: passt er nicht auf eine Seite, werden die einzelnen Übungen ausgeblendet (Kapitel-Zeilen bleiben) */
export async function renderTalkSheet(data: ReturnType<typeof talkSheetData>, format: { png?: { ppi: number } } = {}): Promise<{ file: Buffer; pdf: Buffer; pages: number; shortened: boolean }> {
  const first = await compileTypst(data, templatePath(), format);
  if (first.pages > 1 && data.optionen.einzelneUebungen) {
    // 1. Stufe: ohne einzelne Übungen und ohne Hausaufgaben-Liste (Kapitel-Zeilen bleiben); 2. Stufe: zusätzlich nur der häufigste Fehler
    const shorter = { ...data, optionen: { ...data.optionen, einzelneUebungen: false, hausaufgabenEinzeln: false } };
    let second = await compileTypst(shorter, templatePath(), format);
    if (second.pages > 1 && data.haeufigeFehler.length > 1) second = await compileTypst({ ...shorter, haeufigeFehler: data.haeufigeFehler.slice(0, 1) }, templatePath(), format);
    if (second.pages < first.pages) return { file: second.file, pdf: second.file, pages: second.pages, shortened: true };
  }
  return { file: first.file, pdf: first.file, pages: first.pages, shortened: false };
}

// ---------------------------------------------------------------------------
// Vorschau: PNG-Cache (LRU) nach Hash aus Vorlage, Daten und Auflösung

export interface Preview { png: Buffer; pages: number; shortened: boolean; etag: string }
const PREVIEW_MAX = 80;
const previewCache = new Map<string, Preview>();

export const previewKey = (data: unknown, ppi: number, template = templatePath()) =>
  crypto.createHash("sha256").update(template).update("\u0000").update(String(ppi)).update("\u0000").update(JSON.stringify(data)).digest("base64url").slice(0, 32);

/** Vorschau aus dem Zwischenspeicher oder neu erzeugt (cached = true, wenn schon vorhanden) */
export async function talkSheetPreview(data: ReturnType<typeof talkSheetData>, ppi: number): Promise<Preview & { cached: boolean }> {
  const key = previewKey(data, ppi);
  const hit = previewCache.get(key);
  if (hit) {
    previewCache.delete(key);
    previewCache.set(key, hit);
    return { ...hit, cached: true };
  }
  const { file, pages, shortened } = await renderTalkSheet(data, { png: { ppi } });
  const entry: Preview = { png: file, pages, shortened, etag: `"${key}"` };
  previewCache.set(key, entry);
  while (previewCache.size > PREVIEW_MAX) previewCache.delete(previewCache.keys().next().value!);
  return { ...entry, cached: false };
}

/** Vorschau-Drosselung: eigenes, großzügiges Limit je Lehrkraft (nicht im Export-Protokoll) */
const PREVIEWS_PER_HOUR = 600;
const previewTimes = new Map<string, number[]>();
export function checkPreviewLimit(teacherId: string, now = Date.now()) {
  const list = (previewTimes.get(teacherId) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  if (list.length >= PREVIEWS_PER_HOUR) throw new HttpError(429, "Sehr viele Vorschauen in kurzer Zeit. Bitte kurz warten.");
  list.push(now);
  previewTimes.set(teacherId, list);
}

/** Optionen aus der Anfrage (?geleistet=0 …, ohne=Kapitel-Schlüssel,Komma-getrennt) – alles andere wird ignoriert */
export function parseTalkOptions(query: Record<string, string | undefined>, defaults: TalkSheetOptions): TalkSheetOptions {
  const flag = (key: keyof TalkSheetOptions) => (query[key] === "1" ? true : query[key] === "0" ? false : (defaults[key] as boolean));
  return {
    geleistet: flag("geleistet"), wochen: flag("wochen"), hausaufgabenEinzeln: flag("hausaufgabenEinzeln"), kapitel: flag("kapitel"),
    einzelneUebungen: flag("einzelneUebungen"), zahlenAnStufen: flag("zahlenAnStufen"), besser: flag("besser"), nochUeben: flag("nochUeben"),
    haeufigeFehler: flag("haeufigeFehler"), ziele: flag("ziele"), unterschriften: flag("unterschriften"),
    ohneKapitel: (query.ohne ?? "").split(",").map((k) => k.trim()).filter((k) => /^[0-9a-z.-]{1,20}$/i.test(k)).slice(0, 40),
  };
}

// für Tests
export const _internal = { stufen, levelStatus };
export type { ClassTrio };
