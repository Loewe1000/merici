// Kartei und Stand der Kurse für die Oberfläche: einmal laden, von Übersicht und Levelseite gemeinsam genutzt.
// Der Stand wird bei jedem Öffnen einer Übersicht frisch geholt und nach jeder Abgabe mit der Antwort des Servers ergänzt.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { CourseCatalog, CourseStanding } from "../../shared/course-types";
import { courseApi, type SubmitResponse } from "./courseApi";

interface Snapshot {
  userId: string | null;
  catalog: CourseCatalog | null;
  standing: CourseStanding | null;
  error: string | null;
}

let snapshot: Snapshot = { userId: null, catalog: null, standing: null, error: null };
const listeners = new Set<() => void>();
let catalogRequest: Promise<void> | null = null;
let ticket = 0;

function set(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  for (const listener of listeners) listener();
}

/** Anderes Konto am selben Browser: nichts vom vorherigen Kind behalten. */
function adopt(userId: string) {
  if (snapshot.userId === userId) return;
  ticket++;
  catalogRequest = null;
  snapshot = { userId, catalog: null, standing: null, error: null };
}

async function loadCatalog() {
  catalogRequest ??= courseApi.catalog().then((catalog) => set({ catalog }));
  try { await catalogRequest; } catch (error) { catalogRequest = null; throw error; }
}

/** Stand frisch vom Server (und die Kartei, falls noch nicht da). */
export async function refreshCourse(userId: string): Promise<void> {
  adopt(userId);
  const mine = ++ticket;
  try {
    const [standing] = await Promise.all([courseApi.standing(), loadCatalog()]);
    if (mine === ticket) set({ standing, error: null });
  } catch (error) {
    if (mine === ticket) set({ error: (error as Error).message });
  }
}

/** Antwort einer Abgabe einarbeiten (Fortschritt dieses Levels, neue Freischaltung). */
export function applySubmit(response: SubmitResponse) {
  const current = snapshot.standing;
  if (!current) return;
  const progress = response.progress
    ? [...current.progress.filter((row) => row.taskId !== response.progress!.taskId), response.progress]
    : current.progress;
  set({ standing: { progress, access: response.access } });
}

export function useCourseData(userId: string, options: { refresh?: boolean } = {}) {
  adopt(userId);
  const data = useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => void listeners.delete(listener); },
    () => snapshot,
  );
  const refresh = options.refresh ?? true;
  useEffect(() => {
    if (refresh || !snapshot.standing || !snapshot.catalog) void refreshCourse(userId);
  }, [userId, refresh]);
  const reload = useCallback(() => void refreshCourse(userId), [userId]);
  return { catalog: data.catalog, standing: data.standing, error: data.error, reload };
}

/** Nur für Tests: Zustand zurücksetzen. */
export function resetCourseStore() {
  ticket++;
  catalogRequest = null;
  snapshot = { userId: null, catalog: null, standing: null, error: null };
}
