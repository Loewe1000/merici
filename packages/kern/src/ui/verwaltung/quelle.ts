// Globale Quelle der Verwaltung (Paket 17): dieselben Seiten wie in der Fach-Verwaltung, aber mit den Routen unter /api/verwaltung/… im Wurzel-Fach
// und Adressen innerhalb der Verwaltung (#/uebersicht/…, „Mein Zugang“ statt „Mein Konto“).
import { ApiError, request } from "../../api-basis";
import { erzeugeKlassenleitungApi } from "../../klassenleitung-api";
import { erzeugeFachZuordnungenApi, erzeugeKontoAdminApi, type FachZuordnungenApi } from "../../konto-admin-api";
import { erzeugeUebersichtApi } from "../../uebersicht-api";
import type { RollenMatrix, RollenSetzenAntwort, SchulEinstellungAenderung, SchulEinstellungen, SchuljahrStand, VerwaltungIch } from "../../shared/verwaltung-types";
import type { FerienApplied, FerienPreview } from "../../shared/ferien-types";
import { erzeugeUebersichtHref } from "../uebersicht/adressen";
import type { KontoQuelle, UebersichtQuelle } from "../quellen";
import type { VersionQuelle } from "../AdminVersion";
import type { McpQuelle } from "../McpAccess";
import type { McpGesamtErstellt, McpGesamtListe, McpGesamtSchluessel } from "../../shared/mcp-gesamt-types";
import { geraetDerAnmeldung } from "../leerlauf";
import { anmeldeHref, UEBERSICHT_PRAEFIX, verwaltungHref } from "./adressen";

export const VERWALTUNG_API = "/api/verwaltung";

const NICHT_ANGEMELDET: VerwaltungIch = { angemeldet: false, lehrkraft: false, plattformAdmin: false, ansichtAdmin: false, schulzahlen: false, klassenleitungen: [], einzelkinder: 0, frisch: false, zweitbestaetigung: false, menue: [], faecher: [] };

/** Sicht der angemeldeten Person (Rechte, Menü, Rollen je Fach); ohne Konto-Sitzung (401) `angemeldet: false`, die Seite bietet dann die Anmeldung an */
export const verwaltungIch = (): Promise<VerwaltungIch> =>
  request<VerwaltungIch>("GET", `${VERWALTUNG_API}/ich`, undefined, { cache: "no-store", quiet401: true })
    .catch((e: unknown) => { if (e instanceof ApiError && e.status === 401) return NICHT_ANGEMELDET; throw e; });

/** Fach-Zuordnungen eines Fachs (für dessen Fach-Admins) */
export const fachZuordnungenQuelle = (fach: string): FachZuordnungenApi => erzeugeFachZuordnungenApi(`${VERWALTUNG_API}/konto/fach`, fach);

export const VERWALTUNG_KONTO_QUELLE: KontoQuelle = {
  kontoAdmin: erzeugeKontoAdminApi(`${VERWALTUNG_API}/konto/admin`),
  klassenleitung: erzeugeKlassenleitungApi(`${VERWALTUNG_API}/konto/klassenlehrkraft`),
  alleFaecher: true,
};

export const VERWALTUNG_UEBERSICHT_QUELLE: UebersichtQuelle = {
  api: erzeugeUebersichtApi(`${VERWALTUNG_API}/uebersicht`),
  href: erzeugeUebersichtHref(UEBERSICHT_PRAEFIX),
  meinKonto: verwaltungHref.meinZugang(),
  verwaltung: { name: "Klassen und Kinder", wurzel: { label: "Verwaltung", href: verwaltungHref.start() } },
};
/** dieselbe Quelle für Plattform-Admins: mit den Wegen zum Zugriffsprotokoll und zu den Konten */
export const VERWALTUNG_UEBERSICHT_QUELLE_ADMIN: UebersichtQuelle = {
  ...VERWALTUNG_UEBERSICHT_QUELLE,
  verwaltung: { ...VERWALTUNG_UEBERSICHT_QUELLE.verwaltung!, protokoll: verwaltungHref.zugriffe(), konten: verwaltungHref.konten() },
};

export const VERWALTUNG_VERSION_QUELLE: VersionQuelle = { adresse: `${VERWALTUNG_API}/version` };

/** Rollen je Fach (Paket 17.2): Matrix, Setzen, Freigaben der Selbstvergabe */
export const rollenApi = {
  matrix: (): Promise<RollenMatrix> => request<RollenMatrix>("GET", `${VERWALTUNG_API}/rollen`, undefined, { cache: "no-store", quiet401: true }),
  setzen: (a: { fach: string; person: string; rolle: string; vergeben: boolean }): Promise<RollenSetzenAntwort> =>
    request<RollenSetzenAntwort>("PUT", `${VERWALTUNG_API}/rollen`, a, { quiet401: true }),
  bestaetigen: (id: string): Promise<{ ok: true; geaendert: boolean }> =>
    request<{ ok: true; geaendert: boolean }>("POST", `${VERWALTUNG_API}/rollen/freigaben/${encodeURIComponent(id)}/bestaetigen`, {}, { quiet401: true }),
  ablehnen: (id: string): Promise<{ ok: true }> =>
    request<{ ok: true }>("POST", `${VERWALTUNG_API}/rollen/freigaben/${encodeURIComponent(id)}/ablehnen`, {}, { quiet401: true }),
};

/** Stand zum Schuljahreswechsel (Paket 18.5), nur Plattform-Admins */
export const schuljahrLaden = (): Promise<SchuljahrStand> => request<SchuljahrStand>("GET", `${VERWALTUNG_API}/schuljahr`, undefined, { cache: "no-store", quiet401: true });
/** Dieselbe Liste als PDF (POST, ui/pdfDruck.tsx) */
export const SCHULJAHR_DRUCK = `${VERWALTUNG_API}/schuljahr/druck`;

/** Schuleinstellungen für alle Fächer (Paket 17.3) */
export const einstellungenApi = {
  laden: (): Promise<SchulEinstellungen> => request<SchulEinstellungen>("GET", `${VERWALTUNG_API}/einstellungen`, undefined, { cache: "no-store", quiet401: true }),
  aendern: (a: SchulEinstellungAenderung): Promise<SchulEinstellungen> => request<SchulEinstellungen>("PUT", `${VERWALTUNG_API}/einstellungen`, a, { quiet401: true }),
  ferienVorschau: (): Promise<FerienPreview> => request<FerienPreview>("GET", `${VERWALTUNG_API}/einstellungen/ferien/vorschau`, undefined, { cache: "no-store", quiet401: true }),
  ferienUebernehmen: (): Promise<SchulEinstellungen & { applied: FerienApplied["applied"] }> =>
    request<SchulEinstellungen & { applied: FerienApplied["applied"] }>("PUT", `${VERWALTUNG_API}/einstellungen`, { schluessel: "ferien", aktion: "uebernehmen" }, { quiet401: true }),
};

/** MCP-Schlüssel für alle Fächer (Paket 17.6) in der Form, die McpAccess.tsx zeigt */
const MCP_API = `${VERWALTUNG_API}/mcp/schluessel`;
const alsToken = (s: McpGesamtSchluessel) => ({ id: s.id, label: s.name, scopes: s.bereiche, createdAt: s.angelegt, lastUsedAt: s.zuletzt, faecher: s.faecher });
export const VERWALTUNG_MCP_QUELLE: McpQuelle = {
  laden: async () => {
    const l = await request<McpGesamtListe>("GET", MCP_API, undefined, { cache: "no-store", quiet401: true });
    return { tokens: l.schluessel.map(alsToken), url: l.adresse, enabled: true, faecher: l.faecher, frisch: l.frisch, ablauf: l.ablauf };
  },
  anlegen: async (name, bereiche, faecher) => {
    const e = await request<McpGesamtErstellt>("POST", MCP_API, { name, bereiche, faecher }, { quiet401: true });
    return { token: e.token, info: alsToken(e.info), command: e.befehl };
  },
  widerrufen: (id) => request("DELETE", `${MCP_API}/${encodeURIComponent(id)}`, undefined, { quiet401: true }),
  alleWiderrufen: () => request("DELETE", MCP_API, undefined, { quiet401: true }),
  // beim Öffnen gelesen: Die neue Anmeldung behält Haken oder App der laufenden
  get anmelden() { return anmeldeHref(geraetDerAnmeldung()); },
};
