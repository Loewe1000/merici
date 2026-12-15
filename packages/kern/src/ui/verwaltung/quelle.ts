// Globale Quelle der Verwaltung (Paket 17): dieselben Seiten wie in der Fach-Verwaltung, aber mit den Routen unter /api/verwaltung/… im Wurzel-Fach
// und Adressen innerhalb der Verwaltung (#/uebersicht/…, „Mein Zugang“ statt „Mein Konto“).
import { request } from "../../api-basis";
import { erzeugeKlassenleitungApi } from "../../klassenleitung-api";
import { erzeugeKontoAdminApi } from "../../konto-admin-api";
import { erzeugeUebersichtApi } from "../../uebersicht-api";
import type { VerwaltungIch } from "../../shared/verwaltung-types";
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
