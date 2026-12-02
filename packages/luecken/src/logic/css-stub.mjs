// Für die Tests: Stylesheets und Bilder, die Oberflächen-Dateien einbinden, als Ersatzmodule laden (Node kennt .css/.webp nicht).
import { registerHooks } from "node:module";

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) return { format: "module", source: "export default {};", shortCircuit: true };
    // Bilder (Vite liefert eine URL): im Test die Datei-URL als Text
    if (/\.(webp|png|jpe?g|gif|svg|avif)$/.test(url)) return { format: "module", source: `export default ${JSON.stringify(url)};`, shortCircuit: true };
    return nextLoad(url, context);
  },
});
