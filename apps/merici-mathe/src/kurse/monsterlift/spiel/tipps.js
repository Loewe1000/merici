// Tipps in Stufen: Stufe 1 steht in level.js, Stufe 2 und 3 sehen auf Tafel, Notizen und Gold. Ohne DOM: { text, ziel: { zeilen: [nr] } |
// { gold: Tiefe } | null }
import { formel, mit, MINUS, op, v, zahl } from "../../spielwerk/satz.js";
import { eindeutig, fehlen, ggT, LEICHT, paare, planeWeiter, schonGefahren, SCHWER, wege } from "./regeln.js";
import { minus, ROEMISCH, schreibe, term, umstellbar, vielfach } from "./tafel.js";

const stueck = (n, art) => `${n} ${n === 1 ? (art === "rot" ? "rotes" : "blaues") : art === "rot" ? "rote" : "blaue"}`;
const mitLadung = (r, b) => `mit ${r} roten und ${b} blauen`;
export const ladungText = (r, b) => `${stueck(r, "rot")} und ${stueck(b, "blau")}`;

/** zwei unabhängige Zeilen, die sich an der Tafel am leichtesten verrechnen lassen, und wie */
function weg(zeilen, werkzeug) {
  let best = null;
  const nimm = (w) => (!best || w.muehe < best.muehe) && (best = w),
    darfUm = werkzeug.includes("um"), darfMal = werkzeug.includes("mal");
  for (const p of zeilen) for (const q of zeilen) {
    if (p === q || p.a * q.b === q.a * p.b) continue;
    if (p.form) nimm({ art: "ein", p, q, muehe: 0.5 });
    if (p.form || q.form) continue;
    if (p.a === q.a || p.b === q.b) nimm({ art: "minus", p, q, muehe: 0, wie: p.a === q.a ? "x" : "y" });
    if (darfUm) for (const n of ["y", "x"]) if (umstellbar(p, n)) nimm({ art: "um", p, q, n, muehe: 1 + (Math.max(p.a, p.b) > 3) });
    if (darfMal) for (const [n, a, b] of [["x", p.a, q.a], ["y", p.b, q.b]]) {
      if (a <= 0 || b <= 0) continue;
      const g = ggT(a, b), k = b / g, l = a / g; // so oft p, so oft q
      if (Math.max(k, l) <= 3) nimm({ art: "mal", p, q, k, l, n, muehe: k === 1 || l === 1 ? 2.5 : 3 });
    }
    if (darfUm) {
      const d = minus(p, q), n = ["x", "y"].find((v) => umstellbar(d, v));
      if (n) nimm({ art: "kette", p, q, n, muehe: 4 });
    }
  }
  return best;
}
/** linke Seite ausgerechnet, rechte Seite als offene Rechnung */
const differenz = (p, q) => {
  const d = minus(p, q);
  return formel(`${term(d.a, d.b)}${op("=")}${d.her.c.map(zahl).join(op(MINUS))}`);
};
/** Paare (x|y) im erlaubten Bereich, die zu dieser einen Zeile passen */
function passend(z) {
  const l = [];
  for (let x = LEICHT; x <= SCHWER; x++) {
    const y = (z.c - z.a * x) / z.b;
    if (Number.isInteger(y) && y >= LEICHT && y <= SCHWER) l.push([x, y]);
  }
  return l;
}
/** Zeile mit eingesetzten Gewichten: 2 · 8 + 6 = 22 */
export const probe = (z, { x, y }) => formel(`${teil(z.a, x)}${op("+")}${teil(z.b, y)}${op("=")}${z.a * x + z.b * y}`);
const teil = (k, g) => (k === 1 ? `${g}` : `${k}${op("·")}${g}`);
export const XY = formel(`(${v("x")}|${v("y")})`);
export const paarText = (K) => formel(K.map(([x, y]) => `(${x}|${y})`).join(" "));
export function tipp(p, zeilen, notiz, stufe, werkzeug = []) {
  const { lage } = p,
    gemessen = zeilen.filter((z) => z.her.art === "fahrt" || z.her.art === "alt"),
    n = (z) => ROEMISCH[z.nr];
  if (!eindeutig(p)) {
    if (!gemessen.length)
      return stufe === 2
        ? { text: "Noch steht keine Gleichung da. Eine kleine Ladung gibt eine einfache erste Zeile." }
        : { text: lage.kennt ? `Fahr ${mitLadung(2, 1)}. Dann ist y das Einzige, was in der Zeile noch fehlt.`
          : `Fahr zum Beispiel ${mitLadung(2, 1)} und danach mit einer anderen Zahl von blauen.` };
    const z = gemessen[0], knapp = p.fahrten === fehlen(p);
    if (stufe === 2) {
      if (gemessen.length > 1) return {
        text: `Zeile ${n(gemessen[1])} ist ein Vielfaches von Zeile ${n(z)}. Sie verrät nichts Neues, dir fehlt noch eine andere Fahrt.`,
        ziel: { zeilen: [z.nr, gemessen[1].nr] } };
      if (!knapp) return {
        text: `Zu Zeile ${n(z)} passen noch mehrere Paare für x und y. Dir fehlt eine zweite Fahrt, die kein Vielfaches davon ist.`,
        ziel: { zeilen: [z.nr] } };
      const K = paare(p);
      return { text: K.length > 1 ? `Zu Zeile ${n(z)} passen nur diese Paare ${XY}:<br>${paarText(K)}`
        : `Zu Zeile ${n(z)} passt nur ein einziges Paar für x und y. Du findest es durch Einsetzen.`, ziel: { zeilen: [z.nr] } };
    }
    if (knapp) {
      const w = planeWeiter(p);
      if (w.r) {
        const tief = [...new Set(paare(p).map(([x, y]) => w.r * x + w.b * y))].filter((d) => p.offen.includes(d));
        if (tief.length) return {
          text: `Mit ${w.r} roten und ${w.b} blauen könntest du ${tief.map((d) => mit(d,
          "m")).join(" oder ")} treffen. Und du erfährst in jedem Fall mehr.` };
      }
    }
    const [r, b] = [[z.a, z.b + 1], [z.a + 1, z.b], [z.a, z.b - 1], [z.a - 1, z.b]].find(([r, b]) => r > 0 && b > 0 && r + b <= lage.korb
      && r * z.b !== b * z.a && schonGefahren(p, r, b) < 0);
    return { text: `Fahr ${mitLadung(r, b)}. Dann steht in beiden Zeilen gleich oft ${r === z.a ? "x"
      : "y"}, und der Unterschied verrät das andere Gewicht.`, ziel: { zeilen: [z.nr] } };
  }
  const gut = { x: notiz.x === lage.x, y: notiz.y === lage.y };
  if (!gut.x || !gut.y) return gewichtTipp(p, zeilen, gemessen, notiz, gut, stufe, werkzeug);
  const g = p.offen.find((d) => wege(lage, d).length);
  if (stufe === 2) return {
    text: `Deine Notizen stimmen. Für ${mit(g, "m")}: Zieh 1, 2, 3 … rote ab, bis ein Vielfaches von ${lage.y} übrig bleibt.`,
    ziel: { gold: g } };
  const [r] = wege(lage, g)[0];
  return { text: `Für ${mit(g, "m")} brauchst du ${stueck(r, "rot")}. Wie viele blaue tragen den Rest von ${mit(g - r * lage.x, "kg")}?`,
    ziel: { gold: g } };
}
/** Beide Gewichte stehen fest, sind aber noch nicht richtig notiert: Was auf der Tafel hilft jetzt weiter? */
function gewichtTipp({ lage }, zeilen, gemessen, notiz, gut, stufe, werkzeug) {
  const n = (z) => ROEMISCH[z.nr],
    zeigt = (text, ...z) => ({ text, ziel: { zeilen: z.map((q) => q.nr) } }),
    offen = zeilen.find((z) => z.frage);
  if (offen) {
    return zeigt(stufe === 2 ? `In Zeile ${n(offen)} fehlt noch die rechte Seite. Tippe die Zeile an.`
      : `Auch rechts wird abgezogen. Zeile ${n(offen)} heißt:<br>${formel(term(offen.a, offen.b) + op("=")
        + offen.her.c.map(zahl).join(op(MINUS)))}`, offen);
  }
  if (stufe === 2 && notiz.x && notiz.y) {
    const z = gemessen.find((f) => f.a * notiz.x + f.b * notiz.y !== f.c);
    if (z) return zeigt(`Probe mit deinen Notizen in Zeile ${n(z)}:<br>${probe(z, notiz)}<br>Gemessen waren es ${mit(z.c, "m")}.`, z);
  }
  if (lage.kennt) {
    const z = gemessen[0];
    return zeigt(stufe === 2 ? `Setze in Zeile ${n(z)} für x die Zahl ${lage.x} ein.`
      : `Die roten wiegen in Zeile ${n(z)} zusammen ${mit(z.a * lage.x, "kg")}. Was bleibt bis ${zahl(z.c)}?`, z);
  }
  // Eine Zeile mit nur einer Variable ist schon da
  const eine = zeilen.map((z) => ({ z, v: z.eine ?? (z.a === 0 ? "y" : z.b === 0 ? "x" : null) })).find(({ v }) => v && !gut[v]);
  if (eine) {
    const { z, v } = eine;
    if (stufe === 2) return zeigt(`In Zeile ${n(z)} steht nur noch ${v}. Rechne ${v} aus und notiere es unten.`, z);
    if (z.eine) {
      const s = Math.sign(z.l[1] - z.r[1]), k = s * (z.l[1] - z.r[1]), c = s * (z.r[0] - z.l[0]);
      return zeigt(`Fasse Zeile ${n(z)} zusammen. Dann steht da:<br>${formel(`${v === "x" ? term(k, 0) : term(0, k)}${op("=")}${zahl(c)}`)}`, z);
    }
    const k = z.a || z.b;
    return zeigt(k === 1 ? `Zeile ${n(z)} nennt das Gewicht schon. Notiere es unten bei ${v}.`
      : `Teile in Zeile ${n(z)} beide Seiten durch ${zahl(k)}. Dann kennst du ${v}.`, z);
  }
  // Ein Gewicht ist richtig notiert: einsetzen
  if (gut.x || gut.y) {
    const [da, fehlt] = gut.x ? ["x", "y"] : ["y", "x"],
      z = gemessen.reduce((a, f) => ((fehlt === "x" ? f.a < a.a : f.b < a.b) ? f : a));
    if (stufe === 2) return zeigt(`Setze dein ${da} in Zeile ${n(z)} ein. Dann ist nur noch ${fehlt} offen.`, z);
    const [xs, ys] = [["x", z.a], ["y", z.b]].map(([v, k]) => (v === da ? teil(k, lage[v]) : v === "x" ? term(k, 0) : term(0, k)));
    return zeigt(`${da} eingesetzt in Zeile ${n(z)}:<br>${formel(xs + op("+") + ys + op("=") + zahl(z.c))}`, z);
  }
  const w = weg(zeilen.filter((z) => !z.eine && z.a && z.b), werkzeug);
  if (!w) {
    const [z, y] = gemessen;
    return zeigt(stufe === 2 ? `Such Paare für x und y, die zu Zeile ${n(z)} passen. Eines davon passt auch zu den anderen Zeilen.`
      : `Zu Zeile ${n(z)} passen diese Paare ${XY}:<br>${paarText(passend(z))}<br>Prüfe sie in Zeile ${n(y)}.`, z, y);
  }
  const { p, q, k, l } = w;
  if (w.art === "minus") return zeigt(stufe === 2 ? `In Zeile ${n(p)} und ${n(q)} steht gleich oft ${w.wie}. Zieh eine auf die andere.`
    : `Der Unterschied von Zeile ${n(p)} und Zeile ${n(q)} ist:<br>${differenz(p, q)}`, p, q);
  if (w.art === "ein") return zeigt(stufe === 2 ? `Zeile ${n(p)} ist schon umgestellt. Nun kannst du sie in Zeile ${n(q)} einsetzen.`
    : `Zieh Zeile ${n(p)} auf Zeile ${n(q)}. Danach steht dort nur noch ${p.form === "x" ? "y" : "x"}.`, p, q);
  if (w.art === "um") return zeigt(stufe === 2 ? `Zeile ${n(p)} lässt sich leicht nach ${w.n} umstellen. Setze sie dann in Zeile ${n(q)} ein.`
    : `Zeile ${n(p)} nach ${w.n} umgestellt:<br>${schreibe({ ...p, form: w.n })}<br>Zieh sie auf Zeile ${n(q)}.`, p, q);
  if (w.art === "kette") return zeigt(stufe === 2 ? `Zieh Zeile ${n(p)} auf Zeile ${n(q)}. Die neue Zeile lässt sich leicht umstellen und einsetzen.`
    : `Der Unterschied ist:<br>${differenz(p, q)}<br>Stell diese Zeile nach ${w.n} um.`, p, q);
  if (k === 1 || l === 1) {
    const [z, m, a] = k === 1 ? [q, l, p] : [p, k, q];
    return zeigt(stufe === 2 ? `Nimm Zeile ${n(z)} mal ${m}. Dann steht dort genauso oft ${w.n} wie in Zeile ${n(a)}.`
      : `Zeile ${n(z)} mal ${m}:<br>${schreibe(vielfach(z, m))}<br>Zieh sie auf Zeile ${n(a)}.`, p, q);
  }
  return zeigt(stufe === 2 ? `Nimm Zeile ${n(p)} mal ${k} und Zeile ${n(q)} mal ${l}. Dann steht in beiden gleich oft ${w.n}.`
    : `Zeile ${n(p)} mal ${k} und Zeile ${n(q)} mal ${l}, dann beide voneinander abgezogen:<br>${differenz(vielfach(p, k), vielfach(q, l))}`, p, q);
}
