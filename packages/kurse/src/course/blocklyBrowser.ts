import Blockly, { setGermanBlocklyLocale } from "./blockly";
import { KeyboardNavigation } from "@blockly/keyboard-navigation";

// Das Tastatur-Plugin lädt das volle Paket „blockly“ und damit die englischen Texte (msg/en), nach unserer
// deutschen Einstellung. Deshalb danach noch einmal Deutsch setzen, sonst heißt das Kontextmenü „Duplicate“.
setGermanBlocklyLocale();

// Both the teacher preview and editor may be the first injected workspace.
// Register keyboard styles before either injection, once per Blockly instance.
const browserState = globalThis as typeof globalThis & {
  __nutrottoBlocklyKeyboardStyles?: WeakSet<object>;
};
const registered = (browserState.__nutrottoBlocklyKeyboardStyles ??=
  new WeakSet());
if (!registered.has(Blockly.Css)) {
  const existing = globalThis.document?.getElementById("blockly-common-style");
  if (!existing?.textContent?.includes(".blocklyKeyboardNavigation"))
    KeyboardNavigation.registerKeyboardNavigationStyles();
  registered.add(Blockly.Css);
}

export { KeyboardNavigation };
export default Blockly;
