// TEST, Variante B „Bausteine“: eine Einheit als Liste von Bausteinen oben und unten, hin und zurück als Text für si.ts.
// Ohne React und CSS, damit sich prüfen lässt, dass jede Einheit baubar ist. Nichts hier hängt von der Aufgabe ab.

export interface Baustein { vorsatz: string; basis: string; hoch: 1 | 2 | 3 }
export interface Bau { oben: Baustein[]; unten: Baustein[]; bruch: boolean }
export type Seite = "oben" | "unten";

export const LEER: Bau = { oben: [], unten: [], bruch: false };

export const VORSAETZE: { z: string; name: string }[] = [
  { z: "f", name: "Femto" }, { z: "p", name: "Piko" }, { z: "n", name: "Nano" }, { z: "µ", name: "Mikro" }, { z: "m", name: "Milli" }, { z: "c", name: "Zenti" },
  { z: "d", name: "Dezi" }, { z: "h", name: "Hekto" }, { z: "k", name: "Kilo" }, { z: "M", name: "Mega" }, { z: "G", name: "Giga" },
];

interface Basis { z: string; name: string; vorsatz: boolean }
const b = (z: string, name: string, vorsatz = true): Basis => ({ z, name, vorsatz });

/** Reihenfolge so, dass auf dem Tablet fünf Zeilen reichen (Vorsätze, dann je zwei kurze Gruppen oder eine lange) */
export const GRUPPEN: { titel: string; basen: Basis[] }[] = [
  { titel: "Raum und Zeit", basen: [b("m", "Meter"), b("L", "Liter"), b("s", "Sekunde"), b("min", "Minute", false), b("h", "Stunde", false), b("d", "Tag", false), b("a", "Jahr", false)] },
  { titel: "Sonstige", basen: [b("%", "Prozent", false), b("°", "Grad", false), b("rad", "Radiant", false), b("mol", "Mol"), b("u", "atomare Masseneinheit", false)] },
  { titel: "Bewegung und Kraft", basen: [b("g", "Gramm"), b("t", "Tonne", false), b("N", "Newton"), b("Pa", "Pascal"), b("bar", "Bar"), b("J", "Joule"), b("eV", "Elektronenvolt"), b("W", "Watt"), b("Hz", "Hertz")] },
  { titel: "Elektrik", basen: [b("A", "Ampere"), b("V", "Volt"), b("Ω", "Ohm"), b("C", "Coulomb"), b("F", "Farad"), b("H", "Henry"), b("T", "Tesla"), b("Wb", "Weber")] },
  { titel: "Wärme und Strahlung", basen: [b("K", "Kelvin"), b("°C", "Grad Celsius", false), b("Bq", "Becquerel"), b("Sv", "Sievert"), b("Gy", "Gray"), b("lx", "Lux"), b("cd", "Candela", false)] },
];

const BASEN = new Map(GRUPPEN.flatMap((g) => g.basen).map((x) => [x.z, x]));
const HOCH = ["", "", "²", "³"] as const;

export const bausteinText = (x: Baustein) => x.vorsatz + x.basis + HOCH[x.hoch];

/** Wh, kWh, Ah, mAh stehen ohne Malpunkt zusammen */
const ohnePunkt = (vor: Baustein, nach: Baustein) => (vor.basis === "W" || vor.basis === "A") && vor.hoch === 1 && nach.basis === "h" && !nach.vorsatz && nach.hoch === 1;

/** Bausteine einer Seite in Gruppen, die ohne Malpunkt zusammenstehen */
export function verbunden(liste: readonly Baustein[]): string {
  return liste.map((x, i) => (i === 0 ? "" : ohnePunkt(liste[i - 1]!, x) ? "" : "·") + bausteinText(x)).join("");
}
export const brauchtPunkt = (liste: readonly Baustein[], i: number) => i > 0 && !ohnePunkt(liste[i - 1]!, liste[i]!);

/** Text, wie si.ts ihn liest. Leerer Nenner wird „?“ (unbekannt, kostet keinen Versuch), nur Nenner wird „1/…“. */
export function bauText({ oben, unten, bruch }: Bau): string {
  if (!bruch) return verbunden(oben);
  if (!unten.length) return oben.length ? `${verbunden(oben)}/?` : "";
  return `${oben.length ? verbunden(oben) : "1"}/${unten.length > 1 ? `(${verbunden(unten)})` : verbunden(unten)}`;
}

function einer(zeichen: string): Baustein[] {
  const m = /^(.*?)(?:(²|\^2)|(³|\^3))?$/.exec(zeichen)!;
  const sym = m[1]!;
  const hoch = m[2] ? 2 : m[3] ? 3 : 1;
  const zerlegt = (s: string): Baustein | null => {
    if (BASEN.has(s)) return { vorsatz: "", basis: s, hoch: 1 };
    const vorsatz = s[0]!;
    return VORSAETZE.some((v) => v.z === vorsatz) && BASEN.get(s.slice(1))?.vorsatz ? { vorsatz, basis: s.slice(1), hoch: 1 } : null;
  };
  const ganz = zerlegt(sym);
  if (ganz) return [{ ...ganz, hoch }];
  // „kWh“, „mAh“
  const kopf = /^.?[WA]h$/.test(sym) ? zerlegt(sym.slice(0, -1)) : null;
  if (kopf) return [kopf, { vorsatz: "", basis: "h", hoch }];
  // Unbekanntes bleibt als ein Baustein stehen und geht nicht verloren
  return [{ vorsatz: "", basis: sym, hoch }];
}

const seite = (text: string): Baustein[] => text.trim().replace(/^\((.*)\)$/, "$1").split(/\s*[·*⋅]\s*|\s+/).filter((t) => t && t !== "1" && t !== "?").flatMap(einer);

export function textBau(text: string): Bau {
  const s = text.trim();
  const strich = s.indexOf("/");
  return strich < 0 ? { oben: seite(s), unten: [], bruch: false } : { oben: seite(s.slice(0, strich)), unten: seite(s.slice(strich + 1)), bruch: true };
}

function gesprochenBaustein(x: Baustein): string {
  const name = BASEN.get(x.basis)?.name ?? x.basis;
  const v = VORSAETZE.find((y) => y.z === x.vorsatz)?.name;
  const ganz = v ? v + name.toLowerCase() : name;
  if (x.hoch === 1) return ganz;
  if (x.basis === "m") return (x.hoch === 2 ? "Quadrat" : "Kubik") + ganz.toLowerCase();
  return `${ganz} hoch ${x.hoch === 2 ? "zwei" : "drei"}`;
}
const gesprochenSeite = (liste: readonly Baustein[]) => liste.map((x, i) => (i === 0 ? "" : brauchtPunkt(liste, i) ? " mal " : "") + (brauchtPunkt(liste, i) || i === 0 ? gesprochenBaustein(x) : "stunde")).join("");
export const bausteinName = gesprochenBaustein;

/** für Bildschirmleser, Bruch als „pro“ */
export function bauName({ oben, unten, bruch }: Bau): string {
  if (!bruch) return gesprochenSeite(oben) || "noch keine";
  return `${gesprochenSeite(oben) || (unten.length ? "eins" : "noch nichts")} pro ${gesprochenSeite(unten) || "noch nichts"}`;
}
