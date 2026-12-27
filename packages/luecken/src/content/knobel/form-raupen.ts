// Form „raupen“ des Zahlenbretts: Tabelle aus Zeitpunkten (Zeilen) und Blättern (Spalten), je Feld die Zahl der Raupen. Eine neue Zeile beginnt, wenn ein
// Blatt leer ist. Raupen bleiben sitzen, bis ihr Blatt leer ist. Gerechnet wird mit Brüchen, die Zeiten erscheinen erst nach „Prüfen“.
import { knobelForm } from "./arten";
import { alsZahl, bruch, type Bruch, bruchText, durch, gleich, mal, minus, NULL, plus, vergleiche } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface RaupenAngabe { /** so viele Minuten frisst eine Raupe allein */ blaetter: number[]; raupen: number }
declare module "./typen" {
  interface ZahlenFormen { raupen: true }
  interface ZahlenBrett { raupen?: RaupenAngabe }
}

export interface RaupenZeile {
  /** Raupen je Blatt */
  werte: number[];
  /** Blatt schon vor dieser Zeile leer */
  leer: boolean[];
  /** offen = hier lässt sich etwas einstellen, zu = alles ist schon weg oder niemand frisst mehr */
  art: "offen" | "zu";
  von: Bruch;
  /** null = keine Raupe frisst */
  dauer: Bruch | null;
  /** Rest je Blatt am Anfang der Zeile */
  rest: Bruch[];
}
export interface RaupenLauf { zeilen: RaupenZeile[]; /** wann ist jedes Blatt leer? */ weg: (Bruch | null)[]; ende: Bruch; /** Blätter, die übrig bleiben */ uebrig: number }

export function raupenLauf({ blaetter }: RaupenAngabe, plan: readonly (readonly number[])[]): RaupenLauf {
  let rest: Bruch[] = blaetter.map((b) => bruch(b)), zeit = NULL, steht = false;
  const weg: (Bruch | null)[] = blaetter.map(() => null);
  const zeilen = plan.map((werte): RaupenZeile => {
    const leer = rest.map((r) => r[0] === 0), zeile = { werte: [...werte], leer, von: zeit, rest };
    if (steht || leer.every(Boolean)) return { ...zeile, art: "zu", dauer: null };
    let dauer: Bruch | null = null;
    werte.forEach((w, i) => { const d = !leer[i] && w > 0 ? durch(rest[i], bruch(w))! : null; if (d && (!dauer || vergleiche(d, dauer) < 0)) dauer = d; });
    if (!dauer) { steht = true; return { ...zeile, art: "offen", dauer }; }
    const lang: Bruch = dauer;
    zeit = plus(zeit, lang);
    rest = rest.map((r, i) => (leer[i] || !werte[i] ? r : minus(r, mal(bruch(werte[i]), lang))));
    rest.forEach((r, i) => { if (r[0] === 0 && !leer[i]) weg[i] = zeit; });
    return { ...zeile, art: "offen", dauer };
  });
  return { zeilen, weg, ende: zeit, uebrig: weg.filter((w) => !w).length };
}

const angabe = (brett: ZahlenBrett) => brett.raupen!;
const planVon = (brett: ZahlenBrett, texte: readonly string[]): number[][] => { const n = angabe(brett).blaetter.length; return Array.from({ length: texte.length / n }, (_, z) => texte.slice(z * n, z * n + n).map(Number)); };
export const laufVon = (brett: ZahlenBrett, stand: Stand): RaupenLauf => raupenLauf(angabe(brett), planVon(brett, stand.art === "zahlen" ? stand.texte : []));

/** Plan in Ordnung bringen: leere Blätter 0, keine Raupe geht weg; passt das nicht mehr, gilt die Zeile darüber */
export function ordnePlan(brett: ZahlenBrett, texte: readonly string[]): string[] {
  const { raupen } = angabe(brett), plan = planVon(brett, texte);
  plan.forEach((_, z) => {
    const { art, leer } = raupenLauf(angabe(brett), plan.slice(0, z + 1)).zeilen[z], oben = (i: number) => (z ? plan[z - 1][i] : 0);
    if (art === "zu") { plan[z] = plan[z].map(() => 0); return; }
    const neu = plan[z].map((w, i) => (leer[i] ? 0 : Math.max(w, oben(i))));
    plan[z] = neu.reduce((a, b) => a + b, 0) > raupen ? plan[z].map((_, i) => (leer[i] ? 0 : oben(i))) : neu;
  });
  return plan.flat().map(String);
}
/** Lässt sich in diesem Feld gerade diese Zahl einstellen? */
export function kannRaupen(brett: ZahlenBrett, stand: Stand, feld: number, wert: number): boolean {
  if (stand.art !== "zahlen" || wert < 0) return false;
  const { blaetter, raupen } = angabe(brett), n = blaetter.length, z = Math.floor(feld / n), i = feld % n, zeile = laufVon(brett, stand).zeilen[z];
  if (!zeile || zeile.art === "zu" || zeile.leer[i]) return false;
  return (!z || wert >= Number(stand.texte[feld - n])) && zeile.werte.reduce((a, w, k) => a + (k === i ? wert : w), 0) <= raupen;
}

/** „46 2/3“ */
export const minutenText = (b: Bruch): string => bruchText(b, true);
const ZEITPUNKT = ["Am Anfang", "Wenn ein Blatt leer ist", "Wenn das nächste leer ist"];
export const zeitpunkt = (zeile: number): string => ZEITPUNKT[zeile];
const reihe = (z: readonly string[]): string => (z.length < 2 ? z.join("") : `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`);

knobelForm("zahlen", "raupen", {
  passt: (brett, s) => ordnePlan(brett, s.texte).every((t, i) => t === s.texte[i]),
  fehlt: (_, s) => (s.texte.every((t) => t === "0") ? "Setze zuerst eine Raupe auf ein Blatt." : null),
  brettText: (brett) => `${angabe(brett).raupen} Raupen. Blätter (Minuten für eine Raupe allein): ${angabe(brett).blaetter.join(", ")}. Tabelle: je Zeitpunkt (${ZEITPUNKT.slice(0, angabe(brett).blaetter.length).join(", ")}) die Zahl der Raupen auf jedem Blatt.`,
  standText: (brett, s) => laufVon(brett, s).zeilen.filter((z) => z.art === "offen").map((z) => z.werte.map((w, i) => (z.leer[i] ? "leer" : w)).join(", ")).join("; dann "),
  maengel: (brett) => (brett.raupen && brett.felder.length === brett.raupen.blaetter.length ** 2 && brett.felder.every((f) => f.stell === "stufen" && f.bis === brett.raupen!.raupen) ? [] : ["Raupen: je Zeitpunkt und Blatt ein Feld mit Stufen von 0 bis zur Zahl der Raupen"]),
});

const lauf = (v: Versuch) => laufVon(v.brett as ZahlenBrett, v.stand);
const hoertAuf = (l: RaupenLauf): string | null => (l.uebrig ? `Nach ${minutenText(l.ende)} Minuten frisst keine Raupe mehr. ${l.uebrig === 1 ? "Ein Blatt ist" : "Zwei Blätter sind"} noch da.` : null);
const alsText = (t: string) => { const [g, b] = t.split(" "), q = (x: string) => { const [z, n] = x.split("/").map(Number); return n ? z / n : z; }; return q(g) + (b ? q(b) : 0); };
/** Zettelzeile: „1 2 | 2 x | 45“, x = leeres Blatt; je Abschnitt eine Zeile, am Ende die Zeit bzw. die Zeiten. RaupenAnsicht setzt daraus eine kleine Tabelle */
knobelMessung("raupen.zeile", (v, d) => {
  const l = lauf(v), zeit = l.uebrig ? "nie fertig" : d.takt ? [...new Set(l.weg.map((w) => minutenText(w!)))].sort((a, b) => alsText(a) - alsText(b)).join(", ") : `${minutenText(l.ende)} min`;
  return [...l.zeilen.filter((z) => z.art === "offen").map((z) => z.werte.map((w, i) => (z.leer[i] ? "x" : w)).join(" ")), zeit].join(" | ");
});
/** Alles ist nach genau ziel Minuten weg */
knobelRegel("raupen.zeit", (v, d) => {
  const l = lauf(v);
  return hoertAuf(l) ?? (gleich(l.ende, bruch(Number(d.ziel))) ? null : `Nach ${minutenText(l.ende)} Minuten ist alles weg, gesucht sind ${d.ziel}.`);
});
/** Alle takt Minuten wird genau ein Blatt leer */
knobelRegel("raupen.takt", (v, d) => {
  const l = lauf(v), takt = Number(d.takt), steht = hoertAuf(l);
  if (steht) return steht;
  const zeiten = (l.weg as Bruch[]).sort((a, b) => alsZahl(a) - alsZahl(b)), doppelt = zeiten.findIndex((z, i) => i > 0 && gleich(z, zeiten[i - 1]));
  if (doppelt > 0) { const alle = zeiten.filter((z) => gleich(z, zeiten[doppelt])).length; return `Nach ${minutenText(zeiten[doppelt])} Minuten sind ${alle === 2 ? "zwei" : "drei"} Blätter zugleich leer. Gesucht ist immer nur eins.`; }
  return zeiten.every((z, i) => gleich(z, bruch(takt * (i + 1)))) ? null : `Leer werden die Blätter nach ${reihe(zeiten.map(minutenText))} Minuten. Gesucht sind ${reihe(zeiten.map((_, i) => String(takt * (i + 1))))}.`;
});
