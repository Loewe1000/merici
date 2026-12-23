// Qualifikationsphase · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu abschnittsweise definierten
// Funktionen, Funktionenscharen und Regression. Siehe docs/plan-knobeln/KLASSE-11-13.md.
// Nur vorhandene Formate: Zahlenlücken (auch mit Bedingung accept, distinct), Termfelder (mit Parameter), Tabelle mit Lücken,
// Auswahl mit gezielter Rückmeldung je falscher Option, Koordinatensystem als Anzeige.

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  S, blk, fm, line, mr, num, pick, pickOne, pt, randInt, retry, shuffle, text, tab, tf, wl, N,
} from "./util-knobel-k12";
import { fitWin } from "./util-k12-k3a";
import { rq } from "./util-k12-k2";

type Coord = Extract<Content, { t: "coord" }>;
const show = (t: string): string => t.replace(/-/g, "−").replace(/(?<=[^\s(^])([+−])(?=\S)/g, " $1 ");

// ===========================================================================
// knobel-qschar-knick [eA]: Glatter Übergang

function knick(level: Level, rng: Rng) {
  const x0 = pick(rng, [-3, -1, 1, 2, 3]);
  const c = level === 1 ? pick(rng, [1, 2, 3, -1, -2, -3]) : level === 2 ? pick(rng, [1, 2, -1, -2]) : pick(rng, [1, -1]);
  const d = level === 1 ? 0 : pick(rng, [1, 2, 3, -1, -2, -3]);
  const e = level === 3 ? retry(() => { const v = pick(rng, [-1, -2, 2, 3]); return v === c ? null : v; }) : 0; // Leitkoeffizient des zweiten Stücks (Stufe 3)
  const fv = c * x0 * x0 + d;
  const fs = 2 * c * x0;
  const cTxt = c === 1 ? "" : c === -1 ? "−" : fm(c);
  const fTxt = `${cTxt}x²${d === 0 ? "" : ` ${d < 0 ? "−" : "+"} ${fm(Math.abs(d))}`}`;
  const fFn = `${c}*x^2${d === 0 ? "" : `${d < 0 ? "-" : "+"}${Math.abs(d)}`}`;
  const lo = x0 - 3, hi = x0 + 3;
  const ys = [c * lo * lo + d, c * hi * hi + d, fv, 0];
  const win = fitWin({ x0: lo, x1: hi, y0: Math.min(...ys), y1: Math.max(...ys) });
  const pic: Coord = { t: "coord", ...win, graphs: [{ fn: fFn, label: "f", domain: [lo, x0] }], points: [{ at: [x0, fv], label: "Ü" }] };
  const zweites = (eTxt: string) => text(`Eine Funktion ist abschnittsweise definiert. Für x ≤ ${fm(x0)} gilt f(x) = ${fTxt}. Für x > ${fm(x0)} gilt f(x) = ${eTxt}x² + b·x + d. Der Übergang bei x = ${fm(x0)} soll knickfrei sein.`);
  const intro = level === 3
    // „−x²“ statt „−1x²“; keyAs: Fingerabdruck wie zuvor
    ? [e === -1 ? { ...zweites("−"), keyAs: [zweites(fm(e))] } : zweites(fm(e)), pic]
    : [text(`Eine Funktion ist abschnittsweise definiert. Für x ≤ ${fm(x0)} gilt f(x) = ${fTxt}. Für x > ${fm(x0)} gilt f(x) = a·x + b. Der Übergang bei x = ${fm(x0)} soll knickfrei sein.`), pic];
  const s1 = S("Berechne an der Übergangsstelle den Funktionswert und die Steigung des ersten Stücks.",
    [line(`Funktionswert bei x = ${fm(x0)}: `, N(fv, [mr(fs, "Das ist die Steigung. Hier ist der Funktionswert gefragt: Setze x in f ein.", 0), ...(d !== 0 ? [mr(c * x0 * x0, "Das Glied ohne x gehört auch zum Funktionswert.", 0)] : [])].filter((m) => m.value !== fv), { width: 4 })),
      line(`Steigung bei x = ${fm(x0)}: `, N(fs, [mr(fv, "Das ist der Funktionswert. Die Steigung ist die Ableitung von f an dieser Stelle.", 1), mr(c * x0, "Bei der Ableitung von x² kommt noch der Faktor 2 aus der Hochzahl dazu.", 1)].filter((m) => m.value !== fs), { width: 4 }))],
    "Der Funktionswert ist f an der Stelle selbst. Die Steigung ist die Ableitung f′ an der Stelle. Welche Funktion ist hier das erste Stück?",
    `Setze x = ${fm(x0)} in ${fTxt} ein. Bilde dann die Ableitung von ${fTxt} und setze dort ebenfalls ${fm(x0)} ein.`,
    [
      wl("Funktionswert", `Das erste Stück ist ${fTxt}. Setze die Übergangsstelle ein.`, undefined, [`f(${fm(x0)}) = ${c === 1 ? "" : `${fm(c)} · `}${pt(x0)}²${d === 0 ? "" : ` ${d < 0 ? "−" : "+"} ${fm(Math.abs(d))}`} = ${fm(fv)}`]),
      wl("Steigung", `Die Ableitung von ${fTxt} ist ${fm(2 * c) === "1" ? "" : fm(2 * c) === "−1" ? "−" : fm(2 * c)}x. Das Glied ohne x fällt weg. Setze die Übergangsstelle ein.`, undefined, [`f′(${fm(x0)}) = ${fm(fs)}`]),
    ]);

  let s2: ReturnType<typeof S>;
  if (level < 3) {
    const a = fs;
    const b = fv - a * x0;
    s2 = S("Bestimme a und b so, dass der Übergang knickfrei ist.",
      [line("a = ", N(a, [mr(fv, "Das ist der Funktionswert. Die Zahl a ist die Steigung der Geraden und muss zur Steigung des ersten Stücks passen.", 0)].filter((m) => m.value !== a), { width: 4 })),
        line("b = ", N(b, [mr(fv, `Prüfe, ob die Gerade bei x = ${fm(x0)} den richtigen Funktionswert hat: a · x + b muss dort so groß wie f sein.`, 1), mr(-b, `Prüfe das Vorzeichen. Setze x = ${fm(x0)} in a · x + b ein und vergleiche mit dem Funktionswert.`, 1)].filter((m) => m.value !== b), { width: 4 }))],
      "Der Übergang ist knickfrei, wenn beide Stücke am Übergang denselben Funktionswert und dieselbe Steigung haben. Welche Zahl ist die Steigung einer Geraden a·x + b?",
      "Wie groß ist die Steigung des ersten Stücks an der Übergangsstelle? Was muss dann für a gelten? Danach bestimmst du b aus dem Funktionswert.",
      [
        wl("Steigung gleich", "Die Gerade a·x + b hat die Steigung a. Am Übergang muss sie so groß sein wie die Steigung des ersten Stücks.", undefined, [`a = ${fm(a)}`]),
        wl("Funktionswert gleich", `Bei x = ${fm(x0)} muss die Gerade den Wert ${fm(fv)} haben.`, undefined, [`${fm(a)} · ${pt(x0)} + b = ${fm(fv)}`, `b = ${fm(b)}`]),
      ]);
  } else {
    const bb = rq(2 * x0 * (c - e));
    const dd = rq(d + x0 * x0 * (e - c));
    s2 = S("Bestimme b und d so, dass der Übergang knickfrei ist.",
      [line("b = ", N(bb, [mr(fs, "Das ist die Steigung des ersten Stücks. Beim zweiten Stück kommt die Ableitung 2 · (Zahl vor x²) · x + b heraus, und die muss so groß sein.", 0)].filter((m) => m.value !== bb), { width: 4 })),
        line("d = ", N(dd, [mr(-dd, `Prüfe das Vorzeichen. Setze x = ${fm(x0)} in das zweite Stück ein und vergleiche mit dem Funktionswert.`, 1), mr(fv, "Das ist der Funktionswert beim Übergang. Beim zweiten Stück gehören auch der Term mit x² und b·x dazu.", 1)].filter((m) => m.value !== dd), { width: 4 }))],
      "Beide Stücke müssen am Übergang denselben Funktionswert und dieselbe Steigung haben. Welche Bedingung gibt dir b, welche d?",
      "Wie lautet die Steigung des zweiten Stücks an der Übergangsstelle, und welche Zahl muss sie sein? Danach gleichst du die Funktionswerte ab.",
      [
        wl("Steigung gleich", "Die Ableitung des zweiten Stücks ist 2 · (Zahl vor x²) · x + b. Bei der Übergangsstelle muss sie so groß sein wie die Steigung des ersten Stücks.", undefined, [`2 · ${pt(e)} · ${pt(x0)} + b = ${fm(fs)}`, `b = ${fm(bb)}`]),
        wl("Funktionswert gleich", `Bei x = ${fm(x0)} muss das zweite Stück den Wert ${fm(fv)} haben.`, undefined, [`${pt(e)} · ${pt(x0)}² + ${pt(bb)} · ${pt(x0)} + d = ${fm(fv)}`, `d = ${fm(dd)}`]),
      ]);
  }
  const s3 = S("Was bedeutet „knickfrei“ für die Ableitungen der beiden Stücke?",
    [pickOne(rng, "Beide Stücke haben an der Übergangsstelle dieselbe Ableitung.", [["Beide Stücke haben an der Übergangsstelle nur denselben Funktionswert.", "Gleiche Funktionswerte genügen nur für „ohne Sprung“. Ein Knick ist trotzdem möglich. Du hast außerdem die Steigung abgeglichen."],
      ["Beide Stücke haben an der Übergangsstelle die Ableitung 0.", "Die Ableitung muss nicht 0 sein. Sie muss nur bei beiden Stücken gleich sein."],
      ["Die Ableitungen der beiden Stücke sind überall gleich.", "Nur an der Übergangsstelle müssen sie gleich sein. Die Stücke sind ja verschiedene Funktionen."]], 1)],
    "Was passiert mit der Tangente an der Übergangsstelle, wenn es keinen Knick gibt?",
    "Vergleiche die beiden Bedingungen, die du benutzt hast: Funktionswert und Steigung. Was sagt die Steigung über den Knick?",
    [wl("Knickfrei", "Ohne Sprung brauchst du gleiche Funktionswerte, ohne Knick zusätzlich gleiche Steigung an der Übergangsstelle. Die Steigung ist die Ableitung.")]);
  return { intro, steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-qschar-extrema [eA]: Für welche t gibt es Extrempunkte?

function extrema(level: Level, rng: Rng) {
  const m = level === 1 ? pick(rng, [1, 3]) : level === 3 ? pick(rng, [1, 2]) : 1;
  const ms = level === 2 ? pick(rng, [1, -1]) : 1; // Vorzeichen des t·x²-Gliedes in Stufe 2
  const mc = m === 1 ? "" : String(m);
  const fam = level === 1
    ? { fTex: `x^{3}-${mc}t\\,x`, d: `3x^2-${mc}t`, dTxt: `3x² − ${mc}t`, ok: "x > 0", cnt: "zwei" }
    : level === 2
      ? { fTex: `x^{3}${ms === 1 ? "+" : "-"}t\\,x^{2}`, d: `3x^2${ms === 1 ? "+" : "-"}2tx`, dTxt: `3x² ${ms === 1 ? "+" : "−"} 2t·x`, ok: "x != 0", cnt: "zwei" }
      : { fTex: `x^{4}-${mc}t\\,x^{2}`, d: `4x^3-${2 * m}tx`, dTxt: `4x³ − ${2 * m}t·x`, ok: "x > 0", cnt: "drei" };
  const intro = [text(`Gegeben ist die Funktionenschar $f_t(x) = ${fam.fTex}$ mit einer Zahl t. Je nach t hat der Graph unterschiedlich viele Extrempunkte.`)];
  const wrong1 = level === 1 ? `3x^2-${mc}tx` : level === 2 ? `3x^2${ms === 1 ? "+" : "-"}2t` : `4x^3-${2 * m}t`;
  const wrong2 = level === 1 ? "3x^2" : level === 2 ? `3x^2${ms === 1 ? "+" : "-"}tx` : `4x^3-${2 * m}tx^2`;
  const s1 = S("Bestimme die Ableitung von f_t nach x. Die Zahl t gilt dabei als feste Zahl.",
    [text("f_t′(x) = ", tf(fam.d, { vars: ["x", "t"], mistakes: [
      { term: wrong1, message: "Die Zahl t ist beim Ableiten nach x eine feste Zahl. Wie lautet die Ableitung des Gliedes mit t?", why: "Ein Glied t · x wird zu t, ein Glied t · x² zu 2t · x.", next: "Leite das Glied mit t nach den Regeln ab, als wäre t eine gewöhnliche Zahl.", row: 0 },
      { term: wrong2, message: "Das Glied mit t darf beim Ableiten nicht wegfallen. Es hängt von x ab.", why: "Das Glied enthält x und wird deshalb abgeleitet.", next: "Leite das Glied mit t nach x ab.", row: 0 },
    ] }))],
    "Leite jedes Glied nach x ab. Beim Ableiten nach x verhält sich t wie jede andere feste Zahl.",
    "Ein Glied t · x hat die Ableitung t, ein Glied t · x² die Ableitung 2t · x. Wende das auf das Glied mit t an.",
    [
      wl("t als feste Zahl", "Beim Ableiten nach x ist t eine Zahl wie jede andere. Faktoren mit t bleiben stehen."),
      wl("Ableitung", "Jedes Glied wird einzeln abgeleitet.", undefined, [`f_t′(x) = ${fam.dTxt}`]),
    ]);

  // Schritt 2: Extrempunkt an vorgegebener Stelle, t ist eindeutig bestimmt
  const sx = level === 1 ? pick(rng, [1, 2, 3]) : level === 2 ? pick(rng, [2, 4, -2, -4]) : pick(rng, [1, 2, 3]);
  const t0 = level === 1 ? (3 * sx * sx) / m : level === 2 ? (-3 * sx * ms) / 2 : (2 * sx * sx) / m;
  const eqTxt = level === 1 ? `3 · ${pt(sx)}² − ${mc}t = 0` : level === 2 ? `3 · ${pt(sx)}² ${ms === 1 ? "+" : "−"} 2t · ${pt(sx)} = 0` : `4 · ${pt(sx)}³ − ${2 * m}t · ${pt(sx)} = 0`;
  const s2 = S(`Für welche Zahl t hat f_t einen Extrempunkt bei x = ${fm(sx)}?`,
    [line("Es ist t = ", N(t0, [mr(-t0, "Prüfe das Vorzeichen. Setze die Stelle in f_t′ ein und löse nach t auf.", 1), mr(sx, "Das ist die Stelle selbst. Gesucht ist die Zahl t, für die f_t′ dort null ist.", 1)].filter((x) => x.value !== t0), { width: 4 }), ".")],
    "Ein Extrempunkt bei x = " + fm(sx) + " heißt: f_t′ ist dort null. Was bekommst du, wenn du die Stelle in f_t′ einsetzt?",
    "Setze die Stelle in deine Ableitung ein und löse die Gleichung nach t auf.",
    [
      wl("Bedingung", `Ein Extrempunkt bei x = ${fm(sx)} braucht f_t′(${fm(sx)}) = 0.`, undefined, [eqTxt]),
      wl("Nach t auflösen", "Die Gleichung hat nur t als Unbekannte.", undefined, [`t = ${fm(t0)}`]),
    ]);

  const mkGap = (ex: number, accept: string, group?: string, msg?: string) => num(ex, [], { accept, ...(group ? { distinct: group } : {}), acceptMessage: msg ?? "Mit dieser Zahl passt es nicht.", width: 3, signed: true });
  const ex = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8]).map((d) => t0 + d).filter((v) => v !== 0).slice(0, 2);
  const noExt = level === 2 ? 0 : -pick(rng, [0, 1, 2, 3, 4, 5]);
  const twoMsg = level === 1
    ? "Mit diesem t passt es nicht. Prüfe, wann 3x² − t = 0 zwei Lösungen hat."
    : level === 2
      ? `Mit diesem t passt es nicht. Prüfe, wann x · (3x ${ms === 1 ? "+" : "−"} 2t) = 0 zwei verschiedene Lösungen hat.`
      : "Mit diesem t passt es nicht. Prüfe, wann 2x · (2x² − t) = 0 drei verschiedene Lösungen hat.";
  const noMsg = level === 1
    ? "Mit diesem t gibt es Extrempunkte. Prüfe, wann 3x² − t = 0 keine Lösung hat."
    : "Mit diesem t hat f_t′ mehr als eine Nullstelle. Prüfe, wann 2x · (2x² − t) = 0 nur eine Lösung hat.";
  const acc = level === 2 ? "x != 0" : "x > 0";
  const s3Inhalt = line("Eine Zahl ist t = ", mkGap(ex[0], acc, "t", twoMsg), ", eine andere t = ", mkGap(ex[1], acc, "t", twoMsg), ".");
  const s3 = S(`Gib zwei verschiedene Zahlen t an, für die f_t ${level === 3 ? "genau drei" : "genau zwei"} Extrempunkte hat.`,
    [s3Inhalt],
    "Extrempunkte liegen dort, wo f_t′ den Wert 0 hat und das Vorzeichen wechselt. Für welche t hat f_t′ so viele Nullstellen?",
    level === 1 ? "Löse 3x² − t = 0 nach x. Wann hat diese Gleichung zwei Lösungen?" : level === 2 ? "Klammere x aus f_t′ aus. Wann sind die beiden Faktoren bei verschiedenen x gleich 0?" : "Klammere 2x aus f_t′ aus. Wann hat die Klammer zwei Lösungen, die sich von 0 unterscheiden?",
    [
      wl("Nullstellen von f_t′", "Extrempunkte sind Nullstellen von f_t′ mit Vorzeichenwechsel. Die Anzahl hängt von t ab.", undefined, [`f_t′(x) = ${fam.dTxt} = 0`]),
      wl("Zahl prüfen", `Setze eine Zahl für t ein und löse f_t′(x) = 0. Mit t = ${fm(ex[0])} gibt es ${level === 3 ? "drei" : "zwei"} Stellen, an denen f_t′ das Vorzeichen wechselt.`),
    ]);

  const s4 = S(level === 2 ? "Für welches t hat f_t keinen Extrempunkt?" : level === 3 ? "Gib eine Zahl t an, für die f_t genau einen Extrempunkt hat." : "Gib eine Zahl t an, für die f_t keinen Extrempunkt hat.",
    [line("Es ist t = ", level === 2 ? num(0, [mr(1, "Mit diesem t sind die beiden Nullstellen von f_t′ verschieden. Es gibt zwei Extrempunkte.", 1)], { width: 3, signed: true }) : mkGap(noExt, "x <= 0", undefined, noMsg), ".")],
    level === 1 ? "Wann hat 3x² − t = 0 keine Lösung?" : level === 2 ? "Wann hat f_t′ nur eine Nullstelle?" : "Wann hat die Klammer 2x² − t keine Nullstelle?",
    level === 1 ? "Für negative t ist 3x² − t immer positiv. Was heißt das für das Vorzeichen von f_t′?" : level === 2 ? "Setze t in die zweite Nullstelle von f_t′ ein. Für welches t ist sie gleich der ersten?" : "Für negative t hat 2x² − t nur positive Werte.",
    [wl("Ergebnis", level === 1 ? "Für t < 0 ist f_t′ immer positiv, der Graph steigt immer. Auch für t = 0 gibt es keinen Vorzeichenwechsel von f_t′." : level === 2 ? "Für t = 0 ist f_t(x) = x³, und f_t′ = 3x² wechselt nie das Vorzeichen." : "Für t < 0 hat f_t′ nur die Nullstelle x = 0. Dort liegt der einzige Extrempunkt.")]);

  const reason = level === 1
    ? pickOne(rng, "Für t ≤ 0 hat f_t′ keine Nullstelle mit Vorzeichenwechsel.", [["Für t ≤ 0 hat f_t′ keine Nullstelle, deshalb gibt es keinen Extrempunkt.", "Bei t = 0 hat f_t′ = 3x² die Nullstelle x = 0. Entscheidend ist der fehlende Vorzeichenwechsel."],
      ["Für t ≤ 0 ist f_t′ negativ, deshalb fällt der Graph.", "Für t ≤ 0 ist 3x² − t nie negativ: f_t steigt oder hat nur eine waagerechte Stelle."]], 3)
    : level === 2
      ? pickOne(rng, "Für t = 0 ist f_t′ = 3x² und wechselt nie das Vorzeichen.", [["Für t = 0 hat f_t′ keine Nullstelle.", "Bei t = 0 hat f_t′ = 3x² die Nullstelle x = 0. Es fehlt der Vorzeichenwechsel."],
      ["Bei t = 0 fallen die zwei Extrempunkte zusammen und heben sich dann gegenseitig auf.", "Bei t = 0 gibt es keinen einzigen Extrempunkt, weil f_t′ nicht das Vorzeichen wechselt."]], 3)
      : pickOne(rng, "Für t < 0 hat f_t′ nur die Nullstelle x = 0, also gibt es genau einen Extrempunkt.", [["Für t < 0 hat f_t′ drei Nullstellen, also gibt es wie sonst auch drei Extrempunkte der Schar.", "Drei Nullstellen gibt es nur für t > 0. Für t < 0 hat die Klammer keine Nullstelle."],
      ["Für t < 0 hat f_t′ keine Nullstelle, also gibt es keinen Extrempunkt.", "Die Gleichung hat immer die Lösung x = 0. Dort liegt ein Extrempunkt."]], 3);
  const s5 = S("Warum gibt es für diese Zahl t " + (level === 3 ? "nur einen" : "keinen") + " Extrempunkt?", [reason],
    "Was muss f_t′ an einer Extremstelle tun? Prüfe das für die gefundene Zahl t.",
    "Setze die Zahl, die du gefunden hast, in f_t′ ein und untersuche, wo und ob f_t′ das Vorzeichen wechselt.",
    [wl("Begründung", level === 1 ? "Ein Extrempunkt braucht eine Nullstelle von f_t′ mit Vorzeichenwechsel. Für t ≤ 0 gibt es sie nicht." : level === 2 ? "Bei t = 0 ist f_t′ = 3x² und wechselt das Vorzeichen nicht." : "Für t < 0 bleibt als Nullstelle von f_t′ nur x = 0 mit Vorzeichenwechsel.")]);
  // alle t: erst hier muss die Bedingung an t selbst erkannt werden (zwei passende Zahlen allein lassen sich raten)
  const allOpts: [string, string][] = level === 2
    ? [["Nur für t > 0.", "Prüfe auch eine negative Zahl für t. Wie viele Nullstellen mit Vorzeichenwechsel hat f_t′ dann?"],
      ["Für alle t ≥ 0.", "Prüfe t = 0 und eine negative Zahl für t. Wechselt f_t′ so oft das Vorzeichen?"],
      ["Für jede Zahl t.", "Liegen die beiden Nullstellen von f_t′ wirklich immer an verschiedenen Stellen? Prüfe t = 0."]]
    : [["Für alle t ≥ 0.", "Prüfe t = 0 genau. Wie viele Lösungen hat f_t′(x) = 0 dann, und wechselt f_t′ dort das Vorzeichen?"],
      ["Für alle t ≠ 0.", "Prüfe eine negative Zahl für t. Welche Lösungen hat f_t′(x) = 0 dann?"],
      ["Für jede Zahl t.", "Prüfe eine negative Zahl für t. Welche Lösungen hat f_t′(x) = 0 dann?"]];
  const sAll = S(`Für welche Zahlen t insgesamt hat f_t ${level === 3 ? "genau drei" : "genau zwei"} Extrempunkte?`,
    [pickOne(rng, level === 2 ? "Für alle t ≠ 0." : "Nur für t > 0.", allOpts, 1)],
    "Sieh dir die Gleichung f_t′(x) = 0 an. Was passiert bei positiven t, bei t = 0 und bei negativen t?",
    "Setze nacheinander eine positive Zahl, die 0 und eine negative Zahl für t ein. Zähle jeweils die Stellen mit Vorzeichenwechsel.",
    [
      wl("Nullstellen von f_t′", "Gezählt werden die Nullstellen von f_t′ mit Vorzeichenwechsel.", undefined, [`f_t′(x) = ${fam.dTxt} = 0`]),
      wl("Bedingung an t", level === 1 ? `x² = ${m === 3 ? "t" : "t/3"} hat zwei Lösungen, wenn t > 0 ist.` : level === 2 ? `Die Lösungen sind x = 0 und x = ${ms === 1 ? "−" : ""}2t/3. Sie sind verschieden, wenn t ungleich 0 ist.` : `Die Lösungen sind x = 0 und x² = ${m === 2 ? "t" : "t/2"}. Das gibt zwei weitere Lösungen, wenn t > 0 ist.`, undefined, [level === 2 ? "t ≠ 0" : "t > 0"]),
    ]);
  const fixText = (t: string): string => t.replace(/2x² − t/g, `2x² − ${mc}t`).replace(/3x² − t/g, `3x² − ${mc}t`).replace(/x² = t\/2/g, `x² = ${mc}t/2`).replace(/x² = t\/3/g, `x² = ${mc}t/3`);
  const deep = (x: unknown): unknown => (typeof x === "string" ? fixText(x) : Array.isArray(x) ? x.map(deep) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x as Record<string, unknown>).map(([k, v]) => [k, k === "answer" || k === "term" || k === "accept" ? v : deep(v)])) : x);
  return deep({ intro, steps: [s1, s2, s3, sAll, s4, s5] }) as { intro: typeof intro; steps: typeof s1[] };
}

// ===========================================================================
// knobel-qschar-ortskurve [eA]: Alle Hochpunkte auf einer Kurve

function ortskurve(level: Level, rng: Rng) {
  // f_t(x) = −a x² + 2 a p t x + q t + r, Hochpunkt H_t(p t | a p² t² + q t + r), Ortskurve y = a x² + (q/p) x + r
  const a = level === 1 ? pick(rng, [1, 2, 3]) : pick(rng, [1, 2]);
  const p = level === 3 ? pick(rng, [2, 3, 4]) : pick(rng, [2, 3]);
  const q1 = level === 1 ? 0 : level === 2 ? pick(rng, [1, 2, 3, -1, -2]) : pick(rng, [1, 2, -1, -2]);
  const r = level === 1 ? pick(rng, [0, 1, 2, 3, -1, -2]) : level === 2 ? 0 : pick(rng, [1, 2, -1, -2]);
  const q = q1 * p;
  const coef = (v: number) => (Math.abs(v) === 1 ? "" : String(Math.abs(v)));
  const term = (v: number, body: string) => (v === 0 ? "" : `${v < 0 ? "-" : "+"}${coef(v)}${body}`);
  const strip = (t: string) => t.replace(/^\+/, "");
  const fTexStr = strip(`-${coef(a)}x^{2}${term(2 * a * p, "t\\,x")}${term(q, "t")}${r === 0 ? "" : `${r < 0 ? "-" : "+"}${Math.abs(r)}`}`);
  const xH = `${coef(p)}t`;
  const yHexpr = strip(`${coef(a * p * p)}t^2${term(q, "t")}${r === 0 ? "" : `${r < 0 ? "-" : "+"}${Math.abs(r)}`}`);
  const ortsX = strip(`${coef(a)}x^2${term(q1, "x")}${r === 0 ? "" : `${r < 0 ? "-" : "+"}${Math.abs(r)}`}`);
  const intro = [text(`Gegeben ist die Funktionenschar $f_t(x) = ${fTexStr}$. Jede Funktion der Schar hat einen Hochpunkt $H_t$. Alle diese Hochpunkte liegen auf einer gemeinsamen Kurve.`)];
  const s1 = S("Bestimme die x-Koordinate des Hochpunkts H_t. Sie hängt von t ab.",
    [text("x_H = ", tf(xH, { vars: ["t"], mistakes: [
      { term: `${2 * a * p}t`, message: "Das ist der Koeffizient von x, nicht die Nullstelle der Ableitung. Setze f_t′(x) = 0 und löse nach x auf.", why: "Die x-Koordinate des Hochpunkts folgt aus f_t′(x) = 0.", next: "Leite f_t nach x ab, setze gleich 0 und löse nach x auf.", row: 1 },
      ...(p === 1 ? [] : [{ term: "t", message: "Prüfe, ob du bei der Ableitung die Zahl vor t richtig mitgenommen hast. Setze f_t′(x) = 0 und löse nach x auf.", why: "Die Zahl vor t gehört zur x-Koordinate.", next: "Teile bei der Lösung der Gleichung durch die Zahl vor x.", row: 1 }]),
    ] }))],
    "Der Hochpunkt liegt dort, wo die Ableitung f_t′ den Wert 0 hat. Leite nach x ab, t ist eine feste Zahl.",
    `Die Ableitung ist f_t′(x) = ${fm(-2 * a)}x + ${fm(2 * a * p)}t. Setze sie gleich 0 und löse nach x auf.`,
    [
      wl("Ableitung", "Beim Ableiten nach x ist t eine feste Zahl.", undefined, [`f_t′(x) = ${show(`-${2 * a}x+${2 * a * p}t`)}`]),
      wl("Nullstelle", "Setze f_t′(x) = 0 und löse nach x auf.", undefined, [`x = ${show(xH)}`]),
      wl("Hochpunkt", "Die zweite Ableitung ist negativ, deshalb ist es ein Hochpunkt."),
    ]);
  const s2 = S("Bestimme die y-Koordinate des Hochpunkts H_t, indem du x_H in f_t einsetzt.",
    [text("y_H = ", tf(yHexpr, { vars: ["t"], powers: true, mistakes: [
      ...(q !== 0 || r !== 0 ? [{ term: `${coef(a * p * p)}t^2`, message: "Dabei fehlt ein Glied, das nur in f_t steht und nicht von x abhängt.", why: "Beim Einsetzen bleiben solche Glieder stehen.", next: "Setze x_H in jedes Glied von f_t ein und schreibe die übrigen Glieder dazu.", row: 0 }] : []),
    ] }))],
    "Setze für x den Term aus Schritt 1 in f_t ein. Fasse gleichartige Glieder zusammen.",
    q === 0 && r === 0 ? "Beide Glieder mit x ergeben zusammen ein Glied mit t². Fasse sie zusammen." : "Die Glieder mit x ergeben zusammen ein Glied mit t². Die Glieder ohne x stehen schon da und bleiben stehen.",
    [wl("Einsetzen", `Setze x = ${show(xH)} in f_t ein.`, undefined, [`f_t(${show(xH)}) = ${show(yHexpr)}`])]);
  const s3 = S("Auf welcher Kurve liegen alle Hochpunkte? Gib die Gleichung der Ortskurve an. Sie darf kein t mehr enthalten.",
    [text("y = ", tf(ortsX, { vars: ["x"], powers: true, mistakes: [
      ...(p !== 1 ? [{ term: yHexpr.replace(/t/g, "x"), message: "Hier hast du t einfach durch x ersetzt. Zuerst muss t aus x_H berechnet werden: Aus x_H = " + show(xH) + " folgt t.", why: "Die Ortskurve entsteht, wenn t aus x_H berechnet und in y_H eingesetzt wird.", next: "Löse x = " + show(xH) + " nach t auf und setze in y_H ein.", row: 0 }] : []),
    ] }))],
    "Löse die Gleichung für x_H nach t auf. Setze diesen Ausdruck für t in y_H ein.",
    "Löse die Gleichung für x_H nach t auf. In welchen Term setzt du das Ergebnis ein, und was bleibt dann übrig?",
    [
      wl("t eliminieren", `Aus x = ${show(xH)} folgt t = ${p === 1 ? "x" : `x/${p}`}.`),
      wl("Einsetzen", "Setze diesen Ausdruck für t in y_H ein. Dann steht dort nur noch x.", undefined, [`y = ${show(ortsX)}`]),
    ]);
  const s4 = S("Warum ist das die Ortskurve der Hochpunkte?",
    [pickOne(rng, "Für jedes t liegt H_t auf dieser Kurve: Seine Koordinaten erfüllen die Gleichung.", [["Die Kurve ist der Graph von f_t für ein festes t, zum Beispiel t = 2, und trägt alle Hochpunkte.", "Die Ortskurve ist ein eigener Graph, nicht der Graph einer einzelnen Funktion der Schar."],
      ["H_t liegt nur für t > 0 auf der Kurve.", "Die Rechnung gilt für jedes t, auch für negative."],
      ["Die Kurve geht durch die Nullstellen aller Funktionen der Schar.", "Die Ortskurve verbindet die Hochpunkte, nicht die Nullstellen."]], 2)],
    "Was heißt es, dass ein Punkt auf einer Kurve liegt?",
    "Setze die Koordinaten von H_t für beliebiges t in die Gleichung der Kurve ein. Was kommt heraus?",
    [wl("Probe", `Mit x = ${show(xH)} gilt ${show(ortsX)} = ${show(yHexpr)}, also stimmt y_H. Das gilt für jedes t.`)]);
  return { intro, steps: [s1, s2, s3, s4] };
}

// ===========================================================================
// knobel-qschar-residuen: Ist die Gerade ein gutes Modell?

function lsLine(xs: number[], ys: number[]): { m: number; b: number } {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
  const m = xs.reduce((s, v, i) => s + (v - mx) * (ys[i] - my), 0) / xs.reduce((s, v) => s + (v - mx) ** 2, 0);
  return { m, b: my - m * mx };
}

function residuen(level: Level, rng: Rng) {
  const n = level === 1 ? 6 : 7;
  const xs = Array.from({ length: n }, (_, i) => i + 1);
  const systematic = level === 1 ? rng() < 0.75 : coinR(rng);
  const data = retry(() => {
    const m0 = pick(rng, [0.5, 1, 1.5, 2, 2.5]);
    const b0 = pick(rng, [2, 3, 4, 5]);
    const sc = coinR(rng) ? 1 : -1;
    const ys = xs.map((x) => {
      const lin = m0 * x + b0;
      if (systematic) {
        const mid = (n + 1) / 2;
        const curv = (level === 3 ? 0.18 : 0.25) * ((x - mid) ** 2);
        return rq(Math.round((lin + sc * curv + (level === 3 ? randInt(rng, -1, 1) * 0.1 : 0)) * 10) / 10);
      }
      return rq(Math.round((lin + pick(rng, [-0.6, -0.4, -0.3, -0.2, 0.2, 0.3, 0.4, 0.6])) * 10) / 10);
    });
    const { m, b } = lsLine(xs, ys);
    const mR = rq(Math.round(m * 100) / 100), bR = rq(Math.round(b * 100) / 100);
    const res = xs.map((x, i) => rq(ys[i] - (mR * x + bR)));
    const signs = res.map((r) => (r > 0.004 ? 1 : r < -0.004 ? -1 : 0));
    if (signs.some((s) => s === 0)) return null;
    const changes = signs.slice(1).filter((s, i) => s !== signs[i]).length;
    if (systematic && !(changes <= 2)) return null;
    if (!systematic && changes < 3) return null;
    if (res.some((r) => Math.abs(r) > 9)) return null;
    if (Math.abs(res.reduce((s, r) => s + r, 0)) > 0.2) return null;
    return { ys, m: mR, b: bR, res, signs, changes };
  });
  const { ys, m, b, res, signs, changes } = data;
  const lineTxt = `y = ${m === 1 ? "" : fm(m)}x ${b < 0 ? "−" : "+"} ${fm(Math.abs(b))}`;
  const table = tab(["x", ...xs.map(String)], [["y", ...ys.map((v) => fm(v))]]);
  const intro = [text(`Zu einer Messreihe wurde die Regressionsgerade ${lineTxt} berechnet (gerundet). Die Tabelle zeigt die Messwerte.`), table];
  const gaps = xs.map((x, i) => line(`x = ${x}: `, N(res[i], [mr(-res[i], "Prüfe das Vorzeichen. Die Abweichung ist Messwert minus Wert der Geraden.", 0)].filter((v) => v.value !== res[i]), { width: 5 })));
  const s1 = S("Berechne für jeden Messpunkt die Abweichung: Messwert minus Wert der Geraden an derselben Stelle.", gaps,
    "Setze die x-Werte in die Geradengleichung ein und ziehe das Ergebnis vom Messwert ab. Beginne mit x = 1.",
    "Setze x = 1 in die Geradengleichung ein. Wie bekommst du daraus die Abweichung zum Messwert?",
    [
      wl("Abweichung", "Die Abweichung (das Residuum) ist Messwert minus Wert der Geraden. Positiv heißt: Der Messwert liegt über der Geraden."),
      wl("Rechnung", "Für jeden Punkt:", undefined, xs.map((x, i) => `x = ${x}: ${fm(ys[i])} − ${fm(rq(m * x + b))} = ${fm(res[i])}`)),
    ]);
  const pattern = signs.map((v) => (v > 0 ? "+" : "−")).join(" ");
  const optMuster = signs[0] > 0 && signs[signs.length - 1] > 0 ? "Die Vorzeichen bilden ein Muster: erst positiv, dann negativ, dann wieder positiv." : "Die Vorzeichen bilden ein Muster: erst negativ, dann positiv, dann wieder negativ.";
  const optMuster2 = signs[0] > 0 && signs[signs.length - 1] > 0 ? "Die Vorzeichen bilden ein Muster: erst negativ, dann positiv, dann wieder negativ." : "Die Vorzeichen bilden ein Muster: erst positiv, dann negativ, dann wieder positiv.";
  const optRandom = "Die Vorzeichen wechseln unregelmäßig hin und her, ohne dass ein Muster zu erkennen ist.";
  const optAll = "Alle Abweichungen haben dasselbe Vorzeichen, die Gerade liegt also ganz auf einer Seite.";
  const right = changes <= 2 ? optMuster : optRandom;
  const s2 = S("Wie verhalten sich die Vorzeichen der Abweichungen von links nach rechts?",
    [pickOne(rng, right, [
      [changes <= 2 ? optRandom : optMuster, changes <= 2 ? `Die Vorzeichen von links nach rechts sind ${pattern}. Das sieht nicht unregelmäßig aus.` : `Die Vorzeichen von links nach rechts sind ${pattern}. Das hat kein einfaches Muster.`],
      [changes <= 2 ? optMuster2 : optAll, changes <= 2 ? `Schau noch einmal auf die Vorzeichen am Rand und in der Mitte: ${pattern}.` : `Die Abweichungen haben verschiedene Vorzeichen: ${pattern}.`],
      [optAll, `Die Summe der Abweichungen einer Regressionsgeraden ist etwa 0. Deshalb haben nicht alle dasselbe Vorzeichen: ${pattern}.`],
    ], 1)],
    "Schreibe dir nur die Vorzeichen der Abweichungen in einer Reihe auf. Was fällt auf?",
    "Wechseln die Vorzeichen oft hin und her oder nur ein- bis zweimal?",
    [wl("Vorzeichen", `Von links nach rechts: ${pattern}.`)]);
  const good = changes > 2;
  const A = "Ja. Die Abweichungen streuen unregelmäßig um 0, eine Krümmung der Daten ist nicht zu erkennen.";
  const B = "Nein. Die Abweichungen folgen einem Muster: Die Daten sind gekrümmt, die Gerade passt schlecht.";
  const C = "Ja. Die Abweichungen sind klein, deshalb passt die Gerade gut, auch wenn die Vorzeichen ein Muster haben.";
  const D = "Nein. Die Summe der Abweichungen ist nicht genau 0, deshalb ist diese Gerade für die Daten ungeeignet.";
  const s3 = S("Ist die Gerade ein gutes Modell für diese Messreihe?",
    [pickOne(rng, good ? A : B, good
      ? [[B, "Die Vorzeichen haben kein Muster. Eine Krümmung zeigen sie nicht."], [C, "Hier haben die Vorzeichen kein Muster. Entscheidend ist aber das Muster, nicht die Größe."], [D, "Ein paar kleine Abweichungen gibt es immer. Die Summe ist bei einer Regressionsgeraden etwa 0."]]
      : [[A, "Die Vorzeichen folgen einem Muster. Streuen die Abweichungen wirklich zufällig?"], [C, "Auch kleine Abweichungen können ein Muster haben. Das Muster zeigt, dass ein anderer Funktionstyp besser passt."], [D, "Die Summe der Abweichungen ist bei jeder Regressionsgeraden etwa 0, auch bei ungeeigneten. Das Muster entscheidet."]], 2)],
    "Bei einem guten Modell streuen die Abweichungen zufällig. Was ist bei einem schlechten Modell anders?",
    "Wie passen die Vorzeichen aus Schritt 2 dazu?",
    [wl("Beurteilung", good ? "Die Abweichungen wechseln unregelmäßig das Vorzeichen. Es ist keine Krümmung erkennbar. Die Gerade passt." : "Die Abweichungen haben ein Muster. Das zeigt, dass die Daten gekrümmt sind und die Gerade systematisch danebenliegt.")]);
  return { intro, steps: [s1, s2, s3] };
}
const coinR = (rng: Rng) => rng() < 0.5;

export const knobelK12ScharenBlocks: BlockDef[] = [
  blk("knobel-qschar-knick", knick as never),
  blk("knobel-qschar-extrema", extrema as never),
  blk("knobel-qschar-ortskurve", ortskurve as never),
  blk("knobel-qschar-residuen", residuen as never),
];

