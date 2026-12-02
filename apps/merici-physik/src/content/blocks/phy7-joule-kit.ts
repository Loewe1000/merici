// Gemeinsame Bausteine für Physik 7, Abschnitte 1.6 (Joule) und 1.7 (Nahrung): Zahlen und Einheiten gesetzt, Größenordnungen aus dem Alltag,
// Energieleiter als Zeichnung, Fehlerhinweise für Zahlenfelder. Keine eigenen Aufgaben. Kein kWh, kein kcal im Rechnen (Jg 7).
import { einheitTex } from "../physik/formelLatex";
import type { Content, Mistake, NumberGap, Rng, SketchContent, SketchItem } from "../types";
import { zahlGap } from "../physik/formatkit";

/** Zahl in deutscher Schreibweise für eine Formel: Komma als {,}, ab fünf Stellen Gruppen mit schmalem Abstand */
export function zahlMath(n: number): string {
  const r = Number(n.toPrecision(10));
  const [ganz, nach] = r.toFixed(10).replace(/0+$/, "").replace(/\.$/, "").split(".") as [string, string | undefined];
  const g = ganz.length >= 5 ? ganz.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") : ganz;
  return nach ? `${g}{,}${nach}` : g;
}

/** Größe mit Einheit gesetzt: gj(40000, "J") → 40 000 J; Einheiten aufrecht */
export const gj = (n: number, unit = "J"): string => `$${zahlMath(n)}\\,${einheitTex(unit)}$`;

/** Zahl als Text (für Kärtchen und Zeichnungen): Komma, ab fünf Stellen Gruppen mit geschütztem Leerzeichen */
export function zahlText(n: number): string {
  const r = Number(n.toPrecision(10));
  const [ganz, nach] = r.toFixed(10).replace(/0+$/, "").replace(/\.$/, "").split(".") as [string, string | undefined];
  const g = ganz.length >= 5 ? ganz.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : ganz;
  return nach ? `${g},${nach}` : g;
}

/** Energiemenge in der passenden Einheit: 2 200 000 J → { zahl: 2.2, einheit: "MJ" }, 15 J → { zahl: 15, einheit: "J" } */
export function bestEinheit(joule: number): { zahl: number; einheit: "J" | "kJ" | "MJ" } {
  if (joule >= 1e6) return { zahl: Number((joule / 1e6).toPrecision(10)), einheit: "MJ" };
  if (joule >= 1e3) return { zahl: Number((joule / 1e3).toPrecision(10)), einheit: "kJ" };
  return { zahl: joule, einheit: "J" };
}
/** Energiemenge gesetzt in der passenden Einheit (Formel) */
export const jMath = (joule: number): string => { const b = bestEinheit(joule); return gj(b.zahl, b.einheit); };
/** Energiemenge als Text in der passenden Einheit */
export const jText = (joule: number): string => { const b = bestEinheit(joule); return `${zahlText(b.zahl)} ${b.einheit}`; };

/** Bereich einer Energiemenge: 0 = J (unter 1000 J), 1 = kJ, 2 = MJ */
export const bereichVon = (joule: number): 0 | 1 | 2 => (joule >= 1e6 ? 2 : joule >= 1e3 ? 1 : 0);
export const BEREICH_NAMEN = ["Joule (J)", "Kilojoule (kJ)", "Megajoule (MJ)"] as const;

// ---------------------------------------------------------------------------
// Größenordnungen aus dem Alltag (gerundete Richtwerte)

export interface Energiewert {
  id: string;
  /** Name als Hauptwortgruppe (Kärtchen, Auswahl): sagt, worauf sich die Energiemenge bezieht */
  name: string;
  /** Energie in Joule, auf eine Stelle gerundete Richtgröße */
  wert: number;
  /** Rückmeldung: Woher die Menge kommt, ohne den Wert zu nennen */
  was: string;
}

/**
 * Richtwerte. Höhenenergie beim Anheben: 1 kg um 1 m sind etwa 10 J. Bewegungsenergie, chemische Energie in Lebensmitteln und Akkus nach Herstellerangaben.
 * Alle Werte sind gerundet und gelten als „etwa“.
 */
export const ENERGIEWERTE: readonly Energiewert[] = [
  { id: "apfel-heben", name: "einen Apfel (100 g) 1 m hochheben", wert: 1, was: "Der Apfel bekommt Höhenenergie." },
  { id: "mehl-heben", name: "ein Päckchen Mehl (1 kg) 1 m hochheben", wert: 10, was: "Das Päckchen bekommt Höhenenergie." },
  { id: "flasche-heben", name: "eine Wasserflasche (1,5 kg) 1 m hochheben", wert: 15, was: "Die Flasche bekommt Höhenenergie." },
  { id: "stufe", name: "eine Treppenstufe (20 cm) hinaufsteigen", wert: 100, was: "Dein Körper bekommt Höhenenergie." },
  { id: "fussball", name: "ein kräftig geschossener Fußball im Flug", wert: 100, was: "Der Ball hat Bewegungsenergie." },
  { id: "streichholz", name: "ein Streichholz, das abbrennt", wert: 1000, was: "Chemische Energie wird umgewandelt." },
  { id: "fahrrad", name: "ein Fahrrad mit Kind bei mäßigem Tempo", wert: 1000, was: "Fahrrad und Kind haben Bewegungsenergie." },
  { id: "mignon", name: "eine Batterie (Typ Mignon)", wert: 10000, was: "In der Batterie ist chemische Energie gespeichert." },
  { id: "handy", name: "ein Handy-Akku, voll geladen", wert: 40000, was: "Im Akku ist chemische Energie gespeichert." },
  { id: "zucker", name: "ein Stück Würfelzucker", wert: 70000, was: "Im Zucker ist chemische Energie gespeichert." },
  { id: "tee", name: "eine Tasse Tee (200 ml) von 20 °C auf 100 °C erwärmen", wert: 70000, was: "Das Wasser bekommt thermische Energie." },
  { id: "auto", name: "ein Auto (1000 kg) bei 50 km/h", wert: 100000, was: "Das Auto hat Bewegungsenergie." },
  { id: "laptop", name: "ein Laptop-Akku, voll geladen", wert: 200000, was: "Im Akku ist chemische Energie gespeichert." },
  { id: "apfel-essen", name: "ein Apfel (150 g) zum Essen", wert: 330000, was: "Im Apfel ist chemische Energie gespeichert." },
  { id: "broetchen", name: "ein Brötchen (60 g)", wert: 660000, was: "Im Brötchen ist chemische Energie gespeichert." },
  { id: "ebike", name: "ein E-Bike-Akku, voll geladen", wert: 2000000, was: "Im Akku ist chemische Energie gespeichert." },
  { id: "schoko", name: "eine Tafel Schokolade (100 g)", wert: 2200000, was: "In der Schokolade ist chemische Energie gespeichert." },
  { id: "autobatterie", name: "eine Autobatterie, voll geladen", wert: 3000000, was: "In der Batterie ist chemische Energie gespeichert." },
  { id: "pizza", name: "eine ganze Pizza (350 g)", wert: 3500000, was: "In der Pizza ist chemische Energie gespeichert." },
  { id: "tagesbedarf", name: "der Tagesbedarf eines Kindes", wert: 9000000, was: "Das Kind braucht die Energie in der Nahrung für einen ganzen Tag." },
  { id: "holz", name: "ein Kilogramm Holz, das verbrennt", wert: 15000000, was: "Chemische Energie wird umgewandelt." },
  { id: "kohle", name: "ein Kilogramm Steinkohle, das verbrennt", wert: 30000000, was: "Chemische Energie wird umgewandelt." },
  { id: "benzin", name: "ein Liter Benzin, der verbrennt", wert: 32000000, was: "Chemische Energie wird umgewandelt." },
];

export const energiewert = (id: string): Energiewert => {
  const e = ENERGIEWERTE.find((x) => x.id === id);
  if (!e) throw new Error(`Energiewert ${id} unbekannt`);
  return e;
};

/** Zähler für „etwa“: der Rückmeldetext zu einem Eintrag */
export const etwa = (e: Energiewert): string => `${e.name.charAt(0).toUpperCase()}${e.name.slice(1)}: etwa ${jMath(e.wert)}.`;

// ---------------------------------------------------------------------------
// Energieleiter (Treppe von J über kJ bis MJ), als Tipp-Bild

/**
 * Treppe mit drei Stufen J, kJ und MJ; auf jeder Stufe ein bekanntes Beispiel (ohne die Aufgabe zu verraten: andere Beispiele als gefragt).
 * anker: bis zu je ein Eintrag je Bereich (Index 0 = J, 1 = kJ, 2 = MJ); null = Stufe ohne Beispiel.
 */
export function energieleiter(anker: (Energiewert | null)[]): SketchContent {
  const items: SketchItem[] = [];
  const breite = 4;
  const hoehen = [1.5, 3, 4.5];
  const namen = ["J", "kJ", "MJ"];
  const grenzen = ["1 J bis 999 J", "1000 J bis 999 kJ", "ab 1 MJ = 1000 kJ"];
  for (let i = 0; i < 3; i++) {
    const x = i * breite;
    items.push({ k: "rect", at: [x, 0], w: breite, h: hoehen[i]!, fill: i === 0 ? "g1" : i === 1 ? "g2" : "g3" });
    items.push({ k: "text", at: [x + breite / 2, 0.55], text: namen[i]!, bold: true });
    items.push({ k: "text", at: [x + breite / 2, 1.1], text: grenzen[i]! });
    const a = anker[i];
    if (a) {
      const kurz = a.name.replace(/\s*\(.*?\)/g, "");
      items.push({ k: "text", at: [x + breite / 2, hoehen[i]! + 0.45], text: kurz.length > 26 ? `${kurz.slice(0, 25)}…` : kurz });
      items.push({ k: "text", at: [x + breite / 2, hoehen[i]! + 1.0], text: `etwa ${jText(a.wert)}`, bold: true });
    }
  }
  return { t: "sketch", width: breite * 3, height: 6.6, items, alt: `Treppe mit drei Stufen: Joule, Kilojoule, Megajoule. ${anker.filter(Boolean).map((a) => `${a!.name}: etwa ${jText(a!.wert)}`).join(". ")}.` };
}

// ---------------------------------------------------------------------------
// Fehlerhinweise für Zahlenfelder

export interface ZahlFehler { value: number; message: string; tag: string; code: string }

/** Zahlenlücke mit Einheit J und Fehlerhinweisen; Fehlerwerte, die der Lösung gleichen, werden weggelassen */
export function jGap(answer: number, fehler: ZahlFehler[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  const mistakes: Mistake[] = fehler.filter((f) => f.value !== answer).map((f) => ({ value: f.value, message: f.message, tag: f.tag, code: f.code }));
  return zahlGap(answer, { unit: "J", ...(mistakes.length ? { mistakes } : {}), ...extra });
}

/** zwei bis drei Zahlen ohne Wiederholung, nie gleich `ausser` */
export function andere(rng: Rng, kandidaten: number[], ausser: number, n: number): number[] {
  const frei = [...new Set(kandidaten)].filter((x) => x !== ausser && x > 0);
  const out: number[] = [];
  while (out.length < n && frei.length) out.push(frei.splice(Math.floor(rng() * frei.length), 1)[0]!);
  return out;
}

export const text = (...parts: string[]): Content => ({ t: "text", parts });
