// Oberfläche der Entwürfe (Kapitel, Übungen, Kurse und Kurskapitel, die erst nach „Veröffentlichen“ für alle da sind),
// gemeinsam für Mathe, Physik und Informatik:
// - EntwurfBadge: kleines Abzeichen „Entwurf“ (Kapitel-Kachel, Kapitelseite, Übungszeile, Kurskarte)
// - EntwurfLeiste: schmale Leiste auf der Kapitel-, Übungs- oder Kursseite mit Prüfstand und Knopf „Veröffentlichen“ (nur Admins)
// - EntwurfListe: Abschnitt „Entwürfe“ in der Verwaltung: alle Entwürfe (mit Prüfstand, wo es die Prüfung gibt), Veröffentlichen
//   und Zurückziehen
// Nur wer Entwürfe sehen darf (Admins; in Mathe und Physik auch Lehrkräfte mit dem Recht „Aufgaben prüfen“) sieht das alles;
// die Regeln stehen in ../shared/entwurf.ts.
import { useState } from "react";
import { FilePen } from "lucide-react";
import { gradeLabel } from "../shared/grades";
import { chapterKey, pruefstandText, type EntwurfEintrag, type EntwurfKind } from "../shared/entwurf";
import { chapterIsDraft, draftsVisible, publishedNow } from "../content/entwurf";
import { useEntwurfVersion } from "./entwurf";
import { ErrorBox } from "./common";
import { useEntwurfListe } from "./useEntwurfListe";
import { reviewParts } from "@app/src/ui/review.app";
import "./entwurf.css";

/** Abzeichen „Entwurf“ */
export function EntwurfBadge({ className = "" }: { className?: string }) {
  return <span className={("badge draft entwurf-badge " + className).trim()} title="Entwurf: noch nicht für alle veröffentlicht">Entwurf</span>;
}

/** Zwei Schritte statt Dialog: „Veröffentlichen“, dann „Wirklich für alle?“ mit Ja und Abbrechen (wirkt sofort bei allen) */
function PublishButton({ label, confirmText, busy, onConfirm, secondary = false }: { label: string; confirmText: string; busy: boolean; onConfirm: () => void; secondary?: boolean }) {
  const [ask, setAsk] = useState(false);
  if (!ask) return <button type="button" className={"button small " + (secondary ? "secondary" : "primary")} disabled={busy} onClick={() => setAsk(true)}>{label}</button>;
  return (
    <span className="entwurf-confirm" role="group" aria-label="Bestätigen">
      <span className="small-print">{confirmText}</span>
      <button type="button" className="button primary small" disabled={busy} onClick={() => { setAsk(false); onConfirm(); }}>Ja</button>
      <button type="button" className="button secondary small" disabled={busy} onClick={() => setAsk(false)}>Abbrechen</button>
    </span>
  );
}

interface LeisteProps {
  /** Kapitel der Seite (Kapitel-ID und Entwurfsmarke aus dem Katalog) */
  chapter?: { id?: string; number?: string; entwurf?: boolean };
  /** auf der Übungsseite: die Übung */
  block?: { id: string; entwurf?: boolean };
  /** statt Kapitel/Übung ein festes Ziel (Kurs, Kurskapitel), das gerade Entwurf ist */
  ziel?: { kind: EntwurfKind; id: string };
}

const ZIEL_KNOPF: Record<EntwurfKind, string> = { chapter: "Kapitel veröffentlichen", block: "Veröffentlichen", course: "Kurs veröffentlichen", courseChapter: "Kurskapitel veröffentlichen" };

/**
 * Schmale Leiste „Entwurf: nur für dich und Prüfende sichtbar“ mit Prüfstand und Knopf „Veröffentlichen“ (nur Admins).
 * Nichts, wenn die Person keine Entwürfe sehen darf oder nichts mehr Entwurf ist. Ist das Kapitel ein Entwurf, geht der Knopf
 * zum Kapitel; sonst zur einzelnen Übung.
 */
export function EntwurfLeiste({ chapter, block, ziel }: LeisteProps) {
  useEntwurfVersion();
  const visible = draftsVisible();
  const chapterDraft = !!chapter && chapterIsDraft(chapter);
  const blockDraft = !!block && block.entwurf === true && !publishedNow().blocks.has(block.id);
  const show = visible && (!!ziel || chapterDraft || blockDraft);
  const { liste, error, busy, change } = useEntwurfListe(show);
  if (!show) return null;
  const target: { kind: EntwurfKind; id: string } = ziel ?? (chapterDraft ? { kind: "chapter", id: chapterKey(chapter!) } : { kind: "block", id: block!.id });
  const entry: EntwurfEintrag | undefined = liste?.entries.find((item) => item.kind === target.kind && item.id === target.id);
  const stand = pruefstandText(entry?.pruefstand);
  // Apps mit Prüfung: auch Prüfende sehen Entwürfe; sonst nur Admins
  const wer = entry && !entry.pruefstand ? "nur für Admins sichtbar" : "nur für dich und Prüfende sichtbar";
  return (
    <div className="entwurf-bar" role="note">
      <span className="entwurf-bar-text">
        <FilePen size={18} aria-hidden="true" />
        <span>
          <strong>Entwurf:</strong> {wer}{stand ? <> · <span className="entwurf-stand">{stand}</span></> : null}
        </span>
      </span>
      {liste?.canPublish
        ? <PublishButton label={ZIEL_KNOPF[target.kind]} confirmText="Sofort für alle sichtbar?" busy={busy} onConfirm={() => void change(target.kind, target.id, true)} />
        : liste ? <span className="muted small-print">Veröffentlichen kann ein Admin.</span> : null}
      {error && <ErrorBox message={error} />}
    </div>
  );
}

/** Gruppe der Liste: ein Kapitel (Kapitel-Entwurf und seine Übungen) bzw. ein Kurs (Kurs und Kurskapitel) */
interface Gruppe { key: string; titel: string; entries: EntwurfEintrag[]; /** Oberbegriff (Klasse bzw. „Kurse“) */ ober: string }

function gruppiere(entries: readonly EntwurfEintrag[]): Gruppe[] {
  const map = new Map<string, Gruppe>();
  for (const entry of entries) {
    const kurs = entry.kind === "course" || entry.kind === "courseChapter";
    const key = kurs ? `kurs:${entry.kind === "course" ? entry.id : entry.chapterId}` : `kap:${entry.grade ?? ""}:${entry.chapterId || entry.chapter}`;
    const titel = kurs
      ? `Kurs ${entry.kind === "course" ? entry.title : entry.chapterTitle}`
      : [`Kapitel ${entry.chapter}`, entry.chapterTitle || null].filter(Boolean).join(" · ");
    const ober = kurs ? "Kurse" : entry.grade !== null ? (reviewParts.gradeName?.(entry.grade) ?? `Klasse ${gradeLabel(entry.grade)}`) : "Weitere";
    const g = map.get(key) ?? { key, titel, entries: [], ober };
    if (entry.kind === "chapter" || entry.kind === "course") g.titel = titel;
    g.entries.push(entry);
    map.set(key, g);
  }
  return [...map.values()];
}

/**
 * Teile einer Gruppe nach Unterkapitel: zuerst Einträge ohne Unterkapitel (Kapitel- bzw. Kurs-Entwurf), dann je Unterkapitel in
 * der Reihenfolge des Katalogs (`katalog` = Einträge wie vom Server geliefert); innerhalb eines Teils gilt die Sortierung von `sortiert`.
 */
function abschnitte(sortiert: readonly EntwurfEintrag[], katalog: readonly EntwurfEintrag[]): { section: string; entries: EntwurfEintrag[] }[] {
  const reihe = ["", ...new Set(katalog.map((entry) => entry.section ?? ""))];
  return [...new Set(reihe)]
    .map((section) => ({ section, entries: sortiert.filter((entry) => (entry.section ?? "") === section) }))
    .filter((teil) => teil.entries.length > 0);
}

/** Zeile eines Eintrags in der Gruppe: Titel, Prüfstand bzw. Zusatz, Knopf */
function zeileKurz(entry: EntwurfEintrag): string {
  const parts: string[] = [];
  if (entry.kind === "chapter") parts.push(`ganzes Kapitel, ${entry.blocks} ${entry.blocks === 1 ? "Übung" : "Übungen"}`);
  if (entry.kind === "course") parts.push(`ganzer Kurs, ${entry.blocks} Level`);
  if (entry.inDraftChapter) parts.push(entry.kind === "courseChapter" ? "erscheint mit dem Kurs" : "erscheint mit dem Kapitel");
  const stand = pruefstandText(entry.pruefstand);
  if (stand) parts.push(stand);
  return parts.join(" · ");
}

/**
 * Abschnitt „Entwürfe“ in der Verwaltung (nichts, wenn es keine Entwürfe gibt): nach Kapitel bzw. Kurs gruppiert und zugeklappt
 * (bei vielen Entwürfen, z. B. „Knobeln und Spielen“ in allen Kapiteln, sonst eine sehr lange Liste); je Gruppe „Alle veröffentlichen“.
 */
export function EntwurfListe() {
  const { liste, error, busy, change } = useEntwurfListe(true);
  const [laeuft, setLaeuft] = useState<string | null>(null);
  if (error && !liste) return <ErrorBox message={error} />;
  if (!liste || liste.entries.length === 0) return null;
  const gruppen = gruppiere(liste.entries);
  const obers = [...new Set(gruppen.map((g) => g.ober))];
  const offen = liste.entries.filter((entry) => !entry.published).length;
  const alleVeroeffentlichen = async (g: Gruppe) => {
    setLaeuft(g.key);
    // Kapitel- bzw. Kurs-Entwurf zuerst, dann die einzelnen Übungen
    const reihe = g.entries.filter((entry) => !entry.published).sort((a, b) => Number(a.kind === "block" || a.kind === "courseChapter") - Number(b.kind === "block" || b.kind === "courseChapter"));
    for (const entry of reihe) { if (!(await change(entry.kind, entry.id, true))) break; }
    setLaeuft(null);
  };
  return (
    <section className="entwurf-list" aria-labelledby="entwurf-list-head">
      <h2 id="entwurf-list-head" className="entwurf-list-head">Entwürfe</h2>
      <p className="muted small-print">
        {offen} {offen === 1 ? "Entwurf" : "Entwürfe"} in {gruppen.length} {gruppen.length === 1 ? "Kapitel" : "Kapiteln"}. Kinder und andere Lehrkräfte sehen sie erst nach dem Veröffentlichen.{liste.canPublish ? "" : " Veröffentlichen kann ein Admin."}
      </p>
      {error && <ErrorBox message={error} />}
      <div className="entwurf-gruppen">
        {obers.map((o) => {
          const gs = gruppen.filter((g) => g.ober === o);
          const n = gs.reduce((sum, g) => sum + g.entries.filter((entry) => !entry.published).length, 0);
          return (
            <details key={o} className={"entwurf-ober" + (n === 0 ? " done" : "")}>
              <summary>
                <span className="entwurf-gruppe-titel">{o}</span>
                <span className="muted small-print">{n > 0 ? `${n} ${n === 1 ? "Entwurf" : "Entwürfe"}` : "alles veröffentlicht"} · {gs.length} {o === "Kurse" ? (gs.length === 1 ? "Kurs" : "Kurse") : (gs.length === 1 ? "Kapitel" : "Kapitel")}</span>
              </summary>
              <div className="entwurf-gruppen">
                {gs.map((g) => {
          const nOffen = g.entries.filter((entry) => !entry.published).length;
          const entries = [...g.entries].sort((a, b) => Number(a.published) - Number(b.published) || Number(a.kind === "block" || a.kind === "courseChapter") - Number(b.kind === "block" || b.kind === "courseChapter"));
          return (
            <details key={g.key} className={"entwurf-gruppe" + (nOffen === 0 ? " done" : "")}>
              <summary>
                <span className="entwurf-gruppe-titel">{g.titel}</span>
                <span className="muted small-print">{nOffen > 0 ? `${nOffen} ${nOffen === 1 ? "Entwurf" : "Entwürfe"}` : "alles veröffentlicht"}{g.entries.length > nOffen ? ` · ${g.entries.length - nOffen} veröffentlicht` : ""}</span>
              </summary>
              {liste.canPublish && nOffen > 1 && (
                <div className="entwurf-gruppe-aktion">
                  <PublishButton label={laeuft === g.key ? "Wird veröffentlicht …" : `Alle ${nOffen} veröffentlichen`} confirmText={`${nOffen} Einträge sofort für alle sichtbar?`} busy={busy || laeuft !== null} onConfirm={() => void alleVeroeffentlichen(g)} />
                </div>
              )}
              {abschnitte(entries, g.entries).map((teil) => {
                const nTeil = teil.entries.filter((entry) => !entry.published).length;
                const teilKey = `${g.key}:${teil.section}`;
                const zeilen = (
                  <ul className="entwurf-rows">
                    {teil.entries.map((entry) => (
                      <li key={entry.kind + ":" + entry.id} className={"entwurf-row" + (entry.published ? " done" : "")}>
                        <span className="entwurf-row-main">
                          <strong>{entry.title}</strong>
                          {zeileKurz(entry) && <span className="muted small-print">{zeileKurz(entry)}</span>}
                        </span>
                        {entry.published && <span className="badge ok">Veröffentlicht</span>}
                        {/* direkt zur Prüfung (Übung mit Aufgaben) bzw. zur Spielseite (Spiel ohne Aufgaben); nur Apps mit Prüfung */}
                        {entry.kind === "block" && entry.pruefstand && (entry.pruefstand.total > 0
                          ? <a className="button small secondary" href={`#/lehrkraft/verwaltung/pruefung/${encodeURIComponent(entry.id)}/1`}>Prüfen</a>
                          : <a className="button small secondary" href={`#/block/${encodeURIComponent(entry.id)}`}>Ansehen</a>)}
                        {liste.canPublish && (entry.published
                          ? <PublishButton secondary label="Zurückziehen" confirmText="Wieder Entwurf, für alle weg?" busy={busy || laeuft !== null} onConfirm={() => void change(entry.kind, entry.id, false)} />
                          : <PublishButton secondary label="Veröffentlichen" confirmText="Sofort für alle sichtbar?" busy={busy || laeuft !== null} onConfirm={() => void change(entry.kind, entry.id, true)} />)}
                      </li>
                    ))}
                  </ul>
                );
                if (!teil.section) return <div key={teilKey}>{zeilen}</div>;
                return (
                  <section key={teilKey} className="entwurf-abschnitt" aria-label={`Unterkapitel ${teil.section}`}>
                    <div className="entwurf-abschnitt-kopf">
                      <h4 className="entwurf-abschnitt-titel">{teil.section}</h4>
                      <span className="muted small-print">{nTeil > 0 ? `${nTeil} ${nTeil === 1 ? "Entwurf" : "Entwürfe"}` : "alles veröffentlicht"}</span>
                      {liste.canPublish && nTeil > 1 && nTeil < nOffen && (
                        <PublishButton secondary label={laeuft === teilKey ? "Wird veröffentlicht …" : `Alle ${nTeil} veröffentlichen`} confirmText={`${nTeil} Einträge sofort für alle sichtbar?`} busy={busy || laeuft !== null} onConfirm={() => void alleVeroeffentlichen({ ...g, key: teilKey, entries: teil.entries })} />
                      )}
                    </div>
                    {zeilen}
                  </section>
                );
              })}
            </details>
          );
                })}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
