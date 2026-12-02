// Lehrkraft: Klassenauswahl für „Klasse gegen Klasse“ (Filter nach Jahrgang, Klassen nach Jahrgang gruppiert, „sofort dabei“ bzw.
// „muss zustimmen“). Gemeinsam für den Dialog zum Anlegen (TeacherDuelDialog) und zum Bearbeiten (EditDuelDialog, „Klasse hinzufügen“).
import { useMemo, useState } from "react";
import { formatClassName } from "../common";
import { FormLine } from "./FormLine";
import { FilterChips } from "../controls";
import type { DuelClassOption } from "../../shared/duel-types";
import "./teacher-duel.css";

export function DuelClassPicker({ label, options, grade, exclude, chosen, max, onToggle }: {
  label: string;
  /** null = wird noch geladen */
  options: DuelClassOption[] | null;
  /** Jahrgang der eigenen Klasse (für den Filter „Gleicher Jahrgang“) */
  grade: number | null;
  /** Klassen, die nicht zur Wahl stehen (schon dabei) */
  exclude: readonly string[];
  chosen: readonly string[];
  /** so viele Klassen lassen sich höchstens wählen */
  max: number;
  onToggle(classId: string): void;
}) {
  const [filter, setFilter] = useState<"same" | "all">("same");
  const groups = useMemo(() => {
    const visible = (options ?? []).filter((item) => !exclude.includes(item.classId) && (filter === "all" || item.grade === grade));
    const map = new Map<string, DuelClassOption[]>();
    for (const item of visible) {
      const key = item.grade === null ? "Ohne Jahrgang" : `Jahrgang ${item.grade}`;
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, "de", { numeric: true }));
  }, [options, filter, exclude, grade]);

  return (
    <FormLine label={label}>
      <FilterChips
        aria-label="Klassen filtern"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "same", label: "Gleicher Jahrgang", count: options ? options.filter((item) => !exclude.includes(item.classId) && item.grade === grade).length : undefined },
          { value: "all", label: "Alle Jahrgänge", count: options ? options.filter((item) => !exclude.includes(item.classId)).length : undefined },
        ]}
        after={<span className="muted tch-hint tch-count-note">{chosen.length} von {max} Klassen gewählt</span>}
      />
      {!options && <span className="muted td-wait td-wait-loading">Einen Moment …</span>}
      {options && groups.length === 0 && <span className="muted">Keine Klassen gefunden. Probiere „Alle Jahrgänge“.</span>}
      {groups.map(([title, items]) => (
        <div key={title} className="td-group">
          <strong className="td-group-title">{title}</strong>
          <ul className="td-opponents">
            {items.map((item) => {
              const on = chosen.includes(item.classId);
              return (
                <li key={item.classId}>
                  <label className={"td-opponent" + (on ? " on" : "")}>
                    <input type="checkbox" checked={on} disabled={!on && chosen.length >= max} onChange={() => onToggle(item.classId)} />
                    <span className="td-opponent-name">{formatClassName(item.name)}</span>
                    <span className="muted td-opponent-teacher">{item.teacher}</span>
                    <span className={"td-tag" + (item.own ? " own" : "")}>{item.own ? "sofort dabei" : "muss zustimmen"}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </FormLine>
  );
}
