// Lädt CSS-Importe in Node als leeres Modul, damit Oberflächen-Bausteine ohne Vite gerendert werden können
export async function resolve(spec, ctx, next) {
  if (spec.endsWith(".css")) return { url: "data:text/javascript,export default {}", shortCircuit: true };
  return next(spec, ctx);
}
