// Die Fächer des gemeinsamen Containers und die Umgebung, mit der jedes Fach läuft. Gemeinsam für verteiler.mjs (Server)
// und fach.mjs (Skripte wie admin-reset-password), damit beide dieselbe Datenbank und dieselbe Adresse sehen.

import path from "node:path";

/** Fach → Ordner, Datenbankdatei (alte Namen aus Kompatibilität, wie in den einzelnen Containern) und interner Port */
export const ALLE = {
  mathe: { app: "merici-mathe", db: "mericimathe.sqlite", port: 8801 },
  physik: { app: "merici-physik", db: "angelektron.sqlite", port: 8802 },
  informatik: { app: "merici-informatik", db: "nutrotto.sqlite", port: 8803 },
  musik: { app: "merici-musik", db: "mericimusik.sqlite", port: 8804 },
};

/**
 * Umgebung eines Fachs: alle gemeinsamen Variablen, dazu FACH__XYZ als XYZ (Variablen anderer Fächer fallen weg).
 * PUBLIC_URL endet auf das Fach, PORT und TRUST_PROXY_HOPS gelten für den Weg über den Verteiler.
 */
export function fachUmgebung(fach, env, { publicUrl, hops, datenOrdner }) {
  const { db, port: innen } = ALLE[fach];
  const eigene = {};
  const praefix = fach.toUpperCase() + "__";
  for (const [k, v] of Object.entries(env)) if (k.startsWith(praefix)) eigene[k.slice(praefix.length)] = v;
  const fremd = Object.keys(ALLE).map((f) => f.toUpperCase() + "__");
  const geteilt = Object.fromEntries(Object.entries(env).filter(([k]) => !fremd.some((p) => k.startsWith(p))));
  return {
    ...geteilt,
    NODE_ENV: env.NODE_ENV ?? "production",
    DATABASE_PATH: path.join(datenOrdner, db),
    ...eigene,
    // fest: der Verteiler spricht die Fach-Server intern an
    PORT: String(innen),
    PUBLIC_URL: `${publicUrl}/${fach}`,
    TRUST_PROXY_HOPS: String(hops + 1),
  };
}
