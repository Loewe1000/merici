// Klasseneinstellungen (Reiter „Einstellungen“): was die Kinder unter „Frei üben“ sehen (Mathe, Physik).
// Regel: src/shared/frei-ueben.ts, Server: server/class-free-practice.ts. Lädt und speichert selbst (wie ChallengePrefs).
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { apiRequest as request, errorMessage } from "@app/src/api";
import type { FreiEinstellung, FreiModus } from "../shared/frei-ueben";
import { gradeLabel } from "../shared/grades";
import { Select } from "./Select";
import { Hint } from "./layout";
import { chapterText, chapterTitle } from "./lernstand/ChapterName";
import "./frei-einstellung.css";

/** Antwort von GET/PUT /api/classes/:id/free-practice (server/class-free-practice.ts FreiUebenInfo) */
export interface FreiUebenInfo {
  einstellung: FreiEinstellung | null;
  grade: number | null;
  ownBook: number | null;
  kapitel: { key: string; number: string; title: string }[];
  zusammenfassung: string;
  /** Kapitel mit „Knobeln und Spielen“ (eigenes Buch zuerst); fehlt in Apps ohne Knobeln */
  knobelKapitel?: { key: string; book: number; number: string; title: string }[];
}

const id = (value: string) => encodeURIComponent(value);

export const freiUebenApi = {
  get: (classId: string) => request<FreiUebenInfo>("GET", `/api/classes/${id(classId)}/free-practice`),
  set: (classId: string, einstellung: FreiEinstellung | null) => request<FreiUebenInfo>("PUT", `/api/classes/${id(classId)}/free-practice`, { einstellung }),
  /** Kind: darf diese Übung frei geübt werden (oder ist sie zugewiesen)? */
  knobeln: (classId: string, kapitel: string[]) => request<FreiUebenInfo>("PUT", `/api/classes/${id(classId)}/knobeln`, { kapitel }),
  check: (blockId: string) => request<{ erlaubt: boolean }>("GET", `/api/free-practice/check/${id(blockId)}`),
};

const MODUS_OPTIONS: { value: FreiModus; label: string }[] = [
  { value: "alle", label: "Alle Jahrgänge" },
  { value: "bis-eigener", label: "Eigener und frühere Jahrgänge" },
  { value: "fruehere", label: "Frühere Jahrgänge und ausgewählte Kapitel" },
];

export function FreiUebenEinstellung({ classId, canEdit }: { classId: string; canEdit: boolean }) {
  const [info, setInfo] = useState<FreiUebenInfo | null>(null);
  const [state, setState] = useState<{ kind: "saving" | "saved" } | { kind: "error"; text: string } | null>(null);
  // schnelles Anhaken mehrerer Kapitel: jede Änderung sofort zeigen, nur die Antwort der letzten Anfrage übernehmen
  const latest = useRef(0);
  const saved = useRef<FreiUebenInfo | null>(null);
  /** zuletzt gewählte Einstellung (auch vor dem nächsten Zeichnen), damit schnelle Klicks aufeinander aufbauen */
  const wanted = useRef<FreiEinstellung | null>(null);

  useEffect(() => {
    let live = true;
    setInfo(null);
    freiUebenApi.get(classId).then((value) => { if (live) { saved.current = value; wanted.current = value.einstellung; setInfo(value); } }).catch((err) => { if (live) setState({ kind: "error", text: errorMessage(err) }); });
    return () => { live = false; };
  }, [classId]);

  async function save(next: FreiEinstellung | null) {
    const ticket = ++latest.current;
    wanted.current = next;
    setInfo((current) => (current ? { ...current, einstellung: next } : current));
    setState({ kind: "saving" });
    try {
      const value = await freiUebenApi.set(classId, next);
      if (ticket !== latest.current) return;
      saved.current = value;
      setInfo(value);
      setState({ kind: "saved" });
    } catch (err) {
      if (ticket !== latest.current) return;
      setInfo(saved.current);
      wanted.current = saved.current?.einstellung ?? null;
      setState({ kind: "error", text: errorMessage(err) });
    }
  }

  if (!info) return state?.kind === "error" ? <span className="state-error" role="alert">{state.text}</span> : <span className="muted">…</span>;
  if (!canEdit) return <span>{info.zusammenfassung}</span>;
  const modus = info.einstellung?.modus ?? "alle";
  const kapitel = info.einstellung?.kapitel ?? [];
  const toggle = (key: string) => {
    const now = wanted.current?.modus === "fruehere" ? wanted.current.kapitel ?? [] : [];
    void save({ modus: "fruehere", kapitel: now.includes(key) ? now.filter((k) => k !== key) : [...now, key] });
  };
  return (
    <div className="frei-einstellung">
      <Select<FreiModus>
        className="settings-select"
        aria-label="Selbst gewählte Übungen"
        value={modus}
        onChange={(value) => void save(value === "alle" ? { modus: "alle" } : value === "fruehere" ? { modus: "fruehere", kapitel } : { modus: value })}
        options={MODUS_OPTIONS}
      />
      {modus === "fruehere" && (info.kapitel.length > 0
        ? <span className="day-chips frei-kapitel" role="group" aria-label={`Freie Kapitel aus Klasse ${gradeLabel(info.ownBook!)}`}>
            {info.kapitel.map((ch) => {
              const on = kapitel.includes(ch.key);
              return (
                <button key={ch.key} type="button" className={"chip day-chip frei-chip" + (on ? " on" : "")} aria-pressed={on} aria-label={chapterText(ch)} title={ch.title ? chapterTitle(ch.title) : undefined} onClick={() => toggle(ch.key)}>
                  {on && <Check size={15} strokeWidth={3} aria-hidden="true" />}
                  <span className="frei-num" aria-hidden="true">{ch.number}</span>
                  {ch.title && <span className="frei-title" aria-hidden="true">{chapterTitle(ch.title)}</span>}
                </button>
              );
            })}
          </span>
        : <Hint>Für den Jahrgang der Klasse gibt es kein eigenes Buch. Frei sind nur frühere Jahrgänge.</Hint>)}
      <Hint>{info.zusammenfassung} Hausaufgaben, Pläne, Serien und freiwillige Angebote gehen immer, auch aus anderen Jahrgängen.</Hint>
      {state?.kind === "saved" && <span className="state-ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> gespeichert</span>}
      {state?.kind === "error" && <span className="state-error" role="alert">{state.text}</span>}
    </div>
  );
}

/**
 * Knobeln und Spielen (Mathe): Kapitel, deren Abschnitt „Knobeln und Spielen“ die Kinder der Klasse öffnen dürfen.
 * Eigenes Buch offen, andere Jahrgänge eingeklappt. Ohne solche Kapitel (andere Apps) zeigt die Komponente nichts.
 */
export function KnobelnEinstellung({ classId, canEdit }: { classId: string; canEdit: boolean }) {
  const [info, setInfo] = useState<FreiUebenInfo | null>(null);
  const [state, setState] = useState<{ kind: "saving" | "saved" } | { kind: "error"; text: string } | null>(null);
  const wanted = useRef<string[]>([]);
  const latest = useRef(0);
  useEffect(() => {
    let live = true;
    freiUebenApi.get(classId).then((value) => { if (live) { wanted.current = value.einstellung?.knobeln ?? []; setInfo(value); } }).catch((err) => { if (live) setState({ kind: "error", text: errorMessage(err) }); });
    return () => { live = false; };
  }, [classId]);
  if (!info) return state?.kind === "error" ? <span className="state-error" role="alert">{state.text}</span> : <span className="muted">…</span>;
  const alle = info.knobelKapitel ?? [];
  if (!alle.length) return <span className="muted">Für diese Klasse gibt es noch keine Knobelaufgaben und Spiele.</span>;
  const an = info.einstellung?.knobeln ?? [];
  const save = async (next: string[]) => {
    const ticket = ++latest.current;
    wanted.current = next;
    setInfo((cur) => (cur ? { ...cur, einstellung: { ...(cur.einstellung ?? { modus: "alle" }), knobeln: next } } : cur));
    setState({ kind: "saving" });
    try {
      const value = await freiUebenApi.knobeln(classId, next);
      if (ticket !== latest.current) return;
      setInfo(value);
      setState({ kind: "saved" });
    } catch (err) {
      if (ticket === latest.current) setState({ kind: "error", text: errorMessage(err) });
    }
  };
  const toggle = (key: string) => void save(wanted.current.includes(key) ? wanted.current.filter((k) => k !== key) : [...wanted.current, key]);
  const eigene = alle.filter((k) => k.book === info.ownBook);
  const andere = alle.filter((k) => k.book !== info.ownBook);
  const buecher = [...new Set(andere.map((k) => k.book))];
  const chips = (liste: typeof alle) => (
    <span className="day-chips frei-kapitel" role="group">
      {liste.map((ch) => {
        const on = an.includes(ch.key);
        return (
          <button key={ch.key} type="button" disabled={!canEdit} className={"chip day-chip frei-chip" + (on ? " on" : "")} aria-pressed={on} aria-label={chapterText(ch)} title={ch.title ? chapterTitle(ch.title) : undefined} onClick={() => toggle(ch.key)}>
            {on && <Check size={15} strokeWidth={3} aria-hidden="true" />}
            <span className="frei-num" aria-hidden="true">{ch.number}</span>
            {ch.title && <span className="frei-title" aria-hidden="true">{chapterTitle(ch.title)}</span>}
          </button>
        );
      })}
    </span>
  );
  return (
    <div className="frei-einstellung knobel-einstellung">
      {eigene.length > 0 && chips(eigene)}
      {buecher.map((book) => (
        <details key={book} className="knobel-buch" open={!eigene.length || andere.some((k) => k.book === book && an.includes(k.key))}>
          <summary>Klasse {gradeLabel(book)}{(() => { const n = andere.filter((k) => k.book === book && an.includes(k.key)).length; return n ? ` · ${n} frei` : ""; })()}</summary>
          {chips(andere.filter((k) => k.book === book))}
        </details>
      ))}
      <Hint>Freigeschaltete Kapitel zeigen den Kindern am Kapitelende Knobelaufgaben und Spiele. Sie zählen nicht für „sicher“.</Hint>
      {state?.kind === "saved" && <span className="state-ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> gespeichert</span>}
      {state?.kind === "error" && <span className="state-error" role="alert">{state.text}</span>}
    </div>
  );
}
