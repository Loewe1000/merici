/** Liste im Lösungsweg: mit Abstand hinter dem Strichpunkt, in Klammern, damit das Minus ein Vorzeichen bleibt */
export const reiheTex = (teile: readonly string[]): string => teile.map((t) => `{${t}}`).join(";\\ \\ ");
