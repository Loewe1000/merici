// Physik Jahrgang 8, Kapitel 2 „Bewegung und Masse“ nach KATALOG-JG07-08.md.
// Die Zahlen rechnen die Formate (ggfra, messreihe, steigungFlaeche, rechenformate), nicht der Generator.
// Hausbegriffe: „Geschwindigkeit“, „Masse“, „Kraft“; Taschenrechner ab Stufe 2, wo ein Wert nicht glatt ist.
import type { BlockDef, Content, Level, Pt, Rng } from "../types";
import { zahlGap } from "../physik/formatkit";
import { einheitUmrechnen, schaetzen } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { steigungFlaeche } from "../physik/steigungFlaeche";
import { between, block, deutsch, F, G, groesseFeld, pick, poolAufgabe, rechne, rund, sample, schritt, wahl, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };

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
        "Eine Größe besteht aus Formelzeichen, Zahlenwert und Einheit. Der Zahlenwert sagt, wie viel. Die Einheit sagt, worin gemessen wurde.",
        `${tex}: Formelzeichen $${g.symbol}$ (${g.name}), Zahlenwert $${texZahl(g.wert)}$, Einheit $${texEinheit(g.einheit)}$.`)],
      context: `groesse-wert-einheit 1 ${g.symbol}${g.wert}${g.einheit} ${gesucht}`,
    };
  }
  if (level === 2) {
    const paare = sample(rng, GROESSEN, 3);
    const rechts = paare.map((g) => g.einheit);
    return {
      intro: [{ t: "text", parts: ["Jede Größe hat ein Formelzeichen und eine Einheit.", "Ordne die Einheiten den Formelzeichen zu."] }],
      steps: [schritt("Verbinde jedes Formelzeichen mit seiner Einheit.", [{ t: "match", left: paare.map((g) => `$${g.symbol}$`), right: [...rechts].reverse(), answer: paare.map((g) => [...rechts].reverse().indexOf(g.einheit)), mistakes: paare.flatMap((g, left) => [...rechts].reverse().filter((e) => e !== g.einheit).map((e) => ({ left, right: [...rechts].reverse().indexOf(e), message: `Für welche Größe steht das Formelzeichen $${g.symbol}$, und worin misst man sie?` }))) }], "Nimm eine Größe nach der anderen: Für welche Größe steht das Formelzeichen?", paare.map((g) => `$${g.symbol}$ (${g.name}) in $${g.einheit}$`).join(", "))],
      context: `groesse-wert-einheit 2 ${paare.map((g) => g.symbol).join("")}`,
    };
  }
  // Stufe 3: Angabe ohne oder mit falscher Einheit verbessern
  const f = pick(rng, PROTOKOLL);
  const groesse = EINHEIT_GROESSE[f.einheit]!;
  const nachGroesse = new Map<string, string[]>();
  for (const [e, g] of Object.entries(EINHEIT_GROESSE)) if (g !== groesse) nachGroesse.set(g, [...(nachGroesse.get(g) ?? []), e]);
  const falscheEinheiten = sample(rng, [...nachGroesse.values()], 3).map((liste) => pick(rng, liste));
  return {
    intro: [{ t: "text", parts: [`In einem Protokoll steht ein Fehler: „${f.falsch}“`] }],
    steps: [schritt("Welche Einheit muss in diesem Satz stehen?", [wahl(rng, f.einheit, falscheEinheiten.map((e) => ({ text: e, grund: `${e} ist eine Einheit ${EINHEIT_DER[EINHEIT_GROESSE[e]!]}. Um welche Größe geht es in dem Satz?` })))],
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
    // zwei Umrechnungen derselben Größe in beide Richtungen
    const zurueck = UMRECHNEN[2].find((x) => x.von === u.nach && x.nach === u.von)!;
    const b = { stufe: level, wert: pick(rng, zurueck.werte), von: zurueck.von, nach: zurueck.nach, symbol: zurueck.symbol };
    const A = einheitUmrechnen(spec, rng), B = einheitUmrechnen(b, rng);
    return { intro: A.intro, steps: [...A.steps, ...B.steps], context: `umrechnen 2 ${u.von}${u.nach}${spec.wert} ${b.von}${b.nach}${b.wert}` };
  }
  const A = einheitUmrechnen(spec, rng);
  return { intro: A.intro, steps: A.steps, context: `umrechnen ${level} ${u.von}${u.nach}${spec.wert}` };
}

/** Schätzen: antwort ist der Satz mit dem Richtwert (Lösungsweg), bezug ein Vergleichswert, den man kennt */
const SCHAETZEN = [
  { frage: "Wie lang ist ein Klassenraum ungefähr?", wert: 8, einheit: "m", antwort: "Ein Klassenraum ist etwa 8 m lang.", bezug: [{ name: "Schreibtisch", wert: 1.5, einheit: "m" }] },
  { frage: "Welche Masse hat ein gepackter Schulrucksack ungefähr?", wert: 5, einheit: "kg", antwort: "Ein gepackter Schulrucksack hat etwa 5 kg.", bezug: [{ name: "Buch", wert: 1, einheit: "kg" }] },
  { frage: "Wie hoch ist eine Zimmertür ungefähr?", wert: 2, einheit: "m", antwort: "Eine Zimmertür ist etwa 2 m hoch.", bezug: [{ name: "Erwachsener Mensch", wert: 1.75, einheit: "m" }] },
  { frage: "Wie breit ist ein Schulheft ungefähr?", wert: 21, einheit: "cm", antwort: "Ein Heft im DIN-A4-Format ist 21 cm breit.", bezug: [{ name: "Langes Lineal", wert: 30, einheit: "cm" }] },
  { frage: "Wie lang ist ein Fußballfeld ungefähr?", wert: 100, einheit: "m", antwort: "Ein Fußballfeld ist etwa 100 m lang.", bezug: [{ name: "Klassenraum", wert: 8, einheit: "m" }] },
  { frage: "Wie breit ist ein Daumennagel ungefähr?", wert: 1, einheit: "cm", antwort: "Ein Daumennagel ist etwa 1 cm breit.", bezug: [{ name: "Kästchen im Matheheft", wert: 0.5, einheit: "cm" }] },
  { frage: "Welche Masse hat eine Tafel Schokolade?", wert: 100, einheit: "g", antwort: "Eine Tafel Schokolade hat meist 100 g.", bezug: [{ name: "Packung Mehl", wert: 1000, einheit: "g" }] },
  { frage: "Welche Masse hat ein Apfel ungefähr?", wert: 150, einheit: "g", antwort: "Ein Apfel hat etwa 150 g.", bezug: [{ name: "Hühnerei", wert: 60, einheit: "g" }] },
  { frage: "Welche Masse hat ein Auto ungefähr?", wert: 1500, einheit: "kg", antwort: "Ein Auto hat etwa 1500 kg, also 1,5 t.", bezug: [{ name: "Fahrrad", wert: 15, einheit: "kg" }] },
  { frage: "Welche Masse hat eine Hauskatze ungefähr?", wert: 4, einheit: "kg", antwort: "Eine Hauskatze hat etwa 4 kg.", bezug: [{ name: "Milchtüte (1 Liter)", wert: 1, einheit: "kg" }] },
  { frage: "Wie lange dauert gründliches Zähneputzen?", wert: 3, einheit: "min", antwort: "Gründliches Zähneputzen dauert etwa 3 min.", bezug: [{ name: "Lied im Radio", wert: 3.5, einheit: "min" }] },
  { frage: "Wie lange dauert ein Wimpernschlag ungefähr?", wert: 0.1, einheit: "s", antwort: "Ein Wimpernschlag dauert etwa 0,1 s.", bezug: [{ name: "Sekundentakt der Uhr", wert: 1, einheit: "s" }] },
  { frage: "Wie schnell fährt ein Fahrrad in der Stadt ungefähr?", wert: 18, einheit: "km/h", antwort: "Mit dem Fahrrad fährt man in der Stadt etwa 18 km/h.", bezug: [{ name: "Fußgänger", wert: 5, einheit: "km/h" }] },
  { frage: "Wie schnell geht ein Mensch beim normalen Gehen?", wert: 5, einheit: "km/h", antwort: "Beim Gehen schafft man etwa 5 km in einer Stunde, also 5 km/h.", bezug: [{ name: "Jogger", wert: 10, einheit: "km/h" }] },
  { frage: "Wie lange dauert eine Unterrichtsstunde?", wert: 45, einheit: "min", antwort: "Eine Unterrichtsstunde dauert 45 min.", bezug: [{ name: "Pause", wert: 15, einheit: "min" }] },
  { frage: "Wie hoch ist ein Haus mit drei Stockwerken ungefähr?", wert: 10, einheit: "m", antwort: "Ein Stockwerk ist etwa 3 m hoch, drei Stockwerke etwa 10 m.", bezug: [{ name: "Zimmertür", wert: 2, einheit: "m" }] },
  { frage: "Wie lang ist ein Bleistift ungefähr?", wert: 17, einheit: "cm", antwort: "Ein neuer Bleistift ist etwa 17 cm lang.", bezug: [{ name: "Langes Lineal", wert: 30, einheit: "cm" }] },
  { frage: "Welche Masse hat ein Handy ungefähr?", wert: 200, einheit: "g", antwort: "Ein Handy hat etwa 200 g.", bezug: [{ name: "Tafel Schokolade", wert: 100, einheit: "g" }] },
  { frage: "Wie hoch ist ein Tisch im Klassenraum ungefähr?", wert: 75, einheit: "cm", antwort: "Ein Tisch ist etwa 75 cm hoch.", bezug: [{ name: "Langes Lineal", wert: 30, einheit: "cm" }] },
  { frage: "Wie lange braucht man zu Fuß für 1 km ungefähr?", wert: 12, einheit: "min", antwort: "Für 1 km braucht man zu Fuß etwa 12 min.", bezug: [{ name: "Unterrichtsstunde", wert: 45, einheit: "min" }] },
  { frage: "Wie schnell fährt ein Auto in der Stadt ungefähr?", wert: 50, einheit: "km/h", antwort: "In der Stadt fährt ein Auto meist bis 50 km/h.", bezug: [{ name: "Fahrrad", wert: 18, einheit: "km/h" }] },
  { frage: "Welche Masse hat ein Fahrrad ungefähr?", wert: 15, einheit: "kg", antwort: "Ein Fahrrad hat etwa 15 kg.", bezug: [{ name: "Schulrucksack", wert: 5, einheit: "kg" }] },
  { frage: "Wie lang ist ein Bus ungefähr?", wert: 12, einheit: "m", antwort: "Ein Linienbus ist etwa 12 m lang.", bezug: [{ name: "Auto", wert: 4.5, einheit: "m" }] },
  // eindeutige Größenordnungen (nahe an einer Zehnerpotenz), damit Stufe 1 genug Aufgaben hat
  { frage: "Welche Masse hat eine Büroklammer ungefähr?", wert: 1, einheit: "g", antwort: "Eine Büroklammer hat etwa 1 g.", bezug: [{ name: "Tafel Schokolade", wert: 100, einheit: "g" }] },
  { frage: "Welche Masse hat ein Liter Wasser?", wert: 1, einheit: "kg", antwort: "Ein Liter Wasser hat eine Masse von 1 kg.", bezug: [{ name: "Packung Mehl", wert: 1, einheit: "kg" }] },
  { frage: "Wie hoch ist ein Hochhaus mit 30 Stockwerken ungefähr?", wert: 100, einheit: "m", antwort: "30 Stockwerke mit je etwa 3 m sind rund 100 m.", bezug: [{ name: "Haus mit drei Stockwerken", wert: 10, einheit: "m" }] },
  { frage: "Wie lange dauert ein Fußballspiel ohne Pause?", wert: 90, einheit: "min", antwort: "Ein Fußballspiel dauert 2 mal 45 min, also 90 min.", bezug: [{ name: "Unterrichtsstunde", wert: 45, einheit: "min" }] },
  { frage: "Wie lange dauert ein Herzschlag in Ruhe ungefähr?", wert: 1, einheit: "s", antwort: "In Ruhe schlägt das Herz etwa einmal pro Sekunde.", bezug: [{ name: "Wimpernschlag", wert: 0.1, einheit: "s" }] },
  { frage: "Wie schnell fliegt ein Passagierflugzeug ungefähr?", wert: 900, einheit: "km/h", antwort: "Ein Passagierflugzeug fliegt etwa 900 km/h.", bezug: [{ name: "Auto auf der Autobahn", wert: 120, einheit: "km/h" }] },
  { frage: "Wie lang ist ein Schritt eines Erwachsenen ungefähr?", wert: 0.8, einheit: "m", antwort: "Ein Schritt ist etwa 0,8 m lang.", bezug: [{ name: "Zimmertür", wert: 2, einheit: "m" }] },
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
  return { intro: a.intro, steps: a.steps, context: `schaetzen ${level} ${fall.frage}` };
}

/** Gleichungen umstellen: Produkt (Stufe 1), Quotient mit Einheit (Stufe 2), drei Größen mit Einheitenprobe (Stufe 3) */
interface Umstellung {
  /** Gleichung als TeX */ gleichung: string;
  /** gesuchte Größe als TeX */ nach: string;
  /** richtige Umstellung als TeX (ohne „nach =“) */ richtig: string;
  /** typische Fehler als TeX */ falsch: { tex: string; grund: string }[];
}
const KEHR = "Setze zur Probe einfache Zahlen ein: Stimmt die Gleichung dann noch?";
const PRODUKT: Umstellung[] = [
  { gleichung: "s = v \\cdot t", nach: "t", richtig: "\\frac{s}{v}", falsch: [{ tex: "s \\cdot v", grund: "Mit $v$ malnehmen macht $v$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{v}{s}", grund: KEHR }, { tex: "s - v", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
  { gleichung: "s = v \\cdot t", nach: "v", richtig: "\\frac{s}{t}", falsch: [{ tex: "s \\cdot t", grund: "Mit $t$ malnehmen macht $t$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{t}{s}", grund: KEHR }, { tex: "s - t", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
  { gleichung: "F = D \\cdot s", nach: "s", richtig: "\\frac{F}{D}", falsch: [{ tex: "F \\cdot D", grund: "Mit $D$ malnehmen macht $D$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{D}{F}", grund: KEHR }, { tex: "F - D", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
  { gleichung: "F = D \\cdot s", nach: "D", richtig: "\\frac{F}{s}", falsch: [{ tex: "F \\cdot s", grund: "Mit $s$ malnehmen macht $s$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{s}{F}", grund: KEHR }, { tex: "F - s", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
  { gleichung: "F_G = m \\cdot g", nach: "m", richtig: "\\frac{F_G}{g}", falsch: [{ tex: "F_G \\cdot g", grund: "Mit $g$ malnehmen macht $g$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{g}{F_G}", grund: KEHR }, { tex: "F_G - g", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
  { gleichung: "F_G = m \\cdot g", nach: "g", richtig: "\\frac{F_G}{m}", falsch: [{ tex: "F_G \\cdot m", grund: "Mit $m$ malnehmen macht $m$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{m}{F_G}", grund: KEHR }, { tex: "F_G - m", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
  { gleichung: "m = n \\cdot m_1", nach: "n", richtig: "\\frac{m}{m_1}", falsch: [{ tex: "m \\cdot m_1", grund: "Mit $m_1$ malnehmen macht $m_1$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{m_1}{m}", grund: KEHR }, { tex: "m - m_1", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
  { gleichung: "m = n \\cdot m_1", nach: "m_1", richtig: "\\frac{m}{n}", falsch: [{ tex: "m \\cdot n", grund: "Mit $n$ malnehmen macht $n$ nicht weg. Was hebt das Malnehmen auf?" }, { tex: "\\frac{n}{m}", grund: KEHR }, { tex: "m - n", grund: "Ein Produkt löst man nicht durch Abziehen auf. Was hebt das Malnehmen auf?" }] },
];
const QUOTIENT: (Umstellung & { rechnen: { text: string; symbol: string; wert: number; einheit: string; weg: string } })[] = [
  { gleichung: "v = \\frac{s}{t}", nach: "s", richtig: "v \\cdot t", falsch: [{ tex: "\\frac{v}{t}", grund: "Durch $t$ teilen macht $t$ nicht weg. Was hebt das Teilen auf?" }, { tex: "\\frac{t}{v}", grund: KEHR }, { tex: "v + t", grund: "Einen Bruch löst man nicht durch Addieren auf. Was hebt das Teilen auf?" }],
    rechnen: { text: "Ein Radfahrer fährt 120 s lang mit $v = 5\\,\\mathsf{m/s}$. Welchen Weg legt er zurück?", symbol: "s", wert: 600, einheit: "m", weg: "$s = v \\cdot t = 5\\,\\mathsf{\\tfrac{m}{s}} \\cdot 120\\,\\mathsf{s} = 600\\,\\mathsf{m}$" } },
  { gleichung: "v = \\frac{s}{t}", nach: "t", richtig: "\\frac{s}{v}", falsch: [{ tex: "s \\cdot v", grund: "Probe mit Zahlen: Bei $s = 100\\,\\mathsf{m}$ und $v = 10\\,\\mathsf{m/s}$ müsste die Zeit 10 s sein. Kommt das heraus?" }, { tex: "\\frac{v}{s}", grund: KEHR }, { tex: "s - v", grund: "Einen Bruch löst man nicht durch Abziehen auf. Bringe zuerst $t$ aus dem Nenner." }],
    rechnen: { text: "Ein Zug fährt mit $v = 25\\,\\mathsf{m/s}$ eine Strecke von $s = 1000\\,\\mathsf{m}$. Wie lange braucht er?", symbol: "t", wert: 40, einheit: "s", weg: "$t = \\frac{s}{v} = \\frac{1000\\,\\mathsf{m}}{25\\,\\mathsf{m/s}} = 40\\,\\mathsf{s}$" } },
  { gleichung: "D = \\frac{F}{s}", nach: "F", richtig: "D \\cdot s", falsch: [{ tex: "\\frac{D}{s}", grund: "Durch $s$ teilen macht $s$ nicht weg. Was hebt das Teilen auf?" }, { tex: "\\frac{s}{D}", grund: KEHR }, { tex: "D + s", grund: "Einen Bruch löst man nicht durch Addieren auf. Was hebt das Teilen auf?" }],
    rechnen: { text: "Eine Feder mit $D = 20\\,\\mathsf{N/m}$ wird um $s = 0{,}15\\,\\mathsf{m}$ gedehnt. Wie groß ist die Kraft?", symbol: "F", wert: 3, einheit: "N", weg: "$F = D \\cdot s = 20\\,\\mathsf{\\tfrac{N}{m}} \\cdot 0{,}15\\,\\mathsf{m} = 3\\,\\mathsf{N}$" } },
  { gleichung: "D = \\frac{F}{s}", nach: "s", richtig: "\\frac{F}{D}", falsch: [{ tex: "F \\cdot D", grund: "Probe mit Zahlen: Bei $F = 10\\,\\mathsf{N}$ und $D = 100\\,\\mathsf{N/m}$ müsste die Dehnung 0,1 m sein. Kommt das heraus?" }, { tex: "\\frac{D}{F}", grund: KEHR }, { tex: "F - D", grund: "Einen Bruch löst man nicht durch Abziehen auf. Bringe zuerst $s$ aus dem Nenner." }],
    rechnen: { text: "Eine Feder mit $D = 50\\,\\mathsf{N/m}$ wird mit $F = 4\\,\\mathsf{N}$ gezogen. Wie weit dehnt sie sich?", symbol: "s", wert: 0.08, einheit: "m", weg: "$s = \\frac{F}{D} = \\frac{4\\,\\mathsf{N}}{50\\,\\mathsf{N/m}} = 0{,}08\\,\\mathsf{m}$" } },
];
/** Zahlen zur Quotientengleichung je Fall gewürfelt (gleiche Reihenfolge wie QUOTIENT) */
function quotientZahlen(i: number, rng: Rng): { text: string; symbol: string; wert: number; einheit: string; weg: string } {
  const z = (n: number) => deutsch(n).replace(",", "{,}");
  if (i === 0) {
    const v = pick(rng, [2, 4, 5, 8, 10]), t = pick(rng, [30, 60, 90, 120]);
    return { text: `Ein Radfahrer fährt ${t} s lang mit $v = ${v}\\,\\mathsf{m/s}$. Welchen Weg legt er zurück?`, symbol: "s", wert: v * t, einheit: "m", weg: `$s = v \\cdot t = ${v}\\,\\mathsf{\\tfrac{m}{s}} \\cdot ${t}\\,\\mathsf{s} = ${v * t}\\,\\mathsf{m}$` };
  }
  if (i === 1) {
    const v = pick(rng, [5, 10, 20, 25]), sw = pick(rng, [100, 200, 500, 1000]);
    return { text: `Ein Zug fährt mit $v = ${v}\\,\\mathsf{m/s}$ eine Strecke von $s = ${sw}\\,\\mathsf{m}$. Wie lange braucht er?`, symbol: "t", wert: sw / v, einheit: "s", weg: `$t = \\frac{s}{v} = \\frac{${sw}\\,\\mathsf{m}}{${v}\\,\\mathsf{m/s}} = ${z(sw / v)}\\,\\mathsf{s}$` };
  }
  if (i === 2) {
    const D = pick(rng, [20, 40, 50, 100]), sw = pick(rng, [0.05, 0.1, 0.15, 0.2]);
    const F = Math.round(D * sw * 100) / 100;
    return { text: `Eine Feder mit $D = ${D}\\,\\mathsf{N/m}$ wird um $s = ${z(sw)}\\,\\mathsf{m}$ gedehnt. Wie groß ist die Kraft?`, symbol: "F", wert: F, einheit: "N", weg: `$F = D \\cdot s = ${D}\\,\\mathsf{\\tfrac{N}{m}} \\cdot ${z(sw)}\\,\\mathsf{m} = ${z(F)}\\,\\mathsf{N}$` };
  }
  const D = pick(rng, [20, 40, 50, 100]), F = pick(rng, [2, 4, 5, 10]);
  const sw = Math.round((F / D) * 1000) / 1000;
  return { text: `Eine Feder mit $D = ${D}\\,\\mathsf{N/m}$ wird mit $F = ${F}\\,\\mathsf{N}$ gezogen. Wie weit dehnt sie sich?`, symbol: "s", wert: sw, einheit: "m", weg: `$s = \\frac{F}{D} = \\frac{${F}\\,\\mathsf{N}}{${D}\\,\\mathsf{N/m}} = ${z(sw)}\\,\\mathsf{m}$` };
}

/** Einheitenprobe: welche Einheit ergibt die umgestellte Gleichung? */
const PROBE: { umstellung: Umstellung; einsetzen: string; richtig: string; falsch: string[] }[] = [
  { umstellung: PRODUKT[0]!, einsetzen: "$s$ in $\\mathsf{m}$ und $v$ in $\\mathsf{m/s}$", richtig: "$\\mathsf{s}$", falsch: ["$\\mathsf{m}$", "$\\mathsf{m \\cdot s}$", "$\\mathsf{m/s^2}$"] },
  { umstellung: PRODUKT[1]!, einsetzen: "$s$ in $\\mathsf{m}$ und $t$ in $\\mathsf{s}$", richtig: "$\\mathsf{m/s}$", falsch: ["$\\mathsf{m \\cdot s}$", "$\\mathsf{s/m}$", "$\\mathsf{m}$"] },
  { umstellung: PRODUKT[2]!, einsetzen: "$F$ in $\\mathsf{N}$ und $D$ in $\\mathsf{N/m}$", richtig: "$\\mathsf{m}$", falsch: ["$\\mathsf{N}$", "$\\mathsf{N^2/m}$", "$\\mathsf{1/m}$"] },
  { umstellung: PRODUKT[3]!, einsetzen: "$F$ in $\\mathsf{N}$ und $s$ in $\\mathsf{m}$", richtig: "$\\mathsf{N/m}$", falsch: ["$\\mathsf{N \\cdot m}$", "$\\mathsf{m/N}$", "$\\mathsf{N}$"] },
  { umstellung: PRODUKT[4]!, einsetzen: "$F_G$ in $\\mathsf{N}$ und $g$ in $\\mathsf{N/kg}$", richtig: "$\\mathsf{kg}$", falsch: ["$\\mathsf{N}$", "$\\mathsf{N^2/kg}$", "$\\mathsf{1/kg}$"] },
  { umstellung: PRODUKT[5]!, einsetzen: "$F_G$ in $\\mathsf{N}$ und $m$ in $\\mathsf{kg}$", richtig: "$\\mathsf{N/kg}$", falsch: ["$\\mathsf{N \\cdot kg}$", "$\\mathsf{kg/N}$", "$\\mathsf{N}$"] },
  { umstellung: PRODUKT[7]!, einsetzen: "$m$ in $\\mathsf{g}$ und $n$ ohne Einheit", richtig: "$\\mathsf{g}$", falsch: ["$\\mathsf{1/g}$", "$\\mathsf{g^2}$", "keine Einheit"] },
];

const umstellWahl = (rng: Rng, u: Umstellung) => wahl(rng, `$${u.nach} = ${u.richtig}$`, u.falsch.map((f) => ({ text: `$${u.nach} = ${f.tex}$`, grund: f.grund })));

function groesseGleichungUmstellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const zwei = sample(rng, PRODUKT, 2);
    return {
      intro: [{ t: "text", parts: ["Stelle die Gleichungen nach der gesuchten Größe um."] }],
      steps: zwei.map((u) => schritt(`Stelle $${u.gleichung}$ nach $${u.nach}$ um.`, [umstellWahl(rng, u)],
        `Auf der rechten Seite wird $${u.nach}$ mit einer anderen Größe malgenommen. Was musst du auf beiden Seiten tun, damit $${u.nach}$ allein steht?`,
        `Beide Seiten durch den anderen Faktor teilen:\n$${u.nach} = ${u.richtig}$`)),
      context: `umstellen 1 ${zwei.map((u) => `${u.gleichung} ${u.nach}`).join("|")}`,
    };
  }
  if (level === 2) {
    const u = pick(rng, QUOTIENT);
    const r = quotientZahlen(QUOTIENT.indexOf(u), rng);
    return {
      intro: [{ t: "text", parts: [`Die Gleichung $${u.gleichung}$ soll nach $${u.nach}$ umgestellt werden.`] }],
      steps: [
        schritt("Wähle die richtig umgestellte Gleichung.", [umstellWahl(rng, u)],
          "Steht die gesuchte Größe im Zähler oder im Nenner? Was hebt das Teilen auf?", `$${u.nach} = ${u.richtig}$`),
        schritt(`${r.text} Rechne mit Einheiten.`, [groesseFeld(r.wert, r.einheit, `$${r.symbol} =$`)],
          "Setze die Werte mit ihren Einheiten in die umgestellte Gleichung ein.", r.weg),
      ],
      context: `umstellen 2 ${u.gleichung} ${u.nach} ${r.wert}`,
    };
  }
  const [p, p2] = sample(rng, PROBE, 2) as [(typeof PROBE)[number], (typeof PROBE)[number]];
  const u = p.umstellung;
  return {
    intro: [{ t: "text", parts: [`Die Gleichung $${u.gleichung}$ soll nach $${u.nach}$ umgestellt werden.`] }],
    steps: [
      schritt("Wähle die richtig umgestellte Gleichung.", [umstellWahl(rng, u)],
        `Was musst du auf beiden Seiten tun, damit $${u.nach}$ allein steht?`, `$${u.nach} = ${u.richtig}$`),
      schritt(`Einheitenprobe: Du setzt ${p.einsetzen} ein. Welche Einheit kommt für $${u.nach}$ heraus?`,
        [wahl(rng, p.richtig, p.falsch.map((f) => ({ text: f, grund: "Setze nur die Einheiten in die umgestellte Gleichung ein und kürze: Was bleibt übrig?" })))],
        "Rechne nur mit den Einheiten: Gleiche Einheiten in Zähler und Nenner kürzen sich.", `Die Einheiten gekürzt ergeben ${p.richtig}. Das passt zur Größe $${u.nach}$: Die Umstellung stimmt.`),
      schritt(`Noch eine Einheitenprobe: $${p2.umstellung.nach} = ${p2.umstellung.richtig}$. Du setzt ${p2.einsetzen} ein. Welche Einheit kommt heraus?`,
        [wahl(rng, p2.richtig, p2.falsch.map((f) => ({ text: f, grund: "Setze nur die Einheiten ein und kürze: Was bleibt übrig?" })))],
        "Rechne nur mit den Einheiten: Gleiche Einheiten in Zähler und Nenner kürzen sich.", `Die Einheiten gekürzt ergeben ${p2.richtig}.`),
    ],
    context: `umstellen 3 ${u.gleichung} ${u.nach} | ${p2.umstellung.gleichung} ${p2.umstellung.nach}`,
  };
}

// ---------------------------------------------------------------------------
// 2.2 Gleichförmige Bewegung


function gleichfoermigErkennen(level: Level, rng: Rng): Gen {
  const zeit = pick(rng, [2, 4, 5, 10]);
  const weg = zeit * between(rng, 3, 12);
  if (level === 1) {
    const b = weg + 5, c = weg + 8;
    return {
      intro: [{ t: "text", parts: [`Drei Fahrzeuge fahren geradeaus. Gemessen wird der Weg nach ${zeit} s, ${2 * zeit} s und ${3 * zeit} s.`] }],
      steps: [schritt("Welches Fahrzeug bewegt sich gleichförmig?", [wahl(rng,
        `Wege: ${deutsch(weg)} m, ${deutsch(2 * weg)} m, ${deutsch(3 * weg)} m`,
        [
          { text: `Wege: ${deutsch(weg)} m, ${deutsch(2 * weg + 5)} m, ${deutsch(3 * weg + 15)} m`, grund: "Rechne den Zuwachs von Messung zu Messung aus: Ist er jedes Mal gleich?" },
          { text: `Wege: ${deutsch(weg)} m, ${deutsch(b)} m, ${deutsch(c)} m`, grund: "Rechne den Zuwachs von Messung zu Messung aus: Ist er jedes Mal gleich?" },
        ],
      )], "Bei gleichförmiger Bewegung wächst der Weg in gleichen Zeiten um gleich viel.", `Gleichförmig bedeutet: gleiche Wege in gleichen Zeiten. Hier kommen alle ${zeit} s genau ${deutsch(weg)} m dazu.`)],
      context: `gleichfoermig 1 ${zeit}${weg}`,
    };
  }
  if (level === 2) {
    return {
      intro: [{ t: "text", parts: ["Die Tabelle zeigt Messwerte eines Wagens."] }],
      steps: [
        schritt("Ergänze die fehlenden Wege.", [{ t: "table", head: [["t in s"], ["s in m"]], rows: [[[`${zeit}`], [`${deutsch(weg)}`]], [[`${2 * zeit}`], [zahlGap(2 * weg)]], [[`${3 * zeit}`], [zahlGap(3 * weg)]]], rowHeads: false }], "Der Weg wächst in gleichen Zeitabständen um den gleichen Betrag.", `Nach ${3 * zeit} s sind es ${deutsch(3 * weg)} m.`),
        schritt("Welche Aussage beschreibt die Bewegung?", [wahl(rng, "Der Wagen bewegt sich gleichförmig, weil der Weg gleichmäßig wächst.", [
          { text: "Der Wagen bewegt sich beschleunigt, weil der Weg immer größer wird.", grund: "Der Weg wird größer, aber um wie viel in jedem Zeitabschnitt?" },
          { text: "Der Wagen steht, weil die Zeitabstände gleich bleiben.", grund: "Der Weg ändert sich von Zeile zu Zeile. Steht der Wagen dann?" },
        ])], "Bilde den Quotienten aus Weg und Zeit.", "Gleiche Wege in gleichen Zeiten bedeuten konstante Geschwindigkeit.")],
      context: `gleichfoermig 2 ${zeit}${weg}`,
    };
  }
  // Stufe 3 (Katalog): Alltagsbewegung einordnen und begründen; nur Bewegungen ohne Diagramme (die kommen in 2.4)
  const TEMPO = "Ändert sich das Tempo, oder bleibt es gleich?";
  return poolAufgabe([
    { frage: "Welche Bewegung ist ungefähr gleichförmig?", richtig: "Eine Rolltreppe, die gleichmäßig nach oben fährt.", falsch: [
      { text: "Ein Zug, der gerade aus dem Bahnhof anfährt.", grund: "Beim Anfahren wird der Zug schneller. Bleibt sein Tempo gleich?" },
      { text: "Ein Ball, der vom Tisch auf den Boden fällt.", grund: "Beim Fallen wird der Ball immer schneller. Bleibt sein Tempo gleich?" },
      { text: "Ein Fahrrad, das an der Ampel abbremst.", grund: "Beim Bremsen wird das Fahrrad langsamer. Bleibt sein Tempo gleich?" },
    ], hint: TEMPO, erklaerung: "Gleichförmig ist eine Bewegung mit gleichbleibender Geschwindigkeit: gleiche Wege in gleichen Zeiten. Die Rolltreppe fährt immer gleich schnell." },
    { frage: "Welcher Gegenstand bewegt sich ungefähr gleichförmig?", richtig: "Ein Koffer auf einem gleichmäßig laufenden Gepäckband.", falsch: [
      { text: "Ein Apfel, der vom Baum auf die Wiese fällt.", grund: "Beim Fallen wird der Apfel immer schneller. Bleibt sein Tempo gleich?" },
      { text: "Ein Auto, das zum Überholen Gas gibt.", grund: "Beim Gasgeben wird das Auto schneller. Bleibt sein Tempo gleich?" },
      { text: "Eine Schaukel, die hin und her schwingt.", grund: "Die Schaukel wird schneller und wieder langsamer. Bleibt ihr Tempo gleich?" },
    ], hint: TEMPO, erklaerung: "Das Gepäckband läuft gleichmäßig: Der Koffer legt in gleichen Zeiten gleiche Wege zurück." },
    { frage: "Ein Auto fährt mit Tempomat auf einer geraden, ebenen Autobahn. Wie bewegt es sich?", richtig: "gleichförmig, denn das Tempo bleibt gleich", falsch: [
      { text: "beschleunigt, denn es fährt sehr schnell", grund: "Schnell fahren heißt nicht schneller werden. Ändert sich das Tempo?" },
      { text: "verzögert, denn der Tempomat bremst es", grund: "Der Tempomat hält das Tempo fest. Wird das Auto langsamer?" },
    ], hint: TEMPO, erklaerung: "Der Tempomat hält die Geschwindigkeit fest: Die Bewegung ist gleichförmig." },
    { frage: "Eine Seilbahngondel fährt auf freier Strecke mit gleichbleibendem Tempo bergauf. Wie bewegt sie sich?", richtig: "gleichförmig, denn das Tempo bleibt gleich", falsch: [
      { text: "beschleunigt, denn es geht bergauf", grund: "Bergauf heißt nicht schneller werden. Ändert sich das Tempo der Gondel?" },
      { text: "beschleunigt, denn das Seil zieht sie", grund: "Das Seil zieht auch bei gleichem Tempo. Ändert sich das Tempo der Gondel?" },
    ], hint: TEMPO, erklaerung: "Gleichbleibendes Tempo heißt gleichförmig, auch wenn es bergauf geht." },
    { frage: "Ein Läufer schafft in jeder Minute genau 200 m. Wie bewegt er sich?", richtig: "gleichförmig, denn in gleichen Zeiten schafft er gleiche Wege", falsch: [
      { text: "beschleunigt, denn sein Weg wird immer länger", grund: "Der Weg wird länger, aber in jeder Minute um gleich viel. Ändert sich das Tempo?" },
      { text: "verzögert, denn er wird mit der Zeit müde", grund: "Davon steht nichts im Text: Er schafft in jeder Minute genau 200 m." },
    ], hint: "Vergleiche die Wege in jeder Minute.", erklaerung: "Gleiche Wege in gleichen Zeiten: Die Bewegung ist gleichförmig." },
    { frage: "Ein Flugzeug fliegt auf Reiseflughöhe mit 850 km/h geradeaus. Wie bewegt es sich?", richtig: "gleichförmig, denn das Tempo bleibt gleich", falsch: [
      { text: "beschleunigt, denn es ist sehr schnell", grund: "Schnell sein heißt nicht schneller werden. Ändert sich das Tempo?" },
      { text: "verzögert, denn die Luft bremst es", grund: "Die Triebwerke gleichen das Bremsen der Luft aus. Ändert sich das Tempo?" },
    ], hint: TEMPO, erklaerung: "Geradeaus mit gleichem Tempo: Die Bewegung ist gleichförmig." },
    { frage: "Ein Bus fährt an der Haltestelle los. Wie bewegt er sich in den ersten Sekunden?", richtig: "beschleunigt, denn er wird schneller", falsch: [
      { text: "gleichförmig, denn er fährt geradeaus", grund: "Geradeaus allein reicht nicht. Ändert sich das Tempo beim Losfahren?" },
      { text: "gleichförmig, denn der Motor läuft gleichmäßig", grund: "Entscheidend ist das Tempo des Busses. Bleibt es beim Losfahren gleich?" },
    ], hint: TEMPO, erklaerung: "Beim Losfahren nimmt die Geschwindigkeit zu: Die Bewegung ist beschleunigt, nicht gleichförmig." },
    { frage: "Ein Radfahrer rollt auf eine rote Ampel zu und bremst. Wie bewegt er sich?", richtig: "verzögert, denn er wird langsamer", falsch: [
      { text: "gleichförmig, denn die Straße ist gerade", grund: "Eine gerade Straße allein reicht nicht. Ändert sich das Tempo beim Bremsen?" },
      { text: "beschleunigt, denn er tritt fest auf die Bremse", grund: "Beim Bremsen nimmt das Tempo ab. Wird er schneller oder langsamer?" },
    ], hint: TEMPO, erklaerung: "Beim Bremsen nimmt die Geschwindigkeit ab: Die Bewegung ist nicht gleichförmig." },
    { frage: "Ein Fallschirmspringer sinkt mit offenem Schirm mit gleichbleibendem Tempo nach unten. Wie bewegt er sich?", richtig: "gleichförmig, denn das Tempo bleibt gleich", falsch: [
      { text: "beschleunigt, denn alles, was fällt, wird schneller", grund: "Mit offenem Schirm bleibt das Tempo gleich. Lies noch einmal, was im Text steht." },
      { text: "verzögert, denn der Schirm bremst ihn immer weiter ab", grund: "Der Schirm bremst so, dass das Tempo gleich bleibt. Wird er noch langsamer?" },
    ], hint: TEMPO, erklaerung: "Gleichbleibendes Tempo: Die Bewegung ist gleichförmig, auch wenn es nach unten geht." },
    { frage: "Ein Fahrzeug fährt in 10 s 150 m, in 20 s 300 m und in 30 s 450 m. Wie bewegt es sich?", richtig: "gleichförmig, in jeweils 10 s schafft es 150 m", falsch: [
      { text: "beschleunigt, die Wege werden immer länger", grund: "Vergleiche den Zuwachs: Um wie viel wächst der Weg in jeweils 10 s?" },
      { text: "verzögert, die Zeiten werden immer länger", grund: "Die Zeiten wachsen gleichmäßig. Um wie viel wächst der Weg in jeweils 10 s?" },
    ], hint: "Um wie viel wächst der Weg in jeweils 10 s?", erklaerung: "In jeweils 10 s kommen 150 m dazu: gleiche Wege in gleichen Zeiten, also gleichförmig mit 15 m/s." },
  ], rng, "bew-gleichfoermig-erkennen 3");
}

const V_FALSCH = [{ gleichung: "v = s·t", grund: "Die Geschwindigkeit ist der Weg pro Zeit, also geteilt." }, { gleichung: "v = t/s", grund: "Verwechselt: oben steht der Weg, unten die Zeit." }];

/** v = s : t. Stufe 1: m und s, glatte Zahlen; Stufe 2: km und h mit Dezimalzahlen; Stufe 3: Zeit in min, Ergebnis in m/s (Umrechnung als eigener Schritt) */
function geschwBerechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, [{ wer: "Die Läuferin", verb: "läuft", v: [4, 5, 6, 8] }, { wer: "Der Radfahrer", verb: "fährt", v: [5, 6, 8, 10] }, { wer: "Die Schnecke", verb: "kriecht", v: [0.002] }, { wer: "Das Spielzeugauto", verb: "fährt", v: [0.5, 1, 1.5, 2] }]);
    const v = pick(rng, f.v);
    const t = f.wer === "Die Schnecke" ? pick(rng, [50, 100, 200, 500]) : pick(rng, [10, 20, 25, 40, 50]);
    const s = rund(v * t, 4);
    return rechne({
      kontext: `geschwindigkeit 1 ${f.wer} ${v}`,
      aufgabe: `${f.wer} ${f.verb} gleichförmig ${deutsch(s)} m in ${deutsch(t)} s. Wie groß ist die Geschwindigkeit?`,
      gegeben: [G("s", "Weg", s, "m"), G("t", "Zeit", t, "s")],
      gesucht: ["v", "Geschwindigkeit", "m/s"],
      formel: F("v = s/t", "s/t", ["v", "s", "t"], V_FALSCH, "s/t", "Du suchst den Weg, der in einer Sekunde zurückgelegt wird."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      antwortsatz: true,
    }, 1, rng);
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
  return rechne({
    kontext: `geschwindigkeit 3 ${f.wer} ${v} ${tMin}`,
    aufgabe: `${f.wer} ${f.verb} gleichförmig ${deutsch(s)} m in ${deutsch(tMin)} min. Wie groß ist die Geschwindigkeit in m/s?`,
    gegeben: [G("s", "Weg", s, "m"), G("t", "Zeit", tMin, "min")],
    gesucht: ["v", "Geschwindigkeit", "m/s"],
    formel: F("v = s/t", "s/t", ["v", "s", "t"], V_FALSCH, "s/t", "Du suchst den Weg, der in einer Sekunde zurückgelegt wird."),
    antwort: "Die Geschwindigkeit beträgt {wert}.",
    zusammen: true,
  }, 3, rng);
}

/** s = v · t. Stufe 1: km/h und h; Stufe 2: m/s und s; Stufe 3: m/s und min (Umrechnung als eigener Schritt) */
function wegBerechnen(level: Level, rng: Rng): Gen {
  const S_FALSCH = [{ gleichung: "s = v/t", grund: "Geschwindigkeit durch Zeit ergibt keinen Weg. Wie kommst du von der Geschwindigkeit zum Weg?" }, { gleichung: "s = t/v", grund: "Verwechselt: Der Weg ist Geschwindigkeit mal Zeit." }];
  if (level === 1) {
    const f = pick(rng, [{ wer: "Ein Auto", pron: "es", verb: "fährt", v: [50, 60, 80, 100, 120] }, { wer: "Ein Radfahrer", pron: "er", verb: "fährt", v: [12, 15, 18, 20] }, { wer: "Ein Zug", pron: "er", verb: "fährt", v: [80, 120, 160, 200] }]);
    const kmh = pick(rng, f.v);
    const zeitH = pick(rng, [0.5, 1.5, 2, 3]);
    return rechne({
      kontext: `weg 1 ${f.wer} ${kmh} ${zeitH}`,
      aufgabe: `${f.wer} ${f.verb} gleichförmig mit ${deutsch(kmh)} km/h. Welchen Weg legt ${f.pron} in ${deutsch(zeitH)} h zurück?`,
      gegeben: [G("v", "Geschwindigkeit", kmh, "km/h"), G("t", "Zeit", zeitH, "h")],
      gesucht: ["s", "Weg", "km"],
      formel: F("s = v · t", "v*t", ["s", "v", "t"], S_FALSCH, "v*t", "In jeder Stunde kommt derselbe Weg dazu."),
      antwort: "Der Weg beträgt {wert}.",
      antwortsatz: true,
    }, 1, rng);
  }
  const f = pick(rng, [{ wer: "Eine Läuferin", pron: "sie", verb: "läuft", v: [3, 4, 5, 6] }, { wer: "Ein Radfahrer", pron: "er", verb: "fährt", v: [5, 6, 8, 10] }, { wer: "Ein Auto", pron: "es", verb: "fährt", v: [15, 20, 25, 30] }]);
  const v = pick(rng, f.v);
  if (level === 2) {
    const t = pick(rng, [20, 30, 45, 60, 90]);
    return rechne({
      kontext: `weg 2 ${f.wer} ${v} ${t}`,
      aufgabe: `${f.wer} ${f.verb} gleichförmig mit ${deutsch(v)} m/s. Welchen Weg legt ${f.pron} in ${deutsch(t)} s zurück?`,
      gegeben: [G("v", "Geschwindigkeit", v, "m/s"), G("t", "Zeit", t, "s")],
      gesucht: ["s", "Weg", "m"],
      formel: F("s = v · t", "v*t", ["s", "v", "t"], S_FALSCH, "v*t", "In jeder Sekunde kommt derselbe Weg dazu."),
      antwort: "Der Weg beträgt {wert}.",
      zusammen: true,
    }, 2, rng);
  }
  const tMin = pick(rng, [2, 3, 5, 10]);
  return rechne({
    kontext: `weg 3 ${f.wer} ${v} ${tMin}`,
    aufgabe: `${f.wer} ${f.verb} gleichförmig mit ${deutsch(v)} m/s. Welchen Weg legt ${f.pron} in ${deutsch(tMin)} min zurück?`,
    gegeben: [G("v", "Geschwindigkeit", v, "m/s"), G("t", "Zeit", tMin, "min")],
    gesucht: ["s", "Weg", "m"],
    formel: F("s = v · t", "v*t", ["s", "v", "t"], S_FALSCH, "v*t", "In jeder Sekunde kommt derselbe Weg dazu."),
    antwort: "Der Weg beträgt {wert}.",
    zusammen: true,
  }, 3, rng);
}

/** t = s : v. Stufe 1: km und km/h, Ergebnis in h; Stufe 2: m und m/s; Stufe 3: km und m/s (Umrechnung als eigener Schritt) */
function zeitBerechnen(level: Level, rng: Rng): Gen {
  const T_FALSCH = [{ gleichung: "t = v/s", grund: "Verwechselt: Oben steht der Weg, unten die Geschwindigkeit." }, { gleichung: "t = s·v", grund: "Die Zeit ist der Weg geteilt durch die Geschwindigkeit. Probe: 100 km mit 50 km/h dauern 2 h." }];
  if (level === 1) {
    const kmh = pick(rng, [20, 30, 40, 50, 60, 80]);
    const weg = kmh * pick(rng, [0.5, 1.5, 2, 3, 4]);
    return rechne({
      kontext: `zeit 1 ${kmh} ${weg}`,
      aufgabe: `Ein Auto legt ${deutsch(weg)} km mit gleichbleibend ${deutsch(kmh)} km/h zurück. Wie lange ist es unterwegs?`,
      gegeben: [G("s", "Weg", weg, "km"), G("v", "Geschwindigkeit", kmh, "km/h")],
      gesucht: ["t", "Zeit", "h", { units: ["h", "min", "s"] }],
      formel: F("t = s/v", "s/v", ["t", "s", "v"], T_FALSCH, "s/v", "Wie oft passt die Strecke einer Stunde in den ganzen Weg?"),
      antwort: "Das Auto ist {wert} unterwegs.",
      antwortsatz: true,
    }, 1, rng);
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
  return rechne({
    kontext: `zeit 3 ${v} ${km}`,
    aufgabe: `Ein Fahrzeug fährt gleichförmig mit ${deutsch(v)} m/s. Wie lange braucht es für ${deutsch(km)} km?`,
    gegeben: [G("s", "Weg", km, "km"), G("v", "Geschwindigkeit", v, "m/s")],
    gesucht: ["t", "Zeit", "s", { units: ["s", "min", "h"] }],
    formel: F("t = s/v", "s/v", ["t", "s", "v"], T_FALSCH, "s/v", "Wie oft passt der Weg einer Sekunde in den ganzen Weg?"),
    antwort: "Das Fahrzeug braucht {wert}.",
    zusammen: true,
  }, 3, rng);
}

function kmhMs(level: Level, rng: Rng): Gen {
  const glatt = pick(rng, [18, 36, 54, 72, 90, 108, 20, 40, 60, 80, 100, 120]);
  const a = einheitUmrechnen({ stufe: level, wert: glatt, von: "km/h", nach: "m/s", symbol: "v", kette: [{ zaehler: "1000 m", nenner: "1 km" }, { zaehler: "1 h", nenner: "3600 s" }] }, rng);
  const b = einheitUmrechnen({ stufe: level, wert: pick(rng, [2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]), von: "m/s", nach: "km/h", symbol: "v", kette: [{ zaehler: "1 km", nenner: "1000 m" }, { zaehler: "3600 s", nenner: "1 h" }] }, rng);
  return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `kmh-ms ${glatt}` };
}

/** Durchschnittsgeschwindigkeit: Gesamtweg durch Gesamtzeit. Stufe 1: Fahrt mit Pause; Stufe 2: zwei gleich lange Teilstrecken mit verschiedener Geschwindigkeit; Stufe 3: Fehlvorstellung „Mittelwert“ widerlegen */
function durchschnitt(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const a = between(rng, 10, 60, 10);
    const zeit = pick(rng, [1, 2]);
    const pause = pick(rng, [1, 2]);
    const weg = a * zeit;
    return rechne({
      kontext: `durchschnitt 1 ${a} ${zeit} ${pause}`,
      aufgabe: `Ein Radfahrer fährt ${deutsch(zeit)} h lang mit ${deutsch(a)} km/h und macht danach ${deutsch(pause)} h Pause. Wie groß ist seine Durchschnittsgeschwindigkeit über die gesamte Zeit?`,
      gegeben: [G("s", "Gesamtweg", weg, "km"), G("t", "Gesamtzeit", zeit + pause, "h")],
      gesucht: ["v", "Durchschnittsgeschwindigkeit", "km/h"],
      formel: F("v = s/t", "s/t", ["v", "s", "t"], [{ gleichung: "v = s·t", grund: "Die Geschwindigkeit ist der Weg pro Zeit." }, { gleichung: "v = t/s", grund: "Verwechselt: Oben steht der Weg." }], "s/t", "Nimm den Gesamtweg und die gesamte Zeit, auch die Pause."),
      antwort: "Die Durchschnittsgeschwindigkeit beträgt {wert}.",
      antwortsatz: true,
    }, 1, rng);
  }
  if (level === 2) {
    // gleiche Teilstrecken, glatte Teilzeiten: Teilstrecke als gemeinsames Vielfaches beider Geschwindigkeiten
    const paar = pick(rng, [[20, 60], [30, 60], [40, 120], [20, 30], [30, 90], [40, 60], [60, 90], [20, 40], [45, 90], [30, 45], [15, 30], [40, 80]] as const);
    const [va, vb] = paar;
    const teil = pick(rng, [60, 120, 180, 240].filter((x) => x % va === 0 && x % vb === 0).length ? [60, 120, 180, 240].filter((x) => x % va === 0 && x % vb === 0) : [va * vb / 10]);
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
  // Stufe 3: Wer hat recht? (Mittelwert gegen Gesamtweg durch Gesamtzeit)
  const paar = pick(rng, [[20, 60], [30, 90], [40, 120], [30, 60], [20, 30], [60, 90]] as const);
  const [va, vb] = paar;
  const teil = va * vb / 10;
  const vd = (2 * teil) / (teil / va + teil / vb);
  const mittel = (va + vb) / 2;
  const [a, b] = pick(rng, [["Mia", "Ben"], ["Lea", "Tim"], ["Ida", "Finn"], ["Emma", "Paul"]] as const);
  const mittelZuerst = rng() < 0.5;
  const sMittel = `Die Durchschnittsgeschwindigkeit ist ${deutsch(mittel)} km/h, denn das liegt genau zwischen ${va} km/h und ${vb} km/h.`;
  const sRichtig = `Die Durchschnittsgeschwindigkeit ist kleiner als ${deutsch(mittel)} km/h, denn auf der langsamen Hälfte ist das Auto länger unterwegs.`;
  const [satzA, satzB] = mittelZuerst ? [sMittel, sRichtig] : [sRichtig, sMittel];
  const recht = mittelZuerst ? b : a;
  return {
    intro: [{ t: "text", parts: [`Ein Auto fährt die erste Hälfte einer Strecke mit ${va} km/h, die zweite Hälfte mit ${vb} km/h.`] }],
    steps: [
      schritt("Wer hat recht?", [
        { t: "text", parts: [`**${a}:** ${satzA}`] }, { t: "text", parts: [`**${b}:** ${satzB}`] },
        wahl(rng, `${recht} hat recht.`, [{ text: `${recht === a ? b : a} hat recht.`, grund: "Rechne mit einer Beispielstrecke: Wie lange dauert jede Hälfte, und wie groß ist dann Gesamtweg durch Gesamtzeit?" }]),
      ], "Für welche Hälfte braucht das Auto länger?", `${recht} hat recht. Die Durchschnittsgeschwindigkeit ist Gesamtweg durch Gesamtzeit, und die langsame Hälfte dauert länger.`),
      schritt(`Prüfe mit einer Strecke von ${deutsch(2 * teil)} km (je ${deutsch(teil)} km). Wie groß ist die Durchschnittsgeschwindigkeit?`,
        [groesseFeld(vd, "km/h", "$v =$", { fehler: [{ wert: mittel, frage: "Das ist der Mittelwert. Berechne zuerst die Zeiten für beide Hälften.", tag: "Mittelwert" }] })],
        "Berechne die Zeit für jede Hälfte, addiere sie und teile den Gesamtweg durch die Gesamtzeit.",
        `$t_1 = ${deutsch(teil / va).replace(",", "{,}")}\\,\\mathsf{h}$, $t_2 = ${deutsch(teil / vb).replace(",", "{,}")}\\,\\mathsf{h}$\n$v = \\frac{${2 * teil}\\,\\mathsf{km}}{${deutsch(teil / va + teil / vb).replace(",", "{,}")}\\,\\mathsf{h}} = ${deutsch(vd).replace(",", "{,}")}\\,\\mathsf{km/h}$`),
    ],
    context: `durchschnitt 3 ${va} ${vb} ${mittelZuerst}`,
  };
}

/** Zwei Bewegungen. Stufe 1: Wer ist schneller (Tabelle)? Stufe 2: Treffen bei Bewegung aufeinander zu; Stufe 3: Einholen (Vorsprung, Geschwindigkeitsunterschied) */
function begegnung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    for (let i = 0; i < 40; i++) {
      const [na, nb] = pick(rng, [["Anna", "Ben"], ["Lina", "Tom"], ["Ella", "Noah"], ["Maja", "Ole"]] as const);
      const va = pick(rng, [12, 15, 16, 18, 20, 24]), vb = pick(rng, [12, 15, 16, 18, 20, 24]);
      if (va === vb) continue;
      const ta = pick(rng, [0.5, 1, 1.5, 2]), tb = pick(rng, [0.5, 1, 1.5, 2]);
      if (ta === tb) continue;
      const sa = va * ta, sb = vb * tb;
      // Ablenker: Wer weiter fährt, ist nicht unbedingt schneller; nur Fälle, in denen der längere Weg zum Langsameren gehört, oder gemischte
      const schneller = va > vb ? na : nb, langsamer = va > vb ? nb : na;
      return {
        intro: [{ t: "text", parts: [`${na} und ${nb} fahren mit dem Fahrrad, jeweils mit gleichbleibender Geschwindigkeit.`] }, { t: "table", head: [["Person"], ["Weg"], ["Zeit"]], rows: [[[na], [`${deutsch(sa)} km`], [`${deutsch(ta)} h`]], [[nb], [`${deutsch(sb)} km`], [`${deutsch(tb)} h`]]], rowHeads: true }],
        steps: [schritt("Wer fährt schneller?", [wahl(rng, `${schneller} fährt schneller.`, [
          { text: `${langsamer} fährt schneller.`, grund: "Berechne für beide die Geschwindigkeit: Weg durch Zeit. Wessen Wert ist größer?" },
          { text: "Beide fahren gleich schnell.", grund: "Berechne für beide die Geschwindigkeit: Weg durch Zeit. Sind die Werte gleich?" },
        ])], "Vergleiche nicht nur die Wege: Wie viele Kilometer schafft jede Person in einer Stunde?",
          `${na}: $v = \\frac{${deutsch(sa).replace(",", "{,}")}\\,\\mathsf{km}}{${deutsch(ta).replace(",", "{,}")}\\,\\mathsf{h}} = ${va}\\,\\mathsf{km/h}$\n${nb}: $v = \\frac{${deutsch(sb).replace(",", "{,}")}\\,\\mathsf{km}}{${deutsch(tb).replace(",", "{,}")}\\,\\mathsf{h}} = ${vb}\\,\\mathsf{km/h}$\n${schneller} fährt schneller.`)],
        context: `begegnung 1 ${va} ${ta} ${vb} ${tb}`,
      };
    }
  }
  if (level === 2) {
    const v1 = between(rng, 10, 40, 5);
    const v2 = between(rng, 20, 60, 5);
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

function messreiheBewegung(level: Level, rng: Rng): Gen {
const v = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);
  const s0 = v * pick(rng, [1, 2, 3]);
  const aufgabe = messreihe({
aufgabe: level === 3 ? `Ein Wagen rollt auf einer geraden Bahn. Die Uhr wird erst gestartet, als er schon ${deutsch(s0)} m an der Startmarke vorbei ist.` : "Ein Wagen rollt auf einer geraden Bahn. Miss den Weg in Abhängigkeit von der Zeit.",
    stufe: level,
    x: { symbol: "t", name: "Zeit", einheit: "s" },
    y: { symbol: "s", name: "Weg", einheit: "m" },
    xs: [1, 2, 3, 4, 5, 6],
modell: level === 3 ? "linear" : "proportional",
params: level === 3 ? [v, s0] : [v],
rauschen: level === 2 ? 0.06 : 0.02,
    punkteSelbst: level === 3 ? 2 : 0,
    steigung: { einheit: "m/s", symbol: "v" },
    deutung: {
      frage: "Was bedeutet die Steigung?",
      richtig: "Die Steigung ist die Geschwindigkeit des Wagens.",
      falsch: [
        { text: "Die Steigung ist der Weg des Wagens.", grund: "Der Weg steht auf der y-Achse. Die Steigung ist Weg durch Zeit." },
        { text: "Die Steigung ist die Zeit, die der Wagen braucht.", grund: "Die Zeit steht auf der x-Achse. Die Steigung ist Weg durch Zeit." },
      ],
    },
  }, rng);
  return { intro: aufgabe.intro, steps: aufgabe.steps, context: `messreihe ${level}` };
}

/** mess-steigung: Steigung einer Messgeraden mit dem Steigungsdreieck (Katalog 2.3). Stufe 3: zwei Abschnitte mit verschiedener Geschwindigkeit,
 *  beide steigend (der Weg nimmt nie ab) */
const STEIGEND_ZWEI: Pt[][] = (() => { const out: Pt[][] = []; for (const x1 of [3, 4, 5]) for (const h of [2, 3, 4, 5]) for (const w of [3, 4, 5]) for (const h2 of [1, 2, 3, 4]) if (h2 * x1 !== h * w) out.push([[0, 0], [x1, h], [x1 + w, h + h2]]); return out; })();

function messSteigung(stufe: Level, rng: Rng): Gen {
  const v1 = pick(rng, [2, 3, 4, 5]);
  const t = pick(rng, [10, 20]);
  const a = steigungFlaeche({
    aufgabe: stufe === 3
      ? "Ein Wagen fährt auf einer Messstrecke. Die Gerade aus den Messwerten hat einen Knick: Danach fährt der Wagen mit einer anderen Geschwindigkeit."
      : "Ein Wagen fährt auf einer Messstrecke. Durch die Messwerte ist die Ausgleichsgerade gezeichnet.",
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
  return { intro: a.intro, steps: a.steps, context: `mess-steigung ${stufe}` };
}

// ---------------------------------------------------------------------------
// 2.4 t-s- und t-v-Diagramme

/** ts-diagramm-lesen (Katalog): Stufe 1 Weg zu einer Zeit ablesen; Stufe 2 Zeit zu einem Weg und die Pause; Stufe 3 Fahrt mit Rückweg:
 *  Auf der senkrechten Achse steht die Entfernung vom Start (sie nimmt beim Rückweg ab), der zurückgelegte Weg wächst dagegen weiter. */
function tsDiagramm(stufe: Level, rng: Rng): Gen {
  const tk = pick(rng, [2, 5, 10]); // Sekunden je Kästchen
  const sk = pick(rng, [5, 10, 20, 25]); // Meter je Kästchen
  const ganz = (p: number[]): Pt => [p[0]! * tk, p[1]! * sk];
  const feld = (wert: number, unit: string, label: string, toleranz: number, fehler: { wert: number; frage: string; tag?: string }[] = []) => groesseFeld(wert, unit, label, { abs: toleranz, fehler });
  const koord = (pts: Pt[], X: number, Y: number, yName: string) => ({
    t: "coord" as const, xMin: 0, xMax: X * tk, xStep: tk, xLabelEvery: tk, yMin: 0, yMax: Y * sk, yStep: sk, yLabelEvery: sk,
    xLabel: "$t$ in $\\mathsf{s}$", yLabel: yName, lines: [{ points: pts }],
  }) as unknown as Content;
  if (stufe === 1) {
    for (let i = 0; i < 60; i++) {
      const x1 = between(rng, 4, 8), h = between(rng, 3, 7);
      const k = between(rng, 1, x1 - 1);
      if ((h * k) % x1 !== 0) continue;
      const sWert = (h * k / x1) * sk, tWert = k * tk;
      const pts = [ganz([0, 0]), ganz([x1, h])];
      return {
        intro: [{ t: "text", parts: ["Das t-s-Diagramm zeigt die Fahrt eines Spielzeugautos."] }],
        steps: [schritt(`Welchen Weg hat das Auto nach $t = ${tWert}\\,\\mathsf{s}$ zurückgelegt? Lies im Diagramm ab.`,
          [koord(pts, x1 + 2, h + 2, "$s$ in $\\mathsf{m}$"), feld(sWert, "m", "$s =$", sk / 2, [{ wert: tWert, frage: "Das ist die Zeit. Gehe von dieser Zeit senkrecht nach oben bis zum Graphen und dann waagerecht zur Achse s.", tag: "Zeit statt Weg" }])],
          "Suche die Zeit auf der waagerechten Achse. Gehe senkrecht nach oben bis zum Graphen und dann waagerecht nach links zur senkrechten Achse.",
          `Bei $t = ${tWert}\\,\\mathsf{s}$ zeigt der Graph $s = ${deutsch(sWert)}\\,\\mathsf{m}$.`)],
        context: `ts-lesen 1 ${tk} ${sk} ${x1} ${h} ${k}`,
      };
    }
  }
  if (stufe === 2) {
    for (let i = 0; i < 60; i++) {
      const x1 = between(rng, 3, 6), h = between(rng, 2, 6), w = between(rng, 2, 4);
      const j = between(rng, 1, h - 1);
      if ((x1 * j) % h !== 0) continue;
      const sWert = j * sk, tWert = (x1 * j / h) * tk;
      const pts = [ganz([0, 0]), ganz([x1, h]), ganz([x1 + w, h])];
      return {
        intro: [{ t: "text", parts: ["Das t-s-Diagramm zeigt die Fahrt eines Radfahrers mit einer Pause."] }],
        steps: [
          schritt(`Nach welcher Zeit hat der Radfahrer $s = ${sWert}\\,\\mathsf{m}$ zurückgelegt?`,
            [koord(pts, x1 + w + 2, h + 2, "$s$ in $\\mathsf{m}$"), feld(tWert, "s", "$t =$", tk / 2, [{ wert: sWert, frage: "Das ist der Weg. Gehe von diesem Weg waagerecht bis zum Graphen und dann senkrecht nach unten zur Zeitachse.", tag: "Weg statt Zeit" }])],
            "Suche den Weg auf der senkrechten Achse. Gehe waagerecht bis zum Graphen und dann senkrecht nach unten zur Zeitachse.",
            `Bei $s = ${sWert}\\,\\mathsf{m}$ zeigt der Graph $t = ${deutsch(tWert)}\\,\\mathsf{s}$.`),
          schritt("Wie lange macht der Radfahrer Pause?",
            [feld(w * tk, "s", "$t_{\\text{Pause}} =$", tk / 2, [{ wert: (x1 + w) * tk, frage: "Das ist die Zeit am Ende der Pause. Wie lange dauert der waagerechte Abschnitt vom Anfang bis zum Ende?", tag: "Endzeit statt Dauer" }])],
            "Woran erkennst du im t-s-Diagramm, dass der Radfahrer steht? Lies Anfang und Ende dieses Abschnitts auf der Zeitachse ab.",
            `Der Graph ist von $t = ${x1 * tk}\\,\\mathsf{s}$ bis $t = ${(x1 + w) * tk}\\,\\mathsf{s}$ waagerecht: Der Weg wächst nicht, der Radfahrer steht.\n$${(x1 + w) * tk}\\,\\mathsf{s} - ${x1 * tk}\\,\\mathsf{s} = ${w * tk}\\,\\mathsf{s}$`),
        ],
        context: `ts-lesen 2 ${tk} ${sk} ${x1} ${h} ${w} ${j}`,
      };
    }
  }
  // Stufe 3: Hin- und Rückweg; senkrechte Achse = Entfernung vom Start
  for (let i = 0; i < 60; i++) {
    const x1 = between(rng, 3, 5), h = between(rng, 3, 6), w = between(rng, 2, 4);
    const k = between(rng, 1, w - 1);
    if ((h * k) % w !== 0) continue;
    const dWert = (h - h * k / w) * sk, tWert = (x1 + k) * tk;
    const pts = [ganz([0, 0]), ganz([x1, h]), ganz([x1 + w, 0])];
    return {
      intro: [{ t: "text", parts: ["Ein Wagen fährt von der Startlinie geradeaus weg und kehrt dann zur Startlinie zurück. Das Diagramm zeigt seine Entfernung $d$ vom Start."] }],
      steps: [
        schritt(`Wie weit ist der Wagen bei $t = ${tWert}\\,\\mathsf{s}$ vom Start entfernt?`,
          [koord(pts, x1 + w + 2, h + 2, "$d$ in $\\mathsf{m}$"), feld(dWert, "m", "$d =$", sk / 2)],
          "Suche die Zeit auf der waagerechten Achse, gehe senkrecht bis zum Graphen und lies die Entfernung an der senkrechten Achse ab.",
          `Bei $t = ${tWert}\\,\\mathsf{s}$ zeigt der Graph $d = ${deutsch(dWert)}\\,\\mathsf{m}$. Der Wagen ist schon auf dem Rückweg.`),
        schritt("Welchen Weg hat der Wagen insgesamt zurückgelegt, wenn er wieder am Start ist?",
          [feld(2 * h * sk, "m", "$s =$", 0.01, [
            { wert: h * sk, frage: "Das ist die größte Entfernung vom Start, also nur der Hinweg. Gehört der Rückweg nicht auch zum Weg?", tag: "nur Hinweg" },
            { wert: 0, frage: "Er ist wieder am Start, seine Entfernung ist 0. Gefahren ist er aber trotzdem: Wie weit hin und wie weit zurück?", tag: "Entfernung statt Weg" },
          ])],
          "Die Entfernung vom Start wird beim Rückweg wieder kleiner. Der zurückgelegte Weg wächst aber weiter: Wie weit fährt er hin, wie weit zurück?",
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
    xLabel: "$t$ in $\\mathsf{s}$", yLabel: "$v$ in $\\mathsf{m/s}$", lines: [{ points: [[0, h * vk], [x1 * tk, h * vk]] }],
  }) as unknown as Content;
  if (stufe === 1) {
    const h = between(rng, 2, 6), x1 = between(rng, 4, 8);
    return {
      intro: [{ t: "text", parts: ["Das t-v-Diagramm zeigt die Fahrt eines Wagens mit gleichbleibender Geschwindigkeit."] }],
      steps: [schritt("Wie groß ist die Geschwindigkeit des Wagens? Lies im Diagramm ab.", [tvKoord(h, x1), groesseFeld(h * vk, "m/s", "$v =$", { abs: vk / 2, units: ["m/s", "km/h"], fehler: [{ wert: x1 * tk, frage: "Das ist die Zeit am Ende der Fahrt. Die Geschwindigkeit steht an der senkrechten Achse.", tag: "Zeit statt Geschwindigkeit" }] })],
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
    return { intro: a.intro, steps: a.steps, context: `tv 2 ${vk} ${tk}` };
  }
  // Stufe 3: passendes t-s-Diagramm wählen
  const h = between(rng, 2, 5), x1 = between(rng, 4, 6);
  const v = h * vk, T = x1 * tk;
  const sMax = v * T;
  const sk = sMax / 4; // senkrechte Achse in vier Kästchen bis zum Endweg
  const tsKarte = (punkte: Pt[], titel: string): Content => ({
    t: "coord", xMin: 0, xMax: (x1 + 1) * tk, xStep: tk, xLabelEvery: tk, yMin: 0, yMax: sMax * 1.25, yStep: sk, yLabelEvery: sk * 2,
    xLabel: "$t$ in $\\mathsf{s}$", yLabel: "$s$ in $\\mathsf{m}$", lines: [{ points: punkte }], caption: titel,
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
  { wer: "eine Rolltreppe im Kaufhaus", art: "gleich" }, { wer: "ein Schlitten, der im flachen Auslauf ausrollt", art: "ab" },
  { wer: "eine Rakete in den ersten Sekunden nach dem Abheben", art: "zu" }, { wer: "ein Radfahrer, der auf ebener Straße ohne zu treten ausrollt", art: "ab" },
  { wer: "ein Ball, der senkrecht nach oben geworfen wird, auf dem Weg nach oben", art: "ab" }, { wer: "eine Seilbahngondel bei ruhiger Fahrt auf freier Strecke", art: "gleich" },
  { wer: "ein Flugzeug beim Anrollen auf der Startbahn", art: "zu" }, { wer: "ein Fahrstuhl, der kurz vor dem Stockwerk abbremst", art: "ab" },
  { wer: "ein Fahrrad, das ohne Treten einen steilen Berg hinabrollt", art: "zu" }, { wer: "ein Bus, der an der Haltestelle anhält", art: "ab" },
  { wer: "ein Läufer, der im Ziel ausläuft", art: "ab" }, { wer: "ein Förderband im Supermarkt an der Kasse", art: "gleich" },
  { wer: "ein Motorrad, das an der grünen Ampel losfährt", art: "zu" }, { wer: "ein Schiff, das mit gleichem Tempo geradeaus über den See fährt", art: "gleich" },
];
const B_GRUND = "Stell dir einen Tacho vor: Würde er einen größeren, einen kleineren oder denselben Wert zeigen?";

function beschlErkennen(level: Level, rng: Rng): Gen {
  const arten: BArt[] = ["zu", "ab", "gleich"];
  const wahlArt = (art: BArt, grund: string) => wahl(rng, B_TEXT[art], arten.filter((a) => a !== art).map((a) => ({ text: B_TEXT[a], grund })));
  if (level === 1) {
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
  if (level === 2) {
    const art = pick(rng, arten);
    const tk = pick(rng, [1, 2, 5]), vk = pick(rng, [1, 2, 5]);
    const x1 = between(rng, 4, 7), lo = between(rng, 1, 2), hi = lo + between(rng, 2, 4);
    const pts: Pt[] = art === "zu" ? [[0, lo * vk], [x1 * tk, hi * vk]] : art === "ab" ? [[0, hi * vk], [x1 * tk, lo * vk]] : [[0, hi * vk], [x1 * tk, hi * vk]];
    const koord = {
      t: "coord", xMin: 0, xMax: (x1 + 1) * tk, xStep: tk, xLabelEvery: tk, yMin: 0, yMax: (hi + 2) * vk, yStep: vk, yLabelEvery: vk,
      xLabel: "$t$ in $\\mathsf{s}$", yLabel: "$v$ in $\\mathsf{m/s}$", lines: [{ points: pts }],
    } as unknown as Content;
    return {
      intro: [{ t: "text", parts: ["Das t-v-Diagramm zeigt eine Fahrt."] }, koord],
      steps: [schritt("Wie ändert sich die Geschwindigkeit während der Fahrt?", [wahlArt(art, "Auf der senkrechten Achse steht die Geschwindigkeit. Geht die Gerade nach oben, nach unten, oder bleibt sie auf gleicher Höhe?")],
        "Verfolge die Gerade von links nach rechts: Was passiert mit dem Wert auf der senkrechten Achse?",
        art === "gleich" ? "Die Gerade ist waagerecht: Die Geschwindigkeit bleibt gleich, die Bewegung ist gleichförmig." : art === "zu" ? "Die Gerade steigt: Die Geschwindigkeit nimmt gleichmäßig zu, die Bewegung ist beschleunigt." : "Die Gerade fällt: Die Geschwindigkeit nimmt gleichmäßig ab, die Bewegung ist verzögert.")],
      context: `beschl-erkennen 2 ${art} ${tk} ${vk} ${x1} ${lo} ${hi}`,
    };
  }
  const f = pick(rng, B_ALLTAG);
  return {
    intro: [{ t: "text", parts: [`Beobachtet wird ${f.wer}.`] }],
    steps: [schritt("Wie ändert sich die Geschwindigkeit?", [wahlArt(f.art, B_GRUND)],
      "Denk an den Vorgang: Wird es schneller, langsamer, oder bleibt das Tempo gleich?",
      `${B_TEXT[f.art]} ${f.art === "gleich" ? "Die Bewegung ist gleichförmig." : f.art === "zu" ? "Die Bewegung ist beschleunigt." : "Die Bewegung ist verzögert: Auch Bremsen ist eine Änderung der Geschwindigkeit."}`)],
    context: `beschl-erkennen 3 ${f.wer}`,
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