// Block „Offen“ der Startseite (Offen.tsx): aus den Zahlen die Zeilen mit Text und Ziel. Ohne React, testbar.
import type { FachRollen, VerwaltungIch } from "../../shared/verwaltung-types";
import { sichtbareFaecher } from "./rollen-logik";

export interface OffeneZahlen {
  /** offene Fälle in „Konten“, ohne die Anträge auf Klassenleitung (null: nicht zuständig oder nicht lesbar) */
  konten: number | null;
  /** Anträge auf Klassenleitung, bearbeitet nur unter „Klassenleitung“ */
  klassenleitung: number | null;
  /** Freigaben in „Rollen“ */
  rollen: number | null;
  /** alle Quellen haben geantwortet */
  vollstaendig: boolean;
}

type Seite = "konten" | "klassenleitung" | "rollen" | "faecher";
/** `faecher`: Links je Fach („Mathe 7“); bei einem einzigen Fach führt schon die Zeile dorthin */
export interface OffeneZeile { zahl: number; text: string; ziel: { seite: Seite } | { fach: string }; faecher?: { fach: string; zahl: number }[];
  /** Fächer, die gerade nicht antworten: Ihre Zahl fehlt in der Summe (nur gesetzt, wenn es solche gibt) */
  fehlt?: string[] }

type Zahlen = NonNullable<FachRollen["zahlen"]>;
/** Rückmeldungen (Meldungen, Vorschläge, Feedback) und Prüfungen mit Problem sind verschiedene Aufgaben und stehen in zwei Zeilen */
const ARTEN: { summe: (z: Zahlen) => number; eins: string; viele: string }[] = [
  { summe: (z) => z.meldungen + z.vorschlaege + z.feedback, eins: "neue Rückmeldung", viele: "neue Rückmeldungen" },
  { summe: (z) => z.pruefungen, eins: "Prüfung mit Problem", viele: "Prüfungen mit Problem" },
];

/** Fächer, deren Zahlen der Person gerade fehlen, weil das Fach nicht antwortet */
export const ausgefalleneFaecher = (ich: Pick<VerwaltungIch, "plattformAdmin" | "faecher">): string[] =>
  sichtbareFaecher(ich).filter((f) => f.status !== "ok").map((f) => f.fach);

/** Zeilen mit einer Zahl über null, in der Reihenfolge Konten, Klassenleitung, Rollen, Fächer. Die Zahlen der Fächer kommen schon mit der Sicht der Person. */
export function offeneZeilen(ich: Pick<VerwaltungIch, "plattformAdmin" | "faecher">, z: OffeneZahlen | null): OffeneZeile[] {
  const zeilen: OffeneZeile[] = [];
  const aus = ausgefalleneFaecher(ich);
  const fehlt = aus.length > 0 ? { fehlt: aus } : {};
  if (z?.konten) zeilen.push({ zahl: z.konten, text: z.konten === 1 ? "offener Fall in Konten" : "offene Fälle in Konten", ziel: { seite: "konten" } });
  if (z?.klassenleitung) zeilen.push({ zahl: z.klassenleitung, text: z.klassenleitung === 1 ? "Antrag auf Klassenleitung" : "Anträge auf Klassenleitung", ziel: { seite: "klassenleitung" } });
  if (z?.rollen) zeilen.push({ zahl: z.rollen, text: z.rollen === 1 ? "Freigabe wartet in Rollen" : "Freigaben warten in Rollen", ziel: { seite: "rollen" } });
  for (const art of ARTEN) {
    const faecher = sichtbareFaecher(ich).map((f) => ({ fach: f.fach, zahl: f.status === "ok" && f.zahlen ? art.summe(f.zahlen) : 0 })).filter((f) => f.zahl > 0);
    const n = faecher.reduce((a, f) => a + f.zahl, 0);
    if (n === 0) continue;
    const text = n === 1 ? art.eins : art.viele;
    zeilen.push(faecher.length === 1 ? { zahl: n, text, ziel: { fach: faecher[0]!.fach }, faecher, ...fehlt } : { zahl: n, text, ziel: { seite: "faecher" }, faecher, ...fehlt });
  }
  return zeilen;
}
