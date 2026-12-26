// Messungen und Regeln zu den erweiterten Feldern: Reihen, Schilder, Lampen, Grundstücke, Karte ohne Maßstab, Vierecke, Ansichten, versteckte
// Würfel. Meldungen sagen, was der Versuch ergibt und was verlangt ist, nie wie man dorthin kommt. {…} in eigenen Sätzen wie bei regeln.ts.
import { formatNumber } from "../check";
import { freieSeiten, versteckte, vonRechts, vonVorn } from "./gebaeude";
import { teile, umfang } from "./figuren";
import { lampenStand } from "./lampen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import { reihenAnteil, reihenAnzahl, reihenName, reihenSumme, reihenVon, schilderStand, type Reihe } from "./reihen";
import type { FaerbenBrett, FarbTon, OrtBild, PunkteBrett, RegelAngabe, Viereck, Zelle } from "./typen";
import { flaeche, hatGeradeSeite, VIERECKE, viereckName, vierecke } from "./vierecke";

const zahl = (n: number) => formatNumber(n);
const mit = (n: number, einheit?: unknown) => zahl(n) + (typeof einheit === "string" ? "\u202f" + einheit : "");
const und = (teile: readonly string[]) => (teile.length < 2 ? teile.join("") : `${teile.slice(0, -1).join(", ")} und ${teile.at(-1)}`);
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const FARBNAMEN: Readonly<Record<FarbTon, string>> = { blau: "Blau", orange: "Orange", rot: "Rot", gruen: "Grün" };
/** Name der Farbe 1 oder 2; 0 = der Grund, wenn das Brett einen hat */
export const farbName = (brett: FaerbenBrett, farbe: number): string => FARBNAMEN[(brett.palette ?? ["blau", "orange"])[farbe === 0 ? 1 : farbe - 1] ?? "blau"];

// ---------------------------------------------------------------------------
// Färben: Reihen

const faerben = (v: Versuch): { brett: FaerbenBrett; farben: readonly number[] } | null => (v.brett.art === "faerben" && v.stand.art === "faerben" ? { brett: v.brett, farben: v.stand.farben } : null);
const stellenVonReihe = (brett: FaerbenBrett, reihe: Reihe): number[][] => reihe.felder.map((i) => [i % brett.spalten, Math.floor(i / brett.spalten)]);
const einheitVon = (brett: FaerbenBrett, d: RegelAngabe) => d.einheit ?? brett.reihen?.einheit;
/** „wiegt“ bei Kilogramm, sonst „ergibt“ */
const tut = (einheit: unknown) => (einheit === "kg" || einheit === "g" ? "wiegt" : "ergibt");

/**
 * Jede Reihe hat ihr Ziel. Ziele stehen im Brett (reihen.zeilen, reihen.spalten). wert: "summe" (Standard) oder "anzahl".
 */
knobelRegel("reihenZiele", (v, d) => {
  const f = faerben(v);
  if (!f) return null;
  const ziele = [...(f.brett.reihen?.zeilen ?? []), ...(f.brett.reihen?.spalten ?? [])], einheit = einheitVon(f.brett, d);
  const falsch = reihenVon(f.brett).flatMap((reihe, i) => { const ist = d.wert === "anzahl" ? reihenAnzahl(f.farben, reihe) : reihenSumme(f.brett, f.farben, reihe); return ziele[i] === undefined || ist === ziele[i] ? [] : [{ reihe, ist, soll: ziele[i] }]; });
  if (!falsch.length) return null;
  const { reihe, ist, soll } = falsch[0], name = reihenName(reihe), verb = tut(einheit);
  return { text: falsch.length === 1 ? `${name} ${verb} ${mit(ist, einheit)}. Es sollen ${mit(soll, einheit)} sein.` : `${falsch.length} Reihen stimmen noch nicht. ${name} ${verb} ${mit(ist, einheit)} statt ${mit(soll, einheit)}.`, stellen: stellenVonReihe(f.brett, reihe) };
});

/** Alle Zeilen und Spalten ergeben dieselbe Summe, egal welche. */
knobelRegel("alleReihenGleich", (v, d) => {
  const f = faerben(v);
  if (!f) return null;
  const einheit = einheitVon(f.brett, d), verb = tut(einheit);
  const alle = reihenVon(f.brett).map((reihe) => ({ reihe, ist: reihenSumme(f.brett, f.farben, reihe) }));
  const anders = alle.find((q) => q.ist !== alle[0].ist);
  if (!anders) return null;
  return { text: `${reihenName(alle[0].reihe)} ${verb} ${mit(alle[0].ist, einheit)}, ${reihenName(anders.reihe)} ${verb} ${mit(anders.ist, einheit)}. Alle sollen gleich viel ${verb === "wiegt" ? "wiegen" : "ergeben"}.`, stellen: [...stellenVonReihe(f.brett, alle[0].reihe), ...stellenVonReihe(f.brett, anders.reihe)] };
});

/** In jeder Zeile und Spalte ergeben beide Farben gleich viel. */
knobelRegel("farbenGleich", (v, d) => {
  const f = faerben(v);
  if (!f) return null;
  const einheit = einheitVon(f.brett, d);
  for (const reihe of reihenVon(f.brett)) {
    const [a, b] = [1, 2].map((farbe) => reihenSumme(f.brett, f.farben, reihe, farbe));
    if (a !== b) return { text: `In ${reihenName(reihe)} ${tut(einheit)} ${farbName(f.brett, 1)} ${mit(a, einheit)} und ${farbName(f.brett, 2)} ${mit(b, einheit)}.`, stellen: stellenVonReihe(f.brett, reihe) };
  }
  return null;
});

/** Kein Kästchen ist mehr leer. Daten: was (Mehrzahl, Standard „Kästchen“), eins (Einzahl) */
knobelRegel("alleGefaerbt", (v, d) => {
  const n = v.gefaerbt(0).length, was = typeof d.was === "string" ? d.was : "Kästchen";
  return n === 0 ? null : n === 1 ? `Ein ${typeof d.eins === "string" ? d.eins : was} hat noch keine Farbe.` : `${n} ${was} haben noch keine Farbe.`;
});

/** Zahl der Schilder, die hängen */
knobelMessung("schilder", (v) => { const f = faerben(v); return f ? schilderStand(f.brett, f.farben).haengen : null; });
/** Anteil einer Reihe als Text. Daten: zeile oder spalte (ab 0) */
knobelMessung("anteil", (v, d) => { const f = faerben(v), r = f && reihenVon(f.brett).find((q) => (q.art === "zeile" ? d.zeile : d.spalte) === q.nr); return f && r ? reihenAnteil(f.farben, r) : null; });
/** Alle Schilder hängen (und damit trägt jede Reihe genau eines). */
knobelRegel("schilder", (v) => {
  const f = faerben(v);
  if (!f) return null;
  const s = schilderStand(f.brett, f.farben);
  if (s.haengen === s.alle) return null;
  if (s.haufen.length === 2) {
    const [z, sp] = s.haufen.map((h) => h.schilder.filter((q) => !q.haengt).length);
    const fehlen = (n: number) => (n === 1 ? "fehlt noch 1" : `fehlen noch ${n}`);
    if (!z) return `Alle Zeilenschilder hängen. Bei den Spalten ${fehlen(sp)}.`;
    if (!sp) return `Alle Spaltenschilder hängen. Bei den Zeilen ${fehlen(z)}.`;
  }
  return `${s.haengen} von ${s.alle} Schildern ${s.haengen === 1 ? "hängt" : "hängen"}.`;
});

// ---------------------------------------------------------------------------
// Färben: Lampen, Grundstücke, Umfang gegen vorher

/** Lampen, die leuchten bzw. so sind, wie sie sein sollen (ohne die hinter dem Vorhang) */
knobelMessung("lampenAn", (v) => { const f = faerben(v); return f ? lampenStand(f.brett, f.farben).leuchten : null; });
knobelMessung("lampenRichtig", (v) => { const f = faerben(v); return f ? lampenStand(f.brett, f.farben).richtig : null; });
/** Das Lampenbild stimmt. Daten: nennt = bis zu so vielen falschen Lampen nennen sie die Nummern (Standard 0), zusammen = Lampen, die nur gemeinsam falsch sein können */
knobelRegel("lampen", (v, d) => {
  const f = faerben(v);
  if (!f) return null;
  const s = lampenStand(f.brett, f.farben), falsch = s.sichtbar.filter((q) => q.an !== q.soll).map((q) => q.nr);
  if (!falsch.length) return null;
  const gruppe = Array.isArray(d.zusammen) ? (d.zusammen as number[]) : [];
  if (gruppe.length && gruppe.every((n) => falsch.includes(n))) return `Die Lampen ${und(gruppe.map(String))} sind alle zusammen falsch.`;
  if (falsch.length <= Number(d.nennt ?? 0)) return falsch.length === 1 ? `Nur Lampe ${falsch[0]} stimmt noch nicht.` : `Die Lampen ${und(falsch.map(String))} stimmen noch nicht.`;
  return `${s.richtig} von ${s.sichtbar.length} Lampen ${s.richtig === 1 ? "stimmt" : "stimmen"}.`;
});

/** Zwei Grundstücke: Farbe 1 gegen den Rest. Beide hängen zusammen. */
knobelRegel("beideZusammen", (v) => {
  const f = faerben(v);
  if (!f) return null;
  for (const farbe of [1, 0]) { const n = teile(v.gefaerbt(farbe)); if (n !== 1) return n === 0 ? `${farbName(f.brett, farbe)} hat noch kein Feld.` : `${farbName(f.brett, farbe)} liegt in ${n === 2 ? "zwei" : n} Teilen. Jedes Grundstück muss zusammenhängen.`; }
  return null;
});
/** Farbe 1 hat so viel mehr Umfang als der Rest. Daten: mehr (0 = gleich viel), einheit (Standard „m“) */
knobelRegel("zaunUnterschied", (v, d) => {
  const f = faerben(v);
  if (!f) return null;
  const [a, b] = [1, 0].map((farbe) => umfang(v.gefaerbt(farbe))), mehr = Number(d.mehr ?? 0), einheit = d.einheit ?? "m";
  if (a - b === mehr) return null;
  const [ich, du] = [farbName(f.brett, 1), farbName(f.brett, 0)];
  return `${ich} braucht ${mit(a, einheit)} Zaun, ${du} ${mit(b, einheit)}. ${mehr === 0 ? "Beide sollen gleich viel brauchen." : `${ich} soll ${mit(mehr, einheit)} mehr brauchen.`}`;
});
/** Der Umfang ist gegenüber der festen Figur um so viel kürzer. Daten: um, einheit (Standard „cm“) */
knobelRegel("umfangKuerzer", (v, d) => {
  const ist = umfang(v.gefaerbt()), start = Number(v.messe({ m: "umfang", start: true })), um = Number(d.um), einheit = d.einheit ?? "cm";
  return ist === start - um ? null : `Der Umfang ist jetzt ${mit(ist, einheit)}, am Anfang waren es ${mit(start, einheit)}. Er soll ${mit(um, einheit)} kürzer werden.`;
});

// ---------------------------------------------------------------------------
// Punkte: Karte ohne Maßstab

const VON: Readonly<Record<OrtBild, string>> = { turm: "vom Turm", eiche: "von der Eiche", brunnen: "vom Brunnen", muehle: "von der Mühle" };
export const ortVon = (ort: NonNullable<PunkteBrett["fest"]>[number]): string => ort.von ?? (ort.bild ? VON[ort.bild] : `von ${ort.name ?? "hier"}`);
/** Kästchen auf dem kürzesten Weg entlang der Linien */
export const weglaenge = (a: Zelle, b: Zelle): number => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

/** Orte, zu denen dieselbe Kästchenlänge passt: die größte solche Gruppe (Nummern) */
export function passendeOrte(kaestchen: readonly number[], meter: readonly number[]): number[] {
  const gruppen = kaestchen.map((k, i) => kaestchen.flatMap((q, j) => (meter[i] * q === meter[j] * k ? [j] : [])));
  return gruppen.reduce((beste, g) => (g.length > beste.length ? g : beste), [] as number[]);
}

/** Kästchen vom Ort zum Schatz. Daten: ort (Nummer in fest) */
knobelMessung("weg", (v, d) => { const ort = v.brett.art === "punkte" ? v.brett.fest?.[Number(d.ort)] : undefined; return ort && v.punkte[0] ? weglaenge(ort.bei, v.punkte[0]) : null; });
/** Länge eines Kästchens, wenn die Wege zusammenpassen, sonst null. Nützlich für den Satz nach dem Lösen. */
knobelMessung("kaestchenlaenge", (v) => {
  if (v.brett.art !== "punkte" || !v.brett.wege || !v.punkte[0]) return null;
  const k = (v.brett.fest ?? []).map((o) => weglaenge(o.bei, v.punkte[0])), g = passendeOrte(k, v.brett.wege.meter);
  return g.length > 1 ? v.brett.wege.meter[g[0]] / k[g[0]] : null;
});
/** Die Wege passen zu einer gemeinsamen Kästchenlänge. Daten: genau = so viele Orte passen zusammen (fehlt = alle) */
knobelRegel("massstab", (v, d) => {
  if (v.brett.art !== "punkte" || !v.brett.wege || !v.punkte[0]) return null;
  const orte = v.brett.fest ?? [], meter = v.brett.wege.meter, k = orte.map((o) => weglaenge(o.bei, v.punkte[0]));
  const passen = passendeOrte(k, meter), n = Number(d.genau ?? orte.length);
  if (passen.length === n) return null;
  if (orte.length === 2) return `${gross(ortVon(orte[0]))} ${k[0] === 1 ? "ist" : "sind"} es ${k[0]} Kästchen, ${ortVon(orte[1])} ${k[1]}. Das passt nicht zu ${mit(meter[0], "m")} und ${mit(meter[1], "m")}.`;
  if (passen.length > n) return `Hier passen alle ${passen.length} Hinweise zusammen. Es sollen genau ${n} sein.`;
  if (n === orte.length) {
    if (passen.length < 2) return "Jeder Weg bräuchte hier eine andere Kästchenlänge.";
    const fehlt = orte.filter((_, i) => !passen.includes(i)).map(ortVon);
    return `Die Wege ${und(passen.map((i) => ortVon(orte[i])))} passen zusammen, ${fehlt.length === 1 ? "der" : "die"} ${und(fehlt)} nicht.`;
  }
  return passen.length < 2 ? "Hier passt kein Hinweis zu einem anderen." : `Hier passen erst ${passen.length === 2 ? "zwei" : passen.length} Hinweise zusammen. Es müssen ${n === 3 ? "drei" : n} sein.`;
});

// ---------------------------------------------------------------------------
// Punkte: Vierecke

const allePunkte = (v: Versuch): Zelle[] => [...(v.brett.art === "punkte" ? (v.brett.fest ?? []).map((p) => p.bei) : []), ...v.punkte];
const wieGewuenscht = (v: Versuch, d: RegelAngabe): Viereck[] => (Array.isArray(d.sucht) ? (d.sucht as Viereck[]) : v.brett.art === "punkte" ? v.brett.vierecke?.sucht ?? [] : []);

/** Zahl der besonderen Vierecke in allen Punkten. Daten: name (nur diese Form) */
knobelMessung("vierecke", (v, d) => vierecke(allePunkte(v), d.name ? [d.name as Viereck] : undefined).length);
/** Fläche des Vielecks aus allen Punkten in Kästchen, halbe als ½; erst ab ecken Punkten (Standard 4) */
knobelMessung("flaeche", (v, d) => { const p = allePunkte(v); if (p.length < Number(d.ecken ?? 4)) return null; const f = flaeche(p); return Number.isInteger(f) ? f : `${f < 1 ? "" : zahl(Math.floor(f))}½`; });
/** Name der Form aus vier Punkten: Quadrat, Rechteck, … oder „anderes Viereck“; vorher „2 von 4 Ecken“ */
knobelMessung("form", (v) => { const p = allePunkte(v); if (p.length !== 4) return `${p.length} von 4 Ecken`; const name = viereckName(p); return name ? VIERECKE[name].name : "anderes Viereck"; });

/** Unter allen Punkten ist kein Viereck dieser Art. Daten: name (Standard „quadrat“) */
knobelRegel("keinViereck", (v, d) => {
  const name = (d.name as Viereck | undefined) ?? "quadrat", alle = vierecke(allePunkte(v), [name]), da = alle[0];
  if (!da) return null;
  const { ein } = VIERECKE[name], schief = name === "quadrat" && !hatGeradeSeite(da.ecken);
  // mehrere: Zahl nennen, eins einzeichnen
  if (alle.length > 1) return { text: `Darin stecken noch ${zahl(alle.length)} ${name === "quadrat" ? "Quadrate" : "solche Vierecke"}. Eins davon ist eingezeichnet.`, stellen: da.ecken };
  return { text: `Diese vier Punkte bilden ${schief ? "ein schiefes Quadrat" : ein}.`, stellen: da.ecken };
});
/** Jede gesuchte Form steckt mindestens einmal in den Punkten. Daten: sucht (fehlt = die im Brett) */
knobelRegel("vierecke", (v, d) => {
  const sucht = wieGewuenscht(v, d), da = new Set(vierecke(allePunkte(v)).map((q) => q.name));
  const fehlt = sucht.filter((name) => !da.has(name)), hat = sucht.filter((name) => da.has(name));
  if (!fehlt.length) return null;
  const zusatz = fehlt.includes("rechteck") && da.has("quadrat") ? " Ein Quadrat zählt hier nicht als Rechteck." : "";
  if (!hat.length) return `Noch steckt ${sucht.length === 2 ? "keins der beiden Vierecke" : "keins der gesuchten Vierecke"} darin.${zusatz}`;
  // kurz halten: höchstens zwei Zeilen neben dem Brett
  if (fehlt.length > 2) return `${hat.length} von ${sucht.length} Vierecken gefunden. Es fehlen noch ${zahl(fehlt.length)}.`;
  return `${sucht.length > 2 ? `${hat.length} von ${sucht.length} Vierecken gefunden.` : `${gross(VIERECKE[hat[0]].ein)} steckt darin.`} Es ${fehlt.length === 1 ? "fehlt" : "fehlen"} noch ${und(fehlt.map((name) => VIERECKE[name].ein))}.${zusatz && fehlt.length === 1 ? " Ein Quadrat zählt nicht dafür." : ""}`;
});
/** Eine Platte aus vier Ecken. Daten: form ("quadrat" oder "rechteck"), flaeche, ohneGitter: true = keine Seite liegt auf einer Gitterlinie */
knobelRegel("platte", (v, d) => {
  const p = allePunkte(v), form = d.form as "quadrat" | "rechteck", gesucht = Number(d.flaeche);
  if (p.length < 4) return `Es fehlen noch Ecken. Du hast ${p.length} von 4.`;
  if (p.length > 4) return `Es sind ${p.length} Punkte. Eine Platte hat vier Ecken.`;
  const ist = viereckName(p), f = flaeche(p);
  if (ist !== form) {
    if (form === "quadrat") return ist === "raute" ? "Alle Seiten sind gleich lang. Die Ecken sind aber nicht rechtwinklig." : ist === "rechteck" ? "Das ist ein Rechteck, aber kein Quadrat." : "Das ist noch kein Quadrat.";
    return ist === "quadrat" ? "Das ist ein Quadrat. Gesucht ist ein Rechteck mit zwei verschieden langen Seiten." : ist === "parallelogramm" ? "Gegenüberliegende Seiten sind gleich lang. Die Ecken sind aber nicht rechtwinklig." : "Das ist noch kein Rechteck.";
  }
  if (f !== gesucht) return `Ein ${VIERECKE[form].name}, aber mit ${f === 1 ? "einem" : zahl(f)} Kästchen. Gesucht sind ${zahl(gesucht)}.`;
  return d.ohneGitter && hatGeradeSeite(p) ? "Größe und Form stimmen. Aber eine Seite liegt auf einer Gitterlinie." : null;
});

// ---------------------------------------------------------------------------
// Bauen: Ansichten, versteckte Würfel

const bauplan = (v: Versuch) => (v.brett.art === "bauen" ? { hoehen: v.hoehen, spalten: v.brett.spalten, zeilen: v.brett.zeilen, brett: v.brett } : null);

/** Von vorn und von rechts sieht das Gebäude aus wie verlangt (Höhen im Brett: ansichten). */
knobelRegel("ansichten", (v) => {
  const b = bauplan(v), soll = b?.brett.ansichten;
  if (!b || !soll) return null;
  const vorn = vonVorn(b.hoehen, b.spalten), rechts = vonRechts(b.hoehen, b.spalten);
  const x = vorn.findIndex((h, i) => h !== soll.vorn[i]);
  if (x >= 0) return { text: `Von vorn ist die ${x + 1}. Spalte ${vorn[x]} hoch. Sie soll ${soll.vorn[x]} hoch sein.`, stellen: Array.from({ length: b.zeilen }, (_, y) => [x, y]) };
  const y = rechts.findIndex((h, i) => h !== soll.rechts[i]);
  if (y >= 0) return { text: `Von rechts ist die ${y + 1}. Reihe von hinten ${rechts[y]} hoch. Sie soll ${soll.rechts[y]} hoch sein.`, stellen: Array.from({ length: b.spalten }, (_, q) => [q, y]) };
  return null;
});

/** Würfel ohne freie Seite (auch unten kommt Farbe hin) */
knobelMessung("versteckt", (v) => { const b = bauplan(v); return b ? versteckte(b.hoehen, b.spalten).length : null; });
/** Genau so viele Würfel sind rundum verdeckt. Daten: anzahl */
knobelRegel("versteckt", (v, d) => {
  const b = bauplan(v);
  if (!b) return null;
  const n = versteckte(b.hoehen, b.spalten).length, soll = Number(d.anzahl);
  if (n === soll) return null;
  if (n === 0) {
    // ganz unten kommt immer Farbe hin: diese Würfel nur, wenn es keine anderen gibt
    const alle = freieSeiten(b.hoehen, b.spalten), oben = alle.filter((q) => q.wuerfel[2] > 0);
    const beste = (oben.length ? oben : alle).reduce((a, q) => (q.frei < a.frei ? q : a));
    return { text: `Jeder Würfel bekommt Farbe. Der hervorgehobene hat noch ${beste.frei === 1 ? "eine freie Seite" : `${beste.frei} freie Seiten`}.`, stellen: [beste.wuerfel] };
  }
  return `${n === 1 ? "Ein Würfel ist" : `${n} Würfel sind`} ohne Farbe. ${soll === 1 ? "Gesucht ist genau einer" : `Gesucht sind ${soll}`}.`;
});
