// Brettart „kette“: Schritt für Schritt von einem Anfang zu einem Ziel. Entweder läuft eine Zahl durch die Kette (Knöpfe „+ 1“, „Kehrwert“, „· 3“)
// oder es wird mit Krügen ohne Striche umgegossen („voll 0“, „leer 1“, „um 0 1“). Der Stand ist nur die Liste der gedrückten Knöpfe.
import { knobelArt } from "./arten";
import { bruch, bruchLesen, bruchText, durch, gleich, mal, minus, NULL, plus, vergleiche, type Bruch } from "./bruch";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface KettenBrett {
  art: "kette";
  /** höchstens so viele Schritte */
  plaetze: number;
  /** Zahl am Anfang bzw. Größe der Krüge in Litern (Zähler, Nenner); voll = Krug A ist am Anfang voll */
  start: { zahl: [number, number] } | { kruege: [number, number][]; voll?: true };
  /** Knöpfe. Zahl: „+ 1“, „− 1“, „· 3“, „: 2“, „+ 2/3“, „Kehrwert“. Krüge (Nummern ab 0): „voll 0“, „leer 0“, „um 0 1“ */
  schritte: string[];
}
export interface KettenStand { art: "kette"; schritte: number[] }
declare module "./typen" {
  interface BrettArten { kette: KettenBrett }
  interface StandArten { kette: KettenStand }
}

export const krugName = (nr: number): string => String.fromCharCode(65 + nr);
/** Aufschrift eines Knopfs: „+ 1“, „A füllen“, „A → B“ */
export function schrittText(schritt: string): string {
  const [was, a, b] = schritt.split(" ");
  return was === "voll" ? `${krugName(Number(a))} füllen` : was === "leer" ? `${krugName(Number(a))} leeren` : was === "um" ? `${krugName(Number(a))}\u00a0→\u00a0${krugName(Number(b))}` : schritt;
}

/** ein Rechenschritt; null = geht nicht (Ergebnis nicht größer als 0) */
export function rechenSchritt(zahl: Bruch, schritt: string): Bruch | null {
  if (schritt === "Kehrwert") return durch([1, 1], zahl);
  const b = bruchLesen(schritt.slice(2));
  if (!b) return null;
  const neu = schritt[0] === "+" ? plus(zahl, b) : schritt[0] === "−" ? minus(zahl, b) : schritt[0] === "·" ? mal(zahl, b) : schritt[0] === ":" ? durch(zahl, b) : null;
  return neu && vergleiche(neu, NULL) > 0 ? neu : null;
}
/** Zahlen der Kette, vorn der Anfang. Kürzer als die Zahl der Schritte, wenn einer nicht geht: Dort bleibt sie stehen. */
export function zahlenLauf(brett: KettenBrett, schritte: readonly number[]): Bruch[] {
  if (!("zahl" in brett.start)) return [];
  const lauf: Bruch[] = [bruch(...brett.start.zahl)];
  for (const s of schritte) {
    const neu = rechenSchritt(lauf[lauf.length - 1], brett.schritte[s]);
    if (!neu) break;
    lauf.push(neu);
  }
  return lauf;
}

export const krugGroessen = (brett: KettenBrett): Bruch[] => ("kruege" in brett.start ? brett.start.kruege.map(([z, n]) => bruch(z, n)) : []);
/** Füllstände nach einem Schritt; umgießen, bis der eine leer oder der andere voll ist */
export function krugSchritt(da: readonly Bruch[], groessen: readonly Bruch[], schritt: string): Bruch[] {
  const [was, a, b] = schritt.split(" "), von = Number(a), nach = Number(b);
  if (was === "voll") return da.map((m, i) => (i === von ? groessen[i] : m));
  if (was === "leer") return da.map((m, i) => (i === von ? NULL : m));
  const platz = minus(groessen[nach], da[nach]), menge = vergleiche(da[von], platz) < 0 ? da[von] : platz;
  return da.map((m, i) => (i === von ? minus(m, menge) : i === nach ? plus(m, menge) : m));
}
/** Füllstände der Krüge, vorn der Anfang */
export function krugLauf(brett: KettenBrett, schritte: readonly number[]): Bruch[][] {
  const groessen = krugGroessen(brett), lauf: Bruch[][] = [groessen.map((g, i) => ("kruege" in brett.start && brett.start.voll && i === 0 ? g : NULL))];
  for (const s of schritte) lauf.push(krugSchritt(lauf[lauf.length - 1], groessen, brett.schritte[s]));
  return lauf;
}

const zahlOderKrug = <T>(brett: KettenBrett, zahl: T, krug: T): T => ("zahl" in brett.start ? zahl : krug);
const knoepfe = (brett: KettenBrett, schritte: readonly number[]): string => schritte.map((s) => schrittText(brett.schritte[s])).join(", ");
/** „1/3 Liter“ mit passendem Verb: „ist 1/3 Liter“, „sind 5/12 Liter“ */
export const mitVerb = (menge: Bruch): string => `${menge[0] === 1 ? "ist" : "sind"} ${bruchText(menge)} Liter`;

knobelArt("kette", {
  leer: () => ({ art: "kette", schritte: [] }),
  istStand: (w) => Array.isArray(w.schritte) && w.schritte.length <= 30 && w.schritte.every((s) => typeof s === "number" && Number.isInteger(s) && s >= 0 && s < 20),
  passt: (brett, s) => s.schritte.length <= brett.plaetze && s.schritte.every((k) => k < brett.schritte.length),
  fehlt: (brett, s) => (s.schritte.length ? null : zahlOderKrug(brett, "Drücke zuerst einen Knopf.", "Gieße zuerst etwas um.")),
  brettText: (brett) => ("zahl" in brett.start
    ? `Rechenkette ab ${bruchText(bruch(...brett.start.zahl))} mit höchstens ${brett.plaetze} Schritten. Knöpfe: ${brett.schritte.join(", ")}.`
    : `Krüge ohne Striche: ${krugGroessen(brett).map((g, i) => `${krugName(i)} fasst ${bruchText(g)} Liter${i === 0 && "voll" in brett.start ? " und ist voll" : ""}`).join(", ")}. Höchstens ${brett.plaetze} Schritte: ${brett.schritte.map(schrittText).join(", ")}.`),
  standText: (brett, s) => {
    if (!s.schritte.length) return "nichts gedrückt";
    if ("zahl" in brett.start) { const lauf = zahlenLauf(brett, s.schritte); return `${knoepfe(brett, s.schritte)} (${lauf.map((z) => bruchText(z)).join(", ")}${lauf.length <= s.schritte.length ? ", dann geht es nicht" : ""})`; }
    return `${knoepfe(brett, s.schritte)} (am Ende ${krugLauf(brett, s.schritte).at(-1)!.map((m, i) => `${krugName(i)} ${bruchText(m)}`).join(", ")})`;
  },
  nachbarn: (brett, l) => [
    { art: "kette", schritte: l.schritte.slice(0, -1) },
    ...l.schritte.flatMap((s, i) => brett.schritte.flatMap((_, k) => (k === s ? [] : [{ art: "kette" as const, schritte: l.schritte.map((q, j) => (j === i ? k : q)) }]))),
  ],
  teile: (s) => s.schritte.map((k, i) => `${i}:${k}`),
  verraet: (brett, l, tipp) => tipp.includes(knoepfe(brett, l.schritte)),
  maengel: (brett) => ("zahl" in brett.start ? brett.schritte.filter((s) => s !== "Kehrwert" && !/^[+−·:] \S+$/.test(s)) : brett.schritte.filter((s) => !/^(voll|leer) \d$|^um \d \d$/.test(s))).map((s) => `Kette: Der Knopf „${s}“ ist unbekannt.`),
});

const kette = (v: Versuch): { brett: KettenBrett; schritte: number[] } | null => (v.brett.art === "kette" && v.stand.art === "kette" ? { brett: v.brett, schritte: v.stand.schritte } : null);
/** Zahl am Ende der Kette als Text */
knobelMessung("kette.ende", (v) => { const k = kette(v); return k && bruchText(zahlenLauf(k.brett, k.schritte).at(-1)!); });
/** Zahl der Schritte */
knobelMessung("kette.schritte", (v) => kette(v)?.schritte.length ?? null);
/** Zahl am Ende genau gleich ziel („2/5“) */
knobelRegel("kette.ziel", (v, d) => {
  const k = kette(v), soll = bruchLesen(String(d.ziel));
  if (!k || !soll) return "Die Kette fehlt.";
  const lauf = zahlenLauf(k.brett, k.schritte), ende = lauf[lauf.length - 1], schritt = k.brett.schritte[k.schritte[lauf.length - 1]];
  if (lauf.length <= k.schritte.length) return schritt.startsWith("− ") ? `Von ${bruchText(ende)} kannst du nicht ${schritt.slice(2)} wegnehmen.` : `Bei ${bruchText(ende)} geht „${schritt}“ nicht.`;
  return gleich(ende, soll) ? null : `Du bist bei ${bruchText(ende)}, gesucht ist ${bruchText(soll)}.`;
});
/** „In Krug A ist 1/10, in B 2/5 und in C 3/10 Liter.“ */
const mengenSatz = (mengen: readonly Bruch[]): string => {
  const da = mengen.flatMap((m, i) => (m[0] ? [{ i, m }] : [])), leer = mengen.flatMap((m, i) => (m[0] ? [] : [krugName(i)]));
  if (!da.length) return "Alle Krüge sind leer.";
  const teile = da.map(({ i, m }, k) => (k ? `in ${krugName(i)} ${bruchText(m)}` : `In Krug ${krugName(i)} ${m[0] === 1 ? "ist" : "sind"} ${bruchText(m)}`));
  return `${teile.length > 1 ? `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}` : teile[0]} Liter.${leer.length ? ` Krug ${leer.join(" und Krug ")} ${leer.length > 1 ? "sind" : "ist"} leer.` : ""}`;
};
/** Am Ende ist in so vielen Krügen (anzahl, Standard 1) genau die Menge ziel */
knobelRegel("kette.krug", (v, d) => {
  const k = kette(v), soll = bruchLesen(String(d.ziel)), anzahl = typeof d.anzahl === "number" ? d.anzahl : 1;
  if (!k || !soll) return "Die Krüge fehlen.";
  const ende = krugLauf(k.brett, k.schritte).at(-1)!;
  if (ende.filter((m) => gleich(m, soll)).length >= anzahl) return null;
  return `${mengenSatz(ende)} Gesucht ${anzahl === 2 ? `sind zweimal ${bruchText(soll)} Liter` : mitVerb(soll)}.`;
});
