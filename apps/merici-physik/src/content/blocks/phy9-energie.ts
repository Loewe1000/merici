// Physik Jahrgang 9, Kapitel 1 „Energieübertragung quantitativ“ nach KATALOG-JG09-10.md.
// Die Zahlen rechnen die Formate (ggfra, einheitUmrechnen, messreihe, steigungFlaeche, schaetzen), nicht der Generator.
// Hausbegriffe: „Höhenenergie“, „Bewegungsenergie“, „thermische Energie“; nie „Wärmeenergie“, nie „verbraucht“.
import type { BlockDef, Content, EnergyForm, Level, Rng, SankeyBild, Step } from "../types";
import { einheitUmrechnen, schaetzen, einheitenCheck } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { steigungFlaeche } from "../physik/steigungFlaeche";
import { between, block, deutsch, F, fragen, G, pick, rechne, rund, sample, schritt, shuffled, wahl, zahlFeld, zg, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";
import { koerbe, type KorbKarte } from "./phy5-kit";
import { ordnen, selectGap, tabelle, zahlGap, zuordnen } from "../physik/formatkit";
import { einheitTex, gleichungMath } from "../physik/formelLatex";

/** falsche Option mit Grund */
const WG = (text: string, grund: string) => ({ text, grund });

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const aufg = (a: { intro: Content[]; steps: Step[]; context?: string }): Gen => ({ intro: a.intro, steps: a.steps, ...(a.context ? { context: a.context } : {}) });
const zahl = (n: number, stellen = 3) => deutsch(n, stellen);
/** Geldbetrag mit zwei Nachkommastellen */
const euro = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;

/** typische falsche Formel für den Produkt- oder Quotientenfehler */
const vertauscht = (gleichung: string, grund: string) => ({ gleichung, grund });

/** Formel im Klartext, den gleichungTex (plainToLatex) versteht: · statt \cdot, : statt /, sqrt statt \sqrt. */
const plainFormel = (t: string) => t
  .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1) : ($2)")
  .replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)")
  .replace(/_\{([^{}]*)\}/g, "_$1")
  .replace(/\\cdot\s*/g, "·")
  .replace(/\s*\/\s*/g, " : ");

/** F mit Klartext-Formeln (Anzeige) und Tastatur-Term (rechts). */
const F9 = (
  gleichung: string,
  rechts: string,
  symbols: string[],
  falsche: Parameters<typeof F>[3],
  umgestellt?: string,
  hinweis?: string,
) : ReturnType<typeof F> => F(plainFormel(gleichung), rechts, symbols, falsche.map((f) => (typeof f === "string" ? plainFormel(f) : { ...f, gleichung: plainFormel(f.gleichung) })), umgestellt, hinweis);

/** Genus aus dem unbestimmten Artikel: „eine“ weiblich, „einen“ männlich, „ein“ männlich, außer das Wort ist sächlich */
const SAECHLICH = ["Buch", "Paket", "Holzbrett", "Möbelstück", "Regal", "Podest", "Auto", "Motorrad", "Handrührgerät", "Aquarium"];
function genus(wer: string): "m" | "f" | "n" {
  const [artikel = "", ...rest] = wer.split(" ");
  if (artikel === "eine") return "f";
  return artikel !== "einen" && SAECHLICH.includes(rest.join(" ")) ? "n" : "m";
}
/** „einen Koffer“ als Subjekt: „ein Koffer“ */
const nominativ = (wer: string) => wer.replace(/^einen /, "ein ");
/** „er“, „sie“, „es“ */
const pronomen = (wer: string) => ({ m: "er", f: "sie", n: "es" })[genus(wer)];
const G_TEXT = "$g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$";

type Fehlerwert = [wert: number, frage: string];

/** nur Fehlerwerte, die endlich, positiv, voneinander verschieden und deutlich (mehr als die Toleranz) von der Lösung entfernt sind */
const echteFehler = (loesung: number, liste: readonly Fehlerwert[]) => {
  const gesehen: number[] = [loesung];
  return liste.flatMap(([w, message]) => {
    const value = Number(w.toPrecision(3));
    if (!Number.isFinite(value) || value <= 0 || gesehen.some((g) => Math.abs(value - g) <= 0.03 * Math.abs(g))) return [];
    gesehen.push(value);
    return [{ value, message }];
  });
};

/**
 * Rechenschema mit Rückmeldungen zum Ergebnisfeld. Ab Stufe 2 entfällt die Formelauswahl (samt Zeile „Formel“ im Merkkasten):
 * Die Formel gehört zum Denken, der Lösungsweg nennt sie.
 */
function rechneF(r: Parameters<typeof rechne>[0], stufe: Level, rng: Rng, fehler: readonly Fehlerwert[], ohneFormelwahl = false): Gen {
  const basis = rechne(r, stufe, rng);
  const formel = gleichungMath(r.formel.gleichung, r.formel.symbols);
  const steps = basis.steps
    .filter((st) => !(ohneFormelwahl && st.instruction.startsWith("Welche Formel verbindet")))
    .map((st): Step => {
      const content = !ohneFormelwahl ? st.content : st.content.flatMap((c): Content[] => {
        if (c.t !== "table" || !c.rowHeads) return [c];
        const rows = c.rows.filter((row) => row[0]?.[0] !== "Formel");
        return rows.length >= 2 ? [{ ...c, rows }] : [];
      });
      if (!/^(Setze die Zahlen ein|Rechne aus)/.test(st.instruction)) return { ...st, content };
      return {
        ...st,
        explanation: `${formel}\n${st.explanation}`,
        content: content.map((c) => (c.t === "groesse" ? { ...c, draw: { ...c.draw, fehler: echteFehler(c.draw.answer, fehler) } } : c)),
      };
    });
  return { ...basis, steps };
}

// ---------------------------------------------------------------------------
// 1.1 Höhen- und Bewegungsenergie

const HEBEN = [
  { wer: "eine Kiste", m: 12, h: 1.8, hs: [1.2, 1.5, 1.8, 2.4] },
  { wer: "ein Buch", m: 1.2, h: 2.0, hs: [1.6, 1.8, 2.0, 2.2] },
  { wer: "ein Wassereimer", m: 8, h: 1.5, hs: [1.0, 1.2, 1.5, 1.8] },
  { wer: "ein Stein", m: 20, h: 2.5, hs: [1.5, 2.0, 2.5, 3.0] },
  { wer: "eine Tasche", m: 6, h: 1.2, hs: [0.8, 1.2, 1.5, 1.8] },
  { wer: "ein Paket", m: 15, h: 1.5, hs: [0.9, 1.2, 1.5, 1.8] },
  { wer: "ein Holzbrett", m: 4, h: 2.5, hs: [1.5, 2.0, 2.5, 3.0] },
  { wer: "ein Kanister", m: 10, h: 1.8, hs: [1.2, 1.5, 1.8, 2.2] },
  { wer: "ein Rucksack", m: 5, h: 1.4, hs: [1.1, 1.4, 1.7, 2.0] },
  { wer: "ein Werkzeugkoffer", m: 14, h: 1.2, hs: [0.8, 1.2, 1.6, 2.0] },
  { wer: "eine Getränkekiste", m: 16, h: 1.4, hs: [0.9, 1.1, 1.4, 1.7] },
  { wer: "ein Farbeimer", m: 11, h: 1.6, hs: [1.0, 1.3, 1.6, 2.0] },
  { wer: "ein Blumentopf", m: 7, h: 1.5, hs: [0.8, 1.2, 1.5, 1.8] },
  { wer: "ein Hocker", m: 3.5, h: 1.6, hs: [1.2, 1.6, 2.0, 2.2] },
  { wer: "ein Medizinball", m: 3, h: 2.0, hs: [1.5, 1.8, 2.0, 2.5] },
  { wer: "ein Umzugskarton", m: 18, h: 1.4, hs: [0.7, 1.0, 1.4, 1.8] },
  { wer: "ein Zementsack", m: 25, h: 1.0, hs: [0.6, 0.8, 1.0, 1.2] },
  { wer: "eine Hantel", m: 9, h: 1.2, hs: [0.8, 1.0, 1.2, 1.5] },
  { wer: "ein Reisekoffer", m: 22, h: 1.2, hs: [0.7, 0.9, 1.2, 1.5] },
  { wer: "ein Holzbalken", m: 13, h: 1.8, hs: [1.2, 1.5, 1.8, 2.4] },
];

const rund3 = (n: number) => Number(n.toPrecision(3));

/** Lasten für Stufe 3: Energie im kJ-Bereich */
const LASTEN = [
  { wer: "eine Palette mit Steinen", ms: [400, 600, 800], hs: [3, 6, 9, 12] },
  { wer: "ein Aufzugkorb", ms: [500, 700, 900], hs: [6, 9, 12, 18] },
  { wer: "ein Betonkübel", ms: [800, 1200, 1500], hs: [5, 10, 15, 20] },
  { wer: "ein Stahlträger", ms: [250, 350, 450], hs: [4, 8, 12, 16] },
  { wer: "eine Holzkiste am Kran", ms: [150, 200, 300], hs: [6, 8, 10, 14] },
];

function hoehenenergieBerechnen(level: Level, rng: Rng): Gen {
  const item = pick(rng, HEBEN);
  const h = pick(rng, item.hs);
  const s = { wer: item.wer, m: item.m, h };
  if (level === 1) {
    return rechneF({
      kontext: `hoehenenergie 1 ${s.wer} ${s.m} ${s.h}`,
      aufgabe: `${cap(s.wer)} wird ${zahl(s.h)} m hoch gehoben. Die Masse beträgt ${zahl(s.m)} kg, $g = 10\\,\\mathsf{\\frac{N}{kg}}$. Wie viel Höhenenergie bekommt ${pronomen(s.wer)}?`,
      gegeben: [G("m", "Masse", s.m, "kg"), G("g", "Ortsfaktor", 10, "N/kg"), G("h", "Höhe", s.h, "m")],
      gesucht: ["E", "Höhenenergie", "J"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("E = m \\cdot g / h", "Die Höhe steht im Zähler, nicht im Nenner."),
        vertauscht("E = g \\cdot h / m", "Die Masse steht im Zähler, nicht im Nenner."),
      ], undefined, "Du suchst die Energie, die beim Heben dazukommt."),
      antwort: "Die Höhenenergie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
      tipp: `Mit welcher Kraft hebst du ${zahl(s.m)} kg, und wie weit geht es nach oben?`,
    }, level, rng, [
      [s.m * s.h, "Du hast die Masse mal die Höhe gerechnet. Welche Kraft zieht an dieser Masse?"],
      [s.m * 10, "Das ist die Gewichtskraft. Wie weit wird gehoben?"],
      [(s.m * 10) / s.h, "Wird die Höhenenergie kleiner, wenn höher gehoben wird?"],
    ]);
  }
  if (level === 2) {
    // erst in die SI-Einheiten umrechnen, dann rechnet das Schema mit kg und m
    const basis = rechneF({
      kontext: `hoehenenergie 2 ${s.wer} ${s.m} ${s.h}`,
      aufgabe: `${cap(s.wer)} mit ${zahl(s.m * 1000)} g wird ${zahl(s.h * 100)} cm hoch gehoben. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Wie groß ist die Höhenenergie?`,
      gegeben: [G("m", "Masse", s.m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe", s.h, "m")],
      gesucht: ["E", "Höhenenergie", "J"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("E = m \\cdot g / h", "Die Höhe steht im Zähler."),
        vertauscht("E = m / (g \\cdot h)", "Wird die Energie größer oder kleiner, wenn die Höhe wächst?"),
      ], undefined, "Die Höhenenergie wächst mit der Masse, dem Ortsfaktor und der Höhe."),
      antwort: "Die Höhenenergie beträgt {wert}.",
      zusammen: true,
      tipp: `Hast du ${zahl(s.m)} kg und ${zahl(s.h)} m eingesetzt, und wie groß ist der Ortsfaktor?`,
    }, level, rng, [
      [s.m * s.h, "Der Ortsfaktor fehlt. Welche Kraft zieht an der Masse?"],
      [s.m * 10 * s.h, "Du hast mit 10 gerechnet. Welcher Ortsfaktor steht in der Aufgabe?"],
      [s.m * 1000 * 9.81 * s.h, "Du hast die Masse in Gramm eingesetzt. Wie viele Kilogramm sind das?"],
      [s.m * 9.81 * s.h * 100, "Du hast die Höhe in Zentimetern eingesetzt. Wie viele Meter sind das?"],
    ], true);
    const um = schritt("Rechne zuerst in Kilogramm und Meter um.", [{ t: "text", parts: ["$m$ = ", zahlGap(s.m, { unit: "kg", fehler: [{ wert: s.m * 1000, frage: "Das ist noch der Wert in Gramm. Wie viele Gramm ergeben ein Kilogramm?" }] }), ", $h$ = ", zahlGap(s.h, { unit: "m", fehler: [{ wert: s.h * 100, frage: "Das ist noch der Wert in Zentimetern. Wie viele Zentimeter ergeben einen Meter?" }] })] }],
      "1 kg sind 1000 g und 1 m sind 100 cm.", `${zahl(s.m * 1000)} g = ${zahl(s.m)} kg\n${zahl(s.h * 100)} cm = ${zahl(s.h)} m`);
    return { ...basis, steps: [um, ...basis.steps] };
  }
  // Stufe 3: große Lasten, Energie in kJ, nach Höhe oder Masse umstellen
  const last = pick(rng, LASTEN);
  const lm = pick(rng, last.ms);
  const lh = pick(rng, last.hs);
  const E_kJ = rund3((lm * 9.81 * lh) / 1000);
  const formelE = (gesucht: "h" | "m") => F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
    vertauscht("E = m \\cdot g / h", "Wird die Energie kleiner, wenn die Last höher gehoben wird?"),
    vertauscht("E = m \\cdot h / g", "Wird die Energie kleiner, wenn der Ortsfaktor größer ist?"),
    vertauscht("E = m + g + h", "Passen die Einheiten zusammen, wenn man Masse und Höhe addiert?"),
  ], gesucht === "h" ? "E/(m*g)" : "E/(g*h)", "Wächst die Höhenenergie mit der Masse, mit dem Ortsfaktor und mit der Höhe?");
  if (rng() < 0.5) {
    return rechneF({
      kontext: `hoehenenergie 3 m ${last.wer} ${lm} ${lh}`,
      aufgabe: `${cap(last.wer)} bekommt beim Heben ${zahl(E_kJ)} kJ Höhenenergie. Die Masse beträgt ${zahl(lm)} kg, $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Wie hoch wird ${pronomen(last.wer)} gehoben?`,
      gegeben: [G("E", "Höhenenergie", E_kJ, "kJ"), G("m", "Masse", lm, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg")],
      gesucht: ["h", "Höhe", "m"],
      formel: formelE("h"),
      antwort: "Die Höhe beträgt {wert}.",
      zusammen: true,
      tipp: `Wie viele Joule sind ${zahl(E_kJ)} kJ, und welche Kraft wirkt auf ${zahl(lm)} kg?`,
    }, level, rng, [
      [(E_kJ) / (lm * 9.81), "Du hast die Energie in Kilojoule eingesetzt. Wie viele Joule sind das?"],
      [(E_kJ * 1000) / lm, "Der Ortsfaktor fehlt. Durch welche Kraft musst du teilen?"],
      [E_kJ * 1000 * lm * 9.81, "Kommt bei Energie mal Masse eine Höhe heraus? Stelle noch einmal um."],
    ], true);
  }
  return rechneF({
    kontext: `hoehenenergie 3 h ${last.wer} ${lm} ${lh}`,
    aufgabe: `${cap(last.wer)} wird ${zahl(lh)} m hoch gehoben und bekommt dabei ${zahl(E_kJ)} kJ Höhenenergie. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Welche Masse hat ${pronomen(last.wer)}?`,
    gegeben: [G("E", "Höhenenergie", E_kJ, "kJ"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe", lh, "m")],
    gesucht: ["m", "Masse", "kg"],
    formel: formelE("m"),
    antwort: "Die Masse beträgt {wert}.",
    zusammen: true,
    tipp: `Wie viele Joule sind ${zahl(E_kJ)} kJ, und was bedeutet ${zahl(lh)} m in der Formel?`,
  }, level, rng, [
    [E_kJ / (9.81 * lh), "Du hast die Energie in Kilojoule eingesetzt. Wie viele Joule sind das?"],
    [(E_kJ * 1000) / lh, "Du hast nur durch die Höhe geteilt. Das Ergebnis ist eine Gewichtskraft. Wie wird daraus eine Masse?"],
    [(E_kJ * 1000 * 9.81) / lh, "Wird die Masse größer, wenn der Ortsfaktor größer ist?"],
  ], true);
}

const SCHIEBEN = [
  { wer: "eine Kiste", F: 45, ss: [1.5, 2.0, 2.5, 3.0] },
  { wer: "einen Einkaufswagen", F: 30, ss: [2.5, 4.0, 5.0, 6.0] },
  { wer: "ein Möbelstück", F: 120, ss: [1.0, 1.2, 1.5, 2.0] },
  { wer: "einen Koffer", F: 25, ss: [2.0, 3.5, 4.0, 5.0] },
  { wer: "einen Sack", F: 60, ss: [1.5, 2.0, 3.0, 4.0] },
  { wer: "ein Regal", F: 90, ss: [1.2, 1.8, 2.4, 3.0] },
  { wer: "eine Rollkiste", F: 35, ss: [3.0, 4.0, 5.0, 6.0] },
  { wer: "einen Tisch", F: 150, ss: [0.8, 1.2, 1.5, 2.0] },
  { wer: "einen Rollcontainer", F: 40, ss: [2.0, 3.0, 4.5, 6.0] },
  { wer: "eine Werkbank", F: 160, ss: [0.6, 1.0, 1.4, 1.8] },
  { wer: "einen Schlitten", F: 50, ss: [2.5, 4.0, 5.5, 7.0] },
  { wer: "einen Bürostuhl", F: 20, ss: [2.0, 3.0, 4.0, 5.0] },
  { wer: "eine Schubkarre", F: 70, ss: [3.0, 5.0, 8.0, 10.0] },
  { wer: "ein Podest", F: 110, ss: [1.0, 1.5, 2.0, 2.5] },
  { wer: "einen Kartonstapel", F: 65, ss: [1.8, 2.4, 3.2, 4.0] },
  { wer: "einen Werkstattwagen", F: 85, ss: [1.5, 2.5, 3.5, 4.5] },
];

/** Lasten an einer Seilwinde (Stufe 2) */
const WINDE = [
  { wer: "einen Eimer mit Mörtel", ms: [12, 18, 25], hs: [2, 3, 5] },
  { wer: "einen Sack Zement", ms: [25, 40], hs: [2, 4, 6] },
  { wer: "eine Kiste Werkzeug", ms: [15, 20, 30], hs: [1.5, 3, 4.5] },
  { wer: "einen Korb Dachziegel", ms: [30, 45, 60], hs: [3, 5, 7] },
  { wer: "ein Fass Farbe", ms: [22, 28, 35], hs: [2.5, 4, 5] },
  { wer: "ein Bündel Holzlatten", ms: [16, 24, 32], hs: [2, 3.5, 6] },
];

function verschiebearbeitBerechnen(level: Level, rng: Rng): Gen {
  if (level < 3) {
    if (level === 1) {
      const item = pick(rng, SCHIEBEN);
      const s_dist = pick(rng, item.ss);
      return rechneF({
        kontext: `verschiebearbeit 1 ${item.wer} ${item.F} ${s_dist}`,
        aufgabe: `${cap(nominativ(item.wer))} wird mit ${zahl(item.F)} N über ${zahl(s_dist)} m geschoben. Wie viel Energie wird dabei übertragen?`,
        gegeben: [G("F", "Kraft", item.F, "N"), G("s", "Weg", s_dist, "m")],
        gesucht: ["E", "Energie", "J"],
        formel: F9("E = F \\cdot s", "F*s", ["E", "F", "s"], [
          vertauscht("E = F / s", "Die Kraft ist der Quotient, nicht das Produkt."),
          vertauscht("E = s / F", "Der Weg ist der Quotient."),
        ], undefined, "Die Kraft wirkt in Wegrichtung."),
        antwort: "Die übertragene Energie beträgt {wert}.",
        antwortsatz: true,
        zusammen: true,
        tipp: `Wie viel Energie wären ${zahl(item.F)} N auf 1 m? Und auf ${zahl(s_dist)} m?`,
      }, level, rng, [
        [item.F / s_dist, "Wird bei längerem Weg weniger Energie übertragen?"],
        [item.F + s_dist, "Kraft und Weg haben verschiedene Einheiten. Darf man sie addieren?"],
        [s_dist / item.F, "Wird bei größerer Kraft weniger Energie übertragen?"],
      ]);
    }
    // Stufe 2: die Kraft folgt erst aus der Gewichtskraft
    const last = pick(rng, WINDE);
    const m = pick(rng, last.ms);
    const h = pick(rng, last.hs);
    const F_G = rund3(m * 9.81);
    const E = rund3(m * 9.81 * h);
    return {
      intro: [{ t: "text", parts: [`Eine Seilwinde zieht ${last.wer} (${zahl(m)} kg) gleichmäßig ${zahl(h)} m senkrecht nach oben. Rechne mit ${G_TEXT}.`] }],
      steps: [
        schritt("Mit welcher Kraft muss die Winde ziehen?", [zahlFeld(F_G, "N", { label: "$F =$", relTolerance: 0.01, fehler: [{ wert: m, frage: "Das ist die Masse in Kilogramm. Welche Kraft zieht die Erde an dieser Masse?" }, { wert: rund3(m / 9.81), frage: "Wird die Gewichtskraft bei größerem Ortsfaktor kleiner?" }] })],
          "Die Winde hält gerade die Gewichtskraft. Wie berechnet man sie aus der Masse?", `$F = m \\cdot g$\n${zahl(m)} kg · $9{,}81\\,\\mathsf{\\frac{N}{kg}}$ ${Math.abs(m * 9.81 - F_G) > 1e-9 ? "≈" : "="} ${zahl(F_G)} N`),
        schritt("Wie viel Energie überträgt die Winde beim Heben?", [zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.01, fehler: [{ wert: rund3(m * h), frage: "Du hast die Masse mal den Weg gerechnet. Welche Kraft wirkt hier längs des Weges?" }, { wert: rund3(F_G / h), frage: "Wird bei längerem Weg mehr oder weniger Energie übertragen?" }] })],
          "Welche Kraft wirkt, und wie weit wirkt sie in Zugrichtung?", `$\\Delta E = F \\cdot \\Delta s$\n${zahl(F_G)} N · ${zahl(h)} m ${Math.abs(F_G * h - E) > 1e-9 ? "≈" : "="} ${zahl(E)} J`),
      ],
      context: `verschiebearbeit 2 ${last.wer} ${m} ${h}`,
    };
  }
  // Stufe 3 (Katalog 1.1): Kraft schräg zum Weg, nur der Anteil in Wegrichtung zählt (qualitativ)
  const pool: Frage[] = [
    { frage: "Ein Kind zieht einen Schlitten an einem Seil, das schräg nach oben zeigt. Welcher Teil der Zugkraft überträgt Energie auf den Schlitten?", richtig: "Der Anteil in Fahrtrichtung.", falsch: [WG("Der Anteil nach oben.", "Hebt der Schlitten vom Boden ab? In welche Richtung bewegt er sich?"), WG("Die ganze Zugkraft im Seil.", "Ein Teil der Kraft zieht nach oben. Bewegt sich der Schlitten nach oben?")], hint: "In welche Richtung bewegt sich der Schlitten?", erklaerung: "Nur der Anteil der Zugkraft in Fahrtrichtung überträgt Energie. Der Anteil nach oben bewegt den Schlitten nicht." },
    { frage: "Ein Kellner trägt ein Tablett waagerecht durch den Raum. Wie viel Energie überträgt seine Haltekraft auf das Tablett?", richtig: "Keine, sie steht senkrecht zum Weg.", falsch: [WG("Haltekraft mal Laufstrecke.", "Die Haltekraft zeigt nach oben, der Weg geht waagerecht. Zeigen sie in dieselbe Richtung?"), WG("Viel, weil das Tablett schwer ist.", "Wird das Tablett höher oder schneller? Woran erkennt man übertragene Energie?")], hint: "Wird das Tablett beim Tragen höher?", erklaerung: "Die Haltekraft steht senkrecht zum Weg. Das Tablett wird weder höher noch schneller, es wird keine Energie übertragen." },
    { frage: "Ein Bollerwagen wird an einer Deichsel gezogen. Bei welcher Deichselstellung überträgt dieselbe Zugkraft am meisten Energie?", richtig: "Waagerecht in Fahrtrichtung.", falsch: [WG("Steil nach oben.", "Dann zieht die Kraft vor allem nach oben. Bewegt sich der Wagen nach oben?"), WG("Die Stellung spielt keine Rolle.", "Welcher Teil der Kraft zeigt bei steiler Deichsel noch in Fahrtrichtung?")], hint: "Welcher Teil der Kraft zeigt in Fahrtrichtung?", erklaerung: "Zieht man waagerecht, zeigt die ganze Kraft in Fahrtrichtung. Dann wird am meisten Energie übertragen." },
    { frage: "Ein Wanderer geht mit Rucksack über eine ebene Wiese. Gewinnt der Rucksack durch die Haltekraft Höhenenergie?", richtig: "Nein, seine Höhe bleibt gleich.", falsch: [WG("Ja, bei jedem Schritt etwas mehr.", "Die Wiese ist eben. Wird der Rucksack dabei höher?"), WG("Ja, wenn der Weg lang genug ist.", "Ändert sich die Höhe auf einem langen ebenen Weg?")], hint: "Wird der Rucksack auf ebenem Weg höher?", erklaerung: "Die Haltekraft zeigt nach oben, der Weg ist waagerecht. Die Höhe bleibt gleich, es wird keine Höhenenergie übertragen." },
    { frage: "Ein Gabelstapler fährt mit gehobener Last waagerecht durch die Halle. Überträgt die Gabel dabei Höhenenergie auf die Last?", richtig: "Nein, die Last wird nicht höher.", falsch: [WG("Ja, mit jedem Meter mehr.", "Die Fahrt ist waagerecht. Steigt die Last dabei?"), WG("Ja, weil die Last schwer ist.", "Eine schwere Last bekommt nur Höhenenergie, wenn sie gehoben wird. Wird sie hier gehoben?")], hint: "Ändert sich die Höhe der Last während der Fahrt?", erklaerung: "Die Gabel stützt die Last nach oben, die Fahrt geht waagerecht. Die Last wird nicht höher." },
    { frage: "Eine Kugel rollt ohne Reibung über einen waagerechten Tisch. Warum ändert die Gewichtskraft ihre Energie nicht?", richtig: "Sie steht senkrecht zum Weg.", falsch: [WG("Auf die Kugel wirkt keine Kraft.", "Die Kugel wird von der Erde angezogen. Welche Richtung hat diese Kraft im Vergleich zum Weg?"), WG("Auf dem Tisch ist die Gewichtskraft null.", "Die Erde zieht die Kugel auch auf dem Tisch an. Welche Richtung hat diese Kraft im Vergleich zum Weg?")], hint: "In welche Richtung zeigt die Gewichtskraft, in welche rollt die Kugel?", erklaerung: "Die Gewichtskraft zeigt nach unten, die Kugel rollt waagerecht. Kraft und Weg stehen senkrecht, es wird keine Energie übertragen." },
    { frage: "Ein Schlepper zieht ein Schiff mit einem Seil schräg zur Fahrtrichtung. Wann überträgt er mit derselben Seilkraft am meisten Energie?", richtig: "Wenn das Seil in Fahrtrichtung zeigt.", falsch: [WG("Wenn das Seil quer zur Fahrt zeigt.", "Dann zieht das Seil zur Seite. Bewegt sich das Schiff zur Seite?"), WG("Der Winkel spielt keine Rolle.", "Welcher Teil der Seilkraft zeigt bei schrägem Seil in Fahrtrichtung?")], hint: "Welcher Teil der Seilkraft zeigt in Fahrtrichtung?", erklaerung: "Zeigt das Seil in Fahrtrichtung, zählt die ganze Seilkraft. Je schräger es ist, desto kleiner ist der Anteil in Fahrtrichtung." },
    { frage: "Zwei Kinder ziehen gleich stark gleich weit einen Schlitten. Bei Lea ist das Seil flach, bei Tom steil. Wer überträgt mehr Energie?", richtig: "Lea.", falsch: [WG("Tom.", "Beim steilen Seil zieht ein großer Teil der Kraft nach oben. Bewegt das den Schlitten vorwärts?"), WG("Beide gleich viel.", "Die Kräfte sind gleich groß. Zeigen sie gleich stark in Fahrtrichtung?")], hint: "Bei wem zeigt ein größerer Teil der Kraft in Fahrtrichtung?", erklaerung: "Beim flachen Seil zeigt ein größerer Teil der Kraft in Fahrtrichtung. Lea überträgt mehr Energie." },
    { frage: "Ein Kind schiebt einen Kinderwagen und drückt dabei schräg nach unten auf den Griff. Welcher Teil der Kraft überträgt Energie auf den Wagen?", richtig: "Der Anteil in Fahrtrichtung.", falsch: [WG("Der Anteil nach unten.", "Bewegt sich der Wagen in den Boden hinein? In welche Richtung fährt er?"), WG("Die ganze Kraft auf den Griff.", "Ein Teil drückt nach unten. Bewegt sich der Wagen nach unten?")], hint: "In welche Richtung fährt der Wagen?", erklaerung: "Nur der Anteil der Kraft in Fahrtrichtung überträgt Energie. Der Anteil nach unten drückt den Wagen nur auf den Boden." },
    { frage: "Ein Satellit kreist auf einer Kreisbahn um die Erde. Die Anziehungskraft zeigt immer zur Erdmitte. Ändert sie seine Bewegungsenergie?", richtig: "Nein, sie steht senkrecht zur Bahn.", falsch: [WG("Ja, er wird immer schneller.", "Auf der Kreisbahn bleibt er gleich schnell. Wie steht die Kraft zur Bahn?"), WG("Ja, er wird immer langsamer.", "Auf der Kreisbahn bleibt er gleich schnell. Wie steht die Kraft zur Bahn?")], hint: "Wie steht die Kraft zur Erdmitte im Vergleich zur Bahn des Satelliten?", erklaerung: "Die Anziehungskraft steht immer senkrecht zur Kreisbahn. Sie überträgt keine Energie, der Satellit bleibt gleich schnell." },
  ];
  return fragen(pool, rng, 2);
}

const BEWEGEN = [
  { wer: "ein Läufer", m: 60, vs: [4, 6, 8, 10] },
  { wer: "ein Radfahrer", m: 80, vs: [5, 6, 8, 10] },
  { wer: "ein Auto", m: 1200, vs: [10, 15, 20, 25] },
  { wer: "ein Bus", m: 12000, vs: [8, 10, 12, 15] },
  { wer: "ein Zug", m: 400000, vs: [15, 20, 25, 30] },
  { wer: "ein Ball", m: 0.45, vs: [10, 15, 20, 25] },
  { wer: "ein Lastwagen", m: 8000, vs: [8, 10, 12, 16] },
  { wer: "ein Motorrad", m: 250, vs: [12, 15, 18, 22] },
  { wer: "ein Skateboarder", m: 65, vs: [3, 4, 5, 6] },
  { wer: "eine Eiskunstläuferin", m: 50, vs: [4, 5, 6, 8] },
  { wer: "ein Lieferwagen", m: 2500, vs: [10, 12, 15, 18] },
  { wer: "ein Rennradfahrer", m: 75, vs: [8, 10, 12, 14] },
  { wer: "eine Straßenbahn", m: 35000, vs: [8, 10, 12, 15] },
  { wer: "ein E-Scooter", m: 85, vs: [3, 4, 5, 6] },
  { wer: "ein Eishockeypuck", m: 0.17, vs: [15, 20, 25, 30] },
  { wer: "ein Traktor", m: 4500, vs: [5, 6, 8, 10] },
];

function bewegungsenergieBerechnen(level: Level, rng: Rng): Gen {
  const item = pick(rng, BEWEGEN);
  const v = pick(rng, item.vs);
  const s = { wer: item.wer, m: item.m, v };
  if (level === 1) {
    return rechneF({
      kontext: `bewegungsenergie 1 ${s.wer} ${s.m} ${s.v}`,
      aufgabe: `${cap(s.wer)} mit ${zahl(s.m)} kg bewegt sich mit ${zahl(s.v)} m/s. Wie groß ist die Bewegungsenergie?`,
      gegeben: [G("m", "Masse", s.m, "kg"), G("v", "Geschwindigkeit", s.v, "m/s")],
      gesucht: ["E", "Bewegungsenergie", "J"],
      formel: F9("E = \\frac{1}{2} \\cdot m \\cdot v^2", "m*v^2/2", ["E", "m", "v"], [
        vertauscht("E = m \\cdot v / 2", "Die Geschwindigkeit wird quadriert."),
        vertauscht("E = m \\cdot v^2", "Es fehlt der Faktor $\\frac{1}{2}$."),
      ], undefined, "Quadriere zuerst die Geschwindigkeit."),
      antwort: "Die Bewegungsenergie beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
      tipp: `Was ergibt ${zahl(s.v)} zum Quadrat, und was passiert dann noch mit ${zahl(s.m)} kg?`,
    }, level, rng, [
      [(s.m * s.v) / 2, "Wie steht die Geschwindigkeit in der Formel?"],
      [s.m * s.v * s.v, "Welcher Faktor steht vor Masse mal Geschwindigkeit im Quadrat?"],
      [s.m * s.v, "Quadrat und Faktor ½ fehlen. Wie lautet die Formel?"],
    ]);
  }
  if (level === 2) {
    const v_kmh = Math.round(s.v * 3.6 * 10) / 10;
    return rechneF({
      kontext: `bewegungsenergie 2 ${s.wer} ${s.m} ${v_kmh}`,
      aufgabe: `${cap(s.wer)} mit ${zahl(s.m)} kg bewegt sich mit ${zahl(v_kmh)} km/h. Wie groß ist die Bewegungsenergie?`,
      gegeben: [G("m", "Masse", s.m, "kg"), G("v", "Geschwindigkeit", v_kmh, "km/h")],
      gesucht: ["E", "Bewegungsenergie", "J"],
      formel: F9("E = \\frac{1}{2} \\cdot m \\cdot v^2", "m*v^2/2", ["E", "m", "v"], [
        vertauscht("E = m \\cdot v / 2", "Die Geschwindigkeit wird quadriert."),
        vertauscht("E = m \\cdot v^2", "Es fehlt der Faktor $\\frac{1}{2}$."),
      ], undefined, "Rechne die Geschwindigkeit zuerst in m/s um."),
      antwort: "Die Bewegungsenergie beträgt {wert}.",
      zusammen: true,
      tipp: `Wie viele Meter in der Sekunde sind ${zahl(v_kmh)} km/h?`,
    }, level, rng, [
      [(s.m * v_kmh * v_kmh) / 2, "Du hast die Geschwindigkeit in km/h eingesetzt. Welche Einheit braucht die Formel?"],
      [(s.m * s.v) / 2, "Wie steht die Geschwindigkeit in der Formel?"],
      [s.m * s.v * s.v, "Welcher Faktor steht vor Masse mal Geschwindigkeit im Quadrat?"],
    ], true);
  }
  const poolL3 = BEWEGEN.filter((x) => x.m >= 50);
  const itemL3 = pick(rng, poolL3);
  const vL3 = pick(rng, itemL3.vs);
  const sL3 = { wer: itemL3.wer, m: itemL3.m, v: vL3 };
  const E_J = rund3(0.5 * sL3.m * sL3.v * sL3.v);
  const formelE = (umgestellt: string) => F9("E = \\frac{1}{2} \\cdot m \\cdot v^2", "m*v^2/2", ["E", "m", "v"], [
    vertauscht("E = \\frac{1}{2} \\cdot m \\cdot v", "Wie steht die Geschwindigkeit in der Bewegungsenergie?"),
    vertauscht("E = m \\cdot v^2", "Welcher Faktor steht vor Masse mal Geschwindigkeit im Quadrat?"),
    vertauscht("E = \\frac{1}{2} \\cdot v^2 / m", "Hat ein schwererer Körper bei gleichem Tempo weniger Energie?"),
  ], umgestellt, "Wie hängt die Bewegungsenergie von der Masse und von der Geschwindigkeit ab?");
  const nachV = rng() < 0.5;
  const basis = nachV
    ? rechneF({
      kontext: `bewegungsenergie 3 v ${sL3.wer} ${sL3.m} ${sL3.v}`,
      aufgabe: `${cap(sL3.wer)} mit ${zahl(sL3.m)} kg hat ${zahl(E_J)} J Bewegungsenergie. Wie schnell ist ${pronomen(sL3.wer)}?`,
      gegeben: [G("E", "Bewegungsenergie", E_J, "J"), G("m", "Masse", sL3.m, "kg")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: formelE("sqrt(2*E/m)"),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      zusammen: true,
      tipp: `Wie groß ist v² bei ${zahl(E_J)} J und ${zahl(sL3.m)} kg, und welcher Schritt fehlt dann noch?`,
    }, level, rng, [
      [(2 * E_J) / sL3.m, "Das ist die Geschwindigkeit zum Quadrat. Welcher Schritt fehlt noch?"],
      [Math.sqrt(E_J / sL3.m), "Der Faktor ½ fehlt beim Umstellen. Womit musst du die Energie malnehmen?"],
      [E_J / sL3.m, "Faktor und Wurzel fehlen. Stelle die Formel noch einmal um."],
    ], true)
    : rechneF({
      kontext: `bewegungsenergie 3 m ${sL3.wer} ${sL3.m} ${sL3.v}`,
      aufgabe: `${cap(sL3.wer)} hat ${zahl(E_J)} J Bewegungsenergie und bewegt sich mit ${zahl(sL3.v)} m/s. Welche Masse hat ${pronomen(sL3.wer)}?`,
      gegeben: [G("E", "Bewegungsenergie", E_J, "J"), G("v", "Geschwindigkeit", sL3.v, "m/s")],
      gesucht: ["m", "Masse", "kg"],
      formel: formelE("2*E/v^2"),
      antwort: "Die Masse beträgt {wert}.",
      zusammen: true,
      tipp: `Welchen Wert hat ${zahl(sL3.v)} zum Quadrat, und wie bekommst du die Masse aus ½ · m · v²?`,
    }, level, rng, [
      [E_J / (sL3.v * sL3.v), "Der Faktor ½ fehlt beim Umstellen. Womit musst du die Energie malnehmen?"],
      [(2 * E_J) / sL3.v, "Wie steht die Geschwindigkeit in der Formel?"],
      [E_J / sL3.v, "Quadrat und Faktor ½ fehlen. Stelle die Formel noch einmal um."],
    ], true);
  const vergleich = groessenVergleich(rng);
  return { ...basis, steps: [...basis.steps, vergleich.step], context: `${basis.context} | ${vergleich.key}` };
}

/** Fahrzeuge in Bewegung mit Bewegungsenergie (J): die Reihenfolge folgt nicht allein aus Masse oder Tempo */
const UNTERWEGS = [
  { text: "Fußgänger (70 kg, 5 km/h)", m: 70, v: 5 },
  { text: "Radfahrer (80 kg, 25 km/h)", m: 80, v: 25 },
  { text: "Kleinwagen (900 kg, 30 km/h)", m: 900, v: 30 },
  { text: "Motorrad (250 kg, 100 km/h)", m: 250, v: 100 },
  { text: "Auto (1200 kg, 50 km/h)", m: 1200, v: 50 },
  { text: "Auto (1200 kg, 100 km/h)", m: 1200, v: 100 },
  { text: "Lastwagen (7500 kg, 30 km/h)", m: 7500, v: 30 },
  { text: "Lastwagen (40 000 kg, 20 km/h)", m: 40000, v: 20 },
  { text: "Zug (400 000 kg, 100 km/h)", m: 400000, v: 100 },
];
const energieVon = (f: { m: number; v: number }) => 0.5 * f.m * (f.v / 3.6) ** 2;
const energieText = (J: number) => (J >= 1e6 ? `${zahl(rund3(J / 1e6))} MJ` : J >= 1000 ? `${zahl(rund3(J / 1000))} kJ` : `${zahl(rund3(J))} J`);

function groessenVergleich(rng: Rng): { step: Step; key: string } {
  let drei = sample(rng, UNTERWEGS, 3).sort((a, b) => energieVon(a) - energieVon(b));
  for (let i = 0; i < 20 && drei.some((f, j) => j > 0 && energieVon(f) < 1.3 * energieVon(drei[j - 1]!)); i++) drei = sample(rng, UNTERWEGS, 3).sort((a, b) => energieVon(a) - energieVon(b));
  return {
    step: schritt("Ordne nach der Bewegungsenergie, von klein nach groß.", [ordnen(rng, drei.map((f) => f.text), "von klein nach groß")],
      "Überschlage jeweils: Wie geht die Masse ein, und wie das Tempo?", drei.map((f) => `${f.text}: etwa ${energieText(energieVon(f))}`).join("\n")),
    key: drei.map((f) => f.text).join("|"),
  };
}

const VERDOPPELN: Record<1 | 2, Frage[]> = {
  1: [
    { frage: "Ein Ball wird doppelt so schwer, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird doppelt so groß.", falsch: [
      { text: "Sie wird viermal so groß.", grund: "Bei doppelter Masse wird die Energie nur doppelt so groß, nicht viermal." },
      { text: "Sie bleibt gleich.", grund: "Die Energie hängt von der Masse ab, also ändert sie sich." },
      { text: "Sie wird halb so groß.", grund: "Mehr Masse bedeutet mehr Energie, nicht weniger." },
    ], hint: "Die Energie ist proportional zur Masse. Was heißt das bei doppelter Masse?", erklaerung: "Die Bewegungsenergie ist proportional zur Masse: doppelte Masse, doppelte Energie." },
    { frage: "Ein Radfahrer wird durch einen schwereren Fahrer ersetzt, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird größer, weil die Masse größer ist.", falsch: [
      { text: "Sie wird kleiner, weil der Fahrer schwerer ist.", grund: "Mehr Masse bedeutet mehr Energie." },
      { text: "Sie bleibt gleich, weil die Geschwindigkeit gleich bleibt.", grund: "Die Energie hängt auch von der Masse ab." },
      { text: "Sie wird viermal so groß.", grund: "Nur bei doppelter Geschwindigkeit wird sie viermal so groß." },
    ], hint: "Was passiert mit der Energie, wenn die Masse wächst und die Geschwindigkeit gleich bleibt?", erklaerung: "Die Energie wächst mit der Masse." },
    { frage: "Ein Auto wird beladen, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird größer.", falsch: [
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich, also ändert sich auch die Energie." },
      { text: "Sie wird kleiner.", grund: "Mehr Masse bedeutet mehr Energie." },
      { text: "Sie wird halb so groß.", grund: "Mehr Masse bedeutet mehr Energie." },
    ], hint: "Die Geschwindigkeit bleibt gleich. Welche Größe ändert sich?", erklaerung: "Die Energie wächst mit der Masse." },
    { frage: "Ein Lkw fährt mit halber Masse, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird halb so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Weniger Masse bedeutet weniger Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich, also ändert sich die Energie." },
      { text: "Sie wird viermal so groß.", grund: "Vierfach wird sie nur bei doppelter Geschwindigkeit." },
    ], hint: "Die Energie ist proportional zur Masse. Was heißt das bei halber Masse?", erklaerung: "Halbe Masse, halbe Energie." },
    { frage: "Ein Ball wird doppelt so schwer, die Geschwindigkeit bleibt gleich. Welche Aussage stimmt?", richtig: "Die Energie ist doppelt so groß, weil E proportional zu m ist.", falsch: [
      { text: "Die Energie ist viermal so groß, weil E proportional zu m ist.", grund: "Proportional zu m heißt: doppelte Masse, doppelte Energie." },
      { text: "Die Energie bleibt gleich, weil nur die Geschwindigkeit zählt.", grund: "Die Energie hängt auch von der Masse ab." },
      { text: "Die Energie wird halb so groß, weil die Masse im Nenner steht.", grund: "Die Masse steht im Zähler." },
    ], hint: "Schau dir die Formel an: Wo steht die Masse?", erklaerung: "Die Masse steht im Zähler, also wächst die Energie mit ihr." },
    { frage: "Ein Radfahrer fährt mit doppelter Masse, die Geschwindigkeit bleibt gleich. Was gilt?", richtig: "Die Energie ist doppelt so groß.", falsch: [
      { text: "Die Energie ist viermal so groß.", grund: "Vierfach wird sie nur bei doppelter Geschwindigkeit." },
      { text: "Die Energie ist halb so groß.", grund: "Mehr Masse bedeutet mehr Energie." },
      { text: "Die Energie bleibt gleich.", grund: "Die Masse ändert sich, also ändert sich die Energie." },
    ], hint: "Die Geschwindigkeit ist konstant. Welche Größe verdoppelt sich?", erklaerung: "Die Energie verdoppelt sich mit der Masse." },
    { frage: "Ein Auto wird mit doppelter Masse beladen, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird doppelt so groß.", falsch: [
      { text: "Sie wird viermal so groß.", grund: "Die Geschwindigkeit ist nicht doppelt." },
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich." },
      { text: "Sie wird halb so groß.", grund: "Mehr Masse bedeutet mehr Energie." },
    ], hint: "Die Energie ist proportional zur Masse.", erklaerung: "Doppelte Masse, doppelte Energie." },
    { frage: "Ein Bus fährt mit halber Masse, die Geschwindigkeit bleibt gleich. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird halb so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Weniger Masse bedeutet weniger Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Masse ändert sich." },
      { text: "Sie wird viermal so groß.", grund: "Vierfach wird sie nur bei doppelter Geschwindigkeit." },
    ], hint: "Die Energie ist proportional zur Masse.", erklaerung: "Halbe Masse, halbe Energie." },
    { frage: "Ein Skateboarder nimmt einen schweren Rucksack auf, sodass sich die Gesamtmasse verdreifacht. Das Tempo bleibt gleich. Was gilt?", richtig: "Die Bewegungsenergie verdreifacht sich.", falsch: [
      { text: "Die Bewegungsenergie verneunfacht sich.", grund: "Neunfach wird sie nur bei dreifacher Geschwindigkeit." },
      { text: "Die Bewegungsenergie bleibt unverändert.", grund: "Die Masse geht direkt in die kinetische Energie ein." },
      { text: "Die Bewegungsenergie wird gedrittelt.", grund: "Mehr Masse vergrößert die Bewegungsenergie." },
    ], hint: "Wie hängt E_kin von der Masse m ab?", erklaerung: "Wegen E_kin ~ m verdreifacht sich bei dreifacher Masse auch die Bewegungsenergie." },
    { frage: "Eine Lore im Bergwerk wird mit Schotter beladen, wodurch ihre Masse vervierfacht wird. Die Rollgeschwindigkeit bleibt gleich. Was gilt?", richtig: "Die Bewegungsenergie wird viermal so groß.", falsch: [
      { text: "Die Bewegungsenergie wird 16-mal so groß.", grund: "16-fach wird sie nur bei vierfacher Geschwindigkeit." },
      { text: "Die Bewegungsenergie verdoppelt sich.", grund: "Die Masse vervierfacht sich, nicht nur verdoppelt." },
      { text: "Die Bewegungsenergie sinkt auf ein Viertel.", grund: "Größere Masse bedeutet mehr Bewegungsenergie." },
    ], hint: "E_kin ist direkt proportional zur Masse.", erklaerung: "Vierfache Masse bei gleichem Tempo bedeutet vierfache Bewegungsenergie." },
    { frage: "Zwei identisch schnelle Karts fahren nebeneinander. Kart A hat die dreifache Masse von Kart B. Welcher Vergleich stimmt?", richtig: "Kart A besitzt dreimal so viel Bewegungsenergie wie Kart B.", falsch: [
      { text: "Kart A besitzt sechsmal so viel Bewegungsenergie wie Kart B.", grund: "Der Zusammenhang ist linear, nicht sechsfach." },
      { text: "Beide Karts besitzen genau gleich viel Bewegungsenergie.", grund: "Unterschiedliche Massen führen zu unterschiedlichen Energiewerten." },
      { text: "Kart B besitzt dreimal so viel Bewegungsenergie wie Kart A.", grund: "Das schwerere Kart besitzt die größere Energie." },
    ], hint: "Gleiches Tempo: Welchen Einfluss hat die Masse?", erklaerung: "Bei gleicher Geschwindigkeit ist die Energie proportional zur Masse." },
    { frage: "Ein Güterzug leert unterwegs einen Tankwagen, sodass seine Gesamtmasse um ein Viertel sinkt (auf 75 %). Das Tempo bleibt konstant. Was gilt?", richtig: "Die Bewegungsenergie sinkt ebenfalls auf 75 % des ursprünglichen Werts.", falsch: [
      { text: "Die Bewegungsenergie bleibt gleich, da das Tempo gleich ist.", grund: "Die Masse hat abgenommen." },
      { text: "Die Bewegungsenergie sinkt auf (0,75)² = 56 %.", grund: "Die Masse wird nicht quadriert." },
      { text: "Die Bewegungsenergie steigt, weil der Zug leichter rollt.", grund: "Kinetische Energie ist proportional zur Masse." },
    ], hint: "Die Masse sinkt linear.", erklaerung: "Die Bewegungsenergie verhält sich direkt proportional zur Masse." },
    { frage: "Ein fliegender Pfeil trifft auf ein Ziel. Wie ändert sich seine Bewegungsenergie, wenn man einen Pfeil mit fünffacher Masse bei gleichem Tempo verschießt?", richtig: "Sie wird fünfmal so groß.", falsch: [
      { text: "Sie wird 25-mal so groß.", grund: "Nur die Geschwindigkeit geht quadratisch ein, die Masse linear." },
      { text: "Sie bleibt exakt gleich groß.", grund: "Die Masse bestimmt die Bewegungsenergie mit." },
      { text: "Sie wird um den Faktor Wurzel aus 5 größer.", grund: "Die Masse steht nicht unter einer Wurzel in der Formel." },
    ], hint: "E_kin = 0,5 · m · v²: Wo steht m?", erklaerung: "Die Masse geht mit der ersten Potenz ein: fünffache Masse bedeutet fünffache Energie." },
    { frage: "Ein Eisstock wird geworfen. Ein zweiter Stock mit halber Masse gleitet mit genau demselben Tempo. Was gilt?", richtig: "Der leichtere Stock hat genau halb so viel Bewegungsenergie.", falsch: [
      { text: "Der leichtere Stock hat ein Viertel der Bewegungsenergie.", grund: "Ein Viertel wäre bei halber Geschwindigkeit der Fall." },
      { text: "Der leichtere Stock hat doppelt so viel Bewegungsenergie.", grund: "Geringere Masse bedeutet weniger Energie." },
      { text: "Beide Stöcke haben denselben Energiebetrag.", grund: "Die Masse beeinflusst die Bewegungsenergie linear." },
    ], hint: "Halbe Masse bei gleicher Geschwindigkeit.", erklaerung: "Halbe Masse ergibt genau halbe Bewegungsenergie." },
  ],
  2: [
    { frage: "Ein Auto fährt doppelt so schnell. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat: doppelt so schnell, viermal so viel Energie." },
      { text: "Sie wird achtmal so groß.", grund: "Acht wäre 2 · 2 · 2. Wie oft steht v in v²?" },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich, also ändert sich die Energie." },
    ], hint: "Die Geschwindigkeit steht in der Formel im Quadrat. Was heißt das?", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Auto fährt dreimal so schnell. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird neunmal so groß.", falsch: [
      { text: "Sie wird dreimal so groß.", grund: "Die Geschwindigkeit steht im Quadrat: dreimal so schnell, neunmal so viel Energie." },
      { text: "Sie wird sechsmal so groß.", grund: "Sechsmal ist 2 · 3. Gefragt ist 3 · 3." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat der Geschwindigkeit.", erklaerung: "Dreifache Geschwindigkeit, neunfache Energie." },
    { frage: "Ein Lkw fährt mit doppelter Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird halb so groß.", grund: "Mehr Geschwindigkeit bedeutet mehr Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Die Geschwindigkeit steht im Quadrat.", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Radfahrer fährt mit dreifacher Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird neunmal so groß.", falsch: [
      { text: "Sie wird dreimal so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird zwölfmal so groß.", grund: "Zwölfmal ist nicht das Quadrat von drei." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat von drei.", erklaerung: "Dreifache Geschwindigkeit, neunfache Energie." },
    { frage: "Ein Ball fliegt doppelt so schnell. Wie ändert sich seine Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird halb so groß.", grund: "Mehr Geschwindigkeit bedeutet mehr Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Die Geschwindigkeit steht im Quadrat.", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Zug fährt mit doppelter Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird viermal so groß.", falsch: [
      { text: "Sie wird doppelt so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird achtmal so groß.", grund: "Acht wäre 2 · 2 · 2. Wie oft steht v in v²?" },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Die Geschwindigkeit steht im Quadrat.", erklaerung: "Doppelte Geschwindigkeit, vierfache Energie." },
    { frage: "Ein Motorrad fährt mit dreifacher Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird neunmal so groß.", falsch: [
      { text: "Sie wird dreimal so groß.", grund: "Die Geschwindigkeit steht im Quadrat." },
      { text: "Sie wird sechsmal so groß.", grund: "Sechsmal ist 2 · 3. Gefragt ist 3 · 3." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat von drei.", erklaerung: "Dreifache Geschwindigkeit, neunfache Energie." },
    { frage: "Ein Auto fährt mit halber Geschwindigkeit. Wie ändert sich die Bewegungsenergie?", richtig: "Sie wird ein Viertel so groß.", falsch: [
      { text: "Sie wird halb so groß.", grund: "Die Geschwindigkeit steht im Quadrat: halbe Geschwindigkeit, ein Viertel Energie." },
      { text: "Sie wird doppelt so groß.", grund: "Weniger Geschwindigkeit bedeutet weniger Energie." },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich." },
    ], hint: "Rechne das Quadrat von einhalb.", erklaerung: "Halbe Geschwindigkeit, ein Viertel Energie." },
    { frage: "Ein Rennboot fährt mit vierfacher Geschwindigkeit. Wie ändert sich seine Bewegungsenergie?", richtig: "Sie wird 16-mal so groß.", falsch: [
      { text: "Sie wird viermal so groß.", grund: "Die Geschwindigkeit steht im Quadrat: 4² = 16." },
      { text: "Sie wird achtmal so groß.", grund: "Acht wäre nur das Doppelte von vier, nicht das Quadrat." },
      { text: "Sie bleibt konstant.", grund: "Bei vierfachem Tempo ändert sich die Energie dramatisch." },
    ], hint: "Quadriere die Zahl 4.", erklaerung: "Vierfache Geschwindigkeit führt zu 4² = 16-facher kinetischer Energie." },
    { frage: "Ein Skifahrer verringert sein Tempo auf ein Drittel. Wie ändert sich die kinetische Energie?", richtig: "Sie sinkt auf ein Neuntel des ursprünglichen Werts.", falsch: [
      { text: "Sie sinkt auf ein Drittel.", grund: "Die Geschwindigkeit geht quadratisch ein: (1/3)² = 1/9." },
      { text: "Sie sinkt auf die Hälfte.", grund: "Die quadratische Abhängigkeit bewirkt eine viel stärkere Abnahme." },
      { text: "Sie sinkt auf ein Sechstel.", grund: "Das Quadrat von 3 ist 9, nicht 6." },
    ], hint: "Rechne (1/3)².", erklaerung: "Ein Drittel der Geschwindigkeit bedeutet (1/3)² = 1/9 der Energie." },
    { frage: "Ein Gepard sprintet fünfmal so schnell wie eine Gazelle im Trab (gleiche Masse angenommen). Um welchen Faktor ist seine Bewegungsenergie größer?", richtig: "Um den Faktor 25.", falsch: [
      { text: "Um den Faktor 5.", grund: "Die Geschwindigkeit wird quadriert: 5² = 25." },
      { text: "Um den Faktor 10.", grund: "Zehn ist 2 · 5, nicht 5²." },
      { text: "Um den Faktor 50.", grund: "5² ergibt 25." },
    ], hint: "Quadriere den Geschwindigkeitsfaktor 5.", erklaerung: "5² = 25: Die Bewegungsenergie ist 25-mal so groß." },
    { frage: "Ein Windrad dreht sich bei Sturm mit doppelter Blattspitzengeschwindigkeit. Wie ändert sich die kinetische Energie der Rotorblätter?", richtig: "Sie vervierfacht sich.", falsch: [
      { text: "Sie verdoppelt sich lediglich.", grund: "Die Geschwindigkeit geht quadratisch in die kinetische Energie ein." },
      { text: "Sie verachtfacht sich.", grund: "Vierfach ist das Quadrat von 2." },
      { text: "Sie bleibt konstant, da die Rotormasse gleich ist.", grund: "Die Geschwindigkeit hat sich verdoppelt." },
    ], hint: "E_kin wächst mit v².", erklaerung: "Doppelte Geschwindigkeit ergibt 2² = 4-fache Bewegungsenergie." },
    { frage: "Ein E-Scooter beschleunigt von 10 km/h auf 20 km/h. Wie viel kinetische Energie hat er nun im Vergleich zu vorher?", richtig: "Viermal so viel.", falsch: [
      { text: "Doppelt so viel.", grund: "Die Geschwindigkeit hat sich verdoppelt, die Energie vervierfacht sich." },
      { text: "Achtmal so viel.", grund: "2² = 4, nicht 8." },
      { text: "Gleich viel.", grund: "Bei höherem Tempo steigt die kinetische Energie stark an." },
    ], hint: "20 km/h ist das Doppelte von 10 km/h.", erklaerung: "Verdopplung der Geschwindigkeit bedeutet vierfache Energie." },
    { frage: "Ein Flugzeug verlangsamt sich im Landeanflug auf die halbe Reisegeschwindigkeit. Welcher Teil der anfänglichen kinetischen Energie ist noch vorhanden?", richtig: "Genau 25 % (ein Viertel).", falsch: [
      { text: "Genau 50 % (die Hälfte).", grund: "Wegen v² bleibt nur (1/2)² = 1/4 der Energie übrig." },
      { text: "Genau 10 %.", grund: "Ein Viertel entspricht 25 %." },
      { text: "Genau 75 %.", grund: "75 % wurden abgebaut, 25 % bleiben übrig." },
    ], hint: "Rechne (1/2)².", erklaerung: "Bei halber Geschwindigkeit verbleibt (1/2)² = 1/4 = 25 % der Bewegungsenergie." },
  ],
};

/** Stufe 3 (Katalog 1.2): Masse und Geschwindigkeit zugleich ändern, dann Bremsweg bei zwei Geschwindigkeiten */
function verdoppelnL3(rng: Rng): Gen {
  const so = (k: number) => (k === 2 ? "doppelt so" : k === 3 ? "dreimal so" : k === 0.5 ? "halb so" : `${zahl(k)}-mal so`);
  const fak = (k: number) => `${Number.isInteger(k) ? "" : "Etwa "}${zahl(Number(k.toFixed(2)))}-mal so groß.`;
  const km = pick(rng, [2, 3, 0.5]);
  const kv = pick(rng, [2, 3, 1.5].filter((x) => x !== km));
  const wer = pick(rng, [{ n: "Ein Lieferwagen", schwer: "Wagen mit Ladung" }, { n: "Ein Fahrradanhänger", schwer: "Anhänger mit Ladung" }, { n: "Ein Schlitten", schwer: "Schlitten mit Kindern" }] as const);
  const [v1, v2] = pick(rng, [[30, 50], [50, 70], [30, 40], [100, 130], [50, 100], [40, 60]] as const);
  const r = v2 / v1;
  const weg = (k: number) => `${Number.isInteger(k) ? "" : "Etwa "}${zahl(Number(k.toFixed(2)))}-mal so lang.`;
  return {
    intro: [],
    steps: [
      schritt(`${wer.n} fährt ${so(kv)} schnell wie vorher, und die Gesamtmasse (${wer.schwer}) ist ${so(km)} groß. Wie ändert sich die Bewegungsenergie?`, [wahl(rng, fak(km * kv * kv), [
        WG(fak(km * kv), "Die Masse hast du berücksichtigt. Wie geht die Geschwindigkeit in die Bewegungsenergie ein?"),
        WG(fak(kv * kv), "Die Geschwindigkeit hast du richtig quadriert. Was ist mit der Masse?"),
      ])], "Wie hängt die Bewegungsenergie von der Masse ab, wie von der Geschwindigkeit?", `Faktor ${zahl(km)} für die Masse, Faktor ${zahl(kv)}² = ${zahl(kv * kv)} für die Geschwindigkeit: zusammen ${zahl(km)} · ${zahl(kv * kv)} = ${zahl(km * kv * kv)}.`),
      schritt(`Ein Auto bremst einmal aus ${zahl(v1)} km/h und einmal aus ${zahl(v2)} km/h mit derselben Bremskraft. Wie ändert sich der Bremsweg?`, [wahl(rng, weg(r * r), [
        WG(weg(r), "Das ist das Verhältnis der Geschwindigkeiten. Wie hängt die Bewegungsenergie, die die Bremse umsetzen muss, von der Geschwindigkeit ab?"),
        WG("Er bleibt gleich lang.", "Bei höherer Geschwindigkeit hat das Auto mehr Bewegungsenergie. Was folgt für den Bremsweg?"),
      ])], "Die Bremse muss die ganze Bewegungsenergie umsetzen. Wie hängt diese von der Geschwindigkeit ab?", `Bei gleicher Bremskraft wächst der Bremsweg wie die Bewegungsenergie mit v²: (${zahl(v2)} : ${zahl(v1)})² ≈ ${zahl(Number((r * r).toFixed(2)))}.`),
    ],
    context: `verdoppeln 3 ${km} ${kv} ${wer.n} ${v1} ${v2}`,
  };
}

/** zweiter Schritt in Stufe 1 und 2: den neuen Wert eintippen */
function verdoppelnZahl(level: 1 | 2, rng: Rng): { step: Step; key: string } {
  const was = level === 1
    ? pick(rng, [{ k: 2, satz: "Die Masse wird verdoppelt, das Tempo bleibt gleich." }, { k: 3, satz: "Die Masse wird verdreifacht, das Tempo bleibt gleich." }, { k: 4, satz: "Die Masse wird vervierfacht, das Tempo bleibt gleich." }, { k: 0.5, satz: "Die Masse wird halbiert, das Tempo bleibt gleich." }])
    : pick(rng, [{ k: 2, satz: "Das Tempo wird verdoppelt, die Masse bleibt gleich." }, { k: 3, satz: "Das Tempo wird verdreifacht, die Masse bleibt gleich." }, { k: 4, satz: "Das Tempo wird vervierfacht, die Masse bleibt gleich." }, { k: 0.5, satz: "Das Tempo wird halbiert, die Masse bleibt gleich." }]);
  const E = pick(rng, [12, 16, 20, 24, 36, 40, 48, 60, 80, 100]);
  const neu = E * (level === 1 ? was.k : was.k * was.k);
  const falsch = level === 1 ? E * was.k * was.k : E * was.k;
  return {
    step: schritt(`Ein Wagen hat ${zahl(E)} kJ Bewegungsenergie. ${was.satz} Wie groß ist die Bewegungsenergie jetzt?`,
      [zahlFeld(neu, "kJ", { label: "$E =$", relTolerance: 0.01, fehler: [{ wert: falsch, frage: level === 1 ? "Steht die Masse in der Formel im Quadrat?" : "Wie geht die Geschwindigkeit in die Bewegungsenergie ein?" }] })],
      level === 1 ? "Wie hängt die Bewegungsenergie von der Masse ab?" : "Wie hängt die Bewegungsenergie von der Geschwindigkeit ab?",
      level === 1 ? `Die Energie ändert sich wie die Masse: ${zahl(E)} kJ · ${zahl(was.k)} = ${zahl(neu)} kJ` : `Die Geschwindigkeit steht im Quadrat: ${zahl(E)} kJ · ${zahl(was.k)}² = ${zahl(neu)} kJ`),
    key: `${E} ${was.k}`,
  };
}

function bewegungsenergieVerdoppeln(level: Level, rng: Rng): Gen {
  if (level === 3) return verdoppelnL3(rng);
  const wahlTeil = fragen(VERDOPPELN[level], rng, 1);
  const zahlTeil = verdoppelnZahl(level, rng);
  return { ...wahlTeil, steps: [...wahlTeil.steps, zahlTeil.step], context: `${wahlTeil.context} | ${zahlTeil.key}` };
}

type EinheitenCheckSpec = Parameters<typeof einheitenCheck>[0];

/** wozu eine Einheit gehört (für die erste Rückmeldung, die die Lösung nicht nennt) */
const EINHEIT_GEHOERT: Record<string, string> = {
  "J": "gehört zur Energie", "N": "gehört zur Kraft", "W": "gehört zur Leistung", "kg": "gehört zur Masse", "m": "gehört zur Länge",
  "N/m": "gehört zur Federhärte", "N/kg": "gehört zum Ortsfaktor",
};
/** Stufe 1: Einheit zum Ergebnis einer Formel, dazu der Rechenweg mit Einheiten */
const EINHEITEN_L1: { frage: string; ausdruck: string; ergebnis: string; falsche: string[]; weg: string }[] = [
  { frage: "Du rechnest $E = m \\cdot g \\cdot h$ aus. Welche Einheit hat das Ergebnis?", ausdruck: "kg*(N/kg)*m", ergebnis: "J", falsche: ["N", "kg*m", "N/m"], weg: "\\mathsf{kg \\cdot \\frac{N}{kg} \\cdot m = N \\cdot m = J}" },
  { frage: "Du rechnest $E = F \\cdot s$ aus. Welche Einheit hat das Ergebnis?", ausdruck: "N*m", ergebnis: "J", falsche: ["N", "N/m", "W"], weg: "\\mathsf{N \\cdot m = J}" },
  { frage: "Du rechnest $F = m \\cdot g$ aus. Welche Einheit hat das Ergebnis?", ausdruck: "kg*(N/kg)", ergebnis: "N", falsche: ["J", "kg", "N/kg"], weg: "\\mathsf{kg \\cdot \\frac{N}{kg} = N}" },
  { frage: "Du rechnest $F = \\frac{E}{s}$ aus. Welche Einheit hat das Ergebnis?", ausdruck: "J/m", ergebnis: "N", falsche: ["J", "J*m", "W"], weg: "\\mathsf{\\frac{J}{m} = \\frac{N \\cdot m}{m} = N}" },
  { frage: "Du rechnest $s = \\frac{E}{F}$ aus. Welche Einheit hat das Ergebnis?", ausdruck: "J/N", ergebnis: "m", falsche: ["J", "N", "J*N"], weg: "\\mathsf{\\frac{J}{N} = \\frac{N \\cdot m}{N} = m}" },
  { frage: "Du rechnest $m = \\frac{E}{g \\cdot h}$ aus. Welche Einheit hat das Ergebnis?", ausdruck: "J/((N/kg)*m)", ergebnis: "kg", falsche: ["N", "m", "J"], weg: "\\mathsf{\\frac{J}{\\frac{N}{kg} \\cdot m} = \\frac{N \\cdot m \\cdot kg}{N \\cdot m} = kg}" },
  { frage: "Die Bewegungsenergie führt auf $\\mathsf{kg \\cdot \\frac{m^{2}}{s^{2}}}$. Welche Einheit ist das?", ausdruck: "kg*m^2/s^2", ergebnis: "J", falsche: ["N", "W", "kg*m/s"], weg: "\\mathsf{kg \\cdot \\frac{m^{2}}{s^{2}} = \\left(kg \\cdot \\frac{m}{s^{2}}\\right) \\cdot m = N \\cdot m = J}" },
  { frage: "Die Gewichtskraft führt auf $\\mathsf{kg \\cdot \\frac{m}{s^{2}}}$. Welche Einheit ist das?", ausdruck: "kg*m/s^2", ergebnis: "N", falsche: ["J", "kg", "W"], weg: "\\mathsf{kg \\cdot \\frac{m}{s^{2}} = N}" },
  { frage: "Du rechnest $h = \\frac{E}{m \\cdot g}$ aus. Welche Einheit hat das Ergebnis?", ausdruck: "J/(kg*(N/kg))", ergebnis: "m", falsche: ["N", "J", "kg"], weg: "\\mathsf{\\frac{J}{kg \\cdot \\frac{N}{kg}} = \\frac{N \\cdot m}{N} = m}" },
];

function einheitL1(spec: (typeof EINHEITEN_L1)[number], rng: Rng): Step[] {
  const fertig = /führt auf/.test(spec.frage);
  const denkfrage = fertig
    ? "Welche Formel führt auf genau diese Einheiten, und welche Größe rechnet sie aus?"
    : "Setze die Einheiten in die Rechnung ein und kürze. Was bleibt übrig?";
  const falsche = spec.falsche.map((einheit) => ({
    einheit,
    tipp: `$${einheitTex(einheit)}$ ${EINHEIT_GEHOERT[einheit] ?? "gehört zu einer anderen Größe"}. ${denkfrage}`,
  }));
  return einheitenCheck({ art: "einheit", frage: spec.frage, ausdruck: spec.ausdruck, ergebnis: spec.ergebnis, falsche }, rng).steps.map((st) => ({
    ...st,
    hint: denkfrage,
    explanation: `$${spec.weg}$`,
  }));
}

/** Stufe 2: Einheit mit kg, m und s schreiben (Hochzahlen; s im Nenner) */
const HERLEITEN = [
  { was: "die Energie $E = F \\cdot s$", e: [1, 2, 2], weg: "N · m = (kg · m/s²) · m" },
  { was: "die Höhenenergie $E = m \\cdot g \\cdot h$", e: [1, 2, 2], weg: "kg · (m/s²) · m" },
  { was: "die Bewegungsenergie $E = \\frac{1}{2} \\cdot m \\cdot v^{2}$", e: [1, 2, 2], weg: "kg · (m/s) · (m/s)" },
  { was: "die Gewichtskraft $F = m \\cdot g$", e: [1, 1, 2], weg: "kg · m/s²" },
  { was: "die Kraft $F = \\frac{E}{s}$", e: [1, 1, 2], weg: "(kg · m²/s²) durch m" },
  { was: "das Produkt $g \\cdot h$", e: [0, 2, 2], weg: "(m/s²) · m" },
  { was: "den Quotienten $\\frac{E}{m}$", e: [0, 2, 2], weg: "(kg · m²/s²) durch kg" },
  { was: "den Quotienten $\\frac{E}{h}$", e: [1, 1, 2], weg: "(kg · m²/s²) durch m" },
  { was: "den Ortsfaktor $g = \\frac{F}{m}$", e: [0, 1, 2], weg: "(kg · m/s²) durch kg" },
] as const;

function herleiten(z: (typeof HERLEITEN)[number]): Step {
  const [kg, m, s] = z.e;
  return schritt(`Schreibe die Einheit für ${z.was} nur mit kg, m und s. Wie heißen die Hochzahlen? (Kommt kg nicht vor, ist die Hochzahl 0.)`,
    [{ t: "text", parts: ["$\\mathsf{kg}$ hoch ", zahlGap(kg), ", $\\mathsf{m}$ hoch ", zahlGap(m), ", im Nenner $\\mathsf{s}$ hoch ", zahlGap(s)] }],
    "Setze für jede Größe ihre Einheit ein. 1 N sind 1 kg mal Meter durch Sekunde hoch zwei.", `${z.weg}: kg hoch ${kg}, m hoch ${m}, s hoch ${s} im Nenner.`);
}

/** Stufe 3: Kann eine Formel überhaupt eine Energie liefern? */
const PLAUSIBEL: { formel: string; ok: boolean }[] = [
  { formel: "E = m \\cdot g \\cdot h", ok: true },
  { formel: "E = F \\cdot s", ok: true },
  { formel: "E = \\frac{1}{2} \\cdot m \\cdot v^{2}", ok: true },
  { formel: "E = m \\cdot v^{2}", ok: true },
  { formel: "E = m \\cdot v", ok: false },
  { formel: "E = \\frac{m \\cdot g}{h}", ok: false },
  { formel: "E = \\frac{F}{s}", ok: false },
  { formel: "E = m^{2} \\cdot g \\cdot h", ok: false },
  { formel: "E = \\frac{m \\cdot h}{g}", ok: false },
  { formel: "E = F \\cdot s^{2}", ok: false },
];

/** Stufe 3, zweiter Schritt: alle Möglichkeiten beginnen mit E =, die Einheiten entscheiden */
const FORMELWAHL: EinheitenCheckSpec[] = [
  { art: "formel", frage: "Welche Formel kann eine Höhenenergie in Joule liefern?", gesucht: "J", kandidaten: [
    { gleichung: "E = m * g * h", symbole: ["E", "m", "g", "h"], einheit: "J" },
    { gleichung: "E = m * g / h", symbole: ["E", "m", "g", "h"], einheit: "N/m" },
    { gleichung: "E = m * h / g", symbole: ["E", "m", "g", "h"], einheit: "kg^2*m/N" },
  ] },
  { art: "formel", frage: "Welche Formel kann die beim Schieben übertragene Energie liefern?", gesucht: "J", kandidaten: [
    { gleichung: "E = F * s", symbole: ["E", "F", "s"], einheit: "N*m" },
    { gleichung: "E = F / s", symbole: ["E", "F", "s"], einheit: "N/m" },
    { gleichung: "E = F * s^2", symbole: ["E", "F", "s"], einheit: "N*m^2" },
  ] },
  { art: "formel", frage: "Welche Formel kann eine Bewegungsenergie in Joule liefern?", gesucht: "J", kandidaten: [
    { gleichung: "E = 1/2 * m * v^2", symbole: ["E", "m", "v"], einheit: "J" },
    { gleichung: "E = 1/2 * m * v", symbole: ["E", "m", "v"], einheit: "kg*m/s" },
    { gleichung: "E = 1/2 * v^2 / m", symbole: ["E", "m", "v"], einheit: "m^2/(s^2*kg)" },
  ] },
  { art: "formel", frage: "Welche Formel kann eine Energie aus Kraft und Höhe liefern?", gesucht: "J", kandidaten: [
    { gleichung: "E = F * h", symbole: ["E", "F", "h"], einheit: "N*m" },
    { gleichung: "E = F / h", symbole: ["E", "F", "h"], einheit: "N/m" },
    { gleichung: "E = h / F", symbole: ["E", "F", "h"], einheit: "m/N" },
  ] },
];

function energieeinheitenPruefen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [s1, s2] = sample(rng, EINHEITEN_L1, 2);
    return { intro: [], steps: [...einheitL1(s1!, rng), ...einheitL1(s2!, rng)], context: `einheiten-check 1 ${EINHEITEN_L1.indexOf(s1!)} ${EINHEITEN_L1.indexOf(s2!)}` };
  }
  if (level === 2) {
    const [a, b] = sample(rng, HERLEITEN, 2);
    return { intro: [], steps: [herleiten(a!), herleiten(b!)], context: `einheiten-check 2 ${a!.was} | ${b!.was}` };
  }
  const richtige = sample(rng, PLAUSIBEL.filter((p) => p.ok), 2);
  const falsche = sample(rng, PLAUSIBEL.filter((p) => !p.ok), 2);
  const zeilen = sample(rng, [...richtige, ...falsche], 4);
  const optionen = ["kann stimmen", "kann nicht stimmen"];
  const tab = tabelle(["Formel", "Urteil"], zeilen.map((z) => [[`$${z.formel}$`], [{ gap: "select" as const, options: optionen, answer: z.ok ? 0 : 1, mistakes: [{ option: z.ok ? 1 : 0, message: "Setze für jede Größe ihre Einheit ein. Kommt Joule heraus, also kg mal m² durch s²?" }] }]]));
  const spec = pick(rng, FORMELWAHL);
  return {
    intro: [],
    steps: [
      schritt("Prüfe mit den Einheiten: Kann die Formel eine Energie liefern?", [tab], "Setze für jede Größe ihre Einheit ein. Eine Energie muss auf Joule führen.", zeilen.map((z) => `$${z.formel}$ ${z.ok ? "kann stimmen" : "kann nicht stimmen"}`).join("\n")),
      ...einheitenCheck(spec, rng).steps,
    ],
    context: `einheiten-check 3 ${zeilen.map((z) => z.formel).join("|")} ${FORMELWAHL.indexOf(spec)}`,
  };
}

const ENERGIE_SCHAETZEN_POOL = [
  { frage: "Wie viel Energie steckt ungefähr in einer Tafel Schokolade (100 g)?", wert: 2, einheit: "MJ", vergleich: "Eine Tafel Schokolade (100 g) hat etwa 500 kcal, das sind etwa 2 MJ chemische Energie." },
  { frage: "Wie viel Bewegungsenergie hat ein Auto bei 100 km/h ungefähr?", wert: 400, einheit: "kJ", vergleich: "Ein 1200-kg-Auto bei 100 km/h besitzt etwa 400 kJ Bewegungsenergie." },
  { frage: "Wie viel elektrische Energie bezieht ein Vier-Personen-Haushalt an einem Tag ungefähr?", wert: 10, einheit: "kWh", vergleich: "Ein durchschnittlicher Haushalt bezieht etwa 10 kWh elektrische Energie am Tag." },
  { frage: "Wie viel Höhenenergie hat ein Mensch (60 kg) auf einem 10-m-Sprungturm ungefähr?", wert: 6, einheit: "kJ", vergleich: "Ein 60-kg-Mensch auf 10 m hat etwa 6 kJ Höhenenergie." },
  { frage: "Wie viel chemische Energie speichert eine AA-Alkali-Batterie (Mignonzelle) ungefähr?", wert: 10, einheit: "kJ", vergleich: "Eine typische Alkali-Mignonzelle speichert etwa 10 kJ bis 14 kJ Energie." },
  { frage: "Wie viel elektrische Energie speichert ein voll geladener Smartphone-Akku ungefähr?", wert: 50, einheit: "kJ", vergleich: "Ein Smartphone-Akku mit ca. 4000 mAh bei 3,7 V speichert rund 50 kJ." },
  { frage: "Wie viel thermische Energie wird benötigt, um 1 Liter kaltes Leitungswasser zum Kochen zu bringen?", wert: 350, einheit: "kJ", vergleich: "Um 1 Liter Wasser von 15 °C auf 100 °C zu erwärmen, benötigt man rund 350 kJ." },
  { frage: "Wie viel Energie wird für ein warmes Duschbad (ca. 50 Liter) benötigt?", wert: 7, einheit: "MJ", vergleich: "Für 50 Liter Duschwasser werden etwa 6 bis 8 MJ benötigt." },
  { frage: "Wie viel Bewegungsenergie hat ein gehender Mensch (70 kg, ca. 5 km/h)?", wert: 70, einheit: "J", vergleich: "Ein 70-kg-Fußgänger bei 1,4 m/s hat rund 70 J Bewegungsenergie." },
  { frage: "Wie viel Bewegungsenergie besitzt ein Radfahrer mit Rad (80 kg) bei 20 km/h?", wert: 1200, einheit: "J", vergleich: "Bei ca. 5,6 m/s besitzt das System etwa 1200 J Bewegungsenergie." },
  { frage: "Wie viel Energie wird benötigt, um eine 10-kg-Kiste auf ein 1 m hohes Podest zu heben?", wert: 100, einheit: "J", vergleich: "Hubenergie: 10 kg · 10 N/kg · 1 m = 100 J." },
  { frage: "Wie viel Energie liefert das vollständige Abbrennen eines Teelichts ungefähr?", wert: 600, einheit: "kJ", vergleich: "Ein Teelicht aus ca. 15 g Wachs liefert rund 600 kJ thermische Energie." },
  { frage: "Wie viel elektrische Energie benötigt eine Waschmaschine für einen 60-Grad-Waschgang?", wert: 1, einheit: "kWh", vergleich: "Ein moderner 60-Grad-Waschgang benötigt rund 1 kWh Energie." },
  { frage: "Wie viel Bewegungsenergie besitzt ein voll besetzter ICE (400 t) bei 250 km/h Reisegeschwindigkeit ungefähr?", wert: 1000, einheit: "MJ", vergleich: "Ein 400-Tonnen-Zug bei knapp 70 m/s besitzt etwa 1000 MJ (1 GJ) Bewegungsenergie." },
  { frage: "Wie viel Höhenenergie gewinnt ein 20-kg-Koffer, wenn man ihn in die 3. Etage (10 m) trägt?", wert: 2, einheit: "kJ", vergleich: "20 kg · 10 N/kg · 10 m = 2000 J = 2 kJ." },
  { frage: "Wie viel Energie überträgt eine Mikrowelle mit 800 W Leistung in 2 Minuten Betriebszeit?", wert: 100, einheit: "kJ", vergleich: "800 W · 120 s = 96 kJ ≈ 100 kJ." },
];

function energieEinheitenWechseln(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const vonJ = rng() < 0.5;
    const wert = pick(rng, [
      100, 150, 200, 250, 300, 400, 500, 600, 700, 750, 800, 900, 1000, 1200, 1500, 1800,
      2000, 2400, 2500, 3000, 3500, 4000, 4500, 5000, 6000, 7500, 8000, 9000, 10000, 12000, 15000, 20000,
    ]);
    return {
      intro: [],
      steps: [
        ...einheitUmrechnen({ stufe: 1, wert, von: vonJ ? "J" : "kJ", nach: vonJ ? "kJ" : "J", symbol: "E", kette: vonJ ? [{ zaehler: "1 kJ", nenner: "1000 J" }] : [{ zaehler: "1000 J", nenner: "1 kJ" }] }, rng).steps,
        ...einheitUmrechnen({ stufe: 1, wert: wert * 2, von: vonJ ? "kJ" : "J", nach: vonJ ? "J" : "kJ", symbol: "E", kette: vonJ ? [{ zaehler: "1000 J", nenner: "1 kJ" }] : [{ zaehler: "1 kJ", nenner: "1000 J" }] }, rng).steps,
      ],
      context: `einheiten-wechseln 1 ${wert}${vonJ ? "J" : "kJ"}`,
    };
  }
  if (level === 2) {
    const vonKWh = rng() < 0.5;
    const wert = pick(rng, [
      0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8, 1, 1.2, 1.5, 1.8, 2, 2.4, 2.5, 3,
      3.5, 4, 4.5, 5, 6, 7.5, 8, 9, 10, 12, 15, 18, 20, 25, 30, 50,
    ]);
    const a = einheitUmrechnen({ stufe: 2, wert, von: vonKWh ? "kWh" : "Wh", nach: vonKWh ? "Wh" : "kWh", symbol: "E", kette: vonKWh ? [{ zaehler: "1000 Wh", nenner: "1 kWh" }] : [{ zaehler: "1 kWh", nenner: "1000 Wh" }] }, rng);
    const kwh = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10, 20]);
    const b = einheitUmrechnen({ stufe: 2, wert: kwh, von: "kWh", nach: "MJ", symbol: "E", kette: [{ zaehler: "3,6 MJ", nenner: "1 kWh" }] }, rng);
    return { intro: [], steps: [...a.steps, ...b.steps], context: `einheiten-wechseln 2 ${wert}${vonKWh ? "kWh" : "Wh"} ${kwh}` };
  }
  const [f1, f2] = sample(rng, ENERGIE_SCHAETZEN_POOL, 2);
  const a1 = schaetzen({ stufe: 3, frage: f1.frage, wert: f1.wert, einheit: f1.einheit, vergleich: f1.vergleich }, rng);
  const a2 = schaetzen({ stufe: 3, frage: f2.frage, wert: f2.wert, einheit: f2.einheit, vergleich: f2.vergleich }, rng);
  // die Frage gehört in den Schritt (das Schätzformat legt sie in die Einleitung)
  const mitFrage = (frage: string, st: Step): Step => ({ ...st, instruction: `${frage} ${st.instruction}` });
  return {
    intro: [],
    steps: [mitFrage(f1.frage, a1.steps[0]!), mitFrage(f2.frage, a2.steps[0]!)],
    context: `einheiten-wechseln 3 ${f1.einheit}-${f2.einheit} ${f1.wert}-${f2.wert}`,
  };
}

// ---------------------------------------------------------------------------
// 1.2 Doppelte Proportionalitäten und Leistung

/** Wertepaare für Stufe 1: eine Größe wird verändert, die andere gemessen */
const PROP_SZENEN = [
  { art: "pro", x: "h", xKopf: "$h$ in m", y: "E", yKopf: "$E$ in $\\mathsf{J}$", text: "Eine Kiste wird verschieden hoch gehoben.", xs: [1, 2, 3, 4], f: (x: number, k: number) => k * x, ks: [20, 30, 50, 80, 120] },
  { art: "pro", x: "s", xKopf: "$s$ in m", y: "E", yKopf: "$E$ in $\\mathsf{J}$", text: "Ein Schrank wird mit gleicher Kraft verschieden weit geschoben.", xs: [2, 4, 6, 10], f: (x: number, k: number) => k * x, ks: [40, 60, 90, 150] },
  { art: "pro", x: "m", xKopf: "$m$ in kg", y: "F", yKopf: "$F$ in $\\mathsf{N}$", text: "An einem Kraftmesser hängen verschiedene Massen.", xs: [1, 2, 3, 5], f: (x: number, k: number) => k * x, ks: [9.8, 10] },
  { art: "pro", x: "t", xKopf: "$t$ in s", y: "E", yKopf: "$E$ in $\\mathsf{J}$", text: "Ein Tauchsieder heizt verschieden lange.", xs: [10, 20, 30, 40], f: (x: number, k: number) => k * x, ks: [300, 500, 800] },
  { art: "quad", x: "v", xKopf: "$v$ in $\\mathsf{\\frac{m}{s}}$", y: "E", yKopf: "$E$ in $\\mathsf{J}$", text: "Ein Wagen fährt verschieden schnell.", xs: [1, 2, 3, 4], f: (x: number, k: number) => k * x * x, ks: [1, 2, 3, 5] },
  { art: "offset", x: "m", xKopf: "$m$ in g", y: "l", yKopf: "Federlänge $l$ in cm", text: "An einer Feder hängen verschiedene Massen.", xs: [100, 200, 300, 400], f: (x: number, k: number) => 10 + (k * x) / 100, ks: [2, 3, 4, 5] },
  { art: "invers", x: "m", xKopf: "$m$ in kg", y: "h", yKopf: "$h$ in m", text: "Mit immer gleicher Energie werden verschieden schwere Kisten gehoben.", xs: [2, 4, 5, 10], f: (x: number, k: number) => rund(k / x, 2), ks: [20, 40, 60] },
] as const;

const SO_GROSS = (k: number) => (k === 2 ? "doppelt so groß" : k === 3 ? "dreimal so groß" : k === 4 ? "viermal so groß" : k === 0.5 ? "halb so groß" : k === 1.5 ? "eineinhalbmal so groß" : `${zahl(k)}-mal so groß`);

function proportionalDoppelt(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const pro = rng() < 0.5;
    const sz = pick(rng, PROP_SZENEN.filter((p) => (p.art === "pro") === pro));
    const k = pick(rng, sz.ks as readonly number[]);
    const ys = sz.xs.map((x) => rund(sz.f(x, k), 2));
    const tab = tabelle([sz.xKopf, sz.yKopf], sz.xs.map((x, i) => [[zahl(x)], [zahl(ys[i]!)]]), false);
    const ja = `$${sz.y}$ ist proportional zu $${sz.x}$.`;
    const nein = `$${sz.y}$ ist nicht proportional zu $${sz.x}$.`;
    const unab = { text: `$${sz.y}$ ist unabhängig von $${sz.x}$.`, grund: `Ändert sich $${sz.y}$, wenn sich $${sz.x}$ ändert?` };
    const falsch = pro
      ? [{ text: nein, grund: "Bilde den Quotienten in jeder Zeile. Ist er überall gleich?" }, unab]
      : [{ text: ja, grund: "Bilde den Quotienten in jeder Zeile. Ist er überall gleich?" }, unab];
    return {
      intro: [{ t: "text", parts: [sz.text] }],
      steps: [schritt(`Wie hängt $${sz.y}$ von $${sz.x}$ ab?`, [tab, wahl(rng, pro ? ja : nein, falsch)], `Teile in jeder Zeile den Wert von $${sz.y}$ durch den Wert von $${sz.x}$. Bleibt das Ergebnis gleich?`, pro ? `Die Quotienten sind überall gleich, also ${ja}` : `Die Quotienten sind nicht gleich, also ${nein}`)],
      context: `proportional 1 ${sz.xKopf} ${k} ${pro}`,
    };
  }
  if (level === 2) {
    const sz = pick(rng, [
      { text: "Beim Heben hängt die Höhenenergie $E$ von der Masse $m$ und der Höhe $h$ ab.", a: "m", ae: "kg", b: "h", be: "m", g: 10, as: [2, 3, 4, 5, 8], bs: [1, 2, 3, 4] },
      { text: "Beim Schieben hängt die übertragene Energie $E$ von der Kraft $F$ und dem Weg $s$ ab.", a: "F", ae: "N", b: "s", be: "m", g: 1, as: [20, 30, 40, 60, 80], bs: [2, 3, 4, 5] },
    ]);
    const a = pick(rng, sz.as);
    const b = pick(rng, sz.bs);
    const ax = pick(rng, [2, 3, 4]);
    // 2 und 2 nicht zusammen: dort wäre Summe = Produkt, die falsche Option also richtig
    const bx = pick(rng, [2, 3, 5].filter((x) => !(x === 2 && ax === 2)));
    const E = a * b * sz.g;
    const tab = tabelle([`$${sz.a}$ in ${sz.ae}`, `$${sz.b}$ in ${sz.be}`, "$E$ in $\\mathsf{J}$"], [
      [[zahl(a)], [zahl(b)], [zahl(E)]],
      [[zahl(a * ax)], [zahl(b)], [zahl(E * ax)]],
      [[zahl(a)], [zahl(b * bx)], [zahl(E * bx)]],
    ], false);
    const faktor = ax * bx;
    return {
      intro: [{ t: "text", parts: [sz.text] }, tab],
      steps: [
        schritt("Vergleiche mit der ersten Zeile. Mit welchem Faktor wächst $E$, wenn sich nur eine Größe ändert?", [{ t: "text", parts: [`Zweite Zeile ($${sz.a}$ ändert sich): Faktor `, zahlGap(ax), `. Dritte Zeile ($${sz.b}$ ändert sich): Faktor `, zahlGap(bx)] }],
          "Teile den Wert von $E$ in der zweiten oder dritten Zeile durch den in der ersten.", `Zeile 2: ${zahl(E * ax)} : ${zahl(E)} = ${zahl(ax)}\nZeile 3: ${zahl(E * bx)} : ${zahl(E)} = ${zahl(bx)}`),
        schritt(`Nun wird $${sz.a}$ ${SO_GROSS(ax)} und gleichzeitig $${sz.b}$ ${SO_GROSS(bx)}. Wie groß wird $E$?`, [wahl(rng, `${SO_GROSS(faktor)}.`, [
          { text: `${SO_GROSS(ax + bx)}.`, grund: "Du hast die beiden Faktoren addiert. Wirkt die zweite Änderung auf den schon veränderten Wert?" },
          { text: `${SO_GROSS(Math.max(ax, bx))}.`, grund: "Du hast nur eine der beiden Änderungen beachtet." },
        ])], "Ändere erst die eine Größe, dann die andere. Was passiert mit $E$ jeweils?", `Beide Faktoren wirken nacheinander: ${zahl(ax)} · ${zahl(bx)} = ${zahl(faktor)}`),
      ],
      context: `proportional 2 ${sz.a} ${a} ${b} ${ax} ${bx}`,
    };
  }
  return proportionalAusTabelle(rng);
}

/** Stufe 3: die Abhängigkeit (linear oder quadratisch) aus der Messtabelle erschließen, dann einen neuen Wert vorhersagen */
const PROP_GESETZE = [
  { text: "Ein Wagen fährt mit verschiedenen Massen und Geschwindigkeiten. Gemessen wird seine Bewegungsenergie $E$.", a: "m", ae: "\\mathsf{kg}", as: [2, 4, 6, 8, 10], b: "v", be: "\\mathsf{\\frac{m}{s}}", bs: [2, 3, 4], n: 2, k: 0.5 },
  { text: "Verschiedene Federn werden verschieden weit gedehnt. Gemessen wird die Spannenergie $E$. Dabei ist $D$ die Federhärte und $s$ die Verlängerung.", a: "D", ae: "\\mathsf{\\frac{N}{m}}", as: [100, 200, 300, 400], b: "s", be: "\\mathsf{m}", bs: [0.1, 0.2, 0.3], n: 2, k: 0.5 },
  { text: "Kisten mit verschiedenen Massen werden verschieden hoch gehoben. Gemessen wird die Höhenenergie $E$.", a: "m", ae: "\\mathsf{kg}", as: [2, 3, 5, 8], b: "h", be: "\\mathsf{m}", bs: [1, 2, 3], n: 1, k: 10 },
] as const;

function proportionalAusTabelle(rng: Rng): Gen {
  const g = pick(rng, PROP_GESETZE);
  const a0 = pick(rng, g.as as readonly number[]);
  const b0 = pick(rng, g.bs as readonly number[]);
  const fa = pick(rng, [2, 3]);
  const fb = pick(rng, [2, 3]);
  const energie = (a: number, b: number) => Number((g.k * a * b ** g.n).toPrecision(6));
  const E0 = energie(a0, b0);
  const [ca, cb] = pick(rng, [2, 4, 5, 10].flatMap((x) => [2, 4, 5].map((y) => [x, y] as const)).filter(([x, y]) => x !== fa && y !== fb));
  const neu = energie(a0 * ca, b0 * cb);
  const tab = tabelle([`$${g.a}$ in $${g.ae}$`, `$${g.b}$ in $${g.be}$`, "$E$ in $\\mathsf{J}$"], [
    [[zahl(a0)], [zahl(b0)], [zahl(E0, 4)]],
    [[zahl(a0 * fa)], [zahl(b0)], [zahl(energie(a0 * fa, b0), 4)]],
    [[zahl(a0)], [zahl(b0 * fb)], [zahl(energie(a0, b0 * fb), 4)]],
  ], false);
  const richtig = g.n === 2 ? `$E$ ist proportional zu $${g.b}^{2}$.` : `$E$ ist proportional zu $${g.b}$.`;
  const andere = [
    ...(g.n === 2 ? [{ text: `$E$ ist proportional zu $${g.b}$.`, grund: `Vergleiche die erste und die dritte Zeile: Wächst $E$ mit demselben Faktor wie $${g.b}$?` }]
      : [{ text: `$E$ ist proportional zu $${g.b}^{2}$.`, grund: `Vergleiche die erste und die dritte Zeile: Wächst $E$ mit dem Quadrat des Faktors von $${g.b}$?` }]),
    { text: `$E$ ist antiproportional zu $${g.b}$.`, grund: `Wird $E$ kleiner, wenn $${g.b}$ größer wird?` },
  ];
  const fehler = echteFehler(neu, [
    [g.n === 2 ? E0 * ca * cb : E0 * ca * cb * cb, `Prüfe in der Tabelle noch einmal, wie $E$ von $${g.b}$ abhängt.`],
    [E0 * ca, `Du hast nur $${g.a}$ beachtet. Was ist mit $${g.b}$?`],
    [E0 * cb ** g.n, `Du hast nur $${g.b}$ beachtet. Was ist mit $${g.a}$?`],
    [E0 * (ca + cb ** g.n), "Du hast die Faktoren addiert. Wirkt die zweite Änderung auf den schon veränderten Wert?"],
  ]);
  return {
    intro: [{ t: "text", parts: [g.text] }, tab],
    steps: [
      schritt(`Wie hängt $E$ von $${g.b}$ ab?`, [wahl(rng, richtig, andere)],
        `Suche zwei Zeilen, in denen sich nur $${g.b}$ ändert. Mit welchem Faktor wächst $${g.b}$, mit welchem $E$?`,
        `$${g.b}$ wird mit ${zahl(fb)} malgenommen, $E$ mit ${zahl(fb ** g.n)}. Also: ${richtig}`),
      schritt(`Wie groß ist $E$ für $${g.a} = ${zahl(a0 * ca).replace(",", "{,}")}\\,${g.ae}$ und $${g.b} = ${zahl(b0 * cb).replace(",", "{,}")}\\,${g.be}$?`,
        [zahlFeld(neu, "J", { label: "$E =$", relTolerance: 0.01, fehler: fehler.map((f) => ({ wert: f.value, frage: f.message })) })],
        `Gehe von der ersten Zeile aus: Mit welchem Faktor ändert sich $${g.a}$, mit welchem $${g.b}$?`,
        `Faktor für $${g.a}$: ${zahl(ca)}, Faktor für $${g.b}$: ${zahl(cb)}\n${zahl(E0, 4)} J · ${zahl(ca)} · ${zahl(cb)}${g.n === 2 ? "²" : ""} = ${zahl(neu, 6)} J`),
    ],
    context: `proportional 3 ${g.b} ${a0} ${b0} ${fa} ${fb} ${ca} ${cb}`,
  };
}

function ekinDiagramm(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Masse und Geschwindigkeit so, dass der abzulesende Wert auf einer Gitterlinie liegt
    const faelle: { m: number; v: number; E: number; yStep: number; yMax: number }[] = [];
    for (const m of [1, 2, 4, 5, 6, 8, 10, 12, 16, 20]) for (const v of [2, 3, 4, 5, 6, 7]) {
      const E = 0.5 * m * v * v;
      const yStep = [1, 2, 5, 10, 20, 50, 100].find((s) => s >= (0.5 * m * 64) / 16) ?? 100;
      const yMax = Math.ceil((0.5 * m * 64) / yStep) * yStep;
      if (E % yStep === 0 && E >= 3 * yStep) faelle.push({ m, v, E, yStep, yMax });
    }
    const { m, v, E, yStep, yMax } = pick(rng, faelle);
    const nachV = rng() < 0.5;
    const graph: Content = { t: "coord", xMin: 0, xMax: 8, xStep: 1, yMin: 0, yMax, yStep, yLabelEvery: yStep * 2, xLabel: "v in m/s", yLabel: "$E$ in J", grid: true, graphs: [{ fn: `${0.5 * m}*x^2` }] };
    return {
      intro: [{ t: "text", parts: [`Das Diagramm zeigt die Bewegungsenergie eines Körpers mit ${zahl(m)} kg über der Geschwindigkeit.`] }],
      steps: [nachV
        ? schritt(`Bei welcher Geschwindigkeit hat der Körper ${zahl(E)} J Bewegungsenergie? Lies ab.`, [graph, zahlFeld(v, "m/s", { label: "$v =$", tolerance: 0.25 })], "Suche den Wert auf der Energieachse, gehe waagerecht bis zur Kurve und dann senkrecht nach unten.", `Die Kurve erreicht ${zahl(E)} J bei $${zahl(v)}\\,\\mathsf{\\frac{m}{s}}$.`)
        : schritt(`Lies die Bewegungsenergie bei $${zahl(v)}\\,\\mathsf{\\frac{m}{s}}$ ab.`, [graph, zahlFeld(E, "J", { label: "$E =$", tolerance: yStep * 0.3 })], "Suche den Wert auf der waagerechten Achse, gehe senkrecht bis zur Kurve und dann waagerecht zur Energieachse.", `Bei $${zahl(v)}\\,\\mathsf{\\frac{m}{s}}$ ist die Bewegungsenergie ${zahl(E)} J.`)],
      context: `ekin-diagramm 1 ${m} ${v} ${nachV ? "v" : "E"}`,
    };
  }
  if (level === 2) {
    const m = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]);
    const vs = pick(rng, [
      [1, 2, 3, 4, 5],
      [2, 3, 4, 5, 6],
      [1, 2, 4, 6, 8],
      [2, 4, 6, 8, 10],
    ]);
    const es = vs.map((v) => 0.5 * m * v * v);
    const missing = pick(rng, [[1, 3], [0, 2], [1, 4], [2, 3], [0, 3], [1, 2]]);
    const rows = vs.map((v, i) => [[zahl(v)], missing.includes(i) ? [zahlGap(es[i]!, { relTolerance: 0.02 })] : [zahl(es[i]!)]]);
    const xStep = vs[4]! <= 6 ? 1 : 2;
    const xMax = Math.ceil((vs[4]! + 1) / xStep) * xStep;
    const rawStep = Math.max(1, es[4]! / 8);
    const niceSteps = [1, 2, 5, 10, 20, 25, 50, 100, 200];
    const yStep = niceSteps.find((s) => s >= rawStep) ?? 100;
    const yMax = Math.ceil(es[4]! / yStep) * yStep;
    const graph: Content = { t: "coord", xMin: 0, xMax, xStep, yMin: 0, yMax, yStep, xLabel: "v in m/s", yLabel: "$E$ in J", grid: true, dots: vs.map((v, i) => [v, es[i]!] as [number, number]) };
    return {
      intro: [{ t: "text", parts: [`Die Bewegungsenergie eines Körpers (${zahl(m)} kg) hängt von der Geschwindigkeit ab.`, "Ergänze die fehlenden Werte und erkenne die Form des Graphen."] }],
      steps: [
        schritt("Ergänze die fehlenden Werte in der Tabelle.", [tabelle(["$v$ in $\\mathsf{\\frac{m}{s}}$", "$E$ in $\\mathsf{J}$"], rows, false)], "Setze die Geschwindigkeit in die Formel ein: E = 0,5 · m · v².", `Die fehlenden Werte sind ${zahl(es[missing[0]!]!)} J und ${zahl(es[missing[1]!]!)} J.`),
        schritt("Welche Form hat der Graph?", [graph, wahl(rng, "Eine Parabel.", [
          WG("Eine Ursprungsgerade.", "Wächst E bei jedem Schritt von v um gleich viel? Vergleiche die Abstände."),
          WG("Eine waagerechte Gerade.", "Bleibt die Energie gleich, wenn v größer wird?"),
          WG("Eine fallende Gerade.", "Wird die Energie kleiner, wenn der Körper schneller wird?"),
        ])], "Vergleiche die Abstände der Werte: Werden sie immer größer?", "Die Energie wächst mit dem Quadrat der Geschwindigkeit, das ergibt eine Parabel."),
      ],
      context: `ekin-diagramm 2 ${m} ${vs.join(",")}`,
    };
  }
  return ekinLinear(rng);
}

/** Messstellen für w = v² mit Verdopplungspaaren */
const EKIN_W = [[4, 8, 16, 24, 32], [2, 4, 8, 12, 16], [4, 8, 12, 16, 24], [2, 4, 6, 8, 12], [4, 6, 8, 12, 16]];

/** Fälle für Stufe 3: alle Messwerte liegen genau auf den Gitterlinien */
const EKIN_FAELLE = [1, 2, 4, 5, 6, 8, 10, 12, 16, 20].flatMap((m) => EKIN_W.flatMap((ws) => {
  const es = ws.map((w) => (m * w) / 2);
  const oben = es[es.length - 1]!;
  const yStep = [0.5, 1, 2, 4, 5, 8, 10, 16, 20, 32, 40].find((s) => oben / s <= 12 && es.every((e) => Number.isInteger(e / s)));
  return yStep && oben / yStep >= 4 ? [{ m, ws, es, yStep, yMax: oben + yStep }] : [];
}));

/** Stufe 3: E über w = v² auftragen, Zusammenhang erkennen, aus der Steigung die Masse bestimmen */
function ekinLinear(rng: Rng): Gen {
  const { m, ws, es, yStep, yMax } = pick(rng, EKIN_FAELLE);
  const setzen = pick(rng, [[1, 3], [0, 2], [2, 4], [1, 4]]);
  const punkte = ws.map((w, i) => [w, es[i]!] as [number, number]);
  const xMax = ws[ws.length - 1]! + 2;
  const namen = ["P₁", "P₂", "P₃", "P₄", "P₅"];
  const diagramm = (extra: Record<string, unknown>): Content =>
    ({ t: "coord", xMin: 0, xMax, xStep: 2, xLabelEvery: 4, yMin: 0, yMax, yStep, yLabelEvery: yStep * 2, xLabel: "w in m²/s²", yLabel: "$E$ in J", grid: true, ...extra }) as Content;
  const tab = tabelle(["Punkt", ...namen], [
    [["$w$ in $\\mathsf{\\frac{m^{2}}{s^{2}}}$"], ...ws.map((w) => [zahl(w)])],
    [["$E$ in $\\mathsf{J}$"], ...es.map((e) => [zahl(e)])],
  ], true);
  // ein Paar aus der Tabelle, bei dem sich w verdoppelt
  const i = ws.findIndex((w) => ws.includes(2 * w));
  const j = ws.indexOf(2 * ws[i]!);
  const paar = `Vergleiche $w = ${zahl(ws[i]!)}$ und $w = ${zahl(ws[j]!)}$ in der Tabelle`;
  const k = m / 2;
  const last = ws.length - 1;
  return {
    intro: [{ t: "text", parts: ["Bei einem Wagen wurde die Bewegungsenergie $E$ gemessen. Aufgetragen wird $E$ über $w = v^{2}$."] }],
    steps: [
      schritt(`Trage ein: ${setzen.map((n) => `${namen[n]} mit $w = ${zahl(ws[n]!)}\\,\\mathsf{\\frac{m^{2}}{s^{2}}}$ und $E = ${zahl(es[n]!)}\\,\\mathsf{J}$`).join(", ")}.`,
        [diagramm({ place: setzen.map((n) => ({ gap: "gridpoint", label: namen[n]!, answer: punkte[n]! })), dots: punkte.filter((_, n) => !setzen.includes(n)) })],
        "Suche zuerst den Wert von $w$ auf der waagerechten Achse, dann den Wert von $E$ auf der senkrechten Achse.",
        setzen.map((n) => `${namen[n]}: (${zahl(ws[n]!)} | ${zahl(es[n]!)})`).join("\n")),
      schritt("Wie hängt $E$ von $w$ ab?", [tab, diagramm({ dots: punkte }), wahl(rng, "$E$ ist proportional zu $w$.", [
        WG("$E$ ist proportional zu $w^{2}$.", `${paar}: Wird $E$ dabei viermal so groß?`),
        WG("$E$ ist antiproportional zu $w$.", `${paar}: Wird $E$ dabei halb so groß?`),
      ])], "Was geschieht mit $E$, wenn sich $w$ verdoppelt?", `Verdoppelt sich $w$, verdoppelt sich $E$: von ${zahl(es[i]!)} J auf ${zahl(es[j]!)} J. Also ist $E$ proportional zu $w$.`),
      schritt("Für die Gerade gilt $E = k \\cdot w$. Bestimme damit die Masse des Wagens.",
        [diagramm({ dots: punkte, graphs: [{ fn: `${k}*x` }] }), zahlFeld(m, "kg", { label: "$m =$", relTolerance: 0.02, fehler: [
          { wert: k, frage: "Das ist die Steigung $k$. Vergleiche $E = k \\cdot w$ mit der Formel für die Bewegungsenergie: Welcher Faktor steht vor der Masse?" },
          { wert: k / 2, frage: "Vergleiche $k$ mit $\\frac{1}{2} \\cdot m$. Ist die Masse größer oder kleiner als $k$?" },
        ] })],
        "Lies an einem Punkt der Geraden $w$ und $E$ ab und berechne $k$. Vergleiche dann mit $E = \\frac{1}{2} \\cdot m \\cdot v^{2}$.",
        `Steigung:\n$k = \\frac{E}{w}$\n${zahl(es[last]!)} J : $${zahl(ws[last]!)}\\,\\mathsf{\\frac{m^{2}}{s^{2}}}$ = ${zahl(k)} kg\nWegen $k = \\frac{1}{2} \\cdot m$ ist $m = 2 \\cdot k$ = ${zahl(m)} kg.`),
    ],
    context: `ekin-diagramm 3 ${m} ${ws.join(",")} ${setzen.join("")}`,
  };
}

const LEISTUNGEN = [
  { wer: "ein Aufzug", E: 30000, t: 10, ts: [5, 10, 15, 20] },
  { wer: "ein Wasserkocher", E: 180000, t: 120, ts: [60, 120, 180, 240] },
  { wer: "eine Bohrmaschine", E: 1500, t: 1, ts: [1, 2, 3, 5] },
  { wer: "ein Föhn", E: 60000, t: 60, ts: [30, 60, 90, 120] },
  { wer: "ein Staubsauger", E: 42000, t: 60, ts: [30, 60, 90, 120] },
  { wer: "eine Lampe", E: 600, t: 60, ts: [10, 30, 60, 120] },
  { wer: "ein Fernseher", E: 3000, t: 60, ts: [15, 30, 60, 120] },
  { wer: "eine Mikrowelle", E: 90000, t: 60, ts: [30, 60, 90, 120] },
  { wer: "ein Handrührgerät", E: 12000, t: 60, ts: [15, 30, 60, 120] },
  { wer: "eine Waschmaschine", E: 720000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "ein E-Scooter", E: 540000, t: 1800, ts: [600, 1200, 1800, 3600] },
  { wer: "ein Kühlschrank", E: 432000, t: 3600, ts: [900, 1800, 3600, 7200] },
  { wer: "ein Trockner", E: 1800000, t: 1800, ts: [600, 1200, 1800, 3600] },
  { wer: "ein Geschirrspüler", E: 1260000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "ein Backofen", E: 2160000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "eine Heizung", E: 3600000, t: 1800, ts: [600, 1200, 1800, 3600] },
  { wer: "ein Laptop", E: 180000, t: 3600, ts: [900, 1800, 3600, 7200] },
  { wer: "ein 3D-Drucker", E: 360000, t: 1800, ts: [600, 1200, 1800, 2400] },
  { wer: "ein Aquarium", E: 252000, t: 3600, ts: [900, 1800, 3600, 7200] },
  { wer: "ein Springbrunnen", E: 90000, t: 1800, ts: [300, 600, 900, 1800] },
  { wer: "ein Rasenmäher", E: 270000, t: 1800, ts: [600, 1200, 1800, 2400] },
];

function leistungBerechnen(level: Level, rng: Rng): Gen {
  const item = pick(rng, LEISTUNGEN);
  const t = pick(rng, item.ts);
  const P_nom = Math.round(item.E / item.t);
  const E = P_nom * t;
  const s = { wer: item.wer, E, t, P: P_nom };
  if (level === 1) {
    return rechneF({
      kontext: `leistung 1 ${s.wer} ${s.E} ${s.t}`,
      aufgabe: `${cap(s.wer)} überträgt ${zahl(s.E)} J in ${zahl(s.t)} s. Wie groß ist die Leistung?`,
      gegeben: [G("E", "Energie", s.E, "J"), G("t", "Zeit", s.t, "s")],
      gesucht: ["P", "Leistung", "W"],
      formel: F9("P = \\frac{E}{t}", "E/t", ["P", "E", "t"], [
        vertauscht("P = E \\cdot t", "Die Leistung ist Energie pro Zeit, also geteilt."),
        vertauscht("P = t / E", "Die Zeit steht oben, die Energie unten."),
      ], undefined, "Die Leistung sagt, wie viel Energie in jeder Sekunde übertragen wird."),
      antwort: "Die Leistung beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
      tipp: `${zahl(s.E)} J verteilen sich auf ${zahl(s.t)} s. Wie viel Energie ist das in einer Sekunde?`,
    }, level, rng, [
      [s.E * s.t, "Wird die Leistung größer, wenn dieselbe Energie länger braucht?"],
      [s.t / s.E, "Was wird durch was geteilt? Gesucht ist Energie je Sekunde."],
    ]);
  }
  if (level === 2) {
    const nachE = rng() < 0.5;
    if (nachE) {
      return rechneF({
        kontext: `leistung 2 E ${s.wer} ${s.E} ${s.t}`,
        aufgabe: `${cap(s.wer)} arbeitet mit ${zahl(s.P)} W. Wie viel Energie überträgt ${pronomen(s.wer)} in ${zahl(s.t)} s?`,
        gegeben: [G("P", "Leistung", s.P, "W"), G("t", "Zeit", s.t, "s")],
        gesucht: ["E", "Energie", "J"],
        formel: F9("P = \\frac{E}{t}", "E/t", ["P", "E", "t"], [
          vertauscht("P = E \\cdot t", "Ist die Leistung größer, wenn dieselbe Energie länger braucht?"),
          vertauscht("P = t / E", "Wird die Leistung kleiner, wenn mehr Energie übertragen wird?"),
        ], "P*t", "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
        antwort: "Die Energie beträgt {wert}.",
        zusammen: true,
        tipp: `${zahl(s.P)} W heißt: ${zahl(s.P)} J in jeder Sekunde. Wie viel ist das in ${zahl(s.t)} s?`,
      }, level, rng, [
        [s.P / s.t, "Wird in längerer Zeit weniger Energie übertragen?"],
        [s.t / s.P, "Wird mit größerer Leistung weniger Energie übertragen?"],
        [s.P + s.t, "Leistung und Zeit haben verschiedene Einheiten. Darf man sie addieren?"],
      ], true);
    }
    return rechneF({
      kontext: `leistung 2 t ${s.wer} ${s.E} ${s.t}`,
      aufgabe: `${cap(s.wer)} überträgt ${zahl(s.E)} J mit ${zahl(s.P)} W. Wie lange dauert das?`,
      gegeben: [G("E", "Energie", s.E, "J"), G("P", "Leistung", s.P, "W")],
      gesucht: ["t", "Zeit", "s"],
      formel: F9("P = \\frac{E}{t}", "E/t", ["P", "E", "t"], [
        vertauscht("P = E \\cdot t", "Ist die Leistung größer, wenn dieselbe Energie länger braucht?"),
        vertauscht("P = t / E", "Wird die Leistung kleiner, wenn mehr Energie übertragen wird?"),
      ], "E/P", "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
      antwort: "Die Zeit beträgt {wert}.",
      zusammen: true,
      tipp: `In jeder Sekunde fließen ${zahl(s.P)} J. Wie oft passt das in ${zahl(s.E)} J?`,
    }, level, rng, [
      [s.E * s.P, "Dauert es länger, wenn die Leistung größer ist?"],
      [s.P / s.E, "Was wird durch was geteilt? Mehr Energie soll länger dauern."],
    ], true);
  }
  const masse = pick(rng, HEBEN);
  const h = pick(rng, masse.hs);
  const tHeben = pick(rng, [2, 3, 4, 5, 8, 10]);
  return rechneF({
    kontext: `leistung 3 ${masse.wer} ${masse.m} ${h} ${tHeben}`,
    aufgabe: `${cap(masse.wer)} mit ${zahl(masse.m)} kg wird in ${zahl(tHeben)} s um ${zahl(h)} m hoch gehoben. $g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$. Welche Leistung wird dabei erbracht?`,
    gegeben: [G("m", "Masse", masse.m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe", h, "m"), G("t", "Zeit", tHeben, "s")],
    gesucht: ["P", "Leistung", "W"],
    formel: F9("P = \\frac{m \\cdot g \\cdot h}{t}", "m*g*h/t", ["P", "m", "g", "h", "t"], [
      vertauscht("P = m \\cdot g \\cdot h \\cdot t", "Die Zeit steht im Nenner."),
      vertauscht("P = t / (m \\cdot g \\cdot h)", "Die Zeit steht im Zähler."),
    ], undefined, "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?"),
    antwort: "Die Leistung beträgt {wert}.",
    zusammen: true,
    tipp: `Wie viel Höhenenergie bekommen ${zahl(masse.m)} kg auf ${zahl(h)} m, und wie viel ist das je Sekunde?`,
  }, level, rng, [
    [(masse.m * h) / tHeben, "Der Ortsfaktor fehlt. Welche Kraft hebt die Last?"],
    [masse.m * 9.81 * h, "Das ist die Höhenenergie. Gefragt ist, wie viel davon in jeder Sekunde übertragen wird."],
    [masse.m * 9.81 * h * tHeben, "Wird die Leistung größer, wenn das Heben länger dauert?"],
  ], true);
}

/** Geräte mit eindeutigen, verschiedenen Leistungen (W) */
const LEISTUNG_GERAETE = [
  { name: "die LED-Lampe", text: "LED-Lampe (8 W)", P: 8 },
  { name: "das Küchenradio", text: "Küchenradio (25 W)", P: 25 },
  { name: "der Fernseher", text: "Fernseher (0,1 kW)", P: 100 },
  { name: "der Kühlschrank", text: "Kühlschrank (150 W)", P: 150 },
  { name: "die Mikrowelle", text: "Mikrowelle (0,8 kW)", P: 800 },
  { name: "der Staubsauger", text: "Staubsauger (900 W)", P: 900 },
  { name: "der Föhn", text: "Föhn (1,8 kW)", P: 1800 },
  { name: "der Wasserkocher", text: "Wasserkocher (2200 W)", P: 2200 },
  { name: "der Elektroherd", text: "Elektroherd (7 kW)", P: 7000 },
  { name: "der Durchlauferhitzer", text: "Durchlauferhitzer (21 000 W)", P: 21000 },
];

function leistungEinheiten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const w = pick(rng, [40, 60, 150, 250, 750, 800, 1200, 1500, 1800, 2000, 2200, 2400, 3500]);
    const mw = pick(rng, [0.5, 0.8, 1.5, 2, 2.5, 3, 4, 5, 6, 8]);
    const kw = pick(rng, [0.5, 1.5, 2.5, 3, 7, 11, 22, 45, 80]);
    const gross = rng() < 0.5;
    const erst = einheitUmrechnen({ stufe: 1, wert: w, von: "W", nach: "kW", symbol: "P", kette: [{ zaehler: "1 kW", nenner: "1000 W" }] }, rng);
    const dann = gross
      ? einheitUmrechnen({ stufe: 1, wert: mw, von: "MW", nach: "kW", symbol: "P", kette: [{ zaehler: "1000 kW", nenner: "1 MW" }] }, rng)
      : einheitUmrechnen({ stufe: 1, wert: kw, von: "kW", nach: "W", symbol: "P", kette: [{ zaehler: "1000 W", nenner: "1 kW" }] }, rng);
    return { intro: [], steps: [...erst.steps, ...dann.steps], context: `leistung-einheiten 1 ${w} ${gross ? `${mw}MW` : `${kw}kW`}` };
  }
  if (level === 2) {
    const vorrat: KorbKarte[] = [
      { text: "eine LED-Lampe", korb: 0 }, { text: "ein Handy-Ladegerät", korb: 0 }, { text: "ein Laptop", korb: 0 }, { text: "ein Fernseher", korb: 0 },
      { text: "ein Elektroherd mit allen Platten", korb: 1 }, { text: "ein Durchlauferhitzer für die Dusche", korb: 1 }, { text: "der Motor eines Autos", korb: 1 }, { text: "der Motor eines Motorrads", korb: 1 },
      { text: "eine große Windkraftanlage", korb: 2 }, { text: "ein Kohlekraftwerk", korb: 2 }, { text: "ein fahrender ICE", korb: 2 },
    ];
    const k = koerbe(rng, ["Watt (bis einige hundert W)", "Kilowatt (kW)", "Megawatt (MW)"], vorrat, 6);
    return {
      intro: [{ t: "text", parts: ["Ordne die Geräte nach der Größenordnung ihrer Leistung."] }],
      steps: [schritt("Ordne jedem Gerät den passenden Bereich zu.", [k], "Vergleiche mit etwas, dessen Leistung du kennst, zum Beispiel mit einer Lampe.", "Watt: kleine Geräte. Kilowatt: Herd, Durchlauferhitzer und Fahrzeugmotoren. Megawatt: Kraftwerke, Windräder und große Züge.")],
      context: `leistung-einheiten 2 ${k.left.join("|")}`,
    };
  }
  const geordnet = sample(rng, LEISTUNG_GERAETE, 4).sort((a, b) => a.P - b.P);
  const zeit = pick(rng, [1, 2, 5, 10]);
  const oben = geordnet[3]!;
  const E = (oben.P * zeit * 60) / 1000;
  return {
    intro: [{ t: "text", parts: ["Vier Geräte werden nacheinander betrachtet."] }],
    steps: [
      schritt("Ordne die Geräte nach ihrer Leistung von klein nach groß.", [ordnen(rng, geordnet.map((g) => g.text), "von klein nach groß")], "Rechne zuerst alle Angaben in dieselbe Einheit um.", geordnet.map((g) => `${g.text}`).join(" < ")),
      schritt(`Wie viel Energie überträgt ${oben.name} in ${zahl(zeit)} min?`, [zahlFeld(E, "kJ", { label: "$E =$", relTolerance: 0.01, fehler: [{ wert: (oben.P * zeit) / 1000, frage: "Die Zeit steht in Minuten. Wie viele Sekunden sind das?" }] })], "Energie ist Leistung mal Zeit. Rechne die Zeit in Sekunden um.", `${zahl(oben.P)} W · ${zahl(zeit * 60)} s = ${zahl(oben.P * zeit * 60)} J = ${zahl(E)} kJ`),
    ],
    context: `leistung-einheiten 3 ${geordnet.map((g) => g.name).join("|")} ${zeit}`,
  };
}

const SCHNELLER = "Kürzere Zeit bei gleicher Energie bedeutet größere Leistung.";
const vergleich = (frage: string, richtig: string, andere: string, mythos: [string, string]): Frage => ({
  frage, richtig,
  falsch: [
    WG(andere, "Wer braucht für dieselbe Energie länger? Ist die Leistung dann größer oder kleiner?"),
    WG("Beide haben die gleiche Leistung.", "Die Energie ist gleich. Sind auch die Zeiten gleich?"),
    WG(mythos[0], mythos[1]),
  ],
  hint: "Die Energie ist bei beiden gleich. Was sagt dann die Zeit über die Leistung?",
  erklaerung: SCHNELLER,
});

/** Stufe 1: gleiche Energie (gleiche Last, gleiche Höhe, gleicher Akku), verschiedene Zeit */
const VERGLEICH_FRAEGE: Frage[] = [
  vergleich("Zwei Personen mit gleicher Masse steigen dieselbe Treppe hinauf. Mia braucht 5 s, Tim 15 s. Wer hat die größere Leistung?", "Mia.", "Tim.", ["Wer weiter oben ankommt.", "Beide kommen oben in derselben Höhe an. Welche Angabe unterscheidet sie?"]),
  vergleich("Zwei Kinder tragen gleich schwere Bücherstapel die gleiche Höhe hinauf und sind selbst gleich schwer. Ali braucht 20 s, Ben 40 s. Wer hat die größere Leistung?", "Ali.", "Ben.", ["Das hängt von der Treppe ab.", "Die Treppe ist für beide dieselbe. Welche Angabe unterscheidet sie?"]),
  vergleich("Zwei Motoren heben dieselbe Kiste gleich hoch. Motor A braucht 2 s, Motor B 8 s. Welcher hat die größere Leistung?", "Motor A.", "Motor B.", ["Motor B, weil er länger läuft.", "Kommt es darauf an, wie lange der Motor läuft, oder wie viel Energie er pro Sekunde überträgt?"]),
  vergleich("Zwei Kräne heben dieselbe Last gleich hoch. Kran A braucht 40 s, Kran B 10 s. Welcher hat die größere Leistung?", "Kran B.", "Kran A.", ["Kran A, weil er höher ist.", "Beide heben die Last gleich hoch. Welche Angabe unterscheidet sie?"]),
  vergleich("Zwei Pumpen füllen denselben Behälter auf dem Dach mit Wasser. Pumpe A braucht 10 min, Pumpe B 30 min. Welche hat die größere Leistung?", "Pumpe A.", "Pumpe B.", ["Pumpe B, weil sie mehr Wasser fördert.", "Beide füllen denselben Behälter. Wie viel Wasser fördert jede?"]),
  vergleich("Zwei Aufzüge bringen dieselben Personen in denselben Stock. Aufzug A braucht 12 s, Aufzug B 30 s. Welcher hat die größere Leistung?", "Aufzug A.", "Aufzug B.", ["Aufzug B, weil er ruhiger fährt.", "Wie ruhig er fährt, sagt nichts über die Energie pro Sekunde."]),
  vergleich("Zwei Seilwinden ziehen denselben Sack gleich hoch. Winde A braucht 25 s, Winde B 5 s. Welche hat die größere Leistung?", "Winde B.", "Winde A.", ["Winde A, weil sie länger zieht.", "Entscheidet die Dauer allein, oder die Energie pro Sekunde?"]),
  vergleich("Zwei Ladegeräte laden denselben leeren Akku voll. Gerät A braucht 1 h, Gerät B 3 h. Welches überträgt pro Sekunde mehr Energie?", "Gerät A.", "Gerät B.", ["Gerät B, weil es größer ist.", "Die Größe sagt nichts über die Energie pro Sekunde."]),
  vergleich("Zwei Wasserkocher erhitzen gleich viel Wasser auf die gleiche Temperatur, ohne Energie an die Umgebung abzugeben. Kocher A braucht 5 min, Kocher B 2 min. Welcher hat die größere Leistung?", "Kocher B.", "Kocher A.", ["Kocher A, weil er länger heizt.", "Beide liefern die gleiche Energie ins Wasser. Was unterscheidet sie?"]),
];

/** Stufe 3: zwei Geräte mit Leistung und Laufzeit; die größere Leistung braucht nicht immer mehr Energie */
const PAARE: { a: [string, number, number, string]; b: [string, number, number, string] }[] = [
  { a: ["Wasserkocher", 2000, 120, "2 min"], b: ["Fernseher", 100, 10800, "3 h"] },
  { a: ["Föhn", 1800, 300, "5 min"], b: ["Router", 10, 86400, "24 h"] },
  { a: ["Toaster", 900, 180, "3 min"], b: ["Laptop", 50, 14400, "4 h"] },
  { a: ["Staubsauger", 800, 900, "15 min"], b: ["Kühlschrank", 100, 86400, "24 h"] },
  { a: ["Mikrowelle", 800, 240, "4 min"], b: ["Spielekonsole", 150, 7200, "2 h"] },
  { a: ["Herdplatte", 1500, 600, "10 min"], b: ["Aquarienpumpe", 15, 86400, "24 h"] },
  { a: ["Durchlauferhitzer", 18000, 360, "6 min"], b: ["Fernseher", 100, 10800, "3 h"] },
  { a: ["Backofen", 2500, 3600, "1 h"], b: ["Router", 10, 86400, "24 h"] },
  { a: ["Wasserkocher", 2000, 300, "5 min"], b: ["Nachtlicht", 1, 43200, "12 h"] },
  { a: ["Bügeleisen", 2200, 1200, "20 min"], b: ["Ladegerät", 5, 28800, "8 h"] },
  { a: ["Haartrockner", 1600, 600, "10 min"], b: ["Radio", 8, 36000, "10 h"] },
  { a: ["Heizlüfter", 2000, 7200, "2 h"], b: ["Kühlschrank", 100, 86400, "24 h"] },
  { a: ["Kaffeemaschine", 1200, 360, "6 min"], b: ["Bildschirm", 30, 28800, "8 h"] },
];

/** Alltagsfragen: entweder zählt die ganze Energie oder die Leistung in jedem Augenblick */
const VERGLEICH_ALLTAG: { gesamt: boolean; frage: string; tipp: string }[] = [
  { gesamt: true, frage: "Welches Gerät treibt die Stromrechnung stärker nach oben?", tipp: "Wird auf der Stromrechnung die Menge der Energie oder die Leistung bezahlt?" },
  { gesamt: true, frage: "Die Geräte laufen an einem vollen Speicher. Welches entleert ihn stärker?", tipp: "Was nimmt aus dem Speicher ab: eine Menge an Energie oder eine Leistung?" },
  { gesamt: false, frage: "Welches Gerät belastet während des Betriebs die Sicherung stärker?", tipp: "Die Sicherung merkt nur, was gerade fließt. Spielt die Laufzeit dafür eine Rolle?" },
  { gesamt: false, frage: "Welches Gerät braucht das Kabel, das mehr Energie auf einmal durchlassen kann?", tipp: "Das Kabel muss das aushalten, was in jedem Augenblick durchfließt. Zählt dafür die Laufzeit?" },
];

function aussageVergleich(rng: Rng): Gen {
  const paar = pick(rng, PAARE);
  const [na, Pa, ta, tta] = paar.a;
  const [nb, Pb, tb, ttb] = paar.b;
  const Ea = (Pa * ta) / 1000;
  const Eb = (Pb * tb) / 1000;
  const q = pick(rng, VERGLEICH_ALLTAG);
  const gesamt = q.gesamt;
  const pGrund = `Gerät ${Pa > Pb ? "A" : "B"}, weil seine Leistung größer ist.`;
  const eGrund = `Gerät ${Ea > Eb ? "A" : "B"}, weil es in dieser Zeit mehr Energie braucht.`;
  const gap = (E: number, P: number, t: number) => zahlGap(E, { unit: "kJ", relTolerance: 0.01, fehler: [{ wert: P * t, frage: "Das ist der Wert in Joule. Wie viele Kilojoule sind das?" }] });
  return {
    intro: [{ t: "text", parts: [`Gerät A: ${na} mit ${zahl(Pa)} W, läuft ${tta}. Gerät B: ${nb} mit ${zahl(Pb)} W, läuft ${ttb}.`] }],
    steps: [
      schritt("Wie viel Energie braucht jedes Gerät in dieser Zeit?", [{ t: "text", parts: ["A: ", gap(Ea, Pa, ta), ", B: ", gap(Eb, Pb, tb)] }],
        "Energie ist Leistung mal Zeit. Rechne die Zeit zuerst in Sekunden um.", `A: ${zahl(Pa)} W · ${zahl(ta)} s = ${zahl(Ea)} kJ\nB: ${zahl(Pb)} W · ${zahl(tb)} s = ${zahl(Eb)} kJ`),
      schritt(q.frage,
        [wahl(rng, gesamt ? eGrund : pGrund, [
          gesamt
            ? WG(pGrund, "Sagt die Leistung allein, wie viel Energie am Ende zusammenkommt? Was fehlt noch?")
            : WG(eGrund, "Geht es hier um die ganze Menge oder um das, was in jedem Augenblick fließt?"),
          WG("Gerät B, weil bei langer Laufzeit die Leistung steigt.", "Ändert sich die Leistung eines Geräts, nur weil es länger läuft?"),
        ])],
        q.tipp,
        gesamt ? `Hier zählt die ganze Energie:\nA: ${zahl(Ea)} kJ, B: ${zahl(Eb)} kJ` : `Hier zählt die Leistung:\nA: ${zahl(Pa)} W, B: ${zahl(Pb)} W`),
    ],
    context: `leistungen-vergleichen 3 ${na} ${nb} ${VERGLEICH_ALLTAG.indexOf(q)}`,
  };
}

function leistungenVergleichen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return fragen(VERGLEICH_FRAEGE, rng, 2);
  }
  if (level === 2) {
    const a = pick(rng, HEBEN);
    const b = pick(rng, HEBEN.filter((x) => x.m !== a.m));
    const ha = pick(rng, a.hs);
    const hb = pick(rng, b.hs);
    let ta = pick(rng, [2, 4, 5, 8, 10]);
    let tb = pick(rng, [2, 4, 5, 8, 10]);
    const leistung = (m: number, h: number, t: number) => rund3((m * 9.81 * h) / t);
    let Pa = leistung(a.m, ha, ta);
    let Pb = leistung(b.m, hb, tb);
    // Gleichstand vermeiden: Der dritte Schritt soll „Beide gleich“ als falsch kennzeichnen können.
    const nah = () => Math.abs(Pa - Pb) < 0.05 * Math.max(Pa, Pb);
    for (let i = 0; i < 20 && nah(); i++) {
      tb = pick(rng, [2, 4, 5, 8, 10]);
      Pb = leistung(b.m, hb, tb);
    }
    if (nah()) {
      ta = ta === 2 ? 5 : 2;
      Pa = leistung(a.m, ha, ta);
    }
    const weg = (m: number, h: number, t: number, P: number) =>
      `$P = \\frac{m \\cdot g \\cdot h}{t}$\n${zahl(m)} kg · $9{,}81\\,\\mathsf{\\frac{N}{kg}}$ · ${zahl(h)} m = ${zahl(rund3(m * 9.81 * h))} J\n${zahl(rund3(m * 9.81 * h))} J : ${zahl(t)} s ≈ ${zahl(P)} W`;
    return {
      intro: [{ t: "text", parts: [`Zwei Personen heben Körper auf ein Regal. Rechne mit ${G_TEXT}.`, "Person A hebt " + zahl(a.m) + " kg um " + zahl(ha) + " m in " + zahl(ta) + " s.", "Person B hebt " + zahl(b.m) + " kg um " + zahl(hb) + " m in " + zahl(tb) + " s."] }],
      steps: [
        schritt("Berechne die Leistung von Person A.", [zahlFeld(Pa, "W", { label: "$P_A =$", relTolerance: 0.02, fehler: [{ wert: (a.m * ha) / ta, frage: "Der Ortsfaktor fehlt. Welche Kraft hebt die Person?" }] })], `Wie viel Höhenenergie bekommen ${zahl(a.m)} kg auf ${zahl(ha)} m, und wie viel davon je Sekunde?`, weg(a.m, ha, ta, Pa)),
        schritt("Berechne die Leistung von Person B.", [zahlFeld(Pb, "W", { label: "$P_B =$", relTolerance: 0.02, fehler: [{ wert: (b.m * hb) / tb, frage: "Der Ortsfaktor fehlt. Welche Kraft hebt die Person?" }] })], `Wie viel Höhenenergie bekommen ${zahl(b.m)} kg auf ${zahl(hb)} m, und wie viel davon je Sekunde?`, weg(b.m, hb, tb, Pb)),
        schritt("Wer hat die größere Leistung?", [wahl(rng, Pa > Pb ? "Person A" : "Person B", [
          { text: Pa > Pb ? "Person B" : "Person A", grund: "Vergleiche die beiden Leistungen, nicht nur die Massen." },
          { text: "Beide gleich", grund: "Die Leistungen sind verschieden." },
        ])], "Vergleiche die beiden Zahlen in Watt.", Pa > Pb ? "Person A hat die größere Leistung." : "Person B hat die größere Leistung."),
      ],
      context: `leistungen-vergleichen 2 ${a.m}-${ha}-${ta} ${b.m}-${hb}-${tb}`,
    };
  }
  return aussageVergleich(rng);
}

/** Stufe 3 (Katalog 1.2): Energieflussdiagramm lesen, Abgabe an die Umgebung und Wirkungsgrad bestimmen; Leistung und η je Gerät gekoppelt */
const FLUSS_MECH: { geraet: string; zu: number[]; eta: number[]; ein: [string, EnergyForm]; nutz: [string, EnergyForm] }[] = [
  { geraet: "den Motor eines Krans", zu: [2000, 4000, 6000], eta: [0.6, 0.7, 0.75], ein: ["elektrisch zugeführt", "elektrisch"], nutz: ["Heben der Last", "hoehe"] },
  { geraet: "eine Wasserpumpe", zu: [400, 600, 800], eta: [0.5, 0.6, 0.65], ein: ["elektrisch zugeführt", "elektrisch"], nutz: ["Heben des Wassers", "hoehe"] },
  { geraet: "den Motor eines E-Bikes", zu: [200, 300, 400], eta: [0.8, 0.85, 0.9], ein: ["elektrisch zugeführt", "elektrisch"], nutz: ["Antrieb", "bewegung"] },
  { geraet: "einen Fahrraddynamo", zu: [10, 20], eta: [0.4, 0.5, 0.6], ein: ["mechanisch zugeführt", "bewegung"], nutz: ["elektrisch abgegeben", "elektrisch"] },
  { geraet: "den Motor eines Aufzugs", zu: [6000, 8000, 10000], eta: [0.7, 0.75, 0.8], ein: ["elektrisch zugeführt", "elektrisch"], nutz: ["Heben der Kabine", "hoehe"] },
];

function wirkungsgradFlussL3(rng: Rng): Gen {
  const g = pick(rng, FLUSS_MECH);
  const zu = pick(rng, g.zu);
  const eta = pick(rng, g.eta);
  const nutz = Number((zu * eta).toPrecision(4));
  const ab = zu - nutz;
  const bild: SankeyBild = {
    eingang: { name: g.ein[0], art: g.ein[1] },
    baender: [{ name: g.nutz[0], wert: nutz, art: g.nutz[1] }, { name: "Umgebung", wert: ab, art: "thermisch", umgebung: true, verdeckt: true }],
    werte: true, einheit: "W",
  };
  return {
    intro: [{ t: "text", parts: [`Das Energieflussbild zeigt ${g.geraet}.`] }],
    steps: [
      schritt("Welche Leistung geht an die Umgebung?", [{ t: "sankey", draw: { gap: "sankey", modus: "zahl", bild }, kompakt: true }],
        "Alles, was hineinfließt, fließt auch wieder heraus.", `${zahl(zu)} W − ${zahl(nutz)} W = ${zahl(ab)} W`),
      schritt("Wie groß ist der Wirkungsgrad?", [{ t: "sankey", bild, kompakt: true }, zahlFeld(eta * 100, "%", { label: "$\\eta =$", relTolerance: 0.01, fehler: [{ wert: (ab / zu) * 100, frage: "Das ist der Anteil, der an die Umgebung geht. Welcher Anteil wird genutzt?" }] })], "Welcher Anteil der aufgenommenen Leistung wird genutzt?", `$\\eta = \\frac{P_{nutz}}{P_{zu}}$\n${zahl(nutz)} W : ${zahl(zu)} W = ${zahl(eta * 100)} %`),
    ],
    context: `wirkungsgrad 3 ${g.geraet} ${zu} ${eta}`,
  };
}

function wirkungsgradEinfach(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const nutz = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, 150, 200, 250]);
    const zu = nutz + pick(rng, [5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 150, 200]);
    return rechne({
      kontext: `wirkungsgrad 1 ${nutz}-${zu}`,
      aufgabe: `Ein Gerät gibt ${zahl(nutz)} W als nutzbare Leistung ab und nimmt ${zahl(zu)} W auf. Wie groß ist der Wirkungsgrad?`,
      gegeben: [G("P_nutz", "Nutzleistung", nutz, "W"), G("P_zu", "Zugeführte Leistung", zu, "W")],
      gesucht: ["η", "Wirkungsgrad", "%"],
      formel: F9("η = \\frac{P_{nutz}}{P_{zu}}", "P_nutz/P_zu", ["η", "P_nutz", "P_zu"], [
        vertauscht("η = P_{nutz} \\cdot P_{zu}", "Der Wirkungsgrad ist ein Quotient."),
        vertauscht("η = P_{zu} / P_{nutz}", "Die Nutzleistung steht oben."),
      ], undefined, "Der Wirkungsgrad ist der Anteil der nutzbaren Leistung."),
      antwort: "Der Wirkungsgrad beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const eta = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90]);
    const zu = pick(rng, [100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500]);
    const nutz = Math.round((eta / 100) * zu);
    const nachNutz = rng() < 0.5;
    if (nachNutz) {
      return rechne({
        kontext: `wirkungsgrad 2 Pnutz ${eta}-${zu}`,
        aufgabe: `Ein Gerät hat einen Wirkungsgrad von ${zahl(eta)} %. Es nimmt ${zahl(zu)} W auf. Wie groß ist die nutzbare Leistung?`,
        gegeben: [G("η", "Wirkungsgrad", eta / 100, ""), G("P_zu", "Zugeführte Leistung", zu, "W")],
        gesucht: ["P_nutz", "Nutzleistung", "W"],
        formel: F9("η = \\frac{P_{nutz}}{P_{zu}}", "P_nutz/P_zu", ["η", "P_nutz", "P_zu"], [
          vertauscht("η = P_{zu} / P_{nutz}", "Kann der Wirkungsgrad dann kleiner als 1 sein?"),
          vertauscht("η = P_{nutz} \\cdot P_{zu}", "Passt ein Produkt zu einem Anteil?"),
        ], "η*P_zu", "Der Wirkungsgrad ist der Anteil der zugeführten Leistung."),
        antwort: "Die nutzbare Leistung beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    return rechne({
      kontext: `wirkungsgrad 2 Pzu ${eta}-${zu}`,
      aufgabe: `Ein Gerät hat einen Wirkungsgrad von ${zahl(eta)} %. Es gibt ${zahl(nutz)} W als nutzbare Leistung ab. Wie viel Leistung nimmt es auf?`,
      gegeben: [G("η", "Wirkungsgrad", eta / 100, ""), G("P_nutz", "Nutzleistung", nutz, "W")],
      gesucht: ["P_zu", "Zugeführte Leistung", "W"],
      formel: F9("η = \\frac{P_{nutz}}{P_{zu}}", "P_nutz/P_zu", ["η", "P_nutz", "P_zu"], [
        vertauscht("η = P_{zu} / P_{nutz}", "Kann der Wirkungsgrad dann kleiner als 1 sein?"),
        vertauscht("η = P_{zu} - P_{nutz}", "Ist der Wirkungsgrad ein Anteil oder eine Differenz?"),
      ], "P_nutz/η", "Ist die zugeführte Leistung größer oder kleiner als die nutzbare?"),
      antwort: "Die zugeführte Leistung beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return wirkungsgradFlussL3(rng);
}

// ---------------------------------------------------------------------------
// 1.3 Mechanische Energieformen und Energieerhaltungssatz

const MECHFORMEN: Record<Level, Frage[]> = {
  1: [
    { frage: "Ein Ball fällt aus der Hand. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Beim Fallen wird der Ball schneller, seine Bewegungsenergie wird größer." },
      { text: "Höhenenergie wird zu thermischer Energie.", grund: "Beim idealen Fall ohne Reibung wird keine thermische Energie frei." },
      { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Der Ball wird nicht gespannt." },
    ], hint: "Was nimmt beim Fallen ab, und was nimmt zu?", erklaerung: "Beim Fallen nimmt die Höhenenergie ab und die Bewegungsenergie zu." },
    { frage: "Ein Pfeil wird in einen Bogen eingespannt. Welche Energie steckt im Bogen?", richtig: "Spannenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Der Bogen wird nicht gehoben." },
      { text: "Bewegungsenergie.", grund: "Der Bogen bewegt sich noch nicht." },
      { text: "thermische Energie.", grund: "Der Bogen wird nicht erwärmt." },
    ], hint: "Der Bogen ist verformt, aber noch in Ruhe. Welche Energieart gehört zu einem verformten Körper?", erklaerung: "Im gespannten Bogen steckt Spannenergie." },
    { frage: "Ein Auto fährt. Welche Energie hat es, weil es sich bewegt?", richtig: "Bewegungsenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Das Auto fährt auf einer flachen Straße." },
      { text: "Spannenergie.", grund: "Das Auto hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Der Motor wird zwar warm. Welche Energie hat aber das fahrende Auto?" },
    ], hint: "Das Auto bewegt sich. Welche Energie gehört zur Bewegung?", erklaerung: "Ein bewegter Körper hat Bewegungsenergie." },
    { frage: "Ein Wasserbehälter steht hoch. Welche Energie hat das Wasser wegen seiner Höhe?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Das Wasser ruht noch." },
      { text: "Spannenergie.", grund: "Das Wasser ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Das Wasser ist oben und ruht. Welche Energie hat es durch die Höhe?", erklaerung: "Das Wasser oben hat Höhenenergie." },
    { frage: "Eine gespannte Feder wird losgelassen. Welche Energie wird in welche umgewandelt?", richtig: "Spannenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Die Feder wird beim Loslassen entspannt, nicht gespannt." },
      { text: "Spannenergie wird zu Höhenenergie.", grund: "Die Feder hebt nichts." },
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Die Höhe ändert sich nicht." },
    ], hint: "Was nimmt beim Loslassen ab, und was nimmt zu?", erklaerung: "Die Spannenergie wird zur Bewegungsenergie." },
    { frage: "Ein Stein liegt auf einem Tisch. Welche Energie hat er, weil er höher als der Boden liegt?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Stein ruht." },
      { text: "Spannenergie.", grund: "Der Stein ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Gefragt ist nach der Lage über dem Boden. Ändert diese die Temperatur?" },
    ], hint: "Der Stein ist oben und ruht. Welche Energie hat er durch die Höhe?", erklaerung: "Der Stein auf dem Tisch hat Höhenenergie." },
    { frage: "Ein Radfahrer fährt einen Berg hinauf. Welche Energie nimmt zu?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Radfahrer wird langsamer, seine Bewegungsenergie nimmt ab." },
      { text: "Spannenergie.", grund: "Der Radfahrer hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Die Höhe ist gemeint, nicht die Temperatur." },
    ], hint: "Der Radfahrer kommt höher. Welche Energie wächst mit der Höhe?", erklaerung: "Beim Bergauffahren nimmt die Höhenenergie zu." },
    { frage: "Ein Ball fliegt senkrecht nach oben. Welche Energie wird in welche umgewandelt?", richtig: "Bewegungsenergie wird zu Höhenenergie.", falsch: [
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Der Ball wird langsamer, seine Bewegungsenergie nimmt ab." },
      { text: "Bewegungsenergie wird zu Spannenergie.", grund: "Der Ball wird nicht gespannt." },
      { text: "Höhenenergie wird zu thermischer Energie.", grund: "Beim idealen Wurf ohne Reibung wird keine thermische Energie frei." },
    ], hint: "Was nimmt beim Steigen ab, und was nimmt zu?", erklaerung: "Beim Steigen wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Eine Murmel rollt eine Rutsche hinunter. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Die Murmel wird schneller, nicht langsamer." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Die Murmel hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Rutsche wird nicht erwärmt." },
    ], hint: "Die Murmel kommt von oben nach unten. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Herunterrollen wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Gummiband wird gespannt. Welche Energie wird in welche umgewandelt?", richtig: "Bewegungsenergie der Hand wird zu Spannenergie.", falsch: [
      { text: "Höhenenergie wird zu Spannenergie.", grund: "Das Gummiband wird nicht gehoben." },
      { text: "thermische Energie wird zu Spannenergie.", grund: "Die Hand wird nicht heiß." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Das Gummiband wird gespannt, nicht losgelassen." },
    ], hint: "Die Hand spannt das Gummiband. Was wird aus der Bewegungsenergie der Hand?", erklaerung: "Die Bewegungsenergie der Hand wird im Gummiband als Spannenergie gespeichert." },
    { frage: "Ein Buch liegt auf einem Regal. Welche Energie hat es durch die Höhe?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Das Buch ruht." },
      { text: "Spannenergie.", grund: "Das Buch ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Das Buch ist oben und ruht. Welche Energie gehört zur Höhe?", erklaerung: "Ein ruhender Körper in der Höhe hat Höhenenergie." },
    { frage: "Ein Skifahrer fährt einen Hang hinunter. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Der Skifahrer kommt von oben nach unten." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Der Skifahrer hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Der Hang wird nicht erwärmt." },
    ], hint: "Der Skifahrer startet oben und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Abfahren wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Stein wird senkrecht hochgeworfen. Welche Energie hat er am höchsten Punkt wegen seiner Höhe?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Am höchsten Punkt ist die Geschwindigkeit kurz null." },
      { text: "Spannenergie.", grund: "Der Stein hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Am höchsten Punkt ruht der Stein kurz. Welche Energie hat er dort?", erklaerung: "Am höchsten Punkt ist die Bewegungsenergie gleich 0; die Energie liegt rein als Höhenenergie vor." },
    { frage: "Eine Feder wird zusammengedrückt. Welche Energie steckt durch die Verformung darin?", richtig: "Spannenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Die Feder wird nicht gehoben." },
      { text: "Bewegungsenergie.", grund: "Die Feder ruht in der zusammengepressten Stellung." },
      { text: "thermische Energie.", grund: "Die Feder wird nicht erwärmt." },
    ], hint: "Die Feder ist zusammengedrückt und ruht. Welche Energie ist gespeichert?", erklaerung: "Eine zusammengedrückte Feder speichert Spannenergie." },
    { frage: "Ein Hubschrauber schwebt in der Luft. Welche Energie hat er durch die Höhe?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Hubschrauber schwebt, er bewegt sich nicht horizontal." },
      { text: "Spannenergie.", grund: "Der Hubschrauber hat keine gespannte Feder." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Der Hubschrauber ist oben und schwebt. Welche Energie gehört zur Höhe?", erklaerung: "Ein Körper in der Höhe hat Höhenenergie, auch wenn er schwebt." },
    { frage: "Eine Achterbahn fährt in ein Looping. Welche Energie wandelt sich beim Hinauffahren um?", richtig: "Bewegungsenergie wird zu Höhenenergie.", falsch: [
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Beim Hinauffahren wird die Bahn langsamer." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Die Bahn hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Bahn wird im Looping langsamer und höher. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Hinauffahren wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Springseil wird geschwungen. Welche Energie hat das Seil, weil es sich bewegt?", richtig: "Bewegungsenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Das Seil bewegt sich, die Höhe ist nicht die Hauptenergie." },
      { text: "Spannenergie.", grund: "Das Seil ist gespannt, aber die Energie der Bewegung ist Bewegungsenergie." },
      { text: "thermische Energie.", grund: "Das Seil wird nicht heiß." },
    ], hint: "Das Seil bewegt sich schnell. Welche Energie gehört zur schnellen Bewegung?", erklaerung: "Ein schnell bewegtes Seil hat Bewegungsenergie." },
    { frage: "Ein Skateboarder fährt eine Halfpipe hinauf. Welche Energie wandelt sich um?", richtig: "Bewegungsenergie wird zu Höhenenergie.", falsch: [
      { text: "Höhenenergie wird zu Bewegungsenergie.", grund: "Beim Hinauffahren wird der Skater langsamer." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Das Skateboard hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Der Skater wird langsamer und höher. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Hinauffahren wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Bogenschütze spannt seinen Bogen. Welche Energie wird in welche umgewandelt?", richtig: "Bewegungsenergie der Hand wird zu Spannenergie.", falsch: [
      { text: "Höhenenergie wird zu Spannenergie.", grund: "Der Bogen wird nicht gehoben." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Der Bogen wird gespannt, nicht losgelassen." },
      { text: "thermische Energie wird zu Spannenergie.", grund: "Die Hand wird nicht heiß." },
    ], hint: "Die Hand spannt den Bogen. Was wird aus der Bewegungsenergie der Hand?", erklaerung: "Die Bewegungsenergie der Hand wird im Bogen als Spannenergie gespeichert." },
    { frage: "Ein Ball liegt auf einem Hügel. Welche Energie hat er wegen seiner Höhe?", richtig: "Höhenenergie.", falsch: [
      { text: "Bewegungsenergie.", grund: "Der Ball ruht." },
      { text: "Spannenergie.", grund: "Der Ball ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Der Ball ist oben und ruht. Welche Energie hat er durch die Höhe?", erklaerung: "Ein ruhender Körper auf einem Hügel hat Höhenenergie." },
    { frage: "Ein LKW rollt eine Rampe hinunter. Welche Energie wird in welche umgewandelt?", richtig: "Höhenenergie wird zu Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie wird zu Höhenenergie.", grund: "Der LKW kommt von oben nach unten." },
      { text: "Spannenergie wird zu Bewegungsenergie.", grund: "Der LKW hat keine gespannte Feder." },
      { text: "thermische Energie wird zu Bewegungsenergie.", grund: "Die Rampe wird nicht erwärmt." },
    ], hint: "Der LKW startet oben und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Abfahren wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Springbrunnen schießt Wasser nach oben. Welche Energie hat das Wasser beim Austritt, weil es sich bewegt?", richtig: "Bewegungsenergie.", falsch: [
      { text: "Höhenenergie.", grund: "Das Wasser ist noch unten." },
      { text: "Spannenergie.", grund: "Das Wasser ist nicht gespannt." },
      { text: "thermische Energie.", grund: "Das Wasser wird nicht erwärmt." },
    ], hint: "Das Wasser bewegt sich schnell aus der Düse.", erklaerung: "Das Wasser hat beim Austritt aus der Düse Bewegungsenergie." },
  ],
  2: [
    { frage: "Ein Achterbahnwagen startet oben, fährt hinunter und wieder hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie → Bewegungsenergie.", grund: "Der Wagen startet oben in Ruhe, also beginnt die Kette mit Höhenenergie." },
      { text: "Höhenenergie → Spannenergie → Bewegungsenergie.", grund: "Der Wagen hat keine gespannte Feder." },
      { text: "thermische Energie → Bewegungsenergie → Höhenenergie.", grund: "Die Höhe ist die erste Energiequelle, nicht die Temperatur." },
    ], hint: "Starte oben: Welche Energie hat der Wagen dort? Was wird beim Herunterfahren daraus?", erklaerung: "Oben ist die Energie Höhenenergie, unten Bewegungsenergie, oben wieder Höhenenergie." },
    { frage: "Ein Pendel schwingt von links nach rechts. Welche Kette beschreibt den Weg von links nach rechts?", richtig: "Höhenenergie → Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie → Bewegungsenergie.", grund: "Am linken Umkehrpunkt ruht das Pendel kurz, also beginnt die Kette mit Höhenenergie." },
      { text: "Spannenergie → Bewegungsenergie → Spannenergie.", grund: "Das Pendel hat keine gespannte Feder." },
      { text: "Höhenenergie → thermische Energie → Bewegungsenergie.", grund: "Ohne Reibung wird keine thermische Energie frei." },
    ], hint: "Am linken Umkehrpunkt ist das Pendel kurz in Ruhe. Welche Energie hat es dort?", erklaerung: "Am Umkehrpunkt ist die Energie Höhenenergie, in der Mitte Bewegungsenergie." },
    { frage: "Eine Springerin springt vom Trampolin hoch. Welche Kette beschreibt den Flug nach oben?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Springerin startet mit Geschwindigkeit nach oben." },
      { text: "Spannenergie → Höhenenergie.", grund: "Die Spannenergie steckt im Trampolin, nicht im Flug." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Springerin hat beim Absprung Geschwindigkeit. Was wird daraus beim Steigen?", erklaerung: "Beim Flug nach oben wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Ball rollt eine Rampe hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Der Ball rollt mit Geschwindigkeit los." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Der Ball hat keine gespannte Feder." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Der Ball bewegt sich und wird langsamer. Welche Energie nimmt ab, welche zu?", erklaerung: "Bewegungsenergie wird zu Höhenenergie." },
    { frage: "Ein Fahrstuhl fährt nach oben. Welche Kette beschreibt den Vorgang?", richtig: "Elektrische Energie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → elektrische Energie.", grund: "Der Fahrstuhl wird mit elektrischer Energie angetrieben." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Motor liefert die Energie, nicht die Bewegung allein." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Was treibt den Fahrstuhl an, und was bekommt der Fahrstuhl?", erklaerung: "Elektrische Energie wird zu Höhenenergie." },
    { frage: "Ein Pfeil schießt aus einem Bogen. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Spannenergie.", grund: "Der Bogen wird gespannt, bevor der Pfeil fliegt." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Der Bogen wird nicht gehoben." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Der Bogen ist gespannt, der Pfeil fliegt. Was wird aus der Spannenergie?", erklaerung: "Die Spannenergie wird zu Bewegungsenergie des Pfeils." },
    { frage: "Ein Ball fällt. Die Luft bremst ihn, deshalb wird er weniger schnell als ohne Luft. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie und thermische Energie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Luftreibung führt einen Teil der Energie in die Umgebung." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Ball fällt, seine Bewegungsenergie nimmt zu." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Höhe ist nicht die Temperatur." },
    ], hint: "Ein Teil der Energie wird durch die Luft in die Umgebung abgegeben. Welche Energieart entsteht dabei?", erklaerung: "Ein Teil wird Bewegungsenergie, ein Teil thermische Energie der Umgebung." },
    { frage: "Ein Skilift zieht Skifahrer den Berg hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Elektrische Energie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → elektrische Energie.", grund: "Der Lift wird mit elektrischer Energie angetrieben." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Motor liefert die Energie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Was treibt den Lift an, und was bekommen die Skifahrer?", erklaerung: "Elektrische Energie wird zu Höhenenergie der Skifahrer." },
    { frage: "Ein Springbrunnen schießt Wasser nach oben. Welche Kette beschreibt den Flug nach oben?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Das Wasser startet mit Geschwindigkeit aus der Düse." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Die Pumpe liefert Druck, die Energie im Flug ist Bewegungsenergie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Das Wasser hat beim Austritt Geschwindigkeit. Was wird daraus beim Steigen?", erklaerung: "Beim Steigen wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Ein Stein wird mit einer Schleuder abgeschossen. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Spannenergie.", grund: "Die Schleuder wird gespannt, bevor der Stein fliegt." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Schleuder wird nicht gehoben." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Schleuder ist gespannt, der Stein fliegt. Was wird aus der Spannenergie?", erklaerung: "Die Spannenergie der Schleuder wird zu Bewegungsenergie des Steins." },
    { frage: "Ein Fahrradfahrer rollt bergab ohne zu treten. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Radfahrer kommt von oben nach unten." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Das Fahrrad hat keine gespannte Feder." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Der Radfahrer kommt von oben nach unten und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Bergabfahren wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Eine Rakete startet. Welche Kette beschreibt den Start?", richtig: "Chemische Energie → Bewegungsenergie und Höhenenergie.", falsch: [
      { text: "Bewegungsenergie → chemische Energie.", grund: "Der Treibstoff liefert die Energie." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Rakete startet vom Boden." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Die Rakete hat keine gespannte Feder." },
    ], hint: "Der Treibstoff brennt und liefert Energie. Was wird daraus?", erklaerung: "Die chemische Energie des Treibstoffs wird zu Bewegungsenergie und Höhenenergie." },
    { frage: "Ein Wasserfall stürzt nach unten. Welche Kette beschreibt den Vorgang?", richtig: "Höhenenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Das Wasser kommt von oben nach unten." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Das Wasser hat keine gespannte Feder." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Das Wasser kommt von oben und wird schneller. Was nimmt ab, was nimmt zu?", erklaerung: "Beim Fallen wird Höhenenergie zu Bewegungsenergie." },
    { frage: "Ein Spielzeugauto wird aufgezogen und fährt los. Welche Kette beschreibt den Vorgang?", richtig: "Spannenergie → Bewegungsenergie.", falsch: [
      { text: "Bewegungsenergie → Spannenergie.", grund: "Die Feder wird aufgezogen, bevor das Auto fährt." },
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Das Auto wird nicht gehoben." },
      { text: "thermische Energie → Bewegungsenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Feder ist gespannt, das Auto fährt. Was wird aus der Spannenergie?", erklaerung: "Die Spannenergie der Feder wird zu Bewegungsenergie des Autos." },
    { frage: "Ein Kanonenschuss schießt eine Kugel in die Luft. Welche Kette beschreibt den Flug nach oben?", richtig: "Bewegungsenergie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → Bewegungsenergie.", grund: "Die Kugel startet mit Geschwindigkeit aus dem Rohr." },
      { text: "Spannenergie → Bewegungsenergie.", grund: "Das Pulver liefert Druck, die Energie im Flug ist Bewegungsenergie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Die Kugel hat beim Austritt Geschwindigkeit. Was wird daraus beim Steigen?", erklaerung: "Beim Steigen wird Bewegungsenergie zu Höhenenergie." },
    { frage: "Eine Seilbahn fährt den Berg hinauf. Welche Kette beschreibt den Vorgang?", richtig: "Elektrische Energie → Höhenenergie.", falsch: [
      { text: "Höhenenergie → elektrische Energie.", grund: "Die Seilbahn wird mit elektrischer Energie angetrieben." },
      { text: "Bewegungsenergie → Höhenenergie.", grund: "Der Motor liefert die Energie." },
      { text: "thermische Energie → Höhenenergie.", grund: "Die Temperatur ist nicht die Energiequelle." },
    ], hint: "Was treibt die Seilbahn an, und was bekommen die Gondeln?", erklaerung: "Elektrische Energie wird zu Höhenenergie der Gondeln." },
  ],
  3: [
    { frage: "Ein Ball fällt, die Luft bremst ihn etwas. Welche Kette passt?", richtig: "Höhenenergie → Bewegungsenergie und thermische Energie", falsch: [WG("Höhenenergie → Bewegungsenergie und Spannenergie", "Wird der Ball beim Fallen gespannt? Was bewirkt die Reibung mit der Luft?"), WG("Bewegungsenergie → Höhenenergie und thermische Energie", "Der Ball fällt. Nimmt seine Höhenenergie zu oder ab?")], hint: "Was nimmt beim Fallen ab, was nimmt zu, und was bewirkt die Luftreibung?", erklaerung: "Die Höhenenergie wird zu Bewegungsenergie. Durch die Luftreibung wird ein Teil zu thermischer Energie der Umgebung." },
    { frage: "Ein Schlittschuhläufer gleitet aus und bleibt stehen. Welche Kette passt?", richtig: "Bewegungsenergie → thermische Energie", falsch: [WG("Bewegungsenergie → Spannenergie", "Bleiben die Kufen gespannt? Was wird durch Reibung warm?"), WG("Bewegungsenergie → chemische Energie", "Entstehen im Eis neue Stoffe? Was wird durch Reibung warm?")], hint: "Was wird durch Reibung an den Kufen warm?", erklaerung: "Durch Reibung an Eis und Luft wird die Bewegungsenergie zu thermischer Energie der Umgebung." },
    { frage: "Ein Achterbahnwagen rollt ohne Antrieb über mehrere Hügel. Warum muss jeder Hügel niedriger sein als der vorige?", richtig: "Reibung gibt Energie an die Umgebung ab.", falsch: [WG("Die Energie wird bei jeder Fahrt vernichtet.", "Energie wird nicht vernichtet. Wohin fließt ein Teil?"), WG("Höhenenergie geht beim Hinunterfahren verloren.", "Beim Hinunterfahren wird sie zu Bewegungsenergie. Was geschieht damit auf dem Weg zum nächsten Hügel?")], hint: "Was geschieht an Rädern und Schienen bei jeder Fahrt?", erklaerung: "Bei jeder Fahrt fließt durch Reibung Energie in die Umgebung. Der Wagen hat danach weniger Energie für den nächsten Hügel." },
    { frage: "Ein Pendel startet in 20 cm Höhe. Nach einer Schwingung kommt es nur noch 18 cm hoch. Was ist mit der fehlenden Energie geschehen?", richtig: "Sie ist thermische Energie der Umgebung.", falsch: [WG("Sie steckt noch als Bewegungsenergie im Pendel.", "Am Umkehrpunkt steht das Pendel kurz still. Hat es dort Bewegungsenergie?"), WG("Sie ist vernichtet worden.", "Energie bleibt erhalten. Wohin ist sie geflossen?")], hint: "Woran reibt sich das Pendel beim Schwingen?", erklaerung: "Durch Reibung an Luft und Aufhängung ist ein Teil der Energie zu thermischer Energie der Umgebung geworden." },
    { frage: "Ein Ball rollt eine Rampe hinauf und kommt nicht ganz so hoch, wie es ohne Reibung möglich wäre. Welche Kette passt?", richtig: "Bewegungsenergie → Höhenenergie und thermische Energie", falsch: [WG("Bewegungsenergie → Höhenenergie und Spannenergie", "Wird der Ball beim Rollen gespannt? Was bewirkt die Reibung?"), WG("Höhenenergie → Bewegungsenergie und thermische Energie", "Der Ball rollt hinauf. Welche Energie nimmt zu?")], hint: "Welche Energie nimmt beim Hinaufrollen zu, und was bewirkt die Reibung?", erklaerung: "Die Bewegungsenergie wird zu Höhenenergie. Durch Reibung wird ein Teil zu thermischer Energie, deshalb kommt der Ball nicht ganz so hoch." },
    { frage: "Ein aufgezogenes Spielzeugauto fährt los und bleibt nach einer Weile stehen. Welche Kette passt?", richtig: "Spannenergie → Bewegungsenergie → thermische Energie", falsch: [WG("Spannenergie → thermische Energie → Bewegungsenergie", "Das Auto steht am Ende. Hat es dann noch Bewegungsenergie?"), WG("Bewegungsenergie → Spannenergie → thermische Energie", "Die Feder ist aufgezogen und entspannt sich. Womit beginnt die Kette?")], hint: "Was steckt am Anfang in der Feder, was hat das Auto beim Fahren, was bleibt am Ende?", erklaerung: "Die Spannenergie der Feder wird zu Bewegungsenergie und durch Reibung schließlich zu thermischer Energie." },
    { frage: "Ein Ball prallt auf den Boden und verformt sich. Welche Kette passt bis zur stärksten Verformung?", richtig: "Bewegungsenergie → Spannenergie und thermische Energie", falsch: [WG("Bewegungsenergie → Höhenenergie und thermische Energie", "Der Ball ist beim Aufprall ganz unten. Was geschieht mit ihm, wenn er sich verformt?"), WG("Bewegungsenergie → Spannenergie und chemische Energie", "Entstehen im Ball neue Stoffe? Was wird beim Verformen warm?")], hint: "Was geschieht mit dem Ball, wenn er sich zusammendrückt?", erklaerung: "Beim Zusammendrücken wird die Bewegungsenergie zu Spannenergie. Ein Teil wird zu thermischer Energie, deshalb springt der Ball nicht ganz so hoch zurück." },
    { frage: "Ein Fallschirmspringer sinkt mit gleichbleibender Geschwindigkeit. Welche Kette passt?", richtig: "Höhenenergie → thermische Energie", falsch: [WG("Höhenenergie → Bewegungsenergie", "Er wird nicht schneller. Nimmt seine Bewegungsenergie dann zu?"), WG("Bewegungsenergie → Höhenenergie", "Er sinkt. Nimmt seine Höhenenergie zu oder ab?")], hint: "Er wird nicht schneller. Wohin fließt die Höhenenergie, die er beim Sinken abgibt?", erklaerung: "Die Bewegungsenergie bleibt gleich. Die abgegebene Höhenenergie wird durch die Luftreibung zu thermischer Energie." },
    { frage: "Ein Kind rutscht eine Rutsche hinunter, seine Hose wird warm. Welche Kette passt?", richtig: "Höhenenergie → Bewegungsenergie und thermische Energie", falsch: [WG("Höhenenergie → Spannenergie und thermische Energie", "Wird das Kind beim Rutschen gespannt? Was nimmt zu, wenn es schneller wird?"), WG("Bewegungsenergie → Höhenenergie und thermische Energie", "Das Kind rutscht hinunter. Nimmt seine Höhenenergie zu oder ab?")], hint: "Was nimmt beim Rutschen ab, was nimmt zu, und warum wird die Hose warm?", erklaerung: "Die Höhenenergie wird zu Bewegungsenergie. Durch Reibung wird ein Teil zu thermischer Energie von Hose und Rutsche." },
    { frage: "Ein Wagen rollt ohne Antrieb eine Bahn hinab. Warum kommt er auf der anderen Seite nie höher, als er gestartet ist?", richtig: "Ein Teil der Energie fließt in die Umgebung.", falsch: [WG("Höhenenergie wird nie zu Bewegungsenergie.", "Beim Hinabrollen wird er doch schneller. Woran liegt es also?"), WG("Beim Hinabrollen geht immer die Hälfte verloren.", "Gibt es einen festen Anteil? Was bremst den Wagen, und wie stark?")], hint: "Kann der Wagen ohne Antrieb Energie dazubekommen? Was gibt er ab?", erklaerung: "Der Wagen bekommt keine Energie dazu. Durch Reibung gibt er sogar einen Teil an die Umgebung ab. Deshalb kommt er höchstens so hoch wie am Start." },
  ],
};

/** Vorgänge mit Momenten: welche Energie ist gerade am größten? */
const FORMEN = ["Höhenenergie", "Bewegungsenergie", "Spannenergie", "thermische Energie"] as const;
type Form = (typeof FORMEN)[number];
const FORM_FRAGE: Record<Form, string> = {
  "Höhenenergie": "Ist der Körper in diesem Moment weit oben?",
  "Bewegungsenergie": "Ist der Körper in diesem Moment schnell?",
  "Spannenergie": "Ist in diesem Moment etwas verformt, das sich wieder entspannen kann?",
  "thermische Energie": "Ist in diesem Moment etwas durch Reibung wärmer geworden?",
};
const VORGAENGE: { text: string; momente: [string, Form][] }[] = [
  { text: "Ein Pendel schwingt von links nach rechts.", momente: [["Umkehrpunkt links", "Höhenenergie"], ["tiefster Punkt in der Mitte", "Bewegungsenergie"], ["Umkehrpunkt rechts", "Höhenenergie"]] },
  { text: "Eine Springerin springt auf einem Trampolin.", momente: [["höchster Punkt", "Höhenenergie"], ["Tuch am tiefsten eingedrückt", "Spannenergie"], ["Absprung vom ebenen Tuch", "Bewegungsenergie"]] },
  { text: "Ein Achterbahnwagen rollt vom Start ins Tal und wird dort abgebremst.", momente: [["Start ganz oben", "Höhenenergie"], ["im Tal vor der Bremse", "Bewegungsenergie"], ["nach dem Abbremsen", "thermische Energie"]] },
  { text: "Ein Bogen schießt einen Pfeil ab.", momente: [["Bogen gespannt, Pfeil ruht", "Spannenergie"], ["Pfeil verlässt die Sehne", "Bewegungsenergie"], ["Pfeil steckt gebremst in der Scheibe", "thermische Energie"]] },
  { text: "Ein Spielzeugauto mit Feder wird aufgezogen und fährt, bis es steht.", momente: [["aufgezogen und in Ruhe", "Spannenergie"], ["fährt am schnellsten", "Bewegungsenergie"], ["am Ende wieder in Ruhe", "thermische Energie"]] },
  { text: "Ein Ball wird senkrecht nach oben geworfen.", momente: [["beim Abwurf", "Bewegungsenergie"], ["am höchsten Punkt", "Höhenenergie"], ["kurz vor dem Fangen", "Bewegungsenergie"]] },
  { text: "Ein Flummi fällt auf den Boden und springt zurück.", momente: [["beim Loslassen", "Höhenenergie"], ["kurz vor dem Aufprall", "Bewegungsenergie"], ["am stärksten zusammengedrückt", "Spannenergie"]] },
  { text: "Ein Schlitten fährt den Hang hinab und rutscht auf der Ebene aus.", momente: [["oben am Start", "Höhenenergie"], ["unten am schnellsten", "Bewegungsenergie"], ["er steht am Ende", "thermische Energie"]] },
];

function vorgangTabelle(rng: Rng): { step: Step; key: string } {
  const v = pick(rng, VORGAENGE);
  const rows = v.momente.map(([moment, form]) => [[moment], [{
    gap: "select" as const, options: [...FORMEN], answer: FORMEN.indexOf(form),
    mistakes: FORMEN.flatMap((f, option) => (f === form ? [] : [{ option, message: FORM_FRAGE[f] }])),
  }]]);
  return {
    step: schritt(`${v.text} Welche Energie ist in jedem dieser Momente am größten?`, [tabelle(["Moment", "Energie"], rows)],
      "Schau bei jedem Moment: Ist der Körper weit oben, ist er schnell, ist etwas verformt oder hat Reibung gewirkt?", v.momente.map(([m, f]) => `${m}: ${f}`).join("\n")),
    key: v.text,
  };
}

/** Stufe 3: eine ganze Energiekette ausfüllen (idealisiert, je Moment die größte Energie) */
const KETTEN_MECH: { text: string; momente: [string, Form][] }[] = [
  { text: "Ein Bogen schießt einen Pfeil senkrecht hoch. Der Pfeil fällt zurück und bleibt im Sand stecken.", momente: [["Bogen gespannt", "Spannenergie"], ["Abschuss", "Bewegungsenergie"], ["höchster Punkt", "Höhenenergie"], ["im Sand", "thermische Energie"]] },
  { text: "Ein Flummi fällt auf den Boden und springt wieder hoch.", momente: [["losgelassen", "Höhenenergie"], ["vor dem Aufprall", "Bewegungsenergie"], ["eingedrückt", "Spannenergie"], ["oben", "Höhenenergie"]] },
  { text: "Ein Achterbahnwagen rollt über zwei Hügel und wird am Ende abgebremst.", momente: [["erster Hügel", "Höhenenergie"], ["im Tal", "Bewegungsenergie"], ["zweiter Hügel", "Höhenenergie"], ["nach der Bremse", "thermische Energie"]] },
  { text: "Eine Turnerin springt auf ein Trampolin und wird wieder hochgeworfen.", momente: [["höchster Punkt", "Höhenenergie"], ["kurz vor dem Tuch", "Bewegungsenergie"], ["Tuch tief unten", "Spannenergie"], ["Absprung", "Bewegungsenergie"]] },
  { text: "Ein Kind saust mit dem Schlitten den Hang hinab und rutscht im Schnee aus.", momente: [["oben", "Höhenenergie"], ["unten", "Bewegungsenergie"], ["steht still", "thermische Energie"]] },
  { text: "Eine Feder in einer Spielzeugkanone schießt eine Kugel senkrecht hoch.", momente: [["Feder gespannt", "Spannenergie"], ["Kugel startet", "Bewegungsenergie"], ["höchster Punkt", "Höhenenergie"]] },
  { text: "Ein Radfahrer rollt einen Berg hinab und bremst unten bis zum Stand.", momente: [["oben am Berg", "Höhenenergie"], ["unten vor dem Bremsen", "Bewegungsenergie"], ["steht", "thermische Energie"]] },
  { text: "Ein Aufziehauto fährt eine Rampe hinauf und bleibt kurz stehen.", momente: [["aufgezogen", "Spannenergie"], ["fährt schnell", "Bewegungsenergie"], ["oben auf der Rampe", "Höhenenergie"]] },
];

function energieKette(rng: Rng): { step: Step; key: string } {
  const k = pick(rng, KETTEN_MECH);
  const parts = k.momente.flatMap(([moment, form], i) => [
    `${i ? " → " : ""}${moment}: `,
    selectGap(rng, form, FORMEN.filter((f) => f !== form).map((f) => ({ text: f, grund: FORM_FRAGE[f] }))),
  ]);
  return {
    step: schritt(`${k.text} Fülle die Energiekette aus: Welche Energie ist jeweils am größten?`, [{ t: "text", parts }],
      "Frage bei jedem Moment: Ist etwas weit oben, schnell, verformt oder durch Reibung wärmer geworden?",
      k.momente.map(([m, f]) => `${m}: ${f}`).join("\n")),
    key: k.text.slice(0, 30),
  };
}

function mechformenErkennen(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const k = energieKette(rng);
    const f = fragen(MECHFORMEN[3], rng, 1);
    return { intro: [], steps: [k.step, ...f.steps], context: `mechformen 3 ${k.key} | ${f.context}` };
  }
  if (level === 2) {
    const t = vorgangTabelle(rng);
    const f = fragen(MECHFORMEN[2], rng, 1);
    return { intro: [], steps: [t.step, ...f.steps], context: `mechformen 2 ${t.key} | ${f.context}` };
  }
  return fragen(MECHFORMEN[level], rng, 2);
}

/** Stufe 3 (Katalog 1.3): Höhe aus der Geschwindigkeit, dann begründen, warum die Masse nicht gebraucht wird */
const HOEHE_AUS_V = [
  { wer: "Eine Pendelkugel", lage: "am tiefsten Punkt", ziel: "Wie hoch über dem tiefsten Punkt kommt sie auf der anderen Seite höchstens?", vs: [1, 1.2, 1.5, 1.8, 2, 2.5, 3] },
  { wer: "Ein Skateboarder", lage: "unten in der Halfpipe", ziel: "Wie hoch kommt er an der Wand höchstens?", vs: [3, 3.5, 4, 4.5, 5, 6] },
  { wer: "Ein Achterbahnwagen", lage: "im Tal der Bahn", ziel: "Wie hoch kann der nächste Hügel höchstens sein, damit er ihn ohne Antrieb schafft?", vs: [10, 12, 14, 15, 16, 18, 20] },
  { wer: "Ein Ball", lage: "beim senkrechten Hochwerfen", ziel: "Wie hoch steigt er höchstens?", vs: [5, 6, 7, 8, 9, 10] },
  { wer: "Ein Trampolinspringer", lage: "beim Verlassen des Sprungtuchs", ziel: "Wie hoch über dem Tuch kommt er höchstens?", vs: [4, 5, 6, 7, 8] },
] as const;

function hoeheAusV(rng: Rng): Gen {
  const sz = pick(rng, HOEHE_AUS_V);
  const v = pick(rng, sz.vs);
  const basis = rechne({
    kontext: `erhaltung-v 3 ${sz.wer} ${v}`,
    aufgabe: `${sz.wer} hat ${sz.lage} eine Geschwindigkeit von ${zahl(v)} m/s. Reibung spielt keine Rolle. Rechne mit ${G_TEXT}. ${sz.ziel}`,
    gegeben: [G("v", "Geschwindigkeit", v, "m/s"), G("g", "Ortsfaktor", 9.81, "N/kg")],
    gesucht: ["h", "Höhe", "m"],
    formel: F9("h = \\frac{v^2}{2 \\cdot g}", "v^2/(2*g)", ["h", "v", "g"], [
      vertauscht("h = \\frac{v}{2 \\cdot g}", "Wie geht die Geschwindigkeit in die Bewegungsenergie ein?"),
      vertauscht("h = \\frac{2 \\cdot g}{v^2}", "Je schneller, desto höher. Passt das zu dieser Formel?"),
    ], undefined, "Welche Energie hat der Körper unten, welche oben? Was gilt ohne Reibung für beide?"),
    antwort: "Die Höhe beträgt höchstens {wert}.",
    zusammen: true,
  }, 3, rng);
  const masse = schritt("Die Masse war nicht angegeben. Warum braucht man sie nicht?", [wahl(rng, "Sie kürzt sich heraus.", [
    WG("Sie ist immer 1 kg.", "Der Körper kann jede Masse haben. Was geschieht mit m in ½ · m · v² = m · g · h?"),
    WG("Schwere Körper steigen höher.", "Steht m auf beiden Seiten der Gleichung? Was folgt daraus?"),
  ])], "Schreibe ½ · m · v² = m · g · h. Was geschieht mit m?", "Die Masse steht auf beiden Seiten der Gleichung und kürzt sich heraus. Die Höhe hängt nur von v ab.");
  return { intro: basis.intro, steps: [...basis.steps, masse], context: `erhaltung-v 3 ${sz.wer} ${v}` };
}

function erhaltungGeschwindigkeit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const h = pick(rng, [1.2, 1.5, 1.8, 2, 2.4, 2.5, 3, 3.6, 4, 4.5, 5, 6, 7.5, 8, 10, 12, 15, 16, 18, 20, 24, 25, 28, 30, 32, 35, 40, 45, 50, 60, 75, 80]);
    const g = pick(rng, [9.81, 10]);
    return rechne({
      kontext: `erhaltung v 1 ${h}-${g}`,
      aufgabe: `Ein Körper fällt ohne Luftwiderstand aus ${zahl(h)} m Höhe. $g = ${zahl(g)}\\ \\mathsf{\\frac{N}{kg}}$. Wie groß ist die Geschwindigkeit kurz vor dem Boden?`,
      gegeben: [G("g", "Ortsfaktor", g, "N/kg"), G("h", "Höhe", h, "m")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: F9("v = \\sqrt{2 \\cdot g \\cdot h}", "sqrt(2*g*h)", ["v", "g", "h"], [
        vertauscht("v = g \\cdot h", "Die Geschwindigkeit wächst mit der Wurzel aus der Höhe."),
        vertauscht("v = 2 \\cdot g \\cdot h", "Die Geschwindigkeit wächst mit der Wurzel aus der Höhe."),
        vertauscht("v = \\sqrt{g \\cdot h}", "Die Energie wird mit 2 multipliziert, nicht nur mit g·h."),
      ], undefined, "Die Höhenenergie wird vollständig zur Bewegungsenergie."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      antwortsatz: true,
      zusammen: true,
      tipp: "Rechne zuerst unter der Wurzel, dann ziehe die Wurzel.",
    }, level, rng);
  }
  if (level === 2) {
    const h1 = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50]);
    const h2 = between(rng, 1, Math.floor(h1 / 2));
    const g = pick(rng, [9.81, 10]);
    return rechne({
      kontext: `erhaltung v 2 ${h1}-${h2}-${g}`,
      aufgabe: `Ein Wagen startet aus der Ruhe in ${zahl(h1)} m Höhe und rollt ohne Reibung bis auf ${zahl(h2)} m herunter. $g = ${zahl(g)}\\ \\mathsf{\\frac{N}{kg}}$. Wie schnell ist er am unteren Punkt?`,
      gegeben: [G("g", "Ortsfaktor", g, "N/kg"), G("h_1", "Starthöhe", h1, "m"), G("h_2", "Endhöhe", h2, "m")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: F9("v = \\sqrt{2 \\cdot g \\cdot (h_1 - h_2)}", "sqrt(2*g*(h_1 - h_2))", ["v", "g", "h_1", "h_2"], [
        vertauscht("v = \\sqrt{2 \\cdot g \\cdot (h_1 + h_2)}", "Die Höhendifferenz steht in der Klammer, nicht die Summe."),
        vertauscht("v = 2 \\cdot g \\cdot (h_1 - h_2)", "Die Geschwindigkeit wächst mit der Wurzel aus der Höhendifferenz."),
        vertauscht("v = \\sqrt{g \\cdot (h_1 - h_2)}", "Die Energie wird mit 2 multipliziert."),
      ], undefined, "Nur der Höhenunterschied zählt für die Energie, die zur Bewegungsenergie wird."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      zusammen: true,
      tipp: "Rechne zuerst unter der Wurzel, dann ziehe die Wurzel.",
    }, level, rng);
  }
  return hoeheAusV(rng);
}

function erhaltungKonten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gesamt = pick(rng, [80, 100, 120, 140, 150, 160, 180, 200, 220, 250]);
    const hoehe = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100]);
    const rest = gesamt - hoehe;
    if (rest < 10) return erhaltungKonten(level, rng); // retry if too small
    return {
      intro: [{ t: "text", parts: ["Ein Körper wird gehoben und fällt dann. Die Summe der Energien bleibt gleich."] }],
      steps: [schritt("Ergänze das fehlende Konto.", [tabelle(["Konto", "Energie in J"], [
        [["Höhenenergie"], [zahl(hoehe)]],
        [["Bewegungsenergie"], [zahlGap(rest, { relTolerance: 0.01 })]],
        [["Summe"], [zahl(gesamt)]],
      ], true)], "Die Summe aller Konten bleibt gleich. Was fehlt noch?", `Die Bewegungsenergie beträgt ${zahl(rest)} J.`)],
      context: `erhaltung-konten 1 ${gesamt}-${hoehe}`,
    };
  }
  if (level === 2) {
    const gesamt = pick(rng, [100, 120, 150, 180, 200, 220, 250, 300]);
    const hoehe = pick(rng, [30, 40, 50, 60, 70, 80, 90, 100, 120]);
    const bew = between(rng, 10, Math.max(10, gesamt - hoehe - 10));
    const rest = gesamt - hoehe - bew;
    if (rest < 10) return erhaltungKonten(level, rng);
    return {
      intro: [{ t: "text", parts: ["Ein Körper wird gehoben, fällt und wird durch Reibung gebremst."] }],
      steps: [schritt("Ergänze die fehlende thermische Energie.", [tabelle(["Konto", "Energie in J"], [
        [["Höhenenergie"], [zahl(hoehe)]],
        [["Bewegungsenergie"], [zahl(bew)]],
        [["thermische Energie"], [zahlGap(rest, { relTolerance: 0.01 })]],
        [["Summe"], [zahl(gesamt)]],
      ], true)], "Die Summe der drei Konten ist die Gesamtenergie. Was fehlt noch?", `Die thermische Energie beträgt ${zahl(rest)} J.`)],
      context: `erhaltung-konten 2 ${gesamt}-${hoehe}-${bew}`,
    };
  }
  const gesamt = pick(rng, [100, 120, 150, 180, 200, 220, 250, 300]);
  const hoehe = pick(rng, [30, 40, 50, 60, 70, 80, 90, 100, 120]);
  const bew = between(rng, 10, Math.max(10, gesamt - hoehe - 10));
  const rest = gesamt - hoehe - bew;
  if (rest < 10) return erhaltungKonten(level, rng);
  return {
    intro: [{ t: "text", parts: ["Ein Körper fällt aus der Ruhe und wird durch die Luft gebremst. Am Start sind die Konten für Bewegung und Umgebung leer."] }],
    steps: [schritt("Ergänze für den späteren Zeitpunkt die thermische Energie und die Summe.", [tabelle(["Konto in J", "am Start", "später"], [
      [["Höhenenergie"], [zahl(gesamt)], [zahl(hoehe)]],
      [["Bewegungsenergie"], ["0"], [zahl(bew)]],
      [["thermische Energie"], ["0"], [zahlGap(rest, { relTolerance: 0.01, fehler: [{ wert: gesamt - hoehe, frage: "Das ist die abgegebene Höhenenergie. Steckt ein Teil davon noch in einem anderen Konto?" }] })]],
      [["Summe"], [zahl(gesamt)], [zahlGap(gesamt, { relTolerance: 0.01, fehler: [{ wert: hoehe + bew, frage: "Du hast die thermische Energie vergessen. Ändert sich die Summe mit der Zeit?" }].filter((f) => f.wert !== rest) })]],
    ], true)], "Vergleiche die Summe am Start mit der später. Kann Energie verschwinden?", `Die Summe bleibt ${zahl(gesamt)} J. Thermische Energie: ${zahl(gesamt)} J − ${zahl(hoehe)} J − ${zahl(bew)} J = ${zahl(rest)} J`)],
    context: `erhaltung-konten 3 ${gesamt}-${hoehe}-${bew}`,
  };
}

/** Stufe 1: Momente nach der gespeicherten Energie sortieren */
const SPANN_KARTEN: KorbKarte[] = [
  { text: "eine gespannte Feder in einem Spielzeugauto", korb: 0 },
  { text: "ein gespannter Bogen vor dem Schuss", korb: 0 },
  { text: "ein gedehntes Gummiband in der Hand", korb: 0 },
  { text: "eine zusammengedrückte Feder im Kugelschreiber", korb: 0 },
  { text: "ein eingedrücktes Trampolintuch im tiefsten Punkt eines Sprungs", korb: 0 },
  { text: "ein Stein oben auf einer Mauer", korb: 1 },
  { text: "Wasser in einem Stausee", korb: 1 },
  { text: "ein Buch auf einem Regal", korb: 1 },
  { text: "ein Klettergerüst, auf dem ein Kind sitzt", korb: 1 },
  { text: "eine rollende Kugel auf dem Fußboden", korb: 2 },
  { text: "ein fahrendes Auto auf ebener Straße", korb: 2 },
  { text: "ein fliegender Pfeil über dem Boden in Bogenhöhe", korb: 2 },
  { text: "ein Skater, der auf ebenem Weg rollt", korb: 2 },
];

/** Stufe 2: Federkatapulte mit passender Energie und Masse, die Höhe bleibt realistisch */
const KATAPULTE = [
  { wer: "Die Feder einer Spielzeugkanone schießt eine Kugel", ms: [0.02, 0.05], hs: [1, 1.5, 2, 3] },
  { wer: "Die Feder eines Spielzeugfroschs schleudert den Frosch", ms: [0.02, 0.04], hs: [0.4, 0.6, 0.8, 1] },
  { wer: "Eine große Schleuder schießt einen Gummiball", ms: [0.1, 0.2], hs: [2, 2.5, 3, 4] },
  { wer: "Eine starke Feder wirft einen Holzklotz", ms: [0.3, 0.5], hs: [0.5, 1, 1.5, 2] },
];

function erhaltungSpannenergie(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Spannenergie", "Höhenenergie", "Bewegungsenergie"], SPANN_KARTEN, 6);
    return {
      intro: [{ t: "text", parts: ["Welche Energie ist in diesem Moment das Wichtigste? Der Boden ist das Nullniveau."] }],
      steps: [schritt("Sortiere die Situationen nach der Energie.", [k], "Ist etwas verformt, höher als der Boden oder in Bewegung?", "Spannenergie steckt in Verformtem, Höhenenergie in Angehobenem, Bewegungsenergie in Bewegtem.")],
      context: `spann 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const kat = pick(rng, KATAPULTE);
    const m = pick(rng, kat.ms);
    const h = pick(rng, kat.hs);
    const E = rund3(m * 9.81 * h);
    return rechneF({
      kontext: `erhaltung spann 2 ${m} ${h}`,
      aufgabe: `${kat.wer} (${zahl(m)} kg) mit ${zahl(E)} J Spannenergie senkrecht nach oben. Rechne ohne Reibung mit ${G_TEXT}. Wie hoch fliegt der Körper?`,
      gegeben: [G("E", "Spannenergie", E, "J"), G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg")],
      gesucht: ["h", "Höhe", "m"],
      formel: F9("E = m \\cdot g \\cdot h", "m*g*h", ["E", "m", "g", "h"], [
        vertauscht("E = m \\cdot g / h", "Wird die Höhenenergie kleiner, je höher der Körper ist?"),
        vertauscht("E = m \\cdot h / g", "Wird die Höhenenergie kleiner, wenn der Ortsfaktor größer ist?"),
      ], "E/(m*g)", "Am höchsten Punkt ist die ganze Spannenergie zu Höhenenergie geworden."),
      antwort: "Die Höhe beträgt {wert}.",
      zusammen: true,
      tipp: `Welche Energieart hat der Körper oben, und wie groß ist seine Gewichtskraft bei ${zahl(m)} kg?`,
    }, level, rng, [
      [E / m, "Der Ortsfaktor fehlt. Durch welche Kraft musst du teilen?"],
      [E / 9.81, "Die Masse fehlt. Durch welche Kraft musst du teilen?"],
      [E * m * 9.81, "Kommt der Körper höher, wenn er schwerer ist?"],
    ], true);
  }
  // Federkennlinie: Ursprungsgerade, Fläche darunter ist ein Dreieck
  const formen: [number, number][][] = [];
  for (const x of [3, 4, 5, 6, 8]) for (const h of [2, 3, 4, 5, 6]) formen.push([[0, 0], [x, h]]);
  const sx = pick(rng, [0.02, 0.05, 0.1]);
  const sy = pick(rng, [2, 5, 10]);
  const a = steigungFlaeche({
    aufgabe: "Du dehnst eine Feder. Das Diagramm zeigt die Zugkraft $F$ über der Verlängerung $s$.",
    stufe: 1,
    art: "flaeche",
    x: { symbol: "s", name: "Weg", einheit: "m", schritt: sx },
    y: { symbol: "F", name: "Kraft", einheit: "N", schritt: sy },
    ergebnis: { symbol: "E", name: "Spannenergie", einheit: "J", units: ["J", "N", "m"] },
    eigeneFormen: formen,
    deutung: { richtig: "Die Fläche ist die Spannenergie.", falsch: [] },
  }, rng);
  const E = a.gesamt!;
  const k = pick(rng, [2, 3]);
  const wort = k === 2 ? "doppelt" : "dreimal";
  const doppelt = schritt(`Dieselbe Feder wird nun ${wort} so weit gedehnt wie am Ende des Diagramms. Wie groß ist die Spannenergie dann?`,
    [zahlFeld(rund(E * k * k, 6), "J", { label: "$E =$", relTolerance: 0.015, fehler: [{ wert: rund(E * k, 6), frage: "Du hast nur die Verlängerung vergrößert. Was geschieht mit der Kraft am Ende des Dreiecks?" }] })],
    "Zeichne dir das größere Dreieck vor. Wie ändern sich Grundseite und Höhe?",
    `Grundseite und Höhe werden beide ${wort} so groß, die Fläche also ${k * k}-mal so groß:\n${k * k} · ${zahl(E, 4)} J = ${zahl(E * k * k, 4)} J`);
  // der erste Schritt des Formats (Deutung der Fläche) entfällt, die Entscheidung steht am Ende
  return aufg({ intro: a.intro, steps: [...a.steps.slice(1), doppelt], context: `erhaltung spann 3 ${sx} ${sy} ${a.knoten[1]!.join("-")} ${k}` });
}

/** erhaltung-grenzen Stufe 1: Darf man Reibung und Luftwiderstand vernachlässigen? Je Szene genau eine passende Antwort. */
type GrenzArt = "ideal" | "luft" | "reibung";
const GRENZ_OPT: Record<GrenzArt, string> = {
  ideal: "Beides ist hier vernachlässigbar.",
  luft: "Der Luftwiderstand ist zu groß.",
  reibung: "Die Reibung am Boden ist zu groß.",
};
const GRENZ_SZENEN: { text: string; art: GrenzArt; frage: string }[] = [
  { text: "Ein Stein fällt aus 2 m Höhe auf den Boden.", art: "ideal", frage: "Bremst die Luft einen kleinen, schweren Stein auf 2 m merklich?" },
  { text: "Eine Stahlkugel fällt im Labor 1 m tief.", art: "ideal", frage: "Bremst die Luft eine schwere Kugel auf so kurzer Strecke merklich?" },
  { text: "Ein Gleiter fährt auf einer Luftkissenbahn.", art: "ideal", frage: "Wozu bläst die Luftkissenbahn Luft unter den Gleiter?" },
  { text: "Eine schwere Pendelkugel schwingt ein einziges Mal hin und her.", art: "ideal", frage: "Kommt die Kugel nach einer Schwingung fast wieder gleich hoch?" },
  { text: "Eine Glasmurmel rollt ein kurzes Stück auf einer glatten Bahn hinab.", art: "ideal", frage: "Wird eine Murmel auf einer kurzen, glatten Bahn merklich gebremst?" },
  { text: "Ein Apfel fällt vom Baum ins Gras.", art: "ideal", frage: "Bremst die Luft einen Apfel auf wenigen Metern merklich?" },
  { text: "Eine Vogelfeder schwebt zu Boden.", art: "luft", frage: "Fällt eine Feder so schnell wie ein Stein? Was bremst sie?" },
  { text: "Ein Fallschirmspringer schwebt mit offenem Schirm zur Erde.", art: "luft", frage: "Wozu hat der Fallschirm eine so große Fläche?" },
  { text: "Ein Blatt Papier segelt vom Tisch zu Boden.", art: "luft", frage: "Fällt ein flaches Blatt so schnell wie eine Kugel? Was bremst es?" },
  { text: "Ein Federball fliegt über das Netz.", art: "luft", frage: "Warum wird ein Federball im Flug so schnell langsamer?" },
  { text: "Ein Radfahrer rollt mit 40 km/h einen langen Berg hinab.", art: "luft", frage: "Was spürt der Radfahrer bei 40 km/h im Gesicht?" },
  { text: "Ein aufgeblasener Luftballon fällt von der Decke.", art: "luft", frage: "Fällt ein leichter, großer Ballon so schnell wie ein Stein?" },
  { text: "Eine Holzkiste wird über einen Teppich geschoben und rutscht aus.", art: "reibung", frage: "Wie weit rutscht eine Kiste auf einem Teppich, nachdem du loslässt?" },
  { text: "Ein Schlitten rutscht über eine Stelle mit Sand.", art: "reibung", frage: "Was passiert mit einem Schlitten auf Sand? Was bremst ihn dort?" },
  { text: "Ein Spielzeugauto rollt über einen dicken Teppich.", art: "reibung", frage: "Wie weit rollt ein Spielzeugauto auf einem dicken Teppich?" },
  { text: "Ein Holzklotz rutscht eine raue Holzrampe hinab.", art: "reibung", frage: "Was passiert zwischen einem Holzklotz und einer rauen Rampe?" },
  { text: "Ein Auto bremst mit blockierenden Reifen auf der Straße.", art: "reibung", frage: "Was bremst das Auto: die Luft oder die Reifen auf der Straße?" },
  { text: "Ein Fahrrad mit schleifender Bremse rollt einen kleinen Hügel hinab.", art: "reibung", frage: "Was macht eine schleifende Bremse mit der Bewegungsenergie?" },
];
/** Anfang der Rückmeldung je gewählter falscher Option */
const GRENZ_VOR: Record<GrenzArt, string> = { ideal: "", luft: "Mit der Luft hat das hier wenig zu tun. ", reibung: "Am Boden reibt hier kaum etwas. " };
const GRENZ_ERKL: Record<GrenzArt, string> = {
  ideal: "Hier geht nur sehr wenig Energie an die Umgebung. Man darf Reibung und Luftwiderstand vernachlässigen.",
  luft: "Hier geht viel Energie durch den Luftwiderstand an die Umgebung. Man darf ihn nicht vernachlässigen.",
  reibung: "Hier geht viel Energie durch die Reibung am Boden an die Umgebung. Man darf sie nicht vernachlässigen.",
};
function grenzenS1(rng: Rng): Gen {
  const zwei = sample(rng, GRENZ_SZENEN, 2);
  return {
    intro: [{ t: "text", parts: ["Darf man in der Energiebilanz Reibung und Luftwiderstand vernachlässigen?"] }],
    steps: zwei.map((sz) => schritt(sz.text, [wahl(rng, GRENZ_OPT[sz.art], (Object.keys(GRENZ_OPT) as GrenzArt[]).filter((a) => a !== sz.art).map((a) => WG(GRENZ_OPT[a], `${GRENZ_VOR[a]}${sz.frage}`)))],
      "Geht hier viel oder wenig Energie an die Umgebung? Wodurch?", GRENZ_ERKL[sz.art])),
    context: `grenzen 1 ${zwei.map((s) => s.text.slice(0, 20)).join("|")}`,
  };
}

/** Szenen für Stufe 2 und 3: Start aus der Ruhe in der Höhe h (g = 10 N/kg), gemessene Geschwindigkeit unten */
const GRENZ_BAHN = [
  { wer: "Ein Schlitten", der: "der Schlitten", wo: "eine Rodelbahn", m: [20, 25, 30, 40], h: [5, 7.2, 12.8, 20] },
  { wer: "Ein Skateboarder", der: "der Skateboarder", wo: "eine Rampe", m: [40, 50, 60], h: [1.8, 3.2, 5] },
  { wer: "Ein Fahrrad mit Fahrerin", der: "das Fahrrad mit Fahrerin", wo: "einen Hügel", m: [70, 80, 90], h: [5, 7.2, 12.8] },
  { wer: "Ein Achterbahnwagen", der: "der Wagen", wo: "die erste Abfahrt", m: [400, 500, 600], h: [20, 28.8, 45] },
  { wer: "Ein Wagen", der: "der Wagen", wo: "eine lange Fahrbahn im Labor", m: [0.5, 1, 2], h: [0.8, 1.25, 1.8] },
] as const;
const vIdeal = (h: number) => Math.sqrt(2 * 10 * h);

function grenzenS2(rng: Rng): Gen {
  const b = pick(rng, GRENZ_BAHN);
  const h = pick(rng, b.h as readonly number[]);
  const vi = rund(vIdeal(h), 3);
  const f = pick(rng, [0.98, 0.97, 0.96, 0.85, 0.8, 0.75, 0.7]);
  const vr = Math.round(vi * f * 10) / 10;
  const klein = vr >= 0.95 * vi;
  return {
    intro: [{ t: "text", parts: [`${b.wer} fährt aus der Ruhe ${b.wo} hinab, ${deutsch(h)} m Höhenunterschied. Unten misst man ${deutsch(vr)} m/s. Rechne mit $g = 10\\,\\mathsf{\\frac{N}{kg}}$.`] }],
    steps: [
      schritt("Wie groß wäre die Geschwindigkeit unten ohne Reibung und Luftwiderstand?", [zahlFeld(vi, "m/s", { label: "$v_{\\mathsf{ideal}} =$", relTolerance: 0.02, fehler: [{ wert: rund(2 * 10 * h, 3), frage: "Das ist $v^{2}$. Was fehlt noch?" }, { wert: rund(10 * h, 3), frage: "Setze die Höhenenergie oben gleich der Bewegungsenergie unten. Wo bleibt der Faktor ½?" }] })],
        "Die Höhenenergie oben wird ohne Reibung ganz zu Bewegungsenergie. Was folgt aus $m \\cdot g \\cdot h = \\frac{1}{2} \\cdot m \\cdot v^{2}$ für $v$?",
        `$v = \\sqrt{2 \\cdot g \\cdot h} = \\sqrt{2 \\cdot 10\\,\\mathsf{\\frac{N}{kg}} \\cdot ${deutsch(h).replace(",", "{,}")}\\,\\mathsf{m}} \\approx ${deutsch(vi).replace(",", "{,}")}\\,\\mathsf{\\frac{m}{s}}$`),
      schritt(`Gemessen sind ${deutsch(vr)} m/s. Darf man hier Reibung und Luftwiderstand vernachlässigen?`, [wahl(rng,
        klein ? "Ja, die Geschwindigkeit ist fast die ideale." : "Nein, sie ist deutlich kleiner als die ideale.", [
          klein ? WG("Nein, sie ist deutlich kleiner als die ideale.", `Vergleiche ${deutsch(vr)} m/s mit deinem idealen Wert. Ist das ein großer Unterschied?`) : WG("Ja, die Geschwindigkeit ist fast die ideale.", `Vergleiche ${deutsch(vr)} m/s mit deinem idealen Wert. Ist das wirklich fast gleich?`),
          WG("Nein, es kam sogar Energie dazu.", "Ist die gemessene Geschwindigkeit größer als die ideale? Woher käme Energie?"),
        ])],
        "Wie groß ist der Unterschied zwischen gemessener und idealer Geschwindigkeit?",
        klein ? `${deutsch(vr)} m/s sind fast ${deutsch(vi)} m/s. Es geht nur wenig Energie an die Umgebung, die Näherung passt.` : `${deutsch(vr)} m/s sind deutlich weniger als ${deutsch(vi)} m/s. Ein merklicher Teil der Energie ging durch Reibung und Luftwiderstand an die Umgebung.`),
    ],
    context: `grenzen 2 ${b.wer} ${h} ${vr}`,
  };
}

function grenzenS3(rng: Rng): Gen {
  const b = pick(rng, GRENZ_BAHN);
  const m = pick(rng, b.m as readonly number[]);
  const h = pick(rng, b.h as readonly number[]);
  const vr = Math.round(vIdeal(h) * pick(rng, [0.9, 0.85, 0.8, 0.75]) * 10) / 10;
  const EH = rund3(m * 10 * h), EB = rund3(0.5 * m * vr * vr);
  const anteil = rund(((m * 10 * h - 0.5 * m * vr * vr) / (m * 10 * h)) * 100, 1);
  const einheitJ = (x: number) => `${deutsch(x)} J`;
  return {
    intro: [{ t: "text", parts: [`${b.wer} (${deutsch(m)} kg) fährt aus der Ruhe ${b.wo} hinab, ${deutsch(h)} m Höhenunterschied. Unten misst man ${deutsch(vr)} m/s. Rechne mit $g = 10\\,\\mathsf{\\frac{N}{kg}}$.`] }],
    steps: [
      schritt(`Wie viel Höhenenergie hat ${b.der} oben gegenüber unten?`, [zahlFeld(EH, "J", { label: "$E_{\\mathsf{H}} =$", relTolerance: 0.01, fehler: [{ wert: rund(m * h, 4), frage: "Der Ortsfaktor fehlt. Mit welchem Wert musst du noch malnehmen?" }] })],
        "Welche Größen brauchst du für die Höhenenergie?", `$E_{\\mathsf{H}} = m \\cdot g \\cdot h$\n${deutsch(m)} kg · $10\\,\\mathsf{\\frac{N}{kg}}$ · ${deutsch(h)} m = ${einheitJ(EH)}`),
      schritt(`Wie viel Bewegungsenergie hat ${b.der} unten?`, [zahlFeld(EB, "J", { label: "$E_{\\mathsf{kin}} =$", relTolerance: 0.01, fehler: [{ wert: rund(m * vr * vr, 4), frage: "Der Faktor ½ fehlt." }, { wert: rund(0.5 * m * vr, 4), frage: "Die Geschwindigkeit steht im Quadrat." }] })],
        "Welche Größen brauchst du für die Bewegungsenergie, und wie steht $v$ darin?", `$E_{\\mathsf{kin}} = \\frac{1}{2} \\cdot m \\cdot v^{2}$\n½ · ${deutsch(m)} kg · $(${deutsch(vr).replace(",", "{,}")}\\,\\mathsf{\\frac{m}{s}})^{2}$ ≈ ${einheitJ(EB)}`),
      schritt("Wie viel Prozent der Höhenenergie gingen an die Umgebung?", [zahlFeld(anteil, "%", { label: "Anteil =", relTolerance: 0.03, fehler: [{ wert: rund(100 - anteil, 3), frage: "Das ist der Anteil, der zu Bewegungsenergie wurde. Gefragt ist der Rest." }] })],
        "Welcher Teil der Höhenenergie ist unten nicht als Bewegungsenergie da?", `An die Umgebung:\n${deutsch(EH)} J − ${deutsch(EB)} J = ${deutsch(rund3(EH - EB))} J\nAnteil:\n${deutsch(rund3(EH - EB))} J : ${deutsch(EH)} J ≈ ${deutsch(anteil)} %`),
    ],
    context: `grenzen 3 ${b.wer} ${m} ${h} ${vr}`,
  };
}

function erhaltungGrenzen(level: Level, rng: Rng): Gen {
  return level === 1 ? grenzenS1(rng) : level === 2 ? grenzenS2(rng) : grenzenS3(rng);
}

/** erhaltung-bremsen Stufe 1: Faktor der Bewegungsenergie und des Bremswegs bei gleicher Bremskraft (Ablenker k, 1/k, 1) */
const FAKTOR_WORT: Record<string, string> = { "4": "viermal so", "9": "neunmal so", "16": "16-mal so", "2": "doppelt so", "3": "dreimal so", "0.25": "ein Viertel so", "0.5": "halb so", "0.111": "ein Neuntel so", "0.333": "ein Drittel so", "1": "genauso" };
const fw = (k: number) => FAKTOR_WORT[String(rund(k, 3))]!;
const BREMS_FZ = ["Ein Auto", "Ein Motorrad", "Ein Bus", "Ein Lkw", "Ein Roller", "Ein Radfahrer"];
const BREMS_V: [number, number][] = [[30, 60], [50, 100], [20, 40], [40, 80], [25, 50], [20, 60], [30, 90], [60, 30], [80, 40], [100, 50], [90, 30], [60, 20]];
function bremsenS1(rng: Rng): Gen {
  const wer = pick(rng, BREMS_FZ);
  const [v1, v2] = pick(rng, BREMS_V.filter(([a, b2]) => !(wer === "Ein Radfahrer" || wer === "Ein Roller") || Math.max(a, b2) <= 40));
  const k = v2 / v1, k2 = k * k;
  const opt = (x: number, _n: "groß") => (x === 1 ? "Sie bleibt gleich groß." : `Sie wird ${fw(x)} groß.`);
  const optB = (x: number) => (x === 1 ? "Er bleibt gleich lang." : `Er wird ${fw(x)} lang.`);
  const schneller = k > 1;
  return {
    intro: [{ t: "text", parts: [`${wer} fährt einmal mit ${v1} km/h und einmal mit ${v2} km/h. Die Bremskraft ist beide Male gleich.`] }],
    steps: [
      schritt(`Wie ändert sich die Bewegungsenergie bei ${v2} km/h gegenüber ${v1} km/h?`, [wahl(rng, opt(k2, "groß"), [
        WG(opt(k, "groß"), "Du hast nur mit dem Faktor der Geschwindigkeit gerechnet. Wie steht $v$ in der Formel für die Bewegungsenergie?"),
        WG(opt(1 / k, "groß"), schneller ? "Bei höherer Geschwindigkeit steckt mehr Energie im Fahrzeug. Kann sie dann kleiner werden?" : "Bei kleinerer Geschwindigkeit steckt weniger Energie im Fahrzeug. Kann sie dann größer werden?"),
        WG(opt(1, "groß"), "Die Geschwindigkeit ändert sich. Kann die Bewegungsenergie dann gleich bleiben?"),
      ])], "Wie steht die Geschwindigkeit in der Formel für die Bewegungsenergie?", `$E_{\\mathsf{kin}} = \\frac{1}{2} m v^{2}$. Die Geschwindigkeit wird ${fw(k)} groß, die Bewegungsenergie ${fw(k2)} groß.`),
      schritt("Wie ändert sich der Bremsweg?", [wahl(rng, optB(k2), [
        WG(optB(k), "Die Bremse muss die ganze Bewegungsenergie umsetzen. Mit welchem Faktor hat sich die Energie geändert?"),
        WG(optB(1 / k2), schneller ? "Mehr Bewegungsenergie bei gleicher Bremskraft: Braucht das Fahrzeug dann einen kürzeren Weg?" : "Weniger Bewegungsenergie bei gleicher Bremskraft: Braucht das Fahrzeug dann einen längeren Weg?"),
        WG(optB(1), "Die Bremskraft bleibt gleich, die Energie nicht. Kann der Bremsweg dann gleich bleiben?"),
      ])], "Die Bremskraft bleibt gleich. Wie hängt der Bremsweg dann von der Bewegungsenergie ab?", `Bei gleicher Bremskraft ist der Bremsweg proportional zur Bewegungsenergie. Er wird also auch ${fw(k2)} lang.`),
    ],
    context: `bremsen 1 ${wer} ${v1} ${v2}`,
  };
}

const BREMSEN_SICHERHEIT: Frage[] = [
  { frage: "Warum gilt vor Schulen oft Tempo 30 statt 50?", richtig: "Der Bremsweg ist etwa ein Drittel so lang.", falsch: [WG("Der Bremsweg ist etwa halb so lang.", "Wie geht die Geschwindigkeit in die Bewegungsenergie ein? Mit welchem Faktor ändert sich der Bremsweg dann?"), WG("Der Bremsweg bleibt gleich lang.", "Ein langsameres Auto hat weniger Bewegungsenergie. Was folgt für den Bremsweg?")], hint: "Die Bremse muss die Bewegungsenergie umsetzen. Wie hängt sie von v ab?", erklaerung: "Der Bremsweg wächst mit v². (30 : 50)² = 0,36, also etwa ein Drittel." },
  { frage: "Faustregel: Abstand in Metern gleich halbe Tachoanzeige. Warum muss der Abstand mit dem Tempo wachsen?", richtig: "Reaktionsweg und Bremsweg werden länger.", falsch: [WG("Nur der Bremsweg wird länger.", "Auch in der Reaktionszeit rollt das Auto weiter. Wie weit kommt es bei hohem Tempo?"), WG("Die Bremsen wirken bei Tempo stärker.", "Stärkere Bremsen würden den Abstand verkleinern. Was wird bei höherem Tempo länger?")], hint: "Was legt das Auto zurück, bis der Fahrer reagiert, und was danach?", erklaerung: "In der Reaktionszeit fährt ein schnelleres Auto weiter, und der Bremsweg wächst sogar mit v². Deshalb braucht man mehr Abstand." },
  { frage: "Jonas sagt: „Bei 100 statt 50 km/h brauche ich doppelt so viel Bremsweg.“ Emma sagt: „Viermal so viel.“ Wer hat recht?", richtig: "Emma.", falsch: [WG("Jonas.", "Wie hängt die Bewegungsenergie von v ab? Was folgt für den Bremsweg?"), WG("Keiner von beiden.", "Die Geschwindigkeit verdoppelt sich. Wie oft so groß wird dann die Bewegungsenergie?")], hint: "Mit welchem Faktor ändert sich die Geschwindigkeit, und wie geht er in die Bewegungsenergie ein?", erklaerung: "Der Bremsweg wächst mit v². Doppelte Geschwindigkeit heißt vierfacher Bremsweg." },
  { frage: "Warum soll man bei nasser Straße langsamer fahren?", richtig: "Die Bremskraft ist kleiner.", falsch: [WG("Die Bewegungsenergie ist bei Nässe größer.", "Hängt die Bewegungsenergie vom Wetter ab? Was ändert sich zwischen Reifen und Straße?"), WG("Bei Nässe ist der Bremsweg kürzer.", "Haften die Reifen auf nasser Straße besser oder schlechter?")], hint: "Wie gut haften die Reifen auf nasser Straße?", erklaerung: "Auf nasser Straße ist die Reibung und damit die Bremskraft kleiner. Dieselbe Bewegungsenergie braucht einen längeren Bremsweg." },
  { frage: "Ein Lkw ist voll beladen und doppelt so schwer wie leer. Die Bremskraft bleibt gleich. Was gilt für den Bremsweg?", richtig: "Er wird doppelt so lang.", falsch: [WG("Er wird viermal so lang.", "Wird die Masse in der Bewegungsenergie quadriert? Welcher Faktor gilt?"), WG("Er bleibt gleich lang.", "Doppelte Masse heißt doppelte Bewegungsenergie. Was folgt bei gleicher Bremskraft?")], hint: "Wie hängt die Bewegungsenergie von der Masse ab?", erklaerung: "Doppelte Masse heißt doppelte Bewegungsenergie. Bei gleicher Bremskraft wird der Bremsweg doppelt so lang." },
  { frage: "Ein Auto fährt in der Stadt 60 statt 50 km/h. Was gilt für den Bremsweg?", richtig: "Er wird fast 1,5-mal so lang.", falsch: [WG("Er wird nur 1,2-mal so lang.", "1,2 ist das Verhältnis der Geschwindigkeiten. Wie geht v in den Bremsweg ein?"), WG("Er ändert sich kaum.", "Die Geschwindigkeit steigt um ein Fünftel. Wie stark wächst dann die Bewegungsenergie?")], hint: "Mit welchem Faktor ändert sich die Geschwindigkeit, und wie geht er in den Bremsweg ein?", erklaerung: "(60 : 50)² = 1,44. Schon 10 km/h mehr machen den Bremsweg fast 1,5-mal so lang." },
  { frage: "Bei 30 km/h ist der Bremsweg eines Autos 4 m. Wie lang ist er bei 50 km/h etwa?", richtig: "Etwa 11 m.", falsch: [WG("Etwa 7 m.", "Das wäre 4 m · 50 : 30. Wie geht v in den Bremsweg ein?"), WG("Etwa 4 m.", "Bleibt der Bremsweg bei höherem Tempo gleich?")], hint: "Mit welchem Faktor ändert sich die Geschwindigkeit, und wie geht er in den Bremsweg ein?", erklaerung: "(50 : 30)² ≈ 2,8. 4 m · 2,8 ≈ 11 m." },
  { frage: "Warum sind die Bremsen nach einer Vollbremsung aus 100 km/h viel heißer als aus 50 km/h?", richtig: "Sie haben viermal so viel Energie umgesetzt.", falsch: [WG("Sie haben doppelt so viel Energie umgesetzt.", "Wie hängt die Bewegungsenergie von v ab?"), WG("Schnelles Fahren heizt sie schon vorher auf.", "Vor dem Bremsen sind die Bremsen kaum warm. Woher kommt die Wärme?")], hint: "Welche Formel beschreibt die Bewegungsenergie, und wie steht v darin?", erklaerung: "Bei doppelter Geschwindigkeit ist die Bewegungsenergie viermal so groß. Die Bremsen müssen sie ganz in thermische Energie umsetzen." },
];

function erhaltungBremsen(level: Level, rng: Rng): Gen {
  if (level === 1) return bremsenS1(rng);
  if (level === 2) {
    const m = pick(rng, [600, 800, 1000, 1200, 1500, 1800, 2000]);
    const v = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90]);
    // Bremskraft an die Masse gekoppelt: 4 bis 8 N je kg (trockene bis nasse Straße)
    const FB = m * pick(rng, [4, 5, 6, 7, 8]);
    return rechneF({
      kontext: `erhaltung bremsen 2 ${m}-${v}-${FB}`,
      aufgabe: `Ein Fahrzeug mit ${zahl(m)} kg fährt ${zahl(v)} km/h. Die Bremskraft beträgt ${zahl(FB)} N. Wie lang ist der Bremsweg?`,
      gegeben: [G("m", "Masse", m, "kg"), G("v", "Geschwindigkeit", v, "km/h"), G("F", "Bremskraft", FB, "N")],
      gesucht: ["s", "Bremsweg", "m"],
      formel: F9("s = \\frac{m \\cdot v^2}{2 \\cdot F}", "m*v^2/(2*F)", ["s", "m", "v", "F"], [
        vertauscht("s = m \\cdot v^2 \\cdot 2 \\cdot F", "Du hast mit der Bremskraft malgenommen. Wird der Bremsweg bei stärkerer Bremse länger oder kürzer?"),
        vertauscht("s = m \\cdot v / (2 \\cdot F)", "Wie steht die Geschwindigkeit in der Bewegungsenergie?"),
        vertauscht("s = 2 \\cdot F / (m \\cdot v^2)", "Zähler und Nenner sind vertauscht. Wird der Bremsweg bei höherer Geschwindigkeit länger oder kürzer?"),
      ], undefined, "Die Bewegungsenergie wird vollständig von der Bremskraft abgebaut."),
      antwort: "Der Bremsweg beträgt {wert}.",
      zusammen: true,
      tipp: `Wie groß ist die Bewegungsenergie bei ${zahl(v)} km/h, und auf welchem Weg nimmt die Bremse sie mit ${zahl(FB)} N auf?`,
    }, level, rng, [
      [(m * v * v) / (2 * FB), "Du hast die Geschwindigkeit in km/h eingesetzt. Welche Einheit braucht die Formel?"],
      [(m * (v / 3.6) ** 2) / FB, "Der Faktor ½ aus der Bewegungsenergie fehlt."],
      [(m * (v / 3.6)) / (2 * FB), "Wie steht die Geschwindigkeit in der Bewegungsenergie?"],
    ]);
  }
  return fragen(BREMSEN_SICHERHEIT, rng, 2);
}

// ---------------------------------------------------------------------------
// 1.3 Versuch zur Überprüfung des Energieerhaltungssatzes planen

/** erhaltung-versuch-planen (Katalog 1.3): Stufe 1 Messgrößen und Geräte zuordnen (h, v, m), Stufe 2 Aufbau und Fehlerquellen,
 *  Stufe 3 Messwerte auswerten und Höhenenergie mit Bewegungsenergie vergleichen */
const ERHALTUNG_PLAN_L1: Frage[] = [
  { frage: "Mit welchem Gerät misst man die Starthöhe der Kugel?", richtig: "Mit einem Maßstab.", falsch: [WG("Mit einer Lichtschranke.", "Eine Lichtschranke misst eine Zeit. Womit misst man eine Länge?"), WG("Mit einer Waage.", "Die Waage zeigt die Masse. Womit misst man eine Länge?")], hint: "Die Höhe ist eine Länge. Womit misst man Längen?", erklaerung: "Die Starthöhe ist eine Länge. Man misst sie mit einem Maßstab." },
  { frage: "Womit bestimmt man die Geschwindigkeit der Kugel am Ende der Bahn?", richtig: "Mit einer Lichtschranke.", falsch: [WG("Mit einem Maßstab.", "Ein Maßstab misst nur eine Länge. Was braucht man außerdem für eine Geschwindigkeit?"), WG("Mit einem Thermometer.", "Ein Thermometer misst die Temperatur. Was braucht man für eine Geschwindigkeit?")], hint: "Für eine Geschwindigkeit braucht man einen Weg und eine Zeit.", erklaerung: "Die Lichtschranke misst, wie lange die Kugel den Strahl unterbricht. Daraus ergibt sich die Geschwindigkeit." },
  { frage: "Die Masse der Kugel soll bestimmt werden. Welches Gerät nimmt man?", richtig: "Mit einer Waage.", falsch: [WG("Mit einer Stoppuhr.", "Die Stoppuhr misst eine Zeit. Welches Gerät zeigt die Masse?"), WG("Mit einem Maßstab.", "Ein Maßstab misst eine Länge. Welches Gerät zeigt die Masse?")], hint: "Welches Gerät zeigt Gramm oder Kilogramm an?", erklaerung: "Die Masse bestimmt man mit einer Waage." },
  { frage: "Welche Größen braucht man für die Höhenenergie der Kugel am Start?", richtig: "Masse und Starthöhe.", falsch: [WG("Masse und Geschwindigkeit.", "Das braucht man für die Bewegungsenergie. Wovon hängt die Höhenenergie ab?"), WG("Nur die Geschwindigkeit.", "Am Start ruht die Kugel. Wovon hängt ihre Energie dort ab?")], hint: "Wie berechnet man die Höhenenergie?", erklaerung: "Die Höhenenergie ist m · g · h. Man braucht die Masse und die Starthöhe." },
  { frage: "Welche Größen braucht man für die Bewegungsenergie der Kugel am Ende?", richtig: "Masse und Geschwindigkeit.", falsch: [WG("Masse und Starthöhe.", "Das braucht man für die Höhenenergie. Wovon hängt die Bewegungsenergie ab?"), WG("Nur die Starthöhe.", "Am Ende ist die Kugel unten und schnell. Wovon hängt ihre Energie dort ab?")], hint: "Wie berechnet man die Bewegungsenergie?", erklaerung: "Die Bewegungsenergie ist ½ · m · v². Man braucht die Masse und die Geschwindigkeit." },
  { frage: "Die Lichtschranke misst, wie lange die Kugel den Strahl unterbricht. Was braucht man noch für die Geschwindigkeit?", richtig: "Den Durchmesser der Kugel.", falsch: [WG("Die Masse der Kugel.", "Geschwindigkeit ist Weg durch Zeit. Welchen Weg legt die Kugel im Strahl zurück?"), WG("Die Starthöhe.", "Geschwindigkeit ist Weg durch Zeit. Welchen Weg legt die Kugel im Strahl zurück?")], hint: "Welchen Weg legt die Kugel zurück, während sie den Strahl unterbricht?", erklaerung: "Während der Unterbrechung legt die Kugel ihren Durchmesser zurück. v = Durchmesser : Zeit." },
  { frage: "Was misst man, um die Energieerhaltung auf einer Kugelbahn zu prüfen?", richtig: "Starthöhe und Endgeschwindigkeit.", falsch: [WG("Nur die Zeit für die ganze Bahn.", "Aus der Gesamtzeit lassen sich die Energien nicht direkt berechnen. Welche Größen braucht man?"), WG("Die Temperatur der Kugel.", "Die Erwärmung ist winzig. Welche Größen braucht man für die beiden Energien?")], hint: "Welche Energie hat die Kugel am Start, welche am Ende?", erklaerung: "Aus der Starthöhe folgt die Höhenenergie, aus der Endgeschwindigkeit die Bewegungsenergie. Diese vergleicht man." },
  { frage: "Muss man die Masse kennen, wenn man nur prüfen will, ob Höhenenergie und Bewegungsenergie gleich sind?", richtig: "Nein, sie kürzt sich heraus.", falsch: [WG("Ja, sonst geht es nicht.", "Steht m in beiden Energien? Was geschieht beim Gleichsetzen?"), WG("Nein, schwere Kugeln sind am Ende schneller.", "Rechne für zwei Massen nach: Was geschieht mit m beim Gleichsetzen?")], hint: "Setze m · g · h = ½ · m · v². Was geschieht mit m?", erklaerung: "Die Masse steht auf beiden Seiten und kürzt sich heraus. Für den Vergleich reicht g · h = ½ · v²." },
];
const ERHALTUNG_PLAN_L2: Frage[] = [
  { frage: "Wo muss die Lichtschranke stehen, um die Endgeschwindigkeit zu messen?", richtig: "Am unteren Ende der Bahn.", falsch: [WG("Am Start der Bahn.", "Am Start ruht die Kugel. Wo ist sie am schnellsten?"), WG("In der Mitte der Bahn.", "Dort ist die Kugel erst einen Teil der Höhe hinabgerollt. Wo ist sie am schnellsten?")], hint: "Wo ist die Kugel am schnellsten?", erklaerung: "Die Lichtschranke steht am unteren Ende. Dort hat die Kugel die ganze Höhe hinter sich." },
  { frage: "Von welcher Stelle aus misst man die Starthöhe?", richtig: "Von der Höhe der Lichtschranke aus.", falsch: [WG("Vom Fußboden aus.", "Die Kugel rollt nur bis zur Lichtschranke hinab. Wie viel Höhe gibt sie bis dorthin ab?"), WG("Vom höchsten Punkt des Raums aus.", "Die Kugel startet nicht dort. Welcher Höhenunterschied zählt bis zur Messung?")], hint: "Bis wohin rollt die Kugel, bevor gemessen wird?", erklaerung: "Es zählt der Höhenunterschied zwischen Start und Lichtschranke." },
  { frage: "Warum kommt meist etwas weniger Bewegungsenergie heraus, als Höhenenergie hineingesteckt wurde?", richtig: "Reibung gibt Energie an die Umgebung ab.", falsch: [WG("Die Lichtschranke bremst die Kugel.", "Der Lichtstrahl berührt die Kugel nicht. Was bremst sie wirklich?"), WG("Die Kugel wird beim Rollen leichter.", "Die Masse bleibt gleich. Was bremst die Kugel?")], hint: "Was bremst die Kugel auf der Bahn?", erklaerung: "Rollreibung und Luft geben einen Teil der Energie als thermische Energie an die Umgebung ab." },
  { frage: "Wie hält man die Reibung im Versuch klein?", richtig: "Mit glatter Bahn und harter Kugel.", falsch: [WG("Mit einer Kugel aus Schaumstoff.", "Schaumstoff verformt sich und wird stark von der Luft gebremst. Ist das reibungsarm?"), WG("Mit Sand auf der Bahn.", "Sand macht die Bahn rau. Ist das reibungsarm?")], hint: "Was bremst eine rollende Kugel am wenigsten?", erklaerung: "Eine glatte Bahn und eine harte, schwere Kugel halten Reibung und Luftwiderstand klein." },
  { frage: "Warum misst man bei jeder Starthöhe mehrmals?", richtig: "Um zufällige Abweichungen auszugleichen.", falsch: [WG("Um die Reibung zu verringern.", "Ändert sich an Bahn und Kugel etwas, wenn man die Messung wiederholt?"), WG("Weil die erste Messung immer falsch ist.", "Jede Messung kann etwas abweichen. Wozu dient ein Mittelwert?")], hint: "Wozu bildet man einen Mittelwert?", erklaerung: "Einzelne Messungen streuen etwas. Der Mittelwert mehrerer Messungen ist zuverlässiger." },
  { frage: "Die Kugel wird beim Start leicht angeschubst. Welche Folge hat das?", richtig: "Die Bewegungsenergie wird zu groß.", falsch: [WG("Die Bewegungsenergie wird zu klein.", "Ein Schubs gibt zusätzlich Energie. In welche Richtung verfälscht das?"), WG("Es hat keine Folge.", "Ein Schubs gibt zusätzlich Energie. Ist das egal?")], hint: "Bekommt die Kugel durch den Schubs zusätzlich Energie?", erklaerung: "Der Schubs gibt der Kugel zusätzliche Bewegungsenergie. Sie wird am Ende zu groß gemessen." },
  { frage: "Warum nimmt man lieber eine Stahlkugel als einen Tischtennisball?", richtig: "Die Luft bremst sie weniger.", falsch: [WG("Ohne Luft fallen schwere Kugeln schneller.", "Ohne Luft wären beide gleich schnell. Was bremst den leichten Ball besonders?"), WG("Der Ball ist zu klein für die Lichtschranke.", "Ein Tischtennisball unterbricht den Strahl genauso. Was bremst ihn besonders?")], hint: "Was bremst einen leichten Ball besonders stark?", erklaerung: "Der leichte Ball wird von der Luft stark gebremst. Bei der schweren Stahlkugel fällt das kaum ins Gewicht." },
  { frage: "Man misst die Starthöhe vom Tisch aus, die Lichtschranke steht aber 5 cm über dem Tisch. Was folgt?", richtig: "Die Höhenenergie wird zu groß berechnet.", falsch: [WG("Die Höhenenergie wird zu klein berechnet.", "Die gemessene Höhe ist größer als der Weg nach unten bis zur Lichtschranke. Zu groß oder zu klein?"), WG("Das spielt keine Rolle.", "Die Kugel rollt nur bis zur Lichtschranke. Stimmt die Höhe vom Tisch dann?")], hint: "Ist die gemessene Höhe größer oder kleiner als der Höhenunterschied bis zur Lichtschranke?", erklaerung: "Die gemessene Höhe ist 5 cm zu groß. Damit wird auch die Höhenenergie zu groß berechnet." },
];

/** Stufe 3: Messreihe mit drei Starthöhen auswerten; v aus √(2gh) mit etwas Reibung, damit E_Bew knapp unter E_Höhe liegt */
function versuchAuswerten(rng: Rng): Gen {
  const m = pick(rng, [0.2, 0.25, 0.4, 0.5]);
  const hs = pick(rng, [[0.2, 0.3, 0.4], [0.2, 0.4, 0.6], [0.3, 0.45, 0.6], [0.25, 0.35, 0.5]]);
  const f = pick(rng, [0.92, 0.94, 0.96]);
  const reihe = hs.map((h) => {
    const v = Number((Math.sqrt(2 * 9.81 * h) * f).toFixed(2));
    return { h, v, eH: rund3(m * 9.81 * h), eB: rund3(0.5 * m * v * v) };
  });
  // Fehlerwerte, die zugleich eine andere richtige Antwort wären, entfallen
  const werte = reihe.flatMap((r) => [r.eH, r.eB]);
  const nur = (liste: { wert: number; frage: string }[]) => liste.filter((f) => werte.every((w) => Math.abs(f.wert - w) > 0.03 * w));
  const tab = tabelle(["$h$ in cm", "$v$ in $\\mathsf{\\frac{m}{s}}$", "$E_{\\mathsf{H}}$ in $\\mathsf{J}$", "$E_{\\mathsf{kin}}$ in $\\mathsf{J}$"], reihe.map((r) => [
    [zahl(r.h * 100)], [zahl(r.v)],
    [zahlGap(r.eH, { decimal: true, relTolerance: 0.02, fehler: nur([{ wert: rund3(m * 9.81 * r.h * 100), frage: "Du hast die Höhe in cm eingesetzt. Wie viele Meter sind das?" }]) })],
    [zahlGap(r.eB, { decimal: true, relTolerance: 0.02, fehler: nur([{ wert: rund3(m * r.v * r.v), frage: "Hast du den Faktor ½ berücksichtigt?" }, { wert: rund3(0.5 * m * r.v), frage: "Hast du die Geschwindigkeit quadriert?" }]) })],
  ]));
  return {
    intro: [{ t: "text", parts: [`Ein Wagen mit ${zahl(m)} kg rollt aus verschiedenen Höhen eine Bahn hinab. Unten misst eine Lichtschranke die Geschwindigkeit. Rechne mit ${G_TEXT}.`] }],
    steps: [
      schritt("Berechne für jede Messung die Höhenenergie am Start und die Bewegungsenergie unten.", [tab], "Höhenenergie mit der Höhe in Metern, Bewegungsenergie mit der gemessenen Geschwindigkeit.", reihe.map((r) => `$h$ = ${zahl(r.h * 100)} cm: $E_{\\mathsf{H}}$ = ${zahl(r.eH)} J, $E_{\\mathsf{kin}}$ = ${zahl(r.eB)} J`).join("\n")),
      schritt("Was zeigt die Messreihe?", [wahl(rng, "Ein kleiner Teil floss in die Umgebung.", [
        WG("Die Energie ist nicht erhalten.", "Energie bleibt immer erhalten. Wohin könnte der Unterschied geflossen sein?"),
        WG("Die Masse wurde falsch gemessen.", "Die Masse steht in beiden Energien. Kann eine falsche Masse diesen Unterschied erzeugen?"),
      ])], "Die Bewegungsenergie ist jedes Mal etwas kleiner. Was bremst den Wagen?", "In jeder Zeile ist die Bewegungsenergie etwas kleiner als die Höhenenergie. Der Unterschied wurde durch Reibung an die Umgebung abgegeben."),
    ],
    context: `versuch 3 ${m} ${hs.join(",")} ${f}`,
  };
}

function erhaltungVersuchPlanen(level: Level, rng: Rng): Gen {
  if (level === 1) return fragen(ERHALTUNG_PLAN_L1, rng, 2);
  if (level === 2) return fragen(ERHALTUNG_PLAN_L2, rng, 2);
  return versuchAuswerten(rng);
}

// ---------------------------------------------------------------------------
// 1.4 Die Methode der Bilanzierung

/** bilanz-system-abgrenzen (Katalog 1.4): Stufe 1 System und Umgebung in einer Szene trennen, Stufe 2 Energieflüsse über die Grenze benennen,
 *  Stufe 3 abgeschlossenes oder offenes System begründen */
const BILANZ_SZENEN: { text: string; system: string; mehrzahl?: true; karten: KorbKarte[] }[] = [
  { text: "Ein Wagen rollt eine Rampe hinab.", system: "der Wagen mit seiner Ladung", karten: [
    { text: "der Wagen", korb: 0 }, { text: "die Räder des Wagens", korb: 0 }, { text: "die Ladung im Wagen", korb: 0 },
    { text: "die Rampe", korb: 1 }, { text: "die Luft", korb: 1 }, { text: "der Tisch unter der Rampe", korb: 1 } ] },
  { text: "Ein Kind springt auf einem Trampolin.", system: "das Kind und das Trampolin", mehrzahl: true, karten: [
    { text: "das Kind", korb: 0 }, { text: "das Sprungtuch", korb: 0 }, { text: "die Federn am Rand", korb: 0 },
    { text: "die Luft", korb: 1 }, { text: "der Rasen", korb: 1 }, { text: "die Zuschauer", korb: 1 } ] },
  { text: "Ein Wasserkocher erhitzt Wasser.", system: "der Wasserkocher mit dem Wasser", karten: [
    { text: "das Wasser", korb: 0 }, { text: "die Heizspirale", korb: 0 }, { text: "der Behälter", korb: 0 },
    { text: "die Küchenluft", korb: 1 }, { text: "die Steckdose", korb: 1 }, { text: "die Arbeitsplatte", korb: 1 } ] },
  { text: "Ein Fadenpendel schwingt an einem Stativ.", system: "die Kugel und der Faden", mehrzahl: true, karten: [
    { text: "die Pendelkugel", korb: 0 }, { text: "der Faden", korb: 0 },
    { text: "die Luft", korb: 1 }, { text: "das Stativ", korb: 1 }, { text: "der Tisch", korb: 1 }, { text: "die Schülerin, die zuschaut", korb: 1 } ] },
  { text: "Ein Radfahrer bremst vor einer Ampel.", system: "der Radfahrer mit seinem Fahrrad", karten: [
    { text: "der Radfahrer", korb: 0 }, { text: "die Bremsscheiben", korb: 0 }, { text: "die Reifen", korb: 0 },
    { text: "die Straße", korb: 1 }, { text: "die Luft", korb: 1 }, { text: "die Ampel", korb: 1 } ] },
];

const BILANZ_GRENZE_L2: Frage[] = [
  { frage: "System: ein Wagen auf einer Rampe. Er rollt hinab. Welche Energie fließt über die Systemgrenze?", richtig: "Thermische Energie an Rampe und Luft.", falsch: [WG("Gar keine, alles bleibt im System.", "Der Wagen reibt an Rampe und Luft. Was wird dabei warm?"), WG("Höhenenergie des Wagens an die Rampe.", "Die Höhenenergie gehört zum Wagen und wird in ihm umgewandelt. Was fließt durch Reibung hinaus?")], hint: "Was wird beim Rollen durch Reibung warm, das nicht zum System gehört?", erklaerung: "Durch Reibung fließt thermische Energie an Rampe und Luft. Sie verlässt das System." },
  { frage: "System: ein Aufzug mit Kabine und Motor. Er fährt nach oben. Welche Energie fließt in das System hinein?", richtig: "Elektrische Energie aus dem Netz.", falsch: [WG("Höhenenergie aus der Luft im Schacht.", "Die Luft gibt keine Höhenenergie ab. Woher bekommt der Motor seine Energie?"), WG("Gar keine, alles bleibt im System.", "Die Kabine gewinnt Höhenenergie. Woher kommt sie?")], hint: "Woher bekommt der Motor seine Energie?", erklaerung: "Elektrische Energie fließt aus dem Netz hinein. Im System wird sie zu Höhenenergie und etwas thermischer Energie." },
  { frage: "System: eine Tasse Suppe in der Mikrowelle. Welche Energie fließt in das System hinein?", richtig: "Strahlungsenergie aus der Mikrowelle.", falsch: [WG("Elektrische Energie aus der Steckdose.", "Die Steckdose ist mit dem Gerät verbunden, nicht mit der Suppe. Was trifft auf die Suppe?"), WG("Thermische Energie aus der Küchenluft.", "Die Küchenluft ist kühler als die heiße Suppe. Was erwärmt die Suppe?")], hint: "Was trifft in der Mikrowelle auf die Suppe?", erklaerung: "Die Mikrowelle sendet Strahlung aus. Diese Strahlungsenergie fließt in die Suppe und erwärmt sie." },
  { frage: "System: ein Ball, der aufspringt und jedes Mal weniger hoch kommt. Was fließt bei jedem Aufprall über die Systemgrenze?", richtig: "Thermische Energie und Schallenergie.", falsch: [WG("Höhenenergie des Balls an den Boden.", "Die Höhenenergie gehört zum Ball. Was hörst und was spürst du beim Aufprall?"), WG("Spannenergie des Balls an die Luft.", "Die Spannenergie steckt kurz im verformten Ball. Was verlässt ihn beim Aufprall?")], hint: "Was hörst du beim Aufprall, und was wird warm?", erklaerung: "Bei jedem Aufprall fließen thermische Energie und Schallenergie in die Umgebung. Der Ball hat danach weniger Energie." },
  { frage: "System: ein Solarmodul an einer Gartenpumpe. Welche Energie fließt in das Modul hinein?", richtig: "Strahlungsenergie der Sonne.", falsch: [WG("Elektrische Energie aus der Pumpe.", "Die Pumpe bekommt Energie vom Modul, nicht umgekehrt. Was trifft auf das Modul?"), WG("Bewegungsenergie des Wassers.", "Das Wasser fließt durch die Pumpe, nicht durch das Modul. Was trifft auf das Modul?")], hint: "Was trifft auf das Solarmodul?", erklaerung: "Die Strahlungsenergie der Sonne fließt in das Modul. Hinaus fließen elektrische Energie und thermische Energie." },
  { frage: "System: eine Drohne, die gleichmäßig steigt. Was nimmt im System ab?", richtig: "Die chemische Energie im Akku.", falsch: [WG("Die Höhenenergie der Drohne.", "Die Drohne steigt. Nimmt ihre Höhenenergie dann ab?"), WG("Die Bewegungsenergie der Drohne.", "Sie steigt gleichmäßig. Ändert sich ihre Geschwindigkeit?")], hint: "Woher nimmt die Drohne die Energie für den Aufstieg?", erklaerung: "Die chemische Energie im Akku nimmt ab. Die Höhenenergie nimmt zu, und thermische Energie fließt in die Luft." },
  { frage: "System: ein Kühlschrank mit seinem Innenraum. Welche Energie fließt hinaus?", richtig: "Thermische Energie an die Küchenluft.", falsch: [WG("Kälte aus dem Gerät in die Lebensmittel.", "Kälte ist keine Energieform. Was gibt der Kühlschrank hinten an die Küche ab?"), WG("Gar keine, alles bleibt im System.", "Die Rückseite des Kühlschranks ist warm. Was fließt dort hinaus?")], hint: "Warum ist die Rückseite des Kühlschranks warm?", erklaerung: "Elektrische Energie fließt hinein, thermische Energie fließt hinten an die Küchenluft hinaus." },
  { frage: "System: ein Bungee-Springer mit Seil, der langsam ausschwingt. Wohin fließt die Energie, die ihm fehlt?", richtig: "Als thermische Energie in Luft und Umgebung.", falsch: [WG("Sie bleibt als Spannenergie im Seil gespeichert.", "Am Ende hängt der Springer ruhig. Steckt dann noch viel Spannenergie im Schwingen?"), WG("Sie verschwindet nach und nach beim Schwingen.", "Energie bleibt erhalten. Wohin fließt sie über die Systemgrenze?")], hint: "Was bremst den Springer beim Schwingen?", erklaerung: "Luftwiderstand und Reibung im Seil geben Energie als thermische Energie an die Umgebung ab." },
];

const BILANZ_SYSTEM_L3: Frage[] = [
  { frage: "Wann nennt man ein System abgeschlossen?", richtig: "Wenn keine Energie die Grenze passiert.", falsch: [WG("Wenn es einen festen Deckel hat.", "Auch durch einen Deckel kann Energie fließen. Worauf kommt es an?"), WG("Wenn sich darin gar nichts mehr bewegt.", "Auch in einem abgeschlossenen System kann sich etwas bewegen. Worauf kommt es an der Grenze an?")], hint: "Was darf bei einem abgeschlossenen System über die Grenze fließen?", erklaerung: "Ein abgeschlossenes System tauscht keine Energie mit der Umgebung aus. Seine Gesamtenergie bleibt gleich." },
  { frage: "Ein Topf Wasser wird auf dem Herd erhitzt. Ist das System „Topf mit Wasser“ abgeschlossen oder offen?", richtig: "Offen, denn Energie fließt hinein.", falsch: [WG("Abgeschlossen, denn das Wasser bleibt im Topf.", "Es kommt auf die Energie an. Fließt Energie von der Herdplatte in den Topf?"), WG("Abgeschlossen, wenn ein Deckel drauf ist.", "Auch mit Deckel heizt die Platte den Topf. Fließt dann Energie über die Grenze?")], hint: "Fließt Energie von der Herdplatte in den Topf?", erklaerung: "Die Herdplatte führt dem Topf Energie zu. Das System ist offen." },
  { frage: "Für welches System kann man die Gesamtenergie als gleichbleibend ansehen?", richtig: "Ein gut gedämmter, verschlossener Behälter.", falsch: [WG("Ein Topf auf der heißen Herdplatte.", "Die Herdplatte führt Energie zu. Bleibt die Energie im Topf dann gleich?"), WG("Ein Auto, das an der Tankstelle tankt und fährt.", "Das Auto bekommt Kraftstoff und gibt Wärme ab. Bleibt seine Energie gleich?")], hint: "Bei welchem System fließt kaum Energie hinein oder hinaus?", erklaerung: "Durch einen gut gedämmten, verschlossenen Behälter fließt kaum Energie. Er ist näherungsweise abgeschlossen." },
  { frage: "Ein Pendel schwingt in Luft und wird langsamer. Warum ist „Pendel allein“ kein abgeschlossenes System?", richtig: "Es gibt Energie an die Luft ab.", falsch: [WG("Weil es sich hin und her bewegt.", "Auch in einem abgeschlossenen System darf sich etwas bewegen. Was fließt über die Grenze?"), WG("Weil es oben fest an einem Stativ hängt.", "Das Aufhängen allein macht es nicht offen. Was fließt über die Grenze?")], hint: "Warum wird das Pendel langsamer?", erklaerung: "Das Pendel gibt durch Reibung Energie an die Luft ab. Energie fließt über die Grenze, das System ist offen." },
  { frage: "Warum nimmt man beim fallenden Ball oft Ball und Luft zusammen als System?", richtig: "Dann bleibt fast alle Energie im System.", falsch: [WG("Weil die Luft schwerer ist als der Ball.", "Es geht nicht um die Masse. Wohin fließt die Energie, die die Luftreibung abgibt?"), WG("Weil der Ball sonst keine Energie hat.", "Der Ball hat auch allein Energie. Warum hilft es, die Luft dazuzunehmen?")], hint: "Wohin fließt die Energie durch Luftreibung?", erklaerung: "Die thermische Energie aus der Luftreibung bleibt dann im System. So lässt sich eine einfache Bilanz aufstellen." },
  { frage: "Ein Handy wird geladen. Ist das System „Handy“ offen oder abgeschlossen?", richtig: "Offen, denn elektrische Energie fließt hinein.", falsch: [WG("Abgeschlossen, denn das Gehäuse ist zu.", "Es kommt auf die Energie an. Fließt Energie über das Kabel hinein?"), WG("Abgeschlossen, solange es ausgeschaltet ist.", "Auch ausgeschaltet lädt es. Fließt dabei Energie hinein?")], hint: "Fließt beim Laden Energie über das Kabel?", erklaerung: "Beim Laden fließt elektrische Energie über das Kabel in das Handy. Das System ist offen." },
  { frage: "Was gilt für die Energie in einem abgeschlossenen System?", richtig: "Die Summe bleibt gleich.", falsch: [WG("Jede Energieform bleibt gleich.", "Im System kann sich eine Form in eine andere umwandeln. Was bleibt trotzdem gleich?"), WG("Sie nimmt mit der Zeit ab.", "Es fließt keine Energie hinaus. Kann die Summe dann abnehmen?")], hint: "Fließt Energie hinein oder hinaus? Was folgt dann für die Summe?", erklaerung: "Energieformen können sich umwandeln, aber die Summe aller Energien bleibt gleich." },
  { frage: "Ein Auto fährt mit gleichbleibendem Tempo. Warum braucht es trotzdem ständig Kraftstoff?", richtig: "Es gibt ständig Energie an die Umgebung ab.", falsch: [WG("Die Bewegungsenergie nimmt ständig zu.", "Das Tempo bleibt gleich. Nimmt die Bewegungsenergie dann zu?"), WG("Der Kraftstoff macht das Auto schwerer.", "Es geht um Energie. Was gibt das Auto ständig an Luft und Straße ab?")], hint: "Was gibt das Auto beim Fahren ständig an Luft und Straße ab?", erklaerung: "Das Auto ist ein offenes System. Es gibt ständig thermische Energie an die Umgebung ab, der Kraftstoff gleicht das aus." },
];

/** Skizze je Szene (gleiche Reihenfolge wie BILANZ_SZENEN) mit drei Grenzen: passend, zu klein, zu groß (Rechtecke [x, y, Breite, Höhe]) */
type Rahmen = [number, number, number, number];
const BILANZ_BILDER: { teile: unknown[]; passend: Rahmen; zuKlein: Rahmen; zuGross: Rahmen; fehlt: string; zuviel: string }[] = [
  { // Wagen mit Ladung auf der Rampe
    teile: [{ k: "ground", from: [0, 0.5], to: [12, 0.5] }, { k: "poly", points: [[1, 0.5], [11, 0.5], [1, 3.5]] },
      { k: "rect", at: [3, 3.6], w: 3, h: 1.2, label: "Wagen" }, { k: "circle", center: [3.6, 3.3], r: 0.3 }, { k: "circle", center: [5.4, 3.3], r: 0.3 },
      { k: "rect", at: [3.4, 4.8], w: 2.2, h: 1, label: "Ladung" }, { k: "text", at: [9.5, 5.8], text: "Luft" }, { k: "text", at: [8.6, 2.3], text: "Rampe" }],
    passend: [2.6, 2.8, 3.8, 3.3], zuKlein: [2.6, 2.8, 3.8, 1.95], zuGross: [0.6, 0.6, 10.8, 5.8], fehlt: "Was liegt auf dem Wagen und gehört laut Text dazu?", zuviel: "Gehört die Rampe zum Wagen mit Ladung?" },
  { // Kind auf dem Trampolin
    teile: [{ k: "ground", from: [0, 0.5], to: [12, 0.5] }, { k: "line", from: [3, 0.5], to: [3, 2] }, { k: "line", from: [9, 0.5], to: [9, 2] }, { k: "line", from: [3, 2], to: [9, 2], thick: true },
      { k: "icon", name: "person", at: [6, 3], h: 2.2 }, { k: "text", at: [4.4, 4.6], text: "Kind" }, { k: "text", at: [6, 1.4], text: "Trampolin" }, { k: "text", at: [10.6, 5.6], text: "Luft" }],
    passend: [2.6, 0.8, 6.8, 4.8], zuKlein: [3.8, 2.7, 4.2, 2.9], zuGross: [0.3, 0.1, 11.4, 6.2], fehlt: "Laut Text gehört neben dem Kind noch etwas zum System. Was?", zuviel: "Gehören Boden und Luft zum System?" },
  { // Wasserkocher
    teile: [{ k: "ground", from: [0, 0.8], to: [12, 0.8] }, { k: "rect", at: [3.5, 0.8], w: 3, h: 4 }, { k: "rect", at: [3.6, 0.9], w: 2.8, h: 2.7, fill: "water", label: "Wasser" },
      { k: "text", at: [5, 4.2], text: "Kocher" }, { k: "rect", at: [9.4, 1.6], w: 1, h: 0.9 }, { k: "text", at: [9.9, 1.2], text: "Steckdose" }, { k: "text", at: [9.5, 5.4], text: "Küchenluft" }],
    passend: [3.1, 0.55, 3.8, 4.6], zuKlein: [3.55, 0.85, 2.9, 2.85], zuGross: [0.3, 0.2, 11.4, 6], fehlt: "Laut Text gehört nicht nur das Wasser dazu. Was noch?", zuviel: "Gehören Luft und Steckdose zum System?" },
  { // Fadenpendel am Stativ
    teile: [{ k: "ground", from: [0, 0.5], to: [12, 0.5] }, { k: "line", from: [2, 0.5], to: [2, 6], thick: true }, { k: "line", from: [2, 6], to: [6, 6], thick: true },
      { k: "line", from: [6, 6], to: [7.6, 2.6] }, { k: "circle", center: [7.8, 2.2], r: 0.45, fill: true }, { k: "text", at: [1.2, 3], text: "Stativ" }, { k: "text", at: [8.9, 1.9], text: "Kugel" }, { k: "text", at: [6.3, 4], text: "Faden" }, { k: "text", at: [10.5, 5.6], text: "Luft" }],
    passend: [5.4, 1.5, 4.3, 4.65], zuKlein: [7.1, 1.5, 2.6, 1.5], zuGross: [0.5, 0.7, 9.4, 5.7], fehlt: "Laut Text gehört neben der Kugel noch etwas dazu. Was?", zuviel: "Gehört das Stativ laut Text zum System?" },
  { // Radfahrer an der Ampel
    teile: [{ k: "ground", from: [0, 0.8], to: [12, 0.8] }, { k: "circle", center: [3, 1.7], r: 0.9 }, { k: "circle", center: [6.4, 1.7], r: 0.9 }, { k: "line", from: [3, 1.7], to: [4.6, 1.7] }, { k: "line", from: [4.6, 1.7], to: [6.4, 1.7] },
      { k: "icon", name: "person", at: [4.6, 2.1], h: 2.6 }, { k: "text", at: [4.6, 5.3], text: "Radfahrer" }, { k: "line", from: [10, 0.8], to: [10, 4.5] }, { k: "text", at: [10, 5], text: "Ampel" }, { k: "text", at: [8.4, 0.4], text: "Straße" }],
    passend: [1.8, 0.85, 5.9, 4.9], zuKlein: [3.4, 2, 2.4, 3.75], zuGross: [0.5, 0.15, 11.2, 5.9], fehlt: "Laut Text gehört nicht nur der Mensch dazu. Was noch?", zuviel: "Gehören Straße und Ampel zum System?" },
];
const skizzeAus = (items: unknown[], alt: string): Content => ({ t: "sketch", width: 12, height: 6.6, alt, items }) as unknown as Content;
/** Kärtchen ohne Beschriftungen (zu klein zum Lesen): die Namen stehen im großen Bild darüber */
function grenzBild(b: (typeof BILANZ_BILDER)[number], rahmen: Rahmen, name: string): Content {
  const [x, y, w, h] = rahmen;
  const teile = (b.teile as { k: string; label?: string }[]).filter((t) => t.k !== "text").map(({ label: _weg, ...t }) => t);
  return skizzeAus([...teile, { k: "rect", at: [x, y], w, h, dashed: true, thick: true, color: "coral" }], name);
}

function grenzen(sz: (typeof BILANZ_SZENEN)[number], rng: Rng): Content {
  const b = BILANZ_BILDER[BILANZ_SZENEN.indexOf(sz)]!;
  const arten = shuffled(rng, ["passend", "zuKlein", "zuGross"] as const);
  const namen = ["A", "B", "C"];
  return {
    t: "choice", options: namen, answer: [arten.indexOf("passend")],
    cards: arten.map((a, i) => grenzBild(b, b[a], `Bild ${namen[i]} mit gestrichelter Grenze`)),
    mistakes: arten.flatMap((a, option) => (a === "passend" ? [] : [{ option, message: a === "zuKlein" ? b.fehlt : b.zuviel }])),
  } as Content;
}

function bilanzSystemAbgrenzen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const sz = pick(rng, BILANZ_SZENEN);
    const k = koerbe(rng, ["System", "Umgebung"], sz.karten, 5);
    return {
      intro: [{ t: "text", parts: [`${sz.text} Für die Energiebilanz ist das System ${sz.system}.`] }, skizzeAus(BILANZ_BILDER[BILANZ_SZENEN.indexOf(sz)]!.teile, "Skizze der Szene mit beschrifteten Teilen")],
      steps: [
        schritt("In welchem Bild umschließt die gestrichelte Grenze genau das System?", [grenzen(sz, rng)], "Lies im Text, was zum System gehört. Liegt alles davon innen und sonst nichts?", `Die Grenze muss genau ${sz.system} umschließen.`),
        schritt("Ordne zu: Was gehört zum System, was zur Umgebung?", [k], "Gehört der Gegenstand zu dem, was als System festgelegt ist?", `Zum System ${sz.mehrzahl ? "gehören" : "gehört"} ${sz.system}. Alles andere ist Umgebung.`),
      ],
      context: `bilanz-system 1 ${sz.text} ${k.left.join("|")}`,
    };
  }
  return fragen(level === 2 ? BILANZ_GRENZE_L2 : BILANZ_SYSTEM_L3, rng, 2);
}

const E_H = "$E_{\\mathsf{H}}$", E_KIN = "$E_{\\mathsf{kin}}$", E_TH = "$E_{\\mathsf{th}}$", E_SP = "$E_{\\mathsf{Sp}}$";
const bil = (l: string, r: string) => `$${l} = ${r}$`;
const eH = "E_{\\mathsf{H}}", eK = "E_{\\mathsf{kin}}", eT = "E_{\\mathsf{th}}", eS = "E_{\\mathsf{Sp}}";

/** Stufe 1: nur Höhe gegen Bewegung, hinunter und hinauf */
const BILANZ_FALL = [
  { text: "Ein Stein fällt", hoch: false, ms: [0.5, 1, 2, 3], hs: [3, 5, 8, 12] },
  { text: "Ein Sandsack fällt vom Gerüst", hoch: false, ms: [5, 8, 10], hs: [2, 4, 6] },
  { text: "Ein Turmspringer springt ins Becken", hoch: false, ms: [50, 60, 70], hs: [3, 5, 10] },
  { text: "Ein Blumentopf rutscht von der Fensterbank", hoch: false, ms: [1, 1.5, 2], hs: [3, 6, 9] },
  { text: "Ein Ball wird senkrecht nach oben geworfen", hoch: true, ms: [0.2, 0.4, 0.6], hs: [4, 6, 8, 10] },
  { text: "Eine Kugel wird senkrecht nach oben geschossen", hoch: true, ms: [0.05, 0.1, 0.2], hs: [5, 10, 15, 20] },
  { text: "Ein Kind wirft seinen Schlüssel senkrecht nach oben", hoch: true, ms: [0.1, 0.15], hs: [2, 3, 4] },
];

/** Stufe 2: gespannter Körper, der etwas nach oben bringt */
const BILANZ_SPANN = [
  { text: "Eine gespannte Feder schießt eine Kugel senkrecht nach oben", das: "Die Kugel", ms: [0.02, 0.03, 0.05], hs: [2, 3, 4, 5] },
  { text: "Ein gespannter Bogen schießt einen Pfeil senkrecht nach oben", das: "Der Pfeil", ms: [0.02, 0.025, 0.03], hs: [12, 16, 20, 25] },
  { text: "Das gespannte Tuch eines Trampolins schleudert ein Kind nach oben", das: "Das Kind", ms: [30, 35, 40, 45], hs: [0.8, 1, 1.2, 1.5] },
  { text: "Eine gespannte Steinschleuder schießt einen Stein senkrecht nach oben", das: "Der Stein", ms: [0.02, 0.04, 0.05], hs: [6, 8, 10, 12] },
  { text: "Die gespannte Feder eines Springstocks lässt ein Kind nach oben hüpfen", das: "Das Kind", ms: [30, 35, 40], hs: [0.2, 0.3, 0.4] },
];

/** Stufe 3: Fahrt bergab mit Reibung; Werte je Szene, Verlustanteil 10 bis 30 % */
const BILANZ_BAHN = [
  { wer: "Ein Achterbahnwagen", er: "Er", ms: [500, 600, 800], hs: [12, 15, 20, 25], kj: true },
  { wer: "Ein Schlitten mit Kind", er: "Er", ms: [40, 50, 60], hs: [3, 4, 5, 6], kj: false },
  { wer: "Ein Skateboarder", er: "Er", ms: [45, 55, 65], hs: [1.5, 2, 2.5, 3], kj: false },
  { wer: "Eine Radfahrerin", er: "Sie", ms: [65, 75, 85], hs: [5, 6, 8, 10], kj: false },
];

function bilanzAufstellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = pick(rng, BILANZ_FALL), m = pick(rng, s.ms), h = pick(rng, s.hs);
    const E = Number((m * 9.81 * h).toPrecision(3));
    const vorher = s.hoch ? "Bewegungsenergie beim Abwurf" : "Höhenenergie oben";
    const nachher = s.hoch ? "Höhenenergie ganz oben" : "Bewegungsenergie unten";
    const oben = "Höhenenergie " + (s.hoch ? "ganz oben" : "oben"), unten = "Bewegungsenergie " + (s.hoch ? "beim Abwurf" : "unten");
    const th = "thermische Energie";
    return {
      intro: [{ t: "text", parts: [`${s.text}. Masse: ${zahl(m)} kg, Höhe: ${zahl(h)} m, ${G_TEXT}. Reibung und Luftwiderstand spielen keine Rolle.`] }],
      steps: [
        schritt("Stelle die Energiebilanz auf.", [{ t: "text", parts: ["Energie am Anfang: ", selectGap(rng, vorher, [
          WG(nachher, "Das ist die Energie, die erst am Ende da ist. Was hat der Körper am Anfang?"), WG(th, "Ohne Reibung wird nichts warm. Was hat der Körper am Anfang?")]),
          " = Energie am Ende: ", selectGap(rng, nachher, [
          WG(vorher, "Das ist die Energie vom Anfang. Was ist am Ende daraus geworden?"), WG(th, "Ohne Reibung wird nichts warm. Was ist am Ende da?")])] }],
          "Wo ist der Körper am Anfang, wo am Ende? Ist er dann hoch oder schnell?", `Ohne Reibung gilt: ${vorher} = ${nachher}.`),
        schritt(`Wie groß ist die ${s.hoch ? "Bewegungsenergie beim Abwurf" : "Bewegungsenergie unten"}? Rechne mit deiner Bilanz.`, [zahlFeld(E, "J", { label: "$E =$", relTolerance: 0.02 })],
          "Welche der beiden Energien kannst du aus Masse und Höhe berechnen?", `Die ${oben} ist $E_{\\mathsf{H}} = m \\cdot g \\cdot h = ${zahl(E)}\\,\\mathsf{J}$. Nach der Bilanz ist die ${unten} genauso groß.`),
      ],
      context: `bilanz 1 ${s.text} ${m} ${h}`,
    };
  }
  if (level === 2) {
    const s = pick(rng, BILANZ_SPANN), m = pick(rng, s.ms), h = pick(rng, s.hs), anteil = pick(rng, [0.75, 0.8, 0.85, 0.9]);
    const EH = Number((m * 9.81 * h).toPrecision(3));
    const ES = Number((EH / anteil).toPrecision(2));
    const Eth = Number((ES - EH).toPrecision(3));
    return {
      intro: [{ t: "text", parts: [`${s.text}. Darin ist die Spannenergie ${zg(ES, "J")} gespeichert. ${s.das} (${zahl(m)} kg) steigt ${zahl(h)} m hoch, ${G_TEXT}.`] }],
      steps: [
        schritt("Welche Bilanz gilt vom gespannten Zustand bis zum höchsten Punkt?", [wahl(rng, bil(eS, `${eH} + ${eT}`), [
          WG(bil(eS, eH), "Die Luft und das Material werden etwas warm. Wo steht diese Energie in deiner Bilanz?"),
          WG(bil(eH, `${eS} + ${eT}`), "Bei dir ist am Ende mehr Energie nötig als am Anfang da war. Was war zuerst gespeichert?"),
          WG(bil(eT, `${eS} + ${eH}`), "Welche Energie ist am Anfang da, und was wird daraus?"),
        ])], "Was ist am Anfang gespeichert? Was ist am höchsten Punkt daraus geworden?", `Am Anfang gibt es ${E_SP}, am Ende ${E_H} und ${E_TH}:\n${bil(eS, `${eH} + ${eT}`)}`),
        schritt("Berechne die Höhenenergie am höchsten Punkt.", [zahlFeld(EH, "J", { label: "$E_{\\mathsf{H}} =$", relTolerance: 0.02 })], "Die Höhenenergie hängt von Masse, Ortsfaktor und Höhe ab.", `$E_{\\mathsf{H}} = m \\cdot g \\cdot h = ${zahl(EH)}\\,\\mathsf{J}$`),
        schritt("Wie viel Energie ging als thermische Energie an die Umgebung?", [zahlFeld(Eth, "J", { label: "$E_{\\mathsf{th}} =$", tolerance: Number((0.03 * ES).toPrecision(2)) })], "Löse deine Bilanz nach der thermischen Energie auf.", `$E_{\\mathsf{th}} = E_{\\mathsf{Sp}} - E_{\\mathsf{H}} = ${zahl(Eth)}\\,\\mathsf{J}$`),
      ],
      context: `bilanz 2 ${s.das} ${m} ${h} ${anteil}`,
    };
  }
  const s = pick(rng, BILANZ_BAHN), m = pick(rng, s.ms), h = pick(rng, s.hs), verlust = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3]);
  const gesucht = pick(rng, ["th", "h", "v"] as const);
  const einheit = s.kj ? "kJ" : "J", f = s.kj ? 1000 : 1;
  const v = Number(Math.sqrt(2 * 9.81 * h * (1 - verlust)).toFixed(1));
  const EH = Number(((m * 9.81 * h) / f).toPrecision(3));
  const Ek = Number(((0.5 * m * v * v) / f).toPrecision(3));
  const Eth = Number(((m * 9.81 * h - 0.5 * m * v * v) / f).toPrecision(2));
  const u = `\\,\\mathsf{${einheit}}`;
  const text = gesucht === "th"
    ? `${s.wer} (${zahl(m)} kg) fährt aus der Ruhe ${zahl(h)} m tief hinab. Unten ist ${s.er.toLowerCase()} ${zg(v, "m/s")} schnell.`
    : gesucht === "h"
      ? `${s.wer} (${zahl(m)} kg) startet oben aus der Ruhe und ist unten ${zg(v, "m/s")} schnell. Dabei gehen ${zg(Eth, einheit)} als thermische Energie an die Umgebung.`
      : `${s.wer} (${zahl(m)} kg) fährt aus der Ruhe ${zahl(h)} m tief hinab. Dabei gehen ${zg(Eth, einheit)} als thermische Energie an die Umgebung.`;
  const frage = gesucht === "th" ? "Wie viel thermische Energie geht an die Umgebung?" : gesucht === "h" ? "Wie hoch liegt der Start?" : "Wie schnell ist die Fahrt unten?";
  const bekannt: Step = gesucht === "th"
    ? schritt("Berechne die beiden Energien, die du kennst.", [{ t: "text", parts: ["Höhenenergie oben:"] }, zahlFeld(EH, einheit, { label: "$E_{\\mathsf{H}} =$", relTolerance: 0.02 }), { t: "text", parts: ["Bewegungsenergie unten:"] }, zahlFeld(Ek, einheit, { label: "$E_{\\mathsf{kin}} =$", relTolerance: 0.02 })],
      "Die eine Energie folgt aus der Höhe, die andere aus der Geschwindigkeit.", `$E_{\\mathsf{H}} = m \\cdot g \\cdot h = ${zahl(EH)}${u}$\n$E_{\\mathsf{kin}} = \\frac{1}{2} \\cdot m \\cdot v^2 = ${zahl(Ek)}${u}$`)
    : gesucht === "h"
      ? schritt("Berechne zuerst die Bewegungsenergie unten.", [zahlFeld(Ek, einheit, { label: "$E_{\\mathsf{kin}} =$", relTolerance: 0.02 })], "Die Bewegungsenergie hängt von der Masse und vom Quadrat der Geschwindigkeit ab.", `$E_{\\mathsf{kin}} = \\frac{1}{2} \\cdot m \\cdot v^2 = ${zahl(Ek)}${u}$`)
      : schritt("Berechne zuerst die Höhenenergie oben.", [zahlFeld(EH, einheit, { label: "$E_{\\mathsf{H}} =$", relTolerance: 0.02 })], "Die Höhenenergie hängt von Masse, Ortsfaktor und Höhe ab.", `$E_{\\mathsf{H}} = m \\cdot g \\cdot h = ${zahl(EH)}${u}$`);
  const ziel: Step = gesucht === "th"
    ? schritt(frage, [zahlFeld(Number((EH - Ek).toPrecision(3)), einheit, { label: "$E_{\\mathsf{th}} =$", tolerance: Number((0.015 * EH).toPrecision(2)) })], "Löse deine Bilanz nach der thermischen Energie auf.", `$E_{\\mathsf{th}} = E_{\\mathsf{H}} - E_{\\mathsf{kin}} = ${zahl(Number((EH - Ek).toPrecision(3)))}${u}$`)
    : gesucht === "h"
      ? schritt(frage, [zahlFeld(h, "m", { label: "$h =$", relTolerance: 0.03 })], "Berechne aus der Bilanz die Höhenenergie. Aus ihr folgt die Höhe.", `$E_{\\mathsf{H}} = E_{\\mathsf{kin}} + E_{\\mathsf{th}}$\n$h = \\frac{E_{\\mathsf{H}}}{m \\cdot g} = ${zahl(h)}\\,\\mathsf{m}$`)
      : schritt(frage, [zahlFeld(v, "m/s", { label: "$v =$", relTolerance: 0.03 })], "Berechne aus der Bilanz die Bewegungsenergie. Löse dann nach der Geschwindigkeit auf.", `$E_{\\mathsf{kin}} = E_{\\mathsf{H}} - E_{\\mathsf{th}}$\n$v = \\sqrt{\\frac{2 \\cdot E_{\\mathsf{kin}}}{m}} = ${zahl(v)}\\,\\mathsf{\\frac{m}{s}}$`);
  return {
    intro: [{ t: "text", parts: [`${text} Es gilt ${G_TEXT}. ${frage}`] }],
    steps: [
      schritt("Welche Energiebilanz gilt von oben bis unten?", [wahl(rng, bil(eH, `${eK} + ${eT}`), [
        WG(bil(eK, `${eH} + ${eT}`), "Bei dir ist unten mehr Energie zu verteilen, als oben da war. Woher sollte sie kommen?"),
        WG(bil(eH, `${eK} - ${eT}`), "Wird die Bewegungsenergie durch Reibung größer oder kleiner?"),
        WG(bil(eT, `${eH} + ${eK}`), "Die Bewegungsenergie gibt es erst unten. Was ist oben da, was ist unten da?"),
      ])], "Welche Energie ist oben da? In welche Energien hat sie sich unten aufgeteilt?", `Die ${E_H} von oben teilt sich auf in ${E_KIN} und ${E_TH}:\n${bil(eH, `${eK} + ${eT}`)}`),
      bekannt,
      ziel,
    ],
    context: `bilanz 3 ${s.wer} ${gesucht} ${m} ${h} ${verlust}`,
  };
}

// ---------------------------------------------------------------------------
// 1.5 Energie und Temperatur: innere Energie

/** innere-energie-temperatur (Katalog 1.5): Stufe 1 je-desto, Stufe 2 Beispiele vergleichen, Stufe 3 Alltagsaussagen korrigieren */
const INNERE_TEMP: Record<2 | 3, Frage[]> = {
  2: [
    { frage: "Eine Tasse Tee hat 80 °C, eine Badewanne 40 °C. Welche hat mehr innere Energie?", richtig: "Die Badewanne.", falsch: [WG("Die Tasse Tee.", "Der Tee ist heißer, aber wie viel Wasser ist darin im Vergleich zur Badewanne?"), WG("Beide gleich viel.", "Temperatur und Masse sind sehr verschieden. Was überwiegt?")], hint: "Vergleiche die Massen: Wie viel Wasser ist in der Tasse, wie viel in der Wanne?", erklaerung: "Die Badewanne enthält viel mehr Wasser. Trotz niedrigerer Temperatur hat sie viel mehr innere Energie." },
    { frage: "Ein glühender Funke einer Wunderkerze (über 1000 °C) und ein warmes Bad (38 °C): Was hat mehr innere Energie?", richtig: "Das warme Bad.", falsch: [WG("Der glühende Funke.", "Der Funke ist sehr heiß, aber winzig. Wie viel Masse hat er im Vergleich zum Badewasser?"), WG("Beide gleich viel.", "Temperatur und Masse sind sehr verschieden. Was überwiegt?")], hint: "Wie viel Masse hat ein Funke, wie viel das Badewasser?", erklaerung: "Der Funke ist heiß, hat aber fast keine Masse. Das Badewasser hat viel mehr innere Energie." },
    { frage: "Ein See und ein Glas Wasser haben beide 20 °C. Was gilt?", richtig: "Der See hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel innere Energie.", "Die Temperatur ist gleich. Ist auch die Masse gleich?"), WG("Das Glas hat mehr innere Energie.", "Die Temperatur ist gleich. Wo ist mehr Wasser?")], hint: "Gleiche Temperatur: Worauf kommt es dann an?", erklaerung: "Bei gleicher Temperatur hat der See wegen seiner riesigen Masse viel mehr innere Energie." },
    { frage: "Ein großer und ein kleiner Eisenwürfel haben beide 100 °C. Was gilt?", richtig: "Der große hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel, weil sie gleich heiß sind.", "Gleich heiß heißt gleiche Temperatur. Ist dann auch die innere Energie gleich?"), WG("Der kleine hat mehr innere Energie.", "Beide sind gleich heiß. Welcher hat mehr Teilchen?")], hint: "Gleiche Temperatur, gleicher Stoff: Was unterscheidet die Würfel?", erklaerung: "Gleicher Stoff, gleiche Temperatur: Der größere Würfel hat mehr Masse und damit mehr innere Energie." },
    { frage: "1 kg Wasser bei 50 °C und 2 kg Wasser bei 50 °C werden verglichen. Was gilt?", richtig: "2 kg haben doppelt so viel innere Energie.", falsch: [WG("Beide haben gleich viel.", "Die Temperatur ist gleich, die Masse nicht. Was folgt daraus?"), WG("1 kg hat mehr, weil es schneller warm wird.", "Beide sind schon gleich warm. Welche Menge hat mehr Teilchen in Bewegung?")], hint: "Doppelte Masse bei gleicher Temperatur: Was folgt für die innere Energie?", erklaerung: "Bei gleicher Temperatur und gleichem Stoff hat die doppelte Masse die doppelte innere Energie." },
    { frage: "Ein heißer Nagel (200 °C) fällt in einen Eimer lauwarmes Wasser (30 °C). Was hat vorher mehr innere Energie?", richtig: "Das Wasser im Eimer.", falsch: [WG("Der heiße Nagel.", "Der Nagel ist heißer, aber wie viel Masse hat er im Vergleich zum Eimer Wasser?"), WG("Beide gleich viel.", "Temperatur und Masse sind sehr verschieden. Was überwiegt?")], hint: "Vergleiche die Massen von Nagel und Wasser.", erklaerung: "Der Nagel ist heiß, aber klein. Das viele Wasser hat mehr innere Energie, obwohl es kühler ist." },
    { frage: "Warum kann ein kühler See mehr innere Energie haben als eine heiße Tasse Tee?", richtig: "Er hat viel mehr Masse.", falsch: [WG("Kalte Körper haben immer mehr.", "Bei gleicher Masse hat der wärmere Körper mehr innere Energie. Woran liegt es also hier?"), WG("Tee hat keine innere Energie.", "Jeder Körper hat innere Energie. Woran liegt der Unterschied?")], hint: "Wovon hängt die innere Energie außer der Temperatur ab?", erklaerung: "Die innere Energie hängt auch von der Masse ab. Die riesige Wassermenge im See gleicht die niedrige Temperatur mehr als aus." },
    { frage: "Zwei gleich große Becher mit 70 °C: einer mit Wasser, einer mit Öl. Was gilt für die innere Energie?", richtig: "Sie kann verschieden sein, der Stoff zählt.", falsch: [WG("Sie ist gleich, weil die Temperatur gleich ist.", "Die Temperatur ist gleich. Sind auch Stoff und Masse gleich?"), WG("Öl hat keine innere Energie.", "Jeder Stoff hat innere Energie. Was ist bei beiden verschieden?")], hint: "Was unterscheidet die beiden Becher außer dem Aussehen?", erklaerung: "Bei gleicher Temperatur hängt die innere Energie auch vom Stoff und von der Masse ab." },
  ],
  3: [
    { frage: "Jemand sagt: „Der Tee hat viel Wärme.“ Wie sagt man es fachsprachlich richtig?", richtig: "Der Tee hat viel innere Energie.", falsch: [WG("Der Tee hat viel Temperatur.", "Temperatur hat man nicht viel oder wenig, sie ist hoch oder niedrig. Was hat der Tee viel?"), WG("Der Tee hat viel Arbeit.", "Arbeit ist eine Übertragung, man hat sie nicht. Was steckt im heißen Tee?")], hint: "Wärme ist eine Energieübertragung. Was steckt im Tee selbst?", erklaerung: "Wärme ist die übertragene Energie. Im Tee steckt innere Energie." },
    { frage: "Jemand sagt: „Mach die Tür zu, die Kälte kommt herein.“ Was passiert physikalisch?", richtig: "Energie strömt aus dem warmen Raum nach draußen.", falsch: [WG("Kälte strömt von draußen herein.", "Kälte ist keine Größe, die strömt. In welche Richtung wird Energie übertragen?"), WG("Die Temperatur strömt hinaus.", "Temperatur strömt nicht. Was wird vom Warmen zum Kalten übertragen?")], hint: "Wird Energie vom Warmen zum Kalten übertragen oder umgekehrt?", erklaerung: "Energie wird vom wärmeren Raum zur kälteren Luft draußen übertragen. Der Raum kühlt ab." },
    { frage: "Jemand sagt: „Das Wasser hat 30 Grad Wärme.“ Was ist fachsprachlich richtig?", richtig: "Das Wasser hat die Temperatur 30 °C.", falsch: [WG("Das Wasser hat 30 J Wärme.", "Die Angabe 30 Grad ist eine Temperatur, keine Energie. Wie sagt man das richtig?"), WG("Das Wasser hat 30 °C innere Energie.", "°C ist keine Einheit der Energie. Welche Größe hat die Einheit °C?")], hint: "Welche Größe hat die Einheit °C?", erklaerung: "°C ist die Einheit der Temperatur. Das Wasser hat die Temperatur 30 °C." },
    { frage: "Jemand sagt: „Je heißer etwas ist, desto mehr Energie hat es, egal wie groß es ist.“ Was ist falsch?", richtig: "Die Masse spielt auch eine Rolle.", falsch: [WG("Nichts, das stimmt so.", "Vergleiche einen glühenden Funken mit einer warmen Badewanne. Stimmt der Satz dann?"), WG("Heiße Körper haben weniger Energie.", "Bei gleicher Masse hat der heißere Körper mehr innere Energie. Was fehlt also im Satz?")], hint: "Vergleiche einen glühenden Funken mit einer warmen Badewanne.", erklaerung: "Die innere Energie hängt von der Temperatur und von der Masse ab. Ein kleiner heißer Körper kann weniger haben als ein großer warmer." },
    { frage: "Jemand sagt: „Ein Pullover gibt Wärme ab.“ Was stimmt physikalisch?", richtig: "Er verringert die Energieabgabe des Körpers.", falsch: [WG("Er erzeugt selbst Wärme.", "Ein Pullover hat keine Energiequelle. Was bewirkt er stattdessen?"), WG("Er speichert Kälte für später.", "Kälte ist keine Größe, die man speichert. Was bewirkt der Pullover?")], hint: "Hat ein Pullover eine eigene Energiequelle? Was bewirkt er dann?", erklaerung: "Der Pullover isoliert: Der Körper gibt weniger Energie an die Umgebung ab." },
    { frage: "Jemand sagt: „Die Heizung hat eine Temperatur von 2000 W.“ Was ist falsch?", richtig: "Watt ist keine Einheit der Temperatur.", falsch: [WG("Nichts, das stimmt so.", "Welche Einheit hat die Temperatur? Passt Watt dazu?"), WG("Es müsste 2000 J heißen.", "Joule ist die Einheit der Energie. Welche Einheit hat die Temperatur?")], hint: "Welche Einheit hat die Temperatur?", erklaerung: "Temperaturen gibt man in °C oder K an. 2000 W gibt an, wie viel Energie die Heizung je Sekunde überträgt." },
    { frage: "Jemand sagt: „Im Winter hat ein Haus keine innere Energie mehr.“ Was stimmt?", richtig: "Es hat innere Energie, nur weniger.", falsch: [WG("Das stimmt, kalte Körper haben keine.", "Auch kalte Körper haben Teilchen in Bewegung. Haben sie dann keine innere Energie?"), WG("Es hat im Winter mehr innere Energie.", "Das Haus ist kälter. Was folgt daraus für die Teilchenbewegung?")], hint: "Bewegen sich die Teilchen in einem kalten Körper gar nicht mehr?", erklaerung: "Auch kalte Körper haben innere Energie. Bei niedrigerer Temperatur ist es nur weniger." },
    { frage: "Jemand sagt: „Der Ofen überträgt seine Temperatur auf den Raum.“ Wie heißt es richtig?", richtig: "Der Ofen überträgt Energie auf den Raum.", falsch: [WG("Der Ofen überträgt Kälte an den Raum.", "Kälte ist keine Größe, die übertragen wird. Was gibt der Ofen ab?"), WG("Der Ofen überträgt Masse an den Raum.", "Der Ofen wird nicht leichter. Was gibt er an den Raum ab?")], hint: "Was wird vom heißen Ofen zur kühleren Luft übertragen?", erklaerung: "Übertragen wird Energie. Dadurch steigt die Temperatur der Raumluft." },
  ],
};
/** Stufe 1: Je-desto als Lückensätze */
const INNERE_SAETZE: { vor: string; nach: string; richtig: string; falsch: [string, string][] }[] = [
  { vor: "Zwei Töpfe enthalten gleich warmes Wasser, in Topf A ist mehr. Die innere Energie von A ist", nach: "als die von B.", richtig: "größer", falsch: [["kleiner", "In A sind mehr Teilchen in Bewegung. Was folgt daraus?"], ["gleich groß", "Die Temperatur ist gleich. Ist auch die Masse gleich?"]] },
  { vor: "Zwei gleiche Eisenwürfel haben 20 °C und 90 °C. Die innere Energie des heißeren ist", nach: "als die des kälteren.", richtig: "größer", falsch: [["kleiner", "Zum Erwärmen wurde Energie zugeführt. Was folgt daraus?"], ["gleich groß", "Masse und Stoff sind gleich. Ist auch die Temperatur gleich?"]] },
  { vor: "Tee kühlt in der Tasse ab. Seine innere Energie wird dabei", nach: ".", richtig: "kleiner", falsch: [["größer", "Fließt beim Abkühlen Energie in den Tee hinein oder heraus?"], ["nicht verändert", "Die Temperatur sinkt. Kann die innere Energie dann gleich bleiben?"]] },
  { vor: "Bei gleicher Temperatur hat der Körper mit der größeren Masse", nach: "innere Energie.", richtig: "mehr", falsch: [["weniger", "Vergleiche eine Tasse und eine Badewanne voll Wasser. Wo sind mehr Teilchen in Bewegung?"], ["genauso viel", "Die Temperatur ist gleich. Sind damit auch Temperatur und innere Energie dasselbe?"]] },
  { vor: "Zwei Körper aus demselben Stoff haben gleiche Masse. Der kältere hat", nach: "innere Energie.", richtig: "weniger", falsch: [["mehr", "Was passiert mit der Bewegung der Teilchen, wenn es kälter wird?"], ["genauso viel", "Die Masse ist gleich. Zählt für die innere Energie nur die Masse?"]] },
  { vor: "1 kg und 2 kg Wasser haben beide 40 °C. Die 2 kg haben", nach: "so viel innere Energie wie das 1 kg.", richtig: "doppelt", falsch: [["halb", "Mehr Wasser bedeutet mehr Teilchen. Was folgt daraus?"], ["genau", "Die Temperatur ist gleich. Ist auch die Masse gleich?"]] },
  { vor: "Man teilt heißes Wasser auf zwei Becher auf. Die Temperatur in jedem Becher ist", nach: "wie vorher.", richtig: "gleich", falsch: [["halb so hoch", "Wird Wasser kälter, nur weil man es umfüllt?"], ["doppelt so hoch", "Wird Wasser wärmer, nur weil man es umfüllt?"]] },
  { vor: "Man teilt heißes Wasser auf zwei gleich volle Becher auf. Jeder Becher hat", nach: "der inneren Energie.", richtig: "die Hälfte", falsch: [["das Ganze", "Die Energie verteilt sich auf zwei Becher. Wie viel bleibt für jeden?"], ["das Doppelte", "Beim Umfüllen kommt keine Energie dazu."]] },
  { vor: "Man gießt zwei gleich warme Eimer Wasser zusammen. Die Temperatur ist danach", nach: "wie vorher.", richtig: "gleich", falsch: [["doppelt so hoch", "Wird lauwarmes Wasser heiß, wenn man mehr davon nimmt?"], ["halb so hoch", "Wird Wasser kälter, wenn man gleich warmes dazugießt?"]] },
  { vor: "Man gießt zwei gleich warme, gleich volle Eimer zusammen. Die innere Energie ist danach", nach: "wie in einem Eimer.", richtig: "doppelt so groß", falsch: [["gleich groß", "Die Temperatur bleibt, aber was ist mit der Masse?"], ["halb so groß", "Geht beim Zusammengießen die Hälfte der Energie verloren?"]] },
];

function innereEnergieTemperatur(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const saetze = sample(rng, INNERE_SAETZE, 3);
    return {
      intro: [],
      steps: saetze.map((z) => schritt("Ergänze den Satz.", [{ t: "text", parts: [`${z.vor} `, selectGap(rng, z.richtig, z.falsch.map(([t, g]) => WG(t, g))), z.nach === "." ? "." : ` ${z.nach}`] }],
        "Was ist in beiden Fällen gleich, was ist verschieden: Masse oder Temperatur?", `${z.vor} ${z.richtig}${z.nach === "." ? "." : ` ${z.nach}`}`)),
      context: `innere-temperatur 1 ${saetze.map((z) => z.vor.slice(0, 40)).join("|")}`,
    };
  }
  return fragen(INNERE_TEMP[level], rng, 2);
}

/** innere-energie-teilchen (Katalog 1.5): Stufe 1 Teilchenbewegung bei hoher und niedriger Temperatur, Stufe 2 Erwärmen und Verformen als
 *  Energieübertragung deuten (Joule-Versuch), Stufe 3 Erhöhung der inneren Energie durch Arbeit und durch Wärme unterscheiden */
const INNERE_TEILCHEN: Record<2 | 3, Frage[]> = {
  2: [
    { frage: "Im Joule-Versuch treibt ein sinkendes Gewicht ein Rührwerk im Wasser an. Das Wasser wird wärmer. Was zeigt das?", richtig: "Arbeit erhöht die innere Energie.", falsch: [WG("Nur Wärme erhöht die innere Energie.", "Im Versuch gibt es keine Heizung. Was treibt das Rührwerk an?"), WG("Das Wasser wird durch die Luft erwärmt.", "Die Luft ist nicht wärmer als das Wasser. Was treibt das Rührwerk an?")], hint: "Woher kommt die Energie, die das Wasser erwärmt?", erklaerung: "Die Höhenenergie des Gewichts wird über das Rührwerk als Arbeit übertragen und erhöht die innere Energie des Wassers." },
    { frage: "Ein Stück Draht wird schnell hin und her gebogen und wird warm. Was ist geschehen?", richtig: "Arbeit hat die innere Energie erhöht.", falsch: [WG("Wärme ist aus der Luft eingeströmt.", "Die Luft ist kühler als der Draht. Woher kommt die Energie?"), WG("Der Draht hat Kälte abgegeben.", "Kälte ist keine Größe, die abgegeben wird. Was hast du mit dem Draht getan?")], hint: "Was hast du mit dem Draht getan?", erklaerung: "Beim Biegen wird Arbeit am Draht verrichtet. Die innere Energie steigt, der Draht wird warm." },
    { frage: "Eine Fahrradpumpe wird beim Aufpumpen unten warm. Warum?", richtig: "Arbeit beim Zusammendrücken der Luft.", falsch: [WG("Die Sonne scheint auf die Pumpe.", "Auch im Schatten wird die Pumpe warm. Was tust du beim Pumpen?"), WG("Die Luft wird beim Pumpen weniger.", "Die Luftmenge bleibt beim Zusammendrücken gleich. Was tust du beim Pumpen?")], hint: "Was tust du beim Pumpen mit der Luft?", erklaerung: "Beim Zusammendrücken wird an der Luft Arbeit verrichtet. Ihre innere Energie steigt, Luft und Pumpe werden warm." },
    { frage: "Ein Topf Wasser steht auf der heißen Herdplatte. Wie steigt seine innere Energie?", richtig: "Durch Wärme von der Herdplatte.", falsch: [WG("Durch Arbeit am Wasser.", "Am Wasser wird nichts bewegt oder verformt. Wie wird die Energie übertragen?"), WG("Gar nicht, nur die Temperatur steigt.", "Wenn die Temperatur steigt, steigt auch die innere Energie. Wie wird die Energie übertragen?")], hint: "Wird das Wasser bewegt oder verformt? Oder ist die Herdplatte einfach heißer?", erklaerung: "Die heiße Platte überträgt Energie als Wärme auf das kältere Wasser. Seine innere Energie steigt." },
    { frage: "Ein Hammer schlägt mehrmals auf einen Nagel. Der Nagel wird warm. Was ist geschehen?", richtig: "Die Schläge haben Arbeit verrichtet.", falsch: [WG("Der Hammer war vorher heiß.", "Auch ein kalter Hammer erwärmt den Nagel. Was hat er getan?"), WG("Der Nagel hat Energie abgegeben.", "Der Nagel wird wärmer. Hat er Energie abgegeben oder aufgenommen?")], hint: "Was hat der Hammer mit dem Nagel getan?", erklaerung: "Durch die Schläge wird Arbeit am Nagel verrichtet. Seine innere Energie steigt." },
    { frage: "Kaltes Wasser wird in einen warmen Raum gestellt und erwärmt sich. Wie wird die Energie übertragen?", richtig: "Als Wärme aus der wärmeren Luft.", falsch: [WG("Als Arbeit der Luft am Wasser.", "Die Luft bewegt oder verformt das Wasser nicht. Wie wird die Energie übertragen?"), WG("Das Wasser erzeugt die Energie selbst.", "Energie entsteht nicht aus dem Nichts. Woher kommt sie?")], hint: "Welcher Körper ist wärmer, das Wasser oder die Luft?", erklaerung: "Die wärmere Luft überträgt Energie als Wärme auf das kältere Wasser." },
    { frage: "Was zeigt der Joule-Versuch über Arbeit und innere Energie?", richtig: "Arbeit kann die innere Energie erhöhen.", falsch: [WG("Arbeit kühlt Körper immer etwas ab.", "Im Versuch wird das Wasser wärmer. Was zeigt das?"), WG("Nur eine Flamme kann Wasser erwärmen.", "Im Versuch gibt es keine Flamme, trotzdem wird das Wasser wärmer. Was zeigt das?")], hint: "Im Versuch gibt es keine Flamme. Wodurch wird das Wasser trotzdem wärmer?", erklaerung: "Der Joule-Versuch zeigt: Auch mechanische Arbeit kann die innere Energie eines Körpers erhöhen." },
    { frage: "Zwei Hände werden kräftig aneinander gerieben. Woher kommt die Energie, die sie wärmt?", richtig: "Aus der Arbeit beim Reiben.", falsch: [WG("Aus der Luft zwischen den Händen.", "Die Luft ist kühler als die Hände. Was tust du beim Reiben?"), WG("Aus der Temperatur der Haut vorher.", "Die Hände werden wärmer als vorher. Was tust du beim Reiben?")], hint: "Was tust du beim Reiben mit den Händen?", erklaerung: "Beim Reiben wird Arbeit verrichtet. Die innere Energie der Hände steigt, sie werden warm." },
  ],
  3: [
    { frage: "Zwei gleiche Wassermengen werden um 5 K wärmer: eine durch Rühren, eine auf der Herdplatte. Was gilt?", richtig: "Beide gewinnen gleich viel innere Energie.", falsch: [WG("Das gerührte Wasser gewinnt mehr.", "Beide sind gleich viel wärmer geworden. Hängt die innere Energie davon ab, wie sie zugeführt wurde?"), WG("Das gerührte Wasser gewinnt gar nichts.", "Es ist wärmer geworden. Hat sich dann seine innere Energie geändert?")], hint: "Hängt die innere Energie davon ab, auf welchem Weg die Energie hineinkam?", erklaerung: "Gleiche Masse, gleiche Erwärmung: gleiche Zunahme der inneren Energie, egal ob durch Arbeit oder durch Wärme." },
    { frage: "Welcher Vorgang erhöht die innere Energie durch Arbeit?", richtig: "Ein Draht wird schnell gebogen.", falsch: [WG("Ein Topf steht auf der Herdplatte.", "Die Platte ist heißer als der Topf. Ist das Arbeit oder Wärme?"), WG("Eine Tasse steht in der Sonne.", "Die Sonne strahlt Energie zur Tasse. Wird dabei etwas bewegt oder verformt?")], hint: "Arbeit heißt: etwas wird bewegt, verformt oder gerieben.", erklaerung: "Beim Biegen wird der Draht verformt: Die innere Energie steigt durch Arbeit." },
    { frage: "Welcher Vorgang erhöht die innere Energie durch Wärme?", richtig: "Eine kalte Hand an einer warmen Tasse.", falsch: [WG("Hände werden aneinander gerieben.", "Beim Reiben wird Arbeit verrichtet. Wo fließt Energie wegen eines Temperaturunterschieds?"), WG("Eine Luftpumpe wird kräftig bedient.", "Beim Pumpen wird die Luft zusammengedrückt. Ist das Arbeit oder Wärme?")], hint: "Wärme fließt wegen eines Temperaturunterschieds vom Warmen zum Kalten.", erklaerung: "Die warme Tasse überträgt Energie als Wärme auf die kältere Hand." },
    { frage: "Woran erkennt man, ob die innere Energie durch Wärme erhöht wurde?", richtig: "Es gab einen Temperaturunterschied.", falsch: [WG("Der Körper ist danach viel heißer.", "Auch durch Arbeit wird ein Körper heißer. Woran erkennt man Wärme?"), WG("Der Körper wurde dabei verformt.", "Verformen ist Arbeit. Woran erkennt man Wärme?")], hint: "Wodurch unterscheidet sich Wärme von Arbeit?", erklaerung: "Wärme ist Energieübertragung wegen eines Temperaturunterschieds, ohne dass etwas bewegt oder verformt wird." },
    { frage: "Ein Bohrer wird beim Bohren in Holz heiß. Was ist der Grund?", richtig: "Arbeit durch Reibung im Holz.", falsch: [WG("Wärme aus dem Holz.", "Das Holz war vorher nicht heißer als der Bohrer. Was geschieht beim Bohren?"), WG("Der Strom erhitzt den Bohrer direkt.", "Der Motor dreht den Bohrer, er heizt ihn nicht. Was geschieht an der Spitze?")], hint: "Was geschieht an der Spitze des Bohrers im Holz?", erklaerung: "Die Reibung zwischen Bohrer und Holz verrichtet Arbeit. Die innere Energie des Bohrers steigt." },
    { frage: "Kann man einem Körper ansehen, ob seine innere Energie durch Arbeit oder durch Wärme gestiegen ist?", richtig: "Nein, nur am Vorgang erkennbar.", falsch: [WG("Ja, durch Arbeit wird er heißer.", "Gleiche Energiezufuhr, gleiche Erwärmung. Ist der Weg danach noch erkennbar?"), WG("Ja, durch Wärme leuchtet er.", "Ein erwärmter Körper leuchtet nicht automatisch. Ist der Weg danach noch erkennbar?")], hint: "Gleiche Energiezufuhr: Ist der Körper danach anders, je nachdem, wie sie kam?", erklaerung: "Die innere Energie ist danach dieselbe. Arbeit und Wärme unterscheiden sich nur im Vorgang der Übertragung." },
    { frage: "Ein Fahrradreifen wird bei schneller Fahrt warm. Wie wird seine innere Energie erhöht?", richtig: "Durch Arbeit beim Walken und Reiben.", falsch: [WG("Durch Wärme von der kalten Straße.", "Die Straße ist kühler als der Reifen. Wie kann dann Wärme zum Reifen fließen?"), WG("Durch Wärme vom Fahrtwind.", "Der Fahrtwind ist kühl. Wie kann er den Reifen erwärmen?")], hint: "Was geschieht mit dem Reifen, während er rollt?", erklaerung: "Der Reifen wird beim Rollen ständig verformt und reibt auf der Straße. Diese Arbeit erhöht seine innere Energie." },
    { frage: "Eine Suppe wird in der Mikrowelle warm. Durch welche Übertragung steigt ihre innere Energie?", richtig: "Durch Strahlung, nicht durch Arbeit.", falsch: [WG("Durch Arbeit eines Rührwerks im Teller.", "In der Mikrowelle rührt nichts. Wie gelangt die Energie in die Suppe?"), WG("Durch Wärme vom kalten Teller darunter.", "Der Teller ist nicht heißer als die Suppe. Wie gelangt die Energie in die Suppe?")], hint: "In der Mikrowelle rührt nichts, und der Teller ist nicht heißer. Wie gelangt die Energie in die Suppe?", erklaerung: "Die Mikrowelle überträgt Energie durch Strahlung. Es wird keine Arbeit an der Suppe verrichtet." },
  ],
};

/** Stufe 1: Teilchenbewegung als Lückensätze */
const TEILCHEN_SAETZE: { vor: string; nach: string; richtig: string; falsch: [string, string][] }[] = [
  { vor: "Wird ein Metallstück erwärmt, bewegen sich seine Teilchen", nach: ".", richtig: "heftiger", falsch: [["schwächer", "Beim Erwärmen wird Energie zugeführt. Was folgt für die Bewegung?"], ["gleich stark wie vorher", "Die Temperatur steigt. Woran erkennt man das bei den Teilchen?"]] },
  { vor: "Kühlt Wasser ab, bewegen sich seine Teilchen", nach: ".", richtig: "langsamer", falsch: [["schneller", "Beim Abkühlen gibt das Wasser Energie ab. Was folgt daraus?"], ["gar nicht mehr", "Auch kaltes Wasser ist flüssig. Stehen seine Teilchen dann still?"]] },
  { vor: "Beim Erwärmen bleibt die Größe der einzelnen Teilchen", nach: ".", richtig: "gleich", falsch: [["nicht gleich, sie wächst", "Ein Stoff dehnt sich aus. Liegt das an größeren Teilchen oder an größeren Abständen?"], ["nicht gleich, sie schrumpft", "Teilchen ändern sich beim Erwärmen nicht selbst. Was ändert sich?"]] },
  { vor: "Die Temperatur zeigt an, wie", nach: "sich die Teilchen bewegen.", richtig: "heftig", falsch: [["lange", "Die Teilchen bewegen sich immer. Was ändert sich mit der Temperatur?"], ["gleichmäßig", "Es geht nicht um die Ordnung. Was ändert sich mit der Temperatur?"]] },
  { vor: "Zur inneren Energie gehören die Bewegung der Teilchen und ihre", nach: ".", richtig: "Anziehung untereinander", falsch: [["eigene Temperatur", "Temperatur beschreibt viele Teilchen zusammen. Was wirkt zwischen den Teilchen?"], ["Ausdehnung beim Erwärmen", "Die Teilchen selbst werden nicht größer. Was wirkt zwischen ihnen?"]] },
  { vor: "Erwärmt man eine Metallstange, wird der Abstand zwischen den Teilchen", nach: ".", richtig: "etwas größer", falsch: [["etwas kleiner", "Die Stange wird dabei länger. Was folgt für die Abstände?"], ["nicht verändert, nur die Teilchen wachsen", "Die Stange wird länger. Wachsen dafür die Teilchen, oder bewegen sie sich heftiger?"]] },
  { vor: "In heißem Wasser verteilt sich Tinte schneller, weil die Teilchen sich dort", nach: "bewegen.", richtig: "heftiger", falsch: [["langsamer", "Die Tinte verteilt sich schneller. Passt langsamere Bewegung dazu?"], ["gleich schnell wie in kaltem", "Die Tinte verteilt sich schneller. Passt eine gleich schnelle Bewegung dazu?"]] },
  { vor: "Bei gleicher Temperatur haben doppelt so viele Teilchen", nach: "innere Energie.", richtig: "mehr", falsch: [["weniger", "Jedes Teilchen bewegt sich. Was folgt bei mehr Teilchen?"], ["gleich viel", "Jedes Teilchen trägt etwas bei. Spielt ihre Zahl keine Rolle?"]] },
  { vor: "Gibt ein Körper Energie ab und wird kälter, so wird seine innere Energie", nach: ".", richtig: "kleiner", falsch: [["größer", "Er gibt etwas ab. Hat er danach mehr oder weniger?"], ["nicht verändert", "Er gibt Energie ab. Kann seine innere Energie dann gleich bleiben?"]] },
  { vor: "Die Teilchen eines Gases bewegen sich", nach: ".", richtig: "durcheinander in alle Richtungen", falsch: [["alle in dieselbe Richtung", "Ein Gas füllt jeden Raum, ohne dass ein Wind weht. Was folgt daraus?"], ["nur, wenn man rührt", "Ein Duft breitet sich auch ohne Rühren aus."]] },
];

function innereEnergieTeilchen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const saetze = sample(rng, TEILCHEN_SAETZE, 3);
    return {
      intro: [],
      steps: saetze.map((z) => schritt("Ergänze den Satz.", [{ t: "text", parts: [`${z.vor} `, selectGap(rng, z.richtig, z.falsch.map(([t, g]) => WG(t, g))), z.nach === "." ? "." : ` ${z.nach}`] }],
        "Denke an die Teilchen: Was tun sie, und was ändert sich beim Erwärmen?", `${z.vor} ${z.richtig}${z.nach === "." ? "." : ` ${z.nach}`}`)),
      context: `innere-teilchen 1 ${saetze.map((z) => z.vor.slice(0, 40)).join("|")}`,
    };
  }
  return fragen(INNERE_TEILCHEN[level], rng, 2);
}

const ARBEIT_WAERME: KorbKarte[] = [
  { text: "Hände werden aneinander gerieben.", korb: 0 }, { text: "Ein Metallstück wird gehämmert.", korb: 0 }, { text: "Ein Draht wird schnell hin und her gebogen.", korb: 0 },
  { text: "Knete wird lange geknetet.", korb: 0 }, { text: "Ein Bohrer bohrt in Holz.", korb: 0 }, { text: "Luft wird in einer Pumpe zusammengedrückt.", korb: 0 },
  { text: "Eine heiße Herdplatte erwärmt einen Topf.", korb: 1 }, { text: "Ein Heizkörper erwärmt die Raumluft.", korb: 1 }, { text: "Die Sonne erwärmt eine Steinmauer.", korb: 1 },
  { text: "Heißer Tee erwärmt die Tasse.", korb: 1 }, { text: "Eine Wärmflasche wärmt die Füße.", korb: 1 }, { text: "Ein Lagerfeuer wärmt die Hände.", korb: 1 },
];

/** arbeit-oder-waerme (Katalog 1.5): Stufe 1 zuordnen, Stufe 2 Abläufe mit zwei Übertragungen ergänzen, Stufe 3 Alltagssprache fachsprachlich korrigieren */
const A = "Arbeit", W = "Wärme";
const ARBEIT_KETTE: { text: string; folge: [string, string] }[] = [
  { text: "Ein Bohrer bohrt in Holz. Danach kühlt er an der Luft ab.", folge: [A, W] },
  { text: "Ein Fahrrad bremst. Danach kühlt die Bremsscheibe im Fahrtwind ab.", folge: [A, W] },
  { text: "Ein Hammer schlägt auf einen Nagel. Der warme Nagel erwärmt das Holz.", folge: [A, W] },
  { text: "Eine Säge wird durch einen Ast gezogen. Danach wärmt das Sägeblatt deinen Finger.", folge: [A, W] },
  { text: "Eine Kerze erhitzt die Luft unter einem Papierrad. Die aufsteigende Luft dreht das Rad.", folge: [W, A] },
  { text: "Eine Flamme erhitzt Wasser in einem Kessel. Der Dampf schiebt einen Kolben.", folge: [W, A] },
  { text: "Eine heiße Herdplatte erhitzt einen Topf mit Deckel. Der Dampf hebt den Deckel an.", folge: [W, A] },
  { text: "Warmes Wasser erwärmt eine Flasche mit Luft. Die Luft drückt einen Korken hinaus.", folge: [W, A] },
  { text: "Eine Herdplatte erhitzt eine Pfanne. Die Pfanne brät ein Ei.", folge: [W, W] },
  { text: "Heißes Wasser erwärmt einen Heizkörper. Der Heizkörper erwärmt die Luft.", folge: [W, W] },
  { text: "Heißer Tee erwärmt eine Tasse. Die Tasse wärmt deine Hände.", folge: [W, W] },
  { text: "Ein Kind tritt in die Pedale. Die Kette dreht das Hinterrad.", folge: [A, A] },
  { text: "Der Wind dreht ein Windrad. Das Windrad zieht einen Eimer hoch.", folge: [A, A] },
  { text: "Eine Hand dreht eine Kurbel. Die Kurbel hebt ein Gewicht.", folge: [A, A] },
];
const ARBEIT_SPRACHE: Frage[] = [
  { frage: "Jemand sagt: „Der Ofen speichert Wärme.“ Wie heißt es fachsprachlich richtig?", richtig: "Der Ofen speichert innere Energie.", falsch: [WG("Der Ofen speichert Temperatur.", "Temperatur wird nicht gespeichert. Was steckt im heißen Ofen?"), WG("Der Ofen speichert Kälte.", "Kälte ist keine Größe der Physik. Was steckt im heißen Ofen?")], hint: "Wärme ist eine Übertragung. Was steckt im Ofen selbst?", erklaerung: "Wärme ist die übertragene Energie. Gespeichert ist innere Energie." },
  { frage: "Jemand sagt: „Beim Hämmern entsteht Wärme im Nagel.“ Was ist fachsprachlich richtig?", richtig: "Arbeit erhöht die innere Energie.", falsch: [WG("Im Nagel wird Kälte vernichtet.", "Kälte ist keine Größe der Physik. Was tut der Hammer am Nagel?"), WG("Der Nagel nimmt Temperatur auf.", "Temperatur nimmt man nicht auf. Was tut der Hammer am Nagel?")], hint: "Was tut der Hammer, und was ändert sich im Nagel?", erklaerung: "Der Hammer verrichtet Arbeit am Nagel. Dadurch steigt seine innere Energie und seine Temperatur." },
  { frage: "Jemand sagt: „Die Sonne schickt Wärme zur Erde.“ Wie kann man das fachsprachlich sagen?", richtig: "Die Sonne überträgt Energie durch Strahlung.", falsch: [WG("Die Sonne schickt Temperatur zur Erde.", "Temperatur wird nicht übertragen. Was erreicht die Erde?"), WG("Die Sonne verrichtet Arbeit an der Erde.", "Die Sonne bewegt oder verformt die Erde dabei nicht. Wie gelangt die Energie zur Erde?")], hint: "Wie gelangt Energie durch den leeren Weltraum zur Erde?", erklaerung: "Die Sonne überträgt Energie durch Strahlung. Auf der Erde erhöht sie die innere Energie von Boden, Wasser und Luft." },
  { frage: "Jemand sagt: „Die Thermoskanne hält die Wärme im Kakao.“ Was meint man physikalisch?", richtig: "Sie verringert die Energieabgabe.", falsch: [WG("Sie heizt den Kakao nach.", "Eine Thermoskanne hat keine Energiequelle. Was bewirkt sie?"), WG("Sie hält die Kälte draußen gefangen.", "Kälte ist keine Größe der Physik. In welche Richtung würde Energie fließen?")], hint: "Hat die Kanne eine eigene Energiequelle?", erklaerung: "Die Kanne ist gut gedämmt: Der Kakao überträgt nur wenig Energie als Wärme nach außen." },
  { frage: "Jemand sagt: „Die Bremse hat beim Bremsen viel Wärme bekommen.“ Was ist fachsprachlich richtig?", richtig: "Arbeit hat ihre innere Energie erhöht.", falsch: [WG("Wärme ist aus der Straße eingeströmt.", "Die Straße ist nicht heißer als die Bremse. Was geschieht beim Bremsen?"), WG("Die Bremse hat Temperatur aufgenommen.", "Temperatur nimmt man nicht auf. Was geschieht beim Bremsen?")], hint: "Was geschieht beim Bremsen zwischen Belag und Scheibe?", erklaerung: "Beim Bremsen wird Arbeit durch Reibung verrichtet. Dadurch steigt die innere Energie der Bremse." },
  { frage: "Jemand sagt: „Beim Reiben der Hände wird Wärme erzeugt.“ Was beschreibt den Vorgang genauer?", richtig: "Arbeit erhöht die innere Energie.", falsch: [WG("Wärme fließt aus der Luft hinein.", "Die Luft ist kühler als die Hände. Was tust du beim Reiben?"), WG("Energie entsteht aus dem Nichts.", "Energie entsteht nicht aus dem Nichts. Was tust du beim Reiben?")], hint: "Was tust du beim Reiben mit den Händen?", erklaerung: "Beim Reiben wird Arbeit verrichtet. Sie erhöht die innere Energie der Hände." },
  { frage: "Jemand sagt: „Der Wollpullover wärmt mich.“ Was geschieht physikalisch?", richtig: "Er verringert deine Energieabgabe.", falsch: [WG("Er erzeugt Wärme und gibt sie dir.", "Ein Pullover im Schrank wird nicht warm. Woher kommt die Energie in deinem Körper?"), WG("Er leitet die Kälte von dir weg.", "Kälte ist keine Größe der Physik. In welche Richtung fließt Energie bei dir im Winter?")], hint: "Hat der Pullover eine eigene Energiequelle?", erklaerung: "Dein Körper überträgt Energie als Wärme an die kühlere Luft. Der Pullover verringert diese Abgabe." },
  { frage: "Jemand sagt: „Der Kühlschrank erzeugt Kälte.“ Was geschieht physikalisch?", richtig: "Er transportiert Energie nach außen.", falsch: [WG("Er erzeugt Kälte aus Strom.", "Kälte ist keine Größe der Physik. Wohin bringt der Kühlschrank die Energie aus seinem Inneren?"), WG("Er vernichtet die innere Energie.", "Energie wird nicht vernichtet. Wohin bringt der Kühlschrank sie?")], hint: "Wohin geht die Energie aus dem Inneren des Kühlschranks? Fühl mal hinten am Gerät.", erklaerung: "Der Kühlschrank transportiert Energie aus dem Innenraum nach außen. Deshalb ist er hinten warm." },
];

function arbeitOderWaerme(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Arbeit", "Wärme"], ARBEIT_WAERME, 6);
    return {
      intro: [{ t: "text", parts: ["Energie kann durch Arbeit oder durch Wärme übertragen werden."] }],
      steps: [schritt("Ordne jeden Vorgang zu.", [k], "Wird etwas bewegt, gerieben oder verformt? Oder fließt Energie wegen eines Temperaturunterschieds?", "Arbeit: Reiben, Hämmern, Biegen, Kneten, Bohren, Zusammendrücken. Wärme: Energie fließt vom wärmeren zum kälteren Körper.")],
      context: `arbeit-waerme 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const zwei = sample(rng, ARBEIT_KETTE, 2);
    const feld = (art: string) => selectGap(rng, art, [WG(art === A ? W : A, art === A ? "Fließt hier Energie nur wegen eines Temperaturunterschieds, oder wird etwas bewegt, gerieben oder verformt?" : "Wird hier etwas bewegt, gerieben oder verformt, oder ist nur ein Körper heißer als der andere?")]);
    return {
      intro: [],
      steps: zwei.map((z) => schritt("Welche Übertragung kommt zuerst, welche danach?", [{ t: "text", parts: [z.text] }, { t: "text", parts: ["Zuerst: ", feld(z.folge[0]), ", danach: ", feld(z.folge[1])] }],
        "Prüfe jeden Satz einzeln: Wird etwas bewegt, gerieben oder verformt? Oder ist ein Körper heißer als der andere?", `Zuerst ${z.folge[0]}, danach ${z.folge[1]}.`)),
      context: `arbeit-waerme 2 ${zwei.map((z) => z.text.slice(0, 30)).join("|")}`,
    };
  }
  return fragen(ARBEIT_SPRACHE, rng, 2);
}

// ---------------------------------------------------------------------------
// 1.6 Spezifische Wärmekapazität

const STOFFE = [
  { name: "Wasser", c: 4190 },
  { name: "Eis", c: 2100 },
  { name: "Aluminium", c: 900 },
  { name: "Kupfer", c: 390 },
  { name: "Eisen", c: 460 },
  { name: "Glas", c: 670 },
  { name: "Beton", c: 880 },
];

/** spezifische Wärmekapazität mit Einheit als Bruch */
const C_EINHEIT = "\\mathsf{\\frac{J}{kg \\cdot K}}";
const cText = (c: number) => `$${zahl(c, 4)}\\,${C_EINHEIT}$`;
const stoffC = (name: string) => STOFFE.find((x) => x.name === name)!.c;
const cTabelle = (namen: readonly string[]): Content => tabelle(["Stoff", `$c$ in $${C_EINHEIT}$`], namen.map((n) => [[n], [zahl(stoffC(n), 4)]]), true);

/** falsche Formeln zu E = c · m · ΔT, alle nach E aufgelöst, jede mit ihrem Denkfehler als Frage */
const CMDT_FALSCH = () => [
  vertauscht("E = c \\cdot m / ΔT", "Bei dir wird die nötige Energie kleiner, wenn die Erwärmung größer wird. Kann das sein?"),
  vertauscht("E = c \\cdot ΔT / m", "Bei dir braucht mehr Masse weniger Energie. Kann das sein?"),
];

/** Stufe 2: Gegenstände mit Masse in Gramm, c aus der Tabelle */
const ERWAERM_DINGE = [
  { ding: "Der Boden eines Topfes aus Aluminium", stoff: "Aluminium", g: [250, 300, 400, 500] },
  { ding: "Eine Pfanne aus Eisen", stoff: "Eisen", g: [800, 1200, 1500] },
  { ding: "Ein Rohr aus Kupfer", stoff: "Kupfer", g: [300, 450, 600] },
  { ding: "Eine Schale aus Glas", stoff: "Glas", g: [350, 600, 750] },
  { ding: "Eine Gehwegplatte aus Beton", stoff: "Beton", g: [2500, 4000, 5000] },
  { ding: "Eine Portion Wasser für Tee", stoff: "Wasser", g: [200, 250, 750] },
];

/** Stufe 3: Heizen im Haushalt mit großen Wassermengen */
const HEIZ_SZENEN = [
  { text: "Für ein Bad werden 150 kg Wasser erwärmt", m: 150, dT: [20, 25, 30] },
  { text: "Ein Warmwasserspeicher erwärmt 80 kg Wasser", m: 80, dT: [35, 40, 45, 50] },
  { text: "Für eine Dusche werden 60 kg Wasser erwärmt", m: 60, dT: [25, 28, 30] },
  { text: "Ein Planschbecken mit 300 kg Wasser wird geheizt", m: 300, dT: [8, 10, 12, 15] },
  { text: "Eine Waschmaschine erwärmt 15 kg Wasser", m: 15, dT: [25, 45, 60] },
  { text: "Eine Spülmaschine erwärmt 12 kg Wasser", m: 12, dT: [35, 40, 45, 50] },
  { text: "Ein Whirlpool mit 900 kg Wasser wird aufgeheizt", m: 900, dT: [10, 12, 15, 18] },
  { text: "Für den Abwasch werden 20 kg Wasser erwärmt", m: 20, dT: [30, 35, 40] },
  { text: "Ein Boiler in der Küche erwärmt 30 kg Wasser", m: 30, dT: [40, 45, 50, 55] },
  { text: "Ein Aquarium mit 200 kg Wasser wird nach dem Füllen geheizt", m: 200, dT: [6, 8, 10] },
  { text: "Ein Gartenpool mit 2000 kg Wasser wird geheizt", m: 2000, dT: [4, 5, 6, 8] },
  { text: "Ein Kinderbad braucht 40 kg erwärmtes Wasser", m: 40, dT: [22, 25, 28] },
];

function waermekapazitaetBerechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
    const dT = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50, 60]);
    return rechne({
      kontext: `waermekapazitaet 1 ${m} ${dT}`,
      aufgabe: `${zahl(m)} kg Wasser (${cText(4190)}) sollen um ${zahl(dT)} K wärmer werden. Wie viel Energie ist nötig?`,
      gegeben: [G("c", "spezifische Wärmekapazität", 4190, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K")],
      gesucht: ["E", "Energie", "J"],
      formel: F9("E = c \\cdot m \\cdot ΔT", "c*m*ΔT", ["E", "c", "m", "ΔT"], CMDT_FALSCH(), undefined, "Die Energie ist proportional zur Masse und zur Temperaturänderung."),
      antwort: "Die Energie beträgt {wert}.",
      antwortsatz: false,
      zusammen: false,
    }, level, rng);
  }
  if (level === 2) {
    const s = pick(rng, ERWAERM_DINGE), g = pick(rng, s.g), dT = pick(rng, [15, 20, 25, 30, 40, 50, 60]);
    const c = stoffC(s.stoff), kg = g / 1000, E = Number((c * kg * dT).toPrecision(3));
    return {
      intro: [{ t: "text", parts: [`${s.ding} (${zahl(g, 4)} g) soll um ${zahl(dT)} K wärmer werden. Wie viel Energie ist nötig?`] }, cTabelle(["Wasser", "Aluminium", "Beton", "Glas", "Eisen", "Kupfer"])],
      steps: [
        schritt("Welche spezifische Wärmekapazität brauchst du? Lies sie ab.", [zahlFeld(c, "J/(kg·K)", { label: "$c =$" })], "Aus welchem Stoff besteht der Gegenstand?", `Für ${s.stoff} gilt ${cText(c)}.`),
        schritt("Rechne die Masse in Kilogramm um.", [zahlFeld(kg, "kg", { label: "$m =$" })], "1 kg sind 1000 g.", `$m = ${zahl(kg)}\\,\\mathsf{kg}$`),
        schritt("Berechne die Energie.", [zahlFeld(E, "J", { label: "$E =$", relTolerance: 0.02 })], "Die Energie wächst mit dem Stoffwert, der Masse und der Erwärmung.", `$E = c \\cdot m \\cdot \\Delta T = ${zahl(E)}\\,\\mathsf{J}$`),
      ],
      context: `waermekapazitaet 2 ${s.stoff} ${g} ${dT}`,
    };
  }
  const s = pick(rng, HEIZ_SZENEN), dT = pick(rng, s.dT);
  const E = Number((4190 * s.m * dT).toPrecision(3));
  const kWh = Number((E / 3.6e6).toPrecision(3));
  const kosten = Math.round(kWh * 30) / 100;
  return {
    intro: [{ t: "text", parts: [`${s.text}, und zwar um ${zahl(dT)} K. Für Wasser gilt ${cText(4190)}, eine kWh kostet 0,30 €.`] }],
    steps: [
      schritt("Wie viel Energie ist dafür nötig?", [zahlFeld(E, "J", { label: "$E =$", relTolerance: 0.02 })], "Stoffwert, Masse und Erwärmung stehen im Text.", `$E = c \\cdot m \\cdot \\Delta T = ${zahl(E)}\\,\\mathsf{J}$`),
      schritt("Rechne die Energie in Kilowattstunden um.", [zahlFeld(kWh, "kWh", { label: "$E =$", relTolerance: 0.02 })], "1 kWh sind 3 600 000 J.", `$E = ${zahl(kWh)}\\,\\mathsf{kWh}$`),
      schritt("Wie viel kostet das? Runde auf ganze Cent.", [{ t: "text", parts: ["Kosten: ", zahlGap(kosten, { unit: "€", decimal: true, tolerance: 0.015 })] }], "Jede Kilowattstunde kostet 30 Cent.", `Die Kosten betragen ${kosten.toFixed(2).replace(".", ",")} €.`),
    ],
    context: `waermekapazitaet 3 ${s.m} ${dT}`,
  };
}

/** Stufe 3 von „umstellen“: Metallproben mit deutlich verschiedenem c */
const METALLE = [
  { name: "Aluminium", c: 900 }, { name: "Eisen", c: 460 }, { name: "Kupfer", c: 390 }, { name: "Zinn", c: 230 }, { name: "Blei", c: 130 },
];

const KOERPER: Record<string, (m: string) => string> = {
  Wasser: (m) => `Eine Wassermenge von ${m} kg`,
  Aluminium: (m) => `Ein Aluminiumblock (${m} kg)`,
  Kupfer: (m) => `Ein Kupferblock (${m} kg)`,
  Eisen: (m) => `Ein Eisenblock (${m} kg)`,
  Glas: (m) => `Eine Glasplatte (${m} kg)`,
  Beton: (m) => `Eine Betonplatte (${m} kg)`,
};
const KOERPER_OHNE_MASSE: Record<string, string> = { Wasser: "Eine Wassermenge", Aluminium: "Ein Aluminiumblock", Kupfer: "Ein Kupferblock", Eisen: "Ein Eisenblock", Glas: "Eine Glasplatte", Beton: "Eine Betonplatte" };

function waermekapazitaetUmstellen(level: Level, rng: Rng): Gen {
  const stoffe = STOFFE.filter((x) => x.name !== "Eis");
  const formel = (umgestellt: string) => F9("E = c \\cdot m \\cdot ΔT", "c*m*ΔT", ["E", "c", "m", "ΔT"], CMDT_FALSCH(), umgestellt, "Wie hängt die nötige Energie von Masse, Stoff und Temperaturänderung ab?");
  const s = pick(rng, level === 3 ? STOFFE : stoffe);
  const m = pick(rng, [1, 2, 3, 5]);
  const dT = pick(rng, [10, 20, 25, 30, 40]);
  const E = s.c * m * dT;
  const energie = zg(E, "J", undefined, 6);
  if (level === 1) {
    return rechne({
      kontext: `waermekapazitaet um 1 ${s.name} ${m} ${dT}`,
      aufgabe: `${KOERPER[s.name]!(zahl(m))} nimmt die Energie ${energie} auf (${cText(s.c)}). Um wie viel Kelvin steigt die Temperatur?`,
      gegeben: [G("E", "Energie", E, "J"), G("c", "spezifische Wärmekapazität", s.c, "J/(kg*K)"), G("m", "Masse", m, "kg")],
      gesucht: ["ΔT", "Temperaturänderung", "K"],
      formel: formel("E/(c*m)"),
      antwort: "Die Temperaturänderung beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    if (rng() < 0.5) {
      return rechne({
        kontext: `waermekapazitaet um 2 m ${s.name} ${m} ${dT}`,
        aufgabe: `${KOERPER_OHNE_MASSE[s.name]} nimmt die Energie ${energie} auf (${cText(s.c)}). Die Temperatur steigt um ${zahl(dT)} K. Wie groß ist die Masse?`,
        gegeben: [G("E", "Energie", E, "J"), G("c", "spezifische Wärmekapazität", s.c, "J/(kg*K)"), G("ΔT", "Temperaturänderung", dT, "K")],
        gesucht: ["m", "Masse", "kg"],
        formel: formel("E/(c*ΔT)"),
        antwort: "Die Masse beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    return rechne({
      kontext: `waermekapazitaet um 2 c ${s.name} ${m} ${dT}`,
      aufgabe: `Ein Körper (${zahl(m)} kg) nimmt die Energie ${energie} auf und wird um ${zahl(dT)} K wärmer. Wie groß ist seine spezifische Wärmekapazität?`,
      gegeben: [G("E", "Energie", E, "J"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K")],
      gesucht: ["c", "spezifische Wärmekapazität", "J/(kg*K)"],
      formel: formel("E/(m*ΔT)"),
      antwort: "Die spezifische Wärmekapazität beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const x = pick(rng, METALLE);
  const Ex = x.c * m * dT;
  return {
    intro: [{ t: "text", parts: [`Eine Metallprobe (${zahl(m)} kg) nimmt die Energie ${zg(Ex, "J", undefined, 6)} auf und wird um ${zahl(dT)} K wärmer. Aus welchem Metall ist sie?`] },
      tabelle(["Metall", `$c$ in $${C_EINHEIT}$`], METALLE.map((y) => [[y.name], [zahl(y.c)]]), true)],
    steps: [
      schritt("Berechne die spezifische Wärmekapazität der Probe.", [zahlFeld(x.c, "J/(kg·K)", { label: "$c =$", relTolerance: 0.02 })], "c sagt, wie viel Energie 1 kg für 1 K braucht.", `$c = \\frac{E}{m \\cdot \\Delta T}$, also ${cText(x.c)}.`),
      schritt("Welches Metall ist es?", [wahl(rng, x.name, sample(rng, METALLE.filter((y) => y.name !== x.name), 3).map((y) => WG(y.name, `Lies in der Tabelle den Wert für ${y.name} ab. Passt er zu deinem c?`)))], "Vergleiche deinen Wert mit der Tabelle.", `Die Probe ist aus ${x.name}.`),
    ],
    context: `waermekapazitaet um 3 ${x.name} ${m} ${dT}`,
  };
}

/** waermekapazitaet-diagramm (Katalog 1.6): Stufe 1 ΔE bei ΔT ablesen, Stufe 2 zwei Stoffe gleicher Masse vergleichen und zuordnen, Stufe 3 c aus der Steigung */
const schoenerSchritt = (roh: number) => [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => s >= roh) ?? 1000;
const etStep = (ks: readonly number[], xMax: number) => schoenerSchritt((Math.max(...ks) * xMax) / 1000 / 20);
const etDiagramm = (geraden: { k: number; name?: string }[], xMax: number): Content => {
  const yMaxRoh = Math.max(...geraden.map((g) => (g.k * xMax) / 1000));
  const yStep = etStep(geraden.map((g) => g.k), xMax);
  return {
    t: "coord", xMin: 0, xMax, xStep: 5, xLabelEvery: 10, yMin: 0, yMax: yStep * Math.ceil(yMaxRoh / yStep + 0.5), yStep, yLabelEvery: yStep * 4,
    xLabel: "Δ$T$ in K", yLabel: "Δ$E$ in kJ",
    lines: geraden.map((g, i) => ({ points: [[0, 0], [xMax, Number(((g.k * xMax) / 1000).toPrecision(6))]], ...(g.name ? { label: g.name } : {}), ...(i === 1 ? { color: "accent" } : {}) })),
  } as unknown as Content;
};
/** liegt der Wert auf oder dicht an einer Rasterlinie? */
const nahRaster = (wert: number, yStep: number) => Math.abs(wert - Math.round(wert / yStep) * yStep) <= yStep / 4 + 1e-9;
const ET_EINFACH = STOFFE.filter((x) => x.name !== "Eis" && x.name !== "Beton").flatMap((s) => [0.5, 1, 2].flatMap((m) => [20, 30, 40, 50].map((dT) => ({ s, m, dT })))
  .filter(({ m, dT }) => nahRaster((s.c * m * dT) / 1000, etStep([s.c * m], 60))));
/** Ablesetoleranz (kJ): höchstens ein halbes Kästchen und so eng, dass kein anderer Stoff aus der Tabelle näher liegt */
const etToleranz = (stoff: string, m: number, dT: number, yStep: number) => {
  const c = stoffC(stoff);
  const abstand = Math.min(...["Wasser", "Aluminium", "Glas", "Eisen", "Kupfer"].filter((n) => n !== stoff).map((n) => Math.abs(stoffC(n) - c)));
  return Number(Math.min(yStep / 2, (0.4 * abstand * m * dT) / 1000).toPrecision(2));
};
const ET_PAARE = ["Wasser", "Aluminium", "Glas", "Eisen", "Kupfer"].flatMap((a) => ["Wasser", "Aluminium", "Glas", "Eisen", "Kupfer"].flatMap((b) =>
  [0.5, 1, 2].flatMap((m) => [20, 30, 40, 50, 60].map((dT) => ({ a, b, m, dT })))))
  .filter(({ a, b, m, dT }) => {
    const ca = stoffC(a), cb = stoffC(b), yStep = etStep([ca * m, cb * m], 60);
    return Math.max(ca, cb) / Math.min(ca, cb) >= 1.6 && Math.max(ca, cb) / Math.min(ca, cb) <= 11 && (Math.min(ca, cb) * m * dT) / 1000 >= 3 * yStep
      && [a, b].every((n) => etToleranz(n, m, dT, yStep) >= yStep / 4);
  });

/** Messreihe ohne die Fragen nach Zusammenhang und Deutung: eintragen, Gerade, Steigung, c (höchstens 4 Schritte) */
const DEUTUNG = "Was bedeutet die Steigung?";
function messreiheKurz(a: ReturnType<typeof messreihe>): { intro: Content[]; steps: Step[] } {
  const steps = a.steps.flatMap((s) => {
    if (s.instruction === DEUTUNG) return [];
    if (!s.content.some((c) => c.t === "choice")) return [s];
    if (!s.instruction.startsWith("Trage die Messpunkte")) return [];
    return [{ ...s, instruction: s.instruction.replace(" Welcher Zusammenhang passt zu den Messpunkten?", ""), content: s.content.filter((c) => c.t !== "choice"), explanation: s.explanation.slice(0, s.explanation.indexOf(").") + 2) }];
  });
  return { intro: a.intro, steps: JSON.parse(JSON.stringify(steps).replace(/\\\\Delta \\\\Delta /g, "\\\\Delta ").replace(/\\\\Delta \((?=\\\\Delta)/g, "(").replace(/ΔΔ/g, "Δ")) as Step[] };
}
const DEUTUNG_SPEC = { frage: DEUTUNG, richtig: "Energie je Temperaturänderung.", falsch: ["Temperaturänderung je Energie."] };

function waermekapazitaetDiagramm(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const { s, m, dT } = pick(rng, ET_EINFACH);
    const k = s.c * m, yStep = etStep([k], 60);
    const wert = Number(((k * dT) / 1000).toPrecision(3));
    return {
      intro: [{ t: "text", parts: [`${m === 1 ? "1 kg" : `${zahl(m)} kg`} ${s.name} ${m === 1 ? "wird" : "werden"} erwärmt. Das Diagramm zeigt, wie viel Energie für eine bestimmte Erwärmung nötig ist.`] }, etDiagramm([{ k }], 60)],
      steps: [schritt(`Wie viel Energie ist nötig, um den Körper um $${dT}\\,\\mathsf{K}$ zu erwärmen? Lies ab.`, [zahlFeld(wert, "kJ", { label: "$\\Delta E =$", tolerance: yStep / 2, units: ["kJ", "J"], fehler: [{ wert: dT, frage: "Das ist die Erwärmung. Gehe von dort senkrecht zur Geraden und dann waagerecht zur Energieachse.", tag: "Temperatur statt Energie" }] })],
        "Suche die Erwärmung auf der waagerechten Achse, gehe senkrecht zur Geraden und lies die Energie an der senkrechten Achse ab.", `Bei $\\Delta T = ${dT}\\,\\mathsf{K}$ zeigt die Gerade etwa $${zahl(wert)}\\,\\mathsf{kJ}$.`)],
      context: `waermekapazitaet-diagramm 1 ${s.name} ${m} ${dT}`,
    };
  }
  if (level === 2) {
    const { a, b, m, dT } = pick(rng, ET_PAARE);
    const ks = [stoffC(a) * m, stoffC(b) * m], yStep = etStep(ks, 60);
    const werte = ks.map((k) => Number(((k * dT) / 1000).toPrecision(3)));
    const namen = shuffled(rng, ["Wasser", "Aluminium", "Glas", "Eisen", "Kupfer"]);
    const feld = (richtig: string, gerade: string) => selectGap(rng, richtig, namen.filter((n) => n !== richtig).map((n) => WG(n, `Berechne c aus den Werten von Gerade ${gerade} und vergleiche mit der Tabelle.`)));
    return {
      intro: [{ t: "text", parts: [`Zwei Körper aus verschiedenen Stoffen haben je ${zahl(m)} kg und werden erwärmt. Welche Stoffe sind es?`] },
        etDiagramm([{ k: ks[0]!, name: "A" }, { k: ks[1]!, name: "B" }], 60), cTabelle(["Wasser", "Aluminium", "Glas", "Eisen", "Kupfer"])],
      steps: [
        schritt(`Lies ab: Wie viel Energie braucht jeder Körper für $${dT}\\,\\mathsf{K}$ Erwärmung?`, [
          { t: "text", parts: ["Gerade A:"] }, zahlFeld(werte[0]!, "kJ", { label: "$\\Delta E =$", tolerance: etToleranz(a, m, dT, yStep), units: ["kJ", "J"] }),
          { t: "text", parts: ["Gerade B:"] }, zahlFeld(werte[1]!, "kJ", { label: "$\\Delta E =$", tolerance: etToleranz(b, m, dT, yStep), units: ["kJ", "J"] }),
        ], "Gehe bei der Erwärmung senkrecht nach oben bis zu jeder Geraden.", `A: etwa $${zahl(werte[0]!)}\\,\\mathsf{kJ}$, B: etwa $${zahl(werte[1]!)}\\,\\mathsf{kJ}$.`),
        schritt("Aus welchen Stoffen bestehen die Körper?", [{ t: "text", parts: ["Körper A: ", feld(a, "A"), ", Körper B: ", feld(b, "B")] }],
          "Teile jede Energie durch die Masse und durch die Erwärmung. Rechne vorher kJ in J um.", `A ist ${a} (${cText(stoffC(a))}), B ist ${b} (${cText(stoffC(b))}).`),
      ],
      context: `waermekapazitaet-diagramm 2 ${a} ${b} ${m} ${dT}`,
    };
  }
  const s = pick(rng, STOFFE.filter((x) => x.name !== "Eis"));
  const m = pick(rng, [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5]);
  const xs = pick(rng, [[5, 10, 15, 20, 25], [10, 20, 30, 40, 50], [4, 8, 12, 16, 20], [8, 16, 24, 32, 40]]);
  return aufg({
    ...messreiheKurz(messreihe({
      aufgabe: `Ein Körper mit ${zahl(m)} kg wird erwärmt. Die zugeführte Energie wird gegen die Temperaturänderung aufgetragen.`,
      stufe: 3,
      x: { symbol: "ΔT", name: "Temperaturänderung", einheit: "K" },
      y: { symbol: "ΔE", name: "Energie", einheit: "kJ" },
      xs,
      modell: "proportional",
      params: [(s.c * m) / 1000],
      rauschen: 0.01,
      punkteSelbst: 2,
      steigung: { einheit: "kJ/K", symbol: "C" },
      deutung: DEUTUNG_SPEC,
      ergebnis: { symbol: "c", name: "spezifische Wärmekapazität", einheit: "J/(kg*K)", aus: (k) => (k * 1000) / m, formel: "c = C/m" },
    }, rng)),
    context: `waermekapazitaet-diagramm 3 ${s.name} ${m} ${xs[0]}`,
  });
}

/** waermekapazitaet-wasser (Katalog 1.6): Stufe 1 Aussage richtig oder falsch, Stufe 2 Beispiele aus Natur und Technik, Stufe 3 Meeres- und Landklima begründen */
const WASSER_WAERME: Record<1 | 3, Frage[]> = {
  1: [
    { frage: "Stimmt die Aussage? „Wasser braucht viel Energie, um wärmer zu werden.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser braucht wenig Energie.", "Vergleiche c von Wasser ($4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$) mit dem von Metallen. Was folgt daraus?"), WG("Nein, das gilt nur für Eis.", "Vergleiche c von flüssigem Wasser mit dem von Eis. Welcher Wert ist größer?")], hint: "Welche Größe sagt, wie viel Energie 1 kg für 1 K braucht? Wie groß ist sie bei Wasser im Vergleich zu Metallen?", erklaerung: "Wasser hat eine sehr große spezifische Wärmekapazität: Für 1 kg und 1 K braucht man 4190 J." },
    { frage: "Stimmt die Aussage? „1 kg Eisen wird mit derselben Energie stärker erwärmt als 1 kg Wasser.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser wird stärker erwärmt.", "Eisen hat $c = 460\\,\\mathsf{\\frac{J}{kg \\cdot K}}$, Wasser $4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$. Welcher Stoff braucht weniger Energie je Kelvin?"), WG("Nein, beide werden gleich warm.", "Die spezifischen Wärmekapazitäten sind verschieden. Was folgt daraus?")], hint: "Welcher Stoff braucht weniger Energie, um 1 K wärmer zu werden?", erklaerung: "Eisen braucht je Kelvin viel weniger Energie als Wasser. Mit derselben Energie wird es stärker erwärmt." },
    { frage: "Stimmt die Aussage? „Wasser kühlt langsam ab, weil es dabei viel Energie abgibt.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser kühlt besonders schnell ab.", "Für jedes Kelvin Abkühlung muss Wasser viel Energie abgeben. Geht das schnell?"), WG("Nein, beim Abkühlen gibt Wasser keine Energie ab.", "Beim Abkühlen sinkt die innere Energie. Wohin geht sie?")], hint: "Wie viel Energie muss Wasser für jedes Kelvin Abkühlung abgeben?", erklaerung: "Wasser muss für jedes Kelvin Abkühlung viel Energie abgeben. Deshalb kühlt es langsam ab." },
    { frage: "Stimmt die Aussage? „Die spezifische Wärmekapazität gibt an, wie heiß ein Stoff ist.“", richtig: "Nein, das gibt die Temperatur an.", falsch: [WG("Ja, das stimmt.", "Wie heiß etwas ist, sagt die Temperatur. Was sagt die spezifische Wärmekapazität?"), WG("Nein, das gibt die Masse an.", "Die Masse sagt, wie schwer etwas ist. Welche Größe sagt, wie heiß es ist?")], hint: "Was gibt die spezifische Wärmekapazität an, was die Temperatur?", erklaerung: "Die Temperatur sagt, wie heiß ein Körper ist. c sagt, wie viel Energie 1 kg für 1 K Erwärmung braucht." },
    { frage: "Stimmt die Aussage? „Eine Wärmflasche mit Wasser bleibt lange warm, weil Wasser viel Energie speichert.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, Wasser speichert kaum Energie.", "Wasser hat eine sehr große spezifische Wärmekapazität. Was bedeutet das?"), WG("Nein, das liegt nur am Gummi.", "Der Gummi hält nicht lange warm, wenn kein Wasser darin ist. Was macht das Wasser?")], hint: "Was bedeutet eine große spezifische Wärmekapazität fürs Abkühlen?", erklaerung: "Das heiße Wasser hat viel innere Energie und gibt sie langsam ab." },
    { frage: "Stimmt die Aussage? „Sand am Strand wird in der Sonne schneller heiß als das Wasser.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, das Wasser wird schneller heiß.", "Sand hat c ≈ $800\\,\\mathsf{\\frac{J}{kg \\cdot K}}$, Wasser $4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$. Was folgt daraus?"), WG("Nein, beide werden gleich schnell heiß.", "Die spezifischen Wärmekapazitäten sind sehr verschieden. Was folgt daraus?")], hint: "Vergleiche die spezifischen Wärmekapazitäten von Sand und Wasser.", erklaerung: "Sand braucht viel weniger Energie je Kelvin als Wasser. Er wird in der Sonne schneller heiß." },
    { frage: "Stimmt die Aussage? „Die Einheit der spezifischen Wärmekapazität ist °C.“", richtig: "Nein, sie ist $\\mathsf{\\frac{J}{kg \\cdot K}}$.", falsch: [WG("Ja, das stimmt.", "°C ist die Einheit der Temperatur. Wie viel Energie, für welche Masse und welche Erwärmung?"), WG("Nein, sie ist J.", "J ist die Einheit der Energie. Auf welche Masse und welche Erwärmung bezieht sich c?")], hint: "c gibt Energie je Kilogramm und je Kelvin an.", erklaerung: "c gibt an, wie viel Energie 1 kg für 1 K braucht: Einheit $\\mathsf{\\frac{J}{kg \\cdot K}}$." },
    { frage: "Stimmt die Aussage? „Zum Erwärmen von 1 kg Wasser um 1 K braucht man etwa 4,2 kJ.“", richtig: "Ja, das stimmt.", falsch: [WG("Nein, man braucht etwa 4,2 J.", "c von Wasser ist $4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$. Wie viele kJ sind das?"), WG("Nein, man braucht etwa 420 kJ.", "c von Wasser ist $4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$. Wie viele kJ sind das?")], hint: "c von Wasser ist $4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$. Wie viele Kilojoule sind das?", erklaerung: "4190 J sind etwa 4,2 kJ. So viel braucht 1 kg Wasser für 1 K." },
  ],
  3: [
    { frage: "Warum sind Sommer am Meer meist kühler als im Landesinneren?", richtig: "Das Meer erwärmt sich langsam.", falsch: [WG("Am Meer scheint die Sonne weniger.", "Die Sonne scheint am Meer genauso. Woran liegt der Unterschied?"), WG("Das Meer gibt Kälte ab.", "Kälte ist keine Größe der Physik. Wie verhält sich das Meer beim Erwärmen?")], hint: "Wie viel Energie braucht das Meerwasser, um wärmer zu werden?", erklaerung: "Das Meer braucht viel Energie, um wärmer zu werden. Es bleibt im Sommer kühl und kühlt die Luft an der Küste." },
    { frage: "Warum sind Winter am Meer meist milder als im Landesinneren?", richtig: "Das Meer kühlt nur langsam ab.", falsch: [WG("Das Meer erzeugt Wärme.", "Das Meer hat keine eigene Energiequelle. Was gibt es im Winter ab?"), WG("Am Meer scheint im Winter mehr Sonne.", "Die Sonne scheint im Winter nicht stärker. Woran liegt der Unterschied?")], hint: "Das Meer hat im Sommer viel Energie aufgenommen. Wie schnell gibt es sie ab?", erklaerung: "Das Meer gibt seine im Sommer aufgenommene Energie langsam ab und wärmt im Winter die Luft an der Küste." },
    { frage: "Warum sind die Temperaturunterschiede zwischen Tag und Nacht in der Wüste besonders groß?", richtig: "Sand und Luft haben wenig Wasser.", falsch: [WG("In der Wüste gibt es keine Sonne.", "In der Wüste scheint die Sonne sehr stark. Woran liegt der große Unterschied?"), WG("Sand hat die größte Wärmekapazität.", "Sand hat eine viel kleinere spezifische Wärmekapazität als Wasser. Was folgt daraus?")], hint: "Was fehlt in der Wüste, das sonst Temperaturschwankungen ausgleicht?", erklaerung: "Ohne Wasser erwärmen sich Sand und Luft am Tag schnell und kühlen nachts schnell ab." },
    { frage: "Warum weht an der Küste tagsüber oft ein Wind vom Meer zum Land?", richtig: "Das Land wird schneller warm als das Meer.", falsch: [WG("Das Meer wird schneller warm als das Land.", "Wasser braucht viel Energie je Kelvin. Was wird bei gleicher Sonne schneller warm?"), WG("Das Meer stößt die Luft ab.", "Das Meer stößt nichts ab. Wo wird die Luft wärmer und steigt auf?")], hint: "Was wird in der Sonne schneller warm, Land oder Meer? Was macht die warme Luft darüber?", erklaerung: "Das Land erwärmt sich schneller, die Luft darüber steigt auf. Kühlere Luft vom Meer strömt nach." },
    { frage: "Warum frieren große Seen im Winter später zu als kleine Pfützen?", richtig: "Viel Wasser muss viel Energie abgeben.", falsch: [WG("Große Seen bekommen mehr Sonne.", "Im Winter scheint auf beide gleich wenig Sonne. Woran liegt der Unterschied?"), WG("Pfützen haben eine größere Wärmekapazität.", "Gleicher Stoff, aber die Masse ist sehr verschieden. Was folgt daraus?")], hint: "Wie viel Energie muss ein großer See abgeben, bis er gefriert, im Vergleich zu einer Pfütze?", erklaerung: "Der See hat sehr viel Masse. Bis er abkühlt und gefriert, muss er viel mehr Energie abgeben als die Pfütze." },
    { frage: "Inseln im Meer haben ein ausgeglichenes Klima. Warum?", richtig: "Das umgebende Wasser gleicht aus.", falsch: [WG("Auf Inseln gibt es keine Jahreszeiten, weil die Sonne dort anders scheint.", "Die Sonne scheint dort nicht grundsätzlich anders. Was umgibt die Insel?"), WG("Inseln haben besonders viel Wind.", "Wind allein gleicht Temperaturen nicht aus. Was umgibt die Insel?")], hint: "Was umgibt eine Insel, und wie verhält es sich beim Erwärmen und Abkühlen?", erklaerung: "Das Meer um die Insel erwärmt sich im Sommer langsam und kühlt im Winter langsam ab. Es gleicht die Temperatur aus." },
    { frage: "Ein Ort am Meer und ein Ort im Inland liegen gleich weit im Norden. Wo ist der Unterschied zwischen Sommer und Winter größer?", richtig: "Im Inland.", falsch: [WG("Am Meer.", "Das Meer erwärmt sich langsam und kühlt langsam ab. Wo schwankt die Temperatur dann stärker?"), WG("An beiden Orten gleich.", "Am Meer wirkt das Wasser ausgleichend. Ist der Unterschied dann gleich?")], hint: "Wo fehlt das ausgleichende Wasser?", erklaerung: "Im Inland fehlt das ausgleichende Meer. Sommer und Winter unterscheiden sich dort stärker." },
    { frage: "Warum kühlt die Luft über einem See nachts weniger ab als über einem Feld?", richtig: "Der See gibt nachts Energie ab.", falsch: [WG("Der See erzeugt nachts Wärme.", "Der See hat keine Energiequelle. Woher hat er die Energie, die er abgibt?"), WG("Über dem See weht kein Wind.", "Der Wind ist nicht der Grund. Was hat der See am Tag aufgenommen?")], hint: "Was hat der See am Tag aufgenommen, und wie schnell gibt er es ab?", erklaerung: "Der See hat am Tag viel Energie aufgenommen und gibt sie nachts langsam an die Luft ab." },
  ],
};

/** Stufe 2: Beispiele aus Natur und Technik zuordnen */
const WASSER_BEISPIELE: KorbKarte[] = [
  { text: "Wasser kühlt den Motor eines Autos.", korb: 0 }, { text: "Heizkörper werden mit warmem Wasser betrieben.", korb: 0 },
  { text: "Eine Wärmflasche wird mit Wasser gefüllt.", korb: 0 }, { text: "An der Küste sind die Winter mild.", korb: 0 },
  { text: "Wasserfässer im Gewächshaus gleichen die Nacht aus.", korb: 0 }, { text: "Ein See ist im Frühsommer noch kalt.", korb: 0 },
  { text: "Solaranlagen speichern Energie in Wassertanks.", korb: 0 }, { text: "Im Freibad ist das Wasser morgens kaum kälter als abends.", korb: 0 },
  { text: "Eis schwimmt auf einem Teich.", korb: 1 }, { text: "Ein Schiff aus Stahl schwimmt.", korb: 1 },
  { text: "Zucker löst sich im Tee auf.", korb: 1 }, { text: "Ein Wasserrad treibt eine Mühle an.", korb: 1 },
  { text: "Wasser fließt den Berg hinab.", korb: 1 }, { text: "Ein Stein sieht unter Wasser näher aus.", korb: 1 },
  { text: "Ein Wasserläufer läuft über den Teich.", korb: 1 }, { text: "Mit nassen Händen ist ein Stromschlag gefährlicher.", korb: 1 },
];

function waermekapazitaetWasser(level: Level, rng: Rng): Gen {
  if (level === 2) {
    const k = koerbe(rng, ["Wärmekapazität ist wichtig", "Anderer Grund"], WASSER_BEISPIELE, 6);
    return {
      intro: [],
      steps: [schritt("Bei welchen Beispielen spielt die große Wärmekapazität von Wasser die wichtigste Rolle?", [k], "Geht es darum, dass Wasser viel Energie aufnehmen oder lange abgeben kann?",
        "Wichtig ist die Wärmekapazität überall dort, wo Wasser Energie aufnimmt, speichert, transportiert oder langsam abgibt.")],
      context: `waermekapazitaet-wasser 2 ${k.left.join("|")}`,
    };
  }
  if (level === 3) return meerUndLand(rng);
  return fragen(WASSER_WAERME[level], rng, 2);
}

/** Stufe 3: gleiche Energie auf Wasser und Sand, dann das Klima damit begründen */
function meerUndLand(rng: Rng): Gen {
  const m = pick(rng, [1, 2, 5]);
  const k = pick(rng, [5, 8, 10, 12, 15, 20]);
  const EkJ = rund(0.8 * m * k, 4);
  const dSand = k, dWasser = rund((EkJ * 1000) / (4190 * m), 2);
  const klima = WASSER_WAERME[3].filter((f) => /am Meer|Küste|Inseln/.test(f.frage));
  const f = pick(rng, klima);
  return {
    intro: [{ t: "text", parts: [`Die Sonne führt ${zahl(m)} kg Meerwasser und ${zahl(m)} kg Sand jeweils ${zahl(EkJ)} kJ zu. Wasser hat ${cText(4190)}, Sand ${cText(800)}.`] }],
    steps: [
      schritt("Um wie viel Kelvin wird jeder Stoff wärmer? Runde auf eine Nachkommastelle.", [
        { t: "text", parts: ["Wasser:"] }, zahlFeld(dWasser, "K", { label: "$\\Delta T =$", tolerance: 0.1, fehler: [{ wert: dSand, frage: "Welchen Stoffwert hast du für Wasser benutzt?" }] }),
        { t: "text", parts: ["Sand:"] }, zahlFeld(dSand, "K", { label: "$\\Delta T =$", tolerance: 0.1, fehler: [{ wert: dWasser, frage: "Welchen Stoffwert hast du für Sand benutzt?" }] }),
      ], "Rechne zuerst die Energie in Joule um. Wie hängt die Erwärmung von Energie, Masse und Stoffwert ab?", `$\\Delta T = \\frac{E}{c \\cdot m}$, also etwa ${zahl(dWasser)} K beim Wasser und ${zahl(dSand)} K beim Sand.`),
      schritt(f.frage, [wahl(rng, f.richtig, f.falsch as never)], f.hint ?? "Denke an deine beiden Ergebnisse.", f.erklaerung),
    ],
    context: `waermekapazitaet-wasser 3 ${m} ${k} ${f.frage.slice(0, 30)}`,
  };
}

const MISCH_SYM = ["T", "m_1", "T_1", "m_2", "T_2"];
/** Stufe 3: nur Wertesätze mit glatter warmer Masse (Vielfache von 0,25 kg, höchstens 6 kg) */
const MISCH_GLATT = [1, 1.5, 2, 3].flatMap((m1) => [10, 15, 20].flatMap((T1) => [60, 70, 80, 90].flatMap((T2) => [30, 35, 40, 45, 50, 55, 60].map((Tm) => ({ m1, T1, T2, Tm, m2: (m1 * (Tm - T1)) / (T2 - Tm) })))))
  .filter((x) => x.Tm <= x.T2 - 10 && x.m2 >= 0.25 && x.m2 <= 6 && Math.abs(x.m2 * 4 - Math.round(x.m2 * 4)) < 1e-9);

function mischtemperatur(level: Level, rng: Rng): Gen {
  const mischFormel = (falsch: { gleichung: string; grund: string }[]) =>
    F9("T = (m_1 \\cdot T_1 + m_2 \\cdot T_2)/(m_1 + m_2)", "(m_1*T_1 + m_2*T_2)/(m_1 + m_2)", MISCH_SYM, falsch, undefined, "Die Mischtemperatur liegt zwischen den beiden Temperaturen.");
  const gegeben = (m1: number, T1: number, m2: number, T2: number) => [G("m_1", "Masse 1", m1, "kg"), G("T_1", "Temperatur 1", T1, "°C"), G("m_2", "Masse 2", m2, "kg"), G("T_2", "Temperatur 2", T2, "°C")];
  if (level === 1) {
    const T1 = pick(rng, [5, 10, 15, 20]);
    const T2 = T1 + pick(rng, [20, 25, 30, 35, 40, 45, 50]);
    const m = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
    return rechne({
      kontext: `mischtemperatur 1 ${T1}-${T2}-${m}`,
      aufgabe: `Du mischst ${zahl(m)} kg Wasser von ${zahl(T1)} °C mit ${zahl(m)} kg Wasser von ${zahl(T2)} °C. Wie groß ist die Mischtemperatur?`,
      gegeben: gegeben(m, T1, m, T2),
      gesucht: ["T", "Mischtemperatur", "°C"],
      formel: mischFormel([
        vertauscht("T = (T_1 - T_2)/2", "Liegt dein Wert dann zwischen den beiden Temperaturen?"),
        vertauscht("T = (m_1 \\cdot T_1 - m_2 \\cdot T_2)/(m_1 + m_2)", "Bei dir senkt das warme Wasser die Temperatur. Kann das sein?"),
      ]),
      antwort: "Die Mischtemperatur beträgt {wert}.",
      antwortsatz: false,
      zusammen: false,
    }, level, rng);
  }
  if (level === 2) {
    const T1 = pick(rng, [10, 15, 20]);
    const T2 = T1 + pick(rng, [25, 30, 35, 40, 45, 50]);
    const m1 = pick(rng, [1, 1.5, 2, 3]);
    const m2 = pick(rng, [2.5, 4, 5]);
    return rechne({
      kontext: `mischtemperatur 2 ${m1}-${m2}-${T1}-${T2}`,
      aufgabe: `Du mischst ${zahl(m1)} kg Wasser von ${zahl(T1)} °C mit ${zahl(m2)} kg Wasser von ${zahl(T2)} °C. Wie groß ist die Mischtemperatur?`,
      gegeben: gegeben(m1, T1, m2, T2),
      gesucht: ["T", "Mischtemperatur", "°C"],
      formel: mischFormel([
        vertauscht("T = (T_1 + T_2)/2", "Sind beide Portionen gleich schwer? Welche zählt stärker?"),
        vertauscht("T = (m_1 \\cdot T_1 + m_2 \\cdot T_2)/(m_1 - m_2)", "Wie viel Wasser ist nach dem Mischen im Gefäß?"),
      ]),
      antwort: "Die Mischtemperatur beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const { m1, T1, T2, Tm } = pick(rng, MISCH_GLATT);
  return rechne({
    kontext: `mischtemperatur 3 ${m1} ${T1} ${T2} ${Tm}`,
    aufgabe: `Du willst ${zahl(m1)} kg Wasser von ${zahl(T1)} °C mit Wasser von ${zahl(T2)} °C auf ${zahl(Tm)} °C bringen. Wie viel warmes Wasser brauchst du?`,
    gegeben: [G("m_1", "kalte Masse", m1, "kg"), G("T_1", "kalte Temperatur", T1, "°C"), G("T_2", "warme Temperatur", T2, "°C"), G("T", "Mischtemperatur", Tm, "°C")],
    gesucht: ["m_2", "warme Masse", "kg"],
    formel: F9("m_2 = m_1 \\cdot (T - T_1)/(T_2 - T)", "m_1*(T - T_1)/(T_2 - T)", MISCH_SYM, [
      vertauscht("m_2 = m_1 \\cdot (T_2 - T)/(T - T_1)", "Bei dir braucht man umso mehr warmes Wasser, je weniger das kalte erwärmt werden soll. Kann das sein?"),
      vertauscht("m_2 = m_1 \\cdot (T - T_1)/(T_2 - T_1)", "Von welcher bis zu welcher Temperatur kühlt das warme Wasser ab?"),
    ], undefined, "Das warme Wasser gibt so viel Energie ab, wie das kalte aufnimmt."),
    antwort: "Die warme Masse beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

/** Stufe 3: Leistung je Masse so gekoppelt, dass das Wasser in 5 Minuten um 45 bis 60 K wärmer wird */
const SIEDER = [
  [300, 0.5], [400, 0.5], [500, 0.6], [500, 0.7], [500, 0.8], [600, 0.8], [700, 1], [800, 1], [800, 1.2], [1000, 1.2], [1000, 1.5], [1200, 1.5], [1500, 2], [1800, 2.5], [2000, 2.5],
] as const;

function elektroErwaermung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3]);
    const dT = pick(rng, [15, 20, 25, 30, 35, 40, 45, 50, 60]);
    const P = pick(rng, [1000, 1500, 1800, 2000, 2200, 2400, 2500, 3000]);
    return rechne({
      kontext: `elektro-erwaermung 1 ${m}-${dT}-${P}`,
      aufgabe: `Ein Tauchsieder mit ${zahl(P)} W soll ${zahl(m)} kg Wasser (${cText(4190)}) um ${zahl(dT)} K erwärmen. Wie lange dauert das?`,
      gegeben: [G("c", "spezifische Wärmekapazität", 4190, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K"), G("P", "Leistung", P, "W")],
      gesucht: ["t", "Zeit", "s"],
      formel: F9("t = c \\cdot m \\cdot ΔT / P", "c*m*ΔT/P", ["t", "c", "m", "ΔT", "P"], [
        vertauscht("t = P / (c \\cdot m \\cdot ΔT)", "Bei dir dauert es mit einem stärkeren Gerät länger. Kann das sein?"),
        vertauscht("t = c \\cdot m \\cdot ΔT \\cdot P", "Bei dir dauert es mit einem stärkeren Gerät länger. Kann das sein?"),
      ], undefined, "Die Zeit ist die benötigte Energie geteilt durch die Leistung."),
      antwort: "Die Zeit beträgt {wert}.",
      antwortsatz: false,
      zusammen: false,
    }, level, rng);
  }
  if (level === 2) {
    const m = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
    const dT = pick(rng, [15, 20, 25, 30, 40, 50]);
    const P = pick(rng, [1000, 1500, 2000, 2500, 3000]);
    const eta = pick(rng, [60, 70, 75, 80, 85, 90]);
    return rechne({
      kontext: `elektro-erwaermung 2 ${m}-${dT}-${P}-${eta}`,
      aufgabe: `Ein Tauchsieder (${zahl(P)} W, Wirkungsgrad ${zahl(eta)} %) soll ${zahl(m)} kg Wasser (${cText(4190)}) um ${zahl(dT)} K erwärmen. Wie lange dauert das?`,
      gegeben: [G("c", "spezifische Wärmekapazität", 4190, "J/(kg*K)"), G("m", "Masse", m, "kg"), G("ΔT", "Temperaturänderung", dT, "K"), G("P", "Leistung", P, "W"), G("η", "Wirkungsgrad", eta / 100, "")],
      gesucht: ["t", "Zeit", "s"],
      formel: F9("t = c \\cdot m \\cdot ΔT / (P \\cdot η)", "c*m*ΔT/(P*η)", ["t", "c", "m", "ΔT", "P", "η"], [
        vertauscht("t = c \\cdot m \\cdot ΔT / P", "Kommt die ganze Energie des Tauchsieders im Wasser an?"),
        vertauscht("t = c \\cdot m \\cdot ΔT \\cdot η / P", "Bei dir dauert es mit einem besseren Wirkungsgrad länger. Kann das sein?"),
      ], undefined, "Dauert das Erwärmen mit einem stärkeren Gerät länger oder kürzer? Und wenn mehr Energie in die Umgebung geht?"),
      antwort: "Die Zeit beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return siederMessreihe(rng);
}

/** Stufe 3: Achsen gut ausgenutzt, damit die Ablesetoleranz höchstens etwa 8 % beträgt (sonst neuer Wurf) */
function siederMessreihe(rng: Rng): Gen {
  let roh!: ReturnType<typeof messreihe>;
  let P = 0, m = 0, T0 = 0;
  for (let versuch = 0; versuch < 60; versuch++) {
    [P, m] = pick(rng, SIEDER);
    T0 = pick(rng, [8, 10, 12, 14, 15, 16]);
    roh = messreihe({
      aufgabe: `Ein Tauchsieder mit ${zahl(P)} W erwärmt ${zahl(m)} kg Wasser. Die Temperatur wird gegen die Zeit aufgetragen.`,
      stufe: 3,
      x: { symbol: "t", name: "Zeit", einheit: "s" },
      y: { symbol: "T", name: "Temperatur", einheit: "°C" },
      xs: [60, 120, 180, 240, 300],
      modell: "linear",
      params: [P / (4190 * m), T0],
      rauschen: 0.001,
      punkteSelbst: 4,
      steigung: { einheit: "K/s", symbol: "k" },
      deutung: DEUTUNG_SPEC,
      ergebnis: { symbol: "c", name: "spezifische Wärmekapazität", einheit: "J/(kg*K)", aus: (k) => P / (m * k), formel: "c = P/(m·k)" },
    }, rng);
    if (roh.relTol <= 0.075 && Math.abs(roh.ergebnis! - 4190) <= 0.04 * 4190) break;
  }
  const kurz = messreiheKurz(roh);
  const letzte = kurz.steps.at(-1)!.content.find((c) => c.t === "groesse") as Extract<Content, { t: "groesse" }>;
  // c steht im Kehrwert zur Steigung: etwas weiter als deren Toleranz, damit jede angenommene Steigung auch ein angenommenes c ergibt
  letzte.draw.relTolerance = Math.ceil((roh.relTol / (1 - roh.relTol)) * 100) / 100;
  return aufg(kurz);
}

/** waermekapazitaet-versuch (Katalog 1.6): Stufe 1 Messgrößen und Geräte zuordnen, Stufe 2 Messwerte auswerten und c bestimmen,
 *  Stufe 3 Abweichung vom Tabellenwert durch Energieabgabe an Gefäß und Umgebung begründen */
const WAERME_VERSUCH_FEHLER: Frage[] = [
  { frage: "Was ist der wahrscheinlichste Grund für deinen zu großen Wert?", richtig: "Gefäß und Umgebung bekommen Energie mit.", falsch: [WG("Das Wasser nimmt Energie aus dem Raum auf.", "Das warme Wasser ist wärmer als der Raum. In welche Richtung fließt dann Energie?"), WG("Die Masse des Wassers wurde größer.", "Beim Erwärmen bleibt die Masse gleich. Wohin geht ein Teil der Energie?")], hint: "Landet die ganze gemessene Energie im Wasser?", erklaerung: "Ein Teil der Energie erwärmt Gefäß, Rührer und Luft. Man rechnet mit zu viel Energie für das Wasser, c kommt zu groß heraus." },
  { frage: "Du rechnest die ganze gemessene Energie dem Wasser zu. Was stimmt daran nicht?", richtig: "Ein Teil erwärmt nicht das Wasser.", falsch: [WG("Das Messgerät zählt nur die halbe Energie.", "Dann käme ein zu kleiner Wert heraus. Wo bleibt ein Teil der Energie?"), WG("Das Wasser gibt keine Energie ab.", "Warmes Wasser steht in kühlerer Luft. Was geschieht dann?")], hint: "Wohin geht die gemessene Energie außer ins Wasser?", erklaerung: "Gefäß, Tauchsieder und Luft werden mit erwärmt. Diese Energie wird mitgemessen, aber dem Wasser zugerechnet." },
  { frage: "Wie kannst du die Abweichung vom Tabellenwert verkleinern?", richtig: "Ein Gefäß mit Deckel und Isolierung nehmen.", falsch: [WG("Das Wasser stärker erhitzen.", "Bei größerem Temperaturunterschied zur Umgebung geht mehr Energie nach außen. Hilft das?"), WG("Weniger Wasser nehmen.", "Dann fällt die Energie fürs Gefäß noch stärker ins Gewicht. Hilft das?")], hint: "Was verringert die Energieabgabe an die Umgebung?", erklaerung: "Deckel und Isolierung verringern die Energieabgabe an die Umgebung. Der Messwert kommt dem Tabellenwert näher." },
  { frage: "Das Thermometer wird abgelesen, bevor sich das Wasser gut durchmischt hat. Was ist die Folge?", richtig: "ΔT ist ungenau gemessen.", falsch: [WG("Die Masse wird falsch.", "Das Ablesen ändert die Masse nicht. Welche Größe ist dann ungenau?"), WG("Die Energie wird größer.", "Das Ablesen ändert die zugeführte Energie nicht. Welche Größe ist dann ungenau?")], hint: "Welche Größe liest man am Thermometer ab?", erklaerung: "Ohne Durchmischen zeigt das Thermometer nicht die mittlere Temperatur. ΔT und damit c werden ungenau." },
  { frage: "Was verfälscht bei jeder Wiederholung das Ergebnis in dieselbe Richtung?", richtig: "Die Energieabgabe an die Umgebung.", falsch: [WG("Die zittrige Anzeige der Waage.", "Die Anzeige schwankt mal nach oben, mal nach unten. Was wirkt immer in dieselbe Richtung?"), WG("Das Ablesen, mal früher, mal später.", "Das streut in beide Richtungen. Was wirkt immer in dieselbe Richtung?")], hint: "Eine systematische Abweichung verfälscht jede Messung in dieselbe Richtung.", erklaerung: "Die Energieabgabe an Gefäß und Umgebung geschieht bei jeder Messung und macht c jedes Mal zu groß." },
  { frage: "Warum beendest du die Messung, bevor das Wasser siedet?", richtig: "Beim Verdampfen bleibt T gleich.", falsch: [WG("Weil das Thermometer dann schmilzt.", "Ein Laborthermometer hält 100 °C aus. Was geschieht mit der Temperatur beim Sieden?"), WG("Weil Wasser dann keine Energie mehr aufnimmt.", "Beim Sieden nimmt es weiter Energie auf. Was geschieht dabei mit der Temperatur?")], hint: "Was geschieht mit der Temperatur, während Wasser siedet?", erklaerung: "Beim Sieden steigt die Temperatur nicht weiter, die Energie geht ins Verdampfen. Dann gilt ΔE = c · m · ΔT nicht mehr." },
  { frage: "Zwei andere Gruppen erhalten $4400\\,\\mathsf{\\frac{J}{kg \\cdot K}}$ und $4800\\,\\mathsf{\\frac{J}{kg \\cdot K}}$. Welche hat wahrscheinlich besser isoliert?", richtig: "Die Gruppe mit $4400\\,\\mathsf{\\frac{J}{kg \\cdot K}}$.", falsch: [WG("Die Gruppe mit $4800\\,\\mathsf{\\frac{J}{kg \\cdot K}}$.", "Je mehr Energie nach außen geht, desto größer wird der Messwert. Welcher Wert liegt näher am Tabellenwert?"), WG("Beide gleich gut.", "Die Werte sind verschieden. Welcher liegt näher am Tabellenwert $4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$?")], hint: "Welcher Wert liegt näher am Tabellenwert $4190\\,\\mathsf{\\frac{J}{kg \\cdot K}}$?", erklaerung: "Weniger Energieabgabe heißt kleinere Abweichung. $4400\\,\\mathsf{\\frac{J}{kg \\cdot K}}$ liegt näher am Tabellenwert." },
  { frage: "Warum misst man die Energie elektrisch und nicht mit einer Kerzenflamme?", richtig: "Elektrische Energie lässt sich genau messen.", falsch: [WG("Die Kerze gibt alle Energie ins Wasser.", "Neben dem Gefäß steigt heiße Luft auf. Kommt wirklich alles im Wasser an?"), WG("Eine Flamme erwärmt nur das Gefäß.", "Auch das Wasser im Gefäß wird warm. Was ist bei der Flamme schwer zu messen?")], hint: "Bei welcher Quelle weiß man genau, wie viel Energie ins Wasser geht?", erklaerung: "Beim Tauchsieder misst ein Messgerät die elektrische Energie genau. Bei einer Flamme geht viel Energie an der Seite vorbei." },
];

/** Stufe 1: Messgröße oder Zweck und Gerät */
const VERSUCH_PAARE = [
  { links: "Masse des Wassers", rechts: "Waage", grund: "Welches Gerät zeigt eine Masse in kg an?" },
  { links: "Temperatur des Wassers", rechts: "Thermometer", grund: "Welches Gerät zeigt eine Temperatur an?" },
  { links: "zugeführte Energie", rechts: "Energiemessgerät", grund: "Welches Gerät misst, wie viel Energie der Tauchsieder bekommt?" },
  { links: "Dauer des Heizens", rechts: "Stoppuhr", grund: "Welches Gerät misst eine Zeit?" },
  { links: "überall gleiche Temperatur", rechts: "Rührer", grund: "Womit mischt man warmes und kühleres Wasser?" },
  { links: "wenig Energie nach außen", rechts: "isoliertes Gefäß mit Deckel", grund: "Was bremst die Energieabgabe an die Luft?" },
  { links: "Volumen des Wassers", rechts: "Messzylinder", grund: "Welches Gerät hat eine Skala in ml?" },
  { links: "Leistung des Tauchsieders", rechts: "Typenschild", grund: "Wo steht beim Gerät, wie viel Watt es hat?" },
];

function waermekapazitaetVersuch(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = sample(rng, VERSUCH_PAARE, 4);
    return {
      intro: [{ t: "text", parts: ["Du willst die spezifische Wärmekapazität von Wasser mit einem Tauchsieder bestimmen."] }],
      steps: [schritt("Was gehört zusammen?", [zuordnen(rng, paare)], "Überlege bei jeder Zeile: Womit misst oder erreicht man das im Versuch?", paare.map((p) => `${cap(p.links)}: ${p.rechts}.`).join("\n"))],
      context: `waermekapazitaet-versuch 1 ${paare.map((p) => p.rechts).join("|")}`,
    };
  }
  if (level === 2) {
    const m = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]);
    const cExp = pick(rng, [4350, 4400, 4450, 4500, 4550, 4600]);
    const xs = pick(rng, [[4, 8, 12, 16, 20], [5, 10, 15, 20, 25], [6, 12, 18, 24, 30]]);
    return aufg({
      ...messreiheKurz(messreihe({
        aufgabe: `Ein Tauchsieder erwärmt ${zahl(m)} kg Wasser. Ein Messgerät zeigt die zugeführte Energie zu jeder Temperaturänderung.`,
        stufe: 2,
        x: { symbol: "ΔT", name: "Temperaturänderung", einheit: "K" },
        y: { symbol: "ΔE", name: "Energie", einheit: "kJ" },
        xs,
        modell: "proportional",
        params: [(cExp * m) / 1000],
        rauschen: 0.01,
        steigung: { einheit: "kJ/K", symbol: "C" },
        deutung: DEUTUNG_SPEC,
        ergebnis: { symbol: "c", name: "spezifische Wärmekapazität", einheit: "J/(kg*K)", aus: (k) => (k * 1000) / m, formel: "c = C/m" },
      }, rng)),
      context: `waermekapazitaet-versuch 2 ${m}-${cExp}-${xs[0]}`,
    });
  }
  const f = fragen(WAERME_VERSUCH_FEHLER, rng, 2);
  return {
    ...f,
    intro: [{ t: "text", parts: [`Du heizt Wasser mit einem Tauchsieder, misst Energie, Masse und Temperatur und erhältst ${cText(4500)}. In der Tabelle steht ${cText(4190)}.`] }],
  };
}

// ---------------------------------------------------------------------------
// 1.7 Wechsel der Aggregatzustände

const PHASEN_L1: KorbKarte[] = [
  { text: "Eis wird zu Wasser.", korb: 0 }, { text: "Wachs wird in der Kerzenflamme flüssig.", korb: 0 }, { text: "Butter wird in der Pfanne flüssig.", korb: 0 },
  { text: "Wasser wird im Gefrierfach zu Eis.", korb: 1 }, { text: "Lava wird fest.", korb: 1 }, { text: "Flüssiges Zinn wird fest.", korb: 1 },
  { text: "Wasser kocht im Topf.", korb: 2 }, { text: "Eine Pfütze trocknet in der Sonne.", korb: 2 }, { text: "Nasse Wäsche trocknet.", korb: 2 },
  { text: "Morgens bildet sich Tau auf dem Gras.", korb: 3 }, { text: "Ein kaltes Glas beschlägt.", korb: 3 }, { text: "Der Spiegel im Bad beschlägt.", korb: 3 },
  { text: "Schokolade wird in der Hosentasche weich und flüssig.", korb: 0 }, { text: "Schnee wird in der Sonne zu Wasser.", korb: 0 },
  { text: "Kerzenwachs tropft herab und wird hart.", korb: 1 }, { text: "Aus Saft im Gefrierfach wird Wassereis.", korb: 1 },
  { text: "Parfüm auf der Haut verschwindet.", korb: 2 }, { text: "Die Brille beschlägt beim Betreten eines warmen Raums.", korb: 3 },
];
const PHASEN_L2: KorbKarte[] = [
  { text: "Schmelzen", korb: 0 }, { text: "Verdampfen", korb: 0 }, { text: "Sublimieren", korb: 0 },
  { text: "Erstarren", korb: 1 }, { text: "Kondensieren", korb: 1 }, { text: "Resublimieren", korb: 1 },
  { text: "Eis schmilzt", korb: 0 }, { text: "Wasser siedet", korb: 0 }, { text: "Trockeneis wird gasförmig", korb: 0 },
  { text: "Wasser gefriert", korb: 1 }, { text: "Tau bildet sich", korb: 1 }, { text: "Raureif bildet sich", korb: 1 },
];
/** phasen-uebergang-richtung Stufe 3: Übergänge im Alltag deuten */
const PHASEN_L3: Frage[] = [
  { frage: "Morgens liegt Tau auf dem Gras. Welcher Übergang ist das, und was geschieht mit der Energie?", richtig: "Kondensieren, Energie wird abgegeben.", falsch: [WG("Verdampfen, Energie wird aufgenommen.", "Der Tau entsteht aus Wasserdampf der Luft. Wird aus Gas Flüssigkeit oder umgekehrt?"), WG("Kondensieren, Energie wird aufgenommen.", "Beim Kondensieren werden die Teilchen wieder enger gebunden. Wird dabei Energie aufgenommen oder abgegeben?")], hint: "Aus welchem Zustand wird der Tau, und in welchen?", erklaerung: "Wasserdampf aus der Luft kondensiert auf dem kühlen Gras. Dabei gibt er Energie ab." },
  { frage: "Nasse Wäsche trocknet auf der Leine. Was geschieht?", richtig: "Wasser verdunstet und nimmt Energie auf.", falsch: [WG("Wasser kondensiert und gibt Energie ab.", "Das Wasser verschwindet aus der Wäsche in die Luft. Wird aus Flüssigkeit Gas oder umgekehrt?"), WG("Wasser verdunstet und gibt Energie ab.", "Beim Verdunsten lösen sich die Teilchen voneinander. Braucht das Energie oder wird welche frei?")], hint: "Wohin geht das Wasser aus der Wäsche, und in welchem Zustand?", erklaerung: "Das Wasser verdunstet in die Luft. Dafür nimmt es Energie aus der Umgebung auf." },
  { frage: "An einem kalten Wintermorgen sind die Autoscheiben mit Raureif bedeckt. Was ist geschehen?", richtig: "Dampf ist direkt fest geworden.", falsch: [WG("Eis ist zu Dampf geworden.", "Der Raureif ist neu auf der Scheibe entstanden. Woraus ist er entstanden?"), WG("Regen ist gefroren.", "Es hat nicht geregnet. Woraus ist der Raureif entstanden?")], hint: "Woraus entsteht Raureif, wenn es nicht geregnet hat?", erklaerung: "Wasserdampf aus der Luft wird direkt zu Eis (Resublimieren) und gibt dabei Energie ab." },
  { frage: "Nach dem Schwimmen friert man im Wind, obwohl die Luft warm ist. Warum?", richtig: "Verdunstendes Wasser entzieht Energie.", falsch: [WG("Der Wind bringt Kälte mit.", "Kälte ist keine Größe der Physik. Was geschieht mit dem Wasser auf der Haut?"), WG("Das Wasser gibt Energie an die Haut ab.", "Die Haut kühlt ab. Gibt das Wasser Energie ab oder nimmt es welche auf?")], hint: "Was geschieht mit dem Wasser auf der Haut im Wind?", erklaerung: "Das Wasser auf der Haut verdunstet. Dafür nimmt es Energie von der Haut auf, man friert." },
  { frage: "Der Spiegel beschlägt beim Duschen. Was geschieht am Spiegel?", richtig: "Dampf kondensiert, gibt Energie ab.", falsch: [WG("Wasser verdampft am Spiegel.", "Auf dem Spiegel bilden sich Tropfen. Wird aus Gas Flüssigkeit oder umgekehrt?"), WG("Der Spiegel schmilzt leicht.", "Glas schmilzt bei Duschtemperaturen nicht. Woher kommen die Tropfen?")], hint: "Woher kommen die Tropfen auf dem kühlen Spiegel?", erklaerung: "Warmer Wasserdampf kondensiert am kühleren Spiegel und gibt dabei Energie an ihn ab." },
  { frage: "Im Winter streut man Salz, und das Eis auf der Straße wird flüssig. Welcher Übergang ist das?", richtig: "Schmelzen.", falsch: [WG("Erstarren.", "Aus dem Eis wird Flüssigkeit. Ist das Erstarren?"), WG("Verdampfen.", "Es entsteht Flüssigkeit, kein Gas. Wie heißt der Übergang von fest zu flüssig?")], hint: "Aus welchem Zustand wird welcher?", erklaerung: "Das Eis wird flüssig: Es schmilzt. Dazu nimmt es Energie auf." },
  { frage: "Ein Eiswürfel liegt in einer Schale und ist nach einer Stunde Wasser. Woher kam die Energie?", richtig: "Aus der wärmeren Umgebung.", falsch: [WG("Aus dem Eis selbst.", "Zum Schmelzen braucht das Eis Energie. Kann es sie sich selbst geben?"), WG("Aus der Kälte des Eises.", "Kälte ist keine Größe der Physik. Woher kommt die Energie zum Schmelzen?")], hint: "Ist die Umgebung wärmer oder kälter als das Eis?", erklaerung: "Die wärmere Luft und die Schale übertragen Energie auf das Eis. Damit schmilzt es." },
  { frage: "In einem Tonkrug bleibt Wasser kühl, weil ständig etwas Wasser durch die Wand sickert und außen verdunstet. Warum?", richtig: "Verdunsten entzieht dem Krug Energie.", falsch: [WG("Die Verdunstung gibt Energie an den Krug ab.", "Beim Verdunsten lösen sich die Teilchen. Wird dabei Energie aufgenommen oder abgegeben?"), WG("Der Ton erzeugt Kälte.", "Kälte ist keine Größe der Physik. Was geschieht an der Außenwand?")], hint: "Was braucht das Wasser, um außen zu verdunsten? Woher bekommt es das?", erklaerung: "Das außen verdunstende Wasser nimmt Energie vom Krug und vom Wasser darin auf. Das Wasser bleibt kühl." },
];

function phasenUebergangRichtung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Schmelzen", "Erstarren", "Verdampfen oder Verdunsten", "Kondensieren"], PHASEN_L1, 6);
    return {
      intro: [{ t: "text", parts: ["Ordne jedem Vorgang den passenden Phasenübergang zu."] }],
      steps: [schritt("Ordne zu.", [k], "Von welchem Zustand in welchen geht der Stoff über: fest, flüssig oder gasförmig?", "Schmelzen: fest zu flüssig. Erstarren: flüssig zu fest. Verdampfen oder Verdunsten: flüssig zu gasförmig. Kondensieren: gasförmig zu flüssig.")],
      context: `phasen-richtung 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const k = koerbe(rng, ["nimmt Energie auf", "gibt Energie ab"], PHASEN_L2, 6);
    return {
      intro: [{ t: "text", parts: ["Ordne jedem Phasenübergang zu, ob Energie aufgenommen oder abgegeben wird."] }],
      steps: [schritt("Ordne zu.", [k], "Werden die Teilchen beim Übergang voneinander gelöst oder enger aneinander gebunden? Wofür braucht man Energie?", "Aufnehmen: Schmelzen, Verdampfen, Sublimieren. Abgeben: Erstarren, Kondensieren, Resublimieren.")],
      context: `phasen-richtung 2 ${k.left.join("|")}`,
    };
  }
  return fragen(PHASEN_L3, rng, 2);
}

/** phasen-teilchenmodell (Katalog 1.7): Stufe 1 Teilchenbild zum Zustand, Stufe 2 warum T beim Schmelzen konstant bleibt, Stufe 3 innere Energie getrennt von Temperatur */
const PHASEN_TEILCHEN: Record<2 | 3, Frage[]> = {
  2: [
    { frage: "Eis wird bei 0 °C weiter erwärmt, das Thermometer bleibt bei 0 °C. Wofür wird die Energie gebraucht?", richtig: "Um die Teilchen voneinander zu lösen.", falsch: [WG("Für eine schnellere Teilchenbewegung.", "Schnellere Teilchen hießen höhere Temperatur. Die bleibt aber bei 0 °C. Wofür dann?"), WG("Sie geht in die Luft und nicht ins Eis.", "Das Eis schmilzt, es nimmt also Energie auf. Wofür?")], hint: "Die Temperatur steigt nicht, trotzdem schmilzt das Eis. Wofür wird die Energie gebraucht?", erklaerung: "Die Energie löst die Teilchen von ihren festen Plätzen. Die Teilchenbewegung und damit die Temperatur ändern sich nicht." },
    { frage: "Warum bleibt die Temperatur beim Sieden von Wasser bei 100 °C, obwohl die Herdplatte weiter heizt?", richtig: "Die Energie löst die Teilchen voneinander.", falsch: [WG("Die Herdplatte gibt keine Energie mehr ab.", "Die Platte ist weiter heiß und heizt. Wofür wird die Energie gebraucht?"), WG("Das Thermometer ist am Ende.", "Ein Thermometer kann mehr als 100 °C anzeigen. Wofür wird die Energie gebraucht?")], hint: "Das Wasser wird zu Dampf. Was geschieht dabei mit den Teilchen?", erklaerung: "Die Energie wird gebraucht, um die Teilchen voneinander zu lösen. Die Temperatur bleibt dabei gleich." },
    { frage: "Was zeigt ein waagerechter Abschnitt im Temperatur-Energie-Diagramm von Wasser?", richtig: "Einen Phasenübergang.", falsch: [WG("Dass keine Energie zugeführt wird.", "Auf der waagerechten Achse steht die Energie, sie wächst weiter. Was geschieht dabei?"), WG("Dass die Teilchen schneller werden.", "Schnellere Teilchen hießen höhere Temperatur. Die bleibt hier gleich. Was geschieht dann?")], hint: "Energie wird zugeführt, die Temperatur bleibt gleich. Was geschieht dann mit dem Stoff?", erklaerung: "Während des Phasenübergangs wird Energie aufgenommen, ohne dass die Temperatur steigt." },
    { frage: "Was ändert sich beim Schmelzen von Eis bei 0 °C, und was bleibt gleich?", richtig: "Anordnung ändert sich, Temperatur bleibt.", falsch: [WG("Temperatur steigt, Anordnung bleibt.", "Das Thermometer zeigt beim Schmelzen konstant 0 °C. Was ändert sich stattdessen?"), WG("Beides bleibt gleich.", "Aus Eis wird Wasser. Ändert sich wirklich nichts an den Teilchen?")], hint: "Was zeigt das Thermometer beim Schmelzen? Was geschieht mit den Teilchen?", erklaerung: "Die Teilchen verlassen ihre festen Plätze, ihre mittlere Bewegung und die Temperatur bleiben gleich." },
    { frage: "Ein Topf mit Eis und Wasser steht auf der Herdplatte. Was zeigt das Thermometer, solange noch Eis da ist?", richtig: "Etwa 0 °C.", falsch: [WG("Die Temperatur steigt gleichmäßig.", "Die Energie geht ins Schmelzen des Eises. Kann die Temperatur dann steigen?"), WG("Etwa 100 °C.", "Das Wasser siedet noch nicht. Was geschieht mit der Energie, solange Eis da ist?")], hint: "Wofür wird die Energie gebraucht, solange noch Eis da ist?", erklaerung: "Solange noch Eis schmilzt, wird die Energie fürs Schmelzen gebraucht. Die Temperatur bleibt bei 0 °C." },
    { frage: "Warum braucht man zum Verdampfen von Wasser viel mehr Energie als zum Schmelzen von Eis gleicher Masse?", richtig: "Die Teilchen müssen sich ganz lösen.", falsch: [WG("Wasser hat mehr Teilchen als Eis.", "Gleiche Masse heißt gleiche Zahl von Teilchen. Was ist beim Verdampfen anders?"), WG("Dampf ist kälter als Eis.", "Dampf ist heißer als Eis. Was müssen die Teilchen beim Verdampfen tun?")], hint: "Wie weit entfernen sich die Teilchen beim Schmelzen, wie weit beim Verdampfen?", erklaerung: "Beim Schmelzen lösen sich die Teilchen nur von ihren Plätzen. Beim Verdampfen müssen sie sich ganz voneinander trennen." },
    { frage: "Wasser erstarrt im Gefrierfach bei 0 °C. Was geschieht dabei mit der Energie?", richtig: "Es gibt Energie ab, T bleibt.", falsch: [WG("Es nimmt Energie auf.", "Aus Wasser wird Eis, die Teilchen binden sich fester. Wird dabei Energie aufgenommen oder abgegeben?"), WG("Die Temperatur fällt beim Erstarren.", "Das Thermometer zeigt beim Erstarren konstant 0 °C. Was geschieht mit der Energie?")], hint: "Beim Erstarren binden sich die Teilchen fester. Wird dabei Energie frei?", erklaerung: "Beim Erstarren gibt das Wasser Energie ab. Die Temperatur bleibt dabei bei 0 °C." },
    { frage: "Kochendes Nudelwasser wird nicht heißer als 100 °C, auch wenn man die Platte höher stellt. Was ändert sich?", richtig: "Es verdampft schneller.", falsch: [WG("Es wird trotzdem heißer.", "Siedendes Wasser bleibt bei 100 °C. Was geschieht mit der zusätzlichen Energie?"), WG("Nichts, die Energie bleibt in der Platte.", "Die Platte gibt mehr Energie ab. Was geschieht damit im Wasser?")], hint: "Wofür wird die zusätzliche Energie im siedenden Wasser gebraucht?", erklaerung: "Mehr Energie je Sekunde heißt: Es verdampft mehr Wasser je Sekunde. Die Temperatur bleibt bei 100 °C." },
  ],
  3: [
    { frage: "1 kg Eis und 1 kg Wasser haben beide 0 °C. Was gilt für ihre innere Energie?", richtig: "Das Wasser hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel, gleiche Temperatur.", "Gleiche Temperatur heißt nicht gleiche innere Energie. Was steckt im Wasser zusätzlich?"), WG("Das Eis hat mehr innere Energie.", "Zum Schmelzen muss dem Eis Energie zugeführt werden. Wer hat danach mehr?")], hint: "Was muss man dem Eis zuführen, damit es zu Wasser gleicher Temperatur wird?", erklaerung: "Zum Schmelzen nimmt das Eis Energie auf, ohne wärmer zu werden. Das Wasser bei 0 °C hat deshalb mehr innere Energie." },
    { frage: "Wasser und Wasserdampf haben beide 100 °C. Was gilt für ihre innere Energie bei gleicher Masse?", richtig: "Der Dampf hat mehr innere Energie.", falsch: [WG("Beide haben gleich viel.", "Gleiche Temperatur heißt nicht gleiche innere Energie. Was wurde dem Dampf zugeführt?"), WG("Das Wasser hat mehr.", "Zum Verdampfen muss Energie zugeführt werden. Wer hat danach mehr?")], hint: "Was muss man dem Wasser zuführen, damit es zu Dampf gleicher Temperatur wird?", erklaerung: "Beim Verdampfen nimmt das Wasser viel Energie auf, ohne wärmer zu werden. Der Dampf hat mehr innere Energie." },
    { frage: "Warum verbrüht Wasserdampf von 100 °C die Haut schlimmer als Wasser von 100 °C?", richtig: "Er gibt beim Kondensieren viel Energie ab.", falsch: [WG("Dampf ist heißer als 100 °C.", "Beide haben 100 °C. Was geschieht zusätzlich, wenn Dampf auf die Haut trifft?"), WG("Wasser gibt keine Energie ab.", "Heißes Wasser gibt auch Energie ab. Was gibt der Dampf zusätzlich ab?")], hint: "Was geschieht mit dem Dampf auf der kühleren Haut?", erklaerung: "Der Dampf kondensiert auf der Haut und gibt dabei viel Energie ab, zusätzlich zur Abkühlung." },
    { frage: "Kann die innere Energie eines Stoffes steigen, ohne dass seine Temperatur steigt?", richtig: "Ja, beim Schmelzen oder Verdampfen.", falsch: [WG("Nein, das ist unmöglich.", "Beim Schmelzen wird Energie zugeführt, die Temperatur bleibt. Was folgt für die innere Energie?"), WG("Ja, aber nur bei Metallen.", "Das gilt auch für Wasser. Wann wird Energie aufgenommen, ohne dass T steigt?")], hint: "Was geschieht bei einem Phasenübergang mit Temperatur und Energie?", erklaerung: "Bei einem Phasenübergang nimmt die innere Energie zu, die Temperatur bleibt gleich." },
    { frage: "Ein Eiswürfel bei 0 °C schmilzt in der Hand. Was geschieht mit seiner inneren Energie?", richtig: "Sie nimmt zu, T bleibt 0 °C.", falsch: [WG("Sie bleibt gleich, weil T gleich bleibt.", "Das Eis nimmt Energie aus der Hand auf. Kann seine innere Energie dann gleich bleiben?"), WG("Sie nimmt ab.", "Die Hand gibt Energie an das Eis ab. Was folgt für das Eis?")], hint: "Nimmt das schmelzende Eis Energie auf oder gibt es welche ab?", erklaerung: "Das Eis nimmt Energie auf und schmilzt. Seine innere Energie steigt, die Temperatur bleibt 0 °C." },
    { frage: "Warum kühlt ein Getränk mit Eiswürfeln besser als dieselbe Masse Wasser von 0 °C?", richtig: "Das Schmelzen nimmt viel Energie auf.", falsch: [WG("Eis ist kälter als 0 °C, das reicht.", "Auch Eis von genau 0 °C kühlt besser. Was geschieht beim Schmelzen?"), WG("Wasser kann gar nicht kühlen.", "Kaltes Wasser kühlt auch. Was nimmt das Eis zusätzlich auf?")], hint: "Was muss das Eis tun, bevor es sich überhaupt erwärmen kann?", erklaerung: "Das Eis muss erst schmelzen und nimmt dafür viel Energie aus dem Getränk auf. Wasser von 0 °C kann das nicht." },
    { frage: "Was misst ein Thermometer: die innere Energie oder die Temperatur?", richtig: "Nur die Temperatur.", falsch: [WG("Die innere Energie.", "Eine Badewanne und eine Tasse bei 40 °C zeigen dasselbe an. Haben sie dieselbe innere Energie?"), WG("Beides gleichzeitig.", "Beim Schmelzen steigt die innere Energie, das Thermometer zeigt aber dasselbe. Was misst es also?")], hint: "Ändert sich die Anzeige beim Schmelzen, obwohl Energie zugeführt wird?", erklaerung: "Das Thermometer misst nur die Temperatur. Die innere Energie hängt auch von Masse, Stoff und Zustand ab." },
    { frage: "Wasser bei 0 °C gefriert zu Eis bei 0 °C. Was gilt?", richtig: "Die innere Energie nimmt ab.", falsch: [WG("Die innere Energie bleibt gleich.", "Beim Erstarren gibt das Wasser Energie ab. Kann seine innere Energie dann gleich bleiben?"), WG("Die innere Energie nimmt zu.", "Beim Erstarren wird Energie abgegeben. Was folgt daraus?")], hint: "Gibt das Wasser beim Gefrieren Energie ab oder nimmt es welche auf?", erklaerung: "Beim Erstarren gibt das Wasser Energie ab. Die innere Energie sinkt, die Temperatur bleibt 0 °C." },
  ],
};

/** Stufe 1: Eigenschaften des Teilchenmodells den Zuständen zuordnen */
const TEILCHEN_ZUSTAND: KorbKarte[] = [
  { text: "Die Teilchen schwingen um feste Plätze.", korb: 0 }, { text: "Die Teilchen sind regelmäßig angeordnet.", korb: 0 },
  { text: "Kein Teilchen wechselt seinen Platz.", korb: 0 }, { text: "Der Körper behält seine Form.", korb: 0 },
  { text: "Die Teilchen gleiten aneinander vorbei.", korb: 1 }, { text: "Dicht beieinander, aber ohne feste Plätze.", korb: 1 },
  { text: "Der Stoff fließt und hat eine ebene Oberfläche.", korb: 1 }, { text: "Er passt sich der Gefäßform an, füllt es aber nicht ganz.", korb: 1 },
  { text: "Zwischen den Teilchen ist sehr viel Platz.", korb: 2 }, { text: "Die Teilchen fliegen frei durch den Raum.", korb: 2 },
  { text: "Der Stoff füllt jedes Gefäß ganz aus.", korb: 2 }, { text: "Der Stoff lässt sich leicht zusammendrücken.", korb: 2 },
];

type Zustand = "fest" | "flüssig" | "gasförmig";
/** Teilchenbild im Gefäß: fest regelmäßig, flüssig dicht und ungeordnet, gasförmig weit verteilt */
function teilchenBild(z: Zustand, rng: Rng, name: string): Content {
  const punkte: [number, number][] = [];
  const j = () => (rng() - 0.5) * 0.24;
  if (z === "fest") {
    const spalten = pick(rng, [5, 6]), reihen = pick(rng, [3, 4]);
    for (let r = 0; r < reihen; r++) for (let k = 0; k < spalten; k++) punkte.push([1 + k * 1.05 + (6 - spalten) * 0.5, 0.75 + r * 1.05]);
  } else if (z === "flüssig") {
    const reihen = pick(rng, [3, 4]);
    for (let r = 0; r < reihen; r++) for (let k = 0; k < 6; k++) punkte.push([0.9 + k * 1.1 + (r % 2) * 0.4 + j() * 2, 0.75 + r * 0.98 + j()]);
  } else {
    const plaetze: [number, number][] = [[1, 1], [4.1, 1.9], [6.6, 0.9], [2.3, 3.6], [5.6, 4.2], [1.1, 6], [3.9, 6.3], [6.8, 5.8], [7, 3]];
    for (const [x, y] of sample(rng, plaetze, pick(rng, [6, 7, 8]))) punkte.push([x + j(), y + j()]);
  }
  return {
    t: "sketch", width: 8, height: 7.4, alt: name,
    items: [
      { k: "poly", open: true, points: [[0.2, 7.2], [0.2, 0.1], [7.8, 0.1], [7.8, 7.2]] },
      ...punkte.map((center) => ({ k: "circle" as const, center, r: 0.45, fill: true })),
    ],
  } as Content;
}

/** Stufe 2: warum die Temperatur beim Übergang gleich bleibt, als Ursachenkette */
const TEILCHEN_KETTEN: { szene: string; glieder: string[] }[] = [
  { szene: "Eis von 0 °C schmilzt in einem Topf auf der Herdplatte.", glieder: ["Die Herdplatte überträgt Energie auf das Eis.", "Die Energie löst Teilchen von ihren festen Plätzen.", "Die Teilchen werden dabei im Mittel nicht schneller.", "Das Thermometer zeigt weiter 0 °C."] },
  { szene: "Wasser siedet bei 100 °C in einem offenen Topf.", glieder: ["Die Herdplatte überträgt weiter Energie auf das Wasser.", "Die Energie trennt Teilchen ganz voneinander.", "Die Teilchen werden dabei im Mittel nicht schneller.", "Das Thermometer zeigt weiter 100 °C."] },
  { szene: "Kerzenwachs schmilzt und wird dabei nicht wärmer.", glieder: ["Die Flamme überträgt Energie auf das feste Wachs.", "Die Energie lockert den festen Verband der Teilchen.", "Die mittlere Bewegung der Teilchen wächst dabei nicht.", "Die Temperatur des Wachses bleibt gleich."] },
  { szene: "Festes Zinn schmilzt beim Löten.", glieder: ["Der Lötkolben überträgt Energie auf das Zinn.", "Die Energie löst die Teilchen von ihren Plätzen.", "Für schnellere Teilchen bleibt dabei nichts übrig.", "Das Zinn behält seine Temperatur, bis es flüssig ist."] },
  { szene: "Alkohol siedet in einem Glaskolben im Wasserbad.", glieder: ["Das heißere Wasserbad überträgt Energie auf den Alkohol.", "Die Energie trennt Teilchen aus der Flüssigkeit.", "Die mittlere Bewegung der Teilchen nimmt nicht zu.", "Die Temperatur des Alkohols bleibt gleich."] },
];

function phasenTeilchenmodell(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const reihenfolge = shuffled(rng, ["fest", "flüssig", "gasförmig"] as const);
    const namen = reihenfolge.map((_, i) => `Bild ${i + 1}`);
    const bilder = reihenfolge.map((z, i) => teilchenBild(z, rng, `Teilchenbild ${i + 1}`));
    const rechts = shuffled(rng, ["fest", "flüssig", "gasförmig"] as const);
    const k = koerbe(rng, ["fest", "flüssig", "gasförmig"], TEILCHEN_ZUSTAND, 6);
    const zuordnung = {
      t: "match", left: namen, leftCards: bilder, right: rechts, answer: reihenfolge.map((z) => rechts.indexOf(z)),
      mistakes: reihenfolge.flatMap((z, left) => rechts.flatMap((r, right) => (r === z ? [] : [{ left, right, message: "Schau auf die Abstände und auf die Ordnung der Teilchen." }]))),
    } as Content;
    return {
      intro: [],
      steps: [
        schritt("Welches Teilchenbild zeigt welchen Zustand?", [zuordnung], "Wie weit sind die Teilchen voneinander entfernt, und liegen sie geordnet?",
          "Fest: dicht und geordnet. Flüssig: dicht, aber ungeordnet. Gasförmig: weit auseinander."),
        schritt("Zu welchem Zustand passt jede Beschreibung?", [k], "Wie nah sind die Teilchen beieinander, und können sie ihren Platz wechseln?",
          "Fest: feste Plätze, dicht und geordnet. Flüssig: dicht, aber beweglich. Gasförmig: weit auseinander und frei."),
      ],
      context: `phasen-teilchen 1 ${reihenfolge.join("")} ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const kette = pick(rng, TEILCHEN_KETTEN);
    const frage = pick(rng, PHASEN_TEILCHEN[2]);
    return {
      intro: [],
      steps: [
        schritt(`${kette.szene} Ordne die Erklärung.`, [ordnen(rng, kette.glieder, "von der Ursache zur Folge")], "Was passiert zuerst? Wohin geht die Energie, und was folgt daraus für die Temperatur?", kette.glieder.join(" ")),
        schritt(frage.frage, [wahl(rng, frage.richtig, frage.falsch as never)], frage.hint!, frage.erklaerung),
      ],
      context: `phasen-teilchen 2 ${TEILCHEN_KETTEN.indexOf(kette)} ${frage.frage.slice(0, 30)}`,
    };
  }
  return fragen(PHASEN_TEILCHEN[level], rng, 2);
}

/** phasen-diagramm-lesen (Katalog 1.7): Temperaturverlauf mit zwei Phasenübergängen, beim Erwärmen oder Abkühlen.
 *  Stufe 1 Übergangstemperatur ablesen und Zustand nennen, Stufe 2 Werte verknüpfen und Abschnitte deuten, Stufe 3 Diagramm über der Zeit selbst zeichnen */
interface Kurve { stoff: string; ts: number; tb: number; ab: boolean; t: number[] }
/** Stoffe mit Schmelz- und Siedetemperatur; die unbekannten Stoffe haben glatte Werte, damit sie ablesbar sind */
function phasenKurve(rng: Rng): Kurve {
  const wasser = rng() < 0.2;
  const ts = wasser ? 0 : pick(rng, [-30, -20, -10, 10, 20, 30, 40, 50, 60, 80]);
  const tb = wasser ? 100 : ts + pick(rng, [50, 60, 70, 80, 90, 100, 110]);
  const ab = rng() < 0.5;
  const auf = [ts - 20, ts, ts, tb, tb, tb + 20];
  return { stoff: wasser ? "Wasser" : "ein unbekannter Stoff", ts, tb, ab, t: ab ? [...auf].reverse() : auf };
}
const X_SCHEMA = [0, 1.5, 3.5, 5.5, 8.5, 10];
const tFenster = (k: Kurve) => ({ yMin: Math.floor((k.ts - 30) / 20) * 20, yMax: Math.ceil((k.tb + 50) / 20) * 20 });
function phasenBild(k: Kurve): Content {
  const { yMin, yMax } = tFenster(k);
  const band = yMax - 20;
  return {
    t: "coord", xMin: 0, xMax: 10, xStep: 0.5, xLabelEvery: 1, yMin, yMax, yStep: 10, yLabelEvery: 20,
    xLabel: "$E$", yLabel: "$T$ in °C", xTicks: [],
    polygons: [0, 1, 2, 3, 4].map((i) => ({ points: [[X_SCHEMA[i]!, band], [X_SCHEMA[i + 1]!, band], [X_SCHEMA[i + 1]!, yMax], [X_SCHEMA[i]!, yMax]] as [number, number][], label: String(i + 1), fill: i % 2 === 0 })),
    vlines: X_SCHEMA.slice(1, 5).map((x) => ({ x, top: band })),
    lines: [{ points: X_SCHEMA.map((x, i) => [x, k.t[i]!] as [number, number]) }],
  } as unknown as Content;
}
/** Vorgänge und Zustände je Abschnitt (Index 0 bis 4) */
const vorgang = (k: Kurve) => (k.ab ? ["Abkühlen", "Kondensieren", "Abkühlen", "Erstarren", "Abkühlen"] : ["Erwärmen", "Schmelzen", "Erwärmen", "Sieden", "Erwärmen"]);
const zustand = (k: Kurve) => {
  const auf = ["fest", "fest und flüssig", "flüssig", "flüssig und gasförmig", "gasförmig"];
  return k.ab ? [...auf].reverse() : auf;
};
const ZUSTAENDE = ["fest", "flüssig", "gasförmig", "fest und flüssig", "flüssig und gasförmig"];
const phasenText = (k: Kurve) => `${cap(k.stoff)} wird ${k.ab ? "abgekühlt" : "erwärmt"}. Das Diagramm zeigt die Temperatur über der ${k.ab ? "abgegebenen" : "zugeführten"} Energie $E$, die Achse ist nicht maßstäblich.`;

function phasenDiagrammLesen(level: Level, rng: Rng): Gen {
  const k = phasenKurve(rng);
  const namen = k.ab ? { unten: "Erstarrungstemperatur", oben: "Kondensationstemperatur" } : { unten: "Schmelztemperatur", oben: "Siedetemperatur" };
  if (level === 1) {
    const oben = rng() < 0.5;
    const wert = oben ? k.tb : k.ts;
    const i = pick(rng, [0, 1, 2, 3, 4]);
    return {
      intro: [{ t: "text", parts: [phasenText(k)] }, phasenBild(k)],
      steps: [
        schritt(`Lies ab: Wie groß ist die ${oben ? namen.oben : namen.unten}?`, [zahlFeld(wert, "°C", { label: "$T =$", tolerance: 4, ...(k.ts !== 0 || oben ? { fehler: [{ wert: oben ? k.ts : k.tb, frage: "Du hast den anderen waagerechten Abschnitt gelesen. Liegt dein Übergang bei der höheren oder der tieferen Temperatur?" }] } : {}) })],
          "Bei einem Phasenübergang bleibt die Temperatur gleich. Es gibt zwei solche Abschnitte: Welcher liegt höher?", `Der ${oben ? "obere" : "untere"} waagerechte Abschnitt liegt bei ${wert} °C.`),
        schritt(`In welchem Zustand ist der Stoff in Abschnitt ${i + 1}?`, [wahl(rng, zustand(k)[i]!, sample(rng, ZUSTAENDE.filter((z) => z !== zustand(k)[i]), 3).map((z) => WG(z, `Liegt Abschnitt ${i + 1} unter, über oder genau bei einer Übergangstemperatur?`)))],
          "Unter der tieferen Übergangstemperatur ist der Stoff fest, über der höheren gasförmig. Was gilt auf einem waagerechten Abschnitt?", `Abschnitt ${i + 1}: ${zustand(k)[i]}.`),
      ],
      context: `phasen-diagramm 1 ${k.ts} ${k.tb} ${k.ab} ${oben} ${i}`,
    };
  }
  if (level === 2) {
    const fl = k.tb - k.ts;
    const plateau = pick(rng, [1, 3]);
    const andere = pick(rng, [0, 2, 4]);
    const sel = (richtig: string, falsch: string[], frage: string) => selectGap(rng, richtig, falsch.map((f) => WG(f, frage)));
    const v = vorgang(k)[plateau]!;
    return {
      intro: [{ t: "text", parts: [phasenText(k)] }, phasenBild(k)],
      steps: [
        schritt("Wie viele Kelvin liegen zwischen den beiden Übergangstemperaturen?", [zahlFeld(fl, "K", { label: "$\\Delta T =$", tolerance: 4, fehler: [{ wert: k.tb, frage: "Du hast nur eine Temperatur gelesen. Wie weit liegt die andere davon entfernt?" }].filter((f) => Math.abs(f.wert - fl) > 8) })],
          "Lies die beiden Temperaturen der waagerechten Abschnitte ab. Was liegt dazwischen?", `Von ${k.ts} °C bis ${k.tb} °C sind es ${fl} K.`),
        schritt("Deute die Abschnitte.", [
          { t: "text", parts: [`In Abschnitt ${plateau + 1} findet das `, sel(v, ["Schmelzen", "Erstarren", "Sieden", "Kondensieren"].filter((x) => x !== v), "Wird der Stoff erwärmt oder abgekühlt, und bei welcher der beiden Temperaturen liegt der Abschnitt?"), " statt."] },
          { t: "text", parts: [`In Abschnitt ${andere + 1} ist der Stoff `, sel(zustand(k)[andere]!, ["fest", "flüssig", "gasförmig"].filter((x) => x !== zustand(k)[andere]), "Liegt der Abschnitt unter, zwischen oder über den beiden Übergangstemperaturen?"), "."] },
        ], "Wird Energie zugeführt oder abgegeben? Bei welcher Temperatur liegt der Abschnitt?", `Abschnitt ${plateau + 1}: ${v}. Abschnitt ${andere + 1}: ${zustand(k)[andere]}.`),
      ],
      context: `phasen-diagramm 2 ${k.ts} ${k.tb} ${k.ab} ${plateau} ${andere}`,
    };
  }
  // Stufe 3: Diagramm über der Zeit zeichnen (Anfasser an festen Zeiten, das Kind bestimmt die Höhen)
  const d = [pick(rng, [1, 2, 3]), pick(rng, [2, 3, 4]), pick(rng, [2, 3]), pick(rng, [3, 4, 5]), pick(rng, [1, 2])];
  const zeiten = d.reduce<number[]>((a, x) => [...a, a[a.length - 1]! + x], [0]);
  const pts = zeiten.map((x, i) => [x, k.t[i]!] as [number, number]);
  const ereignisse = k.ab
    ? [`gasförmig, ${k.t[0]} °C`, `beginnt zu kondensieren (${k.tb} °C)`, "ist ganz flüssig", `beginnt zu erstarren (${k.ts} °C)`, "ist ganz fest", `Ende, ${k.t[5]} °C`]
    : [`fest, ${k.t[0]} °C`, `beginnt zu schmelzen (${k.ts} °C)`, "ist ganz flüssig", `beginnt zu sieden (${k.tb} °C)`, "ist ganz gasförmig", `Ende, ${k.t[5]} °C`];
  const { yMin, yMax } = tFenster(k);
  const gap = {
    gap: "curve", kind: "poly", answer: { pts }, xs: zeiten, points: pts, linear: "verbunden", tolerance: 2.5, snap: 1, snapY: 10,
  } as const;
  const bild = { t: "coord", xMin: 0, xMax: zeiten[5]! + 1, xStep: 1, xLabelEvery: 2, yMin, yMax, yStep: 10, yLabelEvery: 20, xLabel: "$t$ in min", yLabel: "$T$ in °C", draw: [gap] } as unknown as Content;
  const grund = WG("Das Gerät ist in dieser Zeit ausgeschaltet.", "Es arbeitet die ganze Zeit. Wofür wird die Energie gebraucht?");
  return {
    intro: [
      { t: "text", parts: [`${cap(k.stoff)} wird gleichmäßig ${k.ab ? "gekühlt" : "geheizt"}. Zeichne das Temperatur-Zeit-Diagramm.`] },
      tabelle(["Zeit in min", "Stoff"], zeiten.map((t, i) => [[String(t)], [ereignisse[i]!]]), true),
    ],
    steps: [
      schritt("Setze an jeder Zeit den Punkt auf die passende Temperatur.", [bild], "Wie verhält sich die Temperatur, während ein Stoff seinen Zustand ändert?",
        `Die Punkte liegen bei ${pts.map(([x, y]) => `(${x} | ${y})`).join(", ")}. Während eines Übergangs verläuft der Graph waagerecht.`),
      schritt(`Warum ändert sich die Temperatur beim ${k.ab ? "Erstarren" : "Schmelzen"} nicht?`, [wahl(rng, k.ab ? "Beim Ordnen wird Energie frei." : "Die Energie löst Teilchen voneinander.", [
        grund,
        k.ab
          ? WG("Die Teilchen stehen dabei völlig still.", "Auch in einem festen Stoff schwingen die Teilchen. Was geschieht beim Ordnen?")
          : WG("Die Teilchen werden dabei größer.", "Die Teilchen selbst ändern sich nicht. Was geschieht mit ihrem Verband?"),
      ])], "Was geschieht mit den Teilchen während des Übergangs?", k.ab ? "Die Teilchen binden sich an feste Plätze. Dabei wird Energie frei, sie ersetzt die abgegebene." : "Die Energie wird gebraucht, um die Teilchen von ihren Plätzen zu lösen."),
    ],
    context: `phasen-diagramm 3 ${k.ts} ${k.tb} ${k.ab} ${d.join("")}`,
  };
}

/** phasen-bilanz Stufe 3: Endzustand qualitativ vorhersagen */
const PHASEN_BILANZ_L3: Frage[] = [
  { frage: "Ein kleiner Eiswürfel kommt in ein großes Glas warmen Tee. Was ist am wahrscheinlichsten?", richtig: "Das Eis schmilzt, der Tee wird etwas kühler.", falsch: [WG("Der Tee gefriert, das Eis wird größer.", "Der Tee hat viel mehr innere Energie als der kleine Eiswürfel. Kann er gefrieren?"), WG("Das Eis bleibt fest, der Tee wird eiskalt.", "Der Tee gibt Energie an das Eis ab. Reicht sie für einen kleinen Würfel?")], hint: "Wie viel Energie kann der viele warme Tee abgeben, und wie viel braucht ein kleiner Würfel zum Schmelzen?", erklaerung: "Der viele warme Tee gibt genug Energie ab, um das Eis ganz zu schmelzen. Er kühlt dabei nur wenig ab." },
  { frage: "Viele Eiswürfel kommen in wenig lauwarmes Wasser. Was ist am wahrscheinlichsten?", richtig: "Es bleibt Eis übrig, das Wasser hat 0 °C.", falsch: [WG("Alles Eis schmilzt, das Wasser bleibt lauwarm.", "Wenig Wasser kann nur wenig Energie abgeben. Reicht das für viel Eis?"), WG("Das Wasser wird wärmer.", "Das Wasser gibt Energie an das Eis ab. Kann es dabei wärmer werden?")], hint: "Reicht die Energie des wenigen Wassers, um viel Eis zu schmelzen?", erklaerung: "Das wenige Wasser kühlt auf 0 °C ab, bevor alles Eis geschmolzen ist. Eis und Wasser bleiben bei 0 °C." },
  { frage: "Ein Kühlakku aus dem Gefrierfach liegt in einer Kühltasche mit warmen Getränken. Was geschieht?", richtig: "Die Getränke geben Energie an den Akku ab.", falsch: [WG("Der Akku gibt Kälte an die Getränke ab.", "Kälte ist keine Größe der Physik. In welche Richtung fließt Energie?"), WG("Der Akku nimmt keine Energie auf.", "Der Akku ist kälter als die Getränke. Was geschieht dann?")], hint: "Welcher Körper ist wärmer? In welche Richtung fließt die Energie?", erklaerung: "Die wärmeren Getränke geben Energie an den kalten Akku ab. Der Akku taut, die Getränke kühlen ab." },
  { frage: "Eis von −10 °C kommt in genauso viel Wasser von 1 °C. Was ist am wahrscheinlichsten?", richtig: "Kein Eis schmilzt, alles hat dann etwa 0 °C.", falsch: [WG("Das Eis schmilzt ganz, das Wasser bleibt bei 1 °C.", "Das Wasser hat nur wenig mehr als 0 °C. Kann es viel Energie abgeben?"), WG("Das Wasser wird wärmer als 1 °C.", "Das Wasser gibt Energie ab. Kann es dabei wärmer werden?")], hint: "Wie viel Energie kann Wasser von 1 °C abgeben, bevor es selbst 0 °C hat?", erklaerung: "Das Wasser hat kaum Energie abzugeben. Es kühlt auf 0 °C ab, ein Teil gefriert sogar. Am Ende ist alles etwa 0 °C." },
  { frage: "Ein Eiswürfel liegt in einem Glas Wasser von 0 °C in einem 0 °C kalten Raum. Was geschieht?", richtig: "Fast nichts, kein Unterschied.", falsch: [WG("Das Eis schmilzt schnell.", "Zum Schmelzen braucht das Eis Energie. Gibt es einen wärmeren Körper in der Nähe?"), WG("Das Wasser gefriert schnell.", "Zum Gefrieren muss das Wasser Energie abgeben. Gibt es einen kälteren Körper in der Nähe?")], hint: "Gibt es einen Temperaturunterschied, der Energie fließen lässt?", erklaerung: "Alles hat 0 °C. Ohne Temperaturunterschied fließt keine Energie, Eis und Wasser bleiben, wie sie sind." },
  { frage: "Eine heiße Pfanne wird mit etwas kaltem Wasser abgelöscht. Was ist am wahrscheinlichsten?", richtig: "Das Wasser verdampft, die Pfanne kühlt ab.", falsch: [WG("Die Pfanne wird durch das Wasser heißer.", "Die Pfanne gibt Energie an das Wasser ab. Kann sie dabei heißer werden?"), WG("Das Wasser gefriert auf der heißen Pfanne.", "Die Pfanne ist heiß. In welche Richtung fließt Energie?")], hint: "Welcher Körper gibt Energie ab, welcher nimmt sie auf? Was geschieht mit wenig Wasser auf einer heißen Fläche?", erklaerung: "Die heiße Pfanne gibt Energie an das Wasser ab. Das Wasser verdampft zischend, die Pfanne kühlt ab." },
  { frage: "Eine Flasche Wasser wird für kurze Zeit ins Gefrierfach gelegt. Was ist am wahrscheinlichsten?", richtig: "Sie kühlt ab, gefriert aber nicht ganz.", falsch: [WG("Sie ist sofort ganz zu Eis gefroren.", "Zum Gefrieren muss viel Energie abgegeben werden. Reicht dafür kurze Zeit?"), WG("Sie wird im Gefrierfach wärmer.", "Das Gefrierfach ist kälter. In welche Richtung fließt Energie?")], hint: "Wie viel Energie muss das Wasser abgeben, bis es ganz gefroren ist?", erklaerung: "Das Wasser gibt Energie ab und kühlt ab. Bis es ganz gefroren ist, muss es noch viel mehr Energie abgeben." },
  { frage: "Gleich viel Eis von 0 °C und Wasser von 80 °C werden gemischt. Was ist am wahrscheinlichsten?", richtig: "Alles Eis schmilzt, das Wasser hat etwa 0 °C.", falsch: [WG("Die Mischung hat dann etwa 40 °C.", "Das Eis muss erst schmelzen und braucht dafür viel Energie. Bleibt dann genug für 40 °C?"), WG("Das Eis bleibt ganz fest und kalt.", "Das heiße Wasser gibt viel Energie ab. Bleibt das Eis dann fest?")], hint: "Wie viel Energie braucht das Schmelzen, bevor sich das Schmelzwasser erwärmen kann?", erklaerung: "Das Schmelzen braucht etwa so viel Energie, wie das Wasser beim Abkühlen von 80 °C auf 0 °C abgibt. Am Ende ist alles Wasser bei etwa 0 °C." },
];

/** Stufe 1: zwei Körper, Aussagen zuordnen (korb 0 = der Körper, der Energie aufnimmt) */
const BILANZ_PAARE = [
  { text: "Ein Eiswürfel liegt in einem Glas mit warmem Saft.", namen: ["Eiswürfel", "Saft"], mehr: ["schmilzt", "kühlt ab"] },
  { text: "Ein Kühlakku aus dem Gefrierfach liegt zwischen warmen Getränken.", namen: ["Kühlakku", "Getränke"], mehr: ["taut auf", "werden kälter"] },
  { text: "Heißer Wasserdampf trifft auf eine kalte Fensterscheibe.", namen: ["Scheibe", "Dampf"], mehr: ["wird wärmer", "wird flüssig"] },
  { text: "Flüssiges Wachs tropft auf einen kalten Teller.", namen: ["Teller", "Wachs"], mehr: ["wird wärmer", "erstarrt"] },
  { text: "Eine Hand hält eine Kugel Schnee.", namen: ["Schnee", "Hand"], mehr: ["schmilzt", "fühlt sich kalt an"] },
];
const BILANZ_SCHMELZ = [
  { text: "Ein Eiswürfel von 0 °C schmilzt in einem Saftglas.", ab: "der Saft", auf: "der Eiswürfel" },
  { text: "Mehrere Eiswürfel von 0 °C schmelzen in einer Limonade.", ab: "die Limonade", auf: "das Eis" },
  { text: "Ein Kühlbeutel mit Eis von 0 °C liegt auf einem warmen Knie.", ab: "das Knie", auf: "das Eis" },
  { text: "Schnee von 0 °C schmilzt in einem warmen Topf.", ab: "der Topf", auf: "der Schnee" },
  { text: "Ein Eisblock von 0 °C kühlt die Luft in einer Kühltasche.", ab: "die Luft", auf: "der Eisblock" },
];

function phasenBilanz(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = pick(rng, BILANZ_PAARE);
    const k = koerbe(rng, p.namen, [
      { text: "nimmt Energie auf", korb: 0 }, { text: "gibt Energie ab", korb: 1 },
      { text: p.mehr[0]!, korb: 0 }, { text: p.mehr[1]!, korb: 1 },
      { text: "innere Energie nimmt zu", korb: 0 }, { text: "innere Energie nimmt ab", korb: 1 },
      { text: "hat am Anfang die niedrigere Temperatur", korb: 0 }, { text: "hat am Anfang die höhere Temperatur", korb: 1 },
    ], 6);
    return {
      intro: [{ t: "text", parts: [p.text] }],
      steps: [schritt("Ordne jede Aussage dem passenden Körper zu.", [k], "Welcher Körper ist wärmer? In welche Richtung fließt dann die Energie?", `Der wärmere Körper (${p.namen[1]}) gibt Energie ab. Der kältere (${p.namen[0]}) nimmt sie auf.`)],
      context: `phasen-bilanz 1 ${p.namen.join("-")} ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const s = pick(rng, BILANZ_SCHMELZ);
    const g = pick(rng, [20, 30, 40, 50, 60, 80, 100]), T = pick(rng, [5, 8, 10, 12, 15]);
    const E1 = rund((334 * g) / 1000, 3), E2 = rund((4.19 * g * T) / 1000, 2), ges = rund(E1 + E2, 3);
    const feld = (wert: number) => zahlGap(wert, { decimal: true, tolerance: Math.max(0.11, Number((wert * 0.01).toPrecision(2))) });
    return {
      intro: [{ t: "text", parts: [`${s.text} Geschmolzen werden ${zahl(g)} g, das Schmelzwasser hat am Ende ${zahl(T)} °C. Zum Schmelzen von 1 g Eis braucht man 334 J, für 1 g Wasser und 1 K braucht man 4,19 J.`] }],
      steps: [
        schritt("Berechne beide Posten der Bilanz.", [tabelle(["Vorgang", "Energie in kJ"], [
          [["Schmelzen"], [feld(E1)]],
          [["Erwärmen des Schmelzwassers"], [feld(E2)]],
        ], true)], "Für das Schmelzen zählt die Masse, für das Erwärmen auch die Temperaturänderung. Achte auf J und kJ.",
          `Schmelzen: $${zahl(g)} \\cdot 334\\,\\mathsf{J} = ${zahl(E1, 4)}\\,\\mathsf{kJ}$\nErwärmen: $${zahl(g)} \\cdot ${zahl(T)} \\cdot 4{,}19\\,\\mathsf{J} = ${zahl(E2)}\\,\\mathsf{kJ}$`),
        schritt(`Wie viel Energie gibt ${s.ab} insgesamt ab?`, [zahlFeld(ges, "kJ", { label: "$E =$", tolerance: Math.max(0.21, Number((ges * 0.01).toPrecision(2))), fehler: [{ wert: E1, frage: "Nach dem Schmelzen wird das Schmelzwasser noch wärmer. Wer liefert diese Energie?" }] })],
          "Alles, was aufgenommen wird, muss abgegeben werden. Welche Posten werden aufgenommen?", `$${zahl(E1, 4)}\\,\\mathsf{kJ} + ${zahl(E2)}\\,\\mathsf{kJ} = ${zahl(ges, 4)}\\,\\mathsf{kJ}$`),
      ],
      context: `phasen-bilanz 2 ${s.ab} ${g} ${T}`,
    };
  }
  return fragen(PHASEN_BILANZ_L3, rng, 2);
}

// ---------------------------------------------------------------------------
// 1.8 Konvektion, Wärmeleitung und Strahlung

/** waermestrom-richtung (Katalog 1.8): Stufe 1 Richtung angeben, Stufe 2 Endzustand (gleiche Temperatur), Stufe 3 Gegenbeispiele (Kühlschrank, Wärmepumpe) */
const WÄRMESTROM: Record<Level, Frage[]> = {
  1: [
    { frage: "Ein heißer Löffel liegt in kaltem Wasser. In welche Richtung fließt Energie?", richtig: "Vom Löffel ins Wasser.", falsch: [WG("Vom Wasser in den Löffel.", "Welcher Körper ist wärmer? Fließt Energie von allein vom Kalten zum Warmen?"), WG("Gar nicht, beide bleiben, wie sie sind.", "Es gibt einen Temperaturunterschied. Was folgt daraus?")], hint: "Welcher Körper ist wärmer?", erklaerung: "Energie fließt von allein vom wärmeren Löffel zum kälteren Wasser." },
    { frage: "Eine kalte Hand berührt eine warme Tasse. In welche Richtung fließt Energie?", richtig: "Von der Tasse in die Hand.", falsch: [WG("Von der Hand in die Tasse.", "Welcher Körper ist wärmer? In welche Richtung fließt Energie von allein?"), WG("Kälte fließt in die Tasse.", "Kälte ist keine Größe, die fließt. Was fließt von der Tasse zur Hand?")], hint: "Welcher Körper ist wärmer?", erklaerung: "Die wärmere Tasse überträgt Energie auf die kältere Hand." },
    { frage: "Ein Eiswürfel liegt in der Hand. In welche Richtung fließt Energie?", richtig: "Von der Hand zum Eis.", falsch: [WG("Vom Eis zur Hand.", "Das Eis ist kälter als die Hand. In welche Richtung fließt Energie von allein?"), WG("Kälte fließt vom Eis in die Hand.", "Kälte ist keine Größe, die fließt. Was fließt wirklich, und wohin?")], hint: "Welcher Körper ist wärmer?", erklaerung: "Die wärmere Hand überträgt Energie auf das kältere Eis. Das Eis schmilzt, die Hand kühlt ab." },
    { frage: "Im Winter ist das Zimmer warm, draußen ist es kalt. Wohin fließt Energie durch das Fenster?", richtig: "Von innen nach außen.", falsch: [WG("Von außen nach innen.", "Wo ist es wärmer? In welche Richtung fließt Energie von allein?"), WG("Kälte fließt von außen herein.", "Kälte ist keine Größe, die fließt. Was fließt wirklich, und wohin?")], hint: "Wo ist es wärmer, drinnen oder draußen?", erklaerung: "Energie fließt vom warmen Zimmer zur kalten Außenluft." },
    { frage: "Eine Flasche Saft aus dem Kühlschrank steht in der warmen Küche. Wohin fließt Energie?", richtig: "Von der Luft in den Saft.", falsch: [WG("Vom Saft in die Luft.", "Was ist wärmer, der Saft oder die Küchenluft? In welche Richtung fließt Energie?"), WG("Gar nicht, die Flasche ist zu.", "Auch durch das Glas wird Energie übertragen. In welche Richtung?")], hint: "Was ist wärmer, die Luft oder der Saft?", erklaerung: "Die wärmere Küchenluft überträgt Energie auf den kalten Saft. Er wird langsam wärmer." },
    { frage: "Kann Energie von allein von einem kalten zu einem warmen Körper fließen?", richtig: "Nein, nur vom Warmen zum Kalten.", falsch: [WG("Ja, das passiert ständig.", "Hast du schon erlebt, dass heißer Tee in kalter Luft noch heißer wird?"), WG("Ja, wenn der kalte Körper größer ist.", "Auch ein großer kalter See erwärmt keinen heißen Stein. In welche Richtung fließt Energie?")], hint: "Wird heißer Tee in kalter Luft von allein noch heißer?", erklaerung: "Von allein fließt Energie nur vom wärmeren zum kälteren Körper." },
    { frage: "Ein Thermometer mit 20 °C wird in heißes Wasser gestellt. Was geschieht zuerst?", richtig: "Das Wasser gibt Energie ans Thermometer ab.", falsch: [WG("Das Thermometer gibt Energie ans Wasser ab.", "Was ist wärmer, das Thermometer oder das Wasser?"), WG("Das Thermometer zeigt sofort ohne Energiefluss an.", "Damit es steigen kann, muss das Thermometer wärmer werden. Woher bekommt es Energie?")], hint: "Damit die Anzeige steigt, muss das Thermometer wärmer werden. Woher kommt die Energie?", erklaerung: "Das heiße Wasser überträgt Energie auf das kältere Thermometer. Dadurch steigt die Anzeige." },
    { frage: "Eine heiße Pizza liegt auf einem kalten Teller. Wohin fließt Energie?", richtig: "Von der Pizza in den Teller.", falsch: [WG("Vom Teller in die Pizza.", "Was ist wärmer, die Pizza oder der Teller?"), WG("Kälte fließt vom Teller in die Pizza.", "Kälte ist keine Größe, die fließt. Was fließt wirklich, und wohin?")], hint: "Was ist wärmer?", erklaerung: "Die heiße Pizza überträgt Energie auf den kalten Teller. Der Teller wird warm, die Pizza kühlt ab." },
  ],
  2: [
    { frage: "Ein heißer Stein liegt lange in kaltem Wasser. Wann hört der Energiefluss auf?", richtig: "Wenn beide gleich warm sind.", falsch: [WG("Wenn der Stein ganz kalt ist.", "Kann der Stein kälter werden als das Wasser, in dem er liegt?"), WG("Er hört nie auf.", "Solange ein Temperaturunterschied besteht, fließt Energie. Was ist, wenn er verschwunden ist?")], hint: "Was treibt den Energiefluss an?", erklaerung: "Energie fließt, bis Stein und Wasser dieselbe Temperatur haben. Dann gibt es keinen Unterschied mehr." },
    { frage: "Ein Becher Tee kühlt auf dem Tisch ab. Auf welche Temperatur kühlt er höchstens ab?", richtig: "Auf die Raumtemperatur.", falsch: [WG("Auf 0 °C.", "Die Luft im Raum hat etwa 20 °C. Kann der Tee von allein kälter werden?"), WG("Auf die halbe Anfangstemperatur.", "Wann hört der Energiefluss zur Luft auf?")], hint: "Wann hört der Energiefluss vom Tee zur Luft auf?", erklaerung: "Der Tee gibt Energie ab, bis er so warm ist wie die Raumluft. Kälter wird er von allein nicht." },
    { frage: "Kaltes Wasser (10 °C) und warmes Wasser (50 °C) werden gemischt. Welche Temperatur ist danach möglich?", richtig: "Eine zwischen 10 °C und 50 °C.", falsch: [WG("60 °C.", "Kann die Mischung wärmer werden als das wärmste Wasser darin?"), WG("5 °C.", "Kann die Mischung kälter werden als das kälteste Wasser darin?")], hint: "Kann die Mischung wärmer als 50 °C oder kälter als 10 °C werden?", erklaerung: "Das warme Wasser gibt Energie an das kalte ab. Die Mischtemperatur liegt dazwischen." },
    { frage: "Ein kalter Löffel liegt lange in heißem Tee. Was gilt am Ende?", richtig: "Löffel und Tee sind gleich warm.", falsch: [WG("Der Löffel ist heißer als der Tee.", "Kann der Löffel von allein heißer werden als der Tee?"), WG("Der Löffel bleibt kalt.", "Der Tee gibt Energie an den Löffel ab. Bleibt er dann kalt?")], hint: "Wann hört der Energiefluss auf?", erklaerung: "Am Ende haben Löffel und Tee dieselbe Temperatur." },
    { frage: "Zwei gleich große Kupferwürfel von 20 °C und 80 °C berühren sich lange. Welche Temperatur haben sie am Ende?", richtig: "Beide etwa 50 °C.", falsch: [WG("Beide 80 °C.", "Der kalte Würfel nimmt Energie auf, der warme gibt ab. Kann der warme dann 80 °C behalten?"), WG("Beide 20 °C.", "Der warme Würfel gibt Energie ab, der kalte nimmt sie auf. Kann der kalte dann 20 °C behalten?")], hint: "Gleicher Stoff, gleiche Masse: Wie verteilt sich die Energie?", erklaerung: "Gleicher Stoff, gleiche Masse: Der warme gibt so viel ab, wie der kalte aufnimmt. Beide enden bei 50 °C." },
    { frage: "Warum ist ein Getränk, das lange auf dem Tisch steht, so warm wie das Zimmer?", richtig: "Es hat mit der Luft Energie ausgetauscht.", falsch: [WG("Getränke erzeugen Wärme.", "Ein Getränk hat keine Energiequelle. Woher kommt die Energie?"), WG("Die Luft gibt Kälte ab.", "Kälte ist keine Größe der Physik. Was ist zwischen Getränk und Luft geschehen?")], hint: "Was geschieht zwischen Getränk und Luft, solange sie verschieden warm sind?", erklaerung: "Das Getränk tauscht so lange Energie mit der Luft aus, bis beide gleich warm sind." },
    { frage: "Ein heißes Bügeleisen wird ausgeschaltet. Was geschieht?", richtig: "Es kühlt bis auf Raumtemperatur ab.", falsch: [WG("Es kühlt bis auf 0 °C ab.", "Die Luft im Raum hat etwa 20 °C. Kann das Bügeleisen von allein kälter werden?"), WG("Es bleibt heiß.", "Das Bügeleisen ist heißer als die Luft. Was geschieht dann mit der Energie?")], hint: "Wann hört der Energiefluss vom Bügeleisen zur Luft auf?", erklaerung: "Das Bügeleisen gibt Energie an die Luft ab, bis es Raumtemperatur hat." },
    { frage: "Ein Stück Butter aus dem Kühlschrank liegt im warmen Raum. Was gilt nach einigen Stunden?", richtig: "Es hat Raumtemperatur.", falsch: [WG("Es ist kälter als vorher.", "Die Luft ist wärmer als die Butter. In welche Richtung fließt Energie?"), WG("Es ist heißer als der Raum.", "Kann die Butter von allein wärmer werden als die Luft?")], hint: "Wann hört der Energiefluss zwischen Luft und Butter auf?", erklaerung: "Die Butter nimmt Energie aus der Luft auf, bis sie Raumtemperatur hat." },
  ],
  3: [
    { frage: "Ein Kühlschrank macht das Innere kälter als die Küche. Verletzt das die Regel „Energie fließt nur vom Warmen zum Kalten“?", richtig: "Nein, er braucht dafür elektrische Energie.", falsch: [WG("Ja, der Kühlschrank widerlegt die Regel.", "Die Regel gilt für Vorgänge, die von allein ablaufen. Läuft der Kühlschrank von allein?"), WG("Nein, er erzeugt Kälte.", "Kälte ist keine Größe der Physik. Wodurch wird die Energie nach außen gepumpt?")], hint: "Funktioniert ein Kühlschrank ohne Stecker?", erklaerung: "Von allein fließt Energie nur vom Warmen zum Kalten. Der Kühlschrank pumpt sie mit elektrischer Energie in die andere Richtung." },
    { frage: "Warum ist die Rückseite eines Kühlschranks warm?", richtig: "Dort gibt er Energie an die Küche ab.", falsch: [WG("Weil die Kälte nach hinten fließt.", "Kälte fließt nicht. Wohin bringt der Kühlschrank die Energie aus dem Innenraum?"), WG("Weil der Motor kaputt ist.", "Das ist normal. Wohin bringt der Kühlschrank die Energie aus dem Innenraum?")], hint: "Wohin bringt der Kühlschrank die Energie aus seinem Inneren?", erklaerung: "Der Kühlschrank transportiert Energie aus dem Innenraum nach hinten und gibt sie dort an die Küche ab." },
    { frage: "Eine Wärmepumpe heizt ein Haus mit Energie aus der kalten Außenluft. Wie ist das möglich?", richtig: "Sie nutzt dafür elektrische Energie.", falsch: [WG("Kalte Luft ist eigentlich wärmer.", "Die Außenluft ist kälter als das Haus. Wie kann trotzdem Energie nach innen gelangen?"), WG("Energie fließt von allein vom Kalten zum Warmen.", "Von allein fließt Energie nur vom Warmen zum Kalten. Was braucht die Wärmepumpe also?")], hint: "Läuft eine Wärmepumpe ohne Strom?", erklaerung: "Die Wärmepumpe pumpt Energie von der kalten Außenluft ins warme Haus. Dafür braucht sie elektrische Energie." },
    { frage: "Jemand sagt: „Ein Kühlschrank zeigt, dass Energie auch von allein vom Kalten zum Warmen fließt.“ Was ist falsch?", richtig: "„Von allein“ stimmt nicht.", falsch: [WG("Nichts, das stimmt so.", "Was passiert mit dem Kühlschrank, wenn man den Stecker zieht?"), WG("Im Kühlschrank fließt gar keine Energie.", "Die Rückseite wird warm. Wohin fließt also Energie?")], hint: "Was geschieht, wenn man den Stecker des Kühlschranks zieht?", erklaerung: "Der Kühlschrank braucht elektrische Energie. Ohne Strom wird er innen langsam so warm wie die Küche." },
    { frage: "Ein Kühlschrank wird ausgesteckt, die Tür bleibt zu. Was geschieht?", richtig: "Das Innere wird langsam warm.", falsch: [WG("Das Innere wird noch kälter.", "Ohne Strom pumpt nichts mehr. In welche Richtung fließt dann Energie?"), WG("Das Innere bleibt für immer kalt.", "Die Wände dämmen, aber nicht vollständig. In welche Richtung fließt Energie?")], hint: "Ohne Strom: In welche Richtung fließt Energie von allein?", erklaerung: "Ohne Strom fließt Energie von der warmen Küche ins kalte Innere, bis beide gleich warm sind." },
    { frage: "Was braucht man, damit Energie vom Kalten zum Warmen transportiert wird?", richtig: "Zusätzliche Energie, etwa elektrische.", falsch: [WG("Nichts, das geht von allein.", "Von allein fließt Energie nur vom Warmen zum Kalten. Was braucht man für die andere Richtung?"), WG("Einen besonders kalten Körper.", "Ein kalter Körper allein pumpt keine Energie. Was braucht man?")], hint: "Wie funktionieren Kühlschrank und Wärmepumpe?", erklaerung: "Für den Transport vom Kalten zum Warmen braucht man zusätzliche Energie, etwa elektrische wie beim Kühlschrank." },
    { frage: "Eine Klimaanlage kühlt ein Zimmer im Sommer. Wohin bringt sie die Energie aus dem Zimmer?", richtig: "Nach draußen in die wärmere Luft.", falsch: [WG("Sie vernichtet die Energie.", "Energie wird nicht vernichtet. Wohin wird sie gebracht?"), WG("In die kalte Erde unter dem Haus, von allein.", "Die Klimaanlage arbeitet mit Strom und gibt die Energie außen ab. Wo?")], hint: "Hast du schon die warme Luft am Außengerät einer Klimaanlage gespürt?", erklaerung: "Die Klimaanlage pumpt Energie aus dem Zimmer nach draußen. Dafür braucht sie elektrische Energie." },
    { frage: "Jemand sagt: „Eine Wärmepumpe erzeugt Wärme aus dem Nichts.“ Was ist richtig?", richtig: "Sie holt Energie aus der Umgebung.", falsch: [WG("Das stimmt so.", "Energie entsteht nicht aus dem Nichts. Woher kommt sie bei der Wärmepumpe?"), WG("Sie erzeugt die ganze Energie aus Strom.", "Ein Teil kommt aus der Umgebung. Woher?")], hint: "Woher kommt die Energie, die die Wärmepumpe ins Haus bringt?", erklaerung: "Die Wärmepumpe holt Energie aus Luft, Erde oder Wasser und braucht zusätzlich elektrische Energie dafür." },
  ],
};

const ABGABE: KorbKarte[] = [
  { text: "ein heißer Löffel in kaltem Wasser", korb: 0 }, { text: "eine warme Tasse in kalten Händen", korb: 0 }, { text: "eine warme Hand, die einen Eiswürfel hält", korb: 0 },
  { text: "eine heiße Pizza auf einem kalten Teller", korb: 0 }, { text: "warme Zimmerluft an einem kalten Winterfenster", korb: 0 }, { text: "heißer Tee in kühler Zimmerluft", korb: 0 },
  { text: "kaltes Wasser, in dem ein heißer Löffel liegt", korb: 1 }, { text: "kalte Hände an einer warmen Tasse", korb: 1 }, { text: "ein Eiswürfel in einer warmen Hand", korb: 1 },
  { text: "ein kalter Teller unter einer heißen Pizza", korb: 1 }, { text: "Saft aus dem Kühlschrank in der warmen Küche", korb: 1 }, { text: "ein Thermometer (20 °C) in heißem Wasser", korb: 1 },
];
const ABGABE_FRAGE = Object.fromEntries(ABGABE.map((k) => [k.text, k.korb === 0
  ? `Ist „${k.text}“ wärmer oder kälter als das, was daneben ist? In welche Richtung fließt Energie von allein?`
  : `Womit hat „${k.text}“ Kontakt, und was davon ist wärmer? Wohin fließt Energie dann?`]));

/** Stufe 2: zwei gleiche Körper gleichen Stoffs, gleiche Masse: Endtemperatur ist der Mittelwert */
const PAARE_T = [
  { a: "zwei gleich große Kupferwürfel", einer: "Würfel" }, { a: "zwei gleich große Eisenwürfel", einer: "Würfel" }, { a: "zwei gleiche Mengen Wasser", einer: "Teil" },
] as const;
const ENDZUSTAND = () => WÄRMESTROM[2].filter((f) => !/Kupferwürfel|gemischt/.test(f.frage));

function waermestromRichtung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["gibt Energie ab", "nimmt Energie auf"], ABGABE, 4, ABGABE_FRAGE);
    return {
      intro: [{ t: "text", parts: ["Zwischen zwei verschieden warmen Körpern fließt Energie. Was tut jeweils der genannte Körper?"] }],
      steps: [schritt("Ordne zu.", [k], "Welcher der beiden Körper ist wärmer?", "Von allein fließt Energie vom wärmeren zum kälteren Körper. Der wärmere gibt Energie ab, der kältere nimmt sie auf.")],
      context: `waermestrom 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const p = pick(rng, PAARE_T);
    const warm = pick(rng, [60, 70, 80, 90]);
    const kalt = pick(rng, [10, 20, 30, 40]);
    const Tm = (warm + kalt) / 2;
    const zuerst = rng() < 0.5;
    const [t1, t2] = zuerst ? [warm, kalt] : [kalt, warm];
    const e = fragen(ENDZUSTAND(), rng, 1);
    return {
      intro: [{ t: "text", parts: [`${cap(p.a)} mit ${zahl(t1)} °C und ${zahl(t2)} °C werden lange zusammengebracht, die Umgebung wird nicht beachtet.`] }],
      steps: [
        schritt("Welche Temperatur haben beide am Ende?", [zahlFeld(Tm, "°C", { label: "$\\vartheta =$", tolerance: 0.5, fehler: [
          { wert: warm + kalt, frage: "Kann die Endtemperatur höher sein als die des wärmeren Körpers?" },
          { wert: warm, frage: "Der warme gibt Energie ab. Kann er seine Temperatur behalten?" },
          { wert: kalt, frage: "Der kalte nimmt Energie auf. Kann er seine Temperatur behalten?" },
        ] })], "Gleicher Stoff, gleiche Menge: Um wie viel ändert sich jeder der beiden?", `Der warme gibt so viel Energie ab, wie der kalte aufnimmt. Beide ändern sich um gleich viel und treffen sich in der Mitte: ${zahl(Tm)} °C.`),
        ...e.steps,
      ],
      context: `waermestrom 2 ${p.a} ${t1} ${t2} ${e.context}`,
    };
  }
  return fragen(WÄRMESTROM[level], rng, 2);
}

/** waermetransport-arten (Katalog 1.8): Stufe 1 einfache Vorgänge, Stufe 2 Mehrfachtransport, Stufe 3 Maßnahmen gegen einen Transport */
const WAERMETRANSPORT_L1: KorbKarte[] = [
  { text: "Warme Luft steigt über dem Heizkörper auf.", korb: 0 }, { text: "Im Wasserkocher steigt warmes Wasser nach oben.", korb: 0 }, { text: "Warme Luft vom Föhn strömt ins Haar.", korb: 0 }, { text: "Warmes Meerwasser strömt mit dem Golfstrom nach Norden.", korb: 0 },
  { text: "Der Stiel eines Löffels in heißer Suppe wird warm.", korb: 1 }, { text: "Die Herdplatte erwärmt den Topfboden.", korb: 1 }, { text: "Eine Wärmflasche wärmt die Füße.", korb: 1 }, { text: "Ein Metallstab wird am anderen Ende warm.", korb: 1 },
  { text: "Die Sonne erwärmt die Erde.", korb: 2 }, { text: "Ein Lagerfeuer wärmt das Gesicht.", korb: 2 }, { text: "Eine Rotlichtlampe wärmt die Haut.", korb: 2 }, { text: "Ein glühender Ofen wärmt von Weitem.", korb: 2 },
];
const WAERMETRANSPORT_L3: Frage[] = [
  { frage: "Eine Rettungsdecke ist innen silbern. Gegen welche Transportart schützt sie vor allem?", richtig: "Gegen Strahlung.", falsch: [WG("Gegen Konvektion.", "Die Decke ist sehr dünn. Was bewirkt die silberne Oberfläche?"), WG("Gegen Wärmeleitung.", "Die Decke ist hauchdünn und dämmt kaum. Was bewirkt die silberne Oberfläche?")], hint: "Was bewirkt eine silberne, spiegelnde Fläche?", erklaerung: "Die spiegelnde Seite wirft die Strahlung des Körpers zurück. So gibt der Körper weniger Energie ab." },
  { frage: "Hauswände werden mit Styropor gedämmt. Gegen welche Transportart wirkt das vor allem?", richtig: "Gegen Wärmeleitung.", falsch: [WG("Gegen Strahlung.", "Styropor ist nicht spiegelnd. Was enthält es in vielen kleinen Kammern?"), WG("Gegen Konvektion im Zimmer.", "Die Dämmung liegt in der Wand. Was behindert die eingeschlossene Luft?")], hint: "Styropor besteht vor allem aus eingeschlossener Luft. Leitet Luft gut?", erklaerung: "Die eingeschlossene Luft leitet sehr schlecht. Die Dämmung behindert die Wärmeleitung durch die Wand." },
  { frage: "Warum hat ein Fenster zwei oder drei Glasscheiben mit Gas dazwischen?", richtig: "Das Gas leitet schlecht.", falsch: [WG("Damit mehr Licht hereinkommt.", "Mehr Scheiben lassen eher weniger Licht durch. Worum geht es dann?"), WG("Damit das Glas stabiler ist.", "Es geht um Energie im Winter. Was bewirkt die Gasschicht?")], hint: "Leitet eine Gasschicht gut oder schlecht?", erklaerung: "Die eingeschlossene Gasschicht leitet schlecht. Durch das Fenster geht weniger Energie nach draußen." },
  { frage: "Warum legt man einen Deckel auf den Kochtopf?", richtig: "Der Dampf nimmt weniger Energie mit.", falsch: [WG("Damit mehr Luft an das Wasser kommt.", "Ein Deckel schließt den Topf. Kommt dann mehr Luft an das Wasser?"), WG("Damit mehr Strahlung hereinkommt.", "Der Deckel lässt keine Strahlung herein. Was hält er zurück?")], hint: "Was steigt ohne Deckel aus dem Topf auf?", erklaerung: "Ohne Deckel steigen warme Luft und Dampf auf und nehmen Energie mit. Der Deckel behindert diese Konvektion." },
  { frage: "Warum tragen Menschen im Winter mehrere Kleidungsschichten?", richtig: "Die Luft dazwischen leitet schlecht.", falsch: [WG("Die Schichten erzeugen selbst Wärme.", "Kleidung hat keine Energiequelle. Was ist zwischen den Schichten?"), WG("Die Schichten saugen die Kälte auf.", "Kälte ist keine Größe der Physik. Was ist zwischen den Schichten?")], hint: "Was ist zwischen den Kleidungsschichten eingeschlossen?", erklaerung: "Zwischen den Schichten ist Luft eingeschlossen. Sie leitet schlecht und behindert die Wärmeleitung." },
  { frage: "Warum sind Rohre für heißes Wasser im Keller mit Schaumstoff umhüllt?", richtig: "Er behindert die Wärmeleitung.", falsch: [WG("Er schützt das Rohr vor Strahlung.", "Im Keller scheint keine Sonne. Was bewirkt der Schaumstoff?"), WG("Er macht das Wasser heißer.", "Schaumstoff hat keine Energiequelle. Was bewirkt er?")], hint: "Leitet Schaumstoff mit vielen Luftbläschen gut oder schlecht?", erklaerung: "Der Schaumstoff leitet schlecht. Das Wasser gibt auf dem Weg weniger Energie an den Keller ab." },
  { frage: "Warum hängen im Winter dicke Vorhänge vor den Fenstern?", richtig: "Sie behindern Konvektion am kalten Glas.", falsch: [WG("Sie erzeugen selbst etwas Wärme.", "Vorhänge haben keine Energiequelle. Was bewirken sie am Fenster?"), WG("Sie lassen mehr Sonnenstrahlung herein.", "Dicke Vorhänge halten eher Licht ab. Was bewirken sie am Fenster?")], hint: "Was geschieht mit der Luft, die am kalten Fenster abkühlt?", erklaerung: "Am kalten Glas kühlt Luft ab und sinkt, warme strömt nach. Der Vorhang behindert diese Strömung und dämmt zusätzlich." },
  { frage: "Warum werden Satelliten oft mit glänzender Folie umhüllt?", richtig: "Sie wirft Strahlung zurück.", falsch: [WG("Sie verhindert Konvektion im Weltraum.", "Im Weltraum gibt es kaum Luft für Konvektion. Was bewirkt die glänzende Folie?"), WG("Sie leitet die Energie besonders gut.", "Gute Leitung würde hier nicht schützen. Was bewirkt die glänzende Folie?")], hint: "Welche Transportart gibt es im fast leeren Weltraum vor allem?", erklaerung: "Im Weltraum wird Energie fast nur durch Strahlung übertragen. Die glänzende Folie wirft sie zurück." },
];

const TRANSPORT = ["Wärmeleitung", "Konvektion", "Strahlung"] as const;
/** Stufe 2: Szene und die Transportarten, die deutlich mitwirken (Indizes in TRANSPORT) */
const MEHRFACH: { text: string; arten: number[] }[] = [
  { text: "Deine Hand ist über einer heißen Herdplatte, berührt sie aber nicht.", arten: [1, 2] },
  { text: "Der Stiel eines Metalllöffels, der in heißer Suppe steckt, wird warm.", arten: [0] },
  { text: "Die Sonne wärmt dein Gesicht.", arten: [2] },
  { text: "Ein Topf mit Wasser steht auf der Herdplatte, und bald ist auch das Wasser oben warm.", arten: [0, 1] },
  { text: "Ein Heizkörper erwärmt das ganze Zimmer, und du spürst ihn auch von Weitem.", arten: [1, 2] },
  { text: "Du sitzt neben einem Lagerfeuer, der warme Rauch steigt senkrecht nach oben, und dein Gesicht wird heiß.", arten: [2] },
  { text: "Ein Föhn bläst warme Luft auf deine Haare.", arten: [1] },
  { text: "Die Sonne heizt einen Kollektor auf dem Dach, und das Wasser darin fließt warm in den Speicher.", arten: [0, 1, 2] },
  { text: "Eine Wärmflasche liegt direkt an deinen Füßen.", arten: [0] },
  { text: "Ein heißes Bügeleisen glättet ein Hemd.", arten: [0] },
];
const MEHRFACH_GRUND = [
  "Berührt etwas Warmes das Kalte, oder wird Energie durch einen festen Körper weitergegeben?",
  "Strömt hier ein warmer Stoff wie Luft oder Wasser mit?",
  "Kommt hier Energie auch ohne Stoff und ohne Berührung an?",
];
const MEHRFACH_FEHLT = [
  "Denke noch an die Stellen, an denen sich etwas berührt.",
  "Denke noch an strömende Luft oder strömendes Wasser.",
  "Denke noch daran, was ohne Berührung und ohne Stoff ankommt.",
];
function transportMehrfach(rng: Rng): Gen {
  const szenen = sample(rng, MEHRFACH, 2);
  return {
    intro: [],
    steps: szenen.map((m) => schritt(`${m.text} Welche Transportarten wirken deutlich mit? Es können mehrere sein.`, [{
      t: "choice" as const, multiple: true, options: [...TRANSPORT], answer: m.arten,
      mistakes: TRANSPORT.flatMap((_, i) => (m.arten.includes(i) ? (m.arten.length > 1 ? [{ option: i, message: MEHRFACH_FEHLT[i]! }] : []) : [{ option: i, message: MEHRFACH_GRUND[i]! }])),
    }], "Prüfe nacheinander: Berührung, strömender Stoff, Energie ohne Stoff.", `Hier wirkt: ${m.arten.map((i) => TRANSPORT[i]).join(", ")}.`)),
    context: `waermetransport 2 ${szenen.map((m) => m.text.slice(0, 30)).join("|")}`,
  };
}
const TRANSPORT_FRAGE: Record<string, string> = {
  "Warme Luft steigt über dem Heizkörper auf.": "Bewegt sich hier der warme Stoff selbst von der Stelle?",
  "Im Wasserkocher steigt warmes Wasser nach oben.": "Strömt das Wasser, oder bleibt es an seinem Platz?",
  "Warme Luft vom Föhn strömt ins Haar.": "Wie kommt die Energie vom Föhn zum Haar: mit etwas, das strömt?",
  "Warmes Meerwasser strömt mit dem Golfstrom nach Norden.": "Was geschieht mit dem Wasser auf dem Weg nach Norden?",
  "Der Stiel eines Löffels in heißer Suppe wird warm.": "Strömt beim Löffelstiel ein Stoff mit?",
  "Die Herdplatte erwärmt den Topfboden.": "Berühren sich Platte und Topf? Strömt dabei etwas?",
  "Eine Wärmflasche wärmt die Füße.": "Berührt die Wärmflasche die Füße?",
  "Ein Metallstab wird am anderen Ende warm.": "Wandert das Metall selbst zum anderen Ende?",
  "Die Sonne erwärmt die Erde.": "Ist zwischen Sonne und Erde ein Stoff, der strömen oder leiten könnte?",
  "Ein Lagerfeuer wärmt das Gesicht.": "Berührst du das Feuer? Strömt die warme Luft zu dir oder nach oben?",
  "Eine Rotlichtlampe wärmt die Haut.": "Berührt die Lampe die Haut? Bläst sie Luft?",
  "Ein glühender Ofen wärmt von Weitem.": "Wie kommt die Energie zu dir, wenn du weit weg stehst?",
};

function waermetransportArten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Konvektion", "Wärmeleitung", "Strahlung"], WAERMETRANSPORT_L1, 6, TRANSPORT_FRAGE);
    return {
      intro: [{ t: "text", parts: ["Ordne jeden Vorgang der passenden Transportart zu."] }],
      steps: [schritt("Ordne zu.", [k], "Strömt ein warmer Stoff mit? Wird Energie durch einen Körper hindurch weitergegeben? Oder kommt sie ohne Berührung an?", "Konvektion: Energie wird mit strömender Luft oder Flüssigkeit mitgenommen. Wärmeleitung: Energie wird durch einen Körper weitergegeben. Strahlung: Energie kommt ohne Stoff an.")],
      context: `waermetransport 1 ${k.left.join("|")}`,
    };
  }
  return level === 2 ? transportMehrfach(rng) : fragen(WAERMETRANSPORT_L3, rng, 2);
}

/** waermeleitung-materialien (Katalog 1.8): Stufe 1 gute und schlechte Leiter, Stufe 2 Temperaturverlauf in Stäben aus dem Diagramm deuten, Stufe 3 Dämmung aus Dicke und Stoff bewerten */
const LEITER: KorbKarte[] = [
  { text: "Kupfer", korb: 0 }, { text: "Silber", korb: 0 }, { text: "Aluminium", korb: 0 }, { text: "Eisen", korb: 0 }, { text: "Messing", korb: 0 }, { text: "Stahl", korb: 0 },
  { text: "Holz", korb: 1 }, { text: "Styropor", korb: 1 }, { text: "Luft", korb: 1 }, { text: "Wolle", korb: 1 }, { text: "Glas", korb: 1 }, { text: "Kunststoff", korb: 1 }, { text: "Kork", korb: 1 },
];
const LEITER_FRAGE: Record<string, string> = Object.fromEntries(LEITER.map((k) => [k.text, k.korb === 0
  ? `Wird ein Stab aus ${k.text} in heißer Suppe am Griff schnell warm oder bleibt er kühl?`
  : `Wo nutzt man ${k.text}? Soll Energie dort schnell hindurch oder zurückgehalten werden?`]));
/** Temperatur am freien Ende (°C) nach 0 bis 5 min; größerer Anstieg = besserer Leiter */
const STAEBE = [
  { stoff: "Kupfer", t: [20, 45, 60, 70, 75, 80] },
  { stoff: "Aluminium", t: [20, 35, 50, 60, 65, 70] },
  { stoff: "Eisen", t: [20, 25, 35, 40, 45, 50] },
  { stoff: "Glas", t: [20, 20, 25, 30, 30, 35] },
  { stoff: "Holz", t: [20, 20, 20, 20, 20, 20] },
] as const;
function leitungDiagramm(rng: Rng): Gen {
  const stab = sample(rng, STAEBE, pick(rng, [2, 3]));
  const namen = ["A", "B", "C"].slice(0, stab.length);
  const tMin = pick(rng, [2, 3, 4, 5]);
  const i = pick(rng, stab.map((_, k) => k));
  const wert = stab[i]!.t[tMin]!;
  const besser = rng() < 0.6;
  const end: number[] = stab.map((x) => x.t[5]!);
  const ziel = end.indexOf(besser ? Math.max(...end) : Math.min(...end));
  const bild = {
    t: "coord", xMin: 0, xMax: 5, xStep: 1, yMin: 0, yMax: 90, yStep: 5, yLabelEvery: 20, xLabel: "Zeit in min", yLabel: "Temperatur in °C", grid: true,
    lines: stab.map((x, k) => ({ points: x.t.map((v, m) => [m, v] as [number, number]), label: `Stab ${namen[k]}`, ...(k === 1 ? { color: "accent" } : k === 2 ? { color: "coral" } : {}), ...(k === 2 ? { dashed: true } : {}) })),
  } as unknown as Content;
  return {
    intro: [{ t: "text", parts: [`${stab.length === 2 ? "Zwei" : "Drei"} gleich lange und gleich dicke Stäbe stecken mit einem Ende in heißem Wasser. Das Diagramm zeigt die Temperatur am freien Ende.`] }, bild],
    steps: [
      schritt(`Wie warm ist das freie Ende von Stab ${namen[i]} nach ${tMin} min? Lies ab.`, [zahlFeld(wert, "°C", { label: "$\\vartheta =$", tolerance: 2.5, fehler: stab.map((x) => x.t[tMin]!).filter((v) => Math.abs(v - wert) > 3).map((v) => ({ wert: v, frage: `Das ist der Wert einer anderen Kurve. Welche gehört zu Stab ${namen[i]}?` })) })], `Gehe bei ${tMin} min senkrecht nach oben bis zur Kurve von Stab ${namen[i]}.`, `Bei ${tMin} min liegt die Kurve von Stab ${namen[i]} bei ${zahl(wert)} °C.`),
      schritt(`Welcher Stab leitet die Energie am ${besser ? "besten" : "schlechtesten"}?`, [wahl(rng, `Stab ${namen[ziel]}`, namen.filter((_, k) => k !== ziel).map((n) => WG(`Stab ${n}`, `Vergleiche, wie schnell die Temperatur am Ende von Stab ${n} steigt. Ist das die ${besser ? "schnellste" : "langsamste"} Kurve?`)))], "Je besser ein Stab leitet, desto schneller steigt die Temperatur am freien Ende.", `Die Kurve von Stab ${namen[ziel]} steigt am ${besser ? "schnellsten" : "langsamsten"}: Er leitet am ${besser ? "besten" : "schlechtesten"}.`),
    ],
    context: `waermeleitung 2 ${stab.map((x) => x.stoff).join(" ")} ${tMin} ${i} ${besser}`,
  };
}
/** Stufe 3: Leitvermögen als Vielfaches von Styropor */
const WANDSTOFFE = [
  { stoff: "Holz", f: 4, d: [3, 4, 5, 6, 8, 10], dS: [4, 5, 6, 8, 10, 12, 15] },
  { stoff: "Ziegel", f: 16, d: [2, 3, 4, 5], dS: [2, 3, 4, 5, 6] },
  { stoff: "Beton", f: 50, d: [1, 2], dS: [1, 2, 3] },
] as const;
function daemmungRechnen(rng: Rng): Gen {
  const w = pick(rng, WANDSTOFFE);
  const d = pick(rng, w.d);
  const gleich = d * w.f;
  // Gewinner gleich oft, dazu Gleichstand; dann eine andere Styropordicke als in Schritt 1
  const sieger = pick(rng, ["styropor", "wand", "styropor", "wand", "gleich"] as const);
  const dS = pick(rng, w.dS.filter((x) => sieger !== "gleich" || x !== d));
  const faktor = sieger === "styropor" ? pick(rng, [0.5, 0.6, 0.75]) : sieger === "wand" ? pick(rng, [1.5, 2]) : 1;
  const dW = Math.round(dS * w.f * faktor);
  const A = `${zahl(dS)} cm Styropor`, B = `${zahl(dW)} cm ${w.stoff}`;
  const beide = "Durch beide gleich viel.";
  const richtig = sieger === "styropor" ? A : sieger === "wand" ? B : beide;
  const grund: Record<string, string> = {
    [A]: `Rechne ${B} um: Wie viel Styropor würde genauso gut dämmen?`,
    [B]: `Rechne ${B} um: Wie viel Styropor würde genauso gut dämmen?`,
    [beide]: "Rechne beide in Styropor um. Sind die Werte gleich?",
  };
  const vergleich = sieger === "styropor" ? `${A} ist dicker.` : sieger === "wand" ? `Das ist mehr als ${A}.` : `Das ist genauso viel wie ${A}.`;
  return {
    intro: [{ t: "text", parts: [`${w.stoff} leitet Wärme etwa ${w.f}-mal so gut wie Styropor.`] }],
    steps: [
      schritt(`Wie dick muss eine Wand aus ${w.stoff} sein, damit sie so gut dämmt wie ${zahl(d)} cm Styropor?`, [zahlFeld(gleich, "cm", { label: "$d =$", relTolerance: 0.01, fehler: [
        { wert: d / w.f, frage: `${w.stoff} leitet besser. Braucht man dann eine dickere oder dünnere Wand?` },
        { wert: d + w.f, frage: "Du hast addiert. Wie oft so dick muss die Wand sein, wenn der Stoff so viel besser leitet?" },
      ] })], `${w.stoff} leitet ${w.f}-mal so gut. Wie viel dicker muss die Schicht dann sein, damit gleich wenig durchgeht?`, `${zahl(d)} cm · ${w.f} = ${zahl(gleich)} cm`),
      schritt(`Durch welche Wand geht im Winter weniger Energie: ${A} oder ${B}?`, [wahl(rng, richtig, [A, B, beide].filter((o) => o !== richtig).map((o) => WG(o, grund[o]!)))], "Rechne beide Wände in eine Styroporschicht um und vergleiche die Dicken.", `${B} dämmt wie ${zahl(Number((dW / w.f).toPrecision(3)))} cm Styropor. ${vergleich}`),
    ],
    context: `waermeleitung 3 ${w.stoff} ${d} ${dS} ${dW}`,
  };
}

function waermeleitungMaterialien(level: Level, rng: Rng): Gen {
  if (level === 2) return leitungDiagramm(rng);
  if (level === 3) return daemmungRechnen(rng);
  const k = koerbe(rng, ["leitet gut", "leitet schlecht"], LEITER, 5, LEITER_FRAGE);
  return {
    intro: [{ t: "text", parts: ["Manche Stoffe leiten Wärme gut, andere schlecht. Ordne zu."] }],
    steps: [schritt("Ordne zu.", [k], "Welcher Stoff wird an einem Löffelstiel schnell warm? Womit dämmt man?", "Metalle leiten gut. Holz, Glas, Kunststoff, Kork, Wolle, Styropor und Luft leiten schlecht.")],
    context: `waermeleitung 1 ${k.left.join("|")}`,
  };
}

/** konvektion-erklaeren (Katalog 1.8): Stufe 1 Richtung der Strömung, Stufe 2 Heizung im Raum oder Wind am Meer, Stufe 3 beides zusammen erklären */
const KONVEKTION: Record<Level, Frage[]> = {
  1: [
    { frage: "In welche Richtung strömt warme Luft über einem Heizkörper?", richtig: "Nach oben.", falsch: [WG("Nach unten.", "Warme Luft ist leichter als kalte Luft gleichen Volumens. Wohin bewegt sie sich?"), WG("Sie bleibt stehen.", "Die Luft über dem Heizkörper wird erwärmt. Was macht warme Luft?")], hint: "Ist warme Luft leichter oder schwerer als kalte?", erklaerung: "Warme Luft hat eine geringere Dichte als kalte. Sie steigt nach oben." },
    { frage: "In welche Richtung strömt kalte Luft an einem kalten Fenster?", richtig: "Nach unten.", falsch: [WG("Nach oben.", "Kalte Luft hat eine größere Dichte. Wohin bewegt sie sich?"), WG("Zur Seite ins Fenster hinein.", "Die Luft kann nicht ins Glas hinein. Was macht kalte Luft?")], hint: "Ist kalte Luft dichter oder weniger dicht als warme?", erklaerung: "Am kalten Fenster kühlt die Luft ab, wird dichter und sinkt nach unten." },
    { frage: "Was geschieht mit Wasser, das am Boden eines Topfes erwärmt wird?", richtig: "Es steigt auf.", falsch: [WG("Es bleibt am Boden.", "Warmes Wasser hat eine geringere Dichte. Bleibt es dann unten?"), WG("Es sinkt noch tiefer.", "Tiefer als der Boden geht es nicht. Was macht warmes Wasser?")], hint: "Ist warmes Wasser dichter oder weniger dicht als kaltes?", erklaerung: "Das erwärmte Wasser hat eine geringere Dichte und steigt auf. Kühleres Wasser sinkt nach." },
    { frage: "Warum steigt ein Heißluftballon?", richtig: "Die heiße Luft darin ist weniger dicht.", falsch: [WG("Die heiße Luft ist schwerer.", "Schwerere Luft würde sinken. Wie ist die Dichte der heißen Luft?"), WG("Der Brenner schiebt ihn hoch.", "Der Brenner erwärmt nur die Luft. Was macht warme Luft?")], hint: "Ist heiße Luft dichter oder weniger dicht als die kalte Außenluft?", erklaerung: "Die heiße Luft im Ballon hat eine geringere Dichte als die Außenluft. Der Ballon steigt." },
    { frage: "Über einer Kerze bewegt sich ein Papierwindrad. Warum?", richtig: "Warme Luft steigt auf.", falsch: [WG("Die Kerze bläst wie ein Föhn.", "Eine Kerze hat keinen Ventilator. Was macht die Luft über der Flamme?"), WG("Die Strahlung dreht das Rad.", "Strahlung schiebt das Rad kaum an. Was strömt nach oben?")], hint: "Was macht die Luft über der Flamme?", erklaerung: "Die Luft über der Flamme wird warm und steigt auf. Der Luftstrom dreht das Windrad." },
    { frage: "Warum ist es in einem Raum unter der Decke wärmer als am Boden?", richtig: "Warme Luft steigt nach oben.", falsch: [WG("Die Decke strahlt Wärme ab.", "Die Decke hat keine Energiequelle. Was macht warme Luft?"), WG("Kalte Luft steigt nach oben.", "Kalte Luft ist dichter. Wohin bewegt sie sich?")], hint: "Was macht warme Luft, was kalte?", erklaerung: "Warme Luft steigt nach oben, kühlere sinkt ab. Deshalb ist es unter der Decke wärmer." },
    { frage: "Was wird bei Konvektion bewegt?", richtig: "Ein Stoff, etwa Luft oder Wasser.", falsch: [WG("Nur Energie, ohne Stoff.", "Das wäre Strahlung. Was strömt bei Konvektion mit?"), WG("Nur die Teilchen am Ort, ohne Strömung.", "Das wäre Wärmeleitung. Was strömt bei Konvektion?")], hint: "Was strömt bei Konvektion mit, wenn warme Luft aufsteigt?", erklaerung: "Bei Konvektion strömt ein warmer Stoff, etwa Luft oder Wasser, und nimmt seine Energie mit." },
    { frage: "In welchem Stoff gibt es keine Konvektion?", richtig: "In einem festen Körper.", falsch: [WG("In Wasser.", "In Wasser steigt warmes Wasser auf. Gibt es dort Konvektion?"), WG("In Luft.", "In Luft steigt warme Luft auf. Gibt es dort Konvektion?")], hint: "Konvektion braucht einen Stoff, der strömen kann.", erklaerung: "In einem festen Körper kann nichts strömen. Konvektion gibt es nur in Flüssigkeiten und Gasen." },
  ],
  2: [
    { frage: "Warum hängt ein Heizkörper meist unter dem Fenster?", richtig: "Er erwärmt die kalte Luft dort.", falsch: [WG("Weil dort am wenigsten Platz ist.", "Es geht um die Luftströmung. Was geschieht am kalten Fenster mit der Luft?"), WG("Weil Fenster Energie hereinlassen.", "Im Winter geht durch Fenster eher Energie nach draußen. Was geschieht dort mit der Luft?")], hint: "Was geschieht mit der Luft am kalten Fenster?", erklaerung: "Am Fenster kühlt Luft ab und sinkt. Der Heizkörper erwärmt sie gleich, sie steigt auf und verteilt sich im Raum." },
    { frage: "Am Meer weht tagsüber oft ein Wind vom Meer zum Land. Warum?", richtig: "Über dem Land steigt warme Luft auf.", falsch: [WG("Über dem Meer steigt warme Luft auf.", "Was wird in der Sonne schneller warm, Land oder Meer?"), WG("Das Meer bläst die Luft weg.", "Das Meer bläst nicht. Wo steigt warme Luft auf?")], hint: "Wo steigt warme Luft auf, und woher strömt Luft nach?", erklaerung: "Das Land wird schneller warm, die Luft darüber steigt auf. Kühlere Luft vom Meer strömt nach." },
    { frage: "Nachts weht am Meer oft ein Wind vom Land zum Meer. Warum?", richtig: "Über dem Meer ist es dann wärmer.", falsch: [WG("Über dem Land ist es dann wärmer.", "Was kühlt nachts schneller ab, Land oder Meer?"), WG("Nachts gibt es keine Konvektion.", "Auch nachts gibt es Temperaturunterschiede. Wo steigt die Luft auf?")], hint: "Wo ist es nachts wärmer, und wohin strömt die Luft am Boden?", erklaerung: "Das Land kühlt nachts schneller ab. Über dem wärmeren Meer steigt Luft auf, Luft vom Land strömt nach." },
    { frage: "Warum zirkuliert die Luft in einem geheizten Zimmer?", richtig: "Warme Luft steigt, kühlere sinkt.", falsch: [WG("Die Möbel schieben die Luft.", "Möbel bewegen keine Luft. Was treibt die Strömung an?"), WG("Die Luft wird vom Heizkörper angesaugt und bleibt dort.", "Am Heizkörper steigt die Luft auf. Was geschieht danach?")], hint: "Was geschieht mit der Luft am Heizkörper und am kalten Fenster?", erklaerung: "Am Heizkörper steigt warme Luft auf, am Fenster sinkt kühle Luft ab. So entsteht ein Kreislauf." },
    { frage: "Warum ist bei einer Fußbodenheizung das Zimmer gleichmäßiger warm als mit einem kleinen Heizkörper?", richtig: "Warme Luft steigt überall auf.", falsch: [WG("Der Fußboden erzeugt Kälte.", "Kälte ist keine Größe der Physik. Wo wird die Luft erwärmt?"), WG("Es gibt dort keine Konvektion.", "Auch über dem Boden steigt warme Luft auf. Wo geschieht das?")], hint: "Wo wird die Luft bei einer Fußbodenheizung erwärmt?", erklaerung: "Die Luft wird über dem ganzen Boden erwärmt und steigt überall auf. Es entstehen keine kalten Ecken." },
    { frage: "Ein Kühlschrank hat sein Kühlfach oft oben. Warum?", richtig: "Gekühlte Luft sinkt nach unten.", falsch: [WG("Gekühlte Luft steigt nach oben.", "Kalte Luft ist dichter. Wohin bewegt sie sich?"), WG("Oben ist mehr Platz.", "Es geht um die Luftströmung. Was macht kalte Luft?")], hint: "Was macht kalte Luft: steigen oder sinken?", erklaerung: "Die oben gekühlte Luft sinkt ab und kühlt den ganzen Innenraum." },
    { frage: "Warum bilden sich über einem sonnigen Acker oft Aufwinde, die Vögel zum Kreisen nutzen?", richtig: "Warme Luft steigt über dem Acker auf.", falsch: [WG("Kalte Luft steigt über dem Acker auf.", "Der Acker wird in der Sonne warm. Was macht warme Luft?"), WG("Der Wind kommt immer von unten.", "Wind kommt nicht von allein von unten. Was steigt über dem warmen Acker auf?")], hint: "Was geschieht mit der Luft über dem warmen Boden?", erklaerung: "Der dunkle Acker wird warm, die Luft darüber steigt auf. Vögel lassen sich davon nach oben tragen." },
    { frage: "Warum gibt es in einem Kamin einen Zug nach oben?", richtig: "Die heißen Abgase steigen auf.", falsch: [WG("Kalte Luft drückt die Abgase nach unten.", "Dann gäbe es Rauch im Zimmer. Was machen die heißen Abgase?"), WG("Der Kamin saugt mit einem Motor.", "Ein gewöhnlicher Kamin hat keinen Motor. Was treibt den Zug an?")], hint: "Was machen heiße Gase im Vergleich zur kälteren Luft?", erklaerung: "Die heißen Abgase haben eine geringere Dichte und steigen auf. Frische Luft strömt unten nach." },
  ],
  3: [
    { frage: "Was haben der Wind am Meer am Tag und die Luftströmung im geheizten Zimmer gemeinsam?", richtig: "Warme Luft steigt, kühle strömt nach.", falsch: [WG("Beide entstehen durch Wärmeleitung.", "Luft leitet sehr schlecht. Was strömt in beiden Fällen?"), WG("Beide werden von der Sonne direkt angetrieben.", "Das Zimmer wird vom Heizkörper erwärmt. Was haben beide gemeinsam?")], hint: "Wo wird jeweils Luft erwärmt, und was geschieht dann?", erklaerung: "Beide Male wird Luft an einer Stelle erwärmt, steigt auf, und kühlere Luft strömt nach: Konvektion." },
    { frage: "Was treibt jede Konvektionsströmung an?", richtig: "Temperatur- und damit Dichteunterschiede.", falsch: [WG("Allein die Strahlung der Sonne.", "Auch im Zimmer mit Heizkörper gibt es Konvektion. Was ist allen gemeinsam?"), WG("Ein Ventilator.", "Konvektion entsteht auch ohne Ventilator. Was treibt sie an?")], hint: "Warum steigt warme Luft auf und sinkt kalte ab?", erklaerung: "Warme Luft und warmes Wasser haben eine geringere Dichte. Diese Unterschiede treiben die Strömung an." },
    { frage: "Angenommen, es gäbe keine Konvektion. Wo wäre die Luft in einem geheizten Zimmer warm?", richtig: "Nur nahe am Heizkörper.", falsch: [WG("Überall gleich warm.", "Ohne Strömung bleibt die erwärmte Luft am Heizkörper. Verteilt sie sich dann?"), WG("Vor allem am kalten Fenster.", "Von allein fließt Energie vom Warmen zum Kalten, aber Luft leitet schlecht. Wo ist die Energiequelle?")], hint: "Wie würde sich die warme Luft ohne Strömung verteilen?", erklaerung: "Ohne Konvektion bliebe die warme Luft in der Nähe des Heizkörpers. Luft leitet schlecht, der Raum würde kaum warm." },
    { frage: "Am Tag strömt am Meer die Luft am Boden vom Meer zum Land. Was geschieht mit der Luft hoch oben?", richtig: "Sie strömt zum Meer zurück.", falsch: [WG("Sie strömt auch vom Meer zum Land.", "Über dem Land steigt ständig Luft auf. Wohin muss sie oben, damit sich der Kreis schließt?"), WG("Sie sammelt sich über dem Land.", "Dann käme über dem Land immer mehr Luft zusammen. Woher käme die Luft, die vom Meer nachströmt?")], hint: "Die Luft bildet einen Kreislauf wie im geheizten Zimmer.", erklaerung: "Über dem Land steigt die Luft auf, strömt oben zum Meer, sinkt dort ab und kommt unten zurück." },
    { frage: "Was ist beim Heizen im Zimmer und beim Seewind die Energiequelle?", richtig: "Heizkörper und Sonne.", falsch: [WG("In beiden Fällen der Wind.", "Der Wind ist die Strömung, nicht die Quelle. Was erwärmt die Luft?"), WG("In beiden Fällen das Meer.", "Im Zimmer gibt es kein Meer. Was erwärmt dort die Luft?")], hint: "Was erwärmt jeweils die Luft, die aufsteigt?", erklaerung: "Im Zimmer erwärmt der Heizkörper die Luft, am Meer erwärmt die Sonne das Land und damit die Luft." },
    { frage: "Der Heizkörper wird ausgeschaltet, und alles hat bald dieselbe Temperatur. Was geschieht mit der Strömung?", richtig: "Sie kommt zum Stillstand.", falsch: [WG("Sie wird immer schneller.", "Was treibt die Strömung an? Gibt es das noch, wenn alles gleich warm ist?"), WG("Sie dreht ihre Richtung um.", "Dafür müsste eine andere Stelle wärmer werden. Ist das hier so?")], hint: "Was treibt eine Konvektionsströmung an?", erklaerung: "Ohne Temperaturunterschiede gibt es keine Dichteunterschiede. Die Strömung kommt zum Stillstand." },
    { frage: "Warum braucht eine Konvektion immer einen Temperaturunterschied?", richtig: "Er erzeugt Unterschiede in der Dichte.", falsch: [WG("Er macht die Teilchen kleiner.", "Ändern sich die Teilchen selbst, wenn es wärmer wird? Was ändert sich am Abstand?"), WG("Er schaltet die Schwerkraft ab.", "Die Schwerkraft wirkt immer. Was unterscheidet warme von kalter Luft?")], hint: "Was unterscheidet warme von kalter Luft?", erklaerung: "Warme Stoffe sind weniger dicht als kalte. Erst dadurch steigt etwas auf und sinkt etwas ab." },
    { frage: "Ein Raum hat den Heizkörper an der Innenwand statt unter dem Fenster. Was ist der Nachteil?", richtig: "Am Fenster sinkt kalte Luft zum Boden.", falsch: [WG("Es gibt keinen Nachteil.", "Am kalten Fenster kühlt Luft ab. Was geschieht mit ihr, wenn dort nicht geheizt wird?"), WG("Der Heizkörper wird zu heiß.", "Die Heizung bleibt gleich warm. Was geschieht am kalten Fenster?")], hint: "Was geschieht mit der Luft am kalten Fenster, wenn dort nicht geheizt wird?", erklaerung: "Die am Fenster abgekühlte Luft sinkt zum Boden und strömt als kalter Zug durch den Raum." },
  ],
};

const STROEMT: KorbKarte[] = [
  { text: "Luft über einem warmen Heizkörper", korb: 0 }, { text: "Wasser unten im Topf, das die Platte erwärmt", korb: 0 }, { text: "Luft über einer Kerzenflamme", korb: 0 },
  { text: "heiße Luft im Ballon beim Brennen", korb: 0 }, { text: "Luft über einem sonnigen Acker", korb: 0 }, { text: "heiße Abgase im Kamin", korb: 0 },
  { text: "Luft an einem kalten Fenster", korb: 1 }, { text: "Wasser, das oben im Topf abkühlt", korb: 1 }, { text: "Luft unter einem Kühlfach oben im Kühlschrank", korb: 1 },
  { text: "kalte Luft aus der offenen Kühlschranktür", korb: 1 }, { text: "Luft an den Kühlakkus oben in einer Kühlbox", korb: 1 },
];
const STROEMT_FRAGE: Record<string, string> = Object.fromEntries(STROEMT.map((k) => [k.text, `Wird „${k.text}“ gerade wärmer oder kälter? Wird sie dadurch dichter oder weniger dicht?`]));
/** Stufe 2: Ablauf einer Strömung; ohne = Fragen aus KONVEKTION[2], die denselben Fall beschreiben */
const KREISLAUF: { name: string; frage: string; folge: string[]; ohne: number[]; start?: string }[] = [
  { name: "Seewind", frage: "Am Tag weht am Meer ein Wind vom Meer zum Land.", ohne: [1, 2], folge: ["Die Sonne erwärmt das Land stärker als das Meer.", "Die Luft über dem Land wird weniger dicht.", "Sie steigt über dem Land auf.", "Kühlere Luft vom Meer strömt am Boden nach."] },
  { name: "Landwind", frage: "In der Nacht weht am Meer ein Wind vom Land zum Meer.", ohne: [1, 2], folge: ["Das Land kühlt schneller ab als das Meer.", "Die Luft über dem Meer ist nun wärmer und weniger dicht.", "Sie steigt über dem Meer auf.", "Kühlere Luft vom Land strömt am Boden nach."] },
  { name: "Zimmer", frage: "In einem geheizten Zimmer strömt die Luft im Kreis.", ohne: [0, 3], start: "Beginne beim Heizkörper.", folge: ["Der Heizkörper erwärmt die Luft neben sich.", "Die warme Luft wird weniger dicht und steigt auf.", "Am kalten Fenster kühlt sie ab und sinkt.", "Am Boden strömt sie zum Heizkörper zurück."] },
  { name: "Topf", frage: "In einem Topf auf der Herdplatte strömt das Wasser.", ohne: [], start: "Beginne an der Herdplatte.", folge: ["Die Platte erwärmt das Wasser unten.", "Das warme Wasser wird weniger dicht und steigt auf.", "Oben an der Luft kühlt es etwas ab.", "Das kühlere Wasser sinkt wieder nach unten."] },
];
/** Stufe 3: Wer im Zimmer mit Heizkörper entspricht wem? */
const ENTSPRICHT: { name: string; szene: string; rechts: [string, string, string] }[] = [
  { name: "Seewind", szene: "Vergleiche das geheizte Zimmer mit dem Seewind am Tag.", rechts: ["das warme Land", "das kühle Meer", "der Wind vom Meer zum Land"] },
  { name: "Landwind", szene: "Vergleiche das geheizte Zimmer mit dem Landwind in der Nacht.", rechts: ["das warme Meer", "das kühle Land", "der Wind vom Land zum Meer"] },
  { name: "Topf", szene: "Vergleiche das geheizte Zimmer mit einem Topf auf der Herdplatte.", rechts: ["die Herdplatte", "die kühlere Wasseroberfläche", "die Strömung unten im Topf"] },
];

function konvektionErklaeren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["steigt auf", "sinkt ab"], STROEMT, 5, STROEMT_FRAGE);
    return {
      intro: [{ t: "text", parts: ["Wohin strömt die Luft oder das Wasser? Ordne zu."] }],
      steps: [schritt("Ordne zu.", [k], "Wird der Stoff erwärmt oder abgekühlt?", "Erwärmte Luft und erwärmtes Wasser sind weniger dicht und steigen auf. Abgekühlte sind dichter und sinken ab.")],
      context: `konvektion 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const k = pick(rng, KREISLAUF);
    const q = fragen(KONVEKTION[2].filter((_, i) => !k.ohne.includes(i)), rng, 1);
    return {
      intro: [{ t: "text", parts: [k.frage] }],
      steps: [schritt(k.start ? `Ordne die Schritte. ${k.start}` : "Ordne die Schritte.", [ordnen(rng, k.folge, "vom ersten bis zum letzten Schritt")], k.start ? "Was geschieht mit dem Stoff, nachdem er dort erwärmt wurde?" : "Womit fängt alles an: Wo wird Energie zugeführt oder abgegeben?", k.folge.join(" ")), ...q.steps],
      context: `konvektion 2 ${k.name} ${q.context}`,
    };
  }
  const e = pick(rng, ENTSPRICHT);
  const q = fragen(KONVEKTION[3], rng, 1);
  const links = ["der Heizkörper", "das kalte Fenster", "die Luftströmung am Boden"];
  return {
    intro: [{ t: "text", parts: [e.szene] }],
    steps: [
      schritt("Was entspricht wem?", [zuordnen(rng, links.map((l, i) => ({ links: l, rechts: e.rechts[i]!, grund: i === 0 ? "Wo wird die Luft oder das Wasser erwärmt und steigt auf?" : i === 1 ? "Wo kühlt die Luft oder das Wasser ab und sinkt?" : "Was strömt unten zur warmen Stelle zurück?" })))], "Frage zuerst: Wo steigt etwas auf, wo sinkt etwas ab?", `Heizkörper: ${e.rechts[0]}. Kaltes Fenster: ${e.rechts[1]}. Luftströmung am Boden: ${e.rechts[2]}.`),
      ...q.steps,
    ],
    context: `konvektion 3 ${e.name} ${q.context}`,
  };
}

// ---------------------------------------------------------------------------
// 1.9 Energie von der Sonne

function strahlungIntensitaet(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const P = pick(rng, [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
    const A = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
    return rechne({
      kontext: `strahlung-intensitaet 1 ${P}`,
      aufgabe: `Eine Fläche von ${zahl(A)} m² empfängt ${zahl(P)} W Strahlungsleistung. Wie groß ist die Strahlungsintensität?`,
      gegeben: [G("P", "Leistung", P, "W"), G("A", "Fläche", A, "m²")],
      gesucht: ["S", "Strahlungsintensität", "W/m²"],
      formel: F9("S = P / A", "P/A", ["S", "P", "A"], [
        vertauscht("S = P \\cdot A", "Bei dieser Formel wächst S mit der Fläche. Kommt auf jeden Quadratmeter mehr an, wenn dieselbe Leistung auf mehr Fläche verteilt wird?"),
        vertauscht("S = A / P", "Bei dieser Formel wird S kleiner, wenn mehr Leistung ankommt. Ist das sinnvoll?"),
      ], undefined, "Die Intensität ist die Leistung je Fläche."),
      antwort: "Die Strahlungsintensität beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
    }, level, rng);
  }
  if (level === 2) {
    const nachP = rng() < 0.5;
    if (nachP) {
      const S = pick(rng, [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
      const A = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
      return rechne({
        kontext: `strahlung-intensitaet 2 P ${S}`,
        aufgabe: `Eine Fläche von ${zahl(A)} m² empfängt eine Strahlungsintensität von ${zahl(S)} $\\mathsf{\\frac{W}{m^2}}$. Wie groß ist die Strahlungsleistung?`,
        gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²")],
        gesucht: ["P", "Leistung", "W"],
        formel: F9("S = P / A", "P/A", ["S", "P", "A"], [
          vertauscht("P = S / A", "Du hast durch die Fläche geteilt. Empfängt eine größere Fläche mehr oder weniger Leistung?"),
          vertauscht("P = A / S", "Du hast durch die Intensität geteilt. Empfängt eine Fläche bei stärkerer Strahlung mehr oder weniger Leistung?"),
        ], "S*A", "Wird die Intensität größer oder kleiner, wenn sich dieselbe Leistung auf eine größere Fläche verteilt?"),
        antwort: "Die Leistung beträgt {wert}.",
        zusammen: true,
      }, level, rng);
    }
    const S = pick(rng, [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
    const A = pick(rng, [100, 200, 300, 400, 500, 600, 700, 800]);
    return rechne({
      kontext: `strahlung-intensitaet 2 A ${S}`,
      aufgabe: `Eine Fläche empfängt ${zahl(S)} $\\mathsf{\\frac{W}{m^2}}$ Strahlungsintensität. Die Strahlungsleistung beträgt ${zahl(S * A / 100)} W. Wie groß ist die Fläche?`,
      gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("P", "Leistung", (S * A) / 100, "W")],
      gesucht: ["A", "Fläche", "m²"],
      formel: F9("S = P / A", "P/A", ["S", "P", "A"], [
        vertauscht("A = S / P", "Intensität und Leistung sind vertauscht. Braucht man für mehr Leistung mehr oder weniger Fläche?"),
        vertauscht("A = S \\cdot P", "Du hast mit der Intensität malgenommen. Braucht man bei stärkerer Strahlung mehr oder weniger Fläche?"),
      ], "P/S", "Wird die Intensität größer oder kleiner, wenn sich dieselbe Leistung auf eine größere Fläche verteilt?"),
      antwort: "Die Fläche beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const S = pick(rng, [400, 500, 600, 700, 800, 900, 1000]);
  const A = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
  const t = pick(rng, [60, 120, 180, 240, 300, 360, 600, 900]);
  return rechne({
    kontext: `strahlung-intensitaet 3 ${S}`,
    aufgabe: `Eine Fläche von ${zahl(A)} m² empfängt ${zahl(t)} s lang eine Strahlungsintensität von ${zahl(S)} $\\mathsf{\\frac{W}{m^2}}$. Wie viel Energie empfängt die Fläche?`,
    gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²"), G("t", "Zeit", t, "s")],
    gesucht: ["E", "Energie", "J", { units: ["J", "kJ", "MJ"] }],
    formel: F9("E = S \\cdot A \\cdot t", "S*A*t", ["E", "S", "A", "t"], [
      vertauscht("E = S \\cdot A / t", "Du teilst durch die Zeit. Kommt in längerer Zeit mehr oder weniger Energie an?"),
      vertauscht("E = S / (A \\cdot t)", "Wird die Energie nach dieser Formel größer oder kleiner, wenn die Fläche wächst? Passt das?"),
    ], undefined, "Wie hängt die empfangene Energie von der Intensität, der Fläche und der Zeit ab?"),
    antwort: "Die Energie beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

/** strahlung-groessenordnung (Katalog 1.9): Stufe 1 Solarkonstante zuordnen, Stufe 2 Intensität bei Bewölkung, Winter, Sommer, Stufe 3 Energieertrag abschätzen */
const STRAHLUNG_GROESSEN: Record<1 | 2, Frage[]> = {
  1: [
    { frage: "Was gibt die Solarkonstante an?", richtig: "Die Intensität oberhalb der Atmosphäre.", falsch: [WG("Die Intensität am Boden bei Sonne.", "Am Boden kommt weniger an als oben. Wo gilt die Solarkonstante?"), WG("Die gesamte Leistung der Sonne.", "Die Einheit ist Watt je Quadratmeter. Bezieht sich der Wert auf die ganze Sonne?")], hint: "Wo wird die Solarkonstante gemessen?", erklaerung: "Die Solarkonstante ist die Strahlungsintensität der Sonne oberhalb der Atmosphäre, auf eine Fläche, die zur Sonne zeigt." },
    { frage: "Welcher Wert ist die Solarkonstante?", richtig: "Etwa 1370 $\\mathsf{\\frac{W}{m^2}}$.", falsch: [WG("Etwa 900 $\\mathsf{\\frac{W}{m^2}}$.", "So viel kommt an einem klaren Sommertag am Boden an. Gilt die Solarkonstante am Boden?"), WG("Etwa 400 $\\mathsf{\\frac{W}{m^2}}$.", "So viel kommt im Winter am Boden an. Gilt die Solarkonstante am Boden?")], hint: "Oberhalb der Atmosphäre wird nichts abgeschwächt. Ist der Wert dort größer oder kleiner als am Boden?", erklaerung: "Die Solarkonstante beträgt etwa 1370 $\\mathsf{\\frac{W}{m^2}}$. Am Boden kommt weniger an." },
    { frage: "Warum kommt am Boden weniger an, als die Solarkonstante angibt?", richtig: "Die Luft schwächt die Strahlung.", falsch: [WG("Der Boden ist weiter von der Sonne weg.", "Die Sonne ist 150 Millionen km entfernt. Machen ein paar Kilometer etwas aus?"), WG("Die Sonne strahlt nach unten schwächer.", "Die Sonne strahlt in alle Richtungen gleich. Was liegt zwischen Weltraum und Boden?")], hint: "Was liegt zwischen dem Weltraum und dem Boden?", erklaerung: "Die Atmosphäre streut und absorbiert einen Teil der Strahlung. Am Boden kommt deshalb weniger an." },
    { frage: "In welcher Einheit gibt man die Solarkonstante an?", richtig: "In $\\mathsf{\\frac{W}{m^2}}$.", falsch: [WG("In Joule.", "Joule ist eine Energie. Gibt die Solarkonstante eine Energie an?"), WG("In Watt.", "Watt ist eine Leistung. Bezieht sich die Solarkonstante auf eine Fläche?")], hint: "Die Solarkonstante ist eine Strahlungsintensität. Wie ist diese Größe festgelegt?", erklaerung: "Die Strahlungsintensität ist Leistung je Fläche, also $\\mathsf{\\frac{W}{m^2}}$." },
    { frage: "Eine Raumstation fliegt oberhalb der Atmosphäre. Welche Intensität trifft dort ein Solarmodul, das zur Sonne zeigt?", richtig: "Etwa 1370 $\\mathsf{\\frac{W}{m^2}}$.", falsch: [WG("Etwa 900 $\\mathsf{\\frac{W}{m^2}}$.", "Das ist ein Wert am Boden. Schwächt oben noch Luft die Strahlung?"), WG("Etwa 0 $\\mathsf{\\frac{W}{m^2}}$.", "Im Weltraum scheint die Sonne. Was sollte die Strahlung dort aufhalten?")], hint: "Gibt es oberhalb der Atmosphäre Luft, die die Strahlung schwächt?", erklaerung: "Oberhalb der Atmosphäre trifft die volle Solarkonstante von etwa 1370 $\\mathsf{\\frac{W}{m^2}}$ auf das Modul." },
    { frage: "Wie verhält sich die Solarkonstante zum Wert am Boden an einem klaren Sommertag?", richtig: "Sie ist etwa um die Hälfte größer.", falsch: [WG("Sie ist etwa zehnmal so groß.", "Am Boden kommen etwa 900 $\\mathsf{\\frac{W}{m^2}}$ an. Ist 1370 $\\mathsf{\\frac{W}{m^2}}$ das Zehnfache davon?"), WG("Sie ist kleiner.", "Die Luft schwächt die Strahlung. Wo ist sie dann stärker?")], hint: "Vergleiche 1370 $\\mathsf{\\frac{W}{m^2}}$ mit etwa 900 $\\mathsf{\\frac{W}{m^2}}$.", erklaerung: "1370 $\\mathsf{\\frac{W}{m^2}}$ sind etwa das Anderthalbfache von 900 $\\mathsf{\\frac{W}{m^2}}$." },
    { frage: "Ändert sich die Solarkonstante zwischen Sommer und Winter stark?", richtig: "Nein, sie bleibt fast gleich.", falsch: [WG("Ja, im Winter ist sie viel kleiner.", "Die Solarkonstante gilt oberhalb der Atmosphäre für eine Fläche, die zur Sonne zeigt. Hängt sie vom Sonnenstand bei uns ab?"), WG("Ja, nachts ist sie null.", "Die Solarkonstante gilt für eine Fläche, die zur Sonne zeigt. Gibt es dort Nacht?")], hint: "Wo gilt die Solarkonstante? Spielt dort der Sonnenstand bei uns eine Rolle?", erklaerung: "Die Solarkonstante gilt oberhalb der Atmosphäre. Sie ändert sich im Jahr nur um wenige Prozent." },
    { frage: "Ein Satellit hat 10 m² Solarmodule, die zur Sonne zeigen. Welche Strahlungsleistung trifft auf sie?", richtig: "Etwa 13,7 kW.", falsch: [WG("Etwa 1,37 kW.", "Rechne P = S · A mit 1370 Watt je Quadratmeter und 10 m² nach. Stimmt die Zehnerstelle?"), WG("Etwa 9 kW.", "Das wäre mit einem Wert vom Boden gerechnet. Gilt der für einen Satelliten?")], hint: "Welche Intensität gilt oberhalb der Atmosphäre? Rechne P = S · A.", erklaerung: "P = 1370 $\\mathsf{\\frac{W}{m^2}}$ · 10 m² = 13 700 W, also etwa 13,7 kW." },
    { frage: "Ein Solarmodul zeigt einmal oberhalb der Atmosphäre und einmal am Boden zur Sonne. Wo trifft mehr Strahlungsleistung darauf?", richtig: "Oberhalb der Atmosphäre.", falsch: [WG("Am Boden.", "Was liegt zwischen dem Weltraum und dem Boden, und was macht es mit der Strahlung?"), WG("An beiden Orten gleich viel.", "Auf dem Weg zum Boden durchquert die Strahlung die Luft. Bleibt sie dabei gleich stark?")], hint: "Was muss die Strahlung auf dem Weg zum Boden durchqueren?", erklaerung: "Oberhalb der Atmosphäre schwächt keine Luft die Strahlung. Dort trifft mehr Leistung auf das Modul." },
    { frage: "Die Atmosphäre lässt nicht die ganze Sonnenstrahlung zum Boden durch. Was geschieht mit dem Rest?", richtig: "Er wird gestreut oder aufgenommen.", falsch: [WG("Er wird vernichtet.", "Energie bleibt erhalten. Was können Luft und Wolken mit Strahlung machen?"), WG("Er sammelt sich bis zur Nacht in der Sonne.", "Die Strahlung hat die Sonne schon verlassen. Worauf trifft sie auf dem Weg?")], hint: "Warum ist der Himmel auch abseits der Sonne hell?", erklaerung: "Luft und Wolken streuen einen Teil der Strahlung, auch zurück ins All, und nehmen einen Teil auf." },
  ],
  2: [
    { frage: "Welcher Wert passt zu einem klaren Sommermittag in Deutschland?", richtig: "Etwa 900 $\\mathsf{\\frac{W}{m^2}}$.", falsch: [WG("Etwa 1370 $\\mathsf{\\frac{W}{m^2}}$.", "Das ist der Wert oberhalb der Atmosphäre. Was schwächt die Strahlung am Boden?"), WG("Etwa 100 $\\mathsf{\\frac{W}{m^2}}$.", "So wenig kommt bei dichten Wolken an. Ist der Himmel hier klar?")], hint: "Die Luft schwächt die Strahlung, aber es gibt keine Wolken.", erklaerung: "An einem klaren Sommermittag kommen am Boden etwa 900 $\\mathsf{\\frac{W}{m^2}}$ an." },
    { frage: "Welcher Wert passt zu einem klaren Wintermittag in Deutschland?", richtig: "Etwa 400 $\\mathsf{\\frac{W}{m^2}}$.", falsch: [WG("Etwa 900 $\\mathsf{\\frac{W}{m^2}}$.", "Das ist der Sommerwert. Wie hoch steht die Sonne im Winter?"), WG("Etwa 1370 $\\mathsf{\\frac{W}{m^2}}$.", "Das ist der Wert oberhalb der Atmosphäre. Kommt so viel am Boden an?")], hint: "Wie hoch steht die Sonne im Winter mittags?", erklaerung: "Im Winter steht die Sonne tief. Mittags kommen auch bei klarem Himmel nur etwa 400 $\\mathsf{\\frac{W}{m^2}}$ an." },
    { frage: "Welcher Wert passt zu einem Sommertag mit dichter Bewölkung?", richtig: "Etwa 100 $\\mathsf{\\frac{W}{m^2}}$.", falsch: [WG("Etwa 900 $\\mathsf{\\frac{W}{m^2}}$.", "Das ist der Wert bei klarem Himmel. Was machen dichte Wolken?"), WG("Etwa 0 $\\mathsf{\\frac{W}{m^2}}$.", "Auch unter Wolken ist es hell. Kommt dann gar keine Strahlung an?")], hint: "Dichte Wolken schwächen die Strahlung stark, aber es bleibt hell.", erklaerung: "Dichte Wolken lassen nur einen kleinen Teil durch, etwa 100 $\\mathsf{\\frac{W}{m^2}}$." },
    { frage: "Warum ist die Intensität im Winter kleiner als im Sommer?", richtig: "Die Sonne steht tiefer.", falsch: [WG("Die Sonne ist im Winter weiter weg.", "Im Januar ist die Erde der Sonne sogar am nächsten. Was ändert sich am Himmel?"), WG("Die Sonne strahlt im Winter schwächer.", "Die Sonne strahlt das ganze Jahr fast gleich. Was ändert sich am Himmel?")], hint: "Wie hoch steht die Sonne mittags im Winter und im Sommer?", erklaerung: "Im Winter steht die Sonne tiefer. Die Strahlen treffen flacher auf und verteilen sich auf mehr Fläche, außerdem ist ihr Weg durch die Luft länger." },
    { frage: "Ein Lichtbündel trifft schräg statt senkrecht auf den Boden. Was ändert sich?", richtig: "Es verteilt sich auf mehr Fläche.", falsch: [WG("Es wird auf dem Boden heller.", "Dieselbe Leistung trifft schräg auf. Wird der Lichtfleck größer oder kleiner?"), WG("Nichts, je m² kommt gleich viel an.", "Halte eine Taschenlampe schräg auf den Tisch. Wird der Lichtfleck größer oder kleiner?")], hint: "Halte eine Taschenlampe schräg auf den Tisch. Was geschieht mit dem Lichtfleck?", erklaerung: "Schräg einfallende Strahlung verteilt sich auf eine größere Fläche. Je Quadratmeter kommt weniger an." },
    { frage: "Wie sollte ein Solarmodul stehen, damit möglichst viel Strahlung ankommt?", richtig: "Senkrecht zu den Sonnenstrahlen.", falsch: [WG("Parallel zu den Sonnenstrahlen.", "Dann streifen die Strahlen das Modul nur. Wie trifft am meisten Strahlung auf die Fläche?"), WG("Immer flach auf dem Boden.", "In Deutschland steht die Sonne nie genau über uns. Treffen die Strahlen dann senkrecht auf?")], hint: "Wann ist der Lichtfleck einer Taschenlampe am kleinsten und am hellsten?", erklaerung: "Steht das Modul senkrecht zu den Strahlen, verteilt sich die Strahlung auf die kleinste Fläche." },
    { frage: "Wann ist die Intensität am Boden am größten?", richtig: "An einem klaren Sommermittag.", falsch: [WG("An einem klaren Wintermittag.", "Wie hoch steht die Sonne im Winter mittags?"), WG("An einem bewölkten Sommermittag.", "Was machen die Wolken mit der Strahlung?")], hint: "Wann steht die Sonne am höchsten, und wann stören keine Wolken?", erklaerung: "Am größten ist die Intensität bei hoher Sonne und klarem Himmel, also an einem klaren Sommermittag." },
    { frage: "Warum ist die Intensität morgens kleiner als mittags?", richtig: "Die Strahlen treffen flacher auf.", falsch: [WG("Die Sonne ist morgens schwächer.", "Die Sonne strahlt den ganzen Tag gleich. Was ändert sich am Himmel?"), WG("Morgens ist die Luft kälter.", "Die Lufttemperatur ändert die Strahlung kaum. Wie hoch steht die Sonne morgens?")], hint: "Wie hoch steht die Sonne morgens?", erklaerung: "Morgens steht die Sonne tief. Die Strahlen treffen flacher auf und legen einen längeren Weg durch die Luft zurück." },
  ],
};

/** Stufe 3: Energie auf einem Dach abschätzen: die Intensität selbst wählen, dann die Größenordnung zuordnen */
const DACH_SZENEN = [
  { wann: "An einem klaren Sommertag scheint um die Mittagszeit", S: 900, t: [2, 3, 4] },
  { wann: "An einem klaren Wintertag scheint um die Mittagszeit", S: 400, t: [2, 3] },
  { wann: "An einem Sommertag mit dichten Wolken fällt Licht", S: 100, t: [3, 4, 5] },
] as const;
const S_GRUND: Record<number, string> = {
  100: "So wenig kommt an, wenn dichte Wolken die Sonne verdecken. Passt das zum Wetter hier?",
  400: "Vergleiche Sonnenstand und Wetter: Passt dieser mittlere Wert hier?",
  900: "So viel kommt nur bei hoch stehender Sonne und klarem Himmel an. Ist das hier so?",
  1370: "Dieser Wert gilt oberhalb der Atmosphäre. Was schwächt die Strahlung bis zum Boden?",
};
function strahlungErtragSchaetzen(rng: Rng): Gen {
  const szene = pick(rng, DACH_SZENEN);
  const A = pick(rng, [10, 15, 20, 25, 30, 40, 50, 60, 80]);
  const t = pick(rng, szene.t);
  const Wh = szene.S * A * t;
  const E = Number((Wh / 1000).toPrecision(1));
  const sText = (S: number) => `Etwa ${zahl(S)} $\\mathsf{\\frac{W}{m^2}}$.`;
  const eText = (x: number) => `Etwa ${zahl(Number(x.toPrecision(1)))} kWh.`;
  const stelle = "Überschlage Intensität mal Fläche mal Stunden. Wie viele Stellen hat das Ergebnis in kWh?";
  return {
    intro: [{ t: "text", parts: [`${szene.wann} ${zahl(t)} Stunden lang auf ein Dach mit ${zahl(A)} m² Fläche.`] }],
    steps: [
      schritt("Welche Strahlungsintensität nimmst du dafür an?", [wahl(rng, sText(szene.S), [100, 400, 900, 1370].filter((S) => S !== szene.S).map((S) => WG(sText(S), S_GRUND[S]!)))], "Wie hoch steht die Sonne, und stören Wolken?", `Hier passen etwa ${zahl(szene.S)} $\\mathsf{\\frac{W}{m^2}}$.`),
      schritt("Wie viel Strahlungsenergie trifft in dieser Zeit ungefähr auf das Dach?", [wahl(rng, eText(E), [
        WG(eText(E / 10), stelle),
        WG(eText(E * 10), stelle),
        WG(eText(E * 1000), "So groß wird die Zahl, wenn man Wh für kWh hält. Wie viele Wh sind 1 kWh?"),
      ])], "Rechne S · A · t mit gerundeten Zahlen. Du erhältst Wh.", `E = ${zahl(szene.S)} $\\mathsf{\\frac{W}{m^2}}$ · ${zahl(A)} m² · ${zahl(t)} h = ${zahl(Wh)} Wh, also etwa ${zahl(E)} kWh.`),
    ],
    context: `strahlung-groessenordnung 3 ${szene.S} ${A} ${t}`,
  };
}

/** Stufe 1: Fragen, die den Wert der Solarkonstante nennen oder verlangen, kommen nie zu zweit; die Einheitenfrage nie neben ihnen */
const NENNT_WERT = /^(Welcher Wert ist|Eine Raumstation|Wie verhält sich|Ein Satellit)/;
const EINHEIT_FRAGE = /^In welcher Einheit/;

function strahlungGroessenordnung(level: Level, rng: Rng): Gen {
  if (level === 3) return strahlungErtragSchaetzen(rng);
  if (level === 2) return fragen(STRAHLUNG_GROESSEN[2], rng, 2);
  const pool = STRAHLUNG_GROESSEN[1];
  const erste = pick(rng, pool);
  const passt = (f: Frage) => f !== erste && !(NENNT_WERT.test(erste.frage) && (NENNT_WERT.test(f.frage) || EINHEIT_FRAGE.test(f.frage))) && !(EINHEIT_FRAGE.test(erste.frage) && NENNT_WERT.test(f.frage));
  const zweite = pick(rng, pool.filter(passt));
  return fragen([erste, zweite], rng, 2);
}

function strahlungSolarertrag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const S = pick(rng, [400, 500, 600, 700, 800, 900, 1000]);
    const A = pick(rng, [1.5, 2, 2.5, 3, 4, 5]);
    const t = pick(rng, [2, 3, 4, 5]);
    return rechne({
      kontext: `strahlung-solarertrag 1 ${S}-${A}-${t}`,
      aufgabe: `Ein Solarpanel mit ${zahl(A)} m² Fläche empfängt ${zahl(t)} h lang eine Strahlungsintensität von ${zahl(S)} $\\mathsf{\\frac{W}{m^2}}$. Wie viel Energie empfängt es?`,
      gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²"), G("t", "Zeit", t, "h")],
      gesucht: ["E", "Energie", "Wh", { units: ["Wh", "kWh"] }],
      formel: F9("E = S \\cdot A \\cdot t", "S*A*t", ["E", "S", "A", "t"], [
        vertauscht("E = S \\cdot A / t", "Du teilst durch die Zeit. Kommt in längerer Zeit mehr oder weniger Energie an?"),
        vertauscht("E = S / (A \\cdot t)", "Wird die Energie nach dieser Formel größer oder kleiner, wenn die Fläche wächst? Passt das?"),
      ], undefined, "Wie hängt die empfangene Energie von der Intensität, der Fläche und der Zeit ab?"),
      antwort: "Die Energie beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const S = pick(rng, [400, 500, 600, 700, 800, 900, 1000]);
    const A = pick(rng, [2, 2.5, 3, 4, 5, 8, 10]);
    const t = pick(rng, [2, 3, 4, 5]);
    const eta = pick(rng, [10, 12, 15, 18, 20, 22, 25]);
    return rechne({
      kontext: `strahlung-solarertrag 2 ${S}-${A}-${t}-${eta}`,
      aufgabe: `Ein Solarpanel mit ${zahl(A)} m² Fläche empfängt ${zahl(t)} h lang eine Strahlungsintensität von ${zahl(S)} $\\mathsf{\\frac{W}{m^2}}$. Der Wirkungsgrad beträgt ${zahl(eta)} %. Wie viel elektrische Energie liefert es?`,
      gegeben: [G("S", "Strahlungsintensität", S, "W/m²"), G("A", "Fläche", A, "m²"), G("t", "Zeit", t, "h"), G("η", "Wirkungsgrad", eta / 100, "")],
      gesucht: ["E", "Energie", "Wh", { units: ["Wh", "kWh"] }],
      formel: F9("E = S \\cdot A \\cdot η \\cdot t", "S*A*η*t", ["E", "S", "A", "η", "t"], [
        vertauscht("E = S \\cdot A \\cdot t", "So rechnest du, als würde alles umgewandelt. Welcher Anteil wird hier elektrisch?"),
        vertauscht("E = S \\cdot A \\cdot t / η", "Du teilst durch den Wirkungsgrad. Kann mehr Energie herauskommen, als auf das Panel trifft?"),
      ], undefined, "Wird die ganze empfangene Energie in elektrische Energie umgewandelt?"),
      antwort: "Die elektrische Energie beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
    }, level, rng);
  }
  // Stufe 3: Tagesbedarf eines Haushalts mit der nötigen Modulfläche vergleichen; Intensität und Sonnenstunden je Jahreszeit gekoppelt
  const szene = pick(rng, [
    { name: "im Sommer", S: 800, t: [5, 6, 8] },
    { name: "im Frühling", S: 600, t: [4, 5, 6] },
    { name: "im Winter", S: 400, t: [2, 3, 4] },
  ] as const);
  const t = pick(rng, szene.t);
  const eta = pick(rng, [15, 20, 25]);
  const E = pick(rng, [4, 5, 6, 8, 10, 12]);
  const A = (E * 1000) / (szene.S * (eta / 100) * t);
  const faktor = pick(rng, [0.5, 0.7, 1.5, 2]);
  const dach = Math.max(5, Math.round((A * faktor) / 5) * 5);
  const reicht = dach >= A;
  const basis = rechne({
    kontext: `strahlung-solarertrag 3 ${szene.S}-${t}-${eta}-${E}`,
    aufgabe: `Ein Haushalt braucht am Tag ${zahl(E)} kWh elektrische Energie. ${szene.name.charAt(0).toUpperCase()}${szene.name.slice(1)} treffen ${zahl(t)} Stunden am Tag etwa ${zahl(szene.S)} $\\mathsf{\\frac{W}{m^2}}$ auf Solarmodule mit ${zahl(eta)} % Wirkungsgrad. Wie viel Modulfläche braucht man?`,
    gegeben: [G("E", "elektrische Energie", E, "kWh"), G("S", "Strahlungsintensität", szene.S, "W/m²"), G("t", "Zeit", t, "h"), G("η", "Wirkungsgrad", eta / 100, "")],
    gesucht: ["A", "Fläche", "m²"],
    formel: F9("A = E / (S \\cdot η \\cdot t)", "E/(S*η*t)", ["A", "E", "S", "η", "t"], [
      vertauscht("A = S \\cdot η \\cdot t / E", "Je mehr Energie gebraucht wird, desto mehr Fläche braucht man. Wo muss E dann stehen?"),
      vertauscht("A = E \\cdot S \\cdot η \\cdot t", "Je stärker die Sonne scheint, desto weniger Fläche braucht man. Passt das zu dieser Formel?"),
    ], undefined, "Wie viel Energie liefert 1 m² Modul am Tag? Wie oft passt das in den Bedarf?"),
    antwort: "Man braucht {wert} Modulfläche.",
    zusammen: true,
  }, level, rng);
  const bewerten = schritt(`Auf das Dach passen ${zahl(dach)} m² Module. Reicht das ${szene.name} für den Tagesbedarf?`, [wahl(rng, reicht ? "Ja, die Fläche reicht." : "Nein, die Fläche reicht nicht.", [
    WG(reicht ? "Nein, die Fläche reicht nicht." : "Ja, die Fläche reicht.", `Vergleiche ${zahl(dach)} m² mit deinem Ergebnis. Was ist größer?`),
  ])], "Vergleiche die Dachfläche mit der Fläche, die du berechnet hast.", `Nötig sind etwa ${zahl(Number(A.toPrecision(3)))} m², auf das Dach passen ${zahl(dach)} m². ${reicht ? "Das reicht." : "Das reicht nicht."}`);
  return { intro: basis.intro, steps: [...basis.steps, bewerten], context: `strahlung-solarertrag 3 ${szene.S}-${t}-${eta}-${E}-${dach}` };
}

// ---------------------------------------------------------------------------
// 1.10 Energieentwertung und nicht umkehrbare Vorgänge

/** entwertung-umkehrbar (Katalog 1.10): Stufe 1 kommt der Vorgang von allein vor oder nie, Stufe 2 Grund (Energiestrom in die Umgebung) wählen,
 *  Stufe 3 Ausnahmen mit Zufuhr von Energie von außen erklären */
const UMKEHRBAR_KARTEN: KorbKarte[] = [
  { text: "Heißer Tee kühlt im Zimmer ab.", korb: 0 }, { text: "Ein rollender Ball wird langsamer und bleibt liegen.", korb: 0 }, { text: "Ein Eiswürfel schmilzt im warmen Zimmer.", korb: 0 },
  { text: "Ein Pendel schwingt immer weniger weit.", korb: 0 }, { text: "Ein Fahrrad rollt ohne Treten aus.", korb: 0 }, { text: "Ein Duft aus einer offenen Flasche verteilt sich im Raum.", korb: 0 },
  { text: "Kalter Tee wird im Zimmer heiß.", korb: 1 }, { text: "Ein liegender Ball beginnt zu rollen.", korb: 1 }, { text: "Wasser gefriert im warmen Zimmer.", korb: 1 },
  { text: "Ein ruhendes Pendel beginnt zu schwingen.", korb: 1 }, { text: "Warme Bremsen kühlen ab, und das Fahrrad fährt los.", korb: 1 }, { text: "Der Duft sammelt sich wieder in der Flasche.", korb: 1 },
];
const UMKEHRBAR_GRUND: Frage[] = [
  { frage: "Ein Ball springt mehrmals auf und bleibt liegen. Warum springt er nicht von allein wieder hoch?", richtig: "Seine Energie ist in der Umgebung verteilt.", falsch: [WG("Seine Energie ist einfach verschwunden.", "Energie bleibt erhalten. Wo steckt sie jetzt?"), WG("Der Ball ist beim Springen schwerer geworden.", "Die Masse des Balls ändert sich nicht. Wohin ist seine Energie geflossen?")], hint: "Was wird beim Aufprall ein wenig warm?", erklaerung: "Bei jedem Aufprall fließt Energie als thermische Energie in Ball, Boden und Luft. Von dort kommt sie nicht von allein zurück." },
  { frage: "Ein Fahrrad rollt aus. Wo steckt seine Bewegungsenergie danach?", richtig: "Als thermische Energie in der Umgebung.", falsch: [WG("Sie ist danach ganz aufgebraucht.", "Energie wird nicht aufgebraucht. Was wird beim Rollen ein wenig warm?"), WG("Als Höhenenergie im stehenden Fahrrad.", "Das Fahrrad ist nicht höher als vorher. Was wird beim Rollen ein wenig warm?")], hint: "Was wird beim Rollen ein wenig warm?", erklaerung: "Durch Reibung in Lagern, Reifen und Luft wird die Bewegungsenergie zu thermischer Energie der Umgebung." },
  { frage: "Die Luft um ein ausgerolltes Fahrrad ist etwas wärmer. Warum schiebt sie das Fahrrad nicht wieder an?", richtig: "Ihre Energie ist auf sehr viele Teilchen verteilt.", falsch: [WG("In der warmen Luft steckt keine Energie.", "Die Luft ist etwas wärmer geworden. Hat sie dann Energie?"), WG("Luft kann ein Fahrrad gar nicht bewegen.", "Wind bewegt Windräder. Was ist bei der leicht erwärmten Luft anders?")], hint: "Bewegen sich die Luftteilchen alle in dieselbe Richtung?", erklaerung: "Die Energie steckt in der ungeordneten Bewegung sehr vieler Luftteilchen. So verteilt kann sie das Fahrrad nicht anschieben." },
  { frage: "Heißer Tee kühlt ab. Was geschieht mit seiner Energie?", richtig: "Sie verteilt sich in der Zimmerluft.", falsch: [WG("Sie wird beim Abkühlen vernichtet.", "Energie bleibt erhalten. Wohin fließt sie?"), WG("Sie bleibt ganz im Tee.", "Der Tee wird kälter. Kann die Energie dann im Tee bleiben?")], hint: "Wohin fließt Energie vom heißen Tee?", erklaerung: "Die Energie fließt vom Tee in die kältere Luft und verteilt sich dort. Von allein sammelt sie sich nicht wieder im Tee." },
  { frage: "Was haben der ausrollende Ball und der abkühlende Tee gemeinsam?", richtig: "Energie fließt in die Umgebung.", falsch: [WG("Energie wird erzeugt.", "Energie wird weder erzeugt noch vernichtet. Wohin fließt sie bei solchen Vorgängen?"), WG("Es fließt elektrischer Strom.", "Ein rollender Ball hat keinen Strom. Was haben alle Vorgänge gemeinsam?")], hint: "Denke an den rollenden Ball und den abkühlenden Tee. Was geschieht jedes Mal mit der Energie?", erklaerung: "Bei diesen Vorgängen fließt Energie in die Umgebung und verteilt sich. Deshalb laufen sie nicht von allein rückwärts." },
  { frage: "Ein Pendel schwingt immer weniger weit. Wohin geht seine Energie?", richtig: "In Luft und Aufhängung.", falsch: [WG("In Höhenenergie, die es behält.", "Das Pendel schwingt immer weniger hoch. Behält es dann Höhenenergie?"), WG("Sie verschwindet.", "Energie bleibt erhalten. Was wird ein wenig warm?")], hint: "Woran reibt sich das Pendel?", erklaerung: "Durch Reibung an der Aufhängung und mit der Luft wird die Energie zu thermischer Energie der Umgebung." },
  { frage: "Beim Bremsen werden die Bremsscheiben heiß. Kann diese Energie das Auto von allein wieder anfahren lassen?", richtig: "Nein, sie fließt in die Umgebung.", falsch: [WG("Ja, sobald man die Bremse löst.", "Hast du schon ein Auto gesehen, das nach dem Bremsen von allein losfährt?"), WG("Ja, wenn die Scheiben heiß genug sind.", "Heiße Bremsen kühlen ab. Wohin fließt die Energie dabei?")], hint: "Was geschieht mit heißen Bremsen nach dem Halt?", erklaerung: "Die heißen Bremsen geben ihre Energie an die Luft ab. Von dort kommt sie nicht von allein zurück." },
  { frage: "Eine Kugel rollt in einer Schüssel hin und her und bleibt unten liegen. Warum rollt sie nicht von allein wieder hoch?", richtig: "Ihre Energie ist als thermische Energie verteilt.", falsch: [WG("Die Schüssel hält sie unten fest.", "Die Schüssel zieht nicht an der Kugel. Wohin ist ihre Energie geflossen?"), WG("Sie hatte von Anfang an keine Energie.", "Oben am Rand hatte sie Höhenenergie. Wo steckt diese jetzt?")], hint: "Oben hatte die Kugel Höhenenergie. Wohin ist sie geflossen?", erklaerung: "Durch Reibung wird die Energie der Kugel zu thermischer Energie von Kugel, Schüssel und Luft." },
];
/** Stufe 3: Vorgänge, die nur mit Energie von außen ablaufen; quelle = Gruppe, merkt = woran man die Entwertung dabei merkt */
const AUSNAHMEN: { vorgang: string; quelle: string; merkt: string }[] = [
  { vorgang: "Ein Gefrierschrank macht aus Wasser Eis.", quelle: "elektrische Energie aus der Steckdose", merkt: "Die Rückseite des Geräts wird warm." },
  { vorgang: "Ein Pumpspeicherwerk pumpt Wasser bergauf.", quelle: "elektrische Energie aus der Steckdose", merkt: "Die Pumpen werden warm." },
  { vorgang: "Kalter Tee wird auf dem Gasherd wieder heiß.", quelle: "chemische Energie des Gases", merkt: "Auch Topf, Herd und Küchenluft werden warm." },
  { vorgang: "Ein liegender Ball landet oben auf dem Regal, weil du ihn hinaufhebst.", quelle: "chemische Energie in deinen Muskeln", merkt: "Deine Muskeln werden warm." },
  { vorgang: "Ein abgelaufenes Uhrwerk wird wieder aufgezogen.", quelle: "chemische Energie in deinen Muskeln", merkt: "Deine Muskeln werden warm." },
  { vorgang: "Ein Elektroauto fährt einen Berg hinauf.", quelle: "chemische Energie im Akku", merkt: "Motor und Akku werden warm." },
  { vorgang: "Ein Akkuschrauber hebt eine Last mit einer Seilrolle an.", quelle: "chemische Energie im Akku", merkt: "Der Akkuschrauber wird warm." },
  { vorgang: "Eine Pumpe mit Solarzellen pumpt Wasser in einen höheren Behälter.", quelle: "Strahlungsenergie der Sonne", merkt: "Die Pumpe wird warm." },
];
function ausnahmen(rng: Rng): Gen {
  const gruppen = sample(rng, [...new Set(AUSNAHMEN.map((a) => a.quelle))], 3);
  const gewaehlt = gruppen.map((q) => pick(rng, AUSNAHMEN.filter((a) => a.quelle === q)));
  const eins = pick(rng, gewaehlt);
  return {
    intro: [{ t: "text", parts: ["Diese Vorgänge laufen nicht von allein ab."] }],
    steps: [
      schritt("Woher kommt die Energie jeweils?", [zuordnen(rng, gewaehlt.map((a) => ({ links: a.vorgang, rechts: a.quelle, grund: "Was wird bei diesem Vorgang gebraucht? Woher bekommt es seine Energie?" })))], "Ohne welche Quelle würde der Vorgang nicht stattfinden?", gewaehlt.map((a) => `${a.vorgang} Die Energie ist ${a.quelle}.`).join("\n")),
      schritt(`${eins.vorgang} Woran merkt man, dass dabei auch Energie entwertet wird?`, [wahl(rng, eins.merkt, [
        WG("Gar nicht, die zugeführte Energie wird vollständig genutzt.", "Wird bei einem solchen Vorgang wirklich alles genutzt? Was wird nebenbei warm?"),
        WG("Daran, dass ein Teil der Energie verschwindet.", "Energie wird nicht vernichtet. Wo steckt der entwertete Teil?"),
      ])], "Entwertete Energie findet man meist als thermische Energie. Wo wird es warm?", `${eins.merkt} Ein Teil der zugeführten Energie wird zu thermischer Energie der Umgebung.`),
    ],
    context: `entwertung-umkehrbar 3 ${gewaehlt.map((a) => a.vorgang.slice(0, 16)).join("|")} ${eins.vorgang.slice(0, 16)}`,
  };
}
const UMKEHRBAR_FRAGE: Record<string, string> = Object.fromEntries(UMKEHRBAR_KARTEN.map((k) => [k.text, `Hast du „${k.text.replace(/\.$/, "")}“ schon erlebt, ohne dass jemand nachgeholfen hat?`]));

function entwertungUmkehrbar(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, ["Kommt von allein vor", "Kommt von allein nie vor"], UMKEHRBAR_KARTEN, 6, UMKEHRBAR_FRAGE);
    return {
      intro: [{ t: "text", parts: ["Manche Vorgänge laufen von allein ab, ihre Umkehrung aber nie. Ordne jeden Vorgang zu."] }],
      steps: [schritt("Ordne zu.", [k], "Hast du so etwas schon einmal beobachtet, ohne dass jemand nachgeholfen hat?", "Abkühlen, Ausrollen und Schmelzen im warmen Raum laufen von allein ab. Die Umkehrung kommt von allein nie vor.")],
      context: `entwertung-umkehrbar 1 ${k.left.join("|")}`,
    };
  }
  return level === 2 ? fragen(UMKEHRBAR_GRUND, rng, 2) : ausnahmen(rng);
}

/** entwertung-begriff (Katalog 1.10): Stufe 1 Lückensätze zur Entwertung, Stufe 2 Beispiele als Energiekette, Stufe 3 „Energie sparen“ heißt „Entwertung begrenzen“ */
const ENTWERTUNG_BEGRIFF: Frage[] = [
    { frage: "Energie bleibt immer erhalten. Warum soll man trotzdem Energie sparen?", richtig: "Nutzbare Energie wird dabei entwertet.", falsch: [WG("Weil Energie beim Nutzen weniger wird.", "Die Menge bleibt gleich. Was ändert sich beim Nutzen?"), WG("Damit die Energie nicht verschwindet.", "Energie verschwindet nie. Was geschieht mit ihr bei der Nutzung?")], hint: "Kannst du die Energie in der warmen Zimmerluft wieder für dein Handy nutzen?", erklaerung: "Die Menge bleibt gleich, aber nutzbare Energie wird entwertet. Sparen heißt, weniger Energie zu entwerten." },
    { frage: "Was meint man physikalisch mit „Energie sparen“?", richtig: "Weniger Energie entwerten.", falsch: [WG("Energie aufbewahren, damit sie bleibt.", "Energie bleibt sowieso erhalten. Was geschieht, wenn man sie nutzt?"), WG("Energie in Wärme umwandeln.", "Genau dabei wird sie schlechter nutzbar. Ist das Sparen?")], hint: "Was geschieht mit der Energie, wenn man ein Gerät nutzt?", erklaerung: "Physikalisch heißt Energie sparen: weniger nutzbare Energie in thermische Energie der Umgebung entwerten." },
    { frage: "Warum ist ein Deckel auf dem Kochtopf eine Sparmaßnahme?", richtig: "Weniger Energie fließt ungenutzt in die Küche.", falsch: [WG("Der Deckel erzeugt Energie.", "Ein Deckel hat keine Energiequelle. Was hält er zurück?"), WG("Nur mit Deckel bleibt die Energie erhalten.", "Energie bleibt immer erhalten. Was ändert der Deckel?")], hint: "Was steigt ohne Deckel aus dem Topf in die Küche?", erklaerung: "Mit Deckel fließt weniger Energie ungenutzt in die Küche. Es wird weniger elektrische Energie entwertet." },
    { frage: "Jemand sagt: „Energie bleibt erhalten, also muss man nicht sparen.“ Was übersieht er?", richtig: "Die Energie wird dabei entwertet.", falsch: [WG("Nichts, das stimmt.", "Kannst du mit der Wärme im Zimmer dein Handy laden?"), WG("Energie bleibt gar nicht erhalten.", "Die Energieerhaltung gilt immer. Wo liegt der Denkfehler?")], hint: "Ist die Energie nach der Nutzung noch genauso gut nutzbar?", erklaerung: "Die Menge bleibt gleich, aber die Energie ist danach schlechter nutzbar. Deshalb lohnt es sich zu sparen." },
    { frage: "Welche Maßnahme begrenzt die Entwertung beim Beleuchten?", richtig: "Eine LED statt einer Glühlampe.", falsch: [WG("Das Licht beim Gehen anlassen.", "Dann wird weiter elektrische Energie entwertet. Was hilft?"), WG("Eine Glühlampe mit mehr Watt.", "Mehr Leistung heißt mehr Energie je Sekunde. Wird dann weniger entwertet?")], hint: "Welche Lampe wird bei gleicher Helligkeit weniger heiß?", erklaerung: "Eine LED braucht für dieselbe Helligkeit viel weniger elektrische Energie. Es wird weniger entwertet." },
    { frage: "Warum begrenzt eine Wärmedämmung die Entwertung?", richtig: "Weniger Energie fließt in die Außenluft.", falsch: [WG("Sie vermehrt die Energie im Haus.", "Eine Dämmung hat keine Energiequelle. Was behindert sie?"), WG("Sie vernichtet die Kälte.", "Kälte ist keine Größe der Physik. Was behindert die Dämmung?")], hint: "Was behindert eine Dämmung?", erklaerung: "Die Dämmung behindert den Energiefluss nach draußen. Man muss weniger heizen, es wird weniger entwertet." },
    { frage: "Ein E-Auto gewinnt beim Bremsen Energie zurück. Warum ist das sinnvoll?", richtig: "Weniger Energie wird entwertet.", falsch: [WG("Beim Bremsen entsteht neue Energie.", "Energie entsteht nicht neu. Was geschieht mit einem Teil der Bewegungsenergie?"), WG("Dann braucht das Auto nie mehr Strom.", "Reibung und Luft entwerten weiter Energie. Kann das Auto ganz ohne Nachladen fahren?")], hint: "Wohin fließt die Bewegungsenergie sonst beim Bremsen?", erklaerung: "Ein Teil der Bewegungsenergie wird im Akku gespeichert statt an den Bremsen entwertet." },
    { frage: "Ein Kraftwerk leitet warmes Kühlwasser in einen Fluss. Wie nennt man das?", richtig: "Entwertung von Energie.", falsch: [WG("Erzeugung von Energie.", "Wird im Fluss Energie erzeugt? Was geschieht mit der Energie?"), WG("Vernichtung von Energie.", "Energie wird nicht vernichtet. Was geschieht mit ihr?")], hint: "Kann man die Energie im lauwarmen Flusswasser noch gut nutzen?", erklaerung: "Die Energie im Kühlwasser verteilt sich im Fluss. Sie ist entwertet." },
];
/** Stufe 1: Lückensätze; Sätze derselben Gruppe fragen dasselbe ab und kommen nie zusammen vor */
const BEGRIFF_SAETZE: { gruppe: string; vor: string; nach: string; richtig: string; falsch: [string, string][] }[] = [
  { gruppe: "menge", vor: "Bei der Entwertung bleibt die Menge der Energie insgesamt ", nach: ".", richtig: "gleich", falsch: [["kleiner", "Energie verschwindet nie. Was gilt für ihre Menge?"], ["größer", "Energie entsteht nicht. Was gilt für ihre Menge?"]] },
  { gruppe: "menge", vor: "Beim Bremsen wird die Bewegungsenergie ", nach: ".", richtig: "umgewandelt", falsch: [["vernichtet", "Kann Energie vernichtet werden?"], ["neu erzeugt", "Woher käme neue Energie? Was geschieht mit der vorhandenen?"]] },
  { gruppe: "nutzbar", vor: "Entwertete Energie ist für uns ", nach: " nutzbar.", richtig: "schlechter", falsch: [["besser", "Kannst du mit warmen Bremsen wieder losfahren?"], ["genauso gut", "Lässt sich die Wärme der Zimmerluft so nutzen wie Strom?"]] },
  { gruppe: "nutzbar", vor: "Warme Zimmerluft kann ein Handy ", nach: " laden.", richtig: "kaum", falsch: [["mühelos", "Hat dein Handy schon einmal in warmer Luft geladen?"], ["schneller", "Lädt ein Handy im Sommer von selbst?"]] },
  { gruppe: "form", vor: "Nach dem Bremsen steckt die Energie als ", nach: " Energie in der Umgebung.", richtig: "thermische", falsch: [["elektrische", "Wird die Umgebung beim Bremsen elektrisch geladen?"], ["chemische", "Entstehen beim Bremsen neue Stoffe?"]] },
  { gruppe: "form", vor: "Eine Glühlampe lässt am Ende fast alles als ", nach: " Energie im Raum zurück.", richtig: "thermische", falsch: [["elektrische", "Kommt aus der Lampe Strom heraus?"], ["Höhen-", "Wird bei der Lampe etwas angehoben?"]] },
  { gruppe: "quelle", vor: "Am besten nutzbar ist von diesen Energien die ", nach: ".", richtig: "chemische Energie im geladenen Akku", falsch: [["thermische Energie der Zimmerluft", "Kannst du mit der Wärme der Zimmerluft ein Gerät betreiben?"], ["thermische Energie im Meerwasser", "Das Meer ist kaum wärmer als seine Umgebung. Treibt man damit leicht etwas an?"]] },
  { gruppe: "quelle", vor: "Von diesen Energien ist am schlechtesten nutzbar die ", nach: ".", richtig: "thermische Energie der Zimmerluft", falsch: [["elektrische Energie aus der Steckdose", "Womit betreibst du fast alle Geräte?"], ["chemische Energie im Benzin", "Womit fährt ein Auto?"]] },
  { gruppe: "zurueck", vor: "Energie, die sich in der Umgebung verteilt hat, sammelt sich ", nach: " wieder.", richtig: "nicht von allein", falsch: [["nach kurzer Zeit von allein", "Wird die Zimmerluft nach dem Bremsen wieder zu Fahrt?"], ["nur nachts von allein", "Ändert die Tageszeit etwas daran, dass verteilte Energie verteilt bleibt?"]] },
  { gruppe: "zurueck", vor: "Kalter Tee im Zimmer wird ", nach: " wieder heiß.", richtig: "nicht von allein", falsch: [["immer von allein", "Hast du das schon erlebt?"], ["nach langer Zeit von allein", "Wird Tee heißer, wenn man nur lange genug wartet?"]] },
];
const ENERGIEFORMEN = ["Höhenenergie", "Bewegungsenergie", "Spannenergie", "chemische Energie", "elektrische Energie", "Strahlungsenergie", "thermische Energie"];
/** Stufe 2: Kette Anfang, Mitte, Ende */
/** nicht = Formen, die in der Mitte ebenfalls vertretbar wären und deshalb nie zur Wahl stehen (thermische Energie gilt dort nie als falsch) */
const KETTEN: { szene: string; kette: [string, string, string]; nicht?: string[] }[] = [
  { szene: "Ein Schlitten rutscht einen Hang hinab und kommt unten zum Stehen.", kette: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"] },
  { szene: "Ein Kind rutscht eine Rutsche hinunter und bleibt am Ende sitzen.", kette: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"] },
  { szene: "Ein Pendel wird ausgelenkt, losgelassen und kommt zur Ruhe.", kette: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"], nicht: ["Höhenenergie"] },
  { szene: "Ein gespannter Bogen schießt einen Pfeil, der in Stroh stecken bleibt.", kette: ["Spannenergie", "Bewegungsenergie", "thermische Energie"] },
  { szene: "Eine gespannte Feder schießt eine Kugel weg, die auf dem Boden ausrollt.", kette: ["Spannenergie", "Bewegungsenergie", "thermische Energie"] },
  { szene: "Ein Mofa mit Benzinmotor fährt los und bremst bis zum Stehen.", kette: ["chemische Energie", "Bewegungsenergie", "thermische Energie"] },
  { szene: "Du fährst mit dem Fahrrad an und bremst bis zum Stehen.", kette: ["chemische Energie", "Bewegungsenergie", "thermische Energie"] },
  { szene: "Eine Taschenlampe leuchtet mit ihrer Batterie in den Raum, die Wände nehmen das Licht auf.", kette: ["chemische Energie", "Strahlungsenergie", "thermische Energie"], nicht: ["elektrische Energie"] },
  { szene: "Eine Glühlampe an der Steckdose leuchtet, und die Wände nehmen das Licht auf.", kette: ["elektrische Energie", "Strahlungsenergie", "thermische Energie"] },
  { szene: "Ein Ventilator an der Steckdose dreht sich, die bewegte Luft kommt wieder zur Ruhe.", kette: ["elektrische Energie", "Bewegungsenergie", "thermische Energie"] },
];
const KETTE_DANACH: Frage[] = [
  { frage: "Wie groß ist die gesamte Energie am Ende im Vergleich zum Anfang?", richtig: "Gleich groß.", falsch: [WG("Kleiner als am Anfang.", "Kann Energie verschwinden?"), WG("Größer als am Anfang.", "Kann Energie entstehen?")], hint: "Denke an die Energieerhaltung.", erklaerung: "Die Energie bleibt erhalten, sie ist am Ende nur anders verteilt." },
  { frage: "Warum läuft die Kette nicht von allein rückwärts?", richtig: "Die Energie hat sich in der Umgebung verteilt.", falsch: [WG("Die Energie ist aufgebraucht.", "Energie wird nicht aufgebraucht. Wo steckt sie?"), WG("Die Energie steckt noch im Gegenstand.", "Wird nur der Gegenstand warm? Wohin fließt die Energie außerdem?")], hint: "Wo steckt die Energie am Ende?", erklaerung: "Als thermische Energie der Umgebung ist sie auf sehr viele Teilchen verteilt. Von allein sammelt sie sich nicht wieder." },
  { frage: "Wie gut kann man die Energie am Ende noch nutzen?", richtig: "Kaum, sie ist verteilt.", falsch: [WG("Sehr gut, sie ist noch ganz vorhanden.", "Vorhanden ist sie. Kannst du mit leicht erwärmter Luft etwas antreiben?"), WG("Besser als am Anfang.", "Was ließ sich am Anfang damit tun, was geht jetzt noch?")], hint: "Kann man mit leicht erwärmter Luft etwas antreiben?", erklaerung: "Die Energie ist noch da, aber entwertet: Verteilt in der Umgebung ist sie kaum nutzbar." },
];
function entwertungBegriff(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gruppen = sample(rng, [...new Set(BEGRIFF_SAETZE.map((x) => x.gruppe))], 3);
    const saetze = gruppen.map((g) => pick(rng, BEGRIFF_SAETZE.filter((x) => x.gruppe === g)));
    return {
      intro: [{ t: "text", parts: ["Ergänze die Sätze zur Energieentwertung."] }],
      steps: [schritt("Wähle in jeder Zeile das passende Wort.", saetze.map((x) => ({ t: "text" as const, parts: [x.vor, selectGap(rng, x.richtig, x.falsch.map(([text, grund]) => ({ text, grund }))), x.nach] })), "Was bleibt bei der Entwertung gleich, und was ändert sich?", saetze.map((x) => `${x.vor}${x.richtig}${x.nach}`).join("\n"))],
      context: `entwertung-begriff 1 ${saetze.map((x) => x.vor.slice(0, 20)).join("|")}`,
    };
  }
  if (level === 2) {
    const k = pick(rng, KETTEN);
    const q = fragen(KETTE_DANACH, rng, 1);
    const vertretbar = [...(k.nicht ?? []), "thermische Energie"];
    const lueck = (i: number) => selectGap(rng, k.kette[i]!, sample(rng, ENERGIEFORMEN.filter((f) => f !== k.kette[i] && !(i === 1 && vertretbar.includes(f))), 3).map((text) => ({ text, grund: i === 0 ? "Was hat der Gegenstand ganz am Anfang, bevor sich etwas bewegt?" : i === 1 ? "Was ist in der Mitte des Vorgangs zu sehen oder zu spüren?" : "Was ist am Ende warm geworden?" })));
    return {
      intro: [{ t: "text", parts: [k.szene] }],
      steps: [
        schritt("Baue die Energiekette.", [tabelle(["am Anfang", "dazwischen", "am Ende"], [[[lueck(0)], [lueck(1)], [lueck(2)]]])], "Verfolge die Energie: Was ist zu Beginn gespeichert, was bewegt sich oder leuchtet, was bleibt am Ende?", `${k.kette[0]} → ${k.kette[1]} → ${k.kette[2]}`),
        ...q.steps,
      ],
      context: `entwertung-begriff 2 ${k.szene.slice(0, 30)} ${q.context}`,
    };
  }
  // Stufe 3: höchstens eine Frage zur Wortbedeutung von „sparen“ (diese Fragen haben dieselbe Antwort)
  const sparFrage = (f: Frage) => /sparen|Energie sparen|Sparen|E-Auto/.test(f.frage);
  const a = sample(rng, ENTWERTUNG_BEGRIFF, 8);
  const erste = a[0]!;
  const zweite = a.slice(1).find((f) => !(sparFrage(erste) && sparFrage(f)))!;
  return {
    intro: [],
    steps: [erste, zweite].map((f) => schritt(f.frage, [wahl(rng, f.richtig, f.falsch as { text: string; grund: string }[])], f.hint!, f.erklaerung)),
    context: `entwertung-begriff 3 ${erste.frage.slice(0, 24)}|${zweite.frage.slice(0, 24)}`,
  };
}

/** entwertung-sparmassnahmen (Katalog 1.10): Stufe 1 sinnvolle Maßnahme wählen, Stufe 2 Einsparung berechnen, Stufe 3 Kosten und Ersparnis vergleichen, Grenzen nennen */
const SPAR_GRENZEN: Frage[] = [
  { frage: "Eine Dämmung lohnt sich erst nach 25 Jahren. Was spricht trotzdem für sie?", richtig: "Jedes Jahr wird weniger Energie entwertet.", falsch: [WG("Nichts, nur das Geld zählt.", "Was geschieht mit dem Energiebedarf des Hauses, auch wenn sich das Geld spät rechnet?"), WG("Sie erzeugt Energie für das Haus.", "Eine Dämmung hat keine Energiequelle. Was bewirkt sie?")], hint: "Was ändert die Dämmung am Energiebedarf, unabhängig vom Geld?", erklaerung: "Auch wenn sich das Geld spät rechnet, wird jedes Jahr weniger Energie zum Heizen gebraucht." },
  { frage: "Was kann eine physikalische Rechnung zur Ersparnis nicht vorhersagen?", richtig: "Wie sich der Strompreis ändert.", falsch: [WG("Wie viel Energie die Lampe braucht.", "Das folgt aus Leistung und Zeit. Was hängt nicht von der Physik ab?"), WG("Die Leistung der neuen Lampe.", "Die steht auf der Lampe. Was hängt nicht von der Physik ab?")], hint: "Welche Größe hängt vom Markt und nicht von der Physik ab?", erklaerung: "Die Energie lässt sich berechnen. Wie viel Geld man spart, hängt aber auch vom künftigen Preis ab." },
  { frage: "Jemand hat jetzt LED-Lampen und lässt sie deshalb die ganze Nacht brennen. Was folgt?", richtig: "Die Ersparnis wird kleiner.", falsch: [WG("Er spart noch mehr.", "Die LED nimmt auch nachts Energie auf. Wird dann mehr oder weniger gespart?"), WG("Es ändert sich nichts.", "Längere Brenndauer heißt mehr Energie. Was folgt für die Ersparnis?")], hint: "Hängt die Energie auch von der Brenndauer ab?", erklaerung: "Die Energie hängt von Leistung und Zeit ab. Längeres Brennen frisst einen Teil der Ersparnis wieder auf." },
  { frage: "Für die Herstellung eines neuen Kühlschranks braucht man auch Energie. Was folgt daraus?", richtig: "Ein Austausch lohnt erst nach einiger Zeit.", falsch: [WG("Neue Geräte sparen sofort Energie.", "Bei der Herstellung wird Energie gebraucht. Ist die Bilanz dann sofort im Plus?"), WG("Man sollte nie neue Geräte kaufen.", "Ein sehr altes Gerät kann viel Energie brauchen. Gilt das dann immer?")], hint: "Wird die Energie für die Herstellung sofort wieder eingespart?", erklaerung: "Erst wenn die Ersparnis im Betrieb größer ist als die Energie für die Herstellung, lohnt sich der Austausch." },
  { frage: "Eine Rechnung ergibt: Die Solaranlage lohnt sich nach 10 Jahren. Welche Annahme steckt darin?", richtig: "Die Sonne scheint jedes Jahr ähnlich.", falsch: [WG("Die Anlage hält genau 10 Jahre.", "Dann wäre am Ende nichts gewonnen. Welche Annahme über das Wetter ist nötig?"), WG("Strom wird kostenlos.", "Die Ersparnis entsteht, weil Strom etwas kostet. Welche Annahme ist nötig?")], hint: "Wovon hängt der jährliche Ertrag der Anlage ab?", erklaerung: "Die Rechnung nimmt an, dass jedes Jahr etwa gleich viel Sonne scheint. Schlechte Jahre verlängern die Zeit." },
  { frage: "Ein Gerät spart 50 € im Jahr, hält 5 Jahre und kostet 400 €. Lohnt es sich finanziell?", richtig: "Nein, es spart nur 250 €.", falsch: [WG("Ja, es spart jedes Jahr Geld.", "Rechne die Ersparnis über die ganze Lebensdauer. Ist sie größer als der Preis?"), WG("Ja, nach 8 Jahren.", "Hält das Gerät 8 Jahre?")], hint: "Wie viel spart das Gerät in seiner ganzen Lebensdauer?", erklaerung: "In 5 Jahren spart es 5 · 50 € = 250 €. Das ist weniger als der Preis von 400 €." },
  { frage: "Ein Ferienhaus wird nur im Juli bewohnt. Warum spart eine Dämmung dort wenig?", richtig: "Dort wird kaum geheizt.", falsch: [WG("Dämmung wirkt im Sommer nicht.", "Eine Dämmung behindert den Energiefluss immer. Wofür wird im Ferienhaus kaum Energie gebraucht?"), WG("Das Haus ist zu klein.", "Auch kleine Häuser brauchen Heizenergie. Was ist bei diesem Haus besonders?")], hint: "Wofür spart eine Dämmung vor allem Energie?", erklaerung: "Eine Dämmung spart vor allem Heizenergie. Wird kaum geheizt, gibt es wenig zu sparen." },
  { frage: "Was ist bei einer Sparmaßnahme neben dem Geld noch wichtig?", richtig: "Weniger CO₂ bei der Stromerzeugung.", falsch: [WG("Nur der Preis im Laden.", "Was entsteht bei der Erzeugung von Strom aus Kohle oder Gas?"), WG("Wie schwer das Gerät ist.", "Die Masse spielt kaum eine Rolle. Was entsteht bei der Erzeugung von Strom aus Kohle oder Gas?")], hint: "Was entsteht in Kohle- und Gaskraftwerken?", erklaerung: "Weniger Energiebedarf heißt auch weniger CO₂ aus Kraftwerken." },
];

/** Stufe 1: Maßnahmen, die Energie sparen, und solche, die es nicht tun (mit Grund) */
const SPAR_GUT = [
  "Beim Lüften das Fenster kurz ganz öffnen.", "Beim Kochen einen Deckel auf den Topf legen.", "Eine Glühlampe durch eine LED-Lampe ersetzen.", "Den Fernseher nachts ganz ausschalten.",
  "Die Wäsche auf der Leine trocknen.", "Für kurze Wege das Fahrrad nehmen.", "Das Dach dämmen.", "Kürzer duschen.",
];
const SPAR_SCHLECHT: [string, string][] = [
  ["Das Fenster stundenlang gekippt lassen.", "Durch das gekippte Fenster strömt ständig warme Luft hinaus. Wird dann weniger geheizt?"],
  ["Beim Heizen das Fenster offen lassen.", "Die zusätzliche Energie strömt durch das Fenster hinaus. Spart das etwas?"],
  ["Den Topf beim Kochen offen lassen.", "Ohne Deckel steigen Dampf und warme Luft auf. Was geschieht mit der Energie?"],
  ["Den Fernseher im Standby lassen.", "Auch im Standby nimmt das Gerät Energie auf. Ist das sparsam?"],
  ["Die Wäsche im Trockner trocknen.", "Der Trockner heizt mit elektrischer Energie. Wie trocknet Wäsche ohne Strom?"],
  ["Die Heizung bei offenem Fenster höher drehen.", "Dann fließt noch mehr Energie hinaus. Ist das sparsam?"],
  ["Heißer duschen als nötig.", "Heißeres Wasser braucht mehr Energie zum Erwärmen. Spart das?"],
  ["Für 500 m das Auto nehmen.", "Ein Auto bewegt viel Masse mit. Womit kommst du mit weniger Energie ans Ziel?"],
];
function sparAuswahl(rng: Rng): Gen {
  const nGut = pick(rng, [1, 2, 3]);
  const alle = shuffled(rng, [...sample(rng, SPAR_GUT, nGut).map((text) => ({ text, grund: "" })), ...sample(rng, SPAR_SCHLECHT, 4 - nGut).map(([text, grund]) => ({ text, grund }))]);
  const answer = alle.map((o, i) => (o.grund ? -1 : i)).filter((i) => i >= 0);
  return {
    intro: [],
    steps: [schritt("Welche Maßnahmen sparen Energie? Es können mehrere sein.", [{
      t: "choice", multiple: true, options: alle.map((o) => o.text), answer,
      mistakes: alle.flatMap((o, option) => (o.grund ? [{ option, message: o.grund }] : answer.length > 1 ? [{ option, message: "Du hast eine sparsame Maßnahme ausgelassen. Wo fließt dabei weniger Energie ungenutzt weg?" }] : [])),
    }], "Frage bei jeder Maßnahme: Fließt dadurch weniger Energie ungenutzt weg oder wird weniger gebraucht?", `Sparsam ist: ${answer.map((i) => alle[i]!.text).join(" ")}`)],
    context: `entwertung-sparen 1 ${alle.map((o) => o.text.slice(0, 18)).join("|")}`,
  };
}

/** Stufe 3: Amortisationszeit; Kosten und Ersparnis je Maßnahme gekoppelt, die Jahre sind ganzzahlig */
function sparAmortisation(rng: Rng): Gen {
  const m = pick(rng, [
    { name: "Eine Dachdämmung", spar: [400, 500, 600], jahre: [10, 15, 20] },
    { name: "LED-Lampen für die ganze Wohnung", plural: true, spar: [30, 40, 60], jahre: [1, 2, 3] },
    { name: "Ein sparsamer Kühlschrank", mehr: true, spar: [30, 40, 50], jahre: [4, 6, 8] },
    { name: "Eine Solaranlage", spar: [800, 1000, 1200], jahre: [8, 10, 12] },
    { name: "Neue Fenster", plural: true, spar: [300, 400, 500], jahre: [20, 25, 30] },
  ] as const);
  const spar = pick(rng, m.spar);
  const jahre = pick(rng, m.jahre);
  const kosten = spar * jahre;
  const satz = "mehr" in m
    ? `${m.name} kostet ${zahl(kosten)} € mehr und spart jedes Jahr ${zahl(spar)} € Energiekosten.`
    : `${m.name} ${"plural" in m ? "kosten" : "kostet"} ${zahl(kosten)} € und ${"plural" in m ? "sparen" : "spart"} jedes Jahr ${zahl(spar)} € Energiekosten.`;
  const rechnung = schritt(`${satz} Nach wie vielen Jahren hat sich die Maßnahme bezahlt gemacht?`, [{ t: "text", parts: ["Nach ", zahlGap(jahre, { fehler: [
    { wert: kosten - spar, frage: "Du hast abgezogen. Wie oft passt die jährliche Ersparnis in die Kosten?" },
    { wert: jahre * 2, frage: "Teile die Kosten durch die Ersparnis je Jahr. Stimmt dein Ergebnis?" },
  ] }), " Jahren."] }], "Wie oft passt die jährliche Ersparnis in die Kosten?", `${zahl(kosten)} € : ${zahl(spar)} € pro Jahr = ${zahl(jahre)} Jahre`);
  const grenze = fragen(SPAR_GRENZEN, rng, 1);
  return { intro: [], steps: [rechnung, ...grenze.steps], context: `entwertung-sparen 3 ${m.name} ${spar} ${jahre} ${grenze.context}` };
}

function entwertungSparmassnahmen(level: Level, rng: Rng): Gen {
  if (level === 1) return sparAuswahl(rng);
  if (level === 3) return sparAmortisation(rng);
  const geraet = pick(rng, [
    { name: "eine Glühlampe", ersatz: "eine LED-Lampe", pAlt: [40, 60, 75, 100], pNeu: [4, 6, 9, 12], zeiten: [10, 20, 50, 100, 200] },
    { name: "eine Halogenlampe", ersatz: "einen LED-Spot", pAlt: [50, 70, 100, 150], pNeu: [5, 7, 10, 15], zeiten: [5, 10, 25, 50, 150] },
    { name: "ein Flutlichtstrahler", ersatz: "einen LED-Fluter", pAlt: [200, 300, 400, 500], pNeu: [20, 30, 40, 50], zeiten: [4, 8, 12, 20, 40] },
    { name: "ein alter Röhrenmonitor", ersatz: "einen sparsamen Flachbildschirm", pAlt: [80, 100, 120, 150], pNeu: [15, 20, 25, 30], zeiten: [8, 10, 20, 50, 80] },
  ]);
  const P_alt = pick(rng, geraet.pAlt);
  const P_neu = pick(rng, geraet.pNeu);
  const t = pick(rng, geraet.zeiten);
  const alt = geraet.name.charAt(0).toUpperCase() + geraet.name.slice(1);
  return rechne({
    kontext: `entwertung-sparen 2 ${geraet.name} ${P_alt}`,
    aufgabe: `${alt} mit ${zahl(P_alt)} W wird durch ${geraet.ersatz} mit ${zahl(P_neu)} W ersetzt. Wie viel Energie spart man in ${zahl(t)} h Betrieb?`,
    gegeben: [G("P_alt", "Leistung alt", P_alt, "W"), G("P_neu", "Leistung neu", P_neu, "W"), G("t", "Zeit", t, "h")],
    gesucht: ["E", "Ersparnis", "Wh"],
    formel: F9("E = (P_{alt} - P_{neu}) \\cdot t", "(P_alt - P_neu)*t", ["E", "P_alt", "P_neu", "t"], [
      vertauscht("E = (P_{alt} + P_{neu}) \\cdot t", "Gespart wird nur der Unterschied. Darf man die Leistungen dann addieren?"),
      vertauscht("E = P_{alt} \\cdot t", "Das neue Gerät nimmt auch Energie auf. Ist das schon die Ersparnis?"),
    ], undefined, "Um wie viel Watt ist das neue Gerät sparsamer? Wie lange läuft es?"),
    antwort: "Man spart {wert}.",
    zusammen: true,
  }, level, rng);
}

// ---------------------------------------------------------------------------
// 1.11 Elektrische Energie und Leistung

/** Geräte mit passender Spannung (V) und Stromstärke (A) */
const STROM_GERAETE: { name: string; U: number; I: number[] }[] = [
  { name: "Ein Fahrradlicht", U: 6, I: [0.4, 0.5] },
  { name: "Ein Handy am Ladegerät", U: 5, I: [1, 2] },
  { name: "Ein Tablet am Ladegerät", U: 9, I: [1.5, 2] },
  { name: "Ein LED-Lichtband", U: 12, I: [1, 1.5, 2] },
  { name: "Ein Spielzeugauto", U: 6, I: [0.5, 1, 1.5] },
  { name: "Ein Akkuschrauber", U: 18, I: [2, 3, 4] },
  { name: "Ein E-Scooter", U: 36, I: [5, 8] },
  { name: "Ein Modellbau-Motor", U: 12, I: [2, 3] },
  { name: "Eine Taschenlampe", U: 4.5, I: [0.2, 0.4, 0.5] },
  { name: "Eine Klingel", U: 12, I: [0.4, 0.5] },
  { name: "Ein kleiner USB-Ventilator", U: 5, I: [0.2, 0.4, 0.5] },
  { name: "Ein Autoscheinwerfer", U: 12, I: [4, 5] },
  { name: "Ein Staubsauger", U: 230, I: [3, 4] },
  { name: "Ein Föhn", U: 230, I: [5, 8] },
  { name: "Ein Bügeleisen", U: 230, I: [6, 8] },
];
/** Geräte an einer Steckdosenleiste (W) */
const LEISTE_GERAETE: [string, number][] = [
  ["ein Wasserkocher", 2000], ["ein Toaster", 900], ["eine Mikrowelle", 800], ["ein Föhn", 1800], ["ein Heizlüfter", 2000],
  ["eine Kaffeemaschine", 1200], ["ein Bügeleisen", 2200], ["ein Staubsauger", 900], ["ein Computer", 300], ["ein Fernseher", 100],
];

function elleistungBerechnen(level: Level, rng: Rng): Gen {
  if (level === 3) return sicherungPruefen(rng);
  const g = pick(rng, STROM_GERAETE);
  const I = pick(rng, g.I);
  const P = Number((g.U * I).toPrecision(4));
  if (level === 1) {
    return rechne({
      kontext: `elleistung 1 ${g.name} ${g.U} ${I}`,
      aufgabe: `${g.name} wird mit ${zahl(g.U)} V betrieben. Es fließt eine Stromstärke von ${zahl(I)} A. Wie groß ist die Leistung?`,
      gegeben: [G("U", "Spannung", g.U, "V"), G("I", "Stromstärke", I, "A")],
      gesucht: ["P", "Leistung", "W"],
      formel: F9("P = U \\cdot I", "U*I", ["P", "U", "I"], [
        vertauscht("P = U / I", "Du hast geteilt. Wird die Leistung größer oder kleiner, wenn mehr Strom fließt?"),
        vertauscht("P = I / U", "Du hast geteilt. Wird die Leistung größer oder kleiner, wenn die Spannung steigt?"),
      ], undefined, "Die Leistung ist Spannung mal Stromstärke."),
      antwort: "Die Leistung beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
    }, level, rng);
  }
  if (rng() < 0.5) {
    return rechne({
      kontext: `elleistung 2 I ${g.name} ${P}`,
      aufgabe: `${g.name} mit ${zahl(P)} W wird mit ${zahl(g.U)} V betrieben. Wie groß ist die Stromstärke?`,
      gegeben: [G("P", "Leistung", P, "W"), G("U", "Spannung", g.U, "V")],
      gesucht: ["I", "Stromstärke", "A"],
      formel: F9("P = U \\cdot I", "U*I", ["P", "U", "I"], [
        vertauscht("I = U / P", "Spannung und Leistung sind vertauscht. Fließt bei einem stärkeren Gerät mehr oder weniger Strom?"),
        vertauscht("I = P \\cdot U", "Du hast mit der Spannung malgenommen. Fließt für dieselbe Leistung bei höherer Spannung mehr oder weniger Strom?"),
      ], "P/U", "Wird die Leistung größer oder kleiner, wenn Spannung oder Stromstärke steigen?"),
      antwort: "Die Stromstärke beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  return rechne({
    kontext: `elleistung 2 U ${g.name} ${P}`,
    aufgabe: `${g.name} mit ${zahl(P)} W wird mit ${zahl(I)} A betrieben. Wie groß ist die Spannung?`,
    gegeben: [G("P", "Leistung", P, "W"), G("I", "Stromstärke", I, "A")],
    gesucht: ["U", "Spannung", "V"],
    formel: F9("P = U \\cdot I", "U*I", ["P", "U", "I"], [
      vertauscht("U = I / P", "Stromstärke und Leistung sind vertauscht. Braucht ein stärkeres Gerät bei gleichem Strom mehr oder weniger Spannung?"),
      vertauscht("U = P \\cdot I", "Du hast mit der Stromstärke malgenommen. Braucht man für dieselbe Leistung bei größerem Strom mehr oder weniger Spannung?"),
    ], "P/I", "Wird die Leistung größer oder kleiner, wenn Spannung oder Stromstärke steigen?"),
    antwort: "Die Spannung beträgt {wert}.",
    zusammen: true,
  }, level, rng);
}

/** Stufe 3: mehrere Geräte an einer Steckdosenleiste, hält die Sicherung? Beide Antworten kommen vor. */
function sicherungPruefen(rng: Rng): Gen {
  const sicherung = pick(rng, [10, 16]);
  const loest = rng() < 0.5;
  const kombis = LEISTE_GERAETE.flatMap((a, i) => LEISTE_GERAETE.slice(i + 1).flatMap((b, j) => [[a, b], ...LEISTE_GERAETE.slice(i + j + 2).map((c) => [a, b, c])]))
    .filter((k) => { const I = k.reduce((x, g) => x + g[1], 0) / 230; return Math.abs(I - sicherung) > 0.8 && (I > sicherung) === loest; });
  const geraete = pick(rng, kombis);
  const P = geraete.reduce((x, g) => x + g[1], 0);
  const I = Number((P / 230).toPrecision(3));
  const liste = geraete.map((g) => `${g[0]} (${zahl(g[1])} W)`);
  return {
    intro: [{ t: "text", parts: [`An einer Steckdosenleiste laufen gleichzeitig ${liste.slice(0, -1).join(", ")} und ${liste[liste.length - 1]}. Die Netzspannung ist 230 V, die Sicherung hält ${zahl(sicherung)} A aus.`] }],
    steps: [
      schritt("Wie groß ist die gesamte Leistung?", [zahlFeld(P, "W", { label: "$P =$", relTolerance: 0.005 })], "Alle Geräte laufen zugleich. Was machst du mit ihren Leistungen?", `${geraete.map((g) => `${zahl(g[1])} W`).join(" + ")} = ${zahl(P)} W`),
      schritt("Welche Stromstärke fließt in der Zuleitung?", [zahlFeld(I, "A", { label: "$I =$", relTolerance: 0.02, fehler: [
        { wert: 230 / P, frage: "Spannung und Leistung sind vertauscht. Fließt bei stärkeren Geräten mehr oder weniger Strom?" },
        { wert: P * 230, frage: "Du hast malgenommen. Wie bekommst du I aus P = U · I?" },
      ] })], "Nutze P = U · I und löse nach I auf.", `I = ${zahl(P)} W : 230 V = ${zahl(I)} A`),
      schritt("Hält die Sicherung?", [wahl(rng, loest ? "Nein, sie löst aus." : "Ja, sie hält.", [
        WG(loest ? "Ja, sie hält." : "Nein, sie löst aus.", `Vergleiche deine Stromstärke mit ${zahl(sicherung)} A. Was ist größer?`),
      ])], "Vergleiche die Stromstärke mit dem Wert der Sicherung.", `${zahl(I)} A ${loest ? "ist größer" : "ist kleiner"} als ${zahl(sicherung)} A.`),
    ],
    context: `elleistung 3 ${sicherung} ${geraete.map((g) => g[0]).join("|")}`,
  };
}

/** Geräte mit passender Leistung (W) und Laufzeit (h) */
interface EGeraet { name: string; P: number[]; t: number[] }
const E_WH: EGeraet[] = [
  { name: "Eine LED-Lampe", P: [5, 8, 10], t: [2, 4, 6, 8] }, { name: "Ein Radio", P: [10, 15], t: [2, 3, 5, 6] }, { name: "Ein Laptop", P: [40, 50, 60], t: [2, 4, 6, 8] },
  { name: "Ein Ventilator", P: [40, 50], t: [3, 4, 5, 6] }, { name: "Ein Monitor", P: [20, 25, 30], t: [3, 5, 8] }, { name: "Eine Spielekonsole", P: [100, 150], t: [1, 2, 3] },
  { name: "Ein Router", P: [8, 10], t: [10, 12, 24] }, { name: "Ein Handy-Ladegerät", P: [10, 20], t: [1, 2, 3] }, { name: "Ein Fernseher", P: [80, 100, 120], t: [1, 2, 3, 5] },
  { name: "Ein Beamer", P: [200, 300], t: [2, 3] }, { name: "Ein Lötkolben", P: [30, 40, 60], t: [2, 3] }, { name: "Eine Nähmaschine", P: [80, 100], t: [2, 3, 4] },
];
const E_KWH: (EGeraet & { zeitraum: string })[] = [
  { name: "Ein Heizlüfter", P: [1000, 2000], t: [3, 5, 10], zeitraum: "in einer Woche" }, { name: "Ein Backofen", P: [2000, 2500, 3000], t: [2, 3, 4], zeitraum: "in einer Woche" },
  { name: "Ein Wasserkocher", P: [2000, 2200], t: [2, 3, 4], zeitraum: "im Monat" }, { name: "Ein Staubsauger", P: [800, 900], t: [4, 5, 8], zeitraum: "im Monat" },
  { name: "Ein Wäschetrockner", P: [2500, 3000], t: [5, 8, 10], zeitraum: "im Monat" }, { name: "Ein Föhn", P: [1500, 1800], t: [2, 3, 4], zeitraum: "im Monat" },
  { name: "Ein Bügeleisen", P: [1800, 2200], t: [3, 4, 5], zeitraum: "im Monat" }, { name: "Eine Spülmaschine", P: [1800, 2000], t: [10, 15, 20], zeitraum: "im Monat" },
  { name: "Ein Klimagerät", P: [1000, 1500], t: [20, 30, 40], zeitraum: "im Sommer" }, { name: "Ein Elektro-Rasenmäher", P: [1200, 1600], t: [8, 10, 12], zeitraum: "im Sommer" },
];
const E_JAHR: EGeraet[] = [
  { name: "Ein WLAN-Router", P: [8, 10, 12], t: [8760] }, { name: "Ein Fernseher im Standby", P: [2, 3, 5], t: [6000, 7000] }, { name: "Ein Kühlschrank-Kompressor", P: [80, 100], t: [2500, 3000] },
  { name: "Eine Aquariumpumpe", P: [5, 8, 10], t: [8760] }, { name: "Eine Heizungspumpe", P: [25, 40, 60], t: [4000, 5000, 6000] }, { name: "Ein kleiner Heimserver", P: [20, 30, 50], t: [8760] },
  { name: "Ein Radiowecker", P: [2, 3], t: [8760] }, { name: "Eine Türklingel mit Kamera", P: [3, 4, 5], t: [8760] }, { name: "Eine Überwachungskamera", P: [5, 8, 10], t: [8760] },
  { name: "Ein Smarthome-Zentralgerät", P: [3, 5], t: [8760] },
];
const E_FORMEL = () => F9("E = P \\cdot t", "P*t", ["E", "P", "t"], [
  vertauscht("E = P / t", "Du hast durch die Zeit geteilt. Überträgt ein Gerät in längerer Zeit mehr oder weniger Energie?"),
  vertauscht("E = t / P", "Du hast durch die Leistung geteilt. Überträgt ein stärkeres Gerät mehr oder weniger Energie?"),
], undefined, "Überträgt ein Gerät mit größerer Leistung in derselben Zeit mehr oder weniger Energie?");

function elenergieBerechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const g = pick(rng, E_WH);
    const P = pick(rng, g.P), t = pick(rng, g.t);
    return rechne({
      kontext: `elenergie 1 ${g.name} ${P} ${t}`,
      aufgabe: `${g.name} mit ${zahl(P)} W läuft ${zahl(t)} h. Wie viel elektrische Energie nimmt das Gerät auf?`,
      gegeben: [G("P", "Leistung", P, "W"), G("t", "Zeit", t, "h")],
      gesucht: ["E", "Energie", "Wh"],
      formel: E_FORMEL(),
      antwort: "Die Energie beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const g = pick(rng, E_KWH);
    const P = pick(rng, g.P), t = pick(rng, g.t);
    return rechne({
      kontext: `elenergie 2 ${g.name} ${P} ${t}`,
      aufgabe: `${g.name} mit ${zahl(P)} W läuft ${g.zeitraum} ${zahl(t)} h. Wie viel elektrische Energie nimmt das Gerät auf?`,
      gegeben: [G("P", "Leistung", P, "W"), G("t", "Zeit", t, "h")],
      gesucht: ["E", "Energie", "kWh"],
      formel: E_FORMEL(),
      antwort: "Die Energie beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const g = pick(rng, E_JAHR);
  const P = pick(rng, g.P), t = pick(rng, g.t);
  const preis = 0.3;
  const E_kWh = (P * t) / 1000;
  const kosten = Number((E_kWh * preis).toFixed(2));
  const basis = rechne({
    kontext: `elenergie 3 ${g.name} ${P} ${t}`,
    aufgabe: `${g.name} mit ${zahl(P)} W läuft ${zahl(t)} h im Jahr. Wie viel Energie nimmt das Gerät auf, und was kostet das bei ${euro(preis)} je kWh?`,
    gegeben: [G("P", "Leistung", P, "W"), G("t", "Zeit", t, "h")],
    gesucht: ["E", "Energie", "kWh"],
    formel: E_FORMEL(),
    antwort: "Die Energie beträgt {wert}.",
    zusammen: true,
  }, level, rng);
  return { intro: basis.intro, steps: [...basis.steps, schritt("Was kostet die Energie?", [{ t: "text", parts: ["Kosten: ", zahlGap(kosten, { unit: "€", decimal: true, relTolerance: 0.02 })] }], "Die Kosten sind Energie mal Preis.", `Kosten = Energie · Preis:\nK = ${zahl(E_kWh, 4)} kWh · ${euro(preis)} je kWh = ${euro(kosten)}`)], context: `elenergie 3 ${g.name} ${P} ${t}` };
}

/** elenergie-geraete-vergleich (Katalog 1.11): Stufe 1 Gerät mit höherem Bedarf je Stunde, Stufe 2 Gesamtenergie bei verschiedenen Betriebszeiten,
 *  Stufe 3 Glühlampe, Halogenlampe und LED nach Kosten */
const GERAETE_P: { name: string; art: string; P: number }[] = [
  { name: "Wasserkocher", art: "Der", P: 2000 }, { name: "Toaster", art: "Der", P: 1000 }, { name: "Bügeleisen", art: "Das", P: 1800 },
  { name: "Heizlüfter", art: "Der", P: 2300 }, { name: "Staubsauger", art: "Der", P: 800 }, { name: "Mikrowelle", art: "Die", P: 900 },
  { name: "Fernseher", art: "Der", P: 100 }, { name: "Laptop", art: "Der", P: 50 }, { name: "Spielkonsole", art: "Die", P: 150 },
  { name: "LED-Lampe", art: "Die", P: 8 }, { name: "Glühlampe", art: "Die", P: 60 }, { name: "Föhn", art: "Der", P: 1500 },
];

const KURZ_GERAETE = ["Wasserkocher", "Toaster", "Bügeleisen", "Staubsauger", "Mikrowelle", "Föhn"];

function geraeteVergleichL1(rng: Rng): Gen {
  const a = pick(rng, GERAETE_P);
  const b = pick(rng, GERAETE_P.filter((g) => g.P !== a.P));
  // Geräte, die nur kurz laufen: die Zeit gilt dann zusammengerechnet für einen Monat
  const kurz = [a, b].some((g) => KURZ_GERAETE.includes(g.name));
  const t = pick(rng, kurz ? [2, 3, 4] : [0.5, 2, 3]);
  const dauer = t === 0.5 ? "eine halbe Stunde" : `${zahl(t)} Stunden`;
  const pText = (P: number) => (P >= 1000 ? `${zahl(P / 1000)} kW` : `${zahl(P)} W`);
  const gemischt = (a.P >= 1000) !== (b.P >= 1000);
  const [gross, klein] = a.P > b.P ? [a, b] : [b, a];
  const kw = gross.P >= 1000 ? gross : klein.P >= 1000 ? klein : undefined;
  return {
    intro: [{ t: "text", parts: [`${a.art} ${a.name} hat eine Leistung von ${pText(a.P)}, ${b.art.toLowerCase()} ${b.name} von ${pText(b.P)}. ${kurz ? "Im Monat laufen beide jeweils" : "An einem Tag laufen beide jeweils"} ${dauer}.`] }],
    steps: [
      schritt("Welches Gerät nimmt mehr Energie auf?", [wahl(rng, `${gross.art} ${gross.name}.`, [
        WG(`${klein.art} ${klein.name}.`, gemischt && kw ? `Vergleiche in derselben Einheit. Wie viel Watt sind ${pText(kw.P)}?` : "Bei gleicher Zeit: Welches Gerät hat die größere Leistung?"),
        WG("Beide gleich viel.", "Die Leistungen sind verschieden. Was folgt bei gleicher Zeit für die Energie?"),
      ])], gemischt ? "Rechne beide Leistungen in Watt um und vergleiche." : "Bei gleicher Zeit: Was sagt die Leistung über die Energie?", `${gross.art} ${gross.name} hat die größere Leistung (${zahl(gross.P)} W). Bei gleicher Zeit nimmt ${gross.art === "Der" ? "er" : gross.art === "Die" ? "sie" : "es"} mehr Energie auf.`),
      schritt(`Wie viel Energie nimmt ${gross.art.toLowerCase()} ${gross.name} in dieser Zeit auf?`, [zahlFeld(gross.P * t, "Wh", { label: "$E =$", relTolerance: 0.01, fehler: [
        { wert: gross.P, frage: "Das ist die Leistung. Wie lange läuft das Gerät?" },
        { wert: (gross.P * t) / 1000, frage: "Das ist der Wert in kWh. Hast du die passende Einheit gewählt?" },
      ] })], "Energie = Leistung mal Zeit, die Zeit in Stunden.", `E = ${zahl(gross.P)} W · ${zahl(t)} h = ${zahl(gross.P * t)} Wh`),
    ],
    context: `elenergie-geraete 1 ${a.name} ${b.name} ${t}`,
  };
}

/** Stufe 2: ein starkes Gerät kurz, ein schwaches lange; je Paar gekoppelte Zeiten, damit beide Geräte gewinnen können */
const GERAETE_PAARE = [
  { a: { name: "Föhn", art: "Der", P: 2000 }, ta: [6, 12, 15, 30], b: { name: "Fernseher", art: "Der", P: 100 }, tb: [2, 3, 4, 6, 8] },
  { a: { name: "Wasserkocher", art: "Der", P: 2000 }, ta: [3, 6, 9, 12], b: { name: "WLAN-Router", art: "Der", P: 10 }, tb: [12, 24, 36] },
  { a: { name: "Staubsauger", art: "Der", P: 800 }, ta: [15, 30, 45], b: { name: "Laptop", art: "Der", P: 50 }, tb: [4, 6, 8, 10] },
  { a: { name: "Mikrowelle", art: "Die", P: 1000 }, ta: [3, 6, 12], b: { name: "LED-Lampe", art: "Die", P: 10 }, tb: [6, 8, 15, 25] },
  { a: { name: "Heizlüfter", art: "Der", P: 2000 }, ta: [15, 30, 45], b: { name: "Spielkonsole", art: "Die", P: 150 }, tb: [2, 4, 6] },
] as const;

function geraeteVergleichL2(rng: Rng): Gen {
  const p = pick(rng, GERAETE_PAARE);
  const ta = pick(rng, p.ta);
  let tb: number = pick(rng, p.tb);
  const Ea = (p.a.P * ta) / 60;
  for (let i = 0; i < 10 && p.b.P * tb === Ea; i++) tb = pick(rng, p.tb);
  if (p.b.P * tb === Ea) tb = p.tb.find((x) => p.b.P * x !== Ea) ?? tb;
  const Eb = p.b.P * tb;
  const [mehr, weniger] = Ea > Eb ? [p.a, p.b] : [p.b, p.a];
  return {
    intro: [{ t: "text", parts: ["Fülle die Tabelle aus. Welches Gerät nimmt mehr Energie auf?"] }],
    steps: [
      schritt("Berechne die Energie jedes Geräts.", [tabelle(["Gerät", "Leistung", "Laufzeit", "Energie in Wh"], [
        [[p.a.name], [`${zahl(p.a.P)} W`], [`${zahl(ta)} min`], [zahlGap(Ea, { relTolerance: 0.01, fehler: [{ wert: p.a.P * ta, frage: "Du hast mit Minuten gerechnet. Wie viele Stunden sind das?" }] })]],
        [[p.b.name], [`${zahl(p.b.P)} W`], [`${zahl(tb)} h`], [zahlGap(Eb, { relTolerance: 0.01 })]],
      ], true)], `Energie = Leistung mal Zeit, die Zeit in Stunden. Wie viele Stunden sind ${zahl(ta)} min?`, `${p.a.name}: ${zahl(p.a.P)} W · ${zahl(ta / 60)} h = ${zahl(Ea)} Wh\n${p.b.name}: ${zahl(p.b.P)} W · ${zahl(tb)} h = ${zahl(Eb)} Wh`),
      schritt("Welches Gerät nimmt insgesamt mehr Energie auf?", [wahl(rng, `${mehr.art} ${mehr.name}.`, [
        WG(`${weniger.art} ${weniger.name}.`, mehr === p.b ? "Die Leistung ist größer, aber wie lange läuft das Gerät? Vergleiche die Energien." : "Das Gerät läuft lange, aber mit welcher Leistung? Vergleiche die Energien."),
        WG("Beide gleich viel.", "Vergleiche deine beiden Ergebnisse. Sind sie gleich?"),
      ])], "Vergleiche deine beiden Ergebnisse in Wh.", `${mehr.art} ${mehr.name} nimmt mehr Energie auf: ${zahl(Math.max(Ea, Eb))} Wh gegen ${zahl(Math.min(Ea, Eb))} Wh.`),
    ],
    context: `elenergie-geraete 2 ${p.a.name} ${ta} ${tb}`,
  };
}

/** Stufe 3: Lampen gleicher Helligkeit über ein Jahr; Stunden und Preis gewürfelt */
function geraeteVergleichL3(rng: Rng): Gen {
  const satz = pick(rng, [
    { hell: "gleich hell", G: 60, H: 42, L: 8 },
    { hell: "gleich hell", G: 75, H: 53, L: 10 },
    { hell: "gleich hell", G: 100, H: 70, L: 13 },
  ] as const);
  const alt = pick(rng, [{ name: "Glühlampe", P: satz.G }, { name: "Halogenlampe", P: satz.H }] as const);
  const h = pick(rng, [500, 800, 1000, 1500]);
  const preis = pick(rng, [0.3, 0.35, 0.4]);
  const Ealt = (alt.P * h) / 1000;
  const Eled = (satz.L * h) / 1000;
  const spar = Number(((Ealt - Eled) * preis).toFixed(2));
  return {
    intro: [{ t: "text", parts: [`Eine ${alt.name} (${zahl(alt.P)} W) und eine LED-Lampe (${zahl(satz.L)} W) leuchten ${satz.hell}. Eine Lampe brennt ${zahl(h)} Stunden im Jahr, 1 kWh kostet ${euro(preis)}.`] }],
    steps: [
      schritt(`Wie viel Energie nimmt die ${alt.name} in einem Jahr auf?`, [zahlFeld(Ealt, "kWh", { label: "$E =$", relTolerance: 0.01, fehler: [{ wert: alt.P * h, frage: "Das ist der Wert in Wh. Hast du die passende Einheit gewählt?" }] })], "Energie = Leistung mal Zeit.", `E = ${zahl(alt.P)} W · ${zahl(h)} h = ${zahl(alt.P * h)} Wh = ${zahl(Ealt)} kWh`),
      schritt("Wie viel Energie nimmt die LED-Lampe in einem Jahr auf?", [zahlFeld(Eled, "kWh", { label: "$E =$", relTolerance: 0.01 })], "Energie = Leistung mal Zeit.", `E = ${zahl(satz.L)} W · ${zahl(h)} h = ${zahl(satz.L * h)} Wh = ${zahl(Eled)} kWh`),
      schritt(`Wie viel Geld spart man im Jahr, wenn man die ${alt.name} durch die LED-Lampe ersetzt?`, [{ t: "text", parts: ["Ersparnis: ", zahlGap(spar, { unit: "€", decimal: true, relTolerance: 0.02 })] }], "Um wie viele kWh ist die LED sparsamer? Was kostet diese Energie?", `Ersparnis:\n(${zahl(Ealt)} kWh − ${zahl(Eled)} kWh) · ${euro(preis)} je kWh = ${euro(spar)}`),
    ],
    context: `elenergie-geraete 3 ${alt.name} ${satz.G} ${h} ${preis}`,
  };
}

function elenergieGeraeteVergleich(level: Level, rng: Rng): Gen {
  if (level === 1) return geraeteVergleichL1(rng);
  if (level === 2) return geraeteVergleichL2(rng);
  return geraeteVergleichL3(rng);
}

/** elwirkungsgrad-energiefluss (Katalog 1.11): Stufe 1 Fluss zuordnen (genutzt, ungenutzt), Stufe 2 fehlendes Band ergänzen,
 *  Stufe 3 Wirkungsgrade aus zwei Diagrammen und Alternative bewerten */
const EL_GERAETE: { name: string; genutzt: string; ungenutzt: string }[] = [
  { name: "LED-Lampe", genutzt: "Strahlungsenergie", ungenutzt: "thermische Energie" },
  { name: "Glühlampe", genutzt: "Strahlungsenergie", ungenutzt: "thermische Energie" },
  { name: "Wasserkocher", genutzt: "thermische Energie des Wassers", ungenutzt: "thermische Energie der Umgebung" },
  { name: "Bohrmaschine", genutzt: "Bewegungsenergie", ungenutzt: "thermische Energie und Schallenergie" },
  { name: "Lautsprecher", genutzt: "Schallenergie", ungenutzt: "thermische Energie" },
  { name: "Ventilator", genutzt: "Bewegungsenergie der Luft", ungenutzt: "thermische Energie und Schallenergie" },
  { name: "Elektromotor im E-Auto", genutzt: "Bewegungsenergie", ungenutzt: "thermische Energie" },
  { name: "Ladegerät am Akku", genutzt: "chemische Energie", ungenutzt: "thermische Energie" },
];
const EL_AUSWAHL = ["Strahlungsenergie", "Schallenergie", "Bewegungsenergie", "chemische Energie", "thermische Energie"];
function flussZuordnen(rng: Rng): Gen {
  const g = sample(rng, EL_GERAETE, 2);
  const lueck = (x: typeof EL_GERAETE[number], wahr: "genutzt" | "ungenutzt") => {
    const richtig = x[wahr];
    const andere = wahr === "genutzt" ? x.ungenutzt : x.genutzt;
    const rest = sample(rng, EL_AUSWAHL.filter((f) => !richtig.includes(f) && !andere.includes(f)), 2);
    return selectGap(rng, richtig, [andere, ...rest].map((text) => ({ text, grund: wahr === "genutzt" ? `Wofür benutzt man ${x.name === "Elektromotor im E-Auto" ? "den Motor" : "das Gerät"}?` : "Was entsteht nebenbei, obwohl man es nicht braucht?" })));
  };
  return {
    intro: [{ t: "text", parts: ["In jedes Gerät fließt elektrische Energie. Was wird genutzt, was nicht?"] }],
    steps: [schritt("Ergänze die Tabelle.", [tabelle(["Gerät", "genutzt", "ungenutzt"], g.map((x) => [[x.name], [lueck(x, "genutzt")], [lueck(x, "ungenutzt")]]), true)], "Wofür benutzt man das Gerät? Was wird dabei nebenbei warm oder laut?", g.map((x) => `${x.name}: genutzt ${x.genutzt}, ungenutzt ${x.ungenutzt}`).join("\n"))],
    context: `elwirkungsgrad 1 ${g.map((x) => x.name).join("|")}`,
  };
}

/** Stufe 2: Energien in einer Sekunde, je Gerät gekoppelt; ein Band fehlt */
const FLUSS_GERAETE = [
  { geraet: "eine Bohrmaschine", zu: 600, nutz: { name: "Bewegungsenergie", w: [330, 360, 390] }, extra: { name: "Schallenergie", w: [10, 20] } },
  { geraet: "einen Ventilator", zu: 50, nutz: { name: "Bewegungsenergie der Luft", w: [30, 35, 40] }, extra: { name: "Schallenergie", w: [1, 2] } },
  { geraet: "einen Lautsprecher", zu: 100, nutz: { name: "Schallenergie", w: [1, 2, 3] } },
  { geraet: "eine LED-Lampe", zu: 10, nutz: { name: "Strahlungsenergie", w: [2, 3, 4] } },
  { geraet: "einen Elektromotor", zu: 1000, nutz: { name: "Bewegungsenergie", w: [850, 900, 920] }, extra: { name: "Schallenergie", w: [5, 10] } },
  { geraet: "eine Glühlampe", zu: 60, nutz: { name: "Strahlungsenergie", w: [3, 4, 5] } },
  { geraet: "einen Wasserkocher", zu: 2000, nutz: { name: "thermische Energie des Wassers", w: [1700, 1800, 1850] } },
  { geraet: "einen Föhn", zu: 1500, nutz: { name: "thermische Energie der Luft", w: [1200, 1300] }, extra: { name: "Schallenergie", w: [5, 10] } },
] as const;

const FLUSS_ART: Record<string, EnergyForm> = { "Bewegungsenergie": "bewegung", "Bewegungsenergie der Luft": "bewegung", "Schallenergie": "schall", "Strahlungsenergie": "strahlung", "thermische Energie des Wassers": "thermisch", "thermische Energie der Luft": "thermisch" };
function flussL2(rng: Rng): Gen {
  const g = pick(rng, FLUSS_GERAETE);
  const nutz = pick(rng, g.nutz.w);
  const extra = "extra" in g ? { name: g.extra.name, w: pick(rng, g.extra.w) } : undefined;
  const restName = g.nutz.name.startsWith("thermische") ? "thermische Energie der Umgebung" : "thermische Energie";
  const rest = g.zu - nutz - (extra?.w ?? 0);
  const bild: SankeyBild = {
    eingang: { name: "elektrische Energie", art: "elektrisch" },
    baender: [
      { name: g.nutz.name, wert: nutz, art: FLUSS_ART[g.nutz.name]! },
      ...(extra ? [{ name: extra.name, wert: extra.w, art: FLUSS_ART[extra.name]! }] : []),
      { name: restName, wert: rest, art: "thermisch" as const, umgebung: true, verdeckt: true },
    ],
    werte: true, einheit: "J",
  };
  const eta = Number(((nutz / g.zu) * 100).toPrecision(3));
  return {
    intro: [{ t: "text", parts: [`Das Energieflussdiagramm zeigt ${g.geraet}. Es gilt für eine Sekunde.`] }],
    steps: [
      schritt(`Wie groß ist die fehlende ${restName}? Ergänze das Band.`, [{ t: "sankey", draw: { gap: "sankey", modus: "zahl", bild }, kompakt: true }], "Alles, was hineinfließt, kommt auch wieder heraus.", `${zahl(g.zu)} J − ${zahl(nutz)} J${extra ? ` − ${zahl(extra.w)} J` : ""} = ${zahl(rest)} J`),
      schritt("Wie groß ist der Wirkungsgrad?", [{ t: "sankey", bild, kompakt: true }, zahlFeld(eta, "%", { label: "$\\eta =$", relTolerance: 0.01, fehler: [{ wert: (rest / g.zu) * 100, frage: "Das ist der Anteil, der nicht genutzt wird. Welcher Anteil ist genutzt?" }] })], "Welcher Anteil der zugeführten Energie wird genutzt?", `η = ${zahl(nutz)} J : ${zahl(g.zu)} J = ${zahl(eta)} %`),
    ],
    context: `elwirkungsgrad 2 ${g.geraet} ${nutz} ${extra?.w ?? 0}`,
  };
}

/** Stufe 3: zwei Geräte mit gleichem Nutzen; Wirkungsgrade berechnen und die Alternative bewerten */
const FLUSS_VERGLEICH = [
  { art: "strahlung" as EnergyForm, nutzName: "Strahlungsenergie", nutzen: "leuchten gleich hell", a: { nom: "eine Glühlampe", titel: "Glühlampe", gen: "der Glühlampe", zu: [40, 60, 75, 100] }, b: { nom: "eine LED-Lampe", titel: "LED-Lampe", gen: "der LED-Lampe", faktor: [0.12, 0.15] }, etaA: 0.05 },
  { art: "strahlung" as EnergyForm, nutzName: "Strahlungsenergie", nutzen: "leuchten gleich hell", a: { nom: "eine Halogenlampe", titel: "Halogenlampe", gen: "der Halogenlampe", zu: [30, 40, 60, 80] }, b: { nom: "eine LED-Lampe", titel: "LED-Lampe", gen: "der LED-Lampe", faktor: [0.2, 0.25] }, etaA: 0.08 },
  { art: "bewegung" as EnergyForm, nutzName: "Bewegungsenergie", nutzen: "pumpen gleich viel Wasser", a: { nom: "eine alte Pumpe", titel: "alte Pumpe", gen: "der alten Pumpe", zu: [500, 800, 1000, 1500] }, b: { nom: "eine neue Pumpe", titel: "neue Pumpe", gen: "der neuen Pumpe", faktor: [0.75, 0.8] }, etaA: 0.6 },
  { art: "bewegung" as EnergyForm, nutzName: "Bewegungsenergie", nutzen: "pumpen gleich viel Wasser", a: { nom: "eine alte Heizungspumpe", titel: "alte Heizungspumpe", gen: "der alten Heizungspumpe", zu: [40, 60, 80, 100] }, b: { nom: "eine neue Heizungspumpe", titel: "neue Heizungspumpe", gen: "der neuen Heizungspumpe", faktor: [0.5, 0.6] }, etaA: 0.4 },
] as const;

function flussL3(rng: Rng): Gen {
  const v = pick(rng, FLUSS_VERGLEICH);
  const zuA = pick(rng, v.a.zu);
  const nutz = Number((zuA * v.etaA).toPrecision(3));
  const zuB = Number((zuA * pick(rng, v.b.faktor)).toPrecision(3));
  const etaA = Number(((nutz / zuA) * 100).toPrecision(3));
  const etaB = Number(((nutz / zuB) * 100).toPrecision(3));
  const bild = (titel: string, zu: number): Content => ({
    t: "sankey", kompakt: true, bild: {
      titel: cap(titel), bezug: zuA, werte: true, einheit: "J", eingang: { name: "zugeführt", art: "elektrisch" },
      baender: [{ name: v.nutzName, wert: nutz, art: v.art }, { name: "Umgebung", wert: Number((zu - nutz).toPrecision(4)), art: "thermisch", umgebung: true }],
    },
  });
  const spar = Number((zuA - zuB).toPrecision(4));
  return {
    intro: [{ t: "text", parts: [`${cap(v.a.nom)} und ${v.b.nom} ${v.nutzen}. Die Diagramme gelten für eine Sekunde.`] }, bild(v.a.titel, zuA), bild(v.b.titel, zuB)],
    steps: [
      schritt(`Wie groß ist der Wirkungsgrad ${v.a.gen}?`, [zahlFeld(etaA, "%", { label: "$\\eta =$", relTolerance: 0.02, fehler: [{ wert: (zuA / nutz) * 100, frage: "Du hast den Kehrwert gerechnet. Was steht beim Wirkungsgrad oben, die genutzte oder die zugeführte Energie?" }] })], "Wirkungsgrad = genutzte Energie durch zugeführte Energie.", `η = ${zahl(nutz)} J : ${zahl(zuA)} J = ${zahl(etaA)} %`),
      schritt(`Wie groß ist der Wirkungsgrad ${v.b.gen}?`, [zahlFeld(etaB, "%", { label: "$\\eta =$", relTolerance: 0.02 })], "Wirkungsgrad = genutzte Energie durch zugeführte Energie.", `η = ${zahl(nutz)} J : ${zahl(zuB)} J = ${zahl(etaB)} %`),
      schritt("Wie viel Energie spart man je Sekunde, wenn man das neue Gerät nimmt?", [zahlFeld(spar, "J", { label: "$E =$", relTolerance: 0.01, fehler: [
        { wert: zuB - nutz, frage: "Das geht beim neuen Gerät an die Umgebung. Wie viel weniger muss insgesamt hineinfließen?" },
        { wert: zuA - nutz, frage: "Das geht beim alten Gerät an die Umgebung. Vergleiche, was in beide hineinfließt." },
      ] })], "Beide geben gleich viel nutzbare Energie ab. Vergleiche, was in jedes Gerät hineinfließt.", `${zahl(zuA)} J − ${zahl(zuB)} J = ${zahl(spar)} J`),
    ],
    context: `elwirkungsgrad 3 ${v.a.titel} ${zuA} ${zuB}`,
  };
}

function elwirkungsgradEnergiefluss(level: Level, rng: Rng): Gen {
  if (level === 1) return flussZuordnen(rng);
  if (level === 2) return flussL2(rng);
  return flussL3(rng);
}

export const phy9EnergieBlocks: BlockDef[] = [
  block("hoehenenergie-berechnen", hoehenenergieBerechnen, WTR),
  block("verschiebearbeit-berechnen", verschiebearbeitBerechnen, WTR),
  block("bewegungsenergie-berechnen", bewegungsenergieBerechnen, WTR),
  block("bewegungsenergie-verdoppeln", bewegungsenergieVerdoppeln),
  block("energieeinheiten-pruefen", energieeinheitenPruefen),
  block("energie-einheiten-wechseln", energieEinheitenWechseln),
  block("proportional-doppelt", proportionalDoppelt),
  block("ekin-diagramm", ekinDiagramm, WTR),
  block("leistung-berechnen", leistungBerechnen, WTR),
  block("leistung-einheiten", leistungEinheiten),
  block("leistungen-vergleichen", leistungenVergleichen),
  block("wirkungsgrad-einfach", wirkungsgradEinfach, WTR),
  block("mechformen-erkennen", mechformenErkennen),
  block("erhaltung-geschwindigkeit", erhaltungGeschwindigkeit, WTR),
  block("erhaltung-energiekonten-rechnen", erhaltungKonten),
  block("erhaltung-spannenergie", erhaltungSpannenergie, WTR),
  block("erhaltung-grenzen", erhaltungGrenzen, WTR),
  block("erhaltung-bremsen", erhaltungBremsen, WTR),
  block("erhaltung-versuch-planen", erhaltungVersuchPlanen, WTR),
  block("bilanz-system-abgrenzen", bilanzSystemAbgrenzen),
  block("bilanz-aufstellen", bilanzAufstellen, WTR),
  block("innere-energie-temperatur", innereEnergieTemperatur),
  block("innere-energie-teilchen", innereEnergieTeilchen),
  block("arbeit-oder-waerme", arbeitOderWaerme),
  block("waermekapazitaet-berechnen", waermekapazitaetBerechnen, WTR),
  block("waermekapazitaet-umstellen", waermekapazitaetUmstellen, WTR),
  block("waermekapazitaet-diagramm", waermekapazitaetDiagramm, WTR),
  block("waermekapazitaet-wasser", waermekapazitaetWasser, { 3: "wtr" }),
  block("mischtemperatur", mischtemperatur, WTR),
  block("elektro-erwaermung", elektroErwaermung, WTR),
  block("waermekapazitaet-versuch", waermekapazitaetVersuch, WTR),
  block("phasen-uebergang-richtung", phasenUebergangRichtung),
  block("phasen-teilchenmodell", phasenTeilchenmodell),
  block("phasen-diagramm-lesen", phasenDiagrammLesen),
  block("phasen-bilanz", phasenBilanz, { 2: "wtr" }),
  block("waermestrom-richtung", waermestromRichtung),
  block("waermetransport-arten", waermetransportArten),
  block("waermeleitung-materialien", waermeleitungMaterialien),
  block("konvektion-erklaeren", konvektionErklaeren),
  block("strahlung-intensitaet", strahlungIntensitaet, WTR),
  block("strahlung-groessenordnung", strahlungGroessenordnung),
  block("strahlung-solarertrag", strahlungSolarertrag, WTR),
  block("entwertung-umkehrbar", entwertungUmkehrbar),
  block("entwertung-begriff", entwertungBegriff),
  block("entwertung-sparmassnahmen", entwertungSparmassnahmen, WTR),
  block("elleistung-berechnen", elleistungBerechnen, WTR),
  block("elenergie-berechnen", elenergieBerechnen, WTR),
  block("elenergie-geraete-vergleich", elenergieGeraeteVergleich),
  block("elwirkungsgrad-energiefluss", elwirkungsgradEnergiefluss),
];