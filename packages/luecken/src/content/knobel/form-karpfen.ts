// Form „karpfen“ des Zahlenbretts: ein Teich über mehrere Jahre. Im Herbst wird geangelt (ein Feld je Jahr), im Winter kommen so viele Karpfen dazu, wie
// die Tabelle zum Rest angibt. Nach dem letzten Herbst kommt kein Winter mehr.
import { knobelForm } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface KarpfenAngabe { start: number; /** zuwachs[n] = so viele kommen bei n Karpfen im Winter dazu */ zuwachs: number[]; /** so viele müssen am Ende noch da sein */ mindestens?: number; /** in höchstens so vielen Jahren angeln */ jahre?: number }
declare module "./typen" {
  interface ZahlenFormen { karpfen: true }
  interface ZahlenBrett { karpfen?: KarpfenAngabe }
}
export interface Jahr { da: number; fang: number; rest: number; /** kommen im Winter dazu; im letzten Jahr 0 */ dazu: number }
/** Jahre bis zum ersten, in dem mehr geangelt würde, als da ist (zuviel = seine Nummer ab 0, es steht mit rest < 0 am Ende) */
export function jahreVon(k: KarpfenAngabe, faenge: readonly number[]): { jahre: Jahr[]; zuviel: number | null } {
  const jahre: Jahr[] = [];
  let da = k.start;
  for (const [i, fang] of faenge.entries()) {
    const rest = da - fang, dazu = rest < 0 || i === faenge.length - 1 ? 0 : k.zuwachs[rest];
    jahre.push({ da, fang, rest, dazu });
    if (rest < 0) return { jahre, zuviel: i };
    da = rest + dazu;
  }
  return { jahre, zuviel: null };
}
export const faengeVon = (stand: Stand): number[] => (stand.art === "zahlen" ? stand.texte.map((t) => Number(t) || 0) : []);
const angabe = (v: Versuch) => (v.brett as ZahlenBrett).karpfen!, summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0), wort = (n: number) => (n === 1 ? "1 Karpfen" : `${n} Karpfen`);

knobelForm("zahlen", "karpfen", {
  fehlt: (_, s) => (summe(faengeVon(s)) ? null : "Plane zuerst einen Fang."),
  brettText: (brett) => { const k = brett.karpfen!; return `Karpfenteich mit ${wort(k.start)}. Zuwachs im Winter bei 0 bis ${k.zuwachs.length - 1} Karpfen: ${k.zuwachs.join(", ")}. Fang für ${brett.felder.length} Herbste.${k.mindestens ? ` Am Ende sollen mindestens ${k.mindestens} da sein.` : ""}${k.jahre ? ` Geangelt wird in höchstens ${k.jahre} Jahren.` : ""}`; },
  standText: (_, s) => `Fänge ${faengeVon(s).join(", ")}`,
  maengel: (brett) => (brett.karpfen && brett.felder.every((f) => f.stell === "stufen" && f.bis === brett.karpfen!.zuwachs.length - 1) && brett.karpfen.zuwachs.every((g, n) => n + g < brett.karpfen!.zuwachs.length) ? [] : ["Karpfen: je Jahr ein Feld mit Stufen bis zur Größe des Teichs, der Zuwachs passt in den Teich"]),
});
knobelMessung("karpfen.fang", (v) => summe(faengeVon(v.stand)));
/** Nie mehr angeln, als da ist */
knobelRegel("karpfen.genug", (v) => {
  const { jahre, zuviel } = jahreVon(angabe(v), faengeVon(v.stand));
  return zuviel === null ? null : { text: `Im ${zuviel + 1}. Herbst ${jahre[zuviel].da === 1 ? "ist nur 1 Karpfen" : `sind nur ${jahre[zuviel].da} Karpfen`} da. Du wolltest ${jahre[zuviel].fang} angeln.`, stellen: [[zuviel]] };
});
knobelRegel("karpfen.jahre", (v) => { const n = faengeVon(v.stand).filter((f) => f > 0).length, soll = angabe(v).jahre!; return n <= soll ? null : `Du angelst in ${n} Jahren. Erlaubt sind ${soll === 3 ? "drei" : soll}.`; });
knobelRegel("karpfen.ende", (v) => { const rest = jahreVon(angabe(v), faengeVon(v.stand)).jahre.at(-1)!.rest, soll = angabe(v).mindestens!; return rest >= soll ? null : `Am Ende ${rest === 1 ? "ist 1 Karpfen" : `sind ${rest} Karpfen`} im Teich. Es sollen mindestens ${soll} sein.`; });
