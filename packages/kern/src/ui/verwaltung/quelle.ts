// Globale Quelle der Verwaltung (Paket 17): dieselben Seiten wie in der Fach-Verwaltung, aber mit den Routen unter /api/verwaltung/… im Wurzel-Fach
// und Adressen innerhalb der Verwaltung (#/uebersicht/…, „Mein Zugang“ statt „Mein Konto“).
import { request } from "../../api-basis";
import { erzeugeKlassenleitungApi } from "../../klassenleitung-api";
import { erzeugeKontoAdminApi } from "../../konto-admin-api";
import { erzeugeUebersichtApi } from "../../uebersicht-api";
import type { RollenMatrix, RollenSetzenAntwort, SchulEinstellungAenderung, SchulEinstellungen, VerwaltungIch } from "../../shared/verwaltung-types";
import type { FerienApplied, FerienPreview } from "../../shared/ferien-types";
import { erzeugeUebersichtHref } from "../uebersicht/adressen";
import type { KontoQuelle, UebersichtQuelle } from "../quellen";
import type { VersionQuelle } from "../AdminVersion";
import { UEBERSICHT_PRAEFIX, verwaltungHref } from "./adressen";

export const VERWALTUNG_API = "/api/verwaltung";

/** Sicht der angemeldeten Person (Rechte, Menü, Rollen je Fach) */
export const verwaltungIch = (): Promise<VerwaltungIch> => request<VerwaltungIch>("GET", `${VERWALTUNG_API}/ich`, undefined, { cache: "no-store", quiet401: true });

export const VERWALTUNG_KONTO_QUELLE: KontoQuelle = {
  kontoAdmin: erzeugeKontoAdminApi(`${VERWALTUNG_API}/konto/admin`),
  klassenleitung: erzeugeKlassenleitungApi(`${VERWALTUNG_API}/konto/klassenlehrkraft`),
  alleFaecher: true,
};

export const VERWALTUNG_UEBERSICHT_QUELLE: UebersichtQuelle = {
  api: erzeugeUebersichtApi(`${VERWALTUNG_API}/uebersicht`),
  href: erzeugeUebersichtHref(UEBERSICHT_PRAEFIX),
  meinKonto: verwaltungHref.meinZugang(),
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

/** Schuleinstellungen für alle Fächer (Paket 17.3) */
export const einstellungenApi = {
  laden: (): Promise<SchulEinstellungen> => request<SchulEinstellungen>("GET", `${VERWALTUNG_API}/einstellungen`, undefined, { cache: "no-store", quiet401: true }),
  aendern: (a: SchulEinstellungAenderung): Promise<SchulEinstellungen> => request<SchulEinstellungen>("PUT", `${VERWALTUNG_API}/einstellungen`, a, { quiet401: true }),
  ferienVorschau: (): Promise<FerienPreview> => request<FerienPreview>("GET", `${VERWALTUNG_API}/einstellungen/ferien/vorschau`, undefined, { cache: "no-store", quiet401: true }),
  ferienUebernehmen: (): Promise<SchulEinstellungen & { applied: FerienApplied["applied"] }> =>
    request<SchulEinstellungen & { applied: FerienApplied["applied"] }>("PUT", `${VERWALTUNG_API}/einstellungen`, { schluessel: "ferien", aktion: "uebernehmen" }, { quiet401: true }),
};
