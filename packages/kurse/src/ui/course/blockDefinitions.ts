import Blockly, { setGermanBlocklyLocale } from "../../course/blockly";
import type * as BlocklyTypes from "blockly/core";
import { blockColors as colors, schoolColors } from "../../course/theme";
import type { Task } from "../../course/engine";
import { getUniverse, UNIVERSES, type Universe } from "../../course/universes";
import { worldBlockType } from "../../course/blockProgram";
import { figurText } from "../../course/figur";
import { sensorMenus } from "../../course/sensorMenus";
import { newVariableButton } from "./variableField";
import {
  deleteFunction,
  functionDefinitions,
  NutNameField,
  NutParamField,
  labelCall,
  labelDefinition,
  openEditFunction,
} from "./functionBlocks";

setGermanBlocklyLocale();
const dummy = { type: "input_dummy" };
const value = (name: string, check?: string) => ({
  type: "input_value",
  name,
  ...(check ? { check } : {}),
});
const body = (name: string) => ({ type: "input_statement", name });
const text = (name: string, initial: string) => ({
  type: "field_nut_text",
  name,
  text: initial,
});
/**
 * Namen, die eine Welt im Aufbau der Aufgabe vorgibt (Küche: Schritte und Gerichte der Rezeptkarte), je Feld des Aufbaus.
 * Befehle nennen das Feld in `namenAus`; alle Varianten einer Aufgabe zählen zusammen.
 */
type Namen = Map<string, string[]>;
const namenVon = new WeakMap<object, Namen>();
export function setRezeptNamen(workspace: BlocklyTypes.Workspace, task: Task) {
  const namen: Namen = new Map();
  const felder = new Set(
    (getUniverse(task.universe)?.commands ?? [])
      .concat(getUniverse(task.universe)?.queries ?? [])
      .flatMap((spec) => (spec.params ?? []).flatMap((param) => param.namenAus ?? [])),
  );
  const aufbauten = [task.universeSetup, ...(task.cases ?? []).map((fall) => fall.universeSetup)];
  for (const feld of felder) {
    const alle = new Set(
      aufbauten.flatMap((aufbau) => Object.keys((aufbau as Record<string, object> | undefined)?.[feld] ?? {})),
    );
    if (alle.size) namen.set(feld, [...alle]);
  }
  if (namen.size) namenVon.set(workspace, namen);
  else namenVon.delete(workspace);
}

const ANDERER_TEXT = "\u0000anderer";
/**
 * Textfeld des Textblocks. Gibt die Aufgabe Namen vor, wählt man sie aus einem Menü statt sie zu tippen; der Block bleibt ein
 * gewöhnlicher Text (gleiches Programm, Variablen und Ausdrücke lassen sich weiter einsetzen). In einem Namenseingang stehen nur
 * die passenden Namen, sonst alle und „Anderen Text tippen“.
 */
class NutTextField extends Blockly.FieldTextInput {
  private namen(): Namen | undefined {
    const ws = this.getSourceBlock()?.workspace as
      | (BlocklyTypes.Workspace & { targetWorkspace?: BlocklyTypes.Workspace })
      | undefined;
    return ws ? namenVon.get(ws.targetWorkspace ?? ws) : undefined;
  }
  /** Das Feld des Aufbaus, wenn der Text in einem Namenseingang steckt. */
  private eingang(): string | undefined {
    const ziel = this.getSourceBlock()?.outputConnection?.targetConnection;
    const eltern = ziel?.getSourceBlock();
    const input = eltern?.inputList.find((item) => item.connection === ziel);
    if (!eltern || !input) return undefined;
    for (const universe of UNIVERSES)
      for (const spec of [...universe.commands, ...universe.queries])
        if (worldBlockType(spec.name) === eltern.type)
          return spec.params?.[Number(input.name.slice(3))]?.namenAus;
    return undefined;
  }
  protected override getDisplayText_() {
    if (!this.namen()) return super.getDisplayText_();
    return `${this.getValue() ? super.getDisplayText_() : "wählen"}\u00a0▾`;
  }
  protected override showEditor_(e?: Event, quiet?: boolean) {
    const namen = this.namen();
    if (!namen) return super.showEditor_(e, quiet);
    const feld = this.eingang();
    const auswahl = (feld && namen.get(feld)) || [...new Set([...namen.values()].flat())];
    const menu = new Blockly.Menu();
    const tippen = () => super.showEditor_(undefined, quiet);
    for (const name of feld ? auswahl : [...auswahl, ANDERER_TEXT]) {
      const item = new Blockly.MenuItem(name === ANDERER_TEXT ? "Anderen Text tippen …" : name, name);
      item.setCheckable(true);
      item.setChecked(name === this.getValue());
      menu.addChild(item);
      item.onAction(() => {
        Blockly.DropDownDiv.hideIfOwner(this, true);
        if (name === ANDERER_TEXT) window.setTimeout(tippen);
        else this.setValue(name);
      }, this);
    }
    Blockly.DropDownDiv.clearContent();
    const element = menu.render(Blockly.DropDownDiv.getContentDiv());
    element.classList.add("blocklyDropdownMenu");
    // Wie bei den anderen Aufklappmenüs: in der Blockfarbe, sonst steht weiße Schrift auf weißem Grund.
    const block = this.getSourceBlock() as BlocklyTypes.BlockSvg;
    Blockly.DropDownDiv.setColour(block.getColour(), block.getColourTertiary());
    Blockly.DropDownDiv.showPositionedByField(this, () => menu.dispose());
    Blockly.DropDownDiv.getContentDiv().style.height = `${menu.getSize().height}px`;
    menu.focus();
  }
}
Blockly.fieldRegistry.register("field_nut_text", NutTextField);

/** Variablen werden gewählt (Aufklappmenü), nie getippt. */
const variable = (name: string) => ({ type: "field_nut_variable", name });
const dropdown = (name: string, options: string[][]) => ({
  type: "field_dropdown",
  name,
  options,
});
const command = (
  type: string,
  message0: string,
  args0: object[],
  colour: string,
  tooltip: string,
) => ({
  type: `nut_${type}`,
  message0,
  args0,
  colour,
  tooltip,
  previousStatement: null,
  nextStatement: null,
  inputsInline: true,
});
const reporter = (
  type: string,
  message0: string,
  args0: object[],
  output: string | null,
  colour: string,
  tooltip = "",
) => ({
  type: `nut_${type}`,
  message0,
  args0,
  colour,
  tooltip,
  output,
  inputsInline: true,
});

Blockly.common.defineBlocksWithJsonArray([
  {
    type: "nut_start",
    hat: "cap",
    message0: "Start %1 %2",
    args0: [dummy, body("BODY")],
    colour: colors.entry,
    tooltip: "Verbinde hier Nutrottos Befehle.",
  },
  ...(["move", "left", "right", "collect", "build", "interact", "putDown"] as const).map(
    (type, i) =>
      command(
        type,
        [
          "vorwärts",
          "links drehen ↺",
          "rechts drehen ↻",
          "sammeln",
          "Brücke bauen",
          "Station benutzen",
          "ablegen",
        ][i],
        [],
        ["collect", "build", "interact", "putDown"].includes(type)
          ? colors.action
          : colors.motion,
        [
          "Ein Feld in die Blickrichtung gehen.",
          "Um 90 Grad nach links drehen.",
          "Um 90 Grad nach rechts drehen.",
          "Sammelt: die Karotte direkt vor Nutrotto, ein Jungtier oder eine Riegelrübe auf {sein}em Feld.",
          "Eine Brücke auf der markierten Wasserstelle direkt vor Nutrotto bauen.",
          "Die Station direkt vor Nutrotto benutzen: Laterne, Beet, Paketstation oder Schalter.",
          "Im Nest alle Jungtiere vom Rücken ins Nest setzen.",
        ][i],
      ),
  ),
  command(
    "repeat",
    "wiederhole %1 mal %2 %3",
    [value("COUNT", "Number"), dummy, body("BODY")],
    colors.loop,
    "Die Befehle im Inneren so oft wiederholen.",
  ),
  command(
    "if",
    "wenn %1 %2 dann %3 sonst %4",
    [value("CONDITION", "Boolean"), dummy, body("THEN"), body("ELSE")],
    colors.condition,
    "Die Bedingung einmal prüfen und den passenden Zweig ausführen.",
  ),
  command(
    "while",
    "solange %1 %2 %3 %4",
    [
      dropdown("NEGATE", [
        ["", "false"],
        ["nicht", "true"],
      ]),
      value("CONDITION", "Boolean"),
      dummy,
      body("BODY"),
    ],
    colors.loop,
    "Die Bedingung vor jedem Durchlauf erneut prüfen.",
  ),
  command(
    "set",
    "setze %1 auf %2",
    [variable("NAME"), value("VALUE")],
    colors.variable,
    "Einen Wert unter diesem Namen speichern. Der vorherige Wert wird ersetzt.",
  ),
  command(
    "change",
    "ändere %1 um %2",
    [variable("NAME"), value("VALUE", "Number")],
    colors.variable,
    "Die Zahl zum bisherigen Wert hinzufügen.",
  ),
  command(
    "for",
    "für %1 von %2 bis vor %3 in Schritten von %4 %5 %6",
    [
      variable("NAME"),
      value("START", "Number"),
      value("END", "Number"),
      value("STEP", "Number"),
      dummy,
      body("BODY"),
    ],
    colors.loop,
    "Der Endwert ist ausgeschlossen. Die Zählvariable hat in jedem Durchlauf den nächsten Wert.",
  ),
  command(
    "write",
    "gib %1 aus",
    [value("VALUE")],
    colors.text,
    "Den Wert zur Ausgabe hinzufügen.",
  ),
  command(
    "append",
    "hänge %1 an %2 an",
    [value("VALUE"), variable("NAME")],
    colors.data,
    "Einen Wert am Ende der Liste speichern.",
  ),
  command(
    "setItem",
    "setze in %1 Index %2 auf %3",
    [variable("NAME"), value("INDEX", "Number"), value("VALUE")],
    colors.data,
    "Einen vorhandenen Listeneintrag ersetzen. Der erste Index ist 0.",
  ),
  reporter(
    "number",
    "%1",
    [{ type: "field_number", name: "VALUE", value: 0 }],
    "Number",
    colors.math,
  ),
  reporter("text", "“ %1 ”", [text("VALUE", "Fertig")], "String", colors.text),
  reporter(
    "boolean",
    "%1",
    [
      dropdown("VALUE", [
        ["wahr", "true"],
        ["falsch", "false"],
      ]),
    ],
    "Boolean",
    colors.condition,
  ),
  reporter(
    "var",
    "%1",
    [variable("NAME")],
    null,
    colors.variable,
    "Den aktuell gespeicherten Wert lesen.",
  ),
  reporter(
    "babyNumber",
    "Nummer des Jungtiers hier",
    [],
    "Number",
    colors.math,
    "Die Nummer des Jungtiers auf Nutrottos Feld (0, wenn dort keins sitzt).",
  ),
  reporter(
    "backCount",
    "Jungtiere auf dem Rücken",
    [],
    "Number",
    colors.math,
    "Wie viele Jungtiere gerade auf Nutrottos Rücken sitzen (höchstens 3).",
  ),
  reporter(
    "math",
    "%1 %2 %3",
    [
      value("LEFT"),
      dropdown("OP", [
        ["+", "+"],
        ["−", "-"],
        ["×", "*"],
        ["÷", "/"],
        ["Rest", "%"],
      ]),
      value("RIGHT"),
    ],
    null,
    colors.math,
  ),
  reporter(
    "compare",
    "%1 %2 %3",
    [
      value("LEFT"),
      dropdown("OP", [
        ["=", "=="],
        ["≠", "!="],
        ["<", "<"],
        ["≤", "<="],
        [">", ">"],
        ["≥", ">="],
      ]),
      value("RIGHT"),
    ],
    "Boolean",
    colors.condition,
  ),
  reporter(
    "logic",
    "%1 %2 %3",
    [
      value("LEFT", "Boolean"),
      dropdown("OP", [
        ["und", "and"],
        ["oder", "or"],
      ]),
      value("RIGHT", "Boolean"),
    ],
    "Boolean",
    colors.condition,
  ),
  reporter(
    "not",
    "nicht %1",
    [value("VALUE", "Boolean")],
    "Boolean",
    colors.condition,
  ),
  reporter(
    "read",
    "nächste Eingabe",
    [],
    null,
    colors.text,
    "Den nächsten Wert aus dem Auftrag lesen.",
  ),
  reporter("length", "Länge von %1", [value("VALUE")], "Number", colors.data),
  reporter(
    "item",
    "in %1 Index %2",
    [value("LIST", "Array"), value("INDEX", "Number")],
    null,
    colors.data,
    "Der erste Listeneintrag hat Index 0.",
  ),
  reporter(
    "numberFromText",
    "Zahl aus %1",
    [value("VALUE")],
    "Number",
    colors.math,
  ),
  reporter(
    "textPart",
    "in %1 von %2 bis vor %3",
    [value("TEXT", "String"), value("START", "Number"), value("END", "Number")],
    "String",
    colors.text,
  ),
  reporter("collected", "gesammelte Karotten", [], "Number", colors.action),
  {
    ...command(
      "return",
      "gib zurück %1",
      [value("VALUE")],
      colors.function,
      "Beendet die Funktion und gibt den Wert als Ergebnis zurück.",
    ),
    nextStatement: undefined,
  },
]);

/**
 * Die zwei Sensor-Blöcke „vorne ist [▾]?“ und „hier ist [▾]?“. Das Menü wächst mit dem Kurs: Es zeigt nur die
 * Einträge, die bis zur aktuellen Aufgabe eingeführt sind (`sensorMenus`); der Wert im Block bleibt immer gültig.
 */
export const AHEAD_ENTRIES: [string, string][] = [
  ["Weg frei", "path"],
  ["Karotte", "carrot"],
  ["Wasser", "water"],
  ["Schalter", "switch"],
  ["Station", "station"],
  ["Eis", "ice"],
  ["Fels", "rock"],
  ["Tor zu", "gateShut"],
  ["Kante", "edge"],
  ["Wand", "wall"],
];
export const HERE_ENTRIES: [string, string][] = [
  ["Karotte", "carrotHere"],
  ["Rübe", "turnipHere"],
  ["Jungtier", "babyHere"],
  ["Nest", "nestHere"],
  ["Bau", "burrowHere"],
  ["Ziel", "goal"],
];
type SensorMenus = { ahead: Set<string>; here: Set<string> };
const menusOf = new WeakMap<object, SensorMenus>();
/** Setzt die sichtbaren Menüeinträge eines Arbeitsbereichs (nach der Aufgabe). Ohne Angabe zeigt das Menü alles. */
export function setSensorMenus(
  workspace: BlocklyTypes.Workspace,
  menus: SensorMenus | undefined,
) {
  if (menus) menusOf.set(workspace, menus);
  else menusOf.delete(workspace);
}
function menusFor(block: BlocklyTypes.Block | null): SensorMenus | undefined {
  const workspace = block?.workspace as
    | (BlocklyTypes.Workspace & { targetWorkspace?: BlocklyTypes.Workspace })
    | undefined;
  return workspace
    ? (menusOf.get(workspace.targetWorkspace ?? workspace) ??
        menusOf.get(workspace))
    : undefined;
}
class GrowingDropdown extends Blockly.FieldDropdown {
  private menu: keyof SensorMenus = "ahead";
  static create(menu: keyof SensorMenus, entries: [string, string][]) {
    const field = new GrowingDropdown(entries);
    field.menu = menu;
    return field;
  }
  /** Die Auswahl (useCache === false) zeigt nur eingeführte Einträge; Prüfen und Laden kennen alle. */
  override getOptions(useCache?: boolean) {
    const options = super.getOptions(useCache);
    if (useCache !== false) return options;
    const shown = menusFor(this.getSourceBlock())?.[this.menu];
    return shown
      ? options.filter(
          (option) => shown.has(option[1] as string) || option[1] === this.getValue(),
        )
      : options;
  }
}
for (const [type, label, field, menu, entries, tooltip] of [
  [
    "nut_senseAhead",
    "vorne ist",
    "AHEAD",
    "ahead",
    AHEAD_ENTRIES,
    "Prüft das Feld direkt vor Nutrotto.",
  ],
  [
    "nut_senseHere",
    "hier ist",
    "HERE",
    "here",
    HERE_ENTRIES,
    "Prüft das Feld, auf dem Nutrotto gerade steht.",
  ],
] as const) {
  Blockly.Blocks[type] = {
    init(this: BlocklyTypes.Block) {
      this.appendDummyInput()
        .appendField(label)
        .appendField(
          GrowingDropdown.create(menu, entries as unknown as [string, string][]),
          field,
        )
        .appendField("?");
      this.setOutput(true, "Boolean");
      this.setColour(colors.condition);
      this.setInputsInline(true);
      this.setTooltip(tooltip);
    },
  };
}

type VariableBlock = BlocklyTypes.Block & {
  count_: number;
  updateShape_: (count: number) => void;
  changeCount_: (delta: number) => void;
};
const icon = (plus: boolean) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22"><circle cx="11" cy="11" r="10" fill="white" fill-opacity=".22"/><path d="M6 11h10${plus ? "M11 6v10" : ""}" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`)}`;
for (const [type, prefix, label, colour, isList] of [
  ["nut_list", "ITEM", "Liste", colors.data, true],
  ["nut_call", "ARG", "", colors.function, false],
  ["nut_callValue", "ARG", "", colors.function, false],
] as const) {
  const reporterCall = type === "nut_callValue";
  Blockly.Blocks[type] = {
    init(this: VariableBlock) {
      const header = this.appendDummyInput("HEADER");
      // Der Name eines Aufrufs kommt aus der Palette („Neue Funktion anlegen“), nie aus einem Eingabefeld.
      if (!isList) header.appendField(new NutNameField(""), "NAME");
      else {
        header.appendField(label);
        header.appendField(
          new Blockly.FieldImage(icon(false), 22, 22, "Eingabe entfernen", () =>
            this.changeCount_(-1),
          ),
        );
        header.appendField(
          new Blockly.FieldImage(icon(true), 22, 22, "Eingabe hinzufügen", () =>
            this.changeCount_(1),
          ),
        );
      }
      this.setColour(colour);
      this.setInputsInline(true);
      if (isList) this.setOutput(true, "Array");
      else if (reporterCall) this.setOutput(true, null);
      else {
        this.setPreviousStatement(true);
        this.setNextStatement(true);
      }
      this.setTooltip(
        isList
          ? "Werte in Reihenfolge. Mit + oder − Einträge ändern; der erste Index ist 0."
          : reporterCall
            ? "Den eigenen Befehl ausführen und sein Ergebnis (gib zurück) als Wert benutzen."
            : "Den eigenen Befehl ausführen. Fülle für jeden Parameter einen Wert ein.",
      );
      this.count_ = 0;
      this.updateShape_(isList ? 3 : 0);
      if (!isList)
        (this as any).customContextMenu = (menu: any[]) => {
          const ws = this.workspace;
          const define = functionDefinitions(ws).find(
            (info) => info.name === this.getFieldValue("NAME"),
          )?.block;
          if (this.isInFlyout) return;
          menu.unshift(
            {
              text: "Befehl bearbeiten …",
              enabled: !!define,
              callback: () => define && openEditFunction(ws, define),
            },
            {
              text: "Zum Befehl springen",
              enabled: !!define,
              callback: () => {
                if (!define) return;
                (ws as BlocklyTypes.WorkspaceSvg).centerOnBlock(define.id, true);
                Blockly.common.setSelected(define as BlocklyTypes.BlockSvg);
              },
            },
          );
        };
    },
    saveExtraState(this: VariableBlock) {
      return { count: this.count_ };
    },
    loadExtraState(
      this: VariableBlock,
      state: { count?: unknown; params?: unknown },
    ) {
      this.updateShape_(
        typeof state.count === "number" && Number.isInteger(state.count)
          ? Math.min(100, Math.max(0, state.count))
          : 0,
      );
      // Der Vorrat nennt die Parameternamen gleich mit (sie werden nicht gespeichert, sondern aus der Definition gelesen).
      if (!isList && Array.isArray(state.params)) {
        (this as any).params_ = state.params.map(String);
        (this as any).relabel_();
      }
    },
    ...(!isList && {
      relabel_(this: BlocklyTypes.Block & { params_?: string[] }) {
        labelCall(this, this.params_ ?? []);
      },
    }),
    updateShape_(this: VariableBlock, count: number) {
      for (let i = this.count_ - 1; i >= count; i--)
        this.removeInput(`${prefix}${i}`);
      for (let i = this.count_; i < count; i++)
        this.appendValueInput(`${prefix}${i}`).appendField(
          isList ? (i ? "," : "") : new Blockly.FieldLabel(""),
        );
      this.count_ = count;
      (this as any).relabel_?.();
    },
    changeCount_(this: VariableBlock, delta: number) {
      if (this.isInFlyout || !this.isEditable()) return;
      const next = Math.min(100, Math.max(0, this.count_ + delta));
      if (next === this.count_) return;
      const group = Blockly.Events.getGroup();
      if (!group) Blockly.Events.setGroup(true);
      try {
        const previous = JSON.stringify({ count: this.count_ });
        this.updateShape_(next);
        Blockly.Events.fire(
          new Blockly.Events.BlockChange(
            this,
            "mutation",
            null,
            previous,
            JSON.stringify({ count: next }),
          ),
        );
      } finally {
        if (!group) Blockly.Events.setGroup(false);
      }
    },
  };
}

type DefineBlock = BlocklyTypes.Block & {
  count_: number;
  build_: (name: string | null, params: (string | null)[]) => void;
  paramIds_: () => (string | null)[];
};
// Der Stift ist groß genug zum Antippen (auch bei Handy-Zoom 0,6); sichtbar bleibt nur der kleine Kreis.
const pencilSize = typeof window !== "undefined" && window.matchMedia?.("(max-width: 520px)").matches ? 72 : 40;
const pencil = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="-6 -6 34 34"><circle cx="11" cy="11" r="10" fill="white" fill-opacity=".3"/><path d="M7 15l.6-2.6 5.9-5.9a1.2 1.2 0 011.7 0l.3.3a1.2 1.2 0 010 1.7l-5.9 5.9z" fill="none" stroke="white" stroke-width="1.6" stroke-linejoin="round"/></svg>`)}`;
// „definiere NAME mit PARAMETERN“: Name und Parameter entstehen im Dialog „Neuer Befehl“ (und „Befehl
// bearbeiten“); der Block zeigt sie nur an. Jeder Parameter ist eine deklarierte Variable und lässt sich als
// Wert-Block in den Körper ziehen.
Blockly.Blocks["nut_define"] = {
  init(this: DefineBlock) {
    this.setColour(colors.function);
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setTooltip(
      "Eigener Befehl. Name und Parameter änderst du mit dem Stift. Ziehe einen Parameter in den Körper, um ihn zu benutzen. Erst ein Aufruf führt den Körper aus.",
    );
    this.appendStatementInput("BODY");
    this.count_ = 0;
    this.build_("befehl", []);
    // Löschen mit Rückfrage, wenn es noch Aufrufe gibt (Entf, Kontextmenü); aus dem Vorrat wird nichts gelöscht.
    (this as any).checkAndDelete = function (this: DefineBlock) {
      if (this.workspace.isFlyout) return;
      Blockly.Events.setGroup(true);
      try {
        (this.workspace as BlocklyTypes.WorkspaceSvg).hideChaff();
        deleteFunction(this);
      } finally {
        Blockly.Events.setGroup(false);
      }
    };
    (this as any).customContextMenu = (menu: any[]) => {
      if (this.isInFlyout) return;
      // Ein zweiter Befehl mit gleichem Namen soll nicht entstehen: kein Duplizieren; Löschen heißt „Befehl löschen“.
      for (let i = menu.length - 1; i >= 0; i--) {
        // Der Text kann ein String oder ein Element (mit Tastenkürzel) sein.
        const label = String(
          typeof menu[i].text === "string" ? menu[i].text : (menu[i].text?.textContent ?? ""),
        );
        if (/^\s*Duplizieren/.test(label)) menu.splice(i, 1);
        else if (/lösch/i.test(label)) {
          menu[i].text = "Befehl löschen";
          menu[i].callback = () => (this as unknown as BlocklyTypes.BlockSvg).checkAndDelete();
        }
      }
      menu.unshift({
        text: "Befehl bearbeiten …",
        enabled: this.isEditable(),
        callback: () => openEditFunction(this.workspace, this),
      });
    };
  },
  saveExtraState(this: DefineBlock) {
    return { count: this.count_, params: this.paramIds_() };
  },
  loadExtraState(
    this: DefineBlock,
    state: { count?: unknown; params?: unknown },
  ) {
    const count =
      typeof state.count === "number" && Number.isInteger(state.count)
        ? Math.min(8, Math.max(0, state.count))
        : 0;
    const ids = Array.isArray(state.params) ? state.params : [];
    this.build_(
      null,
      Array.from({ length: count }, (_, i) =>
        typeof ids[i] === "string" ? ids[i] : null,
      ),
    );
  },
  paramIds_(this: DefineBlock) {
    return Array.from({ length: this.count_ }, (_, i) => {
      const id = this.getFieldValue(`PARAM${i}`);
      return typeof id === "string" ? id : null;
    });
  },
  build_(this: DefineBlock, name: string | null, params: (string | null)[]) {
    const label = name ?? this.getFieldValue("NAME") ?? "befehl";
    if (this.getInput("HEADER")) this.removeInput("HEADER");
    const header = this.appendDummyInput("HEADER").appendField("definiere");
    header.appendField(new NutNameField(label), "NAME");
    params.forEach((id, i) => {
      header.appendField(new Blockly.FieldLabel(""), `T${i}`);
      header.appendField(new NutParamField(id), `PARAM${i}`);
    });
    header.appendField(new Blockly.FieldLabel(""), `T${params.length}`);
    header.appendField(
      new Blockly.FieldImage(pencil, pencilSize, pencilSize, "Befehl bearbeiten", () =>
        openEditFunction(this.workspace, this),
      ),
    );
    this.moveInputBefore("HEADER", "BODY");
    this.count_ = params.length;
    params.forEach((id, i) => {
      if (id && this.workspace.getVariableMap().getVariableById(id))
        this.setFieldValue(id, `PARAM${i}`);
    });
    labelDefinition(this);
  },
  relabel_(this: DefineBlock) {
    if (this.getField("T0")) labelDefinition(this);
  },
};

// Each world contributes its own command and sensor blocks.
const outputType = { number: "Number", boolean: "Boolean", string: "String", list: "Array" };
Blockly.common.defineBlocksWithJsonArray(
  UNIVERSES.flatMap((universe) =>
    [...universe.commands, ...universe.queries].map((spec) => ({
      type: worldBlockType(spec.name),
      message0: spec.block,
      args0: (spec.params ?? []).map((param, i) =>
        param.options
          ? dropdown(`ARG${i}`, param.options)
          : value(`ARG${i}`, param.type === "number" ? "Number" : "String"),
      ),
      colour: universe.gruppen?.[spec.gruppe ?? ""]?.colour ?? universe.colour,
      tooltip: spec.tooltip,
      inputsInline: true,
      ...("returns" in spec
        ? { output: outputType[spec.returns as keyof typeof outputType] }
        : { previousStatement: null, nextStatement: null }),
    })),
  ),
);

// Tooltips nennen die Figur: Name und Pronomen (Nutrotto/Nutrina) werden erst beim Anzeigen eingesetzt, damit ein Wechsel
// der Figur ohne Neuladen wirkt.
for (const definition of Object.values(Blockly.Blocks) as { init?: (this: BlocklyTypes.Block) => void }[]) {
  const init = definition?.init;
  if (typeof init !== "function") continue;
  definition.init = function (this: BlocklyTypes.Block) {
    init.call(this);
    const tip = (this as unknown as { tooltip?: unknown }).tooltip;
    if (typeof tip === "string" && /Nutrotto|\{/.test(tip)) this.setTooltip(() => figurText(tip));
  };
}

export const blockTheme = Blockly.Theme.defineTheme("nutrotto", {
  name: "nutrotto",
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#ffffff",
    toolboxBackgroundColour: "#f4f6fa",
    toolboxForegroundColour: "#374766",
    flyoutBackgroundColour: "#edf1f8",
    flyoutForegroundColour: "#24334d",
    flyoutOpacity: 1,
    scrollbarColour: schoolColors.lightBlue,
    insertionMarkerColour: schoolColors.blue,
    insertionMarkerOpacity: 0.3,
  },
  fontStyle: {
    family: "DM Sans Variable, system-ui, sans-serif",
    weight: "500",
    size: 15,
  },
});
/** Dunkles Gegenstück (html[data-theme="dark"]): Arbeitsfläche, Palette und Schrift dunkel, Blockfarben bleiben. */
export const blockThemeDark = Blockly.Theme.defineTheme("nutrotto-dark", {
  name: "nutrotto-dark",
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#1a2233",
    toolboxBackgroundColour: "#232d42",
    toolboxForegroundColour: "#e7ecf6",
    flyoutBackgroundColour: "#2a3550",
    flyoutForegroundColour: "#e7ecf6",
    flyoutOpacity: 1,
    scrollbarColour: "#7ea2e6",
    insertionMarkerColour: "#a9c3f2",
    insertionMarkerOpacity: 0.4,
  },
  fontStyle: {
    family: "DM Sans Variable, system-ui, sans-serif",
    weight: "500",
    size: 15,
  },
});
/** Dunkel: von Hand (html[data-theme="dark"]) oder wie das Gerät, solange nichts anderes gewählt ist. */
export const istDunkel = () => {
  if (typeof document === "undefined") return false;
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "dark") return true;
  if (chosen === "light") return false;
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
};
const shadowNumber = (n: number) => ({
  shadow: { type: "nut_number", fields: { VALUE: n } },
});
const shadowText = (s: string) => ({
  shadow: { type: "nut_text", fields: { VALUE: s } },
});
const shadowSensor = () => ({
  shadow: { type: "nut_senseAhead", fields: { AHEAD: "path" } },
});
const block = (name: string, inputs?: object, fields?: object) => ({
  kind: "block",
  type: `nut_${name}`,
  ...(inputs ? { inputs } : {}),
  ...(fields ? { fields } : {}),
});
function worldToolboxBlock(spec: Universe["commands"][number]) {
  const inputs = Object.fromEntries(
    (spec.params ?? []).flatMap((param, i) =>
      param.options
        ? []
        : [
            [
              `ARG${i}`,
              param.type === "number"
                ? shadowNumber(Number(param.default))
                : shadowText(String(param.default)),
            ],
          ],
    ),
  );
  return {
    kind: "block",
    type: worldBlockType(spec.name),
    ...(Object.keys(inputs).length ? { inputs } : {}),
  };
}
/** Erst damit legt das Kind selbst Variablen an; Zählvariable und Eingaben eigener Befehle bringen ihren Block mit. */
const MERKEN_FEATURES = ["set", "change", "append", "setItem"];
export type Toolbox = {
  kind: "categoryToolbox";
  contents: { kind: string; name: string; colour: string; contents: any[] }[];
};
export function taskToolbox(task: Task): Toolbox {
  const shown = task.toolbox ?? task.available;
  const has = (name: string) => shown.includes(name);
  const category = (name: string, colour: string, contents: any[]) =>
    contents.length ? [{ kind: "category", name, colour, contents }] : [];
  const universe = getUniverse(task.universe);
  if (universe) return worldToolbox(task, universe, has, category);
  return {
    kind: "categoryToolbox",
    contents: [
      ...category(
        "Bewegen",
        colors.motion,
        ["move", "left", "right"].filter(has).map((n) => block(n)),
      ),
      ...category("Sammeln", colors.action, [
        ...(has("collect") ? [block("collect")] : []),
        ...(has("putDown") ? [block("putDown")] : []),
        ...(has("collected") ? [block("collected")] : []),
        ...(has("backCount") ? [block("backCount")] : []),
        ...(has("babyNumber") ? [block("babyNumber")] : []),
      ]),
      ...category("Welt verändern", colors.action, [
        ...(has("build") ? [block("build")] : []),
        ...(has("interact") ? [block("interact")] : []),
      ]),
      ...category("Wiederholen", colors.loop, [
        ...(has("repeat") ? [block("repeat", { COUNT: shadowNumber(3) })] : []),
        ...(has("while")
          ? [block("while", { CONDITION: shadowSensor() })]
          : []),
        ...(has("for")
          ? [
              block("for", {
                START: shadowNumber(0),
                END: shadowNumber(3),
                STEP: shadowNumber(1),
              }),
              // Ohne „setze“ gibt es keine Kategorie „Merken“: Die Zählvariable liegt dann gleich beim Block.
              ...(MERKEN_FEATURES.some(has) ? [] : [block("var")]),
            ]
          : []),
      ]),
      ...category("Entscheiden", colors.condition, [
        ...(has("if") ? [block("if", { CONDITION: shadowSensor() })] : []),
        ...(has("if") || has("while")
          ? [
              block("senseAhead", undefined, { AHEAD: "path" }),
              block("senseHere", undefined, {
                HERE: [...sensorMenus(shown, task).here][0] ?? "goal",
              }),
            ]
          : []),
        ...(has("logic")
          ? [
              block("compare", {
                LEFT: shadowNumber(0),
                RIGHT: shadowNumber(1),
              }),
              block("logic"),
              block("not"),
              block("boolean"),
            ]
          : []),
      ]),
      ...category("Merken", colors.variable, !MERKEN_FEATURES.some(has) ? [] : [
        // Variablen werden hier angelegt, nicht in Blöcken getippt.
        newVariableButton(),
        ...(has("set") ? [block("set", { VALUE: shadowNumber(0) })] : []),
        ...(has("set") || has("for") || has("define") ? [block("var")] : []),
        ...(has("change") ? [block("change", { VALUE: shadowNumber(1) })] : []),
      ]),
      ...category("Rechnen", colors.math, [
        ...(has("math")
          ? [block("math", { LEFT: shadowNumber(0), RIGHT: shadowNumber(1) })]
          : []),
        ...(has("repeat") ||
        has("for") ||
        has("set") ||
        has("write") ||
        has("math")
          ? [block("number")]
          : []),
        ...(has("number")
          ? [block("numberFromText", { VALUE: shadowText("3") })]
          : []),
      ]),
      ...category("Eigene Befehle", colors.function, [
        ...(has("define") ? [block("define")] : []),
        ...(has("call") ? [block("call", { ARG0: shadowNumber(3) })] : []),
        ...(has("return")
          ? [
              block("return", { VALUE: shadowNumber(0) }),
              { ...block("callValue", { ARG0: shadowNumber(3) }), extraState: { count: 1 } },
            ]
          : []),
      ]),
      ...category("Text und Ausgabe", colors.text, [
        ...(has("read") ? [block("read")] : []),
        ...(has("write")
          ? [block("write", { VALUE: shadowText("Fertig") }), block("text")]
          : []),
        ...(has("textPart")
          ? [
              block("textPart", {
                TEXT: shadowText("Nutrotto"),
                START: shadowNumber(0),
                END: shadowNumber(3),
              }),
            ]
          : []),
      ]),
      ...category("Listen", colors.data, [
        ...(has("lists")
          ? [
              {
                ...block("list", {
                  ITEM0: shadowNumber(1),
                  ITEM1: shadowNumber(2),
                  ITEM2: shadowNumber(3),
                }),
                extraState: { count: 3 },
              },
            ]
          : []),
        ...(has("length") || has("lists") || has("textPart")
          ? [block("length")]
          : []),
        ...(has("item") || has("lists")
          ? [block("item", { INDEX: shadowNumber(0) })]
          : []),
        ...(has("append") ? [block("append", { VALUE: shadowNumber(0) })] : []),
        ...(has("setItem")
          ? [
              block("setItem", {
                INDEX: shadowNumber(0),
                VALUE: shadowNumber(0),
              }),
            ]
          : []),
      ]),
    ],
  };
}

/** Toolbox of a non-garden world: its own commands and sensors, then shared language blocks. */
function worldToolbox(
  task: Task,
  universe: Universe,
  has: (name: string) => boolean,
  category: (name: string, colour: string, contents: any[]) => any[],
): Toolbox {
  const commands = universe.commands.filter((spec) => has(spec.name));
  const sensors = universe.queries.filter((spec) => has(spec.name));
  const firstBoolean = sensors.find((spec) => spec.returns === "boolean");
  const condition = firstBoolean
    ? { shadow: { type: worldBlockType(firstBoolean.name) } }
    : { shadow: { type: "nut_boolean", fields: { VALUE: "true" } } };
  const garden: Toolbox = taskToolbox({ ...task, universe: undefined, stations: [] });
  const shared: Toolbox["contents"] = garden.contents.filter(
    (entry: any) =>
      !["Bewegen", "Sammeln", "Welt verändern"].includes(entry.name),
  );
  for (const entry of shared as any[])
    entry.contents = entry.contents
      .filter(
        (item: any) =>
          !["nut_senseAhead", "nut_senseHere"].includes(item.type),
      )
      .map((item: any) =>
        item.type === "nut_if" || item.type === "nut_while"
          ? { ...item, inputs: { CONDITION: condition } }
          : item,
      );
  return {
    kind: "categoryToolbox",
    contents: [
      // Im Hof heißt die Kategorie „Drohne“ (die Welt heißt Hof-Schule, der Spielplatz Drohnenhof).
      ...(universe.gruppen
        ? Object.entries(universe.gruppen).flatMap(([id, g]) =>
            category(g.name, g.colour, [...commands, ...sensors].filter((spec) => spec.gruppe === id).map(worldToolboxBlock)))
        : [
            ...category(universe.title, universe.colour, commands.map(worldToolboxBlock)),
            ...category("Schauen", colors.sensor, sensors.map(worldToolboxBlock)),
          ]),
      ...shared.filter((entry: any) => entry.contents.length),
    ],
  };
}
