// MCP-Werkzeuge der Kurse (Lehrkraft-Seite): kurse_stand (Lernstand der Klasse, pseudonymisiert) und kurse_freigaben (was die Klasse
// freigegeben hat). Fachunabhängig: Welten, Kapitel und Level kommen aus dem Katalog der App; nie Programme, Lösungen oder Namen.
// Die App ruft `registerCourseMcpTools` in ihrem MCP-Server auf und reicht ihr Werkzeug-Gerüst (`tool`), die Klassenangabe
// (`classRef`, prüft die Einsicht) und die Pseudonyme durch.
import { z } from "zod";
import type { Config } from "@app/server/config.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { requireClassAccess } from "@app/server/access.ts";
import { courseMatrix } from "./course-teacher-stand.ts";
import { classReleases } from "./course-teacher-release.ts";
import { liveWorlds, TASK_BY_ID } from "./course-teacher-catalog.ts";
import { COURSE_TASKS, courseIdOf } from "./course-access.ts";
import { catalog } from "@app/server/course-catalog.app.ts";
import type { CourseCatalog } from "./course-catalog.ts";
import { releasedByRows } from "../src/shared/course-teacher.ts";

const idSchema = z.string().min(1).max(100);

/** Das Werkzeug-Gerüst des MCP-Servers der App (siehe `tool` in server/mcp/tools.ts) */
export type McpToolRegistrar = <S extends z.ZodRawShape>(
  name: string,
  scope: "ergebnisse" | "lesen",
  options: { description: string; readOnly?: boolean; destructive?: boolean },
  shape: S,
  handler: (args: z.infer<z.ZodObject<S>>) => { text: string; data: unknown } | Promise<{ text: string; data: unknown }>,
) => void;

export interface CourseMcpDeps {
  tool: McpToolRegistrar;
  db: Db;
  config: Config;
  user: UserRow;
  /** Klasse mit Einsichtsprüfung und Namen für die Ausgabe */
  classRef: (classId: string) => { id: string; name: string };
  /** Pseudonyme (K-XXXX) der Kinder einer Klasse */
  pseudonyms: (classId: string, studentIds: readonly string[]) => Map<string, string>;
  /** Was die Level sind, für die Beschreibung: z. B. „Programmier-Level in Welten wie „garten“, „rakete“ …“ */
  levelArt: string;
  /** Beispiele für eine Welt-ID im Parameter welt, z. B. „garten, rakete, turtle, lager“ */
  weltBeispiele: string;
}

/** Jahrgang und Thema einer Welt, wenn die App sie kennt (Merici Informatik: nichts, die Ausgabe bleibt gleich) */
const meta = (worldId: string): { jahrgang?: number; thema?: string; thema_titel?: string } => {
  const m = (catalog as Partial<Pick<CourseCatalog, "worldMeta">>).worldMeta?.(worldId);
  return m ? { ...(m.jahrgang !== undefined ? { jahrgang: m.jahrgang } : {}), ...(m.thema ? { thema: m.thema } : {}), ...(m.themaTitel ? { thema_titel: m.themaTitel } : {}) } : {};
};

export function registerCourseMcpTools({ tool, db, config, user, classRef, pseudonyms, levelArt, weltBeispiele }: CourseMcpDeps): void {
  tool("kurse_stand", "ergebnisse", {
    readOnly: true,
    description: `Stand der Klasse in den Kursen (${levelArt}), pseudonymisiert: je Kind (Pseudonym) gelöste Level, gelöste Pflicht-Level, begonnene und hängende Level je Kapitel; hängend = noch nicht gelöst und mindestens 5 Abgaben oder (mind. 2 Abgaben und der letzte Tipp benutzt). Ohne welt die Welt mit der jüngsten Abgabe; die Liste welten zeigt alle Welten mit gelösten und hängenden Leveln der Klasse. Keine Programme, Lösungen oder Namen.`,
  }, { klasse: idSchema, welt: z.string().min(2).max(40).optional().describe(`Welt-ID aus welten (z. B. ${weltBeispiele}); ohne Angabe die zuletzt geübte`) }, ({ klasse, welt }) => {
    const ref = classRef(klasse);
    const matrix = courseMatrix(db, config, klasse, welt);
    const names = pseudonyms(klasse, matrix.students.map((student) => student.id));
    const taskTitle = (id: string) => TASK_BY_ID.get(id)?.title ?? id;
    const data = {
      klasse: ref,
      welt: { id: matrix.world, titel: matrix.title, ...meta(matrix.world) },
      welten: matrix.worlds.map((w) => ({ id: w.id, titel: w.title, ...meta(w.id), level_geloest: w.solved, level_haengt: w.stuck })),
      kapitel: matrix.chapters.map((chapter) => ({ id: chapter.id, nummer: chapter.number, titel: chapter.title, level: chapter.tasks.length, pflicht: chapter.tasks.filter((t) => t.pflicht).length })),
      kinder: matrix.students.map((student) => ({
        kind: names.get(student.id),
        geloest: student.solved, pflicht_geloest: student.pflichtDone, haengt: student.stuck,
        kapitel: Object.fromEntries(matrix.chapters.map((chapter) => {
          const cells = chapter.tasks.map((t) => ({ t, cell: student.cells[t.id] }));
          return [chapter.id, {
            geloest: cells.filter((x) => x.cell?.s === "geloest").length,
            pflicht_geloest: cells.filter((x) => x.t.pflicht && x.cell?.s === "geloest").length,
            begonnen: cells.filter((x) => x.cell?.s === "begonnen").length,
            haengt: cells.filter((x) => x.cell?.s === "haengt").length,
          }];
        })),
        haengt_bei: matrix.chapters.flatMap((chapter) => chapter.tasks).filter((t) => student.cells[t.id]?.s === "haengt").map((t) => ({ level: t.id, titel: taskTitle(t.id), abgaben: student.cells[t.id]!.attempts, hoechster_tipp: student.cells[t.id]!.hint, verstaendnisfrage: student.cells[t.id]!.concept })),
      })).sort((a, b) => String(a.kind).localeCompare(String(b.kind))),
    };
    const stuck = data.kinder.filter((k) => k.haengt > 0).length;
    return { text: `${ref.name} · ${matrix.title}: ${data.kinder.length} Kinder, ${stuck} mit hängenden Leveln (pseudonymisiert).`, data };
  });

  tool("kurse_freigaben", "lesen", {
    readOnly: true,
    description: "Welche Kurse, Kapitel und Level für die Klasse freigegeben sind (Freigabe der Lehrkraft in der App, Seite Aufgaben › Kurse): je Welt, ob ganz, teilweise oder nicht freigegeben, dazu Freigaben nur für einzelne Kinder (nur Anzahl, ohne Namen) und ob alles für alle offen ist (offen_fuer_alle). level_abgewaehlt: Level, die für die Klasse abgewählt sind; die Kinder sehen sie nicht, sie zählen nicht zu level_gesamt.",
  }, { klasse: idSchema }, ({ klasse }) => {
    const ref = classRef(klasse);
    requireClassAccess(db, klasse, user, "view");
    const info = classReleases(db, config, klasse);
    const rows = info.releases;
    const { classWide } = releasedByRows(COURSE_TASKS.map((task) => ({ id: task.id, chapterId: task.chapterId, course: courseIdOf(task) })), rows);
    const worlds = liveWorlds(db).map((world) => {
      const da = world.taskIds.filter((id) => !info.abgewaehlt?.includes(id)), freed = da.filter((id) => classWide.has(id)).length, weg = world.taskIds.length - da.length;
      return { id: world.id, titel: world.title, ...meta(world.id), stand: info.openByDefault || freed === da.length ? "ganz" : freed ? "teilweise" : "nicht", level_frei: info.openByDefault ? da.length : freed, level_gesamt: da.length, ...(weg ? { level_abgewaehlt: weg } : {}) };
    });
    return {
      text: `${ref.name}: ${info.openByDefault ? "alle Kurse offen" : `${worlds.filter((w) => w.stand !== "nicht").length} von ${worlds.length} Welten ganz oder teilweise freigegeben`}.`,
      data: { klasse: ref, offen_fuer_alle: info.openByDefault, welten: worlds, einzelne_kinder: rows.filter((row) => row.studentId !== null).length },
    };
  });
}
