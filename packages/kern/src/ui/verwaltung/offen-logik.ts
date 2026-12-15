// Block „Offen“ der Startseite (Offen.tsx): aus den Zahlen die Zeilen mit Text und Ziel. Ohne React, testbar.
import type { FachRollen, VerwaltungIch } from "../../shared/verwaltung-types";
import { sichtbareFaecher } from "./rollen-logik";

export interface OffeneZahlen {
  /** offene Fälle in „Konten“ (null: nicht zuständig oder nicht lesbar) */
  konten: number | null;
  /** Freigaben in „Rollen“ */
  rollen: number | null;
  /** alle Quellen haben geantwortet */
  vollstaendig: boolean;
}

export interface OffeneZeile { zahl: number; text: string; meta?: string; ziel: { seite: "konten" | "rollen" | "faecher" } | { fach: string } }

const summe = (f: FachRollen): number => (f.status === "ok" && f.zahlen ? f.zahlen.meldungen + f.zahlen.vorschlaege + f.zahlen.feedback + f.zahlen.pruefungen : 0);

/** Zeilen mit einer Zahl über null, in der Reihenfolge Konten, Rollen, Fächer. Die Zahlen der Fächer kommen schon mit der Sicht der Person. */
export function offeneZeilen(ich: Pick<VerwaltungIch, "plattformAdmin" | "faecher">, z: OffeneZahlen | null, name: (fach: string) => string): OffeneZeile[] {
  const zeilen: OffeneZeile[] = [];
  if (z?.konten) zeilen.push({ zahl: z.konten, text: z.konten === 1 ? "offener Fall in Konten" : "offene Fälle in Konten", ziel: { seite: "konten" } });
  if (z?.rollen) zeilen.push({ zahl: z.rollen, text: z.rollen === 1 ? "Freigabe wartet in Rollen" : "Freigaben warten in Rollen", ziel: { seite: "rollen" } });
  const faecher = sichtbareFaecher(ich).map((f) => ({ fach: f.fach, n: summe(f) })).filter((f) => f.n > 0);
  const n = faecher.reduce((a, f) => a + f.n, 0);
  if (n > 0) {
    zeilen.push({
      zahl: n, text: n === 1 ? "Rückmeldung oder Prüfung in den Fächern" : "Rückmeldungen und Prüfungen in den Fächern",
      meta: faecher.map((f) => `${name(f.fach)} ${f.n}`).join(", "), ziel: faecher.length === 1 ? { fach: faecher[0]!.fach } : { seite: "faecher" },
    });
  }
  return zeilen;
}
