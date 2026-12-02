// Hilfen für die Übungen von Physik 7, Abschnitt 4.2 und 4.3 mit dem Format „elektronenkreis“ (Beispiel-Helfer, noch ohne Übung gebaut von der Formatarbeit).
import type { Content, ElektronenkreisContent, ElektronenkreisGap, ElektronenkreisSzene, Rng } from "../types";
import { kreisAufbau, standardStellen } from "../physik/elektronenkreis";
import { pick } from "./phy11-util";


// ---------------------------------------------------------------------------
// Stromkreis im Elektronenmodell (Format „elektronenkreis“, noch ohne Übung): Beispiel-Helfer für die späteren Generatoren von 4.2 und 4.3
// (strom-elektronenmodell, strom-richtung, kreis-elektronen-energie, stromst-reihe).

/** Lücke „Pfeile setzen“: art = Richtung der Elektronen, technische Stromrichtung oder Energiestrom; Szene und markierte Stellen siehe ElektronenkreisGap */
export const elektronenkreisGap = (g: Omit<ElektronenkreisGap, "gap" | "modus">): Content => ({ t: "elektronenkreis", draw: { gap: "elektronenkreis", modus: "richtung", ...g } });
/** nur Anzeige: Versuch mit Schalter (zeigen, an, wahl, richtungen) oder ruhendes Bild für Karten (still, verteilung) */
export const elektronenkreisBild = (c: Omit<ElektronenkreisContent, "t" | "draw">): Content => ({ t: "elektronenkreis", ...c });
/** Karte für choice.cards: ruhendes Bild des Kreises mit einer Verteilung der Elektronen */
export const elektronenkreisKarte = (verteilung: NonNullable<ElektronenkreisContent["verteilung"]>, szene?: ElektronenkreisSzene): Content =>
  elektronenkreisBild({ still: true, verteilung, ...(szene ? { szene } : {}) });

/** zufällige Szene (Verbraucher, Reihe oder Parallel, Strommesser); die LED nur in Reihe oder einfach mit vertauschten Polen */
export function elektronenkreisSzene(rng: Rng, opt: { zweite?: ElektronenkreisSzene["zweite"] | "zufall"; vertauscht?: boolean; last?: ElektronenkreisSzene["last"] } = {}): ElektronenkreisSzene {
  const zweite = opt.zweite === "zufall" ? pick(rng, [undefined, "reihe", "parallel"] as const) : opt.zweite;
  const last = opt.last ?? pick(rng, ["lampe", "lampe", "motor", "led"] as const);
  const vertauscht = !!opt.vertauscht && !(last === "led" && zweite === "parallel");
  return { last, ...(zweite ? { zweite } : {}), ...(rng() < 0.5 ? { strommesser: true } : {}), ...(vertauscht ? { polung: "vertauscht" as const } : {}) };
}

/**
 * Beispiel: Pfeile für eine Richtung setzen. Energie: alle Leitungsstücke zwischen den Bauteilen (mit und ohne Energiestrom);
 * Elektronen und technische Richtung: vier bis sechs der Stücke, mindestens eines vor und eines hinter dem ersten Verbraucher.
 */
export function elektronenkreisBeispiel(rng: Rng, art: ElektronenkreisGap["art"], opt: { szene?: ElektronenkreisSzene; beobachten?: boolean; zeigen?: ElektronenkreisGap["zeigen"] } = {}): Content {
  const szene = opt.szene ?? elektronenkreisSzene(rng, { zweite: "zufall" });
  const alle = standardStellen(szene);
  let stellen = alle;
  if (art !== "energie") {
    const aufbau = kreisAufbau(szene);
    const hinter = alle.filter((id) => aufbau.stuecke.find((s) => s.id === id)!.hinter), davor = alle.filter((id) => !hinter.includes(id));
    const n = Math.min(alle.length, pick(rng, [4, 5, 6]));
    const wahl = new Set<string>([pick(rng, davor), pick(rng, hinter)]);
    while (wahl.size < n) wahl.add(pick(rng, alle));
    stellen = alle.filter((id) => wahl.has(id));
  }
  return elektronenkreisGap({ art, szene, stellen, ...(opt.beobachten ? { beobachten: true } : {}), ...(opt.zeigen ? { zeigen: opt.zeigen } : {}) });
}
