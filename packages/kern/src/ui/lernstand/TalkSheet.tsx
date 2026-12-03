// Gesprächsbogen eines Kindes (Mockup 3-gespraechsbogen-ideal): links die echte Seite als Vorschau (PNG aus Typst, wie
// das PDF), „Seite einpassen / 100 %“ und Statuszeile; rechts „Auf dem Bogen“ mit Vorlagen, Zeitraum, Abschnitten,
// Kapiteln, „PDF herunterladen“ und „Drucken“. Jede Änderung wird 400 ms entprellt; ältere Antworten werden verworfen.
// Die Vorschau ist kein Export (nicht protokolliert); PDF und Drucken schon.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, Download, Info, Lock, Minimize2, Printer, ZoomIn } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { DEFAULT_TALK_OPTIONS, type RangePreset, type StudentProfile, type TalkSheetOptions } from "@app/src/shared/lernstand";
import { errorMessage } from "@app/src/api";
import { ErrorBox, formatClassName, Loading } from "../common";
import { href, type KidListFilter, type StudentFrom, type StudentTab } from "@app/src/ui/router";
import { PageHead } from "../layout";
import { exportUrls, lernstandApi } from "./api";
import { downloadFile, OpenQuestionsNote } from "./parts";
import "./lernstand.css";
import { lernstandApp } from "@app/src/ui/lernstand.app";
import { RangeSelect, Segment } from "../controls";

type Flag = keyof Omit<TalkSheetOptions, "ohneKapitel">;
interface State { preset: RangePreset; options: TalkSheetOptions }
type PresetId = "standard" | "kind" | "ausfuehrlich" | "4wochen";

const PRESETS: { id: PresetId; name: string }[] = [
  { id: "standard", name: "Elternsprechtag" },
  { id: "kind", name: "Gespräch mit Schüler:in" },
  { id: "ausfuehrlich", name: "Ausführlich" },
  { id: "4wochen", name: "Letzte 4 Wochen" },
];

/** Vorlage → Zustand (Kind: nur das aktuelle Kapitel, ohne Wochen und Unterschriften) */
function presetState(id: PresetId, chapters: readonly string[], current: string | null): State {
  const base = { ...DEFAULT_TALK_OPTIONS, ohneKapitel: [] as string[] };
  switch (id) {
    case "kind": return { preset: "jahr", options: { ...base, wochen: false, unterschriften: false, ohneKapitel: chapters.filter((k) => k !== (current ?? chapters[0])) } };
    case "ausfuehrlich": return { preset: "jahr", options: { ...base, einzelneUebungen: true, zahlenAnStufen: true } };
    case "4wochen": return { preset: "4w", options: base };
    default: return { preset: "jahr", options: base };
  }
}
const sameState = (a: State, b: State) => a.preset === b.preset && JSON.stringify({ ...a.options, ohneKapitel: [...a.options.ohneKapitel].sort() }) === JSON.stringify({ ...b.options, ohneKapitel: [...b.options.ohneKapitel].sort() });

export function TalkSheetPage({ classId, studentId, show, from, tab = "kapitel", classes }: { classId: string; studentId: string; /** Herkunft der Seite der Schüler:in (Zurück führt mit ihr dorthin) */ show?: Exclude<KidListFilter, "alle">; from?: StudentFrom; /** zuletzt offenes Segment der Seite der Schüler:in */ tab?: StudentTab; classes: ClassInfo[] | null }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    lernstandApi.profile(classId, studentId, "jahr").then(setProfile).catch((err) => setError(errorMessage(err)));
  }, [classId, studentId]);
  const classInfo = classes?.find((item) => item.id === classId) ?? null;
  const className = classInfo ? formatClassName(classInfo.name) : profile ? formatClassName(profile.classInfo.name) : "Klasse";
  const studentHref = href.teacherStudent(classId, studentId, tab, show ?? "alle", { from });
  return (
    <main className="page teacher-page page--wide ls ls-talkpage">
      {/* einziger Weg zurück: zur Seite der Schüler:in (mit deren Herkunft und zuletzt offenem Segment) */}
      <a className="button secondary ls-back ls-talk-back" href={studentHref}><ChevronLeft size={18} aria-hidden="true" /> {profile?.student.name ?? "Zurück"}</a>
      <PageHead
        help={{ id: "gespraech", label: "Tour: Gesprächsbogen" }}
        title="Gesprächsbogen"
        meta={profile && (
          <>
            <span>{profile.student.name} · {className}</span>
            <span><Lock size={15} aria-hidden="true" /> wird nicht gespeichert</span>
            <OpenQuestionsNote classId={classId} studentId={profile.student.id} name={profile.student.name} />
          </>
        )}
      />
      {error && <ErrorBox message={error} />}
      {!profile && !error && <Loading />}
      {profile && <TalkSheetEditor classId={classId} profile={profile} />}
    </main>
  );
}

function TalkSheetEditor({ classId, profile }: { classId: string; profile: StudentProfile }) {
  const chapters = useMemo(() => profile.chapters.filter((c) => !c.freeOnly), [profile.chapters]);
  const keys = useMemo(() => chapters.map((c) => c.key), [chapters]);
  const [state, setState] = useState<State>(() => presetState("standard", keys, profile.currentChapter));
  const presetOf = PRESETS.find((p) => sameState(presetState(p.id, keys, profile.currentChapter), state))?.id ?? null;
  const url = exportUrls.talkPreview(classId, profile.student.id, state.preset, state.options);
  const preview = usePreview(url);
  const [zoom, setZoom] = useState<"fit" | "full">("fit");
  const [action, setAction] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: Flag, value: boolean) => setState((s) => {
    const o = { ...s.options, [key]: value };
    if (!o.einzelneUebungen) o.zahlenAnStufen = false;
    return { ...s, options: o };
  });
  const toggleChapter = (key: string, on: boolean) => setState((s) => ({ ...s, options: { ...s.options, ohneKapitel: on ? s.options.ohneKapitel.filter((k) => k !== key) : [...s.options.ohneKapitel, key] } }));
  const pdfUrl = exportUrls.talkSheet(classId, profile.student.id, state.preset, state.options);

  async function download() {
    setBusy(true);
    setAction(null);
    try {
      const { name } = await downloadFile(pdfUrl);
      setAction({ ok: true, text: `Gespeichert: ${name}` });
    } catch (err) {
      setAction({ ok: false, text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  }
  async function print() {
    setBusy(true);
    setAction(null);
    // PDF in einem neuen Tab öffnen, dort drucken. Der Tab muss schon beim Klick aufgehen (sonst Popup-Sperre);
    // Drucken über einen unsichtbaren Rahmen ergibt in Safari leere Seiten. Ohne Tab: herunterladen.
    const win = window.open("", "_blank");
    if (win) win.document.title = "Gesprächsbogen wird erstellt …";
    try {
      const response = await fetch(pdfUrl, { credentials: "same-origin" });
      if (!response.ok) {
        let message = `Drucken ist fehlgeschlagen (Fehler ${response.status}).`;
        try { const data = (await response.json()) as { error?: string }; if (data.error) message = data.error; } catch { /* kein JSON */ }
        throw new Error(message);
      }
      const blobUrl = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: "application/pdf" }));
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10 * 60_000);
      if (win && !win.closed) {
        win.location.href = blobUrl;
      } else {
        await downloadFile(pdfUrl);
      }
    } catch (err) {
      win?.close();
      setAction({ ok: false, text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  }

  const box = (key: Flag, label: string, disabled = false, sub = false, reason?: string) => (
    <label className={"ls-check" + (sub ? " sub" : "")}>
      <input type="checkbox" checked={state.options[key] && !disabled} disabled={disabled} onChange={(event) => set(key, event.target.checked)} />
      <span>{label}{disabled && reason && <small className="ls-why-off">{reason}</small>}</span>
    </label>
  );
  const o = state.options;
  const stale = preview.loading;
  return (
    <div className="ls-talk-layout">
      <section className="ls-card ls-viewer" aria-label="Vorschau">
        <div className="ls-viewer-bar">
          <Segment
            size="sm"
            className="ls-zoom"
            aria-label="Größe"
            value={zoom}
            onChange={setZoom}
            options={[
              { value: "fit", label: <><Minimize2 size={16} aria-hidden="true" />Seite einpassen</> },
              { value: "full", label: <><ZoomIn size={16} aria-hidden="true" />100 %</> },
            ]}
          />
          <span className={"ls-vstate" + (stale ? " busy" : preview.error ? " bad" : "")} role="status">
            <i aria-hidden="true" />
            {stale ? "Wird erzeugt …" : preview.error ? "Vorschau fehlgeschlagen" : preview.pages ? `Aktuell · Seite 1 von ${preview.pages} · A4` : "…"}
          </span>
        </div>
        <div className={"ls-viewer-stage " + zoom}>
          {preview.src
            ? <img className={"ls-page" + (stale ? " stale" : "")} src={preview.src} alt={`Gesprächsbogen von ${profile.student.name}, Seite 1`} />
            : !preview.error && <div className="ls-page ls-page-empty"><Loading text="Die Seite wird erzeugt …" /></div>}
          {preview.error && <ErrorBox message={preview.error} onRetry={preview.retry} />}
        </div>
        {(preview.shortened || (preview.pages ?? 1) > 1) && (
          <p className="ls-vnote"><Info size={16} aria-hidden="true" /> {preview.shortened ? "Die einzelnen Übungen sind ausgeblendet, damit der Bogen auf eine Seite passt." : `Der Bogen hat ${preview.pages} Seiten. Abschnitte abwählen, damit er auf eine Seite passt.`}</p>
        )}
      </section>

      <div className="ls-talk-side">
        <details className="ls-card ls-talk-opts" open aria-label="Auf dem Bogen">
          <summary className="ls-card-title">Auf dem Bogen</summary>
          <div className="ls-presets" role="group" aria-label="Vorlagen">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" className="ls-preset" aria-pressed={presetOf === p.id} onClick={() => setState(presetState(p.id, keys, profile.currentChapter))}>{p.name}</button>
            ))}
          </div>
          <h3 className="ls-opt-h">Zeitraum</h3>
          <RangeSelect wide value={state.preset === "frei" ? "jahr" : state.preset} yearFrom={state.preset === "jahr" ? profile.range.from : undefined} onChange={(preset) => setState((s) => ({ ...s, preset }))} />
          <h3 className="ls-opt-h">Abschnitte</h3>
          <div className="ls-opts">
            {box("geleistet", "Das hast du geleistet")}
            {box("wochen", "Aufgaben je Woche", !o.geleistet, true, "nur mit „Das hast du geleistet“")}
            {box("hausaufgabenEinzeln", "Hausaufgaben einzeln", !o.geleistet, true, "nur mit „Das hast du geleistet“")}
            {box("kapitel", "Deine Kapitel")}
            {box("einzelneUebungen", "mit einzelnen Übungen", !o.kapitel, true, "nur mit „Deine Kapitel“")}
            {box("zahlenAnStufen", "Zahlen an den Stufen", !o.kapitel || !o.einzelneUebungen, true, "nur mit einzelnen Übungen")}
            {box("besser", "Da bist du besser geworden")}
            {box("nochUeben", "Das übst du als Nächstes")}
            {box("haeufigeFehler", "Häufige Fehler")}
            {box("ziele", "Das nehmen wir uns vor")}
            {box("unterschriften", "Unterschriften", !o.ziele, true, "nur mit „Das nehmen wir uns vor“")}
          </div>
          <h3 className="ls-opt-h">Kapitel</h3>
          <div className="ls-opts">
            {chapters.length === 0 && <p className="muted small-print">Noch keine Kapitel mit Übungen.</p>}
            {chapters.map((c) => (
              <label key={c.key} className="ls-check">
                <input type="checkbox" disabled={!o.kapitel} checked={o.kapitel && !o.ohneKapitel.includes(c.key)} onChange={(event) => toggleChapter(c.key, event.target.checked)} />
                <span>{c.number} {c.title}</span>
              </label>
            ))}
            {chapters.length > 0 && <p className="ls-opt-hint">Kapitel ohne Übungen im Zeitraum stehen nicht zur Wahl.</p>}
          </div>
          {preview.pages === 1 && !stale && <p className="ls-fit ok"><Check size={16} aria-hidden="true" /> Passt auf eine Seite A4</p>}
          {(preview.pages ?? 0) > 1 && !stale && <p className="ls-fit warn"><Info size={16} aria-hidden="true" /> {preview.pages} Seiten. Bitte etwas abwählen</p>}
          <div className="ls-talk-actions">
            <button type="button" className="button primary" disabled={busy || stale} onClick={() => void download()}><Download size={18} aria-hidden="true" /> PDF herunterladen</button>
            <button type="button" className="button secondary" disabled={busy || stale} onClick={() => void print()}><Printer size={18} aria-hidden="true" /> Drucken</button>
          </div>
          {action && <p className={"ls-export-msg" + (action.ok ? " ok" : " bad")} role="status">{action.text}</p>}
          <p className="muted small-print">Der Export wird gespeichert, die Vorschau nicht.</p>
        </details>
        <section className="ls-card ls-never-card">
          <h3 className="ls-never-h"><Lock size={16} aria-hidden="true" /> Nie auf dem Bogen</h3>
          <p className="muted">Vergleich mit der Klasse, {lernstandApp.solution ? "Tipp- und Lösungsweg-Nutzung" : "Tipp-Nutzung"}, Uhrzeiten, Ihre Hinweise als Lehrkraft.</p>
        </section>
      </div>
    </div>
  );
}

/** Vorschau laden: 400 ms entprellt, alte Antworten verwerfen, Bild behalten bis das neue da ist */
function usePreview(url: string) {
  const [src, setSrc] = useState<string | null>(null);
  const [pages, setPages] = useState<number | null>(null);
  const [shortened, setShortened] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const counter = useRef(0);
  const cache = useRef(new Map<string, { src: string; pages: number; shortened: boolean }>());
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  useEffect(() => {
    const id = ++counter.current;
    const hit = cache.current.get(url);
    if (hit) { setSrc(hit.src); setPages(hit.pages); setShortened(hit.shortened); setLoading(false); setError(null); return; }
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(url, { credentials: "same-origin" });
        if (!response.ok) {
          let message = `Die Vorschau ist fehlgeschlagen (Fehler ${response.status}).`;
          try { const data = (await response.json()) as { error?: string }; if (data.error) message = data.error; } catch { /* kein JSON */ }
          throw new Error(message);
        }
        const blob = await response.blob();
        if (id !== counter.current) return;
        const entry = { src: URL.createObjectURL(blob), pages: Number(response.headers.get("x-seiten") ?? 1), shortened: response.headers.get("x-hinweis") === "ohne-einzelne-uebungen" };
        cache.current.set(url, entry);
        // kleiner Zwischenspeicher im Browser (Hin- und Herschalten sofort)
        if (cache.current.size > 24) { const [old] = cache.current.keys(); URL.revokeObjectURL(cache.current.get(old)!.src); cache.current.delete(old); }
        setSrc(entry.src); setPages(entry.pages); setShortened(entry.shortened); setError(null);
      } catch (err) {
        if (id === counter.current) setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (id === counter.current) setLoading(false);
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [url, attempt]);
  useEffect(() => () => { for (const entry of cache.current.values()) URL.revokeObjectURL(entry.src); }, []);
  return { src, pages, shortened, loading, error, retry };
}
