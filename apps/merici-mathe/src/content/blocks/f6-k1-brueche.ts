// Klasse 6, Kapitel 1 „Brüche und Dezimalzahlen“: inhaltsgleich mit Klasse 5, Kapitel 7.
// Die Generatoren werden unter eigener ID (f6-…) wiederverwendet – eigener Lernstand je Buch.
// Neu gegenüber Klasse 5 ist nur der Streifzug „Mischungsverhältnisse“ (mischungBlocks).
import type { BlockDef, Content, Level, Rng, WorkedLine } from "../types";
import { klasse6 } from "../catalog6";
import { bruecheBlocks, SHARE_COLORS, sharePic, sharePicture, shareWhole, splitWhole } from "./k7a-brueche";
import { dezimalBlocks } from "./k7b-dezimal";
import { completeF6Blocks } from "./util-f6-explain";
import { fracGap as makeFracGap, text as inlineText } from "./util-k7a";
import {
  circleParts as k7CircleParts, DEN_WORD as K7_DEN_WORD, fig as k7Fig, fracGap as k7FracGap, gcd as k7Gcd, mistake as k7Mistake,
  mixedGap as k7MixedGap, multiChoice as k7MultiChoice, num as k7Num, poly as k7Poly, range as k7Range, rectStrips as k7RectStrips,
  sample as k7Sample, step as k7Step, text as k7Text,
} from "./util-k7a";

const inF6 = new Set(klasse6.chapters.flatMap((chapter) => chapter.sections.flatMap((section) => section.blocks.map((block) => block.id))));

// nur Blöcke, die es in Klasse 6 gibt (der Streifzug „Triff den Bruch“ fehlt dort)
const f6BruecheAliases = [...bruecheBlocks, ...dezimalBlocks]
  .map((def) => ({ ...def, id: "f6-" + def.id }))
  .filter((def) => inF6.has(def.id));

type DraftTask = ReturnType<BlockDef["generate"]>;
type Obj = Record<string, unknown>;

/**
 * Erweitern/Kürzen als EINE Bruchkette (Zähler und Nenner nie in getrennten Zeilen):
 * $\displaystyle \frac{n}{d} = \frac{n \cdot k}{d \cdot k} = \frac{rn}{rd}$ bzw. mit „:“ beim Kürzen
 */
const fracChain = (n: number, d: number, op: "·" | ":", k: number, rn: number, rd: number) => {
  const o = op === "·" ? "\\cdot" : ":";
  return `$\\displaystyle \\frac{${n}}{${d}} = \\frac{${n} ${o} ${k}}{${d} ${o} ${k}} = \\frac{${rn}}{${rd}}$`;
};

function isObj(value: unknown): value is Obj {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function mapObjects(value: unknown, update: (object: Obj) => Obj): unknown {
  if (Array.isArray(value)) return value.map((item) => mapObjects(item, update));
  if (!isObj(value)) return value;
  const copy = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapObjects(item, update)]));
  return update(copy);
}

function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (isObj(value)) return Object.values(value).flatMap(allStrings);
  return [];
}

function numberAnswer(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (isObj(value) && value.gap === "number" && typeof value.answer === "number") return value.answer;
  return undefined;
}

function firstFraction(value: unknown): [number, number] | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstFraction(item);
      if (found) return found;
    }
  } else if (isObj(value)) {
    if (isObj(value.frac)) {
      const numerator = numberAnswer(value.frac.num);
      const denominator = numberAnswer(value.frac.den);
      if (numerator !== undefined && denominator !== undefined) return [numerator, denominator];
    }
    for (const item of Object.values(value)) {
      const found = firstFraction(item);
      if (found) return found;
    }
  }
  return undefined;
}

function readFraction(value: unknown): { numerator: number; denominator: number; whole?: number } | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = readFraction(item);
      if (found) return found;
    }
  } else if (isObj(value)) {
    if (isObj(value.frac)) {
      const numerator = numberAnswer(value.frac.num);
      const denominator = numberAnswer(value.frac.den);
      const whole = numberAnswer(value.frac.whole);
      if (numerator !== undefined && denominator !== undefined && denominator > 0) {
        return { numerator, denominator, ...(whole === undefined ? {} : { whole }) };
      }
    }
    for (const item of Object.values(value)) {
      const found = readFraction(item);
      if (found) return found;
    }
  }
  return undefined;
}

function collectFractions(value: unknown): { numerator: number; denominator: number; whole?: number }[] {
  if (Array.isArray(value)) return value.flatMap(collectFractions);
  if (!isObj(value)) return [];
  if (isObj(value.frac)) {
    const numerator = numberAnswer(value.frac.num);
    const denominator = numberAnswer(value.frac.den);
    const whole = numberAnswer(value.frac.whole);
    return numerator !== undefined && denominator !== undefined && denominator > 0
      ? [{ numerator, denominator, ...(whole === undefined ? {} : { whole }) }]
      : [];
  }
  return Object.values(value).flatMap(collectFractions);
}

function findGap(value: unknown, kind: string): Obj | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findGap(item, kind);
      if (found) return found;
    }
  } else if (isObj(value)) {
    if (value.gap === kind) return value;
    for (const item of Object.values(value)) {
      const found = findGap(item, kind);
      if (found) return found;
    }
  }
  return undefined;
}

function collectNumberGaps(value: unknown): Obj[] {
  if (Array.isArray(value)) return value.flatMap(collectNumberGaps);
  if (!isObj(value)) return [];
  if (value.gap === "number") return [value];
  return Object.values(value).flatMap(collectNumberGaps);
}

function fractionFeedbackRow(step: DraftTask["steps"][number], row: number): string {
  const line = step.worked?.[row];
  return line?.calc?.[0] ?? line?.text ?? "Prüfe diesen Schritt noch einmal.";
}

function improveAnteilAblesen(task: DraftTask): DraftTask {
  const fraction = firstFraction(task.steps);
  const numerator = fraction?.[0];
  const denominator = fraction?.[1];
  const steps = task.steps.map((step) => {
    let worked = step.worked;
    let explanation = step.explanation;
    let hint = step.hint;
    let content = step.content;
    if (denominator !== undefined && numerator !== undefined && /Welcher Anteil der Figur ist gefärbt/u.test(step.instruction)) {
      const coloredText = numerator === 1
        ? "Ein kleinstes Stück ist gefärbt"
        : `${numerator} der kleinsten Stücke sind gefärbt`;
      const countedText = numerator === 1
        ? `Ein Teil von ${denominator} gleich großen kleinsten Teilen ist gefärbt. Der Anteil ist ${numerator}/${denominator}.`
        : `${numerator} von ${denominator} gleich großen kleinsten Teilen sind gefärbt. Der Anteil ist ${numerator}/${denominator}.`;
      explanation = `Das kleinste Stück passt ${denominator}-mal in die Figur. ${coloredText}; damit sind ${numerator} von ${denominator} gleich großen kleinsten Teilen gefärbt: ${numerator}/${denominator}.`;
      worked = [
        { title: "Kleinste Teile im Ganzen zählen", text: `Das kleinste Stück passt ${denominator}-mal in die ganze Figur.`, calc: [`${denominator} kleinste Teile = 1 Ganzes`] },
        { title: "Gefärbte kleinste Teile zählen", text: `${coloredText}.` },
        { title: "Anteil als Bruch schreiben", text: countedText, calc: [`${numerator}/${denominator}`] },
      ];
      content = step.content.map((node) => mapObjects(node, (object) => {
        if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
        return {
          ...object,
          mistakes: object.mistakes.map((raw) => {
            if (!isObj(raw) || typeof raw.message !== "string") return raw;
            if (raw.message.includes("Wie oft passt das kleinste Stück")) return { ...raw, row: 0, short: worked?.[0]?.text ?? "Zähle die kleinsten Teile der ganzen Figur." };
            if (raw.message.includes("Zähle in Teilen so groß wie das kleinste Stück")) return { ...raw, row: 1, short: "Zähle die gefärbten kleinsten Teilstücke." };
            return raw;
          }),
        };
      }) as Content);
    }
    return { ...step, hint, explanation, worked, content };
  });
  return { ...task, steps };
}

function improveDarstellungPruefen(task: DraftTask, level: number): DraftTask {
  const intro = allStrings(task.intro ?? []).join(" ");
  const claim = intro.match(/(\d+)\s*\/\s*(\d+)\s+gefärbt/u);
  const claimedNumerator = claim ? Number(claim[1]) : undefined;
  const claimedDenominator = claim ? Number(claim[2]) : undefined;
  const actual = task.steps[1]?.explanation.match(/(\d+)\s+von\s+(\d+)\s+Teilen/u);
  const actualNumerator = actual ? Number(actual[1]) : undefined;
  const actualDenominator = actual ? Number(actual[2]) : undefined;

  const steps = task.steps.map((step) => {
    let worked = step.worked;
    const explanation = step.explanation;
    let content = step.content;
    const choice = step.content.find((node) => node.t === "choice");
    if (choice?.t !== "choice") return step;

    if (level === 3) {
      const target = step.instruction.match(/genau\s+(\d+)\s*\/\s*(\d+)/u);
      const targetNumerator = target ? Number(target[1]) : undefined;
      const targetDenominator = target ? Number(target[2]) : undefined;
      const entries = new Map<string, string>();
      for (const entry of explanation.split(/\s*[·;]\s*/u)) {
        const match = entry.match(/^([A-D]):\s*(.+)$/u);
        if (match) entries.set(match[1], match[2]);
      }
      if (targetNumerator !== undefined && targetDenominator !== undefined && ["A", "B", "C", "D"].every((label) => entries.has(label))) {
        const pictureLines: WorkedLine[] = ["A", "B", "C", "D"].map((label) => {
          const detail = entries.get(label)!;
          if (/Teile nicht gleich groß/u.test(detail)) return {
            title: `Bild ${label} auf gleiche Teilflächen prüfen`,
            text: `Die Teile in Bild ${label} sind nicht gleich groß. Deshalb kann die Einfärbung nicht als Bruch gleich großer Teile gelesen werden.`,
          };
          const ratio = detail.match(/(\d+)\s*\/\s*(\d+)/u);
          if (!ratio) return { title: `Bild ${label} prüfen`, text: `Vergleiche die gefärbten Teile in Bild ${label} mit dem gefragten Anteil.` };
          const n = Number(ratio[1]), d = Number(ratio[2]);
          // ohne Kreuzprodukt (in 1.1 nicht eingeführt): Teile zusammenfassen bzw. Teilzahl vergleichen
          const target = `${targetNumerator}/${targetDenominator}`;
          const group = d % targetDenominator === 0 ? d / targetDenominator : 0;
          const text = n === targetNumerator && d === targetDenominator
            ? `Bild ${label} zeigt genau ${target}.`
            : group > 1 && n === targetNumerator * group
              ? `Bild ${label} zeigt ${n}/${d}. Je ${group} Teile zusammengefasst ergeben ${target}.`
              : group > 1
                ? `Bild ${label} zeigt ${n}/${d}. Je ${group} Teile zusammengefasst wären es ${n / group === Math.floor(n / group) ? `${n / group}/${targetDenominator}` : "keine ganzen Teile"} – nicht ${target}.`
                : d === targetDenominator
                  ? `Bild ${label} zeigt ${n}/${d} – gleiche Teilzahl, aber andere Zahl gefärbter Teile als ${target}.`
                  : `Bild ${label} zeigt ${n}/${d} – eine andere Einteilung, das ist nicht ${target}.`;
          return { title: `Anteil in Bild ${label} vergleichen`, text, calc: [`${n}/${d}`] };
        });
        worked = pictureLines;
        content = step.content.map((node) => node.t !== "choice" ? node : {
          ...node,
          mistakes: (node.mistakes ?? []).map((mistake) => {
            const label = node.options[mistake.option];
            const row = ["A", "B", "C", "D"].indexOf(label);
            const omittedCorrect = node.answer.includes(mistake.option);
            return {
              ...mistake,
              message: omittedCorrect ? "Prüfe noch einmal jedes Bild einzeln." : "Diese Darstellung zeigt den gefragten Anteil nicht.",
              why: omittedCorrect
                ? "Beim Auswählen wurde möglicherweise ein Bild übersehen, dessen Anteil zur Frage passt."
                : entries.get(label) && /Teile nicht gleich groß/u.test(entries.get(label)!)
                  ? "Die Teile in dieser Darstellung haben unterschiedliche Größen und bilden daher keine gleich großen Bruchteile."
                  : "Der Bruch der gefärbten Teile ist nicht gleich dem gefragten Anteil.",
              tag: omittedCorrect ? "Bilder prüfen" : "Anteil vergleichen",
              rule: "Ein Bruch beschreibt gleich große Teile. Mehrere kleine Teile kannst du zu größeren zusammenfassen.",
              next: "Zähle die gefärbten und alle gleich großen Teile. Prüfe, ob du Teile so zusammenfassen kannst, dass der gefragte Anteil entsteht.",
              row,
              short: pictureLines[row]?.text ?? "Prüfe den Anteil in diesem Bild.",
            };
          }),
        } as Content);
      }
      return { ...step, worked, content };
    }

    if (claimedNumerator === undefined || claimedDenominator === undefined) return step;
    const equalParts = choice.options[choice.answer[0]] === "Stimmt.";
    content = step.content.map((node) => node.t !== "choice" ? node : {
      ...node,
      mistakes: (node.mistakes ?? []).map((mistake) => {
        const label = node.options[mistake.option];
        let message: string;
        let why: string;
        let rule: string;
        let next: string;
        if (level === 1 && /nicht (\d+) Teile/u.test(label)) {
          const count = Number(label.match(/nicht (\d+) Teile/u)?.[1]);
          message = `Das Bild enthält tatsächlich ${count} Teile. Prüfe zusätzlich, ob alle Teilflächen gleich groß sind.`;
          why = "Die Anzahl der Teile allein entscheidet noch nicht, ob sie einen Bruch des Ganzen bilden.";
          rule = "Ein Bruch zählt gleich große Teile; der Nenner beschreibt alle diese Teile.";
          next = "Vergleiche die Flächen der Teile und zähle erst dann den gefärbten Anteil.";
        } else if (/Zähler/u.test(label)) {
          message = "Die Zahl der gefärbten Teile stimmt; ein Zählerfehler liegt hier nicht vor.";
          why = "Der Zähler zählt die gefärbten Teile, und diese Anzahl passt zur Behauptung.";
          rule = "Der Zähler zählt gefärbte Teile; der Nenner zählt alle gleich großen Teile.";
          next = "Zähle gefärbte Teile und alle Teile und vergleiche beide Zahlen mit der Behauptung.";
        } else if (/Nenner/u.test(label)) {
          message = "Die Gesamtzahl aller Teile stimmt; ein Nennerfehler liegt hier nicht vor.";
          why = "Der Nenner beschreibt die Gesamtzahl der Teile und passt zur Darstellung.";
          rule = "Der Nenner zählt alle gleich großen Teile des Ganzen.";
          next = "Zähle gefärbte Teile und alle Teile und vergleiche beide Zahlen mit der Behauptung.";
        } else if (/gleich groß/u.test(label)) {
          message = "Die Teile sind gleich groß; prüfe die angegebenen Anzahlen im Bruch.";
          why = "Die Flächen sind gleich groß, daher entscheidet der Vergleich von Zähler und Nenner.";
          rule = "Der Zähler zählt gefärbte Teile; der Nenner zählt alle gleich großen Teile.";
          next = "Zähle die gefärbten Teile und danach alle Teile des Ganzen.";
        } else if (label === "Stimmt." && level === 1 && !equalParts) {
          message = "Prüfe nicht nur die Anzahl der Teile, sondern auch ihre Größe.";
          why = "Ein Bruch beschreibt gleich große Teile eines Ganzen. Das musst du zuerst am Bild prüfen.";
          rule = "Zähler und Nenner beschreiben gleich große Teile eines Ganzen.";
          next = "Vergleiche die Flächen der einzelnen Teile.";
        } else if (label === "Stimmt." && level === 2 && actualNumerator !== undefined && actualDenominator !== undefined) {
          const numeratorWrong = claimedNumerator !== actualNumerator;
          const denominatorWrong = claimedDenominator !== actualDenominator;
          // neutral: die falsche Zahl (Zähler oder Nenner) nicht nennen – das wäre die richtige Option
          void numeratorWrong; void denominatorWrong;
          message = "Zähle gefärbte Teile und alle Teile noch einmal und vergleiche beide Zahlen mit der Behauptung.";
          why = "Zähler und Nenner der Behauptung müssen beide zum Bild passen.";
          rule = "Der Zähler zählt gefärbte Teile; der Nenner zählt alle gleich großen Teile.";
          next = "Zähle zuerst die gefärbten Teile und danach sämtliche Teile des Ganzen.";
        } else if (label === "Stimmt." && level === 1 && equalParts) {
          message = "Die Teile haben die gleiche Größe; vergleiche ihre Anzahl mit der behaupteten Einteilung.";
          why = "Die Bruchangabe muss zur Anzahl der gleich großen Teile und zur gefärbten Fläche passen.";
          rule = "Der Nenner zählt alle gleich großen Teile und der Zähler die gefärbten Teile.";
          next = "Zähle alle Teile und prüfe, wie viele davon gefärbt sind.";
        } else {
          message = "Prüfe die Aussage am Bild und unterscheide gefärbte von allen Teilen.";
          why = "Zähler und Nenner beschreiben unterschiedliche Anzahlen im Bild.";
          rule = "Der Zähler zählt gefärbte Teile; der Nenner zählt alle gleich großen Teile.";
          next = "Zähle die gefärbten Teile und danach alle Teile des Ganzen.";
        }
        const row = Math.min(1, (step.worked?.length ?? 1) - 1);
        return { ...mistake, message, why, tag: "Bruchdarstellung geprüft", rule, next, row, short: fractionFeedbackRow(step, row) };
      }),
    } as Content);
    return { ...step, content };
  });
  return { ...task, steps };
}

function improveAnteilFaerben(task: DraftTask, level: number): DraftTask {
  const steps = task.steps.map((step) => {
    const choice = step.content.find((node) => node.t === "choice");
    if (level === 1 && /Wie viele Kästchen hat das Rechteck\?/u.test(step.instruction)) {
      const counts = step.explanation.match(/(\d+)\s*(?:Kästchen)?\s*:\s*(\d+)\s*=\s*(\d+)/u);
      const worked = step.worked?.map((line, index) => index !== 0 || !counts ? line : {
        ...line,
        title: "Gesamtzahl im Rechteck bestimmen",
        text: `Das Rechteck enthält insgesamt ${counts[1]} Kästchen. Diese Anzahl ist das Ganze, das anschließend in ${counts[2]} gleich große Teile geteilt wird.`,
        calc: [`${counts[1]} Kästchen insgesamt`],
      });
      return { ...step, hint: "Zähle Zeilen und Spalten und multipliziere für die Gesamtzahl. Teile diese Zahl anschließend durch den Nenner, um die Kästchen eines Anteils zu bestimmen.", worked };
    }
    if (level === 1 && /^Färbe /u.test(step.instruction) && step.worked?.length) {
      const shade = findGap(step.content, "shade");
      const total = shade && Array.isArray(shade.cells) ? (shade.cells as unknown[]).length : undefined;
      if (total === undefined) return step;
      const worked = [{ title: "Kästchen zählen", text: `Das Rechteck hat ${total} Kästchen.` }, ...step.worked.slice(1)];
      return { ...step, worked };
    }
    if (level !== 3 || choice?.t !== "choice" || !choice.multiple || !/Bei welchen Rechtecken/u.test(step.instruction)) {
      if (level === 3 && /Färbe .* der Figur/u.test(step.instruction)) {
        return { ...step, worked: step.worked?.map((line) => ({ ...line, text: line.text.replace(/das Rechteck/giu, "die Figur").replace(/im Rechteck/giu, "in der Figur") })) };
      }
      return step;
    }
    const fraction = step.instruction.match(/genau\s+(\d+)\s*\/\s*(\d+)/u);
    if (!fraction) return step;
    const numerator = Number(fraction[1]), denominator = Number(fraction[2]);
    const dimensions = choice.options.map((option) => option.match(/^(\d+)\s*[×x]\s*(\d+)\s*Kästchen$/u));
    if (dimensions.some((match) => !match)) return step;
    const worked: WorkedLine[] = choice.options.map((option, index) => {
      const width = Number(dimensions[index]![1]), height = Number(dimensions[index]![2]);
      const area = width * height;
      const coloredProduct = area * numerator;
      const remainder = coloredProduct % denominator;
      if (remainder === 0) {
        return {
          title: `${option} prüfen`,
          text: `${width} · ${height} = ${area} Kästchen. ${area} · ${numerator} : ${denominator} = ${coloredProduct / denominator} Kästchen lassen sich färben.`,
          calc: [`${width} · ${height} = ${area}`, `${area} · ${numerator} : ${denominator} = ${coloredProduct / denominator}`],
        };
      }
      return {
        title: `${option} prüfen`,
        text: `${width} · ${height} = ${area} Kästchen. Bei ${area} · ${numerator} : ${denominator} bleibt ein Rest von ${remainder}; es entsteht keine ganze Kästchenzahl.`,
        calc: [`${width} · ${height} = ${area}`, `${coloredProduct} = ${denominator} · ${Math.floor(coloredProduct / denominator)} + ${remainder}`],
      };
    });
    const answerSet = new Set(choice.answer);
    const content = step.content.map((node) => node.t !== "choice" ? node : {
      ...node,
      mistakes: (node.mistakes ?? []).map((mistake) => {
        const omittedCorrect = answerSet.has(mistake.option);
        const row = mistake.option;
        return {
          ...mistake,
          message: omittedCorrect ? "Prüfe noch einmal alle Rechtecke auf passende Teilbarkeit." : "Diese Fläche ergibt keine ganze Anzahl gefärbter Kästchen.",
          why: omittedCorrect
            ? "Beim Auswählen wurde möglicherweise ein Rechteck übersehen, dessen Fläche den gefragten Anteil in ganzen Kästchen zulässt."
            : "Die Kästchenzahl dieses Rechtecks lässt sich für den gefragten Bruch nicht ohne Rest aufteilen.",
          tag: "Teilbarkeit geprüft",
          rule: `Die gefärbte Kästchenzahl muss ganzzahlig sein: Fläche · ${numerator} : ${denominator}.`,
          next: "Multipliziere die Seitenlängen. Multipliziere das Flächenergebnis mit dem Zähler und teile durch den Nenner; prüfe, ob die gefärbte Kästchenzahl ganzzahlig ist.",
          row,
          short: worked[row]?.text ?? "Prüfe die Kästchenzahl und den Rest.",
        };
      }),
    } as Content);
    return { ...step, worked, content };
  });
  return { ...task, steps };
}

function improveErgaenzenGanzes(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!/Welcher Anteil .* ist noch übrig\?/u.test(step.instruction)) return step;
    const eaten = step.explanation.match(/Gegessen:\s*(.+?)\s*=\s*(\d+)\s*Stücke/u);
    const rest = step.explanation.match(/Übrig:\s*(\d+)\s*[−-]\s*(\d+)\s*=\s*(\d+)\s*Stücke/u);
    if (!eaten || !rest) return step;
    const eatenCount = Number(eaten[2]), total = Number(rest[1]), restCount = Number(rest[3]);
    const worked: WorkedLine[] = [
      { title: "Gegessene Stücke zusammenzählen", text: `Zusammen wurden ${eaten[1]} Stücke gegessen: ${eaten[1]} = ${eatenCount} Stücke.`, calc: [`${eaten[1]} = ${eatenCount}`] },
      { title: "Übrige Stücke bestimmen", text: `Von insgesamt ${total} Stücken wurden ${eatenCount} gegessen. ${total} − ${eatenCount} = ${restCount} Stücke bleiben übrig.`, calc: [`${total} − ${eatenCount} = ${restCount}`] },
      { title: "Zähler und Nenner deuten", text: "Der Zähler zählt die übrigen Stücke. Der Nenner zählt alle Stücke des ungeteilten Ganzen." },
    ];
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (!isObj(object.frac)) return object;
      const patchGap = (value: unknown, kind: "num" | "den"): unknown => {
        if (!isObj(value) || value.gap !== "number") return value;
        const row = kind === "num" ? 0 : 2;
        const feedback = kind === "num"
          ? {
            message: "Du hast vermutlich die gegessenen statt der übrigen Stücke eingetragen.",
            why: "Gesucht ist der Rest nach dem Essen, nicht die bereits verzehrte Menge.",
            tag: "Rest bestimmen",
            rule: "Der Rest ist die Gesamtzahl minus die bereits gegessene Anzahl.",
            next: "Zähle die gemeinsam gegessenen Stücke und ziehe diese Anzahl von der ursprünglichen Gesamtzahl ab.",
            short: "Zähle zuerst, wie viele Stücke gemeinsam gegessen wurden.",
          }
          : {
            message: "Der Nenner zählt alle Stücke des ursprünglichen Ganzen.",
            why: "Die gegessenen Stücke gehören weiterhin zur ursprünglichen Gesamtzahl.",
            tag: "Ganzes zählen",
            rule: "Der Nenner benennt die Einteilung des ganzen Lebensmittels in gleich große Stücke.",
            next: "Zähle alle Stücke, in die das Lebensmittel ursprünglich geteilt wurde.",
            short: "Der Nenner zählt alle Stücke des ungeteilten Ganzen.",
          };
        const mistakes = Array.isArray(value.mistakes) ? value.mistakes.map((mistake) => {
          if (!isObj(mistake) || typeof mistake.value !== "number") return mistake;
          if (kind === "num" && mistake.value === total) {
            return {
              ...mistake,
              message: "Hier steht die Gesamtzahl der Stücke. Der Zähler zählt nur die übrigen Stücke.",
              why: "Der Zähler gibt den Rest nach dem Essen an, nicht die Gesamtzahl.",
              tag: "Zähler als Rest",
              rule: "Der Zähler zählt nur die übrigen Stücke, der Nenner alle Stücke des Ganzen.",
              next: "Trage in den Zähler nur die nach dem Essen übrig gebliebenen Stücke ein.",
              short: "Der Zähler zählt die übrigen Stücke, nicht alle.",
              row: 2,
            };
          }
          return { ...mistake, ...feedback, row };
        }) : value.mistakes;
        return { ...value, mistakes };
      };
      const fraction = object.frac;
      return { ...object, frac: { ...fraction, num: patchGap(fraction.num, "num"), den: patchGap(fraction.den, "den") } };
    }) as Content);
    return { ...step, worked, content };
  });
  return { ...task, steps };
}

function improveRekonstruierenGanzes(task: DraftTask): DraftTask {
  const shadeStepIndex = task.steps.findIndex((step) => /Die gefärbte Fläche ist \d+\/\d+ eines Ganzen/u.test(step.instruction) && /Färbe Kästchen dazu/u.test(step.instruction));
  if (shadeStepIndex < 0) return task;
  const shadeStep = task.steps[shadeStepIndex];
  const fraction = shadeStep.instruction.match(/Die gefärbte Fläche ist (\d+)\/(\d+) eines Ganzen/u);
  if (!fraction) return task;
  const numerator = Number(fraction[1]), denominator = Number(fraction[2]);
  let colored = 0, unit = 0, whole = 0, missing = 0;
  if (numerator === 1) {
    const coloredMatch = shadeStep.explanation.match(/Die Fläche hat (\d+) Kästchen/u);
    const wholeMatch = shadeStep.explanation.match(/Das Ganze hat\s+(\d+)\s*[·×]\s*(\d+)\s*=\s*(\d+)\s*Kästchen/u);
    const missingMatch = shadeStep.explanation.match(/färbst (?:also )?(\d+) Kästchen dazu/u);
    if (!coloredMatch || !wholeMatch || !missingMatch) return task;
    colored = Number(coloredMatch[1]);
    unit = colored;
    whole = Number(wholeMatch[3]);
    missing = Number(missingMatch[1]);
  } else {
    const unitMatch = shadeStep.explanation.match(/1\/\d+ sind (\d+)\s*:\s*(\d+)\s*=\s*(\d+) Kästchen/u);
    const wholeMatch = shadeStep.explanation.match(/Das Ganze hat\s+(\d+)\s*[·×]\s*(\d+)\s*=\s*(\d+)\s*Kästchen/u);
    const missingMatch = shadeStep.explanation.match(/färbst (\d+) Kästchen dazu/u);
    if (!unitMatch || !wholeMatch || !missingMatch) return task;
    colored = Number(unitMatch[1]);
    unit = Number(unitMatch[3]);
    whole = Number(wholeMatch[3]);
    missing = Number(missingMatch[1]);
  }
  const firstStep = task.steps.findIndex((step, index) => index !== shadeStepIndex && step.instruction === "Wie groß ist das Ganze?");
  const steps = task.steps.map((step, index) => {
    if (index === shadeStepIndex) {
      const worked: WorkedLine[] = numerator === 1
        ? [
          { title: "Gefärbte Fläche als Anteil deuten", text: `${colored} Kästchen entsprechen ${numerator}/${denominator} des Ganzen.` },
          { title: "Ganzes berechnen", text: "Ein Ganzes besteht aus gleich großen Anteilen. Multipliziere die Fläche eines Anteils mit der Anzahl der Anteile.", calc: [`${colored} · ${denominator} = ${whole} Kästchen`] },
          { title: "Fehlende Kästchen ergänzen", text: `${whole} − ${colored} = ${missing} Kästchen fehlen noch. Färbe ${missing} Kästchen dazu.`, calc: [`${whole} − ${colored} = ${missing}`] },
        ]
        : [
          { title: "Kästchen pro Anteil bestimmen", text: `Die ${numerator} gleich großen gefärbten Teile umfassen zusammen ${colored} Kästchen. Ein Teil enthält ${colored} : ${numerator} = ${unit} Kästchen.`, calc: [`${colored} : ${numerator} = ${unit}`] },
          { title: "Ganzes berechnen", text: `Ein Ganzes besteht aus ${denominator} gleich großen Teilen. ${unit} · ${denominator} = ${whole} Kästchen.`, calc: [`${unit} · ${denominator} = ${whole}`] },
          { title: "Fehlende Kästchen ergänzen", text: `Von ${whole} Kästchen sind ${colored} schon gefärbt. ${whole} − ${colored} = ${missing} Kästchen fehlen noch.`, calc: [`${whole} − ${colored} = ${missing}`] },
        ];
      return { ...step, worked };
    }
    if (index !== firstStep) return step;
    const stepInstruction = numerator === 1
      ? `Die gefärbte Fläche ist ${numerator}/${denominator} eines Ganzen. Wie groß ist das Ganze?`
      : `Die gefärbte Fläche ist ${numerator}/${denominator} eines Ganzen. Wie groß ist das Ganze?`;
    const worked: WorkedLine[] = numerator === 1
      ? [
        { title: "Gefärbte Fläche bestimmen", text: `Die gefärbte Fläche umfasst ${colored} Kästchen und ist ${numerator}/${denominator} des Ganzen.`, calc: [`${colored} Kästchen`] },
        { title: "Größe des Ganzen berechnen", text: `Ein Ganzes besteht aus ${denominator} gleichen Anteilen. ${colored} · ${denominator} = ${whole} Kästchen.`, calc: [`${colored} · ${denominator} = ${whole}`] },
        { title: "Bruchteil und Ganzes unterscheiden", text: "Die gegebene Fläche ist nur ein Teil des Ganzen; der Nenner gibt an, wie viele gleich große Teile zusammen das Ganze bilden." },
      ]
      : [
        { title: "Kästchen für einen Anteil berechnen", text: `Die gefärbte Fläche umfasst ${colored} Kästchen und besteht aus ${numerator} gleich großen Teilen. Ein Teil enthält ${colored} : ${numerator} = ${unit} Kästchen.`, calc: [`${colored} : ${numerator} = ${unit}`] },
        { title: "Größe des Ganzen berechnen", text: `Das Ganze besteht aus ${denominator} gleich großen Teilen. ${unit} · ${denominator} = ${whole} Kästchen.`, calc: [`${unit} · ${denominator} = ${whole}`] },
        { title: "Anzahl der Teile im Ganzen beachten", text: "Der Nenner gibt an, aus wie vielen gleich großen Teilen das Ganze besteht." },
      ];
    let gapIndex = 0;
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
      const currentIndex = gapIndex++;
      const unitField = currentIndex === 0;
      const row = unitField ? 0 : 2;
      const feedback = unitField
        ? {
          message: numerator === 1 ? "Lies die gefärbten Kästchen in der Figur ab." : "Hier wird die Fläche eines einzigen gleich großen Teils gesucht.",
          why: numerator === 1 ? "Diese Zahl beschreibt die bereits gefärbte Fläche." : "Die ganze gefärbte Fläche verteilt sich auf mehrere gleich große Bruchteile.",
          tag: "Fläche bestimmen",
          rule: numerator === 1 ? "Die Kästchen der bekannten gefärbten Fläche stehen für den gegebenen Bruchteil." : "Wenn mehrere gleich große Anteile zusammen eine Fläche bilden, teilst du diese Fläche durch ihre Anzahl.",
          next: numerator === 1 ? "Zähle die Kästchen der gefärbten Fläche und vergleiche sie mit der Frage." : "Teile die Kästchenzahl der gefärbten Fläche gleichmäßig auf die gefärbten Bruchteile auf.",
          short: worked[0].text,
        }
        : {
          message: "Das Ganze besteht aus allen gleich großen Anteilen der Figur.",
          why: "Für das ganze Rechteck müssen alle gleich großen Bruchteile zusammengezählt werden.",
          tag: "Ganzes ergänzen",
          rule: "Der Nenner gibt an, aus wie vielen gleich großen Teilen das Ganze besteht.",
          next: "Prüfe, wie viele gleich große Anteile das ganze Rechteck umfasst.",
          short: "Der Nenner beschreibt, aus wie vielen gleich großen Teilen das Ganze besteht.",
        };
      const mistakes = object.mistakes.map((mistake) => {
        if (!isObj(mistake)) return mistake;
        const generic = typeof mistake.message !== "string" || /Rechenschritt daneben|Prüfe den Rechenschritt/.test(mistake.message);
        return generic ? { ...mistake, ...feedback, row } : { ...mistake, row };
      });
      return { ...object, mistakes };
    }) as Content);
    return { ...step, instruction: stepInstruction, worked, content };
  });
  return { ...task, steps };
}

function improveStammbruecheVergleichen(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  if (!step) return task;
  let worked = step.worked;
  let content = step.content;

  if (level <= 2) {
    // bildgestützt vergleichen (wie im Generator): gleich viele Stücke – oder gleich viele fehlende Stücke
    const pair = step.explanation.match(/(\d+)\/(\d+)\s*([<>=])\s*(\d+)\/(\d+)/u);
    if (pair) {
      const a = Number(pair[1]), b = Number(pair[2]), relation = pair[3], c = Number(pair[4]), d = Number(pair[5]);
      const sameCount = a === c;
      const missing = b - a;
      worked = sameCount
        ? [
          { title: "Anteile lesen", text: `Links sind es ${a}/${b}, rechts ${c}/${d}. In beiden Bildern sind gleich viele Stücke gefärbt: ${a}.` },
          { title: "Größe der Stücke vergleichen", text: `Je mehr Stücke das Ganze hat, desto kleiner ist jedes Stück. Die ${b > d ? "linken" : "rechten"} Stücke sind kleiner.`, calc: [`${a}/${b} ${relation} ${c}/${d}`] },
        ]
        : [
          { title: "Fehlende Stücke zählen", text: `Bis zum Ganzen fehlen bei ${a}/${b} noch ${missing} Stück${missing === 1 ? "" : "e"}, bei ${c}/${d} ebenfalls ${d - c}.` },
          { title: "Größe der fehlenden Stücke vergleichen", text: `Beim größeren Nenner sind die fehlenden Stücke kleiner. Dort fehlt weniger bis zum Ganzen, der Anteil ist also größer.`, calc: [`${a}/${b} ${relation} ${c}/${d}`] },
        ];
      const guide = sameCount
        ? "Bei gleich vielen Stücken entscheidet die Größe der Stücke: Je größer der Nenner, desto kleiner das Stück."
        : "Vergleiche, wie viel jeweils bis zum Ganzen fehlt und wie groß diese Stücke sind.";
      content = step.content.map((node) => mapObjects(node, (object) => {
        if (object.gap !== "select" || !Array.isArray(object.mistakes)) return object;
        const mistakes = object.mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number") return raw;
          const selected = Array.isArray(object.options) ? String(object.options[raw.option]) : "";
          const message = selected === "="
            ? "Die Nenner sind verschieden – die Stücke sind also nicht gleich groß."
            : sameCount
              ? "Mehr Stücke aus demselben Ganzen – sind die Stücke dann größer oder kleiner?"
              : "Vergleiche nicht nur die Zahlen, sondern die Größe der Stücke, die bis zum Ganzen fehlen.";
          return { ...raw, message, why: guide, tag: "Anteile vergleichen", rule: "Aus demselben Ganzen gilt: Je mehr Stücke, desto kleiner ist jedes Stück.", next: guide, row: 1, short: guide };
        });
        return { ...object, mistakes };
      }) as Content);
    }
  } else if (level === 3 && step.content.some((node) => node.t === "sort")) {
    const ordered = step.explanation.split("→").at(-1)?.match(/\d+\/\d+/gu) ?? [];
    if (ordered.length === 3) {
      const descending = step.explanation.includes(" > ");
      const relation = descending ? ">" : "<";
      const first = ordered[0].match(/(\d+)\/(\d+)/u);
      const numerator = first ? Number(first[1]) : undefined;
      if (numerator !== undefined) {
        worked = [
          { title: "Gleichen Zähler nutzen", text: `Alle drei Brüche haben den Zähler ${numerator}. Bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer.` },
          { title: "Brüche in der gefragten Richtung ordnen", text: `Deshalb lautet die ${descending ? "absteigende" : "aufsteigende"} Reihenfolge: ${ordered.join(` ${relation} `)}.`, calc: [`${ordered.join(` ${relation} `)}`] },
        ];
        content = step.content.map((node) => mapObjects(node, (object) => {
          if (object.t !== "sort" || !Array.isArray(object.items) || !Array.isArray(object.answer)) return object;
          const values = object.items.map((item) => typeof item === "string" ? item.match(/(\d+)\/(\d+)/u) : null);
          if (values.some((match) => !match)) return object;
          const correct = object.answer as number[];
          const candidateOrders: number[][] = [];
          const permute = (prefix: number[], remaining: number[]) => {
            if (remaining.length === 0) candidateOrders.push(prefix);
            else remaining.forEach((value, index) => permute([...prefix, value], remaining.filter((_, i) => i !== index)));
          };
          permute([], object.items.map((_, index) => index));
          const mistakes = candidateOrders.filter((order) => order.some((value, index) => value !== correct[index])).map((order) => {
            const violation = order.slice(1).findIndex((rightIndex, index) => {
              const leftIndex = order[index];
              const leftMatch = values[leftIndex]!;
              const rightMatch = values[rightIndex]!;
              const leftValue = Number(leftMatch[1]) / Number(leftMatch[2]);
              const rightValue = Number(rightMatch[1]) / Number(rightMatch[2]);
              return descending ? leftValue < rightValue : leftValue > rightValue;
            });
            const position = violation < 0 ? 0 : violation;
            const left = values[order[position]]!;
            const right = values[order[position + 1]]!;
            const leftIsSmaller = Number(left[1]) * Number(right[2]) < Number(right[1]) * Number(left[2]);
            void leftIsSmaller;
            const byDenominator = order.every((value, index) => value === correct[correct.length - 1 - index]);
            return {
              order,
              message: byDenominator
                ? "Du hast nach der Größe der Nenner geordnet. Größerer Nenner heißt aber: kleinere Stücke."
                : "Prüfe die Reihenfolge an den benachbarten Brüchen.",
              why: "Bei gleichem Zähler entscheidet die Größe der Stücke – und die hängt vom Nenner ab.",
              tag: "Reihenfolge vergleichen",
              rule: "Bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer.",
              next: `Größerer Nenner heißt kleinere Stücke. Ordne die Brüche danach ${descending ? "vom größten zum kleinsten" : "vom kleinsten zum größten"} Anteil.`,
              row: 1,
              short: `Vergleiche ${left[1]}/${left[2]} und ${right[1]}/${right[2]} nach ihren Nennern.`,
            };
          });
          return { ...object, mistakes };
        }) as Content);
      }
    }
  } else if (level === 3 && task.context?.startsWith("stueckzahl:")) {
    // „Ole: 4/6, Hanna: 1/3 = 2/6 → Ole hat mehr gegessen.“ – mit dem Hauptnenner des Generators
    const parsed = step.explanation.match(/^\s*([^:,]+):\s*(\d+)\/(\d+),\s*([^:,]+):\s*(\d+)\/(\d+)\s*=\s*(\d+)\/(\d+)\s*→\s*(.+)$/u);
    if (parsed) {
      const [, nameA, nA, dA, nameB, nB, dB, nB2, dB2, verdict] = parsed;
      const factor = Number(dB2) / Number(dB);
      worked = [
        { title: "Anteile aufschreiben", text: `${nameA.trim()} isst ${nA}/${dA}, ${nameB.trim()} isst ${nB}/${dB} vom gleich großen Ganzen.` },
        { title: "Stücke umrechnen", text: `Ein Stück von ${nameB.trim()} ist so groß wie ${factor} Stücke von ${nameA.trim()}: ${nB}/${dB} = ${nB2}/${dB2}.`, calc: [`${nB}/${dB} = ${nB2}/${dB2}`] },
        { title: "Vergleichen", text: verdict.trim(), calc: [`${nA}/${dA} ${Number(nA) > Number(nB2) ? ">" : Number(nA) < Number(nB2) ? "<" : "="} ${nB2}/${dB2}`] },
      ];
      const guide = `Ein Stück von ${nameB.trim()} ist so groß wie ${factor} Stücke von ${nameA.trim()} – rechne die Stücke von ${nameB.trim()} um.`;
      content = step.content.map((node) => mapObjects(node, (object) => {
        if (object.t !== "choice" || !Array.isArray(object.mistakes)) return object;
        const mistakes = object.mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number") return raw;
          return { ...raw, message: "Vergleiche nicht nur die Anzahl der Stücke – die Stücke sind verschieden groß.", why: guide, tag: "Bruchteile vergleichen", rule: "Anteile vom gleichen Ganzen vergleichst du, wenn die Stücke gleich groß sind.", next: guide, row: 1, short: guide };
        });
        return { ...object, mistakes };
      }) as Content);
    }
  }
  return { ...task, steps: task.steps.map((item, index) => index === 0 ? { ...item, worked, content } : item) };
}

function improveAnteilSachsituation(task: DraftTask, level: number): DraftTask {
  if (level === 1) {
    const step = task.steps[0];
    const denominator = firstFraction(step.content)?.[1];
    if (denominator === undefined) return task;
    const worked: WorkedLine[] = [
      { title: "Gerechte Teilung deuten", text: `Bei ${denominator} Personen wird das Ganze in ${denominator} gleich große Teile geteilt.` },
      { title: "Anteil einer Person angeben", text: `Eine Person bekommt genau einen dieser Teile. Daher ist ihr Anteil 1/${denominator}.`, calc: [`1 von ${denominator} Teilen = 1/${denominator}`] },
    ];
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
      const isNumerator = object.answer === 1;
      return { ...object, mistakes: object.mistakes.map((raw) => isObj(raw) ? { ...raw, message: "Eine Person bekommt einen Teil der gerechten Aufteilung.", why: "Bei einer gerechten Teilung erhält jede Person einen der gleich großen Teile.", tag: "Gerechte Teilung", rule: "Der Zähler zählt die Teile für eine Person; der Nenner zählt alle gleich großen Teile.", next: "Schreibe den Anteil einer Person als einen Teil von allen gleich großen Teilen.", row: isNumerator ? 1 : 0, short: "Jede Person erhält einen der gleich großen Teile." } : raw) };
    }) as Content);
    return { ...task, steps: task.steps.map((item, index) => index === 0 ? { ...item, worked, content } : item) };
  }

  if (level === 2) {
    const step = task.steps[0];
    const whole = firstFraction(step.content);
    if (!whole) return task;
    const [numerator, denominator] = whole;
    const group = step.instruction.match(/bekommen (\d+) Kinder zusammen/u);
    const worked: WorkedLine[] = group
      ? [
        { title: "Anteil eines Kindes bestimmen", text: `Das Ganze wird auf ${denominator} Kinder verteilt. Ein Kind erhält 1/${denominator}.` },
        { title: "Anteile der Gruppe zusammenzählen", text: `${group[1]} Kinder erhalten je 1/${denominator}. Also sind es ${group[1]} gleich große Teile von ${denominator}: ${numerator}/${denominator}.`, calc: [`${group[1]} · 1/${denominator} = ${numerator}/${denominator}`] },
      ]
      : [
        { title: "Stücke der beiden Kinder addieren", text: (() => { const match = step.explanation.match(/(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)/u); return match ? `Die Kinder haben ${match[1]} und ${match[2]} Stücke genommen. Addiere: ${match[1]} + ${match[2]} = ${match[3]}.` : "Addiere die Stückzahlen der beiden Kinder."; })() },
        { title: "Anteil am ursprünglichen Ganzen schreiben", text: `Insgesamt gibt es ${denominator} gleich große Stücke. Der Zähler zählt die gemeinsam genommenen Stücke; der Nenner bleibt ${denominator}.`, calc: [`${numerator}/${denominator}`] },
      ];
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
      const field = isObj(object) ? object : {};
      const answer = typeof field.answer === "number" ? field.answer : undefined;
      const isDenominator = answer === denominator;
      const row = group ? (isDenominator ? 0 : 1) : (isDenominator ? 1 : 0);
      return { ...object, mistakes: object.mistakes.map((raw) => isObj(raw) ? isDenominator
        ? { ...raw, message: "Der Nenner zählt weiterhin alle Stücke des ursprünglichen Ganzen.", why: "Die Teilgruppe ändert nicht, in wie viele gleich große Stücke das Ganze aufgeteilt wurde.", tag: "Ganzes zählen", rule: "Der Nenner beschreibt die Gesamtzahl der gleich großen Stücke des Ganzen.", next: `Zähle alle Stücke, in die das Lebensmittel zu Beginn geteilt wurde.`, row, short: group ? "Der Nenner zählt alle Kinder beziehungsweise alle ursprünglichen Teile." : "Der Nenner bleibt die Gesamtzahl der ursprünglichen Stücke." }
        : group
          ? { ...raw, message: "Diese Zahl muss die Stücke aller Kinder der Gruppe zusammenfassen.", why: "Der Zähler zählt die Teile für die ganze Gruppe, nicht nur für ein Kind.", tag: "Gruppenanteil", rule: "Bei gleich großen Anteilen addierst du einen Anteil für jedes Kind der Gruppe.", next: "Nimm einen gleich großen Anteil für jedes Kind der Gruppe und zähle diese Anteile zusammen.", row, short: "Zähle einen gleich großen Teil für jedes Kind der Gruppe." }
          : { ...raw, message: "Der Zähler zählt die Stücke beider Kinder zusammen.", why: "Nur die Stücke eines Kindes zu zählen lässt den Anteil des anderen Kindes aus.", tag: "Stücke addieren", rule: "Für den gemeinsamen Anteil werden die genommenen Stückzahlen addiert.", next: "Addiere die Stückzahl des ersten Kindes und die des zweiten Kindes.", row, short: "Addiere die Stücke der beiden Kinder." } : raw) };
    }) as Content);
    return { ...task, steps: task.steps.map((item, index) => index === 0 ? { ...item, hint: group ? "Jedes Kind erhält einen gleich großen Anteil. Zähle, wie viele solcher Anteile die genannte Gruppe zusammen erhält." : item.hint, worked, content } : item) };
  }

  const first = task.steps[0];
  const table = first?.content.find((node) => node.t === "table");
  if (!first || table?.t !== "table" || !task.steps[1]) return task;
  const participantRows = table.rows.slice(0, -1).map((row) => {
    const name = allStrings(row[0]).join("");
    const parts = findGap(row[1], "number");
    const count = parts && typeof parts.answer === "number" ? parts.answer : Number(allStrings(row[1]).join(""));
    return { name, count };
  });
  const total = findGap(table.rows.at(-1)?.[1], "number")?.answer;
  if (!participantRows.length || typeof total !== "number") return task;
  const intro = allStrings(task.intro ?? []).join(" ");
  const ratio = intro.match(/Für je (\d+) Teile von ([\p{L}]+) bekommt ([\p{L}]+) (\d+) Teile/u);
  const hint = ratio
    ? "Die Verhältnisangabe nennt die Teilzahlen in der Reihenfolge der Namen. Achte darauf, welche Zahl zu welchem Kind gehört, und addiere anschließend alle Teilezahlen."
    : "Wandle jede Verhältnisangabe in gleich große Teile um. Nutze den genannten Faktor für die verglichene Teilezahl und addiere anschließend die Teilezahlen aller Kinder.";
  const workedFirst: WorkedLine[] = [
    ...participantRows.map((participant) => ({ title: `${participant.name}: Verhältnisanteile`, text: `${participant.name} erhält ${participant.count === 1 ? "ein gleich großes Teil" : `${participant.count} gleich große Teile`}.` })),
    { title: "Teile des Ganzen bestimmen", text: `Zusammen sind es ${participantRows.map((item) => item.count).join(" + ")} = ${total} gleich große Teile.`, calc: [`${participantRows.map((item) => item.count).join(" + ")} = ${total}`] },
  ];
  const workedSecond = participantRows.map((participant) => ({
    title: `Anteil für ${participant.name} angeben`,
    text: `${participant.name} erhält ${participant.count} von ${total} gleich großen Teilen. Daher ist der Anteil ${participant.count}/${total}.`,
    calc: [`${participant.count}/${total}`],
  }));
  const patchedFirst = first.content.map((node) => {
    if (node.t !== "table") return node;
    const rows = node.rows.map((row, rowIndex) => {
      const raw = findGap(row[1], "number");
      if (!raw || !Array.isArray(raw.mistakes)) return row;
      const isTotal = rowIndex === node.rows.length - 1;
      const workedRow = isTotal ? participantRows.length : Math.min(rowIndex, participantRows.length - 1);
      const feedback = isTotal
        ? { message: "Zähle die zugeteilten Teile aller Kinder zusammen.", why: "Die Gesamtteilezahl ist die Summe der Verhältnisanteile, nicht die Kinderzahl.", tag: "Teile addieren", rule: "Das Ganze besteht aus der Summe aller zugeteilten gleich großen Teile.", next: "Addiere die Teilezahlen aus jeder Kinderzeile der Tabelle.", short: "Addiere die Teilezahlen aller Kinder." }
        : { message: `Prüfe die Verhältnisangabe für ${participantRows[workedRow]?.name ?? "dieses Kind"}.`, why: ratio ? "Bei einem Verhältnis a:b muss die erste Teilezahl dem zuerst genannten Kind und die zweite Teilezahl dem zweiten Kind zugeordnet werden." : "Die Verhältnisangabe legt fest, wie viele gleich große Teile jede Person erhält.", tag: "Verhältnis lesen", rule: "Jede Verhältnisangabe vergleicht die Teilezahlen der genannten Personen.", next: ratio ? "Lies beide Namen in der Reihenfolge des Verhältnistextes und ordne die Teilezahlen zu." : "Wandle jede Angabe „so viel wie“ in eine Multiplikation der verglichenen Teilezahl um.", short: ratio ? "Ordne die Verhältniszahlen den genannten Kindern zu." : "Wende den genannten Faktor auf die Vergleichsmenge an." };
      const cells = row.map((cell) => mapObjects(cell, (object) => {
        if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
        return { ...object, mistakes: object.mistakes.map((mistake) => isObj(mistake) ? { ...mistake, ...feedback, row: workedRow } : mistake) };
      }) as typeof cell);
      return cells;
    });
    return { ...node, rows };
  });
  const askAll = participantRows.map((participant, index) => mapObjects(inlineText(`${participant.name}: `, makeFracGap(participant.count, total)), (object) => {
    if (!isObj(object.frac)) return object;
    const patchField = (raw: unknown, kind: "num" | "den"): unknown => {
      if (!isObj(raw) || raw.gap !== "number" || !Array.isArray(raw.mistakes)) return raw;
      const feedback = kind === "num"
        ? { message: `Der Zähler für ${participant.name} muss die Teile dieser Person zählen.`, why: "Der Zähler beschreibt die Anteile der genannten Person; die Verhältnisteile der anderen Personen gehören nicht dazu.", tag: "Anteil zuordnen", rule: "Der Anteil einer Person ist ihre Teilezahl geteilt durch die Gesamtteilezahl.", next: `Lies die in der Tabelle für ${participant.name} genannte Teilezahl ab.`, short: "Ordne die Teilezahl der gefragten Person zu." }
        : { message: "Im Nenner steht die Gesamtzahl aller Teile.", why: "Die Aufteilung aller Kinder zusammen bildet das Ganze.", tag: "Ganzes zählen", rule: "Der Nenner zählt sämtliche gleich großen Teile des Ganzen.", next: "Addiere die Teilezahlen aller Kinder aus der Tabelle.", short: "Der Nenner zählt alle Teile der Aufteilung." };
      return { ...raw, mistakes: raw.mistakes.map((mistake) => isObj(mistake) ? { ...mistake, ...feedback, row: index } : mistake) };
    };
    return { ...object, frac: { ...object.frac, num: patchField(object.frac.num, "num"), den: patchField(object.frac.den, "den") } };
  }) as Content);
  return { ...task, steps: task.steps.map((item, index) => index === 0 ? { ...item, hint, worked: workedFirst, content: patchedFirst } : index === 1 ? { ...item, instruction: "Welchen Anteil der Aufteilung bekommt jedes Kind?", worked: workedSecond, content: askAll, explanation: participantRows.map((participant) => `${participant.name}: ${participant.count}/${total}`).join(" · ") } : item) };
}

function improveGemischtEchtUnecht(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  if (!step) return task;
  const originalTable = step.content.find((node) => node.t === "table");
  if (originalTable?.t !== "table") return task;
  const rows = originalTable.rows.map((row) => {
    const value = readFraction(row[0]);
    if (!value) return { row, value, category: undefined as number | undefined };
    let category: number;
    if (level === 1) category = value.numerator < value.denominator ? 0 : 1;
    else if (value.whole !== undefined) category = value.whole >= 2 ? 2 : 1;
    else if (value.numerator < value.denominator) category = 0;
    else if (value.numerator < 2 * value.denominator) category = 1;
    else category = 2;
    return { row, value, category };
  });
  if (rows.some((item) => item.category === undefined || !item.value)) return task;
  const worked: WorkedLine[] = rows.map(({ value, category }) => {
    const v = value!;
    const label = `${v.whole !== undefined ? `${v.whole} ` : ""}${v.numerator}/${v.denominator}`.trim();
    const text = level === 1
      ? category === 0
        ? `Bei ${label} ist der Zähler ${v.numerator} kleiner als der Nenner ${v.denominator}. Der Bruch ist echt und kleiner als 1.`
        : v.numerator === v.denominator
          ? `Bei ${label} sind Zähler und Nenner gleich. Der Bruch ist genau 1 und damit unecht.`
          : `Bei ${label} ist der Zähler ${v.numerator} größer als der Nenner ${v.denominator}. Der Bruch ist größer als 1 und damit unecht.`
      : v.whole !== undefined
      ? `${label} hat bereits ${v.whole} Ganze und noch einen positiven Bruchteil. Deshalb liegt die Zahl ${category === 2 ? "größer als 2" : "zwischen 1 und 2"}.`
      : category === 0
        ? `Bei ${label} ist der Zähler ${v.numerator} kleiner als der Nenner ${v.denominator}. Daher ist ${label} kleiner als 1.`
        : category === 1
          ? `Bei ${label} gilt ${v.denominator} < ${v.numerator} < ${2 * v.denominator}. Der Bruch ist größer als 1 und kleiner als 2.`
          : `Bei ${label} gilt ${v.numerator} > 2 · ${v.denominator} = ${2 * v.denominator}. Daher ist der Bruch größer als 2.`;
    const calc = v.whole !== undefined ? undefined : level === 1
      ? [v.numerator === v.denominator ? `${v.numerator} = ${v.denominator}` : `${v.numerator} ${category === 0 ? "<" : ">"} ${v.denominator}`]
      : category === 0
      ? [`${v.numerator} < ${v.denominator}`]
      : category === 1
        ? [`${v.denominator} < ${v.numerator} < ${2 * v.denominator}`]
        : [`${v.numerator} > 2 · ${v.denominator} = ${2 * v.denominator}`];
    return { title: level === 1 ? `${label}: echten oder unechten Bruch bestimmen` : `${label} mit 1 und 2 vergleichen`, text, calc };
  });
  const content = step.content.map((node) => {
    if (node.t !== "table") return node;
    const patchedRows = node.rows.map((row, rowIndex) => {
      const category = rows[rowIndex]?.category;
      const value = rows[rowIndex]?.value;
      if (category === undefined || !value) return row;
      const patchCell = mapObjects(row[1], (object) => {
        if (object.gap !== "select" || !Array.isArray(object.mistakes)) return object;
        const mistakes = object.mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number" || !Array.isArray(object.options)) return raw;
          const selected = object.options[raw.option];
          const selectedRule = selected === "echter Bruch"
            ? "Bei einem echten Bruch ist der Zähler kleiner als der Nenner."
            : selected === "unechter Bruch"
              ? "Bei einem unechten Bruch ist der Zähler gleich groß wie oder größer als der Nenner."
              : selected === "kleiner als 1"
                ? "Für einen Wert unter 1 muss der Zähler kleiner als der Nenner sein."
                : selected === "zwischen 1 und 2"
                  ? "Für einen Wert zwischen 1 und 2 muss der Zähler größer als der Nenner und kleiner als das Doppelte des Nenners sein."
                  : "Für einen Wert über 2 muss der Zähler größer als das Doppelte des Nenners sein.";
          return {
            ...raw,
            message: "Prüfe die Grenze, die zu dieser Einordnung gehört.",
            why: value.whole !== undefined
              ? `Die ganze Zahl vor dem Bruchteil ist ${value.whole}; ordne die Zahl anhand dieses ganzen Anteils ein.`
              : `Die eingegebene Kategorie verlangt: ${selectedRule}`,
            tag: "Grenzen prüfen",
            rule: level === 1 ? "Ein Bruch ist echt, wenn der Zähler kleiner als der Nenner ist; sonst ist er unecht." : value.whole !== undefined ? "Bei einer gemischten Zahl entscheidet zuerst ihr ganzzahliger Teil über die Lage zu 1 und 2." : "Vergleiche den Zähler mit dem Nenner und mit dem Doppelten des Nenners.",
            next: level === 1 ? "Vergleiche die Größe des Zählers mit der des Nenners." : value.whole !== undefined ? "Vergleiche den ganzzahligen Teil mit 1 und 2." : `Berechne 2 · ${value.denominator} und prüfe dann die Grenze für „${selected}“.`,
            row: rowIndex,
            short: level === 1 ? "Vergleiche Zähler und Nenner." : value.whole !== undefined ? "Prüfe zuerst den ganzzahligen Teil." : `Vergleiche den Zähler mit dem Nenner und dessen Doppeltem.`,
          };
        });
        return { ...object, mistakes };
      });
      return [row[0], patchCell as typeof row[1]] as typeof row;
    });
    return { ...node, rows: patchedRows };
  });
  return { ...task, steps: task.steps.map((item, index) => index === 0 ? { ...item, worked, content } : item) };
}

function improveGemischtBildAblesen(task: DraftTask, level: number): DraftTask {
  const fractions = collectFractions(task.steps);
  const mixed = fractions.find((fraction) => fraction.whole !== undefined);
  const improper = fractions.find((fraction) => fraction.whole === undefined);
  if (!mixed || mixed.whole === undefined || !improper) return task;
  const wholes = mixed.whole;
  const remainder = mixed.numerator;
  const denominator = mixed.denominator;
  const totalPieces = improper.numerator;
  if (improper.denominator !== denominator || totalPieces !== wholes * denominator + remainder) return task;
  const mixedLabel = `${wholes} ${remainder}/${denominator}`;
  const wholeSteps: WorkedLine[] = [
    { title: "Vollständig gefärbte Ganze zählen", text: wholes === 1 ? "Im Bild ist eine Figur vollständig gefärbt. Sie zählt als ein Ganzes." : `Im Bild sind ${wholes} Figuren vollständig gefärbt. Jede davon zählt als ein Ganzes.` },
    { title: "Teil der letzten Figur ablesen", text: `Die letzte Figur ist in gleich große Teile geteilt. ${remainder === 1 ? "Ein Teil ist" : `${remainder} Teile sind`} gefärbt; das ist der Bruchteil ${remainder}/${denominator}.` },
    { title: "Gemischte Zahl aufschreiben", text: `${wholes === 1 ? "1 Ganzes" : `${wholes} Ganze`} und ${remainder}/${denominator} ergeben die gemischte Zahl ${mixedLabel}.`, calc: [`${wholes} + ${remainder}/${denominator} = ${mixedLabel}`] },
  ];
  const improperSteps: WorkedLine[] = [
    { title: "Ein Ganzes in Teilstücke umrechnen", text: `Ein Ganzes besteht aus ${denominator} gleich großen Teilstücken.` },
    { title: "Ganze in Teilstücke umrechnen", text: `${wholes === 1 ? "1 Ganzes entspricht" : `${wholes} Ganze entsprechen`} ${wholes} · ${denominator} = ${wholes * denominator} Teilstücken.`, calc: [`${wholes} · ${denominator} = ${wholes * denominator}`] },
    { title: "Reststücke dazuzählen", text: `${remainder === 1 ? "Dazu kommt 1 gefärbtes Teilstück" : `Dazu kommen ${remainder} gefärbte Teilstücke`}: ${wholes * denominator} + ${remainder} = ${totalPieces}.`, calc: [`${wholes * denominator} + ${remainder} = ${totalPieces}`] },
    { title: "Unechten Bruch bilden", text: `Der Zähler zählt die ${totalPieces} gefärbten Teilstücke. Der Nenner zählt die gleich großen Teilstücke eines Ganzen. Daher lautet der Bruch ${totalPieces}/${denominator}.`, calc: [`${totalPieces}/${denominator}`] },
  ];
  const bothSteps: WorkedLine[] = [
    wholeSteps[0],
    wholeSteps[1],
    wholeSteps[2],
    improperSteps[1],
    improperSteps[2],
    improperSteps[3],
  ];
  const patchContent = (content: Content[]): Content[] => {
    const improperRowOffset = collectFractions(content).some((fraction) => fraction.whole !== undefined) ? 2 : 0;
    return content.map((node) => mapObjects(node, (object) => {
    if (!isObj(object.frac)) return object;
    const isMixed = Object.prototype.hasOwnProperty.call(object.frac, "whole");
    const patchField = (raw: unknown, kind: "whole" | "num" | "den"): unknown => {
      if (!isObj(raw) || raw.gap !== "number" || !Array.isArray(raw.mistakes)) return raw;
      let feedback: Obj;
      let row: number;
      if (isMixed && kind === "whole") {
        row = 0;
        feedback = { message: "Zähle nur vollständig gefärbte Figuren als Ganze.", why: "Eine teilweise gefärbte Figur ist kein vollständiges Ganzes; sie gehört zum Bruchteil.", tag: "Ganze zählen", rule: "Nur vollständig gefärbte Figuren zählen als ganze Einheiten.", next: "Zähle die Figuren, bei denen kein Teilstück mehr fehlt.", short: "Zähle nur vollständig gefärbte Figuren." };
      } else if (isMixed && kind === "num") {
        row = 1;
        feedback = { message: "Zähle die gefärbten Teilstücke der letzten Figur.", why: "Der Zähler des Bruchteils zählt nur die gefärbten Teilstücke, nicht die weißen.", tag: "Bruchteil zählen", rule: "Beim Bruchteil zählt der Zähler die gefärbten Teile des angebrochenen Ganzen.", next: "Prüfe in der letzten Figur, welche Teilstücke gefärbt sind.", short: "Zähle die gefärbten Teilstücke der letzten Figur." };
      } else if (isMixed) {
        row = 1;
        feedback = { message: "Der Nenner beschreibt die Einteilung eines einzelnen Ganzen.", why: "Er zählt die gleich großen Teilstücke, aus denen jede vollständige Figur besteht.", tag: "Teile pro Ganzes", rule: "Der Nenner gibt an, in wie viele gleich große Stücke ein Ganzes geteilt ist.", next: "Zähle alle gleich großen Teilstücke in einer vollständigen Figur.", short: "Zähle die Teilstücke in einer vollständigen Figur." };
      } else if (kind === "den") {
        row = level === 1 ? 0 : 3;
        feedback = { message: "Der Nenner zählt die Teilstücke in einem Ganzen.", why: "Die Anzahl der Ganzen verändert nicht die Einteilung eines einzelnen Ganzen.", tag: "Teile pro Ganzes", rule: "Der Nenner beschreibt die Teilstücke pro Ganzes, nicht die Summe aller Teilstücke in mehreren Ganzen.", next: "Prüfe die Einteilung einer einzelnen vollständig gefärbten Figur.", short: "Der Nenner gilt für ein einzelnes Ganzes." };
      } else {
        row = level === 1 ? 1 : 4;
        feedback = { tag: "Teilweise gezählt", rule: "Wandle jedes vollständige Ganze in gleich große Teilstücke um und zähle die gefärbten Reststücke dazu.", next: "Rechne zuerst die vollständigen Ganzen in Teilstücke um und addiere danach den gefärbten Rest.", short: "Ganze in Teilstücke umrechnen und den gefärbten Rest dazuzählen." };
      }
      const mistakes = raw.mistakes.map((mistake) => {
        if (!isObj(mistake)) return mistake;
        let mistakeRow = row;
        if (!isMixed && kind === "num" && typeof mistake.value === "number") {
          const causes: string[] = [];
          if (mistake.value === wholes + remainder) causes.push("vollständige Ganze nur als je ein Teil gezählt");
          if (mistake.value === wholes * denominator) causes.push("den gefärbten Rest vergessen");
          if (mistake.value === denominator) causes.push("Zähler und Nenner vertauscht");
          const causeExplanations = causes.map((cause) => cause === "vollständige Ganze nur als je ein Teil gezählt"
            ? "jedes vollständige Ganze nur als ein Teil zählst"
            : cause === "den gefärbten Rest vergessen"
              ? "den gefärbten Rest nicht addierst"
              : "Zähler und Nenner vertauschst");
          feedback.message = causes.length > 1
            ? "Rechne jede ganze Figur in Teilstücke um und zähle dann die gefärbten Teilstücke der letzten Figur dazu."
            : causes[0] === "vollständige Ganze nur als je ein Teil gezählt"
              ? "Jedes vollständige Ganze muss in seine Teilstücke umgerechnet werden."
              : causes[0] === "den gefärbten Rest vergessen"
                ? "Zum umgerechneten Anteil der Ganzen fehlen noch die gefärbten Teilstücke."
                : causes[0] === "Zähler und Nenner vertauscht"
                  ? "Prüfe, ob Zähler und Nenner ihre richtigen Aufgaben haben."
                  : "Prüfe, ob alle gefärbten Teilstücke gezählt wurden.";
          feedback.why = causeExplanations.length > 1
            ? `Dieser Zählerwert kann entstehen, wenn du ${causeExplanations.join(" oder ")}.`
            : causeExplanations.length === 1
              ? `Ein solcher Zählerwert entsteht, wenn du ${causeExplanations[0]}.`
              : "Der Zähler zählt alle gefärbten Teilstücke aus den vollständigen Ganzen und dem Rest.";
          if (causes[0] === "vollständige Ganze nur als je ein Teil gezählt") mistakeRow = improperRowOffset + 1;
          else if (causes[0] === "den gefärbten Rest vergessen") mistakeRow = improperRowOffset + 2;
          else if (causes[0] === "Zähler und Nenner vertauscht") mistakeRow = improperRowOffset + 3;
        }
        if (!isMixed && kind === "den" && typeof mistake.value === "number") {
          if (mistake.value === totalPieces) {
            feedback.message = "Prüfe, ob Zähler und Nenner vertauscht sind: Die Gesamtzahl der gefärbten Teilstücke gehört in den Zähler.";
            feedback.why = "Der Nenner gibt die Teilstücke in einem Ganzen an; die gefärbten Teilstücke aus allen Figuren stehen im Zähler.";
            feedback.next = "Vergleiche den Nenner mit der Teilzahl einer einzelnen vollständigen Figur.";
            feedback.short = "Der Nenner zählt die Teile in einem Ganzen.";
            mistakeRow = improperRowOffset + 3;
          } else {
            feedback.message = "Du hast vermutlich die Teilstücke aller Figuren statt der Teile in einem Ganzen gezählt.";
            feedback.why = "Der Nenner zählt die gleich großen Teilstücke einer einzigen Figur; die Gesamtzahl über alle Figuren gehört nicht in den Nenner.";
            feedback.next = "Zähle die gleich großen Teile in nur einer vollständigen Figur.";
            feedback.short = "Zähle die Teilstücke in einem Ganzen.";
            mistakeRow = improperRowOffset + (improperRowOffset > 0 ? 3 : 0);
          }
        }
        return { ...mistake, ...feedback, row: mistakeRow };
      });
      return { ...raw, mistakes };
    };
    return { ...object, frac: {
      ...object.frac,
      ...(object.frac.whole === undefined ? {} : { whole: patchField(object.frac.whole, "whole") }),
      num: patchField(object.frac.num, "num"),
      den: patchField(object.frac.den, "den"),
    } };
    }) as Content);
  };
  const steps = task.steps.map((step) => {
    const isMixedStep = collectFractions(step.content).some((fraction) => fraction.whole !== undefined);
    const isImproperStep = collectFractions(step.content).some((fraction) => fraction.whole === undefined);
    const worked = isMixedStep && isImproperStep ? bothSteps : isMixedStep ? wholeSteps : improperSteps;
    const hint = isMixedStep && isImproperStep
      ? "Zähle die vollständig gefärbten Figuren und den Rest. Wandle die ganzen Figuren mit der Teilzahl pro Ganzem in Teilstücke um und addiere die Reststücke."
      : isMixedStep
        ? "Zähle zuerst vollständig gefärbte Figuren. Lies dann ab, wie viele gleich große Teile der letzten Figur gefärbt sind."
        : "Wandle die vollständig gefärbten Figuren in Teilstücke um und addiere die gefärbten Teile der letzten Figur. Der Nenner bleibt die Teilzahl eines Ganzen.";
    const explanation = isMixedStep && isImproperStep
      ? `${wholes} Ganze und ${remainder}/${denominator} = ${mixedLabel}; ${wholes} · ${denominator} + ${remainder} = ${totalPieces}, also ${totalPieces}/${denominator}.`
      : isMixedStep
        ? `${wholes} Ganze und ${remainder}/${denominator} ergeben ${mixedLabel}.`
        : `${wholes} · ${denominator} + ${remainder} = ${totalPieces}; der unechte Bruch ist ${totalPieces}/${denominator}.`;
    return { ...step, hint, worked, explanation, content: patchContent(step.content) };
  });
  return { ...task, steps };
}

function improveGemischtInUnecht(task: DraftTask, level: number): DraftTask {
  const conversionIndex = level === 1 ? 1 : 0;
  const conversionStep = task.steps[conversionIndex];
  if (!conversionStep) return task;
  const fractions = collectFractions(conversionStep.content);
  const sources = fractions.filter((fraction) => fraction.whole !== undefined);
  const targets = fractions.filter((fraction) => fraction.whole === undefined);
  if (sources.length === 0 || targets.length !== sources.length) return task;
  const pairs = sources.map((source, index) => ({ source, target: targets[index] }));
  if (pairs.some(({ source, target }) => source.whole === undefined || source.denominator !== target.denominator || target.numerator !== source.whole * source.denominator + source.numerator)) return task;

  const conversionWorked: WorkedLine[] = pairs.flatMap(({ source, target }) => {
    const whole = source.whole!;
    const fractionalNumerator = source.numerator;
    const denominator = source.denominator;
    const wholePieces = whole * denominator;
    return [
      { title: "Ganze in Teilstücke umrechnen", text: `${whole === 1 ? "1 Ganzes entspricht" : `${whole} Ganze entsprechen`} ${whole} · ${denominator} = ${wholePieces} gleich große Teilstücke.`, calc: [`${whole} · ${denominator} = ${wholePieces}`] },
      { title: "Bruchteil dazuzählen", text: `${fractionalNumerator === 1 ? "Zum Bruchteil kommt 1 Teilstück hinzu" : `Zum Bruchteil kommen ${fractionalNumerator} Teilstücke hinzu`}: ${wholePieces} + ${fractionalNumerator} = ${target.numerator}.`, calc: [`${wholePieces} + ${fractionalNumerator} = ${target.numerator}`] },
      { title: "Unechten Bruch schreiben", text: `Der Zähler zählt alle ${target.numerator} Teilstücke; der Nenner bleibt die Einteilung eines Ganzen. Der Bruch lautet ${target.numerator}/${denominator}.`, calc: [`${target.numerator}/${denominator}`] },
    ];
  });

  const patchGap = (raw: unknown, kind: "whole" | "fractionNumerator" | "fractionDenominator" | "resultNumerator" | "resultDenominator", row: number, pair: { source: { numerator: number; denominator: number; whole?: number }; target: { numerator: number; denominator: number } }): unknown => {
    if (!isObj(raw) || raw.gap !== "number" || !Array.isArray(raw.mistakes)) return raw;
    let feedback: Obj;
    if (kind === "whole") {
      feedback = { message: "Zähle nur vollständig vorhandene Ganze als ganze Zahlen.", why: "Der Bruchteil gehört zum angebrochenen Ganzen und wird später getrennt dazugerechnet.", tag: "Ganze zählen", rule: "Bei der Umwandlung wird jedes vollständige Ganze in gleich große Teilstücke umgerechnet.", next: "Zähle die vollständig dargestellten Ganzen und lasse den Bruchteil zunächst stehen.", short: "Trenne vollständige Ganze vom übrigen Bruchteil." };
    } else if (kind === "fractionNumerator") {
      feedback = { message: "Der Zähler beschreibt die Teilstücke des Bruchteils.", why: "Der Bruchteil bleibt bei der Umwandlung erhalten; gezählt werden seine Teilstücke.", tag: "Bruchteil lesen", rule: "Beim Umwandeln ändert sich der Nenner nicht; der Bruchteil wird zum Zähler der ganzen Zahl hinzuaddiert.", next: "Lies die Teilstücke des Bruchteils ab, ohne sie mit den ganzen Figuren zu vermischen.", short: "Zähle die Teilstücke des Bruchteils." };
    } else if (kind === "fractionDenominator" || kind === "resultDenominator") {
      feedback = { message: "Der Nenner bleibt die Einteilung eines Ganzen.", why: "Alle umgerechneten Teilstücke haben dieselbe Größe wie die Teilstücke im Ausgangsbruch.", tag: "Nenner beibehalten", rule: "Beim Umwandeln einer gemischten Zahl in einen unechten Bruch bleibt der Nenner gleich.", next: "Übernimm die Teilzahl pro Ganzem aus der Ausgangszahl.", short: "Der Nenner bleibt bei der Umwandlung gleich." };
    } else {
      feedback = {
        message: "Prüfe die Umrechnung der Ganzen und das anschließende Dazuzählen des Bruchteils.",
        why: "Der Zähler umfasst die Teilstücke aus allen Ganzen und dem Bruchteil.",
        tag: "Umwandlung prüfen",
        rule: "Wandle die ganzen Zahlen zuerst in Teilstücke um, addiere den Bruchteil und behalte den Nenner bei.",
        next: "Multipliziere die Anzahl der Ganzen mit der Teilzahl pro Ganzem und addiere dann den Bruchteil.",
        short: "Ganze in Teilstücke umrechnen, Bruchteil dazuzählen.",
      };
    }
    return { ...raw, mistakes: raw.mistakes.map((mistake) => {
      if (!isObj(mistake)) return mistake;
      if (kind !== "resultNumerator" || typeof mistake.value !== "number") return { ...mistake, ...feedback, row };
      const whole = pair.source.whole!;
      const remainder = pair.source.numerator;
      const denominator = pair.source.denominator;
      const causes: string[] = [];
      if (mistake.value === whole + remainder) causes.push("die Ganzen nur als einzelne Teilstücke gezählt");
      if (mistake.value === whole * denominator) causes.push("den Bruchteil vergessen");
      if (mistake.value === whole * remainder + denominator) causes.push("die Multiplikation und Addition in falscher Reihenfolge ausgeführt");
      if (level === 3 && mistake.value === whole * (denominator / 10) + remainder) causes.push("für ein Ganzes zu wenige Hundertstel oder Tausendstel angesetzt");
      if (level === 3 && mistake.value === whole * denominator * 10 + remainder) causes.push("für ein Ganzes zu viele Hundertstel oder Tausendstel angesetzt");
      if (mistake.value === denominator) causes.push("Zähler und Nenner vertauscht");
      const distinctCauses = [...new Set(causes)];
      const causeChecks = distinctCauses.map((cause) => cause === "die Ganzen nur als einzelne Teilstücke gezählt"
        ? "die Ganzen nur als einzelne Teilstücke zählst"
        : cause === "den Bruchteil vergessen"
          ? "den Bruchteil vergisst"
          : cause === "die Multiplikation und Addition in falscher Reihenfolge ausgeführt"
            ? "die Multiplikation und Addition in falscher Reihenfolge ausführst"
            : cause === "Zähler und Nenner vertauscht"
              ? "Zähler und Nenner vertauschst"
              : cause.replace("angesetzt", "ansetzt"));
      const detail = distinctCauses.length > 1
        ? { message: "Wandle erst die Ganzen in Teilstücke um (Ganze · Nenner) und zähle dann den Bruchteil dazu.", why: `Prüfe, ob du ${causeChecks.join(" oder ob du ")}.` }
        : distinctCauses[0] === "den Bruchteil vergessen"
          ? { message: "Zum umgerechneten Anteil der Ganzen fehlt noch der Bruchteil.", why: "Beim Zählen wurden die Teilstücke des Bruchteils ausgelassen." }
          : distinctCauses[0] === "die Ganzen nur als einzelne Teilstücke gezählt"
            ? { message: "Wandle jedes Ganze in gleich große Teilstücke um.", why: "Ein Ganzes besteht aus so vielen gleich großen Teilstücken, wie der Nenner angibt." }
            : distinctCauses[0] === "die Multiplikation und Addition in falscher Reihenfolge ausgeführt"
              ? { message: "Rechne zuerst die Ganzen in Teilstücke um und addiere danach den Bruchteil.", why: "Die Anzahl der Ganzen muss zuerst mit der Teilzahl pro Ganzem multipliziert werden." }
              : distinctCauses[0] === "Zähler und Nenner vertauscht"
                ? { message: "Zähler und Nenner sind vertauscht.", why: "Der Zähler zählt alle Teilstücke aus Ganzen und Bruchteil; der Nenner gibt die Teilstücke pro Ganzem an." }
              : distinctCauses[0]
                ? { message: "Prüfe, wie viele Teilstücke zu jedem Ganzen gehören.", why: `Ein solcher Zählerwert entsteht, wenn du ${causeChecks[0]}.` }
                : { message: "Prüfe die Umrechnung der Ganzen und das anschließende Dazuzählen des Bruchteils.", why: "Der Zähler umfasst die Teilstücke aus allen Ganzen und dem Bruchteil." };
      const rowForCause = distinctCauses[0] === "die Ganzen nur als einzelne Teilstücke gezählt"
        || distinctCauses[0] === "die Multiplikation und Addition in falscher Reihenfolge ausgeführt"
        || distinctCauses[0]?.includes("zu wenige")
        || distinctCauses[0]?.includes("zu viele")
        ? row - 1
        : distinctCauses[0] === "Zähler und Nenner vertauscht"
          ? row + 1
          : row;
      return { ...mistake, ...feedback, ...detail, row: rowForCause };
    }) };
  };

  let sourceIndex = 0;
  let targetIndex = 0;
  const conversionContent = conversionStep.content.map((node) => mapObjects(node, (object) => {
    if (!isObj(object.frac)) return object;
    if (Object.prototype.hasOwnProperty.call(object.frac, "whole")) {
      const index = sourceIndex++;
      const pair = pairs[index];
      if (!pair) return object;
      const start = index * 3;
      return { ...object, frac: { ...object.frac, whole: patchGap(object.frac.whole, "whole", start, pair), num: patchGap(object.frac.num, "fractionNumerator", start + 1, pair), den: patchGap(object.frac.den, "fractionDenominator", start + 1, pair) } };
    }
    const index = targetIndex++;
    const pair = pairs[index];
    if (!pair) return object;
    const start = index * 3;
    return { ...object, frac: { ...object.frac, num: patchGap(object.frac.num, "resultNumerator", start + 1, pair), den: patchGap(object.frac.den, "resultDenominator", start + 2, pair) } };
  }) as Content);
  const conversionHint = "Wandle jedes Ganze in gleich große Teilstücke um. Addiere danach den Zähler des Bruchteils; der Nenner bleibt unverändert.";
  const conversionExplanation = pairs.map(({ source, target }) => `$\\displaystyle ${source.whole}\\,\\frac{${source.numerator}}{${source.denominator}} = \\frac{${source.whole} \\cdot ${source.denominator} + ${source.numerator}}{${source.denominator}} = \\frac{${target.numerator}}{${target.denominator}}$`).join("; ");
  const conversion = { ...conversionStep, hint: conversionHint, worked: conversionWorked, explanation: conversionExplanation, content: conversionContent };

  const updatedSteps = task.steps.map((step, index) => {
    if (index === conversionIndex) return conversion;
    if (level !== 1 || index !== 0) return step;
    const fraction = firstFraction(step.content);
    if (!fraction) return step;
    const wholePieces = fraction[0], denominator = fraction[1];
    const wholeCount = wholePieces / denominator;
    const worked: WorkedLine[] = [
      { title: "Teilstücke in einem Ganzen bestimmen", text: `Ein Ganzes enthält ${denominator} gleich große Teilstücke.`, calc: [`1 Ganzes = ${denominator}/${denominator}`] },
      { title: "Ganze in Teilstücke umrechnen", text: `${wholeCount === 1 ? "1 Ganzes entspricht" : `${wholeCount} Ganze entsprechen`} ${wholeCount} · ${denominator} = ${wholePieces} Teilstücken.`, calc: [`${wholeCount} · ${denominator} = ${wholePieces}`] },
      { title: "Anzahl der Teilstücke als Bruch angeben", text: `Die ${wholePieces} Teilstücke haben den Nenner ${denominator}, also ${wholePieces}/${denominator}.`, calc: [`${wholePieces}/${denominator}`] },
    ];
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (!isObj(object.frac)) return object;
      const num = object.frac.num;
      return isObj(num) && num.gap === "number" && Array.isArray(num.mistakes)
        ? { ...object, frac: { ...object.frac, num: { ...num, mistakes: num.mistakes.map((mistake) => isObj(mistake) ? { ...mistake, message: "Zähle die Teilstücke in einem Ganzen.", why: "Ein Ganzes enthält so viele gleich große Teilstücke, wie der Nenner angibt.", tag: "Ganze umrechnen", rule: "Ein Ganzes entspricht so vielen Teilstücken, wie der Nenner angibt.", next: "Multipliziere die Anzahl der Ganzen mit der Teilzahl pro Ganzem.", row: 1, short: "Wandle ein Ganzes in Teilstücke um." } : mistake) } } }
        : object;
    }) as Content);
    return { ...step, hint: "Bestimme zuerst, wie viele Teilstücke zu einem Ganzen gehören. Multipliziere dann mit der Zahl der Ganzen.", worked, content };
  });
  return { ...task, steps: updatedSteps };
}

function improveGemischtAusUnecht(task: DraftTask, level: number): DraftTask {
  const steps = task.steps.map((step, stepIndex) => {
    if (level === 1 && stepIndex === 0) {
      let answerIndex = 0;
      const sourceFractionText = allStrings(step.content).find((value) => /\d+\s*\/\s*\d+/.test(value));
      const sourceFractionMatch = sourceFractionText?.match(/(\d+)\s*\/\s*(\d+)/);
      const sourceFraction = sourceFractionMatch
        ? { numerator: Number(sourceFractionMatch[1]), denominator: Number(sourceFractionMatch[2]) }
        : undefined;
      const remainder = sourceFraction ? sourceFraction.numerator % sourceFraction.denominator : undefined;
      const content = step.content.map((node) => mapObjects(node, (object) => {
        if (object.gap !== "number" || typeof object.answer !== "number" || !Array.isArray(object.mistakes)) return object;
        const row = answerIndex++ === 0 ? 0 : 1;
        const feedback = row === 0
          ? { message: "Prüfe, wie oft der Nenner vollständig in den Zähler passt.", why: "Vollständige Nennergruppen bestimmen die ganzen Einheiten; übrige Teile zählen zum Rest.", rule: "Ein Ganzes besteht aus so vielen Teilstücken, wie der Nenner angibt.", next: "Bilde vollständige Gruppen mit der Teilzahl pro Ganzem.", short: "Bilde vollständige Nennergruppen." }
          : { message: "Bestimme die Teilstücke, die nach den vollständigen Gruppen übrig bleiben.", why: "Der Rest ergibt sich, nachdem die Teilstücke der ganzen Gruppen abgezogen wurden.", rule: "Der Rest enthält nur die Teile, die keiner vollständigen Gruppe mehr angehören.", next: "Ziehe die Teilstücke der vollständigen Gruppen vom Zähler ab.", short: "Bestimme den Rest nach den vollständigen Gruppen." };
        return { ...object, mistakes: object.mistakes.map((mistake) => {
          if (!isObj(mistake)) return mistake;
          const complementFeedback = row === 1 && remainder !== undefined && sourceFraction && mistake.value === sourceFraction.denominator - remainder
            ? { message: "Das ist die Ergänzung bis zum nächsten Ganzen, nicht der Rest nach den ganzen Gruppen.", why: "Der gesuchte Rest besteht aus den Teilstücken, die nach dem Bündeln der vollständigen Gruppen übrig bleiben.", rule: "Der Rest beschreibt die Teilstücke nach den vollständigen Gruppen.", next: "Unterscheide die übrig gebliebenen Teile von der Ergänzung bis zum nächsten Ganzen.", short: "Unterscheide Rest und Ergänzung bis zum Ganzen." }
            : feedback;
          return { ...mistake, ...complementFeedback, tag: row === 0 ? "Ganze Gruppen" : "Rest bestimmen", row };
        }) };
      }) as Content);
      return { ...step, content };
    }
    let mixedIndex = 0;
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (!isObj(object.frac) || !Object.prototype.hasOwnProperty.call(object.frac, "whole")) return object;
      const wholeGap = object.frac.whole;
      const numeratorGap = object.frac.num;
      const denominatorGap = object.frac.den;
      const pairOffset = mixedIndex++ * 3;
      const answerOf = (raw: unknown): number | undefined => isObj(raw) && typeof raw.answer === "number" ? raw.answer : undefined;
      const whole = answerOf(wholeGap), remainder = answerOf(numeratorGap), denominator = answerOf(denominatorGap);
      if (whole === undefined || remainder === undefined || denominator === undefined) return object;
      const patchGap = (raw: unknown, kind: "whole" | "numerator" | "denominator"): unknown => {
        if (!isObj(raw) || raw.gap !== "number" || !Array.isArray(raw.mistakes)) return raw;
        const mistakes = raw.mistakes.map((mistake) => {
          if (!isObj(mistake)) return mistake;
          if (kind === "whole") {
            const tooMany = typeof mistake.value === "number" && mistake.value > whole;
            return {
              ...mistake,
              message: tooMany ? "Hier wurde eine vollständige Gruppe zu viel gezählt." : "Prüfe, wie viele vollständige Gruppen in den Bruch passen.",
              why: "Ein Ganzes besteht aus genau so vielen gleich großen Teilstücken, wie der Nenner angibt.",
              tag: "Ganze zählen",
              rule: "Nur vollständige Gruppen zählen als ganze Einheiten.",
              next: "Teile den Zähler in vollständige Nennergruppen und einen Rest auf.",
              short: "Zähle die vollständigen Gruppen.",
              row: pairOffset,
            };
          }
          if (kind === "numerator") {
            const complement = mistake.value === denominator - remainder;
            return {
              ...mistake,
              message: complement ? "Das ist die Ergänzung bis zum nächsten Ganzen, nicht der übrig gebliebene Rest." : "Der Zähler der gemischten Zahl enthält nur die nach den ganzen Gruppen übrigen Teilstücke.",
              why: complement ? "Gesucht sind die Teilstücke, die nach dem Bündeln der vollständigen Gruppen übrig bleiben." : "Ziehe die Teilstücke in den vollständigen Gruppen vom ursprünglichen Zähler ab.",
              tag: "Rest bestimmen",
              rule: "Der Bruchteil zählt den Rest nach den vollständigen Ganzen.",
              next: "Ziehe die Teilstücke der vollständigen Gruppen vom Zähler ab.",
              short: "Bestimme den Rest nach den ganzen Gruppen.",
              row: pairOffset + 1,
            };
          }
          return {
            ...mistake,
            message: "Der Nenner bleibt die Teilzahl eines einzelnen Ganzen.",
            why: "Beim Aufteilen in vollständige Gruppen und Rest ändert sich die Größe der Teilstücke nicht.",
            tag: "Nenner beibehalten",
            rule: "Der Nenner gibt die Teilstücke pro Ganzem an.",
            next: "Übernimm die Einteilung eines einzelnen Ganzen.",
            short: "Der Nenner bleibt gleich.",
            row: pairOffset + 2,
          };
        });
        return { ...raw, mistakes };
      };
      return { ...object, frac: {
        ...object.frac,
        whole: patchGap(wholeGap, "whole"),
        num: patchGap(numeratorGap, "numerator"),
        den: patchGap(denominatorGap, "denominator"),
      } };
    }) as Content);
    return { ...step, content };
  });
  return { ...task, steps };
}

function improveGemischtNatuerlicheZahl(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  if (!step) return task;
  const fractions = collectFractions(step.content);
  if (level < 3 && fractions.length !== 3) return task;
  const worked: WorkedLine[] = [];
  if (level === 1) {
    for (const fraction of fractions) {
      const quotient = fraction.numerator / fraction.denominator;
      if (!Number.isInteger(quotient)) return task;
      worked.push({
        title: "Ganze Gruppen bestimmen",
        text: `Der Zähler ${fraction.numerator} enthält ${quotient} vollständige Gruppen zu je ${fraction.denominator} Teilen.`,
        calc: [`${fraction.numerator} : ${fraction.denominator} = ${quotient}`],
      });
    }
  } else if (level === 2) {
    for (const fraction of fractions) {
      const whole = fraction.numerator / fraction.denominator;
      if (!Number.isInteger(whole)) return task;
      worked.push(
        { title: "Ein Ganzes als Bruch schreiben", text: `Mit dem vorgegebenen Nenner hat ein Ganzes ${fraction.denominator} von ${fraction.denominator} Teilen.`, calc: [`1 = ${fraction.denominator}/${fraction.denominator}`] },
        { title: "Ganze Teilstücke zählen", text: `${whole === 1 ? "Ein Ganzes besteht" : `${whole} Ganze bestehen`} aus insgesamt ${fraction.numerator} gleich großen Teilstücken.`, calc: [`${whole} · ${fraction.denominator} = ${fraction.numerator}`, `${whole} = ${fraction.numerator}/${fraction.denominator}`] },
      );
    }
  } else {
    const choice = step.content.flatMap((node) => {
      const found: Obj[] = [];
      mapObjects(node, (object) => {
        if (object.t === "choice") found.push(object);
        return object;
      });
      return found;
    })[0];
    if (!choice || !Array.isArray(choice.options) || !Array.isArray(choice.answer)) return task;
    for (const option of choice.options) {
      const match = typeof option === "string" ? option.match(/^(\d+)\/(\d+)$/u) : null;
      if (!match) return task;
      const numerator = Number(match[1]), denominator = Number(match[2]);
      const quotient = Math.floor(numerator / denominator);
      const remainder = numerator % denominator;
      worked.push({
        title: "Zähler durch Nenner teilen",
        text: remainder === 0
          ? `Beim Bruch ${option} bleibt beim Teilen des Zählers durch den Nenner kein Rest; der Quotient ist eine natürliche Zahl.`
          : remainder === 1
            ? `Beim Bruch ${option} bleibt beim Teilen des Zählers durch den Nenner ein Teilstück übrig; der Quotient ist nicht ganzzahlig.`
            : `Beim Bruch ${option} bleiben beim Teilen des Zählers durch den Nenner ${remainder} Teilstücke übrig; der Quotient ist nicht ganzzahlig.`,
        calc: [remainder === 0 ? `${numerator} : ${denominator} = ${quotient}` : `${numerator} : ${denominator} = ${quotient} Rest ${remainder}`],
      });
    }
  }
  if (!worked.length) return task;

  let numberIndex = 0;
  let choiceSeen = false;
  const content = step.content.map((node) => mapObjects(node, (object) => {
    if (level < 3 && object.gap === "number" && typeof object.answer === "number" && Array.isArray(object.mistakes)) {
      const index = numberIndex++;
      const fraction = fractions[index];
      if (!fraction) return object;
      const quotient = fraction.numerator / fraction.denominator;
      const mistakes = object.mistakes.map((mistake) => {
        if (!isObj(mistake)) return mistake;
        const wrongValue = mistake.value;
        const feedback = level === 1
          ? wrongValue === fraction.numerator - fraction.denominator
            ? { message: "Ziehe den Nenner nicht ab; teile den Zähler durch den Nenner.", why: "Die Anzahl ganzer Gruppen erhältst du durch Division.", next: "Prüfe, wie oft der Nenner vollständig in den Zähler passt." }
            : { message: "Der Nenner beschreibt die Größe eines Ganzen, nicht die Anzahl der Ganzen.", why: "Der Zähler enthält mehrere vollständige Gruppen aus je so vielen Teilen wie der Nenner.", next: "Teile den Zähler in Gruppen der Nennergröße." }
          : wrongValue === quotient
            ? { message: "Die natürliche Zahl zählt Ganze; für den Bruchzähler brauchst du die Teilstücke dieser Ganzen.", why: "Jedes Ganze enthält so viele Teilstücke, wie der Nenner angibt.", next: "Multipliziere die Zahl der Ganzen mit dem vorgegebenen Nenner." }
            : { message: "Addiere den Nenner nicht zur Zahl; jedes Ganze enthält eine ganze Nennergruppe.", why: "Die Bruchschreibweise muss dieselbe Anzahl ganzer Einheiten darstellen.", next: "Bestimme die Teilstücke, die zu allen Ganzen zusammengehören." };
        return { ...mistake, ...feedback, tag: level === 1 ? "Ganze zählen" : "Ganze erweitern", rule: level === 1 ? "Zähler durch Nenner teilen." : "Zähler und Nenner werden mit derselben Zahl multipliziert.", short: level === 1 ? "Zähle vollständige Nennergruppen." : "Wandle die Ganzen in gleich große Teilstücke um.", row: level === 1 ? index : index * 2 + 1 };
      });
      return { ...object, mistakes };
    }
    if (level === 3 && object.t === "choice" && Array.isArray(object.options) && Array.isArray(object.answer) && Array.isArray(object.mistakes)) {
      choiceSeen = true;
      const answers = object.answer as number[];
      const mistakes = object.mistakes.map((mistake) => {
        if (!isObj(mistake) || typeof mistake.option !== "number") return mistake;
        const optionIndex = mistake.option;
        const isOmission = answers.includes(optionIndex);
        return {
          ...mistake,
          message: isOmission ? "Prüfe bei dieser Aussage noch einmal, ob die Division ohne Rest aufgeht." : "Beim Teilen des Zählers durch den Nenner bleibt ein Rest.",
          why: "Eine natürliche Zahl entsteht, wenn der Quotient ohne Rest herauskommt.",
          tag: "Teilbarkeit prüfen",
          rule: "Der Zähler muss ein Vielfaches des Nenners sein.",
          next: "Teile Zähler durch Nenner und achte darauf, ob Teile übrig bleiben.",
          short: "Prüfe die Division auf einen Rest.",
          row: optionIndex,
        };
      });
      return { ...object, mistakes };
    }
    return object;
  }) as Content);

  const explanation = level === 3
    ? "Teile bei jedem Bruch den Zähler durch den Nenner. Nur ein Quotient ohne Rest ist eine natürliche Zahl."
    : level === 1
      ? fractions.map((fraction) => `${fraction.numerator}/${fraction.denominator} = ${fraction.numerator} : ${fraction.denominator} = ${fraction.numerator / fraction.denominator}`).join("; ")
      : fractions.map((fraction) => {
          const whole = fraction.numerator / fraction.denominator;
          return `${whole} = ${whole} · ${fraction.denominator}/${fraction.denominator} = ${fraction.numerator}/${fraction.denominator}`;
        }).join("; ");
  const hint = level === 1
    ? "Ein Ganzes hat so viele Teilstücke wie der Nenner angibt. Teile den Zähler in vollständige Gruppen dieser Größe."
    : level === 2
      ? "Ein Ganzes besteht aus so vielen Teilstücken, wie der vorgegebene Nenner angibt. Multipliziere diese Teilzahl mit der Anzahl der Ganzen und behalte den Nenner bei."
      : "Teile bei jedem Bruch den Zähler durch den Nenner und prüfe, ob ein Rest bleibt.";
  return { ...task, steps: [{ ...step, hint, explanation, worked, content: level === 3 && !choiceSeen ? step.content : content }] };
}

/** Tipp für `f6-gemischt-luecken` (Stufe 1/2): Richtung aus der ersten Zeile, mit deren Zahlen. */
function gemischtLueckenHint(line: unknown, mixed: { numerator: number; denominator: number; whole?: number }, improper: { numerator: number }): string {
  const fracs: Obj[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (isObj(value)) {
      if (isObj(value.frac)) fracs.push(value.frac);
      else Object.values(value).forEach(walk);
    }
  };
  walk(line);
  const isGap = (raw: unknown): boolean => isObj(raw) && raw.gap === "number";
  const improperFrac = fracs.find((frac) => !Object.prototype.hasOwnProperty.call(frac, "whole"));
  const d = mixed.denominator;
  const w = mixed.whole!;
  if (improperFrac && isGap(improperFrac.num)) {
    return `Erste Zeile: Ein Ganzes besteht aus ${d} Teilen. Wie viele Teile sind ${w} Ganze, und wie viele Teile kommen durch die ${mixed.numerator} dazu?`;
  }
  const mixedFrac = fracs.find((frac) => Object.prototype.hasOwnProperty.call(frac, "whole"));
  if (mixedFrac && isGap(mixedFrac.whole)) {
    return `Erste Zeile: Aus jeweils ${d} Teilen wird ein Ganzes. Schreibe die Vielfachen von ${d} auf: Welches ist das größte, das nicht über ${improper.numerator} liegt?`;
  }
  return `Erste Zeile: Ein Ganzes besteht aus ${d} Teilen. Wie viele Teile stecken in den ${w} Ganzen, und wie viele der ${improper.numerator} Teile bleiben dann?`;
}

function improveGemischtLuecken(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  if (!step || step.content.length !== 2) return task;
  const pairs = step.content.map((line) => {
    const fractions = collectFractions(line);
    const mixed = fractions.find((fraction) => fraction.whole !== undefined);
    const improper = fractions.find((fraction) => fraction.whole === undefined);
    return mixed && mixed.whole !== undefined && improper
      ? { mixed, improper }
      : undefined;
  });
  if (pairs.some((pair) => !pair) || pairs.some((pair) => {
    const { mixed, improper } = pair!;
    return mixed.denominator !== improper.denominator || improper.numerator !== mixed.whole! * mixed.denominator + mixed.numerator;
  })) return task;
  const completePairs = pairs as { mixed: { numerator: number; denominator: number; whole?: number }; improper: { numerator: number; denominator: number } }[];
  const worked: WorkedLine[] = completePairs.flatMap(({ mixed, improper }) => {
    const whole = mixed.whole!;
    const remainder = mixed.numerator;
    const denominator = mixed.denominator;
    const wholePieces = whole * denominator;
    const groups = whole === 1 ? "eine vollständige Gruppe" : `${whole} vollständige Gruppen`;
    const remainderLabel = remainder === 1 ? "1 Reststück" : `${remainder} Reststücke`;
    return [
      { title: "Ganze Gruppen und Rest erkennen", text: `Der unechte Bruch ${improper.numerator}/${denominator} enthält ${groups} zu je ${denominator} Teilstücken und ${remainderLabel}.`, calc: [`${improper.numerator} : ${denominator} = ${whole} Rest ${remainder}`] },
      { title: "Ganze in Teilstücke umrechnen", text: `${whole === 1 ? "Ein Ganzes enthält" : `${whole} Ganze enthalten`} zusammen ${wholePieces} Teilstücke.`, calc: [`${whole} · ${denominator} = ${wholePieces}`] },
      { title: "Rest nach den ganzen Gruppen bestimmen", text: remainder === 1 ? "Nach den vollständigen Gruppen bleibt ein Teilstück übrig." : `Nach den vollständigen Gruppen bleiben ${remainder} Teilstücke übrig.`, calc: [`${improper.numerator} − ${wholePieces} = ${remainder}`] },
      { title: "Gleichwertige Brüche aufschreiben", text: `Beide Darstellungen zählen dieselben Teilstücke. Die Teilzahl pro Ganzem bleibt ${denominator}; daher gilt ${whole} ${remainder}/${denominator} = ${improper.numerator}/${denominator}.`, calc: [`${whole} ${remainder}/${denominator} = ${improper.numerator}/${denominator}`] },
    ];
  });
  const content = step.content.map((line, pairIndex) => {
    const { mixed, improper } = completePairs[pairIndex];
    const start = pairIndex * 4;
    const patchGap = (raw: unknown, kind: "whole" | "mixedNumerator" | "denominator" | "improperNumerator", row: number): unknown => {
      if (!isObj(raw) || raw.gap !== "number" || !Array.isArray(raw.mistakes)) return raw;
      return { ...raw, mistakes: raw.mistakes.map((mistake) => {
        if (!isObj(mistake)) return mistake;
        let feedback: Obj;
        let feedbackRow = row;
        if (kind === "whole") {
          const tooMany = typeof mistake.value === "number" && mistake.value > mixed.whole!;
          feedback = {
            message: tooMany ? "Hier wurde eine vollständige Nennergruppe zu viel gezählt." : "Prüfe, wie viele vollständige Nennergruppen in den Zähler passen.",
            why: "Der Quotient gibt die vollständigen Gruppen an; übrig gebliebene Teilstücke gehören zum Bruchteil.",
            tag: "Ganze Gruppen",
            rule: "Ein Ganzes besteht aus so vielen Teilstücken, wie der Nenner angibt.",
            next: "Teile den Zähler in vollständige Nennergruppen und einen Rest auf.",
            short: "Zähle die vollständigen Nennergruppen.",
          };
        } else if (kind === "mixedNumerator") {
          const subtractWholeOnly = mistake.value === improper.numerator - mixed.whole!;
          feedback = subtractWholeOnly
            ? { message: "Ziehe die Teilstücke der ganzen Gruppen ab, nicht nur die Anzahl der Ganzen.", why: "Jedes Ganze muss zuerst in gleich große Teilstücke umgerechnet werden.", tag: "Rest bestimmen", rule: "Der Bruchzähler beschreibt die Teilstücke, die keiner vollständigen Gruppe mehr angehören.", next: "Überlege, welche Teilstücke nach den vollständigen Gruppen übrig bleiben.", short: "Bestimme den Rest nach den vollständigen Gruppen." }
            : { message: "Im Bruchteil steht nur der Rest nach den vollständigen Ganzen.", why: "Der Zähler des Bruchteils zählt die Teilstücke, die keiner ganzen Nennergruppe mehr angehören.", tag: "Rest bestimmen", rule: "Der Bruchzähler beschreibt die übrigen Teilstücke.", next: "Prüfe, welche Teilstücke keiner vollständigen Gruppe mehr angehören.", short: "Bestimme den Rest nach den vollständigen Gruppen." };
        } else if (kind === "improperNumerator") {
          const addsGroupsAsPieces = mistake.value === mixed.whole! + mixed.numerator;
          const omitsRemainder = mistake.value === mixed.whole! * mixed.denominator;
          if (addsGroupsAsPieces && omitsRemainder) {
            feedback = { message: "Der Zähler muss die Teilstücke der ganzen Gruppen und den Rest enthalten.", why: "Prüfe, ob du die Ganzen erst in Teilstücke umgerechnet und anschließend die übrigen Teilstücke addiert hast.", tag: "Gruppen und Rest", rule: "Unechter Zähler = Ganze · Nenner + Rest.", next: "Prüfe die Umrechnung der Ganzen und zähle danach den Rest dazu.", short: "Prüfe Umrechnung und Rest." };
            feedbackRow = start + 3;
          } else if (addsGroupsAsPieces) {
            feedback = { message: "Wandle jedes Ganze in so viele Teilstücke um, wie der Nenner angibt.", why: "Die vollständigen Gruppen müssen als Teilstücke gezählt werden, bevor der Rest dazukommt.", tag: "Ganze umrechnen", rule: "Alle Teilstücke aus den ganzen Gruppen gehören zum unechten Zähler.", next: "Bestimme zuerst die Teilstücke aus den ganzen Gruppen.", short: "Wandle die ganzen Gruppen in Teilstücke um." };
            feedbackRow = start + 1;
          } else if (omitsRemainder) {
            feedback = { message: "Zu den Teilstücken der ganzen Gruppen fehlt noch der Rest.", why: "Der Zähler des unechten Bruchs umfasst die ganzen Gruppen und die übrigen Teilstücke.", tag: "Rest dazuzählen", rule: "Der unechte Zähler enthält auch die Teilstücke aus dem Bruchteil.", next: "Prüfe, ob alle Teilstücke des Bruchteils berücksichtigt wurden.", short: "Zähle den Rest zu den ganzen Gruppen." };
            feedbackRow = start + 2;
          } else {
            feedback = { message: "Prüfe die Umrechnung der Ganzen und den Rest.", why: "Der unechte Zähler umfasst alle Teilstücke aus den ganzen Gruppen und dem Bruchteil.", tag: "Zähler prüfen", rule: "Alle Teilstücke aus den ganzen Gruppen und dem Bruchteil werden zusammengezählt.", next: "Prüfe, ob ganze Gruppen und Rest berücksichtigt sind.", short: "Prüfe Gruppen und Rest." };
          }
        } else {
          feedback = { message: "Beide Nenner müssen dieselbe Teilzahl pro Ganzem angeben.", why: "Die gemischte Zahl und der unechte Bruch beschreiben dieselbe Größe mit gleich großen Teilstücken.", tag: "Nenner vergleichen", rule: "Bei diesen gleichwertigen Darstellungen ist der Nenner auf beiden Seiten gleich.", next: "Bestimme die Einteilung eines Ganzen und prüfe, ob sie auf beiden Seiten übereinstimmt.", short: "Prüfe die gemeinsame Teilzahl pro Ganzem." };
          feedbackRow = start + 3;
        }
        return { ...mistake, ...feedback, nextShow: undefined, row: feedbackRow };
      }) };
    };
    return mapObjects(line, (object) => {
      if (!isObj(object.frac)) return object;
      const isMixed = Object.prototype.hasOwnProperty.call(object.frac, "whole");
      return { ...object, frac: {
        ...object.frac,
        ...(isMixed ? { whole: patchGap(object.frac.whole, "whole", start) } : {}),
        num: patchGap(object.frac.num, isMixed ? "mixedNumerator" : "improperNumerator", start + (isMixed ? 2 : 1)),
        den: patchGap(object.frac.den, "denominator", start + 3),
      } };
    }) as Content;
  });
  const explanation = completePairs.map(({ mixed, improper }) => `$\\displaystyle ${mixed.whole}\\,\\frac{${mixed.numerator}}{${mixed.denominator}} = \\frac{${mixed.whole!} \\cdot ${mixed.denominator} + ${mixed.numerator}}{${mixed.denominator}} = \\frac{${improper.numerator}}{${improper.denominator}}$`).join("; ");
  const hint = level === 3
    ? "Lies ganze Zahl und Bruchteil getrennt. Beide Darstellungen müssen dieselbe Teilzahl pro Ganzem verwenden."
    : gemischtLueckenHint(step.content[0], completePairs[0].mixed, completePairs[0].improper);
  return { ...task, steps: [{ ...step, hint, explanation, worked, content }] };
}

function improveGemischtBisGanzes(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  if (!step || step.content.length !== 2) return task;
  const collectGaps = (value: unknown): Obj[] => {
    if (Array.isArray(value)) return value.flatMap(collectGaps);
    if (!isObj(value)) return [];
    if (value.gap === "number") return [value];
    return Object.values(value).flatMap(collectGaps);
  };
  const items = step.content.map((line, index) => {
    const source = readFraction(line);
    const gaps = collectGaps(line);
    if (!source || gaps.length !== (level === 3 ? 3 : 2) || source.denominator < 2) return undefined;
    const denominator = source.denominator;
    const whole = level === 1 ? 0 : level === 2 ? source.whole ?? 0 : Math.floor(source.numerator / denominator);
    const remainder = level === 3 ? source.numerator % denominator : source.numerator;
    if (remainder <= 0 || remainder >= denominator) return undefined;
    const missing = denominator - remainder;
    const nextWhole = whole + 1;
    const start = index * (level === 3 ? 4 : 3);
    const sourceLabel = level === 3
      ? `${source.numerator}/${denominator}`
      : level === 2 ? `${whole} ${remainder}/${denominator}` : `${remainder}/${denominator}`;
    const mixedLabel = `${whole} ${remainder}/${denominator}`;
    const worked: WorkedLine[] = level === 3
      ? [
          { title: "Ganze Gruppen und Rest bestimmen", text: `Teile ${source.numerator} Teilstücke in Gruppen zu je ${denominator}; der Quotient zählt die Ganzen, ${remainder === 1 ? "der Rest zählt das übrig gebliebene Teilstück." : "der Rest zählt die übrigen Teilstücke."}`, calc: [`${source.numerator} : ${denominator} = ${whole} Rest ${remainder}`] },
          { title: "Die ganzen Gruppen nachprüfen", text: `Die vollständigen Gruppen enthalten zusammen ${whole * denominator} Teilstücke.`, calc: [`${whole} · ${denominator} = ${whole * denominator}`, `${source.numerator} − ${whole * denominator} = ${remainder}`] },
          { title: "Fehlende Teilstücke berechnen", text: `Ergänze den Rest bis zu den ${denominator} Teilstücken eines Ganzen.`, calc: [`${denominator} − ${remainder} = ${missing}`] },
          { title: "Ergänzung und nächste Zahl prüfen", text: `${sourceLabel} und die Ergänzung ergeben zusammen die nächste natürliche Zahl ${nextWhole}.`, calc: [`${mixedLabel} + ${missing}/${denominator} = ${whole} + ${denominator}/${denominator} = ${nextWhole}`] },
        ]
      : [
          level === 1
            ? { title: "Ein Ganzes als Bruch schreiben", text: `Ein Ganzes enthält ${denominator} gleich große Teilstücke.`, calc: [`1 Ganzes = ${denominator}/${denominator}`] }
            : { title: "Nächstes Ganzes bestimmen", text: `Zum ganzzahligen Anteil ${whole} führt das nächste Ganze ${nextWhole}.`, calc: [`${whole} + 1 = ${nextWhole}`] },
          { title: "Fehlende Teilstücke berechnen", text: `${remainder === 1 ? "Ziehe das eine vorhandene Teilstück" : `Ziehe die vorhandenen ${remainder} Teilstücke`} von den ${denominator} Teilstücken eines Ganzen ab.`, calc: [`${denominator} − ${remainder} = ${missing}`] },
          { title: "Ergänzung prüfen", text: level === 1
            ? "Der vorhandene Bruch und die Ergänzung ergeben ein Ganzes."
            : `Der vorhandene Bruchteil und die Ergänzung ergeben zusammen das nächste Ganze ${nextWhole}.`,
          calc: level === 1
            ? [`${remainder}/${denominator} + ${missing}/${denominator} = ${denominator}/${denominator} = 1`]
            : [`${whole} ${remainder}/${denominator} + ${missing}/${denominator} = ${whole} + ${denominator}/${denominator} = ${nextWhole}`] },
        ];
    return { sourceNumerator: source.numerator, denominator, whole, remainder, missing, nextWhole, sourceLabel, mixedLabel, start, worked };
  });
  if (items.some((item) => !item)) return task;
  const completeItems = items as NonNullable<(typeof items)[number]>[];
  const worked = completeItems.flatMap((item) => item.worked);
  const content = step.content.map((line, lineIndex) => {
    const item = completeItems[lineIndex];
    let gapIndex = 0;
    return mapObjects(line, (object) => {
      if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
      const thisGap = gapIndex++;
      const row = thisGap === 0 ? item.start + (level === 3 ? 2 : 1) : item.start;
      const mistakes = object.mistakes.map((mistake) => {
        if (!isObj(mistake)) return mistake;
        let feedback: Obj;
        if (thisGap === 0) {
          if (mistake.value === item.remainder) {
            feedback = { message: "Das ist der bereits vorhandene Zähler. Gesucht ist die Ergänzung bis zum Nenner.", why: "Addiere die vorhandenen und die fehlenden Teilstücke zu einem vollständigen Ganzen.", tag: "Ergänzung berechnen", rule: "Fehlende Teilstücke = Nenner − vorhandener Zähler.", next: "Ziehe den vorhandenen Zähler vom Nenner ab.", short: "Bestimme die fehlenden Teilstücke." };
          } else if (mistake.value === item.denominator) {
            feedback = { message: "Das wäre ein ganzes Ganzes; gesucht ist nur der noch fehlende Teil.", why: "Der gegebene Bruch enthält bereits einige Teilstücke des Ganzen.", tag: "Ergänzung berechnen", rule: "Vorhandene Teilstücke und Ergänzung zusammen ergeben den Nenner.", next: "Vergleiche den vorhandenen Zähler mit der Teilzahl im Nenner.", short: "Ergänze nur die fehlenden Teilstücke." };
          } else {
            feedback = { message: "Bestimme, wie viele Teilstücke bis zu einem ganzen Nenner fehlen.", why: "Der vorhandene Bruchteil muss mit der Ergänzung genau ein Ganzes bilden.", tag: "Ergänzung berechnen", rule: "Fehlende Teilstücke = Nenner − vorhandener Zähler.", next: "Ziehe den vorhandenen Zähler vom Nenner ab.", short: "Berechne den fehlenden Anteil." };
          }
        } else if (level < 3) {
          feedback = { message: "Der Nenner bleibt die Zahl der gleich großen Teilstücke in einem Ganzen.", why: "Beim Ergänzen ändert sich der Zähler; die Größe der Teilstücke bleibt gleich.", tag: "Nenner beibehalten", rule: "Gleichnamige Brüche haben denselben Nenner.", next: "Übernimm die Einteilung des gegebenen Bruchs.", short: "Behalte den Nenner bei." };
        } else if (thisGap === 1) {
          feedback = { message: "Der Nenner beschreibt weiterhin die Teilstücke pro Ganzem.", why: "Die Ergänzung verändert die Zahl der Teilstücke, die ein Ganzes bilden, nicht.", tag: "Nenner beibehalten", rule: "Der Nenner gibt die Teilstücke in einem Ganzen an.", next: "Vergleiche den Nenner mit der Einteilung des gegebenen Bruchs.", short: "Behalte die Einteilung bei." };
        } else if (mistake.value === item.whole) {
          feedback = { message: "Das ist das schon erreichte Ganze. Gesucht ist die nächste natürliche Zahl.", why: "Der Bruchteil ist noch kleiner als ein weiteres Ganzes.", tag: "Nächste natürliche Zahl", rule: "Zur nächsten natürlichen Zahl wird der ganzzahlige Anteil um eins erhöht.", next: "Gehe vom ganzzahligen Anteil einen Schritt weiter.", short: "Bestimme die nächste natürliche Zahl." };
        } else if (mistake.value === item.sourceNumerator) {
          feedback = { message: "Der Zähler zählt Teilstücke und ist nicht die gesuchte natürliche Zahl.", why: "Bestimme erst, wie viele vollständige Ganze und wie viele Reststücke der Bruch enthält.", tag: "Nächste natürliche Zahl", rule: "Die nächste natürliche Zahl folgt auf den ganzzahligen Anteil.", next: "Bestimme den ganzzahligen Anteil durch Division des Zählers durch den Nenner.", short: "Bestimme das nächste Ganze." };
        } else {
          feedback = { message: "Bestimme die Zahl, die unmittelbar auf den ganzzahligen Anteil folgt.", why: "Der Bruchteil ist noch kleiner als ein weiteres Ganzes.", tag: "Nächste natürliche Zahl", rule: "Zur nächsten natürlichen Zahl wird der ganzzahlige Anteil um eins erhöht.", next: "Gehe vom ganzzahligen Anteil einen Schritt weiter.", short: "Bestimme die nächste natürliche Zahl." };
        }
        return { ...mistake, ...feedback, nextShow: undefined, row };
      });
      return { ...object, mistakes };
    }) as Content;
  });
  const hint = level === 3
    ? "Teile den Zähler durch den Nenner. Ergänze danach den Rest bis zu einem ganzen Nenner und bestimme die nächste natürliche Zahl."
    : "Schreibe ein Ganzes als Bruch mit dem gegebenen Nenner. Ziehe dann den vorhandenen Zähler vom Nenner ab; der Nenner bleibt gleich.";
  const explanation = completeItems.map((item, index) => level === 3
    ? `Beispiel ${index + 1}: ${item.sourceLabel} = ${item.mixedLabel}; bis ${item.nextWhole} fehlen ${item.missing}/${item.denominator}.`
    : level === 1
      ? `Beispiel ${index + 1}: ${item.sourceLabel} + ${item.missing}/${item.denominator} = ${item.denominator}/${item.denominator} = 1.`
      : `Beispiel ${index + 1}: ${item.sourceLabel} + ${item.missing}/${item.denominator} = ${item.whole} + ${item.denominator}/${item.denominator} = ${item.nextWhole}.`
  ).join(" ");
  return { ...task, steps: [{ ...step, hint, explanation, worked, content }] };
}

function improveGemischtDarstellungPruefen(task: DraftTask, level: number): DraftTask {
  const choiceStep = task.steps[0];
  if (!choiceStep) return task;
  const fractionFromExplanation = choiceStep.explanation?.match(/(?:^|\D)(\d+)\s+(\d+)\s*\/\s*(\d+)/);
  const actual = task.steps[1]
    ? readFraction(task.steps[1].content)
    : fractionFromExplanation
      ? { whole: Number(fractionFromExplanation[1]), numerator: Number(fractionFromExplanation[2]), denominator: Number(fractionFromExplanation[3]) }
      : undefined;
  if (!actual || actual.whole === undefined || actual.denominator < 2 || actual.numerator <= 0 || actual.numerator >= actual.denominator) return task;
  const whole = actual.whole;
  const numerator = actual.numerator;
  const denominator = actual.denominator;
  const improperNumerator = whole * denominator + numerator;
  const firstChoice = choiceStep.content.find((node) => node.t === "choice");
  const trueClaim = firstChoice?.t === "choice" && firstChoice.options[firstChoice.answer[0] ?? -1] === "Stimmt.";
  const sourceExplanation = choiceStep.explanation ?? "";
  // Fehlerart aus der Begründung des Generators (seit Runde 2 mischen Stufe 2 und 3 die Fehlerarten)
  void level;
  const cause = trueClaim ? "true"
    : /weißen Teile/i.test(sourceExplanation) ? "white-parts"
      : /Jedes Ganze ist in/i.test(sourceExplanation) ? "denominator"
        : /Der Bruchteil/i.test(sourceExplanation) ? "mixed-swap"
          : /Der unechte Bruch/i.test(sourceExplanation) ? "improper-swap" : "whole";
  const wholeClause = whole === 1 ? "ein vollständig gefärbtes Ganzes" : `${whole} vollständig gefärbte Ganze`;
  const mixedLabel = `${whole} ${numerator}/${denominator}`;
  const worked: WorkedLine[] = [
    { title: "Vollständige Ganze zählen", text: whole === 1
      ? "Im Bild ist ein Ganzes vollständig gefärbt. Ein begonnenes, aber nicht vollständiges Ganzes zählt zum Bruchteil."
      : `Im Bild sind ${whole} Ganze vollständig gefärbt. Ein begonnenes, aber nicht vollständiges Ganzes zählt zum Bruchteil.` },
    { title: "Gefärbte Teile im letzten Ganzen zählen", text: numerator === 1 ? "Ein Teilstück des letzten Ganzen ist gefärbt." : `${numerator} Teilstücke des letzten Ganzen sind gefärbt.`, calc: [`Zähler: ${numerator}`] },
    { title: "Teile eines Ganzen zählen", text: `Der Nenner zählt alle gleich großen Teilstücke des letzten Ganzen.`, calc: [`Nenner: ${denominator}`] },
    { title: "Gemischte Zahl prüfen", text: `Die Darstellung lautet ${mixedLabel}; als unechter Bruch entspricht das ${improperNumerator}/${denominator}.`, calc: [`${whole} + ${numerator}/${denominator} = ${mixedLabel} = ${improperNumerator}/${denominator}`] },
  ];
  const choiceFeedback = cause === "true"
    ? { message: "Die Bildaussage stimmt. Die vollen Ganzen und der Bruchteil des letzten Ganzen passen.", why: "Jedes vollständig gefärbte Ganze zählt als eine Einheit; der letzte Anteil zählt gefärbte Teile von allen gleich großen Teilen.", tag: "Aussage geprüft", rule: "Ein angefangenes Ganzes zählt nur mit seinem gefärbten Anteil.", next: "Zähle die vollständigen Ganze und prüfe danach Zähler und Nenner des letzten Anteils.", short: "Die Darstellung stimmt.", row: 3 }
    : cause === "whole"
      ? { message: "Der Fehler liegt bei der Anzahl der Ganzen: Ein angefangenes Ganzes ist nicht vollständig gefärbt.", why: "Als ganze Einheiten zählen nur vollständig gefärbte Bilder; das letzte Bild liefert den Bruchteil.", tag: "Ganze gezählt", rule: "Nur vollständig gefärbte Ganze zählen als ganze Einheiten.", next: "Zähle nur die vollständig gefärbten Ganze und prüfe das letzte Bild als Bruchteil.", short: "Zähle nur vollständige Ganze.", row: 0 }
      : cause === "white-parts"
        ? { message: "Der Fehler liegt im Bruchteil: Gezählt wurden weiße statt gefärbter Teilstücke.", why: "Der Zähler zählt nur die gefärbten Teilstücke des letzten Ganzen.", tag: "Gefärbte Teile zählen", rule: "Zähler = gefärbte Teile; Nenner = alle gleich großen Teile eines Ganzen.", next: "Zähle im letzten Ganzen nur die gefärbten Teile.", short: "Zähle die gefärbten Teile.", row: 1 }
        : cause === "denominator"
          ? { message: "Der Fehler liegt im Nenner: Er muss die Einteilung eines Ganzen angeben.", why: "Die Zahl der Ganzen stimmt; für den Bruchteil müssen alle gleich großen Teile eines Ganzen gezählt werden.", tag: "Nenner bestimmen", rule: "Der Nenner zählt alle gleich großen Teile eines Ganzen.", next: "Prüfe, in wie viele gleich große Teile ein Ganzes geteilt ist.", short: "Zähle alle Teile eines Ganzen.", row: 2 }
          : cause === "mixed-swap"
            ? { message: "Der ganzzahlige Anteil stimmt, aber im Bruchteil sind Zähler und Nenner vertauscht.", why: "Der Zähler zählt gefärbte Teile; der Nenner zählt alle gleich großen Teile des letzten Ganzen.", tag: "Bruchteil geprüft", rule: "Im Bruchteil steht der Zähler oben und der Nenner unten.", next: "Ordne die gefärbten Teile und alle Teile des letzten Ganzen den richtigen Bruchzahlen zu.", short: "Prüfe Zähler und Nenner.", row: 1 }
            : { message: "Im unechten Bruch sind Zähler und Nenner vertauscht.", why: "Der Zähler zählt alle Teilstücke der ganzen Bilder und des Bruchteils; der Nenner bleibt die Teilzahl pro Ganzem.", tag: "Unechten Bruch geprüft", rule: "Der Nenner gibt die Teilzahl pro Ganzem an; der Zähler zählt gleich große Teilstücke.", next: "Vergleiche, welche Zahl die Teilstücke zählt und welche Zahl die Einteilung angibt.", short: "Prüfe die Rollen von Zähler und Nenner.", row: 1 };
  const firstContent = choiceStep.content.map((node) => mapObjects(node, (object) => {
    if (object.t !== "choice" || !Array.isArray(object.mistakes)) return object;
    const options = Array.isArray(object.options) ? object.options.map(String) : [];
    return { ...object, mistakes: object.mistakes.map((raw) => {
      if (!isObj(raw)) return raw;
      // Die Meldung widerlegt nur die gewählte Option, ohne die richtige zu nennen; die Diagnose steht in short.
      const label = typeof raw.option === "number" ? options[raw.option] ?? "" : "";
      const answers = Array.isArray(object.answer) ? object.answer : [];
      const omitted = typeof raw.option === "number" && answers.includes(raw.option);
      const bruchteilCause = cause === "white-parts" || cause === "denominator" || cause === "mixed-swap" || cause === "improper-swap";
      const own = omitted
        ? { message: "Prüfe die Behauptung noch einmal am Bild.", why: "Zähle volle Ganze und die Teile im letzten Ganzen und vergleiche mit der Behauptung." }
        : label === "Stimmt."
          ? { message: "Zähle volle Ganze und die Teile im letzten Ganzen noch einmal und vergleiche mit der Behauptung.", why: "Eine gemischte Zahl stimmt nur, wenn Ganze, Zähler und Nenner alle zum Bild passen." }
          : /Anzahl der Ganzen/.test(label)
            ? { message: "Die Anzahl der vollständig gefärbten Ganzen passt zur Behauptung.", why: "Prüfe, ob der Fehler an einer anderen Stelle liegt – oder ob alles stimmt." }
            : /vertauscht/.test(label)
              ? { message: "Vertauscht sind Zähler und Nenner hier nicht.", why: "Zähler: gefärbte Teile im letzten Ganzen. Nenner: alle Teile eines Ganzen. Vergleiche beide mit der Behauptung." }
              : /Bruchteil/.test(label)
                ? bruchteilCause
                  ? { message: "Prüfe genauer, was am Bruch nicht stimmt: die Zahlen selbst oder nur ihre Plätze?", why: "Vergleiche Zähler und Nenner der Behauptung einzeln mit dem Bild." }
                  : { message: "Der Bruchteil der Behauptung passt zum letzten Ganzen.", why: "Prüfe, ob der Fehler an einer anderen Stelle liegt – oder ob alles stimmt." }
                : { message: "Prüfe die Behauptung noch einmal am Bild.", why: "Zähle volle Ganze und die Teile im letzten Ganzen und vergleiche mit der Behauptung." };
      return { ...raw, ...choiceFeedback, ...own, next: "Zähle die vollen Ganzen und im letzten Ganzen die gefärbten und alle Teile.", short: choiceFeedback.message, nextShow: undefined };
    }) };
  }) as Content);
  const firstStep: typeof choiceStep = {
    ...choiceStep,
    content: firstContent,
    hint: "Zähle die vollständig gefärbten Ganze. Bestimme im letzten Ganzen, wie viele Teile gefärbt sind und aus wie vielen gleich großen Teilen das Ganze besteht.",
    explanation: `Das Bild zeigt ${wholeClause} und ${numerator}/${denominator} des letzten Ganzen. Das ergibt ${mixedLabel} (${improperNumerator}/${denominator}).`,
    worked,
  };
  if (!task.steps[1]) return { ...task, steps: [firstStep] };
  const second = task.steps[1];
  const numberGaps: Obj[] = [];
  const collectGaps = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(collectGaps);
    else if (isObj(value)) {
      if (value.gap === "number") numberGaps.push(value);
      else Object.values(value).forEach(collectGaps);
    }
  };
  second.content.forEach(collectGaps);
  if (numberGaps.length !== 3) return { ...task, steps: [firstStep, second] };
  let gapIndex = 0;
  const secondContent = second.content.map((node) => mapObjects(node, (object) => {
    if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
    const kind = gapIndex++;
    const row = kind === 0 ? 0 : kind === 1 ? 1 : 2;
    const mistakes = object.mistakes.map((raw) => {
      if (!isObj(raw) || typeof raw.value !== "number") return raw;
      let feedback: Obj;
      if (kind === 0) {
        feedback = raw.value < whole
          ? { message: "Du hast ein vollständig gefärbtes Ganzes ausgelassen.", why: "Jedes vollständig gefärbte Bild zählt als eine ganze Einheit.", tag: "Ganze zählen", rule: "Zähle jedes vollständig gefärbte Ganze.", next: "Prüfe noch einmal, wie viele Bilder vollständig gefärbt sind.", short: "Zähle alle vollständigen Ganze." }
          : { message: "Das letzte Bild ist nicht vollständig gefärbt und zählt deshalb nicht als ganzes Bild.", why: "Zähle als Ganzzahl nur vollständig gefärbte Ganze.", tag: "Ganze zählen", rule: "Ein angefangenes Ganzes zählt zum Bruchteil.", next: "Zähle nur vollständig gefärbte Bilder als Ganze.", short: "Zähle vollständige Ganze." };
      } else if (kind === 1 && raw.value === denominator - numerator) {
        feedback = { message: "Das ist die Zahl der weißen Teilstücke. Gesucht sind die gefärbten Teilstücke.", why: "Der Zähler der gemischten Zahl zählt nur die gefärbten Teile im letzten Ganzen.", tag: "Gefärbte Teile zählen", rule: "Der Zähler zählt gefärbte Teilstücke.", next: "Zähle im letzten Ganzen nur die gefärbten Teilstücke.", short: "Zähle die gefärbten Teile." };
      } else if (kind === 1) {
        feedback = { message: "Der Zähler zählt die gefärbten Teile im letzten Ganzen.", why: "Die weißen Teile gehören nicht zum gefärbten Anteil.", tag: "Zähler bestimmen", rule: "Der Zähler zählt die gesuchten, gefärbten Teilstücke.", next: "Zähle nur die gefärbten Teilstücke des letzten Ganzen.", short: "Bestimme den gefärbten Anteil." };
      } else if (raw.value === numerator) {
        feedback = { message: "Der Nenner zählt alle gleich großen Teilstücke des letzten Ganzen.", why: "Der Zähler und der Nenner beschreiben unterschiedliche Anzahlen.", tag: "Nenner bestimmen", rule: "Der Nenner zählt alle Teilstücke eines Ganzen.", next: "Zähle auch die ungefärbten Teilstücke mit.", short: "Zähle alle Teile des Ganzen." };
      } else {
        feedback = { message: "Der Nenner gibt die Teilzahl eines ganzen Bildes an.", why: "Zähle alle gleich großen Teilstücke im letzten Ganzen, nicht nur die gefärbten.", tag: "Nenner bestimmen", rule: "Der Nenner zählt alle Teilstücke eines Ganzen.", next: "Bestimme die gesamte Einteilung des letzten Ganzen.", short: "Zähle alle Teile eines Ganzen." };
      }
      return { ...raw, ...feedback, nextShow: undefined, row };
    });
    if (kind === 0 && !mistakes.some((mistake) => isObj(mistake) && mistake.value === whole - 1)) {
      mistakes.push({
        value: whole - 1,
        message: "Du hast ein vollständig gefärbtes Ganzes ausgelassen.",
        why: "Jedes vollständig gefärbte Bild zählt als eine ganze Einheit.",
        tag: "Ganze zählen",
        rule: "Zähle jedes vollständig gefärbte Ganze.",
        next: "Prüfe noch einmal, wie viele Bilder vollständig gefärbt sind.",
        short: "Zähle alle vollständigen Ganze.",
        row,
      });
    }
    return { ...object, mistakes };
  }) as Content);
  const secondWorked: WorkedLine[] = [
    { title: "Vollständige Ganze zählen", text: whole === 1 ? "Im Bild ist ein Ganzes vollständig gefärbt." : `Im Bild sind ${whole} Ganze vollständig gefärbt.` },
    { title: "Gefärbte Teilstücke zählen", text: "Zähle nur die gefärbten Teile des letzten Ganzen.", calc: [`Zähler: ${numerator}`] },
    { title: "Alle Teilstücke eines Ganzen zählen", text: "Zum Nenner gehören alle gleich großen, gefärbten und ungefärbten Teilstücke." , calc: [`Nenner: ${denominator}`] },
    { title: "Gemischte Zahl zusammensetzen", text: `Der gefärbte Anteil ist ${mixedLabel}.`, calc: [`${whole} ${numerator}/${denominator} = ${improperNumerator}/${denominator}`] },
  ];
  const secondStep: typeof second = {
    ...second,
    content: secondContent,
    hint: "Zähle die vollständig gefärbten Ganze. Im letzten Ganzen zähle die gefärbten Teile für den Zähler und alle gleich großen Teile für den Nenner.",
    explanation: `Das Bild zeigt ${wholeClause} und ${numerator}/${denominator} des letzten Ganzen: ${mixedLabel}.`,
    worked: secondWorked,
  };
  return { ...task, steps: [firstStep, secondStep] };
}

function improveErweiternKuerzenBild(task: DraftTask, level: number): DraftTask {
  const contentStep = task.steps[level === 3 ? 1 : 0];
  if (!contentStep) return task;
  const fractions = collectFractions(contentStep.content);
  if (fractions.length < 2) return task;
  const given = fractions[0];
  const target = fractions[1];
  const factor = level === 1
    ? target.numerator / given.numerator
    : given.numerator / target.numerator;
  if (!Number.isInteger(factor) || factor <= 1) return task;
  const numeratorValue = target.numerator;
  const denominatorValue = target.denominator;
  const sourceN = given.numerator;
  const sourceD = given.denominator;
  const firstWorked: WorkedLine[] = level === 3
    ? [
        { title: "Gemeinsame Teiler prüfen", text: "Ein Kürzungsfaktor muss sowohl den Zähler als auch den Nenner ohne Rest teilen.", calc: [`${sourceN} : k`, `${sourceD} : k`] },
        { title: "Passende Kürzungsfaktoren auswählen", text: "Wähle alle angebotenen Zahlen, die beide Zahlen ohne Rest teilen.", calc: [`Gemeinsame Teiler von ${sourceN} und ${sourceD}: ${((task.steps[0].content.find((node) => node.t === "choice") as Extract<Content, { t: "choice" }> | undefined)?.options ?? []).map(Number).filter((value) => Number.isInteger(value) && sourceN % value === 0 && sourceD % value === 0).join(", ")}`] },
      ]
    : level === 1
      ? [
          { title: "Einteilung verfeinern", text: "Jedes alte Teil wird in gleich große kleinere Teile aufgeteilt. Deshalb werden Zähler und Nenner mit demselben Faktor multipliziert." },
          { title: `Zähler und Nenner mit ${factor} multiplizieren`, text: `Zähler ${sourceN} und Nenner ${sourceD} werden mit demselben Erweiterungsfaktor ${factor} multipliziert. Die verfeinerte Einteilung zählt ${numeratorValue} gefärbte von ${denominatorValue} Teilstücken; der Anteil bleibt gleich.`, calc: [fracChain(sourceN, sourceD, "·", factor, numeratorValue, denominatorValue)] },
        ]
      : [
          { title: "Gleiche Teile zusammenfassen", text: "Gleich viele kleine Teile werden zu einem größeren Teil zusammengefasst. Zähler und Nenner werden durch denselben Faktor geteilt." },
          { title: `Zähler und Nenner durch ${factor} teilen`, text: `Zähler ${sourceN} und Nenner ${sourceD} werden durch denselben Kürzungsfaktor ${factor} geteilt. Die neue Einteilung ergibt denselben gefärbten Anteil.`, calc: [fracChain(sourceN, sourceD, ":", factor, numeratorValue, denominatorValue)] },
        ];
  const patchGaps = (step: typeof contentStep, kind: "expand" | "reduce"): typeof contentStep => {
    let gapIndex = 0;
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
      const index = gapIndex++;
      // Zähler und Nenner stehen im Lösungsweg in derselben Zeile (eine Bruchkette)
      const row = index <= 1 ? 1 : 0;
      return { ...object, mistakes: object.mistakes.map((raw) => {
        if (!isObj(raw)) return raw;
        let feedback: Obj;
        if (kind === "expand") {
          feedback = index === 0
            ? { message: "Der Zähler zählt die gefärbten Teilstücke der verfeinerten Einteilung.", why: "Jedes gefärbte Teil wird in gleich große kleinere Teile aufgeteilt.", tag: "Zähler erweitern", rule: "Beim Erweitern wird der Zähler mit demselben Faktor multipliziert wie der Nenner.", next: "Multipliziere die gefärbten Teile mit dem Erweiterungsfaktor.", short: "Zähler mit dem Faktor multiplizieren." }
            : index === 1
              ? { message: "Der Nenner zählt alle Teilstücke nach der feineren Einteilung.", why: "Jedes Teil des ursprünglichen Ganzen wird in gleich viele kleinere Teile zerlegt.", tag: "Nenner erweitern", rule: "Beim Erweitern wird der Nenner mit demselben Faktor multipliziert wie der Zähler.", next: "Multipliziere alle ursprünglichen Teile mit dem Erweiterungsfaktor.", short: "Nenner mit dem Faktor multiplizieren." }
              : { message: "Der Erweiterungsfaktor sagt, in wie viele kleinere Teile jedes alte Teil geteilt wird.", why: "Zähler und Nenner werden mit derselben Zahl multipliziert.", tag: "Erweiterungsfaktor", rule: "Ein Erweiterungsfaktor vervielfacht beide Bruchzahlen gleich.", next: "Vergleiche die alte und die neue Einteilung eines Teilstücks.", short: "Prüfe die neue Einteilung." };
        } else {
          feedback = index === 0
            ? { message: "Der neue Zähler entsteht, indem der alte Zähler durch den gemeinsamen Faktor geteilt wird.", why: "So werden die gefärbten kleinen Teile zu größeren Teilen zusammengefasst.", tag: "Zähler kürzen", rule: "Beim Kürzen werden Zähler und Nenner durch denselben Faktor geteilt.", next: "Teile den Zähler durch den Kürzungsfaktor.", short: "Zähler durch den Faktor teilen." }
            : index === 1
              ? { message: "Der neue Nenner entsteht durch Teilen des alten Nenners.", why: "Jeweils gleich viele kleine Teile werden zu einem größeren Teil zusammengefasst.", tag: "Nenner kürzen", rule: "Beim Kürzen werden Zähler und Nenner durch denselben Faktor geteilt.", next: "Teile den Nenner durch denselben Kürzungsfaktor.", short: "Nenner durch den Faktor teilen." }
              : Number.isInteger(Number(raw.value)) && Number(raw.value) > 1 && sourceN % Number(raw.value) === 0 && sourceD % Number(raw.value) === 0
                ? { message: "Mit dieser gemeinsamen Zahl ist der Bruch noch nicht vollständig gekürzt.", why: "Zähler und Nenner lassen sich noch durch einen weiteren gemeinsamen Teiler kürzen.", tag: "Weiter kürzen", rule: "Ein Bruch ist vollständig gekürzt, wenn Zähler und Nenner keinen gemeinsamen Teiler größer als 1 haben.", next: "Prüfe, ob nach dem Teilen noch ein gemeinsamer Teiler übrig bleibt.", short: "Prüfe auf einen weiteren gemeinsamen Teiler." }
                : Number(raw.value) === 1
                  ? { message: "1 teilt Zähler und Nenner, aber Teilen durch 1 ändert den Bruch nicht.", why: "Ein Kürzungsfaktor muss größer als 1 sein, damit der Bruch vereinfacht wird.", tag: "Faktor größer als 1 wählen", rule: "Zum Kürzen braucht man einen gemeinsamen Teiler größer als 1.", next: "Suche eine Zahl größer als 1, die Zähler und Nenner beide ohne Rest teilt.", short: "Suche einen gemeinsamen Teiler größer als 1." }
                : { message: "Diese Zahl teilt Zähler und Nenner nicht beide ohne Rest.", why: "Zum Kürzen muss dieselbe Zahl sowohl den Zähler als auch den Nenner ohne Rest teilen.", tag: "Gemeinsamen Teiler prüfen", rule: "Ein Kürzungsfaktor muss Zähler und Nenner teilen.", next: "Prüfe die Teilbarkeit dieser Zahl bei Zähler und Nenner getrennt.", short: "Prüfe beide Zahlen auf Teilbarkeit." };
        }
        return { ...raw, ...feedback, nextShow: undefined, row };
      }) };
    }) as Content);
    return { ...step, content };
  };
  if (level === 3) {
    const selectionStep = task.steps[0];
    const selectionContent = selectionStep.content.map((node) => mapObjects(node, (object) => {
      if (object.t !== "choice" || !Array.isArray(object.options) || !Array.isArray(object.answer) || !Array.isArray(object.mistakes)) return object;
      const answers = object.answer as number[];
      const options = object.options as string[];
      return { ...object, mistakes: object.mistakes.map((raw) => {
        if (!isObj(raw) || typeof raw.option !== "number") return raw;
        const candidate = Number(options[raw.option]);
        const isCommon = Number.isInteger(candidate) && candidate > 1 && sourceN % candidate === 0 && sourceD % candidate === 0;
        const omittedCorrect = isCommon && answers.includes(raw.option);
        const feedback = omittedCorrect
          ? { message: "Es fehlt noch mindestens eine Zahl, die Zähler und Nenner ohne Rest teilt.", why: "Noch nicht alle passenden Zahlen sind ausgewählt.", tag: "Auswahl unvollständig", rule: "Ein Kürzungsfaktor muss Zähler und Nenner ohne Rest teilen.", next: "Prüfe jede angebotene Zahl an beiden Zahlen.", short: "Prüfe jede angebotene Zahl an beiden Zahlen." }
          : { message: "Diese Zahl teilt Zähler und Nenner nicht beide ohne Rest und ist daher kein Kürzungsfaktor.", why: "Beim Kürzen müssen in Zähler und Nenner gleich viele Teilstücke zu einem zusammengefasst werden.", tag: "Gemeinsamen Teiler prüfen", rule: "Ein Kürzungsfaktor muss sowohl Zähler als auch Nenner teilen.", next: "Prüfe die Teilbarkeit bei beiden Zahlen getrennt.", short: "Prüfe die Teilbarkeit beider Zahlen." };
        return { ...raw, ...feedback, nextShow: undefined, row: 0 };
      }) };
    }) as Content);
    const choices = task.steps[0].content.find((node) => node.t === "choice");
    const options = choices?.t === "choice" ? choices.options.map(Number) : [];
    const commonDivisors = options.filter((value) => Number.isInteger(value) && value > 1 && sourceN % value === 0 && sourceD % value === 0);
    const selection: typeof selectionStep = {
      ...selectionStep,
      content: selectionContent,
      hint: "Ein Kürzungsfaktor muss sowohl den Zähler als auch den Nenner ohne Rest teilen. Prüfe jede angebotene Zahl an beiden Zahlen.",
      explanation: `${sourceN} und ${sourceD} haben gemeinsam die Teiler ${commonDivisors.join(", ")}.`,
      worked: firstWorked,
    };
    const reductionStep = patchGaps(task.steps[1], "reduce");
    const reductionWorked: WorkedLine[] = [
      { title: "Gemeinsamen Faktor wählen", text: "Der gleiche Kürzungsfaktor muss Zähler und Nenner ohne Rest teilen." },
      { title: `Zähler und Nenner durch ${factor} teilen`, text: `Teile Zähler ${sourceN} und Nenner ${sourceD} durch denselben Kürzungsfaktor ${factor}. Danach haben Zähler und Nenner keinen gemeinsamen Teiler größer als 1: vollständig gekürzt.`, calc: [fracChain(sourceN, sourceD, ":", factor, target.numerator, target.denominator)] },
    ];
    const reduction: typeof reductionStep = {
      ...reductionStep,
      hint: "Teile Zähler und Nenner durch denselben größten gemeinsamen Teiler. Prüfe danach, dass kein gemeinsamer Teiler größer als 1 übrig bleibt.",
      explanation: `${fracChain(sourceN, sourceD, ":", factor, target.numerator, target.denominator)}; der Bruch ist vollständig gekürzt.`,
      worked: reductionWorked,
    };
    return { ...task, steps: [selection, reduction] };
  }
  const updated = patchGaps(contentStep, level === 1 ? "expand" : "reduce");
  const hint = level === 1
    ? "Jedes Teil der alten Einteilung wird in gleich viele kleinere Teile zerlegt. Multipliziere Zähler und Nenner mit demselben Faktor."
    : "Fasse gleich viele kleine Teile zu einem größeren Teil zusammen. Teile Zähler und Nenner durch dieselbe Zahl.";
  const explanation = level === 1
    ? `${sourceN}/${sourceD} = ${numeratorValue}/${denominatorValue}; Zähler und Nenner wurden mit ${factor} multipliziert.`
    : `${sourceN}/${sourceD} = ${numeratorValue}/${denominatorValue}; Zähler und Nenner wurden durch ${factor} geteilt.`;
  return { ...task, steps: [{ ...updated, hint, explanation, worked: firstWorked }] };
}

function improveErweiternMitZahl(task: DraftTask, level: number): DraftTask {
  const tableStep = task.steps[level === 1 ? 1 : 0];
  const table = tableStep?.content.find((node) => node.t === "table");
  if (!tableStep || table?.t !== "table" || table.rows.length !== 3) return task;
  const rowData = table.rows.map((cells) => {
    const source = readFraction(cells[0]);
    const target = readFraction(cells[2]);
    const factorText = allStrings(cells[1]).join("").trim();
    const factor = Number(factorText);
    if (!source || !target || !Number.isInteger(factor) || factor <= 1) return undefined;
    const expectedNumerator = source.numerator * factor;
    const expectedDenominator = source.denominator * factor;
    if (target.numerator !== expectedNumerator || target.denominator !== expectedDenominator) return undefined;
    return { source, target, factor, expectedNumerator, expectedDenominator };
  });
  if (rowData.some((row) => !row)) return task;
  const rows = rowData as NonNullable<(typeof rowData)[number]>[];
  // Stufe 1: Schritt 1 ist dasselbe Beispiel wie die erste Tabellenzeile – die Doppelaufgabe entfällt.
  const display = level === 1 ? rows.slice(1) : rows;
  const worked: WorkedLine[] = display.flatMap(({ source, factor, expectedNumerator, expectedDenominator }, rowIndex) => {
    return [
          { title: `Zeile ${rowIndex + 1}: Einteilung verfeinern`, text: `In dieser Tabellenzeile wird jedes alte Teil in ${factor} kleinere Teile zerlegt. Zähler und Nenner müssen mit demselben Faktor vervielfacht werden.` },
          // Zähler und Nenner in EINEM Schritt, als eine Bruchkette (nie getrennte Zeilen)
          { title: `Zeile ${rowIndex + 1}: Zähler und Nenner mit ${factor} multiplizieren`, text: `Zähler ${source.numerator} und Nenner ${source.denominator} werden mit demselben Faktor ${factor} multipliziert; der Anteil bleibt gleich.`, calc: [`$\\displaystyle \\frac{${source.numerator}}{${source.denominator}} = \\frac{${source.numerator} \\cdot ${factor}}{${source.denominator} \\cdot ${factor}} = \\frac{${expectedNumerator}}{${expectedDenominator}}$`] },
        ];
  });
  const tableContent = tableStep.content.map((node) => {
    if (node.t !== "table") return node;
    return { ...node, rows: (level === 1 ? node.rows.slice(1) : node.rows).map((cells, rowIndex) => cells.map((cell, columnIndex) => {
      if (columnIndex !== 2) return cell;
      const rowInfo = display[rowIndex];
      let gapIndex = 0;
      return mapObjects(cell, (object) => {
        if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
        const numeratorGap = gapIndex++ === 0;
        const row = rowIndex * 2 + 1;
        return { ...object, mistakes: object.mistakes.map((raw) => {
          if (!isObj(raw)) return raw;
          const adding = numeratorGap
            ? raw.value === rowInfo.source.numerator + rowInfo.factor
            : raw.value === rowInfo.source.denominator + rowInfo.factor;
          const swapped = raw.value === (numeratorGap ? rowInfo.expectedDenominator : rowInfo.expectedNumerator);
          const field = numeratorGap ? "Zähler" : "Nenner";
          const feedback: Obj = swapped && adding
            ? { message: `Beim Erweitern wird der ${field} multipliziert, nicht addiert.`, why: "Das Addieren verändert den Bruchwert; die Einteilung muss feiner werden, ohne den Anteil zu ändern.", tag: `${field} nicht addieren`, rule: "Der Zähler steht oben, der Nenner unten; beim Erweitern werden beide mit demselben Faktor multipliziert.", next: `Multipliziere den ${field} mit dem angegebenen Faktor.`, short: `${field} mit dem Faktor multiplizieren.` }
            : swapped
              ? { message: "Zähler und Nenner sind vertauscht.", why: "Der Zähler steht oben und der Nenner unten; beide werden mit demselben Faktor erweitert.", tag: "Zähler und Nenner ordnen", rule: "Der Zähler steht oben, der Nenner unten.", next: `Multipliziere den ${field} mit dem angegebenen Faktor und trage ihn an der richtigen Stelle ein.`, short: "Achte auf Zähler und Nenner." }
            : adding
              ? { message: `Beim Erweitern wird der ${field} multipliziert, nicht addiert.`, why: "Das Addieren verändert den Bruchwert; die Einteilung muss feiner werden, ohne den Anteil zu ändern.", tag: `${field} nicht addieren`, rule: "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", next: `Multipliziere den ${field} mit dem angegebenen Faktor.`, short: `${field} mit dem Faktor multiplizieren.` }
              : { message: `Der ${field} wird mit dem angegebenen Erweiterungsfaktor multipliziert.`, why: "Jedes gefärbte Teil wird in gleich große kleinere Teilstücke zerlegt.", tag: `${field} erweitern`, rule: "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", next: `Multipliziere den ${field} mit dem angegebenen Faktor.`, short: `${field} mit dem Faktor multiplizieren.` };
          return { ...raw, ...feedback, nextShow: undefined, row };
        }) };
      }) as typeof cell;
    })) };
  });
  const updatedTableStep: typeof tableStep = {
    ...tableStep,
    content: tableContent,
    hint: "Lies den angegebenen Faktor für jede Zeile ab. Multipliziere Zähler und Nenner jeweils mit diesem Faktor.",
    explanation: display.map(({ source, target, factor }) => `$\\displaystyle \\frac{${source.numerator}}{${source.denominator}} = \\frac{${source.numerator} \\cdot ${factor}}{${source.denominator} \\cdot ${factor}} = \\frac{${target.numerator}}{${target.denominator}}$`).join("; "),
    worked,
  };
  if (level !== 1) return { ...task, steps: [updatedTableStep] };
  const first = task.steps[0];
  const { source, target, factor } = rows[0];
  let gapIndex = 0;
  const firstContent = first.content.map((node) => mapObjects(node, (object) => {
    if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
    const numeratorGap = gapIndex++ === 0;
    const field = numeratorGap ? "Zähler" : "Nenner";
    const row = 1;
    return { ...object, mistakes: object.mistakes.map((raw) => {
      if (!isObj(raw)) return raw;
      const adding = raw.value === (numeratorGap ? source.numerator : source.denominator) + factor;
      const swapped = raw.value === (numeratorGap ? target.denominator : target.numerator);
      const feedback: Obj = swapped && adding
        ? { message: `Beim Erweitern wird der ${field} multipliziert, nicht addiert.`, why: "Addieren würde den Anteil verändern.", tag: `${field} nicht addieren`, rule: "Zähler und Nenner werden mit demselben Faktor multipliziert.", next: `Multipliziere den ${field} mit der vorgegebenen Zahl.`, short: `${field} mit dem Faktor multiplizieren.` }
        : swapped
          ? { message: "Zähler und Nenner sind vertauscht.", why: "Der Zähler steht oben und der Nenner unten; beide werden mit demselben Faktor erweitert.", tag: "Zähler und Nenner ordnen", rule: "Der Zähler steht oben, der Nenner unten.", next: `Multipliziere den ${field} mit der vorgegebenen Zahl und trage ihn an der richtigen Stelle ein.`, short: "Achte auf Zähler und Nenner." }
        : adding
          ? { message: `Beim Erweitern wird der ${field} multipliziert, nicht addiert.`, why: "Addieren würde den Anteil verändern.", tag: `${field} nicht addieren`, rule: "Zähler und Nenner werden mit demselben Faktor multipliziert.", next: `Multipliziere den ${field} mit der vorgegebenen Zahl.`, short: `${field} mit dem Faktor multiplizieren.` }
          : { message: `Der ${field} wird mit der vorgegebenen Zahl multipliziert.`, why: "Das alte Teil wird in gleich große kleinere Teile zerlegt.", tag: `${field} erweitern`, rule: "Zähler und Nenner werden mit demselben Faktor multipliziert.", next: `Multipliziere den ${field} mit der vorgegebenen Zahl.`, short: `${field} mit dem Faktor multiplizieren.` };
      return { ...raw, ...feedback, nextShow: undefined, row };
    }) };
  }) as Content);
  const firstWorked: WorkedLine[] = [
    { title: "Einteilung verfeinern", text: "Jedes Teil der alten Einteilung wird in gleich große kleinere Teile zerlegt." },
    { title: `Zähler und Nenner mit ${factor} multiplizieren`, text: `Multipliziere Zähler ${source.numerator} und Nenner ${source.denominator} mit derselben Zahl ${factor}. Beide werden gleich vervielfacht, also bleibt der Anteil gleich.`, calc: [`$\\displaystyle \\frac{${source.numerator}}{${source.denominator}} = \\frac{${source.numerator} \\cdot ${factor}}{${source.denominator} \\cdot ${factor}} = \\frac{${target.numerator}}{${target.denominator}}$`] },
  ];
  const firstStep: typeof first = {
    ...first,
    content: firstContent,
    hint: "Multipliziere den Zähler und den Nenner mit der vorgegebenen Zahl. Beide werden mit demselben Faktor erweitert.",
    explanation: `$\\displaystyle \\frac{${source.numerator}}{${source.denominator}} = \\frac{${source.numerator} \\cdot ${factor}}{${source.denominator} \\cdot ${factor}} = \\frac{${target.numerator}}{${target.denominator}}$`,
    worked: firstWorked,
  };
  return { ...task, steps: [firstStep, updatedTableStep] };
}

function improveKuerzenMitZahl(task: DraftTask, level: number): DraftTask {
  const tableStepIndex = level === 3 ? 1 : 0;
  const tableStep = task.steps[tableStepIndex];
  const table = tableStep?.content.find((node) => node.t === "table");
  if (!tableStep || table?.t !== "table" || table.rows.length === 0) return task;

  const commonSourceValue = level === 3 ? firstFraction(task.steps[0]?.content) : undefined;
  const commonSource = commonSourceValue ? { numerator: commonSourceValue[0], denominator: commonSourceValue[1] } : undefined;
  const rows = table.rows.map((cells) => {
    const source = level === 3 ? commonSource : readFraction(cells[0]);
    const factor = Number(allStrings(cells[level === 3 ? 0 : 1]).join("").trim());
    const target = readFraction(cells[level === 3 ? 1 : 2]);
    if (!source || !Number.isInteger(factor) || factor <= 1 || !target) return undefined;
    if (source.numerator % factor !== 0 || source.denominator % factor !== 0
      || target.numerator !== source.numerator / factor || target.denominator !== source.denominator / factor) return undefined;
    return { source, target, factor };
  });
  if (rows.some((row) => !row)) return task;
  const data = rows as NonNullable<(typeof rows)[number]>[];
  const rowWorked = (entry: (typeof data)[number], rowIndex: number): WorkedLine[] => {
    const { source, target, factor } = entry;
    return [
      { title: `Zeile ${rowIndex + 1}: Gemeinsamen Faktor prüfen`, text: `In dieser Zeile werden Zähler und Nenner durch ${factor} geteilt. Dieselbe Zahl muss beide ohne Rest teilen.` },
      { title: `Zeile ${rowIndex + 1}: Zähler und Nenner durch ${factor} teilen`, text: `Teile Zähler ${source.numerator} und Nenner ${source.denominator} durch denselben Faktor; der Anteil bleibt gleich.`, calc: [fracChain(source.numerator, source.denominator, ":", factor, target.numerator, target.denominator)] },
    ];
  };
  const worked = data.flatMap(rowWorked);
  const explanations = data.map(({ source, target, factor }, index) =>
    `Zeile ${index + 1}: $\\displaystyle \\frac{${source.numerator}}{${source.denominator}} = \\frac{${source.numerator} : ${factor}}{${source.denominator} : ${factor}} = \\frac{${target.numerator}}{${target.denominator}}$`,
  ).join("; ");
  const patchTable = (step: NonNullable<typeof tableStep>): NonNullable<typeof tableStep> => {
    const content = step.content.map((node) => {
      if (node.t !== "table") return node;
      return { ...node, rows: node.rows.map((cells, rowIndex) => cells.map((cell, columnIndex) => {
        const resultColumn = level === 3 ? 1 : 2;
        if (columnIndex !== resultColumn) return cell;
        const rowInfo = data[rowIndex];
        let gapIndex = 0;
        return mapObjects(cell, (object) => {
          if (object.gap !== "number" || !Array.isArray(object.mistakes)) return object;
          const numeratorGap = gapIndex++ === 0;
          const sourceValue = numeratorGap ? rowInfo.source.numerator : rowInfo.source.denominator;
          const field = numeratorGap ? "Zähler" : "Nenner";
          const feedbackRow = rowIndex * 2 + 1;
          return { ...object, mistakes: object.mistakes.map((raw) => {
            if (!isObj(raw)) return raw;
            const swapped = raw.value === (numeratorGap ? rowInfo.target.denominator : rowInfo.target.numerator);
            const unchanged = raw.value === sourceValue;
            const subtracted = raw.value === sourceValue - rowInfo.factor;
            const causes = [swapped, unchanged, subtracted].filter(Boolean).length;
            let feedback: Obj;
            if (causes > 1 && unchanged) {
              feedback = { message: `Der ${field} wurde noch nicht gekürzt.`, why: `Teile den ursprünglichen ${field} durch den gemeinsamen Faktor.`, tag: `${field} teilen`, rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", next: `Teile den ${field} durch den angegebenen Faktor.`, short: `${field} durch den Faktor teilen.` };
            } else if (causes > 1 && subtracted) {
              feedback = { message: `Der ${field} wurde subtrahiert statt geteilt.`, why: "Beim Kürzen werden gleich viele Teilstücke zusammengefasst; dafür teilst du beide Zahlen durch denselben Faktor.", tag: "Teilen statt subtrahieren", rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", next: `Teile den ${field} durch den angegebenen Faktor.`, short: `${field} durch den Faktor teilen.` };
            } else if (causes > 1) {
              const possibleCauses = [
                swapped ? "Zähler und Nenner vertauscht" : undefined,
                unchanged ? `den ${field} nicht gekürzt` : undefined,
                subtracted ? `den ${field} subtrahiert statt geteilt` : undefined,
              ].filter((cause): cause is string => cause !== undefined);
              feedback = { message: "Dieser Wert kann durch mehr als einen Fehler entstehen.", why: `Hier kommen mehrere Wege infrage: ${possibleCauses.join(" oder ")}.`, tag: "Rechenschritt prüfen", rule: "Beim Kürzen bleiben Zähler und Nenner an ihrer Stelle und werden durch dieselbe Zahl geteilt.", next: `Prüfe, ob der ${field} durch den gemeinsamen Faktor geteilt wurde und an der richtigen Stelle steht.`, short: "Prüfe Reihenfolge und Rechenart." };
            } else if (swapped) {
              feedback = { message: "Du hast Zähler und Nenner vertauscht.", why: "Der Zähler steht oben und der Nenner unten.", tag: "Zähler und Nenner ordnen", rule: "Beim Kürzen bleibt der Zähler oben und der Nenner unten.", next: `Teile den ${field} durch den angegebenen Faktor und achte auf seine Position.`, short: "Achte auf Zähler und Nenner." };
            } else if (unchanged) {
              feedback = { message: `Der ${field} wurde noch nicht gekürzt.`, why: `Teile den ursprünglichen ${field} durch den gemeinsamen Faktor.`, tag: `${field} teilen`, rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", next: `Teile den ${field} durch den angegebenen Faktor.`, short: `${field} durch den Faktor teilen.` };
            } else if (subtracted) {
              feedback = { message: `Der ${field} wurde subtrahiert statt geteilt.`, why: "Beim Kürzen werden gleich viele Teilstücke zusammengefasst; dafür teilst du beide Zahlen durch denselben Faktor.", tag: "Teilen statt subtrahieren", rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", next: `Teile den ${field} durch den angegebenen Faktor.`, short: `${field} durch den Faktor teilen.` };
            } else {
              feedback = { message: `Prüfe das Teilen des ${field}s mit dem angegebenen Faktor.`, why: `Der ${field} muss ohne Rest durch den gemeinsamen Kürzungsfaktor teilbar sein.`, tag: `${field} kürzen`, rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", next: `Prüfe die Division des ${field}s durch den vorgegebenen Faktor.`, short: `Teile den ${field} durch den Faktor.` };
            }
            return { ...raw, ...feedback, nextShow: undefined, row: feedbackRow };
          }) };
        }) as typeof cell;
      })) };
    });
    return { ...step, content };
  };

  if (level !== 3) {
    const updated: NonNullable<typeof tableStep> = {
      ...tableStep,
      content: patchTable(tableStep).content,
      hint: "Lies den Kürzungsfaktor in jeder Zeile ab. Teile Zähler und Nenner des Bruchs jeweils durch diesen Faktor.",
      explanation: explanations,
      worked,
    };
    return { ...task, steps: [updated] };
  }

  const selectionStep = task.steps[0];
  if (!selectionStep || !commonSource) return task;
  const sourceN = commonSource.numerator, sourceD = commonSource.denominator;
  const choiceContent = selectionStep.content.map((node) => mapObjects(node, (object) => {
    if (object.t !== "choice" || !Array.isArray(object.options) || !Array.isArray(object.answer) || !Array.isArray(object.mistakes)) return object;
    const options = object.options as string[];
    const answers = object.answer as number[];
    return { ...object, mistakes: object.mistakes.map((raw) => {
      if (!isObj(raw) || typeof raw.option !== "number") return raw;
      const optionIndex = raw.option;
      const candidate = Number(options[optionIndex]);
      const valid = Number.isInteger(candidate) && candidate > 1 && sourceN % candidate === 0 && sourceD % candidate === 0;
      let feedback: Obj;
      if (valid && answers.includes(optionIndex)) {
        feedback = { message: "Prüfe, ob diese Zahl größer als 1 ist und Zähler sowie Nenner ohne Rest teilt.", why: "Ein geeigneter Kürzungsfaktor muss Zähler und Nenner ohne Rest teilen.", tag: "Kürzungsfaktor prüfen", rule: "Ein Kürzungsfaktor muss größer als 1 sein und Zähler sowie Nenner ohne Rest teilen.", next: "Prüfe die Teilbarkeit dieser Auswahl bei Zähler und Nenner getrennt.", short: "Prüfe beide Zahlen auf Teilbarkeit." };
      } else if (valid) {
        feedback = { message: `${candidate} teilt Zähler und Nenner nicht beide ohne Rest.`, why: "Ein Kürzungsfaktor muss bei beiden Zahlen ohne Rest aufgehen.", tag: "Gemeinsamen Teiler prüfen", rule: "Ein Kürzungsfaktor muss Zähler und Nenner teilen.", next: "Prüfe die Teilbarkeit bei Zähler und Nenner getrennt.", short: "Prüfe beide Zahlen auf Teilbarkeit." };
      } else if (sourceN % candidate !== 0) {
        feedback = { message: `${candidate} teilt den Zähler ${sourceN} nicht ohne Rest.`, why: "Zum Kürzen muss dieselbe Zahl Zähler und Nenner ohne Rest teilen.", tag: "Zähler auf Teilbarkeit prüfen", rule: "Ein Kürzungsfaktor muss Zähler und Nenner teilen.", next: `Prüfe, ob ${candidate} den Zähler ohne Rest teilt.`, short: "Prüfe die Teilbarkeit des Zählers." };
      } else {
        feedback = { message: `${candidate} teilt den Nenner ${sourceD} nicht ohne Rest.`, why: "Zum Kürzen muss dieselbe Zahl Zähler und Nenner ohne Rest teilen.", tag: "Nenner auf Teilbarkeit prüfen", rule: "Ein Kürzungsfaktor muss Zähler und Nenner teilen.", next: `Prüfe, ob ${candidate} den Nenner ohne Rest teilt.`, short: "Prüfe die Teilbarkeit des Nenners." };
      }
      return { ...raw, ...feedback, nextShow: undefined, row: optionIndex };
    }) };
  }) as Content);
  const selectionWorked = (() => {
    const choice = selectionStep.content.find((node) => node.t === "choice");
    if (choice?.t !== "choice") return [];
    return choice.options.map((option, optionIndex) => {
      const candidate = Number(option);
      const dividesNumerator = sourceN % candidate === 0;
      const dividesDenominator = sourceD % candidate === 0;
      return { title: `Auswahl ${optionIndex + 1}: ${candidate} prüfen`, text: dividesNumerator && dividesDenominator
        ? `${candidate} teilt Zähler und Nenner ohne Rest; die Zahl ist ein Kürzungsfaktor.`
        : !dividesNumerator ? `${candidate} teilt den Zähler ${sourceN} nicht ohne Rest.` : `${candidate} teilt den Nenner ${sourceD} nicht ohne Rest.`,
      };
    });
  })();
  const selection: typeof selectionStep = {
    ...selectionStep,
    content: choiceContent,
    hint: "Ein Kürzungsfaktor muss größer als 1 sein und sowohl den Zähler als auch den Nenner ohne Rest teilen. Prüfe jede angebotene Zahl an beiden.",
    explanation: `${sourceN}/${sourceD}: Prüfe bei jeder angebotenen Zahl, ob sie Zähler und Nenner ohne Rest teilt.`,
    worked: selectionWorked,
  };
  const updatedTable = patchTable(tableStep);
  const reduction: NonNullable<typeof updatedTable> = {
    ...updatedTable,
    hint: "Teile Zähler und Nenner in jeder Zeile durch die angegebene Kürzungszahl.",
    explanation: explanations,
    worked,
  };
  return { ...task, steps: [selection, reduction] };
}

function improveKuerzenVollstaendig(task: DraftTask, level: number): DraftTask {
  const source = firstFraction(task.steps[0]?.content);
  if (!source) return task;
  const [sourceN, sourceD] = source;
  let a = sourceN, b = sourceD;
  while (b !== 0) [a, b] = [b, a % b];
  const factor = Math.abs(a);
  if (factor <= 1) return task;
  const reducedN = sourceN / factor;
  const reducedD = sourceD / factor;
  const worked: WorkedLine[] = [
    { title: "Gemeinsamen Teiler bestimmen", text: "Der Kürzungsfaktor muss Zähler und Nenner ohne Rest teilen.", calc: [`Teile ${sourceN} durch ${factor}; es bleibt kein Rest.`, `Teile ${sourceD} durch denselben Faktor; es bleibt kein Rest.`] },
    { title: `Zähler und Nenner durch ${factor} teilen`, text: `Teile Zähler ${sourceN} und Nenner ${sourceD} durch denselben gemeinsamen Teiler ${factor}.`, calc: [fracChain(sourceN, sourceD, ":", factor, reducedN, reducedD)] },
    { title: "Vollständigkeit prüfen", text: "Der gekürzte Bruch ist vollständig gekürzt, wenn Zähler und Nenner keinen gemeinsamen Teiler größer als 1 haben.", calc: [`ggT(${reducedN}, ${reducedD}) = 1`] },
  ];
  const commonFeedback = (value: number, kind: "numerator" | "denominator" | "factor"): Obj => {
    if (kind === "factor") {
      if (value === 1) return { message: "Eins teilt Zähler und Nenner, aber Teilen durch eins ändert den Bruch nicht.", why: "Fürs Kürzen brauchst du einen gemeinsamen Teiler größer als eins.", tag: "Größeren Teiler suchen", rule: "Ein Kürzungsfaktor muss größer als eins sein und Zähler sowie Nenner teilen.", next: "Suche eine Zahl größer als eins, die beide Zahlen ohne Rest teilt.", short: "Suche einen gemeinsamen Teiler größer als eins." };
      if (Number.isInteger(value) && value > 1 && sourceN % value === 0 && sourceD % value === 0) {
        return { message: "Mit diesem gemeinsamen Teiler ist der Bruch noch nicht vollständig gekürzt.", why: "Nach diesem Schritt haben Zähler und Nenner noch einen gemeinsamen Teiler größer als eins.", tag: "Weiter kürzen", rule: "Vollständig gekürzt ist ein Bruch, wenn Zähler und Nenner keinen gemeinsamen Teiler größer als eins haben.", next: "Prüfe, ob Zähler und Nenner nach dem Kürzen noch einen gemeinsamen Teiler haben.", short: "Prüfe auf einen weiteren gemeinsamen Teiler." };
      }
      if (!Number.isInteger(value) || value <= 1 || sourceN % value !== 0) {
        return { message: "Diese Zahl teilt den Zähler nicht ohne Rest.", why: "Ein gemeinsamer Teiler muss sowohl den Zähler als auch den Nenner ohne Rest teilen.", tag: "Zähler auf Teilbarkeit prüfen", rule: "Zum Kürzen teilst du Zähler und Nenner durch denselben gemeinsamen Teiler.", next: "Prüfe die Teilbarkeit dieser Zahl beim Zähler.", short: "Prüfe die Teilbarkeit des Zählers." };
      }
      return { message: "Diese Zahl teilt den Nenner nicht ohne Rest.", why: "Ein gemeinsamer Teiler muss sowohl den Zähler als auch den Nenner ohne Rest teilen.", tag: "Nenner auf Teilbarkeit prüfen", rule: "Zum Kürzen teilst du Zähler und Nenner durch denselben gemeinsamen Teiler.", next: "Prüfe die Teilbarkeit dieser Zahl beim Nenner.", short: "Prüfe die Teilbarkeit des Nenners." };
    }
    const expected = kind === "numerator" ? reducedN : reducedD;
    const original = kind === "numerator" ? sourceN : sourceD;
    const opposite = kind === "numerator" ? reducedD : reducedN;
    const field = kind === "numerator" ? "Zähler" : "Nenner";
    const genitiveField = kind === "numerator" ? "Zählers" : "Nenners";
    if (value === opposite) return { message: "Zähler und Nenner sind vertauscht.", why: "Der Zähler steht oben und der Nenner unten.", tag: "Bruchzahlen ordnen", rule: "Beim Kürzen bleibt der Zähler oben und der Nenner unten.", next: `Prüfe, ob der ${field} an der richtigen Stelle steht.`, short: "Achte auf Zähler und Nenner." };
    if (value === original) return { message: `Der ${field} ist noch nicht gekürzt.`, why: `Teile den ursprünglichen ${field} durch den gemeinsamen Teiler.`, tag: `${field} teilen`, rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", next: `Teile den ${field} durch den gemeinsamen Teiler.`, short: `${field} durch den gemeinsamen Teiler teilen.` };
    const ratio = Number.isInteger(value) && expected !== 0 && value % expected === 0 ? value / expected : 0;
    if (ratio > 1 && factor % ratio === 0) return { message: "Der Bruch kann noch weiter gekürzt werden.", why: `Nach diesem Kürzungsschritt lassen sich Zähler und Nenner noch durch eine gemeinsame Zahl teilen.`, tag: "Weiter kürzen", rule: "Beim Kürzen teilst du Zähler und Nenner durch denselben gemeinsamen Teiler.", next: "Prüfe, ob beide Zahlen noch einen gemeinsamen Teiler größer als eins haben.", short: "Prüfe, ob weiteres Kürzen möglich ist." };
    return { message: `Prüfe die Division des ${genitiveField} durch den gemeinsamen Teiler.`, why: `Der ${field} muss ohne Rest durch denselben Teiler wie die andere Zahl geteilt werden.`, tag: `${field} kürzen`, rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", next: `Prüfe das Teilen des ${genitiveField} durch den gemeinsamen Teiler.`, short: `${field} durch den gemeinsamen Teiler teilen.` };
  };
  const updateStep = (step: DraftTask["steps"][number], stepIndex: number): DraftTask["steps"][number] => {
    let gapIndex = 0;
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (object.gap !== "number") return object;
      const localIndex = gapIndex++;
      const kind: "numerator" | "denominator" | "factor" = level === 1 && stepIndex === 0
        ? "factor"
        : level === 1
          ? localIndex === 0 ? "numerator" : "denominator"
          : localIndex === 0 ? "numerator" : localIndex === 1 ? "denominator" : "factor";
      const answer = kind === "numerator" ? reducedN : kind === "denominator" ? reducedD : factor;
      const originalMistakes = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
      const byValue = new Map<number, Obj>();
      for (const mistake of originalMistakes) {
        if (typeof mistake.value === "number" && mistake.value !== answer) byValue.set(mistake.value, mistake);
      }
      const candidates = kind === "factor"
        ? level === 1 ? [1, 2, 3, 5, 7, sourceN] : [1, sourceN, sourceD, factor - 1, factor + 1, ...Array.from({ length: factor - 2 }, (_, index) => index + 2).filter((value) => factor % value === 0)]
        : [];
      for (const value of candidates) {
        if (Number.isInteger(value) && value >= 0 && value !== answer && !byValue.has(value)) byValue.set(value, { value });
      }
      const row = kind === "factor" ? 0 : 1;
      const mistakes = [...byValue.values()].map((mistake) => {
        const feedback = commonFeedback(Number(mistake.value), kind);
        const feedbackRow = kind === "factor" && level === 1 && stepIndex === 0
          ? feedback.tag === "Nenner auf Teilbarkeit prüfen" ? 1 : 0
          : row;
        return { ...mistake, ...feedback, nextShow: undefined, row: feedbackRow };
      });
      return { ...object, mistakes };
    }) as Content);
    const hint = level === 1 && stepIndex === 0
      ? "Suche eine Zahl größer als eins, die sowohl den Zähler als auch den Nenner ohne Rest teilt."
      : level === 3
        ? "Bestimme den größten gemeinsamen Teiler. Teile Zähler und Nenner durch dieselbe Zahl und prüfe danach, ob der Ergebnisbruch weiter gekürzt werden kann."
        : "Teile Zähler und Nenner durch denselben gemeinsamen Teiler. Prüfe danach, dass kein gemeinsamer Teiler größer als eins übrig ist.";
    const explanation = level === 1 && stepIndex === 0
      ? `${fracChain(sourceN, sourceD, ":", factor, reducedN, reducedD)}; ${factor} teilt beide Zahlen ohne Rest.`
      : `${fracChain(sourceN, sourceD, ":", factor, reducedN, reducedD)}; ggT(${reducedN}, ${reducedD}) = 1, daher ist ${reducedN}/${reducedD} vollständig gekürzt.`;
    return { ...step, content, hint, explanation, worked: level === 1 && stepIndex === 0
      ? [
          { title: "Zähler auf Teilbarkeit prüfen", text: "Der mögliche Kürzungsteiler muss den Zähler ohne Rest teilen.", calc: [`Teile ${sourceN} durch ${factor}; es bleibt kein Rest.`] },
          { title: "Nenner auf Teilbarkeit prüfen", text: "Derselbe Kürzungsteiler muss auch den Nenner ohne Rest teilen.", calc: [`Teile ${sourceD} durch denselben Faktor; es bleibt kein Rest.`] },
        ]
      : worked };
  };
  const steps = task.steps.map(updateStep);
  return { ...task, steps };
}

function improveErweiternKuerzenZielnenner(task: DraftTask, level: number): DraftTask {
  const sourceStep = task.steps[0];
  if (!sourceStep) return task;
  const rows = sourceStep.content.map((node) => {
    if (!isObj(node) || node.t !== "text") return undefined;
    const fractions = collectFractions(node);
    const gaps = collectNumberGaps(node);
    if (fractions.length < 2 || gaps.length < 2) return undefined;
    const [source, target] = fractions;
    const factor = level < 3
      ? target.denominator / source.denominator
      : source.denominator / target.denominator;
    if (!Number.isInteger(factor) || factor <= 1) return undefined;
    return { source, target, factor, gaps };
  }).filter((row): row is NonNullable<typeof row> => !!row);
  if (rows.length !== 2) return task;

  const worked: WorkedLine[] = [];
  const explanations: string[] = [];
  rows.forEach(({ source, target, factor }, rowIndex) => {
    const action = level < 3 ? "multipliziere" : "teile";
    const factorText = level < 3
      ? `${source.denominator} · ${factor} = ${target.denominator}`
      : `${source.denominator} : ${factor} = ${target.denominator}`;
    worked.push(
      {
        title: `Zeile ${rowIndex + 1}: Faktor bestimmen`,
        text: `Der Nenner ${source.denominator} soll zu ${target.denominator} werden. Dafür ${action} ich ihn ${level < 3 ? "mit dem" : "durch den"} Faktor ${factor}.`,
        calc: [factorText],
      },
      {
        title: `Zeile ${rowIndex + 1}: Zähler und Nenner ${level < 3 ? "mit" : "durch"} ${factor} ${level < 3 ? "multiplizieren" : "teilen"}`,
        text: `Damit der Bruchwert gleich bleibt, ${action} ich Zähler und Nenner ${level < 3 ? "mit demselben" : "durch denselben"} Faktor ${factor}.`,
        calc: [fracChain(source.numerator, source.denominator, level < 3 ? "·" : ":", factor, target.numerator, target.denominator)],
      },
    );
    explanations.push(`Zeile ${rowIndex + 1}: Faktor ${factorText}, also ${fracChain(source.numerator, source.denominator, level < 3 ? "·" : ":", factor, target.numerator, target.denominator)}.`);
  });

  let rowIndex = 0;
  const content = sourceStep.content.map((node) => {
    if (!isObj(node) || node.t !== "text") return node;
    const info = rows[rowIndex];
    if (!info) return node;
    const currentRow = rowIndex++;
    let gapIndex = 0;
    return mapObjects(node, (object) => {
      if (object.gap !== "number") return object;
      const localGap = gapIndex++;
      const kind: "numerator" | "factor" = localGap === 0 ? "numerator" : "factor";
      const expected = kind === "numerator" ? info.target.numerator : info.factor;
      const originalMistakes = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
      const byValue = new Map<number, Obj>();
      for (const mistake of originalMistakes) {
        if (typeof mistake.value === "number" && mistake.value !== expected) byValue.set(mistake.value, mistake);
      }
      const subtractionValue = level < 3
        ? info.target.denominator - info.source.denominator
        : info.source.denominator - info.target.denominator;
      const additiveValue = level < 3
        ? info.source.numerator + info.target.denominator - info.source.denominator
        : info.source.numerator - (info.source.denominator - info.target.denominator);
      if (kind === "factor" && Number.isInteger(subtractionValue) && subtractionValue >= 0 && subtractionValue !== expected) {
        byValue.set(subtractionValue, byValue.get(subtractionValue) ?? { value: subtractionValue });
      }
      if (kind === "numerator" && Number.isInteger(additiveValue) && additiveValue >= 0 && additiveValue !== expected) {
        byValue.set(additiveValue, byValue.get(additiveValue) ?? { value: additiveValue });
      }
      const mistakes = [...byValue.values()].map((mistake) => {
        const value = Number(mistake.value);
        const subtraction = kind === "factor" && value === subtractionValue;
        const copied = kind === "numerator" && value === info.source.numerator;
        const added = kind === "numerator" && (value === additiveValue || /addieren/u.test(String(mistake.message ?? "")));
        const wrongFactor = kind === "factor" && !subtraction;
        const field = kind === "factor" ? "Faktor" : "Zähler";
        const message = subtraction
          ? "Du hast die Nennerdifferenz gebildet. Gesucht ist, durch welchen Faktor sich der Nenner ändert."
          : copied
            ? "Du hast den Zähler unverändert gelassen. Beim Erweitern oder Kürzen muss derselbe Schritt oben und unten erfolgen."
            : added
              ? level < 3 ? "Beim Erweitern wird multipliziert, nicht addiert." : "Beim Kürzen wird geteilt, nicht subtrahiert."
              : wrongFactor
                ? level < 3
                  ? "Prüfe den Erweiterungsfaktor als Zielnenner geteilt durch Ausgangsnenner."
                  : "Prüfe den Kürzungsfaktor als Ausgangsnenner geteilt durch Zielnenner."
                : `Prüfe den ${field} und wende dieselbe Rechenart wie beim Nenner an.`;
        const why = subtraction
          ? "Eine Differenz zeigt nicht, durch welchen Faktor sich der Nenner ändert."
            : copied
              ? "Der Zähler wurde noch nicht an den Rechenschritt beim Nenner angepasst."
            : added
              ? level < 3
                ? "Eine Addition erhält den Bruchwert nicht; beim Erweitern müssen Zähler und Nenner mit demselben Faktor multipliziert werden."
                : "Eine Subtraktion erhält den Bruchwert nicht; beim Kürzen müssen Zähler und Nenner durch denselben Faktor geteilt werden."
              : wrongFactor
                ? level < 3
                  ? "Der Erweiterungsfaktor gibt an, wie oft der Ausgangsnenner in den Zielnenner passt."
                  : "Der Kürzungsfaktor gibt an, wie oft der Zielnenner in den Ausgangsnenner passt."
                : "Bei gleichwertigen Brüchen müssen Zähler und Nenner mit demselben Faktor verändert werden.";
        const row = currentRow * 2 + (kind === "factor" ? 0 : 1);
        return {
          ...mistake,
          message,
          why,
          tag: subtraction ? "Differenz statt Quotient" : copied ? "Zähler unverändert" : added ? level < 3 ? "Addiert statt multipliziert" : "Subtrahiert statt geteilt" : wrongFactor ? "Faktor prüfen" : `${field} prüfen`,
          rule: level < 3
            ? "Beim Erweitern werden Zähler und Nenner mit demselben Faktor multipliziert."
            : "Beim Kürzen werden Zähler und Nenner durch denselben Faktor geteilt.",
          next: kind === "factor"
            ? level < 3
              ? "Teile den Zielnenner durch den Ausgangsnenner, um den Faktor zu bestimmen."
              : "Teile den Ausgangsnenner durch den Zielnenner, um den Faktor zu bestimmen."
            : "Wende beim Zähler denselben Faktor an wie beim Nenner.",
          short: kind === "factor"
            ? level < 3
              ? "Teile den Zielnenner durch den Ausgangsnenner."
              : "Teile den Ausgangsnenner durch den Zielnenner."
            : "Wende dieselbe Rechenart mit demselben Faktor auf den Zähler an.",
          row,
          nextShow: undefined,
        };
      });
      return { ...object, mistakes };
    }) as Content;
  });
  return {
    ...task,
    steps: task.steps.map((step, index) => index !== 0 ? step : {
      ...step,
      content,
      hint: level < 3
        ? "Bestimme den Faktor aus dem Nenner. Multipliziere dann Zähler und Nenner mit demselben Faktor."
        : "Bestimme den Teiler aus dem Nenner. Teile dann Zähler und Nenner durch denselben Faktor.",
      explanation: explanations.join("\n"),
      worked,
    }),
  };
}

function improveErweiternKuerzenLuecken(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  if (!step) return task;
  const fractions = collectFractions(step.content);
  const gaps = collectNumberGaps(step.content);
  if (fractions.length < 4 || gaps.length !== 3) return task;

  type GapPlan = {
    sourceN: number;
    sourceD: number;
    targetN: number;
    targetD: number;
    expected: number;
    field: "Zähler" | "Nenner";
    operation: "expand" | "reduce";
    row: number;
  };
  let plans: GapPlan[];
  if (level === 1) {
    const source = fractions[0];
    plans = fractions.slice(1, 4).map((target, row) => ({
      sourceN: source.numerator, sourceD: source.denominator,
      targetN: target.numerator, targetD: target.denominator,
      expected: target.numerator, field: "Zähler", operation: "expand", row,
    }));
  } else if (level === 2) {
    const source = fractions[0];
    plans = fractions.slice(1, 4).map((target, row) => ({
      sourceN: source.numerator, sourceD: source.denominator,
      targetN: target.numerator, targetD: target.denominator,
      expected: target.denominator, field: "Nenner", operation: "expand", row,
    }));
  } else {
    const original = fractions[0], reduced = fractions[1], denominatorTarget = fractions[2], numeratorTarget = fractions[3];
    plans = [
      { sourceN: original.numerator, sourceD: original.denominator, targetN: reduced.numerator, targetD: reduced.denominator, expected: reduced.numerator, field: "Zähler", operation: "reduce", row: 0 },
      { sourceN: reduced.numerator, sourceD: reduced.denominator, targetN: denominatorTarget.numerator, targetD: denominatorTarget.denominator, expected: denominatorTarget.denominator, field: "Nenner", operation: "expand", row: 1 },
      { sourceN: reduced.numerator, sourceD: reduced.denominator, targetN: numeratorTarget.numerator, targetD: numeratorTarget.denominator, expected: numeratorTarget.numerator, field: "Zähler", operation: "expand", row: 2 },
    ];
  }
  if (plans.length !== 3 || plans.some((plan) => !Number.isInteger(plan.expected))) return task;

  const worked: WorkedLine[] = [];
  const explanations: string[] = [];
  plans.forEach((plan, index) => {
    if (level === 3 && index === 0) {
      const factor = plan.sourceD / plan.targetD;
      worked.push({
        title: "Zähler und Nenner kürzen",
        text: `Teile den ursprünglichen Zähler und Nenner durch denselben gemeinsamen Teiler ${factor}.`,
        calc: [`${plan.sourceN} : ${factor} = ${plan.targetN}`, `${plan.sourceD} : ${factor} = ${plan.targetD}`, `${plan.sourceN}/${plan.sourceD} = ${plan.targetN}/${plan.targetD}`],
      });
      explanations.push(`Zuerst kürzen: ${fracChain(plan.sourceN, plan.sourceD, ":", factor, plan.targetN, plan.targetD)}.`);
      return;
    }
    const factor = plan.operation === "expand"
      ? plan.targetD / plan.sourceD
      : plan.sourceD / plan.targetD;
    const op = plan.operation === "expand" ? "·" : ":";
    const action = plan.operation === "expand" ? "Erweitern" : "Kürzen";
    worked.push({
      title: `${action}: ${plan.field} und ${plan.field === "Zähler" ? "Nenner" : "Zähler"}`,
      text: `Der Bruchwert bleibt gleich, wenn Zähler und Nenner mit demselben Faktor ${factor} ${plan.operation === "expand" ? "multipliziert" : "geteilt"} werden.`,
      calc: [`${plan.sourceN} ${op} ${factor} = ${plan.targetN}`, `${plan.sourceD} ${op} ${factor} = ${plan.targetD}`, `${plan.sourceN}/${plan.sourceD} = ${plan.targetN}/${plan.targetD}`],
    });
    explanations.push(`${action}: ${plan.sourceN} ${op} ${factor} = ${plan.targetN} und ${plan.sourceD} ${op} ${factor} = ${plan.targetD}; daher ${plan.sourceN}/${plan.sourceD} = ${plan.targetN}/${plan.targetD}.`);
  });

  let gapIndex = 0;
  const content = step.content.map((node) => mapObjects(node, (object) => {
    if (object.gap !== "number") return object;
    const plan = plans[gapIndex++];
    if (!plan) return object;
    const originalMistakes = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
    const mistakes = originalMistakes.filter((mistake) => typeof mistake.value === "number" && mistake.value !== plan.expected).map((mistake) => {
      const value = Number(mistake.value);
      const sourceValue = plan.field === "Zähler" ? plan.sourceN : plan.sourceD;
      const oppositeValue = plan.field === "Zähler" ? plan.targetD : plan.targetN;
      const additive = /addieren/u.test(String(mistake.message ?? ""));
      const copied = value === sourceValue;
      const swapped = value === oppositeValue;
      const partialReduction = level === 3 && plan.row === 0 && plan.field === "Zähler" && value < plan.sourceN && value !== plan.targetN && plan.sourceN % value === 0;
      const possibleCauses = [
        ...(copied ? [`der ${plan.field} blieb unverändert`] : []),
        ...(additive ? [plan.operation === "expand" ? "es wurde addiert statt multipliziert" : "es wurde subtrahiert statt geteilt"] : []),
        ...(swapped ? ["Zähler und Nenner wurden vertauscht"] : []),
        ...(partialReduction ? ["es wurde nur teilweise gekürzt"] : []),
      ];
      // eine Ursache nennen (Reihenfolge: unverändert, Rechenart, vertauscht, teilweise gekürzt)
      const canCombine = possibleCauses.length > 1 && !copied && !additive && !swapped;
      const message = canCombine
        ? `Diese Zahl passt zu mehreren Fehlern: ${possibleCauses.join("; ")}. Prüfe den Bruchschritt in dieser Zeile.`
        : copied
          ? `Du hast den ${plan.field} unverändert gelassen. Wende dieselbe Rechenart wie beim anderen Bruchteil an.`
          : additive
            ? plan.operation === "expand" ? "Beim Erweitern wird multipliziert, nicht addiert." : "Beim Kürzen wird geteilt, nicht subtrahiert."
            : swapped
              ? "Zähler und Nenner sind vertauscht. Achte darauf, welches Feld oben und welches unten steht."
              : partialReduction
                ? "Du hast nur teilweise gekürzt. Teile den ursprünglichen Zähler und Nenner durch den vollständigen gemeinsamen Teiler."
                : plan.operation === "reduce" && plan.row === 0
                  ? "Teile den ursprünglichen Zähler und Nenner durch denselben gemeinsamen Teiler."
                  : `Prüfe, ob der ${plan.field} mit demselben Faktor wie die andere Zahl verändert wurde.`;
      const why = canCombine
        ? `Mehrere typische Fehler können dieselbe Zahl ergeben: ${possibleCauses.join("; ")}. Kontrolliere die Veränderung beider Bruchteile.`
        : copied
          ? `Der ${plan.field} wurde nicht an die Veränderung des anderen Bruchteils angepasst.`
          : additive
            ? plan.operation === "expand"
              ? "Eine Addition erhält den Bruchwert nicht; beim Erweitern werden Zähler und Nenner mit demselben Faktor multipliziert."
              : "Eine Subtraktion erhält den Bruchwert nicht; beim Kürzen werden Zähler und Nenner durch denselben Faktor geteilt."
            : swapped
              ? "Im Bruch steht der Zähler oben und der Nenner unten."
              : partialReduction
                ? "Beim Kürzen müssen Zähler und Nenner mit demselben vollständigen Faktor geteilt werden."
                : plan.operation === "reduce"
                  ? "Beim Kürzen müssen Zähler und Nenner durch dieselbe Zahl geteilt werden."
                  : "Beim Erweitern müssen Zähler und Nenner mit derselben Zahl multipliziert werden.";
      return {
        ...mistake,
        message,
        why,
        tag: canCombine ? "Mehrere Ursachen" : copied ? `${plan.field} unverändert` : additive ? plan.operation === "expand" ? "Addiert statt multipliziert" : "Subtrahiert statt geteilt" : swapped ? "Zähler und Nenner vertauscht" : partialReduction ? "Nur teilweise gekürzt" : plan.operation === "reduce" ? "Gleichmäßig kürzen" : "Gleichmäßig erweitern",
        rule: plan.operation === "reduce"
          ? "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt."
          : "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.",
        next: plan.operation === "reduce"
          ? "Teile Zähler und Nenner durch denselben gemeinsamen Teiler."
          : "Wende beim fehlenden Feld denselben Faktor an wie beim anderen Bruchteil.",
        row: plan.row,
        short: plan.operation === "reduce"
          ? "Vergleiche die Teilung oben und unten; derselbe Teiler muss gelten."
          : "Vergleiche die Veränderung oben und unten; derselbe Faktor muss gelten.",
        nextShow: undefined,
      };
    });
    return { ...object, mistakes };
  }) as Content);

  return {
    ...task,
    steps: task.steps.map((current, index) => index !== 0 ? current : {
      ...current,
      content,
      hint: level < 3
        ? "Suche bei jedem Bruch den Faktor, mit dem eine bekannte Zahl verändert wurde. Wende genau denselben Faktor auf die andere Zahl an."
        : "Kürze zuerst Zähler und Nenner des ersten Bruchs mit demselben Teiler. Erweitere danach jeden Bruch mit demselben Faktor oben und unten.",
      explanation: explanations.join("\n"),
      worked,
    }),
  };
}

function gcdPositive(a: number, b: number): number {
  let x = Math.abs(a), y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

function improveErweiternGleichwertigPruefen(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  if (!step) return task;
  const instruction = step.instruction;
  const reduced = (n: number, d: number): [number, number] => {
    const g = gcdPositive(n, d);
    return [n / g, d / g];
  };
  const parseLabel = (label: string): [number, number] | undefined => {
    const match = label.match(/^(\d+)\/(\d+)$/u);
    return match ? [Number(match[1]), Number(match[2])] : undefined;
  };
  const lines: WorkedLine[] = [];
  const explanations: string[] = [];

  if (level === 2) {
    const rowNodes = step.content.filter((node) => isObj(node) && node.t === "text");
    const rows = rowNodes.map((node) => ({ fractions: collectFractions(node), gap: findGap(node, "select") }));
    if (rows.length !== 4 || rows.some((row) => row.fractions.length !== 2 || !row.gap)) return task;
    rows.forEach(({ fractions }, rowIndex) => {
      const [left, right] = fractions;
      const [leftN, leftD] = reduced(left.numerator, left.denominator);
      const [rightN, rightD] = reduced(right.numerator, right.denominator);
      const equivalent = leftN === rightN && leftD === rightD;
      const text = equivalent
        ? `Beide Brüche lassen sich zu ${leftN}/${leftD} kürzen; sie sind gleichwertig.`
        : `${left.numerator}/${left.denominator} wird zu ${leftN}/${leftD}, ${right.numerator}/${right.denominator} wird zu ${rightN}/${rightD}. Die Ergebnisse sind verschieden, also sind die Brüche nicht gleichwertig.`;
      lines.push({
        title: `Zeile ${rowIndex + 1}: Brüche kürzen und vergleichen`,
        text,
        calc: [
          `${left.numerator} : ${gcdPositive(left.numerator, left.denominator)} = ${leftN}`,
          `${left.denominator} : ${gcdPositive(left.numerator, left.denominator)} = ${leftD}`,
          `${right.numerator} : ${gcdPositive(right.numerator, right.denominator)} = ${rightN}`,
          `${right.denominator} : ${gcdPositive(right.numerator, right.denominator)} = ${rightD}`,
        ],
      });
      explanations.push(`Zeile ${rowIndex + 1}: ${left.numerator}/${left.denominator} = ${leftN}/${leftD}; ${right.numerator}/${right.denominator} = ${rightN}/${rightD}; ${equivalent ? "gleichwertig" : "nicht gleichwertig"}.`);
    });
    let rowIndex = 0;
    const content = step.content.map((node) => {
      if (!isObj(node) || node.t !== "text") return node;
      const currentRow = rowIndex++;
      const [left, right] = rows[currentRow].fractions;
      const [leftN, leftD] = reduced(left.numerator, left.denominator);
      const [rightN, rightD] = reduced(right.numerator, right.denominator);
      const isEquivalent = leftN === rightN && leftD === rightD;
      return mapObjects(node, (object) => {
        if (object.gap !== "select" || !Array.isArray(object.mistakes)) return object;
        const mistakes = object.mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number") return raw;
          return {
            ...raw,
            message: isEquivalent
              ? "Diese Brüche sind gleichwertig. Kürze beide einzeln und vergleiche ihre Ergebnisse."
              : "Diese Brüche sind nicht gleichwertig. Kürze beide einzeln und vergleiche ihre Ergebnisse.",
            why: isEquivalent
              ? `Beide Brüche ergeben gekürzt ${leftN}/${leftD}; deshalb gehört das Gleichheitszeichen hierhin.`
              : `Die gekürzten Brüche ${leftN}/${leftD} und ${rightN}/${rightD} sind verschieden.`,
            tag: isEquivalent ? "Gleichwertig" : "Nicht gleichwertig",
            rule: "Gleichwertige Brüche ergeben beim Kürzen denselben vollständig gekürzten Bruch.",
            next: "Kürze beide Brüche einzeln und vergleiche die gekürzten Ergebnisse.",
            row: currentRow,
            short: "Vergleiche die gekürzten Brüche in dieser Zeile.",
            nextShow: undefined,
          };
        });
        return { ...object, mistakes };
      }) as Content;
    });
    return {
      ...task,
      steps: task.steps.map((current, index) => index !== 0 ? current : {
        ...current,
        content,
        hint: "Kürze die beiden Brüche in jeder Zeile einzeln. Sind die vollständig gekürzten Brüche gleich, sind die Ausgangsbrüche gleichwertig.",
        explanation: explanations.join("\n"),
        worked: lines,
      }),
    };
  }

  const intervalMatch = instruction.match(/Nenner zwischen\s+(\d+)\s+und\s+(\d+)/u);
  if (level === 3 && intervalMatch) {
    const fractions = collectFractions(step.content);
    const [lo, hi] = [Number(intervalMatch[1]), Number(intervalMatch[2])];
    if (fractions.length < 2) return task;
    const source = fractions[0], target = fractions[1];
    const factor = target.denominator / source.denominator;
    if (!Number.isInteger(factor) || factor <= 0) return task;
    lines.push(
      { title: "Nenner im Intervall finden", text: `Der Nenner wird mit ${factor} erweitert: ${source.denominator} · ${factor} = ${target.denominator}. Dieser Nenner liegt strikt zwischen ${lo} und ${hi}.`, calc: [`${source.denominator} · ${factor} = ${target.denominator}`, `${lo} < ${target.denominator} < ${hi}`] },
      { title: `Zähler und Nenner mit ${factor} multiplizieren`, text: `Damit der Bruchwert gleich bleibt, multipliziere ich Zähler und Nenner mit demselben Faktor ${factor}.`, calc: [fracChain(source.numerator, source.denominator, "·", factor, target.numerator, target.denominator)] },
    );
    let gapIndex = 0;
    const content = step.content.map((node) => mapObjects(node, (object) => {
      if (object.gap !== "number") return object;
      const local = gapIndex++;
      const originalMistakes = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
      const mistakes = originalMistakes.map((mistake) => {
        if (typeof mistake.value !== "number") return mistake;
        const copied = local === 0 && mistake.value === source.numerator;
        const swapped = local === 0 ? mistake.value === target.denominator : mistake.value === target.numerator;
        const outside = local === 1 && (mistake.value <= lo || mistake.value >= hi);
        return {
          ...mistake,
          message: copied
            ? "Der Zähler ist unverändert geblieben; erweitere ihn mit demselben Faktor wie den Nenner."
            : swapped
              ? "Zähler und Nenner sind vertauscht. Achte darauf, welches Feld oben und welches unten steht."
              : outside
                ? "Der Nenner muss strikt zwischen den beiden angegebenen Grenzen liegen."
                : local === 0
                  ? "Wende beim Zähler denselben Erweiterungsfaktor wie beim Nenner an."
                  : "Finde zuerst einen Nenner im verlangten Intervall.",
          why: copied
            ? "Beim Erweitern wird der Zähler mit demselben Faktor multipliziert wie der Nenner."
            : swapped
              ? "Der Zähler steht oben und der Nenner unten im Bruch."
              : outside
                ? "Die Randwerte gehören nicht zum offenen Intervall."
                : local === 0
                  ? "Beide Zahlen müssen mit demselben Faktor multipliziert werden."
                  : "Die Aufgabe verlangt einen Nenner zwischen den angegebenen Grenzen.",
          tag: copied ? "Zähler nicht erweitert" : swapped ? "Zähler und Nenner vertauscht" : outside ? "Intervall prüfen" : local === 0 ? "Gleicher Faktor" : "Nenner im Intervall",
          rule: "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.",
          next: local === 0
            ? "Übertrage den Faktor vom Nenner auf den Zähler."
            : "Suche ein Vielfaches des Ausgangsnenner innerhalb des offenen Intervalls.",
          row: local === 0 ? 1 : 0,
          short: local === 0 ? "Wende denselben Faktor auf den Zähler an." : "Prüfe die Grenzen des Intervalls.",
          nextShow: undefined,
        };
      });
      return { ...object, mistakes };
    }) as Content);
    return {
      ...task,
      steps: task.steps.map((current, index) => index !== 0 ? current : {
        ...current,
        content,
        hint: `Finde zuerst ein Vielfaches des Nenners im offenen Intervall von ${lo} bis ${hi}. Wende denselben Faktor anschließend auf den Zähler an.`,
        explanation: `${source.denominator} · ${factor} = ${target.denominator}, mit ${lo} < ${target.denominator} < ${hi}; also ${fracChain(source.numerator, source.denominator, "·", factor, target.numerator, target.denominator)}.`,
        worked: lines,
      }),
    };
  }

  const choice = step.content.find((node) => isObj(node) && node.t === "choice");
  if (isObj(choice) && choice.t === "choice" && Array.isArray(choice.options) && Array.isArray(choice.answer)) {
    const baseMatch = instruction.match(/gleichwertig zu\s+(\d+)\/(\d+)/u);
    const divisorMatch = instruction.match(/durch\s+(\d+), aber nicht durch\s+(\d+)/u);
    const baseN = baseMatch ? Number(baseMatch[1]) : undefined;
    const baseD = baseMatch ? Number(baseMatch[2]) : undefined;
    const t = divisorMatch ? Number(divisorMatch[1]) : undefined;
    const not = divisorMatch ? Number(divisorMatch[2]) : undefined;
    const intervalMatch = instruction.match(/Nenner zwischen\s+(\d+)\s+und\s+(\d+)/u);

    if (level === 1 && baseN !== undefined && baseD !== undefined) {
      const options = choice.options as string[];
      const answers = choice.answer as number[];
      const facts = options.map((label) => {
        const pair = parseLabel(label);
        if (!pair) return undefined;
        const [n, d] = pair;
        const [rn, rd] = reduced(n, d);
        const equivalent = rn === baseN && rd === baseD;
        const sameFactor = Number.isInteger(n / baseN) && n / baseN === d / baseD;
        const factor = n / baseN;
        let cause: "equal" | "add" | "numerator" | "denominator" | "other" = equivalent ? "equal" : "other";
        if (!equivalent && n - baseN === d - baseD) cause = "add";
        else if (!equivalent && Number.isInteger((d / baseD)) && n === baseN * (d / baseD) + 1) cause = "numerator";
        else if (!equivalent && Number.isInteger(n / baseN) && d === baseD * (n / baseN) + 1) cause = "denominator";
        return { n, d, rn, rd, equivalent, sameFactor, factor, cause };
      });
      for (const [index, info] of facts.entries()) {
        if (!info) continue;
        if (info.equivalent && info.sameFactor) {
          lines.push({
            title: `Bruch ${options[index]} prüfen`,
            text: `Zähler und Nenner wurden beide mit ${info.factor} multipliziert. Der Bruch ist gleichwertig zu ${baseN}/${baseD}.`,
            calc: [`${baseN} · ${info.factor} = ${info.n}`, `${baseD} · ${info.factor} = ${info.d}`],
          });
        } else {
          lines.push({
            title: `Bruch ${options[index]} prüfen`,
            text: `Gekürzt ergibt ${options[index]} den Bruch ${info.rn}/${info.rd}; das ist nicht ${baseN}/${baseD}.`,
            calc: [`${info.n} : ${gcdPositive(info.n, info.d)} = ${info.rn}`, `${info.d} : ${gcdPositive(info.n, info.d)} = ${info.rd}`],
          });
        }
        explanations.push(`${options[index]}: ${info.equivalent ? `gleichwertig zu ${baseN}/${baseD}` : `gekürzt ${info.rn}/${info.rd}, also nicht gleichwertig`}`);
      }
      const content = step.content.map((node) => mapObjects(node, (object) => {
        if (object.t !== "choice" || !Array.isArray(object.mistakes)) return object;
        return { ...object, mistakes: object.mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number") return raw;
          const info = facts[raw.option];
          if (!info) return raw;
          const missingCorrect = answers.includes(raw.option);
          const message = missingCorrect
            ? "Prüfe noch einmal alle Antwortmöglichkeiten und wähle alle passenden Brüche aus."
            : info.cause === "add"
              ? "Zu Zähler und Nenner wurde derselbe Betrag addiert. Gleichwertig wird ein Bruch durch denselben Multiplikationsfaktor."
              : info.cause === "numerator"
                ? "Beim Zähler wurde eins addiert, statt ihn mit demselben Faktor wie den Nenner zu multiplizieren."
                : info.cause === "denominator"
                  ? "Beim Nenner wurde eins addiert, statt ihn mit demselben Faktor wie den Zähler zu multiplizieren."
                  : `Gekürzt ist ${options[raw.option]} gleich ${info.rn}/${info.rd}; der Ausgangsbruch ist ${baseN}/${baseD}.`;
          return {
            ...raw,
            message,
            why: missingCorrect
              ? "Die Aufgabenfrage verlangt alle passenden Brüche."
              : info.cause === "add"
                ? "Gleiche Summanden verändern Zähler und Nenner; sie erhalten den Bruchwert nicht wie derselbe Multiplikationsfaktor."
                : info.cause === "numerator"
                  ? "Der Zähler und der Nenner wurden nicht mit derselben Zahl multipliziert."
                  : info.cause === "denominator"
                    ? "Der Nenner und der Zähler wurden nicht mit derselben Zahl multipliziert."
                    : `Die gekürzte Form ${info.rn}/${info.rd} unterscheidet sich von ${baseN}/${baseD}.`,
            tag: missingCorrect ? "Richtige Auswahl fehlt" : info.cause === "add" ? "Addiert statt erweitert" : "Faktor prüfen",
            rule: "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.",
            next: missingCorrect
              ? "Vergleiche jede Antwortmöglichkeit einzeln mit der Aufgabenfrage."
              : "Kürze diesen Bruch und vergleiche ihn mit dem Ausgangsbruch.",
            row: raw.option,
            short: "Prüfe diesen Antwortbruch einzeln.",
            nextShow: undefined,
          };
        }) };
      }) as Content);
      return {
        ...task,
        steps: task.steps.map((current, index) => index !== 0 ? current : {
          ...current,
          content,
          hint: "Zähler und Nenner müssen mit derselben Zahl multipliziert werden. Kürze jeden angebotenen Bruch und vergleiche ihn mit dem Ausgangsbruch.",
          explanation: explanations.join("\n"),
          worked: lines,
        }),
      };
    }

    if (level === 3 && t !== undefined && not !== undefined) {
      const options = choice.options as string[];
      const answers = choice.answer as number[];
      const facts = options.map((label) => {
        const pair = parseLabel(label);
        if (!pair) return undefined;
        const [n, d] = pair;
        const dividesT = n % t === 0 && d % t === 0;
        const dividesNot = n % not === 0 && d % not === 0;
        return { n, d, dividesT, dividesNot, valid: dividesT && !dividesNot };
      });
      for (const [index, info] of facts.entries()) {
        if (!info) continue;
        const quotient = (n: number, divisor: number) => `${n} : ${divisor} = ${Math.floor(n / divisor)}${n % divisor === 0 ? "" : ` Rest ${n % divisor}`}`;
        lines.push({
          title: `Bruch ${options[index]} auf Teilbarkeit prüfen`,
          text: `${info.dividesT ? `Beide Zahlen sind durch ${t} teilbar.` : `Zähler und Nenner sind nicht beide durch ${t} teilbar.`} ${info.dividesNot ? `Beide Zahlen sind auch durch ${not} teilbar.` : `Mindestens eine der beiden Zahlen ist nicht durch ${not} teilbar.`} ${info.valid ? "Der Bruch passt." : "Der Bruch passt nicht."}`,
          calc: [quotient(info.n, t), quotient(info.d, t), quotient(info.n, not), quotient(info.d, not)],
        });
        explanations.push(`${options[index]}: ${info.valid ? `durch ${t}, aber nicht durch ${not} kürzbar` : "erfüllt die Teilbarkeitsforderung nicht"}.`);
      }
      const content = step.content.map((node) => mapObjects(node, (object) => {
        if (object.t !== "choice" || !Array.isArray(object.mistakes)) return object;
        return { ...object, mistakes: object.mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number") return raw;
          const info = facts[raw.option];
          if (!info) return raw;
          const missingCorrect = answers.includes(raw.option);
          return {
            ...raw,
            message: missingCorrect
              ? "Prüfe noch einmal alle Antwortmöglichkeiten und wähle alle passenden Brüche aus."
              : !info.dividesT
                ? `Zähler und Nenner von ${options[raw.option]} sind nicht beide durch ${t} teilbar.`
                : `Der Bruch ${options[raw.option]} lässt sich auch durch ${not} kürzen.`,
            why: missingCorrect
              ? "Die Aufgabenfrage verlangt alle Brüche, die beide Teilbarkeitsbedingungen erfüllen."
              : !info.dividesT
                ? `Für das Kürzen durch ${t} müssen sowohl Zähler als auch Nenner durch ${t} teilbar sein.`
                : `Die Aufgabe verlangt, dass der Bruch nicht auch durch ${not} gekürzt werden kann.`,
            tag: missingCorrect ? "Richtige Auswahl fehlt" : !info.dividesT ? "Nicht beide teilbar" : "Auch weiter kürzbar",
            rule: `Zum Kürzen durch eine Zahl müssen Zähler und Nenner durch diese Zahl teilbar sein.`,
            next: missingCorrect
              ? `Prüfe jede Antwortmöglichkeit auf die Teilbarkeit durch ${t} und ${not}.`
              : !info.dividesT
                ? `Prüfe Zähler und Nenner getrennt auf Teilbarkeit durch ${t}.`
                : `Prüfe, ob Zähler und Nenner auch beide durch ${not} teilbar sind.`,
            row: raw.option,
            short: "Prüfe Zähler und Nenner dieses Bruchs getrennt.",
            nextShow: undefined,
          };
        }) };
      }) as Content);
      return {
        ...task,
        steps: task.steps.map((current, index) => index !== 0 ? current : {
          ...current,
          content,
          hint: `Prüfe bei jedem Bruch: Sind Zähler und Nenner durch ${t} teilbar? Ist mindestens eine der beiden Zahlen nicht durch ${not} teilbar?`,
          explanation: explanations.join("\n"),
          worked: lines,
        }),
      };
    }

    if (level === 3 && intervalMatch) {
      const fractions = collectFractions(step.content);
      const [lo, hi] = [Number(intervalMatch[1]), Number(intervalMatch[2])];
      if (fractions.length < 2) return task;
      const source = fractions[0], target = fractions[1];
      const factor = target.denominator / source.denominator;
      if (!Number.isInteger(factor) || factor <= 0) return task;
      lines.push(
        { title: "Nenner im Intervall finden", text: `Der Nenner wird mit ${factor} erweitert: ${source.denominator} · ${factor} = ${target.denominator}. Dieser Nenner liegt strikt zwischen ${lo} und ${hi}.`, calc: [`${source.denominator} · ${factor} = ${target.denominator}`, `${lo} < ${target.denominator} < ${hi}`] },
        { title: `Zähler und Nenner mit ${factor} multiplizieren`, text: `Damit der Bruchwert gleich bleibt, multipliziere ich Zähler und Nenner mit demselben Faktor ${factor}.`, calc: [fracChain(source.numerator, source.denominator, "·", factor, target.numerator, target.denominator)] },
      );
      let gapIndex = 0;
      const content = step.content.map((node) => mapObjects(node, (object) => {
        if (object.gap !== "number") return object;
        const local = gapIndex++;
        const originalMistakes = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
        const mistakes = originalMistakes.map((mistake) => {
          if (typeof mistake.value !== "number") return mistake;
          const copied = local === 0 && mistake.value === source.numerator;
          const swapped = local === 0 ? mistake.value === target.denominator : mistake.value === target.numerator;
          const outside = local === 1 && (mistake.value <= lo || mistake.value >= hi);
          return {
            ...mistake,
            message: copied
              ? "Der Zähler ist unverändert geblieben; erweitere ihn mit demselben Faktor wie den Nenner."
              : swapped
                ? "Zähler und Nenner sind vertauscht. Achte darauf, welches Feld oben und welches unten steht."
                : outside
                  ? "Der Nenner muss strikt zwischen den beiden angegebenen Grenzen liegen."
                  : local === 0
                    ? "Wende beim Zähler denselben Erweiterungsfaktor wie beim Nenner an."
                    : "Finde zuerst einen Nenner im verlangten Intervall.",
            why: copied
              ? "Beim Erweitern wird der Zähler mit demselben Faktor multipliziert wie der Nenner."
              : swapped
                ? "Der Zähler steht oben und der Nenner unten im Bruch."
                : outside
                  ? "Die Randwerte gehören nicht zum offenen Intervall."
                  : local === 0
                    ? "Beide Zahlen müssen mit demselben Faktor multipliziert werden."
                    : "Die Aufgabe verlangt einen Nenner zwischen den angegebenen Grenzen.",
            tag: copied ? "Zähler nicht erweitert" : swapped ? "Zähler und Nenner vertauscht" : outside ? "Intervall prüfen" : local === 0 ? "Gleicher Faktor" : "Nenner im Intervall",
            rule: "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.",
            next: local === 0
              ? "Übertrage den Faktor vom Nenner auf den Zähler."
              : "Suche ein Vielfaches des Ausgangsnenner innerhalb des offenen Intervalls.",
            row: local === 0 ? 1 : 0,
            short: local === 0 ? "Wende denselben Faktor auf den Zähler an." : "Prüfe die Grenzen des Intervalls.",
            nextShow: undefined,
          };
        });
        return { ...object, mistakes };
      }) as Content);
      return {
        ...task,
        steps: task.steps.map((current, index) => index !== 0 ? current : {
          ...current,
          content,
          hint: `Finde zuerst ein Vielfaches des Nenners im offenen Intervall von ${lo} bis ${hi}. Wende denselben Faktor anschließend auf den Zähler an.`,
          explanation: `${source.denominator} · ${factor} = ${target.denominator}, mit ${lo} < ${target.denominator} < ${hi}; also ${fracChain(source.numerator, source.denominator, "·", factor, target.numerator, target.denominator)}.`,
          worked: lines,
        }),
      };
    }
  }

  return task;
}

function improveKuerzenFehlerFinden(task: DraftTask, level: number): DraftTask {
  const choiceStep = task.steps[0];
  if (!choiceStep) return task;
  const choice = choiceStep.content.find((node) => isObj(node) && node.t === "choice");
  if (!isObj(choice) || choice.t !== "choice" || !Array.isArray(choice.options) || !Array.isArray(choice.answer)) return task;
  const options = choice.options as string[];
  const answers = choice.answer as number[];
  const parseEquation = (label: string) => {
    const match = label.match(/^(.+?):\s*(\d+)\/(\d+)\s*=\s*(\d+)\/(\d+)$/u);
    if (!match) return undefined;
    return { name: match[1], n: Number(match[2]), d: Number(match[3]), shownN: Number(match[4]), shownD: Number(match[5]) };
  };
  const reducePair = (n: number, d: number): [number, number] => {
    const g = gcdPositive(n, d);
    return [n / g, d / g];
  };

  if (level < 3) {
    const expectedBadIndex = typeof answers[0] === "number" ? answers[0] : -1;
    const equations = options.map(parseEquation);
    if (equations.some((equation) => !equation)) return task;
    const lines: WorkedLine[] = equations.map((equation, index) => {
      const row = equation!;
      const [n, d] = reducePair(row.n, row.d);
      const [shownN, shownD] = reducePair(row.shownN, row.shownD);
      const sameValue = n === shownN && d === shownD;
      const complete = gcdPositive(row.shownN, row.shownD) === 1;
      const faulty = !sameValue || !complete;
      const shownGcd = gcdPositive(row.shownN, row.shownD);
      return {
        title: `Zeile ${index + 1}: Kürzung von ${row.name} prüfen`,
        text: faulty
          ? level === 1 && sameValue
            ? `${row.shownN}/${row.shownD} ist gleichwertig zu ${row.n}/${row.d}, aber noch nicht vollständig gekürzt: Beide Zahlen haben den gemeinsamen Teiler ${shownGcd}.`
            : `${row.n}/${row.d} wird vollständig zu ${n}/${d} gekürzt. Das angegebene Ergebnis ${row.shownN}/${row.shownD} ist nicht gleichwertig dazu.`
          : `Beide Zahlen wurden durch denselben Teiler gekürzt und ${row.shownN}/${row.shownD} hat keinen gemeinsamen Teiler größer als 1.`,
        calc: [
          `${row.n} : ${gcdPositive(row.n, row.d)} = ${n}`,
          `${row.d} : ${gcdPositive(row.n, row.d)} = ${d}`,
          ...(faulty && sameValue ? [`${row.shownN} : ${shownGcd} = ${shownN}`, `${row.shownD} : ${shownGcd} = ${shownD}`, `ggT(${shownN}, ${shownD}) = ${gcdPositive(shownN, shownD)}`] : []),
        ],
      };
    });
    const explanation = equations.map((equation, index) => {
      const row = equation!;
      const [n, d] = reducePair(row.n, row.d);
      const [shownN, shownD] = reducePair(row.shownN, row.shownD);
      const bad = index === expectedBadIndex;
      return `Zeile ${index + 1} (${row.name}): ${row.n}/${row.d} kürzt sich zu ${n}/${d}; angegeben ist ${row.shownN}/${row.shownD}, gekürzt ${shownN}/${shownD}. ${bad ? "Hier liegt der Fehler." : "Diese Kürzung ist vollständig und richtig."}`;
    }).join("\n");
    const firstContent = choiceStep.content.map((node) => mapObjects(node, (object) => {
      if (object.t !== "choice" || !Array.isArray(object.mistakes)) return object;
      return { ...object, mistakes: object.mistakes.map((raw) => {
        if (!isObj(raw) || typeof raw.option !== "number") return raw;
        const index = raw.option;
        const row = equations[index];
        if (!row) return raw;
        return {
          ...raw,
          message: "Diese Kürzungszeile ist richtig und vollständig. Suche die Zeile, in der nicht beide Zahlen gleich behandelt wurden oder noch gekürzt werden kann.",
          why: `In der Zeile von ${row.name} werden Zähler und Nenner durch denselben Teiler geteilt; das Ergebnis hat keinen gemeinsamen Teiler größer als 1.`,
          tag: "Korrekte Kürzung",
          rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt; vollständig gekürzt ist ein Bruch ohne gemeinsamen Teiler größer als 1.",
          next: "Vergleiche die übrigen Kürzungen mit dieser vollständigen Rechnung.",
          row: index,
          short: "Diese Zeile ist korrekt; prüfe die anderen drei Zeilen.",
          nextShow: undefined,
        };
      }) };
    }) as Content);

    const correctionStep = task.steps[1];
    if (!correctionStep) return task;
    const faulty = expectedBadIndex >= 0 ? equations[expectedBadIndex] : undefined;
    if (!faulty) return task;
    const expected = reducePair(faulty.n, faulty.d);
    const g = gcdPositive(faulty.n, faulty.d);
    const correctionWorked: WorkedLine[] = [
      { title: `Zähler und Nenner durch ${g} teilen`, text: `Teile Zähler und Nenner durch denselben gemeinsamen Teiler ${g}; derselbe Teiler erhält den Bruchwert.`, calc: [fracChain(faulty.n, faulty.d, ":", g, expected[0], expected[1])] },
      { title: "Ergebnis prüfen", text: "Ein vollständig gekürzter Bruch hat keinen gemeinsamen Teiler größer als 1.", calc: [`ggT(${expected[0]}, ${expected[1]}) = 1`] },
    ];
    let gapIndex = 0;
    const correctionContent = correctionStep.content.map((node) => mapObjects(node, (object) => {
      if (object.gap !== "number") return object;
      const index = gapIndex++;
      const field = index === 0 ? "Zähler" : "Nenner";
      const sourceValue = index === 0 ? faulty.n : faulty.d;
      const shownValue = index === 0 ? faulty.shownN : faulty.shownD;
      const opposite = index === 0 ? expected[1] : expected[0];
      const originalMistakes = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
      const mistakes = originalMistakes.map((mistake) => {
        if (typeof mistake.value !== "number") return mistake;
        const copiedShown = mistake.value === shownValue;
        const unchanged = mistake.value === sourceValue;
        const swapped = mistake.value === opposite;
        const causes = [copiedShown && "fehlerhaftes Ergebnis übernommen", unchanged && "Zahl nicht gekürzt", swapped && "Zähler und Nenner vertauscht"].filter(Boolean) as string[];
        // eine Ursache nennen: Reihenfolge übernommen → nicht gekürzt → vertauscht
        const combined = causes.length > 1 && !copiedShown && !unchanged && !swapped;
        return {
          ...mistake,
          message: combined
            ? `Diese Antwort passt zu mehreren Fehlern: ${causes.join("; ")}. Prüfe diesen ${field}.`
            : copiedShown
              ? `Du hast den ${field} aus der fehlerhaften Zeile übernommen. Teile Zähler und Nenner durch denselben Teiler.`
              : unchanged
                ? `Der ${field} wurde noch nicht gekürzt. Teile ihn durch denselben gemeinsamen Teiler wie die andere Zahl.`
                : swapped
                  ? "Zähler und Nenner sind vertauscht. Achte darauf, welches Feld oben und welches unten steht."
                  : `Prüfe die Division des ${field} durch denselben gemeinsamen Teiler.`,
          why: combined
            ? `Mehrere typische Fehler können zu dieser Zahl führen: ${causes.join("; ")}.`
            : copiedShown
              ? "Das gezeigte Ergebnis war noch nicht vollständig oder richtig gekürzt."
              : unchanged
                ? `Beim vollständigen Kürzen muss auch der ${field} durch den gemeinsamen Teiler geteilt werden.`
                : swapped
                  ? "Der Zähler steht oben und der Nenner unten im Bruch."
                  : "Zähler und Nenner müssen durch denselben gemeinsamen Teiler geteilt werden.",
          tag: combined ? "Mehrere Ursachen" : copiedShown ? "Fehler übernommen" : unchanged ? `${field} nicht gekürzt` : swapped ? "Zähler und Nenner vertauscht" : `${field} prüfen`,
          rule: "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.",
          next: `Teile den ${field} durch denselben gemeinsamen Teiler wie die andere Zahl.`,
          row: 0,
          short: "Teile beide Zahlen durch denselben gemeinsamen Teiler.",
          nextShow: undefined,
        };
      });
      return { ...object, mistakes };
    }) as Content);
    return {
      ...task,
      steps: task.steps.map((current, index) => index === 0
        ? { ...current, content: firstContent, hint: "Prüfe jede Zeile: Werden Zähler und Nenner durch denselben Teiler geteilt? Ist der Ergebnisbruch vollständig gekürzt?", explanation, worked: lines }
        : index === 1
          ? { ...current, content: correctionContent, hint: "Teile Zähler und Nenner durch denselben größten gemeinsamen Teiler und prüfe danach den Ergebnisbruch.", explanation: `${fracChain(faulty.n, faulty.d, ":", g, expected[0], expected[1])}; der gekürzte Bruch hat keinen gemeinsamen Teiler größer als 1.`, worked: correctionWorked }
          : current),
    };
  }

  const answersL3 = answers;
  const facts = options.map((label) => {
    const match = label.match(/^(\d+)\/(\d+)$/u);
    if (!match) return undefined;
    const n = Number(match[1]), d = Number(match[2]), g = gcdPositive(n, d);
    return { n, d, g, reducible: g > 1 };
  });
  if (facts.some((fact) => !fact)) return task;
  const worked = facts.map((raw, index) => {
    const fact = raw!;
    return {
      title: `Bruch ${options[index]} prüfen`,
      text: fact.reducible
        ? `Zähler und Nenner haben den gemeinsamen Teiler ${fact.g}; ${options[index]} lässt sich kürzen.`
        : `Der größte gemeinsame Teiler ist 1; ${options[index]} lässt sich nicht kürzen.`,
      calc: fact.reducible
        ? [`${fact.n} : ${fact.g} = ${fact.n / fact.g}`, `${fact.d} : ${fact.g} = ${fact.d / fact.g}`]
        : [`ggT(${fact.n}, ${fact.d}) = 1`],
    };
  });
  const content = choiceStep.content.map((node) => mapObjects(node, (object) => {
    if (object.t !== "choice" || !Array.isArray(object.mistakes)) return object;
    return { ...object, mistakes: object.mistakes.map((raw) => {
      if (!isObj(raw) || typeof raw.option !== "number") return raw;
      const fact = facts[raw.option]!;
      const missingCorrect = answersL3.includes(raw.option);
      return {
        ...raw,
        message: missingCorrect
          ? "Prüfe noch einmal alle Antwortmöglichkeiten; es müssen alle nicht kürzbaren Brüche markiert sein."
          : `Zähler und Nenner haben den gemeinsamen Teiler ${fact.g}; dieser Bruch ist kürzbar.`,
        why: missingCorrect
          ? "Die Frage verlangt alle Brüche ohne gemeinsamen Teiler größer als 1."
          : `Ein Bruch mit gemeinsamem Teiler ${fact.g} lässt sich weiter kürzen.`,
        tag: missingCorrect ? "Richtige Auswahl fehlt" : "Gemeinsamer Teiler",
        rule: "Ein Bruch ist nicht kürzbar, wenn Zähler und Nenner keinen gemeinsamen Teiler größer als 1 haben.",
        next: missingCorrect ? "Prüfe jeden Bruch auf einen gemeinsamen Teiler größer als 1." : "Teile Zähler und Nenner durch ihren gemeinsamen Teiler.",
        row: raw.option,
        short: "Prüfe Zähler und Nenner dieses Bruchs auf einen gemeinsamen Teiler.",
        nextShow: undefined,
      };
    }) };
  }) as Content);
  const explanation = facts.map((raw, index) => `${options[index]}: ${raw!.reducible ? `durch ${raw!.g} kürzbar` : "nicht kürzbar"}`).join("\n");
  return {
    ...task,
    steps: task.steps.map((current, index) => index !== 0 ? current : {
      ...current,
      content,
      hint: "Ein Bruch lässt sich kürzen, wenn Zähler und Nenner einen gemeinsamen Teiler größer als 1 haben.",
      explanation,
      worked,
    }),
  };
}

function improveBruchVergleichHauptnenner(task: DraftTask, level: number): DraftTask {
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  const relation = (a: number, b: number): "<" | ">" | "=" => a < b ? "<" : a > b ? ">" : "=";
  const makeRelationFeedback = (left: [number, number], right: [number, number], row: number) => {
    const leftValue = left[0] / left[1], rightValue = right[0] / right[1];
    const sign = relation(leftValue, rightValue);
    const wrongSign = sign === "<" ? ">" : "<";
    const sameNumerator = left[0] === right[0];
    const method = sameNumerator
      ? "Bei gleichen Zählern ist der Bruch mit dem kleineren Nenner größer. Vergleiche die Nenner."
      : "Bringe beide Brüche auf denselben Nenner. Vergleiche danach die Zähler und prüfe das Relationszeichen.";
    return [{
      option: wrongSign === "<" ? 0 : 1,
      message: method,
      why: sameNumerator
        ? "Bei gleichem Zähler sind die Teile des Bruchs mit dem kleineren Nenner größer."
        : "Bei gleichnamigen Brüchen entscheidet der Zähler über die Größe.",
      tag: sameNumerator ? "Gleiche Zähler vergleichen" : "Zähler gleichnamiger Brüche vergleichen",
      rule: sameNumerator
        ? "Bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer."
        : "Bei gleichem Nenner ist der Bruch mit dem größeren Zähler größer.",
      next: method,
      row,
      short: method,
    }];
  };
  const makeSelect = (left: [number, number], right: [number, number], row: number): Obj => {
    const sign = relation(left[0] / left[1], right[0] / right[1]);
    const answer = sign === ">" ? 1 : 0;
    return {
      gap: "select",
      options: ["<", ">"],
      answer,
      mistakes: makeRelationFeedback(left, right, row),
    };
  };

  if (level === 3 && task.steps.length === 1 && task.steps[0].content.length === 3) {
    const step = task.steps[0];
    const rows = step.content.map((node) => ({ fractions: collectFractions(node), select: findGap(node, "select") }));
    if (rows.some(({ fractions, select }) => fractions.length !== 2 || !select)) return task;
    const worked: WorkedLine[] = [];
    const explanations: string[] = [];
    const content = step.content.map((node, index) => {
      const [left, right] = rows[index].fractions;
      const leftPair: [number, number] = [left.numerator, left.denominator];
      const rightPair: [number, number] = [right.numerator, right.denominator];
      const sign = relation(left.numerator / left.denominator, right.numerator / right.denominator);
      const biggerSide = left.denominator < right.denominator ? "linken" : "rechten";
      worked.push({
        title: `Vergleich ${index + 1}: gleiche Zähler`,
        text: `Beide Zähler sind ${left.numerator}. Bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer, weil das Ganze in weniger, also größere, Teile geteilt wird.`,
        calc: [`${left.numerator}/${left.denominator} ${sign} ${right.numerator}/${right.denominator}`],
      });
      explanations.push(`Vergleich ${index + 1}: gleicher Zähler ${left.numerator}; der kleinere Nenner ${Math.min(left.denominator, right.denominator)} ist auf der Seite mit dem ${biggerSide} Bruch. Deshalb gilt ${left.numerator}/${left.denominator} ${sign} ${right.numerator}/${right.denominator}.`);
      return mapObjects(node, (object) => object.gap === "select" ? makeSelect(leftPair, rightPair, index) : object) as Content;
    });
    return {
      ...task,
      steps: task.steps.map((current, index) => index === 0 ? {
        ...current,
        instruction: current.instruction.replace("Setze <, > oder = ein.", "Setze < oder > ein."),
        content,
        hint: "Bei gleichem Zähler sind die Stücke größer, wenn das Ganze in weniger gleich große Teile geteilt wird.",
        explanation: explanations.join("\n"),
        worked,
      } : current),
    };
  }

  const comparisonStepIndex = level === 1 ? 0 : 1;
  const comparisonStep = task.steps[comparisonStepIndex];
  if (!comparisonStep || comparisonStep.content.length !== 2) return task;
  const conversionRows = collectFractions(comparisonStep.content[0]);
  const relationFractions = collectFractions(comparisonStep.content[1]);
  if (conversionRows.length < 2 || relationFractions.length !== 2) return task;
  const originals: [number, number][] = [
    [relationFractions[0].numerator, relationFractions[0].denominator],
    [relationFractions[1].numerator, relationFractions[1].denominator],
  ];
  const denominatorMatch = comparisonStep.instruction.match(/auf den Nenner (\d+)/u);
  if (!denominatorMatch) return task;
  const targetDenominator = Number(denominatorMatch[1]);
  const converted: [number, number][] = originals.map(([n, d]) => [n * (targetDenominator / d), targetDenominator]);
  const sign = relation(converted[0][0], converted[1][0]);
  const worked: WorkedLine[] = originals.map(([n, d], index) => {
    const factor = targetDenominator / d;
    return d === targetDenominator
      ? { title: `${index + 1}. Bruch übernehmen`, text: `Der Nenner ${d} ist bereits der gemeinsame Nenner.`, calc: [`${n}/${d} = ${n}/${d}`] }
      : { title: `${index + 1}. Bruch erweitern`, text: `Der Nenner ${d} wird mit ${factor} zu ${targetDenominator}. Multipliziere auch den Zähler mit ${factor}, damit sich der Bruchwert nicht ändert.`, calc: [`$\\displaystyle \\frac{${n}}{${d}} = \\frac{${n} \\cdot ${factor}}{${d} \\cdot ${factor}} = \\frac{${converted[index][0]}}{${targetDenominator}}$`] };
  });
  worked.push({
    title: "Gleichnamige Brüche vergleichen",
    text: `Beide Brüche haben jetzt den Nenner ${targetDenominator}. Vergleiche die Zähler ${converted[0][0]} und ${converted[1][0]}.`,
    calc: [`${converted[0][0]}/${targetDenominator} ${sign} ${converted[1][0]}/${targetDenominator}`],
  });
  let conversionGapIndex = 0;
  const expandedOriginals = originals.filter(([, denominator]) => denominator !== targetDenominator);
  const conversionContent = mapObjects(comparisonStep.content[0], (object) => {
    if (object.gap !== "number" || typeof object.answer !== "number") return object;
    const [n, d] = expandedOriginals[conversionGapIndex++] ?? originals[0];
    const index = originals.findIndex((fraction) => fraction[0] === n && fraction[1] === d);
    return {
      ...object,
      mistakes: (Array.isArray(object.mistakes) ? object.mistakes : []).map((raw) => {
        if (!isObj(raw) || typeof raw.value !== "number") return raw;
        const skippedNumerator = raw.value === n;
        const addedInstead = raw.value === n + targetDenominator - d;
        return {
          ...raw,
          message: skippedNumerator
            ? "Du hast den Nenner verändert, aber den Zähler nicht mit demselben Faktor multipliziert."
            : "Beim Erweitern wird multipliziert, nicht addiert. Ermittle den Faktor am Nenner und verwende ihn auch beim Zähler.",
          why: skippedNumerator
            ? "Damit der Bruch denselben Wert behält, muss der Zähler mit demselben Faktor wie der Nenner multipliziert werden."
            : addedInstead
              ? "Beim Erweitern werden Zähler und Nenner mit demselben Faktor multipliziert; eine Summe verändert den Bruchwert."
              : "Zähler und Nenner müssen mit demselben Faktor multipliziert werden.",
          tag: skippedNumerator ? "Zähler nicht mit erweitert" : "Addiert statt erweitert",
          rule: "Beim Erweitern werden Zähler und Nenner mit demselben Faktor multipliziert.",
          next: "Bestimme, mit welchem Faktor der Nenner auf den gemeinsamen Nenner wächst. Multipliziere den Zähler mit genau demselben Faktor.",
          row: index,
          short: "Nutze beim Zähler denselben Erweiterungsfaktor wie beim Nenner.",
        };
      }),
    };
  }) as Content;
  const relationContent = mapObjects(comparisonStep.content[1], (object) => object.gap === "select"
    ? makeSelect([relationFractions[0].numerator, relationFractions[0].denominator], [relationFractions[1].numerator, relationFractions[1].denominator], 2)
    : object) as Content;
  const comparisonExplanation = `${originals[0][0]}/${originals[0][1]} = ${converted[0][0]}/${targetDenominator}; ${originals[1][0]}/${originals[1][1]} = ${converted[1][0]}/${targetDenominator}. Bei gleichem Nenner gilt: ${converted[0][0]}/${targetDenominator} ${sign} ${converted[1][0]}/${targetDenominator}.`;
  const [hintNumerator, hintDenominator] = expandedOriginals[0] ?? originals[0]!;
  const steps = task.steps.map((current, index) => index === comparisonStepIndex ? {
    ...current,
    content: [conversionContent, relationContent],
    hint: `Mit welcher Zahl wird aus ${hintDenominator} die ${targetDenominator}? Multipliziere den Zähler ${hintNumerator} mit derselben Zahl.`,
    explanation: comparisonExplanation,
    worked,
  } : current);

  if (level === 1) return { ...task, steps };
  const commonStep = task.steps[0];
  const fractionMatch = commonStep.instruction.match(/(\d+)\/(\d+) und (\d+)\/(\d+)/u);
  const commonGap = findGap(commonStep.content, "number");
  if (!fractionMatch || !commonGap || typeof commonGap.answer !== "number") return { ...task, steps };
  const [d1, d2] = [Number(fractionMatch[2]), Number(fractionMatch[4])];
  const common = lcm(d1, d2);
  const larger = Math.max(d1, d2), smaller = Math.min(d1, d2);
  const multiples = Array.from({ length: common / larger }, (_, index) => (index + 1) * larger);
  const commonWorked: WorkedLine[] = [
    { title: `Vielfache von ${larger} aufschreiben`, text: "Das kleinste gemeinsame Vielfache muss ein Vielfaches beider Nenner sein.", calc: [multiples.join(", ")] },
    { title: `Teilbarkeit durch ${smaller} prüfen`, text: `Prüfe die Vielfachen der Reihe nach. Das erste, das durch ${smaller} teilbar ist, ist der kleinste gemeinsame Nenner.`, calc: [`${common} : ${smaller} = ${common / smaller}`] },
    { title: "Kleinsten gemeinsamen Nenner festhalten", text: `Der erste gemeinsame Wert ist ${common}; alle kleineren Vielfachen von ${larger} sind nicht durch ${smaller} teilbar.`, calc: [`kgV(${d1}, ${d2}) = ${common}`] },
  ];
  const commonContent = mapObjects(commonStep.content, (object) => {
    if (object.gap !== "number") return object;
    return {
      ...object,
      mistakes: (Array.isArray(object.mistakes) ? object.mistakes : []).map((raw) => {
        if (!isObj(raw) || typeof raw.value !== "number") return raw;
        const product = raw.value === d1 * d2;
        return {
          ...raw,
          message: product
            ? "Das Produkt der Nenner ist ein gemeinsamer Nenner, aber vielleicht nicht der kleinste. Prüfe frühere Vielfache."
            : "Addiere die Nenner nicht. Suche ein Vielfaches, das durch beide Nenner teilbar ist.",
          why: product
            ? "Ein Produkt kann ein gemeinsames Vielfaches sein. Der kleinste gemeinsame Nenner ist aber das erste gemeinsame Vielfache."
            : "Ein gemeinsamer Nenner muss ein Vielfaches beider Nenner sein; ihre Summe erfüllt das nicht immer.",
          tag: product ? "Gemeinsamer, aber nicht kleinster Nenner" : "Nenner addiert",
          rule: "Der kleinste gemeinsame Nenner ist das kleinste gemeinsame Vielfache der Nenner.",
          next: `Schreibe die Vielfachen von ${larger} der Reihe nach auf und prüfe, welches davon auch durch ${smaller} teilbar ist.`,
          row: 0,
          short: "Suche das erste gemeinsame Vielfache der Nenner.",
        };
      }),
    };
  }) as Content[];
  return {
    ...task,
    steps: steps.map((current, index) => index === 0 ? {
      ...current,
      content: commonContent,
      hint: `Schreibe die Vielfachen von ${larger} auf. Prüfe der Reihe nach, welches auch durch ${smaller} teilbar ist.`,
      explanation: `${multiples.join(", ")} sind die Vielfachen von ${larger}. Das erste darunter, das durch ${smaller} teilbar ist, lautet ${common}; deshalb ist kgV(${d1}, ${d2}) = ${common}.`,
      worked: commonWorked,
    } : current),
  };
}

function improveBruchVergleichBild(task: DraftTask, level: number): DraftTask {
  const compare = (left: [number, number], right: [number, number]) => left[0] * right[1] - right[0] * left[1];
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  const signOf = (value: number): "<" | ">" | "=" => value < 0 ? "<" : value > 0 ? ">" : "=";
  const makeWorked = (left: [number, number], right: [number, number], row: number): WorkedLine => {
    const comparison = compare(left, right);
    if (left[1] === right[1]) {
      return {
        title: `Vergleich ${row + 1}: gleiche Nenner`,
        text: `Beide Brüche bestehen aus gleich großen Teilen. Vergleiche die gefärbten Teile beziehungsweise die Zähler ${left[0]} und ${right[0]}.`,
        calc: [`${left[0]}/${left[1]} ${signOf(comparison)} ${right[0]}/${right[1]}`],
      };
    }
    if (left[0] === right[0]) {
      return {
        title: `Vergleich ${row + 1}: gleiche Zähler`,
        text: `Beide Brüche haben ${left[0]} gefärbte Teile. Bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer, weil seine Teile größer sind.`,
        calc: [`${left[0]}/${left[1]} ${signOf(comparison)} ${right[0]}/${right[1]}`],
      };
    }
    const denominator = lcm(left[1], right[1]);
    const leftNumerator = left[0] * denominator / left[1];
    const rightNumerator = right[0] * denominator / right[1];
    return {
      title: `Vergleich ${row + 1}: gleichnamig machen`,
      text: `Die Streifen haben unterschiedlich viele gleich große Teile. Erweitere beide Brüche auf den gemeinsamen Nenner ${denominator}; vergleiche dann die gefärbten Zähler.`,
      calc: [
        `${left[0]}/${left[1]} = ${leftNumerator}/${denominator}`,
        `${right[0]}/${right[1]} = ${rightNumerator}/${denominator}`,
        `${leftNumerator}/${denominator} ${signOf(comparison)} ${rightNumerator}/${denominator}`,
      ],
    };
  };
  const makeFeedback = (left: [number, number], right: [number, number], row: number) => {
    const value = compare(left, right);
    const correct = signOf(value);
    const wrongSigns = ["<", ">", "="].filter((item) => item !== correct);
    const method = left[1] === right[1]
      ? "Die Streifen haben gleich große Teile. Vergleiche, wie viele Teile gefärbt sind."
      : left[0] === right[0]
        ? "Bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer. Vergleiche die Streifenlängen."
        : "Bringe die Brüche auf einen gemeinsamen Nenner und vergleiche anschließend die Zähler.";
    return wrongSigns.map((wrongSign) => ({
      option: wrongSign === "<" ? 0 : wrongSign === ">" ? 1 : 2,
      message: `${left[0]}/${left[1]} und ${right[0]}/${right[1]} müssen nach ihrer Größe verglichen werden. ${method}`,
      why: left[1] === right[1]
        ? "Bei gleichem Nenner entscheidet die Anzahl der gefärbten Teile über die Größe."
        : left[0] === right[0]
          ? "Bei gleichem Zähler sind die Teile des Bruchs mit kleinerem Nenner größer."
          : "Bei verschiedenen Nennern sind die Teile unterschiedlich groß; gleiche sie vor dem Zählervergleich an.",
      tag: "Brüche nach ihrer Größe vergleichen",
      rule: "Ein Bruch beschreibt den Anteil gefärbter Teile am ganzen Streifen; bei verschiedenen Nennern müssen die Teilgrößen berücksichtigt werden.",
      next: method,
      row,
      short: method,
    }));
  };
  const makeSelect = (left: [number, number], right: [number, number], row: number): Obj => {
    const sign = signOf(compare(left, right));
    const options = ["<", ">", "="];
    return {
      gap: "select",
      options,
      answer: options.indexOf(sign),
      mistakes: makeFeedback(left, right, row),
    };
  };
  const replaceStrings = (value: unknown): unknown => {
    if (typeof value === "string") return value.replace(/\b1 Teile\b/gu, "1 Teil");
    if (Array.isArray(value)) return value.map(replaceStrings);
    if (isObj(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceStrings(item)]));
    return value;
  };

  if (level < 3) {
    const step = task.steps[0];
    if (!step) return task;
    const rows = step.content.filter((node) => isObj(node) && node.t === "text");
    if (rows.length !== 2) return task;
    const pairs = rows.map((node) => ({ fractions: collectFractions(node), select: findGap(node, "select") }));
    if (pairs.some(({ fractions, select }) => fractions.length !== 2 || !select)) return task;
    let rowIndex = 0;
    const content = step.content.map((node) => {
      if (!isObj(node) || node.t !== "text") return node as Content;
      const { fractions } = pairs[rowIndex];
      const index = rowIndex++;
      const left: [number, number] = [fractions[0].numerator, fractions[0].denominator];
      const right: [number, number] = [fractions[1].numerator, fractions[1].denominator];
      return mapObjects(node, (object) => object.gap === "select" ? makeSelect(left, right, index) : object) as Content;
    });
    const worked = pairs.map(({ fractions }, index) => makeWorked(
      [fractions[0].numerator, fractions[0].denominator],
      [fractions[1].numerator, fractions[1].denominator],
      index,
    ));
    const explanations = worked.map((line) => `${line.text} ${line.calc?.join("; ") ?? ""}`);
    return {
      ...task,
      steps: task.steps.map((current, index) => index === 0 ? {
        ...current,
        content,
        hint: "Vergleiche die beiden Streifen: Sind die Teile gleich groß, zähle die gefärbten Teile. Bei verschiedenen Nennern gleiche die Teilgrößen erst an.",
        explanation: explanations.join("\n"),
        worked,
      } : current),
    };
  }

  const claimText = allStrings(task.intro).join("");
  const claim = claimText.match(/(\d+)\/(\d+)\s*([<>=])\s*(\d+)\/(\d+), weil (.*?)\.“/u);
  const choiceStep = task.steps[0];
  const relationStep = task.steps[1];
  if (!claim || !choiceStep || !relationStep) return task;
  const left: [number, number] = [Number(claim[1]), Number(claim[2])];
  const right: [number, number] = [Number(claim[4]), Number(claim[5])];
  const claimedSign = claim[3];
  const because = claim[6];
  const actualSign = signOf(compare(left, right));
  const relationIsCorrect = claimedSign === actualSign;
  const sameDenominator = left[1] === right[1];
  const sameNumerator = left[0] === right[0];
  const reasonIsCorrect = (sameDenominator && /bei gleichem Nenner/u.test(because))
    || (sameDenominator && /Teile mehr sind als/u.test(because))
    || (sameNumerator && left[1] < right[1] && /größer sind als/u.test(because));
  const commonDenominator = lcm(left[1], right[1]);
  const leftConverted: [number, number] = [left[0] * commonDenominator / left[1], commonDenominator];
  const rightConverted: [number, number] = [right[0] * commonDenominator / right[1], commonDenominator];
  const claimWorked: WorkedLine[] = [
    {
      title: "Aussage mit den Streifen vergleichen",
      text: sameDenominator
        ? "Die Streifen haben gleich große Teile. Deshalb entscheidet der Zähler, welcher Anteil größer ist."
        : sameNumerator
          ? "Die Zähler sind gleich. Der Bruch mit dem kleineren Nenner hat größere Teile und ist deshalb größer."
          : `Die Nenner sind verschieden. Erweitere beide Brüche auf den gemeinsamen Nenner ${commonDenominator} und vergleiche die Zähler.`,
      calc: sameDenominator || sameNumerator
        ? [`${left[0]}/${left[1]} ${actualSign} ${right[0]}/${right[1]}`]
        : [`${left[0]}/${left[1]} = ${leftConverted[0]}/${commonDenominator}`, `${right[0]}/${right[1]} = ${rightConverted[0]}/${commonDenominator}`, `${leftConverted[0]}/${commonDenominator} ${actualSign} ${rightConverted[0]}/${commonDenominator}`],
    },
    {
      title: "Begründung prüfen",
      text: reasonIsCorrect
        ? "Die Begründung nutzt eine passende Eigenschaft: gleiche Nenner erlauben einen Zählervergleich oder gleiche Zähler einen Vergleich der Teilgrößen."
        : sameNumerator
          ? "Die Zähler sind gleich, aber die Aussage begründet den Vergleich nicht passend. Bei verschiedenen Nennern sind die Teilgrößen verschieden."
          : "Vergleiche nur die Zähler nicht, wenn die Nenner verschieden sind: Die gezählten Teile haben dann nicht dieselbe Größe.",
      calc: [because],
    },
  ];
  const choiceContent = choiceStep.content.map((node) => mapObjects(node, (object) => {
    if (object.t !== "choice" || !Array.isArray(object.options) || !Array.isArray(object.mistakes)) return object;
    const options = object.options as string[];
    return {
      ...object,
      mistakes: (object.mistakes as unknown[]).map((raw) => {
        if (!isObj(raw) || typeof raw.option !== "number") return raw;
        const optionText = options[raw.option] ?? "";
        const saysWrongResult = optionText.startsWith("Stimmt nicht");
        const saysBadReason = optionText.startsWith("Das Ergebnis stimmt");
        const message = saysWrongResult
          ? "Prüfe den Größenvergleich an den Streifen. Zähle gleich große Teile; bei verschiedenen Nennern berücksichtige auch die Teilgrößen."
          : saysBadReason
            ? "Prüfe die Begründung an den Brüchen. Ein Zählervergleich passt nur bei gleichen Nennern; bei gleichen Zählern ist der kleinere Nenner entscheidend."
            : "Prüfe Ergebnis und Begründung einzeln: erst die Größe der Bruchanteile, dann die Regel, die den Vergleich erklärt.";
        const why = saysWrongResult
          ? "Das Ergebnisurteil muss sich aus der Größe der dargestellten Bruchanteile ergeben."
          : saysBadReason
            ? "Eine Begründung muss die Größe der Teile berücksichtigen, wenn die Nenner verschieden sind."
            : "Eine vollständige Aussage braucht sowohl einen richtigen Vergleich als auch eine passende Begründung.";
        return {
          ...raw,
          message,
          why,
          tag: saysWrongResult ? "Größenvergleich prüfen" : saysBadReason ? "Begründung prüfen" : "Aussage überprüfen",
          rule: "Bei gleichen Nennern vergleicht man die Zähler; bei gleichen Zählern ist der Bruch mit kleinerem Nenner größer.",
          next: saysWrongResult
            ? "Vergleiche beide Anteile an den Streifen oder erweitere auf einen gemeinsamen Nenner."
            : saysBadReason
              ? "Prüfe, welche Zahl im Bruch die Größe der Teile beschreibt und welche die gefärbten Teile zählt."
              : "Prüfe Aussage und Begründung nacheinander, ohne einen Schritt zu überspringen.",
          row: 0,
          short: message,
        };
      }),
    };
  }) as Content);
  const relationText = relationStep.content.find((node) => isObj(node) && node.t === "text");
  const relationContent = relationStep.content.map((node) => {
    if (node !== relationText) return node;
    return mapObjects(node, (object) => object.gap === "select" ? makeSelect(left, right, 0) : object) as Content;
  });
  const relationWorked = makeWorked(left, right, 0);
  const relationConclusion: WorkedLine = {
    title: "Vergleichszeichen einsetzen",
    text: "Setze das Zeichen ein, das die Größe der gefärbten Anteile korrekt beschreibt.",
    calc: [`${left[0]}/${left[1]} ${actualSign} ${right[0]}/${right[1]}`],
  };
  const corrected = {
    ...task,
    steps: task.steps.map((current, index) => index === 0 ? {
      ...current,
      content: choiceContent,
      hint: "Vergleiche zuerst die Bruchwerte an den Streifen. Prüfe danach, ob die genannte Begründung den Vergleich mit der passenden Regel erklärt.",
      explanation: `Die Streifen zeigen ${left[0]}/${left[1]} ${actualSign} ${right[0]}/${right[1]}. ${relationIsCorrect ? "Das Relationszeichen der Aussage passt." : "Das Relationszeichen der Aussage passt nicht."} ${reasonIsCorrect ? "Die Begründung verwendet eine passende Vergleichsregel." : "Die Begründung verwendet keine passende Vergleichsregel."}`,
      worked: claimWorked,
    } : index === 1 ? {
      ...current,
      content: relationContent,
      hint: "Vergleiche die gefärbten Anteile der beiden Streifen. Berücksichtige, wie viele gleich große Teile das Ganze hat.",
      explanation: `${left[0]}/${left[1]} ${actualSign} ${right[0]}/${right[1]}`,
      worked: [relationWorked, relationConclusion],
    } : current),
  };
  return replaceStrings(corrected) as DraftTask;
}

function improveBruchVergleichOrdnen(task: DraftTask, level: number): DraftTask {
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  const parse = (value: string): [number, number] | undefined => {
    const match = value.match(/^(\d+)\/(\d+)$/u);
    return match ? [Number(match[1]), Number(match[2])] : undefined;
  };
  const sortStepIndex = level === 2 ? 1 : 0;
  const sortStep = task.steps[sortStepIndex];
  if (!sortStep) return task;
  const findSortNode = (value: unknown): Obj | undefined => {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = findSortNode(item);
        if (found) return found;
      }
    } else if (isObj(value)) {
      if (value.t === "sort") return value;
      for (const item of Object.values(value)) {
        const found = findSortNode(item);
        if (found) return found;
      }
    }
    return undefined;
  };
  const sortGap = findSortNode(sortStep.content);
  if (!sortGap || !Array.isArray(sortGap.items) || !Array.isArray(sortGap.answer)) return task;
  const labels = sortGap.items as string[];
  const fractions = labels.map(parse);
  if (fractions.some((fraction) => !fraction)) return task;
  const pairs = fractions as [number, number][];
  const answer = sortGap.answer as number[];
  if (answer.length !== pairs.length || answer.some((index) => typeof index !== "number" || index < 0 || index >= pairs.length)) return task;
  const ascending = String(sortGap.direction).includes("kleinste");
  const ranks = Array(pairs.length);
  answer.forEach((item, position) => { ranks[item] = position; });
  const commonDenominator = pairs.reduce((value, [, denominator]) => lcm(value, denominator), 1);
  const orderedPairs = answer.map((index) => pairs[index]);
  const orderedLabels = answer.map((index) => labels[index]);
  const relation = ascending ? "<" : ">";
  const orderedChain = orderedLabels.join(` ${relation} `);
  const worked: WorkedLine[] = [];

  if (level === 1) {
    orderedPairs.forEach(([numerator, denominator], index) => {
      worked.push({
        title: `Bruch ${index + 1} in der Reihenfolge`,
        text: `Alle Brüche haben den Nenner ${denominator}. Bei gleich großen Teilen entscheidet der Zähler über die Größe.`,
        calc: [`${numerator}/${denominator}`],
      });
    });
    worked.push({ title: "Brüche der Größe nach ordnen", text: `Ordne die Zähler ${orderedPairs.map(([numerator]) => numerator).join(", ")} ${ascending ? "aufsteigend" : "absteigend"}.`, calc: [orderedChain] });
  } else {
    orderedPairs.forEach(([numerator, denominator], index) => {
      const convertedNumerator = numerator * commonDenominator / denominator;
      const factor = commonDenominator / denominator;
      const aboveOne = numerator > denominator;
      worked.push({
        title: `Bruch ${index + 1} gleichnamig machen`,
        text: level === 3 && aboveOne
          ? `${numerator} ist größer als ${denominator}; der Bruch liegt über 1. Mit gemeinsamem Nenner kannst du ihn mit den anderen Brüchen vergleichen.`
          : `Erweitere Zähler und Nenner mit ${factor}, damit alle Brüche den Nenner ${commonDenominator} haben.`,
        calc: [`${numerator}/${denominator} = ${convertedNumerator}/${commonDenominator}`],
      });
    });
    worked.push({
      title: "Gleichnamige Brüche ordnen",
      text: `Bei gleichem Nenner entscheidet der Zähler. Ordne die Zähler ${orderedPairs.map(([numerator, denominator]) => numerator * commonDenominator / denominator).join(", ")} ${ascending ? "aufsteigend" : "absteigend"}.`,
      calc: [orderedChain],
    });
  }

  const permutations = (values: number[]): number[][] => {
    if (values.length <= 1) return [values];
    return values.flatMap((value, index) => permutations([...values.slice(0, index), ...values.slice(index + 1)]).map((tail) => [value, ...tail]));
  };
  const reverse = [...answer].reverse();
  const mistakes = permutations(labels.map((_, index) => index))
    .filter((order) => order.some((item, index) => item !== answer[index]))
    .map((order) => {
      let wrongPair = 0;
      for (; wrongPair < order.length - 1; wrongPair++) {
        if (ranks[order[wrongPair]] > ranks[order[wrongPair + 1]]) break;
      }
      const first = order[wrongPair] ?? order[0];
      const second = order[wrongPair + 1] ?? order[1];
      const reversed = order.length === reverse.length && order.every((item, index) => item === reverse[index]);
      const rule = ascending
        ? "Bei aufsteigender Reihenfolge steht der kleinere Bruch vor dem größeren."
        : "Bei absteigender Reihenfolge steht der größere Bruch vor dem kleineren.";
      const next = `Vergleiche ${labels[first]} und ${labels[second]} mit einem gemeinsamen Nenner. Achte dabei auf die gefragte Sortierrichtung.`;
      const message = reversed
        ? `Die Reihenfolge ist umgekehrt. Vergleiche das erste Nachbarpaar ${labels[first]} und ${labels[second]} in der gefragten Richtung.`
        : `Prüfe das erste falsche Nachbarpaar ${labels[first]} und ${labels[second]}. Vergleiche ihre Werte in der gefragten Richtung.`;
      return {
        order,
        message,
        why: `Bei dieser Sortieraufgabe muss jedes Nachbarpaar zur gefragten Reihenfolge passen. ${rule}`,
        tag: reversed ? "Reihenfolge umgekehrt" : "Nachbarpaar vertauscht",
        rule,
        next,
        row: Math.min(ranks[first], ranks[second]),
        short: `Vergleiche ${labels[first]} und ${labels[second]} auf einem gemeinsamen Nenner.`,
      };
    });
  const newSort = { ...sortGap, mistakes };
  const sortContent = sortStep.content.map((node) => mapObjects(node, (object) => object.t === "sort" ? newSort : object) as Content);
  let steps = task.steps.map((current, index) => index === sortStepIndex ? {
    ...current,
    content: sortContent,
    explanation: level === 1
      ? `Alle Brüche haben denselben Nenner. Deshalb vergleiche ich ihre Zähler und erhalte: ${orderedChain}.`
      : `${orderedPairs.map(([numerator, denominator]) => `${numerator}/${denominator} = ${numerator * commonDenominator / denominator}/${commonDenominator}`).join("\n")}\nBei gleichem Nenner ordne ich die Zähler und erhalte: ${orderedChain}.`,
    hint: level === 1
      ? `Alle Nenner sind gleich. Ordne die Zähler ${ascending ? "vom kleinsten zum größten" : "vom größten zum kleinsten"}.`
      : level === 3
        ? "Brüche mit größerem Zähler als Nenner liegen über 1. Vergleiche auch diese Brüche untereinander auf gemeinsamem Nenner; ordne die übrigen Brüche ebenfalls nach ihrem Wert."
        : "Bringe alle Brüche auf den gemeinsamen Nenner. Ordne dann die neuen Zähler in der gefragten Richtung.",
    worked,
  } : current);

  if (level === 2) {
    const conversionStep = task.steps[0];
    const sourceFractions = collectFractions(conversionStep.content[0]).filter((_, index) => index % 2 === 0);
    const numberGaps = collectNumberGaps(conversionStep.content[0]);
    if (sourceFractions.length === labels.length && numberGaps.length === labels.length) {
      const denominatorMatch = conversionStep.instruction.match(/Nenner (\d+)/u);
      const denominator = denominatorMatch ? Number(denominatorMatch[1]) : commonDenominator;
      const conversionLines: WorkedLine[] = sourceFractions.map((fraction, index) => {
        const factor = denominator / fraction.denominator;
        return {
          title: `Bruch ${index + 1} erweitern`,
          text: `Multipliziere Zähler und Nenner mit ${factor}, damit der Nenner ${denominator} wird.`,
          calc: [`${fraction.numerator}/${fraction.denominator} = ${fraction.numerator * factor}/${denominator}`],
        };
      });
      let numberGapIndex = 0;
      const conversionContent = mapObjects(conversionStep.content[0], (object) => {
        if (object.gap !== "number") return object;
        const index = Math.min(numberGapIndex++, sourceFractions.length - 1);
        const fraction = sourceFractions[index];
        const factor = denominator / fraction.denominator;
        return {
          ...object,
          mistakes: (Array.isArray(object.mistakes) ? object.mistakes : []).map((raw) => {
            if (!isObj(raw) || typeof raw.value !== "number") return raw;
            const copied = raw.value === fraction.numerator;
            const addedInstead = factor > 1 && raw.value === fraction.numerator + denominator - fraction.denominator;
            const genericStepError = raw.message === "Deine Zahl liegt einen Rechenschritt daneben. Prüfe den letzten Schritt noch einmal.";
            return {
              ...raw,
              message: copied
                ? "Der Zähler wurde nicht mit demselben Faktor wie der Nenner multipliziert."
                : addedInstead
                  ? "Beim Erweitern wird multipliziert, nicht die Nennerdifferenz zum Zähler addiert."
                  : factor === 1 && genericStepError
                    ? "Der Nenner ist bereits richtig. Deshalb bleibt auch der Zähler unverändert."
                    : "Prüfe die Multiplikation des Zählers mit dem Erweiterungsfaktor.",
              why: copied
                ? "Ein gleichwertiger Bruch entsteht nur, wenn Zähler und Nenner mit demselben Faktor multipliziert werden."
                : addedInstead
                  ? "Der Erweiterungsfaktor ist Zielnenner geteilt durch Ausgangsnenner; mit ihm werden Zähler und Nenner multipliziert."
                  : factor === 1 && genericStepError
                    ? "Ausgangsnenner und Zielnenner sind gleich. Eine Veränderung des Zählers würde den Bruchwert ändern."
                    : "Der Zähler muss mit demselben Faktor multipliziert werden wie der Nenner.",
              tag: copied ? "Zähler nicht mit erweitert" : addedInstead ? "Addiert statt erweitert" : factor === 1 ? "Zähler unverändert lassen" : "Erweiterungsfaktor prüfen",
              rule: "Beim Erweitern werden Zähler und Nenner mit demselben Faktor multipliziert.",
              next: factor === 1
                ? "Vergleiche Ausgangsnenner und Zielnenner. Bei Faktor 1 bleibt der ganze Bruch unverändert."
                : "Bestimme den Faktor am Nenner und multipliziere den Zähler mit genau demselben Faktor.",
              row: index,
              short: "Verwende beim Zähler denselben Erweiterungsfaktor wie beim Nenner.",
            };
          }),
        };
      }) as Content;
      steps = steps.map((current, index) => index === 0 ? {
        ...current,
        content: [conversionContent],
        explanation: conversionLines.map((line) => line.calc?.[0] ?? line.text).join("\n"),
        hint: `Bestimme für jeden Bruch den Faktor, der seinen Nenner auf ${denominator} bringt. Multipliziere Zähler und Nenner mit diesem Faktor.`,
        worked: conversionLines,
      } : current);
    }
  }
  return { ...task, steps };
}

function improveBruchZahlenstrahlAblesen(task: DraftTask, level: number): DraftTask {
  const step = task.steps[0];
  const line = step?.content.find((node) => isObj(node) && node.t === "numberline");
  if (!step || !isObj(line) || line.t !== "numberline" || !isObj(line.line) || !Array.isArray(line.marks)) return task;
  const lineStep = typeof line.line.step === "number" ? line.line.step : 1;
  if (!(lineStep > 0)) return task;
  const denominator = Math.round(1 / lineStep);
  const points = (line.marks as Obj[]).map((mark) => ({
    label: typeof mark.label === "string" ? mark.label : "Punkt",
    numerator: Math.round(Number(mark.value) / lineStep),
    denominator,
  }));
  const textNodes = step.content.filter((node) => isObj(node) && node.t === "text");
  if (textNodes.length !== points.length) return task;
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const worked: WorkedLine[] = [];
  type PointWork = { label: string; numerator: number; denominator: number; row: number; reduceRow: number; mixedRow: number; reducedN: number; reducedD: number; whole: number; remainder: number };
  const pointRows: PointWork[] = points.map((point) => {
    const g = gcd(point.numerator, point.denominator);
    const reducedN = point.numerator / g;
    const reducedD = point.denominator / g;
    const whole = Math.floor(point.numerator / point.denominator);
    const remainder = point.numerator % point.denominator;
    if (level === 1) {
      const row = worked.length;
      worked.push({
        title: `Punkt ${point.label} ab 0 zählen`,
        text: `Der Punkt ${point.label} liegt ${point.numerator} ${point.numerator === 1 ? "Schritt" : "gleich große Schritte"} rechts von 0. Ein Ganzes umfasst ${point.denominator} Schritte.`,
        calc: [`${point.label} = ${point.numerator}/${point.denominator}`],
      });
      return { ...point, row, reduceRow: row, mixedRow: row, reducedN, reducedD, whole, remainder };
    }
    if (level === 2) {
      const countRow = worked.length;
      worked.push({
        title: `Punkt ${point.label}: Schritte zählen`,
        text: `Ein Schritt entspricht 1/${point.denominator}. Der Punkt ${point.label} liegt ${point.numerator} Schritte ab 0.`,
        calc: [`${point.label} = ${point.numerator}/${point.denominator}`],
      });
      const reduceRow = worked.length;
      worked.push({
        title: `Punkt ${point.label}: vollständig kürzen`,
        text: `Kürze Zähler und Nenner mit dem größten gemeinsamen Teiler ${g}.`,
        calc: [`${point.numerator} : ${g} = ${reducedN}`, `${point.denominator} : ${g} = ${reducedD}`, `${point.numerator}/${point.denominator} = ${reducedN}/${reducedD}`],
      });
      return { ...point, row: countRow, reduceRow, mixedRow: reduceRow, reducedN, reducedD, whole, remainder };
    }
    const improperRow = worked.length;
    worked.push({
      title: `Punkt ${point.label} als unechten Bruch`,
      text: `Zähle alle Schritte ab 0. Die ${point.numerator} Schritte stehen im Zähler; ein Ganzes enthält ${point.denominator} Schritte.`,
      calc: [`${point.label} = ${point.numerator}/${point.denominator}`],
    });
    const mixedRow = worked.length;
    worked.push({
      title: `Punkt ${point.label} als gemischte Zahl`,
      text: `${point.numerator} Schritte enthalten ${whole} ${whole === 1 ? "ganze Strecke" : "ganze Strecken"} und ${remainder === 1 ? "einen weiteren Schritt" : `${remainder} weitere Schritte`}.`,
      calc: [`${point.numerator} = ${whole} · ${point.denominator} + ${remainder}`, `${point.numerator}/${point.denominator} = ${whole} ${remainder}/${point.denominator}`],
    });
    return { ...point, row: improperRow, reduceRow: improperRow, mixedRow, reducedN, reducedD, whole, remainder };
  });
  const makeMistakes = (original: unknown, point: PointWork, fieldIndex: number) => {
    const list = Array.isArray(original) ? original : [];
    const target = level === 1
      ? fieldIndex === 0 ? point.numerator : point.denominator
      : level === 2
        ? fieldIndex === 0 ? point.numerator : fieldIndex === 1 ? point.reducedN : point.reducedD
        : fieldIndex === 0 ? point.numerator : fieldIndex === 1 ? point.denominator
          : fieldIndex === 2 ? point.whole : fieldIndex === 3 ? point.remainder : point.denominator;
    const row = level === 1 ? point.row
      : level === 2 ? fieldIndex === 0 ? point.row : point.reduceRow
        : fieldIndex <= 1 ? point.row : point.mixedRow;
    return list.map((raw) => {
      if (!isObj(raw) || typeof raw.value !== "number") return raw;
      let message: string;
      let why: string;
      let tag: string;
      let next: string;
      let rule: string;
      const pairedValue = level === 1
        ? fieldIndex === 0 ? point.denominator : point.numerator
        : level === 2
          ? fieldIndex === 1 ? point.reducedD : fieldIndex === 2 ? point.reducedN : undefined
          : fieldIndex === 0 ? point.denominator : fieldIndex === 1 ? point.numerator : fieldIndex === 3 ? point.denominator : fieldIndex === 4 ? point.remainder : undefined;
      const swapped = pairedValue !== undefined && raw.value === pairedValue;
      const denominatorField = level === 1
        ? fieldIndex === 1
        : level === 2
          ? fieldIndex === 2
          : fieldIndex === 1 || fieldIndex === 4;
      if (swapped && Math.abs(raw.value - target) === 1) {
        if (level === 2 && fieldIndex === 1) {
          message = "Die Zahl entspricht dem gekürzten Nenner und steht daher vermutlich im Zählerfeld. Teile Zähler und Nenner durch denselben größten gemeinsamen Teiler und ordne beide Ergebnisse den passenden Feldern zu.";
          why = "Dieses Feld fragt nach dem Zähler des vollständig gekürzten Bruchs. Ein Wert, der dem gekürzten Nenner entspricht, gehört ins Nennerfeld.";
          tag = "Gekürzten Zähler prüfen";
          next = "Teile ursprünglichen Zähler und Nenner durch denselben größten gemeinsamen Teiler und prüfe, welches Ergebnis in dieses Feld gehört.";
          rule = "Beim Kürzen werden Zähler und Nenner durch denselben größten gemeinsamen Teiler geteilt.";
        } else if (level === 2 && fieldIndex === 2) {
          message = "Die Zahl entspricht dem gekürzten Zähler und steht daher vermutlich im Nennerfeld. Teile Zähler und Nenner durch denselben größten gemeinsamen Teiler und ordne beide Ergebnisse den passenden Feldern zu.";
          why = "Dieses Feld fragt nach dem Nenner des vollständig gekürzten Bruchs; ein Ergebnis aus einem anderen Bruchfeld passt hier nicht automatisch.";
          tag = "Gekürzten Nenner prüfen";
          next = "Teile ursprünglichen Zähler und Nenner durch denselben größten gemeinsamen Teiler und prüfe, welches Ergebnis in dieses Feld gehört.";
          rule = "Beim Kürzen werden Zähler und Nenner durch denselben größten gemeinsamen Teiler geteilt.";
        } else if (level === 1 && fieldIndex === 0) {
          message = "Diese Zahl kann der Nenner statt der Schrittzahl sein oder eine Schrittzahl um eins daneben. Zähle die Schritte vom Nullpunkt bis zum Punkt.";
          why = "Der Zähler zählt die Schritte bis zum Punkt; der Nenner zählt die Schritte eines ganzen Abschnitts von 0 bis 1.";
          tag = "Zähler und Schritte prüfen";
          next = "Prüfe, ob das Feld den Zähler oder die Abschnitte eines ganzen Bereichs verlangt, und zähle dann ab 0.";
          rule = "Der Zähler zählt Schritte bis zum Punkt; der Nenner zählt Schritte in einem Ganzen.";
        } else if (level === 1 && fieldIndex === 1) {
          message = "Diese Zahl kann der Zähler statt der Abschnittszahl sein oder die Zahl der Abschnitte um eins daneben. Zähle die Zwischenräume von 0 bis 1.";
          why = "Der Nenner zählt die Abschnitte im Ganzen; der Zähler zählt nur die Abschnitte bis zum markierten Punkt.";
          tag = "Nenner und Abschnitte prüfen";
          next = "Bestimme den Nenner durch Zählen der Zwischenräume von 0 bis 1 und nicht der Schritte bis zum Punkt.";
          rule = "Der Nenner gibt die gleich großen Abschnitte eines Ganzen an.";
        } else if (level === 3 && fieldIndex === 0) {
          message = "Diese Zahl kann der Nenner statt der Gesamtschrittzahl sein oder einen Schritt danebenliegen. Zähle alle Abschnitte ab 0 bis zum Buchstaben.";
          why = "Der unechte Zähler zählt alle Schritte ab 0; der Nenner zählt nur die Schritte eines Ganzen.";
          tag = "Gesamtschritte prüfen";
          next = "Zähle alle Schritte ab 0 für den unechten Zähler und halte sie von der Schrittzahl eines Ganzen getrennt.";
          rule = "Der Zähler des unechten Bruchs zählt alle Schritte ab 0.";
        } else if (level === 3 && fieldIndex === 1) {
          message = "Diese Zahl kann der Zähler statt der Schrittzahl eines Ganzen sein oder um einen Schritt abweichen. Zähle nur die Abschnitte von 0 bis 1.";
          why = "Der Nenner beschreibt eine ganze Strecke, während der Zähler alle Schritte bis zum markierten Punkt zählt.";
          tag = "Schrittweite eines Ganzen prüfen";
          next = "Bestimme die Schrittzahl innerhalb einer Strecke von 0 bis 1, nicht die Gesamtschrittzahl bis zum Punkt.";
          rule = "Der Nenner zählt die Schritte eines Ganzen.";
        } else if (level === 3 && fieldIndex === 3) {
          message = "Diese Zahl kann der Nenner statt des Rests sein oder einen Schritt danebenliegen. Bestimme die Schritte nach der letzten ganzen Strecke.";
          why = "Der Restzähler enthält nur die Schritte, die nach den vollständigen Nenner-Gruppen übrig sind.";
          tag = "Rest und Nenner prüfen";
          next = "Ziehe die vollständigen ganzen Strecken von der Gesamtschrittzahl ab.";
          rule = "Der Restzähler entsteht nach Abzug der vollständigen Nenner-Gruppen.";
        } else {
          message = "Diese Zahl kann der Bruchzähler statt des Nenners sein oder einen Schritt danebenliegen. Prüfe die Schrittweite innerhalb eines Ganzen.";
          why = "Der Nenner zählt Abschnitte in einem Ganzen; die anderen Bruchfelder zählen Schritte bis zum Punkt oder den Rest.";
          tag = "Nenner und Bruchteil prüfen";
          next = "Prüfe, ob das Feld die Schrittweite eines Ganzen oder die Zahl eines anderen Bruchfeldes verlangt.";
          rule = "Der Nenner zählt die gleich großen Abschnitte eines Ganzen.";
        }
      } else if (swapped) {
        message = "Zähler und Nenner sind vertauscht. Der Zähler steht oben, der Nenner unten.";
        why = "Der Zähler zählt die Schritte bis zum Punkt; der Nenner gibt die Abschnitte eines Ganzen an.";
        tag = "Zähler und Nenner vertauscht";
        next = "Lies am Bruch ab, welche Zahl die Schritte bis zum Punkt zählt und welche ein Ganzes beschreibt.";
        rule = "Der Zähler zählt die betrachteten Schritte; der Nenner zählt alle gleich großen Schritte eines Ganzen.";
      } else if (level === 1 && denominatorField) {
        message = raw.value < target ? "Zähle die Abschnitte zwischen 0 und 1, nicht nur die Striche am Zahlenstrahl." : "Prüfe noch einmal, wie viele gleich große Abschnitte von 0 bis 1 reichen.";
        why = "Der Nenner zählt die Abschnitte in einem Ganzen; die Striche begrenzen diese Abschnitte.";
        tag = "Abschnitte statt Striche";
        next = "Zähle die Zwischenräume von 0 bis 1 und bestimme daraus den Nenner.";
        rule = "Der Nenner gibt an, in wie viele gleich große Abschnitte ein Ganzes geteilt ist.";
      } else if (level === 3 && fieldIndex === 1) {
        message = "Der Zahlenstrahl geht über 1 hinaus, aber der Nenner beschreibt nur die Abschnitte in einem Ganzen.";
        why = "Ein Ganzes ist die Strecke von einer ganzen Zahl bis zur nächsten ganzen Zahl.";
        tag = "Ganze Strecke als Nenner";
        next = "Bestimme die Schrittweite innerhalb einer Strecke von 0 bis 1 und zähle nicht die ganze Länge des Strahls.";
        rule = "Der Nenner zählt die gleich großen Abschnitte eines Ganzen, nicht die Abschnitte bis zum dargestellten Endpunkt.";
      } else if (level === 2 && fieldIndex > 0) {
        message = "Der Bruch ist noch nicht vollständig gekürzt. Teile Zähler und Nenner durch denselben größten gemeinsamen Teiler.";
        why = "Ein vollständig gekürzter Bruch hat keinen gemeinsamen Teiler von Zähler und Nenner mehr außer 1.";
        tag = "Nicht vollständig gekürzt";
        next = "Bestimme den größten gemeinsamen Teiler und teile Zähler und Nenner durch dieselbe Zahl.";
        rule = "Beim Kürzen werden Zähler und Nenner durch denselben gemeinsamen Teiler geteilt.";
      } else if (level === 3 && (fieldIndex === 2 || fieldIndex === 3) && raw.value === point.numerator) {
        message = fieldIndex === 2 ? "Der unechte Zähler ist noch nicht die Anzahl ganzer Strecken." : "Im Bruchteil stehen nur die Schritte nach der letzten ganzen Strecke.";
        why = fieldIndex === 2 ? "Für die ganze Zahl musst du die vollständigen Gruppen von Nenner-Schritten zählen." : "Beim Zähler des Bruchteils zählen nur die übrigen Schritte nach den ganzen Strecken.";
        tag = fieldIndex === 2 ? "Zähler als Ganzes" : "Schritte nach dem Ganzen";
        next = "Gruppiere die Schritte in vollständige Nenner-Gruppen und bestimme dann den Rest.";
        rule = "Eine gemischte Zahl besteht aus ganzen Gruppen und einem Restbruch.";
      } else if (level === 3 && fieldIndex === 4) {
        message = "Prüfe den Nenner des Bruchteils: Er zählt die gleich großen Abschnitte eines Ganzen.";
        why = "Beim Umwandeln bleibt die Schrittweite eines Ganzen gleich; nur die Zahl der ganzen Strecken und der Rest ändern sich.";
        tag = "Nenner prüfen";
        next = "Nutze für den Restbruch dieselbe Schrittweite wie für den unechten Bruch.";
        rule = "Der Nenner beschreibt die Schrittweite eines Ganzen.";
      } else {
        const remainderInstead = level === 3 && fieldIndex === 0 && raw.value === point.remainder;
        const over = raw.value > target;
        if (level === 1 && fieldIndex === 1) {
          message = raw.value < target ? "Der Nenner ist zu klein: Zähle die Abschnitte zwischen 0 und 1, nicht nur die Striche." : "Der Nenner ist zu groß: Zähle noch einmal die Abschnitte zwischen 0 und 1.";
          why = "Der Nenner gibt an, in wie viele gleich große Abschnitte das Ganze von 0 bis 1 geteilt ist.";
          tag = "Abschnitte im Ganzen zählen";
          next = "Zähle die Zwischenräume von 0 bis 1; diese Anzahl ist der Nenner.";
          rule = "Der Nenner zählt gleich große Abschnitte eines Ganzen.";
        } else if (level === 3 && fieldIndex === 1) {
          message = "Der Nenner zählt die Schritte in einem Ganzen, nicht alle Schritte bis zum markierten Punkt.";
          why = "Jede Strecke zwischen zwei benachbarten ganzen Zahlen enthält dieselbe Zahl von Abschnitten.";
          tag = "Nenner einer ganzen Strecke";
          next = "Zähle die kleinen Abschnitte nur von 0 bis 1, um den Nenner zu bestimmen.";
          rule = "Der Nenner zählt die Abschnitte eines Ganzen.";
        } else if (level === 3 && fieldIndex === 2) {
          message = over ? "Die ganze Zahl ist zu groß. Zähle nur vollständige Gruppen mit je einem Nenner an Schritten." : "Die ganze Zahl ist zu klein. Zähle, wie viele vollständige Nenner-Gruppen in den Schritten liegen.";
          why = "Der ganzzahlige Teil zählt vollständige Strecken von einer ganzen Zahl zur nächsten.";
          tag = "Ganze Strecken zählen";
          next = "Teile die Gesamtschritte in Gruppen der Größe des Nenners und zähle die vollständigen Gruppen.";
          rule = "Der ganzzahlige Teil ist der Quotient bei der Division der Gesamtschritte durch den Nenner.";
        } else if (level === 3 && fieldIndex === 3) {
          message = over ? "Der Restzähler ist zu groß: Er muss kleiner als der Nenner sein." : "Der Restzähler ist zu klein. Zähle die Schritte nach der letzten vollständigen Strecke.";
          why = "Der Rest zählt nur die Schritte, die nach den vollständigen Ganzen übrig bleiben.";
          tag = "Restschritte zählen";
          next = "Ziehe von den Gesamtschritten die vollständigen Nenner-Gruppen ab.";
          rule = "Der Restzähler ist der Rest der Division Gesamtschritte durch Nenner.";
        } else {
          message = remainderInstead
            ? "Der Zähler des unechten Bruchs zählt alle Schritte ab 0, nicht nur den Rest nach dem letzten Ganzen."
            : over ? "Der Zähler ist zu groß. Zähle die Abschnitte vom Nullpunkt bis zum Buchstaben noch einmal." : "Der Zähler ist zu klein. Zähle die Abschnitte vom Nullpunkt bis zum Buchstaben noch einmal.";
          why = "Der Zähler gibt an, wie viele gleich große Schritte ab 0 bis zum markierten Punkt reichen.";
          tag = remainderInstead ? "Rest statt Gesamtschritte" : over ? "Zähler zu groß" : "Zähler zu klein";
          next = "Beginne bei 0 und zähle jeden Abschnitt bis zum Buchstaben genau einmal.";
          rule = "Der Zähler zählt die Schritte ab 0; der Nenner gibt die Schrittweite eines Ganzen an.";
        }
      }
      return {
        ...raw,
        message,
        why,
        tag,
        rule,
        next,
        row,
        short: level === 1
          ? "Zähle die Abschnitte zwischen 0 und 1 und danach die Schritte bis zum Punkt."
          : level === 2
            ? "Zähle die Schritte ab 0 und kürze den Bruch vollständig."
            : "Zähle ganze Strecken und Restschritte ab 0 getrennt.",
      };
    });
  };
  let textIndex = 0;
  const content = step.content.map((node) => {
    if (!isObj(node) || node.t !== "text") return node as Content;
    const point = pointRows[textIndex++];
    let fieldIndex = 0;
    return mapObjects(node, (object) => {
      if (object.gap !== "number") return object;
      const index = fieldIndex++;
      return { ...object, mistakes: makeMistakes(object.mistakes, point, index) };
    }) as Content;
  });
  const allPointsExplanation = pointRows.map((point) => level === 1
    ? `${point.label}: ${point.numerator} von ${point.denominator} Abschnitten, also ${point.numerator}/${point.denominator}.`
    : level === 2
      ? `${point.label}: ${point.numerator}/${point.denominator} = ${point.reducedN}/${point.reducedD} (durch ${gcd(point.numerator, point.denominator)} gekürzt).`
      : `${point.label}: ${point.numerator}/${point.denominator} = ${point.whole} ${point.remainder}/${point.denominator}.`).join("\n");
  const hint = level === 1
    ? "Ein Nenner zählt die gleich großen Abschnitte von 0 bis 1. Zähle vom Nullpunkt bis zum Buchstaben die Schritte; diese Anzahl ist der Zähler."
    : level === 2
      ? `Ein Schritt ist 1/${denominator}. Zähle die Schritte bis zum Punkt und kürze dann den Bruch.`
      : "Zähle zuerst alle Schritte ab 0 für den unechten Bruch. Teile die Schritte anschließend in ganze Nenner-Gruppen und den Rest für die gemischte Zahl auf.";
  return {
    ...task,
    steps: task.steps.map((current, index) => index === 0 ? {
      ...current,
      content,
      hint,
      explanation: allPointsExplanation,
      worked,
  } : current),
  };
}

function improveBruchZahlenstrahlEintragen(task: DraftTask, level: number): DraftTask {
  const current = task.steps[0];
  if (!current) return task;
  const entries: { index: number; node: Obj; line: Obj; point: Obj; fraction: { numerator: number; denominator: number; whole?: number } }[] = [];
  current.content.forEach((node, index) => {
    if (!isObj(node) || node.t !== "numberline" || !isObj(node.line) || !isObj(node.point) || node.point.gap !== "point") return;
    const fraction = index > 0 ? readFraction(current.content[index - 1]) : undefined;
    if (fraction) entries.push({ index, node, line: node.line, point: node.point, fraction });
  });
  if (entries.length === 0) return task;

  const worked: WorkedLine[] = [];
  const content = current.content.map((node, contentIndex) => {
    const entry = entries.find((candidate) => candidate.index === contentIndex);
    if (!entry || !isObj(node) || node.t !== "numberline" || !isObj(node.line) || !isObj(node.point)) return node;
    const start = typeof entry.line.start === "number" ? entry.line.start : 0;
    const end = typeof entry.line.end === "number" ? entry.line.end : 1;
    const tick = typeof entry.line.step === "number" ? entry.line.step : 0;
    const answer = typeof entry.point.answer === "number" ? entry.point.answer : NaN;
    const tolerance = typeof entry.point.tolerance === "number" ? entry.point.tolerance : 0;
    if (!(tick > 0) || !Number.isFinite(answer)) return node;
    const pointNumber = entries.findIndex((candidate) => candidate.index === contentIndex);
    const { numerator, denominator, whole } = entry.fraction;
    const improperNumerator = whole === undefined ? numerator : whole * denominator + numerator;
    const gridDenominator = Math.round(1 / tick);
    const stepsFromZero = Math.round((answer - start) / tick);
    const scale = gridDenominator / denominator;
    const gridNumerator = improperNumerator * scale;
    const originalLabel = whole === undefined ? `${numerator}/${denominator}` : `${whole} ${numerator}/${denominator}`;
    // ohne Bruchmultiplikation („· 2/2“) und ohne Leerzeilen wie „1/2 = 1/2“
    const expanded = scale === 1 ? "" : ` = ${gridNumerator}/${gridDenominator}`;
    const calc = level === 1
      ? [stepsFromZero === numerator && gridDenominator === denominator ? `${originalLabel}: ${numerator} von ${denominator} Teilen` : `${originalLabel} = ${stepsFromZero}/${gridDenominator}`]
      : level === 2
        ? [`${numerator}/${denominator} = ${gridNumerator}/${gridDenominator} (erweitert mit ${scale})`]
        : whole !== undefined
          ? [`${originalLabel} = ${improperNumerator}/${denominator}${expanded}`]
          : [`${numerator}/${denominator}${expanded}${gridNumerator >= gridDenominator ? ` = ${Math.floor(gridNumerator / gridDenominator)} ${gridNumerator % gridDenominator}/${gridDenominator}` : ""}`];
    const pointRow = pointNumber * 2;
    worked.push({
      title: `Markierung ${pointNumber + 1}: Bruchwert bestimmen`,
      text: level === 1
        ? `Der Zähler ${numerator} gibt die betrachteten Teile an; der Nenner ${denominator} gibt alle gleich großen Teile eines Ganzen an.`
        : level === 2
          ? `Der Zahlenstrahl hat den Nenner ${gridDenominator}. Erweitere den Bruch mit ${scale}, damit sein Nenner zur Schrittweite passt.`
          : whole !== undefined
            ? `Schreibe zuerst die gemischte Zahl als unechten Bruch (${whole} · ${denominator} + ${numerator} = ${improperNumerator})${scale === 1 ? "" : ` und erweitere dann mit ${scale} auf den Nenner ${gridDenominator}`}.`
            : `Schreibe den unechten Bruch so, dass der Nenner zur Schrittweite ${gridDenominator} passt.` ,
      calc: [calc[0]],
    });
    worked.push({
      title: `Markierung ${pointNumber + 1}: Schritte ab 0 zählen`,
      text: `Ein Schritt ist 1/${gridDenominator}. Zähle ${stepsFromZero} ${stepsFromZero === 1 ? "Schritt" : "Schritte"} vom Nullpunkt bis zur passenden Stelle.`,
      calc: [`${stepsFromZero} ${stepsFromZero === 1 ? "Schritt" : "Schritte"} zu je 1/${gridDenominator} ab 0`],
    });
    const mistakeValues: Obj[] = Array.isArray(entry.point.mistakes) ? (entry.point.mistakes as Obj[]) : [];
    const count = Math.round((end - start) / tick);
    for (let tickIndex = 0; tickIndex <= count; tickIndex++) {
      const value = start + tickIndex * tick;
      if (Math.abs(value - answer) <= tolerance + 1e-9 || mistakeValues.some((item) => typeof item.value === "number" && Math.abs(item.value - value) <= tolerance + 1e-9)) continue;
      const distance = Math.abs(Math.round((value - answer) / tick));
      const direction = value < answer ? "links" : "rechts";
      mistakeValues.push({
        value,
        message: `Dein Punkt liegt ${distance} ${distance === 1 ? "Schritt" : "Schritte"} ${direction} von der gesuchten Stelle. Zähle die Abschnitte vom Nullpunkt aus.`,
        why: `Jeder Abschnitt auf diesem Zahlenstrahl entspricht 1/${gridDenominator} eines Ganzen. Die Bruchzahl bestimmt, wie viele dieser Abschnitte ab 0 gezählt werden.`,
        tag: `Punkt ${distance} ${distance === 1 ? "Schritt" : "Schritte"} ${direction}`,
        rule: "Zähle die gleich großen Abschnitte vom Nullpunkt bis zur gesuchten Zahl.",
        next: "Lies den Bruch ab und bestimme zuerst, wie viele Abschnitte ab 0 dazugehören.",
        row: pointRow + 1,
        short: "Vergleiche den gesetzten Punkt mit der Schrittweite und zähle vom Nullpunkt aus.",
      });
    }
    return { ...node, point: { ...entry.point, mistakes: mistakeValues } } as unknown as Content;
  });
  const hint = level === 1
    ? "Zähle die gleich großen Abschnitte vom Nullpunkt bis zum Bruch. Der Zähler gibt die Schrittzahl an; der Nenner gibt die Schrittzahl für ein Ganzes an."
    : level === 2
      ? "Erweitere jeden Bruch auf den Nenner, der zur Schrittweite des Zahlenstrahls gehört. Der erweiterte Zähler sagt, wie viele Schritte du ab 0 gehst."
      : "Wandle gemischte Zahlen zuerst in unechte Brüche um. Bringe die Brüche auf den Nenner der Schrittweite und zähle die Schritte vom Nullpunkt aus.";
  return {
    ...task,
    steps: task.steps.map((step, index) => index === 0 ? {
      ...step,
      content,
      hint,
      explanation: worked.map((line) => line.calc?.join("; ") ?? line.text).join("\n"),
      worked,
    } : step),
  };
}

function improveBruchVergleichBenchmark(task: DraftTask, level: number): DraftTask {
  const comparison = (left: { numerator: number; denominator: number }, right: { numerator: number; denominator: number }) =>
    Math.sign(left.numerator * right.denominator - right.numerator * left.denominator);
  const relationText = (value: number) => value < 0 ? "<" : value > 0 ? ">" : "=";
  const steps = [...task.steps];
  if (level === 1) {
    const table = steps[0]?.content.find((node) => isObj(node) && node.t === "table");
    if (!steps[0] || !isObj(table) || !Array.isArray(table.rows)) return task;
    const rows = table.rows as unknown[];
    const worked: WorkedLine[] = [];
    const contentRows = rows.map((rawRow, index) => {
      if (!Array.isArray(rawRow) || rawRow.length < 2) return rawRow;
      const fraction = readFraction(rawRow[0]);
      if (!fraction) return rawRow;
      const { numerator, denominator } = fraction;
      const zone = 2 * numerator < denominator ? 0 : numerator < denominator ? 1 : 2;
      const explanation = zone === 0
        ? `Verdopple den Zähler: 2 · ${numerator} = ${2 * numerator} < ${denominator}. Daher liegt ${numerator}/${denominator} unter 1/2.`
        : zone === 1
          ? `${numerator} < ${denominator}, aber 2 · ${numerator} = ${2 * numerator} > ${denominator}. Daher liegt ${numerator}/${denominator} zwischen 1/2 und 1.`
          : `${numerator} > ${denominator}. Daher ist ${numerator}/${denominator} größer als 1.`;
      worked.push({
        title: `Bruch ${index + 1} einordnen`,
        text: zone === 2
          ? "Vergleiche Zähler und Nenner, um zu prüfen, ob der Bruch größer als ein Ganzes ist."
          : "Verdopple den Zähler für den Vergleich mit 1/2 und prüfe zusätzlich, ob der Bruch kleiner als 1 ist.",
        calc: [explanation],
      });
      const nextRow = rawRow.map((cell) => mapObjects(cell, (object) => {
        if (object.gap !== "select" || !Array.isArray(object.options) || typeof object.answer !== "number") return object;
        const options = object.options as string[];
        const mistakes = Array.isArray(object.mistakes) ? object.mistakes : [];
        return {
          ...object,
          mistakes: mistakes.map((raw) => {
            if (!isObj(raw) || typeof raw.option !== "number") return raw;
            const selected = options[raw.option] ?? "diese Einordnung";
            const criterion = raw.option === 0
              ? "Prüfe, ob das Doppelte des Zählers wirklich kleiner als der Nenner ist."
              : raw.option === 1
                ? "Für diese Einordnung muss der Bruch größer als 1/2 und zugleich kleiner als 1 sein. Prüfe beide Vergleiche."
                : "Prüfe, ob der Zähler größer als der Nenner ist; nur dann liegt der Bruch über 1.";
            return {
              ...raw,
              message: `„${selected}“: ${criterion}`,
              why: `Diese Einordnung folgt aus dem Vergleich von ${numerator}/${denominator} mit 1/2 und 1.`,
              tag: `Einordnung „${selected}“ prüfen`,
              rule: "Unter 1/2 gilt 2·Zähler < Nenner; zwischen 1/2 und 1 gilt 2·Zähler > Nenner und Zähler < Nenner; über 1 gilt Zähler > Nenner.",
              next: criterion,
              row: index,
              short: `Prüfe bei ${numerator}/${denominator} die Grenze der gewählten Einordnung.`,
            };
          }),
        };
      }) as Content);
      return nextRow;
    });
    const content = steps[0].content.map((node) => isObj(node) && node.t === "table" ? { ...node, rows: contentRows } as Content : node);
    const firstBenchmark = collectFractions(steps[0].content)[0];
    steps[0] = {
      ...steps[0],
      content,
      hint: firstBenchmark
        ? `Vergleiche ${firstBenchmark.numerator}/${firstBenchmark.denominator} mit 1/2: Verdopple den Zähler und vergleiche mit dem Nenner.`
        : "Vergleiche jeden Bruch mit 1/2: Verdopple den Zähler und vergleiche mit dem Nenner.",
      explanation: worked.map((line) => line.calc?.[0] ?? line.text).join("\n"),
      worked,
    };
    return { ...task, steps };
  }

  const compareIndex = level === 3 ? 1 : 0;
  const compareStep = steps[compareIndex];
  if (!compareStep) return task;
  const compareWorked: WorkedLine[] = [];
  const compareContent = compareStep.content.map((node, index) => {
    const fractions = collectFractions(node);
    if (fractions.length < 2) return node;
    const [left, right] = fractions;
    const relation = comparison(left, right);
    const sign = relationText(relation);
    let calc: string;
    if (level === 2) {
      const leftTwice = left.numerator * 2;
      const rightTwice = right.numerator * 2;
      calc = `${left.numerator}/${left.denominator}: 2·${left.numerator} ${leftTwice < left.denominator ? "<" : ">"} ${left.denominator}, also ${left.numerator}/${left.denominator} ${leftTwice < left.denominator ? "<" : ">"} 1/2; ${right.numerator}/${right.denominator}: 2·${right.numerator} ${rightTwice < right.denominator ? "<" : ">"} ${right.denominator}, also ${right.numerator}/${right.denominator} ${rightTwice < right.denominator ? "<" : ">"} 1/2; daher ${left.numerator}/${left.denominator} ${sign} ${right.numerator}/${right.denominator}.`;
    } else {
      const missingLeft = left.denominator - left.numerator;
      const missingRight = right.denominator - right.numerator;
      const missingRelation = relationText(comparison({ numerator: missingLeft, denominator: left.denominator }, { numerator: missingRight, denominator: right.denominator }));
      calc = `Bis 1 fehlen ${missingLeft}/${left.denominator} und ${missingRight}/${right.denominator}. ${missingLeft}/${left.denominator} ${missingRelation} ${missingRight}/${right.denominator}; der Bruch mit dem kleineren fehlenden Anteil ist größer. Daher ${left.numerator}/${left.denominator} ${sign} ${right.numerator}/${right.denominator}.`;
    }
    compareWorked.push({
      title: `Vergleich ${index + 1}`,
      text: level === 2
        ? "Vergleiche beide Brüche mit 1/2: Der Bruch unter 1/2 ist kleiner als der Bruch über 1/2."
        : "Vergleiche die fehlenden Anteile bis 1. Der kleinere fehlende Anteil gehört zum größeren Bruch.",
      calc: [calc],
    });
    return mapObjects(node, (object) => {
      if (object.gap !== "select" || !Array.isArray(object.options) || typeof object.answer !== "number") return object;
      const options = object.options as string[];
      const mistakes = Array.isArray(object.mistakes) ? object.mistakes : [];
      return {
        ...object,
        options: options.filter((option) => option !== "="),
        mistakes: mistakes.flatMap((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number") return [];
          const selected = options[raw.option];
          if (!selected || selected === "=") return [];
          return [{
            ...raw,
            message: level === 2
              ? "Verdopple bei beiden Brüchen den Zähler. Vergleiche jedes Ergebnis mit seinem Nenner und ordne dann die Brüche."
              : "Bestimme für beide Brüche, welcher Anteil bis 1 fehlt. Vergleiche diese fehlenden Anteile und beachte: weniger Fehlendes bedeutet einen größeren Bruch.",
            why: level === 2
              ? "Die beiden Brüche liegen auf verschiedenen Seiten von 1/2. Der Vergleich mit 1/2 gibt die Reihenfolge an."
              : "Jeder Bruch und sein fehlender Anteil ergeben zusammen 1; ein kleinerer fehlender Anteil bedeutet daher einen größeren Bruch.",
            tag: "Vergleichsweg prüfen",
            rule: level === 2
              ? "Ein Bruch unter 1/2 ist kleiner als ein Bruch über 1/2."
              : "Bei zwei Brüchen unter 1 ist der mit dem kleineren Ergänzungsanteil der größere Bruch.",
            next: level === 2
              ? "Vergleiche beide Zähler jeweils mit der Hälfte des Nenners, indem du den Zähler verdoppelst."
              : "Schreibe für jeden Bruch auf, was bis 1 fehlt, und vergleiche dann die Ergänzungsanteile.",
            row: index,
            short: level === 2
              ? "Vergleiche beide Brüche mit 1/2, indem du die Zähler verdoppelst."
              : "Vergleiche die fehlenden Anteile bis 1; weniger Fehlendes bedeutet größer.",
          }];
        }),
      };
    }) as Content;
  });
  compareStep.content = compareContent;
  compareStep.instruction = compareStep.instruction.replace("<, > oder =", "< oder >");
  const compareFractions = collectFractions(compareStep.content);
  const comparePair = compareFractions.length >= 2
    ? `${compareFractions[0]!.numerator}/${compareFractions[0]!.denominator} und ${compareFractions[1]!.numerator}/${compareFractions[1]!.denominator}`
    : "den beiden Brüchen";
  compareStep.hint = level === 2
    ? "Vergleiche beide Brüche mit 1/2: Verdopple jeweils den Zähler und vergleiche das Ergebnis mit dem Nenner."
    : `Wie viel fehlt bei ${comparePair} bis 1? Vergleiche dann die fehlenden Anteile.`;
  compareStep.explanation = compareWorked.map((line) => line.calc?.[0] ?? line.text).join("\n");
  compareStep.worked = compareWorked;

  if (level === 2) return { ...task, steps };
  const completionStep = steps[0];
  if (!completionStep) return { ...task, steps };
  const completionWorked: WorkedLine[] = [];
  const completionContent = completionStep.content.map((node, index) => {
    const original = readFraction(node);
    if (!original) return node;
    const missing = original.denominator - original.numerator;
    completionWorked.push({
      title: `Ergänzung ${index + 1} berechnen`,
      text: `Das Ganze enthält ${original.denominator} gleich große Teile. ${original.numerator} davon sind schon vorhanden; berechne die übrigen Teile als Nenner minus Zähler.`,
      calc: [`${original.denominator} − ${original.numerator} = ${missing}`, `${original.numerator}/${original.denominator} + ${missing}/${original.denominator} = 1`],
    });
    let gapIndex = 0;
    return mapObjects(node, (object) => {
      if (object.gap !== "number") return object;
      const field = gapIndex++;
      const row = completionWorked.length - 1;
      const mistakes = Array.isArray(object.mistakes) ? object.mistakes : [];
      return {
        ...object,
        mistakes: mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.value !== "number") return raw;
          const swapped = raw.value === (field === 0 ? original.denominator : original.numerator);
          return {
            ...raw,
            message: field === 0
              ? swapped
                ? "Du hast Zähler und Nenner vertauscht. Gesucht ist, wie viele Teile bis zum Ganzen noch fehlen."
                : "Ziehe die bereits vorhandenen Teile vom Nenner ab, um die fehlenden Teile zu bestimmen."
              : "Der Ergänzungsbruch bezieht sich auf dasselbe Ganze. Deshalb bleibt sein Nenner gleich.",
            why: field === 0
              ? "Der Nenner gibt alle Teile im Ganzen an; der vorhandene Zähler gibt an, wie viele davon schon da sind."
              : "Beide Brüche teilen dasselbe Ganze in gleich große Teile. Beim Ergänzen ändert sich nur die Zahl der vorhandenen Teile.",
            tag: field === 0 ? swapped ? "Zähler und Nenner vertauscht" : "Fehlende Teile bestimmen" : "Nenner beibehalten",
            rule: field === 0
              ? "Fehlender Zähler = Nenner − vorhandener Zähler."
              : "Ergänzungsbruch und gegebener Bruch haben denselben Nenner.",
            next: field === 0
              ? "Ziehe die bereits vorhandenen Teile vom Ganzen ab, um die fehlenden Teile zu finden."
              : "Lies den Nenner des gegebenen Bruchs ab; der Ergänzungsbruch nutzt dieselbe Einteilung.",
            row,
            short: field === 0 ? "Bestimme die fehlenden Teile durch Nenner minus Zähler." : "Übernimm die Einteilung des Ganzen als Nenner.",
          };
        }),
      };
    }) as Content;
  });
  completionStep.content = completionContent;
  completionStep.hint = "Zähle, wie viele gleich große Teile bis zum Ganzen noch fehlen. Prüfe jede Lücke anhand ihrer Feldbezeichnung.";
  completionStep.explanation = completionWorked.map((line) => line.calc?.join("; ") ?? line.text).join("\n");
  completionStep.worked = completionWorked;
  return { ...task, steps };
}

function hasDuplicateGemischtComparison(task: DraftTask, level: number): boolean {
  const compareStep = task.steps[level === 3 ? 1 : 0];
  if (!compareStep) return false;
  const canonical = (fraction: { numerator: number; denominator: number; whole?: number }) => {
    const numerator = (fraction.whole ?? 0) * fraction.denominator + fraction.numerator;
    const divisor = gcdPositive(numerator, fraction.denominator);
    return `${numerator / divisor}/${fraction.denominator / divisor}`;
  };
  const seen = new Set<string>();
  for (const node of compareStep.content) {
    const fractions = collectFractions(node);
    if (fractions.length < 2) continue;
    const signature = fractions.slice(0, 2).map(canonical).sort().join("|");
    if (seen.has(signature)) return true;
    seen.add(signature);
  }
  return false;
}

function improveBruchVergleichGemischt(task: DraftTask, level: number): DraftTask {
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const lcm = (a: number, b: number) => a / gcd(a, b) * b;
  const improper = (fraction: { numerator: number; denominator: number; whole?: number }) => ({
    numerator: (fraction.whole ?? 0) * fraction.denominator + fraction.numerator,
    denominator: fraction.denominator,
  });
  const mixed = (fraction: { numerator: number; denominator: number; whole?: number }) => {
    const value = improper(fraction);
    return { whole: Math.floor(value.numerator / value.denominator), numerator: value.numerator % value.denominator, denominator: value.denominator };
  };
  const compare = (a: { numerator: number; denominator: number }, b: { numerator: number; denominator: number }) =>
    Math.sign(a.numerator * b.denominator - b.numerator * a.denominator);
  const sign = (value: number) => value < 0 ? "<" : value > 0 ? ">" : "=";
  const label = (fraction: { numerator: number; denominator: number; whole?: number }) => fraction.whole === undefined
    ? `${fraction.numerator}/${fraction.denominator}`
    : `${fraction.whole} ${fraction.numerator}/${fraction.denominator}`;
  const steps = [...task.steps];
  const compareIndex = level === 3 ? 1 : 0;
  const compareStep = steps[compareIndex];
  if (!compareStep) return task;
  const compareWorked: WorkedLine[] = [];
  const compareContent = compareStep.content.map((node, rowIndex) => {
    const fractions = collectFractions(node).slice(0, 2);
    if (fractions.length !== 2) return node;
    const [left, right] = fractions;
    const leftMixed = mixed(left);
    const rightMixed = mixed(right);
    const relation = compare(improper(left), improper(right));
    const common = lcm(left.denominator, right.denominator);
    const leftPart = leftMixed.numerator * (common / left.denominator);
    const rightPart = rightMixed.numerator * (common / right.denominator);
    const rowWorked: WorkedLine[] = [];
    if (level === 3) {
      const sameWhole = leftMixed.whole === rightMixed.whole;
      rowWorked.push({
        title: "Ganze Teile vergleichen",
        text: sameWhole
          ? `Beide Zahlen haben ${leftMixed.whole} Ganze. Deshalb entscheidet der Vergleich ihrer Bruchteile.`
          : `Vergleiche zuerst die ganzen Teile ${leftMixed.whole} und ${rightMixed.whole}. Bei verschiedenen ganzen Teilen entscheidet bereits dieser Vergleich.`,
        calc: [`${leftMixed.whole} ${sameWhole ? "=" : sign(leftMixed.whole - rightMixed.whole)} ${rightMixed.whole}`],
      });
      rowWorked.push({
        title: "Bruchteile vergleichen",
        text: sameWhole
          ? `Die Ganzen sind gleich. Erweitere beide Bruchteile auf den gemeinsamen Nenner ${common} und vergleiche dann ihre Zähler.`
          : "Die ganzen Teile sind verschieden; die Bruchteile können die Reihenfolge nicht umkehren, weil beide kleiner als 1 sind.",
        calc: sameWhole
          ? [`${leftMixed.numerator}/${left.denominator} = ${leftPart}/${common}`, `${rightMixed.numerator}/${right.denominator} = ${rightPart}/${common}`, `${leftPart} ${sign(leftPart - rightPart)} ${rightPart}; also ${label(left)} ${sign(relation)} ${label(right)}`]
          : [`${label(left)} ${sign(relation)} ${label(right)}`],
      });
    } else {
      const leftConversion = left.whole === undefined && left.numerator >= left.denominator
        ? `${label(left)} = ${leftMixed.whole} ${leftMixed.numerator}/${leftMixed.denominator}` : label(left);
      const rightConversion = right.whole === undefined && right.numerator >= right.denominator
        ? `${label(right)} = ${rightMixed.whole} ${rightMixed.numerator}/${rightMixed.denominator}` : label(right);
      const sameWhole = leftMixed.whole === rightMixed.whole;
      const conversionCalcs = [
        ...(leftConversion === label(left) ? [] : [leftConversion]),
        ...(rightConversion === label(right) ? [] : [rightConversion]),
      ];
      rowWorked.push({
        title: level === 1 ? "Zahlen als gemischte Zahlen lesen" : "Ganze Teile vergleichen",
        text: level === 1
          ? "Schreibe unechte Brüche als gemischte Zahlen. Vergleiche danach zuerst die ganzen Teile."
          : "Die ganzen Teile sind gleich. Für die Reihenfolge vergleiche deshalb die Bruchteile.",
        calc: conversionCalcs.length ? conversionCalcs : [`Ganze Teile: ${leftMixed.whole} und ${rightMixed.whole}`],
      });
      rowWorked.push({
        title: "Größe der Zahlen vergleichen",
        text: sameWhole
          ? `Bei gleichen Ganzen vergleiche die Bruchteile. Erweitere sie auf den gemeinsamen Nenner ${common}.`
          : `Die ganzen Teile ${leftMixed.whole} und ${rightMixed.whole} entscheiden schon über die Größe; ein Bruchteil ist jeweils kleiner als 1.`,
        calc: sameWhole
          ? [`${leftMixed.numerator}/${left.denominator} = ${leftPart}/${common}`, `${rightMixed.numerator}/${right.denominator} = ${rightPart}/${common}`, `${label(left)} ${sign(relation)} ${label(right)}`]
          : [`${label(left)} ${sign(relation)} ${label(right)}`],
      });
    }
    compareWorked.push(...rowWorked);
    return mapObjects(node, (object) => {
      if (object.gap !== "select" || !Array.isArray(object.options) || typeof object.answer !== "number") return object;
      const options = object.options as string[];
      const mistakes = Array.isArray(object.mistakes) ? object.mistakes : [];
      return {
        ...object,
        options: options.filter((option) => option !== "="),
        mistakes: mistakes.flatMap((raw) => {
          if (!isObj(raw) || typeof raw.option !== "number") return [];
          const selected = options[raw.option];
          if (!selected || selected === "=") return [];
          const next = level === 1
            ? "Wandle jeden unechten Bruch in eine gemischte Zahl um. Vergleiche erst die Ganzen und bei Gleichheit die Bruchteile."
            : level === 2
              ? `Die Ganzen sind gleich. Vergleiche die Bruchteile ${leftMixed.numerator}/${left.denominator} und ${rightMixed.numerator}/${right.denominator} mit einem gemeinsamen Nenner.`
              : "Vergleiche zuerst die ganzen Teile. Nur bei gleichen Ganzen musst du die Bruchteile gleichnamig machen.";
          return [{
            ...raw,
            message: `Prüfe das Vergleichszeichen: ${next}`,
            why: level === 2
              ? "Bei gleichen ganzen Teilen entscheidet die Größe der Bruchteile."
              : "Bei verschiedenen ganzen Teilen entscheidet dieser Teil; bei gleichen Ganzen entscheidet der Bruchteil.",
            tag: "Vergleichszeichen prüfen",
            rule: "Vergleiche zuerst die ganzen Teile und danach nur bei Gleichheit die Bruchteile.",
            next,
            row: level === 3 ? Math.min(rowIndex * 2 + (leftMixed.whole === rightMixed.whole ? 1 : 0), compareWorked.length - 1) : Math.min(rowIndex * 2 + 1, compareWorked.length - 1),
            short: level === 2
              ? "Vergleiche bei gleichen Ganzen die Bruchteile."
              : "Vergleiche zuerst die Ganzen und dann, falls nötig, die Bruchteile.",
          }];
        }),
      };
    }) as Content;
  });
  compareStep.content = compareContent;
  compareStep.instruction = compareStep.instruction.replace("<, > oder =", "< oder >");
  compareStep.hint = level === 1
    ? "Wandle unechte Brüche in gemischte Zahlen um. Vergleiche zuerst die ganzen Teile; bei gleichen Ganzen vergleiche die Bruchteile."
    : level === 2
      ? "Die ganzen Teile sind gleich. Erweitere die Bruchteile auf einen gemeinsamen Nenner und vergleiche ihre Zähler."
      : "Vergleiche zuerst die ganzen Teile. Wenn sie gleich sind, vergleiche die Bruchteile mit einem gemeinsamen Nenner.";
  compareStep.explanation = compareWorked.map((line) => line.calc?.join("; ") ?? line.text).join("\n");
  compareStep.worked = compareWorked;

  if (level < 3) return { ...task, steps };
  const conversionStep = steps[0];
  if (!conversionStep) return { ...task, steps };
  const conversionWorked: WorkedLine[] = [];
  const conversionContent = conversionStep.content.map((node, rowIndex) => {
    const fraction = readFraction(node);
    if (!fraction) return node;
    const whole = Math.floor(fraction.numerator / fraction.denominator);
    const remainder = fraction.numerator % fraction.denominator;
    conversionWorked.push({
      title: `Unechten Bruch ${rowIndex + 1} umwandeln`,
      text: `${fraction.denominator} passt ${whole}-mal in ${fraction.numerator}; der Rest ${remainder} bildet den Zähler des Bruchteils. Der Nenner bleibt ${fraction.denominator}.`,
      calc: [`${fraction.numerator} = ${whole} · ${fraction.denominator} + ${remainder}`, `${fraction.numerator}/${fraction.denominator} = ${whole} ${remainder}/${fraction.denominator}`],
    });
    let fieldIndex = 0;
    return mapObjects(node, (object) => {
      if (object.gap !== "number") return object;
      const field = fieldIndex++;
      const mistakes = Array.isArray(object.mistakes) ? object.mistakes : [];
      return {
        ...object,
        mistakes: mistakes.map((raw) => {
          if (!isObj(raw) || typeof raw.value !== "number") return raw;
          const complementMistake = field === 1 && raw.value === fraction.denominator - remainder;
          const denominatorAsNumerator = field === 1 && raw.value === fraction.denominator;
          const wholeAsNumerator = field === 1 && raw.value === whole && !complementMistake;
          const complementAndWholeCollision = field === 1 && complementMistake && raw.value === whole;
          const numeratorInsteadOfDenominator = field === 2 && (raw.value === remainder || raw.value === fraction.numerator);
          return {
            ...raw,
            message: field === 0
              ? raw.value > whole ? "Diese ganze Zahl ist zu groß. Bestimme, wie viele vollständige Nenner-Gruppen in den Zähler passen." : "Diese ganze Zahl ist zu klein. Teile den Zähler durch den Nenner und nimm den Quotienten."
              : field === 1
                ? denominatorAsNumerator
                  ? "Der Nenner wurde als Zähler eingetragen. Der Zähler des Bruchteils ist der Rest nach allen vollständigen Nenner-Gruppen."
                  : complementAndWholeCollision
                    ? "Diese Zahl kann die Anzahl ganzer Strecken oder den Anteil bis zum nächsten Ganzen bedeuten. Gesucht ist der Rest nach den vollständigen Nenner-Gruppen."
                  : wholeAsNumerator
                    ? "Das ist die Anzahl ganzer Strecken. Im Zähler des Bruchteils steht nur der Rest danach."
                    : complementMistake ? "Das ist der Anteil bis zum nächsten Ganzen. Gesucht ist der Rest nach den vollständigen Nenner-Gruppen." : "Gesucht ist der Rest nach der Division des Zählers durch den Nenner."
                : numeratorInsteadOfDenominator
                  ? "Hier wurde vermutlich ein Zähler aus dem Bruchteil eingetragen. Beim Umwandeln bleibt der ursprüngliche Nenner unverändert."
                  : "Prüfe den Nenner: Er gibt die Abschnitte eines Ganzen an und bleibt beim Umwandeln unverändert.",
            why: field === 0
              ? "Der ganzzahlige Teil ist der Quotient aus Zähler geteilt durch Nenner."
              : field === 1
                ? "Der Zähler des Bruchteils ist der Rest dieser Division; der Nenner bleibt gleich."
                : "Der Nenner des gemischten Bruchteils ist derselbe wie im ursprünglichen unechten Bruch.",
            tag: field === 0 ? "Quotient als Ganze" : field === 1 ? denominatorAsNumerator ? "Nenner statt Restzähler" : complementAndWholeCollision ? "Ergänzung oder Ganze statt Rest" : wholeAsNumerator ? "Ganze statt Rest" : complementMistake ? "Ergänzung statt Rest" : "Rest bestimmen" : numeratorInsteadOfDenominator ? "Zähler statt Nenner" : "Nenner beibehalten",
            rule: field === 2
              ? "Beim Umwandeln bleibt der Nenner gleich; Zähler = Quotient · Nenner + Rest."
              : "Zähler = Quotient · Nenner + Rest; der Rest ist kleiner als der Nenner.",
            next: field === 0
              ? "Teile den Zähler durch den Nenner und bestimme den ganzzahligen Quotienten."
              : field === 1
                ? "Ziehe die vollständigen Nenner-Gruppen vom Zähler ab, um den Rest zu finden."
                : "Übernimm für den Nenner des gemischten Bruchs dieselbe Einteilung wie im ursprünglichen Bruch.",
            row: rowIndex,
            short: field === 0 ? "Bestimme den Quotienten der Division Zähler durch Nenner." : field === 1 ? "Bestimme den Rest nach vollständigen Nenner-Gruppen." : "Übernimm den Nenner der ursprünglichen Bruchzahl.",
          };
        }),
      };
    }) as Content;
  });
  conversionStep.content = conversionContent;
  conversionStep.hint = "Teile den Zähler durch den Nenner. Der Quotient gibt die ganzen Einheiten an, der Rest wird zum Zähler des Bruchteils; der Nenner bleibt unverändert.";
  conversionStep.explanation = conversionWorked.map((line) => line.calc?.join("; ") ?? line.text).join("\n");
  conversionStep.worked = conversionWorked;
  return { ...task, steps };
}

function improveBruchVergleichZwischen(task: DraftTask, level: number): DraftTask {
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const makeExpansion = (fraction: { numerator: number; denominator: number }, targetDenominator: number, label: string): WorkedLine => {
    const factor = targetDenominator / fraction.denominator;
    const expandedNumerator = fraction.numerator * factor;
    return {
      title: `${label} gleichnamig machen`,
      text: `Der Nenner ${fraction.denominator} wird mit ${factor} auf ${targetDenominator} erweitert. Für einen gleichwertigen Bruch wird auch der Zähler mit ${factor} multipliziert.`,
      calc: [
        `${fraction.denominator} · ${factor} = ${targetDenominator}`,
        `${fraction.numerator} · ${factor} = ${expandedNumerator}`,
        `${fraction.numerator}/${fraction.denominator} = ${expandedNumerator}/${targetDenominator}`,
      ],
    };
  };
  const rewriteMistakes = (
    gap: Obj,
    row: number,
    getDiagnostics: (value: number) => { message: string; why: string; tag: string; rule: string; next: string; short: string }[],
  ): Obj => {
    const sources = Array.isArray(gap.mistakes) ? gap.mistakes.filter((item): item is Obj => isObj(item) && typeof item.value === "number") : [];
    const values = new Map<number, Obj[]>();
    for (const source of sources) values.set(source.value as number, [...(values.get(source.value as number) ?? []), source]);
    const answer = typeof gap.answer === "number" ? gap.answer : undefined;
    return {
      ...gap,
      mistakes: [...values].filter(([value]) => value !== answer).map(([value, sameValue]) => {
        const details = getDiagnostics(value);
        const unique = (field: "message" | "why" | "tag" | "rule" | "next" | "short") => [...new Set(details.map((detail) => detail[field]))].join(" Außerdem: ");
        return {
          ...sameValue[0],
          value,
          message: unique("message"),
          why: unique("why"),
          tag: unique("tag"),
          rule: unique("rule"),
          next: unique("next"),
          short: unique("short"),
          row,
        };
      }),
    };
  };
  const expansionFeedback = (gap: Obj, row: number): Obj => rewriteMistakes(gap, row, () => [{
    message: "Der Nenner wurde erweitert, aber der Zähler braucht denselben Erweiterungsfaktor.",
    why: "Ein gleichwertiger Bruch entsteht nur, wenn Zähler und Nenner mit derselben Zahl vervielfacht werden.",
    tag: "Gleichwertig erweitern",
    rule: "Beim Erweitern werden Zähler und Nenner mit demselben Faktor multipliziert.",
    next: "Bestimme den Faktor am Nenner und multipliziere dann auch den Zähler mit diesem Faktor.",
    short: "Multipliziere Zähler und Nenner mit demselben Erweiterungsfaktor.",
  }]);

  const steps = task.steps.map((step, stepIndex) => {
    const fractions = collectFractions(step.content);
    const gaps = collectNumberGaps(step.content);
    let worked: WorkedLine[] | undefined;
    let explanation = step.explanation;
    let hint = step.hint;
    let instruction = step.instruction;
    let feedbackForGap: (index: number, gap: Obj) => Obj = (_index, gap) => gap;

    if (level === 1 && stepIndex === 0 && fractions.length >= 4 && gaps.length >= 5) {
      const [left, leftExpanded, right, rightExpanded] = fractions;
      const denominator = leftExpanded.denominator;
      const leftNumerator = leftExpanded.numerator;
      const rightNumerator = rightExpanded.numerator;
      const inside = Array.from({ length: rightNumerator - leftNumerator - 1 }, (_, index) => leftNumerator + index + 1);
      const count = inside.length;
      worked = [
        makeExpansion(left, denominator, "Linke Grenze"),
        makeExpansion(right, denominator, "Rechte Grenze"),
        {
          title: "Zähler strikt dazwischen finden",
          text: `Die Randzähler ${leftNumerator} und ${rightNumerator} gehören nicht dazu. Dazwischen liegen die ganzen Zähler ${inside.join(", ")}.`,
          calc: [`Zähler dazwischen: ${inside.join(", ")}`],
        },
        {
          title: "Gesuchte Brüche angeben",
          text: `Der kleinste Zähler ist ${inside[0]}, der größte ist ${inside.at(-1)}. Die Anzahl der dazwischenliegenden Zähler ist ${count}.`,
          calc: [`kleinster: ${inside[0]}/${denominator}`, `größter: ${inside.at(-1)}/${denominator}`, `Anzahl: ${count}`],
        },
      ];
      explanation = `${left.numerator}/${left.denominator} = ${leftNumerator}/${denominator}; ${right.numerator}/${right.denominator} = ${rightNumerator}/${denominator}. Dazwischen liegen ${inside.map((value) => `${value}/${denominator}`).join(", ")} (${count} Brüche).`;
      hint = `Erweitere beide Grenzen auf den Nenner ${denominator}. Zähle anschließend nur ganze Zähler, die strikt zwischen den beiden Randzählern liegen.`;
      feedbackForGap = (index, gap) => {
        if (index < 2) return expansionFeedback(gap, index);
        if (index === 2 || index === 3) return rewriteMistakes(gap, 3, () => [{
          message: "Dieser Zähler ist eine Randgrenze. Gesucht ist ein Zähler strikt zwischen den beiden Randzählern.",
          why: "Ein Bruch, der genau einer Grenze entspricht, liegt nicht zwischen den Grenzen.",
          tag: "Randwerte ausschließen",
          rule: "Zwischen zwei Zahlen liegen nur Werte, die größer als die untere und kleiner als die obere Grenze sind.",
          next: "Nimm den ersten ganzen Zähler nach der unteren Grenze oder den letzten vor der oberen Grenze.",
          short: "Randwerte ausschließen und einen Zähler dazwischen wählen.",
        }]);
        return rewriteMistakes(gap, 3, (value) => [{
          message: value === count + 2 ? "Hier wurden vermutlich beide Randzähler mitgezählt." : "Hier wurde vermutlich ein Randzähler mitgezählt.",
          why: "Gesucht ist die Anzahl der ganzen Zähler, die echt zwischen den Grenzen liegen.",
          tag: "Anzahl dazwischen zählen",
          rule: "Anzahl der inneren Zähler = oberer Randzähler − unterer Randzähler − 1.",
          next: "Ziehe beide Randzähler ab und zähle nur die ganzen Zähler dazwischen.",
          short: "Nur ganze Zähler zwischen den Grenzen zählen.",
        }]);
      };
      instruction = `Bestimme den kleinsten und größten Bruch mit Nenner ${denominator}, der strikt zwischen ${left.numerator}/${left.denominator} und ${right.numerator}/${right.denominator} liegt. Nenne auch die Anzahl dieser Brüche.`;
    } else if (level === 2 && stepIndex === 0 && fractions.length >= 6 && gaps.length >= 2) {
      const comparisonWorked: WorkedLine[] = [];
      const comparisonText: string[] = [];
      for (let index = 0; index < 2; index++) {
        const left = fractions[index * 3];
        const middle = fractions[index * 3 + 1];
        const right = fractions[index * 3 + 2];
        const denominator = middle.denominator;
        const leftN = left.numerator * denominator / left.denominator;
        const rightN = right.numerator * denominator / right.denominator;
        const middleN = numberAnswer(gaps[index].answer);
        comparisonWorked.push(makeExpansion(left, denominator, `Zeile ${index + 1}, linke Grenze`));
        comparisonWorked.push(makeExpansion(right, denominator, `Zeile ${index + 1}, rechte Grenze`));
        comparisonWorked.push({
          title: `Zeile ${index + 1}, Zähler dazwischen finden`,
          text: `Der gesuchte Zähler liegt als ganze Zahl strikt zwischen ${leftN} und ${rightN}.`,
          calc: [`${leftN} < ${middleN} < ${rightN}`, `${leftN}/${denominator} < ${middleN}/${denominator} < ${rightN}/${denominator}`],
        });
        comparisonText.push(`${leftN}/${denominator} < ${middleN}/${denominator} < ${rightN}/${denominator}`);
      }
      worked = comparisonWorked;
      instruction = "Welche Zähler passen jeweils?";
      explanation = comparisonText.join("\n");
      hint = "Erweitere in jeder Zeile beide äußeren Brüche auf den Nenner in der Mitte. Der gesuchte Zähler muss jeweils strikt dazwischenliegen.";
      feedbackForGap = (index, gap) => rewriteMistakes(gap, index * 3 + 2, () => [{
        message: "Dieser Zähler liegt genau auf einer Randgrenze. Gesucht ist der ganze Zähler dazwischen.",
        why: "Der mittlere Bruch muss größer als der linke und kleiner als der rechte Bruch sein.",
        tag: "Zwischen den Grenzen",
        rule: "Bei gleichen Nennern entscheidet die Reihenfolge der Zähler über die Bruchgröße.",
        next: "Vergleiche die beiden Randzähler und wähle eine ganze Zahl strikt zwischen ihnen.",
        short: "Vergleiche nur die Randzähler dieser Zeile.",
      }]);
    } else if (level === 3 && stepIndex === 0 && fractions.length >= 4 && gaps.length >= 2) {
      const [left, leftExpanded, right, rightExpanded] = fractions;
      worked = [makeExpansion(left, leftExpanded.denominator, "Linker Bruch"), makeExpansion(right, rightExpanded.denominator, "Rechter Bruch")];
      explanation = `${left.numerator}/${left.denominator} = ${leftExpanded.numerator}/${leftExpanded.denominator}; ${right.numerator}/${right.denominator} = ${rightExpanded.numerator}/${rightExpanded.denominator}.`;
      hint = `Bestimme für jeden Nenner den Erweiterungsfaktor zu ${leftExpanded.denominator}. Multipliziere damit auch den jeweiligen Zähler.`;
      feedbackForGap = (index, gap) => expansionFeedback(gap, index);
    } else if (level === 3 && stepIndex === 1 && fractions.length >= 1 && gaps.length >= 2 && task.steps[0]) {
      const expanded = collectFractions(task.steps[0].content);
      const denominator = expanded[1]?.denominator ?? fractions[0].denominator;
      const leftN = expanded[1]?.numerator;
      const rightN = expanded[3]?.numerator;
      if (leftN !== undefined && rightN !== undefined) {
        const unreducedN = (leftN + rightN) / 2;
        const divisor = gcd(unreducedN, denominator);
        const reducedN = unreducedN / divisor;
        const reducedD = denominator / divisor;
        const firstText: WorkedLine = {
          title: "Zähler in der Mitte bestimmen",
          text: `Bei gleichen Nennern liegt der mittlere Zähler genau in der Mitte der Randzähler ${leftN} und ${rightN}. Addiere sie und teile die Summe durch 2.`,
          calc: [`(${leftN} + ${rightN}) : 2 = ${unreducedN}`, `Mitte: ${unreducedN}/${denominator}`],
        };
        const secondText: WorkedLine = divisor > 1 ? {
          title: "Mittleren Bruch vollständig kürzen",
          text: `Der größte gemeinsame Teiler von ${unreducedN} und ${denominator} ist ${divisor}. Teile Zähler und Nenner durch ${divisor}.`,
          calc: [`${unreducedN} : ${divisor} = ${reducedN}`, `${denominator} : ${divisor} = ${reducedD}`, `${unreducedN}/${denominator} = ${reducedN}/${reducedD}`],
        } : {
          title: "Vollständige Kürzung prüfen",
          text: `Zähler ${unreducedN} und Nenner ${denominator} haben keinen gemeinsamen Teiler größer als 1. Der mittlere Bruch ist bereits vollständig gekürzt.`,
          calc: [`ggT(${unreducedN}, ${denominator}) = 1`, `${unreducedN}/${denominator}`],
        };
        worked = [firstText, secondText];
        explanation = `${leftN}/${denominator} und ${rightN}/${denominator} liegen gleich weit von ${unreducedN}/${denominator} entfernt. Vollständig gekürzt ist die Mitte ${reducedN}/${reducedD}.`;
        hint = "Bilde den Durchschnitt der beiden Randzähler, da die Nenner gleich sind. Kürze den so entstehenden Bruch danach vollständig.";
        feedbackForGap = (index, gap) => {
          const patched = rewriteMistakes(gap, 1, (value) => {
            const causes: { message: string; why: string; tag: string; rule: string; next: string; short: string }[] = [];
            const factor = index === 0 ? reducedN === 0 ? 0 : value / reducedN : reducedD === 0 ? 0 : value / reducedD;
            const isPartial = divisor > 1 && Number.isInteger(factor) && factor > 1 && divisor % factor === 0;
            if (isPartial) causes.push({
              message: index === 0 ? "Dieser Zähler gehört zu einer noch nicht vollständig gekürzten Zwischenform." : "Dieser Nenner gehört zu einer noch nicht vollständig gekürzten Zwischenform.",
              why: "Zähler und Nenner müssen mit demselben größten gemeinsamen Teiler gekürzt werden.",
              tag: "Vollständig kürzen",
              rule: "Beim Kürzen werden Zähler und Nenner durch denselben gemeinsamen Teiler geteilt.",
              next: "Bestimme den größten gemeinsamen Teiler von Zähler und Nenner und führe die Kürzung bei beiden aus.",
              short: "Zähler und Nenner gemeinsam vollständig kürzen.",
            });
            if (index === 0 && value === leftN + rightN) causes.push({
              message: "Das ist die Summe der Randzähler. Für die Mitte musst du den Durchschnitt bilden.",
              why: "Der mittlere Zähler liegt halbwegs zwischen den beiden Randzählern.",
              tag: "Durchschnitt bilden",
              rule: "Der Mittelwert zweier Zahlen ist die Hälfte ihrer Summe.",
              next: "Addiere die Randzähler und nimm die Hälfte der Summe.",
              short: "Die Randzähler addieren und die Hälfte nehmen.",
            });
            const swappedValue = index === 0 ? reducedD : reducedN;
            if (value === swappedValue) causes.push({
              message: index === 0 ? "Dieser Wert gehört als Nenner ins untere Bruchfeld." : "Dieser Wert gehört als Zähler ins obere Bruchfeld.",
              why: "Das Feld fragt nur nach einem Teil des vollständig gekürzten Bruchs.",
              tag: "Bruchfeld zuordnen",
              rule: "Der Zähler steht oben, der Nenner unten.",
              next: "Ordne Zähler und Nenner den beiden Feldern zu.",
              short: "Zähler und Nenner den richtigen Feldern zuordnen.",
            });
            return causes.length ? causes : [{
              message: "Prüfe, ob du den mittleren Bruch richtig gekürzt und Zähler und Nenner dem richtigen Feld zugeordnet hast.",
              why: "Der gesuchte Wert stammt aus der vollständig gekürzten Mitte.",
              tag: "Mitte vollständig kürzen",
              rule: "Ein vollständig gekürzter Bruch hat keinen weiteren gemeinsamen Teiler in Zähler und Nenner.",
              next: "Prüfe den Mittelwert und ob Zähler und Nenner noch durch denselben Teiler gekürzt werden können.",
              short: "Mittelwert und vollständige Kürzung prüfen.",
            }];
          });
          if (Array.isArray(patched.mistakes)) {
            patched.mistakes = patched.mistakes.map((item) => isObj(item) && typeof item.message === "string" && /Summe der Randzähler/.test(item.message) ? { ...item, row: 0 } : item);
          }
          return patched;
        };
      }
    }

    let gapIndex = 0;
    const content = mapObjects(step.content, (object) => {
      if (object.gap !== "number") return object;
      const index = gapIndex++;
      return feedbackForGap(index, object);
    }) as Content[];
    return {
      ...step,
      ...(instruction !== step.instruction ? { instruction } : {}),
      content,
      ...(worked ? { worked } : {}),
      explanation,
      hint,
    };
  });
  return { ...task, steps };
}

function improveQuotientVerteilen(task: DraftTask, level: number): DraftTask {
  const unitForms: Record<string, { fractional: string; plural: string }> = {
    Pizza: { fractional: "von einer Pizza", plural: "Pizzen" },
    Pfannkuchen: { fractional: "von einem Pfannkuchen", plural: "Pfannkuchen" },
    Waffel: { fractional: "von einer Waffel", plural: "Waffeln" },
    "Tafel Schokolade": { fractional: "von einer Tafel Schokolade", plural: "Tafeln Schokolade" },
    Baguette: { fractional: "von einem Baguette", plural: "Baguettes" },
    Melone: { fractional: "von einer Melone", plural: "Melonen" },
    "Blech Kuchen": { fractional: "von einem Blech Kuchen", plural: "Bleche Kuchen" },
    Müsliriegel: { fractional: "von einem Müsliriegel", plural: "Müsliriegel" },
  };
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const lcm = (a: number, b: number): number => a / gcd(a, b) * b;
  const improperNumerator = (fraction: { numerator: number; denominator: number; whole?: number }) =>
    (fraction.whole ?? 0) * fraction.denominator + fraction.numerator;
  const formatAmount = (fraction: { numerator: number; denominator: number; whole?: number }) =>
    fraction.whole === undefined ? `${fraction.numerator}/${fraction.denominator}` : `${fraction.whole} ${fraction.numerator}/${fraction.denominator}`;
  const rewriteMistakes = (gap: Obj, row: number, role: "whole" | "num" | "den", fraction: { numerator: number; denominator: number; whole?: number }): Obj => {
    const sources = Array.isArray(gap.mistakes) ? gap.mistakes.filter((item): item is Obj => isObj(item) && typeof item.value === "number") : [];
    const unique = new Map<number, Obj>();
    for (const source of sources) {
      const value = source.value as number;
      if (value !== gap.answer && !unique.has(value)) unique.set(value, source);
    }
    const mistakes = [...unique].map(([value, source]) => {
      let message: string;
      let why: string;
      let tag: string;
      let rule: string;
      let next: string;
      let short: string;
      if (role === "whole") {
        message = "Der ganzzahlige Anteil ist der Quotient aus der Division. Runde ihn nicht um eine ganze Einheit hoch.";
        why = "Der Quotient zählt nur vollständige Gruppen von Gegenständen pro Person.";
        tag = "Ganze pro Person";
        rule = "Bei einer Division mit Rest ist der ganzzahlige Quotient die Zahl der vollständigen Gruppen.";
        next = "Teile die Gesamtzahl der Gegenstände durch die Personenzahl und zähle vollständige Gruppen.";
        short = "Vollständige Gruppen pro Person zählen.";
      } else if (role === "num" && value === fraction.denominator) {
        message = "Dieser Wert gehört zur Personenzahl und steht im Nennerfeld, nicht im Zählerfeld.";
        why = "Der Nenner beschreibt, auf wie viele Personen die Gegenstände verteilt werden.";
        tag = "Zähler und Nenner zuordnen";
        rule = "Der Zähler zählt die verteilten Gegenstände beziehungsweise den Rest; der Nenner zählt die Personen.";
        next = "Ordne die Personenzahl dem Nenner und den verteilten Gegenständen oder den übrigen Gegenständen dem Zähler zu.";
        short = "Personenzahl und Gegenstandszahl den Feldern zuordnen.";
      } else if (role === "num" && fraction.whole === undefined) {
        message = "Im Zähler steht die Zahl der verteilten Gegenstände, nicht nur ein einzelner Gegenstand.";
        why = "Jede Person bekommt aus jedem verteilten Gegenstand denselben Anteil.";
        tag = "Anteile aller Gegenstände zählen";
        rule = "Bei w Gegenständen für n Personen erhält jede Person $\\displaystyle \\frac{w}{n}$ Gegenstände.";
        next = "Zähle, wie viele gleich große Anteile eine Person aus allen verteilten Gegenständen erhält.";
        short = "Anteile aus allen Gegenständen berücksichtigen.";
      } else if (role === "num") {
        message = "Dieser Wert beschreibt die fehlenden Teile bis zu einem Ganzen, nicht den tatsächlich übrig gebliebenen Rest.";
        why = "Der Zähler des Bruchteils entsteht aus dem Rest der Division der Gegenstandszahl durch die Personenzahl.";
        tag = "Rest als Zähler";
        rule = "Bei einer Division mit Rest wird der Rest zum Zähler und die Personenzahl zum Nenner.";
        next = "Ziehe die vollständig verteilten Gruppen ab und verwende den verbleibenden Rest.";
        short = "Den Rest der Division als Zähler verwenden.";
      } else if (role === "den" && value === fraction.numerator) {
        message = "Dieser Wert gehört zum Zählerfeld. Im Nenner steht die Anzahl der Personen.";
        why = "Der Nenner zählt, auf wie viele Personen die Gegenstände verteilt werden.";
        tag = "Personenzahl als Nenner";
        rule = "Der Nenner eines Verteilungsbruchs ist die Zahl der Personen.";
        next = "Lies die Personenzahl in der Situation ab und trage sie als Nenner ein.";
        short = "Personenzahl im Nenner eintragen.";
      } else {
        message = fraction.whole === undefined
          ? "Der Nenner gibt an, in wie viele gleich große Anteile ein Gegenstand für die Personen geteilt wird."
          : "Der Nenner bleibt die Personenzahl, durch die der Rest geteilt wird.";
        why = "Jede der beteiligten Personen erhält gleich große Anteile.";
        tag = "Personenzahl als Nenner";
        rule = "Der Nenner gibt an, wie viele gleich große Anteile ein Ganzes hat beziehungsweise auf wie viele Personen verteilt wird.";
        next = "Bestimme, auf wie viele Personen verteilt wird, und verwende diese Zahl als Nenner.";
        short = "Personenzahl als Nenner verwenden.";
      }
      return { ...source, value, message, why, tag, rule, next, short, row };
    });
    return { ...gap, mistakes };
  };
  const steps = task.steps.map((step, stepIndex) => {
    const division = step.explanation.match(/^(\d+)\s*:\s*(\d+)/u);
    const total = division ? Number(division[1]) : undefined;
    const people = division ? Number(division[2]) : undefined;
    const fraction = readFraction(step.content);
    let worked = step.worked;
    let explanation = step.explanation;
    let hint = step.hint;
    let gapIndex = 0;
    const fieldRoles: ("whole" | "num" | "den")[] = fraction?.whole === undefined ? ["num", "den"] : ["whole", "num", "den"];
    let content = mapObjects(step.content, (object) => {
      if (object.gap === "number" && fraction) {
        const index = gapIndex++;
        const role = fieldRoles[index];
        if (!role) return object;
        const row = role === "whole" ? 0 : role === "den" && fraction.whole === undefined ? 0 : 1;
        return rewriteMistakes(object, row, role, fraction);
      }
      if (object.t === "text" && Array.isArray(object.parts) && fraction) {
        const parts = [...object.parts];
        const tail = parts.at(-1);
        if (typeof tail === "string" && tail.trim() in unitForms) {
          const form = unitForms[tail.trim()];
          parts[parts.length - 1] = ` ${fraction.whole === undefined ? form.fractional : form.plural}`;
        }
        return { ...object, parts };
      }
      return object;
    }) as Content[];
    const fractionRow = (items: number, persons: number, amount: { numerator: number; denominator: number; whole?: number }): WorkedLine[] => {
      if (amount.whole === undefined) {
        return [
          {
            title: "Einen Gegenstand gleichmäßig teilen",
            text: `Ein Gegenstand wird in ${persons} gleich große Anteile geteilt. Jede Person erhält daraus einen Anteil.`,
            calc: [`1 : ${persons} = 1/${persons}`],
          },
          {
            title: "Anteile aus allen Gegenständen zusammenzählen",
            text: `${items === 1 ? "Ein Gegenstand wird geteilt" : `${items} Gegenstände werden geteilt`} in jeweils ${persons} gleiche Anteile. Jede Person erhält aus jedem denselben Anteil, also insgesamt ${items}/${persons} Gegenstände.`,
            calc: [`${items} · 1/${persons} = ${items}/${persons}`],
          },
        ];
      }
      const quotient = amount.whole;
      const remainder = amount.numerator;
      const wholePhrase = quotient === 1 ? "einen ganzen Gegenstand" : `${quotient} ganze Gegenstände`;
      const remainderPhrase = remainder === 1 ? "Ein Gegenstand bleibt" : `${remainder} Gegenstände bleiben`;
      return [
        {
          title: "Division mit Rest deuten",
          text: `Bei ${items} Gegenständen und ${persons} Personen erhält jede Person ${wholePhrase}. ${remainderPhrase} nach diesen vollständigen Verteilrunden übrig.`,
          calc: [`${items} : ${persons} = ${quotient} Rest ${remainder}`, `${items} = ${quotient} · ${persons} + ${remainder}`],
        },
        {
          title: "Rest auf die Personen verteilen",
          text: `${remainder === 1 ? "Der übrige Gegenstand wird" : "Die übrigen Gegenstände werden"} unter ${persons} Personen in gleich große Anteile geteilt. Der Rest wird zum Zähler und die Personenzahl zum Nenner; so entsteht der zusätzliche Bruchteil ${remainder}/${persons}. Jede Person erhält insgesamt ${formatAmount(amount)}.`,
          calc: [`Restanteil: ${remainder}/${persons}`, `Anteil je Person: ${formatAmount(amount)}`],
        },
      ];
    };
    if (fraction && total !== undefined && people !== undefined && stepIndex < (level === 3 ? 2 : 1)) {
      worked = fractionRow(total, people, fraction);
      explanation = worked.map((line) => line.calc?.join("; ") ?? line.text).join("\n");
      hint = fraction.whole === undefined
        ? `Teile jeden Gegenstand in ${people} gleiche Anteile. Zähle dann, wie viele solcher Anteile jede Person insgesamt erhält.`
        : `Teile die Gegenstandszahl durch die Personenzahl. Deute Quotient und Rest getrennt und teile danach den Rest unter allen Personen.`;
    }
    if (level === 3 && stepIndex === 2) {
      const before = readFraction(task.steps[0]?.content ?? []);
      const after = readFraction(task.steps[1]?.content ?? []);
      if (before && after) {
        const denominator = lcm(before.denominator, after.denominator);
        const beforeN = improperNumerator(before) * denominator / before.denominator;
        const afterN = improperNumerator(after) * denominator / after.denominator;
        const relation = beforeN < afterN ? "<" : ">";
        const direction = beforeN < afterN ? "mehr" : "weniger";
        worked = [
          {
            title: "Beide Anteile gleichnamig machen",
            text: "Schreibe beide Mengen mit derselben Einteilung. Bei gemischten Zahlen wird zuerst der ganzzahlige Anteil in Bruchteile umgerechnet.",
            calc: [
              `${formatAmount(before)} = ${improperNumerator(before)}/${before.denominator} = ${beforeN}/${denominator}`,
              `${formatAmount(after)} = ${improperNumerator(after)}/${after.denominator} = ${afterN}/${denominator}`,
            ],
          },
          {
            title: "Anteile vergleichen",
            text: `Bei gleichem Nenner ist der größere Zähler der größere Anteil. Danach bekommt jede Person ${direction}.`,
            calc: [`${beforeN}/${denominator} ${relation} ${afterN}/${denominator}`],
          },
        ];
        explanation = `${formatAmount(before)} = ${beforeN}/${denominator} ${relation} ${formatAmount(after)} = ${afterN}/${denominator}; danach bekommt jede Person ${direction}.`;
        const intro = allStrings(task.intro ?? []).join(" ");
        const morePeople = /Dann kommt noch eine Person dazu/u.test(intro);
        hint = morePeople
          ? "Vergleiche beide Anteile. Überlege, wie sich eine feste Gegenstandsmenge auf mehr Personen verteilt."
          : "Vergleiche beide Anteile. Die Zahl der Personen bleibt gleich; berücksichtige die zusätzliche Menge.";
        content = mapObjects(content, (object) => {
          if (object.gap !== "select" || !Array.isArray(object.options)) return object;
          const mistakes = Array.isArray(object.mistakes) ? object.mistakes.map((raw) => {
            if (!isObj(raw) || typeof raw.option !== "number") return raw;
            return {
              ...raw,
              message: morePeople
                ? "Die Gesamtmenge bleibt gleich. Prüfe, wie sich die zusätzliche Person auf die Verteilung auswirkt."
                : "Die Personenzahl bleibt gleich. Prüfe, wie sich der zusätzliche Gegenstand auf die Verteilung auswirkt.",
              why: `${morePeople
                ? "Verändert wird nur die Personenzahl; die Gesamtmenge der Gegenstände bleibt gleich."
                : "Verändert wird nur die Gesamtmenge der Gegenstände; die Personenzahl bleibt gleich."} Bei gleichem Nenner zählt der größere Zähler: ${beforeN}/${denominator} ${relation} ${afterN}/${denominator}.`,
              tag: morePeople ? "Mehr Personen teilen" : "Mehr Gegenstände verteilen",
              rule: "Der Anteil je Person hängt von der Gesamtmenge und der Personenzahl ab.",
              next: "Berechne beide Anteile aus den Angaben der jeweiligen Situation und vergleiche sie mit derselben Einteilung.",
              row: 1,
              short: "Veränderte Personen- und Gegenstandszahl vergleichen.",
            };
          }) : [];
          return { ...object, mistakes };
        }) as Content[];
      }
    }
    return { ...step, content, ...(worked ? { worked } : {}), explanation, hint };
  });
  return { ...task, steps };
}

function hasDuplicateComparisonRows(task: DraftTask): boolean {
  const step = task.steps[0];
  if (!step) return false;
  const signatures: string[] = [];
  for (const node of step.content) {
    if (!isObj(node) || node.t !== "text" || !Array.isArray(node.parts)) continue;
    const fractions = node.parts.filter((part) => isObj(part) && "frac" in part && isObj((part as Obj).frac)).map((part) => {
      const frac = (part as Obj).frac as Obj;
      const value = (piece: unknown) => typeof piece === "number" ? piece : isObj(piece) && typeof piece.answer === "number" ? piece.answer : undefined;
      return `${value(frac.num)}/${value(frac.den)}`;
    });
    if (fractions.length === 2) signatures.push(fractions.join("|"));
  }
  return signatures.length > 1 && new Set(signatures).size !== signatures.length;
}

function hasEquivalentQuotientMatch(task: DraftTask): boolean {
  const findMatch = (value: unknown): Obj | undefined => {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = findMatch(item);
        if (found) return found;
      }
    } else if (isObj(value)) {
      if (value.t === "match") return value;
      for (const item of Object.values(value)) {
        const found = findMatch(item);
        if (found) return found;
      }
    }
    return undefined;
  };
  const match = findMatch(task.steps);
  if (!match || !Array.isArray(match.left) || !Array.isArray(match.right) || !Array.isArray(match.answer)) return false;
  const key = (value: unknown, separator: ":" | "/"): string | undefined => {
    if (typeof value !== "string") return undefined;
    const parts = value.match(separator === ":" ? /^\s*(\d+)\s*:\s*(\d+)\s*$/u : /^\s*(\d+)\s*\/\s*(\d+)\s*$/u);
    if (!parts) return undefined;
    const numerator = Number(parts[1]);
    const denominator = Number(parts[2]);
    if (denominator <= 0) return undefined;
    let a = numerator, b = denominator;
    while (b !== 0) [a, b] = [b, a % b];
    return `${numerator / a}/${denominator / a}`;
  };
  const leftKeys = match.left.map((item) => key(item, ":"));
  const rightKeys = match.right.map((item) => key(item, "/"));
  if (leftKeys.some((item) => !item) || rightKeys.some((item) => !item)) return true;
  if (new Set(leftKeys).size !== leftKeys.length || new Set(rightKeys).size !== rightKeys.length) return true;
  return match.answer.some((answer, index) => typeof answer !== "number" || leftKeys[index] !== rightKeys[answer]);
}

function hasUniformQuotientNullTable(task: DraftTask): boolean {
  const visit = (value: unknown): Obj | undefined => {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = visit(item);
        if (found) return found;
      }
    } else if (isObj(value)) {
      if (value.t === "table" && Array.isArray(value.rows)) return value;
      for (const item of Object.values(value)) {
        const found = visit(item);
        if (found) return found;
      }
    }
    return undefined;
  };
  const table = visit(task.steps);
  const answers = (table?.rows as unknown[] | undefined)
    ?.map((row) => findGap(row, "select")?.answer)
    .filter((answer): answer is number => typeof answer === "number");
  return !!answers && answers.length > 1 && answers.every((answer) => answer === answers[0]);
}

function improveQuotientBruchSchreiben(task: DraftTask, level: number): DraftTask {
  const gcd = (a: number, b: number): number => {
    let x = Math.abs(a), y = Math.abs(b);
    while (y !== 0) [x, y] = [y, x % y];
    return x;
  };
  const rewriteMistakes = (
    gap: Obj,
    row: number,
    diagnose: (value: number) => { message: string; why: string; tag: string; rule: string; next: string; short: string },
  ): Obj => {
    const sources = Array.isArray(gap.mistakes) ? gap.mistakes.filter((item): item is Obj => isObj(item) && typeof item.value === "number") : [];
    const byValue = new Map<number, Obj>();
    for (const source of sources) {
      const value = source.value as number;
      if (value !== gap.answer && !byValue.has(value)) byValue.set(value, source);
    }
    return {
      ...gap,
      mistakes: [...byValue].map(([value, source]) => ({ ...source, value, ...diagnose(value), row })),
    };
  };
  const steps = task.steps.map((step) => {
    let worked: WorkedLine[] | undefined;
    let explanation = step.explanation;
    let hint = step.hint;
    let instruction = step.instruction;
    let gapIndex = 0;

    if (level === 1) {
      const match = step.content.find((node) => isObj(node) && node.t === "match");
      if (isObj(match) && Array.isArray(match.left) && Array.isArray(match.right) && Array.isArray(match.answer)) {
        const left = match.left as string[];
        const right = match.right as string[];
        const answers = match.answer as number[];
        worked = left.map((quotient, index) => {
          const answer = right[answers[index]];
          return {
            title: `Quotient ${index + 1} als Bruch schreiben`,
            text: "Beim Quotienten steht die erste Zahl als Dividend vor dem Doppelpunkt. Sie wird zum Zähler; der Divisor dahinter wird zum Nenner.",
            calc: [`${quotient} = ${answer}`],
          };
        });
        explanation = worked.map((line) => line.calc?.[0] ?? line.text).join("\n");
        hint = "Lies den Quotienten in der Reihenfolge vor und nach dem Doppelpunkt: Die erste Zahl steht im Zähler, die zweite im Nenner.";
        const content = mapObjects(step.content, (object) => {
          if (object.t !== "match" || !Array.isArray(object.mistakes)) return object;
          const mistakes = object.mistakes.map((raw) => {
            if (!isObj(raw) || typeof raw.left !== "number" || typeof raw.right !== "number") return raw;
            const index = raw.left;
            const quotient = left[index] ?? "den Quotienten";
            const rightLabel = right[raw.right] ?? "diesen Bruch";
            const parts = quotient.match(/^\s*(\d+)\s*:\s*(\d+)\s*$/u);
            const fraction = rightLabel.match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/u);
            const swapped = !!parts && !!fraction && Number(fraction[1]) === Number(parts[2]) && Number(fraction[2]) === Number(parts[1]);
            return {
              ...raw,
              message: swapped ? `Bei „${quotient}“ sind Zähler und Nenner in „${rightLabel}“ vertauscht.` : `Prüfe „${quotient}“ und „${rightLabel}“ noch einmal in derselben Zahlenreihenfolge.`,
              why: "Beim Quotienten ist die Zahl vor dem Doppelpunkt der Dividend; sie steht als Zähler oben. Die Zahl danach steht als Nenner unten.",
              tag: swapped ? "Zahlenreihenfolge vertauscht" : "Quotient zuordnen",
              rule: "a : b bedeutet a geteilt durch b und wird als $\\displaystyle \\frac{a}{b}$ geschrieben.",
              next: "Ordne zuerst den Dividenden und dann den Divisor den beiden Bruchfeldern zu.",
              row: index,
              short: "Zahl vor und nach dem Doppelpunkt den Bruchfeldern zuordnen.",
            };
          });
          return { ...object, mistakes };
        }) as Content[];
        return { ...step, content, instruction, worked, explanation, hint };
      }
    }

    if (level === 2) {
      const fractions = collectFractions(step.content);
      const gaps = collectNumberGaps(step.content);
      if (fractions.length >= 3 && gaps.length >= 9) {
        worked = [];
        const explanations: string[] = [];
        for (let index = 0; index < 3; index++) {
          const fraction = fractions[index];
          const quotient = fraction.numerator / fraction.denominator;
          worked.push({
            title: `Zeile ${index + 1}: Bruch als Division schreiben`,
            text: `Der Bruchstrich bedeutet „geteilt durch“: Der Zähler ist der Dividend, der Nenner der Divisor.`,
            calc: [`${fraction.numerator}/${fraction.denominator} = ${fraction.numerator} : ${fraction.denominator}`],
          });
          worked.push({
            title: `Zeile ${index + 1}: Division ausführen`,
            text: `Teile den Zähler durch den Nenner, um den Quotienten zu erhalten.`,
            calc: [`${fraction.numerator} : ${fraction.denominator} = ${quotient}`],
          });
          explanations.push(`${fraction.numerator}/${fraction.denominator} = ${fraction.numerator} : ${fraction.denominator} = ${quotient}`);
        }
        explanation = explanations.join("\n");
        hint = "Schreibe den Zähler vor und den Nenner hinter das Geteiltzeichen. Führe danach jede Division einzeln aus.";
        const content = mapObjects(step.content, (object) => {
          if (object.gap !== "number") return object;
          const index = gapIndex++;
          const rowIndex = Math.floor(index / 3);
          const field = index % 3;
          const fraction = fractions[rowIndex];
          const row = rowIndex * 2 + (field === 2 ? 1 : 0);
          return rewriteMistakes(object, row, (value) => field === 0
            ? value === fraction.denominator
              ? { message: "Zähler und Nenner sind vertauscht: Der Zähler des Bruchs steht vor dem Geteiltzeichen.", why: "Der Bruch wird in derselben Reihenfolge als Division geschrieben.", tag: "Zähler als Dividend", rule: "Zähler : Nenner ist die Quotientenschreibweise eines Bruchs.", next: "Übernimm den Zähler als erste Zahl des Quotienten.", short: "Zähler zuerst schreiben." }
              : { message: "Im Dividend steht der Zähler des Bruchs.", why: "Der Bruchstrich bedeutet Teilen; der Zähler ist die Zahl, die geteilt wird.", tag: "Dividend bestimmen", rule: "Bei a/b = a : b bleibt a als Dividend vorn.", next: "Lies die Zahl oberhalb des Bruchstrichs ab und schreibe sie vor das Geteiltzeichen.", short: "Zähler als Dividend notieren." }
            : field === 1
              ? value === fraction.numerator
                ? { message: "Zähler und Nenner sind vertauscht: Der Nenner steht hinter dem Geteiltzeichen.", why: "Der Nenner gibt an, durch welche Zahl der Zähler geteilt wird.", tag: "Nenner als Divisor", rule: "Bei a/b = a : b steht b als Divisor hinten.", next: "Lies die Zahl unter dem Bruchstrich ab und schreibe sie hinter das Geteiltzeichen.", short: "Nenner als Divisor notieren." }
                : { message: "Der Nenner des Bruchs ist der Divisor.", why: "Der Nenner gibt an, durch welche Zahl der Zähler geteilt wird.", tag: "Divisor bestimmen", rule: "Bei a/b = a : b steht b als Divisor hinten.", next: "Übernimm den Nenner als zweite Zahl des Quotienten.", short: "Nenner als Divisor notieren." }
              : value === fraction.numerator - fraction.denominator
                ? { message: "Das Ergebnis entspricht einer Subtraktion statt der verlangten Division.", why: "Der Bruchstrich bedeutet Teilen; gesucht ist der Quotient aus Zähler und Nenner.", tag: "Quotient berechnen", rule: "Zähler : Nenner ergibt den Wert des Bruchs.", next: "Dividiere den Zähler durch den Nenner und prüfe das Ergebnis durch Multiplikation zurück.", short: "Zähler durch Nenner teilen." }
                : { message: "Prüfe das Ergebnis der Division.", why: "Gesucht ist der Quotient aus Zähler und Nenner.", tag: "Quotient prüfen", rule: "Zähler : Nenner ergibt den Wert des Bruchs.", next: "Dividiere den Zähler durch den Nenner und prüfe das Ergebnis durch Multiplikation zurück.", short: "Zähler durch Nenner teilen." });
          }) as Content[];
        return { ...step, content, worked, explanation, hint };
      }
    }

    if (level === 3) {
      const firstRow = step.content[0];
      const secondRow = step.content[1];
      const firstParts = isObj(firstRow) && firstRow.t === "text" && Array.isArray(firstRow.parts) ? firstRow.parts : [];
      const secondParts = isObj(secondRow) && secondRow.t === "text" && Array.isArray(secondRow.parts) ? secondRow.parts : [];
      const quotientText = firstParts.find((part) => typeof part === "string" && /^\s*\d+\s*:\s*\d+/u.test(part));
      const quotient = typeof quotientText === "string" ? quotientText.match(/^\s*(\d+)\s*:\s*(\d+)/u) : null;
      const firstFraction = collectFractions(firstRow ?? [])[0];
      const secondFraction = collectFractions(secondRow ?? []).at(-1);
      const denominatorText = secondParts.find((part) => typeof part === "string" && /:\s*\d+\s*=/u.test(part));
      const targetDenominator = typeof denominatorText === "string" ? Number(denominatorText.match(/:\s*(\d+)\s*=/u)?.[1]) : undefined;
      if (quotient && firstFraction && secondFraction && targetDenominator) {
        const dividend = Number(quotient[1]);
        const divisor = Number(quotient[2]);
        const commonDivisor = gcd(dividend, divisor);
        const reducedN = dividend / commonDivisor;
        const reducedD = divisor / commonDivisor;
        const extensionFactor = targetDenominator / secondFraction.denominator;
        const extendedN = secondFraction.numerator * extensionFactor;
        worked = [
          {
            title: "Quotient als Bruch schreiben",
            text: "Die Zahl vor dem Doppelpunkt ist der Zähler, die Zahl dahinter der Nenner.",
            calc: [`${dividend} : ${divisor} = ${dividend}/${divisor}`],
          },
          commonDivisor > 1 ? {
            title: "Bruch vollständig kürzen",
            text: `Der größte gemeinsame Teiler von ${dividend} und ${divisor} ist ${commonDivisor}. Teile Zähler und Nenner durch dieselbe Zahl.`,
            calc: [fracChain(dividend, divisor, ":", commonDivisor, reducedN, reducedD)],
          } : {
            title: "Vollständige Kürzung prüfen",
            text: `Zähler ${dividend} und Nenner ${divisor} haben keinen weiteren gemeinsamen Teiler.`,
            calc: [`${dividend}/${divisor} = ${reducedN}/${reducedD}`],
          },
          {
            title: "Erweiterungsfaktor bestimmen",
            text: `Der vorgegebene Nenner ${targetDenominator} ist ${extensionFactor}-mal so groß wie der Nenner ${secondFraction.denominator} des Ausgangsbruchs.`,
            calc: [`${secondFraction.denominator} · ${extensionFactor} = ${targetDenominator}`],
          },
          {
            title: `Zähler und Nenner mit ${extensionFactor} multiplizieren`,
            text: `Multipliziere Zähler und Nenner mit demselben Faktor ${extensionFactor}, damit der Bruchwert gleich bleibt.`,
            calc: [fracChain(secondFraction.numerator, secondFraction.denominator, "·", extensionFactor, extendedN, targetDenominator)],
          },
        ];
        instruction = "Ergänze die vollständig gekürzte Bruchform und den fehlenden Erweiterungszähler.";
        explanation = `${dividend} : ${divisor} = ${reducedN}/${reducedD}\n${secondFraction.numerator}/${secondFraction.denominator} = ${extendedN}/${targetDenominator}`;
        hint = `Kürze ${dividend}/${divisor} mit ${commonDivisor}. Mit welcher Zahl wird aus ${secondFraction.denominator} die ${targetDenominator}?`;
        const content = mapObjects(step.content, (object) => {
          if (object.gap !== "number") return object;
          const index = gapIndex++;
          if (index === 0 || index === 1) {
            const isNumerator = index === 0;
            return rewriteMistakes(object, 1, (value) => {
              const target = isNumerator ? reducedN : reducedD;
              const swapped = isNumerator ? reducedD : reducedN;
              const factor = target === 0 ? 0 : value / target;
              const partial = commonDivisor > 1 && Number.isInteger(factor) && factor > 1 && commonDivisor % factor === 0;
              if (value === swapped) return {
                message: isNumerator ? "Dieser Wert gehört in das Nennerfeld." : "Dieser Wert gehört in das Zählerfeld.",
                why: "Das Feld fragt nur nach einem Teil des vollständig gekürzten Bruchs.", tag: "Bruchfelder zuordnen",
                rule: "Der Zähler steht oben, der Nenner unten.", next: "Ordne die beiden Ergebnisse der Kürzung dem passenden Feld zu.", short: "Zähler und Nenner richtig zuordnen.",
              };
              if (partial) return {
                message: isNumerator ? "Dieser Zähler gehört zu einer noch nicht vollständig gekürzten Zwischenform." : "Dieser Nenner gehört zu einer noch nicht vollständig gekürzten Zwischenform.",
                why: "Beim Kürzen müssen Zähler und Nenner durch denselben gemeinsamen Teiler geteilt werden.", tag: "Vollständig kürzen",
                rule: "Kürze Zähler und Nenner mit demselben Teiler.", next: "Bestimme den gemeinsamen Teiler und führe die Kürzung bei beiden Zahlen aus.", short: "Zähler und Nenner gemeinsam kürzen.",
              };
              return {
                message: "Prüfe den Wert aus der Kürzung und ordne ihn dem richtigen Bruchfeld zu.",
                why: "Gesucht ist die vollständig gekürzte Form des Quotienten.", tag: "Kürzung prüfen",
                rule: "Beim Kürzen wird oben und unten dieselbe Zahl geteilt.", next: "Vergleiche die Kürzung von Zähler und Nenner und prüfe beide Felder.", short: "Vollständig gekürzten Bruch prüfen.",
              };
            });
          }
          return rewriteMistakes(object, 3, () => ({
            message: "Der Nenner wurde erweitert, aber der Zähler braucht denselben Erweiterungsfaktor.",
            why: "Ein gleichwertiger Bruch entsteht nur, wenn Zähler und Nenner mit derselben Zahl vervielfacht werden.",
            tag: "Gleichwertig erweitern",
            rule: "Beim Erweitern werden Zähler und Nenner mit demselben Faktor multipliziert.",
            next: "Bestimme den Faktor am Nenner und wende ihn auch auf den Zähler an.",
            short: "Zähler mit demselben Faktor erweitern.",
          }));
        }) as Content[];
        return { ...step, instruction, content, worked, explanation, hint };
      }
    }
    return { ...step, content: step.content, ...(worked ? { worked } : {}), explanation, hint };
  });
  return { ...task, steps };
}

function improveGemischtDivision(task: DraftTask, level: number): DraftTask {
  const first = task.steps[0];
  const values = first?.explanation.match(/^(\d+)\s*:\s*(\d+)\s*=\s*(\d+)\s+Rest\s+(\d+)/u);
  if (!first || !values) return task;
  const [, numeratorText, denominatorText, quotientText, remainderText] = values;
  const numerator = Number(numeratorText);
  const denominator = Number(denominatorText);
  const quotient = Number(quotientText);
  const remainder = Number(remainderText);

  const rewriteMistakes = (gap: Obj, row: number, role: "quotient" | "remainder" | "whole" | "fraction-numerator" | "fraction-denominator"): Obj => {
    const source = Array.isArray(gap.mistakes) ? gap.mistakes.filter((item): item is Obj => isObj(item) && typeof item.value === "number") : [];
    const mistakes = new Map<number, Obj>();
    for (const item of source) {
      const value = item.value as number;
      if (value !== gap.answer && !mistakes.has(value)) mistakes.set(value, item);
    }
    return {
      ...gap,
      mistakes: [...mistakes].map(([value, item]) => {
        let message: string;
        let why: string;
        let rule: string;
        let next: string;
        let tag: string;
        let short: string;
        if (role === "quotient") {
          const tooLarge = value > quotient;
          message = tooLarge ? "Diese Zahl vollständiger Gruppen ist zu groß." : "Diese Zahl vollständiger Gruppen ist zu klein.";
          why = tooLarge
            ? "Der Quotient darf nur ganze Nennergruppen zählen, die vollständig in den Zähler passen."
            : "Im Zähler passen noch weitere vollständige Nennergruppen.";
          rule = "Der Quotient zählt vollständige Gruppen; der Rest ist kleiner als eine ganze Gruppe.";
          next = tooLarge
            ? "Prüfe, ob die angegebene Anzahl vollständiger Gruppen den Zähler überschreiten würde."
            : "Prüfe, ob noch eine vollständige Gruppe aus so vielen Teilen wie im Nenner hineinpasst.";
          tag = tooLarge ? "Zu viele Ganze" : "Zu wenige Ganze";
          short = "Nur vollständige Nennergruppen als Ganze zählen.";
        } else if (role === "remainder") {
          message = value === denominator - remainder
            ? "Hier wurde vermutlich die Ergänzung bis zu einer ganzen Gruppe statt der übrigen Teile eingetragen."
            : "Bestimme die Teile, die nach den vollständigen Gruppen noch übrig sind.";
          why = "Der Rest entsteht, nachdem alle vollständigen Nennergruppen vom Zähler abgezogen wurden.";
          rule = "Bei einer Division mit Rest ist der Rest kleiner als der Divisor.";
          next = "Ziehe die Teile der vollständigen Gruppen vom Ausgangszähler ab und prüfe, ob der Rest kleiner als der Nenner ist.";
          tag = "Rest bestimmen";
          short = "Übrige Teile nach den vollständigen Gruppen zählen.";
        } else if (role === "whole") {
          message = "Das Feld für die Ganzen zählt vollständige Gruppen, nicht die übrigen Teile.";
          why = "Der Quotient gibt an, wie viele vollständige Gruppen im Zähler enthalten sind.";
          rule = "Bei der Division mit Rest stehen Quotient und Rest für unterschiedliche Teile des Ergebnisses.";
          next = "Prüfe, welche Zahl vollständige Gruppen zählt und welche Zahl danach noch übrig bleibt.";
          tag = "Ganze zuordnen";
          short = "Den Quotienten als Anzahl der Ganzen eintragen.";
        } else if (role === "fraction-numerator") {
          message = "Im Zähler des Bruchteils steht der Rest nach den vollständigen Gruppen.";
          why = "Der Quotient zählt die Ganzen; die übrigen Teile bilden den Bruchteil.";
          rule = "Der Bruchteil verwendet den Rest als Zähler und den ursprünglichen Divisor als Nenner.";
          next = "Ordne Quotient und Rest den Feldern für ganze Zahl und Bruchteil zu.";
          tag = "Rest zuordnen";
          short = "Den Rest als Zähler des Bruchteils eintragen.";
        } else {
          message = "Der Nenner beschreibt weiter die Größe eines Teils.";
          why = "Beim Umwandeln wird der ursprüngliche Divisor nicht zur Anzahl der Ganzen.";
          rule = "Der Nenner des Bruchteils bleibt der Nenner der Ausgangsbruchzahl.";
          next = "Vergleiche die Teilgröße vor und nach dem Aufteilen in Ganze und Rest.";
          tag = "Nenner beibehalten";
          short = "Den ursprünglichen Nenner beibehalten.";
        }
        return { ...item, value, message, why, tag, rule, next, row, short };
      }),
    };
  };

  const workedDivision: WorkedLine[] = [
    {
      title: "Zähler durch Nenner teilen",
      text: `Ich teile ${numerator} durch ${denominator}. Der Quotient zählt vollständige Gruppen mit je ${denominator} Teilen; der Rest zählt die Teile, die danach noch übrig sind.`,
      calc: [`${numerator} : ${denominator} = ${quotient} Rest ${remainder}`, `${remainder} < ${denominator}`],
    },
    {
      title: "Rest als Bruchteil schreiben",
      text: `${quotient === 1 ? "Die eine vollständige Gruppe enthält" : `Die ${quotient} vollständigen Gruppen enthalten zusammen`} ${quotient * denominator} Teile. Von ${numerator} Teilen ${remainder === 1 ? "bleibt 1 Teil übrig" : `bleiben ${remainder} Teile übrig`}. Da ein Ganzes aus ${denominator} gleich großen Teilen besteht, ist der Rest der Bruchteil ${remainder}/${denominator}.`,
      calc: [`${numerator} = ${quotient} · ${denominator} + ${remainder}`, `${numerator}/${denominator} = ${quotient} ${remainder}/${denominator}`],
    },
  ];

  const steps = task.steps.map((step, stepIndex) => {
    let numberIndex = 0;
    let worked: WorkedLine[] = stepIndex === 0 ? workedDivision : [{
      title: "Übrige Teile als Bruchteil deuten",
      text: `Jedes Ganze enthält ${denominator} gleich große Teile. Nach den vollständigen Gruppen ${remainder === 1 ? "bleibt 1 Teil übrig" : `bleiben ${remainder} Teile übrig`}; ${remainder === 1 ? "dieser bildet" : "diese bilden"} den Bruchteil eines Ganzen.`,
      calc: [`${remainder} von ${denominator} Teilen`, `Bruchteil: ${remainder}/${denominator}`],
    }];
    const content = mapObjects(step.content, (object) => {
      if (object.gap === "number") {
        const index = numberIndex++;
        const role = stepIndex === 0
          ? (["quotient", "remainder", "whole", "fraction-numerator", "fraction-denominator"] as const)[index]
          : undefined;
        return role ? rewriteMistakes(object, index < 2 ? 0 : 1, role) : object;
      }
      if (object.t === "choice" && stepIndex === 1 && Array.isArray(object.options) && Array.isArray(object.answer)) {
        const options = object.options as string[];
        const answerIndex = (object.answer as number[])[0];
        const mistakes = options.flatMap((optionText, option) => {
          if (option === answerIndex) return [];
          const isWhole = /Anzahl der Ganzen/u.test(optionText);
          const isDenominator = /neue Nenner/u.test(optionText);
          const isDiscarded = /fällt weg/u.test(optionText);
          const detail = isWhole ? {
            message: "Der Rest zählt keine weiteren ganzen Gruppen.",
            why: "Eine ganze Gruppe enthält alle Teile eines Ganzen; der Rest bleibt kleiner als eine solche Gruppe.",
            tag: "Ganze und Rest",
            rule: "Der Quotient zählt vollständige Gruppen; ein Rest bezeichnet die noch nicht vollständige Gruppe.",
            next: "Unterscheide die schon vollständigen Gruppen von den Teilen, die noch übrig sind.",
            short: "Quotient und Rest haben unterschiedliche Bedeutungen.",
          } : isDenominator ? {
            message: "Der Rest ändert die Größe der eingeteilten Teile nicht.",
            why: "Der Divisor legt fest, aus wie vielen gleich großen Teilen ein Ganzes besteht.",
            tag: "Teilgröße prüfen",
            rule: "Beim Aufteilen eines Bruchs bleibt der ursprüngliche Nenner erhalten.",
            next: "Prüfe, welche Zahl die Größe eines einzelnen Teils festlegt.",
            short: "Den Divisor als Teilgröße beibehalten.",
          } : isDiscarded ? {
            message: "Auch Teile, die kein vollständiges Ganzes bilden, gehören zur Ausgangsmenge.",
            why: "Die Division mit Rest beschreibt die ganze Menge; ein nicht vollständiger Rest darf nicht verschwinden.",
            tag: "Rest berücksichtigen",
            rule: "Nur bei einer Division ohne Rest besteht das Ergebnis ausschließlich aus Ganzen.",
            next: "Prüfe, ob die Ausgangsmenge vollständig in gleich große Gruppen aufgeht.",
            short: "Den Rest als Anteil der Ausgangsmenge berücksichtigen.",
          } : {
            message: "Prüfe die Bedeutung von Quotient, Rest und Divisor.",
            why: "Die Umwandlung muss sowohl vollständige Gruppen als auch übrig gebliebene Teile erfassen.",
            tag: "Umwandlung prüfen",
            rule: "Der Quotient zählt Ganze; der Rest beschreibt die übrigen Teile.",
            next: "Ordne Quotient, Rest und Divisor den Größen in der gemischten Zahl zu.",
            short: "Ganze und Bruchteil gemeinsam berücksichtigen.",
          };
          return [{ option, ...detail, row: 0 }];
        });
        return { ...object, mistakes };
      }
      return object;
    }) as Content[];
    if (stepIndex > 0 && level === 3) {
      worked = [{
        title: "Vollständige Gruppen bestimmen",
        text: `${quotient === 1 ? "Die eine vollständige Gruppe enthält" : `Die ${quotient} vollständigen Gruppen enthalten jeweils`} ${denominator} Teile und damit ${quotient === 1 ? "" : "zusammen "}${quotient * denominator} Teile.`,
        calc: [`${quotient} · ${denominator} = ${quotient * denominator}`, `${numerator} − ${quotient * denominator} = ${remainder}`],
      }, {
        title: "Rest als Bruchteil deuten",
        text: `Jedes Ganze enthält ${denominator} gleich große Teile. Nach ${quotient === 1 ? "einer vollständigen Gruppe" : `${quotient} vollständigen Gruppen`} ${remainder === 1 ? "bleibt 1 Teil übrig" : `bleiben ${remainder} Teile übrig`}; ${remainder === 1 ? "dieser bildet" : "diese bilden"} den Bruchteil eines Ganzen.`,
        calc: [`${numerator} = ${quotient} · ${denominator} + ${remainder}`, `${remainder === 1 ? "1 Teil" : `${remainder} Teile`} von ${denominator} Teilen`],
      }];
    }
    return {
      ...step,
      content,
      worked,
      ...(stepIndex === 0 ? { hint: `Teile den Zähler durch den Nenner. Der Quotient zählt vollständige Gruppen; prüfe danach, wie viele Teile übrig bleiben.` } : {}),
    };
  });
  return { ...task, steps };
}

function improveQuotientNull(task: DraftTask, level: number): DraftTask {
  type Kind = "zero-numerator" | "zero-positive-divisor" | "same-denominator-comparison" | "zero-divisor" | "empty-distribution" | "zero-recipients" | "zero-denominator" | "other";
  const classify = (statement: string): Kind => {
    const normalized = statement.toLocaleLowerCase("de");
    if (/pizzen kann man nicht auf 0 kinder/u.test(normalized)) return "zero-recipients";
    if (/werden 0 pizzen auf \d+ kinder verteilt/u.test(normalized)) return "empty-distribution";
    if (/0\s*\/\s*\d+\s+ist kleiner als\s+1\s*\/\s*\d+/u.test(normalized)) return "same-denominator-comparison";
    if (/nenner eines bruchs darf keine 0/u.test(normalized)) return "zero-denominator";
    if (/\d+\s*\/\s*0/u.test(normalized) || /\d+\s*:\s*0/u.test(normalized)) return "zero-divisor";
    if (/(?:^|[^\d])0\s*:\s*\d+/u.test(normalized)) return "zero-positive-divisor";
    if (/0\s*:\s*\d+\s*=\s*0/u.test(normalized) || /0\s*\/\s*\d+\s*=\s*(?:0|\d+|1)/u.test(normalized)) return "zero-numerator";
    return "other";
  };
  const feedback = (kind: Kind, selected: string) => {
    if (kind === "zero-numerator") return selected === "richtig" ? {
      message: "Zähler und Nenner haben hier unterschiedliche Aufgaben.",
      why: "Der Nenner gibt an, in wie viele gleich große Teile geteilt wird; er wird nicht automatisch zum Ergebnis.",
      tag: "Zähler und Nenner",
      rule: "Der Zähler zählt vorhandene Teile, der positive Nenner beschreibt die Einteilung eines Ganzen.",
      next: "Stelle dir die Verteilung von 0 Teilen auf eine positive Anzahl von Gruppen vor.",
      short: "Zähler als Anzahl der vorhandenen Teile deuten.",
    } : {
      message: "Prüfe, was ein Zähler von 0 bei positivem Nenner bedeutet.",
      why: "Ein Bruch mit positivem Nenner zählt die Teile, die vorhanden sind.",
      tag: "Nullanteil prüfen",
      rule: "Bei gleichem Nenner entscheidet der Zähler, wie viele gleich große Teile gemeint sind.",
      next: "Vergleiche die Anzahl der gezählten Teile in beiden Brüchen.",
      short: "Die Zähler bei gleichem Nenner vergleichen.",
    };
    if (kind === "same-denominator-comparison") return selected === "richtig" ? {
      message: "Bei gleichem Nenner wurde die Reihenfolge der Zähler nicht beachtet.",
      why: "Beide Brüche beschreiben gleich große Teile, und ihre Zähler unterscheiden sich.",
      tag: "Brüche vergleichen",
      rule: "Bei gleichem positiven Nenner ist der Bruch mit dem kleineren Zähler kleiner.",
      next: "Vergleiche die Zähler, während du den gemeinsamen Nenner gleich lässt.",
      short: "Die Zähler bei gleichem Nenner vergleichen.",
    } : {
      message: "Prüfe die beiden Zähler bei gleichem Nenner.",
      why: "Die Brüche enthalten gleich große Teile; nur die Anzahl dieser Teile ändert sich.",
      tag: "Gleicher Nenner",
      rule: "Bei gleichem positiven Nenner entscheidet die Reihenfolge der Zähler.",
      next: "Ordne die Zähler der Größe nach und übertrage diese Reihenfolge auf die Brüche.",
      short: "Zähler vergleichen und die Reihenfolge übertragen.",
    };
    if (kind === "zero-positive-divisor") return selected === "richtig" ? {
      message: "Der Divisor wird nicht automatisch zum Ergebnis.",
      why: "Der Quotient muss beim Zurückmultiplizieren mit dem positiven Divisor wieder den Zähler ergeben.",
      tag: "Quotient prüfen",
      rule: "Division ist die Umkehraufgabe der Multiplikation.",
      next: "Setze den behaupteten Quotienten in die Multiplikation mit dem Divisor ein.",
      short: "Die Behauptung durch Rückmultiplikation prüfen.",
    } : {
      message: "Prüfe die Verteilung von 0 Teilen auf eine positive Gruppenzahl.",
      why: "Der Zähler gibt die vorhandenen Teile an; der Divisor teilt diese in gleich große Gruppen.",
      tag: "Null teilen",
      rule: "Bei der Division eines Zählers durch eine positive Zahl muss das Produkt aus Quotient und Divisor den Zähler ergeben.",
      next: "Finde eine Zahl, die mit dem Divisor multipliziert den Zähler ergibt.",
      short: "Die Umkehraufgabe zur Division verwenden.",
    };
    if (kind === "empty-distribution") return selected === "richtig" ? {
      message: "Überlege, wie viele Gegenstände verteilt werden.",
      why: "Die Zahl der Gegenstände ist 0, während die Anzahl der Kinder positiv ist.",
      tag: "Null Gegenstände",
      rule: "Werden 0 Gegenstände auf eine positive Kinderzahl verteilt, erhält jedes Kind 0 Gegenstände.",
      next: "Zähle zuerst die vorhandenen Gegenstände und teile diese Anzahl dann auf die Kinder auf.",
      short: "Null vorhandene Gegenstände aufteilen.",
    } : {
      message: "Prüfe die Menge, die tatsächlich verteilt wird.",
      why: "Die Aussage beschreibt eine Verteilung von 0 Gegenständen auf mehrere Kinder.",
      tag: "Verteilung prüfen",
      rule: "Bei einer gerechten Verteilung wird die vorhandene Menge auf die Empfänger aufgeteilt.",
      next: "Überlege, wie viele Gegenstände bei dieser Verteilung für alle zusammen vorhanden sind.",
      short: "Die vorhandene Menge vor dem Verteilen prüfen.",
    };
    if (kind === "zero-divisor" || kind === "zero-denominator" || kind === "zero-recipients") return selected === "richtig" ? {
      message: kind === "zero-recipients" ? "Ohne Empfänger lässt sich keine Verteilung bilden." : "Prüfe, ob eine Einteilung in 0 gleich große Gruppen möglich ist.",
      why: "Bei Divisor 0 gäbe es nichts, auf das verteilt wird. Auch die Probe „? · 0 = Zähler“ geht nie auf.",
      tag: kind === "zero-recipients" ? "Verteilen prüfen" : "Division durch 0",
      rule: "Ein Nenner beziehungsweise Divisor muss eine positive Anzahl gleich großer Teile oder Gruppen angeben.",
      next: "Deute die 0 als Divisor und prüfe, ob die beschriebene Einteilung ausgeführt werden kann.",
      short: "Die Bedeutung des Divisors prüfen.",
    } : {
      message: "Prüfe, welche Zahl die Anzahl der Gruppen oder Teile angibt.",
      why: "Die 0 steht hier im Divisor: Auf 0 kann man nicht verteilen.",
      tag: "Divisor prüfen",
      rule: "Division und Bruchschreibweise benötigen einen positiven Divisor beziehungsweise Nenner.",
      next: "Unterscheide die Zahl der vorhandenen Gegenstände von der Anzahl der Gruppen.",
      short: "Die Rolle des Divisors beachten.",
    };
    return {
      message: "Vergleiche die Aussage mit der Bedeutung von Zähler und Nenner.",
      why: "Die Aussage muss sowohl die gezählten Teile als auch die Einteilung des Ganzen berücksichtigen.",
      tag: "Bruchbedeutung prüfen",
      rule: "Der Nenner beschreibt die Teilgröße und der Zähler die Anzahl der Teile.",
      next: "Lies Zähler und Nenner getrennt und prüfe danach die Aussage.",
      short: "Zähler- und Nennerbedeutung prüfen.",
    };
  };
  const workedFor = (statement: string, isTrue: boolean): WorkedLine => {
    const kind = classify(statement);
    // falsche Gleichungen nicht als Rechnung zeigen: „0/4 = 1“ → „0/4 = 0 ≠ 1“
    const equation = statement.match(/^([\d\s/:]+?) = ([\d\s/]+)$/u);
    const shownStatement = !isTrue && equation && (kind === "zero-numerator" || kind === "zero-positive-divisor")
      ? `${equation[1]} = 0 ≠ ${equation[2]}`
      : !isTrue && equation ? `${equation[1]} ≠ ${equation[2]}` : statement;
    let text: string;
    let calc: string[];
    if (kind === "zero-numerator") {
      text = "Der Zähler gibt an, wie viele Teile gemeint sind. Bei Zähler 0 und positivem Nenner werden keine Teile gezählt; der Anteil ist deshalb 0.";
      calc = [shownStatement, "Keine Teile gezählt → der Anteil ist 0."];
    } else if (kind === "zero-positive-divisor") {
      text = "Der Quotient gibt an, wie viele Teile in jeder Gruppe liegen. Bei 0 vorhandenen Teilen bleibt auch in jeder Gruppe kein Teil.";
      calc = [shownStatement, "0 verteilt auf eine positive Anzahl → 0 für jeden"];
    } else if (kind === "same-denominator-comparison") {
      text = "Beide Brüche haben denselben positiven Nenner und damit gleich große Teile. Deshalb genügt es, die Zähler 0 und 1 zu vergleichen.";
      calc = [shownStatement, "Bei gleichem Nenner entscheidet der Zähler."];
    } else if (kind === "zero-divisor" || kind === "zero-denominator" || kind === "zero-recipients") {
      const division = statement.match(/(\d+)\s*[:/]\s*0/u);
      const positive = division ? Number(division[1]) : undefined;
      text = positive !== undefined
        ? "Eine Division durch 0 müsste rückwärts eine Multiplikation mit 0 ergeben, die wieder den positiven Zähler liefert. Das ist unmöglich; ein Bruch mit Nenner 0 ist nicht definiert."
        : "Der Divisor beziehungsweise Nenner legt die Zahl der gleich großen Gruppen oder Teile fest. Eine Einteilung in 0 Gruppen ist nicht möglich.";
      calc = positive !== undefined
        ? [`${positive} : 0 = x würde x · 0 = ${positive} verlangen.`, "Jede Zahl mal 0 ergibt 0."]
        : [shownStatement, "Durch 0 kann man nicht teilen."];
    } else if (kind === "empty-distribution") {
      text = "Wenn keine Gegenstände verteilt werden, erhält jede vorhandene Person 0 Gegenstände.";
      calc = [shownStatement, "0 Gegenstände auf eine positive Kinderzahl verteilt"];
    } else {
      text = "Prüfe die Bedeutung von Zähler und Nenner und vergleiche die Aussage mit der passenden Bruchregel.";
      calc = [shownStatement];
    }
    return {
      title: "Aussage prüfen",
      text,
      calc: [...calc, `Aussage: ${isTrue ? "richtig" : "falsch"}`],
    };
  };
  const choiceFeedback = (option: string) => {
    if (/durch 0 nicht teilen|:\s*0|\/0/u.test(option)) return {
      message: "Prüfe, ob die 0 hier im Zähler oder im Divisor steht.",
      why: "Nur der Divisor entscheidet, ob eine Division durch 0 vorliegt.",
      tag: "Null einordnen",
      rule: "Ein Quotient x bei Division durch 0 müsste eine Gleichung x · 0 = Zähler erfüllen.",
      next: "Setze die Aussage in die Probe mit einer Multiplikation zurück ein.",
      short: "Die Stelle der 0 und die Probe beachten.",
    };
    if (/größer als 0/u.test(option)) return {
      message: "Die Positivität des Zählers erklärt nicht, warum die Division möglich wäre.",
      why: "Entscheidend ist, ob die 0 im Divisor steht – durch 0 kann man nicht teilen.",
      tag: "Divisor beachten",
      rule: "Der Divisor muss eine positive Anzahl gleich großer Gruppen angeben.",
      next: "Prüfe die Rolle der 0 in der Division, bevor du das Ergebnis beurteilst.",
      short: "Den Divisor statt nur den Zähler prüfen.",
    };
    if (/zähler.*darf/u.test(option)) return {
      message: "Die 0 kann als Zähler auftreten, wenn der Nenner positiv ist.",
      why: "Der Zähler gibt an, wie viele Teile gezählt werden; die Teilgröße wird vom Nenner festgelegt.",
      tag: "Zähler prüfen",
      rule: "Ein Bruch mit Zähler 0 und positivem Nenner ist definiert.",
      next: "Unterscheide, ob die 0 oben oder unten im Bruch steht.",
      short: "Zähler und Nenner unterscheiden.",
    };
    if (/·\s*0\s*=|\*\s*0\s*=/u.test(option)) return {
      message: "Prüfe das Produkt mit dem Faktor 0.",
      why: "Ein Produkt mit dem Faktor 0 hängt nicht vom anderen Faktor ab.",
      tag: "Nullregel",
      rule: "Jede Zahl mal 0 ergibt 0.",
      next: "Setze die angegebene Multiplikation selbst ein und vergleiche beide Seiten.",
      short: "Die Nullregel bei der Multiplikation anwenden.",
    };
    if (/0\s*:\s*\d+\s*=\s*\d+/u.test(option)) return {
      message: "Der Nenner wird nicht automatisch zum Quotienten.",
      why: "Die Division fragt, wie viele gleich große Gruppen im Zähler enthalten sind.",
      tag: "Quotient prüfen",
      rule: "Bei einem Zähler von 0 und einem positiven Divisor sind keine Teile zu verteilen.",
      next: "Prüfe die Division mit der Multiplikation als Gegenprobe.",
      short: "Division mit der Gegenprobe prüfen.",
    };
    if (/=\s*1\b/u.test(option)) return {
      message: "Eine leere Anzahl Teile bildet kein Ganzes.",
      why: "Der Zähler zählt, wie viele Teile vorhanden sind.",
      tag: "Teile zählen",
      rule: "Ein Anteil von 1 entsteht nur, wenn ein ganzes Set aus Nennerteilen gezählt wird.",
      next: "Vergleiche die gezählte Teilmenge mit der Anzahl der Teile im Ganzen.",
      short: "Zähler und Nenner als Teilanzahlen deuten.",
    };
    return {
      message: "Prüfe die Aussage mit der passenden Bedeutung von Zähler, Nenner und Divisor.",
      why: "Die Null kann Zähler oder Divisor sein; diese Rollen führen zu unterschiedlichen Aussagen.",
      tag: "Null einordnen",
      rule: "Der Zähler zählt Teile; der Nenner beziehungsweise Divisor gibt an, in wie viele Teile geteilt oder auf wie viele verteilt wird.",
      next: "Markiere zuerst, wo die 0 steht, und prüfe danach die Rechnung.",
      short: "Die Rolle der Null in der Rechnung bestimmen.",
    };
  };

  const steps = task.steps.map((step) => {
    const worked: WorkedLine[] = [];
    const content = step.content.map((item) => {
      if (item.t === "table" && Array.isArray(item.rows)) {
        const rows = item.rows.map((rawRow, rowIndex) => {
          if (!Array.isArray(rawRow)) return rawRow;
          const statement = allStrings(rawRow[0]).join("");
          const originalGap = findGap(rawRow, "select");
          const options = Array.isArray(originalGap?.options) ? originalGap.options as string[] : ["richtig", "falsch"];
          const answer = typeof originalGap?.answer === "number" ? originalGap.answer : 0;
          const truth = options[answer] === "richtig";
          worked.push(workedFor(statement, truth));
          return rawRow.map((cell) => mapObjects(cell, (object) => {
            if (object.gap !== "select") return object;
            const gapOptions = Array.isArray(object.options) ? object.options as string[] : options;
            const correct = typeof object.answer === "number" ? object.answer : answer;
            const wrongOption = gapOptions.findIndex((_option, index) => index !== correct);
            const detail = feedback(classify(statement), gapOptions[wrongOption] ?? "falsch");
            return { ...object, mistakes: [{ option: wrongOption, ...detail, row: rowIndex, short: worked[rowIndex]?.calc?.[0] ?? statement }] };
          }));
        });
        return { ...item, rows };
      }
      return mapObjects(item, (object) => {
        if (object.t !== "choice" || !Array.isArray(object.options) || !Array.isArray(object.answer)) return object;
        const options = object.options as string[];
        const answers = object.answer as number[];
        const mistakes = options.flatMap((option, index) => {
          if (answers.includes(index)) return [];
          return [{ option: index, ...choiceFeedback(option), row: 1 }];
        });
        return { ...object, mistakes };
      });
    }) as Content[];

    if (worked.length === 0) {
      const instruction = step.instruction;
      const intro = allStrings(task.intro ?? []).join(" ");
      const source = `${instruction} ${intro}`;
      const division = source.match(/(?:^|[^\d])(\d+)\s*:\s*(\d+)/u);
      const positive = division?.[1];
      const divisor = division?.[2];
      if (positive && divisor === "0") {
        worked.push({
          title: "Division durch 0 mit der Probe prüfen",
          text: `Ein Ergebnis für ${positive} : 0 müsste beim Zurückmultiplizieren mit 0 wieder ${positive} ergeben. Ein Produkt mit 0 kann aber nicht positiv sein.`,
          calc: [`${positive} : 0 = x würde x · 0 = ${positive} bedeuten.`, `Für jede Zahl x gilt x · 0 = 0.`],
        });
        worked.push({
          title: "Ergebnis der Probe deuten",
          text: "Die Probe kann nicht stimmen. Deshalb ist eine Division durch 0 nicht definiert.",
          calc: [`${positive} : 0 ist nicht definiert.`],
        });
      } else if (positive && divisor) {
        const statement = `${positive} : ${divisor}`;
        worked.push({
          title: "Division als Verteilung verstehen",
          text: `Bei ${statement} werden ${positive} Gegenstände in ${divisor} gleich große Gruppen verteilt.${positive === "0" ? " Da keine Gegenstände vorhanden sind, erhält jede Gruppe 0 Gegenstände." : ""}`,
          calc: [`${statement} = x bedeutet x · ${divisor} = ${positive}.`],
        });
        worked.push({
          title: "Mit der Multiplikation prüfen",
          text: "Die Umkehraufgabe bestätigt das Ergebnis, wenn das Produkt wieder den Ausgangszähler ergibt.",
          calc: [`0 · ${divisor} = 0`],
        });
      }
    }
    const hint = level === 1
      ? "Wenn die 0 im Zähler steht, frage, wie viele Teile gezählt werden. Prüfe bei der Geschichte, wie viele Gegenstände verteilt werden."
      : level === 2
        ? "Prüfe die Tabelle: Steht die 0 im Zähler oder im Divisor? Was wird dann verteilt?"
        : step.hint;
    return {
      ...step,
      content,
      ...(worked.length ? { worked } : {}),
      ...(worked.length ? { explanation: worked.map((line) => line.calc?.[0] ?? line.text).join("\n") } : {}),
      hint,
    };
  });
  return { ...task, steps };
}

// ---------------------------------------------------------------------------
// Runde 1: Lösungswege aus der Kurz-Erklärung neu setzen.
// Die Klasse-5-Generatoren zerlegen ihre Kurz-Erklärung selbst und lesen dabei Trenn-„ · “ als Malpunkt
// („8 kg : 4 = 2 kg · 10 min : 5“). Hier wird die Erklärung sauber in einzelne Rechnungen zerlegt:
// Trenn-„ · “ nur zwischen zwei vollständigen Aussagen, „, · 5“ bzw. „; : 10“ rechnen mit dem letzten Ergebnis weiter.
// Nur worked und explanation ändern sich – beide gehen nicht in den taskKey ein.

type Step6 = DraftTask["steps"][number];

const AUTO_WORKED_TITLES = new Set([
  "Teilen", "Multiplizieren", "Zusammenzählen", "Unterschied berechnen", "Vergleichen", "Bruch bestimmen",
  "Gleichwertig umformen", "Begründung", "Vorgehen", "Prüfidee", "Rechenweg", "Ergebnis", "Bruch aufschreiben",
  "Zusammenhang der Bruchschritte", "Zusammenhang der Rechenschritte", "Rechnung", "Überlegung", "Aufgabe", "Aussage prüfen",
]);

function isAutoWorked(worked: WorkedLine[] | undefined): boolean {
  return !!worked?.length && worked.every((line) => AUTO_WORKED_TITLES.has(line.title ?? "") || / berechnen$/.test(line.title ?? ""));
}

/** Zerlegt an Stellen, die `at(text, i)` als Trennstelle der Länge n meldet – nur außerhalb von Klammern. */
function splitOutside(text: string, at: (text: string, index: number) => number): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      const length = at(text, i);
      if (length > 0) {
        parts.push(text.slice(start, i));
        start = i + length;
        i = start - 1;
      }
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.replace(/\s+/g, " ").trim()).filter(Boolean);
}

const RELATION = /[=<>≈→]/;
const VERDICT = /^(richtig|falsch):/i;

/** letztes Ergebnis einer Rechnung („48 kg : 6 = 8 kg,“ → „8 kg“) */
function lastResult(line: string): string {
  const tail = line.split("=").pop() ?? "";
  return tail.replace(/\([^)]*\)/g, "").replace(/[,;.]\s*$/, "").trim();
}

function rewriteLine(line: string): string {
  // „20 € : 10 · 1 = 2 €“ → „20 € : 10 = 2 €“
  let out = line.replace(/,\s*$/, "").replace(/( : \d+) · 1 = /g, "$1 = ").trim();
  // „1 1/2 h = 60 min + 1/2 h = 30 min = 90 min“ → „1 1/2 h = 1 h + 1/2 h = 60 min + 30 min = 90 min“
  const mixed = out.match(/^(\d+) (\d+\/\d+) (\p{L}+) = ([\d  .]+) (\p{L}+) \+ \2 \3 = ([\d  .]+) (\p{L}+) = (.+)$/u);
  if (mixed) {
    const [, whole, frac, unit, wholeValue, smallUnit, fracValue, smallUnit2, total] = mixed;
    out = `${whole} ${frac} ${unit} = ${whole} ${unit} + ${frac} ${unit} = ${wholeValue} ${smallUnit} + ${fracValue} ${smallUnit2} = ${total}`;
  }
  // „200 000 = 0 Mio. + 2 HT = 0,2 Mio.“ → ohne die leere Million, Hunderttausender ausgeschrieben
  const million = out.match(/^(.+?) = (\d+) Mio\. \+ (\d) HT = (.+)$/);
  if (million) {
    const [, number, millions, tenths, result] = million;
    out = millions === "0"
      ? `${number} = ${result}, denn ${tenths} Hunderttausender sind ${tenths} Zehntel einer Million.`
      : `${number} = ${millions} Mio. + ${tenths} Hunderttausender = ${result}, denn ${tenths} Hunderttausender sind ${tenths} Zehntel einer Million.`;
  }
  // doppelte Glieder einer Gleichungskette („21/60 = 7/20 = 7/20“)
  if (!/[<>]/.test(out) && !VERDICT.test(out)) {
    const chain = out.split(" = ");
    const unique = chain.filter((part, index) => index === 0 || part.trim() !== chain[index - 1]!.trim());
    // „6/20 = 3/10 = 6/20“: der Bruch hat den gesuchten Nenner schon
    out = unique.length > 2 && unique[0]!.trim() === unique[unique.length - 1]!.trim()
      ? `${unique[0]!.trim()} hat den gesuchten Nenner schon.`
      : unique.join(" = ");
  }
  return out;
}

/** Kurz-Erklärung → einzelne, in sich stimmige Zeilen. */
function explanationToLines(explanation: string): string[] {
  const protectedText = explanation.replace(/z\. B\./g, "ZZBEISPIELZZ");
  // 1. Zeilenumbrüche, „; “ und Satzenden
  const chunks = splitOutside(protectedText, (text, i) => {
    if (text[i] === "\n") return 1;
    if (text[i] === ";" && text[i + 1] === " ") {
      // „3,18; 3,19“ (Aufzählung) bleibt zusammen; getrennt wird zwischen Rechnungen oder vor „· 5“/„: 10“
      const before = text.slice(0, i).split(/;\s/).pop() ?? "";
      const after = text.slice(i + 2).split(/;\s/)[0] ?? "";
      return (RELATION.test(before) && RELATION.test(after)) || /^[·:]\s/.test(after) ? 2 : 0;
    }
    if (text[i] === "." && text[i + 1] === " ") {
      const next = text[i + 2] ?? "";
      const previous = text[i - 1] ?? "";
      if (/\p{Lu}/u.test(next) || (/\d/.test(next) && /[\p{L}%]/u.test(previous) && !/Mio$/.test(text.slice(0, i)))) return 1;
    }
    return 0;
  }).map((chunk) => chunk.replace(/ZZBEISPIELZZ/g, "z. B."));
  const lines: string[] = [];
  for (const chunk of chunks) {
    // 2. Trenn-„ · “ (nicht „, · “): nur zwischen zwei vollständigen Aussagen
    const pieces = splitOutside(chunk, (text, i) => (text.startsWith(" · ", i) && text[i - 1] !== "," ? 3 : 0));
    const joined: string[] = [];
    for (const piece of pieces) {
      const previous = joined[joined.length - 1];
      const separate = previous !== undefined
        && ((RELATION.test(previous) && RELATION.test(piece)) || (VERDICT.test(previous) || VERDICT.test(piece)));
      if (previous === undefined || separate) joined.push(piece);
      else joined[joined.length - 1] = `${previous} · ${piece}`;
    }
    for (const piece of joined) {
      // 3. „48 kg : 6 = 8 kg, · 5 = 40 kg“ → zwei Rechnungen
      const steps = splitOutside(piece, (text, i) => (/^, [·:] /.test(text.slice(i, i + 4)) ? 1 : 0));
      for (const stepText of steps) {
        // 4. „1 min = 60 s: 1/2 min = 30 s“ → Umrechnungszahl und Rechnung getrennt
        const unitColon = stepText.match(/^(.+=\s*[^=:]*\p{L}):\s+(\d.*=.*)$/u);
        if (unitColon && RELATION.test(unitColon[1]!)) lines.push(unitColon[1]!, unitColon[2]!);
        else lines.push(stepText);
      }
    }
  }
  // 5. Weiterrechnen mit dem letzten Ergebnis: „· 5 = 40 kg“ → „8 kg · 5 = 40 kg“
  const out: string[] = [];
  for (const line of lines) {
    const previous = out[out.length - 1];
    if (/^[·:] /.test(line) && previous) out.push(rewriteLine(`${lastResult(previous)} ${line}`));
    else out.push(rewriteLine(line));
  }
  return out.filter(Boolean);
}

function lineTitle(line: string, index: number): string {
  if (VERDICT.test(line)) return `Aussage ${index + 1} prüfen`;
  return /\d/.test(line) && RELATION.test(line) ? "Rechnung" : "Überlegung";
}

function clampRows(value: unknown, max: number): unknown {
  return mapObjects(value, (object) => (typeof object.row === "number" && object.row > max ? { ...object, row: max } : object));
}

function withLines(step: Step6, lines: WorkedLine[]): Step6 {
  const worked = lines.length < 2 && step.hint ? [{ title: "Vorgehen", text: step.hint }, ...lines] : lines;
  const explanation = lines.map((line, index) => (line.calc?.[0] ?? line.text).replace(index < lines.length - 1 ? /\.$/ : /$^/, "")).join("; ");
  return { ...step, worked, explanation, content: clampRows(step.content, worked.length - 1) as Content[] };
}

function rebuildWorkedFromExplanation(step: Step6): Step6 {
  if (!isAutoWorked(step.worked) || !step.explanation) return step;
  const lines = explanationToLines(step.explanation);
  if (!lines.length) return step;
  let verdict = 0;
  return withLines(step, lines.map((line) => {
    const title = lineTitle(line, verdict);
    if (VERDICT.test(line)) verdict++;
    return { title, text: line.replace(VERDICT, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) };
  }));
}

// ---------------------------------------------------------------------------
// Runde 1: gezielte Nachbesserungen je Block (nur Texte, Lösungswege, Fehlerkarten – nichts, was in den taskKey eingeht)

/** Dezimal- oder Bruchzahl aus einer Option („0,25“, „1/4“, „4,10 kg“) */
function optionValue(label: string): number | undefined {
  const clean = label.replace(/\s*(kg|g|km|m|cm|mm|l|ml|s|min|h|€|%)$/u, "").replace(/\s/g, "").trim();
  const fraction = clean.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  if (/^\d+(,\d+)?$/.test(clean)) return Number(clean.replace(",", "."));
  return undefined;
}

const nearly = (a: number, b: number) => Math.abs(a - b) < 1e-9;

interface OptionContext {
  label: string;
  omitted: boolean;
  correctLabels: string[];
  rowText: string;
}

type OptionFeedback = (context: OptionContext) => Obj | undefined;

/** Ersetzt die Karten falscher Auswahl-Optionen (Auswahl-Lücke, Ankreuzen). In Tabellen steht der Zeilentext bereit. */
function retargetOptions(step: Step6, feedback: OptionFeedback): Step6 {
  const patch = (object: Obj, rowText: string): Obj => {
    const options = Array.isArray(object.options) ? object.options.map(String) : undefined;
    if (!options || !Array.isArray(object.mistakes)) return object;
    const answers = Array.isArray(object.answer) ? object.answer as number[] : typeof object.answer === "number" ? [object.answer] : [];
    const correctLabels = answers.map((index) => options[index] ?? "");
    const mistakes = object.mistakes.map((raw) => {
      if (!isObj(raw) || typeof raw.option !== "number") return raw;
      const label = options[raw.option] ?? "";
      const own = feedback({ label, omitted: answers.includes(raw.option), correctLabels, rowText });
      return own ? { ...raw, ...own, short: own.short ?? own.message, row: typeof raw.row === "number" ? raw.row : 0, next: own.next ?? (typeof raw.next === "string" && raw.next ? raw.next : step.hint), nextShow: undefined } : raw;
    });
    return { ...object, mistakes };
  };
  const walk = (value: unknown, rowText: string): unknown => {
    if (Array.isArray(value)) return value.map((item) => walk(item, rowText));
    if (!isObj(value)) return value;
    if (value.t === "table" && Array.isArray(value.rows)) {
      return { ...value, rows: (value.rows as unknown[][]).map((cells) => {
        const text = allStrings(cells[0]).join(" ").trim();
        const fraction = readFraction(cells[0]);
        const label = text || (fraction ? `${fraction.whole ? fraction.whole + " " : ""}${fraction.numerator}/${fraction.denominator}` : "");
        return cells.map((cell) => walk(cell, label));
      }) };
    }
    const copy = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item, rowText)]));
    return (copy.gap === "select" || copy.t === "choice") ? patch(copy, rowText) : copy;
  };
  return { ...step, content: walk(step.content, "") as Content[] };
}

function mapNumberGaps(step: Step6, update: (gap: Obj, index: number) => Obj): Step6 {
  let index = 0;
  return { ...step, content: step.content.map((node) => mapObjects(node, (object) => object.gap === "number" ? update(object, index++) : object) as Content) };
}

function addMistake(gap: Obj, mistake: Obj): Obj {
  const list = Array.isArray(gap.mistakes) ? gap.mistakes.filter(isObj) : [];
  if (typeof mistake.value === "number" && (mistake.value === gap.answer || list.some((item) => item.value === mistake.value))) return gap;
  return { ...gap, mistakes: [...list, mistake] };
}

/** Periodenschreibweise „5,4̅6̅“ → Ganze, Vorperiode, Periode */
function parsePeriodic(label: string): { whole: string; pre: string; period: string } | undefined {
  const match = label.trim().match(/^(\d+),(.+)$/u);
  if (!match) return undefined;
  let pre = "", period = "";
  const chars = [...match[2]!];
  for (let i = 0; i < chars.length; i++) {
    if (!/\d/.test(chars[i]!)) return undefined;
    if (chars[i + 1] === "̅") { period += chars[i]; i++; }
    else if (period) return undefined;
    else pre += chars[i];
  }
  return { whole: match[1]!, pre, period };
}

function periodicFeedback({ label, omitted, correctLabels }: OptionContext): Obj | undefined {
  if (omitted) return undefined;
  const option = parsePeriodic(label);
  const correct = correctLabels.map(parsePeriodic).find(Boolean);
  if (!option || !correct) return undefined;
  const message = option.whole !== correct.whole
    ? "Vor dem Komma steht eine andere Zahl. Die Ganzen bleiben unverändert."
    : !option.period
      ? "Ohne Periodenstrich hört die Zahl nach diesen Stellen auf. Hier wiederholen sich die Ziffern aber immer weiter."
      : option.pre.length > correct.pre.length
        ? /0/.test(option.pre) && !/0/.test(correct.pre)
          ? "Hier steht eine Null zu viel. Sie schiebt die Periode auf eine spätere Stelle."
          : "Vor der Periode stehen hier zu viele Ziffern. Prüfe, ab welcher Stelle sich die Ziffern wiederholen."
        : option.pre.length < correct.pre.length
          ? "Die erste Ziffer nach dem Komma wiederholt sich nicht. Sie gehört nicht unter den Strich."
          : option.period.length > correct.period.length
            ? "Die Periode wird nur einmal überstrichen – nur die Ziffern, die sich wiederholen."
            : option.period.length < correct.period.length
              ? "Es wiederholen sich mehr Ziffern. Der Strich muss über die ganze Periode."
              : "Schreib die Zahl mit mehreren Stellen aus und vergleiche Ziffer für Ziffer.";
  return { message, why: "Der Periodenstrich steht genau über der Ziffernfolge, die sich immer wiederholt – und zwar nur einmal.", tag: "Periodenstrich prüfen" };
}

const PLACE_NAMES_BEFORE = ["Einern", "Zehnern", "Hundertern", "Tausendern", "Zehntausendern"];
const PLACE_NAMES_AFTER = ["Zehnteln", "Hundertsteln", "Tausendsteln", "Zehntausendsteln"];

function digitPlace(option: string, digit: string): string | undefined {
  const [before = "", after = ""] = option.replace(/\s/g, "").split(",");
  const inAfter = after.indexOf(digit);
  if (inAfter >= 0 && before.indexOf(digit) < 0) return PLACE_NAMES_AFTER[inAfter];
  const inBefore = before.lastIndexOf(digit);
  if (inBefore >= 0 && after.indexOf(digit) < 0) return PLACE_NAMES_BEFORE[before.length - 1 - inBefore];
  return undefined;
}

const NEUTRAL_OPTION = { tag: "Auswahl prüfen" };

function polishStep(blockId: string, level: number, step: Step6, stepIndex: number, task: DraftTask): Step6 {
  const id = blockId.replace(/^f6-/, "");
  const hint = step.hint;
  switch (id) {
    case "periodisch-schreibweise":
    case "periodisch-umwandeln":
      return retargetOptions(step, periodicFeedback);
    case "dezimal-nullen":
      return retargetOptions(step, ({ label, omitted, correctLabels }) => {
        if (omitted) return undefined;
        const target = correctLabels.map(optionValue).find((value) => value !== undefined);
        const value = optionValue(label);
        if (target === undefined || value === undefined) return undefined;
        if (nearly(value, target)) return { message: "Das ist gleich viel – aber es geht mit weniger Nullen.", why: "Nullen ganz am Ende nach dem Komma kannst du weglassen.", ...NEUTRAL_OPTION };
        const digits = (text: string) => text.replace(/[^1-9]/g, "");
        const shifted = digits(label) === digits(correctLabels[0] ?? "");
        return shifted
          ? { message: "Hier verschiebt eine Null die Ziffern auf andere Stellen. Nur Nullen ganz am Ende nach dem Komma ändern den Wert nicht.", why: "Eine Null zwischen Komma und Ziffer (oder vor dem Komma) ändert den Stellenwert der Ziffern.", tag: "Stellenwert der Null" }
          : { message: "Hier hat sich eine Ziffer geändert, nicht nur Nullen. Das ist eine andere Zahl.", why: "Gleich sind nur Zahlen, die sich höchstens durch Nullen am Ende nach dem Komma unterscheiden.", tag: "Ziffern vergleichen" };
      });
    case "dezimal-komma-setzen": {
      const place = step.instruction.match(/die (\d) für (?:die )?(\p{L}+) steht/u);
      const bound = step.instruction.match(/(kleiner|größer) als (\d[\d ]*)/u);
      return retargetOptions(step, ({ label, omitted }) => {
        if (omitted) return undefined;
        if (place) {
          const where = digitPlace(label, place[1]!);
          return where ? { message: `In ${label} steht die ${place[1]} bei den ${where}.`, why: "Die Zehntel stehen direkt rechts neben dem Komma, die Einer direkt links davon.", tag: "Stellenwert prüfen" } : undefined;
        }
        if (bound) {
          const before = label.replace(/\s/g, "").split(",")[0] ?? "";
          return { message: `Bei ${label} stehen vor dem Komma ${before} Ganze – das ist nicht ${bound[1]} als ${bound[2]!.trim()}.`, why: "Ob eine Dezimalzahl größer oder kleiner ist, entscheidet zuerst die Zahl vor dem Komma.", tag: "Ganze vergleichen" };
        }
        return undefined;
      });
    }
    case "dezimal-vergleich-zwischen": {
      const bounds = step.explanation.match(/Mit Nullen:\s*([\d,]+)\s*bis\s*([\d,]+)/u);
      if (!bounds) return step;
      const low = Number(bounds[1]!.replace(",", ".")), high = Number(bounds[2]!.replace(",", "."));
      return retargetOptions(step, ({ label, omitted }) => {
        if (omitted) return undefined;
        const value = optionValue(label);
        if (value === undefined) return undefined;
        const message = nearly(value, low) || nearly(value, high)
          ? "Das ist eine der Grenzen selbst. Die Grenzen zählen nicht dazu."
          : value < low
            ? "Diese Zahl ist kleiner als die untere Grenze. Hänge Nullen an und vergleiche Stelle für Stelle."
            : "Diese Zahl ist größer als die obere Grenze. Hänge Nullen an und vergleiche Stelle für Stelle.";
        return { message, why: "Eine Zahl liegt dazwischen, wenn sie größer als die untere und kleiner als die obere Grenze ist.", tag: "Grenzen vergleichen" };
      });
    }
    case "dezimal-vergleich-fehler":
      return retargetOptions(step, ({ label, omitted, rowText }) => {
        if (omitted) return undefined;
        // Begründungs-Karten („… hat recht: …“) kommen gezielt aus dem Generator (reasonCards)
        if (/hat (?:un)?recht:/.test(label)) return undefined;
        if (!rowText) return undefined;
        const equality = /=|gleich/.test(rowText);
        if (label === "richtig") return equality
          ? { message: "Prüfe, ob sich die Zahlen nur durch Nullen am Ende unterscheiden – oder ob eine Null eine Ziffer verschiebt.", why: "Gleich sind Dezimalzahlen nur, wenn jede Ziffer an derselben Stelle steht; nur Nullen am Ende dürfen fehlen.", tag: "Aussage prüfen" }
          : { message: "Vergleiche Stelle für Stelle von links: Die erste Stelle, an der sich die Zahlen unterscheiden, entscheidet – nicht die Anzahl der Stellen.", why: "Mehr Nachkommastellen machen eine Zahl nicht größer.", tag: "Aussage prüfen" };
        if (label === "falsch") return { message: "Hänge Nullen an, bis beide Zahlen gleich viele Nachkommastellen haben. Vergleiche dann noch einmal.", why: "Nullen am Ende nach dem Komma ändern den Wert nicht.", tag: "Aussage prüfen" };
        return undefined;
      });
    case "periodisch-abbrechend-entscheiden":
      return retargetOptions(step, ({ label, omitted }) => {
        if (omitted) return undefined;
        if (label === "abbrechend") return { message: "Kürze vollständig und prüfe: Lässt sich der Nenner auf 10, 100 oder 1000 erweitern? Wenn nicht, geht die Division nie auf.", why: "Nur Brüche, die sich auf 10, 100, 1000 … erweitern lassen, ergeben abbrechende Dezimalzahlen.", tag: "Nenner prüfen" };
        if (label === "periodisch") return { message: "Kürze vollständig und versuche, auf 10, 100 oder 1000 zu erweitern.", why: "Lässt sich ein Bruch auf 10, 100, 1000 … erweitern, bricht die Dezimalzahl ab.", tag: "Nenner prüfen" };
        if (label === "richtig") return { message: "Achte genau auf den Periodenstrich und darauf, ob die Zahl aufhört oder immer weitergeht.", why: "0,2 hört auf, 0,2̅ = 0,222… geht immer weiter – das sind verschiedene Zahlen.", tag: "Aussage prüfen" };
        if (label === "falsch") return { message: "Schreib beide Seiten mit mehreren Stellen aus und vergleiche Ziffer für Ziffer.", why: "Der Periodenstrich steht über den Ziffern, die sich wiederholen.", tag: "Aussage prüfen" };
        return undefined;
      });
    case "periodisch-siebtel":
      return retargetOptions(step, ({ label, omitted }) => {
        if (omitted) return undefined;
        const card = /schneidet nur ab/.test(label)
          ? { message: "Vergleiche die letzte angezeigte Ziffer mit derselben Stelle der ausgeschriebenen Zahl oben.", why: "Beim bloßen Abschneiden stünde dort genau die Ziffer aus der ausgeschriebenen Zahl." }
          : /verrechnet/.test(label)
            ? { message: "Der Rechner rechnet richtig. Er hat aber nur Platz für wenige Stellen.", why: "Ein Taschenrechner zeigt nur eine feste Zahl von Stellen an." }
            : /endet wirklich/.test(label)
              ? { message: "Eine Periode endet nie – sie wiederholt dieselben Ziffern immer weiter.", why: "Bei einer Siebtel-Zahl wiederholen sich sechs Ziffern ohne Ende." }
              : /abbrechende Dezimalzahl/.test(label)
                ? { message: `Bei ${label.match(/^\d+\/7/u)?.[0] ?? "diesem Siebtel"} geht die Division nie auf: 7 ist kein Teiler von 10, 100, 1000 … – die Dezimalzahl hört nicht auf.`, why: "7 ist kein Teiler von 10, 100, 1000 …, deshalb bricht die Division nicht ab." }
                : /aufgerundet/.test(label)
                  ? { message: "Beim Aufrunden würde sich die letzte Ziffer ändern. Vergleiche die Anzeige mit der ausgeschriebenen Zahl.", why: "Die nächste Ziffer entscheidet: 0 bis 4 abrunden, 5 bis 9 aufrunden." }
                  : /abgerundet/.test(label)
                    ? { message: "Vergleiche die letzte angezeigte Ziffer mit derselben Stelle der ausgeschriebenen Zahl oben.", why: "Die nächste Ziffer entscheidet: 0 bis 4 abrunden, 5 bis 9 aufrunden." }
                    : undefined;
        return card ? { ...card, tag: "Anzeige deuten", next: hint } : undefined;
      });
    case "periodisch-muster":
      return retargetOptions(step, ({ label, omitted }) => omitted ? undefined : {
        message: `Vergleiche 1/4 = 0,25 und 1/40 = 0,025: Ist die Zahl größer oder kleiner geworden? Dann rückt das Komma nach ${label === "rechts" ? "links oder rechts" : "rechts oder links"}?`,
        why: "Ein 10-mal so großer Nenner macht die Zahl 10-mal kleiner.", tag: "Muster deuten",
      });
    case "dezimal-groessen":
      return retargetOptions(step, ({ omitted }) => omitted ? undefined : {
        message: "Schreibe beide Angaben als Dezimalzahl in Sekunden und vergleiche sie.", why: "7 Zehntel und 70 Hundertstel können dieselbe Stelle nach dem Komma ergeben – prüfe es mit Nullen am Ende.", tag: "Angaben vergleichen",
      });
    case "dezimal-vergleich-zeichen":
      return retargetOptions(step, ({ label, omitted }) => omitted || !/n$/.test(label) ? undefined : {
        message: `Geh von links nach rechts: Stehen bei den ${label} wirklich verschiedene Ziffern – und davor überall gleiche?`,
        why: "Gesucht ist die erste Stelle von links, an der sich die Ziffern unterscheiden.", tag: "Stellen vergleichen",
      });
    case "dezimal-gleiche-zahlen":
      return retargetOptions(step, ({ label, omitted }) => {
        if (omitted) return undefined;
        const value = optionValue(label);
        if (value === undefined) return undefined;
        const hundredths = Math.round(value * 10000) / 100;
        return { message: `${label} entspricht ${String(hundredths).replace(".", ",")} ${hundredths === 1 ? "Hundertstel" : "Hundertsteln"}. Vergleiche mit dem gefärbten Anteil.`, why: "Gleich sind Zahlen mit demselben Wert – zum Beispiel 1/4 = 25/100 = 0,25.", tag: "Wert vergleichen" };
      });
    case "anteil-vergleichen": {
      let polished = retargetOptions(step, ({ label, omitted, correctLabels }) => {
        if (omitted) return undefined;
        const equalCorrect = correctLabels.some((item) => /gleich groß/.test(item));
        const message = /gleich groß/.test(label)
          ? "Die beiden Anteile sind verschieden groß. Vergleiche sie mit gleichem Nenner."
          : equalCorrect
            ? "Bring beide Anteile auf denselben Nenner – dann siehst du, ob einer größer ist."
            : "Vergleiche noch einmal: Welcher Anteil ist bei gleichem Nenner größer?";
        return { message, why: "Bei gleichem Nenner hat der größere Anteil den größeren Zähler.", tag: "Anteile vergleichen" };
      });
      // vertauschte Zähler (die Zahl der anderen Gruppe)
      const answers: number[] = [];
      mapNumberGaps(polished, (gap) => { if (typeof gap.answer === "number") answers.push(gap.answer); return gap; });
      if (answers.length === 2 && answers[0] !== answers[1]) {
        polished = mapNumberGaps(polished, (gap, index) => addMistake(gap, {
          value: answers[1 - index], message: "Das ist die Zahl aus der anderen Angabe. Lies die Zahl für diese Seite ab.",
          why: "Jeder Anteil gehört zu seiner eigenen Angabe im Text.", tag: "Angaben zuordnen", next: "Vergleiche die beiden Zähler bei gleichem Nenner.", row: 0, short: "Lies die Zahl dieser Seite ab.",
        }));
      }
      return polished;
    }
    case "anteil-ganzes-bestimmen": {
      let polished = retargetOptions(step, ({ label, omitted }) => omitted ? undefined : {
        message: `Rechne die Angabe mit 1 ${label} nach: Passt das Ergebnis rechts dazu?`,
        why: "Rechne zuerst in die kleinere Einheit um (1 min = 60 s, 1 kg = 1000 g …) und nimm dann den Anteil.", tag: "Einheit prüfen",
      });
      const intro = allStrings(task.intro ?? []).join(" ");
      const text = `${intro} ${allStrings(step.content).join(" ")}`;
      const part = text.match(/das sind (\d+) (\p{L}+)/u);
      const share = text.match(/(\d+)\/(\d+)/u);
      if (level === 1 && part && share) {
        polished = mapNumberGaps(polished, (gap) => ({
          ...gap,
          mistakes: (Array.isArray(gap.mistakes) ? gap.mistakes.filter(isObj) : []).map((mistake) => mistake.value === Number(part[1])
            ? { ...mistake, message: `${part[1]} ${part[2]} sind erst ${share[1]}/${share[2]} des Ganzen. Das Ganze ist größer.`, why: "Gesucht ist das Ganze, nicht der gegebene Anteil.", tag: "Ganzes bestimmen" }
            : mistake),
        }));
      }
      return polished;
    }
    case "prozent-anteil-bestimmen":
      return retargetOptions(step, ({ label, omitted }) => {
        if (omitted) return undefined;
        if (/^Es sind nicht|Meldung stimmt/.test(label)) return { message: "Schreibe den Anteil zuerst als Bruch (z. B. „jeder vierte“ = 1/4) und erweitere dann auf den Nenner 100.", why: "Prozent heißt „von 100“. „Jeder …“ beschreibt einen anderen Bruch.", tag: "Anteil umrechnen" };
        return { message: "Vergleiche die beiden Prozentwerte aus dem ersten Schritt noch einmal.", why: "Die höhere Quote hat den größeren Prozentwert.", tag: "Quoten vergleichen" };
      });
    case "bruch-darstellung-pruefen": {
      if (level !== 3) return step;
      // Bildbeschriftungen A–D in fester Reihenfolge (die Reihenfolge der Optionen geht nicht in den taskKey ein)
      return { ...step, content: step.content.map((node) => {
        if (node.t !== "choice" || !node.options.every((option) => /^[A-D]$/.test(option))) return node;
        const order = node.options.map((_, index) => index).sort((a, b) => node.options[a]!.localeCompare(node.options[b]!));
        const newIndex = (old: number) => order.indexOf(old);
        return {
          ...node,
          options: order.map((index) => node.options[index]!),
          answer: node.answer.map(newIndex).sort((a, b) => a - b),
          ...(node.mistakes ? { mistakes: node.mistakes.map((mistake) => ({ ...mistake, option: newIndex(mistake.option) })) } : {}),
        } as Content;
      }) };
    }
    case "bruch-anteil-faerben": {
      const target = step.instruction.match(/Färbe (\d+)\/(\d+)/u);
      if (!target) return step;
      const m = Number(target[1]), n = Number(target[2]);
      return { ...step, content: step.content.map((node) => mapObjects(node, (object) => {
        if (object.gap !== "shade" || !Array.isArray(object.cells) || typeof object.answer !== "number") return object;
        const total = object.cells.length;
        const answer = object.answer;
        const add: Obj[] = [];
        const push = (count: number, message: string, why: string) => {
          if (count > 0 && count !== answer && !add.some((item) => item.count === count)) add.push({ count, message, why, tag: "Anteil färben", next: hint, row: Math.max(0, (step.worked?.length ?? 1) - 1), short: message });
        };
        if (total % n === 0) push(total / n, `Das ist erst 1/${n}. Du brauchst ${m} solche Teile.`, `1/${n} sind ${total} : ${n} = ${total / n} Kästchen; ${m}/${n} sind ${m}-mal so viele.`);
        push(m, "Der Zähler zählt Teile, nicht Kästchen. Ein Teil besteht aus mehreren Kästchen.", `Ein Teil sind ${total} : ${n} Kästchen.`);
        push(total - answer, "Du hast den Teil gefärbt, der weiß bleiben soll.", "Gefärbt wird der Anteil aus der Aufgabe, nicht der Rest.");
        const existing = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
        return { ...object, mistakes: [...existing, ...add.filter((item) => !existing.some((old) => old.count === item.count))] };
      }) as Content) };
    }
    case "bruch-ganzes-rekonstruieren": {
      const share = step.instruction.match(/ist (\d+)\/(\d+) eines Ganzen/u);
      if (!share) return step;
      const p = Number(share[1]), q = Number(share[2]);
      const shaded = allStrings(step.explanation).join(" ").match(/(?:Fläche hat|umfassen zusammen|sind) (\d+)/u);
      let polished = { ...step, content: step.content.map((node) => mapObjects(node, (object) => {
        if (object.gap !== "shade" || typeof object.answer !== "number") return object;
        const whole = object.answer + (shaded ? Number(shaded[1]) : 0);
        const existing = Array.isArray(object.mistakes) ? object.mistakes.filter(isObj) : [];
        if (!shaded || whole === object.answer || existing.some((item) => item.count === whole)) return object;
        return { ...object, mistakes: [...existing, { count: whole, message: "Die gefärbten Kästchen gehören schon zum Ganzen. Färbe nur die fehlenden dazu.", why: "Das Ganze besteht aus der gefärbten Fläche und den fehlenden Kästchen.", tag: "Ganzes ergänzen", next: hint, row: Math.max(0, (step.worked?.length ?? 1) - 1), short: "Färbe nur die fehlenden Kästchen." }] };
      }) as Content) };
      if (p > 1 && stepIndex === 0) {
        const values: number[] = [];
        mapNumberGaps(polished, (gap) => { if (typeof gap.answer === "number") values.push(gap.answer); return gap; });
        const [unit, whole] = values;
        if (unit !== undefined && whole !== undefined && values.length === 2) {
          const part = unit * p;
          polished = mapNumberGaps(polished, (gap, index) => {
            if (index !== 1) return gap;
            const cleaned = { ...gap, mistakes: (Array.isArray(gap.mistakes) ? gap.mistakes.filter(isObj) : []).filter((mistake) => mistake.value !== whole + 1) };
            const withProduct = addMistake(cleaned, { value: part * q, message: `Die Fläche ist ${p}/${q}, nicht 1/${q}. Bestimme erst, wie viele Kästchen 1/${q} sind.`, why: `${part} Kästchen sind ${p} Teile. Ein Teil sind ${part} : ${p} Kästchen.`, tag: "Ein Teil bestimmen", next: "Bestimme zuerst, wie viele Kästchen ein Teil sind.", row: 1, short: `Erst 1/${q} bestimmen: ${part} : ${p}.` });
            return addMistake(withProduct, { value: whole - part, message: "Das sind nur die fehlenden Kästchen. Gesucht ist das ganze Ganze.", why: "Zum Ganzen gehört auch die gefärbte Fläche.", tag: "Ganzes bestimmen", next: "Zähle die gefärbte Fläche zum Ganzen dazu.", row: 1, short: "Zum Ganzen gehört auch die gefärbte Fläche." });
          });
        }
      }
      return polished;
    }
    case "gemischt-luecken": {
      if (level !== 3) return step;
      return { ...step, content: step.content.map((node) => {
        const fractions = collectFractions(node);
        const mixed = fractions.find((item) => item.whole !== undefined);
        const improper = fractions.find((item) => item.whole === undefined);
        if (!mixed || !improper || mixed.whole === undefined) return node;
        const wholeParts = mixed.whole * mixed.denominator;
        return mapObjects(node, (object) => {
          if (object.gap !== "number" || object.answer !== mixed.denominator || !Array.isArray(object.mistakes)) return object;
          const mistakes = object.mistakes.filter(isObj).filter((mistake) => !(typeof mistake.value === "number" && mistake.value === mixed.denominator + 1 && mistake.value !== wholeParts)).map((mistake) => {
            const value = mistake.value;
            const message = value === wholeParts || value === improper.numerator - mixed.numerator
              ? `${value} sind alle Teilstücke der ${mixed.whole} Ganzen zusammen. Gesucht ist, wie viele Teile ein Ganzes hat.`
              : value === mixed.whole
                ? "Das ist die Anzahl der Ganzen, nicht die Zahl der Teile pro Ganzem."
                : `Prüfe: ${mixed.whole} Ganze · Nenner + ${mixed.numerator} muss ${improper.numerator} ergeben.`;
            return { ...mistake, message, why: "Beide Darstellungen haben denselben Nenner: die Zahl der Teile eines Ganzen.", tag: "Nenner bestimmen" };
          });
          return { ...object, mistakes };
        }) as Content;
      }) };
    }
    case "quotient-situation-zuordnen": {
      const match = step.content.find((node) => node.t === "match");
      // Bildkarten (Klasse 5): links die Zahlen, rechts die Karten – der Lösungsweg von dort passt schon
      if (match?.t !== "match" || match.rightCards) return step;
      const lines: WorkedLine[] = match.left.map((situation, index) => {
        const result = match.right[match.answer[index]!] ?? "";
        const taken = situation.match(/in (\d+) gleiche Stücke geteilt\. Du nimmst (\d+)/u);
        const shared = situation.match(/^(\d+) (\p{L}+) werden gerecht auf (\d+) (\p{L}+) verteilt/u);
        const mixedPart = situation.match(/ganze (\p{L}+) und (\d+) von (\d+) Stücken/u);
        if (taken) return { title: "Teile nehmen", text: `${taken[2]} von ${taken[1]} gleichen Stücken → ${result}` };
        if (shared) return { title: "Gerecht verteilen", text: `${shared[1]} ${shared[2]} auf ${shared[3]} ${shared[4]}: ${shared[1]} : ${shared[3]} = ${result}` };
        if (mixedPart) return { title: "Ganze und Teile", text: `1 Ganzes und ${mixedPart[2]}/${mixedPart[3]} → ${result}` };
        return { title: "Zuordnen", text: `${situation} → ${result}` };
      });
      return withLines({ ...step, worked: undefined }, lines);
    }
    default:
      return step;
  }
}

// ---------------------------------------------------------------------------
// Runde 2: Antwortquoten (Raten darf sich nicht lohnen) und Vielfalt. Neue Varianten bekommen neue Fingerabdrücke;
// eine inhaltlich gleiche Aufgabe behält ihren.

type RandomFn = () => number;
const randomInt = (rng: RandomFn, low: number, high: number) => low + Math.floor(rng() * (high - low + 1));
const pickOne = <T,>(rng: RandomFn, list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;
const decimalText = (value: number, digits: number) => value.toFixed(digits).replace(/\.?0+$/, "").replace(".", ",");
const flipRelation = (relation: string) => (relation === "<" ? ">" : relation === ">" ? "<" : relation);

function compareMistakes(answer: number, row: number): Obj[] {
  const symbols = ["<", "=", ">"];
  return symbols.map((symbol, option) => ({ symbol, option })).filter(({ option }) => option !== answer).map(({ symbol, option }) => {
    const message = symbol === "="
      ? "Die beiden Zahlen sind nicht gleich groß. Hänge Nullen an und vergleiche Stelle für Stelle."
      : symbols[answer] === "="
        ? "Hänge Nullen an, bis beide Zahlen gleich viele Nachkommastellen haben, und vergleiche dann noch einmal."
        : "Vergleiche Stelle für Stelle von links. Die erste Stelle mit verschiedenen Ziffern entscheidet – nicht die Anzahl der Stellen.";
    return { option, message, why: "Gleiche Stellenwerte stehen untereinander; Nullen am Ende nach dem Komma ändern nichts.", tag: "Dezimalzahlen vergleichen", next: "Schreibe beide Zahlen mit gleich vielen Nachkommastellen und vergleiche von links.", row, short: message };
  });
}

/** „a REL b (Stelle: p REL q)“ → „b REL' a (Stelle: q REL' p)“ */
function swapComparisonText(segment: string): string {
  const match = segment.match(/^(\S+) ([<>=]) (\S+)(.*)$/u);
  if (!match) return segment;
  const [, left, relation, right, rest] = match;
  const swappedRest = rest!.replace(/(\d+) ([<>]) (\d+)/u, (_, p: string, r: string, q: string) => `${q} ${flipRelation(r)} ${p}`)
    .replace(/(\d) (\p{L}+) ([<>]) (\d) \2/u, (_, p: string, unit: string, r: string, q: string) => `${q} ${unit} ${flipRelation(r)} ${p} ${unit}`);
  return `${right} ${flipRelation(relation!)} ${left}${swappedRest}`;
}

/** Vergleichszeilen „a [<|=|>] b“ zufällig umdrehen, damit „<“ und „>“ gleich oft richtig sind. */
function balanceComparisons(step: Step6, rng: RandomFn): Step6 {
  const segments = step.explanation.split(/;\s+/);
  let row = -1;
  const content = step.content.map((node) => {
    if (node.t !== "text" || node.parts.length !== 3) return node;
    const [left, rawGap, right] = node.parts;
    const gap = rawGap as unknown;
    if (typeof left !== "string" || typeof right !== "string" || !isObj(gap) || gap.gap !== "select" || !Array.isArray(gap.options) || gap.options.join("") !== "<=>") return node;
    row++;
    const answer = gap.answer as number;
    const swap = answer !== 1 && rng() < 0.5;
    const newAnswer = swap ? 2 - answer : answer;
    if (swap && segments[row]) segments[row] = swapComparisonText(segments[row]!);
    return { ...node, parts: swap ? [`${right.trim()} `, { ...gap, answer: newAnswer, mistakes: compareMistakes(newAnswer, row) }, ` ${left.trim()}`] : [left, { ...gap, mistakes: compareMistakes(answer, row) }, right] } as Content;
  });
  const explanation = segments.join("; ");
  const lines = explanation.split(/;\s+/).map((line) => ({ title: "Rechnung", text: line }));
  return withLines({ ...step, content, explanation }, lines);
}

/** abbrechend-entscheiden Stufe 3: falsche Aussagen teilweise durch ihre richtige Form ersetzen (1–3 richtige). */
function varyTruthTable(step: Step6, rng: RandomFn): Step6 {
  const table = step.content.find((node) => node.t === "table");
  if (table?.t !== "table") return step;
  const segments = step.explanation.split(/;\s+/);
  if (segments.length !== table.rows.length) return step;
  const statements = table.rows.map((cells) => allStrings(cells[0]).join(" ").trim());
  const answers = table.rows.map((cells) => (findGap(cells[1], "select")?.answer as number | undefined));
  const candidates: { row: number; statement: string }[] = [];
  table.rows.forEach((_, row) => {
    if (answers[row] !== 1) return;
    const left = statements[row]!.split(" = ")[0]!;
    const fixed = segments[row]!.match(/^Falsch: (.+?) = (\S+?)(?:\s+–|\.|$)/u);
    const better = segments[row]!.match(/Richtig wäre (\S+?)\.?$/u);
    const right = fixed && fixed[1] === left ? fixed[2] : better?.[1];
    const statement = right ? `${left} = ${right}` : "";
    if (statement && !statements.includes(statement)) candidates.push({ row, statement });
  });
  const target = randomInt(rng, 1, 3);
  const already = answers.filter((answer) => answer === 0).length;
  const convert = new Set<number>();
  while (convert.size < Math.min(target - already, candidates.length) && candidates.length) convert.add(pickOne(rng, candidates).row);
  if (!convert.size) return step;
  const rows = table.rows.map((cells, row) => {
    if (!convert.has(row)) return cells;
    const statement = candidates.find((item) => item.row === row)!.statement;
    segments[row] = `Richtig: ${statement}.`;
    return [[statement], mapObjects(cells[1], (object) => object.gap === "select" ? { ...object, answer: 0, mistakes: [{ option: 1, message: "", row, short: "" }] } : object)] as typeof cells;
  });
  const explanation = segments.join("; ");
  let verdict = 0;
  const lines = segments.map((segment) => ({ title: `Aussage ${++verdict} prüfen`, text: segment }));
  return withLines({ ...step, explanation, content: step.content.map((node) => node === table ? { ...table, rows } : node) }, lines);
}

/** Mehrfachwahl „liegt zwischen“: 2 bis 4 richtige Zahlen statt immer 3. */
function varyBetween(step: Step6, rng: RandomFn): Step6 {
  const bounds = step.explanation.match(/Mit Nullen:\s*([\d,]+)\s*bis\s*([\d,]+)/u);
  const choice = step.content.find((node) => node.t === "choice");
  if (!bounds || choice?.t !== "choice") return step;
  const digits = (bounds[1]!.split(",")[1] ?? "").length;
  const low = Number(bounds[1]!.replace(",", ".")), high = Number(bounds[2]!.replace(",", "."));
  const options = [...choice.options];
  const value = (label: string) => optionValue(label) ?? NaN;
  const inside = (x: number) => x > low + 1e-12 && x < high - 1e-12;
  const target = randomInt(rng, 2, 4);
  const unit = Math.pow(10, -digits);
  const fresh = (want: boolean): string | undefined => {
    for (let attempt = 0; attempt < 60; attempt++) {
      const fine = rng() < 0.5 ? unit : unit / 10;
      const places = fine === unit ? digits : digits + 1;
      const steps = Math.round((high - low) / fine);
      const x = want
        ? low + randomInt(rng, 1, Math.max(1, steps - 1)) * fine
        : rng() < 0.5 ? high + randomInt(rng, 1, 5) * fine : low - randomInt(rng, 1, 5) * fine;
      if (x <= 0 || inside(x) !== want) continue;
      const label = decimalText(x, places);
      if (!options.some((option) => Math.abs(value(option) - x) < 1e-12)) return label;
    }
    return undefined;
  };
  let count = options.filter((option) => inside(value(option))).length;
  for (let guard = 0; guard < 4 && count !== target; guard++) {
    const want = count < target;
    const pool = options.map((option, index) => ({ option, index })).filter(({ option }) => inside(value(option)) !== want);
    const slot = pickOne(rng, pool);
    const label = fresh(want);
    if (!label || !slot) break;
    options[slot.index] = label;
    count = options.filter((option) => inside(value(option))).length;
  }
  const answer = options.map((option, index) => (inside(value(option)) ? index : -1)).filter((index) => index >= 0);
  const correct = answer.map((index) => options[index]!);
  const prefix = step.explanation.split("Mit Nullen:")[0]!.trim();
  const explanation = `${prefix ? prefix + " " : ""}Mit Nullen: ${bounds[1]} bis ${bounds[2]}. Dazwischen liegen ${correct.join("; ")}. Die Grenzen selbst zählen nicht.`;
  const lines: WorkedLine[] = [
    ...(prefix ? [{ title: "Brüche umwandeln", text: prefix.replace(/\.$/, "") }] : []),
    { title: "Grenzen angleichen", text: `Mit Nullen: ${bounds[1]} bis ${bounds[2]}.` },
    ...correct.map((label) => ({ title: "Zahl prüfen", text: `${bounds[1]} < ${label} < ${bounds[2]}` })),
    { title: "Grenzen", text: "Die Grenzen selbst zählen nicht." },
  ];
  const mistakes = options.map((_, option) => answer.includes(option)
    ? { option, message: "Es liegen noch weitere dieser Zahlen dazwischen. Prüfe jede Zahl mit angehängten Nullen.", why: "Eine Zahl liegt dazwischen, wenn sie größer als die untere und kleiner als die obere Grenze ist.", tag: "Alle Zahlen prüfen", next: step.hint, row: 1, short: "Prüfe jede Zahl." }
    : { option, message: "", row: 1, short: "" });
  const node = { ...choice, options, answer, mistakes } as Content;
  return withLines({ ...step, explanation, content: step.content.map((item) => (item === choice ? node : item)) }, lines);
}

/** Mehrfachwahl „natürliche Zahl“ (Stufe 3): 2 bis 4 richtige Brüche statt immer 3. */
function varyNaturalNumbers(step: Step6, rng: RandomFn): Step6 {
  const choice = step.content.find((node) => node.t === "choice");
  if (choice?.t !== "choice") return step;
  const parse = (label: string) => { const m = label.match(/^(\d+)\/(\d+)$/); return m ? [Number(m[1]), Number(m[2])] as const : undefined; };
  const options = [...choice.options];
  if (options.some((option) => !parse(option))) return step;
  const natural = (label: string) => { const [n, d] = parse(label)!; return n % d === 0; };
  const target = randomInt(rng, 2, 4);
  const fresh = (want: boolean): string => {
    for (;;) {
      const d = randomInt(rng, 2, 12);
      const n = want ? d * randomInt(rng, 2, 9) : randomInt(rng, d + 1, 9 * d);
      const label = `${n}/${d}`;
      if ((n % d === 0) === want && !options.includes(label)) return label;
    }
  };
  let count = options.filter(natural).length;
  while (count !== target) {
    const want = count < target;
    const pool = options.map((option, index) => ({ option, index })).filter(({ option }) => natural(option) !== want);
    options[pickOne(rng, pool).index] = fresh(want);
    count = options.filter(natural).length;
  }
  const answer = options.map((option, index) => (natural(option) ? index : -1)).filter((index) => index >= 0);
  const worked: WorkedLine[] = options.map((label) => {
    const [n, d] = parse(label)!;
    const q = Math.floor(n / d), r = n % d;
    return {
      title: "Zähler durch Nenner teilen",
      text: r === 0
        ? `Beim Bruch ${label} bleibt beim Teilen des Zählers durch den Nenner kein Rest; der Quotient ist eine natürliche Zahl.`
        : `Beim Bruch ${label} ${r === 1 ? "bleibt beim Teilen des Zählers durch den Nenner ein Teilstück" : `bleiben beim Teilen des Zählers durch den Nenner ${r} Teilstücke`} übrig; der Quotient ist nicht ganzzahlig.`,
      calc: [r === 0 ? `${n} : ${d} = ${q}` : `${n} : ${d} = ${q} Rest ${r}`],
    };
  });
  const mistakes = options.map((_, option) => ({
    option,
    message: answer.includes(option) ? "Es fehlt noch mindestens ein Bruch, bei dem die Division ohne Rest aufgeht." : "Beim Teilen des Zählers durch den Nenner bleibt ein Rest.",
    why: "Eine natürliche Zahl entsteht, wenn der Quotient ohne Rest herauskommt.", tag: "Teilbarkeit prüfen", rule: "Der Zähler muss ein Vielfaches des Nenners sein.",
    next: "Teile Zähler durch Nenner und achte darauf, ob Teile übrig bleiben.", row: option, short: "Prüfe die Division auf einen Rest.",
  }));
  return { ...step, worked, content: step.content.map((item) => (item === choice ? { ...choice, options, answer, mistakes } as Content : item)) };
}

const MIX_LABEL_WHOLE = "Stimmt nicht: Die Anzahl der Ganzen ist falsch.";
const MIX_LABEL_PART = "Stimmt nicht: Der Bruchteil ist falsch.";
const MIX_LABEL_SWAP = "Stimmt nicht: Zähler und Nenner sind vertauscht.";

/** gemischt-darstellung-pruefen: in Stufe 2 und 3 die Fehlerarten mischen (vor der Nachbesserung). */
function mixClaimTypes(task: DraftTask, level: number, rng: RandomFn): DraftTask {
  const firstChoice = task.steps[0]?.content.find((node) => node.t === "choice");
  const claimIsTrue = firstChoice?.t === "choice" && firstChoice.options[firstChoice.answer[0] ?? -1] === "Stimmt.";
  if (claimIsTrue || task.steps.length < 2) {
    // wahre Behauptung als unechter Bruch: immer „Stimmt.“ – daran ließe sich das Urteil ablesen. Als gemischte Zahl schreiben.
    const improper = allStrings(task.intro ?? []).join(" ").match(/„Das Bild zeigt (\d+)\/(\d+)\.“/u);
    if (!improper) return task;
    const n = Number(improper[1]), d = Number(improper[2]);
    // Stufe 3 behält die Form „unechter Bruch“ – dort kommt sie auch bei „vertauscht“ vor (m = 1)
    if (level === 3 || n <= d || n % d === 0) return task;
    const mixed = `${Math.floor(n / d)} ${n % d}/${d}`;
    const intro = (task.intro ?? []).map((node) => node.t === "text"
      ? { ...node, parts: node.parts.map((part) => (typeof part === "string" ? part.replace(improper[0], `„Das Bild zeigt ${mixed}.“`) : part)) } as Content
      : node);
    return { ...task, intro };
  }
  const actual = readFraction(task.steps[1]!.content);
  const introText = allStrings(task.intro ?? []).join(" ");
  const name = introText.match(/^(\S+) sagt/u)?.[1] ?? "";
  if (!actual || actual.whole === undefined) return task;
  const k = actual.whole, m = actual.numerator, d = actual.denominator;
  const kinds = level <= 2 ? ["whole", "part"] : ["whole", "part", "swap"];
  const kind = pickOne(rng, kinds);
  // Behauptung immer neu setzen (auch bei gleicher Fehlerart), damit die Form sie nicht verrät

  let claim: string;
  let why: string;
  let label: string;
  if (kind === "whole") {
    const wrongK = k + (k > 1 && rng() < 0.5 ? -1 : 1);
    claim = `${wrongK} ${m}/${d}`;
    const full = k === 1 ? "ein volles Ganzes" : `${k} volle Ganze`;
    why = wrongK > k ? `${name} hat das angefangene Ganze mitgezählt. Es sind nur ${full}.` : `Es sind ${full}.`;
    label = MIX_LABEL_WHOLE;
  } else if (kind === "part") {
    const white = d - m !== m && rng() < 0.6;
    claim = white ? `${k} ${d - m}/${d}` : `${k} ${m}/${d + 1}`;
    why = white ? `${name} hat die weißen Teile gezählt. Gefärbt sind ${m}/${d}.` : `Jedes Ganze ist in ${d} Teile geteilt, nicht in ${d + 1}.`;
    label = MIX_LABEL_PART;
  } else {
    if (m > 1) {
      claim = `${k} ${d}/${m}`;
      why = `Der Bruchteil ist ${m}/${d}: ${m} von ${d} Teilen.`;
    } else {
      claim = `${d}/${k * d + m}`;
      why = `Der unechte Bruch ist ${k * d + m}/${d}: Der Nenner ist die Anzahl der Teile eines Ganzen.`;
    }
    label = MIX_LABEL_SWAP;
  }
  const intro = (task.intro ?? []).map((node) => mapObjects(node, (object) => object) as Content).map((node) => node.t === "text"
    ? { ...node, parts: node.parts.map((part) => (typeof part === "string" ? part.replace(/„Das Bild zeigt [^“]+\.“/u, `„Das Bild zeigt ${claim}.“`) : part)) } as Content
    : node);
  const first = task.steps[0]!;
  const content = first.content.map((node) => {
    if (node.t !== "choice" || !node.options.includes(label)) return node;
    const answer = node.options.indexOf(label);
    return { ...node, answer: [answer], mistakes: node.options.map((_, option) => option).filter((option) => option !== answer).map((option) => ({ option, message: "" })) } as Content;
  });
  return { ...task, intro, steps: [{ ...first, content, explanation: why }, ...task.steps.slice(1)] };
}

/** Prüf-Blöcke mit Korrekturschritt: immer beide Schritte, der zweite nur nach „Stimmt nicht“ (showIf) –
 *  sonst verrät die Schrittzahl das Urteil. */
function correctionStepWithShowIf(task: DraftTask, makeCorrection: (task: DraftTask) => Step6 | undefined): DraftTask {
  const first = task.steps[0];
  const choice = first?.content.find((node) => node.t === "choice");
  if (!first || choice?.t !== "choice") return task;
  const trueIndex = choice.options.indexOf("Stimmt.");
  if (trueIndex < 0) return task;
  const equals = choice.options.map((_, index) => index).filter((index) => index !== trueIndex);
  const second = task.steps[1] ?? makeCorrection(task);
  if (!second) return task;
  return { ...task, steps: [first, { ...second, showIf: { step: 0, equals } }, ...task.steps.slice(2)] };
}

/** Fehlender Korrekturschritt (bei „Stimmt.“) – wird nie gezeigt, hält aber die Schrittzahl gleich. */
function addHiddenCorrection(task: DraftTask, blockId: string): DraftTask {
  if (task.steps.length !== 1) return task;
  const first = task.steps[0]!;
  const figure = first.content.find((node) => node.t === "figure");
  const claim = allStrings(task.intro ?? []).join(" ").match(/„[^“]*?(?:(\d+) )?(\d+)\/(\d+)[^“]*“/u);
  if (!figure || !claim) return task;
  const numberGap = (answer: number) => ({ gap: "number", answer });
  if (blockId === "f6-bruch-darstellung-pruefen") {
    const n = Number(claim[2]), d = Number(claim[3]);
    return { ...task, steps: [first, {
      instruction: "Welcher Anteil ist wirklich gefärbt?",
      content: [figure, { t: "text", parts: ["gefärbt: ", { frac: { num: numberGap(n), den: numberGap(d) } }] } as Content],
      hint: "Nenner: alle Teile. Zähler: gefärbte Teile.",
      explanation: `${n} von ${d} Teilen: ${n}/${d}`,
      worked: [
        { title: "Teile zählen", text: `Das Bild hat ${d} gleich große Teile, ${n} davon sind gefärbt.` },
        { title: "Anteil aufschreiben", text: "Zähler: gefärbte Teile, Nenner: alle Teile.", calc: [`${n}/${d}`] },
      ],
    }] };
  }
  const whole = claim[1] ? Number(claim[1]) : Math.floor(Number(claim[2]) / Number(claim[3]));
  const numerator = claim[1] ? Number(claim[2]) : Number(claim[2]) % Number(claim[3]);
  const denominator = Number(claim[3]);
  return { ...task, steps: [first, {
    instruction: "Welche gemischte Zahl zeigt das Bild richtig?",
    content: [figure, { t: "text", parts: [{ frac: { whole: numberGap(whole), num: numberGap(numerator), den: numberGap(denominator) } }] } as Content],
    hint: "Volle Ganze vorn, der Bruchteil des letzten Ganzen dahinter.",
    explanation: `${whole} ${numerator}/${denominator}`,
  }] };
}

/** Vor der Nachbesserung: Varianten, die den Aufgabeninhalt ändern (neue Aufgaben, neue Fingerabdrücke). */
function prepareF6Task(blockId: string, level: number, task: DraftTask, rng: RandomFn): DraftTask {
  if (blockId === "f6-gemischt-darstellung-pruefen") return addHiddenCorrection(mixClaimTypes(task, level, rng), blockId);
  if (blockId === "f6-bruch-darstellung-pruefen" && level === 2) return addHiddenCorrection(task, blockId);
  return task;
}

/** Lösungsweg: eine Zeile, die den Text der vorigen wörtlich wiederholt („Vorgehen“ = „Prüfidee“), fällt weg. */
function dropRepeatedLines(step: Step6): Step6 {
  const worked = step.worked;
  if (!worked || worked.length < 3) return step;
  const keep = worked.filter((line, index) => index === 0 || line.text.trim() !== worked[index - 1]!.text.trim() || (line.calc?.length ?? 0) > 0);
  if (keep.length === worked.length) return step;
  const shift = (row: number) => { let removed = 0; for (let i = 1; i <= row && i < worked.length; i++) if (!keep.includes(worked[i]!)) removed++; return Math.max(0, row - removed); };
  return { ...step, worked: keep, content: step.content.map((node) => mapObjects(node, (object) => (typeof object.row === "number" ? { ...object, row: shift(object.row) } : object)) as Content) };
}

/** Runde 1/2: gezielte Nachbesserungen je Block (Texte, Lösungswege, Fehlerkarten, Antwortquoten). */
function polishF6Task(blockId: string, level: number, task: DraftTask, rng: RandomFn): DraftTask {
  const varied: DraftTask = { ...task, steps: task.steps.map((step, index) => {
    if (blockId === "f6-dezimal-vergleich-zeichen" && level === 2) return balanceComparisons(step, rng);
    if (blockId === "f6-dezimal-vergleich-fehler" && level === 3 && index === 0) return balanceComparisons(step, rng);
    if (blockId === "f6-periodisch-abbrechend-entscheiden" && level === 3) return varyTruthTable(step, rng);
    if (blockId === "f6-dezimal-vergleich-zwischen") return varyBetween(step, rng);
    if (blockId === "f6-gemischt-natuerliche-zahl" && level === 3) return varyNaturalNumbers(step, rng);
    return step;
  }) };
  const polished = { ...varied, steps: varied.steps.map((step, index) => dropRepeatedLines(polishStep(blockId, level, step, index, varied))) };
  if (blockId === "f6-gemischt-darstellung-pruefen" || (blockId === "f6-bruch-darstellung-pruefen" && level === 2)) return correctionStepWithShowIf(polished, () => undefined);
  return polished;
}

// ---------------------------------------------------------------------------
// Runde 2: zusätzliche Aufgabenvarianten (mehr Vielfalt). Sie laufen durch dieselbe Nachbearbeitung wie die
// Klasse-5-Generatoren (completeF6Blocks → prepare/improve/polish). Neue Aufgaben, neue Fingerabdrücke.

type VariantDraft = ReturnType<BlockDef["generate"]>;

const SHARE_THINGS = [
  { thing: "Eine Pizza", ctx: "pizza", the: "der Pizza" },
  { thing: "Ein Kuchen", ctx: "kuchen", the: "des Kuchens" },
  { thing: "Eine Tafel Schokolade", ctx: "schokolade", the: "der Schokolade" },
  { thing: "Ein Beet im Schulgarten", ctx: "beet", the: "des Beets" },
  { thing: "Eine Wassermelone", ctx: "melone", the: "der Melone" },
  { thing: "Ein Stapel Sammelkarten", ctx: "karten", the: "der Karten" },
];
const VARIANT_NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben"];

/** k volle Ganze und ein angefangenes Ganzes (Kreise oder Streifen, nebeneinander) */
function variantMixedPicture(rng: RandomFn, k: number, m: number, d: number): Content {
  const kind = pickOne(rng, d === 2 ? ["circle", "v", "h", "diag"] : ["circle", "v", "h"]);
  const falling = rng() < 0.5;
  const partial = rng() < 0.5 ? k7Range(0, m - 1) : k7Sample(rng, k7Range(0, d - 1), m);
  const items = k7Range(0, k).flatMap((i) => {
    const x = 0.5 + i * 5;
    const shaded = i < k ? k7Range(0, d - 1) : partial;
    if (kind === "diag") {
      const triangles: [number, number][][] = falling
        ? [[[x, 0.5], [x + 4, 0.5], [x, 4.5]], [[x + 4, 0.5], [x + 4, 4.5], [x, 4.5]]]
        : [[[x, 0.5], [x + 4, 0.5], [x + 4, 4.5]], [[x, 0.5], [x + 4, 4.5], [x, 4.5]]];
      return triangles.map((points, j) => k7Poly(points, shaded.includes(j)));
    }
    return kind === "circle" ? k7CircleParts(x + 2, 2.5, 2, d, shaded) : k7RectStrips(x, 0.5, 4, 4, d, shaded, kind === "v" ? "v" : "h");
  });
  return k7Fig((k + 1) * 5, 5, items);
}

function variantBildAblesen(level: number, rng: RandomFn): VariantDraft {
  const d = level === 1 ? 2 : pickOne(rng, [3, 4]);
  const k = level === 1 ? randomInt(rng, 1, 5) : randomInt(rng, 1, 4);
  const m = pickOne(rng, k7Range(1, d - 1).filter((value) => k7Gcd(value, d) === 1));
  const total = k * d + m;
  const picture = variantMixedPicture(rng, k, m, d);
  const word = K7_DEN_WORD[d];
  const wholeText = k === 1 ? "1 Ganzes" : `${k} Ganze`;
  const mixedLine = k7Text("gemischte Zahl: ", k7MixedGap(k, m, d, {
    whole: [k7Mistake(k + 1, "Das letzte Ganze ist nicht ganz gefärbt – es zählt nur als Bruchteil.")],
    num: [k7Mistake(d - m, "Du hast die weißen Teile gezählt.")],
  }));
  const fracLine = k7Text("unechter Bruch: ", k7FracGap(total, d, {
    num: [k7Mistake(k + m, `Jedes Ganze besteht aus ${d} ${word}n, nicht aus einem.`), k7Mistake(k * d, "Der Bruchteil am Ende fehlt noch.")],
    den: [k7Mistake(d * (k + 1), "Der Nenner zeigt, in wie viele Teile EIN Ganzes geteilt ist.")],
  }));
  const hint = `Zähle zuerst die ganz gefärbten Figuren. Jede Figur ist in ${d} Teile geteilt.`;
  if (level === 1) {
    return { steps: [
      k7Step("Welche Zahl ist dargestellt? Schreibe als gemischte Zahl.", [picture, mixedLine], hint, `${wholeText} und ${m}/${d} → ${k} ${m}/${d}`),
      k7Step(`Wie viele ${word} sind gefärbt? Schreibe als unechten Bruch.`, [picture, fracLine], `Jedes Ganze sind ${d} ${word}.`, `${k} · ${d} + ${m} = ${total} ${word} → ${total}/${d}`),
    ] };
  }
  return { steps: [k7Step("Welche Zahl ist dargestellt? Schreibe als gemischte Zahl und als unechten Bruch.", [picture, mixedLine, fracLine], hint,
    `${wholeText} und ${m}/${d} → ${k} ${m}/${d}. ${wholeText} = ${k * d} ${word}, dazu ${m} → ${total}/${d}`)] };
}

function variantKuerzenFehler(rng: RandomFn): VariantDraft {
  for (;;) {
    const d = pickOne(rng, [10, 12, 14, 15, 16, 18, 20, 21, 22, 24]);
    const count = randomInt(rng, 6, 8);
    const nums = k7Sample(rng, k7Range(1, d - 1), count).sort((p, q) => p - q);
    const good = nums.filter((n) => k7Gcd(n, d) === 1);
    const bad = nums.filter((n) => k7Gcd(n, d) > 1);
    if (good.length < 2 || bad.length < 2) continue;
    const divisors = k7Range(2, d).filter((t) => d % t === 0);
    return { steps: [k7Step(
      "Welche Brüche kann man nicht kürzen? Wähle alle aus.",
      [k7MultiChoice(rng, good.map((n) => `${n}/${d}`), bad.map((n) => `${n}/${d}`))],
      `Welche Teiler hat ${d}? Ein Bruch lässt sich kürzen, wenn der Zähler einen dieser Teiler auch hat.`,
      `Teiler von ${d}: ${divisors.join(", ")}. Nicht kürzbar: ${good.map((n) => `${n}/${d}`).join(", ")}`,
    )] };
  }
}

/** a/den als endliche Dezimalzahl (den teilt eine Zehnerpotenz): [Nachkommastellen, Wert als Zahl] */
function exactDecimal(numerator: number, denominator: number): number {
  let digits = 0;
  while ((numerator * 10 ** digits) % denominator !== 0) digits++;
  const scaled = (numerator * 10 ** digits) / denominator;
  const text = String(scaled).padStart(digits + 1, "0");
  return Number(digits ? `${text.slice(0, -digits)}.${text.slice(-digits)}` : text);
}
const commaText = (value: number) => String(value).replace(".", ",");

function variantProzentAusBruch(rng: RandomFn): VariantDraft {
  const den = pickOne(rng, [8, 16, 40, 80, 125]);
  const candidates = k7Range(1, den - 1).filter((n) => k7Gcd(n, den) === 1);
  const n = pickOne(rng, candidates);
  const decimal = exactDecimal(n, den);
  const percent = exactDecimal(n * 100, den);
  return { steps: [k7Step(
    `Wandle ${n}/${den} in Prozent um. Dividiere zuerst.`,
    [k7Text({ frac: { num: n, den } }, ` = ${n} : ${den} = `,
      { gap: "number", answer: decimal, decimal: true, width: 6, mistakes: [k7Mistake(exactDecimal(n, 10 ** String(n).length), "Teile den Zähler durch den Nenner.")] },
      " = ",
      { gap: "number", answer: percent, unit: "%", decimal: true, width: 6, mistakes: [k7Mistake(decimal, "Prozent heißt Hundertstel: Das Komma rückt um zwei Stellen nach rechts."), ...(n !== percent ? [k7Mistake(n, "Der Zähler ist nicht der Prozentsatz.")] : [])] })],
    `Rechne ${n} : ${den} schriftlich (${n},0000 : ${den}). Dann: Dezimalzahl → Prozent heißt Komma zwei Stellen nach rechts.`,
    `${n} : ${den} = ${commaText(decimal)} = ${commaText(percent)} %`,
  )] };
}

function variantAnteilSachsituation(rng: RandomFn): VariantDraft {
  const item = pickOne(rng, SHARE_THINGS);
  const pattern = pickOne(rng, [
    { parts: [1, 2], text: (a: string, b: string) => `${a} bekommt halb so viel wie ${b}.` },
    { parts: [5, 1], text: (a: string, b: string) => `${a} bekommt fünfmal so viel wie ${b}.` },
    { parts: [5, 2], text: (a: string, b: string) => `Für je 2 Teile von ${b} bekommt ${a} 5 Teile.` },
    { parts: [4, 3], text: (a: string, b: string) => `Für je 3 Teile von ${b} bekommt ${a} 4 Teile.` },
    { parts: [3, 2, 1], text: (a: string, b: string, c?: string) => `${a} bekommt dreimal so viel wie ${c}, ${b} doppelt so viel wie ${c}.` },
    { parts: [2, 1, 1], text: (a: string, b: string, c?: string) => `${b} und ${c} bekommen gleich viel. ${a} bekommt doppelt so viel wie ${b}.` },
    { parts: [3, 3, 1], text: (a: string, b: string, c?: string) => `${a} und ${b} bekommen gleich viel, jeweils dreimal so viel wie ${c}.` },
    { parts: [4, 1, 1], text: (a: string, b: string, c?: string) => `${b} und ${c} bekommen gleich viel. ${a} bekommt viermal so viel wie ${b}.` },
  ]);
  const names = k7Sample(rng, VARIANT_NAMES, pattern.parts.length);
  const total = pattern.parts.reduce((a, b) => a + b, 0);
  const smallest = Math.min(...pattern.parts);
  const given = pattern.parts.lastIndexOf(smallest);
  const ask = pattern.parts.map((_, i) => i).filter((i) => i === 0 || pattern.parts[i] !== pattern.parts[0]).slice(0, 2);
  // Bild (F030): das Ganze ungeteilt mit den Kindern – die Teilzahl ist gesucht; geteilt und gefärbt erst im Lösungsweg
  const pic = sharePic(item.ctx)!;
  const split: Content = { t: "share", shape: pic.shape, wholes: [splitWhole(pic, total, names.map((name, i) => ({ n: pattern.parts[i]!, color: SHARE_COLORS[i], text: String(pattern.parts[i]), label: name })))] };
  return {
    context: "verhaeltnis: " + item.ctx,
    intro: [k7Text(`${item.thing} wird ganz aufgeteilt. ${pattern.text(names[0]!, names[1]!, names[2])}`), sharePicture(pic, [shareWhole(pic)], names)],
    steps: [
      { ...k7Step(
        `Zerlege das Ganze in gleich große Teile. ${names[given]} bekommt ${smallest === 1 ? "1 Teil" : smallest + " Teile"}. Wie viele Teile bekommen die anderen, wie viele sind es insgesamt?`,
        [{
          t: "table",
          head: [["Kind"], ["Anzahl Teile"]],
          rows: [
            ...names.map((name, i) => [[name], [i === given ? String(smallest) : k7Num(pattern.parts[i]!, { mistakes: pattern.parts[i] === smallest ? [] : [k7Mistake(smallest, "Lies noch einmal: Bekommt " + name + " mehr?")] })]]),
            [[{ bold: "insgesamt" }], [k7Num(total, { mistakes: [k7Mistake(pattern.parts.length, "Zähle die Teile, nicht die Kinder.")] })]],
          ],
        } as Content],
        "„Doppelt so viel“ heißt doppelt so viele Teile, „halb so viel“ halb so viele Teile.",
        names.map((name, i) => `${name} ${pattern.parts[i]}`).join(", ") + ` → zusammen ${total} Teile`,
      ), worked: [
          { title: "Teile je Kind", text: "„Doppelt so viel“ heißt doppelt so viele Teile.", calc: names.map((name, i) => `${name}: ${pattern.parts[i]} ${pattern.parts[i] === 1 ? "Teil" : "Teile"}`) },
          { title: "Teile insgesamt", text: "Alle Teile zusammen bilden das Ganze.", calc: [`${pattern.parts.join(" + ")} = ${total}`], show: [split] },
      ] },
      k7Step(
        `Welchen Anteil ${item.the} bekommt jedes Kind?`,
        ask.map((i) => k7Text(`${names[i]}: `, k7FracGap(pattern.parts[i]!, total, { den: [k7Mistake(total - pattern.parts[i]!, "Im Nenner steht die Anzahl aller Teile.")] }))),
        "Anteil = $\\displaystyle \\frac{\\text{Teile des Kindes}}{\\text{Teile insgesamt}}$",
        ask.map((i) => `${names[i]}: ${pattern.parts[i]}/${total}`).join("; "),
      ),
    ],
  };
}

/** Rechteck aus drei Streifen, teils halbiert, ein Stück evtl. noch einmal halbiert: Sechstel oder Zwölftel */
function variantAnteilAblesen(rng: RandomFn): VariantDraft {
  for (;;) {
    type Leaf = { x: number; y: number; w: number; h: number; units: number };
    let leaves: Leaf[] = [0, 1, 2].map((i) => ({ x: 2 * i, y: 0, w: 2, h: 4, units: 4 }));
    const halve = k7Sample(rng, [0, 1, 2], randomInt(rng, 1, 2));
    leaves = leaves.flatMap((leaf, i) => halve.includes(i) ? [{ ...leaf, h: 2, units: 2 }, { ...leaf, y: 2, h: 2, units: 2 }] : [leaf]);
    const twelfths = rng() < 0.5;
    if (twelfths) {
      const target = pickOne(rng, leaves.filter((leaf) => leaf.units === 2));
      leaves = leaves.flatMap((leaf) => leaf === target ? [{ ...leaf, w: 1, units: 1 }, { ...leaf, x: leaf.x + 1, w: 1, units: 1 }] : [leaf]);
    }
    const chosen = k7Sample(rng, leaves, randomInt(rng, 1, 2));
    const units = chosen.reduce((sum, leaf) => sum + leaf.units, 0);
    const den = twelfths ? 12 : 6;
    const a = twelfths ? units : units / 2;
    if (!Number.isInteger(a) || a >= den || k7Gcd(a, den) !== 1) continue;
    const items = leaves.map((leaf) => k7Poly([[leaf.x + 0.5, leaf.y + 0.5], [leaf.x + leaf.w + 0.5, leaf.y + 0.5], [leaf.x + leaf.w + 0.5, leaf.y + leaf.h + 0.5], [leaf.x + 0.5, leaf.y + leaf.h + 0.5]], chosen.includes(leaf)));
    return { steps: [k7Step(
      "Welcher Anteil der Figur ist gefärbt?",
      [k7Fig(7, 5, items), k7Text("gefärbt: ", k7FracGap(a, den, {
        num: chosen.length !== a ? [k7Mistake(chosen.length, "Die Stücke sind nicht gleich groß. Zähle in Teilen so groß wie das kleinste Stück.")] : [],
        den: leaves.length !== den ? [k7Mistake(leaves.length, "Die Stücke sind nicht gleich groß – du darfst sie nicht einfach zählen. Wie oft passt das kleinste Stück in die Figur?")] : [],
      }))],
      "Die Teile sind nicht gleich groß. Denke dir die ganze Figur in Stücke so groß wie das kleinste Teil zerlegt.",
      `Das kleinste Stück passt ${den}-mal in die Figur. Gefärbt sind so viel wie ${a} kleinste Stücke → ${a}/${den}.`,
    )] };
  }
}

/** Zahlenstrahl ablesen, Stufe 3: mehr Einteilungen und Längen (unechte Brüche und gemischte Zahlen) */
function variantStrahlAblesen(rng: RandomFn): VariantDraft {
  const letters = ["A", "B", "C"];
  const n = pickOne(rng, [2, 3, 4, 5, 6, 8]);
  const end = pickOne(rng, n <= 5 ? [2, 3, 4] : [2, 3]);
  const pool = k7Range(n + 1, end * n - 1).filter((k) => k % n !== 0 && k7Gcd(k, n) === 1);
  const ks = k7Sample(rng, pool, Math.min(pool.length, n >= 3 && rng() < 0.5 ? 3 : 2)).sort((p, q) => p - q);
  const line: Content = { t: "numberline", line: { start: 0, end, step: 1 / n, labelEvery: 1 }, marks: ks.map((k, i) => ({ value: k / n, label: letters[i]! })) };
  return { steps: [k7Step(
    "Gib jeden Punkt als unechten Bruch und als gemischte Zahl an.",
    [line, ...ks.map((k, i) => k7Text(`${letters[i]} = `, k7FracGap(k, n, {
      num: [k7Mistake(k % n, "Zähle die Schritte ab 0, nicht ab der letzten ganzen Zahl."), k7Mistake(k + 1, "Zähle die Schritte noch einmal."), k7Mistake(k - 1, "Zähle die Schritte noch einmal.")],
      den: [k7Mistake(end * n, "Der Nenner zeigt, in wie viele Teile EIN Ganzes geteilt ist.")],
    }), " = ", k7MixedGap(Math.floor(k / n), k % n, n, { num: [k7Mistake(k, "Im Bruchteil stehen nur die Schritte nach der letzten ganzen Zahl.")] })))],
    `Ein Ganzes ist in ${n} Abschnitte geteilt. Zähle ab 0 – oder ab der letzten ganzen Zahl.`,
    ks.map((k, i) => `${letters[i]} = ${k}/${n} = ${Math.floor(k / n)} ${k % n}/${n}`).join("; "),
  )] };
}

const VARIANT_SOURCES: Record<string, { levels: number[]; share: number; generate: (level: number, rng: RandomFn) => VariantDraft }> = {
  "f6-gemischt-bild-ablesen": { levels: [1, 2], share: 0.6, generate: variantBildAblesen },
  "f6-kuerzen-fehler-finden": { levels: [3], share: 0.6, generate: (_, rng) => variantKuerzenFehler(rng) },
  "f6-prozent-aus-bruch": { levels: [3], share: 0.65, generate: (_, rng) => variantProzentAusBruch(rng) },
  "f6-bruch-anteil-sachsituation": { levels: [3], share: 0.5, generate: (_, rng) => variantAnteilSachsituation(rng) },
  "f6-bruch-anteil-ablesen": { levels: [3], share: 0.4, generate: (_, rng) => variantAnteilAblesen(rng) },
  "f6-bruch-zahlenstrahl-ablesen": { levels: [3], share: 0.6, generate: (_, rng) => variantStrahlAblesen(rng) },
};

const VARIANT_BLOCKS = new Map(completeF6Blocks(Object.entries(VARIANT_SOURCES).map(([id, source]) => ({
  id, levels: [1, 2, 3], generate: (level: Level, rng: Rng) => source.generate(level, rng),
} as BlockDef))).map((block) => [block.id, block]));

/** Grundaufgabe: Klasse-5-Generator oder (mit Anteil `share`) eine zusätzliche Variante. */
function baseTask(block: BlockDef, level: Level, rng: Rng): VariantDraft {
  const source = VARIANT_SOURCES[block.id];
  if (source && source.levels.includes(level) && rng() < source.share) return VARIANT_BLOCKS.get(block.id)!.generate(level, rng);
  return block.generate(level, rng);
}

/** Häufige Einzelaufgaben seltener ziehen (die Aufgabe selbst bleibt unverändert). */
function tooCommon(blockId: string, level: number, task: VariantDraft, rng: RandomFn): boolean {
  if (blockId === "f6-bruch-zahlenstrahl-ablesen" && level === 1) {
    const line = task.steps[0]?.content.find((node) => node.t === "numberline");
    const marks = line?.t === "numberline" ? line.marks ?? [] : [];
    return marks.length === 2 && Math.abs(marks[0]!.value + marks[1]!.value - 1) < 1e-9 && rng() < 0.75;
  }
  if (blockId === "f6-bruch-zahlenstrahl-ablesen" && level === 2) {
    // Nenner 4 und 9 lassen nur je eine Aufgabe zu (2/4 bzw. 3/9 und 6/9)
    const line = task.steps[0]?.content.find((node) => node.t === "numberline");
    return line?.t === "numberline" && (Math.abs(line.line.step - 1 / 4) < 1e-9 || Math.abs(line.line.step - 1 / 9) < 1e-9) && rng() < 0.85;
  }
  if (blockId === "f6-bruch-zahlenstrahl-ablesen" && level === 3) {
    // Halbe bis 2: nur die Aufgabe 3/2
    const line = task.steps[0]?.content.find((node) => node.t === "numberline");
    return line?.t === "numberline" && Math.abs(line.line.step - 0.5) < 1e-9 && line.line.end === 2;
  }
  if (blockId === "f6-bruch-zahlenstrahl-eintragen" && level === 1) {
    // 1/2 auf Halben entfällt, 1/3 und 2/3 auf Dritteln seltener (sonst jede siebte Aufgabe gleich)
    const step = task.steps[0]?.content.find((node) => node.t === "numberline");
    const tick = step?.t === "numberline" ? step.line.step : 0;
    return Math.abs(tick - 0.5) < 1e-9 || (Math.abs(tick - 1 / 3) < 1e-9 && rng() < 0.7);
  }
  if (blockId === "f6-dezimal-aus-bruch" && level === 1) {
    return /^1\/2 =/.test(task.steps[1]?.explanation ?? "") && rng() < 0.75;
  }
  return false;
}

/** Zahl einer Tabellenzelle (auch in Bruch- oder Lücken-Objekten). */
function cellAnswer(value: unknown): number | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = cellAnswer(item);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  if (!isObj(value)) return undefined;
  if (value.gap === "number" && typeof value.answer === "number") return value.answer;
  for (const item of Object.values(value)) {
    const found = cellAnswer(item);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** Beschriftung einer Tabellenzelle als Text (ohne Lücken-Artefakte). */
function cellLabel(value: unknown): string {
  return allStrings(value).filter((text) => text.trim() && text !== "number" && text !== "frac").join(" ").replace(/\s+/g, " ").trim();
}

/** Erste Lösungsweg-Zeile ist der Tipp wörtlich („Vorgehen“/„Prüfidee“) – von der Automatik vorangestellt. */
function isHintCopyLine(line: WorkedLine | undefined, step: Step6): boolean {
  const title = line?.title?.trim();
  return !!line && (title === "Vorgehen" || title === "Prüfidee") && line.text.trim() === step.hint.trim();
}

/** Faktischer Fehler in `f6-dezimal-zahlenstrahl-ablesen` L3: Der Generator zählt die Abschnitte der ganzen Linie (0…2), gefragt ist der Abstand 0 bis 1. */
function improveDezimalZahlenstrahlAblesen(task: DraftTask): DraftTask {
  let changed = false;
  const steps = task.steps.map((step) => {
    const line = step.content.find((node) => node.t === "numberline");
    if (line?.t !== "numberline" || !step.worked?.length) return step;
    const sections = Math.round(1 / line.line.step);
    if (!Number.isFinite(sections) || sections < 2) return step;
    let stepChanged = false;
    const worked = step.worked.map((workedLine) => {
      const match = workedLine.text.match(/Zwischen 0 und 1 liegen (\d+) Abschnitte/u);
      if (!match || Number(match[1]) === sections) return workedLine;
      stepChanged = true;
      return { ...workedLine, text: workedLine.text.replace(/Zwischen 0 und 1 liegen \d+ Abschnitte/u, `Zwischen 0 und 1 liegen ${sections} Abschnitte`) };
    });
    if (!stepChanged) return step;
    changed = true;
    return { ...step, worked };
  });
  return changed ? { ...task, steps } : task;
}

/** `f6-periodisch-in-bruch`: Tipp-Zeile durch einen echten Rechenschritt ersetzen. */
function improvePeriodischInBruch(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!isHintCopyLine(step.worked?.[0], step) || !step.worked) return step;
    const explanation = step.explanation.trim();
    if (/^Multipliziere /u.test(step.instruction)) {
      const factor = Number(explanation.match(/·\s*(\d+)/u)?.[1] ?? 0);
      const digits = factor >= 10 ? Math.round(Math.log10(factor)) : 0;
      if (digits >= 1) {
        const first: WorkedLine = { title: "Periode zählen", text: `Die Periode hat ${digits === 1 ? "eine Ziffer" : `${digits} Ziffern`}; das Komma rückt um ${digits === 1 ? "eine Stelle" : `${digits} Stellen`} nach rechts.` };
        return { ...step, worked: [first, ...step.worked.slice(1)] };
      }
    } else if (/^Ziehe die Ausgangszahl ab/u.test(step.instruction)) {
      const first: WorkedLine = { title: "Nachkommastellen abziehen", text: "Die Nachkommastellen beider Zahlen sind gleich; beim Subtrahieren heben sie sich auf." };
      return { ...step, worked: [first, ...step.worked.slice(1)] };
    } else if (/Umkehraufgabe/u.test(step.instruction)) {
      const factor = Number(step.instruction.match(/Du hast (\d+)-mal/u)?.[1] ?? 0);
      if (factor >= 2) {
        const first: WorkedLine = { title: "Umkehraufgabe", text: `${factor} − 1 = ${factor - 1}; die Zahl bleibt also ${factor - 1}-mal übrig.`, calc: [`${factor} − 1 = ${factor - 1}`] };
        return { ...step, worked: [first, ...step.worked.slice(1)] };
      }
    } else if (/^Rechne genauso/u.test(step.instruction)) {
      const pieces = explanation.split(/\s*→\s*/u);
      return { ...step, worked: [
        { title: "Ansatz wie oben", text: "Nimm die Zahl mit der Stufenzahl mal und ziehe die Ausgangszahl ab.", calc: [pieces[0] ?? explanation] },
        { title: "Umkehraufgabe und Kürzen", text: "Teile durch die Differenz und kürze vollständig.", calc: [pieces[1] ?? explanation] },
      ] };
    }
    return step;
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-periodisch-umwandeln`: Divisionskette bzw. Periodenstrich als echten Schritt zeigen. */
function improvePeriodischUmwandeln(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!isHintCopyLine(step.worked?.[0], step) || !step.worked) return step;
    const explanation = step.explanation.trim();
    if (/Periodenstrich/u.test(step.instruction)) {
      return { ...step, worked: [
        { title: "Periode markieren", text: "Schreibe die Zahl aus und markiere die Ziffernfolge, ab der sie sich wiederholt – einmal mit dem Periodenstrich." },
        { title: "Ergebnis", text: "Ziffern vor der Periode bekommen keinen Strich.", calc: [explanation] },
      ] };
    }
    if (/Kürze den Bruch/u.test(step.instruction)) {
      const match = explanation.match(/^(\d+)\/(\d+)\s*=\s*(\d+)\/(\d+)(?:\s*\(gekürzt durch (\d+)\))?/u);
      if (match) {
        const [, n, d, rn, rd, g] = match;
        return { ...step, worked: [
          { title: "Vollständig kürzen", text: g ? `Teile Zähler und Nenner durch ${g}.` : "Teile Zähler und Nenner durch ihren größten gemeinsamen Teiler.", calc: g ? [`${n} : ${g} = ${rn}`, `${d} : ${g} = ${rd}`] : [] },
          { title: "Ergebnis", text: `Der Bruch ist vollständig gekürzt: ${rn}/${rd}.`, calc: [`${n}/${d} = ${rn}/${rd}`] },
        ] };
      }
    }
    if (/Dividiere/u.test(step.instruction)) {
      const table = step.content.find((node) => node.t === "table");
      if (table?.t === "table") {
        const calc = table.rows.map((cells) => {
          const label = cellLabel(cells[0]);
          const quotient = cellAnswer(cells[1]);
          const rest = cellAnswer(cells[2]);
          return label && quotient !== undefined && rest !== undefined ? `${label} = ${quotient} Rest ${rest}` : label;
        }).filter(Boolean);
        return { ...step, worked: [
          { title: "Schriftlich dividieren", text: "Teile Stelle für Stelle; aus jedem Rest werden Zehner der nächsten Stelle.", calc },
          { title: "Periode erkennen", text: explanation },
        ] };
      }
      return { ...step, worked: [
        { title: "Schriftlich dividieren", text: "Teile Stelle für Stelle und schreibe die Reste auf.", calc: [explanation] },
        { title: "Periode erkennen", text: "Wiederholt sich ein Rest, wiederholen sich ab da die Ziffern." },
      ] };
    }
    return step;
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-periodisch-siebtel`: Restekette aus der Tabelle, Periodenlänge mit Begründung. */
function improvePeriodischSiebtel(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!step.worked?.length) return step;
    const explanation = step.explanation.trim();
    if ((isHintCopyLine(step.worked[0], step) || /^Nach \d+ Schritten/u.test(step.worked[0].text)) && /schriftlich/u.test(step.instruction)) {
      const table = step.content.find((node) => node.t === "table");
      if (table?.t === "table" && table.rows.length > 1) {
        const calc = table.rows.slice(1).map((cells) => {
          const label = cellLabel(cells[0]);
          const quotient = cellAnswer(cells[1]);
          const rest = cellAnswer(cells[2]);
          return label && quotient !== undefined && rest !== undefined ? `${label} = ${quotient} Rest ${rest}` : label;
        }).filter(Boolean);
        return { ...step, worked: [
          { title: "Reste der Reihe nach rechnen", text: "Nimm den Rest mal 10 und teile erneut durch 7; so entstehen die Ziffern.", calc },
          { title: "Periode erkennen", text: explanation },
        ] };
      }
    }
    if (/Wie lang ist die Periode/u.test(step.instruction)) {
      const period = explanation.match(/Die Periode (\d+) hat (\d+) Ziffern/u);
      if (period) {
        return { ...step, worked: [
          { title: "Periode ablesen", text: `Die Periode ${period[1]} hat ${period[2]} Ziffern.`, calc: [`Periode ${period[1]}`] },
          { title: "Kontrolle", text: `Bei Siebteln gibt es höchstens sechs verschiedene Reste (1 bis 6); hier wiederholen sich ${period[2]} Ziffern.` },
        ] };
      }
    }
    if (isHintCopyLine(step.worked[0], step)) {
      const lead = explanation.split(", also")[0]?.trim() || explanation;
      const factor = step.hint.match(/=\s*(\d+)\s*Rest/u)?.[1];
      return { ...step, worked: [
        { title: "Ersten Divisionsschritt rechnen", text: factor ? `${lead}; damit beginnt die Periode.` : `${lead}; damit beginnt die Periode.`, calc: [lead] },
        ...step.worked.slice(1),
      ] };
    }
    return step;
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-periodisch-neuntel-regel` L3: Bruch über 99 und Kürzen als echte Zeilen. */
function improvePeriodischNeuntelRegel(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!isHintCopyLine(step.worked?.[0], step) || !step.worked) return step;
    const explanation = step.explanation.trim();
    const match = explanation.match(/^0,[^=]+=\s*(\d+)\/99(?:\s*=\s*(\d+)\/(\d+)\s*\(gekürzt durch (\d+)\)|\s*\(nicht kürzbar\))?/u);
    if (!match) return step;
    const [, period, rn, rd, g] = match;
    const first: WorkedLine = { title: "Periode als Bruch", text: "Zwei Periodenziffern → Nenner 99.", calc: [`${period}/99`] };
    const second: WorkedLine = g
      ? { title: "Kürzen", text: `ggT(${period}, 99) = ${g}.`, calc: [`${period}/99 = ${rn}/${rd}`] }
      : { title: "Prüfen", text: `ggT(${period}, 99) = 1; der Bruch ist bereits vollständig gekürzt.`, calc: [`${period}/99`] };
    return { ...step, worked: [first, second] };
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-dezimal-aus-bruch` L1: Erweitern und Ablesen als echte Rechenzeilen. */
function improveDezimalAusBruch(task: DraftTask, level: number): DraftTask {
  if (level !== 1) return task;
  const steps = task.steps.map((step) => {
    if (!step.worked?.length) return step;
    const explanation = step.explanation.trim();
    if (/Mit welcher Zahl musst du/u.test(step.instruction) && isHintCopyLine(step.worked[0], step)) {
      const m = explanation.match(/^(\d+)\s*·\s*(\d+)\s*=\s*(\d+)$/u);
      const first: WorkedLine = { title: "Erweiterungszahl finden", text: m ? `Gesucht ist ${m[1]} · ? = ${m[3]}; also ist die Erweiterungszahl ${m[2]}.` : "Suche die Zahl, die den Nenner zu 10 oder 100 macht.", calc: [explanation] };
      return { ...step, worked: [first, ...step.worked.slice(1)] };
    }
    if (/Erweitere und schreibe als Dezimalzahl/u.test(step.instruction)) {
      const m = explanation.match(/^(\d+\s+)?(\d+)\/(\d+)\s*=\s*(\d+\s+)?(\d+)\/(\d+)\s*=\s*([\d,]+)$/u);
      if (!m) return step;
      const factor = Number(m[6]) / Number(m[3]);
      return { ...step, worked: [
        { title: "Auf Zehnerbruch erweitern", text: `Zähler und Nenner mit ${factor} multiplizieren.`, calc: [`${m[1] ?? ""}${m[2]}/${m[3]} = ${m[4] ?? ""}${m[5]}/${m[6]}`] },
        { title: "Dezimalzahl ablesen", text: m[6] === "10" ? "Zehntel stehen an der ersten Stelle nach dem Komma." : "Hundertstel stehen an zwei Stellen nach dem Komma.", calc: [`${m[4] ?? ""}${m[5]}/${m[6]} = ${m[7]}`] },
      ] };
    }
    return step;
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-dezimal-groessen` L1: Erweitern und die Größe als Dezimalzahl. */
function improveDezimalGroessen(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!step.worked?.length || !isHintCopyLine(step.worked[0], step)) return step;
    const explanation = step.explanation.trim();
    const first = explanation.match(/^(\d+)\/(\d+)\s*=\s*(\d+)\/(\d+)$/u);
    if (first) {
      const factor = Number(first[4]) / Number(first[2]);
      return { ...step, worked: [
        { title: "Auf Zehnerbruch erweitern", text: `${first[1]}/${first[2]} mit ${factor} erweitern.`, calc: [explanation] },
        { title: "Bruchteil ablesen", text: "Der Bruch liegt jetzt als Zehnerbruch vor.", calc: [`${first[3]}/${first[4]}`] },
      ] };
    }
    const second = explanation.match(/^(\d+)\/(\d+)\s+(\p{L}+)\s*=\s*(\d+)\/(\d+)\s+\3\s*=\s*([\d,]+)\s+\3$/u);
    if (second) {
      return { ...step, worked: [
        { title: "Auf Zehnerbruch erweitern", text: "Schreibe den Bruch zuerst als Zehnerbruch.", calc: [`${second[1]}/${second[2]} ${second[3]} = ${second[4]}/${second[5]} ${second[3]}`] },
        { title: "Als Größe schreiben", text: `Zehntel stehen an der ersten Stelle nach dem Komma.`, calc: [`${second[4]}/${second[5]} ${second[3]} = ${second[6]} ${second[3]}`] },
      ] };
    }
    return step;
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-dezimal-vergleich-zeichen` L1: Stellenwertfolge statt Tipp-Zeile. */
function improveDezimalVergleichZeichen(task: DraftTask, level: number): DraftTask {
  if (level !== 1) return task;
  const steps = task.steps.map((step) => {
    if (!isHintCopyLine(step.worked?.[0], step) || !step.worked) return step;
    const first: WorkedLine = { title: "Stellenwertfolge", text: "Vergleiche von links nach rechts: erst die Ganzen, dann die Zehntel, dann die Hundertstel." };
    return { ...step, worked: [first, ...step.worked.slice(1)] };
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-dezimal-zahlenstrahl-eintragen`: Tipp-Zeile durch Markierungsschritt ersetzen. */
function improveDezimalZahlenstrahlEintragen(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!/^Markiere /u.test(step.instruction)) return step;
    const line = step.content.find((node) => node.t === "numberline");
    if (line?.t !== "numberline" || !line.point) return step;
    const start = line.line.start;
    const count = Math.round((line.point.answer - start) / line.line.step);
    const stepWord = Math.abs(line.line.step - 0.1) < 1e-9 ? "Zehntel" : Math.abs(line.line.step - 0.01) < 1e-9 ? "Hundertstel" : "Teile";
    return { ...step, worked: [
      { title: "Striche zählen", text: start === 0 ? `Vom Nullpunkt ${count} Striche nach rechts; ein Strich ist ein ${stepWord}.` : `Starte bei ${decimalText(start, 2)} und zähle ${count} Striche nach rechts; ein Strich ist ein ${stepWord}.` },
      { title: "Punkt setzen", text: `${decimalText(line.point.answer, 2)} liegt nach ${count} ${count === 1 ? "Strich" : "Strichen"}.` },
    ] };
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-prozent-anteil-bild` L1: Zeilenreihen und Hundertstel als echte Schritte. */
function improveProzentAnteilBild(task: DraftTask, level: number): DraftTask {
  if (level !== 1) return task;
  const steps = task.steps.map((step) => {
    if (!step.worked?.length || !isHintCopyLine(step.worked[0], step)) return step;
    if (/Wie viele der 100 Kästchen/u.test(step.instruction)) {
      const grid = step.content.find((node) => node.t === "grid");
      if (grid?.t !== "grid" || !Array.isArray(grid.filled)) return step;
      const colored = grid.filled.length;
      const full = Math.floor(colored / 10), rest = colored % 10;
      return { ...step, worked: [
        { title: "Kästchen zählen", text: `${full} volle ${full === 1 ? "Reihe" : "Reihen"} und ${rest} einzelne: ${colored} von 100.`, calc: [`${colored} von 100`] },
        { title: "Anteil aufschreiben", text: "Der Zähler zählt die gefärbten Kästchen, der Nenner alle 100.", calc: [`${colored}/100`] },
      ] };
    }
    if (/Schreibe den gefärbten Anteil/u.test(step.instruction)) {
      const fraction = firstFraction(step.content);
      if (!fraction) return step;
      const [n, d] = fraction;
      return { ...step, worked: [
        { title: "Hundertstel als Dezimalzahl", text: "Hundertstel stehen an zwei Stellen nach dem Komma.", calc: [`${n}/${d} = ${decimalText(n / d, 2)}`] },
        { title: "Prozentsatz ablesen", text: "Die Zahl der Hundertstel ist der Prozentsatz.", calc: [`${decimalText(n / d, 2)} = ${n} %`] },
      ] };
    }
    return step;
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-prozent-anteil-bestimmen` L1/L2: Erweiterung mit den konkreten Zahlen. */
function improveProzentAnteilBestimmen(task: DraftTask, level: number): DraftTask {
  if (level === 3) return task;
  const steps = task.steps.map((step) => {
    const m = step.explanation.trim().match(/^(\d+)\/(\d+)\s*=\s*(\d+)\/100\s*=\s*(\d+)\s*%$/u);
    if (!m) return step;
    const [, n, d, n2, percent] = m;
    const factor = 100 / Number(d);
    return { ...step, worked: [
      { title: "Auf Hundertstel erweitern", text: `${n}/${d} mit ${factor} erweitern: ${n} · ${factor} = ${n2}; ${d} · ${factor} = 100.`, calc: [`${n}/${d} = ${n2}/100`] },
      { title: "Prozentsatz ablesen", text: "Der Zähler des Hundertstelbruchs ist der Prozentsatz.", calc: [`${n2}/100 = ${percent} %`] },
    ] };
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-prozent-aus-bruch` L3: Division und Kommaverschiebung als echte Zeilen. */
function improveProzentAusBruch(task: DraftTask, level: number): DraftTask {
  if (level !== 3) return task;
  const steps = task.steps.map((step) => {
    if (!isHintCopyLine(step.worked?.[0], step) || !step.worked) return step;
    const m = step.explanation.trim().match(/^(\d+)\s*:\s*(\d+)\s*=\s*([\d,]+)\s*=\s*([\d,]+)\s*%$/u);
    if (!m) return step;
    const [, n, d, dec, percent] = m;
    return { ...step, worked: [
      { title: "Dividieren", text: `Rechne ${n} : ${d} schriftlich.`, calc: [`${n} : ${d} = ${dec}`] },
      { title: "In Prozent umwandeln", text: "Von der Dezimalzahl zu Prozent rückt das Komma zwei Stellen nach rechts.", calc: [`${dec} = ${percent} %`] },
    ] };
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-anteil-strecke` L1: Länge und Markierung in Schritt 2 zeigen. */
function improveAnteilStrecke(task: DraftTask, level: number): DraftTask {
  if (level !== 1) return task;
  const lastCalc = task.steps[0]?.explanation.split(";").map((part) => part.trim()).filter(Boolean).pop();
  if (!lastCalc) return task;
  const steps = task.steps.map((step, index) => {
    if (index === 0) return step;
    const line = step.content.find((node) => node.t === "numberline");
    if (line?.t !== "numberline" || !line.point) return step;
    const count = Math.round((line.point.answer - line.line.start) / line.line.step);
    return { ...step, worked: [
      { title: "Länge aus Schritt 1", text: `In Schritt 1 wurde berechnet: ${lastCalc}.`, calc: [lastCalc] },
      { title: "Am Zahlenstrahl markieren", text: `${decimalText(line.point.answer, 2)} cm entsprechen ${count} ${count === 1 ? "Strich" : "Strichen"} ab A.` },
    ] };
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

/** `f6-prozent-strecke-schaetzen`: Markierung am Zahlenstrahl begründen. */
function improveProzentStreckeSchaetzen(task: DraftTask): DraftTask {
  const steps = task.steps.map((step) => {
    if (!step.worked?.length || !/^\d+ % liegt bei \d+ von 100\.?$/u.test(step.worked[0].text.trim())) return step;
    const line = step.content.find((node) => node.t === "numberline");
    if (line?.t !== "numberline" || !line.point) return step;
    const value = Math.round(line.point.answer);
    const where = value === 50 ? "genau in der Mitte" : value === 25 ? "bei einem Viertel der Strecke" : value === 75 ? "bei drei Vierteln der Strecke" : value < 50 ? "links der Mitte" : "rechts der Mitte";
    const first: WorkedLine = { title: "Anteil deuten", text: `${value} % = ${value} von 100; die Markierung liegt ${where}.`, calc: [`${value} von 100`] };
    return { ...step, worked: [first, ...step.worked.slice(1)] };
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

function improveF6Task(blockId: string, level: number, task: DraftTask): DraftTask {
  if (blockId === "f6-bruch-anteil-ablesen") return improveAnteilAblesen(task);
  if (blockId === "f6-bruch-darstellung-pruefen") return improveDarstellungPruefen(task, level);
  if (blockId === "f6-bruch-anteil-faerben") return improveAnteilFaerben(task, level);
  if (blockId === "f6-bruch-ergaenzen-ganzes") return improveErgaenzenGanzes(task);
  if (blockId === "f6-bruch-ganzes-rekonstruieren") return improveRekonstruierenGanzes(task);
  if (blockId === "f6-bruch-stammbrueche-vergleichen") return improveStammbruecheVergleichen(task, level);
  if (blockId === "f6-bruch-anteil-sachsituation") return improveAnteilSachsituation(task, level);
  if (blockId === "f6-gemischt-echt-unecht") return improveGemischtEchtUnecht(task, level);
  if (blockId === "f6-gemischt-bild-ablesen") return improveGemischtBildAblesen(task, level);
  if (blockId === "f6-gemischt-in-unecht") return improveGemischtInUnecht(task, level);
  if (blockId === "f6-gemischt-aus-unecht") return improveGemischtAusUnecht(task, level);
  if (blockId === "f6-gemischt-natuerliche-zahl") return improveGemischtNatuerlicheZahl(task, level);
  if (blockId === "f6-gemischt-luecken") return improveGemischtLuecken(task, level);
  if (blockId === "f6-gemischt-bis-ganzes") return improveGemischtBisGanzes(task, level);
  if (blockId === "f6-gemischt-darstellung-pruefen") return improveGemischtDarstellungPruefen(task, level);
  if (blockId === "f6-erweitern-kuerzen-bild") return improveErweiternKuerzenBild(task, level);
  if (blockId === "f6-erweitern-mit-zahl") return improveErweiternMitZahl(task, level);
  if (blockId === "f6-kuerzen-mit-zahl") return improveKuerzenMitZahl(task, level);
  if (blockId === "f6-kuerzen-vollstaendig") return improveKuerzenVollstaendig(task, level);
  if (blockId === "f6-erweitern-kuerzen-zielnenner") return improveErweiternKuerzenZielnenner(task, level);
  if (blockId === "f6-erweitern-kuerzen-luecken") return improveErweiternKuerzenLuecken(task, level);
  if (blockId === "f6-erweitern-gleichwertig-pruefen") return improveErweiternGleichwertigPruefen(task, level);
  if (blockId === "f6-kuerzen-fehler-finden") return improveKuerzenFehlerFinden(task, level);
  if (blockId === "f6-bruch-vergleich-hauptnenner") return improveBruchVergleichHauptnenner(task, level);
  if (blockId === "f6-bruch-vergleich-bild") return improveBruchVergleichBild(task, level);
  if (blockId === "f6-bruch-vergleich-ordnen") return improveBruchVergleichOrdnen(task, level);
  if (blockId === "f6-bruch-zahlenstrahl-ablesen") return improveBruchZahlenstrahlAblesen(task, level);
  if (blockId === "f6-bruch-zahlenstrahl-eintragen") return improveBruchZahlenstrahlEintragen(task, level);
  if (blockId === "f6-bruch-vergleich-benchmark") return improveBruchVergleichBenchmark(task, level);
  if (blockId === "f6-bruch-vergleich-gemischt") return improveBruchVergleichGemischt(task, level);
  if (blockId === "f6-bruch-vergleich-zwischen") return improveBruchVergleichZwischen(task, level);
  if (blockId === "f6-quotient-verteilen") return improveQuotientVerteilen(task, level);
  if (blockId === "f6-quotient-bruch-schreiben") return improveQuotientBruchSchreiben(task, level);
  if (blockId === "f6-quotient-gemischt-division") return improveGemischtDivision(task, level);
  if (blockId === "f6-quotient-null") return improveQuotientNull(task, level);
  if (blockId === "f6-dezimal-zahlenstrahl-ablesen") return improveDezimalZahlenstrahlAblesen(task);
  if (blockId === "f6-periodisch-in-bruch") return improvePeriodischInBruch(task);
  if (blockId === "f6-periodisch-umwandeln") return improvePeriodischUmwandeln(task);
  if (blockId === "f6-periodisch-siebtel") return improvePeriodischSiebtel(task);
  if (blockId === "f6-periodisch-neuntel-regel") return improvePeriodischNeuntelRegel(task);
  if (blockId === "f6-dezimal-aus-bruch") return improveDezimalAusBruch(task, level);
  if (blockId === "f6-dezimal-groessen") return improveDezimalGroessen(task);
  if (blockId === "f6-dezimal-vergleich-zeichen") return improveDezimalVergleichZeichen(task, level);
  if (blockId === "f6-dezimal-zahlenstrahl-eintragen") return improveDezimalZahlenstrahlEintragen(task);
  if (blockId === "f6-prozent-anteil-bild") return improveProzentAnteilBild(task, level);
  if (blockId === "f6-prozent-anteil-bestimmen") return improveProzentAnteilBestimmen(task, level);
  if (blockId === "f6-prozent-aus-bruch") return improveProzentAusBruch(task, level);
  if (blockId === "f6-anteil-strecke") return improveAnteilStrecke(task, level);
  if (blockId === "f6-prozent-strecke-schaetzen") return improveProzentStreckeSchaetzen(task);
  return task;
}

/**
 * Bilder im Lösungsweg (worked.show, Anteilmodell aus dem Klasse-5-Generator) bleiben erhalten, wenn der Lösungsweg hier
 * neu geschrieben wird: das Bild der letzten alten Zeile kommt an die letzte neue Zeile, die übrigen an dieselbe Stelle.
 */
const PICTURE_BLOCKS = new Set(["f6-quotient-verteilen", "f6-bruch-anteil-sachsituation", "f6-bruch-ergaenzen-ganzes"]);
function keepWorkedPictures(blockId: string, before: DraftTask, after: DraftTask): DraftTask {
  if (!PICTURE_BLOCKS.has(blockId)) return after;
  const steps = after.steps.map((step, i) => {
    const old = before.steps[i]?.worked ?? [];
    const lines = step.worked;
    if (!lines?.length || lines.some((line) => line.show) || !old.some((line) => line.show)) return step;
    const worked = lines.map((line) => ({ ...line }));
    old.forEach((line, j) => {
      if (!line.show) return;
      const at = j === old.length - 1 ? worked.length - 1 : Math.min(j, worked.length - 1);
      worked[at] = { ...worked[at], show: [...(worked[at].show ?? []), ...line.show] };
    });
    return { ...step, worked };
  });
  return { ...after, steps };
}

/**
 * Tipps (hint, hintRetry) mit den Zahlen der jeweiligen Aufgabe. Ändert nur Tipptexte, nie Aufgabe, Lösung oder Fehlerkarten.
 */
function tippsF6(blockId: string, level: number, task: DraftTask): DraftTask {
  const steps = task.steps.map((step, index) => {
    const hint = step.hint ?? "";
    if (blockId === "f6-bruch-stammbrueche-vergleichen" && level <= 2 && index === 0) {
      const text = step.worked?.[0]?.text ?? "";
      const same = text.match(/Links sind es (\d+)\/(\d+), rechts (\d+)\/(\d+)\. In beiden Bildern sind gleich viele Stücke gefärbt/u);
      if (same) {
        const a = Number(same[1]), b = same[2], d = same[4];
        return {
          ...step,
          hint: `In beiden Bildern ${a === 1 ? "ist 1 Stück" : `sind ${a} Stücke`} gefärbt. Das Ganze ist einmal in ${b}, einmal in ${d} Stücke geteilt: Welche Stücke sind größer?`,
          hintRetry: `Bei welcher Teilung ist ein einzelnes Stück kleiner, bei ${b} oder bei ${d} Stücken im Ganzen?`,
        };
      }
      const rest = text.match(/Bis zum Ganzen fehlen bei (\d+)\/(\d+) noch (\d+) Stücke?, bei (\d+)\/(\d+) ebenfalls (\d+)/u);
      if (rest) {
        return {
          ...step,
          hint: `Wie viele Stücke fehlen bei ${rest[1]}/${rest[2]} und bei ${rest[4]}/${rest[5]} bis zum Ganzen? Vergleiche die Größe dieser fehlenden Stücke.`,
          hintRetry: `Die fehlenden Stücke sind bei ${rest[2]} und bei ${rest[5]} Stücken im Ganzen verschieden groß. Bei welcher Teilung ist ein Stück kleiner?`,
        };
      }
    }
    if (blockId === "f6-bruch-ganzes-rekonstruieren") {
      const q = Number(step.hintRetry?.match(/^Das Ganze besteht aus (\d+) solchen Teilen\. Wie viele Kästchen fehlen bis dahin\?$/u)?.[1]);
      const colored = Number(step.explanation.match(/Die Fläche hat (\d+) Kästchen/u)?.[1]);
      if (q && colored) return { ...step, hintRetry: `Die gefärbte Fläche hat ${colored} Kästchen, das Ganze also ${q} · ${colored} = ${q * colored}. Wie viele davon sind noch nicht gefärbt?` };
    }
    if (blockId === "f6-bruch-vergleich-hauptnenner" && level === 1) {
      const h = hint.match(/^Mit welcher Zahl wird aus (\d+) die (\d+)\? Multipliziere den Zähler (\d+) mit derselben Zahl\.$/u);
      const old = step.hintRetry?.startsWith("Erweitere zuerst ");
      if (h && old && Number(h[2]) % Number(h[1]) === 0) {
        return { ...step, hintRetry: `Rechne ${h[2]} : ${h[1]}. Mit dieser Zahl erweiterst du den Bruch, also multiplizierst du auch den Zähler ${h[3]} damit.` };
      }
    }
    if (blockId === "f6-dezimal-zahlenstrahl-ablesen" && level === 1) {
      const n = Number(step.hintRetry?.match(/^Zwischen 0 und 1 liegen (\d+) gleich große Abschnitte\. Zusammen ergeben sie 1\.$/u)?.[1]);
      if (n > 1) return { ...step, hintRetry: `Rechne 1 : ${n} = ${String(1 / n).replace(".", ",")}, so viel ist ein Strich. Zähle dann die Striche von 0 bis zum ersten Punkt.` };
    }
    if (blockId === "f6-quotient-null" && level === 1 && index === 0) {
      const n = allStrings(step.content).join(" ").match(/0\/(\d+)/u)?.[1];
      const story = allStrings(step.content).some((line) => /verteilt/u.test(line));
      if (n) {
        return {
          ...step,
          hint: `0/${n} heißt: 0 von ${n} Teilen. Welche Zahl ist das, und was sagt das zu jeder Gleichung${story ? " und zur Verteil-Aussage" : ""}?`,
          hintRetry: `Prüfe 0 : ${n} mit der Umkehraufgabe: Welche Zahl mal ${n} ergibt 0?`,
        };
      }
    }
    if (blockId === "f6-bruch-vergleich-benchmark" && level === 1 && index === 0) {
      const m = hint.match(/^Vergleiche (\d+)\/(\d+) mit 1\/2:/u);
      if (m) {
        const n = Number(m[1]);
        return { ...step, hintRetry: `Rechne 2 · ${n} = ${2 * n} und vergleiche mit ${m[2]}. Kleiner als ${m[2]} heißt unter 1/2, und Zähler größer als Nenner heißt über 1.` };
      }
    }
    if (blockId === "f6-bruch-vergleich-benchmark" && level === 3 && index === 0 && /Feldbezeichnung/u.test(hint)) {
      const m = step.explanation.match(/^(\d+) − (\d+) =/u);
      if (m) {
        return {
          ...step,
          hint: `Wie viele Teile hat ein Ganzes bei ${m[2]}/${m[1]}, und wie viele davon sind schon da?`,
          hintRetry: `Rechne ${m[1]} − ${m[2]}. Das sind die fehlenden Teile, ihr Nenner bleibt ${m[1]}.`,
        };
      }
    }
    if (blockId === "f6-dezimal-vergleich-fehler" && level === 2 && index === 0) {
      const table = step.content.find((node) => node.t === "table");
      const first = table?.t === "table" && table.rows[0] ? cellLabel(table.rows[0][0]) : undefined;
      if (first) {
        const numbers = first.match(/\d+,\d+/gu) ?? [];
        if (numbers.length >= 2) return { ...step, hintRetry: `Vergleiche zuerst die Ganzen von ${numbers[0]} und ${numbers[1]}. Sind sie gleich, entscheidet die erste Stelle nach dem Komma, die sich unterscheidet.` };
        const rowNumbers = (table?.t === "table" ? table.rows : []).flatMap((row) => cellLabel(row[0]).match(/\d+,\d+/gu) ?? []);
        const zeroBase = rowNumbers.find((n) => n.split(",")[1]?.length === 2);
        const decimals = (n: string) => n.split(",")[1]?.length ?? 0;
        const longest = [...rowNumbers].sort((x, y) => decimals(y) - decimals(x))[0];
        const shorter = longest ? rowNumbers.find((n) => decimals(n) < decimals(longest)) : undefined;
        const longPair = longest && shorter ? [longest, shorter] : [];
        if (/Nullen/u.test(first) && zeroBase) return { ...step, hintRetry: `Hänge an ${zeroBase} eine Null an: ${zeroBase}0. Sind ${zeroBase} und ${zeroBase}0 gleich groß?` };
        if (/Nachkommastellen/u.test(first) && longPair.length === 2) return { ...step, hintRetry: `Vergleiche ${longPair[0]} und ${longPair[1]}. Welche Zahl hat mehr Nachkommastellen, welche ist größer?` };
        if (/Nullen/u.test(first)) return { ...step, hintRetry: "Hänge an eine Dezimalzahl eine Null an, zum Beispiel an die Zahl 1,5. Wird sie dadurch größer?" };
        if (/Nachkommastellen/u.test(first)) return { ...step, hintRetry: "Vergleiche zwei Dezimalzahlen mit verschieden vielen Nachkommastellen. Welche Zahl hat mehr Nachkommastellen, welche ist größer?" };
      }
    }
    if (blockId === "f6-periodisch-neuntel-regel" && /Welche Zahl teilt \d+ und 99\?$/u.test(hint)) {
      const lead = hint.match(/^Bei (\S+):/u)?.[1];
      if (lead) {
        return {
          ...step,
          hint: `Bei ${lead}: Welche Ziffern wiederholen sich? Was folgt daraus für Zähler und Nenner?`,
          hintRetry: "Der Nenner hat so viele Neunen, wie die Periode Ziffern hat. Suche danach die größte Zahl, die Zähler und Nenner teilt.",
        };
      }
    }
    if (blockId === "f6-quotient-bruch-schreiben" && level === 3) {
      const m = hint.match(/^Kürze (\d+)\/(\d+) mit \d+\. Mit welcher Zahl wird aus (\d+) die (\d+)\?$/u);
      if (m) {
        return {
          ...step,
          hint: `Welche größte Zahl teilt ${m[1]} und ${m[2]}? Mit welcher Zahl wird aus ${m[3]} die ${m[4]}?`,
          hintRetry: `Teile ${m[1]} und ${m[2]} beide durch diese Zahl. Rechne ${m[4]} : ${m[3]}, das ist der Faktor für den Zähler.`,
        };
      }
    }
    if (blockId === "f6-periodisch-siebtel" && /^Teile \d+ durch 7 und suche/u.test(hint)) {
      const a = Number(step.instruction.match(/Die Periode von (\d+)\/7/u)?.[1]);
      const next = Number(hint.match(/^Teile (\d+) durch 7/u)?.[1]);
      if (a && next) {
        return {
          ...step,
          hint: `Wie oft passt 7 in ${a}? Der Rest mal 10 ist die Zahl, die du als Nächstes durch 7 teilst.`,
          hintRetry: `Teile ${next} durch 7. Die Ziffer suchst du im Kreis 142857, von dort läuft die Folge weiter.`,
        };
      }
    }
    return step;
  });
  return steps.some((step, index) => step !== task.steps[index]) ? { ...task, steps } : task;
}

export const f6BruecheAliasBlocks: BlockDef[] = completeF6Blocks(f6BruecheAliases).map((block) => ({
  ...block,
  generate(level, rng) {
    let task = baseTask(block, level, rng);
    for (let retries = 0; retries < 30 && tooCommon(block.id, level, task, rng); retries++) task = baseTask(block, level, rng);
  if (block.id === "f6-bruch-ergaenzen-ganzes" && level === 3) {
      let retries = 0;
      while (task.steps[0]?.instruction === "Welcher Anteil fehlt bis zum Ganzen?" && retries < 100) {
        task = block.generate(level, rng);
        retries++;
      }
      if (task.steps[0]?.instruction === "Welcher Anteil fehlt bis zum Ganzen?") {
        throw new Error("L3-Sachsituation zum Ergänzen eines Ganzen konnte nicht erzeugt werden.");
      }
    }
    if (block.id === "f6-bruch-vergleich-gemischt" && level < 3) {
      let retries = 0;
      while (hasDuplicateGemischtComparison(task, level) && retries < 100) {
        task = block.generate(level, rng);
        retries++;
      }
      if (hasDuplicateGemischtComparison(task, level)) {
        throw new Error(`Vergleichsaufgabe mit doppelten Zeilen konnte in Level ${level} nicht erzeugt werden.`);
      }
    }
    if (block.id === "f6-erweitern-gleichwertig-pruefen" && level === 2) {
      let retries = 0;
      while (hasDuplicateComparisonRows(task) && retries < 100) {
        task = block.generate(level, rng);
        retries++;
      }
    }
    if (block.id === "f6-periodisch-neuntel-regel" && level <= 2) {
      // Die Regelzeile über der Aufgabe zeigt 4/9 = 0,444… – gefragt wird deshalb nie die Ziffer 4 (sonst steht die
      // Lösung schon da). Es entfallen nur solche Aufgaben; die Fingerabdrücke aller übrigen bleiben gleich.
      // ebenso die 1 (die Regelzeile zeigt 1/9 = 0,111…)
      const asksFour = (draft: DraftTask) => draft.steps.some((step) => collectNumberGaps(step.content).some((gap) => gap.answer === 4 || gap.answer === 1));
      let retries = 0;
      while (asksFour(task) && retries < 100) {
        task = block.generate(level, rng);
        retries++;
      }
    }
    if (block.id === "f6-quotient-bruch-schreiben" && level === 1) {
      let retries = 0;
      while (hasEquivalentQuotientMatch(task) && retries < 100) {
        task = block.generate(level, rng);
        retries++;
      }
      if (hasEquivalentQuotientMatch(task)) {
        throw new Error("Quotient-Zuordnung mit gleichwertigen doppelten Karten konnte nicht erzeugt werden.");
      }
    }
    if (block.id === "f6-quotient-null" && level === 2) {
      let retries = 0;
      while (hasUniformQuotientNullTable(task) && retries < 100) {
        task = block.generate(level, rng);
        retries++;
      }
      if (hasUniformQuotientNullTable(task)) {
        throw new Error("Wahr-Falsch-Tabelle zu Division mit Null enthält nur gleich bewertete Aussagen.");
      }
    }
    task = prepareF6Task(block.id, level, task, rng);
    const improved = improveF6Task(block.id, level, task);
    return tippsF6(block.id, level, keepWorkedPictures(block.id, task, polishF6Task(block.id, level, improved === task ? { ...task, steps: task.steps.map(rebuildWorkedFromExplanation) } : improved, rng)));
  },
}));
