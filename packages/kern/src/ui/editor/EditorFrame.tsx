// Gemeinsamer Rahmen der Editoren für Aufgabenserien und Trainingspläne: ein klebender Kopf in einer Zeile (Zurück,
// Titel, Speicherstand, Menü, Verteilen …), darunter zwei Spalten (links Katalog, rechts Zusammenstellung). Gespeichert
// wird automatisch (autosave.ts); der Kopf zeigt nur den Stand („Wird gespeichert …“, „Gespeichert“, bei Fehler Koralle
// mit „erneut versuchen“). Cmd/Strg+S speichert sofort. Der Kopf ändert seine Höhe dabei nicht (sonst springt die Spalte).
// Schmal (iPad hoch, Handy): die Spalten als Reiter. Die Regeln „Für alle“ stehen in der Zusammenstellung selbst.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { AlertCircle, ArrowLeft, BookOpen, Check, ChevronRight, ListChecks, ListOrdered, LockOpen, MoreHorizontal, RefreshCw, Send, Sparkles, ClipboardCheck } from "lucide-react";
import { BEGRIFF } from "../../shared/begriffe";
import type { ClassInfo, ClassUse } from "@app/src/shared/api-types";
import { formatClassName } from "../common";
import { href } from "@app/src/ui/router";
import { Crumbs, HomeworkTag, Pop, Tabs, type Crumb } from "../layout";
import type { SaveStatus } from "./autosave";
import { ListSkeleton } from "../Skeleton";

/** Platzhalter, bis der Entwurf geladen ist: sofort sichtbar (die vorige Seite bleibt nicht stehen) */
export function EditorSkeleton({ label }: { label: string }) {
  return <main className="page ed-page"><ListSkeleton title={label} rows={6} /></main>;
}

export type EditorTab = "catalog" | "compose";

export function EditorFrame({
  kind, title, suggestion, onTitle, backHref, menu, onSave, onDistribute, onHomework, save, onRetry, canDistribute, error,
  catalog, compose, composeLabel, narrow, tab, onTab, status, listLabel, distributeLabel, crumbs,
}: {
  /** aus einer Klasse geöffnet: Brotkrume in die Klasse („Klassen › 5a › Verteilt“) statt „Aufgaben › Trainingspläne“ */
  crumbs?: readonly Crumb[];
  /** andere Bezeichnung der Liste in der Krume (z. B. „Tests“) */
  listLabel?: string;
  /** andere Beschriftung des Hauptknopfs (z. B. „Test anlegen …“) */
  distributeLabel?: string;
  /** Stand in den Klassen („frei für 5a“, „HA 5a bis …“) – antippen = Stand der Schüler:innen */
  status?: ReactNode;
  kind: "series" | "plan";
  title: string;
  /** Titelvorschlag aus der Auswahl – wird angeboten, solange der Titel leer ist */
  suggestion: string;
  onTitle: (title: string) => void;
  backHref: string;
  menu: (close: () => void) => ReactNode;
  /** Cmd/Strg+S: gleich speichern */
  onSave: () => void;
  onDistribute: () => void;
  /** zweiter Knopf „Als Hausaufgabe …“ (Trainingsplan): derselbe Dialog mit vorgewählter Hausaufgabe */
  onHomework?: () => void;
  /** Stand des automatischen Speicherns */
  save: SaveStatus;
  /** nach Fehler nochmal speichern */
  onRetry: () => void;
  /** Verteilen geht erst mit Inhalt (gespeichert wird davor ohnehin) */
  canDistribute: boolean;
  error: string | null;
  catalog: ReactNode;
  compose: ReactNode;
  composeLabel: string;
  narrow: boolean;
  tab: EditorTab;
  onTab: (tab: EditorTab) => void;
}) {
  const headRef = useRef<HTMLDivElement>(null);
  // Höhe des (klebenden) Kopfs für die klebende Katalog-Spalte
  useLayoutEffect(() => {
    const head = headRef.current;
    if (!head) return;
    const set = () => document.documentElement.style.setProperty("--ed-head", `${head.getBoundingClientRect().height}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(head);
    return () => observer.disconnect();
  }, []);
  // Speichern mit Cmd/Strg+S
  const saveNow = useRef(onSave);
  saveNow.current = onSave;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") { event.preventDefault(); saveNow.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const KindIcon = kind === "series" ? ListOrdered : ListChecks;
  const listName = listLabel ?? (kind === "series" ? "Aufgabenserien" : "Trainingspläne");
  const state = save.kind === "saving"
    ? <span className="ed-state"><RefreshCw size={15} aria-hidden="true" className="ed-state-spin" /> <span className="ed-state-text">Wird gespeichert …</span></span>
    : save.kind === "saved"
      ? <span className="ed-state" title="Automatisch gespeichert"><Check size={16} aria-hidden="true" /> <span className="ed-state-text">Gespeichert</span></span>
      : save.kind === "new"
        ? <span className="ed-state" title="Wird automatisch gespeichert, sobald etwas drin ist"><span className="ed-state-text">Entwurf</span></span>
        : save.kind === "conflict"
          ? <button type="button" className="ed-state bad" onClick={() => window.location.reload()} title="In einem anderen Fenster (oder der App) geändert. Neu laden, dann weiter"><AlertCircle size={16} aria-hidden="true" /> <span className="ed-state-text">In einem anderen Fenster geändert, neu laden</span></button>
          : save.kind === "error"
            ? <button type="button" className="ed-state bad" onClick={onRetry} title={save.message}><AlertCircle size={16} aria-hidden="true" /> <span className="ed-state-text">Nicht gespeichert, erneut versuchen</span></button>
            : <span className="ed-state bad" title={save.message}><AlertCircle size={16} aria-hidden="true" /> <span className="ed-state-text">{save.message}</span></span>;

  return (
    <main className={"page ed-page" + (narrow ? " narrow-cols" : "")}>
      <div className="ed-sticky" ref={headRef}>
        <Crumbs items={crumbs ?? [{ label: "Aufgaben", href: href.teacherAssign() }, { label: listName, href: backHref }]} />
        <header className="ed-head">
          <a className="icon-button ed-back" href={backHref} aria-label="Zurück"><ArrowLeft size={22} /></a>
          <div className="ed-title">
            <input
              className="ed-title-input"
              value={title}
              maxLength={120}
              placeholder="Ohne Titel"
              aria-label="Titel"
              onChange={(event) => onTitle(event.target.value)}
            />
            {!title.trim() && save.kind !== "new" && <span className="tag draft ed-draft" title="Noch ohne Titel">Entwurf</span>}
            {status}
            {!title.trim() && suggestion && (
              <button type="button" className="ed-suggest" onClick={() => onTitle(suggestion)}>
                <Sparkles size={15} aria-hidden="true" /> <span className="ed-suggest-text">Vorschlag: „{suggestion}“ übernehmen</span>
              </button>
            )}
          </div>
          <div className="ed-actions">
            <span className="ed-state-wrap" role="status">{state}</span>
            <Pop label="Weitere Aktionen" button={<MoreHorizontal size={22} />} className="ed-more">{menu}</Pop>
            {onHomework && (
              <button type="button" className="button secondary ed-homework" disabled={!canDistribute} onClick={onHomework} aria-label={`Als ${BEGRIFF.hausaufgabe} …`} title={canDistribute ? `Als ${BEGRIFF.hausaufgabe} …` : "Erst etwas dazunehmen"}>
                <ClipboardCheck size={18} aria-hidden="true" /> <span className="ed-label">Als {BEGRIFF.hausaufgabe} …</span>
              </button>
            )}
            <button type="button" className="button primary ed-distribute" disabled={!canDistribute} onClick={onDistribute} title={canDistribute ? undefined : "Erst etwas dazunehmen"}>
              <Send size={18} aria-hidden="true" /> <span className="ed-label">{distributeLabel ?? "Verteilen …"}</span>
            </button>
          </div>
        </header>
        {error && <p className="ed-error" role="alert">{error}</p>}
        {/* schmal: die Reiter „Katalog | Serie“ kleben mit dem Kopf */}
      {narrow && (
          <Tabs
            className="ed-tabs"
            label="Ansicht"
            current={tab}
            onSelect={(id) => onTab(id as EditorTab)}
            items={[
              { id: "catalog", label: "Katalog", icon: <BookOpen size={18} aria-hidden="true" /> },
              { id: "compose", label: composeLabel, icon: <KindIcon size={18} aria-hidden="true" /> },
            ]}
          />
        )}
      </div>

      <div className="ed-cols">
        {(!narrow || tab === "catalog") && <aside className="ed-left" aria-label="Katalog">{catalog}</aside>}
        {(!narrow || tab === "compose") && <section className="ed-right" aria-label={composeLabel}>{compose}</section>}
      </div>
    </main>
  );
}

/** Stand eines Plans bzw. einer Serie in den Klassen, für den Editor-Kopf */
export function UsageStatus({ uses, classes, overview }: { uses: readonly ClassUse[] | undefined; classes: readonly ClassInfo[] | null; overview: (classId: string) => string }) {
  const shown = (uses ?? []).map((use) => ({ use, item: classes?.find((entry) => entry.id === use.classId) })).filter((entry) => entry.item && (entry.use.released || entry.use.homework));
  if (!shown.length) return null;
  return (
    <span className="ed-status">
      {shown.map(({ use, item }) => {
        const name = formatClassName(item!.name);
        return (
          <a key={use.classId} className="tag-link" href={overview(use.classId)} title={`Stand der Schüler:innen in ${name}`}>
            {use.released && <span className="tag free"><LockOpen size={12} strokeWidth={2.4} aria-hidden="true" />frei für {name}</span>}
            {use.homework && <HomeworkTag due={use.homework.due} open={use.homework.open} forClass={name} />}
          </a>
        );
      })}
      <a className="ed-status-link" href={overview(shown[0].use.classId)}>Stand{shown.length === 1 ? ` in ${formatClassName(shown[0].item!.name)}` : ""} <ChevronRight size={14} aria-hidden="true" /></a>
    </span>
  );
}
