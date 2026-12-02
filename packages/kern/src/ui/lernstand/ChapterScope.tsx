// Kopf der Schülerliste im Lernstand: links „‹ Kapitel ›“ bzw. „Alle Kapitel“, rechts die Wahl „Ein Kapitel | Alle Kapitel“.
// Gleich in allen Apps.
import type { ReactNode } from "react";
import { Segment } from "../controls";
import "./chapter-focus.css";

export type KidsScope = "kapitel" | "alle";

export function ChapterScope({ scope, onScope, children }: { scope: KidsScope; onScope: (scope: KidsScope) => void; /** Kapitelwahl (ChapterStep) bzw. AllChaptersHead */ children: ReactNode }) {
  return (
    <div className="csc">
      <div className="csc-main">{children}</div>
      <Segment
        aria-label="Stand zeigen für"
        value={scope}
        onChange={onScope}
        options={[{ value: "kapitel", label: "Ein Kapitel" }, { value: "alle", label: "Alle Kapitel" }]}
      />
    </div>
  );
}

/** Überschrift für „Alle Kapitel“ (gleiche Form wie ChapterStep) mit einer Zeile, was der Stand zählt */
export function AllChaptersHead({ text }: { text: string }) {
  return (
    <div className="cs-head">
      <div className="cs-line"><h2 className="cs-title">Alle Kapitel</h2></div>
      <div className="cs-reason"><p className="cf-why"><span>{text}</span></p></div>
    </div>
  );
}
