// Eigene Tastenfelder und echte Tastatur: Sobald auf einer echten Tastatur getippt wird, bleiben die Tastenfelder zu, auch in
// den nächsten Aufgaben (das Gerät merkt es sich). Der Knopf „Tastenfeld“ holt sie zurück, dann bleiben sie offen, bis man sie
// selbst schließt. Ein Baustein für Ziffern-, Term-, Intervall- und Einheitentastaturen und die Einheitenauswahl.
import { useEffect, useSyncExternalStore } from "react";

export interface TastenfeldWahl {
  /** auf diesem Gerät wurde schon auf einer echten Tastatur getippt */
  echt: boolean;
  /** trotz echter Tastatur selbst wieder geöffnet */
  offen: boolean;
}

export const bleibtZu = (wahl: TastenfeldWahl) => wahl.echt && !wahl.offen;

/** Was die Erkennung von einem keydown braucht */
export interface Tastendruck {
  isTrusted: boolean;
  key: string;
  code: string;
  isComposing?: boolean;
  keyCode?: number;
  target?: unknown;
}

/** Umschalttasten allein sowie Geräteknöpfe (Lautstärke, Zurück) beweisen keine Tastatur */
const KEINE_TASTE = /^(Shift|Control|Alt|AltGraph|Meta|OS|CapsLock|NumLock|ScrollLock|Fn|FnLock|Hyper|Super|Symbol|SymbolLock|Process|Dead|Unidentified|GoBack|Power.*|Audio.*|Media.*|Browser.*)$/;
/** Eingabearten ohne Systemtastatur: Tasten dort kommen von einer echten */
const OHNE_SYSTEMTASTATUR = /^(button|checkbox|color|file|image|radio|range|reset|submit)$/;

/** In nativen Eingabefeldern kann die Systemtastatur tippen; unsere Felder halten sie zu (inputmode none, math-field) */
function kannSystemtastatur(ziel: unknown): boolean {
  const el = ziel as { tagName?: string; type?: string; isContentEditable?: boolean; getAttribute?: (name: string) => string | null } | null | undefined;
  if (!el?.tagName || el.getAttribute?.("inputmode") === "none") return false;
  if (el.tagName === "INPUT") return !OHNE_SYSTEMTASTATUR.test(el.type ?? "text");
  return el.tagName === "TEXTAREA" || el.tagName === "SELECT" || !!el.isContentEditable;
}

/** Erster Tastendruck einer echten Tastatur? Von Skripten ausgelöste Ereignisse (auch die unserer Bildschirmtasten) zählen nie. */
export function istEchterTastendruck(event: Tastendruck): boolean {
  if (!event.isTrusted || !event.code || event.code === "Unidentified") return false;
  if (event.isComposing || event.keyCode === 229 || KEINE_TASTE.test(event.key)) return false;
  return !kannSystemtastatur(event.target);
}

const SPEICHER = "lk-tastenfeld";
type Speicher = Pick<Storage, "getItem" | "setItem">;

/** Merker samt Speicher; ohne Speicher (gesperrt, voll) gilt die Wahl bis zum Neuladen */
export function tastenfeldMerker(speicher: () => Speicher) {
  let wahl: TastenfeldWahl = { echt: false, offen: false };
  try {
    const alt = JSON.parse(speicher().getItem(SPEICHER) ?? "null") as Partial<TastenfeldWahl> | null;
    wahl = { echt: alt?.echt === true, offen: alt?.offen === true };
  } catch { /* ohne Speicher */ }
  const hoerer = new Set<() => void>();
  const setze = (neu: TastenfeldWahl) => {
    if (neu.echt === wahl.echt && neu.offen === wahl.offen) return;
    wahl = neu;
    try { speicher().setItem(SPEICHER, JSON.stringify(wahl)); } catch { /* ohne Speicher */ }
    hoerer.forEach((melden) => melden());
  };
  return {
    lies: () => wahl,
    zu: () => bleibtZu(wahl),
    /** auf einer echten Tastatur getippt */
    getippt: () => setze({ ...wahl, echt: true }),
    /** Knopf „Tastenfeld“; ohne echte Tastatur gibt es nichts zu merken */
    oeffnen: () => setze({ ...wahl, offen: wahl.echt }),
    /** selbst ausgeblendet */
    schliessen: () => setze({ ...wahl, offen: false }),
    abonnieren: (melden: () => void) => { hoerer.add(melden); return () => { hoerer.delete(melden); }; },
  };
}

export const tastenfeld = tastenfeldMerker(() => localStorage);

/** true: die Tastenfelder bleiben zu (echte Tastatur) */
export const useTastenfeldZu = () => useSyncExternalStore(tastenfeld.abonnieren, tastenfeld.zu, () => false);

// Offene Einheitenfelder (Größenfeld mit Fokus, offene Einheitenauswahl): Solange eines offen ist, weicht das angedockte
// Tastenfeld, sonst lägen zwei Tastenfelder übereinander und zweimal der Knopf „Tastenfeld“ da.
let einheitenfelder = 0;
const feldHoerer = new Set<() => void>();
const zaehle = (um: number) => { einheitenfelder += um; feldHoerer.forEach((melden) => melden()); };
const feldAbonnieren = (melden: () => void) => { feldHoerer.add(melden); return () => { feldHoerer.delete(melden); }; };
export function useEinheitenfeldMelden(offen: boolean) {
  useEffect(() => {
    if (!offen) return;
    zaehle(1);
    return () => zaehle(-1);
  }, [offen]);
}
export const useEinheitenfeldOffen = () => useSyncExternalStore(feldAbonnieren, () => einheitenfelder > 0, () => false);

// Capture: Felder halten Tasten fest (stopPropagation). Erst nach dem Ereignis merken, damit die Taste noch vollständig im
// bisherigen Zustand ankommt und nichts verloren geht.
if (typeof window !== "undefined") {
  window.addEventListener("keydown", (event) => { if (istEchterTastendruck(event)) window.setTimeout(tastenfeld.getippt, 0); }, true);
}
