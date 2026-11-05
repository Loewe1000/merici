// Ersatz für MathLive im Spiellauf ohne Browser (test:frames) (nur Klasse mit den Einstellungen, die der Lader setzt)
export class MathfieldElement {
  constructor() { return Object.assign(document.createElement("span"), { getValue: () => "", executeCommand: () => {}, setValue: () => {}, hasFocus: () => false }) as never; }
  static fontsDirectory: unknown;
  static soundsDirectory: unknown;
  static keypressSound: unknown;
  static plonkSound: unknown;
  static decimalSeparator = ".";
}
export const convertLatexToMarkup = (latex: string) => latex;
export const convertLatexToAsciiMath = (latex: string) => latex;
export const convertAsciiMathToLatex = (text: string) => text;
