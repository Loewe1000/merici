// Einfacher Text mit **fett** und Zeilenumbrüchen (Hinweise, Rückmeldungen, Titel). Keine Formeln.
import "@schule/luecken/src/ui/content/content.css";
import type { ReactNode } from "react";
import { Check, X } from "lucide-react";

/** Häkchen (U+2713, U+2714) und Kreuze (U+2717, U+2718) als kleine Symbole statt Glyphen */
const MARK_RE = /[✓✔✗✘]/g;
const isCheck = (mark: string) => mark === "✓" || mark === "✔";

function withMarks(text: string, key: string): ReactNode[] {
  if (!/[✓✔✗✘]/.test(text)) return [text];
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(MARK_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    out.push(isCheck(match[0])
      ? <Check key={`${key}m${n++}`} className="rt-mark ok" size="1em" strokeWidth={3} role="img" aria-label="richtig" />
      : <X key={`${key}m${n++}`} className="rt-mark bad" size="1em" strokeWidth={3} role="img" aria-label="falsch" />);
    last = start + 1;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** **fett** als <strong> */
function withBold(text: string, key: string): ReactNode[] {
  if (!text.includes("**")) return withMarks(text, key);
  const out: ReactNode[] = [];
  text.split("**").forEach((piece, index) => {
    if (!piece) return;
    if (index % 2 === 1) out.push(<strong key={`${key}b${index}`}>{withMarks(piece, `${key}b${index}`)}</strong>);
    else out.push(...withMarks(piece, `${key}t${index}`));
  });
  return out;
}

/** Text mit **fett**, Häkchen und Kreuz-Symbolen; Zeilenumbrüche (\n) werden zu <br> */
export function RichText({ text }: { text: string | undefined | null }) {
  if (!text) return null;
  const lines = text.split("\n");
  return <>{lines.map((line, index) => <span key={index}>{index > 0 && <br />}{withBold(line, String(index))}</span>)}</>;
}
