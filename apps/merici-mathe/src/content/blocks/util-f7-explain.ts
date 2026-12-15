import { formatNumber } from "../check";
import { mathToText } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, MistakeDetail, Rng, Step, WorkedLine } from "../types";
import { explainWorkedChunk, isVagueWorkedText, literalWorkedLines, NO_ROW, placeNeutralRows, statesNumber, visibleText } from "./worked-explanation";

// Nachbearbeitung für Klasse 7 (Klasse 7). Grundsatz wie in util-f6-explain.ts: keine erfundenen Fachinhalte.
// Vom Generator gelieferte Felder haben Vorrang; fehlt der Lösungsweg, wird die Kurz-Erklärung wörtlich in Zeilen
// gesetzt; Regeln/Leitsätze gibt es nur blockgenau (Block-ID), nie per Stichwortsuche im Aufgabentext; keine
// zusätzlichen Fehlerwerte für Zahlenfelder. Nur worked und mistakes werden verändert (nicht Teil des taskKey).
const compact = (value: string) => value.replace(/\s+/g, " ").trim();
const germanNumber = (value: string) => value.replace(/(?<=\d)\.(?=\d)/g, ",");
type Obj = Record<string, unknown>;

function inlineText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(inlineText).join("");
  if (!value || typeof value !== "object") return "";
  const item = value as Obj;
  if (typeof item.bold === "string") return item.bold;
  if (item.gap === "number" && typeof item.answer === "number") return `${formatNumber(item.answer)}${typeof item.unit === "string" ? ` ${item.unit}` : ""}`;
  if (item.frac && typeof item.frac === "object") {
    const fraction = item.frac as Obj;
    const whole = typeof fraction.whole === "number" ? fraction.whole : 0;
    const numerator = typeof fraction.num === "number" ? fraction.num : undefined;
    const denominator = typeof fraction.den === "number" ? fraction.den : undefined;
    return numerator !== undefined && denominator ? `${whole ? `${whole} ` : ""}${numerator}/${denominator}` : "";
  }
  if (item.t === "text" && Array.isArray(item.parts)) return inlineText(item.parts);
  if (item.t === "math" && typeof item.tex === "string") return mathToText(item.tex, () => "…");
  if (item.t === "table" && Array.isArray(item.rows)) return inlineText(item.rows);
  return "";
}

function mentionsNumber(value: string, answer: number): boolean {
  const variants = [...new Set([
    formatNumber(answer).replace(/[\u202f\u00a0\u2009]/g, " "),
    String(answer).replace(".", ","),
  ])];
  return variants.some((v) => !!v && new RegExp(`(^|[^\\d,])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?")}(?![\\d]|,\\d)`).test(value));
}

/** Fachgebiet NUR aus der Block-ID (keine Stichwortsuche im Aufgabentext); sonst „allgemein“ (ohne Leitsatz). */
function topicOf(_instruction: string, _hint: string, _explanation: string, blockId?: string): string {
  if (blockId === "term-zusammenfassen" || blockId === "term-ausmultiplizieren") return "terme";
  if (blockId === "term-wert-berechnen") return "termwert";
  if (blockId?.startsWith("gleichung-")) return "gleichung";
  if (blockId === "zins-begriffe") return "prozent-begriffe";
  if (blockId?.startsWith("zinseszins-")) return "zinseszins";
  if (blockId?.startsWith("zins-") && blockId.endsWith("-dreisatz")) return "zins-dreisatz";
  if (blockId?.startsWith("zins-") && blockId.endsWith("-formel")) return "zins-formel";
  if (blockId?.startsWith("zins-")) return "zins";
  if (blockId === "rat-sub-berechnen") return "vorzeichen-subtraktion";
  if (blockId === "thales-winkel") return "winkel";
  if (blockId === "laplace-berechnen") return "laplace";
  if (blockId === "zufall-experiment-erkennen") return "zufallsexperiment";
  if (blockId === "kongruenz-sss-pruefen" && /passt zu keiner Seite/i.test(_instruction)) return "sss-unmatched";
  if (blockId?.startsWith("kongruenz-") || blockId?.startsWith("konstr-") || blockId?.startsWith("dgs-")) return "kongruenz";
  if (blockId?.startsWith("zufall-") || blockId?.startsWith("wkt-") || blockId?.startsWith("simul-")) return "zufall";
  if (blockId?.startsWith("laplace-")) return "zufall";
  if (blockId === "pgrund-begriffe" || blockId === "zins-begriffe") return "prozent-begriffe";
  if (blockId === "pgrund-anteil-figur") return "prozent-figur";
  if (blockId === "pgrund-darstellungen") return "prozent-darstellung";
  if (blockId === "pveraend-faktor") return "prozent-faktor";
  if (blockId === "pgrund-bequeme-saetze" || blockId === "pgrund-ueberschlag" || blockId === "pgrund-plausibel" || blockId === "prozentwert-kopf" || blockId === "grundwert-kopf") return "prozent-kopf";
  if (blockId === "prozentwert-dreisatz" || blockId === "grundwert-dreisatz" || blockId === "prozentsatz-dreisatz" || (blockId?.startsWith("pveraend-") && blockId.endsWith("-dreisatz"))) return "prozent-dreisatz";
  if (blockId === "prozentwert-formel" || blockId === "grundwert-formel" || blockId === "prozentsatz-formel" || (blockId?.startsWith("pveraend-") && blockId.endsWith("-formel"))) return "prozent-formel";
  if (blockId === "prozentsatz-bruch") return "prozent-bruch";
  if (blockId?.startsWith("pgrund-") || blockId?.includes("prozent") || blockId?.includes("grundwert") || blockId?.includes("prozentsatz") || blockId?.startsWith("pveraend-")) return "prozent";
  if (blockId?.startsWith("rat-") || blockId?.startsWith("zustand-") || blockId?.startsWith("koord4-")) return "rational";
  if (blockId?.startsWith("zuord-") || blockId?.startsWith("dreisatz-") || blockId?.startsWith("prop-") || blockId?.startsWith("antiprop-") || blockId?.startsWith("graph-") || blockId?.startsWith("tabkalk-")) return "zuordnung";
  return "allgemein";
}

function topicText(topic: string): { why: string; rule: string; next: string } | undefined {
  switch (topic) {
    case "geometrie": return {
      why: "Bei einer Figur helfen die passenden Seiten, Winkel und Lagen weiter.",
      rule: "Vergleiche die Angaben mit den Eigenschaften der Figur oder Konstruktion.",
      next: "Markiere zuerst die gegebenen Stücke und prüfe dann die passende geometrische Eigenschaft.",
    };
    case "kongruenz": return {
      why: "Bei kongruenten Figuren müssen alle entsprechenden Seiten und Winkel übereinstimmen.",
      rule: "Prüfe die gegebenen Stücke in der richtigen Reihenfolge und vergleiche die entsprechenden Größen.",
      next: "Markiere zuerst die gegebenen Stücke und prüfe dann, welcher Kongruenzsatz oder welche Konstruktion passt.",
    };
    case "sss-unmatched": return {
      why: "Für diese Frage zählt die Länge jeder Seite von DEF im Vergleich zu den drei Seiten von ABC.",
      rule: "Vergleiche Seitenlängen in derselben Einheit. Eine Seite passt genau dann, wenn ABC eine gleich lange Seite hat.",
      next: "Lies die Länge der gewählten DEF-Seite ab, gleiche die Einheit bei Bedarf an und vergleiche sie mit allen drei ABC-Seiten.",
    };
    case "winkel": return {
      why: "Bei Winkelaufgaben helfen die Lage der Punkte und die bereits bekannten Winkel weiter.",
      rule: "Die Innenwinkel eines Dreiecks ergeben zusammen 180°. Nutze außerdem die Winkelbeziehungen, die in der Zeichnung markiert sind.",
      next: "Markiere den Durchmesser und die bekannten Winkel. Stelle dann eine passende Winkelbeziehung für die gesuchte Rechnung auf.",
    };
    case "prozent": return {
      why: "Bei Prozentaufgaben musst du Grundwert G, Prozentwert W und Prozentsatz p % auseinanderhalten.",
      rule: "Der Grundwert G ist das Ganze. Der Prozentwert W ist ein Teil davon.",
      next: "Schreib zuerst auf, was gegeben und was gesucht ist. Rechne dann mit dem Dreisatz oder mit der Formel.",
    };
    case "prozent-begriffe": return {
      why: "Grundwert, Prozentwert und Prozentsatz haben im Text verschiedene Rollen.",
      rule: "Das Ganze ist der Grundwert G. Die Angabe mit dem Prozentzeichen ist der Prozentsatz. Der Teil, um den es geht, ist der Prozentwert W.",
      next: "Lies den Satz noch einmal. Wovon werden die Prozente genommen?",
    };
    case "prozent-figur": return {
      why: "Prozent heißt Hundertstel. Der Anteil hängt davon ab, in wie viele gleich große Teile die Figur geteilt ist.",
      rule: "Zähle die gefärbten Teile und alle Teile. Bringe den Bruch dann auf den Nenner hundert.",
      next: "Zähle noch einmal: Wie viele Teile hat die ganze Figur?",
    };
    case "prozent-kopf": return {
      why: "Bequeme Prozentsätze sind einfache Brüche des Ganzen.",
      rule: "Viele Prozentsätze sind einfache Brüche des Ganzen, zum Beispiel die Hälfte, ein Viertel, ein Fünftel oder ein Zehntel.",
      next: "Welcher einfache Bruch gehört zu diesem Prozentsatz? Rechne damit.",
    };
    case "prozent-dreisatz": return {
      why: "Im Dreisatz rechnest du immer über 1 %, links und rechts gleich.",
      rule: "Was du auf der einen Seite rechnest, rechnest du auch auf der anderen Seite.",
      next: "Schau auf den Pfeil neben deiner Zeile. Rechne auf beiden Seiten genau das.",
    };
    case "prozent-formel": return {
      why: "In der Formel hat jede Größe ihren festen Platz.",
      rule: "Setze G, W und p an die richtige Stelle in der Formel. p ist die Zahl vor dem Prozentzeichen.",
      next: "Prüfe, ob jede Zahl an der richtigen Stelle der Formel steht. Rechne dann Zähler und Nenner aus.",
    };
    case "prozent-darstellung": return {
      why: "Prozent heißt Hundertstel. Prozentsatz, Bruch mit dem Nenner hundert und Dezimalzahl sind nur verschiedene Schreibweisen.",
      rule: "Der Bruchstrich heißt geteilt. Geteilt durch hundert rückt das Komma zwei Stellen nach links, mal hundert zwei Stellen nach rechts.",
      next: "Zähle die Stellen, um die das Komma rückt. Denk an Cent und Euro.",
    };
    case "prozent-faktor": return {
      why: "Der Faktor ist der neue Prozentsatz als Dezimalzahl.",
      rule: "Das Ganze am Anfang ist hundert Prozent. Bei mehr kommt die Änderung dazu, bei weniger wird sie abgezogen. Dann teilst du durch hundert.",
      next: "Wie viel Prozent sind es nach der Änderung? Schreibe diesen Prozentsatz als Dezimalzahl.",
    };
    case "prozent-bruch": return {
      why: "Prozent heißt Hundertstel. Ein Bruch mit dem Nenner 100 zeigt den Prozentsatz direkt.",
      rule: "Oben steht der Teil, unten das Ganze. Kürze oder erweitere, bis unten hundert steht.",
      next: "Mit welcher Zahl wird der Nenner zu 100?",
    };
    case "zinseszins": return {
      why: "Beim Zinseszins kommen die Zinsen jedes Jahr zum Kapital dazu und werden im nächsten Jahr mitverzinst.",
      rule: "Die Zinsen eines Jahres rechnest du vom Kapital am Anfang dieses Jahres.",
      next: "Rechne die Zinsen für das erste Jahr aus und addiere sie. Mit dem neuen Kapital rechnest du das nächste Jahr.",
    };
    case "zins": return {
      why: "Zinsrechnung ist Prozentrechnung. Das Kapital K ist der Grundwert, die Zinsen Z sind der Prozentwert.",
      rule: "Das Kapital K ist das Ganze. Die Zinsen Z sind der Teil, der in einem Jahr dazukommt.",
      next: "Schreib zuerst auf, was gegeben und was gesucht ist. Rechne dann mit dem Dreisatz oder mit der Formel.",
    };
    case "zins-dreisatz": return {
      why: "Im Dreisatz rechnest du immer über 1 % bzw. 1 €, links und rechts gleich.",
      rule: "Was du auf der einen Seite rechnest, rechnest du auch auf der anderen Seite. Das Kapital K ist das Ganze.",
      next: "Schau auf den Pfeil neben deiner Zeile. Rechne auf beiden Seiten genau das.",
    };
    case "zins-formel": return {
      why: "In der Formel hat jede Größe ihren festen Platz.",
      rule: "Setze K, Z und p an die richtige Stelle in der Formel. p ist die Zahl vor dem Prozentzeichen.",
      next: "Prüfe, ob jede Zahl an der richtigen Stelle der Formel steht. Rechne dann Zähler und Nenner aus.",
    };
    case "bruch": return {
      why: "Bei Brüchen ist wichtig, welche Rolle Zähler und Nenner in der Aufgabe haben.",
      rule: "Der Nenner zählt gleich große Teile; der Zähler zählt davon die betrachteten Teile.",
      next: "Prüfe zuerst, ob die Teile gleich groß sind, und ordne dann Zähler und Nenner zu.",
    };
    case "dezimal": return {
      why: "Bei Dezimalzahlen entscheidet der Stellenwert jeder Ziffer.",
      rule: "Ziffern werden von links nach rechts nach ihrem Stellenwert verglichen.",
      next: "Richte die Kommas untereinander aus und prüfe die Stellen von links nach rechts.",
    };
    case "zufall": return {
      why: "Bei Zufallsaufgaben muss klar sein, welche Ergebnisse gezählt werden.",
      rule: "Zähle die betrachteten Ergebnisse und unterscheide günstige von möglichen Ergebnissen.",
      next: "Schreibe zuerst die möglichen Ergebnisse auf und markiere anschließend die betrachteten Fälle.",
    };
    case "zufallsexperiment": return {
      why: "Bei einem Zufallsexperiment kennt man die möglichen Ergebnisse vorher, aber nicht, welches davon eintritt.",
      rule: "Es muss mehr als ein mögliches Ergebnis geben, und der einzelne Ausgang darf nicht vorher feststehen.",
      next: "Prüfe getrennt, ob mehrere Ergebnisse möglich sind und ob vorher offen ist, welches eintritt.",
    };
    case "laplace": return {
      why: "Bei einer Laplace-Aufgabe muss klar sein, wie viele Ergebnisse zum Ereignis passen und wie viele insgesamt möglich sind.",
      rule: "Die Wahrscheinlichkeit ist die Anzahl günstiger Ergebnisse geteilt durch die Anzahl aller möglichen Ergebnisse.",
      next: "Schreibe alle möglichen Ergebnisse auf. Markiere die passenden und zähle günstige und mögliche Ergebnisse getrennt.",
    };
    case "gleichung": return {
      why: "Bei einer Gleichung muss die Gleichheit nach jedem Rechenschritt erhalten bleiben.",
      rule: "Eine Gleichung bleibt richtig, wenn du auf beiden Seiten denselben Schritt ausführst.",
      next: "Führe den nächsten Umformungsschritt auf beiden Seiten aus und prüfe die Variable.",
    };
    case "termwert": return {
      why: "In einem Term ersetzt jede Variable die Zahl, die in der Aufgabe zu ihr gehört.",
      rule: "Setze die Zahl für jede Variable ein; Klammern halten negative Zahlen zusammen. Danach gilt Punktrechnung vor Strichrechnung.",
      next: "Schreibe zuerst den Term mit eingesetzten Zahlen auf und rechne dann Klammern sowie Punktrechnungen vor den übrigen Schritten.",
    };
    case "terme": return {
      why: "Gleichartige Terme haben denselben Variablenteil und können deshalb zusammengefasst werden.",
      rule: "Addiere oder subtrahiere bei gleichartigen Termen nur die Koeffizienten; der Variablenteil bleibt stehen.",
      next: "Ordne die gleichartigen Variablenterme zusammen und rechne ihre Koeffizienten mit den Vorzeichen aus.",
    };
    case "arithmetik": return {
      why: "Die Klammern und Rechenzeichen bestimmen, welche Teile zuerst zusammengehören.",
      rule: "Klammern werden zuerst berechnet; danach gelten Punktrechnung vor Strichrechnung und die Reihenfolge von links nach rechts.",
      next: "Markiere zuerst die Klammern und arbeite die Rechnung anschließend Schritt für Schritt ab.",
    };
    case "rechenordnung": return {
      why: "Ohne die Klammern oder die richtige Rechenreihenfolge werden andere Teile zuerst berechnet.",
      rule: "Klammern kommen zuerst, danach Punktrechnung vor Strichrechnung; sonst rechnest du von links nach rechts.",
      next: "Markiere die Klammern und rechne danach die übrigen Schritte in der vorgeschriebenen Reihenfolge.",
    };
    case "vorzeichen-addition": return {
      why: "Bei negativen Zahlen müssen Rechenzeichen und Vorzeichen getrennt betrachtet werden.",
      rule: "Bei gleichen Vorzeichen werden die Beträge addiert; bei verschiedenen Vorzeichen werden sie voneinander abgezogen.",
      next: "Vergleiche zuerst die Vorzeichen und entscheide dann, ob du die Beträge addierst oder voneinander abziehst.",
    };
    case "vorzeichen-subtraktion": return {
      why: "Beim Subtrahieren einer negativen Zahl kann sich die Richtung der Rechnung ändern.",
      rule: "Eine Zahl zu subtrahieren ist dasselbe, wie ihre Gegenzahl zu addieren.",
      next: "Schreibe die Gegenzahl auf und rechne danach als Addition weiter.",
    };
    case "vorzeichen-multiplikation": return {
      why: "Das Vorzeichen des Produkts hängt davon ab, ob die Faktoren gleiche oder verschiedene Vorzeichen haben.",
      rule: "Gleiche Vorzeichen ergeben ein positives Produkt, verschiedene Vorzeichen ein negatives.",
      next: "Bestimme erst das Vorzeichen und multipliziere dann die Beträge.",
    };
    case "vorzeichen-division": return {
      why: "Bei einem Quotienten müssen Vorzeichen und Zahlenwerte getrennt geprüft werden.",
      rule: "Gleiche Vorzeichen ergeben einen positiven Quotienten, verschiedene einen negativen.",
      next: "Bestimme zuerst das Vorzeichen und teile danach die Beträge.",
    };
    case "rational": return {
      why: "Bei rationalen Zahlen entscheiden Vorzeichen und Betrag.",
      rule: "Bestimme zuerst das Vorzeichen und rechne danach mit den Beträgen.",
      next: "Prüfe zuerst, ob die Zahl positiv oder negativ ist, und rechne dann mit ihrem Betrag weiter.",
    };
    case "zuordnung": return {
      why: "Bei einer Zuordnung müssen die zusammengehörenden Größen in der richtigen Richtung betrachtet werden.",
      rule: "Vergleiche, wie sich Ausgangsgröße und zugeordnete Größe gemeinsam verändern.",
      next: "Ordne zuerst die Größen und Einheiten und prüfe dann die passende Zuordnungsregel.",
    };
    default: return undefined;
  }
}

function equationWorkedLines(instruction: string, hint: string, explanation: string, blockId?: string): WorkedLine[] | undefined {
  if (blockId === "gleichung-probieren") {
    const match = explanation.match(/(?:Die Lösung liegt zwischen ([^.]*)\.\s*)?Für\s+([a-z])\s*=\s*([^:;]+):\s*(.+?)\s*=\s*(.+?)\s*$/iu);
    if (!match) return undefined;
    const [, interval, variable, value, leftValue, rightValue] = match;
    const same = compact(leftValue) === compact(rightValue);
    return [
      ...(interval ? [{ title: "Lösung eingrenzen", text: `Die Tabelle zeigt: Die Lösung liegt zwischen ${interval}.` }] : []),
      { title: "Probe einsetzen", text: `Ich setze ${variable} = ${value} in die Gleichung ein. Die linke Seite ergibt ${leftValue}, die rechte Seite ${rightValue}.`, calc: [`${variable} = ${value}`, `linke Seite = ${leftValue}`, `rechte Seite = ${rightValue}`] },
      { title: "Gleichheit prüfen", text: same ? `Beide Seiten haben denselben Wert (${leftValue}). Deshalb ist ${variable} = ${value} die Lösung.` : `Die Seiten haben verschiedene Werte (${leftValue} und ${rightValue}); ${variable} = ${value} ist noch keine Lösung.`, calc: [`${leftValue} ${same ? "=" : "≠"} ${rightValue}`] },
    ];
  }
  if (blockId !== "gleichung-umformung-ausfuehren" && blockId !== "gleichung-umformung-waehlen") return undefined;
  const items = explanation.split(/\s*;\s*/).map(compact).filter(Boolean);
  const lines = items.flatMap((item, index): WorkedLine[] => {
    const match = item.match(/^(.+?)\s*\|\s*(.+?)\s*→\s*(.+)$/u);
    if (!match) return [{ title: `Umformung ${index + 1}`, text: explainWorkedChunk(item, { instruction, hint, blockId, topic: "gleichung" }), calc: [item] }];
    const [, before, command, after] = match;
    const action = command.match(/([+−–:]|[·×*])\s*(.+)$/u);
    if (!action) return [{ title: `Umformung ${index + 1}`, text: `Die Zeilen ${before} und ${after} müssen dieselbe Gleichung beschreiben.`, calc: [before, command, after] }];
    const [, sign, amount] = action;
    const operation = sign === "−" || sign === "–" ? `Ich subtrahiere ${amount} auf beiden Seiten` : sign === "+" ? `Ich addiere ${amount} auf beiden Seiten` : sign === ":" ? `Ich teile beide Seiten durch ${amount}` : `Ich multipliziere beide Seiten mit ${amount}`;
    return [{
      title: `Umformung ${index + 1}`,
      text: `${operation}, damit die Gleichung gleichwertig bleibt. So wird aus ${before} die neue Zeile ${after}.`,
      calc: [before, command, after],
    }];
  });
  if (lines.length === 1) lines.unshift({ title: "Regel beachten", text: "Bei einer Gleichung führe ich dieselbe Rechenoperation auf beiden Seiten aus." });
  return lines;
}

function workedLines(instruction: string, hint: string, explanation: string, blockId?: string): WorkedLine[] {
  const equationLines = equationWorkedLines(instruction, hint, explanation, blockId);
  if (equationLines?.length) return equationLines;
  return literalWorkedLines(explanation, instruction, hint);
}

type ArithmeticNode = { value: number; op?: string; left?: ArithmeticNode; right?: ArithmeticNode };

function displayValue(value: number): string {
  return formatNumber(Math.round(value * 1e8) / 1e8).replace(/^-/, "−");
}

function evaluateArithmetic(source: string): ArithmeticNode | null {
  const normalized = source
    .replace(/−|–/g, "-").replace(/[×·]/g, "*").replace(/÷|:/g, "/")
    .replace(/(\d),(?=\d)/g, "$1.").replace(/(\d|\))(?=\()/g, "$1*");
  const tokens = normalized.match(/\d+(?:\.\d+)?|[()+*/-]/g) ?? [];
  if (!tokens.length || tokens.join("") !== normalized.replace(/\s/g, "")) return null;
  let at = 0;
  const primary = (): ArithmeticNode | null => {
    const token = tokens[at++];
    if (token === "(" ) {
      const node = expression();
      if (tokens[at++] !== ")") return null;
      return node;
    }
    if (token === "+" || token === "-") {
      const child = primary();
      return child ? { value: token === "-" ? -child.value : child.value } : null;
    }
    if (token && /^\d/.test(token)) return { value: Number(token) };
    return null;
  };
  const product = (): ArithmeticNode | null => {
    let left = primary();
    while (left && (tokens[at] === "*" || tokens[at] === "/")) {
      const op = tokens[at++], right = primary();
      if (!right || (op === "/" && right.value === 0)) return null;
      left = { value: op === "*" ? left.value * right.value : left.value / right.value, op, left, right };
    }
    return left;
  };
  const expression = (): ArithmeticNode | null => {
    let left = product();
    while (left && (tokens[at] === "+" || tokens[at] === "-")) {
      const op = tokens[at++], right = product();
      if (!right) return null;
      left = { value: op === "+" ? left.value + right.value : left.value - right.value, op, left, right };
    }
    return left;
  };
  const result = expression();
  return result && at === tokens.length ? result : null;
}

function inlineNumbers(value: unknown): number[] {
  if (Array.isArray(value)) return value.flatMap(inlineNumbers);
  if (!value || typeof value !== "object") return [];
  const item = value as Record<string, unknown>;
  if (item.gap === "number") return [];
  if (item.frac && typeof item.frac === "object") {
    const f = item.frac as Record<string, unknown>;
    const num = typeof f.num === "number" ? f.num : undefined;
    const den = typeof f.den === "number" ? f.den : undefined;
    const whole = typeof f.whole === "number" ? f.whole : 0;
    if (num !== undefined && den && den !== 0) return [whole + num / den];
  }
  return Object.entries(item).flatMap(([key, child]) => key === "answer" && item.gap === "number" ? [] : inlineNumbers(child));
}

function inlineFractionValue(value: unknown): number | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as Record<string, unknown>;
  if (!item.frac || typeof item.frac !== "object") return undefined;
  const frac = item.frac as Record<string, unknown>;
  if (typeof frac.num !== "number" || typeof frac.den !== "number" || frac.den === 0) return undefined;
  return (typeof frac.whole === "number" ? frac.whole : 0) + frac.num / frac.den;
}

function numberFromText(value: unknown): number | undefined {
  const text = Array.isArray(value) ? value.filter((part): part is string => typeof part === "string").join("") : typeof value === "string" ? value : "";
  const match = text.trim().match(/^[−-]?\d+(?:[,.]\d+)?(?:\s*\/\s*\d+)?$/);
  if (!match) return undefined;
  const shown = match[0].replace("−", "-").replace(",", ".");
  const fraction = shown.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  return fraction ? Number(fraction[1]) / Number(fraction[2]) : Number(shown);
}

function assignedValue(parts: unknown, variable: string): number | undefined {
  const sequence = Array.isArray(parts) ? parts : [parts];
  for (let i = 0; i < sequence.length; i++) {
    if (typeof sequence[i] !== "string") continue;
    const text = sequence[i] as string;
    const match = text.match(new RegExp(`(?:^|\\b)${variable}\\s*=\\s*([−-]?\\d+(?:[,.]\\d+)?(?:\\s*\\/\\s*\\d+)?)(?=\\s*[:;,]|$)`));
    if (match) return numberFromText(match[1]);
    const signOnly = text.match(new RegExp(`(?:^|\\b)${variable}\\s*=\\s*([−-]?)\\s*$`));
    if (signOnly) {
      const fraction = inlineFractionValue(sequence[i + 1]);
      if (fraction !== undefined) return signOnly[1] ? -Math.abs(fraction) : fraction;
    }
  }
  return undefined;
}

function numberGaps(value: unknown): number {
  if (Array.isArray(value)) return value.reduce((sum, child) => sum + numberGaps(child), 0);
  if (!value || typeof value !== "object") return 0;
  const item = value as Record<string, unknown>;
  if (item.gap === "number") return 1;
  return Object.values(item).reduce<number>((sum, child) => sum + numberGaps(child), 0);
}

function numberGapAnswers(value: unknown): number[] {
  if (Array.isArray(value)) return value.flatMap(numberGapAnswers);
  if (!value || typeof value !== "object") return [];
  const item = value as Record<string, unknown>;
  if (item.gap === "number" && typeof item.answer === "number") return [item.answer];
  return Object.values(item).flatMap(numberGapAnswers);
}

/** Lösungsweg-Zeile zur Antwort – nur wenn eindeutig (genau eine Ergebnis- bzw. Fundstelle), sonst NO_ROW. */
function optionNamed(text: string, option: string): boolean {
  const words = (value: string) => value.toLocaleLowerCase("de").replace(/[^a-z0-9äöüß]+/g, " ").trim();
  const label = words(option);
  return !!label && (` ${words(text)} `).includes(` ${label} `);
}

function confirmsOption(text: string): boolean {
  return /(?:\b(?:auch|ebenfalls)\b.{0,50}\b(?:stimmt|passt|gehört|ist|sind|entsteht|verdeckt|liegt|trifft)\b|\b(?:passende|richtige|korrekte)\s+(?:möglichkeit|option|antwort|zahl|auswahl)\b.{0,50}\b(?:fehlt|ausgelassen|dazu|gehört)\b)/i.test(text);
}

/** Erste Zeile, deren Text oder Rechnung den Wert nennt – nur wenn genau eine Zeile passt. */
function mentionedRow(lines: WorkedLine[], value: number | undefined): number {
  if (value === undefined) return NO_ROW;
  const any = lines.flatMap((line, index) => [line.text, ...(line.calc ?? [])].some((text) => mentionsNumber(text, value)) ? [index] : []);
  return any.length === 1 ? any[0]! : NO_ROW;
}

function uniqueAnswerRow(lines: WorkedLine[], answer: number | undefined): number {
  if (answer === undefined) return lines.length === 1 ? 0 : NO_ROW;
  const terminal = lines.flatMap((line, index) => terminalAnswerRow([line], answer) === 0 ? [index] : []);
  if (terminal.length === 1) return terminal[0]!;
  if (terminal.length > 1) return NO_ROW;
  return mentionedRow(lines, answer);
}

function terminalAnswerRow(lines: WorkedLine[], answer: number): number | undefined {
  const variants = [...new Set([formatNumber(answer).replace(/[\u202f\u00a0\u2009]/g, " "), String(answer).replace(".", ",")])];
  for (let i = 0; i < lines.length; i++) {
    for (const calculation of lines[i].calc ?? []) {
      if (variants.some((variant) => {
        const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?");
        return new RegExp(`(?:=|≙|→)\\s*[−-]?${escaped}(?:\\s*(?:[\\p{L}%°€]+))?\\.?$`, "u").test(calculation);
      })) return i;
    }
  }
  return undefined;
}

function mappedWorkedRows(content: Content[], lines: WorkedLine[], blockId?: string): number[] | undefined {
  if (blockId !== "dreisatz-direkt-berechnen" && blockId !== "prozentwert-dreisatz" && blockId !== "zinseszins-tabelle" && blockId !== "zinseszins-faktor") return undefined;
  if (blockId === "zinseszins-faktor") {
    const answers = numberGapAnswers(content);
    if (lines.length === 4 && answers.length === 3) return [1, 2, 3];
    if (lines.length === 2 && answers.length === 2) return [0, 1];
    if (lines.length === 2 && answers.length === 1) return [1];
  }
  const table = content.find((node) => node && typeof node === "object" && (node as Record<string, unknown>).t === "table") as Record<string, unknown> | undefined;
  const rows = table && Array.isArray(table.rows) ? table.rows as unknown[][][] : [];
  const output: number[] = [];
  if (rows.length) {
    for (const row of rows) {
      const gaps = numberGaps(row);
      if (!gaps) continue;
      const label = Array.isArray(row[0]) ? row[0].filter((part): part is string => typeof part === "string").join("").trim() : "";
      let index = label
        ? lines.findIndex((line) => [line.title ?? "", ...(line.calc ?? []), line.text].some((value) => value?.toLocaleLowerCase("de").includes(label.toLocaleLowerCase("de"))))
        : -1;
      if (index < 0) {
        const answer = numberGapAnswers(row)[0];
        index = answer === undefined ? -1 : terminalAnswerRow(lines, answer) ?? -1;
      }
      const rowIndex = index >= 0 ? index : lines.length - 1;
      for (let i = 0; i < gaps; i++) output.push(rowIndex);
    }
    if (output.length) return output;
  }
  return numberGapAnswers(content).map((answer) => terminalAnswerRow(lines, answer) ?? lines.length - 1);
}

function factorWorkedLines(step: Step): WorkedLine[] | undefined {
  const [ratioSource, formulaSource] = step.explanation.split(/,\s*also\s*/i);
  const ratio = ratioSource?.match(/([\d.,]+(?:\s*[\p{L}€]+)?)\s*:\s*([\d.,]+)\s*=\s*([\d.,]+)(?:\s*\(([^)]+)\)|\s*([\p{L}€][^,;]*))?/u);
  const formula = step.explanation.match(/y\s*=\s*([\d.,]+)\s*[·×]\s*(x|[\d.,]+)(?:\s*=\s*([\d.,]+))?\s*([\p{L}€]*)/iu);
  if (!ratio) {
    if (!formula) return undefined;
    const [, factor, input, result, unit = ""] = formula;
    if (input.toLocaleLowerCase("de") === "x") {
      return [{ title: "Zuordnungsvorschrift aufstellen", text: `Bei einer proportionalen Zuordnung ist der Zielwert der Proportionalitätsfaktor mal Ausgangswert. Daher lautet die Vorschrift y = ${factor} · x.`, calc: [`y = ${factor} · x`] }];
    }
    const source = `${step.instruction} ${step.hint} ${step.content.map(inlineText).join(" ")}`.toLocaleLowerCase("de");
    const noun = /münz/.test(source) ? "Münze" : /karte/.test(source) ? "Karte" : /preis|kost/.test(source) ? "Stück" : "Ausgangseinheit";
    const article = noun === "Stück" ? "ein" : "eine";
    const plural = noun === "Münze" ? "Münzen" : noun === "Karte" ? "Karten" : noun === "Stück" ? "Stück" : "Ausgangseinheiten";
    const factorValue = germanNumber(factor), inputValue = germanNumber(input), resultValue = result ? germanNumber(result) : undefined;
    const singleValue = unit ? `${factorValue} ${unit}` : factorValue;
    const lines: WorkedLine[] = [{ title: "Wert pro Ausgangseinheit bestimmen", text: `${singleValue} ist der zugeordnete Wert für ${article} ${noun}.`, calc: [`${singleValue} pro ${noun}`] }];
    lines.push({ title: "Zielwert berechnen", text: `Für ${inputValue} ${plural} nehme ich den Wert pro ${noun} ${inputValue}-mal. Das ergibt ${resultValue ?? "den gesuchten Zielwert"}${unit ? ` ${unit}` : ""}: ${factorValue} · ${inputValue}${resultValue ? ` = ${resultValue}` : ""}${unit ? ` ${unit}` : ""}.`, calc: [`${factorValue} · ${inputValue}${resultValue ? ` = ${resultValue}` : ""}${unit ? ` ${unit}` : ""}`] });
    return lines;
  }
  const resultUnit = compact(ratio[4] ?? ratio[5] ?? "");
  const ratioText = `${germanNumber(ratio[1])} : ${germanNumber(ratio[2])} = ${germanNumber(ratio[3])}${resultUnit ? ` ${resultUnit}` : ""}`;
  const lines: WorkedLine[] = [{
    title: "Wert pro Ausgangseinheit bestimmen",
    text: `Der Proportionalitätsfaktor gibt den zugeordneten Wert für eine Ausgangseinheit an. Ich teile den bekannten Wert durch die Anzahl der Ausgangseinheiten: ${ratioText}.`,
    calc: [ratioText],
  }];
  const formulaInTail = formulaSource?.match(/y\s*=\s*([\d.,]+)\s*[·×]\s*(x|[\d.,]+)(?:\s*=\s*([\d.,]+))?\s*([\p{L}€]*)/iu);
  if (formulaInTail) {
    const [, factor, input, result, unit = ""] = formulaInTail;
    if (input.toLocaleLowerCase("de") === "x") {
      lines.push({ title: "Zuordnungsvorschrift aufstellen", text: `Bei einer proportionalen Zuordnung ist der Zielwert der Proportionalitätsfaktor mal Ausgangswert. Daher lautet die Vorschrift y = ${factor} · x.`, calc: [`y = ${factor} · x`] });
    } else {
      lines.push({ title: "Zielwert berechnen", text: `Für ${input} Ausgangseinheiten nehme ich den Wert pro Einheit ${factor} ${resultUnit} ${input}-mal. So erhalte ich ${result ?? ""} ${unit}: ${factor} · ${input} = ${result}.`, calc: [`${factor} · ${input} = ${result}${unit ? ` ${unit}` : ""}`] });
    }
  }
  return lines;
}

function directDreisatzWorkedLines(step: Step, introText: string): WorkedLine[] | undefined {
  const parts = step.explanation.split(/;\s*/);
  if (parts.length < 2) return undefined;
  const first = parts[0].match(/^\s*([\d.,]+)\s*([\p{L}€]*)\s*:\s*([\d.,]+)\s*=\s*([\d.,]+)\s*([\p{L}€]*)/u);
  if (!first) return undefined;
  const second = parts[1].match(/^\s*([\d.,]+)\s*([\p{L}€]*)\s*[·×*]\s*([\d.,]+)\s*=\s*([\d.,]+)\s*([\p{L}€]*)/u);
  const givenInput = introText.match(/(?:in|für)\s+([\d.,]+)\s+([\p{L}]+)/iu) ?? introText.match(/([\d.,]+)\s+([\p{L}]+)/u);
  const wantedInput = step.instruction.match(/(?:in|für)\s+([\d.,]+)\s+([\p{L}]+)/iu) ?? step.instruction.match(/([\d.,]+)\s+([\p{L}]+)/u);
  const unitInput = wantedInput?.[2] ?? givenInput?.[2] ?? "Einheit";
  const perUnit = germanNumber(first[4]);
  const fmt = germanNumber;
  const singularIngredient = (name: string) => ({ Eier: "Ei", Prisen: "Prise", Karten: "Karte", Münzen: "Münze", Stücke: "Stück" } as Record<string, string>)[name] ?? name;
  const ingredientQuantity = (amount: string, unit: string, ingredient: string) => {
    const label = Number(amount.replace(",", ".")) === 1 ? singularIngredient(ingredient.trim()) : ingredient.trim();
    return `${fmt(amount)}${unit ? ` ${unit}` : ""} ${label}`;
  };
  const dativePlural = (unit: string) => unit === "Kekse" ? "Keksen" : unit === "Äpfel" ? "Äpfeln" : unit === "Hefte" ? "Heften" : unit;
  if (!second) {
    const base = introText.match(/für\s+([\d.,]+)\s+([\p{L}]+)/iu);
    const target = step.instruction.match(/([\d.,]+)\s+([\p{L}]+)/u);
    const baseAmount = base?.[1] ?? first[3];
    const baseUnit = base?.[2] ?? unitInput;
    const targetAmount = target?.[1] ?? first[1];
    const targetUnit = target?.[2] ?? unitInput;
    const ingredients = parts.slice(1).flatMap((part): WorkedLine[] => {
      const row = part.match(/^\s*([^:]+):\s*([\d.,]+)\s*[·×*]\s*([\d.,]+)\s*=\s*([\d.,]+)\s*([\p{L}€]*)/u);
      if (!row) return [];
      const [, ingredient, amount, factor, result, unit = ""] = row;
      const amountWithUnit = ingredientQuantity(amount, unit, ingredient);
      const resultWithUnit = ingredientQuantity(result, unit, ingredient);
      return [{
        title: `${ingredient.trim()} für die Zielmenge berechnen`,
        text: `Für die Grundmenge von ${fmt(baseAmount)} ${dativePlural(baseUnit)} braucht man ${amountWithUnit}. Die Zielmenge ${fmt(targetAmount)} ${targetUnit} ist ${fmt(factor)}-mal so groß; deshalb rechne ich ${amountWithUnit} · ${fmt(factor)} = ${resultWithUnit}.`,
        calc: [`${amountWithUnit} · ${fmt(factor)} = ${resultWithUnit}`],
      }];
    });
    if (!ingredients.length) return undefined;
    return [
      { title: "Vervielfachungsfaktor bestimmen", text: `Das Grundrezept ist für ${fmt(first[3])} ${unitInput}, die Aufgabe für ${fmt(first[1])} ${unitInput}. Der Faktor ist ${fmt(first[1])} : ${fmt(first[3])} = ${perUnit}; jede Zutatenmenge wird damit ${perUnit}-mal genommen.`, calc: [`${fmt(first[1])} : ${fmt(first[3])} = ${perUnit}`] },
      ...ingredients,
    ];
  }
  // „Wert pro Einheit“ ohne verlässliche Einheiten würde Sätze wie „Zu 2 Stunden gehören 24 .“ ergeben –
  // dann lieber den wörtlichen Weg aus explanation.
  return undefined;
}

function tableVorschriftWorkedLines(step: Step, introText: string): WorkedLine[] | undefined {
  const table = step.content.find((node) => node?.t === "table") as unknown as Obj | undefined;
  const headRows = Array.isArray(table?.head) ? table!.head as unknown[][] : [];
  const firstHead = headRows.length ? inlineText(headRows[0]).trim() : "";
  const countUnit = firstHead.match(/Anzahl der\s+(.+)/i)?.[1] ?? "Einheiten";
  const euro = (value: number) => `${value.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const entries = [
    ...[...step.explanation.matchAll(/(?:^|[;.]\s*)(\d+)\s*min\s*→\s*[^;]+?=\s*([\d.,]+)\s*€/giu)],
    ...[...step.explanation.matchAll(/(?:^|[;.]\s*)(\d+)\s*→\s*([\d.,]+)\s*€/giu)],
  ].map((match) => ({ x: Number(match[1]), y: Number(match[2].replace(",", ".")) }));
  if (entries.length) {
    const lines: WorkedLine[] = [];
    const boot = introText.match(/angefangene halbe Stunde(?: kostet| zu je)?\s*([\d.,]+)\s*€/iu);
    if (boot) {
      const rate = Number(boot[1].replace(",", "."));
      lines.push({ title: "Abrechnungseinheit erkennen", text: `Jede angefangene halbe Stunde kostet ${euro(rate)}. Auch ein Rest von einer halben Stunde zählt als ganze Abrechnungseinheit.` });
      for (const { x, y } of entries) {
        const periods = Math.ceil(x / 30);
        lines.push({ title: `${x} Minuten berechnen`, text: `In ${x} Minuten sind ${periods} halbe Stunden angefangen. Deshalb rechne ich ${periods} · ${euro(rate)} = ${euro(y)}.`, calc: [`${periods} · ${euro(rate)} = ${euro(y)}`] });
      }
      return lines;
    }
    const singlePrice = introText.match(/kostet\s+([\d.,]+)\s*€/iu);
    const card = introText.match(/(\d+)er[- ]Karte\s+kostet\s+([\d.,]+)\s*€/iu);
    if (singlePrice && card) {
      const one = Number(singlePrice[1].replace(",", "."));
      const size = Number(card[1]), cardPrice = Number(card[2].replace(",", "."));
      for (const { x, y } of entries) {
        const candidates = Array.from({ length: Math.ceil(x / size) + 1 }, (_, packs) => ({
          packs,
          singles: Math.max(0, x - packs * size),
          cost: packs * cardPrice + Math.max(0, x - packs * size) * one,
        })).sort((a, b) => a.cost - b.cost);
        const best = candidates.find((candidate) => Math.abs(candidate.cost - y) < 0.011) ?? candidates[0];
        const method = best.packs
          ? `${best.packs} ${best.packs === 1 ? "Karte" : "Karten"} à ${euro(cardPrice)}${best.singles ? ` plus ${best.singles} Einzelticket${best.singles === 1 ? "" : "s"} à ${euro(one)}` : ""}`
          : `${x} Einzeltickets à ${euro(one)}`;
        lines.push({ title: `Günstigsten Preis für ${x} bestimmen`, text: `Einzelkauf kostet ${euro(x * one)}. Am günstigsten ist ${method}; das ergibt ${euro(y)}.`, calc: [method, euro(y)] });
      }
      return lines;
    }
    const base = introText.match(/(?:kostet|beträgt)\s+(?:[^.]*?\s)?([\d.,]+)\s*€/iu)?.[1];
    const rate = introText.match(/jede weitere[^.]*?([\d.,]+)\s*€/iu)?.[1];
    if (base && rate) {
      const start = Number(base.replace(",", ".")), each = Number(rate.replace(",", "."));
      const threshold = /erste zwei Stunden|ersten zwei Stunden/i.test(introText) ? 2 : 1;
      const unit = /zone/i.test(introText) ? "Zonen" : /stunde/i.test(introText) ? "Stunden" : countUnit;
      const cap = introText.match(/(?:höchstens|nie mehr als|maximal)\s+([\d.,]+)\s*€/iu)?.[1];
      const maximum = cap ? Number(cap.replace(",", ".")) : undefined;
      lines.push({ title: "Preisregel aufstellen", text: `${euro(start)} gelten für die ersten ${threshold} ${unit}; jede weitere ${unit.replace(/n$/, "")} kostet ${euro(each)}${maximum === undefined ? "." : `, bis zum Höchstbetrag ${euro(maximum)}.`}` });
      for (const { x, y } of entries) {
        const extra = Math.max(0, x - threshold);
        const uncapped = start + extra * each;
        lines.push({ title: `Preis für ${x} ${unit} berechnen`, text: `${euro(start)} Grundpreis plus ${extra} weitere ${unit.replace(/n$/, "")} à ${euro(each)} ergibt ${euro(uncapped)}${maximum !== undefined && uncapped > maximum ? `; der Höchstbetrag begrenzt den Preis auf ${euro(y)}` : `, also ${euro(y)}`}.`, calc: [`${euro(start)} + ${extra} · ${euro(each)} = ${euro(uncapped)}`, `Tabellenpreis: ${euro(y)}`] });
      }
      return lines;
    }
  }
  const unitPrice = introText.match(/kostet\s+([\d.,]+)\s*€/iu)?.[1];
  const itemCount = firstHead.match(/Anzahl der\s+(.+)/i)?.[1] ?? countUnit;
  const products = [...step.explanation.matchAll(/(?:^|;\s*)(\d+)\s*[·×*]\s*([\d.,]+)\s*€\s*=\s*([\d.,]+)\s*€/gu)];
  if (unitPrice && products.length) {
    const price = Number(unitPrice.replace(",", "."));
    const itemName = introText.match(/^(?:Eine|Ein)\s+(.+?)\s+kostet/iu)?.[1] ?? "Einheit";
    return products.map((row) => {
      const [, count, , total] = row;
      const totalPrice = Number(total.replace(",", "."));
      return { title: `Preis für ${count} ${itemCount} berechnen`, text: `Der Einzelpreis beträgt ${euro(price)} je ${itemName}. Für ${count} ${itemCount} multipliziere ich den Einzelpreis mit der Anzahl: ${count} · ${euro(price)} = ${euro(totalPrice)}.`, calc: [`${count} · ${euro(price)} = ${euro(totalPrice)}`] };
    });
  }
  return undefined;
}

function zuordDarstellungWorkedLines(step: Step): WorkedLine[] | undefined {
  if (step.instruction !== "Ordne jeder Wortvorschrift die passende Wertetabelle zu.") return undefined;
  const mappings = step.explanation.split(/\s+·\s+/u).map((item) => item.trim()).filter(Boolean);
  const lines: WorkedLine[] = [];
  for (const mapping of mappings) {
    const arrow = mapping.indexOf("→");
    if (arrow < 0) return undefined;
    const rule = mapping.slice(0, arrow).trim();
    const table = mapping.slice(arrow + 1).trim();
    const pairs = [...table.matchAll(/(\d+)\s*→\s*(\d+)/gu)].map((match) => `${match[1]} → ${match[2]}`);
    if (!pairs.length) return undefined;
    lines.push({ title: "Wortvorschrift mit Wertepaaren abgleichen", text: `Die Vorschrift „${rule}“ passt zu den Tabellenwerten ${pairs.join(", ")}. Jeder Pfeil zeigt den zugeordneten Wert für eine Ausgangszahl.`, calc: pairs });
  }
  return lines.length ? lines : undefined;
}

function termExpression(instruction: string): string | null {
  return instruction.match(/\bTerms?\s+(.+?)(?:[.!?]|$)/i)?.[1]?.trim() ?? null;
}

function substitutedExpression(expression: string, values: Record<string, number>): string {
  let output = expression;
  for (const [variable, value] of Object.entries(values)) {
    const shown = (Number.isInteger(value) ? String(value) : String(value).replace(".", ",")).replace(/^-/, "−");
    output = output.replace(new RegExp(variable, "g"), `(${shown})`);
  }
  return output.replace(/(\)|\d)\s*\(/g, "$1 · (");
}

function termTrace(expression: string, values: Record<string, number>): WorkedLine[] {
  const substituted = substitutedExpression(expression, values);
  const entries = Object.entries(values).map(([name, value]) => `${name} = ${displayValue(value)}`).join(", ");
  const lines: WorkedLine[] = [{
    title: "Zahlen einsetzen",
    text: `Setze ${entries} in den Term ein.`,
    calc: [`${expression} → ${substituted}`],
  }];
  const tree = evaluateArithmetic(substituted);
  if (!tree) {
    lines.push({ title: "Rechenreihenfolge", text: "Rechne zuerst Klammern und Punktrechnungen aus.", calc: [substituted] });
    return lines;
  }
  const operations: ArithmeticNode[] = [];
  const visit = (node: ArithmeticNode) => {
    if (node.left) visit(node.left);
    if (node.right) visit(node.right);
    if (node.op) operations.push(node);
  };
  visit(tree);
  for (const node of operations) {
    const left = node.left!, right = node.right!;
    const sign = node.op === "*" ? "·" : node.op === "/" ? ":" : node.op === "-" ? "−" : "+";
    const point = node.op === "*" || node.op === "/";
    const leftValue = displayValue(left.value);
    const rightText = displayValue(right.value);
    const leftText = left.value < 0 ? `(${leftValue})` : leftValue;
    const rightShown = right.value < 0 ? `(${rightText})` : rightText;
    lines.push({
      title: point ? "Punktrechnung" : "Strichrechnung",
      text: point
        ? `Multiplizieren oder Dividieren kommt vor Addition und Subtraktion. Deshalb berechne ich zuerst ${leftText} ${sign} ${rightShown} und erhalte ${displayValue(node.value)}.`
        : node.op === "+"
          ? `Ich addiere die verbleibenden Werte ${leftText} und ${rightShown}; ihre Summe ist ${displayValue(node.value)}.`
          : `Ich ziehe ${rightShown} von ${leftText} ab; die Differenz ist ${displayValue(node.value)}.`,
      calc: [`${leftText} ${sign} ${rightShown} = ${displayValue(node.value)}`],
    });
  }
  if (!operations.length) lines.push({ title: "Wert ablesen", text: "Der eingesetzte Term enthält keine weitere Rechnung.", calc: [`${substituted} = ${displayValue(tree.value)}`] });
  return lines;
}

function resultFraction(value: unknown): { num: number; den: number } | undefined {
  if (Array.isArray(value)) {
    for (const child of value) {
      const found = resultFraction(child);
      if (found) return found;
    }
    return undefined;
  }
  if (!value || typeof value !== "object") return undefined;
  const item = value as Record<string, unknown>;
  if (item.frac && typeof item.frac === "object") {
    const frac = item.frac as Record<string, unknown>;
    const num = frac.num as Record<string, unknown> | undefined;
    const den = frac.den as Record<string, unknown> | undefined;
    if (num?.gap === "number" && typeof num.answer === "number" && den?.gap === "number" && typeof den.answer === "number" && den.answer !== 0) {
      return { num: num.answer, den: den.answer };
    }
  }
  for (const child of Object.values(item)) {
    const found = resultFraction(child);
    if (found) return found;
  }
  return undefined;
}

function termWorked(instruction: string, content: Content[], blockId: string): { lines: WorkedLine[]; gapRows: number[] } | null {
  if (blockId !== "term-wert-berechnen") return null;
  const expression = termExpression(instruction);
  if (!expression) return null;
  const variableNames = [...new Set(expression.match(/[a-z]/g) ?? [])];
  const lines: WorkedLine[] = [];
  const gapRows: number[] = [];
  const tables = content.filter((node) => node && typeof node === "object" && (node as Record<string, unknown>).t === "table") as Record<string, unknown>[];
  if (tables.length) {
    const table = tables[0];
    const rows = Array.isArray(table.rows) ? table.rows as unknown[][][] : [];
    for (const row of rows) {
      const values = row.slice(0, variableNames.length).map((cell) => inlineNumbers(cell)[0] ?? numberFromText(cell));
      if (values.some((v) => v === undefined)) continue;
      const trace = termTrace(expression, Object.fromEntries(variableNames.map((name, i) => [name, values[i]])));
      const start = lines.length;
      lines.push(...trace);
      const end = lines.length - 1;
      const outputs = numberGaps(row);
      for (let i = 0; i < outputs; i++) gapRows.push(end);
      if (!outputs && start === end) gapRows.push(end);
    }
  } else {
    const examples = content.filter((node) => node && typeof node === "object" && (node as Record<string, unknown>).t === "text") as Record<string, unknown>[];
    for (const example of examples) {
      if (variableNames.length !== 1) continue;
      const input = assignedValue(example.parts, variableNames[0]);
      if (input === undefined) continue;
      const trace = termTrace(expression, { [variableNames[0]]: input });
      const fraction = resultFraction(example.parts);
      const substituted = substitutedExpression(expression, { [variableNames[0]]: input });
      const result = evaluateArithmetic(substituted)?.value;
      if (fraction && result !== undefined && Math.abs(result - fraction.num / fraction.den) < 1e-8) {
        const fractionText = `${fraction.num < 0 ? "−" : ""}${Math.abs(fraction.num)}/${fraction.den}`;
        trace.push({
          title: "Als Bruch schreiben",
          text: "Schreibe den Dezimalwert als gleichwertigen Bruch.",
          calc: [`${displayValue(result)} = ${fractionText}`],
        });
      }
      const start = lines.length;
      lines.push(...trace);
      const end = lines.length - 1;
      const gaps = numberGaps(example.parts);
      const hasSubstitutionInputGap = /Setze die Zahlen für/i.test(instruction);
      for (let i = 0; i < gaps; i++) gapRows.push(hasSubstitutionInputGap && gaps > 1 && i === 0 ? start : end);
    }
  }
  return lines.length ? { lines, gapRows } : null;
}

function sssWorked(content: Content[], hint: string): { lines: WorkedLine[]; mismatchRow?: number; mixedUnits: boolean } | null {
  const table = content.find((node) => node && typeof node === "object" && (node as Record<string, unknown>).t === "table") as Record<string, unknown> | undefined;
  if (!table || !Array.isArray(table.rows)) return null;
  const parseLength = (cell: unknown): { name: string; cm: number; raw: string; unit: string } | null => {
    const raw = Array.isArray(cell) ? cell.map((part) => typeof part === "string" ? part : "").join("") : String(cell ?? "");
    const match = raw.match(/([a-z])\s*=\s*(\d+(?:[,.]\d+)?)\s*(mm|cm|dm)/i);
    if (!match) return null;
    const amount = Number(match[2].replace(",", "."));
    const unit = match[3].toLocaleLowerCase("de");
    return { name: match[1], cm: unit === "mm" ? amount / 10 : unit === "dm" ? amount * 10 : amount, raw, unit };
  };
  const pairs = (table.rows as unknown[][][]).map((row) => [parseLength(row[0]), parseLength(row[1])] as const).filter((pair): pair is readonly [{ name: string; cm: number; raw: string; unit: string }, { name: string; cm: number; raw: string; unit: string }] => !!pair[0] && !!pair[1]);
  if (pairs.length !== 3) return null;
  const lines: WorkedLine[] = [];
  let mismatchRow: number | undefined;
  const mixedUnits = pairs.some(([a, b]) => a.unit !== "cm" || b.unit !== "cm");
  const sortedCm = (side: 0 | 1) => pairs.map((pair) => pair[side].cm).sort((x, y) => x - y);
  const [sa, sb] = [sortedCm(0), sortedCm(1)];
  const allEqual = /Zeile für Zeile/i.test(hint) ? pairs.every(([a, b]) => Math.abs(a.cm - b.cm) <= 1e-8) : sa.every((v, i) => Math.abs(v - sb[i]!) <= 1e-8);
  if (/Zeile für Zeile/i.test(hint)) {
    pairs.forEach(([a, b], index) => {
      const unequal = Math.abs(a.cm - b.cm) > 1e-8;
      const row = lines.length;
      if (unequal && mismatchRow === undefined) mismatchRow = row;
      lines.push({ title: `Seitenpaar ${index + 1} prüfen`, text: `Vergleiche ${a.name} und ${b.name} in derselben Tabellenzeile.`, calc: [`${a.name}: ${displayValue(a.cm)} cm`, `${b.name}: ${displayValue(b.cm)} cm`, `${displayValue(a.cm)} cm ${unequal ? "≠" : "="} ${displayValue(b.cm)} cm`] });
    });
  } else {
    const left = pairs.map(([a]) => a).sort((a, b) => a.cm - b.cm);
    const right = pairs.map(([, b]) => b).sort((a, b) => a.cm - b.cm);
    lines.push({ title: "Seitenlängen ordnen", text: "Ordne die drei Seiten von ABC der Größe nach.", calc: [left.map((item) => `${displayValue(item.cm)} cm`).join(" < ")] });
    lines.push(mixedUnits
      ? { title: "Einheiten angleichen", text: "Lies die Seiten von DEF in Zentimetern ab und ordne sie ebenfalls.", calc: [right.map((item) => `${displayValue(item.cm)} cm`).join(" < ")] }
      : { title: "Seitenlängen ordnen", text: "Ordne die drei Seiten von DEF ebenfalls der Größe nach.", calc: [right.map((item) => `${displayValue(item.cm)} cm`).join(" < ")] });
    for (let i = 0; i < 3; i++) {
      const unequal = Math.abs(left[i].cm - right[i].cm) > 1e-8;
      const row = lines.length;
      if (unequal && mismatchRow === undefined) mismatchRow = row;
      lines.push({ title: `Größenpaar ${i + 1} prüfen`, text: "Vergleiche die gleichrangigen Seitenlängen in derselben Einheit.", calc: [`${displayValue(left[i].cm)} cm ${unequal ? "≠" : "="} ${displayValue(right[i].cm)} cm`] });
    }
  }
  const firstUnequal = pairs.find(([a, b]) => Math.abs(a.cm - b.cm) > 1e-8);
  const ordered = !/Zeile für Zeile/i.test(hint);
  const fazit = allEqual ? "alle drei Paare gleich → kongruent nach sss"
    : ordered ? "mindestens ein Paar verschieden → nicht kongruent"
      : `${displayValue(firstUnequal![0].cm)} cm ≠ ${displayValue(firstUnequal![1].cm)} cm → nicht kongruent`;
  lines.push({ title: "sss-Regel anwenden", text: "Beim Kongruenzsatz sss müssen alle drei Seitenlängen paarweise übereinstimmen.", calc: [fazit] });
  return { lines, mismatchRow, mixedUnits };
}

function safeDetailText(value: string | undefined, answer: number | undefined): string | undefined {
  if (!value) return undefined;
  return answer !== undefined && mentionsNumber(value, answer) ? undefined : value;
}


type EnrichContext = {
  topic: string;
  instruction?: string;
  hint?: string;
  /** sichtbarer Aufgabentext ohne Lösungen (für die Frage, ob eine Zahl in einer Meldung etwas verrät) */
  shown?: string;
  answer?: number;
  lines: WorkedLine[];
  omittedChoice?: boolean;
  /** Text der ausgelassenen richtigen Option (darf in der Karte nicht stehen) */
  omittedLabel?: string;
  blockId?: string;
  choiceAnswer?: number;
  mismatchRow?: number;
  congruenceActive?: boolean;
  mixedUnits?: boolean;
  rowOverride?: number;
  gapRows?: number[];
  gapCursor?: { index: number };
  /** Rückfrage aus Art und Einheit der Lücke (für die Fehlerkarte, nie der Tipp) */
  gapQuestion?: string;
  /** nächster Handgriff aus den Angaben der Aufgabe (nie der Tipp) */
  gapNext?: string;
};

function mistakeDetail<T extends Record<string, unknown>>(mistake: T, context: EnrichContext): T {
  const m = { ...mistake };
  const detail = m as T & MistakeDetail & { message?: string; option?: number };
  const ownOmission = context.omittedChoice && typeof detail.message === "string" && !/^Prüfe die Auswahl noch einmal\.$/.test(detail.message)
    && [detail.message, detail.why, detail.rule, detail.next].every((field) => !field || (!optionNamed(field, context.omittedLabel ?? "") && !confirmsOption(field)));
  if (context.omittedChoice && ownOmission) {
    Object.assign(detail, {
      why: detail.why || detail.message,
      next: detail.next || "Lies jede Antwort, die du nicht angekreuzt hast, noch einmal genau durch.",
      short: detail.short || detail.message,
      row: Number.isInteger(detail.row) && (detail.row as number) >= 0 && (detail.row as number) < context.lines.length ? detail.row : NO_ROW,
    });
    return m;
  }
  if (context.omittedChoice) {
    Object.assign(detail, {
      message: "Es fehlt noch mindestens eine richtige Antwort.",
      why: "Mindestens eine passende Antwort ist noch nicht angekreuzt.",
      tag: "Auswahl unvollständig",
      rule: "Prüfe jede Option einzeln anhand der Aufgabenfrage.",
      next: "Lies jede Antwort, die du nicht angekreuzt hast, noch einmal genau durch.",
      short: "Lies jede Antwort, die du nicht angekreuzt hast, noch einmal genau durch.",
      row: 0,
    });
    delete detail.nextShow;
    return m;
  }
  if (context.blockId === "thales-winkel" && context.answer === 90 && !(typeof detail.message === "string" && detail.message.trim())) {
    Object.assign(detail, {
      message: "Prüfe die Winkelbeziehungen in der Figur noch einmal.",
      why: "Der Durchmesser, der Halbkreis und die markierten Winkel geben Hinweise für die Rechnung.",
      tag: "Winkelbeziehung",
      rule: "Die Innenwinkel eines Dreiecks ergeben zusammen 180°. Nutze zusätzlich die Beziehungen aus der Zeichnung.",
      next: "Markiere den Durchmesser und die bekannten Winkel. Stelle eine passende Winkelgleichung auf.",
      short: "Markiere Durchmesser und bekannte Winkel und notiere die passende Beziehung.",
      row: 0,
    });
    delete detail.nextShow;
    return m;
  }
  if (context.blockId === "gleichung-loesen-einseitig" && /probe/i.test(context.instruction ?? "")) {
    Object.assign(detail, {
      message: "Prüfe die Lösung durch Einsetzen.",
      why: "Bei der Probe wird die gefundene Zahl in die ursprüngliche Gleichung eingesetzt.",
      tag: "Probe",
      rule: "Setze die Lösung in den linken Term ein, berechne ihn und vergleiche das Ergebnis mit der rechten Seite.",
      next: "Ersetze die Variable links durch deine Lösung, rechne den Term aus und vergleiche beide Seiten.",
      short: "Links einsetzen, ausrechnen und mit rechts vergleichen.",
      row: 0,
    });
    delete detail.nextShow;
    return m;
  }
  if (context.blockId === "kongruenz-sss-pruefen" && /passt zu keiner Seite/i.test(context.instruction ?? "")) {
    Object.assign(detail, {
      message: "Prüfe die Seitenlänge noch einmal.",
      why: "Für diese Frage zählt die Länge der gewählten DEF-Seite im Vergleich zu den drei Seiten von ABC.",
      tag: "Seitenvergleich",
      rule: "Vergleiche Seitenlängen in derselben Einheit. Eine Seite passt genau dann, wenn ABC eine gleich lange Seite hat.",
      next: "Lies die Länge der gewählten DEF-Seite ab, gleiche die Einheit bei Bedarf an und vergleiche sie mit allen drei ABC-Seiten.",
      short: "Vergleiche diese Länge in derselben Einheit mit allen drei ABC-Seiten.",
      row: 0,
    });
    delete detail.nextShow;
    return m;
  }
  if (context.congruenceActive && context.blockId === "kongruenz-sss-pruefen" && typeof detail.option === "number" && context.choiceAnswer !== undefined) {
    const wrongClaimIsCongruent = detail.option === 0;
    const mismatchRow = context.mismatchRow;
    const pairLine = mismatchRow === undefined ? undefined : context.lines[mismatchRow];
    const names = pairLine?.calc?.slice(0, 2).map((entry) => entry.split(":")[0]).filter(Boolean);
    const pair = names?.length === 2 ? `${names[0]} und ${names[1]}` : undefined;
    const inspectingMismatch = mismatchRow !== undefined && wrongClaimIsCongruent;
    Object.assign(detail, {
      message: "Prüfe die Seitenpaare noch einmal.",
      why: inspectingMismatch
        ? `Prüfe in Zeile ${mismatchRow + 1} besonders ${pair ?? "das markierte Seitenpaar"} und vergleiche die Längenwerte.`
        : "Die Beschriftungen stehen nicht zwingend in derselben Reihenfolge. Deshalb müssen alle drei Seitenlängen passend verglichen werden.",
      tag: "Seitenvergleich",
      rule: "Für sss werden alle drei Seitenlängen paarweise in derselben Einheit verglichen.",
      next: inspectingMismatch
        ? (context.mixedUnits ? `Prüfe zuerst die Einheiten von ${pair ?? "beiden Längen"}. Wandle nur um, falls sie verschieden sind; sonst vergleiche die Werte direkt.` : `Lies die Längen von ${pair ?? "beiden Seiten"} noch einmal genau ab und vergleiche sie.`)
        : "Ordne die Seiten beider Dreiecke der Größe nach und vergleiche dann die drei Wertepaare.",
      short: inspectingMismatch
        ? (context.mixedUnits ? `Vergleiche ${pair ?? "das markierte Seitenpaar"}; gleiche Einheiten nur bei Bedarf an.` : `Vergleiche ${pair ?? "das markierte Seitenpaar"} genau.`)
        : "Vergleiche die drei geordneten Seitenlängenpaare.",
      row: inspectingMismatch ? mismatchRow : Math.min(2, context.lines.length - 1),
    });
    return m;
  }
  const defaults = topicText(context.topic);
  const answer = context.answer;
  const leaks = (value: string | undefined) => !!value && answer !== undefined && mentionsNumber(value, answer);
  // Gezielte Meldung behalten; nennt sie die Lösung als Ergebnis (und steht diese nicht in der Aufgabe), neutral ersetzen.
  if (detail.message && answer !== undefined && statesNumber(detail.message, answer) && !mentionsNumber(context.shown ?? "", answer)) {
    const cleanRule = typeof detail.rule === "string" && detail.rule.trim() && !/\d/.test(detail.rule) ? detail.rule.trim() : undefined;
    detail.message = cleanRule ?? "Das stimmt noch nicht. Rechne diesen Schritt noch einmal nach.";
  }
  const message = detail.message;
  const genericMessage = !message || /^(?:Prüfe (?:die Auswahl|diese Auswahl|den Rechenschritt|diesen Rechenschritt|den letzten Rechenschritt)|Rechne die Aufgabe selbst nach|Die Auswahl ist noch|Das ist das falsche Ergebnis)/i.test(message);
  const isGenericDetail = (value: string | undefined) => !value || /^(?:Prüfe (?:die Auswahl|diese Auswahl|den Rechenschritt|diesen Rechenschritt|den letzten Rechenschritt)|Rechne die Aufgabe selbst nach|Die Auswahl ist noch|Das ist das falsche Ergebnis)/i.test(value);
  const validRow = Number.isInteger(detail.row) && (detail.row as number) >= 0 && (detail.row as number) < context.lines.length;
  const mistakeRow = mentionedRow(context.lines, typeof detail.value === "number" ? detail.value : undefined);
  const row = context.rowOverride !== undefined && context.rowOverride >= 0 && context.rowOverride < context.lines.length
    ? context.rowOverride
    : validRow ? detail.row as number : mistakeRow !== NO_ROW ? mistakeRow : uniqueAnswerRow(context.lines, answer);
  const termStep = context.topic === "termwert" ? context.lines[row] : undefined;
  const termWhy = termStep?.title === "Zahlen einsetzen"
    ? "Achte darauf, die eingesetzte Zahl an jeder Stelle der Variablen zu verwenden. Negative Zahlen stehen dabei in Klammern."
    : "Bei mehreren Rechenzeichen kommt die Punktrechnung vor Addition und Subtraktion.";
  const termNext = termStep?.title === "Zahlen einsetzen"
    ? "Setze den vorgegebenen Wert für jede Variable ein und schreibe eine negative Zahl mit Klammern."
    : "Berechne zuerst Klammern und Punktrechnungen. Addiere oder subtrahiere erst danach.";
  // Der Tipp S1 wird nie zum „Warum“ oder „Weiter“ der Fehlerkarte (S3 bleibt eigen); fehlen eigene Angaben, bleibt die Karte knapp.
  const fallbackWhy = context.topic === "termwert" ? termWhy : defaults?.why ?? context.gapQuestion ?? "Gesucht ist die passende Eingabe.";
  const suppliedWhy = safeDetailText(detail.why, answer);
  const why = suppliedWhy && !isGenericDetail(suppliedWhy) ? suppliedWhy
    : !genericMessage && !leaks(message) ? message!
      : fallbackWhy;
  const rule = safeDetailText(detail.rule, answer) ?? defaults?.rule;
  const next = safeDetailText(detail.next, answer)
    ?? (genericMessage && context.topic === "termwert" ? termNext : undefined)
    ?? defaults?.next
    ?? context.gapNext;
  const short = typeof detail.short === "string" && detail.short.trim() && !leaks(detail.short) && !(isGenericDetail(detail.short) && context.topic === "termwert")
    ? detail.short
    : !genericMessage && !leaks(message) && !/^dein/i.test(message ?? "") ? message! : next;
  Object.assign(detail, { why, next, short, row });
  if (rule) detail.rule = rule; else delete detail.rule;
  if (!(typeof detail.tag === "string" && detail.tag.trim())) delete detail.tag;
  if (detail.nextShow && detail.nextShow.some((node) => JSON.stringify(node).includes("gap"))) delete detail.nextShow;
  return m;
}



/** nächster Handgriff aus den Angaben der Aufgabe (nie der Tipp, nie die Lösung) */
function gapNextOf(source: Record<string, unknown>, shown: string | undefined, answer: number | undefined): string {
  const answerText = answer !== undefined ? String(answer).replace(".", ",") : "";
  const numbers = [...new Set(((shown ?? "").match(/\d+(?:,\d+)?/g) ?? []).filter((n) => n !== answerText))].slice(0, 2);
  const mit = numbers.length ? numbers.join(" und ") : "den Angaben der Aufgabe";
  if (source.gap === "number") {
    const unit = typeof source.unit === "string" && source.unit.trim() ? source.unit.trim() : "";
    return `Gesucht ist ${unit ? `ein Wert in ${unit}` : "eine Zahl"}. Was rechnest du mit ${mit}?`;
  }
  if (source.gap === "select" || source.t === "choice") return `Vergleiche die Optionen mit ${mit}.`;
  if (source.t === "match") return `Prüfe jede Zuordnung an ${mit}.`;
  if (source.t === "sort") return `Prüfe die Reihenfolge an ${mit}.`;
  return `Prüfe deine Eingabe an ${mit}.`;
}

function enrichContent(value: unknown, context: EnrichContext): unknown {
  if (Array.isArray(value)) return value.map((item) => enrichContent(item, context));
  if (!value || typeof value !== "object") return value;
  const source = value as Record<string, unknown>;
  const isChoice = source.t === "choice" && Array.isArray(source.answer);
  const isMultipleChoice = isChoice && source.multiple === true;
  const correctOptions = isChoice ? new Set(source.answer as number[]) : new Set<number>();
  const answer = source.gap === "number" && typeof source.answer === "number" ? source.answer : context.answer;
  const nodeContext: EnrichContext = {
    ...context,
    answer,
    choiceAnswer: source.gap === "select" && typeof source.answer === "number" ? source.answer : context.choiceAnswer,
    gapQuestion: source.gap === "number"
      ? (typeof source.unit === "string" && source.unit.trim() ? `Gesucht ist ein Wert in ${source.unit.trim()}.` : "Gesucht ist eine Zahl.")
      : source.gap === "select" || source.t === "choice" ? "Gesucht ist die passende Auswahl."
        : source.t === "match" ? "Gesucht ist die passende Zuordnung."
          : source.t === "sort" ? "Gesucht ist die richtige Reihenfolge."
            : "Gesucht ist die passende Eingabe.",
    gapNext: gapNextOf(source, context.shown, answer),
  };
  if (source.gap === "number" && context.gapRows && context.gapCursor) {
    nodeContext.rowOverride = context.gapRows[context.gapCursor.index++];
  }
  // nur für die automatisch erzeugten Zeilen („Umformung ausführen“); eigene Lösungswege setzen row selbst
  if (source.gap === "select" && context.blockId === "gleichung-loesen-einseitig" && context.lines.length > 1 && context.lines[1]?.title === "Umformung ausführen") {
    nodeContext.rowOverride = Math.min(1, context.lines.length - 1);
  }
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(source)) {
    if (key === "mistakes" && Array.isArray(item)) {
      const mapped = item.map((m) => {
        if (!m || typeof m !== "object") return m;
        const record = m as Record<string, unknown>;
        const hasMistakeShape = typeof record.message === "string" && (typeof record.value === "number" || typeof record.option === "number" || typeof record.term === "string" || typeof record.equation === "string" || Array.isArray(record.order) || typeof record.left === "number" || typeof record.count === "number" || Array.isArray(record.at));
        if (!hasMistakeShape) return enrichContent(m, nodeContext);
        const omittedChoice = isMultipleChoice && typeof record.option === "number" && correctOptions.has(record.option);
        return mistakeDetail(record, { ...nodeContext, omittedChoice, omittedLabel: omittedChoice ? String((source.options as string[])[record.option as number] ?? "") : undefined });
      });
      if (isChoice) {
          const expected = (source.options as string[]).flatMap((_, option) => isMultipleChoice || !correctOptions.has(option) ? [option] : []);
        for (const option of expected) {
          if (mapped.some((entry) => entry && typeof entry === "object" && (entry as Record<string, unknown>).option === option)) continue;
          const omittedChoice = isMultipleChoice && correctOptions.has(option);
          mapped.push(mistakeDetail({ option, message: "Prüfe die Auswahl noch einmal." }, { ...nodeContext, omittedChoice }));
        }
      } else if (source.gap === "select" && Array.isArray(source.options) && typeof source.answer === "number") {
        for (let option = 0; option < source.options.length; option++) {
          if (option === source.answer || mapped.some((entry) => entry && typeof entry === "object" && (entry as Record<string, unknown>).option === option)) continue;
          mapped.push(mistakeDetail({ option, message: "Rechne die Aufgabe selbst nach und prüfe deine Wahl." }, nodeContext));
        }
      } else if (source.t === "match" && Array.isArray(source.left) && Array.isArray(source.right) && Array.isArray(source.answer)) {
        for (let left = 0; left < source.left.length; left++) for (let right = 0; right < source.right.length; right++) {
          if ((source.answer as number[])[left] === right || mapped.some((entry) => entry && typeof entry === "object" && (entry as Record<string, unknown>).left === left && (entry as Record<string, unknown>).right === right)) continue;
          mapped.push(mistakeDetail({ left, right, message: "Prüfe, ob diese beiden Einträge nach derselben Regel zusammengehören." }, nodeContext));
        }
      } else if (source.t === "sort" && Array.isArray(source.answer)) {
        const reversed = [...source.answer as number[]].reverse();
        const differs = reversed.some((value, index) => value !== (source.answer as number[])[index]);
        if (differs && !mapped.some((entry) => entry && typeof entry === "object" && Array.isArray((entry as Record<string, unknown>).order) && ((entry as Record<string, unknown>).order as number[]).join(",") === reversed.join(","))) {
          mapped.push(mistakeDetail({ order: reversed, message: "Die Reihenfolge stimmt noch nicht – was muss zuerst kommen?" }, nodeContext));
        }
      }
      out[key] = mapped;
    } else {
      out[key] = enrichContent(item, nodeContext);
    }
  }
  if (isChoice && !Array.isArray(source.mistakes)) {
    const expected = (source.options as string[]).flatMap((_, option) => isMultipleChoice || !correctOptions.has(option) ? [option] : []);
    out.mistakes = expected.map((option) => mistakeDetail({ option, message: "Prüfe die Auswahl noch einmal." }, { ...nodeContext, omittedChoice: isMultipleChoice && correctOptions.has(option) }));
  }
  if (source.gap === "select" && Array.isArray(source.options) && typeof source.answer === "number" && !Array.isArray(source.mistakes)) {
    out.mistakes = (source.options as unknown[]).flatMap((_, option) => option === source.answer ? [] : [mistakeDetail({ option, message: "Rechne die Aufgabe selbst nach und prüfe deine Wahl." }, nodeContext)]);
  }
  if (source.t === "sort" && Array.isArray(source.answer) && !Array.isArray(source.mistakes)) {
    const reversed = [...source.answer as number[]].reverse();
    if (reversed.some((value, index) => value !== (source.answer as number[])[index])) out.mistakes = [mistakeDetail({ order: reversed, message: "Die Reihenfolge stimmt noch nicht – was muss zuerst kommen?" }, nodeContext)];
  }
  if (source.t === "match" && Array.isArray(source.left) && Array.isArray(source.right) && Array.isArray(source.answer) && !Array.isArray(source.mistakes)) {
    const pairs: Record<string, unknown>[] = [];
    for (let left = 0; left < source.left.length; left++) for (let right = 0; right < source.right.length; right++) {
      if ((source.answer as number[])[left] !== right) pairs.push(mistakeDetail({ left, right, message: "Prüfe, ob diese beiden Einträge nach derselben Regel zusammengehören." }, nodeContext));
    }
    out.mistakes = pairs;
  }
  return out;
}

/** Completes one generated Grade-7 step without touching its answer or random generator. */
/**
 * Letzte Lösungsweg-Zeile „Antwort …“ weglassen, wenn sie nur den Antwortsatz der Aufgabe wiederholt: Die App zeigt
 * darunter ohnehin die Zeile „Ergebnis“ mit genau diesem ausgefüllten Satz (stepResult in worked.tsx). Bleibt, wenn
 * eine Fehlerkarte auf diese Zeile zeigt oder der Satz deutlich mehr sagt als die Aufgabenzeile.
 */
function withoutRepeatedAnswer(lines: WorkedLine[], content: readonly Content[]): WorkedLine[] {
  const last = lines.length - 1;
  const end = lines[last];
  if (last < 1 || !/^Antwort/i.test(end.title?.trim() ?? "") || end.calc?.length || end.math || end.show) return lines;
  const gapped = content.filter((node): node is Extract<Content, { t: "text" }> => node.t === "text" && node.parts.some((part) => typeof part === "object" && "gap" in part));
  if (gapped.length !== 1 || content.some((node) => node.t !== "text" && /"gap":"/.test(JSON.stringify(node)))) return lines;
  const words = gapped[0].parts.filter((part): part is string => typeof part === "string").map((part) => part.trim()).filter((part) => /\p{L}{2,}/u.test(part));
  if (!words.length || words.some((part) => part.includes("="))) return lines;
  const said = compact(end.text);
  if (!words.every((part) => said.includes(part)) || said.length > words.join(" ").length + 25) return lines;
  if (new RegExp(`"row":${last}\\b`).test(JSON.stringify(content))) return lines;
  return lines.slice(0, last);
}

export function completeF7Step(source: Step, blockId?: string, introText = ""): Step {
  const term = termWorked(source.instruction, source.content, blockId ?? "");
  const congruence = blockId === "kongruenz-sss-pruefen" ? sssWorked(source.content, source.hint) : null;
  const custom = blockId === "zuord-tabelle-vorschrift" ? tableVorschriftWorkedLines(source, introText)
    : blockId === "zuord-darstellung-wechseln" ? zuordDarstellungWorkedLines(source)
      : blockId === "dreisatz-direkt-berechnen" ? directDreisatzWorkedLines(source, introText)
        : blockId === "prop-faktor-bestimmen" ? factorWorkedLines(source)
          : undefined;
  const original = source.worked ?? [];
  const usableOriginal = original.length > 0 && !original.some((line) => isVagueWorkedText(line.text.trim()));
  const titled = (lines: WorkedLine[]): WorkedLine[] => {
    const base = lines.map((line) => line.title?.trim() ? line : { ...line, title: (line.calc?.length || (/\d/.test(line.text) && /[=≈<>]/.test(line.text))) ? "Rechnung" : "Überlegung" });
    const counts = new Map<string, number>();
    for (const line of base) counts.set(line.title!, (counts.get(line.title!) ?? 0) + 1);
    const seen = new Map<string, number>();
    const out = base.map((line) => {
      const title = line.title!;
      if ((counts.get(title) ?? 0) < 2) return line;
      const index = (seen.get(title) ?? 0) + 1;
      seen.set(title, index);
      return { ...line, title: `${title} ${index}` };
    });
    if (out.length >= 2) return out;
    // Der Tipp S1 darf im Lösungsweg nicht wiederholt werden; fehlt eine zweite Zeile, steht dort die Aufgabe.
    return [{ title: "Aufgabe", text: compact(source.instruction) }, ...out];
  };
  const baseLines = usableOriginal
    ? withoutRepeatedAnswer(original, source.content)
    : term?.lines ?? congruence?.lines ?? custom ?? workedLines(source.instruction, source.hint, source.explanation, blockId);
  const worked = titled(baseLines);
  const topic = topicOf(source.instruction, source.hint, source.explanation, blockId);
  const gapRows = usableOriginal ? mappedWorkedRows(source.content, worked, blockId) : term?.gapRows ?? mappedWorkedRows(source.content, worked, blockId);
  const context: EnrichContext = {
    topic,
    instruction: source.instruction,
    hint: source.hint,
    shown: `${introText} ${source.instruction} ${visibleText(source.content)}`,
    lines: worked,
    blockId,
    mismatchRow: congruence?.mismatchRow,
    congruenceActive: !!congruence,
    mixedUnits: congruence?.mixedUnits,
    gapRows,
    gapCursor: gapRows ? { index: 0 } : undefined,
  };
  return { ...source, ...placeNeutralRows(worked, enrichContent(source.content, context) as Content[], source) };
}

/** Wendet die Ergänzungen auf Grade-7-Generatoren an, inklusive manuell zusammengesetzter Steps. */
export function completeF7Blocks(blocks: BlockDef[]): BlockDef[] {
  return blocks.map((block) => ({
    ...block,
    generate(level, rng: Rng) {
      const task = block.generate(level, rng);
      const introText = (task.intro ?? []).map(inlineText).join(" ");
      return { ...task, steps: task.steps.map((step) => completeF7Step(step, block.id, introText)) };
    },
  }));
}

/** Grade-7-only step factory for helpers that want to create a complete step directly. */
export function f7Step(instruction: string, content: Content[], hint: string, explanation: string): Step {
  return completeF7Step({ instruction, content, hint, explanation });
}
