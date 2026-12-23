import Blockly from "../../course/blockly";
import type * as BlocklyTypes from "blockly/core";

/**
 * Variablenfeld der Lernsprache: Namen werden gewählt, nie getippt.
 * Das Aufklappmenü bietet „Neue Variable …“, „Umbenennen …“ und „Löschen“; Löschen einer benutzten
 * Variable fragt vorher nach. Dialoge laufen über Blockly.dialog (im Editor an unsere Dialoge gebunden).
 */

export const NEW_VARIABLE_KEY = "nut-new-variable";
const NEW_ID = "NUT_NEW_VARIABLE";
const RENAME_ID = "RENAME_VARIABLE_ID";
const DELETE_ID = "DELETE_VARIABLE_ID";

type Workspace = BlocklyTypes.Workspace;
type Variable = BlocklyTypes.IVariableModel<BlocklyTypes.IVariableState>;

/** „Neue Variable“-Dialog und danach `after(name)`; ohne Eingabe (Abbrechen) kommt `null`. */
export function createVariable(
  workspace: Workspace,
  after?: (name?: string | null) => void,
) {
  Blockly.Variables.createVariableButtonHandler(workspace, after);
}

/** Löscht die Variable samt ihrer Blöcke; benutzte Variablen erst nach Bestätigung. */
export function deleteVariable(workspace: Workspace, variable: Variable) {
  const uses = Blockly.Variables.getVariableUsesById(
    workspace,
    variable.getId(),
  );
  const remove = () => workspace.getVariableMap().deleteVariable(variable);
  if (!uses.length) return remove();
  const count =
    uses.length === 1 ? "1 Block" : `${uses.length} Blöcken`;
  Blockly.dialog.confirm(
    `Die Variable „${variable.getName()}“ wird in ${count} benutzt. Wenn du sie löschst, verschwinden diese Blöcke. Möchtest du sie löschen?`,
    (ok) => {
      if (ok) remove();
    },
  );
}

export class NutVariableField extends Blockly.FieldVariable {
  constructor(
    name?: string | null,
    validator?: BlocklyTypes.FieldVariableValidator,
    types?: string[],
    defaultType?: string,
    config?: BlocklyTypes.FieldVariableConfig,
  ) {
    super(name ?? null, validator, types, defaultType, config);
    (this as unknown as { menuGenerator_: unknown }).menuGenerator_ =
      function (this: NutVariableField) {
        const options = Blockly.FieldVariable.dropdownCreate.call(
          this,
        ) as [string, string][];
        const name = this.getText();
        const labelled = options.map(([text, id]): [string, string] =>
          id === RENAME_ID
            ? [`„${name}“ umbenennen …`, id]
            : id === DELETE_ID
              ? [`„${name}“ löschen`, id]
              : [text, id],
        );
        const first = labelled.findIndex(([, id]) => id === RENAME_ID);
        labelled.splice(first < 0 ? labelled.length : first, 0, [
          "Neue Variable …",
          NEW_ID,
        ]);
        return labelled;
      };
  }
  protected override onItemSelected_(
    menu: BlocklyTypes.Menu,
    menuItem: BlocklyTypes.MenuItem,
  ) {
    const id = menuItem.getValue();
    const block = this.getSourceBlock();
    if (block && !block.isDeadOrDying()) {
      if (id === NEW_ID) {
        createVariable(block.workspace, (name) => {
          const made = name
            ? block.workspace.getVariableMap().getVariable(name)
            : null;
          if (made && !block.isDeadOrDying()) this.setValue(made.getId());
        });
        return;
      }
      const variable = this.getVariable();
      if (id === DELETE_ID && variable) {
        deleteVariable(block.workspace, variable);
        return;
      }
    }
    super.onItemSelected_(menu, menuItem);
  }
}
Blockly.fieldRegistry.register("field_nut_variable", NutVariableField);

type Item = Record<string, any>;
const VARIABLE_BLOCKS = new Set([
  "nut_set",
  "nut_change",
  "nut_for",
  "nut_var",
  "nut_append",
  "nut_setItem",
  "nut_define",
]);
/** Braucht diese Kategorie die dynamische Variablenliste? */
export const usesVariables = (contents: readonly Item[]) =>
  contents.some(
    (item) =>
      item.callbackkey === NEW_VARIABLE_KEY || VARIABLE_BLOCKS.has(item.type),
  );

export const newVariableButton = () => ({
  kind: "button",
  text: "Neue Variable …",
  callbackkey: NEW_VARIABLE_KEY,
});

/**
 * Vorrat einer Kategorie mit den angelegten Variablen: Lesen für jede Variable, Schreiben und Zählen für die
 * zuletzt angelegte. Gibt es noch keine, erscheint der Knopf „Neue Variable …“ statt der Blöcke.
 */
export function variableFlyout(
  workspace: BlocklyTypes.WorkspaceSvg,
  contents: readonly Item[],
): Item[] {
  const types = contents.map((item) => item.type);
  // Zählschleife ohne eigene Variablen: „i“ ist schon da.
  if (types.includes("nut_for") && types.includes("nut_var") && !workspace.getVariableMap().getAllVariables().length)
    workspace.getVariableMap().createVariable("i");
  const all = workspace.getVariableMap().getAllVariables();
  const sorted = [...all].sort(Blockly.Variables.compareByName);
  const newest = all[all.length - 1];
  const prefer = (name: string) =>
    all.find((variable) => variable.getName() === name) ?? newest;
  const ref = (variable: Variable) => ({ id: variable.getId() });
  const out: Item[] = [];
  let withheld = false;
  for (const item of contents) {
    if (item.callbackkey === NEW_VARIABLE_KEY) out.push(item);
    else if (item.type === "nut_var")
      for (const variable of sorted)
        out.push({ ...item, fields: { NAME: ref(variable) } });
    else if (item.type === "nut_define")
      out.push(
        newest
          ? {
              ...item,
              extraState: { count: 1 },
              fields: { PARAM0: ref(prefer("n")) },
            }
          : { ...item, extraState: { count: 0 } },
      );
    else if (VARIABLE_BLOCKS.has(item.type)) {
      if (!newest) withheld = true;
      else
        out.push({
          ...item,
          fields: {
            NAME: ref(item.type === "nut_for" ? prefer("i") : newest),
          },
        });
    } else out.push(item);
  }
  const hasButton = out.some((item) => item.callbackkey === NEW_VARIABLE_KEY);
  if (!all.length && (withheld || hasButton))
    out.unshift(
      {
        kind: "label",
        text: hasButton
          ? "Noch keine Variable. Lege zuerst eine an."
          : "Dafür brauchst du eine Variable.",
      },
      ...(hasButton ? [] : [newVariableButton()]),
    );
  return out;
}
