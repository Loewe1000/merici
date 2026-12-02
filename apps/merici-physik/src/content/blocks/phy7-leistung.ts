// Physik 7, Abschnitt 4.5 Energiestromstärke P: Einheit und Größenordnungen. Nur qualitativ: P ist die Energie pro Sekunde, 1 W = 1 J pro s, glatte Zahlen,
// keine Gleichung P = U · I, kein kWh. Typenschilder (t: "typenschild") und Energieflussbilder mit Bandbreiten in W (t: "sankey").
// Aus phy7-stromst.ts eingehängt; Katalogeinträge in catalog-physik7-stromst.ts.
import type { BlockDef, Content, EnergyForm, Level, Rng, SankeyBild, TypenschildContent } from "../types";
import { einheitUmrechnen, schaetzen, type UmrechnenSpec } from "../physik/rechenformate";
import { ordnen, text } from "./phy5-kit";
import { aufgabe, block, dz, groessenZuordnen, koerbe, labelFuer, pick, rund, sample, shuffled, step, wahlC, zg, type FalschC, type Gen, type Gerat, type KorbKarte } from "./phy7-stromst-kit";

const W = "W", KW = "kW", MW = "MW";

// ---------------------------------------------------------------------------
// Hilfen

const NBSP = " ";
const wattText = (w: number, einheit?: string): string => (einheit === W ? `${dz(w)}${NBSP}W` : einheit === KW ? `${dz(w / 1000)}${NBSP}kW` : einheit === MW ? `${dz(w / 1e6)}${NBSP}MW` : w >= 1_000_000 ? `${dz(w / 1e6)}${NBSP}MW` : w >= 1000 ? `${dz(w / 1000)}${NBSP}kW` : `${dz(w)}${NBSP}W`);
const wattFeld = (answer: number, sym: string, unit = "W", fehler: { value: number; message: string; tag: string }[] = []): Content => {
  const seen = new Set<number>([answer]);
  const f = fehler.filter((x) => x.value > 0 && !seen.has(x.value) && ![...seen].some((s) => Math.abs(s - x.value) <= 0.012 * s) && (seen.add(x.value), true));
  return { t: "groesse", draw: { gap: "groesse", answer, unit, unitMode: "any", label: labelFuer(sym), units: ["W", "kW", "J", "s"], ...(f.length ? { fehler: f } : {}) } };
};
const joule = (answer: number, fehler: { value: number; message: string; tag: string }[] = [], label = "$E =$"): Content => {
  const seen = new Set<number>([answer]);
  const f = fehler.filter((x) => x.value > 0 && !seen.has(x.value) && ![...seen].some((s) => Math.abs(s - x.value) <= 0.012 * s) && (seen.add(x.value), true));
  return { t: "groesse", draw: { gap: "groesse", answer, unit: "J", unitMode: "any", label, units: ["J", "kJ", "W", "s"], ...(f.length ? { fehler: f } : {}) } };
};
const art = (n: string) => n.charAt(0).toLowerCase() + n.slice(1);
/** „Der Föhn“ → „den Föhn“ */
const akk = (n: string) => n.replace(/^Der /, "den ").replace(/^Die /, "die ").replace(/^Das /, "das ");

// ---------------------------------------------------------------------------
// 4.5 leistung-symbol-einheit

interface Umr { von: string; nach: string; werte: number[]; kette: { zaehler: string; nenner: string }[] }
const UMR: Umr[] = [
  { von: W, nach: KW, werte: [500, 1500, 2500, 4000, 750, 200, 3000, 1200, 800, 6000], kette: [{ zaehler: "1 kW", nenner: "1000 W" }] },
  { von: KW, nach: W, werte: [0.5, 1.5, 2, 2.4, 0.8, 3, 0.06, 1.2, 0.25, 7], kette: [{ zaehler: "1000 W", nenner: "1 kW" }] },
  { von: KW, nach: MW, werte: [2000, 3500, 500, 1500, 4000, 800, 250, 6000], kette: [{ zaehler: "1 MW", nenner: "1000 kW" }] },
  { von: MW, nach: KW, werte: [1.5, 2, 3, 0.5, 0.8, 4.5, 10, 0.25], kette: [{ zaehler: "1000 kW", nenner: "1 MW" }] },
];
const LEIST_UNITS = [W, KW, MW];

function umrechnung(rng: Rng, stufe: Level, nicht?: Umr): UmrechnenSpec & { u: Umr } {
  const u = pick(rng, UMR.filter((x) => x !== nicht));
  return { stufe, wert: pick(rng, u.werte), von: u.von, nach: u.nach, symbol: "P", kette: u.kette, units: LEIST_UNITS, u };
}

function symbolEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const z = groessenZuordnen(rng, "P");
    return aufgabe("Jede physikalische Größe hat ein Formelzeichen und eine Einheit. Die Energiestromstärke nennt man auch Leistung.", z.schritte, `leistung-symbol-einheit 1 ${z.kontext}`);
  }
  if (level === 2) {
    const a = umrechnung(rng, 2), b = umrechnung(rng, 2, a.u);
    return { intro: [text("Die Energiestromstärke nennt man auch Leistung. Ihre Einheit ist das Watt.")], steps: [...einheitUmrechnen(a, rng).steps, ...einheitUmrechnen(b, rng).steps], context: `leistung-symbol-einheit 2 ${a.von}${a.nach}${a.wert} ${b.von}${b.nach}${b.wert}` };
  }
  const P = pick(rng, [5, 10, 20, 25, 40, 60, 75, 100, 150, 200, 500]);
  const g = pick(rng, ["Glühlampe", "Lampe", "Heizlüfter", "Motor", "Ventilator", "Radio"]);
  const dativ = g === "Motor" || g === "Ventilator" || g === "Heizlüfter" ? "Der" : g === "Radio" ? "Das" : "Die";
  const fehl: FalschC[] = [
    { text: `${dativ} ${g} überträgt insgesamt ${dz(P)} J Energie und ist dann leer.`, grund: "Das Watt gibt keine Gesamtmenge an. Es sagt, wie viel Energie in jeder Sekunde übertragen wird.", code: "leistung.insgesamt", tag: "Gesamtmenge statt pro Sekunde" },
    { text: `${dativ} ${g} braucht ${dz(P)} s, um 1 J zu übertragen.`, grund: `Das Watt sagt, wie viel Energie in jeder Sekunde übertragen wird. Hier sind es ${dz(P)} J in jeder Sekunde, nicht 1 J in ${dz(P)} s.`, code: "leistung.kehrwert", tag: "Kehrwert" },
    { text: `${dativ} ${g} überträgt in jeder Minute ${dz(P)} J Energie.`, grund: "Das Watt gehört zu einer Sekunde, nicht zu einer Minute. In einer Minute wird 60-mal so viel übertragen.", code: "leistung.minute", tag: "Minute statt Sekunde" },
  ];
  const t = pick(rng, [10, 20, 60]);
  const gesamt: FalschC[] = [
    { text: `${dz(P)} J`, grund: `Das ist die Energie aus nur einer Sekunde. Es sind aber ${t} Sekunden.`, code: "leistung.eine-sekunde", tag: "nur eine Sekunde gerechnet" },
    { text: `${dz(P + t)} J`, grund: `Du hast die Zahlen addiert. In jeder der ${t} Sekunden kommen ${dz(P)} J dazu.`, code: "leistung.addiert", tag: "Zahlen addiert" },
    { text: `${dz(Math.round((P / t) * 100) / 100)} J`, grund: "In jeder Sekunde kommt neue Energie dazu. Es wird nicht geteilt, sondern multipliziert.", code: "leistung.geteilt", tag: "geteilt statt mal" },
  ];
  return aufgabe(`${dativ} ${g} hat die Energiestromstärke ${zg(P, W, "P")}.`, [
    step("Was bedeutet das?", [wahlC(rng, `${dativ} ${g} überträgt in jeder Sekunde ${dz(P)} J Energie.`, fehl)], "Im Watt stecken Energie und Zeit. Auf welche Zeitspanne bezieht sich die Zahl?", `${dz(P)} W bedeutet: ${dz(P)} J Energie in jeder Sekunde.`),
    step(`Wie viel Energie überträgt ${dativ.toLowerCase()} ${g} in ${t} s?`, [wahlC(rng, `${dz(P * t)} J`, gesamt)], "In jeder Sekunde kommt die gleiche Energie dazu.", `${dz(P)} J in jeder Sekunde, ${t} Sekunden lang:\n${dz(P)} J · ${t} = ${dz(P * t)} J`),
  ], `leistung-symbol-einheit 3 ${g} ${P} ${t}`);
}

// ---------------------------------------------------------------------------
// 4.5 leistung-groessenordnung

const [WB, KB, MB] = [0, 1, 2];
const GERAETE: Gerat[] = [
  { name: "Die LED-Lampe", wert: 8, korb: WB }, { name: "Die Glühlampe", wert: 60, korb: WB }, { name: "Das Handy-Ladegerät", wert: 5, korb: WB }, { name: "Der Laptop", wert: 50, korb: WB },
  { name: "Der Fernseher", wert: 100, korb: WB }, { name: "Der Kühlschrank", wert: 100, korb: WB }, { name: "Die Taschenlampe", wert: 1, korb: WB },
  { name: "Der Fahrradscheinwerfer", wert: 3, korb: WB },
  { name: "Der Föhn", wert: 2000, korb: KB }, { name: "Der Wasserkocher", wert: 2000, korb: KB }, { name: "Der Elektroherd mit allen Platten", wert: 7000, korb: KB }, { name: "Der Automotor bei voller Fahrt", wert: 80000, korb: KB },
  { name: "Die Heizung eines Hauses", wert: 10000, korb: KB }, { name: "Die Solaranlage auf einem Hausdach", wert: 8000, korb: KB }, { name: "Der Staubsauger", wert: 1000, korb: KB },
  { name: "Die große Windkraftanlage", wert: 3_000_000, korb: MB }, { name: "Der Kraftwerksblock", wert: 1_000_000_000, korb: MB }, { name: "Der ICE", wert: 10_000_000, korb: MB }, { name: "Das Pumpspeicherkraftwerk", wert: 300_000_000, korb: MB },
];
const KORB_NAMEN = ["Watt (W)", "Kilowatt (kW)", "Megawatt (MW)"];
const EIN = [W, KW, MW];
const gText = (g: Gerat) => (g.wert >= 1_000_000 ? `${dz(g.wert / 1e6)}${NBSP}MW` : g.wert >= 1000 ? `${dz(g.wert / 1000)}${NBSP}kW` : `${dz(g.wert)}${NBSP}W`);

function groessenordnung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    let x = pick(rng, GERAETE), y = pick(rng, GERAETE);
    for (let i = 0; i < 60 && Math.max(x.wert, y.wert) / Math.min(x.wert, y.wert) < 10; i++) { x = pick(rng, GERAETE); y = pick(rng, GERAETE); }
    if (x === y) y = GERAETE.find((g) => g.korb !== x.korb)!;
    const gross = rng() < 0.5;
    const [richtig, falsch] = (x.wert > y.wert) === gross ? [x, y] : [y, x];
    const fehler: FalschC = { text: falsch.name, grund: "Es ist umgekehrt. Überlege, welches Gerät mehr Energie umsetzt.", code: "leistung.geraete-vertauscht", tag: "Geräte vertauscht" };
    return aufgabe(`Ein Vergleich: ${x.name} und ${art(y.name)}.`, [
      step(`Welches von beiden überträgt in jeder Sekunde ${gross ? "mehr" : "weniger"} Energie?`, [wahlC(rng, richtig.name, [fehler])], "Ordne beide grob ein: kleines Gerät, Heizgerät, Fahrzeug oder Kraftwerk?", `${richtig.name} überträgt ${gross ? "mehr" : "weniger"} Energie als ${art(falsch.name)}.`),
      step(`In welcher Einheit gibst du die Energiestromstärke für ${akk(richtig.name)} an?`, [wahlC(rng, EIN[richtig.korb]!, EIN.flatMap((e, k) => (k === richtig.korb ? [] : [{ text: e, grund: `${richtig.name} hat etwa ${gText(richtig)}. In ${e} wären das ${wattText(richtig.wert, e)}. ${k > richtig.korb ? "Die Einheit ist viel zu groß, die Zahl würde winzig" : "Die Einheit ist viel zu klein, die Zahl würde riesig"}.`, code: "leistung.einheit-groessenordnung", tag: "Einheit passt nicht" }])))],
        richtig.wert === 2000 ? `Eine Glühlampe hat etwa 60${NBSP}W. Welche Einheit gibt hier eine handliche Zahl?` : `Ein Föhn hat etwa 2${NBSP}kW. Welche Einheit gibt hier eine handliche Zahl?`, `Bei etwa ${gText(richtig)} passt ${EIN[richtig.korb]}.`),
    ], `leistung-groessenordnung 1 ${x.name} ${y.name} ${gross}`);
  }
  if (level === 2) {
    // Föhn und Glühlampe sind die Vergleichsgeräte der Rückmeldungen und kommen deshalb nicht als Kärtchen vor
    const pool = GERAETE.filter((g) => g.name !== "Der Föhn" && g.name !== "Die Glühlampe");
    const vorrat: KorbKarte[] = pool.map((g) => ({ text: g.name, korb: g.korb }));
    // Die Rückmeldung nennt den Bereich nicht, sie vergleicht mit einem bekannten Gerät
    const vergleich = (g: Gerat): string => (g.korb === WB ? `Vergleiche mit einem Föhn (2${NBSP}kW): ${g.name} überträgt viel weniger.` : g.korb === KB ? `${g.name} überträgt mehr als eine Glühlampe (60${NBSP}W), aber weniger als ein Kraftwerk.` : `Vergleiche mit einem Föhn (2${NBSP}kW): ${g.name} überträgt viel mehr.`);
    const fehler: Record<string, string> = Object.fromEntries(pool.map((g, i) => [vorrat[i]!.text, vergleich(g)]));
    const k1 = koerbe(rng, KORB_NAMEN, vorrat, pick(rng, [6, 7]), fehler);
    const k2 = koerbe(rng, KORB_NAMEN, vorrat.filter((v) => !k1.left.includes(v.text)), 5, fehler);
    return aufgabe("Geräte und Anlagen übertragen sehr verschieden viel Energie in jeder Sekunde.", [
      step("Ordne jedem Gerät den Bereich zu, in dem seine Energiestromstärke liegt.", [k1], "Vergleiche mit Geräten, die du aus dem Alltag kennst.", "Watt: unter 1000 W. Kilowatt: ab 1000 W. Megawatt: ab einer Million Watt."),
      step("Ordne auch diese Geräte ihrem Bereich zu.", [k2], "Je mehr Energie ein Gerät in jeder Sekunde umsetzt, desto größer ist seine Energiestromstärke.", "Die Bereiche sind von klein nach groß: W, kW, MW."),
    ], `leistung-groessenordnung 2 ${k1.left.join("|")}`);
  }
  // Die Schätzfrage in Schritt 2 hat den gleichen Wert wie kein Gerät der Reihe aus Schritt 1 (sonst steht die Antwort schon dort im Weg)
  const schaetz = pick(rng, GERAETE.filter((g) => g.korb === WB));
  const vorrat3 = GERAETE.filter((g) => g.wert !== schaetz.wert);
  let reihe: Gerat[] = [];
  for (let i = 0; i < 60; i++) {
    const s = sample(rng, vorrat3, 5).sort((a, b) => a.wert - b.wert);
    if (s.every((g, j) => j === 0 || g.wert / s[j - 1]!.wert >= 2)) { reihe = s; break; }
  }
  if (!reihe.length) reihe = [GERAETE[7]!, GERAETE[1]!, GERAETE[9]!, GERAETE[18]!, GERAETE[17]!];
  const s = schaetzen({ stufe: 3, frage: `Wie viel Energie überträgt ${art(schaetz.name)} etwa in jeder Sekunde?`, wert: schaetz.wert, einheit: "W", faktor: 5, vergleich: `${schaetz.name} hat etwa ${gText(schaetz)}.` }, rng);
  return aufgabe("Geräte übertragen sehr verschieden viel Energie in jeder Sekunde.", [
    step("Ordne die Geräte nach ihrer Energiestromstärke.", [ordnen(rng, reihe.map((g) => g.name), "von klein nach groß")],
      "Ordne zuerst grob: Ist es ein kleines Gerät, ein Heizgerät oder ein Kraftwerk?", reihe.map((g) => `${g.name} (${gText(g)})`).join("\n")),
    // schaetzen() legt die Frage in den Vorspann (intro), den wir hier nicht übernehmen: sie gehört in die Anweisung, sonst weiß das Kind nicht, was es schätzen soll
    ...s.steps.map((st) => ({ ...st, instruction: `Wie viel Energie überträgt ${art(schaetz.name)} etwa in jeder Sekunde? Eine Schätzung ist gut, wenn sie höchstens 5-mal zu groß oder zu klein ist.`, hint: schaetz.wert === 60 ? `Vergleiche mit einem Gerät, dessen Angabe du kennst, zum Beispiel einem Fernseher (etwa 100${NBSP}W).` : `Vergleiche mit einem Gerät, dessen Angabe du kennst, zum Beispiel einer Glühlampe (60${NBSP}W).` })),
  ], `leistung-groessenordnung 3 ${reihe.map((g) => g.name).join("|")} ${schaetz.name}`);
}

// ---------------------------------------------------------------------------
// 4.5 leistung-energie-pro-sekunde

const GERAETE_P: { n: string; dat: string; werte: number[]; verb: string }[] = [
  { n: "Lampe", dat: "Die", werte: [5, 10, 20, 40, 60, 100], verb: "leuchtet" },
  { n: "Glühlampe", dat: "Die", werte: [20, 40, 60, 100], verb: "leuchtet" },
  { n: "Motor", dat: "Der", werte: [10, 20, 50, 100, 200], verb: "läuft" },
  { n: "Ventilator", dat: "Der", werte: [20, 50, 100], verb: "läuft" },
  { n: "Heizlüfter", dat: "Der", werte: [500, 1000, 2000], verb: "heizt" },
  { n: "Radio", dat: "Das", werte: [5, 10, 20, 40], verb: "spielt" },
  { n: "Wasserkocher", dat: "Der", werte: [1000, 2000], verb: "heizt" },
];

type GeraetP = (typeof GERAETE_P)[number];
/** „der Ventilator“ (kleingeschrieben, mitten im Satz) */
const der = (g: GeraetP) => `${g.dat.toLowerCase()} ${g.n}`;

/** Tabelle „Zeit in s | Energie in J“: jede Zeile mit Zeit und Energie (P mal Zeit); Zeilen in luecken haben eine Zahlenlücke statt der Energie */
function zeitTabelle(P: number, zeiten: number[], luecken: Set<number>): Content {
  const rows = zeiten.map((z, i) => [[`${z} s`], luecken.has(i) ? [{ gap: "number" as const, answer: P * z, decimal: true as const }] : [dz(P * z)]]);
  return { t: "table", head: [["Zeit"], ["Energie in $\\mathsf{J}$"]], rows: rows as never, rowHeads: true };
}

function proSekunde(level: Level, rng: Rng): Gen {
  const g = pick(rng, GERAETE_P);
  const P = pick(rng, g.werte);
  if (level === 1 && rng() < 0.5) {
    // Tabelle: in 1 s steht die Energie schon da, für drei weitere Zeiten fehlt sie
    const zeiten = [1, ...sample(rng, [2, 3, 4, 5, 6, 8], 3).sort((a, b) => a - b)];
    const tz = pick(rng, [5, 8, 10, 12]);
    return aufgabe(`${g.dat} ${g.n} hat die Energiestromstärke ${zg(P, W, "P")}.`, [
      step("Wie viel Energie ist nach der jeweiligen Zeit übertragen?", [zeitTabelle(P, zeiten, new Set([1, 2, 3]))],
        "Watt bedeutet Joule pro Sekunde. Wie viel Energie kommt in jeder Sekunde dazu?", `In jeder Sekunde kommen ${zg(P, "J")} dazu.\n${zeiten.map((z) => `nach ${z} s: ${zg(P * z, "J")}`).join("\n")}`),
      step(`Wie viele Sekunden dauert es, bis ${der(g)} ${zg(P * tz, "J")} übertragen hat?`, [{ t: "groesse", draw: { gap: "groesse", answer: tz, unit: "s", unitMode: "any", label: "$t =$", units: ["s", "J", "W", "min"],
        fehler: [{ value: P * tz, message: "Das ist die Energie, nicht die Zeit. Gefragt ist, wie viele Sekunden nötig sind.", tag: "Energie statt Zeit" }, { value: 1, message: `In 1 s werden nur ${dz(P)} J übertragen. Für ${dz(P * tz)} J braucht das Gerät länger.`, tag: "nur eine Sekunde" }] } }],
        "In jeder Sekunde kommt dieselbe Energie dazu. Wie oft passt sie in die gesuchte Energie?", `${zg(P * tz, "J")} geteilt durch ${zg(P, "J")} in jeder Sekunde sind ${tz} s.`),
    ], `leistung-pro-sekunde 1 tabelle ${g.n} ${P} ${zeiten.join(",")}`);
  }
  if (level === 1) {
    const t2 = pick(rng, [2, 3, 5]);
    const zahl: Content = joule(P, [
      { value: P * 60, message: "Das wäre die Energie in einer Minute. Hier geht es um nur eine Sekunde.", tag: "Minute statt Sekunde" },
      { value: rund(P / 60, 6), message: "Die Zahl vor dem W ist schon die Energie in einer Sekunde. Du musst nicht durch 60 teilen.", tag: "durch 60 geteilt" },
    ]);
    return aufgabe(`${g.dat} ${g.n} hat die Energiestromstärke ${zg(P, W, "P")}.`, [
      step(`Wie viel Energie überträgt ${der(g)} in 1 s?`, [zahl], "Watt bedeutet Joule pro Sekunde.", `${zg(P, W)} bedeutet ${zg(P, "J")} in jeder Sekunde.`),
      step(`Wie viel Energie überträgt ${der(g)} in ${t2} s?`,
        [joule(P * t2, [
          { value: P, message: `Das ist die Energie in nur einer Sekunde. Es sind aber ${t2} Sekunden, in jeder wird so viel übertragen.`, tag: "nur eine Sekunde" },
          { value: P + t2, message: "Du hast die Zahlen addiert. In jeder Sekunde kommt dieselbe Energie dazu, also musst du mit der Zahl der Sekunden malnehmen.", tag: "addiert" },
        ])],
        `Pro Sekunde werden ${dz(P)} J übertragen. Wie oft kommt das vor?`, `${t2} s mal ${zg(P, "J")} sind ${zg(P * t2, "J")}.`),
    ], `leistung-pro-sekunde 1 ${g.n} ${P} ${t2}`);
  }
  if (level === 2 && rng() < 0.5) {
    // Tabelle: gegeben ist die Energie in 1 s, gesucht sind die Energien nach der halben, der ganzen und der doppelten Zeit; danach die Zeit für eine Energie
    const t = pick(rng, [10, 20, 30, 60].filter((tt) => g.werte.some((x) => x * tt * 2 <= 60000)));
    const P2 = pick(rng, g.werte.filter((x) => x * t * 2 <= 60000));
    const zeiten = [1, t / 2, t, t * 2];
    return aufgabe(`${g.dat} ${g.n} hat die Energiestromstärke ${zg(P2, W, "P")}.`, [
      step(`Wie viel Energie überträgt ${der(g)} in ${dz(t / 2)} s, ${t} s und ${t * 2} s?`, [zeitTabelle(P2, zeiten, new Set([1, 2, 3]))],
        "In jeder Sekunde wird gleich viel Energie übertragen. Doppelte Zeit heißt doppelt so viel Energie.", zeiten.map((z) => `nach ${dz(z)} s: ${zg(P2 * z, "J")}`).join("\n")),
      step(`Wie lange braucht ${der(g)} für ${dz(P2 * t * 3)} J Energie?`, [{ t: "groesse", draw: { gap: "groesse", answer: t * 3, unit: "s", unitMode: "any", label: "$t =$", units: ["s", "J", "W", "min"],
        fehler: [{ value: t * 2, message: `In ${t * 2} s werden nur ${dz(P2 * t * 2)} J übertragen. Es ist länger nötig.`, tag: "zu kurze Zeit" }, { value: P2 * t * 3 * P2, message: "Das ist viel zu groß. Teile die Energie durch die Energie, die in jeder Sekunde übertragen wird.", tag: "falsch gerechnet" }] } }],
        "Wie oft passt die Energie einer Sekunde in die gesamte Energie?", `${zg(P2 * t * 3, "J")} geteilt durch ${zg(P2, "J")} in jeder Sekunde sind ${t * 3} s.`),
    ], `leistung-pro-sekunde 2 tabelle ${g.n} ${P2} ${t}`);
  }
  if (level === 2) {
    const t = pick(rng, [10, 20, 30, 60]);
    const P2 = pick(rng, g.werte.filter((x) => x * t <= 60000));
    return aufgabe(`${g.dat} ${g.n} hat die Energiestromstärke ${zg(P2, W, "P")}.`, [
      step(`Wie viel Energie überträgt ${der(g)} in ${t} s?`, [joule(P2 * t, [
        { value: P2, message: `Das ist die Energie in nur einer Sekunde. Es sind aber ${t} Sekunden.`, tag: "nur eine Sekunde" },
        { value: P2 + t, message: "Du hast addiert. In jeder Sekunde wird dieselbe Energie übertragen, also multiplizierst du mit der Zahl der Sekunden.", tag: "addiert" },
        { value: rund(P2 / t, 6), message: "Du hast geteilt. Mit der Zeit wird die übertragene Energie größer, nicht kleiner.", tag: "geteilt" },
      ])], "In jeder Sekunde wird gleich viel Energie übertragen.", `${t} s mal ${zg(P2, "J")} sind ${zg(P2 * t, "J")}.`),
      step(`Wie lange braucht ${der(g)} für ${dz(P2 * t * 2)} J Energie?`, [{ t: "groesse", draw: { gap: "groesse", answer: t * 2, unit: "s", unitMode: "any", label: "$t =$", units: ["s", "J", "W", "min"],
        fehler: [{ value: t, message: "In dieser Zeit wird nur die Hälfte der Energie übertragen. Es ist die doppelte Zeit nötig.", tag: "halbe Zeit" }, { value: P2 * t * 2 * P2, message: "Das ist viel zu groß. Teile die Energie durch die Energie, die in jeder Sekunde übertragen wird.", tag: "falsch gerechnet" }] } }],
        "Wie oft passt die Energie einer Sekunde in die gesamte Energie?", `${zg(P2 * t * 2, "J")} geteilt durch ${zg(P2, "J")} in jeder Sekunde sind ${t * 2} s.`),
    ], `leistung-pro-sekunde 2 ${g.n} ${P2} ${t}`);
  }
  const g2 = pick(rng, GERAETE_P.filter((x) => x.n !== g.n));
  const Pb = pick(rng, g2.werte.filter((w) => w !== P).length ? g2.werte.filter((w) => w !== P) : [P * 2]);
  const t = pick(rng, [10, 20, 30]);
  const Pm = Math.max(P, Pb), Pw = Math.min(P, Pb);
  const grossG = P > Pb ? g : g2, kleinG = P > Pb ? g2 : g;
  const gross = `${grossG.dat} ${grossG.n}`, klein = `${kleinG.dat} ${kleinG.n}`;
  return aufgabe(`${g.dat} ${g.n} hat ${zg(P, W, "P")}, ${der(g2)} hat ${zg(Pb, W, "P")}. Beide sind ${t} s lang eingeschaltet.`, [
    step("Welches Gerät überträgt in dieser Zeit mehr Energie?", [wahlC(rng, gross, [
      { text: klein, grund: `${klein} überträgt in jeder Sekunde weniger Energie (${zg(Pw, W)}). Beide laufen gleich lang, deshalb überträgt ${der(kleinG)} in der ganzen Zeit weniger.`, code: "leistung.vergleich-falsch", tag: "Geräte vertauscht" },
      { text: "Beide gleich viel", grund: "Die Zeit ist gleich, aber nicht die Energiestromstärke. Das Gerät mit mehr Watt überträgt in jeder Sekunde mehr Energie.", code: "leistung.zeit-statt-leistung", tag: "nur die Zeit beachtet" },
    ])], "Beide laufen gleich lang. Was unterscheidet sie?", `${gross} hat die größere Energiestromstärke und überträgt deshalb in der gleichen Zeit mehr.`),
    step("Wie viel mehr Energie überträgt das stärkere Gerät? $\\Delta E$ heißt: Unterschied der Energie.", [joule((Pm - Pw) * t, [
      { value: Pm - Pw, message: `Das ist der Unterschied pro Sekunde. Es sind aber ${t} Sekunden.`, tag: "nur eine Sekunde" },
      { value: Pm * t, message: "Das ist die Energie des stärkeren Geräts allein. Gefragt ist, wie viel mehr es überträgt als das andere.", tag: "kein Unterschied" },
      { value: (Pm + Pw) * t, message: "Du hast die Energien addiert. Gefragt ist der Unterschied, also subtrahierst du.", tag: "addiert" },
    ], "$\\Delta E =$")],
      "Berechne die Energie beider Geräte in der gleichen Zeit und vergleiche.", `In ${t} s überträgt ${der(grossG)} ${zg(Pm * t, "J")}, ${der(kleinG)} ${zg(Pw * t, "J")}. Der Unterschied ist ${zg((Pm - Pw) * t, "J")}.`),
  ], `leistung-pro-sekunde 3 ${g.n}${P} ${g2.n}${Pb} ${t}`);
}

// ---------------------------------------------------------------------------
// 4.5 leistung-typenschild

const HERSTELLER = ["KLAROTEC", "BRILLUX", "NORDHAUS", "ZETTWERK", "HELLWERK", "TEKNOVA", "LUMINARA", "HAUSFIX", "PRIMAWATT", "ELMARO"];
const WOERTER = ["Leistung", "Nennleistung", "Anschlusswert", "Leistungsaufnahme"];
interface GeraetSchild { geraet: string; art: "Die" | "Der" | "Das"; modelle: string[]; watt: number[]; metall?: boolean }
const SCHILD_GERAETE: GeraetSchild[] = [
  { geraet: "Glühlampe", art: "Die", modelle: ["Klar", "Opal", "Classic"], watt: [25, 40, 60, 75, 100] },
  { geraet: "LED-Lampe", art: "Die", modelle: ["Matt", "Satin", "Lumo"], watt: [5, 8, 10, 12, 15] },
  { geraet: "Föhn", art: "Der", modelle: ["Frisch", "Breeze", "Turbo"], watt: [1200, 1600, 1800, 2000, 2200], metall: true },
  { geraet: "Wasserkocher", art: "Der", modelle: ["Klar", "Aqua", "Quick"], watt: [1500, 1800, 2000, 2200, 2400], metall: true },
  { geraet: "Toaster", art: "Der", modelle: ["Toast", "Crunch", "Golden"], watt: [700, 800, 900, 1000], metall: true },
  { geraet: "Staubsauger", art: "Der", modelle: ["Sauber", "Cleanix", "Vario"], watt: [700, 800, 1000, 1400, 1600], metall: true },
  { geraet: "Radio", art: "Das", modelle: ["Radius", "Klang", "Mini"], watt: [10, 15, 20, 30] },
  { geraet: "Fernseher", art: "Der", modelle: ["Bild", "Vision", "Slim"], watt: [60, 90, 110, 150] , metall: true },
  { geraet: "Laptop-Netzteil", art: "Das", modelle: ["Netz", "Slim", "Power"], watt: [45, 65, 90] },
  { geraet: "Kaffeemaschine", art: "Die", modelle: ["Kaffee", "Aroma", "Filter"], watt: [800, 1000, 1200, 1500] },
  { geraet: "Mixer", art: "Der", modelle: ["Misch", "Quirl", "Fresh"], watt: [250, 300, 400, 500] },
  { geraet: "Heizlüfter", art: "Der", modelle: ["Heiß", "Warm", "Turbo"], watt: [1000, 1500, 2000], metall: true },
];
const WEITERE: [string, string][][] = [
  [["Netzanschluss", "230 V ~ 50 Hz"]], [["Netzanschluss", "230 V ~ 50 Hz"], ["Schutzklasse", "II"]], [["Eingang", "230 V ~ 50 Hz"], ["Baujahr", "2024"]], [["Netzanschluss", "230 V ~ 50 Hz"], ["Hergestellt in", "der EU"]],
];

function schild(rng: Rng, g: GeraetSchild, watt: number, opt: { wort?: string; kw?: boolean; ohneLeistung?: boolean } = {}): TypenschildContent {
  const kw = opt.kw && watt >= 1000;
  const zeichen = shuffled(rng, ["ce", "isoliert", "tonne"] as const).slice(0, pick(rng, [1, 2, 3]));
  return {
    t: "typenschild", geraet: g.geraet, hersteller: pick(rng, HERSTELLER), modell: pick(rng, g.modelle),
    ...(opt.ohneLeistung ? {} : { leistung: { wert: kw ? watt / 1000 : watt, einheit: kw ? "kW" as const : "W" as const } }),
    wort: opt.wort ?? pick(rng, WOERTER), weitere: pick(rng, WEITERE), material: g.metall ? "metall" : pick(rng, ["aufkleber", "metall"] as const), zeichen: [...zeichen],
  };
}

function typenschild(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const g = pick(rng, SCHILD_GERAETE), w = pick(rng, g.watt);
    const s = schild(rng, g, w, { kw: false });
    return aufgabe(`Auf ${g.art === "Die" ? "der" : g.art === "Der" ? "dem" : "dem"} ${g.geraet} klebt ein Typenschild.`, [
      step(`Lies die Energiestromstärke ab. Auf dem Schild heißt sie „${s.wort}“.`, [s, wattFeld(w, "P", "W", [{ value: 230, message: "Die Angabe mit V gehört zum Anschluss an die Steckdose. Gesucht ist die Zahl mit W.", tag: "Angabe mit V gelesen" }, { value: 50, message: "Die Angabe mit Hz hat nichts mit der Energie zu tun. Gesucht ist die Zahl mit W.", tag: "Angabe mit Hz gelesen" }])],
        "Auf dem Schild stehen mehrere Zahlen. Suche die Zahl, hinter der W steht.", `${g.art} ${g.geraet} hat ${zg(w, W, "P")}.`),
      step(`Wie viel Energie überträgt ${g.art === "Die" ? "die" : g.art === "Der" ? "der" : "das"} ${g.geraet} in jeder Sekunde?`, [joule(w, [{ value: w * 60, message: "Das wäre in einer Minute. Gefragt ist eine Sekunde.", tag: "Minute statt Sekunde" }], "$E =$")], "Watt bedeutet Joule pro Sekunde.", `${zg(w, W)} bedeutet ${zg(w, "J")} in jeder Sekunde.`),
    ], `typenschild 1 ${g.geraet} ${w} ${s.hersteller} ${s.wort}`);
  }
  if (level === 2) {
    const g1 = pick(rng, SCHILD_GERAETE.filter((x) => x.watt.some((w) => w >= 1000))), g2 = pick(rng, SCHILD_GERAETE.filter((x) => x.geraet !== g1.geraet && x.watt.some((w) => w >= 1000)));
    const w1 = pick(rng, g1.watt.filter((w) => w >= 1000)), pool2 = g2.watt.filter((w) => w >= 1000 && w !== w1);
    const w2 = pool2.length ? pick(rng, pool2) : w1 + 200;
    const [a, b] = [schild(rng, g1, w1, { kw: true }), schild(rng, g2, w2, { kw: rng() < 0.5 })];
    const gross = w1 > w2 ? g1 : g2, klein = w1 > w2 ? g2 : g1;
    const gr = (x: GeraetSchild) => `${x.art} ${x.geraet}`;
    const gD = (x: GeraetSchild) => `${x.art === "Die" ? "die" : x.art === "Der" ? "der" : "das"} ${x.geraet}`;
    return aufgabe(`Zwei Typenschilder: ${gD(g1)} und ${gD(g2)}.`, [
      step("Welches Gerät überträgt in jeder Sekunde mehr Energie?", [a, b, wahlC(rng, gr(gross), [{ text: gr(klein), grund: `${gr(klein)} hat ${wattText(Math.min(w1, w2))}, ${art(gr(gross))} dagegen ${wattText(Math.max(w1, w2))}. Vergleiche immer in derselben Einheit, hier zum Beispiel in W.`, code: "leistung.einheit-vergleich", tag: "Einheiten nicht beachtet" }])],
        "Rechne beide Angaben in dieselbe Einheit um, dann kannst du die Zahlen vergleichen.", `${gr(gross)}: ${wattText(Math.max(w1, w2))}, ${art(gr(klein))}: ${wattText(Math.min(w1, w2))}.`),
      step("Wie viele Watt mehr hat das stärkere Gerät?", [wattFeld(Math.abs(w1 - w2), "ΔP", "W", [{ value: w1 + w2, message: "Du hast die beiden Angaben addiert. Gefragt ist der Unterschied.", tag: "addiert" }, { value: Math.abs(w1 - w2) / 1000, message: "Das sind kW, nicht W. Die Antwort in W ist 1000-mal so groß.", tag: "kW statt W" }])],
        "Rechne beide in W um und ziehe die kleinere von der größeren Zahl ab.", `${zg(Math.max(w1, w2), W)} minus ${zg(Math.min(w1, w2), W)} sind ${zg(Math.abs(w1 - w2), W)}.`),
    ], `typenschild 2 ${g1.geraet}${w1} ${g2.geraet}${w2}`);
  }
  const LAMPEN: [number, number][] = [[60, 8], [40, 5], [100, 13], [75, 10], [25, 3], [60, 7], [40, 6], [100, 15], [75, 9], [25, 4]];
  const [gl, led] = pick(rng, LAMPEN);
  const items = [{ wat: gl, s: schild(rng, SCHILD_GERAETE[0]!, gl), name: "Glühlampe" }, { wat: led, s: schild(rng, SCHILD_GERAETE[1]!, led), name: "LED-Lampe" }];
  const m = shuffled(rng, items);
  const buchst = (i: number) => String.fromCharCode(65 + i);
  const richtigIdx = m.findIndex((x) => x.wat === led);
  const wahlKarten: Content = {
    t: "choice", options: m.map((_, i) => `Lampe ${buchst(i)}`), answer: [richtigIdx],
    mistakes: m.flatMap((x, i) => (i === richtigIdx ? [] : [{ option: i, message: `Lampe ${buchst(i)} hat ${wattText(x.wat)}. Sie leuchtet gleich hell, überträgt aber in jeder Sekunde mehr Energie als die ${wattText(led)}-Lampe.`, code: "leistung.mehr-watt-besser", tag: "größeres W gewählt" }])),
  };
  return aufgabe("Zwei Lampen leuchten gleich hell. Du siehst ihre Typenschilder.", [
    step("Welche Lampe überträgt in jeder Sekunde weniger Energie?", [...m.flatMap((x, i): Content[] => [{ t: "text", parts: [{ bold: `Lampe ${buchst(i)}` }] }, x.s]), wahlKarten], "Vergleiche die Angaben in Watt auf den Typenschildern.", `Die LED-Lampe hat nur ${zg(led, W)}, die Glühlampe ${zg(gl, W)}.`),
    step("Die LED-Lampe überträgt für dasselbe Licht weniger Energie. Warum ist das gut?", [wahlC(rng, "Sie gibt weniger thermische Energie an die Umgebung ab.", [
      { text: "Die Lampe mit den meisten Watt leuchtet am hellsten.", grund: "Die Lampen leuchten gleich hell. Watt sagt nur, wie viel Energie pro Sekunde fließt.", code: "leistung.mehr-watt-heller", tag: "Watt als Helligkeit" },
      { text: "Die LED überträgt gar keine Energie.", grund: "Auch die LED überträgt Energie, nur viel weniger pro Sekunde.", code: "leistung.keine-energie", tag: "LED ohne Energie" },
      { text: "Sie leuchtet nur halb so hell, deshalb sind es weniger Watt.", grund: "Beide leuchten gleich hell. Der Unterschied liegt darin, wie viel der Energie als thermische Energie in die Umgebung geht.", code: "leistung.weniger-hell", tag: "weniger hell vermutet" },
    ])], "Wohin geht der Rest der übertragenen Energie?", "Bei der Glühlampe geht der größte Teil als thermische Energie an die Umgebung."),
    step("Wie viel Energie spart die LED-Lampe gegenüber der Glühlampe in 10 s?", [joule((gl - led) * 10, [
      { value: gl - led, message: "Das ist der Unterschied pro Sekunde. Es sind aber 10 Sekunden.", tag: "nur eine Sekunde" },
      { value: gl * 10, message: "Das ist die Energie der Glühlampe allein. Gefragt ist der Unterschied zur LED.", tag: "kein Unterschied" },
    ], "$\\Delta E =$")],
      "Berechne den Unterschied der Energiestromstärken. Wie viel Energie ist das in 10 s?", `${zg(gl, W)} minus ${zg(led, W)} sind ${zg(gl - led, W)}. In 10 s sind das ${zg((gl - led) * 10, "J")}.`),
  ], `typenschild 3 ${gl} ${led} ${m.map((x) => x.name).join("")}`);
}

// ---------------------------------------------------------------------------
// 4.5 leistung-kette: Energieflussbilder mit Bandbreiten in W

interface KettenGeraet { name: string; eingang: string; baender: { name: string; anteil: number; art: EnergyForm; umgebung?: boolean }[]; eingaenge: number[] }
// Föhn und Heizlüfter: thermische Energie der Luft ist das Ziel, ein kleiner Teil geht über das Gehäuse an die Umgebung.
// Schall steht hier nirgends: Mit Zahlen wäre er immer falsch, Haushaltsgeräte geben weit unter 1 W als Schall ab (Kritik 19.11.2026).
const KETTEN: KettenGeraet[] = [
  { name: "Glühlampe", eingang: "elektrische Energie", eingaenge: [20, 40, 60, 100], baender: [{ name: "Strahlungsenergie (Licht)", anteil: 0.05, art: "strahlung" }, { name: "thermische Energie an die Umgebung", anteil: 0.95, art: "thermisch", umgebung: true }] },
  { name: "Wasserkocher", eingang: "elektrische Energie", eingaenge: [1000, 1500, 2000, 2500], baender: [{ name: "thermische Energie des Wassers", anteil: 0.9, art: "thermisch" }, { name: "thermische Energie an die Umgebung", anteil: 0.1, art: "thermisch", umgebung: true }] },
  { name: "Ventilator", eingang: "elektrische Energie", eingaenge: [50, 100, 150, 200], baender: [{ name: "Bewegungsenergie der Luft", anteil: 0.8, art: "bewegung" }, { name: "thermische Energie an die Umgebung", anteil: 0.2, art: "thermisch", umgebung: true }] },
  { name: "LED-Lampe", eingang: "elektrische Energie", eingaenge: [5, 8, 10], baender: [{ name: "Strahlungsenergie (Licht)", anteil: 0.3, art: "strahlung" }, { name: "thermische Energie an die Umgebung", anteil: 0.7, art: "thermisch", umgebung: true }] },
  { name: "Föhn", eingang: "elektrische Energie", eingaenge: [1000, 2000], baender: [{ name: "thermische Energie der Luft", anteil: 0.88, art: "thermisch" }, { name: "Bewegungsenergie der Luft", anteil: 0.1, art: "bewegung" }, { name: "thermische Energie des Gehäuses an die Umgebung", anteil: 0.02, art: "thermisch", umgebung: true }] },
  { name: "Mixer", eingang: "elektrische Energie", eingaenge: [200, 300, 500], baender: [{ name: "Bewegungsenergie", anteil: 0.7, art: "bewegung" }, { name: "thermische Energie an die Umgebung", anteil: 0.3, art: "thermisch", umgebung: true }] },
  { name: "Staubsauger", eingang: "elektrische Energie", eingaenge: [700, 1000, 1400], baender: [{ name: "Bewegungsenergie der Luft", anteil: 0.6, art: "bewegung" }, { name: "thermische Energie an die Umgebung", anteil: 0.4, art: "thermisch", umgebung: true }] },
  { name: "Heizlüfter", eingang: "elektrische Energie", eingaenge: [1000, 1500, 2000], baender: [{ name: "thermische Energie der Luft", anteil: 0.93, art: "thermisch" }, { name: "Bewegungsenergie der Luft", anteil: 0.05, art: "bewegung" }, { name: "thermische Energie des Gehäuses an die Umgebung", anteil: 0.02, art: "thermisch", umgebung: true }] },
  { name: "Elektromotor", eingang: "elektrische Energie", eingaenge: [100, 200, 500], baender: [{ name: "Bewegungsenergie", anteil: 0.9, art: "bewegung" }, { name: "thermische Energie an die Umgebung", anteil: 0.1, art: "thermisch", umgebung: true }] },
];

const GESCHLECHT: Record<string, "Der" | "Die" | "Das"> = { "Glühlampe": "Die", "LED-Lampe": "Die", Wasserkocher: "Der", Ventilator: "Der", Föhn: "Der", Mixer: "Der", Staubsauger: "Der", "Heizlüfter": "Der", Elektromotor: "Der" };
/** „Ein Föhn“ / „Eine Glühlampe“ */
const ein = (n: string) => `${GESCHLECHT[n] === "Die" ? "Eine" : "Ein"} ${n}`;
/** „Beim Föhn“ / „Bei der Glühlampe“ */
const beim = (n: string) => `${GESCHLECHT[n] === "Die" ? "Bei der" : "Beim"} ${n}`;

function kettenBild(k: KettenGeraet, p: number, opt: { verdeckt?: number; bezug?: number; titel?: string; eingangName?: string } = {}): SankeyBild {
  const baender = k.baender.map((b, i) => ({ name: b.name, wert: rund(p * b.anteil, 6), art: b.art, ...(b.umgebung ? { umgebung: true } : {}), ...(opt.verdeckt === i ? { verdeckt: true } : {}) }));
  return { eingang: { name: opt.eingangName ?? `${k.name}: ${k.eingang}`, art: "elektrisch" }, baender, werte: true, einheit: "W", ...(opt.bezug ? { bezug: opt.bezug } : {}), ...(opt.titel ? { titel: opt.titel } : {}) };
}
const sankeyZahl = (bild: SankeyBild): Content => ({ t: "sankey", draw: { gap: "sankey", modus: "zahl", bild } });
/** beim Antippen steht „an die Umgebung“ nicht schon im Bandnamen: Das Kind erkennt die Umgebungs-Bänder an der Zeichnung */
const sankeyWahl = (bild: SankeyBild, ziel: "umgebung" | "schmalstes" | "breitestes"): Content => ({ t: "sankey", draw: { gap: "sankey", modus: "waehlen", bild: { ...bild, werte: false, baender: bild.baender.map((b) => ({ ...b, name: b.name.replace(/ an die Umgebung$/, "") })) }, ziel } });
const sankeyBild = (bild: SankeyBild): Content => ({ t: "sankey", bild, kompakt: true });

/** im Energieflussbild stehen alle Werte in W (auch ab 1000), darum rechnen Weg und Text hier ebenfalls in W */
const wT = (w: number): string => wattText(w, W);

function kette(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const zwei = KETTEN.filter((k) => k.baender.length === 2);
    const k1 = pick(rng, zwei), k2 = pick(rng, zwei.filter((x) => x !== k1));
    const p1 = pick(rng, k1.eingaenge), p2 = pick(rng, k2.eingaenge);
    const umg = k1.baender.findIndex((b) => b.umgebung), nutz = k2.baender.findIndex((b) => !b.umgebung);
    return aufgabe("Das Bild zeigt, wie viel Energie pro Sekunde hinein und heraus fließt.", [
      step(`${ein(k1.name)} nimmt ${wT(p1)} auf. Wie groß ist die fehlende Energiestromstärke?`, [sankeyZahl(kettenBild(k1, p1, { verdeckt: umg }))],
        "Es fließt genauso viel heraus, wie hineinfließt. Wie viel fehlt noch?", `${wT(p1)} fließen hinein. Davon sind ${wT(p1 - rund(p1 * k1.baender[umg]!.anteil, 6))} nutzbar, der Rest von ${wT(rund(p1 * k1.baender[umg]!.anteil, 6))} geht an die Umgebung.`),
      step(`${ein(k2.name)} nimmt ${wT(p2)} auf. Trage die fehlende Energiestromstärke ein.`, [sankeyZahl(kettenBild(k2, p2, { verdeckt: nutz }))],
        "Die Summe der Bänder muss so groß sein wie der Eingang.", `Hinein fließen ${wT(p2)}. Zur Umgebung gehen ${wT(rund(p2 * k2.baender.find((b) => b.umgebung)!.anteil, 6))}. Der Rest von ${wT(rund(p2 * (1 - k2.baender.find((b) => b.umgebung)!.anteil), 6))} wird genutzt.`),
    ], `leistung-kette 1 ${k1.name}${p1} ${k2.name}${p2}`);
  }
  if (level === 2) {
    const drei = KETTEN.filter((k) => k.baender.length === 3);
    const zwei = KETTEN.filter((k) => k.baender.length === 2);
    const k1 = pick(rng, drei), k2 = pick(rng, [...drei, ...zwei].filter((k) => k !== k1));
    const p1 = pick(rng, k1.eingaenge), p2 = pick(rng, k2.eingaenge);
    const u1 = k1.baender.findIndex((b) => b.umgebung);
    const bild2 = kettenBild(k2, p2);
    return aufgabe("Mehrere Energieströme verlassen ein Gerät. Die Summe aller Bänder ist so groß wie der Eingang.", [
      step(`${ein(k1.name)} nimmt ${wT(p1)} auf. Berechne die fehlende Energiestromstärke.`, [sankeyZahl(kettenBild(k1, p1, { verdeckt: u1 }))],
        "Zähle die vorhandenen Bänder zusammen und ziehe sie vom Eingang ab.", `Der Eingang hat ${wT(p1)}. Die anderen Bänder haben zusammen ${wT(p1 - rund(p1 * k1.baender[u1]!.anteil, 6))}. Für das fehlende Band bleiben ${wT(rund(p1 * k1.baender[u1]!.anteil, 6))}.`),
      step(`${beim(k2.name)}: Welche Energie geht ungenutzt an die Umgebung?`, [sankeyWahl(bild2, "umgebung")],
        "Welches Band zeigt Energie, die niemand nutzt?", "Energie, die an die Umgebung geht, kann nicht mehr genutzt werden. Sie ist aber nicht weg, sie verteilt sich in der Umgebung."),
    ], `leistung-kette 2 ${k1.name}${p1} ${k2.name}${p2}`);
  }
  const PAARE: [number, number, number][] = [[60, 3, 8], [40, 2, 5], [100, 5, 12], [20, 1, 3], [60, 3, 7], [60, 3, 9], [40, 2, 6], [100, 5, 15], [80, 4, 10], [80, 4, 11], [120, 6, 15], [20, 1, 4]];
  const [gl, licht, led] = pick(rng, PAARE);
  const gluehNeu: KettenGeraet = { name: "Glühlampe", eingang: "elektrische Energie", eingaenge: [gl], baender: [{ name: "Strahlungsenergie (Licht)", anteil: licht / gl, art: "strahlung" }, { name: "thermische Energie an die Umgebung", anteil: 1 - licht / gl, art: "thermisch", umgebung: true }] };
  const ledNeu: KettenGeraet = { name: "LED-Lampe", eingang: "elektrische Energie", eingaenge: [led], baender: [{ name: "Strahlungsenergie (Licht)", anteil: licht / led, art: "strahlung" }, { name: "thermische Energie an die Umgebung", anteil: 1 - licht / led, art: "thermisch", umgebung: true }] };
  const zweiteFrage = rng() < 0.5;
  // die Zahl des Umgebungs-Bandes steht im Bild erst gar nicht: Schritt 2 fragt genau diesen Wert
  const bg = kettenBild(gluehNeu, gl, { bezug: gl, verdeckt: 1 }), bl = kettenBild(ledNeu, led, { bezug: gl, verdeckt: 1 });
  /** im Auswahlschritt trägt der Eingang keinen Gerätenamen, sonst wäre die Frage „Welches Bild gehört zur Glühlampe?“ schon beantwortet */
  const neutral = (b: SankeyBild, wort: string): SankeyBild => ({ ...b, eingang: { ...b.eingang, name: `Bild ${wort}, elektrische Energie` } });
  const glueh = rng() < 0.5;   // Bild A ist die Glühlampe oder die LED-Lampe
  const bildA = glueh ? bg : bl, bildB = glueh ? bl : bg;
  const kk: Content = { t: "choice", options: ["Bild A", "Bild B"], answer: [glueh ? 0 : 1], mistakes: [{ option: glueh ? 1 : 0, message: "Dieses Bild hat ein kleines Band an die Umgebung. Bei der Glühlampe geht der größte Teil der Energie als thermische Energie an die Umgebung.", code: "leistung.lampen-vertauscht", tag: "Lampen vertauscht" }] };
  return aufgabe(`Eine Glühlampe und eine LED-Lampe strahlen beide ${wT(licht)} als Licht ab. Breitere Bänder bedeuten mehr Energie pro Sekunde.`, [
    step("Welches Bild gehört zur Glühlampe?", [sankeyBild(neutral(bildA, "A")), sankeyBild(neutral(bildB, "B")), kk], "Wie viel Energie nimmt jede Lampe am Eingang auf?", `Die Glühlampe nimmt ${wT(gl)} auf, die LED-Lampe nur ${wT(led)} für dasselbe Licht.`),
    step(`Wie viel thermische Energie pro Sekunde geht bei der ${zweiteFrage ? "Glühlampe" : "LED-Lampe"} an die Umgebung?`, [sankeyZahl(kettenBild(zweiteFrage ? gluehNeu : ledNeu, zweiteFrage ? gl : led, { verdeckt: 1, bezug: gl }))], "Eingang minus Licht ergibt den Rest.", `${wT(zweiteFrage ? gl : led)} minus ${wT(licht)} sind ${wT((zweiteFrage ? gl : led) - licht)}.`),
    step("Welche Lampe gibt mehr thermische Energie an die Umgebung ab? Wie viel mehr ist es?", [wahlC(rng, `Die Glühlampe gibt ${wT(gl - led)} mehr ab als die LED-Lampe.`, [
      { text: `Die LED-Lampe gibt ${wT(gl - led)} mehr ab als die Glühlampe.`, grund: "Die LED nimmt am Eingang weniger Energie auf und strahlt gleich viel Licht ab. Deshalb bleibt bei ihr weniger für die Umgebung.", code: "leistung.lampen-vertauscht", tag: "Lampen vertauscht" },
      { text: `Die Glühlampe gibt ${wT(gl)} mehr ab als die LED-Lampe.`, grund: `${wT(gl)} ist der Eingang der Glühlampe. Gefragt ist der Unterschied der Bänder zur Umgebung.`, code: "leistung.eingang-statt-unterschied", tag: "Eingang statt Unterschied" },
      { text: "Beide geben gleich viel ab, sie leuchten ja gleich hell.", grund: "Gleich ist nur das Licht. Die Energie, die nicht als Licht herauskommt, ist bei der Glühlampe viel größer.", code: "leistung.gleich-hell-gleich", tag: "gleich hell, gleich viel" },
    ])], "Ziehe bei jeder Lampe das Licht vom Eingang ab. Vergleiche dann.", `An die Umgebung gehen bei der Glühlampe ${wT(gl - licht)}, bei der LED-Lampe ${wT(led - licht)}.\nDer Unterschied ist ${wT(gl - led)}.`),
  ], `leistung-kette 3 ${gl} ${licht} ${led}`);
}

export const phy7LeistungBlocks: BlockDef[] = [
  block("leistung-symbol-einheit", symbolEinheit),
  block("leistung-groessenordnung", groessenordnung),
  block("leistung-energie-pro-sekunde", proSekunde),
  block("leistung-typenschild", typenschild),
  block("leistung-kette", kette),
];
