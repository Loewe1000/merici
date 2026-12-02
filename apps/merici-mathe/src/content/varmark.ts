// Namen in Matheschrift (wie im Schulbuch): Variablen, Funktionsnamen, Punkte und Punktgruppen stehen im Text so wie in
// den Formeln und Abbildungen der App – kursiv in der Formelschrift („Berechne $x$ und $y$“, „Dreieck $A'B'C'$“, „$f'(x)$“).
// Die Generatoren schreiben weiter Klartext; dieser Durchgang setzt für die Anzeige $…$ um eindeutige Stellen
// (registry.ts buildTask, NACH Fingerabdruck und Textkorrekturen: Schlüssel, Statistik und Korrektur-Regeln bleiben gleich).
//
// Regel (eindeutige Stellen, sonst bleibt Text):
// • einzelner Kleinbuchstabe (x, y, k, n …) und griechischer Buchstabe allein (nicht in Wörtern, „z. B.“, „a)“, „x-mal“).
//   Buchstaben, die auch Einheiten sind (a d g h l m s t), nur mit sicherem Hinweis: Nomen davor („Gerade g“, „Seite a“,
//   „Höhe h“), „=“ dahinter, in einer Aufzählung mit einer anderen Variablen („a, b und c“) oder als Name in einer Formel/
//   Abbildung derselben Aufgabe – nie hinter einer Zahl, hinter „in“/„Einheit“ oder neben anderen Einheiten („km und m“).
// • Großbuchstaben (A, P, ABC, A′B′C′, P₁): nur mit Beleg – als Punktname in einer Abbildung oder Name in einer Formel
//   derselben Aufgabe, mit Nomen davor („Punkt P“, „Dreieck ABC“, „Ereignis A“), „=“ dahinter oder in einer Aufzählung mit
//   einem solchen Namen. Nie nach „Spalte“, „Plan“, „Urne“, „Tarif“ … (Beschriftungen bleiben aufrecht), nie Abkürzungen.
// • Funktionswert/Punkt mit Koordinaten: „f(x)“, „f′(2)“, „N(t)“, „A(3|3)“ als Formel.
// • „x-Achse“, „y-Wert“: der Buchstabe kursiv.
// Was formulaParts im Fließtext ohnehin als Formel setzt („a = 4 m“), bleibt unberührt, ebenso $…$ und **fett**.

import { formulaParts, formulaRanges as formulaRangesRaw } from "@schule/luecken/src/content/formula";
import type { Content, Task } from "./types";

// Zwischenspeicher (nur Tempo, gleiche Ausgabe): formulaRanges ist eine reine Funktion des Textes und kostet den größten
// Teil der Zeit; Fassungen einer Aufgabe (methods.ts) und beide Durchgänge von markTask sehen weitgehend dieselben Texte.
// Begrenzt: bei Überlauf einfach leeren. Ergebnisse werden nur gelesen, nie verändert.
const CACHE_LIMIT = 20000;
const rangeCache = [new Map<string, [number, number][]>(), new Map<string, [number, number][]>()];
function formulaRanges(text: string, lenient = false): [number, number][] {
  const cache = rangeCache[lenient ? 1 : 0];
  let hit = cache.get(text);
  if (!hit) { if (cache.size >= CACHE_LIMIT) cache.clear(); hit = formulaRangesRaw(text, lenient); cache.set(text, hit); }
  return hit;
}

const GREEK_TEX: Record<string, string> = {
  α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\varepsilon", η: "\\eta", θ: "\\theta", λ: "\\lambda", μ: "\\mu",
  π: "\\pi", ρ: "\\rho", σ: "\\sigma", τ: "\\tau", φ: "\\varphi", ϕ: "\\varphi", ω: "\\omega", ψ: "\\psi", χ: "\\chi", ξ: "\\xi", ν: "\\nu", κ: "\\kappa", ζ: "\\zeta",
};
const SUBS = "₀₁₂₃₄₅₆₇₈₉";
/** Kleinbuchstaben, die auch Einheiten sind (Ar, Tag, Gramm, Stunde, Liter, Meter, Sekunde, Tonne) */
export const UNIT_LETTERS = new Set(["a", "d", "g", "h", "l", "m", "s", "t"]);
const UNITS = "mm|cm|dm|km|m|µm|ha|a|ml|cl|dl|hl|l|ℓ|mg|kg|g|t|min|h|s|ms|d|€|ct";
/** Einheiten aus mehreren Buchstaben (eindeutig keine Namen) – Nachbarn in „km und m“, „t und kg“ */
const UNITS2 = "mm|cm|dm|km|µm|ha|ml|cl|dl|hl|mg|kg|min|ms|ct|€";

/** Nomen vor einem Kleinbuchstaben, die ihn als Namen ausweisen */
const CUE_LOWER = new RegExp(String.raw`(?:^|[^\p{L}])(?:Geraden?|Strecken?|Seiten?|Grundseite|Seitenlängen?|Kanten?|Linien?|Sehnen?|Tangenten?|Sekanten?|Passanten?|Normalen?|Variablen?|Parametern?|Parameters|Höhen?|Längen?|Radius|Durchmesser|Funktion(?:en)?|Funktionen|Graphen?(?: von| zu)?|Schaubild(?: von)?|Kathete|Katheten|Hypotenuse|Achsen?|Spiegelachse|Symmetrieachse|Drehachse|Schenkel|Faktor|Streckfaktor|Kreis(?:es)?|Kreisbogen|Bogens?|Zahlen?|Stelle|Exponenten?|Basis|Koeffizienten?|Terms?|Werte?(?: von| für)|Wertes von|Ebenen?|Folge|Gleichung|Abstand|Mittelsenkrechte|Winkelhalbierende|Seitenhalbierende|Tangente|Strahl|Halbgerade|Vektors?|Vektoren)\s+$`, "u");
/** Nomen vor Großbuchstaben: Punkte, Figuren, Ereignisse */
const CUE_UPPER = new RegExp(String.raw`(?:^|[^\p{L}])(?:Punkte?n?|Punkts|Eckpunkte?n?|Ecken?|Mittelpunkt(?:es|s)?|Schnittpunkte?n?|Scheitel(?:punkt)?s?|Fußpunkt|Lotfußpunkt|Berührpunkt|Hochpunkt|Tiefpunkt|Wendepunkt|Sattelpunkt|Extrempunkt|Bildpunkte?|Spiegelpunkt|Drehzentrum|Zentrum|Streckzentrum|Ereignis(?:se|ses)?|Gegenereignis|Zufallsgröße|Zufallsvariable|Dreiecke?s?|Vierecke?s?|Vielecke?s?|Fünfecke?s?|Sechsecke?s?|Rechtecke?s?|Quadrate?s?|Parallelogramme?s?|Trapeze?s?|Rauten?|Drachen|Drachenvierecke?s?|Strecken?|Seiten?|Geraden?|Halbgeraden?|Strahl|Diagonalen?|Pyramiden?|Prismas?|Quaders?|Tetraeders?|Ebenen?|Winkel(?:s)?|Kanten?|Flächen?|Kreis(?:es)? um|Kreise um|Kreisbogen um|Bogen um|Winkel bei|Winkelscheitel|Ursprung)\s+$`, "u");
/** Wörter davor, hinter denen ein Großbuchstabe eine Beschriftung ist (bleibt aufrecht) */
export const LABEL_BEFORE = new RegExp(String.raw`(?:^|[^\p{L}])(?:Spalten?|Zeilen?|Planquadrate?s?|Feld(?:er)?|Note|Plan|Typ|Gruppen?|Klassen?|Variante|Antwort|Option|Tabelle|Liste|Karten?|Team|Urnen?|Glücksrad|Rad|Tarife?s?|Angebote?s?|Firma|Anbieter|Sorten?|Spieler(?:in)?|Weg|Route|Strategie|Methode|Fall|Bild|Abbildung|Figur(?:en)?|Körper|Netz|Laden|Geschäft|Haus|Gebäude|Schule|Stadt|Ort|Dorf|Insel|Station|Haltestelle|Maschine|Kurs|Vitamin|Blutgruppe|Größe|Format|Modell|Version|Produkt|Paket|Fahrzeug|Auto|Zug|Bus|Linie|Gleis|Box|Kiste|Beutel|Säule|Würfel|Münze|Kandidat(?:in)?|Partei|Verein|Mannschaft|Kategorie|Stufe|Niveau|Abschnitt|Teil|Aufgabe|Satz|Regel|Bereich|Zone|Halle|Raum|Saal|Block|Reihe|Sektor|Feld)\s+$`, "u");
/** Großbuchstaben-Gruppen, die Abkürzungen/Wörter sind */
export const ABBR = new Set(["LE", "FE", "VE", "ME", "GE", "DIN", "GPS", "EU", "USA", "TV", "CD", "PC", "ICE", "KI", "ID", "OK", "PS", "LED", "DNA", "UV", "SMS", "BMI", "IQ", "PIN", "MB", "GB", "KB", "TB", "AG", "CO", "UFO", "WC", "PKW", "LKW", "BRD", "DDR", "MINT", "NRW", "UN", "UNO", "WM", "EM", "FC", "VfB", "TSV", "BVB", "HSV", "DB", "ZDF", "ARD", "RTL", "JPG", "PDF", "HTML", "URL", "WLAN", "USB", "CPU", "RAM", "MP", "EG", "OG", "UG", "DG"]);
/** römische Zahlen (Quadrant II, Regel III) */
export const ROMAN = /^(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/;

/** Trenner in einer Aufzählung von Namen („a, b und c“) – nicht „bis“ („Spalten A bis E“) */
/** Einheit ohne Zahl davor („Rechne in cm um“, „km und m“) oder Rede über Einheiten */
const UNIT_TALK = /(?<![\p{L}\d][\s\u00A0\u202F]?)(?<![\p{L}\d])(?:mm|cm|dm|km|kg|mg|ml|cl|dl|hl|ha|ct|µm)[²³]?(?![\p{L}\d])|Einheit|Vorsilbe|Gramm|Meter|Liter|Tonne|Sekunde/u;

const SEP = /^\s*(?:,|;|und|oder|bzw\.|sowie)?\s*$/u;

interface Cand { start: number; end: number; raw: string; tex: string; kind: "lower" | "upper" | "greek" | "call"; key: string; mark: boolean; ok: boolean }

/** Name → TeX: „A′B′C′“ → A'B'C', „P₁“ → P_{1}, „α“ → \alpha */
function nameTex(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "′" || ch === "'") out += "'";
    else if (ch === "″") out += "''";
    else if (SUBS.includes(ch)) {
      let digits = "";
      while (i < raw.length && SUBS.includes(raw[i])) digits += SUBS.indexOf(raw[i++]);
      i--;
      out += `_{${digits}}`;
    } else out += GREEK_TEX[ch] ?? ch;
  }
  return out;
}

/** Klartext in Klammern (Argument, Koordinaten) → TeX */
function argTex(args: string): string {
  return args
    .replace(/(\d)\s+(mm|cm|dm|km|m|kg|g|s|h|min)(?![\p{L}])/gu, "$1\\,\\text{$2}")
    .replace(/(\d),(\d)/g, "$1{,}$2")
    .replace(/\s*\|\s*/g, " \\mid ")
    .replace(/[−-]/g, "-")
    .replace(/·/g, "\\cdot ")
    .replace(/π/g, "\\pi ")
    .replace(/[′']/g, "'")
    .replace(/[₀-₉]+/g, (s) => `_{${[...s].map((c) => SUBS.indexOf(c)).join("")}}`)
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Namen, die in den Formeln und Abbildungen der Aufgabe vorkommen */
interface Vocab {
  vars: Set<string>;
  points: Set<string>;
  /** Punktnamen aus Abbildungen (nur diese machen auch „I“, „II“ zu Punkten – sonst sind es Gleichungsnummern) */
  figPoints: Set<string>;
  units: Set<string>;
  /** die Aufgabe spricht über Einheiten („Rechne in cm um“, „„m“ steht für Meter“): Einheiten-Buchstaben nur mit Nomen davor */
  unitTalk: boolean;
}

/** Buchstaben, die in TeX als Name stehen (ohne \text{…}, Befehle) */
function texNames(tex: string, into: Set<string>) {
  const bare = tex.replace(/\\(?:text|textbf|mathrm|operatorname|lbl|slot|err|cmd|tag)\{[^{}]*\}/g, " ").replace(/\\[a-zA-Z]+/g, " ");
  for (const m of bare.matchAll(/(?<![A-Za-z])([A-Za-z])('*)(?![A-Za-z])/g)) { into.add(m[1]); if (m[2]) into.add(m[1] + "′".repeat(m[2].length)); }
}

/** Buchstaben in Klartext-Formeln (Rechenzeilen, gesetzte Stellen im Fließtext); Einheiten hinter Zahlen zählen nicht */
function plainNames(text: string, vocab: Vocab) {
  for (const m of text.matchAll(/(?<![\p{L}\d'′\\])([A-Za-z])([′']*)(?![\p{L}])/gu)) {
    const before = text.slice(0, m.index);
    if (/\d\s?$/.test(before) && new RegExp(`^(?:${UNITS})$`).test(m[1])) { vocab.units.add(m[1]); continue; }
    if (/\d\s$/.test(before) && /[A-Z]/.test(m[1])) continue; // „5 H 1 Z“: Stellenwert-Abkürzung, keine Variable
    vocab.vars.add(m[1] + "′".repeat(m[2].length));
    if (/[A-Z]/.test(m[1])) vocab.points.add(m[1] + "′".repeat(m[2].length));
  }
}

/** Darstellungen, deren Beschriftungen Kategorien sind (keine Punktnamen) */
const CATEGORY_NODES = new Set(["bars", "tally", "pie", "hist", "boxplot", "strip", "chance", "wheel", "dist", "table", "choice", "match", "sort", "tree", "fourfold", "venn", "share", "clock", "placevalue", "crossnumber"]);
/** Schlüssel ohne Namen (Antworten, Einheiten, Stil …) und Texte (werden selbst markiert) */
const SKIP_KEYS = new Set(["unit", "t", "kind", "mode", "color", "fill", "hatch", "style", "id", "src", "gap", "form", "fn", "answer", "accept", "options", "title", "text", "parts", "instruction", "hint", "explanation", "message", "next", "why", "rule", "mistakes", "worked", "calc", "keyAs", "tag", "caption", "alt"]);

export function collectVocab(task: Pick<Task, "intro" | "steps">): Vocab {
  const vocab: Vocab = { vars: new Set(), points: new Set(), figPoints: new Set(), units: new Set(), unitTalk: false };
  const strings = (value: unknown, inFigure: boolean, depth = 0): void => {
    if (depth > 25) return;
    if (typeof value === "string") {
      for (const m of value.matchAll(/\$([^$\n]+)\$/g)) texNames(m[1], vocab.vars);
      // Beschriftung in einer Abbildung: „A“, „B′“, „P₁“, „x“
      if (inFigure && /^[A-Za-z][′']*[₀-₉]*$/.test(value)) {
        const name = value.replace(/'/g, "′");
        vocab.vars.add(name.replace(/[₀-₉]+$/, ""));
        if (/^[A-Z]/.test(name)) for (const n of [name, name.replace(/[₀-₉]+$/, "")]) { vocab.points.add(n); vocab.figPoints.add(n); }
      }
      return;
    }
    if (Array.isArray(value)) { value.forEach((v) => strings(v, inFigure, depth + 1)); return; }
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      const fig = inFigure && !(typeof obj.t === "string" && CATEGORY_NODES.has(obj.t));
      for (const [key, item] of Object.entries(obj)) {
        if (key === "tex" || key === "math") { if (typeof item === "string") texNames(item, vocab.vars); continue; }
        if (key === "calc" && Array.isArray(item)) { item.forEach((c) => typeof c === "string" && plainNames(c, vocab)); continue; }
        // Beschriftung in einer Figur: { k: "text", text: "A" }
        if (key === "text" && fig && typeof item === "string") { strings(item, true, depth + 1); continue; }
        if (SKIP_KEYS.has(key)) { if (key !== "gap" && key !== "t") strings(item, false, depth + 1); continue; }
        strings(item, fig, depth + 1);
      }
    }
  };
  const fig = (nodes: readonly Content[] | undefined) => (nodes ?? []).forEach((node) => strings(node, true));
  fig(task.intro);
  for (const step of task.steps) {
    fig(step.content); fig(step.hintShow);
    for (const line of step.worked ?? []) { fig(line.show); if (line.math) texNames(line.math, vocab.vars); line.calc?.forEach((c) => plainNames(c, vocab)); }
  }
  // Namen in Formeln des Fließtexts („a = 4 m“) und $…$
  forEachText(task, (text) => {
    for (const m of text.matchAll(/\$([^$\n]+)\$/g)) texNames(m[1], vocab.vars);
    const plain = text.replace(/\$[^$\n]+\$/g, " ");
    for (const [from, to] of formulaRanges(plain, false)) plainNames(plain.slice(from, to), vocab);
    // „5 m“ ist eine Einheit; „2a“ direkt an der Zahl in einem Term („2a + 4“, „a · a“ und „2a“ in einer Tabelle) eine Variable
    const algebra = ALGEBRA.test(plain) && /[+−·]|^\d+[a-z]$/u.test(plain.trim());
    for (const m of plain.matchAll(/\d(\s?)([a-z])(?![\p{L}\d])/gu)) {
      if (!m[1] && algebra) vocab.vars.add(m[2]);
      else if (UNIT_LETTERS.has(m[2])) vocab.units.add(m[2]);
    }
    // Einheit ohne Zahl davor: „in cm“, „„g“ steht für Gramm“, „Vorsilbe k“
    if (UNIT_TALK.test(plain)) vocab.unitTalk = true;
    return text;
  });
  for (const v of vocab.vars) if (/^[A-Z]/.test(v)) vocab.points.add(v);
  return vocab;
}

/** Kandidaten in einem Klartext-Stück (ohne $…$, ohne **…**) */
function candidates(seg: string, vocab: Vocab, protect: [number, number][]): Cand[] {
  const out: Cand[] = [];
  const inside = (from: number, to: number) => protect.some(([a, b]) => from < b && to > a);
  // Funktionswert / Punkt mit Koordinaten: f(x), f′(2), N(t), A(3|3), R(5 m | 0 m | 5 m)
  for (const m of seg.matchAll(/(?<![\p{L}\d'′_\\.])([A-Za-z])([′']*)([₀-₉]*)\(([^()]{1,40})\)/gu)) {
    const [whole, name, primes, sub, args] = m;
    const start = m.index!;
    if (inside(start, start + whole.length)) continue;
    // Argument: Zahlen, einzelne Buchstaben, Einheiten, Rechenzeichen, Trenner – keine Wörter
    if (!/^[\s\d,+\-−·|;π√²³₀-₉′'a-zA-Z]*$/.test(args) || /[\p{L}]{2,}/u.test(args.replace(new RegExp(`(?<![\\p{L}])(?:${UNITS})(?![\\p{L}])`, "gu"), ""))) continue;
    // Koordinaten (mit |) bei Großbuchstaben, sonst Funktionsname: einzelner Buchstabe als Argument oder Zahl
    const coords = args.includes("|");
    if (/[A-Z]/.test(name) && !coords && !vocab.vars.has(name) && !/^\s*[a-z]\s*$/.test(args)) continue;
    if (!coords && !/^\s*(?:[a-zA-Z][₀-₉]*|[−-]?\d+(?:,\d+)?|[−-]?\d*π|[a-z]\s*[+−-]\s*\d+(?:,\d+)?)\s*$/.test(args)) continue;
    out.push({ start, end: start + whole.length, raw: whole, tex: `${nameTex(name + primes + sub)}(${argTex(args)})`, kind: "call", key: name, mark: true, ok: true });
  }
  const taken = (from: number, to: number) => out.some((c) => from < c.end && to > c.start);
  // einzelne Kleinbuchstaben (mit Strich/Index), griechische Buchstaben
  for (const m of seg.matchAll(/(?<![\p{L}\d'′_\\./])([a-zα-ωϕ])([′']*)([₀-₉]*)(?![\p{L}\d_⃗/])/gu)) {
    const raw = m[0], start = m.index!, end = start + raw.length;
    if (inside(start, end) || taken(start, end)) continue;
    const before = seg.slice(0, start), after = seg.slice(end);
    const letter = m[1];
    const greek = /[α-ωϕ]/.test(letter);
    if (!greek) {
      const open = (before.match(/\(/g) ?? []).length - (before.match(/\)/g) ?? []).length;
      if (/^\)/.test(after) && /(?:^|\s)$/.test(before) && open <= 0) continue; // Teilaufgabe „a)“ (nicht „(x)“, „∢(h, k)“)
      if (/^\.\s?[\p{L}]\./u.test(after) || /(?:^|[^\p{L}])[\p{L}]\.\s?$/u.test(before)) continue; // „z. B.“, „d. h.“
      if (/^[²³]/.test(after)) continue; // „m²“ / „a²“: formulaParts entscheidet
      if (/^-/.test(after) && !/^-(?:Achse|Wert|Koordinate|Richtung|Abschnitt|Komponente|Ebene|Intervall|Stelle)/u.test(after)) continue;
      if (/\d\s?$/.test(before) && /^\s?\d/.test(after)) continue; // „3 x 4“
      if (/[„"‚]$/.test(before) && /^[“"‘]/.test(after) && (vocab.unitTalk || !vocab.vars.has(letter)) && (UNIT_LETTERS.has(letter) || vocab.unitTalk)) continue; // „m“ als Zeichen
    }
    out.push({ start, end, raw, tex: nameTex(raw), kind: greek ? "greek" : "lower", key: letter + "′".repeat(m[2].length), mark: false, ok: true });
  }
  // Großbuchstaben: Punkt, Punktgruppe (1–4, mit ′ und Index)
  for (const m of seg.matchAll(/(?<![\p{L}\d'′_\\.\-])((?:[A-Z][′']*){1,4})([₀-₉]*)(?![\p{L}\d_⃗\-])/gu)) {
    const raw = m[0], start = m.index!, end = start + raw.length;
    if (inside(start, end) || taken(start, end)) continue;
    const after = seg.slice(end);
    if (/^\)/.test(after) && raw.length === 1) continue; // „A)“
    if (/^\.\s?\d/.test(after) || /^\.\s?[A-Za-z]\./.test(after)) continue; // „S. 12“, „U. S.“
    out.push({ start, end, raw, tex: nameTex(raw), kind: "upper", key: m[1].replace(/'/g, "′"), mark: false, ok: true });
  }
  out.sort((a, b) => a.start - b.start);
  // Entscheiden
  for (const c of out) {
    if (c.kind === "call" || c.kind === "greek") { c.mark = true; continue; }
    const before = seg.slice(0, c.start), after = seg.slice(c.end);
    const rel = /^\s*[=≈≠<>≤≥]/.test(after);
    if (c.kind === "lower") {
      const letter = c.key[0];
      if (CUE_LOWER.test(before)) { c.mark = true; continue; }
      const risky = UNIT_LETTERS.has(letter) || (vocab.unitTalk && /^[ckµ]$/.test(letter));
      const unitCtx = risky && c.key.length === 1 && (
        /\d\s?$/.test(before) ||
        /(?:^|[^\p{L}])(?:in|In|pro|je|Einheiten?|Maßeinheit|Spalte|Umrechnungszahl von|Hundertstel|Zehntel|Tausendstel|Vorsilben?)\s+$/u.test(before) ||
        new RegExp(`(?:^|[^\\p{L}])(?:${UNITS2})[²³]?\\s*(?:,|und|oder|bzw\\.)\\s*$`, "u").test(before) ||
        new RegExp(`^\\s*(?:,|und|oder|bzw\\.)\\s+(?:${UNITS2})[²³]?(?![\\p{L}])`, "u").test(after) ||
        new RegExp(`^\\s+in\\s+(?:${UNITS})[²³]?(?![\\p{L}])`, "u").test(after) ||
        /^\s*\/\s*[a-z]/.test(after));
      if (unitCtx) { c.ok = false; continue; }
      if (!risky || c.key.length > 1 || /[₀-₉]/.test(c.raw)) { c.mark = true; continue; }
      if (vocab.unitTalk) continue; // Einheiten-Aufgabe: nur mit Nomen davor
      if (rel || (vocab.vars.has(letter) && !vocab.units.has(letter))) { c.mark = true; continue; }
      continue; // unsicher: nur über eine Aufzählung
    }
    // Großbuchstaben
    const letters = c.key.replace(/′/g, "");
    if (ABBR.has(letters) || LABEL_BEFORE.test(before) || /\d\s?$/.test(before)) { c.ok = false; continue; }
    const parts = c.key.match(/[A-Z]′*/g) ?? [];
    const known = parts.every((p) => vocab.points.has(p)) || vocab.points.has(c.key);
    // römische Zahlen sind Gleichungs-/Quadranten-Nummern („I“, „II“) – außer als Punkt in einer Abbildung (Inkreismittelpunkt I);
    // V und X sind meist Namen (Volumen, Zufallsgröße)
    if (ROMAN.test(letters) && !(c.key === "V" || c.key === "X" ? known : vocab.figPoints.has(c.key))) { c.ok = false; continue; }
    if (/(?:Quadranten?|Typ|Fall|Regel|Teil)\s+$/u.test(before)) { c.ok = false; continue; }
    // „A = …“ ist ein Name, „K = Kopf“ eine Abkürzung
    const relName = rel && letters.length <= 2 && !/^\s*[=≈]\s*[A-ZÄÖÜ][a-zäöüß]/u.test(after);
    if (known || CUE_UPPER.test(before) || /[∢∡]\s?$/.test(before) || relName) { c.mark = true; continue; }
  }
  // Aufzählungen: „a, b und c“, „A, C und D“, „X und Y“ – ein sicherer Name nimmt seine Nachbarn mit
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < out.length; i++) {
      const c = out[i];
      if (c.mark || !c.ok || c.kind === "call") continue;
      const near = (j: number) => {
        const o = out[j];
        if (!o || !o.mark || o.kind !== c.kind) return false;
        const gap = j < i ? seg.slice(o.end, c.start) : seg.slice(c.end, o.start);
        return SEP.test(gap);
      };
      if (near(i - 1) || near(i + 1)) { c.mark = true; changed = true; }
    }
  }
  return out.filter((c) => c.mark);
}

const OPD = String.raw`(?:\d+(?:,\d+)?°?(?:[a-zA-Zπα-ω][₀-₉]*′*)?|[a-zA-Zα-ω][₀-₉]*′*)`;
const ATOM = String.raw`(?:${OPD}|\(\s*[−-]?\s*${OPD}(?:\s*[+−·:±×]\s*${OPD})*\s*\))`;
/** „x · y“, „y : x“, „180° − α“, „μ ± z · σ“, „6 · (n + 1)“, „9n + n“ */
/** eindeutig Algebra: Zahl direkt vor einer Variablen („6y“), Potenz („m²“), Produkt zweier Namen („a · a“), Klammer mit Variable und Rechenzeichen */
const ALGEBRA = /(?<![\p{L}\d,])\d+[a-z](?![\p{L}])|(?<![\p{L}])[a-z][²³](?![\p{L}])|(?<![\p{L}])[a-z]\s*·\s*[a-z](?![\p{L}])|\([^()]*(?<![\p{L}])[a-z](?![\p{L}])[^()]*[+−-][^()]*\)|\([^()]*[+−-][^()]*(?<![\p{L}])[a-z](?![\p{L}])[^()]*\)/u;
const SHORT_CALC = new RegExp(String.raw`^[−-]?\s*${ATOM}(?:\s*[+−·:±×]\s*[−-]?\s*${ATOM})+$`, "u");

/** Klartext → Text mit $…$ um die Namen */
export function markNames(text: string, vocab: Vocab, found?: Cand[], field: "task" | "help" | "option" = "help"): string {
  const plainField = field === "option";
  if (!text || !/[A-Za-zα-ω]/.test(text)) return text;
  // $…$ und **…** bleiben, wie sie sind
  return text.split(/(\$[^$\n]+\$|\*\*[^*]*\*\*)/u).map((seg, i) => {
    if (i % 2 || !seg) return seg;
    // geschützt: was formulaParts setzt (auch im Lösungsweg-Block, lenient); kurze Buchstaben-Rechnungen, die nur dort
    // gesetzt würden („x · y“, „y : x“, „180° − α“, „μ ± z · σ“), werden hier ganz zur Formel
    // Tipps, Lösungswege, Rückmeldungen stehen in Blöcken, die kurze Rechnungen auch setzen (lenient); Arbeitsauftrag,
    // Text-Teile und Antworten werden streng gesetzt
    const protect = formulaRanges(seg, field === "help");
    const strict = formulaRanges(seg, false);
    const formulas: Cand[] = [];
    // Auswahl-Antworten werden ohne Formel-Erkennung gezeigt: eindeutige Formeln dort gleich setzen („x : 2 = 68“) – außer bei
    // Brüchen (gestapelt wie in den anderen Antworten)
    if (plainField && !seg.includes("/")) for (const [from, to] of strict) {
      const raw = seg.slice(from, to);
      const parts = formulaParts(raw, "text");
      if (parts && parts.length === 1 && "tex" in parts[0]) formulas.push({ start: from, end: to, raw, tex: parts[0].tex.flat(2).join(" "), kind: "call", key: raw, mark: true, ok: true });
    }
    // „·“ als Aufzählungspunkt („A: 8 nach rechts · B: …“, „Linie c: Sekante · Linie h: …“) ist kein Malpunkt
    const dotList = /·\s*[\p{L}\d′'() ]{1,30}:/u.test(seg) || /:[^·]{1,40}·/u.test(seg);
    for (const [from, to] of protect) {
      if (strict.some(([a, b]) => from < b && to > a)) continue;
      const raw = seg.slice(from, to);
      if (dotList && raw.includes("·")) continue;
      // nur saubere Ketten aus Namen/Zahlen mit Rechenzeichen dazwischen, mindestens ein Name
      if (!SHORT_CALC.test(raw) || !/(?<![\p{L}\d])[a-zα-ωA-Z](?![\p{L}])/u.test(raw)) continue;
      const parts = formulaParts(raw, "text", true);
      if (!parts || parts.length !== 1 || !("tex" in parts[0])) continue;
      formulas.push({ start: from, end: to, raw, tex: parts[0].tex.flat(2).join(" "), kind: "call", key: raw, mark: true, ok: true });
    }
    // Arbeitsauftrag und Tabellen: ganze Terme („Wert des Terms y + 6y − 4“, „2 · (a + 4)“) als eine Formel – sonst stünde
    // nur das einzelne „y“ kursiv und „6y − 4“ daneben als Text. Nur eindeutige Algebra (Zahl direkt vor einer Variablen,
    // Potenz, Produkt zweier Namen, Klammer mit Variable) und ohne Einheiten im Ergebnis
    const terms: [number, number][] = [];
    if (field === "task") for (const [from, to] of formulaRanges(seg, true)) {
      if (strict.some(([a, b]) => from < b && to > a) || formulas.some((f) => from < f.end && to > f.start)) continue;
      const raw = seg.slice(from, to);
      if (dotList && raw.includes("·")) continue;
      if (!ALGEBRA.test(raw) || raw.includes(";")) continue;
      const parts = formulaParts(raw, "text", true);
      if (!parts || parts.length !== 1 || !("tex" in parts[0])) continue;
      const tex = parts[0].tex.flat(2).join(" ");
      if (tex.includes("\\text")) continue;
      formulas.push({ start: from, end: to, raw, tex, kind: "call", key: raw, mark: true, ok: true });
      terms.push([from, to]);
    }
    // einzelnes Glied mit Zahl davor („4x“, „21a“ als Tabellenkopf oder im Satz), das keine Rechnung ist
    if (field === "task") for (const m of seg.matchAll(/(?<![\p{L}\d,.\u00A0 ][\u00A0 ]?\d*)(?<![\p{L}\d,])(\d+)([a-z])(?![\p{L}\d²³(])/gu)) {
      const from = m.index!, to = from + m[0].length;
      if (formulas.some((f) => from < f.end && to > f.start) || strict.some(([a, b]) => from < b && to > a)) continue;
      formulas.push({ start: from, end: to, raw: m[0], tex: `${m[1]} ${GREEK_TEX[m[2]] ?? m[2]}`, kind: "call", key: m[0], mark: true, ok: true });
      terms.push([from, to]);
    }
    const marks = [...formulas, ...candidates(seg, vocab, terms.length ? [...protect, ...terms] : protect)].sort((a, b) => a.start - b.start);
    found?.push(...marks);
    if (!marks.length) return seg;
    let res = "", pos = 0;
    for (const c of marks) {
      // Querstrich als kombinierendes Zeichen dahinter („x̄“, „Ā“): mit in die Formel, sonst stünde er neben dem Namen
      const bar = seg[c.end];
      if ((bar === "\u0304" || bar === "\u0305") && /^(?:[A-Za-z]|\\[a-z]+)$/.test(c.tex)) { res += seg.slice(pos, c.start) + `$${bar === "\u0304" && /^[a-z]$/.test(c.tex) ? `\\bar{${c.tex}}` : `\\overline{${c.tex}}`}$`; pos = c.end + 1; continue; }
      res += seg.slice(pos, c.start) + `$${c.tex}$`; pos = c.end;
    }
    return res + seg.slice(pos);
  }).join("");
}

/** alle Anzeige-Texte der Aufgabe (Arbeitsauftrag, Text-Teile, Tabellen, Optionen, Tipps, Lösungswege, Rückmeldungen) */
function forEachText(task: Pick<Task, "intro" | "steps">, edit: (text: string, field: "task" | "help" | "option") => string) {
  // direkt hinter einem Bruch/Feld steht oft die Einheit („¾ m = …“): mit einer Ziffer davor prüfen, damit sie Einheit bleibt
  const afterValue = (text: string) => { const out = edit("0" + text, "task"); return out.startsWith("0") ? out.slice(1) : edit(text, "task"); };
  const inlines = (parts: unknown[]) => { for (let i = 0; i < parts.length; i++) { const p = parts[i]; const prev = parts[i - 1]; if (typeof p === "string") parts[i] = prev && typeof prev === "object" && !("bold" in prev) && /^\s?[a-zµ]/.test(p) ? afterValue(p) : edit(p, "task"); else if (p && typeof p === "object") { const g = p as { gap?: string; options?: unknown[]; mistakes?: unknown[] }; if (g.gap === "select" && Array.isArray(g.options)) g.options.forEach((o, k) => { if (typeof o === "string") g.options![k] = edit(o, "option"); }); } } };
  const mistakes = (list: unknown) => {
    if (!Array.isArray(list)) return;
    for (const m of list) if (m && typeof m === "object") { const o = m as Record<string, unknown>; for (const key of ["message", "next", "why", "rule"]) if (typeof o[key] === "string") o[key] = edit(o[key] as string, "help"); }
  };
  const nodes = (list: Content[] | undefined) => {
    if (!Array.isArray(list)) return;
    for (const node of list) {
      if (!node || typeof node !== "object") continue;
      const n = node as unknown as Record<string, unknown>;
      if (n.t === "text" && Array.isArray(n.parts)) inlines(n.parts);
      else if (n.t === "table") { for (const row of [...(n.head ? [n.head as unknown[]] : []), ...((n.rows as unknown[][]) ?? [])]) for (const cell of row) if (Array.isArray(cell)) inlines(cell); }
      else if (n.t === "choice" && Array.isArray(n.options)) n.options.forEach((o, k) => { if (typeof o === "string") (n.options as string[])[k] = edit(o, "option"); });
      // Sortierkarten (Konstruktionsschritte „Kreis um P“): Antwort und Rückmeldungen beziehen sich auf die Stelle, nicht den Text
      else if (n.t === "sort" && Array.isArray(n.items)) n.items.forEach((o, k) => { if (typeof o === "string") (n.items as string[])[k] = edit(o, "option"); });
      allMistakes(n, 0);
    }
  };
  // Rückmeldungen stecken in Lücken überall in der Darstellung (Tabellen, Figuren, Zahlenstrahl …)
  const allMistakes = (value: unknown, depth: number): void => {
    if (depth > 25 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach((v) => allMistakes(v, depth + 1)); return; }
    for (const [key, item] of Object.entries(value)) { if (key === "mistakes") mistakes(item); else allMistakes(item, depth + 1); }
  };
  nodes(task.intro);
  if (!Array.isArray(task.steps)) return;
  for (const step of task.steps) {
    if (!step || typeof step !== "object") continue;
    if (typeof step.instruction === "string") step.instruction = edit(step.instruction, "task");
    nodes(step.content);
    if (typeof step.hint === "string") step.hint = edit(step.hint, "help");
    if (typeof step.explanation === "string") step.explanation = edit(step.explanation, "help");
    if (Array.isArray(step.worked)) for (const line of step.worked) { if (typeof line?.text === "string") line.text = edit(line.text, "help"); if (typeof line?.title === "string") line.title = edit(line.title, "help"); }
  }
}

/** Schalter für Auswertungen (Vorher/Nachher-Scan); in der App immer an */
export const varMarkSwitch = { on: true };

/** Namen in Matheschrift setzen (verändert die Aufgabe; nur Anzeige-Texte, siehe oben) */
export function varMark<T extends Pick<Task, "intro" | "steps">>(task: T): T {
  if (!varMarkSwitch.on) return task;
  // nur Darstellung: eine unerwartete Form (unfertige Werkstatt-Vorlage) darf die Aufgabe nie verhindern
  try { markTask(task); } catch { /* Aufgabe bleibt, wie sie ist */ }
  return task;
}

/** markNames hängt nur von Text, Feldart und Wortschatz ab: Ergebnis je Wortschatz zwischenspeichern (Fassungen derselben
 *  Aufgabe haben meist denselben Wortschatz und viele gleiche Texte) */
const markCache = new Map<string, Map<string, { out: string; marks: Cand[] }>>();
const vocabKey = (vocab: Vocab) => [vocab.vars, vocab.points, vocab.figPoints, vocab.units].map((set) => [...set].sort().join("\u0001")).join("\u0002") + (vocab.unitTalk ? "\u0002u" : "");
function markCached(cache: Map<string, { out: string; marks: Cand[] }>, text: string, vocab: Vocab, field: "task" | "help" | "option") {
  const key = field + "\u0000" + text;
  let hit = cache.get(key);
  if (!hit) { const marks: Cand[] = []; hit = { out: markNames(text, vocab, marks, field), marks }; cache.set(key, hit); }
  return hit;
}
function cacheFor(vocab: Vocab) {
  const key = vocabKey(vocab);
  let cache = markCache.get(key);
  if (!cache) { if (markCache.size >= 200) markCache.clear(); cache = new Map(); markCache.set(key, cache); }
  else if (cache.size >= CACHE_LIMIT) cache.clear();
  return cache;
}

function markTask(task: Pick<Task, "intro" | "steps">) {
  const vocab = collectVocab(task);
  // 1. Durchgang (ohne Änderung): sicher erkannte Namen („Gerade h“, „Dreieck ABC“) gelten in der ganzen Aufgabe
  const found: Cand[] = [];
  const first = cacheFor(vocab);
  forEachText(task, (text, field) => { found.push(...markCached(first, text, vocab, field).marks); return text; });
  for (const c of found) {
    if (c.kind === "lower") vocab.vars.add(c.key);
    if (c.kind === "upper") { vocab.points.add(c.key); for (const p of c.key.match(/[A-Z]′*/g) ?? []) vocab.points.add(p); }
  }
  const second = cacheFor(vocab);
  forEachText(task, (text, field) => markCached(second, text, vocab, field).out);
}
