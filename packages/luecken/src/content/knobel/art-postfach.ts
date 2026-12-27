// Brettart „postfach“: Wörter für einen Spamfilter an- und ausschalten. Eine Mail fliegt raus, sobald eins der gewählten Wörter darin steht.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";

export interface PostfachBrett {
  art: "postfach";
  woerter: string[];
  /** Nummern der Wörter in jeder Mail */
  mails: { spam: boolean; woerter: number[] }[];
}
/** gewählte Wörter, der Größe nach */
export interface PostfachStand { art: "postfach"; an: number[] }
declare module "./typen" {
  interface BrettArten { postfach: PostfachBrett }
  interface StandArten { postfach: PostfachStand }
}

export const fliegt = (mail: { woerter: number[] }, an: readonly number[]): boolean => mail.woerter.some((w) => an.includes(w));
/** Vierfeldertafel: Papierkorb und behalten, je Spam und gut */
export function tafel(b: PostfachBrett, an: readonly number[]): { spamRaus: number; gutRaus: number; spam: number; gut: number } {
  const spam = b.mails.filter((m) => m.spam), gut = b.mails.filter((m) => !m.spam);
  return { spamRaus: spam.filter((m) => fliegt(m, an)).length, gutRaus: gut.filter((m) => fliegt(m, an)).length, spam: spam.length, gut: gut.length };
}
export const schalteWort = (s: PostfachStand, w: number): PostfachStand => ({ art: "postfach", an: s.an.includes(w) ? s.an.filter((x) => x !== w) : [...s.an, w].sort((a, b) => a - b) });

knobelArt("postfach", {
  leer: () => ({ art: "postfach", an: [] }),
  istStand: (w) => Array.isArray(w.an) && w.an.length <= 12 && w.an.every((x, i, l) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < 12 && (i === 0 || (l[i - 1] as number) < (x as number))),
  passt: (b, s) => s.an.every((w) => w < b.woerter.length),
  fehlt: (_, s) => (s.an.length ? null : "Dein Filter ist noch leer."),
  brettText: (b) => `Wörter: ${b.woerter.join(", ")}. Mails: ${b.mails.map((m) => `${m.spam ? "Spam" : "gut"} (${m.woerter.map((w) => b.woerter[w]).join(", ")})`).join("; ")}`,
  standText: (b, s) => s.an.map((w) => b.woerter[w]).join(", ") || "leer",
  nachbarn: (b, l) => b.woerter.map((_, w) => schalteWort(l, w)).filter((s) => s.an.length),
  teile: (s) => s.an,
  verraet: (b, l, tipp) => l.an.every((w) => tipp.includes(b.woerter[w])),
  maengel: (b) => (b.mails.every((m) => m.woerter.length && m.woerter.every((w) => w >= 0 && w < b.woerter.length)) ? [] : ["Postfach: Eine Mail hat kein oder ein unbekanntes Wort."]),
});

const lies = (v: Versuch) => tafel(v.brett as PostfachBrett, (v.stand as PostfachStand).an);
/** Aller Spam fliegt raus, dazu höchstens so viele gute. Daten: gute */
knobelRegel("postfach.alles", (v, d) => {
  const { spamRaus, gutRaus, spam } = lies(v), gute = d.gute as number;
  return spamRaus === spam && gutRaus <= gute ? null : `Du triffst ${spamRaus} von ${spam} Spam-Mails und ${gutRaus} gute. Gesucht: alle ${spam}, höchstens ${gute} gute.`;
});
const trifftSpam = (ist: number, alle: number, a: number, b: number) => `Dein Filter trifft ${ist} von ${alle} Spam-Mails. Gesucht sind mindestens ${a} von ${b}.`;
/** Anteil am ganzen Spam und Anteil Spam im Papierkorb, beide mindestens. Daten: spam und korb als [Zähler, Nenner] */
knobelRegel("postfach.anteile", (v, d) => {
  const { spamRaus, gutRaus, spam } = lies(v), [a, b] = d.spam as [number, number], [c, e] = d.korb as [number, number], korb = spamRaus + gutRaus;
  if (!korb) return "Im Papierkorb liegt noch keine Mail.";
  return b * spamRaus >= a * spam && e * spamRaus >= c * korb ? null : (b * spamRaus < a * spam ? trifftSpam(spamRaus, spam, a, b) : `Im Papierkorb sind ${spamRaus} von ${korb} Mails Spam. Gesucht sind mindestens ${c} von ${e}.`);
});
/** genug Spam, wenig gute, und trotzdem mehr gute als Spam im Papierkorb. Daten: spam und gut als [Zähler, Nenner] */
knobelRegel("postfach.mies", (v, d) => {
  const { spamRaus, gutRaus, spam, gut } = lies(v), [a, b] = d.spam as [number, number], [c, e] = d.gut as [number, number];
  if (b * spamRaus < a * spam) return trifftSpam(spamRaus, spam, a, b);
  if (e * gutRaus > c * gut) return `Dein Filter trifft ${gutRaus} von ${gut} guten Mails. Erlaubt ist höchstens ${c} von ${e}.`;
  return gutRaus > spamRaus ? null : `Im Papierkorb liegen ${spamRaus} Spam und ${gutRaus} gute. Es sollen mehr gute als Spam sein.`;
});
