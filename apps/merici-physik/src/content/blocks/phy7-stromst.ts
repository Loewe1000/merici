// Physik 7, Abschnitte 4.4 Die elektrische Stromstärke und 4.5 Energiestromstärke P. Generatoren nach docs/physik/plan/KATALOG-JG07-08.md; Katalogeinträge in catalog-physik7-stromst.ts.
// 4.4: Formelzeichen I und Einheit A, typische Stromstärken, Strommesser einsetzen und ablesen, Stromstärke in Reihen- und Parallelschaltung (nur messen, die Regel
// wird nicht benannt), Messreihe. 4.5 steht in phy7-leistung.ts und wird hier eingehängt. Strommesser und Messwerte stehen im Schaltplan (Marken),
// Zeigerinstrumente im Format „skala“.
import type { BlockDef, Content, Level, Rng, SchaltAufbau, SkalaGeraet } from "../types";
import { einheitUmrechnen, mikro, type UmrechnenSpec } from "../physik/rechenformate";
import { symbolMath } from "../physik/formelLatex";
import { ordnenGemischt, vorhersageSchritte, werHatRecht, type RechtFall } from "./phy5-kit";
import { ekBild } from "./phy7-ladung-kit";
import { phy7LeistungBlocks } from "./phy7-leistung";
import {
  amp, aufgabe, block, dz, groessenZuordnen, karten, koerbe, lamp, motor, name, NBSP, parallelAufbau, pick, plan, reiheAufbau, rund, sample, schaetzStep, schalter, shuffled, step, stromFeld, stromMath, stromText,
  verbraucher, wahlC, zg, type FalschC, type Gen, type Gerat, type KorbKarte, type StromFehler, type Teil,
} from "./phy7-stromst-kit";

// ---------------------------------------------------------------------------
// 4.4 stromst-symbol-einheit

interface Umr { von: string; nach: string; werte: number[]; kette: { zaehler: string; nenner: string }[] }
const UMR: Umr[] = [
  { von: "A", nach: "mA", werte: [0.2, 0.25, 0.4, 0.5, 0.75, 1.5, 2.5, 0.05, 0.08, 0.12, 0.35, 0.6, 0.9, 1.2, 3, 0.45], kette: [{ zaehler: "1000 mA", nenner: "1 A" }] },
  { von: "mA", nach: "A", werte: [50, 120, 250, 300, 450, 800, 1500, 2500, 60, 90, 350, 750, 1200, 4000], kette: [{ zaehler: "1 A", nenner: "1000 mA" }] },
  { von: "µA", nach: "mA", werte: [200, 500, 800, 1500, 3000, 50, 250, 4000, 120, 750], kette: [{ zaehler: "1 mA", nenner: "1000 µA" }] },
  { von: "mA", nach: "µA", werte: [0.5, 2, 0.25, 1.5, 0.04, 3, 0.8, 0.12, 5, 0.6], kette: [{ zaehler: "1000 µA", nenner: "1 mA" }] },
];
const STROM_UNITS = ["A", "mA", "µA", "kA"];

function umrechnung(rng: Rng, stufe: Level, nicht?: Umr): UmrechnenSpec & { u: Umr } {
  const u = pick(rng, UMR.filter((x) => x !== nicht));
  return { stufe, wert: pick(rng, u.werte), von: u.von, nach: u.nach, symbol: "I", kette: u.kette, units: STROM_UNITS, u };
}

/** vier Stromstärken in gemischten Einheiten (alle verschieden groß) */
const VERGLEICH: { wert: number; einheit: string }[] = [
  { wert: 30, einheit: "µA" }, { wert: 250, einheit: "µA" }, { wert: 0.5, einheit: "mA" }, { wert: 2, einheit: "mA" }, { wert: 20, einheit: "mA" }, { wert: 150, einheit: "mA" }, { wert: 400, einheit: "mA" },
  { wert: 0.3, einheit: "A" }, { wert: 0.6, einheit: "A" }, { wert: 1.5, einheit: "A" }, { wert: 2.5, einheit: "A" }, { wert: 8, einheit: "A" }, { wert: 0.04, einheit: "A" },
];
const inA = (w: { wert: number; einheit: string }) => w.wert * ({ "µA": 1e-6, mA: 1e-3, A: 1 }[w.einheit] ?? 1);


/**
 * Die gemeinsame Umrechnen-Übung (rechenformate.ts) gibt der Auswahl „Wie verändert sich die Maßzahl?“ für die Faktor-Fehler keine Rückmeldung
 * und der verdrehten Richtung keine Kennung. Hier ergänzt, damit jede falsche Antwort einen Grund und eine Kennung hat.
 */
function mitGruenden(steps: ReturnType<typeof step>[], von: string, nach: string): ReturnType<typeof step>[] {
  return steps.map((st) => ({
    ...st,
    // Der Weg der Frage nach der Maßzahl nennt nur die Richtung: Den Faktor 1000 braucht erst der folgende Schritt
    explanation: st.explanation.replace(/: Die Zahl wird (?:mit|durch) [\d\s.,]+ (multipliziert|geteilt)\.$/, (_, w: string) => `: Die Zahl wird ${w === "multipliziert" ? "größer" : "kleiner"}.`),
    content: st.content.map((c): Content => {
      if (c.t !== "choice") return c;
      const richtig = new Set(c.answer);
      const hat = new Set((c.mistakes ?? []).filter((m) => m.message).map((m) => m.option));
      const mistakes = (c.mistakes ?? []).map((m) => ({ ...m, code: m.code ?? "stromst.umrechnen-richtung", tag: m.tag ?? "Richtung verdreht" }));
      c.options.forEach((_, i) => {
        if (!richtig.has(i) && !hat.has(i)) mistakes.push({ option: i, message: `Zwischen ${von} und ${nach} liegt der Faktor 1000, nicht 10 000.`, code: "stromst.umrechnen-faktor", tag: "falscher Faktor" });
      });
      return { ...c, mistakes };
    }),
  }));
}

function symbolEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const z = groessenZuordnen(rng, "I");
    return aufgabe("Formelzeichen stehen kursiv, Einheiten aufrecht.", z.schritte, `symbol-einheit 1 ${z.kontext}`);
  }
  if (level === 2) {
    const a = umrechnung(rng, 2), b = umrechnung(rng, 2, a.u);
    return { intro: [], steps: [...einheitUmrechnen(a, rng).steps, ...einheitUmrechnen(b, rng).steps], context: `symbol-einheit 2 ${a.von}${a.nach}${a.wert} ${b.von}${b.nach}${b.wert}` };
  }
  const a = umrechnung(rng, 3);
  const werte = sample(rng, VERGLEICH, 4);
  const geordnet = [...werte].sort((x, y) => inA(x) - inA(y));
  const zgM = (w: { wert: number; einheit: string }) => mikro(zg(w.wert, w.einheit));
  const sortieren = step("Ordne die vier Stromstärken.", [ordnenGemischt(rng, geordnet.map(zgM), "von klein nach groß")],
    "Rechne alle Stromstärken in dieselbe Einheit um, dann vergleichst du nur Zahlen.", geordnet.map(zgM).join(" < "));
  return { intro: [], steps: [...mitGruenden(einheitUmrechnen(a, rng).steps, a.von, a.nach), sortieren], context: `symbol-einheit 3 ${a.von}${a.nach}${a.wert} ${werte.map((w) => w.wert + w.einheit).join(",")}` };
}

// ---------------------------------------------------------------------------
// 4.4 stromst-groessenordnung

const [MA, AA, KA] = [0, 1, 2];
const GERAETE: Gerat[] = [
  { name: "Die LED einer Taschenlampe", wert: 0.02, korb: MA }, { name: "Das Fahrradrücklicht (LED)", wert: 0.02, korb: MA }, { name: "Die Lichterkette mit Batterie", wert: 0.03, korb: MA },
  { name: "Das Radio mit Batterien", wert: 0.05, korb: MA }, { name: "Der Taschenrechner mit Solarzelle", wert: 0.0001, korb: MA }, { name: "Die Wanduhr mit Batterie", wert: 0.0002, korb: MA },
  { name: "Die Fernbedienung (beim Senden)", wert: 0.01, korb: MA }, { name: "Der MP3-Player mit Kopfhörern", wert: 0.03, korb: MA },
  { name: "Der Föhn", wert: 9, korb: AA }, { name: "Der Wasserkocher", wert: 9, korb: AA }, { name: "Der Staubsauger", wert: 4, korb: AA }, { name: "Die Kaffeemaschine", wert: 4, korb: AA },
  { name: "Das Bügeleisen", wert: 4, korb: AA }, { name: "Das Laden eines Elektroautos", wert: 10, korb: AA },
  { name: "Der Blitz", wert: 30000, korb: KA }, { name: "Die Hochspannungsleitung", wert: 2000, korb: KA }, { name: "Die Aluminiumfabrik", wert: 100000, korb: KA },
];
const KORB_NAMEN = ["Milliampere (mA)", "Ampere (A)", "Kiloampere (kA)"];
const EINHEIT_KORB = ["mA", "A", "kA"] as const;
const ungefaehr = (g: Gerat): string => stromText(g.wert, EINHEIT_KORB[g.korb]);
const artikel = (n: string) => n.charAt(0).toLowerCase() + n.slice(1);
/** „Der Föhn“ → „den Föhn“ */
const akk = (n: string) => n.replace(/^Der /, "den ").replace(/^Die /, "die ").replace(/^Das /, "das ");
/** „Der Föhn“ → „beim Föhn“, „Die LED“ → „bei der LED“ */
const beim = (n: string) => n.replace(/^Der /, "beim ").replace(/^Das /, "beim ").replace(/^Die /, "bei der ");

function groessenordnung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    let x = pick(rng, GERAETE), y = pick(rng, GERAETE);
    for (let i = 0; i < 40 && Math.max(x.wert, y.wert) / Math.min(x.wert, y.wert) < 10; i++) { x = pick(rng, GERAETE); y = pick(rng, GERAETE); }
    if (x === y) y = GERAETE.find((g) => g.korb !== x.korb)!;
    const gross = rng() < 0.5;
    const [richtig, falsch] = (x.wert > y.wert) === gross ? [x, y] : [y, x];
    const fehler: FalschC = { text: falsch.name, grund: `Es ist umgekehrt: ${richtig.name} hat die ${gross ? "größere" : "kleinere"} Stromstärke als ${artikel(falsch.name)}.`, code: "stromst.geraete-vertauscht", tag: "Geräte vertauscht" };
    return aufgabe(`Ein Vergleich: ${x.name} und ${artikel(y.name)}.`, [
      step(`Welches von beiden hat die ${gross ? "größere" : "kleinere"} Stromstärke?`, [wahlC(rng, richtig.name, [fehler])], "Ordne beide ein: Batteriegerät, Haushaltsgerät, Großanlage oder etwas aus der Natur. Welche Gruppe hat die größeren Stromstärken?",
        `${richtig.name} hat die ${gross ? "größere" : "kleinere"} Stromstärke als ${artikel(falsch.name)}.`),
      step(`Welche Einheit passt für ${akk(richtig.name)} am besten?`, [wahlC(rng, EINHEIT_KORB[richtig.korb], EINHEIT_KORB.flatMap((e, k) => (k === richtig.korb ? [] : [{ text: e, grund: `${richtig.name} hat etwa ${ungefaehr(richtig)}. In ${e} wären das ${stromText(richtig.wert, e)}. ${k > richtig.korb ? "Die Einheit ist viel zu groß, die Zahl würde winzig" : "Die Einheit ist viel zu klein, die Zahl würde riesig"}.`, code: "stromst.einheit-groessenordnung", tag: "Einheit passt nicht" }]))) ],
        "Wähle die Einheit, bei der die Zahl handlich bleibt, nicht winzig und nicht riesig.", `Bei etwa ${ungefaehr(richtig)} ist ${EINHEIT_KORB[richtig.korb]} die passende Einheit.`),
    ], `groessenordnung 1 ${x.name} ${y.name} ${gross}`);
  }
  if (level === 2) {
    const vorrat: KorbKarte[] = GERAETE.map((g) => ({ text: g.name.replace(/^(Der|Die|Das) /, (m) => m.toLowerCase()), korb: g.korb }));
    const fehler: Record<string, string> = Object.fromEntries(GERAETE.map((g, i) => [vorrat[i]!.text, `Ist ${artikel(g.name)} ein Batteriegerät, ein Haushaltsgerät, eine Großanlage oder etwas aus der Natur?`]));
    const k = koerbe(rng, KORB_NAMEN, vorrat, pick(rng, [6, 7]), fehler);
    const nochmal = koerbe(rng, KORB_NAMEN, vorrat.filter((v) => !k.left.includes(v.text)), 5, fehler);
    return aufgabe("Geräte und Naturerscheinungen haben ganz verschiedene Stromstärken.", [
      step("Ordne jedem Gerät den Bereich zu, in dem seine Stromstärke liegt.", [k], "Batteriegeräte: einige Milliampere. Haushaltsgeräte: einige Ampere. Großanlagen und Blitze: Tausende Ampere.",
        "Milliampere: kleine Batteriegeräte. Ampere: Haushaltsgeräte. Kiloampere: große Anlagen."),
      step("Ordne weitere Geräte zu.", [nochmal], "Wie viele Elektronen fließen jede Sekunde: wenige, viele oder sehr viele?", "Die Bereiche sind von klein nach groß: mA, A, kA."),
    ], `groessenordnung 2 ${k.left.join("|")}`);
  }
  const a = pick(rng, GERAETE);
  const b = pick(rng, GERAETE.filter((g) => g.korb !== a.korb));
  const fr = (g: Gerat) => `Wie groß ist etwa die Stromstärke ${beim(g.name)}?`;
  // geschätzt wird in der passenden Einheit (Wanduhr in mA, Blitz in kA), sonst müsste man „0,0002 A“ eintippen
  const schaetzEinheit = (g: Gerat): [number, "mA" | "A" | "kA"] => (g.korb === MA ? [rund(g.wert * 1000, 6), "mA"] : g.korb === KA ? [rund(g.wert / 1000, 6), "kA"] : [g.wert, "A"]);
  return aufgabe(null, [a, b].map((g, i) => schaetzStep(fr(g), schaetzEinheit(g)[0], schaetzEinheit(g)[1], 10, `${g.name} hat etwa ${ungefaehr(g)}.`,
    i === 0 ? "Ist es ein Batteriegerät, ein Haushaltsgerät, eine Großanlage oder etwas aus der Natur?" : "Vergleiche mit dem ersten Gerät: Ist dieses viel stärker oder viel schwächer?", i === 0)), `groessenordnung 3 ${a.name} ${b.name}`);
}

// ---------------------------------------------------------------------------
// 4.4 stromst-messen-einsetzen

const NAMEN_L = ["L", "L_1", "L_2"], NAMEN_M = ["M", "M_1"];

function einzeichnen(rng: Rng): { gap: Content; intro: string; text: string; erklaerung: string; kontext: string } {
  const art = rng() < 0.6 ? "lampe" : "motor";
  const variante = pick(rng, [0, 1, 2]);
  const verb = art === "lampe" ? "leuchtet" : "läuft";
  const wort = art === "lampe" ? "Lampe" : "Motor";
  const a = pick(rng, ["A", "A_1"]);
  const v = (nm: string) => verbraucher(art, nm);
  const P = (x: number, y: number, dreh: 0 | 90 | 180 | 270 = 0) => ({ x, y, dreh });
  const struktur = (b: string) => [{ art: "reihe" as const, a, b }];
  const leiste = [{ art: "strommesser" as const, name: a }];
  const leer = { breite: 9, hoehe: 4 };
  const t = (te: Teil, x: number, y: number, dreh: 0 | 90 | 180 | 270) => ({ art: te.art, x, y, dreh, ...(te.name ? { name: te.name } : {}), ...(te.art === "schalter" ? { zu: !!te.zu } : {}) });
  const B = { art: "quelle" as const, x: 0, y: 1, dreh: 90 as const, name: "B" };
  if (variante === 0) {
    const l = pick(rng, art === "lampe" ? NAMEN_L : NAMEN_M);
    return {
      kontext: `a${art}${l}${a}`,
      intro: `Die Batterie ${name("B")} versorgt ${art === "lampe" ? "die" : "den"} ${wort} ${name(l)}.`,
      text: `Baue den Strommesser ${name(a)} so ein, dass er den Strom durch ${art === "lampe" ? "die" : "den"} ${wort} misst.`,
      erklaerung: `Der Strommesser liegt in Reihe mit ${art === "lampe" ? "der" : "dem"} ${wort}. Die Elektronen laufen von der Batterie durch Strommesser und ${wort} zurück.`,
      gap: { t: "schaltplan", draw: { gap: "schaltplan", modus: "bauen", aufbau: { ...leer, fest: [B, t(v(l), 8, 1, 90)], drahte: [[0, 1, 1, 1]] }, leiste, struktur: struktur(l), szenarien: [{ leuchtet: [l], text: `Der Stromkreis ist geschlossen` }], loesung: { teile: [P(5, 1)], drahte: [[0, 0, 2, 0], [2, 1, 1, 0]] } } },
    };
  }
  if (variante === 1) {
    const l = pick(rng, art === "lampe" ? NAMEN_L : NAMEN_M), s = pick(rng, ["S", "S_1"]);
    return {
      kontext: `b${art}${l}${a}${s}`,
      intro: `${art === "lampe" ? "Die" : "Der"} ${wort} ${name(l)} liegt mit dem Schalter ${name(s)} an der Batterie ${name("B")}.`,
      text: `Baue den Strommesser ${name(a)} so ein, dass er den Strom durch ${art === "lampe" ? "die" : "den"} ${wort} misst.`,
      erklaerung: `Der Strommesser gehört in die Leitung zwischen dem Schalter und ${art === "lampe" ? "der" : "dem"} ${wort}. Er liegt in Reihe, damit der ganze Strom hindurchfließt. Wenn du den Schalter schließt, ${verb} ${art === "lampe" ? "die" : "der"} ${wort}.`,
      gap: { t: "schaltplan", draw: { gap: "schaltplan", modus: "bauen", aufbau: { ...leer, fest: [B, t(schalter(s), 2, 1, 0), t(v(l), 8, 1, 90)], drahte: [[0, 0, 1, 0], [0, 1, 2, 1]] }, leiste, struktur: struktur(l), szenarien: [{ schalter: { [s]: 1 }, leuchtet: [l] }], loesung: { teile: [P(5, 1)], drahte: [[1, 1, 3, 0], [3, 1, 2, 0]] } } },
    };
  }
  const l1 = art === "lampe" ? "L_1" : "M_1", l2 = art === "lampe" ? "L_2" : "M_2";
  const ziel = pick(rng, [l1, l2]);
  return {
    kontext: `c${art}${ziel}${a}`,
    intro: `Zwei ${art === "lampe" ? "Lampen" : "Motoren"} ${name(l1)} und ${name(l2)} hängen hintereinander an der Batterie ${name("B")}.`,
    text: `Baue den Strommesser ${name(a)} so ein, dass er den Strom durch ${name(ziel)} misst.`,
    erklaerung: `Der Strommesser wird in die Leitung eingebaut, durch die der Strom fließt. Weil beide ${art === "lampe" ? "Lampen" : "Motoren"} in Reihe liegen, liegt der Strommesser auch mit ${name(ziel)} in Reihe.`,
    gap: { t: "schaltplan", draw: { gap: "schaltplan", modus: "bauen", aufbau: { ...leer, fest: [B, t(v(l1), 2, 1, 0), t(v(l2), 8, 1, 90)], drahte: [[0, 0, 1, 0], [0, 1, 2, 1]] }, leiste, struktur: struktur(ziel), szenarien: [{ leuchtet: [l1, l2] }], loesung: { teile: [P(5, 1)], drahte: [[1, 1, 3, 0], [3, 1, 2, 0]] } } },
  };
}

interface BereichFrage { frage: string; bild?: Content; richtig: string; falsch: FalschC[]; hint: string; erklaerung: string; kontext: string }

type BereichFam = { werte: number[]; einheit: "A" | "mA" };
const BEREICHE: BereichFam[] = [{ werte: [0.03, 0.3, 3], einheit: "A" }, { werte: [0.1, 1, 10], einheit: "A" }, { werte: [0.06, 0.6, 6], einheit: "A" }, { werte: [0.015, 0.15, 1.5], einheit: "A" }];
const bText = (w: number, e: "A" | "mA") => (w < 0.5 ? stromText(w, "mA") : stromText(w, "A")) + (e === "A" ? "" : "");

function bereichErwartet(rng: Rng, fam: BereichFam): BereichFrage {
  const r = pick(rng, [0, 1, 2]);
  const wert = rund(fam.werte[r]! * pick(rng, [0.4, 0.5, 0.6, 0.7, 0.8]), 4);
  const opt = (k: number) => `0 bis ${bText(fam.werte[k]!, fam.einheit)}`;
  const falsch: FalschC[] = [0, 1, 2].filter((k) => k !== r).map((k) => k < r
    ? { text: opt(k), grund: `Dieser Bereich reicht nur bis ${bText(fam.werte[k]!, fam.einheit)}. Bei etwa ${bText(wert, fam.einheit)} schlägt der Zeiger über das Ende der Skala. Das Gerät kann dabei beschädigt werden.`, code: "stromst.bereich-zu-klein", tag: "Messbereich zu klein" }
    : { text: opt(k), grund: `Dieser Bereich reicht bis ${bText(fam.werte[k]!, fam.einheit)}, das ist viel mehr als nötig. Der Zeiger schlägt nur ein kleines Stück aus und du liest ungenau ab.`, code: "stromst.bereich-zu-gross", tag: "Messbereich zu groß" });
  return {
    kontext: `erwartet ${fam.werte.join("-")} ${r} ${wert}`,
    frage: `In einer Schaltung fließen etwa ${bText(wert, fam.einheit)}. Der Strommesser hat die Messbereiche ${fam.werte.map((w) => bText(w, fam.einheit)).join(", ")}. Welchen Bereich stellst du ein?`,
    richtig: opt(r), falsch, hint: "Der Bereich muss mindestens so groß sein wie die Stromstärke, aber nicht viel größer.",
    erklaerung: `Der kleinste Bereich, der ${bText(wert, fam.einheit)} noch fasst, ist ${opt(r)}. Dann schlägt der Zeiger weit aus und du liest genau ab.`,
  };
}

/** Zeigerinstrument mit zwei Messbereichen (wie in Schritt 1 gibt es einen kleineren und einen größeren), der Zeiger steht im Bereich `bereich` */
/** Zeigerinstrument mit dem eingestellten Bereich (Wert w in A); die anderen Bereiche des Geräts stehen in der Bildunterschrift */
const zeigerBild = (fam: BereichFam, k: number, anteil: number): Content => {
  const w = fam.werte[k]!;
  const mA = w < 0.5;
  const einheit = mA ? "mA" : "A";
  const max = rund(mA ? w * 1000 : w, 4);
  const wert = rund(max * anteil, 4);
  return { t: "skala", geraet: { art: "zeiger", einheit, bereiche: [{ max, teile: 30, zahlenJe: 10 }], bereich: 0, wert } as SkalaGeraet, caption: `Eingestellt: 0 bis ${bText(w, fam.einheit)}.` };
};

function bereichKaumAusschlag(rng: Rng, fam: BereichFam): BereichFrage {
  const k = pick(rng, [1, 2]);
  const anteil = pick(rng, [1, 2, 3]) / 30;
  return {
    kontext: `kaum ${fam.werte.join("-")} ${k} ${anteil}`,
    frage: "Bei einer anderen Schaltung schlägt der Zeiger kaum aus. Was machst du?",
    bild: zeigerBild(fam, k, anteil),
    richtig: "Ich wähle einen kleineren Bereich, dann schlägt er weiter aus.",
    falsch: [
      k === fam.werte.length - 1
        ? { text: "Ich lasse den größten Bereich eingestellt, das ist am sichersten.", grund: "Sicher ist das, aber du liest so ungenau ab. Wenn nichts anschlagen kann, wählst du einen kleineren Bereich.", code: "stromst.bereich-zu-gross", tag: "Messbereich zu groß" }
        : { text: "Ich schalte auf einen größeren Messbereich.", grund: "Dann schlägt der Zeiger noch weniger aus. Du kannst noch ungenauer ablesen.", code: "stromst.bereich-zu-gross", tag: "Messbereich zu groß" },
      { text: "Ich lasse alles so, kleine Ausschläge sind genau genug.", grund: "Bei einem kleinen Ausschlag kannst du kaum ablesen. Mit einem kleineren Bereich wird die Skala feiner.", code: "stromst.ausschlag-klein", tag: "Ausschlag zu klein" },
      { text: "Ich schalte den Strommesser parallel zum Verbraucher.", grund: "Ein Strommesser liegt immer in Reihe. Parallel wäre er eine Abkürzung, und durch das Gerät flösse kaum Strom.", code: "stromst.strommesser-parallel", tag: "Strommesser parallel" },
    ],
    hint: "Bei welchem Ausschlag liest du genauer ab, bei einem kleinen oder einem großen?",
    erklaerung: "Bei einem kleineren Bereich gehört zu jedem Teilstrich ein kleinerer Wert. Der Zeiger schlägt weiter aus, und du liest genauer ab. Du schaltest aber nur zurück, wenn sicher nichts anschlagen kann.",
  };
}

function bereichAnschlag(rng: Rng, fam: BereichFam): BereichFrage {
  const k = pick(rng, [0, 1]);
  const max = bText(fam.werte[k]!, fam.einheit);
  return {
    kontext: `anschlag ${fam.werte.join("-")} ${k}`,
    frage: "Bei einer anderen Schaltung springt der Zeiger beim Einschalten ganz nach rechts. Was machst du?",
    bild: zeigerBild(fam, k, 1),
    richtig: "Ich schalte aus und wähle einen größeren Bereich.",
    falsch: [
      { text: `Ich lese ${max} ab, das ist der Wert.`, grund: "Steht der Zeiger ganz rechts, ist der Wert größer als das Ende der Skala. Du kannst ihn nicht ablesen.", code: "stromst.anschlag-abgelesen", tag: "Anschlag abgelesen" },
      { text: "Ich schalte auf einen kleineren Messbereich.", grund: "Mit einem kleineren Bereich schlägt der Zeiger erst recht an. Das Gerät kann kaputtgehen.", code: "stromst.bereich-zu-klein", tag: "Messbereich zu klein" },
      { text: "Ich warte, bis der Zeiger von allein zurückgeht.", grund: "Der Strom ist zu groß für den Bereich. Je länger du wartest, desto eher geht das Messgerät kaputt.", code: "stromst.anschlag-abwarten", tag: "Anschlag abgewartet" },
    ],
    hint: "Der Strom ist größer als der Bereich erlaubt. Was schützt das Messgerät?",
    erklaerung: "Schlägt der Zeiger an, ist die Stromstärke zu groß für den Bereich. Ausschalten und größeren Bereich wählen, dann von dort aus herantasten.",
  };
}

function bereichUnbekannt(_rng: Rng, fam: BereichFam): BereichFrage {
  const opt = (k: number) => `den Bereich 0 bis ${bText(fam.werte[k]!, fam.einheit)}`;
  return {
    kontext: `unbekannt ${fam.werte.join("-")}`,
    frage: `Du weißt nicht, wie groß die Stromstärke etwa ist. Der Strommesser hat die Bereiche ${fam.werte.map((w) => bText(w, fam.einheit)).join(", ")}. Welchen stellst du zuerst ein?`,
    richtig: opt(2),
    falsch: [
      { text: opt(0), grund: "Wenn die Stromstärke größer ist, schlägt der Zeiger an und das Gerät kann beschädigt werden. Beginne immer mit dem größten Bereich.", code: "stromst.bereich-zu-klein", tag: "Messbereich zu klein" },
      { text: opt(1), grund: "Auch der mittlere Bereich kann zu klein sein. Wenn du nichts über die Stromstärke weißt, ist nur der größte Bereich sicher.", code: "stromst.bereich-zu-klein", tag: "Messbereich zu klein" },
    ],
    hint: "Was passiert, wenn der Strom größer ist als der Bereich?",
    erklaerung: "Ist die Stromstärke unbekannt, beginnst du mit dem größten Bereich. Wenn der Zeiger dann kaum ausschlägt, schaltest du Schritt für Schritt auf einen kleineren zurück.",
  };
}

const frageStep = (rng: Rng, f: BereichFrage) => step(f.frage, [...(f.bild ? [f.bild] : []), wahlC(rng, f.richtig, f.falsch)], f.hint, f.erklaerung);

/** drei Aufbauten mit zwei Verbrauchern und einem Strommesser: „richtig“ = alle in Reihe, „p1“ und „p2“ = Strommesser parallel zu Verbraucher 1 bzw. 2 */
function planKarte(art: "richtig" | "p1" | "p2", l1: Teil, l2: Teil, a: Teil, ziel: Teil = l1): Content {
  // Alle drei gleich groß (7 Spalten) und ohne Lampenschein: Größe, Rahmen und Helligkeit verraten sonst den richtigen Aufbau
  const still = (aufbau: SchaltAufbau): Content => ({ t: "schaltplan", aufbau, animate: false, ohnePunkte: true }) as Content;
  // richtig: alles in Reihe, der Strommesser sitzt direkt bei der gefragten Lampe (sonst wirkt die richtige Karte für ein Kind falsch)
  if (art === "richtig") return still(ziel === l2 ? parallelAufbau([[l2, a]], l1, [], 6) : parallelAufbau([[l1, a]], l2, [], 6));
  if (art === "p1") return still(parallelAufbau([[l1], [a]], l2));
  return still(parallelAufbau([[l2], [a]], l1));
}

function messenEinsetzen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const e = einzeichnen(rng);
    return aufgabe(e.intro, [step(e.text, [e.gap], "Der Strom muss durch den Strommesser fließen. Er gehört in die Leitung, nicht daneben.", e.erklaerung)], `messen-einsetzen 1 ${e.kontext}`);
  }
  if (level === 2) {
    // dasselbe Messgerät (dieselben Bereiche) in beiden Schritten
    const fam = pick(rng, BEREICHE);
    const f1 = bereichErwartet(rng, fam);
    const f2 = pick(rng, [bereichKaumAusschlag, bereichAnschlag, bereichUnbekannt])(rng, fam);
    return aufgabe(null, [frageStep(rng, f1), frageStep(rng, f2)], `messen-einsetzen 2 ${f1.kontext} ${f2.kontext}`);
  }
  const art = rng() < 0.6 ? "lampe" : "motor";
  const l1 = verbraucher(art, art === "lampe" ? "L_1" : "M_1"), l2 = verbraucher(art, art === "lampe" ? "L_2" : "M_2"), a = amp(pick(rng, ["A", "A_1"]));
  const ziel = pick(rng, [l1, l2]);
  const wort = art === "lampe" ? "Lampe" : "Motor";
  const dativ = art === "lampe" ? "der" : "dem";
  const falsch = (k: "p1" | "p2", par: Teil) => ({ karte: planKarte(k, l1, l2, a), ok: false, grund: `Hier liegt ${name(a.name!)} parallel zu ${dativ} ${wort} ${name(par.name!)}. ${name(a.name!)} muss in Reihe liegen.`, code: "stromst.strommesser-parallel", tag: "Strommesser parallel" });
  return aufgabe(`${pick(rng, ["Lea", "Ben", "Mia", "Tim", "Emma", "Finn"])} will die Stromstärke durch ${name(ziel.name!)} messen. Drei Aufbauten mit zwei ${art === "lampe" ? "Lampen" : "Motoren"} und einem Strommesser.`, [
    step("Welcher Aufbau ist richtig?", [karten(rng, [{ karte: planKarte("richtig", l1, l2, a, ziel), ok: true }, falsch("p1", l1), falsch("p2", l2)])],
      "Der Strom muss durch den Strommesser fließen, ohne Nebenweg.", `Richtig ist der Aufbau, in dem ${name(a.name!)} mit den ${art === "lampe" ? "Lampen" : "Motoren"} in einer Reihe liegt.`),
    step("Warum darf der Strommesser nicht parallel zu einem Gerät liegen?", [wahlC(rng, "Der Strom fließt am Gerät vorbei durch den Strommesser.", [
      { text: "Der Strommesser würde dann die Stromstärke doppelt anzeigen.", grund: "Der Strom nimmt die Abkürzung durch den Strommesser. Durch das Gerät fließt dann fast nichts.", code: "stromst.strommesser-parallel", tag: "Strommesser parallel" },
      { text: "Der Strommesser würde dann gar nichts anzeigen.", grund: "Doch, er zeigt etwas an, und zwar viel: Er lässt den Strom ungebremst durch. Durch das Gerät fließt dann fast nichts.", code: "stromst.strommesser-parallel", tag: "Strommesser parallel" },
      { text: "Strommesser dürfen nur an der Batterie angeschlossen werden.", grund: "Ein Strommesser darf überall in der Leitung sitzen, solange er in Reihe liegt.", code: "stromst.messen-ort", tag: "Ort des Strommessers" },
    ])], "Was macht der Strom, wenn er zwei Wege zur Wahl hat?", "Parallel zum Gerät ist der Strommesser eine Abkürzung. Der Strom fließt am Gerät vorbei und es bleibt dunkel."),
  ], `messen-einsetzen 3 ${art} ${ziel.name} ${a.name}`);
}

// ---------------------------------------------------------------------------
// 4.4 stromst-ablesen

interface Skalen { einheit: "A" | "mA"; bereiche: { max: number; teile: number; zahlenJe: number }[] }
const EIN: Skalen[] = [
  { einheit: "A", bereiche: [{ max: 0.5, teile: 10, zahlenJe: 2 }] }, { einheit: "A", bereiche: [{ max: 1, teile: 10, zahlenJe: 2 }] }, { einheit: "A", bereiche: [{ max: 2, teile: 10, zahlenJe: 2 }] },
  { einheit: "A", bereiche: [{ max: 5, teile: 10, zahlenJe: 2 }] }, { einheit: "A", bereiche: [{ max: 10, teile: 10, zahlenJe: 2 }] },
  { einheit: "mA", bereiche: [{ max: 100, teile: 10, zahlenJe: 2 }] }, { einheit: "mA", bereiche: [{ max: 200, teile: 10, zahlenJe: 2 }] }, { einheit: "mA", bereiche: [{ max: 500, teile: 10, zahlenJe: 2 }] },
];
const ZWEI: Skalen[] = [
  { einheit: "A", bereiche: [{ max: 0.6, teile: 30, zahlenJe: 10 }, { max: 3, teile: 30, zahlenJe: 10 }] }, { einheit: "A", bereiche: [{ max: 0.3, teile: 30, zahlenJe: 10 }, { max: 1.5, teile: 30, zahlenJe: 10 }] },
  { einheit: "mA", bereiche: [{ max: 60, teile: 30, zahlenJe: 10 }, { max: 300, teile: 30, zahlenJe: 10 }] }, { einheit: "mA", bereiche: [{ max: 30, teile: 30, zahlenJe: 10 }, { max: 150, teile: 30, zahlenJe: 10 }] },
  { einheit: "mA", bereiche: [{ max: 120, teile: 30, zahlenJe: 10 }, { max: 600, teile: 30, zahlenJe: 10 }] },
];

const clean = (v: number) => Number(v.toPrecision(10));
interface Ablesen { zwischen?: boolean; geraet: SkalaGeraet; teil: number; wert: number; einheit: "A" | "mA"; bild: Content; caption: string; /** Wert und Skalenteil, wenn das Kind auf der Skala des anderen Messbereichs abliest */ anderer?: { wert: number; teil: number; max: number } }

function zeiger(rng: Rng, s: Skalen, zwischen: boolean): Ablesen {
  const bereich = s.bereiche.length > 1 ? pick(rng, [0, 1]) : 0;
  const b = s.bereiche[bereich]!;
  const teil = clean(b.max / b.teile);
  let k = 3 + Math.floor(rng() * (b.teile - 6 + 1)) + (zwischen ? 0.5 : 0);
  // eine Skala: Die Nadel steht zwischen den beschrifteten Strichen (Ablesen zwischen den Zahlen ist das Lernziel)
  if (s.bereiche.length === 1 && k % b.zahlenJe === 0) k += k + 1 <= b.teile - 2 ? 1 : -1;
  // zwei Skalen: Die Nadel soll nicht direkt auf einer beschrifteten Zahl stehen (sonst verdeckt sie sie); um 2 Teile verschieben, ohne neuen Zufall
  if (s.bereiche.length > 1) {
    const d = k % b.zahlenJe;
    if (d <= 3.5) k += 4;
    else if (d >= b.zahlenJe - 3.5) k -= 4;
  }
  const wert = clean(k * teil);
  const geraet: SkalaGeraet = { art: "zeiger", einheit: s.einheit, bereiche: s.bereiche, bereich, wert };
  const caption = s.bereiche.length > 1 ? `Eingestellt ist der Messbereich 0 bis ${dz(b.max)}${NBSP}${s.einheit}.` : "";
  const andere = s.bereiche.length > 1 ? s.bereiche[1 - bereich]! : null;
  const f = andere ? andere.max / b.max : 1;
  return { zwischen, geraet, teil, wert, einheit: s.einheit, caption, bild: { t: "skala", geraet, ...(caption ? { caption } : {}) }, ...(andere ? { anderer: { wert: clean(wert * f), teil: clean(teil * f), max: andere.max } } : {}) };
}

const halb = (teil: number) => clean(teil * 0.5 * 1.001);
const leseFeld = (z: Ablesen): Content => ({ t: "groesse", draw: { gap: "groesse", answer: z.wert, unit: z.einheit, unitMode: "any", absTolerance: z.zwischen ? clean(z.teil * 0.3) : halb(z.teil), label: `${symbolMath("I").slice(0, -1)} =$`, units: ["A", "mA", "µA", "W"],
  ...(z.anderer ? { fehler: [{ value: z.anderer.wert, message: `Du hast auf der Skala des anderen Messbereichs (bis ${dz(z.anderer.max)}${NBSP}${z.einheit}) abgelesen. Es gilt die Skala des eingestellten Messbereichs.`, tag: "falsche Skala abgelesen" }] } : {}) } });
const teilFeld = (z: Ablesen): Content => ({ t: "groesse", draw: { gap: "groesse", answer: z.teil, unit: z.einheit, unitMode: "any", label: "ein Skalenteil =", units: ["A", "mA", "µA", "W"],
  ...(z.anderer ? { fehler: [{ value: z.anderer.teil, message: `Das ist ein Skalenteil der anderen Skala (bis ${dz(z.anderer.max)}${NBSP}${z.einheit}). Es gilt die Skala des eingestellten Messbereichs.`, tag: "falsche Skala" }] } : {}) } });

function ablesenStep(z: Ablesen, mitTeil: boolean): ReturnType<typeof step>[] {
  const lese = step("Lies die Stromstärke ab.", [z.bild, leseFeld(z)],
    "Gehe vom letzten beschrifteten Strich bis zum Zeiger und zähle die kleinen Skalenteile dazwischen." + (z.anderer ? " Lies auf der Skala ab, die zum eingestellten Bereich gehört." : ""),
    `Der Zeiger steht bei ${stromMath(z.einheit === "mA" ? z.wert / 1000 : z.wert, z.einheit)}.`);
  if (!mitTeil) return [lese];
  const tz = step("Wie viel ist ein kleiner Skalenteil wert?", [z.bild, teilFeld(z)],
    "Nimm die Skala des eingestellten Bereichs. Wie groß ist der Unterschied zwischen zwei beschrifteten Zahlen der Skala? Teile ihn durch die Zahl der kleinen Teile dazwischen.", `Ein kleiner Skalenteil ist ${stromMath(z.einheit === "mA" ? z.teil / 1000 : z.teil, z.einheit)} wert.`);
  return [tz, { ...lese, content: [leseFeld(z)] }];
}

function ablesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [a, b] = sample(rng, EIN, 2).map((s) => {
      const bb = s.bereiche[0]!;
      const teil = bb.max / bb.teile;
      let k = 1 + Math.floor(rng() * (bb.teile - 1));
      // zwischen den beschrifteten Strichen ablesen (das ist das Lernziel); ohne zusätzlichen Zufall
      if (k % bb.zahlenJe === 0) k += k + 1 <= bb.teile - 1 ? 1 : -1;
      const wert = clean(k * teil);
      const geraet: SkalaGeraet = { art: "zeiger", einheit: s.einheit, bereiche: s.bereiche, bereich: 0, wert };
      const caption = `Messbereich 0 bis ${dz(bb.max)}${NBSP}${s.einheit}`;
      return { geraet, teil: clean(teil), wert, einheit: s.einheit, caption, bild: { t: "skala", geraet, caption } as Content } as Ablesen;
    }) as [Ablesen, Ablesen];
    return aufgabe("Ein Zeigerinstrument misst die Stromstärke.", [...ablesenStep(a, false), ...ablesenStep(b, false).map((s) => ({ ...s, instruction: "Lies auch am zweiten Messgerät die Stromstärke ab." }))], `ablesen 1 ${a.wert}${a.einheit} ${b.wert}${b.einheit} ${a.teil}`);
  }
  if (level === 2) {
    const s = pick(rng, ZWEI);
    const z = zeiger(rng, s, false);
    return aufgabe("Das Messgerät hat zwei Skalen.", ablesenStep(z, true), `ablesen 2 ${z.wert}${z.einheit} ${z.teil}`);
  }
  const [s1, s2] = sample(rng, ZWEI, 2);
  const a = zeiger(rng, s1!, true), b = zeiger(rng, s2!, true);
  return aufgabe("Der Zeiger steht manchmal zwischen zwei Strichen. Schätze dann den Wert in der Mitte.", [...ablesenStep(a, true), ...ablesenStep(b, false).map((s) => ({ ...s, instruction: "Lies am zweiten Messgerät ab." }))], `ablesen 3 ${a.wert}${a.einheit} ${b.wert}${b.einheit} ${a.teil}`);
}

// ---------------------------------------------------------------------------
// 4.4 stromst-reihe: gleich große Stromstärke im unverzweigten Kreis

const strommarken = (n: number, teilIdx: (i: number) => number, wert: (i: number) => string) => Array.from({ length: n }, (_, i) => ({ teil: teilIdx(i), symbol: `I_${i + 1}`, wert: wert(i) }));
const ANZEIGEN = [0.1, 0.12, 0.15, 0.18, 0.2, 0.24, 0.25, 0.3, 0.35, 0.36, 0.4, 0.45, 0.5, 0.6, 0.75, 0.8, 1.2, 1.5, 2];

function reiheFehler(v: number): StromFehler[] {
  return [
    { value: v / 2, message: "So viel ist es nicht. Im unverzweigten Stromkreis fließen an jeder Stelle pro Sekunde gleich viele Elektronen vorbei. Der Verbraucher nimmt ihnen nichts weg.", tag: "Stromstärke nimmt ab" },
    { value: v * 0.8, message: "Die Stromstärke wird hinter dem Verbraucher nicht kleiner. Die Elektronen kreisen, es gibt nur diesen einen Weg.", tag: "Stromstärke nimmt ab" },
    { value: v * 2, message: "Die Stromstärke wird auch nicht größer. Es gibt nur einen Weg, und überall fließen gleich viele Elektronen pro Sekunde.", tag: "Stromstärke nimmt zu" },
  ];
}

function reihe(level: Level, rng: Rng): Gen {
  const art = pick(rng, ["lampe", "motor"] as const);
  const einheit0 = pick(rng, ["A", "mA"] as const);
  const wort = art === "lampe" ? "Lampe" : "Motor";
  let einheit = einheit0;
  if (level === 1) {
    const v = pick(rng, ANZEIGEN);
    if (v >= 1) einheit = "A";
    const bekannt = pick(rng, [0, 1]);
    const verb = verbraucher(art, art === "lampe" ? "L" : "M");
    const aufbau = reiheAufbau([amp("A_1"), verb, amp("A_2")], strommarken(2, (i) => (i === 0 ? 1 : 3), (i) => (i === bekannt ? stromText(v, einheit) : "?")));
    return aufgabe(`In einem unverzweigten Stromkreis hängt ${art === "lampe" ? "eine" : "ein"} ${wort} an der Batterie. Davor und dahinter sitzt je ein Strommesser.`, [
      step(`Wie groß ist die Stromstärke bei ${name(bekannt === 0 ? "A_2" : "A_1")}?`,
        [plan(aufbau), stromFeld(v, bekannt === 0 ? "I_2" : "I_1", einheit, reiheFehler(v))],
        "Es gibt nur einen Weg für die Elektronen. Wie viele Elektronen fließen pro Sekunde an jeder Stelle vorbei?", `Die Stromstärke ist an beiden Stellen gleich groß: ${stromMath(v, einheit)}. Die Elektronen kreisen und werden nicht weniger.`),
    ].map((st) => ({ ...st, hintShow: [ekBild({ szene: { last: art, strommesser: true }, zeigen: "elektronen", wahl: false })] })), `reihe 1 ${art} ${v}${einheit} ${bekannt}`);
  }
  if (level === 2 && rng() < 0.5) {
    // erst vermuten, dann beobachten: Strommesser hinter dem Verbraucher, dazu der Stromkreis mit laufenden Elektronen
    const v = pick(rng, ANZEIGEN);
    if (v >= 1) einheit = "A";
    const verb = verbraucher(art, art === "lampe" ? "L" : "M");
    const wortArt = art === "lampe" ? "die Lampe" : "der Motor", wortAkk = art === "lampe" ? "die Lampe" : "den Motor", wortHinter = art === "lampe" ? "der Lampe" : "dem Motor";
    const vorher = reiheAufbau([amp("A_1"), verb, amp("A_2")], strommarken(2, (i) => (i === 0 ? 1 : 3), (i) => (i === 0 ? stromText(v, einheit) : "?")));
    const nachher = reiheAufbau([amp("A_1"), verb, amp("A_2")], strommarken(2, (i) => (i === 0 ? 1 : 3), () => stromText(v, einheit)));
    const kreis = ekBild({ szene: { last: art, strommesser: true }, zeigen: "elektronen", wahl: false });
    const erkl = wahlC(rng, "Die Elektronen kreisen, an jeder Stelle fließen pro Sekunde gleich viele vorbei.", [
      { text: `${wortArt[0]!.toUpperCase()}${wortArt.slice(1)} braucht einen Teil der Elektronen auf, deshalb kommen weniger hinten an.`, grund: "Elektronen werden nicht aufgebraucht. Der Verbraucher nimmt den Elektronen Energie ab, aber keine Elektronen weg.", code: "stromst.reihe-nimmt-ab", tag: "Elektronen aufgebraucht" },
      { text: `Der zweite Strommesser misst nur das, was ${wortArt} übrig lässt.`, grund: `Es bleibt nichts „übrig“: Alle Elektronen laufen durch ${wortAkk} hindurch und weiter. Es gibt nur diesen einen Weg.`, code: "stromst.reihe-nimmt-ab", tag: "Rest gemessen" },
      { text: `Hinter ${wortHinter} laufen die Elektronen schneller, deshalb zeigt A_2 mehr an.`.replace("A_2", "$A_2$"), grund: "Die Elektronen laufen im ganzen Kreis gleich schnell. Würden hinten mehr pro Sekunde vorbeikommen als vorn, müssten sich vorn Elektronen stauen.", code: "stromst.reihe-nimmt-zu", tag: "Elektronen schneller" },
    ]);
    const verm = shuffled(rng, [`weniger als ${name("A_1")}`, `genauso viel wie ${name("A_1")}`, `mehr als ${name("A_1")}`]);
    const steps = vorhersageSchritte({
      frage: `${name("A_1")} zeigt ${stromText(v, einheit)} an, vor ${wortHinter}. Was zeigt ${name("A_2")} hinter ${wortHinter} an?`,
      situation: [plan(vorher)],
      vermutungen: verm, richtig: verm.indexOf(`genauso viel wie ${name("A_1")}`),
      beobachtung: `${name("A_2")} zeigt ebenfalls ${stromMath(v, einheit)} an.`,
      beobachtungBild: [plan(nachher), kreis],
      warum: "Warum ist das so?",
      erklaerung: erkl,
      hint: "Es gibt nur einen Weg für die Elektronen. Schau im Bild, ob Elektronen verschwinden oder neu entstehen.",
      explanation: "Im unverzweigten Stromkreis ist die Stromstärke überall gleich. Die Elektronen kreisen und bleiben alle erhalten.",
    });
    return { intro: [], steps, context: `reihe 2 vorhersage ${art} ${v}${einheit}` };
  }
  if (level === 2) {
    const v = pick(rng, ANZEIGEN);
    if (v >= 1) einheit = "A";
    const bekannt = pick(rng, [0, 1]);
    const v1 = verbraucher(art, art === "lampe" ? "L_1" : "M_1");
    // Reihenschaltung in kompakter Form: A_1 links oben, rechts erst der Verbraucher, darunter A_2 (Teile 1, 2, 3 im Aufbau)
    const aufbau = parallelAufbau([[v1, amp("A_2")]], amp("A_1"), strommarken(2, (i) => [1, 3][i]!, (i) => (i === bekannt ? stromText(v, einheit) : "?")));
    const gesucht = 1 - bekannt;
    const nm = (i: number) => name(`A_${i + 1}`);
    return aufgabe(`In diesem unverzweigten Stromkreis liegen ${art === "lampe" ? "die Lampe" : "der Motor"} ${name(v1.name!)} und zwei Strommesser hintereinander.`, [
      step(`Ergänze den fehlenden Messwert bei ${nm(gesucht)}.`, [plan(aufbau), stromFeld(v, `I_${gesucht + 1}`, einheit, reiheFehler(v).slice(0, 2))],
        "Verzweigt sich der Weg der Elektronen irgendwo? Wenn nicht: Wie ändert sich die Stromstärke von Stelle zu Stelle?", `An beiden Strommessern steht ${stromMath(v, einheit)}. Im unverzweigten Kreis ist die Stromstärke überall gleich, auch in ${name(v1.name!)}.`),
    ], `reihe 2 ${art} ${v}${einheit} ${bekannt}`);
  }
  const v = pick(rng, ANZEIGEN);
  if (v >= 1) einheit = "A";
  const l = pick(rng, ["Lampe", "Motor", "Lampe", "Motor"]);
  const lt = l === "Motor" ? motor("M") : lamp("L");
  const aufbau = reiheAufbau([amp("A_1"), lt, amp("A_2")], strommarken(2, (i) => (i === 0 ? 1 : 3), () => stromText(v, einheit)));
  // im ersten Schritt steht nur der Wert bei A_1, sonst wäre die Wahl ohne Denken lösbar; der zweite Wert folgt im Schritt danach
  const aufbauVor = reiheAufbau([amp("A_1"), lt, amp("A_2")], strommarken(2, (i) => (i === 0 ? 1 : 3), (i) => (i === 0 ? stromText(v, einheit) : "?")));
  const fall: RechtFall = {
    thema: `Strommesser vor und hinter ${l === "Motor" ? "dem" : "der"} ${l}`,
    richtig: `Hinter ${l === "Motor" ? "dem" : "der"} ${l} zeigt der Strommesser dasselbe an wie davor.`,
    falsch: `Hinter ${l === "Motor" ? "dem" : "der"} ${l} zeigt der Strommesser weniger an, denn ${l === "Motor" ? "der" : "die"} ${l} verbraucht den Strom.`,
    grund: "Hinter dem Verbraucher fließen pro Sekunde genauso viele Elektronen wie davor.",
    falscheGruende: [
      "Der Verbraucher wandelt Energie um, deshalb ist die Stromstärke dahinter kleiner.",
      "Die Batterie schiebt hinter dem Verbraucher neue Elektronen nach, die alten sind weg.",
      "Der zweite Strommesser misst nur den Rest, der übrig bleibt.",
    ],
    irrtum: "Im nächsten Schritt siehst du, was der zweite Strommesser anzeigt.",
  };
  const [schritt1, schritt2Alt] = werHatRecht(rng, fall);
  // werHatRecht liefert die falschen Gründe ohne Rückmeldung; hier mit Grund und Kennung je falscher Antwort
  const gruende: FalschC[] = [
    { text: fall.falscheGruende[0] as string, grund: "Die Zahl der Elektronen ändert sich nicht. Die Stromstärke zählt Elektronen pro Sekunde, nicht Energie.", code: "stromst.reihe-nimmt-ab", tag: "Energie statt Elektronen" },
    { text: fall.falscheGruende[1] as string, grund: "Die Elektronen sind nicht weg. Sie laufen im Kreis und kommen wieder an der Batterie an.", code: "stromst.elektronen-weg", tag: "Elektronen weg" },
    { text: fall.falscheGruende[2] as string, grund: "Es bleibt kein „Rest“ übrig. Beide Strommesser zählen dieselben Elektronen.", code: "stromst.reihe-nimmt-ab", tag: "Rest gemessen" },
  ];
  const schritt2 = { ...schritt2Alt, content: [schritt2Alt.content[0]!, wahlC(rng, fall.grund, gruende)] };
  return aufgabe("Zwei Kinder sind sich über den Strom nicht einig.", [
    { ...schritt1, content: [plan(aufbauVor), ...schritt1.content] },
    { ...schritt2, content: [plan(aufbau), ...schritt2.content], hintShow: [{ t: "elektronenkreis", szene: { last: l === "Motor" ? "motor" : "lampe", strommesser: true }, zeigen: "elektronen" }] },
  ], `reihe 3 ${l} ${v}${einheit}`);
}

// ---------------------------------------------------------------------------
// 4.4 stromst-verzweigung

const TEIL = [0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.15, 0.05, 0.08];
const ZWEIG_L = (i: number): [Teil, Teil] => [amp(`A_${i + 1}`), lamp(`L_${i + 1}`)];

function zweigAufbau(n: number, wert: (i: number) => string, gesamt: string, nur?: string[]): ReturnType<typeof parallelAufbau> {
  // nur: diese Marken zeigen (die übrigen Stellen sind für die Frage unwichtig)
  const marken = [{ teil: 1, symbol: "I_0", wert: gesamt }, ...Array.from({ length: n }, (_, i) => ({ teil: 2 + 2 * i, symbol: `I_${i + 1}`, wert: wert(i) }))].filter((m) => !nur || nur.includes(m.symbol));
  return parallelAufbau(Array.from({ length: n }, (_, i) => ZWEIG_L(i)), amp("A_0"), marken);
}


/** beim Hinweis: Stromkreis mit zwei parallelen Lampen und laufenden Elektronen */
const mitParallelKreis = (st: ReturnType<typeof step>): ReturnType<typeof step> => ({ ...st, hintShow: [ekBild({ szene: { last: "lampe", zweite: "parallel", strommesser: true }, zeigen: "elektronen", wahl: false })] });

function verzweigung(level: Level, rng: Rng): Gen {
  let einheit: "A" | "mA" = pick(rng, ["A", "mA"] as const);
  const e = (v: number) => stromMath(v, einheit);
  const t = (v: number) => stromText(v, einheit);
  if (level === 1) {
    const n = pick(rng, [2, 2, 3]);
    const x = pick(rng, TEIL);
    const gesamt = rund(x * n, 6);
    if (gesamt >= 1) einheit = "A";
    const variante = pick(rng, ["zweig", "haupt"]);
    const aufbau = variante === "zweig"
      ? zweigAufbau(n, (i) => (i === 0 ? t(x) : "?"), "?", ["I_1", n === 2 ? "I_2" : "I_3"])
      : zweigAufbau(n, () => "?", t(gesamt), ["I_0", "I_1"]);
    const gleich = n === 2 ? "Die beiden Lampen sind gleich." : "Die drei Lampen sind gleich.";
    if (variante === "haupt" && n === 2 && rng() < 0.5) {
      // erst vermuten, dann beobachten: Hauptleitung bekannt, Zweig gesucht, dazu der Stromkreis mit Strommessern
      const nachher = zweigAufbau(2, () => t(x), t(gesamt));
      const kreis = ekBild({ szene: { last: "lampe", zweite: "parallel", strommesser: true }, zeigen: "elektronen", wahl: false });
      const erkl = wahlC(rng, "Die Elektronen verteilen sich auf die zwei gleichen Zweige, in jedem fließt die Hälfte.", [
        { text: "Jeder Zweig bekommt alle Elektronen der Hauptleitung, die Batterie schiebt sie doppelt.", grund: "Elektronen entstehen nicht neu. Was in der Hauptleitung ankommt, teilt sich auf die Zweige auf.", code: "stromst.verzweigung-gleich", tag: "Strom verdoppelt" },
        { text: "Die Stromstärke ist in allen Leitungen der Schaltung gleich groß.", grund: "Gleich ist sie nur im unverzweigten Kreis. Bei einer Verzweigung teilen sich die Elektronen auf zwei Wege auf.", code: "stromst.verzweigung-gleich", tag: "überall gleich" },
      ]);
      const verm = shuffled(rng, [t(x), t(gesamt), t(rund(gesamt * 2, 6))]);
      const steps = vorhersageSchritte({
        frage: `${gleich} Der Strommesser in der Hauptleitung (vor der Verzweigung) zeigt ${t(gesamt)} an. Was zeigt ${name("A_1")} im Zweig der Lampe ${name("L_1")} an?`,
        situation: [plan(zweigAufbau(2, () => "?", t(gesamt), ["I_0", "I_1"]))],
        vermutungen: verm, richtig: verm.indexOf(t(x)),
        beobachtung: `${name("A_1")} zeigt ${e(x)} an, ${name("A_2")} ebenfalls ${e(x)}.`,
        beobachtungBild: [plan(nachher), kreis],
        warum: "Warum ist das so?",
        erklaerung: erkl,
        hint: "Die Lampen sind gleich und hängen an derselben Batterie. Wie verteilen sich die Elektronen aus der Hauptleitung?",
        explanation: `Durch gleiche Lampen fließt gleich viel Strom. Zusammen ergeben sie die ${e(gesamt)} der Hauptleitung.`,
      });
      return { intro: [], steps, context: `verzweigung 1 vorhersage ${gesamt}${einheit}` };
    }
    if (variante === "zweig") {
      return aufgabe(`${gleich.slice(0, -1)} und hängen parallel an der Batterie.`, [
        step(`Wie groß ist die Stromstärke bei ${name(n === 2 ? "A_2" : "A_3")}?`,
          [plan(aufbau), stromFeld(x, n === 2 ? "I_2" : "I_3", einheit, [
            { value: x / 2, message: "Die Lampen sind gleich, deshalb fließt durch jeden Zweig gleich viel. Die Stromstärke wird nicht halbiert.", tag: "Teilstrom halbiert" },
            { value: gesamt, message: "Das wäre die Stromstärke in der Hauptleitung. Gefragt ist der andere Zweig, und der führt bei gleichen Lampen so viel wie der erste.", tag: "Hauptleitung statt Zweig" },
          ])],
          "Fließt durch gleiche Zweige gleich viel oder verschieden viel?", `Durch gleiche Lampen fließt gleich viel Strom: ${e(x)}. Vor der Verzweigung wäre es ${e(gesamt)}.`),
      ], `verzweigung 1 zweig ${n} ${x}${einheit}`);
    }
    return aufgabe(`${gleich.slice(0, -1)} und hängen parallel an der Batterie. Der Strommesser in der Hauptleitung (vor der Verzweigung) zeigt ${e(gesamt)}.`, [
      step(`Wie groß ist die Stromstärke bei ${name("A_1")}, in dem Zweig der Lampe ${name("L_1")}?`,
        [plan(aufbau), stromFeld(x, "I_1", einheit, [
          { value: gesamt, message: "Das ist die Stromstärke in der Hauptleitung. Sie verteilt sich auf die Zweige, deshalb ist sie in einem Zweig kleiner.", tag: "Hauptleitung statt Zweig" },
          { value: gesamt / (n === 2 ? 3 : 2), message: "Teile die Stromstärke der Hauptleitung auf alle gleichen Zweige auf, so viele Lampen hängen parallel.", tag: "falsch aufgeteilt" },
        ])],
        "Wie teilen sich die Elektronen der Hauptleitung auf die Zweige auf?", `Die Hauptleitung führt ${e(gesamt)}. Bei ${n} gleichen Lampen fließt durch jede ${e(x)}.`),
    ], `verzweigung 1 haupt ${n} ${gesamt}${einheit}`);
  }
  if (level === 2) {
    const n = pick(rng, [2, 2, 3]);
    let ws = Array.from({ length: n }, () => pick(rng, TEIL));
    for (let i = 0; i < 30 && new Set(ws).size < n; i++) ws = Array.from({ length: n }, () => pick(rng, TEIL));
    const gesamt = rund(ws.reduce((s, w) => s + w, 0), 6);
    if (gesamt >= 1) einheit = "A";
    const fehlt = pick(rng, [0, ...Array.from({ length: n }, (_, i) => i + 1)]);   // 0 = Hauptleitung
    const anzeigen = (i: number) => (i + 1 === fehlt ? "?" : t(ws[i]!));
    const aufbau = zweigAufbau(n, anzeigen, fehlt === 0 ? "?" : t(gesamt));
    const sym = fehlt === 0 ? "I_0" : `I_${fehlt}`;
    const antwort = fehlt === 0 ? gesamt : ws[fehlt - 1]!;
    const bekannteTeile = ws.filter((_, i) => i + 1 !== fehlt);
    const fehler: StromFehler[] = fehlt === 0
      ? [{ value: Math.max(...ws), message: "Das ist die Stromstärke eines einzelnen Zweigs. In der Hauptleitung fließen die Elektronen aller Zweige zusammen.", tag: "Zweigstrom statt Hauptleitung" },
        { value: Math.abs(ws[0]! - ws[1]!), message: "Du hast Teilströme voneinander abgezogen. In der Hauptleitung kommen die Elektronen aller Zweige zusammen: Dort fließt mehr als in jedem Zweig.", tag: "Teilströme subtrahiert" }]
      : [{ value: gesamt, message: "Das ist die Stromstärke in der Hauptleitung. Gefragt ist ein einzelner Zweig, und der führt nur einen Teil davon.", tag: "Hauptleitung statt Zweig" },
        { value: rund(gesamt + bekannteTeile[0]!, 6), message: "Du hast zur Stromstärke der Hauptleitung noch einen Zweig dazugezählt. Die Hauptleitung führt schon alle Zweige zusammen: Der gesuchte Zweig ist nur der Rest.", tag: "Teilströme addiert" },
        { value: bekannteTeile[0]!, message: "Das ist der Wert eines anderen Zweigs. Die Lampen sind nicht gleich, die Teilströme sind verschieden.", tag: "Teilstrom übernommen" }];
    return aufgabe(`${n === 2 ? "Zwei" : "Drei"} Lampen hängen parallel an der Batterie. Die Lampen sind nicht gleich. Vor der Verzweigung liegt die Hauptleitung.`, [
      step(`Ergänze die fehlende Stromstärke bei ${name(fehlt === 0 ? "A_0" : `A_${fehlt}`)}.`, [planHell(aufbau, ws), stromFeld(antwort, sym, einheit, fehler)],
        fehlt === 0 ? "Die Elektronen der Hauptleitung teilen sich auf die Zweige auf. Was ergeben alle Zweige zusammen?" : "In der Hauptleitung fließen so viele Elektronen, wie sich auf die Zweige verteilen. Was bleibt für den gesuchten Zweig übrig?",
        fehlt === 0 ? `Die Stromstärken der Zweige ergeben zusammen die der Hauptleitung. Hier gilt ${ws.map(e).join(" + ")} = ${e(gesamt)}.` : `Die Hauptleitung führt ${e(gesamt)}. Ohne ${bekannteTeile.length === 1 ? "den anderen Zweig" : "die anderen Zweige"} (${bekannteTeile.map(e).join(" und ")}) bleiben ${e(antwort)}.`),
    ].map(mitParallelKreis), `verzweigung 2 ${n} ${ws.join(",")}${einheit} ${fehlt}`);
  }
  const n = pick(rng, [2, 3]);
  let ws = Array.from({ length: n }, () => pick(rng, TEIL));
  for (let i = 0; i < 40 && new Set(ws).size < n; i++) ws = Array.from({ length: n }, () => pick(rng, TEIL));
  const gesamt = rund(ws.reduce((s, w) => s + w, 0), 6);
  if (gesamt >= 1) einheit = "A";
  const aufbau = zweigAufbau(n, (i) => t(ws[i]!), "?");
  const hell = ws.indexOf(Math.max(...ws));
  const feld = stromFeld(gesamt, "I_0", einheit, [
    { value: Math.max(...ws), message: "Das ist nur der größte Teilstrom. Die Hauptleitung führt die Elektronen aller Zweige.", tag: "größten Teilstrom genommen" },
    { value: rund(gesamt / n, 6), message: "Das ist ein Mittelwert der Teilströme. In der Hauptleitung fließen die Elektronen aller Zweige zusammen, nicht der Durchschnitt.", tag: "Mittelwert" },
  ]);
  if (feld.t === "groesse") feld.draw.relTolerance = 0.05;
  return aufgabe(`Die ${n === 2 ? "zwei" : "drei"} Lampen sind verschieden. Vor der Verzweigung liegt die Hauptleitung. Die Stromstärke in einem Zweig heißt Teilstrom.`, [
    step(`Bestimme die Stromstärke bei ${name("A_0")}.`, [planHell(aufbau, ws), feld],
      "Die Stromstärken der Zweige werden addiert.", `${ws.map(e).join(" + ")} = ${e(gesamt)}`),
    step("An welcher Stelle der Schaltung ist die Stromstärke am größten?", [wahlC(rng, "in der Hauptleitung", [
      { text: `im Zweig mit dem größten Teilstrom, bei ${name(`A_${hell + 1}`)}`, grund: "Ein Zweig führt nur einen Teil der Elektronen. Die Hauptleitung führt die Elektronen aller Zweige zusammen und hat deshalb die größte Stromstärke.", code: "stromst.zweig-statt-haupt", tag: "Zweig statt Hauptleitung" },
      { text: "in allen Teilen der Schaltung gleich", grund: "Gleich ist die Stromstärke nur im unverzweigten Kreis. Bei einer Verzweigung teilen sich die Elektronen auf die Zweige auf.", code: "stromst.verzweigung-gleich", tag: "überall gleich" },
      { text: "im Zweig mit dem kleinsten Teilstrom", grund: "Gerade dort ist die Stromstärke am kleinsten. In der Hauptleitung fließt mehr.", code: "stromst.zweig-statt-haupt", tag: "dunkelster Zweig" },
    ])], "Vergleiche die Werte aller Strommesser im Plan.", "In der Hauptleitung fließen die Elektronen aller Zweige. Sie hat deshalb die größte Stromstärke."),
  ].map(mitParallelKreis), `verzweigung 3 ${n} ${ws.join(",")}${einheit}`);
}

/** Verzweigung St. 2/3: „Die Lampen sind verschieden“. Die Schaltung rechnet die Helligkeit relativ zur Nennspannung der Lampe;
 *  mit nenn = U·√(Imax/I) leuchtet jede Lampe passend zu ihrem Teilstrom (hell ≈ I/Imax), statt dass alle gleich hell oder alle dunkel sind. */
function planHell(aufbau: SchaltAufbau, ws: number[]): Content {
  const max = Math.max(...ws);
  const fest = (aufbau.fest ?? []).map((t) => {
    const k = t.art === "lampe" && t.name ? Number(t.name.replace("L_", "")) - 1 : -1;
    return k >= 0 && ws[k] ? { ...t, nenn: rund(4.5 * Math.sqrt(max / ws[k]!), 4) } : t;
  });
  return plan({ ...aufbau, fest });
}

// ---------------------------------------------------------------------------
// 4.4 stromst-messreihe

const BASIS = [0.08, 0.1, 0.12, 0.15, 0.2, 0.25];
/** Stromstärke einer Glühlampe mit 1, 2, 3 … Batterien, bezogen auf eine Batterie: steigt, aber nicht proportional (der Glühdraht wird heißer) */
const LAMPE = [1, 1.45, 1.8, 2.1, 2.4];
const lampeMal = (wert: number, batterien: number) => rund(wert * LAMPE[batterien - 1]!, 2);
const Ih = (n: number | string) => `$I_${n}$ in $\\mathsf{A}$`;
/** Messwerte einer Tabelle einheitlich mit zwei Nachkommastellen (0,20 statt 0,2) */
const dz2 = (v: number) => v.toFixed(2).replace(".", ",");
const gapZelle = (v: number) => [{ gap: "number" as const, answer: v, decimal: true as const }];

function messReihe(rng: Rng, art: "reihe" | "zweig", gleich = false): { kopf: string[]; zeilen: number[][]; versuch: string[]; text: string } {
  const b = pick(rng, BASIS);
  const m = pick(rng, [3, 4]);
  const faktoren = Array.from({ length: m }, (_, i) => i + 1);
  const versuch = faktoren.map((f) => `${f} Batterie${f === 1 ? "" : "n"}`);
  if (art === "reihe") {
    const n = pick(rng, [3, 3, 4]);
    return { kopf: ["Versuch", ...Array.from({ length: n }, (_, i) => Ih(i + 1))], zeilen: faktoren.map((f) => Array.from({ length: n }, () => lampeMal(b, f))), versuch,
      text: `Du misst an ${n === 3 ? "drei" : "vier"} Stellen im unverzweigten Kreis und erhöhst die Zahl der Batterien.` };
  }
  const b2 = gleich ? b : pick(rng, BASIS.filter((x) => x !== b));
  const a = faktoren.map((f) => lampeMal(b, f));
  const c = faktoren.map((f) => lampeMal(b2, f));
  return { kopf: ["Versuch", Ih(0), Ih(1), Ih(2)], zeilen: faktoren.map((_, i) => [rund(a[i]! + c[i]!, 6), a[i]!, c[i]!]), versuch,
    text: `Zwei Lampen hängen parallel an der Batterie. Du misst in der Hauptleitung (vor der Verzweigung, ${name("I_0")}) und in beiden Zweigen (${name("I_1")}, ${name("I_2")}). Du erhöhst die Zahl der Batterien.` };
}

function messreihe(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const art = pick(rng, ["reihe", "zweig"] as const);
    const r = messReihe(rng, art);
    const cols = r.zeilen[0]!.length;
    const luecken = new Set<string>();
    // in jeder Zeile steht höchstens eine Lücke, insgesamt drei Lücken
    const zeilenIdx = shuffled(rng, r.zeilen.map((_, i) => i)).slice(0, 3);
    zeilenIdx.forEach((i) => luecken.add(`${i}:${1 + Math.floor(rng() * cols)}`));
    const rows = r.zeilen.map((z, i) => [[r.versuch[i]!], ...z.map((v, j) => (luecken.has(`${i}:${j + 1}`) ? gapZelle(v) : [dz2(v)]))]);
    const unit = art === "reihe" ? "Im unverzweigten Kreis" : "Bei der Verzweigung";
    return aufgabe(r.text, [
      step(`Trage die fehlenden Messwerte in die Tabelle ein.`, [art === "zweig" ? { ...plan(parallelAufbau([[amp("A_1"), lamp("L_1")], [amp("A_2"), lamp("L_2")]], amp("A_0"), [{ teil: 1, symbol: "I_0", wert: "" }, { teil: 2, symbol: "I_1", wert: "" }, { teil: 4, symbol: "I_2", wert: "" }])), klein: true } as Content : { ...plan(reiheAufbau([amp("A_1"), lamp("L"), ...Array.from({ length: cols - 1 }, (_, i) => amp(`A_${i + 2}`))], Array.from({ length: cols }, (_, i) => ({ teil: i === 0 ? 1 : i + 2, symbol: `I_${i + 1}`, wert: "" })))), klein: true } as Content, { t: "table", head: r.kopf.map((h) => [h]), rows: rows as never, rowHeads: true }],
        art === "reihe" ? "Schau, was in den Zeilen schon steht. Wie hängen die Stellen zusammen?" : "Schau, welche Werte in der Zeile schon stehen. Die Elektronen der Hauptleitung verteilen sich auf die Zweige.",
        `${unit} ${art === "reihe" ? "steht in jeder Zeile an allen Stellen derselbe Wert" : "ergeben die Stromstärken der Zweige zusammen den Wert der Hauptleitung"}.`),
    ], `messreihe 1 ${art} ${r.zeilen.map((z) => z.join(",")).join("|")} ${[...luecken].join(",")}`);
  }
  if (level === 2) {
    const art = pick(rng, ["reihe", "zweig"] as const);
    const gleich = false;
    const r = messReihe(rng, art, gleich);
    const rows = r.zeilen.map((z, i) => [[r.versuch[i]!], ...z.map((v) => [dz2(v)])]);
    const tab: Content = { t: "table", head: r.kopf.map((h) => [h]), rows: rows as never, rowHeads: true };
    const frage = art === "reihe"
      ? wahlC(rng, "In jeder Zeile steht an allen Stellen derselbe Wert.", [
        { text: "Die Werte werden von links nach rechts immer kleiner.", grund: "Die Werte in einer Zeile sind gleich. Der Stromkreis hat nur einen Weg, also ändert sich die Stromstärke von Stelle zu Stelle nicht.", code: "stromst.reihe-nimmt-ab", tag: "Stromstärke nimmt ab" },
        { text: "Die Werte werden von links nach rechts immer größer.", grund: "Sie wachsen nicht von Stelle zu Stelle. Sie wachsen nur von Zeile zu Zeile, wenn mehr Batterien angeschlossen sind.", code: "stromst.reihe-nimmt-zu", tag: "Stromstärke nimmt zu" },
        { text: "Die Werte hängen nicht von der Zahl der Batterien ab.", grund: "Doch: Mit mehr Batterien steigt die Stromstärke an allen Stellen. Schau auf die Spalten von oben nach unten.", code: "stromst.reihe-batterien", tag: "Batterien übersehen" },
      ])
      : wahlC(rng, "In jeder Zeile ergeben $I_1$ und $I_2$ zusammen $I_0$.", [
        { text: "In jeder Zeile ist $I_0$ so groß wie $I_1$.", grund: "Nur wenn die zweite Lampe gar nichts bekäme. Rechne eine Zeile nach: $I_0$ ist größer als jeder Zweigstrom.", code: "stromst.zweig-statt-haupt", tag: "Zweig statt Hauptleitung" },
        { text: "In jeder Zeile ist $I_0$ kleiner als $I_1$.", grund: "Die Hauptleitung führt die Elektronen aller Zweige, deshalb ist sie nie kleiner als ein Zweig.", code: "stromst.zweig-statt-haupt", tag: "Hauptleitung zu klein" },
        { text: "In jeder Zeile sind $I_1$ und $I_2$ gleich groß.", grund: "Das stimmt nicht: Die Lampen sind nicht gleich, schau noch einmal auf die Zahlen.", code: "stromst.zweige-gleich", tag: "Zweigströme gleich" },
      ]);
    const nachste = r.zeilen.length + 1;
    const weiter = r.zeilen[0]!.map((v) => lampeMal(v, nachste));
    if (art === "zweig") weiter[0] = rund(weiter[1]! + weiter[2]!, 6);
    const rechnen = art === "reihe"
      ? [step(`Du machst einen weiteren Versuch mit ${nachste} Batterien. Es gilt ${stromMath(weiter[0]!, "A", "I_1")}. Wie groß ist ${name("I_2")}?`, [stromFeld(weiter[0]!, "I_2", "A", reiheFehler(weiter[0]!))],
          "Wende an, was dir in den Zeilen aufgefallen ist.", "Im unverzweigten Kreis ist die Stromstärke an jeder Stelle gleich groß.")]
      // umgekehrt gefragt: Der Weg von Schritt 1 nennt die Regel, hier wird ein Zweigstrom gesucht (Differenz)
      : [step(`Du machst einen weiteren Versuch mit ${nachste} Batterien. Es gilt ${stromMath(weiter[0]!, "A", "I_0")} und ${stromMath(weiter[2]!, "A", "I_2")}. Wie groß ist ${name("I_1")}?`,
          [stromFeld(weiter[1]!, "I_1", "A", [{ value: weiter[0]!, message: "Das ist die Stromstärke der Hauptleitung. Ein Zweig führt nur einen Teil davon.", tag: "Hauptleitung statt Zweig" }, { value: rund(weiter[0]! + weiter[2]!, 6), message: "Du hast addiert. Die Hauptleitung führt mehr als jeder Zweig, also ist der Zweigstrom kleiner.", tag: "Teilströme addiert" }])],
          "Wende an, was dir in den Zeilen aufgefallen ist.", `Die Stromstärken der Zweige ergeben zusammen die in der Hauptleitung. Also gilt ${stromMath(weiter[0]!)} − ${stromMath(weiter[2]!)} = ${stromMath(weiter[1]!)}.`)];
    return aufgabe(r.text, [step("Was fällt dir in den Messwerten auf? Wähle den Satz, der in jeder Zeile stimmt.", [tab, frage], art === "reihe" ? "Vergleiche die Zahlen innerhalb einer Zeile." : "Rechne in einer Zeile die Werte der Zweige zusammen und vergleiche mit der Hauptleitung.",
      art === "reihe" ? "Im unverzweigten Stromkreis ist die Stromstärke an jeder Stelle gleich groß." : "Die Stromstärken in den Zweigen ergeben zusammen die in der Hauptleitung."), ...rechnen], `messreihe 2 ${art} ${r.zeilen.map((z) => z.join(",")).join("|")}`);
  }
  const art = pick(rng, ["reihe", "zweig"] as const);
  const r = messReihe(rng, art, rng() < 0.3);
  const rows = r.zeilen.map((z, i) => [[r.versuch[i]!], ...z.map((v) => [dz2(v)])]);
  const tab: Content = { t: "table", head: r.kopf.map((h) => [h]), rows: rows as never, rowHeads: true };
  const ok1 = "Eine Spalte für jede Messstelle";
  const ok2 = "In der Kopfzeile steht die Größe mit Einheit (Stromstärke in A)";
  const ok3 = "Eine Zeile für jeden Versuch";
  const falsch = [
    { text: "Nur die Zahl, die am größten war", grund: "Eine Messtabelle sammelt alle Messwerte. Sonst kann man kein Muster erkennen." },
    { text: "Die Werte, die ich erwarte", grund: "In die Tabelle gehören gemessene Werte, nicht Erwartungen." },
  ];
  const alle = shuffled(rng, [{ t: ok1, ok: true }, { t: ok2, ok: true }, { t: ok3, ok: true }, ...falsch.map((f) => ({ t: f.text, ok: false, g: f.grund }))]);
  const mehrfach: Content = { t: "choice", options: alle.map((a) => a.t), answer: alle.flatMap((a, i) => (a.ok ? [i] : [])), multiple: true,
    mistakes: alle.flatMap((a, i) => (a.ok ? [{ option: i, message: "Das gehört zu einer guten Messtabelle, du hast es nicht gewählt.", code: "stromst.tabelle-fehlt", tag: "Tabellenteil vergessen" }] : [{ option: i, message: (a as { g: string }).g, code: "stromst.tabelle-falsch", tag: "falscher Tabelleninhalt" }])) };
  const satz = art === "reihe"
    ? wahlC(rng, "Im unverzweigten Kreis ist die Stromstärke überall gleich groß.", [
      { text: "Im unverzweigten Kreis wird die Stromstärke hinter jedem Verbraucher kleiner.", grund: "Die Tabelle zeigt in jeder Zeile gleiche Werte. Hinter dem Verbraucher ist die Stromstärke nicht kleiner.", code: "stromst.reihe-nimmt-ab", tag: "Stromstärke nimmt ab" },
      { text: "Die Stromstärke hängt nur davon ab, wo man misst.", grund: "In jeder Zeile steht an allen Stellen derselbe Wert: Der Ort der Messung ändert nichts.", code: "stromst.ort-statt-batterie", tag: "Ort statt Batterien" },
    ])
    : wahlC(rng, "In der Hauptleitung ist die Stromstärke so groß wie die beiden Zweigströme zusammen.", [
      { text: "In der Hauptleitung ist die Stromstärke so groß wie im stärkeren Zweig.", grund: "Die Tabelle zeigt: Die Hauptleitung hat immer einen größeren Wert als jeder Zweig.", code: "stromst.zweig-statt-haupt", tag: "Zweig statt Hauptleitung" },
      { text: "Die Stromstärke in der Hauptleitung wird mit jedem weiteren Zweig kleiner.", grund: "In der Tabelle hat die Hauptleitung in jeder Zeile den größten Wert. Mit jedem weiteren Zweig fließt sogar mehr aus der Batterie, nicht weniger.", code: "stromst.zweig-statt-haupt", tag: "Stromstärke nimmt ab" },
    ]);
  return aufgabe(r.text, [
    step("Was gehört in die Messtabelle?", [mehrfach], "Eine Tabelle soll alle Messwerte so ordnen, dass man ein Muster sieht.", "Jede Messstelle bekommt eine Spalte, jeder Versuch eine Zeile. Die Kopfzeile nennt Größe und Einheit."),
    step("Hier siehst du die ausgefüllte Tabelle. Welcher Satz fasst das Ergebnis zusammen?", [tab, satz], "Schau, was in jeder Zeile gleich bleibt.", art === "reihe" ? "Im unverzweigten Kreis ist die Stromstärke überall gleich." : "In der Hauptleitung fließt so viel wie in beiden Zweigen zusammen."),
  ], `messreihe 3 ${art} ${r.zeilen.map((z) => z.join(",")).join("|")}`);
}

// ---------------------------------------------------------------------------

export const phy7StromstBlocks: BlockDef[] = [
  block("stromst-symbol-einheit", symbolEinheit),
  block("stromst-groessenordnung", groessenordnung),
  block("stromst-messen-einsetzen", messenEinsetzen),
  block("stromst-ablesen", ablesen),
  block("stromst-reihe", reihe),
  block("stromst-verzweigung", verzweigung),
  block("stromst-messreihe", messreihe),
  ...phy7LeistungBlocks,
];
