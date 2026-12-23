import Blockly from "../../course/blockly";
import type * as BlocklyTypes from "blockly/core";
import { blockTexte, lesbarerName } from "../../course/functions";
import { variableId } from "../../course/variables";
import { programFromWorkspace, workspaceForProgram, type BlockWorkspace } from "../../course/blockProgram";
import type { Program } from "../../course/engine";
import { NutVariableField } from "./variableField";

/**
 * Eigene Funktionen im Blockeditor (wie „Eigenen Block erstellen“ in Scratch): Der Name entsteht im Dialog
 * „Neue Funktion anlegen“, nicht in einem Textfeld. Die Definition im Programm ist die Deklaration; Aufrufe tragen
 * den Namen als festen Text und stammen aus der Palette. Umbenennen und Ändern der Parameter laufen über denselben
 * Dialog und ziehen alle Aufrufe mit.
 */

type Workspace = BlocklyTypes.Workspace;
type Block = BlocklyTypes.Block;

export const NEW_FUNCTION_KEY = "nut-new-function";
export const FUNCTION_CATEGORY_PREFIX = "nut-functions-";

/** Angaben, die der Dialog zurückgibt. */
export type FunctionDialogResult = { name: string; params: string[] };
export type FunctionDialogRequest = {
  mode: "new" | "edit";
  initialName: string;
  initialParams: string[];
  /** Parameter anbieten (erst ab dem Kapitel „mit Parametern“)? */
  allowParams: boolean;
  /** Namen der anderen Funktionen und aller Variablen, mit denen der Name nicht zusammenstoßen darf */
  otherFunctions: string[];
  variables: string[];
  /** Sichtbare Beschriftung eines Blocks, der schon so heißt („move“ → „vorwärts“) */
  blockLabel?: (name: string) => string | undefined;
  /** Zahl der Aufrufe, die beim Ändern mitgeändert werden */
  calls: number;
  done: (result: FunctionDialogResult | null) => void;
};

let opener: ((request: FunctionDialogRequest) => void) | undefined;
/** Der Editor meldet an, wie der Dialog angezeigt wird (ohne Editor, etwa im Test, passiert nichts). */
export function setFunctionDialogOpener(
  open: ((request: FunctionDialogRequest) => void) | undefined,
) {
  opener = open;
}
let notifier: ((text: string, undo: () => void) => void) | undefined;
/** Der Editor meldet an, wie ein „Rückgängig“-Hinweis erscheint (Toast); ohne ihn bleibt es beim Tastenkürzel. */
export function setFunctionNotifier(fn: typeof notifier) {
  notifier = fn;
}
type FunctionOptions = {
  allowParams: boolean;
  /**
   * Startprogramm der Aufgabe. Ein Parameter, den ein vorgegebener Befehl dort noch nicht benutzt, ist so gestellt:
   * keine Warnung, solange der Körper des Befehls unverändert ist.
   */
  start?: Program;
};
/** Je vorgegebenem Befehl: die im Start unbenutzten Parameter und der Start-Körper. */
type StartBefehle = ReadonlyMap<string, { unbenutzt: ReadonlySet<string>; koerper: string }>;
const options = new WeakMap<Workspace, { allowParams: boolean; start: StartBefehle }>();

/** Körper der ersten Definition im Programm, ohne Block-Kennungen (nur der Inhalt zählt). */
function koerper(data: BlockWorkspace): { name: string; params: string[]; text: string } | undefined {
  const node = programFromWorkspace(data, { allowLoose: true }).find((item) => item.type === "define");
  if (node?.type !== "define") return undefined;
  return {
    name: node.name,
    params: node.params,
    text: JSON.stringify(node.body, (key, value) => (key === "id" ? undefined : value)),
  };
}

function startBefehle(start: Program): StartBefehle {
  const result = new Map<string, { unbenutzt: Set<string>; koerper: string }>();
  for (const node of start) {
    if (node.type !== "define") continue;
    // Derselbe Weg wie beim laufenden Stand (über die Arbeitsfläche), damit beide gleich geschrieben sind.
    const stand = koerper(workspaceForProgram([node]));
    if (!stand) continue;
    const unbenutzt = new Set(
      stand.params.filter((name) => !stand.text.includes(JSON.stringify({ kind: "var", name }))),
    );
    if (unbenutzt.size) result.set(node.name, { unbenutzt, koerper: stand.text });
  }
  return result;
}

/** Steht im Körper dieser Definition noch genau das, was die Aufgabe vorgegeben hat? */
function wieImStart(ws: Workspace, define: Block, text: string): boolean {
  const block = Blockly.serialization.blocks.save(define, { addNextBlocks: false });
  const data = {
    blocks: { blocks: [{ type: "nut_start", inputs: { BODY: { block } } }] },
    variables: Blockly.serialization.workspaces.save(ws).variables,
  } as unknown as BlockWorkspace;
  try {
    return koerper(data)?.text === text;
  } catch {
    return false; // halb umgebaut (z. B. ein leerer Eingang): nicht mehr wie vorgegeben
  }
}

export function setFunctionOptions(ws: Workspace, value: FunctionOptions) {
  options.set(ws, { allowParams: value.allowParams, start: startBefehle(value.start ?? []) });
}

/** Beschriftung des Blocks, der die Lernsprache unter diesem Namen anbietet (nur Text, ohne Eingaben). */
function blockLabelFor(name: string): string | undefined {
  for (const type of [`nut_${name}`, `u_${name}`]) {
    if (!Blockly.Blocks[type]) continue;
    const scratch = new Blockly.Workspace();
    try {
      const text = scratch.newBlock(type).toString().replace(/\?/g, "").trim();
      return text && text !== "?" ? text : undefined;
    } catch {
      return undefined;
    } finally {
      scratch.dispose();
    }
  }
  return undefined;
}

const isCall = (block: Block) =>
  block.type === "nut_call" || block.type === "nut_callValue";

/** Label ohne Ereignisse setzen; leere Texte verschwinden, damit keine Lücke bleibt. */
function setText(block: Block, field: BlocklyTypes.Field | null | undefined, text: string) {
  if (!field || (field.getValue() === text && field.isVisible() === !!text)) return;
  quietly(() => {
    field.setValue(text);
    field.setVisible(!!text);
    (block as Block & { queueRender?: () => void }).queueRender?.();
  });
}

/** Ohne Ereignisse (Beschriftung ist kein Teil des Programms). `disable` zählt mit, darum immer paarweise. */
function quietly(run: () => void) {
  Blockly.Events.disable();
  try {
    run();
  } finally {
    Blockly.Events.enable();
  }
}

/** Das Feld NAME hält den Bezeichner (gespeichert, unsichtbar); die Beschriftung steht in eigenen Label-Feldern. */
export class NutNameField extends Blockly.FieldLabelSerializable {
  constructor(value: string) {
    super(value);
    this.setVisible(false);
  }
  override getText() {
    return "";
  }
  protected override doValueUpdate_(value: string) {
    super.doValueUpdate_(value);
    (this.getSourceBlock() as { relabel_?: () => void } | null)?.relabel_?.();
  }
}

/** Beschriftet einen Aufruf: Text vor jedem Steckplatz und dahinter, passend zum Namen und zu den Parametern. */
export function labelCall(block: Block, params: readonly string[]) {
  const call = block as CallBlock;
  const { before, tail } = blockTexte(String(block.getFieldValue("NAME") ?? ""), params, call.count_);
  for (let i = 0; i < call.count_; i++)
    setText(block, block.getInput(`ARG${i}`)?.fieldRow[0], before[i] ?? "");
  const input = block.getInput("TAIL");
  // Der Text hinter dem letzten Steckplatz braucht einen eigenen Eingang ganz am Ende.
  if (input && tail && block.inputList.at(-1) === input) return setText(block, input.fieldRow[0], tail);
  quietly(() => {
    if (input) block.removeInput("TAIL");
    if (tail) block.appendDummyInput("TAIL").appendField(new Blockly.FieldLabel(tail));
    (block as Block & { queueRender?: () => void }).queueRender?.();
  });
}

/** Beschriftet eine Definition: die Texte zwischen den Parameter-Marken (Felder T0 … Tn). */
export function labelDefinition(block: Block) {
  const count = (block as FunctionBlock).count_;
  // Die Marken tragen ihren Namen selbst, „name:“ davor entfällt hier.
  const { before, tail } = blockTexte(String(block.getFieldValue("NAME") ?? ""), [], count, false);
  const texts = [...before, tail];
  texts.forEach((text, i) => setText(block, block.getField(`T${i}`), text));
}

type FunctionBlock = Block & {
  count_: number;
  build_: (name: string, params: (string | null)[]) => void;
  paramIds_: () => (string | null)[];
};

export type FunctionInfo = {
  name: string;
  params: string[];
  paramIds: string[];
  /** Hat die Funktion ein „gib zurück“ mit Wert? Dann gibt es den Aufruf als Wert. */
  returns: boolean;
  block: Block;
};

/** Namen der Parameter einer Definition (nach der Reihenfolge im Block). */
export function parameterNames(block: Block): string[] {
  const map = block.workspace.getVariableMap();
  const names: string[] = [];
  for (const id of (block as FunctionBlock).paramIds_())
    if (id) {
      const variable = map.getVariableById(id);
      if (variable) names.push(variable.getName());
    }
  return names;
}

/** Alle Definitionen im Arbeitsbereich in der Reihenfolge von oben nach unten. */
export function functionDefinitions(ws: Workspace): FunctionInfo[] {
  return ws
    .getAllBlocks(true)
    .filter((block) => block.type === "nut_define")
    .map((block) => {
      const ids = (block as FunctionBlock)
        .paramIds_()
        .filter((id): id is string => !!id);
      return {
        name: String(block.getFieldValue("NAME") ?? ""),
        params: parameterNames(block),
        paramIds: ids,
        returns: block
          .getDescendants(false)
          .some(
            (item) =>
              item.type === "nut_return" && !!item.getInputTargetBlock("VALUE"),
          ),
        block,
      };
    });
}

/** Alle Aufrufe (Befehl und Wert) einer Funktion. */
export function functionCalls(ws: Workspace, name: string): Block[] {
  return ws
    .getAllBlocks(false)
    .filter((block) => isCall(block) && block.getFieldValue("NAME") === name);
}

type CallBlock = Block & {
  count_: number;
  params_: string[];
  updateShape_: (count: number) => void;
};

/** Warnung zu einem Aufruf: Funktion fehlt oder die Zahl der Eingänge passt nicht (`null` = alles in Ordnung). */
export function callWarning(block: Block, info: FunctionInfo | undefined): string | null {
  const name = lesbarerName(
    String(block.getFieldValue("NAME") ?? ""),
    info?.params ?? (block as CallBlock).params_,
  );
  if (!info)
    return `Den Befehl „${name}“ gibt es nicht. Lege ihn über „Neuer Befehl“ an.`;
  const count = (block as CallBlock).count_;
  return info.params.length !== count
    ? `„${name}“ braucht ${info.params.length === 1 ? "1 Eingabe" : `${info.params.length} Eingaben`}. Ändere den Befehl oder nimm ihn neu aus dem Vorrat.`
    : null;
}

/**
 * Stimmt Beschriftung und Warnung jedes Aufrufs mit seiner Definition ab: Die Steckplätze tragen die
 * Parameternamen; fehlt die Funktion oder passt die Zahl der Argumente nicht, zeigt der Block eine Warnung.
 * Ändert nichts am Programm (keine Ereignisse), darum auch beim Laden und Rückgängigmachen sicher.
 */
export function refreshFunctionCalls(ws: Workspace) {
  const definitions = new Map(
    functionDefinitions(ws).map((info) => [info.name, info]),
  );
  Blockly.Events.disable();
  try {
    // Parameter, die im Körper nicht vorkommen, bekommen am Definitionsblock eine Warnung (Symbol mit Hinweis).
    for (const info of definitions.values()) {
      // Nur der Körper zählt: getDescendants am Definitionsblock nähme auch alles mit, was darunter im Stapel hängt.
      const used = new Set(
        (info.block.getInputTargetBlock("BODY")?.getDescendants(false) ?? [])
          .filter((item) => item.type === "nut_var")
          .map((item) => item.getFieldValue("NAME")),
      );
      let unused = info.params.filter((_, i) => !used.has(info.paramIds[i]));
      const vorgabe = options.get(ws)?.start.get(info.name);
      if (vorgabe && unused.some((param) => vorgabe.unbenutzt.has(param)) && wieImStart(ws, info.block, vorgabe.koerper))
        unused = unused.filter((param) => !vorgabe.unbenutzt.has(param));
      const note = unused.length
        ? `${unused.length === 1 ? "Der Parameter" : "Die Parameter"} „${unused.join("“, „")}“ ${unused.length === 1 ? "wird" : "werden"} im Befehl nicht benutzt. Ziehe ${unused.length === 1 ? "ihn" : "sie"} aus der Definition in den Körper.`
        : null;
      if (((info.block as any).getWarningText?.() ?? "") !== (note ?? "")) info.block.setWarningText(note);
    }
    for (const block of ws.getAllBlocks(false)) {
      if (!isCall(block)) continue;
      const call = block as CallBlock;
      const name = String(block.getFieldValue("NAME") ?? "");
      const info = definitions.get(name);
      call.params_ = info?.params ?? [];
      labelCall(block, call.params_);
      const warning = callWarning(block, info);
      if (((block as any).getWarningText?.() ?? "") !== (warning ?? "")) block.setWarningText(warning);
    }
  } finally {
    Blockly.Events.enable();
  }
}

/** Passt die Eingänge eines Aufrufs an die Parameter an; neue Eingänge bekommen eine Null. */
function resizeCall(call: Block, count: number) {
  const block = call as CallBlock;
  const before = block.count_;
  if (before === count) return;
  const previous = JSON.stringify({ count: before });
  block.updateShape_(count);
  for (let i = before; i < count; i++)
    block
      .getInput(`ARG${i}`)
      ?.connection?.setShadowState({ type: "nut_number", fields: { VALUE: 1 } });
  Blockly.Events.fire(
    new Blockly.Events.BlockChange(
      block,
      "mutation",
      null,
      previous,
      JSON.stringify({ count }),
    ),
  );
}

/** Legt die Variablen der Parameter an (schon vorhandene bleiben) und nennt ihre Kennungen. */
function parameterVariables(ws: Workspace, names: string[]): string[] {
  const map = ws.getVariableMap();
  return names.map(
    (name) =>
      (map.getVariable(name) ?? map.createVariable(name, "", variableId(name))).getId(),
  );
}

function inGroup<T>(run: () => T): T {
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    return run();
  } finally {
    if (!group) Blockly.Events.setGroup(false);
  }
}

/** Setzt eine neue Definition als erstes in den Startblock und gibt sie zurück. */
export function createFunction(
  ws: Workspace,
  spec: FunctionDialogResult,
): Block | null {
  const start = ws.getTopBlocks(true).find((block) => block.type === "nut_start");
  const body = start?.getInput("BODY")?.connection;
  if (!start || !body) return null;
  return inGroup(() => {
    const ids = parameterVariables(ws, spec.params);
    const block = ws.newBlock("nut_define") as FunctionBlock;
    block.build_(spec.name, ids);
    const svg = block as unknown as BlocklyTypes.BlockSvg;
    if (svg.initSvg) {
      svg.initSvg();
      svg.render();
    }
    block.previousConnection?.connect(body);
    return block;
  });
}

/** Ändert Name und Parameter einer Definition und aller ihrer Aufrufe in einem Schritt (ein Rückgängig). */
export function updateFunction(
  ws: Workspace,
  define: Block,
  spec: FunctionDialogResult,
) {
  const block = define as FunctionBlock;
  const oldName = String(define.getFieldValue("NAME") ?? "");
  const calls = functionCalls(ws, oldName);
  inGroup(() => {
    const map = ws.getVariableMap();
    const oldNames = parameterNames(define);
    // Ein umbenannter Parameter bleibt dieselbe Variable, damit der Körper der Funktion mitgeht.
    spec.params.forEach((name, i) => {
      const old = oldNames[i];
      if (old && old !== name && !map.getVariable(name)) {
        const variable = map.getVariable(old);
        if (variable) map.renameVariable(variable, name);
      }
    });
    const ids = parameterVariables(ws, spec.params);
    const before = JSON.stringify({ count: block.count_, params: block.paramIds_() });
    const sameShape = JSON.stringify(ids) === JSON.stringify(block.paramIds_());
    if (!sameShape) {
      block.build_(oldName, ids);
      Blockly.Events.fire(
        new Blockly.Events.BlockChange(
          define,
          "mutation",
          null,
          before,
          JSON.stringify({ count: ids.length, params: block.paramIds_() }),
        ),
      );
    }
    if (spec.name !== oldName) define.setFieldValue(spec.name, "NAME");
    for (const call of calls) {
      if (spec.name !== oldName) call.setFieldValue(spec.name, "NAME");
      resizeCall(call, spec.params.length);
    }
  });
  refreshFunctionCalls(ws);
}

/** Namen der Variablen, mit denen ein Funktionsname nicht zusammenstoßen darf. */
const variableNames = (ws: Workspace) =>
  ws
    .getVariableMap()
    .getAllVariables()
    .map((variable) => variable.getName());

/** „Neue Funktion anlegen“: Dialog, danach Definition in den Arbeitsbereich. `after` bekommt die neue Definition. */
export function openNewFunction(
  ws: Workspace,
  after?: (created: Block | null) => void,
) {
  if (!opener) return after?.(null);
  opener({
    mode: "new",
    initialName: "",
    initialParams: [],
    allowParams: options.get(ws)?.allowParams ?? true,
    otherFunctions: functionDefinitions(ws).map((info) => info.name),
    variables: variableNames(ws),
    blockLabel: blockLabelFor,
    calls: 0,
    done: (result) => after?.(result ? createFunction(ws, result) : null),
  });
}

/** „Funktion bearbeiten“: Dialog mit Name und Parametern der Definition. */
export function openEditFunction(ws: Workspace, define: Block) {
  if (!opener || define.isInFlyout || !define.isEditable()) return;
  const name = String(define.getFieldValue("NAME") ?? "");
  opener({
    mode: "edit",
    initialName: name,
    initialParams: parameterNames(define),
    allowParams: options.get(ws)?.allowParams ?? true,
    otherFunctions: functionDefinitions(ws)
      .map((info) => info.name)
      .filter((other) => other !== name),
    variables: variableNames(ws),
    blockLabel: blockLabelFor,
    calls: functionCalls(ws, name).length,
    done: (result) => {
      if (result && !define.isDeadOrDying()) updateFunction(ws, define, result);
    },
  });
}

/**
 * Löscht die Definition samt ihrer Aufrufe und der losen Parameter-Blöcke; gibt es Aufrufe, fragt ein Dialog
 * vorher nach (wie bei Variablen). Was im Körper des Befehls steht, verschwindet mit der Definition.
 */
export function deleteFunction(define: Block) {
  const ws = define.workspace;
  const name = String(define.getFieldValue("NAME") ?? "");
  const shown = lesbarerName(name, parameterNames(define));
  const calls = functionCalls(ws, name);
  const paramIds = new Set((define as FunctionBlock).paramIds_());
  // Lose Parameter-Blöcke (an nichts angeschlossen) gehören nur zu diesem Befehl.
  const loose = ws
    .getTopBlocks(false)
    .filter(
      (block) =>
        block.type === "nut_var" && paramIds.has(block.getFieldValue("NAME")),
    );
  const remove = () => {
    inGroup(() => {
      for (const call of calls) if (!call.isDeadOrDying()) call.dispose(true);
      for (const block of loose) if (!block.isDeadOrDying()) block.dispose(false);
      define.dispose(true);
    });
    notifier?.(`Befehl „${shown}“ gelöscht.`, () => ws.undo(false));
  };
  if (!calls.length) return remove();
  const count = calls.length === 1 ? "an einer Stelle" : `an ${calls.length} Stellen`;
  const callsText = calls.length === 1 ? "dieser Aufruf" : "diese Aufrufe";
  const looseNames = [...new Set(loose.map((block) => block.getField("NAME")?.getText() ?? ""))];
  const looseText = loose.length
    ? ` Auch ${loose.length === 1 ? "der lose Parameter-Block" : "die losen Parameter-Blöcke"} „${looseNames.join("“, „")}“ ${loose.length === 1 ? "verschwindet" : "verschwinden"}.`
    : "";
  Blockly.dialog.confirm(
    `Den Befehl „${shown}“ benutzt du ${count}. Wenn du ihn löschst, verschwindet er mit allem, was darin steht, und ${callsText}.${looseText} Danach kannst du das Löschen gleich rückgängig machen.`,
    (ok) => {
      if (ok) remove();
    },
  );
}

/** Parameter-Feld der Definition: zeigt den Namen als Marke; ein Zug daran holt einen Parameter-Block. */
export class NutParamField extends NutVariableField {
  /** Kennung der Variable, die dieses Feld zeigen soll (sie ist beim Anlegen des Feldes schon deklariert). */
  constructor(private readonly paramId: string | null = null) {
    super(null);
  }
  /** Legt keine Ersatzvariable („i“, „j“ …) an, sondern nimmt die deklarierte. */
  override initModel() {
    const block = this.getSourceBlock();
    if (!block) throw new Error("Parameter field without block");
    const variable = this.paramId
      ? block.workspace.getVariableMap().getVariableById(this.paramId)
      : null;
    if (variable) this.doValueUpdate_(variable.getId());
  }
  protected override showEditor_() {}
  protected override createTextArrow_() {}
  protected override createSVGArrow_() {}
  protected override onMouseDown_(event: PointerEvent) {
    const source = this.getSourceBlock();
    const variable = this.getVariable();
    const ws = source?.workspace as BlocklyTypes.WorkspaceSvg | undefined;
    if (
      !source ||
      !variable ||
      !ws ||
      source.isInFlyout ||
      !source.isEditable() ||
      !ws.getGesture
    )
      return super.onMouseDown_(event);
    const gesture = ws.getGesture(event);
    if (!gesture) return;
    const made = ws.newBlock("nut_var") as BlocklyTypes.BlockSvg;
    made.setFieldValue(variable.getId(), "NAME");
    made.initSvg();
    made.render();
    const rect = (this.getSvgRoot() as SVGGElement).getBoundingClientRect();
    made.moveTo(
      Blockly.utils.svgMath.screenToWsCoordinates(
        ws,
        new Blockly.utils.Coordinate(rect.left, rect.top),
      ),
    );
    // Den Zug übernimmt der neue Block; die Definition darunter (und die Arbeitsfläche) starten die Geste danach nur noch.
    gesture.handleBlockStart(event, made);
  }
}

type Item = Record<string, any>;
/** Braucht diese Kategorie den dynamischen Funktionsvorrat? */
export const usesFunctions = (contents: readonly Item[]) =>
  contents.some((item) => item.type === "nut_define" || item.type === "nut_call");

/**
 * Vorrat „Eigene Befehle“: der Knopf „Neue Funktion anlegen …“, dann je angelegter Funktion ihr Aufruf (mit einem
 * Steckplatz je Parameter, beim Wert-Aufruf nur wenn die Funktion ein „gib zurück“ hat), die Parameter als
 * Wert-Blöcke und die übrigen Blöcke der Kategorie. Gibt es keine Funktion, steht ein Hinweis statt der Aufrufe.
 */
export function functionFlyout(
  ws: BlocklyTypes.WorkspaceSvg,
  contents: readonly Item[],
): Item[] {
  const canDefine = contents.some((item) => item.type === "nut_define");
  const infos = functionDefinitions(ws);
  const out: Item[] = [];
  if (canDefine)
    out.push({
      kind: "button",
      text: "+ Neuer Befehl",
      callbackkey: NEW_FUNCTION_KEY,
      "web-class": "nut-function-button",
    });
  // Platz unter dem großen Knopf (er ist höher als ein normaler Flyout-Knopf).
  if (canDefine) out.push({ kind: "sep", gap: 44 });
  const wantsCall = contents.some((item) => item.type === "nut_call");
  const wantsValue = contents.some((item) => item.type === "nut_callValue");
  if (wantsCall && !infos.length)
    out.push({
      kind: "label",
      text: "Noch kein eigener Befehl. Lege zuerst einen an.",
    });
  const call = (type: string, info: FunctionInfo): Item => ({
    kind: "block",
    type,
    fields: { NAME: info.name },
    extraState: { count: info.params.length, params: info.params },
    inputs: Object.fromEntries(
      info.params.map((_, i) => [
        `ARG${i}`,
        { shadow: { type: "nut_number", fields: { VALUE: i + 1 } } },
      ]),
    ),
  });
  // Alphabetisch, damit die Reihenfolge nicht von der Lage im Programm abhängt; Parameter stehen je Befehl darunter.
  const sorted = [...infos].sort((x, y) => x.name.localeCompare(y.name, "de"));
  for (const info of sorted) {
    if (wantsCall) out.push(call("nut_call", info));
    if (wantsValue && info.returns) out.push(call("nut_callValue", info));
    if (info.paramIds.length) {
      out.push({ kind: "label", text: `Parameter von „${lesbarerName(info.name, info.params)}“` });
      for (const id of info.paramIds)
        out.push({ kind: "block", type: "nut_var", fields: { NAME: { id } } });
    }
  }
  for (const item of contents)
    if (!["nut_define", "nut_call", "nut_callValue"].includes(item.type))
      out.push(item);
  return out;
}
