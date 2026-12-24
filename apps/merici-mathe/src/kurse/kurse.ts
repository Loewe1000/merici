// Kurse in Merici Mathe: Level, die aufeinander aufbauen und im Browser geprüft werden. Quelle für Kinderseite, Lehrkraftseite
// und Server-Katalog (server/course-catalog.app.ts), deshalb nur Daten: kein React, kein CSS.
// Kapitel- und Level-ids stehen in gespeicherten Freigaben und im Fortschritt: nie ändern, nur ergänzen.
import type { KinderKurs } from "@schule/kurse/src/ui/kinderkurs/kurs.ts";
import { KAPITEL, type SpielLevel } from "./term-transporter/spiel/level.js";

const TERM = "term-";
const termTransporter: KinderKurs = {
  id: "term-transporter",
  titel: "Term-Transporter",
  beschreibung: "Bau Förderbänder durch die Fabrik. Der Weg einer Zahl ist dein Term.",
  jahrgang: 7,
  gebiet: "Terme und Gleichungen",
  thema: "f7-kapitel-7",
  bild: "/kurse/term-transporter.webp",
  kapitel: KAPITEL.map((k, i) => ({ id: `${TERM}kapitel-${i + 1}`, titel: k.name, frage: k.ziel, level: k.hallen.map((l) => ({ id: TERM + l.id, titel: l.name })) })),
};

export const KURSE: readonly KinderKurs[] = [termTransporter];
export const kursVonLevel = (levelId: string): KinderKurs | undefined => KURSE.find((k) => k.kapitel.some((c) => c.level.some((l) => l.id === levelId)));

/** Level des Spiels zur id im Kurs */
export const spielLevel = (levelId: string): SpielLevel => KAPITEL.flatMap((k) => k.hallen).find((l) => TERM + l.id === levelId)!;
