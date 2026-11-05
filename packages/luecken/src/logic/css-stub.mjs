// Für die Tests: Stylesheets, die Oberflächen-Dateien einbinden, als leere Module laden (Node kennt .css nicht).
import { registerHooks } from "node:module";

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) return { format: "module", source: "export default {};", shortCircuit: true };
    return nextLoad(url, context);
  },
});
