// Brettart „sanduhr“: Zwei Sanduhren aus je zwei Kegeln messen, wie lange ein Topf auf dem Herd steht. Ein Strich sitzt auf einem Teil der Höhe, der Sand
// darunter ist (Höhe)³ vom Ganzen. „Warten“ geht bis zum nächsten Strich oder bis oben nichts mehr ist. Alles in ganzen Minuten.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

export type Uhrstrich = "1/2" | "1/3" | "2/3";
export interface SanduhrBrett {
  art: "sanduhr";
  uhren: { lauf: number; strich?: Uhrstrich }[];
  minuten: number;
  hoechstens: number;
  /** Schritt „Topf auf den Herd“ gehört dazu (sonst steht er schon dort) */
  topf?: true;
}
/** Schritte: 0 Uhr A umdrehen, 1 Uhr B umdrehen, 2 warten, 3 Topf auf den Herd */
export interface SanduhrStand { art: "sanduhr"; schritte: number[] }
declare module "./typen" {
  interface BrettArten { sanduhr: SanduhrBrett }
  interface StandArten { sanduhr: SanduhrStand }
}

export const UHR_SCHRITTE = ["Uhr A umdrehen", "Uhr B umdrehen", "warten", "Topf auf den Herd"];
export const strichHoehe = (s: Uhrstrich): number => ({ "1/2": 1 / 2, "1/3": 1 / 3, "2/3": 2 / 3 })[s];
/** Minuten Rest, wenn der Sand oben am Strich steht; 0 = kein Strich */
export const strichRest = (u: SanduhrBrett["uhren"][number]): number => (u.strich ? Math.round(u.lauf * strichHoehe(u.strich) ** 3) : 0);
export interface Uhrzustand { /** Minuten Sand oben je Uhr */ oben: number[]; zeit: number; /** Zeit, zu der der Topf auf den Herd kam */ topf: number | null }
/** ein Schritt; Warten ohne Sand oben ändert nichts */
export function uhrSchritt(brett: SanduhrBrett, z: Uhrzustand, s: number): Uhrzustand {
  if (s < 2) return { ...z, oben: z.oben.map((x, i) => (i === s ? brett.uhren[i].lauf - x : x)) };
  if (s === 3) return { ...z, topf: z.topf ?? z.zeit };
  const bis = z.oben.flatMap((x, i) => { const rest = strichRest(brett.uhren[i]); return x > rest ? [x - rest] : x > 0 ? [x] : []; });
  if (!bis.length) return z;
  const m = Math.min(...bis);
  return { ...z, oben: z.oben.map((x) => Math.max(0, x - m)), zeit: z.zeit + m };
}
export function uhrLauf(brett: SanduhrBrett, schritte: readonly number[]): Uhrzustand[] {
  const lauf: Uhrzustand[] = [{ oben: brett.uhren.map(() => 0), zeit: 0, topf: brett.topf ? null : 0 }];
  for (const s of schritte) lauf.push(uhrSchritt(brett, lauf[lauf.length - 1], s));
  return lauf;
}

knobelArt("sanduhr", {
  leer: () => ({ art: "sanduhr", schritte: [] }),
  istStand: (w) => Array.isArray(w.schritte) && w.schritte.length <= 12 && w.schritte.every((s) => s === 0 || s === 1 || s === 2 || s === 3),
  passt: (b, s) => s.schritte.length <= b.hoechstens && s.schritte.filter((k) => k === 3).length <= (b.topf ? 1 : 0),
  fehlt: (_, s) => (s.schritte.length ? null : "Drücke zuerst einen Knopf."),
  brettText: (b) => `Zwei Sanduhren: ${b.uhren.map((u, i) => `Uhr ${"AB"[i]} läuft ${u.lauf} Minuten${u.strich ? `, Strich auf ${u.strich} der Höhe` : ", ohne Strich"}`).join("; ")}. Am Anfang ist aller Sand unten. Gesucht: ${b.minuten} Minuten. Höchstens ${b.hoechstens} Schritte: ${UHR_SCHRITTE.slice(0, b.topf ? 4 : 3).join(", ")}.`,
  standText: (_, s) => s.schritte.map((k) => UHR_SCHRITTE[k]).join(", ") || "nichts gedrückt",
  nachbarn: (b, l) => [{ art: "sanduhr", schritte: l.schritte.slice(0, -1) }, ...l.schritte.flatMap((s, i) => [0, 1, 2].filter((k) => k !== s && s !== 3).map((k) => ({ art: "sanduhr" as const, schritte: l.schritte.map((q, j) => (j === i ? k : q)) })))].filter((s) => s.schritte.length <= b.hoechstens) as SanduhrStand[],
  teile: (s) => s.schritte.map((k, i) => `${i}:${k}`),
  maengel: (b) => b.uhren.flatMap((u, i) => (u.strich && Math.abs(u.lauf * strichHoehe(u.strich) ** 3 - strichRest(u)) > 1e-9 ? [`Uhr ${"AB"[i]}: Am Strich bleiben keine ganzen Minuten.`] : [])),
});

knobelRegel("sanduhr.minuten", (v: Versuch) => {
  if (v.brett.art !== "sanduhr" || v.stand.art !== "sanduhr") return "Die Uhren fehlen.";
  const b = v.brett, s = v.stand.schritte, lauf = uhrLauf(b, s), umsonst = s.findIndex((k, i) => k === 2 && lauf[i].oben.every((x) => x === 0));
  if (umsonst >= 0) return `Bei Schritt ${umsonst + 1} ist oben kein Sand mehr, warten bringt nichts.`;
  const ende = lauf[lauf.length - 1];
  if (ende.topf === null) return "Der Topf steht noch gar nicht auf dem Herd.";
  const m = ende.zeit - ende.topf;
  return m === b.minuten ? null : `Der Topf stand ${m} ${m === 1 ? "Minute" : "Minuten"} auf dem Herd. Gesucht sind ${b.minuten}.`;
});
