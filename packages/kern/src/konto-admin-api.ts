// Aufrufe der Verwaltung des Kontos (/api/konto/admin/*, Plan 3.6). Antworten laufen durch die Prüfer aus shared/konto-admin-types.ts.
import { request } from "./api-basis";
import { erzeugeStatusSpeicher } from "./shared/konto-admin-status";
import {
  liesAenderungen, liesAntraege, liesAuskunft, liesZugriffe, liesFachSuche, liesFachZuordnungen, liesFreigaben, liesGesamt, liesPersonen, liesStatus, liesVerknuepfenVorpruefung, liesVorpruefung, liesVorschlaege, liesZusammenErgebnis,
  type AenderungsZeile, type AntragZeile, type AuskunftSicht, type FachGriff, type FachPersonZeile, type FachSuchZeile, type FreigabeZeile, type KontoAdminStatus, type PersonZeile, type Seite, type VorschlagZeile, type VerknuepfenVorpruefung, type ZugriffsZeile, type ZusammenErgebnis,
  type ZusammenVorpruefung,
} from "./shared/konto-admin-types";

const enc = encodeURIComponent;

/** Parameter der Listen, die der Server begrenzt (höchstens eine Seite je Anfrage): Suche nach Namen und Beginn der Seite */
export interface ListenFilter { suche?: string; offset?: number }
export interface PersonenFilter extends ListenFilter { mehrere?: boolean; fach?: string }
const abfrage = (teile: Record<string, string | number | undefined | false>): string => {
  const paare = Object.entries(teile).filter(([, v]) => v !== undefined && v !== false && v !== "" && v !== 0).map(([k, v]) => `${k}=${enc(String(v))}`);
  return paare.length ? `?${paare.join("&")}` : "";
};
const seite = <T,>(antwort: unknown, zeilen: T[]): Seite<T> => ({ zeilen, gesamt: liesGesamt(antwort, zeilen.length) });

export interface ZusammenAngaben { a: string; b: string; rollenAusnahme?: boolean; kinderRechteBestaetigt?: boolean; trotzSperrliste?: boolean }

/** Angaben zum Verknüpfen von Hand: die beiden Fach-Personen und die ausdrücklichen Bestätigungen der Vorprüfung */
export interface VerknuepfenAngaben { a: FachGriff; b: FachGriff; rollenAusnahme?: boolean; kinderRechteBestaetigt?: boolean; trotzSperrliste?: boolean }

/** Fach-Zuordnungen eines Fachs für dessen Fach-Admins: suchen und trennen */
export interface FachZuordnungenApi {
  fachZuordnungen: (filter?: ListenFilter) => Promise<Seite<FachPersonZeile>>;
  fachTrennen: (userId: string) => Promise<{ ok: true }>;
}

/** Dieselben Aufrufe für ein genanntes Fach in der Verwaltung an der Wurzel (Basis /api/verwaltung/konto/fach) */
export function erzeugeFachZuordnungenApi(basis: string, fach: string): FachZuordnungenApi {
  const pfad = `${basis}/${enc(fach)}`;
  return {
    fachZuordnungen: async (filter = {}) => {
      const antwort = await request<unknown>("GET", `${pfad}/zuordnungen${abfrage({ suche: filter.suche?.trim(), offset: filter.offset })}`, undefined, { cache: "no-store", quiet401: true });
      return seite(antwort, liesFachZuordnungen(antwort));
    },
    fachTrennen: (userId) => request<{ ok: true }>("POST", `${pfad}/trennen`, { userId }, { quiet401: true }),
  };
}

/** Aufrufe unter einer Basis: Standard die Fach-API, die Verwaltung (Paket 17) reicht /api/verwaltung/konto/admin herein */
export function erzeugeKontoAdminApi(basis = "/api/konto/admin") {
  const lesen = <T,>(pfad: string) => request<T>("GET", `${basis}${pfad}`, undefined, { cache: "no-store", quiet401: true });
  const senden = <T,>(pfad: string, body: unknown = {}) => request<T>("POST", `${basis}${pfad}`, body, { quiet401: true });
  const api = {
  status: async (): Promise<KontoAdminStatus> => liesStatus(await lesen("/status")),

  // Fach-Admin: nur dieses Fach
  fachZuordnungen: async (filter: ListenFilter = {}): Promise<Seite<FachPersonZeile>> => {
    const antwort = await lesen(`/fach/zuordnungen${abfrage({ suche: filter.suche?.trim(), offset: filter.offset })}`);
    return seite(antwort, liesFachZuordnungen(antwort));
  },
  fachTrennen: (userId: string) => senden<{ ok: true }>("/fach/trennen", { userId }),

  // Lehrkraft: Antrag als Freitext
  antrag: (kindUserId: string, zielFach: string, text: string) => senden<{ ok: true }>("/antrag", { kindUserId, zielFach, ...(text.trim() ? { text: text.trim() } : {}) }),

  // Plattform-Admin
  personen: async (filter: PersonenFilter = {}): Promise<Seite<PersonZeile>> => {
    const antwort = await lesen(`/plattform/personen${abfrage({ mehrere: filter.mehrere && 1, fach: filter.fach, suche: filter.suche?.trim(), offset: filter.offset })}`);
    return seite(antwort, liesPersonen(antwort));
  },
  auskunft: async (person: string): Promise<AuskunftSicht | null> => liesAuskunft(await lesen(`/plattform/personen/${enc(person)}/auskunft`)),
  vorschlaege: async (): Promise<Seite<VorschlagZeile>> => {
    const antwort = await lesen("/plattform/vorschlaege");
    return seite(antwort, liesVorschlaege(antwort));
  },
  vorschlagAblehnen: (id: string) => senden<{ ok: true }>(`/plattform/vorschlaege/${enc(id)}/ablehnen`),
  /** mit den ausdrücklichen Bestätigungen (Rollen, Einzelkind-Rechte, Sperrliste), die die Vorprüfung als nötig gemeldet hat */
  vorschlagBestaetigen: async (id: string, schalter: Omit<ZusammenAngaben, "a" | "b"> = {}): Promise<ZusammenErgebnis | null> => liesZusammenErgebnis(await senden(`/plattform/vorschlaege/${enc(id)}/bestaetigen`, schalter)),
  /** Vorprüfung ohne Wirkung: was die Zusammenführung bedeutet und welche Bestätigungen sie braucht; null, wenn die Antwort nicht lesbar ist */
  zusammenVorpruefung: async (a: string, b: string): Promise<ZusammenVorpruefung | null> => liesVorpruefung(await senden("/plattform/zusammenfuehren/vorpruefung", { a, b })),
  zusammenfuehren: async (angaben: ZusammenAngaben): Promise<ZusammenErgebnis | null> => liesZusammenErgebnis(await senden("/plattform/zusammenfuehren", angaben)),
  /** Suche nach Fach-Personen eines Fachs (mindestens zwei Zeichen, höchstens eine Seite je Anfrage) für das Verknüpfen von Hand */
  fachPersonen: async (fach: string, filter: ListenFilter = {}): Promise<Seite<FachSuchZeile>> => {
    const antwort = await lesen(`/plattform/fachpersonen${abfrage({ fach, suche: filter.suche?.trim(), offset: filter.offset })}`);
    return seite(antwort, liesFachSuche(antwort));
  },
  /** Vorprüfung ohne Wirkung: wo eine Konto-Person erst entsteht und welche Bestätigungen nötig sind; null, wenn die Antwort nicht lesbar ist */
  verknuepfenVorpruefung: async (a: FachGriff, b: FachGriff): Promise<VerknuepfenVorpruefung | null> => liesVerknuepfenVorpruefung(await senden("/plattform/verknuepfen/vorpruefung", { a, b })),
  /** Fach-Personen von Hand verknüpfen (auch ohne Konto-Person); mit zwei Plattform-Admins bei heiklen Fällen nur eine Anfrage (202, wartet) */
  verknuepfen: async (angaben: VerknuepfenAngaben): Promise<ZusammenErgebnis | null> => liesZusammenErgebnis(await senden("/plattform/verknuepfen", angaben)),
  trennen: (fach: string, userId: string) => senden<{ ok: true }>("/plattform/trennen", { fach, userId }),
  sperren: (person: string) => senden<{ ok: true }>("/plattform/sperren", { person }),
  codesZurueckziehen: (person: string) => senden<{ ok: true; zurueckgezogen: number }>("/plattform/codes-zurueckziehen", { person }),
  /** mit zwei Plattform-Admins nur eine Anfrage (202, wartet), sonst sofort */
  entsperren: async (person: string): Promise<{ wartet: boolean; freigabe?: FreigabeZeile }> => {
    const antwort = await senden<Record<string, unknown>>("/plattform/entsperren", { person });
    const ergebnis = antwort.wartet === true ? liesFreigaben({ freigaben: [antwort.freigabe] })[0] : undefined;
    return { wartet: antwort.wartet === true, freigabe: ergebnis };
  },
  freigaben: async (): Promise<FreigabeZeile[]> => liesFreigaben(await lesen("/plattform/freigaben")),
  freigabeBestaetigen: (id: string) => senden<Record<string, unknown>>(`/plattform/freigaben/${enc(id)}/bestaetigen`),
  freigabeAblehnen: (id: string) => senden<{ ok: true }>(`/plattform/freigaben/${enc(id)}/ablehnen`),
  antraege: async (): Promise<Seite<AntragZeile>> => {
    const antwort = await lesen("/plattform/antraege");
    return seite(antwort, liesAntraege(antwort));
  },
  /** Zugriffsprotokoll der fachübergreifenden Ansichten (nur Plattform-Admins), 180 Tage, neueste zuerst */
  zugriffe: async (filter: { tage?: number; art?: string; lehrkraft?: string; kind?: string; offset?: number } = {}): Promise<Seite<ZugriffsZeile>> => {
    const antwort = await lesen(`/plattform/zugriffe${abfrage({ tage: filter.tage, art: filter.art, lehrkraft: filter.lehrkraft, kind: filter.kind, offset: filter.offset })}`);
    return seite(antwort, liesZugriffe(antwort));
  },
  /** Änderungen an Konten und Rechten (nur Plattform-Admins), 180 Tage, neueste zuerst */
  aenderungen: async (filter: { tage?: number; art?: string; offset?: number } = {}): Promise<Seite<AenderungsZeile>> => {
    const antwort = await lesen(`/plattform/aenderungen${abfrage({ tage: filter.tage, art: filter.art, offset: filter.offset })}`);
    return seite(antwort, liesAenderungen(antwort));
  },
  antragErledigt: (id: string) => senden<{ ok: true }>(`/plattform/antraege/${enc(id)}/erledigt`),
  antragAbgelehnt: (id: string) => senden<{ ok: true }>(`/plattform/antraege/${enc(id)}/abgelehnt`),
  };
  // Status, kurz zwischengespeichert (je Basis ein eigenes Gedächtnis)
  const statusSpeicher = erzeugeStatusSpeicher(() => api.status());
  return { ...api, gemerkterStatus: statusSpeicher.gemerkt, statusLaden: statusSpeicher.laden };
}

export type KontoAdminApi = ReturnType<typeof erzeugeKontoAdminApi>;
export const kontoAdminApi: KontoAdminApi = erzeugeKontoAdminApi();


// Status, kurz zwischengespeichert (Verhalten und Begründung: shared/konto-admin-status.ts). Das Gedächtnis endet mit dem Neuladen der Seite.
/** Zuletzt gelesener Status (auch ein älterer, nur zum sofortigen Anzeigen), oder null */
export const gemerkterStatus = kontoAdminApi.gemerkterStatus;
/** Status der Verwaltung: aus dem Gedächtnis, wenn jünger als 30 Sekunden, sonst vom Server; `neu` liest immer vom Server */
export const statusLaden = kontoAdminApi.statusLaden;
