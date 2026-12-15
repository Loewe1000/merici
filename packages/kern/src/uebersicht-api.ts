// Aufrufe der fachübergreifenden Ansichten (/api/konto/uebersicht/*, Plan 8.2 und 8.3, Paket 11). Der Server entscheidet alles (Recht, Teilstatus);
// 401 meldet den Nutzer nicht ab (quiet401): die Antworten sind 403 (Konto-Anmeldung fehlt oder ist nicht frisch, keine Berechtigung) oder 404.
// Eine Ansicht ist fertig, wenn kein Fach mehr „wird-gerechnet“ meldet; solange fragt die Oberfläche mit ?nachfrage=1 erneut (zählt nicht gegen die
// Drosselung und steht nicht im Zugriffsprotokoll).
import { ApiError, request } from "./api-basis";
import type { ElternabendAntwort, GespraechsbogenAntwort, KindGesamt, KlasseGesamt, MeineUebersicht, SchuleGesamt, UebersichtFach } from "./shared/kennzahlen";

const enc = encodeURIComponent;

/** Was ein Fehler der Ansichten für die Oberfläche bedeutet (ohne Fachwörter der Technik) */
export type UebersichtFehlerArt = "anmeldung" | "keine-berechtigung" | "nicht-gefunden" | "gedrosselt" | "nicht-erreichbar" | "sonst";

export function fehlerArt(fehler: unknown): UebersichtFehlerArt {
  if (!(fehler instanceof ApiError)) return "sonst";
  const code = typeof fehler.body?.code === "string" ? fehler.body.code : "";
  if (code === "konto-anmeldung" || code === "konto-frisch") return "anmeldung";
  if (fehler.status === 403) return "keine-berechtigung";
  if (fehler.status === 404 && !fehler.offline) return "nicht-gefunden";
  if (fehler.status === 429) return "gedrosselt";
  if (fehler.offline || fehler.status === 0 || fehler.status === 503) return "nicht-erreichbar";
  return "sonst";
}

/** Zähler der Wartezeit in Sekunden bei 429 (Server-Antwort), sonst 5 */
export const wartezeitSek = (fehler: unknown): number => (fehler instanceof ApiError && typeof fehler.body?.retryAfter === "number" ? fehler.body.retryAfter : 5);

/** Läuft in mindestens einem Fach noch die Berechnung? Dann fragt die Oberfläche erneut. */
export const wirdGerechnet = (faecher: readonly Pick<UebersichtFach, "status">[]): boolean => faecher.some((f) => f.status === "wird-gerechnet");

/** Aufrufe unter einer Basis: Standard die Fach-API, die Verwaltung (Paket 17.4) reicht /api/verwaltung/uebersicht herein */
export function erzeugeUebersichtApi(BASIS = "/api/konto/uebersicht") {
  const lesen = <T,>(pfad: string, signal?: AbortSignal) => request<T>("GET", `${BASIS}${pfad}`, undefined, { cache: "no-store", quiet401: true, signal });
  return {
  /**
   * Was die Lehrkraft sehen darf; `null`, wenn nichts (Kind-Sitzung, nicht eingerichtet). Eine fehlende frische Konto-Anmeldung wirft (Art „anmeldung“).
   * `zahlen`: Kinderzahl und Fächer der eigenen Klassen (nur die Auswahlseite, nicht der Menüeintrag).
   */
  meine: async (signal?: AbortSignal, zahlen = false): Promise<MeineUebersicht | null> => {
    try {
      return await lesen<MeineUebersicht>(zahlen ? "/meine?zahlen=1" : "/meine", signal);
    } catch (fehler) {
      if (fehler instanceof DOMException && fehler.name === "AbortError") throw fehler;
      const art = fehlerArt(fehler);
      if (art === "keine-berechtigung" || art === "nicht-gefunden") return null;
      throw fehler;
    }
  },
  klasse: (gruppenKey: string, nachfrage = false, signal?: AbortSignal) => lesen<KlasseGesamt>(`/klasse/${enc(gruppenKey)}${nachfrage ? "?nachfrage=1" : ""}`, signal),
  kind: (personId: string, nachfrage = false, signal?: AbortSignal) => lesen<KindGesamt>(`/kind/${enc(personId)}${nachfrage ? "?nachfrage=1" : ""}`, signal),
  kindEinesFachs: (fach: string, userId: string, nachfrage = false, signal?: AbortSignal) => lesen<KindGesamt>(`/kind-fach/${enc(fach)}/${enc(userId)}${nachfrage ? "?nachfrage=1" : ""}`, signal),
  /** Schulübersicht über alle Fächer (Recht `schulzahlen` oder Plattform-Admin) */
  schule: (nachfrage = false, signal?: AbortSignal) => lesen<SchuleGesamt>(`/schule${nachfrage ? "?nachfrage=1" : ""}`, signal),
  /**
   * Daten der Gesprächsbögen für 1 bis 60 Kinder einer Klasse (Zeilenschlüssel der Matrix). Nur mit der Basis der Verwaltung, sonst 404. `nachfrage` gilt nur
   * mit derselben Klasse und derselben Auswahl, sonst zählt der Aufruf wie ein neuer.
   */
  bogen: (gruppenKey: string, kinder: readonly string[], nachfrage = false, signal?: AbortSignal) =>
    request<GespraechsbogenAntwort>("POST", `${BASIS}/bogen${nachfrage ? "?nachfrage=1" : ""}`, { gruppenKey, kinder }, { cache: "no-store", quiet401: true, signal }),
  /** Klassenblatt für den Elternabend: ohne Namen, kleine Zahlen schon verdeckt. Nur mit der Basis der Verwaltung, sonst 404. */
  elternabend: (gruppenKey: string, nachfrage = false, signal?: AbortSignal) => lesen<ElternabendAntwort>(`/klasse/${enc(gruppenKey)}/elternabend${nachfrage ? "?nachfrage=1" : ""}`, signal),
  /** Adressen der Exporte (CSV oder XLSX); `pseudo`: Nummern statt Namen */
  exportAdresse: {
    schule: (format: "csv" | "xlsx", pseudo: boolean) => `${BASIS}/schule/export?format=${format}${pseudo ? "&pseudo=1" : ""}`,
    klasse: (gruppenKey: string, format: "csv" | "xlsx", pseudo: boolean) => `${BASIS}/klasse/${enc(gruppenKey)}/export?format=${format}${pseudo ? "&pseudo=1" : ""}`,
  },
  /** Der Klick auf „Drucken“ zählt im Zugriffsprotokoll (Art „druck“); ein Fehler hält das Drucken nie auf */
  druck: (gegenstand: { gegenstand: "schule" } | { gegenstand: "klasse"; gruppenKey: string } | { gegenstand: "kind"; personId: string } | { gegenstand: "kind-fach"; fach: string; userId: string }): Promise<unknown> =>
    request<{ ok: true }>("POST", `${BASIS}/druck`, gegenstand, { quiet401: true }).catch(() => undefined),
  /** „Verknüpfung vorschlagen“: Freitext-Antrag an die Plattform-Admins */
  vorschlagen: (gruppenKey: string, fach: string, kindId: string, text: string) => request<{ ok: true }>("POST", `${BASIS}/vorschlag`, { gruppenKey, fach, kindId, text }, { quiet401: true }),
  };
}

export type UebersichtApi = ReturnType<typeof erzeugeUebersichtApi>;
export const uebersichtApi: UebersichtApi = erzeugeUebersichtApi();
