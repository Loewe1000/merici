// Gemeinsame Ergänzung für Klasse 6: Lösungswege und Fehlerkarten für Generatoren, deren Kernaufgaben in den
// Fachmodulen liegen.
//
// Grundsatz: Diese Nachbearbeitung erfindet keine Fachinhalte. Was der Generator liefert (worked, why, rule, next,
// tag, short), hat Vorrang und bleibt wörtlich. Fehlt etwas, wird es
//   • beim Lösungsweg aus der Kurz-Erklärung (explanation) wörtlich in Zeilen gesetzt – ohne Umformulierung,
//   • bei der Regel aus einer festen, geprüften Tabelle je Block-ID ergänzt – sonst weggelassen,
//   • bei „So kommst du weiter“ nur durch ein eigenes Feld des Fehlers – nie durch den Tipp (S3 bleibt eigenständig),
//   • bei „Was ist passiert“ durch die gezielte Meldung selbst (oder einen neutralen Satz) ersetzt.
// Keine Stichwort-Zuordnung über den Aufgabentext, keine zusätzlichen Fehlerwerte für Zahlenfelder.
// Die Nachbearbeitung ändert nur worked und mistakes – beides zählt nicht zum Fingerabdruck (taskKey).
import { formatNumber } from "../check";
import type { BlockDef, Content, Step, WorkedLine } from "../types";
import { isVagueWorkedText, literalWorkedLines, NO_ROW, placeNeutralRows, separatorJunctions, statesNumber, visibleText } from "./worked-explanation";

type Obj = Record<string, unknown>;

/**
 * Geprüfte Leitsätze je Block (ID ohne „f6-“). Nur Sätze, die für JEDEN Fehler des Blocks fachlich stimmen; sie werden
 * nur eingesetzt, wenn der Generator keine eigene Regel mitgibt.
 */
const SAME_DENOMINATOR = "Bei gleichnamigen Brüchen addierst oder subtrahierst du nur die Zähler; der Nenner bleibt gleich.";
const UNLIKE_DENOMINATOR = "Ungleichnamige Brüche machst du zuerst gleichnamig; danach rechnest du nur mit den Zählern, der gemeinsame Nenner bleibt.";
const ROUNDING = "Die Ziffer direkt rechts von der Rundungsstelle entscheidet: 0 bis 4 abrunden, 5 bis 9 aufrunden.";
const DECIMAL_ADD = "Beim Addieren und Subtrahieren von Dezimalzahlen steht Komma unter Komma, also gleiche Stellenwerte untereinander.";
const MULT_NAT = "Beim Vervielfachen eines Bruchs multiplizierst du den Zähler mit der Zahl; der Nenner bleibt gleich.";
const DIV_NAT = "Beim Teilen eines Bruchs durch eine natürliche Zahl multiplizierst du den Nenner mit der Zahl. Ist der Zähler durch die Zahl teilbar, kannst du stattdessen den Zähler teilen.";
const MULT = "Beim Multiplizieren zweier Brüche rechnest du Zähler mal Zähler und Nenner mal Nenner.";
const MULT_MIXED = "Gemischte Zahlen schreibst du zuerst als unechte Brüche; dann rechnest du Zähler mal Zähler und Nenner mal Nenner.";
const DIV = "Durch einen Bruch teilst du, indem du mit seinem Kehrwert multiplizierst.";
const DIV_MIXED = "Gemischte Zahlen schreibst du zuerst als unechte Brüche; dann multiplizierst du mit dem Kehrwert des zweiten Bruchs.";
const DECIMAL_MULT = "Multipliziere zuerst ohne Komma. Das Ergebnis hat so viele Nachkommastellen wie beide Faktoren zusammen.";
const PERCENT = "Prozent bedeutet Hundertstel: Ein Prozent ist ein Hundertstel des Ganzen.";
const PLACE_VALUE = "Die erste Stelle nach dem Komma zählt Zehntel, die zweite Hundertstel, die dritte Tausendstel.";
const EXPAND = "Beim Erweitern multiplizierst du Zähler und Nenner mit derselben Zahl; der Wert des Bruchs bleibt gleich.";
const REDUCE = "Beim Kürzen teilst du Zähler und Nenner durch dieselbe Zahl; der Wert des Bruchs bleibt gleich.";
const MIXTURE = "Ein Mischungsverhältnis nennt die Anteile der Zutaten in einer festen Reihenfolge.";

const BLOCK_RULES: Record<string, string> = {
  "erweitern-mit-zahl": EXPAND,
  "kuerzen-mit-zahl": REDUCE,
  "kuerzen-vollstaendig": REDUCE,
  "dezimal-zehnerbruch": PLACE_VALUE,
  "dezimal-stellenwerttafel": PLACE_VALUE,
  "prozent-hundertstel": PERCENT,
  "prozent-aus-bruch": PERCENT,
  "prozent-in-bruch": PERCENT,
  "prozent-schreibweisen-zuordnen": PERCENT,
  "mischung-verhaeltnis-angeben": MIXTURE,
  "mischung-anteil-bruch": MIXTURE,
  "mischung-mengen-berechnen": MIXTURE,
  "mischung-vergleichen": MIXTURE,
  "bruch-add-gleichnamig-bild": SAME_DENOMINATOR,
  "bruch-add-gleichnamig": SAME_DENOMINATOR,
  "bruch-sub-gleichnamig": SAME_DENOMINATOR,
  "bruch-add-luecke-gleichnamig": SAME_DENOMINATOR,
  "bruch-add-gleichnamig-sachaufgaben": SAME_DENOMINATOR,
  "bruch-add-ungleichnamig-bild": UNLIKE_DENOMINATOR,
  "bruch-add-ungleichnamig": UNLIKE_DENOMINATOR,
  "bruch-sub-ungleichnamig": UNLIKE_DENOMINATOR,
  "dezimal-runden-stelle": ROUNDING,
  "dezimal-runden-groessen": ROUNDING,
  "dezimal-add-kopf": DECIMAL_ADD,
  "dezimal-add-schriftlich": DECIMAL_ADD,
  "dezimal-sub-schriftlich": DECIMAL_ADD,
  "kreis-radius-durchmesser": "Der Durchmesser ist doppelt so lang wie der Radius; der Radius ist halb so lang wie der Durchmesser.",
  "winkel-arten-erkennen": "Spitzer Winkel: kleiner als 90°. Rechter Winkel: genau 90°. Stumpfer Winkel: zwischen 90° und 180°. Gestreckter Winkel: 180°. Überstumpfer Winkel: zwischen 180° und 360°. Vollwinkel: 360°.",
  "winkel-vollwinkel-berechnen": "Ein Vollwinkel misst 360°.",
  "bruch-mult-nat-bild": MULT_NAT,
  "bruch-mult-nat": MULT_NAT,
  "bruch-mult-nat-luecken": MULT_NAT,
  "bruch-mult-nat-sachaufgaben": MULT_NAT,
  "bruch-div-nat-bild": DIV_NAT,
  "bruch-div-nat": DIV_NAT,
  "bruch-div-nat-sachaufgaben": DIV_NAT,
  "bruch-mult": MULT,
  "bruch-mult-anteil-von": MULT,
  "bruch-mult-luecken": MULT,
  "bruch-mult-gemischt": MULT_MIXED,
  "bruch-kehrwert": "Den Kehrwert eines Bruchs erhältst du, indem du Zähler und Nenner vertauschst.",
  "bruch-div": DIV,
  "bruch-div-luecken": DIV,
  "bruch-div-gemischt": DIV_MIXED,
  "zehnerpotenz-mal": "Beim Multiplizieren mit 10, 100, 1000 … rückt das Komma um so viele Stellen nach rechts, wie die Stufenzahl Nullen hat.",
  "zehnerpotenz-durch": "Beim Dividieren durch 10, 100, 1000 … rückt das Komma um so viele Stellen nach links, wie die Stufenzahl Nullen hat.",
  "dezimal-mult-kopf": DECIMAL_MULT,
  "dezimal-mult-komma-setzen": DECIMAL_MULT,
  "dezimal-mult-schriftlich": DECIMAL_MULT,
  "kreuzung-winkel-berechnen": "Nebenwinkel ergänzen sich zu 180°; Scheitelwinkel sind gleich groß.",
  "stufen-wechsel-berechnen": "An geschnittenen Parallelen sind Stufenwinkel gleich groß und Wechselwinkel gleich groß.",
  "dreieck-dritter-winkel": "Die Innenwinkel eines Dreiecks ergeben zusammen 180°.",
  "viereck-vierter-winkel": "Die Innenwinkel eines Vierecks ergeben zusammen 360°.",
  "haeufigkeit-relativ-berechnen": "Relative Häufigkeit = absolute Häufigkeit : Gesamtzahl.",
  "kennwert-max-min-spannweite": "Die Spannweite ist der größte Wert minus der kleinste Wert.",
  "kennwert-modalwert": "Der Modalwert ist der Wert, der am häufigsten vorkommt.",
  "kennwert-mittelwert": "Der Mittelwert ist die Summe aller Werte geteilt durch ihre Anzahl.",
  "kennwert-mittelwert-tabelle": "In einer Häufigkeitstabelle zählt jeder Wert so oft, wie er vorkommt: Summe aus Wert mal Häufigkeit, geteilt durch die Gesamtzahl.",
};

const ruleForBlock = (blockId: string): string | undefined => BLOCK_RULES[blockId.replace(/^f6-/u, "")];

/**
 * Klasse-5-Generatoren (k7a/k7b), die hier unter „f6-…“ laufen, ergänzen Fehlerkarten selbst per Stichwort
 * (safeMistakeDetail): diese festen Sätze sind keine gezielten Diagnosen und gelten hier als „nicht geliefert“.
 * (Die Klasse-5-Dateien selbst bleiben unverändert.)
 */
const K5_KEYWORD_TEXTS = new Set<string>([
  "Bei einer periodischen Zahl wiederholt sich dieselbe Ziffernfolge immer wieder.",
  "Beim Abgleichen wurde möglicherweise eine Angabe aus der Aufgabenfrage übersehen.",
  "Beim Erweitern oder Kürzen wird Zähler und Nenner derselbe Rechenschritt gegeben.",
  "Beim Kürzen oder Erweitern wird derselbe Rechenschritt auf Zähler und Nenner angewendet.",
  "Beim Kürzen werden Zähler und Nenner durch denselben gemeinsamen Teiler geteilt; vollständig gekürzt bleibt kein weiterer gemeinsamer Teiler.",
  "Beim Umwandeln eines Bruchs in eine Dezimalzahl wird der Zähler durch den Nenner geteilt.",
  "Beim schriftlichen Teilen wird der Rest zum nächsten Stellenwert weitergeführt.",
  "Bringe die Brüche auf eine gemeinsame Einteilung und vergleiche dann die Anteile.",
  "Der Nenner beschreibt alle gleich großen Teile des Ganzen; der Zähler zählt die betrachteten Teile.",
  "Der Rest beschreibt, was vom Ganzen nach den verwendeten Teilen übrig bleibt.",
  "Der Zähler zählt die gesuchten Teile; der Nenner zählt alle gleich großen Teile des Ganzen.",
  "Du hast vermutlich Bruch und Dezimalzahl oder die Rollen von Zähler und Nenner verwechselt.",
  "Du hast vermutlich Ganzen oder Nachkommastellen nicht vollständig verglichen.",
  "Du hast vermutlich Prozentangabe und Anteil oder Bezugsgröße verwechselt.",
  "Du hast vermutlich Zähler und Nenner beim Umformen nicht gleich behandelt.",
  "Du hast vermutlich Zähler und Nenner nicht gleich behandelt.",
  "Du hast vermutlich bereits verwendete Teile und übrige Teile verwechselt.",
  "Du hast vermutlich den Stellenwert einer Ziffer oder eine Null übersehen.",
  "Du hast vermutlich die Reihenfolge beim Verteilen eines Bruchteils verwechselt.",
  "Du hast vermutlich die gesuchten Teile oder alle Teile des Ganzen falsch gezählt.",
  "Du hast vermutlich die sich wiederholende Ziffernfolge oder ihren Beginn verwechselt.",
  "Du hast vermutlich eine Angabe oder einen Rechenschritt aus der Aufgabe übersehen.",
  "Du hast vermutlich eine gültig gekürzte Zeile als fehlerhaft ausgewählt.",
  "Du hast vermutlich einen Divisionsschritt oder den Umgang mit dem Rest verwechselt.",
  "Du hast vermutlich nur einen Teil der Brüche miteinander verglichen.",
  "Du hast vermutlich verwechselt, welche Zahl die Teile zählt und welche die Größe des Ganzen angibt.",
  "Gehe die Angaben noch einmal durch und überprüfe deinen letzten Schritt.",
  "Gleiche bei Bedarf die Zahl der Nachkommastellen mit angehängten Nullen an und prüfe die erste unterschiedliche Stelle.",
  "Jede Möglichkeit sollte einzeln an der Aufgabenfrage geprüft werden.",
  "Jede Stelle hat einen festen Wert; Nullen halten die übrigen Ziffern an ihrer Stelle.",
  "Lies Zähler und Nenner ab und ordne jedem die passende Rechenhandlung zu.",
  "Lies Zähler und Nenner ab und überprüfe, welche Zahl geteilt wird und welche die Teilgröße angibt.",
  "Markiere zuerst die verwendeten Teile und bestimme dann, was noch zum Ganzen fehlt.",
  "Nutze die Darstellung und die Angaben der Aufgabe passend zur gesuchten Größe.",
  "Nutze die Stellenwerte und Angaben der Aufgabe passend zur gesuchten Größe.",
  "Prozent beschreibt einen Anteil von einem Ganzen, das in Hundertstel geteilt wird.",
  "Prüfe am Bild oder Text, welche Teile gesucht sind und aus wie vielen Teilen das Ganze besteht.",
  "Prüfe bei dieser Zeile den Teiler oben und unten und untersuche danach die übrigen Rechnungen auf denselben Fehler.",
  "Prüfe nach jedem Teilschritt, welcher Rest bleibt und wie er in die nächste Stelle eingeht.",
  "Schreibe den Anteil als Bruch und prüfe, auf welches Ganze sich die Angabe bezieht.",
  "Teile zuerst das Ganze in die gleich großen Teile und nimm dann die gesuchte Anzahl davon.",
  "Vergleiche Anteile am selben Ganzen; gleiche Nenner machen den Vergleich besonders einfach.",
  "Vergleiche die Bedeutung dieser Auswahl noch einmal mit den Angaben der Aufgabe.",
  "Vergleiche die Nachkommastellen und achte darauf, ab wann dieselbe Folge erneut erscheint.",
  "Vergleiche die Stellen von links nach rechts und kontrolliere die Nullen zwischen den Ziffern.",
  "Vergleiche die Veränderung oben und unten und prüfe, ob beide zusammenpassen.",
  "Vergleiche die Veränderung oben und unten und prüfe, ob sie zusammenpassen.",
  "Vergleiche zuerst die Ganzen und dann die Nachkommastellen von links nach rechts.",
  "Zähle die gesuchten Teile und danach alle gleich großen Teile des Ganzen noch einmal.",
]);
const K5_KEYWORD_TAGS = new Set<string>([
  "Anteil gezählt",
  "Anteile verglichen",
  "Auswahl prüfen",
  "Bruch gelesen",
  "Bruch umgeformt",
  "Bruch umgewandelt",
  "Bruchteil berechnet",
  "Division geprüft",
  "Kürzung überprüft",
  "Periode verwechselt",
  "Prozent verwechselt",
  "Rechenschritt prüfen",
  "Rest verwechselt",
  "Stellenwert geprüft",
  "Zahlen verglichen",
]);

/** Markierung für Karten, die diese Nachbearbeitung selbst anlegt (keine gezielte Generator-Meldung) */
const GENERATED = "__generated";
/** neutrale Karte für eine ausgelassene richtige Option (nennt und bestätigt keine Option) */
const OMISSION = {
  message: "Es fehlt noch mindestens eine richtige Antwort.",
  why: "Mindestens eine passende Antwort ist noch nicht angekreuzt.",
  next: "Lies jede Antwort, die du nicht angekreuzt hast, noch einmal genau durch.",
  tag: "Auswahl unvollständig",
};
const REVEALING_MESSAGE = "Das stimmt noch nicht. Rechne diesen Schritt noch einmal nach.";

function mentionsNumber(text: string, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const variants = [...new Set([String(value), formatNumber(value)].map((item) => item.replace(/\u202f|\u00a0|\u2009/g, " ")))];
  return variants.some((item) => {
    if (!item) return false;
    const escaped = item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?");
    return new RegExp(`(^|[^\\d,])${escaped}(?![\\d]|,\\d)`).test(text.replace(/\u202f|\u00a0|\u2009/g, " "));
  });
}

/** Rückfrage aus den Daten der Lücke (Art, Einheit) – nie der Tipp, nie die Lösung */
function gapQuestion(gap: Obj): string {
  if (gap.gap === "number") {
    const unit = typeof gap.unit === "string" && gap.unit.trim() ? gap.unit.trim() : "";
    return unit ? `Gesucht ist ein Wert in ${unit}.` : "Gesucht ist eine Zahl.";
  }
  if (gap.gap === "select" || gap.t === "choice") return "Gesucht ist die passende Auswahl.";
  if (gap.t === "match") return "Gesucht ist die passende Zuordnung.";
  if (gap.t === "sort") return "Gesucht ist die richtige Reihenfolge.";
  return "Gesucht ist die passende Eingabe.";
}

/** nächster Handgriff aus den Angaben der Aufgabe (nie der Tipp, nie die Lösung) */
function gapNext(gap: Obj, shown: string, answer?: number): string {
  const answerText = answer !== undefined ? formatNumber(answer).replace(/[   ]/g, "") : "";
  const numbers = [...new Set((shown.match(/\d+(?:,\d+)?/g) ?? []).filter((n) => n !== answerText))].slice(0, 2);
  const mit = numbers.length ? numbers.join(" und ") : "den Angaben der Aufgabe";
  if (gap.gap === "number") {
    const unit = typeof gap.unit === "string" && gap.unit.trim() ? gap.unit.trim() : "";
    return `Gesucht ist ${unit ? `ein Wert in ${unit}` : "eine Zahl"}. Was rechnest du mit ${mit}?`;
  }
  if (gap.gap === "select" || gap.t === "choice") return `Vergleiche die Optionen mit ${mit}.`;
  if (gap.t === "match") return `Prüfe jede Zuordnung an ${mit}.`;
  if (gap.t === "sort") return `Prüfe die Reihenfolge an ${mit}.`;
  return `Prüfe deine Eingabe an ${mit}.`;
}

function mentionsOption(text: string, option: string): boolean {
  const normalize = (value: string) => value.toLocaleLowerCase("de").replace(/[^a-z0-9äöüß]+/g, " ").trim();
  const label = normalize(option);
  if (!label) return false;
  if (label.length === 1 && !/\d/.test(label)) return false;
  return (` ${normalize(text)} `).includes(` ${label} `);
}

function confirmsChoice(text: string): boolean {
  return /(?:\b(?:auch|ebenfalls)\b.{0,50}\b(?:stimmt|passt|gehört|ist|sind|liegt|trifft)\b|\b(?:passende|richtige|korrekte)\s+(?:möglichkeit|option|antwort|zahl|auswahl)\b.{0,50}\b(?:fehlt|ausgelassen|dazu|gehört)\b)/i.test(text);
}

function neutralSelection(option: string, row: number, _worked: WorkedLine[], tag: string): Obj {
  const safe = (candidates: string[]) => candidates.find((candidate) => !mentionsOption(candidate, option) && !confirmsChoice(candidate)) ?? "Lies die Aufgabe noch einmal genau.";
  return {
    message: safe(["Das stimmt noch nicht.", "Diese Wahl passt noch nicht."]),
    why: safe(["Deine Wahl passt noch nicht zu dem, was in der Aufgabe verlangt ist.", "Diese Wahl erfüllt die Aufgabe noch nicht."]),
    next: safe(["Lies die Aufgabe noch einmal und vergleiche jede Möglichkeit mit den Angaben.", "Vergleiche jede Möglichkeit noch einmal mit der Frage."]),
    tag,
    row,
    short: safe(["Vergleiche jede Möglichkeit mit der Frage.", "Lies die Frage noch einmal genau."]),
  };
}
function inlineText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(inlineText).join("");
  if (!value || typeof value !== "object") return "";
  const obj = value as Obj;
  if (obj.gap === "number" && typeof obj.answer === "number") return `${formatNumber(obj.answer)}${typeof obj.unit === "string" ? ` ${obj.unit}` : ""}`;
  if (obj.gap === "select" && Array.isArray(obj.options) && typeof obj.answer === "number") return String(obj.options[obj.answer] ?? "");
  if (obj.frac && typeof obj.frac === "object") {
    const frac = obj.frac as Obj;
    const num = inlineText(frac.num);
    const den = inlineText(frac.den);
    const whole = frac.whole === undefined ? "" : inlineText(frac.whole);
    if (den) return `${whole && whole !== "0" ? `${whole} ` : ""}${num}/${den}`;
  }
  if (obj.t === "text" && Array.isArray(obj.parts)) return inlineText(obj.parts);
  if (obj.t === "table" && Array.isArray(obj.rows)) {
    return (obj.rows as unknown[]).map((row) => Array.isArray(row) ? row.map((cell) => inlineText(cell)).join(" | ") : inlineText(row)).filter(Boolean).join("; ");
  }
  if (obj.t === "choice" && Array.isArray(obj.options) && Array.isArray(obj.answer)) {
    const options = obj.options as unknown[];
    return (obj.answer as number[]).map((index) => String(options[index] ?? "")).join("; ");
  }
  if (obj.t === "sort" && Array.isArray(obj.items) && Array.isArray(obj.answer)) {
    const items = obj.items as unknown[];
    return (obj.answer as number[]).map((index) => String(items[index] ?? "")).join(" → ");
  }
  if (obj.t === "match" && Array.isArray(obj.left) && Array.isArray(obj.right) && Array.isArray(obj.answer)) {
    const leftItems = obj.left as unknown[];
    const rightItems = obj.right as unknown[];
    return (obj.answer as number[]).map((right, left) => `${leftItems[left]} → ${rightItems[right]}`).join("; ");
  }
  if (obj.t === "grid" && Array.isArray(obj.filled)) return `${obj.filled.length} Kästchen in der Rasterfigur`;
  if (obj.t === "figure" && Array.isArray(obj.items)) {
    const labels = (obj.items as Obj[]).filter((item) => item.k === "text" && typeof item.text === "string").map((item) => item.text as string);
    return labels.join(", ");
  }
  return "";
}
function contentSummary(content: Content[]): string[] {
  return content.map(inlineText).map((item) => item.trim()).filter((item) => item.length > 1).slice(0, 6);
}

function findNested(value: unknown, predicate: (object: Obj) => boolean): Obj | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findNested(item, predicate);
      if (found) return found;
    }
    return undefined;
  }
  if (!value || typeof value !== "object") return undefined;
  const object = value as Obj;
  if (predicate(object)) return object;
  for (const child of Object.values(object)) {
    const found = findNested(child, predicate);
    if (found) return found;
  }
  return undefined;
}

function radiusDiameterWorked(step: Step): WorkedLine[] | undefined {
  const table = findNested(step.content, (object) => object.t === "table" && Array.isArray(object.rows));
  if (!table || !Array.isArray(table.rows)) return undefined;
  const conversions: WorkedLine[] = [];
  for (const rawRow of table.rows) {
    if (!Array.isArray(rawRow) || rawRow.length < 2) continue;
    const radiusCell = rawRow[0];
    const diameterCell = rawRow[1];
    const radiusGap = findNested(radiusCell, (object) => object.gap === "number");
    const diameterGap = findNested(diameterCell, (object) => object.gap === "number");
    const radius = inlineText(radiusCell);
    const diameter = inlineText(diameterCell);
    if (radiusGap && !diameterGap) conversions.push({
      title: "Radius in Durchmesser umrechnen",
      text: "Der Durchmesser ist doppelt so lang wie der Radius.",
      calc: [`d = 2 · ${radius} = ${diameter}`],
    });
    else if (!radiusGap && diameterGap) conversions.push({
      title: "Durchmesser in Radius umrechnen",
      text: "Der Radius ist halb so lang wie der Durchmesser.",
      calc: [`r = ${diameter} : 2 = ${radius}`],
    });
  }
  if (!conversions.length) return undefined;
  return [{
    title: "Beziehung zwischen Radius und Durchmesser",
    text: "Vom Radius zum Durchmesser verdopple ich. Vom Durchmesser zum Radius halbiere ich.",
  }, ...conversions];
}

function meanTableWorked(step: Step, contextContent: Content[]): WorkedLine[] | undefined {
  const instruction = step.instruction.toLocaleLowerCase("de");
  if (!/multipliziere jeden wert|berechne.*(?:mittelwert|durchschnitt|arithmetisch)|durchschnittsnote/.test(instruction)) return undefined;
  const table = findNested(contextContent, (object) => object.t === "table" && Array.isArray(object.rows));
  if (!table || !Array.isArray(table.rows)) return undefined;
  const products: WorkedLine[] = [];
  let totalCount = 0;
  let totalWeighted = 0;
  const sumTerms: string[] = [];
  const countTerms: string[] = [];
  for (const rawRow of table.rows) {
    if (!Array.isArray(rawRow) || rawRow.length < 2) continue;
    const valueText = inlineText(rawRow[0]).trim();
    const countText = inlineText(rawRow[1]).trim();
    const value = Number(valueText.replace(/\s/g, "").replace(",", "."));
    const count = Number(countText.replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(value) || !Number.isFinite(count)) continue;
    const productCell = rawRow.length > 2 ? rawRow[2] : undefined;
    const productGap = productCell === undefined ? undefined : findNested(productCell, (object) => object.gap === "number");
    const product = productGap && typeof productGap.answer === "number" ? productGap.answer : value * count;
    totalCount += count;
    totalWeighted += product;
    sumTerms.push(`${formatNumber(value)} · ${formatNumber(count)}`);
    countTerms.push(formatNumber(count));
    products.push({
      title: `Wert ${formatNumber(value)} berücksichtigen`,
      text: `Der Wert ${formatNumber(value)} kommt ${formatNumber(count)}-mal vor. Multipliziere den Wert mit seiner Häufigkeit.`,
      calc: [`${formatNumber(value)} · ${formatNumber(count)} = ${formatNumber(product)}`],
    });
  }
  if (products.length < 2) return undefined;
  const isProductStep = /multipliziere jeden wert/.test(instruction);
  return [
    { title: "Häufigkeiten berücksichtigen", text: "Jeder Merkmalswert zählt so oft, wie er in der Tabelle vorkommt." },
    ...products,
    ...(isProductStep ? [] : [
      { title: "Gesamtzahl bestimmen", text: "Addiere die Häufigkeiten aller Tabellenzeilen.", calc: [`${countTerms.join(" + ")} = ${formatNumber(totalCount)}`] },
      { title: "Gewichtete Summe bilden", text: "Addiere die Produkte aus allen Tabellenzeilen.", calc: [`${sumTerms.join(" + ")} = ${formatNumber(totalWeighted)}`] },
      { title: "Mittelwert berechnen", text: "Teile die gewichtete Summe durch die Gesamtzahl aller Beobachtungen.", calc: [`${formatNumber(totalWeighted)} : ${formatNumber(totalCount)} = ${formatNumber(totalWeighted / totalCount)}`] },
    ]),
  ];
}
function mixedFractionWorked(step: Step): WorkedLine[] | undefined {
  const parts = step.explanation.split(/;\s*/).map((part) => part.trim());
  const subtraction = parts.length > 1 && parts[0].match(/^(\d+)\s+(\d+)\/(\d+)\s*=\s*(\d+)\s+(\d+)\/(\d+)$/)
    && parts[1].match(/^(\d+)\s+(\d+)\/(\d+)\s*[−-]\s*(\d+)\s+(\d+)\/(\d+)\s*=\s*(.+)$/);
  if (subtraction) {
    const borrow = parts[0].match(/^(\d+)\s+(\d+)\/(\d+)\s*=\s*(\d+)\s+(\d+)\/(\d+)$/)!;
    const calc = parts[1].match(/^(\d+)\s+(\d+)\/(\d+)\s*[−-]\s*(\d+)\s+(\d+)\/(\d+)\s*=\s*(.+)$/)!;
    const [, numerator, denominator, reducedWhole, borrowedNumerator] = borrow.slice(1).map(Number);
    const [, , , , subtrahendWholeText, subtrahendNumText] = calc;
    const subtrahendWhole = Number(subtrahendWholeText), subtrahendNum = Number(subtrahendNumText);
    const result = calc[7];
    const whole = Number(borrow[1]);
    if (numerator >= subtrahendNum || reducedWhole !== whole - 1 || borrowedNumerator !== numerator + denominator || Number(calc[3]) !== denominator) return undefined;
    return [
      { title: "Ein Ganzes entbündeln", text: `Die Bruchteile ${numerator}/${denominator} und ${subtrahendNum}/${denominator} lassen sich nicht direkt subtrahieren, weil der erste Zähler kleiner ist. Ich tausche deshalb ein Ganzes gegen ${denominator}/${denominator}: ${parts[0]}.`, calc: [parts[0]] },
      { title: "Ganze und Bruchteile subtrahieren", text: `Jetzt sind genug ${denominator}-tel vorhanden. Ich rechne die Ganzen ${reducedWhole} − ${subtrahendWhole} und die Zähler ${borrowedNumerator} − ${subtrahendNum} getrennt; zusammen ergibt das ${result}.`, calc: [parts[1]] },
      { title: "Ergebnis", text: `Die entbündelte Schreibweise hat denselben Wert wie die ursprüngliche gemischte Zahl. Das Ergebnis ist ${result}.`, calc: [result] },
    ];
  }
  const wholeAddition = parts[0]?.match(/^(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)$/);
  const fractionAddition = parts[1]?.match(/^(\d+)\/(\d+)\s*\+\s*(\d+)\/(\d+)\s*=\s*(\d+)\/(\d+)(?:\s*=\s*(\d+)\s+(\d+)\/(\d+))?(?:\s*→\s*(.+))?$/);
  if (!wholeAddition || !fractionAddition || fractionAddition[2] !== fractionAddition[4] || fractionAddition[2] !== fractionAddition[6]) return undefined;
  const [leftWhole, rightWhole, wholeTotal] = wholeAddition.slice(1).map(Number);
  const [, leftNumText, denText, rightNumText, , sumNumText] = fractionAddition;
  const denominator = Number(denText), leftNum = Number(leftNumText), rightNum = Number(rightNumText), numeratorTotal = Number(sumNumText);
  const carry = Math.floor(numeratorTotal / denominator), remainder = numeratorTotal % denominator;
  const finalText = fractionAddition[10] ?? `${wholeTotal + carry}${remainder ? ` ${remainder}/${denominator}` : ""}`;
  const fractionMeaning = numeratorTotal >= denominator
    ? `${numeratorTotal} ${denominator}-tel sind ${carry} Ganzes${carry === 1 ? "" : "se"}${remainder ? ` und ${remainder}/${denominator}` : ""}.`
    : `${numeratorTotal}/${denominator} bleibt ein Bruchteil und ergibt noch kein Ganzes.`;
  return [
    { title: "Ganze Zahlen addieren", text: `Ich addiere zuerst nur die ganzen Zahlen: ${leftWhole} + ${rightWhole} = ${wholeTotal}.`, calc: [parts[0]] },
    { title: "Gleich große Bruchteile addieren", text: `Beide Brüche sind ${denominator}-tel. Darum addiere ich ihre Zähler (${leftNum} + ${rightNum} = ${numeratorTotal}) und lasse den Nenner ${denominator} gleich. ${fractionMeaning}`, calc: [parts[1]] },
    { title: "Teile zusammensetzen", text: `${carry ? `Das zusätzliche Ganze kommt zu ${wholeTotal} Ganzen dazu. ` : ""}Zusammen ergibt das ${finalText}.`, calc: [finalText] },
  ];
}

function fractionGapWorked(step: Step): WorkedLine[] | undefined {
  const explanation = step.explanation.trim();
  const contentText = contentSummary(step.content).join(" ");
  const fractions: Obj[] = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!value || typeof value !== "object") return;
    const obj = value as Obj;
    if (obj.frac && typeof obj.frac === "object") { fractions.push(obj.frac as Obj); return; }
    if (obj.t === "text" && Array.isArray(obj.parts)) visit(obj.parts);
  };
  visit(step.content);
  const gapFractionIndex = fractions.findIndex((frac) => {
    const numerator = frac.num;
    return !!numerator && typeof numerator === "object" && (numerator as Obj).gap === "number";
  });
  let match = explanation.match(/^(\d+)\s*[−-]\s*(\d+)\s*=\s*(\d+),?\s*also\s*(\d+)\/(\d+)$/i);
  if (match) {
    const [, total, known, missing, , denominator] = match;
    if (/\+/.test(contentText) && gapFractionIndex >= 0 && gapFractionIndex < 2) {
      return [{ title: "Fehlenden Zähler bestimmen", text: `Bei gleichnamigen Brüchen addiere ich die Zähler; der Nenner ${denominator} bleibt gleich. Der Ergebniszähler ${total} setzt sich aus dem bekannten Zähler ${known} und dem fehlenden zusammen. Deshalb rechne ich ${total} − ${known} = ${missing}; der fehlende Bruch ist ${missing}/${denominator}.`, calc: [explanation] }];
    }
    if (/[−-]/.test(contentText) && gapFractionIndex === 1) {
      return [{ title: "Fehlenden Zähler bestimmen", text: `Die Lücke steht im zweiten Bruch: Gesucht ist, wie viele Teile weggenommen werden. Vom Minuenden ${total}/${denominator} sollen ${known}/${denominator} übrig bleiben. Daher fehlen ${total} − ${known} = ${missing} ${missing === "1" ? "Teil" : "Teile"} zu je 1/${denominator}.`, calc: [explanation] }];
    }
    const part = missing === "1" ? "Teil" : "Teile";
    return [{ title: "Fehlenden Zähler bestimmen", text: `Beide Brüche beschreiben gleich große Teile. Vom Zähler ${total} ziehe ich ${known} bekannte Teile ab; es fehlen ${missing} ${part}: ${total} − ${known} = ${missing}.`, calc: [explanation] }];
  }
  match = explanation.match(/^1\s*=\s*(\d+)\/(\d+);\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*(\d+)\s*→\s*(\d+)\/(\d+)$/);
  if (match) {
    const [, , denominator, wholeNumerator, known, missing, , resultDenominator] = match;
    const part = Number(missing) === 1 ? "Teil" : "Teile";
    return [{ title: "Bis zum Ganzen ergänzen", text: `Ein Ganzes besteht aus ${wholeNumerator}/${denominator}, also aus ${wholeNumerator} gleich großen Teilen. ${Number(known) === 1 ? "1 Teil ist" : `${known} Teile sind`} schon vorhanden; deshalb fehlen ${wholeNumerator} − ${known} = ${missing} ${part}, also ${missing}/${resultDenominator}.`, calc: [explanation] }];
  }
  match = explanation.match(/^(\d+)\s+(\d+)\/(\d+)\s*\+\s*(\d+)\/(\d+)\s*=\s*(\d+)\s+(\d+)\/(\d+)\s*=\s*(\d+)$/);
  if (match) {
    const [, whole, knownNum, denominator, missingNum, , , , , result] = match;
    return [{ title: "Bis zur nächsten ganzen Zahl ergänzen", text: `Die Bruchteile sollen zusammen ${denominator}/${denominator} ergeben. Von ${denominator} Teilen sind ${knownNum} vorhanden; es fehlen ${missingNum}. Damit wird aus ${whole} ${knownNum}/${denominator} genau ${result}.`, calc: [explanation] }];
  }
  match = explanation.match(/^(\d+)\s*\/\s*(\d+)\s*\+\s*(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)\s*\/\s*(\d+)$/);
  if (match) {
    const [, resultNum, denominator, removedNum, , minuendNum, ,] = match;
    if (/\+/.test(contentText) && gapFractionIndex >= 0 && gapFractionIndex < 2) {
      const known = gapFractionIndex === 0 ? removedNum : resultNum;
      const missing = gapFractionIndex === 0 ? minuendNum : removedNum;
      return [{ title: "Fehlenden Zähler bestimmen", text: `Bei gleichnamigen Brüchen werden die Zähler addiert, der Nenner ${denominator} bleibt gleich. Der Ergebniszähler ist ${minuendNum}; davon ziehe ich den bekannten Zähler ${known} ab: ${minuendNum} − ${known} = ${missing}.`, calc: [`${minuendNum} − ${known} = ${missing}`, `${missing}/${denominator}`] }];
    }
    if (!/[−-]/.test(contentText) || gapFractionIndex !== 0) return undefined;
    return [{ title: "Fehlenden Minuenden rückwärts bestimmen", text: `Die Lücke steht vor dem Minus; gesucht ist also der Bruch, von dem ${removedNum}/${denominator} abgezogen wird. Ich rechne rückwärts und addiere den Ergebnisbruch ${resultNum}/${denominator} und den abgezogenen Bruch ${removedNum}/${denominator}: ${resultNum} + ${removedNum} = ${minuendNum}. Der fehlende Zähler ist ${minuendNum}.`, calc: [explanation] }];
  }
  return undefined;
}

function linkedFractionWorked(step: Step): WorkedLine[] | undefined {
  const explanation = step.explanation.trim();
  let match = explanation.match(/^1\s*=\s*(\d+)\/(\d+),?\s*also\s+fehlen\s+(\d+)\s*[−-]\s*(\d+)\s*=\s*(\d+)\s+[^:;]+:?\s*(\d+)\/(\d+)$/iu);
  if (match) {
    const [, wholeNumerator, denominator, total, known, missing, resultNum, resultDen] = match;
    return [
      { title: "Ein Ganzes als Bruch schreiben", text: `Der Nenner ${denominator} teilt das Ganze in ${denominator} gleich große Teile. Deshalb ist 1 dasselbe wie ${wholeNumerator}/${denominator}.`, calc: [`1 = ${wholeNumerator}/${denominator}`] },
      { title: "Fehlende Teile zählen", text: `${Number(known) === 1 ? "1 Teil ist" : `${known} Teile sind`} schon vorhanden. Bis zu allen ${total} Teilen fehlen ${total} − ${known} = ${missing}; der fehlende Anteil ist ${resultNum}/${resultDen}.`, calc: [`${total} − ${known} = ${missing}`, `${resultNum}/${resultDen}`] },
    ];
  }
  match = explanation.match(/^(\d+)\s*[·×]\s*(\d+)\s*=\s*(\d+),?\s*also\s*(\d+)\/(\d+)\s*=\s*(\d+)\/(\d+)$/iu);
  if (match) {
    const [, left, factor, commonDenominator, numerator, denominator, expandedNumerator, expandedDenominator] = match;
    if (Number(denominator) * Number(factor) !== Number(expandedDenominator)
      || Number(numerator) * Number(factor) !== Number(expandedNumerator)
      || Number(left) * Number(factor) !== Number(commonDenominator)) return undefined;
    return [
      { title: "Gemeinsamen Nenner bilden", text: `Die Nenner werden auf ${commonDenominator} gebracht: ${left} · ${factor} = ${commonDenominator}.`, calc: [`${left} · ${factor} = ${commonDenominator}`] },
      { title: "Bruch gleichwertig erweitern", text: `Damit der Bruch seinen Wert behält, multipliziere ich Zähler und Nenner mit demselben Faktor ${factor}: ${numerator}/${denominator} = ${expandedNumerator}/${expandedDenominator}.`, calc: [`${numerator}/${denominator} = ${expandedNumerator}/${expandedDenominator}`] },
    ];
  }
  return undefined;
}

function fractionGridWorked(step: Step): WorkedLine[] | undefined {
  const match = step.explanation.match(/^(\d+)\s*(?:Kästchen)?\s*:\s*(\d+)\s*=\s*(\d+)\s*(?:Kästchen)?\s*,\s*[·×*]\s*(\d+)\s*=\s*(\d+)\s*(?:Kästchen)?$/iu);
  if (!match) return undefined;
  const [, totalText, denominatorText, onePartText, numeratorText, coloredText] = match;
  const total = Number(totalText), denominator = Number(denominatorText);
  const onePart = Number(onePartText), numerator = Number(numeratorText), colored = Number(coloredText);
  if (total / denominator !== onePart || onePart * numerator !== colored) return undefined;
  return [
    { title: "Kästchen pro gleich großem Teil bestimmen", text: `Der Nenner ${denominator} teilt das Rechteck in ${denominator} gleich große Teile. Ich teile ${total} Kästchen gleichmäßig auf: ${total} : ${denominator} = ${onePart} Kästchen pro Teil.`, calc: [`${total} : ${denominator} = ${onePart}`] },
    { title: "Gefärbte Teile zählen", text: `Der Zähler ${numerator} bedeutet, dass ${numerator} dieser Teile gefärbt werden. Mit ${onePart} Kästchen pro Teil sind das ${onePart} · ${numerator} = ${colored} Kästchen.`, calc: [`${onePart} · ${numerator} = ${colored}`] },
  ];
}

/** Verifizierte Lösungswege für einzelne Blöcke (Muster streng geprüft); sonst der wörtliche Weg aus explanation. */
function builtWorked(step: Step, blockId: string, taskContent: Content[]): WorkedLine[] | undefined {
  const base = blockId.replace(/^f6-/u, "");
  if (base === "bruch-anteil-faerben") return fractionGridWorked(step);
  if (base === "kreis-radius-durchmesser") return radiusDiameterWorked(step);
  if (base === "kennwert-mittelwert-tabelle") return meanTableWorked(step, taskContent);
  if (base === "bruch-add-gemischt-gleichnamig") return mixedFractionWorked(step);
  if (base === "bruch-add-luecke-gleichnamig") return fractionGapWorked(step);
  if (base === "bruch-ergaenzen-ganzes" || base === "erweitern-kuerzen-zielnenner") return linkedFractionWorked(step);
  return undefined;
}

/**
 * Ein Lösungsweg, der Rechnungen über ein Trenn-„ · “ der Kurz-Erklärung hinweg zusammenzieht (z. B. „2 kg · 10 min : 5
 * = 2 min“), ist verstümmelt – dann gilt der wörtliche Weg aus explanation.
 */
function spansSeparator(worked: WorkedLine[], explanation: string): boolean {
  // Klammern, die im Lösungsweg aufgehen, aber nicht schließen (oder umgekehrt), stammen aus einer zerschnittenen Kurz-Erklärung
  const balanced = (text: string) => (text.match(/\(/g)?.length ?? 0) === (text.match(/\)/g)?.length ?? 0);
  if (balanced(explanation) && worked.some((line) => [line.text, ...(line.calc ?? [])].some((text) => !balanced(text)))) return true;
  const junctions = separatorJunctions(explanation);
  if (!junctions.length) return false;
  const norm = (text: string) => text.replace(/\s+/g, " ").trim();
  return worked.some((line) => (line.calc ?? []).some((calc) => junctions.some((junction) => norm(calc).includes(junction))));
}

/** Neutrale Titel, wo der Generator keine setzt; mindestens zwei Zeilen (Tipp oder Auftrag davor). */
function withNeutralTitles(lines: WorkedLine[], step: Step): WorkedLine[] {
  const titled = lines.map((line) => line.title?.trim() ? line : {
    ...line,
    title: (line.calc?.length || (/\d/.test(line.text) && /[=≈<>]/.test(line.text))) ? "Rechnung" : "Überlegung",
  });
  if (titled.length >= 2) return titled;
  // Der Tipp S1 darf im Lösungsweg nicht wiederholt werden; fehlt eine zweite Zeile, steht dort die Aufgabe.
  return [{ title: "Aufgabe", text: step.instruction.trim() }, ...titled];
}

/** Zeile, in der die gesuchte Zahl steht – nur wenn genau eine Zeile sie enthält; sonst NO_ROW (neutrale Zeile). */
function answerRow(worked: WorkedLine[], answer: number | undefined): number {
  if (answer === undefined) return worked.length === 1 ? 0 : NO_ROW;
  const hits = worked.flatMap((line, index) => [line.text, ...(line.calc ?? [])].some((text) => mentionsNumber(text, answer)) ? [index] : []);
  return hits.length === 1 ? hits[0]! : NO_ROW;
}


function enrichStep(source: Step, blockId: string, taskContent: Content[]): Step {
  const blockRule = ruleForBlock(blockId);
  const original = source.worked ?? [];
  const useOriginal = original.length > 0
    && !original.some((line) => isVagueWorkedText(line.text))
    && !spansSeparator(original, source.explanation);
  const built = useOriginal ? undefined : builtWorked(source, blockId, taskContent);
  const worked = withNeutralTitles(useOriginal ? original : built ?? literalWorkedLines(source.explanation, source.instruction, source.hint), source);
  const hint = source.hint.trim();
  const shown = `${source.instruction} ${visibleText(taskContent)}`;

  /** Fehlerkarte vervollständigen: Generatorfelder behalten, Fehlendes nur neutral oder aus der Blocktabelle. */
  const complete = (mistake: Obj, gap: Obj, rowHint: number | undefined): Obj => {
    const isNumber = gap.gap === "number" && typeof gap.answer === "number";
    const isSelectGap = gap.gap === "select" && Array.isArray(gap.options) && typeof gap.answer === "number";
    const answer = isNumber ? gap.answer as number : undefined;
    const leaks = (text: string) => answer !== undefined && mentionsNumber(text, answer);
    const isOmission = typeof mistake.option === "number" && gap.t === "choice" && gap.multiple === true && Array.isArray(gap.answer) && (gap.answer as number[]).includes(mistake.option);
    const matchLabel = typeof mistake.left === "number" && Array.isArray(gap.left) ? String((gap.left as string[])[mistake.left] ?? "") : "";
    const labelRows = matchLabel ? worked.flatMap((line, index) => line.text.includes(matchLabel) || (line.calc ?? []).some((calc) => calc.includes(matchLabel)) ? [index] : []) : [];
    const labelRow = labelRows.length === 1 ? labelRows[0]! : -1;
    // Zeilen, die Klasse-5-Helfer pauschal setzen (zusammen mit ihren Stichwort-Texten), gelten nicht als gezielt
    const keywordCard = typeof mistake.why === "string" && K5_KEYWORD_TEXTS.has(mistake.why);
    const row = useOriginal && !keywordCard && typeof mistake.row === "number" && Number.isInteger(mistake.row) && mistake.row >= 0 && mistake.row < worked.length
      ? mistake.row
      : rowHint ?? (labelRow >= 0 ? labelRow : answerRow(worked, answer));
    if (isOmission) {
      // Ausgelassene richtige Option: eine eigene Karte des Generators hat Vorrang, solange sie die Option weder nennt
      // noch bestätigt; sonst eine neutrale Karte, die nur sagt, dass noch etwas fehlt.
      const label = String((gap.options as string[] | undefined)?.[mistake.option as number] ?? "");
      const ownFields = ["message", "why", "rule", "next"].map((key) => typeof mistake[key] === "string" ? mistake[key] as string : "");
      const ownSafe = !mistake[GENERATED] && !!ownFields[0] && ownFields.every((field) => !mentionsOption(field, label) && !confirmsChoice(field)) && !mentionsOption(inlineText(mistake.nextShow), label);
      const out: Obj = ownSafe
        ? { ...mistake, why: ownFields[1] || ownFields[0], next: ownFields[3] || OMISSION.next, row,
          short: typeof mistake.short === "string" && mistake.short.trim() ? mistake.short : ownFields[0] }
        : { ...mistake, ...OMISSION, row, short: OMISSION.next };
      if (!ownSafe) { delete out.rule; delete out.nextShow; }
      delete out[GENERATED];
      return out;
    }

    let message = typeof mistake.message === "string" && mistake.message.trim() ? mistake.message : "Das passt noch nicht.";
    // Nennt die Meldung die Lösung als Ergebnis (und steht sie nicht ohnehin in der Aufgabe), wird sie neutral ersetzt.
    // Zahlen als Rechenanweisung („mal 100“) bleiben – die Meldung wird nie verstümmelt.
    if (answer !== undefined && statesNumber(message, answer) && !mentionsNumber(shown, answer)) message = REVEALING_MESSAGE;
    const own = (key: string) => typeof mistake[key] === "string" && (mistake[key] as string).trim() && !leaks(mistake[key] as string) && !K5_KEYWORD_TEXTS.has(mistake[key] as string) ? mistake[key] as string : undefined;
    // Ohne eigenes „Warum“: Meldung einsetzen – die App blendet Wiederholungen aus, es erscheint also kein zusätzliches
    // „Warum“ (der Selbsttest verlangt das Feld trotzdem). Der Tipp S1 wird nie zum „Warum“ oder „Weiter“ (S3 bleibt eigen).
    let why = own("why") ?? (!leaks(message) ? message : blockRule && !leaks(blockRule) ? blockRule : gapQuestion(gap));
    let rule = own("rule") ?? (blockRule && !leaks(blockRule) ? blockRule : undefined);
    let next = own("next") ?? gapNext(gap, shown, answer);
    let tag = typeof mistake.tag === "string" && mistake.tag.trim() && !K5_KEYWORD_TAGS.has(mistake.tag) ? mistake.tag : undefined;
    let nextShow = mistake.nextShow;

    // Die richtige Auswahl darf in der Fehlerkarte weder genannt noch bestätigt werden.
    const selectedLabel = isSelectGap ? String((gap.options as string[])[gap.answer as number] ?? "") : "";
    // (Der Tipp steht ohnehin sichtbar da – nennt er die Option, verrät „So kommst du weiter“ damit nichts.)
    // Die Block-Regel gilt für alle Karten: nennt sie die richtige Option, fällt nur die Regel weg (keine Neutralisierung).
    if (selectedLabel && rule && rule === blockRule && mentionsOption(rule, selectedLabel)) rule = undefined;
    const selectionLeak = !!selectedLabel && [message, why ?? "", rule ?? "", next === hint ? "" : next ?? "", inlineText(mistake.nextShow)].some((field) => mentionsOption(field, selectedLabel) || confirmsChoice(field));
    if (selectionLeak) {
      const safe = neutralSelection(selectedLabel, row, worked, "Auswahl geprüft");
      message = String(safe.message);
      why = String(safe.why);
      rule = blockRule && !mentionsOption(blockRule, selectedLabel) ? blockRule : undefined;
      next = String(safe.next);
      tag = String(safe.tag);
      nextShow = undefined;
    }
    const existingShort = typeof mistake.short === "string" ? mistake.short.trim() : "";
    // kurze Zeile im Lösungsweg nach dem 2. Versuch: eigene short, sonst die gezielte Meldung, sonst der nächste Handgriff
    const targeted = !mistake[GENERATED] && !/^dein/i.test(message);
    const short = selectionLeak ? next
      : existingShort && !/^dein/i.test(existingShort) && existingShort !== message ? existingShort
        : targeted ? message : next;
    const out: Obj = { ...mistake, message, why, next, row, short };
    delete out[GENERATED];
    if (rule) out.rule = rule; else delete out.rule;
    if (tag) out.tag = tag; else delete out.tag;
    if (nextShow) out.nextShow = nextShow; else delete out.nextShow;
    return out;
  };

  const decorate = (node: unknown, rowHint?: number): unknown => {
    if (Array.isArray(node)) return node.map((item) => decorate(item, rowHint));
    if (!node || typeof node !== "object") return node;
    const sourceObj = node as Obj;
    const obj: Obj = {};
    for (const [key, value] of Object.entries(sourceObj)) {
      if (key === "mistakes") continue;
      if ((/kreis-radius-durchmesser/.test(blockId) || /kennwert-mittelwert-tabelle/.test(blockId)) && !!built && key === "rows" && Array.isArray(value)) {
        obj[key] = value.map((row, index) => decorate(row, Math.min(index + 1, worked.length - 1)));
      } else if (/kennwert-mittelwert-tabelle/.test(blockId) && !!built && obj.t === "text" && key === "parts" && Array.isArray(value)) {
        const firstGap = value.findIndex((part) => !!findNested(part, (child) => child.gap === "number"));
        const label = inlineText(value.slice(0, firstGap < 0 ? value.length : firstGap)).toLocaleLowerCase("de");
        const pattern = /summe aller werte/.test(label) ? /gewichtete summe bilden/i
          : /anzahl/.test(label) ? /gesamtzahl bestimmen/i
            : /mittelwert|durchschnitt/.test(label) ? /mittelwert berechnen/i
              : null;
        const row = pattern ? worked.findIndex((line) => pattern.test(line.title ?? "")) : -1;
        obj[key] = value.map((part, index) => decorate(part, firstGap >= 0 && index >= firstGap && row >= 0 ? row : rowHint));
      } else obj[key] = decorate(value, rowHint);
    }

    const mistakes = Array.isArray(sourceObj.mistakes) ? sourceObj.mistakes.map((item) => ({ ...(item as Obj) })) : [];
    // Auswahl-Lücke: jede falsche Option bekommt eine (neutrale) Karte, falls der Generator keine gezielte hat.
    if (obj.gap === "select" && Array.isArray(obj.options) && typeof obj.answer === "number") {
      const options = obj.options as string[];
      for (let option = 0; option < options.length; option++) {
        if (option === obj.answer || mistakes.some((item) => item.option === option)) continue;
        mistakes.push({ option, message: `„${options[option]}“ passt hier noch nicht.`, [GENERATED]: true });
      }
    }
    // Ankreuzen: neutrale Karte je falscher Option; bei Mehrfachauswahl auch für ausgelassene richtige (ohne sie zu nennen).
    if (obj.t === "choice" && Array.isArray(obj.options) && Array.isArray(obj.answer)) {
      const options = obj.options as string[];
      const answers = obj.answer as number[];
      for (let option = 0; option < options.length; option++) {
        if (mistakes.some((item) => item.option === option) || (!obj.multiple && answers.includes(option))) continue;
        const isOmission = obj.multiple === true && answers.includes(option);
        mistakes.push({ option, message: isOmission ? OMISSION.message : `„${options[option]}“ passt hier noch nicht.`, [GENERATED]: true });
      }
    }
    // Zuordnen: jedes falsche Paar konkret benennen.
    if (obj.t === "match" && Array.isArray(obj.left) && Array.isArray(obj.right) && Array.isArray(obj.answer)) {
      const left = obj.left as string[];
      const right = obj.right as string[];
      const answers = obj.answer as number[];
      for (let l = 0; l < left.length; l++) for (let r = 0; r < right.length; r++) {
        if (answers[l] === r || mistakes.some((item) => item.left === l && item.right === r)) continue;
        mistakes.push({ left: l, right: r, message: `„${left[l]}“ und „${right[r]}“ passen nicht zusammen.`,
          why: `Die Beschreibung „${left[l]}“ und die gewählte Zuordnung „${right[r]}“ gehören nicht zusammen.`,
          next: `Lies „${left[l]}“ noch einmal und prüfe, ob es zu „${right[r]}“ passt.`, tag: "Zuordnung geprüft", [GENERATED]: true });
      }
    }
    // Sortieren: die umgekehrte Reihenfolge ist die typische Verwechslung der Richtung.
    if (obj.t === "sort" && Array.isArray(obj.answer) && Array.isArray(obj.items)) {
      const answer = obj.answer as number[];
      const reversed = [...answer].reverse();
      if (reversed.some((value, index) => value !== answer[index]) && !mistakes.some((item) => Array.isArray(item.order) && (item.order as number[]).join(",") === reversed.join(","))) {
        mistakes.push({ order: reversed, message: "Die Reihenfolge stimmt noch nicht – was muss zuerst kommen?",
          why: "Die Reihenfolge ist genau andersherum als verlangt.", tag: "Reihenfolge",
          next: "Überlege, was zuerst kommen muss, und prüfe dann Schritt für Schritt, was danach folgt.", [GENERATED]: true });
      }
    }
    if (mistakes.length) obj.mistakes = mistakes.map((mistake) => complete(mistake, obj, rowHint));
    return obj;
  };
  const content = source.content.map((item) => decorate(item) as Content);
  return { ...source, ...placeNeutralRows(worked, content, source) };
}

/** Wendet die Ergänzungen ohne Änderung der Generator-RNG oder der Aufgabeninhalte an. */
export function completeF6Blocks(blocks: BlockDef[]): BlockDef[] {
  return blocks.map((block) => ({
    ...block,
    generate(level, rng) {
      const task = block.generate(level, rng);
      const taskContent = [...(task.intro ?? []), ...task.steps.flatMap((step) => step.content)];
      return { ...task, steps: task.steps.map((step) => enrichStep(step, block.id, taskContent)) };
    },
  }));
}
