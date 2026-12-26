// Übungsplan aus Sicht der Kinder (freigegeben, öffentlich oder als Hausaufgabe): Überschriften und Hinweise wie
// gegliedert, je Eintrag eine große Zeile mit Titel, Stand als Punkte und rechts der Wahl („Wie viele? 3 · 5 · 10“),
// „6 Aufgaben · Los“ bzw. „mind. 6“ – nach dem Üben „6 geschafft · Nochmal“. Dazu das Üben eines Eintrags: Stufe wählen
// (wenn das Kind wählt, Startstufe vorausgewählt), gemischte Runde über mehrere Übungen, Ende mit Speichern.
import type { MixPart } from "@schule/kern/src/shared/mixParts";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronRight, CircleCheck, FlaskConical, Info, Layers } from "lucide-react";
import { kursMeta } from "@schule/kern/src/ui/editor/planModel";
import { merkePlanWeg } from "@schule/kurse/src/ui/planWeg";
import { getBlockDef, isReady, LEVEL_LABELS, type Level } from "../content";
import {
  CHILD_COUNTS, entryRules, type BlockProgress, type EntryRules, type PracticeSheet, type SheetItem, type SheetSection, type TaskLog, type User,
} from "../shared/api-types";
import { blockLevels, blockTitle } from "./Book";
import { aufgaben } from "@schule/kern/src/ui/common";
import { PracticeRound, PracticeSession, readRecent, RoundEnd, roundPause, roundSummary, SavedRoundEnd, writeRecent, type RoundRecord } from "@schule/kern/src/ui/player/Player";
import { MixSession as MixSession, type MixSnapshot } from "@schule/kern/src/ui/player/MixSession";
import { PauseGate, pauseSource, ResumeButton, type PausedRound, type PausedSummary, type Pauser } from "@schule/kern/src/ui/player/pause";
import { KidEaTag } from "@schule/kern/src/ui/niveau";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { WorkshopLoading } from "@schule/luecken/src/ui/WorkshopLoading";
import { useWorkshopHold, useWorkshopPending } from "@schule/luecken/src/ui/workshopLoader";
import { leaveTo, leaveToPlan } from "@schule/kern/src/ui/returnTo";
import { Meter, Pop } from "@schule/kern/src/ui/layout";
import { apiRequest } from "../api";
import { CountSeg, LevelDots, LevelSeg, sureTop } from "@schule/kern/src/ui/kid";
import { DEFAULT_START_COUNT, suggestedLevel } from "@schule/kern/src/ui/starts";
import { TeacherText } from "./content/TeacherText";
import { profil } from "@schule/kern/src/shared/profil";
import { ChallengeMark } from "@schule/kern/src/ui/challenge/ChallengeMark";

// ---------------------------------------------------------------------------
// Stand und Zustand je Eintrag

/** Stand eines Kindes als Punkte (gemeisterte Stufen grün) – ohne Wort */
export function StandDots({ progress, levels, withText = true }: { progress: BlockProgress | undefined; levels: Level[]; /** „Sicher bis …“ ausschreiben (nicht bei offenem Eintrag: neben „Los“ las es sich wie erledigt) */ withText?: boolean }) {
  if (!progress || progress.attempts === 0) return null;
  return <LevelDots mastered={sureTop(progress)} levels={levels} text={withText && sureTop(progress) >= 1} />;
}

/** Zustand eines Eintrags: geschaffte Aufgaben (null = noch nicht geübt) und ob er erledigt ist */
export interface EntryState {
  solved: number | null;
  done: boolean;
}

/** Aktion eines Eintrags: Adresse je Anzahl und Stufe (Stufe gewählt → die Runde startet sofort) */
export type EntryHref = (count: number, level?: Level | null) => string;

/** Stufen-Chip in einer Zeile („mittel ▾“); fest vorgegeben: nur das Wort */
function LevelChip({ value, levels, locked, onChange }: { value: Level; levels: Level[]; locked: boolean; onChange: (level: Level) => void }) {
  if (locked) return <span className="pe-level fixed">Stufe {LEVEL_LABELS[value]}</span>;
  return (
    <Pop label="Stufe wählen" className="pe-level" button={<>{LEVEL_LABELS[value]} <ChevronDown size={15} aria-hidden="true" /></>}>
      {(close) => <LevelSeg levels={levels} value={value} onChange={(level) => { onChange(level); close(); }} />}
    </Pop>
  );
}

/**
 * „8 Aufgaben gemacht“: bei fester Anzahl nur die Runde (der Zähler läuft über alle Runden), sonst nur „Runde gemacht“. Der
 * Haken sagt nur, dass die Runde gemacht ist – ob die Übung sicher sitzt, zeigen die Punkte (Lernstand-Regel).
 */
function doneText(rules: EntryRules, state: EntryState): string {
  if (rules.raetsel) return "Rätsel gemacht";
  if (!state.solved) return "Runde gemacht";
  if (rules.countBy === "min") return `${state.solved} Aufgaben gemacht`;
  return rules.countBy === "child" ? "Runde gemacht" : `${aufgaben(Math.min(state.solved, rules.count))} gemacht`;
}

function EntryActions({ rules, state, go, fixedCount, next, level, paused }: { rules: EntryRules; state: EntryState; go: EntryHref; fixedCount?: number; next: boolean; level: Level | null; paused?: PausedSummary }) {
  const [again, setAgain] = useState(false);
  const [count, setCount] = useState<number>(DEFAULT_START_COUNT);
  // pausierte Runde: an derselben Stelle weiter (statt einer neuen Runde)
  if (paused) return <span className="pe-act"><ResumeButton paused={paused} className={"button pe-go " + (next ? "primary" : "secondary")} short /></span>;
  const Los = ({ n, label = "Üben" }: { n: number; label?: string }) => (
    <a className={"button pe-go " + (next ? "primary" : "secondary")} href={go(n, level)}>{label} <ChevronRight size={18} aria-hidden="true" /></a>
  );
  if (fixedCount !== undefined) {
    return state.done
      ? <span className="pe-act"><span className="pe-done"><CircleCheck size={18} aria-hidden="true" /> Runde gemacht</span><a className="link-button" href={go(fixedCount, level)}>Nochmal ›</a></span>
      : <span className="pe-act"><span className="pe-count">{aufgaben(fixedCount)}</span><Los n={fixedCount} /></span>;
  }
  if (state.done && !again) {
    return (
      <span className="pe-act">
        <span className="pe-done"><CircleCheck size={18} aria-hidden="true" /> {doneText(rules, state)}</span>
        {rules.countBy === "child"
          ? <button type="button" className="link-button" onClick={() => setAgain(true)}>Nochmal ›</button>
          : <a className="link-button" href={go(rules.count, level)}>Nochmal ›</a>}
      </span>
    );
  }
  if (rules.countBy === "child") {
    return (
      <span className="pe-act">
        <span className="pe-count">Anzahl</span>
        <CountSeg counts={CHILD_COUNTS} value={count} onChange={setCount} />
        <Los n={count} />
      </span>
    );
  }
  if (rules.countBy === "min") {
    const solved = state.solved ?? 0;
    return solved > 0 && !state.done
      ? <span className="pe-act"><span className="pe-count">{solved} von {rules.count} Aufgaben gemacht</span><Los n={Math.max(3, rules.count - solved)} /></span>
      : <span className="pe-act"><span className="pe-count">{aufgaben(rules.count)}</span><Los n={rules.count} /></span>;
  }
  return <span className="pe-act"><span className="pe-count">{rules.raetsel ? "Ein Rätsel" : aufgaben(rules.count)}</span><Los n={rules.count} label={rules.raetsel ? "Knobeln" : undefined} /></span>;
}

/** gleicher Text bis auf Groß-/Kleinschreibung und Leerzeichen */
const sameTitle = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");

/** Eintragstext; ältere Pläne (ohne Vorgabe) bestehen aus „Ich kann …“-Sätzen – dort mit Vorsatz, außer der Text ist der Übungstitel */
function ItemText({ item, blockId, canSentences }: { item: SheetItem; blockId: string | null; canSentences: boolean }) {
  if (!canSentences || item.mix || (blockId && sameTitle(item.text, blockTitle(blockId)))) return <TeacherText text={item.text} />;
  return <><span className="sheet-can-prefix">Ich kann </span><TeacherText text={item.text} /></>;
}

/**
 * Überschriften, Hinweise und Einträge eines Plans; Zustand und Adressen liefert der Aufrufer je Eintrag. Die nächste
 * offene Zeile ist hervorgehoben („Als Nächstes“) und hat den einzigen gefüllten Knopf; jede Zeile startet die Runde direkt
 * mit der vorgeschlagenen Stufe (Chip „mittel ▾“ in der Zeile).
 */
export function PlanEntries({ sheet, sections, progress, stateOf, hrefOf, rulesFor, hideSingleHeading, pausedOf, showSure = false }: {
  sheet: Pick<PracticeSheet, "rules">;
  sections: SheetSection[];
  progress: readonly BlockProgress[] | null;
  /** Regeln je Eintrag, falls nicht aus dem Plan (Hausaufgabe: aus dem Teil) */
  rulesFor?: (s: number, i: number, item: SheetItem, blockId: string | null) => EntryRules | null;
  /** s, i, blockId (bei Einträgen mit mehreren, nicht gemischten Übungen je Übung) */
  stateOf: (s: number, i: number, item: SheetItem, blockId: string | null) => EntryState | null;
  hrefOf: (s: number, i: number, item: SheetItem, blockId: string | null) => EntryHref | null;
  /** eine einzige Überschrift = Titel: nicht doppelt zeigen */
  hideSingleHeading?: string;
  /** pausierte Runde der Zeile („Weiter bei 4 von 6“) */
  pausedOf?: (s: number, i: number, item: SheetItem, blockId: string | null) => PausedSummary | undefined;
  /**
   * Trainingsplan (freiwillig): oben „Schon sicher: 3 von 7 Übungen“, Zeilen mit lauter sicheren Übungen abgeschwächt,
   * „Als Nächstes“ zuerst bei einer noch nicht sicheren Übung. Nicht bei Hausaufgaben – die sind ohnehin zu machen.
   */
  showSure?: boolean;
}) {
  const [chosen, setChosen] = useState<Record<string, Level>>({});
  const pendingBlocks = useWorkshopPending();
  // Eintrag ohne verfügbare Übung (vom Server als Platzhalter markiert oder hier erkannt, z. B. Hausaufgabe): bleibt als ausgegraute Zeile
  const goneItem = (item: SheetItem) => !!item.unavailable || (!item.kurs && !pendingBlocks && !item.worksheetId && item.kind !== "note" && item.blockIds.length > 0 && !item.blockIds.some(isReady));
  // Übung sicher (Lernstand-Regel, vom Server); Zeile sicher, wenn alle ihre Übungen sicher sind
  const sureBlock = (blockId: string) => !!progress?.find((entry) => entry.blockId === blockId)?.sure;
  const rowSure = (ids: readonly string[]) => showSure && ids.length > 0 && ids.every(sureBlock);
  // die erste offene Zeile (in Lesereihenfolge) ist „Als Nächstes“ – im Trainingsplan zuerst eine noch nicht sichere
  let nextKey: string | null = null;
  let nextSureKey: string | null = null;
  for (const [s, section] of sections.entries()) for (const [i, item] of section.items.entries()) {
    if (nextKey || item.kind === "note" || goneItem(item)) continue;
    if (item.kurs) { const state = stateOf(s, i, item, null); if (state && !state.done) nextKey = `${s}-${i}-`; continue; }
    if (item.worksheetId) { const state = stateOf(s, i, item, null); if (state && !state.done && hrefOf(s, i, item, null)) nextKey = `${s}-${i}-`; continue; }
    const ids = item.blockIds.filter(isReady);
    const rows: (string | null)[] = item.mix || ids.length <= 1 ? [null] : ids;
    for (const blockId of rows) {
      const state = ids.length ? stateOf(s, i, item, blockId) : null;
      if (nextKey || !state || state.done || !hrefOf(s, i, item, blockId)) continue;
      const key = `${s}-${i}-${blockId ?? ""}`;
      if (rowSure(blockId ? [blockId] : ids)) nextSureKey ??= key;
      else nextKey = key;
    }
  }
  nextKey ??= nextSureKey;
  // Übersicht oben: verschiedene Übungen des Plans, davon sicher
  const planBlocks = [...new Set(sections.flatMap((section) => section.items.filter((item) => item.kind !== "note" && !item.worksheetId && !item.kurs && !goneItem(item)).flatMap((item) => item.blockIds.filter(isReady))))];
  const sureCount = showSure ? planBlocks.filter(sureBlock).length : 0;
  /** Abschnitt, dessen Karten alle fehlen (z. B. zurückgezogene Übungen), zeigt auch seine Überschrift nicht */
  const emptySection = (s: number, section: SheetSection) => {
    if (!section.items.some((item) => item.kind !== "note")) return false;
    // zurückgezogener Eintrag (Platzhalter): bleibt als ausgegraute Zeile stehen, die Überschrift also auch
    if (section.items.some(goneItem)) return false;
    const cards = section.items.filter((item) => item.kind !== "note" && !goneItem(item));
    return !cards.some((item) => {
      const index = section.items.indexOf(item);
      if (item.kurs) return true;
      if (item.worksheetId) return !!stateOf(s, index, item, null) && !!hrefOf(s, index, item, null);
      const ids = item.blockIds.filter(isReady);
      const rows: (string | null)[] = item.mix || ids.length === 1 ? [null] : ids;
      return ids.length > 0 && rows.some((blockId) => !!stateOf(s, index, item, blockId) && !!hrefOf(s, index, item, blockId));
    });
  };
  return (
    <>
      {sureCount > 0 && planBlocks.length > 1 && (
        <p className="pe-sure-summary">
          <span className="pe-sure-mark"><Check size={14} strokeWidth={3} aria-hidden="true" /></span>
          <span>
            <b>Schon sicher: {sureCount} von {planBlocks.length} Übungen.</b>
            {sureCount < planBlocks.length ? " Die anderen bringen dir jetzt am meisten." : " Prima, eine Runde zum Auffrischen reicht."}
          </span>
        </p>
      )}
      {sections.map((section, s) => emptySection(s, section) ? null : (
        <section key={s} className="sheet-section pe-section" aria-label={section.title || undefined}>
          {section.title && <h2 className={sections.length === 1 && section.title === hideSingleHeading ? "visually-hidden" : undefined}><TeacherText text={section.title} /></h2>}
          <ul className="pe-list">
            {section.items.map((item, i) => {
              if (item.kind === "note") return <li key={i} className="pe-note"><Info size={18} aria-hidden="true" /> <span><TeacherText text={item.text} /></span></li>;
              if (goneItem(item)) {
                // Eintrag ohne verfügbare Übung (zurückgezogen): bleibt an seiner Stelle, ausgegraut und ohne Knopf
                return (
                  <li key={i} className="pe-row pe-unavailable" aria-disabled="true">
                    <span className="pe-text">
                      <span className="pe-title">Gerade nicht verfügbar</span>
                      <span className="pe-meta">Dieser Eintrag lässt sich gerade nicht üben.</span>
                    </span>
                  </li>
                );
              }
              if (item.kurs) return <KursRow key={i} item={item} state={stateOf(s, i, item, null)} next={nextKey === `${s}-${i}-`} />;
              const rules = rulesFor?.(s, i, item, null) ?? entryRules(sheet, item);
              if (item.worksheetId) {
                const state = stateOf(s, i, item, null);
                const go = hrefOf(s, i, item, null);
                if (!state || !go) return null;
                const isNext = nextKey === `${s}-${i}-`;
                return (
                  <li key={i} className={"pe-row" + (state.done ? " done" : "") + (isNext ? " next" : "")}>
                    <span className="pe-text">
                      {isNext && <span className="pe-next">Als Nächstes</span>}
                      <span className="pe-title"><Layers size={18} aria-hidden="true" className="pe-icon" /> {item.worksheetTitle ?? item.text}{!!item.worksheetBlocks?.length && <ChallengeMark blockId={item.worksheetBlocks} />}</span>
                      <span className="pe-meta">Aufgabenserie{item.note ? <> · <TeacherText text={item.note} /></> : ""}</span>
                    </span>
                    <EntryActions rules={rules} state={state} go={go} fixedCount={item.worksheetCount ?? 0} next={isNext} level={null} paused={pausedOf?.(s, i, item, null)} />
                  </li>
                );
              }
              const ids = item.blockIds.filter(isReady);
              if (!ids.length) return null;
              // gemischt bzw. genau eine Übung: EINE Zeile; sonst (ältere Pläne) je Übung eine Zeile unter dem Eintrag
              const rows: (string | null)[] = item.mix || ids.length === 1 ? [null] : ids;
              return (
                <li key={i} className={rows.length > 1 ? "pe-group" : "pe-item"}>
                  {rows.length > 1 && <p className="pe-group-title"><ItemText item={item} blockId={null} canSentences={!sheet.rules} />{item.note && <span className="pe-meta"> · <TeacherText text={item.note} /></span>}</p>}
                  <ul className="pe-sub">
                    {rows.map((blockId) => {
                      const state = stateOf(s, i, item, blockId);
                      const go = hrefOf(s, i, item, blockId);
                      if (!state || !go) return null;
                      const single = blockId ?? (ids.length === 1 ? ids[0] : null);
                      const rowRules = (blockId && rulesFor?.(s, i, item, blockId)) || rules;
                      const key = `${s}-${i}-${blockId ?? ""}`;
                      const suggested = suggestedLevel(single, rowRules.startLevel, rowRules.levelBy, progress);
                      const level = chosen[key] ?? suggested;
                      const levels: Level[] = single ? blockLevels(single) : [1, 2, 3];
                      const isNext = nextKey === key;
                      const title = blockId ? blockTitle(blockId) : <ItemText item={item} blockId={single} canSentences={!sheet.rules} />;
                      const own = single ? progress?.find((entry) => entry.blockId === single) : undefined;
                      const sure = rowSure(blockId ? [blockId] : ids);
                      return (
                        <li key={blockId ?? "e"} className={"pe-row" + (state.done ? " done" : "") + (isNext ? " next" : "") + (sure && !isNext ? " sure" : "")}>
                          <span className="pe-text">
                            {isNext && <span className="pe-next">Als Nächstes</span>}
                            <span className="pe-title">{title}<KidEaTag blockId={single} />{single && <ToolBadge blockId={single} />}<ChallengeMark blockId={single ?? ids} unit="Übungen" /></span>
                            <span className="pe-meta">
                              {/* gemischter Eintrag: kein Stand der einzelnen Übung daneben – er zählt als eigener Eintrag („Sicher bis …“ neben „Üben“ verwirrte) */}
                              {single && !item.mix && <StandDots progress={own} levels={levels} withText={state.done} />}
                              {sure && <span className="pe-sure"><Check size={13} strokeWidth={3} aria-hidden="true" /> {item.mix && ids.length > 1 ? "alle sicher" : "sicher"}</span>}
                              {item.mix && ids.length > 1 && <span>gemischt</span>}
                              {/* gemischter Eintrag, von dem nur noch eine Übung übrig ist: sagen, womit geübt wird (zählt als eigener Eintrag) */}
                              {item.mix && ids.length === 1 && (item.keyBlockIds ?? item.blockIds).length > 1 && <span>gemischt (gerade nur mit {blockTitle(ids[0])})</span>}
                              {rows.length === 1 && item.note && <span><TeacherText text={item.note} /></span>}
                              {/* auch bei erledigtem Eintrag: „Nochmal“ startet mit der hier gewählten Stufe (sonst immer die Startstufe) */}
                              {!pausedOf?.(s, i, item, blockId) && <LevelChip value={level} levels={levels} locked={rowRules.levelBy === "fixed"} onChange={(value) => setChosen((map) => ({ ...map, [key]: value }))} />}
                            </span>
                          </span>
                          <EntryActions rules={rowRules} state={state} go={go} next={isNext} level={level} paused={pausedOf?.(s, i, item, blockId)} />
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

/** Kurs, Kapitel oder Level im Plan: öffnet die Kursseite; ohne Stand (Hausaufgabe) nur ein freiwilliger Link */
function KursRow({ item, state, next }: { item: SheetItem; state: EntryState | null; next: boolean }) {
  const info = item.kursInfo;
  if (!info) return null;
  const geschafft = state?.solved ?? 0;
  const gesamt = info.levelIds.length;
  const oeffnen = { href: info.adresse, onClick: () => merkePlanWeg(info.kursId) };
  return (
    <li className={"pe-row" + (state?.done ? " done" : "") + (next ? " next" : "")}>
      <span className="pe-text">
        {next && <span className="pe-next">Als Nächstes</span>}
        <span className="pe-title"><FlaskConical size={18} aria-hidden="true" className="pe-icon" /> <TeacherText text={item.text} /></span>
        <span className="pe-meta">{kursMeta(item)}{info.nurAngemeldet ? " · mit Anmeldung" : !state && " · freiwillig"}{item.note ? <> · <TeacherText text={item.note} /></> : ""}</span>
      </span>
      <span className="pe-act">
        {state?.done
          ? <><span className="pe-done"><CircleCheck size={18} aria-hidden="true" /> Geschafft</span><a className="link-button" {...oeffnen}>Nochmal ›</a></>
          : <>
            {geschafft > 0 && <span className="pe-count">{geschafft} von {gesamt} Level geschafft</span>}
            <a className={"button pe-go " + (next ? "primary" : "secondary")} {...oeffnen}>{geschafft > 0 ? "Weiter" : "Los"} <ChevronRight size={18} aria-hidden="true" /></a>
          </>}
      </span>
    </li>
  );
}

/** „1 von 4 erledigt“ mit Balken */
export function PlanProgress({ done, total, gone = 0, children }: { done: number; total: number; /** Einträge, die gerade nicht verfügbar sind (zählen nicht mit) */ gone?: number; children?: ReactNode }) {
  return (
    <div className="group-progress">
      {children}
      <Meter value={done} total={total} />
      <span>{done} von {total} erledigt{gone > 0 ? ` · ${gone} ${gone === 1 ? "Eintrag" : "Einträge"} gerade nicht verfügbar` : ""}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Geschaffte Einträge öffentlicher Pläne: ohne Anmeldung nur auf diesem Gerät gemerkt; angemeldete Kinder auf dem Server
// (/api/plan-done, geräteübergreifend – der Stand vom Gerät wird beim ersten Laden übernommen). Für die Klasse
// freigegebene Pläne liefert der Server den Stand ohnehin (PracticeSheet.entryProgress, aus den gespeicherten Runden).

const doneKey = (planKey: string) => `${profil.storage.dot}.plan.${planKey}.geschafft`;

export function readDoneEntries(planKey: string): Record<string, number> {
  try {
    const parsed = JSON.parse(localStorage.getItem(doneKey(planKey)) ?? "{}") as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, number> : {};
  } catch {
    return {};
  }
}

export function rememberDoneEntry(planKey: string, key: string, tasks: number) {
  try {
    const all = readDoneEntries(planKey);
    all[key] = (all[key] ?? 0) + tasks;
    localStorage.setItem(doneKey(planKey), JSON.stringify(all));
  } catch { /* dann eben nicht gemerkt */ }
}

const doneUrl = (planKey: string) => "/api/plan-done/" + encodeURIComponent(planKey);

/** Runde eines Eintrags fertig: angemeldete Kinder auf dem Server (ohne Verbindung erst auf dem Gerät), sonst Gerät */
export function rememberDone(planKey: string, key: string, tasks: number, user: Pick<User, "role"> | null | undefined) {
  if (user?.role !== "student") { rememberDoneEntry(planKey, key, tasks); return; }
  apiRequest("POST", doneUrl(planKey), { entryKey: key, tasks }).catch(() => rememberDoneEntry(planKey, key, tasks));
}

/** Geschaffte Einträge (Aufgaben je Zeile): angemeldete Kinder vom Server, Stand vom Gerät dabei einmal übernehmen */
export function useDoneEntries(planKey: string, user: Pick<User, "role"> | null | undefined): Record<string, number> {
  const student = user?.role === "student";
  const [done, setDone] = useState<Record<string, number>>(() => readDoneEntries(planKey));
  useEffect(() => {
    if (!student) return;
    let cancelled = false;
    const local = readDoneEntries(planKey);
    const request = Object.keys(local).length
      ? apiRequest<Record<string, number>>("POST", doneUrl(planKey) + "/import", { entries: local }).then((server) => {
          try { localStorage.removeItem(doneKey(planKey)); } catch { /* bleibt dann eben */ }
          return server;
        })
      : apiRequest<Record<string, number>>("GET", doneUrl(planKey));
    request.then((server) => { if (!cancelled) setDone(server); }).catch(() => { /* ohne Verbindung: Stand vom Gerät */ });
    return () => { cancelled = true; };
  }, [planKey, student]);
  return done;
}

// ---------------------------------------------------------------------------
// Einen Eintrag üben

/** Stufe wählen vor einer gemischten Runde (Wortknöpfe wie bei der Stufenwahl einer Übung) */
function MixStart({ title, place, note, count, value, onChange, onStart, backHref }: {
  title: string; place?: string; note?: string; count: number; value: Level; onChange: (level: Level) => void; onStart: () => void; backHref: string;
}) {
  return (
    <main className="page narrow level-start">
      <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>
      {place && <p className="assignment-place">{place}</p>}
      <h1 className="block-title">{title}</h1>
      {note && <p className="assignment-note">„<TeacherText text={note} />“</p>}
      <fieldset className="level-choice">
        <legend className="level-choice-label">Wie schwer?</legend>
        <div className="level-options" role="radiogroup" aria-label="Stufe">
          {([1, 2, 3] as Level[]).map((level) => (
            <button key={level} type="button" role="radio" aria-checked={value === level} className={"level-option l" + level + (value === level ? " selected" : "")} onClick={() => onChange(level)}>
              <span className="level-option-head"><span className="level-option-name">{LEVEL_LABELS[level]}</span></span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="start-row">
        <span className="muted">{aufgaben(count)} gemischt</span>
        <button type="button" className="button primary big practice-button" onClick={onStart}>Üben <ChevronRight size={22} aria-hidden="true" /></button>
      </div>
    </main>
  );
}

/** Gemischte Runde über mehrere Übungen (user = null: öffentlich, nichts wird gesendet); Kinder: pausierbar */
export function MixPractice(props: Omit<Parameters<typeof MixPracticeBody>[0], "resume" | "pauser">) {
  const source = props.user ? pauseSource({ assignmentId: props.assignmentId, sheetId: props.sheetId, entryKey: props.entryKey, mix: true }) : null;
  return (
    <PauseGate<MixSnapshot>
      user={props.user}
      source={source}
      kind="mix"
      title={props.title}
      place={props.place}
      backHref={props.exitHref}
      valid={(state) => state.session.order.length > 0 && state.session.order.every((id) => !!getBlockDef(id))}
    >
      {(paused, pauser) => <MixPracticeBody {...props} resume={paused} pauser={pauser} />}
    </PauseGate>
  );
}

function MixPracticeBody({ user, blockIds, parts, title, place, note, count, levelBy, startLevel, autoStart = false, assignmentId, sheetId, entryKey, exitHref, onSaved, onRoundDone, examples = true, context, resume, pauser }: {
  /** eigene Stufe und Anzahl je Übung („Runde für heute“); Summe = count */
  parts?: readonly MixPart[];
  /** Wort vor „Aufgabe 1 von 8“ im Kopf; fehlt = „Hausaufgabe“ bzw. „Übungsplan“ */
  context?: string;
  resume: PausedRound<MixSnapshot> | null;
  pauser: Pauser | null;
  user: User | null;
  blockIds: string[];
  title: string;
  place?: string;
  note?: string;
  count: number;
  levelBy: EntryRules["levelBy"];
  startLevel: Level;
  /** Stufe schon gewählt (Karte/Zeile) → gleich los */
  autoStart?: boolean;
  assignmentId?: string | null;
  sheetId?: string | null;
  /** Zeile des freigegebenen Plans (planEntryKey) */
  entryKey?: string | null;
  exitHref: string;
  onSaved?: (progress: BlockProgress) => void;
  onRoundDone?: (tasks: number) => void;
  /** Beispiele („So geht’s“) erlaubt (Standard: ja) */
  examples?: boolean;
}) {
  useWorkshopHold(); // laufende Runde: der Werkstatt-Stand bleibt stehen, bis sie zu Ende ist
  const ids = blockIds.filter((id) => getBlockDef(id));
  const recentId = "mix-" + ids.join(",").slice(0, 120);
  const recentUser = user?.id ?? "public";
  const fixed = levelBy === "fixed";
  const create = (level: Level, n = count) => new MixSession({ blockIds: ids, parts, count: n, level, fixed, recentKeys: readRecent(recentUser, recentId) });
  const [chosen, setChosen] = useState<Level>(startLevel);
  const [session, setSession] = useState<MixSession | null>(() => (resume
    ? new MixSession({ blockIds: ids, count: resume.count, level: resume.state.startLevel ?? startLevel, fixed, recentKeys: readRecent(recentUser, recentId), restore: resume.state.session })
    : fixed || autoStart ? create(startLevel) : null));
  const [record, setRecord] = useState<RoundRecord | null>(null);
  const [autoHint, setAutoHint] = useState(() => !!resume?.state.autoHint);
  const [round, setRound] = useState(0);
  const logRef = useRef<TaskLog[]>(resume?.state.logs ?? []);
  const start = (level: Level, n = count, hint = false) => { logRef.current = []; setSession(create(level, n)); setAutoHint(hint); setRecord(null); setRound((value) => value + 1); };
  const leave = () => leaveTo(exitHref);

  if (!session) return <MixStart title={title} place={place} note={note} count={count} value={chosen} onChange={setChosen} onStart={() => start(chosen)} backHref={exitHref} />;
  if (!record) {
    return (
      <PracticeRound
        key={round}
        source={session}
        title={title}
        context={context ?? (assignmentId ? "Hausaufgabe" : "Übungsplan")}
        autoHint={autoHint}
        levelLocked={fixed}
        examples={examples}
        onQuit={leave}
        onLog={user ? (entry) => { logRef.current = [...logRef.current, entry]; } : undefined}
        onFinish={(result) => { pauser?.finished(); writeRecent(recentUser, recentId, session.askedKeys()); onRoundDone?.(session.items.length); setRecord(result); }}
        pause={roundPause({
          pauser, resume, round, kind: "mix", title, count: session.count, leave: sheetId ? () => leaveToPlan(exitHref) : leave,
          done: () => session.items.length, session: () => session.snapshot(), logs: () => logRef.current,
          extra: () => ({ autoHint, startLevel: session.startLevel }),
        })}
      />
    );
  }
  const summary = roundSummary(record, { title, blockLevels: [1, 2, 3], withLevels: !fixed });
  const actions = {
    onAgain: () => start(session.level),
    onChoose: fixed ? undefined : () => { setChosen(session.level); setSession(null); setRecord(null); },
    onLevel: fixed ? undefined : (level: Level) => start(level),
    onHintRound: () => start(session.level, 3, true),
    onDone: leave,
  };
  if (!user) {
    return (
      <RoundEnd summary={summary} {...actions} doneLabel="Zur Übersicht">
        <p className="save-note">Ohne Anmeldung wird dein Stand nicht gespeichert.</p>
      </RoundEnd>
    );
  }
  const mix = session.blockIds.length > 1 ? [ids[0], ...session.blockIds.filter((id) => id !== ids[0])] : undefined;
  return (
    <SavedRoundEnd
      key={round}
      user={user}
      result={{
        kind: "block",
        blockId: mix ? mix[0] : session.blockIds[0],
        ...(mix ? { mix, title } : {}),
        level: session.startLevel,
        assignmentId: assignmentId ?? null,
        ...(sheetId ? { sheetId, ...(entryKey ? { entryKey } : {}) } : {}),
        items: mix ? [...session.items] : session.items.map(({ level, outcome }) => ({ level, outcome })),
        log: logRef.current.length === session.items.length ? [...logRef.current] : undefined,
        ...(record.mistakes.length ? { mistakes: record.mistakes.slice(0, 5) } : {}),
      }}
      summary={summary}
      historyOf={mix ? undefined : session.blockIds[0]}
      onSaved={onSaved}
      {...actions}
    />
  );
}

/**
 * Einen Eintrag üben: genau eine Übung (wie bisher, mit Stufenwahl oder fester Stufe) oder gemischt. user = null →
 * öffentlich; dann übernimmt `publicSingle` die Runde einer Übung (ohne Speichern). level = in der Zeile gewählt →
 * die Runde startet sofort.
 */
export function EntryPractice({ user, blockIds, mix, title, place, note, count, rules, level = null, progress, assignmentId, sheetId, entryKey, exitHref, onSaved, onRoundDone, publicSingle }: {
  user: User | null;
  blockIds: string[];
  mix: boolean;
  title: string;
  place?: string;
  note?: string;
  count: number;
  rules: Pick<EntryRules, "levelBy" | "startLevel" | "examples">;
  level?: Level | null;
  progress: BlockProgress | null;
  assignmentId?: string | null;
  sheetId?: string | null;
  entryKey?: string | null;
  exitHref: string;
  onSaved?: (progress: BlockProgress) => void;
  onRoundDone?: (tasks: number) => void;
  publicSingle?: (blockId: string, level: Level | null, preselect: Level, locked: boolean, examples: boolean) => ReactNode;
}) {
  const pending = useWorkshopPending();
  const ids = blockIds.filter(isReady);
  if (!ids.length && pending) return <div className="center-screen"><WorkshopLoading /></div>;
  if (!ids.length) {
    return <main className="page narrow"><a className="back-link" href={exitHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a><p className="calm-note">{blockIds.length ? "Dieser Plan-Eintrag ist gerade nicht verfügbar." : "Für diesen Eintrag gibt es noch keine Aufgaben."}</p></main>;
  }
  const fixedLevel = rules.levelBy === "fixed" ? rules.startLevel : null;
  if (mix && ids.length > 1) {
    return <MixPractice user={user} blockIds={ids} title={title} place={place} note={note} count={count} levelBy={rules.levelBy} startLevel={fixedLevel ?? level ?? rules.startLevel} autoStart={!!level} assignmentId={assignmentId} sheetId={sheetId} entryKey={entryKey} exitHref={exitHref} onSaved={onSaved} onRoundDone={onRoundDone} examples={rules.examples !== false} />;
  }
  const blockId = ids[0];
  const startAt = fixedLevel ?? level;
  if (!user) return <>{publicSingle?.(blockId, startAt, rules.startLevel, fixedLevel !== null, rules.examples !== false)}</>;
  return (
    <PracticeSession
      user={user}
      blockId={blockId}
      title={blockTitle(blockId)}
      place={place}
      note={note}
      level={startAt}
      preselect={rules.startLevel}
      count={count}
      assignmentId={assignmentId}
      sheetId={sheetId}
      entryKey={entryKey}
      mixEntry={mix}
      progress={progress}
      exitHref={exitHref}
      onSaved={onSaved}
      onRoundDone={onRoundDone}
      levelLocked={fixedLevel !== null}
      examples={rules.examples !== false}
    />
  );
}
