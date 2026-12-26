// „Fehler melden“ in Kursen und Spielen: derselbe Dialog wie bei Aufgaben (ReportDialog), dazu die Angaben zum Nachstellen (Kurs, Level, Spielstand,
// Fenstergröße, Geräteart, Version). Der Server prüft sie und nimmt Titel und Adresse aus seinem Katalog (kern/server/reports-kurs.ts).
import { useEffect, useState } from "react";
import { KURS_STAND_MAX, type ReportGeraet, type ReportKurs, type ReportKursArt } from "../shared/reports";
import { buildInfo } from "./BuildStamp";
import { ReportDialog } from "./ReportDialog";
import type { ReportDraft } from "./reportBasis";

export interface KursStelle {
  /** Kurs (Karte in der Übersicht) */
  id: string;
  titel: string;
  level?: { id: string; titel: string };
  art: ReportKursArt;
  /** kurzer Spielstand, erst beim Öffnen gelesen */
  stand?: string;
}

export type MeldendePerson = "kind" | "lehrkraft" | "gast";

/** alles, was mitgeht (entwurf unten) */
const GESENDET = (stand: boolean) => `Text, Level${stand ? ", Spielstand" : ""}, Gerät, Bildschirmgröße und App-Version`;
const HINWEIS: Record<MeldendePerson, (stand: boolean) => string> = {
  kind: (stand) => `Deine Lehrkraft und das Team sehen: ${GESENDET(stand)}.`,
  lehrkraft: (stand) => `Das Team sieht: ${GESENDET(stand)}.`,
  gast: () => `Das Team sieht: ${GESENDET(false)}, aber nicht, wer du bist. Bitte schreib keine Namen.`,
};

/** Handy, Tablet oder Rechner: nur aus Bildschirmgröße und Art des Zeigers, ohne Browserkennung (iPads geben sich als Mac aus) */
export function geraetVon(finger: boolean, kurzeSeite: number): ReportGeraet {
  return !finger ? "rechner" : kurzeSeite < 600 ? "handy" : "tablet";
}
function geraet(): ReportGeraet {
  const finger = navigator.maxTouchPoints > 0 && window.matchMedia("(pointer: coarse)").matches;
  return geraetVon(finger, Math.min(window.screen.width, window.screen.height));
}

function entwurf(stelle: KursStelle, person: MeldendePerson): ReportDraft {
  const stand = person === "gast" ? "" : (stelle.stand ?? "").trim().slice(0, KURS_STAND_MAX);
  const kurs: ReportKurs = {
    id: stelle.id, titel: stelle.titel, art: stelle.art, ...(stelle.level ? { level: stelle.level } : {}), adresse: "",
    ...(stand ? { stand } : {}),
    fenster: { w: window.innerWidth, h: window.innerHeight }, geraet: geraet(), ...(buildInfo ? { version: buildInfo.rev } : {}),
  };
  return { blockId: null, level: null, taskKey: null, stepIndex: null, context: { state: "edit", source: "course", route: window.location.hash.slice(0, 200), kurs } };
}

const EREIGNISSE = ["keydown", "keyup", "keypress", "pointerdown", "pointermove", "pointerup", "pointercancel", "mousedown", "mousemove", "mouseup", "click", "dblclick", "wheel", "touchstart", "touchmove", "touchend", "touchcancel"];

export default function KursMelden({ stelle, person, onClose }: { stelle: KursStelle; person: MeldendePerson; onClose: () => void }) {
  const [draft] = useState(() => entwurf(stelle, person));
  // Tastatur und Zeiger gehören dem Dialog: Viele Spiele hören am Fenster mit. React hört für den Dialog an body selbst (useKursMelden) und bekommt alles.
  useEffect(() => {
    const halt = (event: Event) => event.stopPropagation();
    for (const name of EREIGNISSE) document.body.addEventListener(name, halt);
    return () => { for (const name of EREIGNISSE) document.body.removeEventListener(name, halt); };
  }, []);
  return <ReportDialog draft={draft} onClose={onClose} hinweis={HINWEIS[person](!!draft.context.kurs?.stand)} />;
}
