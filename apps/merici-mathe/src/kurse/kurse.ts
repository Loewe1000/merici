// Kurse in Merici Mathe: Level, die aufeinander aufbauen und im Browser geprüft werden. Quelle für Kinderseite, Lehrkraftseite
// und Server-Katalog (server/course-catalog.app.ts), deshalb nur Daten: kein React, kein CSS.
// Kapitel- und Level-ids stehen in gespeicherten Freigaben und im Fortschritt: nie ändern, nur ergänzen.
import type { KinderKurs } from "@schule/kurse/src/ui/kinderkurs/kurs.ts";
import { KAPITEL, type SpielLevel } from "./term-transporter/spiel/level.js";
import { SPIELE, lernspielLevel } from "./spielwerk/spiele.ts";
import { STUFENSPIELE, stufenText } from "./stufenspiele/stufenspiele.ts";
import { BAHNEN, KAPITEL as BAHN_KAPITEL, type Bahn } from "./murmelbahn/spiel/level.js";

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

// Die Murmelbahn ist ein Spiel, aber je Funktionstyp ein eigener Kurs: So steht jeder im passenden Jahrgang und Kapitel
const murmelbahn = (art: keyof typeof BAHN_KAPITEL, kurs: Omit<KinderKurs, "id" | "bild" | "kapitel">): KinderKurs => ({
  id: `murmelbahn-${art}`,
  bild: `/kurse/murmelbahn-${art}.webp`,
  kapitel: BAHN_KAPITEL[art].map((k, i) => ({
    id: `murmel-${art}-kapitel-${i + 1}`, titel: k.name, frage: k.ziel,
    level: k.bahnen.map((b) => ({ id: b.id, titel: b.name, ...(b.zufall ? { zusatz: true } : {}) })),
  })),
  ...kurs,
});

export const KURSE: readonly KinderKurs[] = [
  termTransporter,
  murmelbahn("geraden", {
    titel: "Murmelbahn: Geraden", beschreibung: "Bau aus Geraden eine Bahn, lass die Murmel rollen und sammle alle Sterne ein.",
    jahrgang: 8, gebiet: "Funktionen", thema: "k8-kapitel-4",
  }),
  murmelbahn("parabeln", {
    titel: "Murmelbahn: Parabeln", beschreibung: "Parabeln als Schüssel, Schanze und Achterbahn: Sammle mit der Murmel alle Sterne ein.",
    jahrgang: 9, gebiet: "Funktionen", thema: "k9-kapitel-3",
  }),
  murmelbahn("kurven", {
    titel: "Murmelbahn: Exponential und Sinus", beschreibung: "Steile Rutschen und lange Wellen: Sammle mit der Murmel alle Sterne ein.",
    jahrgang: 10, gebiet: "Funktionen", thema: "k10-kapitel-3",
  }),
  murmelbahn("tangenten", {
    titel: "Murmelbahn: Tangenten", beschreibung: "Bau an eine Kurve eine Rampe an, die ohne Knick weiterführt. Dafür brauchst du die Ableitung.",
    jahrgang: 11, gebiet: "Funktionen", thema: "k11-kapitel-4",
  }),
  ...SPIELE,
  ...STUFENSPIELE,
];
export const kursVonLevel = (levelId: string): KinderKurs | undefined => KURSE.find((k) => k.kapitel.some((c) => c.level.some((l) => l.id === levelId)));

/** Bahn der Murmelbahn zur id im Kurs */
export const bahnVon = (levelId: string): Bahn => BAHNEN.find((b) => b.id === levelId)!;
/** Aufgabe und Tipp eines Levels als reiner Text (Server-Katalog). Bahnen setzen Variablen in Sternchen: *x*, *x0* */
export function levelText(levelId: string): { text: string; tipp: string } {
  const { text, tipp } = lernspielLevel(levelId) ?? stufenText(levelId) ?? (levelId.startsWith(TERM) ? spielLevel(levelId) : bahnVon(levelId));
  const schlicht = (s: string) => s.replace(/\*(\w)(0?)\*/g, (_, b: string, i: string) => b + (i && "₀"));
  return { text: schlicht(text), tipp: schlicht(tipp) };
}
/** Level des Term-Transporters zur id im Kurs */
export const spielLevel = (levelId: string): SpielLevel => KAPITEL.flatMap((k) => k.hallen).find((l) => TERM + l.id === levelId)!;
