// Hausaufgabe an einzelne Kinder: Auswahl im Verteilen-Dialog (Chips mit Vornamen) und die Zeile „haben das schon als HA“
// mit [Überspringen | Trotzdem]. Dazu die Marke „nur für 4 Schüler:innen“ für Listen (ohne Namen – Beamer; Namen im title/aria-label).
import { Check, Info, Users } from "lucide-react";
import type { StudentInfo } from "@app/src/shared/api-types";
import { shortNames } from "../../shared/names";
import { shortDue } from "./service";

export const kidsText = (n: number) => (n === 1 ? "1 Schüler:in" : `${n} Schüler:innen`);

/** Marke „nur für 4 Schüler:innen“ – ohne Namen; die Namen stehen im Tooltip bzw. für Screenreader */
export function KidsBadge({ ids, students }: { ids: readonly string[]; students?: readonly Pick<StudentInfo, "id" | "name">[] }) {
  const names = students ? students.filter((s) => ids.includes(s.id)).map((s) => s.name).join(", ") : "";
  const label = `Nur für ${kidsText(ids.length)}${names ? ": " + names : ""}`;
  return <span className="kids-badge" title={label} aria-label={label}><Users size={13} aria-hidden="true" />nur für {kidsText(ids.length)}</span>;
}

export function KidPicker({ students, picked, onChange }: {
  students: readonly StudentInfo[] | null;
  picked: readonly string[];
  onChange: (ids: string[]) => void;
}) {
  if (!students) return <p className="muted small-print">Einen Moment …</p>;
  const names = shortNames(students);
  const toggle = (id: string) => onChange(picked.includes(id) ? picked.filter((item) => item !== id) : [...picked, id]);
  return (
    <div className="vt-kids" role="group" aria-label="Schüler:innen">
      {students.map((kid) => {
        const on = picked.includes(kid.id);
        return (
          <button key={kid.id} type="button" className={"chip vt-kid" + (on ? " on" : "")} aria-pressed={on} title={kid.name} onClick={() => toggle(kid.id)}>
            {on && <Check size={15} strokeWidth={3} aria-hidden="true" />}<span>{names.get(kid.id)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** „Emil, Lea haben das schon als HA bis Do 1.10.“ mit [Überspringen | Trotzdem] */
export function OverlapLine({ overlaps, students, choice, onChoice }: {
  overlaps: readonly { studentId: string; dueDate: string | null }[];
  students: readonly StudentInfo[];
  choice: "skip" | "add";
  onChoice: (choice: "skip" | "add") => void;
}) {
  const names = shortNames(students);
  const who = overlaps.map((o) => names.get(o.studentId) ?? "?");
  const dues = [...new Set(overlaps.map((o) => o.dueDate))];
  const due = dues.length === 1 ? (dues[0] ? ` bis ${shortDue(dues[0])}` : " ohne Termin") : "";
  const list = who.length <= 3 ? who.join(", ") : `${who.slice(0, 2).join(", ")} und ${who.length - 2} weitere`;
  return (
    <div className="vt-overlap" role="status">
      <span><Info size={16} aria-hidden="true" /> {list} {who.length === 1 ? "hat" : "haben"} das schon als Hausaufgabe{due}</span>
      <div className="seg small" role="radiogroup" aria-label="Doppelte Hausaufgabe">
        <button type="button" role="radio" aria-checked={choice === "skip"} className={choice === "skip" ? "on" : ""} onClick={() => onChoice("skip")}>Überspringen</button>
        <button type="button" role="radio" aria-checked={choice === "add"} className={choice === "add" ? "on" : ""} onClick={() => onChoice("add")}>Trotzdem</button>
      </div>
    </div>
  );
}
