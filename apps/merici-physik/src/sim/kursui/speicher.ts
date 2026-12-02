// Verdrahtung des Fortschritts-Speichers der App. Angemeldete Kinder: Server-Speicher (serverSpeicher.ts), sobald er geladen ist.
// Gäste, Fehler beim Laden und die Zeit davor: lokal je Person im Browser (wie bisher).
import { profil } from "@schule/kern/src/shared/profil";
import { localUserKey } from "../../ui/localData";
import { lokalerSpeicher, type FortschrittSpeicher } from "./fortschritt";
import { ladeKursZustand, serverAktiv, serverSpeicher } from "./serverSpeicher";

const lokal: FortschrittSpeicher = lokalerSpeicher((kursId) => `${profil.storage.dot}.simkurs.${localUserKey()}.${kursId}`);
const server = serverSpeicher();

let ersatz: FortschrittSpeicher | null = null;
const weiche: FortschrittSpeicher = {
  lesen: (k) => (ersatz ?? (serverAktiv() ? server : lokal)).lesen(k),
  schreiben: (k, l, s) => (ersatz ?? (serverAktiv() ? server : lokal)).schreiben(k, l, s),
};
export const fortschrittSpeicher = (): FortschrittSpeicher => weiche;
/** feste Implementierung einsetzen (Selbsttest); null = Standardverhalten */
export function setzeFortschrittSpeicher(s: FortschrittSpeicher | null): void { ersatz = s; }

/** Stand und Freigaben vom Server holen (einmal je Person) */
export const ladeKurse = (): Promise<void> => ladeKursZustand(lokal);
