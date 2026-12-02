// Kopf der Kapitelseite und der Schülerliste (UI-Plan P5): „‹ Alle Kapitel“, daneben „‹ 2 von 7 › Natürliche Zahlen“ (Jahrgang
// nur bei Abweichung von der Klasse, klein dahinter; Pfeile fest links) und der Grundzeile (Grund-Zeichen, Ändern). Blättern über Links (Kapitelseite: eigene Adresse) oder Knöpfe (Schülerliste).
// Gleich in allen Apps.
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ChapterName, chapterText } from "./ChapterName";
import "./chapter-focus.css";

export interface StepChapter { key: string; number: string; title: string; /** Jahrgang (Mathe, Physik); fehlt in Informatik */ grade?: number }

/**
 * ‹ Kapitel › mit Position. `hrefOf` (Links, eigene Adresse) oder `onPick` (Knöpfe, z. B. in der Schülerliste); `back`
 * steht links in derselben Zeile (z. B. „‹ Alle Kapitel“), `reason` darunter (Grundzeile).
 */
export function ChapterStep({ chapters, current, classGrade, hrefOf, onPick, back, reason, as: Heading = "h2" }: {
  chapters: readonly StepChapter[];
  current: StepChapter;
  /** Jahrgang der Klasse (null = unbekannt): der Jahrgang des Kapitels steht nur bei Abweichung, klein hinter dem Titel */
  classGrade?: number | null;
  hrefOf?: (key: string) => string;
  onPick?: (key: string) => void;
  back?: ReactNode;
  reason?: ReactNode;
  as?: "h2" | "h3";
}) {
  const index = chapters.findIndex((c) => c.key === current.key);
  const prev = index > 0 ? chapters[index - 1] : null;
  const next = index >= 0 && index < chapters.length - 1 ? chapters[index + 1] : null;
  const arrow = (target: StepChapter | null, dir: "prev" | "next") => {
    // nur ein Kapitel: keine Pfeile (nichts zum Blättern)
    if (chapters.length <= 1) return null;
    const icon = dir === "prev" ? <ChevronLeft size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />;
    const label = `${dir === "prev" ? "Voriges" : "Nächstes"}: ${target ? chapterText(target) : "keins"}`;
    if (!target) return <span className="icon-button disabled cs-arrow" aria-hidden="true">{icon}</span>;
    if (hrefOf) return <a className="icon-button cs-arrow" href={hrefOf(target.key)} aria-label={label} title={chapterText(target)}>{icon}</a>;
    return <button type="button" className="icon-button cs-arrow" aria-label={label} title={chapterText(target)} onClick={() => onPick?.(target.key)}>{icon}</button>;
  };
  return (
    <div className="cs-head">
      <div className="cs-line">
        {/* Zurück in derselben Zeile wie Blättern und Titel: ein Kopf, eine Zeile Navigation */}
        {back && <div className="cs-back">{back}</div>}
        {/* Pfeile fest links beisammen: springen nicht mit der Länge des Kapitelnamens */}
        {chapters.length > 1 && (
          <div className="cs-nav">
            {arrow(prev, "prev")}
            {index >= 0 && <small className="cs-pos">{index + 1} von {chapters.length}</small>}
            {arrow(next, "next")}
          </div>
        )}
        <Heading className="cs-title"><ChapterName grade={current.grade} number={current.number} title={current.title} classGrade={classGrade} noNumber={classGrade !== undefined} /></Heading>
      </div>
      {reason && <div className="cs-reason">{reason}</div>}
    </div>
  );
}
