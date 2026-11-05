// Das „i“ neben „hängt“: dieselbe kurze Regel überall (Matrix, Übersicht, Startseite). Regel: src/shared/course-stand.ts.
import { Info } from "lucide-react";
import { STUCK_ATTEMPTS, STUCK_HINT_LEVEL, STUCK_HINT_MIN_ATTEMPTS, STUCK_RECENT_DAYS } from "../../shared/course-stand";
import { TipButton } from "@schule/kern/src/ui/lernstand/Trio";

const LINES = [
  `Nicht geschafft, aber ${STUCK_ATTEMPTS} Abgaben oder ${STUCK_HINT_MIN_ATTEMPTS} Abgaben und Tipp ${STUCK_HINT_LEVEL} gebraucht.`,
  `Nur wenn die letzte Abgabe höchstens ${STUCK_RECENT_DAYS} Tage her ist.`,
];

export function StuckTip({ className = "" }: { className?: string }) {
  return (
    <TipButton className={"ls-why " + className} label={`Was heißt „hängt“? ${LINES.join(" ")}`} tip={{ title: "Was heißt „hängt“?", compact: true, rows: LINES.map((text) => ({ text })) }}>
      <Info size={15} aria-hidden="true" />
    </TipButton>
  );
}
