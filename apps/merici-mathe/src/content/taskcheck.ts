// Form- und Lösungsprüfung einer erzeugten Aufgabe (aus selftest.ts herausgelöst): genutzt vom Selbsttest und vom
// Prüflauf der Aufgaben-Werkstatt (src/content/workshop/validate.ts). Reine Prüfung, meldet über fail/warn.
import { checkGap, checkStep, collectGaps, partsSnap, solutionInput, sortMatches, stepStatus, type AnyGap } from "./check";
import { equationFormRemark, equivalentTerms, evaluateCondition, lettersOf, parseEquation, parseTerm, termInputText, termVariables } from "@schule/luecken/src/content/term";
import { parseOp, rowOf } from "./eqchain";
import { checkFormatNode } from "./formatcheck";
import { shareProblems } from "@schule/luecken/src/content/share";
import { checkShowIf } from "@schule/luecken/src/content/steps";
import { checkTaskMath } from "@schule/luecken/src/content/mathCheck";
import { knobelMaengel } from "@schule/luecken/src/content/knobel";
import type { Content, NumberGap, Task } from "./types";

export type Fail = (where: string, message: string) => void;

/** strict (Werkstatt): Regeln, die bei älteren eingebauten Übungen nur Hinweise sind, gelten als Fehler */
export function createTaskChecker(fail: Fail, warnOnce: (text: string) => void, { strict = false }: { strict?: boolean } = {}) {

  // „null“ nur als JS-Artefakt (z. B. „= null“, „null,“), nicht als deutsche Zahl „null“ in Sätzen
  const BAD_TEXT = /NaN|undefined|Infinity|\[object Object\]|[=(:]\s*null\b|null\s*[,)}\]]|0000000001|9999999\d/;

  function texts(node: unknown, out: string[] = []): string[] {
    if (typeof node === "string") out.push(node);
    else if (Array.isArray(node)) node.forEach((item) => texts(item, out));
    else if (node && typeof node === "object") Object.values(node).forEach((item) => texts(item, out));
    return out;
  }

  /** e-Funktion / ln (Klasse 12): Taste und Schreibweise müssen zusammenpassen, „e“ ist dann keine Variable */
  function checkExpLn(where: string, gap: { answer: string; vars?: string[]; exp?: boolean; ln?: boolean }, fail: (where: string, message: string) => void) {
    if (gap.exp && gap.vars?.includes("e")) fail(where, "exp: true – die Variable „e“ ist verboten (e ist die Eulersche Zahl)");
    if (!gap.exp && !gap.vars?.includes("e") && /(^|[^a-zA-Z])e\^/.test(gap.answer)) fail(where, `Term „${gap.answer}“ enthält e^(…) – dafür exp: true setzen`);
    if (!gap.ln && /ln\(/.test(gap.answer)) fail(where, `Term „${gap.answer}“ enthält ln(…) – dafür ln: true setzen`);
  }

  function checkGapShape(where: string, gap: AnyGap, content: Content[]) {
    if ("gap" in gap) {
      if (gap.gap === "number") {
        if (gap.blank || gap.free) return; // Feld bleibt leer bzw. Notizfeld – keine Antwort zu prüfen
        if (!Number.isFinite(gap.answer)) fail(where, "Zahlenlücke ohne gültige Antwort");
        if (!Number.isInteger(gap.answer) && !gap.decimal && !gap.money) fail(where, `Kommazahl ${gap.answer} ohne decimal:true`);
        if (gap.money && Math.abs(gap.answer * 100 - Math.round(gap.answer * 100)) > 1e-6) fail(where, `Geldbetrag ${gap.answer} mit mehr als zwei Nachkommastellen`);
        if (gap.answer < 0 && !gap.signed) {
          // neue Generatoren (Klasse 6/7): Fehler; ältere Blöcke nur Hinweis (dort ist die Aufgabe ohne Minus-Taste nicht lösbar)
          if (strict || /^f[67]-|^Beispiel/.test(where)) fail(where, `negative Antwort ${gap.answer} ohne signed:true (keine Minus-Taste)`);
          else warnOnce(`${where}: negative Antwort ${gap.answer} ohne signed:true – mit der Minus-Taste nicht eingebbar`);
        }
        if (/\.\d*0000000|\.\d*9999999/.test(String(gap.answer))) fail(where, `Rundungsartefakt ${gap.answer}`);
        for (const mistake of gap.mistakes ?? []) if (Math.abs(mistake.value - gap.answer) < 1e-9 && !mistake.above && !mistake.below) fail(where, "Fehlerhinweis für die richtige Antwort");
        for (const mistake of gap.mistakes ?? []) if ((mistake.above && gap.answer > mistake.value + 1e-9) || (mistake.below && gap.answer < mistake.value - 1e-9)) fail(where, `Fehlerbereich ${mistake.above ? ">" : "<"} ${mistake.value} enthält die Lösung`);
        if (gap.tolerance !== undefined && !(gap.tolerance >= 0)) fail(where, "tolerance muss ≥ 0 sein");
        if (gap.relTolerance !== undefined && !(gap.relTolerance > 0 && gap.relTolerance <= 0.2)) fail(where, "relTolerance muss zwischen 0 und 0,2 liegen (z. B. 0.01)");
        if (gap.relTolerance !== undefined && gap.round !== undefined) fail(where, "relTolerance nicht zusammen mit round");
        if (gap.accept !== undefined) {
          const holds = evaluateCondition(gap.accept, gap.answer);
          if (holds === null) fail(where, `Bedingung „${gap.accept}“ nicht lesbar`);
          else if (!holds) fail(where, `Beispiel-Lösung ${gap.answer} erfüllt „${gap.accept}“ nicht`);
          for (const mistake of gap.mistakes ?? []) if (evaluateCondition(gap.accept, mistake.value)) fail(where, `Fehlerhinweis ${mistake.value} erfüllt die Bedingung`);
        }
        for (const mistake of gap.mistakes ?? []) if (gap.relTolerance !== undefined && gap.tolerance === undefined && Math.abs(mistake.value - gap.answer) <= gap.relTolerance * Math.abs(gap.answer)) fail(where, `Fehlerhinweis ${mistake.value} liegt in der relativen Toleranz`);
        for (const mistake of gap.mistakes ?? []) if (gap.tolerance !== undefined && Math.abs(mistake.value - gap.answer) <= gap.tolerance) fail(where, `Fehlerhinweis ${mistake.value} liegt in der Toleranz`);
      }
      if (gap.gap === "select" && (gap.answer < 0 || gap.answer >= gap.options.length)) fail(where, "select-Antwort außerhalb");
      if (gap.gap === "select") for (const mistake of gap.mistakes ?? []) if (mistake.option === gap.answer || mistake.option < 0 || mistake.option >= gap.options.length) fail(where, `select-Fehlerhinweis für Option ${mistake.option} ungültig`);
      if (gap.gap === "circle") {
        if (!(gap.r > 0)) fail(where, "Kreis: r muss > 0 sein");
        if (gap.rMin !== undefined && gap.r < gap.rMin || gap.rMax !== undefined && gap.r > gap.rMax) fail(where, "Kreis: Beispiel-Radius außerhalb rMin…rMax");
        const list = content.find((node) => (node.t === "figure" || node.t === "coord") && node.compass?.includes(gap));
        if (!list) fail(where, "CircleGap außerhalb von figure/coord.compass");
        if (list && list.t === "coord" && (list.xStep ?? 1) !== (list.yStep ?? 1)) fail(where, "Zirkel im Koordinatensystem nur mit gleichem Schritt auf beiden Achsen");
        if (list && (list.t === "figure" || list.t === "coord") && gap.sameRadiusAs !== undefined) {
          const other = list.compass?.[gap.sameRadiusAs];
          if (!other || other === gap) fail(where, "Kreis: sameRadiusAs zeigt auf keinen anderen Kreis");
          else if (Math.abs(other.r - gap.r) > 1e-9) fail(where, "Kreis: sameRadiusAs, aber Beispiel-Radien verschieden");
        }
      }
      if (gap.gap === "bar") {
        const bars = content.find((node) => node.t === "bars");
        if (bars && bars.t === "bars") {
          const snap = gap.snap ?? bars.axisStep;
          if (gap.answer < 0 || gap.answer > bars.max) fail(where, `Säule ${gap.answer} außerhalb 0…${bars.max}`);
          if (Math.abs(gap.answer / snap - Math.round(gap.answer / snap)) > 1e-9) fail(where, `Säule ${gap.answer} nicht im Raster ${snap}`);
        }
      }
      if (gap.gap === "shade") {
        const keys = new Set(gap.cells.map(([x, y]) => x + "," + y));
        if (keys.size !== gap.cells.length) fail(where, "shade: doppelte Kästchen");
        if (gap.answer < 1 || gap.answer > gap.cells.length) fail(where, `shade: ${gap.answer} Kästchen, aber nur ${gap.cells.length} erlaubt`);
        if (gap.exact) {
          const exact = new Set(gap.exact.map(([x, y]) => x + "," + y));
          if (exact.size !== gap.exact.length) fail(where, "shade.exact: doppelte Kästchen");
          if (gap.exact.some(([x, y]) => !keys.has(x + "," + y))) fail(where, "shade.exact: Kästchen außerhalb von cells");
          if (gap.answer !== gap.exact.length) fail(where, "shade: answer muss exact.length sein");
        }
      }
      if (gap.gap === "gridpoint") {
        const coord = content.find((node) => node.t === "coord" && node.place?.includes(gap));
        const grid = content.find((node) => node.t === "grid" && node.place?.includes(gap));
        const figure = content.find((node) => node.t === "figure" && node.place?.includes(gap));
        // mit Zirkel: Punkte dürfen auf Schnittpunkten liegen (nicht auf dem Raster)
        const free = !!gap.tolerance || !!gap.onLine || (coord?.t === "coord" && !!coord.compass?.length);
        for (const p of [gap.answer, ...(gap.accept ?? [])]) {
          if (figure) {
            if (figure.t === "figure" && (p[0] < 0 || p[1] < 0 || p[0] > figure.width || p[1] > figure.height)) fail(where, `Punkt (${p}) außerhalb der Zeichnung`);
          } else if (coord && coord.t === "coord") {
            const xMin = coord.xMin ?? 0, yMin = coord.yMin ?? 0, xStep = coord.xStep ?? 1, yStep = coord.yStep ?? 1;
            if (p[0] < xMin || p[1] < yMin || p[0] > coord.xMax || p[1] > coord.yMax) fail(where, `gridpoint (${p}) außerhalb des Koordinatensystems`);
            if (!free && (!onGrid(p[0] - xMin, xStep) || !onGrid(p[1] - yMin, yStep))) fail(where, `gridpoint (${p}) nicht auf dem Achsenraster`);
          } else if (grid && grid.t === "grid") {
            if (p[0] < 0 || p[1] < 0 || p[0] > grid.cols || p[1] > grid.rows) fail(where, `gridpoint (${p}) außerhalb des Kästchenpapiers`);
            if (!onGrid(p[0], grid.snap ?? 1) || !onGrid(p[1], grid.snap ?? 1)) fail(where, `gridpoint (${p}) nicht auf einem Gitterpunkt`);
            if (grid.shade) fail(where, "grid: place und shade nicht zusammen verwenden");
          } else fail(where, "gridpoint ohne coord/grid/figure");
        }
      }
      if (gap.gap === "term" && gap.cmd) {
        // getippter Rechenbefehl: Befehl und Fehler-Befehle müssen lesbar sein, Fehler-Befehle dürfen nicht dasselbe bewirken
        const row = rowOf(termInputText(gap.cmd.eq), gap.cmd.v);
        if (!row) fail(where, `Rechenbefehl: Gleichung „${gap.cmd.eq}“ nicht lesbar`);
        if ("error" in parseOp(gap.answer, gap.cmd.v)) fail(where, `Rechenbefehl „${gap.answer}“ nicht lesbar`);
        for (const mistake of gap.mistakes ?? []) {
          if ("error" in parseOp(mistake.term, gap.cmd.v)) fail(where, `Fehler-Befehl „${mistake.term}“ nicht lesbar`);
          else if (row && checkGap(gap, { kind: "term", text: gap.answer }).status === "ok" && checkGap({ ...gap, mistakes: [] }, { kind: "term", text: mistake.term }).status === "ok") fail(where, `Fehler-Befehl „${mistake.term}“ ist gleichwertig zur Lösung`);
        }
      } else if (gap.gap === "term") {
        const opts = { exp: gap.exp, ln: gap.ln };
        const answer = parseTerm(gap.answer, opts);
        if (!answer.ok) fail(where, `Term „${gap.answer}“ nicht lesbar`);
        checkExpLn(where, gap, fail);
        if (gap.exact && answer.ok && termVariables(answer.node).size) fail(where, "term.exact: nur für Terme ohne Variable (exakter Wert wie ln(3)/2)");
        if (gap.vars && gap.vars.some((v) => !/^[a-zA-Z]$/.test(v))) fail(where, "term.vars: nur einzelne Buchstaben");
        const letters = lettersOf(gap.answer, opts);
        if (gap.vars && letters.some((v) => !gap.vars!.includes(v))) fail(where, `Term „${gap.answer}“ braucht Variablen, die keine Taste haben`);
        if (gap.vars && gap.vars.length > 4) fail(where, "term.vars: höchstens 4 Variablen-Tasten");
        if (gap.answer.includes("/") && !gap.fraction) warnOnce(`${where}: Term mit „/“ ohne fraction:true – das Kind tippt „:“ (gleichwertig ok)`);
        for (const mistake of gap.mistakes ?? []) {
          const wrong = parseTerm(mistake.term, opts);
          if (!wrong.ok) fail(where, `Fehler-Term „${mistake.term}“ nicht lesbar`);
          else if (answer.ok && equivalentTerms(wrong.node, answer.node)) fail(where, `Fehler-Term „${mistake.term}“ ist gleichwertig zur Lösung`);
        }
      }
      if (gap.gap === "equation") {
        const opts = { exp: gap.exp, ln: gap.ln };
        const answer = parseEquation(gap.answer, opts);
        checkExpLn(where, gap, fail);
        if (!answer.ok) fail(where, `Gleichung „${gap.answer}“ nicht lesbar`);
        else if (gap.form === "solved" && equationFormRemark(answer)) fail(where, `Gleichung „${gap.answer}“ ist nicht in der Form x = Zahl`);
        else if (gap.form === "model" && !equationFormRemark(answer)) fail(where, `Gleichung „${gap.answer}“ (model) ist schon die Lösung`);
        for (const mistake of gap.mistakes ?? []) if (!parseEquation(mistake.equation, opts).ok) fail(where, `Fehler-Gleichung „${mistake.equation}“ nicht lesbar`);
      }
      if (gap.gap === "angle") {
        if (!(gap.answer > 0 && gap.answer < 360)) fail(where, `Winkel ${gap.answer} nicht zwischen 0 und 360`);
        if (!Number.isInteger(gap.answer) && (gap.tolerance ?? 2) < 0.5) fail(where, "Winkel nicht ganzzahlig (Rastung 1°), Toleranz zu klein");
        if (gap.at[0] === gap.from[0] && gap.at[1] === gap.from[1]) fail(where, "Winkel: from = at");
        if (!content.some((node) => node.t === "figure" && node.angle === gap)) fail(where, "AngleGap außerhalb einer figure");
      }
      if (gap.gap === "pie" || gap.gap === "strip") {
        const total = gap.gap === "pie" ? 360 : 100;
        const node = content.find((item) => (item.t === "pie" || item.t === "strip") && item.draw === gap);
        const snap = partsSnap(gap);
        if (Math.abs(gap.answer.reduce((a, b) => a + b, 0) - total) > 1e-9) fail(where, `${gap.gap}: Summe muss ${total} sein`);
        if (gap.answer.some((v) => v < 0 || !onGrid(v, snap))) fail(where, `${gap.gap}: Anteile nicht im Raster ${snap}`);
        if (gap.answer.length < 2) fail(where, `${gap.gap}: mindestens zwei Teile`);
        if (node && (node.t === "pie" || node.t === "strip") && node.labels.length !== gap.answer.length) fail(where, `${gap.gap}: labels und answer verschieden lang`);
        if (checkGap(gap, { kind: gap.gap, values: null } as never).status === "ok") fail(where, `${gap.gap}: Lösung = Startzustand (gleich große Teile)`);
      }
      if (gap.gap === "point") {
        const line = content.find((node) => node.t === "numberline");
        if (line && line.t === "numberline" && (gap.answer < line.line.start || gap.answer > line.line.end)) fail(where, "Punkt außerhalb des Strahls");
      }
      return;
    }
    if (gap.t === "choice") {
      if (new Set(gap.options).size !== gap.options.length) fail(where, "doppelte Auswahl-Optionen: " + gap.options.join(" | "));
      if (!gap.answer.length || gap.answer.some((index) => index < 0 || index >= gap.options.length)) fail(where, "choice-Antwort ungültig");
      if (!gap.multiple && gap.answer.length !== 1) fail(where, "Einfachauswahl mit mehreren Antworten");
    }
    if (gap.t === "sort") {
      const sorted = [...gap.answer].sort((a, b) => a - b);
      if (sorted.some((value, index) => value !== index) || sorted.length !== gap.items.length) fail(where, "sort-Antwort ist keine Permutation");
      if (new Set(gap.items).size !== gap.items.length) fail(where, "doppelte Kärtchen");
      if (gap.cards) {
        if (gap.cards.length !== gap.items.length) fail(where, "sort.cards: nicht so viele Karten wie Kärtchen");
        // Konstruktionskarten: nur der Schritt selbst, sonst verraten die grauen Vorgänger die Reihenfolge
        for (const card of gap.cards) if (card.t === "constr" && (typeof card.show !== "number" || card.prior !== "none")) fail(where, "sort.cards: Konstruktionskarte mit show: Zahl und prior: \"none\" (sonst verrät das Bild die Reihenfolge)");
      }
      if (sortMatches(gap, gap.items.map((_, index) => index))) fail(where, "Kärtchen liegen schon richtig");
      if (gap.groups) {
        const seen = new Set<number>();
        for (const group of gap.groups) {
          if (group.length < 2 || group.some((item) => item < 0 || item >= gap.items.length || seen.has(item))) fail(where, "sort.groups: ungültige oder doppelte Kärtchen");
          group.forEach((item) => seen.add(item));
          const positions = group.map((item) => gap.answer.indexOf(item)).sort((a, b) => a - b);
          if (positions.some((p, i) => i > 0 && p !== positions[i - 1] + 1)) fail(where, "sort.groups: Kärtchen einer Gruppe liegen in answer nicht nebeneinander");
        }
      }
    }
    if (gap.t === "match") {
      if (gap.answer.length !== gap.left.length || gap.answer.some((index) => index < 0 || index >= gap.right.length)) fail(where, "match-Antwort ungültig");
      if (new Set(gap.right).size !== gap.right.length) fail(where, "doppelte Zuordnungsziele");
      if (gap.layout === "bins") {
        if (gap.right.length < 2 || gap.right.length > 4) fail(where, "Sortierkörbe: 2 bis 4 Körbe");
        if (gap.left.length > 12) fail(where, "Sortierkörbe: höchstens 12 Kärtchen");
        if (new Set(gap.left).size !== gap.left.length) fail(where, "Sortierkörbe: doppelte Kärtchen");
        if (new Set(gap.answer).size < 2) fail(where, "Sortierkörbe: alle Kärtchen im selben Korb – Sortieren wäre trivial");
      }
      if (gap.layout === "nested") {
        if (gap.right.length < 2 || gap.right.length > 6) fail(where, "Mengendiagramm: 2 bis 6 verschachtelte Bereiche");
        if (gap.rightLabels && gap.rightLabels.length !== gap.right.length) fail(where, "Mengendiagramm: rightLabels und right verschieden lang");
        if (gap.left.length > 12) fail(where, "Mengendiagramm: höchstens 12 Kärtchen (passt sonst nicht auf 375 px)");
        if (new Set(gap.left).size !== gap.left.length) fail(where, "Mengendiagramm: doppelte Kärtchen");
        if (new Set(gap.answer).size < 2) fail(where, "Mengendiagramm: alle Kärtchen im selben Bereich – Einordnen wäre trivial");
      }
    }
  }

  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const onGrid = (value: number, step: number) => Math.abs(value / step - Math.round(value / step)) < 1e-9;

  /** distinct-Gruppen: Beispiel-Lösungen müssen verschieden sein */
  function checkDistinct(where: string, gaps: AnyGap[]) {
    const groups = new Map<string, number[]>();
    for (const gap of gaps) {
      if (!("gap" in gap) || gap.gap !== "number" || !gap.distinct) continue;
      const list = groups.get(gap.distinct) ?? [];
      if (list.some((value) => Math.abs(value - gap.answer) < 1e-9)) fail(where, `distinct „${gap.distinct}“: Beispiel-Lösung ${gap.answer} doppelt`);
      list.push(gap.answer);
      groups.set(gap.distinct, list);
    }
  }

  /** sum-Gruppen: Beispiel-Lösungen ergeben die Summe, Gruppen einer Familie sind als Mengen verschieden, Angaben einer Gruppe gleich */
  function checkSums(where: string, gaps: AnyGap[]) {
    const groups = new Map<string, { sum: NonNullable<NumberGap["sum"]>; values: number[] }>();
    for (const gap of gaps) {
      if (!("gap" in gap) || gap.gap !== "number" || !gap.sum) continue;
      const entry = groups.get(gap.sum.group) ?? { sum: gap.sum, values: [] };
      if (entry.sum.total !== gap.sum.total || entry.sum.family !== gap.sum.family) fail(where, `sum „${gap.sum.group}“: Lücken mit verschiedener Summe oder Familie`);
      entry.values.push(gap.answer);
      groups.set(gap.sum.group, entry);
    }
    const families = new Map<string, string[]>();
    for (const [name, { sum, values }] of groups) {
      if (Math.abs(values.reduce((a, b) => a + b, 0) - sum.total) > 1e-9) fail(where, `sum „${name}“: Beispiel-Lösung ergibt ${values.reduce((a, b) => a + b, 0)}, nicht ${sum.total}`);
      if (!sum.family) continue;
      const key = values.slice().sort((a, b) => a - b).join(",");
      const earlier = families.get(sum.family) ?? [];
      if (earlier.includes(key)) fail(where, `sum „${name}“: Beispiel-Lösung gleicht einer früheren der Familie „${sum.family}“`);
      earlier.push(key);
      families.set(sum.family, earlier);
    }
  }

  /** Darstellungen ohne Lücken prüfen (Achsen, Diagramme, Anzeigen) */
  function checkNode(where: string, node: Content) {
    if (node.t === "crossnumber") {
      for (const row of node.cells) for (const cell of row) {
        if (typeof cell === "string" && [...cell].length !== 1) fail(where, `Kreuzzahl: „${cell}“ ist mehr als ein Zeichen`);
        if (cell && typeof cell === "object" && cell.gap === "number" && !(Number.isInteger(cell.answer) && cell.answer >= 0 && cell.answer <= 9)) fail(where, "Kreuzzahl: Ziffernlücke ohne Ziffer 0–9");
      }
      if (node.cells.length > 10 || node.cells.some((row) => row.length > 10)) fail(where, "Kreuzzahl: höchstens 10 × 10");
    }
    if (node.t === "numberline" && node.scale2) {
      const s2 = node.scale2;
      if (!(s2.start < s2.end) || !(s2.step > 0) || !onGrid(s2.end - s2.start, s2.step) || !onGrid(s2.labelEvery, s2.step)) fail(where, "Zahlenstrahl: scale2 passt nicht (start < end, step teilt Bereich und labelEvery)");
    }
    if (node.t === "text" || node.t === "table") {
      const parts = node.t === "text" ? [node.parts] : [...(node.head ?? []), ...node.rows.flat()];
      for (const part of parts.flat()) {
        if (part && typeof part === "object" && "frac" in part && part.frac.mixed) {
          const { whole, num, den } = part.frac;
          if (typeof whole !== "object" || !whole.optional) fail(where, "Bruch mit mixed: whole muss eine Lücke mit optional:true sein");
          if (typeof num === "object" && typeof den === "object" && num.answer >= den.answer) fail(where, "Bruch mit mixed: Musterlösung ist keine gemischte Zahl");
        }
        if (part && typeof part === "object" && "frac" in part && part.frac.reduce) {
          const { num, den } = part.frac;
          if (typeof num !== "object" || typeof den !== "object") fail(where, "Bruch mit reduce: Zähler und Nenner müssen Lücken sein");
          else if (gcd(num.answer, den.answer) !== 1) fail(where, `Bruch mit reduce: Lösung ${num.answer}/${den.answer} ist nicht vollständig gekürzt`);
        }
      }
    }
    if (node.t === "numberline") {
      for (const arrow of node.arrows ?? []) if ([arrow.from, arrow.to].some((v) => v < node.line.start || v > node.line.end)) fail(where, "Zahlenstrahl: Pfeil außerhalb");
    }
    if (node.t === "coord") {
      const xMin = node.xMin ?? 0, yMin = node.yMin ?? 0, xStep = node.xStep ?? 1, yStep = node.yStep ?? 1;
      if (!(xMin < node.xMax && yMin < node.yMax)) fail(where, "coord: Min muss kleiner als Max sein");
      if (!(xStep > 0 && yStep > 0) || !onGrid(node.xMax - xMin, xStep) || !onGrid(node.yMax - yMin, yStep)) fail(where, "coord: Achsenbereich passt nicht zum Schritt");
      if ((node.xMax - xMin) / xStep > 40 || (node.yMax - yMin) / yStep > 40) fail(where, "coord: mehr als 40 Kästchen je Achse");
    }
    if (node.t === "pie" || node.t === "strip") {
      if (!node.draw && (!node.values || node.values.length !== node.labels.length)) fail(where, `${node.t}: values fehlen oder passen nicht zu labels`);
      if (node.values?.some((v) => !(v >= 0))) fail(where, `${node.t}: negative Werte`);
      if (node.colors && node.colors.length < node.labels.length) fail(where, `${node.t}: zu wenige Farben`);
    }
    if (node.t === "clock" && !(node.h >= 0 && node.h < 24 && node.m >= 0 && node.m < 60)) fail(where, "clock: Uhrzeit ungültig");
    checkFormatNode(where, node, fail); // neue Formate Klasse 8–10
    if (node.t === "share") for (const problem of shareProblems(node)) fail(where, problem);
    if (node.t === "wheel" && node.sectors.length < 2) fail(where, "wheel: mindestens zwei Felder");
  }

  function checkTaskCore(where: string, task: Task) {
    for (const node of task.intro ?? []) checkNode(where, node);
    checkTaskMath(where, task, fail); // Formeln: setzen mit throwOnError, \slot-Nummern, kein \err in Aufgaben
    if (!task.steps.length) fail(where, "keine Schritte");
    const bad = texts([task.intro, task.steps]).find((text) => BAD_TEXT.test(text));
    for (const mangel of knobelMaengel(task)) fail(where, mangel); // Knobelbrett: Musterlösung, leeres Brett, Tipps
    if (bad) fail(where, `kaputter Text: „${bad.slice(0, 80)}“`);
    task.steps.forEach((step, index) => {
      const at = `${where} Schritt ${index + 1}`;
      if (!step.instruction.trim()) fail(at, "leere Anweisung");
      if (!step.hint.trim() || !step.explanation.trim()) fail(at, "Tipp oder Lösungsweg fehlt");
      { const cond = checkShowIf(task.steps, index); if (cond) fail(at, cond); }
      const gaps = collectGaps(step);
      for (const node of step.content) checkNode(at, node);
      checkDistinct(at, gaps);
      checkSums(at, gaps);
      if (!gaps.length) fail(at, "Schritt ohne Lücke");
      if (new Set(gaps).size !== gaps.length) fail(at, "dieselbe Lücke steht mehrfach im Schritt (ein Feld an zwei Stellen)");
      gaps.forEach((gap) => checkGapShape(at, gap, step.content));
      const verdicts = checkStep(step, gaps.map(solutionInput));
      if (stepStatus(verdicts) !== "ok") fail(at, "Musterlösung wird nicht als richtig erkannt: " + JSON.stringify(verdicts));
    });
  }

  return { checkTaskCore, checkNode, checkGapShape, texts, BAD_TEXT };
}
