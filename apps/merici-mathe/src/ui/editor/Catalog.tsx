// Linke Spalte der Editoren: Katalog (Jahrgang, Suche, Kapitel → Abschnitte → Übungen). Die Ebenen unterscheiden sich
// deutlich (Kapitel: Nummernfeld, fett; Abschnitt: „1.1“, eingerückt; Übung: leichte Zeile). Eine Übungszeile ist ganz
// Bedienfläche: Klick/Tippen nimmt sie 1× dazu (Serie: eine Aufgabe, nochmal = weitere; Plan: ein Eintrag), Maus darüber
// bzw. Finger gedrückt halten zeigt die Vorschau (echte Beispielaufgabe), Ziehen setzt sie an eine Stelle der Liste.
// Kapitel- und Abschnittsköpfe klappen auf/zu und haben ein kompaktes „+n“ (je Übung eine Aufgabe bzw. ein Eintrag).
// Schon enthaltene Übungen tragen eine kleine Marke „2×“ (ohne dass die Zeile höher wird). Beim Trainingsplan zusätzlich
// die eigenen Aufgabenserien.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useEntwurfVersion } from "@schule/kern/src/ui/entwurf";
import { createPortal } from "react-dom";
import { Check, ChevronDown, ChevronRight, Folder as FolderIcon, FolderOpen, ListOrdered, Plus, Search, X } from "lucide-react";
import { EMPTY_BOOK, locateBlock, type Chapter, type Section, type Task } from "../../content";
import type { Folder, Worksheet } from "../../shared/api-types";
import { api } from "../../api";
import { folderTree } from "@schule/kern/src/ui/assign/Folders";
import { OtherGrades } from "@schule/kern/src/ui/assign/OtherGrades";
import { bookForGrade, shownBooks, plural, readyChapterIds, readySectionIds, search, sectionName } from "../assign/catalog";
import { GradePicker } from "@schule/kern/src/ui/assign/GradePicker";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { bookForTool, ToolFilter, useToolFilter } from "@schule/luecken/src/ui/toolFilter";
import { bookFor, eaPart, EaBadge, NiveauSeg, useVisibleNiveau } from "@schule/kern/src/ui/niveau";
import { blockTitle } from "../Book";
import { exampleTask, TaskSnippet } from "../TaskSnippet";
import { TryButton, TryoutDialog } from "../Tryout";
import { usePress, type StartExternalDrag } from "@schule/kern/src/ui/editor/ui";
import { RichText } from "../content/richText";
import { profil } from "@schule/kern/src/shared/profil";
import { kursMeta } from "@schule/kern/src/ui/editor/planModel";
import { PlanKursKatalog, type PlanKursPick } from "@schule/kurse/src/ui/teacher-course/PlanKursKatalog";

/** Was dazugenommen wird: ein ganzes Kapitel, ein Abschnitt oder eine Übung (IDs in Buchreihenfolge) */
export interface CatalogPick {
  kind: "chapter" | "section" | "block";
  blockIds: string[];
  /** Anzeigename, z. B. „Kapitel 1: Natürliche Zahlen“, „1.3 Runden“ */
  label: string;
}

/** Beschriftung des „+“: badge am Knopf („+9“), title als Tooltip/Screenreader, short im Vorschau-Knopf */
export interface AddInfo {
  badge: string;
  title: string;
  short: string;
  /** gesperrt (Grund als Tooltip), z. B. „passt nicht mehr in die Serie“ */
  disabled?: string;
}

/** Was aus dem Katalog in die Liste gezogen wird */
export type CatalogDrop = { pick: CatalogPick } | { sheet: Worksheet } | { kurs: PlanKursPick };

export const chapterLabel = (chapter: Chapter) => `Kapitel ${chapter.number}: ${chapter.title}`;

const SERIES_KEY = `${profil.storage.dash}.catalog.series.open`;
const SERIES_LIMIT = 8;
const FOLDERS_KEY = `${profil.storage.dash}.catalog.folders.open`;
const HOVER_OPEN_MS = 90;
const HOVER_CLOSE_MS = 220;

export function Catalog({ grade, onGrade, used, usedLabel, addInfo, onPick, series, usedSeries, onPickSeries, onPickKurs, usedKurse, dragTo }: {
  grade: number;
  onGrade: (grade: number) => void;
  /** wie oft eine Übung schon vorkommt (Serie: Anzahl Aufgaben, Plan: Einträge) */
  used: ReadonlyMap<string, number>;
  usedLabel: (count: number) => string;
  addInfo: (pick: CatalogPick) => AddInfo;
  /** Einmal-Hinweis, was „+“ bewirkt (bleibt weg, wenn einmal geschlossen) */
  onPick: (pick: CatalogPick) => void;
  /** nur Trainingsplan: eigene Aufgabenserien */
  series?: Worksheet[] | null;
  usedSeries?: ReadonlySet<string>;
  onPickSeries?: (sheet: Worksheet) => void;
  /** nur Trainingsplan: Kurse, Kapitel und Level */
  onPickKurs?: (pick: PlanKursPick) => void;
  usedKurse?: ReadonlySet<string>;
  /** Ziehen in die Liste rechts (nur breit, nicht bei Reitern) */
  dragTo?: StartExternalDrag<CatalogDrop>;
}) {
  useEntwurfVersion();
  const niveau = useVisibleNiveau("teacher");
  const fullBook = bookForGrade(grade) ?? shownBooks()[0] ?? EMPTY_BOOK;
  const [tool] = useToolFilter();
  const book = useMemo(() => bookForTool(bookFor(fullBook, niveau), tool), [fullBook, niveau, tool]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  /** „Ausprobieren“ aus der Vorschau: genau deren Aufgabe im Fenster (nichts wird gespeichert) */
  const [trying, setTrying] = useState<Task | null>(null);
  const toggle = (id: string) => setOpen((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const result = useMemo(() => (query.trim() ? search(book, query) : null), [book, query]);
  const peek = usePeek();
  // eigene Serien: ab 4 standardmäßig zu (Wahl pro Gerät gemerkt); bei Suche immer offen mit den Treffern
  const [seriesPref, setSeriesPref] = useState<boolean | null>(() => { try { const v = localStorage.getItem(SERIES_KEY); return v === null ? null : v === "1"; } catch { return null; } });
  const seriesCount = series?.length ?? 0;
  const searching = !!query.trim();
  const seriesOpen = searching || (seriesPref ?? seriesCount <= 3);
  const toggleSeries = () => {
    if (searching) return;
    const next = !seriesOpen;
    setSeriesPref(next);
    try { localStorage.setItem(SERIES_KEY, next ? "1" : "0"); } catch { /* ohne Speicher: nur diese Sitzung */ }
  };
  const [folders, setFolders] = useState<Folder[]>([]);
  useEffect(() => { if (series !== undefined) api.folders().then(setFolders).catch(() => setFolders([])); }, [series !== undefined, series]);
  const tree = useMemo(() => folderTree(folders), [folders]);
  const [openFolders, setOpenFolders] = useState<Set<string>>(() => { try { return new Set<string>(JSON.parse(localStorage.getItem(FOLDERS_KEY) ?? "[]")); } catch { return new Set<string>(); } });
  const toggleFolder = (id: string) => setOpenFolders((prev) => {
    const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id);
    try { localStorage.setItem(FOLDERS_KEY, JSON.stringify([...next])); } catch { /* ohne Speicher: nur diese Sitzung */ }
    return next;
  });
  const [fullLists, setFullLists] = useState<Set<string>>(() => new Set());
  const sq = query.trim().toLowerCase();
  /** Suche: Serien nach Titel, Ordner nach Name (dann ganzer Inhalt); Ordner mit Treffern sind offen */
  const seriesInfo = useMemo(() => {
    const list = series ?? [];
    const own = (folderId: string | null) => list.filter((sheet) => (sheet.folderId ?? null) === folderId);
    const nameHit = (id: string) => !!sq && tree.ancestors(id).some((f) => f.name.toLowerCase().includes(sq));
    const hit = (sheet: Worksheet) => !sq || sheet.title.toLowerCase().includes(sq) || (!!sheet.folderId && nameHit(sheet.folderId));
    const sheetsIn = (folderId: string | null) => own(folderId).filter(hit);
    const countIn = (id: string): number => sheetsIn(id).length + tree.children(id).reduce((n, c) => n + countIn(c.id), 0);
    const total = sheetsIn(null).length + tree.children(null).reduce((n, c) => n + countIn(c.id), 0);
    return { sheetsIn, countIn, total };
  }, [series, tree, sq]);
  const seriesShownCount = seriesInfo.total;

  const press = usePress();

  /** Ziehen beginnen: Vorschau zu, schwebende Karte mit Titel und „+n“ */
  const dragFor = (drop: CatalogDrop, label: { title: string; sub?: string; badge?: string }) =>
    dragTo && ((at: { pointerId: number; clientX: number; clientY: number }) => { peek.close(); dragTo(drop, at, label); });
  const badgeOf = (pick: CatalogPick) => { const badge = addInfo(pick).badge; return badge.startsWith("+") ? badge : "+"; };
  /** Kopfzeile (Kapitel, Abschnitt, Suchtreffer): ziehbar, Finger erst nach Gedrückthalten */
  const linePress = (pick: CatalogPick) => press({ drag: dragFor({ pick }, { title: pick.label, sub: plural(pick.blockIds.length, "Übung", "Übungen"), badge: badgeOf(pick) }) });

  const addButton = (pick: CatalogPick) => {
    const info = addInfo(pick);
    const label = info.badge.replace(/^\+/, "");
    return (
      <button
        type="button"
        className={"ed-add" + (/^\d+$/.test(label) ? "" : " word")}
        aria-label={info.disabled ? `${info.title}, ${info.disabled}` : info.title}
        title={info.disabled ?? info.title}
        disabled={!!info.disabled}
        onClick={() => onPick(pick)}
      >
        <Plus size={16} strokeWidth={2.6} aria-hidden="true" /><span className="ed-add-n">{label}</span>
      </button>
    );
  };
  const blockPick = (id: string): CatalogPick => ({ kind: "block", blockIds: [id], label: blockTitle(id) });
  /** Marke „2×“ in einem festen Platz rechts – die Zeile wird dadurch nicht höher */
  const usedMark = (count: number, text: string) => (
    <span className="ed-cat-mark" aria-hidden="true">{count > 0 && <span className="ed-cat-n" title={text}><Check size={12} strokeWidth={3.2} />{count}×</span>}</span>
  );

  const blockRow = (id: string, path?: string) => {
    const count = used.get(id) ?? 0;
    const title = blockTitle(id);
    const peeking = peek.state?.blockId === id;
    const pick = blockPick(id);
    const where = path ?? (() => { const found = locateBlock(id); return found ? sectionName(found.section) : undefined; })();
    return (
      <li key={id} className={"ed-cat-block" + (count ? " used" : "") + (peeking ? " peeking" : "")}>
        <button
          type="button"
          className="ed-cat-pick"
          aria-label={`${title}${count ? `, ${usedLabel(count)}` : ""}, antippen zum Hinzufügen`}
          aria-keyshortcuts="V"
          aria-expanded={peeking}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") peek.hover(id, event.currentTarget); }}
          onPointerLeave={(event) => { if (event.pointerType === "mouse") peek.leave(); }}
          onClick={() => onPick(pick)}
          onKeyDown={(event) => {
            // Tastatur: v oder Pfeil rechts = Vorschau (Enter/Leertaste = hinzufügen)
            if (event.key === "v" || event.key === "V" || event.key === "ArrowRight") { event.preventDefault(); peek.toggle(id, event.currentTarget); }
          }}
          {...press({
            drag: dragFor({ pick }, { title, sub: where, badge: badgeOf(pick) }),
            onLongPress: (element) => peek.pin(id, element),
          })}
        >
          <span className="ed-cat-text">
            {path && <span className="ed-cat-path">{path}</span>}
            <span className="ed-cat-title"><RichText text={title} />{locateBlock(id)?.eaOnly && <EaBadge />}<ToolBadge blockId={id} /></span>
          </span>
          {usedMark(count, usedLabel(count))}
        </button>
      </li>
    );
  };

  const sectionRow = (section: Section) => {
    const ids = readySectionIds(section);
    if (!ids.length) return null;
    const isOpen = open.has(section.id);
    const name = sectionName(section);
    return (
      <li key={section.id} className="ed-cat-section">
        <div className="ed-cat-line" {...linePress(ids.length > 1 ? { kind: "section", blockIds: ids, label: name } : blockPick(ids[0]))}>
          <button type="button" className="ed-cat-toggle" aria-expanded={isOpen} onClick={() => toggle(section.id)}>
            {isOpen ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
            <span className="ed-cat-title">{section.number && <span className="ed-cat-secnum">{section.number}</span>}{section.title}{section.level === "eA" && <EaBadge />}</span>
            <span className="ed-cat-count" aria-label={plural(ids.length, "Übung", "Übungen")}>{ids.length}</span>
          </button>
          {addButton(ids.length > 1 ? { kind: "section", blockIds: ids, label: name } : blockPick(ids[0]))}
        </div>
        {isOpen && <ul className="ed-cat-blocks">{ids.map((id) => blockRow(id))}</ul>}
      </li>
    );
  };

  const seriesRow = (sheet: Worksheet) => (
    <li
      key={sheet.id}
      className={"ed-cat-block" + (usedSeries?.has(sheet.id) ? " used" : "")}
      {...press({ drag: dragFor({ sheet }, { title: sheet.title, sub: plural(sheet.items.length, "Aufgabe", "Aufgaben"), badge: "+" }) })}
    >
      <span className="ed-cat-peek static">
        <ListOrdered size={16} aria-hidden="true" className="ed-cat-icon" />
        <span className="ed-cat-title" title={sheet.title}>{sheet.title}</span>
        <span className="ed-cat-path ed-cat-nowrap" title={plural(sheet.items.length, "Aufgabe", "Aufgaben")}>{sheet.items.length}{usedSeries?.has(sheet.id) ? " · im Plan" : ""}</span>
      </span>
      <button type="button" className="ed-add mini" aria-label={`Als Eintrag hinzufügen: „${sheet.title}“`} title="Als Eintrag hinzufügen" onClick={() => onPickSeries?.(sheet)}>
        <Plus size={16} strokeWidth={2.6} aria-hidden="true" />
      </button>
    </li>
  );
  /** Serien eines Ordners (null = ohne Ordner) und darunter die Unterordner */
  const renderContainer = (folderId: string | null): ReactNode => {
    const key = folderId ?? "root";
    const sheets = seriesInfo.sheetsIn(folderId);
    const all = searching || fullLists.has(key);
    const visible = all ? sheets : sheets.slice(0, SERIES_LIMIT);
    const subs = tree.children(folderId).filter((f) => !searching || seriesInfo.countIn(f.id) > 0);
    return (
      <>
        {visible.length > 0 && <ul className="ed-cat-blocks flat dense">{visible.map(seriesRow)}</ul>}
        {!all && sheets.length > SERIES_LIMIT && (
          <button type="button" className="button ghost small ed-cat-more" onClick={() => setFullLists((prev) => new Set(prev).add(key))}>alle {sheets.length} anzeigen</button>
        )}
        {subs.map((folder) => {
          const isOpen = searching || openFolders.has(folder.id);
          const n = seriesInfo.countIn(folder.id);
          return (
            <div key={folder.id} className="ed-cat-folder">
              <button type="button" className="ed-cat-folder-head" aria-expanded={isOpen} onClick={() => { if (!searching) toggleFolder(folder.id); }}>
                {isOpen ? <FolderOpen size={16} aria-hidden="true" className="ed-cat-icon" /> : <FolderIcon size={16} aria-hidden="true" className="ed-cat-icon" />}
                <span className="ed-cat-title">{folder.name}</span>
                <span className="ed-cat-path ed-cat-nowrap">{n}</span>
                {isOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
              </button>
              {isOpen && <div className="ed-cat-folder-body">{renderContainer(folder.id)}</div>}
            </div>
          );
        })}
      </>
    );
  };

  return (
    <div className="ed-cat">
      <h2 className="visually-hidden">Katalog</h2>
      <div className="ed-cat-head">
        <GradePicker grade={grade} onGrade={(value) => { onGrade(value); setOpen(new Set()); }} />
        {fullBook.grade === 12 && <NiveauSeg />}
        <ToolFilter className="ed-cat-tool" />
        <label className="search ed-cat-search">
          <Search size={20} aria-hidden="true" />
          <span className="visually-hidden">Übungen suchen</span>
          <input type="search" value={query} placeholder={`Suchen, z. B. ${profil.beispiele.sucheEins}`} onChange={(event) => setQuery(event.target.value)} />
          {query && <button type="button" className="icon-button small" aria-label="Suche leeren" onClick={() => setQuery("")}><X size={18} /></button>}
        </label>
      </div>
      {series !== undefined && (
        <div className="ed-cat-series">
          <button type="button" className="ed-cat-series-head" aria-expanded={seriesOpen} onClick={toggleSeries}>
            <ChevronRight size={18} aria-hidden="true" className={"fold-chevron" + (seriesOpen ? " open" : "")} />
            <span>Eigene Aufgabenserien</span>
            <span className="fold-count">{searching ? `${seriesShownCount} von ${seriesCount}` : seriesCount}</span>
          </button>
          {seriesOpen && series === null && <p className="muted small-print">Wird geladen …</p>}
          {seriesOpen && series?.length === 0 && <p className="muted small-print">Noch keine. Aufgabenserien legst du im Reiter „Aufgabenserien“ an.</p>}
          {seriesOpen && <div className="ed-cat-folder-body">{renderContainer(null)}</div>}
          {seriesOpen && searching && seriesShownCount === 0 && seriesCount > 0 && <p className="muted small-print">Keine Serie gefunden.</p>}
        </div>
      )}

      {onPickKurs && (
        <PlanKursKatalog grade={grade} query={query} used={usedKurse} onPick={onPickKurs}
          ziehen={(pick) => press({ drag: dragFor({ kurs: pick }, { title: pick.text, sub: kursMeta(pick), badge: "+" }) })} />
      )}

      {result ? (
        <div className="ed-cat-results">
          {result.chapters.map((chapter) => {
            const ids = readyChapterIds(chapter);
            return (
              <div key={chapter.id} className="ed-cat-hit" {...linePress({ kind: "chapter", blockIds: ids, label: chapterLabel(chapter) })}>
                <span className="ed-cat-text"><span className="ed-cat-kicker">Ganzes Kapitel</span><span className="ed-cat-title">{chapterLabel(chapter)}</span><span className="ed-cat-path">{plural(ids.length, "Übung", "Übungen")}</span></span>
                {addButton({ kind: "chapter", blockIds: ids, label: chapterLabel(chapter) })}
              </div>
            );
          })}
          {result.sections.map(({ section }) => {
            const ids = readySectionIds(section);
            const pick: CatalogPick = ids.length > 1 ? { kind: "section", blockIds: ids, label: sectionName(section) } : blockPick(ids[0]);
            return (
              <div key={section.id} className="ed-cat-hit" {...linePress(pick)}>
                <span className="ed-cat-text"><span className="ed-cat-kicker">Ganzer Abschnitt</span><span className="ed-cat-title">{sectionName(section)}</span><span className="ed-cat-path">{plural(ids.length, "Übung", "Übungen")}</span></span>
                {addButton(pick)}
              </div>
            );
          })}
          {result.blockIds.length === 0 && result.chapters.length === 0 && <><p className="muted ed-cat-empty">Nichts gefunden.</p><OtherGrades query={query} grade={grade} onGrade={(value) => { onGrade(value); setOpen(new Set()); }} /></>}
          <ul className="ed-cat-blocks flat">
            {result.blockIds.slice(0, 80).map((id) => {
              const where = locateBlock(id);
              return blockRow(id, where ? `Kap. ${where.chapter.number} · ${sectionName(where.section)}` : undefined);
            })}
          </ul>
        </div>
      ) : (
        <ul className="ed-cat-tree">
          {book.chapters.length === 0 && tool === "all" && <li className="muted small-print">Noch keine Übungen.</li>}
          {book.chapters.length === 0 && tool !== "all" && <li className="muted small-print">Keine Übung dieser Klasse mit diesem Hilfsmittel. Filter „Hilfsmittel“ auf „alle“ stellen.</li>}
          {book.chapters.map((chapter) => {
            const ids = readyChapterIds(chapter);
            if (!ids.length) return null;
            const isOpen = open.has(chapter.id);
            return (
              <li key={chapter.id} className={"ed-cat-chapter" + (isOpen ? " open" : "")}>
                <div className="ed-cat-line" {...linePress({ kind: "chapter", blockIds: ids, label: chapterLabel(chapter) })}>
                  <button type="button" className="ed-cat-toggle" aria-expanded={isOpen} onClick={() => toggle(chapter.id)}>
                    <span className="ed-cat-num" aria-hidden="true">{chapter.number}</span>
                    <span className="ed-cat-text">
                      <span className="ed-cat-title">{chapter.title}{chapter.level === "eA" && <EaBadge />}{eaPart(chapter) && <EaBadge part />}</span>
                      <span className="ed-cat-path">Kapitel {chapter.number} · {plural(ids.length, "Übung", "Übungen")}</span>
                    </span>
                    {isOpen ? <ChevronDown size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}
                  </button>
                  {addButton({ kind: "chapter", blockIds: ids, label: chapterLabel(chapter) })}
                </div>
                {isOpen && <ul className="ed-cat-sections">{chapter.sections.map(sectionRow)}</ul>}
              </li>
            );
          })}
        </ul>
      )}

      {peek.state && (
        <PeekCard
          key={peek.state.blockId}
          blockId={peek.state.blockId}
          anchor={peek.state.anchor}
          pinned={peek.state.pinned}
          count={used.get(peek.state.blockId) ?? 0}
          usedLabel={usedLabel}
          info={addInfo(blockPick(peek.state.blockId))}
          onAdd={() => onPick(blockPick(peek.state!.blockId))}
          onEnter={peek.enterCard}
          onLeave={peek.leave}
          onClose={peek.close}
          onTry={(task) => { peek.close(); setTrying(task); }}
        />
      )}
      {trying && <TryoutDialog task={trying} onClose={() => setTrying(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Vorschau einer Übung (Maus: beim Überfahren; Finger/Stift: gedrückt halten, bleibt offen bis „Schließen“ oder daneben
// tippen; Tastatur: v bzw. Pfeil rechts)

interface PeekState { blockId: string; anchor: HTMLElement; pinned: boolean }

function usePeek() {
  const [state, setState] = useState<PeekState | null>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const clear = () => { window.clearTimeout(openTimer.current); window.clearTimeout(closeTimer.current); };
  useEffect(() => clear, []);
  return {
    state,
    hover(blockId: string, anchor: HTMLElement) {
      clear();
      if (state?.pinned || document.body.classList.contains("drag-active")) return;
      openTimer.current = window.setTimeout(() => setState({ blockId, anchor, pinned: false }), state ? 60 : HOVER_OPEN_MS);
    },
    leave() {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(() => setState((current) => (current?.pinned ? current : null)), HOVER_CLOSE_MS);
    },
    enterCard() { window.clearTimeout(closeTimer.current); },
    toggle(blockId: string, anchor: HTMLElement) {
      clear();
      setState((current) => (current?.blockId === blockId && current.pinned ? null : { blockId, anchor, pinned: true }));
    },
    /** Finger gedrückt gehalten: Vorschau offen lassen, bis „Schließen“ oder daneben tippen */
    pin(blockId: string, anchor: HTMLElement) { clear(); setState({ blockId, anchor, pinned: true }); },
    close() { clear(); setState(null); },
  };
}

function PeekCard({ blockId, anchor, pinned, count, usedLabel, info, onAdd, onEnter, onLeave, onClose, onTry }: {
  blockId: string;
  anchor: HTMLElement;
  pinned: boolean;
  count: number;
  usedLabel: (count: number) => string;
  info: AddInfo;
  onAdd: () => void;
  onEnter: () => void;
  onLeave: () => void;
  onClose: () => void;
  onTry: (task: Task) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const task = useMemo(() => exampleTask(blockId), [blockId]);
  const [pos, setPos] = useState<{ left: number; top: number; sheet: boolean } | null>(null);
  const where = locateBlock(blockId);

  // neben die Katalog-Spalte (breit) bzw. als Blatt unten (schmal)
  useEffect(() => {
    const place = () => {
      const sheet = window.innerWidth < 1000;
      if (sheet) { setPos({ left: 0, top: 0, sheet: true }); return; }
      const column = anchor.closest(".ed-left")?.getBoundingClientRect() ?? anchor.getBoundingClientRect();
      const box = anchor.getBoundingClientRect();
      const height = ref.current?.offsetHeight ?? 360;
      const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ed-head")) || 0;
      const top = Math.max(head + 8, Math.min(box.top - 24, window.innerHeight - height - 12));
      setPos({ left: Math.min(column.right + 10, window.innerWidth - 440), top, sheet: false });
    };
    place();
    const observer = new ResizeObserver(place);
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [anchor]);

  // Schließen: Esc; Tippen/Klicken daneben (Maus: nicht auf eine Übungszeile); Scrollen im Katalog (breit)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element;
      // Maus: Klick auf eine Übungszeile nimmt sie dazu, die Vorschau bleibt; Finger: Tippen daneben schließt
      if (ref.current?.contains(target) || (event.pointerType === "mouse" && target.closest?.(".ed-cat-pick"))) return;
      onClose();
    };
    const onScroll = (event: Event) => {
      if (window.innerWidth < 1000 || (event.target instanceof Node && ref.current?.contains(event.target))) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [onClose]);

  // an <body> hängen: in der scrollenden Katalog-Spalte schneidet Safari feste Positionen ab
  return createPortal(
    <div
      ref={ref}
      className={"ed-peek" + (pos?.sheet ? " sheet" : "") + (pinned ? " pinned" : "")}
      style={pos && !pos.sheet ? { left: pos.left, top: pos.top } : pos ? undefined : { visibility: "hidden" }}
      role="dialog"
      aria-label={`Vorschau: ${blockTitle(blockId)}`}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") onEnter(); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") onLeave(); }}
    >
      <div className="ed-peek-head">
        <span className="ed-cat-text">
          {where && <span className="ed-cat-path">Kap. {where.chapter.number} · {sectionName(where.section)}</span>}
          <strong className="ed-peek-title"><RichText text={blockTitle(blockId)} /><ToolBadge blockId={blockId} /></strong>
        </span>
        <button type="button" className="icon-button" aria-label="Vorschau schließen" onClick={onClose}><X size={20} /></button>
      </div>
      <div className="snip-slot">
        {task ? <TaskSnippet task={task} mini tall /> : <div className="snip-wait tall" aria-hidden="true">Noch keine Aufgaben.</div>}
      </div>
      <div className="ed-peek-foot">
        <span className="muted small-print">{count > 0 ? usedLabel(count) : "Beispiel, Stufe mittel"}</span>
        {task && <TryButton title={blockTitle(blockId)} onClick={() => onTry(task)} className="ed-peek-try" />}
        <button type="button" className="button primary small" title={info.title} onClick={onAdd}>
          <Plus size={18} aria-hidden="true" /> {info.short}
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** Jahrgang, in dem die erste Übung steht (sonst 5) */
export function gradeOf(blockIds: readonly string[], fallback = 5): number {
  for (const id of blockIds) {
    const grade = locateBlock(id)?.book.grade;
    if (grade) return grade;
  }
  return fallback;
}
