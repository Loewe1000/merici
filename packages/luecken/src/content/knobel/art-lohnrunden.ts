// Brettart „lohnrunden“: Ein Chef verteilt die ganze Kasse Runde für Runde neu auf seine Abteilungen, der Rest gehört ihm. Ein Vorschlag gilt, wenn der
// Median der Lohnänderungen über alle Köpfe größer als 0 ist. Der Stand hält die angenommenen Runden, den Vorschlag und das Ergebnis der letzten Abstimmung.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface LohnrundenBrett {
  art: "lohnrunden"; namen: string[]; koepfe: number[]; loehne: number[]; kasse: number; ziel: number; runden: number;
  /** Nummer der Abteilung, deren Lohn nie sinken darf */ schutz?: number;
}
/** wahl: 0 = der Vorschlag ist in Arbeit, 1 = gerade angenommen, 2 = gerade abgelehnt */
export interface LohnrundenStand { art: "lohnrunden"; runden: number[][]; vorschlag: number[]; wahl: 0 | 1 | 2 }
declare module "./typen" {
  interface BrettArten { lohnrunden: LohnrundenBrett }
  interface StandArten { lohnrunden: LohnrundenStand }
}

export const lohnsumme = (b: LohnrundenBrett, l: readonly number[]): number => l.reduce((a, x, i) => a + x * b.koepfe[i], 0);
export const chefLohn = (b: LohnrundenBrett, l: readonly number[]): number => b.kasse - lohnsumme(b, l);
/** Löhne nach n Runden (Standard: jetzt) */
export const loehneNach = (b: LohnrundenBrett, s: LohnrundenStand, n = s.runden.length): number[] => (n ? s.runden[n - 1] : b.loehne);
/** Änderung je Kopf, der Größe nach; ab = Abteilung */
export const aenderungen = (b: LohnrundenBrett, alt: readonly number[], neu: readonly number[]): { ab: number; kopf: number; um: number }[] => b.koepfe.flatMap((k, ab) => Array.from({ length: k }, (_, kopf) => ({ ab, kopf, um: neu[ab] - alt[ab] }))).sort((p, q) => p.um - q.um || p.ab - q.ab || p.kopf - q.kopf);
export const medianDer = (liste: readonly { um: number }[]): number => liste[(liste.length - 1) >> 1].um;
/** warum der Vorschlag nicht durchgeht; null = angenommen */
export function ablehnung(b: LohnrundenBrett, alt: readonly number[], neu: readonly number[]): string | null {
  if (b.schutz !== undefined && neu[b.schutz] < alt[b.schutz]) return `Abgelehnt. Der Lohn der ${b.namen[b.schutz]} darf nicht sinken.`;
  const m = medianDer(aenderungen(b, alt, neu));
  return m > 0 ? null : `Abgelehnt. Der Median ist ${String(m).replace("-", "−")}, er soll über 0 liegen.`;
}
export const amZiel = (b: LohnrundenBrett, s: LohnrundenStand): boolean => chefLohn(b, loehneNach(b, s)) >= b.ziel;
export const vorbei = (b: LohnrundenBrett, s: LohnrundenStand): boolean => s.runden.length >= b.runden || amZiel(b, s);

/** Züge */
export const stelleLohn = (s: LohnrundenStand, i: number, um: number): LohnrundenStand => ({ ...s, wahl: 0, vorschlag: s.vorschlag.map((x, j) => (j === i ? Math.max(0, x + um) : x)) });
export const stimmeAb = (b: LohnrundenBrett, s: LohnrundenStand): LohnrundenStand => (ablehnung(b, loehneNach(b, s), s.vorschlag) ? { ...s, wahl: 2 } : { ...s, runden: [...s.runden, s.vorschlag], wahl: 1 });
/** letzte Runde zurück: ihr Vorschlag liegt wieder da und lässt sich ändern */
export const rundeZurueck = (s: LohnrundenStand): LohnrundenStand => (s.runden.length ? { ...s, runden: s.runden.slice(0, -1), vorschlag: s.runden[s.runden.length - 1], wahl: 0 } : s);

const brett = (v: Versuch) => v.brett as Brett as LohnrundenBrett, stand = (v: Versuch) => v.stand as LohnrundenStand;
const gueltig = (b: LohnrundenBrett, alt: readonly number[], neu: readonly number[]) => lohnsumme(b, neu) <= b.kasse && ablehnung(b, alt, neu) === null;
const text = (b: LohnrundenBrett, l: readonly number[]) => l.map((x, i) => `${b.namen[i]} ${x}`).join(", ");
const istLoehne = (w: unknown) => Array.isArray(w) && w.length <= 6 && w.every((x) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 200);

knobelArt("lohnrunden", {
  leer: (b) => ({ art: "lohnrunden", runden: [], vorschlag: b.loehne, wahl: 0 }),
  istStand: (w) => Array.isArray(w.runden) && w.runden.length <= 5 && w.runden.every(istLoehne) && istLoehne(w.vorschlag) && [0, 1, 2].includes(w.wahl as number),
  passt: (b, s) => s.vorschlag.length === b.koepfe.length && s.runden.length <= b.runden && s.runden.every((r, i) => r.length === b.koepfe.length && gueltig(b, i ? s.runden[i - 1] : b.loehne, r) && (i === s.runden.length - 1 || chefLohn(b, r) < b.ziel)),
  fehlt: (b, s) => (vorbei(b, s) ? null : s.runden.length || s.wahl ? `Runde ${s.runden.length + 1} fehlt noch. Mach einen Vorschlag und lass abstimmen.` : "Mach zuerst einen Vorschlag und lass abstimmen."),
  brettText: (b) => `Abteilungen (Köpfe, Lohn je Kopf): ${b.namen.map((n, i) => `${n} ${b.koepfe[i]} Köpfe, ${b.loehne[i]} Taler`).join("; ")}. Kasse ${b.kasse} Taler, der Rest gehört dem Chef: ${chefLohn(b, b.loehne)}. Ziel mindestens ${b.ziel} in höchstens ${b.runden} Runden.${b.schutz !== undefined ? ` Der Lohn der ${b.namen[b.schutz]} darf nie sinken.` : ""}`,
  standText: (b, s) => s.runden.map((r, i) => `Runde ${i + 1}: ${text(b, r)}, Chef ${chefLohn(b, r)}`).join("; ") || `Vorschlag: ${text(b, s.vorschlag)}`,
  // andere gültige Folgen mit allen Runden, die das Ziel verfehlen
  nachbarn: (b) => {
    const out: LohnrundenStand[] = [], n = b.koepfe.length;
    const geh = (runden: number[][]) => {
      if (runden.length === b.runden) { out.push({ art: "lohnrunden", runden, vorschlag: runden[runden.length - 1], wahl: 1 }); return; }
      const alt = runden[runden.length - 1] ?? b.loehne;
      for (let m = 1; m < 1 << n && out.length < 8; m++) for (const sonst of [0, 1]) {
        const neu = alt.map((x, i) => ((m >> i) & 1 ? x + 1 : sonst || i === b.schutz ? x : 0));
        if (gueltig(b, alt, neu) && chefLohn(b, neu) < b.ziel) geh([...runden, neu]);
      }
    };
    geh([]);
    return out.slice(0, 8);
  },
  teile: (s) => s.runden.flatMap((r, i) => r.map((x, j) => `${i}.${j}.${x}`)),
  maengel: (b, l) => [...(b.koepfe.reduce((a, x) => a + x, 0) % 2 ? [] : ["Lohnrunden: Die Kopfzahl muss ungerade sein."]), ...(amZiel(b, l) ? [] : ["Lohnrunden: Die Musterlösung erreicht das Ziel nicht."])],
});
knobelMessung("lohnrunden.chef", (v) => chefLohn(brett(v), loehneNach(brett(v), stand(v))));
/** so viele Taler hatten die Leute zusammen, und so viele davon sind weg */
knobelMessung("lohnrunden.vorher", (v) => lohnsumme(brett(v), brett(v).loehne));
knobelMessung("lohnrunden.verlust", (v) => lohnsumme(brett(v), brett(v).loehne) - lohnsumme(brett(v), loehneNach(brett(v), stand(v))));
knobelRegel("lohnrunden.ziel", (v) => { const b = brett(v), s = stand(v); return amZiel(b, s) ? null : `Dein Lohn ist nach ${b.runden} Runden ${chefLohn(b, loehneNach(b, s))} Taler. Es sollen mindestens ${b.ziel} sein.`; });
