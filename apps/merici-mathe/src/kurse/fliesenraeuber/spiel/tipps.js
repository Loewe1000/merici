// Tipps in Stufen für „Fliesenräuber“. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Vorrat.
// Ohne DOM: tipp(…) gibt { art, text (HTML), ring: "t0" | "t1" | "t2" | "ab" | "a" | "b" | "c" | "holen", feld, wert (verratene Zahl) }
import * as R from "./regeln.js";
import { op } from "../../spielwerk/satz.js";
import { mathe, seite } from "./worte.js";

const SORTE = ["Quadrate", "Streifen", "Einer"],
  danach = (v, z) => R.minus(v, R.kosten(z)),
  /** Wen oder was? „den letzten Einer“, „beide Einer“, „alle 5 Einer“ */
  nennen = (n, s) =>
    n === 1 ? ["das letzte Quadrat", "den letzten Streifen", "den letzten Einer"][s] : (n === 2 ? "beide " : `alle ${n} `) + SORTE[s],
  klein = (z) => z.b + z.c + 3 * z.a;
/** Schlusszug, der am meisten zu rechnen gibt: Einer oder Streifen ganz leer, sonst Quadrate, sonst zu wenig Rest */
function schluss(v, spiel) {
  const rang = (z) => [2, 1, 0].findIndex((s) => v[s] && !danach(v, z)[s]),
    alle = R.schlusszuege(v, spiel).map((z) => ({ z, r: rang(z) }));
  if (!alle.length) return null;
  const { z, r } = alle.reduce((x, y) => ((y.r < 0 ? 9 : y.r) - (x.r < 0 ? 9 : x.r) || klein(y.z) - klein(x.z)) < 0 ? y : x);
  return { z, s: r < 0 ? null : 2 - r };
}
/** Warum gerade niemand alle Einer auf einmal nehmen kann */
function grund(v, spiel) {
  const e = v[2],
    { bis } = spiel;
  if (e > bis * bis) return `, denn mehr als ${bis} · ${bis} geht nicht`;
  for (let b = 1; b <= bis; b++) if (e % b === 0 && e / b <= bis) return ", dafür reichen die Streifen nicht";
  return `, denn ${e} ist kein Produkt aus zwei Zahlen bis ${bis}`;
}
/**
 * Die vordere Zahl für einen guten Zug. Am liebsten eine, bei der jede zweite Zahl gewinnt, nach der die Frage im Tipp sucht (sicher),
 * sonst die mit dem größten Anteil
 */
function ersteZahl(gut, sicher) {
  const mit = (l, b) => l.filter((z) => z.b === b).length,
    rang = (b) => [mit(gut, b) / mit(sicher, b), mit(gut, b)];
  return [...new Set(gut.map((z) => z.b))].reduce((x, y) => {
    const [p, q] = [rang(x), rang(y)];
    return q[0] > p[0] || (q[0] === p[0] && q[1] > p[1]) ? y : x;
  });
}
const wo = (spiel) => (!spiel.formen[0] ? "vor der Klammer" : "in der ersten Klammer");

/** p: laufender Saal (regeln.js). buch: Licht aus, { v, z } Vorrat vor ihrem Zug und ihr Rechteck */
export function tipp(p, stufe, buch = null) {
  const { v, spiel } = p;
  if (spiel.allein) return allein(p, stufe);
  if (buch && stufe === 2) {
    // Eine Sorte wird vorgerechnet, die andere bleibt dem Kind
    const { a, b, c } = buch.z,
      n = R.kosten(buch.z)[1];
    return { art: "dunkel", ring: "ab",
      text: `Ihr Rechteck hat ${mathe((a > 1 ? a + op("·") + c : c) + op("+") + b + op("=") + n)} Streifen genommen. ` +
        "Zieh sie ab, dann rechne die Einer aus." };
  }
  const s = schluss(v, spiel),
    lang = spiel.formen.length > 1;
  if (s) {
    const { z } = s,
      n = v[s.s];
    if (stufe === 2) {
      const frage = s.s === 2 && n === 1 ? "Welches Rechteck braucht nur einen Einer?"
        : s.s === 2 ? "Welche zwei Zahlen ergeben malgenommen " + n + "?"
        : s.s === 1 ? (spiel.formen[0] ? "Welche Zahlen brauchen genau so viele?" : "Welche der beiden Zahlen bestimmt, wie viele Streifen du brauchst?")
          : "Such ein Rechteck, für das auch Streifen und Einer reichen.";
      if (s.s === null) return { art: "schluss", ring: "t1", text: "Du kannst jetzt gewinnen. Nimm so viele Streifen, dass der Rest für kein Rechteck mehr reicht." };
      return { art: "schluss", sorte: s.s, ring: "t" + s.s,
        text: `Du kannst jetzt ${nennen(n, s.s)} ${n > 1 ? "auf einmal " : ""}nehmen und gewinnst. ${frage}` };
    }
    const alle = buch ? `alle ${SORTE[s.s ?? 1]}` : s.s === null ? "" : nennen(n, s.s);
    if (lang && s.s !== 2)
      return { art: "schluss", ring: "a", feld: "a", wert: z.a,
        text: `Fang vorn mit ${mathe((z.a > 1 ? z.a : "") + '<i class="v">x</i>')} an. Welche Zahlen ${s.s === 1 && !buch ? `brauchen dann genau ${n} Streifen` : "passen dann"}?` };
    if (buch) return { art: "schluss", ring: "b", feld: "b", wert: z.b,
      text: `Du kannst jetzt gewinnen, mit der ${z.b} ${wo(spiel)}. Rechne den Vorrat aus, dann findest du die zweite Zahl.` };
    if (s.s === 1 && !spiel.formen[0])
      return { art: "schluss", ring: "b", feld: "b", wert: z.b, text: `Mit der ${z.b} vor der Klammer nimmst du ${alle}. Für welche zweite Zahl reichen die ${v[2]} Einer?` };
    return { art: "schluss", ring: "b", feld: "b", wert: z.b,
      text: `Nimm ${wo(spiel)} die ${z.b}. ` + (s.s === null || s.s === 0 ? "Für welche zweite Zahl reichen Streifen und Einer?" : `Mit welcher zweiten Zahl ${n === 1 ? `ist ${nennen(1, s.s).replace("den letzten", "der letzte")}` : `sind ${alle}`} weg?`) };
  }
  const gut = R.zuege(v, spiel).filter((z) => !R.gewinnbar(danach(v, z), spiel)),
    sicher = gut.length ? gut : R.sichere(v, spiel);
  if (stufe === 2) {
    if (!gut.length) return { art: "schlecht", text: "Spielt die Räuberin jetzt fehlerfrei, gewinnt sie. Sie übersieht aber manchmal etwas, also mach es ihr möglichst schwer." };
    return { art: "rest", ring: "t2", text: `Alle ${v[2]} Einer kann gerade niemand auf einmal nehmen${grund(v, spiel)}. Lass ihr wieder so einen Rest.` };
  }
  if (!sicher.length) return { art: "schlecht", text: "Nach jedem Rechteck kann sie eine Sorte leer räumen. Leg trotzdem eins, manchmal übersieht sie das." };
  const b = ersteZahl(sicher, R.sichere(v, spiel));
  return { art: gut.length ? "rest" : "schlecht", ring: "b", feld: "b", wert: b,
    text: `Nimm ${wo(spiel)} die ${b}. Bei welcher zweiten Zahl kann sie danach keine Sorte leer räumen?` };
}

/** Ohne Räuberin: genau zwei Rechtecke räumen alles weg */
function allein(p, stufe) {
  const erst = p.zuege.length === 0,
    vor = erst ? p.v : p.zuege[0].vor,
    [z1] = R.raeumeAus(vor, p.spiel, p.spiel.allein),
    rest = erst ? null : R.raeumeAus(p.v, p.spiel, p.spiel.allein - p.zuege.length),
    wert = Math.max(z1.b, z1.c),
    halb = `Eine Seite vom ersten Rechteck kann ${mathe(seite(1, wert))} sein. Probier für die andere Seite Zahlen aus und rechne den Rest aus.`;
  if (erst)
    return stufe === 2
      ? { art: "allein", ring: "t1", text: `Alle vier Zahlen zusammen müssen ${vor[1]} ergeben, denn es liegen ${vor[1]} Streifen. Die beiden Produkte ergeben zusammen ${vor[2]}.` }
      : { art: "allein", ring: "b", feld: "b", wert, text: halb };
  if (!rest) return { art: "zurueck", ring: "holen", text: stufe === 2 ? "Für diesen Rest gibt es kein Rechteck, das genau passt. Leg das erste zurück." : `Leg das Rechteck zurück. ${halb}`, wert: stufe === 3 ? wert : undefined };
  return stufe === 2
    ? { art: "allein", ring: "t2", text: `Der Rest passt genau in ein Rechteck. Such alle Zahlenpaare, die malgenommen ${p.v[2]} ergeben.` }
    : { art: "allein", ring: "b", feld: "b", wert: rest[0].b, text: `Nimm für eine Seite die ${rest[0].b}. Die andere Zahl muss dann zu Streifen und Einern passen.` };
}
