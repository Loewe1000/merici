import * as BlocklyModule from "blockly/core";
import * as De from "blockly/msg/de";

// Blockly publishes ESM to browsers and CommonJS to Node. Keep both on one API.
const commonJs = Reflect.get(BlocklyModule, "default") as
  typeof BlocklyModule | undefined;
const Blockly: typeof BlocklyModule = commonJs ?? BlocklyModule;

// Navigation plugins read some labels during module initialization.
export function setGermanBlocklyLocale() {
  Blockly.setLocale({
    ...Object.fromEntries(
      Object.entries(De).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ),
    SHORTCUTS_GENERAL: "Allgemein",
    SHORTCUTS_EDITING: "Bearbeiten",
    SHORTCUTS_CODE_NAVIGATION: "Im Programm bewegen",
    SHORTCUTS_HELP_HEADER: "Tastenkürzel",
    MOVE_BLOCK: "Block verschieben",
    EDIT_BLOCK_CONTENTS: "Block bearbeiten",
    COPY_SHORTCUT: "Kopieren",
    CUT_SHORTCUT: "Ausschneiden",
    PASTE_SHORTCUT: "Einfügen",
    Copy: "Kopieren",
    Cut: "Ausschneiden",
    Paste: "Einfügen",
    DUPLICATE_BLOCK: "Duplizieren",
    DELETE_BLOCK: "Löschen",
    CLEAN_UP: "Aufräumen",
    NEW_VARIABLE: "Neue Variable …",
    NEW_VARIABLE_TITLE: "Neue Variable anlegen",
    RENAME_VARIABLE: "Umbenennen …",
    RENAME_VARIABLE_TITLE: "Variable „%1“ umbenennen",
    DELETE_VARIABLE: "„%1“ löschen",
  });
}
setGermanBlocklyLocale();
export default Blockly;
