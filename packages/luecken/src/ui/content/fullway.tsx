// Gesamtlösung einer mehrschrittigen Aufgabe: nach Abschluss auf Knopfdruck alle Schritte nacheinander mit ihren
// Lösungswegen (Step.worked bzw. explanation); Schritte mit fullWay (Umformungsketten) stehen als eine durchgehende Formel.
import type { Step } from "@app/src/content";
import { RichText } from "@app/src/ui/content/richText";
import { MathView } from "./MathView";
import { WorkedWay } from "../worked";
import "./fullway.css";

type Steps = readonly { step: Step; skipped?: boolean }[];

/** Gibt es eine Gesamtlösung (mindestens zwei angezeigte Schritte)? */
export const fullWayAvailable = (steps: Steps): boolean => steps.filter((item) => !item.skipped).length >= 2;

/** Die Gesamtlösung selbst : alle Schritte nacheinander, Umformungsketten als eine durchgehende Formel */
export function FullWayList({ steps }: { steps: Steps }) {
  const shown = steps.filter((item) => !item.skipped);
  if (shown.length < 2) return null;
  const blocks: { key: number; title: string; step: Step; chain?: { math: string; title?: string } }[] = [];
  for (let i = 0; i < shown.length; i++) {
    const { step } = shown[i];
    if (step.fullWay) {
      blocks.push({ key: i, title: step.fullWay.title ?? "Rechnung", step, chain: step.fullWay });
      i += Math.max(0, step.fullWay.steps - 1);
    } else blocks.push({ key: i, title: step.instruction, step });
  }
  return (
    <ol className="fullway-list">
      {blocks.map((block, index) => (
        <li key={block.key} className="fullway-item">
          <div className="fullway-head"><span className="fullway-num" aria-hidden="true">{index + 1}</span><span className="fullway-title"><RichText text={block.title} /></span></div>
          {block.chain ? <div className="fullway-chain"><MathView tex={block.chain.math} align="left" /></div> : <WorkedWay step={block.step} className="fullway-way" />}
        </li>
      ))}
    </ol>
  );
}
