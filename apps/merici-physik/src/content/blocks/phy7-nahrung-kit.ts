// Gemeinsame Bausteine für Physik 7, Abschnitt 1.7 (Nahrung und Energie): Lebensmittel mit Nährwerten je 100 g und Portionen, Nährwerttabelle
// wie auf einer Verpackung. Die Werte sind gerundete Richtgrößen (Tabellen der Lebensmittelhersteller, abgerundet auf 10 kJ).
// Fachsprache: „Energiegehalt“, „chemische Energie“ in der Nahrung; nie „Nahrungsenergie“. kcal steht nur als zweite Zeile der Tabelle (Verpackung), gerechnet wird in kJ.
import type { Content, Rng } from "../types";
import { tabelle } from "../physik/formatkit";
import { shuffled } from "./phy5-kit";
import { einheitTex } from "../physik/formelLatex";
import { zahlMath, zahlText } from "./phy7-joule-kit";

export interface Lebensmittel {
  id: string;
  /** mit Artikel für Sätze: „der Apfel“ */
  name: string;
  /** Wortart für Sätze: Genus für Artikel (m, f, n) und Plural */
  g: "m" | "f" | "n" | "p";
  /** Energiegehalt je 100 g in kJ (Vielfache von 10) */
  kj: number;
  /** Fett, Kohlenhydrate, Eiweiß je 100 g in g */
  fett: number;
  kh: number;
  ei: number;
  /** übliche Portion in g (Vielfache von 10): Text und Masse */
  portion?: { text: string; g: number };
}

const lm = (id: string, name: string, g: Lebensmittel["g"], kj: number, fett: number, kh: number, ei: number, portion?: Lebensmittel["portion"]): Lebensmittel => ({ id, name, g, kj, fett, kh, ei, ...(portion ? { portion } : {}) });

/** Richtwerte je 100 g */
export const LEBENSMITTEL: readonly Lebensmittel[] = [
  lm("apfel", "Apfel", "m", 220, 0.4, 11, 0.3, { text: "ein Apfel", g: 150 }),
  lm("banane", "Banane", "f", 370, 0.3, 20, 1.1, { text: "eine Banane", g: 120 }),
  lm("karotte", "Karotte", "f", 170, 0.2, 7, 0.9, { text: "eine Karotte", g: 70 }),
  lm("gurke", "Gurke", "f", 50, 0.2, 1.8, 0.6, { text: "eine halbe Gurke", g: 200 }),
  lm("tomate", "Tomate", "f", 70, 0.2, 2.6, 0.9, { text: "eine Tomate", g: 100 }),
  lm("kartoffel", "Kartoffel (gekocht)", "f", 290, 0.1, 15, 2, { text: "eine Portion Kartoffeln", g: 200 }),
  lm("nudeln", "Nudeln (gekocht)", "p", 640, 1, 30, 5.5, { text: "eine Portion Nudeln", g: 250 }),
  lm("reis", "Reis (gekocht)", "m", 540, 0.3, 28, 2.7, { text: "eine Portion Reis", g: 200 }),
  lm("vollkornbrot", "Vollkornbrot", "n", 880, 1.5, 41, 7, { text: "eine Scheibe Vollkornbrot", g: 50 }),
  lm("broetchen", "Brötchen", "n", 1100, 1.5, 52, 9, { text: "ein Brötchen", g: 60 }),
  lm("haferflocken", "Haferflocken", "p", 1490, 7, 59, 13.5, { text: "eine Schale Haferflocken", g: 40 }),
  lm("milch", "Vollmilch", "f", 270, 3.5, 4.8, 3.3, { text: "ein Glas Milch", g: 200 }),
  lm("joghurt", "Naturjoghurt", "m", 280, 3.5, 4.5, 3.5, { text: "ein Becher Joghurt", g: 150 }),
  lm("kaese", "Gouda", "m", 1460, 28, 0, 25, { text: "eine Scheibe Käse", g: 30 }),
  lm("ei", "Hühnerei", "n", 560, 9, 0.5, 12.5, { text: "ein Ei", g: 60 }),
  lm("butter", "Butter", "f", 3060, 82, 0.6, 0.7, { text: "ein Stück Butter aufs Brot", g: 10 }),
  lm("schoko", "Vollmilchschokolade", "f", 2200, 30, 57, 7, { text: "ein Riegel Schokolade", g: 40 }),
  lm("gummi", "Gummibärchen", "p", 1430, 0.2, 77, 6.9, { text: "eine Handvoll Gummibärchen", g: 30 }),
  lm("chips", "Kartoffelchips", "p", 2250, 35, 50, 6, { text: "eine Handvoll Chips", g: 30 }),
  lm("erdnuss", "Erdnüsse", "p", 2390, 49, 8, 26, { text: "eine Handvoll Erdnüsse", g: 30 }),
  lm("oejuice", "Orangensaft", "m", 180, 0.1, 10, 0.7, { text: "ein Glas Orangensaft", g: 200 }),
  lm("cola", "Cola", "f", 180, 0, 10.6, 0, { text: "ein Glas Cola", g: 200 }),
  lm("pizza", "Pizza (tiefgekühlt)", "f", 1050, 10, 30, 10, { text: "ein Stück Pizza", g: 100 }),
  lm("pommes", "Pommes frites", "p", 1170, 14, 35, 3.5, { text: "eine Portion Pommes", g: 150 }),
  lm("keks", "Butterkeks", "m", 1840, 13, 72, 8, { text: "vier Kekse", g: 20 }),
  lm("honig", "Honig", "m", 1280, 0, 75, 0.4, { text: "ein Esslöffel Honig", g: 20 }),
  lm("zucker", "Zucker", "m", 1700, 0, 100, 0, { text: "drei Würfel Zucker", g: 10 }),
];

export const lebensmittel = (id: string): Lebensmittel => {
  const x = LEBENSMITTEL.find((l) => l.id === id);
  if (!x) throw new Error(`Lebensmittel ${id} unbekannt`);
  return x;
};

/** Energie in kcal, auf ganze Zahlen gerundet (nur für die Verpackungstabelle) */
export const kcalVon = (kj: number): number => Math.round(kj / 4.184);
/** Energie einer Portion in kJ, auf ganze Zahlen */
export const portionKj = (l: Lebensmittel, gramm: number): number => Math.round((l.kj * gramm) / 100);

export const kjText = (kj: number): string => `${zahlText(kj)} kJ`;
const gramm = (x: number): string => `${zahlText(x)} g`;

/** Artikel für Sätze: „der Apfel“, „die Banane“, „das Brötchen“, „die Nudeln“ (Nominativ) */
export const MIT_ARTIKEL = (l: Lebensmittel): string => `${{ m: "der", f: "die", n: "das", p: "die" }[l.g]} ${l.name}`;
/** Portionstext im Akkusativ: „einen Apfel“, „ein Glas Milch“ (für „Du isst …“) */
export const portionAkk = (l: Lebensmittel): string => (l.portion?.text ?? "").replace(/^ein (Apfel|Riegel|Becher|Würfel|Teelöffel|Esslöffel)\b/, "einen $1");
/** „isst“ oder „trinkst“ je nach Lebensmittel */
export const issTrinkt = (l: Lebensmittel): string => (["milch", "oejuice", "cola"].includes(l.id) ? "trinkst" : "isst");
/** Rechnung für eine Portion als Formel: 270 kJ · (200 g)/(100 g) = 540 kJ */
export const portionRechnung = (l: Lebensmittel, g: number): string => `$${zahlMath(l.kj)}\\,${einheitTex("kJ")}\\cdot\\frac{${zahlMath(g)}\\,${einheitTex("g")}}{100\\,${einheitTex("g")}}=${zahlMath(portionKj(l, g))}\\,${einheitTex("kJ")}$`;

/** „von dem Apfel“ ist unschön: wir nutzen „je 100 g Apfel“ */
export const je100 = (l: Lebensmittel): string => `je 100 g ${l.name}`;

// ---------------------------------------------------------------------------
// Nährwerttabelle wie auf einer Verpackung

export interface TabellenOptionen {
  /** Spalte „je Portion“ mit dieser Masse in g zeigen */
  portion?: number;
  /** Zeile mit kcal zeigen (Standard nein; kcal steht nur auf der Verpackung, gerechnet wird in kJ) */
  kcal?: boolean;
  /** Zeilen in zufälliger Reihenfolge (Standard: Energie zuerst) */
  mischen?: Rng;
  /** Überschrift der Tabelle (Name des Produkts) */
  produkt?: string;
}

/**
 * Nährwerttabelle wie auf einer Verpackung: erste Spalte Name, dann „je 100 g“ und optional „je Portion“.
 * Zeilen: Energie (kJ), optional Energie (kcal), Fett, Kohlenhydrate, Eiweiß.
 */
export function nwTabelle(l: Lebensmittel, o: TabellenOptionen = {}): Content {
  const kopf = [o.produkt ? `Nährwerte: ${o.produkt}` : "Nährwerte", "je 100 g", ...(o.portion ? [`je Portion (${gramm(o.portion)})`] : [])];
  const gz = (x: number) => `${zahlText(Number(x.toFixed(1)))}\u00a0g`;
  const anteil = (x: number) => (o.portion ? gz((x * o.portion) / 100) : undefined);
  type Z = { name: string; w100: string; wP?: string };
  const alle: Z[] = [
    { name: "Energie (Brennwert)", w100: kjText(l.kj), wP: o.portion ? kjText(portionKj(l, o.portion)) : undefined },
    ...(o.kcal ? [{ name: "Energie in kcal", w100: `${zahlText(kcalVon(l.kj))}\u00a0kcal`, wP: o.portion ? `${zahlText(kcalVon(portionKj(l, o.portion)))}\u00a0kcal` : undefined }] : []),
    { name: "Fett", w100: gz(l.fett), wP: anteil(l.fett) },
    { name: "Kohlenhydrate", w100: gz(l.kh), wP: anteil(l.kh) },
    { name: "Eiweiß", w100: gz(l.ei), wP: anteil(l.ei) },
  ];
  const reihen = o.mischen ? shuffled(o.mischen, alle) : alle;
  return tabelle(kopf, reihen.map((r) => [[r.name], [r.w100], ...(o.portion ? [[r.wP ?? ""]] : [])]), true);
}
