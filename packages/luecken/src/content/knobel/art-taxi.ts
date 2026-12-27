// Brettart „taxi“: Mehrere Gruppen, ein Taxi für eine Gruppe. Alle starten zugleich; wer nicht fährt, geht. Eingestellt werden die Halte (ganze
// Kilometer), an denen eine Gruppe aussteigt, und bei einer langsamen Gruppe ihre Fahrt. Das Taxi holt die nächste Gruppe dort ab, wo sie gerade ist,
// die letzte fährt bis zum Bahnhof. Gerechnet wird mit Minuten je Kilometer.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel } from "./regeln";

export interface TaxiBrett {
  art: "taxi"; strecke: number; /** Minuten je Kilometer */ fuss: number; taxi: number;
  /** die Gruppen heißen A, B, C; langsam = Minuten je Kilometer für die letzte Gruppe, dann ist auch die Reihenfolge wählbar */
  gruppen: number; langsam?: number;
  /** Abfahrt des Zuges nach so vielen Minuten */ zeit: number;
}
export interface TaxiStand { art: "taxi"; /** Halt der 1., 2. … Fahrt in Kilometern */ halte: number[]; /** Fahrt der langsamen Gruppe, ab 1 */ platz?: number }
declare module "./typen" {
  interface BrettArten { taxi: TaxiBrett }
  interface StandArten { taxi: TaxiStand }
}
type Ort = [minute: number, km: number];
export interface Fahrt { /** Nummer der Gruppe (0 = A) */ gruppe: number; einstieg: Ort; ausstieg: Ort; ankunft: number }
export interface Verlauf { fahrten: Fahrt[]; /** Weg des Taxis */ taxi: Ort[]; /** Nummer der Gruppe, die beim Einsteigen schon am Fähnchen vorbei ist */ vorbei: number | null }
export const gruppenName = (i: number): string => String.fromCharCode(65 + i);
/** Welche Gruppe nimmt die 1., 2. … Fahrt? Die langsame sitzt auf ihrem Platz, die anderen füllen der Reihe nach auf */
export function reihenfolge(b: TaxiBrett, s: TaxiStand): number[] {
  const alle = Array.from({ length: b.gruppen }, (_, i) => i);
  if (!s.platz) return alle;
  const rest = alle.slice(0, -1);
  return [...rest.slice(0, s.platz - 1), b.gruppen - 1, ...rest.slice(s.platz - 1)];
}
export const gehzeit = (b: TaxiBrett, gruppe: number): number => (b.langsam && gruppe === b.gruppen - 1 ? b.langsam : b.fuss);
export function fahre(b: TaxiBrett, s: TaxiStand): Verlauf {
  const folge = reihenfolge(b, s), ziele = [...s.halte, b.strecke], fahrten: Fahrt[] = [], taxi: Ort[] = [[0, 0]];
  let t = 0, km = 0;
  for (const [i, gruppe] of folge.entries()) {
    const a = gehzeit(b, gruppe);
    if (i) {
      t += (km - t / a) / (1 / a + 1 / b.taxi); km = t / a;
      taxi.push([t, km]);
      if (ziele[i] <= km + 1e-9) return { fahrten, taxi, vorbei: gruppe };
    }
    const einstieg: Ort = [t, km];
    t += (ziele[i] - km) * b.taxi; km = ziele[i];
    taxi.push([t, km]);
    fahrten.push({ gruppe, einstieg, ausstieg: [t, km], ankunft: t + (b.strecke - km) * a });
  }
  return { fahrten, taxi, vorbei: null };
}
/** Minuten auf ganze aufgerundet; Rundungsreste zählen nicht */
export const minuten = (x: number): number => Math.ceil(x - 1e-6);
const wort = (n: number) => ["", "eine", "zwei", "drei"][n];

knobelArt("taxi", {
  leer: (b) => ({ art: "taxi", halte: Array(b.gruppen - 1).fill(b.strecke) as number[], ...(b.langsam ? { platz: 1 } : {}) }),
  istStand: (w) => Array.isArray(w.halte) && w.halte.length <= 3 && w.halte.every((x) => Number.isInteger(x) && x >= 1 && x <= 60) && (w.platz === undefined || (Number.isInteger(w.platz) && (w.platz as number) >= 1 && (w.platz as number) <= 4)),
  passt: (b, s) => s.halte.length === b.gruppen - 1 && s.halte.every((x) => x <= b.strecke) && (b.langsam ? !!s.platz && s.platz <= b.gruppen : s.platz === undefined),
  fehlt: () => null,
  brettText: (b) => `Straße mit ${b.strecke} km bis zum Bahnhof. ${wort(b.gruppen).replace(/^./, (x) => x.toUpperCase())} Gruppen, ein Taxi. Ein Kilometer dauert zu Fuß ${b.fuss} Minuten${b.langsam ? `, für Gruppe ${gruppenName(b.gruppen - 1)} ${b.langsam}` : ""}, mit dem Taxi ${b.taxi}. Der Zug fährt nach ${b.zeit} Minuten.`,
  standText: (b, s) => [...(s.platz ? [`Reihenfolge ${reihenfolge(b, s).map(gruppenName).join(", ")}`] : []), `Halt${s.halte.length > 1 ? "e" : ""} bei ${s.halte.join(" und ")} km`].join(", "),
  nachbarn: (b, l) => [...l.halte.flatMap((h, i) => [1, -1, 2, -2].map((um) => ({ ...l, halte: l.halte.map((x, k) => (k === i ? h + um : x)) }))), ...(l.platz ? [1, 2, 3].map((platz) => ({ ...l, platz })) : [])].filter((s) => s.halte.every((x) => x >= 1 && x <= b.strecke)),
  teile: (s) => [...(s.platz ? [`p${s.platz}`] : []), ...s.halte.map((h, i) => `${i}:${h}`)],
  verraet: (_, l, tipp) => { const da: string[] = tipp.match(/\d+(,\d+)?/g) ?? []; return l.halte.every((h) => da.includes(String(h))) && (!l.platz || da.includes(String(l.platz))); },
});
const lies = (v: { brett: unknown; stand: unknown }) => ({ b: v.brett as TaxiBrett, s: v.stand as TaxiStand });
/** Fahrt der langsamen Gruppe */
knobelMessung("taxi.platz", (v) => lies(v).s.platz ?? null);
/** ein anderer Platz aus der Liste d.plaetze als der eigene */
knobelMessung("taxi.andererPlatz", (v, d) => (d.plaetze as number[]).find((p) => p !== lies(v).s.platz) ?? null);
/** Alle Gruppen sind rechtzeitig am Bahnhof */
knobelRegel("taxi.rechtzeitig", (v) => {
  const { b, s } = lies(v), w = fahre(b, s);
  if (w.vorbei !== null) return `Gruppe ${gruppenName(w.vorbei)} ist beim Einsteigen schon weiter als ihr Fähnchen.`;
  if (w.fahrten.every((f) => f.ankunft <= b.zeit + 1e-6)) return null;
  const an = [...w.fahrten].sort((x, y) => x.gruppe - y.gruppe).map((f) => minuten(f.ankunft));
  return `A ist nach ${formatNumber(an[0])} Minuten da, ${an.slice(1).map((x, i) => `${gruppenName(i + 1)} nach ${formatNumber(x)}`).join(", ")}. Der Zug fährt nach ${b.zeit}.`;
});
/** gilt, wenn alle zugleich ankommen (für den Satz nach dem Lösen) */
knobelRegel("taxi.zugleich", (v) => { const { b, s } = lies(v), an = fahre(b, s).fahrten.map((f) => f.ankunft); return Math.max(...an) - Math.min(...an) < 1e-6 ? null : "Nicht alle kommen zugleich an."; });
