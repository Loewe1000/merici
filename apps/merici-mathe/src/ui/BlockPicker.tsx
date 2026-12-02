// Übungen (Blöcke) wählen – für „Übung aufgeben“ und den Übungsseiten-Editor.
// Links Navigation (Jahrgang → Kapitel → Abschnitt), in der Mitte die Blöcke des Abschnitts (oder Suchtreffer),
// rechts die Vorschau mit echter Beispielaufgabe. Auf schmalen Bildschirmen: eine Ebene nach der anderen.
import { useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Plus, Search, X } from "lucide-react";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { blockPassesTool, ToolFilter, useToolFilter } from "@schule/luecken/src/ui/toolFilter";
import { bookFor, EaBadge, NiveauSeg, useVisibleNiveau } from "@schule/kern/src/ui/niveau";
import { books as allBooks, EMPTY_BOOK, isWorkshopBlock, inNiveau, isEaOnly, isGameBlock, isReady, locateBlock, LEVEL_LABELS, getBlockDef, type BlockInfo, type Book, type Chapter, type Level, type Section } from "../content";
/** verteilbar: fertig und kein Spiel (Spiele gibt es nur zum freien Üben) */
const assignable = (id: string) => isReady(id) && !isGameBlock(id);
import { Dialog } from "@schule/kern/src/ui/common";
import { TaskPreview } from "./TaskPreview";
import { SuggestButton } from "./SuggestDialog";
import { Select } from "@schule/kern/src/ui/Select";
import { RichText } from "./content/richText";
import { workshopVersion } from "@schule/luecken/src/ui/workshopLoader";
import { bookWithoutDrafts, entwurfVersion } from "@schule/kern/src/content/entwurf";
import { useEntwurfVersion } from "@schule/kern/src/ui/entwurf";
import { profil } from "@schule/kern/src/shared/profil";

// ---------------------------------------------------------------------------
// Suchindex (einmal aufgebaut; ~400+ Blöcke → flüssig)

interface Entry { book: Book; chapter: Chapter; section: Section; block: BlockInfo; hay: string; titleHay: string; ready: boolean }

export function normalize(text: string): string {
  return text.toLowerCase()
    .replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Bücher ohne Entwürfe (Zuweisen geht nur mit Veröffentlichtem; Entwürfe sind hier für alle weg) */
const shownBooks = (): Book[] => allBooks.map(bookWithoutDrafts);

let index: Entry[] | null = null;
let indexVersion = "";
function entries(): Entry[] {
  // neu aufbauen, wenn Werkstatt-Übungen dazugekommen oder weggefallen sind oder sich die Veröffentlichung geändert hat
  const stand = `${workshopVersion()}-${entwurfVersion()}`;
  if (!index || indexVersion !== stand) {
    indexVersion = stand;
    index = shownBooks().flatMap((book) => book.chapters.flatMap((chapter) => chapter.sections.flatMap((section) => section.blocks.map((block) => ({
      book, chapter, section, block, ready: assignable(block.id), titleHay: normalize(block.title),
      hay: normalize(`${block.title} ${block.description} ${section.title} ${chapter.title}`),
    })))));
  }
  return index;
}

/** Jahrgänge mit mindestens einer fertigen Übung (Jahrgänge im Aufbau erscheinen nicht in der Auswahl) */
const pickerBooksOf = (list: Book[]) => list.filter((book) => book.chapters.some((chapter) => chapter.sections.some((section) => section.blocks.some((block) => assignable(block.id)))));
const sectionName = (section: Section) => (section.number ? `${section.number} ${section.title}` : section.title.replace(/^Streifzug:\s*/, "Streifzug: "));
const shortTitle = (title: string) => (title.length > 34 ? title.slice(0, 32).trimEnd() + " …" : title);

// ---------------------------------------------------------------------------

type View = "nav" | "list" | "preview";

export function BlockPickerDialog({ title = "Übungen wählen", selected, max, onChange, onClose }: {
  title?: string;
  selected: readonly string[];
  /** 1 = genau eine Übung (neue Wahl ersetzt die alte) */
  max: number;
  onChange: (ids: string[]) => void;
  onClose: () => void;
}) {
  const start = selected.map(locateBlock).find(Boolean) ?? null;
  const entwurfStand = useEntwurfVersion();
  const books = useMemo(shownBooks, [entwurfStand]);
  const pickerBooks = useMemo(() => pickerBooksOf(books), [books]);
  const firstReady = entries().find((entry) => entry.ready);
  const [bookId, setBookId] = useState(start?.book.id ?? firstReady?.book.id ?? books[0]?.id ?? EMPTY_BOOK.id);
  const [sectionId, setSectionId] = useState<string | null>(start?.section.id ?? firstReady?.section.id ?? null);
  const [openChapters, setOpenChapters] = useState<string[]>(() => [start?.chapter.id ?? firstReady?.chapter.id ?? ""]);
  const [query, setQuery] = useState("");
  const [onlyReady, setOnlyReady] = useState(true);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [view, setView] = useState<View>("list");
  const [limitHint, setLimitHint] = useState(false);

  const niveau = useVisibleNiveau("teacher");
  const fullBook = books.find((item) => item.id === bookId) ?? books[0] ?? EMPTY_BOOK;
  const book = useMemo(() => bookFor(fullBook, niveau), [fullBook, niveau]);
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const searching = words.length > 0;
  const [tool] = useToolFilter();
  const passes = (entry: Entry) => (!onlyReady || entry.ready) && inNiveau(isEaOnly(entry.chapter, entry.section, entry.block), niveau) && blockPassesTool(entry.block.id, tool);

  const rows = useMemo(() => {
    if (searching) {
      // Treffer im Titel zuerst (je mehr Suchwörter im Titel, desto weiter oben), sonst Buchreihenfolge
      const score = (entry: Entry) => words.filter((word) => entry.titleHay.includes(word)).length;
      return entries()
        .filter((entry) => passes(entry) && words.every((word) => entry.hay.includes(word)))
        .map((entry, order) => ({ entry, order, score: score(entry) }))
        .sort((a, b) => b.score - a.score || a.order - b.order)
        .slice(0, 120)
        .map((item) => item.entry);
    }
    return entries().filter((entry) => entry.book.id === book.id && entry.section.id === sectionId && passes(entry));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching, query, book.id, sectionId, onlyReady, niveau, entwurfStand]);

  const section = book.chapters.flatMap((chapter) => chapter.sections).find((item) => item.id === sectionId) ?? null;

  const toggle = (id: string) => {
    if (selected.includes(id)) { onChange(selected.filter((item) => item !== id)); setLimitHint(false); return; }
    if (max === 1) { onChange([id]); return; }
    if (selected.length >= max) { setLimitHint(true); return; }
    onChange([...selected, id]);
  };

  const openSection = (id: string) => { setSectionId(id); setQuery(""); setView("list"); };
  const openPreview = (id: string) => { setPreviewId(id); setView("preview"); };

  const counter = max === 1 ? (selected.length ? "1 Übung gewählt" : "Noch keine Übung gewählt") : `${selected.length} von höchstens ${max} gewählt`;

  return (
    <Dialog
      title={title}
      onClose={onClose}
      full
      actions={(
        <>
          <SuggestButton className="link-button muted small" label="Aufgabentyp vorschlagen" />
          <span className="picker-count muted small-print" aria-live="polite">{limitHint ? `Höchstens ${max} Übungen je Zeile.` : counter}</span>
          <button type="button" className="button primary" onClick={onClose}>Fertig</button>
        </>
      )}
    >
      <div className="picker" data-view={view}>
        <div className="picker-top">
          <label className="picker-search">
            <Search size={20} aria-hidden="true" />
            <span className="visually-hidden">Übungen suchen</span>
            <input
              type="search"
              value={query}
              placeholder={`Suchen, z. B. ${profil.beispiele.suche}`}
              onChange={(event) => { setQuery(event.target.value); if (event.target.value.trim()) setView("list"); }}
            />
            {query && <button type="button" className="icon-button small" aria-label="Suche leeren" onClick={() => setQuery("")}><X size={18} /></button>}
          </label>
          <div className="picker-filters" role="group" aria-label="Filter">
            <button type="button" className={"chip" + (onlyReady ? " on" : "")} aria-pressed={onlyReady} onClick={() => setOnlyReady(!onlyReady)}>
              {onlyReady && <Check size={16} aria-hidden="true" />} nur fertige
            </button>
            {pickerBooks.some((item) => item.grade === 12) && <NiveauSeg />}
            <ToolFilter />
          </div>
          {selected.length > 0 && (
            <ul className="picker-selected" aria-label="Ausgewählt">
              {selected.map((id) => (
                <li key={id} className="block-chip">
                  <button type="button" className="chip-label" onClick={() => openPreview(id)} title={locateBlock(id)?.block.title}>{shortTitle(locateBlock(id)?.block.title ?? id)}</button>
                  <button type="button" aria-label={`${locateBlock(id)?.block.title ?? id} entfernen`} onClick={() => toggle(id)}><X size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="picker-panes">
          <nav className="picker-nav" aria-label="Kapitel und Abschnitte">
            {pickerBooks.length > 1 ? (
              <label className="picker-book">
                <span className="visually-hidden">Jahrgang</span>
                <Select wide value={book.id} onChange={(value) => { setBookId(value); setSectionId(null); }} options={pickerBooks.map((item) => ({ value: item.id, label: item.title }))} />
              </label>
            ) : <p className="picker-book-title">{book.title}</p>}
            <ul className="picker-tree">
              {book.chapters.map((chapter) => {
                const open = openChapters.includes(chapter.id);
                const readyInChapter = chapter.sections.reduce((sum, item) => sum + item.blocks.filter((block) => assignable(block.id)).length, 0);
                return (
                  <li key={chapter.id}>
                    <button
                      type="button"
                      className="tree-chapter"
                      aria-expanded={open}
                      onClick={() => setOpenChapters(open ? openChapters.filter((id) => id !== chapter.id) : [...openChapters, chapter.id])}
                    >
                      <ChevronRight size={18} aria-hidden="true" className="tree-chevron" />
                      <span className="tree-number">{chapter.number}</span>
                      <span className="tree-title">{chapter.title}</span>
                      <span className="tree-count">{readyInChapter}</span>
                    </button>
                    {open && (
                      <ul>
                        {chapter.sections.map((item) => {
                          const ready = item.blocks.filter((block) => assignable(block.id)).length;
                          const current = !searching && item.id === sectionId;
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                className={"tree-section" + (current ? " current" : "") + (ready === 0 ? " empty" : "")}
                                aria-current={current || undefined}
                                onClick={() => openSection(item.id)}
                              >
                                <span className="tree-number">{item.number || "S"}</span>
                                <span className="tree-title">{item.number ? item.title : item.title.replace(/^Streifzug:\s*/, "")}</span>
                                <span className="tree-count">{ready}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <section className="picker-list" aria-label={searching ? "Suchtreffer" : "Übungen im Abschnitt"}>
            <header className="pane-head">
              <button type="button" className="button ghost small pane-back" onClick={() => setView("nav")}><ArrowLeft size={18} aria-hidden="true" /> Abschnitte</button>
              <h3>{searching ? `${rows.length === 120 ? "120+" : rows.length} Treffer` : section ? sectionName(section) : "Abschnitt wählen"}</h3>
            </header>
            {rows.length === 0 && (
              <p className="calm-note">{searching ? "Keine Übung gefunden." : onlyReady ? "In diesem Abschnitt gibt es noch keine fertigen Übungen." : "Keine Übungen."}</p>
            )}
            <ul className="pick-rows">
              {rows.map((entry) => (
                <PickRow
                  key={entry.block.id}
                  entry={entry}
                  showPath={searching}
                  selected={selected.includes(entry.block.id)}
                  previewing={previewId === entry.block.id}
                  onPreview={() => openPreview(entry.block.id)}
                  onToggle={() => toggle(entry.block.id)}
                />
              ))}
            </ul>
          </section>

          <section className="picker-preview" aria-label="Vorschau">
            <header className="pane-head">
              <button type="button" className="button ghost small pane-back" onClick={() => setView("list")}><ArrowLeft size={18} aria-hidden="true" /> Zurück zur Liste</button>
              {previewId && assignable(previewId) && (
                <AddButton selected={selected.includes(previewId)} onToggle={() => toggle(previewId)} title={locateBlock(previewId)?.block.title ?? previewId} wide />
              )}
            </header>
            {previewId
              ? <TaskPreview key={previewId} blockId={previewId} />
              : <p className="calm-note picker-empty">Tippe auf eine Übung, um Beispielaufgaben zu sehen.</p>}
          </section>
        </div>
      </div>
    </Dialog>
  );
}

function LevelDots({ blockId }: { blockId: string }) {
  const levels = getBlockDef(blockId)?.levels ?? [];
  if (!levels.length) return null;
  return (
    <span className="level-dots" title={"Stufen: " + levels.map((level) => LEVEL_LABELS[level]).join(", ")} aria-label={"Stufen: " + levels.map((level) => LEVEL_LABELS[level]).join(", ")}>
      {([1, 2, 3] as Level[]).map((level) => <span key={level} className={"ldot l" + level + (levels.includes(level) ? " on" : "")} />)}
    </span>
  );
}

function AddButton({ selected, onToggle, title, wide = false }: { selected: boolean; onToggle: () => void; title: string; wide?: boolean }) {
  return (
    <button
      type="button"
      className={"add-button" + (selected ? " on" : "") + (wide ? " wide" : "")}
      aria-pressed={selected}
      aria-label={selected ? `${title}: ausgewählt, antippen zum Entfernen` : `${title} hinzufügen`}
      onClick={onToggle}
    >
      {selected ? <Check size={20} strokeWidth={3} aria-hidden="true" /> : <Plus size={20} strokeWidth={2.5} aria-hidden="true" />}
      {wide && <span>{selected ? "Ausgewählt" : "Hinzufügen"}</span>}
    </button>
  );
}

function PickRow({ entry, showPath, selected, previewing, onPreview, onToggle }: {
  entry: Entry;
  showPath: boolean;
  selected: boolean;
  previewing: boolean;
  onPreview: () => void;
  onToggle?: () => void;
}) {
  const { block, ready } = entry;
  return (
    <li className={"pick-row" + (selected ? " selected" : "") + (previewing ? " previewing" : "") + (ready ? "" : " not-ready")}>
      <button type="button" className="pick-row-main" onClick={onPreview} disabled={!ready} aria-label={`${block.title}${isWorkshopBlock(block.id) ? " (Werkstatt)" : ""}, Vorschau`}>
        {showPath && <span className="pick-path">{allBooks.length > 1 ? entry.book.title + " · " : ""}Kap. {entry.chapter.number} · {sectionName(entry.section)}</span>}
        <span className="pick-title"><RichText text={block.title} />{isEaOnly(entry.chapter, entry.section, block) && <EaBadge />}{ready && <ToolBadge blockId={block.id} />}</span>
        <span className="pick-meta">
          {ready ? <LevelDots blockId={block.id} /> : <span className="muted small-print">noch keine Aufgaben</span>}
        </span>
      </button>
      {ready && onToggle && <AddButton selected={selected} onToggle={onToggle} title={block.title} />}
    </li>
  );
}
