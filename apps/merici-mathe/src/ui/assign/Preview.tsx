
// „Vorschau“ in den Listen der Reiter „Aufgabenserien“ und „Trainingspläne“: so sehen die Kinder die Serie bzw. den
// Plan. Nur ansehen – es wird nichts gespeichert. Plan: die Kinder-Ansicht aus PlanView (Knöpfe ohne Funktion).
// Serie: Startseite, dann Zwischenkarten und Aufgaben zum Durchblättern (mit „Lösung zeigen“).
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Info } from "lucide-react";
import { isReady, LEVEL_LABELS, type Level } from "../../content";
import { planRows, type PracticeSheet, type Worksheet, type WorksheetMark } from "../../shared/api-types";
import { api, errorMessage } from "../../api";
import { Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { blockTitle } from "../Book";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { PlanEntries, PlanProgress } from "../PlanView";
import { TaskBodyView } from "@schule/luecken/src/ui/TaskBody";
import { TeacherText } from "../content/TeacherText";

/** Links in der Vorschau führen nirgends hin */
const inert = (event: MouseEvent) => {
  if ((event.target as Element).closest("a, button:not(.pv-keep)")) event.preventDefault();
};

export function PlanPreview({ sheet: own, onClose }: { sheet: PracticeSheet; onClose: () => void }) {
  // Kinder-Ansicht vom Server: weggefallene Einträge als Platzhalter, Serien mit spielbarer Anzahl
  const [sheet, setSheet] = useState<PracticeSheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => {
    setError(null);
    api.sheetKidsView(own.id).then(setSheet).catch((err) => setError(errorMessage(err)));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [own.id]);
  if (!sheet) {
    return (
      <Dialog title="Vorschau: so sehen es die Schüler:innen" onClose={onClose} wide className="preview-dialog">
        {error ? <ErrorBox message={error} onRetry={load} /> : <Loading />}
      </Dialog>
    );
  }
  const rows = planRows(sheet.sections, isReady);
  return (
    <Dialog title="Vorschau: so sehen es die Schüler:innen" onClose={onClose} wide className="preview-dialog">
      <p className="pv-hint small-print">Nur ansehen. Die Knöpfe sind hier ohne Funktion, es wird nichts gespeichert.</p>
      <div className="pv-screen" onClickCapture={inert}>
        <div className="sheet-page pv-sheet">
          <header className="sheet-head">
            <p className="sheet-subtitle">Zum Üben{sheet.subtitle ? " · " + sheet.subtitle : ""}</p>
            <h1>{sheet.title}</h1>
            {sheet.intro && <p className="sheet-intro"><TeacherText text={sheet.intro} /></p>}
            {rows.length > 1 && <PlanProgress done={0} total={rows.length} />}
          </header>
          {rows.length === 0 && <p className="calm-note">In diesem Plan gibt es noch keine Übungen.</p>}
          <PlanEntries
            vorschau
            sheet={sheet}
            sections={sheet.sections}
            progress={null}
            stateOf={() => ({ solved: null, done: false })}
            hrefOf={() => () => "#"}
          />
          <p className="muted small-print sheet-foot">Freiwillig, ohne Termin. Was du übst, zählt für deinen Stand.</p>
        </div>
      </div>
    </Dialog>
  );
}

type Page = { kind: "start" } | { kind: "cards"; at: number; cards: WorksheetMark[] } | { kind: "task"; index: number };

export function SeriesPreview({ sheet: full, onClose }: { sheet: Worksheet; onClose: () => void }) {
  // wie bei den Kindern: nur die spielbaren Aufgaben (zurückgezogene fallen weg, Karten rücken mit)
  const sheet = useMemo<Worksheet>(() => {
    const keep = full.items.map((item) => isReady(item.blockId));
    if (keep.every(Boolean)) return full;
    const before = (at: number) => keep.slice(0, at).filter(Boolean).length;
    return { ...full, items: full.items.filter((_, index) => keep[index]), marks: full.marks?.map((mark) => ({ ...mark, at: before(mark.at) })) };
  }, [full]);
  const allGone = full.items.length > 0 && sheet.items.length === 0;
  const pages = useMemo<Page[]>(() => {
    const out: Page[] = [{ kind: "start" }];
    sheet.items.forEach((_, index) => {
      const here = (sheet.marks ?? []).filter((mark) => mark.at === index);
      const cards = [...here.filter((mark) => mark.kind === "head"), ...here.filter((mark) => mark.kind === "note")];
      if (cards.length) out.push({ kind: "cards", at: index, cards });
      out.push({ kind: "task", index });
    });
    return out;
  }, [sheet]);
  const [page, setPage] = useState(0);
  const [solution, setSolution] = useState(false);
  useEffect(() => setSolution(false), [page]);
  const current = pages[page];
  const free = sheet.mode === "variant-free-level";
  const start = (sheet.startLevel ?? 1) as Level;
  const count = sheet.items.length;
  const next = () => setPage((value) => Math.min(pages.length - 1, value + 1));

  let body;
  if (allGone) {
    body = <p className="calm-note">Gerade gibt es in dieser Aufgabenserie nichts zu üben.</p>;
  } else if (current.kind === "start") {
    body = (
      <div className="pv-start">
        <p className="assignment-place">Aufgabenserie</p>
        <h1 className="block-title">{sheet.title}</h1>
        {sheet.intro && <p className="sheet-intro"><TeacherText text={sheet.intro} /></p>}
        {free && (
          <div className="level-choice">
            <p className="level-choice-label">Wie schwer soll es sein?</p>
            <div className="level-options" aria-hidden="true">
              {([1, 2, 3] as Level[]).map((level) => (
                <span key={level} className={"level-option l" + level + (level === start ? " selected" : "")}>
                  <span className="level-option-head"><span className="level-option-name">{LEVEL_LABELS[level]}</span></span>
                </span>
              ))}
            </div>
          </div>
        )}
        <button type="button" className="button primary big pv-keep" onClick={next} disabled={count === 0}>Los geht’s</button>
        <p className="muted small-print">
          {count === 1 ? "1 Aufgabe" : `${count} Aufgaben`}{free ? ` auf Stufe ${LEVEL_LABELS[start]} (Schüler:in wählt)` : ""}.
          {sheet.mode === "fixed" ? " Deine Lehrkraft hat diese Aufgaben für dich ausgesucht." : " Jedes Mal kommen neue Zahlen."}
        </p>
      </div>
    );
  } else if (current.kind === "cards") {
    body = (
      <div className="round-card pv-card">
        {current.cards.map((card, index) => (card.kind === "head"
          ? <h1 key={index} className="round-card-head"><TeacherText text={card.text} /></h1>
          : <p key={index} className="round-card-note"><Info size={22} aria-hidden="true" /> <span><TeacherText text={card.text} /></span></p>))}
        <p className="muted round-card-count">Weiter mit Aufgabe {current.at + 1} von {count}</p>
      </div>
    );
  } else {
    const item = sheet.items[current.index];
    body = (
      <div className="pv-task">
        <p className="pv-task-head">
          <span className="pv-task-count">Aufgabe {current.index + 1} von {count}</span>
          <span className="muted small-print">{blockTitle(item.blockId)} · Stufe {LEVEL_LABELS[item.level]}<ToolBadge blockId={item.blockId} level={item.level} /></span>
        </p>
        <TaskBodyView task={item.task} solution={solution} />
      </div>
    );
  }

  return (
    <Dialog
      title="Vorschau: so sehen es die Schüler:innen"
      onClose={onClose}
      wide
      className="preview-dialog"
      actions={(
        <div className="pv-nav">
          <button type="button" className="button secondary" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={20} aria-hidden="true" /> Zurück</button>
          <span className="pv-pos muted small-print" aria-live="polite">{page + 1} / {pages.length}</span>
          {current.kind === "task" && (
            <button type="button" className="button ghost" aria-pressed={solution} onClick={() => setSolution(!solution)}>
              {solution ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />} <span className="pv-sol-label">{solution ? "Lösung aus" : "Lösung"}</span>
            </button>
          )}
          <button type="button" className="button primary" disabled={page === pages.length - 1} onClick={next}>Weiter <ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      )}
    >
      <p className="pv-hint small-print">Zum Durchblättern. Eingaben und Ergebnisse gibt es hier nicht.</p>
      <div className="pv-screen">{body}</div>
    </Dialog>
  );
}
