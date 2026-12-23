import {
  CompletionContext,
  snippetCompletion,
  type Completion,
  type CompletionSource,
} from "@codemirror/autocomplete";
import { ensureSyntaxTree } from "@codemirror/language";
import type { Language } from "./code";
import { validName, type Task } from "./engine";
import { getUniverse, type UniverseCommandSpec } from "./universes";
import { codeName, getCommandLanguage, type CommandLanguage } from "./commandNames";
import { sensorMenus } from "./sensorMenus";
import { figurText } from "./figur";

/** Gartensensor-Menüeintrag → Name des Sensors in der Lernsprache. */
const SENSOR_CODE: Record<string, [string, string]> = {
  path: ["frontClear", "Weg vorne frei"],
  carrot: ["carrotAhead", "Karotte vorne"],
  goal: ["atGoal", "Am Ziel"],
  water: ["waterAhead", "Wasser vorne"],
  switch: ["switchAhead", "Schalter vorne"],
  station: ["stationAhead", "Offene Station vorne"],
  ice: ["iceAhead", "Eis vorne"],
  rock: ["rockAhead", "Fels vorne"],
  gateShut: ["gateClosedAhead", "Tor vorne zu"],
  edge: ["edgeAhead", "Kante vorne"],
  wall: ["wallAhead", "Wand vorne"],
  carrotHere: ["carrotHere", "Karotte hier"],
  turnipHere: ["turnipHere", "Rübe hier"],
  babyHere: ["babyHere", "Jungtier hier"],
  nestHere: ["nestHere", "Nest hier"],
  burrowHere: ["burrowHere", "Bau hier"],
};

const commands = [
  ["move", "Ein Feld vorwärts"],
  ["left", "Nach links drehen"],
  ["right", "Nach rechts drehen"],
  ["collect", "Karotte direkt vor Nutrotto sammeln"],
  ["build", "Eine Brücke direkt vor Nutrotto bauen"],
  ["interact", "Die Station direkt vor Nutrotto benutzen"],
  ["putDown", "Im Nest alle Jungtiere vom Rücken ins Nest setzen"],
] as const;

function canUseElse(context: CompletionContext, indent: number) {
  const current = context.state.doc.lineAt(context.pos);
  for (let n = current.number - 1; n >= 1; n--) {
    const text = context.state.doc.line(n).text;
    if (!text.trim() || /^\s*(#|\/\/)/.test(text)) continue;
    const spaces = text.match(/^ */)![0].length;
    if (spaces < indent) return false;
    if (spaces === indent) {
      if (/^\s*}\s*$/.test(text)) continue;
      return /^\s*if(?![\wÄÖÜäöüß])/.test(text);
    }
  }
  return false;
}

function callCompletion(
  name: string,
  detail: string,
  language: Language,
  statement: boolean,
): Completion {
  return {
    label: name,
    detail: figurText(detail),
    type: "function",
    apply(view, _completion, from, to) {
      const after = view.state.doc.sliceString(to, to + 1);
      const text =
        name +
        (after === "("
          ? ""
          : `()${statement && language === "javascript" ? ";" : ""}`);
      view.dispatch({
        changes: { from, to, insert: text },
        selection: { anchor: from + text.length },
      });
    },
  };
}

/** Suggest only the lesson's supported commands, and sensors only in conditions. */
/** World command/sensor as a snippet with numbered parameter placeholders. */
function worldCompletion(
  spec: UniverseCommandSpec,
  language: Language,
  statement: boolean,
  names: CommandLanguage,
): Completion {
  const name = codeName(spec.name, language, names);
  const params = (spec.params ?? []).map(
    (param, i) =>
      `\${${i + 1}:${param.options ? JSON.stringify(param.options[0][1]) : param.default}}`,
  );
  return snippetCompletion(
    `${name}(${params.join(", ")})${statement && language === "javascript" ? ";" : ""}`,
    { label: name, type: "function", detail: figurText(spec.tooltip) },
  );
}

export function lessonCompletions(
  task: Pick<Task, "available" | "initialVariables" | "stations" | "universe">,
  language: Language,
  names: CommandLanguage = getCommandLanguage(),
): CompletionSource {
  const name = (canonical: string) => codeName(canonical, language, names);
  const universe = getUniverse(task.universe);
  const worldQueries = (universe?.queries ?? []).filter((spec) =>
    task.available.includes(spec.name),
  );
  const worldCommands = (universe?.commands ?? []).filter((spec) =>
    task.available.includes(spec.name),
  );
  return (context) => {
    // Slow school devices may need several parser slices (at most half a second).
    const upto = Math.min(context.state.doc.length, context.pos + 1);
    let tree = ensureSyntaxTree(context.state, upto, 50);
    for (let slice = 1; !tree && slice < 10; slice++)
      tree = ensureSyntaxTree(context.state, upto, 50);
    if (!tree) return null;
    for (
      let node = tree.resolveInner(context.pos, -1);
      node;
      node = node.parent!
    ) {
      if (/Comment|String/.test(node.name)) return null;
    }
    const word = context.matchBefore(/[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*/);
    if (!word && !context.explicit) return null;
    const from = word?.from ?? context.pos;
    const line = context.state.doc.lineAt(context.pos);
    const before = context.state.doc.sliceString(line.from, from).trim();
    const indent = line.text.match(/^ */)![0].length;
    const options: Completion[] = [];
    const rawBefore = context.state.doc.sliceString(0, from);
    // Keep source offsets and indentation, but exclude declarations quoted in
    // comments or strings from the current variable/function scope.
    let documentBefore = "",
      cursor = 0;
    tree.iterate({
      from: 0,
      to: from,
      enter(node) {
        if (!/Comment|String/.test(node.name) || node.from >= from) return;
        const end = Math.min(node.to, from);
        documentBefore +=
          rawBefore.slice(cursor, node.from) +
          rawBefore.slice(node.from, end).replace(/[^\r\n]/g, " ");
        cursor = end;
        return false;
      },
    });
    documentBefore += rawBefore.slice(cursor);
    const variables = new Set<string>(Object.keys(task.initialVariables ?? {}));
    const functions: {
      name: string;
      params: string[];
      from: number;
      bodyFrom: number;
      end: number;
    }[] = [];
    for (const match of documentBefore.matchAll(
      language === "python"
        ? /def\s+([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\(([^)]*)\):/g
        : /function\s+([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\(([^)]*)\)/g,
    )) {
      const params = match[2]
        .split(",")
        .map((param) => param.trim())
        .filter(validName);
      let end = documentBefore.length + 1;
      if (language === "python") {
        const header = context.state.doc.lineAt(match.index!),
          headerIndent = header.text.match(/^ */)![0].length;
        for (let n = header.number + 1; n <= line.number; n++) {
          const candidate = context.state.doc.line(n),
            text = candidate.text;
          if (
            text.trim() &&
            !/^\s*#/.test(text) &&
            text.match(/^ */)![0].length <= headerIndent
          ) {
            end = candidate.from;
            break;
          }
        }
      } else {
        for (
          let node = tree.resolveInner(match.index!, 1);
          node;
          node = node.parent!
        )
          if (node.name === "FunctionDeclaration") {
            end = node.to;
            const block = node.getChild("Block");
            if (
              end === context.state.doc.length &&
              block &&
              block.lastChild?.name !== "}"
            )
              end++;
            break;
          }
      }
      if (validName(match[1]))
        functions.push({
          name: match[1],
          params,
          from: match.index!,
          bodyFrom: match.index! + match[0].length,
          end,
        });
    }
    const scopeAt = (position: number) =>
      functions.find((fn) => position >= fn.bodyFrom && position < fn.end)
        ?.from;
    const currentScope = scopeAt(from);
    const accessible = (position: number) =>
      scopeAt(position) === undefined || scopeAt(position) === currentScope;
    for (const match of documentBefore.matchAll(
      /(?:^|\n)\s*(?:let\s+)?([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\s*(?:=(?!=)|\+=)/g,
    ))
      if (
        validName(match[1]) &&
        accessible(match.index! + match[0].indexOf(match[1]))
      )
        variables.add(match[1]);
    for (const match of documentBefore.matchAll(
      language === "python"
        ? /for\s+([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)\s+in\s+range/g
        : /for\s*\(\s*let\s+([A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*)/g,
    ))
      if (validName(match[1]) && accessible(match.index!))
        variables.add(match[1]);
    functions
      .find((fn) => fn.from === currentScope)
      ?.params.forEach((param) => variables.add(param));
    const variableOptions = () =>
      task.available.includes("set")
        ? [...variables].map(
            (name) =>
              ({
                label: name,
                type: "variable",
                detail: "Gespeicherter Wert",
              }) satisfies Completion,
          )
        : [];
    const builtinOptions = (): Completion[] => {
      const specs: [string, string, string][] = [
        ["read", `${name("read")}()`, "Nächste Eingabe"],
        ["length", `${name("length")}($\{1:werte})`, "Länge; kein letzter Index"],
        [
          "item",
          `${name("item")}($\{1:werte}, $\{2:0})`,
          "Listenelement; erster Index 0",
        ],
        ["number", `${name("number")}($\{1:text})`, "Text in Zahl umwandeln"],
        [
          "textPart",
          `${name("textPart")}($\{1:text}, $\{2:0}, $\{3:3})`,
          "Textbereich; Ende exklusiv",
        ],
        ["collected", `${name("collected")}()`, "Anzahl eingesammelter Karotten"],
        [
          "babyNumber",
          `${name("babyNumber")}()`,
          "Nummer des Jungtiers auf Nutrottos Feld",
        ],
        [
          "backCount",
          `${name("backCount")}()`,
          "Jungtiere auf Nutrottos Rücken",
        ],
      ];
      return [
        ...worldQueries.map((spec) =>
          worldCompletion(spec, language, false, names),
        ),
        ...specs
          .filter(
            ([feature]) =>
              task.available.includes(feature) ||
              (task.available.includes("lists") &&
                ["length", "item"].includes(feature)),
          )
          .map(([feature, template, detail]) =>
            snippetCompletion(template, {
              label: name(feature),
              type: "function",
              detail: figurText(detail),
            }),
          ),
      ];
    };
    const condition =
      language === "python"
        ? /^(if|while)\s*(not\s*)?$/.exec(before)
        : /^(if|while)\s*\(\s*!?$/.exec(before);
    if (
      condition?.[1] === "if" &&
      (language === "python" ? /(?<![\wÄÖÜäöüß])not(?![\wÄÖÜäöüß])/.test(before) : before.includes("!")) &&
      !task.available.includes("logic")
    )
      return null;
    if (
      condition &&
      task.available.includes(condition[1] === "if" ? "if" : "while")
    ) {
      // Dieselben Einträge wie in den Menüs „vorne ist …?“ und „hier ist …?“ (sie wachsen mit dem Kurs).
      const menus = sensorMenus(task.available, task);
      const sensors = [...menus.ahead, ...menus.here].map((entry) => [
        name(SENSOR_CODE[entry][0]),
        SENSOR_CODE[entry][1],
      ]);
      options.push(...variableOptions(), ...builtinOptions());
      if (!universe)
        options.push(
          ...sensors.map(([name, detail]) =>
            callCompletion(name, detail, language, false),
          ),
        );
      if (
        language === "python" &&
        condition[1] === "while" &&
        !before.includes("not")
      ) {
        options.push({
          label: "not",
          type: "keyword",
          detail: "Bedingung verneinen",
          apply: "not ",
        });
      }
    } else if (
      language === "python" &&
      /^for _ in\s*$/.test(before) &&
      (task.available.includes("repeat") || task.available.includes("for"))
    ) {
      options.push(
        snippetCompletion("range(${1:3})${0}", {
          label: "range",
          type: "function",
          detail: "Feste Anzahl",
        }),
      );
    } else if (!before) {
      options.push(
        ...worldCommands.map((spec) =>
          worldCompletion(spec, language, true, names),
        ),
      );
      options.push(
        ...commands
          .filter(([name]) => task.available.includes(name))
          .map(([name, detail]) =>
            callCompletion(codeName(name, language, names), detail, language, true),
          ),
      );
      if (task.available.includes("for")) {
        options.push(
          snippetCompletion(
            language === "python"
              ? "for $\{1:i} in range($\{2:0}, $\{3:3}):\n\t$\{0}"
              : "for (let $\{1:i} = $\{2:0}; $\{1:i} < $\{3:3}; $\{1:i} += 1) {\n\t$\{0}\n}",
            {
              label: "for",
              type: "keyword",
              detail: "Zählschleife; Ende exklusiv",
            },
          ),
        );
      } else if (task.available.includes("repeat")) {
        const counter = `i${Math.floor(indent / 4)}`;
        options.push(
          snippetCompletion(
            language === "python"
              ? "for _ in range(${1:3}):\n\t${0}"
              : `for (let ${counter} = 0; ${counter} < \${1:3}; ${counter}++) {\n\t\${0}\n}`,
            { label: "for", type: "keyword", detail: "Feste Wiederholung" },
          ),
        );
      }
      if (task.available.includes("if")) {
        options.push(
          snippetCompletion(
            language === "python"
              ? `if ${name("frontClear")}():\n\t\${}`
              : `if (${name("frontClear")}()) {\n\t\${}\n}`,
            { label: "if", type: "keyword", detail: "Entscheidung" },
          ),
        );
        if (canUseElse(context, indent)) {
          options.push(
            snippetCompletion(
              language === "python" ? "else:\n\t${}" : "else {\n\t${}\n}",
              { label: "else", type: "keyword", detail: "Sonst-Zweig" },
            ),
          );
        }
      }
      if (task.available.includes("while")) {
        options.push(
          snippetCompletion(
            language === "python"
              ? `while not ${name("atGoal")}():\n\t\${}`
              : `while (!${name("atGoal")}()) {\n\t\${}\n}`,
            {
              label: "while",
              type: "keyword",
              detail: "Wiederholung mit Bedingung",
            },
          ),
        );
      }
      if (task.available.includes("set"))
        options.push(
          snippetCompletion(
            language === "python"
              ? "$\{1:punkte} = $\{2:0}"
              : "let $\{1:punkte} = $\{2:0};",
            {
              label: language === "python" ? "variable" : "let",
              type: "keyword",
              detail: "Wert speichern",
            },
          ),
        );
      if (task.available.includes("change"))
        options.push(
          snippetCompletion(
            `$\{1:punkte} += $\{2:1}${language === "javascript" ? ";" : ""}`,
            {
              label: "ändern",
              type: "keyword",
              detail: "Gespeicherten Wert erhöhen",
            },
          ),
        );
      if (task.available.includes("define"))
        options.push(
          snippetCompletion(
            language === "python"
              ? "def $\{1:mein_weg}($\{2}):\n\t$\{0}"
              : "function $\{1:meinWeg}($\{2}) {\n\t$\{0}\n}",
            {
              label: language === "python" ? "def" : "function",
              type: "keyword",
              detail: "Eigenen Befehl definieren",
            },
          ),
        );
      if (task.available.includes("call"))
        for (const fn of functions)
          options.push(
            snippetCompletion(
              `${fn.name}(${fn.params.map((param, i) => `$\{${i + 1}:${param}}`).join(", ")})${language === "javascript" ? ";" : ""}`,
              {
                label: fn.name,
                type: "function",
                detail: `Eigener Befehl (${fn.params.join(", ")})`,
              },
            ),
          );
      if (
        task.available.includes("return") &&
        functions.some((fn) => from > fn.bodyFrom && from <= fn.end)
      )
        options.push(
          snippetCompletion(
            `return \${1:ergebnis}${language === "javascript" ? ";" : ""}`,
            {
              label: "return",
              type: "keyword",
              detail: "Ergebnis zurückgeben",
            },
          ),
        );
      if (task.available.includes("write"))
        options.push(
          snippetCompletion(
            `${name("write")}($\{1:wert})${language === "javascript" ? ";" : ""}`,
            { label: name("write"), type: "function", detail: "Wert ausgeben" },
          ),
        );
      if (task.available.includes("append"))
        options.push(
          snippetCompletion(
            `$\{1:werte}.${language === "python" ? "append" : "push"}($\{2:wert})${language === "javascript" ? ";" : ""}`,
            {
              label: language === "python" ? "append" : "push",
              type: "function",
              detail: "Wert am Listenende anfügen",
            },
          ),
        );
      if (task.available.includes("setItem"))
        options.push(
          snippetCompletion(
            `$\{1:werte}[$\{2:0}] = $\{3:wert}${language === "javascript" ? ";" : ""}`,
            {
              label: "listenfeld",
              type: "keyword",
              detail: "Listenelement ersetzen",
            },
          ),
        );
      options.push(...variableOptions());
      if (language === "python" && indent > 0)
        options.push({
          label: "pass",
          type: "keyword",
          detail: "Leerer Rumpf",
        });
    }
    if (!options.length && before && !/^(?:def|function)(?![\wÄÖÜäöüß])/.test(before)) {
      const expressionContext =
        /(?:=|\+=|\(|\[|,|\+|\-|\*|\/|%|<|>)\s*[^;]*$/.test(before) ||
        /^(?:if|while)(?![\wÄÖÜäöüß])/.test(before) ||
        /^for(?![\wÄÖÜäöüß])/.test(before);
      if (expressionContext)
        options.push(...variableOptions(), ...builtinOptions());
    }
    return options.length ? { from, options, validFor: /^[\wÄÖÜäöüß]*$/ } : null;
  };
}
