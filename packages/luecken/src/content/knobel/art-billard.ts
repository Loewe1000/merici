// Brettart „billard“: eine Kugel auf einem Tisch mit Kästchen, Stoß „so viel hoch, so viel rechts“ (negativ = runter, links). Sie prallt an jeder Bande
// im gleichen Winkel ab. Gerechnet wird exakt auf dem aufgeklappten Tisch: Dort ist der Weg gerade, getroffen wird ein Bild der roten Kugel.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

type Ort = [x: number, y: number];
export interface BillardBrett {
  art: "billard";
  tisch: Ort;
  start: Ort;
  rot: Ort;
  /** genau so viele Banden vor dem Treffer; fehlt = beliebig viele bis 9 */
  banden?: number;
  /** liegen auf dem Weg, müssen vorher eingesammelt werden */
  muenzen?: Ort[];
}
export interface BillardStand { art: "billard"; hoch: number; rechts: number }
declare module "./typen" {
  interface BrettArten { billard: BillardBrett }
  interface StandArten { billard: BillardStand }
}
/** nach so vielen Banden bleibt die Kugel liegen, wenn keine Zahl gesucht ist */
export const LIEGT_NACH = 9;
export const BIS = 9;
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));
/** Ort auf dem aufgeklappten Tisch zurück auf den echten: x von 0 bis breite, immer hin und her */
export const zurueck = (x: number, breite: number): number => { const m = ((x % (2 * breite)) + 2 * breite) % (2 * breite); return m > breite ? 2 * breite - m : m; };

export interface Lauf {
  wie: "rot" | "ecke" | "vorbei";
  /** Banden bis zum Ende */
  banden: number;
  /** Ende auf dem aufgeklappten Tisch */
  ende: Ort;
  /** Stellen im aufgeklappten Tisch, an denen eine Bande getroffen wird */
  stoesse: Ort[];
  /** eingesammelte Münzen: Nummer und Ort im aufgeklappten Tisch */
  muenzen: { nr: number; ort: Ort }[];
  /** kleinster Abstand zur roten Kugel in Kästchen */
  knapp: number;
}
export function lauf({ tisch: [b, h], start: [sx, sy], rot, banden, muenzen = [] }: BillardBrett, { hoch, rechts }: Pick<BillardStand, "hoch" | "rechts">): Lauf {
  const g = ggt(rechts, hoch), p = rechts / g, q = hoch / g, hoechstens = banden ?? LIEGT_NACH, stoesse: Ort[] = [], gesammelt: Lauf["muenzen"] = [];
  // nächste senkrechte und waagerechte Bande: Zeiten s, zu denen x bzw. y ein Vielfaches der Tischseite ist
  let kx = p > 0 ? 1 : 0, ky = q > 0 ? 1 : 0, s = 1;
  const zeitX = () => (kx * b - sx) / p, zeitY = () => (ky * h - sy) / q, ort = (z: number): Ort => [sx + p * z, sy + q * z];
  let wie: Lauf["wie"] = "vorbei", ende: Ort;
  for (;;) {
    const tx = zeitX(), ty = zeitY(), naechste = Math.min(tx, ty);
    // Gitterpunkte vor der nächsten Bande
    if (s < naechste - 1e-9) {
      const o = ort(s), x = zurueck(o[0], b), y = zurueck(o[1], h);
      if (x === rot[0] && y === rot[1]) { wie = "rot"; ende = o; break; }
      const nr = muenzen.findIndex(([mx, my], i) => mx === x && my === y && !gesammelt.some((m) => m.nr === i));
      if (nr >= 0) gesammelt.push({ nr, ort: o });
      s++; continue;
    }
    if (Math.abs(tx - ty) < 1e-9) { wie = "ecke"; ende = ort(tx); break; }
    if (stoesse.length === hoechstens) { ende = ort(naechste); break; }
    stoesse.push(ort(naechste));
    if (tx < ty) kx += p > 0 ? 1 : -1; else ky += q > 0 ? 1 : -1;
    if (Math.abs(s - naechste) < 1e-9) s++;
  }
  // Abstand des echten Zickzacks zur roten Kugel
  let knapp = 99, von: Ort = [sx, sy];
  for (const zu of [...stoesse, ende]) {
    const mitte: Ort = [(von[0] + zu[0]) / 2, (von[1] + zu[1]) / 2], ax = Math.floor(mitte[0] / b), ay = Math.floor(mitte[1] / h), bild: Ort = [ax % 2 ? (ax + 1) * b - rot[0] : ax * b + rot[0], ay % 2 ? (ay + 1) * h - rot[1] : ay * h + rot[1]];
    const dx = zu[0] - von[0], dy = zu[1] - von[1], w = Math.max(0, Math.min(1, ((bild[0] - von[0]) * dx + (bild[1] - von[1]) * dy) / (dx * dx + dy * dy)));
    knapp = Math.min(knapp, Math.hypot(von[0] + w * dx - bild[0], von[1] + w * dy - bild[1])); von = zu;
  }
  return { wie, banden: stoesse.length, ende, stoesse, muenzen: gesammelt, knapp };
}
export const billardPasst = (b: BillardBrett, s: Pick<BillardStand, "hoch" | "rechts">): boolean => { const l = lauf(b, s); return l.wie === "rot" && (b.banden === undefined || l.banden === b.banden) && l.muenzen.length === (b.muenzen?.length ?? 0); };
/** „2 hoch, 3 rechts“ */
export const stossText = ({ hoch, rechts }: Pick<BillardStand, "hoch" | "rechts">): string => `${Math.abs(hoch)} ${hoch < 0 ? "runter" : "hoch"}, ${Math.abs(rechts)} ${rechts < 0 ? "links" : "rechts"}`;
const erlaubt = (n: unknown): boolean => typeof n === "number" && Number.isInteger(n) && n !== 0 && Math.abs(n) <= BIS;

knobelArt("billard", {
  leer: () => ({ art: "billard", hoch: 1, rechts: 1 }),
  istStand: (w) => erlaubt(w.hoch) && erlaubt(w.rechts),
  passt: (_, s) => erlaubt(s.hoch) && erlaubt(s.rechts),
  fehlt: () => null,
  brettText: (b) => `Billardtisch ${b.tisch[0]} mal ${b.tisch[1]} Kästchen, weiße Kugel auf (${b.start.join("|")}), rote auf (${b.rot.join("|")})${b.muenzen?.length ? `, Münzen auf ${b.muenzen.map((m) => `(${m.join("|")})`).join(" und ")}` : ""}. Eingestellt wird, wie viel es hoch oder runter und rechts oder links geht (1 bis ${BIS}).${b.banden === undefined ? "" : ` Treffer nach genau ${b.banden} ${b.banden === 1 ? "Bande" : "Banden"}.`}`,
  standText: (_, s) => stossText(s),
  nachbarn: (_, l) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, c]) => ({ ...l, hoch: l.hoch + a, rechts: l.rechts + c })).filter((s) => erlaubt(s.hoch) && erlaubt(s.rechts)),
  maengel: (b) => ([b.start, b.rot, ...(b.muenzen ?? [])].every(([x, y]) => x > 0 && y > 0 && x < b.tisch[0] && y < b.tisch[1]) ? [] : ["Billard: Kugeln und Münzen liegen nicht auf der Bande."]),
});

/** Die rote Kugel wird getroffen, nach der gesuchten Zahl von Banden und mit allen Münzen */
knobelRegel("billard.trifft", (v: Versuch) => {
  const b = v.brett as BillardBrett, l = lauf(b, v.stand as BillardStand);
  if (l.wie === "ecke") return "Die Kugel ist in der Ecke hängen geblieben.";
  if (l.wie === "vorbei") return l.knapp < 0.3 ? "Knapp vorbei. Die Kugel soll die rote genau in der Mitte treffen." : "Die Kugel rollt an der roten vorbei.";
  if (b.banden !== undefined && l.banden !== b.banden) return `Getroffen, aber ${l.banden ? `nach ${l.banden} ${l.banden === 1 ? "Bande" : "Banden"}` : "ohne Bande"}. ${b.banden === 1 ? "Gesucht ist 1." : `Gesucht sind ${b.banden}.`}`;
  const fehlen = (b.muenzen?.length ?? 0) - l.muenzen.length;
  return fehlen ? (fehlen === 1 ? "Eine Münze liegt noch da." : "Beide Münzen liegen noch da.") : null;
});
