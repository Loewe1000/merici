// Nach einem nicht geschafften Lösungsweg: „Nächste Aufgabe“ oder „Ähnliche probieren“ (die ähnliche Aufgabe zählt nicht).
import type { Ref } from "react";

export function TwinOffer({ nextLabel, onNext, onTwin, twinRef }: { nextLabel: string; onNext: () => void; onTwin: () => void; twinRef?: Ref<HTMLButtonElement> }) {
  return (
    <div className="dock-choice">
      <button type="button" className="button secondary big" onClick={onNext} data-keep-enter>{nextLabel}</button>
      <button ref={twinRef} type="button" className="button primary big check-button" onClick={onTwin}>Ähnliche probieren</button>
    </div>
  );
}
