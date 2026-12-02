// Hilfen für die Übungen von 4.1 und 4.2 (Format „ladung“): Körper, Lücken, Reibpaare, Beispiel-Helfer.
import type { Content, ElektronenkreisContent, ElektronenkreisSzene, LadungArt, LadungBeobachtung, LadungGap, LadungKoerper, Rng } from "../types";
import { kreisAufbau, standardStellen } from "../physik/elektronenkreis";
import { beobachtungPasst, ladungLoesungen, wirkungWahr, zeichenWert } from "../physik/ladung";
import { pick } from "./phy11-util";

// ---------------------------------------------------------------------------
// Geladene Körper (Format „ladung“, noch ohne Übung): Beispiel-Helfer für die späteren Generatoren von 4.1 (ladung-reiben, ladung-arten,
// ladung-elektronen, ladung-kraftpfeile). e = Elektronenüberschuss (negativ = Mangel, 0 = neutral).

export const koerper = (art: LadungArt, e: number, extra: { name?: string; fest?: boolean } = {}): LadungKoerper => ({ art, e, ...extra });
export const ladungGap = (g: Omit<LadungGap, "gap">): Content => ({ t: "ladung", draw: { gap: "ladung", ...g } });
/** nur Anzeige: Körper nebeneinander, mit allen Zeichen, nur dem Gesamtzeichen oder ohne */
export const ladungBild = (koerper: LadungKoerper[], anzeige: LadungGap["anzeige"] = "zeichen", caption?: string): Content => ({ t: "ladung", koerper, anzeige, ...(caption ? { caption } : {}) });

/** Reibpaare: Wer gibt Elektronen ab? (Index 0 = erster Körper) Wolltuch gibt an Kunststoff, Folie und Ballon ab; Glas gibt an Wolltuch ab. */
export const REIBPAARE: { a: LadungArt; b: LadungArt; abgeber: 0 | 1 }[] = [
  { a: "ballon", b: "wolltuch", abgeber: 1 },
  { a: "kunststoffstab", b: "wolltuch", abgeber: 1 },
  { a: "folie", b: "wolltuch", abgeber: 1 },
  { a: "glasstab", b: "wolltuch", abgeber: 0 },
  { a: "kamm", b: "haare", abgeber: 1 },
];

/** Beispiel: Reiben mit Ziel („Reibe, bis der Ballon 3 Elektronen zu viel hat“) oder als Versuch (ziel weglassen) */
export function ladungReibenBeispiel(rng: Rng, opt: { ziel?: boolean; richtungWaehlen?: boolean; anzeige?: LadungGap["anzeige"] } = {}): Content {
  const paar = pick(rng, REIBPAARE);
  const nehmer = 1 - paar.abgeber;
  const n = pick(rng, [2, 3, 4, 5]);
  return ladungGap({
    modus: "reiben", koerper: [koerper(paar.a, 0), koerper(paar.b, 0)], abgeber: paar.abgeber, anzeige: opt.anzeige ?? "zeichen",
    ...(opt.ziel ? { ziel: { koerper: nehmer, e: n } } : {}), ...(opt.richtungWaehlen ? { richtungWaehlen: true } : {}),
  });
}

/** Beispiel: Wirkung zweier geladener Kugeln oder Stäbe (zufällig gleich- oder ungleichnamig, mit Wunsch nach einem ungeladenen Körper) */
export function ladungWirkungBeispiel(rng: Rng, opt: { mitNeutral?: boolean } = {}): Content {
  const a = koerper("kunststoffstab", pick(rng, [-1, 1]) * pick(rng, [1, 2, 3]));
  const e2 = opt.mitNeutral ? 0 : pick(rng, [-3, -2, -1, 1, 2, 3]);
  return ladungGap({ modus: "wirkung", koerper: [a, koerper("glasstab", e2)], anzeige: "gesamt" });
}

/**
 * Beispiel: Rätsel „Aus Beobachtungen auf Ladungen schließen“: drei Kugeln A, B, C, A ist vorgegeben; die Beobachtungen (A stößt B ab, B zieht C an …)
 * legen die Ladung von B und C eindeutig fest. Gibt es in 40 Würfen keine eindeutige Lösung, wird die Ausnahme geworfen.
 */
export function ladungRaetselBeispiel(rng: Rng): Content {
  const paare: [number, number][] = [[0, 1], [1, 2], [0, 2]];
  for (let versuch = 0; versuch < 40; versuch++) {
    const e = [0, 1, 2].map(() => pick(rng, [-2, -1, 1, 2]));
    const m = e.map((x, i) => koerper("kugel", x, { name: "ABC"[i]!, ...(i === 0 ? { fest: true } : {}) }));
    const bs: LadungBeobachtung[] = paare.map(([a, b]) => ({ a, b, wirkung: wirkungWahr(e[a]!, e[b]!) === 2 ? "abstossen" : "anziehen" }));
    if (!bs.every((o) => beobachtungPasst(o.wirkung, zeichenWert(e[o.a]!), zeichenWert(e[o.b]!)))) continue;
    const gap: LadungGap = { gap: "ladung", modus: "zeichen", koerper: m, anzeige: "keine", beobachtungen: bs.slice(0, 2) };
    if (ladungLoesungen(gap) === 1) return { t: "ladung", draw: gap };
    const voll: LadungGap = { ...gap, beobachtungen: bs };
    if (ladungLoesungen(voll) === 1) return { t: "ladung", draw: voll };
  }
  throw new Error("Ladung: kein eindeutiges Rätsel gefunden");
}

// ---------------------------------------------------------------------------
// Stromkreis im Elektronenmodell (Format „elektronenkreis“): eigene Helfer für 4.2 (unabhängig von blocks/phy7-kreis.ts)

export const ekBild = (c: Omit<ElektronenkreisContent, "t" | "draw">): Content => ({ t: "elektronenkreis", ...c });
/** Karte für choice.cards: ruhendes Bild mit einer Verteilung der Elektronen */
export const ekKarte = (verteilung: NonNullable<ElektronenkreisContent["verteilung"]>, szene?: ElektronenkreisSzene, an = false): Content => ekBild({ still: true, verteilung, ...(an ? { an: true } : {}), ...(szene ? { szene } : {}) });
/** zufällige Szene; die LED nur in Reihe oder einfach mit vertauschten Polen */
export function ekSzene(rng: Rng, opt: { zweite?: ElektronenkreisSzene["zweite"] | "zufall"; vertauscht?: boolean; last?: ElektronenkreisSzene["last"] } = {}): ElektronenkreisSzene {
  const zweite = opt.zweite === "zufall" ? pick(rng, [undefined, "reihe", "parallel"] as const) : opt.zweite;
  const last = opt.last ?? pick(rng, ["lampe", "lampe", "motor", "led"] as const);
  const vertauscht = !!opt.vertauscht && !(last === "led" && zweite === "parallel");
  return { last, ...(zweite ? { zweite } : {}), ...(rng() < 0.5 ? { strommesser: true } : {}), ...(vertauscht ? { polung: "vertauscht" as const } : {}) };
}
/** Lücke „Pfeile setzen“ mit vier bis sechs markierten Stellen, davon mindestens eine vor und eine hinter dem ersten Verbraucher */
export function ekPfeile(rng: Rng, art: "elektronen" | "technisch", opt: { szene: ElektronenkreisSzene; beobachten?: boolean }): Content {
  const alle = standardStellen(opt.szene);
  const aufbau = kreisAufbau(opt.szene);
  const hinter = alle.filter((id) => aufbau.stuecke.find((s) => s.id === id)!.hinter), davor = alle.filter((id) => !hinter.includes(id));
  const n = Math.min(alle.length, pick(rng, [4, 5, 6]));
  const wahl = new Set<string>([pick(rng, davor), pick(rng, hinter)]);
  while (wahl.size < n) wahl.add(pick(rng, alle));
  const stellen = alle.filter((id) => wahl.has(id));
  return { t: "elektronenkreis", draw: { gap: "elektronenkreis", modus: "richtung", art, szene: opt.szene, stellen, zeigen: "elektronen" as const, ...(opt.beobachten ? { beobachten: true } : {}) } };
}
