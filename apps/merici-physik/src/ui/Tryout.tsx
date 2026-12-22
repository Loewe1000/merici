// „Ausprobieren“ (Lehrkraft): die Beispielaufgabe einer Übungskarte bzw. der Katalog-Vorschau genau so durchspielen,
// wie Kinder sie lösen – gleiche Zahlen (die Karte reicht ihre erzeugte Aufgabe durch), mit Prüfen, Fehlerkarte, Tipp und
// Lösungsweg. Großes Fenster am Rechner, ganzes Blatt auf iPad/Handy. Nichts wird gespeichert: der Player bekommt eine
// feste Quelle mit genau einer Aufgabe, kein Protokoll (onLog) und kein Rundenende – danach kommt einfach eine neue.
// Im Kopfband: Titel, Stufe leicht/mittel/schwer (gleich eine neue Aufgabe) und „Neue Aufgabe“; × bzw. Esc schließt
// (mit Rückfrage nur, wenn in der laufenden Aufgabe schon etwas eingetragen ist). Die Seite dahinter ist inert.
import { RichText } from "./content/richText";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Play, RefreshCw } from "lucide-react";
import { createRng, generateTask, getBlockDef, type Level, type Task, type Tool } from "../content";
import { blockTitle } from "./Book";
import { LevelSeg } from "@schule/kern/src/ui/kid";
import { ToolBadge, ToolChip } from "@schule/luecken/src/ui/ToolBadge";
import { FixedTaskSource, PracticeRound, type RoundSource } from "@schule/kern/src/ui/player/Player";

/** neue Aufgabe derselben Übung (andere Zahlen) */
function freshTask(blockId: string, level: Level): Task | null {
  const def = getBlockDef(blockId);
  if (!def) return null;
  try {
    return generateTask(def, level, createRng(Math.floor(Math.random() * 2 ** 31)));
  } catch {
    return null;
  }
}

/** genau eine Aufgabe; nach dem Lösungsweg darf eine ähnliche probiert werden (wie bei Kindern) */
function tryoutSource(task: Task, fresh: (level: Level) => Task | null): RoundSource {
  return Object.assign(new FixedTaskSource([task]), { twin: (level: Level) => fresh(level) });
}

/** kleiner Knopf „Ausprobieren“ (Karte, Katalog-Vorschau) */
export function TryButton({ title, onClick, className = "" }: { title: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      className={"button ghost small try-button " + className}
      aria-label={`Ausprobieren: ${title}`}
      title="Diese Aufgabe selbst lösen (wird nicht gespeichert)"
      onClick={(event) => { event.stopPropagation(); onClick(); }}
    >
      <Play size={16} aria-hidden="true" /> Ausprobieren
    </button>
  );
}

/** Optionen für Aufgaben, die nicht aus dem Katalog kommen (Werkstatt-Vorschau mit der Vorlage aus dem Editor) */
export interface TryoutOptions {
  /** Titel im Kopfband (sonst der Titel der Übung im Katalog) */
  title?: string;
  /** Stufen zur Auswahl */
  levels?: readonly Level[];
  /** neue Aufgabe derselben Übung (sonst aus dem Katalog) */
  fresh?: (level: Level) => Task | null;
  /** Zeile über dem Titel */
  kicker?: string;
  /** „Aufgabe melden“ ausblenden */
  noReport?: boolean;
  /** Hilfsmittel der Stufe, wenn die Übung nicht im Katalog steht (Werkstatt-Vorschau) */
  toolOf?: (level: Level) => Tool;
}

export function TryoutDialog({ task: first, onClose, title: ownTitle, levels: ownLevels, fresh: ownFresh, kicker = "Ausprobieren · wird nicht gespeichert", noReport = false, toolOf }: { task: Task; onClose: () => void } & TryoutOptions) {
  const [task, setTask] = useState<Task>(first);
  /** jede neue Aufgabe startet den Player frisch */
  const [round, setRound] = useState(0);
  const blockId = task.blockId;
  const fresh = ownFresh ?? ((level: Level) => freshTask(blockId, level));
  const freshRef = useRef(fresh);
  freshRef.current = fresh;
  const source = useMemo(() => tryoutSource(task, (level) => freshRef.current(level)), [task]);
  const title = ownTitle ?? blockTitle(blockId);
  const levels = ownLevels ?? getBlockDef(blockId)?.levels ?? [task.level];
  const layerRef = useRef<HTMLDivElement>(null);

  const next = (level: Level = task.level) => {
    const made = freshRef.current(level);
    if (!made) return;
    setTask(made);
    setRound((value) => value + 1);
  };

  // Seite dahinter stilllegen (kein Tab, kein Vorlesen, kein Scrollen); danach Fokus zurück auf den Knopf
  useEffect(() => {
    const root = document.getElementById("root");
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    layerRef.current?.focus({ preventScroll: true });
    return () => {
      root?.removeAttribute("inert");
      document.body.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, []);

  const top = (
    <>
      <div className="tryout-head">
        <span className="tryout-kicker">{kicker}</span>
        <strong className="tryout-title" id="tryout-title"><RichText text={title} /></strong>
      </div>
      <div className="tryout-tools" data-keep-enter>
        {toolOf ? <ToolChip tool={toolOf(task.level)} className="tool-icon" /> : !ownFresh && <ToolBadge blockId={task.blockId} level={task.level} className="tool-icon" />}
        {levels.length > 1 && <LevelSeg levels={levels} value={task.level} onChange={(level) => next(level)} className="tryout-levels" />}
        <button type="button" className="button secondary small tryout-new" onClick={() => next()} aria-label="Neue Aufgabe (andere Zahlen)" title="Neue Aufgabe (andere Zahlen)">
          <RefreshCw size={18} aria-hidden="true" /><span className="tryout-new-label">Neue Aufgabe</span>
        </button>
      </div>
    </>
  );

  return createPortal(
    <div ref={layerRef} className="tryout-layer" role="dialog" aria-modal="true" aria-labelledby="tryout-title" tabIndex={-1}>
      <div className="tryout-frame">
        <PracticeRound
          key={round}
          source={source}
          title={title}
          onQuit={onClose}
          onFinish={() => next()}
          top={top}
          endLabel="Neue Aufgabe"
          quietQuit
          noReport={noReport}
        />
      </div>
    </div>,
    document.body,
  );
}
