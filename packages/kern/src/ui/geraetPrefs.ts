// Einstellungen auf dem Gerät mit Werten für alle Fächer (Plan einheitliche Anmeldung, Paket 17.5, Nr. 5). Rein, ohne React, ohne Profil (Tests:
// server/tests/geraet-prefs.test.ts). Die Stores der Einstellungen (padPrefs, mathFontPrefs, notationPref, textFontPrefs) nutzen es über globalePrefs.ts.
//
// Der localStorage bleibt Zwischenspeicher mit DIRTY-Muster (Wahl gilt sofort, der Server wird im Hintergrund nachgeführt, eine noch nicht gesendete
// Wahl gewinnt beim nächsten Laden). Gilt eine Einstellung laut Server für alle Fächer (user.prefsGlobal), steht der Wert zusätzlich unter einem
// Schlüssel ohne Fach-Präfix (merici-pad-layout …), ebenso die Marke „noch nicht gesendet“ (…-dirty). So sieht ein anderes Fach auf demselben Gerät
// den Wert sofort und sendet ihn selbst, wenn das erste Fach offline war. Welche Einstellungen ein Fach zuletzt als global kannte, merkt sich das
// Fach unter „<präfix>-prefs-global“: Nur dann liest es den Schlüssel ohne Präfix zuerst (eine Abweichung des Fachs bleibt so ohne Flackern).
// Die alten Schlüssel mit Fach-Präfix (mm-pad-layout, nutrotto-… usw.) bleiben, wie sie sind.
//
// Geteilte Geräte (Schul-iPads): Die Schlüssel ohne Präfix gelten über alle Fächer. Die Marke ohne Präfix trägt deshalb die Kennung der
// Konto-Person (user.prefsKennung, ein Hash vom Server, je Fach unter „<präfix>-prefs-kennung“ gemerkt) und den gewählten Wert: Ein anderes Fach
// sendet sie nur, wenn dort gerade dieselbe Konto-Person angemeldet ist, und dann genau diesen Wert. Ohne Kennung (offline, ohne Konto) entsteht
// keine Marke ohne Präfix. Zusätzlich merkt sich jedes Fach seine zuletzt angemeldete Person („<präfix>-prefs-nutzer“); beim Abmelden (oder Ablaufen
// der Sitzung) und beim Wechsel der Person fallen die Werte und Marken ohne Präfix weg (nutzerWechsel). Die Marke des Fachs selbst bleibt (wie
// vorher): Mit ihr sendet das Fach seinen eigenen Wert (nicht den ohne Präfix), nur für dieselbe Fach-Person wie vorher.

export interface Speicher {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Schlüssel ohne Fach-Präfix je Feld (Feldnamen wie am User und in /api/me/prefs) */
export const GLOBAL_SCHLUESSEL = {
  padLayout: "merici-pad-layout",
  mathFont: "merici-math-font",
  textFont: "merici-text-font",
  formulaNotation: "merici-formula-notation",
  ton: "merici-ton",
} as const;
export type GlobalFeld = keyof typeof GLOBAL_SCHLUESSEL;
export const istGlobalFeld = (feld: unknown): feld is GlobalFeld => typeof feld === "string" && Object.prototype.hasOwnProperty.call(GLOBAL_SCHLUESSEL, feld);

/** Ein Feld in einem Fach: Präfix des Fachs (profil.storage.dash), Schlüssel des Werts und der Marke im Fach */
export interface FeldOrt {
  dash: string;
  feld: GlobalFeld;
  key: string;
  dirty?: string;
}

const lies = (sp: Speicher | null, key: string): string | null => { try { return sp?.getItem(key) ?? null; } catch { return null; } };
const schreib = (sp: Speicher | null, key: string, value: string | null) => {
  try { if (!sp) return; if (value === null) sp.removeItem(key); else sp.setItem(key, value); } catch { /* ohne Speicher gilt die Wahl nur jetzt */ }
};

export const markeSchluessel = (dash: string) => `${dash}-prefs-global`;
export const globalDirty = (feld: GlobalFeld) => `${GLOBAL_SCHLUESSEL[feld]}-dirty`;

/** Felder, die dieses Fach zuletzt als „für alle Fächer“ kannte */
export function globaleFelder(sp: Speicher | null, dash: string): GlobalFeld[] {
  try {
    const v: unknown = JSON.parse(lies(sp, markeSchluessel(dash)) ?? "[]");
    return Array.isArray(v) ? v.filter(istGlobalFeld) : [];
  } catch { return []; }
}
export function merkeGlobaleFelder(sp: Speicher | null, dash: string, felder: readonly string[]) {
  const liste = [...new Set(felder.filter(istGlobalFeld))].sort();
  schreib(sp, markeSchluessel(dash), liste.length ? JSON.stringify(liste) : null);
}
export const istGlobal = (sp: Speicher | null, o: Pick<FeldOrt, "dash" | "feld">): boolean => globaleFelder(sp, o.dash).includes(o.feld);

/** Startwert: bei einer globalen Einstellung zuerst der Schlüssel ohne Präfix, sonst der des Fachs; null ohne gültigen Wert */
export function startWert(sp: Speicher | null, o: FeldOrt, gueltig: (v: unknown) => boolean): string | null {
  if (istGlobal(sp, o)) {
    const g = lies(sp, GLOBAL_SCHLUESSEL[o.feld]);
    if (gueltig(g)) return g;
  }
  const f = lies(sp, o.key);
  return gueltig(f) ? f : null;
}

export const kennungSchluessel = (dash: string) => `${dash}-prefs-kennung`;

/** Kennung der angemeldeten Konto-Person in diesem Fach merken (user.prefsKennung) oder entfernen (null: abgemeldet, ohne Konto) */
export function merkeKennung(sp: Speicher | null, dash: string, kennung: string | null) {
  schreib(sp, kennungSchluessel(dash), kennung);
}

/** Marke ohne Präfix, wenn sie der in diesem Fach angemeldeten Konto-Person gehört: der wartende Wert, sonst null */
function eigeneGlobaleMarke(sp: Speicher | null, o: FeldOrt): string | null {
  const kennung = lies(sp, kennungSchluessel(o.dash));
  if (!kennung) return null;
  try {
    const m = JSON.parse(lies(sp, globalDirty(o.feld)) ?? "null") as { k?: unknown; v?: unknown } | null;
    return m && m.k === kennung && typeof m.v === "string" ? m.v : null;
  } catch { return null; }
}

/**
 * Wert speichern: im Fach, bei einer globalen Einstellung auch ohne Präfix. `offen`: Marke „noch nicht gesendet“ setzen, ohne Präfix nur mit Kennung
 * der Konto-Person (sonst sendet ein anderes Fach nichts).
 */
export function merkeWert(sp: Speicher | null, o: FeldOrt, wert: string, offen = false) {
  schreib(sp, o.key, wert);
  const global = istGlobal(sp, o);
  if (global) schreib(sp, GLOBAL_SCHLUESSEL[o.feld], wert);
  if (offen) {
    if (o.dirty) schreib(sp, o.dirty, "1");
    const kennung = lies(sp, kennungSchluessel(o.dash));
    if (global && kennung) schreib(sp, globalDirty(o.feld), JSON.stringify({ k: kennung, v: wert }));
  }
}

/** Wartet eine Wahl noch aufs Senden? (im Fach, oder bei einer globalen Einstellung aus einem anderen Fach dieses Geräts, von derselben Konto-Person) */
export function wartet(sp: Speicher | null, o: FeldOrt): boolean {
  return (!!o.dirty && lies(sp, o.dirty) === "1") || (istGlobal(sp, o) && eigeneGlobaleMarke(sp, o) !== null);
}

/** Gesendet: Marke des Fachs weg, die ohne Präfix nur, wenn sie derselben Konto-Person gehört */
export function gesendet(sp: Speicher | null, o: FeldOrt) {
  if (o.dirty) schreib(sp, o.dirty, null);
  if (eigeneGlobaleMarke(sp, o) !== null) schreib(sp, globalDirty(o.feld), null);
}

/** Der Wert, der gerade wartet, oder null: mit Marke des Fachs dessen eigener Wert, sonst der Wert aus der Marke ohne Präfix */
export function wartenderWert(sp: Speicher | null, o: FeldOrt, gueltig: (v: unknown) => boolean): string | null {
  if (o.dirty && lies(sp, o.dirty) === "1") {
    const f = lies(sp, o.key);
    return gueltig(f) ? f : null;
  }
  if (!istGlobal(sp, o)) return null;
  const g = eigeneGlobaleMarke(sp, o);
  return gueltig(g) ? g : null;
}

export const nutzerSchluessel = (dash: string) => `${dash}-prefs-nutzer`;

/** Werte und Marken ohne Fach-Präfix entfernen (Personenwechsel, Abmelden) */
export function vergissGlobaleWerte(sp: Speicher | null) {
  for (const feld of Object.keys(GLOBAL_SCHLUESSEL) as GlobalFeld[]) {
    schreib(sp, globalDirty(feld), null);
    if (feld === "ton") merkeKontoTon(sp, null);
    else schreib(sp, GLOBAL_SCHLUESSEL[feld], null);
  }
}

/**
 * Angemeldete Person dieses Fachs (users.id oder null = abgemeldet) mit der zuletzt gemerkten vergleichen: Abmelden nach einer Anmeldung oder eine
 * andere Person löscht Werte und Marken ohne Präfix. Liefert true, wenn gelöscht wurde.
 */
export function nutzerWechsel(sp: Speicher | null, dash: string, userId: string | null): boolean {
  const vorher = lies(sp, nutzerSchluessel(dash));
  const wechsel = vorher !== null && vorher !== userId;
  if (wechsel) vergissGlobaleWerte(sp);
  if (vorher !== userId) schreib(sp, nutzerSchluessel(dash), userId);
  return wechsel;
}

// --- Ton aus dem Konto ---------------------------------------------------------------------------------------------------------

const tonHoerer = new Set<() => void>();

/** Bei einer Änderung des Tons aus dem Konto rufen (Musik-Welt: Anzeige des Ton-Knopfs) */
export function beiKontoTon(rufen: () => void): () => void {
  tonHoerer.add(rufen);
  return () => void tonHoerer.delete(rufen);
}

/** Ton aus dem Konto merken („an“/„aus“) oder entfernen (null); meldet eine Änderung an beiKontoTon */
export function merkeKontoTon(sp: Speicher | null, wert: "an" | "aus" | null) {
  const vorher = lies(sp, GLOBAL_SCHLUESSEL.ton);
  schreib(sp, GLOBAL_SCHLUESSEL.ton, wert);
  if (vorher !== wert) tonHoerer.forEach((rufen) => rufen());
}

/**
 * Ton aus dem Konto („an“/„aus“, von globalePrefs.ts beim Anmelden gemerkt) oder null. Ein Wert auf dem Gerät (Musik-Welt) hat Vorrang (musikAudio.ts).
 * Ohne Profil, damit die Musik-Welt es auch ohne App-Rahmen lesen kann.
 */
export function kontoTon(sp?: Speicher | null): boolean | null {
  let speicher = sp ?? null;
  if (sp === undefined) { try { speicher = typeof localStorage === "undefined" ? null : localStorage; } catch { speicher = null; } }
  const v = lies(speicher, GLOBAL_SCHLUESSEL.ton);
  return v === "an" ? true : v === "aus" ? false : null;
}
