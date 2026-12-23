// Fortschritt in Simulations-Kursen. Reine Logik ohne React; der Speicher ist austauschbar:
//   Heute: lokal im Browser (localStorage, jeder Zugriff mit try/catch; ohne Speicher läuft alles weiter, nur ohne Merken).
//   Später (Server): eine zweite Implementierung von FortschrittSpeicher, die beim Start den Stand des Kindes lädt (`lesen` liefert aus dem Zwischenspeicher)
//   und `schreiben` an die Kurs-Aktivität (registerActivity, „Kapitel geschafft“) sendet. Die Oberfläche kennt nur die Schnittstelle, siehe speicher.ts.
import { pflichtLevel, type KursKapitel } from "../kern/kurs";

export interface LevelStand {
  geschafft: boolean;
  /** Anzahl „Prüfen“ */
  versuche: number;
  /** Anzahl aufgedeckter Tipps (0 bis 3) im besten Durchgang */
  tipps: number;
  /** Verständnisfrage richtig beantwortet */
  verstanden?: boolean;
  /** gewählte Antwort der Verständnisfrage (Index in level.verstaendnis.optionen, unabhängig von der Anzeigereihenfolge) */
  antwort?: number;
  /** ISO-Zeit der letzten Änderung */
  zuletzt: string;
}
export type KursStand = Record<string, LevelStand>;

export interface FortschrittSpeicher {
  /** Stand eines Kurses (Level-id → Stand); nie eine Ausnahme */
  lesen(kursId: string): KursStand;
  /** einen Level-Stand ablegen; nie eine Ausnahme */
  schreiben(kursId: string, levelId: string, stand: LevelStand): void;
}

export const leererStand = (): LevelStand => ({ geschafft: false, versuche: 0, tipps: 0, zuletzt: new Date().toISOString() });

/** Speicher nur im Arbeitsspeicher (Selbsttest, Gäste ohne Speicher) */
export function arbeitsspeicher(): FortschrittSpeicher {
  const daten = new Map<string, KursStand>();
  return {
    lesen: (k) => ({ ...(daten.get(k) ?? {}) }),
    schreiben: (k, l, s) => { daten.set(k, { ...(daten.get(k) ?? {}), [l]: s }); },
  };
}

type Ablage = Pick<Storage, "getItem" | "setItem">;

const istStand = (v: unknown): v is LevelStand => !!v && typeof v === "object" && typeof (v as LevelStand).geschafft === "boolean" && typeof (v as LevelStand).versuche === "number";

/** Speicher im Browser; `schluessel(kursId)` bestimmt den Eintrag (je Person getrennt, siehe speicher.ts) */
export function lokalerSpeicher(schluessel: (kursId: string) => string, ablage?: () => Ablage): FortschrittSpeicher {
  const holen = (): Ablage | null => { try { return ablage ? ablage() : localStorage; } catch { return null; } };
  return {
    lesen(kursId) {
      try {
        const roh = holen()?.getItem(schluessel(kursId));
        if (!roh) return {};
        const obj = JSON.parse(roh) as Record<string, unknown>;
        return Object.fromEntries(Object.entries(obj).filter(([, v]) => istStand(v))) as KursStand;
      } catch { return {}; }
    },
    schreiben(kursId, levelId, stand) {
      try {
        const alt = this.lesen(kursId);
        holen()?.setItem(schluessel(kursId), JSON.stringify({ ...alt, [levelId]: stand }));
      } catch { /* Speicher voll oder gesperrt: der Fortschritt wird dann nicht gemerkt */ }
    },
  };
}

/** Stand eines Levels ändern und speichern; liefert den neuen Stand. Geschafft bleibt geschafft, Tipps zählen den besten Durchgang */
export function aktualisiere(speicher: FortschrittSpeicher, kursId: string, levelId: string, aenderung: (alt: LevelStand) => Partial<LevelStand>): LevelStand {
  const alt = speicher.lesen(kursId)[levelId] ?? leererStand();
  const neu = { ...alt, ...aenderung(alt), zuletzt: new Date().toISOString() };
  if (alt.geschafft) neu.geschafft = true;
  speicher.schreiben(kursId, levelId, neu);
  return neu;
}

/** Fortschritt für Kinder: freiwillige Level zählen nicht */
export function kapitelFortschritt(kapitel: KursKapitel, stand: KursStand): { geschafft: number; gesamt: number } {
  const level = pflichtLevel(kapitel.level);
  return { geschafft: level.filter((l) => stand[l.id]?.geschafft).length, gesamt: level.length };
}

/** Erstes Pflicht-Level, das noch nicht geschafft ist (Reihenfolge der Kapitel), oder null */
export function naechstesOffenes(kapitel: KursKapitel[], stand: KursStand): { kapitel: KursKapitel; levelId: string } | null {
  for (const k of kapitel) for (const l of k.level) if (!l.zusatz && !stand[l.id]?.geschafft) return { kapitel: k, levelId: l.id };
  return null;
}

/** Nächstes Pflicht-Level nach dem angegebenen (auch über Kapitelgrenzen) oder null am Ende des Kurses */
export function folgeLevel(kapitel: KursKapitel[], levelId: string): string | null {
  const alle = kapitel.flatMap((k) => k.level);
  const i = alle.findIndex((l) => l.id === levelId);
  return i < 0 ? null : alle.slice(i + 1).find((l) => !l.zusatz)?.id ?? null;
}
