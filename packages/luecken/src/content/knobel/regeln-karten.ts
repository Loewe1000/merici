// Messungen und Regeln für Karten: Zahlen aus Ziffern, Tüten mit gerundeten Preisen, Rechnung mit leeren Lücken, Zahlenmauer mit lauter
// verschiedenen Zahlen, Würfelecken, Abreißzahl, Aussagen, Frosch, gleiche Reihen, Diebe. Angemeldet über fach.ts.
import { genau, korbKette, uebrigeZahlen, wuerfelEcken, zeigZahl } from "./genau";
import { rechne, zahlAus } from "./rechnen";
import { danebenSatz, knobelMessung, knobelRegel, messungAus, zeig, type Versuch } from "./regeln";
import type { Aussage, Folge, Karte, Messung, Zelle } from "./typen";

const nummern = (wert: unknown): number[] => (Array.isArray(wert) ? wert.filter((x): x is number => typeof x === "number") : []);
const folgen = (wert: unknown): Folge[] => (Array.isArray(wert) ? wert.filter(Array.isArray) as Folge[] : []);

/** Text aus Plätzen und festen Zeichen; null = ein Platz ist leer */
export function folgeText(v: Versuch, folge: Folge): string | null {
  const teile = folge.map((t) => (typeof t === "number" ? v.text(t) : t));
  return teile.includes(null) ? null : teile.join("");
}
/** Zahl aus Plätzen und festen Zeichen: [0, ",", 1] → 3,1 */
export const folgeZahl = (v: Versuch, folge: Folge): number | null => { const text = folgeText(v, folge); return text === null ? null : zahlAus(text); };
const alleZahlen = (v: Versuch, wert: unknown): number[] | null => { const z = folgen(wert).map((f) => folgeZahl(v, f)); return z.length && z.every((x): x is number => x !== null) ? z : null; };
/** Karte auf einem Platz */
export const karteAuf = (v: Versuch, platz: number): Karte | null => { const k = v.brett.art === "karten" && v.stand.art === "karten" ? v.stand.plaetze[platz] : null; return v.brett.art === "karten" && k !== null && k !== undefined ? v.brett.karten[k] ?? null : null; };
/** „2, 4 und 6“; Kommazahlen trennt ein Strichpunkt: „1,7; 1,9 und 2“ */
const aufzaehlung = (teile: readonly string[]): string => (teile.length < 2 ? teile.join("") : `${teile.slice(0, -1).join(teile.some((t) => t.includes(",")) ? "; " : ", ")} und ${teile[teile.length - 1]}`);

// ---------------------------------------------------------------------------
// Zahlen aus Ziffern

/** Größte minus kleinste Zahl bzw. eine davon. Daten: zahlen (je eine Folge aus Plätzen und Zeichen), was: "abstand" (Standard) | "groesste" | "kleinste" */
knobelMessung("spanne", (v, d) => {
  const z = alleZahlen(v, d.zahlen);
  if (!z) return null;
  const gross = Math.max(...z), klein = Math.min(...z);
  return d.was === "groesste" ? gross : d.was === "kleinste" ? klein : genau(gross - klein);
});
const STELLIG = ["", "einstellig", "zweistellig", "dreistellig", "vierstellig", "fünfstellig", "sechsstellig", "siebenstellig"];
/** Keine Zahl beginnt mit 0. Daten: zahlen */
knobelRegel("nichtNullVorn", (v, d) => {
  const f = folgen(d.zahlen).find((folge) => typeof folge[0] === "number" && v.text(folge[0]) === "0");
  return f ? { text: `Eine Zahl fängt mit 0 an. Dann ist sie nicht ${STELLIG[f.length] ?? "so lang"}.`, stellen: [[f[0] as number]] } : null;
});

/**
 * Wert trifft das Ziel, sonst steht da, wie weit er daneben liegt. Daten: wert (Messung), ziel, name, dazu wenn nötig eigene Sätze zuviel, zuwenig
 * und unterNull mit {ist}, {soll}, {d} (Abstand).
 */
knobelRegel("treffe", (v, d) => {
  const ist = v.messe(messungAus(d)), soll = Number(d.ziel), name = typeof d.name === "string" ? d.name : undefined;
  if (typeof ist !== "number") return `${name ?? "Der Wert"} ist noch offen.`;
  return ist === soll ? null : danebenSatz(d, ist, soll, name);
});
/** Mehrere Messwerte sind gleich. Daten: werte (Messungen), satz mit {1}, {2} … für die Werte */
knobelRegel("gleich", (v, d) => {
  const werte = (Array.isArray(d.werte) ? d.werte as Messung[] : []).map((m) => v.messe(m));
  if (new Set(werte).size <= 1) return null;
  return (typeof d.satz === "string" ? d.satz : `Die Werte sind ${werte.map((_, i) => `{${i + 1}}`).join(" und ")}. Sie sollen gleich sein.`).replace(/\{(\d+)\}/g, (_, n) => zeig(werte[Number(n) - 1] ?? null));
});

// ---------------------------------------------------------------------------
// Tüten: jede wird für sich gerundet

const gelegt = (v: Versuch, plaetze: readonly number[]): number => genau(plaetze.reduce((s, p) => s + (v.wert(p) ?? 0), 0));
const gerundet = (wert: number, auf: number): number => Math.floor(wert / auf + 0.5) * auf;
/** Summe der Karten, die schon liegen (leere Plätze zählen 0). Daten: plaetze (fehlt = alle) */
knobelMessung("gelegt", (v, d) => gelegt(v, d.plaetze ? nummern(d.plaetze) : Array.from({ length: v.plaetze }, (_, i) => i)));
/** Je Gruppe gerundet und dann zusammengezählt. Daten: gruppen (Listen von Plätzen), auf (10, 100) */
knobelMessung("gerundet", (v, d) => (Array.isArray(d.gruppen) ? d.gruppen : []).reduce((s: number, g) => s + gerundet(gelegt(v, nummern(g)), Number(d.auf ?? 10)), 0));
/** Zahl der Karten, die liegen */
knobelMessung("karten", (v, d) => (d.plaetze ? nummern(d.plaetze) : Array.from({ length: v.plaetze }, (_, i) => i)).filter((p) => v.text(p) !== null).length);

// ---------------------------------------------------------------------------
// Rechnung aus Ziffern, zwischen denen Lücken leer bleiben dürfen

/** Rechnung, wie sie gerade zu lesen ist: „12 − 3 + 45“ */
export const gelesen = (v: Versuch, teile: Folge): string => teile.map((t) => (typeof t === "number" ? (v.text(t) ? ` ${v.text(t)} ` : "") : t)).join("");
/** Ergebnis der Rechnung (auch unter 0). Daten: teile (Ziffern als Text, Lücken als Platznummer) */
knobelMessung("ergebnis", (v, d) => rechne(gelesen(v, d.teile as Folge)));
/** Rechnung mit Ergebnis als Zeile: „12 − 3 + 45 = 54“; unter 0 ohne Zahl */
knobelMessung("rechenzeile", (v, d) => {
  const text = gelesen(v, d.teile as Folge), wert = rechne(text);
  if (!/[^\d]/.test(text)) return zeig(wert);
  return wert === null ? text : wert < 0 ? `${text} ist unter 0` : `${text} = ${zeig(wert)}`;
});
/** Zahl der gelegten Zeichen */
knobelMessung("zeichen", (v, d) => (d.teile as Folge).filter((t) => typeof t === "number" && v.text(t) !== null).length);

// ---------------------------------------------------------------------------
// Zahlenmauer: alle Steine verschieden

function steine(v: Versuch, unten: unknown): number[][] | null {
  let reihe = (Array.isArray(unten) ? unten : []).map((p) => (typeof p === "number" ? v.wert(p) : zahlAus(String(p))));
  if (!reihe.length || reihe.includes(null)) return null;
  const alle = [reihe as number[]];
  while (reihe.length > 1) { reihe = reihe.slice(1).map((r, i) => genau(r! + reihe[i]!)); alle.push(reihe as number[]); }
  return alle;
}
/** Spitze stimmt und keine Zahl kommt doppelt vor. Daten: unten (wie bei „mauer“), ziel */
knobelRegel("mauerVerschieden", (v, d) => {
  const alle = steine(v, d.unten);
  if (!alle) return "Die Mauer ist noch nicht vollständig.";
  const spitze = alle[alle.length - 1][0], liste = alle.flat(), doppelt = liste.find((z, i) => liste.indexOf(z) !== i), ziel = d.ziel as number | undefined;
  const passt = ziel === undefined || spitze === ziel, oft = doppelt === undefined ? 0 : liste.filter((z) => z === doppelt).length;
  const mal = ["", "", "zweimal", "dreimal", "viermal"][oft] ?? `${oft}-mal`;
  if (passt && doppelt === undefined) return null;
  if (doppelt === undefined) return `Alle Zahlen sind verschieden. Die Spitze ist aber ${zeig(spitze)}, nicht ${zeig(ziel!)}.`;
  return passt ? `Die Spitze stimmt. Aber die ${zeig(doppelt)} kommt ${mal} vor.` : `Die Spitze ist ${zeig(spitze)}, und die ${zeig(doppelt)} kommt ${mal} vor.`;
});

// ---------------------------------------------------------------------------
// Würfelnetz: Eckensummen

export interface Ecke { felder: [number, number, number]; zahlen: number[]; summe: number }
/** vollständige Ecken der Größe nach. seiten = je Kästchen des Netzes ein Platz oder eine feste Zahl als Text */
export function eckensummen(v: Versuch, netz: readonly Zelle[], seiten: Folge): Ecke[] {
  const wert = seiten.map((s) => (typeof s === "number" ? v.wert(s) : zahlAus(s)));
  return wuerfelEcken(netz).flatMap((felder): Ecke[] => {
    const zahlen = felder.map((i) => wert[i]);
    return zahlen.every((z): z is number => z !== null) ? [{ felder, zahlen, summe: genau(zahlen.reduce((a, b) => a + b, 0)) }] : [];
  }).sort((a, b) => a.summe - b.summe);
}
const eckenVon = (v: Versuch, d: Record<string, unknown>) => eckensummen(v, d.netz as Zelle[], d.seiten as Folge);
const platzStellen = (seiten: unknown, felder: readonly number[]): number[][] => felder.map((i) => (seiten as Folge)[i]).filter((p): p is number => typeof p === "number").map((p) => [p]);
/** Alle acht Ecken gleich. Daten: netz, seiten */
knobelRegel("eckenGleich", (v, d) => {
  const e = eckenVon(v, d);
  return e[0].summe === e[7].summe ? null : { text: `Die markierte Ecke hat zusammen ${zeig(e[7].summe)}, eine andere nur ${zeig(e[0].summe)}.`, stellen: platzStellen(d.seiten, e[7].felder) };
});
/** Keine Ecke über ziel. Daten: netz, seiten, ziel */
knobelRegel("eckenHoechstens", (v, d) => {
  const e = eckenVon(v, d)[7];
  return e.summe <= Number(d.ziel) ? null : { text: `An einer Ecke treffen sich ${aufzaehlung(e.zahlen.map(zeigZahl))}. Zusammen sind das ${zeig(e.summe)}.`, stellen: platzStellen(d.seiten, e.felder) };
});
/** Acht Summen ohne Lücke, die kleinste ist ab. Daten: netz, seiten, ab */
knobelRegel("eckenReihe", (v, d) => {
  const e = eckenVon(v, d), s = e.map((x) => x.summe), ab = Number(d.ab);
  const doppelt = s.findIndex((x, i) => i > 0 && x === s[i - 1]);
  if (doppelt > 0) return { text: `Die Summe ${zeig(s[doppelt])} kommt ${s.filter((x) => x === s[doppelt]).length === 2 ? "zweimal" : "mehrmals"} vor.`, stellen: platzStellen(d.seiten, [...e[doppelt].felder, ...e[doppelt - 1].felder]) };
  if (s[7] - s[0] === 7) return s[0] === ab ? null : `Eine Reihe ohne Lücke. Sie beginnt aber bei ${zeig(s[0])} statt bei ${zeig(ab)}.`;
  const fehlt = Array.from({ length: 8 }, (_, i) => ab + i).find((x) => !s.includes(x));
  return `Acht verschiedene Summen, aber ${zeig(fehlt ?? ab)} fehlt.`;
});

// ---------------------------------------------------------------------------
// Abreißzahl: jedes Anfangsstück ist durch seine Länge teilbar

/** Anfangsstücke ab zwei Ziffern, soweit von links lückenlos gelegt */
export function anfaenge(v: Versuch, plaetze: readonly number[]): { zahl: string; durch: number; rest: number }[] {
  const out: { zahl: string; durch: number; rest: number }[] = [];
  let zahl = "";
  for (const p of plaetze) {
    const z = v.text(p);
    if (z === null) break;
    zahl += z;
    if (zahl.length > 1) out.push({ zahl, durch: zahl.length, rest: Number(zahl) % zahl.length });
  }
  return out;
}
/** Daten: plaetze (von links nach rechts) */
knobelRegel("anfangTeilbar", (v, d) => {
  const plaetze = nummern(d.plaetze);
  if (v.text(plaetze[0]) === "0") return { text: "Die Zahl darf nicht mit 0 beginnen.", stellen: [[plaetze[0]]] };
  const falsch = anfaenge(v, plaetze).find((a) => a.rest !== 0);
  if (!falsch) return null;
  const vorher = falsch.zahl.slice(0, -1);
  return falsch.durch === 2 ? `${falsch.zahl} lässt sich nicht durch 2 teilen.` : `Bis ${vorher} geht alles auf. ${falsch.zahl} lässt sich nicht durch ${falsch.durch} teilen.`;
});

// ---------------------------------------------------------------------------
// Aussagen über die Zahlen 1 bis 100

const aussagenAuf = (v: Versuch, plaetze: readonly number[]): Aussage[] => plaetze.flatMap((p) => karteAuf(v, p)?.aussage ?? []);
/** Zahlen von 1 bis 100, die zu allen gelegten Aussagen passen. Daten: plaetze */
export const passendeZahlen = (v: Versuch, plaetze: readonly number[]): number[] => uebrigeZahlen(aussagenAuf(v, plaetze));
/** wie viele Zahlen der Reihe nach übrig sind, soweit von links lückenlos gelegt: [100, 50, 16, …] */
export function siebe(v: Versuch, plaetze: readonly number[]): number[] {
  const out = [100];
  for (let i = 0; i < plaetze.length && v.text(plaetze[i]) !== null; i++) out.push(passendeZahlen(v, plaetze.slice(0, i + 1)).length);
  return out;
}
/** dieselbe Zahl als Satz: „Noch 7 Zahlen übrig“. Daten: plaetze */
knobelMessung("uebrigText", (v, d) => { const n = passendeZahlen(v, nummern(d.plaetze)).length; return n === 0 ? "Keine Zahl übrig" : n === 1 ? "Noch eine Zahl übrig" : `Noch ${n} Zahlen übrig`; });
/** „nimmt 50 weg“ unter einer Karte. Daten: plaetze, stelle */
knobelMessung("nimmtWeg", (v, d) => { const s = siebe(v, nummern(d.plaetze)), i = Number(d.stelle); return i + 1 < s.length ? (`nimmt ${s[i] - s[i + 1]} weg`) : null; });
/** Genau eine Zahl bleibt übrig. Daten: plaetze */
knobelRegel("eineZahl", (v, d) => {
  const n = passendeZahlen(v, nummern(d.plaetze)).length;
  return n === 1 ? null : n === 0 ? `Keine Zahl passt zu ${nummern(d.plaetze).length === 2 ? "beiden" : "allen"} Karten.` : `${n <= 5 ? "Fast. " : ""}Es sind noch ${n} Zahlen übrig.`;
});
const GROSS = ["Null", "Eine", "Zwei", "Drei", "Vier", "Fünf", "Sechs"];
/** Genau anzahl Karten liegen und nur die Zahl ziel bleibt. Daten: plaetze, anzahl, ziel */
knobelRegel("nurDieseZahl", (v, d) => {
  const plaetze = nummern(d.plaetze), liegen = plaetze.filter((p) => v.text(p) !== null).length, soll = Number(d.anzahl);
  if (liegen !== soll) return `${liegen < soll ? `Jetzt ${liegen === 1 ? "liegt" : "liegen"} nur` : `Es ${liegen === 1 ? "liegt" : "liegen"} noch`} ${liegen === 1 ? "eine Karte" : `${liegen} Karten`}. ${GROSS[soll] ?? soll} sollen es sein.`;
  const fremd = passendeZahlen(v, plaetze).filter((n) => n !== d.ziel);
  return fremd.length ? `Außer der ${d.ziel} ${fremd.length === 1 ? "ist" : "sind"} wieder da: ${fremd.slice(0, 4).join(", ")}${fremd.length > 4 ? " und weitere" : ""}.` : null;
});
/** Jede Karte nimmt an ihrer Stelle noch etwas weg. Daten: plaetze (Reihenfolge) */
knobelRegel("jedeNimmtWeg", (v, d) => {
  const plaetze = nummern(d.plaetze), s = siebe(v, plaetze), i = s.findIndex((n, k) => k > 0 && n === s[k - 1]) - 1;
  return i < 0 ? null : { text: `Die Karte „${v.text(plaetze[i])}“ nimmt an ihrer Stelle nichts mehr weg.`, stellen: [[plaetze[i]]] };
});

// ---------------------------------------------------------------------------
// Frosch: drei Zahlen mit gleichen Abständen

/** Von links nach rechts größer und beide Sprünge gleich weit. Daten: zahlen */
knobelRegel("gleicheSpruenge", (v, d) => {
  const f = folgen(d.zahlen), z = f.map((folge) => folgeZahl(v, folge));
  if (z.includes(null)) return "Es fehlt noch ein Stein.";
  const [a, b, c] = z as number[], eins = genau(b - a), zwei = genau(c - b);
  if (a >= b || b >= c) return f[1].every((t) => typeof t === "string") ? `Der linke Stein muss links von ${zeig(b)} liegen, der rechte rechts davon.` : "Die Zahlen sollen von links nach rechts größer werden.";
  if (eins === zwei) return null;
  const satz = `Erster Sprung ${zeig(eins)}, zweiter Sprung ${zeig(zwei)}.`;
  return Math.abs(eins - zwei) <= 0.2 + 1e-9 ? `Ganz knapp. ${satz}` : `${satz} Der Frosch landet im Wasser.`;
});

// ---------------------------------------------------------------------------
// Reihen mit gleicher Summe

interface Reihe { name: string; plaetze: number[]; art?: string }
/**
 * Alle Reihen haben dieselbe Summe. Daten: reihen ({ name, plaetze, art? }), was ("Seiten" | "Reihen"). Bei zwei Reihen nennt der Satz beide Namen.
 * art = Gruppe ("Zeilen", "Spalten"): stimmt eine Gruppe schon ganz, sagt es der Satz.
 */
knobelRegel("reihenGleich", (v, d) => {
  const reihen = (d.reihen as Reihe[]).map((r) => ({ ...r, summe: gelegt(v, r.plaetze) })), summen = reihen.map((r) => r.summe);
  if (new Set(summen).size === 1) return null;
  if (reihen.length === 2) return `${reihen[0].name} ${zeig(summen[0])}, ${reihen[1].name.toLowerCase()} ${zeig(summen[1])}.`;
  const arten = [...new Set(reihen.map((r) => r.art).filter((a): a is string => !!a))];
  if (arten.length === 2) {
    const von = (art: string) => reihen.filter((r) => r.art === art).map((r) => r.summe);
    const fertig = arten.find((art) => new Set(von(art)).size === 1);
    if (fertig) return `Alle ${fertig} ergeben ${zeig(von(fertig)[0])}. Jetzt fehlen noch die ${arten.find((a) => a !== fertig)}.`;
    return `Die ${arten[0]} ergeben ${aufzaehlung(von(arten[0]).map(zeig))}.`;
  }
  const allein = reihen.length > 3 ? reihen.find((r) => new Set(reihen.filter((q) => q !== r).map((q) => q.summe)).size === 1) : undefined;
  if (allein) return `${GROSS[reihen.length - 1] ?? reihen.length - 1} ${d.was ?? "Reihen"} sind gleich. Nur ${allein.name} stimmt nicht.`;
  return `Die ${d.was ?? "Reihen"} ergeben ${aufzaehlung(summen.map(zeig))}.`;
});

// ---------------------------------------------------------------------------
// Diebe am Korb

const kette = (v: Versuch, d: Record<string, unknown>) => korbKette(Number(d.start), nummern(d.plaetze).map((p) => karteAuf(v, p)));
/** Bestand nach so vielen Dieben (offen, wenn die Kette vorher stehen bleibt). Daten: start, plaetze, nach (fehlt = am Ende) */
knobelMessung("korb", (v, d) => { const m = kette(v, d).mengen; return m[(d.nach as number | undefined) ?? nummern(d.plaetze).length] ?? null; });
/** Grund, warum die Kette stehen bleibt („Die Hälfte von 17 geht nicht auf.“); sonst offen. Daten: start, plaetze */
knobelMessung("korbGrund", (v, d) => kette(v, d).grund);
const DER = ["ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten"];
/** Die Kette geht ganz auf und endet (wenn angegeben) bei rest. Daten: start, plaetze, rest? */
knobelRegel("korbKette", (v, d) => {
  const plaetze = nummern(d.plaetze), k = kette(v, d);
  if (k.grund) return { text: k.grund.startsWith("Von ") ? `Beim ${DER[k.dieb!] ?? "nächsten"} Dieb geht es nicht auf. ${k.grund.replace("Von " + k.mengen[k.mengen.length - 1], `Von ${k.mengen[k.mengen.length - 1]} Pflaumen`)}` : k.grund, stellen: [[plaetze[k.dieb!]]] };
  const ende = k.mengen[k.mengen.length - 1];
  return d.rest === undefined || ende === d.rest ? null : `Am Ende ${ende === 1 ? "ist eine Pflaume" : `sind ${ende} Pflaumen`} übrig, es sollen aber ${d.rest} sein.`;
});

