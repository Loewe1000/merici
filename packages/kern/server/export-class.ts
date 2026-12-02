// Export der Klasse (PLAN-LERNSTAND-2): ein Datensatz für das PDF (Typst, server/typst/klasse.typ) und die Excel-Datei
// (server/xlsx.ts). Dieselben Funktionen wie der Bildschirm: Überblick (Jetzt wichtig, Kinder je Stand), Raster je Kapitel
// und die Kinderliste. Keine Eingaben, keine Lösungen, keine Uhrzeiten; Namen auf Wunsch als Nummern (K01 … alphabetisch).

import { LEVEL_NAME, STATUS_LABEL, SURE_TEXT, followUpWords, problemWhy, type KidCount, type LsRange, type LsStatus } from "@app/src/shared/lernstand.ts";
import { buildClassLernstand, buildGrid, buildStudents, classChapters, wdm, type Ctx } from "@app/server/lernstand.ts";
import type { Level } from "@app/src/content/types.ts";
import { colName, type XCell, type XSheet, type XStyle } from "./xlsx.ts";

/** Datum mit Wochentag und Jahr: „Mi 21.10.2026“ (für den Zeitraum); der Stand heute braucht kein Jahr: „Mi 21.10.“ */
const long = (day: string) => `${wdm(day)}${day.slice(0, 4)}`;

export interface ClassExport {
  klasse: string;
  zeitraum: string;
  stand: string;
  /** Satz „Sicher heißt …“ (eine Quelle für App, Bogen und PDF) */
  sicherText: string;
  pseudo: boolean;
  wichtig: {
    geuebt: number; schueler: number; kw: number;
    probleme: { titel: string; ort: string; kinder: number; warum: string }[];
    nachfragen: { name: string; text: string }[];
    loben: { name: string; was: string }[];
  };
  kapitel: { nummer: string; titel: string; verteilt: number; kinder: KidCount; abschnitte: { nummer: string; titel: string; kinder: KidCount }[] }[];
  raster: {
    nummer: string; titel: string;
    uebungen: { titel: string; abschnitt: string; stufen: Level[]; kinder: KidCount }[];
    kinder: { name: string; stand: LsStatus; zellen: { s: LsStatus; sicher: Level[]; aufgaben: number }[] }[];
  }[];
  kinder: {
    name: string; zuletzt: string | null; nieAngemeldet: boolean;
    ha: { puenktlich: number; spaeter: number; versaeumt: number; laufend: number };
    kapitel: { nummer: string; stand: LsStatus; sicher: number; geuebt: number; verteilt: number; aufgaben: number }[];
    hinweis: string | null;
  }[];
  woerter: Record<LsStatus, string>;
  stufen: Record<Level, string>;
}

export function classExportData(ctx: Ctx, range: LsRange, pseudo: boolean): ClassExport {
  const sorted = [...ctx.students].sort((a, b) => a.name.localeCompare(b.name, "de"));
  const nr = new Map(sorted.map((s, i) => [s.id, `K${String(i + 1).padStart(2, "0")}`]));
  const name = (id: string, real: string) => (pseudo ? nr.get(id) ?? real : real);

  const ls = buildClassLernstand(ctx, range);
  const k = ls.kennzahlen;
  const seen = new Set<string>();
  const probleme = ls.chapters.flatMap((c) => c.problems.map((p) => ({ p, ort: `Kapitel ${c.number}` })))
    .filter(({ p }) => (seen.has(p.blockId) ? false : (seen.add(p.blockId), true)))
    .sort((a, b) => b.p.kids - a.p.kids)
    .map(({ p, ort }) => ({ titel: p.title, ort, kinder: p.kids, warum: problemWhy(p) }));

  const defs = classChapters(ctx, range).filter((c) => !c.freeOnly);
  const raster = defs.map((chapter) => {
    const grid = buildGrid(ctx, range, chapter.key);
    const blocks = grid.sections.flatMap((s) => s.blocks.map((b) => ({ ...b, abschnitt: s.number ? `${s.number} ${s.title}` : s.title })));
    return {
      nummer: chapter.number, titel: chapter.title,
      uebungen: blocks.map((b) => ({ titel: b.title, abschnitt: b.abschnitt, stufen: b.levels, kinder: b.kids })),
      kinder: [...grid.students].sort((a, b) => (pseudo ? (nr.get(a.id) ?? "").localeCompare(nr.get(b.id) ?? "") : a.name.localeCompare(b.name, "de"))).map((st) => ({
        name: name(st.id, st.name), stand: st.status,
        zellen: blocks.map((b) => ({ s: st.cells[b.id].status, sicher: st.cells[b.id].sure, aufgaben: st.cells[b.id].tasks })),
      })),
    };
  });

  // je Kind und Kapitel dieselbe Zeile wie in der Kinderliste
  const perChapter = defs.map((c) => ({ key: c.key, number: c.number, rows: new Map(buildStudents(ctx, range, c.key).students.map((r) => [r.id, r])) }));
  const kinder = (pseudo ? [...sorted].sort((a, b) => (nr.get(a.id) ?? "").localeCompare(nr.get(b.id) ?? "")) : sorted).map((kid) => {
    const first = perChapter[0]?.rows.get(kid.id);
    const hw = first?.homework;
    return {
      name: name(kid.id, kid.name),
      zuletzt: first?.last ? wdm(first.last.slice(0, 10)) : null,
      nieAngemeldet: !kid.hasLoggedIn,
      ha: { puenktlich: hw?.onTime ?? 0, spaeter: hw?.late ?? 0, versaeumt: hw?.missed ?? 0, laufend: hw?.running ?? 0 },
      kapitel: perChapter.map((c) => {
        const r = c.rows.get(kid.id)!;
        return { nummer: c.number, stand: r.status, sicher: r.sure, geuebt: r.practiced, verteilt: r.coverage.total, aufgaben: r.tasks };
      }),
      hinweis: first?.notice ? `${first.notice.words}${first.notice.block ? `: ${first.notice.block}` : ""}` : null,
    };
  });

  return {
    klasse: ctx.className,
    zeitraum: `${long(range.from)} bis ${long(range.to)}`,
    stand: wdm(ctx.today),
    sicherText: SURE_TEXT,
    pseudo,
    wichtig: {
      geuebt: k.practiced, schueler: k.students, kw: k.kw, probleme,
      nachfragen: k.followUp.map((f) => ({ name: name(f.studentId, f.name), text: followUpWords(f) })),
      loben: k.newSure.names.map((n) => ({ name: name(n.studentId, n.name), was: n.blocks.join(", ") })),
    },
    kapitel: ls.chapters.filter((c) => !c.freeOnly).map((c) => ({
      nummer: c.number, titel: c.title, verteilt: c.blockIds.length, kinder: c.kids,
      abschnitte: c.sections.map((s) => ({ nummer: s.number, titel: s.title, kinder: s.kids })),
    })),
    raster,
    kinder,
    woerter: STATUS_LABEL,
    stufen: LEVEL_NAME,
  };
}

// ---------------------------------------------------------------------------
// Excel-Arbeitsmappe

const SYMBOL: Record<LsStatus, string> = { sicher: "✓", weg: "◐", hilfe: "!", offen: "○" };
const STAND_STYLE: Record<LsStatus, XStyle> = { sicher: "sicher", weg: "weg", hilfe: "hilfe", offen: "offen" };
const CELL_STYLE: Record<LsStatus, XStyle> = { sicher: "cellSicher", weg: "cellWeg", hilfe: "cellHilfe", offen: "cellOffen" };
const LETTER: Record<number, string> = { 1: "l", 2: "m", 3: "s" };

export function classWorkbook(d: ClassExport): XSheet[] {
  const head = (text: string): XCell => ({ v: text, s: "head" });
  const kopf = (titel: string): XCell[][] => [[{ v: titel, s: "title" }], [{ v: `Klasse ${d.klasse} · ${d.zeitraum} · Stand ${d.stand}${d.pseudo ? " · Namen als Nummern" : ""}`, s: "subtitle" }], []];

  // 1 Überblick: ein Kind je Zeile, je Kapitel Stand und Zahlen, dann Hausaufgaben
  const kaps = d.kinder[0]?.kapitel.map((k) => k.nummer) ?? [];
  const titles = new Map(d.kapitel.map((k) => [k.nummer, k.titel]));
  const perKap = 5;
  const hwCol = 2 + kaps.length * perKap;
  const groupRow: XCell[] = [head(""), head("")];
  const merges: string[] = [];
  kaps.forEach((n, i) => {
    const start = 2 + i * perKap;
    groupRow.push({ v: `Kapitel ${n} · ${titles.get(n) ?? ""}`, s: "head" }, head(""), head(""), head(""), head(""));
    merges.push(`${colName(start)}4:${colName(start + perKap - 1)}4`);
  });
  groupRow.push({ v: "Hausaufgaben", s: "head" }, head(""), head(""), head(""), head(""));
  merges.push(`${colName(hwCol)}4:${colName(hwCol + 3)}4`);
  const colRow: XCell[] = [head("Schüler:in"), head("zuletzt geübt"), ...kaps.flatMap(() => ["Stand", "sicher", "geübt", "verteilt", "Aufgaben"].map(head)), ...["pünktlich", "später", "versäumt", "laufen"].map(head), head("Das fällt auf")];
  const kidRows: XCell[][] = d.kinder.map((k) => [
    { v: k.name, s: "bold" }, { v: k.nieAngemeldet ? "noch nie angemeldet" : k.zuletzt ?? "–", s: "muted" },
    ...k.kapitel.flatMap((c) => (c.geuebt === 0
      ? [{ v: "○ noch nicht geübt", s: "offen" as XStyle }, { v: 0, s: "num" as XStyle }, { v: 0, s: "num" as XStyle }, { v: c.verteilt, s: "num" as XStyle }, { v: c.aufgaben, s: "num" as XStyle }]
      : [{ v: `${SYMBOL[c.stand]} ${d.woerter[c.stand]}`, s: STAND_STYLE[c.stand] }, { v: c.sicher, s: "num" as XStyle }, { v: c.geuebt, s: "num" as XStyle }, { v: c.verteilt, s: "num" as XStyle }, { v: c.aufgaben, s: "num" as XStyle }])),
    { v: k.ha.puenktlich, s: "num" }, { v: k.ha.spaeter, s: "num" }, { v: k.ha.versaeumt, s: k.ha.versaeumt ? "warn" : "num" }, { v: k.ha.laufend, s: "num" },
    { v: k.hinweis ?? "", s: "muted" },
  ]);
  const lastCol = colName(colRow.length - 1);
  const overview: XSheet = {
    name: "Überblick",
    widths: [18, 13, ...kaps.flatMap(() => [19, 8, 8, 8, 10]), 10, 9, 10, 9, 40],
    rows: [...kopf(`Lernstand Klasse ${d.klasse}`), groupRow, colRow, ...kidRows],
    heights: { 3: 22, 4: 30 },
    freeze: { rows: 5, cols: 1 },
    filter: `A5:${lastCol}${5 + kidRows.length}`,
    merges,
  };

  // 2 Tabelle je Kapitel (Schüler:innen × Übungen)
  const grids: XSheet[] = d.raster.map((r) => {
    const secRow: XCell[] = [head(""), head("")];
    const secMerges: string[] = [];
    let i = 0;
    while (i < r.uebungen.length) {
      let j = i;
      while (j + 1 < r.uebungen.length && r.uebungen[j + 1].abschnitt === r.uebungen[i].abschnitt) j++;
      secRow.push({ v: r.uebungen[i].abschnitt, s: "head" });
      for (let k = i + 1; k <= j; k++) secRow.push(head(""));
      if (j > i) secMerges.push(`${colName(2 + i)}4:${colName(2 + j)}4`);
      i = j + 1;
    }
    const titleRow: XCell[] = [head("Schüler:in"), head("Stand im Kapitel"), ...r.uebungen.map((u) => ({ v: u.titel, s: "headRot" as XStyle }))];
    const rows: XCell[][] = r.kinder.map((k) => [
      { v: k.name, s: "bold" }, { v: `${SYMBOL[k.stand]} ${d.woerter[k.stand]}`, s: STAND_STYLE[k.stand] },
      ...k.zellen.map((z) => ({ v: z.s === "offen" ? SYMBOL.offen : `${SYMBOL[z.s]}${z.sicher.length ? "  " + z.sicher.map((l) => LETTER[l]).join(" ") : ""}`, s: CELL_STYLE[z.s] })),
    ]);
    const sum: XCell[] = [{ v: "sicher / geübt", s: "bold" }, { v: "", s: "muted" }, ...r.uebungen.map((u) => ({ v: `${u.kinder.sicher} / ${u.kinder.sicher + u.kinder.weg + u.kinder.hilfe}`, s: "num" as XStyle }))];
    const hard: XCell[] = [{ v: "noch schwierig", s: "warn" }, { v: "", s: "muted" }, ...r.uebungen.map((u) => ({ v: u.kinder.hilfe || "", s: (u.kinder.hilfe ? "warn" : "num") as XStyle }))];
    return {
      name: `Kapitel ${r.nummer}`,
      widths: [18, 18, ...r.uebungen.map(() => 7.5)],
      rows: [
        ...kopf(`Kapitel ${r.nummer} · ${r.titel}`).slice(0, 2),
        [{ v: "✓ sicher · ◐ auf dem Weg · ! noch schwierig · ○ noch nicht geübt · Buchstaben = Stufen, auf denen die Schüler:in sicher ist (l leicht, m mittel, s schwer)", s: "muted" }],
        secRow, titleRow, ...rows, [], sum, hard,
      ],
      heights: { 4: 150 },
      freeze: { rows: 5, cols: 2 },
      merges: secMerges,
    };
  });

  // 3 Alle Kapitel: Schüler:innen je Stand
  const chapterRows: XCell[][] = d.kapitel.flatMap((k) => [
    [{ v: `${k.nummer} · ${k.titel}`, s: "section" }, { v: k.kinder.sicher, s: "num" }, { v: k.kinder.weg, s: "num" }, { v: k.kinder.hilfe, s: k.kinder.hilfe ? "warn" : "num" }, { v: k.kinder.offen, s: "num" }, { v: k.verteilt, s: "num" }] as XCell[],
    ...k.abschnitte.map((a) => [{ v: `   ${a.nummer} ${a.titel}`, s: "normal" }, { v: a.kinder.sicher, s: "num" }, { v: a.kinder.weg, s: "num" }, { v: a.kinder.hilfe, s: a.kinder.hilfe ? "warn" : "num" }, { v: a.kinder.offen, s: "num" }, ""] as XCell[]),
  ]);
  const chapters: XSheet = {
    name: "Alle Kapitel",
    widths: [48, 12, 12, 14, 16, 16],
    rows: [...kopf("Alle Kapitel: Schüler:innen je Stand"), [head("Kapitel · Abschnitt"), { v: "✓ sicher", s: "sicher" }, { v: "◐ auf dem Weg", s: "weg" }, { v: "! noch schwierig", s: "hilfe" }, { v: "○ noch nicht geübt", s: "offen" }, head("Übungen verteilt")], ...chapterRows],
    freeze: { rows: 4, cols: 1 },
  };

  // 4 Jetzt wichtig
  const w = d.wichtig;
  const now: XSheet = {
    name: "Jetzt wichtig",
    widths: [22, 60, 14],
    rows: [
      ...kopf("Jetzt wichtig"),
      [head("Art"), head("Was"), head("Schüler:innen")],
      ...w.probleme.map((p) => [{ v: "Häufiger Fehler", s: "warn" }, `${p.titel} (${p.ort}): ${p.warum}`, { v: p.kinder, s: "num" }] as XCell[]),
      ...w.nachfragen.map((n) => [{ v: "Lange nicht geübt", s: "bold" }, `${n.name}: ${n.text}`, ""] as XCell[]),
      ...w.loben.map((n) => [{ v: "Lob passt", s: "bold" }, `${n.name}: ${n.was}`, ""] as XCell[]),
      [],
      [{ v: `Letzte Woche (KW ${w.kw}) haben ${w.geuebt} von ${w.schueler} Schüler:innen geübt.`, s: "muted" }],
    ],
    freeze: { rows: 4, cols: 0 },
  };

  // 5 Erklärung
  const help: XSheet = {
    name: "Erklärung",
    widths: [22, 90],
    rows: [
      ...kopf("So ist die Tabelle zu lesen"),
      [{ v: "✓ sicher", s: "sicher" }, "Auf mittel (oder schwer) 8 der letzten 10 Aufgaben ohne Lösungsweg, oder die letzte Runde dort mit mindestens 5 Aufgaben zu mindestens 80 %."],
      [{ v: "◐ auf dem Weg", s: "weg" }, "Geübt, aber noch nicht sicher."],
      [{ v: "! noch schwierig", s: "hilfe" }, "Von den letzten 10 Aufgaben (leicht/mittel) weniger als die Hälfte ohne Lösungsweg (gewertet ab 5 Aufgaben)."],
      [{ v: "○ noch nicht geübt", s: "offen" }, "Keine Aufgabe dieser Übung."],
      [],
      [{ v: "Stand im Kapitel", s: "bold" }, "Sicher, wenn mindestens die Hälfte der verteilten Übungen geübt ist, davon mindestens 2/3 sicher und keine „noch schwierig“."],
      [{ v: "l m s", s: "bold" }, "In der Tabelle je Kapitel: Stufen leicht, mittel, schwer, auf denen die Schüler:in sicher ist."],
      [{ v: "Aufgaben", s: "bold" }, "Bearbeitete Aufgaben im gewählten Zeitraum. Der Stand selbst ist der Stand heute."],
      [{ v: "Hausaufgaben", s: "bold" }, "pünktlich = bis zum Termin erledigt; später = nach dem Termin; versäumt = Termin vorbei, nicht erledigt; laufen = Termin noch offen."],
      [],
      [{ v: "Übungsdaten, keine Leistungsbewertung · vertraulich. Keine Eingaben, keine Lösungen.", s: "muted" }],
    ],
  };

  return [overview, ...grids, chapters, now, help];
}
