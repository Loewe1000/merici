// Thema „Quadratwurzeln“ (Klasse 9). Terme: "3√2", "√18", "√2+√8", "√50−√8", "√3·√6". Wert immer als k√r mit möglichst kleinem r.
import { wurzelBild } from "./pixelbild.js";

const teil = (t) => {
  const m = /^(\d*)√(\d+)$/.exec(t);
  if (!m) throw new Error("kein Wurzelterm: " + t);
  return { k: m[1] ? +m[1] : 1, r: +m[2] };
};
/** Bauplan eines Terms: { art: "wurzel" | "+" | "−" | "·", a, b } */
function lies(text) {
  const z = /[+−·]/.exec(text);
  if (!z) return { art: "wurzel", a: teil(text) };
  return { art: z[0], a: teil(text.slice(0, z.index)), b: teil(text.slice(z.index + 1)) };
}
/** größte Quadratzahl, die r teilt */
function quadrat(r) {
  let q = 1;
  for (let i = 2; i * i <= r; i++) if (r % (i * i) === 0) q = i * i;
  return q;
}
/** k√r mit herausgezogener Wurzel */
function ziehe({ k, r }) {
  const q = quadrat(r);
  return { k: k * Math.sqrt(q), r: r / q };
}
const schreib = ({ k, r }) => (r === 1 ? String(k) : (k === 1 ? "" : k) + "√" + r);
function rechne(text) {
  const t = lies(text);
  if (t.art === "wurzel") return ziehe(t.a);
  if (t.art === "·") return ziehe({ k: t.a.k * t.b.k, r: t.a.r * t.b.r });
  const a = ziehe(t.a),
    b = ziehe(t.b);
  if (a.r !== b.r) throw new Error("nicht gleichartig: " + text);
  return { k: t.art === "+" ? a.k + b.k : a.k - b.k, r: a.r };
}
const wert = (text) => schreib(rechne(text));
/** "√18" → ["√18", "√(9·2)", "3√2"]. Ein fertiger Term bleibt allein. kurz lässt den Zwischenschritt beim Herausziehen weg */
function kette(text, kurz) {
  const t = lies(text),
    ende = wert(text);
  if (text === ende) return [text];
  if (t.art === "wurzel") {
    const q = quadrat(t.a.r),
      innen = `√(${q}·${t.a.r / q})`;
    if (t.a.k === 1) return kurz ? [text, ende] : [text, innen, ende];
    return [text, `${t.a.k}·${schreib(ziehe({ k: 1, r: t.a.r }))}`, ende];
  }
  if (t.art === "·") {
    const p = "√" + t.a.r * t.b.r;
    return p === ende ? [text, ende] : [text, p, ende];
  }
  const m = schreib(ziehe(t.a)) + t.art + schreib(ziehe(t.b));
  return m === text ? [text, ende] : [text, m, ende];
}
/** Die Zahl vor der Wurzel wird unter die Wurzel gemischt (2√3 = √6), Summen kommen unter eine Wurzel (√2 + √8 = √10) */
function vermischt(text) {
  const t = lies(text),
    w = ({ k, r }) => k * r;
  if (t.art === "wurzel") return schreib(ziehe({ k: 1, r: w(t.a) }));
  if (t.art === "·") return schreib(ziehe({ k: 1, r: w(t.a) * w(t.b) }));
  const r = t.art === "+" ? w(t.a) + w(t.b) : w(t.a) - w(t.b);
  return r > 0 ? schreib(ziehe({ k: 1, r })) : "0";
}

export const THEMA = {
  // ---------- Rechnen ----------
  /** wert(text) → fertiger Term als Text. Zwei Terme passen genau dann aneinander, wenn hier derselbe Text herauskommt */
  wert,
  /** kette(text, kurz) → [text, Zwischenschritte …, wert(text)], kein Glied doppelt */
  kette,
  // ansatz(text) → [Zwischenschritte] für den Tipp zu Termen, deren Kette keinen zeigt (freiwillig, siehe anfang in worte.js)
  /** typische Fehlvorstellungen als { name: text → falscher Wert }, nur zum Messen, wie weit man damit kommt */
  irrtuemer: { vermischt },

  // ---------- Texte ----------
  /** Karte vor einem Level (level.karte): ein Satz, darunter die Umformung des Beispiels. Die Karte „verdeckt“ bringt der Motor mit */
  karten: {
    plus: { text: "Neu sind Summen. Zieh erst teilweise die Wurzel, dann fasse zusammen:", zeige: "√2+√8" },
    mal: { text: "Neu sind Produkte. Schreib beide Zahlen unter eine Wurzel:", zeige: "√3·√6" },
    minus: { text: "Neu sind Differenzen. Zieh erst teilweise die Wurzel, dann fasse zusammen:", zeige: "√50−√8" },
  },
  /**
   * Geführter Anfang im ersten Level: Das Kind legt an das rechte Ende an. grund() steht vor der Umformung und sagt, worauf man schaut.
   * Meist genügt () => satzHtml("Weil … ist, gilt:")
   */
  einfuehrung: { level: "domino-1", grund: () => 'Weil <span class="mathe" style="white-space:nowrap">12 = 4 · 3</span> ist, gilt:' },

  // ---------- Bild ----------
  // tracht: { weste, tief, fliege } Farben des Maulwurfs (freiwillig, siehe maulwurf.js)
  /** Mosaik aus kleinen Steinen, das am Ende umfällt. nr: Nummer des Levels. Zeilen von oben nach unten, siehe pixelbild.js */
  bild: (nr) => wurzelBild(Math.min(9, nr) ** 2),
};
