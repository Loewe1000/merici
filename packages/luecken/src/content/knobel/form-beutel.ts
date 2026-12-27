// Form „beutel“ des Zahlenbretts: vier Beutel (Ida und Tom, links und rechts) mit roten und weißen Kugeln füllen. Felder je Beutel rot, weiß in der Reihenfolge
// Ida links, Ida rechts, Tom links, Tom rechts. Unter jedem Beutel steht die Chance auf Rot, zusammengekippt wird erst nach „Prüfen“.
import { genitive } from "@schule/kern/src/content/names";
import { knobelForm } from "./arten";
import { imBereich } from "./brett";
import { bruch, bruchText } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface BeutelAngabe { /** wem die Beutel gehören; stehen im Brett, damit die Namenssperre sie überall gleich ersetzt */ namen: [string, string]; /** so viele rote und weiße Kugeln sind auf die offenen Beutel zu verteilen, alle */ vorrat?: [number, number] }
declare module "./typen" {
  interface ZahlenFormen { beutel: true }
  interface ZahlenBrett { beutel?: BeutelAngabe }
}

export type Kugeln = readonly [rot: number, weiss: number];
export const beutelNamen = ([a, b]: readonly [string, string]): string[] => [a, a, b, b].map((n, i) => `${genitive(n)} Beutel ${i % 2 ? "rechts" : "links"}`);
export const beutelVon = (stand: Stand): Kugeln[] => { const w = stand.art === "zahlen" ? stand.texte.map(Number) : []; return [0, 1, 2, 3].map((i) => [w[2 * i] ?? 0, w[2 * i + 1] ?? 0] as const); };
export const zusammen = (b: readonly Kugeln[]): [Kugeln, Kugeln] => [[b[0][0] + b[1][0], b[0][1] + b[1][1]], [b[2][0] + b[3][0], b[2][1] + b[3][1]]];
/** Chance auf Rot, ungekürzt „3/6“; null = leer */
export const chance = ([r, w]: Kugeln): string | null => (r + w ? `${r}/${r + w}` : null);
/** > 0: a hat die bessere Chance; über Kreuz, nur ganze Zahlen */
export const vergleicheChance = (a: Kugeln, b: Kugeln): number => a[0] * (b[0] + b[1]) - b[0] * (a[0] + a[1]);
/** offener Beutel (kein Schloss)? */
export const beutelOffen = (brett: ZahlenBrett, i: number): boolean => brett.felder[2 * i]?.fest === undefined;
/** was vom Vorrat noch nicht verteilt ist */
export function kugelRest(brett: ZahlenBrett, stand: Stand): [number, number] | null {
  const { vorrat } = brett.beutel!;
  if (!vorrat) return null;
  const offen = beutelVon(stand).filter((_, i) => beutelOffen(brett, i));
  return [0, 1].map((f) => vorrat[f] - offen.reduce((a, b) => a + b[f], 0)) as [number, number];
}
/** Geht dieser Wert in diesem Feld? (Bereich und Vorrat der Farbe) */
export function kannKugeln(brett: ZahlenBrett, stand: Stand, feld: number, wert: number): boolean {
  if (stand.art !== "zahlen" || brett.felder[feld].fest !== undefined || !imBereich(brett.felder[feld], wert)) return false;
  const rest = kugelRest(brett, stand), jetzt = Number(stand.texte[feld]);
  return !rest || wert - jetzt <= rest[feld % 2];
}

knobelForm("zahlen", "beutel", {
  passt: (brett, s) => kugelRest(brett, s)?.every((r) => r >= 0) ?? true,
  fehlt: (brett, s) => {
    const rest = kugelRest(brett, s), n = rest ? rest[0] + rest[1] : 0, leer = beutelVon(s).findIndex(([r, w]) => r + w === 0);
    return n ? `Es ${n === 1 ? "ist noch 1 Kugel" : `sind noch ${n} Kugeln`} übrig.` : leer >= 0 ? `${beutelNamen(brett.beutel!.namen)[leer]} ist leer.` : null;
  },
  brettText: (brett) => `Vier Beutel mit roten und weißen Kugeln: ${beutelNamen(brett.beutel!.namen).map((name, i) => `${name} ${beutelOffen(brett, i) ? "offen" : `${brett.felder[2 * i].fest} rot, ${brett.felder[2 * i + 1].fest} weiß`}`).join("; ")}.${brett.beutel!.vorrat ? ` Zu verteilen: ${brett.beutel!.vorrat[0]} rote, ${brett.beutel!.vorrat[1]} weiße.` : ` Je Farbe höchstens ${brett.felder.find((f) => f.fest === undefined)?.bis}.`}`,
  standText: (brett, s) => beutelVon(s).flatMap(([r, w], i) => (beutelOffen(brett, i) ? [`${beutelNamen(brett.beutel!.namen)[i]} ${r} rot, ${w} weiß`] : [])).join("; "),
  maengel: (brett) => (brett.beutel?.namen?.length === 2 && brett.felder.length === 8 && brett.felder.every((f, i) => f.stell === "stufen" && (f.fest === undefined) === beutelOffen(brett, Math.floor(i / 2))) ? [] : ["Beutel: acht Felder mit Stufen, je Beutel beide Farben fest oder beide offen, dazu zwei Namen"]),
});

const lies = (v: Versuch) => beutelVon(v.stand), gekuerzt = ([r, w]: Kugeln) => bruchText(bruch(r, r + w));
/** Links und rechts liegt Ida vorn, zusammengekippt Tom; stellen = [[Beutel], [Beutel]] bzw. [[4], [5]] für die Schüsseln */
knobelRegel("beutel.vergleich", (v) => {
  const b = lies(v), alle = zusammen(b), [ida, tom] = (v.brett as ZahlenBrett).beutel!.namen;
  for (const [i, wo] of ["Links", "Rechts"].entries()) {
    const d = vergleicheChance(b[i], b[i + 2]);
    if (d <= 0) return { text: `${wo} ${d === 0 ? `haben beide ${gekuerzt(b[i])}` : `hat ${tom} ${chance(b[i + 2])} und ${ida} ${chance(b[i])}`}. ${ida} soll vorn liegen.`, stellen: [[i], [i + 2]] };
  }
  const d = vergleicheChance(alle[1], alle[0]);
  return d > 0 ? null : { text: `Zusammen ${d === 0 ? `haben beide ${gekuerzt(alle[0])}` : `hat ${ida} ${chance(alle[0])} und ${tom} ${chance(alle[1])}`}. ${tom} soll vorn liegen.`, stellen: [[4], [5]] };
});
