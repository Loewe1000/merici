// Physik Jahrgang 8, Kapitel 3 „Masse und Kraft“ nach KATALOG-JG07-08.md.
// Die Zahlen rechnen die Formate (ggfra, steigungFlaeche, rechenformate), nicht der Generator.
// Hausbegriffe: „Höhenenergie“, „thermische Energie“; g = 9,81 N/kg, bei Kopfrechnung „g = 10 N/kg“ in der Aufgabe.
import type { BlockDef, Content, KraftGap, KraftSzene, Level, Pt, Rng, SkalaGeraet, Step } from "../types";
import type { KontoId } from "../physik/konten";
import { einheitUmrechnen, schaetzen, zehnerpotenzVorsatz } from "../physik/rechenformate";
import { steigungFlaeche } from "../physik/steigungFlaeche";
import { selectGap, zahlGap, zuordnen } from "../physik/formatkit";
import { koerbe, ordnenGemischt, type RechtFall } from "./phy5-kit";
import { between, block, deutsch, F, G, groesseFeld, pick, poolAufgabe, rechne, sample, schritt, shuffled, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
const FALSCH = (text: string, grund: string) => ({ text, grund, gleichung: text });

/** „zur Kraft“, „zum Weg“: Genus der physikalischen Größen in Rückmeldungen */
const FEMININ = new Set(["Kraft", "Energie", "Masse", "Leistung", "Zeit", "Spannung", "Stromstärke", "Dehnung", "Geschwindigkeit", "Temperatur"]);
const zuGroesse = (name: string) => (FEMININ.has(name) ? "zur" : "zum");

/** „Wer hat recht?“ mit Grund für jede falsche Antwort */
function rechtSchritte(rng: Rng, fall: RechtFall): [Step, Step] {
  return [
    schritt("Wer hat recht?", [wahl(rng, fall.richtig, [FALSCH(fall.falsch, fall.irrtum)])], fall.hint ?? "Prüfe beide Aussagen einzeln.", `${fall.richtig} ${fall.grund}`),
    schritt("Wähle den Grund für die richtige Aussage.", [wahl(rng, fall.grund, fall.falscheGruende.map((g) => FALSCH(typeof g === "string" ? g : g.text, "Dieser Grund erklärt die Beobachtung nicht. Prüfe, welche Kraft die Bewegung ändert.")))], fall.grundHint ?? "Lies jeden Grund einzeln.", fall.grund),
  ];
}

/** Wer-hat-recht mit zwei Fällen: Stufe 1 zweimal „Wer hat recht?“, Stufe 2 ein Fall mit Begründung und ein zweiter Fall (Thema steht im Schritt) */
function rechtZweiFaelle(rng: Rng, faelle: RechtFall[], level: Level, id: string): Gen {
  const [a, b] = sample(rng, faelle, 2) as [RechtFall, RechtFall];
  const mitThema = (st: Step, f: RechtFall): Step => ({ ...st, instruction: f.thema });
  const [a1, a2] = rechtSchritte(rng, a);
  const [b1] = rechtSchritte(rng, b);
  return { intro: [], steps: level === 1 ? [mitThema(a1, a), mitThema(b1, b)] : [mitThema(a1, a), a2, mitThema(b1, b)], context: `${id} ${level} ${a.thema.slice(0, 20)}|${b.thema.slice(0, 20)}` };
}

/** Satz mit einer Lücke (Auswahl im Text) */
const luecke = (vor: string, richtig: string, falsch: string[], nach: string, rng: Rng): Content => ({ t: "text", parts: [vor, " ", selectGap(rng, richtig, falsch.map((f) => FALSCH(f, `„${f}“ passt hier nicht. Prüfe den Satz noch einmal. `))), nach] });

// ---------------------------------------------------------------------------
// 3.1 Wir erkennen Kräfte, hookesches Gesetz

const WIRKUNGEN = [
  { text: "Eine Sprungfeder wird zusammengedrückt.", art: "verformt" },
  { text: "Ein Fußball wird beim Schuss gestoppt.", art: "langsamer" },
  { text: "Ein Wagen rollt nach dem Anstoß schneller.", art: "schneller" },
  { text: "Ein Radfahrer lenkt um eine Kurve.", art: "richtung" },
  { text: "Ein Gummiband wird lang gezogen.", art: "verformt" },
  { text: "Ein Auto bremst vor der Ampel ab.", art: "langsamer" },
  { text: "Ein Ball fliegt im Bogen, seine Richtung ändert sich.", art: "richtung" },
  { text: "Ein Skater stößt sich vom Boden ab und wird schneller.", art: "schneller" },
  { text: "Ein Knetkloß wird platt gedrückt.", art: "verformt" },
  { text: "Ein Fahrstuhl hält im Erdgeschoss.", art: "langsamer" },
  { text: "Ein Magnet zieht eine Kugel quer zur Bewegung an.", art: "richtung" },
  { text: "Ein Buch wird auf dem Tisch schnell abgebremst.", art: "langsamer" },
] as const;
const WIRKUNGSNAMEN = ["verformt", "schneller", "langsamer", "richtung"];
const WIRKUNG_TEXT: Record<string, string> = {
  verformt: "Der Körper wird verformt.",
  schneller: "Die Bewegung wird schneller.",
  langsamer: "Die Bewegung wird langsamer.",
  richtung: "Die Bewegungsrichtung ändert sich.",
};

function kraftWirkung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = WIRKUNGSNAMEN.map((art) => pick(rng, WIRKUNGEN.filter((p) => p.art === art)));
    return {
      intro: [{ t: "text", parts: ["An einem Körper wirkt eine Kraft. Du siehst nur die Wirkung.", "Ordne jedem Beispiel die passende Wirkung zu."] }],
      steps: [schritt("Verbinde jedes Beispiel mit seiner Wirkung.", [zuordnen(rng, paare.map((p) => ({ links: p.text, rechts: WIRKUNG_TEXT[p.art]!, grund: `„${p.text}“ zeigt eine andere Wirkung. Frage dich, was sich an Bewegung oder Form ändert.` })))], "Frage dich: Was ändert sich an der Bewegung oder an der Form?", paare.map((p) => `${p.text} → ${WIRKUNG_TEXT[p.art]}`).join("; "))],
      context: `kraft-wirkung 1 ${paare.map((p) => p.art).join("")}`,
    };
  }
  if (level === 2) {
    const karten = sample(rng, WIRKUNGEN, 8);
    const k = koerbe(rng, WIRKUNGSNAMEN.map((n) => WIRKUNG_TEXT[n]!), karten.map((p) => ({ text: p.text, korb: WIRKUNGSNAMEN.indexOf(p.art) })), 8,
      Object.fromEntries(WIRKUNGSNAMEN.map((n) => [WIRKUNG_TEXT[n]!, `Prüfe das Beispiel noch einmal. ${WIRKUNG_TEXT[n]}`])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Kräfte erkennt man an ihren Wirkungen.", "Ordne jedes Beispiel der richtigen Wirkung zu."] }],
      steps: [schritt("Ziehe jedes Beispiel in die passende Kategorie.", [k], "Verformung, schneller, langsamer oder Richtung: Was passiert mit dem Körper?", "Verformen, Beschleunigen, Abbremsen und Umlenken sind Wirkungen einer Kraft.", { keyInstruction: "Ziehe jedes Beispiel in den passenden Korb." })],
      context: `kraft-wirkung 2 ${k.left.join("|")}`,
    };
  }
  const pool: Frage[] = [
    { frage: "Ein Buch liegt auf dem Tisch und bewegt sich nicht. Der Tisch übt eine Kraft nach oben aus. Warum bleibt das Buch in Ruhe?", richtig: "Gewichtskraft und Kraft des Tisches heben sich auf.", falsch: [FALSCH("Die Kraft des Tisches ist zu klein für eine Wirkung.", "Der Tisch übt eine Kraft aus. Wie groß muss sie sein, damit das Buch weder einsinkt noch abhebt?"), FALSCH("Auf ein ruhendes Buch wirkt keine Kraft.", "Die Erde zieht auch am ruhenden Buch. Warum fällt es trotzdem nicht?")], hint: "Welche Kräfte wirken auf das Buch? Was passiert, wenn zwei Kräfte gleich groß und entgegengesetzt sind?", erklaerung: "Im Kräftegleichgewicht ändern sich Bewegung und Form nicht. Die Kräfte sind da, aber ihre Wirkung ist null." },
    { frage: "Ein Auto fährt mit gleichbleibender Geschwindigkeit geradeaus. Was gilt für die Kräfte in Fahrtrichtung?", richtig: "Antrieb und bremsende Kräfte heben sich auf.", falsch: [FALSCH("Es wirkt keine Kraft, sonst würde es schneller.", "Ohne Antrieb würden Luft und Reibung das Auto abbremsen. Was hält die Geschwindigkeit dann gleich?"), FALSCH("Der Antrieb ist größer als die Bremskräfte.", "Dann würde das Auto schneller. Die Geschwindigkeit bleibt aber gleich.")], hint: "Die Geschwindigkeit ändert sich nicht. Was folgt daraus für die Kräfte?", erklaerung: "Gleichförmige Bewegung heißt: Die Gesamtkraft ist 0 N, obwohl Kräfte wirken." },
    { frage: "Ein Ball liegt auf dem Rasen. Niemand berührt ihn. Was gilt für die Kräfte am Ball?", richtig: "Gewichtskraft und Kraft des Bodens heben sich auf.", falsch: [FALSCH("Es wirken keine Kräfte, sonst würde er rollen.", "Die Erde zieht auch am ruhenden Ball. Was verhindert, dass er in den Boden sinkt?"), FALSCH("Es wirkt nur die Gewichtskraft auf den Ball.", "Dann würde der Ball nach unten beschleunigt. Was drückt von unten gegen ihn?")], hint: "Auch ein ruhender Körper kann von Kräften gehalten werden. Welche Kräfte könnten das sein?", erklaerung: "Kräftegleichgewicht bedeutet: keine Änderung der Bewegung, obwohl Kräfte wirken." },
    { frage: "Eine Lampe hängt ruhig an einem Kabel von der Decke. Welche Aussage stimmt?", richtig: "Gewichtskraft und Zugkraft des Kabels heben sich auf.", falsch: [FALSCH("Das Kabel übt keine Kraft aus, es hängt nur.", "Was passiert, wenn man das Kabel durchschneidet? Dann fehlt eine Kraft."), FALSCH("Die Zugkraft des Kabels ist größer als die Gewichtskraft.", "Dann würde die Lampe nach oben beschleunigt. Sie hängt aber ruhig.")], hint: "Die Lampe bewegt sich nicht. Welche Kraft zieht nach unten, welche nach oben?", erklaerung: "Die Zugkraft des Kabels nach oben ist so groß wie die Gewichtskraft nach unten." },
    { frage: "Ein Magnet hält an der Kühlschranktür und rutscht nicht ab. Was ist die Erklärung?", richtig: "Gewichtskraft und Haltekraft der Tür heben sich auf.", falsch: [FALSCH("Auf einen Magneten wirkt keine Gewichtskraft.", "Jeder Körper mit Masse wird von der Erde angezogen. Warum fällt der Magnet trotzdem nicht?"), FALSCH("Die Haltekraft ist größer als die Gewichtskraft.", "Dann würde der Magnet nach oben rutschen. Er bleibt aber an seiner Stelle.")], hint: "Der Magnet bewegt sich nicht. Was folgt daraus für die Kräfte an ihm?", erklaerung: "Kräftegleichgewicht: Die Haltekraft nach oben ist so groß wie die Gewichtskraft nach unten." },
    { frage: "Ein Flugzeug fliegt geradeaus mit gleichbleibender Geschwindigkeit. Welche Aussage stimmt?", richtig: "Schub und Luftwiderstand heben sich auf.", falsch: [FALSCH("Es braucht keinen Schub mehr.", "Ohne Schub würde der Luftwiderstand das Flugzeug abbremsen."), FALSCH("Der Schub ist größer als der Widerstand.", "Dann würde das Flugzeug immer schneller. Die Geschwindigkeit bleibt aber gleich.")], hint: "Die Geschwindigkeit ändert sich nicht. Was folgt daraus für die Kräfte in Flugrichtung?", erklaerung: "Gleichförmiger Flug ist ein Kräftegleichgewicht aus Schub und Luftwiderstand." },
    { frage: "Ein Fallschirmspringer sinkt nach Öffnen des Schirms mit gleichbleibender Geschwindigkeit. Was gilt für die Kräfte?", richtig: "Luftwiderstand und Gewichtskraft heben sich auf.", falsch: [FALSCH("Auf den Springer wirkt keine Gewichtskraft mehr.", "Die Erde zieht den Springer die ganze Zeit an. Warum wird er trotzdem nicht schneller?"), FALSCH("Der Luftwiderstand ist viel größer als die Gewichtskraft.", "Dann würde der Springer immer langsamer. Er sinkt aber gleichmäßig.")], hint: "Die Geschwindigkeit ändert sich nicht. Was folgt daraus für die Kräfte?", erklaerung: "Gewichtskraft nach unten und Luftwiderstand nach oben sind gleich groß." },
    { frage: "Ein Segelboot fährt bei stetigem Wind mit gleichbleibender Geschwindigkeit geradeaus. Was gilt?", richtig: "Windkraft und Wasserwiderstand heben sich auf.", falsch: [FALSCH("Die Windkraft ist viel größer als der Widerstand.", "Dann würde das Boot immer schneller. Seine Geschwindigkeit bleibt aber gleich."), FALSCH("Auf das Boot wirkt überhaupt keine Kraft.", "Wind und Wasser drücken auf das Boot. Warum ändert sich die Geschwindigkeit trotzdem nicht?")], hint: "Das Boot wird weder schneller noch langsamer. Was folgt daraus für die Kräfte?", erklaerung: "Antrieb durch den Wind und Widerstand des Wassers sind gleich groß." },
    { frage: "Beim Tauziehen ziehen beide Mannschaften kräftig, aber das Seil bewegt sich nicht. Warum?", richtig: "Beide Zugkräfte sind gleich groß und entgegengesetzt.", falsch: [FALSCH("Keine Mannschaft übt eine Kraft aus.", "Alle ziehen kräftig am Seil. Warum bewegt es sich trotzdem nicht?"), FALSCH("Das Seil ist zu schwer, um sich zu bewegen.", "Würde eine Seite loslassen, bewegt sich das Seil sofort. Es liegt also an den Kräften.")], hint: "Das Seil bleibt in Ruhe. Wie groß müssen die beiden Kräfte im Vergleich sein?", erklaerung: "Zwei gleich große, entgegengesetzte Kräfte am Seil heben sich auf: Kräftegleichgewicht." },
    { frage: "Ein Kind sitzt still auf einer Schaukel. Warum bewegt sich die Schaukel nicht?", richtig: "Zugkraft der Seile und Gewichtskraft heben sich auf.", falsch: [FALSCH("Ein sitzendes Kind hat keine Gewichtskraft.", "Die Erde zieht das Kind auch im Sitzen an. Was hält es oben?"), FALSCH("Die Seile ziehen stärker, als die Erde zieht.", "Dann würde das Kind nach oben beschleunigt. Die Schaukel hängt aber still.")], hint: "Welche Kraft zieht nach unten? Was hält dagegen?", erklaerung: "Die Seile ziehen genauso stark nach oben, wie die Gewichtskraft nach unten zieht." },
  ];
  return poolAufgabe(pool, rng, "kraft-wirkung 3");
}

const NORMALKRAFT = [
  // bis 10 N
  { name: "Ein Lineal", wert: 1 },
  { name: "Eine Tafel Schokolade", wert: 1 },
  { name: "Ein Hühnerei", wert: 1 },
  { name: "Ein kleiner Apfel", wert: 1 },
  { name: "Ein Handy", wert: 2 },
  { name: "Ein Taschenbuch", wert: 3 },
  { name: "Ein volles Federmäppchen", wert: 3 },
  { name: "Eine Trinkflasche (0,5 l)", wert: 5 },
  { name: "Ein Paar Sportschuhe", wert: 8 },
  { name: "Eine Packung Mehl (1 kg)", wert: 10 },
  { name: "Ein Liter Milch", wert: 10 },
  // etwa 100 N
  { name: "Ein dickes Lexikon", wert: 30 },
  { name: "Ein Schulrucksack", wert: 50 },
  { name: "Ein Schlitten aus Holz", wert: 60 },
  { name: "Ein kleiner Hund", wert: 80 },
  { name: "Eine Kiste Mineralwasser", wert: 120 },
  { name: "Ein Mountainbike", wert: 140 },
  { name: "Ein gefüllter Kanister (20 l)", wert: 180 },
  { name: "Ein Sack Blumenerde (50 l)", wert: 200 },
  { name: "Ein voller Reisekoffer", wert: 200 },
  { name: "Ein Zementsack", wert: 250 },
  { name: "Ein Einkaufswagen voll", wert: 300 },
  // mehrere 1000 N
  { name: "Ein Motorrad", wert: 2500 },
  { name: "Ein Kleinwagen", wert: 10000 },
  { name: "Ein Lieferwagen", wert: 30000 },
  { name: "Ein Linienbus", wert: 150000 },
  { name: "Ein Lkw", wert: 400000 },
  { name: "Ein Elefant", wert: 40000 },
  { name: "Eine Lokomotive", wert: 800000 },
] as const;

function kraftNewton(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const groessen = [
      { name: "Kraft", einheit: "N" }, { name: "Energie", einheit: "J" }, { name: "Masse", einheit: "kg" }, { name: "Energiestromstärke", einheit: "W" },
      { name: "Zeit", einheit: "s" }, { name: "Weg", einheit: "m" }, { name: "Stromstärke", einheit: "A" },
    ];
    const paare = sample(rng, groessen, 4);
    return {
      intro: [{ t: "text", parts: ["Jede physikalische Größe hat eine eigene Einheit.", "Ordne die Einheiten den Größen zu."] }],
      steps: [schritt("Verbinde jede Größe mit ihrer Einheit.", [zuordnen(rng, paare.map((g) => ({ links: g.name, rechts: g.einheit, grund: `$${g.einheit}$ gehört zu einer anderen Größe, nicht ${zuGroesse(g.name)} ${g.name}.` })))], "Nimm eine Größe nach der anderen: Welche Einheit kennst du von Messgeräten, Typenschildern oder Verpackungen?", paare.map((g) => `${g.name}: $${g.einheit}$`).join(", "))],
      context: `kraft-newton 1 ${paare.map((g) => g.einheit).join("")}`,
    };
  }
  if (level === 2) {
    const k = koerbe(rng, ["bis 10 N", "über 10 N bis 1000 N", "über 1000 N"], NORMALKRAFT.map((g) => ({ text: g.name, korb: g.wert <= 10 ? 0 : g.wert <= 300 ? 1 : 2 })), 9,
      Object.fromEntries(NORMALKRAFT.map((g) => [g.name, "Wie viele Tafeln Schokolade (je etwa 1 N) wären ungefähr so schwer? Ein Kilogramm hat etwa 10 N Gewichtskraft."])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Kräfte im Alltag haben ganz verschiedene Größen.", "Eine Tafel Schokolade hat eine Masse von 100 g, ihre Gewichtskraft ist etwa 1 N."] }],
      steps: [schritt("Ordne jedes Beispiel dem richtigen Bereich zu.", [k], "Eine Tafel Schokolade (100 g) hat etwa 1 N Gewichtskraft, ein Kilogramm etwa 10 N, eine Tonne etwa 10 000 N.", "Bis 10 N: kleine Gegenstände. Etwa 100 N: Schulrucksack und Einkaufstasche. Mehrere 1000 N: Auto und Lkw.")],
      context: `kraft-newton 2 ${k.left.join("|")}`,
    };
  }
  const fall = pick(rng, NORMALKRAFT.filter((g) => g.wert >= 1 && g.wert <= 300));
  const a = schaetzen({ stufe: 3, frage: `Schätze die Gewichtskraft bei diesem Gegenstand: ${fall.name}.`, wert: fall.wert, einheit: "N", faktor: 3, vergleich: `${fall.name}: Die Gewichtskraft ist etwa ${deutsch(fall.wert)} N.`, bezug: [{ name: "Tafel Schokolade", wert: 1, einheit: "N" }] }, rng);
  return { intro: a.intro, steps: a.steps, context: `kraft-newton 3 ${fall.name}` };
}

interface SkalaEigen { geraet: SkalaGeraet; wert: number; teil: number; einheit: string; symbol: string; name: string; caption?: string }

const leseFeld = (s: SkalaEigen, units?: string[]): Content => ({ t: "groesse", draw: { gap: "groesse", answer: s.wert, unit: s.einheit, unitMode: "any", absTolerance: Number((s.teil * 0.5 * 1.001).toPrecision(6)), label: `$${s.symbol} =$`, units: units ?? [s.einheit, "N", "kg", "g", "m"] } });
const skalaBild = (s: SkalaEigen): Content => ({ t: "skala", geraet: s.geraet, ...(s.caption ? { caption: s.caption } : {}) });

function kraftmesserEigen(rng: Rng, max: number, teil: number, zahlenJe: number): SkalaEigen {
  const n = Math.round(max / teil);
  const k = between(rng, 3, n - 3);
  const wert = Number((k * teil).toPrecision(6));
  return { geraet: { art: "kraftmesser", einheit: "N", max, teil, zahlenJe, wert }, wert, teil, einheit: "N", symbol: "F", name: "Kraft", caption: `Skala von 0 bis ${deutsch(max)} N` };
}

function kraftKraftmesser(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = kraftmesserEigen(rng, 5, 0.1, 5);
    return {
      intro: [{ t: "text", parts: ["An einem Kraftmesser hängt ein Wägestück."] }, skalaBild(s)],
      steps: [schritt("Lies die Kraft ab.", [leseFeld(s, ["N", "kg"])], "Gehe vom letzten Strich mit Zahl bis zur roten Marke und zähle die kleinen Striche.", `Die rote Marke steht bei $${deutsch(s.wert)}$ N.`)],
      context: `kraft-kraftmesser 1 ${s.wert}`,
    };
  }
  if (level === 2) {
    const s = kraftmesserEigen(rng, 10, 0.2, 5);
    return {
      intro: [{ t: "text", parts: ["An einem Kraftmesser hängt ein Wägestück."] }, skalaBild(s)],
      steps: [
        schritt("Wie groß ist ein kleiner Skalenteil?", [{ t: "groesse", draw: { gap: "groesse", answer: s.teil, unit: "N", unitMode: "any", absTolerance: s.teil * 0.011, label: "$1\\,\\mathrm{Teil} =$", units: ["N", "kg"] } }], "Zähle die kleinen Striche zwischen zwei Zahlen und teile den Unterschied der Zahlen durch ihre Anzahl.", `Ein kleiner Skalenteil ist $${deutsch(s.teil)}$ N. Die Ablesegenauigkeit ist ein halbes Skalenteil.`),
        schritt("Lies die Kraft ab.", [leseFeld(s, ["N", "kg"])], "Gehe vom letzten Strich mit Zahl bis zur roten Marke und zähle die Skalenteile.", `Die rote Marke steht bei $${deutsch(s.wert)}$ N.`),
      ],
      context: `kraft-kraftmesser 2 ${s.wert} ${s.teil}`,
    };
  }
  const s = kraftmesserEigen(rng, 5, 0.1, 5);
  const pool: Frage[] = [
    { frage: "Der Kraftmesser zeigt vor dem Einhängen 0,4 N an, obwohl nichts daran hängt. Was tust du?", richtig: "Die Nullmarke auf 0 einstellen.", falsch: [FALSCH("Einen größeren Messbereich wählen.", "Der Messbereich ist nicht das Problem. Was zeigt das Gerät, wenn nichts daran hängt?"), FALSCH("Messen und den Wert so aufschreiben.", "Dann ist jeder Messwert um 0,4 N zu groß. Was muss vor dem Messen stimmen?")], hint: "Was sollte ein Kraftmesser anzeigen, an dem nichts hängt?", erklaerung: "Die Nullstellung wird korrigiert, sonst ist jeder Wert um den Nullfehler verschoben." },
    { frage: "Der Kraftmesser zeigt 0,4 N, obwohl nichts daran hängt. Wie groß ist der Nullfehler?", richtig: "0,4 N.", falsch: [FALSCH("0 N, weil nichts daran hängt.", "Die Anzeige ist nicht null. Genau das ist der Nullfehler."), FALSCH("4 N, weil die Skala bis 5 N reicht.", "Die Anzeige steht bei 0,4 N, nicht bei 4 N.")], hint: "Lies den Wert ab, den das Gerät ohne Last zeigt.", erklaerung: "Der Nullfehler ist die Anzeige ohne Last: 0,4 N." },
    { frage: "Warum liest man am Kraftmesser auf Augenhöhe ab?", richtig: "Schräg gesehen liest man falsch ab.", falsch: [FALSCH("Weil man dann die Skala besser sieht.", "Es geht nicht um die Sicht, sondern um den Winkel des Blicks."), FALSCH("Weil der Zeiger dann näher liegt.", "Der Abstand ändert nichts. Der Blickwinkel entscheidet.")], hint: "Was passiert mit der scheinbaren Position des Zeigers, wenn du schräg schaust?", erklaerung: "Schräg betrachtet erscheint der Zeiger versetzt. Auf Augenhöhe liest du richtig ab." },
    { frage: "Ein Kraftmesser hat den Messbereich 0 bis 5 N. Du misst etwa 8 N. Was passiert?", richtig: "Der Zeiger schlägt am Ende an.", falsch: [FALSCH("Das Gerät zeigt 8 N an.", "Der Zeiger kann nicht über das Skalenende hinaus. Der Wert ist nicht ablesbar."), FALSCH("Das Gerät zeigt 0 N an.", "Der Zeiger schlägt an den Anschlag, nicht auf null.")], hint: "Was ist größer: der Messwert oder das Ende der Skala?", erklaerung: "Ein zu großer Wert schlägt an. Größeren Messbereich wählen." },
    { frage: "Zwei Kinder messen dieselbe Kraft. Warum können die Werte leicht verschieden sein?", richtig: "Beim Ablesen geht man auf ein halbes Skalenteil genau.", falsch: [FALSCH("Weil Kraft keine physikalische Größe ist.", "Kraft ist eine Größe. Die Ablesegenauigkeit begrenzt die Genauigkeit."), FALSCH("Weil jeder Kraftmesser eine andere Einheit hat.", "Alle zeigen Newton. Der Unterschied kommt vom Ablesen.")], hint: "Wie genau kannst du zwischen zwei Strichen höchstens ablesen?", erklaerung: "Die Ablesegenauigkeit ist ein halber Skalenteil." },
    { frage: "Der Kraftmesser zeigt 0,4 N ohne Last. Eine Feder zieht mit 3,0 N. Wie groß ist die Kraft der Feder?", richtig: "2,6 N.", falsch: [FALSCH("3,4 N, weil der Nullfehler dazukommt.", "Der Nullfehler wird abgezogen, nicht addiert."), FALSCH("3,0 N, weil die Anzeige den Wert schon korrigiert.", "Die Anzeige zeigt 3,0 N, enthält aber den Nullfehler von 0,4 N.")], hint: "Was zeigt das Gerät, bevor die Feder zieht? Gehört dieser Anteil zur Federkraft?", erklaerung: "3,0 N minus 0,4 N ergibt 2,6 N." },
    { frage: "Warum hat die Skala eines Kraftmessers überall gleiche Abstände?", richtig: "Die Dehnung der Feder ist proportional zur Kraft.", falsch: [FALSCH("Die Feder dehnt sich bei jeder Kraft gleich weit.", "Dann stünde der Zeiger immer an derselben Stelle. Wie hängen Kraft und Dehnung zusammen?"), FALSCH("Die Dehnung wächst mit der Kraft immer schneller.", "Dann würden die Abstände auf der Skala nach unten immer größer. Wie hängen Kraft und Dehnung bei einer Feder zusammen?")], hint: "Wie hängt die Dehnung der Feder von der Kraft ab?", erklaerung: "Die Feder dehnt sich proportional zur Kraft, deshalb ist die Skala gleichmäßig geteilt." },
    { frage: "Warum ist ein Kraftmesser keine Waage?", richtig: "Er misst Kraft in N, die Waage Masse in kg.", falsch: [FALSCH("Beide messen dasselbe, nur in anderen Einheiten.", "Die Einheiten N und kg gehören zu verschiedenen Größen."), FALSCH("Eine Waage ist genauer als ein Kraftmesser.", "Die Größen sind verschieden: Kraft und Masse.")], hint: "Welche Einheit steht an der Waage, welche am Kraftmesser?", erklaerung: "Der Kraftmesser misst Kraft, die Waage Masse." },
    { frage: "Du willst die Gewichtskraft eines Steins messen. Welches Gerät nimmst du?", richtig: "Einen Kraftmesser.", falsch: [FALSCH("Eine Waage in kg.", "Die Waage zeigt die Masse. Die Gewichtskraft misst du in N."), FALSCH("Ein Lineal.", "Ein Lineal misst Länge, keine Kraft.")], hint: "In welcher Einheit gibt man eine Gewichtskraft an, und welches Gerät zeigt diese Einheit?", erklaerung: "Die Gewichtskraft wird mit dem Kraftmesser in Newton gemessen." },
  ];
  const f = pick(rng, pool);
  return {
    intro: [{ t: "text", parts: ["An einem Kraftmesser hängt ein Wägestück."] }, skalaBild(s)],
    steps: [
      schritt("Lies die Kraft ab.", [leseFeld(s, ["N", "kg"])], "Gehe vom letzten Strich mit Zahl bis zur roten Marke und zähle die Skalenteile.", `Die rote Marke steht bei $${deutsch(s.wert)}$ N.`),
      schritt(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint ?? "Überlege, was in dieser Situation wirklich passiert.", f.erklaerung),
    ],
    context: `kraft-kraftmesser 3 ${s.wert}`,
  };
}

const FEDERFAELLE = [
  { F1: 1, s1: 2, F2: 2, s2: 4 },
  { F1: 1, s1: 2.5, F2: 2, s2: 5 },
  { F1: 2, s1: 3, F2: 4, s2: 6 },
  { F1: 2, s1: 4, F2: 3, s2: 6 },
  { F1: 1, s1: 3, F2: 3, s2: 9 },
  { F1: 2, s1: 2, F2: 5, s2: 5 },
  { F1: 3, s1: 2, F2: 6, s2: 4 },
  { F1: 1, s1: 1.5, F2: 4, s2: 6 },
  { F1: 2, s1: 5, F2: 4, s2: 10 },
  { F1: 3, s1: 3, F2: 8, s2: 8 },
  { F1: 1, s1: 4, F2: 3, s2: 12 },
  { F1: 2, s1: 6, F2: 3, s2: 9 },
  { F1: 2, s1: 8, F2: 4, s2: 16 },
  { F1: 1, s1: 5, F2: 3, s2: 15 },
  { F1: 4, s1: 2, F2: 8, s2: 4 },
  { F1: 4, s1: 5, F2: 8, s2: 10 },
  { F1: 5, s1: 2, F2: 10, s2: 4 },
  { F1: 5, s1: 2.5, F2: 10, s2: 5 },
  { F1: 3, s1: 6, F2: 5, s2: 10 },
  { F1: 2, s1: 1, F2: 6, s2: 3 },
  { F1: 3, s1: 4, F2: 6, s2: 8 },
  { F1: 1, s1: 3.5, F2: 2, s2: 7 },
  { F1: 4, s1: 8, F2: 6, s2: 12 },
  { F1: 5, s1: 5, F2: 8, s2: 8 },
  { F1: 6, s1: 3, F2: 10, s2: 5 },
  { F1: 2, s1: 7, F2: 4, s2: 14 },
] as const;

function federProportional(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, FEDERFAELLE);
    return {
      intro: [{ t: "text", parts: ["Eine Feder wird mit verschiedenen Kräften gedehnt. Die Messwerte stehen in der Tabelle."] }],
      steps: [schritt(`Ergänze die Dehnung bei $${deutsch(f.F2)}$ N.`, [{ t: "table", head: [["F in N"], ["s in cm"]], rows: [[[deutsch(f.F1)], [deutsch(f.s1)]], [[deutsch(f.F2)], [zahlGap(f.s2, { unit: "cm", decimal: true, relTolerance: 0.02 })]]] }], "Wievielmal so groß ist die Kraft in der zweiten Zeile? Was folgt daraus für die Dehnung?", `Kraft und Dehnung sind proportional. Bei $${deutsch(f.F2)}$ N ist die Feder um $${deutsch(f.s2)}$ cm gedehnt.`)],
      context: `feder-proportional 1 ${f.F1}${f.F2}`,
    };
  }
  if (level === 2) {
    const f = pick(rng, FEDERFAELLE);
    const [m1, m2] = sample(rng, [2, 3, 4, 5, 6].filter((m) => m * f.F1 !== f.F2), 2) as [number, number];
    const sGap = (w: number) => zahlGap(w, { unit: "cm", decimal: true, relTolerance: 0.02 });
    const fGap = (w: number) => zahlGap(w, { unit: "N", decimal: true, relTolerance: 0.02 });
    return {
      intro: [{ t: "text", parts: ["Eine Feder wird mit verschiedenen Kräften gedehnt. Die Feder wird nicht überdehnt."] }],
      steps: [
        schritt("Ergänze die fehlenden Werte in der Tabelle.", [{ t: "table", head: [["F in N"], ["s in cm"]], rows: [
          [[deutsch(f.F1)], [deutsch(f.s1)]], [[deutsch(f.F2)], [sGap(f.s2)]], [[deutsch(m1 * f.F1)], [sGap(m1 * f.s1)]], [[fGap(m2 * f.F1)], [deutsch(m2 * f.s1)]],
        ] }], "Die erste Zeile ist vollständig. Wievielmal so groß ist die Kraft oder die Dehnung in den anderen Zeilen?",
          `Kraft und Dehnung sind proportional: ${deutsch(f.F1)} N gehören zu ${deutsch(f.s1)} cm.\nBei ${deutsch(f.F2)} N sind es ${deutsch(f.s2)} cm, bei ${deutsch(m1 * f.F1)} N sind es ${deutsch(m1 * f.s1)} cm, und ${deutsch(m2 * f.s1)} cm gehören zu ${deutsch(m2 * f.F1)} N.`),
      ],
      context: `feder-proportional 2 ${f.F1}${f.F2} ${m1}${m2}`,
    };
  }
  const pool: Frage[] = [
    { frage: "Eine Feder wird mit 2 N gedehnt: 4 cm. Was gilt für 6 N, solange die Feder nicht überdehnt ist?", richtig: "Die Dehnung ist 12 cm.", falsch: [FALSCH("Die Dehnung ist 8 cm.", "Die Dehnung ist proportional zur Kraft: 6 N sind dreimal 2 N, also dreimal 4 cm."), FALSCH("Die Dehnung ist 24 cm.", "24 cm wäre sechsmal 4 cm, das entspricht 12 N.")], hint: "Wie oft passt 2 N in 6 N?", erklaerung: "Proportional bedeutet: dreifache Kraft, dreifache Dehnung." },
    { frage: "Bei welcher Kraft wächst die Dehnung nicht mehr proportional?", richtig: "Wenn die Feder überdehnt wird.", falsch: [FALSCH("Bei Kräften unter 1 N.", "Kleine Kräfte überdehnen eine Feder nicht. Wann bleibt sie nach dem Entlasten verformt?"), FALSCH("Nur bei sehr kleinen Kräften.", "Kleine Kräfte sind der Proportionalbereich. Der Bruch kommt bei großen Kräften.")], hint: "Wann bleibt eine Feder nach dem Entlasten nicht mehr ihre alte Form?", erklaerung: "Hinter der elastischen Grenze bleibt die Feder verformt." },
    { frage: "Zwei Federn: A dehnt sich bei 1 N um 2 cm, B bei 1 N um 5 cm. Welche ist härter?", richtig: "A, denn sie dehnt sich weniger.", falsch: [FALSCH("B, denn sie dehnt sich mehr.", "Mehr Dehnung bei gleicher Kraft bedeutet weicher, nicht härter."), FALSCH("Beide gleich hart, denn die Kraft ist gleich.", "Die Dehnung unterscheidet sich. Härte ist Kraft durch Dehnung.")], hint: "Härte ist die Kraft, die man für 1 cm Dehnung braucht.", erklaerung: "A braucht mehr Kraft je Zentimeter, ist also härter." },
    { frage: "Ein Gummiband wird gedehnt. Warum gilt hier das hookesche Gesetz nur näherungsweise?", richtig: "Gummi dehnt sich nicht proportional zur Kraft.", falsch: [FALSCH("Gummi reißt schon bei kleinen Kräften.", "Ein Gummiband hält einiges aus. Wachsen Kraft und Dehnung im gleichen Verhältnis?"), FALSCH("Gummi dehnt sich bei jeder Kraft gleich weit.", "Mit mehr Kraft wird das Band länger. Aber wächst die Dehnung im gleichen Verhältnis wie die Kraft?")], hint: "Vergleiche: Wird die Dehnung bei doppelter Kraft genau doppelt so groß?", erklaerung: "Gummi zeigt kein streng proportionales Verhalten." },
    { frage: "Zwei Federn haben dieselbe Federhärte. Was gilt?", richtig: "Bei gleicher Kraft dehnen sie sich gleich weit.", falsch: [FALSCH("Die härtere Feder dehnt sich mehr.", "Gleiche Härte bedeutet gleiche Dehnung bei gleicher Kraft."), FALSCH("Die Dehnung ist immer doppelt so groß wie die Kraft.", "Die Dehnung hängt von der Federhärte ab, nicht vom Faktor 2.")], hint: "Gleiche Steigung im F-s-Diagramm bedeutet was?", erklaerung: "Gleiche Härte, gleiche Dehnung bei gleicher Kraft." },
    { frage: "Warum ist die F-s-Kurve einer idealen Feder eine Ursprungsgerade?", richtig: "Dehnung und Kraft sind proportional.", falsch: [FALSCH("Weil die Feder bei 0 N schon gedehnt ist.", "Bei 0 N ist die Dehnung 0, die Gerade geht durch den Ursprung."), FALSCH("Weil die Kraft immer quadratisch wächst.", "Die Kraft wächst linear, nicht quadratisch.")], hint: "Was gilt bei F = 0?", erklaerung: "Proportional und ohne Anfangsdehnung ergibt eine Ursprungsgerade." },
    { frage: "Eine Feder dehnt sich bei 4 N um 8 cm. Welche Kraft ist für eine Dehnung um 12 cm nötig?", richtig: "6 N.", falsch: [FALSCH("8 N.", "12 cm ist das 1,5-Fache von 8 cm. 4 N mal 1,5 ergibt 6 N."), FALSCH("16 N.", "16 N würde die vierfache Dehnung bewirken.")], hint: "Berechne zuerst die Federhärte oder nutze den Dreisatz.", erklaerung: "D = 4 N : 8 cm = 0,5 N/cm. Für 12 cm braucht man 0,5 N/cm · 12 cm = 6 N." },
    { frage: "Feder 1 hat D = 0,5 N/cm, Feder 2 hat D = 2 N/cm. An beide wird eine Last von 4 N gehängt. Welche Feder dehnt sich weiter?", richtig: "Feder 1, sie dehnt sich um 8 cm.", falsch: [FALSCH("Feder 2, denn sie hat eine größere Zahl.", "Größeres D bedeutet härtere Feder und damit weniger Dehnung."), FALSCH("Beide dehnen sich exakt gleich weit.", "Verschiedene Federhärten führen bei gleicher Last zu unterschiedlichen Dehnungen.")], hint: "Rechne s = F / D für beide Federn aus.", erklaerung: "Feder 1 dehnt sich um 4/0,5 = 8 cm, Feder 2 nur um 4/2 = 2 cm." },
    { frage: "Im F-s-Diagramm sind zwei Geraden dargestellt. Gerade I verläuft steiler als Gerade II. Welche Feder ist weicher?", richtig: "Feder II, sie dehnt sich bei gleicher Kraft mehr.", falsch: [FALSCH("Feder I, ihre Gerade ist steiler.", "Steiler heißt: mehr Kraft für dieselbe Dehnung. Ist das weich oder hart?"), FALSCH("Beide, die Steigung sagt nichts über die Härte.", "Die Steigung ist Kraft durch Dehnung. Was bedeutet eine kleinere Steigung für die Feder?")], hint: "Lies an beiden Geraden ab: Wie viel Kraft braucht man jeweils für 1 cm Dehnung?", erklaerung: "Flachere Steigung bedeutet weniger Kraft je Dehnung, also eine weichere Feder." },
    { frage: "Was passiert mit der Dehnung einer Feder, wenn man die anhängende Masse verdreifacht?", richtig: "Die Dehnung verdreifacht sich.", falsch: [FALSCH("Die Dehnung verneunfacht sich.", "Der Zusammenhang ist linear, nicht quadratisch."), FALSCH("Die Dehnung bleibt unverändert.", "Größere Masse bedeutet größere Gewichtskraft und damit größere Dehnung.")], hint: "Wie ändert sich die Gewichtskraft mit der Masse, und wie die Dehnung mit der Kraft?", erklaerung: "Dreifache Last bewirkt die dreifache Dehnung." },
    { frage: "Eine Feder wird durch eine Kraft von 1 N um 3 cm gedehnt. Wie weit dehnt sie sich bei 0,5 N?", richtig: "Um 1,5 cm.", falsch: [FALSCH("Um 3 cm.", "Halbe Kraft bedeutet halbe Dehnung."), FALSCH("Um 0,5 cm.", "Bei Proportionalität entspricht der halben Kraft auch die halbe Dehnung, also 1,5 cm.")], hint: "Wievielmal so groß ist 0,5 N im Vergleich zu 1 N?", erklaerung: "0,5 N · 3 cm / 1 N = 1,5 cm." },
    { frage: "Was unterscheidet die Ruhelänge einer Feder von ihrer Dehnung?", richtig: "Die Dehnung ist nur die Verlängerung durch die Last.", falsch: [FALSCH("Ruhelänge und Dehnung bezeichnen immer denselben Wert.", "Dehnung ist nur die Differenz: Gesamtlänge minus Ruhelänge."), FALSCH("Die Ruhelänge wird in Newton gemessen.", "Längen werden in cm oder m gemessen.")], hint: "Dehnung s = Gesamtlänge l minus Anfangslänge l_0.", erklaerung: "Dehnung ist nur die Längenänderung Δl = s." },
    { frage: "Warum darf man beim hookeschen Gesetz nur den Längenzuwachs s und nicht die Gesamtlänge l einsetzen?", richtig: "Nur der Zuwachs ist proportional zur Kraft.", falsch: [FALSCH("Weil die Gesamtlänge bei Belastung kleiner wird.", "Zugfedern werden bei Belastung länger, nicht kürzer."), FALSCH("Weil die Ruhelänge immer 0 cm beträgt.", "Reale Federn haben im unbelasteten Zustand eine messbare Eigenlänge.")], hint: "Ohne Kraft ist die Dehnung 0 cm, aber die Feder hat schon eine Länge.", erklaerung: "Nur die Verlängerung s geht durch den Ursprung: F = D · s." },
  ];
  return poolAufgabe(pool, rng, "feder-proportional 3");
}

/** feder-diagramm: Stufe 1 und 2 Steigung = Federhärte (Steigungsdreieck); Stufe 3 Vergleich zweier Federn im selben Diagramm (Katalog). */
const FEDER_GERADEN: { D: number; x: number }[] = [{ D: 0.5, x: 8 }, { D: 0.75, x: 8 }, { D: 1, x: 6 }, { D: 1.5, x: 4 }, { D: 2, x: 4 }, { D: 2.5, x: 2 }];

function federDiagramm(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const [a, b] = sample(rng, FEDER_GERADEN, 2) as [(typeof FEDER_GERADEN)[number], (typeof FEDER_GERADEN)[number]];
    const koord = {
      t: "coord", xMin: 0, xMax: 9, xStep: 1, xLabelEvery: 1, yMin: 0, yMax: 9, yStep: 1, yLabelEvery: 1,
      xLabel: "$s$ in $\\mathsf{cm}$", yLabel: "$F$ in $\\mathsf{N}$",
      lines: [{ points: [[0, 0], [a.x, a.D * a.x]], label: "A" }, { points: [[0, 0], [b.x, b.D * b.x]], label: "B", color: "accent" }],
    } as unknown as Content;
    const feld = (g: (typeof FEDER_GERADEN)[number], name: string) => groesseFeld(g.D, "N/cm", `$D_{\\text{${name}}} =$`, { rel: 0.03, units: ["N/cm", "N/m"], fehler: [{ wert: 1 / g.D, frage: "Du hast Dehnung durch Kraft gerechnet. Die Federhärte gibt an, wie viel Kraft man für 1 cm Dehnung braucht.", tag: "Kehrwert" }] });
    const hart = a.D > b.D ? "A" : "B", weich = hart === "A" ? "B" : "A";
    return {
      intro: [{ t: "text", parts: ["Zwei Federn A und B werden mit verschiedenen Kräften belastet. Das Diagramm zeigt für beide die Kraft über der Dehnung."] }, koord],
      steps: [
        schritt("Bestimme die Federhärte beider Federn mit Einheit.", [feld(a, "A"), feld(b, "B")],
          "Wähle auf jeder Geraden einen Punkt, an dem du Kraft und Dehnung gut ablesen kannst. Wie viel Kraft gehört dort zu 1 cm Dehnung?",
          `$D_{\\text{A}} = \\frac{${deutsch(a.D * a.x)}\\,\\mathsf{N}}{${a.x}\\,\\mathsf{cm}} = ${deutsch(a.D)}\\,\\mathsf{\\tfrac{N}{cm}}$\n$D_{\\text{B}} = \\frac{${deutsch(b.D * b.x)}\\,\\mathsf{N}}{${b.x}\\,\\mathsf{cm}} = ${deutsch(b.D)}\\,\\mathsf{\\tfrac{N}{cm}}$`),
        schritt("Welche Feder ist härter?", [wahl(rng, `Feder ${hart}`, [
          { text: `Feder ${weich}`, grund: `Vergleiche bei derselben Dehnung: Welche Feder braucht mehr Kraft?` },
          { text: "Beide sind gleich hart.", grund: "Die Geraden haben verschiedene Steigungen. Was bedeutet das für die Federhärte?" },
        ])], "Härter heißt: Für dieselbe Dehnung braucht man mehr Kraft. Welche Gerade ist steiler?",
          `Feder ${hart} hat die größere Federhärte, ihre Gerade ist steiler. Bei gleicher Kraft dehnt sie sich weniger.`),
      ],
      context: `feder-diagramm 3 ${a.D} ${b.D}`,
    };
  }
  const a = steigungFlaeche({
aufgabe: "Eine Feder wird mit verschiedenen Kräften belastet. Das Diagramm zeigt die Kraft über der Dehnung.",
    eigeneFormen: FEDER_GERADEN.map((g): Pt[] => [[0, 0], [g.x, g.D * g.x]]),
    stufe: level,
    art: "steigung",
    x: { symbol: "s", name: "Dehnung", einheit: "cm", schritt: pick(rng, [1, 2]) },
    y: { symbol: "F", name: "Kraft", einheit: "N", schritt: pick(rng, [0.5, 1, 2]) },
    ergebnis: { symbol: "D", name: "Federhärte", einheit: "N/cm", units: ["N/cm", "N/m"] },
    deutung: {
      frage: "Was bedeutet die Steigung der Geraden?",
      richtig: "Die Steigung ist die Federhärte ¤D¤.",
      falsch: [FALSCH("Die Steigung ist die Dehnung ¤s¤.", "Die Dehnung steht auf der waagerechten Achse. Die Steigung ist Kraft durch Dehnung."), FALSCH("Die Steigung ist die Kraft ¤F¤.", "Die Kraft steht auf der senkrechten Achse. Die Steigung ist der Quotient aus beiden.")],
    },
  }, rng);
  return { intro: a.intro, steps: a.steps, context: `feder-diagramm ${level}` };
}

function federHooke(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const D = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
    const s = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
    return rechne({
      kontext: `feder-hooke 1 ${D}${s}`,
      aufgabe: `Eine Feder hat die Federhärte $${deutsch(D)}$ N/cm. Wie groß ist die Kraft, wenn die Feder $${deutsch(s)}$ cm gedehnt wird?`,
      gegeben: [G("D", "Federhärte", D, "N/cm"), G("s", "Dehnung", s, "cm")],
      gesucht: ["F", "Kraft", "N"],
      formel: F("F = D · s", "D*s", ["F", "D", "s"], [FALSCH("F = D/s", "Die Kraft ist Federhärte mal Dehnung, nicht geteilt."), FALSCH("F = s/D", "Verwechselt: oben steht die Dehnung, unten die Federhärte.")]),
      antwort: "Die Kraft beträgt {wert}.",
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const D = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
    const s = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
    const Fz = Number((D * s).toPrecision(6));
    const gesuchtS = rng() < 0.5;
    return rechne({
      kontext: `feder-hooke 2 ${D}${s}${gesuchtS}`,
      aufgabe: gesuchtS
        ? `Eine Feder mit der Federhärte $${deutsch(D)}$ N/cm wird mit $${deutsch(Fz)}$ N belastet. Wie weit wird sie gedehnt?`
        : `Eine Feder wird mit $${deutsch(Fz)}$ N belastet und dehnt sich $${deutsch(s)}$ cm. Wie groß ist die Federhärte?`,
      gegeben: gesuchtS ? [G("D", "Federhärte", D, "N/cm"), G("F", "Kraft", Fz, "N")] : [G("F", "Kraft", Fz, "N"), G("s", "Dehnung", s, "cm")],
      gesucht: gesuchtS ? ["s", "Dehnung", "cm"] : ["D", "Federhärte", "N/cm"],
      formel: F("F = D · s", "D*s", ["F", "D", "s"], [FALSCH("F = D/s", "Die Kraft ist Federhärte mal Dehnung."), FALSCH("F = s/D", "Verwechselt: die Kraft steht oben.")], gesuchtS ? "F/D" : "F/s"),
      antwort: gesuchtS ? "Die Dehnung beträgt {wert}." : "Die Federhärte beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
      tipp: gesuchtS ? "Teile die Kraft durch die Federhärte." : "Teile die Kraft durch die Dehnung.",
    }, level, rng);
  }
  const D = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
  const s = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
  const Fz = Number((D * s).toPrecision(6));
  const g = rechne({
    kontext: `feder-hooke 3 ${D}${s}`,
    aufgabe: `Eine Feder hat die Federhärte $${deutsch(D)}$ N/cm. Sie wird mit $${deutsch(Fz)}$ N belastet. Wie weit wird sie gedehnt?`,
    gegeben: [G("D", "Federhärte", D, "N/cm"), G("F", "Kraft", Fz, "N")],
    gesucht: ["s", "Dehnung", "cm"],
    formel: F("F = D · s", "D*s", ["F", "D", "s"], [FALSCH("F = D/s", "Die Kraft ist Federhärte mal Dehnung."), FALSCH("F = s/D", "Verwechselt: die Kraft steht oben.")], "F/D"),
    antwort: "Die Dehnung beträgt {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Teile die Kraft durch die Federhärte. Die Einheit bleibt cm.",
  }, 3, rng);
  const u = einheitUmrechnen({ stufe: 3, wert: D, von: "N/cm", nach: "N/m", symbol: "D" }, rng);
  return { intro: g.intro, steps: [...g.steps, ...u.steps], context: `feder-hooke 3 ${D}${s}` };
}

/** Stufe 2: Gummiband gegen Stahlfeder (Katalog) */
const GUMMI_STAHL: Frage[] = [
  { frage: "Ein Gummiband wird mit 1 N, 2 N und 3 N belastet. Die Dehnung ist 4 cm, 9 cm und 15 cm. Was folgerst du?", richtig: "Es folgt nicht dem hookeschen Gesetz.", falsch: [FALSCH("Es folgt dem hookeschen Gesetz.", "Prüfe: Wird die Dehnung bei doppelter Kraft genau doppelt so groß?"), FALSCH("Es ist bei 3 N schon gerissen.", "Ein gerissenes Band dehnt sich nicht weiter um einen festen Wert. Vergleiche Kraft und Dehnung.")], hint: "Vergleiche die Dehnung bei 2 N mit der doppelten Dehnung bei 1 N.", erklaerung: "Bei 2 N müssten es 8 cm sein, gemessen sind 9 cm: Gummi dehnt sich nicht proportional." },
  { frage: "Welche Feder eignet sich besser für einen Kraftmesser?", richtig: "Eine Stahlfeder.", falsch: [FALSCH("Ein Gummiband.", "Ein Gummiband dehnt sich nicht proportional. Wie sähe dann die Skala aus?"), FALSCH("Beide gleich gut.", "Für eine gleichmäßige Skala muss die Dehnung proportional zur Kraft sein. Gilt das für beide?")], hint: "Die Skala soll gleichmäßig geteilt sein. Welche Feder dehnt sich proportional zur Kraft?", erklaerung: "Eine Stahlfeder dehnt sich über einen großen Bereich proportional, die Skala ist gleichmäßig geteilt." },
  { frage: "Warum baut man einen Kraftmesser nicht mit einem Gummiband?", richtig: "Die Skala wäre ungleichmäßig geteilt.", falsch: [FALSCH("Gummi ist zu leicht dafür.", "Die Masse spielt keine Rolle. Wie hängt die Dehnung des Gummis von der Kraft ab?"), FALSCH("Gummi lässt sich nicht dehnen.", "Gummi lässt sich gut dehnen. Wächst die Dehnung aber im gleichen Verhältnis wie die Kraft?")], hint: "Die Skala braucht gleiche Abstände für gleiche Kraftunterschiede. Schafft das ein Gummiband?", erklaerung: "Ein Gummiband dehnt sich nicht proportional, gleiche Kraftunterschiede gäben verschiedene Abstände." },
  { frage: "Welcher Werkstoff eignet sich für eine Messfeder, die lange genau bleiben soll?", richtig: "Federstahl.", falsch: [FALSCH("Blei.", "Blei verformt sich schon bei kleiner Kraft bleibend. Federt es zurück?"), FALSCH("Gummi.", "Gummi dehnt sich nicht proportional zur Kraft. Wäre die Skala gleichmäßig?")], hint: "Welcher Werkstoff federt auch nach vielen Dehnungen genau in die alte Form zurück?", erklaerung: "Federstahl hat einen großen Bereich, in dem er elastisch und proportional bleibt." },
  { frage: "Ein Expander aus Gummi wird immer stärker gezogen. Wie sieht sein F-s-Diagramm aus?", richtig: "Eine gekrümmte Linie.", falsch: [FALSCH("Eine Ursprungsgerade.", "Eine Ursprungsgerade hieße: Dehnung proportional zur Kraft. Gilt das für Gummi?"), FALSCH("Eine waagerechte Linie.", "Dann bliebe die Kraft gleich, egal wie weit man zieht. Spürst du das beim Expander?")], hint: "Ist die Dehnung von Gummi proportional zur Kraft?", erklaerung: "Gummi dehnt sich nicht proportional, deshalb ist sein F-s-Diagramm keine Gerade." },
  { frage: "Ein Haargummi wird mit 2 N um 5 cm gedehnt, mit 4 N um 12 cm. Gilt hier das hookesche Gesetz?", richtig: "Nein, 12 cm sind mehr als das Doppelte.", falsch: [FALSCH("Ja, weil 12 cm größer als 5 cm sind.", "Mehr Dehnung allein reicht nicht. Wird sie bei doppelter Kraft genau doppelt so groß?"), FALSCH("Ja, Gummi folgt immer dem Gesetz.", "Rechne nach: Welche Dehnung müsste bei 4 N herauskommen?")], hint: "Welche Dehnung müsste bei doppelter Kraft herauskommen?", erklaerung: "Proportional wären 10 cm. Gemessen sind 12 cm, also gilt das hookesche Gesetz nicht." },
  { frage: "Gummiband: 1 N → 3 cm, 2 N → 7 cm. Stahlfeder: 1 N → 2 cm, 2 N → 4 cm. Was gilt?", richtig: "Nur die Stahlfeder ist proportional.", falsch: [FALSCH("Nur das Gummiband ist proportional.", "Prüfe beim Gummiband: Sind 7 cm das Doppelte von 3 cm?"), FALSCH("Beide sind proportional.", "Vergleiche bei beiden: Verdoppelt sich die Dehnung mit der Kraft?")], hint: "Verdoppelt sich die Dehnung, wenn sich die Kraft verdoppelt?", erklaerung: "Stahlfeder: 2 cm und 4 cm, also proportional. Gummiband: 3 cm und 7 cm, also nicht proportional." },
  { frage: "Ein Gummiband war lange stark gedehnt. Danach ist es ohne Last etwas länger als vorher. Was zeigt das?", richtig: "Es ist bleibend verformt.", falsch: [FALSCH("Es ist jetzt eine ideale Feder.", "Eine ideale Feder geht ohne Last genau in die alte Länge zurück. Tut das Band das?"), FALSCH("Es ist härter geworden.", "Die Länge ohne Last hat sich geändert. Was sagt das über die Verformung?")], hint: "Geht das Band ohne Last in seine alte Länge zurück?", erklaerung: "Ein Teil der Verformung bleibt: Das Band ist nicht mehr vollständig elastisch." },
];

/** Stufe 3: Begründen, wann man hookesch rechnen darf (Katalog) */
const HOOKE_GRENZE: Frage[] = [
  { frage: "Eine Feder wird immer stärker belastet. Ab wann gilt das hookesche Gesetz nicht mehr?", richtig: "Hinter der elastischen Grenze.", falsch: [FALSCH("Schon bei der ersten Dehnung.", "Kleine Dehnungen sind proportional. Wann bleibt die Feder nach dem Entlasten verformt?"), FALSCH("Erst wenn die Feder reißt.", "Schon vor dem Reißen gibt es einen Bereich, in dem sie nicht mehr zurückfedert.")], hint: "Wann bleibt die Feder nach dem Entlasten verformt?", erklaerung: "Hinter der elastischen Grenze bleibt die Feder verformt, die Dehnung ist nicht mehr proportional." },
  { frage: "Was bedeutet die elastische Grenze einer Feder?", richtig: "Bis dahin federt sie ganz zurück.", falsch: [FALSCH("Bis dahin dehnt sie sich gar nicht.", "Die Feder dehnt sich schon bei kleinen Kräften. Was passiert nach dem Entlasten?"), FALSCH("Bis dahin ist die Feder am härtesten.", "Die Härte beschreibt die Steigung. Was passiert nach dem Entlasten?")], hint: "Was passiert mit der Feder, wenn man die Last wieder abnimmt?", erklaerung: "Unterhalb der elastischen Grenze nimmt die Feder nach dem Entlasten ihre alte Form wieder an." },
  { frage: "Messwerte einer Feder: 2 N → 4 cm, 4 N → 9 cm. Was gilt?", richtig: "Bei 4 N ist die Feder überdehnt.", falsch: [FALSCH("Beide Werte sind proportional.", "Welche Dehnung wäre bei doppelter Kraft zu erwarten?"), FALSCH("Der erste Wert ist falsch gemessen.", "Der erste Wert passt zu einer Ursprungsgeraden. Welcher Wert weicht ab?")], hint: "Welche Dehnung müsste bei doppelter Kraft herauskommen?", erklaerung: "Proportional wären 8 cm. 9 cm sind zu viel: Die Feder ist hinter der elastischen Grenze." },
  { frage: "Eine Feder dehnt sich bei 5 N um 10 cm und ist bei 10 N noch elastisch. Wie weit dehnt sie sich bei 10 N?", richtig: "Um 20 cm.", falsch: [FALSCH("Um 15 cm.", "Im elastischen Bereich gilt die Proportionalität. Wievielmal so groß ist die Kraft?"), FALSCH("Um 5 cm.", "Mehr Kraft dehnt die Feder weiter, nicht weniger.")], hint: "Wievielmal so groß ist die Kraft? Darfst du hier proportional rechnen?", erklaerung: "Die Feder ist noch elastisch: doppelte Kraft, doppelte Dehnung, also 20 cm." },
  { frage: "Welche Feder passt in einen Kraftmesser für 0 bis 10 N?", richtig: "Eine, die bei 10 N noch elastisch ist.", falsch: [FALSCH("Eine, die bei 2 N schon überdehnt ist.", "Dann wäre nur ein kleiner Teil des Messbereichs nutzbar. Was passiert oberhalb von 2 N?"), FALSCH("Ein Gummiband, das bis 10 N hält.", "Halten reicht nicht. Ist die Dehnung von Gummi proportional zur Kraft?")], hint: "Im ganzen Messbereich soll die Dehnung proportional zur Kraft sein.", erklaerung: "Der ganze Messbereich muss unterhalb der elastischen Grenze liegen." },
  { frage: "Was geschieht mit einer Feder, wenn man eine viel zu schwere Last anhängt?", richtig: "Sie bleibt danach länger.", falsch: [FALSCH("Sie wird danach kürzer als vorher.", "Die Last hat die Feder gedehnt. Kann sie dadurch kürzer werden?"), FALSCH("Sie federt genau zurück.", "Das gilt nur unterhalb der elastischen Grenze. Ist die Last dafür nicht zu schwer?")], hint: "Was passiert hinter der elastischen Grenze nach dem Entlasten?", erklaerung: "Die Feder ist überdehnt und bleibt verformt: Sie ist danach länger als vorher." },
  { frage: "Warum hat ein Kraftmesser am Ende der Skala einen Anschlag?", richtig: "Er schützt die Feder vor Überdehnung.", falsch: [FALSCH("Damit man nur ganze Newton abliest.", "Der Anschlag sitzt am Ende der Skala. Was würde ohne ihn mit der Feder passieren?"), FALSCH("Damit die Skala schöner aussieht.", "Der Anschlag hat eine Aufgabe für die Feder. Was passiert bei zu großer Kraft?")], hint: "Was passiert mit einer Feder bei zu großer Kraft?", erklaerung: "Der Anschlag begrenzt die Dehnung, damit die Feder unterhalb der elastischen Grenze bleibt." },
  { frage: "Eine Feder: 1 N → 2 cm, 2 N → 4 cm, 3 N → 6 cm, 4 N → 9 cm. Bis wohin darfst du hookesch rechnen?", richtig: "Bis 3 N.", falsch: [FALSCH("Bis 1 N.", "Prüfe auch 2 N und 3 N: Ist die Dehnung dort proportional?"), FALSCH("Bis 4 N.", "Proportional wären bei 4 N genau 8 cm. Was ist gemessen?")], hint: "Prüfe bei jedem Wert: Ist die Dehnung proportional zur Kraft?", erklaerung: "Bis 3 N ist s : F immer 2 cm/N. Bei 4 N passt es nicht mehr: Die Grenze ist überschritten." },
  { frage: "Warum gilt das hookesche Gesetz nicht für jede Kraft?", richtig: "Jede Feder hat eine elastische Grenze.", falsch: [FALSCH("Es gilt nur im Vakuum.", "Federn dehnen sich in Luft genauso wie im Vakuum. Was passiert bei sehr großer Kraft?"), FALSCH("Es gilt nur für kleine Federn.", "Auch große Federn folgen dem Gesetz. Was passiert bei sehr großer Kraft?")], hint: "Kann man eine Feder beliebig weit dehnen?", erklaerung: "Bei zu großer Kraft verformt sich jede Feder bleibend oder reißt." },
  { frage: "Was bedeutet „plastische Verformung“?", richtig: "Die Verformung bleibt bestehen.", falsch: [FALSCH("Die Verformung geht sofort zurück.", "Das beschreibt elastische Verformung. Was passiert bei Knete?"), FALSCH("Der Körper ist aus Kunststoff.", "Plastisch beschreibt, wie sich ein Körper verformt, nicht woraus er ist.")], hint: "Denke an Knete oder an einen verbogenen Draht.", erklaerung: "Plastisch verformte Körper federn nicht von allein zurück." },
  { frage: "Die Feder im Kugelschreiber federt nach jedem Klick zurück. Warum?", richtig: "Sie bleibt unter der elastischen Grenze.", falsch: [FALSCH("Druckfedern kann man nicht überlasten.", "Auch Druckfedern kann man zu stark zusammendrücken. Wie stark wird sie hier belastet?"), FALSCH("Beim Klicken wirkt keine Kraft.", "Dein Finger drückt auf den Knopf. Wie groß ist die Kraft im Vergleich zu dem, was die Feder aushält?")], hint: "Wie stark wird die Feder belastet, verglichen mit dem, was sie aushält?", erklaerung: "Die Kraft beim Klicken ist klein. Die Feder bleibt im elastischen Bereich und federt zurück." },
  { frage: "Eine Feder wurde einmal stark überdehnt. Darf man mit ihrer alten Federhärte weiterrechnen?", richtig: "Nein, sie ist bleibend verformt.", falsch: [FALSCH("Ja, sie wird von allein wie neu.", "Hinter der elastischen Grenze bleibt die Verformung. Ist die Feder noch dieselbe?"), FALSCH("Ja, ihre Federhärte verdoppelt sich genau.", "Woher sollte ein fester Faktor kommen? Die Feder ist bleibend verformt.")], hint: "Was passiert mit einer Feder hinter der elastischen Grenze?", erklaerung: "Die Feder ist bleibend verformt. Ihre alten Messwerte gelten nicht mehr." },
  { frage: "In welchem Bereich des F-s-Diagramms darf man eine Kraftmesser-Skala gleichmäßig teilen?", richtig: "Wo der Graph eine Ursprungsgerade ist.", falsch: [FALSCH("Wo der Graph gekrümmt ist.", "Im gekrümmten Teil ist die Dehnung nicht proportional. Wären gleiche Abstände dann richtig?"), FALSCH("Im ganzen Diagramm.", "Gibt es Teile, in denen der Graph keine Gerade ist?")], hint: "Gleiche Abstände auf der Skala brauchen eine proportionale Dehnung.", erklaerung: "Nur im proportionalen Bereich gehören gleiche Kraftschritte zu gleichen Dehnungsschritten." },
  { frage: "Eine überdehnte Federwaage ist ohne Last 1 cm länger als früher. Was zeigt sie ohne Last an?", richtig: "Einen Wert über 0 N.", falsch: [FALSCH("Genau 0 N.", "Die Feder ist jetzt länger. Wo steht der Zeiger dann ohne Last?"), FALSCH("Gar nichts mehr.", "Die Waage zeigt noch an, aber wo steht der Zeiger ohne Last?")], hint: "Wo steht der Zeiger, wenn die Feder ohne Last länger ist als früher?", erklaerung: "Die bleibende Verlängerung verschiebt den Zeiger: Die Waage hat einen Nullfehler." },
  { frage: "Warum sind die Federn im Fahrwerk eines Autos sehr dick?", richtig: "Damit sie elastisch bleiben.", falsch: [FALSCH("Damit sie wie Gummi federn.", "Gummi dehnt sich nicht proportional. Was sollen die Federn bei großen Stößen aushalten?"), FALSCH("Um das Auto schwerer zu machen.", "Zusätzliche Masse ist unerwünscht. Was passiert mit einer dünnen Feder bei großen Kräften?")], hint: "Was passiert mit einer Feder, die zu großen Kräften ausgesetzt ist?", erklaerung: "Auch bei großen Stößen müssen sie unter der elastischen Grenze bleiben, sonst verformen sie sich bleibend." },
];

function federGueltigkeit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Knick: hinter der elastischen Grenze wächst die Dehnung schneller, die Gerade wird flacher
    let sK = 2, fK = 2, dx = 2, dy = 1;
    for (let i = 0; i < 40; i++) {
      sK = pick(rng, [2, 3, 4, 5]); fK = pick(rng, [1, 2]); dx = pick(rng, [2, 3, 4]); dy = pick(rng, [1, 2]);
      if (dy / dx < fK && fK * sK + dy <= 12) break;
    }
    const xEnd = sK + dx, yEnd = fK * sK + dy, FG = fK * sK;
    const diagramm: Content = {
      t: "coord", xMin: 0, xMax: xEnd + 1, yMin: 0, yMax: yEnd + 2, xStep: 1, yStep: 1,
      xLabel: "$s$ in $\\mathsf{cm}$", yLabel: "$F$ in $\\mathsf{N}$",
      lines: [{ points: [[0, 0], [sK, FG], [xEnd, yEnd]], dots: true }],
    } as unknown as Content;
    return {
      intro: [{ t: "text", parts: ["Eine Feder wird immer stärker belastet. Das Diagramm zeigt die Kraft über der Dehnung."] }, diagramm],
      steps: [
        schritt("Was sagt der Knick im Diagramm?", [wahl(rng, "Die Dehnung ist danach nicht proportional.", [
          FALSCH("Ab dem Knick bleibt die Dehnung gleich.", "Der Graph geht weiter nach rechts: Die Dehnung wächst weiter. Wie hängt sie jetzt von der Kraft ab?"),
          FALSCH("Ab dem Knick wird die Feder härter.", "Nach dem Knick ist der Graph flacher. Braucht man dort mehr oder weniger Kraft je Zentimeter?"),
        ])], "Vergleiche die Steigung vor und nach dem Knick. Ist der ganze Graph eine Ursprungsgerade?",
          "Bis zum Knick ist der Graph eine Ursprungsgerade. Danach wird er flacher: Die Dehnung ist nicht mehr proportional zur Kraft."),
        schritt("Bis zu welcher Kraft gilt das hookesche Gesetz für diese Feder?", [groesseFeld(FG, "N", "$F =$", { abs: 0.3, fehler: [{ wert: sK, frage: "Das ist die Dehnung am Knick. Gefragt ist die Kraft: Lies an der senkrechten Achse ab.", tag: "Dehnung statt Kraft" }] })],
          "Lies am Knick die Kraft an der senkrechten Achse ab.",
          `Der Knick liegt bei $F = ${FG}\\,\\mathsf{N}$ und $s = ${sK}\\,\\mathsf{cm}$. Bis dahin gilt das hookesche Gesetz.`),
      ],
      context: `feder-gueltigkeit 1 ${sK}${fK}${dx}${dy}`,
    };
  }
  return poolAufgabe(level === 2 ? GUMMI_STAHL : HOOKE_GRENZE, rng, `feder-gueltigkeit ${level}`);
}

// ---------------------------------------------------------------------------
// 3.2 Körper haben Masse

function masseEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const w1 = pick(rng, [250, 500, 750, 1000, 1500, 2000]);
    const w2 = pick(rng, [0.5, 1.5, 2.5, 3]);
    const a = einheitUmrechnen({ stufe: 1, wert: w1, von: "g", nach: "kg", symbol: "m", kette: [{ zaehler: "1 kg", nenner: "1000 g" }] }, rng);
    const b = einheitUmrechnen({ stufe: 1, wert: w2, von: "kg", nach: "g", symbol: "m", kette: [{ zaehler: "1000 g", nenner: "1 kg" }] }, rng);
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `masse-einheit 1 ${w1}${w2}` };
  }
  if (level === 2) {
    const w1 = pick(rng, [0.2, 0.4, 0.5, 0.8, 1.2, 1.5, 2.5, 3.5, 4.2]);
    const w2 = pick(rng, [150, 250, 350, 500, 650, 750, 850, 1200]);
    const a = einheitUmrechnen({ stufe: 2, wert: w1, von: "t", nach: "kg", symbol: "m", kette: [{ zaehler: "1000 kg", nenner: "1 t" }] }, rng);
    const b = einheitUmrechnen({ stufe: 2, wert: w2, von: "g", nach: "kg", symbol: "m", kette: [{ zaehler: "1 kg", nenner: "1000 g" }] }, rng);
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `masse-einheit 2 ${w1}${w2}` };
  }
  const werte = sample(rng, [
    { wert: 250, einheit: "g" }, { wert: 0.4, einheit: "kg" }, { wert: 1.5, einheit: "kg" }, { wert: 750, einheit: "g" },
    { wert: 0.03, einheit: "t" }, { wert: 1200, einheit: "kg" }, { wert: 0.5, einheit: "t" }, { wert: 80, einheit: "g" },
  ], 4);
  const a = zehnerpotenzVorsatz({ art: "vergleich", werte }, rng);
  return { intro: a.intro, steps: a.steps, context: `masse-einheit 3 ${werte.map((w) => w.wert + w.einheit).join(",")}` };
}

const MASSEN = [
  // Gramm (g)
  { name: "Ein Centstück", wert: 3, einheit: "g" },
  { name: "Ein Bleistift", wert: 5, einheit: "g" },
  { name: "Ein Radiergummi", wert: 20, einheit: "g" },
  { name: "Ein Hühnerei", wert: 60, einheit: "g" },
  { name: "Eine Tafel Schokolade", wert: 100, einheit: "g" },
  { name: "Ein Apfel", wert: 150, einheit: "g" },
  { name: "Ein Handy", wert: 200, einheit: "g" },
  { name: "Ein Schulbuch", wert: 800, einheit: "g" },
  // Kilogramm (kg)
  { name: "Eine Packung Mehl", wert: 1, einheit: "kg" },
  { name: "Ein Paar Winterschuhe", wert: 2, einheit: "kg" },
  { name: "Eine Hauskatze", wert: 4, einheit: "kg" },
  { name: "Ein Schulrucksack", wert: 5, einheit: "kg" },
  { name: "Eine Kiste Mineralwasser", wert: 12, einheit: "kg" },
  { name: "Ein Mountainbike", wert: 15, einheit: "kg" },
  { name: "Ein voller Reisekoffer", wert: 20, einheit: "kg" },
  { name: "Ein Zementsack", wert: 25, einheit: "kg" },
  { name: "Ein Waschvollautomat", wert: 70, einheit: "kg" },
  { name: "Ein Motorroller", wert: 100, einheit: "kg" },
  // Tonnen (t)
  { name: "Ein Kleinwagen", wert: 1, einheit: "t" },
  { name: "Ein Lieferwagen", wert: 3, einheit: "t" },
  { name: "Ein Elefant", wert: 5, einheit: "t" },
  { name: "Ein Linienbus", wert: 12, einheit: "t" },
  { name: "Ein beladener Lkw", wert: 24, einheit: "t" },
  { name: "Eine Lokomotive", wert: 80, einheit: "t" },
];

function masseSchaetzen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const t1 = pick(rng, ["Ein Centstück", "Ein Bleistift", "Ein Radiergummi", "Eine Büroklammer"]);
    const t2 = pick(rng, ["Ein Hühnerei", "Eine Tafel Schokolade", "Ein kleiner Apfel", "Ein Handy"]);
    const t3 = pick(rng, ["Ein Schulbuch", "Eine Packung Mehl", "Ein Liter Milch", "Ein dickes Lexikon"]);
    const t4 = pick(rng, ["Ein Schulrucksack", "Eine Kiste Mineralwasser", "Ein Mountainbike", "Ein voller Reisekoffer"]);
    const t5 = pick(rng, ["Ein Kleinwagen", "Ein Lieferwagen", "Ein Elefant", "Ein Lkw"]);
    const ordnung = [t1, t2, t3, t4, t5];
    return {
      intro: [{ t: "text", parts: ["Ordne die Gegenstände nach ihrer Masse."] }],
      steps: [schritt("Bringe die Gegenstände in die richtige Reihenfolge.", [ordnenGemischt(rng, ordnung, "von leicht nach schwer")], "Denke an Gegenstände, die du kennst: Was ist schwerer als ein Schulbuch?", ordnung.join(" < "))],
      context: `masse-schaetzen 1 ${t1}-${t5}`,
    };
  }
  if (level === 2) {
    const k = koerbe(rng, ["Gramm (g)", "Kilogramm (kg)", "Tonnen (t)"], MASSEN.map((m) => ({ text: m.name, korb: m.einheit === "g" ? 0 : m.einheit === "kg" ? 1 : 2 })), 9,
      Object.fromEntries(MASSEN.map((m) => [m.name, `${m.name}: Ist das eher so schwer wie ein Apfel, wie ein Rucksack oder wie ein Auto?`])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Schätze die Masse und ordne sie der passenden Einheit zu."] }],
      steps: [schritt("Ordne jedem Gegenstand die Einheit seiner Masse zu.", [k], "Ein Apfel hat einige Hundert Gramm, ein Rucksack einige Kilogramm, ein Lkw einige Tonnen.", "Gramm für kleine Gegenstände, Kilogramm für Alltagsgegenstände, Tonnen für sehr schwere Lasten.")],
      context: `masse-schaetzen 2 ${k.left.join("|")}`,
    };
  }
  const fall = pick(rng, MASSEN);
  const a = schaetzen({ stufe: 3, frage: `Schätze die Masse bei diesem Gegenstand: ${fall.name}.`, wert: fall.wert, einheit: fall.einheit, faktor: 2, vergleich: "Ein Apfel hat etwa 150 g Masse.", bezug: [{ name: "Apfel", wert: 150, einheit: "g" }, { name: "Schulrucksack", wert: 5, einheit: "kg" }] }, rng);
  return { intro: a.intro, steps: a.steps, context: `masse-schaetzen 3 ${fall.name}` };
}

function masseWaageKraftmesser(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gerPool = [
      { geraete: ["Eine Balkenwaage", "Eine elektronische Küchenwaage", "Eine Tafelwaage"], groesse: "Masse" },
      { geraete: ["Ein Federkraftmesser", "Ein Federzugmesser", "Ein mechanischer Kraftmesser"], groesse: "Kraft" },
      { geraete: ["Ein Lineal", "Ein Maßband", "Ein Gliedermaßstab"], groesse: "Länge" },
      { geraete: ["Eine Stoppuhr", "Eine Uhr", "Eine Sanduhr"], groesse: "Zeit" },
      { geraete: ["Ein Thermometer", "Ein Temperaturfühler"], groesse: "Temperatur" },
      { geraete: ["Ein Messzylinder", "Ein Messbecher"], groesse: "Volumen" },
      { geraete: ["Ein Tachometer", "Ein Geschwindigkeitsmesser"], groesse: "Geschwindigkeit" },
      { geraete: ["Ein Strommessgerät (Amperemeter)", "Ein Stromstärkemesser"], groesse: "Stromstärke" },
    ];
    const ausgewaehlt = sample(rng, gerPool, 4);
    const paare = ausgewaehlt.map((g) => ({ geraet: pick(rng, g.geraete), groesse: g.groesse }));
    return {
      intro: [{ t: "text", parts: ["Jedes Messgerät misst eine bestimmte Größe.", "Ordne die Geräte den Größen zu."] }],
      steps: [schritt("Verbinde jedes Gerät mit seiner Größe.", [zuordnen(rng, paare.map((g) => ({ links: g.geraet, rechts: g.groesse, grund: "Welche Einheit zeigt dieses Gerät an? Zu welcher Größe gehört sie?" })))], "Achte auf die Einheit an der Anzeige.", paare.map((g) => `${g.geraet} → ${g.groesse}`).join(", "))],
      context: `masse-waage-kraftmesser 1 ${paare.map((p) => p.groesse).join("")}`,
    };
  }
  // Stufe 2: Aussagen zum Ort prüfen (Masse bleibt, Gewichtskraft ändert sich); Stufe 3: mit Trägheit und Schwere begründen (Katalog)
  const ort: Frage[] = [
    { frage: "Ein Körper wird auf dem Mond untersucht. Was ist richtig?", richtig: "Die Masse bleibt, die Gewichtskraft sinkt.", falsch: [FALSCH("Die Masse sinkt, die Gewichtskraft bleibt.", "Am Körper selbst ändert sich durch den Flug nichts. Was hängt vom Himmelskörper ab?"), FALSCH("Masse und Gewichtskraft werden kleiner.", "Am Körper selbst ändert sich nichts. Hängt die Masse vom Ort ab?")], hint: "Welche der beiden Größen hängt davon ab, wie stark der Himmelskörper anzieht?", erklaerung: "Die Masse hängt nicht vom Ort ab. Die Gewichtskraft ist auf dem Mond kleiner, weil der Ortsfaktor dort kleiner ist." },
    { frage: "Auf der Erde ist ein Körper auf der Balkenwaage mit 60 kg Wägestücken im Gleichgewicht. Was gilt auf dem Mond?", richtig: "Es sind weiterhin 60 kg.", falsch: [FALSCH("Es sind nur noch etwa 10 kg.", "Die Balkenwaage vergleicht mit Wägestücken. Werden die Wägestücke auf dem Mond auch leichter?"), FALSCH("Es sind mehr als 60 kg.", "Was ändert sich auf dem Mond für beide Seiten der Waage gleichermaßen?")], hint: "Eine Balkenwaage vergleicht zwei Seiten. Was passiert mit beiden Seiten auf dem Mond?", erklaerung: "Körper und Wägestücke werden auf dem Mond gleich stark weniger angezogen. Die Balkenwaage vergleicht Massen und zeigt weiter 60 kg." },
    { frage: "Ein Stein hat auf der Erde die Gewichtskraft 20 N. Was gilt auf dem Mond?", richtig: "Sie ist kleiner als 20 N.", falsch: [FALSCH("Sie ist größer als 20 N.", "Zieht der Mond stärker oder schwächer an als die Erde?"), FALSCH("Sie ist genau 20 N.", "Die Gewichtskraft hängt davon ab, wie stark der Himmelskörper anzieht. Ist das überall gleich?")], hint: "Ist der Ortsfaktor auf dem Mond größer oder kleiner als auf der Erde?", erklaerung: "Der Ortsfaktor auf dem Mond ist kleiner, deshalb ist die Gewichtskraft kleiner als 20 N." },
    { frage: "Ein Kind sagt: „Auf dem Mond hat ein Astronaut weniger Masse.“ Hat es recht?", richtig: "Nein, nur seine Gewichtskraft ist kleiner.", falsch: [FALSCH("Ja, auf dem Mond ist alles leichter.", "„Leichter“ heißt hier: weniger Gewichtskraft. Ändert sich auch die Masse?"), FALSCH("Ja, weil der Mond kleiner ist.", "Der Mond zieht schwächer an. Was hängt davon ab, die Masse oder die Gewichtskraft?")], hint: "Welche Größe hängt vom Ort ab, welche nicht?", erklaerung: "Die Masse des Astronauten bleibt gleich. Kleiner ist nur seine Gewichtskraft." },
    { frage: "Was bleibt bei einem Flug von der Erde zum Mond gleich?", richtig: "Die Masse des Körpers.", falsch: [FALSCH("Die Gewichtskraft des Körpers.", "Die Gewichtskraft hängt davon ab, wie stark der Himmelskörper anzieht. Ist das auf dem Mond gleich?"), FALSCH("Die Anzeige eines Kraftmessers.", "Ein Kraftmesser zeigt die Gewichtskraft. Bleibt sie auf dem Mond gleich?")], hint: "Welche Größe ist eine Eigenschaft des Körpers selbst?", erklaerung: "Die Masse bleibt gleich, die Gewichtskraft ändert sich." },
    { frage: "Was ändert sich bei einem Flug von der Erde zum Mond?", richtig: "Die Gewichtskraft des Körpers.", falsch: [FALSCH("Die Masse des Körpers.", "Am Körper selbst wird nichts weggenommen. Welche Größe hängt vom Ort ab?"), FALSCH("Die Anzeige einer Balkenwaage.", "Die Balkenwaage vergleicht mit Wägestücken. Ändern sich beide Seiten gleich?")], hint: "Der Ortsfaktor ist auf dem Mond kleiner. Welche Größe hängt davon ab?", erklaerung: "Die Gewichtskraft wird kleiner, die Masse bleibt gleich." },
    { frage: "Eine Personenwaage mit Feder zeigt auf dem Mond nur etwa ein Sechstel des Wertes auf der Erde. Warum?", richtig: "Sie misst eigentlich die Gewichtskraft.", falsch: [FALSCH("Der Mensch hat dort weniger Masse.", "Am Körper wird nichts weggenommen. Was drückt die Feder der Waage zusammen?"), FALSCH("Ohne Luft misst sie falsch.", "Eine Feder dehnt sich auch ohne Luft. Was drückt die Feder zusammen?")], hint: "Was drückt die Feder der Waage zusammen? Ist das auf dem Mond gleich groß?", erklaerung: "Die Feder wird von der Gewichtskraft zusammengedrückt. Die Waage rechnet sie mit dem Ortsfaktor der Erde in kg um." },
    { frage: "Eine Balkenwaage ist auf der Erde im Gleichgewicht. Was passiert auf dem Jupiter, wo der Ortsfaktor größer ist?", richtig: "Sie bleibt im Gleichgewicht.", falsch: [FALSCH("Die Seite mit dem Körper sinkt.", "Auch die Wägestücke werden stärker angezogen. Ändern sich beide Seiten gleich?"), FALSCH("Die Seite mit den Wägestücken sinkt.", "Auch der Körper wird stärker angezogen. Ändern sich beide Seiten gleich?")], hint: "Was passiert mit beiden Seiten der Waage auf dem Jupiter?", erklaerung: "Beide Seiten werden gleich stärker angezogen. Die Massen sind gleich, also bleibt die Waage im Gleichgewicht." },
    { frage: "Ein Kraftmesser zeigt an einem Stein auf der Erde 5 N, auf dem Mars 1,9 N. Hat sich die Masse geändert?", richtig: "Nein, nur die Gewichtskraft.", falsch: [FALSCH("Ja, auf dem Mars ist sie kleiner.", "Am Stein wurde nichts weggenommen. Was zeigt ein Kraftmesser an?"), FALSCH("Ja, auf dem Mars ist sie größer.", "Die Anzeige ist kleiner geworden. Was zeigt ein Kraftmesser an?")], hint: "Welche Größe zeigt ein Kraftmesser, und hängt sie vom Ort ab?", erklaerung: "Der Kraftmesser zeigt die Gewichtskraft. Sie ist auf dem Mars kleiner, die Masse bleibt gleich." },
  ];
  const traeg: Frage[] = [
    { frage: "Warum ist ein voller Einkaufswagen schwerer anzuschieben als ein leerer?", richtig: "Er hat mehr Masse, ist also träger.", falsch: [FALSCH("Seine Gewichtskraft zieht ihn zurück.", "Die Gewichtskraft zeigt nach unten, nicht nach hinten. Was hängt beim Anschieben von der Masse ab?"), FALSCH("Er ist größer als ein leerer Wagen.", "Beide Wagen sind gleich groß. Was ist beim vollen Wagen anders?")], hint: "Welche Eigenschaft der Masse zeigt sich, wenn man einen Körper in Bewegung setzt?", erklaerung: "Mehr Masse heißt mehr Trägheit: Man braucht mehr Kraft, um die Geschwindigkeit zu ändern." },
    { frage: "Wofür ist die Masse eines Körpers ein Maß?", richtig: "Für seine Trägheit und seine Schwere.", falsch: [FALSCH("Nur für seine Schwere.", "Ein schwerer Körper ist auch schwer in Bewegung zu bringen. Welche Eigenschaft ist das?"), FALSCH("Nur für seine Trägheit.", "Ein Körper mit mehr Masse wird auch stärker von der Erde angezogen. Welche Eigenschaft ist das?")], hint: "Denke an zwei Erfahrungen: einen Körper hochheben und einen Körper anschieben.", erklaerung: "Die Masse bestimmt, wie träge ein Körper ist und wie groß seine Gewichtskraft ist." },
    { frage: "Auf dem Mond liegt ein Felsblock auf glattem Eis. Ist er dort leichter anzuschieben als auf der Erde?", richtig: "Nein, seine Trägheit ist gleich.", falsch: [FALSCH("Ja, weil er dort weniger wiegt.", "Auf dem Mond ist die Gewichtskraft kleiner. Hängt auch die Trägheit vom Ort ab?"), FALSCH("Ja, weil er dort weniger Masse hat.", "Die Masse hängt nicht vom Ort ab. Was folgt daraus für die Trägheit?")], hint: "Wovon hängt die Trägheit ab, und ändert sich diese Größe auf dem Mond?", erklaerung: "Die Trägheit hängt von der Masse ab, und die ist auf dem Mond gleich. Nur das Hochheben ist leichter." },
    { frage: "Ein Astronaut hebt auf dem Mond eine Kiste leichter hoch als auf der Erde. Warum?", richtig: "Ihre Gewichtskraft ist kleiner.", falsch: [FALSCH("Ihre Masse ist kleiner.", "An der Kiste wurde nichts weggenommen. Welche Größe hängt vom Ort ab?"), FALSCH("Sie ist weniger träge.", "Die Trägheit hängt von der Masse ab. Beim Hochheben kommt es auf etwas anderes an.")], hint: "Beim Hochheben zieht die Erde oder der Mond dagegen. Welche Größe ist das?", erklaerung: "Der Mond zieht schwächer an: Die Gewichtskraft der Kiste ist kleiner, ihre Masse und Trägheit bleiben gleich." },
    { frage: "Warum ist ein ruhender Lkw schwerer anzuschieben als ein Fahrrad?", richtig: "Er hat mehr Masse und ist träger.", falsch: [FALSCH("Seine Gewichtskraft drückt ihn nach hinten.", "Die Gewichtskraft zeigt nach unten. Was hängt beim Anschieben von der Masse ab?"), FALSCH("Er ist höher als das Fahrrad.", "Die Höhe spielt beim Anschieben keine Rolle. Was unterscheidet die beiden noch?")], hint: "Welche Eigenschaft der Masse zeigt sich, wenn man einen Körper in Bewegung setzt?", erklaerung: "Der Lkw hat viel mehr Masse und ist deshalb viel träger." },
    { frage: "Zwei Körper haben auf der Erde dieselbe Gewichtskraft von 10 N. Was gilt für ihre Massen?", richtig: "Beide haben etwa 1 kg.", falsch: [FALSCH("Der größere hat mehr Masse.", "Die Gewichtskraft hängt von der Masse ab, nicht von der Größe. Was folgt aus gleicher Gewichtskraft?"), FALSCH("Darüber weiß man nichts.", "Am selben Ort hängt die Gewichtskraft nur von der Masse ab. Was folgt aus gleicher Gewichtskraft?")], hint: "Am selben Ort: Wovon hängt die Gewichtskraft ab?", erklaerung: "Am selben Ort bedeutet gleiche Gewichtskraft gleiche Masse: 10 N gehören zu etwa 1 kg." },
    { frage: "Ein hohler und ein voller Zylinder haben beide 500 g Masse. Was gilt für ihre Gewichtskraft auf der Erde?", richtig: "Beide haben dieselbe.", falsch: [FALSCH("Der volle Zylinder hat mehr.", "Die Gewichtskraft hängt von der Masse ab, nicht von der Form. Sind die Massen gleich?"), FALSCH("Der hohle Zylinder hat mehr.", "Die Gewichtskraft hängt von der Masse ab, nicht von der Form. Sind die Massen gleich?")], hint: "Wovon hängt die Gewichtskraft ab: von der Form oder von der Masse?", erklaerung: "Gleiche Masse, gleicher Ort: gleiche Gewichtskraft, etwa 5 N." },
    { frage: "Eine Holzkugel und eine gleich große Eisenkugel liegen auf dem Boden. Welche ist schwerer in Bewegung zu setzen?", richtig: "Die Eisenkugel.", falsch: [FALSCH("Beide gleich, sie sind gleich groß.", "Gleich groß heißt nicht gleich viel Masse. Welche Kugel ist schwerer?"), FALSCH("Die Holzkugel.", "Welche Kugel hat mehr Masse? Was folgt daraus für die Trägheit?")], hint: "Woran liegt es, wie schwer sich ein Körper in Bewegung setzen lässt?", erklaerung: "Die Eisenkugel hat mehr Masse und ist deshalb träger." },
  ];
  return poolAufgabe(level === 2 ? ort : traeg, rng, `masse-waage-kraftmesser ${level}`);
}

function masseDreisatz(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const a = pick(rng, [150, 200, 250, 300, 350, 400, 450, 500, 600, 750]);
    const b = pick(rng, [100, 150, 200, 250, 300, 350, 400, 500]);
    return rechne({
      kontext: `masse-dreisatz 1 ${a}${b}`,
      aufgabe: `Ein Paket besteht aus zwei Teilen: $${deutsch(a)}$ g und $${deutsch(b)}$ g. Wie groß ist die Gesamtmasse?`,
      gegeben: [G("m_1", "Masse des ersten Teils", a, "g"), G("m_2", "Masse des zweiten Teils", b, "g")],
      gesucht: ["m", "Gesamtmasse", "g"],
      formel: F("m = m_1 + m_2", "m_1 + m_2", ["m", "m_1", "m_2"], [FALSCH("m = m_1 − m_2", "Die Massen werden addiert, nicht subtrahiert."), FALSCH("m = m_1 · m_2", "Massen werden nicht multipliziert.")]),
      antwort: "Die Gesamtmasse beträgt {wert}.",
      antwortsatz: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const n = pick(rng, [4, 5, 6, 8, 10, 12, 15, 20]);
    const st = pick(rng, [25, 40, 50, 75, 100, 125, 150, 200, 250]);
    return rechne({
      kontext: `masse-dreisatz 2 ${n}${st}`,
      aufgabe: `Eine Kiste enthält ${n} gleich schwere Dosen. Jede Dose hat $${deutsch(st)}$ g Masse. Wie groß ist die Masse der Kiste?`,
      gegeben: [G("n", "Anzahl", n, ""), G("m_1", "Masse einer Dose", st, "g")],
      gesucht: ["m", "Gesamtmasse", "kg"],
      formel: F("m = n · m_1", "n*m_1", ["m", "n", "m_1"], [FALSCH("m = m_1/n", "Bei gleichen Teilen wird multipliziert, nicht geteilt."), FALSCH("m = m_1 − n", "Masse und Anzahl werden nicht subtrahiert.")]),
      antwort: "Die Masse der Kiste beträgt {wert}.",
      zusammen: true,
    }, level, rng);
  }
  const voll = pick(rng, [2, 2.4, 2.5, 3, 3.2, 3.5, 4, 4.5, 5, 5.5, 6, 7.5, 8, 10]);
  const rest = pick(rng, [0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5].filter((r) => r < voll));
  return rechne({
    kontext: `masse-dreisatz 3 ${voll}${rest}`,
    aufgabe: `Ein volles Gefäß hat $${deutsch(voll)}$ kg Masse. Der Inhalt allein hat $${deutsch(voll - rest)}$ kg Masse. Wie groß ist die Masse des leeren Gefäßes?`,
    gegeben: [G("m_voll", "Masse voll", voll, "kg"), G("m_inhalt", "Masse des Inhalts", Number((voll - rest).toFixed(2)), "kg")],
    gesucht: ["m_leer", "Leermasse", "kg"],
    formel: F("m_leer = m_voll − m_inhalt", "m_voll - m_inhalt", ["m_leer", "m_voll", "m_inhalt"], [FALSCH("m_leer = m_voll + m_inhalt", "Die Leermasse ist kleiner als die Vollmasse. Addieren gibt einen größeren Wert."), FALSCH("m_leer = m_inhalt − m_voll", "Der Inhalt ist leichter als das volle Gefäß. Was ziehst du wovon ab?")]),
    antwort: "Die Leermasse beträgt {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Was bleibt von der Masse des vollen Gefäßes übrig, wenn der Inhalt weg ist?",
  }, level, rng);
}

// ---------------------------------------------------------------------------
// 3.3 Kräfte ändern Bewegungen, Kraftpfeile

const SZENE = (breite: number, hoehe: number, pfeile: KraftSzene["pfeile"], koerper?: KraftSzene["koerper"], punkte?: [number, number][], masstab: { je: number; einheit: string } = { je: 1, einheit: "N" }): Content => ({
  t: "kraftpfeile",
  szene: { breite, hoehe, masstab, ...(pfeile ? { pfeile } : {}), ...(koerper ? { koerper } : {}), ...(punkte ? { punkte } : {}) },
});
const ZEICHNE = (szene: KraftSzene, ziele: NonNullable<KraftGap["ziele"]>, masstab: string): Content => ({ t: "kraftpfeile", szene, draw: { gap: "kraftpfeile", modus: "zeichnen", ziele, masstab } });
const WAEHLE = (szene: KraftSzene, art: "wechselwirkung" | "gleichgewicht", pfeile: { name: string; koerper: number; dx: number; dy: number }[], richtig: number[]): Content => ({
  t: "kraftpfeile",
  szene,
  draw: { gap: "kraftpfeile", modus: "waehlen", waehlen: { art, pfeile, richtig } },
});

const BEWEGUNG = [
  { text: "Ein Auto fährt schneller an der Ampel an.", art: "schneller" },
  { text: "Ein Auto bremst vor der roten Ampel ab.", art: "langsamer" },
  { text: "Ein Radfahrer fährt in eine Kurve.", art: "richtung" },
  { text: "Ein Fußball fliegt im Bogen.", art: "richtung" },
  { text: "Ein Zug fährt mit konstantem Tempo geradeaus weiter.", art: "gleich" },
  { text: "Ein Buch liegt ruhig auf dem Tisch.", art: "gleich" },
  { text: "Ein Skater rollt auf rauem Asphalt aus und wird langsamer.", art: "langsamer" },
  { text: "Ein Ball wird geworfen und gewinnt an Tempo.", art: "schneller" },
  { text: "Ein Fahrstuhl fährt mit gleichbleibender Geschwindigkeit nach oben.", art: "gleich" },
  { text: "Ein Auto wechselt auf der Autobahn die Spur.", art: "richtung" },
  { text: "Ein Fahrrad rollt bergab und wird immer schneller.", art: "schneller" },
  { text: "Ein Eishockeypuck gleitet auf spiegelglattem Eis gleichförmig geradeaus.", art: "gleich" },
  { text: "Ein Boot wird von der Strömung seitlich abgelenkt.", art: "richtung" },
  { text: "Ein Läufer sprintet aus dem Startblock los.", art: "schneller" },
  { text: "Ein Fallschirmspringer sinkt nach Schirmöffnung mit gleichbleibendem Tempo.", art: "gleich" },
  { text: "Ein Schlitten bremst im Tiefschnee ab.", art: "langsamer" },
  { text: "Ein Planet kreist auf einer Kreisbahn um die Sonne.", art: "richtung" },
  { text: "Ein Stein sinkt mit konstanter Sinkgeschwindigkeit im Wasser.", art: "gleich" },
] as const;
const BEWEGUNGSNAMEN = ["schneller", "langsamer", "richtung", "gleich"];
const BEWEGUNG_TEXT: Record<string, string> = {
  schneller: "Die Geschwindigkeit wird größer.",
  langsamer: "Die Geschwindigkeit wird kleiner.",
  richtung: "Die Bewegungsrichtung ändert sich.",
  gleich: "Die Bewegung bleibt gleich.",
};

function kraftBewegungsaenderung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const karten = sample(rng, BEWEGUNG, 8);
    const k = koerbe(rng, BEWEGUNGSNAMEN.map((n) => BEWEGUNG_TEXT[n]!), karten.map((p) => ({ text: p.text, korb: BEWEGUNGSNAMEN.indexOf(p.art) })), 8,
      Object.fromEntries(BEWEGUNGSNAMEN.map((n) => [BEWEGUNG_TEXT[n]!, `Prüfe das Beispiel. ${BEWEGUNG_TEXT[n]}`])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Eine Kraft kann die Bewegung ändern.", "Ordne jede Beobachtung der passenden Änderung zu."] }],
      steps: [schritt("Ziehe jede Beobachtung in die passende Kategorie.", [k], "Was ändert sich: die Geschwindigkeit, die Richtung oder nichts?", "Kraft ändert Geschwindigkeit oder Richtung. Im Gleichgewicht bleibt die Bewegung gleich.", { keyInstruction: "Ziehe jede Beobachtung in den passenden Korb." })],
      context: `kraft-bewegungsaenderung 1 ${k.left.join("|")}`,
    };
  }
  const richtung: Frage[] = [
    { frage: "Ein Auto fährt nach rechts und wird schneller. In welche Richtung zeigt die Kraft?", richtig: "Nach rechts, in Fahrtrichtung.", falsch: [FALSCH("Nach links, entgegen der Fahrtrichtung.", "Entgegen der Bewegung würde das Auto langsamer."), FALSCH("Nach oben.", "Nach oben würde das Auto angehoben, nicht schneller.")], hint: "Die Geschwindigkeit wird größer. Was muss die Kraft bewirken?", erklaerung: "Zum Schnellerwerden zeigt die Kraft in Bewegungsrichtung." },
    { frage: "Ein Auto fährt nach rechts und bremst. In welche Richtung zeigt die bremsende Kraft?", richtig: "Nach links, entgegen der Fahrtrichtung.", falsch: [FALSCH("Nach rechts, in Fahrtrichtung.", "In Fahrtrichtung würde das Auto schneller."), FALSCH("Nach unten.", "Nach unten wirkt die Gewichtskraft, nicht die Bremskraft.")], hint: "Die Geschwindigkeit wird kleiner. Was muss die Kraft bewirken?", erklaerung: "Zum Langsamerwerden zeigt die Kraft entgegen der Bewegung." },
    { frage: "Ein Auto fährt in eine Linkskurve. Wohin zeigt die Kraft?", richtig: "Zur Kurvenmitte, also nach links.", falsch: [FALSCH("Nach rechts, aus der Kurve heraus.", "Nach rechts würde das Auto aus der Kurve getragen."), FALSCH("Nach vorn, in Fahrtrichtung.", "Nach vorn würde das Auto geradeaus weiterfliegen.")], hint: "Die Richtung ändert sich. Wohin muss die Kraft ziehen?", erklaerung: "Die Kraft zeigt zur Kurvenmitte." },
    { frage: "Ein Ball fliegt waagerecht und wird von der Schwerkraft nach unten gezogen. Was passiert mit der Richtung?", richtig: "Die Flugbahn wird nach unten gekrümmt.", falsch: [FALSCH("Die Flugbahn bleibt waagerecht.", "Die Gewichtskraft zieht nach unten, die Bahn krümmt sich."), FALSCH("Der Ball fliegt steil nach oben.", "Die Gewichtskraft zeigt nach unten, nicht nach oben.")], hint: "Die Kraft zeigt nach unten. Was macht das mit der Bahn?", erklaerung: "Die Kraft nach unten krümmt die Bahn nach unten." },
    { frage: "Ein Radfahrer rollt aus und wird langsamer. Welche Kraft wirkt?", richtig: "Die Reibung entgegen der Bewegung.", falsch: [FALSCH("Die Gewichtskraft in Fahrtrichtung.", "Die Gewichtskraft zeigt senkrecht nach unten."), FALSCH("Die Antriebskraft in Fahrtrichtung.", "Der Fahrer tritt nicht mehr an. Es bremsen Reibung und Luftwiderstand.")], hint: "Was bremst den Fahrer, wenn er nicht mehr tritt?", erklaerung: "Reibung und Luftwiderstand bremsen." },
    { frage: "Ein Ball wird nach oben geworfen. Was passiert an der höchsten Stelle?", richtig: "Die Gewichtskraft wirkt weiter nach unten.", falsch: [FALSCH("Die Gewichtskraft ist an der höchsten Stelle null.", "Die Gewichtskraft wirkt immer, auch oben."), FALSCH("Der Ball bleibt oben schweben.", "Ohne Auftrieb fällt der Ball zurück.")], hint: "Welche Kraft wirkt noch, wenn der Ball oben ist?", erklaerung: "Die Gewichtskraft wirkt weiter und beschleunigt den Ball nach unten." },
    { frage: "Ein Auto zieht einen Anhänger. Welche Kraft wirkt auf den Anhänger?", richtig: "Die Zugkraft nach vorn.", falsch: [FALSCH("Die Gewichtskraft nach vorn.", "Die Gewichtskraft zeigt nach unten."), FALSCH("Die Reibung nach vorn.", "Die Reibung bremst, sie zeigt nach hinten.")], hint: "Was zieht den Anhänger hinter dem Auto her?", erklaerung: "Die Zugkraft des Autos zieht den Anhänger nach vorn." },
    { frage: "Ein Hammer schlägt auf einen Nagel. Was bewirkt die Schlagkraft am Nagel?", richtig: "Der Nagel wird ins Holz hinein bewegt.", falsch: [FALSCH("Der Nagel bleibt, wie er ist.", "Der Nagel bewegt sich ins Holz. Was hat sich an seiner Bewegung geändert?"), FALSCH("Der Nagel kehrt seine Richtung nach oben um.", "Die Schlagkraft treibt ihn nach unten in das Holz.")], hint: "In welche Richtung treibt der Schlag?", erklaerung: "Die Kraft treibt den Nagel in Schlagrichtung vorwärts." },
    { frage: "Ein Boot fährt geradeaus und schaltet den Motor ab. Warum wird es allmählich langsamer?", richtig: "Das Wasser bremst gegen die Fahrtrichtung.", falsch: [FALSCH("Weil die Schwerkraft das Boot nach hinten zieht.", "Die Schwerkraft zeigt nach unten, nicht nach hinten."), FALSCH("Weil ohne Motor keine Kraft wirkt.", "Ohne jede Kraft würde es gleich schnell weiterfahren. Was bremst es?")], hint: "Was bremst das Boot, wenn der Motor aus ist?", erklaerung: "Wasserwiderstand und Reibung bremsen jede Bootsbewegung ab." },
    { frage: "Ein Bob fährt durch eine Steilwandkurve im Eiskanal. Welche Kraft zwingt ihn auf die Kreisbahn?", richtig: "Die Eiswand drückt zur Kurveninnenseite.", falsch: [FALSCH("Eine Kraft zur Kurvenaußenseite.", "Eine Kraft nach außen würde den Bob aus der Kurve treiben. Wohin muss er gelenkt werden?"), FALSCH("Der Gegenwind von vorn.", "Der Wind von vorn bremst, er lenkt nicht. Wohin muss die Kraft für eine Kurve zeigen?")], hint: "Wohin muss die Kraft zeigen, damit der Bob seine Richtung ändert?", erklaerung: "Die Eiswand übt eine Zentralkraft zur Kurvenmitte aus." },
    { frage: "Ein Pendelkörper schwingt nach links durch die tiefste Stelle. Wohin zeigt die Seilkraft?", richtig: "Nach oben zum Aufhängepunkt hin.", falsch: [FALSCH("Nach unten zum Boden.", "Das Seil zieht zum Aufhängepunkt, nicht zum Boden."), FALSCH("Nach links in Schwingrichtung.", "Das Seil spannt senkrecht zur momentanen Bahn.")], hint: "Ein Seil kann nur ziehen, nicht drücken.", erklaerung: "Die Seilspannung zieht stets entlang des Seils nach oben." },
    { frage: "Ein Auto fährt mit 50 km/h auf gerader Strecke und gibt plötzlich Vollgas. Was passiert unmittelbar?", richtig: "Die Antriebskraft überwiegt, es wird schneller.", falsch: [FALSCH("Das Auto behält exakt 50 km/h bei.", "Eine unausgeglichene Kraft ändert die Geschwindigkeit."), FALSCH("Das Auto biegt sofort zur Seite ab.", "Eine Kraft nach vorn ändert den Betrag, nicht die Richtung.")], hint: "Was passiert, wenn der Antrieb größer wird als die bremsenden Kräfte?", erklaerung: "Die resultierende Kraft nach vorn führt zu einer Beschleunigung." },
    { frage: "Ein Apfel wird seitlich geworfen. Welche Kraft bewirkt die Krümmung der Flugbahn nach unten?", richtig: "Die Gewichtskraft, die senkrecht nach unten zur Erde zieht.", falsch: [FALSCH("Die Handkraft, die ihn nach unten drückt.", "Die Hand berührt den Apfel nach dem Loslassen nicht mehr."), FALSCH("Die Luft, die von oben auf den Apfel drückt.", "Die Erdanziehung lenkt die Bahn nach unten.")], hint: "Welche Kraft wirkt ständig auf jeden Körper?", erklaerung: "Die Gravitation lenkt die horizontale Bewegung kontinuierlich nach unten ab." },
    { frage: "Ein Magnet zieht eine Eisenkugel quer zu ihrer Rollrichtung an. Was beobachtet man?", richtig: "Ihre Bahn krümmt sich zum Magneten hin.", falsch: [FALSCH("Die Kugel rollt unbeeinflusst geradeaus weiter.", "Die magnetische Kraft lenkt die Kugel seitlich ab."), FALSCH("Die Kugel rollt vom Magneten weg.", "Ein Magnet zieht Eisen an. Wohin lenkt die Kraft die Kugel?")], hint: "Wohin zieht der Magnet die Kugel? Was macht das mit ihrer Richtung?", erklaerung: "Eine Querkraft krümmt die Bewegungsbahn." },
  ];
  // Stufe 3 (Katalog): keine Änderung trotz Kräften, Gleichgewicht
  const gleich: Frage[] = [
    { frage: "Ein Buch liegt auf dem Tisch. Welche Kräfte wirken?", richtig: "Gewichtskraft und Kraft des Tisches.", falsch: [FALSCH("Nur die Gewichtskraft nach unten.", "Der Tisch übt auch eine Kraft nach oben aus."), FALSCH("Nur die Kraft des Tisches nach oben.", "Auch die Gewichtskraft wirkt nach unten.")], hint: "Das Buch bleibt in Ruhe. Was zieht es nach unten, und was hält dagegen?", erklaerung: "Gewichtskraft und Normalkraft heben sich auf." },
    { frage: "Ein Auto fährt gleichmäßig. Was gilt für die Kräfte in Fahrtrichtung?", richtig: "Antrieb und Reibung sind gleich groß.", falsch: [FALSCH("Der Antrieb ist größer als die Reibung.", "Dann würde das Auto schneller werden."), FALSCH("Die Reibung ist größer als der Antrieb.", "Dann würde das Auto langsamer werden.")], hint: "Die Geschwindigkeit bleibt gleich. Was bedeutet das für die Gesamtkraft?", erklaerung: "Gleichförmige Bewegung bedeutet Kräftegleichgewicht." },
    { frage: "Ein Fahrstuhl fährt gleichmäßig nach oben. Welche Aussage stimmt?", richtig: "Seilkraft und Gewichtskraft sind gleich groß.", falsch: [FALSCH("Die Seilkraft ist größer als die Gewichtskraft.", "Dann würde der Fahrstuhl immer schneller. Er fährt aber gleichmäßig."), FALSCH("Die Seilkraft ist null.", "Dann würde der Fahrstuhl nach unten beschleunigt. Was hält ihn?")], hint: "Die Geschwindigkeit ändert sich nicht. Was folgt daraus für die Kräfte?", erklaerung: "Die Kräfte heben sich auf." },
    { frage: "Was geschieht, wenn zwei gleich starke Personen an den Enden eines Seils in entgegengesetzte Richtungen ziehen?", richtig: "Es bleibt in Ruhe, die Kräfte heben sich auf.", falsch: [FALSCH("Das Seil bewegt sich zur stärkeren Person.", "Beide ziehen laut Aufgabe gleich stark."), FALSCH("Das Seil reißt in jedem Fall sofort.", "Ein Seil hält Zugkräfte innerhalb seiner Belastungsgrenze aus.")], hint: "Wie groß sind die beiden Zugkräfte im Vergleich?", erklaerung: "Zwei gleich große, entgegengesetzte Kräfte halten sich im Gleichgewicht." },
    { frage: "Ein Kind hängt ruhig an einer Reckstange. Welche Aussage stimmt?", richtig: "Haltekraft und Gewichtskraft sind gleich groß.", falsch: [FALSCH("Auf das Kind wirkt gar keine Kraft.", "Die Erde zieht das Kind an. Warum fällt es trotzdem nicht?"), FALSCH("Die Haltekraft ist größer als die Gewichtskraft.", "Dann würde das Kind nach oben beschleunigt. Es hängt aber ruhig.")], hint: "Das Kind bewegt sich nicht. Was folgt daraus für die Kräfte?", erklaerung: "Die Hände halten mit genau so viel Kraft nach oben, wie die Gewichtskraft nach unten zieht." },
    { frage: "Ein Puck gleitet auf sehr glattem Eis fast gleich schnell geradeaus. Warum ändert sich seine Bewegung kaum?", richtig: "Fast keine Kraft bremst ihn.", falsch: [FALSCH("Eine Kraft schiebt ihn weiter.", "Nach dem Schlag schiebt nichts mehr. Braucht ein Körper eine Kraft, um gleich schnell zu bleiben?"), FALSCH("Er wird langsam immer schneller.", "Seine Geschwindigkeit bleibt fast gleich. Welche Kräfte wirken längs der Bahn?")], hint: "Braucht ein Körper eine Kraft, um seine Geschwindigkeit zu behalten?", erklaerung: "Ohne bremsende Kraft bleibt die Bewegung gleich. Auf glattem Eis bremst fast nichts." },
    { frage: "Ein Bild hängt an einem Nagel an der Wand. Warum fällt es nicht herunter?", richtig: "Der Nagel hält genauso stark dagegen.", falsch: [FALSCH("Auf das Bild wirkt keine Gewichtskraft.", "Die Erde zieht auch am Bild. Was verhindert, dass es fällt?"), FALSCH("Der Nagel zieht stärker als die Erde.", "Dann würde das Bild nach oben beschleunigt. Es hängt aber ruhig.")], hint: "Welche Kraft zieht das Bild nach unten? Was hält dagegen?", erklaerung: "Die Kraft des Nagels nach oben ist so groß wie die Gewichtskraft: Kräftegleichgewicht." },
    { frage: "Zwei Kinder drücken von links und von rechts gleich stark gegen eine Kiste. Was passiert?", richtig: "Die Kiste bleibt in Ruhe.", falsch: [FALSCH("Die Kiste bewegt sich nach rechts.", "Beide drücken gleich stark. Warum sollte eine Seite gewinnen?"), FALSCH("Die Kiste wird immer schneller.", "Die beiden Kräfte sind gleich groß und entgegengesetzt. Was folgt daraus?")], hint: "Wie groß sind die beiden Kräfte im Vergleich, und in welche Richtungen zeigen sie?", erklaerung: "Gleich große, entgegengesetzte Kräfte heben sich auf: Die Bewegung der Kiste ändert sich nicht." },
  ];
  return poolAufgabe(level === 2 ? richtung : gleich, rng, `kraft-bewegungsaenderung ${level}`);
}

/** Sätze, die die KRAFT beschreiben (wer zieht, schiebt, drückt wohin) – nie nur die Bewegung: Kraft- und Bewegungsrichtung sind
 *  nicht immer gleich (Fehlvorstellung „Kraft in Bewegungsrichtung“). Nur Pfeile mit ganzzahliger Länge (waagerecht, senkrecht, 3-4-5). */
type Richtung = "waagerecht nach rechts" | "waagerecht nach links" | "senkrecht nach oben" | "senkrecht nach unten" | "schräg nach oben rechts" | "schräg nach oben links" | "schräg nach unten rechts" | "schräg nach unten links";
const GEGEN: Record<Richtung, [Richtung, Richtung]> = {
  "waagerecht nach rechts": ["waagerecht nach links", "senkrecht nach oben"], "waagerecht nach links": ["waagerecht nach rechts", "senkrecht nach unten"],
  "senkrecht nach oben": ["senkrecht nach unten", "waagerecht nach rechts"], "senkrecht nach unten": ["senkrecht nach oben", "waagerecht nach links"],
  "schräg nach oben rechts": ["schräg nach unten links", "schräg nach oben links"], "schräg nach oben links": ["schräg nach unten rechts", "schräg nach oben rechts"],
  "schräg nach unten rechts": ["schräg nach oben links", "schräg nach unten links"], "schräg nach unten links": ["schräg nach oben rechts", "schräg nach unten rechts"],
};
const PFEILRICHTUNGEN: { text: string; dx: number; dy: number; richtig: Richtung }[] = [
  { text: "Ein Kind zieht einen Schlitten am Seil waagerecht nach rechts.", dx: 4, dy: 0, richtig: "waagerecht nach rechts" },
  { text: "Eine Schubkarre wird nach rechts geschoben.", dx: 3, dy: 0, richtig: "waagerecht nach rechts" },
  { text: "Ein Gummiband zieht einen Haken waagerecht nach rechts.", dx: 5, dy: 0, richtig: "waagerecht nach rechts" },
  { text: "Ein Hund zieht an der Leine waagerecht nach links.", dx: -5, dy: 0, richtig: "waagerecht nach links" },
  { text: "Ein Wagen wird von hinten nach links geschoben.", dx: -4, dy: 0, richtig: "waagerecht nach links" },
  { text: "Ein Magnet zieht eine Eisenkugel nach links.", dx: -3, dy: 0, richtig: "waagerecht nach links" },
  { text: "Die Erde zieht einen Apfel nach unten.", dx: 0, dy: -3, richtig: "senkrecht nach unten" },
  { text: "Die Gewichtskraft zieht ein Buch nach unten.", dx: 0, dy: -4, richtig: "senkrecht nach unten" },
  { text: "Eine Hand drückt einen Ball senkrecht nach unten ins Wasser.", dx: 0, dy: -5, richtig: "senkrecht nach unten" },
  { text: "Ein Kran zieht einen Kasten am Seil senkrecht nach oben.", dx: 0, dy: 4, richtig: "senkrecht nach oben" },
  { text: "Ein Gewichtheber drückt die Hantel senkrecht nach oben.", dx: 0, dy: 5, richtig: "senkrecht nach oben" },
  { text: "Ein Kind hebt seinen Rucksack senkrecht nach oben.", dx: 0, dy: 3, richtig: "senkrecht nach oben" },
  { text: "Ein Kind zieht einen Bollerwagen an der Deichsel schräg nach oben rechts.", dx: 4, dy: 3, richtig: "schräg nach oben rechts" },
  { text: "Eine Frau zieht ihren Koffer am Griff schräg nach oben rechts.", dx: 3, dy: 4, richtig: "schräg nach oben rechts" },
  { text: "Ein Mann zieht einen Wäschekorb am Henkel schräg nach oben links.", dx: -4, dy: 3, richtig: "schräg nach oben links" },
  { text: "Ein Seil zieht ein Boot schräg nach oben links an den Steg.", dx: -3, dy: 4, richtig: "schräg nach oben links" },
  { text: "Eine Frau schiebt einen Kinderwagen am Griff schräg nach unten rechts.", dx: 4, dy: -3, richtig: "schräg nach unten rechts" },
  { text: "Ein Kind drückt einen Rasenmäher am Griff schräg nach unten rechts.", dx: 3, dy: -4, richtig: "schräg nach unten rechts" },
  { text: "Ein Mann schiebt einen Einkaufswagen am Griff schräg nach unten links.", dx: -4, dy: -3, richtig: "schräg nach unten links" },
  { text: "Eine Hand drückt einen Stempel schräg nach unten links auf das Papier.", dx: -3, dy: -4, richtig: "schräg nach unten links" },
];

/** Stufe 3: Kraft vollständig angeben (Betrag, Richtung, Angriffspunkt); ort = Angriffspunkt am Körper, falschOrt = typische Verwechslung */
const KRAFT_SZENEN: { text: string; koerper: string; F: number; richtung: Richtung; ort: string; falschOrt: string; grundOrt: string }[] = [
  { text: "Ein Kind zieht mit 40 N an einem Seil, das vorne am Schlitten befestigt ist. Das Seil verläuft waagerecht nach rechts.", koerper: "den Schlitten", F: 40, richtung: "waagerecht nach rechts", ort: "Seilöse am Schlitten", falschOrt: "Hand des Kindes", grundOrt: "Die Hand gehört zum Kind, nicht zum Schlitten. Wo berührt das Seil den Schlitten?" },
  { text: "Ein Kran hält eine Kiste an einem Haken oben auf der Kiste. Das Seil zieht mit 2000 N senkrecht nach oben.", koerper: "die Kiste", F: 2000, richtung: "senkrecht nach oben", ort: "Haken auf der Kiste", falschOrt: "Spitze des Krans", grundOrt: "Die Spitze des Krans gehört nicht zur Kiste. Wo greift das Seil an der Kiste an?" },
  { text: "Ein Rucksack hängt an einem Haken. Die Erde zieht ihn mit 50 N an.", koerper: "den Rucksack", F: 50, richtung: "senkrecht nach unten", ort: "Mitte des Rucksacks", falschOrt: "Haken an der Wand", grundOrt: "Die Erde zieht am Rucksack selbst, nicht am Haken. Wo zeichnet man die Gewichtskraft ein?" },
  { text: "Eine Frau schiebt einen Einkaufswagen mit 30 N am Griff waagerecht nach links.", koerper: "den Wagen", F: 30, richtung: "waagerecht nach links", ort: "Griff des Wagens", falschOrt: "Vorderrad des Wagens", grundOrt: "Die Frau berührt den Wagen nicht am Rad. Wo drückt ihre Hand?" },
  { text: "Ein Kind drückt mit 20 N waagerecht nach rechts gegen die Türklinke.", koerper: "die Tür", F: 20, richtung: "waagerecht nach rechts", ort: "Türklinke", falschOrt: "Türscharnier", grundOrt: "Am Scharnier drückt niemand. Wo berührt die Hand die Tür?" },
  { text: "Die Leine zieht einen Hund am Halsband mit 80 N waagerecht nach links zurück.", koerper: "den Hund", F: 80, richtung: "waagerecht nach links", ort: "Halsband des Hundes", falschOrt: "Hand der Besitzerin", grundOrt: "Die Hand gehört nicht zum Hund. Wo greift die Leine am Hund an?" },
  { text: "Ein Gewichtheber drückt eine Hantel an der Stange mit 600 N senkrecht nach oben.", koerper: "die Hantel", F: 600, richtung: "senkrecht nach oben", ort: "Stange der Hantel", falschOrt: "Füße des Gewichthebers", grundOrt: "Die Füße berühren die Hantel nicht. Wo drücken die Hände gegen die Hantel?" },
  { text: "Ein Kind zieht einen Bollerwagen an der Deichsel mit 60 N schräg nach oben rechts.", koerper: "den Wagen", F: 60, richtung: "schräg nach oben rechts", ort: "Deichsel des Wagens", falschOrt: "Schulter des Kindes", grundOrt: "Die Schulter gehört zum Kind, nicht zum Wagen. Wo zieht das Kind am Wagen?" },
  { text: "Ein Mann schiebt einen Rasenmäher am Griff mit 90 N schräg nach unten rechts.", koerper: "den Rasenmäher", F: 90, richtung: "schräg nach unten rechts", ort: "Griff des Rasenmähers", falschOrt: "Messer des Rasenmähers", grundOrt: "Das Messer berührt der Mann nicht. Wo drücken seine Hände?" },
];

function kraftPfeilLesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const laenge = between(rng, 2, 7);
    const fall = pick(rng, [
      { dx: laenge, dy: 0, text: "nach rechts", x: 3, y: 3 },
      { dx: -laenge, dy: 0, text: "nach links", x: 8, y: 3 },
      { dx: 0, dy: laenge, text: "nach oben", x: 4, y: 1 },
      { dx: 0, dy: -laenge, text: "nach unten", x: 4, y: 6 },
    ]);
    const szene: KraftSzene = { breite: 10, hoehe: 7, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x: fall.x, y: fall.y, b: 2, h: 1.5, name: "Klotz" }], pfeile: [{ name: "F", von: [fall.x, fall.y], dx: fall.dx, dy: fall.dy, farbe: 1, koerper: 0 }] };
    return {
      intro: [{ t: "text", parts: ["Im Diagramm wirkt eine Kraft auf einen Klotz.", "Der Maßstab steht unter dem Bild: 1 Kästchen entspricht 1 N."] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [schritt("Wie groß ist die Kraft?", [zahlFeld(laenge, "N", { label: "$F =$" })], "Zähle, wie viele Kästchen der Pfeil lang ist. Jedes Kästchen ist 1 N.", `Der Pfeil ist $${deutsch(laenge)}$ Kästchen lang, also $${deutsch(laenge)}$ N.`)],
      context: `kraft-pfeil-lesen 1 ${laenge}${fall.text}`,
    };
  }
  if (level === 2) {
    const je = pick(rng, [2, 3, 4, 5, 10]);
    const laenge = between(rng, 2, 7);
    const wert = laenge * je;
    const szene: KraftSzene = { breite: 11, hoehe: 7, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: 3, y: 2, b: 2, h: 1.5, name: "Klotz" }], pfeile: [{ name: "F", von: [3, 2], dx: laenge, dy: 0, farbe: 1, koerper: 0 }] };
    return {
      intro: [{ t: "text", parts: ["Im Diagramm wirkt eine Kraft auf einen Klotz.", `Der Maßstab steht unter dem Bild: 1 Kästchen entspricht $${deutsch(je)}$ N.` ] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [
schritt("Wie viele Kästchen ist der Pfeil lang?", [{ t: "text", parts: ["Der Pfeil ist ", zahlGap(laenge, { fehler: [{ wert, frage: "Das ist schon die Kraft in Newton. Gefragt ist die Länge in Kästchen.", tag: "Kraft statt Kästchen" }] }), " Kästchen lang."] }], "Zähle die Kästchen vom Anfang bis zur Spitze.", `Der Pfeil ist $${deutsch(laenge)}$ Kästchen lang.`),
schritt("Wie groß ist die Kraft?", [zahlFeld(wert, "N", { label: "$F =$", fehler: [{ wert: laenge, frage: "Das ist die Zahl der Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] })], "Wie viel Newton gehören zu einem Kästchen? Wie viele Kästchen hat der Pfeil?", `$${deutsch(laenge)}$ Kästchen mal $${deutsch(je)}$ N ergibt $${deutsch(wert)}$ N.`),
      ],
      context: `kraft-pfeil-lesen 2 ${laenge}${je}`,
    };
  }
  const je = pick(rng, [1, 2, 3, 4, 5, 10]);
  const kombis = [
    [1, 3, 5], [2, 4, 6], [2, 3, 5], [1, 4, 6], [2, 5, 6], [3, 4, 7], [1, 2, 5], [2, 4, 7]
  ];
  const laengen = pick(rng, kombis);
  const werte = laengen.map((l) => l * je);
  const ordnung = werte.map((w) => `${deutsch(w)} N`);
  const szene: KraftSzene = { breite: 12, hoehe: 7, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: 2, y: 1, b: 1.4, h: 1.2, name: "Klotz" }], pfeile: [
    { name: "F_1", von: [2, 1], dx: laengen[0]!, dy: 0, farbe: 1, koerper: 0 },
    { name: "F_2", von: [2, 3], dx: laengen[1]!, dy: 0, farbe: 1, koerper: 0 },
    { name: "F_3", von: [2, 5], dx: laengen[2]!, dy: 0, farbe: 1, koerper: 0 },
  ] };
  return {
    intro: [{ t: "text", parts: ["Drei Kräfte wirken auf einen Klotz.", `Der Maßstab steht unter dem Bild: 1 Kästchen entspricht $${deutsch(je)}$ N.` ] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
    steps: [
      schritt("Ordne die drei Kräfte nach ihrem Betrag.", [ordnenGemischt(rng, ordnung, "von klein nach groß")], "Zähle die Kästchen jedes Pfeils und rechne mit dem Maßstab.", ordnung.join(" < ")),
schritt("Wie groß ist die größte Kraft?", [zahlFeld(werte[2]!, "N", { label: "$F_{\\max} =$", fehler: [{ wert: laengen[2]!, frage: "Das ist die Zahl der Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] })], "Nimm den längsten Pfeil und rechne mit dem Maßstab.", `Die größte Kraft ist $${deutsch(werte[2]!)}$ N.`),
    ],
    context: `kraft-pfeil-lesen 3 ${je}${laengen.join("-")}`,
  };
}

function kraftPfeilZeichnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const laenge = between(rng, 2, 6);
    const richt = pick(rng, [
      { text: "nach rechts", dx: laenge, dy: 0, x: 2, y: 2, falsch: ["senkrecht nach oben", "waagerecht nach links"] },
      { text: "nach oben", dx: 0, dy: laenge, x: 4, y: 1, falsch: ["waagerecht nach rechts", "senkrecht nach unten"] },
      { text: "nach links", dx: -laenge, dy: 0, x: 7, y: 2, falsch: ["waagerecht nach rechts", "senkrecht nach oben"] },
      { text: "nach unten", dx: 0, dy: -laenge, x: 4, y: 5, falsch: ["senkrecht nach oben", "waagerecht nach links"] },
    ]);
    const szene: KraftSzene = { breite: 10, hoehe: 7, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x: richt.x, y: richt.y, b: 2, h: 1.5, name: "Klotz" }] };
    return {
      intro: [{ t: "text", parts: [`Ein Klotz wird ${richt.text} gezogen.`, "Der Maßstab ist 1 Kästchen entspricht 1 N."] }, SZENE(szene.breite, szene.hoehe, undefined, szene.koerper, undefined, szene.masstab)],
      steps: [
        schritt(`Zeichne die Kraft $${deutsch(laenge)}$ N ${richt.text}.`, [ZEICHNE(szene, [{ name: "F", von: [richt.x, richt.y], dx: richt.dx, dy: richt.dy, fest: true }], "1 Kästchen entspricht 1 N")], `Setze die Spitze so, dass der Pfeil ${richt.text} zeigt und die Länge zum Maßstab passt.`, `Der Pfeil beginnt am Klotz und ist $${deutsch(laenge)}$ Kästchen lang.`),

      ],
      context: `kraft-pfeil-zeichnen 1 ${laenge}${richt.text}`,
    };
  }
  if (level === 2) {
    const faelle = [
      { dx: 3, dy: 4, je: 1, richtung: "schräg nach oben rechts" },
      { dx: 4, dy: 3, je: 1, richtung: "schräg nach oben rechts" },
      { dx: -3, dy: 4, je: 1, richtung: "schräg nach oben links" },
      { dx: -4, dy: 3, je: 1, richtung: "schräg nach oben links" },
      { dx: 3, dy: -4, je: 1, richtung: "schräg nach unten rechts" },
      { dx: 4, dy: -3, je: 1, richtung: "schräg nach unten rechts" },
      { dx: -3, dy: -4, je: 1, richtung: "schräg nach unten links" },
      { dx: -4, dy: -3, je: 1, richtung: "schräg nach unten links" },
      { dx: 3, dy: 4, je: 2, richtung: "schräg nach oben rechts" },
      { dx: 4, dy: 3, je: 2, richtung: "schräg nach oben rechts" },
      { dx: -3, dy: 4, je: 2, richtung: "schräg nach oben links" },
      { dx: -4, dy: 3, je: 2, richtung: "schräg nach oben links" },
      { dx: 3, dy: -4, je: 2, richtung: "schräg nach unten rechts" },
      { dx: 4, dy: -3, je: 2, richtung: "schräg nach unten rechts" },
      { dx: 6, dy: 8, je: 1, richtung: "schräg nach oben rechts" },
      { dx: 8, dy: 6, je: 1, richtung: "schräg nach oben rechts" },
      { dx: -6, dy: 8, je: 1, richtung: "schräg nach oben links" },
      { dx: 3, dy: 4, je: 5, richtung: "schräg nach oben rechts" },
      { dx: 4, dy: 3, je: 5, richtung: "schräg nach oben rechts" },
      { dx: -3, dy: 4, je: 5, richtung: "schräg nach oben links" },
      { dx: -4, dy: 3, je: 5, richtung: "schräg nach oben links" },
    ] as const;
    const fall = pick(rng, faelle);
    const x = fall.dx < 0 ? 9 : 3;
    const y = fall.dy < 0 ? 6 : 2;
    const szene: KraftSzene = { breite: 12, hoehe: 9, masstab: { je: fall.je, einheit: "N" }, koerper: [{ art: "kasten", x, y, b: 2, h: 1.5, name: "Klotz" }] };
    return {
      intro: [{ t: "text", parts: [`Ein Klotz wird ${fall.richtung} gezogen.`, `Der Maßstab ist 1 Kästchen entspricht $${deutsch(fall.je)}$ N.`] }, SZENE(szene.breite, szene.hoehe, undefined, szene.koerper, undefined, szene.masstab)],
      steps: [
        schritt(`Zeichne die Kraft: ${deutsch(Math.abs(fall.dx))} Kästchen nach ${fall.dx < 0 ? "links" : "rechts"} und ${deutsch(Math.abs(fall.dy))} Kästchen nach ${fall.dy < 0 ? "unten" : "oben"}.`, [ZEICHNE(szene, [{ name: "F", von: [x, y], dx: fall.dx, dy: fall.dy, fest: true }], `1 Kästchen entspricht ${deutsch(fall.je)} N`)], "Gehe vom Angriffspunkt aus erst waagerecht, dann senkrecht die angegebenen Kästchen weit. Dort liegt die Spitze.", `Der Pfeil zeigt ${fall.richtung}: ${deutsch(Math.abs(fall.dx))} Kästchen nach ${fall.dx < 0 ? "links" : "rechts"} und ${deutsch(Math.abs(fall.dy))} Kästchen nach ${fall.dy < 0 ? "unten" : "oben"}.`),
      ],
      context: `kraft-pfeil-zeichnen 2 ${fall.dx}${fall.dy}${fall.je}`,
    };
  }
  const faelle = [
    { F: 2, je: 1 }, { F: 3, je: 1 }, { F: 4, je: 1 }, { F: 5, je: 1 }, { F: 6, je: 1 },
    { F: 4, je: 2 }, { F: 6, je: 2 }, { F: 8, je: 2 }, { F: 10, je: 2 }, { F: 12, je: 2 },
    { F: 6, je: 3 }, { F: 9, je: 3 }, { F: 12, je: 3 }, { F: 15, je: 3 },
    { F: 8, je: 4 }, { F: 12, je: 4 }, { F: 16, je: 4 }, { F: 20, je: 4 },
    { F: 10, je: 5 }, { F: 15, je: 5 }, { F: 20, je: 5 }, { F: 25, je: 5 }, { F: 30, je: 5 },
    { F: 20, je: 10 }, { F: 30, je: 10 }, { F: 40, je: 10 }, { F: 50, je: 10 },
  ] as const;
  const { F: kraft, je } = pick(rng, faelle);
  const dx = kraft / je;
  const szene: KraftSzene = { breite: 12, hoehe: 6, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: 3, y: 2, b: 2, h: 1.5, name: "Klotz" }] };
  return {
    intro: [{ t: "text", parts: [`Ein Klotz wird mit $${deutsch(kraft)}$ N nach rechts gezogen.`, `Der Maßstab ist 1 Kästchen entspricht $${deutsch(je)}$ N.`] }, SZENE(szene.breite, szene.hoehe, undefined, szene.koerper, undefined, szene.masstab)],
    steps: [
      schritt(`Zeichne die Kraft $${deutsch(kraft)}$ N nach rechts.`, [ZEICHNE(szene, [{ name: "F", von: [3, 2], dx, dy: 0, fest: true }], `1 Kästchen entspricht ${deutsch(je)} N`)], `Wie viele Kästchen brauchst du für $${deutsch(kraft)}$ N, wenn ein Kästchen $${deutsch(je)}$ N ist?`, `$${deutsch(kraft)}$ N sind $${deutsch(dx)}$ Kästchen zu je $${deutsch(je)}$ N.`),
      schritt("Wie lang ist der Pfeil in Kästchen?", [{ t: "text", parts: ["Der Pfeil ist ", zahlGap(dx, je === 1 ? {} : { fehler: [{ wert: kraft, frage: "Das ist die Kraft in Newton. Wie viele Kästchen braucht man dafür?", tag: "Kraft statt Kästchen" }] }), " Kästchen lang."] }], "Teile die Kraft durch den Wert eines Kästchens.", `$${deutsch(kraft)}$ N durch $${deutsch(je)}$ N je Kästchen ergibt $${deutsch(dx)}$ Kästchen.`),
    ],
    context: `kraft-pfeil-zeichnen 3 ${kraft}${je}`,
  };
}

/** Drei Angriffspunkte: genau einer liegt an der gewählten Seite, die beiden anderen an der Gegenseite. */
function angriffsPunkte(seite: "rechten" | "linken", zielIndex: number, yZiel: number): [number, number][] {
  const punkte: [number, number][] = [];
  let yAndere = 1;
  const xZiel = seite === "rechten" ? 4 : 2;
  const xAndere = seite === "rechten" ? 2 : 4;
  for (let i = 0; i < 3; i++) {
    if (i === zielIndex) punkte.push([xZiel, yZiel]);
    else { punkte.push([xAndere, yAndere]); yAndere += 2; }
  }
  return punkte;
}

function kraftAngriffspunkt(level: Level, rng: Rng): Gen {
  const namen = ["A", "B", "C"];
  if (level === 1) {
    const seite = pick(rng, ["rechten", "linken"] as const);
    const richtig = between(rng, 0, 2);
    const yZiel = pick(rng, [1, 2, 3, 4]);
    const punkte = angriffsPunkte(seite, richtig, yZiel);
    const szene: KraftSzene = { breite: 8, hoehe: 6, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x: 3, y: 2, b: 3, h: 3, name: "Klotz" }], punkte };
    const gegenseite = seite === "rechten" ? "links" : "rechts";
    return {
      intro: [{ t: "text", parts: ["An einem Klotz sind drei Angriffspunkte markiert.", `Die Kraft soll an der ${seite} Seite angreifen.`] }, SZENE(szene.breite, szene.hoehe, undefined, szene.koerper, punkte)],
steps: [schritt("An welchem Punkt greift die Kraft an?", [wahl(rng, `Punkt ${namen[richtig]!}`, [0, 1, 2].filter((i) => i !== richtig).map((i) => FALSCH(`Punkt ${namen[i]}`, `Punkt ${namen[i]} liegt ${gegenseite}, nicht an der ${seite} Seite. Wo muss die Kraft ansetzen?`)))], `Welche Punkte liegen an der ${seite} Seite des Klotzes?`, `Punkt ${namen[richtig]} liegt an der ${seite} Seite des Klotzes. Dort greift die Kraft an.`)],
      context: `kraft-angriffspunkt 1 ${seite}${richtig}${yZiel}`,
    };
  }
  if (level === 2) {
    const seite = pick(rng, ["rechten", "linken"] as const);
    const richtig = between(rng, 0, 2);
    const yZiel = pick(rng, [1, 2, 3, 4]);
    const kraft = between(rng, 2, 6);
    const punkte = angriffsPunkte(seite, richtig, yZiel);
    const xZiel = seite === "rechten" ? 4 : 2;
    const dx = seite === "rechten" ? kraft : -kraft;
    const richtungText = seite === "rechten" ? "nach rechts" : "nach links";
    const szene: KraftSzene = { breite: 12, hoehe: 6, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x: 3, y: 2, b: 3, h: 3, name: "Klotz" }], punkte };
    return {
      intro: [{ t: "text", parts: [`Der Klotz wird an der ${seite} Seite ${richtungText} gezogen.`, "Der Maßstab ist 1 Kästchen entspricht 1 N."] }, SZENE(szene.breite, szene.hoehe, undefined, szene.koerper, punkte)],
      steps: [schritt(`Zeichne die Kraft $${deutsch(kraft)}$ N am Angriffspunkt der ${seite} Seite.`, [ZEICHNE(szene, [{ name: "F", von: [xZiel, yZiel], dx, dy: 0, fest: true }], "1 Kästchen entspricht 1 N")], `Welcher Punkt liegt an der ${seite} Seite? Wie viele Kästchen braucht der Pfeil bei 1 N je Kästchen?`, `Der Pfeil beginnt an Punkt ${namen[richtig]}, zeigt ${richtungText} und ist $${deutsch(kraft)}$ Kästchen lang.`)],
      context: `kraft-angriffspunkt 2 ${seite}${richtig}${yZiel}${kraft}`,
    };
  }
  // Stufe 3: Pfeil entlang seiner Wirkungslinie verschieben (Ziehen rechts wird Schieben links, gleiche Linie); der dritte Punkt liegt neben der Linie
  const kraft = pick(rng, [2, 3, 4, 5, 6]);
  const yStart = pick(rng, [1, 2, 3]);
  const yDaneben = pick(rng, [1, 2, 3, 4].filter((y) => y !== yStart));
  const punkte: [number, number][] = [[4, yStart], [2, yStart], [2, yDaneben]];
  const szene: KraftSzene = { breite: 12, hoehe: 6, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x: 3, y: 2, b: 3, h: 3, name: "Klotz" }], punkte, pfeile: [{ name: "F", von: [4, yStart], dx: kraft, dy: 0, farbe: 1, koerper: 0 }] };
  const ohnePfeil: KraftSzene = { ...szene, pfeile: [] };
  return {
    intro: [{ t: "text", parts: [`Ein Klotz wird an Punkt A mit $${deutsch(kraft)}$ N nach rechts gezogen. Die Wirkungslinie ist die Gerade, auf der der Pfeil liegt.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, punkte)],
    steps: [
      schritt(`Statt zu ziehen, wird der Klotz von links geschoben. Zeichne dieselbe Kraft an dem Punkt der linken Seite, der auf derselben Wirkungslinie liegt.`, [ZEICHNE(ohnePfeil, [{ name: "F", von: [2, yStart], dx: kraft, dy: 0, fest: true }], "1 Kästchen entspricht 1 N")],
        "Verlängere den Pfeil gedanklich nach links. Welcher Punkt der linken Seite liegt auf dieser Geraden?", `Punkt B liegt auf derselben waagerechten Linie wie A. Der Pfeil beginnt dort, zeigt nach rechts und ist $${deutsch(kraft)}$ Kästchen lang.`),
      schritt("Was ändert sich an der Wirkung auf den Klotz?", [wahl(rng, "Die Wirkung bleibt gleich.", [
        FALSCH("Die Wirkung wird größer.", "Betrag und Richtung sind gleich geblieben, die Wirkungslinie auch. Was sollte sich dann ändern?"),
        FALSCH("Der Klotz bewegt sich nach links.", "Der Pfeil zeigt weiterhin nach rechts. Wohin schiebt die Kraft den Klotz?"),
      ])], "Was ist an der Kraft gleich geblieben: Betrag, Richtung, Wirkungslinie?", "Betrag, Richtung und Wirkungslinie sind gleich. Entlang der Wirkungslinie verschoben bleibt die Wirkung gleich."),
    ],
    context: `kraft-angriffspunkt 3 ${kraft}${yStart}${yDaneben}`,
  };
}

function kraftSpracheGrafik(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Satz → Pfeil: drei Bilder mit Kraftpfeil zur Auswahl (gleiche Länge, verschiedene Richtungen)
    const p = pick(rng, PFEILRICHTUNGEN);
    const VEK: Record<Richtung, [number, number]> = {
      "waagerecht nach rechts": [1, 0], "waagerecht nach links": [-1, 0], "senkrecht nach oben": [0, 1], "senkrecht nach unten": [0, -1],
      "schräg nach oben rechts": [1, 1], "schräg nach oben links": [-1, 1], "schräg nach unten rechts": [1, -1], "schräg nach unten links": [-1, -1],
    };
    const bild = (r: Richtung): Content => {
      const [ex, ey] = VEK[r];
      const dx = ex * (ey ? 2 : 3), dy = ey * (ex ? 2 : 3);
      return SZENE(7, 7, [{ name: "F", von: [3.5, 3.5], dx, dy, farbe: 1, koerper: 0 }], [{ art: "kasten", x: 3.5, y: 3.5, b: 1.6, h: 1.2, name: "Körper" }]);
    };
    const m = shuffled(rng, [p.richtig, ...GEGEN[p.richtig]]);
    const choice = {
      t: "choice", options: m.map((_, i) => `Bild ${"ABC"[i]}`), answer: [m.indexOf(p.richtig)], cards: m.map(bild),
      mistakes: m.flatMap((r, option) => (r === p.richtig ? [] : [{ option, message: "Lies noch einmal: Wohin wird gezogen, geschoben oder gedrückt? Dorthin zeigt die Spitze." }])),
    } as Content;
    return {
      intro: [{ t: "text", parts: [p.text] }],
      steps: [schritt("Welches Bild zeigt den passenden Kraftpfeil?", [choice], "Wohin wird gezogen, geschoben oder gedrückt? Dorthin zeigt die Spitze des Kraftpfeils.", `Die Kraft wirkt ${p.richtig}, also zeigt die Spitze des Pfeils ${p.richtig}.`)],
      context: `kraft-sprache-grafik 1 ${p.text.slice(0, 24)}`,
    };
  }
  if (level === 2) {
    const p = pick(rng, PFEILRICHTUNGEN);
    const betrag = Math.hypot(p.dx, p.dy);
    const x = p.dx < 0 ? 7 : 2, y = p.dy < 0 ? 6 : 1;
    const szene: KraftSzene = { breite: 10, hoehe: 8, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x, y, b: 2, h: 1.5, name: "Klotz" }], pfeile: [{ name: "F", von: [x, y], dx: p.dx, dy: p.dy, farbe: 1, koerper: 0 }] };
    const [gegen, quer] = GEGEN[p.richtig];
    const falscherBetrag = betrag + pick(rng, [-1, 1, 2]);
    return {
      intro: [{ t: "text", parts: ["Der Pfeil zeigt eine Kraft auf den Klotz. Ein Kästchen entspricht 1 N."] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper)],
      steps: [schritt("Welche Beschreibung passt zum Pfeil?", [wahl(rng, `${betrag} N ${p.richtig}`, [
        FALSCH(`${betrag} N ${gegen}`, "Der Betrag stimmt. Schau auf die Spitze: Wohin zeigt sie?"),
        FALSCH(`${falscherBetrag} N ${p.richtig}`, "Die Richtung stimmt. Zähle die Kästchen vom Anfang bis zur Spitze noch einmal."),
        FALSCH(`${betrag} N ${quer}`, "Der Betrag stimmt. Schau auf die Spitze: Wohin zeigt sie?"),
      ])], "Die Länge gibt den Betrag an, die Spitze die Richtung. Wie viele Kästchen ist der Pfeil lang?", `Der Pfeil ist ${betrag} Kästchen lang und zeigt ${p.richtig}: ${betrag} N ${p.richtig}.`)],
      context: `kraft-sprache-grafik 2 ${p.text.slice(0, 20)} ${falscherBetrag}`,
    };
  }
  const s = pick(rng, KRAFT_SZENEN);
  const [gegen] = GEGEN[s.richtung];
  const angabe = (F: number, r: string, ort: string) => `${deutsch(F)} N, ${r}, Angriffspunkt: ${ort}`;
  const falsch = sample(rng, [
    FALSCH(angabe(s.F, gegen, s.ort), "Betrag und Angriffspunkt stimmen. Lies noch einmal: In welche Richtung wird gezogen oder gedrückt?"),
    FALSCH(angabe(s.F * 10, s.richtung, s.ort), "Richtung und Angriffspunkt stimmen. Welcher Betrag steht im Text?"),
    FALSCH(angabe(s.F, s.richtung, s.falschOrt), s.grundOrt),
  ], 2);
  return {
    intro: [{ t: "text", parts: [s.text] }],
    steps: [schritt(`Welche Angabe beschreibt die Kraft auf ${s.koerper} vollständig und richtig?`, [wahl(rng, angabe(s.F, s.richtung, s.ort), falsch)],
      "Prüfe alle drei Angaben einzeln: Betrag, Richtung und den Punkt, an dem die Kraft den Körper berührt.",
      `Betrag ${deutsch(s.F)} N, Richtung ${s.richtung}, Angriffspunkt am Körper selbst: ${s.ort}.`)],
    context: `kraft-sprache-grafik 3 ${s.koerper} ${s.F}`,
  };
}

// ---------------------------------------------------------------------------
// 3.4 Masse ist träge

const TRAEGHEIT = [
  { text: "Im Bus wird gebremst, ein Fahrgast fällt nach vorn.", art: "bewegung" },
  { text: "Ein Tischtuch wird schnell weggezogen, das Geschirr bleibt stehen.", art: "ruhe" },
  { text: "Ein Hammerstiel schlägt auf den Boden, der Kopf sitzt fester.", art: "bewegung" },
  { text: "Ein Ball rollt auf einer glatten Eisfläche lange weiter.", art: "bewegung" },
  { text: "Ein Buch liegt ruhig auf dem Tisch und bleibt liegen.", art: "ruhe" },
  { text: "Beim schnellen Anfahren wird ein Fahrgast in den Sitz gedrückt.", art: "ruhe" },
  { text: "Eine Kugel rollt in der Kurve tangential geradeaus weiter.", art: "richtung" },
  { text: "Ein Radfahrer rollt nach dem Treten ohne Kraftaufwand weiter.", art: "bewegung" },
  { text: "Ein gefülltes Wasserglas steht auf einem Block und bleibt stehen.", art: "ruhe" },
  { text: "Ein Fahrgast muss sich in einer scharfen Kurve festhalten.", art: "richtung" },
  { text: "Ein Ball fliegt nach dem Wurf weiter durch die Luft.", art: "bewegung" },
  { text: "Ein Stein liegt am Berghang und bleibt unverändert liegen.", art: "ruhe" },
  { text: "Beim Ausklopfen eines Teppichs fliegt der Staub geradeaus weiter.", art: "bewegung" },
  { text: "Ein Apfel löst sich vom Baum und der Stamm schwingt ohne ihn zurück.", art: "ruhe" },
  { text: "Ein Auto rutscht auf Glatteis in der Kurve geradeaus weiter.", art: "richtung" },
  { text: "Ein Eishockeypuck gleitet nach dem Schuss gleichförmig über das Eis.", art: "bewegung" },
  { text: "Ein Skateboard stoppt am Bordstein, der Fahrer fliegt vorwärts weiter.", art: "bewegung" },
  { text: "Ein ruhendes Boot treibt erst an, wenn man kräftig rudert.", art: "ruhe" },
] as const;
const TRAEGHEITSNAMEN = ["bewegung", "ruhe", "richtung"];
const TRAEGHEIT_TEXT: Record<string, string> = {
  bewegung: "Die Bewegung bleibt erhalten.",
  ruhe: "Der Körper bleibt in Ruhe.",
  richtung: "Die Richtung bleibt erhalten.",
};

function traegheitErkennen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const karten = sample(rng, TRAEGHEIT, 8);
    const k = koerbe(rng, TRAEGHEITSNAMEN.map((n) => TRAEGHEIT_TEXT[n]!), karten.map((p) => ({ text: p.text, korb: TRAEGHEITSNAMEN.indexOf(p.art) })), 8,
      Object.fromEntries(TRAEGHEITSNAMEN.map((n) => [TRAEGHEIT_TEXT[n]!, `Prüfe das Beispiel. ${TRAEGHEIT_TEXT[n]}`])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Ein Körper behält seine Bewegung bei, solange keine Kraft ihn ändert.", "Ordne jede Beobachtung zu."] }],
      steps: [schritt("Ziehe jede Beobachtung in die passende Kategorie.", [k], "Was bleibt erhalten: die Bewegung, die Ruhe oder die Richtung?", "Trägheit zeigt sich, wenn ein Körper seine Bewegung oder Ruhe beibehält.", { keyInstruction: "Ziehe jede Beobachtung in den passenden Korb." })],
      context: `traegheit-erkennen 1 ${k.left.join("|")}`,
    };
  }
  // Stufe 2: Erklärung aus Auswahl; Stufe 3: Vorhersage (Katalog)
  const erklaeren: Frage[] = [
    { frage: "Warum fällt ein stehender Fahrgast nach vorn, wenn der Bus bremst?", richtig: "Er behält seine Bewegung bei.", falsch: [FALSCH("Eine Kraft zieht ihn nach vorn.", "Niemand zieht ihn nach vorn. Was macht sein Körper, während der Bus langsamer wird?"), FALSCH("Der Bus schiebt ihn nach vorn.", "Der Bus wird langsamer. Was macht der Fahrgast, der nicht mitgebremst wird?")], hint: "Was passiert mit dem Körper des Fahrgastes, während der Bus langsamer wird?", erklaerung: "Der Bus wird langsamer, der Körper behält seine Geschwindigkeit bei: Er bewegt sich gegenüber dem Bus nach vorn." },
    { frage: "Warum bleibt das Geschirr stehen, wenn man das Tischtuch ruckartig wegzieht?", richtig: "Es ist träge und bleibt in Ruhe.", falsch: [FALSCH("Das Tuch drückt es nach unten.", "Das Tuch wird weggezogen. Was macht das Geschirr, wenn es kaum mitgezogen wird?"), FALSCH("Geschirr ist zu schwer zum Bewegen.", "Mit der Hand kann man es leicht bewegen. Warum bewegt es sich hier nicht?")], hint: "Das Tuch wird sehr schnell weggezogen. Was macht das Geschirr in dieser kurzen Zeit?", erklaerung: "Das Geschirr ist träge. In der kurzen Zeit wirkt kaum Kraft darauf, es bleibt in Ruhe." },
    { frage: "Ein Fahrgast wird beim Anfahren des Busses nach hinten gedrückt. Warum?", richtig: "Er bleibt in Ruhe, der Bus fährt los.", falsch: [FALSCH("Eine Kraft zieht ihn nach hinten.", "Niemand zieht ihn nach hinten. Was macht sein Körper, während der Bus losfährt?"), FALSCH("Der Bus schiebt ihn nach hinten.", "Der Bus fährt nach vorn los. Was macht der Körper des Fahrgastes?")], hint: "Was tut der Körper, während der Bus losfährt?", erklaerung: "Der Körper ist träge und bleibt zunächst in Ruhe. Der Bus fährt unter ihm los, so wirkt es, als würde er nach hinten gedrückt." },
    { frage: "Warum muss man sich in der Straßenbahn in einer Kurve festhalten?", richtig: "Der Körper bewegt sich geradeaus weiter.", falsch: [FALSCH("Eine Kraft zieht den Körper nach außen.", "Niemand zieht nach außen. Was macht der Körper, wenn die Bahn die Richtung ändert?"), FALSCH("Die Bahn wird in der Kurve schneller.", "Auch bei gleicher Geschwindigkeit muss man sich festhalten. Was ändert sich in der Kurve?")], hint: "Die Bahn ändert ihre Richtung. Was macht der Körper, wenn ihn nichts mitnimmt?", erklaerung: "Der Körper ist träge und bewegt sich geradeaus weiter. Erst die Kraft der Haltestange ändert seine Richtung." },
    { frage: "Warum fliegt Matsch vom Fahrradreifen in gerader Linie weg?", richtig: "Er bewegt sich geradeaus weiter.", falsch: [FALSCH("Eine Kraft stößt ihn nach außen.", "Wenn der Matsch sich löst, stößt ihn nichts. Was macht er, wenn ihn nichts mehr auf der Kreisbahn hält?"), FALSCH("Der Reifen wirft ihn nach vorn.", "Der Reifen hält den Matsch nur fest. Was passiert, wenn er sich löst?")], hint: "Was macht ein Körper, wenn ihn nichts mehr auf der Kreisbahn hält?", erklaerung: "Der Matsch ist träge: Sobald er sich löst, bewegt er sich in der Richtung weiter, die er gerade hatte." },
    { frage: "Den lockeren Kopf eines Hammers bekommt man fest, indem man den Stiel unten auf den Boden stößt. Warum?", richtig: "Der Kopf bewegt sich weiter nach unten.", falsch: [FALSCH("Der Boden drückt den Kopf nach oben.", "Der Boden berührt nur den Stiel. Was macht der Kopf, wenn der Stiel plötzlich stoppt?"), FALSCH("Der Stiel wird beim Stoß länger.", "Der Stiel verändert seine Länge nicht. Was macht der Kopf, wenn der Stiel plötzlich stoppt?")], hint: "Der Stiel stoppt am Boden plötzlich. Was macht der Kopf?", erklaerung: "Der Stiel stoppt, der träge Kopf bewegt sich weiter nach unten und rutscht fester auf den Stiel." },
    { frage: "Warum bekommt man Ketchup aus der Flasche, wenn man sie nach unten bewegt und ruckartig stoppt?", richtig: "Der Ketchup bewegt sich weiter.", falsch: [FALSCH("Die Luft drückt ihn heraus.", "Die Luft drückt vorher und nachher gleich. Was macht der Ketchup, wenn die Flasche plötzlich stoppt?"), FALSCH("Die Flasche drückt ihn heraus.", "Die Flasche wird nicht zusammengedrückt. Was macht der Ketchup, wenn die Flasche stoppt?")], hint: "Die Flasche stoppt plötzlich. Was macht der Inhalt?", erklaerung: "Flasche und Ketchup bewegen sich nach unten. Die Flasche stoppt, der träge Ketchup bewegt sich weiter." },
    { frage: "Warum fliegen die Tropfen weg, wenn ein Hund sein nasses Fell schüttelt?", richtig: "Sie bewegen sich weiter, das Fell kehrt um.", falsch: [FALSCH("Das Fell stößt jeden Tropfen ab.", "Das Fell hält die Tropfen eher fest. Was passiert, wenn es plötzlich die Richtung ändert?"), FALSCH("Die Tropfen werden dabei leichter.", "Die Masse der Tropfen ändert sich nicht. Was passiert, wenn das Fell die Richtung ändert?")], hint: "Das Fell ändert schnell seine Richtung. Was machen die Tropfen?", erklaerung: "Das Fell kehrt um, die trägen Tropfen bewegen sich in der alten Richtung weiter und lösen sich." },
    { frage: "Eine Münze liegt auf einer Karte über einem Glas. Schnippt man die Karte schnell weg, fällt die Münze ins Glas. Warum?", richtig: "Die Münze ist träge und bleibt liegen.", falsch: [FALSCH("Die Karte zieht sie ins Glas.", "Die Karte bewegt sich waagerecht weg. Was macht die Münze in dieser kurzen Zeit?"), FALSCH("Der Schnipser stößt sie nach unten.", "Der Finger trifft nur die Karte. Was macht die Münze, wenn die Karte weg ist?")], hint: "Die Karte ist sehr schnell weg. Was macht die Münze in dieser kurzen Zeit?", erklaerung: "Die Münze ist träge und bleibt fast an ihrer Stelle. Ohne Karte darunter fällt sie ins Glas." },
    { frage: "Warum drückt beim schnellen Start einer Achterbahn der Sitz in deinen Rücken?", richtig: "Der Sitz muss dich erst beschleunigen.", falsch: [FALSCH("Die Luft drückt dich nach hinten.", "Am Anfang ist die Bahn noch langsam. Was muss passieren, damit du schneller wirst?"), FALSCH("Die Trägheit zieht dich nach hinten.", "Trägheit ist keine Kraft, die zieht. Was muss passieren, damit dein Körper schneller wird?")], hint: "Dein Körper ist zuerst in Ruhe. Was muss passieren, damit er schneller wird?", erklaerung: "Der Körper ist träge. Der Sitz muss mit einer Kraft nach vorn drücken, damit er schneller wird." },
  ];
  const vorhersage: Frage[] = [
    { frage: "Ein Bus bremst plötzlich. Was passiert mit einem Ball, der lose auf dem Boden des Busses liegt?", richtig: "Er rollt nach vorn.", falsch: [FALSCH("Er rollt nach hinten.", "Der Bus wird langsamer. Wird der Ball mitgebremst?"), FALSCH("Er bleibt an seiner Stelle.", "Den Ball hält nichts fest. Was macht er, während der Bus langsamer wird?")], hint: "Was macht der Ball, während der Bus langsamer wird? Wird er mitgebremst?", erklaerung: "Der Ball behält seine Geschwindigkeit, der Bus wird langsamer: Der Ball rollt nach vorn." },
    { frage: "Ein Spielzeugwagen mit einer Figur obendrauf fährt gegen ein Hindernis und stoppt sofort. Was passiert mit der Figur?", richtig: "Sie fällt nach vorn.", falsch: [FALSCH("Sie fällt nach hinten.", "Der Wagen stoppt. Wird die Figur auch gestoppt?"), FALSCH("Sie bleibt stehen.", "Die Figur ist nicht festgemacht. Was macht sie, wenn der Wagen plötzlich stoppt?")], hint: "Was tut die Figur, wenn nichts sie festhält?", erklaerung: "Die Figur ist träge und bewegt sich weiter, der Wagen stoppt: Sie fällt nach vorn." },
    { frage: "Ein Spielzeugwagen mit einer Figur obendrauf fährt ruckartig an. Was passiert mit der Figur?", richtig: "Sie kippt nach hinten.", falsch: [FALSCH("Sie kippt nach vorn.", "Der Wagen fährt los. Fährt die Figur sofort mit?"), FALSCH("Sie bleibt stehen.", "Der Wagen fährt ruckartig los. Fährt die Figur sofort mit?")], hint: "Der Wagen fährt plötzlich los. Fährt die Figur sofort mit?", erklaerung: "Die Figur ist träge und bleibt zunächst in Ruhe. Der Wagen fährt unter ihr los, sie kippt nach hinten." },
    { frage: "Das Skateboard eines Fahrers bleibt plötzlich an einem Bordstein hängen. Was passiert?", richtig: "Der Fahrer fliegt nach vorn.", falsch: [FALSCH("Der Fahrer fällt nach hinten.", "Das Board stoppt. Wird der Fahrer auch gestoppt?"), FALSCH("Er bleibt auf dem Board stehen.", "Der Fahrer ist nicht festgemacht. Was macht er, wenn das Board stoppt?")], hint: "Was tut der Fahrer, wenn ihn nichts festhält?", erklaerung: "Das Board stoppt, der Fahrer ist träge und bewegt sich weiter nach vorn." },
    { frage: "Ein Auto fährt schnell in eine Linkskurve. Wohin rutscht eine lose Tasche auf dem Rücksitz?", richtig: "Nach rechts.", falsch: [FALSCH("Nach links.", "Das Auto lenkt nach links. Lenkt die lose Tasche mit?"), FALSCH("Sie rutscht gar nicht.", "Die Tasche ist lose. Bewegt sie sich mit dem Auto in die Kurve?")], hint: "Das Auto lenkt nach links. Was macht die Tasche, die nichts festhält?", erklaerung: "Die Tasche bewegt sich geradeaus weiter, das Auto biegt nach links ab: Gegenüber dem Auto rutscht sie nach rechts." },
    { frage: "Du ziehst ein Blatt Papier ganz langsam unter einem Glas weg. Was passiert?", richtig: "Das Glas wird mitgezogen.", falsch: [FALSCH("Das Glas bleibt an seiner Stelle.", "Das gelingt nur, wenn man sehr schnell zieht. Was ändert sich, wenn man langsam zieht?"), FALSCH("Das Glas kippt nach vorn um.", "Das Papier zieht unten am Glas. In welche Richtung nimmt es das Glas mit?")], hint: "Beim schnellen Ziehen bleibt das Glas stehen. Was ändert sich, wenn man ganz langsam zieht?", erklaerung: "Beim langsamen Ziehen wirkt die Kraft des Papiers lange genug: Das Glas wird mitgenommen." },
    { frage: "Ein Zug fährt gleichmäßig geradeaus. Ein Kind springt im Gang senkrecht hoch. Wo landet es?", richtig: "An derselben Stelle.", falsch: [FALSCH("Weiter hinten im Zug.", "Das Kind fährt vor dem Sprung mit dem Zug mit. Behält es diese Geschwindigkeit in der Luft?"), FALSCH("Weiter vorn im Zug.", "Das Kind hat dieselbe Geschwindigkeit wie der Zug. Warum sollte es schneller werden?")], hint: "Welche Geschwindigkeit hat das Kind vor dem Sprung? Behält es sie in der Luft?", erklaerung: "Das Kind behält in der Luft die Geschwindigkeit des Zuges bei und landet an derselben Stelle." },
    { frage: "Ein Lkw mit ungesicherter Ladung muss stark bremsen. Was passiert mit der Ladung?", richtig: "Sie rutscht nach vorn.", falsch: [FALSCH("Sie rutscht nach hinten.", "Der Lkw wird langsamer. Wird die lose Ladung mitgebremst?"), FALSCH("Sie bleibt liegen.", "Die Ladung ist nicht gesichert. Was macht sie, während der Lkw langsamer wird?")], hint: "Der Lkw bremst. Wird die lose Ladung mitgebremst?", erklaerung: "Die Ladung behält ihre Geschwindigkeit bei, der Lkw wird langsamer: Sie rutscht nach vorn." },
    { frage: "Auf einem Tablett steht ein volles Glas. Das Tablett wird ruckartig nach rechts gezogen. Wohin schwappt das Wasser?", richtig: "Nach links.", falsch: [FALSCH("Nach rechts.", "Das Glas wird nach rechts gezogen. Bewegt sich das Wasser sofort mit?"), FALSCH("Es schwappt nicht.", "Das Glas wird ruckartig bewegt. Bewegt sich das Wasser sofort mit?")], hint: "Was tut das Wasser, während das Glas plötzlich wegfährt?", erklaerung: "Das Wasser ist träge und bleibt zunächst zurück: Gegenüber dem Glas schwappt es nach links." },
  ];
  return poolAufgabe(level === 2 ? erklaeren : vorhersage, rng, `traegheit-erkennen ${level}`, level === 3 ? "Was passiert? Wähle die richtige Vorhersage." : "Wähle die richtige Erklärung.");
}

function traegheitMasse(level: Level, rng: Rng): Gen {
  const koerper = [
    { name: "Ein Bleistift", m: 0.01 },
    { name: "Ein Tischtennisball", m: 0.03 },
    { name: "Ein Tennisball", m: 0.06 },
    { name: "Ein Fußball", m: 0.4 },
    { name: "Eine Bowlingkugel", m: 6 },
    { name: "Ein gefüllter Schulrucksack", m: 8 },
    { name: "Ein Fahrrad mit Fahrer", m: 85 },
    { name: "Ein Motorroller", m: 120 },
    { name: "Ein Kleinwagen", m: 1100 },
    { name: "Ein beladener Lkw", m: 24000 },
    { name: "Ein Güterzug", m: 1500000 },
    { name: "Ein Frachtschiff", m: 50000000 },
  ];
  if (level === 1) {
    const a = pick(rng, koerper);
    const b = pick(rng, koerper.filter((k) => k.m !== a.m));
    const schwer = a.m > b.m ? a : b;
    const leicht = a.m < b.m ? a : b;
    const frageArt = rng() < 0.5 ? "traeger" : "leichter";
    if (frageArt === "traeger") {
      return {
        intro: [{ t: "text", parts: [`${a.name} und ${b.name} bewegen sich mit derselben Geschwindigkeit.`, "Welcher Körper ist träger?"] }],
        steps: [schritt("Wähle den trägeren Körper.", [wahl(rng, schwer.name, [FALSCH(leicht.name, "Vergleiche die Massen: Welcher der beiden Körper hat mehr Masse? Wovon hängt die Trägheit ab?")])], "Wovon hängt die Trägheit eines Körpers ab? Welcher der beiden hat davon mehr?", `${schwer.name} hat die größere Masse und ist träger.`)],
        context: `traegheit-masse 1 traeger ${a.name}${b.name}`,
      };
    }
    return {
      intro: [{ t: "text", parts: [`${a.name} und ${b.name} bewegen sich mit derselben Geschwindigkeit.`, "Welcher Körper lässt sich bei gleicher Kraft leichter abbremsen?"] }],
      steps: [schritt("Wähle den Körper, der sich leichter abbremsen lässt.", [wahl(rng, leicht.name, [FALSCH(schwer.name, "Vergleiche die Massen: Welcher Körper ist träger? Welcher lässt sich dann leichter abbremsen?")])], "Wovon hängt die Trägheit eines Körpers ab? Welcher der beiden ist weniger träge?", `${leicht.name} hat die kleinere Masse und lässt sich leichter abbremsen.`)],
      context: `traegheit-masse 1 leichter ${a.name}${b.name}`,
    };
  }
  if (level === 2) {
    const faelle = [
      { satz: "Je größer die Masse eines Körpers, desto größer seine Trägheit.", richtig: "Je größer die Masse, desto größer die Trägheit.", falsch: ["Je größer die Masse, desto kleiner die Trägheit.", "Je kleiner die Masse, desto größer die Trägheit.", "Die Trägheit hängt nicht von der Masse ab."] },
      { satz: "Je größer die Masse, desto schwerer ist der Körper in Bewegung zu setzen.", richtig: "Je größer die Masse, desto schwerer lässt sich der Körper in Bewegung setzen.", falsch: ["Je größer die Masse, desto leichter lässt sich der Körper in Bewegung setzen.", "Je kleiner die Masse, desto schwerer lässt sich der Körper in Bewegung setzen.", "Die Masse hat keinen Einfluss darauf."] },
      { satz: "Je größer die Masse, desto größer ist die Kraft, die zum schnellen Bremsen nötig ist.", richtig: "Je größer die Masse, desto größer ist die nötige Bremskraft.", falsch: ["Je größer die Masse, desto kleiner ist die nötige Bremskraft.", "Je kleiner die Masse, desto größer ist die nötige Bremskraft.", "Die Masse hat keinen Einfluss auf die Bremskraft."] },
      { satz: "Je größer die Masse, desto länger ist der Bremsweg bei gleicher Bremskraft.", richtig: "Je größer die Masse, desto länger ist der Bremsweg.", falsch: ["Je größer die Masse, desto kürzer ist der Bremsweg.", "Je kleiner die Masse, desto länger ist der Bremsweg.", "Die Masse hat keinen Einfluss auf den Bremsweg."] },
      { satz: "Je größer die Masse, desto schwerer ist ein Fahrzeug in einer engen Kurve auf der Bahn zu halten.", richtig: "Je größer die Masse, desto schwerer lässt sich das Fahrzeug in der Kurve halten.", falsch: ["Je größer die Masse, desto leichter lässt sich das Fahrzeug in der Kurve halten.", "Je kleiner die Masse, desto schwerer lässt sich das Fahrzeug in der Kurve halten.", "Die Masse hat keinen Einfluss auf die Kurvenfahrt."] },
      { satz: "Je größer die Masse, desto mehr Antriebskraft braucht man zum schnellen Beschleunigen.", richtig: "Je größer die Masse, desto mehr Antriebskraft braucht man zum Beschleunigen.", falsch: ["Je größer die Masse, desto weniger Antriebskraft braucht man zum Beschleunigen.", "Je kleiner die Masse, desto mehr Antriebskraft braucht man zum Beschleunigen.", "Die Masse hat keinen Einfluss auf das Beschleunigen."] },
      { satz: "Je größer die Masse, desto größer ist der Widerstand gegen jede Geschwindigkeitsänderung.", richtig: "Je größer die Masse, desto größer ist der Widerstand gegen Geschwindigkeitsänderung.", falsch: ["Je größer die Masse, desto kleiner ist der Widerstand gegen Geschwindigkeitsänderung.", "Je kleiner die Masse, desto größer ist der Widerstand gegen Geschwindigkeitsänderung.", "Die Masse bestimmt diesen Widerstand nicht."] },
      { satz: "Je kleiner die Masse eines Balls, desto leichter kann man seine Flugrichtung mit der Hand ablenken.", richtig: "Je kleiner die Masse, desto leichter lässt sich die Flugrichtung ablenken.", falsch: ["Je kleiner die Masse, desto schwerer lässt sich die Flugrichtung ablenken.", "Je größer die Masse, desto leichter lässt sich die Flugrichtung ablenken.", "Die Masse beeinflusst Richtungsänderungen nicht."] },
      { satz: "Je kleiner die Masse, desto schneller kommt ein rollender Wagen bei gegebener Bremskraft zum Stillstand.", richtig: "Je kleiner die Masse, desto schneller kommt der Wagen zum Stillstand.", falsch: ["Je kleiner die Masse, desto langsamer kommt der Wagen zum Stillstand.", "Je größer die Masse, desto schneller kommt der Wagen zum Stillstand.", "Die Masse ändert die Bremszeit nicht."] },
      { satz: "Je größer die Masse der Ladung auf einem Lkw, desto stabiler muss die Ladungssicherung sein.", richtig: "Je größer die Ladungsmasse, desto stabiler muss die Sicherung sein.", falsch: ["Je größer die Ladungsmasse, desto schwächer kann die Sicherung sein.", "Je kleiner die Ladungsmasse, desto stabiler muss die Sicherung sein.", "Die Masse der Ladung erfordert keine Anpassung der Sicherung."] },
      { satz: "Je größer die Masse eines Pendelkörpers, desto größer ist seine Trägheit beim Durchschwingen.", richtig: "Je größer die Masse, desto größer ist die Trägheit des Pendelkörpers.", falsch: ["Je größer die Masse, desto kleiner ist die Trägheit des Pendelkörpers.", "Je kleiner die Masse, desto größer ist die Trägheit des Pendelkörpers.", "Die Pendelmasse hat keine Trägheit."] },
      { satz: "Je kleiner die Masse eines Sprinters, desto weniger Kraft benötigt er zum Loslaufen aus dem Startblock.", richtig: "Je kleiner die Masse, desto weniger Kraft wird zum Beschleunigen benötigt.", falsch: ["Je kleiner die Masse, desto mehr Kraft wird zum Beschleunigen benötigt.", "Je größer die Masse, desto weniger Kraft wird zum Beschleunigen benötigt.", "Die Masse hat keinen Einfluss auf die Startbeschleunigung."] },
      { satz: "Je größer die Masse eines Asteroiden, desto schwieriger wäre es, seine Bahn im Weltraum abzulenken.", richtig: "Je größer die Masse, desto schwieriger lässt sich die Bahn ablenken.", falsch: ["Je größer die Masse, desto leichter lässt sich die Bahn ablenken.", "Je kleiner die Masse, desto schwieriger lässt sich die Bahn ablenken.", "Im Weltraum spielt die Masse für Bahnänderungen keine Rolle."] },
      { satz: "Je größer die Masse eines Schiffs, desto früher müssen vor dem Anlegen die Maschinen gestoppt werden.", richtig: "Je größer die Schiffsmasse, desto früher müssen die Maschinen gestoppt werden.", falsch: ["Je größer die Schiffsmasse, desto später können die Maschinen gestoppt werden.", "Je kleiner die Schiffsmasse, desto früher müssen die Maschinen gestoppt werden.", "Die Schiffsmasse ändert den Ausrollweg nicht."] },
      { satz: "Je größer die Masse einer Waggongruppe, desto mehr Bremsklötze müssen an den Rädern wirken.", richtig: "Je größer die Gesamtmasse, desto mehr Bremskraft ist erforderlich.", falsch: ["Je größer die Gesamtmasse, desto weniger Bremskraft ist erforderlich.", "Je kleiner die Gesamtmasse, desto mehr Bremskraft ist erforderlich.", "Die Bremskraft hängt nicht von der Waggonmasse ab."] },
      { satz: "Je kleiner die Masse eines Modellautos, desto schneller ändert es bei Krafteinwirkung seine Geschwindigkeit.", richtig: "Je kleiner die Masse, desto schneller ändert es seine Geschwindigkeit.", falsch: ["Je kleiner die Masse, desto langsamer ändert es seine Geschwindigkeit.", "Je größer die Masse, desto schneller ändert es seine Geschwindigkeit.", "Die Masse bestimmt die Geschwindigkeitsänderung nicht."] },
      { satz: "Je größer die Masse eines Einkaufswagens, desto mehr Kraft braucht man zum Anschieben.", richtig: "Je größer die Masse, desto mehr Kraft braucht man zum Anschieben.", falsch: ["Je größer die Masse, desto weniger Kraft braucht man zum Anschieben.", "Je kleiner die Masse, desto mehr Kraft braucht man zum Anschieben."] },
      { satz: "Je größer die Masse eines Balls, desto schwerer lässt er sich mit der Hand stoppen.", richtig: "Je größer die Masse, desto schwerer lässt sich der Ball stoppen.", falsch: ["Je größer die Masse, desto leichter lässt sich der Ball stoppen.", "Je kleiner die Masse, desto schwerer lässt sich der Ball stoppen."] },
      { satz: "Je kleiner die Masse eines Schlittens, desto leichter kommt er in Fahrt.", richtig: "Je kleiner die Masse, desto leichter kommt der Schlitten in Fahrt.", falsch: ["Je kleiner die Masse, desto schwerer kommt der Schlitten in Fahrt.", "Je größer die Masse, desto leichter kommt der Schlitten in Fahrt."] },
      { satz: "Je größer die Masse eines Zuges, desto länger dauert das Anfahren mit derselben Lok.", richtig: "Je größer die Masse, desto länger dauert das Anfahren.", falsch: ["Je größer die Masse, desto kürzer dauert das Anfahren.", "Je kleiner die Masse, desto länger dauert das Anfahren."] },
      { satz: "Je größer die Masse eines Bootes, desto schwerer lässt es sich mit dem Paddel lenken.", richtig: "Je größer die Masse, desto schwerer lässt sich das Boot lenken.", falsch: ["Je größer die Masse, desto leichter lässt sich das Boot lenken.", "Je kleiner die Masse, desto schwerer lässt sich das Boot lenken."] },
    ];
    const fall = pick(rng, faelle);
    return {
      intro: [{ t: "text", parts: ["Zwei Körper unterscheiden sich nur in ihrer Masse."], keyAs: [{ t: "text", parts: [fall.satz] }] } as Content],
      steps: [schritt("Wähle den richtigen Je-desto-Satz.", [wahl(rng, fall.richtig, fall.falsch.map((f) => FALSCH(f, "Welcher Körper ist träger, der mit mehr oder der mit weniger Masse? Passt der Satz dazu?")))], "Welcher Körper ist träger: der mit mehr oder der mit weniger Masse? Was folgt daraus in diesem Satz?", fall.richtig)],
      context: `traegheit-masse 2 ${fall.satz.slice(0, 20)}`,
    };
  }
  // Stufe 3 (Katalog): Trägheit und Schwere trennen. Trägheit: die Bewegung soll sich ändern; Schwere: die Erde zieht den Körper an
  const SITUATIONEN: { text: string; art: "traeg" | "schwer" }[] = [
    { text: "Ein voller Einkaufswagen wird auf ebenem Boden angeschoben.", art: "traeg" },
    { text: "Ein rollender Medizinball wird mit den Händen gestoppt.", art: "traeg" },
    { text: "Ein schwerer Schlitten wird auf ebenem Eis in Gang gesetzt.", art: "traeg" },
    { text: "Ein voll besetzter Bus braucht in der Kurve eine große Kraft zur Kurvenmitte.", art: "traeg" },
    { text: "Ein beladener Lkw braucht einen langen Bremsweg.", art: "traeg" },
    { text: "Eine Bowlingkugel ist schwer aus der Ruhe zu bringen.", art: "traeg" },
    { text: "Ein Rucksack wird vom Boden auf den Tisch gehoben.", art: "schwer" },
    { text: "Ein Eimer Wasser wird ruhig in der Hand gehalten.", art: "schwer" },
    { text: "Ein Regalbrett biegt sich unter vielen Büchern durch.", art: "schwer" },
    { text: "Ein Kraftmesser zeigt einen Wert an, wenn ein Stein daran hängt.", art: "schwer" },
    { text: "Ein Seil muss eine schwere Lampe an der Decke halten.", art: "schwer" },
    { text: "Ein losgelassener Stein fällt zu Boden.", art: "schwer" },
  ];
  const T = "Vor allem die Trägheit", Sw = "Vor allem die Schwere";
  const zwei = sample(rng, SITUATIONEN, 2);
  const schrittFuer = (sit: (typeof SITUATIONEN)[number]): Step => {
  const richtig = sit.art === "traeg" ? T : Sw;
  const falsch = [
    FALSCH(sit.art === "traeg" ? Sw : T, sit.art === "traeg"
      ? "Hier wird der Körper nicht angehoben oder gehalten. Was soll sich an seiner Bewegung ändern?"
      : "Hier soll sich die Bewegung nicht ändern. Was zieht den Körper nach unten?"),
    FALSCH("Weder Trägheit noch Schwere", "Die Masse spielt hier eine Rolle. Soll sich die Bewegung ändern, oder zieht die Erde am Körper?"),
  ];
  return schritt(`${sit.text} Welche Eigenschaft der Masse spielt hier die Hauptrolle?`, [wahl(rng, richtig, falsch)],
      "Trägheit: Die Bewegung soll schneller, langsamer oder anders gerichtet werden. Schwere: Die Erde zieht den Körper an. Was passiert hier?",
      sit.art === "traeg" ? "Die Bewegung des Körpers soll sich ändern. Dafür ist die Trägheit entscheidend: Mehr Masse, mehr Kraft nötig." : "Die Erde zieht den Körper an. Das ist die Schwere: Mehr Masse, größere Gewichtskraft.");
  };
  return { intro: [], steps: zwei.map(schrittFuer), context: `traegheit-masse 3 ${zwei.map((z) => z.text.slice(0, 20)).join("|")}` };
}

/** Fehlvorstellung „Ohne Kraft bleibt ein Körper stehen“ (Katalog): Stufe 1 Aussage prüfen, Stufe 2 dazu die Rolle der Reibung, Stufe 3 Satz erläutern */
const FEHLVORSTELLUNG: RechtFall[] = [
  { thema: "Eine Kugel rollt über den Boden und wird langsamer. Warum?", richtig: "Die Reibung bremst die Kugel ab.", falsch: "Die Kraft vom Anstoß lässt nach.", grund: "Ohne Reibung würde sie gleich schnell weiterrollen.", falscheGruende: ["Ein Körper braucht dauernd eine Kraft, um zu rollen.", "Jede Bewegung hört nach einer Weile von allein auf."], irrtum: "Nach dem Anstoß wirkt keine Kraft mehr nach vorn. Was bremst die Kugel dann?", hint: "Was passiert mit einer Kugel auf einer sehr glatten Bahn?", grundHint: "Was wäre, wenn nichts die Kugel bremsen würde?" },
  { thema: "Ein Puck gleitet auf glattem Eis sehr weit, auf Asphalt nur kurz. Warum?", richtig: "Auf Asphalt bremst die Reibung stärker.", falsch: "Auf Eis schiebt ihn eine Kraft weiter.", grund: "Je kleiner die Reibung, desto länger bleibt die Bewegung erhalten.", falscheGruende: ["Auf Eis ist der Puck leichter als auf Asphalt.", "Auf Asphalt hat der Puck mehr Masse."], irrtum: "Nach dem Schlag schiebt den Puck nichts mehr. Was ist auf Eis und Asphalt verschieden?", hint: "Was unterscheidet die beiden Untergründe?", grundHint: "Was bremst den Puck, und wo ist das stärker?" },
  { thema: "Ein Radfahrer hört auf zu treten. Warum rollt er noch ein Stück weiter?", richtig: "Er behält seine Bewegung bei.", falsch: "Der Schwung schiebt ihn weiter.", grund: "Ein Körper braucht keine Kraft, um seine Geschwindigkeit zu behalten.", falscheGruende: ["Die Pedale treiben das Rad noch kurz an.", "Der Fahrtwind schiebt ihn von hinten an."], irrtum: "Nach dem Treten wirkt keine Kraft nach vorn. Warum fährt er trotzdem weiter?", hint: "Braucht ein Körper eine Kraft, um weiterzufahren?", grundHint: "Was ändert eine Kraft an einer Bewegung?" },
  { thema: "Warum wird ein Fahrrad, das ohne Treten rollt, allmählich langsamer?", richtig: "Reibung und Luft bremsen es ab.", falsch: "Ihm fehlt die antreibende Kraft.", grund: "Bremsende Kräfte verringern die Geschwindigkeit.", falscheGruende: ["Ohne Antrieb hört jede Bewegung auf.", "Die Masse des Fahrrads nimmt beim Rollen ab."], irrtum: "Fehlt nur der Antrieb, ändert sich die Geschwindigkeit nicht. Welche Kräfte wirken gegen die Fahrt?", hint: "Welche Kräfte wirken gegen die Fahrtrichtung?", grundHint: "Was ändert eine Geschwindigkeit: eine Kraft oder das Fehlen einer Kraft?" },
  { thema: "Ein Stein liegt auf dem Boden. Warum bleibt er liegen?", richtig: "Keine Kraft setzt ihn in Bewegung.", falsch: "Er hat keine Energie zum Rollen.", grund: "Ohne Kraft bleibt ein ruhender Körper in Ruhe.", falscheGruende: ["Ein ruhender Körper ist nicht träge.", "Ein Stein kann sich nicht bewegen."], irrtum: "Ob er Energie hat, entscheidet das nicht. Was muss passieren, damit er sich bewegt?", hint: "Was braucht ein ruhender Körper, damit er sich bewegt?", grundHint: "Was ändert den Bewegungszustand eines Körpers?" },
  { thema: "Ein Schlitten wird angeschoben und gleitet auf ebenem Schnee aus. Warum bleibt er irgendwann stehen?", richtig: "Die Reibung hat ihn abgebremst.", falsch: "Die Anschubkraft ist aufgebraucht.", grund: "Die Reibung bremst den Schlitten, bis er steht.", falscheGruende: ["Jede Kraft wirkt nur eine bestimmte Zeit lang.", "Der Schlitten wird beim Gleiten schwerer."], irrtum: "Die Anschubkraft wirkt nur, solange jemand schiebt. Was bremst den Schlitten danach?", hint: "Wirkt die Anschubkraft noch, wenn niemand mehr schiebt?", grundHint: "Welche Kraft wirkt während des Gleitens gegen die Bewegung?" },
  { thema: "Ein Gleiter auf einer Luftkissenbahn wird kurz angestoßen. Was passiert danach?", richtig: "Er gleitet fast gleich schnell weiter.", falsch: "Er wird gleich wieder langsamer.", grund: "Fast keine Kraft bremst ihn, also ändert sich die Bewegung kaum.", falscheGruende: ["Der Anstoß wirkt die ganze Zeit weiter.", "Die Luft schiebt den Gleiter nach vorn."], irrtum: "Auf der Luftkissenbahn gibt es kaum Reibung. Was sollte den Gleiter bremsen?", hint: "Gibt es auf der Luftkissenbahn eine Kraft, die bremst?", grundHint: "Was würde den Gleiter bremsen, und wie groß ist das hier?" },
  { thema: "Eine Bowlingkugel rollt auf der glatten Bahn fast gleich schnell bis zu den Kegeln. Warum?", richtig: "Kaum etwas bremst die Kugel.", falsch: "Der Wurf schiebt sie weiter an.", grund: "Ohne bremsende Kraft bleibt die Geschwindigkeit gleich.", falscheGruende: ["Schwere Kugeln werden nie gebremst.", "Die Bahn zieht die Kugel nach vorn."], irrtum: "Nach dem Loslassen schiebt die Hand nicht mehr. Warum wird die Kugel trotzdem kaum langsamer?", hint: "Welche Kräfte wirken nach dem Loslassen längs der Bahn?", grundHint: "Was würde die Geschwindigkeit der Kugel ändern?" },
  { thema: "Ein Auto rollt ohne Gas auf ebener Straße und wird langsamer. Was stimmt?", richtig: "Reibung und Luft bremsen das Auto.", falsch: "Ohne Gas fehlt die Kraft zum Fahren.", grund: "Ohne bremsende Kräfte würde es gleich schnell weiterrollen.", falscheGruende: ["Ein Auto braucht immer eine Kraft nach vorn.", "Ohne Gas wird das Auto schwerer."], irrtum: "Fehlt nur die Kraft nach vorn, ändert sich die Geschwindigkeit nicht. Was bremst das Auto?", hint: "Welche Kräfte wirken gegen die Fahrtrichtung?", grundHint: "Was würde passieren, wenn nichts das Auto bremst?" },
];

const SATZ_ERLAEUTERN: Frage[] = [
  { frage: "Welche Beobachtung passt am besten zu dem Satz?", richtig: "Ein Puck gleitet auf Eis fast gleich schnell.", falsch: [FALSCH("Ein Wagen fährt nur, solange man schiebt.", "Hier bremst die Reibung den Wagen. Ist das ein Beispiel für Bewegung ohne Kraft?"), FALSCH("Ein fallender Ball wird immer schneller.", "Hier wirkt die Gewichtskraft, und die Bewegung ist nicht gleichförmig.")], hint: "Bei welchem Beispiel bewegt sich ein Körper gleichförmig, ohne dass eine Kraft nötig ist?", erklaerung: "Auf glattem Eis bremst fast nichts. Der Puck braucht keine Kraft, um gleich schnell zu bleiben." },
  { frage: "Warum muss ein Radfahrer trotzdem treten, um gleich schnell zu bleiben?", richtig: "Er gleicht die bremsenden Kräfte aus.", falsch: [FALSCH("Ohne Treten gibt es keine Bewegung.", "Nach dem Treten rollt er noch ein Stück. Wozu braucht er also die Kraft der Beine?"), FALSCH("Treten macht ihn träger.", "Die Trägheit hängt nur von der Masse ab. Wozu braucht er die Kraft der Beine?")], hint: "Was würde passieren, wenn er aufhört zu treten? Warum?", erklaerung: "Reibung und Luft bremsen ihn. Die Kraft der Beine gleicht das aus, die Gesamtkraft ist null." },
  { frage: "Was bedeutet „gleichförmig“ in diesem Satz?", richtig: "Gleich schnell und geradeaus.", falsch: [FALSCH("Immer langsamer werdend.", "Bei einer gleichförmigen Bewegung ändert sich die Geschwindigkeit nicht. Passt das?"), FALSCH("Gleich schnell auf einer Kreisbahn.", "Auf einer Kreisbahn ändert sich die Richtung. Ist das gleichförmig?")], hint: "Was ändert sich bei einer gleichförmigen Bewegung nicht?", erklaerung: "Gleichförmig heißt: Betrag und Richtung der Geschwindigkeit bleiben gleich." },
  { frage: "Was müsste man tun, damit ein rollender Wagen ohne Antrieb nie langsamer wird?", richtig: "Alle bremsenden Kräfte beseitigen.", falsch: [FALSCH("Ihn immer wieder kurz anschieben.", "Dann wirkt immer wieder eine Kraft. Was bremst ihn eigentlich?"), FALSCH("Ihn möglichst schwer machen.", "Auch ein schwerer Wagen wird gebremst. Was müsste wegfallen?")], hint: "Was macht den Wagen langsamer?", erklaerung: "Ohne bremsende Kräfte würde er für immer gleich schnell weiterrollen." },
  { frage: "Ein Auto fährt mit Tempomat gleich schnell, der Motor treibt an. Widerspricht das dem Satz?", richtig: "Nein, der Motor gleicht die Bremskräfte aus.", falsch: [FALSCH("Ja, das Auto braucht Kraft zum Fahren.", "Der Motor ist nötig, weil Reibung und Luft bremsen. Wie groß ist die Gesamtkraft?"), FALSCH("Ja, der Motor macht das Auto schneller.", "Das Auto fährt gleich schnell. Wofür ist die Kraft des Motors dann nötig?")], hint: "Welche Kräfte wirken am Auto, und wie groß ist die Gesamtkraft?", erklaerung: "Antrieb und bremsende Kräfte heben sich auf. Die Gesamtkraft ist 0 N, genau wie im Merksatz." },
  { frage: "Welche Kraft macht im Alltag fast jede Bewegung ohne Antrieb langsamer?", richtig: "Die Reibung.", falsch: [FALSCH("Die Trägheit.", "Trägheit ist keine Kraft. Sie hält die Bewegung gerade aufrecht."), FALSCH("Die Anschubkraft.", "Die Anschubkraft wirkt nur beim Anschieben. Was bremst danach?")], hint: "Was wirkt zwischen dem Körper und dem Boden?", erklaerung: "Die Reibung bremst fast jede Bewegung. Deshalb glaubt man leicht, Bewegung brauche immer eine Kraft." },
  { frage: "Jemand sagt: „Wenn ich aufhöre zu schieben, bleibt der Wagen stehen, weil keine Kraft mehr wirkt.“ Was ist daran falsch?", richtig: "Die Reibung hält ihn an.", falsch: [FALSCH("Nichts, ohne Kraft bleibt er stehen.", "Auf glattem Boden rollt er weiter. Was hält ihn auf rauem Boden an?"), FALSCH("Der Wagen ist zu leicht.", "Auch ein leichter Wagen rollt auf glattem Boden weiter. Was bremst ihn?")], hint: "Was passiert mit dem Wagen auf sehr glattem Boden?", erklaerung: "Der Wagen bleibt stehen, weil die Reibung ihn bremst, nicht weil die Schiebekraft fehlt." },
  { frage: "Warum kann man diesen Satz im Alltag nur selten direkt beobachten?", richtig: "Fast immer bremst etwas.", falsch: [FALSCH("Er gilt nur für Autos.", "Der Satz gilt für jeden Körper. Warum sieht man trotzdem selten gleichförmige Bewegung ohne Antrieb?"), FALSCH("Ohne Kraft sind Körper nicht träge.", "Jeder Körper mit Masse ist träge. Warum werden Körper im Alltag trotzdem langsamer?")], hint: "Was passiert im Alltag fast immer mit einem Körper, der ohne Antrieb rollt?", erklaerung: "Reibung und Luft bremsen fast jede Bewegung. Nur wo sie sehr klein sind, sieht man die gleichförmige Bewegung." },
];

function traegheitFehlvorstellung(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const a = poolAufgabe(SATZ_ERLAEUTERN, rng, "traegheit-fehlvorstellung 3");
    return { ...a, intro: [{ t: "text", parts: ["Ein Merksatz lautet: „Ein Körper braucht keine Kraft, um sich gleichförmig zu bewegen.“"] }] };
  }
  return rechtZweiFaelle(rng, FEHLVORSTELLUNG, level, "traegheit-fehlvorstellung");
}

/** traegheit-sicherheit (Katalog): Stufe 1 Schutzmaßnahme zuordnen, Stufe 2 Wirkung mit Trägheit begründen, Stufe 3 Risiken abwägen (Mehrfachauswahl) */
const SICHER_PAARE = [
  { links: "Sicherheitsgurt", rechts: "hält den Körper beim Bremsen zurück" },
  { links: "Kopfstütze", rechts: "fängt den Kopf beim Auffahrunfall von hinten ab" },
  { links: "Airbag", rechts: "bremst den Oberkörper weich ab" },
  { links: "Sicherheitsabstand", rechts: "lässt genug Weg zum Bremsen" },
  { links: "Spanngurte an der Ladung", rechts: "halten Kisten beim Bremsen fest" },
  { links: "Knautschzone", rechts: "verlängert den Weg beim Aufprall" },
  { links: "Haltestange im Bus", rechts: "gibt beim Anfahren und Bremsen Halt" },
  { links: "Gitter hinter der Rückbank", rechts: "hält Gepäck beim Bremsen im Kofferraum" },
];
const SICHER_BEGRUENDEN: Frage[] = [
  { frage: "Warum schützt ein Sicherheitsgurt bei einem Aufprall von vorn?", richtig: "Er hält den Körper zurück.", falsch: [FALSCH("Er macht den Körper schwerer.", "Die Masse ändert sich nicht. Was macht der Körper beim Aufprall ohne Gurt?"), FALSCH("Er nimmt dem Körper die Trägheit.", "Die Trägheit hängt von der Masse ab und bleibt. Was macht der Gurt mit dem Körper?")], hint: "Was macht der Körper beim Aufprall, wenn ihn nichts hält?", erklaerung: "Der Körper ist träge und bewegt sich weiter nach vorn. Der Gurt übt eine Kraft aus und bremst ihn mit dem Auto ab." },
  { frage: "Warum ist ungesicherte Ladung im Auto bei einer Vollbremsung gefährlich?", richtig: "Sie bewegt sich weiter nach vorn.", falsch: [FALSCH("Sie wird beim Bremsen schwerer.", "Die Masse ändert sich nicht. Was macht die Ladung, wenn das Auto plötzlich langsamer wird?"), FALSCH("Sie rutscht nach hinten.", "Das Auto wird langsamer. Wird die lose Ladung mitgebremst?")], hint: "Was macht die Ladung, wenn das Auto plötzlich langsamer wird?", erklaerung: "Die Ladung ist träge und behält ihre Geschwindigkeit. Sie fliegt nach vorn, bis etwas sie aufhält." },
  { frage: "Wie schützt eine Kopfstütze bei einem Auffahrunfall von hinten?", richtig: "Sie nimmt den Kopf mit nach vorn.", falsch: [FALSCH("Sie macht den Kopf leichter.", "Die Masse des Kopfes ändert sich nicht. Was passiert mit dem Kopf, wenn der Sitz nach vorn gestoßen wird?"), FALSCH("Sie bremst das Auto ab.", "Die Kopfstütze ist am Sitz. Was passiert mit dem Kopf, wenn der Sitz plötzlich nach vorn gestoßen wird?")], hint: "Der Sitz wird plötzlich nach vorn gestoßen. Was macht der Kopf?", erklaerung: "Der träge Kopf bliebe zurück, während der Rumpf nach vorn gestoßen wird. Die Kopfstütze nimmt ihn mit." },
  { frage: "Warum muss man sich in einem anfahrenden Bus festhalten?", richtig: "Der Körper bleibt sonst zurück.", falsch: [FALSCH("Der Fahrer zieht einen nach hinten.", "Niemand zieht nach hinten. Was macht der Körper, wenn der Bus losfährt?"), FALSCH("Der Bus wird beim Anfahren leichter.", "Die Masse des Busses ändert sich nicht. Was macht dein Körper, wenn der Bus losfährt?")], hint: "Was macht ein ruhender Körper, wenn der Bus unter ihm losfährt?", erklaerung: "Der Körper ist träge und bleibt zunächst in Ruhe. Erst die Kraft der Haltestange nimmt ihn mit." },
  { frage: "Warum hat ein voll beladener Lkw einen längeren Bremsweg als ein leerer?", richtig: "Er hat mehr Masse und ist träger.", falsch: [FALSCH("Seine Bremsen werden schwächer.", "Die Bremsen sind dieselben. Was ist beim beladenen Lkw anders?"), FALSCH("Er fährt beladen automatisch schneller.", "Beide fahren gleich schnell. Was ist beim beladenen Lkw anders?")], hint: "Was unterscheidet den beladenen vom leeren Lkw?", erklaerung: "Mehr Masse heißt mehr Trägheit: Mit derselben Bremskraft dauert das Abbremsen länger." },
  { frage: "Warum muss Geschirr in einem Wohnmobil während der Fahrt verriegelt sein?", richtig: "Es rutscht beim Bremsen weiter.", falsch: [FALSCH("Es wird während der Fahrt schwerer.", "Die Masse ändert sich nicht. Was macht das Geschirr, wenn das Wohnmobil bremst?"), FALSCH("Die Luft im Wagen bläst es heraus.", "Die Luft steht im Wagen fast still. Was macht das Geschirr beim Bremsen?")], hint: "Was macht loses Geschirr, wenn das Wohnmobil bremst oder in die Kurve fährt?", erklaerung: "Das Geschirr ist träge und behält beim Bremsen und in Kurven seine Bewegung bei. Ohne Riegel fällt es heraus." },
  { frage: "Warum sollte man schwere Taschen im Kofferraum ganz nach vorn an die Rückbank stellen?", richtig: "Sie haben keinen Weg zum Rutschen.", falsch: [FALSCH("Sie wiegen dort weniger.", "Die Gewichtskraft hängt nicht vom Platz ab. Was passiert mit den Taschen beim Bremsen?"), FALSCH("Das Auto fährt dann schneller.", "Der Platz der Taschen ändert die Geschwindigkeit nicht. Was passiert mit ihnen beim Bremsen?")], hint: "Was passiert mit den Taschen beim Bremsen, wenn vor ihnen Platz ist?", erklaerung: "Beim Bremsen rutschen die trägen Taschen nach vorn. Stehen sie schon an der Rückbank, können sie keinen Schwung holen." },
  { frage: "Warum darf man auch auf der Rückbank nicht ohne Gurt mitfahren?", richtig: "Der Körper flöge nach vorn.", falsch: [FALSCH("Hinten wirkt keine Trägheit.", "Jeder Körper mit Masse ist träge. Was macht er bei einer Vollbremsung ohne Gurt?"), FALSCH("Hinten bremst das Auto stärker.", "Das ganze Auto bremst gleich. Was macht ein Körper, den nichts zurückhält?")], hint: "Was macht ein ungesicherter Körper bei einer Vollbremsung?", erklaerung: "Auch hinten bewegt sich der träge Körper weiter nach vorn und kann sich und andere schwer verletzen." },
];
const SICHER_ABWAEGEN: { lage: string; ja: string[]; nein: { text: string; grund: string }[] }[] = [
  { lage: "Ein Transporter soll schwere Kisten befördern.", ja: ["Kisten mit Spanngurten festzurren", "Kisten dicht an die Trennwand stellen"], nein: [{ text: "Kisten lose stapeln, sie sind ja schwer", grund: "Schwere Kisten sind auch sehr träge. Was machen sie beim Bremsen, wenn nichts sie hält?" }, { text: "Hinter der Ladung viel Platz lassen", grund: "Freier Platz vor der Ladung ist gefährlich. Wohin rutscht sie beim Bremsen?" }] },
  { lage: "Eine Familie fährt bei Regen auf der Autobahn.", ja: ["Mehr Abstand halten", "Langsamer fahren"], nein: [{ text: "Dicht auffahren, um schneller anzukommen", grund: "Wie viel Weg braucht das Auto zum Bremsen, wenn es nass ist?" }, { text: "Hinten ohne Gurt sitzen", grund: "Auch hinten bewegt sich ein träger Körper bei einer Vollbremsung weiter. Was hält ihn?" }] },
  { lage: "Ein Kind fährt mit dem Bus zur Schule und steht im Gang.", ja: ["Sich an der Haltestange festhalten", "Den Rucksack auf den Boden stellen"], nein: [{ text: "Freihändig in der Mitte stehen", grund: "Was passiert mit dem Körper beim Anfahren und Bremsen, wenn nichts ihn hält?" }, { text: "Den schweren Rucksack auf den Sitz legen", grund: "Was macht der lose Rucksack beim Bremsen?" }] },
  { lage: "Ein Radfahrer will mit Einkäufen nach Hause fahren.", ja: ["Die Taschen am Gepäckträger festmachen", "Vor Kurven langsamer werden"], nein: [{ text: "Schwere Tüten lose an den Lenker hängen", grund: "Was machen schwere, lose Tüten beim Bremsen und in Kurven?" }, { text: "Mit vollem Tempo in die Kurve fahren", grund: "Je schneller, desto stärker will das Rad geradeaus weiter. Was bedeutet das in der Kurve?" }] },
  { lage: "Ein Auto soll einen Hund mitnehmen.", ja: ["Den Hund mit einem Gurt sichern", "Eine Box im Kofferraum verwenden"], nein: [{ text: "Den Hund frei auf der Rückbank lassen", grund: "Auch der Hund ist träge. Was macht er bei einer Vollbremsung, wenn nichts ihn hält?" }, { text: "Den Hund auf den Schoß nehmen", grund: "Könntest du einen schweren, trägen Körper bei einer Vollbremsung festhalten?" }] },
  { lage: "Ein Lkw fährt mit voller Ladung durch die Stadt.", ja: ["Früher bremsen als mit leerem Lkw", "Langsam in Kurven fahren"], nein: [{ text: "Genauso spät bremsen wie leer", grund: "Mit mehr Masse ist der Lkw träger. Reicht dann derselbe Bremsweg?" }, { text: "Schneller fahren, weil er schwer ist", grund: "Ein schwerer Lkw ist träger. Lässt er sich dann leichter oder schwerer abbremsen?" }] },
  { lage: "Kinder fahren mit dem Auto in den Urlaub.", ja: ["Kindersitz mit Gurt benutzen", "Schweres Gepäck in den Kofferraum legen"], nein: [{ text: "Schwere Taschen auf die Hutablage legen", grund: "Was macht eine lose, schwere Tasche bei einer Vollbremsung?" }, { text: "Gurt lösen, wenn man schlafen will", grund: "Bei einer Vollbremsung bewegt sich der Körper weiter. Was hält ihn ohne Gurt?" }] },
  { lage: "Bei Glatteis fährt jemand mit dem Auto zur Arbeit.", ja: ["Viel früher bremsen", "Langsam und vorsichtig lenken"], nein: [{ text: "Normal schnell fahren wie im Sommer", grund: "Auf Eis bremst die Reibung kaum. Wie lange bleibt das Auto dann in Bewegung?" }, { text: "Ruckartig lenken und bremsen", grund: "Auf Eis gibt es wenig Reibung. Kann das Auto seine Richtung dann schnell ändern?" }] },
];

function traegheitSicherheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gewaehlt = sample(rng, SICHER_PAARE, 4);
    return {
      intro: [{ t: "text", parts: ["Im Straßenverkehr schützen verschiedene Maßnahmen vor den Folgen der Trägheit."] }],
      steps: [schritt("Verbinde jede Maßnahme mit ihrer Wirkung.", [zuordnen(rng, gewaehlt.map((p) => ({ links: p.links, rechts: p.rechts, grund: "Wobei hilft diese Maßnahme: beim Bremsen, beim Aufprall oder beim Anfahren?" })))],
        "Überlege bei jeder Maßnahme: Welcher Körper würde sich ohne sie weiterbewegen oder zurückbleiben?", gewaehlt.map((p) => `${p.links}: ${p.rechts}`).join("\n"))],
      context: `traegheit-sicherheit 1 ${gewaehlt.map((p) => p.links).join("")}`,
    };
  }
  if (level === 2) {
    return poolAufgabe(SICHER_BEGRUENDEN, rng, `traegheit-sicherheit 2`, "Wähle die richtige Begründung.");
  }
  const l = pick(rng, SICHER_ABWAEGEN);
  const alle = [...l.ja.map((text) => ({ text, grund: "" })), ...l.nein];
  const weg = between(rng, 0, alle.length - 1);
  const optionen = shuffled(rng, alle.filter((_, i) => i !== weg));
  const choice = {
    t: "choice", multiple: true, options: optionen.map((o) => o.text), answer: optionen.flatMap((o, i) => (o.grund ? [] : [i])),
    mistakes: optionen.flatMap((o, option) => (o.grund ? [{ option, message: o.grund }] : [{ option, message: "Eine sinnvolle Maßnahme fehlt noch. Was hält träge Körper fest oder lässt mehr Weg zum Bremsen?" }])),
  } as Content;
  return {
    intro: [{ t: "text", parts: [l.lage] }],
    steps: [schritt("Welche Maßnahmen verringern das Risiko? Wähle alle passenden aus.", [choice],
      "Prüfe jede Maßnahme: Hält sie träge Körper fest, oder lässt sie mehr Weg zum Bremsen?",
      `Sinnvoll: ${l.ja.filter((t) => optionen.some((o) => o.text === t)).join(", ")}. Träge Körper bewegen sich weiter, wenn nichts sie hält, und zum Bremsen braucht man genug Weg.`)],
    context: `traegheit-sicherheit 3 ${l.lage.slice(0, 24)} ${weg}`,
  };
}

// ---------------------------------------------------------------------------
// 3.5 Die Schwerkraft

function gewichtMasseUnterschied(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = [
      { links: "Einheit der Masse", rechts: "Kilogramm (kg)" },
      { links: "Einheit der Gewichtskraft", rechts: "Newton (N)" },
      { links: "Messgerät für Masse", rechts: "Balkenwaage" },
      { links: "Messgerät für Gewichtskraft", rechts: "Federkraftmesser" },
      { links: "Eigenschaft der Masse", rechts: "Ortsunabhängig und unveränderlich" },
      { links: "Eigenschaft der Gewichtskraft", rechts: "Hängt vom Himmelskörper ab" },
      { links: "Formelzeichen der Masse", rechts: "m" },
      { links: "Formelzeichen der Gewichtskraft", rechts: "F_G" },
      { links: "Masse auf dem Mond", rechts: "Bleibt exakt gleich wie auf der Erde" },
      { links: "Gewichtskraft auf dem Mond", rechts: "Ist etwa sechsmal kleiner als auf der Erde" },
    ];
    const gewaehlt = sample(rng, paare, 4);
    return {
      intro: [{ t: "text", parts: ["Masse und Gewichtskraft sind verschiedene physikalische Größen.", "Ordne die Aussagen passend zu."] }],
      steps: [schritt("Verbinde jedes Merkmal mit der zutreffenden Eigenschaft.", [zuordnen(rng, gewaehlt.map((p) => ({ links: p.links, rechts: p.rechts, grund: "Prüfe genau, was zur Masse und was zur Gewichtskraft gehört." })))], "Masse wird in kg gemessen, Gewichtskraft in N.", gewaehlt.map((p) => `${p.links} → ${p.rechts}`).join("; "))],
      context: `gewicht-masse-unterschied 1 ${gewaehlt.map((p) => p.rechts).join("")}`,
    };
  }
  // Stufe 2: Aussagen prüfen; Stufe 3: Alltagssprache richtigstellen (Katalog)
  const pruefen: Frage[] = [
    { frage: "Welche Aussage über die Masse stimmt?", richtig: "Sie ist überall gleich groß.", falsch: [FALSCH("Sie wird in Newton gemessen.", "Newton ist die Einheit einer Kraft. In welcher Einheit gibt man eine Masse an?"), FALSCH("Sie ist auf dem Mond kleiner.", "Am Körper ändert sich durch den Flug nichts. Welche Größe hängt vom Himmelskörper ab?")], hint: "Hängt die Masse davon ab, wo sich der Körper befindet?", erklaerung: "Die Masse ist eine Eigenschaft des Körpers. Sie ist überall gleich und wird in kg angegeben." },
    { frage: "Welche Aussage über die Gewichtskraft stimmt?", richtig: "Sie hängt vom Himmelskörper ab.", falsch: [FALSCH("Sie wird in Kilogramm gemessen.", "Kilogramm ist die Einheit der Masse. In welcher Einheit gibt man Kräfte an?"), FALSCH("Sie ist überall gleich groß.", "Der Mond zieht schwächer an als die Erde. Was folgt daraus für die Gewichtskraft?")], hint: "Ist die Anziehung auf dem Mond genauso stark wie auf der Erde?", erklaerung: "Die Gewichtskraft ist die Kraft, mit der ein Himmelskörper den Körper anzieht. Sie wird in N angegeben." },
    { frage: "Mit welchem Gerät misst man die Gewichtskraft?", richtig: "Mit einem Kraftmesser.", falsch: [FALSCH("Mit einer Balkenwaage.", "Eine Balkenwaage vergleicht mit Wägestücken. Welche Größe zeigt sie?"), FALSCH("Mit einem Messzylinder.", "Ein Messzylinder misst ein Volumen. Welches Gerät zeigt Newton an?")], hint: "Welches Gerät zeigt Newton an?", erklaerung: "Der Kraftmesser zeigt die Gewichtskraft in N, die Balkenwaage die Masse in kg." },
    { frage: "Was gibt der Ortsfaktor $g$ an?", richtig: "Die Gewichtskraft je Kilogramm.", falsch: [FALSCH("Die Masse je Newton.", "Schau auf die Einheit N/kg: Was steht oben, was unten?"), FALSCH("Die Masse eines Himmelskörpers.", "Der Ortsfaktor hat die Einheit N/kg. Was sagt diese Einheit?")], hint: "Lies die Einheit N/kg: Newton pro Kilogramm.", erklaerung: "Der Ortsfaktor sagt, wie viel Newton Gewichtskraft auf jedes Kilogramm wirken, auf der Erde etwa 10 N/kg." },
    { frage: "Zwei Körper haben auf der Erde die Gewichtskräfte 20 N und 40 N. Was gilt für ihre Massen?", richtig: "Der zweite hat doppelt so viel.", falsch: [FALSCH("Beide haben gleich viel Masse.", "Am selben Ort hängt die Gewichtskraft nur von der Masse ab. Können die Massen dann gleich sein?"), FALSCH("Der erste hat doppelt so viel.", "Der zweite Körper wird stärker angezogen. Welcher hat dann mehr Masse?")], hint: "Am selben Ort: Wie hängt die Gewichtskraft von der Masse ab?", erklaerung: "Am selben Ort ist die Gewichtskraft proportional zur Masse: doppelte Gewichtskraft, doppelte Masse (2 kg und 4 kg)." },
    { frage: "Ein Körper hat auf der Erde die Masse 6 kg und die Gewichtskraft 60 N. Was gilt auf dem Mond?", richtig: "6 kg und etwa 10 N.", falsch: [FALSCH("1 kg und etwa 10 N.", "Die Gewichtskraft stimmt. Ändert sich auch die Masse?"), FALSCH("6 kg und 60 N.", "Die Masse stimmt. Zieht der Mond genauso stark an wie die Erde?")], hint: "Welche Größe ändert sich auf dem Mond, welche nicht?", erklaerung: "Die Masse bleibt 6 kg. Der Mond zieht etwa sechsmal schwächer an: etwa 10 N." },
    { frage: "Auf dem Jupiter ist die Gewichtskraft eines Körpers etwa 2,5-mal so groß wie auf der Erde. Warum?", richtig: "Der Jupiter zieht stärker an.", falsch: [FALSCH("Der Körper hat dort mehr Masse.", "Am Körper ändert sich durch den Flug nichts. Was ist beim Jupiter anders?"), FALSCH("Der Körper ist dort träger.", "Die Trägheit hängt von der Masse ab, und die bleibt gleich. Was ist beim Jupiter anders?")], hint: "Was ist auf dem Jupiter anders: der Körper oder der Himmelskörper?", erklaerung: "Der Ortsfaktor des Jupiters ist etwa 2,5-mal so groß. Die Masse bleibt gleich." },
    { frage: "Welche Einheit hat die Gewichtskraft?", richtig: "Newton (N).", falsch: [FALSCH("Kilogramm (kg).", "Kilogramm ist die Einheit der Masse. Ist die Gewichtskraft eine Masse oder eine Kraft?"), FALSCH("Joule (J).", "Joule ist die Einheit der Energie. Ist die Gewichtskraft eine Energie oder eine Kraft?")], hint: "Die Gewichtskraft ist eine Kraft. Welche Einheit haben Kräfte?", erklaerung: "Wie jede Kraft hat die Gewichtskraft die Einheit Newton." },
  ];
  const alltag: Frage[] = [
    { frage: "Ein Kind sagt: „Ich wiege 40 kg.“ Was ist physikalisch gemeint?", richtig: "Seine Masse ist 40 kg.", falsch: [FALSCH("Seine Gewichtskraft ist 40 kg.", "Eine Kraft gibt man in Newton an. Zu welcher Größe gehört die Einheit kg?"), FALSCH("Seine Masse ist 40 N.", "Newton ist die Einheit einer Kraft. In welcher Einheit gibt man Massen an?")], hint: "Zu welcher Größe gehört die Einheit kg?", erklaerung: "„Wiegen“ meint im Alltag die Masse: 40 kg. Die Gewichtskraft auf der Erde ist etwa 400 N." },
    { frage: "Am Flughafen heißt es: „Der Koffer wiegt 25 kg.“ Was ist physikalisch gemeint?", richtig: "Er hat die Masse 25 kg.", falsch: [FALSCH("Seine Gewichtskraft ist 25 kg.", "Eine Kraft gibt man in Newton an. Zu welcher Größe gehört kg?"), FALSCH("Seine Gewichtskraft ist 25 N.", "25 N wären etwa 2,5 kg. Welche Größe ist mit kg gemeint?")], hint: "Zu welcher Größe gehört die Einheit kg?", erklaerung: "Gemeint ist die Masse 25 kg. Die Gewichtskraft auf der Erde ist etwa 250 N." },
    { frage: "Jemand sagt: „Auf dem Mond bin ich leichter.“ Was ist physikalisch richtig?", richtig: "Die Gewichtskraft ist dort kleiner.", falsch: [FALSCH("Die Masse ist dort kleiner.", "Am Körper ändert sich durch den Flug nichts. Welche Größe hängt vom Himmelskörper ab?"), FALSCH("Die Trägheit ist dort kleiner.", "Die Trägheit hängt von der Masse ab, und die bleibt gleich. Was meint „leichter“ hier?")], hint: "Welche Größe meint „leichter“ hier: die Masse oder die Gewichtskraft?", erklaerung: "„Leichter“ meint hier die Gewichtskraft. Die Masse bleibt auf dem Mond gleich." },
    { frage: "Auf einer Packung steht „Nettogewicht 500 g“. Was ist physikalisch gemeint?", richtig: "Die Masse des Inhalts.", falsch: [FALSCH("Die Gewichtskraft des Inhalts.", "Die Einheit ist g. Gehört sie zu einer Kraft oder zu einer Masse?"), FALSCH("Das Volumen des Inhalts.", "Ein Volumen gibt man in Litern an. Zu welcher Größe gehört g?")], hint: "Zu welcher Größe gehört die Einheit Gramm?", erklaerung: "Gramm ist eine Einheit der Masse. Gemeint ist die Masse des Inhalts, das Wort „Gewicht“ ist Alltagssprache." },
    { frage: "Ein Verkehrsschild sagt: „Lkw bis 7,5 t“. Was ist physikalisch gemeint?", richtig: "Die Masse des Lkw.", falsch: [FALSCH("Die Gewichtskraft des Lkw.", "Die Einheit ist t. Gehört sie zu einer Kraft oder zu einer Masse?"), FALSCH("Die Länge des Lkw.", "Eine Länge gibt man in Metern an. Zu welcher Größe gehört t?")], hint: "Zu welcher Größe gehört die Einheit Tonne?", erklaerung: "Die Tonne ist eine Einheit der Masse: 7,5 t sind 7500 kg." },
    { frage: "Jemand sagt: „Das Gewicht der Bücher biegt das Regalbrett durch.“ Was ist physikalisch gemeint?", richtig: "Die Gewichtskraft der Bücher.", falsch: [FALSCH("Die Masse der Bücher.", "Das Brett wird verformt. Ist das die Wirkung einer Masse oder einer Kraft?"), FALSCH("Das Volumen der Bücher.", "Das Brett wird verformt. Was kann einen Körper verformen?")], hint: "Welche Größe der Bücher wirkt auf das Brett?", erklaerung: "Verformen kann nur eine Kraft. Hier ist mit „Gewicht“ die Gewichtskraft gemeint." },
    { frage: "Jemand sagt: „Der Sack wiegt 50 kg, also zeigt ein Kraftmesser 50 an.“ Was zeigt der Kraftmesser auf der Erde?", richtig: "Etwa 500 N.", falsch: [FALSCH("50 kg.", "Ein Kraftmesser zeigt keine Masse. Welche Einheit hat seine Skala?"), FALSCH("50 N.", "Ein Kraftmesser zeigt Newton. Wie viel Newton wirken auf 1 kg?")], hint: "Welche Einheit zeigt ein Kraftmesser? Wie viel Newton wirken auf der Erde auf 1 kg?", erklaerung: "Der Kraftmesser zeigt die Gewichtskraft: 50 kg · 10 N/kg = 500 N." },
    { frage: "Jemand sagt: „Auf dem Mond ist ein Astronaut sechsmal leichter, also hat er nur ein Sechstel seiner Masse.“ Stimmt das?", richtig: "Nein, nur die Gewichtskraft sinkt.", falsch: [FALSCH("Ja, auf dem Mond ist alles leichter.", "„Leichter“ heißt hier: weniger Gewichtskraft. Ändert sich auch die Masse?"), FALSCH("Nein, seine Masse wird größer.", "Am Astronauten ändert sich durch den Flug nichts. Welche Größe ist auf dem Mond kleiner?")], hint: "Welche Größe hängt vom Himmelskörper ab, welche nicht?", erklaerung: "Die Masse bleibt gleich. Nur die Gewichtskraft ist auf dem Mond etwa sechsmal kleiner." },
  ];
  return poolAufgabe(level === 2 ? pruefen : alltag, rng, `gewicht-masse-unterschied ${level}`);
}

function gewichtRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 25, 30, 35, 40, 50, 60]);
    return rechne({
      kontext: `gewicht-rechnen 1 ${m}`,
      aufgabe: `Ein Körper hat die Masse $${deutsch(m)}$ kg. Wie groß ist seine Gewichtskraft? Rechne mit $g = 10$ N/kg.`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 10, "N/kg")],
      gesucht: ["F_G", "Gewichtskraft", "N"],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [FALSCH("F_G = m/g", "Die Gewichtskraft ist Masse mal Ortsfaktor."), FALSCH("F_G = g/m", "Verwechselt: oben steht die Masse.")]),
      antwort: "Die Gewichtskraft beträgt {wert}.",
      antwortsatz: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const m = pick(rng, [100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 750, 800, 900, 1200, 1500, 1800, 2000, 2500, 3000, 4000, 5000]);
    return rechne({
      kontext: `gewicht-rechnen 2 ${m}`,
      aufgabe: `Ein Körper hat die Masse $${deutsch(m)}$ g. Wie groß ist seine Gewichtskraft? Rechne mit $g = 9{,}81$ N/kg.`,
      gegeben: [G("m", "Masse", m, "g"), G("g", "Ortsfaktor", 9.81, "N/kg")],
      gesucht: ["F_G", "Gewichtskraft", "N"],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [FALSCH("F_G = m/g", "Die Gewichtskraft ist Masse mal Ortsfaktor."), FALSCH("F_G = g/m", "Verwechselt: oben steht die Masse.")]),
      antwort: "Die Gewichtskraft beträgt {wert}.",
      zusammen: true,
tipp: "Setze die Masse in Kilogramm ein. Mit welchem Wert rechnest du für g?",
    }, level, rng);
  }
  const himmel = [
    { name: "Erde", g: 9.81, auf: "auf der Erde" },
    { name: "Mond", g: 1.62, auf: "auf dem Mond" },
    { name: "Mars", g: 3.69, auf: "auf dem Mars" },
    { name: "Jupiter", g: 24.79, auf: "auf dem Jupiter" },
    { name: "Venus", g: 8.87, auf: "auf der Venus" },
    { name: "Merkur", g: 3.7, auf: "auf dem Merkur" },
  ];
  const fall = pick(rng, himmel);
  const m = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50]);
  return rechne({
    kontext: `gewicht-rechnen 3 ${fall.name}${m}`,
    aufgabe: `Ein Körper mit der Masse $${deutsch(m)}$ kg befindet sich ${fall.auf}. Wie groß ist seine Gewichtskraft dort? Der Ortsfaktor ist $g = ${deutsch(fall.g)}$ N/kg.`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", fall.g, "N/kg")],
    gesucht: ["F_G", "Gewichtskraft", "N"],
    formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [FALSCH("F_G = m/g", "Die Gewichtskraft ist Masse mal Ortsfaktor."), FALSCH("F_G = g/m", "Verwechselt: oben steht die Masse.")]),
    antwort: `Die Gewichtskraft ${fall.auf} beträgt {wert}.`,
    zusammen: true,
    umrechnen: false,
  }, level, rng);
}

function gewichtUmstellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 25, 30, 35, 40, 50, 60]);
    return rechne({
      kontext: `gewicht-umstellen 1 ${m}`,
      aufgabe: `Ein Körper hat die Gewichtskraft $${deutsch(m * 10)}$ N. Wie groß ist seine Masse? Rechne mit $g = 10$ N/kg.`,
      gegeben: [G("F_G", "Gewichtskraft", m * 10, "N"), G("g", "Ortsfaktor", 10, "N/kg")],
      gesucht: ["m", "Masse", "kg"],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [FALSCH("F_G = m/g", "Die Gewichtskraft ist Masse mal Ortsfaktor."), FALSCH("F_G = g/m", "Verwechselt: oben steht die Masse.")], "F_G/g"),
      antwort: "Die Masse beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
      tipp: "Setze die Zahlen in die umgestellte Formel ein.",
    }, level, rng);
  }
  if (level === 2) {
    const m = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 25, 30, 35, 40, 45, 50]);
    return rechne({
      kontext: `gewicht-umstellen 2 ${m}`,
      aufgabe: `Ein Körper hat die Gewichtskraft $${deutsch(Number((m * 9.81).toPrecision(3)))}$ N. Wie groß ist seine Masse? Rechne mit $g = 9{,}81$ N/kg.`,
      gegeben: [G("F_G", "Gewichtskraft", Number((m * 9.81).toPrecision(3)), "N"), G("g", "Ortsfaktor", 9.81, "N/kg")],
      gesucht: ["m", "Masse", "kg"],
      formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [FALSCH("F_G = m/g", "Die Gewichtskraft ist Masse mal Ortsfaktor."), FALSCH("F_G = g/m", "Verwechselt: oben steht die Masse.")], "F_G/g"),
      antwort: "Die Masse beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
      tipp: "Teile die Gewichtskraft durch den Ortsfaktor.",
    }, level, rng);
  }
  const m = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 25, 30, 35, 40, 45, 50]);
  return rechne({
    kontext: `gewicht-umstellen 3 ${m}`,
    aufgabe: `Ein Kraftmesser zeigt $${deutsch(Number((m * 9.81).toPrecision(3)))}$ N an. Welche Masse hat der Körper? Rechne mit $g = 9{,}81$ N/kg.`,
    gegeben: [G("F_G", "Kraftmesserwert", Number((m * 9.81).toPrecision(3)), "N"), G("g", "Ortsfaktor", 9.81, "N/kg")],
    gesucht: ["m", "Masse", "kg"],
    formel: F("F_G = m · g", "m*g", ["F_G", "m", "g"], [FALSCH("F_G = m/g", "Die Gewichtskraft ist Masse mal Ortsfaktor."), FALSCH("F_G = g/m", "Verwechselt: oben steht die Masse.")], "F_G/g"),
    antwort: "Die Masse beträgt {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Der Kraftmesser zeigt die Gewichtskraft. Teile sie durch den Ortsfaktor.",
  }, level, rng);
}

/** gewicht-diagramm (Katalog): Ursprungsgerade, Steigung = Ortsfaktor. Stufe 1 und 2 Erde (10 N/kg, gerundet), Stufe 3 zwei Himmelskörper im selben Diagramm. */
const ERDE_GERADEN: Pt[][] = [3, 4, 5, 6, 7, 8, 9].map((x) => [[0, 0], [x, x]]);
const ANDERE_KOERPER = [
  { name: "Jupiter", auf: "auf dem Jupiter", g: 25, x: 8 },
  { name: "Mars", auf: "auf dem Mars", g: 4, x: 5 },
  { name: "Neptun", auf: "auf dem Neptun", g: 11, x: 0 },
] as const;

function gewichtDiagramm(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const b = pick(rng, ANDERE_KOERPER.filter((k) => k.x > 0));
    const xe = pick(rng, [4, 5, 6, 7, 8]), xb = b.name === "Jupiter" ? pick(rng, [4, 6, 8]) : pick(rng, [3, 4, 5]);
    const koord = {
      t: "coord", xMin: 0, xMax: 9, xStep: 1, xLabelEvery: 1, yMin: 0, yMax: 220, yStep: 20, yLabelEvery: 20,
      xLabel: "$m$ in $\\mathsf{kg}$", yLabel: "$F_{\\mathrm{G}}$ in $\\mathsf{N}$",
      lines: [{ points: [[0, 0], [xe, 10 * xe]], label: "Erde" }, { points: [[0, 0], [xb, b.g * xb]], label: "B", color: "accent" }],
    } as unknown as Content;
    const feld = (g: number, name: string, x: number) => groesseFeld(g, "N/kg", `$g_{\\text{${name}}} =$`, { rel: 0.05, units: ["N/kg", "N/g"], fehler: [{ wert: 1 / g, frage: "Du hast Masse durch Gewichtskraft gerechnet. Der Ortsfaktor gibt an, wie viel Newton auf 1 kg wirken.", tag: "Kehrwert" }, { wert: g * x, frage: "Das ist eine Gewichtskraft. Gesucht ist, wie viel Newton auf 1 kg wirken.", tag: "Gewichtskraft statt Ortsfaktor" }] });
    return {
      intro: [{ t: "text", parts: ["Wägestücke werden auf der Erde und auf einem anderen Himmelskörper B an einen Kraftmesser gehängt. Das Diagramm zeigt die Gewichtskraft über der Masse."] }, koord],
      steps: [
        schritt("Bestimme beide Ortsfaktoren mit Einheit.", [feld(10, "Erde", xe), feld(b.g, "B", xb)],
          "Wähle auf jeder Geraden einen Punkt, an dem du gut ablesen kannst. Wie viel Newton gehören dort zu 1 kg?",
          `$g_{\\text{Erde}} = \\frac{${10 * xe}\\,\\mathsf{N}}{${xe}\\,\\mathsf{kg}} = 10\\,\\mathsf{\\tfrac{N}{kg}}$\n$g_{\\text{B}} = \\frac{${b.g * xb}\\,\\mathsf{N}}{${xb}\\,\\mathsf{kg}} = ${b.g}\\,\\mathsf{\\tfrac{N}{kg}}$`),
        schritt("Auf welchem Himmelskörper wurde B gemessen? Nutze die Tabelle.", [
          { t: "table", head: [["Himmelskörper"], ["Ortsfaktor in $\\mathsf{N/kg}$"]], rows: [[["Mond"], ["1,6"]], [["Mars"], ["3,7"]], [["Neptun"], ["11,2"]], [["Jupiter"], ["24,8"]]], rowHeads: false } as Content,
          wahl(rng, b.name, ["Mond", "Mars", "Neptun", "Jupiter"].filter((n) => n !== b.name).slice(0, 2).map((n) => FALSCH(n, "Vergleiche deinen Wert für B mit der Tabelle. Welcher Ortsfaktor liegt am nächsten?"))),
        ], "Welcher Wert in der Tabelle liegt deinem Ortsfaktor für B am nächsten?", `$g_{\\text{B}}$ ist etwa ${b.g} N/kg. Das passt zum ${b.name}.`),
      ],
      context: `gewicht-diagramm 3 ${b.name} ${xe} ${xb}`,
    };
  }
  const massSchritt = pick(rng, [0.5, 1, 2]);
  const a = steigungFlaeche({
    aufgabe: "Wägestücke werden auf der Erde an einen Kraftmesser gehängt. Das Diagramm zeigt die Gewichtskraft über der Masse.",
    stufe: level,
    art: "steigung",
    eigeneFormen: ERDE_GERADEN,
    x: { symbol: "m", name: "Masse", einheit: "kg", schritt: massSchritt },
    y: { symbol: "F", name: "Gewichtskraft", einheit: "N", schritt: 10 * massSchritt },
    ergebnis: { symbol: "g", name: "Ortsfaktor", einheit: "N/kg", units: ["N/kg", "N/g"] },
    deutung: {
      frage: "Was bedeutet die Steigung der Geraden?",
      richtig: "Die Steigung ist der Ortsfaktor ¤g¤.",
      falsch: [FALSCH("Die Steigung ist die Masse ¤m¤.", "Die Masse steht auf der waagerechten Achse."), FALSCH("Die Steigung ist die Gewichtskraft ¤F_G¤.", "Die Gewichtskraft steht auf der senkrechten Achse. Die Steigung ist Gewichtskraft durch Masse.")],
    },
  }, rng);
  return { intro: a.intro, steps: a.steps, context: `gewicht-diagramm ${level}` };
}

// ---------------------------------------------------------------------------
// 3.6 Kombinieren von Kräften

function kombiGleicheRichtung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const F1 = between(rng, 2, 20);
    const F2 = between(rng, 2, 20);
    return rechne({
      kontext: `kombi-gleiche-richtung 1 ${F1}${F2}`,
      aufgabe: `Zwei Kräfte wirken in dieselbe Richtung auf einen Körper: $${deutsch(F1)}$ N und $${deutsch(F2)}$ N. Wie groß ist die Ersatzkraft?`,
      gegeben: [G("F_1", "erste Kraft", F1, "N"), G("F_2", "zweite Kraft", F2, "N")],
      gesucht: ["F_res", "Ersatzkraft", "N"],
      formel: F("F_res = F_1 + F_2", "F_1 + F_2", ["F_res", "F_1", "F_2"], [FALSCH("F_res = F_1 − F_2", "Gleiche Richtung: Die Kräfte werden addiert."), FALSCH("F_res = F_1 · F_2", "Kräfte werden nicht multipliziert.")]),
      antwort: "Die Ersatzkraft beträgt {wert}.",
      antwortsatz: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const F1 = between(rng, 6, 25);
    const F2 = between(rng, 2, F1 - 1);
    const nachRechts = rng() < 0.5;
    const r1 = nachRechts ? "rechts" : "links";
    const r2 = nachRechts ? "links" : "rechts";
    return {
      intro: [{ t: "text", parts: [`Zwei Kräfte wirken in entgegengesetzte Richtungen: $${deutsch(F1)}$ N nach ${r1} und $${deutsch(F2)}$ N nach ${r2}.`, "Wie groß ist die Ersatzkraft und wohin zeigt sie?"] }],
      steps: [
        rechne({
          kontext: `kombi-gleiche-richtung 2 ${r1}${F1}${F2}`,
          aufgabe: `Berechne den Betrag der Ersatzkraft.`,
          gegeben: [G("F_1", `Kraft nach ${r1}`, F1, "N"), G("F_2", `Kraft nach ${r2}`, F2, "N")],
          gesucht: ["F_res", "Ersatzkraft", "N"],
          formel: F("F_res = F_1 − F_2", "F_1 - F_2", ["F_res", "F_1", "F_2"], [FALSCH("F_res = F_1 + F_2", "Entgegengesetzte Kräfte werden subtrahiert."), FALSCH("F_res = F_2 − F_1", `Die größere Kraft zeigt nach ${r1}, also wird die kleinere von ihr abgezogen.`)]),
          antwort: "Die Ersatzkraft beträgt {wert}.",
          zusammen: true,
          umrechnen: false,
          tipp: "Die Kräfte zeigen in entgegengesetzte Richtungen. Subtrahiere die kleinere von der größeren.",
        }, 2, rng).steps[0]!,
        schritt("Wohin zeigt die Ersatzkraft?", [wahl(rng, `nach ${r1}, in Richtung der größeren Kraft`, [FALSCH(`nach ${r2}, in Richtung der kleineren Kraft`, "Die größere Kraft bestimmt die Richtung der Ersatzkraft."), FALSCH("es gibt keine Ersatzkraft", "Die Kräfte heben sich nicht auf, weil sie verschieden groß sind.")])], "Die größere Kraft setzt sich durch.", `Die Ersatzkraft zeigt nach ${r1}, weil $${deutsch(F1)}$ N größer ist als $${deutsch(F2)}$ N.`),
      ],
      context: `kombi-gleiche-richtung 2 ${r1}${F1}${F2}`,
    };
  }
  const F1 = between(rng, 4, 15);
  const F2 = between(rng, 3, 12);
  const F3 = between(rng, 1, Math.max(1, F1 + F2 - 2));
  return rechne({
    kontext: `kombi-gleiche-richtung 3 ${F1}${F2}${F3}`,
    aufgabe: `Drei Kräfte wirken auf einen Körper: $${deutsch(F1)}$ N und $${deutsch(F2)}$ N nach rechts, $${deutsch(F3)}$ N nach links. Wie groß ist die Ersatzkraft?`,
    gegeben: [G("F_1", "erste Kraft rechts", F1, "N"), G("F_2", "zweite Kraft rechts", F2, "N"), G("F_3", "Kraft links", F3, "N")],
    gesucht: ["F_res", "Ersatzkraft", "N"],
    formel: F("F_res = F_1 + F_2 − F_3", "F_1 + F_2 - F_3", ["F_res", "F_1", "F_2", "F_3"], [FALSCH("F_res = F_1 + F_2 + F_3", "Die Kraft nach links wird abgezogen."), FALSCH("F_res = F_1 − F_2 − F_3", "Beide Kräfte nach rechts werden addiert.")]),
    antwort: "Die Ersatzkraft beträgt {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Addiere die Kräfte nach rechts und ziehe die Kraft nach links ab.",
  }, level, rng);
}

const KOMBI_WINKEL = [
  { a: 3, b: 4, je: 1 }, { a: 4, b: 3, je: 1 }, { a: 6, b: 8, je: 1 }, { a: 8, b: 6, je: 1 },
  { a: 3, b: 4, je: 2 }, { a: 4, b: 3, je: 2 }, { a: 6, b: 8, je: 2 }, { a: 8, b: 6, je: 2 },
  { a: 2, b: 3, je: 1 }, { a: 3, b: 2, je: 1 }, { a: 2, b: 4, je: 1 }, { a: 4, b: 2, je: 1 },
  { a: 3, b: 5, je: 1 }, { a: 5, b: 3, je: 1 }, { a: 4, b: 5, je: 1 }, { a: 5, b: 4, je: 1 },
  { a: 2, b: 5, je: 1 }, { a: 5, b: 2, je: 1 }, { a: 3, b: 6, je: 1 }, { a: 6, b: 3, je: 1 },
  { a: 4, b: 6, je: 1 }, { a: 6, b: 4, je: 1 }, { a: 5, b: 6, je: 1 }, { a: 6, b: 5, je: 1 },
  { a: 2, b: 3, je: 2 }, { a: 3, b: 2, je: 2 }, { a: 2, b: 5, je: 2 }, { a: 5, b: 2, je: 2 },
  { a: 3, b: 5, je: 2 }, { a: 5, b: 3, je: 2 }, { a: 4, b: 5, je: 2 }, { a: 5, b: 4, je: 2 },
] as const;

/** Betrag der Ersatzkraft abschätzen (ohne Pythagoras, Jg 8): länger als die größere Einzelkraft, kürzer als die Summe */
function betragSchaetzen(rng: Rng, F1: number, F2: number): Content {
  const gross = Math.max(F1, F2), summe = F1 + F2;
  return wahl(rng, `zwischen ${deutsch(gross)} N und ${deutsch(summe)} N`, [
    FALSCH(`genau ${deutsch(summe)} N, beide Kräfte addiert`, "Die Summe ergibt sich nur, wenn beide Kräfte in dieselbe Richtung zeigen. Ist das hier so?"),
    FALSCH(`weniger als die größere Kraft, ${deutsch(gross)} N`, "Vergleiche die Diagonale mit dem längeren der beiden Pfeile. Welcher ist länger?"),
  ]);
}
/** Richtung der Diagonale im Rechteck: flacher oder steiler als 45° */
function richtungWahl(rng: Rng, a: number, b: number): Content {
  const r = a > b ? "flacher als 45°" : a < b ? "steiler als 45°" : "genau 45°";
  return wahl(rng, `${r} zur Waagerechten`, ["flacher als 45°", "genau 45°", "steiler als 45°"].filter((x) => x !== r).map((x) => FALSCH(`${x} zur Waagerechten`, "Vergleiche die beiden Kräfte: Ist die waagerechte oder die senkrechte länger? Dorthin neigt sich die Diagonale.")));
}

function kombiErsatzkraftZeichnen(level: Level, rng: Rng): Gen {
  if (level === 1 || level === 3) {
    const fall = pick(rng, KOMBI_WINKEL);
    const szene: KraftSzene = { breite: 14, hoehe: 12, masstab: { je: fall.je, einheit: "N" }, koerper: [{ art: "kasten", x: 2, y: 2, b: 1.6, h: 1.6, name: "Klotz" }], hilfslinien: "parallelogramm" };
    const F1 = fall.a * fall.je, F2 = fall.b * fall.je;
    const steps = [
      schritt("Zeichne die Ersatzkraft ins Kräfteparallelogramm.", [ZEICHNE(szene, [{ name: "F_res", von: [2, 2], dx: fall.a, dy: fall.b, fest: true }], `1 Kästchen entspricht ${deutsch(fall.je)} N`)], "Ergänze die beiden Kräfte zu einem Rechteck. Die Ersatzkraft beginnt am Angriffspunkt und endet an der gegenüberliegenden Ecke.", `Die Ersatzkraft ist die Diagonale des Rechtecks: ${deutsch(fall.a)} Kästchen nach rechts und ${deutsch(fall.b)} Kästchen nach oben.`),
      schritt("Wie groß ist die Ersatzkraft ungefähr?", [betragSchaetzen(rng, F1, F2)], "Vergleiche die Diagonale mit den beiden Einzelpfeilen und mit ihrer Summe.", `Die Diagonale ist länger als der längere Pfeil (${deutsch(Math.max(F1, F2))} N), aber kürzer als beide Pfeile zusammen (${deutsch(F1 + F2)} N).`),
    ];
    if (level === 3) steps.push(schritt("In welche Richtung zeigt die Ersatzkraft?", [richtungWahl(rng, fall.a, fall.b)], "Ist die waagerechte oder die senkrechte Kraft größer? Zu welcher neigt sich die Diagonale?", fall.a > fall.b ? "Die waagerechte Kraft ist größer, die Diagonale liegt flacher als 45°." : fall.a < fall.b ? "Die senkrechte Kraft ist größer, die Diagonale ist steiler als 45°." : "Beide Kräfte sind gleich groß, die Diagonale zeigt genau unter 45°."));
    return {
      intro: [{ t: "text", parts: [`Zwei Kräfte wirken im rechten Winkel auf einen Klotz: $${deutsch(F1)}$ N nach rechts und $${deutsch(F2)}$ N nach oben. Ein Kästchen entspricht $${deutsch(fall.je)}$ N.`] }, SZENE(szene.breite, szene.hoehe, [
        { name: "F_1", von: [2, 2], dx: fall.a, dy: 0, farbe: 1, koerper: 0 },
        { name: "F_2", von: [2, 2], dx: 0, dy: fall.b, farbe: 2, koerper: 0 },
      ], szene.koerper, undefined, szene.masstab)],
      steps,
      context: `kombi-ersatzkraft-zeichnen ${level} ${fall.a}${fall.b}${fall.je}`,
    };
  }
  // Stufe 2: beliebiger Winkel (symmetrisch, schräg), Ersatzkraft senkrecht und abzählbar
  const a = pick(rng, [1, 2, 3, 4]);
  const b = pick(rng, [2, 3, 4]);
  const je = pick(rng, [1, 2, 5]);
  const szene: KraftSzene = { breite: 12, hoehe: 10, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: 6, y: 1, b: 1.6, h: 1.6, name: "Kiste" }], hilfslinien: "parallelogramm" };
  const Fy = 2 * b;
  return {
    intro: [{ t: "text", parts: [`Zwei Seile ziehen schräg an einer Kiste, eines nach oben links, eines nach oben rechts. Ein Kästchen entspricht $${deutsch(je)}$ N.`] }, SZENE(szene.breite, szene.hoehe, [
      { name: "F_1", von: [6, 1], dx: a, dy: b, farbe: 1, koerper: 0 },
      { name: "F_2", von: [6, 1], dx: -a, dy: b, farbe: 2, koerper: 0 },
    ], szene.koerper, undefined, szene.masstab)],
    steps: [
      schritt("Zeichne die Ersatzkraft.", [ZEICHNE(szene, [{ name: "F_res", von: [6, 1], dx: 0, dy: Fy, fest: true }], `1 Kästchen entspricht ${deutsch(je)} N`)], "Ergänze die beiden Pfeile zu einem Parallelogramm. Wo liegt die Ecke gegenüber dem Angriffspunkt?", `Die Diagonale des Parallelogramms zeigt senkrecht nach oben und ist ${Fy} Kästchen lang.`),
      schritt("Wie groß ist die Ersatzkraft?", [zahlFeld(Fy * je, "N", { label: "$F_{\\mathrm{res}} =$", fehler: [{ wert: Fy, frage: "Das ist die Zahl der Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] })], "Zähle die Kästchen deiner Ersatzkraft und rechne mit dem Maßstab.", `${Fy} Kästchen zu je ${deutsch(je)} N:\n$F_{\\mathrm{res}} = ${deutsch(Fy * je)}\\,\\mathsf{N}$`),
    ],
    context: `kombi-ersatzkraft-zeichnen 2 ${a}${b}${je}`,
  };
}

function kombiErsatzkraftAblesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Betrag aus der Pfeillänge: Ersatzkraft senkrecht (symmetrische Seile), abzählbar
    const a = pick(rng, [1, 2, 3]), b = pick(rng, [2, 3, 4]), je = pick(rng, [1, 2, 5, 10]);
    const szene: KraftSzene = { breite: 10, hoehe: 10, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: 5, y: 1, b: 1.6, h: 1.6, name: "Kiste" }], pfeile: [
      { name: "F_1", von: [5, 1], dx: a, dy: b, farbe: 1, koerper: 0 }, { name: "F_2", von: [5, 1], dx: -a, dy: b, farbe: 2, koerper: 0 }, { name: "F_res", von: [5, 1], dx: 0, dy: 2 * b, farbe: 3, koerper: 0 },
    ], hilfslinien: "parallelogramm" };
    return {
      intro: [{ t: "text", parts: [`Im Bild ist die Ersatzkraft $F_{\\mathrm{res}}$ der beiden Seilkräfte eingezeichnet. Ein Kästchen entspricht $${deutsch(je)}$ N.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [schritt("Wie groß ist die Ersatzkraft?", [zahlFeld(2 * b * je, "N", { label: "$F_{\\mathrm{res}} =$", fehler: [{ wert: 2 * b, frage: "Das ist die Zahl der Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] })], "Zähle die Kästchen des Pfeils F_res und rechne mit dem Maßstab.", `Der Pfeil ist ${2 * b} Kästchen lang:\n$F_{\\mathrm{res}} = ${2 * b} \\cdot ${deutsch(je)}\\,\\mathsf{N} = ${deutsch(2 * b * je)}\\,\\mathsf{N}$`)],
      context: `kombi-ersatzkraft-ablesen 1 ${a}${b}${je}`,
    };
  }
  if (level === 2) {
    // Winkel zur Waagerechten abschätzen (ohne Winkelmesser): etwa 20°, 45° oder 70°
    const fall0 = pick(rng, [{ dx: 3, dy: 1, w: "etwa 20°" }, { dx: 6, dy: 2, w: "etwa 20°" }, { dx: 5, dy: 2, w: "etwa 20°" }, { dx: 3, dy: 3, w: "etwa 45°" }, { dx: 4, dy: 4, w: "etwa 45°" }, { dx: 2, dy: 2, w: "etwa 45°" }, { dx: 5, dy: 5, w: "etwa 45°" }, { dx: 1, dy: 3, w: "etwa 70°" }, { dx: 2, dy: 6, w: "etwa 70°" }, { dx: 2, dy: 5, w: "etwa 70°" }]);
    const fall = rng() < 0.5 ? fall0 : { ...fall0, dx: -fall0.dx };
    const x0 = fall.dx < 0 ? 8 : 2;
    const szene: KraftSzene = { breite: 10, hoehe: 9, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x: x0, y: 2, b: 1.6, h: 1.6, name: "Klotz" }], pfeile: [{ name: "F_res", von: [x0, 2], dx: fall.dx, dy: fall.dy, farbe: 1, koerper: 0 }] };
    return {
      intro: [{ t: "text", parts: ["Im Bild ist eine Ersatzkraft eingezeichnet."] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [schritt("Welchen Winkel schließt die Ersatzkraft etwa mit der Waagerechten ein?", [wahl(rng, fall.w, ["etwa 20°", "etwa 45°", "etwa 70°"].filter((w) => w !== fall.w).map((w) => FALSCH(w, "Vergleiche, wie weit der Pfeil zur Seite und wie weit nach oben geht. Gleich weit hieße 45°.")))],
        "Geht der Pfeil gleich weit zur Seite wie nach oben? Dann sind es 45°. Liegt er flacher oder steiler?", `Der Pfeil geht ${Math.abs(fall.dx)} Kästchen zur Seite und ${fall.dy} nach oben: ${fall.w}.`)],
      context: `kombi-ersatzkraft-ablesen 2 ${fall.dx}${fall.dy}`,
    };
  }
  // Stufe 3: Fehler in einer Konstruktion finden: welche Zeichnung zeigt die Ersatzkraft richtig?
  const fall = pick(rng, KOMBI_WINKEL.filter((k) => k.a <= 5 && k.b <= 5));
  const bild = (res: { von: [number, number]; dx: number; dy: number }): Content => SZENE(9, 8, [
    { name: "F_1", von: [1, 1], dx: fall.a, dy: 0, farbe: 1, koerper: 0 }, { name: "F_2", von: [1, 1], dx: 0, dy: fall.b, farbe: 2, koerper: 0 }, { name: "F_res", von: res.von, dx: res.dx, dy: res.dy, farbe: 3, koerper: 0 },
  ], [{ art: "kasten", x: 1, y: 1, b: 1.2, h: 1.2, name: "Klotz" }]);
  const varianten = shuffled(rng, [
    { b: bild({ von: [1, 1], dx: fall.a, dy: fall.b }), grund: "" },
    { b: bild({ von: [1 + fall.a, 1], dx: -fall.a, dy: fall.b }), grund: "Hier verbindet der Pfeil die beiden Spitzen. Die Ersatzkraft beginnt aber am Angriffspunkt." },
    { b: bild({ von: [1, 1 + fall.b], dx: fall.a, dy: fall.b }), grund: "Hier beginnt der Pfeil an der Spitze von F_2. Wo greift die Ersatzkraft am Klotz an?" },
  ]);
  const choice = { t: "choice", options: varianten.map((_, i) => `Bild ${"ABC"[i]}`), answer: [varianten.findIndex((v) => !v.grund)], cards: varianten.map((v) => v.b), mistakes: varianten.flatMap((v, option) => (v.grund ? [{ option, message: v.grund }] : [])) } as Content;
  return {
    intro: [{ t: "text", parts: ["Drei Kinder haben die Ersatzkraft der Kräfte $F_1$ und $F_2$ eingezeichnet. Nur eine Zeichnung ist richtig."] }],
    steps: [schritt("Welche Zeichnung zeigt die Ersatzkraft richtig?", [choice], "Die Ersatzkraft beginnt am Angriffspunkt und ist die Diagonale des Rechtecks aus beiden Kräften.", "Richtig ist die Diagonale vom Angriffspunkt zur gegenüberliegenden Ecke des Rechtecks.")],
    context: `kombi-ersatzkraft-ablesen 3 ${fall.a}${fall.b}`,
  };
}

/** kombi-gleichgewicht (Katalog): Stufe 1 Körper ruht auf dem Tisch, Stufe 2 hängender Körper: fehlende Kraft ergänzen, Stufe 3 Tauziehen mit drei Kräften */
const RUHE: Frage[] = [
  { frage: "Ein Buch liegt ruhig auf dem Tisch. Welche Kräfte wirken auf das Buch?", richtig: "Gewichtskraft und Kraft des Tisches.", falsch: [FALSCH("Nur die Gewichtskraft.", "Dann würde das Buch nach unten beschleunigt. Was hält es auf?"), FALSCH("Gar keine Kraft.", "Die Erde zieht auch am ruhenden Buch. Warum fällt es nicht?")], hint: "Was zieht das Buch nach unten? Was hält dagegen?", erklaerung: "Die Erde zieht das Buch nach unten, der Tisch drückt es nach oben. Beide Kräfte heben sich auf." },
  { frage: "Ein Buch liegt ruhig auf dem Tisch. Was gilt für die beiden Kräfte am Buch?", richtig: "Gleich groß und entgegengesetzt.", falsch: [FALSCH("Gleich groß und gleich gerichtet.", "Zwei Kräfte in dieselbe Richtung würden das Buch bewegen. Bewegt es sich?"), FALSCH("Die Gewichtskraft ist größer.", "Dann würde das Buch nach unten beschleunigt. Bewegt es sich?")], hint: "Das Buch bewegt sich nicht. Was folgt daraus für die beiden Kräfte?", erklaerung: "Im Gleichgewicht sind die beiden Kräfte gleich groß und zeigen in entgegengesetzte Richtungen." },
  { frage: "Ein Kasten mit der Gewichtskraft 30 N steht auf dem Boden. Wie groß ist die Kraft des Bodens?", richtig: "30 N nach oben.", falsch: [FALSCH("30 N nach unten.", "Der Boden hält den Kasten. In welche Richtung muss er drücken?"), FALSCH("0 N, der Boden drückt nicht.", "Dann würde der Kasten nach unten beschleunigt. Was hält ihn?")], hint: "Der Kasten bewegt sich nicht. Wie groß muss die Kraft des Bodens sein, und wohin zeigt sie?", erklaerung: "Im Gleichgewicht drückt der Boden genauso stark nach oben, wie die Gewichtskraft nach unten zieht: 30 N." },
  { frage: "Eine Vase steht auf einem Regalbrett. Was zeigt das Gleichgewicht?", richtig: "Die Vase bleibt in Ruhe.", falsch: [FALSCH("Die Vase wird langsam schneller.", "Die Kräfte heben sich auf. Kann sich dann die Bewegung ändern?"), FALSCH("Die Vase sinkt ins Brett ein.", "Das Brett drückt genauso stark nach oben. Kann die Vase dann einsinken?")], hint: "Was passiert mit einem ruhenden Körper, wenn sich die Kräfte aufheben?", erklaerung: "Die Kräfte heben sich auf, die Vase bleibt in Ruhe." },
  { frage: "Auf einem Tisch liegt ein schwerer Stein, daneben ein leichter Radiergummi. Bei welchem drückt der Tisch stärker nach oben?", richtig: "Beim Stein.", falsch: [FALSCH("Beim Radiergummi.", "Der Tisch hält beide im Gleichgewicht. Welcher hat die größere Gewichtskraft?"), FALSCH("Bei beiden gleich stark.", "Der Tisch muss jeweils die Gewichtskraft ausgleichen. Sind die gleich groß?")], hint: "Wie groß muss die Kraft des Tisches im Vergleich zur Gewichtskraft sein?", erklaerung: "Der Tisch drückt bei jedem Körper genauso stark nach oben, wie dessen Gewichtskraft nach unten zieht. Beim Stein ist das mehr." },
  { frage: "Eine Katze schläft auf dem Sofa. Warum sinkt sie nicht immer tiefer ein?", richtig: "Das Sofa drückt genauso stark dagegen.", falsch: [FALSCH("Die Katze hat keine Gewichtskraft.", "Die Erde zieht auch an der Katze. Was hält sie oben?"), FALSCH("Die Erde zieht im Schlaf schwächer.", "Die Gewichtskraft hängt nicht davon ab, ob die Katze schläft. Was hält dagegen?")], hint: "Was zieht die Katze nach unten? Was hält dagegen?", erklaerung: "Das Polster wird etwas eingedrückt und drückt dann genauso stark nach oben, wie die Gewichtskraft nach unten zieht." },
  { frage: "Auf einen ruhenden Kasten wirken 20 N nach unten und 20 N nach oben. Was passiert?", richtig: "Er bleibt in Ruhe.", falsch: [FALSCH("Er bewegt sich nach oben.", "Beide Kräfte sind gleich groß. Welche sollte gewinnen?"), FALSCH("Er bewegt sich nach unten.", "Beide Kräfte sind gleich groß. Welche sollte gewinnen?")], hint: "Wie groß ist die Ersatzkraft, wenn zwei gleich große Kräfte entgegengesetzt wirken?", erklaerung: "Die Ersatzkraft ist 0 N. Der Kasten bleibt in Ruhe." },
  { frage: "Ein Laptop liegt ruhig auf dem Schreibtisch. Welche Aussage stimmt?", richtig: "Die Ersatzkraft ist 0 N.", falsch: [FALSCH("Auf den Laptop wirkt keine Kraft.", "Die Erde zieht auch am ruhenden Laptop. Was hält ihn auf dem Tisch?"), FALSCH("Die Ersatzkraft zeigt nach unten.", "Dann würde der Laptop nach unten beschleunigt. Bewegt er sich?")], hint: "Der Laptop bewegt sich nicht. Was folgt daraus für die Ersatzkraft?", erklaerung: "Gewichtskraft und Kraft des Tisches heben sich auf, die Ersatzkraft ist 0 N." },
];
const HAENGEND = [
  { nom: "Ein Apfel", kraft: 1, je: 1 }, { nom: "Ein Buch", kraft: 2, je: 1 }, { nom: "Eine Melone", kraft: 5, je: 1 }, { nom: "Ein Rucksack", kraft: 6, je: 2 },
  { nom: "Ein Werkzeugkasten", kraft: 10, je: 2 }, { nom: "Ein Koffer", kraft: 15, je: 5 }, { nom: "Ein Wasserkasten", kraft: 20, je: 5 }, { nom: "Ein Sandsack", kraft: 40, je: 10 },
  { nom: "Eine Kiste", kraft: 50, je: 10 }, { nom: "Ein Fass", kraft: 120, je: 30 }, { nom: "Ein Motorrad", kraft: 1500, je: 500 }, { nom: "Ein Klavier", kraft: 3000, je: 1000 },
  { nom: "Eine Lampe", kraft: 4, je: 1 }, { nom: "Ein Blumentopf", kraft: 8, je: 2 }, { nom: "Ein Vogelhaus", kraft: 12, je: 4 }, { nom: "Ein Eimer Wasser", kraft: 100, je: 20 },
  { nom: "Eine Schaukel mit Kind", kraft: 300, je: 100 }, { nom: "Ein Boxsack", kraft: 250, je: 50 }, { nom: "Ein Kronleuchter", kraft: 150, je: 50 }, { nom: "Ein Auto am Kran", kraft: 12000, je: 3000 },
  { nom: "Ein Schild", kraft: 30, je: 10 }, { nom: "Eine Hängematte mit Kind", kraft: 400, je: 100 },
] as const;

function kombiGleichgewicht(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return poolAufgabe(RUHE, rng, `kombi-gleichgewicht 1`, "Wähle die richtige Aussage.", 24);
  }
  if (level === 2) {
    const fall = pick(rng, HAENGEND);
    const strecke = fall.kraft / fall.je;
    const szene: KraftSzene = { breite: 8, hoehe: 9, masstab: { je: fall.je, einheit: "N" }, koerper: [{ art: "kasten", x: 4, y: 4.5, b: 2, h: 1.5, name: "Körper" }], pfeile: [{ name: "F_G", von: [4, 4.5], dx: 0, dy: -strecke, farbe: 1, koerper: 0 }] };
    return {
      intro: [{ t: "text", parts: [`${fall.nom} hängt ruhig an einem Seil. Im Bild ist die Gewichtskraft eingezeichnet, ein Kästchen entspricht $${deutsch(fall.je)}$ N.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [
        schritt("Zeichne die Kraft des Seils ein, sodass Gleichgewicht herrscht.", [ZEICHNE(szene, [{ name: "F_S", von: [4, 4.5], dx: 0, dy: strecke, fest: true }], `1 Kästchen entspricht ${deutsch(fall.je)} N`)],
          "Der Körper bewegt sich nicht. Wie lang muss die Seilkraft sein, und in welche Richtung zeigt sie?", `Die Seilkraft zeigt nach oben und ist genauso lang wie die Gewichtskraft: ${strecke} Kästchen.`),
        schritt("Wie groß ist die Kraft des Seils?", [zahlFeld(fall.kraft, "N", { label: "$F_{\\mathrm{S}} =$", fehler: [{ wert: strecke, frage: "Das ist die Zahl der Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] })],
          "Im Gleichgewicht: Wie groß ist die Seilkraft im Vergleich zur Gewichtskraft?", `Die Seilkraft gleicht die Gewichtskraft aus:\n$F_{\\mathrm{S}} = F_{\\mathrm{G}} = ${deutsch(fall.kraft)}\\,\\mathsf{N}$`),
      ],
      context: `kombi-gleichgewicht 2 ${fall.nom}${fall.kraft}`,
    };
  }
  // Stufe 3: Tauziehen mit drei Kräften
  const F1 = pick(rng, [150, 200, 250, 300]), F2 = pick(rng, [100, 150, 200, 250]);
  const summe = F1 + F2;
  const neu = summe + pick(rng, [-100, -50, 50, 100]);
  const richtung = neu > summe ? "Nach links." : "Nach rechts.";
  return {
    intro: [{ t: "text", parts: [`Beim Tauziehen ziehen zwei Kinder nach rechts, eines mit $${F1}$ N, das andere mit $${F2}$ N. Auf der linken Seite zieht ein Erwachsener.`] }],
    steps: [
      schritt("Mit welcher Kraft muss der Erwachsene ziehen, damit sich das Seil nicht bewegt?", [zahlFeld(summe, "N", { label: "$F_{\\mathrm{links}} =$", fehler: [{ wert: Math.abs(F1 - F2), frage: "Die beiden Kinder ziehen in dieselbe Richtung. Arbeiten ihre Kräfte gegeneinander oder zusammen?", tag: "Differenz statt Summe" }, { wert: Math.max(F1, F2), frage: "Das ist nur die Kraft eines Kindes. Beide ziehen nach rechts.", tag: "nur eine Kraft" }] })],
        "Die Kräfte nach rechts wirken zusammen. Wie groß muss die Kraft nach links im Gleichgewicht sein?", `Nach rechts: $${F1}\\,\\mathsf{N} + ${F2}\\,\\mathsf{N} = ${summe}\\,\\mathsf{N}$\nIm Gleichgewicht zieht der Erwachsene mit ${summe} N nach links.`),
      schritt(`Der Erwachsene zieht jetzt mit $${neu}$ N. In welche Richtung zeigt die Ersatzkraft?`, [wahl(rng, richtung, [
        FALSCH(richtung === "Nach links." ? "Nach rechts." : "Nach links.", "Vergleiche die Kraft des Erwachsenen mit der Summe der beiden Kinder. Welche Seite ist stärker?"),
        FALSCH("Es gibt keine Ersatzkraft.", "Die Kräfte nach links und nach rechts sind jetzt verschieden groß. Heben sie sich noch auf?"),
      ])], "Vergleiche die Kraft nach links mit der Summe der Kräfte nach rechts.", `Nach rechts ${summe} N, nach links ${neu} N: Die Ersatzkraft ist ${Math.abs(summe - neu)} N und zeigt ${richtung === "Nach links." ? "nach links" : "nach rechts"}.`),
    ],
    context: `kombi-gleichgewicht 3 ${F1} ${F2} ${neu}`,
  };
}

// ---------------------------------------------------------------------------
// 3.7 Das Wechselwirkungsprinzip

/** kraft = A auf B, gegen = B auf A, dritt = eine Kraft mit einem dritten Körper (für Ablenker) */
const WECHSELWIRKUNG = [
  { text: "Eine Hand schiebt einen Ball.", kraft: "Die Hand wirkt auf den Ball.", gegen: "Der Ball wirkt auf die Hand.", dritt: "Die Erde wirkt auf den Ball." },
  { text: "Ein Ruderer zieht das Ruder durchs Wasser.", kraft: "Das Ruder wirkt auf das Wasser.", gegen: "Das Wasser wirkt auf das Ruder.", dritt: "Das Wasser wirkt auf das Boot." },
  { text: "Ein Auto stößt gegen eine Mauer.", kraft: "Das Auto wirkt auf die Mauer.", gegen: "Die Mauer wirkt auf das Auto.", dritt: "Die Straße wirkt auf das Auto." },
  { text: "Ein Magnet zieht eine Eisenkugel an.", kraft: "Der Magnet wirkt auf die Kugel.", gegen: "Die Kugel wirkt auf den Magneten.", dritt: "Der Tisch wirkt auf die Kugel." },
  { text: "Ein Buch liegt auf dem Tisch.", kraft: "Das Buch drückt auf den Tisch.", gegen: "Der Tisch drückt auf das Buch.", dritt: "Die Erde zieht am Buch." },
  { text: "Ein Fuß tritt gegen einen Ball.", kraft: "Der Fuß wirkt auf den Ball.", gegen: "Der Ball wirkt auf den Fuß.", dritt: "Der Rasen wirkt auf den Ball." },
  { text: "Ein Hammer trifft einen Nagel.", kraft: "Der Hammer wirkt auf den Nagel.", gegen: "Der Nagel wirkt auf den Hammer.", dritt: "Das Holz wirkt auf den Nagel." },
  { text: "Ein Pferd zieht einen Wagen.", kraft: "Das Pferd wirkt auf den Wagen.", gegen: "Der Wagen wirkt auf das Pferd.", dritt: "Der Boden wirkt auf den Wagen." },
  { text: "Ein Mensch drückt gegen eine Wand.", kraft: "Der Mensch wirkt auf die Wand.", gegen: "Die Wand wirkt auf den Menschen.", dritt: "Der Boden wirkt auf den Menschen." },
  { text: "Ein Skater stößt sich mit dem Fuß vom Boden ab.", kraft: "Der Fuß wirkt auf den Boden.", gegen: "Der Boden wirkt auf den Fuß.", dritt: "Die Erde zieht am Skater." },
  { text: "Ein Schwimmer drückt das Wasser nach hinten.", kraft: "Der Schwimmer wirkt auf das Wasser.", gegen: "Das Wasser wirkt auf den Schwimmer.", dritt: "Die Erde zieht am Schwimmer." },
  { text: "Eine Sehne schießt einen Pfeil ab.", kraft: "Die Sehne wirkt auf den Pfeil.", gegen: "Der Pfeil wirkt auf die Sehne.", dritt: "Die Luft wirkt auf den Pfeil." },
  { text: "Ein Lkw schiebt einen Anhänger.", kraft: "Der Lkw wirkt auf den Anhänger.", gegen: "Der Anhänger wirkt auf den Lkw.", dritt: "Die Straße wirkt auf den Anhänger." },
  { text: "Eine Bowlingkugel trifft einen Kegel.", kraft: "Die Kugel wirkt auf den Kegel.", gegen: "Der Kegel wirkt auf die Kugel.", dritt: "Die Bahn wirkt auf den Kegel." },
  { text: "Ein Hubschrauber drückt Luft nach unten.", kraft: "Der Hubschrauber wirkt auf die Luft.", gegen: "Die Luft wirkt auf den Hubschrauber.", dritt: "Die Erde zieht am Hubschrauber." },
  { text: "Ein Golfschläger trifft einen Ball.", kraft: "Der Schläger wirkt auf den Ball.", gegen: "Der Ball wirkt auf den Schläger.", dritt: "Die Luft wirkt auf den Ball." },
  { text: "Ein Kind zieht an einem Seil, das an einem Baum hängt.", kraft: "Das Kind wirkt auf das Seil.", gegen: "Das Seil wirkt auf das Kind.", dritt: "Der Baum wirkt auf das Seil." },
  { text: "Ein Tennisschläger trifft einen Tennisball.", kraft: "Der Tennisschläger wirkt auf den Tennisball.", gegen: "Der Tennisball wirkt auf den Tennisschläger.", dritt: "Das Netz wirkt auf den Tennisball." },
  { text: "Ein Kran hebt eine Kiste am Seil.", kraft: "Das Seil wirkt auf die Kiste.", gegen: "Die Kiste wirkt auf das Seil.", dritt: "Die Erde zieht an der Kiste." },
  { text: "Eine Katze springt vom Sofa ab.", kraft: "Die Katze wirkt auf das Sofa.", gegen: "Das Sofa wirkt auf die Katze.", dritt: "Die Erde zieht an der Katze." },
  { text: "Ein Schneeball trifft eine Wand.", kraft: "Der Schneeball wirkt auf die Wand.", gegen: "Die Wand wirkt auf den Schneeball.", dritt: "Die Luft wirkt auf den Schneeball." },
] as const;

function wechselPaarErkennen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gewaehlt = sample(rng, WECHSELWIRKUNG, 4);
    return {
      intro: [{ t: "text", parts: ["Zu jeder Kraft gehört eine Gegenkraft."] }],
      steps: [schritt("Verbinde jede Kraft mit ihrer Gegenkraft.", [zuordnen(rng, gewaehlt.map((p) => ({ links: p.kraft, rechts: p.gegen, grund: "Die Gegenkraft wirkt zwischen denselben beiden Körpern, nur andersherum. Welche Körper kommen in der Kraft vor?" })))],
        "Die Gegenkraft wirkt zwischen denselben beiden Körpern. Wer wirkt jetzt auf wen?", gewaehlt.map((p) => `${p.kraft} Gegenkraft: ${p.gegen}`).join("\n"))],
      context: `wechsel-paar-erkennen 1 ${gewaehlt.map((p) => p.text).join("")}`,
    };
  }
  if (level === 2) {
    const fall = pick(rng, WECHSELWIRKUNG);
    return {
      intro: [{ t: "text", parts: [`${fall.text} Die Kraft lautet: „${fall.kraft}“`] }],
      steps: [schritt("Welche Kraft ist die Gegenkraft?", [wahl(rng, fall.gegen, [
        FALSCH(fall.kraft, "Das ist die Kraft selbst. Bei der Gegenkraft sind die beiden Körper vertauscht."),
        FALSCH(fall.dritt, "Hier kommt ein anderer Körper vor. Die Gegenkraft wirkt zwischen denselben beiden Körpern wie die Kraft."),
      ])], "Welche beiden Körper kommen in der Kraft vor? Bei der Gegenkraft wirkt der zweite auf den ersten.", `Die Gegenkraft wirkt zwischen denselben Körpern, nur andersherum: ${fall.gegen}`)],
      context: `wechsel-paar-erkennen 2 ${fall.text.slice(0, 20)}`,
    };
  }
  // Stufe 3: Gegenkraft am anderen Körper zeichnen
  const kraft = between(rng, 2, 5);
  const links = rng() < 0.5; // A steht links und drückt nach rechts, sonst steht A rechts und drückt nach links
  const xA = links ? 4 : 8, xB = links ? 6 : 6, d = links ? 1 : -1;
  const szene: KraftSzene = { breite: 13, hoehe: 6, masstab: { je: 1, einheit: "N" }, koerper: [
    { art: "kasten", x: xA, y: 3, b: 1.6, h: 1.6, name: "A" },
    { art: "kugel", x: xB, y: 3, b: 1.4, h: 1.4, name: "B" },
  ], pfeile: [{ name: "F_AB", von: [xB, 3], dx: d * kraft, dy: 0, farbe: 1, koerper: 1 }] };
  const fall = pick(rng, WECHSELWIRKUNG);
  return {
    intro: [{ t: "text", parts: [`Körper A drückt mit $${deutsch(kraft)}$ N auf Körper B, so wie in diesem Beispiel: ${fall.text} Der Pfeil $F_{\\mathrm{AB}}$ greift an B an.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper)],
    steps: [
      schritt("Zeichne die Gegenkraft, mit der B auf A wirkt.", [ZEICHNE(szene, [{ name: "F_BA", von: [xA, 3], dx: -d * kraft, dy: 0, fest: true }], "1 Kästchen entspricht 1 N")],
        "Auf welchen Körper wirkt die Gegenkraft? Wie groß ist sie, und in welche Richtung zeigt sie?", `Die Gegenkraft greift an A an, ist ebenfalls $${deutsch(kraft)}$ N groß und zeigt nach ${links ? "links" : "rechts"}.`),
      schritt("An welchem Körper greift die Gegenkraft an?", [wahl(rng, "Am Körper A.", [FALSCH("Am Körper B.", "An B greift schon die Kraft von A an. Auf wen wirkt B zurück?"), FALSCH("An beiden Körpern.", "Jede der beiden Kräfte greift an genau einem Körper an. Auf wen wirkt B?")])],
        "Die Gegenkraft ist die Kraft von B auf A. Wo greift sie also an?", "Kraft und Gegenkraft greifen an verschiedenen Körpern an: die Kraft an B, die Gegenkraft an A."),
    ],
    context: `wechsel-paar-erkennen 3 ${fall.text.slice(0, 20)}${kraft} ${links}`,
  };
}

/** wechsel-oder-gleichgewicht (Katalog): Stufe 1 Kräftepaar einordnen, Stufe 2 Buch auf dem Tisch: beide Paare unterscheiden, Stufe 3 beide Paare im Bild markieren */
const PAARE: { a: string; b: string; art: "wechsel" | "gleich" }[] = [
  { a: "Die Erde zieht an einem Apfel am Baum.", b: "Der Ast hält den Apfel fest.", art: "gleich" },
  { a: "Die Hand drückt auf die Wand.", b: "Die Wand drückt auf die Hand.", art: "wechsel" },
  { a: "Die Erde zieht an einer Lampe.", b: "Das Kabel hält die Lampe.", art: "gleich" },
  { a: "Der Hammer wirkt auf den Nagel.", b: "Der Nagel wirkt auf den Hammer.", art: "wechsel" },
  { a: "Die linke Mannschaft zieht am Seil.", b: "Die rechte Mannschaft zieht gleich stark am Seil.", art: "gleich" },
  { a: "Der Magnet zieht die Kugel an.", b: "Die Kugel zieht den Magneten an.", art: "wechsel" },
  { a: "Der Motor treibt das Auto bei gleichbleibender Geschwindigkeit an.", b: "Luft und Reibung bremsen das Auto.", art: "gleich" },
  { a: "Der Fuß drückt auf den Boden.", b: "Der Boden drückt auf den Fuß.", art: "wechsel" },
  { a: "Die Erde zieht an einem Buch auf dem Tisch.", b: "Der Tisch drückt das Buch nach oben.", art: "gleich" },
  { a: "Das Buch drückt auf den Tisch.", b: "Der Tisch drückt auf das Buch.", art: "wechsel" },
];
const BUCH_TISCH: Frage[] = [
  { frage: "Ein Buch liegt auf dem Tisch. Welche Kraft ist die Gegenkraft zur Gewichtskraft des Buches?", richtig: "Das Buch zieht an der Erde.", falsch: [FALSCH("Der Tisch drückt auf das Buch.", "Diese Kraft greift am Buch an, wie die Gewichtskraft. Kraft und Gegenkraft greifen an verschiedenen Körpern an."), FALSCH("Das Buch drückt auf den Tisch.", "Die Gewichtskraft ist eine Kraft zwischen Erde und Buch. Kommt der Tisch darin vor?")], hint: "Die Gewichtskraft: Die Erde zieht am Buch. Wer wirkt dann auf wen zurück?", erklaerung: "Die Gewichtskraft ist die Kraft der Erde auf das Buch. Ihre Gegenkraft ist die Kraft des Buches auf die Erde." },
  { frage: "Ein Buch liegt auf dem Tisch. Warum ist die Kraft des Tisches auf das Buch nicht die Gegenkraft zur Gewichtskraft?", richtig: "Beide greifen am Buch an.", falsch: [FALSCH("Sie sind verschieden groß.", "Im Gleichgewicht sind beide gleich groß. Woran liegt es dann?"), FALSCH("Sie zeigen in dieselbe Richtung.", "Die eine zeigt nach oben, die andere nach unten. Woran liegt es dann?")], hint: "An welchem Körper greifen Kraft und Gegenkraft an?", erklaerung: "Kraft und Gegenkraft greifen an verschiedenen Körpern an. Diese beiden greifen am Buch an: Sie bilden ein Kräftegleichgewicht." },
  { frage: "Ein Buch liegt auf dem Tisch. Welche beiden Kräfte bilden ein Kräftegleichgewicht?", richtig: "Gewichtskraft und Kraft des Tisches.", falsch: [FALSCH("Buch auf Tisch und Tisch auf Buch.", "Diese Kräfte greifen an verschiedenen Körpern an. Was gilt für ein Gleichgewicht?"), FALSCH("Gewichtskraft und Buch auf Erde.", "Diese Kräfte greifen an Buch und Erde an. Ein Gleichgewicht braucht beide Kräfte am selben Körper.")], hint: "Für ein Gleichgewicht müssen beide Kräfte am selben Körper angreifen. Welche Kräfte greifen am Buch an?", erklaerung: "Am Buch greifen die Gewichtskraft und die Kraft des Tisches an. Sie heben sich auf." },
  { frage: "Ein Buch liegt auf dem Tisch. Welche beiden Kräfte bilden ein Wechselwirkungspaar?", richtig: "Buch auf Tisch und Tisch auf Buch.", falsch: [FALSCH("Gewichtskraft und Kraft des Tisches.", "Beide greifen am Buch an. Ein Wechselwirkungspaar greift an zwei Körpern an."), FALSCH("Gewichtskraft und Buch auf Tisch.", "Hier kommen drei Körper vor: Erde, Buch und Tisch. Ein Paar gehört zu zwei Körpern.")], hint: "Ein Wechselwirkungspaar: zwei Körper, und jeder wirkt auf den anderen.", erklaerung: "Das Buch drückt auf den Tisch, der Tisch drückt auf das Buch: zwei Körper, zwei gleich große Kräfte." },
  { frage: "Eine Lampe hängt ruhig an einem Kabel. Welche beiden Kräfte an der Lampe bilden ein Kräftegleichgewicht?", richtig: "Gewichtskraft und Kraft des Kabels.", falsch: [FALSCH("Kabel auf Lampe und Lampe auf Kabel.", "Diese Kräfte greifen an verschiedenen Körpern an. Was gilt für ein Gleichgewicht?"), FALSCH("Gewichtskraft und Lampe auf Erde.", "Diese Kräfte greifen an Lampe und Erde an. Was gilt für ein Gleichgewicht?")], hint: "Welche beiden Kräfte greifen an der Lampe selbst an?", erklaerung: "An der Lampe ziehen die Erde nach unten und das Kabel nach oben. Sie heben sich auf." },
  { frage: "Eine Lampe hängt an einem Kabel. Welche Kraft ist die Gegenkraft zur Kraft des Kabels auf die Lampe?", richtig: "Die Lampe zieht am Kabel.", falsch: [FALSCH("Die Erde zieht an der Lampe.", "Diese Kraft greift auch an der Lampe an. Die Gegenkraft greift am anderen Körper an."), FALSCH("Die Decke hält das Kabel.", "Hier kommt die Decke vor. Die Gegenkraft wirkt zwischen Kabel und Lampe.")], hint: "Die Kraft wirkt vom Kabel auf die Lampe. Wer wirkt dann auf wen zurück?", erklaerung: "Das Kabel zieht an der Lampe, die Lampe zieht am Kabel: ein Wechselwirkungspaar." },
  { frage: "Ein Mensch steht auf dem Boden. Der Boden drückt ihn nach oben. Was ist die Gegenkraft dazu?", richtig: "Der Mensch drückt auf den Boden.", falsch: [FALSCH("Die Erde zieht am Menschen.", "Diese Kraft greift auch am Menschen an. Die Gegenkraft greift am anderen Körper an."), FALSCH("Der Mensch zieht an der Erde.", "Das ist die Gegenkraft zur Gewichtskraft. Gesucht ist die zur Kraft des Bodens.")], hint: "Die Kraft wirkt vom Boden auf den Menschen. Wer wirkt dann auf wen zurück?", erklaerung: "Der Boden drückt auf den Menschen, der Mensch drückt auf den Boden: ein Wechselwirkungspaar." },
  { frage: "Woran erkennt man, ob zwei gleich große, entgegengesetzte Kräfte ein Wechselwirkungspaar sind?", richtig: "Sie greifen an zwei Körpern an.", falsch: [FALSCH("Sie greifen am selben Körper an.", "Dann heben sie sich an diesem Körper auf. Wie heißt das?"), FALSCH("Sie sind gleich groß.", "Das gilt auch beim Kräftegleichgewicht. Worin unterscheiden sich die beiden?")], hint: "Was unterscheidet ein Wechselwirkungspaar von einem Kräftegleichgewicht?", erklaerung: "Wechselwirkungspaar: zwei Körper, jeder wirkt auf den anderen. Kräftegleichgewicht: zwei Kräfte am selben Körper." },
];

function wechselOderGleichgewicht(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const W = "Wechselwirkungspaar", G0 = "Kräftegleichgewicht";
    const zwei = sample(rng, PAARE, 2);
    return {
      intro: [{ t: "text", parts: ["Wechselwirkungspaar oder Kräftegleichgewicht?"] }],
      steps: zwei.map((p) => schritt(`Kraft 1: ${p.a} Kraft 2: ${p.b} Was bilden die beiden Kräfte?`, [wahl(rng, p.art === "wechsel" ? W : G0, [FALSCH(p.art === "wechsel" ? G0 : W, p.art === "wechsel" ? "Greifen beide Kräfte am selben Körper an? Schau, auf wen jede Kraft wirkt." : "Wirken hier zwei Körper aufeinander? Schau, auf wen jede Kraft wirkt.")])],
        "Schau bei jeder Kraft: Auf welchen Körper wirkt sie? Derselbe Körper oder zwei verschiedene?",
        p.art === "wechsel" ? "Die Kräfte greifen an zwei verschiedenen Körpern an, die aufeinander wirken: ein Wechselwirkungspaar." : "Beide Kräfte greifen am selben Körper an und heben sich auf: ein Kräftegleichgewicht.")),
      context: `wechsel-oder-gleichgewicht 1 ${zwei.map((p) => p.a.slice(0, 16)).join("|")}`,
    };
  }
  if (level === 2) {
    return poolAufgabe(BUCH_TISCH, rng, `wechsel-oder-gleichgewicht 2`);
  }
  // Stufe 3: Buch auf Tisch, drei Pfeile; beide Paare im Bild markieren
  const k = between(rng, 2, 5);
  const ding = pick(rng, [{ n: "Ball", nom: "Ein Ball", gen: "des Balls", verb: "liegt" }, { n: "Teller", nom: "Ein Teller", gen: "des Tellers", verb: "steht" }, { n: "Buch", nom: "Ein Buch", gen: "des Buches", verb: "liegt" }, { n: "Vase", nom: "Eine Vase", gen: "der Vase", verb: "steht" }, { n: "Kiste", nom: "Eine Kiste", gen: "der Kiste", verb: "steht" }, { n: "Laptop", nom: "Ein Laptop", gen: "des Laptops", verb: "liegt" }, { n: "Topf", nom: "Ein Topf", gen: "des Topfes", verb: "steht" }]);
  const szene: KraftSzene = { breite: 10, hoehe: 9, masstab: { je: 1, einheit: "N" }, koerper: [
    { art: "kasten", x: 5, y: 5, b: 2, h: 1, name: ding.n },
    { art: "kasten", x: 5, y: 3.5, b: 7, h: 1, name: "Tisch" },
  ], pfeile: [
    { name: "F_1", von: [5.6, 5], dx: 0, dy: -k, farbe: 1, koerper: 0 },
    { name: "F_2", von: [4.4, 4.5], dx: 0, dy: k, farbe: 2, koerper: 0 },
    { name: "F_3", von: [3, 4], dx: 0, dy: -k, farbe: 3, koerper: 1 },
  ] };
  const pf = [{ name: "F_1", koerper: 0, dx: 0, dy: -k }, { name: "F_2", koerper: 0, dx: 0, dy: k }, { name: "F_3", koerper: 1, dx: 0, dy: -k }];
  return {
    intro: [{ t: "text", parts: [`${ding.nom} ${ding.verb} auf dem Tisch. $F_1$ ist die Gewichtskraft ${ding.gen}, $F_2$ die Kraft des Tisches auf ${ding.nom.replace(/^Ein /, "den ").replace(/^Eine /, "die ").replace("den Buch", "das Buch")}, $F_3$ die Kraft ${ding.gen} auf den Tisch.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper)],
    steps: [
      schritt("Tippe die beiden Pfeile an, die ein Kräftegleichgewicht bilden.", [WAEHLE(szene, "gleichgewicht", pf, [0, 1])], `Ein Kräftegleichgewicht: zwei Kräfte am selben Körper. Welche Pfeile greifen am Gegenstand auf dem Tisch an?`, `$F_1$ und $F_2$ greifen beide am Gegenstand (${ding.n}) an und heben sich auf.`),
      schritt("Tippe die beiden Pfeile an, die ein Wechselwirkungspaar bilden.", [WAEHLE(szene, "wechselwirkung", pf, [1, 2])], `Ein Wechselwirkungspaar: zwei Körper wirken aufeinander. Welche Pfeile gehören zu ${ding.n} und Tisch?`, `$F_2$ (Tisch auf ${ding.n}) und $F_3$ (${ding.n} auf Tisch) greifen an verschiedenen Körpern an.`),
    ],
    context: `wechsel-oder-gleichgewicht 3 ${k} ${ding.n}`,
  };
}

/** wechsel-fehlvorstellung (Katalog): „Der Stärkere drückt mit mehr Kraft“, „Der Lkw übt mehr Kraft aus als der Pkw“ */
const WW_FEHL: RechtFall[] = [
  { thema: "Ein Lkw stößt mit einem Pkw zusammen. Wer übt die größere Kraft aus?", richtig: "Beide gleich große Kräfte.", falsch: "Der Lkw, er ist schwerer.", grund: "Kraft und Gegenkraft sind immer gleich groß.", falscheGruende: ["Der schwerere Körper drückt stärker.", "Der schnellere Körper drückt stärker."], irrtum: "Der Lkw ist schwerer. Hängt die Größe von Kraft und Gegenkraft davon ab?", hint: "Was gilt für die Beträge von Kraft und Gegenkraft?", grundHint: "Was sagt das Wechselwirkungsprinzip über die Größe der beiden Kräfte?" },
  { thema: "Ein Erwachsener und ein Kind drücken auf Inlinern gegeneinander. Wer drückt stärker?", richtig: "Beide drücken gleich stark.", falsch: "Der Erwachsene, er ist stärker.", grund: "Die Kraft auf das Kind und die Gegenkraft auf den Erwachsenen sind gleich groß.", falscheGruende: ["Der Stärkere übt immer die größere Kraft aus.", "Das Kind wird weiter weggeschoben, also wirkt auf es mehr Kraft."], irrtum: "Der Erwachsene ist stärker. Ändert das etwas daran, dass Kraft und Gegenkraft gleich groß sind?", hint: "Was gilt für Kraft und Gegenkraft, egal wer stärker ist?", grundHint: "Was sagt das Wechselwirkungsprinzip über die Größe der beiden Kräfte?" },
  { thema: "Eine Mücke prallt auf die Scheibe eines fahrenden Autos. Wer erfährt die größere Kraft?", richtig: "Beide gleich große Kräfte.", falsch: "Die Mücke, sie zerplatzt ja.", grund: "Kraft und Gegenkraft sind gleich groß, die Mücke ist aber viel weniger stabil.", falscheGruende: ["Wer stärker verformt wird, erfährt mehr Kraft.", "Auf das Auto wirkt gar keine Kraft."], irrtum: "Die Mücke wird zerstört. Liegt das an einer größeren Kraft oder daran, wie wenig stabil sie ist?", hint: "Was gilt für Kraft und Gegenkraft beim Aufprall?", grundHint: "Sind die Kräfte verschieden, oder sind die Körper verschieden stabil?" },
  { thema: "Ein Kind tritt gegen einen Fußball. Wer übt die größere Kraft aus?", richtig: "Beide gleich große Kräfte.", falsch: "Der Fuß, der Ball fliegt ja weg.", grund: "Der Ball wirkt genauso stark auf den Fuß zurück.", falscheGruende: ["Was sich stärker bewegt, erfährt mehr Kraft.", "Ein ruhender Ball kann keine Kraft ausüben."], irrtum: "Der Ball fliegt weg, weil er wenig Masse hat. Ist die Kraft auf ihn deshalb größer?", hint: "Spürt der Fuß beim Schuss auch eine Kraft?", grundHint: "Was sagt das Wechselwirkungsprinzip über die Größe der beiden Kräfte?" },
  { thema: "Ein großer Hund zieht an der Leine, die Besitzerin hält dagegen. Wer zieht mit mehr Kraft an der Leine?", richtig: "Die Leine überträgt beide Kräfte gleich.", falsch: "Der Hund, er ist kräftiger.", grund: "Hund und Leine, Leine und Besitzerin: Jedes Paar wirkt gleich stark aufeinander.", falscheGruende: ["Wer stärker ist, übt immer mehr Kraft aus.", "Die Leine verstärkt die Kraft des Hundes."], irrtum: "Der Hund mag kräftiger sein. Was gilt aber für die Kraft, mit der die Leine an beiden Seiten zieht?", hint: "Bleibt die Leine straff und in Ruhe, was gilt dann für die Kräfte an ihren Enden?", grundHint: "Was sagt das Wechselwirkungsprinzip über die Größe der beiden Kräfte?" },
  { thema: "Ein Hammer schlägt auf einen Nagel. Wer übt die größere Kraft aus?", richtig: "Beide gleich große Kräfte.", falsch: "Der Hammer, er ist schwerer.", grund: "Der Nagel wirkt genauso stark auf den Hammer zurück.", falscheGruende: ["Der schwerere Körper übt mehr Kraft aus.", "Der Nagel übt keine Kraft aus, er wird nur getroffen."], irrtum: "Der Hammer ist schwerer. Hängt die Größe der Gegenkraft davon ab?", hint: "Was spürt der Hammer, wenn er den Nagel trifft?", grundHint: "Was sagt das Wechselwirkungsprinzip über die Größe der beiden Kräfte?" },
];
const WW_SATZ: Frage[] = [
  { frage: "Ein Lkw stößt mit einem Pkw zusammen. Warum wird der Pkw stärker beschädigt, obwohl die Kräfte gleich groß sind?", richtig: "Er ist leichter und weniger stabil.", falsch: [FALSCH("Auf ihn wirkt mehr Kraft.", "Kraft und Gegenkraft sind gleich groß. Woran liegt der größere Schaden dann?"), FALSCH("Der Lkw übt keine Gegenkraft aus.", "Beide Fahrzeuge wirken aufeinander. Woran liegt der größere Schaden?")], hint: "Die Kräfte sind gleich groß. Was ist bei den beiden Fahrzeugen verschieden?", erklaerung: "Beide erfahren gleich große Kräfte. Der Pkw hat die kleinere Masse: Seine Geschwindigkeit ändert sich stärker. Und seine weniger stabile Karosserie verformt sich mehr." },
  { frage: "Was bedeutet der Satz „Kraft und Gegenkraft sind immer gleich groß“ für zwei Kinder, die sich auf Rollschuhen voneinander abstoßen?", richtig: "Jedes erfährt gleich viel Kraft.", falsch: [FALSCH("Das schwerere Kind erfährt mehr Kraft.", "Was sagt der Satz über die Größe der beiden Kräfte?"), FALSCH("Nur das stoßende Kind übt Kraft aus.", "Beim Abstoßen wirken beide aufeinander. Wie groß sind die Kräfte?")], hint: "Hängt die Größe der Gegenkraft davon ab, wer schwerer ist?", erklaerung: "Beide erfahren gleich große Kräfte in entgegengesetzte Richtungen. Das leichtere Kind rollt schneller weg, weil es weniger träge ist." },
  { frage: "Gilt das Wechselwirkungsprinzip auch, wenn sich einer der beiden Körper gar nicht bewegt?", richtig: "Ja, auch dann.", falsch: [FALSCH("Nein, nur bei Bewegung.", "Drückst du gegen eine Wand, spürst du ihre Kraft. Bewegt sich die Wand dabei?"), FALSCH("Nur bei gleich schweren Körpern.", "Der Satz macht keine Einschränkung zur Masse. Spürst du die Wand, wenn du dagegen drückst?")], hint: "Denke daran, wie du gegen eine Wand drückst. Spürst du etwas?", erklaerung: "Auch eine ruhende Wand drückt genauso stark zurück, wie du gegen sie drückst." },
  { frage: "Ein Kind sagt: „Beim Tauziehen gewinnt, wer mit mehr Kraft am Seil zieht als das Seil an ihm.“ Was ist daran falsch?", richtig: "Diese beiden sind immer gleich.", falsch: [FALSCH("Nichts, das stimmt so.", "Kind und Seil bilden ein Wechselwirkungspaar. Was gilt für die beiden Kräfte?"), FALSCH("Das Seil zieht immer stärker.", "Kind und Seil bilden ein Wechselwirkungspaar. Was gilt für die beiden Kräfte?")], hint: "Kind auf Seil und Seil auf Kind: Was für ein Kräftepaar ist das?", erklaerung: "Kind und Seil ziehen gleich stark aneinander. Wer gewinnt, entscheidet sich an den Füßen: Wer sich besser am Boden abstemmt." },
  { frage: "Eine Mücke zerplatzt an der Autoscheibe. Was zeigt das?", richtig: "Gleiche Kraft, verschiedene Wirkung.", falsch: [FALSCH("Auf die Mücke wirkt mehr Kraft.", "Mücke und Scheibe bilden ein Wechselwirkungspaar. Was gilt für die Kräfte?"), FALSCH("Die Scheibe übt keine Kraft aus.", "Sonst würde die Mücke nicht abgebremst. Was gilt für die Kräfte?")], hint: "Was gilt für Kraft und Gegenkraft? Warum ist die Wirkung trotzdem verschieden?", erklaerung: "Die Kräfte sind gleich groß. Die winzige Mücke wird dabei zerstört, die stabile Scheibe nicht." },
  { frage: "Ein Ball fällt auf den Boden. Warum merkt man nichts davon, dass der Ball auf die Erde wirkt?", richtig: "Die Erde ist viel zu träge.", falsch: [FALSCH("Der Ball wirkt nicht auf die Erde.", "Jede Kraft hat eine Gegenkraft. Auch der Ball wirkt auf die Erde."), FALSCH("Die Kraft auf die Erde ist kleiner.", "Kraft und Gegenkraft sind gleich groß. Warum bewegt sich die Erde trotzdem nicht merklich?")], hint: "Die Kräfte sind gleich groß. Welcher der beiden Körper hat viel mehr Masse?", erklaerung: "Der Ball wirkt genauso stark auf die Erde wie die Erde auf den Ball. Die riesige Masse der Erde ändert ihre Bewegung aber kaum." },
];

function wechselFehlvorstellung(level: Level, rng: Rng): Gen {
  if (level === 3) {
    return poolAufgabe(WW_SATZ, rng, `wechsel-fehlvorstellung 3`);
  }
  return rechtZweiFaelle(rng, WW_FEHL, level, "wechsel-fehlvorstellung");
}

/** wechsel-alltag (Katalog): Stufe 1 Gegenkraft nennen, Stufe 2 Bewegung beider Körper erklären, Stufe 3 warum bewegt sich das leichtere Boot stärker */
const WW_BEWEGUNG: Frage[] = [
  { frage: "Ein Schwimmer drückt das Wasser mit den Händen nach hinten. Warum kommt er nach vorn?", richtig: "Das Wasser drückt ihn nach vorn.", falsch: [FALSCH("Er zieht sich an den Armen nach vorn.", "Ein Körper kann sich nicht selbst anschieben. Wer wirkt auf den Schwimmer?"), FALSCH("Das Wasser weicht vor ihm zurück.", "Das Wasser vor ihm schiebt nicht. Wer wirkt auf den Schwimmer zurück?")], hint: "Der Schwimmer wirkt auf das Wasser. Wer wirkt dann auf ihn?", erklaerung: "Das Wasser wirkt mit der Gegenkraft auf den Schwimmer und schiebt ihn nach vorn." },
  { frage: "Beim Gehen drückt der Fuß den Boden nach hinten. Was bringt dich nach vorn?", richtig: "Der Boden drückt dich nach vorn.", falsch: [FALSCH("Deine Beine schieben dich selbst.", "Ein Körper kann sich nicht selbst anschieben. Wer wirkt von außen auf dich?"), FALSCH("Die Luft schiebt dich von hinten.", "Bei Windstille gehst du auch. Wer wirkt auf deinen Fuß zurück?")], hint: "Dein Fuß wirkt auf den Boden. Wer wirkt dann auf dich?", erklaerung: "Der Boden wirkt mit der Gegenkraft auf deinen Fuß und schiebt dich nach vorn. Auf Glatteis klappt das kaum." },
  { frage: "Ein Ruderer zieht das Ruderblatt durch das Wasser nach hinten. Warum fährt das Boot vorwärts?", richtig: "Das Wasser drückt das Ruder nach vorn.", falsch: [FALSCH("Das Boot wird von der Strömung gezogen.", "Auch auf einem stillen See fährt das Boot. Wer wirkt auf das Ruder zurück?"), FALSCH("Das Ruder schiebt das Boot von selbst.", "Das Ruder wirkt auf das Wasser. Wer wirkt dann auf das Ruder?")], hint: "Welche Kraft gehört als Gegenkraft zur Kraft des Ruders auf das Wasser?", erklaerung: "Das Wasser wirkt mit der Gegenkraft auf das Ruder nach vorn. Über die Ruder wird das Boot nach vorn geschoben." },
  { frage: "Ein aufgeblasener Luftballon wird losgelassen und saust davon. Warum?", richtig: "Die Luft drückt ihn nach vorn.", falsch: [FALSCH("Die Luft draußen zieht ihn mit.", "Die Luft strömt hinten aus. Wer wirkt auf den Ballon zurück?"), FALSCH("Der Ballon wird leichter und steigt.", "Er saust auch waagerecht davon. Wer wirkt auf den Ballon zurück?")], hint: "Der Ballon drückt die Luft nach hinten hinaus. Wer wirkt dann auf ihn?", erklaerung: "Der Ballon drückt die Luft nach hinten, die Luft drückt den Ballon mit der Gegenkraft nach vorn." },
  { frage: "Ein Kind springt von einem Ruderboot ans Ufer. Was passiert mit dem Boot?", richtig: "Es bewegt sich vom Ufer weg.", falsch: [FALSCH("Es bewegt sich zum Ufer hin.", "Das Kind drückt beim Absprung gegen das Boot. In welche Richtung?"), FALSCH("Es bleibt liegen.", "Das Kind stößt sich vom Boot ab. Wirkt dabei auch eine Kraft auf das Boot?")], hint: "Das Kind stößt sich vom Boot ab. In welche Richtung wirkt die Kraft auf das Boot?", erklaerung: "Das Boot drückt das Kind zum Ufer, das Kind drückt das Boot mit der Gegenkraft vom Ufer weg." },
  { frage: "Zwei Kinder auf Skateboards stehen sich gegenüber und stoßen sich mit den Händen ab. Was passiert?", richtig: "Beide rollen auseinander.", falsch: [FALSCH("Nur das stoßende Kind rollt.", "Beide wirken aufeinander. Erfährt das andere Kind auch eine Kraft?"), FALSCH("Beide bleiben stehen.", "Die Kräfte greifen an verschiedenen Kindern an. Heben sie sich auf?")], hint: "Auf jedes Kind wirkt eine Kraft. In welche Richtung?", erklaerung: "Auf jedes Kind wirkt eine Kraft vom anderen weg: Beide rollen auseinander." },
  { frage: "Ein Hubschrauber schwebt ruhig in der Luft. Wer hält ihn oben?", richtig: "Die Luft drückt ihn nach oben.", falsch: [FALSCH("Er hält sich selbst in der Luft.", "Ein Körper kann sich nicht selbst halten. Wer wirkt von außen auf ihn?"), FALSCH("Die Luft zieht ihn nach oben.", "Der Rotor drückt die Luft nach unten. Was macht die Luft dann mit dem Hubschrauber?")], hint: "Der Rotor drückt Luft nach unten. Wer wirkt dann auf den Hubschrauber?", erklaerung: "Der Rotor drückt Luft nach unten, die Luft drückt den Hubschrauber mit der Gegenkraft nach oben." },
  { frage: "Ein Feuerwehrschlauch spritzt Wasser mit großer Wucht nach vorn. Warum müssen ihn zwei Personen halten?", richtig: "Das Wasser drückt ihn nach hinten.", falsch: [FALSCH("Der Schlauch ist sehr schwer.", "Ohne Wasser ist er leicht zu halten. Was passiert, wenn Wasser herausschießt?"), FALSCH("Das Wasser zieht ihn nach vorn.", "Der Schlauch drückt das Wasser nach vorn. Wohin wirkt das Wasser auf den Schlauch?")], hint: "Welche Kraft gehört als Gegenkraft zur Kraft des Schlauchs auf das Wasser?", erklaerung: "Der Schlauch drückt das Wasser nach vorn, das Wasser drückt den Schlauch mit der Gegenkraft nach hinten." },
];
const WW_MASSE: Frage[] = [
  { frage: "Ein Kind springt von einem leichten Schlauchboot ans Ufer, ein anderes von einem schweren Ruderboot. Welches Boot bewegt sich stärker vom Ufer weg?", richtig: "Das leichte Schlauchboot.", falsch: [FALSCH("Das schwere Ruderboot.", "Die Kräfte sind ähnlich groß. Welches Boot ist weniger träge?"), FALSCH("Beide gleich stark.", "Die Kräfte sind ähnlich groß. Sind die Boote gleich träge?")], hint: "Welches Boot ist weniger träge?", erklaerung: "Die Kraft auf das Boot ist ähnlich groß. Das leichte Boot ist weniger träge und wird stärker beschleunigt." },
  { frage: "Ein Erwachsener und ein Kind auf Inlinern stoßen sich voneinander ab. Wer rollt schneller weg?", richtig: "Das Kind.", falsch: [FALSCH("Der Erwachsene.", "Beide erfahren gleich große Kräfte. Wer ist weniger träge?"), FALSCH("Beide gleich schnell.", "Beide erfahren gleich große Kräfte. Sind beide gleich träge?")], hint: "Beide erfahren gleich große Kräfte. Wer hat weniger Masse?", erklaerung: "Die Kräfte sind gleich groß. Das Kind hat weniger Masse, ist weniger träge und rollt schneller weg." },
  { frage: "Ein Fußball und eine schwere Medizinkugel werden mit gleich großer Kraft gestoßen. Welche wird schneller?", richtig: "Der Fußball.", falsch: [FALSCH("Die Medizinkugel.", "Die Kraft ist gleich. Welcher Ball ist weniger träge?"), FALSCH("Beide gleich schnell.", "Die Kraft ist gleich. Sind beide gleich träge?")], hint: "Gleiche Kraft: Welcher Ball ist weniger träge?", erklaerung: "Gleiche Kraft, aber der Fußball hat weniger Masse: Er wird stärker beschleunigt." },
  { frage: "Ein Ball fällt auf die Erde. Ball und Erde ziehen gleich stark aneinander. Warum bewegt sich nur der Ball merklich?", richtig: "Die Erde ist viel träger.", falsch: [FALSCH("Die Erde zieht stärker.", "Kraft und Gegenkraft sind gleich groß. Woran liegt der Unterschied?"), FALSCH("Der Ball zieht gar nicht.", "Jede Kraft hat eine Gegenkraft. Woran liegt der Unterschied?")], hint: "Die Kräfte sind gleich groß. Welcher Körper hat viel mehr Masse?", erklaerung: "Die riesige Masse der Erde ändert ihre Bewegung kaum. Der leichte Ball wird deutlich beschleunigt." },
  { frage: "Ein Lkw und ein Pkw stoßen zusammen. Bei wem ändert sich die Geschwindigkeit stärker?", richtig: "Beim Pkw.", falsch: [FALSCH("Beim Lkw.", "Beide erfahren gleich große Kräfte. Wer ist weniger träge?"), FALSCH("Bei beiden gleich stark.", "Beide erfahren gleich große Kräfte. Sind beide gleich träge?")], hint: "Gleich große Kräfte: Welches Fahrzeug ist weniger träge?", erklaerung: "Die Kräfte sind gleich groß. Der Pkw hat weniger Masse, seine Geschwindigkeit ändert sich stärker." },
  { frage: "Zwei Kinder in Booten ziehen an einem Seil zueinander hin. Boot A ist schwer beladen, Boot B leer. Welches Boot bewegt sich stärker?", richtig: "Das leere Boot B.", falsch: [FALSCH("Das beladene Boot A.", "Auf beide wirken gleich große Kräfte. Welches ist weniger träge?"), FALSCH("Beide gleich stark.", "Auf beide wirken gleich große Kräfte. Sind sie gleich träge?")], hint: "Auf beide Boote wirken gleich große Kräfte. Welches ist weniger träge?", erklaerung: "Gleich große Kräfte, aber das leere Boot hat weniger Masse und bewegt sich stärker." },
  { frage: "Eine Kanone schießt eine Kugel ab und rollt dabei ein Stück zurück. Warum ist die Kugel viel schneller als die Kanone?", richtig: "Die Kugel ist viel weniger träge.", falsch: [FALSCH("Auf die Kugel wirkt mehr Kraft.", "Kanone und Kugel wirken gleich stark aufeinander. Woran liegt der Unterschied?"), FALSCH("Die Kanone übt keine Gegenkraft aus.", "Die Kanone rollt zurück, also wirkt auch auf sie eine Kraft. Woran liegt der Unterschied?")], hint: "Kraft und Gegenkraft sind gleich groß. Was unterscheidet Kugel und Kanone?", erklaerung: "Beide erfahren gleich große Kräfte. Die Kugel hat viel weniger Masse und wird viel schneller." },
  { frage: "Du stößt dich im Schwimmbad vom Beckenrand ab. Warum bewegt sich der Beckenrand nicht?", richtig: "Er hängt fest an der riesigen Erde.", falsch: [FALSCH("Er übt keine Gegenkraft aus.", "Du spürst den Beckenrand an den Füßen. Wirkt er also auf dich?"), FALSCH("Deine Kraft ist zu klein für ihn.", "Kraft und Gegenkraft sind gleich groß. Warum bewegt sich nur einer merklich?")], hint: "Kraft und Gegenkraft sind gleich groß. Wie träge ist der Beckenrand zusammen mit der Erde?", erklaerung: "Der Beckenrand ist fest mit der Erde verbunden. Diese riesige Masse bewegt sich durch deine Kraft praktisch nicht." },
];

function wechselAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gewaehlt = sample(rng, WECHSELWIRKUNG, 4);
    return {
      intro: [{ t: "text", parts: ["Im Alltag gibt es viele Wechselwirkungen."] }],
      steps: [schritt("Verbinde jede Situation mit der Gegenkraft.", [zuordnen(rng, gewaehlt.map((p) => ({ links: p.text, rechts: p.gegen, grund: "Welche beiden Körper wirken in dieser Situation aufeinander? Die Gegenkraft wirkt vom zweiten auf den ersten." })))],
        "Wer übt in der Situation die Kraft aus? Die Gegenkraft wirkt auf ihn zurück.", gewaehlt.map((p) => `${p.text} Gegenkraft: ${p.gegen}`).join("\n"))],
      context: `wechsel-alltag 1 ${gewaehlt.map((p) => p.text).join("")}`,
    };
  }
  return poolAufgabe(level === 2 ? WW_BEWEGUNG : WW_MASSE, rng, `wechsel-alltag ${level}`);
}

// ---------------------------------------------------------------------------
// 3.8 Kraft und Energie unterscheiden

/** kraft-oder-energie (Katalog): Stufe 1 Aussagen ordnen, Stufe 2 Größen und Einheiten (N, J), Stufe 3 Mischsätze prüfen */
const KE_AUSSAGEN: { text: string; korb: 0 | 1 }[] = [
  { text: "wird in Newton angegeben", korb: 0 }, { text: "hat eine Richtung", korb: 0 }, { text: "wird als Pfeil gezeichnet", korb: 0 },
  { text: "kann einen Körper verformen", korb: 0 }, { text: "hat einen Angriffspunkt", korb: 0 }, { text: "wird mit dem Kraftmesser gemessen", korb: 0 },
  { text: "kann die Bewegung eines Körpers ändern", korb: 0 },
  { text: "wird in Joule angegeben", korb: 1 }, { text: "kann gespeichert werden", korb: 1 }, { text: "wird als Säule im Energiekonto gezeichnet", korb: 1 },
  { text: "bleibt insgesamt erhalten", korb: 1 }, { text: "kann von einer Art in eine andere umgewandelt werden", korb: 1 }, { text: "steckt im Akku eines Handys", korb: 1 },
  { text: "wird vom Wasserkocher an das Wasser übertragen", korb: 1 },
];
const KE_EINHEIT: { vor: string; nach: string; einheit: "Newton" | "Joule" }[] = [
  { vor: "Der Kraftmesser zeigt 4", nach: "an.", einheit: "Newton" },
  { vor: "Die Feder zieht mit 3", nach: "am Wagen.", einheit: "Newton" },
  { vor: "Die Erde zieht einen Apfel mit etwa 1", nach: "an.", einheit: "Newton" },
  { vor: "Das Kind drückt mit 50", nach: "gegen die Tür.", einheit: "Newton" },
  { vor: "Der Magnet zieht mit 2", nach: "an der Kugel.", einheit: "Newton" },
  { vor: "Beim Hochheben bekommt der Rucksack 60", nach: "Höhenenergie.", einheit: "Joule" },
  { vor: "Die gespannte Feder speichert 2", nach: "Spannenergie.", einheit: "Joule" },
  { vor: "Das rollende Auto hat 200 000", nach: "Bewegungsenergie.", einheit: "Joule" },
  { vor: "Ein Müsliriegel enthält etwa 400 000", nach: "chemische Energie.", einheit: "Joule" },
  { vor: "Beim Bremsen werden 5000", nach: "in thermische Energie umgewandelt.", einheit: "Joule" },
];
/** Mischsätze: ok = physikalisch richtig, sonst ist die jeweils andere Größe gemeint */
const KE_SAETZE: { satz: string; ok: boolean; gemeint?: "Kraft" | "Energie"; erkl: string }[] = [
  { satz: "Die gespannte Feder hat viel Kraft gespeichert.", ok: false, gemeint: "Energie", erkl: "Gespeichert wird Energie. Die gespannte Feder hat Spannenergie gespeichert." },
  { satz: "Die Feder zieht mit einer Kraft von 5 N am Wagen.", ok: true, erkl: "Die Feder wirkt auf den Wagen, mit Betrag und Richtung: Das ist eine Kraft." },
  { satz: "Der Akku hat noch viel Kraft.", ok: false, gemeint: "Energie", erkl: "Im Akku steckt Energie, die gespeichert ist. Richtig: Der Akku hat noch viel Energie." },
  { satz: "Beim Anheben bekommt der Stein Höhenenergie.", ok: true, erkl: "Die Höhenenergie des Steins nimmt beim Anheben zu: Hier ist Energie richtig." },
  { satz: "Der Ball fliegt weiter, weil die Kraft des Wurfs in ihm steckt.", ok: false, gemeint: "Energie", erkl: "Die Kraft der Hand wirkt nur beim Wurf. Im Ball steckt danach Bewegungsenergie." },
  { satz: "Die Energie des Magneten zieht die Kugel an.", ok: false, gemeint: "Kraft", erkl: "Anziehen ist eine Wirkung mit Richtung: Der Magnet zieht mit einer Kraft an der Kugel." },
  { satz: "Der Gewichtheber drückt die Hantel mit 800 J nach oben.", ok: false, gemeint: "Kraft", erkl: "Drücken nach oben hat eine Richtung: Das ist eine Kraft, angegeben in Newton." },
  { satz: "Beim Bremsen wird Bewegungsenergie in thermische Energie umgewandelt.", ok: true, erkl: "Beim Bremsen wird Energie umgewandelt: Hier ist Energie richtig." },
  { satz: "Das Frühstück gibt mir Kraft für den ganzen Tag.", ok: false, gemeint: "Energie", erkl: "Das Frühstück liefert chemische Energie, die der Körper speichert und umwandelt." },
  { satz: "Die Erde zieht den Apfel mit einer Kraft nach unten.", ok: true, erkl: "Die Erde wirkt auf den Apfel, mit Betrag und Richtung: Das ist eine Kraft." },
];

function kraftOderEnergie(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const karten = [...sample(rng, KE_AUSSAGEN.filter((k) => k.korb === 0), 4), ...sample(rng, KE_AUSSAGEN.filter((k) => k.korb === 1), 4)];
    const k = koerbe(rng, ["Kraft", "Energie"], karten, 8, Object.fromEntries(karten.map((c) => [c.text, "Hat das eine Richtung und wirkt zwischen zwei Körpern? Oder steckt es in einem Körper und kann gespeichert werden?"])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Kraft und Energie sind verschiedene Größen."] }],
      steps: [schritt("Ordne jede Aussage der passenden Größe zu.", [k], "Eine Kraft hat eine Richtung und wirkt zwischen zwei Körpern. Was davon passt zur Aussage?", "Kraft: Newton, Richtung, Pfeil, Angriffspunkt, verformt oder ändert Bewegung. Energie: Joule, Säule im Konto, wird gespeichert, umgewandelt und übertragen.")],
      context: `kraft-oder-energie 1 ${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const n = pick(rng, KE_EINHEIT.filter((e) => e.einheit === "Newton")), j = pick(rng, KE_EINHEIT.filter((e) => e.einheit === "Joule"));
    const satz = (e: (typeof KE_EINHEIT)[number]) => luecke(e.vor, e.einheit, ["Newton", "Joule", "Kilogramm", "Watt"].filter((x) => x !== e.einheit), ` ${e.nach}`, rng);
    return {
      intro: [{ t: "text", parts: ["Ergänze die passende Einheit."] }],
      steps: [
        schritt("Welche Einheit passt?", [satz(n)], "Geht es um eine Kraft oder um eine Energie?", `${n.vor} ${n.einheit} ${n.nach} Es geht um eine Kraft.`),
        schritt("Welche Einheit passt hier?", [satz(j)], "Geht es um eine Kraft oder um eine Energie?", `${j.vor} ${j.einheit} ${j.nach} Es geht um eine Energie.`),
      ],
      context: `kraft-oder-energie 2 ${n.vor.slice(0, 12)} ${j.vor.slice(0, 12)}`,
    };
  }
  const R = "Ja, der Satz ist richtig.", K = "Nein, gemeint ist eine Kraft.", E = "Nein, gemeint ist Energie.";
  const grund = "Hat das, was gemeint ist, eine Richtung und wirkt zwischen zwei Körpern? Oder steckt es in einem Körper und kann gespeichert werden?";
  const zwei = sample(rng, KE_SAETZE, 2);
  return {
    intro: [{ t: "text", parts: ["Prüfe die Sätze: Ist jeweils das richtige Wort benutzt?"] }],
    steps: zwei.map((s) => {
      const richtig = s.ok ? R : s.gemeint === "Kraft" ? K : E;
      return schritt(`„${s.satz}“ Ist der Satz physikalisch richtig?`, [wahl(rng, richtig, [R, K, E].filter((x) => x !== richtig).map((x) => FALSCH(x, grund)))], "Was ist in dem Satz gemeint: etwas mit Richtung, das zwischen zwei Körpern wirkt, oder etwas, das gespeichert und umgewandelt wird?", s.erkl);
    }),
    context: `kraft-oder-energie 3 ${zwei.map((s) => s.satz.slice(0, 20)).join("|")}`,
  };
}

function kraftEnergieAenderung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Eine Kraft wirkt: Welche Energie nimmt dabei zu? (nur Vorgänge, bei denen eine Kraft die Energie ändert)
    const alleNamen = ["Spannenergie", "Höhenenergie", "thermische Energie", "Bewegungsenergie"];
    const gewaehlteNamen = sample(rng, alleNamen, 4);
    const nameZuIndex = Object.fromEntries(gewaehlteNamen.map((n, i) => [n, i]));
    const alleKarten = [
      { text: "Eine Feder wird gespannt.", energie: "Spannenergie" },
      { text: "Ein Gummiband wird gedehnt.", energie: "Spannenergie" },
      { text: "Eine Feder wird zusammengedrückt.", energie: "Spannenergie" },
      { text: "Eine Kiste wird auf ein Regal gehoben.", energie: "Höhenenergie" },
      { text: "Ein Kran zieht eine Last nach oben.", energie: "Höhenenergie" },
      { text: "Ein Kind trägt seinen Ranzen die Treppe hinauf.", energie: "Höhenenergie" },
      { text: "Ein Schlitten wird auf ebenem Eis angeschoben.", energie: "Bewegungsenergie" },
      { text: "Ein Radfahrer tritt auf ebener Straße kräftig an.", energie: "Bewegungsenergie" },
      { text: "Eine Hand stößt einen ruhenden Ball weg.", energie: "Bewegungsenergie" },
      { text: "Ein Fahrrad wird mit der Bremse gestoppt.", energie: "thermische Energie" },
      { text: "Zwei Hände werden kräftig aneinander gerieben.", energie: "thermische Energie" },
      { text: "Ein Skater bremst mit dem Gummistopper.", energie: "thermische Energie" },
    ];
    const gefiltert = alleKarten.filter((k) => nameZuIndex[k.energie] !== undefined).map((k) => ({ text: k.text, korb: nameZuIndex[k.energie]! }));
    const k = koerbe(rng, gewaehlteNamen, gefiltert, 8, Object.fromEntries(gefiltert.map((x) => [x.text, "Was ändert die Kraft hier: die Form, die Höhe, die Geschwindigkeit, oder wird etwas warm?"])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Bei jedem Vorgang wirkt eine Kraft. Welche Energie nimmt dabei zu?"] }],
      steps: [schritt("Ziehe jeden Vorgang in die passende Kategorie.", [k], "Was ändert die Kraft: die Form, die Höhe, die Geschwindigkeit, oder wird etwas warm?", "Spannen und Dehnen: Spannenergie. Anheben: Höhenenergie. Schneller machen: Bewegungsenergie. Bremsen und Reiben: thermische Energie.", { keyInstruction: "Ziehe jeden Vorgang in den passenden Korb." })],
      context: `kraft-energie-aenderung 1 ${gewaehlteNamen.join(",")}|${k.left.join("|")}`,
    };
  }
  if (level === 2) {
    const art = pick(rng, ["heben", "bremsen", "spannen", "beschleunigen", "fallen", "katapult"] as const);
    let vorher: Record<string, number>;
    let nachher: Record<string, number>;
    let accounts: KontoId[];
    let text: string;
    let richtig: string;
    let falsch: [string, string];
    let erklaerung: string;
    if (art === "heben") {
      const h = pick(rng, [1, 2, 3, 4]);
      const plus = pick(rng, [2, 3, 4, 5]);
      vorher = { H: h, B: 0, T: 0 };
      nachher = { H: h + plus, B: 0, T: 0 };
      accounts = ["H", "B", "T"];
      text = pick(rng, [
        "Ein Kran hebt eine Last langsam nach oben.",
        "Ein Bauarbeiter zieht einen Eimer mit Mörtel nach oben.",
        "Ein Aufzug transportiert Fahrgäste in den oberen Stock.",
        "Eine Person trägt eine Kiste über die Treppe hinauf.",
      ]);
      richtig = "Die Höhenenergie.";
      falsch = ["Die thermische Energie.", "Die Bewegungsenergie."];
      erklaerung = "Beim Anheben nimmt die Höhenenergie zu.";
    } else if (art === "bremsen") {
      const b = pick(rng, [4, 6, 8, 10]);
      vorher = { H: 0, B: b, T: 0 };
      nachher = { H: 0, B: 0, T: b };
      accounts = ["H", "B", "T"];
      text = pick(rng, [
        "Ein Fahrrad wird mit den Bremsen zum Stillstand gebracht.",
        "Ein Auto bremst an einer roten Ampel ab.",
        "Ein Schlitten rutscht auf ein trockenes Straßenstück und stoppt.",
        "Ein Skater bremst seinen Schwung mit dem Gummistopper ab.",
      ]);
      richtig = "Die thermische Energie.";
      falsch = ["Die Höhenenergie.", "Die Bewegungsenergie."];
      erklaerung = "Beim Bremsen wandeln Reibungskräfte Bewegungsenergie in thermische Energie um.";
    } else if (art === "spannen") {
      const s = pick(rng, [2, 4, 6, 8]);
      vorher = { H: 0, S: 0, T: 0 };
      nachher = { H: 0, S: s, T: 0 };
      accounts = ["H", "S", "T"];
      text = pick(rng, [
        "Eine Schraubenfeder wird langsam zusammengedrückt.",
        "Eine Schützin spannt die Sehne eines Sportbogens.",
        "Ein Gummiseil wird mit den Armen auseinandergezogen.",
        "Das Sprungtuch eines Trampolins wird nach unten eingedrückt.",
      ]);
      richtig = "Die Spannenergie.";
      falsch = ["Die Höhenenergie.", "Die thermische Energie."];
      erklaerung = "Beim Spannen wird Spannenergie aufgebaut.";
    } else if (art === "beschleunigen") {
      const b = pick(rng, [2, 4, 6, 8]);
      vorher = { H: 0, B: 0, T: 0 };
      nachher = { H: 0, B: b, T: 0 };
      accounts = ["H", "B", "T"];
      text = pick(rng, [
        "Ein Radler tritt kräftig in die Pedale und beschleunigt auf ebener Bahn.",
        "Ein Elektroauto startet zügig aus dem Stand an.",
        "Ein Läufer sprintet aus dem Startblock los.",
        "Ein Ruderboot nimmt nach kräftigen Zügen Fahrt auf.",
      ]);
      richtig = "Die Bewegungsenergie.";
      falsch = ["Die Höhenenergie.", "Die thermische Energie."];
      erklaerung = "Die Antriebskraft beschleunigt den Körper und baut Bewegungsenergie auf.";
    } else if (art === "fallen") {
      const h = pick(rng, [3, 5, 7, 9]);
      vorher = { H: h, B: 0, T: 0 };
      nachher = { H: 0, B: h, T: 0 };
      accounts = ["H", "B", "T"];
      text = pick(rng, [
        "Ein Ball fällt frei aus dem Fenster nach unten.",
        "Ein Wassertropfen fällt von einer Brücke hinab.",
        "Ein Apfel löst sich vom Ast und fällt zur Erde.",
        "Ein Skater rollt reibungsfrei die Halfpipe hinab.",
      ]);
      richtig = "Die Bewegungsenergie.";
      falsch = ["Die Höhenenergie.", "Die thermische Energie."];
      erklaerung = "Beim Fallen wird Höhenenergie in Bewegungsenergie umgewandelt.";
    } else {
      const s = pick(rng, [3, 5, 7]);
      vorher = { B: 0, S: s, T: 0 };
      nachher = { B: s, S: 0, T: 0 };
      accounts = ["B", "S", "T"];
      text = pick(rng, [
        "Eine gespannte Feder wird losgelassen und schießt eine Kugel weg.",
        "Ein gespannter Bogen schnellt vor und treibt einen Pfeil an.",
        "Ein Flipperhebel schnappt zu und schlägt die Stahlkugel an.",
        "Eine Spielzeugpistole löst ihre gespannte Feder aus und schießt einen Schaumstoffpfeil ab.",
      ]);
      richtig = "Die Bewegungsenergie.";
      falsch = ["Die Spannenergie.", "Die thermische Energie."];
      erklaerung = "Die Spannenergie wird vollständig in Bewegungsenergie des Geschosses umgewandelt.";
    }
    const konten = {
      t: "konten",
      scale: 10,
      accounts,
      sum: true,
      stellen: [
        { label: "vorher", values: vorher },
        { label: "nachher", values: nachher },
      ],
    } as unknown as Content;
    return {
      intro: [{ t: "text", parts: [text, "Die Konten zeigen die Energie vorher und nachher."] }, konten],
      steps: [schritt("Welche Energieart hat zugenommen?", [wahl(rng, richtig, falsch.map((f) => FALSCH(f, "Vergleiche die Säulen vorher und nachher. Welche Säule ist gewachsen?")))], "Vergleiche die Säulen vorher und nachher.", `${erklaerung} Welche Säule ist gewachsen?`)],
      context: `kraft-energie-aenderung 2 ${art} ${text.slice(0, 15)} ${JSON.stringify(nachher)}`,
    };
  }
  // Stufe 3 (Katalog): Bremsen mit thermischer Energie
  const pool: Frage[] = [
    { frage: "Ein Fahrrad wird bis zum Stillstand gebremst. Was passiert mit seiner Bewegungsenergie?", richtig: "Sie wird zu thermischer Energie.", falsch: [FALSCH("Sie verschwindet beim Bremsen.", "Energie verschwindet nie. Was wird an Bremse und Reifen warm?"), FALSCH("Sie wird zu Höhenenergie.", "Das Fahrrad bleibt auf derselben Höhe. Was wird beim Bremsen warm?")], hint: "Fasse nach dem Bremsen die Bremse an. Was merkst du?", erklaerung: "Die Reibung an der Bremse wandelt Bewegungsenergie in thermische Energie von Bremse, Reifen und Umgebung um." },
    { frage: "Warum werden die Bremsscheiben eines Autos beim Bremsen heiß?", richtig: "Bewegungsenergie wird umgewandelt.", falsch: [FALSCH("Der Motor heizt sie auf.", "Beim Bremsen treibt der Motor nicht an. Welche Energie nimmt beim Bremsen ab?"), FALSCH("Die Luft reibt an ihnen.", "Die Bremsbeläge drücken auf die Scheibe. Welche Energie nimmt beim Bremsen ab?")], hint: "Welche Energie nimmt beim Bremsen ab, und welche zu?", erklaerung: "Die Bremsbeläge reiben an der Scheibe: Bewegungsenergie wird zu thermischer Energie." },
    { frage: "Ein Auto rollt ohne Gas aus und bleibt stehen. Wo ist seine Bewegungsenergie geblieben?", richtig: "In der Umgebung, als thermische Energie.", falsch: [FALSCH("Sie ist ganz aus der Welt.", "Energie verschwindet nie. Was wird beim Ausrollen ein wenig wärmer?"), FALSCH("Im Tank, als chemische Energie.", "Beim Ausrollen wird kein Benzin zurückgewonnen. Was wird ein wenig wärmer?")], hint: "Reifen, Lager und Luft werden ein wenig wärmer. Was bedeutet das für die Energie?", erklaerung: "Reibung und Luftwiderstand wandeln die Bewegungsenergie in thermische Energie der Umgebung um." },
    { frage: "Ein Skater bremst mit dem Gummistopper. Welche Kraft wandelt dabei die Energie um?", richtig: "Die Reibung am Stopper.", falsch: [FALSCH("Die Gewichtskraft des Skaters.", "Die Gewichtskraft zeigt nach unten, der Skater bleibt auf gleicher Höhe. Was wirkt gegen die Bewegung?"), FALSCH("Die Kraft der Beine nach vorn.", "Eine Kraft nach vorn würde ihn schneller machen. Was wirkt gegen die Bewegung?")], hint: "Welche Kraft wirkt entgegen der Bewegung, wo der Stopper den Boden berührt?", erklaerung: "Die Reibungskraft am Stopper bremst den Skater und wandelt Bewegungsenergie in thermische Energie um." },
    { frage: "Ein Auto bremst einmal aus 30 km/h, einmal aus 60 km/h bis zum Stillstand. Wann wird mehr thermische Energie frei?", richtig: "Beim Bremsen aus 60 km/h.", falsch: [FALSCH("Beim Bremsen aus 30 km/h.", "Bei welcher Geschwindigkeit hat das Auto mehr Bewegungsenergie?"), FALSCH("Beide Male gleich viel.", "Die Bewegungsenergie hängt von der Geschwindigkeit ab. Ist sie bei beiden gleich?")], hint: "Wie hängt der Bremsweg von der Energie ab, die umgewandelt werden muss?", erklaerung: "Bei 60 km/h hat das Auto mehr Bewegungsenergie. Beim Bremsen wird sie ganz in thermische Energie umgewandelt." },
    { frage: "Ein Schlitten gleitet im flachen Auslauf aus, bis er steht. Was gilt für die Summe aller Energien?", richtig: "Sie bleibt gleich.", falsch: [FALSCH("Sie nimmt ab.", "Bewegungsenergie wird umgewandelt, nicht vernichtet. Was passiert mit der Summe?"), FALSCH("Sie nimmt zu.", "Es kommt keine Energie von außen dazu. Was passiert mit der Summe?")], hint: "Kann Energie verschwinden oder aus dem Nichts entstehen?", erklaerung: "Die Bewegungsenergie wird zu thermischer Energie. Die Summe aller Energien bleibt gleich." },
    { frage: "Was zeigt das Energiekonto eines Fahrrads, das bis zum Stillstand bremst?", richtig: "B nimmt ab, T nimmt zu.", falsch: [FALSCH("B und T nehmen ab.", "Die Summe bleibt gleich. Wenn B abnimmt, was muss dann zunehmen?"), FALSCH("B nimmt ab, H nimmt zu.", "Das Fahrrad bleibt auf derselben Höhe. Was wird beim Bremsen warm?")], hint: "Welche Säule wird kleiner, welche größer? Die Summe bleibt gleich.", erklaerung: "Die Bewegungsenergie (B) nimmt ab, die thermische Energie (T) nimmt um genauso viel zu." },
    { frage: "Ein Fallschirmspringer sinkt gleichmäßig. Seine Höhenenergie nimmt ab, die Bewegungsenergie bleibt gleich. Wohin geht die Energie?", richtig: "In thermische Energie der Luft.", falsch: [FALSCH("In Bewegungsenergie des Springers.", "Er sinkt gleichmäßig, seine Bewegungsenergie bleibt gleich. Wohin geht die Höhenenergie?"), FALSCH("Sie verschwindet einfach.", "Energie verschwindet nie. Was bremst den Springer?")], hint: "Der Luftwiderstand bremst ihn. Was macht diese Kraft mit der Energie?", erklaerung: "Der Luftwiderstand bremst den Springer: Die Höhenenergie wird zu thermischer Energie der Luft." },
  ];
  return poolAufgabe(pool, rng, `kraft-energie-aenderung 3`, "Wähle die richtige Aussage.");
}

/** kraft-energie-saetze (Katalog): Wissenskasten Kraft und Energie. Stufe 1 ein Lückenwort, Stufe 2 zwei Lücken, Stufe 3 Satz vervollständigen */
const KE_WISSEN = [
  { vor: "Eine Kraft wird in", richtig: "Newton", falsch: ["Joule", "Kilogramm", "Watt"], nach: "angegeben." },
  { vor: "Energie wird in", richtig: "Joule", falsch: ["Newton", "Kilogramm", "Watt"], nach: "angegeben." },
  { vor: "Eine Kraft hat einen Betrag, eine Richtung und einen", richtig: "Angriffspunkt", falsch: ["Energiewert", "Speicher", "Wirkungsgrad"], nach: "." },
  { vor: "Kräfte können Körper verformen oder ihre", richtig: "Bewegung", falsch: ["Masse", "Energieart", "Temperatur"], nach: "ändern." },
  { vor: "Beim Bremsen wird Bewegungsenergie in", richtig: "thermische Energie", falsch: ["Höhenenergie", "Spannenergie", "chemische Energie"], nach: "umgewandelt." },
  { vor: "Beim Anheben eines Körpers nimmt seine", richtig: "Höhenenergie", falsch: ["thermische Energie", "Spannenergie", "chemische Energie"], nach: "zu." },
  { vor: "Eine gespannte Feder speichert", richtig: "Spannenergie", falsch: ["Höhenenergie", "chemische Energie", "Kraft"], nach: "." },
  { vor: "Eine Kraft zeichnet man als", richtig: "Pfeil", falsch: ["Säule", "Kreis", "Kästchen"], nach: "." },
  { vor: "Energie stellt man im Energiekonto als", richtig: "Säule", falsch: ["Pfeil", "Kraft", "Strecke"], nach: "dar." },
  { vor: "Kräfte sind die Ursache dafür, dass sich", richtig: "Energien", falsch: ["Einheiten", "Massen", "Namen"], nach: "ändern." },
  { vor: "Eine Kraft misst man mit dem", richtig: "Kraftmesser", falsch: ["Thermometer", "Energiekonto", "Messbecher"], nach: "." },
  { vor: "Beim Spannen einer Feder nimmt ihre", richtig: "Spannenergie", falsch: ["Höhenenergie", "Masse", "thermische Energie"], nach: "zu." },
  { vor: "Wird ein Körper schneller, nimmt seine", richtig: "Bewegungsenergie", falsch: ["Höhenenergie", "Spannenergie", "Masse"], nach: "zu." },
  { vor: "Energie kann weder verschwinden noch aus dem Nichts", richtig: "entstehen", falsch: ["wirken", "zeigen", "ziehen"], nach: "." },
  { vor: "Eine Kraft wirkt immer zwischen zwei", richtig: "Körpern", falsch: ["Energien", "Einheiten", "Konten"], nach: "." },
  { vor: "Die Länge des Kraftpfeils zeigt den", richtig: "Betrag", falsch: ["Energiewert", "Angriffspunkt", "Speicher"], nach: "der Kraft." },
  { vor: "Energie kann gespeichert, umgewandelt und", richtig: "übertragen", falsch: ["gezeichnet", "gezogen", "verformt"], nach: "werden." },
  { vor: "Eine Kraft kann einen Körper schneller, langsamer oder in eine andere", richtig: "Richtung", falsch: ["Energieart", "Einheit", "Masse"], nach: "bringen." },
  { vor: "Beim Reiben der Hände nimmt ihre", richtig: "thermische Energie", falsch: ["Höhenenergie", "Spannenergie", "Bewegungsenergie"], nach: "zu." },
  { vor: "In einem Akku ist", richtig: "chemische Energie", falsch: ["Kraft", "Höhenenergie", "Spannenergie"], nach: "gespeichert." },
];
const KE_ENDEN: Frage[] = [
  { frage: "Eine Kraft erkennt man daran, dass sie …", richtig: "einen Körper verformt oder seine Bewegung ändert.", falsch: [FALSCH("in einem Körper gespeichert ist und abgegeben wird.", "Gespeichert wird Energie. Woran sieht man, dass eine Kraft wirkt?"), FALSCH("sich in eine andere Energieart umwandeln lässt.", "Umgewandelt wird Energie. Woran sieht man, dass eine Kraft wirkt?")], hint: "Woran sieht man, dass eine Kraft wirkt?", erklaerung: "Eine Kraft erkennt man an ihrer Wirkung: Verformung oder Änderung der Bewegung." },
  { frage: "Energie unterscheidet sich von Kraft, weil Energie …", richtig: "gespeichert und umgewandelt werden kann.", falsch: [FALSCH("eine Richtung und einen Angriffspunkt hat.", "Das gilt für die Kraft. Was kann man nur mit Energie machen?"), FALSCH("immer als Pfeil gezeichnet wird.", "Pfeile zeichnet man für Kräfte. Was kann man nur mit Energie machen?")], hint: "Was kann man mit Energie machen, aber nicht mit einer Kraft?", erklaerung: "Energie kann gespeichert, umgewandelt und übertragen werden. Eine Kraft wirkt zwischen zwei Körpern." },
  { frage: "Wenn eine Kraft eine Feder spannt, dann …", richtig: "nimmt die Spannenergie der Feder zu.", falsch: [FALSCH("wird Kraft in der Feder gespeichert.", "Gespeichert wird Energie. Welche Energieart nimmt beim Spannen zu?"), FALSCH("nimmt die Bewegungsenergie der Feder zu.", "Die Feder wird nicht schneller. Welche Energieart nimmt beim Spannen zu?")], hint: "Welche Energieart steckt in einer gespannten Feder?", erklaerung: "Die Kraft spannt die Feder, dabei nimmt ihre Spannenergie zu." },
  { frage: "Ein Körper wird angehoben. Dabei gilt: …", richtig: "Eine Kraft wirkt, die Höhenenergie nimmt zu.", falsch: [FALSCH("Die Kraft wird im angehobenen Körper gespeichert.", "Gespeichert wird Energie, nicht die Kraft. Welche Energieart nimmt zu?"), FALSCH("Die Höhenenergie wirkt als Kraft nach oben.", "Energie hat keine Richtung. Was wirkt nach oben?")], hint: "Was wirkt beim Anheben nach oben? Welche Energie nimmt dabei zu?", erklaerung: "Die Hand wirkt mit einer Kraft nach oben. Dadurch nimmt die Höhenenergie des Körpers zu." },
  { frage: "Beim Bremsen eines Fahrrads gilt: …", richtig: "Eine Kraft bremst, B wird zu T.", falsch: [FALSCH("Die Bewegungsenergie bremst das Rad.", "Energie bremst nicht. Was wirkt gegen die Bewegung?"), FALSCH("Die Bremse vernichtet Energie.", "Energie verschwindet nie. Was wird beim Bremsen warm?")], hint: "Was wirkt gegen die Bewegung, und was passiert mit der Energie?", erklaerung: "Die Reibungskraft der Bremse wirkt gegen die Bewegung. Bewegungsenergie (B) wird zu thermischer Energie (T)." },
  { frage: "Die Einheit Newton gehört …", richtig: "zur Kraft.", falsch: [FALSCH("zur Energie.", "Energie gibt man in Joule an. Welche Größe misst der Kraftmesser?"), FALSCH("zur Masse.", "Masse gibt man in Kilogramm an. Welche Größe misst der Kraftmesser?")], hint: "Welche Einheit zeigt ein Kraftmesser?", erklaerung: "Newton ist die Einheit der Kraft, Joule die der Energie." },
  { frage: "Ein Akku ist leer. Richtig gesagt heißt das: …", richtig: "Er hat kaum noch Energie.", falsch: [FALSCH("Er hat keine Kraft mehr.", "Im Akku steckt etwas, das gespeichert ist. Ist das eine Kraft?"), FALSCH("Er hat keine Masse mehr.", "Die Masse des Akkus ändert sich kaum. Was steckt im Akku?")], hint: "Was ist in einem Akku gespeichert?", erklaerung: "Im Akku ist Energie gespeichert. Leer heißt: Er hat kaum noch davon." },
  { frage: "Wenn sich die Bewegung eines Körpers ändert, dann …", richtig: "wirkt eine Kraft auf ihn.", falsch: [FALSCH("verschwindet seine Energie.", "Energie verschwindet nie. Was ist die Ursache für eine Änderung der Bewegung?"), FALSCH("ändert sich seine Masse.", "Die Masse bleibt gleich. Was ist die Ursache für eine Änderung der Bewegung?")], hint: "Was ist die Ursache dafür, dass sich eine Bewegung ändert?", erklaerung: "Eine Änderung der Bewegung hat immer eine Kraft als Ursache." },
];

function kraftEnergieSaetze(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const a = poolAufgabe(KE_ENDEN, rng, "kraft-energie-saetze 3");
    return { ...a, intro: [{ t: "text", parts: ["Vervollständige die Sätze aus dem Wissenskasten."] }] };
  }
  const gewaehlt = sample(rng, KE_WISSEN, level === 1 ? 1 : 2);
  return {
    intro: [{ t: "text", parts: [level === 1 ? "Ergänze den Satz aus dem Wissenskasten." : "Ergänze die Sätze aus dem Wissenskasten."] }],
    steps: gewaehlt.map((f) => schritt("Ergänze die Lücke.", [luecke(f.vor, f.richtig, f.falsch, /^[.,]/.test(f.nach) ? f.nach : ` ${f.nach}`, rng)], "Geht es um eine Kraft oder um eine Energie? Welches Wort passt dann?", `${f.vor} ${f.richtig} ${f.nach}`.replace(" .", "."))),
    context: `kraft-energie-saetze ${level} ${gewaehlt.map((f) => f.richtig).join("")}`,
  };
}


export const phy8KraftBlocks: BlockDef[] = [
  block("kraft-wirkung", kraftWirkung),
  block("kraft-newton", kraftNewton),
  block("kraft-kraftmesser", kraftKraftmesser, { 1: "none", 2: "none", 3: "none" }),
  block("feder-proportional", federProportional),
  block("feder-diagramm", federDiagramm, WTR),
  block("feder-hooke-rechnen", federHooke, WTR),
  block("feder-gueltigkeit", federGueltigkeit),
  block("masse-einheit", masseEinheit),
  block("masse-schaetzen", masseSchaetzen),
  block("masse-waage-kraftmesser", masseWaageKraftmesser),
  block("masse-dreisatz", masseDreisatz, WTR),
  block("kraft-bewegungsaenderung", kraftBewegungsaenderung),
  block("kraft-pfeil-lesen", kraftPfeilLesen),
  block("kraft-pfeil-zeichnen", kraftPfeilZeichnen),
  block("kraft-angriffspunkt", kraftAngriffspunkt),
  block("kraft-sprache-grafik", kraftSpracheGrafik),
  block("traegheit-erkennen", traegheitErkennen),
  block("traegheit-masse", traegheitMasse),
  block("traegheit-fehlvorstellung", traegheitFehlvorstellung),
  block("traegheit-sicherheit", traegheitSicherheit),
  block("gewicht-masse-unterschied", gewichtMasseUnterschied),
  block("gewicht-rechnen", gewichtRechnen, WTR),
  block("gewicht-umstellen", gewichtUmstellen, WTR),
  block("gewicht-diagramm", gewichtDiagramm, WTR),
  block("kombi-gleiche-richtung", kombiGleicheRichtung, WTR),
  block("kombi-ersatzkraft-zeichnen", kombiErsatzkraftZeichnen),
  block("kombi-ersatzkraft-ablesen", kombiErsatzkraftAblesen, WTR),
  block("kombi-gleichgewicht", kombiGleichgewicht),
  block("wechsel-paar-erkennen", wechselPaarErkennen),
  block("wechsel-oder-gleichgewicht", wechselOderGleichgewicht),
  block("wechsel-fehlvorstellung", wechselFehlvorstellung),
  block("wechsel-alltag", wechselAlltag),
  block("kraft-oder-energie", kraftOderEnergie),
  block("kraft-energie-aenderung", kraftEnergieAenderung),
  block("kraft-energie-saetze", kraftEnergieSaetze),
];