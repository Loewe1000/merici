// Adressen der fachübergreifenden Ansichten als Kontext (Paket 17): in den Fächern „#/lehrkraft/alle-faecher/…“ und „#/konto“, in der Verwaltung an der
// Wurzel „#/uebersicht/…“ und „#/mein-zugang“. Bewusst ohne Laufzeit-Import der Fach-API, damit reine Darstellungen (Matrix, Hinweisliste) auch ohne
// App-Weiche (@app) laufen, etwa in den Render-Tests des Kerns. Die API selbst steht in ../quellen.tsx.
import { createContext, useContext } from "react";
import { uebersichtHref, type UebersichtHref } from "./adressen";

export interface UebersichtAdressen {
  href: UebersichtHref;
  /** Adresse von „Mein Konto“ (Hinweise „Zu Mein Konto“) */
  meinKonto: string;
}

export const FACH_UEBERSICHT_ADRESSEN: UebersichtAdressen = { href: uebersichtHref, meinKonto: "#/konto" };

export const UebersichtAdressenKontext = createContext<UebersichtAdressen>(FACH_UEBERSICHT_ADRESSEN);

export const useUebersichtAdressen = (): UebersichtAdressen => useContext(UebersichtAdressenKontext);
