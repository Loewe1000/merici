// Aufrufe der Klassenleitung (/api/konto/klassenlehrkraft/*, Plan 8.1, Paket 9). Antworten laufen durch die Prüfer aus
// shared/konto-klassenleitung-types.ts. 401 meldet den Nutzer nicht ab (quiet401): Die Konto-Antworten sind 403 oder 404.
import { request } from "./api-basis";
import {
  liesKlassenleitungAdmin, liesKlassenleitungMein, liesListe, type KlassenleitungAdmin, type KlassenleitungMein, type ListenErgebnis,
} from "./shared/konto-klassenleitung-types";

const enc = encodeURIComponent;

export type RechtName = "ansicht-admin" | "schulzahlen";

/** Aufrufe unter einer Basis: Standard die Fach-API, die Verwaltung (Paket 17) reicht /api/verwaltung/konto/klassenlehrkraft herein */
export function erzeugeKlassenleitungApi(basis = "/api/konto/klassenlehrkraft") {
  const lesen = <T,>(pfad: string) => request<T>("GET", `${basis}${pfad}`, undefined, { cache: "no-store", quiet401: true });
  const senden = <T,>(pfad: string, body: unknown = {}) => request<T>("POST", `${basis}${pfad}`, body, { quiet401: true });
  return {
  // Lehrkraft
  mein: async (): Promise<KlassenleitungMein | null> => liesKlassenleitungMein(await lesen("")),
  /** Gruppenschlüssel einer Klasse dieses Fachs, wenn die Lehrkraft sie gültig aktiv leitet (Link „Diese Klasse in allen Fächern“) */
  fachKlasse: async (classId: string): Promise<string | null> => {
    const r = await lesen<{ gruppenKey?: unknown }>(`/fach-klasse/${enc(classId)}`);
    return typeof r?.gruppenKey === "string" && r.gruppenKey ? r.gruppenKey : null;
  },
  beantragen: (gruppenKey: string) => senden<{ ok: true }>("/antrag", { gruppenKey }),
  beenden: (id: string) => senden<{ ok: true }>(`/${enc(id)}/beenden`),
  zweiteBestaetigt: (id: string) => senden<{ ok: true }>(`/${enc(id)}/bestaetigen`),
  kindBeantragen: (kindUserId: string, begruendung: string) => senden<{ ok: true }>("/kind/antrag", { kindUserId, begruendung }),
  kindBeenden: (id: string) => senden<{ ok: true }>(`/kind/${enc(id)}/beenden`),

  // Plattform-Admin
  admin: async (): Promise<KlassenleitungAdmin | null> => liesKlassenleitungAdmin(await lesen("/plattform/klassenleitung")),
  antragBestaetigen: (id: string) => senden<{ ok: true }>(`/plattform/antraege/${enc(id)}/bestaetigen`),
  antragAblehnen: (id: string) => senden<{ ok: true }>(`/plattform/antraege/${enc(id)}/ablehnen`),
  kindBestaetigen: (id: string) => senden<{ ok: true }>(`/plattform/kinder/${enc(id)}/bestaetigen`),
  kindAblehnen: (id: string) => senden<{ ok: true }>(`/plattform/kinder/${enc(id)}/ablehnen`),
  kindWiderrufen: (id: string) => senden<{ ok: true }>(`/plattform/kinder/${enc(id)}/widerrufen`),
  eintragen: (person: string, gruppenKey: string, quelle: "admin" | "liste" = "admin") => senden<{ ok: true }>("/plattform/eintragen", { person, gruppenKey, quelle }),
  eintragWiderrufen: (id: string) => senden<{ ok: true }>(`/plattform/eintraege/${enc(id)}/widerrufen`),
  liste: async (text: string): Promise<ListenErgebnis | null> => liesListe(await senden("/plattform/liste", { text })),
  /** ansicht-admin mit zwei Plattform-Admins: 202 und wartet (Freigabe), sonst sofort */
  rechtVergeben: async (person: string, recht: RechtName): Promise<{ wartet: boolean }> => {
    const antwort = await senden<Record<string, unknown>>("/plattform/rechte", { person, recht });
    return { wartet: antwort.wartet === true };
  },
  rechtWiderrufen: (person: string, recht: RechtName) => senden<{ ok: true }>("/plattform/rechte/widerrufen", { person, recht }),
  uebernahme: async (personen: string[]): Promise<{ angefragt: number; vergeben: number }> => {
    const antwort = await senden<Record<string, unknown>>("/plattform/rechte/uebernahme", { personen });
    return { angefragt: typeof antwort.angefragt === "number" ? antwort.angefragt : 0, vergeben: typeof antwort.vergeben === "number" ? antwort.vergeben : 0 };
  },
  };
}

export type KlassenleitungApi = ReturnType<typeof erzeugeKlassenleitungApi>;
export const klassenleitungApi: KlassenleitungApi = erzeugeKlassenleitungApi();
