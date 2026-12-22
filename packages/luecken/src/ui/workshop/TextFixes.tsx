// Textkorrekturen eingebauter Übungen (Moderation/Admin): feste Textstücke ersetzen – „Rädchen“ → „Stellen“ – ohne den
// Generator zu ändern. Gilt sofort auf allen Geräten (Werkstatt-Paket), Aufgaben-Schlüssel und Statistik bleiben gleich.
// Formeln ($…$) und Antworten bleiben unberührt (src/content/textfix.ts). Beispielaufgaben zeigen live, was sich ändert.
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Search, Trash2 } from "lucide-react";
import type { TextFixInfo, User } from "@app/src/shared/api-types";
import type { Level, Task } from "../../content/types";
import { applyTextFixes, countTextFixHits, withoutTextFixes, type TextFix } from "../../content/textfix";
import { books, getBlockDef, locateBlock } from "@app/src/content/index";
import { generateTask } from "@app/src/content/blocks/registry";
import { createRng } from "@app/src/content/rng";
import { api, errorMessage } from "@app/src/api";
import { exampleTexts } from "./util";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { TaskBodyView } from "../TaskBody";
import { reloadWorkshopBlocks, useWorkshopVersion } from "../workshopLoader";
import { href } from "@app/src/ui/router";
import "./textfixes.css";

const SAMPLES = 40;
const SHOWN = 3;
const LEVEL_NAMES: Record<number, string> = { 1: "leicht", 2: "mittel", 3: "schwer" };

/** Liste: Übung suchen, vorhandene Korrekturen */
export function TextFixesPage({ user, blockId }: { user: User; blockId: string | null }) {
  if (blockId) return <TextFixEditor user={user} blockId={blockId} />;
  return <TextFixOverview />;
}

function normalize(text: string) { return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""); }

function TextFixOverview() {
  const [query, setQuery] = useState("");
  const [fixes, setFixes] = useState<TextFixInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api.textFixes().then(setFixes).catch((err) => setError(errorMessage(err))); }, []);
  const hits = useMemo(() => {
    const words = normalize(query.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const out: { id: string; title: string; place: string }[] = [];
    for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections) for (const block of section.blocks) {
      if (!getBlockDef(block.id) || block.id.startsWith("w-")) continue;
      const hay = normalize(`${block.title} ${block.id}`);
      if (words.every((word) => hay.includes(word))) out.push({ id: block.id, title: block.title, place: `Klasse ${book.grade} · ${chapter.number} ${chapter.title}` });
      if (out.length >= 40) return out;
    }
    return out;
  }, [query]);
  const byBlock = useMemo(() => {
    const map = new Map<string, TextFixInfo[]>();
    for (const fix of fixes ?? []) map.set(fix.blockId, [...(map.get(fix.blockId) ?? []), fix]);
    return [...map];
  }, [fixes]);

  return (
    <main className="page tf-page">
      <a className="back-link" href={href.teacherWorkshop()}><ArrowLeft size={22} aria-hidden="true" /> Werkstatt</a>
      <h1>Texte eingebauter Übungen korrigieren</h1>
      <p className="muted">Ein falsches Wort, ein missverständlicher Tipp, eine unpassende Rückmeldung: Hier ersetzt du feste Textstücke einer eingebauten Übung. Das gilt sofort für alle Schüler:innen, ohne Neustart. Die Übungsstatistik bleibt erhalten; Formeln und Lösungen ändern sich nicht.</p>
      <label className="tf-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Übung suchen, z. B. ${exampleTexts.search}`} aria-label="Übung suchen" />
      </label>
      {hits.length > 0 && (
        <ul className="tf-list">
          {hits.map((hit) => <li key={hit.id}><a href={`#/lehrkraft/texte/${encodeURIComponent(hit.id)}`}><strong>{hit.title}</strong><span className="muted">{hit.place}</span></a></li>)}
        </ul>
      )}
      {query.trim() && hits.length === 0 && <p className="muted">Keine eingebaute Übung gefunden.</p>}
      <h2>Vorhandene Korrekturen</h2>
      {error && <ErrorBox message={error} />}
      {!fixes && !error && <Loading />}
      {fixes && byBlock.length === 0 && <p className="muted">Noch keine. Suche oben eine Übung, um eine Korrektur anzulegen.</p>}
      {byBlock.length > 0 && (
        <ul className="tf-list">
          {byBlock.map(([id, list]) => (
            <li key={id}><a href={`#/lehrkraft/texte/${encodeURIComponent(id)}`}><strong>{locateBlock(id)?.block.title ?? id}</strong><span className="muted">{list.length} {list.length === 1 ? "Korrektur" : "Korrekturen"}: {list.slice(0, 2).map((fix) => `„${fix.find}“ → „${fix.replace}“`).join(", ")}{list.length > 2 ? " …" : ""}</span></a></li>
          ))}
        </ul>
      )}
    </main>
  );
}

interface Draft { id: number | null; level: Level | null; find: string; replace: string }
const asFix = (draft: Draft, blockId: string, i: number): TextFix => ({ id: draft.id ?? -1 - i, blockId, level: draft.level, find: draft.find, replace: draft.replace });

function TextFixEditor({ blockId }: { user: User; blockId: string }) {
  useWorkshopVersion();
  const def = getBlockDef(blockId);
  const place = locateBlock(blockId);
  const levels = def?.levels ?? [];
  const [level, setLevel] = useState<Level>(levels[0] ?? 1);
  const [saved, setSaved] = useState<TextFixInfo[] | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  const load = () => api.textFixes(blockId).then((list) => {
    setSaved(list);
    setDrafts(list.map((fix) => ({ id: fix.id, level: fix.level, find: fix.find, replace: fix.replace })));
  }).catch((err) => setError(errorMessage(err)));
  useEffect(() => { void load(); }, [blockId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Originalaufgaben (ohne gespeicherte Korrekturen) – der Entwurf wird darauf angewendet
  const originals = useMemo(() => {
    if (!def) return [] as Task[];
    return withoutTextFixes(blockId, () => Array.from({ length: SAMPLES }, (_, s) => {
      try { return generateTask(def, level, createRng(round * 1000 + s * 7919 + level)); } catch { return null; }
    }).filter((task): task is Task => task !== null));
  }, [def, blockId, level, round]);
  const rules = drafts.filter((draft) => draft.find).map((draft, i) => asFix(draft, blockId, i));
  const hits = useMemo(() => {
    const total = rules.map(() => 0);
    for (const task of originals) countTextFixHits(task, rules).forEach((n, i) => { total[i] += n; });
    return total;
  }, [originals, JSON.stringify(rules)]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => originals.slice(0, SHOWN).map((task) => applyTextFixes(JSON.parse(JSON.stringify(task)) as Task, rules)), [originals, JSON.stringify(rules)]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!def || !place || blockId.startsWith("w-")) {
    return <main className="page tf-page"><a className="back-link" href="#/lehrkraft/texte"><ArrowLeft size={22} aria-hidden="true" /> Textkorrekturen</a><p>Diese eingebaute Übung gibt es nicht. Werkstatt-Übungen bearbeitest du direkt in der Werkstatt.</p></main>;
  }

  const set = (i: number, patch: Partial<Draft>) => setDrafts((list) => list.map((draft, k) => (k === i ? { ...draft, ...patch } : draft)));
  const dirty = (draft: Draft) => { const s = saved?.find((fix) => fix.id === draft.id); return !s || s.find !== draft.find || s.replace !== draft.replace || s.level !== draft.level; };
  const addFromSelection = () => {
    const selected = (window.getSelection()?.toString() ?? "").replace(/\s+/g, " ").trim();
    setDrafts((list) => [...list, { id: null, level: null, find: selected.slice(0, 500), replace: selected.slice(0, 500) }]);
  };
  async function save(i: number) {
    const draft = drafts[i];
    setBusy(i); setError(null);
    try {
      if (draft.id === null) await api.createTextFix({ blockId, level: draft.level as 1 | 2 | 3 | null, find: draft.find, replace: draft.replace });
      else await api.updateTextFix(draft.id, { level: draft.level as 1 | 2 | 3 | null, find: draft.find, replace: draft.replace });
      await load();
      void reloadWorkshopBlocks({ fresh: true });
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }
  async function remove(i: number) {
    const draft = drafts[i];
    if (draft.id === null) { setDrafts((list) => list.filter((_, k) => k !== i)); return; }
    setBusy(i); setError(null);
    try { await api.deleteTextFix(draft.id); await load(); void reloadWorkshopBlocks({ fresh: true }); } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }

  return (
    <main className="page tf-page">
      <a className="back-link" href="#/lehrkraft/texte"><ArrowLeft size={22} aria-hidden="true" /> Textkorrekturen</a>
      <h1>{place.block.title}</h1>
      <p className="muted">Klasse {place.book.grade} · {place.chapter.number} {place.chapter.title} · {place.section.number} {place.section.title}</p>
      <p className="muted small-print">Markiere in einer Beispielaufgabe das Textstück, das falsch ist, und tippe auf „Markierten Text ändern“. Die Regel ersetzt das Stück überall in dieser Übung (oder nur in einer Stufe). Gilt sofort für alle; Formeln und Lösungen bleiben unberührt.</p>

      <section className="tf-rules" aria-label="Korrekturen">
        <h2>Korrekturen</h2>
        {saved === null && !error && <Loading />}
        {drafts.length === 0 && saved !== null && <p className="muted">Noch keine. Markiere unten einen Text oder lege eine Regel an.</p>}
        {drafts.map((draft, i) => (
          <div key={draft.id ?? `neu-${i}`} className={"tf-rule" + (dirty(draft) ? " dirty" : "")}>
            <label className="field"><span>Statt</span><input value={draft.find} maxLength={500} onChange={(event) => set(i, { find: event.target.value })} /></label>
            <label className="field"><span>schreibe</span><input value={draft.replace} maxLength={1000} onChange={(event) => set(i, { replace: event.target.value })} /></label>
            <div className="tf-rule-foot">
              <div className="seg" role="group" aria-label="Gilt für">
                {[null, ...levels].map((l) => <button key={String(l)} type="button" className={draft.level === l ? "on" : ""} aria-pressed={draft.level === l} onClick={() => set(i, { level: l })}>{l === null ? "alle Stufen" : LEVEL_NAMES[l]}</button>)}
              </div>
              <span className={"tf-hits" + (draft.find && hits[rules.findIndex((rule) => rule.find === draft.find && rule.replace === draft.replace)] === 0 ? " none" : "")}>
                {draft.find ? `${hits[rules.findIndex((rule) => rule.find === draft.find && rule.replace === draft.replace)] ?? 0} Treffer in ${SAMPLES} Aufgaben (${LEVEL_NAMES[level]})` : ""}
              </span>
              <button type="button" className="button primary small" disabled={busy !== null || !draft.find || draft.find === draft.replace || !dirty(draft)} onClick={() => void save(i)}><Check size={16} aria-hidden="true" /> Speichern</button>
              <button type="button" className="button secondary small" disabled={busy !== null} onClick={() => void remove(i)} aria-label="Korrektur löschen"><Trash2 size={16} aria-hidden="true" /></button>
            </div>
          </div>
        ))}
        <div className="tf-add">
          <button type="button" className="button secondary" onMouseDown={(event) => event.preventDefault()} onClick={addFromSelection}>Markierten Text ändern</button>
        </div>
        {error && <ErrorBox message={error} />}
      </section>

      <section aria-label="Beispielaufgaben">
        <div className="tf-preview-bar">
          <h2>So sieht es aus</h2>
          <div className="seg" role="group" aria-label="Stufe">
            {levels.map((l) => <button key={l} type="button" className={level === l ? "on" : ""} aria-pressed={level === l} onClick={() => setLevel(l)}>{LEVEL_NAMES[l]}</button>)}
          </div>
          <button type="button" className="button secondary small" onClick={() => setRound((r) => r + 1)}>Andere Beispiele</button>
        </div>
        {shown.map((task, i) => <div key={`${round}-${level}-${i}`} className="preview-task tf-sample"><TaskBodyView task={task} solution /></div>)}
      </section>
    </main>
  );
}
