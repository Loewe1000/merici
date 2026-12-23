// „Übung vorschlagen“ (nur Lehrkräfte): Thema aus dem Katalog (Buch → Kapitel → Abschnitt) oder neues Thema, was geübt
// werden soll, optional Beispielaufgabe und Dateien (PDF, Bilder: kern/src/ui/SuggestAttachments.tsx). Landet bei den Admins unter „Rückmeldungen → Vorschläge“.
import { useState, type FormEvent } from "react";
import { CircleCheck, Lightbulb } from "lucide-react";
import { books, chapterIsDraft, draftsVisible } from "../content";
import type { SuggestionContext } from "../shared/api-types";
import { api, errorMessage } from "../api";
import { Dialog } from "@schule/kern/src/ui/common";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { Select } from "@schule/kern/src/ui/Select";
import { profil } from "@schule/kern/src/shared/profil";
import { SuggestAttachments, useSuggestAttachments } from "@schule/kern/src/ui/SuggestAttachments";

export interface TopicPreset { bookId?: string | null; chapterId?: string | null; sectionId?: string | null }

/** Knopf + Dialog; preset wählt Buch/Kapitel/Abschnitt vor (z. B. auf der Seite eines Blocks) */
export function SuggestButton({ preset, fromBlockId, className = "button secondary small", label = "Übung vorschlagen" }: {
  preset?: TopicPreset;
  fromBlockId?: string;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className + " suggest-button"} onClick={() => setOpen(true)}>
        <Lightbulb size={18} aria-hidden="true" /> {label}
      </button>
      {open && <SuggestDialog preset={preset} fromBlockId={fromBlockId} onClose={() => setOpen(false)} />}
    </>
  );
}

export function SuggestDialog({ preset, fromBlockId, onClose }: { preset?: TopicPreset; fromBlockId?: string; onClose: () => void }) {
  const [bookId, setBookId] = useState<string>(preset?.bookId ?? books[0]?.id ?? "");
  const [chapterId, setChapterId] = useState<string>(preset?.chapterId ?? "");
  const [sectionId, setSectionId] = useState<string>(preset?.sectionId ?? "");
  const [isNew, setIsNew] = useState(false);
  const [newTopic, setNewTopic] = useState("");
  const [competence, setCompetence] = useState("");
  const [example, setExample] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const files = useSuggestAttachments();
  useUngespeichert(!sent && (competence + example + newTopic).trim() !== "", "Der Vorschlag für einen Aufgabentyp ist noch nicht gesendet und geht verloren.");
  /** Abbrechen: schon hochgeladene Dateien wieder löschen */
  const cancel = () => { if (!sent) files.discard(); onClose(); };

  const book = books.find((item) => item.id === bookId) ?? null;
  const chapter = book?.chapters.find((item) => item.id === chapterId) ?? null;
  const section = chapter?.sections.find((item) => item.id === sectionId) ?? null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    let topic: SuggestionContext["topic"];
    if (isNew) {
      if (newTopic.trim().length < 3) { setProblem("Bitte das neue Thema kurz benennen."); return; }
      topic = { newTopic: newTopic.trim() };
    } else {
      if (!book || !chapter) { setProblem("Bitte Kapitel wählen, oder „Neues Thema“."); return; }
      const label = [book.title, `Kapitel ${chapter.number} ${chapter.title}`, section ? `${section.number} ${section.title}`.trim() : null].filter(Boolean).join(" · ");
      topic = { bookId: book.id, chapterId: chapter.id, sectionId: section?.id ?? null, label };
    }
    if (competence.trim().length < 10) { setProblem("Bitte beschreib in ein, zwei Sätzen, was geübt werden soll."); return; }
    if (files.uploading) { setProblem("Bitte warte, bis alle Dateien hochgeladen sind."); return; }
    if (files.failed) { setProblem("Eine Datei ließ sich nicht hochladen. Bitte entferne sie oder versuch es noch einmal."); return; }
    setProblem(null);
    setBusy(true);
    try {
      await api.sendSuggestion({
        competence: competence.trim(),
        context: { topic, ...(example.trim() ? { example: example.trim() } : {}), ...(fromBlockId ? { fromBlockId } : {}), route: window.location.hash.slice(0, 200) },
        ...(files.ids.length ? { attachmentIds: files.ids } : {}),
      });
      setSent(true);
    } catch (err) {
      setProblem(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Dialog title="Vorschlag gesendet" onClose={onClose} actions={<button type="button" className="button primary" onClick={onClose}>Schließen</button>}>
        <p className="report-thanks"><CircleCheck size={26} aria-hidden="true" /> Danke! Der Vorschlag ist angekommen.</p>
      </Dialog>
    );
  }

  return (
    <Dialog title="Übung vorschlagen" onClose={cancel} wide>
      <form className="form suggest-form" onSubmit={submit} noValidate>
        <p>Welche Übung fehlt? Der Vorschlag geht an die Admins von {profil.name}.</p>
        <fieldset className="field">
          <legend>Thema</legend>
          <div className="segmented suggest-topic-mode" role="group" aria-label="Thema">
            <button type="button" className={!isNew ? "selected" : ""} aria-pressed={!isNew} onClick={() => setIsNew(false)}>Aus dem Katalog</button>
            <button type="button" className={isNew ? "selected" : ""} aria-pressed={isNew} onClick={() => setIsNew(true)}>Neues Thema</button>
          </div>
          {isNew ? (
            <input value={newTopic} maxLength={120} onChange={(event) => setNewTopic(event.target.value)} placeholder="z. B. Schleifen mit Zähler" aria-label="Neues Thema" />
          ) : (
            <div className="suggest-topic">
              {books.length > 1 && (
                <Select
                  aria-label="Buch"
                  value={bookId}
                  onChange={(value) => { setBookId(value); setChapterId(""); setSectionId(""); }}
                  options={books.map((item) => ({ value: item.id, label: item.title }))}
                />
              )}
              <Select
                aria-label="Kapitel"
                value={chapterId === "" ? null : chapterId}
                placeholder="Kapitel wählen …"
                onChange={(value) => { setChapterId(value); setSectionId(""); }}
                options={(book?.chapters ?? []).filter((item) => !chapterIsDraft(item) || draftsVisible()).map((item) => ({ value: item.id, label: `${item.number} ${item.title}` }))}
              />
              <Select
                aria-label="Abschnitt (optional)"
                value={sectionId}
                disabled={!chapter}
                onChange={setSectionId}
                options={[{ value: "", label: "Abschnitt (optional)" }, ...(chapter?.sections ?? []).map((item) => ({ value: item.id, label: `${item.number} ${item.title}`.trim() }))]}
              />
            </div>
          )}
        </fieldset>
        <label className="field">
          <span>Was soll geübt werden?</span>
          <textarea value={competence} maxLength={600} rows={3} onChange={(event) => setCompetence(event.target.value)} placeholder="Kompetenz in 1–2 Sätzen, z. B. „Die Kinder erkennen, welche Schritte sich in einer Schleife wiederholen.“" />
        </label>
        <label className="field">
          <span>Beispielaufgabe <span className="muted">(optional)</span></span>
          <textarea value={example} maxLength={1000} rows={3} onChange={(event) => setExample(event.target.value)} placeholder="So könnte eine Aufgabe aussehen …" />
        </label>
        <SuggestAttachments state={files} />
        {problem && <p className="report-problem" role="alert">{problem}</p>}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={cancel}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={busy || files.uploading}>{busy ? "Wird gesendet …" : "Vorschlag senden"}</button>
        </div>
      </form>
    </Dialog>
  );
}
