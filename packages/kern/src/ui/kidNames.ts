// Kurznamen der Klasse für Lehrkraft-Listen („Lea K.“, bei Gleichstand „Lea Ko.“ / „Lea Kr.“). Regel: src/shared/names.ts.
// Wo die Liste der Klasse schon da ist, direkt shortNames(...) aufrufen; sonst dieser Hook (lädt die Klassenliste einmal und merkt sie sich).
import { useEffect, useMemo, useState } from "react";
import { api } from "@app/src/api";
import { shortenBy, shortNames, type NamedKid } from "../shared/names";

export { shortNames, shortenBy };

const NONE: readonly NamedKid[] = [];
const cache = new Map<string, { at: number; kids: Promise<NamedKid[]> }>();
function classKids(classId: string): Promise<NamedKid[]> {
  const hit = cache.get(classId);
  if (hit && Date.now() - hit.at < 60_000) return hit.kids;
  const kids = api.classStudents(classId).then((list) => list.map((s) => ({ id: s.id, name: s.name })));
  kids.catch(() => cache.delete(classId));
  cache.set(classId, { at: Date.now(), kids });
  return kids;
}

/** Kurznamen einer Klasse nach Konto-Nr. und nach vollem Namen; bis die Liste da ist, wird `fallback` (soweit bekannt) verwendet */
export function useClassShortNames(classId: string | null | undefined, fallback: readonly NamedKid[] = NONE) {
  const [kids, setKids] = useState<NamedKid[] | null>(null);
  useEffect(() => {
    if (!classId) { setKids(null); return; }
    let live = true;
    classKids(classId).then((list) => { if (live) setKids(list); }).catch(() => { /* Kurznamen aus den bekannten Kindern */ });
    return () => { live = false; };
  }, [classId]);
  const base = kids ?? fallback;
  return useMemo(() => ({ byId: shortNames(base), byName: shortenBy(base) }), [base]);
}

interface KidRef { classId: string; studentId: string; name: string }
export type KidShort = ((item: KidRef) => string) & {
  /** nur der volle Name bekannt (z. B. vom Server geliefertes Namensfeld ohne Konto-Nr.) */
  byName: (classId: string, fullName: string) => string;
};

/**
 * Kurznamen für Listen über mehrere Klassen (Startseite: „Jetzt wichtig“, „übt gerade“, aktive Kinder): je Klasse eindeutig.
 * Die Klassenlisten werden nachgeladen; bis dahin gilt die Eindeutigkeit unter den gezeigten Kindern.
 */
export function useShortNamesFor(items: readonly KidRef[]): KidShort {
  const [loaded, setLoaded] = useState<Record<string, NamedKid[]>>({});
  const classIds = [...new Set(items.map((item) => item.classId))].sort().join(",");
  useEffect(() => {
    let live = true;
    for (const classId of classIds.split(",").filter(Boolean)) {
      classKids(classId).then((list) => { if (live) setLoaded((prev) => (prev[classId] === list ? prev : { ...prev, [classId]: list })); }).catch(() => { /* Kurznamen aus den gezeigten Kindern */ });
    }
    return () => { live = false; };
  }, [classIds]);
  const signature = items.map((item) => item.classId + "/" + item.studentId + "/" + item.name).join("|");
  return useMemo(() => {
    const maps = new Map<string, { byId: Map<string, string>; byName: (name: string) => string }>();
    for (const classId of classIds.split(",").filter(Boolean)) {
      const shown = new Map<string, NamedKid>();
      for (const item of items) if (item.classId === classId) shown.set(item.studentId, { id: item.studentId, name: item.name });
      const kids = loaded[classId] ?? [...shown.values()];
      maps.set(classId, { byId: shortNames(kids), byName: shortenBy(kids) });
    }
    const fn = ((item: KidRef) => maps.get(item.classId)?.byId.get(item.studentId) ?? maps.get(item.classId)?.byName(item.name) ?? item.name) as KidShort;
    fn.byName = (classId, fullName) => maps.get(classId)?.byName(fullName) ?? fullName;
    return fn;
  }, [loaded, signature, classIds]); // eslint-disable-line react-hooks/exhaustive-deps
}
