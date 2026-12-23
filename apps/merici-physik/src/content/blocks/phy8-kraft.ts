// Physik Jahrgang 8, Kapitel 3 „Masse und Kraft“ nach KATALOG-JG07-08.md.
// Die Zahlen rechnen die Formate (ggfra, steigungFlaeche, rechenformate), nicht der Generator.
// Hausbegriffe: „Höhenenergie“, „thermische Energie“; g = 9,81 N/kg, bei Kopfrechnung „g = 10 N/kg“ in der Aufgabe.
import type { BlockDef, Content, KraftGap, KraftSzene, Level, Pt, Rng, SkalaGeraet, Step } from "../types";
import { KONTEN, type KontenWerte, type KontoId } from "../physik/konten";
import { einheitUmrechnen, schaetzen, zehnerpotenzVorsatz } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { selectGap, zahlGap, zuordnen } from "../physik/formatkit";
import { koerbe, ordnenGemischt } from "./phy5-kit";
import { between, block, deutsch, F, G, groesseFeld, pick, poolAufgabe, rechne, sample, schritt, shuffled, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
const FALSCH = (text: string, grund: string) => ({ text, grund, gleichung: text });

/** „zur Kraft“, „zum Weg“: Genus der physikalischen Größen in Rückmeldungen */
const FEMININ = new Set(["Kraft", "Energie", "Masse", "Leistung", "Zeit", "Spannung", "Energiestromstärke", "Stromstärke", "Dehnung", "Geschwindigkeit", "Temperatur"]);
const zuGroesse = (name: string) => (FEMININ.has(name) ? "zur" : "zum");

/** Zahl mit Einheit im Formelsatz: Brüche wie N/cm setzt die App als Bruch */
const mit = (w: number, einheit: string) => `$${deutsch(w).replace(",", "{,}")}\\,\\mathsf{${einheit}}$`;

// ---------------------------------------------------------------------------
// 3.1 Wir erkennen Kräfte, hookesches Gesetz

// stufe 1: deutliche Beispiele, stufe 2: die Wirkung muss man aus der Beobachtung erschließen
const WIRKUNGEN = [
  { stufe: 1, text: "Ein Knetkloß wird in der Faust gedrückt.", art: "verformt" },
  { stufe: 1, text: "Ein Gummiband wird zwischen zwei Fingern gezogen.", art: "verformt" },
  { stufe: 1, text: "Eine Sprungfeder wird von oben belastet.", art: "verformt" },
  { stufe: 1, text: "Ein Schwamm wird ausgewrungen.", art: "verformt" },
  { stufe: 1, text: "Die Ampel wird grün, das Auto fährt los.", art: "schneller" },
  { stufe: 1, text: "Ein Skater stößt sich vom Boden ab.", art: "schneller" },
  { stufe: 1, text: "Ein Sprinter verlässt den Startblock.", art: "schneller" },
  { stufe: 1, text: "Ein Kind gibt der Schaukel aus der Ruhe einen Schubs.", art: "schneller" },
  { stufe: 1, text: "Ein Torwart fängt den Ball.", art: "langsamer" },
  { stufe: 1, text: "Ein Auto kommt an der roten Ampel zum Stehen.", art: "langsamer" },
  { stufe: 1, text: "Eine Murmel rollt in tiefen Sand.", art: "langsamer" },
  { stufe: 1, text: "Ein Fahrstuhl kommt im Erdgeschoss an.", art: "langsamer" },
  { stufe: 1, text: "Ein Radfahrer biegt in eine Querstraße ab.", art: "richtung" },
  { stufe: 1, text: "Ein Auto fährt durch eine Kurve.", art: "richtung" },
  { stufe: 1, text: "Eine Billardkugel prallt schräg an der Bande ab.", art: "richtung" },
  { stufe: 1, text: "Ein Boot wird von der Seite abgetrieben.", art: "richtung" },
  { stufe: 2, text: "Nach dem Tritt hat die Dose eine Delle.", art: "verformt" },
  { stufe: 2, text: "Im Sitzkissen ist danach eine Kuhle.", art: "verformt" },
  { stufe: 2, text: "Das Trampolintuch hängt unter dem Kind durch.", art: "verformt" },
  { stufe: 2, text: "Die Tachonadel eines Mopeds steigt.", art: "schneller" },
  { stufe: 2, text: "Auf Fotos im Sekundentakt liegt ein Wagen immer weiter vom letzten Bild entfernt.", art: "schneller" },
  { stufe: 2, text: "Ein fallender Apfel schafft in jeder Zehntelsekunde ein längeres Stück.", art: "schneller" },
  { stufe: 2, text: "Die Tachonadel am Fahrrad sinkt.", art: "langsamer" },
  { stufe: 2, text: "Auf Fotos im Sekundentakt rückt ein Ball immer dichter an das letzte Bild.", art: "langsamer" },
  { stufe: 2, text: "Ein Schlitten braucht für jeden Meter mehr Zeit als für den vorigen.", art: "langsamer" },
  { stufe: 2, text: "Die Reifenspur im Schnee macht einen Bogen.", art: "richtung" },
  { stufe: 2, text: "Neben einem Magneten wird die Spur einer Stahlkugel krumm.", art: "richtung" },
  { stufe: 2, text: "Ein Kompass im Zug zeigt: Die Spitze des Zuges weist erst nach Norden, später nach Osten.", art: "richtung" },
] as const;
const WIRKUNGSNAMEN = ["verformt", "schneller", "langsamer", "richtung"];
const WIRKUNG_TEXT: Record<string, string> = {
  verformt: "Der Körper wird verformt.",
  schneller: "Die Bewegung wird schneller.",
  langsamer: "Die Bewegung wird langsamer.",
  richtung: "Die Bewegungsrichtung ändert sich.",
};

/** Stufe 3 (Katalog): Ruhe trotz Kräften, gemischt mit Fällen ohne Gleichgewicht */
const WIRKUNG_GLEICHGEWICHT: Frage[] = [
  { frage: "Ein Buch liegt auf dem Tisch und bleibt liegen. Warum?", richtig: "Der Tisch drückt so stark nach oben, wie die Erde nach unten zieht.", falsch: [FALSCH("Gewichtskraft und Reibung am Tisch heben sich auf.", "In welche Richtung zeigt die Gewichtskraft, in welche könnte Reibung zeigen?"), FALSCH("Auf ein ruhendes Buch wirkt gar keine Kraft, deshalb bleibt es liegen.", "Die Erde zieht auch am ruhenden Buch. Warum fällt es trotzdem nicht?")], hint: "Welche Kräfte wirken auf das Buch, und in welche Richtungen zeigen sie?", erklaerung: "Zwei gleich große, entgegengesetzte Kräfte wirken am Buch: Es ändert seine Bewegung nicht." },
  { frage: "Eine Lampe hängt ruhig an einem Kabel. Welche Erklärung passt?", richtig: "Das Kabel zieht so stark nach oben, wie die Erde nach unten zieht.", falsch: [FALSCH("Gewichtskraft und Luftwiderstand heben sich auf und halten die Lampe.", "Luftwiderstand gibt es nur bei Bewegung durch die Luft. Was hält die Lampe?"), FALSCH("Ein Kabel hängt nur herum, es kann keine Kraft auf die Lampe ausüben.", "Was passiert, wenn du das Kabel durchschneidest?")], hint: "Welche Kraft zieht nach unten, welche nach oben?", erklaerung: "Zugkraft des Kabels und Gewichtskraft sind gleich groß und entgegengesetzt." },
  { frage: "Ein Magnet hängt an der Kühlschranktür und rutscht nicht ab. Was verhindert das Rutschen?", richtig: "Die Reibung an der Tür hält so stark nach oben, wie die Erde zieht.", falsch: [FALSCH("Magnetkraft und Gewichtskraft heben sich auf.", "Die Magnetkraft zeigt zur Tür hin, die Gewichtskraft nach unten. Können sich zwei Kräfte mit verschiedenen Richtungen so aufheben?"), FALSCH("Auf einen Magneten, der haftet, wirkt gar keine Gewichtskraft mehr.", "Hat der Magnet eine Masse? Was folgt daraus?")], hint: "In welche Richtung zeigt die Gewichtskraft, in welche die Magnetkraft?", erklaerung: "Der Magnet drückt sich an die Tür. Dort entsteht Reibung, die der Gewichtskraft entgegen wirkt." },
  { frage: "Beim Tauziehen ziehen beide Mannschaften kräftig, die Seilmitte bleibt stehen. Warum?", richtig: "Beide ziehen gleich stark in Gegenrichtungen.", falsch: [FALSCH("Zugkraft und Gewichtskraft heben sich am Seil auf.", "Die Gewichtskraft zeigt nach unten. Wohin ziehen die Mannschaften?"), FALSCH("Ein gespanntes Seil kann sich nicht bewegen.", "Was passiert, wenn eine Mannschaft loslässt?")], hint: "Vergleiche die beiden Zugkräfte.", erklaerung: "Gleich große, entgegengesetzte Zugkräfte heben sich auf." },
  { frage: "Ein Kind schiebt kräftig gegen einen Schrank, er rührt sich nicht. Warum?", richtig: "Die Reibung am Boden ist so groß wie die Schubkraft.", falsch: [FALSCH("Schubkraft und Gewichtskraft heben sich auf.", "Die Gewichtskraft zeigt nach unten, das Kind schiebt zur Seite. Was wirkt dem Schieben entgegen?"), FALSCH("Schieben ist erst eine Kraft, wenn sich etwas bewegt.", "Das Kind strengt sich an. Drückt es den Schrank, auch wenn er stehen bleibt?")], hint: "Was wirkt dem Schieben entgegen?", erklaerung: "Die Reibung wirkt genauso stark gegen die Schubkraft." },
  { frage: "Eine Boje schwimmt ruhig auf dem Wasser. Welche Erklärung passt?", richtig: "Der Auftrieb drückt so stark hoch, wie die Erde zieht.", falsch: [FALSCH("Gewichtskraft und Wasserwiderstand heben sich auf.", "Wasserwiderstand gibt es nur bei Bewegung. Was trägt die Boje?"), FALSCH("Im Wasser hat die Boje gar keine Gewichtskraft mehr.", "Die Erde zieht auch im Wasser. Was hält dagegen?")], hint: "Was drückt von unten gegen die Boje?", erklaerung: "Auftrieb und Gewichtskraft heben sich auf." },
  { frage: "Das Kabel einer Lampe reißt, die Lampe fällt. Warum?", richtig: "Nichts hält der Gewichtskraft mehr entgegen.", falsch: [FALSCH("Zugkraft und Gewichtskraft heben sich auf.", "Wenn sich zwei Kräfte aufheben, ändert sich die Bewegung nicht. Was ändert sich hier?"), FALSCH("Erst beim Fallen beginnt die Erde zu ziehen.", "Hing die Lampe vorher ohne Gewichtskraft?")], hint: "Welche Kraft ist weggefallen?", erklaerung: "Ohne die Zugkraft bleibt die Gewichtskraft übrig und beschleunigt die Lampe." },
  { frage: "Beim Tauziehen rutscht die Seilmitte nach links. Was folgt?", richtig: "Nach links wird stärker gezogen als nach rechts.", falsch: [FALSCH("Die beiden Zugkräfte heben sich trotzdem genau auf.", "Die Seilmitte setzt sich in Bewegung. Passt das zu gleich großen Kräften?"), FALSCH("Rechts zieht überhaupt niemand mehr am Seil.", "Auch wenn rechts gezogen wird, kann sich das Seil nach links bewegen. Wann?")], hint: "Vergleiche die beiden Zugkräfte.", erklaerung: "Die stärkere Kraft bestimmt die Richtung der Bewegung." },
  { frage: "Du lässt einen Korken unter Wasser los, er steigt nach oben. Warum?", richtig: "Der Auftrieb ist größer als die Gewichtskraft.", falsch: [FALSCH("Auftrieb und Gewichtskraft heben sich auf.", "Der Korken setzt sich in Bewegung. Passt das zu gleich großen Kräften?"), FALSCH("Auf den Korken wirkt im Wasser keine Gewichtskraft.", "Hat der Korken eine Masse?")], hint: "Der Korken setzt sich nach oben in Bewegung. Welche Kraft muss größer sein?", erklaerung: "Die größere Kraft, der Auftrieb, beschleunigt den Korken nach oben." },
  { frage: "Du schiebst stärker, und der Schrank setzt sich in Bewegung. Was folgt?", richtig: "Die Schubkraft ist jetzt größer als die Reibung.", falsch: [FALSCH("Schubkraft und Reibung heben sich weiter genau auf.", "Der Schrank setzt sich in Bewegung. Passt das zu gleich großen Kräften?"), FALSCH("Die Reibung wirkt jetzt in Schubrichtung.", "In welche Richtung wirkt Reibung beim Schieben?")], hint: "Der Schrank beginnt sich zu bewegen. Was ist mit den Kräften passiert?", erklaerung: "Die Schubkraft überwiegt, der Schrank wird beschleunigt." },
];

function kraftWirkung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = WIRKUNGSNAMEN.map((art) => pick(rng, WIRKUNGEN.filter((p) => p.stufe === 1 && p.art === art)));
    return {
      intro: [{ t: "text", parts: ["An einem Körper wirkt eine Kraft. Du siehst nur die Wirkung."] }],
      steps: [schritt("Verbinde jedes Beispiel mit seiner Wirkung.", [zuordnen(rng, paare.map((p) => ({ links: p.text, rechts: WIRKUNG_TEXT[p.art]!, grund: `„${p.text}“ zeigt eine andere Wirkung. Frage dich, was sich an Bewegung oder Form ändert.` })))], "Frage dich: Was ändert sich an der Bewegung oder an der Form?", paare.map((p) => `${p.text} → ${WIRKUNG_TEXT[p.art]}`).join("; "))],
      context: `kraft-wirkung 1 ${paare.map((p) => p.text.slice(0, 12)).join("")}`,
    };
  }
  if (level === 2) {
    const vorrat = WIRKUNGEN.filter((p) => p.stufe === 2);
    const k = koerbe(rng, WIRKUNGSNAMEN.map((n) => WIRKUNG_TEXT[n]!), vorrat.map((p) => ({ text: p.text, korb: WIRKUNGSNAMEN.indexOf(p.art) })), 6);
    return {
      intro: [{ t: "text", parts: ["Die Kraft selbst sieht man nicht, nur das, was man danach beobachtet."] }],
      steps: [schritt("Ziehe jedes Beispiel in die passende Kategorie.", [k], "Überlege zuerst, was sich am Körper ändert: die Form, die Schnelligkeit oder die Richtung.", "Verformen, Beschleunigen, Abbremsen und Umlenken sind Wirkungen einer Kraft.", { keyInstruction: "Ziehe jedes Beispiel in den passenden Korb." })],
      context: `kraft-wirkung 2 ${k.left.join("|")}`,
    };
  }
  return poolAufgabe(WIRKUNG_GLEICHGEWICHT, rng, "kraft-wirkung 3");
}

const NORMALKRAFT = [
  // bis 10 N
  { name: "Eine Tafel Schokolade", wert: 1 },
  { name: "Ein Hühnerei", wert: 1 },
  { name: "Ein kleiner Apfel", wert: 1 },
  { name: "Ein Handy", wert: 2 },
  { name: "Ein Taschenbuch", wert: 3 },
  { name: "Ein volles Federmäppchen", wert: 3 },
  { name: "Eine Trinkflasche (0,5 l)", wert: 5 },
  { name: "Ein Paar Sportschuhe", wert: 8 },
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
  { name: "Ein Sack Kartoffeln (10 kg)", wert: 100 },
  { name: "Ein voller Wäschekorb", wert: 80 },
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
    const paare = [groessen[0]!, ...sample(rng, groessen.slice(1), 3)];
    return {
      intro: [{ t: "text", parts: ["Jede physikalische Größe hat eine eigene Einheit.", "Ordne die Einheiten den Größen zu."] }],
      steps: [schritt("Verbinde jede Größe mit ihrer Einheit.", [zuordnen(rng, paare.map((g) => ({ links: g.name, rechts: g.einheit, grund: `$${g.einheit}$ gehört zu einer anderen Größe, nicht ${zuGroesse(g.name)} ${g.name}.` })))], "Nimm eine Größe nach der anderen: Welche Einheit kennst du von Messgeräten, Typenschildern oder Verpackungen?", paare.map((g) => `${g.name}: $${g.einheit}$`).join(", "))],
      context: `kraft-newton 1 ${paare.map((g) => g.einheit).join("")}`,
    };
  }
  if (level === 2) {
    const k = koerbe(rng, ["bis 10 N", "über 10 N bis 1000 N", "über 1000 N"], NORMALKRAFT.filter((g) => g.name !== "Eine Tafel Schokolade").map((g) => ({ text: g.name, korb: g.wert <= 10 ? 0 : g.wert <= 300 ? 1 : 2 })), 6,
      Object.fromEntries(NORMALKRAFT.map((g) => [g.name, "Wie viele Tafeln Schokolade (je etwa 1 N) wären ungefähr so schwer? Ein Kilogramm hat etwa 10 N Gewichtskraft."])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Kräfte im Alltag haben ganz verschiedene Größen.", "Eine Tafel Schokolade hat eine Masse von 100 g, ihre Gewichtskraft ist etwa 1 N."] }],
      steps: [schritt("Ordne jedes Beispiel dem richtigen Bereich zu.", [k], "Eine Tafel Schokolade (100 g) hat etwa 1 N Gewichtskraft, ein Kilogramm etwa 10 N, eine Tonne etwa 10 000 N.", "Bis 10 N: kleine Gegenstände. Etwa 100 N: Schulrucksack und Einkaufstasche. Über 1000 N: Auto (etwa 10 000 N), Lkw und Lokomotive (einige 100 000 N).")],
      context: `kraft-newton 2 ${k.left.join("|")}`,
    };
  }
  const fall = pick(rng, NORMALKRAFT.filter((g) => g.wert >= 1 && g.wert <= 300));
  const a = schaetzen({ stufe: 3, frage: `Schätze die Gewichtskraft bei diesem Gegenstand: ${fall.name}.`, wert: fall.wert, einheit: "N", faktor: 3, vergleich: `${fall.name}: Die Gewichtskraft ist etwa ${deutsch(fall.wert)} N.`, bezug: [{ name: "Tafel Schokolade", wert: 1, einheit: "N" }] }, rng);
  return { intro: a.intro, steps: a.steps, context: `kraft-newton 3 ${fall.name}` };
}

interface SkalaEigen { geraet: SkalaGeraet; wert: number; teil: number; einheit: string; symbol: string; name: string; caption?: string }

/** typische Ablesefehler mit eigener Rückmeldung */
function lesefehler(s: SkalaEigen): { value: number; message: string }[] {
  const zahlAbstand = s.teil * 5;
  const unten = Math.floor(s.wert / zahlAbstand + 1e-9) * zahlAbstand;
  const striche = Math.round((s.wert - unten) / s.teil);
  const faelle = [
    { value: s.wert * 10, message: "Prüfe die Stelle des Kommas: Wie weit reicht die Skala?" },
    ...(s.teil === 0.1 ? [] : [{ value: unten + striche * 0.1, message: "Ein kleiner Strich ist hier nicht 0,1 N wert. In wie viele Teile ist der Abstand zwischen zwei Zahlen geteilt?" }]),
    { value: s.wert + zahlAbstand, message: "Schau, bei welcher Zahl du zu zählen beginnst. Sie muss vor der Marke liegen." },
  ];
  return faelle.map((f) => ({ ...f, value: Number(f.value.toPrecision(6)) })).filter((f) => Math.abs(f.value - s.wert) > s.teil * 0.75);
}

const leseFeld = (s: SkalaEigen, units?: string[]): Content => ({ t: "groesse", draw: { gap: "groesse", answer: s.wert, unit: s.einheit, unitMode: "any", absTolerance: Number((s.teil * 0.5 * 1.001).toPrecision(6)), label: `$${s.symbol} =$`, units: units ?? [s.einheit, "N", "kg", "g", "m"], fehler: lesefehler(s) } });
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
      steps: [schritt("Lies die Kraft ab.", [leseFeld(s, ["N", "kg"])], "Wie viel ist ein Teil zwischen zwei Strichen wert? Zähle von der letzten Zahl vor der roten Marke Teil für Teil bis zur Marke.", `Die rote Marke steht bei $${deutsch(s.wert)}$ N.`)],
      context: `kraft-kraftmesser 1 ${s.wert}`,
    };
  }
  if (level === 2) {
    const s = kraftmesserEigen(rng, 10, 0.2, 5);
    return {
      intro: [{ t: "text", parts: ["An einem Kraftmesser hängt ein Wägestück."] }, skalaBild(s)],
      steps: [
        schritt("Wie groß ist ein kleiner Skalenteil?", [{ t: "groesse", draw: { gap: "groesse", answer: s.teil, unit: "N", unitMode: "any", absTolerance: s.teil * 0.011, label: "$1\\,\\mathrm{Teil} =$", units: ["N", "kg"] } }], "In wie viele gleiche Teile ist der Abstand zwischen zwei Zahlen geteilt? Teile den Unterschied der Zahlen durch die Anzahl der Teile.", `Ein kleiner Skalenteil ist $${deutsch(s.teil)}$ N. Die Ablesegenauigkeit ist ein halbes Skalenteil.`),
        schritt("Lies die Kraft ab.", [leseFeld(s, ["N", "kg"])], "Wie viel ist ein Teil zwischen zwei Strichen wert? Zähle von der letzten Zahl vor der roten Marke Teil für Teil bis zur Marke.", `Die rote Marke steht bei $${deutsch(s.wert)}$ N.`),
      ],
      context: `kraft-kraftmesser 2 ${s.wert} ${s.teil}`,
    };
  }
  // Stufe 3: verstellte Nullmarke im Bild ablesen, dann den Messwert berichtigen
  const z = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6]);
  const w = between(rng, 15, 45) / 10;
  const voll: SkalaEigen = { geraet: { art: "kraftmesser", einheit: "N", max: 5, teil: 0.1, zahlenJe: 5, wert: w }, wert: w, teil: 0.1, einheit: "N", symbol: "F_A", name: "Anzeige" };
  const echt = Number((w - z).toFixed(1));
  return {
    intro: [{ t: "text", parts: [`Die Nullmarke eines Kraftmessers ist verstellt: Ohne Wägestück zeigt er schon $${deutsch(z)}$ N an.`] }],
    steps: [
      schritt("Jetzt hängt ein Wägestück daran. Lies die Anzeige ab.", [skalaBild(voll), leseFeld(voll, ["N", "kg"])], "Wie viel ist ein Teil zwischen zwei Strichen wert? Zähle von der letzten Zahl vor der roten Marke Teil für Teil bis zur Marke.", `Die rote Marke steht bei $${deutsch(w)}$ N.`),
      schritt("Wie groß ist die Kraft, die das Wägestück wirklich auf die Feder ausübt?", [groesseFeld(echt, "N", "$F =$", { abs: 0.05, units: ["N", "kg"], fehler: [{ wert: w, frage: "Das ist die Anzeige. Was zeigte das Gerät schon ohne Wägestück?", tag: "Nullfehler vergessen" }, { wert: Number((w + z).toFixed(1)), frage: "Zeigt das Gerät durch die verstellte Nullmarke zu viel oder zu wenig an?", tag: "Nullfehler addiert" }] })],
        "Gehört alles, was der Kraftmesser anzeigt, zum Wägestück?", `Anzeige $${deutsch(w)}$ N, Nullfehler $${deutsch(z)}$ N:\n$F = ${deutsch(w).replace(",", "{,}")}\\,\\mathsf{N} - ${deutsch(z).replace(",", "{,}")}\\,\\mathsf{N} = ${deutsch(echt).replace(",", "{,}")}\\,\\mathsf{N}$`),
    ],
    context: `kraft-kraftmesser 3 ${w} ${z}`,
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
].filter((f) => f.F1 !== f.s1); // F1 = s1 stünde die Lösung in der Frage (8 N → 8 cm)

/** Stufe 1: nur doppelte, dreifache oder vierfache Kraft; s1 nie gleich F1, sonst steht die Lösung in der Frage */
const FEDER_VIELFACHE = [1, 2, 3, 4].flatMap((F1) => [2, 3, 4].flatMap((k) => [0.5, 1.5, 2, 2.5, 3].map((je) => ({ F1, s1: F1 * je, F2: k * F1, s2: k * F1 * je }))));

function federProportional(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, FEDER_VIELFACHE);
    return {
      intro: [{ t: "text", parts: ["Eine Feder wird mit verschiedenen Kräften gedehnt. Die Feder wird nicht überdehnt."] }],
      steps: [schritt(`Ergänze die Dehnung bei $${deutsch(f.F2)}$ N.`, [{ t: "table", head: [["$F$ in $\\mathsf{N}$"], ["$s$ in $\\mathsf{cm}$"]], rows: [[[deutsch(f.F1)], [deutsch(f.s1)]], [[deutsch(f.F2)], [zahlGap(f.s2, { unit: "cm", decimal: true, relTolerance: 0.02 })]]] }], "Wievielmal so groß ist die Kraft in der zweiten Zeile? Was folgt daraus für die Dehnung?", `Kraft und Dehnung sind proportional. Bei $${deutsch(f.F2)}$ N ist die Feder um $${deutsch(f.s2)}$ cm gedehnt.`)],
      context: `feder-proportional 1 ${f.F1} ${f.s1} ${f.F2}`,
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
        schritt("Ergänze die fehlenden Werte in der Tabelle.", [{ t: "table", head: [["$F$ in $\\mathsf{N}$"], ["$s$ in $\\mathsf{cm}$"]], rows: [
          [[deutsch(f.F1)], [deutsch(f.s1)]], [[deutsch(f.F2)], [sGap(f.s2)]], [[deutsch(m1 * f.F1)], [sGap(m1 * f.s1)]], [[fGap(m2 * f.F1)], [deutsch(m2 * f.s1)]],
        ] }], "Die erste Zeile ist vollständig. Wievielmal so groß ist die Kraft oder die Dehnung in den anderen Zeilen?",
          `Kraft und Dehnung sind proportional: ${deutsch(f.F1)} N gehören zu ${deutsch(f.s1)} cm.\nBei ${deutsch(f.F2)} N sind es ${deutsch(f.s2)} cm, bei ${deutsch(m1 * f.F1)} N sind es ${deutsch(m1 * f.s1)} cm, und ${deutsch(m2 * f.s1)} cm gehören zu ${deutsch(m2 * f.F1)} N.`),
      ],
      context: `feder-proportional 2 ${f.F1}${f.F2} ${m1}${m2}`,
    };
  }
  // Stufe 3 (Katalog): an einer Messreihe erkennen, bis wohin die Proportionalität gilt
  const je = pick(rng, [1.5, 2, 2.5, 3, 4]);
  const grenze = pick(rng, [3, 4, 5]);
  const mehr = pick(rng, [1, 1.5, 2]);
  const kraefte = Array.from({ length: grenze + 2 }, (_, n) => n + 1);
  const dehnung = (n: number) => (n <= grenze ? n * je : n * je + mehr * (n - grenze) ** 2 + (n - grenze) * 0.5);
  const weiter = grenze + 2;
  return {
    intro: [{ t: "text", parts: ["Eine Feder wird immer stärker belastet. Die Messwerte stehen in der Tabelle."] }, { t: "table", head: [["$F$ in $\\mathsf{N}$"], ["$s$ in $\\mathsf{cm}$"]], rows: kraefte.map((n) => [[deutsch(n)], [deutsch(dehnung(n))]]) }],
    steps: [
      schritt("Bis zu welcher Kraft sind Dehnung und Kraft proportional?", [groesseFeld(grenze, "N", "$F =$", { abs: 0.1, units: ["N", "cm"], fehler: [{ wert: grenze + 1, frage: "Prüfe diese Zeile: Gehört zu ihr dieselbe Dehnung je Newton wie zur ersten?", tag: "Grenze zu hoch" }, { wert: dehnung(grenze), frage: "Das ist eine Dehnung. Gefragt ist die Kraft.", tag: "Dehnung statt Kraft" }] })],
        "Teile in jeder Zeile die Dehnung durch die Kraft. Ab welcher Zeile ändert sich das Ergebnis?", `Bis $${grenze}$ N gehören zu jedem Newton $${deutsch(je)}$ cm. Danach wächst die Dehnung stärker.`),
      schritt(`Wie groß wäre die Dehnung bei $${weiter}$ N, wenn die Proportionalität weiter gelten würde?`, [groesseFeld(weiter * je, "cm", "$s =$", { rel: 0.01, units: ["cm", "N"], fehler: [{ wert: dehnung(weiter), frage: "Das ist der gemessene Wert. Gefragt ist der Wert, den die ersten Zeilen erwarten lassen.", tag: "Messwert statt Rechnung" }] })],
        "Wie viele Zentimeter gehören in der ersten Zeile zu 1 N?", `$${weiter} \\cdot ${deutsch(je).replace(",", "{,}")}\\,\\mathsf{cm} = ${deutsch(weiter * je).replace(",", "{,}")}\\,\\mathsf{cm}$. Gemessen sind $${deutsch(dehnung(weiter))}$ cm: Die Feder ist überdehnt.`),
    ],
    context: `feder-proportional 3 ${je} ${grenze} ${mehr}`,
  };
}

/** feder-diagramm: Stufe 1 Punkte eintragen und D ablesen, Stufe 2 Ausgleichsgerade und D; Stufe 3 Vergleich zweier Federn im selben Diagramm (Katalog). */
const FEDER_GERADEN: { D: number; x: number }[] = [{ D: 0.5, x: 8 }, { D: 0.75, x: 8 }, { D: 1, x: 6 }, { D: 1.5, x: 4 }, { D: 2, x: 4 }, { D: 2.5, x: 2 }];

function federDiagramm(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const [a, b] = sample(rng, FEDER_GERADEN, 2) as [(typeof FEDER_GERADEN)[number], (typeof FEDER_GERADEN)[number]];
    const koord = {
      t: "coord", xMin: 0, xMax: 9, xStep: 1, xLabelEvery: 1, yMin: 0, yMax: 9, yStep: 1, yLabelEvery: 1,
      xLabel: "$s$ in cm", yLabel: "$F$ in N",
      lines: [{ points: [[0, 0], [a.x, a.D * a.x]], label: "A" }, { points: [[0, 0], [b.x, b.D * b.x]], label: "B", color: "accent" }],
    } as unknown as Content;
    const feld = (g: (typeof FEDER_GERADEN)[number], name: string) => groesseFeld(g.D, "N/cm", `$D_{\\text{${name}}} =$`, { rel: 0.03, units: ["N/cm", "N/m"], fehler: [{ wert: 1 / g.D, frage: "Du hast Dehnung durch Kraft gerechnet. Die Federhärte gibt an, wie viel Kraft man für 1 cm Dehnung braucht.", tag: "Kehrwert" }].filter((f) => f.wert !== g.D) });
    // Übertragung: dieselbe Kraft an beiden Federn (alle Quotienten haben höchstens eine Nachkommastelle)
    const zugKraft = pick(rng, [3, 6, 9, 12, 15]);
    // bei D_A · D_B = 1 (0,5 und 2) ergeben Multiplizieren und Federn vertauschen dieselbe Zahl: dann zählt die vertauschte Feder
    const dehnFeld = (g: (typeof FEDER_GERADEN)[number], andere: (typeof FEDER_GERADEN)[number], name: string) => groesseFeld(zugKraft / g.D, "cm", `$s_{\\text{${name}}} =$`, { rel: 0.02, units: ["cm", "N"], fehler: [
      ...(g.D * andere.D === 1 ? [] : [{ wert: zugKraft * g.D, frage: "Du hast Kraft und Federhärte multipliziert. Wie viele Newton gehören zu jedem Zentimeter?", tag: "multipliziert" }]),
      { wert: zugKraft / andere.D, frage: "Das ist die Dehnung der anderen Feder.", tag: "Federn vertauscht" },
    ].filter((f) => f.wert !== zugKraft / g.D) });
    return {
      intro: [{ t: "text", parts: ["Zwei Federn A und B werden mit verschiedenen Kräften belastet. Das Diagramm zeigt für beide die Kraft über der Dehnung."] }, koord],
      steps: [
        schritt("Bestimme die Federhärte beider Federn mit Einheit.", [feld(a, "A"), feld(b, "B")],
          "Wähle auf jeder Geraden einen Punkt, an dem du Kraft und Dehnung gut ablesen kannst. Wie viel Kraft gehört dort zu 1 cm Dehnung?",
          `$D_{\\text{A}} = \\frac{${deutsch(a.D * a.x)}\\,\\mathsf{N}}{${a.x}\\,\\mathsf{cm}} = ${deutsch(a.D)}\\,\\mathsf{\\tfrac{N}{cm}}$\n$D_{\\text{B}} = \\frac{${deutsch(b.D * b.x)}\\,\\mathsf{N}}{${b.x}\\,\\mathsf{cm}} = ${deutsch(b.D)}\\,\\mathsf{\\tfrac{N}{cm}}$`),
        schritt(`Beide Federn werden nun mit $${zugKraft}\\,\\mathsf{N}$ belastet. Wie weit dehnt sich jede?`, [dehnFeld(a, b, "A"), dehnFeld(b, a, "B")],
          "Die Federhärte sagt, wie viel Kraft zu 1 cm Dehnung gehört. Wie oft steckt dieser Wert in der neuen Kraft?",
          `$s_{\\text{A}} = \\frac{${zugKraft}\\,\\mathsf{N}}{${deutsch(a.D).replace(",", "{,}")}\\,\\mathsf{N/cm}} = ${deutsch(zugKraft / a.D).replace(",", "{,}")}\\,\\mathsf{cm}$\n$s_{\\text{B}} = \\frac{${zugKraft}\\,\\mathsf{N}}{${deutsch(b.D).replace(",", "{,}")}\\,\\mathsf{N/cm}} = ${deutsch(zugKraft / b.D).replace(",", "{,}")}\\,\\mathsf{cm}$\nDie härtere Feder dehnt sich weniger.`),
      ],
      context: `feder-diagramm 3 ${a.D} ${b.D} ${zugKraft}`,
    };
  }
  const D = pick(rng, [0.2, 0.4, 0.5, 0.8, 1, 1.5, 2]);
  const dx = pick(rng, [1, 2]);
  const a = messreihe({
    aufgabe: "Eine Feder wird mit verschiedenen Kräften belastet. Zu jeder Kraft wird die Dehnung gemessen.",
    stufe: 2,
    x: { symbol: "s", name: "Dehnung", einheit: "cm" },
    y: { symbol: "F", name: "Kraft", einheit: "N" },
    xs: [1, 2, 3, 4, 5, 6].map((n) => n * dx),
    modell: "proportional",
    params: [D],
    rauschen: level === 1 ? 0.01 : 0.03,
    punkteSelbst: level === 1 ? 4 : 0,
    steigung: { einheit: "N/cm", symbol: "D", units: ["N/cm", "N/m", "N", "cm"] },
    deutung: { richtig: "Die Steigung ist die Federhärte.", falsch: ["Die Steigung ist die Dehnung.", "Die Steigung ist die Kraft."] },
  }, rng);
  if (level === 1) {
    // Punkte eintragen (ohne die Frage nach dem Zusammenhang), dann an der gezeichneten Geraden ablesen
    const setzen = a.steps[0]!;
    const erster: Step = { ...setzen, instruction: setzen.instruction.split(" Welcher Zusammenhang")[0]!, content: setzen.content.filter((c) => c.t !== "choice") };
    return { intro: a.intro, steps: [erster, a.steps[2]!], context: `feder-diagramm 1 ${D} ${dx}` };
  }
  return { intro: a.intro, steps: [a.steps[1]!, a.steps[2]!], context: `feder-diagramm 2 ${D} ${dx}` };
}

const HOOKE_FALSCH = [
  FALSCH("F = D/s", "Prüfe an den Einheiten: Ergibt $\\mathsf{N/cm}$ geteilt durch $\\mathsf{cm}$ eine Kraft?"),
  FALSCH("F = s/D", "Prüfe an den Einheiten: Ergibt eine Länge geteilt durch $\\mathsf{N/cm}$ eine Kraft?"),
];
const HOOKE_TIPP = "Welche Rechnung mit $\\mathsf{N/cm}$ und $\\mathsf{cm}$ ergibt $\\mathsf{N}$?";

function federHooke(level: Level, rng: Rng): Gen {
  const D = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
  const s = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
  const Fz = Number((D * s).toPrecision(6));
  if (level === 1) {
    return rechne({
      kontext: `feder-hooke 1 ${D}${s}`,
      aufgabe: `Eine Feder hat die Federhärte ${mit(D, "N/cm")}. Wie groß ist die Kraft, wenn die Feder ${mit(s, "cm")} gedehnt wird?`,
      gegeben: [G("D", "Federhärte", D, "N/cm"), G("s", "Dehnung", s, "cm")],
      gesucht: ["F", "Kraft", "N"],
      formel: F("F = D · s", "D*s", ["F", "D", "s"], HOOKE_FALSCH, undefined, HOOKE_TIPP),
      antwort: "Die Kraft beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const gesuchtS = rng() < 0.5;
    return rechne({
      kontext: `feder-hooke 2 ${D}${s}${gesuchtS}`,
      aufgabe: gesuchtS
        ? `Eine Feder mit der Federhärte ${mit(D, "N/cm")} wird mit ${mit(Fz, "N")} belastet. Wie weit wird sie gedehnt?`
        : `Eine Feder wird mit ${mit(Fz, "N")} belastet und dehnt sich ${mit(s, "cm")}. Wie groß ist die Federhärte?`,
      gegeben: gesuchtS ? [G("D", "Federhärte", D, "N/cm"), G("F", "Kraft", Fz, "N")] : [G("F", "Kraft", Fz, "N"), G("s", "Dehnung", s, "cm")],
      gesucht: gesuchtS ? ["s", "Dehnung", "cm"] : ["D", "Federhärte", "N/cm"],
      formel: F("F = D · s", "D*s", ["F", "D", "s"], HOOKE_FALSCH, gesuchtS ? "F/D" : "F/s", HOOKE_TIPP),
      antwort: gesuchtS ? "Die Dehnung beträgt {wert}." : "Die Federhärte beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
      tipp: gesuchtS ? "Wie oft steckt die Kraft für 1 cm in der ganzen Kraft?" : "Wie viel Kraft gehört zu 1 cm Dehnung?",
    }, level, rng);
  }
  // Stufe 3: eine Angabe steht in einer anderen Einheit und muss zuerst umgerechnet werden
  const art = pick(rng, ["s", "F", "D"] as const);
  const DinNm = Number((D * 100).toPrecision(6));
  const sInMm = s * 10;
  const g = rechne({
    kontext: `feder-hooke 3 ${D}${s}${art}`,
    aufgabe: art === "s"
      ? `Eine Feder mit der Federhärte ${mit(DinNm, "N/m")} wird mit ${mit(Fz, "N")} belastet. Wie weit wird sie gedehnt? Gib die Dehnung in $\\mathsf{cm}$ an.`
      : art === "F"
        ? `Eine Feder mit der Federhärte ${mit(D, "N/cm")} wird um ${mit(sInMm, "mm")} gedehnt. Wie groß ist die Kraft?`
        : `Eine Feder wird mit ${mit(Fz, "N")} belastet und dehnt sich ${mit(sInMm, "mm")}. Wie groß ist die Federhärte in $\\mathsf{N/cm}$?`,
    gegeben: art === "s" ? [G("D", "Federhärte", D, "N/cm"), G("F", "Kraft", Fz, "N")] : art === "F" ? [G("D", "Federhärte", D, "N/cm"), G("s", "Dehnung", s, "cm")] : [G("F", "Kraft", Fz, "N"), G("s", "Dehnung", s, "cm")],
    gesucht: art === "s" ? ["s", "Dehnung", "cm"] : art === "F" ? ["F", "Kraft", "N"] : ["D", "Federhärte", "N/cm"],
    formel: F("F = D · s", "D*s", ["F", "D", "s"], HOOKE_FALSCH, art === "s" ? "F/D" : art === "D" ? "F/s" : undefined, HOOKE_TIPP),
    antwort: "Das Ergebnis ist {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Passen die Einheiten der beiden Angaben zueinander? Dann setze ein.",
  }, 3, rng);
  // eigener Umrechnungsschritt vorweg (das Rechenschema wählt sonst ungewohnte Einheiten wie kN/m)
  const u = art === "s"
    ? mitTipp(einheitUmrechnen({ stufe: 3, wert: DinNm, von: "N/m", nach: "N/cm", symbol: "D" }, rng), "N/m", "N/cm")
    : mitTipp(einheitUmrechnen({ stufe: 3, wert: sInMm, von: "mm", nach: "cm", symbol: "s" }, rng), "mm", "cm");
  return { ...g, steps: [...u.steps.slice(-1), ...g.steps] };
}

/** Stufe 2: Gummiband gegen Stahlfeder (Katalog) */
const GUMMI_STAHL: Frage[] = [
  { frage: "Ein Gummiband wird mit 1 N, 2 N und 3 N belastet. Die Dehnung ist 4 cm, 9 cm und 15 cm. Was folgerst du?", richtig: "Es folgt nicht dem hookeschen Gesetz.", falsch: [FALSCH("Es folgt dem hookeschen Gesetz.", "Prüfe: Wird die Dehnung bei doppelter Kraft genau doppelt so groß?"), FALSCH("Es ist bei 3 N schon gerissen.", "Ein gerissenes Band dehnt sich nicht weiter um einen festen Wert. Vergleiche Kraft und Dehnung.")], hint: "Vergleiche die Dehnung bei 2 N mit der doppelten Dehnung bei 1 N.", erklaerung: "Bei 2 N müssten es 8 cm sein, gemessen sind 9 cm: Gummi dehnt sich nicht proportional." },
  { frage: "Welche Feder eignet sich besser für einen Kraftmesser?", richtig: "Eine Stahlfeder.", falsch: [FALSCH("Ein Gummiband.", "Ein Gummiband dehnt sich nicht proportional. Wie sähe dann die Skala aus?"), FALSCH("Beide gleich gut.", "Für eine gleichmäßige Skala muss die Dehnung proportional zur Kraft sein. Gilt das für beide?")], hint: "Die Skala soll gleichmäßig geteilt sein. Welche Feder dehnt sich proportional zur Kraft?", erklaerung: "Eine Stahlfeder dehnt sich über einen großen Bereich proportional, die Skala ist gleichmäßig geteilt." },
  { frage: "Warum baut man einen Kraftmesser nicht mit einem Gummiband?", richtig: "Die Skala wäre ungleichmäßig geteilt.", falsch: [FALSCH("Gummi ist zu leicht dafür.", "Die Masse spielt keine Rolle. Wie hängt die Dehnung des Gummis von der Kraft ab?"), FALSCH("Gummi lässt sich mit Kraft gar nicht dehnen.", "Gummi lässt sich gut dehnen. Wächst die Dehnung aber im gleichen Verhältnis wie die Kraft?")], hint: "Die Skala braucht gleiche Abstände für gleiche Kraftunterschiede. Schafft das ein Gummiband?", erklaerung: "Ein Gummiband dehnt sich nicht proportional, gleiche Kraftunterschiede gäben verschiedene Abstände." },
  { frage: "Welcher Werkstoff eignet sich für eine Messfeder, die lange genau bleiben soll?", richtig: "Federstahl.", falsch: [FALSCH("Blei.", "Blei verformt sich schon bei kleiner Kraft bleibend. Federt es zurück?"), FALSCH("Gummi.", "Gummi dehnt sich nicht proportional zur Kraft. Wäre die Skala gleichmäßig?")], hint: "Welcher Werkstoff federt auch nach vielen Dehnungen genau in die alte Form zurück?", erklaerung: "Federstahl hat einen großen Bereich, in dem er elastisch und proportional bleibt." },
  { frage: "Ein Expander aus Gummi wird immer stärker gezogen. Wie sieht sein F-s-Diagramm aus?", richtig: "Eine gekrümmte Linie.", falsch: [FALSCH("Eine Ursprungsgerade.", "Eine Ursprungsgerade hieße: Dehnung proportional zur Kraft. Gilt das für Gummi?"), FALSCH("Eine waagerechte Linie.", "Dann bliebe die Kraft gleich, egal wie weit man zieht. Spürst du das beim Expander?")], hint: "Ist die Dehnung von Gummi proportional zur Kraft?", erklaerung: "Gummi dehnt sich nicht proportional, deshalb ist sein F-s-Diagramm keine Gerade." },
  { frage: "Ein Haargummi wird mit 2 N um 5 cm gedehnt, mit 4 N um 12 cm. Gilt hier das hookesche Gesetz?", richtig: "Nein, 12 cm sind mehr als das Doppelte.", falsch: [FALSCH("Ja, weil 12 cm größer als 5 cm sind.", "Mehr Dehnung allein reicht nicht. Wird sie bei doppelter Kraft genau doppelt so groß?"), FALSCH("Ja, Gummi folgt immer dem Gesetz.", "Rechne nach: Welche Dehnung müsste bei 4 N herauskommen?")], hint: "Welche Dehnung müsste bei doppelter Kraft herauskommen?", erklaerung: "Proportional wären 10 cm. Gemessen sind 12 cm, also gilt das hookesche Gesetz nicht." },
  { frage: "Gummiband: 1 N → 3 cm, 2 N → 7 cm. Stahlfeder: 1 N → 2 cm, 2 N → 4 cm. Was gilt?", richtig: "Nur die Stahlfeder ist proportional.", falsch: [FALSCH("Nur das Gummiband ist proportional.", "Prüfe beim Gummiband: Sind 7 cm das Doppelte von 3 cm?"), FALSCH("Beide sind proportional.", "Vergleiche bei beiden: Verdoppelt sich die Dehnung mit der Kraft?")], hint: "Verdoppelt sich die Dehnung, wenn sich die Kraft verdoppelt?", erklaerung: "Stahlfeder: 2 cm und 4 cm, also proportional. Gummiband: 3 cm und 7 cm, also nicht proportional." },
  { frage: "Ein Gummiband war lange stark gedehnt. Danach ist es ohne Last etwas länger als vorher. Was zeigt das?", richtig: "Es ist bleibend verformt.", falsch: [FALSCH("Es ist jetzt eine ideale Feder.", "Eine ideale Feder geht ohne Last genau in die alte Länge zurück. Tut das Band das?"), FALSCH("Es ist härter geworden.", "Die Länge ohne Last hat sich geändert. Was sagt das über die Verformung?")], hint: "Geht das Band ohne Last in seine alte Länge zurück?", erklaerung: "Ein Teil der Verformung bleibt: Das Band ist nicht mehr vollständig elastisch." },
];

/** Stufe 1, erster Schritt: drei verschiedene Fragen zum Knick, damit nicht immer derselbe Satz richtig ist */
function knickFrage(rng: Rng, sK: number, xEnd: number): Step {
  const art = pick(rng, ["knick", "bereich", "steigung"] as const);
  const weg = "Bis zum Knick ist der Graph eine Ursprungsgerade. Danach wird er flacher: Die Dehnung ist nicht mehr proportional zur Kraft.";
  if (art === "knick") {
    return schritt("Was sagt der Knick im Diagramm?", [wahl(rng, "Die Dehnung ist danach nicht proportional.", [
      FALSCH("Ab dem Knick bleibt die Dehnung gleich.", "Der Graph geht weiter nach rechts: Die Dehnung wächst weiter. Wie hängt sie jetzt von der Kraft ab?"),
      FALSCH("Ab dem Knick wird die Feder härter.", "Nach dem Knick ist der Graph flacher. Braucht man dort mehr oder weniger Kraft je Zentimeter?"),
    ])], "Vergleiche die Steigung vor und nach dem Knick. Ist der ganze Graph eine Ursprungsgerade?", weg);
  }
  if (art === "bereich") {
    const von = (a: number, b: number) => `Von $s = ${a}\\,\\mathsf{cm}$ bis $s = ${b}\\,\\mathsf{cm}$.`;
    return schritt("In welchem Bereich sind Dehnung und Kraft proportional?", [wahl(rng, von(0, sK), [
      FALSCH(von(sK, xEnd), "Verlängere dieses Stück in Gedanken nach links. Geht die Gerade durch den Ursprung?"),
      FALSCH(von(0, xEnd), "Kann ein Graph mit Knick eine einzige Ursprungsgerade sein?"),
    ])], "Proportional heißt: Der Graph ist dort eine Gerade durch den Ursprung.", weg);
  }
  return schritt("Wie viel Kraft braucht man hinter dem Knick für jeden weiteren Zentimeter?", [wahl(rng, "Weniger als vor dem Knick.", [
    FALSCH("Mehr als vor dem Knick.", "Dann müsste der Graph hinter dem Knick steiler werden. Ist er das?"),
    FALSCH("Genauso viel wie vor dem Knick.", "Dann ginge die Gerade ohne Knick weiter. Vergleiche die beiden Stücke."),
  ])], "Lies vor und hinter dem Knick ab, um wie viel die Kraft bei einem Kästchen nach rechts steigt.", weg);
}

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
      xLabel: "$s$ in cm", yLabel: "$F$ in N",
      lines: [{ points: [[0, 0], [sK, FG], [xEnd, yEnd]], dots: true }],
    } as unknown as Content;
    return {
      intro: [{ t: "text", parts: ["Eine Feder wird immer stärker belastet. Das Diagramm zeigt die Kraft über der Dehnung."] }, diagramm],
      steps: [
        knickFrage(rng, sK, xEnd),
        schritt("Bis zu welcher Kraft gilt das hookesche Gesetz für diese Feder?", [groesseFeld(FG, "N", "$F =$", { abs: 0.3, fehler: [{ wert: sK, frage: "Das ist die Dehnung am Knick. Gefragt ist die Kraft: Lies an der senkrechten Achse ab.", tag: "Dehnung statt Kraft" }] })],
          "Lies am Knick die Kraft an der senkrechten Achse ab.",
          `Der Knick liegt bei $F = ${FG}\\,\\mathsf{N}$ und $s = ${sK}\\,\\mathsf{cm}$. Bis dahin gilt das hookesche Gesetz.`),
      ],
      context: `feder-gueltigkeit 1 ${sK}${fK}${dx}${dy}`,
    };
  }
  if (level === 2) return poolAufgabe(GUMMI_STAHL, rng, "feder-gueltigkeit 2");
  // Stufe 3: die Grenze in einer Messreihe selbst markieren, dann mit dem gültigen Bereich weiterarbeiten.
  // Ein Teil der Messreihen wird gar nicht überdehnt: dort liegt der letzte gültige Punkt am Ende.
  const je = pick(rng, [1, 2]);
  const ueberdehnt = rng() < 0.7;
  const grenze = ueberdehnt ? pick(rng, [3, 4, 5]) : pick(rng, [5, 6, 7]);
  const extra = pick(rng, [1, 2]);
  const anzahl = ueberdehnt ? grenze + 3 : grenze;
  const punkte: Pt[] = Array.from({ length: anzahl }, (_, n) => n + 1).map((s) => [s, s <= grenze ? je * s : Number((je * grenze + (je * (s - grenze)) / (s - grenze + extra)).toFixed(1))] as Pt);
  const xMax = anzahl + 1, yMax = Math.ceil(je * grenze + je) + 1;
  const diagramm = (mehr: Record<string, unknown>): Content => ({ t: "coord", xMin: 0, xMax, yMin: 0, yMax, xStep: 1, yStep: 1, xLabel: "$s$ in cm", yLabel: "$F$ in N", dots: punkte, ...mehr }) as unknown as Content;
  const art = pick(rng, ueberdehnt ? (["haerte", "vorhersage", "vorhersage", "grund"] as const) : (["haerte", "vorhersage"] as const));
  // Vorhersage: Dehnung zwischen zwei Messpunkten, entweder klar im gültigen oder klar im überdehnten Bereich
  const gilt = !ueberdehnt || rng() < 0.5;
  const x = (gilt ? between(rng, 1, grenze - 1) : grenze + pick(rng, [1, 2])) + 0.5;
  const zweiter = ((): Step => {
    if (art === "haerte") {
      const [sEnde, fEnde] = punkte[punkte.length - 1]!;
      return schritt("Wie groß ist die Federhärte, solange das hookesche Gesetz gilt?", [groesseFeld(je, "N/cm", "$D =$", { rel: 0.03, units: ["N/cm", "N/m"], fehler: [
        ...(ueberdehnt ? [{ wert: fEnde / sEnde, frage: "Du hast einen Punkt hinter der Grenze benutzt. Welche Punkte liegen auf der Ursprungsgeraden?", tag: "Punkt jenseits der Grenze" }] : []),
        { wert: 1 / je, frage: "Die Federhärte gibt an, wie viel Kraft zu 1 cm Dehnung gehört. Was hast du wodurch geteilt?", tag: "Kehrwert" },
      ] })], "Wähle einen Punkt auf der Ursprungsgeraden. Wie viel Kraft gehört dort zu 1 cm Dehnung?",
        `Am Punkt P gilt:\n$D = \\frac{${deutsch(je * grenze)}\\,\\mathsf{N}}{${grenze}\\,\\mathsf{cm}} = ${je}\\,\\mathsf{\\tfrac{N}{cm}}$`);
    }
    if (art === "vorhersage") {
      const ja = (f: number) => `Ja, sie beträgt ${mit(f, "N")}.`;
      const nein = "Nein, dort gilt das hookesche Gesetz nicht mehr.";
      const nie = FALSCH("Nein, zwischen zwei Messpunkten darf man nie rechnen.", "Gilt ein Gesetz nur an den Stellen, an denen gemessen wurde? Schau, ob die Punkte dort auf einer Geraden liegen.");
      return schritt(`Darf man die Kraft bei $s = ${deutsch(x).replace(",", "{,}")}\\,\\mathsf{cm}$ mit F = D · s berechnen?`, [wahl(rng, gilt ? ja(je * x) : nein, [
        gilt ? FALSCH(nein, "Liegen die Messpunkte links und rechts dieser Stelle auf der Ursprungsgeraden?") : FALSCH(ja(je * x), "Folgen die Messpunkte an dieser Stelle noch der Ursprungsgeraden?"),
        nie,
      ])], "Suche die Stelle auf der waagerechten Achse. Liegen die Messpunkte dort noch auf der Ursprungsgeraden?",
        gilt ? `Die Stelle liegt im gültigen Bereich:\n$F = ${je}\\,\\mathsf{\\tfrac{N}{cm}} \\cdot ${deutsch(x).replace(",", "{,}")}\\,\\mathsf{cm} = ${deutsch(je * x).replace(",", "{,}")}\\,\\mathsf{N}$`
          : `Die Stelle liegt hinter dem Punkt (${grenze} | ${deutsch(je * grenze)}). Dort verlassen die Punkte die Ursprungsgerade, also darf man F = D · s nicht mehr benutzen.`);
    }
    return schritt("Warum darf man ab dort nicht mehr mit F = D · s rechnen?", [wahl(rng, "Die Punkte verlassen die Ursprungsgerade.", [
      FALSCH("Die Dehnung wächst von dort an nicht mehr.", "Schau auf die waagerechte Achse: Kommen weiter rechts noch Messpunkte?"),
      FALSCH("Die Kraft nimmt von dort an wieder ab.", "Vergleiche die Höhen der letzten Punkte. Werden sie kleiner?"),
      FALSCH("Dort sind die Messwerte ungenau abgelesen.", "Die Abweichung wird von Punkt zu Punkt größer. Sieht so ein zufälliger Ablesefehler aus?"),
    ])], "Was gilt für die ersten Punkte, aber nicht mehr für die letzten?", "F = D · s beschreibt eine Ursprungsgerade. Hinter der elastischen Grenze passt sie nicht mehr.");
  })();
  return {
    intro: [{ t: "text", parts: ["Das Diagramm zeigt die Messpunkte einer Feder, die immer stärker belastet wurde."] }],
    steps: [
      schritt("Setze den Punkt P auf den letzten Messpunkt, bis zu dem das hookesche Gesetz gilt.", [diagramm({ place: [{ gap: "gridpoint", label: "P", answer: [grenze, je * grenze] }] })],
        "Lege in Gedanken ein Lineal durch den Ursprung und die ersten Punkte. Welche Punkte liegen noch darauf?", `Bis zum Punkt (${grenze} | ${deutsch(je * grenze)}) liegen alle Punkte auf einer Ursprungsgeraden.`),
      zweiter,
    ],
    context: `feder-gueltigkeit 3 ${je} ${grenze} ${extra} ${ueberdehnt} ${art}${art === "vorhersage" ? ` ${x}` : ""}`,
  };
}

// ---------------------------------------------------------------------------
// 3.2 Körper haben Masse

/** Tipp eines Umrechnungsschritts mit Bezug zu den beiden Einheiten (statt eines allgemeinen Satzes) */
const UMRECHEN_TIPP: Record<string, string> = {
  "g kg": "Wie viele Gramm sind 1 kg? Brauchst du in Kilogramm eine größere oder eine kleinere Zahl als in Gramm?",
  "kg g": "Wie viele Gramm sind 1 kg? So viele Gramm stecken in jedem Kilogramm.",
  "t kg": "Wie viele Kilogramm sind 1 t? So viele Kilogramm stecken in jeder Tonne.",
  "N/m N/cm": "$1\\,\\mathsf{m}$ sind $100\\,\\mathsf{cm}$. Braucht man für $1\\,\\mathsf{cm}$ Dehnung mehr oder weniger Kraft als für $1\\,\\mathsf{m}$?",
  "mm cm": "Wie viele Millimeter sind 1 cm? Brauchst du in Zentimetern eine größere oder eine kleinere Zahl als in Millimetern?",
};
const mitTipp = (a: ReturnType<typeof einheitUmrechnen>, von: string, nach: string) => ({ ...a, steps: a.steps.map((st) => ({ ...st, hint: UMRECHEN_TIPP[`${von} ${nach}`]! })) });

function masseEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const w1 = pick(rng, [250, 500, 750, 1000, 1500, 2000]);
    const w2 = pick(rng, [0.5, 1.5, 2.5, 3].filter((w) => w * 1000 !== w1));
    const a = mitTipp(einheitUmrechnen({ stufe: 1, wert: w1, von: "g", nach: "kg", symbol: "m", kette: [{ zaehler: "1 kg", nenner: "1000 g" }] }, rng), "g", "kg");
    const b = mitTipp(einheitUmrechnen({ stufe: 1, wert: w2, von: "kg", nach: "g", symbol: "m", kette: [{ zaehler: "1000 g", nenner: "1 kg" }] }, rng), "kg", "g");
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `masse-einheit 1 ${w1}${w2}` };
  }
  if (level === 2) {
    const w1 = pick(rng, [0.2, 0.4, 0.5, 0.8, 1.2, 1.5, 2.5, 3.5, 4.2]);
    const w2 = pick(rng, [150, 250, 350, 500, 650, 750, 850, 1200]);
    const a = mitTipp(einheitUmrechnen({ stufe: 2, wert: w1, von: "t", nach: "kg", symbol: "m", kette: [{ zaehler: "1000 kg", nenner: "1 t" }] }, rng), "t", "kg");
    const b = mitTipp(einheitUmrechnen({ stufe: 2, wert: w2, von: "g", nach: "kg", symbol: "m", kette: [{ zaehler: "1 kg", nenner: "1000 g" }] }, rng), "g", "kg");
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `masse-einheit 2 ${w1}${w2}` };
  }
  // Stufe 3 (Katalog): Angaben auf Verpackungen vergleichen, alle vier Werte gewürfelt
  const baustoffe = rng() < 0.5;
  const zahl = (einheit: string) => einheit === "g" ? between(rng, 2, 50) * 50 : einheit === "t" ? between(rng, 2, 40) * 25 / 1000 : baustoffe ? between(rng, 3, 100) * 10 : between(rng, 2, 25) / 10;
  const einheiten = baustoffe ? ["kg", "kg", "t", "t"] : ["g", "g", "kg", "kg"];
  const inG = (w: { wert: number; einheit: string }) => w.wert * (w.einheit === "g" ? 1 : w.einheit === "kg" ? 1000 : 1e6);
  let werte = einheiten.map((einheit) => ({ wert: zahl(einheit), einheit }));
  // Werte deutlich verschieden; wer nur die Zahlen vergleicht, liegt falsch
  const geht = () => {
    const nachMasse = [...werte].sort((a, b) => inG(a) - inG(b));
    return nachMasse.every((w, i) => i === 0 || inG(w) / inG(nachMasse[i - 1]!) >= 1.15) && nachMasse.some((w, i) => i > 0 && w.wert < nachMasse[i - 1]!.wert);
  };
  for (let i = 0; i < 40 && !geht(); i++) werte = einheiten.map((einheit) => ({ wert: zahl(einheit), einheit }));
  const a = zehnerpotenzVorsatz({ art: "vergleich", werte }, rng);
  const wo = baustoffe ? "Auf vier Lieferungen für eine Baustelle stehen diese Massen." : "Auf vier Verpackungen im Supermarkt stehen diese Massen.";
  return { intro: [{ t: "text", parts: [wo] }], steps: a.steps, context: `masse-einheit 3 ${werte.map((w) => w.wert + w.einheit).join(",")}` };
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
    const inKg = (m: (typeof MASSEN)[number]) => m.wert * (m.einheit === "g" ? 0.001 : m.einheit === "kg" ? 1 : 1000);
    // Grenzfälle (in Kindergröße unter 1 kg, knapp unter 1 kg, genau 100 kg) werden nicht eingeordnet
    const vorrat = MASSEN.filter((m) => !["Ein Motorroller", "Ein Paar Winterschuhe", "Ein Schulbuch"].includes(m.name));
    const k = koerbe(rng, ["unter 1 kg", "1 kg bis 100 kg", "über 500 kg"], vorrat.map((m) => ({ text: m.name, korb: inKg(m) < 1 ? 0 : inKg(m) <= 100 ? 1 : 2 })), 6,
      Object.fromEntries(vorrat.map((m) => [m.name, `${m.name}: Stell dir vor, du sollst diese Sache hochheben. Geht das mit einer Hand, nur mit Anstrengung oder gar nicht?`])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Schätze, wie viel Masse jeder Gegenstand hat."] }],
      steps: [schritt("Ordne jeden Gegenstand dem passenden Bereich zu.", [k], "Ein Liter Wasser hat 1 kg Masse, ein erwachsener Mensch etwa 70 kg.", "Unter 1 kg: was leicht in eine Hand passt. 1 kg bis 100 kg: was man noch tragen oder schieben kann. Über 500 kg: Fahrzeuge und große Tiere.")],
      context: `masse-schaetzen 2 ${k.left.join("|")}`,
    };
  }
  const fall = pick(rng, MASSEN);
  const a = schaetzen({ stufe: 3, frage: `Schätze die Masse bei diesem Gegenstand: ${fall.name}.`, wert: fall.wert, einheit: fall.einheit, faktor: 2, vergleich: `${fall.name} hat etwa ${deutsch(fall.wert)} ${fall.einheit} Masse.` }, rng);
  return { intro: a.intro, steps: a.steps, context: `masse-schaetzen 3 ${fall.name}` };
}

function masseWaageKraftmesser(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Waage und Kraftmesser sind immer dabei, die beiden anderen Paare werden gewürfelt
    const immer = [
      { geraete: ["Eine Balkenwaage", "Eine elektronische Küchenwaage", "Eine Tafelwaage"], groesse: "Masse" },
      { geraete: ["Ein Dynamometer", "Ein Federkraftmesser", "Eine Zugfeder mit Newtonskala"], groesse: "Kraft" },
    ];
    const gerPool = [
      { geraete: ["Ein Lineal", "Ein Maßband", "Ein Gliedermaßstab"], groesse: "Länge" },
      { geraete: ["Eine Stoppuhr", "Eine Uhr", "Eine Sanduhr"], groesse: "Zeit" },
      { geraete: ["Ein Thermometer", "Ein Fieberthermometer"], groesse: "Temperatur" },
      { geraete: ["Ein Messzylinder", "Ein Messbecher"], groesse: "Volumen" },
      { geraete: ["Ein Tachometer"], groesse: "Geschwindigkeit" },
      { geraete: ["Ein Amperemeter"], groesse: "Stromstärke" },
    ];
    const paare = shuffled(rng, [...immer, ...sample(rng, gerPool, 2)]).map((g) => ({ geraet: pick(rng, g.geraete), groesse: g.groesse }));
    return {
      intro: [{ t: "text", parts: ["Jedes Messgerät misst eine bestimmte Größe.", "Ordne die Geräte den Größen zu."] }],
      steps: [schritt("Verbinde jedes Gerät mit seiner Größe.", [zuordnen(rng, paare.map((g) => ({ links: g.geraet, rechts: g.groesse, grund: "Welche Einheit zeigt dieses Gerät an? Zu welcher Größe gehört sie?" })))], "Was stellst du mit diesem Gerät fest?", paare.map((g) => `${g.geraet} → ${g.groesse}`).join(", "))],
      context: `masse-waage-kraftmesser 1 ${paare.map((p) => p.geraet).join("|")}`,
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
  if (level === 3) return poolAufgabe(traeg, rng, "masse-waage-kraftmesser 3");
  // Stufe 2: Anzeigen auf dem Mond eintragen, dann eine Aussage prüfen
  const m = between(rng, 1, 10) * 6;
  const kraft = m * 10;
  const f = pick(rng, ort);
  return {
    intro: [{ t: "text", parts: ["Eine Kiste wird erst auf der Erde und dann auf dem Mond gemessen. Auf dem Mond ist die Gewichtskraft nur ein Sechstel so groß wie auf der Erde."] }],
    steps: [
      schritt("Ergänze, was die beiden Geräte auf dem Mond anzeigen.", [{ t: "table", head: [["Gerät"], ["Erde"], ["Mond"]], rows: [
        [["Balkenwaage"], [`${m} kg`], [zahlGap(m, { unit: "kg", fehler: [{ wert: m / 6, frage: "Die Balkenwaage vergleicht mit Wägestücken. Was passiert mit den Wägestücken auf dem Mond?", tag: "Masse geändert" }] })]],
        [["Kraftmesser"], [`${kraft} N`], [zahlGap(kraft / 6, { unit: "N", fehler: [{ wert: kraft, frage: "Der Kraftmesser zeigt, wie stark die Kiste angezogen wird. Ist das auf dem Mond gleich?", tag: "Kraft unverändert" }] })]],
      ] }], "Welches Gerät vergleicht Massen, welches misst, wie stark die Kiste angezogen wird?", `Die Masse bleibt $${m}$ kg. Die Gewichtskraft ist auf dem Mond $${kraft / 6}$ N.`),
      schritt(f.frage, [wahl(rng, f.richtig, f.falsch as { text: string; grund: string }[])], f.hint ?? "Welche Größe hängt vom Ort ab?", f.erklaerung),
    ],
    context: `masse-waage-kraftmesser 2 ${m} ${f.frage.slice(0, 24)}`,
  };
}

function masseDreisatz(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const a = pick(rng, [150, 200, 250, 300, 350, 400, 450, 500, 600, 750]);
    const b = pick(rng, [100, 150, 200, 250, 300, 350, 400, 500]);
    return rechne({
      kontext: `masse-dreisatz 1 ${a}${b}`,
      aufgabe: `Ein Paket besteht aus zwei Teilen: $${deutsch(a)}$ g und $${deutsch(b)}$ g. Wie groß ist die Gesamtmasse?`,
      gegeben: [G("m_1", "Masse des ersten Teils", a, "g"), G("m_2", "Masse des zweiten Teils", b, "g")],
      gesucht: ["m", "Gesamtmasse", "g", { units: ["g", "kg", "t"] }],
      formel: F("m = m_1 + m_2", "m_1 + m_2", ["m", "m_1", "m_2"], [FALSCH("m = m_1 − m_2", "Die Massen werden addiert, nicht subtrahiert."), FALSCH("m = m_1 · m_2", "Massen werden nicht multipliziert.")], undefined, "Wird das Paket mit dem zweiten Teil schwerer oder leichter?"),
      antwort: "Die Gesamtmasse beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const n = pick(rng, [4, 5, 6, 8, 10, 12, 15, 20]);
    const st = pick(rng, [25, 40, 50, 75, 100, 125, 150, 200, 250]);
    return rechne({
      kontext: `masse-dreisatz 2 ${n}${st}`,
      aufgabe: `Eine Kiste enthält ${n} gleich schwere Dosen. Jede Dose hat $${deutsch(st)}$ g Masse. Wie groß ist die Masse aller Dosen zusammen?`,
      gegeben: [G("n", "Anzahl", n, ""), G("m_1", "Masse einer Dose", st, "g")],
      gesucht: ["m", "Gesamtmasse", "g", { units: ["g", "kg", "t"] }],
      formel: F("m = n · m_1", "n*m_1", ["m", "n", "m_1"], [FALSCH("m = m_1/n", "Bei gleichen Teilen wird multipliziert, nicht geteilt."), FALSCH("m = m_1 − n", "Masse und Anzahl werden nicht subtrahiert.")], undefined, "Wie groß wäre die Masse von zwei Dosen, wie groß von drei?"),
      antwort: "Alle Dosen zusammen haben {wert}.",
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
    formel: F("m_leer = m_voll − m_inhalt", "m_voll - m_inhalt", ["m_leer", "m_voll", "m_inhalt"], [FALSCH("m_leer = m_voll + m_inhalt", "Die Leermasse ist kleiner als die Vollmasse. Addieren gibt einen größeren Wert."), FALSCH("m_leer = m_inhalt − m_voll", "Der Inhalt ist leichter als das volle Gefäß. Was ziehst du wovon ab?")], undefined, "Das volle Gefäß besteht aus dem leeren Gefäß und dem Inhalt."),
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
/** wie ZEICHNE, aber so eng, dass ein ganzes Kästchen daneben nicht als richtig gilt (ein halbes schon) */
const ZEICHNE_GENAU = (szene: KraftSzene, ziele: NonNullable<KraftGap["ziele"]>, masstab: string): Content => ({ t: "kraftpfeile", szene, draw: { gap: "kraftpfeile", modus: "zeichnen", ziele, masstab, tolLaenge: 0.05, tolWinkel: 4 } });
const WAEHLE = (szene: KraftSzene, art: "wechselwirkung" | "gleichgewicht", pfeile: { name: string; koerper: number; dx: number; dy: number }[], richtig: number[]): Content => ({
  t: "kraftpfeile",
  szene,
  draw: { gap: "kraftpfeile", modus: "waehlen", waehlen: { art, pfeile, richtig } },
});

const BEWEGUNG = [
  { text: "Die Ampel wird grün, das Auto fährt los.", art: "schneller" },
  { text: "Ein Sprinter verlässt den Startblock.", art: "schneller" },
  { text: "Ein Apfel fällt vom Baum.", art: "schneller" },
  { text: "Ein ruhender Ball wird weggeschossen.", art: "schneller" },
  { text: "Ein Auto kommt an der roten Ampel zum Stehen.", art: "langsamer" },
  { text: "Ein Skater rollt auf rauem Asphalt aus.", art: "langsamer" },
  { text: "Ein Schlitten gerät in Tiefschnee.", art: "langsamer" },
  { text: "Ein Torwart fängt den Ball.", art: "langsamer" },
  { text: "Ein Radfahrer fährt in eine Kurve.", art: "richtung" },
  { text: "Ein Auto wechselt die Spur.", art: "richtung" },
  { text: "Der Mond umkreist die Erde.", art: "richtung" },
  { text: "Ein Karussellsitz dreht seine Runden.", art: "richtung" },
  { text: "Ein Buch liegt ruhig auf dem Tisch.", art: "gleich" },
  { text: "Ein Puck gleitet auf spiegelglattem Eis geradeaus.", art: "gleich" },
  { text: "Ein Fahrstuhl schafft jede Sekunde genau eine Etage.", art: "gleich" },
  { text: "Ein Zug fährt geradeaus, die Tachonadel steht still.", art: "gleich" },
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
    const k = koerbe(rng, BEWEGUNGSNAMEN.map((n) => BEWEGUNG_TEXT[n]!), BEWEGUNG.map((p) => ({ text: p.text, korb: BEWEGUNGSNAMEN.indexOf(p.art) })), 6);
    return {
      intro: [{ t: "text", parts: ["Eine Kraft kann die Bewegung ändern.", "Ordne jede Beobachtung der passenden Änderung zu."] }],
      steps: [schritt("Ziehe jede Beobachtung in die passende Kategorie.", [k], "Was ändert sich: die Geschwindigkeit, die Richtung oder nichts?", "Kraft ändert Geschwindigkeit oder Richtung. Im Gleichgewicht bleibt die Bewegung gleich.", { keyInstruction: "Ziehe jede Beobachtung in den passenden Korb." })],
      context: `kraft-bewegungsaenderung 1 ${k.left.join("|")}`,
    };
  }
  const richtung: Frage[] = [
    { frage: "Ein Auto fährt nach rechts und wird schneller. In welche Richtung zeigt die Kraft?", richtig: "Nach rechts, in Fahrtrichtung.", falsch: [FALSCH("Nach links, entgegen der Fahrtrichtung.", "Entgegen der Bewegung würde das Auto langsamer."), FALSCH("Nach oben.", "Nach oben würde das Auto angehoben, nicht schneller.")], hint: "Die Geschwindigkeit wird größer. Was muss die Kraft bewirken?", erklaerung: "Zum Schnellerwerden zeigt die Kraft in Bewegungsrichtung." },
    { frage: "Ein Auto fährt nach rechts und bremst. In welche Richtung zeigt die bremsende Kraft?", richtig: "Nach links, entgegen der Fahrtrichtung.", falsch: [FALSCH("Nach rechts, also genau in Fahrtrichtung.", "In Fahrtrichtung würde das Auto schneller."), FALSCH("Nach unten.", "Nach unten wirkt die Gewichtskraft, nicht die Bremskraft.")], hint: "Die Geschwindigkeit wird kleiner. Was muss die Kraft bewirken?", erklaerung: "Zum Langsamerwerden zeigt die Kraft entgegen der Bewegung." },
    { frage: "Ein Auto fährt in eine Linkskurve. Wohin zeigt die Kraft?", richtig: "Zur Kurvenmitte, also nach links.", falsch: [FALSCH("Nach rechts, aus der Kurve heraus.", "Nach rechts würde das Auto aus der Kurve getragen."), FALSCH("Nach vorn, in Fahrtrichtung.", "Nach vorn würde das Auto geradeaus weiterfliegen.")], hint: "Die Richtung ändert sich. Wohin muss die Kraft ziehen?", erklaerung: "Die Kraft zeigt zur Kurvenmitte." },
    { frage: "Ein Ball fliegt waagerecht und wird von der Schwerkraft nach unten gezogen. Was passiert mit der Richtung?", richtig: "Die Flugbahn wird nach unten gekrümmt.", falsch: [FALSCH("Die Flugbahn bleibt genau waagerecht wie zuvor.", "Die Gewichtskraft zieht nach unten, die Bahn krümmt sich."), FALSCH("Der Ball fliegt waagerecht, bis die Wurfkraft aufgebraucht ist.", "Nach dem Abwurf schiebt nichts mehr. Welche Kraft wirkt von Anfang an auf den Ball?")], hint: "Die Kraft zeigt nach unten. Was macht das mit der Bahn?", erklaerung: "Die Kraft nach unten krümmt die Bahn nach unten." },
    { frage: "Ein Radfahrer rollt aus und wird langsamer. Welche Kraft wirkt?", richtig: "Die Reibung entgegen der Bewegung.", falsch: [FALSCH("Die Gewichtskraft in Fahrtrichtung.", "Die Gewichtskraft zeigt senkrecht nach unten."), FALSCH("Die Antriebskraft in Fahrtrichtung.", "Der Fahrer tritt nicht mehr an. Es bremsen Reibung und Luftwiderstand.")], hint: "Was bremst den Fahrer, wenn er nicht mehr tritt?", erklaerung: "Reibung und Luftwiderstand bremsen." },
    { frage: "Ein Ball wird nach oben geworfen. Was passiert an der höchsten Stelle?", richtig: "Die Gewichtskraft wirkt weiter nach unten.", falsch: [FALSCH("Die Gewichtskraft ist an der höchsten Stelle null.", "Die Gewichtskraft wirkt immer, auch oben."), FALSCH("Der Ball bleibt oben schweben.", "Ohne Auftrieb fällt der Ball zurück.")], hint: "Welche Kraft wirkt noch, wenn der Ball oben ist?", erklaerung: "Die Gewichtskraft wirkt weiter und beschleunigt den Ball nach unten." },
    { frage: "Ein Auto zieht einen Anhänger. Welche Kraft wirkt auf den Anhänger?", richtig: "Die Zugkraft nach vorn.", falsch: [FALSCH("Die Gewichtskraft nach vorn.", "Die Gewichtskraft zeigt nach unten."), FALSCH("Die Reibung nach vorn.", "Die Reibung bremst, sie zeigt nach hinten.")], hint: "Was zieht den Anhänger hinter dem Auto her?", erklaerung: "Die Zugkraft des Autos zieht den Anhänger nach vorn." },
    { frage: "Ein Hammer schlägt auf einen Nagel. Was bewirkt die Schlagkraft am Nagel?", richtig: "Der Nagel wird ins Holz hinein bewegt.", falsch: [FALSCH("Sie verformt nur, seine Bewegung ändert sie nicht.", "Schau den Nagel vor und während des Schlags an. Bewegt er sich gleich?"), FALSCH("Sie bleibt im Nagel und treibt ihn später weiter.", "Kann ein Körper eine Kraft speichern? Wann drückt der Hammer auf den Nagel?")], hint: "In welche Richtung treibt der Schlag?", erklaerung: "Die Kraft treibt den Nagel in Schlagrichtung vorwärts." },
    { frage: "Ein Boot fährt geradeaus und schaltet den Motor ab. Warum wird es allmählich langsamer?", richtig: "Das Wasser bremst gegen die Fahrtrichtung.", falsch: [FALSCH("Weil die Schwerkraft das Boot nach hinten zieht.", "Die Schwerkraft zeigt nach unten, nicht nach hinten."), FALSCH("Weil ohne Motor keine Kraft wirkt.", "Ohne jede Kraft würde es gleich schnell weiterfahren. Was bremst es?")], hint: "Was bremst das Boot, wenn der Motor aus ist?", erklaerung: "Wasserwiderstand und Reibung bremsen jede Bootsbewegung ab." },
    { frage: "Ein Bob fährt durch eine Steilwandkurve im Eiskanal. Welche Kraft zwingt ihn auf die Kreisbahn?", richtig: "Die Eiswand drückt zur Kurveninnenseite.", falsch: [FALSCH("Eine Kraft zur Kurvenaußenseite.", "Eine Kraft nach außen würde den Bob aus der Kurve treiben. Wohin muss er gelenkt werden?"), FALSCH("Der Gegenwind von vorn.", "Der Wind von vorn bremst, er lenkt nicht. Wohin muss die Kraft für eine Kurve zeigen?")], hint: "Wohin muss die Kraft zeigen, damit der Bob seine Richtung ändert?", erklaerung: "Die Eiswand übt eine Zentralkraft zur Kurvenmitte aus." },
    { frage: "Ein Pendelkörper schwingt nach links durch die tiefste Stelle. Wohin zeigt die Seilkraft?", richtig: "Nach oben zum Aufhängepunkt hin.", falsch: [FALSCH("Nach unten, zum Boden hin gerichtet.", "Das Seil zieht zum Aufhängepunkt, nicht zum Boden."), FALSCH("Nach links, in Schwingrichtung.", "Das Seil spannt senkrecht zur momentanen Bahn.")], hint: "Ein Seil kann nur ziehen, nicht drücken.", erklaerung: "Die Seilspannung zieht stets entlang des Seils nach oben." },
    { frage: "Ein Auto fährt mit $50\\,\\mathsf{km/h}$ auf gerader Strecke und gibt plötzlich Vollgas. Was passiert unmittelbar?", richtig: "Die Antriebskraft überwiegt, es wird schneller.", falsch: [FALSCH("Es behält $50\\,\\mathsf{km/h}$, der Antrieb erhält nur die Fahrt.", "Eine unausgeglichene Kraft ändert die Geschwindigkeit."), FALSCH("Es hat sofort ein viel höheres, festes Tempo.", "Ändert eine Kraft die Geschwindigkeit auf einen Schlag oder nach und nach?")], hint: "Was passiert, wenn der Antrieb größer wird als die bremsenden Kräfte?", erklaerung: "Die resultierende Kraft nach vorn führt zu einer Beschleunigung." },
    { frage: "Ein Apfel wird seitlich geworfen. Welche Kraft bewirkt die Krümmung der Flugbahn nach unten?", richtig: "Die Gewichtskraft, die senkrecht nach unten zur Erde zieht.", falsch: [FALSCH("Die Kraft der Hand, die ihn auch nach dem Wurf weiter nach unten drückt.", "Die Hand berührt den Apfel nach dem Loslassen nicht mehr."), FALSCH("Die Luft, die von oben auf den Apfel drückt.", "Die Erdanziehung lenkt die Bahn nach unten.")], hint: "Welche Kraft wirkt ständig auf jeden Körper?", erklaerung: "Die Gewichtskraft zieht den Apfel nach unten, deshalb krümmt sich die Bahn." },
    { frage: "Ein Magnet zieht eine Eisenkugel quer zu ihrer Rollrichtung an. Was beobachtet man?", richtig: "Ihre Bahn krümmt sich zum Magneten hin.", falsch: [FALSCH("Die Kugel rollt unbeeinflusst geradeaus weiter.", "Die magnetische Kraft lenkt die Kugel seitlich ab."), FALSCH("Die Kugel rollt vom Magneten weg.", "Ein Magnet zieht Eisen an. Wohin lenkt die Kraft die Kugel?")], hint: "Wohin zieht der Magnet die Kugel? Was macht das mit ihrer Richtung?", erklaerung: "Eine Querkraft krümmt die Bewegungsbahn." },
  ];
  // Stufe 3 (Katalog): gleichbleibende Bewegung trotz Kräften, gemischt mit Fällen ohne Gleichgewicht
  const gleich: Frage[] = [
    { frage: "Ein Auto fährt geradeaus, der Tacho steht still. Was gilt für die Kräfte in Fahrtrichtung?", richtig: "Der Antrieb ist so groß wie die bremsenden Kräfte.", falsch: [FALSCH("Der Antrieb ist größer, sonst würde das Auto stehen.", "Was passiert mit dem Tacho, wenn der Antrieb größer ist?"), FALSCH("Es wirkt überhaupt keine Kraft auf das Auto.", "Was würde ohne Antrieb durch Luft und Reibung geschehen?")], hint: "Ändert sich die Bewegung?", erklaerung: "Die Bewegung bleibt gleich: Die Kräfte heben sich auf." },
    { frage: "Ein Fahrstuhl fährt gleichmäßig nach oben. Welche Aussage stimmt?", richtig: "Das Seil zieht so stark, wie die Erde zieht.", falsch: [FALSCH("Das Seil zieht stärker, als die Erde zieht.", "Bei Fahrt nach oben mit gleichem Tempo: Wird der Fahrstuhl schneller?"), FALSCH("Die Erde zieht den fahrenden Fahrstuhl nicht.", "Ändert sich die Masse eines Körpers durch Bewegung?")], hint: "Das Tempo ändert sich nicht.", erklaerung: "Seilkraft und Gewichtskraft heben sich auf." },
    { frage: "Ein Fallschirmspringer sinkt mit offenem Schirm gleichmäßig. Was gilt?", richtig: "Luftwiderstand und Gewichtskraft heben sich auf.", falsch: [FALSCH("Die Gewichtskraft überwiegt, denn er sinkt ja.", "Überwiegt eine Kraft, ändert sich das Tempo. Tut es das?"), FALSCH("Der Luftwiderstand überwiegt und bremst ihn weiter.", "Wird er immer langsamer?")], hint: "Ändert sich sein Tempo?", erklaerung: "Gleichmäßiges Sinken heißt: Die Kräfte heben sich auf." },
    { frage: "Ein Flugzeug fliegt gleichmäßig geradeaus. Was gilt für Schub und Luftwiderstand?", richtig: "Beide sind gleich groß und entgegengesetzt.", falsch: [FALSCH("Der Schub ist größer, denn das Flugzeug fliegt.", "Was passiert mit dem Tempo, wenn der Schub größer ist?"), FALSCH("Es braucht weder Schub noch Widerstand.", "Was würde ohne Triebwerk in der Luft passieren?")], hint: "Ändert sich das Tempo?", erklaerung: "Gleichförmiger Flug: Schub und Luftwiderstand heben sich auf." },
    { frage: "Du trittst gleichmäßig und fährst mit gleichem Tempo geradeaus. Warum musst du überhaupt treten?", richtig: "Dein Antrieb gleicht Reibung und Luft genau aus.", falsch: [FALSCH("Dein Antrieb ist stärker als Reibung und Luft.", "Was passiert mit dem Tempo, wenn dein Antrieb stärker ist?"), FALSCH("Ohne Kraft nach vorn kann nichts in Bewegung sein.", "Braucht ein Puck auf sehr glattem Eis eine Kraft nach vorn?")], hint: "Welche Kräfte würden dich ohne Treten bremsen?", erklaerung: "Antrieb und bremsende Kräfte heben sich auf." },
    { frage: "Ein Auto gibt Gas und wird schneller. Was gilt für die Kräfte in Fahrtrichtung?", richtig: "Der Antrieb ist größer als die bremsenden Kräfte.", falsch: [FALSCH("Antrieb und bremsende Kräfte heben sich weiter auf.", "Bei Kräften, die sich aufheben, ändert sich das Tempo nicht. Was passiert hier?"), FALSCH("Es wirken gar keine bremsenden Kräfte mehr.", "Verschwinden Luft und Reibung, wenn man Gas gibt?")], hint: "Das Tempo ändert sich. Was folgt daraus?", erklaerung: "Die überwiegende Kraft beschleunigt das Auto." },
    { frage: "Du hörst auf zu treten, dein Rad wird langsamer. Was gilt?", richtig: "Reibung und Luft bremsen, nichts gleicht sie aus.", falsch: [FALSCH("Alle Kräfte am Rad heben sich auch jetzt weiter auf.", "Das Tempo ändert sich. Passt das zu Kräften, die sich aufheben?"), FALSCH("Dem Rad geht die Antriebskraft langsam aus.", "Kann ein Körper eine Kraft aufbewahren und verbrauchen?")], hint: "Welche Kräfte wirken noch in Fahrtrichtung oder dagegen?", erklaerung: "Ohne Antrieb bleiben die bremsenden Kräfte übrig." },
    { frage: "Ein Stein fällt und wird dabei immer schneller. Was gilt?", richtig: "Die Gewichtskraft überwiegt den Luftwiderstand.", falsch: [FALSCH("Gewichtskraft und Luftwiderstand heben sich auf.", "Bei Kräften, die sich aufheben, bleibt das Tempo gleich. Und hier?"), FALSCH("Die Gewichtskraft wird beim Fallen immer größer.", "Ändert sich die Masse des Steins beim Fallen?")], hint: "Das Tempo wächst. Was folgt für die Kräfte?", erklaerung: "Die Gewichtskraft ist größer als der Luftwiderstand, der Stein wird schneller." },
    { frage: "Ein Auto fährt durch eine Kurve, der Tacho steht still. Was gilt für die Kräfte?", richtig: "Eine Kraft zur Kurvenmitte bleibt übrig.", falsch: [FALSCH("Alle Kräfte heben sich auf, der Tacho steht ja still.", "Zur Bewegung gehören Tempo und Richtung. Was ändert sich in der Kurve?"), FALSCH("Eine Kraft zur Kurvenaußenseite bleibt übrig.", "Wohin muss gezogen werden, damit die Richtung in die Kurve dreht?")], hint: "Ändert sich die Richtung der Bewegung?", erklaerung: "Die Richtung ändert sich, also gleichen sich die Kräfte nicht aus." },
    { frage: "Ein Zug fährt in den Bahnhof ein und wird langsamer. Was gilt?", richtig: "Die bremsende Kraft überwiegt den Antrieb.", falsch: [FALSCH("Antrieb und bremsende Kraft heben sich auf.", "Das Tempo ändert sich. Passt das zu Kräften, die sich aufheben?"), FALSCH("Der Antrieb wirkt jetzt rückwärts auf die Fahrgäste.", "Gefragt ist der Zug. Welche Kraft ändert sein Tempo?")], hint: "Das Tempo nimmt ab. Was folgt daraus?", erklaerung: "Die Bremskraft überwiegt, der Zug wird langsamer." },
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

/** Stufe 3: Kraft vollständig zeichnen; ort = Lage des Angriffspunkts am Körper, je = Maßstab, betraege = mögliche Werte in N */
type Ort = "links" | "rechts" | "oben" | "unten" | "mitte";
const ORTE: Record<Ort, [number, number]> = { links: [5, 6], rechts: [9, 6], oben: [7, 7.5], unten: [7, 4.5], mitte: [7, 6] };
const KRAFT_SZENEN: { text: (F: string) => string; koerper: string; name: string; betraege: number[]; je: number; ort: Ort; richtung: [number, number]; wie: string }[] = [
  { text: (F) => `Ein Kind zieht einen Schlitten mit ${F} nach rechts. Das Seil ist rechts am Schlitten befestigt.`, koerper: "den Schlitten", name: "Schlitten", betraege: [30, 40, 50], je: 10, ort: "rechts", richtung: [1, 0], wie: "nach rechts" },
  { text: (F) => `Ein Kran hält eine Kiste an einem Haken oben auf der Kiste. Das Seil zieht mit ${F} nach oben.`, koerper: "die Kiste", name: "Kiste", betraege: [1500, 2000], je: 500, ort: "oben", richtung: [0, 1], wie: "nach oben" },
  { text: (F) => `Ein Rucksack fällt von der Bank. Die Erde zieht ihn mit ${F} an. Man zeichnet diese Kraft in der Mitte ein.`, koerper: "den Rucksack", name: "Rucksack", betraege: [40, 50], je: 10, ort: "mitte", richtung: [0, -1], wie: "nach unten" },
  { text: (F) => `Eine Frau schiebt einen Einkaufswagen mit ${F} nach links. Der Griff sitzt rechts am Wagen.`, koerper: "den Wagen", name: "Wagen", betraege: [30, 40, 50], je: 10, ort: "rechts", richtung: [-1, 0], wie: "nach links" },
  { text: (F) => `Ein Mann drückt von links mit ${F} gegen einen Schrank und schiebt nach rechts.`, koerper: "den Schrank", name: "Schrank", betraege: [150, 200], je: 50, ort: "links", richtung: [1, 0], wie: "nach rechts" },
  { text: (F) => `Die Leine ist links am Halsband befestigt. Sie zieht den Hund mit ${F} nach links.`, koerper: "den Hund", name: "Hund", betraege: [60, 80], je: 20, ort: "links", richtung: [-1, 0], wie: "nach links" },
  { text: (F) => `Zwei Hände greifen unter eine Wanne und drücken sie mit ${F} nach oben.`, koerper: "die Wanne", name: "Wanne", betraege: [150, 200], je: 50, ort: "unten", richtung: [0, 1], wie: "nach oben" },
  { text: (F) => `Ein Seil ist links am Boot befestigt und zieht es mit ${F} nach links an den Steg.`, koerper: "das Boot", name: "Boot", betraege: [300, 400], je: 100, ort: "links", richtung: [-1, 0], wie: "nach links" },
  { text: (F) => `Eine Lampe wird oben an ihrem Kabel festgehalten. Das Kabel zieht mit ${F} nach oben.`, koerper: "die Lampe", name: "Lampe", betraege: [15, 20], je: 5, ort: "oben", richtung: [0, 1], wie: "nach oben" },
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
      intro: [{ t: "text", parts: ["Im Diagramm wirkt eine Kraft auf einen Klotz."] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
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
      intro: [{ t: "text", parts: ["Im Diagramm wirkt eine Kraft auf einen Klotz. Beachte den Maßstab."] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [
schritt("Wie viele Kästchen ist der Pfeil lang?", [{ t: "text", parts: ["Der Pfeil ist ", zahlGap(laenge, { fehler: [{ wert, frage: "Das ist schon die Kraft in Newton. Gefragt ist die Länge in Kästchen.", tag: "Kraft statt Kästchen" }] }), " Kästchen lang."] }], "Zähle die Kästchen vom Anfang bis zur Spitze.", `Der Pfeil ist $${deutsch(laenge)}$ Kästchen lang.`),
schritt("Wie groß ist die Kraft?", [zahlFeld(wert, "N", { label: "$F =$", fehler: [{ wert: laenge, frage: "Das ist die Zahl der Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] })], "Wie viel Newton gehören zu einem Kästchen? Wie viele Kästchen hat der Pfeil?", `$${deutsch(laenge)}$ Kästchen mal $${deutsch(je)}$ N ergibt $${deutsch(wert)}$ N.`),
      ],
      context: `kraft-pfeil-lesen 2 ${laenge}${je}`,
    };
  }
  // Stufe 3: drei Pfeile verschiedener Richtung vergleichen (Kärtchen ohne Zahlen), dann einen Betrag ablesen
  const je = pick(rng, [2, 3, 4, 5, 10]);
  const laengen = sample(rng, [1, 2, 3, 4, 5, 6], 3);
  const richtungen = laengen.map(() => (rng() < 0.5 ? -1 : 1));
  const szene: KraftSzene = { breite: 14, hoehe: 7, masstab: { je, einheit: "N" },
    koerper: [5.5, 3.5, 1.5].map((y) => ({ art: "kasten" as const, x: 7, y, b: 1, h: 1 })),
    pfeile: laengen.map((l, i) => ({ name: `F_${i + 1}`, von: [7, 5.5 - 2 * i] as [number, number], dx: richtungen[i]! * l, dy: 0, farbe: 1 as const, koerper: i })) };
  const reihe = [0, 1, 2].sort((a, b) => laengen[a]! - laengen[b]!).map((i) => `$F_{${i + 1}}$`);
  const k = between(rng, 0, 2);
  const wert = laengen[k]! * je;
  return {
    intro: [{ t: "text", parts: ["An drei Klötzen zieht jeweils eine Kraft. Beachte den Maßstab."] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
    steps: [
      schritt("Ordne die drei Kräfte nach ihrem Betrag.", [ordnenGemischt(rng, reihe, "von klein nach groß")], "Der Betrag steckt in der Länge des Pfeils, nicht in seiner Richtung.", reihe.join(" < ")),
      schritt(`Wie groß ist die Kraft $F_{${k + 1}}$?`, [zahlFeld(wert, "N", { label: `$F_{${k + 1}} =$`, fehler: [{ wert: laengen[k]!, frage: "Das ist die Zahl der Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] })], "Zähle die Kästchen dieses Pfeils und rechne mit dem Maßstab.", `$F_{${k + 1}}$ ist ${laengen[k]} Kästchen lang, also $${deutsch(wert)}$ N.`),
    ],
    context: `kraft-pfeil-lesen 3 ${je}${laengen.join("-")}${richtungen.join("")} ${k}`,
  };
}

function kraftPfeilZeichnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const laenge = between(rng, 2, 6);
    const richt = pick(rng, [
      { text: "nach rechts", dx: laenge, dy: 0, x: 2, y: 2, falsch: ["senkrecht nach oben", "waagerecht nach links"] },
      { text: "nach oben", dx: 0, dy: laenge, x: 4, y: 1, falsch: ["waagerecht nach rechts", "senkrecht nach unten"] },
      { text: "nach links", dx: -laenge, dy: 0, x: 7, y: 2, falsch: ["waagerecht nach rechts", "senkrecht nach oben"] },
      { text: "nach unten", dx: 0, dy: -laenge, x: 4, y: 6, falsch: ["senkrecht nach oben", "waagerecht nach links"] },
    ]);
    const szene: KraftSzene = { breite: 10, hoehe: 7, masstab: { je: 1, einheit: "N" }, koerper: [{ art: "kasten", x: richt.x, y: richt.y, b: 2, h: 1.5, name: "Klotz" }] };
    return {
      intro: [{ t: "text", parts: [`Ein Klotz wird ${richt.text} gezogen.`] }],
      steps: [
        schritt(`Zeichne die Kraft $${deutsch(laenge)}$ N ${richt.text}.`, [ZEICHNE(szene, [{ name: "F", von: [richt.x, richt.y], dx: richt.dx, dy: richt.dy, fest: true }], "1 Kästchen entspricht 1 N")], `Setze die Spitze so, dass der Pfeil ${richt.text} zeigt und die Länge zum Maßstab passt.`, `Der Pfeil beginnt am Klotz und ist $${deutsch(laenge)}$ Kästchen lang.`),

      ],
      context: `kraft-pfeil-zeichnen 1 ${laenge}${richt.text}`,
    };
  }
  if (level === 2) {
    // Betrag und Winkel vorgegeben, die Kästchen ergeben sich aus dem Maßstab
    const je = pick(rng, [1, 2, 5]);
    const lang = pick(rng, [3, 4, 6, 7]);
    const q = pick(rng, [{ sx: 1, sy: 1, text: "nach oben rechts" }, { sx: -1, sy: 1, text: "nach oben links" }, { sx: 1, sy: -1, text: "nach unten rechts" }, { sx: -1, sy: -1, text: "nach unten links" }]);
    const teil = Number((lang / Math.SQRT2).toFixed(3));
    const x = q.sx < 0 ? 9 : 3, y = q.sy < 0 ? 7 : 2;
    const szene: KraftSzene = { breite: 12, hoehe: 9, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x, y, b: 2, h: 1.5, name: "Klotz" }] };
    return {
      intro: [{ t: "text", parts: [`Ein Klotz wird schräg ${q.text} gezogen. Der Pfeil bildet mit der Waagerechten einen Winkel von 45°.`] }],
      steps: [schritt(`Zeichne die Kraft $${deutsch(lang * je)}$ N.`, [ZEICHNE_GENAU(szene, [{ name: "F", von: [x, y], dx: q.sx * teil, dy: q.sy * teil, fest: true }], `1 Kästchen entspricht ${deutsch(je)} N`)],
        "Bei 45° gehst du gleich viele Kästchen zur Seite wie nach oben oder unten. Schräg durch ein Kästchen ist es etwa 1,4 Kästchen weit.",
        `$${deutsch(lang * je)}$ N sind $${lang}$ Kästchen Länge. Bei 45° sind das etwa ${deutsch(Math.round(teil * 2) / 2)} Kästchen zur Seite und ebenso viele ${q.sy > 0 ? "nach oben" : "nach unten"}.`)],
      context: `kraft-pfeil-zeichnen 2 ${lang}${je}${q.text}`,
    };
  }
  // Stufe 3: Maßstab selbst wählen, dann zeichnen (nur ein angebotener Maßstab gibt 3 bis 8 Kästchen)
  const massstaebe = [1, 5, 10, 20, 50, 100, 200, 500];
  const kraft = pick(rng, [30, 40, 60, 80, 150, 200, 300, 400, 600, 800, 1500, 2000]);
  const passend = massstaebe.filter((m) => Number.isInteger(kraft / m) && kraft / m >= 3 && kraft / m <= 8);
  const je = pick(rng, passend);
  const falsch = sample(rng, massstaebe.filter((m) => kraft / m > 12 || kraft / m < 2), 2);
  const dx = kraft / je;
  const nachLinks = rng() < 0.5;
  const x = nachLinks ? 9 : 3;
  const szene: KraftSzene = { breite: 12, hoehe: 5, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x, y: 2, b: 2, h: 1.5, name: "Klotz" }] };
  const richtung = nachLinks ? "nach links" : "nach rechts";
  return {
    intro: [{ t: "text", parts: [`Ein Klotz wird mit $${deutsch(kraft)}$ N ${richtung} gezogen. Das Raster ist 12 Kästchen breit, der Klotz steht 3 Kästchen vom Rand entfernt.`] }],
    steps: [
      schritt("Welchen Maßstab wählst du, damit der Pfeil gut ins Bild passt und deutlich zu sehen ist?", [wahl(rng, `1 Kästchen entspricht ${je} N`, falsch.map((m) => FALSCH(`1 Kästchen entspricht ${m} N`, "Rechne aus, wie viele Kästchen der Pfeil bei diesem Maßstab lang wäre. Passt das ins Raster und kann man es gut sehen?")))],
        "Teile die Kraft durch den Wert eines Kästchens. Das Ergebnis ist die Länge in Kästchen.", `$${deutsch(kraft)}$ N : $${je}$ N $= ${dx}$ Kästchen. Das passt gut.`),
      schritt(`Zeichne die Kraft mit dem Maßstab 1 Kästchen entspricht $${je}$ N.`, [ZEICHNE_GENAU(szene, [{ name: "F", von: [x, 2], dx: nachLinks ? -dx : dx, dy: 0, fest: true }], `1 Kästchen entspricht ${je} N`)],
        "Wie viele Kästchen lang muss der Pfeil sein?", `Der Pfeil zeigt ${richtung} und ist $${dx}$ Kästchen lang.`),
    ],
    context: `kraft-pfeil-zeichnen 3 ${kraft}${je}${richtung}`,
  };
}

/** Buchstabe neben einem Angriffspunkt: eine unsichtbar kleine Platte trägt den Text (sie schreibt ihren Namen 1 Kästchen links ihrer Mitte) */
const marke = (name: string, x: number, y: number): NonNullable<KraftSzene["koerper"]>[number] => ({ art: "platte", x: x + 1, y, b: 0, h: 0, name });

type Seite = "linken" | "rechten" | "oberen" | "unteren";
/** Klotz von 6 bis 10 (waagerecht) und 2 bis 5 (senkrecht) */
function seitenPunkt(rng: Rng, seite: Seite): [number, number] {
  if (seite === "linken") return [6, pick(rng, [2.5, 3, 3.5, 4])];
  if (seite === "rechten") return [10, pick(rng, [2.5, 3, 3.5, 4])];
  return [pick(rng, [7, 8, 9]), seite === "oberen" ? 5 : 2];
}
const AUSSEN: Record<Seite, [number, number]> = { linken: [-0.45, 0.45], rechten: [0.45, 0.45], oberen: [0.5, 0.45], unteren: [0.5, -0.45] };
const BUCHSTABEN = ["A", "B", "C"];
const KLOTZ: NonNullable<KraftSzene["koerper"]>[number] = { art: "kasten", x: 8, y: 3.5, b: 4, h: 3, name: "Klotz" };
const punktSzene = (punkte: { p: [number, number]; seite: Seite; name: string }[], pfeile?: KraftSzene["pfeile"], hoehe = 9): KraftSzene => ({
  breite: 16, hoehe, masstab: { je: 1, einheit: "N" },
  koerper: [KLOTZ, ...punkte.map((q) => marke(q.name, q.p[0] + AUSSEN[q.seite][0], q.p[1] + AUSSEN[q.seite][1]))],
  punkte: punkte.map((q) => q.p),
  ...(pfeile ? { pfeile } : {}),
});
/** drei Punkte an drei verschiedenen Seiten, genau einer an der gesuchten */
function dreiPunkte(rng: Rng, ziel: Seite): { p: [number, number]; seite: Seite; name: string }[] {
  const andere = sample(rng, (["linken", "rechten", "oberen", "unteren"] as const).filter((x) => x !== ziel), 2);
  return sample(rng, [ziel, ...andere], 3).map((seite, i) => ({ seite, p: seitenPunkt(rng, seite), name: BUCHSTABEN[i]! }));
}
const SEIL: Record<"linken" | "rechten" | "oberen", { dx: number; dy: number; richtung: string }> = {
  linken: { dx: -1, dy: 0, richtung: "nach links" },
  rechten: { dx: 1, dy: 0, richtung: "nach rechts" },
  oberen: { dx: 0, dy: 1, richtung: "nach oben" },
};

function kraftAngriffspunkt(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const seite = pick(rng, ["rechten", "linken", "oberen"] as const);
    const punkte = dreiPunkte(rng, seite);
    const richtig = punkte.find((q) => q.seite === seite)!;
    const szene = punktSzene(punkte, undefined, 7);
    return {
      intro: [{ t: "text", parts: [`Ein Seil ist an der ${seite} Seite des Klotzes befestigt und zieht ${SEIL[seite].richtung}.`] }, SZENE(szene.breite, szene.hoehe, undefined, szene.koerper, szene.punkte, szene.masstab)],
      steps: [schritt("An welchem Punkt greift die Kraft an?", [wahl(rng, `Punkt ${richtig.name}`, punkte.filter((q) => q !== richtig).map((q) => FALSCH(`Punkt ${q.name}`, `Punkt ${q.name} liegt an der ${q.seite} Seite. Wo ist das Seil befestigt?`)))], "Die Kraft greift dort an, wo das Seil den Klotz berührt.", `Punkt ${richtig.name} liegt an der ${seite} Seite. Dort greift die Kraft an.`)],
      context: `kraft-angriffspunkt 1 ${seite}${punkte.map((q) => q.seite + q.p.join()).join()}`,
    };
  }
  if (level === 2) {
    const seite = pick(rng, ["rechten", "linken", "oberen"] as const);
    const punkte = dreiPunkte(rng, seite);
    const richtig = punkte.find((q) => q.seite === seite)!;
    const kraft = between(rng, 2, 4);
    const { dx, dy, richtung } = SEIL[seite];
    const szene = punktSzene(punkte);
    return {
      intro: [{ t: "text", parts: [`Ein Seil ist an der ${seite} Seite des Klotzes befestigt und zieht ${richtung}.`] }],
      steps: [schritt(`Zeichne die Kraft $${deutsch(kraft)}$ N am richtigen Angriffspunkt.`, [ZEICHNE(szene, [{ name: "F", von: richtig.p, dx: dx * kraft, dy: dy * kraft }], "1 Kästchen entspricht 1 N")], "Wo berührt das Seil den Klotz? Dort beginnt der Pfeil.", `Der Pfeil beginnt an Punkt ${richtig.name}, zeigt ${richtung} und ist $${deutsch(kraft)}$ Kästchen lang.`)],
      context: `kraft-angriffspunkt 2 ${seite}${kraft}${punkte.map((q) => q.seite + q.p.join()).join()}`,
    };
  }
  // Stufe 3: Pfeil entlang seiner Wirkungslinie verschieben (Ziehen wird Schieben von der Gegenseite, gleiche Linie)
  const kraft = between(rng, 2, 4);
  const zug = pick(rng, ["rechten", "linken"] as const);
  const schub = zug === "rechten" ? "linken" : "rechten";
  // Abstand mindestens 1,5 Kästchen: deutlich mehr als die Toleranz des Angriffspunkts (0,6), sonst gälte der Nachbarpunkt als richtig
  const [yStart, yDaneben] = shuffled(rng, pick(rng, [[2.5, 4], [2.5, 4.5], [3, 4.5]])) as [number, number];
  const xZug = zug === "rechten" ? 10 : 6, xSchub = zug === "rechten" ? 6 : 10;
  const dx = zug === "rechten" ? kraft : -kraft;
  const wohin = zug === "rechten" ? "nach rechts" : "nach links";
  const vonSeite = schub === "linken" ? "von links" : "von rechts";
  const namen = rng() < 0.5 ? ["B", "C"] : ["C", "B"];
  const punkte = [
    { p: [xZug, yStart] as [number, number], seite: zug as Seite, name: "A" },
    { p: [xSchub, yStart] as [number, number], seite: schub as Seite, name: namen[0]! },
    { p: [xSchub, yDaneben] as [number, number], seite: schub as Seite, name: namen[1]! },
  ];
  const szene = punktSzene(punkte, [{ name: "F", von: [xZug, yStart], dx, dy: 0, farbe: 1, koerper: 0 }], 7);
  const ohnePfeil = punktSzene(punkte, [], 7);
  return {
    intro: [{ t: "text", parts: [`An Punkt A zieht ein Seil den Klotz mit $${deutsch(kraft)}$ N ${wohin}. Die Gerade, auf der der Pfeil liegt, heißt Wirkungslinie.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, szene.punkte, szene.masstab)],
    steps: [
      schritt(`Statt zu ziehen, soll nun ${vonSeite} geschoben werden. Zeichne eine Kraft, die genauso wirkt wie die Kraft des Seils.`, [ZEICHNE(ohnePfeil, [{ name: "F", von: [xSchub, yStart], dx, dy: 0 }], "1 Kästchen entspricht 1 N")],
        "Verlängere den Pfeil des Seils in Gedanken. Welcher Punkt der anderen Seite liegt auf dieser Geraden?", `Punkt ${namen[0]} liegt auf der Wirkungslinie. Der Pfeil beginnt dort, zeigt ${wohin} und ist $${deutsch(kraft)}$ Kästchen lang.`),
      schritt("Was ändert sich an der Wirkung auf den Klotz?", [wahl(rng, "Die Wirkung bleibt gleich.", [
        FALSCH("Die Wirkung wird größer.", "Vergleiche Betrag, Richtung und Wirkungslinie. Was davon hat sich geändert?"),
        FALSCH("Der Klotz bewegt sich anders herum.", "In welche Richtung zeigt dein neuer Pfeil?"),
      ])], "Was ist an der Kraft gleich geblieben: Betrag, Richtung, Wirkungslinie?", "Betrag, Richtung und Wirkungslinie sind gleich. Entlang der Wirkungslinie verschoben bleibt die Wirkung gleich."),
    ],
    context: `kraft-angriffspunkt 3 ${zug}${kraft}${yStart}${yDaneben}${namen[0]}`,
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
    // ohne Maßstabszeile und Schrift im Körper, damit die kleinen Bildkarten lesbar bleiben
    const bild = (r: Richtung): Content => {
      const [ex, ey] = VEK[r];
      const dx = ex * (ey ? 1.5 : 2), dy = ey * (ex ? 1.5 : 2);
      return SZENE(5, 5, [{ name: "F", von: [2.5, 2.5], dx, dy, farbe: 1, koerper: 0 }], [{ art: "kasten", x: 2.5, y: 2.5, b: 1.4, h: 1.1 }], undefined, { je: 0, einheit: "N" });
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
    // nur waagerechte und senkrechte Pfeile: ihre Länge lässt sich abzählen; der Maßstab ist nicht 1 N
    const p = pick(rng, PFEILRICHTUNGEN.filter((q) => q.dx === 0 || q.dy === 0));
    const je = pick(rng, [2, 5, 10]);
    const laenge = Math.abs(p.dx + p.dy);
    const x = p.dx < 0 ? 7 : 3, y = p.dy < 0 ? 6 : p.dy > 0 ? 2 : 4;
    const szene: KraftSzene = { breite: 10, hoehe: 8, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x, y, b: 2, h: 1.5, name: "Klotz" }], pfeile: [{ name: "F", von: [x, y], dx: p.dx, dy: p.dy, farbe: 1, koerper: 0 }] };
    const [gegen, quer] = GEGEN[p.richtig];
    const betrag = laenge * je;
    return {
      intro: [{ t: "text", parts: ["Der Pfeil zeigt eine Kraft auf den Klotz."] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [schritt("Welche Beschreibung passt zum Pfeil?", [wahl(rng, `${betrag} N ${p.richtig}`, [
        FALSCH(`${betrag} N ${gegen}`, "Schau auf die Spitze: Wohin zeigt sie?"),
        FALSCH(`${laenge} N ${p.richtig}`, "Wie viel Newton gehören zu einem Kästchen?"),
        FALSCH(`${betrag} N ${quer}`, "Schau auf die Spitze: Wohin zeigt sie?"),
      ])], "Die Länge gibt mit dem Maßstab den Betrag an, die Spitze die Richtung.", `Der Pfeil ist ${laenge} Kästchen lang und zeigt ${p.richtig}: ${betrag} N ${p.richtig}.`)],
      context: `kraft-sprache-grafik 2 ${p.text.slice(0, 20)} ${je}`,
    };
  }
  // Stufe 3: die Kraft aus dem Text selbst einzeichnen (Angriffspunkt, Richtung, Länge)
  const s = pick(rng, KRAFT_SZENEN);
  const betrag = pick(rng, s.betraege);
  const lang = betrag / s.je;
  const szene: KraftSzene = { breite: 14, hoehe: 12, masstab: { je: s.je, einheit: "N" }, koerper: [{ art: "kasten", x: 7, y: 6, b: 4, h: 3, name: s.name }], punkte: Object.values(ORTE) };
  const von = ORTE[s.ort];
  return {
    intro: [{ t: "text", parts: [s.text(`$${betrag}$ N`)] }],
    steps: [schritt(`Zeichne die Kraft auf ${s.koerper} ein. Die Punkte zeigen mögliche Angriffspunkte.`, [ZEICHNE(szene, [{ name: "F", von, dx: s.richtung[0] * lang, dy: s.richtung[1] * lang }], `1 Kästchen entspricht ${s.je} N`)],
      "Prüfe nacheinander: Wo wirkt die Kraft auf den Körper? Wohin zeigt sie? Wie viele Kästchen sind es?",
      `Der Pfeil beginnt ${s.ort === "mitte" ? "in der Mitte" : s.ort}, zeigt ${s.wie} und ist $${lang}$ Kästchen lang.`)],
    context: `kraft-sprache-grafik 3 ${s.name} ${betrag}`,
  };
}

// ---------------------------------------------------------------------------
// 3.4 Masse ist träge

const TRAEGHEIT = [
  { text: "Ein Tischtuch wird weggezogen, das Geschirr bleibt stehen.", korb: 0, frage: "Stand das Geschirr vorher still oder bewegte es sich?" },
  { text: "Der Teppich wird geklopft und schwingt weg, der Staub bleibt zurück.", korb: 0, frage: "War der Staub vor dem Schlag in Bewegung?" },
  { text: "Du schüttelst den Ast ruckartig, der Apfel bleibt zurück und reißt ab.", korb: 0, frage: "Was tat der Apfel, bevor der Ast losschwang?" },
  { text: "Beim Anfahren wird ein Fahrgast in den Sitz gedrückt.", korb: 0, frage: "Was tat der Körper des Fahrgastes vor dem Anfahren?" },
  { text: "Die Karte wird weggeschnippt, die Münze darauf fällt ins Glas.", korb: 0, frage: "Bewegte sich die Münze, bevor die Karte weg war?" },
  { text: "Du reißt schnell ein Blatt ab, die schwere Küchenrolle dreht sich kaum.", korb: 0, frage: "Drehte sich die Rolle vorher?" },
  { text: "Ein ruhendes Boot kommt erst mit kräftigen Ruderschlägen in Fahrt.", korb: 0, frage: "War das Boot am Anfang in Bewegung?" },
  { text: "Der Bus bremst, der Fahrgast fällt nach vorn.", korb: 1, frage: "Bewegte sich der Fahrgast schon vor dem Bremsen?" },
  { text: "Der Hammerstiel stoppt am Boden, der Kopf rutscht fester auf.", korb: 1, frage: "Bewegte sich der Kopf, bevor der Stiel stoppte?" },
  { text: "Ein Puck gleitet nach dem Schuss über glattes Eis.", korb: 1, frage: "Ist der Puck nach dem Schuss in Ruhe?" },
  { text: "Das Skateboard stoppt am Bordstein, der Fahrer fliegt nach vorn.", korb: 1, frage: "Was tat der Fahrer, bevor das Brett stoppte?" },
  { text: "Eine Raumsonde fliegt ohne Antrieb immer weiter.", korb: 1, frage: "Steht die Sonde, wenn der Antrieb aus ist?" },
  { text: "Eine Kugel verlässt die Kurve der Bahn und rollt geradeaus.", korb: 1, frage: "Rollte die Kugel schon, bevor die Kurve endete?" },
  { text: "Ein Radfahrer bremst scharf und wird über den Lenker geworfen.", korb: 1, frage: "Bewegte sich der Radfahrer vor dem Bremsen?" },
] as const;
const TRAEGHEIT_KOERBE = ["Der Körper bleibt in Ruhe.", "Der Körper bewegt sich weiter."];

function traegheitErkennen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = koerbe(rng, TRAEGHEIT_KOERBE, TRAEGHEIT, 6, Object.fromEntries(TRAEGHEIT.map((p) => [p.text, p.frage])));
    return {
      intro: [{ t: "text", parts: ["Was zeigt jede Beobachtung? Ordne zu."] }],
      steps: [schritt("Ziehe jede Beobachtung in den passenden Korb.", [k], "Überlege bei jeder Karte: Was tat der Körper, kurz bevor etwas passiert ist?", "Ein träger Körper behält, was er gerade tut: Ein ruhender bleibt in Ruhe, ein bewegter bewegt sich weiter.")],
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
  if (level === 1) {
    const koerper = [
      { name: "ein Bleistift", m: 0.01 }, { name: "ein Tischtennisball", m: 0.003 }, { name: "ein Tennisball", m: 0.06 }, { name: "ein Fußball", m: 0.4 },
      { name: "ein gefüllter Schulrucksack", m: 7 }, { name: "ein Fahrrad mit Fahrer", m: 85 }, { name: "ein Kleinwagen", m: 1100 },
      { name: "ein beladener Lkw", m: 24000 }, { name: "ein Güterzug", m: 1500000 }, { name: "ein Frachtschiff", m: 50000000 },
    ];
    // drei Körper, deren Massen sich jeweils mindestens um das Zweieinhalbfache unterscheiden und nicht zu weit auseinanderliegen
    const sortiert = [...koerper].sort((a, b) => a.m - b.m);
    const tripel: (typeof koerper)[] = [];
    for (let i = 0; i < sortiert.length; i++) for (let j = i + 1; j < sortiert.length; j++) for (let k = j + 1; k < sortiert.length; k++) {
      const t = [sortiert[i]!, sortiert[j]!, sortiert[k]!];
      if (t[1]!.m / t[0]!.m >= 2.5 && t[2]!.m / t[1]!.m >= 2.5 && k - i <= 4) tripel.push(t);
    }
    const drei = pick(rng, tripel);
    const namen = drei.map((k) => k.name[0]!.toUpperCase() + k.name.slice(1));
    return {
      intro: [{ t: "text", parts: ["Alle drei Körper bewegen sich gleich schnell und sollen gleich schnell angehalten werden."] }],
      steps: [schritt("Ordne die Körper nach ihrer Trägheit: den am wenigsten trägen zuerst.", [ordnenGemischt(rng, namen, "von wenig träge nach sehr träge")],
        "Wovon hängt die Trägheit eines Körpers ab? Schätze das für jeden der drei.", `Je größer die Masse, desto träger ist der Körper. Von wenig nach sehr träge: ${drei.map((k) => k.name).join(", ")}.`)],
      context: `traegheit-masse 1 ${drei.map((k) => k.name).join("|")}`,
    };
  }
  if (level === 2) {
    // [Szene, Satzanfang nach „desto“, Antwort bei mehr Masse, Antwort bei weniger Masse]
    const faelle: [szene: string, ding: string, vor: string, mehr: string, weniger: string, nach: string][] = [
      ["Ein Einkaufswagen wird aus dem Stand angeschoben.", "des Wagens", "desto", "mehr", "weniger", "Kraft braucht man, um ihn gleich schnell in Fahrt zu bringen."],
      ["Ein Ball fliegt auf deine Hände zu.", "des Balls", "desto", "schwerer", "leichter", "lässt er sich stoppen."],
      ["Ein Zug fährt mit derselben Lok an.", "des Zuges", "desto", "länger", "kürzer", "dauert das Anfahren."],
      ["Ein Lkw bremst mit derselben Bremskraft.", "des Lkw", "desto", "länger", "kürzer", "ist der Bremsweg."],
      ["Ein Boot wird mit dem Paddel gedreht.", "des Bootes", "desto", "schwerer", "leichter", "ändert es seine Richtung."],
      ["Ein Schlitten wird auf ebenem Eis gezogen.", "des Schlittens", "desto", "weniger", "stärker", "ändert sich seine Geschwindigkeit bei gleicher Kraft."],
      ["Ein Asteroid soll von seiner Bahn abgelenkt werden.", "des Asteroiden", "desto", "schwerer", "leichter", "lässt sich seine Bahn ändern."],
      ["Eine Kiste rutscht über eine glatte Rampe und soll gebremst werden.", "der Kiste", "desto", "mehr", "weniger", "Kraft ist nötig, um sie gleich schnell zum Stehen zu bringen."],
      ["Ein Spielzeugauto wird mit dem Finger angestoßen.", "des Autos", "desto", "weniger", "mehr", "ändert sich seine Geschwindigkeit bei gleich starkem Stoß."],
      ["Eine Tür wird mit gleicher Kraft aufgestoßen.", "der Tür", "desto", "langsamer", "schneller", "kommt sie in Bewegung."],
    ];
    const fall = pick(rng, faelle);
    const groesser = rng() < 0.5;
    const [szene, ding, , mehr, weniger, nach] = fall;
    const richtig = groesser ? mehr : weniger;
    const gegen = groesser ? weniger : mehr;
    return {
      intro: [{ t: "text", parts: [szene] }],
      steps: [schritt("Vervollständige den Satz.", [{ t: "text", parts: [`Je ${groesser ? "größer" : "kleiner"} die Masse ${ding}, desto `, selectGap(rng, richtig, [
        FALSCH(gegen, `Ist der Körper mit ${groesser ? "größerer" : "kleinerer"} Masse träger oder weniger träge? Was heißt das für die Änderung seiner Bewegung?`),
        FALSCH("unverändert", "Ändert sich die Trägheit, wenn sich die Masse ändert? Was folgt daraus für die Bewegung?"),
      ]), " ", nach] } as Content],
        "Ist der Körper mit dieser Masse träger oder weniger träge als vorher? Was bedeutet das für die Änderung seiner Bewegung?",
        `Je ${groesser ? "größer" : "kleiner"} die Masse, desto ${groesser ? "größer" : "kleiner"} ist die Trägheit: desto ${richtig} ${nach}`)],
      context: `traegheit-masse 2 ${szene.slice(0, 24)} ${groesser}`,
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

/** Fehlvorstellung „Ohne Kraft bleibt ein Körper stehen“ (Katalog): Stufe 1 drei Aussagen prüfen (eine nur halb richtig),
 *  Stufe 2 Aussage prüfen und die bremsende Kraft einzeichnen, Stufe 3 die Begründung ordnen. */
interface TraegFall { thema: string; richtig: string; halb: [string, string]; falsch: [string, string]; hint: string }
const FEHLVORSTELLUNG: TraegFall[] = [
  { thema: "Eine Kugel rollt über den Boden und wird langsamer. Warum?", richtig: "Die Reibung bremst sie, ohne Reibung bliebe sie gleich schnell.", halb: ["Die Reibung bremst sie, aber auch ohne Reibung hielte sie bald an.", "Der Anfang passt. Was sollte die Kugel anhalten, wenn nichts sie bremst?"], falsch: ["Die Kraft vom Anstoß ist nach einer Weile aufgebraucht.", "Wirkt nach dem Anstoß noch eine Kraft nach vorn, die weniger werden könnte?"], hint: "Was passiert mit einer Kugel auf einer sehr glatten Bahn?" },
  { thema: "Ein Puck gleitet auf Eis sehr weit, auf Asphalt nur kurz. Warum?", richtig: "Auf Asphalt bremst die Reibung stärker als auf Eis.", halb: ["Auf Asphalt bremst mehr Reibung, und auf Eis schiebt ihn eine Kraft weiter.", "Der Anfang passt. Wer sollte den Puck auf dem Eis noch schieben?"], falsch: ["Auf Eis ist der Puck leichter als auf Asphalt.", "Ändert sich der Puck, wenn er den Untergrund wechselt?"], hint: "Was unterscheidet die beiden Untergründe?" },
  { thema: "Ein Radfahrer hört auf zu treten. Warum rollt er noch ein Stück weiter?", richtig: "Er behält seine Bewegung bei, bis Kräfte sie ändern.", halb: ["Er behält seine Bewegung bei, weil ihn der Schwung als Kraft schiebt.", "Der Anfang passt. Ist Schwung eine Kraft, die von außen auf das Rad wirkt?"], falsch: ["Die Pedale treiben das Rad noch eine Weile an.", "Niemand tritt mehr. Woher sollte dann eine Antriebskraft kommen?"], hint: "Braucht ein Körper eine Kraft, um weiterzufahren?" },
  { thema: "Ein Auto rollt ohne Gas auf ebener Straße und wird langsamer. Warum?", richtig: "Reibung und Luft bremsen es, sonst rollte es gleich schnell weiter.", halb: ["Reibung und Luft bremsen es, und ohne Motor stoppt jedes Auto von selbst.", "Der Anfang passt. Hält ein Körper wirklich von selbst an, ohne dass etwas bremst?"], falsch: ["Ohne Gas fehlt die Kraft, die jede Bewegung braucht.", "Braucht eine Bewegung mit gleicher Geschwindigkeit überhaupt eine Kraft?"], hint: "Welche Kräfte wirken gegen die Fahrtrichtung?" },
  { thema: "Ein Schlitten gleitet auf ebenem Schnee aus und bleibt stehen. Warum?", richtig: "Die Reibung auf dem Schnee bremst ihn ab.", halb: ["Die Reibung bremst ihn, bis die Kraft vom Anschieben aufgebraucht ist.", "Der Anfang passt. Nimmt der Schlitten eine Kraft mit, die sich aufbrauchen kann?"], falsch: ["Die Anschubkraft ist aufgebraucht.", "Wirkt die Anschubkraft noch, wenn niemand mehr schiebt?"], hint: "Welche Kraft wirkt während des Gleitens gegen die Bewegung?" },
  { thema: "Ein Stein liegt auf ebenem Boden. Warum bleibt er liegen?", richtig: "Die Kräfte an ihm heben sich auf, also bleibt er in Ruhe.", halb: ["Er bleibt in Ruhe, weil auf ihn gar keine Kraft wirkt.", "Er bleibt tatsächlich in Ruhe. Zieht die Erde nicht trotzdem an ihm?"], falsch: ["Ein Stein hat keine Trägheit, deshalb bewegt er sich nicht.", "Jeder Körper mit Masse ist träge. Was bedeutet das für einen ruhenden Stein?"], hint: "Welche Kräfte wirken auf den Stein, und wie groß sind sie zusammen?" },
  { thema: "Ein Gleiter auf der Luftkissenbahn wird kurz angestoßen. Was passiert danach?", richtig: "Er gleitet fast gleich schnell weiter, weil kaum etwas bremst.", halb: ["Er gleitet fast gleich schnell weiter, weil der Stoß ihn dauernd antreibt.", "Die Beobachtung passt. Wirkt der Stoß noch, wenn die Hand schon weg ist?"], falsch: ["Er wird gleich wieder langsamer, weil ihn nichts schiebt.", "Braucht der Gleiter eine Kraft, um seine Geschwindigkeit zu behalten?"], hint: "Gibt es auf der Luftkissenbahn eine Kraft, die stark bremst?" },
  { thema: "Eine Bowlingkugel rollt auf der glatten Bahn fast gleich schnell. Warum?", richtig: "Kaum etwas bremst sie, also ändert sich die Bewegung wenig.", halb: ["Kaum etwas bremst sie, und der Wurf schiebt sie trotzdem weiter an.", "Der Anfang passt. Wirkt die Hand noch auf die Kugel, wenn sie rollt?"], falsch: ["Schwere Kugeln werden gar nicht gebremst.", "Auch eine Bowlingkugel bleibt irgendwann liegen. Liegt es an ihrer Masse allein?"], hint: "Welche Kräfte wirken nach dem Loslassen längs der Bahn?" },
];
/** Stufe 2: Körper, die gebremst werden; „wer“ steht im Satz, „name“ im Bild. „je“ = Kraft je Kästchen, passend zum Körper; „kraft“ = Satz mit dem Betrag (erst in Schritt 2) */
const BREMSFAELLE: { fall: number; wer: string; name: string; art: "kasten" | "kugel"; je: number; kraft: (wert: string) => string }[] = [
  { fall: 0, wer: "Die Kugel", name: "Kugel", art: "kugel", je: 0.1, kraft: (w) => `Die Reibungskraft auf die Kugel beträgt ${w}.` },
  { fall: 1, wer: "Der Puck", name: "Puck", art: "kasten", je: 0.2, kraft: (w) => `Auf dem Asphalt beträgt die Reibungskraft auf den Puck ${w}.` },
  { fall: 3, wer: "Das Auto", name: "Auto", art: "kasten", je: 100, kraft: (w) => `Reibung und Luft bremsen mit ${w}.` },
  { fall: 4, wer: "Der Schlitten", name: "Schlitten", art: "kasten", je: 10, kraft: (w) => `Die Reibungskraft auf den Schlitten beträgt ${w}.` },
];
const BEGRUENDUNG_ORDNEN: { thema: string; kette: string[] }[] = [
  { thema: "Ein Puck gleitet nach dem Schlag weit über das Eis.", kette: ["Der Schläger schiebt den Puck an und macht ihn schnell.", "Der Puck löst sich vom Schläger, die Kraft nach vorn endet.", "Gegen die Fahrt wirkt nur noch eine kleine Reibungskraft.", "Der Puck wird kaum langsamer und kommt weit."] },
  { thema: "Ein Schlitten wird losgelassen und kommt nach einer Weile zum Stehen.", kette: ["Ein Kind zieht den Schlitten und macht ihn schnell.", "Das Kind lässt los, die Zugkraft endet.", "Längs des Weges wirkt nur noch die Reibung gegen die Fahrt.", "Der Schlitten wird immer langsamer und bleibt stehen."] },
  { thema: "Ein Radfahrer hält mit Treten seine Geschwindigkeit.", kette: ["Reibung und Luft bremsen das Rad.", "Allein würden diese Kräfte das Rad langsamer machen.", "Die Beine treiben das Rad genauso stark nach vorn an.", "Alle Kräfte heben sich auf, die Geschwindigkeit bleibt gleich."] },
  { thema: "Eine Kugel rollt auf einem Teppich nur kurz, auf Parkett weit.", kette: ["Du stößt die Kugel an und lässt sie los.", "Nun bremst nur noch die Reibung des Bodens.", "Auf dem Teppich ist diese Reibung größer als auf dem Parkett.", "Auf dem Teppich wird die Kugel schneller langsam."] },
  { thema: "Eine Raumsonde fliegt weit weg von allen Planeten mit ausgeschaltetem Antrieb.", kette: ["Der Antrieb beschleunigt die Sonde und wird abgeschaltet.", "Im leeren Raum gibt es weder Reibung noch Luft.", "Auf die Sonde wirkt also keine bremsende Kraft.", "Die Sonde behält ihre Geschwindigkeit und fliegt immer weiter."] },
  { thema: "Ein Auto ohne Gas wird auf ebener Straße langsamer.", kette: ["Die Fahrerin nimmt den Fuß vom Gas, der Antrieb endet.", "Reibung und Luft wirken aber weiter gegen die Fahrt.", "Diese Kräfte verringern die Geschwindigkeit nach und nach.", "Das Auto rollt immer langsamer und hält schließlich."] },
  { thema: "Ein Buch wird über den Tisch geschoben und bleibt nach dem Loslassen liegen.", kette: ["Deine Hand schiebt das Buch in Bewegung.", "Du nimmst die Hand weg, die Schiebekraft endet.", "Nun bremst die Reibung am Tisch das Buch ab.", "Das Buch kommt nach kurzem Weg zur Ruhe."] },
  { thema: "Ein Gleiter auf der Luftkissenbahn gleitet nach dem Anstoß fast gleich schnell.", kette: ["Aus kleinen Löchern in der Bahn strömt Luft.", "Die Luft hebt den Gleiter an und trennt ihn von der Bahn.", "Zwischen Gleiter und Bahn gibt es daher kaum Reibung.", "Nach einem Anstoß ändert sich seine Geschwindigkeit fast nicht."] },
  { thema: "Ein Fahrgast fällt nach vorn, wenn der Bus bremst.", kette: ["Bus und Fahrgast fahren gleich schnell.", "Der Bus bremst, die Bremskraft wirkt nicht direkt auf den Fahrgast.", "Der Körper des Fahrgastes behält zunächst seine Geschwindigkeit.", "Der Fahrgast ist schneller als der Bus und fällt nach vorn."] },
  { thema: "Ein Kind wird beim Anfahren in den Sitz gedrückt.", kette: ["Auto und Kind sind zunächst in Ruhe.", "Das Auto fährt los und der Sitz bewegt sich nach vorn.", "Der träge Körper des Kindes bleibt kurz zurück.", "Der Sitz drückt gegen den Rücken und nimmt das Kind mit."] },
  { thema: "Ein Glas bleibt stehen, wenn man das Tischtuch ruckartig wegzieht.", kette: ["Das Glas steht ruhig auf dem Tuch.", "Das Tuch wird sehr schnell weggezogen.", "In der kurzen Zeit ändert die kleine Reibungskraft die Bewegung des Glases kaum.", "Das Glas bleibt fast an seiner Stelle."] },
  { thema: "Eine Münze fällt ins Glas, wenn die Karte darunter weggeschnippt wird.", kette: ["Die Münze liegt ruhig auf der Karte über dem Glas.", "Der Finger stößt die Karte waagerecht weg.", "Die träge Münze bewegt sich dabei kaum zur Seite.", "Ohne Unterlage zieht die Erde sie nach unten ins Glas."] },
  { thema: "Ein lockerer Hammerkopf sitzt fester, nachdem man den Stiel auf den Boden gestoßen hat.", kette: ["Hammerkopf und Stiel bewegen sich gemeinsam nach unten.", "Der Stiel trifft auf den Boden und stoppt.", "Der träge Kopf bewegt sich noch ein Stück weiter.", "Der Kopf rutscht tiefer auf den Stiel und sitzt fester."] },
  { thema: "Ein Radfahrer fliegt über den Lenker, als er nur vorn scharf bremst.", kette: ["Rad und Fahrer rollen mit derselben Geschwindigkeit.", "Die Vorderbremse stoppt das Rad fast sofort.", "Auf den Oberkörper wirkt dabei nur wenig Bremskraft.", "Der Körper bewegt sich weiter und kippt über den Lenker."] },
  { thema: "Matsch fliegt von einem drehenden Fahrradreifen weg.", kette: ["Der Matsch klebt am Reifen und läuft mit ihm im Kreis.", "Der Reifen dreht sich so schnell, dass die Haftung nicht mehr reicht.", "Der Matsch löst sich, nun lenkt ihn der Reifen nicht mehr ab.", "Er fliegt in der Richtung weiter, die er gerade hatte."] },
  { thema: "Ein volles Tablett wird angeschoben, und der Saft schwappt nach hinten.", kette: ["Tablett, Glas und Saft stehen still.", "Du schiebst das Tablett ruckartig nach vorn.", "Der träge Saft bleibt zunächst zurück.", "Am hinteren Rand des Glases steigt der Saft hoch."] },
  { thema: "Ein beladener Einkaufswagen lässt sich schwerer anhalten als ein leerer.", kette: ["Im beladenen Wagen liegt viel mehr Masse.", "Mehr Masse bedeutet mehr Trägheit.", "Dieselbe Bremskraft ändert die Geschwindigkeit deshalb weniger.", "Der volle Wagen braucht länger, bis er steht."] },
  { thema: "Ein Kind springt in einem gleichmäßig fahrenden Zug hoch und landet an derselben Stelle.", kette: ["Das Kind fährt mit derselben Geschwindigkeit wie der Zug.", "Beim Absprung stößt es sich nur senkrecht nach oben ab.", "In der Luft behält es seine Geschwindigkeit nach vorn.", "Es kommt genau so weit nach vorn wie der Boden unter ihm."] },
  { thema: "Ein Hund schüttelt sich, und Wassertropfen fliegen davon.", kette: ["Das nasse Fell schwingt samt Tropfen zu einer Seite.", "Das Fell stoppt und kehrt plötzlich um.", "Die trägen Tropfen bewegen sich in der alten Richtung weiter.", "Sie lösen sich vom Fell und fliegen durch die Luft."] },
  { thema: "Ein Ball im Bus rollt nach vorn, wenn der Bus bremst.", kette: ["Der Ball liegt lose im Bus und fährt mit ihm mit.", "Der Bus wird durch die Bremsen langsamer.", "Der Ball wird dabei kaum gebremst.", "Er ist nun schneller als der Bus und rollt nach vorn."] },
  { thema: "Ketchup kommt aus der Flasche, wenn man sie ruckartig nach unten bewegt und stoppt.", kette: ["Du bewegst die offene Flasche schnell nach unten.", "Die Hand stoppt die Flasche plötzlich.", "Der träge Ketchup bewegt sich in der Flasche weiter.", "Er gelangt zur Öffnung und kommt heraus."] },
  { thema: "Ein Skateboard bleibt am Bordstein hängen, und der Fahrer fliegt nach vorn.", kette: ["Brett und Fahrer rollen zusammen auf den Bordstein zu.", "Der Bordstein hält das Brett plötzlich fest.", "Auf den Körper des Fahrers wirkt diese Kraft kaum.", "Er bewegt sich weiter und verlässt das Brett nach vorn."] },
];

/** „Wer hat recht?“ mit drei Aussagen; der Lösungsweg nennt nur die richtige */
const traegWahl = (rng: Rng, fall: TraegFall): Step =>
  schritt(fall.thema, [wahl(rng, fall.richtig, [FALSCH(...fall.halb), FALSCH(...fall.falsch)])], fall.hint, fall.richtig);

function traegheitFehlvorstellung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [a, b] = sample(rng, FEHLVORSTELLUNG, 2) as [TraegFall, TraegFall];
    return { intro: [{ t: "text", parts: ["Wer hat recht? Wähle bei jeder Frage die Aussage, die ganz stimmt."] }], steps: [traegWahl(rng, a), traegWahl(rng, b)], context: `traegheit-fehlvorstellung 1 ${a.thema.slice(0, 20)}|${b.thema.slice(0, 20)}` };
  }
  if (level === 2) {
    const b = pick(rng, BREMSFAELLE);
    const nachRechts = rng() < 0.5;
    const n = between(rng, 2, 4);
    const von: [number, number] = [6, 2.5];
    const dx = nachRechts ? -n : n;
    const szene: KraftSzene = { breite: 12, hoehe: 5, masstab: { je: b.je, einheit: "N" }, koerper: [{ art: b.art, x: von[0], y: von[1], b: b.name === "Schlitten" ? 3 : 2, h: 1.6, ...(b.art === "kasten" ? { name: b.name } : {}) }] };
    const zeichnen = { t: "kraftpfeile", szene, draw: { gap: "kraftpfeile", modus: "zeichnen", ziele: [{ name: "F_R", von, dx, dy: 0, fest: true }], masstab: `1 Kästchen entspricht ${deutsch(b.je)} N`, fehler: [{ pfeil: 0, dx: -dx, dy: 0, message: "Zeigt die Kraft in Fahrtrichtung, würde der Körper schneller. Was passiert hier?", tag: "in Fahrtrichtung" }] } } as Content;
    const wert = Number((n * b.je).toFixed(2));
    return {
      intro: [{ t: "text", parts: [`${b.wer} bewegt sich nach ${nachRechts ? "rechts" : "links"} und wird langsamer.`] }],
      steps: [
        traegWahl(rng, FEHLVORSTELLUNG[b.fall]!),
        schritt(`${b.kraft(`$${deutsch(wert).replace(",", "{,}")}\\,\\mathsf{N}$`)} Zeichne diese Kraft ein.`, [zeichnen], "In welche Richtung muss eine Kraft wirken, damit der Körper langsamer wird? Wie viel Newton gehören zu einem Kästchen?", `Die Kraft wirkt gegen die Fahrtrichtung, also nach ${nachRechts ? "links" : "rechts"}, und ist ${n} Kästchen lang.`),
      ],
      context: `traegheit-fehlvorstellung 2 ${b.name} ${nachRechts} ${n}`,
    };
  }
  const k = pick(rng, BEGRUENDUNG_ORDNEN);
  return {
    intro: [{ t: "text", parts: [k.thema, "Erkläre die Beobachtung."] }],
    steps: [schritt("Ordne die Sätze zu einer Begründung.", [ordnenGemischt(rng, k.kette, "vom Anfang bis zur Folge")], "Was geschieht zuerst mit dem Körper? Welche Kraft wirkt danach auf ihn, und was folgt daraus für seine Bewegung?", k.kette.join("\n"))],
    context: `traegheit-fehlvorstellung 3 ${k.thema.slice(0, 30)}`,
  };
}

/** traegheit-sicherheit (Katalog): Stufe 1 Schutzmaßnahme zuordnen, Stufe 2 Wirkung mit Trägheit begründen, Stufe 3 Risiken abwägen (Mehrfachauswahl) */
const SICHER_PAARE = [
  { links: "Sicherheitsgurt", rechts: "verhindert, dass dein Körper beim Aufprall weiterfliegt", grund: "Wann wird dein Körper vom Gurt gebraucht? Was würde er ohne ihn tun?" },
  { links: "Kopfstütze", rechts: "nimmt den Kopf mit, wenn das Auto von hinten gestoßen wird", grund: "Wo sitzt die Kopfstütze? Bei welchem Stoß kann sie den Kopf berühren?" },
  { links: "Airbag", rechts: "fängt Kopf und Brust vor dem Lenkrad weich auf", grund: "Wo öffnet sich der Airbag? Welche Körperteile treffen dort auf?" },
  { links: "Sicherheitsabstand", rechts: "verhindert, dass du auffährst, wenn der Vordere bremst", grund: "Der Abstand liegt zwischen zwei Fahrzeugen. Wozu braucht man diesen Weg?" },
  { links: "Spanngurte", rechts: "halten die Ladung fest, wenn der Lkw langsamer wird", grund: "Woran befestigt man Spanngurte? Was würde sich sonst bewegen?" },
  { links: "Knautschzone", rechts: "lässt das Auto beim Aufprall weniger ruckartig anhalten", grund: "Die Knautschzone ist ein Teil des Autos, der sich verformen kann. Was ändert das am Anhalten?" },
  { links: "Haltestange im Bus", rechts: "gibt dir beim Anfahren die Kraft, die dich mitnimmt", grund: "Wer hält sich an der Stange fest? Wann braucht sein Körper eine Kraft?" },
  { links: "Netz im Kofferraum", rechts: "hält loses Gepäck hinter den Sitzen zurück", grund: "Wo ist das Netz gespannt? Was liegt dahinter?" },
];
const SICHER_BEGRUENDEN: Frage[] = [
  { frage: "Warum schützt ein Sicherheitsgurt bei einem Aufprall von vorn?", richtig: "Er übt die Kraft aus, die dich bremst.", falsch: [FALSCH("Er hält die Trägheitskraft nach vorn auf.", "Trägheit ist keine Kraft, die nach vorn drückt. Was muss passieren, damit dein Körper langsamer wird?"), FALSCH("Er sorgt dafür, dass keine Kraft wirkt.", "Ganz ohne Kraft ändert sich keine Bewegung. Was würde dein Körper dann tun?")], hint: "Was macht der Körper beim Aufprall, wenn ihn nichts hält?", erklaerung: "Der Körper ist träge und bewegt sich weiter nach vorn. Der Gurt übt eine Kraft nach hinten aus und bremst ihn mit dem Auto ab." },
  { frage: "Warum ist ungesicherte Ladung im Auto bei einer Vollbremsung gefährlich?", richtig: "Sie bewegt sich beim Bremsen weiter.", falsch: [FALSCH("Die Bremsen schleudern sie nach vorn.", "Die Bremsen wirken auf die Räder. Wirkt auf lose Ladung überhaupt eine große Kraft?"), FALSCH("Ihr Schwung schiebt sie als Kraft an.", "Schwung ist keine Kraft. Was macht ein Körper, auf den kaum eine Kraft wirkt?")], hint: "Was macht die Ladung, wenn das Auto plötzlich langsamer wird?", erklaerung: "Die Ladung ist träge und behält ihre Geschwindigkeit. Sie bewegt sich nach vorn, bis etwas sie aufhält." },
  { frage: "Wie schützt eine Kopfstütze bei einem Auffahrunfall von hinten?", richtig: "Sie nimmt den Kopf mit nach vorn.", falsch: [FALSCH("Sie fängt den Kopf vor dem Lenkrad ab.", "Die Kopfstütze ist hinter dem Kopf. In welche Richtung wird das Auto gestoßen?"), FALSCH("Sie leitet die Trägheit des Kopfes ab.", "Trägheit gehört zur Masse und lässt sich nicht ableiten. Was muss auf den Kopf wirken, damit er schneller wird?")], hint: "Der Sitz wird plötzlich nach vorn gestoßen. Was macht der Kopf?", erklaerung: "Der träge Kopf bliebe zurück, während der Rumpf nach vorn gestoßen wird. Die Kopfstütze nimmt ihn mit." },
  { frage: "Warum muss man sich in einem anfahrenden Bus festhalten?", richtig: "Dein Körper bleibt sonst zurück.", falsch: [FALSCH("Eine Kraft drückt dich sonst nach hinten.", "Wer sollte dich nach hinten drücken? Was macht dein Körper, wenn der Bus losfährt?"), FALSCH("Deine Gewichtskraft wird beim Anfahren kleiner.", "Die Gewichtskraft ändert sich beim Anfahren nicht. Was soll deinen Körper schneller machen?")], hint: "Was macht ein ruhender Körper, wenn der Bus unter ihm losfährt?", erklaerung: "Der Körper ist träge und bleibt zunächst in Ruhe. Erst die Kraft der Haltestange nimmt ihn mit." },
  { frage: "Warum hat ein voll beladener Lkw bei gleicher Bremskraft einen längeren Bremsweg als ein leerer?", richtig: "Mit mehr Masse ist er träger.", falsch: [FALSCH("Sein Gewicht schiebt ihn nach vorn.", "Die Gewichtskraft zieht nach unten, nicht nach vorn. Was hängt noch an der Masse?"), FALSCH("Sein Schwung ist eine Kraft nach vorn.", "Schwung ist keine Kraft. Wie leicht ändert sich die Bewegung bei großer Masse?")], hint: "Was unterscheidet den beladenen vom leeren Lkw?", erklaerung: "Mehr Masse heißt mehr Trägheit: Mit derselben Bremskraft dauert das Abbremsen länger." },
  { frage: "Warum muss Geschirr in einem Wohnmobil während der Fahrt verriegelt sein?", richtig: "Es bewegt sich beim Bremsen weiter.", falsch: [FALSCH("Der Fahrtschwung stößt es als Kraft heraus.", "Schwung ist keine Kraft. Was macht das Geschirr, wenn der Schrank langsamer wird?"), FALSCH("Beim Bremsen wird seine Gewichtskraft kleiner.", "Die Gewichtskraft ändert sich beim Bremsen nicht. Was macht das Geschirr, wenn der Schrank langsamer wird?")], hint: "Was macht loses Geschirr, wenn das Wohnmobil bremst oder in die Kurve fährt?", erklaerung: "Das Geschirr ist träge und behält beim Bremsen und in Kurven seine Bewegung bei. Ohne Riegel fällt es heraus." },
  { frage: "Warum sollte man schwere Taschen im Kofferraum ganz nach vorn an die Rückbank stellen?", richtig: "Dann haben sie keinen Weg zum Rutschen.", falsch: [FALSCH("Die Rückbank nimmt ihnen die Trägheit.", "Trägheit gehört zur Masse und bleibt. Was passiert beim Bremsen, wenn vor einer Tasche Platz ist?"), FALSCH("Weiter vorn ist ihre Gewichtskraft größer.", "Die Gewichtskraft hängt nicht vom Platz ab. Was ändert sich am Weg der Tasche?")], hint: "Was passiert mit den Taschen beim Bremsen, wenn vor ihnen Platz ist?", erklaerung: "Beim Bremsen bewegen sich die trägen Taschen weiter. Stehen sie schon an der Rückbank, können sie nicht erst losrutschen und dann aufprallen." },
  { frage: "Warum darf man auch auf der Rückbank nicht ohne Gurt mitfahren?", richtig: "Auch hier bewegt sich dein Körper weiter.", falsch: [FALSCH("Die Vordersitze bremsen dich sanft genug ab.", "Ein Sitz vor dir stoppt dich sehr ruckartig, und du triffst auch die Person davor. Was hält dich besser?"), FALSCH("Mit den Armen kannst du dich sicher abstützen.", "Bei einem Aufprall sind sehr große Kräfte nötig. Schaffen das die Arme?")], hint: "Was macht ein ungesicherter Körper bei einer Vollbremsung?", erklaerung: "Auch hinten bewegt sich der träge Körper weiter nach vorn und kann dich und andere schwer verletzen." },
];
const SICHER_ABWAEGEN: { lage: string; ja: string[]; nein: { text: string; grund: string }[] }[] = [
  { lage: "Ein Transporter soll schwere Kisten befördern.", ja: ["Die Kisten mit Spanngurten festzurren", "Die Kisten dicht an die Trennwand stellen", "Früh und sanft bremsen"], nein: [{ text: "Nur die leichten Kisten festzurren", grund: "Schwere Kisten haben viel Masse. Sind sie mehr oder weniger träge als leichte?" }, { text: "Vor den Kisten Platz zum Ausrollen lassen", grund: "Was passiert mit einer Kiste, die beim Bremsen erst Weg zum Rutschen hat?" }, { text: "Die Kisten gegen Kratzer in Decken wickeln", grund: "Das schützt die Oberfläche. Hält eine Decke die Kiste beim Bremsen fest?" }] },
  { lage: "Eine Familie fährt bei Regen auf der Autobahn.", ja: ["Mehr Abstand halten", "Langsamer fahren", "Alle schnallen sich an"], nein: [{ text: "So dicht folgen wie auf trockener Straße", grund: "Auf nasser Straße ist die Bremskraft kleiner. Reicht dann derselbe Weg?" }, { text: "Zusätzliches Gepäck als Ballast mitnehmen", grund: "Mehr Masse heißt mehr Trägheit. Wird das Anhalten dadurch leichter?" }, { text: "Die Sitzlehne weit nach hinten stellen", grund: "Wie weit bewegt sich dein Körper dann weiter, bevor der Gurt ihn hält?" }] },
  { lage: "Ein Kind fährt mit dem Bus zur Schule und steht im Gang.", ja: ["Sich an der Haltestange festhalten", "Einen freien Sitzplatz nehmen", "Den Rucksack zwischen den Füßen festklemmen"], nein: [{ text: "Breitbeinig stehen, ohne sich festzuhalten", grund: "Was tut der Oberkörper beim scharfen Bremsen, wenn keine Kraft ihn mitbremst?" }, { text: "Den schweren Rucksack auf dem Rücken behalten", grund: "Mehr Masse am Körper: Muss beim Bremsen mehr oder weniger Kraft aufgebracht werden?" }, { text: "Erst festhalten, wenn der Bus schon bremst", grund: "Der Körper bewegt sich sofort weiter. Bleibt dann noch genug Zeit zum Zugreifen?" }] },
  { lage: "Ein Radfahrer will mit schweren Einkäufen nach Hause fahren.", ja: ["Die Taschen am Gepäckträger festschnallen", "Vor Kurven langsamer werden", "Früher bremsen als ohne Einkäufe"], nein: [{ text: "Die Tüten lose an den Lenker hängen", grund: "Was machen schwere, lose Tüten beim Bremsen und in Kurven?" }, { text: "Mit den Einkäufen erst später bremsen", grund: "Mit Einkäufen ist die Masse größer. Braucht man dann mehr oder weniger Weg zum Anhalten?" }, { text: "Eine lautere Klingel anbauen", grund: "Eine Klingel warnt andere. Ändert sie etwas daran, wie sich Rad und Einkäufe weiterbewegen?" }] },
  { lage: "Ein Hund soll im Auto mitfahren.", ja: ["Den Hund mit einem Geschirr am Gurt sichern", "Eine feste Box im Kofferraum verwenden", "Vorausschauend fahren und sanft bremsen"], nein: [{ text: "Den Hund auf dem Schoß festhalten", grund: "Könntest du einen trägen Körper dieser Masse bei einer Vollbremsung festhalten?" }, { text: "Den Hund ungesichert auf die Rückbank legen", grund: "Was macht ein liegender Körper beim Bremsen, wenn nichts ihn hält?" }, { text: "Dem Hund vor der Fahrt Wasser geben", grund: "Das tut dem Hund gut. Hält es ihn beim Bremsen fest?" }] },
  { lage: "Ein Lkw fährt mit voller Ladung durch die Stadt.", ja: ["Früher bremsen als mit leerem Lkw", "Langsam in Kurven fahren", "Die Ladung festzurren"], nein: [{ text: "So spät bremsen wie mit leerem Lkw", grund: "Mehr Masse heißt mehr Trägheit. Reicht dann derselbe Bremsweg?" }, { text: "Kurven mit voller Ladung zügiger durchfahren", grund: "Die Ladung bewegt sich geradeaus weiter. Was bedeutet das in der Kurve?" }, { text: "Vor der Fahrt die Ladeliste prüfen", grund: "Die Liste zeigt, was geladen ist. Hält sie beim Bremsen etwas fest?" }] },
  { lage: "Eine Familie fährt mit dem Auto in den Urlaub.", ja: ["Kindersitz mit straffem Gurt benutzen", "Schweres Gepäck unten in den Kofferraum legen", "Ein Netz vor dem Gepäck spannen"], nein: [{ text: "Schwere Taschen auf die Hutablage legen", grund: "Was macht eine lose, schwere Tasche bei einer Vollbremsung?" }, { text: "Den Gurt locker lassen, damit er nicht drückt", grund: "Wie weit bewegt sich der Körper weiter, bevor ein lockerer Gurt greift?" }, { text: "Sonnenschutz an den Fenstern anbringen", grund: "Das hilft gegen Hitze. Hält es Körper oder Gepäck beim Bremsen fest?" }] },
  { lage: "Bei Glatteis fährt jemand mit dem Auto zur Arbeit.", ja: ["Viel früher bremsen", "Langsam und sanft lenken", "Mehr Abstand halten"], nein: [{ text: "Mit Winterreifen so schnell wie sonst fahren", grund: "Auf Eis gibt es wenig Reibung. Wie lange bleibt das Auto dann in Bewegung?" }, { text: "Vor Hindernissen ruckartig lenken", grund: "Auf Eis gibt es wenig Reibung. Ändert das Auto seine Richtung dann schnell?" }, { text: "Eine warme Decke mitnehmen", grund: "Das hilft gegen Kälte. Ändert es etwas am Weg, den das Auto zum Anhalten braucht?" }] },
];

function traegheitSicherheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Spanngurte und Netz klingen zu ähnlich: nie beide
    const vier = sample(rng, SICHER_PAARE, 5);
    const gewaehlt = vier.filter((p) => !(p.links === "Netz im Kofferraum" && vier.some((q) => q.links === "Spanngurte"))).slice(0, 4);
    return {
      intro: [{ t: "text", parts: ["Im Straßenverkehr schützen verschiedene Maßnahmen vor den Folgen der Trägheit."] }],
      steps: [schritt("Verbinde jede Maßnahme mit ihrer Wirkung.", [zuordnen(rng, gewaehlt.map((p) => ({ links: p.links, rechts: p.rechts, grund: p.grund })))],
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
    steps: [schritt("Welche Maßnahmen helfen gegen die Folgen der Trägheit? Wähle alle passenden aus.", [choice],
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
      { links: "Einheit der Masse", rechts: "Kilogramm (kg)", grund: "Die Masse sagt, wie viel Stoff ein Körper hat. In welcher Einheit gibt man sie auf der Waage an?" },
      { links: "Einheit der Gewichtskraft", rechts: "Newton (N)", grund: "Die Gewichtskraft ist eine Kraft. Welche Einheit haben alle Kräfte?" },
      { links: "Messgerät für Masse", rechts: "Balkenwaage", grund: "Welches Gerät vergleicht den Körper mit Wägestücken?" },
      { links: "Messgerät für Gewichtskraft", rechts: "Federkraftmesser", grund: "Welches Gerät misst, wie stark etwas zieht?" },
      { links: "Eigenschaft der Masse", rechts: "Ortsunabhängig und unveränderlich", grund: "Ändert sich am Körper selbst etwas, wenn man ihn an einen anderen Ort bringt?" },
      { links: "Eigenschaft der Gewichtskraft", rechts: "Hängt vom Himmelskörper ab", grund: "Wer übt diese Kraft aus? Ist das überall derselbe Himmelskörper?" },
      { links: "Formelzeichen der Masse", rechts: "$m$", grund: "Mit welchem Buchstaben rechnest du, wenn es um Kilogramm geht?" },
      { links: "Formelzeichen der Gewichtskraft", rechts: "$F_{\\mathrm{G}}$", grund: "Kräfte haben das Formelzeichen F. Welcher Zusatz passt zur Anziehung durch die Erde?" },
      { links: "Ein Sack hat 6 kg. Auf dem Mond hat er", rechts: "6 kg", grund: "Kilogramm gibt eine Masse an. Ändert sich die auf dem Weg zum Mond?" },
      { links: "Ein Sack zieht mit 60 N auf der Erde. Auf dem Mond sind es", rechts: "etwa 10 N", grund: "Newton gibt eine Kraft an. Zieht der Mond so stark wie die Erde?" },
    ];
    const gewaehlt = sample(rng, paare, 4);
    return {
      intro: [{ t: "text", parts: ["Masse oder Gewichtskraft?"] }],
      steps: [schritt("Verbinde jedes Merkmal mit der zutreffenden Eigenschaft.", [zuordnen(rng, gewaehlt.map((p) => ({ links: p.links, rechts: p.rechts, grund: p.grund })))], "Welche Größe ist eine Kraft, und welche gehört zum Körper selbst?", gewaehlt.map((p) => `${p.links} → ${p.rechts}`).join("; "))],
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
      zusammen: true,
      antwortsatz: false,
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
    { g: 1.6, auf: "auf dem Mond", name: "Mond" }, { g: 3.7, auf: "auf dem Mars", name: "Mars" },
    { g: 8.9, auf: "auf der Venus", name: "Venus" }, { g: 24.8, auf: "auf dem Jupiter", name: "Jupiter" },
  ];
  const fall = pick(rng, himmel);
  const m = pick(rng, [2, 2.5, 4, 5, 8, 12, 15, 25, 40, 75, 120]);
  const erde = Number((m * 9.81).toFixed(3)), dort = Number((m * fall.g).toFixed(3));
  const diff = Number(Math.abs(erde - dort).toFixed(3));
  const kleiner = dort < erde;
  const feld = (wert: number, g: number, label: string) => groesseFeld(wert, "N", label, { rel: 0.01, fehler: [{ wert: m / g, frage: "Du hast die Masse durch den Ortsfaktor geteilt. Wie viel Newton wirken auf 1 kg, und wie viele Kilogramm sind es?", tag: "geteilt statt mal" }, { wert: m, frage: "Das ist die Masse. Gesucht ist eine Kraft.", tag: "Masse statt Kraft" }] });
  return {
    intro: [{ t: "text", parts: [`Ein Messgerät hat die Masse $${deutsch(m).replace(",", "{,}")}$ kg und fliegt ${fall.name === "Venus" ? "zur" : "zum"} ${fall.name}. Ortsfaktoren: Erde $g = 9{,}81$ N/kg, ${fall.name} $g = ${deutsch(fall.g).replace(",", "{,}")}$ N/kg.`] }],
    steps: [
      schritt("Berechne die Gewichtskraft auf beiden Himmelskörpern.", [feld(erde, 9.81, "$F_{\\mathrm{G,Erde}} =$"), feld(dort, fall.g, `$F_{\\mathrm{G,${fall.name}}} =$`)],
        "Die Masse bleibt gleich. Welche Zahl ändert sich von Ort zu Ort?", `Erde:\n$F_{\\mathrm{G}} = ${deutsch(m).replace(",", "{,}")}\\,\\mathsf{kg} \\cdot 9{,}81\\,\\mathsf{\\tfrac{N}{kg}} = ${deutsch(erde).replace(",", "{,}")}\\,\\mathsf{N}$\n${fall.name}:\n$F_{\\mathrm{G}} = ${deutsch(m).replace(",", "{,}")}\\,\\mathsf{kg} \\cdot ${deutsch(fall.g).replace(",", "{,}")}\\,\\mathsf{\\tfrac{N}{kg}} = ${deutsch(dort).replace(",", "{,}")}\\,\\mathsf{N}$`),
      schritt(`Um wie viel Newton ist die Gewichtskraft ${fall.auf} ${kleiner ? "kleiner" : "größer"} als auf der Erde?`, [groesseFeld(diff, "N", "$\\Delta F =$", { rel: 0.01, fehler: [{ wert: erde + dort, frage: "Du hast beide Kräfte addiert. Gesucht ist, wie weit sie auseinanderliegen.", tag: "Summe statt Unterschied" }] })],
        "Vergleiche deine beiden Werte: Wie weit liegen sie auseinander?", `Unterschied:\n$\\Delta F = ${deutsch(Math.max(erde, dort)).replace(",", "{,}")}\\,\\mathsf{N} - ${deutsch(Math.min(erde, dort)).replace(",", "{,}")}\\,\\mathsf{N} = ${deutsch(diff).replace(",", "{,}")}\\,\\mathsf{N}$`),
    ],
    context: `gewicht-rechnen 3 ${fall.name}${m}`,
  };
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
  const erde = Number((m * 9.81).toPrecision(4)), mond = Number((m * 1.6).toPrecision(4));
  return {
    intro: [{ t: "text", parts: [`Auf der Erde zeigt ein Kraftmesser $${deutsch(erde).replace(",", "{,}")}$ N für einen Stein. Ortsfaktoren: Erde $g = 9{,}81$ N/kg, Mond $g = 1{,}6$ N/kg.`] }],
    steps: [
      schritt("Welche Masse hat der Stein?", [groesseFeld(m, "kg", "$m =$", { rel: 0.01, fehler: [{ wert: erde * 9.81, frage: "Du hast die Kraft mit dem Ortsfaktor malgenommen. Wie viel Newton gehören zu 1 kg?", tag: "mal statt geteilt" }, { wert: erde / 1.6, frage: "Der Kraftmesser hängt auf der Erde. Welcher Ortsfaktor gehört dazu?", tag: "falscher Ortsfaktor" }] })],
        "Auf der Erde wirken auf 1 kg etwa 9,81 N. Wie viele Kilogramm stecken in der Anzeige?", `Masse:\n$m = \\frac{${deutsch(erde).replace(",", "{,}")}\\,\\mathsf{N}}{9{,}81\\,\\mathsf{N/kg}} = ${m}\\,\\mathsf{kg}$`),
      schritt("Was zeigt der Kraftmesser mit demselben Stein auf dem Mond?", [groesseFeld(mond, "N", "$F_{\\mathrm{Mond}} =$", { rel: 0.01, fehler: [{ wert: erde, frage: "Auf dem Mond zieht es schwächer als auf der Erde. Welcher Ortsfaktor gilt dort?", tag: "Anzeige unverändert" }, { wert: m, frage: "Das ist die Masse. Der Kraftmesser zeigt eine Kraft.", tag: "Masse statt Kraft" }] })],
        "Die Masse bleibt auf dem Mond gleich. Welcher Ortsfaktor gilt dort?", `Anzeige auf dem Mond:\n$F = ${m}\\,\\mathsf{kg} \\cdot 1{,}6\\,\\mathsf{\\tfrac{N}{kg}} = ${deutsch(mond).replace(",", "{,}")}\\,\\mathsf{N}$`),
    ],
    context: `gewicht-umstellen 3 ${m}`,
  };
}

/** gewicht-diagramm (Katalog): Ursprungsgerade, Steigung = Ortsfaktor. Stufe 1 Punkte eintragen und g bestimmen, Stufe 2 Ortsfaktor aus der
 *  Geraden und Himmelskörper erkennen, Stufe 3 zwei Himmelskörper im selben Diagramm vergleichen. Alle Punkte liegen auf dem Raster. */
interface Raster { xMax: number; xStep: number; xEvery: number; yMax: number; yStep: number; yEvery: number }
const HIMMEL: { name: string; auf: string; g: number; massen: number[]; raster: Raster[] }[] = [
  { name: "Mond", auf: "auf dem Mond", g: 1.6, massen: [5, 10, 15, 20], raster: [{ xMax: 22, xStep: 1, xEvery: 5, yMax: 36, yStep: 4, yEvery: 8 }, { xMax: 25, xStep: 5, xEvery: 5, yMax: 40, yStep: 4, yEvery: 8 }] },
  { name: "Mars", auf: "auf dem Mars", g: 4, massen: [1, 2, 3, 4, 5], raster: [{ xMax: 6, xStep: 1, xEvery: 1, yMax: 24, yStep: 2, yEvery: 4 }, { xMax: 7, xStep: 1, xEvery: 1, yMax: 28, yStep: 4, yEvery: 4 }] },
  { name: "Venus", auf: "auf der Venus", g: 9, massen: [2, 4, 6, 8], raster: [{ xMax: 9, xStep: 1, xEvery: 1, yMax: 78, yStep: 6, yEvery: 12 }, { xMax: 10, xStep: 1, xEvery: 2, yMax: 90, yStep: 9, yEvery: 18 }] },
  { name: "Erde", auf: "auf der Erde", g: 10, massen: [1, 3, 5, 7], raster: [{ xMax: 9, xStep: 1, xEvery: 1, yMax: 80, yStep: 10, yEvery: 10 }, { xMax: 8, xStep: 1, xEvery: 1, yMax: 80, yStep: 5, yEvery: 10 }] },
  { name: "Jupiter", auf: "auf dem Jupiter", g: 25, massen: [1, 2, 3, 4], raster: [{ xMax: 5, xStep: 1, xEvery: 1, yMax: 125, yStep: 25, yEvery: 25 }, { xMax: 5, xStep: 1, xEvery: 1, yMax: 130, yStep: 5, yEvery: 25 }] },
];
/** Tabelle mit gerundeten Ortsfaktoren, passend zu den Diagrammen */
const ORTSFAKTOREN: Content = { t: "table", head: [["Himmelskörper"], ["Ortsfaktor in $\\mathsf{N/kg}$"]], rows: [[["Mond"], ["1,6"]], [["Mars"], ["4"]], [["Venus"], ["9"]], [["Erde"], ["10"]], [["Neptun"], ["11"]], [["Jupiter"], ["25"]]], rowHeads: false } as Content;

const gDiagramm = (r: Raster, extra: Record<string, unknown>): Content =>
  ({ t: "coord", xMin: 0, xMax: r.xMax, xStep: r.xStep, xLabelEvery: r.xEvery, yMin: 0, yMax: r.yMax, yStep: r.yStep, yLabelEvery: r.yEvery, xLabel: "$m$ in kg", yLabel: "$F$ in N", ...extra }) as unknown as Content;
/** Ortsfaktorfeld mit den typischen Ablesefehlern */
const gFeld = (g: number, label: string, m: number): Content =>
  groesseFeld(g, "N/kg", label, { rel: 0.05, units: ["N/kg", "N/g"], fehler: [{ wert: 1 / g, frage: "Du hast die Masse durch die Gewichtskraft geteilt. Der Ortsfaktor sagt, wie viel Newton auf 1 kg wirken.", tag: "Kehrwert" }, { wert: g * m, frage: "Das ist eine Gewichtskraft. Gesucht ist, wie viel Newton auf 1 kg wirken.", tag: "Gewichtskraft statt Ortsfaktor" }] });
const gRechnung = (g: number, m: number) => `$g = \\frac{${deutsch(g * m).replace(",", "{,}")}\\,\\mathsf{N}}{${m}\\,\\mathsf{kg}} = ${deutsch(g).replace(",", "{,}")}\\,\\mathsf{\\tfrac{N}{kg}}$`;

function gewichtDiagramm(level: Level, rng: Rng): Gen {
  if (level === 3) {
    // je Paar nur Massen, bei denen beide Geraden genau auf einer Gitterlinie liegen; die größte ist der Ablesepunkt
    const paare: { a: string; b: string; raster: Raster; massen: number[] }[] = [
      { a: "Erde", b: "Mars", raster: { xMax: 10, xStep: 1, xEvery: 1, yMax: 104, yStep: 4, yEvery: 20 }, massen: [4, 6, 8, 10] },
      { a: "Venus", b: "Mars", raster: { xMax: 10, xStep: 1, xEvery: 1, yMax: 92, yStep: 4, yEvery: 20 }, massen: [4, 8] },
      { a: "Neptun", b: "Mars", raster: { xMax: 10, xStep: 1, xEvery: 1, yMax: 112, yStep: 4, yEvery: 20 }, massen: [4, 8] },
      { a: "Erde", b: "Mond", raster: { xMax: 10, xStep: 1, xEvery: 1, yMax: 104, yStep: 4, yEvery: 20 }, massen: [10] },
      { a: "Jupiter", b: "Erde", raster: { xMax: 5, xStep: 1, xEvery: 1, yMax: 130, yStep: 5, yEvery: 25 }, massen: [2, 3, 4] },
      { a: "Jupiter", b: "Mars", raster: { xMax: 5, xStep: 1, xEvery: 1, yMax: 128, yStep: 4, yEvery: 20 }, massen: [4] },
    ];
    const G_WERT: Record<string, number> = { Mond: 1.6, Mars: 4, Venus: 9, Erde: 10, Neptun: 11, Jupiter: 25 };
    const paar = pick(rng, paare);
    const getauscht = rng() < 0.5;
    const [erster, zweiter] = getauscht ? [paar.b, paar.a] : [paar.a, paar.b];
    const gA = G_WERT[erster]!, gB = G_WERT[zweiter]!;
    const m = pick(rng, paar.massen);
    const lies = paar.massen[paar.massen.length - 1]!;
    const bild = gDiagramm(paar.raster, { lines: [{ points: [[0, 0], [paar.raster.xMax, gA * paar.raster.xMax]], label: "A" }, { points: [[0, 0], [paar.raster.xMax, gB * paar.raster.xMax]], label: "B", color: "accent" }] });
    const diff = Number((Math.abs(gA - gB) * m).toFixed(2));
    return {
      intro: [{ t: "text", parts: ["Dieselben Wägestücke wurden auf zwei Himmelskörpern A und B gewogen."] }, bild],
      steps: [
        schritt("Bestimme beide Ortsfaktoren mit Einheit.", [gFeld(gA, "$g_{\\mathrm{A}} =$", lies), gFeld(gB, "$g_{\\mathrm{B}} =$", lies)],
          "Suche auf jeder Geraden einen Punkt, der genau auf dem Raster liegt. Wie viel Newton gehören dort zu 1 kg?",
          `A:\n${gRechnung(gA, lies)}\nB:\n${gRechnung(gB, lies)}`),
        schritt("Auf welchem Himmelskörper wurde B gewogen? Nutze die Tabelle.", [ORTSFAKTOREN, wahl(rng, zweiter, shuffled(rng, Object.keys(G_WERT).filter((n) => n !== zweiter)).slice(0, 3).map((n) => FALSCH(n, "Vergleiche deinen Wert für B mit der Tabelle. Welcher Ortsfaktor passt?")))],
          "Welcher Eintrag der Tabelle passt zu deinem Wert für B?", `Der Ortsfaktor von B passt zum Eintrag ${zweiter}.`),
        schritt(`Um wie viel Newton unterscheiden sich die Gewichtskräfte von $${m}$ kg auf A und auf B?`, [groesseFeld(diff, "N", "$\\Delta F =$", { rel: 0.05, fehler: [{ wert: gA * m, frage: "Das ist die Kraft auf A allein. Gesucht ist der Abstand der beiden Geraden.", tag: "nur eine Gerade" }, { wert: gB * m, frage: "Das ist die Kraft auf B allein. Gesucht ist der Abstand der beiden Geraden.", tag: "nur eine Gerade" }] })],
          `Lies bei $${m}$ kg beide Geraden ab. Wie weit liegen die Werte auseinander?`, `Bei ${m} kg:\n$\\Delta F = ${deutsch(Math.max(gA, gB) * m).replace(",", "{,}")}\\,\\mathsf{N} - ${deutsch(Math.min(gA, gB) * m).replace(",", "{,}")}\\,\\mathsf{N} = ${deutsch(diff).replace(",", "{,}")}\\,\\mathsf{N}$`),
      ],
      context: `gewicht-diagramm 3 ${erster}${zweiter} ${m}`,
    };
  }
  const h = pick(rng, HIMMEL);
  const variante = rng() < 0.5 ? 0 : 1;
  const raster = h.raster[variante]!;
  const gerade = { points: [[0, 0], [raster.xMax, Number((h.g * raster.xMax).toFixed(2))]] as Pt[] };
  if (level === 1) {
    const massen = sample(rng, h.massen, 3).sort((a, b) => a - b);
    const punkte: Pt[] = massen.map((m) => [m, Number((m * h.g).toFixed(2))]);
    const namen = ["P₁", "P₂", "P₃"];
    const lies = massen[2]!;
    return {
      intro: [{ t: "text", parts: [`Wägestücke wurden ${h.auf} an einen Kraftmesser gehängt. Die Tabelle zeigt die Messwerte.`] },
        { t: "table", head: [["Punkt"], ["$m$ in $\\mathsf{kg}$"], ["$F$ in $\\mathsf{N}$"]], rows: punkte.map(([m, F], i) => [[namen[i]!], [deutsch(m)], [deutsch(F)]]), rowHeads: true } as Content],
      steps: [
        schritt("Trage die drei Messpunkte ins Diagramm ein.", [gDiagramm(raster, { place: punkte.map((p, i) => ({ gap: "gridpoint", label: namen[i]!, answer: p })) })],
          "Suche zuerst die Masse auf der waagerechten Achse und gehe dann nach oben bis zur Kraft.", `Die Punkte liegen bei ${punkte.map(([m, F], i) => `${namen[i]} (${deutsch(m)} | ${deutsch(F)})`).join(", ")}.`),
        schritt("Durch die Punkte geht eine Ursprungsgerade. Bestimme ihre Steigung, den Ortsfaktor.", [gDiagramm(raster, { lines: [gerade], dots: punkte }), gFeld(h.g, "$g =$", lies)],
          "Die Steigung ist der Unterschied nach oben geteilt durch den Unterschied nach rechts. Welchen Punkt liest du gut ab?", `Steigungsdreieck vom Ursprung bis zum Punkt ${namen[2]}:\n${gRechnung(h.g, lies)}`),
      ],
      context: `gewicht-diagramm 1 ${h.name} ${massen.join(" ")} ${variante}`,
    };
  }
  const lies = h.massen[h.massen.length - 1]!;
  return {
    intro: [{ t: "text", parts: ["Auf einem Himmelskörper wurden Wägestücke an einen Kraftmesser gehängt. Das Diagramm zeigt die Messung."] }],
    steps: [
      schritt("Bestimme aus der Geraden den Ortsfaktor.", [gDiagramm(raster, { lines: [gerade] }), gFeld(h.g, "$g =$", lies)],
        "Suche einen Punkt der Geraden, der genau auf dem Raster liegt. Wie viel Newton gehören dort zu 1 kg?", gRechnung(h.g, lies)),
      schritt("Wo wurde gemessen? Nutze die Tabelle.", [ORTSFAKTOREN, wahl(rng, h.name, shuffled(rng, ["Mond", "Mars", "Venus", "Erde", "Neptun", "Jupiter"].filter((n) => n !== h.name)).slice(0, 3).map((n) => FALSCH(n, "Vergleiche deinen Ortsfaktor mit der Tabelle. Welcher Wert passt?")))],
        "Die Steigung ist ein Ortsfaktor. Welcher Eintrag passt?", `Zum Wert aus der Steigung passt in der Tabelle: ${h.name}.`),
    ],
    context: `gewicht-diagramm 2 ${h.name} ${variante}`,
  };
}

// ---------------------------------------------------------------------------
// 3.6 Kombinieren von Kräften

/** Kräfte auf einer Linie: Pfeile übereinander, alle ab der Mitte; ks = Kästchen je Kraft (positiv = nach rechts) */
function linienSzene(ks: number[], je: number): { szene: KraftSzene; x0: number } {
  const x0 = Math.max(...ks.map(Math.abs)) + 1;
  const hoehe = ks.length === 2 ? 6 : 7;
  return {
    x0,
    szene: {
      breite: 2 * x0, hoehe, masstab: { je, einheit: "N" },
      koerper: [{ art: "kasten", x: x0, y: ks.length === 2 ? 3 : 4, b: 1.2, h: ks.length === 2 ? 4.4 : 5.4 }],
      pfeile: ks.map((k, i) => ({ name: `F_${i + 1}`, von: [x0, (ks.length === 2 ? 4 : 5.5) - 1.5 * i] as [number, number], dx: k, dy: 0, farbe: (i + 1) as 1 | 2 | 3, koerper: 0 })),
    },
  };
}
const zahlN = (v: number) => `$${deutsch(v).replace(",", "{,}")}$ N`;

function kombiGleicheRichtung(level: Level, rng: Rng): Gen {
  const je = pick(rng, [1, 2, 5, 10]);
  if (level === 1) {
    const [a, b] = sample(rng, [2, 3, 4, 5, 6, 7], 2) as [number, number];
    const { szene } = linienSzene([a, b], je);
    const F1 = a * je, F2 = b * je;
    return {
      intro: [{ t: "text", parts: [`Zwei Kräfte ziehen in dieselbe Richtung an einer Kiste: ${zahlN(F1)} und ${zahlN(F2)}.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [schritt("Wie groß ist die Ersatzkraft?", [zahlFeld(F1 + F2, "N", { label: "$F_{\\mathrm{res}} =$", fehler: [{ wert: Math.abs(F1 - F2), frage: "Die Pfeile zeigen in dieselbe Richtung. Arbeiten die Kräfte gegeneinander oder zusammen?", tag: "Differenz statt Summe" }, { wert: Math.max(F1, F2), frage: "Das ist nur die größere Kraft. Was bewirkt die zweite?", tag: "nur eine Kraft" }] })],
        "Stelle dir beide Pfeile hintereinandergelegt vor. Wie lang wird die Strecke?", `Gleiche Richtung, die Kräfte addieren sich:\n$F_{\\mathrm{res}} = ${deutsch(F1)}\\,\\mathsf{N} + ${deutsch(F2)}\\,\\mathsf{N} = ${deutsch(F1 + F2)}\\,\\mathsf{N}$`)],
      context: `kombi-gleiche-richtung 1 ${F1} ${F2}`,
    };
  }
  if (level === 2) {
    const [a, b] = sample(rng, [2, 3, 4, 5, 6, 7], 2) as [number, number];
    const s1 = rng() < 0.5 ? 1 : -1;
    const { szene } = linienSzene([s1 * a, -s1 * b], je);
    const F1 = a * je, F2 = b * je;
    const r1 = s1 > 0 ? "rechts" : "links", r2 = s1 > 0 ? "links" : "rechts";
    const richtig = a > b ? r1 : r2;
    return {
      intro: [{ t: "text", parts: [`Eine Kraft von ${zahlN(F1)} zieht nach ${r1}, eine von ${zahlN(F2)} nach ${r2}.`] }, SZENE(szene.breite, szene.hoehe, szene.pfeile, szene.koerper, undefined, szene.masstab)],
      steps: [
        schritt("Wie groß ist die Ersatzkraft?", [zahlFeld(Math.abs(F1 - F2), "N", { label: "$F_{\\mathrm{res}} =$", fehler: [{ wert: F1 + F2, frage: "Die Kräfte zeigen in entgegengesetzte Richtungen. Helfen sie einander?", tag: "Summe statt Differenz" }, { wert: Math.max(F1, F2), frage: "Das ist nur die größere Kraft. Was bewirkt die zweite dagegen?", tag: "nur eine Kraft" }] })],
          "Die kleinere Kraft hebt einen Teil der größeren auf. Was bleibt übrig?", `Entgegengesetzte Richtungen, die Kräfte werden subtrahiert:\n$F_{\\mathrm{res}} = ${deutsch(Math.max(F1, F2))}\\,\\mathsf{N} - ${deutsch(Math.min(F1, F2))}\\,\\mathsf{N} = ${deutsch(Math.abs(F1 - F2))}\\,\\mathsf{N}$`),
        schritt("Wohin zeigt die Ersatzkraft?", [wahl(rng, `nach ${richtig}`, [
          FALSCH(`nach ${richtig === "rechts" ? "links" : "rechts"}`, "Vergleiche die beiden Pfeile. Welche Seite zieht stärker?"),
          FALSCH("in keine Richtung, die Ersatzkraft ist null", "Die beiden Kräfte sind verschieden groß. Heben sie sich ganz auf?"),
        ])], "Welche der beiden Kräfte setzt sich durch?", `Die Ersatzkraft zeigt dorthin, wo die größere Kraft zieht: nach ${richtig}.`),
      ],
      context: `kombi-gleiche-richtung 2 ${r1}${F1} ${F2}`,
    };
  }
  // Stufe 3: drei Kräfte auf einer Linie, die Ersatzkraft selbst einzeichnen
  const a = between(rng, 2, 5), b = between(rng, 2, 4);
  let c = between(rng, 1, 8);
  if (c === a + b) c = 1;
  const s1 = rng() < 0.5 ? 1 : -1;
  const summe = s1 * (a + b - c);
  const { szene, x0 } = linienSzene([s1 * a, s1 * b, -s1 * c], je);
  const rechtsName = s1 > 0 ? "rechts" : "links", linksName = s1 > 0 ? "links" : "rechts";
  const breite = 2 * Math.max(x0, Math.abs(summe) + 1);
  const xm = breite / 2;
  const verschoben: KraftSzene = { ...szene, breite, hoehe: 8, koerper: [{ art: "kasten", x: xm, y: 4.25, b: 1.2, h: 6.5 }], pfeile: szene.pfeile!.map((p) => ({ ...p, von: [xm, p.von[1] + 1] as [number, number] })) };
  const von: [number, number] = [xm, 2];
  const F = [a * je, b * je, c * je] as const;
  return {
    intro: [{ t: "text", parts: [`$F_1$ (${zahlN(F[0])}) und $F_2$ (${zahlN(F[1])}) ziehen nach ${rechtsName}, $F_3$ (${zahlN(F[2])}) zieht nach ${linksName}.`] }],
    steps: [
      schritt("Zeichne die Ersatzkraft ein.", [ZEICHNE_GENAU(verschoben, [{ name: "F_res", von, dx: summe, dy: 0, fest: true }], `1 Kästchen entspricht ${deutsch(je)} N`)],
        "Fasse zuerst die Kräfte zusammen, die in dieselbe Richtung zeigen. Wie viele Kästchen bleiben übrig, und auf welcher Seite?", `Nach ${rechtsName} ziehen ${a + b} Kästchen, nach ${linksName} ${c}. Es ${Math.abs(summe) === 1 ? "bleibt ein" : `bleiben ${Math.abs(summe)}`} Kästchen nach ${summe > 0 ? "rechts" : "links"}.`),
      schritt("Wie groß ist die Ersatzkraft?", [zahlFeld(Math.abs(summe) * je, "N", { label: "$F_{\\mathrm{res}} =$", fehler: [{ wert: F[0] + F[1] + F[2], frage: "Du hast alle drei Kräfte addiert. Zeigen alle in dieselbe Richtung?", tag: "alle addiert" }] })],
        "Rechne die Länge deines Pfeils mit dem Maßstab um.", `${Math.abs(summe)} Kästchen zu je ${deutsch(je)} N:\n$F_{\\mathrm{res}} = ${deutsch(Math.abs(summe) * je)}\\,\\mathsf{N}$`),
    ],
    context: `kombi-gleiche-richtung 3 ${s1} ${F.join(" ")}`,
  };
}

/** Punkte im Abstand eines Kästchens auf dem Pfeil (Lineal zum Ablesen der Länge) */
const lineal = (von: [number, number], dx: number, dy: number): [number, number][] => {
  const L = Math.hypot(dx, dy);
  return Array.from({ length: Math.floor(L + 0.15) }, (_, i) => [Number((von[0] + (dx * (i + 1)) / L).toFixed(3)), Number((von[1] + (dy * (i + 1)) / L).toFixed(3))] as [number, number]);
};
const LINEAL_SATZ = "Die Punkte auf dem Pfeil haben den Abstand eines Kästchens.";

/** Betrag der Ersatzkraft am Pfeil mit Lineal ablesen (Länge auf Ganze gerundet, die Pfeile sind so gewählt) */
function betragMessen(je: number, von: [number, number], dx: number, dy: number, summeBetraege: number, breite: number, hoehe: number): Step {
  const k = Math.round(Math.hypot(dx, dy));
  return schritt(`Wie groß ist die Ersatzkraft? ${LINEAL_SATZ}`, [
    SZENE(breite, hoehe, [{ name: "F_res", von, dx, dy, farbe: 3, koerper: 0 }], undefined, lineal(von, dx, dy), { je, einheit: "N" }),
    zahlFeld(k * je, "N", { label: "$F_{\\mathrm{res}} =$", relTolerance: 0.06, fehler: [{ wert: summeBetraege, frage: "Du hast die Beträge addiert. Zeigen beide Kräfte in dieselbe Richtung?", tag: "Beträge addiert" }, { wert: k, frage: "Das ist die Länge in Kästchen. Wie viel Newton gehören zu einem Kästchen?", tag: "Kästchen statt Kraft" }] }),
  ], "Zähle die Abstände zwischen den Punkten bis zur Pfeilspitze und rechne mit dem Maßstab.", `Der Pfeil ist etwa ${k} Kästchen lang:\n$F_{\\mathrm{res}} \\approx ${k} \\cdot ${deutsch(je)}\\,\\mathsf{N} = ${deutsch(k * je)}\\,\\mathsf{N}$`);
}

const WINKEL_RECHT: [number, number][] = [[3, 4], [4, 3], [6, 8], [8, 6], [4, 7], [7, 4], [5, 5]];
/** Stufe 3: Winkel zur Waagerechten in 15°-Schritten */
const WINKEL_STUFE3: { a: number; b: number; w: number }[] = [{ a: 4, b: 1, w: 15 }, { a: 7, b: 4, w: 30 }, { a: 5, b: 5, w: 45 }, { a: 4, b: 7, w: 60 }, { a: 1, b: 4, w: 75 }];
/** Stufe 2: zwei schräge Kräfte, ungleich lang; die Summe ist gut ablesbar */
const SCHRAEG: [[number, number], [number, number]][] = [
  [[-2, 1], [2, 4]], [[-3, 2], [3, 4]], [[-2, 3], [2, 1]], [[-1, 3], [4, 1]], [[-1, 2], [5, 1]], [[-2, 3], [6, 0]],
  [[1, 5], [3, 2]], [[3, 1], [1, 6]], [[2, 5], [6, 1]], [[-3, 3], [3, 5]],
];

function kombiErsatzkraftZeichnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [a, b] = pick(rng, WINKEL_RECHT);
    const je = pick(rng, [1, 2, 5, 10]);
    const von: [number, number] = [2, 2];
    const breite = a + 4, hoehe = b + 4;
    const szene: KraftSzene = { breite, hoehe, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: 2, y: 2, b: 1.6, h: 1.6, name: "Klotz" }], pfeile: [
      { name: "F_1", von, dx: a, dy: 0, farbe: 1, koerper: 0 }, { name: "F_2", von, dx: 0, dy: b, farbe: 2, koerper: 0 },
    ] };
    return {
      intro: [{ t: "text", parts: [`Zwei Kräfte wirken im rechten Winkel auf einen Klotz: ${zahlN(a * je)} nach rechts und ${zahlN(b * je)} nach oben.`] }],
      steps: [
        schritt("Zeichne die Ersatzkraft ein.", [ZEICHNE_GENAU(szene, [{ name: "F_res", von, dx: a, dy: b, fest: true }], `1 Kästchen entspricht ${deutsch(je)} N`)],
          "Schiebe in Gedanken den Pfeil von F₂ an die Spitze von F₁. Wo endet er?", `Die Ersatzkraft ist die Diagonale des Rechtecks aus beiden Kräften: ${a} Kästchen nach rechts und ${b} nach oben.`),
        betragMessen(je, von, a, b, (a + b) * je, breite, hoehe),
      ],
      context: `kombi-ersatzkraft-zeichnen 1 ${a}${b}${je}`,
    };
  }
  if (level === 2) {
    const [p, q] = pick(rng, SCHRAEG);
    const je = pick(rng, [1, 2, 5]);
    const sx = p[0] + q[0], sy = p[1] + q[1];
    const x0 = 2 - Math.min(0, p[0], q[0], sx);
    const von: [number, number] = [x0, 2];
    const breite = Math.max(x0 + Math.max(0, p[0], q[0], sx) + 2, 7), hoehe = Math.max(sy, p[1], q[1]) + 4;
    const szene: KraftSzene = { breite, hoehe, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: x0, y: 2, b: 1.6, h: 1.6, name: "Kiste" }], pfeile: [
      { name: "F_1", von, dx: p[0], dy: p[1], farbe: 1, koerper: 0 }, { name: "F_2", von, dx: q[0], dy: q[1], farbe: 2, koerper: 0 },
    ] };
    return {
      intro: [{ t: "text", parts: ["Zwei Seile ziehen verschieden stark an einer Kiste."] }],
      steps: [
        schritt("Zeichne die Ersatzkraft ein.", [ZEICHNE_GENAU(szene, [{ name: "F_res", von, dx: sx, dy: sy, fest: true }], `1 Kästchen entspricht ${deutsch(je)} N`)],
          "Ergänze in Gedanken beide Pfeile zu einem Parallelogramm. Wo liegt die Ecke gegenüber dem Angriffspunkt?", `Von der Spitze von F₁ geht man so weit wie F₂ reicht. Die Ersatzkraft geht ${sx === 0 ? "" : `${Math.abs(sx)} Kästchen nach ${sx > 0 ? "rechts" : "links"} und `}${sy} Kästchen nach oben.`),
        betragMessen(je, von, sx, sy, Math.round(Math.hypot(...p) + Math.hypot(...q)) * je, breite, hoehe),
      ],
      context: `kombi-ersatzkraft-zeichnen 2 ${p.join(",")} ${q.join(",")} ${je}`,
    };
  }
  // Stufe 3: Kräfte selbst nach Maßstab zeichnen, dann Betrag und Winkel
  const f = pick(rng, WINKEL_STUFE3);
  const je = pick(rng, [2, 5, 10, 20]);
  const von: [number, number] = [2, 2];
  const breite = f.a + 4, hoehe = f.b + 4;
  // je Bild nur ein Pfeil mit vorgegebenem Anfang: Mehrere Pfeile am selben Punkt würden sich beim Zeichnen gegenseitig verschieben
  const bild = (gezeigt: number): KraftSzene => ({ breite, hoehe, masstab: { je, einheit: "N" }, koerper: [{ art: "kasten", x: 2, y: 2, b: 1.6, h: 1.6, name: "Klotz" }], pfeile: [
    { name: "F_1", von, dx: f.a, dy: 0, farbe: 1 as const, koerper: 0 }, { name: "F_2", von, dx: 0, dy: f.b, farbe: 2 as const, koerper: 0 },
  ].slice(0, gezeigt) });
  const massstab = `1 Kästchen entspricht ${deutsch(je)} N`;
  const einzeln = (nr: 1 | 2, k: number, wohin: string): Step => schritt(`Zeichne die Kraft $F_${nr}$ nach dem Maßstab ein.`,
    [ZEICHNE_GENAU(bild(nr - 1), [{ name: `F_${nr}`, von, dx: nr === 1 ? k : 0, dy: nr === 2 ? k : 0, fest: true }], massstab)],
    "Wie viel Newton gehören zu einem Kästchen? Wie oft steckt dieser Wert in der Kraft?",
    `$${deutsch(k * je)}$ N : $${je}$ N $= ${k}$\nDer Pfeil zeigt ${wohin}. Er ist ${k === 1 ? "ein" : k} Kästchen lang.`);
  const winkelOptionen = [15, 30, 45, 60, 75];
  const i = winkelOptionen.indexOf(f.w);
  const nah = [i - 2, i - 1, i + 1, i + 2].filter((j) => j >= 0 && j < 5).sort((x, y) => Math.abs(x - i) - Math.abs(y - i)).slice(0, 2).map((j) => winkelOptionen[j]!);
  return {
    intro: [{ t: "text", parts: [`Auf einen Klotz wirken ${zahlN(f.a * je)} nach rechts und ${zahlN(f.b * je)} nach oben.`] }],
    steps: [
      einzeln(1, f.a, "nach rechts"),
      einzeln(2, f.b, "nach oben"),
      schritt("Zeichne die Ersatzkraft ein.", [ZEICHNE_GENAU(bild(2), [{ name: "F_res", von, dx: f.a, dy: f.b, fest: true }], massstab)],
        "Ergänze in Gedanken beide Pfeile zu einem Rechteck. Welche Ecke liegt dem Angriffspunkt gegenüber?", `Die Ersatzkraft ist die Diagonale: ${f.a} Kästchen nach rechts und ${f.b} nach oben.`),
      betragMessen(je, von, f.a, f.b, (f.a + f.b) * je, breite, hoehe),
      schritt("Welchen Winkel schließt die Ersatzkraft etwa mit der Waagerechten ein?", [wahl(rng, `etwa ${f.w}°`, nah.map((w) => FALSCH(`etwa ${w}°`, "Vergleiche, wie weit die Ersatzkraft zur Seite und wie weit nach oben geht. Gleich weit hieße 45°.")))],
        "Gleich weit zur Seite wie nach oben wären 45°. Liegt dein Pfeil flacher oder steiler, und wie viel?", `Die Ersatzkraft geht ${f.a} Kästchen zur Seite und ${f.b} nach oben: etwa ${f.w}°.`),
    ],
    context: `kombi-ersatzkraft-zeichnen 3 ${f.a}${f.b}${je}`,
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
  const fall = pick(rng, [{ a: 3, b: 2 }, { a: 4, b: 2 }, { a: 5, b: 2 }, { a: 2, b: 3 }, { a: 4, b: 3 }, { a: 5, b: 3 }, { a: 2, b: 4 }, { a: 3, b: 4 }, { a: 5, b: 4 }, { a: 3, b: 5 }, { a: 4, b: 5 }, { a: 2, b: 5 }]);
  const links = rng() < 0.5;
  const breite = Math.max(fall.a, fall.b) + 3, hoehe = Math.max(2 * fall.b, fall.a) + 2;
  const x0 = links ? breite - 1 : 1, v = links ? -1 : 1;
  // Maßstab 0: die Karten zeigen keine eigene Maßstabszeile
  const bild = (res: { von: [number, number]; dx: number; dy: number }): Content => SZENE(breite, hoehe, [
    { name: "F_1", von: [x0, 1], dx: v * fall.a, dy: 0, farbe: 1, koerper: 0 }, { name: "F_2", von: [x0, 1], dx: 0, dy: fall.b, farbe: 2, koerper: 0 }, { von: res.von, dx: res.dx, dy: res.dy, farbe: 3, koerper: 0 },
  ], [{ art: "kasten", x: x0, y: 1, b: 1.2, h: 1.2 }], undefined, { je: 0, einheit: "N" });
  const varianten = shuffled(rng, [
    { b: bild({ von: [x0, 1], dx: v * fall.a, dy: fall.b }), grund: "" },
    { b: bild({ von: [x0 + v * fall.a, 1], dx: -v * fall.a, dy: fall.b }), grund: "Hier verbindet der Pfeil die beiden Spitzen. Wo greift die Ersatzkraft an?" },
    { b: bild({ von: [x0, 1 + fall.b], dx: v * fall.a, dy: fall.b }), grund: "Hier beginnt der Pfeil an der Spitze von F_2. Wo greift die Ersatzkraft am Klotz an?" },
    { b: bild({ von: [x0, 1], dx: v * fall.b, dy: fall.a }), grund: "Der Pfeil beginnt am Klotz. Endet er aber an der Ecke, die F_1 und F_2 zusammen aufspannen?" },
  ]);
  const choice = { t: "choice", options: varianten.map((_, i) => `Bild ${"ABCD"[i]}`), answer: [varianten.findIndex((v) => !v.grund)], cards: varianten.map((v) => v.b), mistakes: varianten.flatMap((v, option) => (v.grund ? [{ option, message: v.grund }] : [])) } as Content;
  return {
    intro: [{ t: "text", parts: ["Vier Kinder haben die Ersatzkraft der Kräfte $F_1$ und $F_2$ als dritten Pfeil eingezeichnet. Nur eine Zeichnung ist richtig."] }],
    steps: [schritt("Welche Zeichnung zeigt die Ersatzkraft richtig?", [choice], "Die Ersatzkraft beginnt am Angriffspunkt und ist die Diagonale des Rechtecks aus beiden Kräften.", "Richtig ist die Diagonale vom Angriffspunkt zur gegenüberliegenden Ecke des Rechtecks.")],
    context: `kombi-ersatzkraft-ablesen 3 ${fall.a}${fall.b}${links}`,
  };
}

/** kombi-gleichgewicht (Katalog): Stufe 1 Körper ruht auf dem Tisch, Stufe 2 hängender Körper: fehlende Kraft ergänzen, Stufe 3 Tauziehen mit drei Kräften */
const RUHE: Frage[] = [
  { frage: "Ein Buch liegt ruhig auf dem Tisch. Welche Kräfte wirken auf das Buch?", richtig: "Gewichtskraft und Kraft des Tisches.", falsch: [FALSCH("Nur die Gewichtskraft.", "Dann würde das Buch nach unten beschleunigt. Was hält es auf?"), FALSCH("Nur die Kraft des Tisches.", "Der Tisch drückt nach oben. Zieht auch etwas nach unten?")], hint: "Was zieht das Buch nach unten? Was hält dagegen?", erklaerung: "Die Erde zieht das Buch nach unten, der Tisch drückt es nach oben. Beide Kräfte heben sich auf." },
  { frage: "Ein Buch liegt ruhig auf dem Tisch. Was gilt für die beiden Kräfte am Buch?", richtig: "Gleich groß und entgegengesetzt.", falsch: [FALSCH("Gleich groß und gleich gerichtet.", "Zwei Kräfte in dieselbe Richtung würden das Buch bewegen. Bewegt es sich?"), FALSCH("Die Gewichtskraft ist größer.", "Dann würde das Buch nach unten beschleunigt. Bewegt es sich?")], hint: "Das Buch bewegt sich nicht. Was folgt daraus für die beiden Kräfte?", erklaerung: "Im Gleichgewicht sind die beiden Kräfte gleich groß und zeigen in entgegengesetzte Richtungen." },
  { frage: "Ein Kasten mit der Gewichtskraft 30 N steht auf dem Boden. Wie groß ist die Kraft des Bodens?", richtig: "30 N nach oben.", falsch: [FALSCH("30 N nach unten.", "Der Boden hält den Kasten. In welche Richtung muss er drücken?"), FALSCH("0 N, der Boden drückt nicht.", "Dann würde der Kasten nach unten beschleunigt. Was hält ihn?")], hint: "Der Kasten bewegt sich nicht. Wie groß muss die Kraft des Bodens sein, und wohin zeigt sie?", erklaerung: "Im Gleichgewicht drückt der Boden genauso stark nach oben, wie die Gewichtskraft nach unten zieht: 30 N." },
  { frage: "An einer Vase auf dem Regalbrett heben sich die Kräfte auf. Was folgt daraus?", richtig: "Ihre Bewegung ändert sich nicht.", falsch: [FALSCH("Auf die Vase wirkt gar keine Kraft.", "Die Erde zieht an der Vase. Heben sich zwei Kräfte auf, sind sie dann weg?"), FALSCH("Das Brett drückt stärker, als die Erde zieht.", "Würde eine Kraft überwiegen, könnten sich die Kräfte dann aufheben?")], hint: "Die Kräfte heben sich auf. Wie groß ist dann die Ersatzkraft?", erklaerung: "Die Ersatzkraft ist $0\\,\\mathsf{N}$, also ändert sich die Bewegung nicht: Die ruhende Vase bleibt in Ruhe." },
  { frage: "Auf einem Tisch liegt ein schwerer Stein, daneben ein leichter Radiergummi. Bei welchem drückt der Tisch stärker nach oben?", richtig: "Beim Stein.", falsch: [FALSCH("Beim Radiergummi.", "Der Tisch hält beide im Gleichgewicht. Welcher hat die größere Gewichtskraft?"), FALSCH("Bei beiden gleich stark.", "Der Tisch muss jeweils die Gewichtskraft ausgleichen. Sind die gleich groß?")], hint: "Wie groß muss die Kraft des Tisches im Vergleich zur Gewichtskraft sein?", erklaerung: "Der Tisch drückt bei jedem Körper genauso stark nach oben, wie dessen Gewichtskraft nach unten zieht. Beim Stein ist das mehr." },
  { frage: "Eine Katze schläft auf dem Sofa. Warum sinkt sie nicht immer tiefer ein?", richtig: "Das Sofa drückt genauso stark dagegen.", falsch: [FALSCH("Die Katze drückt, das Sofa drückt nicht.", "Dann würde die Katze weiter sinken. Was wirkt ihr entgegen?"), FALSCH("Die Erde zieht im Schlaf schwächer.", "Die Gewichtskraft hängt nicht davon ab, ob die Katze schläft. Was hält dagegen?")], hint: "Was zieht die Katze nach unten? Was hält dagegen?", erklaerung: "Das Polster wird etwas eingedrückt und drückt dann genauso stark nach oben, wie die Gewichtskraft nach unten zieht." },
  { frage: "Auf einen ruhenden Kasten wirken 20 N nach unten und 20 N nach oben. Was passiert?", richtig: "Er bleibt in Ruhe.", falsch: [FALSCH("Er bewegt sich nach oben.", "Beide Kräfte sind gleich groß. Welche sollte gewinnen?"), FALSCH("Er bewegt sich nach unten.", "Beide Kräfte sind gleich groß. Welche sollte gewinnen?")], hint: "Wie groß ist die Ersatzkraft, wenn zwei gleich große Kräfte entgegengesetzt wirken?", erklaerung: "Die Ersatzkraft ist 0 N. Der Kasten bleibt in Ruhe." },
  { frage: "Ein Laptop liegt ruhig auf dem Schreibtisch. Welche Aussage stimmt?", richtig: "Die Ersatzkraft ist 0 N.", falsch: [FALSCH("Auf den Laptop wirkt keine Kraft.", "Die Erde zieht auch am ruhenden Laptop. Was hält ihn auf dem Tisch?"), FALSCH("Die Ersatzkraft zeigt nach unten.", "Dann würde der Laptop nach unten beschleunigt. Bewegt er sich?")], hint: "Der Laptop bewegt sich nicht. Was folgt daraus für die Ersatzkraft?", erklaerung: "Gewichtskraft und Kraft des Tisches heben sich auf, die Ersatzkraft ist 0 N." },
];
const HAENGEND = [
  { nom: "Ein Apfel", name: "Apfel", kraft: 1, je: 1 }, { nom: "Ein Buch", name: "Buch", kraft: 2, je: 1 }, { nom: "Eine Melone", name: "Melone", kraft: 5, je: 1 }, { nom: "Ein Rucksack", name: "Rucksack", kraft: 6, je: 2 },
  { nom: "Ein Werkzeugkasten", name: "Kasten", kraft: 10, je: 2 }, { nom: "Ein Koffer", name: "Koffer", kraft: 15, je: 5 }, { nom: "Ein Wasserkasten", name: "Kasten", kraft: 20, je: 5 }, { nom: "Ein Sandsack", name: "Sack", kraft: 40, je: 10 },
  { nom: "Eine Kiste", name: "Kiste", kraft: 50, je: 10 }, { nom: "Ein Fass", name: "Fass", kraft: 120, je: 30 }, { nom: "Ein Motorrad", name: "Motorrad", kraft: 1500, je: 500 }, { nom: "Ein Klavier", name: "Klavier", kraft: 3000, je: 1000 },
  { nom: "Eine Lampe", name: "Lampe", kraft: 4, je: 1 }, { nom: "Ein Blumentopf", name: "Topf", kraft: 8, je: 2 }, { nom: "Ein Vogelhaus", name: "Haus", kraft: 12, je: 4 }, { nom: "Ein Eimer Wasser", name: "Eimer", kraft: 100, je: 20 },
  { nom: "Eine Schaukel mit Kind", name: "Schaukel", kraft: 300, je: 100 }, { nom: "Ein Boxsack", name: "Boxsack", kraft: 250, je: 50 }, { nom: "Ein Kronleuchter", name: "Leuchter", kraft: 150, je: 50 }, { nom: "Ein Auto am Kran", name: "Auto", kraft: 12000, je: 3000 },
  { nom: "Ein Schild", name: "Schild", kraft: 30, je: 10 }, { nom: "Eine Hängematte mit Kind", name: "Matte", kraft: 400, je: 100 },
] as const;

function kombiGleichgewicht(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return poolAufgabe(RUHE, rng, `kombi-gleichgewicht 1`, "Wähle die richtige Aussage.", 24);
  }
  if (level === 2) {
    const fall = pick(rng, HAENGEND);
    const strecke = fall.kraft / fall.je;
    // Körper in der Mitte, Seil bis zur Decke; die Pfeile sind höchstens 5 Kästchen lang und bleiben im Raster
    const szene: KraftSzene = { breite: 8, hoehe: 13, masstab: { je: fall.je, einheit: "N" }, koerper: [{ art: "platte", x: 4, y: 12.6, b: 4, h: 0.4 }, { art: "kasten", x: 4, y: 9.85, b: 0.12, h: 5.1 }, { art: "kasten", x: 4, y: 6.5, b: 3.2, h: 1.6, name: fall.name }], pfeile: [{ name: "F_G", von: [4, 6.5], dx: 0, dy: -strecke, farbe: 1, koerper: 2 }] };
    return {
      intro: [{ t: "text", parts: [`${fall.nom} hängt ruhig an einem Seil. Im Bild ist die Gewichtskraft eingezeichnet, ein Kästchen entspricht $${deutsch(fall.je)}$ N.`] }],
      steps: [
        schritt("Zeichne die Kraft des Seils ein, sodass Gleichgewicht herrscht.", [ZEICHNE(szene, [{ name: "F_S", von: [4, 6.5], dx: 0, dy: strecke, fest: true }], `1 Kästchen entspricht ${deutsch(fall.je)} N`)],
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

/** Kraft = A auf B; r = Richtung dieser Kraft, c = dritter Körper (für Ablenker). Nur Sätze mit eindeutiger Richtung. */
interface Paar {
  a: string;
  b: string;
  c: string;
  r: Wohin;
  kraft: string;
  gegen: string;
  /** Körper vertauscht, Richtung nicht umgekehrt */
  gleich: string;
  dritt: string;
}
type Wohin = "links" | "rechts" | "oben" | "unten";
const GEGENRICHTUNG: Record<Wohin, Wohin> = { links: "rechts", rechts: "links", oben: "unten", unten: "oben" };
const nach = (r: Wohin) => `nach ${r}`;
/** kraftVor/gegenVor: Satzanfang bis vor die Richtung */
const paar = (a: string, b: string, c: string, r: Wohin, kraftVor: string, gegenVor: string, dritt: string): Paar => ({
  a, b, c, r, dritt,
  kraft: `${kraftVor} ${nach(r)}.`,
  gegen: `${gegenVor} ${nach(GEGENRICHTUNG[r])}.`,
  gleich: `${gegenVor} ${nach(r)}.`,
});

const PAARE_KRAFT: Paar[] = [
  paar("Hand", "Ball", "Erde", "rechts", "Die Hand drückt den Ball", "Der Ball drückt die Hand", "Die Erde zieht den Ball nach unten."),
  paar("Ruderblatt", "Wasser", "Boot", "links", "Das Ruderblatt drückt das Wasser", "Das Wasser drückt das Ruderblatt", "Das Wasser trägt das Boot nach oben."),
  paar("Auto", "Mauer", "Straße", "rechts", "Das Auto drückt die Mauer", "Die Mauer drückt das Auto", "Die Straße trägt das Auto nach oben."),
  paar("Magnet", "Eisenkugel", "Tisch", "links", "Der Magnet zieht die Eisenkugel", "Die Eisenkugel zieht den Magneten", "Der Tisch trägt die Eisenkugel nach oben."),
  paar("Buch", "Tisch", "Erde", "unten", "Das Buch drückt den Tisch", "Der Tisch drückt das Buch", "Die Erde zieht das Buch nach unten."),
  paar("Fuß", "Ball", "Rasen", "rechts", "Der Fuß drückt den Ball", "Der Ball drückt den Fuß", "Der Rasen trägt den Ball nach oben."),
  paar("Hammer", "Nagel", "Holz", "unten", "Der Hammer drückt den Nagel", "Der Nagel drückt den Hammer", "Das Holz drückt den Nagel nach oben."),
  paar("Pferd", "Wagen", "Boden", "rechts", "Das Pferd zieht den Wagen", "Der Wagen zieht das Pferd", "Der Boden trägt den Wagen nach oben."),
  paar("Mensch", "Wand", "Boden", "rechts", "Der Mensch drückt die Wand", "Die Wand drückt den Menschen", "Der Boden trägt den Menschen nach oben."),
  paar("Fuß", "Boden", "Erde", "links", "Beim Abstoßen drückt der Fuß den Boden", "Der Boden drückt den Fuß", "Die Erde zieht den Fuß nach unten."),
  paar("Schwimmer", "Wasser", "Erde", "links", "Der Schwimmer drückt das Wasser", "Das Wasser drückt den Schwimmer", "Die Erde zieht den Schwimmer nach unten."),
  paar("Sehne", "Pfeil", "Erde", "rechts", "Die Sehne drückt den Pfeil", "Der Pfeil drückt die Sehne", "Die Erde zieht den Pfeil nach unten."),
  paar("Lkw", "Anhänger", "Straße", "rechts", "Der Lkw drückt den Anhänger", "Der Anhänger drückt den Lkw", "Die Straße trägt den Anhänger nach oben."),
  paar("Kugel", "Kegel", "Bahn", "rechts", "Die Bowlingkugel drückt den Kegel", "Der Kegel drückt die Bowlingkugel", "Die Bahn trägt den Kegel nach oben."),
  paar("Rotor", "Luft", "Erde", "unten", "Der Rotor drückt die Luft", "Die Luft drückt den Rotor", "Die Erde zieht den Rotor nach unten."),
  paar("Schläger", "Ball", "Erde", "rechts", "Der Tennisschläger drückt den Ball", "Der Ball drückt den Tennisschläger", "Die Erde zieht den Ball nach unten."),
  paar("Kind", "Seil", "Baum", "unten", "Das Kind zieht das Seil", "Das Seil zieht das Kind", "Der Baum zieht das Seil nach oben."),
  paar("Seil", "Kiste", "Erde", "oben", "Das Kranseil zieht die Kiste", "Die Kiste zieht das Kranseil", "Die Erde zieht die Kiste nach unten."),
  paar("Katze", "Sofa", "Erde", "unten", "Die Katze drückt das Sofa", "Das Sofa drückt die Katze", "Die Erde zieht die Katze nach unten."),
  paar("Schneeball", "Wand", "Erde", "rechts", "Der Schneeball drückt die Wand", "Die Wand drückt den Schneeball", "Die Erde zieht den Schneeball nach unten."),
  paar("Hund", "Leine", "Boden", "rechts", "Der Hund zieht die Leine", "Die Leine zieht den Hund", "Der Boden trägt den Hund nach oben."),
  paar("Erde", "Apfel", "Ast", "unten", "Die Erde zieht den Apfel", "Der Apfel zieht die Erde", "Der Ast zieht den Apfel nach oben."),
  paar("Kind", "Schlitten", "Erde", "links", "Das Kind zieht den Schlitten", "Der Schlitten zieht das Kind", "Die Erde zieht den Schlitten nach unten."),
  paar("Traktor", "Anhänger", "Acker", "links", "Der Traktor zieht den Anhänger", "Der Anhänger zieht den Traktor", "Der Acker trägt den Anhänger nach oben."),
];

/** Stufe 3: Szene zum Zeichnen. zug = die Kraft auf B zeigt zu A hin, sonst von A weg; je = Newton je Kästchen */
interface ZeichenFall { a: string; b: string; satz: string; achse: "x" | "y"; zug: boolean; je: number; r?: "oben" | "unten" }
const ZEICHENFAELLE: ZeichenFall[] = [
  { a: "Hand", b: "Ball", satz: "Die Hand drückt den Ball", achse: "x", zug: false, je: 1 },
  { a: "Fuß", b: "Ball", satz: "Der Fuß drückt den Ball", achse: "x", zug: false, je: 100 },
  { a: "Schläger", b: "Ball", satz: "Der Tennisschläger drückt den Ball", achse: "x", zug: false, je: 100 },
  { a: "Mensch", b: "Wand", satz: "Der Mensch drückt die Wand", achse: "x", zug: false, je: 100 },
  { a: "Auto", b: "Mauer", satz: "Beim Aufprall drückt das Auto die Mauer", achse: "x", zug: false, je: 1000 },
  { a: "Lkw", b: "Anhänger", satz: "Der Lkw drückt den Anhänger", achse: "x", zug: false, je: 1000 },
  { a: "Kind", b: "Kiste", satz: "Das Kind drückt die Kiste", achse: "x", zug: false, je: 10 },
  { a: "Schwimmer", b: "Wasser", satz: "Der Schwimmer drückt das Wasser", achse: "x", zug: false, je: 10 },
  { a: "Kugel", b: "Kegel", satz: "Die Bowlingkugel drückt den Kegel", achse: "x", zug: false, je: 10 },
  { a: "Magnet", b: "Eisenkugel", satz: "Der Magnet zieht die Eisenkugel", achse: "x", zug: true, je: 1 },
  { a: "Pferd", b: "Wagen", satz: "Das Pferd zieht den Wagen", achse: "x", zug: true, je: 100 },
  { a: "Kind", b: "Schlitten", satz: "Das Kind zieht den Schlitten", achse: "x", zug: true, je: 10 },
  { a: "Traktor", b: "Anhänger", satz: "Der Traktor zieht den Anhänger", achse: "x", zug: true, je: 1000 },
  { a: "Hund", b: "Leine", satz: "Der Hund zieht die Leine", achse: "x", zug: true, je: 10 },
  { a: "Buch", b: "Tisch", satz: "Das Buch drückt den Tisch", achse: "y", zug: false, je: 1, r: "unten" },
  { a: "Katze", b: "Sofa", satz: "Die Katze drückt das Sofa", achse: "y", zug: false, je: 10, r: "unten" },
  { a: "Hammer", b: "Nagel", satz: "Der Hammer drückt den Nagel", achse: "y", zug: false, je: 100, r: "unten" },
  { a: "Rotor", b: "Luft", satz: "Der Rotor eines Hubschraubers drückt die Luft", achse: "y", zug: false, je: 10000, r: "unten" },
  { a: "Erde", b: "Apfel", satz: "Die Erde zieht den Apfel", achse: "y", zug: true, je: 0.5, r: "unten" },
  { a: "Kranseil", b: "Kiste", satz: "Das Kranseil zieht die Kiste", achse: "y", zug: true, je: 1000, r: "oben" },
  { a: "Magnet", b: "Nagel", satz: "Der Magnet zieht den Nagel", achse: "y", zug: true, je: 0.5, r: "oben" },
];

const paarGruende = (f: Paar) => ({
  vonA: "Von diesem Körper geht schon die erste Kraft aus. Wer wirkt auf ihn zurück?",
  dritter: `In der ersten Kraft wirken ${f.a} und ${f.b} aufeinander. Gehört dieser Körper dazu?`,
  aufB: "Auf diesen Körper wirkt schon die erste Kraft. Wen trifft die Gegenkraft?",
});

function wechselPaarErkennen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const gewaehlt = sample(rng, PAARE_KRAFT, 3);
    return {
      steps: [schritt("Verbinde jede Kraft mit ihrer Gegenkraft. Drei Karten bleiben übrig.", [zuordnen(rng, gewaehlt.map((p) => ({
        links: p.kraft, rechts: p.gegen,
        grund: (gewaehlteKarte: string) => (gewaehlteKarte === p.gleich
          ? "Die Körper sind hier vertauscht, aber schau auf die Richtung. Wie liegen Kraft und Gegenkraft zueinander?"
          : "Welche zwei Körper kommen in der Kraft vor? Die Gegenkraft wirkt vom zweiten auf den ersten."),
      })), gewaehlt.map((p) => p.gleich))],
        "Wer wirkt bei der Gegenkraft auf wen, und in welche Richtung?", gewaehlt.map((p) => `${p.kraft}\nGegenkraft: ${p.gegen}`).join("\n"))],
      context: `wechsel-paar-erkennen 1 ${gewaehlt.map((p) => p.kraft).join("")}`,
    };
  }
  if (level === 2) {
    const f = pick(rng, PAARE_KRAFT);
    const g = paarGruende(f);
    const quer: Wohin = f.r === "links" || f.r === "rechts" ? "unten" : "rechts";
    const von = selectGap(rng, f.b, [FALSCH(f.a, g.vonA), FALSCH(f.c, g.dritter)]);
    const auf = selectGap(rng, f.a, [FALSCH(f.b, g.aufB), FALSCH(f.c, g.dritter)]);
    const richtung = selectGap(rng, nach(GEGENRICHTUNG[f.r]), [
      FALSCH(nach(f.r), "In diese Richtung zeigt schon die erste Kraft. Wie liegen Kraft und Gegenkraft zueinander?"),
      FALSCH(nach(quer), "Kraft und Gegenkraft liegen auf derselben Linie. Schau auf die Richtung der ersten Kraft."),
    ]);
    return {
      intro: [{ t: "text", parts: [f.kraft] }],
      steps: [schritt("Beschreibe die Gegenkraft.", [{ t: "text", parts: ["Sie wird ausgeübt von: ", von, ". Sie wirkt auf: ", auf, ". Sie zeigt ", richtung, "."] }],
        "Welche zwei Körper kommen im Satz vor? Wer wirkt bei der Gegenkraft auf wen?", `Die Gegenkraft wirkt zwischen denselben Körpern, nur andersherum: ${f.gegen}`)],
      context: `wechsel-paar-erkennen 2 ${f.kraft}`,
    };
  }
  // Stufe 3: Gegenkraft mit Angriffspunkt, Richtung und Länge zeichnen
  const fall = pick(rng, ZEICHENFAELLE);
  const k = between(rng, 2, 4);
  const gespiegelt = rng() < 0.5;
  const betrag = k * fall.je;
  let szene: KraftSzene, pA: [number, number], pB: [number, number], d: [number, number], richtung: Wohin;
  if (fall.achse === "x") {
    // A links: bei Druck drückt die Kraft auf B nach rechts, bei Zug nach links
    const xA = fall.zug ? 3.5 : 6.5, xB = fall.zug ? 12.5 : 9.5;
    const spiegel = (x: number) => (gespiegelt ? 16 - x : x);
    pA = [spiegel(xA), 2]; pB = [spiegel(xB), 2];
    const vz = (fall.zug ? -1 : 1) * (gespiegelt ? -1 : 1);
    d = [vz * k, 0]; richtung = vz > 0 ? "rechts" : "links";
    szene = { breite: 16, hoehe: 5, masstab: { je: fall.je, einheit: "N" }, punkte: [pA, pB], koerper: [
      { art: "kasten", x: pA[0], y: 2.5, b: 3, h: 2, name: fall.a },
      { art: "kasten", x: pB[0], y: 2.5, b: 3, h: 2, name: fall.b },
    ] };
  } else {
    const oben = fall.r === "oben";
    // Zug: A steht weit weg auf der Seite, zu der die Kraft zeigt; Druck: A liegt direkt an der anderen Seite
    const yA = fall.zug ? (oben ? 8.5 : 1.5) : 6.5, yB = fall.zug ? (oben ? 1.5 : 8.5) : 4.5;
    const x = gespiegelt ? 4 : 8;
    pA = [x, yA]; pB = [x, yB];
    d = [0, (oben ? 1 : -1) * k]; richtung = oben ? "oben" : "unten";
    szene = { breite: 12, hoehe: 11, masstab: { je: fall.je, einheit: "N" }, punkte: [pA, pB], koerper: [
      { art: "kasten", x: 6, y: yA, b: 5, h: 2, name: fall.a },
      { art: "kasten", x: 6, y: yB, b: 5, h: 2, name: fall.b },
    ] };
  }
  szene.pfeile = [{ name: "F_1", von: pB, dx: d[0], dy: d[1], farbe: 1, koerper: 1 }];
  const zurueck = GEGENRICHTUNG[richtung];
  return {
    intro: [{ t: "text", parts: [`${fall.satz} mit ${mit(betrag, "N")} ${nach(richtung)}. Diese Kraft ist der Pfeil $F_1$.`] }],
    steps: [schritt("Zeichne die Gegenkraft $F_2$ und beginne an einem der beiden Punkte.", [ZEICHNE(szene, [{ name: "F_2", von: pA, dx: -d[0], dy: -d[1] }], `1 Kästchen entspricht ${mit(fall.je, "N")}`)],
      "Auf welchen Körper wirkt die Gegenkraft? Wie groß ist sie, und wohin zeigt sie?", `Die Gegenkraft wirkt vom Körper „${fall.b}“ auf den Körper „${fall.a}“. Sie greift also bei „${fall.a}“ an, ist ebenfalls ${mit(betrag, "N")} groß und zeigt ${nach(zurueck)}.`)],
    context: `wechsel-paar-erkennen 3 ${fall.satz} ${k} ${richtung} ${gespiegelt}`,
  };
}

/** wechsel-oder-gleichgewicht (Katalog): Stufe 1 Kräftepaar einordnen, Stufe 2 beide Paare unterscheiden, Stufe 3 im Bild markieren */
type PaarArt = "w" | "g" | "k";
const PAAR_ART: Record<PaarArt, string> = { w: "Wechselwirkung", g: "Gleichgewicht", k: "Keins von beiden" };
const EINORDNEN: { a: string; b: string; art: PaarArt }[] = [
  { art: "w", a: "Die Hand drückt auf die Wand.", b: "Die Wand drückt auf die Hand." },
  { art: "w", a: "Der Hammer drückt auf den Nagel.", b: "Der Nagel drückt auf den Hammer." },
  { art: "w", a: "Der Magnet zieht die Eisenkugel an.", b: "Die Eisenkugel zieht den Magneten an." },
  { art: "w", a: "Der Fuß drückt auf den Boden.", b: "Der Boden drückt auf den Fuß." },
  { art: "w", a: "Die Erde zieht den Mond an.", b: "Der Mond zieht die Erde an." },
  { art: "w", a: "Das Kind zieht am Seil.", b: "Das Seil zieht am Kind." },
  { art: "w", a: "Das Boot drückt auf das Wasser.", b: "Das Wasser drückt auf das Boot." },
  { art: "w", a: "Eine Schwimmerin schiebt mit den Händen Wasser nach hinten.", b: "Dabei wird sie vom Wasser nach vorn gedrückt." },
  { art: "w", a: "Eine Rakete stößt Gase nach unten aus.", b: "Die Gase treiben die Rakete nach oben." },
  { art: "w", a: "Dein Tritt beschleunigt den Ball.", b: "Beim Schuss spürst du den Ball hart am Fuß." },
  { art: "w", a: "Ein Kletterer zieht an einem Griff nach unten.", b: "Der Griff hält den Kletterer mit einem Zug nach oben." },
  { art: "w", a: "Die Erde hält den Mond auf seiner Bahn.", b: "Auch an der Erde zieht der Mond." },
  { art: "g", a: "Die linke Hand drückt von links auf den Ball.", b: "Die rechte Hand drückt gleich stark von rechts auf den Ball." },
  { art: "g", a: "Die Erde zieht die Lampe nach unten.", b: "Das Kabel zieht die ruhende Lampe nach oben." },
  { art: "g", a: "Die Erde zieht den Apfel am Baum nach unten.", b: "Der Ast zieht den ruhenden Apfel nach oben." },
  { art: "g", a: "Die Erde zieht das Boot nach unten.", b: "Das Wasser drückt das ruhende Boot nach oben." },
  { art: "g", a: "Die Straße schiebt die Antriebsräder des Autos nach vorn.", b: "Luft und Reibung bremsen das gleichmäßig fahrende Auto ebenso stark." },
  { art: "g", a: "Das linke Team zieht den Knoten im Seil nach links.", b: "Das rechte Team zieht den ruhenden Knoten gleich stark nach rechts." },
  { art: "g", a: "Die Erde zieht den Koffer in deiner Hand nach unten.", b: "Deine Hand zieht den ruhenden Koffer nach oben." },
  { art: "k", a: "Die Erde zieht das Buch nach unten.", b: "Das Buch drückt auf den Tisch nach unten." },
  { art: "k", a: "Die Lokomotive zieht den ersten Wagen nach vorn.", b: "Der erste Wagen zieht den zweiten Wagen nach vorn." },
  { art: "k", a: "Die Hand drückt auf den Schrank.", b: "Der Boden drückt den Schrank nach oben." },
  { art: "k", a: "Die Erde zieht den Apfel nach unten.", b: "Die Erde zieht den Ast nach unten." },
  { art: "k", a: "Der Tisch drückt auf das Buch nach oben.", b: "Das Buch drückt die Lampe darauf nach oben." },
  { art: "k", a: "Das Kind zieht den Schlitten nach vorn.", b: "Der Schnee bremst das Kind." },
  { art: "k", a: "Die Erde zieht die Vase nach unten.", b: "Die Vase drückt auf den Erdboden nach unten." },
  { art: "k", a: "Die Erde zieht dich an.", b: "Du drückst mit den Füßen auf die Erde." },
  { art: "k", a: "Die linke Hand drückt auf den Ball.", b: "Der Ball drückt auf die rechte Hand." },
  { art: "k", a: "Das Kind zieht am Seil.", b: "Das Seil zieht am Baum." },
  { art: "k", a: "Der Magnet zieht den Nagel an.", b: "Der Nagel zieht an dem Faden, der ihn festhält." },
];
const ART_GRUND: Record<PaarArt, Record<Exclude<PaarArt, never>, string>> = {
  w: { w: "", g: "Für ein Gleichgewicht greifen beide Kräfte am selben Körper an. Auf wen wirkt hier jede Kraft?", k: "Schau, ob in beiden Sätzen dieselben zwei Körper vorkommen und wer auf wen wirkt." },
  g: { g: "", w: "Bei einem Wechselwirkungspaar wirken zwei Körper aufeinander. Auf wen wirkt hier jede Kraft?", k: "Auf wen wirkt jede Kraft, und in welche Richtungen zeigen die beiden?" },
  k: { k: "", w: "Bei einem Wechselwirkungspaar wirkt A auf B und B auf A. Ist das hier so?", g: "Für ein Gleichgewicht greifen beide am selben Körper an und zeigen gegeneinander. Ist das hier so?" },
};
const ART_ERKL: Record<PaarArt, string> = {
  w: "Zwei Körper wirken aufeinander: ein Wechselwirkungspaar.",
  g: "Beide Kräfte greifen am selben Körper an, sind gleich groß und entgegengesetzt: ein Kräftegleichgewicht.",
  k: "Die Kräfte wirken weder wechselseitig zwischen zwei Körpern noch gegeneinander am selben Körper: keins von beiden.",
};

/** Ruhende Gegenstände für die Stufen 2 und 3: Erde zieht (G), Halterung trägt (S), Gegenkräfte dazu */
interface Ruhe { ding: string; halter: string; ort: string; g: string; s: string; gg: string; sg: string; haengt: boolean }
const ruhe = (ding: string, dingNom: string, dingAkk: string, halter: string, halterNom: string, halterAkk: string, verbS: string, verbSg: string, ort: string, haengt = false): Ruhe => ({
  ding, halter, ort, haengt,
  g: `Die Erde zieht ${dingAkk} nach unten.`,
  gg: `${dingNom} zieht die Erde nach oben.`,
  s: `${halterNom} ${verbS} ${dingAkk} nach oben.`,
  sg: `${dingNom} ${verbSg} ${halterAkk} nach unten.`,
});
const RUHEFAELLE: Ruhe[] = [
  ruhe("Buch", "Das Buch", "das Buch", "Tisch", "Der Tisch", "den Tisch", "drückt", "drückt", "Ein Buch liegt auf dem Tisch."),
  ruhe("Vase", "Die Vase", "die Vase", "Regal", "Das Regal", "das Regal", "drückt", "drückt", "Eine Vase steht im Regal."),
  ruhe("Teller", "Der Teller", "den Teller", "Tisch", "Der Tisch", "den Tisch", "drückt", "drückt", "Ein Teller steht auf dem Tisch."),
  ruhe("Koffer", "Der Koffer", "den Koffer", "Waage", "Die Waage", "die Waage", "drückt", "drückt", "Ein Koffer steht auf der Waage."),
  ruhe("Lampe", "Die Lampe", "die Lampe", "Kabel", "Das Kabel", "das Kabel", "zieht", "zieht", "Eine Lampe hängt ruhig an einem Kabel.", true),
  ruhe("Apfel", "Der Apfel", "den Apfel", "Ast", "Der Ast", "den Ast", "zieht", "zieht", "Ein Apfel hängt ruhig am Ast.", true),
  ruhe("Schild", "Das Schild", "das Schild", "Haken", "Der Haken", "den Haken", "zieht", "zieht", "Ein Schild hängt ruhig an einem Haken.", true),
  ruhe("Schaukel", "Die Schaukel", "die Schaukel", "Seil", "Das Seil", "das Seil", "zieht", "zieht", "Eine Schaukel hängt ruhig an einem Seil.", true),
];
/** zwei Sätze als ein Satz mit „und“ (alle Sätze beginnen mit Artikel) */
const und = (a: string, b: string) => `${a.slice(0, -1)}, und ${b.charAt(0).toLowerCase()}${b.slice(1)}`;

function wechselOderGleichgewicht(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const arten = sample(rng, ["w", "g", "k"] as PaarArt[], 2);
    const zwei = arten.map((art) => pick(rng, EINORDNEN.filter((p) => p.art === art)));
    return {
      intro: [{ t: "text", parts: ["Ordne jedes Kräftepaar ein."] }],
      steps: zwei.map((p) => schritt(`Kraft 1: ${p.a}\nKraft 2: ${p.b}`, [wahl(rng, PAAR_ART[p.art], (["w", "g", "k"] as PaarArt[]).filter((x) => x !== p.art).map((x) => FALSCH(PAAR_ART[x], ART_GRUND[p.art][x])))],
        "Auf welchen Körper wirkt jede Kraft, und wer übt sie aus?", ART_ERKL[p.art])),
      context: `wechsel-oder-gleichgewicht 1 ${zwei.map((p) => p.a + p.b).join("|")}`,
    };
  }
  if (level === 2) {
    const f = pick(rng, RUHEFAELLE);
    const art = pick(rng, ["gegenG", "gegenS", "gleich", "wwG", "wwS"] as const);
    let frageText: string, richtig: string, falsch: ReturnType<typeof FALSCH>[], tipp: string, erkl: string;
    if (art === "gegenG") {
      frageText = `„${f.g}“ Welche Kraft ist die Gegenkraft dazu?`; richtig = f.gg;
      falsch = [FALSCH(f.s, "Diese Kraft greift am selben Körper an. Die Gegenkraft wirkt auf den Körper, der die Kraft ausübt."), FALSCH(f.sg, "Hier kommt die Erde nicht vor. Die Gegenkraft wirkt zwischen denselben zwei Körpern.")];
      tipp = "Wer übt die Kraft im Satz aus, und auf wen? Bei der Gegenkraft ist es andersherum."; erkl = f.gg;
    } else if (art === "gegenS") {
      frageText = `„${f.s}“ Welche Kraft ist die Gegenkraft dazu?`; richtig = f.sg;
      falsch = [FALSCH(f.g, "Diese Kraft greift am selben Körper an. Die Gegenkraft wirkt auf den Körper, der die Kraft ausübt."), FALSCH(f.gg, "Diese Kraft gehört zur Erde. Welche zwei Körper kommen im Satz vor?")];
      tipp = "Wer übt die Kraft im Satz aus, und auf wen? Bei der Gegenkraft ist es andersherum."; erkl = f.sg;
    } else if (art === "gleich") {
      frageText = "Welche zwei Kräfte bilden ein Kräftegleichgewicht?"; richtig = und(f.g, f.s);
      falsch = [FALSCH(und(f.s, f.sg), "Diese Kräfte greifen an zwei verschiedenen Körpern an. Was braucht ein Gleichgewicht?"), FALSCH(und(f.g, f.gg), "Diese Kräfte greifen an zwei verschiedenen Körpern an. Was braucht ein Gleichgewicht?")];
      tipp = "Bei einem Gleichgewicht greifen beide Kräfte am selben Körper an. Auf wen wirkt jede?"; erkl = `Beide Kräfte greifen am Körper „${f.ding}“ an und heben sich auf.`;
    } else {
      const g = art === "wwG";
      frageText = g ? `Welches Wechselwirkungspaar gehört zur Anziehung durch die Erde?` : `Welche zwei Kräfte bilden ein Wechselwirkungspaar zwischen ${f.ding} und ${f.halter}?`;
      richtig = g ? und(f.g, f.gg) : und(f.s, f.sg);
      falsch = [FALSCH(und(f.g, f.s), "Beide Kräfte greifen am selben Körper an. Ein Wechselwirkungspaar greift an zwei Körpern an."), FALSCH(g ? und(f.s, f.sg) : und(f.g, f.gg), g ? "Kommt die Erde in diesen beiden Sätzen vor?" : `Kommt „${f.halter}“ in diesen beiden Sätzen vor?`)];
      tipp = "Bei einem Wechselwirkungspaar wirkt A auf B und B auf A."; erkl = richtig;
    }
    return {
      intro: [{ t: "text", parts: [f.ort] }],
      steps: [schritt(frageText, [wahl(rng, richtig, falsch)], tipp, erkl)],
      context: `wechsel-oder-gleichgewicht 2 ${f.ding} ${art}`,
    };
  }
  // Stufe 3: vier Pfeile, Namen gemischt; beide Paare im Bild antippen
  const f = pick(rng, RUHEFAELLE);
  const k = between(rng, 2, 3);
  const links = rng() < 0.5;
  const x = (v: number) => (links ? 12 - v : v);
  // hängend: Halter oben, sonst Halter unter dem Gegenstand; die Erde liegt immer ganz unten
  // hängend: Die Aufhängung reicht als Stiel bis an den Gegenstand, damit die Berührstelle sichtbar ist
  const yDing = f.haengt ? 5.5 : 6, yHalter = f.haengt ? 8.75 : 4.5;
  const yKontakt = f.haengt ? 6.5 : 5;
  const roh = [
    { art: "G", von: [x(f.haengt ? 7.25 : 7), yDing] as [number, number], dy: -k, koerper: 0, satz: f.g },
    { art: "S", von: [x(f.haengt ? 7.25 : 7.5), yKontakt] as [number, number], dy: k, koerper: 0, satz: f.s },
    { art: "Sg", von: [x(f.haengt ? 4.75 : 4.5), yKontakt] as [number, number], dy: -k, koerper: 1, satz: f.sg },
    { art: "Gg", von: [x(11), 0.75] as [number, number], dy: k, koerper: 2, satz: f.gg },
  ];
  const pfeile = shuffled(rng, roh).map((p, i) => ({ ...p, name: `F_${i + 1}`, farbe: (p.art === "G" || p.art === "Gg" ? 1 : 2) as 1 | 2 }));
  const szene: KraftSzene = { breite: 12, hoehe: 11, masstab: { je: 1, einheit: "N" }, koerper: [
    { art: "kasten", x: 6, y: yDing, b: f.haengt ? 5 : 4, h: 2, name: f.ding },
    { art: "kasten", x: 6, y: yHalter, b: f.haengt ? 3 : 8, h: f.haengt ? 4.5 : 1, name: f.halter },
    { art: "kasten", x: 6, y: 0.5, b: 12, h: 1, name: "Erde" },
  ], pfeile: pfeile.map((p) => ({ name: p.name, von: p.von, dx: 0, dy: p.dy, farbe: p.farbe, koerper: p.koerper })) };
  const pf = pfeile.map((p) => ({ name: p.name, koerper: p.koerper, dx: 0, dy: p.dy }));
  const nr = (art: string) => pfeile.findIndex((p) => p.art === art);
  const gesucht = pick(rng, pfeile);
  const partner = ({ G: "Gg", Gg: "G", S: "Sg", Sg: "S" } as Record<string, string>)[gesucht.art]!;
  const name = (i: number) => `$${pfeile[i]!.name}$`;
  const gleich = schritt("Tippe die zwei Pfeile an, die ein Kräftegleichgewicht bilden.", [WAEHLE(szene, "gleichgewicht", pf, [nr("G"), nr("S")].sort((a, b) => a - b))],
    "Ein Gleichgewicht: zwei Kräfte am selben Körper. Welcher Körper wird von zwei Seiten gezogen oder gedrückt?", `${name(nr("G"))} und ${name(nr("S"))} greifen beide am Körper „${f.ding}“ an und heben sich auf.`);
  const ww = schritt(`Tippe das Wechselwirkungspaar an, zu dem $${gesucht.name}$ gehört.`, [WAEHLE(szene, "wechselwirkung", pf, [nr(gesucht.art), nr(partner)].sort((a, b) => a - b))],
    `Wer übt $${gesucht.name}$ aus, und auf wen wirkt die Kraft? Die Gegenkraft ist andersherum.`, `${name(nr(gesucht.art))} und ${name(nr(partner))} wirken zwischen denselben zwei Körpern, an verschiedenen Körpern und entgegengesetzt.`);
  const erstGleich = rng() < 0.5;
  return {
    intro: [{ t: "text", parts: [`${f.ort} ${pfeile.map((p) => `$${p.name}$: ${p.satz}`).join(" ")}`] }],
    steps: erstGleich ? [gleich, ww] : [ww, gleich],
    context: `wechsel-oder-gleichgewicht 3 ${f.ding} ${k} ${links} ${erstGleich} ${pfeile.map((p) => p.art).join("")} ${gesucht.art}`,
  };
}

/** wechsel-fehlvorstellung (Katalog): „Der Stärkere drückt mit mehr Kraft“, „Der Lkw übt mehr Kraft aus als der Pkw“ */
interface FehlFall {
  id: string;
  thema: string;
  richtig: string;
  falsch: [{ text: string; grund: string }, { text: string; grund: string }];
  grund: string;
  falscheGruende: { text: string; grund: string }[];
  hint: string;
}
const GLEICH_HINT = "Zwei Körper wirken aufeinander. Was gilt dann für die beiden Kräfte?";
const fehl = (id: string, thema: string, richtig: string, f1: [string, string], f2: [string, string], grund: string, gruende: [string, string][], hint = GLEICH_HINT): FehlFall => ({
  id, thema, richtig, hint, grund,
  falsch: [{ text: f1[0], grund: f1[1] }, { text: f2[0], grund: f2[1] }],
  falscheGruende: gruende.map(([text, g]) => ({ text, grund: g })),
});
const WW_FEHL: FehlFall[] = [
  fehl("lkw", "Ein Lkw stößt mit einem Pkw zusammen. Wer übt die größere Kraft aus?", "Beide üben gleich große Kräfte aus.",
    ["Der Lkw, er ist viel schwerer.", "Die Masse des Lkw ist größer. Ändert das etwas an der Größe von Kraft und Gegenkraft?"], ["Der Pkw, er wird stärker beschädigt.", "Der Schaden zeigt die Wirkung. Ist damit die Kraft größer?"],
    "Kraft und Gegenkraft sind stets gleich groß.",
    [["Beide Fahrzeuge sind beim Stoß gleich schnell.", "Die Geschwindigkeiten müssen nicht gleich sein. Was gilt für jedes Kräftepaar?"], ["Die zwei Kräfte heben sich gegenseitig auf.", "Die Kräfte greifen an verschiedenen Fahrzeugen an. Können sie sich aufheben?"], ["Der schwerere Körper drückt immer stärker.", "Stimmt das für Kraft und Gegenkraft zwischen zwei Körpern?"]]),
  fehl("inline", "Ein Erwachsener und ein Kind drücken auf Inlinern gegeneinander. Wer drückt stärker?", "Beide drücken gleich stark.",
    ["Der Erwachsene, er ist stärker.", "Stärker sein heißt hier nicht mehr Kraft. Was gilt für Kraft und Gegenkraft?"], ["Das Kind, es rollt schneller weg.", "Das schnelle Wegrollen liegt an der kleinen Masse. Was gilt für die Kräfte?"],
    "Die beiden Kräfte sind ein Wechselwirkungspaar.",
    [["Beide Personen haben gleich starke Muskeln.", "Haben ein Kind und ein Erwachsener gleich große Muskeln?"], ["Die zwei Kräfte heben sich gegenseitig auf.", "Die Kräfte greifen an verschiedenen Personen an. Können sie sich aufheben?"], ["Das Kind wird schneller und bekommt mehr Kraft.", "Die größere Geschwindigkeit hat einen anderen Grund. Welcher Unterschied zwischen beiden zählt?"]]),
  fehl("muecke", "Eine Mücke prallt auf die Scheibe eines fahrenden Autos. Wer erfährt die größere Kraft?", "Beide erfahren gleich große Kräfte.",
    ["Die Mücke, sie zerplatzt ja.", "Die Zerstörung zeigt die Wirkung. Ist damit die Kraft größer?"], ["Das Auto, es ist viel schwerer.", "Die Masse ändert die Größe der Gegenkraft nicht. Was gilt für das Paar?"],
    "Die Kräfte sind ein Wechselwirkungspaar.",
    [["Die stabile Scheibe drückt deshalb gleich stark.", "Stabil oder nicht: Was bestimmt die Größe der Gegenkraft?"], ["Die Mücke bremst das Auto genauso stark ab.", "Gleiche Kraft heißt nicht gleiche Änderung der Geschwindigkeit. Was ist verschieden?"], ["Die zwei Kräfte heben sich gegenseitig auf.", "Die Kräfte greifen an Mücke und Scheibe an. Können sie sich aufheben?"]]),
  fehl("ball", "Ein Kind tritt gegen einen Fußball. Wer übt die größere Kraft aus?", "Fuß und Ball üben gleich große Kräfte aus.",
    ["Der Fuß, der Ball fliegt ja weg.", "Der Ball fliegt, weil er wenig Masse hat. Heißt das mehr Kraft?"], ["Der Ball, er tut am Fuß weh.", "Weh tun zeigt, dass eine Kraft wirkt. Ist sie deshalb größer?"],
    "Der Ball wirkt genauso stark auf den Fuß zurück.",
    [["Der runde Ball gibt beim Treten etwas nach.", "Die Form ändert nichts an der Regel. Was gilt für jedes Kräftepaar?"], ["Der Ball hat viel weniger Masse als der Fuß.", "Die Masse erklärt die Bewegung, nicht die Größe der Kräfte. Was gilt für das Paar?"], ["Der Fuß bewegt sich zuerst und gibt die Kraft vor.", "Wer zuerst da ist, zählt nicht. Was gilt für beide Kräfte?"]]),
  fehl("hammer", "Ein Hammer schlägt auf einen Nagel. Wer übt die größere Kraft aus?", "Beide üben gleich große Kräfte aus.",
    ["Der Hammer, er ist viel schwerer.", "Die Masse ändert nichts an der Größe der Gegenkraft. Was gilt?"], ["Der Hammer, der Nagel tut ja nichts.", "Der Hammer wird beim Treffen abgebremst. Wirkt also etwas auf ihn?"],
    "Der Nagel wirkt genauso stark auf den Hammer.",
    [["Der Nagel geht ins Holz und drückt deshalb mit.", "Was der Nagel im Holz macht, ändert das Paar nicht. Was gilt für beide Kräfte?"], ["Hammer und Nagel bestehen beide aus Metall.", "Das Material entscheidet nicht. Was gilt für jedes Kräftepaar?"], ["Die zwei Kräfte heben sich am Nagel wieder auf.", "Der Nagel bewegt sich doch. An welchem Körper greift jede Kraft an?"]]),
  fehl("leine", "Ein Hund zieht an seiner Leine. Wer zieht stärker: der Hund an der Leine oder die Leine am Hund?", "Beide ziehen gleich stark.",
    ["Der Hund, er zieht ja.", "Wer anfängt, zählt nicht. Was gilt für Kraft und Gegenkraft?"], ["Die Leine, sie hält ihn zurück.", "Dass die Leine hält, heißt nicht mehr Kraft. Was gilt für das Paar?"],
    "Hund und Leine bilden ein Wechselwirkungspaar.",
    [["Die lange Leine verteilt die Kraft gleichmäßig.", "Die Länge der Leine entscheidet nicht. Welche zwei Kräfte vergleichst du?"], ["Die straffe Leine ist im Kräftegleichgewicht.", "Ein Gleichgewicht braucht beide Kräfte am selben Körper. Wo greifen diese an?"], ["Die Leine verstärkt die Zugkraft des Hundes.", "Eine Leine gibt keine zusätzliche Kraft. Was gilt für das Paar?"]]),
  fehl("seil", "Beim Tauziehen zieht ein Kind am Seil. Wie stark zieht das Seil am Kind?", "Genau so stark wie das Kind am Seil.",
    ["Weniger stark, sonst käme das Kind nicht voran.", "Ob das Kind vorankommt, liegt am Boden. Was gilt für Kind und Seil?"], ["Gar nicht, das Seil ist kein Lebewesen.", "Spürst du das Seil in den Händen? Übt es also eine Kraft aus?"],
    "Kind und Seil bilden ein Wechselwirkungspaar.",
    [["Das Seil ist am anderen Ende gut festgehalten.", "Was am anderen Ende passiert, ändert das Paar Kind und Seil nicht. Was gilt für das Paar?"], ["Das Kind steht mit beiden Füßen fest am Boden.", "Der Boden gehört nicht zu diesem Paar. Was gilt für Kind und Seil?"], ["Das Seil und das Kind sind genau gleich schwer.", "Die Massen spielen keine Rolle. Was gilt für jedes Paar?"]]),
  fehl("lkwv", "Ein Lkw und ein Pkw stoßen zusammen. Bei wem ändert sich die Geschwindigkeit stärker?", "Beim Pkw, er ist leichter.",
    ["Bei beiden gleich stark.", "Die Kräfte sind gleich groß. Sind es die Massen auch?"], ["Beim Lkw, er drückt stärker.", "Kraft und Gegenkraft sind gleich groß. Was unterscheidet die Fahrzeuge?"],
    "Gleiche Kraft ändert kleine Massen stärker.",
    [["Auf den Pkw wirkt beim Stoß die größere Kraft.", "Kraft und Gegenkraft sind gleich groß. Was ist stattdessen verschieden?"], ["Der Lkw selbst übt gar keine Gegenkraft aus.", "Beide Fahrzeuge wirken aufeinander. Was ist stattdessen verschieden?"], ["Gleiche Kräfte geben stets gleiche Änderungen.", "Ein leichter und ein schwerer Körper: Ändern sie sich bei gleicher Kraft gleich schnell?"]], "Die Kräfte sind gleich groß. Worin unterscheiden sich die beiden Fahrzeuge?"),
  fehl("mueckev", "Eine Mücke prallt auf eine Autoscheibe. Wer wird stärker verformt?", "Die Mücke wird stärker verformt.",
    ["Beide werden gleich stark verformt.", "Gleiche Kraft heißt nicht gleiche Wirkung. Wie stabil ist eine Mücke?"], ["Die Scheibe wird stärker verformt.", "Welcher Körper ist stabiler?"],
    "Der weniger stabile Körper gibt stärker nach.",
    [["Auf die Mücke wirkt die deutlich größere Kraft.", "Die Kräfte sind gleich groß. Was ist dann an den Körpern verschieden?"], ["Nur die Scheibe übt beim Stoß eine Kraft aus.", "Beide wirken aufeinander. Warum ist die Wirkung trotzdem verschieden?"], ["Die Scheibe ist viel schwerer als die Mücke.", "Schwer allein erklärt die Verformung nicht. Wie stabil sind die Körper?"]], "Die Kräfte sind gleich groß. Worin unterscheiden sich die Körper?"),
  fehl("zug", "Ein Schlitten wird beim Ziehen immer schneller. Welche Kraft ist größer: die Zugkraft nach vorn oder die Reibung nach hinten?", "Die Zugkraft ist größer.",
    ["Beide sind gleich groß.", "Bei gleich großen Kräften bliebe die Geschwindigkeit gleich. Was passiert hier?"], ["Die Reibung ist größer.", "Dann würde der Schlitten langsamer. Was passiert hier?"],
    "Nur ohne Gleichgewicht wird er schneller.",
    [["Zug und Reibung sind ein Wechselwirkungspaar.", "Beide Kräfte greifen am Schlitten an. Kann das eine Wechselwirkung sein?"], ["Kraft und Gegenkraft sind immer gleich groß.", "Das gilt für zwei Körper. Wo greifen diese beiden Kräfte an?"], ["Der Schlitten ist für diese Reibung zu leicht.", "Die Masse sagt nichts über den Vergleich. Was zeigt die Bewegung?"]], "Schau auf die Bewegung: Was passiert mit der Geschwindigkeit?"),
  fehl("lampe", "Eine Lampe hängt ruhig am Kabel. Wie groß ist die Kraft des Kabels auf die Lampe im Vergleich zur Gewichtskraft?", "Genau gleich groß.",
    ["Größer, sonst fiele die Lampe.", "Wäre sie größer, würde sich die Lampe nach oben bewegen. Was passiert?"], ["Kleiner, das Kabel ist dünn.", "Wäre sie kleiner, würde die Lampe fallen. Was passiert?"],
    "Die Lampe ruht, die Kräfte heben sich auf.",
    [["Beide Kräfte sind ein Wechselwirkungspaar.", "Beide greifen an der Lampe an. Wie heißt ein solches Paar?"], ["Kraft und Gegenkraft sind immer gleich groß.", "Die beiden Kräfte greifen am selben Körper an. Sind sie Kraft und Gegenkraft?"], ["Das Kabel hat fast gar keine eigene Masse.", "Die Masse des Kabels erklärt das nicht. Was zeigt die Ruhe der Lampe?"]], "Die Lampe bewegt sich nicht. Was heißt das für die Kräfte an ihr?"),
  fehl("erde", "Du springst hoch und fällst zurück. Wie stark zieht die Erde an dir im Vergleich dazu, wie stark du an der Erde ziehst?", "Beide ziehen gleich stark.",
    ["Die Erde zieht viel stärker.", "Die Erde ist riesig. Ändert das die Größe der Gegenkraft?"], ["Du ziehst gar nicht an der Erde.", "Jede Kraft hat eine Gegenkraft. Was heißt das für dich?"],
    "Beide Kräfte sind ein Wechselwirkungspaar.",
    [["Die Erde ist sehr viel schwerer als du.", "Die Masse erklärt, warum die Erde sich kaum bewegt, nicht die Größe der Kräfte. Was gilt?"], ["Die zwei Kräfte heben sich an dir auf.", "Die Kräfte greifen an verschiedenen Körpern an. Können sie sich aufheben?"], ["Beim Springen bleibt die Erde unbewegt.", "Ob sich etwas bewegt, sagt nichts über die Größe der Kräfte. Was gilt?"]]),
];

const WW_SATZ: Frage[] = [
  { frage: "Ein Kind sagt: „Ich gewinne beim Tauziehen, weil ich stärker am Seil ziehe als das Seil an mir.“", richtig: "Du und das Seil zieht immer gleich stark aneinander.", falsch: [FALSCH("Das Seil zieht immer etwas stärker an dir als du an ihm.", "Kind und Seil bilden ein Wechselwirkungspaar. Was gilt für die beiden Kräfte?"), FALSCH("Nur du ziehst, das Seil als Ding zieht überhaupt nicht.", "Spürst du das Seil in den Händen?")], hint: "Kind auf Seil und Seil auf Kind: Was für ein Kräftepaar ist das?", erklaerung: "Kind und Seil ziehen gleich stark aneinander. Wer gewinnt, entscheidet sich an den Füßen: Wer sich besser am Boden abstemmt." },
  { frage: "Ein Kind sagt: „Auf Rollschuhen erfährt nur der Geschubste eine Kraft.“", richtig: "Auch der Schubsende erfährt eine gleich große Kraft.", falsch: [FALSCH("Auch der Schubsende erfährt eine viel kleinere Kraft.", "Was passiert mit dem Schubsenden selbst, wenn er auf Rollen steht?"), FALSCH("Nur wer sich nicht wehrt, erfährt beim Schubsen eine Kraft.", "Wie groß ist die Gegenkraft im Vergleich zur Kraft?")], hint: "Stell dich in Gedanken auf Rollschuhe und schubse jemanden weg. Was passiert mit dir?", erklaerung: "Beide Kinder erfahren gleich große Kräfte in entgegengesetzte Richtungen." },
  { frage: "Ein Kind sagt: „Eine Wand kann keine Kraft ausüben, denn sie bewegt sich nicht.“", richtig: "Auch eine ruhende Wand drückt genauso stark zurück.", falsch: [FALSCH("Die Wand drückt erst zurück, wenn sie sich etwas bewegt.", "Drückst du gegen eine Wand, spürst du sie. Bewegt sie sich dabei?"), FALSCH("Die Wand drückt nur zurück, wenn man sie kaputt macht.", "Spürst du den Druck auch, wenn die Wand heil bleibt?")], hint: "Drücke in Gedanken gegen eine Wand. Spürst du etwas?", erklaerung: "Auch eine ruhende Wand drückt genauso stark zurück, wie du gegen sie drückst." },
  { frage: "Ein Kind sagt: „Kraft und Gegenkraft sind gleich groß, also heben sie sich auf und nichts bewegt sich.“", richtig: "Sie greifen an zwei Körpern an und heben sich nicht auf.", falsch: [FALSCH("Die Gegenkraft ist etwas kleiner, deshalb bewegt sich etwas.", "Ist die Gegenkraft wirklich kleiner? Woran liegt es dann?"), FALSCH("Die Gegenkraft wirkt später, deshalb bleibt Zeit zum Start.", "Wann wirkt die Gegenkraft? Und an welchem Körper greift sie an?")], hint: "An welchem Körper greift jede der beiden Kräfte an?", erklaerung: "Kraft und Gegenkraft greifen an verschiedenen Körpern an. Aufheben können sich nur Kräfte am selben Körper." },
  { frage: "Ein Kind sagt: „Die Gegenkraft kommt erst etwas später als die Kraft.“", richtig: "Kraft und Gegenkraft wirken immer gleichzeitig.", falsch: [FALSCH("Die Gegenkraft beginnt erst kurz nach der Kraft.", "Spürst du die Wand erst, nachdem du gedrückt hast?"), FALSCH("Die Gegenkraft kommt zuerst und löst dann die Kraft aus.", "Löst eine der beiden die andere aus, oder gehören sie zusammen?")], hint: "Wann spürst du die Wand, wenn du dagegen drückst?", erklaerung: "Kraft und Gegenkraft entstehen zusammen und verschwinden zusammen." },
  { frage: "Ein Kind sagt: „Nur Menschen und Tiere üben Gegenkräfte aus.“", richtig: "Jeder Körper übt eine Gegenkraft aus, auch ein Stein.", falsch: [FALSCH("Nur Körper mit Muskeln oder Motor üben Gegenkräfte aus.", "Trittst du gegen einen Stein, spürst du es am Fuß. Was wirkt da?"), FALSCH("Auch ein Stein drückt zurück, aber schwächer als ein Mensch.", "Wie groß ist die Gegenkraft im Vergleich zur Kraft?")], hint: "Tritt in Gedanken gegen einen Stein. Was spürt dein Fuß?", erklaerung: "Kräfte brauchen keine Muskeln: Jede Wechselwirkung hat zwei Seiten." },
  { frage: "Ein Kind sagt: „Der starke Magnet zieht den kleinen Nagel stärker an als der Nagel den Magneten.“", richtig: "Magnet und Nagel ziehen sich gleich stark an.", falsch: [FALSCH("Der stärkere Magnet zieht mit der größeren Kraft.", "Was sagt das Wechselwirkungsprinzip über die Größe der beiden Kräfte?"), FALSCH("Nur der Magnet zieht, der Nagel lässt sich bloß ziehen.", "Der Magnet wird zum Nagel hin gezogen, wenn er leicht genug ist. Was wirkt da?")], hint: "Hänge in Gedanken den Magneten frei auf und halte den Nagel fest. Was passiert?", erklaerung: "Magnet und Nagel wirken gleich stark aufeinander. Der leichtere bewegt sich nur stärker." },
  { frage: "Ein Kind sagt: „Eine Rakete braucht Luft hinter sich, um sich daran abzustoßen.“", richtig: "Die Rakete stößt sich an ihren ausströmenden Gasen ab.", falsch: [FALSCH("Die Rakete stößt sich mit dem Feuer vom Startplatz ab.", "Raketen beschleunigen auch weit über dem Boden. Was stoßen sie nach hinten?"), FALSCH("Die Rakete wird von der Luft vor ihr nach vorn gezogen.", "Vor der Rakete zieht nichts. Was stößt die Rakete nach hinten aus?")], hint: "Was stößt die Rakete nach hinten aus?", erklaerung: "Die Rakete drückt die Gase nach hinten, die Gase drücken die Rakete nach vorn." },
  { frage: "Ein Kind sagt: „Wer sich bewegt, hat die Kraft. Der andere hat keine.“", richtig: "Beide erfahren eine Kraft, auch wer sich kaum bewegt.", falsch: [FALSCH("Die Kraft steckt im Bewegten und geht auf den anderen über.", "Eine Kraft wird nicht gespeichert. Zwischen wem wirkt sie?"), FALSCH("Beide erfahren eine Kraft, der Bewegte aber die größere.", "Wie groß sind Kraft und Gegenkraft im Vergleich?")], hint: "Laufe in Gedanken gegen eine Wand. Wer spürt etwas?", erklaerung: "Eine Kraft wirkt immer zwischen zwei Körpern, egal wer sich bewegt." },
  { frage: "Ein Kind sagt: „Liegt ein Buch auf dem Tisch, drückt nur das Buch. Der Tisch ist nur da.“", richtig: "Der Tisch drückt genauso stark zurück wie das Buch.", falsch: [FALSCH("Der Tisch drückt nur zurück, wenn das Buch sehr schwer ist.", "Hält der Tisch auch ein leichtes Buch? Wirkt dann eine Kraft?"), FALSCH("Der Tisch hält nur still und übt selbst keine Kraft aus.", "Ohne die Kraft des Tisches würde das Buch fallen. Was folgt daraus?")], hint: "Was passiert mit dem Buch, wenn der Tisch plötzlich weg ist?", erklaerung: "Buch und Tisch drücken gleich stark aufeinander." },
];

function wechselFehlvorstellung(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const zwei = sample(rng, WW_SATZ, 2);
    return {
      intro: [{ t: "text", parts: ["Stell die Aussagen richtig."] }],
      steps: zwei.map((f) => schritt(f.frage, [wahl(rng, f.richtig, f.falsch as ReturnType<typeof FALSCH>[])], f.hint!, f.erklaerung)),
      context: `wechsel-fehlvorstellung 3 ${zwei.map((f) => f.frage.slice(0, 40)).join("|")}`,
    };
  }
  const [a, b] = sample(rng, WW_FEHL, 2) as [FehlFall, FehlFall];
  const wer = (f: FehlFall) => schritt(f.thema, [wahl(rng, f.richtig, f.falsch.map((x) => FALSCH(x.text, x.grund)))], f.hint, `${f.richtig} ${f.grund}`);
  const warum = (f: FehlFall) => schritt("Warum ist das so? Wähle den Grund.", [wahl(rng, f.grund, f.falscheGruende.map((x) => FALSCH(x.text, x.grund)))], f.hint, f.grund);
  return {
    steps: level === 1 ? [wer(a), wer(b)] : [wer(a), warum(a), wer(b)],
    context: `wechsel-fehlvorstellung ${level} ${a.id} ${b.id}`,
  };
}

/** wechsel-alltag (Katalog): Stufe 1 Gegenkraft nennen, Stufe 2 Bewegung beider Körper erklären, Stufe 3 warum bewegt sich das leichtere stärker */
interface Antrieb { frage: string; richtig: string; aktio: string; selbst: string; hinten: string }
const antrieb = (szene: string, wer: string, richtig: string, aktio: string, hinten: string, selbst: string): Antrieb => ({ frage: `${szene} Was bringt ${wer} voran?`, richtig, aktio, selbst, hinten });
const ANTRIEB: Antrieb[] = [
  antrieb("Ein Mensch geht los.", "den Menschen", "Der Boden drückt den Fuß nach vorn.", "Der Fuß drückt den Boden nach hinten.", "Der Boden drückt den Fuß nach hinten.", "Die Beine schieben den Körper ganz allein nach vorn."),
  antrieb("Ein Sprinter verlässt den Startblock.", "den Sprinter", "Der Startblock drückt den Fuß nach vorn.", "Der Fuß drückt den Startblock nach hinten.", "Der Startblock drückt den Fuß nach hinten.", "Die Muskeln schieben den Körper ganz allein nach vorn."),
  antrieb("Ein Ruderer rudert über den See.", "das Boot", "Das Wasser drückt das Ruderblatt nach vorn.", "Das Ruderblatt drückt das Wasser nach hinten.", "Das Wasser drückt das Ruderblatt nach hinten.", "Die Arme des Ruderers ziehen das Boot selbst."),
  antrieb("Eine Person schwimmt Brust.", "die Person", "Das Wasser drückt die Hände nach vorn.", "Die Hände drücken das Wasser nach hinten.", "Das Wasser drückt die Hände nach hinten.", "Die Arme ziehen den Körper ganz allein nach vorn."),
  antrieb("Ein Skater stößt sich von einer Wand ab.", "den Skater", "Die Wand drückt die Hände nach vorn.", "Die Hände drücken die Wand nach hinten.", "Die Wand drückt die Hände nach hinten.", "Die Arme schieben den Skater ganz allein fort."),
  antrieb("Eine Rakete startet.", "die Rakete", "Die Gase drücken die Rakete nach oben.", "Die Rakete drückt die Gase nach unten.", "Die Gase drücken die Rakete nach unten.", "Das Feuer zieht die Rakete von selbst hoch."),
  antrieb("Ein losgelassener Luftballon saust davon.", "den Ballon", "Die Luft drückt den Ballon nach vorn.", "Der Ballon drückt die Luft nach hinten.", "Die Luft drückt den Ballon nach hinten.", "Der Ballon wird leichter und schiebt sich selbst."),
  antrieb("Ein Kajak gleitet durch den Kanal.", "das Kajak", "Das Wasser drückt das Paddel nach vorn.", "Das Paddel drückt das Wasser nach hinten.", "Das Wasser drückt das Paddel nach hinten.", "Die Arme ziehen das Kajak ganz allein voran."),
  antrieb("Ein Fahrrad fährt an.", "das Fahrrad", "Die Straße drückt den Reifen nach vorn.", "Der Reifen drückt die Straße nach hinten.", "Die Straße drückt den Reifen nach hinten.", "Die Pedale schieben das Rad von selbst voran."),
  antrieb("Ein Auto fährt an einer Ampel an.", "das Auto", "Die Straße drückt die Antriebsräder nach vorn.", "Die Antriebsräder drücken die Straße nach hinten.", "Die Straße drückt die Antriebsräder nach hinten.", "Der Motor zieht das Auto ganz allein voran."),
  antrieb("Ein Motorboot fährt los.", "das Boot", "Das Wasser drückt die Schraube nach vorn.", "Die Schraube drückt das Wasser nach hinten.", "Das Wasser drückt die Schraube nach hinten.", "Der Motor schiebt das Boot ganz allein voran."),
  antrieb("Ein Propellerflugzeug beschleunigt am Boden.", "das Flugzeug", "Die Luft drückt den Propeller nach vorn.", "Der Propeller drückt die Luft nach hinten.", "Die Luft drückt den Propeller nach hinten.", "Der Motor zieht das Flugzeug ganz allein voran."),
  antrieb("Ein Hubschrauber steigt auf.", "den Hubschrauber", "Die Luft drückt den Rotor nach oben.", "Der Rotor drückt die Luft nach unten.", "Die Luft drückt den Rotor nach unten.", "Der Motor hebt den Hubschrauber ganz allein hoch."),
  antrieb("Eine Ente paddelt über den Teich.", "die Ente", "Das Wasser drückt die Füße nach vorn.", "Die Füße drücken das Wasser nach hinten.", "Das Wasser drückt die Füße nach hinten.", "Die Beine schieben die Ente ganz allein voran."),
  antrieb("Ein Vogel schlägt kräftig mit den Flügeln nach unten.", "den Vogel", "Die Luft drückt die Flügel nach oben.", "Die Flügel drücken die Luft nach unten.", "Die Luft drückt die Flügel nach unten.", "Die Muskeln heben den Vogel ganz allein hoch."),
  antrieb("Ein Tintenfisch stößt Wasser nach hinten aus.", "den Tintenfisch", "Das Wasser drückt den Tintenfisch nach vorn.", "Der Tintenfisch drückt das Wasser nach hinten.", "Das Wasser drückt den Tintenfisch nach hinten.", "Der Tintenfisch schiebt sich ganz allein voran."),
  antrieb("Ein Kind springt in die Höhe.", "das Kind", "Der Boden drückt die Füße nach oben.", "Die Füße drücken den Boden nach unten.", "Der Boden drückt die Füße nach unten.", "Die Beine heben das Kind ganz allein an."),
  antrieb("Ein Frosch springt vom Blatt ab.", "den Frosch", "Das Blatt drückt die Beine nach vorn.", "Die Beine drücken das Blatt nach hinten.", "Das Blatt drückt die Beine nach hinten.", "Die Beine schleudern den Frosch ganz allein fort."),
  antrieb("Ein Läufer auf Schlittschuhen stößt sich vom Eis ab.", "den Läufer", "Das Eis drückt die Kufe nach vorn.", "Die Kufe drückt das Eis nach hinten.", "Das Eis drückt die Kufe nach hinten.", "Die Beine schieben den Läufer ganz allein an."),
  antrieb("Eine Katze klettert einen Stamm hinauf.", "die Katze", "Der Stamm drückt die Krallen nach oben.", "Die Krallen drücken den Stamm nach unten.", "Der Stamm drückt die Krallen nach unten.", "Die Beine heben die Katze ganz allein an."),
  antrieb("Ein Segelboot fährt mit dem Wind.", "das Boot", "Der Wind drückt das Segel nach vorn.", "Das Segel drückt den Wind nach hinten.", "Der Wind drückt das Segel nach hinten.", "Das Segel schiebt das Boot ganz allein an."),
];
/** zwei Körper stoßen sich ab oder ziehen sich heran: Wohin bewegt sich jeder? a, b = Wege zur Auswahl */
interface Beide { szene: string; a: string; aRichtig: string; aFalsch: [string, string]; b: string; bRichtig: string; bFalsch: [string, string]; erkl: string }
const beide = (szene: string, a: string, aR: string, aF: [string, string], b: string, bR: string, bF: [string, string], erkl: string): Beide => ({ szene, a, aRichtig: aR, aFalsch: aF, b, bRichtig: bR, bFalsch: bF, erkl });
const AUSEINANDER: [string, string] = ["nach hinten", "gar nicht"];
const BEIDE: Beide[] = [
  beide("Ein Kind springt von einem Ruderboot ans Ufer.", "Das Kind", "zum Ufer hin", ["zum Boot zurück", "gar nicht"], "Das Boot", "vom Ufer weg", ["zum Ufer hin", "gar nicht"], "Das Kind stößt das Boot nach hinten, das Boot stößt das Kind ans Ufer."),
  beide("Zwei Kinder auf Skateboards stoßen sich mit den Händen voneinander ab.", "Kind A", "von Kind B weg", ["zu Kind B hin", "gar nicht"], "Kind B", "von Kind A weg", ["zu Kind A hin", "gar nicht"], "Beide wirken gleich stark aufeinander und rollen auseinander."),
  beide("Eine Kanone schießt eine Kugel ab.", "Die Kugel", "nach vorn", AUSEINANDER, "Die Kanone", "nach hinten", ["nach vorn", "gar nicht"], "Die Kanone stößt die Kugel nach vorn, die Kugel stößt die Kanone nach hinten."),
  beide("Eine Schwimmerin stößt sich vom Beckenrand ab.", "Die Schwimmerin", "vom Beckenrand weg", ["zum Beckenrand hin", "gar nicht"], "Der Beckenrand mit dem Boden", "kaum merklich", ["deutlich von ihr weg", "zu ihr hin"], "Beide erfahren gleich große Kräfte. Der Beckenrand hängt an der Erde und bewegt sich kaum."),
  beide("Zwei Kinder in Booten ziehen an einem Seil.", "Boot A", "auf Boot B zu", ["von Boot B weg", "gar nicht"], "Boot B", "auf Boot A zu", ["von Boot A weg", "gar nicht"], "Das Seil zieht beide Boote gleich stark zueinander."),
  beide("Ein Magnet und ein Eisenstück liegen auf zwei kleinen Wagen.", "Der Wagen mit Magnet", "auf das Eisen zu", ["vom Eisen weg", "gar nicht"], "Der Wagen mit Eisen", "auf den Magneten zu", ["vom Magneten weg", "gar nicht"], "Magnet und Eisen ziehen sich gleich stark an."),
  beide("Ein Astronaut wirft im Weltraum ein Werkzeug weg.", "Das Werkzeug", "vom Astronauten weg", ["zum Astronauten hin", "gar nicht"], "Der Astronaut", "in die Gegenrichtung", ["hinter dem Werkzeug her", "gar nicht"], "Er stößt das Werkzeug weg, das Werkzeug stößt ihn zurück."),
  beide("Ein Kind wirft vom Skateboard aus einen schweren Ball nach vorn.", "Der Ball", "nach vorn", AUSEINANDER, "Das Kind mit Skateboard", "nach hinten", ["nach vorn", "gar nicht"], "Das Kind stößt den Ball nach vorn, der Ball stößt das Kind nach hinten."),
  beide("Ein Feuerwehrschlauch spritzt Wasser nach vorn.", "Das Wasser", "nach vorn", AUSEINANDER, "Der freie Schlauch", "nach hinten", ["nach vorn", "gar nicht"], "Der Schlauch drückt das Wasser nach vorn, das Wasser drückt den Schlauch nach hinten."),
  beide("Zwei Eisläufer stehen Rücken an Rücken und stoßen sich ab.", "Die erste Person", "nach vorn", ["nach hinten", "gar nicht"], "Die zweite Person", "in die Gegenrichtung", ["in dieselbe Richtung", "gar nicht"], "Beide wirken gleich stark aufeinander und gleiten in entgegengesetzte Richtungen."),
];
/** Stufe 3: Bei gleich großen Kräften wird der Körper mit weniger Masse schneller */
const MASSE: { szene: string; leicht: string; schwer: string; getrennt?: boolean }[] = [
  { szene: "Von zwei gleichen Stegen springt je ein Kind ans Ufer: aus einem Schlauchboot und aus einem Holzkahn.", leicht: "das Schlauchboot", schwer: "der Holzkahn", getrennt: true },
  { szene: "Ein Erwachsener und ein Kind auf Inlinern stoßen sich voneinander ab.", leicht: "das Kind", schwer: "der Erwachsene" },
  { szene: "Ein Fußball und eine Medizinkugel werden mit gleich großer Kraft gestoßen.", leicht: "der Fußball", schwer: "die Medizinkugel", getrennt: true },
  { szene: "Ein Lkw und ein Pkw stoßen zusammen.", leicht: "der Pkw", schwer: "der Lkw" },
  { szene: "Zwei Boote werden mit einem Seil zueinander gezogen: Eines ist voll beladen, eines leer.", leicht: "das leere Boot", schwer: "das beladene Boot" },
  { szene: "Eine Kanone schießt eine Kugel ab und rollt dabei zurück.", leicht: "die Kugel", schwer: "die Kanone" },
  { szene: "Ein Astronaut wirft im Weltraum einen Schraubenschlüssel weg.", leicht: "der Schraubenschlüssel", schwer: "der Astronaut" },
  { szene: "Ein Kind wirft vom Skateboard aus einen schweren Ball nach vorn.", leicht: "der Ball", schwer: "das Kind mit dem Skateboard" },
  { szene: "Ein Tennisschläger trifft einen Tennisball.", leicht: "der Ball", schwer: "der Schläger" },
  { szene: "Ein Bus und ein Fahrradfahrer stoßen leicht zusammen.", leicht: "das Fahrrad", schwer: "der Bus" },
];
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Stufe 3: gleiche Massen, also ändern beide ihr Tempo gleich stark */
const GLEICHE_MASSE: { szene: string; a: string; b: string }[] = [
  { szene: "Zwei gleich schwere Kinder auf Skateboards stoßen sich voneinander ab.", a: "Kind A", b: "Kind B" },
  { szene: "Zwei gleiche, leere Boote werden mit einem Seil zueinander gezogen.", a: "Boot A", b: "Boot B" },
  { szene: "Zwei gleich schwere Eisläufer stoßen sich voneinander ab.", a: "Läufer A", b: "Läufer B" },
  { szene: "Zwei gleich schwere Wagen mit Magneten ziehen sich an.", a: "Wagen A", b: "Wagen B" },
  { szene: "Zwei gleich schwere Astronauten stoßen sich im Weltraum voneinander ab.", a: "Person A", b: "Person B" },
];
const BEIDE_GLEICH = "keiner von beiden";
/** Stufe 3: Satz mit zwei Lücken. tempo = leichterer Körper ändert sich stärker, kraft = Kräfte gleich, gleich = gleiche Massen */
function alltagSchritt(rng: Rng, art: "tempo" | "kraft" | "gleich"): { step: Step; szene: string } {
  const satz = (szene: string, vor: string, wer: Content & { t: "text" }, erkl: string, hint: string) => ({ szene, step: schritt(`${szene} ${vor}`, [wer], hint, erkl) });
  if (art === "gleich") {
    const f = pick(rng, GLEICHE_MASSE);
    return satz(f.szene, "Wer ändert sein Tempo stärker?", { t: "text", parts: [
      "Die größere Änderung des Tempos erfährt ", selectGap(rng, BEIDE_GLEICH, [f.a, f.b].map((x) => FALSCH(x, "Vergleiche die Kräfte und die Massen. Unterscheiden sich die beiden Körper?"))),
      ", weil ", selectGap(rng, "Kräfte und Massen gleich groß sind", [
        FALSCH("sich die beiden Kräfte aufheben", "Die Kräfte greifen an zwei verschiedenen Körpern an. Können sie sich aufheben?"),
        FALSCH("nur ein Körper eine Kraft erfährt", "Zwei Körper wirken aufeinander. Wie viele Kräfte sind das?"),
        FALSCH("die Kraft auf beide verteilt wird", "Gibt es hier nur eine Kraft, die geteilt wird? Denke an Kraft und Gegenkraft."),
      ]), ".",
    ] }, "Beide erfahren gleich große Kräfte und haben gleich viel Masse. Deshalb ändert sich ihr Tempo gleich stark.", "Wie groß sind die beiden Kräfte, und wie groß die beiden Massen?");
  }
  const f = pick(rng, art === "kraft" ? MASSE.filter((m) => !m.getrennt) : MASSE);
  if (art === "kraft") {
    return satz(f.szene, "Auf wen wirkt die größere Kraft?", { t: "text", parts: [
      "Die größere Kraft erfährt ", selectGap(rng, BEIDE_GLEICH, [
        FALSCH(f.leicht, "Dieser Körper ändert sein Tempo stärker. Ist deshalb auch die Kraft auf ihn größer?"),
        FALSCH(f.schwer, "Dieser Körper hat mehr Masse. Ändert das die Größe von Kraft und Gegenkraft?"),
      ]), ", weil ", selectGap(rng, "Kraft und Gegenkraft gleich groß sind", [
        FALSCH("die kleinere Masse mehr Kraft abbekommt", "Vergleiche Kraft und Gegenkraft. Hängt ihre Größe von der Masse ab?"),
        FALSCH("die größere Masse mehr Kraft ausübt", "Zwei Körper wirken aufeinander. Kann einer stärker wirken als der andere?"),
        FALSCH("sich beide Kräfte gegenseitig aufheben", "Die Kräfte greifen an zwei verschiedenen Körpern an. Können sie sich aufheben?"),
      ]), ".",
    ] }, "Die beiden Kräfte sind ein Wechselwirkungspaar und deshalb gleich groß.", "Zwei Körper wirken aufeinander. Was gilt für die beiden Kräfte?");
  }
  const grund = pick(rng, ["er bei gleicher Kraft weniger Masse hat", "gleiche Kraft wenig Masse stärker ändert"]);
  return satz(f.szene, "Wer ändert sein Tempo stärker?", { t: "text", parts: [
    "Die größere Änderung des Tempos erfährt ", selectGap(rng, f.leicht, [FALSCH(f.schwer, "Die Kräfte sind gleich groß. Welcher der beiden hat weniger Masse?"), FALSCH(BEIDE_GLEICH, "Beide bekommen eine Kraft. Ändert sie bei beiden das Tempo gleich stark?")]),
    ", weil ", selectGap(rng, grund.startsWith("er ") ? grund.replace("er ", "dieser Körper ") : grund, [
      FALSCH("auf ihn die deutlich größere Kraft wirkt", "Kraft und Gegenkraft sind gleich groß. Woran liegt der Unterschied dann?"),
      FALSCH("gleiche Kraft jede Masse gleich ändert", "Stoße mit gleicher Kraft einen leeren und einen vollen Wagen an. Werden beide gleich schnell?"),
      FALSCH("die Kraft nur auf diesen Körper wirkt", "Auf beide wirkt eine Kraft. Woran liegt der Unterschied dann?"),
    ]), ".",
  ] }, `${gross(f.leicht)} hat weniger Masse als ${f.schwer}. Bei gleich großen Kräften ändert sich das Tempo des leichteren Körpers stärker.`, "Wie groß sind die beiden Kräfte, und worin unterscheiden sich die Körper?");
}

function wechselAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, ANTRIEB);
    return {
      intro: [{ t: "text", parts: [f.frage] }],
      steps: [schritt("Wähle die Kraft, die den Körper antreibt.", [wahl(rng, f.richtig, [
        FALSCH(f.aktio, "Diese Kraft wirkt nach außen auf den anderen Körper. Welche Kraft wirkt auf den Körper, der vorankommt?"),
        FALSCH(f.selbst, "Ein Körper kann sich nicht selbst anschieben. Welche Kraft kommt von außen?"),
        FALSCH(f.hinten, "Damit würde es in die falsche Richtung gehen. In welche Richtung wirkt die Gegenkraft?"),
      ])], "Welche Kraft greift am Körper an, der vorankommt, und wer übt sie aus?", `${f.richtig} Sie ist die Gegenkraft zu „${f.aktio.slice(0, -1)}“.`)],
      context: `wechsel-alltag 1 ${f.frage}`,
    };
  }
  if (level === 2) {
    const zwei = sample(rng, BEIDE, 2);
    const grundA = "Welche Kraft wirkt auf diesen Körper, und in welche Richtung zeigt sie?";
    const grundB = "Auf den zweiten Körper wirkt die Gegenkraft. In welche Richtung zeigt sie?";
    return {
      intro: [{ t: "text", parts: ["Beide Körper bekommen eine Kraft. Wohin bewegen sie sich?"] }],
      steps: zwei.map((f) => schritt(f.szene, [{ t: "text", parts: [`${f.a} bewegt sich `, selectGap(rng, f.aRichtig, f.aFalsch.map((x) => FALSCH(x, grundA))), `. ${f.b} bewegt sich `, selectGap(rng, f.bRichtig, f.bFalsch.map((x) => FALSCH(x, grundB))), "."] }],
        "Die Gegenkraft wirkt auf den anderen Körper und zeigt entgegengesetzt.", f.erkl)),
      context: `wechsel-alltag 2 ${zwei.map((f) => f.szene).join("|")}`,
    };
  }
  const zwei = sample(rng, ["tempo", "kraft", "gleich"] as const, 2).map((art) => alltagSchritt(rng, art));
  return {
    intro: [{ t: "text", parts: ["Vervollständige die Sätze."] }],
    steps: zwei.map((z) => z.step),
    context: `wechsel-alltag 3 ${zwei.map((z) => z.szene + z.step.instruction).join("|")}`,
  };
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
const KE_EINHEIT: { vor: string; nach: string; einheit: "Newton" | "Joule" | "Kilogramm" }[] = [
  { vor: "Der Schulranzen hat eine Masse von 6", nach: ".", einheit: "Kilogramm" },
  { vor: "Auf der Waage liest du für die Melone 3", nach: "ab.", einheit: "Kilogramm" },
  { vor: "Ein Sack Kartoffeln wiegt 10", nach: ".", einheit: "Kilogramm" },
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
const EINHEIT_GRUND: Record<string, string> = {
  Newton: "Newton ist die Einheit der Kraft. Wird hier etwas gezogen oder gedrückt, oder wird etwas gespeichert?",
  Joule: "Joule ist die Einheit der Energie. Wird hier etwas gespeichert oder umgewandelt, oder drückt und zieht etwas?",
  Kilogramm: "Kilogramm gibt die Masse an. Geht es hier darum, wie schwer etwas ist?",
};
/** Mischsätze: korb 0 richtig, 1 gemeint ist Energie, 2 gemeint ist Kraft */
const KE_SAETZE: { satz: string; korb: 0 | 1 | 2; grund: string }[] = [
  { satz: "Die Feder zieht mit einer Kraft von $5\\,\\mathsf{N}$ am Wagen.", korb: 0, grund: "Hier wird gezogen, mit Betrag und Richtung. Passt das Wort dazu?" },
  { satz: "Beim Anheben bekommt der Stein Höhenenergie.", korb: 0, grund: "Höhe ist eine Eigenschaft des Steins, die er speichert. Passt das Wort dazu?" },
  { satz: "Beim Bremsen wird Bewegungsenergie in thermische Energie umgewandelt.", korb: 0, grund: "Umgewandelt werden kann nur eines von beiden. Passt das Wort dazu?" },
  { satz: "Die Erde zieht den Apfel mit einer Kraft nach unten.", korb: 0, grund: "Hier wird gezogen, mit Richtung. Passt das Wort dazu?" },
  { satz: "Im Akku steckt chemische Energie.", korb: 0, grund: "Im Akku ist etwas gespeichert. Passt das Wort dazu?" },
  { satz: "Die Kraft des Magneten zieht die Büroklammer an.", korb: 0, grund: "Anziehen hat eine Richtung. Passt das Wort dazu?" },
  { satz: "Die gespannte Feder hat viel Kraft gespeichert.", korb: 1, grund: "Kann man eine Kraft speichern? Was speichert die Feder?" },
  { satz: "Der Akku hat noch viel Kraft.", korb: 1, grund: "Im Akku ist etwas gespeichert. Ist das eine Kraft?" },
  { satz: "Im fliegenden Ball steckt noch die Kraft des Wurfs.", korb: 1, grund: "Die Hand berührt den Ball nicht mehr. Kann eine Kraft im Ball stecken?" },
  { satz: "Das Frühstück gibt mir Kraft für den ganzen Tag.", korb: 1, grund: "Das Frühstück liefert etwas, das gespeichert und umgewandelt wird. Ist das eine Kraft?" },
  { satz: "Die Energie des Magneten zieht die Kugel an.", korb: 2, grund: "Anziehen hat eine Richtung. Was zieht an der Kugel?" },
  { satz: "Der Gewichtheber drückt die Hantel mit $800\\,\\mathsf{J}$ nach oben.", korb: 2, grund: "Drücken nach oben hat eine Richtung. Welche Einheit passt dazu?" },
  { satz: "Die Höhenenergie der Kiste drückt auf den Boden.", korb: 2, grund: "Drücken hat eine Richtung. Was wirkt auf den Boden?" },
  { satz: "Der Wind schiebt das Segel mit seiner Energie nach vorn.", korb: 2, grund: "Schieben hat eine Richtung und wirkt am Segel. Was schiebt?" },
  { satz: "Die Energie der Hand verformt den Knetkloß.", korb: 2, grund: "Verformen ist die Wirkung von etwas, das drückt. Was drückt?" },
];
const KE_KOERBE = ["Richtig", "Falsch: gemeint ist Energie", "Falsch: gemeint ist eine Kraft"];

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
    const zwei = sample(rng, KE_EINHEIT, 2);
    const satz = (e: (typeof KE_EINHEIT)[number]): Content => ({ t: "text", parts: [`${e.vor} `, selectGap(rng, e.einheit, ["Newton", "Joule", "Kilogramm"].filter((x) => x !== e.einheit).map((x) => FALSCH(x, EINHEIT_GRUND[x]!))), e.nach === "." ? e.nach : ` ${e.nach}`] });
    const geht = { Newton: "eine Kraft", Joule: "eine Energie", Kilogramm: "eine Masse" };
    return {
      intro: [{ t: "text", parts: ["Ergänze die passende Einheit."] }],
      steps: zwei.map((e, i) => schritt(i ? "Welche Einheit passt hier?" : "Welche Einheit passt?", [satz(e)], "Wird hier gezogen oder gedrückt, wird etwas gespeichert oder umgewandelt, oder geht es darum, wie schwer etwas ist?", `${e.vor} ${e.einheit}${e.nach === "." ? "" : " "}${e.nach} Es geht um ${geht[e.einheit]}.`)),
      context: `kraft-oder-energie 2 ${zwei.map((e) => e.vor).join("|")}`,
    };
  }
  // zwei richtige, je ein falscher Satz je Richtung
  const karten = [...sample(rng, KE_SAETZE.filter((s) => s.korb === 0), 2), ...sample(rng, KE_SAETZE.filter((s) => s.korb === 1), 1), ...sample(rng, KE_SAETZE.filter((s) => s.korb === 2), 1)];
  const k = koerbe(rng, KE_KOERBE, karten.map((s) => ({ text: s.satz, korb: s.korb })), 4, Object.fromEntries(karten.map((s) => [s.satz, s.grund])), { short: Object.fromEntries(karten.map((s) => [s.satz, "Prüfe, ob etwas gezogen oder gespeichert wird."])) });
  return {
    intro: [{ t: "text", parts: ["Ist in jedem Satz das richtige Wort benutzt?"] }],
    steps: [schritt("Sortiere die Sätze.", [k], "Was ist gemeint: etwas mit Richtung, das zwischen zwei Körpern wirkt, oder etwas, das gespeichert und umgewandelt wird?", "Eine Kraft zieht oder drückt, hat eine Richtung und wird in Newton angegeben. Energie wird gespeichert, umgewandelt und übertragen und in Joule angegeben.")],
    context: `kraft-oder-energie 3 ${karten.map((s) => s.satz.slice(0, 24)).join("|")}`,
  };
}

/** Konten nachher zeichnen: vorher gegeben, die Änderung steht im Text, die Summe bleibt gleich */
function kontenSchritt(accounts: KontoId[], vorher: KontenWerte, nachher: KontenWerte, erklaerung: string, quelle: KontoId): Step {
  const answer = accounts.map((id) => nachher[id] ?? 0);
  const fehler = [
    { values: accounts.map((id) => vorher[id] ?? 0), message: "So sah es vorher aus. Was hat sich beim Vorgang geändert?" },
    { values: accounts.map((id) => (id === quelle ? vorher[id] ?? 0 : nachher[id] ?? 0)), message: "Die Summe bleibt gleich. Woher kommt die Energie, die in einem anderen Konto dazukommt?" },
  ].filter((m) => m.values.some((v, i) => v !== answer[i]));
  const konten = {
    t: "konten", scale: 10, accounts, sum: true,
    stellen: [
      { caption: "vorher", values: vorher },
      { caption: "nachher", draw: { gap: "konten", accounts, answer, mistakes: fehler } },
    ],
  } as unknown as Content;
  return schritt("Zeichne die Säulen für nachher.", [konten], "Welches Konto wird kleiner, welches größer? Die Summe bleibt gleich.", erklaerung);
}

interface Umwandlung {
  art: "heben" | "bremsen" | "spannen" | "schneller" | "fallen" | "schiessen";
  text: string;
  kraft: string;
  falsch: [{ text: string; grund: string }, { text: string; grund: string }];
}
const um = (art: Umwandlung["art"], text: string, kraft: string, f1: [string, string], f2: [string, string]): Umwandlung => ({ art, text, kraft, falsch: [{ text: f1[0], grund: f1[1] }, { text: f2[0], grund: f2[1] }] });
const UMWANDLUNGEN: Umwandlung[] = [
  um("heben", "Du hebst einen Koffer auf ein Regal.", "Die Kraft deiner Arme nach oben.", ["Die Gewichtskraft nach unten.", "Sie wirkt gegen die Bewegung. Welche Kraft hebt den Koffer?"], ["Die Reibungskraft an deinen Händen.", "Sie hält den Koffer in den Händen. Welche Kraft bewegt ihn nach oben?"]),
  um("heben", "Ein Bauarbeiter zieht einen Eimer mit Mörtel an einem Seil nach oben.", "Die Zugkraft des Seils nach oben.", ["Die Gewichtskraft nach unten.", "Sie wirkt gegen die Bewegung. Welche Kraft hebt den Eimer?"], ["Die Druckkraft des Eimers auf den Mörtel.", "Sie wirkt nur im Eimer. Was zieht den Eimer nach oben?"]),
  um("heben", "Du trägst einen Kasten Wasser die Treppe hinauf.", "Die Kraft deiner Arme nach oben.", ["Die Gewichtskraft nach unten.", "Sie wirkt gegen die Bewegung. Welche Kraft hebt den Kasten?"], ["Die Druckkraft der Stufen auf den Kasten.", "Der Kasten berührt die Stufen nicht. Was trägt ihn nach oben?"]),
  um("bremsen", "Ein Fahrrad wird mit der Bremse bis zum Stehen gebracht.", "Die Reibungskraft der Bremse.", ["Die Gewichtskraft nach unten.", "Das Rad bleibt auf gleicher Höhe. Was wirkt gegen die Bewegung?"], ["Die Antriebskraft der Pedale.", "Beim Bremsen wird nicht getreten. Was wirkt gegen die Fahrt?"]),
  um("bremsen", "Ein Skater bremst mit dem Gummistopper, bis er steht.", "Die Reibungskraft am Stopper.", ["Die Gewichtskraft des Skaters.", "Der Skater bleibt auf gleicher Höhe. Was wirkt gegen die Bewegung?"], ["Die Schubkraft nach vorn.", "Niemand schiebt den Skater. Was wirkt gegen die Fahrt?"]),
  um("bremsen", "Ein Schlitten rutscht auf trockenen Asphalt und bleibt stehen.", "Die Reibungskraft des Asphalts.", ["Die Zugkraft nach vorn.", "Niemand zieht am Schlitten. Was wirkt gegen die Bewegung?"], ["Die Druckkraft des Asphalts nach oben.", "Sie trägt den Schlitten, bremst ihn aber nicht. Was wirkt gegen die Fahrt?"]),
  um("spannen", "Eine Schützin spannt die Sehne eines Bogens.", "Die Zugkraft ihrer Hand.", ["Die Gewichtskraft des Bogens.", "Sie zeigt nach unten und spannt die Sehne nicht. Was verformt den Bogen?"], ["Die Kraft der Sehne auf den Pfeil.", "Beim Spannen fliegt noch kein Pfeil. Wer verformt den Bogen?"]),
  um("spannen", "Du drückst eine Schraubenfeder zusammen.", "Die Druckkraft deiner Finger.", ["Die Gewichtskraft der Feder.", "Sie spannt die Feder nicht. Was verformt die Feder?"], ["Die Reibungskraft am Tisch.", "Sie drückt die Feder nicht zusammen. Was verformt die Feder?"]),
  um("spannen", "Du ziehst ein Gummiseil mit beiden Armen auseinander.", "Die Zugkraft deiner Arme.", ["Die Gewichtskraft des Seils.", "Sie dehnt das Seil nicht. Was verformt das Seil?"], ["Die Druckkraft der Luft am Seil.", "Die Luft dehnt das Seil nicht. Was zieht es auseinander?"]),
  um("schneller", "Ein Kind schiebt einen Schlitten auf ebenem Eis an.", "Die Druckkraft des Kindes.", ["Die Gewichtskraft des Schlittens.", "Der Schlitten bleibt auf gleicher Höhe. Was macht ihn schneller?"], ["Die Reibungskraft des Eises.", "Sie wirkt gegen die Fahrt. Was macht den Schlitten schneller?"]),
  um("schneller", "Ein Läufer sprintet los.", "Die Kraft des Bodens auf die Füße.", ["Die Gewichtskraft des Läufers.", "Sie zeigt nach unten. Was beschleunigt ihn nach vorn?"], ["Die Kraft der Luft von vorn.", "Sie wirkt gegen die Bewegung. Was treibt ihn nach vorn?"]),
  um("schneller", "Ein Ruderboot nimmt nach kräftigen Zügen Fahrt auf.", "Die Kraft des Wassers auf die Ruder.", ["Die Gewichtskraft des Bootes.", "Sie zeigt nach unten. Was beschleunigt das Boot nach vorn?"], ["Die Kraft des Wassers am Rumpf nach oben.", "Sie trägt das Boot nur. Was treibt es nach vorn?"]),
  um("fallen", "Ein Ball fällt aus dem Fenster. Die Luft bremst ihn kaum.", "Die Gewichtskraft des Balls.", ["Die Kraft der Luft nach oben.", "Die Luft bremst hier kaum. Was zieht den Ball nach unten?"], ["Die Wurfkraft einer Hand nach unten.", "Keine Hand berührt den fallenden Ball. Was zieht ihn nach unten?"]),
  um("fallen", "Ein Apfel löst sich vom Ast und fällt.", "Die Gewichtskraft des Apfels.", ["Die Kraft des Astes nach oben.", "Der Apfel hängt nicht mehr am Ast. Was zieht ihn nach unten?"], ["Die Druckkraft der Luft nach unten.", "Die Luft drückt ihn nicht hinunter. Was zieht ihn nach unten?"]),
  um("schiessen", "Eine gespannte Feder wird losgelassen und schießt eine Kugel weg.", "Die Druckkraft der Feder.", ["Die Gewichtskraft der Kugel.", "Sie zeigt nach unten. Was beschleunigt die Kugel nach vorn?"], ["Die Reibungskraft am Boden.", "Sie bremst die Kugel. Was beschleunigt sie?"]),
  um("schiessen", "Ein gespannter Bogen schnellt vor und treibt den Pfeil an.", "Die Kraft der Sehne auf den Pfeil.", ["Die Gewichtskraft des Pfeils.", "Sie zeigt nach unten. Was beschleunigt den Pfeil nach vorn?"], ["Die Zugkraft der Hand am Pfeil nach vorn.", "Die Hand hat schon losgelassen. Was beschleunigt den Pfeil?"]),
];

const BREMSFRAGEN: Frage[] = [
  { frage: "Welche Kraft wandelt beim Bremsen die Energie um?", richtig: "Die Reibungskraft.", falsch: [FALSCH("Die Gewichtskraft.", "Sie zeigt nach unten. Welche Kraft wirkt gegen die Bewegung?"), FALSCH("Die Antriebskraft.", "Sie treibt nach vorn. Welche Kraft wirkt gegen die Bewegung?")], hint: "Welche Kraft wirkt dort, wo etwas aneinander reibt?", erklaerung: "Die Reibungskraft wirkt gegen die Bewegung und wandelt Bewegungsenergie in thermische Energie um." },
  { frage: "Warum werden Bremsscheiben beim Bremsen heiß?", richtig: "Dort wird Energie in thermische Energie umgewandelt.", falsch: [FALSCH("Der Motor heizt beim Bremsen die Scheiben zusätzlich auf.", "Beim Bremsen treibt der Motor nicht an. Was reibt an den Scheiben?"), FALSCH("Die Kraft wird in den Scheiben gespeichert.", "Eine Kraft kann man nicht speichern. Was entsteht beim Reiben?")], hint: "Was passiert, wenn du deine Hände aneinander reibst?", erklaerung: "Die Bremsbeläge reiben an der Scheibe: Die Bewegungsenergie wird zu thermischer Energie." },
  { frage: "Zwei gleiche Autos bremsen bis zum Stehen, eines aus $30\\,\\mathsf{km/h}$, eines aus $60\\,\\mathsf{km/h}$. Bei welchem wird mehr thermische Energie frei?", richtig: "Beim Auto aus $60\\,\\mathsf{km/h}$.", falsch: [FALSCH("Beim Auto aus $30\\,\\mathsf{km/h}$.", "Welches Auto hat vor dem Bremsen mehr Bewegungsenergie?"), FALSCH("Bei beiden Autos gleich viel.", "Haben beide vor dem Bremsen gleich viel Bewegungsenergie?")], hint: "Welches Auto hat vor dem Bremsen mehr Bewegungsenergie?", erklaerung: "Das schnellere Auto hat mehr Bewegungsenergie. Beim Bremsen wird sie ganz zu thermischer Energie." },
  { frage: "Ist die Reibungskraft beim Bremsen dasselbe wie die thermische Energie?", richtig: "Nein, die Kraft ist die Ursache der Umwandlung.", falsch: [FALSCH("Ja, beides sind bloß zwei Namen für dieselbe Wärme.", "Die eine misst man in Newton, die andere in Joule. Können sie dasselbe sein?"), FALSCH("Ja, die Kraft wird selbst zur Wärme.", "Kann aus einer Kraft eine Energie werden? Was wird umgewandelt?")], hint: "Welche Einheit hat eine Kraft, welche eine Energie?", erklaerung: "Die Reibungskraft wirkt gegen die Bewegung. Dabei wird Bewegungsenergie in thermische Energie umgewandelt." },
  { frage: "Nach dem Bremsen ist die thermische Energie größer. Bekommt man damit das Fahrzeug wieder in Fahrt?", richtig: "Nein, sie verteilt sich in Bremse und Luft.", falsch: [FALSCH("Ja, sie wird von selbst zu Bewegungsenergie.", "Hast du schon einmal ein Rad gesehen, das von warmen Bremsen wieder losfährt?"), FALSCH("Nein, denn sie ist gar nicht mehr da.", "Energie verschwindet nicht. Wo ist sie dann?")], hint: "Die Bremsen sind warm. Wird das Rad davon schneller?", erklaerung: "Die Energie bleibt erhalten, verteilt sich aber als Wärme in Bremse und Umgebung." },
];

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
    const f = pick(rng, UMWANDLUNGEN);
    const x = between(rng, 2, 4);
    const rest = between(rng, 0, 2);
    let accounts: KontoId[], vorher: KontenWerte, nachher: KontenWerte, quelle: KontoId, zusatz: string, erkl: string;
    if (f.art === "heben" || f.art === "spannen" || f.art === "schneller") {
      const ziel: KontoId = f.art === "heben" ? "H" : f.art === "spannen" ? "S" : "B";
      const c = x + between(rng, 1, 3);
      accounts = f.art === "heben" ? ["H", "C", "T"] : f.art === "spannen" ? ["S", "C", "T"] : ["B", "C", "T"];
      vorher = { [ziel]: rest, C: c, T: 0 };
      nachher = { [ziel]: rest + x, C: c - x, T: 0 };
      quelle = "C";
      zusatz = `Die chemische Energie nimmt dabei um ${x} Kästchen ab. Nichts wird warm.`;
      erkl = `Die chemische Energie nimmt um ${x} Kästchen ab, die ${KONTEN[ziel].name} um ${x} Kästchen zu.`;
    } else if (f.art === "bremsen") {
      const b = x + 2;
      accounts = ["H", "B", "T"];
      vorher = { H: rest, B: b, T: 0 };
      nachher = { H: rest, B: 0, T: b };
      quelle = "B";
      zusatz = "Die Höhe bleibt gleich.";
      erkl = "Das Fahrzeug steht: Die ganze Bewegungsenergie ist zu thermischer Energie geworden.";
    } else if (f.art === "fallen") {
      const h = x + 2;
      accounts = ["H", "B", "T"];
      vorher = { H: h, B: 0, T: rest };
      nachher = { H: 0, B: h, T: rest };
      quelle = "H";
      zusatz = "Nachher ist er kurz über dem Boden, und nichts wird zusätzlich warm.";
      erkl = "Die Höhenenergie wird zu Bewegungsenergie.";
    } else {
      const s = x + 2;
      accounts = ["B", "S", "T"];
      vorher = { B: 0, S: s, T: rest };
      nachher = { B: s, S: 0, T: rest };
      quelle = "S";
      zusatz = "Nachher ist alles entspannt, und nichts wird zusätzlich warm.";
      erkl = "Die Spannenergie wird zu Bewegungsenergie.";
    }
    return {
      intro: [{ t: "text", parts: [`${f.text} ${zusatz}`] }],
      steps: [
        kontenSchritt(accounts, vorher, nachher, erkl, quelle),
        schritt("Welche Kraft sorgt für diese Änderung?", [wahl(rng, f.kraft, f.falsch.map((o) => FALSCH(o.text, o.grund)))], "Eine Kraft zieht oder drückt. Was zieht oder drückt bei diesem Vorgang?", `${f.kraft} Kräfte sind die Ursache dafür, dass sich Energien ändern.`),
      ],
      context: `kraft-energie-aenderung 2 ${f.text} ${JSON.stringify(vorher)} ${JSON.stringify(nachher)}`,
    };
  }
  // Stufe 3 (Katalog): Bremsen mit thermischer Energie
  const fall = pick(rng, ["eben", "bergab", "bergabstopp"] as const);
  const b = between(rng, 3, 4), t = between(rng, 0, 1);
  let vorher: KontenWerte, nachher: KontenWerte, szene: string, erkl: string, quelle: KontoId;
  const wer = pick(rng, ["Ein Fahrrad", "Ein Mofa", "Ein Auto", "Ein Motorrad", "Ein Lastenrad"]);
  if (fall === "eben") {
    const noch = between(rng, 1, b - 2);
    const h = between(rng, 0, 2);
    vorher = { H: h, B: b + 1, T: t };
    nachher = { H: h, B: noch, T: t + b + 1 - noch };
    szene = `${wer} bremst auf ebener Strecke. Danach hat es noch ${noch} Kästchen Bewegungsenergie.`;
    erkl = "Die Bewegungsenergie, die fehlt, steckt nun in der thermischen Energie.";
    quelle = "B";
  } else {
    const h = between(rng, 3, 5), x = between(rng, 2, 3);
    vorher = { H: h, B: b, T: t };
    if (fall === "bergab") {
      nachher = { H: h - x, B: b, T: t + x };
      szene = `${wer} fährt bergab und bremst so, dass das Tempo gleich bleibt. Die Höhenenergie nimmt um ${x} Kästchen ab.`;
      erkl = "Das Tempo bleibt gleich, also die Bewegungsenergie auch. Die Höhenenergie wird zu thermischer Energie.";
    } else {
      nachher = { H: h - x, B: 0, T: t + x + b };
      szene = `${wer} fährt bergab, bremst und bleibt stehen. Die Höhenenergie nimmt um ${x} Kästchen ab.`;
      erkl = "Beim Stehen ist keine Bewegungsenergie mehr da. Sie und die fehlende Höhenenergie sind thermische Energie geworden.";
    }
    quelle = "H";
  }
  const frage = pick(rng, BREMSFRAGEN);
  return {
    intro: [{ t: "text", parts: [szene] }],
    steps: [
      kontenSchritt(["H", "B", "T"], vorher, nachher, erkl, quelle),
      schritt(frage.frage, [wahl(rng, frage.richtig, frage.falsch as ReturnType<typeof FALSCH>[])], frage.hint!, frage.erklaerung),
    ],
    context: `kraft-energie-aenderung 3 ${fall} ${szene} ${JSON.stringify(vorher)} ${frage.frage.slice(0, 24)}`,
  };
}

/** kraft-energie-saetze (Katalog): Wissenskasten Kraft und Energie. Stufe 1 ein Lückenwort, Stufe 2 zwei Lücken, Stufe 3 Satz aus drei Teilen */
interface Wissen { vor: string; richtig: string; falsch: [string, string][]; nach: string; tipp: string }
const wissen = (vor: string, richtig: string, nach: string, tipp: string, ...falsch: [string, string][]): Wissen => ({ vor, richtig, nach, tipp, falsch });
const G_JOULE = "Joule gehört zur Energie. Worum geht es im Satz?", G_NEWTON = "Newton gehört zur Kraft. Worum geht es im Satz?";
const KE_WISSEN: Wissen[] = [
  wissen("Eine Kraft wird in", "Newton", "angegeben.", "Welche Einheit steht am Kraftmesser?", ["Joule", G_JOULE], ["Kilogramm", "Kilogramm gibt die Masse an. Was steht am Kraftmesser?"]),
  wissen("Energie wird in", "Joule", "angegeben.", "Welche Einheit steht auf Lebensmitteln neben der Energie?", ["Newton", G_NEWTON], ["Kilogramm", "Kilogramm gibt die Masse an. Worum geht es hier?"]),
  wissen("Eine Kraft hat einen Betrag, eine Richtung und einen", "Angriffspunkt", ".", "Was braucht ein Pfeil außer Länge und Richtung?", ["Speicher", "Gespeichert wird Energie. Was braucht ein Pfeil noch?"], ["Energiewert", "Energie gehört nicht zum Pfeil. Wo fängt er an?"]),
  wissen("Kräfte können Körper verformen oder ihre", "Bewegung", "ändern.", "Was passiert mit einem Ball, den du anstößt?", ["Masse", "Ändert ein Stoß, wie viel Stoff der Körper hat?"], ["Energieart", "Arten wechselt die Energie, nicht der Körper. Was tut ein Stoß?"]),
  wissen("Beim Bremsen wird Bewegungsenergie in", "thermische Energie", "umgewandelt.", "Was fühlst du nach dem Bremsen an der Bremse?", ["Höhenenergie", "Das Rad kommt nicht höher. Was wird warm?"], ["Kraft", "Energie wird nicht zu Kraft. Was wird warm?"]),
  wissen("Beim Anheben eines Körpers nimmt seine", "Höhenenergie", "zu.", "Was ändert sich beim Anheben?", ["Gewichtskraft", "Die Gewichtskraft bleibt beim Heben gleich. Welche Energie wächst?"], ["Spannenergie", "Wird dabei etwas gespannt oder verformt?"]),
  wissen("Eine gespannte Feder speichert", "Spannenergie", ".", "Was steckt in einer gespannten Feder?", ["Kraft", "Kann man eine Kraft speichern?"], ["Höhenenergie", "Die Feder ist nicht höher. Was ändert sich an ihr?"]),
  wissen("Eine Kraft zeichnet man als", "Pfeil", ".", "Was hat eine Richtung und eine Länge?", ["Säule", "Säulen zeichnet man für Energien. Eine Kraft hat eine Richtung."], ["Punkt", "Ein Punkt zeigt nur einen Ort. Was zeigt auch eine Richtung?"]),
  wissen("Energie stellt man im Energiekonto als", "Säule", "dar.", "Wie sehen die Konten im Heft aus?", ["Pfeil", "Pfeile zeichnet man für Kräfte. Wie sieht ein Konto aus?"], ["Kraft", "Eine Kraft ist keine Zeichnung. Wie sieht ein Konto aus?"]),
  wissen("Kräfte sind die Ursache dafür, dass sich", "Energien", "ändern.", "Was passiert beim Anheben mit den Konten?", ["Gewichtskräfte", "Die Gewichtskraft bleibt beim Heben gleich. Was ändert sich?"], ["Massen", "Die Masse bleibt gleich. Was ändert sich beim Heben?"]),
  wissen("Eine Kraft misst man mit dem", "Kraftmesser", ".", "Welches Gerät zeigt Newton an?", ["Waage", "Die Waage zeigt Kilogramm an. Welches Gerät zeigt Newton?"], ["Energiezähler", "Er zeigt an, wie viel Energie fließt. Welches Gerät zeigt Newton?"]),
  wissen("Beim Spannen einer Feder nimmt ihre", "Spannenergie", "zu.", "Was steckt nachher in der Feder?", ["Kraft", "Eine Kraft wird nicht in der Feder gespeichert. Was steckt darin?"], ["Höhenenergie", "Die Feder wird nicht gehoben. Was steckt darin?"]),
  wissen("Wird ein Körper schneller, nimmt seine", "Bewegungsenergie", "zu.", "Welche Energie hängt vom Tempo ab?", ["Höhenenergie", "Die Höhe ändert sich nicht. Was hängt vom Tempo ab?"], ["Kraft", "Ein Körper besitzt keine Kraft. Was besitzt er?"]),
  wissen("Energie kann weder verschwinden noch aus dem Nichts", "entstehen", ".", "Kann Energie aus nichts kommen?", ["ziehen", "Ziehen kann eine Kraft. Was kann Energie nicht aus dem Nichts?"], ["wirken", "Wirken ist etwas für Kräfte. Woher kann Energie kommen?"]),
  wissen("Eine Kraft wirkt immer zwischen zwei", "Körpern", ".", "Wer übt die Kraft aus, und wer erfährt sie?", ["Energien", "Energien wirken nicht aufeinander. Wer kann ziehen oder drücken?"], ["Kräften", "Die Kraft ist das, was wirkt. Wer kann ziehen oder drücken?"]),
  wissen("Die Länge des Kraftpfeils zeigt den", "Betrag", "der Kraft.", "Was sagt ein langer Pfeil?", ["Angriffspunkt", "Den Angriffspunkt zeigt der Anfang. Was zeigt die Länge?"], ["Energiewert", "Ein Kraftpfeil zeigt keine Energie. Was zeigt seine Länge?"]),
  wissen("Energie kann gespeichert, umgewandelt und", "übertragen", "werden.", "Was passiert mit der Energie, wenn ein Wasserkocher Wasser erhitzt?", ["vernichtet", "Kann Energie verschwinden? Was passiert mit ihr beim Erhitzen?"], ["erzeugt", "Kann Energie aus dem Nichts entstehen? Was passiert mit ihr beim Erhitzen?"]),
  wissen("Eine Kraft kann einen Körper schneller, langsamer oder in eine andere", "Richtung", "bringen.", "Was macht eine Kurve mit der Bewegung?", ["Energieart", "Eine Energieart wird umgewandelt. Was ändert eine Kurve?"], ["Masse", "Die Masse ändert sich nicht. Was ändert eine Kurve?"]),
  wissen("Beim Reiben der Hände nimmt ihre", "thermische Energie", "zu.", "Wie fühlen sich die Hände nach dem Reiben an?", ["Höhenenergie", "Die Hände kommen nicht höher. Was spürst du?"], ["Kraft", "Hände speichern keine Kraft. Was spürst du?"]),
  wissen("In einem Akku ist", "chemische Energie", "gespeichert.", "Was steckt in Akkus und Lebensmitteln?", ["Kraft", "Kann man eine Kraft speichern?"], ["Höhenenergie", "Der Akku wird nicht gehoben. Was steckt in ihm?"]),
];

/** Stufe 3: Satz mit drei Lücken (welche Kraft, welche Energie, wie ändert sie sich) */
const KE_BAU: { vor: string; kraft: string; falsch: string; zweite: string; energie: [string, string]; verlauf: "zu" | "ab" }[] = [
  { vor: "Du hebst einen Koffer an.", kraft: "die Kraft deiner Hand nach oben", falsch: "die Gewichtskraft nach unten", zweite: "die Druckkraft des Bodens", energie: ["Höhenenergie", "Koffers"], verlauf: "zu" },
  { vor: "Ein Kran senkt eine Kiste ab.", kraft: "die Gewichtskraft nach unten", falsch: "die Zugkraft des Seils nach oben", zweite: "die Druckkraft des Windes", energie: ["Höhenenergie", "Kiste"], verlauf: "ab" },
  { vor: "Du spannst ein Gummiband.", kraft: "die Kraft deiner Finger am Gummiband", falsch: "die Gewichtskraft nach unten", zweite: "die Kraft der Luft am Gummiband", energie: ["Spannenergie", "Gummibands"], verlauf: "zu" },
  { vor: "Eine gespannte Feder entspannt sich und stößt eine Kugel weg.", kraft: "die Kraft der Feder auf die Kugel", falsch: "die Gewichtskraft der Kugel nach unten", zweite: "die Reibungskraft am Boden", energie: ["Spannenergie", "Feder"], verlauf: "ab" },
  { vor: "Eine gespannte Feder entspannt sich und stößt eine Kugel weg.", kraft: "die Kraft der Feder auf die Kugel", falsch: "die Gewichtskraft der Kugel nach unten", zweite: "die Reibungskraft am Boden", energie: ["Bewegungsenergie", "Kugel"], verlauf: "zu" },
  { vor: "Ein Auto bremst.", kraft: "die Reibungskraft entgegen der Fahrt", falsch: "die Gewichtskraft nach unten", zweite: "die Antriebskraft nach vorn", energie: ["Bewegungsenergie", "Autos"], verlauf: "ab" },
  { vor: "Ein Auto bremst.", kraft: "die Reibungskraft an den Bremsen", falsch: "die Antriebskraft nach vorn", zweite: "die Gewichtskraft nach unten", energie: ["thermische Energie", "Bremsen"], verlauf: "zu" },
  { vor: "Ein Ball fällt aus dem Fenster.", kraft: "die Gewichtskraft nach unten", falsch: "die Kraft der Hand nach oben", zweite: "die Kraft der Luft nach oben", energie: ["Höhenenergie", "Balls"], verlauf: "ab" },
  { vor: "Ein Ball fällt aus dem Fenster.", kraft: "die Gewichtskraft nach unten", falsch: "die Kraft der Hand nach oben", zweite: "die Kraft der Luft nach oben", energie: ["Bewegungsenergie", "Balls"], verlauf: "zu" },
  { vor: "Ein Kind schiebt einen Schlitten an.", kraft: "die Kraft des Kindes nach vorn", falsch: "die Gewichtskraft nach unten", zweite: "die Reibungskraft nach hinten", energie: ["Bewegungsenergie", "Schlittens"], verlauf: "zu" },
  { vor: "Ein Schlitten rutscht aus, bis er steht.", kraft: "die Reibungskraft am Boden", falsch: "die Zugkraft nach vorn", zweite: "die Schubkraft eines Kindes", energie: ["Bewegungsenergie", "Schlittens"], verlauf: "ab" },
  { vor: "Du reibst deine Hände kräftig.", kraft: "die Reibungskraft zwischen den Händen", falsch: "die Gewichtskraft nach unten", zweite: "die Druckkraft der Luft", energie: ["thermische Energie", "Hände"], verlauf: "zu" },
  { vor: "Eine Seilbahn zieht eine Gondel bergauf.", kraft: "die Zugkraft des Seils nach oben", falsch: "die Gewichtskraft nach unten", zweite: "die Reibungskraft der Rollen", energie: ["Höhenenergie", "Gondel"], verlauf: "zu" },
  { vor: "Ein Fahrrad wird beim Antreten schneller.", kraft: "die Kraft der Straße nach vorn", falsch: "die Gewichtskraft nach unten", zweite: "die Reibungskraft der Bremse", energie: ["Bewegungsenergie", "Fahrrads"], verlauf: "zu" },
  { vor: "Du ziehst einen Bogen auf.", kraft: "die Zugkraft deiner Hand an der Sehne", falsch: "die Gewichtskraft des Bogens", zweite: "die Kraft der Sehne auf den Pfeil", energie: ["Spannenergie", "Bogens"], verlauf: "zu" },
  { vor: "Ein Pfeil verlässt den Bogen.", kraft: "die Kraft der Sehne auf den Pfeil", falsch: "die Gewichtskraft des Pfeils", zweite: "die Zugkraft deiner Hand am Pfeil", energie: ["Spannenergie", "Bogens"], verlauf: "ab" },
  { vor: "Ein Fallschirm bremst einen Springer beim Sinken.", kraft: "die Kraft der Luft nach oben", falsch: "die Gewichtskraft nach unten", zweite: "die Zugkraft nach unten am Seil", energie: ["thermische Energie", "Luft"], verlauf: "zu" },
  { vor: "Ein Aufzug fährt abwärts.", kraft: "die Gewichtskraft nach unten", falsch: "die Zugkraft des Seils nach oben", zweite: "die Reibungskraft an den Schienen", energie: ["Höhenenergie", "Kabine"], verlauf: "ab" },
  { vor: "Eine Person drückt ein Trampolintuch ein.", kraft: "die Kraft der Person nach unten", falsch: "die Kraft des Tuchs nach oben", zweite: "die Kraft der Luft am Tuch", energie: ["Spannenergie", "Tuchs"], verlauf: "zu" },
  { vor: "Ein Trampolin schleudert ein Kind hoch.", kraft: "die Kraft des Tuchs nach oben", falsch: "die Gewichtskraft des Kindes", zweite: "die Druckkraft des Kindes nach unten", energie: ["Spannenergie", "Tuchs"], verlauf: "ab" },
];
/** Genitiv mit Artikel: „des Koffers“, „der Kiste“ */
const GENITIV_WEIBLICH = new Set(["Kiste", "Kugel", "Feder", "Gondel", "Bremsen", "Hände", "Luft", "Kabine"]);
const desDer = (n: string) => `${GENITIV_WEIBLICH.has(n) ? "der" : "des"} ${n}`;
const ENERGIEN = ["Höhenenergie", "Bewegungsenergie", "Spannenergie", "thermische Energie"];

function kraftEnergieSaetze(level: Level, rng: Rng): Gen {
  if (level === 3) {
    const zwei = sample(rng, KE_BAU, 2);
    return {
      intro: [{ t: "text", parts: ["Vervollständige die Sätze über Kraft und Energie."] }],
      steps: zwei.map((s) => schritt(s.vor, [{ t: "text", parts: [
        "Dafür sorgt ", selectGap(rng, s.kraft, [FALSCH(s.falsch, "Diese Kraft ändert hier die Energie nicht so. Welche Kraft wirkt in Richtung des Vorgangs oder bremst ihn?"), FALSCH(s.zweite, "Passt diese Kraft zum Vorgang? Überlege, wer hier wirklich zieht, drückt oder bremst.")]),
        ". Dabei nimmt die ", selectGap(rng, s.energie[0], ENERGIEN.filter((e) => e !== s.energie[0]).map((e) => FALSCH(e, "Was ändert sich hier: Höhe, Tempo, Form oder Wärme?"))),
        ` ${desDer(s.energie[1])} `, selectGap(rng, s.verlauf, [FALSCH(s.verlauf === "zu" ? "ab" : "zu", "Vergleiche vorher und nachher. Was ist mit dieser Größe passiert?")]), ".",
      ] }], "Was zieht oder drückt? Was ändert sich: Höhe, Tempo, Form oder Wärme?", `Dafür sorgt ${s.kraft}. Die ${s.energie[0]} ${desDer(s.energie[1])} nimmt ${s.verlauf}.`)),
      context: `kraft-energie-saetze 3 ${zwei.map((s) => s.vor + s.energie[0]).join("|")}`,
    };
  }
  const gewaehlt = sample(rng, KE_WISSEN, level === 1 ? 1 : 2);
  return {
    intro: [{ t: "text", parts: [level === 1 ? "Ergänze den Satz aus dem Wissenskasten." : "Ergänze die Sätze aus dem Wissenskasten."] }],
    steps: gewaehlt.map((f) => schritt("Ergänze die Lücke.", [{ t: "text", parts: [`${f.vor} `, selectGap(rng, f.richtig, f.falsch.map(([x, grund]) => FALSCH(x, grund))), /^[.,]/.test(f.nach) ? f.nach : ` ${f.nach}`] }], f.tipp, `${f.vor} ${f.richtig} ${f.nach}`.replace(" .", "."))),
    context: `kraft-energie-saetze ${level} ${gewaehlt.map((f) => f.vor.slice(0, 16)).join("|")}`,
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