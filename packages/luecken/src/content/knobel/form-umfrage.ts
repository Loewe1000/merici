// Form „umfrage“ des Zahlenbretts: je Antwort die Zahl der Leute, nur − und +. Welche Prozente das sind, steht erst nach „Prüfen“ da.
import { formatNumber } from "../check";
import { knobelForm } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface UmfrageAngabe {
  /** Prozente aus der Zeitung: je Antwort eine Zahl, mit klassen: Ja in der ersten, in der zweiten Klasse, zusammen */
  prozent: number[];
  /** zwei Klassen mit den Feldern ja, nein, ja, nein; nichts ist gerundet */
  klassen?: [string, string];
}
declare module "./typen" {
  interface ZahlenFormen { umfrage: true }
  interface ZahlenBrett { umfrage?: UmfrageAngabe }
}

/** gerundet wie gewohnt, ab ,5 auf */
export const rundeProzent = (teil: number, ganz: number): number => Math.floor((200 * teil + ganz) / (2 * ganz));
export interface UmfrageBalken { name: string; teile: number[]; ganz: number; /** gesuchte Prozente je Teil */ soll: number[] }
const werte = (stand: Stand): number[] => (stand.art === "zahlen" ? stand.texte.map(Number) : []);
/** ohne Klassen ein Balken mit allen Antworten, sonst je Klasse und zusammen Ja und Nein */
export function umfrageBalken(brett: ZahlenBrett, stand: Stand): UmfrageBalken[] {
  const { prozent, klassen } = brett.umfrage!, w = werte(stand), balken = (name: string, teile: number[], soll: number[]): UmfrageBalken => ({ name, teile, ganz: teile.reduce((a, b) => a + b, 0), soll });
  if (!klassen) return [balken("Bei dir", w, prozent)];
  const [a, b, c, d] = w, ja = (p: number) => [p, 100 - p];
  return [balken(klassen[0], [a, b], ja(prozent[0])), balken(klassen[1], [c, d], ja(prozent[1])), balken("zusammen", [a + c, b + d], ja(prozent[2]))];
}
/** genauer Prozentsatz als Text, krumme Werte mit einer Stelle und „etwa“ */
export const genauProzent = (teil: number, ganz: number): string => { const z = (1000 * teil) / ganz; return Number.isInteger(z) ? `${formatNumber(z / 10)} %` : `etwa ${formatNumber(Math.round(z) / 10)} %`; };
/** Prozente eines Balkens, wie sie am Brett stehen */
export const balkenProzent = (brett: ZahlenBrett, b: UmfrageBalken): string[] => b.teile.map((t) => (brett.umfrage!.klassen ? genauProzent(t, b.ganz) : `${rundeProzent(t, b.ganz)} %`));
const passt = (brett: ZahlenBrett, b: UmfrageBalken): boolean => b.teile.every((t, i) => (brett.umfrage!.klassen ? 100 * t === b.soll[i] * b.ganz : rundeProzent(t, b.ganz) === b.soll[i]));

knobelForm("zahlen", "umfrage", {
  brettText: (brett) => `Umfrage. Einstellen, wie viele Leute es je Antwort waren: ${brett.felder.map((f) => f.titel ?? f.name).join(", ")}.`,
  standText: (brett, s) => brett.felder.map((f, i) => `${f.titel ?? f.name} ${s.texte[i]}`).join(", "),
  maengel: (brett) => (brett.umfrage && brett.felder.length === (brett.umfrage.klassen ? 4 : brett.umfrage.prozent.length) && brett.felder.every((f, i) => f.stell === "stufen" && f.von === 1 && brett.start?.[i] === "1") ? [] : ["Umfrage: je Antwort ein Feld mit Stufen, von 1 an, Anfang überall 1"]),
});

const lies = (v: Versuch) => ({ brett: v.brett as ZahlenBrett, balken: umfrageBalken(v.brett as ZahlenBrett, v.stand) });
const reihe = (z: readonly string[]): string => (z.length < 2 ? z.join("") : `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`);
knobelMessung("umfrage.leute", (v) => werte(v.stand).reduce((a, b) => a + b, 0));
/** „5 Leute: 60 %, 20 %, 20 %“, mit Klassen „14 Leute: 60 %, 25 %, 50 %“, zuletzt zusammen */
knobelMessung("umfrage.zeile", (v) => {
  const { brett, balken } = lies(v), n = werte(v.stand).reduce((a, b) => a + b, 0), kurz = (b: UmfrageBalken) => balkenProzent(brett, b)[0].replace("etwa ", "≈ ");
  return `${n} Leute: ${brett.umfrage!.klassen ? `${kurz(balken[0])}, ${kurz(balken[1])}, ${kurz(balken[2])}` : balkenProzent(brett, balken[0]).join(", ")}`;
});
/** Alle Prozente stimmen (gerundet, mit Klassen genau) */
knobelRegel("umfrage.prozent", (v) => {
  const { brett, balken } = lies(v);
  if (balken.every((b) => passt(brett, b))) return null;
  const sind = (b: UmfrageBalken) => balkenProzent(brett, b)[0];
  if (brett.umfrage!.klassen) return `In der ${balken[0].name} sind es ${sind(balken[0])}, in der ${balken[1].name} ${sind(balken[1])}, zusammen ${sind(balken[2])}.`;
  return `Bei dir sind es ${reihe(balkenProzent(brett, balken[0]).map((p, i) => (balken[0].soll.length > 2 ? p : `${p} ${brett.felder[i].titel}`)))}. Gesucht sind ${reihe(balken[0].soll.map((p) => `${p} %`))}.`;
});
