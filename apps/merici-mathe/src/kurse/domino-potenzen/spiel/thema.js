// Thema „Potenzen“ (Klasse 10). Terme: 2^−3, 2^3·2^2, (2^2)^3, 2^3+2^2, 8^(2/3), √[3]8, a^5:a^2, 1/√a, 0,125.
// Fertig sind Zahlen (ganz oder als Bruch, ab 10 000 als Zehnerpotenz) und Potenzen von a mit Vorfaktor: a^(2/3), 2a^3, a/2.
import { alsBruch, lies } from "../../maulwurf-domino/spiel/formel.js";
import { hochzahl, zeichenBild } from "../../maulwurf-domino/spiel/pixelbild.js";
import { satzHtml } from "../../maulwurf-domino/spiel/schrift.js";

// ---------- Rechnen: Jeder Term ist k · a^h ----------
function zahlText(x) {
  const zehner = Math.log10(x);
  if (x >= 1e4 && Math.abs(zehner - Math.round(zehner)) < 1e-9) return "10^" + Math.round(zehner);
  const b = alsBruch(Math.abs(x));
  if (!b) return String(+x.toPrecision(9)).replace(".", ",").replace("-", "−"); // nur bei falsch gerechneten Werten
  return (x < 0 ? "−" : "") + b[0] + (b[1] > 1 ? "/" + b[1] : "");
}
const hochText = (h) => (h < 0 ? "−" : "") + (alsBruch(h)?.[1] === 1 ? Math.abs(h) : `(${zahlText(Math.abs(h))})`);
function schreib({ k, h }) {
  if (Math.abs(h) < 1e-9 || !k) return zahlText(k);
  const p = Math.abs(h - 1) < 1e-9 ? "a" : "a^" + (h < 0 && alsBruch(h)[1] > 1 ? `(−${zahlText(-h)})` : hochText(h));
  if (k === 1) return p;
  if (k === -1) return "−" + p;
  const [z, n] = alsBruch(k) ?? [k, 1];
  return n === 1 ? zahlText(z) + p : z === 1 ? `${p}/${n}` : `(${zahlText(z)}${p})/${n}`;
}
const mal = (x, y) => ({ k: x.k * y.k, h: x.h + y.h }),
  hoch = (x, n) => ({ k: x.k ** n, h: x.h * n });
/** irrt(Knoten, weiter) → { k, h } mit einem typischen Fehler oder undefined, wenn an dieser Stelle richtig gerechnet wird */
function rechne(knoten, irrt) {
  const w = (t) => irrt?.(t, w) ?? richtig(t),
    richtig = (t) => {
      switch (t.art) {
        case "zahl":
          return { k: +t.text.replace(",", "."), h: 0 };
        case "variable":
          return { k: 1, h: 1 };
        case "klammer":
          return w(t.t);
        case "bruch":
          return mal(w(t.z), hoch(w(t.n), -1));
        case "hoch":
          return hoch(w(t.basis), w(t.zahl).k);
        case "wurzel":
          return hoch(w(t.t), 1 / (t.grad ? w(t.grad).k : 2));
        default:
          return t.teile.reduce((s, { zeichen: z, t: teil }) => {
            const x = w(teil);
            if (z === "vz−") return { k: -x.k, h: x.h };
            if (!s) return x;
            if (z === "·" || z === "") return mal(s, x);
            if (z === ":") return mal(s, hoch(x, -1));
            if (Math.abs(s.h - x.h) > 1e-9) throw new Error("nicht gleichartig");
            return { k: z === "+" ? s.k + x.k : s.k - x.k, h: s.h };
          }, null);
      }
    };
  return w(knoten);
}
const wert = (text) => schreib(rechne(lies(text)));

// ---------- Umformungen ----------
const B = "(\\d+|a)", // Basis
  N = "(\\d+)", // natürliche Hochzahl
  ganz = (h) => (h === "" || h === undefined ? 1 : +h),
  p = (b, h) => (h === 1 ? b : `${b}^${h < 0 ? "−" + -h : h}`),
  regel = (muster, tu) => [new RegExp(`^${muster.replace(/B/g, B).replace(/N/g, N).replace(/H/g, "(?:\\^(\\d+))?")}$`), tu];
/**
 * Muster → Zwischenschritte. H ist eine Hochzahl, die fehlen darf. Der zweite Teil steht nur in der langen Fassung.
 * → [immer, nur lang] oder [immer]; „nur lang“ sind Schritte, die davor stehen
 */
const REGELN = [
  regel("BH·BH", (b, m, c, n) => b === c && (m || n) && [[p(b, ganz(m) + ganz(n))], [`${b}^(${ganz(m)}+${ganz(n)})`]]),
  regel("BH:BH", (b, m, c, n) => b === c && (m || n) &&
    [[ganz(m) - ganz(n) >= 0 && ganz(m) - ganz(n) < 2 ? `${b}^${ganz(m) - ganz(n)}` : p(b, ganz(m) - ganz(n))], [`${b}^(${ganz(m)}−${ganz(n)})`]]),
  regel("\\(B\\^N\\)\\^N", (b, m, n) => [[p(b, m * n)], [`${b}^(${m}·${n})`]]),
  regel("(\\d+)H([+−])(\\d+)H", (b, m, z, c, n) => [[`${b ** ganz(m)}${z}${c ** ganz(n)}`]]),
  regel("(\\d+)·(\\d+)\\^N", (k, b, n) => [[`${k}·${b ** n}`]]),
  regel("B\\^0", (b) => [[], [`${b}:${b}`]]),
  regel("(\\d+)\\^N", (b, n) => [[], n > 3 ? [`${b ** (n >> 1)}·${b ** (n - (n >> 1))}`] : n > 1 ? [Array(+n).fill(b).join("·")] : []]),
  regel("−(\\d+)\\^N", (b, n) => [[], [`−(${Array(+n).fill(b).join("·")})`]]),
  regel("(\\d+)\\^−N", (b, n) => [n > 1 ? [`1/${b}^${n}`] : []]),
  regel("\\(1/B\\)\\^N", (b, n) => [[`1/${b}^${n}`]]),
  regel("\\((\\d+)/(\\d+)\\)\\^−N", (z, n, h) => [[z === "1" ? p(n, +h) : `(${n}/${z})` + (h > 1 ? "^" + h : "")]]),
  regel("0,(\\d+)", (d) => [[], [`${+d}/${10 ** d.length}`]]),
  // Wurzeln und Brüche als Hochzahl
  regel("(\\d+)\\^\\(1/N\\)", (b, n) => [[wurzel(b, n)]]),
  regel("(\\d+)\\^\\(−1/N\\)", (b, n) => [["1/" + wurzel(b, n)], [`1/${b}^(1/${n})`]]),
  regel("(\\d+)\\^\\(N/N\\)", (b, m, n) => [[`(${wurzel(b, n)})^${m}`], []]),
  regel("√\\[N\\](\\d+)", (n, x) => [[], [`√[${n}](${Math.round(x ** (1 / n))}^${n})`]]),
  regel("(a·|a:)√(?:\\[N\\])?a", (vorn, n = 2) => [[`${vorn}a^(1/${n})`]]),
  regel("1/√(?:\\[N\\])?a", (n = 2) => [[], [`1/a^(1/${n})`]]),
  regel("√a:a", () => [["a^(1/2):a"]]),
  regel("√a·√a", () => [["(√a)^2"]]),
  regel("\\(√a\\)\\^3", () => [["(a^(1/2))^3"]]),
  regel("\\(√\\[N\\]a\\)\\^N", (g, n) => [[`(a^(1/${g}))^${n}`]]),
];
const wurzel = (x, n) => (+n === 2 ? "√" : `√[${n}]`) + x;
/** "2^3·2^2" → ["2^3·2^2", "2^(3+2)", "2^5", "32"], kurz ohne den zweiten. Ein fertiger Term bleibt allein */
function kette(text, kurz) {
  const ende = wert(text);
  if (text === ende) return [text];
  for (const [muster, tu] of REGELN) {
    const m = muster.exec(text),
      schritte = m && tu(...m.slice(1));
    if (schritte) return [...new Set([text, ...(kurz ? [] : (schritte[1] ?? [])), ...schritte[0], ende])];
  }
  return [text, ende];
}

// ---------- Fehlvorstellungen ----------
/** b^n als { b (Text), n }, auch eine einzelne Zahl oder Variable */
function alsPotenz(t) {
  if (t.art === "zahl" || t.art === "variable") return { b: t.text ?? "a", n: 1 };
  const b = t.art === "hoch" && (t.basis.text ?? t.basis.name);
  return b ? { b, n: rechne(t.zahl).k } : null;
}
const potenz = (b, n) => (b === "a" ? { k: 1, h: n } : { k: b ** n, h: 0 }),
  irrtum = (irrt) => (text) => schreib(rechne(lies(text), irrt)),
  IRRT = {
    /** Hochzahl als Faktor: 2^3 = 6, 2^−2 = −4, 2^0 = 0, 8^(1/3) = 8/3, a^(1/2) = a/2, √[3]27 = 9 */
    mal(t, w) {
      if (t.art === "wurzel" && t.grad) return mal(w(t.t), { k: 1 / w(t.grad).k, h: 0 });
      if (t.art !== "hoch") return;
      const n = w(t.zahl).k,
        b = w(t.basis);
      if (!b.h || n % 1) return mal(b, { k: n, h: 0 });
    },
    /** Minus in der Hochzahl als Vorzeichen: 2^−3 = −8 */
    minus(t, w) {
      if (t.art !== "hoch") return;
      const n = w(t.zahl).k;
      if (n < 0) return mal(hoch(w(t.basis), -n), { k: -1, h: 0 });
    },
    /** Potenzgesetze verwechselt: 2^3·2^2 = 2^6, 2^6:2^2 = 2^3, (2^2)^3 = 2^5, 2^3+2^2 = 2^5 */
    gesetz(t) {
      if (t.art === "hoch" && t.basis.art === "klammer") {
        const x = alsPotenz(t.basis.t);
        if (x && x.n !== 1) return potenz(x.b, x.n + rechne(t.zahl).k);
      }
      if (t.art !== "folge" || t.teile.length !== 2) return;
      const [x, y] = t.teile.map((q) => alsPotenz(q.t)),
        z = t.teile[1].zeichen;
      if (!x || !y || x.b !== y.b || (x.n === 1 && y.n === 1)) return;
      return potenz(x.b, z === "·" ? x.n * y.n : z === ":" ? x.n / y.n : x.n + y.n);
    },
    /** Zähler und Nenner der Hochzahl vertauscht: √[3](a^2) = a^(3/2) */
    gedreht(t, w) {
      const wurzelAus = (x) => x.art === "wurzel" && { grad: x.grad ? w(x.grad).k : 2, t: x.t };
      if (t.art === "wurzel" && t.t.art === "hoch") return hoch(w(t.t.basis), wurzelAus(t).grad / w(t.t.zahl).k);
      const x = t.art === "hoch" && t.basis.art === "klammer" && wurzelAus(t.basis.t);
      if (x) return hoch(w(x.t), x.grad / w(t.zahl).k);
    },
  };

export const THEMA = {
  wert,
  kette,
  /** 4·4 geht im Kopf: Der Tipp nennt das Ergebnis nicht. Bei negativen Faktoren zeigt er das Vorzeichen */
  ansatz(text) {
    const m = /^(\d+)·(?:\(−(\d+)\)|\d+)$/.exec(text);
    return m ? (m[2] ? [`−(${m[1]}·${m[2]})`] : []) : undefined;
  },
  irrtuemer: Object.fromEntries(Object.entries(IRRT).map(([name, irrt]) => [name, irrtum(irrt)])),

  karten: {
    gesetz: { text: "Neu sind Rechnungen mit Potenzen. Bei gleicher Basis zählst du die Faktoren:<br>" +
        "2^3·2^2 = 2^(3+2) = 2^5<br>Beim Teilen werden es weniger:", zeige: "2^5:2^2" },
    negativ: { text: "Neu sind 0 und negative Zahlen als Exponent. Wird der Exponent um 1 kleiner, teilt man durch die Basis:<br>" +
        "2^1 = 2<br>2^0 = 1<br>2^−1 = 1/2<br>So geht es weiter:", zeige: "2^−3" },
    variable: { text: "Neu sind die Basis a, hier immer positiv, und die Potenz einer Potenz:<br>" +
        "(a^2)^3 = a^2·a^2·a^2<br>Es sind 3 mal 2 Faktoren:", zeige: "(a^2)^3" },
    wurzel: { text: "Neu sind n-te Wurzeln und Brüche als Exponent. Beide fragen hier, welche Zahl hoch 3 genau 8 ergibt:", zeige: "8^(1/3)" },
    bruch: { text: "Neu sind Wurzeln aus a. Auch sie sind Potenzen von a, der Nenner im Exponenten sagt, welche Wurzel es ist:", zeige: "√[3](a^2)" },
    gemischt: { text: "Auch mit Wurzeln gelten die Potenzgesetze. Schreib erst die Wurzel als Potenz:", zeige: "a·√a" },
  },
  tracht: { weste: 0xa3483f, tief: 0x76302b, fliege: 0x3f8a86 },
  einfuehrung: { level: "potenzdomino-1", grund: () => satzHtml("Der Exponent zählt die Faktoren:") },

  /** 2 mit goldener Hochzahl, sie ist die Nummer des Levels */
  bild: (nr) => hochzahl(zeichenBild(2), zeichenBild(nr, "w", true)),
};
