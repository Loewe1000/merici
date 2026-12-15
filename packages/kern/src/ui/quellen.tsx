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
}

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
