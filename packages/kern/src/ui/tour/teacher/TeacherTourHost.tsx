// Anschluss der Lehrkräfte-Touren an die App: Angebot der Basis-Tour beim ersten Anmelden (Starten / Später / Nicht mehr
// fragen, Stand serverseitig je Lehrkraft), Start jeder Tour per Ereignis (Seite „Touren“, „?“ an den Seiten), „gesehen“
// je Tour geräteübergreifend auf dem Server (user.toursSeen), localStorage nur als Zwischenspeicher. „Überspringen“ wirkt wie „Später“.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { TourState, User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { navigate } from "@app/src/ui/router";
import { countOffer, markAsked, shouldOffer, TourOffer, TourPreview } from "@app/src/ui/tour/StudentTour";
import { TeacherTour } from "./TeacherTour";
import { OPEN_EVENT } from "./help";
import { BASIS_ID, tourById } from "@app/src/ui/tour/teacher/tours";
import { profil } from "../../../shared/profil";

const SEEN_EVENT = `${profil.storage.dash}-tour-seen`;
const seenKey = (userId: string) => `${profil.storage.dot}.tours.seen.${userId}`;

function readLocalSeen(userId: string): string[] {
  try { return JSON.parse(window.localStorage.getItem(seenKey(userId)) ?? "[]") as string[]; } catch { return []; }
}
function markSeen(userId: string, id: string) {
  const local = readLocalSeen(userId);
  if (!local.includes(id)) {
    try { window.localStorage.setItem(seenKey(userId), JSON.stringify([...local, id])); } catch { /* ohne Zwischenspeicher weiter */ }
  }
  window.dispatchEvent(new Event(SEEN_EVENT));
  void api.markTourSeen(id).catch(() => { /* bleibt auf diesem Gerät gemerkt */ });
}
export function useSeen(user: User): string[] {
  const merged = () => [...new Set([...(user.toursSeen ?? []), ...readLocalSeen(user.id)])];
  const [seen, setSeen] = useState(merged);
  useEffect(() => {
    const update = () => setSeen(merged());
    update();
    window.addEventListener(SEEN_EVENT, update);
    return () => window.removeEventListener(SEEN_EVENT, update);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, user.toursSeen]);
  return seen;
}

export function useTeacherTour(user: User, onHome: boolean): ReactNode {
  const [state, setState] = useState<TourState | null | undefined>(user.tour);
  const [offer, setOffer] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [decided, setDecided] = useState(false);

  useEffect(() => {
    if (!onHome || decided || active) return;
    setDecided(true);
    if (shouldOffer(user, state)) { markAsked(user.id); setOffer(true); }
  }, [onHome, decided, active, user, state]);

  const save = useCallback((next: TourState) => {
    setState(next);
    void api.setTour(next).catch(() => { /* wird beim nächsten Mal noch einmal angeboten */ });
  }, []);

  useEffect(() => {
    const onOpen = (event: Event) => { setOffer(false); setActive(String((event as CustomEvent).detail)); };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const tour = active && active !== "schueler" ? tourById(active) : null;
  return (
    <>
      {offer && (
        <TourOffer
          name={user.name}
          title={`Kurze Tour durch ${profil.name}?`}
          text="In etwa 3 Minuten: was es gibt und wie Aufgaben zur Klasse kommen. Weitere Anleitungen findest du jederzeit unter „Touren“ im Kontomenü."
          onStart={() => { setOffer(false); setActive(BASIS_ID); }}
          onLater={() => { countOffer(user.id); save("later"); setOffer(false); }}
          onNever={() => { save("never"); setOffer(false); }}
        />
      )}
      {tour && (
        <TeacherTour
          key={tour.id}
          tour={tour}
          onDone={() => { markSeen(user.id, tour.id); if (tour.id === BASIS_ID) save("done"); setActive(null); }}
          // „Überspringen“ wirkt wie „Später“; wer fertig war oder „Nicht mehr fragen“ gewählt hat, bleibt dabei
          onSkip={() => { if (tour.id === BASIS_ID && state !== "done" && state !== "never") { countOffer(user.id); save("later"); } setActive(null); }}
          onGoto={(target) => { markSeen(user.id, tour.id); if (tour.id === BASIS_ID) save("done"); setActive(null); navigate(target); }}
        />
      )}
      {active === "schueler" && <TourPreview user={user} onClose={() => { markSeen(user.id, "schueler"); setActive(null); }} />}
    </>
  );
}
