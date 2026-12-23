import { useLayoutEffect, useRef, type RefObject } from "react";
import type { SqlOrigin, SqlStage } from "../../../course/sql/types";

/**
 * Bewegung im Datenarchiv: Zeilen behalten über alle Schritte einer Abfrage ihren Namen (Herkunft) und gleiten von ihrem alten an
 * ihren neuen Platz. Gemessen wird in der Tabelle, nicht auf dem Bildschirm: Rollen und laufende Bewegungen stören nicht.
 */
export const reduced = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const nameOf = (origin: SqlOrigin) => origin.map((o) => `${o.table}:${o.row}`).join("|");

/** Eindeutige Namen für die Zeilen einer Stufe (gleiche Herkunft bekommt eine laufende Nummer). */
export function rowNames(stage: SqlStage): string[] {
  const seen = new Map<string, number>();
  return stage.origins.map((origin) => {
    const name = nameOf(origin);
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    return n ? `${name}#${n}` : name;
  });
}

/** Nach dem Gruppieren steht eine Zeile für ihre ganze Gruppe: Sie startet dort, wo deren erste Zeile lag. */
export function groupStarts(stage: SqlStage, grouping: SqlStage | undefined): (string | undefined)[] {
  if (!grouping?.groups || grouping.groups.length !== stage.rows.length) return [];
  const names = rowNames(grouping);
  return grouping.groups.map((group) => names[group[0]]);
}

/**
 * Kommt beim Verbund eine Tabelle dazu, bleiben die Zeilen aus dem Schritt davor stehen. Hat eine Zeile mehrere Partner, erscheinen
 * die weiteren neu.
 */
export function joinStarts(stage: SqlStage, before: SqlStage | undefined): (string | undefined)[] {
  const frei = new Set(before ? rowNames(before) : []);
  return stage.origins.map((origin) => {
    const name = nameOf(origin.slice(0, -1));
    return frei.delete(name) ? name : undefined;
  });
}

const MAX_FLIGHTS = 60;

/** Lässt alle Zeilen mit `data-key` in `body` gleiten, sobald sich `scene` ändert. */
export function useRowFlight(body: RefObject<HTMLElement | null>, scene: unknown, speed: number) {
  const places = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const host = body.current;
    if (!host) return;
    const before = places.current;
    const now = new Map<string, number>();
    const rows = [...host.querySelectorAll<HTMLElement>("tr[data-key]")];
    for (const row of rows) now.set(row.dataset.key!, row.offsetTop);
    places.current = now;
    if (!before.size || reduced()) return;
    const duration = 620 / speed;
    // Zeilen, die vorher weit außerhalb des Fensters lagen, kommen nur ein kurzes Stück herein: Das Blatt ist nie leer.
    const box = host.closest<HTMLElement>(".archiv-scroll");
    const hoehe = box?.clientHeight ?? Infinity,
      rollt = box?.scrollTop ?? 0;
    const alt = rows.map((row) => before.get(row.dataset.key!) ?? before.get(row.dataset.von ?? ""));
    const weg = (n: number) => alt[n]! - now.get(rows[n].dataset.key!)!;
    const zuSehen = (y: number) => y >= rollt && y < rollt + hoehe;
    const weit = Math.max(0.35 * hoehe, ...rows.map((_, n) => (alt[n] !== undefined && zuSehen(alt[n]!) ? Math.abs(weg(n)) : 0)));
    rows.slice(0, MAX_FLIGHTS).forEach((row, i) => {
      if (alt[i] === undefined) {
        row.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration });
        return;
      }
      const dy = Math.max(-weit, Math.min(weit, weg(i)));
      if (Math.abs(dy) < 1) return;
      const flug = row.animate(
        [
          { transform: `translateY(${dy}px)` },
          { transform: `translateY(${dy}px)`, offset: 0.12 },
          { transform: "none" },
        ],
        { duration: duration + Math.min(i, 12) * (18 / speed), easing: "cubic-bezier(.3, .8, .25, 1)" },
      );
      // Unterwegs ist die Zeile eine deckende Karte, sonst liegen mehrere Schriften übereinander.
      row.dataset.flug = "";
      flug.onfinish = flug.oncancel = () => delete row.dataset.flug;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);
}
