// Fächer aus Schablonen: immer an die letzte Linie anlegen, links herum oder rechts herum. Dazu das Bild „stern“ über einem Zahlenfeld:
// eine eigene Schablone wird immer wieder angelegt, die Enden der Linien werden verbunden.
import { knobelArt, knobelZahlenBild } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { ZahlenBild } from "./typen";

export interface FaecherBrett { art: "faecher"; /** Winkel der zwei Schablonen in Grad */ schablonen: [number, number]; hoechstens: number; /** gesuchter Winkel, nur für das Bild nach „Prüfen“ */ ziel: number }
/** angelegte Winkel der Reihe nach; positiv = links herum */
export interface FaecherStand { art: "faecher"; folge: number[] }
declare module "./typen" {
  interface BrettArten { faecher: FaecherBrett }
  interface StandArten { faecher: FaecherStand }
  /** fest = diese Schablone wird immer abwechselnd vor der eigenen angelegt */
  interface ZahlenBilder { stern: { zacken: number; fest?: number } }
}

const rund = (w: number): number => ((w % 360) + 360) % 360;
/** Richtungen aller Linien, Start bei 0 */
export const faecherLinien = (folge: readonly number[]): number[] => { let w = 0; return [0, ...folge.map((a) => (w = rund(w + a)))]; };
/** kleinerer Winkel zwischen zwei Richtungen */
export const zwischenWinkel = (a: number, b: number): number => { const d = rund(a - b); return Math.min(d, 360 - d); };
/** Linienpaar mit genau diesem Winkel, sonst das engste (Linien aufeinander zählen als eine); null = nur eine Linie */
export function engstes(folge: readonly number[], ziel: number): { von: number; bis: number; winkel: number } | null {
  const linien = [...new Set(faecherLinien(folge))];
  let beste: { von: number; bis: number; winkel: number } | null = null;
  for (let i = 0; i < linien.length; i++) for (let j = i + 1; j < linien.length; j++) {
    const winkel = zwischenWinkel(linien[i], linien[j]);
    if (winkel === ziel) return { von: linien[i], bis: linien[j], winkel };
    if (!beste || winkel < beste.winkel) beste = { von: linien[i], bis: linien[j], winkel };
  }
  return beste;
}

knobelArt("faecher", {
  leer: () => ({ art: "faecher", folge: [] }),
  istStand: (w) => Array.isArray(w.folge) && w.folge.length <= 40 && w.folge.every((a) => Number.isInteger(a) && a !== 0 && Math.abs(a) < 360),
  passt: (b, s) => s.folge.length <= b.hoechstens && s.folge.every((a) => b.schablonen.includes(Math.abs(a))),
  fehlt: (_, s) => (s.folge.length ? null : "Lege zuerst eine Schablone an."),
  brettText: (b) => `Schablonen mit ${b.schablonen[0]}° und ${b.schablonen[1]}°, links herum oder rechts herum, höchstens ${b.hoechstens}-mal.`,
  standText: (_, s) => s.folge.map((a) => `${Math.abs(a)}° ${a > 0 ? "links" : "rechts"} herum`).join(", ") || "nichts angelegt",
  nachbarn: (b, l) => l.folge.flatMap((a, i) => [{ ...l, folge: l.folge.filter((_, j) => j !== i) }, ...[-a, ...b.schablonen.filter((q) => q !== Math.abs(a)).flatMap((q) => [q, -q])].map((neu) => ({ ...l, folge: l.folge.map((q, j) => (j === i ? neu : q)) }))]),
  teile: (s) => s.folge,
});

/** zwei Linien liegen genau so weit auseinander. Daten: ziel */
knobelRegel("faecher.winkel", (v, d) => {
  const { folge } = v.stand as FaecherStand, paar = engstes(folge, d.ziel as number);
  if (paar?.winkel === d.ziel) return null;
  return paar ? `Der kleinste Winkel zwischen zwei Linien ist ${paar.winkel}°. Gesucht sind ${d.ziel}°.` : `Alle Linien liegen aufeinander. Gesucht sind ${d.ziel}°.`;
});

/** höchstens so viele Linien zeichnet der Stern */
export const STERN_LINIEN = 40;
export interface Stern { /** Richtungen der Reihe nach, ohne die letzte, die wieder auf der ersten liegt */ linien: number[]; zu: boolean; /** verschiedene Linien */ ecken: number; umlaeufe: number }
/** legt an, bis die Linie wieder auf der ersten liegt und beide Schablonen gleich oft dran waren */
export function stern(eigene: number, fest?: number): Stern {
  const linien = [0];
  let summe = 0;
  for (let k = 0; ; k++) {
    summe += fest !== undefined && k % 2 === 0 ? fest : eigene;
    const zu = summe % 360 === 0 && (fest === undefined || k % 2 === 1);
    if (zu || linien.length >= STERN_LINIEN) return { linien, zu, ecken: new Set(linien).size, umlaeufe: summe / 360 };
    linien.push(summe % 360);
  }
}
const sternVon = (v: Versuch): Stern | null => {
  const brett = v.brett, bild = brett.art === "zahlen" && brett.bild?.art === "stern" ? (brett.bild as Extract<ZahlenBild, { art: "stern" }>) : null, w = v.zahl(0);
  return bild && w !== null && w > 0 ? stern(w, bild.fest) : null;
};
knobelZahlenBild("stern", (b) => `Darüber ein Fächer aus Linien, der sich nach dem Prüfen füllt. Gesucht: Stern mit ${b.zacken} Zacken.${b.fest ? ` Abwechselnd mit einer Schablone von ${b.fest}°.` : ""}`);
/** Zahl der ganzen Umläufe des eigenen Sterns */
knobelMessung("stern.umlaeufe", (v) => { const s = sternVon(v); return s?.zu ? s.umlaeufe : null; });
/** geschlossener Stern mit genau so vielen Zacken. Daten: zacken */
knobelRegel("stern.zacken", (v, d) => {
  const s = sternVon(v);
  if (!s) return "Stelle zuerst deine Schablone ein.";
  if (!s.zu) return `Nach ${STERN_LINIEN} Linien ist die Figur noch nicht geschlossen.`;
  if (s.ecken !== d.zacken) return `Deine Figur hat ${s.ecken} Ecken. Gesucht sind ${d.zacken} Zacken.`;
  return s.umlaeufe < 2 ? `Das ist ein Vieleck mit ${s.ecken} Ecken. Die Verbindungen kreuzen sich nicht.` : null;
});
