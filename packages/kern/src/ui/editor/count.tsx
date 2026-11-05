// Anzahl-Regel („Kind wählt 3 · 6 · 10“ / „Ich gebe vor N“ / „Mindestens N“) – gemeinsam für den Plan-Editor und den
// Verteilen-Dialog (Hausaufgabe aus Übungen), damit beide gleich aussehen und gleich zählen.
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CHILD_COUNTS, type EntryRules, type SheetCountBy } from "@app/src/shared/api-types";
import { COUNT_CHOICES } from "./planModel";
import { Pop } from "../layout";

type CountRule = Pick<EntryRules, "countBy" | "count">;

const COUNT_TEXT: Record<SheetCountBy, string> = { child: "Kind wählt", teacher: "Ich gebe vor", min: "Mindestens" };

/** Anzahl kurz: „3·6·10“, „6“, „≥ 6“ */
export function CountBadge({ rules }: { rules: CountRule }) {
  if (rules.countBy === "child") return <span className="ed-count-badge">{CHILD_COUNTS.map((n) => <i key={n}>{n}</i>)}</span>;
  return <span className="ed-count-badge"><i>{rules.countBy === "min" ? `≥${rules.count}` : rules.count}</i></span>;
}

export const countLine = (rules: CountRule) =>
  rules.countBy === "child" ? `Kind wählt ${CHILD_COUNTS.slice(0, -1).join(", ")} oder ${CHILD_COUNTS.at(-1)}` : rules.countBy === "min" ? `mindestens ${rules.count} Aufgaben` : `${rules.count} Aufgaben`;

/** Anzahl in Klartext: „Kind wählt 3, 6 oder 10 Aufgaben“, „6 Aufgaben“, „mindestens 6 Aufgaben“ */
export const countPlainText = (rules: CountRule) =>
  rules.countBy === "child"
    ? `Kind wählt ${CHILD_COUNTS.slice(0, -1).join(", ")} oder ${CHILD_COUNTS.at(-1)} Aufgaben`
    : rules.countBy === "min" ? `mindestens ${rules.count} Aufgaben` : `${rules.count} Aufgaben`;

/** Anzahl wählen (Vorgabe oder je Eintrag) */
export function CountOptions({ value, inherit, onPick, choices = COUNT_CHOICES }: {
  value: CountRule | null;
  /** je Eintrag: „wie Vorgabe“ anbieten */
  inherit?: { rules: EntryRules; onInherit: () => void };
  onPick: (countBy: SheetCountBy, count: number) => void;
  /** wählbare Anzahlen bei „Ich gebe vor“/„Mindestens“ */
  choices?: readonly number[];
}) {
  const [mode, setMode] = useState<SheetCountBy>(value?.countBy ?? inherit?.rules.countBy ?? "child");
  const count = value?.count ?? inherit?.rules.count ?? 6;
  return (
    <div className="ed-count-options">
      <p className="pop-title">Wie viele Aufgaben?</p>
      {inherit && (
        <button type="button" className={"menu-item" + (value === null ? " on" : "")} onClick={inherit.onInherit}>
          <span>wie Vorgabe</span> <span className="muted small-print">{countLine(inherit.rules)}</span>
        </button>
      )}
      {(["child", "teacher", "min"] as SheetCountBy[]).map((by) => (
        <button key={by} type="button" className={"menu-item" + (value?.countBy === by ? " on" : "")} onClick={() => { setMode(by); if (by === "child") onPick("child", count); }}>
          <CountBadge rules={{ countBy: by, count }} /> <span>{by === "min" ? "Mindestens, mehr darf" : COUNT_TEXT[by]}</span>
        </button>
      ))}
      {mode !== "child" && (
        <div className="ed-count-chips" role="radiogroup" aria-label={mode === "min" ? "Mindestens" : "Anzahl"}>
          {choices.map((n) => (
            <button key={n} type="button" role="radio" aria-checked={value?.countBy === mode && count === n} className={value?.countBy === mode && count === n ? "on" : ""} onClick={() => onPick(mode, n)}>{n}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Kompakte Wahl in einer Zeile: Knopf mit „≥6 mindestens“, die Möglichkeiten erst nach Antippen */
export function CountPicker({ value, onPick, choices, align = "left", perBlock = false }: {
  /** „… je Übung“ anhängen (Verteilen-Dialog) */
  perBlock?: boolean;
  value: CountRule;
  onPick: (countBy: SheetCountBy, count: number) => void;
  choices?: readonly number[];
  align?: "left" | "right";
}) {
  const text = value.countBy === "child" ? "Kind wählt" : value.countBy === "min" ? `mindestens ${value.count} Aufgaben${perBlock ? " je Übung" : ""}` : `Ich gebe vor: ${value.count}${perBlock ? " je Übung" : ""}`;
  return (
    <Pop label={`Anzahl: ${countLine(value)}`} className="ed-chip-pop main" align={align} button={<>{value.countBy !== "min" && <CountBadge rules={value} />}<span className="ed-chip-text">{text}</span><ChevronDown size={16} aria-hidden="true" /></>}>
      {(close) => <CountOptions value={value} choices={choices} onPick={(countBy, count) => { onPick(countBy, count); close(); }} />}
    </Pop>
  );
}
