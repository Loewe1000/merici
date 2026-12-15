// Quellen der Verwaltungsseiten (Paket 17): Dieselben Bausteine (AdminKonten, AdminKlassenleitung, AdminVersion, Übersichten über alle Fächer) laufen in
// der Fach-Verwaltung mit der Fach-API (/api/konto/…, Standard) und in der fachunabhängigen Verwaltung (/verwaltung/) mit der globalen Quelle
// (/api/verwaltung/…). Die Seite bekommt die Quelle als optionalen Parameter `quelle` und reicht sie über einen Kontext an ihre Teile weiter.
import { createContext, useContext, type ReactNode } from "react";
import { kontoAdminApi, type KontoAdminApi } from "../konto-admin-api";
import { klassenleitungApi, type KlassenleitungApi } from "../klassenleitung-api";
import { uebersichtApi, type UebersichtApi } from "../uebersicht-api";
import { UebersichtAdressenKontext, type UebersichtAdressen } from "./uebersicht/adressenKontext";
import { uebersichtHref } from "./uebersicht/adressen";

export interface KontoQuelle {
  kontoAdmin: KontoAdminApi;
  klassenleitung: KlassenleitungApi;
  /** Verwaltung an der Wurzel: Texte sprechen von allen Fächern (etwa die Einmal-Übernahme der Fach-Admins) */
  alleFaecher?: boolean;
}

/** API und Adressen der Übersichten; die Adressen allein liegen in einem eigenen Kontext ohne API (uebersicht/adressenKontext.tsx) */
export interface UebersichtQuelle extends UebersichtAdressen {
  api: UebersichtApi;
  /**
   * Verwaltung an der Wurzel: Name des Bereichs (dort heißt er wie im Menü), die Brotkrume davor und der Hinweis zum Datenschutz. Im Fach fehlt er.
   */
  verwaltung?: { name: string; wurzel: { label: string; href: string }; /** Zugriffsprotokoll, nur für Plattform-Admins */ protokoll?: string; /** Konten (dort werden Fächer verbunden), nur für Plattform-Admins */ konten?: string };
}

/** Überschrift und erste Brotkrume der Übersichten: im Fach „Alle Fächer“, in der Verwaltung der Name des Menüeintrags */
export const uebersichtName = (q: UebersichtQuelle): string => q.verwaltung?.name ?? "Alle Fächer";
export const uebersichtKrumen = (q: UebersichtQuelle): { label: string; href: string }[] =>
  [...(q.verwaltung ? [q.verwaltung.wurzel] : []), { label: uebersichtName(q), href: q.href.start() }];

export const FACH_KONTO_QUELLE: KontoQuelle = { kontoAdmin: kontoAdminApi, klassenleitung: klassenleitungApi };
export const FACH_UEBERSICHT_QUELLE: UebersichtQuelle = { api: uebersichtApi, href: uebersichtHref, meinKonto: "#/konto" };

const KontoQuelleKontext = createContext<KontoQuelle>(FACH_KONTO_QUELLE);
const UebersichtQuelleKontext = createContext<UebersichtQuelle>(FACH_UEBERSICHT_QUELLE);

export const useKontoQuelle = (): KontoQuelle => useContext(KontoQuelleKontext);
export const useUebersichtQuelle = (): UebersichtQuelle => useContext(UebersichtQuelleKontext);

/** Gibt die Quelle an die Teile weiter; ohne Angabe gilt die Quelle des umgebenden Rahmens (Standard: die Fach-API) */
export function KontoQuelleRahmen({ quelle, children }: { quelle?: KontoQuelle; children: ReactNode }) {
  return quelle ? <KontoQuelleKontext.Provider value={quelle}>{children}</KontoQuelleKontext.Provider> : <>{children}</>;
}

export function UebersichtQuelleRahmen({ quelle, children }: { quelle?: UebersichtQuelle; children: ReactNode }) {
  if (!quelle) return <>{children}</>;
  return (
    <UebersichtQuelleKontext.Provider value={quelle}>
      <UebersichtAdressenKontext.Provider value={{ href: quelle.href, meinKonto: quelle.meinKonto }}>{children}</UebersichtAdressenKontext.Provider>
    </UebersichtQuelleKontext.Provider>
  );
}
