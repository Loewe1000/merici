// Alle Sätze, die von der Lage abhängen. Reine Funktionen, HTML mit Formeln in der Matheschrift.
import { MINUS, bruch, formel, op, zahl } from "../../spielwerk/satz.js";
import { istHund } from "./regeln.js";

export const NAMEN = { bello: "Bello", mimi: "Mimi", otto: "Otto", rosi: "Rosi" };
export const TUT = { b: "bellt", s: "still" };
const n = (x) => formel(zahl(Math.round(x * 10) / 10));
export const taler = (x) => `${n(x)} Taler`;
const einzahl = (x, eins, viele) => (x === 1 ? `1 ${eins}` : `${n(x)} ${viele}`);
const kaese = (x) => `${n(x)} Käse`,
  koffer = (x) => einzahl(x, "Koffer", "Koffer");

/** „Bello bellt, Mimi still“ */
export function astName(anlage, platz) {
  const t = [`${NAMEN[anlage[""]]} ${TUT[platz[0]]}`];
  if (platz.length === 2) t.push(`${NAMEN[anlage[platz[0]]]} ${TUT[platz[1]]}`);
  return `„${t.join(", ")}“`;
}
/** 80/170 ≈ 47 % */
export function anteil(k, ganz) {
  const p = (k / ganz) * 100,
    g = Math.round(p);
  return `<span class="lang">${bruch(zahl(k), zahl(ganz))}${op(Math.abs(p - g) < 1e-9 ? "=" : "≈")}</span>${g}\u202f%`;
}
const vor = (x) => (x > 0 ? "+" : x < 0 ? MINUS : "") + zahl(Math.abs(x));
export const mitVorzeichen = vor;

/** Schild am Ende eines Astes nach dem Lauf: { oben, unten, gut } */
export function abrechnung(ast, offen) {
  // Ohne Koffer gibt es keinen Anteil, auch bei bekannter Käsezahl nicht
  const oben = !ast.n ? '<span class="fein">keine Koffer</span>' : offen ? `<span class="fein">${formel(`${bruch("?", zahl(ast.n))}`)} Käse</span>`
    : `<span class="fein">${formel(anteil(ast.k, ast.n))} Käse</span>`;
  let rechnung = `${zahl(ast.lohn)}${op(MINUS)}${zahl(ast.kosten)}${op("=")}`;
  if (ast.art === "zu") rechnung = "";
  return { oben, unten: `<span class="mathe eng"><span class="lang">${rechnung}</span><b>${rechnung ? zahl(ast.ertrag)
    : vor(ast.ertrag)}</b></span> Taler`,
    gut: ast.ertrag > 0 ? "plus" : ast.ertrag < 0 ? "minus" : "null" };
}

/** Woran es lag, mit Zahlen und ohne die Lösung zu verraten. offen: Die Käsezahl ist geheim, dann nur, was man wissen kann */
export function woran(tag, anlage, g) {
  const a = g.ast;
  if (g.art === "umsonst" && !a.k)
    return `Im Ast ${astName(anlage, a.platz)} war gar kein Käse. ${n(a.n)} Koffer aufzumachen kostet ${taler(a.kosten)}.`;
  if (g.art === "umsonst")
    return `Im Ast ${astName(anlage,
      a.platz)} steckten ${kaese(a.k)} in ${n(a.n)} Koffern. Das Aufmachen kostet ${taler(a.kosten)}, der Käse bringt nur ${n(a.lohn)}.`;
  if (g.art === "liegengelassen")
    return tag.geheim ? `Der Ast ${astName(anlage, a.platz)} blieb zu. Dort ging viel Käse hinaus.`
      : `Im Ast ${astName(anlage, a.platz)} gingen ${kaese(a.k)} in ${n(a.n)} Koffern hinaus. Der Käse wäre ${taler(a.k * tag.lohn)} wert.`;
  if (g.art === "nase")
    return `${NAMEN[g.hund.hund]} hat ${koffer(g.hund.k + g.hund.a)} beschnuppert, aber beide Äste dahinter werden gleich behandelt. ` +
      `Das kostet ${taler(g.hund.kosten)}.`;
  // Alle Äste sind richtig entschieden, also liegt es an den Hunden. Den Ast dann nicht als Fehler nennen
  const hund = Object.values(anlage).filter(istHund).length,
    rat = !tag.zwei ? "Ein anderer Hund bringt mehr." : hund === 1 ? "Ein anderer oder ein zweiter Hund bringt mehr."
      : "Eine andere Aufstellung der Hunde bringt mehr.",
    rest = g.art === "leer" ? `Im Ast ${astName(anlage, a.platz)} liegen aber ${n(a.a)} Koffer ohne Käse zwischen ${n(a.k)} mit Käse.`
      : tag.geheim ? `Im Ast ${astName(anlage, a.platz)} ging aber noch Käse hinaus.`
        : `Im Ast ${astName(anlage, a.platz)} stecken aber ${kaese(a.k)} in ${n(a.n)} Koffern, zu wenig zum Aufmachen.`;
  return `Aufmachen und Durchlassen sind richtig gewählt. ${rest} ${rat}`;
}
