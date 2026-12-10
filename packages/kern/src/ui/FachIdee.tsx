// „Idee für ein neues Fach“ (#/fach-idee): Lehrkräfte schlagen ein Fach vor, das es in Merici noch nicht gibt, mit Thema,
// gewünschter Übung, Beispiel und Dateien. Erreichbar von der Startseite „Fach wählen“ (apps/merici-alle/start), die auf das
// Standardfach verlinkt. Gespeichert wird wie „Aufgabentyp vorschlagen“ (POST /api/reports/suggestions, kind „suggestion“)
// mit newSubject; die Admins sehen es unter Verwaltung › Vorschläge als „Neues Fach: …“. Kinder sehen nur einen Hinweis.
// Später (Plan): ein Board, auf dem Lehrkräfte Fach-Ideen sehen und dafür stimmen.

import { useEffect, useState, type FormEvent } from "react";
import { CircleCheck, Lightbulb } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { NewSuggestion, User } from "@app/src/shared/api-types";
import { PageHead } from "./layout";
import { SuggestAttachments, useSuggestAttachments } from "./SuggestAttachments";
import { vergissFachIdee } from "./fachIdeeZiel";
import { START_URL } from "../shared/start";
import { BEGRIFF } from "../shared/begriffe";
import "./fach-idee.css";

const SUBJECT_MAX = 60;
const GRADES_MAX = 40;
const TOPIC_MAX = 120;
const COMPETENCE_MAX = 600;
const EXAMPLE_MAX = 1000;

/** Startseite „Fach wählen“ (wie „Fach wechseln“ im Kontomenü) */
const FACHWAHL = START_URL;

export function FachIdeePage({ user }: { user: User }) {
  useEffect(() => { vergissFachIdee(); }, []);
  /** „Noch eine Idee“: neues, leeres Formular (die Anhänge der letzten Idee bleiben bei ihr) */
  const [runde, setRunde] = useState(0);
  if (user.role === "student") {
    return (
      <main className="page kid-page fach-idee">
        <h1>Idee für ein neues Fach</h1>
        <p>Ideen für neue Fächer schlagen Lehrkräfte vor. Hast du eine Idee? Erzähl sie deiner Lehrkraft.</p>
        <p><a className="button secondary" href="#/">Zurück zum Üben</a></p>
      </main>
    );
  }
  return <FachIdeeForm key={runde} onAgain={() => setRunde((n) => n + 1)} />;
}

function FachIdeeForm({ onAgain }: { onAgain: () => void }) {
  const [subject, setSubject] = useState("");
  const [grades, setGrades] = useState("");
  const [topic, setTopic] = useState("");
  const [competence, setCompetence] = useState("");
  const [example, setExample] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const files = useSuggestAttachments();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const fach = subject.trim();
    if (fach.length < 3) { setProblem("Bitte das Fach angeben, zum Beispiel „Chemie“."); return; }
    if (competence.trim().length < 10) { setProblem("Bitte beschreib in ein, zwei Sätzen, welche Übung du dir vorstellst."); return; }
    if (files.uploading) { setProblem("Bitte warte, bis alle Dateien hochgeladen sind."); return; }
    if (files.failed) { setProblem("Eine Datei ließ sich nicht hochladen. Bitte entferne sie oder versuch es noch einmal."); return; }
    setProblem(null);
    setBusy(true);
    try {
      const input: NewSuggestion = {
        competence: competence.trim(),
        context: {
          topic: { newTopic: topic.trim().length >= 3 ? topic.trim() : fach },
          newSubject: fach,
          ...(grades.trim() ? { grades: grades.trim() } : {}),
          ...(example.trim() ? { example: example.trim() } : {}),
          route: "#/fach-idee",
        },
        ...(files.ids.length ? { attachmentIds: files.ids } : {}),
      };
      await apiRequest<{ ok: true; id: string }>("POST", "/api/reports/suggestions", input);
      setSent(fach);
    } catch (err) {
      setProblem(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <main className="page teacher-page fach-idee">
        <PageHead title="Idee für ein neues Fach" />
        <p className="report-thanks"><CircleCheck size={26} aria-hidden="true" /> Danke! Deine Idee für {sent} ist angekommen.</p>
        <p>Was daraus wird, siehst du unter „{BEGRIFF.meineNachrichten}“.</p>
        <div className="fach-idee-weiter">
          <button type="button" className="button secondary" onClick={onAgain}>Noch eine Idee</button>
          <a className="button secondary" href="#/rueckmeldungen">{BEGRIFF.meineNachrichten}</a>
          <a className="button primary" href={FACHWAHL}>Zur Fachauswahl</a>
        </div>
      </main>
    );
  }

  return (
    <main className="page teacher-page fach-idee">
      <PageHead title="Idee für ein neues Fach" />
      <p className="fach-idee-lead">
        <Lightbulb size={20} aria-hidden="true" />
        <span>Dein Fach fehlt noch in Merici? Schreib auf, welche Übungen deinen Klassen helfen würden. Die Idee geht an die Admins eurer Merici und hilft zu entscheiden, welches Fach als nächstes kommt.</span>
      </p>
      <form className="form suggest-form fach-idee-form" onSubmit={submit} noValidate>
        <div className="fach-idee-reihe">
          <label className="field">
            <span>Fach</span>
            <input value={subject} maxLength={SUBJECT_MAX} onChange={(event) => setSubject(event.target.value)} placeholder="z. B. Chemie" autoComplete="off" />
          </label>
          <label className="field">
            <span>Jahrgang <span className="muted">(optional)</span></span>
            <input value={grades} maxLength={GRADES_MAX} onChange={(event) => setGrades(event.target.value)} placeholder="z. B. 7 bis 9" autoComplete="off" />
          </label>
        </div>
        <label className="field">
          <span>Thema <span className="muted">(optional)</span></span>
          <input value={topic} maxLength={TOPIC_MAX} onChange={(event) => setTopic(event.target.value)} placeholder="z. B. Stoffe und ihre Eigenschaften" autoComplete="off" />
        </label>
        <label className="field">
          <span>Welche Übung stellst du dir vor?</span>
          <textarea value={competence} maxLength={COMPETENCE_MAX} rows={4} onChange={(event) => setCompetence(event.target.value)} placeholder="Was sollen die Kinder üben, und wie? Zum Beispiel: Reaktionsgleichungen ausgleichen, mit Rückmeldung, welcher Stoff noch nicht stimmt." />
        </label>
        <label className="field">
          <span>Beispielaufgabe <span className="muted">(optional)</span></span>
          <textarea value={example} maxLength={EXAMPLE_MAX} rows={3} onChange={(event) => setExample(event.target.value)} placeholder="So könnte eine Aufgabe aussehen …" />
        </label>
        <SuggestAttachments state={files} />
        {problem && <p className="report-problem" role="alert">{problem}</p>}
        <div className="dialog-actions">
          <a className="button secondary" href={FACHWAHL}>Abbrechen</a>
          <button type="submit" className="button primary" disabled={busy || files.uploading}>{busy ? "Wird gesendet …" : "Idee senden"}</button>
        </div>
      </form>
    </main>
  );
}
