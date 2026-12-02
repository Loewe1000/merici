// Kapitel 1.2 Natürliche Zahlen – große Zahlen (Format v2, eingebettete Lücken).
import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Rng, Task, WorkedLine } from "../types";
import {
  capitalize, choice, dative, digitAt, fmt, groupsOf, makeNumber, numberContext, numberWord, PLACE_NAME, PLACE_SHORT,
  pick, randInt, shuffle, sortContent, text, wordSafe, wrongNumbers,
} from "./util-k1a";
import { dflt, digitW, fill, L, mk, nullen, numW, pl, placeTable, selW, stepW, withChoice, type Detail, type Hint } from "./erkl-k1a";

type Draft = Omit<Task, "blockId" | "level" | "key">;

const columnsFor = (digits: number) => PLACE_SHORT.slice(0, digits).reverse();
const digitsOf = (n: number) => String(n).split("").map(Number);

/** Zahl mit mindestens drei Ziffern ungleich 0 (keine „zehn Millionen“ auf Stufe 3) */
function richNumber(rng: Rng, digits: number, zeroProb: number): number {
  for (let attempt = 0; attempt < 50; attempt++) {
    const n = makeNumber(rng, digits, zeroProb);
    if (digitsOf(n).filter((d) => d > 0).length >= 3) return n;
  }
  return makeNumber(rng, digits, 0.2);
}

// ---------------------------------------------------------------------------
// Erklär-Bausteine (ohne Zufall)

const STAGE_WORDS = "Einer, Tausend, Millionen, Milliarden";

type WrongKind = "zero-missing" | "zero-extra" | "glued" | "swapped" | "place";

const GROUP_RULE = "Jede Dreiergruppe außer der ersten hat genau drei Ziffern – ist eine Gruppe kürzer, füllst du sie vorne mit Nullen auf.";
const GROUP_NEXT = `Schreibe die Zahl in Dreiergruppen von rechts: ${STAGE_WORDS}.`;

/** Meldung + Erklärung zu den Fehlerarten aus wrongNumbers (row: Zeile im Lösungsweg) */
function wrongHint(kind: WrongKind, row: number): Hint {
  const d = { rule: GROUP_RULE, next: GROUP_NEXT, row };
  switch (kind) {
    case "zero-missing":
      return { message: "Da fehlt eine Null. Jede Dreiergruppe hat genau drei Ziffern – leere Stellen füllst du mit 0.", why: "Deine Zahl hat eine Stelle zu wenig.", ...d, tag: "Null fehlt", short: "Eine Null fehlt." };
    case "zero-extra":
      return { message: "Da ist eine Null zu viel. Zähle die Stellen in jeder Dreiergruppe nach.", why: "Deine Zahl hat eine Stelle zu viel. Jede Dreiergruppe hat genau drei Ziffern – nicht vier.", ...d, tag: "Null zu viel", short: "Eine Null ist zu viel." };
    case "glued":
      return { message: "Jede Dreiergruppe braucht drei Ziffern – hast du Nullen am Anfang einer Gruppe vergessen?", why: "Du hast die Gruppen ohne die nötigen Nullen aneinandergehängt, deshalb hat deine Zahl zu wenige Stellen.", ...d, tag: "Nullen vergessen", short: "Vorn in einer Gruppe fehlen Nullen." };
    case "swapped":
      return { message: "Zwei Ziffern sind vertauscht.", why: "Die Anzahl der Stellen stimmt, aber zwei Ziffern stehen an der falschen Stelle.", ...d, tag: "Ziffern vertauscht", rule: "Jede Ziffer steht an ihrer Stelle – vertauscht ergibt eine andere Zahl.", next: "Schreibe Gruppe für Gruppe und vergleiche jede Dreiergruppe mit dem Zahlwort.", short: "Zwei Ziffern sind vertauscht." };
    default:
      return { message: "Eine Ziffer stimmt nicht. Vergleiche Stelle für Stelle.", why: "Die Anzahl der Stellen stimmt, aber in einer Dreiergruppe steht eine falsche Ziffer.", ...d, tag: "falsche Ziffer", next: "Lies das Zahlwort Stufe für Stufe und prüfe jede Gruppe einzeln.", short: "In einer Gruppe stimmt eine Ziffer nicht." };
  }
}

/** Zahlwort für 21–99, z. B. „achtundzwanzig“ */
const below100word = (x: number) => numberWord(x);

/** „wie gesprochen“ hintereinander geschrieben: 2 Mio 340 T 500 → 2000000 340000 500 */
function spokenConcat(n: number): number {
  const groups = groupsOf(n);
  const s = groups.map((g, i) => (g ? String(g) + "0".repeat(3 * (groups.length - 1 - i)) : "")).join("");
  return Number(s);
}

const CONCAT_WHY_SHORT = "Du hast die Teile so hingeschrieben, wie man sie spricht – jeden Teil mit seinen eigenen Nullen hintereinander.";
const CONCAT_RULE = "Die Nullen einer Stufe sind die Plätze für die nächsten Stufen – dort kommen die übrigen Ziffern hinein.";

/** Zahl als Zeile der Stellenwerttafel mit `columns` Spalten (leere Felder vorn) */
const pvRow = (n: number, columns: number) => {
  const s = String(n).split("");
  return [...Array(Math.max(0, columns - s.length)).fill(null), ...s] as (string | null)[];
};

/**
 * typische Fehler beim Ablesen einer Zahl aus der Tafel (ohne Zufall).
 * visibleZeros: Die Nullen stehen sichtbar in der Tafel (Plättchentafel) statt als leere Felder.
 * rows: Zeile im Lösungsweg für Nullen-Fehler (zero) und Lese-Fehler (read).
 */
function copyMistakes(n: number, visibleZeros: boolean, rows: { zero: number; read: number }): Mistake[] {
  const s = String(n);
  const zeros = [...s].map((c, i) => (c === "0" ? i : -1)).filter((i) => i >= 0);
  const zeroWord = visibleZeros
    ? "Auch eine 0 in der Tafel musst du mitschreiben – sie hält die Stelle frei."
    : "Jedes leere Feld rechts von der ersten Ziffer ist eine 0 – auch ganz hinten bei E.";
  const zeroD: Detail = { rule: zeroWord, next: "Geh die Tafel Spalte für Spalte von der ersten Ziffer bis E durch und schreibe für jede Spalte genau eine Ziffer.", row: rows.zero };
  const readD: Detail = { rule: "So viele Spalten von der ersten Ziffer bis E, so viele Stellen hat die Zahl.", next: "Lies die Tafel von links nach rechts, Spalte für Spalte, bis zur Spalte E.", row: rows.read };
  const main: (Mistake | false)[] = [
    zeros.length > 0 && mk(Number(s.replace(/0/g, "")), visibleZeros ? "Die Nullen musst du mitschreiben." : "Leere Felder stehen für 0 – die Nullen musst du mitschreiben.",
      "Du hast die Nullen weggelassen. Dann rutschen alle Ziffern davor nach rechts, und die Zahl wird viel kleiner.",
      { ...zeroD, tag: "Nullen weggelassen", short: "Die Nullen halten die Stellen frei." }),
    zeros.length >= 2 && mk(Number(s.slice(0, zeros[0]) + s.slice(zeros[0] + 1)), "Da fehlt eine Null.",
      "Deine Zahl hat eine Stelle zu wenig – eine Null ist unterwegs verloren gegangen.",
      { ...zeroD, tag: "Null fehlt", short: "Eine Null fehlt." }),
    s.endsWith("0") && mk(Math.floor(n / 10), visibleZeros ? "Die 0 bei E gehört auch dazu." : "Auch das leere Feld bei E ist eine 0.",
      `Jede Zahl reicht bis zur Spalte E – auch wenn dort ${visibleZeros ? "eine 0 steht" : "nichts steht"}. Ohne diese Stelle ist deine Zahl zehnmal zu klein.`,
      { ...zeroD, tag: "Spalte E fehlt", next: "Lies bis ganz nach rechts, bis zur Spalte E.", short: "Die Stelle bei E fehlt." }),
    !s.endsWith("0") && mk(Math.floor(n / 10), "Da fehlt die letzte Ziffer – die Spalte E gehört auch dazu.",
      "Deine Zahl hat eine Stelle zu wenig: Die Einer-Spalte ganz rechts fehlt.",
      { ...readD, tag: "Spalte E fehlt", next: "Lies bis ganz nach rechts, bis zur Spalte E.", short: "Die Stelle bei E fehlt." }),
  ];
  const j = [...s].findIndex((c, i) => i < s.length - 1 && c !== s[i + 1] && !(i === 0 && s[1] === "0"));
  const k = [...s].findIndex((c, i) => i > 0 && c !== "0");
  const extra: (Mistake | false)[] = [
    j >= 0 && mk(Number(s.slice(0, j) + s[j + 1] + s[j] + s.slice(j + 2)), "Zwei Ziffern sind vertauscht.",
      "Die Anzahl der Stellen stimmt, aber zwei Ziffern stehen an der falschen Stelle.",
      { ...readD, tag: "Ziffern vertauscht", rule: "Jede Ziffer bleibt in ihrer Spalte – gelesen wird von links nach rechts.", short: "Zwei Ziffern sind vertauscht." }),
    k > 0 && mk(Number(s.slice(0, k) + s.slice(k + 1)), "Da fehlt eine Ziffer.",
      "Deine Zahl hat eine Stelle zu wenig – eine Spalte hast du übersprungen.",
      { ...readD, tag: "Ziffer fehlt", short: "Eine Spalte ist übersprungen." }),
    k > 0 && mk(Number(s.slice(0, k + 1) + s.slice(k)), "Eine Ziffer ist doppelt.",
      "Deine Zahl hat eine Stelle zu viel – eine Ziffer hast du zweimal geschrieben.",
      { ...readD, tag: "Ziffer doppelt", short: "Eine Ziffer ist doppelt." }),
  ];
  return fill(n, main.filter((item): item is Mistake => !!item), extra.filter((item): item is Mistake => !!item));
}

// ---------------------------------------------------------------------------
// zahl-stellenwerttafel-eintragen

/** Bündelschreibweise, z. B. 3 Mrd 4 HMio 5 HT 7 E */
const bundleText = (n: number) => digitsOf(n).map((d, i, all) => (d ? `${d} ${PLACE_SHORT[all.length - 1 - i]}` : "")).filter(Boolean).join(" ");

function tafelEintragen(level: Level, rng: Rng): Draft {
  // Die Tafel ist größer als die Zahl: Die höheren Spalten bleiben leer (blank). Das Kind muss das Startfeld selbst finden.
  let digits: number;
  let columnCount: number;
  if (level === 1) {
    digits = randInt(rng, 4, 6);
    columnCount = digits + randInt(rng, 1, 2); // bis HT oder Mio
  } else if (level === 2) {
    digits = pick(rng, [6, 7, 7, 8]);
    columnCount = Math.min(9, digits + randInt(rng, 2, 3)); // bis HMio
  } else {
    digits = randInt(rng, 7, 10);
    columnCount = Math.max(digits + 1, randInt(rng, 10, 12)); // Mrd, ZMrd oder HMrd
  }
  const n = richNumber(rng, digits, level === 1 ? 0.25 : 0.45);
  const s = digitsOf(n);
  const columns = columnsFor(columnCount);
  const empty = columnCount - digits;
  const byBundle = level === 3 && rng() < 0.5;
  const shiftRightWhy = level === 3
    ? "Die Ziffer, die du hier eingetragen hast, gehört eine Spalte weiter links. Oft fehlt dann eine 0: Stufen, die im Zahlwort oder in der Bündelschreibweise nicht vorkommen, dürfen nicht einfach wegfallen."
    : "Die Ziffer, die du hier eingetragen hast, gehört eine Spalte weiter links – vielleicht hast du eine Stelle übersehen.";
  const R = { start: level === 3 ? 1 : 0, left: level === 3 ? 2 : 1 };
  const row: NumberGap[] = columns.map((_, j) => {
    if (j < empty) return num0(0, { blank: true });
    const d = s[j - empty];
    // linksbündig eingetragen: in Spalte j stünde dann die j-te Ziffer der Zahl
    const shifted = s[j];
    const left1 = s[j - empty + 1];
    const right1 = s[j - empty - 1];
    const columnWhy = "Die letzte Ziffer der Zahl kommt in die Spalte E, die vorletzte in Z, dann H, T und so weiter – immer eine Spalte weiter nach links.";
    return digitW(d, fill(d, [
      shifted !== undefined && mk(shifted, "Hast du links angefangen? Die Einer gehören ganz rechts in die Spalte E.",
        "In diese Spalte gehört eine andere Ziffer. Vielleicht hast du links angefangen – dann rutschen alle Ziffern zu weit nach links.",
        { tag: "falsche Spalte", rule: columnWhy, next: "Beginne rechts: Die letzte Ziffer kommt in die Spalte E. Die Felder links vor der Zahl bleiben leer.",
          row: R.start, short: `In ${columns[j]} gehört die ${d} – gezählt wird von E aus.` }),
      left1 !== undefined && mk(left1, "Diese Ziffer passt nicht in diese Spalte – zähle von E aus.",
        "Die Ziffer, die du hier eingetragen hast, gehört eine Spalte weiter rechts. Deine Ziffern sind nach links verrutscht.",
        { tag: "zu weit links", rule: columnWhy, next: "Zähle von E aus nach links: Welche Ziffer fällt in diese Spalte?", row: R.left, short: `In ${columns[j]} gehört die ${d} – deine Ziffern stehen eine Spalte zu weit links.` }),
      right1 !== undefined && mk(right1, "Diese Ziffer passt nicht in diese Spalte – zähle die Stellen nach.", shiftRightWhy,
        { tag: "zu weit rechts", rule: level === 3 ? "Stufen, die nicht genannt werden, bekommen eine 0." : columnWhy,
          next: level === 3 ? "Prüfe, ob eine Stufe fehlt – sie bekommt eine 0." : "Zähle die Stellen der Zahl und dann die Spalten von E aus nach links.",
          row: R.left, short: `In ${columns[j]} gehört die ${d} – deine Ziffern stehen eine Spalte zu weit rechts.` }),
    ].filter((item): item is Mistake => !!item), [
      j > empty && mk(0, "In dieser Spalte steht keine 0 – zähle von E aus.",
        "In diese Spalte fällt eine andere Ziffer der Zahl, keine 0.",
        { tag: "falsche Ziffer", rule: columnWhy, next: "Prüfe, welche Ziffer der Zahl in diese Spalte fällt.", row: R.left, short: `Hier steht die ${d}.` }),
      j === empty && mk(0, "In diese Spalte gehört schon eine Ziffer der Zahl.",
        `Die Zahl hat ${digits} Stellen. Zählst du die Spalten von E aus nach links ab, ist diese Spalte die ${digits}. – hier steht also schon die erste Ziffer.`,
        { tag: "Null vorn", rule: "Vor die erste Ziffer schreibt man keine 0.", next: "Zähle die Spalten von E aus nach links ab.", row: R.left, short: "Hier steht schon die erste Ziffer der Zahl." }),
    ].filter((item): item is Mistake => !!item), 3, true));
  });
  const shown = level === 3 ? (byBundle ? bundleText(n) : numberWord(n)) : fmt(n);
  const { intro, context } = byBundle ? { intro: [text(`Bündelschreibweise: ${shown}`)], context: undefined } : contextIntro(rng, n, shown);
  const firstColumn = columns[empty];
  const filled: Content = { t: "placevalue", columns, rows: [pvRow(n, columnCount)] };
  const missing = columns.slice(empty).filter((_, i) => s[i] === 0);
  const stageJoin = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`);
  const namedStages = digitsOf(n).map((d, i, all) => (d ? PLACE_SHORT[all.length - 1 - i] : "")).filter(Boolean);
  const lead: WorkedLine[] = level < 3 ? [] : byBundle
    ? [L("Mit Ziffern schreiben", `In der Bündelschreibweise stehen nur die Stufen, die vorkommen. ${missing.length ? `Die fehlenden Stufen (${missing.join(", ")}) bekommen eine 0.` : "Hier fehlt keine Stufe."}`, `${bundleText(n)} = ${fmt(n)}`)]
    : [L("Mit Ziffern schreiben", "Schreibe das Zahlwort zuerst mit Ziffern, Stufe für Stufe in Dreiergruppen.", fmt(n))];
  return {
    context,
    intro,
    steps: [{
      ...stepW(
        "Trage die Zahl in die Stellenwerttafel ein. Felder, in die keine Ziffer gehört, bleiben leer.",
        [{ t: "placevalue", columns, rows: [row] }],
        level === 3
          ? byBundle
            ? `${bundleText(n)}: Welche Stufen sind nicht genannt, gehören aber zur Zahl?`
            : `Die Tafel hat ${columnCount} Spalten. Welche Stufen bekommen keine eigene Ziffer?`
          : `${fmt(n)} hat wie viele Stellen? In welcher Spalte der Tafel beginnt die Zahl?`,
        `${fmt(n)} hat ${digits} Stellen – die erste Ziffer gehört in die Spalte ${firstColumn}: ` + columns.slice(empty).map((column, i) => `${column} ${s[i]}`).join(" · "),
        [
          ...lead,
          L("Rechts beginnen", `${fmt(n)} hat ${digits} Stellen. Die letzte Ziffer ${s[digits - 1]} ist die Einer-Ziffer und kommt in die Spalte E.`),
          L("Nach links weiter", `Jede Ziffer eine Spalte weiter nach links: Z, H, T, … So landet die erste Ziffer ${s[0]} in der Spalte **${firstColumn}**.`),
          L("Davor bleibt leer", `${empty === 1 ? "Das Feld links davon bleibt" : `Die ${empty} Felder links davon bleiben`} leer – vor die erste Ziffer schreibt man keine 0.`, null, filled),
        ],
      ),
      hintRetry: level === 3
        ? missing.length
          ? `Genannt sind ${stageJoin(namedStages)}, im Namen fehlen ${stageJoin(missing)}. Welche Ziffern gehören in ${missing.length === 1 ? "diese Stufe" : "diese Stufen"}?`
          : `Genannt sind ${stageJoin(namedStages)}, alle Stufen der Zahl kommen im Namen vor. Womit beginnst du beim Eintragen?`
        : `Die letzte Ziffer ${s[digits - 1]} gehört in die Spalte E. Welche Ziffer steht dann eine Spalte weiter links?`,
    }],
  };
}

/** Zahlenlücke ohne Fehlerhinweise (leere Felder) */
const num0 = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });

/** Satz mit Sachkontext (oder schlichter Satz) für die Einleitung */
function contextIntro(rng: Rng, n: number, shown: string): { intro: Content[]; context?: string } {
  const { ctx, context } = numberContext(rng, n);
  return ctx ? { intro: [text(ctx.text(shown))], context } : { intro: [text(`Die Zahl: ${shown}`)] };
}

// ---------------------------------------------------------------------------
// zahl-stellenwerttafel-ablesen

function tafelAblesen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // Plättchentafel: Anzahl der Plättchen je Spalte; ein Plättchen verschieben, wegnehmen oder dazulegen
    const digits = randInt(rng, 5, 7);
    const n = makeNumber(rng, digits, 0.25);
    const ds = digitsOf(n);
    const lead = randInt(rng, 1, 3);
    const columns = columnsFor(digits + lead);
    const places = ds.map((_, i) => digits - 1 - i);
    // nur Aktionen wählen, die bei dieser Zahl möglich sind
    const canAdd = places.filter((q) => digitAt(n, q) < 9);
    const canTake = places.filter((q) => digitAt(n, q) > 0 && !(q === digits - 1 && digitAt(n, q) === 1));
    const actions = [
      ...(canAdd.length ? ["dazu" as const] : []),
      ...(canTake.length ? ["weg" as const] : []),
      ...(canTake.some((from) => canAdd.some((to) => to !== from)) ? ["schieben" as const] : []),
    ];
    const action = pick(rng, actions);
    let result = n;
    let what = "";
    let wrong = n;
    let change = "";
    let arithmeticText = "";
    let arithmetic = "";
    let colHint = "";
    let retryHint = "";
    const extra: Mistake[] = [];
    const colWhy = (p: number, q: number) => `Du hast das Plättchen in der Spalte der ${PLACE_NAME[q]} verändert. Gemeint ist die Spalte der ${PLACE_NAME[p]}.`;
    const colD = (p: number): Detail => ({ tag: "falsche Spalte", rule: "Ein Plättchen ändert die Zahl um den Wert seiner Spalte.",
      next: `Such in der Tafel genau die Spalte der ${PLACE_NAME[p]}.`, row: 0, short: `Gemeint ist die Spalte der ${PLACE_NAME[p]}.` });
    if (action === "dazu") {
      const p = pick(rng, canAdd);
      result = n + 10 ** p;
      wrong = n - 10 ** p;
      what = `Lege bei den ${dative(PLACE_NAME[p])} ein Plättchen dazu.`;
      colHint = `In der Tafel steht die alte Zahl. Welchen Wert hat 1 Plättchen bei den ${dative(PLACE_NAME[p])}?`;
      retryHint = `Ein Plättchen bei den ${dative(PLACE_NAME[p])} ist ${fmt(10 ** p)} wert. Du legst eines dazu: Wird die Zahl um ${fmt(10 ** p)} größer oder kleiner?`;
      change = `Bei den ${dative(PLACE_NAME[p])} liegt ein Plättchen mehr: Die Zahl wird um ${fmt(10 ** p)} größer.`;
      arithmeticText = `Ich addiere den Wert der ${PLACE_NAME[p]}spalte, weil dort ein Plättchen dazukommt.`;
      arithmetic = `${fmt(n)} + ${fmt(10 ** p)} = ${fmt(result)}`;
      for (const q of [p + 1, p - 1]) if (q >= 0 && q < digits && digitAt(n, q) < 9) extra.push(mk(n + 10 ** q, "Falsche Spalte: Such die Spalte, die im Auftrag genannt ist.", colWhy(p, q), colD(p)));
    } else if (action === "weg") {
      const p = pick(rng, canTake);
      result = n - 10 ** p;
      wrong = n + 10 ** p;
      what = `Nimm bei den ${dative(PLACE_NAME[p])} ein Plättchen weg.`;
      colHint = `In der Tafel steht die alte Zahl. Welchen Wert hat 1 Plättchen bei den ${dative(PLACE_NAME[p])}?`;
      retryHint = `Ein Plättchen bei den ${dative(PLACE_NAME[p])} ist ${fmt(10 ** p)} wert. Du nimmst eines weg: Wird die Zahl um ${fmt(10 ** p)} größer oder kleiner?`;
      change = `Bei den ${dative(PLACE_NAME[p])} liegt ein Plättchen weniger: Die Zahl wird um ${fmt(10 ** p)} kleiner.`;
      arithmeticText = `Ich ziehe den Wert der ${PLACE_NAME[p]}spalte ab, weil dort ein Plättchen weggenommen wird.`;
      arithmetic = `${fmt(n)} − ${fmt(10 ** p)} = ${fmt(result)}`;
      for (const q of [p + 1, p - 1]) if (q >= 0 && q < digits && digitAt(n, q) > 0) extra.push(mk(n - 10 ** q, "Falsche Spalte: Such die Spalte, die im Auftrag genannt ist.", colWhy(p, q), colD(p)));
    } else {
      const from = pick(rng, canTake.filter((q) => canAdd.some((to) => to !== q)));
      const to = pick(rng, canAdd.filter((q) => q !== from));
      result = n - 10 ** from + 10 ** to;
      wrong = n + 10 ** from - 10 ** to;
      what = `Schiebe ein Plättchen von den ${dative(PLACE_NAME[from])} zu den ${dative(PLACE_NAME[to])}.`;
      colHint = `In der Tafel steht die alte Zahl. Welchen Wert hat 1 Plättchen bei den ${dative(PLACE_NAME[from])}, welchen bei den ${dative(PLACE_NAME[to])}?`;
      change = `Bei den ${dative(PLACE_NAME[from])} liegt ein Plättchen weniger (− ${fmt(10 ** from)}), bei den ${dative(PLACE_NAME[to])} eins mehr (+ ${fmt(10 ** to)}).`;
      arithmeticText = `Ich ziehe den Wert der ${PLACE_NAME[from]}spalte ab und addiere den Wert der ${PLACE_NAME[to]}spalte.`;
      arithmetic = `${fmt(n)} − ${fmt(10 ** from)} + ${fmt(10 ** to)} = ${fmt(result)}`;
      retryHint = `Ein Plättchen bei den ${dative(PLACE_NAME[from])} ist ${fmt(10 ** from)} wert, bei den ${dative(PLACE_NAME[to])} ${fmt(10 ** to)}. Ziehe zuerst ${fmt(10 ** from)} von ${fmt(n)} ab.`;
      extra.push(mk(n - 10 ** from, "Das Plättchen muss auch in der neuen Spalte ankommen.",
        `Du hast das Plättchen bei den ${dative(PLACE_NAME[from])} weggenommen, aber bei den ${dative(PLACE_NAME[to])} nicht dazugelegt.`,
        { tag: "nur weggenommen", rule: "Beim Schieben ändern sich immer zwei Spalten.", next: `Lege das Plättchen bei den ${dative(PLACE_NAME[to])} dazu.`, row: 0,
          short: `Bei den ${dative(PLACE_NAME[to])} kommt eins dazu.` }));
      extra.push(mk(n + 10 ** to, "Das Plättchen fehlt dann in der alten Spalte.",
        `Du hast bei den ${dative(PLACE_NAME[to])} ein Plättchen dazugelegt, aber bei den ${dative(PLACE_NAME[from])} keins weggenommen.`,
        { tag: "nur dazugelegt", rule: "Beim Schieben ändern sich immer zwei Spalten.", next: `Nimm das Plättchen bei den ${dative(PLACE_NAME[from])} weg.`, row: 0,
          short: `Bei den ${dative(PLACE_NAME[from])} fällt eins weg.` }));
    }
    const cols = digits + lead;
    return {
      intro: [text("In jedem Feld steht, wie viele Plättchen dort liegen. Leere Felder vorn: keine Plättchen."), { t: "placevalue", columns, rows: [[...Array(lead).fill(null), ...ds.map(String)]] }],
      steps: [
        {
          ...stepW("Welche Zahl liegt in der Tafel?", [text("Zahl: ", numW(n, copyMistakes(n, true, { zero: ds.includes(0) ? 2 : 1, read: 1 })))], `Die Tafel hat vorn ${lead === 1 ? "1 leeres Feld" : `${lead} leere Felder`}. Welche Spalte hat die erste Ziffer?`, fmt(n), [
            L("Leere Felder vorn", `Sie gehören nicht zur Zahl. Die erste Ziffer steht in der Spalte ${columns[lead]}.`),
            L("Spalten lesen", "Lies von dort Spalte für Spalte nach rechts bis zur Spalte E.", ds.join(" – ")),
            ...(ds.includes(0) ? [L("Nullen mitschreiben", "Auch eine 0 in der Tafel schreibst du mit – sie hält die Stelle frei.")] : []),
          ]),
          hintRetry: `Die erste Ziffer steht in der Spalte ${columns[lead]}. Lies von dort die Plättchenzahlen bis zur Spalte E.`,
        },
        {
          ...stepW(what, [text("Neue Zahl: ", numW(result, [
          mk(wrong, "Genau andersherum: Überlege, in welcher Spalte ein Plättchen dazukommt und wo eines fehlt.",
            "Du hast es genau umgekehrt gerechnet.",
            { tag: "andersherum", rule: "Ein Plättchen mehr macht die Zahl größer, ein Plättchen weniger macht sie kleiner.",
              next: "Lies den Auftrag noch einmal: Wo kommt etwas dazu, wo fällt etwas weg?", row: 0, short: "Andersherum: dazu heißt größer, weg heißt kleiner." }),
          mk(n, "Das ist noch die alte Zahl.", "Du hast die Zahl aus der Tafel abgeschrieben, aber die Änderung noch nicht gemacht.",
            { tag: "nichts geändert", rule: action === "schieben" ? "Beim Schieben wird ein Plättchen aus einer Spalte genommen und in eine andere gelegt." : "Ein Plättchen ändert die Zahl um den Wert seiner Spalte.", next: action === "schieben" ? "Ziehe den Wert der alten Spalte ab und addiere den Wert der neuen Spalte." : "Verändere die Ziffer in der genannten Spalte um 1 und schreibe die neue Zahl auf.",
              row: 1, short: "Die Änderung fehlt noch." }),
            ...extra,
          ]))],
          colHint, `${fmt(n)} → ${fmt(result)}`, [
            L("Was ändert sich?", change),
            L("Rechnen", arithmeticText, arithmetic),
            L("Vorher – nachher", "In der Tafel: oben vorher, unten nachher.", null, { t: "placevalue", columns, rows: [pvRow(n, cols), pvRow(result, cols)] }),
          ],
          ),
          hintRetry: retryHint,
        },
      ],
    };
  }
  const digits = level === 1 ? randInt(rng, 4, 6) : randInt(rng, 6, 8);
  let n = makeNumber(rng, digits, level === 1 ? 0 : 0.4);
  if (level === 2 && !String(n).includes("0")) n = Number(String(n).slice(0, -2) + "0" + String(n).slice(-1));
  const ds = digitsOf(n);
  // leere Spalten vorn (1–3): bedeuten nichts – leere Felder innerhalb der Zahl bedeuten 0
  const extra = randInt(rng, 1, 3);
  const columns = columnsFor(digits + extra);
  const cells = [...Array(extra).fill(null), ...ds.map((d) => (d === 0 ? null : String(d)))];
  const zeroCols = columns.slice(extra).filter((_, i) => ds[i] === 0);
  return {
    steps: [{
      ...stepW(
        level === 1 ? "Schreibe die Zahl aus der Stellenwerttafel mit Ziffern." : "Schreibe die Zahl aus der Stellenwerttafel mit Ziffern. Leere Felder innerhalb der Zahl bedeuten 0.",
        [{ t: "placevalue", columns, rows: [cells] }, text("Die Zahl heißt ", numW(n, copyMistakes(n, false, { zero: 1, read: 1 })))],
        level === 1
          ? `Vorn ${extra === 1 ? "ist 1 Feld" : `sind ${extra} Felder`} leer. Welche Spalte hat die erste Ziffer?`
          : `Die Tafel zeigt ${ds.map((d) => (d === 0 ? "·" : String(d))).join(" ")}. ${zeroCols.length === 1 ? `Welche Ziffer gehört in das leere Feld bei ${zeroCols[0]}?` : `Welche Ziffern gehören in die leeren Felder bei ${zeroCols.slice(0, -1).join(", ")} und ${zeroCols[zeroCols.length - 1]}?`}`,
        `Die erste Ziffer steht in der Spalte ${columns[extra]}: ${fmt(n)} – ${numberWord(n)}`,
        [
          L("Erste Ziffer finden", `Die leeren Felder vorn gehören nicht zur Zahl. Die erste Ziffer steht in der Spalte **${columns[extra]}** – die Zahl hat also ${digits} Stellen.`),
          L("Spalten lesen", zeroCols.length
            ? `Lies Spalte für Spalte nach rechts bis E. Leere Felder rechts von der ersten Ziffer (${zeroCols.join(", ")}) bedeuten 0.`
            : "Lies Spalte für Spalte nach rechts bis E.", ds.join(" – ")),
          L("Zahl schreiben", `Gesprochen: ${numberWord(n)}.`, null, { t: "placevalue", columns, rows: [pvRow(n, digits + extra)] }),
        ],
      ),
      hintRetry: level === 1
        ? `Die erste Ziffer ${ds[0]} steht in der Spalte ${columns[extra]}. Welche Ziffer steht in der Spalte daneben?`
        : `Die erste Ziffer ${ds[0]} steht in der Spalte ${columns[extra]}. Das leere Feld bei ${zeroCols[0]} bedeutet 0.`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zahl-zahlwort-zu-zahl

function zahlwortZuZahl(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 2, 999);
    const b = randInt(rng, 2, 99);
    const million = rng() < 0.5;
    const lines: [string, number][] = shuffle(rng, [
      [`${a} Tausend`, a * 1000],
      million ? [`${b} Millionen`, b * 1_000_000] : [`${b} Tausend`, b * 1000],
    ] as [string, number][]);
    const lineMistakes = (label: string, value: number, row: number): Mistake[] => {
      const mio = label.endsWith("Millionen");
      const lead = label.split(" ")[0];
      const rule = mio
        ? `Hinter „${lead} Millionen“ kommen noch sechs Stellen: drei für die Tausender und drei für die Einer.`
        : `Hinter „${lead} Tausend“ kommen noch drei Stellen für die Einer.`;
      const d: Detail = { rule: "„Tausend“: drei Nullen dahinter. „Millionen“: sechs Nullen dahinter.", next: `Zähle die Nullen hinter der ${lead} noch einmal.`, row };
      const tz = (v: number) => String(v).length - String(v).replace(/0+$/, "").length - (String(lead).length - String(lead).replace(/0+$/, "").length);
      const own = (v: number) => `Bei dir ${tz(v) === 1 ? "steht" : "stehen"} ${pl(tz(v), "Null", "Nullen")} hinter der ${lead}, gebraucht werden ${mio ? 6 : 3}.`;
      const few = mk(value / 10, `Zu wenige Nullen – zähle die Stellen hinter der ${lead}.`, rule, { ...d, tag: "zu wenige Nullen", short: own(value / 10) });
      const many = mk(value * 10, `Zu viele Nullen – zähle die Stellen hinter der ${lead}.`, rule, { ...d, tag: "zu viele Nullen", short: own(value * 10) });
      return [
        few,
        many,
        { ...few, value: value / 100, short: own(value / 100) },
        { ...many, value: value * 100, short: own(value * 100) },
        mio
          ? mk(value / 1000, "Das sind Tausend, nicht Millionen.", `Du hast nur drei Nullen angehängt – das wären ${lead} Tausend.`,
            { ...d, tag: "Tausend statt Millionen", rule: "1 Million sind 1000 Tausender.", next: `Hinter die ${lead} gehören sechs Stellen: drei für die Tausender, drei für die Einer.`, short: "Das wären Tausend, nicht Millionen." })
          : mk(value * 1000, "Das sind Millionen, nicht Tausend.", `Du hast sechs Nullen angehängt – das wären ${lead} Millionen.`,
            { ...d, tag: "Millionen statt Tausend", rule: "„Tausend“: drei Nullen dahinter.", next: `Bei „Tausend“ folgen hinter der ${lead} nur die drei Stellen für die Einer.`, short: "Das wären Millionen, nicht Tausend." }),
      ];
    };
    return {
      steps: [stepW(
        "Schreibe als Zahl mit Ziffern.",
        lines.map(([label, value], i) => text(`${label} = `, numW(value, lineMistakes(label, value, 1 + i)))),
        `In der ersten Zeile steht ${lines[0][0]}. Wie viele Nullen kommen hinter die ${lines[0][0].split(" ")[0]}?`,
        lines.map(([label, value]) => `${label} = ${fmt(value)}`).join(" · "),
        [
          L("Nullen zählen", "„Tausend“ bedeutet: drei Nullen hinter die Zahl. „Millionen“: sechs Nullen dahinter.", ["Tausend → 000", "Millionen → 000 000"]),
          ...lines.map(([label, value]) => L(label, `${label.split(" ")[0]} und dahinter ${label.endsWith("Millionen") ? "sechs" : "drei"} Nullen.`, `${label} = ${fmt(value)}`)),
          L("Kontrolle", "Gliedere in Dreiergruppen von rechts – bei Tausend steht die Zahl in der Tausendergruppe, bei Millionen in der Millionengruppe."),
        ],
      )],
    };
  }
  if (level === 2) {
    const mio = rng() < 0.6;
    const a = mio ? randInt(rng, 1, 99) : randInt(rng, 2, 999);
    const b = pick(rng, [randInt(rng, 1, 9), randInt(rng, 10, 99), randInt(rng, 100, 999)]);
    const n = mio ? a * 1_000_000 + b * 1000 : a * 1000 + b;
    const label = mio ? `${a} ${a === 1 ? "Million" : "Millionen"} ${b} Tausend` : `${a} Tausend ${b}`;
    const glued = Number(`${a}${b}${mio ? "000" : ""}`);
    const { intro, context } = contextIntro(rng, n, label);
    const tail = mio ? "000" : "";
    const stage = mio ? "Millionen" : "Tausend";
    const fill = mio ? "Nach „Millionen“ kommen noch sechs Stellen – fülle die Tausendergruppe mit Nullen auf." : "Nach „Tausend“ kommen noch drei Stellen – fülle mit Nullen auf.";
    const places = mio ? "sechs" : "drei";
    const pad = (zeros: number) => Number(`${a}${"0".repeat(zeros)}${b}${tail}`);
    const groupsText = mio ? "Millionen | Tausend | Einer" : "Tausend | Einer";
    const d: Detail = { rule: GROUP_RULE, next: `Schreibe die Zahl in Dreiergruppen: ${groupsText}.`, row: 1 };
    const padded = String(b).padStart(3, "0");
    const variant = (value: number): Mistake | null => {
      if (value === n) return null;
      if (value === glued) return mk(value, fill, `Du hast ${a} und ${b} einfach aneinandergehängt.`, { ...d, tag: "aneinandergehängt", short: `Die ${b} wird mit drei Ziffern geschrieben: ${padded}.` });
      return String(value).length < String(n).length
        ? mk(value, `Zu wenige Stellen: Nach „${stage}“ kommen genau ${places} Stellen.`, `Deine Zahl hat hinter „${stage}“ zu wenige Stellen.`,
          { ...d, tag: "zu wenige Stellen", short: `Nach „${stage}“ kommen genau ${places} Stellen.` })
        : mk(value, `Zu viele Nullen: Nach „${stage}“ kommen genau ${places} Stellen.`, `Deine Zahl hat hinter „${stage}“ zu viele Stellen.`,
          { ...d, tag: "zu viele Stellen", short: `Nach „${stage}“ kommen genau ${places} Stellen.` });
    };
    const mistakes: (Mistake | null)[] = [
      variant(glued),
      variant(pad(1)),
      variant(pad(2)),
      variant(pad(3)),
      mk(mio ? Number(`${a}000000${b}000`) : Number(`${a}000${b}`), "Nicht hintereinanderschreiben: Die Nullen sind Plätze für die nächsten Ziffern.", CONCAT_WHY_SHORT,
        { tag: "wie gesprochen", rule: CONCAT_RULE, next: "Schreib die Ziffern der nächsten Stufe in die Nullen hinein.", row: 1, short: "Die Ziffern kommen in die Nullen hinein." }),
      mio
        ? mk(a * 1_000_000 + b, `Die ${b} gehört zu den Tausendern, nicht zu den Einern.`, `„${b} Tausend“ heißt: Die ${b} steht in der Tausendergruppe, nicht ganz hinten bei den Einern.`,
          { ...d, tag: "falsche Gruppe", next: `Schreib die ${b} in die Tausendergruppe.`, short: `Die ${b} gehört zu den Tausendern.` })
        : mk(a * 1000 + b * 1000, `Die ${b} nach „Tausend“ gehört zu den Einern.`, `Nur die Zahl vor dem Wort „Tausend“ sind Tausender. Die ${b} danach gehört in die Einergruppe.`,
          { ...d, tag: "falsche Gruppe", rule: "Nur die Zahl vor „Tausend“ sind Tausender.", next: `Schreib die ${b} in die Einergruppe.`, short: `Die ${b} gehört zu den Einern.` }),
    ];
    return {
      context, intro,
      steps: [{
        ...stepW(
          "Schreibe die Zahl mit Ziffern.",
          [text(`${label} = `, numW(n, mistakes))],
          mio
            ? `Die Zahl hat die Gruppen Millionen, Tausend und Einer. In welche Gruppe gehört die ${b}?`
            : `Die Zahl hat die Gruppen Tausend und Einer. In welche Gruppe gehört die ${b}?`,
          `${label} = ${fmt(n)}`,
          [
            L("Dreiergruppen", mio ? "Die Zahl hat drei Dreiergruppen." : "Die Zahl hat zwei Dreiergruppen.", groupsText),
            L("Gruppen füllen", "Jede Gruppe außer der ersten hat drei Ziffern – vorn mit Nullen aufgefüllt.",
              mio ? [`Millionen: ${a}`, `Tausend: ${String(b).padStart(3, "0")}`, "Einer: 000 (nichts genannt)"] : [`Tausend: ${a}`, `Einer: ${String(b).padStart(3, "0")}`]),
            L("Zusammensetzen", "Die Gruppen stehen direkt hintereinander.", fmt(n), placeTable([n])),
          ],
        ),
        hintRetry: mio
          ? `Die ${a} steht in der Millionengruppe. Welche drei Ziffern bekommt die Tausendergruppe für die ${b}?`
          : `Die ${a} steht in der Tausendergruppe. Welche drei Ziffern bekommt die Einergruppe für die ${b}?`,
      }],
    };
  }
  const n = richNumber(rng, randInt(rng, 8, 10), 0.45);
  const word = numberWord(n);
  const { intro, context } = contextIntro(rng, n, word);
  const allWrong = wrongNumbers(rng, n).map((item) => ({ kind: item.kind, value: item.value, ...wrongHint(item.kind, 1) }));
  const wrong = allWrong.filter((item) => item.kind !== "place" && item.kind !== "swapped").map(({ kind: _kind, ...m }) => m);
  const wrongFill = allWrong.filter((item) => item.kind === "place" || item.kind === "swapped").map(({ kind: _kind, ...m }) => m);
  const groups = groupsOf(n);
  const withGroup = (i: number, g: number) => Number(groups.map((x, j) => (j === i ? String(g) : String(x)).padStart(j === 0 ? 0 : 3, "0")).join(""));
  const inv = groups.findIndex((g) => g % 100 > 20 && g % 10 !== 0 && Math.floor((g % 100) / 10) !== g % 10);
  const invG = inv >= 0 ? groups[inv] - (groups[inv] % 100) + (groups[inv] % 10) * 10 + Math.floor((groups[inv] % 100) / 10) : -1;
  const short = groups.findIndex((g, i) => i > 0 && g > 0 && g < 100);
  const stageNames = ["Einer", "Tausend", "Millionen", "Milliarden"];
  return {
    context, intro,
    steps: [{
      ...stepW(
      "Schreibe die Zahl mit Ziffern.",
      [text("Zahl: ", numW(n, fill(n, [
        ...wrong,
        inv >= 0 && mk(withGroup(inv, invG), "Zahlendreher: Einer und Zehner sind vertauscht.",
          `Wir sprechen erst die Einer und dann die Zehner („${below100word(groups[inv] % 100)}“), schreiben aber erst die Zehner.`,
          { tag: "Zahlendreher", rule: "Gesprochen: erst Einer, dann Zehner – geschrieben: erst Zehner, dann Einer.", next: "Prüfe jede Dreiergruppe: Welche Ziffer steht bei den Zehnern?",
            row: 1, short: `„${below100word(groups[inv] % 100)}“ schreibt man ${groups[inv] % 100}.` }),
        short >= 0 && mk(withGroup(short, groups[short] * 10 ** (3 - String(groups[short]).length)), "Die Nullen kommen vorn in die Gruppe, nicht hinten.",
          "Eine Gruppe mit weniger als drei Ziffern füllst du vorn mit Nullen auf, damit die Ziffern bei den Einern, Zehnern, Hundertern dieser Stufe stehen.",
          { tag: "Nullen hinten", rule: GROUP_RULE, next: GROUP_NEXT, row: 1, short: `${groups[short]} → ${String(groups[short]).padStart(3, "0")}` }),
        mk(spokenConcat(n), "Nicht hintereinanderschreiben: Die Nullen sind Plätze für die nächsten Ziffern.", CONCAT_WHY_SHORT,
          { tag: "wie gesprochen", rule: CONCAT_RULE, next: "Schreib die Ziffern jeder Stufe in ihre Dreiergruppe – nicht hinten anhängen.", row: 1, short: "Die Ziffern kommen in die Nullen hinein." }),
        mk(Number(groups.map(String).join("")), "Jede Dreiergruppe braucht drei Ziffern – fülle vorne mit Nullen auf.", "Du hast die Zahlen der Stufen ohne Nullen aneinandergehängt.",
          { tag: "Nullen vergessen", rule: GROUP_RULE, next: GROUP_NEXT, row: 1, short: "Vorn in den Gruppen fehlen Nullen." }),
        String(n).includes("0") && mk(Number(String(n).replace("0", "")), wrongHint("zero-missing", 1).message, wrongHint("zero-missing", 1).why, wrongHint("zero-missing", 1)),
        mk(Number(String(n).slice(0, 1) + "0" + String(n).slice(1)), wrongHint("zero-extra", 1).message, wrongHint("zero-extra", 1).why, wrongHint("zero-extra", 1)),
      ].filter((item): item is Mistake => !!item), wrongFill)))],
      `Die Zahl hat ${numberWord(String(n).length)} Stellen. Zerlege das Zahlwort in Dreiergruppen: Welche Stufe gehört zur ersten Gruppe?`,
      `${word} = ${fmt(n)}`,
      [
        L("In Stufen zerlegen", "Zerlege das Zahlwort in seine Stufen.", groups.map((g, i) => `${stageNames[groups.length - 1 - i]}: ${g}`)),
        L("Mit Nullen auffüllen", "Jede Gruppe außer der ersten bekommt genau drei Ziffern – fehlende Stellen vorn werden 0.", groups.map((g, i) => (i === 0 ? String(g) : String(g).padStart(3, "0"))).join(" | ")),
        L("Zusammensetzen", "Die Gruppen stehen direkt hintereinander.", fmt(n), placeTable([n])),
      ],
      ),
      hintRetry: `Die erste Gruppe gehört zu den ${stageNames[groups.length - 1]}, sie lautet ${groups[0]}. Welche drei Ziffern bekommen die ${stageNames[groups.length - 2]}?`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zahl-zahl-zu-zahlwort

const STAGE = ["", "Tausend", "Millionen", "Milliarden"];

/** Päckchen fälschlich von links gebildet: 1234567 → 123 | 456 | 7 */
function leftGroups(n: number): number[] {
  const s = String(n);
  const out: number[] = [];
  for (let i = 0; i < s.length; i += 3) out.push(Number(s.slice(i, i + 3)));
  return out;
}

const LEFT_WHY = "Du hast von links angefangen, deshalb ist alles verrutscht. Was links übrig bleibt, ist das erste Päckchen – es darf kürzer sein.";
const LEFT_D = (row: number): Detail => ({ tag: "von links gezählt", rule: "Päckchen bildet man von rechts: immer drei Ziffern, das erste links darf kürzer sein.",
  next: "Zähle von der letzten Ziffer aus drei ab, dann wieder drei.", row, short: "Von rechts abzählen, nicht von links." });
const PACK_D: Detail = { rule: "Außer dem ersten Päckchen links hat jedes Päckchen genau drei Ziffern.", next: "Zähle von rechts noch einmal genau drei Ziffern für jedes Päckchen ab.", row: 1 };

function zahlZuZahlwort(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Dreierpäckchen setzen: ohne Nullen am Anfang einer Gruppe, damit kein „030“ nötig ist
    let n = 0;
    for (let attempt = 0; attempt < 50; attempt++) {
      n = makeNumber(rng, randInt(rng, 5, 9), 0.2);
      if (groupsOf(n).slice(1).every((g) => g >= 100)) break;
    }
    const groups = groupsOf(n);
    const raw = String(n);
    const fromLeft = raw.slice(0, 3);
    const lefts = leftGroups(n);
    const len0 = String(groups[0]).length;
    const parts: Inline[] = [`${raw} → `];
    groups.forEach((g, i) => {
      parts.push(numW(g, [
        i === 0 && groups[0] !== Number(fromLeft) && mk(Number(fromLeft), "Die Päckchen werden von rechts gebildet – das erste Päckchen links kann kürzer sein.", LEFT_WHY, LEFT_D(1)),
        i > 0 && lefts[i] !== undefined && mk(lefts[i], "Die Päckchen werden von rechts gebildet.", LEFT_WHY, LEFT_D(1)),
        i === 0 && mk(Number(raw.slice(0, len0 + 1)), len0 < 3 ? "Das erste Päckchen ist zu lang." : "Ein Päckchen hat höchstens drei Ziffern.",
          "Das erste Päckchen links bekommt nur, was übrig bleibt – das können auch nur eine oder zwei Ziffern sein.",
          { ...PACK_D, tag: "zu lang", short: "Das erste Päckchen bekommt nur den Rest." }),
        i > 0 && mk(Number(raw.slice(raw.length - 3 * (groups.length - i) - 1, raw.length - 3 * (groups.length - i - 1))), "Ein Päckchen hat genau drei Ziffern, nicht vier.",
          "Dein Päckchen hat eine Ziffer zu viel.", { ...PACK_D, tag: "vier Ziffern", short: "Ein Päckchen hat genau drei Ziffern." }),
        i === 0 && len0 > 1 && mk(Number(raw.slice(0, len0 - 1)), "Im ersten Päckchen fehlt eine Ziffer.",
          "Jede Ziffer der Zahl gehört in ein Päckchen. Alle Ziffern, die links übrig bleiben, bilden zusammen das erste Päckchen.",
          { ...PACK_D, tag: "Ziffer fehlt", short: "Alle übrigen Ziffern gehören ins erste Päckchen." }),
        i > 0 && mk(Number(String(g).slice(0, 2)), "Ein Päckchen hat genau drei Ziffern.",
          "Dein Päckchen hat nur zwei Ziffern.", { ...PACK_D, tag: "zu kurz", short: "Ein Päckchen hat genau drei Ziffern." }),
        i > 0 && mk(Number(String(g).slice(-2)), "Ein Päckchen hat genau drei Ziffern.",
          "Dein Päckchen hat nur zwei Ziffern.", { ...PACK_D, tag: "zu kurz", short: "Ein Päckchen hat genau drei Ziffern." }),
        g % 10 === 0 && mk(Number(String(g).replace(/0+$/, "")), "Die Nullen am Ende gehören zum Päckchen.",
          "Auch Nullen sind Ziffern und gehören in ihr Päckchen. Lässt du sie weg, stimmt die Zahl nicht mehr.",
          { ...PACK_D, tag: "Nullen weggelassen", rule: "Auch Nullen sind Ziffern – sie gehören ins Päckchen.", short: "Die Nullen gehören ins Päckchen." }),
      ]));
      if (i < groups.length - 1) parts.push("  ");
    });
    const { context } = numberContext(rng, n);
    return {
      context,
      steps: [{
        ...stepW(
          "Gliedere die Zahl von rechts in Dreierpäckchen.",
          [text(...parts)],
          `${raw} hat wie viele Ziffern? Welche drei Ziffern bilden das letzte Päckchen?`,
          `${raw} = ${fmt(n)}: ${groups.join(" | ")}`,
          [
            L("Rechts beginnen", "Du beginnst bei der letzten Ziffer und fasst immer drei Ziffern zu einem Päckchen zusammen."),
            L("Abzählen", "Von rechts drei, dann wieder drei … Was links übrig bleibt, ist das erste Päckchen.",
              [...[...groups].reverse().slice(0, -1).map((g) => String(g).padStart(3, "0")), `übrig: ${groups[0]}`]),
            L("Mit Lücken", "So schreibt man die Zahl auch mit Lücken.", `${raw} = ${fmt(n)}`),
          ],
        ),
        hintRetry: `Die letzten drei Ziffern von ${raw} sind ${raw.slice(-3)}. Welche drei Ziffern stehen direkt davor?`,
      }],
    };
  }
  const digits = level === 2 ? randInt(rng, 7, 8) : 10;
  const n = richNumber(rng, digits, level === 2 ? 0.35 : 0.5);
  const { intro, context } = contextIntro(rng, n, fmt(n));
  if (level === 3 && rng() < 0.5) {
    const wrongs = wrongNumbers(rng, n);
    const byWord = new Map<string, Hint>();
    for (const item of wrongs) {
      const w = numberWord(item.value);
      if (!byWord.has(w)) byWord.set(w, wordHint(item.kind, n));
    }
    return {
      context, intro,
      steps: [{
        ...stepW("Welches Zahlwort ist richtig?", [withChoice(choice(rng, numberWord(n), wrongs.map((item) => numberWord(item.value))), (option) => byWord.get(option))],
          `Welche Gruppe steht in ${fmt(n)} direkt vor den Einern?`, `${fmt(n)} = ${numberWord(n)}`,
          wordLines(n)),
        hintRetry: `Die letzten drei Ziffern von ${fmt(n)} sind ${String(n).slice(-3)}. Sie heißen Einer, davor kommt die Tausendergruppe.`,
      }],
    };
  }
  const groups = groupsOf(n);
  const lefts = leftGroups(n);
  const parts: Inline[] = [];
  groups.forEach((g, i) => {
    const stage = STAGE[groups.length - 1 - i];
    const stageName = stage || "Einer";
    parts.push(numW(g, [
      lefts[i] !== undefined && mk(lefts[i], "Die Dreiergruppen werden von rechts gebildet.", LEFT_WHY, LEFT_D(0)),
      i > 0 && groups[i - 1] > 0 && mk(groups[i - 1], "Das ist die Gruppe davor – eine Stufe verrutscht.",
        "Die Gruppe, die du eingetragen hast, gehört zur Stufe links daneben.",
        { tag: "Stufe verrutscht", rule: `Die Gruppen heißen von rechts: ${STAGE_WORDS}.`, next: `Zähle die Gruppen von rechts und trage bei „${stageName}“ genau die passende Gruppe ein.`,
          row: 1, short: `Bei „${stageName}“ steht ${i === 0 || String(g).length === 3 ? `die ${g}` : `${String(g).padStart(3, "0")}, gelesen ${g}`}.` }),
      i < groups.length - 1 && groups[i + 1] > 0 && mk(groups[i + 1], "Das ist die Gruppe danach – eine Stufe verrutscht.",
        "Die Gruppe, die du eingetragen hast, gehört zur Stufe rechts daneben.",
        { tag: "Stufe verrutscht", rule: `Die Gruppen heißen von rechts: ${STAGE_WORDS}.`, next: `Zähle die Gruppen von rechts und trage bei „${stageName}“ genau die passende Gruppe ein.`,
          row: 1, short: `Bei „${stageName}“ steht ${i === 0 || String(g).length === 3 ? `die ${g}` : `${String(g).padStart(3, "0")}, gelesen ${g}`}.` }),
      g > 0 && g < 100 && i > 0 && mk(Number(String(g).padStart(3, "0").replace(/^0+/, "") + "0".repeat(3 - String(g).length)), "Die Nullen stehen vorn in der Gruppe.",
        `Die Dreiergruppe beginnt mit ${3 - String(g).length === 1 ? "einer Null" : "zwei Nullen"}. Du hast sie ans Ende gesetzt.`,
        { tag: "Nullen hinten", rule: "Nullen vorn in einer Gruppe fallen beim Lesen weg – sie gehören nicht ans Ende.", next: "Lies die Gruppe mit ihren drei Ziffern und lass nur die Nullen vorn weg.",
          row: 0, short: `${String(g).padStart(3, "0")} liest man als ${g}.` }),
    ]));
    if (stage) parts.push(` ${stage}  `);
  });
  return {
    context, intro,
    steps: [{
      ...stepW(
        "Lies die Zahl in Dreierpäckchen: Trage ein, wie viele es von jeder Stufe sind.",
        [text(...parts)],
        `Welche Gruppe steht in ${fmt(n)} direkt vor den Einern?`,
        `${fmt(n)} = ${groups.map((g, i) => `${g} ${STAGE[groups.length - 1 - i]}`.trim()).join(" ")} – ${numberWord(n)}`,
        wordLines(n),
      ),
      hintRetry: `Die Einergruppe sind die letzten drei Ziffern ${String(n).slice(-3)}. Davor steht die Tausendergruppe.`,
    }],
  };
}

/** Lösungsweg: Zahl in Dreiergruppen lesen */
function wordLines(n: number): WorkedLine[] {
  const groups = groupsOf(n);
  const names = ["Einer", "Tausend", "Millionen", "Milliarden"];
  return [
    L("Dreiergruppen", "Teile die Zahl von rechts in Dreiergruppen.", groups.map((g, i) => (i === 0 ? String(g) : String(g).padStart(3, "0"))).join(" | ")),
    L("Stufen benennen", "Von rechts heißen die Gruppen Einer, Tausend, Millionen, Milliarden.", groups.map((g, i) => `${g} ${names[groups.length - 1 - i]}`)),
    L("Zahlwort", "Eine Gruppe aus lauter Nullen wird beim Lesen weggelassen.", numberWord(n)),
  ];
}

/** Hinweis zu einem falschen Zahlwort (aus wrongNumbers) */
function wordHint(kind: WrongKind, n: number): Hint {
  const d = { rule: "Von rechts in Dreiergruppen teilen und jede Gruppe mit ihrem Stufennamen lesen: Milliarden, Millionen, Tausend, Einer.", next: "Teile die Zahl in Dreiergruppen und vergleiche Gruppe für Gruppe mit dem Zahlwort." };
  switch (kind) {
    case "zero-missing":
    case "glued":
      return { message: "Dieses Zahlwort gehört zu einer Zahl mit weniger Stellen.", why: "Bei diesem Zahlwort fehlt eine Stelle – oft, weil eine Null am Anfang einer Dreiergruppe übersehen wurde.",
        ...d, tag: "Stelle fehlt", row: 0, short: "Dieses Zahlwort hat eine Stelle zu wenig." };
    case "zero-extra":
      return { message: "Dieses Zahlwort gehört zu einer Zahl mit mehr Stellen.", why: "Bei diesem Zahlwort ist eine Stelle zu viel – eine zusätzliche Null hat die Gruppen verschoben.",
        ...d, tag: "Stelle zu viel", row: 0, short: "Dieses Zahlwort hat eine Stelle zu viel." };
    case "swapped":
      return { message: "Hier sind zwei Ziffern vertauscht.", why: "Die Stufen passen, aber zwei Ziffern stehen an der falschen Stelle.",
        ...d, tag: "Ziffern vertauscht", row: 1, short: "Zwei Ziffern sind vertauscht." };
    default:
      return { message: "Eine Gruppe stimmt nicht.", why: `Die Stufen passen, aber in einer Dreiergruppe ist eine Ziffer anders als in ${fmt(n)}.`,
        ...d, tag: "Gruppe falsch", row: 1, short: "In einer Gruppe stimmt eine Ziffer nicht." };
  }
}

// ---------------------------------------------------------------------------
// zahl-stellenwert-ziffer

function uniqueDigitNumber(rng: Rng, digits: number): { n: number; place: number; digit: number } {
  for (let attempt = 0; attempt < 100; attempt++) {
    const n = makeNumber(rng, digits, 0.2);
    const s = String(n);
    const positions = [...s].map((_, i) => i).filter((i) => s[i] !== "0" && s.split(s[i]).length === 2);
    if (positions.length) {
      const i = pick(rng, positions);
      return { n, place: s.length - 1 - i, digit: Number(s[i]) };
    }
  }
  return { n: 123456, place: 3, digit: 3 };
}

const COUNT_PLACES = "Zähle von rechts: Die letzte Ziffer steht bei den Einern, die davor bei den Zehnern, dann Hunderter, Tausender, Zehntausender, Hunderttausender.";
const COUNT_RULE = "Stellen zählt man von rechts: Einer, Zehner, Hunderter, Tausender, …";
const VALUE_RULE = "Wert einer Ziffer = Ziffer · Stellenwert ihrer Stelle (bei den Hundertern also Ziffer · Hundert).";

/** Lösungsweg: Stelle einer Ziffer bestimmen */
function placeLines(n: number, place: number, digit: number): WorkedLine[] {
  const len = String(n).length;
  return [
    L("Von rechts zählen", COUNT_PLACES),
    L("Stelle abzählen", `${place === 0 ? `Rechts von der ${digit} steht keine Ziffer mehr` : `Rechts von der ${digit} ${place === 1 ? "steht" : "stehen"} noch ${place} ${place === 1 ? "Ziffer" : "Ziffern"}`} – die ${digit} ist die ${place + 1}. Stelle von rechts.`,
      null, { t: "placevalue", columns: columnsFor(len), rows: [String(n).split("")] }),
    L("Stelle benennen", `Die ${place + 1}. Stelle von rechts ist die **${PLACE_NAME[place]}stelle**.`),
  ];
}

function stellenwertZiffer(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { n, place, digit } = uniqueDigitNumber(rng, randInt(rng, 4, 6));
    const options = PLACE_NAME.slice(0, 6).map(dative);
    const len = String(n).length;
    const fromLeft = len - 1 - place;
    const hints = options.map((_, o) => {
      if (o === place) return null;
      const d = { rule: COUNT_RULE, next: `Zähle von rechts Stelle für Stelle, bis du bei der ${digit} bist.` };
      if (o >= len) {
        return { option: o, message: `${fmt(n)} hat gar keine ${PLACE_NAME[o]}stelle.`, why: `${fmt(n)} hat nur ${len} Stellen.`,
          ...d, tag: "Stelle gibt's nicht", row: 1, short: `${fmt(n)} hat nur ${len} Stellen.` };
      }
      if (o === fromLeft) {
        return { option: o, message: "Du hast von links gezählt – Stellen zählt man von rechts.", why: `Die Einer stehen immer ganz rechts. Bei den ${dative(PLACE_NAME[o])} steht in ${fmt(n)} eine ${digitAt(n, o)}.`,
          ...d, tag: "von links gezählt", row: 0, short: "Stellen zählt man von rechts." };
      }
      return { option: o, message: `Bei den ${dative(PLACE_NAME[o])} steht eine ${digitAt(n, o)}, nicht die ${digit}.`, why: `Bei den ${dative(PLACE_NAME[o])} steht in ${fmt(n)} die Ziffer ${digitAt(n, o)}.`,
        ...d, tag: "verzählt", row: 1, short: `Bei den ${dative(PLACE_NAME[o])} steht die ${digitAt(n, o)}.` };
    });
    return {
      steps: [{
        ...stepW(
          "An welcher Stelle steht die Ziffer?",
          [text(`In ${fmt(n)} steht die ${digit} bei den `, selW(options, place, hints), ".")],
          `In ${fmt(n)} steht die ${digit} an einer Stelle. Wie viele Ziffern stehen rechts von ihr?`,
          `${fmt(n)}: Die ${digit} steht bei den ${dative(PLACE_NAME[place])}.`,
          placeLines(n, place, digit),
        ),
        hintRetry: place === 0
          ? `Rechts von der ${digit} steht keine Ziffer. Welche Stelle ist das von rechts gezählt?`
          : `Rechts von der ${digit} ${place === 1 ? "steht" : "stehen"} ${place} ${place === 1 ? "Ziffer" : "Ziffern"}. Welche Stelle ist das von rechts gezählt?`,
      }],
    };
  }
  if (level === 2) {
    const { n, place, digit } = uniqueDigitNumber(rng, randInt(rng, 6, 8));
    const value = digit * 10 ** place;
    const len = String(n).length;
    const vd = { rule: COUNT_RULE, next: `Zähle von rechts, wie viele Stellen rechts von der ${digit} stehen.`, row: 2 };
    const tooManyZeros = (wrongValue: number): Mistake => {
      const extraZeros = String(wrongValue).length - String(value).length;
      const extraText = extraZeros === 1 ? "eine Null" : "zwei Nullen";
      return mk(wrongValue,
        place === 0 ? fmt(wrongValue) + " hat " + extraText + " zu viel: Bei den Einern kommt keine Null dahinter." : "Zu viele Nullen – zähle die Stellen rechts von der Ziffer.",
        place === 0 ? "Die " + digit + " steht bei den Einern. Rechts von ihr steht keine Ziffer; ihr Wert ist deshalb " + digit + ", nicht " + fmt(wrongValue) + "." : "Deine Zahl ist zu lang.",
        { ...vd, row: 0, tag: "Null zu viel", short: place === 0 ? "Bei den Einern kommt keine Null dazu; der Wert ist " + digit + "." : `Rechts von der ${digit} ${place === 1 ? "steht" : "stehen"} ${pl(place, "Stelle", "Stellen")}.` });
    };
    return {
      steps: [{
        ...stepW(
          "Welchen Wert hat die Ziffer in der Zahl?",
          [text(`Die ${digit} in ${fmt(n)} hat den Wert `, numW(value, fill(value, [
          mk(digit, "Gesucht ist der Wert: die Ziffer mit so vielen Nullen, wie Stellen rechts von ihr stehen.",
            "Die Ziffer allein sagt nur „wie viele“. Wie viel sie wert ist, hängt von ihrer Stelle ab.", { ...vd, row: 1, tag: "nur die Ziffer", short: `Die ${digit} steht bei den ${dative(PLACE_NAME[place])}.` }),
          place > 0 && mk(10 ** place, "Das ist der Wert der Stelle – die Ziffer steht dort mehrmals.",
            `Du hast den Wert der Stelle aufgeschrieben, an der die ${digit} steht. Die ${digit} sagt aber, wie oft dieser Stellenwert vorkommt.`,
            { ...vd, tag: "nur der Stellenwert", short: `${digit}-mal ${fmt(10 ** place)}, nicht einmal.` }),
          tooManyZeros(value * 10),
          mk(value / 10, "Zu wenige Nullen – zähle die Stellen rechts von der Ziffer.", "Deine Zahl ist zu kurz.", { ...vd, row: 0, tag: "Null fehlt", short: `Rechts von der ${digit} ${place === 1 ? "steht" : "stehen"} ${pl(place, "Stelle", "Stellen")}.` }),
          mk(n % 10 ** (place + 1), "Nur diese eine Ziffer zählt – die Ziffern rechts davon werden 0.",
            `Du hast alle Ziffern ab der ${digit} bis zum Ende abgeschrieben. Die Ziffern rechts von ihr gehören aber nicht dazu.`,
            { ...vd, tag: "Rest abgeschrieben", next: "Schreib nur diese eine Ziffer und mach alle Stellen rechts davon zu 0.", short: "Die Ziffern rechts davon werden 0." }),
          mk(Math.floor(n / 10 ** place), "Das ist der Anfang der Zahl bis zur Ziffer – gesucht ist der Wert der Ziffer.",
            `Du hast die Zahl von links bis zur ${digit} abgeschrieben. Gesucht ist nur, was diese eine Ziffer wert ist.`,
            { ...vd, tag: "Anfang abgeschrieben", short: "Nur diese eine Ziffer zählt – mit Nullen dahinter." }),
          mk(digit * 10 ** (len - 1 - place), "Du hast die Stellen von links gezählt.",
            "Die Anzahl der Nullen hängt davon ab, wie viele Stellen rechts von der Ziffer stehen – nicht links.",
            { ...vd, row: 0, tag: "von links gezählt", short: `Rechts von der ${digit} ${place === 1 ? "steht" : "stehen"} ${pl(place, "Stelle", "Stellen")}.` }),
        ].filter((item): item is Mistake => !!item), [
          tooManyZeros(value * 100),
          value >= 100 && mk(value / 100, "Zu wenige Nullen – zähle die Stellen rechts von der Ziffer.", "Deine Zahl ist zu kurz.", { ...vd, row: 0, tag: "Nullen fehlen", short: `Rechts von der ${digit} ${place === 1 ? "steht" : "stehen"} ${pl(place, "Stelle", "Stellen")}.` }),
        ].filter((item): item is Mistake => !!item))), ".")],
        `Wie viele Ziffern stehen rechts von der ${digit} in ${fmt(n)}? Was ist die ${digit} dann wert?`,
        `Die ${digit} steht bei den ${dative(PLACE_NAME[place])}: ${fmt(value)}`,
        [
          ...placeLines(n, place, digit).slice(1),
          L("Wert", `Die ${digit} bedeutet ${digit} ${PLACE_NAME[place]}: die ${digit} mit ${place} ${place === 1 ? "Null" : "Nullen"} dahinter.`, `${digit} · ${fmt(10 ** place)} = ${fmt(value)}`),
        ],
        ),
        hintRetry: place === 0
          ? `Rechts von der ${digit} steht keine Ziffer, sie ist die Einerziffer. Wie viel ist die ${digit} dann wert?`
          : `Rechts von der ${digit} ${place === 1 ? "steht" : "stehen"} ${place} ${place === 1 ? "Ziffer" : "Ziffern"}, das ist die ${PLACE_NAME[place]}stelle. Wie viel ist die ${digit} dort wert?`,
      }],
    };
  }
  // Stufe 3: dieselbe Ziffer zweimal
  for (let attempt = 0; attempt < 100; attempt++) {
    const n = makeNumber(rng, randInt(rng, 6, 9), 0.25);
    const s = String(n);
    const d = pick(rng, [...new Set(s.split(""))].filter((c) => c !== "0" && s.split(c).length === 3));
    if (!d) continue;
    const first = s.indexOf(d);
    const last = s.lastIndexOf(d);
    const p1 = s.length - 1 - first;
    const p2 = s.length - 1 - last;
    const v1 = Number(d) * 10 ** p1;
    const v2 = Number(d) * 10 ** p2;
    const ratio = 10 ** (p1 - p2);
    const valueMistakes = (own: number, other: number, p: number, side: string, row: number): Mistake[] => dflt<Mistake>(
      { rule: VALUE_RULE, next: `Zähle die Stellen rechts von der ${side} ${d}.`, row }, [
        mk(other, `Das ist der Wert der ${side === "linken" ? "rechten" : "linken"} Ziffer.`, `Die Zahl enthält die ${d} zweimal. Du hast die falsche erwischt – gefragt ist die ${side === "linken" ? "linke" : "rechte"} ${d}.`,
          { tag: "andere Ziffer", short: `Das ist die ${side === "linken" ? "rechte" : "linke"} ${d}.` }),
        mk(Number(d), "Gesucht ist der Wert der Ziffer, nicht die Ziffer selbst.", "Die Ziffer allein sagt nur „wie viele“. Bestimme ihre Stelle.",
          { tag: "nur die Ziffer", short: `Die ${side === "linken" ? "linke" : "rechte"} ${d} steht bei den ${dative(PLACE_NAME[p])}.` }),
        mk(own * 10, "Zu viele Nullen – zähle die Stellen rechts von der Ziffer.", "Deine Zahl ist zu lang.", { tag: "Null zu viel", short: `Rechts davon ${p === 1 ? "steht" : "stehen"} ${pl(p, "Stelle", "Stellen")}.` }),
        mk(own / 10, "Zu wenige Nullen – zähle die Stellen rechts von der Ziffer.", "Deine Zahl ist zu kurz.", { tag: "Null fehlt", short: `Rechts davon ${p === 1 ? "steht" : "stehen"} ${pl(p, "Stelle", "Stellen")}.` }),
        mk(n % 10 ** (p + 1), "Nur diese eine Ziffer zählt – die Ziffern rechts davon werden 0.", `Du hast alle Ziffern ab der ${side} ${d} abgeschrieben.`,
          { tag: "Rest abgeschrieben", next: "Schreib nur diese eine Ziffer und mach alle Stellen rechts davon zu 0.", short: "Die Ziffern rechts davon werden 0." }),
      ]).filter((item): item is Mistake => !!item);
    const rd: Detail = { rule: "Jede Stelle weiter links ist zehnmal so viel wert.", next: "Rechne: großer Wert geteilt durch kleinen Wert.", row: 2 };
    return {
      steps: [{
        ...stepW(
          `In ${fmt(n)} kommt die Ziffer ${d} zweimal vor.`,
          [
            text(`Die linke ${d} hat den Wert `, numW(v1, valueMistakes(v1, v2, p1, "linken", 0)), "."),
          text(`Die rechte ${d} hat den Wert `, numW(v2, valueMistakes(v2, v1, p2, "rechten", 1)), "."),
          text(`Die linke ${d} ist `, numW(ratio, [
            mk(p1 - p2, "Zähle nicht die Stellen dazwischen, sondern rechne: Wie oft passt der kleine Wert in den großen?",
              "Du hast gezählt, wie viele Stellen die beiden Ziffern auseinanderliegen – das ist ein guter Anfang. Aber jede Stelle weiter links ist zehnmal so viel wert, nicht 1 mehr.",
              { ...rd, tag: "Stellen gezählt", short: `${pl(p1 - p2, "Stelle", "Stellen")} Abstand heißt ${p1 - p2}-mal „mal 10“.` }),
            p1 - p2 > 1 && mk(10, "Zehnmal gilt nur für eine Stelle.",
              `Rückt eine Ziffer eine Stelle nach links, ist sie zehnmal so viel wert. Hier liegen die beiden Ziffern aber mehrere Stellen auseinander – für jede Stelle kommt noch einmal „mal 10“ dazu.`, "Rückt eine Ziffer eine Stelle nach links, ist sie zehnmal so viel wert. Hier liegen die beiden Ziffern aber mehrere Stellen auseinander – für jede Stelle kommt noch einmal „mal zehn“ dazu.",
              { ...rd, tag: "nur zehnmal", short: `Es sind ${p1 - p2} Stellen – also ${p1 - p2}-mal „mal 10“.` }),
            mk(10 * (p1 - p2), "Jede Stelle nach links heißt: mal 10 – nicht plus 10.",
              "Rückt eine Ziffer eine Stelle nach links, wird ihr Wert zehnmal so groß. Bei zwei Stellen also zehnmal zehnmal, bei drei Stellen noch einmal zehnmal.",
              { ...rd, tag: "plus statt mal", short: "Jede Stelle heißt „mal 10“, nicht „plus 10“." }),
            mk(v1 - v2, "Das ist der Unterschied. Gesucht ist, wie oft der kleine Wert in den großen passt.",
              "„Wie viel-mal so viel“ fragt nicht nach dem Unterschied, sondern nach dem Teilen.",
              { ...rd, row: 3, tag: "Unterschied gerechnet", short: `Teilen, nicht abziehen: ${fmt(v1)} : ${fmt(v2)}.` }),
            mk(ratio * 10, "Zu viele Nullen – zähle die Stellen zwischen den beiden Ziffern.", "Jede Stelle nach links bringt eine Null mehr.",
              { ...rd, tag: "Null zu viel", next: "Zähle, um wie viele Stellen die linke Ziffer weiter links steht – so viele Nullen hat die Antwort.", short: `Es sind ${pl(p1 - p2, "Stelle", "Stellen")} Abstand.` }),
            mk(ratio / 10, "Zu wenige Nullen – zähle die Stellen zwischen den beiden Ziffern.", "Jede Stelle nach links bringt eine Null mehr.",
              { ...rd, tag: "Null fehlt", next: "Zähle, um wie viele Stellen die linke Ziffer weiter links steht – so viele Nullen hat die Antwort.", short: `Es sind ${pl(p1 - p2, "Stelle", "Stellen")} Abstand.` }),
          ]), "-mal so viel wert wie die rechte."),
        ],
        `In ${fmt(n)} steht die linke ${d} weiter vorn. Wie viele Ziffern stehen rechts von ihr?`,
        `${fmt(v1)} : ${fmt(v2)} = ${fmt(ratio)}`,
        [
          L(`Linke ${d}`, `Sie steht bei den ${dative(PLACE_NAME[p1])}.`, `Wert: ${fmt(v1)}`, { t: "placevalue", columns: columnsFor(s.length), rows: [s.split("")] }),
          L(`Rechte ${d}`, `Sie steht bei den ${dative(PLACE_NAME[p2])}.`, `Wert: ${fmt(v2)}`),
          L("Abstand der Stellen", `Die linke steht ${p1 - p2} ${p1 - p2 === 1 ? "Stelle" : "Stellen"} weiter links. Jede Stelle nach links macht den Wert 10-mal so groß.`),
          L("Teilen", "Wie oft passt der kleine Wert in den großen?", `${fmt(v1)} : ${fmt(v2)} = ${fmt(ratio)}`),
        ],
        ),
        hintRetry: `Rechts von der linken ${d} stehen ${p1} ${p1 === 1 ? "Stelle" : "Stellen"}, rechts von der rechten ${d} ${p2 === 0 ? "keine" : `${p2} ${p2 === 1 ? "Stelle" : "Stellen"}`}. Jede Stelle nach links zählt zehnmal.`,
      }],
    };
  }
  return stellenwertZiffer(2, rng);
}

// ---------------------------------------------------------------------------
// zahl-stufenzahlen

interface Fact { q: string; a: number; zeros?: number; big?: [string, number]; small?: [string, number] }

const FACTS: Fact[] = [
  { q: "Hundert hat ☐ Nullen.", a: 2 }, { q: "Tausend hat ☐ Nullen.", a: 3 }, { q: "Zehntausend hat ☐ Nullen.", a: 4 },
  { q: "Hunderttausend hat ☐ Nullen.", a: 5 }, { q: "Eine Million hat ☐ Nullen.", a: 6 }, { q: "Zehn Millionen haben ☐ Nullen.", a: 7 },
  { q: "Hundert Millionen haben ☐ Nullen.", a: 8 }, { q: "Eine Milliarde hat ☐ Nullen.", a: 9 },
  { q: "1 Million = ☐ Tausender", a: 1000, big: ["Million", 6], small: ["Tausender", 3] },
  { q: "1 Milliarde = ☐ Millionen", a: 1000, big: ["Milliarde", 9], small: ["Million", 6] },
  { q: "1 Million = ☐ Hunderttausender", a: 10, big: ["Million", 6], small: ["Hunderttausender", 5] },
  { q: "1 Million = ☐ Zehntausender", a: 100, big: ["Million", 6], small: ["Zehntausender", 4] },
  { q: "1 Tausender = ☐ Zehner", a: 100, big: ["Tausender", 3], small: ["Zehner", 1] },
  { q: "1 Zehntausender = ☐ Hunderter", a: 100, big: ["Zehntausender", 4], small: ["Hunderter", 2] },
  { q: "1 Hunderttausender = ☐ Tausender", a: 100, big: ["Hunderttausender", 5], small: ["Tausender", 3] },
  { q: "1 Milliarde = ☐ Hundertmillionen", a: 10, big: ["Milliarde", 9], small: ["Hundertmillionen", 8] },
  { q: "1 Tausender = ☐ Einer", a: 1000, big: ["Tausender", 3], small: ["Einer", 0] },
  { q: "1 Million = ☐ Einer", a: 1_000_000, big: ["Million", 6], small: ["Einer", 0] },
];
/** zusätzliche einfache Umrechnungen (nur Stufe 1) */
const EASY_FACTS: Fact[] = [
  { q: "1 Hunderter = ☐ Zehner", a: 10, big: ["Hunderter", 2], small: ["Zehner", 1] },
  { q: "1 Hunderter = ☐ Einer", a: 100, big: ["Hunderter", 2], small: ["Einer", 0] },
  { q: "1 Tausender = ☐ Hunderter", a: 10, big: ["Tausender", 3], small: ["Hunderter", 2] },
  { q: "1 Zehntausender = ☐ Tausender", a: 10, big: ["Zehntausender", 4], small: ["Tausender", 3] },
  { q: "1 Zehntausender = ☐ Einer", a: 10_000, big: ["Zehntausender", 4], small: ["Einer", 0] },
  { q: "1 Hunderttausender = ☐ Hunderter", a: 1000, big: ["Hunderttausender", 5], small: ["Hunderter", 2] },
  { q: "1 Million = ☐ Hunderter", a: 10_000, big: ["Million", 6], small: ["Hunderter", 2] },
  { q: "1 Milliarde = ☐ Tausender", a: 1_000_000, big: ["Milliarde", 9], small: ["Tausender", 3] },
];
const BIG_FACTS: Fact[] = [
  { q: "Eine Billion hat ☐ Nullen.", a: 12 },
  { q: "1 Billion = ☐ Milliarden", a: 1000, big: ["Billion", 12], small: ["Milliarde", 9] },
  { q: "1 Billion = ☐ Millionen", a: 1_000_000, big: ["Billion", 12], small: ["Million", 6] },
];

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

function oneUnit(name: string): string {
  if (name === "Million" || name === "Millionen") return "eine Million";
  if (name === "Milliarde" || name === "Milliarden") return "eine Milliarde";
  if (name === "Billion" || name === "Billionen") return "eine Billion";
  if (name === "Hundertmillionen") return "hundert Millionen";
  return `ein ${name}`;
}

/** typische Fehler zu einer Stufenzahl-Tatsache */
function factMistakes(fact: Fact, row: number): Mistake[] {
  if (!fact.big || !fact.small) {
    const a = fact.a;
    const d: Detail = { rule: "Gezählt werden nur die Nullen hinter der 1.", next: "Schreibe die Zahl mit Ziffern hin: eine 1 und dahinter die Nullen, in Dreiergruppen gegliedert. Zähle nur die Nullen.", row };
    const stage = "Tausend – Million – Milliarde – Billion: Jede große Stufe hat eine Dreiergruppe Nullen mehr.";
    return [
      mk(a + 1, "Die 1 vorne zählt nicht mit – nur die Nullen.", "Du hast alle Ziffern gezählt, auch die 1 am Anfang.", { ...d, tag: "1 mitgezählt", short: "Die 1 vorne zählt nicht mit." }),
      mk(a - 1, "Zähle die Nullen noch einmal.", "Dir ist beim Zählen eine Null durchgerutscht.", { ...d, tag: "Null übersehen", short: "Eine Null ist durchgerutscht." }),
      mk(a + 3, "Das passt zur nächsten großen Stufe.", "Du hast eine große Stufe zu weit gezählt.", { ...d, rule: stage, tag: "Stufe zu hoch", short: "Das ist die nächste große Stufe." }),
      mk(a - 3, "Das passt zur großen Stufe darunter.", "Du bist eine große Stufe zu weit zurück.", { ...d, rule: stage, tag: "Stufe zu tief", short: "Das ist die große Stufe darunter." }),
    ];
  }
  const [bigName, bz] = fact.big;
  const [smallName, sz] = fact.small;
  const d: Detail = { rule: "Je zehn von einer Stelle ergeben eins der nächsten Stelle.",
    next: `Schreib ${oneUnit(bigName)} und ${oneUnit(smallName)} mit Ziffern hin und vergleiche die Nullen.`, row };
  const zeros = bz - sz;
  return [
    mk(fact.a * 10, "Zu viele Nullen.", "Deine Zahl ist zehnmal zu groß.", { ...d, tag: "Null zu viel", short: `Es ${zeros === 1 ? "bleibt" : "bleiben"} ${pl(zeros, "Null", "Nullen")}.` }),
    mk(fact.a / 10, "Zu wenige Nullen.", "Deine Zahl ist zehnmal zu klein.", { ...d, tag: "Null fehlt", short: `Es ${zeros === 1 ? "bleibt" : "bleiben"} ${pl(zeros, "Null", "Nullen")}.` }),
    mk(zeros, "Das ist die Anzahl der Nullen – gesucht ist die Zahl selbst.", "Du hast richtig gezählt, wie viele Nullen es sind. Gesucht ist aber die Zahl.",
      { ...d, tag: "Nullen gezählt", next: "Schreib eine 1 mit diesen Nullen dahinter.", short: "Gesucht ist die 1 mit diesen Nullen." }),
    mk(fact.a * 1000, "Da ist eine große Stufe verwechselt.", "Deine Zahl ist tausendmal zu groß – eine ganze Dreiergruppe zu viel.", { ...d, tag: "Stufe verwechselt", short: "Eine Dreiergruppe Nullen zu viel." }),
    mk(fact.a / 1000, "Da ist eine große Stufe verwechselt.", "Deine Zahl ist tausendmal zu klein – eine ganze Dreiergruppe zu wenig.", { ...d, tag: "Stufe verwechselt", short: "Eine Dreiergruppe Nullen zu wenig." }),
  ];
}

function factLine(fact: Fact, row: number): Content {
  const [before, after] = fact.q.split("☐");
  return text(before, numW(fact.a, factMistakes(fact, row)), after);
}

function factWorked(fact: Fact): WorkedLine {
  const filled = fact.q.replace("☐", fmt(fact.a));
  if (!fact.big || !fact.small) {
    const written = "1" + "0".repeat(fact.a);
    const name = fact.q.split(" hat")[0].split(" haben")[0];
    return L(name, "Mit Ziffern hinschreiben und die Nullen hinter der 1 zählen.", [fmt(Number(written)), filled]);
  }
  const [bigName, bz] = fact.big;
  const [smallName, sz] = fact.small;
  return L(`${bigName} in ${smallName}`, `${cap(oneUnit(bigName))} hat ${bz} Nullen. ${cap(oneUnit(smallName))} hat ${sz === 0 ? "keine Null" : nullen(sz)}. Der Unterschied beträgt ${bz} − ${sz} = ${bz - sz} ${bz - sz === 1 ? "Null" : "Nullen"}.`,
    [`${cap(oneUnit(bigName))} = ${fmt(10 ** bz)}; ${oneUnit(smallName)} = ${fmt(10 ** sz)}`, `${bz} − ${sz} = ${bz - sz} ${bz - sz === 1 ? "Null" : "Nullen"}`, filled]);
}

function stufenzahlen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const facts = shuffle(rng, [...FACTS, ...EASY_FACTS]).slice(0, 2);
    return {
      steps: [stepW("Ergänze.", facts.map((f, i) => factLine(f, 1 + i)),
        facts[0].big
          ? `Schreibe ${oneUnit(facts[0].big[0])} und ${oneUnit(facts[0].small![0])} mit Ziffern. Wie viele Nullen stehen jeweils hinter der 1?`
          : `Schreibe ${facts[0].q.replace(/ (hat|haben) ☐.*/, "").replace(/^./, (c) => c.toLowerCase())} mit Ziffern. Wie viele Nullen stehen hinter der 1?`,
        facts.map((f) => f.q.replace("☐", fmt(f.a))).join(" · "),
        [L("Stufenzahlen", "Eine 1 mit Nullen dahinter. Jede Stufe hat eine Null mehr als die davor.", "10 · 100 · 1 000 · 10 000 · …"), ...facts.map(factWorked)])],
    };
  }
  if (level === 3 && rng() < 0.25) {
    const fact = pick(rng, BIG_FACTS);
    const other = pick(rng, FACTS.slice(4));
    return {
      steps: [stepW("Ergänze.", [factLine(fact, 1), factLine(other, 2)],
        fact.big && fact.small
          ? `Jede große Stufe hat eine Dreiergruppe Nullen mehr. Wie viele Nullen hat ${oneUnit(fact.big[0])} mehr als ${oneUnit(fact.small[0])}?`
          : `Schreibe ${fact.q.replace(/ (hat|haben) ☐.*/, "").replace(/^./, (c) => c.toLowerCase())} mit Ziffern. Wie viele Nullen stehen hinter der 1?`,
        [fact, other].map((f) => f.q.replace("☐", fmt(f.a))).join(" · "),
        [L("Große Stufen", "Jede große Stufe hat drei Nullen mehr als die davor.", ["Tausend 3 · Million 6", "Milliarde 9 · Billion 12"]), factWorked(fact), factWorked(other)])],
    };
  }
  const lines: Content[] = [];
  const expl: string[] = [];
  const worked: WorkedLine[] = [L(level === 3 ? "Stelle und Übertrag prüfen" : "Welche Stelle?", level === 3
    ? "Zuerst ändert sich die Stelle direkt links von den Nullen der Stufenzahl. Bei 9 + 1 entsteht ein Übertrag; bei 0 − 1 musst du links umtauschen."
    : "Eine Stufenzahl wie 1000 oder 100 000 verändert die Stelle, an der so viele Nullen rechts stehen.")];
  let retryHint = "";
  for (const minus of shuffle(rng, [false, true])) {
    const exp = level === 2 ? randInt(rng, 3, 6) : randInt(rng, 3, 8);
    const stepValue = 10 ** exp;
    const digits = Math.max(exp + 2, level === 2 ? randInt(rng, 6, 8) : randInt(rng, 8, 10));
    const s = String(makeNumber(rng, digits, 0.3)).split("");
    const pos = s.length - 1 - exp;
    if (level === 2) {
      // ohne Übertrag: Ziffer an der Stelle 1…8
      s[pos] = String(randInt(rng, 1, 8));
    } else {
      // mit Übertrag über mehrere 9en bzw. 0en
      s[pos] = minus ? "0" : "9";
      if (pos > 1) s[pos - 1] = minus ? "0" : "9";
      if (minus && pos > 1 && s.slice(0, pos - 1).every((c) => c === "0")) s[0] = "3";
    }
    let n = Number(s.join(""));
    if (!wordSafe(n)) n += 10 ** (exp + 3);
    const result = minus ? n - stepValue : n + stepValue;
    // typischer Fehler: nur die eine Ziffer geändert, ohne Übertrag
    const noCarry = minus ? n + 9 * stepValue : n - 9 * stepValue;
    const place = PLACE_NAME[exp];
    const op = minus ? "−" : "+";
    const d = digitAt(n, exp);
    const carry = minus ? d === 0 : d === 9;
    if (!retryHint) retryHint = `Von rechts ${exp} Stellen abgezählt: Die ${place}stelle ändert sich, dort steht eine ${d}${carry ? (minus ? ", die umgetauscht werden muss" : ", dazu kommt der Übertrag") : ""}. Welche Ziffer wird daraus?`;
    const placeWhy = `${fmt(stepValue)} hat ${exp} Nullen.`;
    const row = worked.length;
    const pd: Detail = { rule: "Es ändert sich die Ziffer, rechts von der so viele Stellen stehen, wie die Stufenzahl Nullen hat.",
      next: `Zähle von rechts ${exp} Stellen ab – die Stelle links davon ändert sich${carry ? ", dazu kommt der Übertrag" : ""}.`, row, short: `Es ändert sich die ${place}stelle.` };
    const run = (digit: number) => { let k = 0; while (digitAt(n, exp + k) === digit && 10 ** (exp + k) <= n) k++; return k; };
    const kRun = run(minus ? 0 : 9);
    lines.push(text(`${fmt(n)} ${op} ${fmt(stepValue)} = `, numW(result, [
      level === 3 && mk(noCarry, minus ? "Du musst umtauschen: 0 − 1 geht nicht." : "Übertrag vergessen: Aus 9 + 1 wird 10.",
        minus
          ? "An der Stelle steht eine 0 – dort kannst du nichts wegnehmen. Du hast nur die 9 geschrieben, aber links nichts weniger gemacht."
          : "An der Stelle steht eine 9. Du hast die 0 geschrieben, aber die 1 nicht weitergegeben.",
        minus
          ? { tag: "nicht umgetauscht", rule: "0 − 1 geht nicht: 1 von der Stelle links in 10 umtauschen.", next: kRun > 1 ? "Geh nach links bis zur ersten Ziffer, die nicht 0 ist – dort wird es 1 weniger." : "Mach die Stelle links daneben um 1 kleiner – dort tauschst du um.", row, short: "Links muss es 1 weniger werden." }
          : { tag: "Übertrag vergessen", rule: "9 + 1 = 10: 0 schreiben, 1 an die Stelle links weitergeben.", next: "Gib die 1 an die Stelle links daneben weiter.", row, short: "Aus der 9 wird 10 – die 1 wandert nach links." }),
      level === 3 && kRun > 1 && mk(minus ? result - 9 * 10 ** (exp + 1) : result - 10 ** (exp + 2), minus ? "Über die Null hinweg umtauschen." : "Der Übertrag muss weiterwandern.",
        minus
          ? "Links neben der 0 steht noch eine 0 – dort gibt es nichts zum Umtauschen."
          : "Links neben der 9 steht noch eine 9. Bekommt sie den Übertrag, wird auch sie zu 10.",
        minus
          ? { tag: "über Null tauschen", rule: "Umgetauscht wird an der ersten Ziffer links, die nicht 0 ist – jede 0 dazwischen wird 9.", next: "Geh weiter nach links bis zur ersten Ziffer, die nicht 0 ist, und tausche dort um.", row, short: "Jede 0 dazwischen wird zu 9." }
          : { tag: "Übertrag bleibt stehen", rule: "9 + 1 = 10: 0 schreiben, 1 an die Stelle links weitergeben.", next: "Wieder 0 schreiben und die 1 noch eine Stelle weiter geben.", row, short: "Auch die nächste 9 wird zu 0 – die 1 wandert weiter." }),
      mk(minus ? n - stepValue * 10 : n + stepValue * 10, "Eine Stelle zu weit links verändert.", `${placeWhy} Du hast die Stelle links daneben verändert.`, { ...pd, tag: "zu weit links" }),
      mk(minus ? n - stepValue / 10 : n + stepValue / 10, "Eine Stelle zu weit rechts verändert.", `${placeWhy} Du hast die Stelle rechts daneben verändert.`, { ...pd, tag: "zu weit rechts" }),
      mk(minus ? n + stepValue : n - stepValue, minus ? "Hier wird abgezogen, nicht addiert." : "Hier wird addiert, nicht abgezogen.",
        "Du hast in die andere Richtung gerechnet.",
        { tag: "falsches Rechenzeichen", rule: "Plus – die Zahl wird größer, Minus – die Zahl wird kleiner.", next: "Schau auf das Rechenzeichen.", row, short: minus ? "Minus: Die Zahl wird kleiner." : "Plus: Die Zahl wird größer." }),
      mk(minus ? n - 1 : n + 1, `Du hast nur 1 ${minus ? "abgezogen" : "addiert"}.`, `${placeWhy} Die Einer-Ziffer ändert sich dabei gar nicht.`, { ...pd, tag: `nur 1 ${minus ? "abgezogen" : "addiert"}` }),
    ])));
    expl.push(`${fmt(n)} ${op} ${fmt(stepValue)} = ${fmt(result)}`);
    const newDigit = minus ? (d + 9) % 10 : (d + 1) % 10;
    const title = `${op} ${fmt(stepValue)}`;
    if (!carry) {
      worked.push(L(title, `${fmt(stepValue)} hat ${exp} Nullen: Es ändert sich die ${place}stelle. Dort steht eine ${d}.`,
        [`${d} ${op} 1 = ${newDigit}`, `${fmt(n)} ${op} ${fmt(stepValue)} = ${fmt(result)}`], placeTable([n, result])));
    } else {
      const top = exp + kRun;
      const dk = digitAt(n, top);
      worked.push(minus
        ? L(title, `An der ${place}stelle steht eine 0 – dort kannst du nichts wegnehmen. Umgetauscht wird an der ${PLACE_NAME[top]}stelle${kRun > 1 ? "; jede 0 dazwischen wird 9" : ""}.`,
          [`${PLACE_NAME[top]}: ${dk} − 1 = ${dk - 1}`, `${place}: 10 − 1 = 9`])
        : L(title, `An der ${place}stelle ist 9 + 1 = 10: 0 schreiben, 1 weitergeben${kRun > 1 ? " – auch die nächste 9 wird zu 0" : ""}.`,
          ["9 + 1 = 10 → 0, 1 weiter", `${PLACE_NAME[top]}: ${dk} + 1 = ${dk + 1}`]));
      worked.push(L("Vorher – nachher", "In der Tafel: oben vorher, unten nachher.", `${fmt(n)} ${op} ${fmt(stepValue)} = ${fmt(result)}`, placeTable([n, result])));
    }
  }
  return {
    steps: [{
      ...stepW("Rechne. Überlege zuerst, welche Stelle sich ändert.", lines,
        level === 2
          ? `${expl[0].split(" = ")[0]}: Wie viele Nullen hat die Stufenzahl?`
          : `${expl[0].split(" = ")[0]}: Bei welcher Stelle steht danach ${expl[0].includes(" − ") ? "eine 9, und wo wird 1 weggenommen" : "eine 0, und wo landet die 1"}?`,
        expl.join(" · "), worked),
      hintRetry: retryHint,
    }],
  };
}

// ---------------------------------------------------------------------------
// zahl-vorgaenger-nachfolger

function neighborNumber(rng: Rng, level: Level): number {
  if (level === 1) return pick(rng, [randInt(rng, 101, 998), 100 * randInt(rng, 2, 9), 100 * randInt(rng, 1, 9) + 99, 10 * randInt(rng, 11, 99)]);
  if (level === 2) {
    const t = randInt(rng, 1, 9);
    // die Sonderfälle 10 000 / 99 999 nur selten; sonst breit gestreut (mit und ohne Übergang)
    return pick(rng, [t * 10_000, t * 10_000 + 9999, t * 10_000 + 1000 * randInt(rng, 1, 9), 100_000 - 1000 * randInt(rng, 1, 9), randInt(rng, 10_001, 99_998), randInt(rng, 10_001, 99_998),
      randInt(rng, 1, 9) * 10_000 + 100 * randInt(rng, 1, 99), randInt(rng, 2, 9) * 10_000 + 999, (randInt(rng, 1, 9) * 10 + randInt(rng, 0, 9)) * 1000, randInt(rng, 10, 99) * 1000 + 99, rng() < 0.5 ? 10_000 : 99_999]);
  }
  const m = randInt(rng, 1, 9);
  return pick(rng, [m * 1_000_000, m * 1_000_000 - 1, m * 1_000_000 + 100_000 * randInt(rng, 1, 9), m * 10_000_000 + 1000 * randInt(rng, 1, 99), m * 1_000_000 + 999_999, m * 10_000_000]);
}

const trailing = (n: number, digit: string) => String(n).length - String(n).replace(new RegExp(`${digit}+$`), "").length;

/** Stellen verzählt bei langen 9er- oder 0er-Ketten: eine Ziffer der längsten Kette zu wenig bzw. zu viel */
function runCountMistakes(result: number, row: number): Mistake[] {
  const s = String(result);
  const m = [...s.matchAll(/(0{3,}|9{3,})/g)].sort((x, y) => y[0].length - x[0].length)[0];
  if (!m || m.index === undefined) return [];
  const digit = m[0][0];
  const why = `Bei langen Ketten aus ${digit === "0" ? "Nullen" : "9en"} verzählt man sich leicht.`;
  const d: Detail = { rule: "Die Zahl hat gleich viele Stellen wie vorher – oder eine mehr, wenn vorne eine Stufe dazukommt.",
    next: "Gliedere in Dreiergruppen von rechts und zähle die Stellen nach.", row };
  return [
    mk(Number(s.slice(0, m.index) + s.slice(m.index + 1)), "Zähle die Stellen: Deine Zahl ist zu kurz.", why, { ...d, tag: "Stelle fehlt", short: `Da fehlt eine ${digit === "0" ? "Null" : "9"}.` }),
    mk(Number(s.slice(0, m.index) + digit + s.slice(m.index)), "Zähle die Stellen: Deine Zahl ist zu lang.", why, { ...d, tag: "Stelle zu viel", short: `Da ist eine ${digit === "0" ? "Null" : "9"} zu viel.` }),
  ];
}

const UNBUNDLE = "0 − 1 geht nicht: 1 von der Stelle links in 10 umtauschen – stehen am Ende mehrere Nullen, wird jede 0 zu 9.";
const CARRY = "9 + 1 = 10: 0 schreiben, 1 an die Stelle links weitergeben – stehen am Ende mehrere 9en, wird jede 9 zu 0.";

function predMistakes(n: number, row: number): Mistake[] {
  const k = trailing(n, "0");
  const list: Mistake[] = [];
  const d: Detail = { rule: UNBUNDLE, row };
  if (k >= 1) {
    list.push(mk(n + 9, "Aus der 0 wird 9 – aber links musst du dafür umtauschen.", "Du hast die letzte 0 zu einer 9 gemacht, aber an der Stelle links nichts weggenommen.",
      { ...d, tag: "nicht umgetauscht", next: "Mach die Ziffer, bei der du umtauschst, um 1 kleiner.", short: "Links muss es 1 weniger werden." }));
    if (k >= 2) list.push(mk(n + 10 ** k - 1, "Die Nullen werden zu 9en – aber vorne wird es dafür weniger.", "Du hast alle Nullen am Ende zu 9 gemacht, aber nicht umgetauscht.",
      { ...d, tag: "nicht umgetauscht", next: "Die erste Ziffer vor den Nullen muss um 1 kleiner werden.", short: "Die Ziffer vor den Nullen wird 1 kleiner." }));
    if (k >= 2) list.push(mk(n - 10 ** k, "Der Vorgänger ist nur um 1 kleiner.", "Du hast eine ganze Stufe weggenommen.",
      { ...d, tag: "Stufe abgezogen", rule: "Der Vorgänger ist die Zahl direkt davor – nur 1 weniger.", next: "Rechne die Zahl minus 1.", short: "Der Vorgänger ist nur 1 kleiner." }));
  }
  list.push(...runCountMistakes(n - 1, row));
  list.push(
    mk(n + 1, "Das ist der Nachfolger – gesucht ist der Vorgänger.", "Vorgänger heißt: die Zahl direkt davor.",
      { tag: "Nachfolger statt Vorgänger", rule: "Vorgänger: 1 weniger (links am Zahlenstrahl). Nachfolger: 1 mehr (rechts).", next: "Der Vorgänger liegt am Zahlenstrahl links – dort sind die Zahlen kleiner.", row, short: "Das ist der Nachfolger." }),
    mk(n - 10, "Du hast die Zehnerstelle verändert.", "Der Vorgänger ist die Zahl direkt davor – nur 1 weniger.",
      { tag: "Zehner verändert", rule: "Beim Rückwärtszählen ändert sich zuerst die Einerstelle – die Zehner nur, wenn bei den Einern eine 0 steht.", next: "Zieh nur 1 ab.", row, short: "Nur 1 abziehen, nicht 10." }),
  );
  return list;
}

function succMistakes(n: number, row: number): Mistake[] {
  const k = trailing(n, "9");
  const list: Mistake[] = [];
  const d: Detail = { rule: CARRY, row };
  if (k >= 1) {
    list.push(mk(n - 9, "Übertrag vergessen: Aus 9 + 1 wird 10.", "Du hast aus der 9 eine 0 gemacht, aber die 1 nicht weitergegeben.",
      { ...d, tag: "Übertrag vergessen", next: "Gib die 1 an die Stelle links weiter.", short: "Die 1 wandert nach links." }));
    list.push(mk(Number(String(n).slice(0, -1) + "10"), "In eine Stelle passt nur eine Ziffer.", "Du hast 10 in die Einerstelle geschrieben.",
      { ...d, tag: "10 eingetragen", next: "Schreib 0 und gib die 1 an die Stelle links weiter.", short: "In die Einerstelle passt nur die 0." }));
    if (k >= 2) list.push(mk(n + 10 ** k, "Die 9en am Ende werden zu 0.", "Du hast die Ziffer vor den 9en größer gemacht, aber die 9en stehen lassen.",
      { ...d, tag: "9en stehen gelassen", next: "Mach aus jeder 9 am Ende eine 0.", short: "Alle 9en am Ende werden 0." }));
  }
  list.push(...runCountMistakes(n + 1, row));
  list.push(
    mk(n - 1, "Das ist der Vorgänger – gesucht ist der Nachfolger.", "Nachfolger heißt: die Zahl direkt danach.",
      { tag: "Vorgänger statt Nachfolger", rule: "Vorgänger: 1 weniger (links am Zahlenstrahl). Nachfolger: 1 mehr (rechts).", next: "Der Nachfolger liegt am Zahlenstrahl rechts – dort sind die Zahlen größer.", row, short: "Das ist der Vorgänger." }),
    mk(n + 10, "Du hast die Zehnerstelle verändert.", "Der Nachfolger ist die Zahl direkt danach – nur 1 mehr.",
      { tag: "Zehner verändert", rule: "Beim Weiterzählen ändert sich zuerst die Einerstelle – die Zehner nur, wenn bei den Einern eine 9 steht.", next: "Zähle nur 1 dazu.", row, short: "Nur 1 dazu, nicht 10." }),
  );
  return list;
}

const RIDDLE_D: Detail = { rule: "Vorgänger + Nachfolger = 2 · Zahl.", next: "Gesucht ist die Zahl in der Mitte: Halbiere die Summe." };

function vorgaengerNachfolger(level: Level, rng: Rng): Draft {
  if (level === 3 && rng() < 0.3) {
    const n = neighborNumber(rng, 3);
    const total = 2 * n;
    return {
      steps: [{
        ...stepW(
          `Rätsel: Addierst du den Vorgänger und den Nachfolger einer Zahl, erhältst du ${fmt(total)}. Wie heißt die Zahl?`,
          [text("Die Zahl heißt ", numW(n, [
          mk(total, "Das ist die Summe. Vorgänger und Nachfolger liegen gleich weit von der Zahl weg.",
            `${fmt(total)} ist Vorgänger plus Nachfolger. Der Vorgänger ist um 1 kleiner als die Zahl, der Nachfolger um 1 größer – zusammen also genau doppelt so viel wie die Zahl.`,
            { ...RIDDLE_D, tag: "nicht halbiert", next: "Halbiere die Summe.", row: 2, short: `Die Summe noch halbieren: ${fmt(total)} : 2.` }),
          mk(n - 1, "Das ist der Vorgänger.", "Gesucht ist die Zahl in der Mitte zwischen Vorgänger und Nachfolger.",
            { ...RIDDLE_D, tag: "Vorgänger genommen", row: 0, short: "Das ist der Vorgänger, nicht die Zahl." }),
          mk(n + 1, "Das ist der Nachfolger.", "Gesucht ist die Zahl in der Mitte zwischen Vorgänger und Nachfolger.",
            { ...RIDDLE_D, tag: "Nachfolger genommen", row: 0, short: "Das ist der Nachfolger, nicht die Zahl." }),
          mk(total - 2, "Vorgänger + Nachfolger ist nicht „Zahl + 2“.",
            "Der Vorgänger ist die Zahl minus 1, der Nachfolger die Zahl plus 1. Zusammen: Zahl + Zahl – das −1 und +1 heben sich auf.",
            { ...RIDDLE_D, tag: "−1 und +1", row: 1, short: "−1 und +1 heben sich auf." }),
        ]), ".")],
        `Die Summe ${fmt(total)} ist Vorgänger plus Nachfolger. Wie oft steckt die Zahl darin?`,
        `${fmt(n - 1)} + ${fmt(n + 1)} = ${fmt(total)}, also ist die Zahl ${fmt(total)} : 2 = ${fmt(n)}.`,
        [
          L("Vorgänger, Nachfolger", "Der Vorgänger ist um 1 kleiner als die Zahl, der Nachfolger um 1 größer."),
          L("Zusammen", "Addierst du beide, heben sich −1 und +1 auf.", "Vorgänger + Nachfolger = 2 · Zahl"),
          L("Halbieren", "Die Zahl ist die Hälfte der Summe.", `${fmt(total)} : 2 = ${fmt(n)}`),
          L("Probe", "Vorgänger plus Nachfolger ergibt wieder die Summe.", `${fmt(n - 1)} + ${fmt(n + 1)} = ${fmt(total)}`),
        ],
        ),
        hintRetry: `Der Vorgänger ist 1 kleiner, der Nachfolger 1 größer. Was passiert mit der −1 und der +1 beim Addieren?`,
      }],
    };
  }
  const values = [neighborNumber(rng, level), neighborNumber(rng, level)];
  if (values[0] === values[1]) values[1] += 10;
  const note = (n: number, pred: boolean) => {
    if (pred && n % 10 === 0) return trailing(n, "0") > 1 ? " – umtauschen: die erste Ziffer vor den Nullen wird um 1 kleiner, jede 0 wird zu 9" : " – umtauschen: 1 Zehner in 10 Einer, also wird aus der 0 eine 9 und die Zehnerziffer um 1 kleiner";
    if (!pred && n % 10 === 9) return trailing(n, "9") > 1 ? " – alle 9en am Ende werden zu 0, die Ziffer davor wird um 1 größer" : " – aus der 9 wird 0, die Zehnerziffer wird um 1 größer";
    return "";
  };
  const firstVal = values[0];
  const firstLast = firstVal % 10;
  return {
    steps: [{
      ...stepW(
      "Trage Vorgänger und Nachfolger ein.",
      [{
        t: "table",
        head: [["Vorgänger"], ["Zahl"], ["Nachfolger"]],
        rows: values.map((n, i): Inline[][] => [
          [numW(n - 1, predMistakes(n, 1 + 2 * i))],
          [{ bold: fmt(n) }],
          [numW(n + 1, succMistakes(n, 2 + 2 * i))],
        ]),
      }],
      `Bei ${fmt(values[0])} ändert sich zuerst die Einerstelle. Was wird daraus beim Vorgänger und beim Nachfolger?`,
      values.map((n) => `${fmt(n - 1)} < ${fmt(n)} < ${fmt(n + 1)}`).join(" · "),
      [
        L("Vorgänger, Nachfolger", "Der Vorgänger ist um 1 kleiner (am Zahlenstrahl direkt links), der Nachfolger um 1 größer (direkt rechts)."),
        ...values.flatMap((n) => [
          L(`Vorgänger von ${fmt(n)}`, note(n, true) ? capitalize(note(n, true).slice(3)) + "." : "Nur die Einerziffer wird um 1 kleiner.", `${fmt(n)} − 1 = ${fmt(n - 1)}`),
          L(`Nachfolger von ${fmt(n)}`, note(n, false) ? capitalize(note(n, false).slice(3)) + "." : "Nur die Einerziffer wird um 1 größer.", `${fmt(n)} + 1 = ${fmt(n + 1)}`),
        ]),
      ],
      ),
      hintRetry: firstLast === 0
        ? trailing(firstVal, "0") > 1
          ? `Beim Vorgänger von ${fmt(firstVal)} wird jede 0 am Ende zu 9, die erste Ziffer davor um 1 kleiner. Welche Ziffer folgt beim Nachfolger?`
          : `Beim Vorgänger von ${fmt(firstVal)} wird aus der 0 eine 9, die Ziffer davor wird um 1 kleiner. Welche Ziffer wird beim Nachfolger daraus?`
        : `Beim Vorgänger von ${fmt(firstVal)} wird aus der Einerziffer ${firstLast} die ${firstLast - 1}. Welche Ziffer wird beim Nachfolger daraus?`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zahl-vergleichen

function comparePair(rng: Rng, level: Level): [number, number] {
  // ab und zu zwei gleiche Zahlen – sonst lässt sich „=“ ohne Rechnen ausschließen
  if (rng() < 0.13) {
    const same = makeNumber(rng, level === 1 ? randInt(rng, 4, 7) : level === 2 ? randInt(rng, 5, 7) : randInt(rng, 6, 9), 0.25);
    return [same, same];
  }
  if (level === 1) {
    const d = randInt(rng, 4, 7);
    const a = makeNumber(rng, d, 0.2);
    // mehr Stellen, aber kleinere Anfangsziffern
    const b = Number("1" + String(makeNumber(rng, d, 0.2)).slice(1) + String(randInt(rng, 0, 9)));
    return rng() < 0.5 ? [a, b] : [b, a];
  }
  const d = level === 2 ? randInt(rng, 5, 7) : randInt(rng, 6, 9);
  const a = makeNumber(rng, d, 0.25);
  const s = String(a).split("");
  const pos = level === 2 ? randInt(rng, 0, 1) : randInt(rng, Math.max(2, d - 3), d - 1);
  if (level === 3 && rng() < 0.4 && pos < d - 1 && s[pos] !== s[pos + 1]) {
    [s[pos], s[pos + 1]] = [s[pos + 1], s[pos]];
  } else if (level === 3 && rng() < 0.1) {
    return [a, a];
  } else {
    let nd = randInt(rng, pos === 0 ? 1 : 0, 9);
    if (String(nd) === s[pos]) nd = (nd + 1) % 10 || 1;
    s[pos] = String(nd);
  }
  const b = Number(s.join(""));
  return rng() < 0.5 ? [a, b] : [b, a];
}

/** erste Stelle (von links), an der sich zwei gleich lange Zahlen unterscheiden: Stellenwert-Index */
function firstDiff(a: number, b: number): number {
  const sa = String(a);
  const sb = String(b);
  const i = [...sa].findIndex((c, j) => c !== sb[j]);
  return sa.length - 1 - i;
}

function compareHints(a: number, b: number, row: number): ({ option: number; message: string; why: string } & Detail)[] {
  const sign = a < b ? 0 : a === b ? 1 : 2;
  const la = String(a).length;
  const lb = String(b).length;
  const others = [0, 1, 2].filter((o) => o !== sign);
  const openSide = "Die offene Seite von < und > zeigt immer zur größeren Zahl, die Spitze zur kleineren.";
  const RULE = "Zuerst die Anzahl der Stellen. Bei gleich vielen Stellen von links Ziffer für Ziffer vergleichen.";
  const p = la === lb && a !== b ? firstDiff(a, b) : 0;
  const diffShort = la !== lb ? `Mehr Stellen gewinnen – ${fmt(a < b ? b : a)} ist die größere Zahl.`
    : `Die ${digitAt(a, p)} gegen die ${digitAt(b, p)} entscheidet – ${fmt(a < b ? b : a)} ist die größere Zahl.`;
  return others.map((o) => {
    if (sign === 1) {
      return { option: o, message: "Schau genau: Die Zahlen stimmen in jeder Ziffer überein.", why: "Du hast einen Unterschied gesehen, den es nicht gibt.",
        tag: "gleich übersehen", rule: "Stimmen alle Ziffern überein, sind die Zahlen gleich groß.", next: "Vergleiche Stelle für Stelle von links.", row, short: "Alle Ziffern stimmen überein." };
    }
    if (o === 1) {
      return la !== lb
        ? { option: o, message: "Die Zahlen sind nicht gleich.", why: "Die beiden Zahlen haben nicht gleich viele Stellen – gleich groß können sie also nicht sein.",
          tag: "nicht gleich", rule: RULE, next: "Zähle die Stellen beider Zahlen.", row, short: diffShort }
        : { option: o, message: "Die Zahlen sind nicht gleich.", why: "Irgendwo unterscheiden sich die beiden Zahlen. An der ersten Stelle mit verschiedenen Ziffern entscheidet sich, welche Zahl größer ist.",
          tag: "nicht gleich", rule: RULE, next: "Vergleiche von links Ziffer für Ziffer.", row, short: diffShort };
    }
    // Hat das Kind nur auf die erste Ziffer geschaut? Dann legt die erste Ziffer genau das gewählte Zeichen nahe.
    const firstDigitsSuggest = la !== lb && Math.sign(Number(String(a)[0]) - Number(String(b)[0])) === (o === 0 ? -1 : 1);
    if (la !== lb) {
      return firstDigitsSuggest
        ? { option: o, message: "Zähle zuerst die Stellen: Die Zahl mit mehr Stellen ist größer.", why: `Du hast wahrscheinlich nur auf die ersten Ziffern geschaut. Entscheidend ist zuerst die Anzahl der Stellen: ${fmt(a)} und ${fmt(b)} sind verschieden lang.`,
          tag: "nur erste Ziffer", rule: "Die Zahl mit mehr Stellen ist immer größer – egal, womit sie anfängt.", next: "Zähle die Stellen beider Zahlen.", row, short: diffShort }
        : { option: o, message: "Hast du das Zeichen verdreht?", why: "Die Zahl mit mehr Stellen ist größer – aber dein Zeichen zeigt in die andere Richtung.",
          tag: "Zeichen verdreht", rule: openSide, next: "Welche der beiden Zahlen ist kleiner? Dreh das Zeichen so, dass die Spitze zu ihr zeigt.", row, short: diffShort };
    }
    return { option: o, message: "Vergleiche noch einmal von links – oder hast du das Zeichen verdreht?", why: "Beide Zahlen haben gleich viele Stellen. Nur die erste Stelle von links, an der sich die Ziffern unterscheiden, entscheidet.",
      tag: "falsch verglichen", rule: RULE, next: "Such von links die erste Stelle, an der sich die Ziffern unterscheiden – welche Ziffer ist dort größer?", row, short: diffShort };
  });
}

function vergleichen(level: Level, rng: Rng): Draft {
  const pairs = [comparePair(rng, level), comparePair(rng, level), comparePair(rng, level)];
  const [firstA, firstB] = pairs[0];
  const firstLenA = String(firstA).length;
  const firstLenB = String(firstB).length;
  const sign = (a: number, b: number) => (a < b ? 0 : a === b ? 1 : 2);
  const signs = ["<", "=", ">"];
  const compareLine = (a: number, b: number) => {
    const la = String(a).length;
    const lb = String(b).length;
    const result = `${fmt(a)} ${signs[sign(a, b)]} ${fmt(b)}`;
    if (a === b) return L(`${fmt(a)} und ${fmt(b)}`, `${fmt(a)} und ${fmt(b)}: gleich viele Stellen, alle Ziffern gleich.`, result);
    if (la !== lb) return L(`${fmt(a)} und ${fmt(b)}`, `Stellen zählen: ${fmt(a)} hat ${la} Stellen, ${fmt(b)} hat ${lb} Stellen – mehr Stellen heißt größer.`, [`${la} ${la < lb ? "<" : ">"} ${lb} Stellen`, result]);
    const p = firstDiff(a, b);
    return L(`${fmt(a)} und ${fmt(b)}`, `Gleich viele Stellen – von links vergleichen. Zuerst verschieden an der ${PLACE_NAME[p]}stelle.`,
      [`${digitAt(a, p)} ${signs[sign(digitAt(a, p), digitAt(b, p))]} ${digitAt(b, p)}`, result]);
  };
  return {
    steps: [{
      ...stepW(
        "Setze das richtige Zeichen ein.",
        pairs.map(([a, b], i) => text(`${fmt(a)}  `, selW(signs, sign(a, b), compareHints(a, b, 1 + i)), `  ${fmt(b)}`)),
        firstA === firstB
          ? `${fmt(firstA)} und ${fmt(firstB)}: Prüfe zuerst die Stellenzahl. Was fällt dir bei diesem Paar auf?`
          : firstLenA === firstLenB
            ? `${fmt(firstA)} und ${fmt(firstB)} haben gleich viele Stellen. Welche Ziffer entscheidet zuerst von links?`
            : `${fmt(firstA)} und ${fmt(firstB)}: Wie viele Stellen hat jede der beiden Zahlen?`,
        pairs.map(([a, b]) => `${fmt(a)} ${signs[sign(a, b)]} ${fmt(b)}`).join(" · "),
        [
          L("So vergleichst du", "Zuerst die Anzahl der Stellen. Bei gleich vielen Stellen von links Ziffer für Ziffer. Die Spitze des Zeichens zeigt zur kleineren Zahl."),
          ...pairs.map(([a, b]) => compareLine(a, b)),
        ],
      ),
      hintRetry: firstA === firstB
        ? undefined
        : firstLenA !== firstLenB
          ? `${fmt(firstA)} hat ${firstLenA} Stellen, ${fmt(firstB)} hat ${firstLenB} Stellen. Welche Zahl ist also größer?`
          : `Beide haben ${firstLenA} Stellen, an der ${PLACE_NAME[firstDiff(firstA, firstB)]}stelle stehen ${digitAt(firstA, firstDiff(firstA, firstB))} und ${digitAt(firstB, firstDiff(firstA, firstB))}. Welche Zahl ist dann größer?`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zahl-ordnen

function ordnen(level: Level, rng: Rng): Draft {
  const values = new Set<number>();
  if (level === 1) {
    const lead = randInt(rng, 1, 9);
    for (let d = 3; values.size < 4; d++) values.add(Number(String(lead) + String(makeNumber(rng, d, 0.3)).slice(0, d - 1)));
  } else if (level === 2) {
    const base = String(makeNumber(rng, randInt(rng, 5, 7), 0.2));
    for (let attempt = 0; attempt < 200 && values.size < 5; attempt++) {
      const s = base.split("");
      const j = randInt(rng, 1, s.length - 1);
      s[j] = String(randInt(rng, 0, 9));
      if (rng() < 0.4) { const k = randInt(rng, 1, s.length - 2); [s[k], s[k + 1]] = [s[k + 1], s[k]]; }
      values.add(Number(s.join("")));
    }
  } else {
    // Ziffern mit Nullen vertauscht (6006, 6060, 6600 …), auch mit einer Stelle mehr oder weniger
    const a = randInt(rng, 1, 9);
    let b = randInt(rng, 1, 9);
    if (b === a) b = (a % 9) + 1;
    const len = randInt(rng, 4, 5);
    const perms = new Set<string>();
    for (let attempt = 0; attempt < 300; attempt++) {
      const s = shuffle(rng, [String(a), String(b), ...Array(len - 2).fill("0")]).join("");
      if (s[0] !== "0") perms.add(s);
      const shorter = shuffle(rng, [String(a), String(b), ...Array(len - 3).fill("0")]).join("");
      if (shorter[0] !== "0" && rng() < 0.3) perms.add(shorter);
    }
    for (const p of shuffle(rng, [...perms])) {
      if (values.size >= 6) break;
      values.add(Number(p));
    }
  }
  const list = [...values];
  const ascending = rng() < 0.5;
  const sorted = [...list].sort((x, y) => (ascending ? x - y : y - x));
  // Lösungsweg: nach Stellenzahl gruppieren, dann von links vergleichen
  const byLen = new Map<number, number[]>();
  for (const v of [...list].sort((x, y) => x - y)) byLen.set(String(v).length, [...(byLen.get(String(v).length) ?? []), v]);
  const lens = [...byLen.keys()].sort((x, y) => x - y);
  const example = [...byLen.values()].find((group) => group.length >= 2);
  const worked: WorkedLine[] = [
    lens.length > 1
      ? L("Stellen zählen", "Mehr Stellen heißt größer.", lens.map((l) => `${l} Stellen: ${byLen.get(l)!.map(fmt).join(", ")}`))
      : L("Stellen zählen", `Alle Zahlen haben ${lens[0]} Stellen. Du musst also von links Ziffer für Ziffer vergleichen.`),
    ...(example ? [L("Von links vergleichen", `Bei gleich vielen Stellen vergleichst du von links, bis sich zwei Ziffern unterscheiden – z. B. an der ${PLACE_NAME[firstDiff(example[0], example[1])]}stelle.`,
      [`${fmt(example[0])} und ${fmt(example[1])}`, `${digitAt(example[0], firstDiff(example[0], example[1]))} < ${digitAt(example[1], firstDiff(example[0], example[1]))}`])] : []),
    L("Ordnen", ascending ? "Die kleinste zuerst." : "Die größte zuerst.", sorted.map(fmt).join(ascending ? " < " : " > ")),
  ];
  return {
    steps: [{
      ...stepW(
        `Ordne die Zahlen der Größe nach – ${ascending ? "die kleinste zuerst" : "die größte zuerst"}.`,
        [withSortMistakes(sortContent(rng, list.map((v) => ({ text: fmt(v), key: v })), ascending), ascending, { count: 0, compare: example ? 1 : 0, last: worked.length - 1 })],
        lens.length > 1
          ? `${fmt(byLen.get(lens[0])![0])} und ${fmt(byLen.get(lens[lens.length - 1])![0])}: Welche der beiden hat mehr Stellen?`
          : `${fmt(list[0])} und ${fmt(list[1])}: An welcher Stelle unterscheiden sie sich zuerst von links?`,
        sorted.map(fmt).join(ascending ? " < " : " > "),
        worked,
      ),
      hintRetry: lens.length > 1
        ? (ascending
          ? `${fmt(byLen.get(lens[0])![0])} hat ${lens[0]} Stellen, ${fmt(byLen.get(lens[lens.length - 1])![0])} hat ${lens[lens.length - 1]} Stellen, also ist ${fmt(byLen.get(lens[0])![0])} kleiner. Welche Zahlen haben so wenige Stellen wie ${fmt(byLen.get(lens[0])![0])}?`
          : `${fmt(byLen.get(lens[0])![0])} hat ${lens[0]} Stellen, ${fmt(byLen.get(lens[lens.length - 1])![0])} hat ${lens[lens.length - 1]} Stellen, also ist ${fmt(byLen.get(lens[lens.length - 1])![0])} größer. Welche Zahlen haben so viele Stellen wie ${fmt(byLen.get(lens[lens.length - 1])![0])}?`)
        : `${fmt(list[0])} und ${fmt(list[1])} haben beide ${lens[0]} Stellen, an der ${PLACE_NAME[firstDiff(list[0], list[1])]}stelle stehen ${digitAt(list[0], firstDiff(list[0], list[1]))} und ${digitAt(list[1], firstDiff(list[0], list[1]))}. Welche Zahl ist dann die größere?`,
    }],
  };
}

/** typische falsche Reihenfolgen beim Ordnen (als Kärtchen-Indizes) */
function withSortMistakes(node: Content, ascending: boolean, rows: { count: number; compare: number; last: number }): Content {
  if (node.t !== "sort") return node;
  const values = node.items.map((text) => Number(text.replace(/\D/g, "")));
  const dir = (a: number, b: number) => (ascending ? a - b : b - a);
  const correct = [...values].sort(dir);
  const len = (v: number) => String(v).length;
  const toOrder = (seq: number[]) => seq.map((v) => values.indexOf(v));
  const goal = ascending ? "die kleinste Zahl zuerst" : "die größte Zahl zuerst";
  const candidates: ({ seq: number[]; message: string; why: string } & Detail)[] = [];
  const RULE = "Mehr Stellen heißt größer. Bei gleich vielen Stellen von links Ziffer für Ziffer vergleichen.";
  // genau umgekehrt
  candidates.push({
    seq: [...correct].reverse(), message: `Genau andersherum – gefragt ist ${goal}.`,
    why: `Deine Reihenfolge stimmt, nur die Richtung nicht: Du hast ${ascending ? "mit der größten" : "mit der kleinsten"} Zahl angefangen.`,
    tag: "falsche Richtung", rule: RULE, next: `Lies die Aufgabe noch einmal – gesucht ist ${goal}.`, row: rows.last, short: `Gefragt ist ${goal}.`,
  });
  // wie Wörter nach der ersten Ziffer sortiert (Stellenzahl übersehen)
  const lex = [...values].sort((a, b) => (ascending ? 1 : -1) * String(a).localeCompare(String(b)));
  const lexPair = correct.flatMap((a, i) => correct.slice(i + 1).map((b) => [a, b])).find(([a, b]) => len(a) !== len(b) && lex.indexOf(a) > lex.indexOf(b));
  candidates.push({
    seq: lex, message: "Nicht nach der ersten Ziffer sortieren – zähle zuerst die Stellen.",
    why: "Du hast die Zahlen nach ihren ersten Ziffern geordnet, wie Wörter im Wörterbuch. Bei Zahlen zählt zuerst die Anzahl der Stellen.",
    tag: "nach erster Ziffer", rule: "Eine Zahl mit mehr Stellen ist immer größer, egal womit sie anfängt.", next: "Zähle zuerst bei jeder Zahl die Stellen.", row: rows.count,
    short: lexPair ? `${fmt(Math.max(...lexPair))} ist größer als ${fmt(Math.min(...lexPair))} – mehr Stellen.` : "Zuerst die Stellen zählen.",
  });
  // nur nach Stellenzahl sortiert, innerhalb gleich langer Zahlen nicht
  const byLength = node.items.map((_, i) => values[i]).sort((a, b) => (ascending ? len(a) - len(b) : len(b) - len(a)));
  if (new Set(values.map(len)).size > 1) candidates.push({
    seq: byLength, message: "Auch Zahlen mit gleich vielen Stellen musst du ordnen.",
    why: "Die Anzahl der Stellen hast du richtig beachtet – aber Zahlen mit gleich vielen Stellen nicht mehr geordnet.",
    tag: "nur Stellen gezählt", rule: RULE, next: "Vergleiche gleich lange Zahlen von links Ziffer für Ziffer – die größere Ziffer gehört zur größeren Zahl.", row: rows.compare,
    short: "Auch gleich lange Zahlen müssen geordnet werden.",
  });
  // zwei Nachbarn vertauscht – die kniffligsten zuerst (gleich lang, Unterschied weit rechts)
  const swaps = correct.slice(0, -1).map((a, i) => ({ i, a, b: correct[i + 1] }))
    .sort((x, y) => Number(len(y.a) === len(y.b)) - Number(len(x.a) === len(x.b)) || (len(x.a) === len(x.b) && len(y.a) === len(y.b) ? firstDiff(x.a, x.b) - firstDiff(y.a, y.b) : 0));
  const swapCandidates = swaps.map(({ i, a, b }) => {
    const seq = [...correct];
    [seq[i], seq[i + 1]] = [seq[i + 1], seq[i]];
    const same = len(a) === len(b);
    return {
      seq, message: `Schau dir ${fmt(a)} und ${fmt(b)} noch einmal genau an.`,
      why: same
        ? `${fmt(a)} und ${fmt(b)} haben beide ${len(a)} Stellen. Sie unterscheiden sich zuerst an der ${PLACE_NAME[firstDiff(a, b)]}stelle – nur diese Ziffer entscheidet.`
        : `${fmt(a)} und ${fmt(b)} haben verschieden viele Stellen.`,
      tag: "zwei vertauscht", rule: RULE, next: same ? `Vergleiche ${fmt(a)} und ${fmt(b)} von links Ziffer für Ziffer.` : "Zähle nach: Die Zahl mit mehr Stellen ist die größere.",
      row: same ? rows.compare : rows.count,
      short: same ? `An der ${PLACE_NAME[firstDiff(a, b)]}stelle: ${digitAt(a, firstDiff(a, b))} und ${digitAt(b, firstDiff(a, b))}.` : `${fmt(Math.max(a, b))} hat mehr Stellen.`,
    };
  });
  candidates.push(...swapCandidates.slice(0, 2));
  candidates.push(...swapCandidates.slice(2));
  // von rechts verglichen (Einer zuerst)
  const rev = (v: number) => String(v).split("").reverse().join("");
  candidates.push({
    seq: [...values].sort((a, b) => (ascending ? 1 : -1) * rev(a).localeCompare(rev(b))), message: "Vergleiche von links, nicht von rechts.",
    why: "Du hast auf die letzten Ziffern geschaut. Die Ziffern ganz links sind aber am meisten wert.",
    tag: "von rechts verglichen", rule: RULE, next: "Zähle zuerst die Stellen, und bei gleich vielen Stellen vergleichst du von links nach rechts.", row: rows.compare,
    short: "Von links vergleichen – dort stehen die großen Stellen.",
  });
  const seen = new Set([correct.join(",")]);
  const mistakes = candidates.filter((c) => {
    const key = c.seq.join(",");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 5).map(({ seq, ...c }) => ({ order: toOrder(seq), ...c }));
  return mistakes.length ? { ...node, mistakes } : node;
}

// ---------------------------------------------------------------------------
// zahl-ziffernraetsel

const DIGIT_WORDS = ["", "", "", "dreistellige", "vierstellige", "fünfstellige", "sechsstellige", "siebenstellige", "achtstellige"];

interface RiddleKind { q: string; t: string; a: number; wrongs: Mistake[]; how: string; /** false: erst ab Stufe 2/3 (lauter verschiedene Ziffern) */ basic?: boolean }

function riddleKinds(n: number): RiddleKind[] {
  const desc = (digits: number[]) => Number(digits.join(""));
  const distinctMax = (k: number) => desc([9, 8, 7, 6, 5, 4, 3, 2].slice(0, k));
  const distinctMin = desc([1, 0, 2, 3, 4, 5, 6].slice(0, n));
  const ascDistinct = desc([1, 2, 3, 4, 5, 6, 7].slice(0, n));
  const repeat = (digit: string) => Number(digit.repeat(n));
  const w = DIGIT_WORDS[n];
  const countWhy = `Deine Zahl hat nicht die richtige Anzahl an Stellen – gesucht ist eine ${w} Zahl.`;
  const cnt = (v: number, message = "Zähle die Stellen.") => mk(v, message, countWhy,
    { tag: "Stellen verzählt", rule: `Eine ${w} Zahl hat genau ${n} Stellen.`, next: "Zähle die Stellen deiner Zahl.", short: `Das sind ${String(v).length} Stellen, nicht ${n}.` });
  const swapLast = (x: number) => { const s = String(x); return Number(s.slice(0, -2) + s[s.length - 1] + s[s.length - 2]); };
  return [
    {
      q: `die größte ${w} Zahl`, t: "Größte Zahl", a: 10 ** n - 1, how: "An jede Stelle kommt die größte Ziffer, die 9.",
      wrongs: dflt<Mistake>({ rule: "Die größte Zahl: an jeder Stelle die größte Ziffer." }, [
        cnt(10 ** (n + 1) - 1),
        cnt(10 ** (n - 1) - 1),
        mk(9 * 10 ** (n - 1), "Nicht nur vorn – an jede Stelle gehört die größte Ziffer.", "Die Zahl wird am größten, wenn an JEDER Stelle die größte mögliche Ziffer steht. Die Nullen hinten kannst du noch viel größer machen.",
          { tag: "nur vorn groß", next: "Mach auch die hinteren Stellen so groß wie möglich.", short: "Auch hinten gehört die größte Ziffer hin." }),
        cnt(10 ** n, "Das ist schon die kleinste Zahl mit einer Stelle mehr."),
        mk(distinctMax(n), "Hier dürfen sich Ziffern wiederholen.", "In der Aufgabe steht nichts von verschiedenen Ziffern – jede Ziffer darf mehrmals vorkommen.",
          { tag: "unnötig verschieden", next: "Nimm an jeder Stelle die größte Ziffer – auch mehrmals dieselbe.", short: "Ziffern dürfen sich hier wiederholen." }),
      ]) as Mistake[],
    },
    {
      q: `die kleinste ${w} Zahl`, t: "Kleinste Zahl", a: 10 ** (n - 1), how: "Vorn steht die kleinste erlaubte Ziffer, die 1 (die 0 darf nicht vorn stehen), dahinter lauter Nullen.",
      wrongs: dflt<Mistake>({ rule: "Die kleinste Zahl: an jeder Stelle die kleinste erlaubte Ziffer – nur vorn keine 0." }, [
        cnt(10 ** n),
        cnt(10 ** (n - 2)),
        mk(repeat("1"), "Hinter der ersten Ziffer darf auch 0 stehen.", "Nur ganz vorn darf keine 0 stehen. An allen anderen Stellen ist die 0 erlaubt – und die 0 ist die kleinste Ziffer.",
          { tag: "0 vergessen", next: "Welche Ziffer ist die kleinste? Setz sie überall hin, wo es erlaubt ist.", short: "Hinter der 1 darf überall 0 stehen." }),
        mk(distinctMin, "Hier dürfen sich Ziffern wiederholen.", "In der Aufgabe steht nichts von verschiedenen Ziffern – die 0 darf also mehrmals vorkommen.",
          { tag: "unnötig verschieden", next: "Nimm an jeder Stelle die kleinste erlaubte Ziffer – auch mehrmals dieselbe.", short: "Die 0 darf mehrmals vorkommen." }),
      ]) as Mistake[],
    },
    {
      basic: false, q: `die größte ${w} Zahl mit lauter verschiedenen Ziffern`, t: "Größte, verschiedene Ziffern", a: distinctMax(n), how: "Nimm die größten Ziffern, jede nur einmal, von groß nach klein: 9, 8, 7, …",
      wrongs: dflt<Mistake>({ rule: "Jede Ziffer nur einmal – die größten zuerst, von groß nach klein." }, [
        mk(10 ** n - 1, "Keine Ziffer darf doppelt vorkommen.", "Jede Ziffer darf nur einmal vorkommen.",
          { tag: "Ziffer doppelt", next: "Nimm vorn die 9, dann die größte Ziffer, die noch übrig ist, und so weiter.", short: "Jede Ziffer nur einmal." }),
        cnt(distinctMax(n + 1)),
        cnt(distinctMax(n - 1)),
        mk(Number(String(distinctMax(n)).split("").reverse().join("")), "Die größte Ziffer gehört nach vorn.", "Du hast die richtigen Ziffern gewählt, aber in der falschen Reihenfolge.",
          { tag: "falsche Reihenfolge", rule: "Die Stelle ganz links ist am meisten wert – dorthin gehört die größte Ziffer.", next: "Ordne die Ziffern von groß nach klein.", short: "Die größte Ziffer gehört nach vorn." }),
        mk(swapLast(distinctMax(n)), "Die letzten beiden Ziffern stehen falsch herum.", "Die Reihenfolge stimmt bis auf die letzten beiden Ziffern.",
          { tag: "Ende vertauscht", next: "Ordne die Ziffern streng von groß nach klein – bis zur letzten Stelle.", short: "Auch die letzten beiden von groß nach klein." }),
      ]) as Mistake[],
    },
    {
      basic: false, q: `die kleinste ${w} Zahl mit lauter verschiedenen Ziffern`, t: "Kleinste, verschiedene Ziffern", a: distinctMin, how: "Vorn die 1 (die 0 darf nicht vorn stehen), an die zweite Stelle die 0, dann die übrigen Ziffern von klein nach groß.",
      wrongs: dflt<Mistake>({ rule: "Jede Ziffer nur einmal – die kleinsten zuerst, aber die 0 nicht ganz vorn." }, [
        mk(ascDistinct, "Die 0 darf nicht vorn stehen – aber an der zweiten Stelle schon.", "Die 0 ist die kleinste Ziffer. Ganz vorn darf sie nicht stehen, an der zweiten Stelle aber schon.",
          { tag: "0 vergessen", next: "Wo macht die 0 die Zahl am kleinsten, wenn sie nicht ganz vorn stehen darf?", short: "Die 0 gehört an die zweite Stelle." }),
        mk(Number([0, 1, 2, 3, 4, 5, 6].slice(0, n).join("")), "Eine Zahl darf nicht mit 0 anfangen.", `Mit der 0 vorn hätte deine Zahl nur ${n - 1} Stellen.`,
          { tag: "0 vorn", next: "Setz die 0 an die zweite Stelle.", short: "Die 0 darf nicht vorn stehen." }),
        mk(10 ** (n - 1), "Keine Ziffer darf doppelt vorkommen.", "Hier dürfen sich die Ziffern nicht wiederholen – die 0 darf also nur einmal vorkommen.",
          { tag: "Ziffer doppelt", next: "Nimm jede Ziffer nur einmal: erst die kleinsten erlaubten, dann aufsteigend.", short: "Die 0 darf nur einmal vorkommen." }),
        mk(swapLast(distinctMin), "Die letzten beiden Ziffern stehen falsch herum.", "Die Reihenfolge stimmt bis auf die letzten beiden Ziffern.",
          { tag: "Ende vertauscht", next: "Ordne die übrigen Ziffern streng von klein nach groß – bis zur letzten Stelle.", short: "Auch die letzten beiden von klein nach groß." }),
      ]) as Mistake[],
    },
    {
      q: `die größte ${w} gerade Zahl`, t: "Größte gerade Zahl", a: 10 ** n - 2, how: "Vorn überall 9 – nur die letzte Ziffer muss gerade sein: die größte gerade Ziffer ist 8.",
      wrongs: dflt<Mistake>({ rule: "Ob eine Zahl gerade ist, entscheidet nur die letzte Ziffer: 0, 2, 4, 6 oder 8." }, [
        mk(10 ** n - 1, "Eine gerade Zahl endet auf 0, 2, 4, 6 oder 8.", "Deine Zahl endet auf eine ungerade Ziffer.",
          { tag: "ungerade", next: "Nimm als letzte Ziffer die größte gerade Ziffer.", short: "Die letzte Ziffer muss gerade sein." }),
        mk(10 ** n - 10, "Es geht noch größer: Die letzte Ziffer darf auch 2, 4, 6 oder 8 sein.", "Deine Zahl ist gerade, aber nicht die größte.",
          { tag: "nicht die größte", next: "Nimm als letzte Ziffer die größte gerade Ziffer.", short: "Hinten geht eine größere gerade Ziffer." }),
        mk(repeat("8"), "Nur die letzte Ziffer muss gerade sein.", "Vorn dürfen auch ungerade Ziffern stehen.",
          { tag: "überall gerade", next: "Nimm vorn die größte Ziffer überhaupt.", short: "Vorn darf die 9 stehen." }),
        cnt(10 ** (n + 1) - 2),
      ]) as Mistake[],
    },
    {
      q: `die kleinste ${w} ungerade Zahl`, t: "Kleinste ungerade Zahl", a: 10 ** (n - 1) + 1, how: "Vorn die 1, dann Nullen – nur die letzte Ziffer muss ungerade sein: die kleinste ungerade Ziffer ist 1.",
      wrongs: dflt<Mistake>({ rule: "Ob eine Zahl ungerade ist, entscheidet nur die letzte Ziffer: 1, 3, 5, 7 oder 9." }, [
        mk(10 ** (n - 1), "Eine ungerade Zahl endet auf 1, 3, 5, 7 oder 9.", "Deine Zahl endet auf 0 – sie ist gerade.",
          { tag: "gerade", next: "Nimm als letzte Ziffer die kleinste ungerade Ziffer.", short: "Die letzte Ziffer muss ungerade sein." }),
        mk(repeat("1"), "Nur die letzte Ziffer muss ungerade sein.", "Dazwischen darf die 0 stehen – das macht die Zahl kleiner.",
          { tag: "überall ungerade", next: "Setz dazwischen die kleinste Ziffer überhaupt.", short: "Dazwischen darf die 0 stehen." }),
        mk(10 ** (n - 1) + 3, "Es gibt eine kleinere ungerade Endziffer.", "Deine Zahl ist ungerade, aber nicht die kleinste.",
          { tag: "nicht die kleinste", next: "Nimm als letzte Ziffer die kleinste ungerade Ziffer.", short: "Hinten geht eine kleinere ungerade Ziffer." }),
        cnt(10 ** n + 1),
      ]) as Mistake[],
    },
    {
      q: `die größte ${w} Zahl mit lauter geraden Ziffern`, t: "Größte, lauter gerade Ziffern", a: repeat("8"), how: "Erlaubt sind nur 0, 2, 4, 6 und 8 – an jede Stelle kommt die größte davon, die 8.",
      wrongs: dflt<Mistake>({ rule: "Lauter gerade Ziffern: an jeder Stelle darf nur 0, 2, 4, 6 oder 8 stehen." }, [
        mk(10 ** n - 1, "Die 9 ist eine ungerade Ziffer.", "Alle Ziffern müssen gerade sein – die 9 ist ungerade.",
          { tag: "ungerade Ziffer", next: "Welche ist die größte gerade Ziffer?", short: "Die 9 ist ungerade." }),
        mk(10 ** n - 2, "Nicht nur die letzte Ziffer muss gerade sein – jede.", "Deine Zahl ist gerade, aber vorn stehen ungerade Ziffern.",
          { tag: "nur Ende gerade", next: "Prüfe jede Ziffer einzeln: 0, 2, 4, 6 oder 8?", short: "Jede Ziffer muss gerade sein." }),
        cnt(Number("8".repeat(n + 1))),
        cnt(Number("8".repeat(n - 1))),
      ]) as Mistake[],
    },
    {
      q: `die kleinste ${w} Zahl mit lauter geraden Ziffern`, t: "Kleinste, lauter gerade Ziffern", a: 2 * 10 ** (n - 1), how: "Vorn darf keine 0 stehen und die 1 ist ungerade – die kleinste passende Ziffer ist die 2. Dahinter lauter Nullen.",
      wrongs: dflt<Mistake>({ rule: "Lauter gerade Ziffern: vorn keine 0, also mindestens die 2; sonst 0." }, [
        mk(10 ** (n - 1), "Die 1 ist eine ungerade Ziffer.", "Alle Ziffern müssen gerade sein – die 1 ist ungerade.",
          { tag: "ungerade Ziffer", next: "Welche ist die kleinste gerade Ziffer, die vorn stehen darf?", short: "Die 1 ist ungerade." }),
        mk(repeat("2"), "Hinter der ersten Ziffer darf die 0 stehen.", "Die 0 ist gerade und die kleinste Ziffer – sie darf überall stehen, nur nicht ganz vorn.",
          { tag: "0 vergessen", next: "Setz hinter die erste Ziffer die kleinste gerade Ziffer.", short: "Hinter der 2 darf überall 0 stehen." }),
        cnt(2 * 10 ** n),
        cnt(2 * 10 ** (n - 2)),
      ]) as Mistake[],
    },
    {
      q: `die kleinste ${w} Zahl mit lauter ungeraden Ziffern`, t: "Kleinste, lauter ungerade Ziffern", a: repeat("1"), how: "Erlaubt sind nur 1, 3, 5, 7 und 9 – an jede Stelle kommt die kleinste davon, die 1.",
      wrongs: dflt<Mistake>({ rule: "Lauter ungerade Ziffern: an jeder Stelle darf nur 1, 3, 5, 7 oder 9 stehen." }, [
        mk(10 ** (n - 1) + 1, "Die 0 ist eine gerade Ziffer.", "Alle Ziffern müssen ungerade sein – auch hinter der ersten Ziffer darf keine 0 stehen.",
          { tag: "gerade Ziffer", next: "Welche ist die kleinste ungerade Ziffer? Sie gehört an jede Stelle.", short: "Die 0 ist gerade." }),
        mk(10 ** (n - 1), "Die 0 ist eine gerade Ziffer.", "Alle Ziffern müssen ungerade sein – die 0 ist gerade.",
          { tag: "gerade Ziffer", next: "Welche ist die kleinste ungerade Ziffer?", short: "Die 0 ist gerade." }),
        cnt(Number("1".repeat(n + 1))),
        cnt(Number("1".repeat(n - 1))),
      ]) as Mistake[],
    },
    {
      q: `die größte ${w} Zahl, die auf 5 endet`, t: "Größte, endet auf 5", a: 10 ** n - 5, how: "Die letzte Ziffer ist festgelegt: 5. Vorn überall die größte Ziffer, die 9.",
      wrongs: dflt<Mistake>({ rule: "Die letzte Ziffer steht fest (5) – alle anderen Stellen möglichst groß." }, [
        mk(10 ** n - 1, "Die Zahl soll auf 5 enden.", "Deine Zahl endet nicht auf 5.",
          { tag: "Endziffer falsch", next: "Die letzte Ziffer ist vorgegeben. Welche?", short: "Die letzte Ziffer muss 5 sein." }),
        mk(Number("5".repeat(n)), "Nur die letzte Ziffer muss 5 sein.", "Vorn darf die größte Ziffer stehen.",
          { tag: "überall 5", next: "Nimm vorn die größte Ziffer überhaupt.", short: "Vorn darf die 9 stehen." }),
        cnt(10 ** (n + 1) - 5),
        cnt(10 ** (n - 1) - 5),
      ]) as Mistake[],
    },
    {
      q: `die kleinste ${w} Zahl, die auf 5 endet`, t: "Kleinste, endet auf 5", a: 10 ** (n - 1) + 5, how: "Die letzte Ziffer ist festgelegt: 5. Vorn die 1, dazwischen lauter Nullen.",
      wrongs: dflt<Mistake>({ rule: "Die letzte Ziffer steht fest (5) – alle anderen Stellen möglichst klein, vorn nicht 0." }, [
        mk(10 ** (n - 1), "Die Zahl soll auf 5 enden.", "Deine Zahl endet nicht auf 5.",
          { tag: "Endziffer falsch", next: "Die letzte Ziffer ist vorgegeben. Welche?", short: "Die letzte Ziffer muss 5 sein." }),
        mk(Number("1".repeat(n - 1) + "5"), "Dazwischen darf die 0 stehen.", "Zwischen der ersten und der letzten Ziffer ist die 0 erlaubt – und sie macht die Zahl am kleinsten.",
          { tag: "0 vergessen", next: "Setz dazwischen die kleinste Ziffer überhaupt.", short: "Dazwischen darf die 0 stehen." }),
        cnt(10 ** n + 5),
        cnt(10 ** (n - 2) + 5),
      ]) as Mistake[],
    },
  ];
}

function digitSum(n: number): number {
  return String(n).split("").reduce((a, c) => a + Number(c), 0);
}

function ziffernraetsel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = randInt(rng, 3, 8);
    const kinds = shuffle(rng, riddleKinds(n).filter((k) => k.basic !== false)).slice(0, 2);
    return {
      steps: [stepW("Finde die gesuchten Zahlen.", kinds.map((k, i) => text(`${capitalize(k.q)}: `, numW(k.a, k.wrongs.map((m) => ({ ...m, row: 1 + i }))))),
        `Bei ${n} Stellen: „${kinds[0].t}“: Welche Ziffer darf vorn stehen? „${kinds[1].t}“: Welche?`,
        kinds.map((k) => `${capitalize(k.q)}: ${fmt(k.a)}`).join(" · "),
        [
          L("Stellen", `Eine ${DIGIT_WORDS[n]} Zahl hat genau ${n} Stellen. Die Stelle ganz links ist am meisten wert – dort entscheidet sich zuerst, wie groß die Zahl wird.`),
          ...kinds.map((k) => L(k.t, k.how, fmt(k.a))),
        ])],
    };
  }
  if (level === 2) {
    const count = randInt(rng, 4, 6);
    const cards = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, count);
    if (!cards.includes(0) && rng() < 0.5) cards[0] = 0;
    const desc = [...cards].sort((a, b) => b - a);
    const asc = [...cards].sort((a, b) => a - b);
    const max = Number(desc.join(""));
    let min = Number(asc.join(""));
    let zeroFirst = min;
    if (asc[0] === 0) {
      const firstNonZero = asc.findIndex((d) => d > 0);
      const arranged = [asc[firstNonZero], ...asc.filter((_, i) => i !== firstNonZero)];
      min = Number(arranged.join(""));
      zeroFirst = Number(asc.join(""));
    }
    const shownCards = shuffle(rng, cards);
    const shownNumber = shownCards[0] === 0 ? -1 : Number(shownCards.join(""));
    const hasZero = asc[0] === 0;
    const swapLast = (x: number) => { const s = String(x); return Number(s.slice(0, -2) + s[s.length - 1] + s[s.length - 2]); };
    const allCards = "Du musst alle Karten benutzen – jede genau einmal.";
    const smallestFirst = hasZero ? asc.find((d) => d > 0)! : asc[0];
    return {
      steps: [{
        ...stepW(
        `Ziffernkarten: ${shownCards.join("  ·  ")}. Lege mit allen Karten die größte und die kleinste Zahl.`,
        [
          text("Größte Zahl: ", numW(max, dflt<Mistake>({ rule: "Größte Zahl: die Ziffern von groß nach klein – die Stelle ganz links ist am meisten wert.", row: 1 }, [
            mk(min, "Das ist die kleinste Zahl. Für die größte kommt die größte Ziffer nach vorn.", "Du hast die Ziffern von klein nach groß gelegt.",
              { tag: "kleinste gelegt", next: "Leg die größte Ziffer nach vorn, dann die nächstkleinere und so weiter.", short: "Für die größte Zahl: groß nach klein." }),
            shownNumber > 0 && mk(shownNumber, "Das ist nur die Reihenfolge der Karten – sortiere sie.", "Du hast die Karten so hingelegt, wie sie in der Aufgabe stehen.",
              { tag: "nicht sortiert", next: "Sortiere die Karten: die größte Ziffer nach vorn, dann absteigend.", short: "Die Karten müssen sortiert werden." }),
            mk(swapLast(max), "Fast – ordne bis zur letzten Stelle von groß nach klein.", "Bis auf die letzten beiden Ziffern stimmt die Reihenfolge.",
              { tag: "Ende vertauscht", next: "Die Ziffern müssen streng von groß nach klein stehen, auch die letzten beiden.", short: "Auch die letzten beiden von groß nach klein." }),
            mk(Number(desc.slice(0, -1).join("")), allCards, "Deine Zahl hat weniger Stellen, als es Karten gibt.",
              { tag: "Karte fehlt", rule: allCards, next: "Zähle nach: Deine Zahl muss so viele Stellen haben, wie es Karten gibt.", short: "Eine Karte fehlt." }),
          ]) as Mistake[])),
          text("Kleinste Zahl: ", numW(min, dflt<Mistake>({ rule: "Kleinste Zahl: die Ziffern von klein nach groß – aber die 0 darf nicht vorn stehen.", row: 2 }, [
            hasZero && mk(zeroFirst, "Eine Zahl darf nicht mit 0 anfangen.", "Mit der 0 vorn wäre die Zahl gar nicht so lang, wie es Karten gibt.",
              { tag: "0 vorn", next: "Überlege: Wo macht die 0 die Zahl am kleinsten, wenn sie nicht vorn stehen darf?", short: "Die 0 kommt an die zweite Stelle." }),
            hasZero && mk(Number(asc.filter((d) => d > 0).join("") + "0"), "Vorn darf die 0 nicht stehen – aber wo macht sie die Zahl am kleinsten?", "Die 0 steht bei dir ganz hinten, an der Stelle mit dem kleinsten Wert – dann rücken die anderen Ziffern nach vorn und werden viel mehr wert.",
              { tag: "0 ganz hinten", next: "Probiere, wie weit vorn die 0 stehen darf.", short: "Die 0 kommt an die zweite Stelle." }),
            mk(max, "Das ist die größte Zahl.", "Du hast die Ziffern von groß nach klein gelegt.",
              { tag: "größte gelegt", next: "Leg die kleinste erlaubte Ziffer nach vorn, dann aufsteigend.", short: "Für die kleinste Zahl: klein nach groß." }),
            shownNumber > 0 && mk(shownNumber, "Das ist nur die Reihenfolge der Karten – sortiere sie.", "Du hast die Karten so hingelegt, wie sie in der Aufgabe stehen.",
              { tag: "nicht sortiert", next: "Sortiere die Karten von klein nach groß (die 0 nicht nach vorn).", short: "Die Karten müssen sortiert werden." }),
            mk(swapLast(min), "Fast – ordne bis zur letzten Stelle von klein nach groß.", "Bis auf die letzten beiden Ziffern stimmt die Reihenfolge.",
              { tag: "Ende vertauscht", next: "Die Ziffern müssen streng von klein nach groß stehen, auch die letzten beiden.", short: "Auch die letzten beiden von klein nach groß." }),
          ]) as Mistake[])),
        ],
        hasZero
          ? `Die Karten sind ${shownCards.join(", ")}. Wo darf die 0 bei der kleinsten Zahl nicht stehen?`
          : `Die Karten sind ${shownCards.join(", ")}. Welche Karte kommt bei der größten Zahl nach vorn?`,
        `größte: ${fmt(max)} · kleinste: ${fmt(min)}`,
        [
          L("Stelle links zählt am meisten", "Dort entscheidet sich zuerst, wie groß die Zahl wird."),
          L("Größte Zahl", "Karten von groß nach klein legen.", [desc.join(", "), fmt(max)]),
          hasZero
            ? L("Kleinste Zahl", "Von klein nach groß – aber die 0 darf nicht vorn stehen: zuerst die kleinste Ziffer ungleich 0, dann die 0, dann der Rest.", fmt(min))
            : L("Kleinste Zahl", "Karten von klein nach groß legen.", [asc.join(", "), fmt(min)]),
        ],
        ),
        hintRetry: hasZero
          ? `Die kleinste Zahl beginnt mit der ${smallestFirst}, direkt danach kommt die 0. Welche Karte folgt dann?`
          : `Die größte Karte ist die ${desc[0]}, sie steht bei der größten Zahl ganz vorn. Welche Karte folgt danach?`,
      }],
    };
  }
  // Stufe 3: mehrere Bedingungen, Lösung per Durchsuchen
  for (let attempt = 0; attempt < 50; attempt++) {
    const n = randInt(rng, 3, 4);
    const biggest = rng() < 0.5;
    const q = randInt(rng, 6, n === 3 ? 20 : 26);
    const extra = pick(rng, ["verschieden", "gerade", "ungerade", "null", "verschieden-gerade"] as const);
    const test = (x: number) => {
      const s = String(x);
      if (digitSum(x) !== q) return false;
      const distinct = new Set(s).size === s.length;
      if (extra === "verschieden" && !distinct) return false;
      if (extra === "gerade" && x % 2 !== 0) return false;
      if (extra === "ungerade" && x % 2 !== 1) return false;
      if (extra === "null" && !s.includes("0")) return false;
      if (extra === "verschieden-gerade" && (!distinct || x % 2 !== 0)) return false;
      return true;
    };
    const lo = 10 ** (n - 1);
    const hi = 10 ** n - 1;
    const validAnswers: number[] = [];
    let plain = -1;
    for (let x = lo; x <= hi; x++) {
      if (digitSum(x) !== q) continue;
      if (biggest || plain < 0) plain = x;
      if (test(x)) validAnswers.push(x);
    }
    if (!validAnswers.length) continue;
    const answer = biggest ? validAnswers[validAnswers.length - 1] : validAnswers[0];
    const cond = {
      verschieden: "deren Ziffern alle verschieden sind",
      gerade: "die gerade ist",
      ungerade: "die ungerade ist",
      null: "die mindestens eine 0 enthält",
      "verschieden-gerade": "die gerade ist und lauter verschiedene Ziffern hat",
    }[extra];
    // weitere typische Fehler: andere Richtung, nicht die beste, Quersumme verrechnet
    const answerIndex = validAnswers.indexOf(answer);
    const opposite = biggest ? validAnswers[0] : validAnswers[validAnswers.length - 1];
    const second = biggest ? validAnswers[answerIndex - 1] ?? -1 : validAnswers[answerIndex + 1] ?? -1;
    const validPrefixes = new Set<string>();
    for (const value of validAnswers) {
      const digits = String(value);
      for (let length = 1; length <= n; length++) validPrefixes.add(digits.slice(0, length));
    }
    const word = biggest ? "größte" : "kleinste";
    const failText = (x: number) => {
      const t = String(x);
      if ((extra === "verschieden" || extra === "verschieden-gerade") && new Set(t).size !== t.length) return "dort kommt eine Ziffer doppelt vor";
      if ((extra === "gerade" || extra === "verschieden-gerade") && x % 2 !== 0) return "sie ist ungerade";
      if (extra === "ungerade" && x % 2 === 0) return "sie ist gerade";
      return "sie enthält keine 0";
    };
    const conditionName = {
      verschieden: "alle Ziffern verschieden",
      gerade: "gerade",
      ungerade: "ungerade",
      null: "mindestens eine 0",
      "verschieden-gerade": "gerade und alle Ziffern verschieden",
    }[extra];
    const answerDigits = String(answer);
    const digitSteps: WorkedLine[] = [];
    let prefix = "";
    for (let index = 0; index < n; index++) {
      const digit = Number(answerDigits[index]);
      const placeName = PLACE_NAME[n - index - 1];
      const order = Array.from({ length: 10 }, (_, value) => biggest ? 9 - value : value);
      const beforeChoice = order.slice(0, order.indexOf(digit));
      const rejected = beforeChoice.filter((candidate) => !(index === 0 && candidate === 0) && !validPrefixes.has(prefix + candidate));
      prefix += String(digit);
      const prefixSum = digitSum(Number(prefix));
      const remainingPlaces = n - index - 1;
      const remainingSum = q - prefixSum;
      const before = prefixSum - digit;
      const parts: string[] = [`${placeName}stelle: ${digit}.`];
      if (remainingPlaces === 0) {
        parts.push(`Bisher ${before}, bis ${q} fehlen ${q - before}${extra === "gerade" || extra === "verschieden-gerade" ? " – und die letzte Ziffer ist gerade" : extra === "ungerade" ? " – und die letzte Ziffer ist ungerade" : ""}.`);
      } else {
        if (rejected.length) parts.push(`Mit ${rejected.join(", ")} an dieser Stelle klappt es nicht mehr: Quersumme ${q} und „${conditionName}“ wären nicht zu erreichen.`);
        else if (index === 0 && !biggest && digit === 1) parts.push("Die 0 darf nicht vorn stehen.");
        parts.push(`Die restliche${remainingPlaces === 1 ? " Stelle muss" : `n ${remainingPlaces} Stellen müssen zusammen`} noch ${remainingSum} ergeben.`);
      }
      digitSteps.push(L(`${placeName}stelle wählen`, parts.join(" "),
        remainingPlaces ? [`Bisher: ${prefix} → Quersumme ${prefixSum}`, `Noch nötig: ${q} − ${prefixSum} = ${remainingSum}`] : [`${prefix} → Quersumme ${q}`]));
    }
    const sumWhy = `Die Quersumme deiner Zahl ist nicht ${q}.`;
    const lines3: WorkedLine[] = [
      L("Quersumme", `Die Quersumme ist die Summe aller Ziffern. Für die ${word} Zahl entscheidest du Stelle für Stelle von links.`),
      ...(plain !== answer && plain > 0 ? [L("Zweite Bedingung", `Nur mit der Quersumme wäre ${fmt(plain)} die ${word} Zahl – aber ${failText(plain)}. Also weiter${biggest ? " nach unten" : " nach oben"} suchen.`)] : []),
      ...digitSteps,
      L("Probe", "Quersumme und zweite Bedingung stimmen.", `${String(answer).split("").join(" + ")} = ${q}`),
    ];
    const plainRow = lines3.findIndex((l) => l.title === "Zweite Bedingung");
    const R3: Detail = { rule: `Gesucht: Quersumme ${q} und ${{ verschieden: "alle Ziffern verschieden", gerade: "gerade", ungerade: "ungerade", null: "mindestens eine 0", "verschieden-gerade": "gerade, alle Ziffern verschieden" }[extra]} – davon die ${word} Zahl.`, row: 1 };
    return {
      steps: [{
        ...stepW(
        `Gesucht ist die ${biggest ? "größte" : "kleinste"} ${DIGIT_WORDS[n]} Zahl mit der Quersumme ${q}, ${cond}.`,
        [text("Die Zahl heißt ", numW(answer, [
          mk(plain, "Die Quersumme stimmt – aber die zweite Bedingung ist nicht erfüllt.", `Deine Zahl hat die Quersumme ${q}, das ist gut – aber sie erfüllt die zweite Bedingung nicht.`,
            { ...R3, tag: "Bedingung vergessen", next: `Prüfe auch die zweite Bedingung: Gesucht ist eine Zahl, ${cond}.`, row: plainRow >= 0 ? plainRow : 1, short: `Bei ${fmt(plain)}: ${failText(plain)}.` }),
          mk(opposite, `Beide Bedingungen stimmen – aber gesucht ist die ${word} Zahl.`, `Deine Zahl passt zu beiden Bedingungen, ist aber die ${biggest ? "kleinste" : "größte"} solche Zahl.`,
            { ...R3, tag: "falsche Richtung", next: `Wähle von links an jeder Stelle die ${word} Ziffer, mit der es noch klappt.`, short: `Gesucht ist die ${word} Zahl.` }),
          mk(second, `Es gibt noch eine ${biggest ? "größere" : "kleinere"} Zahl, die passt.`, `Deine Zahl erfüllt beide Bedingungen, ist aber noch nicht die ${word}.`,
            { ...R3, tag: `nicht die ${word}`, next: `Geh von links vor: Welche Ziffer ist an der ersten Stelle die ${word}, mit der die Quersumme noch erreichbar ist?`, short: `Es geht noch ${biggest ? "größer" : "kleiner"}.` }),
        ].concat(fill(answer, [plain, opposite, second].filter((x) => x > 0 && x !== answer).map((x) => mk(x, "", "")), [
          mk(biggest ? answer - 1 : answer + 1, "Rechne die Quersumme nach.", sumWhy,
            { tag: "Quersumme falsch", rule: "Quersumme = Summe aller Ziffern.", next: `Addiere alle Ziffern deiner Zahl – es muss genau ${q} herauskommen.`, row: lines3.length - 1,
              short: `Quersumme ${digitSum(biggest ? answer - 1 : answer + 1)}, nicht ${q}.` }),
          mk(biggest ? answer + 1 : answer - 1, "Rechne die Quersumme nach.", sumWhy,
            { tag: "Quersumme falsch", rule: "Quersumme = Summe aller Ziffern.", next: `Addiere alle Ziffern deiner Zahl – es muss genau ${q} herauskommen.`, row: lines3.length - 1,
              short: `Quersumme ${digitSum(biggest ? answer + 1 : answer - 1)}, nicht ${q}.` }),
        ]).filter((m) => m.message !== ""))), ".")],
        `Die Quersumme ist ${q}. Welche Ziffer an der ersten Stelle lässt die Quersumme noch zu?`,
        `${fmt(answer)}: ${String(answer).split("").join(" + ")} = ${q}`,
        lines3,
        ),
        hintRetry: `Die erste Ziffer ist die ${answerDigits[0]}, für die ${n - 1 === 1 ? "letzte Stelle" : `${n - 1} übrigen Stellen`} bleiben noch ${q - Number(answerDigits[0])}. Welche Ziffer passt an die zweite Stelle?`,
      }],
    };
  }
  return ziffernraetsel(2, rng);
}

// ---------------------------------------------------------------------------

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

export const zahlenBlocks: BlockDef[] = [
  block("zahl-stellenwerttafel-eintragen", [1, 2, 3], tafelEintragen),
  block("zahl-stellenwerttafel-ablesen", [1, 2, 3], tafelAblesen),
  block("zahl-zahlwort-zu-zahl", [1, 2, 3], zahlwortZuZahl),
  block("zahl-zahl-zu-zahlwort", [1, 2, 3], zahlZuZahlwort),
  block("zahl-stellenwert-ziffer", [1, 2, 3], stellenwertZiffer),
  block("zahl-stufenzahlen", [1, 2, 3], stufenzahlen),
  block("zahl-vorgaenger-nachfolger", [1, 2, 3], vorgaengerNachfolger),
  block("zahl-vergleichen", [1, 2, 3], vergleichen),
  block("zahl-ordnen", [1, 2, 3], ordnen),
  block("zahl-ziffernraetsel", [1, 2, 3], ziffernraetsel),
];
