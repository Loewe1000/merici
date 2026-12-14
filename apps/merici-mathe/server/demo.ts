// Beispieldaten für den Demo-Modus (DEMO_MODE=true): Klasse 5a, Demo-Lehrkraft, zehn ausgedachte
// Schüler:innen, Zuweisungen auf fertige Blöcke und simulierte Übungsrunden. Der Stand je Block entsteht wie
// im echten Betrieb über applyRun (src/content/progress.ts), damit die Lehrer-Matrix bunt ist.
//
// Die Demo-Daten tragen die Markierung origin/source = 'demo'. Ändert sich DEMO_VERSION oder die Liste der
// fertigen Blöcke, werden sie beim Start gelöscht und neu angelegt – echte (IServ-/CSV-)Daten bleiben unberührt.
//
// Dieselben Beispieldaten bekommt eine eingeladene Lehrkraft beim ersten Einlösen ihres Einladungscodes
// (kern/server/invitations.ts, EINLADUNGEN=true): createInvitedTeacherSeeder legt für sie eine eigene Beispielklasse mit
// denselben zehn Kindern, Hausaufgaben, Fragen, Lob-Karten und Übungsrunden an (Kennungen mit eigenem Präfix,
// origin 'local', source 'manual', ohne die 5b). Der Demo-Modus selbst bleibt dabei unverändert.

import crypto from "node:crypto";
import type { Level } from "../src/content/types.ts";
import { practiceNote, applyOutcome, applyRun, clampLevel, DEFAULT_RUN_LENGTH, initialBlockState, runScore, suggestLevel, type ItemResult, type Outcome, type RoundMistake } from "../src/content/progress.ts";
import { getMeta, run, setMeta, transaction, type Db } from "./db.ts";
import { saveBlockState, type BlockCatalog, type CatalogBlock, type StoredBlockState } from "./blocks.ts";
import type { DemoLogger, DemoMistakes } from "./demo-logs.ts";
import type { PracticeSheet, TaskLog } from "../src/shared/api-types.ts";
import type { CalcMethodPrefs } from "@schule/luecken/src/content/methods.ts";
import { insertSheet } from "@schule/kern/server/sheets.ts";
import type { InvitedTeacherSeeder } from "@schule/kern/server/invitations.ts";

// Kennung der Demo-Lehrkraft: steht im Kern (kern/server/sessions.ts), weil dort die Admin-Prüfung sie braucht
import { DEMO_TEACHER_ID } from "@schule/kern/server/sessions.ts";
export { DEMO_TEACHER_ID };
export const DEMO_STUDENT_ID = "demo-student-1";
const DEMO_CLASS_ID = "demo-class-5a";
const DEMO_VERSION = 13;

// Eindeutig ausgedachte Namen (Vorname + Nachnamen-Initial) und ein Übungsprofil für die Simulation (sieben Wochen):
// ability = Sicherheit am Anfang, trend = Zuwachs bis heute, perWeek = Übungstage je Woche, stop = hört vor so vielen
// Tagen auf (Pause), habit = wie oft derselbe Fehler wiederkehrt, reliable = Hausaufgaben pünktlich, loggedIn = je angemeldet,
// methods = selbst gewählte schriftliche Rechenverfahren (user_prefs.calc_methods; fehlt = noch nicht gefragt).
interface DemoProfile { name: string; ability: number; trend?: number; perWeek?: number; stop?: number; habit?: number; reliable?: number; bold?: boolean; loggedIn?: boolean; methods?: CalcMethodPrefs }
const STUDENTS: DemoProfile[] = [
  { name: "Lina K.", ability: 0.8, trend: 0.08, perWeek: 3, reliable: 0.95 },
  { name: "Mats B.", ability: 0.92, trend: 0.04, perWeek: 3, reliable: 0.95, bold: true },
  { name: "Emil S.", ability: 0.42, trend: 0.45, perWeek: 3, reliable: 0.8, methods: { sub: "ee" } },
  { name: "Nele W.", ability: 0.85, perWeek: 2, reliable: 0.9 },
  { name: "Jonas F.", ability: 0.38, trend: 0.05, perWeek: 2, habit: 0.9, reliable: 0.55 },
  { name: "Ida R.", ability: 0.7, trend: 0.1, perWeek: 2, reliable: 0.8, methods: { sub: "ae" } },
  { name: "Paul H.", ability: 0.6, loggedIn: false },
  { name: "Mira T.", ability: 0.88, trend: 0.05, perWeek: 2, reliable: 0.9, methods: { mul: "gitter" } },
  { name: "Ben A.", ability: 0.72, trend: 0.08, perWeek: 2, reliable: 0.85, methods: { div: "kurz" } },
  { name: "Frieda L.", ability: 0.62, perWeek: 3, stop: 12, reliable: 0.6 },
];
/** Tage, über die die Demo-Runden verteilt sind */
const DEMO_DAYS = 48;

/** Kleiner deterministischer Zufallsgenerator, damit die Beispieldaten reproduzierbar sind. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function daysAgo(days: number, hour = 10): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hour, Math.floor(days * 7) % 60, 0, 0);
  return d.toISOString();
}

function dateInDays(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Fertige Blöcke aus Kapitel 1, Abschnitte 1.1–1.8, in Buchreihenfolge. */
export function demoBlocks(catalog: BlockCatalog): CatalogBlock[] {
  const inRange = [...catalog.values()].filter((b) => {
    if (!b.ready || b.workshop || b.grade !== 5 || b.chapter !== "1") return false;
    const n = Number(b.section.split(".")[1]);
    return b.section.startsWith("1.") && n >= 1 && n <= 8;
  });
  const pool = inRange.length ? inRange : [...catalog.values()].filter((b) => b.ready && !b.workshop);
  return pool.sort((a, b) => a.order - b.order);
}

/** Kennung aus Demo-Version und fertigen Blöcken – ändert sie sich, werden die Demo-Daten neu erzeugt.
 *  Werkstatt-Übungen zählen nicht mit (sonst würde jede Freigabe die Demo-Daten neu erzeugen). */
function demoFingerprint(catalog: BlockCatalog): string {
  const ids = [...catalog.values()].filter((b) => b.ready && !b.workshop).map((b) => `${b.id}/${b.levels.join("")}`);
  return `${DEMO_VERSION}:${crypto.createHash("sha256").update(ids.join("|")).digest("hex").slice(0, 16)}`;
}

function deleteDemoData(db: Db) {
  // Kaskaden: Klassen → Mitgliedschaften/Zuweisungen; Personen → Ergebnisse, Stände, Sitzungen.
  // Meldungen hängen nur lose an Person und Klasse (SET NULL), deshalb eigens löschen.
  run(db, "DELETE FROM reports WHERE id LIKE 'demo-%'");
  run(db, "DELETE FROM classes WHERE source = 'demo'");
  run(db, "DELETE FROM users WHERE origin = 'demo'");
}

export const DEMO_SHEET_SLUG = "demo-wiederholung-runden";

/**
 * Für wen die Beispieldaten entstehen. Feste Kennungen entstehen aus dem Präfix: „demo“ ergibt wie bisher demo-class-5a
 * (classId), demo-student-1, demo-assignment-1, demo-report-1 usw.
 */
interface SeedTarget {
  prefix: string;
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  /** Lehrkraft neu anlegen (Demo-Modus); sonst gibt es sie schon (eingeladene Lehrkraft) */
  newTeacher: boolean;
  /** users.origin der Kinder (und der neuen Lehrkraft) */
  origin: "demo" | "local";
  /** classes.source und memberships.source */
  source: "demo" | "manual";
  sheetSlug: string;
  /** zweite Klasse 5b (nur Demo-Modus) */
  otherClass: boolean;
}

/** 5b (nur Demo-Modus), zwei Fragen aus der Klasse, zwei Lob-Karten. */
function seedDemoExtras(db: Db, t: SeedTarget, problemBlock: CatalogBlock, homeworkBlock: CatalogBlock) {
  const student = (n: number) => `${t.prefix}-student-${n}`;
  if (t.otherClass) seedOtherClass(db);

  // Fragen der Kinder: Jonas (neu, noch nicht gelesen) und Lina (beantwortet, die Antwort ist für sie neu)
  const report = (id: string, studentId: string, block: CatalogBlock, category: string, comment: string, at: string, state: string, taskNumber: number) =>
    run(
      db,
      "INSERT INTO reports (id, created_at, user_id, role, class_id, block_id, level, kind, category, comment, context_json, status) VALUES (?, ?, ?, 'student', ?, ?, 1, 'report', ?, ?, ?, 'neu')",
      id, at, studentId, t.classId, block.id, category, comment,
      JSON.stringify({ state, source: "block", title: block.title, taskNumber, taskCount: 6, route: `#/ueben/${block.id}/1` }),
    );
  report(`${t.prefix}-report-1`, student(5), problemBlock, "task", "Ich weiß nicht, welche Säule gemeint ist.", daysAgo(1, 15), "wrong", 3);
  report(`${t.prefix}-report-2`, student(1), homeworkBlock, "hint", "Der Tipp sagt nicht, wo ich anfangen soll.", daysAgo(5, 16), "edit", 2);
  run(db, "UPDATE reports SET teacher_status = 'erledigt', reporter_status = 'erledigt', reporter_updated_at = ? WHERE id = ?", daysAgo(4, 9), `${t.prefix}-report-2`);
  run(
    db,
    "INSERT INTO report_messages (id, report_id, created_at, side, kind, author_id, author_name, text) VALUES (?, ?, ?, 'staff', 'reply', ?, ?, ?)",
    `${t.prefix}-report-2-a`, `${t.prefix}-report-2`, daysAgo(4, 9), t.teacherId, t.teacherName, "Danke, Lina! Schau zuerst auf die Ziffer rechts neben der Rundungsstelle.",
  );

  // Lob-Karten: Emil hat sich bedankt, Lina hat ihre Karte geöffnet
  const card = (id: string, studentId: string, message: string, motif: string, at: string, thanked: boolean) =>
    run(
      db,
      "INSERT INTO praise_cards (id, class_id, student_id, teacher_id, reasons_json, message, motif, created_at, seen_at, opened_at, thanked_at) VALUES (?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?)",
      id, t.classId, studentId, t.teacherId, message, motif, at, at, at, thanked ? at : null,
    );
  card(`${t.prefix}-praise-1`, student(3), "Du bist drangeblieben, und jetzt klappt das Runden auf mittel sicher. Stark!", "wiese", daysAgo(9, 13), true);
  card(`${t.prefix}-praise-2`, student(1), "Du übst regelmäßig, das zahlt sich aus. Weiter so, Lina!", "sterne", daysAgo(6, 12), false);
}

/** 5b: Frau Demo ist in der IServ-Gruppe, betreut sie aber nicht (nur Demo-Modus) */
function seedOtherClass(db: Db) {
  const created = daysAgo(DEMO_DAYS + 3);
  run(db, "INSERT INTO classes (id, name, grade, source, created_at) VALUES ('demo-class-5b', '5b', 5, 'demo', ?)", created);
  run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('demo-class-5b', ?, 'teacher', 'demo', ?)", DEMO_TEACHER_ID, created);
  ["Ole P.", "Sara M.", "Tim K."].forEach((name, i) => {
    run(db, "INSERT INTO users (id, name, role, origin, has_logged_in, created_at) VALUES (?, ?, 'student', 'demo', 1, ?)", `demo-5b-${i + 1}`, name, created);
    run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('demo-class-5b', ?, 'student', 'demo', ?)", `demo-5b-${i + 1}`, created);
  });
}

/**
 * Veröffentlichte Beispiel-Übungsseite der Lehrkraft (2–3 fertige Blöcke zum Runden, je „mindestens 8“, dazu alles
 * gemischt), der Klasse freigegeben. Liefert Plan-ID und Übungen der Einzel-Zeilen (für Runden über den Plan).
 */
function seedDemoSheet(db: Db, t: SeedTarget, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], at: string): { id: string; blocks: CatalogBlock[] } | null {
  const ready = [...catalog.values()].filter((b) => b.ready && !b.workshop).sort((a, b) => a.order - b.order);
  const runden = ready.filter((b) => b.id.startsWith("runden-"));
  const picked = (runden.length >= 2 ? runden : ready).slice(0, 3);
  if (picked.length === 0) return null;
  try {
    const id = insertSheet(
      db,
      t.teacherId,
      {
        slug: t.sheetSlug,
        title: "Wiederholung Runden",
        subtitle: "Beispiel-Trainingsplan (Demo)",
        intro: "Übe hier ohne Konto, wähle leicht, mittel oder schwer. Es wird nichts gespeichert.",
        published: true,
        rules: { countBy: "min", count: 8, levelBy: "child", startLevel: 1 },
        sections: [
          {
            title: "Runden",
            items: picked.map((b) => ({ text: b.title, blockIds: [b.id] })),
          },
          ...(picked.length > 1 ? [{ title: "Zum Schluss", items: [{ text: "Alles gemischt", blockIds: picked.map((b) => b.id), mix: true, countBy: "child" as const }] }] : []),
        ],
      },
      builtinSheets,
      at,
    );
    run(db, "INSERT INTO sheet_classes (sheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", id, t.classId, t.teacherId, at);
    return { id, blocks: picked };
  } catch {
    // Adresse schon von einer echten Lehrkraft vergeben – Demo-Seite dann weglassen.
    return null;
  }
}

interface Round {
  student: number;
  block: CatalogBlock;
  startLevel: Level;
  count: number;
  assignmentId: string | null;
  at: string;
  /** über den freigegebenen Plan (Zeile = Übung) */
  sheetId?: string;
  /** feste Stufe ohne Stufenwechsel (Verlauf an einer Übung) */
  fixedLevel?: Level;
  /** feste Sicherheit statt Profil (Verlauf an einer Übung) */
  ability?: number;
  /** wie oft derselbe Fehler kommt (statt Profil) */
  habit?: number;
}

/**
 * Legt die Demo-Daten an. `makeLog` (aus demo-logs.ts) erzeugt Lösungsprotokolle für die Runden der ersten
 * fünf Kinder; ohne `makeLog` gibt es nur Ergebnisse und Stände.
 */
export function seedDemoData(
  db: Db,
  catalog: BlockCatalog,
  makeLog?: DemoLogger,
  builtinSheets: readonly PracticeSheet[] = [],
  makeMistakes?: DemoMistakes,
): "seeded" | "reseeded" | false {
  const fingerprint = demoFingerprint(catalog);
  const previous = getMeta(db, "demo_version") ?? getMeta(db, "demo_seeded");
  const hasDemoRows = Boolean(db.prepare("SELECT 1 FROM users WHERE origin = 'demo' LIMIT 1").get());
  if (previous === fingerprint && hasDemoRows) return false;

  transaction(db, () => {
    if (hasDemoRows) deleteDemoData(db);
    seedClassData(db, DEMO_TARGET, catalog, makeLog, builtinSheets, makeMistakes);
    setMeta(db, "demo_seeded", new Date().toISOString());
    setMeta(db, "demo_version", fingerprint);
  });
  return hasDemoRows ? "reseeded" : "seeded";
}

const DEMO_TARGET: SeedTarget = {
  prefix: "demo", classId: DEMO_CLASS_ID, className: "5a", teacherId: DEMO_TEACHER_ID, teacherName: "Frau Demo", newTeacher: true,
  origin: "demo", source: "demo", sheetSlug: DEMO_SHEET_SLUG, otherClass: true,
};

/** Name der Beispielklasse einer eingeladenen Lehrkraft */
export const INVITED_CLASS_NAME = "5a (Beispiel)";

/**
 * Beispielklasse für eine eingeladene Lehrkraft (kern/server/invitations.ts): dieselben Kinder, Hausaufgaben und
 * Übungsrunden wie im Demo-Modus, aber mit eigenen Kennungen (Präfix „inv-…“), origin 'local' und source 'manual',
 * ohne die 5b. Läuft in der Transaktion des Einlösens (deshalb hier keine eigene).
 */
export function createInvitedTeacherSeeder(
  catalog: BlockCatalog,
  builtinSheets: readonly PracticeSheet[] = [],
  makeLog?: DemoLogger,
  makeMistakes?: DemoMistakes,
): InvitedTeacherSeeder {
  return (db, teacher) => {
    const prefix = `inv-${crypto.randomBytes(6).toString("hex")}`;
    seedClassData(db, {
      prefix, classId: `${prefix}-class-5a`, className: INVITED_CLASS_NAME, teacherId: teacher.id, teacherName: teacher.name, newTeacher: false,
      origin: "local", source: "manual", sheetSlug: `${DEMO_SHEET_SLUG}-${prefix.slice(4)}`, otherClass: false,
    }, catalog, makeLog, builtinSheets, makeMistakes);
    return { classId: `${prefix}-class-5a` };
  };
}

/** Klasse, Lehrkraft (falls neu), Kinder, Übungsseite, Hausaufgaben und Runden; ohne eigene Transaktion */
function seedClassData(
  db: Db,
  t: SeedTarget,
  catalog: BlockCatalog,
  makeLog?: DemoLogger,
  builtinSheets: readonly PracticeSheet[] = [],
  makeMistakes?: DemoMistakes,
): void {
  const blocks = demoBlocks(catalog);
  const studentIdOf = (index: number) => `${t.prefix}-student-${index + 1}`;
  {
    const created = daysAgo(DEMO_DAYS + 3);
    run(db, "INSERT INTO classes (id, name, grade, source, created_at) VALUES (?, ?, 5, ?, ?)", t.classId, t.className, t.source, created);
    if (t.newTeacher) {
      run(
        db,
        "INSERT INTO users (id, name, role, origin, has_logged_in, created_at) VALUES (?, ?, 'teacher', ?, 1, ?)",
        t.teacherId, t.teacherName, t.origin, created,
      );
    }
    run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'teacher', ?, ?)", t.classId, t.teacherId, t.source, created);
    run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", t.teacherId, t.classId); // die Lehrkraft betreut die Klasse

    STUDENTS.forEach((student, index) => {
      const id = studentIdOf(index);
      // Ein Kind hat sich „noch nie angemeldet“ – so sieht die Lehrkraft auch diesen Zustand.
      const loggedIn = student.loggedIn === false ? 0 : 1;
      run(db, "INSERT INTO users (id, name, role, origin, has_logged_in, created_at) VALUES (?, ?, 'student', ?, ?, ?)", id, student.name, t.origin, loggedIn, created);
      run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', ?, ?)", t.classId, id, t.source, created);
      // Verfahrenswahl (Demo-Kind 1 hat noch nicht gewählt: so sieht man beim Anmelden die Frage)
      if (student.methods) run(db, "INSERT INTO user_prefs (user_id, calc_methods, updated_at) VALUES (?, ?, ?)", id, JSON.stringify(student.methods), created);
    });

    const sheet = seedDemoSheet(db, t, catalog, builtinSheets, created);

    // Noch keine fertigen Blöcke: nur Klasse und Personen.
    if (blocks.length === 0) return;

    // Zuweisungen: „runden-stelle“, falls fertig, sonst der erste Block; dazu zwei weitere aus anderen Abschnitten.
    const first = blocks.find((b) => b.id === "runden-stelle") ?? blocks[0];
    const chosen = [first];
    for (const b of blocks) {
      if (chosen.length >= 3) break;
      if (!chosen.some((c) => c.id === b.id || c.section === b.section)) chosen.push(b);
    }
    for (const b of blocks) {
      if (chosen.length >= 3) break;
      if (!chosen.some((c) => c.id === b.id)) chosen.push(b);
    }
    const assignmentSpecs = [
      { due: dateInDays(3), note: "Zum Aufwärmen vor der Arbeit.", created: daysAgo(6), count: 8 },
      { due: dateInDays(7), note: null, created: daysAgo(3), count: 6 },
      { due: null, note: null, created: daysAgo(1), count: 6 },
    ];
    const assignments = chosen.map((block, i) => ({
      id: `${t.prefix}-assignment-${i + 1}`,
      block,
      level: clampLevel(i === 1 ? 2 : 1, block.levels),
      ...assignmentSpecs[i],
    }));
    for (const a of assignments) {
      run(
        db,
        "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        a.id, t.classId, a.block.id, a.level, a.count, a.due, a.note, t.teacherId, a.created,
      );
    }

    // Frühere Hausaufgaben (je eine Übung aus weiteren Abschnitten, wöchentlich, Termine in der Vergangenheit) –
    // nur, wenn der Katalog genug Übungen hat (Tests mit kleinem Katalog behalten ihre drei Zuweisungen).
    const pastBlocks: CatalogBlock[] = [];
    for (const b of blocks) {
      if (pastBlocks.length >= 6) break;
      if (!chosen.some((c) => c.id === b.id) && !pastBlocks.some((p) => p.section === b.section)) pastBlocks.push(b);
    }
    const past = pastBlocks.map((block, i) => {
      const createdDays = 45 - i * 7;
      return { id: `${t.prefix}-assignment-${4 + i}`, block, level: clampLevel(i % 3 === 2 ? 2 : 1, block.levels), due: dateInDays(-(createdDays - 5)), note: null, created: daysAgo(createdDays, 8), count: 6, createdDays };
    });
    for (const a of past) {
      run(
        db,
        "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        a.id, t.classId, a.block.id, a.level, a.count, a.due, a.note, t.teacherId, a.created,
      );
    }

    // Hausaufgabe an einzelne Kinder (Teilverteilung): eine weitere Übung für vier Kinder – nur mit großem Katalog
    // (Tests mit kleinem Katalog behalten ihre Zuweisungen). Lina (Demo-Schüler:in) ist dabei, Mats nicht.
    const kidsBlock = pastBlocks.length >= 6 ? blocks.find((b) => !chosen.some((c) => c.id === b.id) && !pastBlocks.some((p) => p.id === b.id)) : undefined;
    const kidsHomework = kidsBlock ? { id: `${t.prefix}-assignment-kids`, block: kidsBlock, level: clampLevel(1, kidsBlock.levels), count: 6, kids: [0, 2, 4, 9] } : null;
    if (kidsHomework) {
      run(
        db,
        "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, note, created_by, created_at, audience) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'students')",
        kidsHomework.id, t.classId, kidsHomework.block.id, kidsHomework.level, kidsHomework.count, dateInDays(5), practiceNote(kidsHomework.block, 1), t.teacherId, daysAgo(2),
      );
      for (const s of kidsHomework.kids) {
        run(db, "INSERT INTO homework_recipients (assignment_id, user_id, added_by, created_at) VALUES (?, ?, ?, ?)", kidsHomework.id, studentIdOf(s), t.teacherId, daysAgo(2));
      }
    }

    // Übungsrunden über sieben Wochen: Hausaufgaben (meist pünktlich, manche später, wenige versäumt) und freies Üben,
    // das im Buch voranschreitet. Lina (Demo-Schüler:in) hat die erste offene Hausaufgabe erledigt.
    const random = rng(5);
    // freies Üben vor allem an den verteilten Übungen, dazu ein paar Nachbarn
    const practice = [...new Set([...past.map((a) => a.block), ...chosen, ...blocks.slice(0, 4)])].sort((a, b) => a.order - b.order);
    const rounds: Round[] = [];
    const push = (student: number, block: CatalogBlock, startLevel: Level, count: number, assignmentId: string | null, at: string) =>
      rounds.push({ student, block, startLevel, count, assignmentId, at });
    const active = (s: number, days: number) => STUDENTS[s].loggedIn !== false && days >= (STUDENTS[s].stop ?? 0);

    past.forEach((a, i) => {
      for (let s = 0; s < STUDENTS.length; s++) {
        // fest verteilt: meist pünktlich, je nach Zuverlässigkeit auch mal später oder gar nicht
        const k = (s * 3 + i * 7) % 10;
        const limit = Math.round((STUDENTS[s].reliable ?? 0.8) * 10);
        const day = k < limit - 1 ? a.createdDays - 1 - Math.floor(random() * 4) : k < limit ? a.createdDays - 6 - Math.floor(random() * 3) : null;
        if (day === null || day < 0 || !active(s, day)) continue;
        push(s, a.block, a.level, a.count, a.id, daysAgo(day, 14 + (s % 5)));
      }
    });
    if (assignments[0]) {
      push(0, assignments[0].block, assignments[0].level, assignments[0].count, assignments[0].id, daysAgo(4, 14));
      for (const s of [1, 2, 4, 5, 7]) push(s, assignments[0].block, assignments[0].level, assignments[0].count, assignments[0].id, daysAgo(3, 13 + (s % 5)));
    }
    if (assignments[1]) for (const s of [1, 3, 6]) if (active(s, 1)) push(s, assignments[1].block, assignments[1].level, assignments[1].count, assignments[1].id, daysAgo(1, 12 + s));
    if (kidsHomework) push(2, kidsHomework.block, kidsHomework.level, kidsHomework.count, kidsHomework.id, daysAgo(1, 16));
    // freies Üben: an perWeek Tagen je Woche eine Übung, ungefähr dort, wo die Klasse im Buch gerade steht
    for (let s = 0; s < STUDENTS.length; s++) {
      const perWeek = STUDENTS[s].perWeek ?? 2;
      for (let day = DEMO_DAYS; day >= 1; day--) {
        if (!active(s, day) || random() > perWeek / 7) continue;
        const at = Math.min(practice.length - 1, Math.max(0, Math.round(((DEMO_DAYS - day) / DEMO_DAYS) * (practice.length - 1)) + Math.floor(random() * 5) - 3));
        push(s, practice[at], STUDENTS[s].bold ? clampLevel(2, practice[at].levels) : 1, DEFAULT_RUN_LENGTH, null, daysAgo(day, 15 + Math.floor(random() * 4)));
      }
    }
    // Emil übt die erste offene Hausaufgabe über drei Wochen auf mittel und wird deutlich besser („Fortschritt“)
    if (assignments[0] && assignments[0].block.levels.includes(2)) {
      for (const [day, ability] of [[20, 0.3], [18, 0.3], [15, 0.35], [12, 0.6], [9, 0.95], [6, 0.97]]) {
        rounds.push({ student: 2, block: assignments[0].block, startLevel: 2, count: 6, assignmentId: null, at: daysAgo(day, 17), fixedLevel: 2, ability });
      }
    }
    // eine echte Problemstelle: eine neu freigegebene Übung, bei der ein Teil der Klasse immer denselben Fehler macht
    const problemBlock = blocks.find((b) => !practice.includes(b) && b.levels.includes(1));
    if (problemBlock) {
      run(db, "INSERT OR IGNORE INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", t.classId, problemBlock.id, t.teacherId, daysAgo(4));
      for (const s of [0, 1, 3, 4, 5, 8]) {
        const weak = [3, 4, 5, 8].includes(s);
        for (const day of [3, 2, 1]) rounds.push({ student: s, block: problemBlock, startLevel: 1, count: 6, assignmentId: null, at: daysAgo(day, 11 + s), fixedLevel: 1, ability: weak ? 0.2 : 0.9, habit: weak ? 0.97 : 0.2 });
      }
    }
    // freigegebener Trainingsplan: ein paar Kinder üben einzelne Zeilen (mindestens 8 → mal geschafft, mal begonnen)
    if (sheet) {
      for (let s = 0; s < 7; s++) {
        if (!active(s, 2)) continue;
        const lines = 1 + Math.floor(random() * sheet.blocks.length);
        for (let k = 0; k < lines; k++) {
          const block = sheet.blocks[k];
          const times = random() < 0.5 ? 2 : 1;
          for (let n = 0; n < times; n++) rounds.push({ student: s, block, startLevel: 1, count: 4 + Math.floor(random() * 3), assignmentId: null, at: daysAgo(2 + k + n, 16 + s % 4), sheetId: sheet.id });
        }
      }
    }
    rounds.sort((a, b) => a.at.localeCompare(b.at));
    // typischer Fehler je Kind und Übung (kehrt je nach Profil öfter wieder)
    const habits = new Map<string, string>();
    const mistakeRandom = rng(31);

    const states = new Map<string, StoredBlockState>(); // `${student}|${block}` → Stand
    const logRandom = rng(99); // eigener Zufall, damit Protokolle die Simulation nicht verändern
    for (const round of rounds) {
      const studentId = studentIdOf(round.student);
      const key = `${studentId}|${round.block.id}`;
      const profile = STUDENTS[round.student];
      const daysBack = (Date.now() - Date.parse(round.at)) / 86_400_000;
      const ability = round.ability ?? Math.min(0.97, profile.ability + (profile.trend ?? 0) * Math.max(0, 1 - daysBack / DEMO_DAYS));
      const before = states.get(key) ?? { ...initialBlockState(round.block, round.startLevel), sessions: 0 };
      // Aufgaben so simulieren, wie die Übungsrunde sie stellt: jeweils auf der gewählten Stufe.
      // Vorschläge „schwerer?“/„leichter?“ nehmen die Demo-Kinder meistens an (die Stufe ändert sich nie von selbst).
      const items: ItemResult[] = [];
      let walk = (round.fixedLevel ? { ...before, level: round.fixedLevel } : before) as StoredBlockState;
      for (let i = 0; i < round.count; i++) {
        const level = walk.level;
        const pFirst = Math.max(0.1, ability - 0.18 * (level - 1));
        const r = random();
        const outcome: Outcome = r < pFirst ? "first" : r < pFirst + 0.5 * (1 - pFirst) ? "second" : "failed";
        const item: ItemResult = { level, outcome };
        items.push(item);
        walk = { ...applyOutcome(walk, item, round.block, round.at), sessions: walk.sessions };
        const suggestion = suggestLevel(walk, items.map((entry) => entry.outcome), round.block);
        if (suggestion && !round.fixedLevel && random() < 0.75) walk = { ...walk, level: suggestion.level, streak: 0 };
      }
      // wie im Browser: Stand aus den Aufgaben, Stufe = zuletzt gewählte
      const after: StoredBlockState = { ...applyRun(before, items, round.block, round.at), level: walk.level, streak: walk.streak, sessions: before.sessions + 1 };
      states.set(key, after);
      // Fehlerarten der Runde (ohne Eingaben), wie der Player sie speichert
      let mistakes: RoundMistake[] | null = null;
      if (makeMistakes) {
        const byCode = new Map<string, RoundMistake>();
        for (const item of items) {
          if (item.outcome === "first") continue;
          // nicht jeder Fehler hat eine vorhergesehene Fehlerart (Flüchtigkeit, Tippfehler)
          if (mistakeRandom() > 0.6 && !profile.habit && !round.habit) continue;
          const options = makeMistakes(round.block.id, item.level, profile.methods);
          if (!options.length) continue;
          const habitKey = `${studentId}|${round.block.id}`;
          if (!habits.has(habitKey)) habits.set(habitKey, options[Math.floor(mistakeRandom() * options.length)].code);
          const pick = mistakeRandom() < (round.habit ?? profile.habit ?? 0.2) ? options.find((o) => o.code === habits.get(habitKey)) ?? options[0] : options[Math.floor(mistakeRandom() * options.length)];
          const entry = byCode.get(pick.code) ?? { code: pick.code, tag: pick.tag, n: 0, fixed: 0, ...(pick.rule ? { rule: pick.rule } : {}) };
          entry.n++;
          if (item.outcome === "second") entry.fixed++;
          byCode.set(pick.code, entry);
        }
        mistakes = [...byCode.values()].sort((x, y) => y.n - x.n).slice(0, 5);
      }
      let log: TaskLog[] | null = null;
      // Protokolle nur für die ersten fünf Kinder und die letzten drei Wochen (die Datenbank bleibt klein)
      if (makeLog && round.student < 5 && daysBack <= 21) {
        const entries = items.map((item) => makeLog(round.block.id, item.level, item.outcome, logRandom, round.at, profile.methods));
        if (entries.every((e): e is TaskLog => e !== null)) log = entries;
      }
      run(
        db,
        `INSERT INTO results (user_id, block_id, level, assignment_id, correct, total, score, created_at, items_json, log_json, sheet_id, entry_key, mistakes_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        studentId, round.block.id, round.startLevel, round.assignmentId, items.filter((i) => i.outcome !== "failed").length, items.length,
        runScore(items), round.at, JSON.stringify(items), log ? JSON.stringify(log) : null, round.sheetId ?? null, round.sheetId ? round.block.id : null,
        mistakes ? JSON.stringify(mistakes) : null,
      );
    }
    for (const [key, state] of states) saveBlockState(db, key.split("|")[0], state);

    // Was im Alltag dazukommt (nur mit großem Katalog, Tests mit kleinem Katalog bleiben unverändert):
    // eine weitere Klasse aus IServ zum Übernehmen, Fragen der Kinder (eine neu, eine beantwortet) und Lob-Karten.
    if (problemBlock && pastBlocks.length >= 6) seedDemoExtras(db, t, problemBlock, assignments[0]?.block ?? problemBlock);
  }
}
