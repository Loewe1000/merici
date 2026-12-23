// Physik Jahrgang 8, neue Übungen: Größen, Vorsätze, Skalen, proportionale Zusammenhänge und Ortsfaktor
// (Katalog in ../catalog-physik8.ts).
import type { BlockDef, Content, Inline, Level, Rng, SkalaGeraet, Step } from "../types";
import { ordnen, tabelle, uMath, wahl, zahlGap, zuordnen, type Falsch } from "../physik/formatkit";
import {
  aufgabe, between, block, deutsch, groesseFeld, pick, rund, sample, schritt, shuffled, zg, type Gen,
} from "./phy8-kit";

const F = (text: string, grund: string): Falsch => ({ text, grund });
const txt = (...parts: Inline[]): Content => ({ t: "text", parts });
const sauber = (n: number) => Number(n.toPrecision(10));
const TEX = (n: number, stellen = 6) => deutsch(n, stellen).replace(",", "{,}").replace(/[   ]/g, "\\,");

/** Größenfeld, das genau die verlangte Einheit erwartet (beim Umrechnen ist die Einheit das Lernziel) */
function feldExakt(answer: number, unit: string, units: string[], label: string, fehler: { wert: number; frage: string }[] = []): Content {
  const liste = fehler.filter((f) => Math.abs(f.wert - answer) > 1e-9 * Math.max(1, Math.abs(answer))).map((f) => ({ value: sauber(f.wert), message: f.frage }));
  return { t: "groesse", draw: { gap: "groesse", answer: sauber(answer), unit, unitMode: "exact", units, label, relTolerance: 0.001, ...(liste.length ? { fehler: liste } : {}) } };
}

// ---------------------------------------------------------------------------
// Vorsätze und Zehnerpotenzen

interface Vorsatz { zeichen: string; name: string; exp: number }
const VORSAETZE: Vorsatz[] = [
  { zeichen: "n", name: "Nano", exp: -9 }, { zeichen: "µ", name: "Mikro", exp: -6 }, { zeichen: "m", name: "Milli", exp: -3 },
  { zeichen: "c", name: "Zenti", exp: -2 }, { zeichen: "k", name: "Kilo", exp: 3 }, { zeichen: "M", name: "Mega", exp: 6 }, { zeichen: "G", name: "Giga", exp: 9 },
];
const HOCH = (e: number) => `$10^{${e}}$`;
const zeichenTex = (z: string) => (z === "µ" ? "\\mu" : z);

/** Faktor als Text ohne Exponentenform: 1000, 0,001 */
const faktorText = (e: number) => (e >= 0 ? deutsch(10 ** e, 12) : `0,${"0".repeat(-e - 1)}1`);

/** Stufe 1: Satz „1 kA sind … A“ */
const FAKTOR_SAETZE: { vorsatz: string; einheit: string }[] = [
  { vorsatz: "k", einheit: "m" }, { vorsatz: "k", einheit: "g" }, { vorsatz: "k", einheit: "W" }, { vorsatz: "M", einheit: "W" },
  { vorsatz: "M", einheit: "Hz" }, { vorsatz: "m", einheit: "A" }, { vorsatz: "m", einheit: "g" }, { vorsatz: "m", einheit: "m" },
  { vorsatz: "c", einheit: "m" }, { vorsatz: "µ", einheit: "A" }, { vorsatz: "k", einheit: "J" }, { vorsatz: "M", einheit: "J" },
];

/** Stufe 2: Werte mit Vorsatz, erst in die Grundeinheit, dann in den Vorsatz. ding und nach bilden zusammen den Satz. */
interface Szene { wert: number; v: string; einheit: string; ding: string; nach: string }
const HIN: Szene[] = [
  { wert: 3, v: "m", einheit: "A", ding: "Durch eine Leuchtdiode fließen", nach: "" },
  { wert: 250, v: "m", einheit: "A", ding: "Durch eine Taschenlampe fließen", nach: "" },
  { wert: 4.5, v: "k", einheit: "m", ding: "Ein Schulweg ist", nach: "lang" },
  { wert: 2.5, v: "k", einheit: "W", ding: "Ein Wasserkocher nimmt", nach: "auf" },
  { wert: 500, v: "m", einheit: "g", ding: "Eine Tablette enthält", nach: "Wirkstoff" },
  { wert: 1.2, v: "M", einheit: "W", ding: "Ein Windrad liefert", nach: "" },
  { wert: 30, v: "c", einheit: "m", ding: "Ein Heft ist", nach: "hoch" },
  { wert: 80, v: "µ", einheit: "A", ding: "Durch einen Sensor fließen", nach: "" },
];
const ZURUECK: Szene[] = [
  { wert: 4500, v: "k", einheit: "m", ding: "Eine Laufstrecke ist", nach: "lang" },
  { wert: 0.02, v: "m", einheit: "A", ding: "Durch eine Leuchtdiode fließen", nach: "" },
  { wert: 3500000, v: "M", einheit: "W", ding: "Ein kleines Wasserkraftwerk liefert", nach: "" },
  { wert: 0.75, v: "m", einheit: "A", ding: "Durch ein Messgerät fließen", nach: "" },
  { wert: 12000, v: "k", einheit: "W", ding: "Ein Motor liefert", nach: "" },
  { wert: 0.025, v: "m", einheit: "g", ding: "Ein Reiskorn wiegt", nach: "" },
  { wert: 0.15, v: "c", einheit: "m", ding: "Ein Stift ist", nach: "lang" },
  { wert: 0.000006, v: "µ", einheit: "A", ding: "Durch eine Uhr fließen", nach: "" },
];
const satz = (ding: string, groesse: string, nach: string) => `${ding} ${groesse}${nach ? ` ${nach}` : ""}.`;
const UNITS_ZU: Record<string, string[]> = { A: ["A", "mA", "µA", "kA"], m: ["m", "km", "cm", "mm"], W: ["W", "kW", "MW", "GW"], g: ["g", "mg", "kg", "µg"] };
const vorsatzVon = (z: string) => VORSAETZE.find((v) => v.zeichen === z)!;

/** Stufe 3: Zahl lesen und Zehnerpotenz schreiben */
const LESEN: { m: number; e: number; einheit: string; ding: string; nach: string }[] = [
  { m: 2.5, e: 3, einheit: "m", ding: "Ein Wanderweg ist", nach: "lang" },
  { m: 4.8, e: 4, einheit: "m", ding: "Eine Busfahrt ist", nach: "lang" },
  { m: 1.5, e: 6, einheit: "W", ding: "Ein Windrad liefert", nach: "" },
  { m: 7.2, e: -3, einheit: "A", ding: "Durch eine Leuchtdiode fließen", nach: "" },
  { m: 3, e: -6, einheit: "m", ding: "Eine Bakterie ist", nach: "lang" },
  { m: 6.4, e: 3, einheit: "J", ding: "Um eine Kiste auf ein Gerüst zu heben, braucht man", nach: "" },
  { m: 9, e: -4, einheit: "A", ding: "Durch einen Sensor fließen", nach: "" },
  { m: 5.5, e: 5, einheit: "W", ding: "Eine Lokomotive leistet", nach: "" },
];
const SCHREIBEN: { wert: number; einheit: string; ding: string; nach: string }[] = [
  { wert: 45000, einheit: "m", ding: "Eine Radtour ist", nach: "lang" },
  { wert: 0.00045, einheit: "A", ding: "Durch einen Sensor fließen", nach: "" },
  { wert: 3200000, einheit: "W", ding: "Eine Turbine leistet", nach: "" },
  { wert: 0.000075, einheit: "m", ding: "Ein Haar ist", nach: "dick" },
  { wert: 0.0068, einheit: "A", ding: "Durch eine Leuchtdiode fließen", nach: "" },
  { wert: 250000, einheit: "J", ding: "Ein Snack liefert", nach: "" },
  { wert: 0.091, einheit: "m", ding: "Ein Schlüssel ist", nach: "lang" },
  { wert: 7600, einheit: "W", ding: "Ein Elektroherd nimmt", nach: "auf" },
];
const VERGLEICH: { wert: number; einheit: string; si: number }[] = [
  { wert: 4, einheit: "mm", si: 0.004 }, { wert: 3, einheit: "cm", si: 0.03 }, { wert: 0.2, einheit: "m", si: 0.2 }, { wert: 50, einheit: "µm", si: 0.00005 },
  { wert: 1.5, einheit: "km", si: 1500 }, { wert: 800, einheit: "m", si: 800 }, { wert: 7, einheit: "m", si: 7 }, { wert: 600, einheit: "mm", si: 0.6 },
  { wert: 900, einheit: "µm", si: 0.0009 }, { wert: 45, einheit: "cm", si: 0.45 }, { wert: 0.9, einheit: "km", si: 900 }, { wert: 12, einheit: "mm", si: 0.012 },
  { wert: 5000, einheit: "µm", si: 0.005 }, { wert: 2500, einheit: "mm", si: 2.5 }, { wert: 350, einheit: "cm", si: 3.5 }, { wert: 0.05, einheit: "km", si: 50 },
];
const RANG: Record<string, number> = { µm: 0, mm: 1, cm: 2, m: 3, km: 4 };

function groesseVorsatz(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const vier = sample(rng, VORSAETZE, 4);
    const paare = vier.map((v) => ({
      links: `${v.name} ($\\mathsf{${zeichenTex(v.zeichen)}}$)`, rechts: HOCH(v.exp),
      grund: (gewaehlt: string) => `${v.name} steht nicht für ${gewaehlt}. Ist ${v.name} ein Vielfaches oder ein Teil der Grundeinheit?`,
    }));
    const s = pick(rng, FAKTOR_SAETZE);
    const v = vorsatzVon(s.vorsatz);
    const antwort = 10 ** v.exp;
    const groesser = v.exp > 0;
    return {
      steps: [
        schritt("Ordne jedem Vorsatz die Zehnerpotenz zu.", [zuordnen(rng, paare)],
          "Welche Vorsätze machen die Einheit größer und welche kleiner? Kleinere Teile haben eine negative Hochzahl.",
          vier.map((w) => `${w.name}: ${HOCH(w.exp)}`).join("\n")),
        schritt("Wie viel ist das in der Grundeinheit?",
          [txt("1 ", uMath(`${v.zeichen}${s.einheit}`), " = ", zahlGap(sauber(antwort), { decimal: true, fehler: [
            { wert: sauber(10 ** -v.exp), frage: groesser ? `Wird die Einheit durch ${v.name} größer oder kleiner?` : `${v.name} ist ein Teil der Grundeinheit. Muss die Zahl dann größer oder kleiner als 1 sein?` },
          ] }), " ", uMath(s.einheit))],
          `Der Vorsatz ${v.name} steht für einen Faktor. Welche Zehnerpotenz gehört zu ${v.name}?`,
          `1 ${uMath(`${v.zeichen}${s.einheit}`)} = ${HOCH(v.exp)} ${uMath(s.einheit)} = ${faktorText(v.exp)} ${uMath(s.einheit)}`),
      ],
      context: `groesse-vorsatz 1 ${vier.map((w) => w.zeichen).join("")} ${s.vorsatz}${s.einheit}`,
    };
  }
  if (level === 2) {
    const a = pick(rng, HIN);
    // andere Grundeinheit, sonst steht die Antwort des zweiten Schritts womöglich schon im ersten
    const b = pick(rng, ZURUECK.filter((z) => z.einheit !== a.einheit));
    const va = vorsatzVon(a.v), vb = vorsatzVon(b.v);
    const aWert = sauber(a.wert * 10 ** va.exp);
    const bWert = sauber(b.wert / 10 ** vb.exp);
    const aE = uMath(a.einheit), aV = uMath(`${a.v}${a.einheit}`), bE = uMath(b.einheit), bV = uMath(`${b.v}${b.einheit}`);
    const schrittHin = schritt(`${satz(a.ding, zg(a.wert, `${a.v}${a.einheit}`), a.nach)} Gib den Wert in ${aE} an.`,
      [feldExakt(aWert, a.einheit, UNITS_ZU[a.einheit]!, "Wert =", [
        { wert: a.wert * 10 ** -va.exp, frage: `Du hast den Faktor falsch herum benutzt. Ist 1 ${aV} mehr oder weniger als 1 ${aE}?` },
        { wert: a.wert, frage: "Die Zahl kann nicht gleich bleiben, wenn die Einheit sich ändert." },
      ])],
      `Was bedeutet der Vorsatz ${va.name}? ${va.exp > 0 ? `Wie viele ${aE} sind 1 ${aV}?` : `Wie viele ${aV} sind 1 ${aE}?`} Musst du malnehmen oder teilen?`,
      `1 ${aV} = ${faktorText(va.exp)} ${aE}, also sind ${deutsch(a.wert)} ${aV} = ${deutsch(aWert, 8)} ${aE}.`);
    const schrittZurueck = schritt(`${satz(b.ding, zg(b.wert, b.einheit, undefined, 8), b.nach)} Gib den Wert in ${bV} an.`,
      [feldExakt(bWert, `${b.v}${b.einheit}`, UNITS_ZU[b.einheit]!.includes(`${b.v}${b.einheit}`) ? UNITS_ZU[b.einheit]! : [`${b.v}${b.einheit}`, ...UNITS_ZU[b.einheit]!], "Wert =", [
        { wert: b.wert * 10 ** vb.exp, frage: `Du hast den Faktor falsch herum benutzt. Ist die Einheit ${bV} größer oder kleiner als ${bE}?` },
        { wert: b.wert, frage: "Die Zahl kann nicht gleich bleiben, wenn die Einheit sich ändert." },
      ])],
      `${vb.exp > 0 ? `Wie viele ${bE} sind 1 ${bV}?` : `Wie viele ${bV} sind 1 ${bE}?`} Musst du malnehmen oder teilen?`,
      `1 ${bV} = ${faktorText(vb.exp)} ${bE}, also sind ${deutsch(b.wert, 8)} ${bE} = ${deutsch(bWert, 8)} ${bV}.`);
    return aufgabe(null, [schrittHin, schrittZurueck], `groesse-vorsatz 2 ${a.wert}${a.v}${a.einheit} ${b.wert}${b.einheit}`);
  }
  // Stufe 3: lesen, schreiben, vergleichen
  const l = pick(rng, LESEN), s = pick(rng, SCHREIBEN);
  const lWert = sauber(l.m * 10 ** l.e);
  const e = Math.floor(Math.log10(s.wert) + 1e-9);
  const mant = sauber(s.wert / 10 ** e);
  // mindestens ein Paar, bei dem die Reihenfolge der Einheiten täuscht (etwa 600 mm und 0,2 m)
  let vier: typeof VERGLEICH = [];
  do {
    vier = [];
    for (const v of shuffled(rng, VERGLEICH)) if (vier.length < 4 && vier.every((w) => Math.abs(Math.log10(w.si / v.si)) > 0.1)) vier.push(v);
  } while (!vier.some((x) => vier.some((y) => RANG[x.einheit]! < RANG[y.einheit]! && x.si > y.si)));
  const geordnet = [...vier].sort((x, y) => x.si - y.si);
  return aufgabe(null, [
    schritt(`${satz(l.ding, `$${TEX(l.m)} \\cdot 10^{${l.e}}\\,\\mathsf{${l.einheit}}$`, l.nach)} Schreibe die Zahl ohne Zehnerpotenz.`,
      [txt("Zahl: ", zahlGap(lWert, { decimal: true, fehler: [
        { wert: sauber(l.m * 10 ** -l.e), frage: "In welche Richtung verschiebt sich das Komma bei dieser Hochzahl?" },
        { wert: sauber(l.m * 10 ** (l.e - Math.sign(l.e))), frage: "Die Richtung stimmt. Zähle noch einmal, um wie viele Stellen das Komma wandert." },
      ] }), " ", uMath(l.einheit))],
      "Die Hochzahl sagt, um wie viele Stellen sich das Komma verschiebt. Wird die Zahl bei diesem Vorzeichen größer oder kleiner?",
      `Das Komma wandert um ${Math.abs(l.e)} Stellen nach ${l.e > 0 ? "rechts" : "links"}.\n${l.e > 0 ? deutsch(lWert, 10) : deutsch(lWert, 3)} ${uMath(l.einheit)}`),
    schritt(`${satz(s.ding, zg(s.wert, s.einheit), s.nach)} Schreibe den Wert mit einer Zehnerpotenz. Die Zahl davor liegt zwischen 1 und 10.`,
      [txt(zahlGap(mant, { decimal: true, fehler: [
        { wert: sauber(mant * 10), frage: "Die Zahl vor der Zehnerpotenz soll kleiner als 10 sein." },
        { wert: sauber(mant / 10), frage: "Die Zahl vor der Zehnerpotenz soll mindestens 1 sein." },
      ] }), " · ", { pow: { base: 10, exp: zahlGap(e, { signed: true, fehler: [
        { wert: -e, frage: "Ist die ursprüngliche Zahl größer oder kleiner als 1? Was folgt für das Vorzeichen der Hochzahl?" },
      ] }) } }, " ", uMath(s.einheit))],
      "Setze das Komma so, dass genau eine Ziffer ungleich null davor steht. Wie weit ist es gewandert?",
      `${deutsch(s.wert, 4)} ${uMath(s.einheit)} = $${TEX(mant)} \\cdot 10^{${e}}$ ${uMath(s.einheit)}`),
    schritt("Ordne die Längen von der kleinsten zur größten.",
      [ordnen(rng, geordnet.map((v) => zg(v.wert, v.einheit)), "von klein nach groß")],
      "Rechne alle Längen in dieselbe Einheit um, zum Beispiel in Meter. Dann vergleichst du nur noch Zahlen.",
      `${geordnet.map((v) => v.einheit === "m" ? zg(v.wert, "m") : `${zg(v.wert, v.einheit)} = ${zg(v.si, "m", undefined, 6)}`).join("\n")}\nVon klein nach groß:\n${geordnet.map((v) => zg(v.wert, v.einheit)).join(" < ")}`),
  ], `groesse-vorsatz 3 ${l.m}e${l.e} ${s.wert} ${geordnet.map((v) => v.wert + v.einheit).join()}`);
}

// ---------------------------------------------------------------------------
// Skala ablesen
// Stufe 3: Die Skalen sind kurz, damit ein Teil groß genug gezeichnet wird. Beim Kraftmesser verdeckt die breite Marke
// bei anderen Lagen den Nachbarstrich, deshalb steht sie dort immer in der Mitte.

interface Geraet {
  art: "thermometer" | "messzylinder" | "kraftmesser" | "lineal";
  /** Satz zur Lage */
  lage: string;
  symbol: string;
  einheit: string;
  units: string[];
  min: number;
  max: number;
  teil: number;
  zahlenJe: number;
}

const GERAETE_1: Geraet[] = [
  { art: "thermometer", lage: "Ein Thermometer hängt draußen.", symbol: "\\vartheta", einheit: "°C", units: ["°C", "K", "J"], min: 0, max: 40, teil: 1, zahlenJe: 10 },
  { art: "messzylinder", lage: "In einem Messzylinder steht Wasser.", symbol: "V", einheit: "ml", units: ["ml", "cm³", "l", "g"], min: 0, max: 50, teil: 1, zahlenJe: 10 },
  { art: "kraftmesser", lage: "An einem Kraftmesser hängt ein Schlüsselbund.", symbol: "F", einheit: "N", units: ["N", "kg", "g", "m"], min: 0, max: 3, teil: 0.1, zahlenJe: 10 },
  { art: "lineal", lage: "Ein Holzklötzchen liegt am Anfang eines Lineals.", symbol: "l", einheit: "cm", units: ["cm", "mm", "m", "s"], min: 0, max: 12, teil: 0.1, zahlenJe: 10 },
];
const GERAETE_2: Geraet[] = [
  { art: "messzylinder", lage: "In einem Messzylinder steht Wasser.", symbol: "V", einheit: "ml", units: ["ml", "cm³", "l", "g"], min: 0, max: 100, teil: 2, zahlenJe: 5 },
  { art: "messzylinder", lage: "In einem großen Messzylinder steht Saft.", symbol: "V", einheit: "ml", units: ["ml", "cm³", "l", "g"], min: 0, max: 100, teil: 5, zahlenJe: 2 },
  { art: "kraftmesser", lage: "An einem Kraftmesser hängt ein Beutel Murmeln.", symbol: "F", einheit: "N", units: ["N", "kg", "g", "m"], min: 0, max: 5, teil: 0.2, zahlenJe: 5 },
  { art: "kraftmesser", lage: "An einem Kraftmesser hängt ein Federmäppchen.", symbol: "F", einheit: "N", units: ["N", "kg", "g", "m"], min: 0, max: 10, teil: 0.5, zahlenJe: 2 },
  { art: "thermometer", lage: "Ein Thermometer hängt draußen.", symbol: "\\vartheta", einheit: "°C", units: ["°C", "K", "J"], min: -10, max: 40, teil: 2, zahlenJe: 5 },
];
const GERAETE_3: Geraet[] = [
  { art: "thermometer", lage: "Ein Thermometer steckt in einem Becher mit heißem Tee.", symbol: "\\vartheta", einheit: "°C", units: ["°C", "K", "J"], min: 50, max: 60, teil: 1, zahlenJe: 5 },
  { art: "messzylinder", lage: "In einem Messzylinder steht Wasser.", symbol: "V", einheit: "ml", units: ["ml", "cm³", "l", "g"], min: 0, max: 10, teil: 1, zahlenJe: 5 },
  { art: "messzylinder", lage: "In einem Messzylinder steht Saft.", symbol: "V", einheit: "ml", units: ["ml", "cm³", "l", "g"], min: 0, max: 50, teil: 5, zahlenJe: 2 },
  { art: "kraftmesser", lage: "An einem Kraftmesser hängt ein Schlüsselbund.", symbol: "F", einheit: "N", units: ["N", "kg", "g", "m"], min: 0, max: 1, teil: 0.1, zahlenJe: 5 },
];

const geraetKnoten = (g: Geraet, wert: number): Content => {
  const geraet: SkalaGeraet = g.art === "lineal"
    ? { art: "lineal", max: g.max, von: 0, bis: wert }
    : g.art === "thermometer"
      ? { art: "thermometer", einheit: g.einheit, min: g.min, max: g.max, teil: g.teil, zahlenJe: g.zahlenJe, wert }
      : { art: g.art, einheit: g.einheit, max: g.max, teil: g.teil, zahlenJe: g.zahlenJe, wert };
  return { t: "skala", geraet };
};

/** Strichnummer k (ab min), nicht auf einem beschrifteten Strich */
function strichNummer(g: Geraet, rng: Rng): number {
  const n = Math.round((g.max - g.min) / g.teil);
  const alle: number[] = [];
  for (let k = 3; k <= n - 3; k++) if (k % g.zahlenJe !== 0 && (g.art !== "lineal" || k >= 20)) alle.push(k);
  return pick(rng, alle);
}

const ableseHinweis: Record<Geraet["art"], string> = {
  thermometer: "Lies am oberen Ende der roten Flüssigkeit ab.",
  messzylinder: "Lies an der tiefsten Stelle der gebogenen Flüssigkeitsoberfläche ab.",
  kraftmesser: "Lies an der roten Marke ab. Die Skala läuft von oben nach unten.",
  lineal: "Lies am rechten Ende des Klötzchens ab.",
};

const GROESSE_NAME: Record<Geraet["art"], string> = { thermometer: "die Temperatur", messzylinder: "das Volumen", kraftmesser: "die Kraft", lineal: "die Länge" };

/** Letzter beschrifteter Strich unter Strich k und Anzahl der Teile bis dorthin */
const zaehlen = (g: Geraet, k: number) => ({ unten: sauber(g.min + Math.floor(k / g.zahlenJe) * g.zahlenJe * g.teil), r: k % g.zahlenJe });

function wertFeld(g: Geraet, wert: number, tol: number, k: number): Content {
  const { unten, r } = zaehlen(g, k);
  const passt = (w: number) => Math.abs(w - wert) > tol * 1.5;
  const einzeln = sauber(unten + r);
  const davor = sauber(unten - g.zahlenJe * g.teil + r * g.teil);
  const danach = sauber(unten + g.zahlenJe * g.teil + r * g.teil);
  const fehler = [
    ...(passt(einzeln) ? [{ wert: einzeln, frage: "Jeder kleine Strich steht hier nicht für 1. Wie viel ist ein kleiner Strich wert?", tag: "Strich als 1 gezählt" }] : []),
    ...[sauber(wert - g.teil), sauber(wert + g.teil)].filter((w) => passt(w) && w !== einzeln).map((w) => ({ wert: w, frage: "Du liegst um einen Strich daneben. Zähle die Teile noch einmal.", tag: "um einen Strich daneben" })),
    ...[davor, danach].filter((w) => passt(w) && w !== einzeln && w >= g.min).map((w) => ({ wert: w, frage: "Die Teile stimmen. Von welcher Zahl an hast du gezählt?", tag: "falsche Zahl" })),
  ];
  return groesseFeld(wert, g.einheit, `$${g.symbol} =$`, { abs: sauber(tol), units: g.units, fehler: fehler.filter((f, i) => fehler.findIndex((x) => x.wert === f.wert) === i) });
}

const skalenteilSchritt = (g: Geraet): Step => schritt(
  "Wie viel ist ein kleiner Skalenteil wert, also der Abstand zwischen zwei Strichen?",
  [groesseFeld(g.teil, g.einheit, "$1\\,\\mathrm{Teil} =$", { rel: 0.011, units: g.units, fehler: [
    { wert: sauber(g.teil * g.zahlenJe), frage: "Das ist der Abstand zwischen zwei Zahlen. Wie viele kleine Teile liegen dazwischen?" },
    { wert: 1, frage: "Zähle, in wie viele Teile der Abstand zwischen zwei Zahlen geteilt ist." },
  ] })],
  "Suche zwei benachbarte Zahlen. Teile ihren Unterschied durch die Anzahl der Teile dazwischen.",
  `Zwischen zwei Zahlen liegen ${g.zahlenJe} Teile und ${deutsch(sauber(g.teil * g.zahlenJe))} ${g.einheit}.\n$${TEX(sauber(g.teil * g.zahlenJe))} : ${g.zahlenJe} = ${TEX(g.teil)}$`,
);

const ablesenSchritt = (g: Geraet, k: number, wert: number, tol: number, extraHinweis: string, frage: string): Step => {
  const { unten, r } = zaehlen(g, k);
  return schritt(
    frage, [wertFeld(g, wert, tol, k)], extraHinweis,
    `${ableseHinweis[g.art]}\nVom Strich mit der Zahl ${deutsch(unten)} ${r === 1 ? "ist es 1 Teil" : `sind es ${r} Teile`}.\n$${TEX(unten)} + ${r} \\cdot ${TEX(g.teil)} = ${TEX(wert)}$\nAbgelesen werden ${deutsch(wert)} ${g.einheit}.`,
  );
};

interface Lesefehler { frage: string; richtig: string; falsch: Falsch[]; tipp: string; erklaerung: string; nur?: Geraet["art"] }
const LESEFEHLER: Lesefehler[] = [
  { nur: "messzylinder", frage: "Lina schaut schräg von oben auf den Messzylinder. Was passiert mit ihrem Ablesewert?", richtig: "Er wird zu groß.",
    falsch: [F("Er wird zu klein.", "Ziehe in Gedanken eine Linie vom Auge durch das Glas zur Oberfläche. Trifft sie die Skala höher oder tiefer?"), F("Er bleibt genau richtig.", "Skala und Flüssigkeit liegen nicht am selben Ort. Was ändert ein schräger Blick?")],
    tipp: "Stell dir die Blickrichtung vor: Vorne ist die Skala, dahinter die Flüssigkeitsoberfläche.", erklaerung: "Der schräge Blick von oben trifft die Skala höher als die Oberfläche. Man liest zu viel ab. Deshalb hält man das Auge auf Höhe der Oberfläche." },
  { nur: "messzylinder", frage: "Tom schaut schräg von unten auf den Messzylinder. Was passiert mit seinem Ablesewert?", richtig: "Er wird zu klein.",
    falsch: [F("Er wird zu groß.", "Ziehe in Gedanken eine Linie vom Auge durch das Glas zur Oberfläche. Trifft sie die Skala höher oder tiefer?"), F("Er bleibt genau richtig.", "Skala und Flüssigkeit liegen nicht am selben Ort. Was ändert ein schräger Blick?")],
    tipp: "Stell dir die Blickrichtung vor: Vorne ist die Skala, dahinter die Flüssigkeitsoberfläche.", erklaerung: "Der schräge Blick von unten trifft die Skala tiefer als die Oberfläche. Man liest zu wenig ab." },
  { nur: "messzylinder", frage: "Wohin gehört das Auge, damit man das Volumen richtig abliest?", richtig: "Auf die Höhe der Oberfläche.",
    falsch: [F("Deutlich über den oberen Rand.", "Von oben blickt man schräg auf die Skala. Was bewirkt das?"), F("So tief wie den Boden des Zylinders.", "Von unten blickt man schräg auf die Skala. Was bewirkt das?")],
    tipp: "Bei welcher Blickrichtung liegen Skala und Oberfläche genau hintereinander?", erklaerung: "Nur bei waagerechtem Blick auf die Oberfläche zeigt die Skala den richtigen Wert." },
  { nur: "messzylinder", frage: "Die Flüssigkeit steht am Glas höher als in der Mitte. Wo liest man ab?", richtig: "An der tiefsten Stelle.",
    falsch: [F("Am höchsten Punkt am Glas.", "Am Rand zieht das Glas die Flüssigkeit etwas hoch. Steht dort die Oberfläche richtig?"), F("Halb zwischen Rand und tiefster Stelle.", "Messzylinder sind auf eine bestimmte Stelle geeicht. Welche ist eindeutig erkennbar?")],
    tipp: "Der Rand ist eine Ausnahme: Dort zieht das Glas an der Flüssigkeit.", erklaerung: "Abgelesen wird die tiefste Stelle der gebogenen Oberfläche, der Meniskus." },
  { nur: "kraftmesser", frage: "Ein Kraftmesser zeigt ohne Last schon 0,2 N an. Was bedeutet das für alle Messwerte?", richtig: "Sie sind um 0,2 N zu groß.",
    falsch: [F("Sie sind um 0,2 N zu klein.", "Ohne Last müsste 0 stehen. In welche Richtung weicht die Anzeige ab?"), F("Sie stimmen trotzdem genau.", "Ohne Last wirkt keine Zugkraft. Was müsste der Kraftmesser dann anzeigen?")],
    tipp: "Was müsste der Kraftmesser ohne Last anzeigen, und was zeigt er?", erklaerung: "Der Nullfehler wird bei jeder Messung mitgezählt. Man stellt den Kraftmesser vorher auf 0." },
  { nur: "kraftmesser", frage: "Der Kraftmesser mit Last schwingt noch auf und ab. Was ist richtig?", richtig: "Warten, bis er ruhig hängt.",
    falsch: [F("Den tiefsten Ausschlag nehmen.", "Beim Schwingen zieht die Last mal stärker, mal schwächer. Welcher Zustand zeigt das Gewicht?"), F("Den höchsten Ausschlag nehmen.", "Beim Schwingen zieht die Last mal stärker, mal schwächer. Welcher Zustand zeigt das Gewicht?")],
    tipp: "Welche Anzeige gehört zur ruhenden Last?", erklaerung: "Nur im Ruhezustand gibt die Marke die Kraft richtig an." },
  { nur: "kraftmesser", frage: "Lea hält den Kraftmesser schief, die Feder reibt am Gehäuse. Was ist richtig?", richtig: "Ihn senkrecht und frei halten.",
    falsch: [F("Die Feder dabei festhalten.", "Wenn du die Feder festhältst, zieht nicht nur die Last. Was soll gemessen werden?"), F("Das Gehäuse stärker drücken.", "Druck am Gehäuse erhöht die Reibung. Was soll die Feder frei tun können?")],
    tipp: "Was bewirkt Reibung an der Feder?", erklaerung: "Reibt die Feder, dehnt sie sich nicht richtig. Man hält den Kraftmesser senkrecht, sodass sie frei ist." },
  { nur: "kraftmesser", frage: "Wann stellt man den Nullpunkt eines Kraftmessers ein?", richtig: "Vor dem Anhängen der Last.",
    falsch: [F("Während die Last schon hängt.", "Mit Last zeigt die Marke die Kraft an. Was würdest du dann verstellen?"), F("Gleich nach dem Ablesen.", "Dann ist die Messung schon vorbei. Was soll vorher stimmen?")],
    tipp: "Wann muss der Kraftmesser 0 anzeigen?", erklaerung: "Ohne Last muss die Marke auf 0 stehen. Das stellt man vor der Messung ein." },
  { nur: "thermometer", frage: "Tom nimmt das Thermometer aus dem Tee und liest erst danach ab. Warum ist das ein Fehler?", richtig: "Die Anzeige sinkt an der Luft.",
    falsch: [F("Die Striche verschieben sich dann.", "Die Skala ist fest aufgedruckt. Was kann sich außerhalb des Tees ändern?"), F("Die Skala gilt nur im Tee.", "Die Skala gilt überall. Was misst das Thermometer, wenn es nicht mehr im Tee steckt?")],
    tipp: "Das Thermometer zeigt die Temperatur dessen an, was es gerade umgibt.", erklaerung: "An der Luft kühlt das Thermometer ab. Man liest ab, während es noch im Tee steckt." },
  { nur: "thermometer", frage: "Paula steckt das Thermometer in den Tee und liest sofort ab. Was ist das Problem?", richtig: "Die Anzeige steigt noch weiter.",
    falsch: [F("Die Skala steht noch nicht auf null.", "Ein Thermometer stellt man nicht auf null. Was braucht es beim Eintauchen?"), F("Das Glas verändert die Skala.", "Die Skala ist fest aufgedruckt. Was passiert in den ersten Sekunden mit der roten Flüssigkeit?")],
    tipp: "Braucht die Flüssigkeit im Thermometer Zeit?", erklaerung: "Man wartet, bis sich die Anzeige nicht mehr ändert." },
  { nur: "thermometer", frage: "Ali schaut schräg von oben auf die Skala des Thermometers. Was hilft gegen den Ablesefehler?", richtig: "Das Auge auf gleiche Höhe halten.",
    falsch: [F("Näher an die Skala herangehen.", "Näher heran ändert die Blickrichtung nicht. Worauf kommt es beim Blick an?"), F("Das Thermometer kurz schütteln.", "Schütteln ändert die Temperatur nicht. Was stört beim schrägen Blick?")],
    tipp: "Wie muss man schauen, damit Ende der Flüssigkeit und Strich genau hintereinander liegen?", erklaerung: "Man schaut waagerecht auf das Ende der Flüssigkeit." },
  { nur: "thermometer", frage: "Das Thermometer taucht nur mit der Spitze knapp in den Tee. Was ist besser?", richtig: "Den dicken Teil ganz eintauchen.",
    falsch: [F("Das Thermometer flach hinlegen.", "Flach gelegt misst es nicht besser. Welcher Teil muss die Temperatur des Tees annehmen?"), F("Die Spitze an den Becherrand halten.", "Der Rand ist kühler als der Tee. Was soll das Thermometer messen?")],
    tipp: "Welcher Teil des Thermometers enthält die meiste Flüssigkeit?", erklaerung: "Der Vorratsbehälter unten muss ganz im Tee sein, damit er dessen Temperatur annimmt." },
];

const ANTEIL_TEXT: Record<number, string> = { 0.2: "ein Fünftel", 0.5: "die Hälfte", 0.8: "vier Fünftel" };

function groesseAblesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const g = pick(rng, GERAETE_1);
    const k = strichNummer(g, rng);
    const wert = sauber(g.min + k * g.teil);
    return {
      intro: [{ t: "text", parts: [g.lage] }, geraetKnoten(g, wert)],
      steps: [ablesenSchritt(g, k, wert, g.teil * 0.45, "Zwischen zwei Zahlen liegen zehn gleiche Teile. Wie viel ist ein Teil wert?", `Lies ${GROESSE_NAME[g.art]} ab.`)],
      context: `groesse-ablesen 1 ${g.art} ${wert}`,
    };
  }
  if (level === 2) {
    const g = pick(rng, GERAETE_2);
    const k = strichNummer(g, rng);
    const wert = sauber(g.min + k * g.teil);
    return {
      intro: [{ t: "text", parts: [g.lage] }, geraetKnoten(g, wert)],
      steps: [skalenteilSchritt(g), ablesenSchritt(g, k, wert, g.teil * 0.45, "Gehe vom letzten Strich mit Zahl weiter und zähle die Teile in Schritten.", `Lies ${GROESSE_NAME[g.art]} ab.`)],
      context: `groesse-ablesen 2 ${g.art} ${g.teil} ${wert}`,
    };
  }
  const g = pick(rng, GERAETE_3);
  const n = Math.round((g.max - g.min) / g.teil);
  const k = between(rng, g.art === "thermometer" ? 2 : 3, g.art === "thermometer" ? n - 3 : n - 4);
  const gewuerfelt = pick(rng, [0.2, 0.5, 0.8]);
  const anteil = g.art === "kraftmesser" ? 0.5 : gewuerfelt;
  const wert = sauber(g.min + (k + anteil) * g.teil);
  const unten = sauber(g.min + k * g.teil), oben = sauber(g.min + (k + 1) * g.teil);
  const mitte = sauber(g.min + (k + 0.5) * g.teil);
  const f = pick(rng, LESEFEHLER.filter((l) => l.nur === g.art));
  const tol = g.teil * 0.15;
  const lageText = anteil === 0.5 ? "in der Mitte zwischen" : anteil < 0.5 ? `nah beim Strich ${deutsch(unten)} ${g.einheit}, zwischen` : `nah beim Strich ${deutsch(oben)} ${g.einheit}, zwischen`;
  return {
    intro: [{ t: "text", parts: [g.lage] }, geraetKnoten(g, wert)],
    steps: [
      schritt(`Die Anzeige steht zwischen zwei Strichen. Schätze ${GROESSE_NAME[g.art]} so genau wie möglich.`,
        [groesseFeld(wert, g.einheit, `$${g.symbol} =$`, { abs: sauber(tol), units: g.units, fehler: [
          { wert: unten, frage: "Die Anzeige liegt nicht genau auf dem Strich. Wie weit ist sie vom Strich entfernt?" },
          { wert: oben, frage: "Die Anzeige liegt nicht genau auf dem Strich. Wie weit ist sie vom Strich entfernt?" },
          ...(anteil === 0.5 ? [] : [{ wert: mitte, frage: "Schau genau hin: Steht die Anzeige wirklich in der Mitte zwischen den beiden Strichen?" }]),
        ] })],
        "Bestimme zuerst, wie viel ein Teil wert ist. Teile dann den Abstand zwischen den beiden Strichen in Gedanken.",
        `Ein Teil ist ${deutsch(g.teil)} ${g.einheit} wert. Die Anzeige steht ${lageText} ${deutsch(unten)} ${g.einheit} und ${deutsch(oben)} ${g.einheit}.\nVom Strich ${deutsch(unten)} ${g.einheit} aus ist sie etwa ${ANTEIL_TEXT[anteil]} eines Teils weiter in Richtung ${deutsch(oben)} ${g.einheit}.\n$${TEX(unten)} + ${TEX(anteil)} \\cdot ${TEX(g.teil)} = ${TEX(wert)}$\nAbgelesen werden etwa ${deutsch(wert)} ${g.einheit}.`),
      schritt(f.frage, [wahl(rng, f.richtig, f.falsch)], f.tipp, f.erklaerung),
    ],
    context: `groesse-ablesen 3 ${g.art} ${g.max} ${wert} ${f.frage.slice(0, 20)}`,
  };
}

// ---------------------------------------------------------------------------
// Proportionale Zusammenhänge

interface Paar {
  /** Satz zur Messung */
  lage: string;
  x: string;
  y: string;
  /** y je x-Einheit */
  k: number;
  /** x-Werte für die erste Zeile */
  starts: number[];
  /** größter x-Wert, der in der Szene noch vorkommt (ohne Eintrag unbegrenzt) */
  max?: number;
}
const PROPORTIONAL: Paar[] = [
  { lage: "Öl wird in einen Messbecher gegossen und gewogen.", x: "$V$ in $\\mathsf{ml}$", y: "$m$ in $\\mathsf{g}$", k: 0.9, starts: [40, 60, 80, 120] },
  { lage: "Eisennägel werden nacheinander gewogen.", x: "Anzahl", y: "$m$ in $\\mathsf{g}$", k: 3, starts: [10, 14, 20, 24] },
  { lage: "Ein Auto fährt mit gleicher Geschwindigkeit.", x: "$t$ in $\\mathsf{s}$", y: "$s$ in $\\mathsf{m}$", k: 15, starts: [4, 6, 8, 10] },
  { lage: "Eine Feder wird mit Wägestücken belastet.", x: "$F$ in $\\mathsf{N}$", y: "$s$ in $\\mathsf{cm}$", k: 2.5, starts: [0.8, 1, 1.2, 2], max: 10 },
  { lage: "Ein Radfahrer fährt gleichmäßig.", x: "$t$ in $\\mathsf{s}$", y: "$s$ in $\\mathsf{m}$", k: 5, starts: [8, 12, 16, 20] },
  { lage: "Ein Stück Draht wird in verschiedenen Längen gewogen.", x: "$l$ in $\\mathsf{m}$", y: "$m$ in $\\mathsf{g}$", k: 8, starts: [2, 4, 6, 10] },
  { lage: "Kupferstücke werden gewogen.", x: "$V$ in $\\mathsf{cm^3}$", y: "$m$ in $\\mathsf{g}$", k: 9, starts: [4, 6, 8, 12] },
  { lage: "An der Tankstelle fließt Benzin gleichmäßig.", x: "$t$ in $\\mathsf{s}$", y: "$V$ in $\\mathsf{l}$", k: 0.6, starts: [8, 10, 12, 20], max: 100 },
];

/** Antiproportional: x · y = c */
const ANTI: { lage: string; x: string; y: string; c: number; xs: number[] }[] = [
  { lage: "Eine Strecke von 120 m wird mit verschiedenen Geschwindigkeiten durchfahren.", x: "$v$ in $\\mathsf{m/s}$", y: "$t$ in $\\mathsf{s}$", c: 120, xs: [2, 3, 4, 5, 6, 8, 10] },
  { lage: "Eine Strecke von 60 m wird unterschiedlich schnell gelaufen.", x: "$v$ in $\\mathsf{m/s}$", y: "$t$ in $\\mathsf{s}$", c: 60, xs: [2, 3, 4, 5, 6, 10] },
  { lage: "Ein Wasserbehälter mit 240 l wird mit verschiedenen Schläuchen geleert.", x: "Liter je Minute", y: "$t$ in $\\mathsf{min}$", c: 240, xs: [4, 6, 8, 10, 12] },
  { lage: "Ein Rechteck hat immer die Fläche 48 $\\mathsf{cm^2}$.", x: "Breite in $\\mathsf{cm}$", y: "Länge in $\\mathsf{cm}$", c: 48, xs: [2, 3, 4, 6, 8, 12] },
];

/** Weder noch: y = a + b·x (bei b > 0 auch als „nicht proportional“ in Stufe 2) */
const WEDER: { lage: string; x: string; y: string; a: number; b: number; xs: number[] }[] = [
  { lage: "Eine Kerze brennt gleichmäßig ab.", x: "$t$ in $\\mathsf{min}$", y: "Länge in $\\mathsf{cm}$", a: 24, b: -0.2, xs: [10, 20, 30, 40, 50, 60] },
  { lage: "Eine Feder hängt ohne Last schon etwas ausgezogen am Stativ.", x: "$F$ in $\\mathsf{N}$", y: "Federlänge in $\\mathsf{cm}$", a: 10, b: 2, xs: [1, 2, 3, 4, 5, 6] },
  { lage: "Ein Taxi verlangt eine Grundgebühr und einen Preis je Kilometer.", x: "$s$ in $\\mathsf{km}$", y: "Preis in Euro", a: 4, b: 2, xs: [1, 2, 3, 4, 5, 6] },
  { lage: "Eine Kiste wiegt leer schon etwas. Dann werden gleiche Kugeln hineingelegt.", x: "Anzahl Kugeln", y: "Gesamtmasse in $\\mathsf{g}$", a: 120, b: 15, xs: [2, 4, 6, 8, 10, 12] },
  { lage: "Ein Läufer startet mit 12 m Vorsprung und läuft gleichmäßig. Gemessen wird der Abstand von der Startlinie.", x: "$t$ in $\\mathsf{s}$", y: "Abstand in $\\mathsf{m}$", a: 12, b: 4, xs: [1, 2, 3, 4, 5, 6] },
  { lage: "Wasser wird in eine Kanne gegossen, die schon leer etwas wiegt.", x: "$V$ in $\\mathsf{ml}$", y: "Gesamtmasse in $\\mathsf{g}$", a: 200, b: 1, xs: [100, 200, 300, 400, 500, 600] },
];

const tab = (kopfX: string, kopfY: string, rows: Inline[][][]) => tabelle([kopfX, kopfY], rows);
const zelle = (n: number): Inline[] => [deutsch(n, 6)];
const luecke = (n: number, fehler: { wert: number; frage: string }[] = []): Inline[] => [zahlGap(sauber(n), { decimal: true, ...(fehler.length ? { fehler: fehler.filter((f) => Math.abs(f.wert - n) > 1e-9) } : {}) })];

function messProportional(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = pick(rng, PROPORTIONAL);
    const x = pick(rng, p.starts);
    const f = pick(rng, [2, 3, 4].filter((n) => 2 * n * x <= (p.max ?? Infinity)));
    const y = (v: number) => sauber(p.k * v);
    const addiert = (neu: number) => [{ wert: sauber(y(x) + (neu - x)), frage: "Du hast zum Wert addiert. Wie oft passt die alte Angabe in die neue?" }];
    return {
      intro: [{ t: "text", parts: [p.lage, "Die beiden Größen sind proportional."] }],
      steps: [
        schritt("Ergänze die fehlenden Werte in der Tabelle.", [tab(p.x, p.y, [
          [zelle(x), zelle(y(x))],
          [zelle(2 * x), luecke(y(2 * x), addiert(2 * x))],
          [zelle(sauber(x / 2)), luecke(y(x / 2))],
          [luecke(f * x * 2, [{ wert: sauber(x + (y(f * x * 2) - y(x))), frage: "Addiere nicht. Um welchen Faktor ist der rechte Wert gewachsen?" }]), zelle(y(f * x * 2))],
        ])],
          "Womit wurde die erste Zeile vervielfacht, um zur nächsten zu kommen? Bei proportionalen Größen gilt derselbe Faktor für beide Spalten.",
          [
            `Beide Spalten werden mit demselben Faktor vervielfacht.`,
            `Zweite Zeile, doppelt so groß wie die erste:\n$2 \\cdot ${TEX(y(x))} = ${TEX(y(2 * x))}$`,
            `Dritte Zeile, halb so groß wie die erste:\n$${TEX(y(x))} : 2 = ${TEX(y(x / 2))}$`,
            `Letzte Zeile, der Faktor steht in der rechten Spalte:\n$${TEX(y(f * x * 2))} : ${TEX(y(x))} = ${2 * f}$\n$${2 * f} \\cdot ${TEX(x)} = ${TEX(sauber(f * x * 2))}$`,
          ].join("\n")),
      ],
      context: `mess-proportional 1 ${p.x}${p.k} ${x} ${f}`,
    };
  }
  if (level === 2) {
    const p = pick(rng, PROPORTIONAL);
    const x = pick(rng, p.starts);
    const prop = rng() < 0.5;
    const w = pick(rng, WEDER.filter((e) => e.b > 0));
    const szene = prop ? p : w;
    const xs = prop ? [x, 2 * x, 5 * x].map(sauber) : sample(rng, w.xs, 3).sort((u, v) => u - v);
    const ys = xs.map((v) => sauber(prop ? p.k * v : w.a + w.b * v));
    const exakt = xs.map((v, i) => sauber(ys[i]! / v));
    const q = exakt.map((v) => Number(v.toFixed(2)));
    const feld = (i: number): Inline[] => [zahlGap(q[i]!, { decimal: true, relTolerance: 0.01, ...(Math.abs(xs[i]! / ys[i]! - q[i]!) > 0.02 * q[i]! ? { fehler: [
      { wert: Number((xs[i]! / ys[i]!).toFixed(2)), frage: "Du hast die Spalten vertauscht. Teile den rechten durch den linken Wert." },
    ] } : {}) })];
    const gleich = "Ja, weil der Quotient gleich bleibt.", anders = "Nein, weil der Quotient sich ändert.";
    return {
      intro: [{ t: "text", parts: [szene.lage, "In der Tabelle stehen die Messwerte."] }],
      steps: [
        schritt("Berechne für jede Zeile den Quotienten aus dem zweiten und dem ersten Wert. Runde auf zwei Nachkommastellen.", [tabelle(
          [szene.x, szene.y, "Quotient"],
          xs.map((v, i) => [zelle(v), zelle(ys[i]!), feld(i)]),
        )],
          "Teile in jeder Zeile den Wert rechts durch den Wert links.",
          xs.map((v, i) => `$${TEX(ys[i]!)} : ${TEX(v)} ${Math.abs(exakt[i]! - q[i]!) > 1e-9 ? "\\approx" : "="} ${TEX(q[i]!)}$`).join("\n")),
        schritt("Sind die beiden Größen proportional, und woran sieht man das?", [wahl(rng,
          prop ? gleich : anders,
          [
            prop ? F(anders, "Vergleiche deine Quotienten noch einmal. Wie stark unterscheiden sie sich?") : F(gleich, "Vergleiche deine Quotienten noch einmal. Sind wirklich alle gleich?"),
            F("Ja, weil beide Werte immer größer werden.", "Auch nicht proportionale Größen können zusammen wachsen. Woran erkennt man Proportionalität?"),
          ])],
          "Bei proportionalen Größen gehört zum doppelten linken Wert der doppelte rechte Wert. Prüfe deine Quotienten.",
          prop ? "Der Quotient bleibt gleich, deshalb sind die Größen proportional." : "Der Quotient ändert sich, deshalb sind die Größen nicht proportional."),
      ],
      context: `mess-proportional 2 ${szene.x} ${xs.join()} ${ys.join()}`,
    };
  }
  const art = pick(rng, ["prop", "anti", "weder"] as const);
  let lage: string, kopfX: string, kopfY: string, xs: number[], ys: number[];
  if (art === "anti") {
    const a = pick(rng, ANTI);
    xs = sample(rng, a.xs, 3).sort((u, v) => u - v);
    ys = xs.map((v) => sauber(a.c / v));
    ({ lage, x: kopfX, y: kopfY } = a);
  } else if (art === "weder") {
    const w = pick(rng, WEDER);
    xs = sample(rng, w.xs, 3).sort((u, v) => u - v);
    ys = xs.map((v) => sauber(w.a + w.b * v));
    ({ lage, x: kopfX, y: kopfY } = w);
  } else {
    const p = pick(rng, PROPORTIONAL);
    const x = pick(rng, p.starts);
    xs = [x, 2 * x, 5 * x].map(sauber);
    ys = xs.map((v) => sauber(p.k * v));
    ({ lage, x: kopfX, y: kopfY } = p);
  }
  const quot = xs.map((v, i) => Number((ys[i]! / v).toFixed(2)));
  const prod = xs.map((v, i) => sauber(v * ys[i]!));
  const feld = (wert: number, fehlWert: number, frage: string): Inline[] => [zahlGap(sauber(wert), { decimal: true, relTolerance: 0.01, ...(Math.abs(fehlWert - wert) > 1e-6 ? { fehler: [{ wert: sauber(fehlWert), frage }] } : {}) })];
  const richtig = art === "prop" ? "proportional" : art === "anti" ? "antiproportional" : "weder noch";
  const falsche: Falsch[] = (["proportional", "antiproportional", "weder noch"] as const).filter((t) => t !== richtig).map((t) => F(t,
    t === "proportional" ? "Bei proportionalen Größen bleibt der Quotient gleich. Was sagt deine Quotienten-Spalte?"
      : t === "antiproportional" ? "Bei antiproportionalen Größen bleibt das Produkt gleich. Was sagt deine Produkt-Spalte?"
        : "Schau beide Spalten an: Bleibt in einer davon der Wert gleich?"));
  return {
    intro: [{ t: "text", parts: [lage] }],
    steps: [
      schritt("Berechne Quotient und Produkt für jede Zeile. Runde auf zwei Nachkommastellen.", [tabelle(
        [kopfX, kopfY, "rechts : links", "links · rechts"],
        xs.map((v, i) => [zelle(v), zelle(ys[i]!), feld(quot[i]!, v / ys[i]!, "Du hast die Spalten vertauscht. Teile den zweiten durch den ersten Wert."), feld(prod[i]!, v + ys[i]!, "Du hast addiert. Gesucht ist das Produkt.")]),
      )],
        "Teile in jeder Zeile den rechten Wert durch den linken. Multipliziere dann die beiden Werte.",
        xs.map((v, i) => `$${TEX(ys[i]!)} : ${TEX(v)} ${Math.abs(ys[i]! / v - quot[i]!) > 1e-9 ? "\\approx" : "="} ${TEX(quot[i]!)}$\n$${TEX(v)} \\cdot ${TEX(ys[i]!)} = ${TEX(prod[i]!)}$`).join("\n")),
      schritt("Wie hängen die beiden Größen zusammen?", [wahl(rng, richtig, falsche)],
        "Bleibt eine der beiden berechneten Spalten in allen Zeilen gleich? Wenn ja, welche?",
        art === "prop" ? "Der Quotient bleibt gleich: Die Größen sind proportional." : art === "anti" ? "Das Produkt bleibt gleich: Die Größen sind antiproportional." : "Weder Quotient noch Produkt bleiben gleich: Die Größen sind weder proportional noch antiproportional."),
    ],
    context: `mess-proportional 3 ${art} ${kopfX}${xs.join()} ${ys.join()}`,
  };
}

// ---------------------------------------------------------------------------
// Ortsfaktor

interface Koerper { name: string; auf: string; zu: string; g: number }
const ERDE: Koerper = { name: "Erde", auf: "auf der Erde", zu: "Zur Erde", g: 9.81 };
const ANDERE: Koerper[] = [
  { name: "Mond", auf: "auf dem Mond", zu: "Zum Mond", g: 1.6 },
  { name: "Mars", auf: "auf dem Mars", zu: "Zum Mars", g: 3.7 },
  { name: "Venus", auf: "auf der Venus", zu: "Zur Venus", g: 8.9 },
  { name: "Neptun", auf: "auf dem Neptun", zu: "Zum Neptun", g: 11.2 },
  { name: "Jupiter", auf: "auf dem Jupiter", zu: "Zum Jupiter", g: 24.8 },
];
const ALLE = [ERDE, ...ANDERE];
const gWert = (k: Koerper) => zg(k.g, "N/kg");

const ortsTabelle = (): Content => ({
  t: "table", head: [["Himmelskörper"], ["Ortsfaktor in $\\mathsf{N/kg}$"]],
  rows: ALLE.map((k) => [[k.name], [deutsch(k.g)]]),
});

/** Gegenstände: Satzanfang, Artikel und bei Sonden-Gegenständen das Fürwort; sonde: fliegt auch in einer Sonde mit */
const DINGE: { ein: string; artikel: string; pron?: string; m: number; sonde?: boolean }[] = [
  { ein: "Ein Messgerät", artikel: "Das Messgerät", pron: "es", m: 2.5, sonde: true },
  { ein: "Eine Kamera", artikel: "Die Kamera", pron: "sie", m: 1.5, sonde: true },
  { ein: "Ein Funkgerät", artikel: "Das Funkgerät", pron: "es", m: 3, sonde: true },
  { ein: "Eine Batterie", artikel: "Die Batterie", pron: "sie", m: 6, sonde: true },
  { ein: "Ein Stein", artikel: "Der Stein", m: 4 },
  { ein: "Ein Rucksack", artikel: "Der Rucksack", m: 8 },
  { ein: "Ein Werkzeugkoffer", artikel: "Der Werkzeugkoffer", m: 12 },
  { ein: "Ein Roboter", artikel: "Der Roboter", m: 35 },
  { ein: "Ein Astronaut mit Anzug", artikel: "Der Astronaut", m: 150 },
  { ein: "Eine Sauerstoffflasche", artikel: "Die Sauerstoffflasche", m: 20 },
];

/** leichte Gegenstände für den Kraftmesser (Stufe 3) */
const LEICHT: { den: string; m: number }[] = [
  { den: "einen Wasserkanister", m: 2 }, { den: "eine Kamera", m: 1.5 }, { den: "ein Messgerät", m: 2.5 }, { den: "einen Stein", m: 4 }, { den: "eine Metallkugel", m: 5 },
];

/** „weniger als halb so groß“ und „mehr als doppelt so groß“ wie auf dem Bezugskörper */
const VERGLEICHE = ALLE.flatMap((bezug) => [
  { bezug, wort: "weniger als halb so groß", passt: (k: Koerper) => k.g < bezug.g / 2 },
  { bezug, wort: "mehr als doppelt so groß", passt: (k: Koerper) => k.g > bezug.g * 2 },
]).filter((v) => ALLE.some(v.passt) && ALLE.filter((k) => k !== v.bezug && !v.passt(k)).length >= 2);

function gewichtOrtsfaktor(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const b = pick(rng, ALLE);
    const v = pick(rng, VERGLEICHE);
    const ziel = pick(rng, ALLE.filter(v.passt));
    const andere = sample(rng, ALLE.filter((k) => k !== v.bezug && !v.passt(k)), 2);
    return {
      intro: [{ t: "text", parts: ["Die Tabelle zeigt, wie stark verschiedene Himmelskörper an 1 kg ziehen."] }, ortsTabelle()],
      steps: [
        schritt(`Mit welcher Gewichtskraft wird ein Körper der Masse 1 kg ${b.auf} angezogen?`,
          [groesseFeld(b.g, "N", "$F_{\\mathrm{G}} =$", { rel: 0.01, units: ["N", "kg", "g", "J"], fehler: ALLE.filter((k) => k !== b).map((k) => ({ wert: k.g, frage: "Du bist in der Zeile verrutscht. Welcher Himmelskörper ist gefragt?", tag: "falsche Zeile" })) })],
          "Der Ortsfaktor sagt, wie viel Newton auf 1 kg wirken. Suche den gefragten Himmelskörper in der Tabelle.",
          `${b.auf[0]!.toUpperCase()}${b.auf.slice(1)} ist der Ortsfaktor ${gWert(b)}.\n$F_{\\mathrm{G}} = 1\\,\\mathsf{kg} \\cdot ${TEX(b.g)}\\,\\mathsf{\\tfrac{N}{kg}} = ${TEX(b.g)}\\,\\mathsf{N}$`),
        schritt(`Wo ist die Gewichtskraft desselben Körpers ${v.wort} wie ${v.bezug.auf}?`,
          [wahl(rng, ziel.auf[0]!.toUpperCase() + ziel.auf.slice(1), andere.map((k) => F(k.auf[0]!.toUpperCase() + k.auf.slice(1), `${k.zu} gehören ${gWert(k)}. Ist das ${v.wort} wie ${gWert(v.bezug)}?`)))],
          "Die Masse bleibt gleich. Vergleiche deshalb nur die Ortsfaktoren. Welche Zahl ist die Grenze?",
          `${v.bezug.auf[0]!.toUpperCase()}${v.bezug.auf.slice(1)} gelten ${gWert(v.bezug)}. ${ziel.auf[0]!.toUpperCase()}${ziel.auf.slice(1)} gelten ${gWert(ziel)}.\nDas ist ${v.wort}.`),
      ],
      context: `gewicht-ortsfaktor 1 ${b.name} ${v.bezug.name} ${v.wort} ${ziel.name}`,
    };
  }
  if (level === 2) {
    const k = pick(rng, ANDERE);
    const fest = k.name === "Mond" || k.name === "Mars";
    const d = pick(rng, DINGE.filter((x) => fest || x.sonde));
    const F_ = rund(d.m * k.g, 3);
    const ort = fest ? `${d.artikel} befindet sich ${k.auf}.`
      : k.name === "Venus" ? `Eine Landesonde bringt ${d.pron} auf die Venus.`
        : `Eine Raumsonde trägt ${d.pron} durch die Wolken des ${k.name}.`;
    return {
      intro: [{ t: "text", parts: [`${d.ein} hat die Masse ${deutsch(d.m)} kg. ${ort}`] }, ortsTabelle()],
      steps: [
        schritt("Berechne die Gewichtskraft an diesem Ort.",
          [groesseFeld(F_, "N", "$F_{\\mathrm{G}} =$", { rel: 0.005, units: ["N", "kg", "N/kg", "J"], fehler: [
            { wert: rund(d.m * ERDE.g, 4), frage: "Du hast mit dem Ortsfaktor der Erde gerechnet. An welchem Himmelskörper ist der Gegenstand?", tag: "Erde statt Ort" },
            { wert: rund(d.m / k.g, 3), frage: "Überlege, wie viele Newton auf 1 kg wirken. Was passiert bei mehreren Kilogramm?", tag: "geteilt statt mal" },
          ] })],
          "Suche den passenden Ortsfaktor in der Tabelle. Wie viel Newton wirken auf jedes Kilogramm, und wie viele Kilogramm sind es?",
          `${k.zu} gehören ${gWert(k)}.\n$F_{\\mathrm{G}} = m \\cdot g$\n$F_{\\mathrm{G}} = ${TEX(d.m)}\\,\\mathsf{kg} \\cdot ${TEX(k.g)}\\,\\mathsf{\\tfrac{N}{kg}} = ${TEX(F_)}\\,\\mathsf{N}$`),
      ],
      context: `gewicht-ortsfaktor 2 ${k.name} ${d.m}`,
    };
  }
  const k = pick(rng, ANDERE);
  const d = pick(rng, LEICHT);
  // so genau, wie ein Kraftmesser anzeigt: eine Nachkommastelle
  const FE = Math.round(d.m * ERDE.g * 10) / 10;
  const FX = Math.round(d.m * k.g * 10) / 10;
  return {
    intro: [{ t: "text", parts: [`Ein Kraftmesser zeigt für ${d.den} auf der Erde ${deutsch(FE, 6)} N. Eine Raumsonde bringt beides zu einem unbekannten Himmelskörper. Dort zeigt er ${deutsch(FX, 6)} N.`] }, ortsTabelle()],
    steps: [
      schritt("Berechne zuerst die Masse.",
        [groesseFeld(d.m, "kg", "$m =$", { rel: 0.01, units: ["kg", "g", "N", "N/kg"], fehler: [
          { wert: rund(FX / ERDE.g, 4), frage: "Zum Wert auf dem fremden Himmelskörper gehört nicht der Ortsfaktor der Erde. Welchen Kraftwert kennst du auf der Erde?" },
          { wert: rund(FE * ERDE.g, 4), frage: "Du hast multipliziert. Die Gewichtskraft ist Masse mal Ortsfaktor. Wie kommst du zur Masse zurück?" },
        ] })],
        "Auf der Erde kennst du Gewichtskraft und Ortsfaktor. Wie hängen die beiden mit der Masse zusammen?",
        `$m = \\frac{F_{\\mathrm{G}}}{g} = \\frac{${TEX(FE)}\\,\\mathsf{N}}{9{,}81\\,\\mathsf{\\frac{N}{kg}}} \\approx ${TEX(d.m)}\\,\\mathsf{kg}$`),
      schritt("Berechne den Ortsfaktor des unbekannten Himmelskörpers.",
        [groesseFeld(k.g, "N/kg", "$g =$", { rel: 0.02, units: ["N/kg", "N", "kg"], fehler: [
          { wert: rund(d.m / FX, 3), frage: "Du hast Masse durch Gewichtskraft gerechnet. Wie viel Newton wirken auf 1 kg?", tag: "Kehrwert" },
          { wert: rund(FE / FX, 3), frage: "Du hast zwei Kräfte durcheinander geteilt. Welche Masse gehört zur Kraft auf dem fremden Himmelskörper?", tag: "Kraft durch Kraft" },
        ] })],
        "Die Masse bleibt überall gleich. Wie viel Newton wirken dort auf jedes Kilogramm?",
        `$g = \\frac{F_{\\mathrm{G}}}{m} = \\frac{${TEX(FX)}\\,\\mathsf{N}}{${TEX(d.m)}\\,\\mathsf{kg}} \\approx ${TEX(k.g)}\\,\\mathsf{\\tfrac{N}{kg}}$`),
      schritt("Welcher Himmelskörper ist das?",
        [wahl(rng, k.name, sample(rng, ANDERE.filter((x) => x !== k), 3).map((x) => F(x.name, `${x.zu} gehören ${gWert(x)}. Passt das zu deinem Wert?`)))],
        "Vergleiche deinen Ortsfaktor mit den Werten in der Tabelle.",
        `${k.zu} gehören ${gWert(k)}.`),
    ],
    context: `gewicht-ortsfaktor 3 ${k.name} ${d.m}`,
  };
}

export const phy8NeuMessenBlocks: BlockDef[] = [
  block("groesse-vorsatz", groesseVorsatz),
  block("groesse-ablesen", groesseAblesen),
  block("mess-proportional", messProportional, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("gewicht-ortsfaktor", gewichtOrtsfaktor, { 2: "wtr", 3: "wtr" }),
];
