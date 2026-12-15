// Einstellung „Formelschrift“: Fira Math (Standard) oder New Computer Modern Sans Math – je Person serverseitig
// (PUT /api/me/prefs), lokal als Rückfall, wirksam über <html data-mathfont="…"> (math.css). Ablauf wie padPrefs.ts:
// Wahl gilt sofort, der Server wird im Hintergrund nachgeführt; eine noch nicht gesendete Wahl gewinnt beim nächsten Laden.
// Mit Konto-Zuordnung (Paket 17.5) gilt die Wahl für alle Fächer: dann zusätzlich unter „merici-math-font“ (kern/src/ui/geraetPrefs.ts).
import { useSyncExternalStore } from "react";
import { MATH_FONTS, type MathFont, type User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";
import { gesendet, merkeWert, startWert, wartenderWert, wartet } from "@schule/kern/src/ui/geraetPrefs";
import { feldOrt, geraetSpeicher, registriereKontoFeld, syncGlobalePrefs } from "@schule/kern/src/ui/globalePrefs";

export type { MathFont };
export const DEFAULT_MATH_FONT: MathFont = "fira";

const KEY = `${profil.storage.dash}-math-font`;
const DIRTY = `${profil.storage.dash}-math-font-dirty`;

const ORT = feldOrt("mathFont", KEY, DIRTY);

const valid = (value: unknown): value is MathFont => typeof value === "string" && (MATH_FONTS as readonly string[]).includes(value);

let current: MathFont = (startWert(geraetSpeicher(), ORT, valid) as MathFont | null) ?? DEFAULT_MATH_FONT;
let signedIn = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function apply() {
  if (typeof document !== "undefined") document.documentElement.dataset.mathfont = current;
}
apply();

function push(font: MathFont) {
  api.setPrefs({ mathFont: font }).then(() => { if (current === font) gesendet(geraetSpeicher(), ORT); }).catch(() => { /* bleibt unsynchronisiert */ });
}

// in „Mein Konto“ geändert: sofort übernehmen (der Server hat den Wert schon)
registriereKontoFeld("mathFont", (wert) => {
  if (!valid(wert)) return;
  current = wert;
  merkeWert(geraetSpeicher(), ORT, wert);
  apply();
  emit();
});

/** Nach der Anmeldung (oder dem Laden der Seite): Stand des Servers übernehmen, außer eine lokale Wahl wartet noch aufs Senden. */
export function syncMathFontFromUser(user: User | null) {
  signedIn = !!user;
  syncGlobalePrefs(user);
  if (!user) return;
  const sp = geraetSpeicher();
  if (wartet(sp, ORT)) {
    // eine Wahl dieses Geräts wartet (hier oder, bei einer Einstellung für alle Fächer, aus einem anderen Fach derselben Konto-Person): sie gilt und geht an den Server
    const lokal = wartenderWert(sp, ORT, valid) as MathFont | null;
    if (lokal && lokal !== current) { current = lokal; apply(); emit(); }
    push(current);
    return;
  }
  const server = user.mathFont ?? DEFAULT_MATH_FONT;
  if (server !== current) { current = server; apply(); emit(); }
  merkeWert(sp, ORT, server);
}

export function setMathFont(font: MathFont) {
  if (font === current) return;
  current = font;
  merkeWert(geraetSpeicher(), ORT, font, signedIn);
  apply();
  emit();
  if (signedIn) push(font);
}

export function useMathFont(): MathFont {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => current,
    () => DEFAULT_MATH_FONT,
  );
}
