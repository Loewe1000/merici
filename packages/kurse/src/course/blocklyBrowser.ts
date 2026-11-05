import Blockly from "./blockly";
import { KeyboardNavigation } from "@blockly/keyboard-navigation";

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
