// Term-Transporter zu zweit an zwei Geräten, angemeldet bei den Lernspielen: Der Server (server/activities.app.ts) hält den Stand
// und prüft jeden Zug. Nur Regeln, kein React.
import { registriereSpiele } from "@schule/kern/src/spiele";
import type { SpielDef } from "@schule/kern/src/spiele/types";
import { VARIANTEN, ergebnis, sicht, start, zug, type ZuZweitStand } from "./spiel/zuzweit-regeln.js";

export const TERM_ZU_ZWEIT: SpielDef<ZuZweitStand, unknown> = {
  id: "term-transporter-zu-zweit",
  titel: "Term-Transporter zu zweit",
  varianten: VARIANTEN.map(({ id, titel, kurz }) => ({ id, titel, kurz })),
  start: (variante, rnd) => start(variante, rnd),
  zug,
  sicht,
  ergebnis,
  // Beide spielen gleichzeitig, und eine Partie geht über beliebig viele Runden
  amZug: () => null,
  sieger: () => null,
  appZug: () => { throw new Error("Dieses Spiel gibt es nur zu zweit."); },
};

registriereSpiele([{ zug: TERM_ZU_ZWEIT }]);
