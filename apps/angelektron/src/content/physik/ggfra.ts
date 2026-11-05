// Rechenschema „Gegeben, Gesucht, Formel, Rechnung, Antwort“ (Format ggfra) für Generatoren der Physik.
// Aus einer Beschreibung (Größen mit Wert und Einheit, Formel, gesuchte Größe, Stufe) entstehen die Schritte; vorhandene Lückenarten tragen sie:
//   Gegeben   groesse (je Größe)          Gesucht  choice          Formel  choice          Umstellen  umstellen (formel-umstellen)
//   Einsetzen term (nur Zahlen)           Ergebnis groesse         Antwort choice mit vier Sätzen
// Stufe 1 gibt Gegeben, Gesucht und Formel vor (steht als Tabelle über jedem Schritt), Stufe 2 gibt Gegeben und Gesucht vor,
// Stufe 3 gibt nur den Text. Die Zahl des Ergebnisses rechnet die Funktion selbst (SI-Werte aus si.ts), nicht der Generator:
// Die Einheiten der gegebenen Größen dürfen verschieden sein (mA, km, h); das Ergebnis darf in jeder Einheit der gesuchten Größe stehen.
import { parseUnit } from "@schule/luecken/src/content/si";
import type { Content, Level, Rng, Step, TermGap } from "../types";
import { shuffled } from "../blocks/util-common";
import { evalAnswer, symbolMap } from "./umstellen";
import { gleichungMath, groesseMath, symbolLatex, symbolMath } from "./formelLatex";

/** Größe aus dem Text: symbol "U", name "Spannung", wert 230, einheit "V" (so, wie der Text sie nennt) */
export interface GgfraGroesse { symbol: string; name: string; wert: number; einheit: string }

export interface GgfraSpec {
  /** Aufgabentext (Situation und Frage), steht über allen Schritten */
  aufgabe: string;
  stufe: Level;
  gegeben: GgfraGroesse[];
  gesucht: {
    symbol: string; name: string;
    /** Einheit der Lösung; mit unitMode "any" (Standard) zählt jede Einheit derselben Größe */
    einheit: string; unitMode?: "any" | "exact";
    /** Einheitenleiste im Ergebnisfeld; ohne: einheit und die Einheiten der gegebenen Größen */
    units?: string[];
    /** gültige Ziffern der Musterlösung (Standard 3) */
    stellen?: number;
  };
  formel: {
    /** Ausgangsformel zum Anzeigen: „P = U · I“ */
    gleichung: string;
    /** Zeichen links vom Gleichheitszeichen und die rechte Seite in Tastatur-Schreibweise: "P", "U*I" */
    links: string; rechts: string;
    /** alle Zeichen der Formel (für umstellen) */
    symbols: string[];
    /** rechte Seite nach der gesuchten Größe aufgelöst („P/U“); fehlt, wenn die gesuchte Größe links steht (dann entfällt das Umstellen) */
    umgestellt?: string;
    /** falsche Formeln für die Auswahl: nur der Text oder mit Grund für die Rückmeldung */
    falsche: (string | { gleichung: string; grund: string })[];
    /** Hinweis für den Schritt „Formel“, Standard allgemein */
    hinweis?: string;
  };
  /** Antwortsatz mit {wert} für „230 V“: „Das Bügeleisen hat eine Leistung von {wert}.“ */
  antwort: string;
  /** typische falsche Einheit für den Antwortsatz (Standard: eine andere Einheit aus der Einheitenleiste) */
  falscheEinheit?: string;
}

export interface GgfraAufgabe {
  intro: Content[];
  steps: Step[];
  /** Ergebnis in der Einheit gesucht.einheit (gerundet wie die Musterlösung) */
  ergebnis: number;
}

// ---------------------------------------------------------------------------
// Rechnen und Schreiben

/** „2,5“ / „0,0035“ / „1200“: deutsche Schreibweise, auf gültige Ziffern gerundet, nie in Exponentenform */
export function zahlText(n: number, stellen = 4): string {
  const r = Number(n.toPrecision(stellen));
  const plain = String(r);
  return (/e/i.test(plain) ? r.toLocaleString("de-DE", { maximumSignificantDigits: stellen, useGrouping: false }) : plain).replace(".", ",");
}
/** Zahl für den Term der Lösung (Punkt, nie Exponentenform) */
const termZahl = (n: number) => (/e/i.test(String(n)) ? n.toFixed(12).replace(/0+$/, "").replace(/\.$/, "") : String(n));

/** gesetzt (Einheiten mit Bruchstrich, nie mit Schrägstrich) */
const groesseText = (g: GgfraGroesse) => groesseMath(zahlText(g.wert), g.einheit, g.symbol);

/** Ergebnis aus den Textwerten: alles in SI-Werte, in die Lösungsformel, zurück in die Einheit der gesuchten Größe */
export function ggfraErgebnis(spec: GgfraSpec): number {
  const si: Record<string, number> = {};
  for (const g of spec.gegeben) {
    const u = parseUnit(g.einheit);
    if (!u) throw new Error(`ggfra: Einheit „${g.einheit}“ von ${g.symbol} unbekannt`);
    si[g.symbol] = g.wert * u.f;
  }
  const ziel = parseUnit(spec.gesucht.einheit);
  if (!ziel) throw new Error(`ggfra: Einheit „${spec.gesucht.einheit}“ unbekannt`);
  const answer = spec.formel.umgestellt ?? spec.formel.rechts;
  const value = evalAnswer({ answer, symbols: spec.formel.symbols }, si) / ziel.f;
  if (!Number.isFinite(value)) throw new Error("ggfra: Ergebnis nicht berechenbar");
  return Number(value.toPrecision(spec.gesucht.stellen ?? 3));
}

/** Rechenausdruck mit den Zahlen aus dem Text: "P/U" → "36/2" (Zeichen längster zuerst ersetzen, damit v₀ vor v kommt) */
function einsetzAusdruck(answer: string, gegeben: readonly GgfraGroesse[], symbols: readonly string[]): string {
  const map = symbolMap(symbols);
  const mapped = map.mapText(answer).text;
  let out = mapped;
  for (const g of gegeben) out = out.replace(new RegExp(map.place(g.symbol), "g"), `(${termZahl(g.wert)})`);
  return out
    // überflüssige Klammern um einzelne Zahlen weglassen: (36)/(2) → 36/2
    .replace(/\((\d+(?:\.\d+)?)\)/g, "$1");
}

// ---------------------------------------------------------------------------
// Schritte

export function ggfra(spec: GgfraSpec, rng: Rng): GgfraAufgabe {
  const { gesucht, formel, stufe } = spec;
  const ergebnis = ggfraErgebnis(spec);
  const braucheUmstellen = formel.umgestellt !== undefined && gesucht.symbol !== formel.links;
  if (!braucheUmstellen && gesucht.symbol !== formel.links) throw new Error("ggfra: gesuchte Größe steht nicht links und umgestellt fehlt");
  const umgestellt = formel.umgestellt ?? formel.rechts;
  const einheiten = [...new Set([gesucht.einheit, ...spec.gegeben.map((g) => g.einheit)])];
  const leiste = gesucht.units ?? einheiten;
  const gegebenText = spec.gegeben.map(groesseText).join(", ");
  const gesuchtText = `${symbolMath(gesucht.symbol)} (${gesucht.name})`;
  const formelMath = (gleichung: string) => gleichungMath(gleichung, formel.symbols);
  const sym = symbolLatex(gesucht.symbol);

  /** Tabelle „Gegeben / Gesucht / Formel / Umgestellt“ mit dem, was an dieser Stelle schon feststeht */
  const merk = (zeilen: { gegeben?: boolean; gesucht?: boolean; formel?: boolean; umgestellt?: boolean }): Content[] => {
    const rows: string[][] = [];
    if (zeilen.gegeben) rows.push(["Gegeben", gegebenText]);
    if (zeilen.gesucht) rows.push(["Gesucht", gesuchtText]);
    if (zeilen.formel) rows.push(["Formel", formelMath(formel.gleichung)]);
    if (zeilen.umgestellt && braucheUmstellen) rows.push(["Umgestellt", formelMath(`${gesucht.symbol} = ${umgestellt}`)]);
    return rows.length ? [{ t: "table", rows: rows.map((row) => row.map((cell) => [cell])), rowHeads: true }] : [];
  };

  const bekannt = { gegeben: stufe <= 2, gesucht: stufe <= 2, formel: stufe === 1, umgestellt: false };
  const steps: Step[] = [];
  const add = (schritt: Omit<Step, "content"> & { content: Content[] }, danach: Partial<typeof bekannt>) => {
    steps.push({ ...schritt, content: [...merk(bekannt), ...schritt.content] });
    Object.assign(bekannt, danach);
  };

  if (stufe === 3) {
    add({
      instruction: "Was ist in der Aufgabe gegeben? Schreibe die Größen mit Zahl und Einheit auf.",
      content: spec.gegeben.map((g) => ({ t: "groesse", draw: { gap: "groesse", answer: g.wert, unit: g.einheit, unitMode: "exact", label: `${g.name} ${symbolMath(g.symbol).slice(0, -1)} =$`, units: einheiten } })),
      hint: "Suche im Text jede Zahl mit ihrer Einheit. Zu jeder Zahl gehört eine Größe.",
      explanation: `Gegeben: ${gegebenText}`,
    }, { gegeben: true });
    const namen = shuffled(rng, [...spec.gegeben.map((g) => g.name), gesucht.name]);
    add({
      instruction: "Welche Größe ist gesucht?",
      content: [{ t: "choice", options: namen, answer: [namen.indexOf(gesucht.name)] }],
      hint: "Gesucht ist die Größe, nach der die Frage im Text fragt. Sie hat im Text noch keine Zahl.",
      explanation: `Gesucht: ${gesuchtText}`,
    }, { gesucht: true });
  }

  if (stufe >= 2) {
    const alle = [
      { gleichung: formel.gleichung, grund: "" },
      ...formel.falsche.map((f) => (typeof f === "string" ? { gleichung: f, grund: "" } : f)),
    ];
    const mischung = shuffled(rng, alle);
    add({
      instruction: "Welche Formel verbindet die gegebenen Größen mit der gesuchten Größe?",
      content: [{
        t: "choice",
        options: mischung.map((f) => formelMath(f.gleichung)),
        answer: [mischung.findIndex((f) => f.gleichung === formel.gleichung)],
        mistakes: mischung.flatMap((f, option) => (f.grund ? [{ option, message: f.grund }] : [])),
      }],
      hint: formel.hinweis ?? "Welche Größen kennst du, welche suchst du? Die Formel muss genau diese Größen enthalten.",
      explanation: `Die Formel ${formelMath(formel.gleichung)} enthält die gegebenen Größen und die gesuchte Größe.`,
    }, { formel: true });
  }

  if (braucheUmstellen) {
    add({
      instruction: `Stelle ${formelMath(formel.gleichung)} nach ${symbolMath(gesucht.symbol)} um.`,
      content: [{ t: "umstellen", draw: { gap: "umstellen", formel: formel.gleichung, ziel: gesucht.symbol, answer: umgestellt, symbols: formel.symbols } }],
      hint: `Auf der rechten Seite soll nur noch das stehen, was du kennst. ${symbolMath(gesucht.symbol)} muss allein auf einer Seite stehen.`,
      explanation: `Umgestellt nach ${symbolMath(gesucht.symbol)}:\n${formelMath(`${gesucht.symbol} = ${umgestellt}`)}`,
    }, { umgestellt: true });
  }

  // Einsetzen: nur die Zahlen, ohne Einheiten
  const rechnung = einsetzAusdruck(umgestellt, spec.gegeben, formel.symbols);
  const term: TermGap = {
    gap: "term", answer: rechnung, width: Math.max(8, rechnung.length + 2),
    ...(/sqrt/.test(umgestellt) ? { roots: true } : {}),
    ...(/\^/.test(umgestellt) ? { powers: true } : {}),
    ...(/π/.test(umgestellt) ? { pi: true } : {}),
    ...(/sin|cos/.test(umgestellt) ? { trig: true } : {}),
  };
  const vorher = braucheUmstellen ? einsetzAusdruck(formel.rechts, spec.gegeben, formel.symbols) : null;
  if (vorher && vorher !== rechnung) term.mistakes = [{ term: vorher, message: "Du hast in die Formel vor dem Umstellen eingesetzt. Setze die Zahlen in die umgestellte Formel ein." }];
  add({
    instruction: "Setze die Zahlen in die Formel ein. Schreibe nur die Zahlen, die Einheiten kommen im nächsten Schritt.",
    content: [{ t: "text", parts: [`$${sym} =$ `, term] }],
    hint: "Ersetze jedes Formelzeichen durch seine Zahl aus „Gegeben“.",
    explanation: gleichungMath(`${gesucht.symbol} = ${rechnung.replace(/\./g, ",")}`, formel.symbols),
  }, { gegeben: true, gesucht: true, formel: true });

  add({
    instruction: `Rechne aus. Gib ${symbolMath(gesucht.symbol)} mit Einheit an.`,
    content: [{ t: "groesse", draw: { gap: "groesse", answer: ergebnis, unit: gesucht.einheit, unitMode: gesucht.unitMode ?? "any", label: `${symbolMath(gesucht.symbol).slice(0, -1)} =$`, units: leiste } }],
    hint: "Rechne die Zahlen aus. Die Einheit des Ergebnisses ergibt sich aus den Einheiten der gegebenen Größen.",
    explanation: groesseMath(zahlText(ergebnis), gesucht.einheit, gesucht.symbol),
  }, {});

  // Antwortsatz: vier Sätze, einer stimmt
  const wert = groesseMath(zahlText(ergebnis), gesucht.einheit);
  const satz = (w: string) => spec.antwort.replace("{wert}", w);
  const andere = spec.falscheEinheit ?? leiste.find((u) => u !== gesucht.einheit) ?? "m";
  const sätze = [
    { s: satz(wert), grund: "" },
    { s: satz(groesseMath(zahlText(ergebnis), andere)), grund: "Zahl und Einheit passen nicht zusammen. Schau noch einmal auf dein Ergebnis." },
    { s: satz(groesseMath(zahlText(ergebnis * 10), gesucht.einheit)), grund: "Die Zahl ist nicht dein Ergebnis aus dem Schritt davor." },
    { s: satz(zahlText(ergebnis)), grund: "Zu einer Antwort gehört die Einheit." },
  ];
  const optionen = shuffled(rng, sätze);
  add({
    instruction: "Welcher Antwortsatz ist richtig?",
    content: [{ t: "choice", options: optionen.map((o) => o.s), answer: [optionen.findIndex((o) => o.grund === "")], mistakes: optionen.flatMap((o, option) => (o.grund ? [{ option, message: o.grund }] : [])) }],
    hint: "Ein Antwortsatz beantwortet die Frage aus dem Text mit Zahl und Einheit.",
    explanation: satz(wert),
  }, {});

  return { intro: [{ t: "text", parts: [spec.aufgabe] }], steps, ergebnis };
}
