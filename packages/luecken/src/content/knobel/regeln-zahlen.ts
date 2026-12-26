// Messungen und Regeln für „Zahlen einstellen“: Zahlenmaschine, Seerosenteich, Würfel aus Würfeln, Folge aus zwei Startzahlen, Bruch-Automat.
// Angemeldet über fach.ts.
import { dezimalText, dezimalzahl, genau, liegtZwischen, maschine, seerosen, summenfolge, type Dezimalzahl } from "./genau";
import { danebenSatz, knobelMessung, knobelRegel, zeig, type Versuch } from "./regeln";
import type { Maschine } from "./typen";

const ziffernVon = (v: Versuch): string => (v.stand.art === "zahlen" ? v.stand.texte[0] ?? "" : "");
const alle = (v: Versuch): number[] => (v.brett.art === "zahlen" ? v.brett.felder.map((_, i) => v.zahl(i) ?? 0) : []);

// ---------------------------------------------------------------------------
// Zahlenmaschine (ein Feld mit fester Länge)

const voll = (v: Versuch): boolean => v.brett.art === "zahlen" && ziffernVon(v).length === (v.brett.felder[0].stellen ?? 3);
/** Zeile für Anzeige und Zettel. Daten: maschine, was: "ergebnis" | "rechnung" (mit Ergebnis) | "zeile" („123 → 198“) */
knobelMessung("maschine", (v, d) => {
  if (!voll(v)) return null;
  const m = maschine(d.maschine as Maschine, ziffernVon(v));
  return d.was === "rechnung" ? `${m.rechnung} = ${m.ergebnis}` : d.was === "zeile" ? `${ziffernVon(v)} → ${m.ergebnis}` : m.ergebnis;
});
/** Die Maschine gibt die Zahl unverändert zurück; lauter Nullen zählen nicht. Daten: maschine */
knobelRegel("bleibtGleich", (v, d) => {
  const x = ziffernVon(v), y = maschine(d.maschine as Maschine, x).ergebnis;
  if (/^0+$/.test(x) && x === y) return `${x} zählt nicht. Es gibt noch eine andere Zahl.`;
  return x === y ? null : `Aus ${x} macht die Maschine ${y}. Sie soll wieder ${x} ergeben.`;
});

// ---------------------------------------------------------------------------
// Seerosenteich (je Tag ein Feld)

/** Am letzten Abend genau ziel Blätter. Daten: faktor, ziel */
knobelRegel("teichVoll", (v, d) => {
  const a = seerosen(Number(d.faktor), alle(v)), ist = a[a.length - 1];
  return ist === d.ziel ? null : danebenSatz({ r: "", zuviel: `Am ${a.length}. Abend ${ist === 1 ? "ist es {ist} Blatt" : "sind es {ist} Blätter"}. Das sind {d} zu viel.`, zuwenig: `Am ${a.length}. Abend ${ist === 1 ? "ist es {ist} Blatt" : "sind es {ist} Blätter"}. Das sind {d} zu wenig.` }, ist, Number(d.ziel));
});

// ---------------------------------------------------------------------------
// Würfel aus kleinen Würfeln (je Feld eine Kantenlänge)

/** Zahl der verbauten kleinen Würfel. Daten: kanten */
export const verbaut = (kanten: readonly number[], anzahlen: readonly number[]): number => kanten.reduce((s, k, i) => s + k ** 3 * (anzahlen[i] ?? 0), 0);
knobelMessung("verbaut", (v, d) => verbaut(d.kanten as number[], alle(v)));
/** Summe aller Felder (gebaute Würfel) */
knobelMessung("zusammen", (v) => genau(alle(v).reduce((a, b) => a + b, 0)));
/** Alles verbaut, und zwar zu genau (hoechstens: true = höchstens) anzahl Würfeln. Daten: kanten, kleine, anzahl, hoechstens? */
knobelRegel("allesVerbaut", (v, d) => {
  const da = Number(d.kleine), weg = verbaut(d.kanten as number[], alle(v)), k = alle(v).reduce((a, b) => a + b, 0), soll = Number(d.anzahl);
  if (weg > da) return `Dafür brauchst du ${weg} kleine Würfel. Du hast nur ${da}.`;
  if (weg < da) return da - weg === 1 ? "Es ist noch ein kleiner Würfel übrig." : `Es sind noch ${da - weg} kleine Würfel übrig.`;
  if (d.hoechstens ? k <= soll : k === soll) return null;
  return `Alles verbaut, aber es ${k === 1 ? "ist" : "sind"} ${k} Würfel. ${d.hoechstens ? `Es geht mit ${soll}.` : `Gesucht ${soll === 1 ? "ist genau einer" : `sind genau ${soll}`}.`}`;
});

// ---------------------------------------------------------------------------
// Folge aus zwei Startzahlen

const folgeBis = (v: Versuch, bis: number) => summenfolge(v.zahl(0) ?? 0, v.zahl(1) ?? 0, { bis });
/** An dieser Stelle steht genau ziel. Daten: stelle, ziel */
knobelRegel("folgeStelle", (v, d) => {
  const stelle = Number(d.stelle), ziel = Number(d.ziel), folge = summenfolge(v.zahl(0) ?? 0, v.zahl(1) ?? 0, { stellen: stelle }), ist = folge[stelle - 1];
  if (ist === ziel) return null;
  const woanders = folge.indexOf(ziel) >= 0 ? folge.indexOf(ziel) : folgeBis(v, ziel).indexOf(ziel);
  if (woanders >= 0) return `Die ${zeig(ziel)} kommt vor, aber an Stelle ${woanders + 1}.`;
  const name = ["", "erste", "zweite", "dritte", "vierte", "fünfte", "sechste", "siebte", "achte"][stelle] ?? `${stelle}.`;
  return ist < ziel ? `Die ${name} Zahl ist ${zeig(ist)}. ${ziel - ist === 1 ? "Es fehlt nur 1." : `Es fehlen ${zeig(ziel - ist)}.`}` : `Die ${name} Zahl ist ${zeig(ist)}. Das ${ist - ziel === 1 ? "ist" : "sind"} ${zeig(ist - ziel)} zu viel.`;
});
const sprung = (folge: readonly number[], ziel: number): string => { const i = folge.findIndex((x, k) => k > 0 && x > ziel); return i < 0 ? "" : folge[i - 1] > ziel ? `es kommt gleich ${zeig(folge[i])}` : `es kommt erst ${zeig(folge[i - 1])}, dann ${zeig(folge[i])}`; };
/** Alle Ziele kommen in der Folge vor, egal wo. Daten: ziele */
knobelRegel("folgeEnthaelt", (v, d) => {
  const ziele = d.ziele as number[], folge = folgeBis(v, Math.max(...ziele)), da = ziele.filter((z) => folge.includes(z)), fehlt = ziele.filter((z) => !folge.includes(z));
  if (!fehlt.length) return null;
  if (!da.length) return ziele.length === 2 ? `Weder ${zeig(ziele[0])} noch ${zeig(ziele[1])} kommt vor.` : `Die ${zeig(fehlt[0])} kommt nicht vor.`;
  const wie = sprung(folge, fehlt[0]);
  return `Die ${zeig(da[0])} ist dabei. Die ${zeig(fehlt[0])} fehlt noch${wie ? `: E${wie.slice(1)}` : ""}.`;
});
/** ziel kommt in der Folge vor; danach mit weiter: true „so spät wie möglich“. Daten: ziel */
knobelRegel("folgeTrifft", (v, d) => {
  const ziel = Number(d.ziel), folge = folgeBis(v, ziel);
  if (folge.includes(ziel)) return null;
  const i = folge.findIndex((x, k) => k > 0 && x > ziel);
  return folge[i - 1] > ziel ? `Schon die ersten Zahlen liegen über der ${zeig(ziel)}.` : `Die Folge springt über die ${zeig(ziel)}: erst ${zeig(folge[i - 1])}, dann ${zeig(folge[i])}.`;
});
/** Stelle, an der ziel steht. Daten: ziel */
knobelMessung("folgePlatz", (v, d) => { const i = v.zahl(0) === null || v.zahl(1) === null ? -1 : folgeBis(v, Number(d.ziel)).lastIndexOf(Number(d.ziel)); return i < 0 ? null : i + 1; });
/** ziel steht frühestens an Stelle stelle. Daten: ziel, stelle; mit weiter: true „es geht noch später“ */
knobelRegel("folgeSpaet", (v, d) => {
  const i = folgeBis(v, Number(d.ziel)).lastIndexOf(Number(d.ziel)) + 1;
  return i >= Number(d.stelle) ? null : `Die ${zeig(Number(d.ziel))} ist da, an Stelle ${i}. Sie kann noch später kommen.`;
});

// ---------------------------------------------------------------------------
// Bruch-Automat (Feld 0 = Zähler, Feld 1 = Nenner)

const bruch = (v: Versuch): { z: number; n: number; zahl: Dezimalzahl; text: string } | null => {
  const z = v.zahl(0), n = v.zahl(1), zahl = z === null || n === null ? null : dezimalzahl(z, n);
  return zahl ? { z: z!, n: n!, zahl, text: dezimalText(zahl) } : null;
};
/** Anzeige des Automaten. Daten: was: "zahl" (Standard) | "zeile" („3/8 = 0,375“) */
knobelMessung("automat", (v, d) => { const b = bruch(v); return b ? (d.was === "zeile" ? `${b.z}/${b.n} = ${b.text}` : b.text) : null; });
const grenzen = (d: Record<string, unknown>) => `zwischen ${d.von ?? "0"} und ${d.bis}`;
/** Die Kommazahl hört nach genau stellen Stellen auf und liegt zwischen den Grenzen. Daten: von, bis, stellen */
knobelRegel("hoertAuf", (v, d) => {
  const b = bruch(v);
  if (!b) return "Dieser Bruch geht nicht.";
  if (!liegtZwischen(b.z, b.n, d.von as string, d.bis as string)) return `${b.text} liegt nicht ${grenzen(d)}.`;
  if (b.zahl.periode) return `Diese Zahl hört nie auf. Sie soll ${d.stellen === 1 ? "eine Stelle" : `${ZAHL[d.stellen as number] ?? d.stellen} Stellen`} nach dem Komma haben.`;
  return b.zahl.vor.length === d.stellen ? null : `${b.text} hat ${b.zahl.vor.length === 0 ? "keine Stelle" : b.zahl.vor.length === 1 ? "eine Stelle" : `${b.zahl.vor.length} Stellen`} nach dem Komma, nicht ${d.stellen}.`;
});
const ZAHL = ["null", "eine", "zwei", "drei", "vier", "fünf", "sechs"];
/** Irgendwann kommt immer wieder diese Gruppe, in dieser Runde (47 passt auch zu 0,7474…). Daten: gruppe ("7", "47"), von?, bis? */
knobelRegel("wiederholt", (v, d) => {
  const b = bruch(v), gruppe = String(d.gruppe), n = gruppe.length;
  if (!b) return "Dieser Bruch geht nicht.";
  const p = b.zahl.periode;
  if (!p) return "Diese Zahl hört auf. Gesucht ist eine ohne Ende.";
  if (n === 1 && p.length === 1 && p !== gruppe) return `Hier kommt endlos die ${p}. Gesucht ist die ${gruppe}.`;
  if (n === 1 && p.length > 1) return `Hier wiederholen sich mehrere Ziffern. Gesucht ist nur die ${gruppe}.`;
  if (p.length !== n) return `Hier ${p.length === 1 ? "wiederholt sich eine Ziffer" : `wiederholen sich ${ZAHL[p.length] ?? p.length} Ziffern`}. Es sollen ${ZAHL[n] ?? n} sein.`;
  if (!(p + p).includes(gruppe)) return `Hier kommt immer wieder ${p}. Gesucht ist ${gruppe}.`;
  if ((d.von !== undefined || d.bis !== undefined) && !liegtZwischen(b.z, b.n, d.von as string | undefined, d.bis as string | undefined)) return n === 1 ? `Die ${gruppe} hört nie auf. Aber ${b.text} liegt nicht ${grenzen(d)}.` : `Das Muster stimmt. Aber die Zahl liegt nicht ${grenzen(d)}.`;
  return null;
});
