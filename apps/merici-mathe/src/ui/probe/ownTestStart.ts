// Probearbeit starten: Quelle auflösen, Aufgaben ziehen, anlegen bzw. neue Runde beginnen (Plan: docs/PROBEARBEIT-PLAN.md).
import { useCallback } from "react";
import type { OwnTestItem, OwnTestSpec } from "@schule/kern/src/shared/own-tests";
import { useFrei } from "@schule/kern/src/ui/freiRegel";
import { useVisibleNiveau } from "@schule/kern/src/ui/niveau";
import { createRng, isReady, locateBlock, type Task } from "../../content";
import { api } from "../../api";
import { ownTestsApi, type ProbeTest } from "../../api-own-tests";
import { drawOwnTestItems, ownTestPlan, planExercises, sectionExercises } from "./ownTestPlan";

/** Darf das Kind diese Übung in einer selbst gewählten Probearbeit bekommen? Gleiche Regel wie „Frei üben“ (Klasse, Kursniveau) */
export function useProbeAllow(): (blockId: string) => boolean {
  const frei = useFrei("student");
  const niveau = useVisibleNiveau("student");
  return useCallback((blockId: string) => {
    if (!isReady(blockId)) return false;
    const place = locateBlock(blockId);
    if (!place) return false;
    if (place.section.knobeln) return false;
    if (niveau === "gA" && place.eaOnly) return false;
    return frei.kapitel(place.book.grade, place.chapter.number);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- frei ist je Render neu, zählt nur die Regel
  }, [frei.regel, niveau]);
}

export interface Drawn { items: OwnTestItem<Task>[]; /** Übungen der letzten Runde, die es jetzt nicht mehr gibt */ dropped: number }

/** Aufgaben für eine Spezifikation ziehen; avoid = Fingerabdrücke früherer Durchgänge, last = Übungen der letzten Runde (für den Hinweis) */
export async function drawForSpec(spec: OwnTestSpec, allow: (blockId: string) => boolean, avoid: Iterable<string> = [], last: readonly string[] = []): Promise<Drawn> {
  const exercises = spec.source.kind === "plan"
    ? planExercises(await api.mySheet(spec.source.sheetId), isReady)
    : sectionExercises(spec.source.sectionIds, allow);
  const plan = ownTestPlan(exercises, spec, createRng());
  const items = drawOwnTestItems(plan, createRng(), avoid);
  if (!items.length) throw new Error("Dafür gibt es gerade keine Aufgaben. Wähle ein anderes Thema.");
  const have = new Set(exercises.map((exercise) => exercise.blockId));
  return { items, dropped: new Set(last.filter((id) => !have.has(id))).size };
}

/** Neue Probearbeit anlegen (mit der ersten Runde) */
export async function createProbe(title: string, spec: OwnTestSpec, allow: (blockId: string) => boolean): Promise<ProbeTest> {
  const { items } = await drawForSpec(spec, allow);
  return ownTestsApi.create({ title, spec, items });
}

/**
 * Neue Runde einer vorhandenen Probearbeit. repeat = „Gleiche Aufgaben nochmal“ (Aufgaben der letzten abgegebenen Runde,
 * zählt nicht für den Lernstand); sonst neue Aufgaben (Freigabe wird neu geprüft).
 */
export async function newRound(test: ProbeTest, repeat: boolean, allow: (blockId: string) => boolean): Promise<{ test: ProbeTest; dropped: number }> {
  const finished = [...test.runs].reverse().find((run) => run.phase === "done");
  if (repeat && finished) return { test: await ownTestsApi.startRun(test.id, { items: finished.items, repeat: true }), dropped: 0 };
  const avoid = test.runs.flatMap((run) => run.items.map((item) => item.task.key));
  const last = (finished ?? test.runs[test.runs.length - 1])?.items.map((item) => item.blockId) ?? [];
  const { items, dropped } = await drawForSpec(test.spec, allow, avoid, last);
  const started = await ownTestsApi.startRun(test.id, { items, repeat: false });
  if (dropped > 0) { try { sessionStorage.setItem(DROPPED_KEY, String(dropped)); } catch { /* ohne Hinweis */ } }
  return { test: started, dropped };
}

const DROPPED_KEY = "probe-dropped";
/** Hinweis für die erste Seite der neuen Runde: Übungen, die nicht mehr freigegeben sind, fallen weg (einmal lesen) */
export function takeDroppedNote(): string | null {
  try {
    const value = Number(sessionStorage.getItem(DROPPED_KEY));
    sessionStorage.removeItem(DROPPED_KEY);
    if (!value) return null;
    return value === 1 ? "Eine Übung ist gerade nicht mehr freigegeben und fällt in dieser Runde weg." : `${value} Übungen sind gerade nicht mehr freigegeben und fallen in dieser Runde weg.`;
  } catch { return null; }
}
