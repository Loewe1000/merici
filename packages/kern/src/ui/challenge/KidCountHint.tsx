// Status „Zählt Üben gerade für die Challenge?“ auf den Karten und in der Team-Seite des Kindes (Logik: countHint in kidChallengeUtil.ts).
// Oben eine Pille mit Icon (zählt: Akzent, sonst ruhig grau), daneben der kurze Grund, darunter höchstens eine kleine Zeile.
// compact: Pille und Grund (das „weil …“ bleibt immer sichtbar), ohne Zusatzzeile. Die Uhrzeit rechnet der Client, die persönlichen Gründe (Höchstmenge, Deckel je Übung, Thema) liefert der Server in `count`.
import { useState } from "react";
import { Flag, Moon, Zap } from "lucide-react";
import type { KidCountStatus } from "../../shared/challenge-types";
import { countHint, useMinuteClock, type CountWindow } from "./kidChallengeUtil";
import { KidInfoButton } from "./KidInfoButton";

/** fold: die Zusatzzeile steht hinter einem Info-Knopf (Karten), sonst direkt darunter (Seite des Teams) */
export function KidCountHint({ rule, count, compact = false, fold = false }: { rule: CountWindow; count?: KidCountStatus | undefined; compact?: boolean; fold?: boolean }) {
  const hint = countHint(useMinuteClock(), rule, count);
  const [open, setOpen] = useState(false);
  const Icon = hint.on ? Zap : hint.over ? Flag : Moon;
  return (
    <span className={`kid-when${hint.on ? " on" : ""}`}>
      <span className="kid-when-main">
        <span className="kid-when-pill"><Icon size={18} aria-hidden="true" /> {hint.title}</span>
        {hint.reason && <span className="kid-when-reason">{hint.reason}</span>}
        {fold && !compact && hint.detail && <KidInfoButton open={open} onToggle={() => setOpen(!open)} label="Mehr dazu, was zählt" />}
      </span>
      {!compact && hint.detail && (!fold || open) && <span className="kid-when-detail">{hint.detail}</span>}
    </span>
  );
}
