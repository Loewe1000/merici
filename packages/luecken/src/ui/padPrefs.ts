// Einstellung „Tastenfeld“ (Anordnung): je Person serverseitig (PUT /api/me/prefs), lokal als Rückfall.
// Ablauf: Wahl gilt sofort (lokaler Speicher + Store), der Server wird im Hintergrund nachgeführt. Schlägt das fehl
// (offline), bleibt die Wahl lokal „unsynchronisiert“ und geht beim nächsten Laden an den Server, statt von dessen
// älterem Stand überschrieben zu werden. Ohne Anmeldung (öffentliche Übungsseiten) gilt nur die lokale Wahl.
// Mit Konto-Zuordnung (Paket 17.5) gilt die Wahl für alle Fächer: dann zusätzlich unter „merici-pad-layout“ (kern/src/ui/geraetPrefs.ts).
import { useSyncExternalStore } from "react";
import type { User as AppUser } from "@app/src/shared/api-types";
import { PAD_LAYOUTS, type PadLayout } from "../shared/padLayout";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";
import { gesendet, merkeWert, startWert, wartenderWert, wartet } from "@schule/kern/src/ui/geraetPrefs";
import { feldOrt, geraetSpeicher, registriereKontoFeld, syncGlobalePrefs } from "@schule/kern/src/ui/globalePrefs";

/** Fächer ohne eigene Tastenfeld-Einstellung (Musik) haben das Feld nicht: dann gilt der Standard */
type User = AppUser & { padLayout?: PadLayout };
const setPrefs = api.setPrefs as (prefs: { padLayout: PadLayout }) => Promise<unknown>;

export type { PadLayout };
export const DEFAULT_PAD_LAYOUT: PadLayout = "block";

const KEY = `${profil.storage.dash}-pad-layout`;
const DIRTY = `${profil.storage.dash}-pad-layout-dirty`;

const ORT = feldOrt("padLayout", KEY, DIRTY);

const valid = (value: unknown): value is PadLayout => typeof value === "string" && (PAD_LAYOUTS as readonly string[]).includes(value);

let current: PadLayout = (startWert(geraetSpeicher(), ORT, valid) as PadLayout | null) ?? DEFAULT_PAD_LAYOUT;
let signedIn = false;
const listeners = new Set<() => void>();

/**
 * Wo der kleine Knopf „Tastenfeld ändern“ am Tastenfeld angeboten wird: Lehrkräfte überall, Kinder ab Jahrgang 7 erst bei
 * Term- und Gleichungsfeldern (dort gibt es Variablen und Sondertasten). In Jahrgang 5 und 6 gar nicht – dort gilt der
 * Kompakt-Block, und wer die Einstellung sucht, findet sie im Kontomenü („Tastenfeld“). Ohne Anmeldung nur in der Entwickler-Vorschau.
 */
export type PadOffer = "all" | "term" | "none";
let offer: PadOffer = "none";
const devPreview = () => typeof window !== "undefined" && window.location.hash.startsWith("#/dev");

function offerFor(user: User | null): PadOffer {
  if (!user) return "none";
  if (user.role !== "student") return "all";
  return Math.max(0, ...(user.grades ?? [])) >= 7 ? "term" : "none";
}
export const usePadOffer = (): PadOffer => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  () => (offer === "none" && devPreview() ? "all" : offer),
  () => "none",
);
const emit = () => listeners.forEach((listener) => listener());

function push(layout: PadLayout) {
  setPrefs({ padLayout: layout }).then(() => { if (current === layout) gesendet(geraetSpeicher(), ORT); }).catch(() => { /* bleibt unsynchronisiert */ });
}

// in „Mein Konto“ geändert: sofort übernehmen (der Server hat den Wert schon)
registriereKontoFeld("padLayout", (wert) => {
  if (!valid(wert)) return;
  current = wert;
  merkeWert(geraetSpeicher(), ORT, wert);
  emit();
});

/** Nach der Anmeldung (oder dem Laden der Seite): Stand des Servers übernehmen, außer eine lokale Wahl wartet noch aufs Senden. */
export function syncPadLayoutFromUser(user: User | null) {
  signedIn = !!user;
  syncGlobalePrefs(user);
  const nextOffer = offerFor(user);
  if (nextOffer !== offer) { offer = nextOffer; emit(); }
  if (!user) return;
  const sp = geraetSpeicher();
  if (wartet(sp, ORT)) {
    // eine Wahl dieses Geräts wartet (hier oder, bei einer Einstellung für alle Fächer, aus einem anderen Fach derselben Konto-Person): sie gilt und geht an den Server
    const lokal = wartenderWert(sp, ORT, valid) as PadLayout | null;
    if (lokal && lokal !== current) { current = lokal; emit(); }
    push(current);
    return;
  }
  const server = user.padLayout ?? DEFAULT_PAD_LAYOUT;
  if (server !== current) { current = server; emit(); }
  merkeWert(sp, ORT, server);
}

export function setPadLayout(layout: PadLayout) {
  if (layout === current) return;
  current = layout;
  merkeWert(geraetSpeicher(), ORT, layout, signedIn);
  emit();
  if (signedIn) push(layout);
}

export const getPadLayout = () => current;

export function usePadLayout(): PadLayout {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => current,
    () => DEFAULT_PAD_LAYOUT,
  );
}
