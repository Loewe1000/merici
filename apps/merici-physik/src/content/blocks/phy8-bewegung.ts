// Physik Jahrgang 8, Kapitel 2 „Bewegung und Masse“ nach KATALOG-JG07-08.md.
// Die Zahlen rechnen die Formate (ggfra, messreihe, steigungFlaeche, rechenformate), nicht der Generator.
// Hausbegriffe: „Geschwindigkeit“, „Masse“, „Kraft“; Taschenrechner ab Stufe 2, wo ein Wert nicht glatt ist.
import type { BlockDef, Content, Level, Pt, Rng } from "../types";
import { punktZahl, zahlGap, zg } from "../physik/formatkit";
import { einheitUmrechnen, schaetzen, umrechnenErgebnis, type UmrechnenSpec } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { steigungFlaeche } from "../physik/steigungFlaeche";
import { between, block, deutsch, F, G, groesseFeld, pick, poolAufgabe, rechne, rund, sample, schritt, wahl, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };

// ---------------------------------------------------------------------------
// Nachbearbeitung der Schritte aus den gemeinsamen Formaten (nur für dieses Kapitel)

/** Inhalt eines Schritts, soweit hier daran etwas geändert wird */
type Teil = {
  t: string;
  draw?: { label?: string; answer?: number; absTolerance?: number; relTolerance?: number; fehler?: { value: number; message: string; tag?: string }[] };
  options?: string[]; answer?: number[]; mistakes?: { option: number; message: string }[];
  parts?: unknown[];
};
const teile = (c: Content[]) => c as unknown as Teil[];

/** Feldbeschriftungen wie „Zeit t =“: geschütztes Leerzeichen, sonst klebt das Formelzeichen am Wort */
function mitAbstand(gen: Gen): Gen {
  for (const st of gen.steps) for (const c of teile(st.content)) if (c.t === "groesse" && c.draw?.label) c.draw.label = c.draw.label.replace(" $", "\u00A0$");
  return gen;
}

/** Vertauschte Rechnung beim Einsetzen mit eigener Rückmeldung (Schritt, in dem nur die Zahlen eingesetzt werden) */
function mitTermFehlern(gen: Gen, fehler: { term: string; message: string }[]): Gen {
  for (const st of gen.steps) for (const c of teile(st.content)) {
    if (c.t !== "text") continue;
    for (const teil of c.parts ?? []) {
      const g = teil as { gap?: string; answer?: string; mistakes?: { term: string; message: string }[] };
      if (g?.gap === "term") {
        // gleiche Werte (etwa bei s = 1) nur einmal, sonst käme die falsche Rückmeldung an
        const wert = (term: string) => { const [a, b] = term.split(/[/*]/).map(Number); return Number((term.includes("/") ? a! / b! : a! * b!).toPrecision(9)); };
        const belegt = new Set([wert(g.answer!)]);
        g.mistakes = [...(g.mistakes ?? []), ...fehler.filter((f) => !belegt.has(wert(f.term)) && belegt.add(wert(f.term)))];
      }
    }
  }
  return gen;
}
const bruchTerm = (a: number, b: number) => `${punktZahl(a)}/${punktZahl(b)}`;
const malTerm = (a: number, b: number) => `${punktZahl(a)}*${punktZahl(b)}`;

/** Einheit umrechnen: Rückmeldungen für falsche Richtung und falschen Faktor, Tipp mit der Frage nach dem Zusammenhang der Einheiten */
function umrechnen(spec: UmrechnenSpec, rng: Rng): Gen {
  const a = einheitUmrechnen(spec, rng);
  const ergebnis = umrechnenErgebnis(spec);
  const faktor = ergebnis / spec.wert;
  const zusammengesetzt = spec.von.includes("/") || spec.nach.includes("/");
  const [gross, klein] = faktor >= 1 ? [spec.von, spec.nach] : [spec.nach, spec.von];
  const frage = zusammengesetzt
    ? "Wie viele Meter sind 1 km, und wie viele Sekunden sind 1 h?"
    : `Wie viele ${klein} sind 1 ${gross}?`;
  const fehler: { value: number; message: string; tag?: string }[] = [];
  const merke = (value: number, message: string, tag: string) => {
    const v = Number(value.toPrecision(10));
    if (Math.abs(v - ergebnis) <= 0.02 * Math.abs(ergebnis)) return;
    if (!fehler.some((f) => Math.abs(f.value - v) <= 1e-9 * Math.abs(v))) fehler.push({ value: v, message, tag });
  };
  merke(spec.wert / faktor, `Du hast in die falsche Richtung gerechnet. Wird die Zahl in ${spec.nach} größer oder kleiner?`, "falsche Richtung");
  for (const z of [10, 100, 1000]) for (const v of [ergebnis * z, ergebnis / z]) merke(v, `Prüfe den Umrechnungsfaktor: ${frage}`, "falscher Faktor");
  for (const st of a.steps) {
    for (const c of teile(st.content)) {
      if (c.t === "groesse" && c.draw) c.draw.fehler = fehler;
      // „Was passiert mit der Zahl?“: auch die Optionen mit falschem Faktor bekommen einen Grund
      if (c.t === "choice" && c.options) {
        const vorhanden = new Set((c.mistakes ?? []).map((m) => m.option));
        c.mistakes = [...(c.mistakes ?? []), ...c.options.flatMap((_, option) => (c.answer!.includes(option) || vorhanden.has(option) ? [] : [{ option, message: `Prüfe den Faktor: ${frage}` }]))];
        st.hint = frage;
      }
    }
    if (st.hint === "Je kleiner die Einheit, desto größer die Zahl.") st.hint = frage;
  }
  return a;
}

// ---------------------------------------------------------------------------
// 2.1 Größen, Zahlenwert und Einheit

const GROESSEN = [
  { symbol: "s", name: "Weg", artikel: "zum", einheit: "m", frage: "Der Weg wird in Metern gemessen." },
  { symbol: "t", name: "Zeit", artikel: "zur", einheit: "s", frage: "Die Zeit wird in Sekunden gemessen." },
  { symbol: "v", name: "Geschwindigkeit", artikel: "zur", einheit: "m/s", frage: "Die Geschwindigkeit wird in Metern pro Sekunde gemessen." },
  { symbol: "m", name: "Masse", artikel: "zur", einheit: "kg", frage: "Die Masse wird in Kilogramm gemessen." },
  { symbol: "F", name: "Kraft", artikel: "zur", einheit: "N", frage: "Die Kraft wird in Newton gemessen." },
  { symbol: "a", name: "Beschleunigung", artikel: "zur", einheit: "m/s²", frage: "Die Beschleunigung wird in Metern pro Quadratsekunde gemessen." },
] as const;

/** Stufe 1: Größenangaben, aus denen Zahlenwert, Einheit und Formelzeichen getrennt werden */
const ANGABEN: { symbol: string; name: string; wert: string; einheit: string }[] = [
  { symbol: "m", name: "Masse", wert: "250", einheit: "g" }, { symbol: "m", name: "Masse", wert: "1,5", einheit: "kg" },
  { symbol: "s", name: "Weg", wert: "1,5", einheit: "km" }, { symbol: "s", name: "Weg", wert: "120", einheit: "m" },
  { symbol: "t", name: "Zeit", wert: "45", einheit: "s" }, { symbol: "t", name: "Zeit", wert: "2,5", einheit: "h" },
  { symbol: "v", name: "Geschwindigkeit", wert: "12", einheit: "m/s" }, { symbol: "v", name: "Geschwindigkeit", wert: "50", einheit: "km/h" },
  { symbol: "F", name: "Kraft", wert: "3,5", einheit: "N" }, { symbol: "F", name: "Kraft", wert: "20", einheit: "N" },
  { symbol: "a", name: "Beschleunigung", wert: "2", einheit: "m/s²" }, { symbol: "t", name: "Zeit", wert: "90", einheit: "min" },
];
const texEinheit = (e: string) => `\\mathsf{${e.replace("²", "^2")}}`;
const texZahl = (z: string) => z.replace(",", "{,}");
const EINHEIT_LANG: Record<string, string> = { m: "Meter", s: "Sekunde", "m/s": "Meter je Sekunde", kg: "Kilogramm", N: "Newton", "m/s²": "Meter je Quadratsekunde" };

/** Stufe 3: Angaben mit fehlender oder falscher Einheit; gefragt ist die passende Einheit */
const EINHEIT_GROESSE: Record<string, string> = { m: "Länge", cm: "Länge", km: "Länge", s: "Zeit", min: "Zeit", h: "Zeit", g: "Masse", kg: "Masse", N: "Kraft", kN: "Kraft", "km/h": "Geschwindigkeit", "m/s": "Geschwindigkeit", "m/s²": "Beschleunigung" };
const EINHEIT_DER: Record<string, string> = { Länge: "der Länge", Zeit: "der Zeit", Masse: "der Masse", Kraft: "der Kraft", Geschwindigkeit: "der Geschwindigkeit", Beschleunigung: "der Beschleunigung" };
const PROTOKOLL: { falsch: string; einheit: string; richtig: string }[] = [
  { falsch: "Der Bus fährt mit einer Geschwindigkeit von 80.", einheit: "km/h", richtig: "Der Bus fährt mit einer Geschwindigkeit von 80 km/h." },
  { falsch: "Die Kiste hat eine Masse von 12 N.", einheit: "kg", richtig: "Die Kiste hat eine Masse von 12 kg." },
  { falsch: "Die Läuferin braucht für die 100 m genau 15 m.", einheit: "s", richtig: "Die Läuferin braucht für die 100 m genau 15 s." },
  { falsch: "Die Zugkraft am Seil beträgt 45 kg.", einheit: "N", richtig: "Die Zugkraft am Seil beträgt 45 N." },
  { falsch: "Das Auto beschleunigt in 8 m von 0 auf 50 km/h.", einheit: "s", richtig: "Das Auto beschleunigt in 8 s von 0 auf 50 km/h." },
  { falsch: "Der Tisch hat eine Länge von 140 s.", einheit: "cm", richtig: "Der Tisch hat eine Länge von 140 cm." },
  { falsch: "Die Masse des Steins beträgt genau 450.", einheit: "g", richtig: "Die Masse des Steins beträgt genau 450 g." },
  { falsch: "Der Radfahrer fährt mit einer Geschwindigkeit von 20 m.", einheit: "km/h", richtig: "Der Radfahrer fährt mit einer Geschwindigkeit von 20 km/h." },
  { falsch: "Die Pause zwischen den Stunden dauert 15 km.", einheit: "min", richtig: "Die Pause zwischen den Stunden dauert 15 min." },
  { falsch: "Die Feder dehnt sich unter einer Kraft von 5 kg.", einheit: "N", richtig: "Die Feder dehnt sich unter einer Kraft von 5 N." },
  { falsch: "Der Weg zur Schule beträgt 1200 s.", einheit: "m", richtig: "Der Weg zur Schule beträgt 1200 m." },
  { falsch: "Die Beschleunigung des Sprinters beträgt 3 m/s.", einheit: "m/s²", richtig: "Die Beschleunigung des Sprinters beträgt 3 m/s²." },
  { falsch: "Der Kran hebt die Last mit einer Kraft von 50 m/s.", einheit: "kN", richtig: "Der Kran hebt die Last mit einer Kraft von 50 kN." },
  { falsch: "Der Skifahrer fährt den Hang hinab mit 45 s.", einheit: "km/h", richtig: "Der Skifahrer fährt den Hang hinab mit 45 km/h." },
  { falsch: "Die Stoppuhr zeigt beim Zieleinlauf 12,4 m an.", einheit: "s", richtig: "Die Stoppuhr zeigt beim Zieleinlauf 12,4 s an." },
  { falsch: "Der Kraftmesser zeigt 3,5 kg an.", einheit: "N", richtig: "Der Kraftmesser zeigt 3,5 N an." },
  { falsch: "Der Wanderweg durch den Wald ist 8 h lang.", einheit: "km", richtig: "Der Wanderweg durch den Wald ist 8 km lang." },
  { falsch: "Der Sack Kartoffeln hat eine Masse von 25 N.", einheit: "kg", richtig: "Der Sack Kartoffeln hat eine Masse von 25 kg." },
];

function groesseWertEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Katalog: Zahlenwert und Einheit trennen (aus „m = 250 g“)
    const g = pick(rng, ANGABEN);
    const gesucht = pick(rng, ["einheit", "wert"] as const);
    const tex = `$${g.symbol} = ${texZahl(g.wert)}\\,${texEinheit(g.einheit)}$`;
    const teile = [
      { text: `$${texEinheit(g.einheit)}$`, rolle: "einheit", grund: "Das ist die Einheit: Sie sagt, worin gemessen wurde." },
      { text: `$${texZahl(g.wert)}$`, rolle: "wert", grund: "Das ist der Zahlenwert: Er sagt, wie viele Einheiten es sind." },
      { text: `$${g.symbol}$`, rolle: "symbol", grund: `Das ist hier das Formelzeichen der Größe ${g.name}.` },
      { text: `$${texZahl(g.wert)}\\,${texEinheit(g.einheit)}$`, rolle: "ganz", grund: "Das ist die ganze Größe: Zahlenwert mal Einheit. Gefragt ist nur ein Teil davon." },
    ];
    const richtig = teile.find((t) => t.rolle === gesucht)!;
    return {
      intro: [{ t: "text", parts: [`Im Protokoll steht: ${tex}`] }],
      steps: [schritt(gesucht === "einheit" ? "Welcher Teil der Angabe ist die Einheit?" : "Welcher Teil der Angabe ist der Zahlenwert?",
        [wahl(rng, richtig.text, teile.filter((t) => t !== richtig).map((t) => ({ text: t.text, grund: t.grund })))],
        gesucht === "einheit" ? "Was sagt dir, worin gemessen wurde?" : "Was sagt dir, wie viel?",
        `${tex}: Formelzeichen $${g.symbol}$ (${g.name}), Zahlenwert $${texZahl(g.wert)}$, Einheit $${texEinheit(g.einheit)}$.`)],
      context: `groesse-wert-einheit 1 ${g.symbol}${g.wert}${g.einheit} ${gesucht}`,
    };
  }
  if (level === 2) {
    const paare = sample(rng, GROESSEN, 3);
    const rechts = paare.map((g) => g.einheit);
    return {
      intro: [{ t: "text", parts: ["Jede Größe hat ein Formelzeichen und eine Einheit.", "Ordne die Einheiten den Formelzeichen zu."] }],
      steps: [schritt("Verbinde jedes Formelzeichen mit seiner Einheit.", [{ t: "match", left: paare.map((g) => `$${g.symbol}$`), right: [...rechts].reverse(), answer: paare.map((g) => [...rechts].reverse().indexOf(g.einheit)), mistakes: paare.flatMap((g, left) => [...rechts].reverse().filter((e) => e !== g.einheit).map((e) => ({ left, right: [...rechts].reverse().indexOf(e), message: `${e} heißt ${EINHEIT_LANG[e]}. Misst man damit die Größe zu $${g.symbol}$?` }))) }], "Nimm eine Größe nach der anderen: Für welche Größe steht das Formelzeichen?", paare.map((g) => `$${g.symbol}$ (${g.name}) in $${texEinheit(g.einheit)}$`).join(", "))],
      context: `groesse-wert-einheit 2 ${paare.map((g) => g.symbol).join("")}`,
    };
  }
  // Stufe 3: Angabe ohne oder mit falscher Einheit verbessern
  const f = pick(rng, PROTOKOLL);
  const groesse = EINHEIT_GROESSE[f.einheit]!;
  const nachGroesse = new Map<string, string[]>();
  for (const [e, g] of Object.entries(EINHEIT_GROESSE)) if (g !== groesse) nachGroesse.set(g, [...(nachGroesse.get(g) ?? []), e]);
  const falscheEinheiten = sample(rng, [...nachGroesse.values()], 3).map((liste) => pick(rng, liste));
  // Endet der Satz auf eine Zahl, fehlt die Einheit; sonst steht dort die falsche
  const fehlt = /\d\.$/.test(f.falsch);
  return {
    intro: [
      { t: "text", parts: [fehlt ? "In diesem Satz aus einem Protokoll fehlt die Einheit:" : "Dieser Satz aus einem Protokoll ist falsch:"] },
      { t: "text", parts: [`„${f.falsch}“`] },
    ],
    steps: [schritt(fehlt ? "Welche Einheit gehört hinein?" : "Welche Einheit gehört richtig hinein?", [wahl(rng, f.einheit, falscheEinheiten.map((e) => ({ text: e, grund: `${e} ist eine Einheit ${EINHEIT_DER[EINHEIT_GROESSE[e]!]}. Um welche Größe geht es in dem Satz?` })))],
      "Um welche Größe geht es in dem Satz: Länge, Zeit, Masse, Kraft, Geschwindigkeit oder Beschleunigung?", `Richtig ist: „${f.richtig}“ Zur ${groesse} gehört eine Einheit ${EINHEIT_DER[groesse]}.`)],
    context: `groesse-wert-einheit 3 ${f.falsch.slice(0, 24)}`,
  };
}

/** Umrechnungen je Stufe (Katalog): Werte passend zum Paar, damit nie „150 h in min“ oder „30 s in h“ entsteht */
interface Umrechnung { von: string; nach: string; werte: number[]; symbol: string }
const UMRECHNEN: Record<1 | 2 | 3, Umrechnung[]> = {
  1: [
    { von: "m", nach: "cm", werte: [2, 3, 4, 7, 12], symbol: "s" }, { von: "cm", nach: "m", werte: [200, 300, 450, 800, 1200], symbol: "s" },
    { von: "km", nach: "m", werte: [2, 3, 5, 8, 12], symbol: "s" }, { von: "m", nach: "km", werte: [2000, 4000, 6000, 9000, 15000], symbol: "s" },
  ],
  2: [
    { von: "s", nach: "min", werte: [90, 150, 210, 300, 450], symbol: "t" }, { von: "min", nach: "s", werte: [1.5, 2.5, 4, 10, 0.5], symbol: "t" },
    { von: "min", nach: "h", werte: [90, 30, 45, 150, 15], symbol: "t" }, { von: "h", nach: "min", werte: [1.5, 0.5, 2.25, 0.25, 3], symbol: "t" },
    { von: "g", nach: "kg", werte: [1500, 750, 250, 2500, 50], symbol: "m" }, { von: "kg", nach: "g", werte: [1.5, 0.75, 2.5, 0.2, 0.05], symbol: "m" },
    { von: "kg", nach: "t", werte: [1500, 750, 2500, 500, 12000], symbol: "m" }, { von: "t", nach: "kg", werte: [1.5, 0.25, 3, 0.8, 12], symbol: "m" },
  ],
  3: [
    { von: "km", nach: "cm", werte: [0.35, 1.2, 0.05, 2.5], symbol: "s" }, { von: "cm", nach: "km", werte: [35000, 120000, 5000, 250000], symbol: "s" },
    { von: "h", nach: "s", werte: [0.5, 1.5, 2, 0.25], symbol: "t" }, { von: "s", nach: "h", werte: [1800, 5400, 900, 7200], symbol: "t" },
    { von: "t", nach: "g", werte: [0.25, 0.5, 1.2, 0.002], symbol: "m" }, { von: "g", nach: "t", werte: [250000, 1500000, 50000, 2000], symbol: "m" },
    { von: "mm", nach: "m", werte: [350, 1250, 25, 4800], symbol: "s" }, { von: "m", nach: "mm", werte: [0.35, 1.25, 0.08, 2.4], symbol: "s" },
  ],
};

function groesseUmrechnen(level: Level, rng: Rng): Gen {
  const u = pick(rng, UMRECHNEN[level]);
  const spec = { stufe: level, wert: pick(rng, u.werte), von: u.von, nach: u.nach, symbol: u.symbol };
  if (level === 2) {
    // zwei Umrechnungen derselben Größe in beide Richtungen; die zweite darf nicht die Umkehrung der ersten sein
    const zurueck = UMRECHNEN[2].find((x) => x.von === u.nach && x.nach === u.von)!;
    const hin = umrechnenErgebnis(spec);
    const werte = zurueck.werte.filter((w) => w !== hin && umrechnenErgebnis({ wert: w, von: zurueck.von, nach: zurueck.nach }) !== spec.wert);
    const b = { stufe: level, wert: pick(rng, werte), von: zurueck.von, nach: zurueck.nach, symbol: zurueck.symbol };
    const A = umrechnen(spec, rng), B = umrechnen(b, rng);
    return { intro: A.intro, steps: [...A.steps, ...B.steps], context: `umrechnen 2 ${u.von}${u.nach}${spec.wert} ${b.von}${b.nach}${b.wert}` };
  }
  const A = umrechnen(spec, rng);
  return { intro: A.intro, steps: A.steps, context: `umrechnen ${level} ${u.von}${u.nach}${spec.wert}` };
}

/** Schätzen: antwort ist der Satz mit dem Richtwert (Lösungsweg), bezug ein Vergleichswert, den man kennt */
const SCHAETZEN = [
  { frage: "Wie lang ist ein Klassenraum ungefähr?", wert: 8, einheit: "m", antwort: "Ein Klassenraum ist etwa 8 m lang.", bezug: [{ name: "Schreibtisch", wert: 1.5, einheit: "m" }] },
  { frage: "Welche Masse hat ein gepackter Schulrucksack ungefähr?", wert: 5, einheit: "kg", antwort: "Ein gepackter Schulrucksack hat etwa 5 kg.", bezug: [{ name: "Buch", wert: 1, einheit: "kg" }] },
  { frage: "Wie hoch ist eine Zimmertür ungefähr?", wert: 2, einheit: "m", antwort: "Eine Zimmertür ist etwa 2 m hoch.", bezug: [{ name: "Breite eines Schulhefts", wert: 21, einheit: "cm" }] },
  { frage: "Wie breit ist ein Schulheft ungefähr?", wert: 21, einheit: "cm", antwort: "Ein Heft im DIN-A4-Format ist 21 cm breit.", bezug: [{ name: "Breite eines Daumennagels", wert: 1, einheit: "cm" }] },
  { frage: "Wie lang ist ein Fußballfeld ungefähr?", wert: 100, einheit: "m", antwort: "Ein Fußballfeld ist etwa 100 m lang.", bezug: [{ name: "Klassenraum", wert: 8, einheit: "m" }] },
  { frage: "Wie breit ist ein Daumennagel ungefähr?", wert: 1, einheit: "cm", antwort: "Ein Daumennagel ist etwa 1 cm breit.", bezug: [{ name: "Breite eines Schulhefts", wert: 21, einheit: "cm" }] },
  { frage: "Welche Masse hat eine Tafel Schokolade?", wert: 100, einheit: "g", antwort: "Eine Tafel Schokolade hat meist 100 g.", bezug: [{ name: "Packung Mehl", wert: 1000, einheit: "g" }] },
  { frage: "Welche Masse hat ein Apfel ungefähr?", wert: 150, einheit: "g", antwort: "Ein Apfel hat etwa 150 g.", bezug: [{ name: "Packung Mehl", wert: 1000, einheit: "g" }] },
  { frage: "Welche Masse hat ein Auto ungefähr?", wert: 1500, einheit: "kg", antwort: "Ein Auto hat etwa 1500 kg, also 1,5 t.", bezug: [{ name: "Fahrrad", wert: 15, einheit: "kg" }] },
  { frage: "Welche Masse hat eine Hauskatze ungefähr?", wert: 4, einheit: "kg", antwort: "Eine Hauskatze hat etwa 4 kg.", bezug: [{ name: "Milchtüte (1 Liter)", wert: 1, einheit: "kg" }] },
  { frage: "Wie lange dauert gründliches Zähneputzen?", wert: 3, einheit: "min", antwort: "Gründliches Zähneputzen dauert etwa 3 min.", bezug: [{ name: "Unterrichtsstunde", wert: 45, einheit: "min" }] },
  { frage: "Wie lange dauert ein Wimpernschlag ungefähr?", wert: 0.1, einheit: "s", antwort: "Ein Wimpernschlag dauert etwa 0,1 s.", bezug: [{ name: "Sekundentakt der Uhr", wert: 1, einheit: "s" }] },
  { frage: "Wie schnell fährt ein Fahrrad in der Stadt ungefähr?", wert: 18, einheit: "km/h", antwort: "Mit dem Fahrrad fährt man in der Stadt etwa 18 km/h.", bezug: [{ name: "Fußgänger", wert: 5, einheit: "km/h" }] },
  { frage: "Wie schnell geht ein Mensch beim normalen Gehen?", wert: 5, einheit: "km/h", antwort: "Beim Gehen schafft man etwa 5 km in einer Stunde, also 5 km/h.", bezug: [{ name: "Auto in der Stadt", wert: 50, einheit: "km/h" }] },
  { frage: "Wie lange dauert eine Unterrichtsstunde?", wert: 45, einheit: "min", antwort: "Eine Unterrichtsstunde dauert 45 min.", bezug: [{ name: "Lied im Radio", wert: 3.5, einheit: "min" }] },
  { frage: "Wie hoch ist ein Haus mit drei Stockwerken ungefähr?", wert: 10, einheit: "m", antwort: "Ein Stockwerk ist etwa 3 m hoch, drei Stockwerke etwa 10 m.", bezug: [{ name: "Zimmertür", wert: 2, einheit: "m" }] },
  { frage: "Wie lang ist ein Bleistift ungefähr?", wert: 17, einheit: "cm", antwort: "Ein neuer Bleistift ist etwa 17 cm lang.", bezug: [{ name: "Breite eines Daumennagels", wert: 1, einheit: "cm" }] },
  { frage: "Welche Masse hat ein Handy ungefähr?", wert: 200, einheit: "g", antwort: "Ein Handy hat etwa 200 g.", bezug: [{ name: "Büroklammer", wert: 1, einheit: "g" }] },
  { frage: "Wie hoch ist ein Tisch im Klassenraum ungefähr?", wert: 75, einheit: "cm", antwort: "Ein Tisch ist etwa 75 cm hoch.", bezug: [{ name: "Breite eines Schulhefts", wert: 21, einheit: "cm" }] },
  { frage: "Wie lange braucht man zu Fuß für 1 km ungefähr?", wert: 12, einheit: "min", antwort: "Für 1 km braucht man zu Fuß etwa 12 min.", bezug: [{ name: "Unterrichtsstunde", wert: 45, einheit: "min" }] },
  { frage: "Wie schnell fährt ein Auto in der Stadt ungefähr?", wert: 50, einheit: "km/h", antwort: "In der Stadt fährt ein Auto meist bis 50 km/h.", bezug: [{ name: "Fußgänger", wert: 5, einheit: "km/h" }] },
  { frage: "Welche Masse hat ein Fahrrad ungefähr?", wert: 15, einheit: "kg", antwort: "Ein Fahrrad hat etwa 15 kg.", bezug: [{ name: "Packung Mehl", wert: 1, einheit: "kg" }] },
  { frage: "Wie lang ist ein Bus ungefähr?", wert: 12, einheit: "m", antwort: "Ein Linienbus ist etwa 12 m lang.", bezug: [{ name: "Zimmertür", wert: 2, einheit: "m" }] },
  // eindeutige Größenordnungen (nahe an einer Zehnerpotenz), damit Stufe 1 genug Aufgaben hat
  { frage: "Welche Masse hat eine Büroklammer ungefähr?", wert: 1, einheit: "g", antwort: "Eine Büroklammer hat etwa 1 g.", bezug: [{ name: "Tafel Schokolade", wert: 100, einheit: "g" }] },
  { frage: "Welche Masse hat ein Liter Wasser?", wert: 1, einheit: "kg", antwort: "Ein Liter Wasser hat eine Masse von 1 kg.", bezug: [{ name: "Tafel Schokolade", wert: 100, einheit: "g" }] },
  { frage: "Wie hoch ist ein Hochhaus mit 30 Stockwerken ungefähr?", wert: 100, einheit: "m", antwort: "30 Stockwerke mit je etwa 3 m sind rund 100 m.", bezug: [{ name: "Haus mit drei Stockwerken", wert: 10, einheit: "m" }] },
  { frage: "Wie lange dauert ein Fußballspiel ohne Pause?", wert: 90, einheit: "min", antwort: "Ein Fußballspiel dauert 2 mal 45 min, also 90 min.", bezug: [{ name: "Große Pause", wert: 15, einheit: "min" }] },
  { frage: "Wie lange dauert ein Herzschlag in Ruhe ungefähr?", wert: 1, einheit: "s", antwort: "In Ruhe schlägt das Herz etwa einmal pro Sekunde.", bezug: [{ name: "Wimpernschlag", wert: 0.1, einheit: "s" }] },
  { frage: "Wie schnell fliegt ein Passagierflugzeug ungefähr?", wert: 900, einheit: "km/h", antwort: "Ein Passagierflugzeug fliegt etwa 900 km/h.", bezug: [{ name: "Auto auf der Autobahn", wert: 120, einheit: "km/h" }] },
  { frage: "Wie lang ist ein Schritt eines Erwachsenen ungefähr?", wert: 0.8, einheit: "m", antwort: "Ein Schritt ist etwa 0,8 m lang.", bezug: [{ name: "Klassenraum", wert: 8, einheit: "m" }] },
  { frage: "Welche Masse hat ein Erwachsener ungefähr?", wert: 70, einheit: "kg", antwort: "Ein Erwachsener hat etwa 70 kg.", bezug: [{ name: "Fahrrad", wert: 15, einheit: "kg" }] },
];

/** Stufe 3: Ist die Angabe realistisch? (Einheitenfehler erkennen) */
const ANGABE_PRUEFEN: { satz: string; urteil: "klein" | "gross" | "passt"; weg: string }[] = [
  { satz: "Ein Auto fährt auf der Autobahn mit 5 m/s.", urteil: "klein", weg: "5 m/s sind 18 km/h. Auf der Autobahn fährt man etwa 120 km/h." },
  { satz: "Ein gepackter Schulrucksack hat eine Masse von 5 g.", urteil: "klein", weg: "5 g sind so viel wie ein Blatt Papier. Ein Rucksack hat etwa 5 kg." },
  { satz: "Eine Unterrichtsstunde dauert 45 s.", urteil: "klein", weg: "45 s ist nicht einmal eine Minute. Eine Stunde im Stundenplan dauert 45 min." },
  { satz: "Ein Klassenraum ist 8 km lang.", urteil: "gross", weg: "8 km wären fast zwei Stunden zu Fuß. Ein Klassenraum ist etwa 8 m lang." },
  { satz: "Eine Tafel Schokolade hat eine Masse von 100 kg.", urteil: "gross", weg: "100 kg sind mehr als ein Erwachsener. Eine Tafel hat 100 g." },
  { satz: "Ein Mensch geht beim Spazieren mit 5 m/s.", urteil: "gross", weg: "5 m/s sind 18 km/h, so schnell fährt man Fahrrad. Beim Gehen sind es etwa 1,4 m/s." },
  { satz: "Ein Lineal ist 30 m lang.", urteil: "gross", weg: "30 m sind so lang wie ein Schwimmbecken. Ein Lineal ist 30 cm lang." },
  { satz: "Eine Hauskatze hat eine Masse von 4 t.", urteil: "gross", weg: "4 t sind so viel wie ein großes Auto. Eine Katze hat etwa 4 kg." },
  { satz: "Ein Fußballfeld ist 100 cm lang.", urteil: "klein", weg: "100 cm sind nur 1 m. Ein Fußballfeld ist etwa 100 m lang." },
  { satz: "Ein Wimpernschlag dauert 0,1 h.", urteil: "gross", weg: "0,1 h sind 6 min. Ein Wimpernschlag dauert etwa 0,1 s." },
  { satz: "Ein Radfahrer fährt in der Stadt mit 18 km/h.", urteil: "passt", weg: "18 km/h ist ein übliches Tempo mit dem Fahrrad." },
  { satz: "Eine Zimmertür ist 2 m hoch.", urteil: "passt", weg: "Eine Tür ist etwas höher als ein Erwachsener, also etwa 2 m." },
  { satz: "Ein Apfel hat eine Masse von 150 g.", urteil: "passt", weg: "Ein Apfel hat etwa 150 g, so viel wie zwei bis drei Eier." },
  { satz: "Ein Auto hat eine Masse von 1,5 t.", urteil: "passt", weg: "1,5 t sind 1500 kg, das passt zu einem Auto." },
  { satz: "Ein Sprinter läuft die 100 m in 12 s.", urteil: "passt", weg: "Gute Läuferinnen und Läufer brauchen für 100 m etwa 11 bis 14 s." },
  { satz: "Ein Zug fährt mit 30 km/s.", urteil: "gross", weg: "30 km/s wären 108 000 km/h. Ein schneller Zug fährt etwa 300 km/h." },
  { satz: "Ein Bleistift ist 17 m lang.", urteil: "gross", weg: "17 m sind höher als ein Haus mit fünf Stockwerken. Ein Bleistift ist etwa 17 cm lang." },
  { satz: "Ein Handy hat eine Masse von 200 kg.", urteil: "gross", weg: "200 kg sind mehr als zwei Erwachsene. Ein Handy hat etwa 200 g." },
  { satz: "Ein Bus ist 12 cm lang.", urteil: "klein", weg: "12 cm sind kürzer als ein Bleistift. Ein Bus ist etwa 12 m lang." },
  { satz: "Ein Auto fährt in der Stadt mit 50 km/h.", urteil: "passt", weg: "50 km/h ist in der Stadt die übliche Höchstgeschwindigkeit." },
  { satz: "Ein Fahrrad hat eine Masse von 15 g.", urteil: "klein", weg: "15 g sind so viel wie drei Blatt Papier. Ein Fahrrad hat etwa 15 kg." },
  { satz: "Für 1 km braucht man zu Fuß 12 min.", urteil: "passt", weg: "Beim Gehen schafft man etwa 5 km in einer Stunde, also 1 km in etwa 12 min." },
  { satz: "Ein Tisch ist 75 m hoch.", urteil: "gross", weg: "75 m sind höher als ein Kirchturm. Ein Tisch ist etwa 75 cm hoch." },
];
const URTEIL_TEXT = { klein: "Nein, der Wert ist viel zu klein.", gross: "Nein, der Wert ist viel zu groß.", passt: "Ja, der Wert ist realistisch." } as const;

function groesseSchaetzen(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const a = pick(rng, ANGABE_PRUEFEN);
    const grund = (u: keyof typeof URTEIL_TEXT) => u === "passt"
      ? "Rechne die Angabe in eine Einheit um, die du gut kennst, oder vergleiche mit einem bekannten Wert: Passt das wirklich?"
      : a.urteil === "passt" ? "Vergleiche mit etwas, das du gut kennst: Ist das wirklich so ungewöhnlich?" : `Ist der Wert ${u === "klein" ? "zu klein" : "zu groß"}? Rechne in eine vertraute Einheit um und vergleiche.`;
    return {
      intro: [{ t: "text", parts: [`In einem Aufsatz steht: „${a.satz}“`] }],
      steps: [schritt("Ist die Angabe realistisch?", [wahl(rng, URTEIL_TEXT[a.urteil], (Object.keys(URTEIL_TEXT) as (keyof typeof URTEIL_TEXT)[]).filter((u) => u !== a.urteil).map((u) => ({ text: URTEIL_TEXT[u], grund: grund(u) })))],
        "Achte auf die Einheit: Rechne in eine Einheit um, die du gut kennst, und vergleiche mit einem bekannten Wert.", a.weg)],
      context: `schaetzen 3 ${a.satz}`,
    };
  }
  // Stufe 1 (Größenordnung wählen): nur Werte, die eindeutig bei einer Zehnerpotenz liegen (weniger als Faktor 2 daneben).
  // 50 km/h liegt fast in der Mitte zwischen 10 und 100: „10² km/h“ für ein Auto in der Stadt leuchtet nicht ein (Lehrkraft 18.11.2026)
  const kandidaten = level === 1 ? SCHAETZEN.filter((f) => Math.abs(Math.log10(f.wert) - Math.round(Math.log10(f.wert))) < 0.29) : SCHAETZEN;
  const fall = pick(rng, kandidaten);
  const a = schaetzen({ stufe: level, frage: fall.frage, wert: fall.wert, einheit: fall.einheit, bezug: fall.bezug, vergleich: fall.antwort }, rng);
  for (const st of a.steps) for (const c of teile(st.content)) {
    if (level === 1 && c.t === "choice" && c.options) {
      // vier Zehnerpotenzen aufsteigend; die Lage des Fensters ist gewürfelt, damit die richtige nicht immer an derselben Stelle steht
      const hoch = (o: string) => Number(/10\^\{(-?\d+)\}/.exec(o)![1]);
      const richtig = c.options[c.answer![0]!]!;
      const k = hoch(richtig), stelle = Math.floor(rng() * 4);
      const grund = (groesser: boolean) => c.mistakes!.find((m) => (hoch(c.options![m.option]!) > k) === groesser)!.message;
      const zuKlein = grund(false), zuGross = grund(true);
      const hochzahlen = [0, 1, 2, 3].map((i) => k - stelle + i);
      c.options = hochzahlen.map((e) => richtig.replace(`10^{${k}}`, `10^{${e}}`));
      c.answer = [stelle];
      c.mistakes = hochzahlen.flatMap((e, option) => (e === k ? [] : [{ option, message: e > k ? zuGross : zuKlein }]));
    }
    if (level === 2 && c.t === "text") {
      // angezeigte und geprüfte Grenzen aus denselben gerundeten Werten
      const lo = Number((fall.wert / 3).toPrecision(2)), hi = Number((fall.wert * 3).toPrecision(2));
      const g = (c.parts ?? []).find((x) => (x as { gap?: string })?.gap === "number") as { accept?: string } | undefined;
      if (g) {
        g.accept = `${punktZahl(lo)} <= x <= ${punktZahl(hi)}`;
        // zu klein / zu groß: Fehlerwerte mit Fangbereich knapp außerhalb der Grenzen
        const b = fall.bezug[0]!;
        const zum = `Zum Vergleich: ${b.name} etwa ${zg(b.wert, b.einheit)}.`;
        const bereich = (von: number, bis: number, message: string, tag: string) => ({ value: (von + bis) / 2, near: (bis - von) / 2, message, tag });
        (g as { mistakes?: unknown[] }).mistakes = [
          bereich(lo * 1e-4, lo * 0.9999, `Das ist zu klein. ${zum}`, "zu klein geschätzt"),
          bereich(hi * 1.0001, hi * 1e5, `Das ist zu groß. ${zum}`, "zu groß geschätzt"),
        ];
        st.explanation = `${fall.antwort} Alles von ${zg(lo, fall.einheit, undefined, 2)} bis ${zg(hi, fall.einheit, undefined, 2)} gilt als gute Schätzung.`;
      }
    }
  }
  return { intro: a.intro, steps: a.steps, context: `schaetzen ${level} ${fall.frage}` };
}

/** Gleichungen umstellen: Produkt (Stufe 1), Quotient mit Zahlen (Stufe 2), drei Größen mit Einheitenprobe (Stufe 3).
 *  Nur Gleichungen aus diesem Kapitel und aus der Geometrie, jede mit Namen */
interface Umstellung {
  /** Wofür die Gleichung steht */ was: string;
  /** Gleichung als TeX */ gleichung: string;
  /** gesuchte Größe als TeX */ nach: string;
  /** richtige Umstellung als TeX (ohne „nach =“) */ richtig: string;
  /** typische Fehler als TeX */ falsch: { tex: string; grund: string }[];
}
const KEHR = "Setze zur Probe einfache Zahlen ein: Stimmt die Gleichung dann noch?";
/** g = ergebnis (links), a = gesuchter Faktor, b = anderer Faktor */
const produkt = (was: string, g: string, gleichung: string, nach: string, b: string): Umstellung => ({
  was, gleichung, nach, richtig: `\\frac{${g}}{${b}}`,
  falsch: [
    { tex: `${g} \\cdot ${b}`, grund: `Mit $${b}$ malnehmen macht $${b}$ nicht weg. Was hebt das Malnehmen auf?` },
    { tex: `\\frac{${b}}{${g}}`, grund: KEHR },
    { tex: `${g} - ${b}`, grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" },
  ],
});
const PRODUKT: Umstellung[] = [
  produkt("Weg bei gleichförmiger Bewegung", "s", "s = v \\cdot t", "t", "v"),
  produkt("Weg bei gleichförmiger Bewegung", "s", "s = v \\cdot t", "v", "t"),
  produkt("Fläche eines Rechtecks", "A", "A = a \\cdot b", "a", "b"),
  produkt("Fläche eines Rechtecks", "A", "A = a \\cdot b", "b", "a"),
  produkt("Volumen eines Quaders mit Grundfläche $A$", "V", "V = A \\cdot h", "h", "A"),
  produkt("Volumen eines Quaders mit Grundfläche $A$", "V", "V = A \\cdot h", "A", "h"),
];
/** g = a / b: nach a („mal“) oder nach b („geteilt“) */
const zaehler = (was: string, g: string, gleichung: string, a: string, b: string): Umstellung => ({
  was, gleichung, nach: a, richtig: `${g} \\cdot ${b}`,
  falsch: [
    { tex: `\\frac{${g}}{${b}}`, grund: `Durch $${b}$ teilen macht $${b}$ nicht weg. Was hebt das Teilen auf?` },
    { tex: `\\frac{${b}}{${g}}`, grund: KEHR },
    { tex: `${g} + ${b}`, grund: "Einen Bruch löst man nicht durch Addieren auf. Was hebt das Teilen auf?" },
  ],
});
const nenner = (was: string, g: string, gleichung: string, a: string, b: string): Umstellung => ({
  was, gleichung, nach: b, richtig: `\\frac{${a}}{${g}}`,
  falsch: [
    { tex: `${a} \\cdot ${g}`, grund: KEHR },
    { tex: `\\frac{${g}}{${a}}`, grund: KEHR },
    { tex: `${a} - ${g}`, grund: `Einen Bruch löst man nicht durch Abziehen auf. Bringe zuerst $${b}$ aus dem Nenner.` },
  ],
});
type Rechenfall = { text: string; symbol: string; wert: number; einheit: string; weg: string };
const tz = (n: number) => deutsch(n).replace(",", "{,}");
const QUOTIENT: (Umstellung & { rechnen: (rng: Rng) => Rechenfall })[] = [
  { ...zaehler("Geschwindigkeit", "v", "v = \\frac{s}{t}", "s", "t"), rechnen: (rng) => {
    const v = pick(rng, [2, 4, 5, 8]), t = pick(rng, [30, 60, 90, 120]);
    return { text: `Ein Radfahrer fährt ${t} s lang mit $v = ${v}\\,\\mathsf{m/s}$. Welchen Weg legt er zurück?`, symbol: "s", wert: v * t, einheit: "m", weg: `$s = v \\cdot t = ${v}\\,\\mathsf{\\tfrac{m}{s}} \\cdot ${t}\\,\\mathsf{s} = ${v * t}\\,\\mathsf{m}$` };
  } },
  { ...nenner("Geschwindigkeit", "v", "v = \\frac{s}{t}", "s", "t"), rechnen: (rng) => {
    const v = pick(rng, [5, 10, 20, 25]), sw = pick(rng, [100, 200, 500, 1000]);
    return { text: `Ein Zug fährt mit $v = ${v}\\,\\mathsf{m/s}$ eine Strecke von $s = ${sw}\\,\\mathsf{m}$. Wie lange braucht er?`, symbol: "t", wert: sw / v, einheit: "s", weg: `$t = \\frac{s}{v} = \\frac{${sw}\\,\\mathsf{m}}{${v}\\,\\mathsf{m/s}} = ${tz(sw / v)}\\,\\mathsf{s}$` };
  } },
  { ...zaehler("Seite eines Rechtecks", "a", "a = \\frac{A}{b}", "A", "b"), rechnen: (rng) => {
    const a = pick(rng, [3, 4, 6, 8]), b = pick(rng, [2, 5, 7, 9]);
    return { text: `Ein Rechteck hat die Seiten $a = ${a}\\,\\mathsf{m}$ und $b = ${b}\\,\\mathsf{m}$. Wie groß ist seine Fläche?`, symbol: "A", wert: a * b, einheit: "m²", weg: `$A = a \\cdot b = ${a}\\,\\mathsf{m} \\cdot ${b}\\,\\mathsf{m} = ${a * b}\\,\\mathsf{m^2}$` };
  } },
  { ...nenner("Seite eines Rechtecks", "a", "a = \\frac{A}{b}", "A", "b"), rechnen: (rng) => {
    const a = pick(rng, [4, 5, 8]), b = pick(rng, [3, 6, 7, 9]);
    return { text: `Ein Beet hat die Fläche $A = ${a * b}\\,\\mathsf{m^2}$ und eine Seite $a = ${a}\\,\\mathsf{m}$. Wie lang ist die andere Seite?`, symbol: "b", wert: b, einheit: "m", weg: `$b = \\frac{A}{a} = \\frac{${a * b}\\,\\mathsf{m^2}}{${a}\\,\\mathsf{m}} = ${b}\\,\\mathsf{m}$` };
  } },
  { ...zaehler("Masse eines von $n$ gleichen Teilen", "m_1", "m_1 = \\frac{m}{n}", "m", "n"), rechnen: (rng) => {
    const m1 = pick(rng, [5, 8, 12, 25]), n = pick(rng, [20, 30, 50, 100]);
    return { text: `${n} gleiche Schrauben wiegen einzeln je $m_1 = ${m1}\\,\\mathsf{g}$. Welche Masse haben sie zusammen?`, symbol: "m", wert: m1 * n, einheit: "g", weg: `$m = m_1 \\cdot n = ${m1}\\,\\mathsf{g} \\cdot ${n} = ${m1 * n}\\,\\mathsf{g}$` };
  } },
  { ...nenner("Masse eines von $n$ gleichen Teilen", "m_1", "m_1 = \\frac{m}{n}", "m", "n"), rechnen: (rng) => {
    const m1 = pick(rng, [5, 8, 12, 25]), n = pick(rng, [20, 30, 40, 60]);
    return { text: `Ein Päckchen Schrauben wiegt $m = ${m1 * n}\\,\\mathsf{g}$, jede Schraube $m_1 = ${m1}\\,\\mathsf{g}$. Wie viele Schrauben sind es?`, symbol: "n", wert: n, einheit: "", weg: `$n = \\frac{m}{m_1} = \\frac{${m1 * n}\\,\\mathsf{g}}{${m1}\\,\\mathsf{g}} = ${n}$` };
  } },
];

/** Einheitenprobe an einer fremden Umstellung: richtig ist die umgestellte Gleichung in `umstellung`, `fehler` sind falsche mit der Einheit, die sie ergeben */
const PROBE: { umstellung: Umstellung; einsetzen: string; richtig: string; fehler: { tex: string; einheit: string }[] }[] = [
  { umstellung: PRODUKT[0]!, einsetzen: "$s$ in $\\mathsf{m}$ und $v$ in $\\mathsf{m/s}$", richtig: "$\\mathsf{s}$", fehler: [{ tex: "s \\cdot v", einheit: "$\\mathsf{m^2/s}$" }, { tex: "\\frac{v}{s}", einheit: "$\\mathsf{1/s}$" }] },
  { umstellung: PRODUKT[1]!, einsetzen: "$s$ in $\\mathsf{m}$ und $t$ in $\\mathsf{s}$", richtig: "$\\mathsf{m/s}$", fehler: [{ tex: "s \\cdot t", einheit: "$\\mathsf{m \\cdot s}$" }, { tex: "\\frac{t}{s}", einheit: "$\\mathsf{s/m}$" }] },
  { umstellung: PRODUKT[2]!, einsetzen: "$A$ in $\\mathsf{m^2}$ und $b$ in $\\mathsf{m}$", richtig: "$\\mathsf{m}$", fehler: [{ tex: "A \\cdot b", einheit: "$\\mathsf{m^3}$" }, { tex: "\\frac{b}{A}", einheit: "$\\mathsf{1/m}$" }] },
  { umstellung: PRODUKT[3]!, einsetzen: "$A$ in $\\mathsf{cm^2}$ und $a$ in $\\mathsf{cm}$", richtig: "$\\mathsf{cm}$", fehler: [{ tex: "A \\cdot a", einheit: "$\\mathsf{cm^3}$" }, { tex: "\\frac{a}{A}", einheit: "$\\mathsf{1/cm}$" }] },
  { umstellung: PRODUKT[4]!, einsetzen: "$V$ in $\\mathsf{m^3}$ und $A$ in $\\mathsf{m^2}$", richtig: "$\\mathsf{m}$", fehler: [{ tex: "V \\cdot A", einheit: "$\\mathsf{m^5}$" }, { tex: "\\frac{A}{V}", einheit: "$\\mathsf{1/m}$" }] },
  { umstellung: PRODUKT[5]!, einsetzen: "$V$ in $\\mathsf{cm^3}$ und $h$ in $\\mathsf{cm}$", richtig: "$\\mathsf{cm^2}$", fehler: [{ tex: "V \\cdot h", einheit: "$\\mathsf{cm^4}$" }, { tex: "\\frac{h}{V}", einheit: "$\\mathsf{1/cm^2}$" }] },
];

const umstellWahl = (rng: Rng, u: Umstellung) => wahl(rng, `$${u.nach} = ${u.richtig}$`, u.falsch.map((f) => ({ text: `$${u.nach} = ${f.tex}$`, grund: f.grund })));

function groesseGleichungUmstellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const zwei = sample(rng, PRODUKT, 2);
    return {
      intro: [{ t: "text", parts: ["Stelle die Gleichungen nach der gesuchten Größe um."] }],
      steps: zwei.map((u) => schritt(`${u.was}: Stelle $${u.gleichung}$ nach $${u.nach}$ um.`, [umstellWahl(rng, u)],
        `Auf der rechten Seite wird $${u.nach}$ mit einer anderen Größe malgenommen. Was musst du auf beiden Seiten tun, damit $${u.nach}$ allein steht?`,
        `Beide Seiten durch den anderen Faktor teilen:\n$${u.nach} = ${u.richtig}$`)),
      context: `umstellen 1 ${zwei.map((u) => `${u.gleichung} ${u.nach}`).join("|")}`,
    };
  }
  if (level === 2) {
    const u = pick(rng, QUOTIENT);
    const r = u.rechnen(rng);
    return {
      intro: [{ t: "text", parts: [`${u.was}: Die Gleichung $${u.gleichung}$ soll nach $${u.nach}$ umgestellt werden.`] }],
      steps: [
        schritt("Wähle die richtig umgestellte Gleichung.", [umstellWahl(rng, u)],
          "Steht die gesuchte Größe im Zähler oder im Nenner? Was hebt das Teilen auf?", `$${u.nach} = ${u.richtig}$`),
        schritt(`${r.text} Rechne mit Einheiten.`, r.einheit ? [groesseFeld(r.wert, r.einheit, `$${r.symbol} =$`)] : [{ t: "text", parts: [`$${r.symbol} =$ `, zahlGap(r.wert)] }],
          "Stelle zuerst die Gleichung nach der gesuchten Größe um und setze dann die Werte mit ihren Einheiten ein.", r.weg),
      ],
      context: `umstellen 2 ${u.gleichung} ${u.nach} ${r.wert}`,
    };
  }
  // Stufe 3: erst selbst umstellen, dann an einer anderen Gleichung eine fremde Umstellung mit den Einheiten prüfen.
  // Die Hälfte dieser Umstellungen ist falsch, die Einheit folgt also nicht aus dem Namen der gesuchten Größe.
  const u = pick(rng, PRODUKT);
  const p = pick(rng, PROBE.filter((x) => x.umstellung.gleichung !== u.gleichung));
  const nach = p.umstellung.nach;
  const fehler = rng() < 0.5 ? pick(rng, p.fehler) : null;
  const mia = fehler ? fehler.tex : p.umstellung.richtig;
  const einheit = fehler ? fehler.einheit : p.richtig;
  const andere = [...new Set(p.fehler.map((f) => f.einheit))].filter((e) => e !== einheit);
  const weitere = ["$\\mathsf{m}$", "$\\mathsf{s}$", "$\\mathsf{m/s}$", "$\\mathsf{m^2}$"].filter((e) => e !== einheit && e !== p.richtig && !andere.includes(e));
  const auswahl = [...new Set([...(fehler ? [p.richtig] : []), ...andere, ...sample(rng, weitere, 2)])].slice(0, 3);
  const passt = `Ja: Es kommt die Einheit heraus, die zu $${nach}$ gehört.`;
  const passtNicht = `Nein: Es kommt nicht die Einheit heraus, die zu $${nach}$ gehört.`;
  return {
    intro: [{ t: "text", parts: [`${u.was}: Die Gleichung $${u.gleichung}$ soll nach $${u.nach}$ umgestellt werden.`] }],
    steps: [
      schritt("Wähle die richtig umgestellte Gleichung.", [umstellWahl(rng, u)],
        `Was musst du auf beiden Seiten tun, damit $${u.nach}$ allein steht?`, `$${u.nach} = ${u.richtig}$`),
      schritt(`Mia hat $${p.umstellung.gleichung}$ umgestellt zu $${nach} = ${mia}$. Sie setzt ${p.einsetzen} ein. Welche Einheit liefert ihre rechte Seite?`,
        [wahl(rng, einheit, auswahl.map((f) => ({ text: f, grund: "Setze nur die Einheiten in Mias rechte Seite ein und kürze: Was bleibt übrig?" })))],
        "Rechne nur mit den Einheiten: Gleiche Einheiten in Zähler und Nenner kürzen sich.", `Die rechte Seite $${mia}$ ergibt die Einheit ${einheit}.`),
      schritt(`Kann Mias Gleichung $${nach} = ${mia}$ stimmen?`,
        [wahl(rng, fehler ? passtNicht : passt, [{ text: fehler ? passt : passtNicht, grund: `Welche Einheit gehört zu $${nach}$? Vergleiche sie mit deinem Ergebnis der Einheitenprobe.` }])],
        `Welche Einheit muss $${nach}$ haben? Vergleiche mit deinem Ergebnis.`,
        fehler
          ? `Zu $${nach}$ gehört ${p.richtig}, Mias rechte Seite liefert aber ${einheit}. Richtig ist $${nach} = ${p.umstellung.richtig}$.`
          : `Zu $${nach}$ gehört ${p.richtig}, und genau das liefert die rechte Seite. Die Einheiten passen.`),
    ],
    context: `umstellen 3 ${u.gleichung} ${u.nach} | ${p.umstellung.gleichung} ${nach} ${mia}`,
  };
}

// ---------------------------------------------------------------------------
// 2.2 Gleichförmige Bewegung


function gleichfoermigErkennen(level: Level, rng: Rng): Gen {
  const zeit = pick(rng, [2, 4, 5, 10]);
  /** Positionen aus Startwert und Zuwächsen */
  const positionen = (start: number, zuwachs: number[]) => zuwachs.reduce((p, z) => [...p, p[p.length - 1]! + z], [start]);
  if (level === 1) {
    const d = between(rng, 8, 30), k = between(rng, 2, 4);
    const start = () => pick(rng, [0, 5, 10, 20, 30]);
    const reihe = (zuwachs: number[]) => `${positionen(start(), zuwachs).map((x) => `${x} m`).join(", ")}`;
    const grund = "Rechne den Zuwachs von Messung zu Messung aus: Ist er jedes Mal gleich?";
    const falsch = sample(rng, [[d, d + k, d + 2 * k], [d + 2 * k, d + k, d], [d, d + 2 * k, d], [d + k, d, d + k]], 2);
    return {
      intro: [{ t: "text", parts: [`Drei Fahrzeuge fahren geradeaus. Alle ${zeit} s wird gemessen, wie weit jedes von der Startmarke entfernt ist.`] }],
      steps: [schritt("Welches Fahrzeug bewegt sich gleichförmig?", [wahl(rng, reihe([d, d, d]), falsch.map((z) => ({ text: reihe(z), grund })))],
        "Bei gleichförmiger Bewegung wächst der Weg in gleichen Zeiten um gleich viel.", `Gleichförmig bedeutet: gleiche Wege in gleichen Zeiten. Hier kommen alle ${zeit} s genau ${d} m dazu.`)],
      context: `gleichfoermig 1 ${zeit} ${d} ${k}`,
    };
  }
  if (level === 2) {
    const art = pick(rng, ["gleich", "schneller", "langsamer"] as const);
    const d = between(rng, 4, 12), k = between(rng, 2, 3), start = pick(rng, [0, 5, 10, 20]);
    const zuwachs = [0, 1, 2, 3].map((i) => (art === "gleich" ? d : art === "schneller" ? d + i * k : d + (3 - i) * k));
    const pos = positionen(start, zuwachs);
    const texte = {
      gleich: "Ja: In gleichen Zeiten kommen gleiche Wege dazu.",
      position: "Ja: Die Position wird von Zeile zu Zeile größer.",
      schneller: "Nein: Die Wege je Abschnitt werden immer größer.",
      langsamer: "Nein: Die Wege je Abschnitt werden immer kleiner.",
    };
    const gruende = {
      gleich: "Vergleiche die letzte Spalte: Sind alle Zuwächse gleich?",
      position: "Die Position wird bei jeder Fahrt nach vorn größer. Vergleiche die letzte Spalte.",
      schneller: "Lies die letzte Spalte von oben nach unten: Werden die Werte größer?",
      langsamer: "Lies die letzte Spalte von oben nach unten: Werden die Werte kleiner?",
    };
    return {
      intro: [{ t: "text", parts: [`Ein Wagen fährt an einer Messlatte entlang. Alle ${zeit} s wird seine Position $s$ abgelesen.`] }],
      steps: [
        schritt("Wie viele Meter kommen in jedem Zeitabschnitt dazu? Ergänze die letzte Spalte.", [{ t: "table", head: [["$t$ in $\\mathsf{s}$"], ["$s$ in $\\mathsf{m}$"], ["dazu in $\\mathsf{m}$"]], rows: pos.map((p, i) => [[String(i * zeit)], [String(p)], i === 0 ? [""] : [zahlGap(zuwachs[i - 1]!)]]), rowHeads: false }],
          "Ziehe von jeder Position die Position in der Zeile darüber ab.", `Die Zuwächse sind ${zuwachs.map((z) => `${z} m`).join(", ")}.`),
        schritt("Fährt der Wagen gleichförmig?", [wahl(rng, texte[art], (Object.keys(texte) as (keyof typeof texte)[]).filter((x) => x !== art).map((x) => ({ text: texte[x], grund: gruende[x] })))],
          "Was muss bei gleichförmiger Bewegung für die Wege in gleichen Zeiten gelten?",
          art === "gleich" ? "Gleiche Wege in gleichen Zeiten: Die Bewegung ist gleichförmig." : `Die Wege in gleichen Zeiten werden ${art === "schneller" ? "größer" : "kleiner"}: Die Bewegung ist nicht gleichförmig.`),
      ],
      context: `gleichfoermig 2 ${art} ${zeit} ${d} ${k} ${start}`,
    };
  }
  // Stufe 3 (Katalog): Alltagsbewegung einordnen und begründen; nur Bewegungen ohne Diagramme (die kommen in 2.4)
  const TEMPO = "Ändert sich das Tempo, oder bleibt es gleich?";
  return poolAufgabe([
    { frage: "Welche Bewegung ist ungefähr gleichförmig?", richtig: "Eine Rolltreppe, die dich nach oben trägt.", falsch: [
      { text: "Ein Zug, der aus dem Bahnhof losfährt.", grund: "Beim Anfahren wird der Zug schneller. Bleibt sein Tempo gleich?" },
      { text: "Ein Ball, der vom Tisch auf den Boden fällt.", grund: "Beim Fallen wird der Ball immer schneller. Bleibt sein Tempo gleich?" },
      { text: "Ein Fahrrad, das vor der Ampel bremst.", grund: "Beim Bremsen wird das Fahrrad langsamer. Bleibt sein Tempo gleich?" },
    ], hint: TEMPO, erklaerung: "Eine Rolltreppe fährt immer gleich schnell. Gleiche Wege in gleichen Zeiten: Die Bewegung ist gleichförmig." },
    { frage: "Welcher Gegenstand bewegt sich ungefähr gleichförmig?", richtig: "Ein Koffer, der auf dem Gepäckband an dir vorbeizieht.", falsch: [
      { text: "Ein Apfel, der vom Baum auf die Wiese fällt.", grund: "Beim Fallen wird der Apfel immer schneller. Bleibt sein Tempo gleich?" },
      { text: "Ein Auto, das zum Überholen Gas gibt.", grund: "Beim Gasgeben wird das Auto schneller. Bleibt sein Tempo gleich?" },
      { text: "Eine Schaukel, die hin und her schwingt.", grund: "Die Schaukel wird schneller und wieder langsamer. Bleibt ihr Tempo gleich?" },
    ], hint: TEMPO, erklaerung: "Das Gepäckband läuft immer gleich schnell: Der Koffer legt in gleichen Zeiten gleiche Wege zurück." },
    { frage: "Auf der Autobahn steht der Tacho eines Autos zehn Minuten lang auf 120 km/h. Die Straße ist gerade. Wie bewegt sich das Auto?", richtig: "gleichförmig, denn der Tacho zeigt immer dasselbe", falsch: [
      { text: "gleichförmig, denn die Straße ist völlig gerade", grund: "Auch auf einer geraden Straße kann man schneller werden. Was zeigt der Tacho?" },
      { text: "beschleunigt, denn 120 km/h ist sehr schnell", grund: "Schnell fahren heißt nicht schneller werden. Ändert sich die Anzeige des Tachos?" },
      { text: "verzögert, denn der Fahrtwind bremst das Auto", grund: "Sieh auf den Tacho: Zeigt er mit der Zeit weniger an?" },
    ], hint: TEMPO, erklaerung: "Der Tacho zeigt die ganze Zeit denselben Wert: Die Bewegung ist gleichförmig." },
    { frage: "Eine Seilbahngondel kommt auf ihrem Weg bergauf in jeder Sekunde 5 m weit. Wie bewegt sie sich?", richtig: "gleichförmig, denn jede Sekunde kommen 5 m dazu", falsch: [
      { text: "gleichförmig, denn das Seil ist straff gespannt", grund: "Ein straffes Seil allein sagt nichts über das Tempo. Vergleiche die Wege in jeder Sekunde." },
      { text: "beschleunigt, denn es geht die ganze Zeit bergauf", grund: "Bergauf heißt nicht schneller werden. Vergleiche die Wege in jeder Sekunde." },
      { text: "verzögert, denn bergauf wird jede Fahrt langsamer", grund: "Lies noch einmal: Wie weit kommt die Gondel in jeder Sekunde?" },
    ], hint: "Vergleiche die Wege in jeder Sekunde.", erklaerung: "In jeder Sekunde kommt derselbe Weg dazu: Die Bewegung ist gleichförmig, auch wenn es bergauf geht." },
    { frage: "Ein Läufer schafft in jeder Minute genau 200 m. Wie bewegt er sich?", richtig: "gleichförmig, denn jede Minute kommen 200 m dazu", falsch: [
      { text: "gleichförmig, denn er läuft ohne Pause immer weiter", grund: "Ohne Pause kann man auch schneller oder langsamer werden. Wie weit kommt er in jeder Minute?" },
      { text: "beschleunigt, denn er hat immer mehr Weg hinter sich", grund: "Der gesamte Weg wird länger, aber in jeder Minute um gleich viel. Ändert sich das Tempo?" },
      { text: "verzögert, denn er wird mit der Zeit müde", grund: "Davon steht nichts im Text. Wie weit kommt er in jeder Minute?" },
    ], hint: "Vergleiche die Wege in jeder Minute.", erklaerung: "Gleiche Wege in gleichen Zeiten: Die Bewegung ist gleichförmig." },
    { frage: "Die Anzeige in einem Flugzeug meldet um 10 Uhr, um 11 Uhr und um 12 Uhr jedes Mal 850 km/h. Wie fliegt das Flugzeug in dieser Zeit vermutlich?", richtig: "gleichförmig, denn die Anzeige bleibt gleich", falsch: [
      { text: "gleichförmig, denn es fliegt hoch über den Wolken", grund: "Auch hoch oben kann ein Flugzeug schneller werden. Vergleiche die drei Werte." },
      { text: "beschleunigt, denn es ist sehr schnell unterwegs", grund: "Schnell sein heißt nicht schneller werden. Vergleiche die drei Werte." },
      { text: "verzögert, denn die Luft bremst das Flugzeug", grund: "Vergleiche die drei Werte: Werden sie kleiner?" },
    ], hint: "Vergleiche die drei Werte.", erklaerung: "Dreimal derselbe Wert: Das Flugzeug fliegt vermutlich die ganze Zeit gleichförmig." },
    { frage: "Ein Bus fährt an der Haltestelle los. Wie bewegt er sich in den ersten Sekunden?", richtig: "beschleunigt, denn er wird schneller", falsch: [
      { text: "beschleunigt, denn sein Motor ist laut", grund: "Die Art stimmt, die Begründung nicht: Ein lauter Motor sagt nichts über das Tempo." },
      { text: "gleichförmig, denn er fährt geradeaus", grund: "Geradeaus allein reicht nicht. Ändert sich das Tempo beim Losfahren?" },
      { text: "verzögert, denn er ist noch ziemlich langsam", grund: "Langsam sein heißt nicht langsamer werden. Wie ändert sich das Tempo beim Losfahren?" },
    ], hint: TEMPO, erklaerung: "Beim Losfahren nimmt die Geschwindigkeit zu: Die Bewegung ist beschleunigt, nicht gleichförmig." },
    { frage: "Ein Radfahrer rollt auf eine rote Ampel zu und bremst. Wie bewegt er sich?", richtig: "verzögert, denn er wird langsamer", falsch: [
      { text: "verzögert, denn die Ampel zeigt Rot", grund: "Die Art stimmt, die Begründung nicht: Die Farbe der Ampel sagt nichts über das Tempo." },
      { text: "gleichförmig, denn die Straße ist gerade", grund: "Eine gerade Straße allein reicht nicht. Ändert sich das Tempo beim Bremsen?" },
      { text: "beschleunigt, denn er bremst sehr kräftig", grund: "Kräftig bremsen: Wird er dabei schneller oder langsamer?" },
    ], hint: TEMPO, erklaerung: "Beim Bremsen nimmt die Geschwindigkeit ab: Die Bewegung ist nicht gleichförmig." },
    { frage: "Ein Fallschirmspringer mit offenem Schirm sinkt in jeder Sekunde 5 m tiefer. Wie bewegt er sich?", richtig: "gleichförmig, denn jede Sekunde sind es 5 m", falsch: [
      { text: "gleichförmig, denn sein Schirm ist offen", grund: "Gleich nach dem Öffnen wird er erst langsamer. Was sagt der Text über jede Sekunde?" },
      { text: "beschleunigt, denn wer fällt, wird immer schneller", grund: "Lies noch einmal: Wie weit sinkt er in jeder Sekunde?" },
      { text: "verzögert, denn der Schirm bremst ihn", grund: "Vergleiche die Wege in jeder Sekunde: Werden sie kleiner?" },
    ], hint: "Vergleiche die Wege in jeder Sekunde.", erklaerung: "In jeder Sekunde derselbe Weg: Die Bewegung ist gleichförmig, auch wenn es nach unten geht." },
    { frage: "Ein Fahrzeug fährt in 10 s 150 m, in 20 s 300 m und in 30 s 450 m. Wie bewegt es sich?", richtig: "gleichförmig, denn alle 10 s kommen 150 m dazu", falsch: [
      { text: "gleichförmig, denn es fährt immer weiter weg", grund: "Immer weiter weg kommt man auch, wenn man schneller wird. Um wie viel wächst der Weg in jeweils 10 s?" },
      { text: "beschleunigt, denn die Wege werden immer länger", grund: "Vergleiche den Zuwachs: Um wie viel wächst der Weg in jeweils 10 s?" },
      { text: "verzögert, denn die Zeiten werden immer länger", grund: "Die Zeiten wachsen gleichmäßig. Um wie viel wächst der Weg in jeweils 10 s?" },
    ], hint: "Um wie viel wächst der Weg in jeweils 10 s?", erklaerung: "In jeweils 10 s kommen 150 m dazu: gleiche Wege in gleichen Zeiten, also gleichförmig mit $15\\,\\mathsf{m/s}$." },
  ], rng, "bew-gleichfoermig-erkennen 3");
}

const V_PROBE_MAL = "Probe: Jemand braucht für denselben Weg länger. Wird die Geschwindigkeit nach deiner Formel größer oder kleiner?";
const V_PROBE_KEHR = "Probe: Jemand schafft in derselben Zeit mehr Weg. Wird die Geschwindigkeit nach deiner Formel größer oder kleiner?";
const V_FALSCH = [{ gleichung: "v = s·t", grund: V_PROBE_MAL }, { gleichung: "v = t/s", grund: V_PROBE_KEHR }];
/** beim Einsetzen vertauscht oder malgenommen */
const vTerme = (s: number, t: number) => [{ term: bruchTerm(t, s), message: V_PROBE_KEHR }, { term: malTerm(s, t), message: V_PROBE_MAL }];

/** v = s : t. Stufe 1: m und s, glatte Zahlen; Stufe 2: km und h mit Dezimalzahlen; Stufe 3: Zeit in min, Ergebnis in m/s (Umrechnung als eigener Schritt) */
function geschwBerechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, [{ wer: "Die Läuferin", verb: "läuft", v: [4, 5, 6, 8] }, { wer: "Der Radfahrer", verb: "fährt", v: [5, 6, 8, 10] }, { wer: "Die Schnecke", verb: "kriecht", v: [0.002] }, { wer: "Das Spielzeugauto", verb: "fährt", v: [0.5, 1, 1.5, 2] }]);
    const v = pick(rng, f.v);
    const t = f.wer === "Die Schnecke" ? pick(rng, [50, 100, 200, 500]) : pick(rng, [10, 20, 25, 40, 50]);
    const s = rund(v * t, 4);
    return mitTermFehlern(rechne({
      kontext: `geschwindigkeit 1 ${f.wer} ${v}`,
      aufgabe: `${f.wer} ${f.verb} gleichförmig ${deutsch(s)} m in ${deutsch(t)} s. Wie groß ist die Geschwindigkeit?`,
      gegeben: [G("s", "Weg", s, "m"), G("t", "Zeit", t, "s")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: F("v = s/t", "s/t", ["v", "s", "t"], V_FALSCH, "s/t", "Du suchst den Weg, der in einer Sekunde zurückgelegt wird."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      antwortsatz: false,
    }, 1, rng), vTerme(s, t));
  }
  if (level === 2) {
    const f = pick(rng, [{ wer: "Der Radfahrer", verb: "fährt", v: [12, 15, 18, 20, 24] }, { wer: "Der Bus", verb: "fährt", v: [30, 36, 40, 45, 60] }, { wer: "Der Zug", verb: "fährt", v: [72, 90, 100, 120, 140] }, { wer: "Die Läuferin", verb: "läuft", v: [8, 10, 12, 14, 16] }]);
    const kmh = pick(rng, f.v);
    const zeitH = pick(rng, [0.5, 1.5, 2.5, 0.25, 0.75]);
    const weg = rund(kmh * zeitH, 3);
    return rechne({
      kontext: `geschwindigkeit 2 ${f.wer} ${kmh} ${zeitH}`,
      aufgabe: `${f.wer} ${f.verb} gleichförmig ${deutsch(weg)} km in ${deutsch(zeitH)} h. Wie groß ist die Geschwindigkeit?`,
      gegeben: [G("s", "Weg", weg, "km"), G("t", "Zeit", zeitH, "h")],
      gesucht: ["v", "Geschwindigkeit", "km/h"],
      formel: F("v = s/t", "s/t", ["v", "s", "t"], V_FALSCH, "s/t", "Du suchst den Weg, der in einer Stunde zurückgelegt wird."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      zusammen: true,
    }, 2, rng);
  }
  const f = pick(rng, [{ wer: "Die Läuferin", verb: "läuft", v: [3, 4, 5] }, { wer: "Der Radfahrer", verb: "fährt", v: [5, 6, 8] }, { wer: "Das Ruderboot", verb: "fährt", v: [2, 2.5, 3] }]);
  const v = pick(rng, f.v);
  const tMin = pick(rng, [2, 4, 5, 10, 12]);
  const s = v * tMin * 60;
  return mitAbstand(rechne({
    kontext: `geschwindigkeit 3 ${f.wer} ${v} ${tMin}`,
    aufgabe: `${f.wer} ${f.verb} gleichförmig ${deutsch(s)} m in ${deutsch(tMin)} min. Wie groß ist die Geschwindigkeit in m/s?`,
    gegeben: [G("s", "Weg", s, "m"), G("t", "Zeit", tMin, "min")],
    gesucht: ["v", "Geschwindigkeit", "m/s"],
    formel: F("v = s/t", "s/t", ["v", "s", "t"], V_FALSCH, "s/t", "Du suchst den Weg, der in einer Sekunde zurückgelegt wird."),
    antwort: "Die Geschwindigkeit beträgt {wert}.",
    zusammen: true,
  }, 3, rng));
}

/** s = v · t. Stufe 1: km/h und h; Stufe 2: m/s und min (eine Umrechnung); Stufe 3: km/h und min (zwei Umrechnungen) */
function wegBerechnen(level: Level, rng: Rng): Gen {
  const PROBE_ZEIT = "Probe: Jemand ist länger unterwegs. Kommt er nach deiner Formel weiter oder weniger weit?";
  const PROBE_TEMPO = "Probe: Jemand ist schneller. Kommt er nach deiner Formel in derselben Zeit weiter oder weniger weit?";
  const S_FALSCH = [{ gleichung: "s = v/t", grund: PROBE_ZEIT }, { gleichung: "s = t/v", grund: PROBE_TEMPO }];
  if (level === 1) {
    const f = pick(rng, [{ wer: "Ein Auto", pron: "es", verb: "fährt", v: [50, 60, 80, 100, 120] }, { wer: "Ein Radfahrer", pron: "er", verb: "fährt", v: [12, 15, 18, 20] }, { wer: "Ein Zug", pron: "er", verb: "fährt", v: [80, 120, 160, 200] }]);
    const kmh = pick(rng, f.v);
    const zeitH = pick(rng, [0.5, 1.5, 2, 3]);
    return mitTermFehlern(rechne({
      kontext: `weg 1 ${f.wer} ${kmh} ${zeitH}`,
      aufgabe: `${f.wer} ${f.verb} gleichförmig mit ${deutsch(kmh)} km/h. Welchen Weg legt ${f.pron} in ${deutsch(zeitH)} h zurück?`,
      gegeben: [G("v", "Geschwindigkeit", kmh, "km/h"), G("t", "Zeit", zeitH, "h")],
      gesucht: ["s", "Weg", "km"],
      formel: F("s = v · t", "v*t", ["s", "v", "t"], S_FALSCH, "v*t", "In jeder Stunde kommt derselbe Weg dazu."),
      antwort: "Der Weg beträgt {wert}.",
      antwortsatz: false,
    }, 1, rng), [{ term: bruchTerm(kmh, zeitH), message: PROBE_ZEIT }, { term: bruchTerm(zeitH, kmh), message: PROBE_TEMPO }]);
  }
  const tMin = pick(rng, [2, 3, 5, 10]);
  if (level === 2) {
    const f = pick(rng, [{ wer: "Eine Läuferin", pron: "sie", verb: "läuft", v: [3, 4, 5, 6] }, { wer: "Ein Radfahrer", pron: "er", verb: "fährt", v: [5, 6, 8, 10] }, { wer: "Ein Auto", pron: "es", verb: "fährt", v: [15, 20, 25, 30] }]);
    const v = pick(rng, f.v);
    return mitAbstand(rechne({
      kontext: `weg 2 ${f.wer} ${v} ${tMin}`,
      aufgabe: `${f.wer} ${f.verb} gleichförmig mit ${deutsch(v)} m/s. Welchen Weg legt ${f.pron} in ${deutsch(tMin)} min zurück?`,
      gegeben: [G("v", "Geschwindigkeit", v, "m/s"), G("t", "Zeit", tMin, "min")],
      gesucht: ["s", "Weg", "m"],
      formel: F("s = v · t", "v*t", ["s", "v", "t"], S_FALSCH, "v*t", "In jeder Sekunde kommt derselbe Weg dazu."),
      antwort: "Der Weg beträgt {wert}.",
      zusammen: true,
    }, 2, rng));
  }
  const f = pick(rng, [{ wer: "Eine Läuferin", pron: "sie", verb: "läuft", v: [9, 10.8, 14.4, 18] }, { wer: "Ein Radfahrer", pron: "er", verb: "fährt", v: [18, 27, 36] }, { wer: "Ein Auto", pron: "es", verb: "fährt", v: [54, 72, 90, 108] }]);
  const v = pick(rng, f.v);
  return mitAbstand(rechne({
    kontext: `weg 3 ${f.wer} ${v} ${tMin}`,
    aufgabe: `${f.wer} ${f.verb} gleichförmig mit ${deutsch(v)} km/h. Wie viele Meter legt ${f.pron} in ${deutsch(tMin)} min zurück?`,
    gegeben: [G("v", "Geschwindigkeit", v, "km/h"), G("t", "Zeit", tMin, "min")],
    gesucht: ["s", "Weg", "m"],
    formel: F("s = v · t", "v*t", ["s", "v", "t"], S_FALSCH, "v*t", "In jeder Sekunde kommt derselbe Weg dazu."),
    antwort: "Der Weg beträgt {wert}.",
    zusammen: true,
  }, 3, rng));
}

/** t = s : v. Stufe 1: km und km/h, Ergebnis in h; Stufe 2: m und m/s; Stufe 3: km und m/s (Umrechnung als eigener Schritt) */
function zeitBerechnen(level: Level, rng: Rng): Gen {
  const PROBE_WEG = "Probe: Braucht man für einen längeren Weg nach deiner Formel mehr oder weniger Zeit?";
  const PROBE_TEMPO = "Probe: Braucht man mit größerer Geschwindigkeit nach deiner Formel mehr oder weniger Zeit?";
  const T_FALSCH = [{ gleichung: "t = v/s", grund: PROBE_WEG }, { gleichung: "t = s·v", grund: PROBE_TEMPO }];
  if (level === 1) {
    const kmh = pick(rng, [20, 30, 40, 50, 60, 80]);
    const weg = kmh * pick(rng, [0.5, 1.5, 2, 3, 4]);
    return mitTermFehlern(rechne({
      kontext: `zeit 1 ${kmh} ${weg}`,
      aufgabe: `Ein Auto legt ${deutsch(weg)} km mit gleichbleibend ${deutsch(kmh)} km/h zurück. Wie lange ist es unterwegs?`,
      gegeben: [G("s", "Weg", weg, "km"), G("v", "Geschwindigkeit", kmh, "km/h")],
      gesucht: ["t", "Zeit", "h", { units: ["h", "min", "s"] }],
      formel: F("t = s/v", "s/v", ["t", "s", "v"], T_FALSCH, "s/v", "Wie oft passt die Strecke einer Stunde in den ganzen Weg?"),
      antwort: "Das Auto ist {wert} unterwegs.",
      antwortsatz: false,
    }, 1, rng), [{ term: bruchTerm(kmh, weg), message: PROBE_WEG }, { term: malTerm(weg, kmh), message: PROBE_TEMPO }]);
  }
  if (level === 2) {
    const v = pick(rng, [2, 4, 5, 8, 10, 25]);
    const s = v * pick(rng, [30, 40, 60, 120]);
    return rechne({
      kontext: `zeit 2 ${v} ${s}`,
      aufgabe: `Ein Wagen fährt gleichförmig mit ${deutsch(v)} m/s. Wie lange braucht er für ${deutsch(s)} m?`,
      gegeben: [G("s", "Weg", s, "m"), G("v", "Geschwindigkeit", v, "m/s")],
      gesucht: ["t", "Zeit", "s", { units: ["s", "min", "h"] }],
      formel: F("t = s/v", "s/v", ["t", "s", "v"], T_FALSCH, "s/v", "Wie oft passt der Weg einer Sekunde in den ganzen Weg?"),
      antwort: "Der Wagen braucht {wert}.",
      zusammen: true,
    }, 2, rng);
  }
  const v = pick(rng, [4, 5, 8, 10, 20, 25]);
  const km = pick(rng, [1, 1.2, 2, 2.4, 3, 6]);
  return mitAbstand(rechne({
    kontext: `zeit 3 ${v} ${km}`,
    aufgabe: `Ein Fahrzeug fährt gleichförmig mit ${deutsch(v)} m/s. Wie lange braucht es für ${deutsch(km)} km?`,
    gegeben: [G("s", "Weg", km, "km"), G("v", "Geschwindigkeit", v, "m/s")],
    gesucht: ["t", "Zeit", "s", { units: ["s", "min", "h"] }],
    formel: F("t = s/v", "s/v", ["t", "s", "v"], T_FALSCH, "s/v", "Wie oft passt der Weg einer Sekunde in den ganzen Weg?"),
    antwort: "Das Fahrzeug braucht {wert}.",
    zusammen: true,
  }, 3, rng));
}

const KETTE_MS = [{ zaehler: "1000 m", nenner: "1 km" }, { zaehler: "1 h", nenner: "3600 s" }];
const KETTE_KMH = [{ zaehler: "1 km", nenner: "1000 m" }, { zaehler: "3600 s", nenner: "1 h" }];
const nachMs = (stufe: Level, wert: number, rng: Rng) => umrechnen({ stufe, wert, von: "km/h", nach: "m/s", symbol: "v", kette: KETTE_MS }, rng);
const nachKmh = (stufe: Level, wert: number, rng: Rng) => umrechnen({ stufe, wert, von: "m/s", nach: "km/h", symbol: "v", kette: KETTE_KMH }, rng);

/** Stufe 3: zwei Geschwindigkeiten in verschiedenen Einheiten vergleichen (a in m/s, b in km/h) */
const VERGLEICHE: { a: string; aWer: string; ms: number; b: string; bWer: string; kmh: number }[] = [
  { a: "Eine Sprinterin läuft", aWer: "Die Sprinterin", ms: 10, b: "ein Radfahrer fährt", bWer: "Der Radfahrer", kmh: 30 },
  { a: "Ein Sprinter läuft", aWer: "Der Sprinter", ms: 9, b: "ein Mofa fährt", bWer: "Das Mofa", kmh: 36 },
  { a: "Eine Radfahrerin fährt", aWer: "Die Radfahrerin", ms: 6, b: "ein Roller fährt", bWer: "Der Roller", kmh: 25 },
  { a: "Eine Läuferin läuft", aWer: "Die Läuferin", ms: 5, b: "ein Radfahrer fährt", bWer: "Der Radfahrer", kmh: 17 },
  { a: "Eine Schwalbe fliegt", aWer: "Die Schwalbe", ms: 15, b: "ein Auto fährt", bWer: "Das Auto", kmh: 50 },
  { a: "Ein Pferd galoppiert", aWer: "Das Pferd", ms: 12, b: "ein Roller fährt", bWer: "Der Roller", kmh: 45 },
  { a: "Ein Jogger läuft", aWer: "Der Jogger", ms: 3, b: "eine Inlineskaterin fährt", bWer: "Die Inlineskaterin", kmh: 15 },
  { a: "Eine Schwimmerin schwimmt", aWer: "Die Schwimmerin", ms: 1.5, b: "ein Fußgänger geht", bWer: "Der Fußgänger", kmh: 5 },
  { a: "Eine Brieftaube fliegt", aWer: "Die Brieftaube", ms: 20, b: "ein Zug fährt", bWer: "Der Zug", kmh: 80 },
  { a: "Ein Skifahrer fährt", aWer: "Der Skifahrer", ms: 15, b: "ein Reh läuft", bWer: "Das Reh", kmh: 60 },
  { a: "Ein Windhund läuft", aWer: "Der Windhund", ms: 16, b: "ein Rennpferd läuft", bWer: "Das Rennpferd", kmh: 60 },
  { a: "Ein Hase rennt", aWer: "Der Hase", ms: 14, b: "ein Moped fährt", bWer: "Das Moped", kmh: 45 },
  { a: "Eine Katze rennt", aWer: "Die Katze", ms: 8, b: "ein Junge fährt Fahrrad", bWer: "Der Junge", kmh: 20 },
  { a: "Ein Delfin schwimmt", aWer: "Der Delfin", ms: 11, b: "ein Motorboot fährt", bWer: "Das Motorboot", kmh: 35 },
  { a: "Eine Biene fliegt", aWer: "Die Biene", ms: 7, b: "ein Mädchen fährt Skateboard", bWer: "Das Mädchen", kmh: 18 },
  { a: "Ein Strauß rennt", aWer: "Der Strauß", ms: 19, b: "ein Bus fährt", bWer: "Der Bus", kmh: 60 },
  { a: "Eine Ente fliegt", aWer: "Die Ente", ms: 22, b: "eine Straßenbahn fährt", bWer: "Die Straßenbahn", kmh: 50 },
  { a: "Ein Eisschnellläufer läuft", aWer: "Der Eisschnellläufer", ms: 13, b: "ein Pferd trabt", bWer: "Das Pferd", kmh: 15 },
  { a: "Eine Wanderin geht", aWer: "Die Wanderin", ms: 1.2, b: "ein Kanu fährt", bWer: "Das Kanu", kmh: 6 },
  { a: "Ein Lastenrad fährt", aWer: "Das Lastenrad", ms: 4, b: "ein Traktor fährt", bWer: "Der Traktor", kmh: 25 },
];

/** Stufe 1: nur km/h in m/s mit glatten Werten; Stufe 2: beide Richtungen, Runden; Stufe 3: vergleichen */
function kmhMs(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [x, y] = sample(rng, [18, 36, 54, 72, 90, 108, 126, 144], 2) as [number, number];
    const a = nachMs(1, x, rng), b = nachMs(1, y, rng);
    return { intro: a.intro, steps: [...a.steps, ...b.steps], context: `kmh-ms 1 ${x} ${y}` };
  }
  if (level === 2) {
    const x = pick(rng, [20, 25, 30, 40, 45, 50, 70, 80, 100, 130]);
    const y = pick(rng, [3.5, 4.5, 7, 8, 11, 12.5, 14, 22, 28]);
    const a = nachMs(2, x, rng), b = nachKmh(2, y, rng);
    const genau = x / 3.6, gerundet = Math.round(genau * 10) / 10;
    for (const st of a.steps) {
      st.instruction = `${st.instruction} Runde auf eine Nachkommastelle.`;
      st.explanation = `${st.explanation}\nGerundet: $v = ${deutsch(gerundet).replace(",", "{,}")}\\,\\mathsf{m/s}$`;
      for (const c of teile(st.content)) if (c.t === "groesse" && c.draw) { c.draw.answer = gerundet; c.draw.absTolerance = 0.051; }
    }
    return { intro: a.intro, steps: [...a.steps, ...b.steps], context: `kmh-ms 2 ${x} ${y}` };
  }
  const f = pick(rng, VERGLEICHE);
  const aKmh = Math.round(f.ms * 36) / 10;
  const a = nachKmh(3, f.ms, rng);
  // nur der Rechenschritt: die Frage nach der Richtung gehört zur Übung „Einheiten umrechnen“
  const rechnen = a.steps[a.steps.length - 1]!;
  // nie gleich schnell: sonst stünde das Ergebnis der Umrechnung schon im Text
  const art = aKmh > f.kmh ? "a" : "b";
  const texte = { a: `${f.aWer} ist schneller.`, b: `${f.bWer} ist schneller.`, offen: "Das hängt von der Strecke ab." };
  return {
    intro: [{ t: "text", parts: [`${f.a} mit ${deutsch(f.ms)} m/s, ${f.b} mit ${f.kmh} km/h.`] }],
    steps: [
      rechnen,
      schritt("Wer ist schneller?", [wahl(rng, texte[art], (["a", "b", "offen"] as const).filter((x) => x !== art).map((x) => ({ text: texte[x], grund: x === "offen" ? "Die Geschwindigkeit sagt schon, wie weit jemand in derselben Zeit kommt." : "Vergleiche die beiden Werte in derselben Einheit." })))],
        "Zahlen lassen sich nur vergleichen, wenn sie dieselbe Einheit haben.", `${deutsch(f.ms)} m/s sind ${deutsch(aKmh)} km/h. Verglichen mit ${f.kmh} km/h: ${texte[art]}`),
    ],
    context: `kmh-ms 3 ${f.aWer} ${f.ms} ${f.kmh}`,
  };
}

/** Durchschnittsgeschwindigkeit: Gesamtweg durch Gesamtzeit. Stufe 1: Fahrt mit Pause; Stufe 2: zwei gleich lange Teilstrecken mit verschiedener Geschwindigkeit; Stufe 3: Fehlvorstellung „Mittelwert“ widerlegen */
function durchschnitt(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Fahrradtempo, Ergebnis mit höchstens zwei Nachkommastellen
    const faelle = [12, 14, 15, 16, 18, 20, 21, 24].flatMap((a) => [1, 2].flatMap((zeit) => [1, 2].map((pause) => ({ a, zeit, pause })))).filter((x) => Number.isInteger(Math.round((x.a * x.zeit * 1e6) / (x.zeit + x.pause)) / 1e4));
    const { a, zeit, pause } = pick(rng, faelle);
    const weg = a * zeit;
    return mitTermFehlern(rechne({
      kontext: `durchschnitt 1 ${a} ${zeit} ${pause}`,
      aufgabe: `Ein Radfahrer fährt ${deutsch(zeit)} h lang mit ${deutsch(a)} km/h und macht danach ${deutsch(pause)} h Pause. Wie groß ist seine Durchschnittsgeschwindigkeit über die gesamte Zeit?`,
      gegeben: [G("s", "Gesamtweg", weg, "km"), G("t", "Gesamtzeit", zeit + pause, "h")],
      gesucht: ["v", "Durchschnittsgeschwindigkeit", "km/h"],
      formel: F("v = s/t", "s/t", ["v", "s", "t"], V_FALSCH, "s/t", "Nimm den Gesamtweg und die gesamte Zeit, auch die Pause."),
      antwort: "Die Durchschnittsgeschwindigkeit beträgt {wert}.",
      antwortsatz: false,
    }, 1, rng), [...vTerme(weg, zeit + pause), { term: bruchTerm(weg, zeit), message: "Das ist nur die Fahrzeit. Gehört die Pause nicht zur gesamten Zeit?" }]);
  }
  if (level === 2) {
    // gleiche Teilstrecken, Teilzeiten in ganzen oder halben Stunden, je Hälfte höchstens 3 h; unter 50 km/h nur kurze Strecken
    const paar = pick(rng, [[30, 60], [40, 120], [30, 90], [40, 60], [60, 90], [45, 90], [50, 100], [60, 120], [30, 45], [60, 100]] as const);
    const [va, vb] = rng() < 0.5 ? paar : [paar[1], paar[0]];
    const teil = pick(rng, [30, 45, 60, 75, 90, 100, 120, 150, 180].filter((x) =>
      [va, vb].every((v) => Number.isInteger((2 * x) / v) && x / v <= 3) && (Math.min(va, vb) >= 50 || x <= 90)));
    const ta = teil / va, tb = teil / vb, vd = (2 * teil) / (ta + tb);
    const zeitFeld = (wert: number, symbol: string) => groesseFeld(wert, "h", `$${symbol} =$`, { units: ["h", "min"] });
    return {
      intro: [{ t: "text", parts: [`Ein Auto fährt eine Strecke von ${deutsch(2 * teil)} km. Die ersten ${deutsch(teil)} km fährt es mit ${deutsch(va)} km/h, die zweiten ${deutsch(teil)} km mit ${deutsch(vb)} km/h.`] }],
      steps: [
        schritt("Wie lange braucht das Auto für jede Hälfte?", [zeitFeld(ta, "t_1"), zeitFeld(tb, "t_2")],
          "Für jede Hälfte gilt: Zeit gleich Weg durch Geschwindigkeit.", `$t_1 = \\frac{${teil}\\,\\mathsf{km}}{${va}\\,\\mathsf{km/h}} = ${deutsch(ta).replace(",", "{,}")}\\,\\mathsf{h}$\n$t_2 = \\frac{${teil}\\,\\mathsf{km}}{${vb}\\,\\mathsf{km/h}} = ${deutsch(tb).replace(",", "{,}")}\\,\\mathsf{h}$`),
        schritt("Berechne die Durchschnittsgeschwindigkeit für die ganze Strecke.", [groesseFeld(vd, "km/h", "$v =$", { fehler: [{ wert: (va + vb) / 2, frage: "Das ist der Mittelwert der beiden Geschwindigkeiten. Für welche Hälfte braucht das Auto länger, und zählt die deshalb mehr?", tag: "Mittelwert" }] })],
          "Teile den Gesamtweg durch die Gesamtzeit.", `$v = \\frac{${2 * teil}\\,\\mathsf{km}}{${deutsch(ta + tb).replace(",", "{,}")}\\,\\mathsf{h}} = ${deutsch(vd).replace(",", "{,}")}\\,\\mathsf{km/h}$\nDas ist weniger als der Mittelwert ${deutsch((va + vb) / 2)} km/h, weil das Auto auf der langsamen Hälfte länger unterwegs ist.`),
      ],
      context: `durchschnitt 2 ${va} ${vb} ${teil}`,
    };
  }
  // Stufe 3: erst rechnen, dann Wer hat recht? Gleiche Strecken: kleiner als der Mittelwert; gleiche Fahrzeiten: genau der Mittelwert
  const paar = pick(rng, [[30, 60], [30, 90], [40, 120], [45, 90], [50, 100], [60, 90]] as const);
  const [va, vb] = paar;
  const gleicheZeit = rng() < 0.4;
  // kleinste Teilstrecke, für die beide Fahrzeiten glatt sind
  let teil: number = va;
  while (teil % vb !== 0) teil += va;
  const mittel = (va + vb) / 2;
  const vd = gleicheZeit ? mittel : (2 * teil) / (teil / va + teil / vb);
  const [a, b] = pick(rng, [["Mia", "Ben"], ["Lea", "Tim"], ["Ida", "Finn"], ["Emma", "Paul"]] as const);
  const mittelZuerst = rng() < 0.5;
  const sMittel = `Die Durchschnittsgeschwindigkeit ist ${deutsch(mittel)} km/h, denn beide Geschwindigkeiten zählen gleich viel.`;
  const sKleiner = `Die Durchschnittsgeschwindigkeit ist kleiner als ${deutsch(mittel)} km/h, denn das langsame Tempo zählt länger.`;
  const [satzA, satzB] = mittelZuerst ? [sMittel, sKleiner] : [sKleiner, sMittel];
  const recht = (mittelZuerst === gleicheZeit) ? a : b;
  const tz2 = (n: number) => deutsch(n).replace(",", "{,}");
  const rechnung = gleicheZeit
    ? schritt(`Angenommen, jede Hälfte der Fahrzeit dauert 1 h. Wie groß ist die Durchschnittsgeschwindigkeit?`,
      [groesseFeld(vd, "km/h", "$v =$")],
      "Welchen Weg schafft das Auto in jeder der beiden Stunden? Teile den Gesamtweg durch die Gesamtzeit.",
      `$v = \\frac{${va}\\,\\mathsf{km} + ${vb}\\,\\mathsf{km}}{2\\,\\mathsf{h}} = ${tz2(vd)}\\,\\mathsf{km/h}$`)
    : schritt(`Angenommen, die Strecke ist ${deutsch(2 * teil)} km lang (je ${deutsch(teil)} km). Wie groß ist die Durchschnittsgeschwindigkeit?`,
      [groesseFeld(vd, "km/h", "$v =$", { fehler: [{ wert: mittel, frage: "Das ist der Mittelwert. Berechne zuerst die Zeiten für beide Hälften.", tag: "Mittelwert" }] })],
      "Berechne die Zeit für jede Hälfte, addiere sie und teile den Gesamtweg durch die Gesamtzeit.",
      `$t_1 = ${tz2(teil / va)}\\,\\mathsf{h}$, $t_2 = ${tz2(teil / vb)}\\,\\mathsf{h}$\n$v = \\frac{${2 * teil}\\,\\mathsf{km}}{${tz2(teil / va + teil / vb)}\\,\\mathsf{h}} = ${tz2(vd)}\\,\\mathsf{km/h}$`);
  return {
    intro: [{ t: "text", parts: [gleicheZeit
      ? `Ein Auto fährt die erste Hälfte der Fahrzeit mit ${va} km/h, die zweite Hälfte der Fahrzeit mit ${vb} km/h.`
      : `Ein Auto fährt die erste Hälfte der Strecke mit ${va} km/h, die zweite Hälfte der Strecke mit ${vb} km/h.`] }],
    steps: [
      rechnung,
      schritt("Wer hat recht?", [
        { t: "text", parts: [`**${a}:** ${satzA}`] }, { t: "text", parts: [`**${b}:** ${satzB}`] },
        wahl(rng, `${recht} hat recht.`, [{ text: `${recht === a ? b : a} hat recht.`, grund: "Vergleiche mit deinem Ergebnis: Liegt es genau beim Mittelwert oder darunter?" }]),
      ], "Vergleiche dein Ergebnis mit dem Mittelwert der beiden Geschwindigkeiten.",
      `${recht} hat recht. ${gleicheZeit ? "Beide Geschwindigkeiten dauern gleich lange, deshalb ist hier der Mittelwert richtig." : "Die langsame Hälfte dauert länger, deshalb liegt das Ergebnis unter dem Mittelwert."}`),
    ],
    context: `durchschnitt 3 ${va} ${vb} ${mittelZuerst} ${gleicheZeit}`,
  };
}

/** Zwei Bewegungen. Stufe 1: Wer ist schneller (Tabelle)? Stufe 2: Treffen bei Bewegung aufeinander zu; Stufe 3: Einholen (Vorsprung, Geschwindigkeitsunterschied) */
function begegnung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gleich = rng() < 0.25;
    for (let i = 0; i < 200; i++) {
      const [na, nb] = pick(rng, [["Anna", "Ben"], ["Lina", "Tom"], ["Ella", "Noah"], ["Maja", "Ole"]] as const);
      const va = pick(rng, [12, 15, 16, 18, 20, 24]), vb = gleich ? va : pick(rng, [12, 15, 16, 18, 20, 24]);
      const ta = pick(rng, [0.5, 1, 1.5, 2]), tb = pick(rng, [0.5, 1, 1.5, 2]);
      if (ta === tb || (!gleich && va === vb)) continue;
      const sa = va * ta, sb = vb * tb;
      // der längere Weg allein darf nicht zum Schnelleren führen
      if (!gleich && (sa - sb) * (va - vb) > 0) continue;
      const texte = { a: `${na} fährt schneller.`, b: `${nb} fährt schneller.`, gleich: "Beide fahren gleich schnell." };
      const art = gleich ? "gleich" : va > vb ? "a" : "b";
      const tz2 = (n: number) => deutsch(n).replace(",", "{,}");
      return {
        intro: [{ t: "text", parts: [`${na} und ${nb} fahren mit dem Fahrrad, jeweils mit gleichbleibender Geschwindigkeit.`] }, { t: "table", head: [["Person"], ["Weg"], ["Zeit"]], rows: [[[na], [`${deutsch(sa)} km`], [`${deutsch(ta)} h`]], [[nb], [`${deutsch(sb)} km`], [`${deutsch(tb)} h`]]], rowHeads: true }],
        steps: [schritt("Wer fährt schneller?", [wahl(rng, texte[art], (["a", "b", "gleich"] as const).filter((x) => x !== art).map((x) => ({ text: texte[x], grund: x === "gleich" ? "Berechne für beide die Geschwindigkeit: Weg durch Zeit. Sind die Werte gleich?" : "Berechne für beide die Geschwindigkeit: Weg durch Zeit. Wessen Wert ist größer?" })))],
          "Vergleiche nicht nur die Wege: Wie viele Kilometer schafft jede Person in einer Stunde?",
          `${na}: $v = \\frac{${tz2(sa)}\\,\\mathsf{km}}{${tz2(ta)}\\,\\mathsf{h}} = ${va}\\,\\mathsf{km/h}$\n${nb}: $v = \\frac{${tz2(sb)}\\,\\mathsf{km}}{${tz2(tb)}\\,\\mathsf{h}} = ${vb}\\,\\mathsf{km/h}$\n${texte[art]}`)],
        context: `begegnung 1 ${va} ${ta} ${vb} ${tb}`,
      };
    }
  }
  if (level === 2) {
    const v1 = pick(rng, [12, 14, 15, 16, 18]);
    const v2 = pick(rng, [18, 20, 21, 22, 24, 25]);
    const zeit = pick(rng, [0.5, 1, 1.5, 2]);
    const strecke = (v1 + v2) * zeit;
    return rechne({
      kontext: `begegnung 2 ${v1} ${v2} ${zeit}`,
      aufgabe: `Zwei Radfahrerinnen starten gleichzeitig an zwei Orten, die ${deutsch(strecke)} km voneinander entfernt sind, und fahren aufeinander zu. Die erste fährt ${deutsch(v1)} km/h, die zweite ${deutsch(v2)} km/h. Nach welcher Zeit treffen sie sich?`.replace(/(\d+) km\/h, die zweite/, "$1 km/h, die zweite"),
      gegeben: [G("s", "Abstand", strecke, "km"), G("v_1", "Geschwindigkeit der ersten", v1, "km/h"), G("v_2", "Geschwindigkeit der zweiten", v2, "km/h")],
      gesucht: ["t", "Zeit", "h", { units: ["h", "min"] }],
      formel: F("t = s/(v_1 + v_2)", "s/(v_1 + v_2)", ["t", "s", "v_1", "v_2"], [{ gleichung: "t = s/(v_1 − v_2)", grund: "Beide fahren aufeinander zu: Der Abstand wird in jeder Stunde um beide Wege kleiner." }, { gleichung: "t = s·(v_1 + v_2)", grund: "Probe mit Einheiten: km mal km/h ergibt keine Zeit." }], "s/(v_1 + v_2)", "Um wie viel wird der Abstand in jeder Stunde kleiner?"),
      antwort: "Sie treffen sich nach {wert}.",
      zusammen: true,
    }, 2, rng);
  }
  // Stufe 3: Einholen
  const f = pick(rng, [{ vorne: "ein Fußgänger", geht: "geht", vorneDat: "den Fußgänger", vv: [4, 5, 6], hinten: "ein Radfahrer", hv: [12, 15, 18, 20] }, { vorne: "ein Traktor", geht: "fährt", vorneDat: "den Traktor", vv: [20, 25, 30], hinten: "ein Auto", hv: [50, 60, 80] }, { vorne: "eine Joggerin", geht: "läuft", vorneDat: "die Joggerin", vv: [8, 10], hinten: "ein Rollerfahrer", hv: [20, 25, 30] }]);
  const vv = pick(rng, f.vv), hv = pick(rng, f.hv);
  const t = pick(rng, [0.25, 0.5, 1]);
  const vorsprung = (hv - vv) * t;
  return rechne({
    kontext: `begegnung 3 ${f.vorne} ${vv} ${hv} ${t}`,
    aufgabe: `Vorne ${f.geht} ${f.vorne} mit ${deutsch(vv)} km/h. ${deutsch(vorsprung)} km dahinter fährt ${f.hinten} in dieselbe Richtung mit ${deutsch(hv)} km/h. Nach welcher Zeit holt ${f.hinten.replace(/^ein(e)? /, (m) => (m.startsWith("eine") ? "die " : "der "))} ${f.vorneDat} ein?`.replace("holt der Auto", "holt das Auto"),
    gegeben: [G("s", "Vorsprung", vorsprung, "km"), G("v_1", "Geschwindigkeit hinten", hv, "km/h"), G("v_2", "Geschwindigkeit vorne", vv, "km/h")],
    gesucht: ["t", "Zeit", "h", { units: ["h", "min"] }],
    formel: F("t = s/(v_1 − v_2)", "s/(v_1 − v_2)", ["t", "s", "v_1", "v_2"], [{ gleichung: "t = s/(v_1 + v_2)", grund: "Beide fahren in dieselbe Richtung. Um wie viel kommt der hintere dem vorderen in jeder Stunde näher?" }, { gleichung: "t = s/v_1", grund: "Der vordere fährt weiter. Um wie viel kommt der hintere in jeder Stunde näher?" }], "s/(v_1 − v_2)", "Um wie viel wird der Abstand in jeder Stunde kleiner?"),
    antwort: "Nach {wert} ist der Vorsprung aufgeholt.",
    zusammen: true,
  }, 3, rng);
}

// ---------------------------------------------------------------------------
// 2.3 Messreihe auswerten

/** Zusammenhang wählen: drei kurze Möglichkeiten; Stufe 3 trägt die Punkte in einem eigenen Schritt ein */
function kurzerZusammenhang(steps: Gen["steps"], linear: boolean, rng: Rng): Gen["steps"] {
  const [erster, ...rest] = steps;
  type Koord = { t: string; dots?: Pt[]; place?: { answer: Pt }[] };
  const inhalt = erster!.content as unknown as (Koord & Teil)[];
  const tabelle = erster!.content[0]!;
  const koord = inhalt.find((c) => c.t === "coord")!;
  const texte = ["Gerade durch den Ursprung", "Gerade, die nicht durch den Ursprung geht", "Kurve, die immer steiler wird"];
  const gruende = linear
    ? ["Wie viel kommt von Sekunde zu Sekunde dazu? Wo läge s dann bei t = 0?", "", "Wie viel kommt von Sekunde zu Sekunde dazu? Wird das immer mehr?"]
    : ["", "Vergleiche s bei t = 2 s und bei t = 4 s: Was passiert beim Verdoppeln der Zeit?", "Wie viel kommt von Sekunde zu Sekunde dazu? Wird das immer mehr?"];
  const richtig = linear ? 1 : 0;
  const folge = sample(rng, [0, 1, 2], 3);
  const auswahl: Content = { t: "choice", options: folge.map((i) => texte[i]!), answer: [folge.indexOf(richtig)], mistakes: folge.flatMap((i, option) => (gruende[i] ? [{ option, message: gruende[i]! }] : [])) };
  const punkte = [...(koord.dots ?? []), ...(koord.place ?? []).map((p) => p.answer)];
  const { place: _weg, ...ohnePlace } = koord;
  const wahlSchritt = schritt("Wie liegen die Messpunkte?", [{ ...ohnePlace, dots: punkte } as unknown as Content, auswahl],
    "Lege in Gedanken eine Linie durch die Punkte. Ist sie gerade, und wo trifft sie die senkrechte Achse?",
    linear ? "Die Punkte liegen auf einer Geraden. Bei $t = 0$ ist $s$ nicht $0$, sie geht also nicht durch den Ursprung." : "Die Punkte liegen auf einer Geraden durch den Ursprung: $s$ ist proportional zu $t$.");
  if (!koord.place?.length) return [{ ...wahlSchritt, content: [tabelle, ...wahlSchritt.content] }, ...rest];
  const eintragen = schritt("Trage die fehlenden Messpunkte ins Diagramm ein.", [tabelle, koord as unknown as Content],
    "Suche t auf der waagerechten Achse und s auf der senkrechten Achse. Dort liegt der Punkt.",
    erster!.explanation!.split(". ")[0] + ".");
  return [eintragen, wahlSchritt, ...rest];
}

function messreiheBewegung(level: Level, rng: Rng): Gen {
  const v = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
  // Stufe 3 startet immer mit Vorsprung; in Stufe 1 und 2 manchmal (dort mit deutlichem Vorsprung, damit die Gerade klar neben dem Ursprung liegt)
  const linear = level === 3 || rng() < 0.4;
  const s0 = v * pick(rng, level === 3 ? [1, 2, 3] : [2, 3]);
  const aufgabe = messreihe({
    aufgabe: linear
      ? `Ein Wagen rollt auf einer geraden Bahn. Die Uhr wird erst gestartet, als er schon ${deutsch(s0)} m an der Startmarke vorbei ist.`
      : "Die Tabelle zeigt, wie weit ein Wagen auf gerader Bahn nach der Zeit $t$ gekommen ist.",
    stufe: level,
    x: { symbol: "t", name: "Zeit", einheit: "s" },
    y: { symbol: "s", name: "Weg", einheit: "m" },
    xs: [1, 2, 3, 4, 5, 6],
    modell: linear ? "linear" : "proportional",
    params: linear ? [v, s0] : [v],
    rauschen: level === 2 ? 0.06 : 0.02,
    punkteSelbst: level === 3 ? 2 : 0,
    steigung: { einheit: "m/s", symbol: "v" },
    deutung: {
      frage: "Was bedeutet die Steigung?",
      richtig: "Die Steigung ist die Geschwindigkeit des Wagens.",
      falsch: [
        { text: "Die Steigung ist der Weg des Wagens.", grund: "Der Weg steht an der senkrechten Achse. Welche Größe ergibt Weg durch Zeit?" },
        { text: "Die Steigung ist die Zeit, die der Wagen braucht.", grund: "Die Zeit steht an der waagerechten Achse. Welche Größe ergibt Weg durch Zeit?" },
      ],
    },
  }, rng);
  return { intro: aufgabe.intro, steps: kurzerZusammenhang(aufgabe.steps, linear, rng), context: `messreihe ${level}` };
}

/** Lücken am Steigungsdreieck als Zeilen unter das Diagramm (das Feld für Δt läge sonst auf den Zahlen der Zeitachse);
 *  gezeichnet wird nur das Dreieck des gefragten Abschnitts */
function felderUntersBild(st: Gen["steps"][number]): Gen["steps"][number] {
  type Dreieck = { dxLabel?: unknown; dyLabel?: unknown };
  const content = st.content.flatMap((c): Content[] => {
    const slopes = (c as unknown as { slopes?: Dreieck[] }).slopes;
    const gefragt = slopes?.find((d) => typeof d.dxLabel === "object");
    if (!gefragt) return [c];
    const { dxLabel, dyLabel, ...dreieck } = gefragt;
    const zeile = (zeichen: string, luecke: unknown) => ({ t: "text", parts: [`Δ$${zeichen}$ = `, luecke] }) as unknown as Content;
    return [{ ...c, slopes: [dreieck] } as unknown as Content, zeile("t", dxLabel), zeile("s", dyLabel)];
  });
  return { ...st, content };
}

/** mess-steigung: Steigung einer Messgeraden mit dem Steigungsdreieck (Katalog 2.3). Stufe 3: zwei Abschnitte mit verschiedener Geschwindigkeit,
 *  beide steigend (der Weg nimmt nie ab) */
const STEIGEND_ZWEI: Pt[][] = (() => { const out: Pt[][] = []; for (const x1 of [3, 4, 5]) for (const h of [2, 3, 4, 5]) for (const w of [3, 4, 5]) for (const h2 of [1, 2, 3, 4]) if (h2 * x1 !== h * w) out.push([[0, 0], [x1, h], [x1 + w, h + h2]]); return out; })();

function messSteigung(stufe: Level, rng: Rng): Gen {
  const v1 = pick(rng, [2, 3, 4, 5]);
  const t = pick(rng, [10, 20]);
  const a = steigungFlaeche({
    aufgabe: stufe === 3
      ? "Das Diagramm zeigt die Fahrt eines Wagens auf einer Messstrecke. Der Graph hat einen Knick."
      : "Das Diagramm zeigt die Fahrt eines Wagens auf einer Messstrecke.",
    stufe,
    art: "steigung",
    ...(stufe === 3 ? { eigeneFormen: STEIGEND_ZWEI } : {}),
    x: { symbol: "t", name: "Zeit", einheit: "s", schritt: t / 2 },
    y: { symbol: "s", name: "Weg", einheit: "m", schritt: (v1 * t) / 2 },
    ergebnis: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", units: ["m/s", "km/h"] },
    deutung: {
      frage: "Was bedeutet die Steigung der Geraden?",
      richtig: "Die Steigung ist die Geschwindigkeit des Wagens.",
      falsch: [
        { text: "Die Steigung ist der Weg des Wagens.", grund: "Der Weg steht an der senkrechten Achse. Welche Größe ergibt Weg durch Zeit?" },
        { text: "Die Steigung ist die Zeit, die der Wagen braucht.", grund: "Die Zeit steht an der waagerechten Achse. Welche Größe ergibt Weg durch Zeit?" },
      ],
    },
  }, rng);
  if (stufe !== 3) return { intro: a.intro, steps: a.steps, context: `mess-steigung ${stufe}` };
  // Stufe 3: statt der Deutung am Anfang (sie nähme den Knick vorweg) am Ende die beiden Abschnitte vergleichen
  const schneller = a.teile[1]! > a.teile[0]! ? 2 : 1;
  const graph = teile(a.steps[0]!.content).find((c) => c.t === "coord") as unknown as Content;
  const grund = "Vergleiche deine beiden Steigungen: Wo kommt in jeder Sekunde mehr Weg dazu?";
  const vergleich = schritt("In welchem Abschnitt ist der Wagen schneller?",
    [graph, wahl(rng, `im Abschnitt ${schneller}`, [{ text: `im Abschnitt ${3 - schneller}`, grund }, { text: "in beiden gleich schnell", grund }])],
    "Die Steigung ist die Geschwindigkeit. Welcher Teil des Graphen ist steiler?",
    `Im Abschnitt ${schneller} ist die Steigung größer, der Graph ist dort steiler: Der Wagen ist dort schneller.`);
  return { intro: a.intro, steps: [...a.steps.slice(1).map(felderUntersBild), vergleich], context: `mess-steigung ${stufe}` };
}

// ---------------------------------------------------------------------------
// 2.4 t-s- und t-v-Diagramme

/** ts-diagramm-lesen (Katalog): Stufe 1 Weg zu einer Zeit ablesen; Stufe 2 Zeit zu einem Weg und die Pause; Stufe 3 Fahrt mit Rückweg:
 *  Auf der senkrechten Achse steht die Entfernung vom Start (sie nimmt beim Rückweg ab), der zurückgelegte Weg wächst dagegen weiter. */
function tsDiagramm(stufe: Level, rng: Rng): Gen {
  /** Maßstäbe passend zum Fahrzeug: Sekunden und Meter je Kästchen, Tempo in m/s */
  const massstab = (tks: number[], sks: number[]) => ({ tk: pick(rng, tks), sk: pick(rng, sks) });
  const passt = (v: number, min: number, max: number) => v >= min && v <= max;
  const feld = (wert: number, unit: string, label: string, toleranz: number, fehler: { wert: number; frage: string; tag?: string }[] = []) => groesseFeld(wert, unit, label, { abs: toleranz, fehler });
  const koord = (pts: Pt[], X: number, Y: number, tk: number, sk: number, yName: string) => ({
    t: "coord" as const, xMin: 0, xMax: X * tk, xStep: tk, xLabelEvery: tk, yMin: 0, yMax: Y * sk, yStep: sk, yLabelEvery: sk,
    xLabel: "$t$ in s", yLabel: yName, lines: [{ points: pts.map((p): Pt => [p[0]! * tk, p[1]! * sk]) }],
  }) as unknown as Content;
  if (stufe === 1) {
    for (let i = 0; i < 300; i++) {
      const { tk, sk } = massstab([2, 5, 10], [1, 2, 5]);
      const x1 = between(rng, 4, 8), h = between(rng, 3, 7);
      const k = between(rng, 1, x1 - 1);
      if ((h * k) % x1 !== 0 || !passt((h * sk) / (x1 * tk), 0.25, 1)) continue;
      const sWert = (h * k / x1) * sk, tWert = k * tk;
      return {
        intro: [{ t: "text", parts: ["Das t-s-Diagramm zeigt die Fahrt eines Spielzeugautos."] }],
        steps: [schritt(`Welchen Weg hat das Auto nach $t = ${tWert}\\,\\mathsf{s}$ zurückgelegt? Lies im Diagramm ab.`,
          [koord([[0, 0], [x1, h]], x1 + 2, h + 2, tk, sk, "$s$ in m"), feld(sWert, "m", "$s =$", sk / 10, [{ wert: tWert, frage: "Das ist die Zeit. Gehe von dieser Zeit senkrecht nach oben bis zum Graphen und dann waagerecht zur Achse s.", tag: "Zeit statt Weg" }])],
          "Suche die Zeit auf der waagerechten Achse. Gehe senkrecht nach oben bis zum Graphen und dann waagerecht nach links zur senkrechten Achse.",
          `Bei $t = ${tWert}\\,\\mathsf{s}$ zeigt der Graph $s = ${deutsch(sWert)}\\,\\mathsf{m}$.`)],
        context: `ts-lesen 1 ${tk} ${sk} ${x1} ${h} ${k}`,
      };
    }
  }
  if (stufe === 2) {
    for (let i = 0; i < 300; i++) {
      const { tk, sk } = massstab([5, 10], [10, 20, 25, 50]);
      const x1 = between(rng, 3, 6), h = between(rng, 2, 6), w = between(rng, 2, 4);
      const j = between(rng, 1, h - 1);
      if ((x1 * j) % h !== 0 || !passt((h * sk) / (x1 * tk), 3, 8)) continue;
      const sWert = j * sk, tWert = (x1 * j / h) * tk;
      return {
        intro: [{ t: "text", parts: ["Das t-s-Diagramm zeigt die Fahrt eines Radfahrers mit einer Pause."] }],
        steps: [
          schritt(`Nach welcher Zeit hat der Radfahrer $s = ${sWert}\\,\\mathsf{m}$ zurückgelegt?`,
            [koord([[0, 0], [x1, h], [x1 + w, h]], x1 + w + 2, h + 2, tk, sk, "$s$ in m"), feld(tWert, "s", "$t =$", tk / 10, [{ wert: sWert, frage: "Das ist der Weg. Gehe von diesem Weg waagerecht bis zum Graphen und dann senkrecht nach unten zur Zeitachse.", tag: "Weg statt Zeit" }])],
            "Suche den Weg auf der senkrechten Achse. Gehe waagerecht bis zum Graphen und dann senkrecht nach unten zur Zeitachse.",
            `Bei $s = ${sWert}\\,\\mathsf{m}$ zeigt der Graph $t = ${deutsch(tWert)}\\,\\mathsf{s}$.`),
          schritt("Wie lange macht der Radfahrer Pause?",
            [feld(w * tk, "s", "$t_{\\text{Pause}} =$", tk / 10, [{ wert: (x1 + w) * tk, frage: "Das ist die Zeit am Ende der Pause. Wie lange dauert der waagerechte Abschnitt vom Anfang bis zum Ende?", tag: "Endzeit statt Dauer" }])],
            "Woran erkennst du im t-s-Diagramm, dass der Radfahrer steht? Lies Anfang und Ende dieses Abschnitts auf der Zeitachse ab.",
            `Der Graph ist von $t = ${x1 * tk}\\,\\mathsf{s}$ bis $t = ${(x1 + w) * tk}\\,\\mathsf{s}$ waagerecht: Der Weg wächst nicht, der Radfahrer steht.\n$${(x1 + w) * tk}\\,\\mathsf{s} - ${x1 * tk}\\,\\mathsf{s} = ${w * tk}\\,\\mathsf{s}$`),
        ],
        context: `ts-lesen 2 ${tk} ${sk} ${x1} ${h} ${w} ${j}`,
      };
    }
  }
  // Stufe 3: Hin- und Rückweg; senkrechte Achse = Entfernung vom Start
  for (let i = 0; i < 300; i++) {
    const { tk, sk } = massstab([2, 5], [1, 2, 5]);
    const x1 = between(rng, 3, 5), h = between(rng, 3, 6), w = between(rng, 2, 4);
    const k = between(rng, 1, w - 1);
    if ((h * k) % w !== 0 || !passt((h * sk) / (x1 * tk), 0.25, 2) || !passt((h * sk) / (w * tk), 0.25, 2)) continue;
    const dWert = (h - h * k / w) * sk, tWert = (x1 + k) * tk;
    return {
      intro: [{ t: "text", parts: ["Ein Modellauto fährt von der Startlinie geradeaus weg und kehrt dann zur Startlinie zurück. Das Diagramm zeigt seine Entfernung $d$ vom Start."] }],
      steps: [
        schritt(`Wie weit ist das Auto bei $t = ${tWert}\\,\\mathsf{s}$ vom Start entfernt?`,
          [koord([[0, 0], [x1, h], [x1 + w, 0]], x1 + w + 2, h + 2, tk, sk, "$d$ in m"), feld(dWert, "m", "$d =$", sk / 10)],
          "Suche die Zeit auf der waagerechten Achse, gehe senkrecht bis zum Graphen und lies die Entfernung an der senkrechten Achse ab.",
          `Bei $t = ${tWert}\\,\\mathsf{s}$ zeigt der Graph $d = ${deutsch(dWert)}\\,\\mathsf{m}$. Das Auto ist schon auf dem Rückweg.`),
        schritt("Welchen Weg hat das Auto insgesamt zurückgelegt, wenn es wieder am Start ist?",
          [feld(2 * h * sk, "m", "$s =$", 0.01, [
            { wert: h * sk, frage: "Das ist die größte Entfernung vom Start, also nur der Hinweg. Gehört der Rückweg nicht auch zum Weg?", tag: "nur Hinweg" },
            { wert: 0, frage: "Es ist wieder am Start, seine Entfernung ist 0. Gefahren ist es aber trotzdem: Wie weit hin und wie weit zurück?", tag: "Entfernung statt Weg" },
          ])],
          "Die Entfernung vom Start wird beim Rückweg wieder kleiner. Der zurückgelegte Weg wächst aber weiter: Wie weit fährt das Auto hin, wie weit zurück?",
          `Hinweg ${h * sk} m, Rückweg ${h * sk} m:\n$s = ${h * sk}\\,\\mathsf{m} + ${h * sk}\\,\\mathsf{m} = ${2 * h * sk}\\,\\mathsf{m}$\nAm Ende ist die Entfernung vom Start 0 m, der Weg aber ${2 * h * sk} m.`),
      ],
      context: `ts-lesen 3 ${tk} ${sk} ${x1} ${h} ${w} ${k}`,
    };
  }
  throw new Error("ts-diagramm-lesen: kein Graph gefunden");
}

/** ts-tv-gleichfoermig (Katalog): Stufe 1 v ablesen; Stufe 2 Weg als Rechteckfläche; Stufe 3 zum t-v-Diagramm das t-s-Diagramm derselben Bewegung wählen.
 *  Nur gleichförmige Bewegungen (waagerechte Gerade im t-v-Diagramm), wie der Titel sagt. */
const RECHTECKE: Pt[][] = (() => { const out: Pt[][] = []; for (let x1 = 3; x1 <= 8; x1++) for (let h = 2; h <= 6; h++) out.push([[0, h], [x1, h]]); return out; })();

function tvDiagramm(stufe: Level, rng: Rng): Gen {
  const vk = pick(rng, [1, 2, 5]); // m/s je Kästchen
  const tk = pick(rng, [2, 5, 10]); // s je Kästchen
  const tvKoord = (h: number, x1: number): Content => ({
    t: "coord", xMin: 0, xMax: (x1 + 2) * tk, xStep: tk, xLabelEvery: tk, yMin: 0, yMax: (h + 2) * vk, yStep: vk, yLabelEvery: vk,
    xLabel: "$t$ in s", yLabel: "$v$ in m/s", lines: [{ points: [[0, h * vk], [x1 * tk, h * vk]] }],
  }) as unknown as Content;
  if (stufe === 1) {
    const h = between(rng, 2, 6), x1 = between(rng, 4, 8);
    return {
      intro: [{ t: "text", parts: ["Das t-v-Diagramm zeigt die Fahrt eines Wagens mit gleichbleibender Geschwindigkeit."] }],
      steps: [schritt("Wie groß ist die Geschwindigkeit des Wagens? Lies im Diagramm ab.", [tvKoord(h, x1), groesseFeld(h * vk, "m/s", "$v =$", { abs: vk / 10, units: ["m/s", "km/h"], fehler: [{ wert: x1 * tk, frage: "Das ist die Zeit am Ende der Fahrt. Die Geschwindigkeit steht an der senkrechten Achse.", tag: "Zeit statt Geschwindigkeit" }] })],
        "Die Geschwindigkeit steht an der senkrechten Achse. In welcher Höhe verläuft die Gerade?",
        `Die Gerade verläuft waagerecht in der Höhe $v = ${h * vk}\\,\\mathsf{m/s}$: Die Geschwindigkeit bleibt gleich.`)],
      context: `tv 1 ${vk} ${tk} ${h} ${x1}`,
    };
  }
  if (stufe === 2) {
    const a = steigungFlaeche({
      aufgabe: "Das t-v-Diagramm zeigt die Fahrt eines Wagens mit gleichbleibender Geschwindigkeit.",
      stufe: 1, art: "flaeche", eigeneFormen: RECHTECKE,
      x: { symbol: "t", name: "Zeit", einheit: "s", schritt: tk },
      y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: vk },
      ergebnis: { symbol: "s", name: "Weg", einheit: "m", units: ["m", "km"] },
      deutung: {
        frage: "Was bedeutet die Fläche unter der Geraden?",
        richtig: "Die Fläche ist der zurückgelegte Weg.",
        falsch: [
          { text: "Die Fläche ist die Geschwindigkeit.", grund: "Die Geschwindigkeit steht an der senkrechten Achse. Welche Größe ergibt Geschwindigkeit mal Zeit?" },
          { text: "Die Fläche ist die Fahrzeit.", grund: "Die Zeit steht an der waagerechten Achse. Welche Größe ergibt Geschwindigkeit mal Zeit?" },
        ],
      },
    }, rng);
    for (const st of a.steps) st.instruction = st.instruction?.replace("Welche Größe bedeutet ein Kästchen unter dem Graphen?", "Welchen Weg bedeutet ein Kästchen unter dem Graphen?");
    return { intro: a.intro, steps: a.steps, context: `tv 2 ${vk} ${tk}` };
  }
  // Stufe 3: passendes t-s-Diagramm wählen
  const h = between(rng, 2, 5), x1 = between(rng, 4, 6);
  const v = h * vk, T = x1 * tk;
  const sMax = v * T;
  const sk = sMax / 4; // senkrechte Achse in vier Kästchen bis zum Endweg
  const tsKarte = (punkte: Pt[], titel: string): Content => ({
    t: "coord", xMin: 0, xMax: (x1 + 1) * tk, xStep: tk, xLabelEvery: tk, yMin: 0, yMax: sMax * 1.25, yStep: sk, yLabelEvery: sk * 2,
    xLabel: "$t$ in s", yLabel: "$s$ in m", lines: [{ points: punkte }], caption: titel,
  }) as unknown as Content;
  const richtig = tsKarte([[0, 0], [T, sMax]], "");
  const falsch = [
    { bild: tsKarte([[0, sMax / 2], [T, sMax / 2]], ""), grund: "Eine waagerechte Gerade im t-s-Diagramm heißt: Der Weg wächst nicht, der Wagen steht. Fährt er im t-v-Diagramm?", tag: "Stillstand" },
    { bild: tsKarte([[0, 0], [T / 2, sMax], [T, sMax]], ""), grund: "Hier fährt der Wagen erst und steht dann. Im t-v-Diagramm bleibt die Geschwindigkeit die ganze Zeit gleich.", tag: "Pause" },
    { bild: tsKarte([[0, 0], [T, sMax / 2]], ""), grund: `Prüfe den Endweg: Mit $v = ${v}\\,\\mathsf{m/s}$ in $${T}\\,\\mathsf{s}$ kommt der Wagen wie weit?`, tag: "falsche Steigung" },
  ];
  const m = sample(rng, [{ bild: richtig, f: null as null | (typeof falsch)[number] }, ...falsch.map((f) => ({ bild: f.bild, f }))], 4);
  const choice: Content = {
    t: "choice", options: m.map((_, i) => `Bild ${"ABCD"[i]}`), answer: [m.findIndex((x) => x.f === null)], cards: m.map((x) => x.bild),
    mistakes: m.flatMap((x, option) => (x.f ? [{ option, message: x.f.grund, tag: x.f.tag }] : [])),
  } as Content;
  return {
    intro: [{ t: "text", parts: ["Das t-v-Diagramm zeigt die Fahrt eines Wagens."] }, tvKoord(h, x1)],
    steps: [schritt("Welches t-s-Diagramm gehört zur selben Fahrt?", [choice],
      "Was zeigt das t-v-Diagramm über die Geschwindigkeit? Wie weit kommt der Wagen bis zum Ende der Fahrt?",
      `Die Geschwindigkeit bleibt $${v}\\,\\mathsf{m/s}$: Der Weg wächst gleichmäßig, das t-s-Diagramm ist eine Ursprungsgerade.\n$s = v \\cdot t = ${v}\\,\\mathsf{\\tfrac{m}{s}} \\cdot ${T}\\,\\mathsf{s} = ${sMax}\\,\\mathsf{m}$`)],
    context: `tv 3 ${vk} ${tk} ${h} ${x1}`,
  };
}

/** beschl-erkennen (Katalog 2.5): Stufe 1 Tabelle v gegen t; Stufe 2 t-v-Diagramm; Stufe 3 Alltagsvorgang einordnen (ohne Kräfte, die kommen in Kapitel 3) */
type BArt = "zu" | "ab" | "gleich";
const B_TEXT: Record<BArt, string> = { zu: "Die Geschwindigkeit nimmt zu.", ab: "Die Geschwindigkeit nimmt ab.", gleich: "Die Geschwindigkeit bleibt gleich." };
const B_ALLTAG: { wer: string; art: BArt }[] = [
  { wer: "ein Auto beim Anfahren an der grünen Ampel", art: "zu" }, { wer: "ein Auto beim Bremsen vor der roten Ampel", art: "ab" },
  { wer: "ein Auto mit Tempomat auf gerader, ebener Landstraße", art: "gleich" }, { wer: "ein Skateboarder, der einen steilen Weg hinabrollt", art: "zu" },
  { wer: "eine Sprinterin beim Start aus dem Startblock", art: "zu" }, { wer: "ein Zug, der in den Bahnhof einfährt und anhält", art: "ab" },
  { wer: "ein Koffer auf einem gleichmäßig laufenden Gepäckband", art: "gleich" }, { wer: "ein Stein, kurz nachdem man ihn fallen lässt", art: "zu" },
  { wer: "eine Rolltreppe im Kaufhaus", art: "gleich" }, { wer: "ein Schlitten, der im flachen Auslauf ausgleitet", art: "ab" },
  { wer: "eine Rakete in den ersten Sekunden nach dem Abheben", art: "zu" }, { wer: "ein Radfahrer, der auf ebener Straße ohne zu treten ausrollt", art: "ab" },
  { wer: "ein Ball, der senkrecht nach oben geworfen wird, auf dem Weg nach oben", art: "ab" }, { wer: "eine Seilbahngondel bei ruhiger Fahrt auf freier Strecke", art: "gleich" },
  { wer: "ein Flugzeug beim Anrollen auf der Startbahn", art: "zu" }, { wer: "ein Fahrstuhl, der kurz vor dem Stockwerk abbremst", art: "ab" },
  { wer: "ein Fahrrad, das ohne Treten einen steilen Berg hinabrollt", art: "zu" }, { wer: "ein Bus, der an der Haltestelle anhält", art: "ab" },
  { wer: "ein Läufer, der im Ziel ausläuft", art: "ab" }, { wer: "ein Förderband im Supermarkt an der Kasse", art: "gleich" },
  { wer: "ein Motorrad, das an der grünen Ampel losfährt", art: "zu" }, { wer: "ein Schiff, das mit gleichem Tempo geradeaus über den See fährt", art: "gleich" },
];
const B_GRUND = "Stell dir einen Tacho vor: Würde er einen größeren, einen kleineren oder denselben Wert zeigen?";

const B_KURZ: Record<BArt, string> = { zu: "nimmt zu", ab: "nimmt ab", gleich: "bleibt gleich" };
const B_FACH: Record<BArt, string> = { zu: "beschleunigt", ab: "verzögert", gleich: "gleichförmig" };
const artVon = (a: number, b: number): BArt => (b > a ? "zu" : b < a ? "ab" : "gleich");

/** Stufe 3: Geschichte in drei Teilen, v an den vier Grenzen (in Kästchen) */
const GESCHICHTEN: { text: string; v: [number, number, number, number] }[] = [
  { text: "Ein Bus fährt von der Haltestelle los, fährt dann gleich schnell und hält an der nächsten Haltestelle an.", v: [0, 3, 3, 0] },
  { text: "Ein Auto fährt gleich schnell, bremst vor einer Baustelle ab und fährt dort langsamer mit gleichem Tempo weiter.", v: [4, 4, 2, 2] },
  { text: "Ein Motorrad fährt mit gleichem Tempo durch den Ort, gibt am Ortsausgang Gas und fährt dann schneller mit gleichem Tempo weiter.", v: [2, 2, 4, 4] },
  { text: "Eine Radfahrerin rollt bergab und wird dabei schneller, bremst dann bis zum Stehen und wartet an der Ampel.", v: [1, 4, 0, 0] },
  { text: "Ein Zug wartet im Bahnhof, fährt dann an und fährt schließlich mit gleichem Tempo weiter.", v: [0, 0, 3, 3] },
  { text: "Ein Läufer läuft gleich schnell, legt dann einen Endspurt ein und läuft nach dem Ziel langsam aus.", v: [2, 2, 4, 1] },
  { text: "Ein Auto bremst vor der Ampel bis zum Stehen, wartet und fährt wieder an.", v: [3, 0, 0, 3] },
  { text: "Ein Schlitten wird am Hang schneller, gleitet auf dem flachen Stück immer langsamer und steht dann still.", v: [1, 4, 0, 0] },
  { text: "Ein Aufzug steht im Erdgeschoss, fährt an und fährt dann gleichmäßig nach oben.", v: [0, 0, 2, 2] },
  { text: "Ein Skater rollt gleich schnell, fährt dann eine Rampe hinauf und wird langsamer und rollt danach wieder hinab und wird schneller.", v: [3, 3, 1, 4] },
];

const tvBild = (v: readonly number[], extra: Record<string, unknown> = {}): Content => ({
  t: "coord", xMin: 0, xMax: 10, xStep: 1, yMin: 0, yMax: 5, yStep: 1, xLabelEvery: 99, yNumbers: false, xLabel: "$t$", yLabel: "$v$",
  lines: [{ points: v.map((y, i): Pt => [i * 3, y]) }], ...extra,
}) as unknown as Content;

/** Stufe 1: Messwerte oder Alltagsvorgang; Stufe 2: Diagramm Abschnitt für Abschnitt; Stufe 3: zur Geschichte das Diagramm wählen und benennen */
function beschlErkennen(level: Level, rng: Rng): Gen {
  const arten: BArt[] = ["zu", "ab", "gleich"];
  const wahlArt = (art: BArt, grund: string) => wahl(rng, B_TEXT[art], arten.filter((a) => a !== art).map((a) => ({ text: B_TEXT[a], grund })));
  if (level === 1) {
    if (rng() < 0.5) {
      const art = pick(rng, arten);
      const v0 = pick(rng, [2, 4, 6, 10]), dv = pick(rng, [1, 2, 3]);
      const vs = [0, 1, 2, 3].map((i) => (art === "zu" ? v0 + i * dv : art === "ab" ? v0 + (3 - i) * dv : v0 + dv));
      return {
        intro: [{ t: "text", parts: ["Bei einer Fahrt wird jede Sekunde die Geschwindigkeit gemessen."] }, { t: "table", head: [["$t$ in $\\mathsf{s}$"], ["$v$ in $\\mathsf{m/s}$"]], rows: vs.map((v, i) => [[String(i)], [String(v)]]), rowHeads: false }],
        steps: [schritt("Wie ändert sich die Geschwindigkeit?", [wahlArt(art, "Vergleiche die Werte von $v$ von Zeile zu Zeile: Werden sie größer, kleiner, oder bleiben sie gleich?")],
          "Lies die Spalte $v$ von oben nach unten.", `${B_TEXT[art]} ${art === "gleich" ? "Die Bewegung ist gleichförmig." : art === "zu" ? `In jeder Sekunde kommen ${dv} m/s dazu: Die Bewegung ist beschleunigt.` : `In jeder Sekunde werden es ${dv} m/s weniger: Die Bewegung ist verzögert.`}`)],
        context: `beschl-erkennen 1 ${art} ${v0} ${dv}`,
      };
    }
    const f = pick(rng, B_ALLTAG);
    return {
      intro: [{ t: "text", parts: [`Beobachtet wird ${f.wer}.`] }],
      steps: [schritt("Wie ändert sich die Geschwindigkeit?", [wahlArt(f.art, B_GRUND)],
        "Denk an den Vorgang: Wird es schneller, langsamer, oder bleibt das Tempo gleich?",
        `${B_TEXT[f.art]} ${f.art === "gleich" ? "Die Bewegung ist gleichförmig." : f.art === "zu" ? "Die Bewegung ist beschleunigt." : "Die Bewegung ist verzögert: Auch Bremsen ist eine Änderung der Geschwindigkeit."}`)],
      context: `beschl-erkennen 1 ${f.wer}`,
    };
  }
  if (level === 2) {
    // drei Abschnitte, nebeneinander nie dieselbe Art
    const a1 = pick(rng, arten);
    const a2 = pick(rng, arten.filter((a) => a !== a1));
    const a3 = pick(rng, arten.filter((a) => a !== a2));
    const folge = [a1, a2, a3];
    const roh = folge.reduce((v, a) => [...v, v[v.length - 1]! + (a === "zu" ? 1 : a === "ab" ? -1 : 0) * between(rng, 1, 2)], [0]);
    const tief = Math.min(...roh), hebung = between(rng, 1, 2);
    const v = roh.map((x) => x - tief + hebung);
    const koord = {
      t: "coord", xMin: 0, xMax: 10, xStep: 1, xLabelEvery: 3, yMin: 0, yMax: Math.max(...v) + 1, yStep: 1, yLabelEvery: 1,
      xLabel: "$t$ in s", yLabel: "$v$ in m/s", lines: [{ points: v.map((y, i): Pt => [i * 3, y]) }], vlines: [{ x: 3 }, { x: 6 }, { x: 9 }],
    } as unknown as Content;
    const zelle = (a: BArt) => ({
      gap: "select" as const, options: arten.map((x) => B_KURZ[x]), answer: arten.indexOf(a),
      mistakes: arten.flatMap((x, option) => (x === a ? [] : [{ option, message: "Verfolge diesen Abschnitt von links nach rechts: Geht der Graph nach oben, nach unten, oder bleibt er auf gleicher Höhe?" }])),
    });
    return {
      intro: [{ t: "text", parts: ["Das t-v-Diagramm zeigt eine Fahrt in drei Abschnitten."] }, koord],
      steps: [schritt("Wie ändert sich die Geschwindigkeit in jedem Abschnitt?", [{ t: "table", head: [["Abschnitt"], ["Die Geschwindigkeit"]], rows: folge.map((a, i) => [[`von $${3 * i}\\,\\mathsf{s}$ bis $${3 * i + 3}\\,\\mathsf{s}$`], [zelle(a)]]), rowHeads: false }],
        "Auf der senkrechten Achse steht die Geschwindigkeit. Sieh dir jeden Abschnitt einzeln an.",
        folge.map((a, i) => `Abschnitt ${i + 1}: Die Geschwindigkeit ${B_KURZ[a]}, die Bewegung ist ${B_FACH[a]}.`).join(" "))],
      context: `beschl-erkennen 2 ${folge.join(" ")} ${v.join(" ")}`,
    };
  }
  const g = pick(rng, GESCHICHTEN);
  const folge = (v: readonly number[]) => [0, 1, 2].map((i) => artVon(v[i]!, v[i + 1]!));
  const schluessel = (v: readonly number[]) => folge(v).join(" ");
  const andere = new Map(GESCHICHTEN.filter((x) => schluessel(x.v) !== schluessel(g.v)).map((x) => [schluessel(x.v), x.v]));
  const falsch = sample(rng, [...andere.values()], 3);
  const karten = sample(rng, [g.v, ...falsch], 4);
  const richtig = karten.indexOf(g.v);
  const ersterFehler = (v: readonly number[]) => folge(v).findIndex((a, i) => a !== folge(g.v)[i]);
  const ordnung = ["ersten", "zweiten", "dritten"];
  const auswahl = {
    t: "choice", options: karten.map((_, i) => `Bild ${"ABCD"[i]}`), answer: [richtig], cards: karten.map((v) => tvBild(v)),
    mistakes: karten.flatMap((v, option) => (option === richtig ? [] : [{ option, message: `Vergleiche den ${ordnung[ersterFehler(v)]} Teil: Was sagt die Geschichte, und was zeigt der Graph dort?` }])),
  } as unknown as Content;
  // nach einem Teil fragen, in dem sich das Fahrzeug bewegt
  const i = pick(rng, [0, 1, 2].filter((k) => g.v[k]! > 0 || g.v[k + 1]! > 0));
  const art = folge(g.v)[i]!;
  return {
    intro: [{ t: "text", parts: [g.text] }],
    steps: [
      schritt("Welches t-v-Diagramm passt zu dieser Fahrt?", [auswahl],
        "Zerlege die Geschichte in drei Teile: Wird es in jedem Teil schneller, langsamer, oder bleibt das Tempo gleich?",
        `Teil für Teil: Die Geschwindigkeit ${folge(g.v).map((a) => B_KURZ[a]).join(", dann ")}.`),
      schritt(`Wie nennt man die Bewegung im ${ordnung[i]} Teil?`, [wahl(rng, B_FACH[art], arten.filter((a) => a !== art).map((a) => ({ text: B_FACH[a], grund: `Überlege, was „${B_FACH[a]}“ für die Geschwindigkeit bedeutet. Passt das zu diesem Teil?` })))],
        "Was passiert in diesem Teil mit der Geschwindigkeit?", `Die Geschwindigkeit ${B_KURZ[art]}: Die Bewegung ist ${B_FACH[art]}.`),
    ],
    context: `beschl-erkennen 3 ${g.text.slice(0, 40)} ${i}`,
  };
}


// ---------------------------------------------------------------------------
// Blöcke

export const phy8MechanikBlocks: BlockDef[] = [
  block("groesse-wert-einheit", groesseWertEinheit),
  block("groesse-umrechnen", groesseUmrechnen),
  block("groesse-schaetzen", groesseSchaetzen),
  block("groesse-gleichung-umstellen", groesseGleichungUmstellen),
  block("bew-gleichfoermig-erkennen", gleichfoermigErkennen),
  block("bew-geschw-berechnen", geschwBerechnen, WTR),
  block("bew-weg-zeit-berechnen", wegBerechnen, WTR),
  block("bew-zeit-berechnen", zeitBerechnen, WTR),
  block("bew-kmh-ms", kmhMs, WTR),
  block("bew-durchschnitt", durchschnitt, WTR),
  block("bew-begegnung", begegnung, WTR),
  block("mess-ausgleichsgerade", messreiheBewegung, WTR),
  block("mess-steigung", messSteigung, WTR),
  block("ts-diagramm-lesen", tsDiagramm, WTR),
  block("ts-tv-gleichfoermig", tvDiagramm, WTR),
  block("beschl-erkennen", beschlErkennen),
];