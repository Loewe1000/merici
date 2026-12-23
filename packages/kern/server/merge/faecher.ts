// Die Fächer des gemeinsamen Containers für Werkzeuge ohne App-Bezug (merici-daten). Gleiche Werte wie apps/merici-alle/faecher.mjs
// (Test merge-faecher prüft die Übereinstimmung). Dateinamen und Salze sind alte Namen aus Kompatibilität und ändern sich nie.

import path from "node:path";

export interface FachInfo {
  /** kurzer Schlüssel und Präfix in der Gesamtdatei (<fach>__<tabelle>) */
  fach: string;
  /** Ordner unter apps/ */
  app: string;
  /** Datei der bisherigen Einzel-Datenbank */
  datei: string;
  /** Salz der verschlüsselten KI-Schlüssel (server/profil.app.ts, salts.aiKeys) */
  aiSalz: string;
}

export const FAECHER: readonly FachInfo[] = [
  { fach: "mathe", app: "merici-mathe", datei: "mericimathe.sqlite", aiSalz: "mericimathe" },
  { fach: "physik", app: "merici-physik", datei: "angelektron.sqlite", aiSalz: "angelektron" },
  { fach: "informatik", app: "merici-informatik", datei: "nutrotto.sqlite", aiSalz: "nutrotto" },
  { fach: "musik", app: "merici-musik", datei: "mericimusik.sqlite", aiSalz: "mericimusik" },
  { fach: "deutsch", app: "merici-deutsch", datei: "mericideutsch.sqlite", aiSalz: "mericideutsch" },
  { fach: "englisch", app: "merici-englisch", datei: "mericienglisch.sqlite", aiSalz: "mericienglisch" },
  { fach: "franzoesisch", app: "merici-franzoesisch", datei: "mericifranzoesisch.sqlite", aiSalz: "mericifranzoesisch" },
  { fach: "spanisch", app: "merici-spanisch", datei: "mericispanisch.sqlite", aiSalz: "mericispanisch" },
  { fach: "latein", app: "merici-latein", datei: "mericilatein.sqlite", aiSalz: "mericilatein" },
];

/** Einzeldatei eines Fachs als Quelle der Übernahme: <FACH>__DATABASE_PATH, sonst der alte Name im Datenordner (wie apps/merici-alle/faecher.mjs, einzelDatei) */
export function quellDatei(fach: string, ordner: string, env: NodeJS.ProcessEnv = {}): string {
  const eigen = env[`${fach.toUpperCase()}__DATABASE_PATH`]?.trim();
  const gesamt = path.resolve(ordner, "merici.sqlite");
  if (eigen && path.resolve(ordner, eigen) !== gesamt) return path.resolve(ordner, eigen);
  return path.join(ordner, fachInfo(fach).datei);
}

export const fachInfo = (fach: string): FachInfo => {
  const info = FAECHER.find((f) => f.fach === fach);
  if (!info) throw new Error(`Unbekanntes Fach „${fach}“ (möglich: ${FAECHER.map((f) => f.fach).join(", ")})`);
  return info;
};

/** Umgebung eines Fachs wie im Container: FACH__XYZ überschreibt XYZ (apps/merici-alle/faecher.mjs, fachUmgebung) */
export function fachEnv(fach: string, env: NodeJS.ProcessEnv): Record<string, string | undefined> {
  const praefix = fach.toUpperCase() + "__";
  const fremd = FAECHER.map((f) => f.fach.toUpperCase() + "__");
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) if (!fremd.some((p) => k.startsWith(p))) out[k] = v;
  for (const [k, v] of Object.entries(env)) if (k.startsWith(praefix)) out[k.slice(praefix.length)] = v;
  return out;
}
