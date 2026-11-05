// Stufen-Wahl im Kopfband: Knopf „Stufe schwer“, darunter die Auswahl (ab der nächsten Aufgabe) oder der Hinweis, dass die Lehrkraft die Stufe festgelegt hat.
import type { ReactNode } from "react";
import { ChevronDown, Lock } from "lucide-react";
import { Pop } from "../layout";

export function LevelPop({ shownLabel, changed, locked, canChange, picker }: {
  /** Name der gezeigten Stufe */
  shownLabel: string;
  /** kurz hervorgehoben nach einem Wechsel */
  changed: boolean;
  /** von der Lehrkraft festgelegt (Schloss) */
  locked: boolean;
  /** das Kind darf wählen */
  canChange: boolean;
  /** die Auswahl; `close` schließt das Fenster */
  picker: (close: () => void) => ReactNode;
}) {
  return (
    <Pop
      label="Stufe"
      className={"level-pop" + (changed ? " changed" : "")}
      button={<>{locked && <Lock size={14} aria-hidden="true" />}<span className="level-cap">Stufe</span> {shownLabel}<ChevronDown size={16} aria-hidden="true" /></>}
    >
      {(close) => !canChange ? (
        <p className="level-pop-text">Die Stufe hat deine Lehrkraft festgelegt.</p>
      ) : (
        <div className="level-pop-body">
          <p className="level-pop-text">Ab der nächsten Aufgabe:</p>
          {picker(close)}
        </div>
      )}
    </Pop>
  );
}
