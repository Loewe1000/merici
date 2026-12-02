// Jahrgang 12/13 · Kapitel 7.4 (Datei k12-k7c): schnittw-begriff, schnittw-formelwahl.
// Siehe scratchpad q/DESIGN-KAP7.md (7.4).

import type { BlockDef, Content, Rng } from "../types";
import {
  W, mx, step, tn, pick, shuffle, coin, randInt, retry, dl, angTex, DEG, numStep, fe, nv, dotV, n2V, sqrtInt, isSq, quotTex, denTex, fm, d1, angData,
  vn,
} from "./util-k12-k7c";
import { regIn, singleFixed, choiceOf, text } from "./util-k12-k7";
import { keyless } from "@schule/luecken/src/content/helpers";
import { bookFig, crossLinesFig, geGenericFig } from "./util-k12-k7bild";

/** Draufsicht: zwei sich kreuzende Wege/Geraden mit Richtungspfeilen u, v im Winkel a (Bogen ohne Wert) */
function crossTop(a: number): Content {
  // größer als früher (die Skizze füllt den Rahmen); der Bogen trägt den gegebenen Winkel der Vektoren
  const S: [number, number] = [4.6, 3.6];
  const at = (deg: number, r: number): [number, number] => [S[0] + r * Math.cos((deg * Math.PI) / 180), S[1] + r * Math.sin((deg * Math.PI) / 180)];
  const tu = 90 - a / 2, tv = 90 + a / 2;
  return keyless({
    t: "figure", width: 9.2, height: 7.2,
    items: [
      { k: "segment", from: at(tu + 180, 3.3), to: at(tu, 3.3), color: "muted" },
      { k: "segment", from: at(tv + 180, 3.3), to: at(tv, 3.3), color: "muted" },
      { k: "segment", from: S, to: at(tu, 2.6), arrow: true, color: "g1", label: "u" },
      { k: "segment", from: S, to: at(tv, 2.6), arrow: true, color: "g2", label: "v" },
      { k: "angle", at: S, a: at(tu, 1), b: at(tv, 1), r: 0.8, label: `${fm(a)}°` },
      { k: "point", at: S },
    ],
  } as Content);
}

export const sw1Blocks: BlockDef[] = [];
const reg = regIn(sw1Blocks);

// ===========================================================================
// 1. schnittw-begriff

const GER = [
  { n: "Wege", s: (a: number) => `Zwei Wanderwege verlaufen geradlinig. Ihre Richtungsvektoren $\\vec{u}$ und $\\vec{v}$ schließen den Winkel ${fm(a)}° ein.` },
  { n: "Rohre", s: (a: number) => `Zwei gerade Rohre in einem Keller haben die Richtungsvektoren $\\vec{u}$ und $\\vec{v}$. Diese schließen den Winkel ${fm(a)}° ein.` },
  { n: "Seile", s: (a: number) => `Zwei gespannte Seile haben die Richtungsvektoren $\\vec{u}$ und $\\vec{v}$, die den Winkel ${fm(a)}° einschließen.` },
  { n: "Kanten", s: (a: number) => `Zwei Kanten eines Werkstücks verlaufen geradlinig. Der Winkel zwischen ihren Richtungsvektoren $\\vec{u}$ und $\\vec{v}$ beträgt ${fm(a)}°.` },
  { n: "Laserstrahlen", s: (a: number) => `Zwei Laserstrahlen haben die Richtungsvektoren $\\vec{u}$ und $\\vec{v}$. Zwischen den Vektoren liegt der Winkel ${fm(a)}°.` },
  { n: "Straßen", s: (a: number) => `Zwei gerade Straßen haben die Richtungsvektoren $\\vec{u}$ und $\\vec{v}$, die den Winkel ${fm(a)}° einschließen.` },
];
const ANG5 = Array.from({ length: 33 }, (_, i) => 10 + 5 * i).filter((x) => x !== 90);

function begriffL1(rng: Rng) {
  const c = pick(rng, GER);
  const obtuse = coin(rng, 0.55);
  const a = pick(rng, ANG5.filter((x) => (x > 90) === obtuse));
  const ans = Math.min(a, 180 - a);
  const mis = obtuse
    ? [fe(a, `Das ist der stumpfe Winkel der Vektoren. Der Schnittwinkel ist höchstens 90°: Nimm den Nebenwinkel 180° − ${fm(a)}°.`, "Zwei Geraden bilden zwei Winkel, α und 180° − α.", 0)]
    : [fe(180 - a, `Das ist der Nebenwinkel ${fm(180 - a)}°, ein stumpfer Winkel. Der Schnittwinkel ist der spitze Winkel, höchstens 90°.`, "Der Schnittwinkel ist der kleinere der beiden Winkel.", 0)];
  const s = numStep({
    instr: `Unter welchem Winkel schneiden sich die ${c.n}?`, lead: "\\alpha=", unit: "°", answer: ans, width: 4, mistakes: mis,
    hint: `Die Richtungsvektoren schließen ${fm(a)}° ein. Welcher der beiden Winkel ist der Schnittwinkel?`,
    expl: `Der Schnittwinkel ist der kleinere der beiden Winkel, hier ${fm(ans)}°.`,
    worked: obtuse
      ? [W("Zwei Winkel", "Zwei sich schneidende Geraden bilden den Winkel α und den Nebenwinkel 180° − α. Der Schnittwinkel ist der spitze.", `\\alpha_{S}=180${DEG}-${angTex(a)}=${angTex(ans)}`)]
      : [W("Spitzer Winkel", "Der Winkel der Vektoren ist spitz: Er ist schon der Schnittwinkel (der Nebenwinkel ist stumpf).", `\\alpha_{S}=${angTex(ans)}\\quad\\left(180${DEG}-${angTex(a)}=${angTex(180 - a)}\\right)`)],
  });
  return { intro: [text(c.s(a)), crossTop(a)], steps: [s], context: `begriff1-${c.n}` };
}

const EB = [
  { n: "Zwei Dachflächen", s: (b: number) => `Zwei Dachflächen sind Teile der Ebenen $E_1$ und $E_2$. Ihre Normalenvektoren $\\vec{n}_1$ und $\\vec{n}_2$ schließen den Winkel ${fm(b)}° ein.` },
  { n: "Zwei Wände", s: (b: number) => `Zwei Wände liegen in den Ebenen $E_1$ und $E_2$. Der Winkel zwischen den Normalenvektoren $\\vec{n}_1$ und $\\vec{n}_2$ beträgt ${fm(b)}°.` },
  { n: "Zwei Spiegel", s: (b: number) => `Zwei ebene Spiegel liegen in den Ebenen $E_1$ und $E_2$. Ihre Normalenvektoren $\\vec{n}_1$ und $\\vec{n}_2$ schließen den Winkel ${fm(b)}° ein.` },
  { n: "Zwei Glasplatten", s: (b: number) => `Zwei Glasplatten liegen in den Ebenen $E_1$ und $E_2$. Die Normalenvektoren $\\vec{n}_1$ und $\\vec{n}_2$ haben den Winkel ${fm(b)}° zwischen sich.` },
];
const GE = [
  { s: (b: number) => `Ein Laserstrahl verläuft auf einer Geraden $g$ mit dem Richtungsvektor $\\vec{u}$ und trifft eine Glasscheibe in der Ebene $E$ mit dem Normalenvektor $\\vec{n}$. Die Vektoren $\\vec{u}$ und $\\vec{n}$ schließen den Winkel ${fm(b)}° ein.` },
  { s: (b: number) => `Ein Seil liegt auf einer Geraden $g$ (Richtungsvektor $\\vec{u}$) und ist an einem Hang in der Ebene $E$ (Normalenvektor $\\vec{n}$) befestigt. Der Winkel zwischen $\\vec{u}$ und $\\vec{n}$ beträgt ${fm(b)}°.` },
  { s: (b: number) => `Ein Rohr verläuft auf der Geraden $g$ mit dem Richtungsvektor $\\vec{u}$ und durchstößt eine Wand in der Ebene $E$ mit dem Normalenvektor $\\vec{n}$. Zwischen $\\vec{u}$ und $\\vec{n}$ liegt der Winkel ${fm(b)}°.` },
  { s: (b: number) => `Ein Förderband liegt auf der Geraden $g$ (Richtungsvektor $\\vec{u}$) über einer Ebene $E$ mit dem Normalenvektor $\\vec{n}$. Die Vektoren $\\vec{u}$ und $\\vec{n}$ schließen den Winkel ${fm(b)}° ein.` },
];

function begriffL2(rng: Rng) {
  const ee = coin(rng, 0.4);
  const b = pick(rng, ANG5);
  const obtuse = b > 90;
  const acute = Math.min(b, 180 - b);
  if (ee) {
    const c = pick(rng, EB);
    const book = bookFig(b, undefined, c.n === "Zwei Wände" ? "wall" : "roof");
    const s = numStep({
      instr: "Unter welchem Winkel schneiden sich die Ebenen?", lead: "\\alpha=", unit: "°", answer: acute, width: 4,
      mistakes: obtuse ? [fe(b, `Das ist der stumpfe Winkel der Normalenvektoren. Der Schnittwinkel der Ebenen ist höchstens 90°: Nimm den Nebenwinkel.`, "Der Schnittwinkel ist der spitze der beiden Winkel.", 0)] : [fe(180 - b, "Das ist der Nebenwinkel, ein stumpfer Winkel. Der Schnittwinkel ist höchstens 90°.", "Der Schnittwinkel ist der spitze der beiden Winkel.", 0)],
      hint: `Die Normalenvektoren schließen ${fm(b)}° ein. Welcher Winkel zwischen den Ebenen ist höchstens 90°?`,
      expl: `Der Schnittwinkel der Ebenen ist der spitze Winkel der Normalenvektoren, hier ${fm(acute)}°.`,
      worked: [W("Winkel der Normalenvektoren", "Der Schnittwinkel der Ebenen ist der Winkel der Normalenvektoren, und zwar der spitze.", obtuse ? `\\alpha=180${DEG}-${angTex(b)}=${angTex(acute)}` : `\\alpha=${angTex(acute)}`)],
    });
    return { intro: [text(c.s(b)), ...(book ? [keyless(book)] : [])], steps: [s], context: "begriff2-ebenen" };
  }
  const c = pick(rng, GE);
  const s1 = numStep({
    instr: "Wie groß ist der spitze Winkel zwischen Richtungsvektor und Normalenvektor?", lead: "\\beta=", unit: "°", answer: acute, width: 4,
    mistakes: obtuse ? [fe(b, "Das ist der stumpfe Winkel der beiden Vektoren. Gesucht ist der spitze Winkel, der Nebenwinkel.", "Zwei Geraden bzw. Vektoren in Gegenrichtung ergeben Winkel β und 180° − β.", 0)] : [fe(180 - b, "Das ist der Nebenwinkel, ein stumpfer Winkel. Gesucht ist der spitze Winkel.", "Nimm den kleineren der beiden Winkel.", 0)],
    hint: `Zwischen u und n liegen ${fm(b)}°: Ist dieser Winkel spitz oder stumpf, und wie hilft dir der Nebenwinkel?`,
    expl: `Der Gegenvektor liefert den Nebenwinkel; der spitze Winkel ist ${fm(acute)}°.`,
    worked: [W("Spitzer Winkel", "Der Winkel zwischen u und n darf stumpf sein; für den Schnittwinkel braucht man den spitzen.", obtuse ? `\\beta=180${DEG}-${angTex(b)}=${angTex(acute)}` : `\\beta=${angTex(acute)}`)],
  });
  const ans = 90 - acute;
  const s2 = numStep({
    instr: "Unter welchem Winkel schneidet die Gerade die Ebene?", lead: "\\alpha=", unit: "°", answer: ans, width: 4,
    mistakes: [fe(acute, "Das ist der Winkel zwischen u und n. Der Normalenvektor steht senkrecht auf der Ebene: Der Schnittwinkel ergänzt ihn zu 90°.", "Zwischen n und der Ebene liegt ein rechter Winkel.", 0)],
    hint: "Der Normalenvektor steht im 90°-Winkel auf E. Wie ergänzen sich β und α dann?",
    expl: `α = 90° − β = ${fm(ans)}°.`,
    worked: [W("Ergänzung zu 90°", "Der Normalenvektor steht senkrecht auf E; deshalb ergänzen sich der Winkel β zwischen u und n und der Schnittwinkel α zu 90°.", `\\alpha=90${DEG}-\\beta=90${DEG}-${angTex(acute)}=${angTex(ans)}`)],
  });
  return { intro: [text(c.s(b))], steps: [s1, s2], context: "begriff2-ge" };
}

interface Stmt { tex: string; ok: boolean; note: string; why?: { right: string[]; wrong: { t: string; m: string }[] } }
const BANK: Stmt[] = [
  { tex: "Der Schnittwinkel zweier Geraden ist nie größer als $90^{\\circ}$.", ok: true, note: "Der Schnittwinkel ist der spitze (oder rechte) der beiden Winkel." },
  { tex: "Bei Gerade und Ebene ist der Schnittwinkel genau dann $90^{\\circ}$, wenn $\\vec{u}\\parallel\\vec{n}$.", ok: true, note: "Steht die Gerade senkrecht auf E, zeigt u in Richtung von n." },
  { tex: "Bei Gerade und Ebene ist der Schnittwinkel genau dann $0^{\\circ}$, wenn $\\vec{u}\\perp\\vec{n}$.", ok: true, note: "Aus u ⊥ n folgt: g verläuft parallel zu E (oder liegt in E)." },
  { tex: "Ohne Betragsstriche erhält man entweder den Winkel zwischen den Vektoren oder dessen Nebenwinkel.", ok: true, note: "Das Vorzeichen des Skalarprodukts entscheidet, ob der Winkel spitz oder stumpf ist." },
  { tex: "Zwei parallele Ebenen haben den Schnittwinkel $0^{\\circ}$.", ok: true, note: "Parallele Ebenen haben parallele Normalenvektoren: cos(α) = 1." },
  { tex: "Verschiebt man eine Gerade, ohne ihre Richtung zu ändern, ändert sich ihr Schnittwinkel mit einer anderen Geraden nicht.", ok: true, note: "Nur die Richtungsvektoren gehen in die Formel ein." },
  { tex: "Verschiebt man eine Ebene, ohne ihre Neigung zu ändern, bleibt der Schnittwinkel mit einer anderen Ebene gleich.", ok: true, note: "Nur die Normalenvektoren gehen in die Formel ein." },
  { tex: "Liegt eine Gerade in der Ebene $E$, so ist ihr Schnittwinkel mit $E$ gleich $0^{\\circ}$.", ok: true, note: "Dann ist u ⊥ n, also sin(α) = 0." },
  {
    tex: "Ersetzt man $\\vec{u}$ durch $-\\vec{u}$, ändert sich der Schnittwinkel zweier Geraden.", ok: false, note: "−u gehört zur selben Geraden; der Betrag im Zähler gleicht den Nebenwinkel aus.",
    why: {
      right: ["Die Gerade bleibt dieselbe; der Betrag im Zähler gleicht die Gegenrichtung aus.", "Die Gerade bleibt dieselbe, nur die Richtung des Vektors kehrt sich um; der Betrag im Zähler gleicht das aus."],
      wrong: [
        { t: "Die Gerade wird dabei um den Ursprung gedreht, deshalb liegt sie danach anders im Raum.", m: "Der Richtungsvektor −u gehört zur selben Geraden; es wird nichts gedreht." },
        { t: "Der Winkel zwischen den Vektoren wird kleiner, also wird auch der Schnittwinkel der beiden Geraden kleiner.", m: "Der Winkel der Vektoren wird zum Nebenwinkel; der Betrag macht daraus wieder denselben spitzen Winkel." },
        { t: "Mit −u verläuft die Gerade durch einen anderen Punkt, deshalb ändert sich der Winkel zu einer anderen Geraden.", m: "Die Lage der Geraden ändert sich nicht; nur der Richtungsvektor zeigt in die Gegenrichtung." },
      ],
    },
  },
  {
    tex: "Der Schnittwinkel zweier Ebenen hängt von der Wahl der Normalenvektoren ab.", ok: false, note: "Jeder Normalenvektor ist nur bis auf ein Vielfaches festgelegt; der Betrag macht den Winkel eindeutig.",
    why: {
      right: ["Normalenvektoren sind nur bis auf Vielfache festgelegt; der Betrag im Zähler macht den Winkel trotzdem eindeutig.", "Jeder Vielfache eines Normalenvektors ist wieder einer; der Winkel bleibt dabei gleich."],
      wrong: [
        { t: "Es gibt für jede Ebene genau einen Normalenvektor; wählt man einen anderen, ist es eine andere Ebene.", m: "Eine Ebene hat unendlich viele Normalenvektoren, nämlich alle Vielfachen." },
        { t: "Die Ebenen schneiden sich nur, wenn die Normalenvektoren gleich lang sind; die Länge bestimmt den Winkel.", m: "Die Länge der Normalenvektoren spielt für die Lage der Ebenen keine Rolle." },
        { t: "Je länger der Normalenvektor, desto größer der Schnittwinkel der Ebenen, weil das Skalarprodukt wächst.", m: "Das Skalarprodukt wächst, aber auch die Beträge im Nenner: Der Quotient bleibt gleich." },
      ],
    },
  },
  {
    tex: "Der Schnittwinkel zweier Ebenen ist der Winkel ihrer Spannvektoren.", ok: false, note: "Maßgebend sind die Normalenvektoren, nicht die Spannvektoren.",
    why: {
      right: ["Spannvektoren liegen in den Ebenen; maßgebend sind die Normalenvektoren, die senkrecht auf den Ebenen stehen.", "Maßgebend sind die senkrecht stehenden Normalenvektoren, nicht die Vektoren in den Ebenen."],
      wrong: [
        { t: "Spannvektoren sind immer länger als Normalenvektoren, deshalb liefern sie einen größeren Winkel.", m: "Die Länge entscheidet nicht. Es kommt darauf an, ob der Vektor in der Ebene liegt oder senkrecht darauf steht." },
        { t: "Zwei Ebenen haben nie gemeinsame Spannvektoren, deshalb kann man ihren Winkel so nicht messen.", m: "Das erklärt den Fehler nicht: Gemeinsame Richtungen können vorkommen, ohne dass der Winkel der Spannvektoren der Schnittwinkel wäre." },
        { t: "Spannvektoren gibt es nur in der Parameterform, deshalb kann man mit ihnen nicht rechnen.", m: "Man kann jede Ebene mit Spannvektoren angeben, sie liefern aber nicht den gesuchten Winkel." },
      ],
    },
  },
  {
    tex: "Der Schnittwinkel von Gerade und Ebene kann $100^{\\circ}$ betragen.", ok: false, note: "Schnittwinkel sind höchstens 90°.",
    why: {
      right: ["Schnittwinkel sind höchstens $90^{\\circ}$, der Betrag liefert den spitzen Winkel.", "Der Betrag im Zähler liefert nur Winkel von $0^{\\circ}$ bis $90^{\\circ}$."],
      wrong: [
        { t: "Der Winkel zwischen $\\vec{u}$ und $\\vec{n}$ darf stumpf sein, also auch der Schnittwinkel.", m: "Der Winkel zwischen u und n darf stumpf sein, der Schnittwinkel aber nicht: Er ist der spitze Winkel." },
        { t: "Eine Gerade schneidet eine Ebene nie unter mehr als $45^{\\circ}$, denn größere Winkel entstehen nur bei zwei Geraden.", m: "Bis 90° ist jeder Winkel möglich; senkrecht ist 90°." },
        { t: "Bei Gerade und Ebene sind Winkel bis $180^{\\circ}$ möglich, weil die Gerade in beide Richtungen verläuft.", m: "Auch bei Gerade und Ebene ist der Schnittwinkel höchstens 90°." },
      ],
    },
  },
  {
    tex: "Bei Gerade und Ebene ist der Winkel zwischen $\\vec{u}$ und $\\vec{n}$ der Schnittwinkel.", ok: false, note: "Der Winkel zwischen u und n und der Schnittwinkel ergänzen sich zu 90°.",
    why: {
      right: ["Da $\\vec{n}$ senkrecht auf $E$ steht, ergänzen sich beide Winkel zu $90^{\\circ}$.", "Beide Winkel ergänzen sich zu $90^{\\circ}$, weil $\\vec{n}$ senkrecht auf $E$ steht."],
      wrong: [
        { t: "Der Normalenvektor liegt in der Ebene, deshalb sind beide Winkel gleich groß.", m: "Der Normalenvektor steht senkrecht auf der Ebene, er liegt nicht in ihr." },
        { t: "Der Schnittwinkel ist immer doppelt so groß wie der Winkel zwischen den beiden Vektoren.", m: "Es gilt eine Ergänzung zu 90°, keine Verdopplung." },
        { t: "Der Normalenvektor ist parallel zur Ebene, deshalb sind beide Winkel gleich groß.", m: "Der Normalenvektor steht senkrecht auf der Ebene." },
      ],
    },
  },
  {
    tex: "Eine Gerade, die senkrecht auf $E$ steht, hat mit $E$ den Schnittwinkel $0^{\\circ}$.", ok: false, note: "Eine Gerade senkrecht zu E schneidet unter 90°.",
    why: {
      right: ["Sie steht nur bei $\\vec{u}\\parallel\\vec{n}$ senkrecht, dann ist der Winkel $90^{\\circ}$.", "Sie schneidet $E$ unter $90^{\\circ}$, denn dann gilt $\\vec{u}\\parallel\\vec{n}$."],
      wrong: [
        { t: "Sie verläuft dann parallel zu $E$, weil sie $E$ nirgends durchstößt.", m: "Parallel zu E verläuft eine Gerade mit u ⊥ n, nicht eine senkrechte Gerade." },
        { t: "Den Winkel $0^{\\circ}$ gibt es nur zwischen zwei Geraden; bei Gerade und Ebene tritt er nicht auf.", m: "0° kommt auch bei Gerade und Ebene vor, nämlich bei Parallelität." },
        { t: "Bei senkrechter Lage ist $\\vec{u}\\cdot\\vec{n}=0$, also ist der Winkel $0^{\\circ}$.", m: "u·n = 0 bedeutet u ⊥ n: Dann verläuft g parallel zu E. Steht g senkrecht auf E, ist u ∥ n." },
      ],
    },
  },
  {
    tex: "Zwei Geraden mit $\\vec{u}\\cdot\\vec{v}=0$ schneiden sich unter $0^{\\circ}$.", ok: false, note: "u·v = 0 heißt: Die Richtungsvektoren stehen senkrecht, der Schnittwinkel ist 90°.",
    why: {
      right: ["Das Skalarprodukt 0 bedeutet senkrechte Richtungsvektoren, also den Schnittwinkel $90^{\\circ}$.", "Aus $\\cos(\\alpha)=0$ folgt $\\alpha=90^{\\circ}$, nicht $0^{\\circ}$."],
      wrong: [
        { t: "Ein Skalarprodukt von 0 bedeutet, dass die Geraden zusammenfallen, also ist der Winkel 0°.", m: "Zusammenfallende Geraden haben parallele Richtungsvektoren; dann ist |u·v| = |u|·|v|, nicht 0." },
        { t: "Skalarprodukt 0 gibt es nur, wenn ein Richtungsvektor der Nullvektor ist.", m: "Auch zwei von o verschiedene Vektoren können ein Skalarprodukt 0 haben, nämlich wenn sie senkrecht stehen." },
        { t: "Der Winkel ergibt sich aus dem Skalarprodukt allein, und 0 ist der kleinste Wert, also 0°.", m: "Der Winkel folgt aus cos(α) = |u·v| : (|u|·|v|); der Wert 0 für den Kosinus gehört zu 90°." },
      ],
    },
  },
  {
    tex: "Der Schnittwinkel zweier Ebenen kann größer als $90^{\\circ}$ sein.", ok: false, note: "Der Schnittwinkel ist höchstens 90°.",
    why: {
      right: ["Der Schnittwinkel ist per Definition der spitze (oder rechte) der beiden Winkel zwischen den Ebenen.", "Zwei Ebenen bilden einen spitzen und einen stumpfen Winkel; als Schnittwinkel gilt der spitze."],
      wrong: [
        { t: "Zwei Ebenen bilden im Innern immer einen stumpfen Winkel, und der ist der Schnittwinkel.", m: "Als Schnittwinkel gilt der spitze der beiden Winkel." },
        { t: "Bei Ebenen darf man den Betrag im Zähler weglassen, daher sind stumpfe Winkel möglich.", m: "Mit Betrag erhält man den spitzen Winkel; ohne Betrag wäre es nur der Winkel der Normalenvektoren." },
        { t: "Ebenen schneiden sich in einer Geraden, und an einer Geraden sind alle Winkel bis 180° möglich.", m: "Die zwei Winkel ergänzen sich zu 180°; der Schnittwinkel ist der kleinere und damit höchstens 90°." },
      ],
    },
  },
];

function begriffL3(rng: Rng) {
  const k = pick(rng, [1, 2, 3]);
  const rights = shuffle(rng, BANK.filter((b) => b.ok)).slice(0, k);
  const wrongs = shuffle(rng, BANK.filter((b) => !b.ok)).slice(0, 4 - k);
  const all = shuffle(rng, [...rights, ...wrongs]);
  const rightIdx = all.map((b, i) => (b.ok ? i : -1)).filter((i) => i >= 0);
  const opts = all.map((b) => ({ text: b.tex, ...(b.ok ? { message: `Diese Aussage stimmt: ${b.note}`, short: "Diese Aussage ist wahr." } : { message: `Diese Aussage ist falsch: ${b.note}`, short: "Diese Aussage ist falsch." }) }));
  const ch: Extract<Content, { t: "choice" }> = {
    t: "choice", options: opts.map((o) => o.text), answer: rightIdx, multiple: true,
    mistakes: opts.map((o, i) => ({ option: i, message: o.message, why: all[i].note, row: i, short: o.short })),
  };
  const s1 = step("Welche Aussagen sind wahr?", [ch], "Nimm dir jede der 4 Aussagen einzeln vor. Probiere einen Sonderfall, etwa den Winkel 0° oder 90°: Stimmt die Aussage dort?", `${rightIdx.length} wahre Aussage${rightIdx.length > 1 ? "n" : ""}`, all.map((b, i) => W(`Aussage ${i + 1}: ${b.ok ? "wahr" : "falsch"}`, b.note)));
  const first = all.find((b) => !b.ok)!;
  const wr = shuffle(rng, first.why!.wrong).slice(0, 2);
  const rightText = pick(rng, first.why!.right);
  const ch2 = choiceOf(rng, rightText, wr.map((w) => ({ text: w.t, message: w.m, why: "Die Begründung passt nicht zur Aussage und zur Formel mit den Betragsstrichen.", next: "Prüfe, ob die Begründung wirklich zur Aussage passt.", short: `Richtig: ${rightText}` })), 0);
  const s2 = step("Warum ist die erste falsche Aussage falsch?", [ch2], "Genau eine der 3 Antworten erklärt, warum die erste Aussage nicht stimmt. Prüfe sie mit der Formel und den Betragsstrichen.", first.note, [W("Begründung", first.note)]);
  return { intro: [], steps: [s1, s2], context: `begriff3-${k}` };
}
reg("schnittw-begriff", begriffL1, begriffL2, begriffL3);

// ===========================================================================
// 2. schnittw-formelwahl

type Sit = "gg" | "ee" | "ge";
const V_ = { gg: ["u", "v"], ee: ["n_1", "n_2"], ge: ["u", "n"] } as const;
const bars = (a: string, b: string) => `\\left|${vn(a)}\\cdot${vn(b)}\\right|`;
const lens = (a: string, b: string) => `\\left|${vn(a)}\\right|\\cdot\\left|${vn(b)}\\right|`;
interface Fm { tex: string; msg?: string; why?: string }
/** richtige Formel und Distraktoren (mit gezielter Rückmeldung) je Situation */
function formulas(sit: Sit): { right: Fm; wrong: Fm[] } {
  const [a, b] = V_[sit];
  const fn = sit === "ge" ? "\\sin" : "\\cos";
  const other = sit === "ge" ? "\\cos" : "\\sin";
  const right: Fm = { tex: `${fn}(\\alpha)=\\frac{${bars(a, b)}}{${lens(a, b)}}` };
  const swap: Fm = sit === "ge"
    ? { tex: `${other}(\\alpha)=\\frac{${bars(a, b)}}{${lens(a, b)}}`, msg: "Mit dem Kosinus erhältst du den Winkel zwischen u und n, nicht den Schnittwinkel: Er ergänzt ihn zu 90°. Bei Gerade und Ebene steht der Sinus." }
    : { tex: `${other}(\\alpha)=\\frac{${bars(a, b)}}{${lens(a, b)}}`, msg: sit === "gg" ? "Der Schnittwinkel zweier Geraden ist der Winkel der Richtungsvektoren: Dazu gehört der Kosinus." : "Der Schnittwinkel zweier Ebenen ist der Winkel der Normalenvektoren: Dazu gehört der Kosinus." };
  const noabs: Fm = { tex: `${fn}(\\alpha)=\\frac{${vn(a)}\\cdot${vn(b)}}{${lens(a, b)}}`, msg: "Ohne Betragsstriche kann ein stumpfer Winkel herauskommen. Der Schnittwinkel ist höchstens 90°." };
  const kehr: Fm = { tex: `${fn}(\\alpha)=\\frac{${lens(a, b)}}{${bars(a, b)}}`, msg: "Der Bruch steht auf dem Kopf: Im Zähler steht das Skalarprodukt, im Nenner das Produkt der Beträge." };
  const sum: Fm = { tex: `${fn}(\\alpha)=\\frac{${bars(a, b)}}{\\left|${vn(a)}\\right|+\\left|${vn(b)}\\right|}`, msg: "Im Nenner stehen die Beträge multipliziert, nicht addiert." };
  return { right, wrong: [swap, noabs, kehr, sum] };
}
const SIT_Q: Record<Sit, { ctx: ((r: Rng) => string)[]; name: string }> = {
  gg: {
    name: "Geraden",
    ctx: [
      () => "Zwei Wanderwege auf den Geraden g und h schneiden sich. Ihre Richtungsvektoren sind u und v.",
      () => "Zwei Rohre auf den Geraden g und h kreuzen sich in einem Punkt. Ihre Richtungsvektoren sind u und v.",
      () => "Zwei Seile auf den Geraden g und h treffen sich. Ihre Richtungsvektoren sind u und v.",
    ],
  },
  ee: {
    name: "Ebenen",
    ctx: [
      () => "Zwei Dachflächen in den Ebenen E₁ und E₂ treffen sich am First. Ihre Normalenvektoren sind n₁ und n₂.",
      () => "Zwei Wände in den Ebenen E₁ und E₂ stoßen in einer Ecke zusammen. Ihre Normalenvektoren sind n₁ und n₂.",
      () => "Zwei Spiegel in den Ebenen E₁ und E₂ stehen zueinander geneigt. Ihre Normalenvektoren sind n₁ und n₂.",
    ],
  },
  ge: {
    name: "Gerade und Ebene",
    ctx: [
      () => "Ein Seil liegt auf der Geraden g und ist an einem Hang in der Ebene E befestigt. Richtungsvektor von g ist u, Normalenvektor von E ist n.",
      () => "Ein Laserstrahl auf der Geraden g trifft eine Glasscheibe in der Ebene E. Richtungsvektor von g ist u, Normalenvektor von E ist n.",
      () => "Ein Rohr auf der Geraden g durchstößt eine Wand in der Ebene E. Richtungsvektor von g ist u, Normalenvektor von E ist n.",
    ],
  },
};
const FTXT: Record<Sit, string> = { gg: "cos(α) = |u · v| : (|u| · |v|)", ee: "cos(α) = |n₁ · n₂| : (|n₁| · |n₂|)", ge: "sin(α) = |u · n| : (|u| · |n|)" };
/** Bild zur Situation: zwei Geraden mit u, v; zwei Ebenen mit n₁, n₂; Gerade und Ebene mit n – Winkel ohne Wert */
function sitFig(sit: Sit, wall = false): Content | null {
  return sit === "gg" ? crossLinesFig() : sit === "ee" ? bookFig(70, undefined, wall ? "wall" : "roof") : geGenericFig();
}
function sitStep(rng: Rng, sit: Sit) {
  const f = formulas(sit);
  const wr = shuffle(rng, f.wrong).slice(0, 3);
  if (!wr.some((w) => w === f.wrong[0])) wr[0] = f.wrong[0];
  const ch = choiceOf(rng, dl(f.right.tex), wr.map((w) => ({ text: dl(w.tex), message: w.msg, why: "In dieser Situation entscheidet, welche Vektoren den Winkel bilden: Richtungsvektoren bei Geraden, Normalenvektoren bei Ebenen.", next: "Vergleiche mit der Formel für diese Situation.", short: `Richtig: ${FTXT[sit]}` })), 0);
  const hints: Record<Sit, string> = {
    gg: "Der Schnittwinkel zweier Geraden ist der spitze Winkel zwischen den Richtungsvektoren.",
    ee: "Der Schnittwinkel zweier Ebenen ist der spitze Winkel zwischen ihren Normalenvektoren.",
    ge: "Bei Gerade und Ebene steht der Normalenvektor der Ebene in der Formel – und der Winkel ergänzt sich zu 90°.",
  };
  const tipps: Record<Sit, string> = {
    gg: "Vergleiche die 4 Formeln: Welche verwendet bei den Geraden u und v und den Betrag im Zähler?",
    ee: "Zwei Ebenen schneiden sich: Welche Vektoren bilden den Winkel, und warum ist er höchstens 90°?",
    ge: "Gerade und Ebene: Welcher Vektor steht senkrecht auf E, und wie ergänzt sich der Winkel zu 90°?",
  };
  const ctx = pick(rng, SIT_Q[sit].ctx);
  // Wände: senkrechte Kante; sonst (Dach, Spiegel …) waagerechte Kante wie ein First (der Kontext-Text verbraucht keinen Zufall)
  const fig = sitFig(sit, ctx(rng).includes("Wände"));
  return step(`${ctx(rng)} Welche Formel gibt den Schnittwinkel α?`, [...(fig ? [keyless(fig)] : []), ch], tipps[sit], FTXT[sit], [W("Formel", hints[sit], f.right.tex)]);
}
function formelL1(rng: Rng) {
  const order = shuffle(rng, ["gg", "ee", "ge"] as Sit[]);
  return { intro: [], steps: order.map((s) => sitStep(rng, s)), context: `formel1-${order.join("")}` };
}

/** Ansatz mit den berechneten Werten (kurz genug für 375 px): Zähler Betrag des Skalarprodukts, Nenner Wurzeln der Betragsquadrate */
function insertTex(fn: string, a: readonly number[], b: readonly number[], o: { abs: boolean; roots: boolean; sum?: boolean }): string {
  const dot = dotV(a, b);
  const la2 = n2V(a), lb2 = n2V(b);
  const nr = o.abs ? `\\left|${tn(dot)}\\right|` : tn(dot);
  const den = o.roots ? `\\sqrt{${tn(la2)}}${o.sum ? "+" : "\\cdot"}\\sqrt{${tn(lb2)}}` : `${tn(la2)}\\cdot ${tn(lb2)}`;
  return `${fn}(\\alpha)=\\frac{${nr}}{${den}}`;
}
function formelL2(rng: Rng) {
  const sit = pick(rng, ["gg", "ee", "ge"] as Sit[]);
  const neg = coin(rng, 0.5);
  const [a, b] = retry(() => {
    const x = nv(rng, 3, { noZero: true }), y = nv(rng, pick(rng, [3, 7]), { noZero: true });
    const d = dotV(x, y);
    return d !== 0 && (d < 0) === neg ? [x, y] : null;
  });
  const fn = sit === "ge" ? "\\sin" : "\\cos";
  const other = sit === "ge" ? "\\cos" : "\\sin";
  const right = insertTex(fn, a, b, { abs: true, roots: true });
  const wr: { tex: string; msg: string }[] = [
    { tex: insertTex(other, a, b, { abs: true, roots: true }), msg: sit === "ge" ? "Bei Gerade und Ebene steht der Sinus (der Winkel zwischen u und n ergänzt den Schnittwinkel zu 90°)." : "Bei zwei Geraden bzw. Ebenen steht der Kosinus." },
    { tex: insertTex(fn, a, b, { abs: true, roots: false }), msg: "Im Nenner stehen die Wurzeln aus den Quadratsummen: die Beträge der Vektoren, nicht die Quadratsummen selbst." },
    { tex: insertTex(fn, a, b, { abs: true, roots: true, sum: true }), msg: "Im Nenner stehen die Beträge multipliziert, nicht addiert." },
  ];
  if (neg) wr.push({ tex: insertTex(fn, a, b, { abs: false, roots: true }), msg: "Das Skalarprodukt ist negativ. Ohne Betragsstriche entsteht der stumpfe Winkel; der Schnittwinkel ist höchstens 90°." });
  const picks = [wr[0], ...shuffle(rng, wr.slice(1)).slice(0, 2)];
  const ch = choiceOf(rng, dl(right), picks.map((w) => ({ text: dl(w.tex), message: w.msg, why: "Die Formel muss zur Situation passen: Betrag im Zähler, Produkt der Beträge im Nenner.", next: "Setze die Zahlen in die Formel für diese Situation ein.", short: `Richtig: ${FTXT[sit]} mit den Zahlen eingesetzt.` })), 0);
  const intro = {
    gg: `Zwei Geraden haben die Richtungsvektoren u = (${a.map(fm).join(" | ")}) und v = (${b.map(fm).join(" | ")}).`,
    ee: `Zwei Ebenen haben die Normalenvektoren n₁ = (${a.map(fm).join(" | ")}) und n₂ = (${b.map(fm).join(" | ")}).`,
    ge: `Eine Gerade hat den Richtungsvektor u = (${a.map(fm).join(" | ")}), die Ebene den Normalenvektor n = (${b.map(fm).join(" | ")}).`,
  }[sit];
  const [hName, vName] = sit === "gg" ? ["u", "v"] : sit === "ee" ? ["n₁", "n₂"] : ["u", "n"];
  const s1Hint = `${hName} = (${a.map(fm).join(" | ")}), ${vName} = (${b.map(fm).join(" | ")}): Welche der 4 Rechnungen setzt diese Zahlen passend ein?`;
  const s1 = step("Welche Rechnung führt zum Schnittwinkel α?", [ch], s1Hint, `${FTXT[sit]} mit den Zahlen eingesetzt`, [W("Eingesetzt", "Skalarprodukt im Zähler (mit Betrag), Produkt der beiden Beträge im Nenner.", `${right}`)]);
  const inv = sit === "ge" ? "sin⁻¹" : "cos⁻¹";
  const ch2 = choiceOf(rng, inv, ["sin⁻¹", "cos⁻¹", "tan⁻¹"].filter((x) => x !== inv).map((x) => ({
    text: x,
    message: x === "tan⁻¹" ? "Tangens kommt in dieser Formel nicht vor: Es steht sin(α) bzw. cos(α)." : `Hier steht ${sit === "ge" ? "sin(α)" : "cos(α)"} in der Formel, nicht ${x === "sin⁻¹" ? "sin(α)" : "cos(α)"}.`,
    next: "Welche Funktion steht links in der Formel?", short: "Das passt nicht zur Formel.",
  })), 0);
  const s2 = step("Mit welcher Taste des Taschenrechners (Gradmaß) bestimmst du dann α aus dem Quotienten?", [ch2], "Links steht sin(α) oder cos(α). Welche der 3 Tasten macht daraus α?", inv, [W("Umkehrfunktion", "Aus sin(α) bzw. cos(α) wird α mit der Umkehrtaste.", `\\alpha=${sit === "ge" ? "\\sin^{-1}" : "\\cos^{-1}"}\\left(\\ldots\\right)`)]);
  return { intro: [text(intro)], steps: [s1, s2], context: `formel2-${sit}-${neg ? "n" : "p"}` };
}

function formelL3(rng: Rng) {
  const sit = pick(rng, ["gg", "ee", "ge", "ge"] as Sit[]);
  const [a, b] = sit === "gg" ? ["u_0", "v_0"] : sit === "ee" ? ["n_{01}", "n_{02}"] : ["u_0", "n_0"];
  const fn = sit === "ge" ? "\\sin" : "\\cos";
  const other = sit === "ge" ? "\\cos" : "\\sin";
  const ab = (x: string, y: string) => `\\left|${vn(x)}\\cdot${vn(y)}\\right|`;
  const right = `${fn}(\\alpha)=${ab(a, b)}`;
  const wr = [
    { tex: `${other}(\\alpha)=${ab(a, b)}`, msg: sit === "ge" ? "Bei Gerade und Ebene steht der Sinus: Mit dem Kosinus erhält man den Winkel zwischen u und n." : "Bei zwei Geraden bzw. Ebenen steht der Kosinus." },
    { tex: `${fn}(\\alpha)=${vn(a)}\\cdot${vn(b)}`, msg: "Ohne Betragsstriche kann der Wert negativ werden; der Schnittwinkel ist höchstens 90°." },
    { tex: `${fn}(\\alpha)=\\left|${vn(a)}\\right|\\cdot\\left|${vn(b)}\\right|`, msg: "Einheitsvektoren haben die Länge 1: Das Produkt der Beträge ist 1 und gibt keinen Winkel an." },
    { tex: `${fn}(\\alpha)=\\frac{${ab(a, b)}}{2}`, msg: "Bei Einheitsvektoren ist der Nenner |a|·|b| = 1: Er fällt weg, es kommt keine 2 dazu." },
  ];
  const picks = [wr[0], ...shuffle(rng, wr.slice(1)).slice(0, 2)];
  const ch = choiceOf(rng, dl(right), picks.map((w) => ({ text: dl(w.tex), message: w.msg, why: "Bei Einheitsvektoren ist der Nenner |a|·|b| = 1: Er fällt weg.", next: "Setze |a| = |b| = 1 in die Formel mit Quotient ein.", short: `Richtig: ${fn === "\\sin" ? "sin(α)" : "cos(α)"} = Betrag des Skalarprodukts.` })), 0);
  const intro = {
    gg: "Die Vektoren u₀ und v₀ sind Einheitsvektoren der Richtungen zweier Geraden.",
    ee: "Die Vektoren n₀₁ und n₀₂ sind Einheitsvektoren (Länge 1) der Normalenrichtungen zweier Ebenen.",
    ge: "Die Vektoren u₀ und n₀ sind Einheitsvektoren (Länge 1) in Richtung der Geraden bzw. senkrecht zur Ebene.",
  }[sit];
  const s1 = step(`${intro} Wie lautet die Formel für den Schnittwinkel α dann?`, [ch], "Setze in die Formel |u| = |n| = 1 ein: Der Nenner wird 1.", `${ {gg:"cos(α) = |u₀ · v₀|", ee:"cos(α) = |n₀₁ · n₀₂|", ge:"sin(α) = |u₀ · n₀|"}[sit] }`, [W("Einheitsvektoren", "Die Beträge im Nenner sind 1.", `${fn}(\\alpha)=\\frac{${ab(a, b)}}{1\\cdot 1}=${ab(a, b)}`)]);
  // Verwechslung: falsche Funktion benutzt
  const alpha = retry(() => { const v = d1(randInt(rng, 100, 800) / 10); return v; });
  const wrongVal = d1(90 - alpha);
  const ge = sit === "ge";
  const used = ge ? "dem Kosinus gerechnet (cos(α) = |u·n| : (|u|·|n|))" : `dem Sinus gerechnet (sin(α) = ${sit === "gg" ? "|u·v| : (|u|·|v|)" : "|n₁·n₂| : (|n₁|·|n₂|)"})`;
  const who = ge ? "Bei Gerade und Ebene" : sit === "gg" ? "Bei zwei Geraden" : "Bei zwei Ebenen";
  const rightOpt = ge ? "den Winkel zwischen u und n" : "den Ergänzungswinkel: 90° minus den Schnittwinkel";
  const wrongOpts = ge
    ? [{ text: "den Schnittwinkel", message: "Dann wäre der Winkel richtig bestimmt. Mit dem Kosinus erhält man aber den Winkel zwischen u und n." }, { text: "den Nebenwinkel des Schnittwinkels: 180° minus den Schnittwinkel", message: "Der Nebenwinkel wäre größer als 90°; der Rechner liefert hier einen spitzen Winkel." }]
    : [{ text: "den Schnittwinkel", message: "Dann wäre der Winkel richtig bestimmt. Mit dem falschen Sinus erhält man aber den Ergänzungswinkel." }, { text: "den Nebenwinkel des Schnittwinkels: 180° minus den Schnittwinkel", message: "Der Nebenwinkel wäre größer als 90°; der Rechner liefert hier einen spitzen Winkel." }];
  const ch2 = choiceOf(rng, rightOpt, wrongOpts.map((o) => ({ ...o, why: "sin(α) = cos(90° − α): Mit der falschen Funktion erhält man die Ergänzung zu 90°.", next: "Wie hängen sin und cos zusammen (sin(α) = cos(90° − α))?", short: `Richtig: ${rightOpt}` })), 0);
  const s2 = step(`${who} wird mit ${used}. Der Rechner (Gradmaß) liefert ${fm(wrongVal)}°. Welchen Winkel hat man damit bestimmt?`, [ch2], "Es gilt sin(α) = cos(90° − α): Mit der falschen Funktion erhält man die Ergänzung zu 90°.", rightOpt, [W("Folge der Verwechslung", "sin(α) = cos(90° − α): Man erhält 90° minus den gesuchten Winkel.", `\\sin(\\alpha)=\\cos\\left(90${DEG}-\\alpha\\right)`)]);
  const s3 = numStep({
    instr: "Wie groß ist der Schnittwinkel?", lead: "\\alpha=", unit: "°", answer: alpha, width: 4,
    mistakes: [fe(wrongVal, `Das ist der Wert des Rechners, also die Ergänzung zu 90°. Der Schnittwinkel ist 90° − ${fm(wrongVal)}°.`, "Ergänze zu 90°.", 0)],
    hint: `Der Rechner zeigt ${fm(wrongVal)}°. Wie kommst du damit auf α?`,
    expl: `α ergänzt den Rechnerwert zu 90°, also α = 90° − ${fm(wrongVal)}°.`,
    worked: [W("Ergänzung", "Der gesuchte Winkel ergänzt den Wert des Rechners zu 90°.", `\\alpha=90${DEG}-${angTex(wrongVal)}=${angTex(alpha)}`)],
  });
  return { intro: [], steps: [s1, s2, s3], context: `formel3-${sit}` };
}
reg("schnittw-formelwahl", formelL1, formelL2, formelL3);
void mx; void n2V; void sqrtInt; void isSq; void quotTex; void denTex; void angData; void singleFixed; void tn; void shuffle;
