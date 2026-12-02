// Anschluss der Tour an die App: Angebot beim ersten Anmelden („Kurze Tour?“ – Starten / Später / Nicht mehr fragen),
// Stand serverseitig je Kind (PUT /api/me/tour), Start jederzeit über das Kontomenü; Lehrkräfte sehen die Tour zur Ansicht
// (ohne etwas zu speichern, mit Wahl des Jahrgangs).
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import type { TourState, User } from "../../shared/api-types";
import { api } from "../../api";
import { firstName } from "@schule/kern/src/ui/common";
import { Tour } from "./Tour";
import { tourGrade } from "./tourTasks";
import "@schule/kern/src/ui/tour/tour.css";
import { profil } from "@schule/kern/src/shared/profil";

/** wie oft „Später“ höchstens wieder anbietet (je Gerät) */
const MAX_OFFERS = 3;
const offersKey = (userId: string) => `${profil.storage.dot}.tour.offers.${userId}`;
const askedKey = (userId: string) => `${profil.storage.dot}.tour.asked.${userId}`;

export function readOffers(userId: string): number {
  try { return Number(window.localStorage.getItem(offersKey(userId))) || 0; } catch { return 0; }
}
export function countOffer(userId: string) {
  try { window.localStorage.setItem(offersKey(userId), String(readOffers(userId) + 1)); } catch { /* ohne Zähler weiter */ }
}
/** in dieser Sitzung (Tab) schon gefragt? */
function askedThisSession(userId: string): boolean {
  try { return window.sessionStorage.getItem(askedKey(userId)) === "1"; } catch { return false; }
}
export function markAsked(userId: string) {
  try { window.sessionStorage.setItem(askedKey(userId), "1"); } catch { /* ok */ }
}

export function shouldOffer(user: User, tour: TourState | null | undefined): boolean {
  if (tour === "never" || tour === "done") return false;
  if (tour === "later" && readOffers(user.id) >= MAX_OFFERS) return false;
  return !askedThisSession(user.id);
}

/** Angebot als Dialog: drei Antworten, Esc = später */
export function TourOffer({ name, title, text, onStart, onLater, onNever }: { name: string; title?: string; text?: string; onStart: () => void; onLater: () => void; onNever: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return (
    <dialog ref={ref} className="tour-offer" aria-labelledby="tour-offer-title" onCancel={(event) => { event.preventDefault(); onLater(); }}>
      <span className="tour-ic" aria-hidden="true"><Sparkles size={26} /></span>
      <h2 id="tour-offer-title">{title ?? `Hallo ${name}! Kurze Tour?`}</h2>
      <p>{text ?? "In etwa 3 Minuten zeige ich dir, wie du Aufgaben findest, löst und deinen Fortschritt siehst. Du kannst jederzeit aufhören."}</p>
      <div className="tour-offer-actions">
        <button type="button" className="button primary big" onClick={onStart} autoFocus>Tour starten</button>
        <button type="button" className="button secondary" onClick={onLater}>Später</button>
      </div>
      <button type="button" className="link-button muted" onClick={onNever}>Nicht mehr fragen</button>
    </dialog>
  );
}

/** Schüler:in: Angebot (nur auf der Startseite) und Start aus dem Menü */
export function useStudentTour(user: User, onHome: boolean): { start: () => void; node: ReactNode } {
  const isStudent = user.role === "student";
  const [state, setState] = useState<TourState | null | undefined>(user.tour);
  const [offer, setOffer] = useState(false);
  const [open, setOpen] = useState(false);
  const decided = useRef(false);

  // Angebot einmal je Sitzung, sobald die Startseite steht
  useEffect(() => {
    if (!onHome || decided.current || open) return;
    decided.current = true;
    if (isStudent && shouldOffer(user, state)) { markAsked(user.id); setOffer(true); }
  }, [onHome, user, state, open, isStudent]);

  const save = useCallback((next: TourState) => {
    setState(next);
    void api.setTour(next).catch(() => { /* wird beim nächsten Mal noch einmal angeboten */ });
  }, []);

  const start = useCallback(() => { setOffer(false); setOpen(true); }, []);
  const name = firstName(user.name);
  const node = (
    <>
      {offer && (
        <TourOffer
          name={name}
          onStart={start}
          onLater={() => { countOffer(user.id); save("later"); setOffer(false); }}
          onNever={() => { save("never"); setOffer(false); }}
        />
      )}
      {open && (
        <Tour
          firstName={name}
          grade={tourGrade(user.grades)}
          onDone={() => { save("done"); setOpen(false); }}
          // „Überspringen“ wirkt wie „Später“ (Entscheidung Lehrkraft); wer schon fertig war oder „Nicht mehr fragen“ gewählt hat, bleibt dabei
          onSkip={() => { if (user.tour !== "done" && user.tour !== "never") { countOffer(user.id); save("later"); } setOpen(false); }}
        />
      )}
    </>
  );
  return { start, node };
}

/** Lehrkraft: Tour zur Ansicht (nichts wird gespeichert), Jahrgang wählbar */
export function TourPreview({ user, onClose }: { user: User; onClose: () => void }) {
  const [grade, setGrade] = useState(() => tourGrade(user.grades));
  return <Tour firstName="Mia" grade={grade} preview onGrade={setGrade} onDone={onClose} onSkip={onClose} />;
}
