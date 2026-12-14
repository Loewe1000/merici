// Eine gemeinsame Redirect-URI für alle Fächer (Plan einheitliche Anmeldung, Paket 1C). Reines JavaScript ohne Abhängigkeiten, damit der
// Verteiler (apps/merici-alle/verteiler.mjs), die Fach-Server (oidc.ts) und die Spike-Seite dieselben Regeln lesen.
//
// OIDC_GEMEINSAMER_CALLBACK (Standard aus; global, ohne Fach-Präfix): Ist er an, steht beim Anbieter (IServ, Microsoft …) genau eine
// Redirect-URI je Anbieter: <Wurzel>/auth/iserv/callback (bzw. <Wurzel>/auth/sso/<id>/callback), Wurzel = PUBLIC_URL des Verteilers ohne
// Fach. Das Fach, das die Anmeldung begonnen hat, steht als Präfix im state: „<fach>.<zufall>“. Der Verteiler liest das Präfix, prüft es
// gegen seine feste Fächerliste und reicht die Anfrage intern (kein Weiterleiten des Browsers) an /<fach>/auth/…/callback weiter. Der
// Callback im Fach prüft, dass das Präfix das eigene Fach ist. Ein unbekanntes oder fehlendes Präfix gibt 400, nie eine Weiterleitung.
// Ohne den Schalter bleibt alles wie vorher (eine Redirect-URI je Fach-Pfad).
//
// Die sub des Anbieters hängt am Client, nicht an der Redirect-URI: eine andere Redirect-URI ändert die Identität einer Person nicht.

/** Werte, die als „an“ gelten (alles andere, auch ein Tippfehler, gilt als aus: lieber zu wenig als ungewollt ein) */
const AN = new Set(["an", "ein", "ja", "true", "1", "on"]);

export const GEMEINSAMER_CALLBACK_SCHALTER = "OIDC_GEMEINSAMER_CALLBACK";

/** Präfix des Spike-0b im state („spike.<zufall>“, nur Testsystem) */
export const SPIKE_PRAEFIX = "spike";

const FACH_NAME = /^[a-z0-9-]{1,32}$/;
/** Callback-Pfade, die der Verteiler am Wurzelpfad annimmt: /auth/iserv/callback und /auth/sso/<id>/callback (Anbieter aus der Verwaltung) */
const CALLBACK_PFAD = /^\/auth\/(iserv|sso\/[A-Za-z0-9._~-]{1,100})\/callback$/;
/** state mit Präfix: „<fach>.<zufall>“ (der Zufall aus Base64url oder Hex) */
const STATE = /^([a-z0-9-]{1,32})\.([A-Za-z0-9_~-][A-Za-z0-9._~-]{0,199})$/;

/** Ist die gemeinsame Redirect-URI eingeschaltet? Standard: nein. */
export function gemeinsamerCallbackAn(env = process.env) {
  return AN.has((env[GEMEINSAMER_CALLBACK_SCHALTER] ?? "").trim().toLowerCase());
}

/** Gültiger Fachname (klein, Ziffern, Bindestrich) oder null */
export function fachName(wert) {
  const f = String(wert ?? "").trim().toLowerCase();
  return FACH_NAME.test(f) ? f : null;
}

/** state mit Fach-Präfix: „<fach>.<zufall>“ */
export const stateMitPraefix = (fach, zufall) => `${fach}.${zufall}`;

/** Zerlegt einen state in Präfix und Rest, oder null (kein Präfix, zu lang, unerlaubte Zeichen) */
export function zerlegeState(state) {
  const m = typeof state === "string" ? STATE.exec(state) : null;
  return m ? { praefix: m[1], rest: m[2] } : null;
}

/** Gehört dieser state zum Fach (Präfix gleich)? */
export const stateGehoertZu = (state, fach) => zerlegeState(state)?.praefix === fach;

/** Anbieter-Pfad eines Callback-Pfads am Wurzelpfad („/auth/iserv“ oder „/auth/sso/<id>“), sonst null. Der Pfad wird nie dekodiert. */
export function callbackAnbieterPfad(pfad) {
  const m = typeof pfad === "string" ? CALLBACK_PFAD.exec(pfad) : null;
  return m ? `/auth/${m[1]}` : null;
}

/**
 * Wohin gehört ein Callback am Wurzelpfad? `pfad` ohne Query, `suche` ist die Query (mit oder ohne „?“), `faecher` die feste Liste der
 * laufenden Fächer, `spike` ob die Spike-Seite aktiv ist (nur Testsystem). Ergebnis:
 *   null                                   kein Callback-Pfad (der Verteiler behandelt die Anfrage wie sonst)
 *   { art: "fach", fach, pfad }            intern an /<fach><pfad> weiterreichen (pfad = „/auth/iserv/callback“ …)
 *   { art: "spike" }                       an die Spike-Route /spike-0b/rueck
 *   { art: "ungueltig" }                   400: Präfix fehlt, doppelt, unbekannt oder unerlaubt
 */
export function waehleCallbackZiel({ pfad, suche = "", faecher, spike = false }) {
  const anbieter = callbackAnbieterPfad(pfad);
  if (!anbieter) return null;
  const werte = new URLSearchParams(suche).getAll("state");
  if (werte.length !== 1) return { art: "ungueltig" };
  const teile = zerlegeState(werte[0]);
  if (!teile) return { art: "ungueltig" };
  if (teile.praefix === SPIKE_PRAEFIX) return spike && anbieter === "/auth/iserv" ? { art: "spike" } : { art: "ungueltig" };
  if (!faecher.includes(teile.praefix)) return { art: "ungueltig" };
  return { art: "fach", fach: teile.praefix, pfad: `${anbieter}/callback` };
}

/**
 * Wurzel-Adresse und Fach, wenn dieser Fach-Server die gemeinsame Redirect-URI nutzt: Schalter an, MERICI_FACH gesetzt und die PUBLIC_URL des
 * Fachs endet auf „/<fach>“ (so setzt der Verteiler sie). Sonst null (Einzel-Container, Entwicklung: alles wie vorher, ein Verteiler fehlt dort).
 */
export function gemeinsamerCallback(publicUrl, env = process.env) {
  if (!gemeinsamerCallbackAn(env)) return null;
  const fach = fachName(env.MERICI_FACH);
  if (!fach) return null;
  const url = String(publicUrl ?? "").replace(/\/+$/, "");
  const ende = `/${fach}`;
  if (!url.endsWith(ende)) return null;
  const wurzel = url.slice(0, -ende.length);
  return /^https?:\/\/[^/]+(\/.*)?$/i.test(wurzel) ? { fach, wurzel } : null;
}
