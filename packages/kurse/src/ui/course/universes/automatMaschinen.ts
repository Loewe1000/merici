import { ampel, aufzug, codeschloss, drehkreuz, getraenke, parkhaus, treppenlicht, waschmaschine } from "./automatMaschinenAlltag";
import { foerderband, funkgeraet, lichterkette, presse, rechenwerk, schreibmaschine, tastenwerk, tuer } from "./automatMaschinenTechnik";
import type { Maschine, Werkzeug } from "./automatModell";

/**
 * Welche Maschine zu welcher Aufgabe gehört. Grundlage ist der Name der Maschine aus der Aufgabe (`setup.machine.name`, auch frei
 * gewählte Namen eigener Level). Passt nichts, steht dort das Rechenwerk mit Zahnrädern.
 */
type Bauplan = (w: Werkzeug, mitAusgabe: boolean) => Maschine;
const PLAENE: [RegExp, Bauplan][] = [
  [/dreh|tourniquet|turnstile/, drehkreuz],
  [/treppen|licht$|flurlicht/, treppenlicht],
  [/lichterkette/, lichterkette],
  [/codeschloss|tresor|safe|lock/, codeschloss],
  [/aufzug|lift|fahrstuhl/, aufzug],
  [/wasch/, waschmaschine],
  [/ampel|traffic/, ampel],
  [/parkhaus|schranke$/, (w) => (w.alphabet.includes("e") ? parkhaus(w) : foerderband(w))],
  [/getr|drink|vending/, getraenke],
  [/klammer|formel|taschenrechner/, (w) => tastenwerk(w, false)],
  [/passwort|bezeichner|terminal|compiler/, (w) => tastenwerk(w, true)],
  [/press/, presse],
  [/regel/, schreibmaschine],
  [/tuer|tür|zugang/, tuer],
  [/funk|tabelle/, funkgeraet],
  [/zaehler|zähler|pruefstation|strichcode|weiche|lichtschranke|endschalter|station|quittung|etikett|band/, foerderband],
];

export function baueMaschine(name: unknown, werkzeug: Werkzeug, mitAusgabe: boolean): Maschine {
  const n = typeof name === "string" ? name.toLowerCase() : "";
  const plan = PLAENE.find(([muster]) => muster.test(n))?.[1] ?? rechenwerk;
  return plan(werkzeug, mitAusgabe);
}
