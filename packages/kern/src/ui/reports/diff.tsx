// Unterschiede zwischen der gemeldeten und der heutigen Fassung markieren: Texte wortweise, sonst ganze Bereiche.
// Markiert wird nie nur mit Farbe: Entferntes ist durchgestrichen, Neues unterstrichen (<del> und <ins>).
import type { ReactNode } from "react";

/** Ein Stück Text: gleich, nur in der gemeldeten Fassung (del) oder nur in der heutigen (ins) */
export interface Run { kind: "same" | "del" | "ins"; text: string }

/** Zu lange Texte nicht Wort für Wort vergleichen (Rechenzeit), sondern als ein ersetztes Stück zeigen */
const MAX_CELLS = 160_000;

const words = (text: string): string[] => text.split(/\s+/).filter(Boolean);

function push(runs: Run[], kind: Run["kind"], word: string) {
  const last = runs.at(-1);
  if (last && last.kind === kind) last.text += " " + word;
  else runs.push({ kind, text: word });
}

/**
 * Wortweiser Vergleich. before enthält gleiche und entfernte Stücke, after gleiche und neue Stücke. Benachbarte Wörter
 * gleicher Art stehen in einem Stück (damit Formeln und Brüche im Text beisammen bleiben).
 */
export function diffWords(oldText: string, newText: string): { before: Run[]; after: Run[]; changed: boolean } {
  const a = words(oldText);
  const b = words(newText);
  if (a.join(" ") === b.join(" ")) { const same: Run[] = a.length ? [{ kind: "same", text: a.join(" ") }] : []; return { before: same, after: same.map((run) => ({ ...run })), changed: false }; }
  const before: Run[] = [];
  const after: Run[] = [];
  if (a.length * b.length > MAX_CELLS) {
    if (a.length) before.push({ kind: "del", text: a.join(" ") });
    if (b.length) after.push({ kind: "ins", text: b.join(" ") });
    return { before, after, changed: true };
  }
  // längste gemeinsame Teilfolge
  const width = b.length + 1;
  const table = new Uint16Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] = a[i] === b[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { push(before, "same", a[i]); push(after, "same", b[j]); i++; j++; }
    else if (j >= b.length || (i < a.length && table[(i + 1) * width + j] >= table[i * width + j + 1])) { push(before, "del", a[i]); i++; }
    else { push(after, "ins", b[j]); j++; }
  }
  return { before, after, changed: true };
}

/**
 * Listen von Texten (Schritte, Tipps) nach Stelle vergleichen: gleiche Stelle wortweise, fehlende Einträge ganz als entfernt
 * bzw. neu. Das Ergebnis hat je Seite so viele Einträge, wie diese Seite hat.
 */
export function diffList(oldList: readonly string[], newList: readonly string[]): { before: Run[][]; after: Run[][]; changed: boolean } {
  const before: Run[][] = [];
  const after: Run[][] = [];
  let changed = oldList.length !== newList.length;
  for (let index = 0; index < Math.max(oldList.length, newList.length); index++) {
    const one = oldList[index];
    const two = newList[index];
    if (one !== undefined && two !== undefined) {
      const result = diffWords(one, two);
      before.push(result.before);
      after.push(result.after);
      if (result.changed) changed = true;
    } else if (one !== undefined) before.push([{ kind: "del", text: one }]);
    else if (two !== undefined) after.push([{ kind: "ins", text: two }]);
  }
  return { before, after, changed };
}

/** Text mit Markierungen; render setzt jedes Stück (z. B. mit Formeln), ohne render steht der Text, wie er ist */
export function DiffText({ runs, render }: { runs: readonly Run[]; render?: (text: string) => ReactNode }) {
  return (
    <>
      {runs.map((run, index) => {
        const inner = render ? render(run.text) : run.text;
        const node = run.kind === "del" ? <del>{inner}</del> : run.kind === "ins" ? <ins>{inner}</ins> : inner;
        return <span key={index}>{index > 0 ? " " : ""}{node}</span>;
      })}
    </>
  );
}

/** Bereich, der sich geändert hat und sich nicht wortweise markieren lässt: Rand und Marke „geändert“ */
export function ChangedArea({ children }: { children: ReactNode }) {
  return (
    <div className="changed-area">
      <span className="changed-area-tag">geändert</span>
      {children}
    </div>
  );
}

/** Erklärung der Markierungen über den Fassungen */
export function DiffLegend({ words: inWords = true, area = true }: { words?: boolean; area?: boolean }) {
  return (
    <p className="diff-legend">
      <span>Markiert:</span>
      {inWords && <><del>entfernt</del><ins>neu</ins></>}
      {area && <span className="changed-area-tag">geändert</span>}
    </p>
  );
}

/** Ist ein Text gleich (nach Wörtern)? */
export const sameText = (a: string, b: string): boolean => words(a).join(" ") === words(b).join(" ");
