// Karten „Test: …“ für die Startseite des Kindes (gebündelt über GET /api/home-cards): Startcode eingeben und starten, „Abgegeben“, nach der
// Freigabe das Ergebnis (Prozent, je Aufgabe Punkte und Begründung). Ohne Tests erscheint nichts.
// Einbindung: <ExamCards /> in die Startseite der Kinder (StudentHome); braucht den ExamGate darüber (Start → Testseite).
import "@schule/kern/src/ui/skeleton.css";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ClipboardCheck, Clock, ListChecks } from "lucide-react";
import { Dialog } from "@schule/kern/src/ui/common";
import type { StudentExamCard, StudentExamResult, StudentExamRun } from "../../shared/exam-types";
import { errorMessage } from "../../api";
import { examApi } from "../../api-exam";
import { reloadHomeCards, useHomeCards, useHomeCardsSettled } from "@schule/kern/src/ui/challenge/homeCards";
import { HomeCardPlaceholders } from "@schule/kern/src/ui/KidHomeSkeleton";
import { ExamResultTask } from "./ExamResultTask";
import { useExam } from "./ExamGate";
import "./exam.css";

const countText = (count: number) => (count === 1 ? "1 Aufgabe" : `${count} Aufgaben`);
const pointsText = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");

/**
 * Karten „Test: …“. cards = Karten von außen (Vorschau der Lehrkraft): dann kein Abruf und kein Takt; readOnly schaltet
 * Startcode und Startknopf aus.
 */
export function ExamCards({ cards: given, readOnly = false }: { cards?: unknown[]; readOnly?: boolean } = {}) {
  const { start, version } = useExam();
  // gebündelt mit Challenges und Duellen (GET /api/home-cards, ein Abruf alle 60 s und beim Sichtbarwerden)
  const fromStore = useHomeCards(given === undefined);
  const cards = (given ?? fromStore.exams) as StudentExamCard[];
  const settled = useHomeCardsSettled(undefined, given === undefined);
  const [resultOf, setResultOf] = useState<StudentExamCard | null>(null);

  const load = useCallback(() => { if (given === undefined) void reloadHomeCards(); }, [given]);
  // nach jedem Test sofort neu (Abgabe, Ende), sonst nur im Takt der Startseite
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    load();
  }, [load, version]);

  // Tests, bei denen das Kind nicht mitgeschrieben hat, sind nicht interessant (freigegeben ohne Versuch)
  const shown = cards.filter((card) => !(card.state === "released" && card.attempt === "none"));
  if (!settled) return <HomeCardPlaceholders kind="exams" />;
  if (shown.length === 0) return null;
  return (
    <section className="exam-cards sk-reveal" aria-label="Tests">
      {shown.map((card) => <ExamCard key={card.id} card={card} readOnly={readOnly} onStart={start} onResult={() => setResultOf(card)} onChanged={load} />)}
      {resultOf && <ResultDialog card={resultOf} onClose={() => setResultOf(null)} />}
    </section>
  );
}

function ExamCard({ card, readOnly = false, onStart, onResult, onChanged }: { card: StudentExamCard; readOnly?: boolean; onStart(run: StudentExamRun): void; onResult(): void; onChanged(): void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const begin = async (event?: FormEvent) => {
    event?.preventDefault();
    if (busy) return;
    if (card.needsCode && card.attempt === "none" && code.length < 4) { setError("Gib den Code von der Tafel ein."); return; }
    setBusy(true);
    setError(null);
    try {
      // läuft der Versuch schon, geht es mit dem gespeicherten Stand weiter (kein Code nötig)
      onStart(card.attempt === "running" ? await examApi.run(card.id) : await examApi.start(card.id, card.needsCode ? code : undefined));
    } catch (problem) {
      setError(errorMessage(problem));
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const meta = [countText(card.count), card.minutes ? `${card.minutes} Minuten` : null].filter(Boolean).join(" · ");

  if (card.state === "released" && card.attempt !== "none") {
    return (
      <article className="exam-card released">
        <span className="exam-card-icon" aria-hidden="true"><ClipboardCheck size={26} /></span>
        <div className="exam-card-body">
          <h2 className="exam-card-title">Test: {card.title}</h2>
          {card.result
            ? <p className="exam-card-result"><strong>{card.result.percent} %</strong> <span className="muted">({pointsText(card.result.points)} von {pointsText(card.result.maxPoints)} Punkten)</span></p>
            : <p className="muted">Dein Ergebnis ist da.</p>}
        </div>
        <button type="button" className="button secondary" onClick={onResult}><ListChecks size={20} aria-hidden="true" /> Ergebnis ansehen</button>
      </article>
    );
  }

  if (card.attempt === "submitted") {
    return (
      <article className="exam-card submitted">
        <span className="exam-card-icon ok" aria-hidden="true"><Check size={26} strokeWidth={3} /></span>
        <div className="exam-card-body">
          <h2 className="exam-card-title">Test: {card.title}</h2>
          <p className="exam-card-state">Abgegeben</p>
          <p className="muted">Deine Lehrkraft schaut ihn sich an.</p>
        </div>
      </article>
    );
  }

  if (readOnly) {
    // Vorschau: der Test ist offen, gestartet wird hier nicht
    return (
      <article className="exam-card open">
        <span className="exam-card-icon" aria-hidden="true"><Clock size={26} /></span>
        <div className="exam-card-body">
          <h2 className="exam-card-title">Test: {card.title}</h2>
          <p className="muted">{meta}</p>
          <p className="exam-card-note">Noch nicht begonnen. In der Vorschau startet kein Test.</p>
        </div>
      </article>
    );
  }

  return (
    <article className="exam-card open">
      <span className="exam-card-icon" aria-hidden="true"><Clock size={26} /></span>
      <form className="exam-card-body" onSubmit={begin}>
        <h2 className="exam-card-title">Test: {card.title}</h2>
        <p className="muted">{meta}</p>
        {card.attempt === "running" ? (
          <p className="exam-card-note">Du hast schon angefangen.</p>
        ) : card.needsCode && (
          <label className="exam-code">
            <span>Code</span>
            <input
              value={code}
              onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 4)); setError(null); }}
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]*"
              maxLength={4}
              placeholder="0000"
              aria-label="Startcode"
              aria-invalid={error ? true : undefined}
            />
          </label>
        )}
        {error && <p className="exam-card-error" role="alert">{error}</p>}
        <button type="submit" className="button primary big exam-start" disabled={busy}>
          {card.attempt === "running" ? "Weitermachen" : "Test starten"}
        </button>
      </form>
    </article>
  );
}

function ResultDialog({ card, onClose }: { card: StudentExamCard; onClose: () => void }) {
  const [result, setResult] = useState<StudentExamResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    examApi.result(card.id).then((value) => { if (alive) setResult(value); }, (problem) => { if (alive) setError(errorMessage(problem)); });
    return () => { alive = false; };
  }, [card.id]);
  return (
    <Dialog title={`Test: ${card.title}`} onClose={onClose} actions={<button type="button" className="button primary" onClick={onClose} data-autofocus>Schließen</button>}>
      {error && <p className="exam-card-error" role="alert">{error}</p>}
      {!result && !error && <p className="muted">Einen Moment …</p>}
      {result && (
        <div className="exam-result">
          <p className="exam-result-total"><strong>{result.percent} %</strong> <span className="muted">({pointsText(result.points)} von {pointsText(result.maxPoints)} Punkten)</span></p>
          <ul className="exam-result-list">
            {result.items.map((item, index) => (
              <ResultItem key={index} index={index} item={item} />
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  );
}

function ResultItem({ index, item }: { index: number; item: StudentExamResult["items"][number] }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={"exam-result-item" + (item.points >= item.maxPoints ? " full" : "")}>
      <button type="button" className="exam-result-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <strong>Aufgabe {index + 1}</strong>
        <span>{pointsText(item.points)} von {pointsText(item.maxPoints)} Punkten</span>
        <span className="exam-result-more">{open ? "Zuklappen" : "Ansehen"}</span>
      </button>
      {item.note && <p className="exam-result-note">{item.note}</p>}
      {open && <ExamResultTask task={item.task} answer={item.answer} />}
    </li>
  );
}
