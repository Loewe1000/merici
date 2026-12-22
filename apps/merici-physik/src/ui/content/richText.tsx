// Textausgabe: gemeinsam in packages/luecken. Physik setzt Einheiten mit Schrägstrich („5 m/s“) als Bruch.
import { registerFachAnsicht } from "@schule/luecken/src/ui/content/fachAnsicht";
export * from "@schule/luecken/src/ui/content/richText";

/** bekannte Einheitenzeichen für Klartext wie „5 m/s“ oder „km/h“ (nur diese werden zum Bruch, nicht „und/oder“) */
const EINHEIT_TXT = "(?:km|dm|cm|mm|µm|m|kg|mg|g|t|ms|min|s|h|kN|mN|N|kJ|MJ|J|kWh|Wh|MW|kW|mW|W|kV|mV|V|mA|kA|A|kΩ|Ω|hPa|Pa|bar|ml|l|L|°C|K|Hz|mol|C)";
const EINHEIT_SLASH_RE = new RegExp(`(\\d\\s?)?(?<![\\p{L}/])(${EINHEIT_TXT}(?:[²³])?)/(${EINHEIT_TXT}(?:[²³])?)(?![\\p{L}/])`, "gu");
const texEinheit = (u: string) => u.replace("²", "^2").replace("³", "^3").replace("µ", "\\mu ");
/** Klartext-Einheit mit Schrägstrich als Bruch (außerhalb von $…$); Physik: Einheiten nie mit Querstrich */
function einheitenAlsBruch(raw: string): string {
  if (!raw.includes("/")) return raw;
  return raw.split(/(\$[^$\n]+\$)/).map((teil) => (teil.startsWith("$") ? teil
    : teil.replace(EINHEIT_SLASH_RE, (m0, zahl: string | undefined, a: string, b: string) => {
      // zwei Einzelbuchstaben (s/t, v/a) sind meist eine Rechnung: nur hinter einer Zahl oder als „m/s“ eine Einheit
      const einzeln = a.replace(/[²³]/, "").length === 1 && b.replace(/[²³]/, "").length === 1;
      if (einzeln && !zahl && !(a === "m" && /^s[²³]?$/.test(b))) return m0;
      return `${zahl ?? ""}$\\mathsf{\\tfrac{${texEinheit(a)}}{${texEinheit(b)}}}$`;
    }))).join("");
}

registerFachAnsicht({ text: einheitenAlsBruch });
