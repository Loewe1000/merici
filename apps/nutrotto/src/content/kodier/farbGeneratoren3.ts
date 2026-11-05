/**
 * Farbkodierung, Welle 3 (P2): „Wie viele Farben gibt es?“ (RG1, T, über die Fabrik musterZaehlenGenerator),
 * „Drei Bit für ein Pixel“ (RG1, Z) und „Grau als Hex-Code“ (RG3, T). Jede Aufgabe entsteht rein aus einem Seed.
 * In RGB ist Schwarz 0 (00) und Weiß 255 (FF), unabhängig von der Zählweise der Bildkodierung.
 * Die Rückmeldungen stehen in farbHinweise3.ts.
 */
import type { AufgabeT, AufgabeZ, Karte } from "./aufgaben";
import { muster, zahlText } from "./anzahlHilfe";
import { musterZaehlenGenerator, type MusterSzene } from "./anzahlGeneratoren";
import { lampenName, lampenRgb } from "./lampenHilfe";
import type { WeitererGenerator } from "./weitereGeneratoren";
import { zufall } from "./zufall";
import { zuBasis } from "./zahlen";

const STATION = "Farbmischer";

/** Seed je Übung mischen: Sonst ziehen alle Übungen bei gleichem Seed dasselbe. */
const seedFuer = (seed: number, id: string): number => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (seed ^ h) >>> 0;
};

// ---------------------------------------------------------------------------
// RG1 · T: Wie viele Farben gibt es?

const WIE_VIELE_ID = "rg1-wie-viele-farben";

/** Bit je Lampe: 1 bis 8 Bit; 2, 3 und die 8 Bit (ein Byte) des Bildschirms doppelt, damit kleine Zahlen und 16 777 216 öfter vorkommen */
const BIT_JE_LAMPE: readonly number[] = [1, 2, 2, 3, 3, 4, 5, 6, 7, 8, 8];

function farbenAuftrag(k: number): string {
  const stufen = 2 ** k;
  if (k === 8)
    return "Im Bildschirm hat jede der drei Lampen 256 Stufen, das ist ein Byte. Wie viele Farben ergibt das? Nimm den Taschenrechner. Tippe die Zahl.";
  if (k === 1) return "Nutrottos Bühne hat drei Scheinwerfer. Jeder ist nur an oder aus, hat also 2 Stufen. Wie viele Farben kann die Bühne darstellen? Tippe die Zahl.";
  if (k === 2) return `Nutrottos Bühne hat drei Scheinwerfer. Jeder kann auf ${stufen} Stufen leuchten. Wie viele Farben kann die Bühne darstellen? Tippe die Zahl.`;
  const rechner = k >= 5 ? " Nimm den Taschenrechner." : "";
  return `Nutrottos Bühne hat drei Scheinwerfer. Jeder wird mit ${k} Bit gesteuert. Wie viele Farben kann die Bühne darstellen?${rechner} Tippe die Zahl.`;
}

const FARBEN_SZENEN: readonly MusterSzene[] = BIT_JE_LAMPE.map((k) => ({
  n: [3 * k, 3 * k] as const,
  label: "Anzahl der Farben",
  auftrag: () => farbenAuftrag(k),
  reiz: () => ({ art: "text" as const, text: `3 Lampen, je ${zahlText(2 ** k)} Stufen` }),
}));

const farbenMuster = musterZaehlenGenerator({
  id: WIE_VIELE_ID,
  titel: "Wie viele Farben gibt es?",
  kompetenz: "RG1",
  station: STATION,
  schalter: { eins: "Bit", viele: "Bit", mitViele: "Bit" },
  szenen: FARBEN_SZENEN,
});

/** Die Fabrik liefert die Zahl und die Anzeige; Tipps und Erklärung gehören hier zu den drei Lampen mit Stufen. */
function rg1WieVieleFarben(seed: number): AufgabeT {
  const basis = farbenMuster(seed);
  const n = Math.round(Math.log2(Number(basis.erwartet[0])));
  const k = n / 3;
  const s = 2 ** k;
  const brueckeByte =
    k === 8 ? "\nEine Lampe belegt ein Byte. Drei Lampen sind 3 Byte je Pixel." : k <= 4 ? `\nDrei Lampen brauchen ${3 * k} Bit.` : "";
  return {
    ...basis,
    tipps: [
      "Wie viele Möglichkeiten hat die rote Lampe? Und wie viele die grüne dazu?",
      "Jede Stufe der einen Lampe lässt sich mit jeder Stufe der anderen Lampen mischen. Alle Möglichkeiten werden malgenommen.",
      "Rechne Stufen mal Stufen mal Stufen. Die Stufe 0 zählt mit.",
    ],
    erklaerung: `Die Stufen der drei Lampen werden malgenommen:\n${zahlText(s)} · ${zahlText(s)} · ${zahlText(s)} = ${zahlText(muster(n))}${brueckeByte}`,
  };
}

// ---------------------------------------------------------------------------
// RG1 · Z: Drei Bit für ein Pixel

/** Bitgruppe (Rot, Grün, Blau) → die drei Lampen */
const lampenAusBits = (bits: string): number[] => [...bits].map((b) => Number(b));
const MISCH = new Set(["110", "011", "101"]);
const EXTREM = new Set(["000", "111"]);
const ALLE_BITS = ["000", "001", "010", "011", "100", "101", "110", "111"];
const BESTEHT_AUS: Readonly<Record<string, string>> = { "110": "Rot und Grün", "011": "Grün und Blau", "101": "Rot und Blau" };

function rg1DreiBitPixel(seed: number): AufgabeZ {
  const z = zufall(seedFuer(seed, "rg1-drei-bit-pixel"));
  let wahl: string[] = [];
  for (let i = 0; i < 200; i++) {
    const kandidat = z.auswahl(ALLE_BITS, 4);
    if (kandidat.some((b) => MISCH.has(b)) && kandidat.filter((b) => EXTREM.has(b)).length <= 2) {
      wahl = kandidat;
      break;
    }
  }
  if (wahl.length !== 4) wahl = ["100", "110", "001", "011"];
  const farbKarte = (bits: string, id: string): Karte => {
    const lampen = lampenAusBits(bits);
    return { id, anzeige: { art: "farbe", rgb: lampenRgb(lampen), name: lampenName(lampen), zeigeZahlen: false } };
  };
  const bitKarte = (bits: string, id: string): Karte => ({ id, anzeige: { art: "text", text: bits } });
  const farbenLinks = z.next() < 0.5;
  const farben = wahl.map((b, i) => farbKarte(b, `f${i}`));
  const gruppen = wahl.map((b, i) => bitKarte(b, `b${i}`));
  const reihe = (liste: readonly Karte[]): Karte[] => {
    let r = z.mischen(liste);
    while (r.every((k, i) => k === liste[i])) r = z.mischen(liste);
    return r;
  };
  const links = reihe(farbenLinks ? farben : gruppen);
  const rechts = reihe(farbenLinks ? gruppen : farben);
  const loesung = Object.fromEntries(wahl.map((_, i) => (farbenLinks ? [`f${i}`, `b${i}`] : [`b${i}`, `f${i}`])));
  const mischBits = wahl.find((b) => MISCH.has(b)) ?? "110";
  const hatExtrem = wahl.some((b) => EXTREM.has(b));
  const drittTipp = hatExtrem
    ? "Bei Weiß leuchten alle drei Lampen, bei Schwarz keine. Fang mit diesen an."
    : "Schreibe dir die drei Stellen auf: Rot, Grün, Blau. Eine Farbe aus einer einzigen Lampe hat genau eine 1.";
  return {
    id: "rg1-drei-bit-pixel",
    seed,
    format: "Z",
    station: STATION,
    kompetenz: "RG1",
    titel: "Drei Bit für ein Pixel",
    auftrag: `Nutrottos Bildschirm hat vier Pixel. ${farbenLinks ? "Ordne jedem Pixel seine Bitgruppe zu." : "Ordne jeder Bitgruppe ihr Pixel zu."}`,
    regel: { titel: "So liest du die Bitgruppe:", schritte: ["Jedes Pixel hat drei Lampen: erst Rot, dann Grün, dann Blau.", "1 heißt Lampe an, 0 heißt Lampe aus."] },
    tipps: [
      "Die erste Stelle gehört zu Rot, die zweite zu Grün, die dritte zu Blau.",
      `${lampenName(lampenAusBits(mischBits))} besteht aus ${BESTEHT_AUS[mischBits]}. Welche beiden Stellen sind dann 1?`,
      drittTipp,
    ],
    erklaerung: "Drei Bit sind drei Lampen mit je zwei Zuständen, an oder aus. Das ergibt:\n2 · 2 · 2 = 8 Farben",
    links,
    rechts,
    loesung,
    hinweis: "Die erste Stelle gehört zu Rot. Welche Lampen leuchten bei dieser Farbe?",
  };
}

// ---------------------------------------------------------------------------
// RG3 · T: Grau als Hex-Code

const GRAU_ID = "rg3-grau-als-hex";

function rg3GrauAlsHex(seed: number): AufgabeT {
  const z = zufall(seedFuer(seed, "rg3-grau-als-hex"));
  const r = z.next();
  let w: number;
  if (r < 0.05) w = 0;
  else if (r < 0.1) w = 255;
  else if (r < 0.7) w = 17 * z.int(1, 14);
  else {
    do w = z.int(16, 239);
    while (w % 17 === 0);
  }
  const block = zuBasis(w, 16, 2);
  const hex = `#${block.repeat(3)}`;
  const q = Math.floor(w / 16);
  const rest = w % 16;
  return {
    id: GRAU_ID,
    seed,
    format: "T",
    station: STATION,
    kompetenz: "RG3",
    titel: "Grau als Hex-Code",
    auftrag: `Nutrottos Schatten hat die Farbe ${w}, ${w}, ${w}. Wie lautet sein Hex-Code? Schreibe ihn mit oder ohne Raute.`,
    tipps: [
      "Grau heißt: alle drei Zahlen sind gleich. Dann sind es auch alle drei Hex-Blöcke.",
      "Rechne nur eine Zahl um, zum Beispiel mit der Divisionsmethode. Teile durch 16.",
      "Die Hex-Tafel zeigt dir die Buchstaben für 10 bis 15. Der Quotient ist die linke Ziffer, der Rest die rechte.",
    ],
    erklaerung: `Bei Grau rechnest du nur einen Block aus und schreibst ihn dreimal:\n${w} = ${q} · 16 + ${rest}`,
    reiz: [{ art: "farbe", rgb: [w, w, w], zeigeZahlen: true }],
    eingabe: { label: "Hex-Code", platzhalter: "sechs Stellen", art: "hex" },
    erwartet: [hex],
    tafel: "hex",
  };
}

export const FARB3_EINTRAEGE: readonly WeitererGenerator[] = [
  { id: "rg1-drei-bit-pixel", format: "Z", kompetenz: "RG1", station: STATION, titel: "Drei Bit für ein Pixel", generator: rg1DreiBitPixel, reihenfolge: -1 },
  { id: WIE_VIELE_ID, format: "T", kompetenz: "RG1", station: STATION, titel: "Wie viele Farben gibt es?", generator: rg1WieVieleFarben, reihenfolge: 5.5 },
  { id: GRAU_ID, format: "T", kompetenz: "RG3", station: STATION, titel: "Grau als Hex-Code", generator: rg3GrauAlsHex, reihenfolge: 5.5 },
];

