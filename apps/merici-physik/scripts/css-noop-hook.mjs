// Node-Loader-Hook für den SVG-Export in dump-tasks: CSS-Importe der Oberfläche als leeres Modul laden.
export async function load(url, context, nextLoad) {
  if (url.endsWith(".css")) return { format: "module", source: "export default {};", shortCircuit: true };
  return nextLoad(url, context);
}
