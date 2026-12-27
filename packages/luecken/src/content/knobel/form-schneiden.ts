// Form „schneiden“ des Zahlenbretts: Eine Maschine schneidet von einem Blatt immer das größte Quadrat ab, bis nichts übrig ist. Der Zettel zählt gleich
// große Quadrate vom größten zum kleinsten. Eingestellt werden die zwei Seiten, welche davon die längere ist, ist egal.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface SchneidenAngabe {
  /** verlangter Zettel; frei = in beliebiger Reihenfolge (dann aufsteigend angegeben) */ anzahlen: number[]; frei?: true;
  /** Seite des kleinsten Quadrats in cm */ kleinstes?: number;
  /** erlaubte lange Seite */ von?: number; bis?: number;
  /** gesucht ist das längste Blatt, so lang ist es */ laenge?: number;
}
declare module "./typen" {
  interface ZahlenFormen { schneiden: true }
  interface ZahlenBrett { schneiden?: SchneidenAngabe }
}

/** So zerlegt die Maschine das Blatt: je Größe Anzahl und Seite */
export function zerlege(a: number, b: number): { anzahl: number; seite: number }[] {
  const out: { anzahl: number; seite: number }[] = [];
  let [l, k] = a >= b ? [a, b] : [b, a];
  while (k > 0) { out.push({ anzahl: Math.floor(l / k), seite: k }); [l, k] = [k, l % k]; }
  return out;
}
export const zettelVon = (a: number, b: number): number[] => zerlege(a, b).map((s) => s.anzahl);
/** Blatt rückwärts aus dem Zettel: lange und kurze Seite, dazu alle Zwischenstände vom kleinsten Streifen an */
export function baue(zettel: readonly number[], kleinstes = 1): { lang: number; kurz: number }[] {
  const out: { lang: number; kurz: number }[] = [];
  let kurz = 0, lang = kleinstes;
  for (const n of [...zettel].reverse()) { [kurz, lang] = [lang, n * lang + kurz]; out.push({ lang, kurz }); }
  return out;
}
export const sortiert = (l: readonly number[]): number[] => [...l].sort((x, y) => x - y);
const gleich = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x, i) => x === b[i]);
/** Stimmt der Zettel (und, wenn verlangt, das kleinste Quadrat und die Länge)? Ohne die Frage nach dem längsten Blatt */
export const blattPasst = (s: SchneidenAngabe, a: number, b: number): boolean => { const z = zerlege(a, b), n = z.map((x) => x.anzahl), l = Math.max(a, b); return gleich(s.frei ? sortiert(n) : n, s.anzahlen) && (!s.kleinstes || z.at(-1)!.seite === s.kleinstes) && l >= (s.von ?? 1) && l <= (s.bis ?? 999); };

export const seitenVon = (stand: Stand): [number, number] | null => { if (stand.art !== "zahlen") return null; const a = feldZahl(stand.texte[0]), b = feldZahl(stand.texte[1]); return a && b ? [a, b] : null; };
const angabe = (v: Versuch) => (v.brett as ZahlenBrett).schneiden!;

knobelForm("zahlen", "schneiden", {
  brettText: (brett) => { const s = brett.schneiden!; return `Schneidemaschine, zwei Felder: Seiten des Blatts in cm. Zettel ${s.anzahlen.join(", ")}${s.frei ? " in beliebiger Reihenfolge" : " in dieser Reihenfolge"}${s.kleinstes ? `, kleinstes Quadrat ${s.kleinstes} cm` : ""}${s.von ? `, Blatt ${s.von} bis ${s.bis} cm lang` : s.bis ? `, Seiten höchstens ${s.bis} cm` : ""}${s.laenge ? ", das Blatt so lang wie möglich" : ""}.`; },
  standText: (_, s) => { const b = seitenVon(s); return b ? `${b[0]} × ${b[1]}: ${zettelVon(...b).join(", ")}` : "Blatt noch nicht eingestellt"; },
  maengel: (brett) => (brett.schneiden && brett.felder.length === 2 && brett.schneiden.anzahlen.every((n) => n >= 1) ? [] : ["Schneiden: zwei Felder und ein Zettel"]),
});
/** Zeile für den Merkzettel: „17 × 13: 1, 3, 4“ */
knobelMessung("schneiden.zeile", (v) => { const [a, b] = seitenVon(v.stand)!; return `${a} × ${b} | ${zettelVon(a, b).join(", ")}`; });
/** lange Seite, aber nur wenn der Zettel stimmt (für „bisher am längsten“) */
knobelMessung("schneiden.laenge", (v) => { const s = seitenVon(v.stand); return s && blattPasst(angabe(v), ...s) ? Math.max(...s) : null; });
knobelRegel("schneiden.zettel", (v) => {
  const s = angabe(v), [a, b] = seitenVon(v.stand)!, z = zettelVon(a, b);
  if (gleich(s.frei ? sortiert(z) : z, s.anzahlen)) return null;
  const viele = z.length > 1;
  return `Auf deinem Zettel ${s.frei && viele ? "stehen" : "steht"} ${(s.frei ? sortiert(z) : z).join(", ")}. Gesucht ${s.frei ? "sind" : "ist"} ${s.anzahlen.join(", ")}.`;
});
knobelRegel("schneiden.kleinstes", (v) => { const s = angabe(v), klein = zerlege(...seitenVon(v.stand)!).at(-1)!.seite; return klein === s.kleinstes ? null : `Der Zettel passt, aber dein kleinstes Quadrat ist ${klein} cm breit. Gesucht ${s.kleinstes === 1 ? "ist" : "sind"} ${s.kleinstes} cm.`; });
knobelRegel("schneiden.bereich", (v) => { const s = angabe(v), l = Math.max(...seitenVon(v.stand)!); return l >= s.von! && l <= s.bis! ? null : `Dein Blatt ist ${l} cm lang. Erlaubt sind ${s.von} bis ${s.bis} cm.`; });
/** So lang wie möglich (mit weiter: true) */
knobelRegel("schneiden.laengstes", (v) => { const l = Math.max(...seitenVon(v.stand)!); return l >= angabe(v).laenge! ? null : `Der Zettel passt. Es geht noch länger als ${l} cm.`; });
