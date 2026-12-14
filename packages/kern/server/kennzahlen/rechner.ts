// Eintragung der Rechenlogik für Kennzahlen-Aufträge (class-jobs.ts). Der Kern kennt die Rechner nicht selbst: Jede App (Paket 10b,
// `apps/<app>/server/kennzahlen.app.ts`) trägt ihren Rechner ein, der Rechen-Thread für Kennzahlen lädt dieses Modul beim Start
// (ClassComputeDeps.kennzahlenModul). Ohne Eintrag schlägt ein Kennzahlen-Auftrag mit einem Fehler fehl.

import type { Ctx } from "@app/server/lernstand.ts";
import type { JobEnv, KennzahlenKlassenJob, KennzahlenListenJob } from "../class-jobs.ts";

export interface KennzahlenRechner {
  /** Teilauftrag einer Fach-Klasse (Schulzahlen): JSON-Text */
  klasse(env: JobEnv, job: KennzahlenKlassenJob): string;
  /** Personenliste: je Kind ein Kontext wie kidCtx (listCtx), JSON-Text */
  liste(env: JobEnv, kontexte: Map<string, Ctx>, job: KennzahlenListenJob): string;
}

let eingetragen: KennzahlenRechner | null = null;

export function registerKennzahlenRechner(rechner: KennzahlenRechner | null): void { eingetragen = rechner; }

export function kennzahlenRechner(): KennzahlenRechner {
  if (!eingetragen) throw new Error("Kein Kennzahlen-Rechner eingetragen (registerKennzahlenRechner)");
  return eingetragen;
}
