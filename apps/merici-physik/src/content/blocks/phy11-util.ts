// Hilfen für die Übungen von Physik Jahrgang 11 (phy11-kin.ts, phy11-dyn.ts, phy11-emech.ts): Zufallswahl, Block aus drei Stufen bauen,
// Rechenschema (ggfra) und Auswahlfragen aus einer Liste. Die Zahlen rechnen immer die Formate (ggfra.ts, si.ts), nicht die Generatoren.
import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { ggfra, type GgfraGroesse, type GgfraSpec } from "../physik/ggfra";
import { step as formatStep, uMath, wahl as formatWahl, zahlText, zg, type Aufgabe, type Falsch } from "../physik/formatkit";

export { zg };
import { gleichungMath, groesseMath, symbolLatex } from "../physik/formelLatex";
import { umrechnenErgebnis } from "../physik/rechenformate";
import { shuffled } from "./util-common";

export { shuffled };
export type Gen = ReturnType<BlockDef["generate"]>;
export type Hilfsmittel = Partial<Record<Level, "none" | "wtr" | "cas">>;

/** Entwicklungslauf (Selbsttest, Dump, Vite-Dev): Hinweise für Autor:innen, im Betrieb still */
const ENTWICKLUNG = Boolean(
  (import.meta as { env?: { DEV?: boolean } }).env?.DEV
  ?? (typeof process !== "undefined" && process.env["NODE_ENV"] !== "production"),
);

/** ganze Zahl von min bis max (einschließlich), auf Vielfache von step */
export const between = (rng: Rng, min: number, max: number, step = 1): number => min + step * Math.floor(rng() * (Math.floor((max - min) / step) + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!;
export function sample<T>(rng: Rng, items: readonly T[], n: number): T[] { return shuffled(rng, items).slice(0, n); }
/** auf gültige Ziffern gerundet */
export const rund = (n: number, stellen = 4) => Number(n.toPrecision(stellen));

/** Die ersten Zufallszahlen aufeinanderfolgender Startwerte hängen zusammen: einige verwerfen */
const WARM = 13;

/** Block aus einem Erzeuger je Stufe (1, 2, 3); Hilfsmittel je Stufe (ohne Eintrag: ohne Taschenrechner) */
export function block(id: string, erzeuge: (level: Level, rng: Rng) => Gen, tools?: Hilfsmittel): BlockDef {
  return {
    id, levels: [1, 2, 3],
    generate: (level, rng) => { for (let i = 0; i < WARM; i++) rng(); return erzeuge(level, rng); },
    ...(tools ? { tools } : {}),
  };
}

export const aus = (a: Aufgabe, kontext?: string): Gen => ({ intro: a.intro, steps: a.steps, ...(kontext ? { context: kontext } : {}) });

// ---------------------------------------------------------------------------
// Rechenschema

/** Größe für „Gegeben“ */
export const G = (symbol: string, name: string, wert: number, einheit: string): GgfraGroesse => ({ symbol, name, wert, einheit });

export type GgfraFalsch = GgfraSpec["formel"]["falsche"];
type Falsche = GgfraFalsch;
/** Formel des Schemas: gleichung "s = v · t", rechts "v*t", alle Zeichen, umgestellt nach der gesuchten Größe (fehlt, wenn die gesuchte Größe links steht) */
export function F(gleichung: string, rechts: string, symbols: string[], falsche: Falsche, umgestellt?: string, hinweis?: string): GgfraSpec["formel"] {
  const gesetzt = falsche.map((f) => (typeof f === "string" ? f : { ...f, grund: mathify(f.grund) }));
  return { gleichung, links: gleichung.split("=")[0]!.trim(), rechts, symbols, falsche: gesetzt, ...(umgestellt ? { umgestellt } : {}), ...(hinweis ? { hinweis: mathify(hinweis) } : {}) };
}

export interface Rechnung {
  kontext: string;
  aufgabe: string;
  gegeben: GgfraGroesse[];
  /** Zeichen, Name, Einheit (Ergebnis), weitere Einheiten der Leiste; exakt = genau diese Einheit verlangt */
  gesucht: [symbol: string, name: string, einheit: string] | [symbol: string, name: string, einheit: string, extra: { units?: string[]; exakt?: boolean; stellen?: number }];
  formel: GgfraSpec["formel"];
  antwort: string;
  /** Einsetzen und Ausrechnen in einem Schritt (Standard: an ab Stufe 2) */
  zusammen?: boolean;
  /** Antwortsatz-Schritt mit vier Sätzen (Standard: Stufe 1 an) */
  antwortsatz?: boolean;
  /** Gegebene Größen vor dem Rechnen umrechnen (Standard: an) */
  umrechnen?: boolean;
  /** typische Umstellfehler als Term in Tastatur-Schreibweise, Zahlen werden eingesetzt */
  termFehler?: { term: string; message: string }[];
  /** Tipp für den Rechenschritt (ohne Angabe aus der Form abgeleitet) */
  tipp?: string;
}

/** Rechenschema (ggfra) aus einer Beschreibung */
export function rechne(r: Rechnung, stufe: Level, rng: Rng): Gen {
  const [symbol, name, einheit, extra] = r.gesucht.length === 4 ? r.gesucht : [...r.gesucht, {}] as const;
  const a = ggfra({
    aufgabe: mathify(r.aufgabe), stufe, gegeben: r.gegeben,
    gesucht: { symbol, name, einheit, ...(extra.exakt ? { unitMode: "exact" as const } : {}), ...(extra.units ? { units: extra.units } : {}), ...(extra.stellen ? { stellen: extra.stellen } : {}) },
    formel: r.formel, antwort: mathify(r.antwort),
    ...(r.zusammen === undefined ? {} : { zusammen: r.zusammen }),
    ...(r.antwortsatz === undefined ? {} : { antwortsatz: r.antwortsatz }),
    ...(r.umrechnen === undefined ? {} : { umrechnen: r.umrechnen }),
    ...(r.termFehler ? { termFehler: r.termFehler.map((f) => ({ term: f.term, message: mathify(f.message) })) } : {}),
    ...(r.tipp ? { tipp: mathify(r.tipp) } : {}),
  }, rng);
  return { intro: a.intro, steps: a.steps, context: r.kontext };
}

// ---------------------------------------------------------------------------
// Auswahlfragen aus einer Liste

export interface Frage {
  kontext?: string;
  /** Situation über der Frage (kann leer sein) */
  situation?: string;
  frage: string;
  richtig: string;
  falsche: Falsch[];
  hinweis: string;
  erklaerung: string;
  /** wie viele falsche Antworten gezeigt werden (Standard 3) */
  anzahl?: number;
}

/** Im Entwicklungslauf gemeldete Fragen ohne Grund (je Frage einmal) */
const ohneGrundGemeldet = new Set<string>();
let ohneGrundAusgabeGeplant = false;

/** Sammelt im Entwicklungslauf falsche Optionen, die nur als Text ohne Grund vorliegen (Leitlinie 23).
 *  Ausgegeben wird eine Sammelzeile beim Beenden, nicht eine Zeile je Frage. */
function meldeOhneGrund(f: Frage): void {
  if (!ENTWICKLUNG) return;
  const ohneGrund = f.falsche.filter((x) => typeof x === "string");
  if (!ohneGrund.length || ohneGrundGemeldet.has(f.frage)) return;
  ohneGrundGemeldet.add(f.frage);
  if (ohneGrundAusgabeGeplant) return;
  ohneGrundAusgabeGeplant = true;
  if (typeof process !== "undefined" && process.once) {
    process.once("exit", () => {
      const liste = [...ohneGrundGemeldet];
      if (!liste.length) return;
      const beispiele = liste.slice(0, 3).map((t) => `„${t.slice(0, 80)}“`).join(", ");
      console.warn(`frage: ${liste.length} Frage(n) mit falschen Optionen ohne Grund (Leitlinie 23). Beispiele: ${beispiele}${liste.length > 3 ? ", …" : ""}`);
    });
  }
}

/** Eine Frage aus der Liste als Auswahlaufgabe; die falschen Antworten werden gemischt und auf `anzahl` gekürzt */
export function frage(pool: readonly Frage[], rng: Rng): Gen {
  const f = pick(rng, pool);
  meldeOhneGrund(f);
  const falsche = sample(rng, f.falsche, f.anzahl ?? 3).map((x) => (typeof x === "string" ? mathify(x) : { ...x, text: mathify(x.text), grund: mathify(x.grund) }));
  return {
    intro: f.situation ? text(f.situation) : [],
    steps: [schritt(f.frage, [wahl(rng, mathify(f.richtig), falsche)], f.hinweis, f.erklaerung)],
    ...(f.kontext ? { context: f.kontext } : {}),
  };
}

// ---------------------------------------------------------------------------
// Formelzeichen im Text: kursiv und als Formel gesetzt

/** Formel gesetzt: fm("h = ½ · g · t²") */
export const fm = (gleichung: string, symbols: readonly string[] = []) => gleichungMath(gleichung, symbols);
/** Formelzeichen gesetzt: sy("v₀") */
export const sy = (symbol: string) => `$${symbolLatex(symbol)}$`;

const HOCH: Record<string, string> = { "²": "2", "³": "3" };
const GRIECH: Record<string, string> = { "ω": "\\omega", "φ": "\\varphi", "α": "\\alpha", "μ": "\\mu" };
/** schon gesetzte Formeln ($…$) und Schlüssel-Markierungen (¤…¤, siehe markup.ts) bleiben unangetastet */
const GESETZT = /(\$[^$]*\$|¤[^¤]*¤)/;
const ausserhalbMathe = (part: string, bearbeite: (text: string) => string): string =>
  part.split(GESETZT).map((teil, i) => (i % 2 ? teil : bearbeite(teil))).join("");
/** Formelzeichen im Text als Formel setzen: Zeichen mit Index (v₁, F_G, a_Z), Δ-Größen (Δv) und einzelne Zeichen (v, a, g, t, F, T); Vorhandenes in $…$ bleibt, Einheiten hinter Zahlen bleiben */
export function mathify(text: string): string {
  const stufe0 = text.split(GESETZT).map((part, i) => (i % 2 ? part : einheiten(part))).join("");
  const stufe1 = stufe0.split(GESETZT).map((part, i) => (i % 2 ? part : gleichungen(part))).join("");
  const stufe2 = stufe1.split(GESETZT).map((part, i) => (i % 2 ? part : setze(part))).join("");
  // Rechnung nach einem Doppelpunkt: in eigene Zeile
  return stufe2.replace(/:[ ]+(\$[^$\n]*=[^$\n]*\$)/g, ":\n$1");
}
const EINHEIT = /(?<![\p{L}\d\\])(\d+(?:,\d+)?)\s?(m\/s²|m\/s|km\/h|rad\/s|kg|km|min|Hz|N|J|W|m|s|h|°)(?![\p{L}\d²³])/gu;
/** Zahl mit Einheit im Text ("20 m/s") als Größe setzen */
function einheiten(part: string): string {
  return part.replace(EINHEIT, (_m, zahl: string, einheit: string) => groesseMath(zahl, einheit));
}
const TOKEN = String.raw`(?:Δ?[A-Za-zωαφπ](?:[₀-₉]+|_[A-Za-z0-9]+)?|\d+(?:,\d+)?π?|½)[²³]?`;
const ATOM = String.raw`(?:√?\(*${TOKEN}\)*[²³]?)`;
const LAUF = new RegExp(String.raw`(?<![\p{L}\d\\])${ATOM}(?:\s*[=·:+−]\s*${ATOM})+(?![\p{L}\d])`, "gu");
/** Gleichungen und Terme aus Zeichen im Text ("h = ½ · g · t²") als Formel setzen */
function gleichungen(part: string): string {
  return part.replace(LAUF, (m) => {
    const offen = (m.match(/\(/g) ?? []).length - (m.match(/\)/g) ?? []).length;
    if (offen !== 0 || /^\d[\d,\s]*[+−·:]\s*\d[\d,\s]*$/.test(m)) return m;
    const zeichen = [...(m.match(/Δ?[A-Za-zωαφ](?:[₀-₉]+|_[A-Za-z0-9]+)?/gu) ?? [])].filter((z) => z.length > 1);
    return gleichungMath(m, zeichen);
  });
}
function setze(part: string): string {
  let out = ausserhalbMathe(part, (text) => text.replace(/(?<![\p{L}\d\\])(Δ?[A-Za-zα-ωΩ](?:[₀-₉]+|_[A-Za-z0-9]+))(?![\p{L}\d])/gu, (m) => `$${symbolLatex(m)}$`));
  out = ausserhalbMathe(out, (text) => text.replace(/(?<![\p{L}\d\\$])Δ([A-Za-z])(?![\p{L}\d_{])/gu, (_, c: string) => `$\\Delta ${c}$`));
  out = ausserhalbMathe(out, (text) => text.replace(/(^|[^\p{L}\d$\\{}_^])([vBatghrfFTdxyADEIUPQWωφαμ])([²³]?)(?![\p{L}\d_₀-₉])/gu, (m, vor: string, z: string, hoch: string, pos: number, ganz: string) => {
    const davor = ganz.slice(0, pos + vor.length);
    if (/\d\s*$/.test(davor)) return m;
    const zeichen = `${GRIECH[z] ?? z}${hoch ? `^{${HOCH[hoch]}}` : ""}`;
    // B stand bisher als Klartext im Fingerabdruck: mit ¤…¤ bleibt er dort Klartext, angezeigt wird er als Formel
    return `${vor}${z === "B" ? `¤${zeichen}¤` : `$${zeichen}$`}`;
  }));
  return out;
}

export const text = (...parts: string[]): Content[] => [{ t: "text", parts: parts.map(mathify) }];
/** Schritt mit gesetzten Formelzeichen in Anweisung, Tipp und Lösungsweg */
export const schritt = (instruction: string, content: Content[], hint: string, explanation: string, extra: Partial<Step> = {}): Step => formatStep(mathify(instruction), content, mathify(hint), mathify(explanation), extra);
export const wahl = formatWahl;

// ---------------------------------------------------------------------------
// Faktoren („Was passiert mit …, wenn …?“)

/** „verdoppelt sich“, „wird auf ein Drittel kleiner“ …: Faktor als Satzteil (nur für die Faktoren 1/9 bis 9 und gebräuchliche Brüche) */
export function faktorText(f: number): string {
  const ganz: Record<number, string> = { 1: "bleibt gleich", 2: "verdoppelt sich", 3: "verdreifacht sich", 4: "vervierfacht sich", 6: "wird sechsmal so groß", 8: "wird achtmal so groß", 9: "wird neunmal so groß", 16: "wird sechzehnmal so groß" };
  if (ganz[f]) return ganz[f]!;
  const bruch: Record<string, string> = { "0.5": "halbiert sich", "0.3333": "sinkt auf ein Drittel", "0.25": "sinkt auf ein Viertel", "0.1111": "sinkt auf ein Neuntel", "0.125": "sinkt auf ein Achtel", "0.0625": "sinkt auf ein Sechzehntel", "0.6667": "sinkt auf zwei Drittel", "1.5": "wird anderthalbmal so groß", "2.25": "wird 2,25-mal so groß" };
  const t = bruch[String(Number(f.toFixed(4)))];
  if (t) return t;
  if (Number.isInteger(f) && f > 1) return `wird ${f}-mal so groß`;
  throw new Error(`faktorText: Faktor ${f} nicht vorgesehen`);
}

export interface Zusammenhang {
  kontext: string;
  /** Satz mit {k} für die Änderung der Ursache; k ist der Faktor */
  ursache: (k: string) => string;
  /** Frage nach der Wirkung, z. B. „Was passiert mit der Beschleunigung?“ */
  wirkung: string;
  /** Hochzahl: Wirkung ∝ Ursache^p (p = 1, 2, −1, −2); oder f: Faktor der Wirkung zum Faktor k der Ursache (mehrere Größen ändern sich) */
  p?: number;
  f?: (k: number) => number;
  /** Faktoren, die für die Ursache vorkommen dürfen */
  ks?: number[];
  hinweis: string;
  erklaerung: (k: number, f: number) => string;
}

/** Faktor als Zahl mit deutschem Komma */
const faktorZahl = (f: number) => zahlText(rund(f, 4));
/** Zahlen außerhalb von $…$ mit deutschem Komma: „Faktor 0,5“ statt „Faktor 0.5“ */
const kommaZahlen = (text: string) => ausserhalbMathe(text, (teil) => teil.replace(/(\d)\.(\d)/g, "$1,$2"));

/** Grund für eine falsche Faktoroption: nennt die gewählte Option und den Denkfehler (Leitlinien 23 und 26) */
function faktorGrund(x: number, k: number, p?: number, f?: number): string {
  const gewaehlt = `„${faktorText(x)}“`;
  if (x === 1) return `${gewaehlt} hieße, die Wirkung bleibt unverändert. Die Ursache ändert sich aber.`;
  // ohne Hochzahl (Funktion f): aus dem Faktor der Wirkung erschließen, ob es doch eine einfache Hochzahl ist (z. B. a ∝ F bei gleicher Masse)
  if (p === undefined && f !== undefined && f > 0 && k !== 1) {
    const pe = Math.log(f) / Math.log(k);
    if (Math.abs(pe - Math.round(pe)) < 1e-6 && Math.round(pe) !== 0) p = Math.round(pe);
  }
  if (p === undefined) return `${gewaehlt} passt nicht. Rechne die Faktoren aller Größen, die sich ändern, zusammen.`;
  const quadrat = x === rund(k * k, 6) || x === rund(1 / (k * k), 6);
  const kehrwert = x === rund(1 / k, 6) || x === rund(1 / (k * k), 6);
  const hochzahl = p === 1 ? "im gleichen Verhältnis wie die Ursache"
    : p === -1 ? "umgekehrt zur Ursache"
    : p === 2 ? "mit dem Quadrat der Ursache"
    : p === -2 ? "umgekehrt zum Quadrat der Ursache"
    : `mit der Hochzahl ${p}`;
  if (x === rund(k, 6) && p !== 1) return `${gewaehlt} entsteht, wenn sich die Wirkung im gleichen Verhältnis wie die Ursache ändert. Die Wirkung ändert sich aber ${hochzahl}.`;
  if (quadrat && kehrwert) return `${gewaehlt} entsteht, wenn du quadrierst und den Kehrwert nimmst. Die Wirkung ändert sich aber ${hochzahl}.`;
  if (quadrat) return `${gewaehlt} entsteht, wenn du quadrierst. Die Wirkung ändert sich aber ${hochzahl}.`;
  if (kehrwert) return `${gewaehlt} entsteht, wenn du den Kehrwert nimmst. Die Wirkung ändert sich aber ${hochzahl}.`;
  return `${gewaehlt} lässt die Hochzahl außer Acht. Die Wirkung ändert sich aber ${hochzahl}.`;
}

/** Aufgabe zu einem Je-desto-Zusammenhang: der Faktor der Ursache wird gewürfelt, die Wirkung rechnet die Funktion (k hoch p) */
export function faktorFrage(pool: readonly Zusammenhang[], rng: Rng, stufe?: Level): Gen {
  void stufe;
  const z = pick(rng, pool);
  const k = pick(rng, z.ks ?? [2, 3, 4]);
  const f = rund(z.f ? z.f(k) : k ** (z.p ?? 1), 6);
  // Distraktoren aus k, 1/k, k², 1/k² und 1 (Leitlinie 26), nie eine feste Liste
  const kandidaten = [...new Set([k, 1 / k, k * k, 1 / (k * k), 1].map((x) => rund(x, 6)))].filter((x) => x !== f);
  const richtig = faktorText(f);
  // faktorText kennt nur gebräuchliche Faktoren: unbekannte Distraktoren fallen weg statt die Aufgabe zu sprengen
  const falsche = sample(rng, kandidaten.flatMap((x) => {
    try {
      const text = faktorText(x);
      return text === richtig ? [] : [{ text, grund: faktorGrund(x, k, z.p, f) }];
    } catch { return []; }
  }), 3);
  const kText = k >= 1 ? (k === 2 ? "verdoppelt" : k === 3 ? "verdreifacht" : k === 4 ? "vervierfacht" : `${faktorZahl(k)}-fach vergrößert`) : "halbiert";
  // Die Erklärung nennt den gewürfelten Faktor. Feste Erklärungen können einen anderen Faktor nennen als gewürfelt;
  // dann trägt die allgemeine Begründung aus dem Tipp die Erklärung.
  const erklaerung = kommaZahlen(z.erklaerung(k, f));
  const pruef = erklaerung.replace(/\{,\}/g, ",");
  const nenntFaktor = /Faktor/i.test(pruef) && (pruef.includes(faktorZahl(f)) || pruef.includes(String(f)));
  const zusatz = `Die Wirkung ${faktorText(f)} (Faktor ${faktorZahl(f)}).`;
  const mitFaktor = nenntFaktor ? erklaerung : z.p === undefined ? `${erklaerung} ${zusatz}` : `${z.hinweis} ${zusatz}`;
  return {
    intro: [],
    steps: [schritt(`${z.ursache(kText)} ${z.wirkung}`, [wahl(rng, richtig, falsche)], z.hinweis, mitFaktor)],
    context: z.kontext,
  };
}

// ---------------------------------------------------------------------------
// Einheiten vor dem Quadrieren umrechnen

/** Vorab-Schritt „Rechne in die SI-Einheit um“ für Aufgaben, in denen die Größe später quadriert wird (km/h in m/s): das Schema rechnet danach mit dem umgerechneten Wert */
export function vorabUmrechnen(eintraege: { symbol: string; wert: number; von: string; nach: string }[]): Step {
  const inhalt: Content[] = eintraege.map((e) => ({
    t: "groesse",
    draw: { gap: "groesse", answer: umrechnenErgebnis(e), unit: e.nach, unitMode: "exact", label: `${symbolLatexMath(e.symbol)} =$`, units: [e.nach, e.von, "s", "m"] },
  }));
  const zeilen = eintraege.map((e) => `${zg(e.wert, e.von, e.symbol)} = ${zg(umrechnenErgebnis(e), e.nach)}`).join("\n");
  return formatStep(
    eintraege.length === 1 ? `Rechne ${zg(eintraege[0]!.wert, eintraege[0]!.von)} in ${uMath(eintraege[0]!.nach)} um, bevor du weiterrechnest.` : "Rechne beide Geschwindigkeiten in $\\mathsf{\\frac{m}{s}}$ um, bevor du weiterrechnest.",
    inhalt,
    "Eine Geschwindigkeit in km/h wird durch 3,6 geteilt: 1 km sind 1000 m und 1 h sind 3600 s.",
    zeilen,
  );
}
const symbolLatexMath = (symbol: string) => `$${symbolLatex(symbol)}`;
