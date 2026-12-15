// Einstellung „Schrift der Aufgabentexte“: Standard oder OpenDyslexic – je Person serverseitig
// (PUT /api/me/prefs), lokal als Rückfall, wirksam über <html data-textfont="…"> (content.css). Ablauf wie padPrefs.ts:
// Wahl gilt sofort, der Server wird im Hintergrund nachgeführt; eine noch nicht gesendete Wahl gewinnt beim nächsten Laden.
// Mit Konto-Zuordnung (Paket 17.5) gilt die Wahl für alle Fächer: dann zusätzlich unter „merici-text-font“ (kern/src/ui/geraetPrefs.ts).
import { useSyncExternalStore } from "react";
import { TEXT_FONTS, type TextFont, type User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "../shared/profil";
import { gesendet, merkeWert, startWert, wartenderWert, wartet } from "./geraetPrefs";
import { feldOrt, geraetSpeicher, registriereKontoFeld, syncGlobalePrefs } from "./globalePrefs";

export type { TextFont };
export const DEFAULT_TEXT_FONT: TextFont = "standard";

const KEY = profil.storage.textFont;
const DIRTY = profil.storage.textFontDirty;

const ORT = feldOrt("textFont", KEY, DIRTY);

const valid = (value: unknown): value is TextFont => typeof value === "string" && (TEXT_FONTS as readonly string[]).includes(value);

let current: TextFont = (startWert(geraetSpeicher(), ORT, valid) as TextFont | null) ?? DEFAULT_TEXT_FONT;
let signedIn = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function apply() {
  if (typeof document !== "undefined") document.documentElement.dataset.textfont = current;
}
apply();

function push(font: TextFont) {
  api.setPrefs({ textFont: font }).then(() => { if (current === font) gesendet(geraetSpeicher(), ORT); }).catch(() => { /* bleibt unsynchronisiert */ });
}

// in „Mein Konto“ geändert: sofort übernehmen (der Server hat den Wert schon)
registriereKontoFeld("textFont", (wert) => {
  if (!valid(wert)) return;
  current = wert;
  merkeWert(geraetSpeicher(), ORT, wert);
  apply();
  emit();
});

/** Nach der Anmeldung (oder dem Laden der Seite): Stand des Servers übernehmen, außer eine lokale Wahl wartet noch aufs Senden. */
export function syncTextFontFromUser(user: User | null) {
  signedIn = !!user;
  syncGlobalePrefs(user);
  if (!user) return;
  const sp = geraetSpeicher();
  if (wartet(sp, ORT)) {
    // eine Wahl dieses Geräts wartet (hier oder, bei einer Einstellung für alle Fächer, aus einem anderen Fach derselben Konto-Person): sie gilt und geht an den Server
    const lokal = wartenderWert(sp, ORT, valid) as TextFont | null;
    if (lokal && lokal !== current) { current = lokal; apply(); emit(); }
    push(current);
    return;
  }
  const server = user.textFont ?? DEFAULT_TEXT_FONT;
  if (server !== current) { current = server; apply(); emit(); }
  merkeWert(sp, ORT, server);
}

export function setTextFont(font: TextFont) {
  if (font === current) return;
  current = font;
  merkeWert(geraetSpeicher(), ORT, font, signedIn);
  apply();
  emit();
  if (signedIn) push(font);
}

export function useTextFont(): TextFont {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => current,
    () => DEFAULT_TEXT_FONT,
  );
}
