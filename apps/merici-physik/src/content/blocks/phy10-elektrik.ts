// Physik Jahrgang 10, Kapitel 2 „Elektrik II“ nach KATALOG-JG09-10.md (Abschnitte 2.1 bis 2.7).
// Stoffgrenze Jg 10: Leiter und Sensoren, Halbleiter, Diode, LED, Solarzelle, Motor und Generator als Energiewandler, Transformator, Hochspannung.
// Nicht aufgenommen: Lorentzkraft, Transistoren, Bändermodell (nur „Energiestufe“), Induktionsgesetz quantitativ.
// Hausregeln: Gründe als Denkfragen, nie „verloren“ oder „verbraucht“, jede Szene trägt ihre eigene richtige Antwort, Generator ohne Schallpfeil.
import type { BlockDef, Content, Level, Rng, SchaltAufbau, SchaltDraht, SchaltFest } from "../types";
import { messreihe } from "../physik/messreihe";
import { koerbe, type KorbKarte } from "./phy5-kit";
import { bauenC, lesenC, leuchten, zeige } from "./phy5-strom-kit";
import { ordnen, zuordnen } from "../physik/formatkit";
import { block, deutsch, F, fragen, G, pick, rechne, sample, schritt, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
type Werk = (rng: Rng) => Gen;

/** falsche Option mit Grund */
const WG = (text: string, grund: string) => ({ text, grund });
const T = (...parts: string[]): Content => ({ t: "text", parts });
const tab = (head: string[], rows: string[][]): Content => ({ t: "table", head: head.map((h) => [h]), rows: rows.map((r) => r.map((c) => [c])), rowHeads: false });
const r2 = (x: number) => Math.round(x * 100) / 100;
const r3 = (x: number) => Number(x.toPrecision(3));
const block3 = (id: string, werke: [Werk, Werk, Werk], tools?: Hilfsmittel): BlockDef => block(id, (level: Level, rng: Rng) => werke[level - 1]!(rng), tools);
const pool2 = (pool: readonly Frage[]): Werk => (rng) => fragen(pool, rng, 2);

/** zwei Szenen aus einem Vorrat als zwei Schritte; die Einleitung jeder Szene wird ihrem ersten Schritt vorangestellt */
const zweiSzenen = <S extends { s: string }>(vorrat: readonly S[], einzel: (rng: Rng, sz: S) => Gen, tag: string): Werk => (rng) => {
  const [a, b] = sample(rng, vorrat, 2) as [S, S];
  const ga = einzel(rng, a), gb = einzel(rng, b);
  const vorspann = (g: Gen) => (g.intro ?? []).map((c) => (c.t === "text" ? c.parts.filter((p): p is string => typeof p === "string").join(" ") : "")).join(" ").trim();
  const mit = (g: Gen) => g.steps.map((st, i) => (i === 0 ? { ...st, instruction: `${vorspann(g)} ${st.instruction}`.trim(), content: [...(g.intro ?? []).filter((c) => c.t !== "text"), ...st.content] } : st));
  return { intro: [], steps: [...mit(ga), ...mit(gb)], context: `${tag} ${ga.context ?? a.s}|${gb.context ?? b.s}` };
};

/** Szene mit fester Optionsliste: die richtige Option ist je Szene eine andere, die übrigen tragen ihren Grund */
interface Wahlszene<K extends string> { s: string; r: K; w?: string }
const optionenSzene = <K extends string>(frage: string, texte: Record<K, string>, gruende: Record<K, string>, hint: string, erklaerung: (sz: Wahlszene<K>) => string) =>
  (rng: Rng, sz: Wahlszene<K>): Gen => ({
    intro: [T(sz.s)],
    steps: [schritt(frage, [wahl(rng, texte[sz.r], (Object.keys(texte) as K[]).filter((k) => k !== sz.r).map((k) => WG(texte[k], gruende[k])))], hint, erklaerung(sz))],
    context: `${frage.slice(0, 16)} ${sz.s}`,
  });

/** Karte für Körbe mit eigener Rückfrage bei falscher Wahl */
interface Karte extends KorbKarte { f?: string }
const K = (text: string, korb: number, f?: string): Karte => ({ text, korb, ...(f ? { f } : {}) });
const korbAufgabe = (namen: string[], karten: readonly Karte[], n: number, intro: string, hint: string, erklaerung: string, tag: string): Werk => (rng) => {
  const fehler = Object.fromEntries(karten.filter((k) => k.f).map((k) => [k.text, k.f!]));
  const m = koerbe(rng, namen, karten, n, fehler);
  return { intro: [T(intro)], steps: [schritt("Ziehe jede Karte in die passende Kategorie.", [m], hint, erklaerung, { keyInstruction: "Ziehe jede Karte in den passenden Korb." })], context: `${tag} ${m.left.join("|")}` };
};

/** Zuordnen: vier Paare aus einem Vorrat, rechte Seiten eindeutig */
const paarAufgabe = (vorrat: readonly { links: string; rechts: string }[], intro: string, hint: string, schluss: string, tag: string, n = 4): Werk => (rng) => {
  const paare = sample(rng, vorrat, n);
  return {
    intro: [T(intro)],
    steps: [schritt("Ordne jede Karte links der passenden Karte rechts zu.", [zuordnen(rng, paare)], hint, `${paare.map((p) => `${p.links}: ${p.rechts}`).join("\n")}\n${schluss}`)],
    context: `${tag} ${paare.map((p) => p.links).join("|")}`,
  };
};

/** Reihenfolge: n Schritte einer geordneten Liste (Reihenfolge bleibt), Karten gemischt */
const reiheAufgabe = (liste: readonly string[], intro: string, richtung: string, hint: string, schluss: string, tag: string, n = 4, nachfrage: readonly Frage[] = []): Werk => (rng) => {
  const idx = sample(rng, liste.map((_, i) => i), Math.min(n, liste.length)).sort((a, b) => a - b);
  const teil = idx.map((i) => liste[i]!);
  const extra = nachfrage.length ? fragen(nachfrage, rng, 1) : null;
  return {
    intro: [T(intro)],
    steps: [schritt("Bringe die Karten in die richtige Reihenfolge.", [ordnen(rng, teil, richtung)], hint, `${teil.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n${schluss}`), ...(extra?.steps ?? [])],
    context: `${tag} ${idx.join("")} ${extra?.context ?? ""}`,
  };
};

// ---------------------------------------------------------------------------
// 2.1 Elektrische Leiter

const LADUNG_STOFFE: Karte[] = [
  K("Kupferdraht", 0, "Kupfer ist ein Metall. Was ist in einem Metall frei beweglich?"), K("Aluminiumschiene", 0, "Aluminium ist ein Metall. Was ist in einem Metall frei beweglich?"),
  K("Silberkette", 0, "Silber ist ein Metall. Was ist in einem Metall frei beweglich?"), K("Eisennagel", 0, "Eisen ist ein Metall. Was ist in einem Metall frei beweglich?"),
  K("Kochsalzlösung", 1, "Salz zerfällt im Wasser in geladene Teilchen. Wie heißen sie?"), K("Kupfersulfatlösung", 1, "Das Salz zerfällt im Wasser in geladene Teilchen. Wie heißen sie?"),
  K("verdünnte Salzsäure", 1, "In der Säure gibt es geladene Teilchen, die schwimmen können. Wie heißen sie?"), K("Mineralwasser", 1, "Im Mineralwasser sind Salze gelöst. Welche geladenen Teilchen entstehen daraus?"),
  K("destilliertes Wasser", 2, "Im reinen Wasser ist kein Salz gelöst. Gibt es dann bewegliche Ladungsträger?"), K("Glasstab", 2, "Glas ist ein Isolator. Gibt es darin etwas, das wandern kann?"),
  K("Kunststoffhülle eines Kabels", 2, "Wozu hat ein Kabel diese Hülle?"), K("trockenes Holz", 2, "Trockenes Holz leitet praktisch nicht. Gibt es darin bewegliche Ladungen?"),
  K("festes Kochsalz", 2, "Im Kristall sitzen die Ionen fest. Können sie dann wandern?"), K("Porzellan", 2, "Porzellan ist ein Isolator. Gibt es darin etwas, das wandern kann?"),
];
const ladungS1 = korbAufgabe(["freie Elektronen", "Ionen", "keine beweglichen Ladungsträger"], LADUNG_STOFFE, 6,
  "Welche Ladungsträger leiten in dem Stoff den Strom?", "Ist der Stoff ein Metall, eine Lösung oder ein Isolator?",
  "In Metallen leiten freie Elektronen, in Lösungen von Salzen, Säuren und Laugen leiten Ionen. Isolatoren und feste Salze haben keine beweglichen Ladungsträger.", "ladung 1");

type Ziel = "plus" | "minus" | "ort";
const WANDER_SZENEN: Wahlszene<Ziel>[] = [
  { s: "Ein Kupferdraht ist an eine Batterie angeschlossen. Betrachte die freien Elektronen im Draht.", r: "plus" },
  { s: "Zwei Elektroden tauchen in Kochsalzlösung und sind an eine Batterie angeschlossen. Betrachte die positiven Natrium-Ionen.", r: "minus" },
  { s: "Zwei Elektroden tauchen in Kochsalzlösung und sind an eine Batterie angeschlossen. Betrachte die negativen Chlorid-Ionen.", r: "plus" },
  { s: "Zwei Elektroden tauchen in Kupfersulfatlösung. Betrachte die positiven Kupfer-Ionen.", r: "minus" },
  { s: "Ein Eisendraht ist an eine Batterie angeschlossen. Betrachte die positiv geladenen Atomrümpfe im Draht.", r: "ort" },
  { s: "Ein Aluminiumdraht ist an ein Netzgerät angeschlossen. Betrachte die freien Elektronen im Draht.", r: "plus" },
  { s: "Zwei Elektroden tauchen in verdünnte Salzsäure. Betrachte die positiven Wasserstoff-Ionen.", r: "minus" },
  { s: "Ein Silberdraht ist an eine Batterie angeschlossen. Betrachte die Atomrümpfe im Metallgitter.", r: "ort" },
  { s: "Zwei Elektroden tauchen in Kupferchloridlösung. Betrachte die negativen Chlorid-Ionen.", r: "plus" },
];
const wanderEinzel = optionenSzene<Ziel>("Wie bewegen sich diese Teilchen?",
  { plus: "Sie wandern zum Pluspol.", minus: "Sie wandern zum Minuspol.", ort: "Sie bleiben an ihrem Platz." },
  { plus: "Ungleiche Ladungen ziehen sich an. Welche Ladung tragen die Teilchen, und welcher Pol zieht sie an?", minus: "Ungleiche Ladungen ziehen sich an. Welche Ladung tragen die Teilchen, und welcher Pol zieht sie an?", ort: "Sind diese Teilchen überhaupt frei beweglich?" },
  "Welche Ladung tragen die Teilchen? Können sie sich frei bewegen?",
  (sz) => (sz.r === "ort" ? "Die Atomrümpfe sitzen fest im Gitter. Sie schwingen nur an ihrem Platz, wandern aber nicht." : sz.r === "plus" ? "Die Teilchen sind negativ geladen. Der Pluspol zieht sie an." : "Die Teilchen sind positiv geladen. Der Minuspol zieht sie an."));
const ladungS2 = zweiSzenen(WANDER_SZENEN, wanderEinzel, "ladung 2");

const RICHTUNG_KARTEN: Karte[] = [
  K("zeigt außerhalb der Quelle vom Pluspol zum Minuspol", 0, "Wohin bewegen sich die negativ geladenen Elektronen außerhalb der Quelle?"),
  K("wurde festgelegt, bevor man die Elektronen kannte", 0, "Welche Richtung ist die ältere Festlegung?"),
  K("wird im Schaltplan mit dem Strompfeil gezeichnet", 0, "Welche Richtung benutzen Schaltpläne?"),
  K("ist die Richtung, in die positive Ionen in einer Lösung wandern", 0, "Positive Ionen wandern zum Minuspol. Welche Richtung zeigt dorthin?"),
  K("zeigt im Draht vom Minuspol zum Pluspol", 1, "Welcher Pol zieht negative Ladungen an?"),
  K("ist die Bewegungsrichtung der freien Elektronen im Draht", 1, "Welche Richtung beschreibt, was die Elektronen wirklich tun?"),
  K("ist die Richtung, in die negative Ionen in einer Lösung wandern", 1, "Negative Ionen wandern wie die Elektronen. Wohin?"),
  K("ist der technischen Festlegung entgegengesetzt", 1, "Welche Richtung weicht von der Festlegung ab?"),
];
const ladungS3 = korbAufgabe(["technische Stromrichtung", "Elektronenrichtung"], RICHTUNG_KARTEN, 6,
  "Ordne jede Aussage der passenden Richtung zu.", "Die Elektronen sind negativ geladen. Welcher Pol zieht sie an?",
  "Die technische Stromrichtung zeigt außerhalb der Quelle von Plus nach Minus. Die Elektronen bewegen sich im Draht von Minus nach Plus, also entgegengesetzt.", "ladung 3");

// Metallwiderstand: R = R₀ · (1 + α · Δϑ)
const METALL = [
  { stoff: "Kupferdraht", alpha: 0.0039 }, { stoff: "Aluminiumdraht", alpha: 0.004 }, { stoff: "Eisendraht", alpha: 0.0057 },
  { stoff: "Wolframdraht", alpha: 0.0045 }, { stoff: "Silberdraht", alpha: 0.0038 },
] as const;
const widerstandS1: Werk = (rng) => {
  const schritte = [0, 1].map(() => {
    const m = pick(rng, METALL);
    const r0 = pick(rng, [2, 4, 5, 8, 10, 12, 20]);
    const warm = rng() < 0.6;
    const t0 = warm ? pick(rng, [10, 20]) : pick(rng, [60, 80, 100]);
    const t1 = warm ? pick(rng, [60, 80, 100]) : pick(rng, [0, 10, 20]);
    const r1 = r2(r0 * (1 + m.alpha * (t1 - t0)));
    const anders = r2(r0 * (1 - m.alpha * (t1 - t0)));
    const o = (x: number) => `${deutsch(x)} Ω`;
    return schritt(`Ein ${m.stoff} hat bei ${t0} °C den Widerstand ${deutsch(r0)} Ω. Er wird auf ${t1} °C ${warm ? "erwärmt" : "abgekühlt"}. Welcher Wert kann jetzt gemessen werden?`,
      [wahl(rng, o(r1), [
        WG(o(anders), warm ? "Beim Erwärmen schwingen die Atomrümpfe stärker. Werden die Elektronen dann weniger oder mehr behindert?" : "Beim Abkühlen schwingen die Atomrümpfe schwächer. Werden die Elektronen dann weniger oder mehr behindert?"),
        WG(o(r0), "Die Temperatur ändert sich. Bleibt der Widerstand eines Metalls dann gleich?"),
      ])], "Je höher die Temperatur eines Metalls, desto … sein Widerstand.", `Bei Metallen steigt der Widerstand mit der Temperatur. Beim ${warm ? "Erwärmen wird er größer" : "Abkühlen wird er kleiner"}: ${o(r1)}.`);
  });
  return { intro: [], steps: schritte, context: `widerstand 1 ${schritte.map((s) => s.instruction.slice(6, 60)).join("|")}` };
};
const MODELL_POOL: Frage[] = [
  { frage: "Ein Metalldraht wird erwärmt. Was ändert sich im Gitter?", richtig: "Die Atomrümpfe schwingen stärker.", falsch: [WG("Die Atomrümpfe wandern zum Pluspol.", "Die Atomrümpfe sitzen fest im Gitter. Was tun sie stattdessen, wenn es wärmer wird?"), WG("Es entstehen mehr freie Elektronen.", "Das gilt für Halbleiter. Ändert sich im Metall die Zahl der freien Elektronen?")], hint: "Was bedeutet eine höhere Temperatur für die Bewegung der Atomrümpfe?", erklaerung: "Bei höherer Temperatur schwingen die Atomrümpfe stärker um ihren Platz." },
  { frage: "Warum steigt der Widerstand eines warmen Metalldrahts?", richtig: "Die Elektronen stoßen öfter mit Atomrümpfen zusammen.", falsch: [WG("Die Zahl der freien Elektronen sinkt.", "Die Zahl der freien Elektronen bleibt im Metall fast gleich. Was behindert sie stärker?"), WG("Der Draht wird beim Erwärmen dünner.", "Ein warmer Draht dehnt sich eher aus. Was im Inneren behindert die Elektronen?")], hint: "Was behindert die Elektronen auf ihrem Weg durch das Gitter?", erklaerung: "Die stärker schwingenden Atomrümpfe stehen den Elektronen öfter im Weg. Die Elektronen werden stärker gebremst, der Widerstand steigt." },
  { frage: "Ein Metalldraht wird stark abgekühlt. Was gilt für den Widerstand?", richtig: "Er wird kleiner.", falsch: [WG("Er wird größer.", "Beim Abkühlen schwingen die Atomrümpfe schwächer. Werden die Elektronen dann stärker behindert?"), WG("Er bleibt gleich.", "Die Schwingungen im Gitter ändern sich. Bleibt dann die Behinderung der Elektronen gleich?")], hint: "Wie schwingen die Atomrümpfe, wenn es kälter wird?", erklaerung: "Kälter bedeutet schwächere Gitterschwingungen. Die Elektronen kommen leichter durch, der Widerstand sinkt." },
  { frage: "Was bleibt in einem Metalldraht beim Erwärmen nahezu gleich?", richtig: "die Zahl der freien Elektronen", falsch: [WG("die Stärke der Gitterschwingungen", "Was bedeutet eine höhere Temperatur für die Atomrümpfe?"), WG("der elektrische Widerstand", "Lässt sich ein warmer Draht genauso leicht durchströmen wie ein kalter?")], hint: "Ein Metall hat schon bei Zimmertemperatur sehr viele freie Elektronen. Ändert sich daran etwas?", erklaerung: "Die Zahl der freien Elektronen bleibt fast gleich. Nur die Gitterschwingungen werden stärker." },
  { frage: "Eine Glühlampe wird eingeschaltet. Was gilt für den Glühfaden in den ersten Augenblicken?", richtig: "Sein Widerstand steigt, während er heiß wird.", falsch: [WG("Sein Widerstand sinkt, während er heiß wird.", "Der Glühfaden ist aus Wolfram, einem Metall. Wie verhält sich der Widerstand eines Metalls beim Erwärmen?"), WG("Sein Widerstand bleibt die ganze Zeit gleich.", "Der Faden wird in kurzer Zeit sehr heiß. Bleibt sein Widerstand dabei gleich?")], hint: "Der Glühfaden ist aus Metall. Was passiert mit dem Widerstand eines Metalls beim Erwärmen?", erklaerung: "Der kalte Faden hat einen kleinen Widerstand. Beim Aufheizen schwingen die Atomrümpfe stärker, der Widerstand steigt auf ein Vielfaches." },
  { frage: "Ein Strommessgerät zeigt beim Einschalten einer Glühlampe kurz einen großen Strom, dann einen kleineren. Warum?", richtig: "Der heiße Faden hat einen größeren Widerstand.", falsch: [WG("Die Batterie wird nach dem Einschalten schwächer.", "Das geschieht in Sekundenbruchteilen. Was ändert sich so schnell am Faden?"), WG("Der kalte Faden hat einen größeren Widerstand.", "Ein großer Strom bei gleicher Spannung bedeutet welchen Widerstand?")], hint: "Großer Strom bei gleicher Spannung heißt kleiner Widerstand. Wann ist der Faden kalt?", erklaerung: "Kalt hat der Faden einen kleinen Widerstand, der Strom ist groß. Heiß ist sein Widerstand größer, der Strom sinkt." },
  { frage: "Warum werden Messwiderstände oft aus einer Speziallegierung wie Konstantan gebaut?", richtig: "Ihr Widerstand hängt kaum von der Temperatur ab.", falsch: [WG("Ihr Widerstand steigt stark mit der Temperatur.", "Ein Messwiderstand soll immer gleich messen. Wäre eine starke Änderung dann gut?"), WG("Sie haben gar keinen Widerstand.", "Dann wäre es kein Widerstand. Was soll ein Messwiderstand gerade nicht tun?")], hint: "Was soll ein Messwiderstand tun, wenn es im Raum wärmer wird?", erklaerung: "Ein Messwiderstand soll seinen Wert behalten. Konstantan ändert seinen Widerstand mit der Temperatur kaum." },
  { frage: "Ein Kupferdraht und ein Eisendraht haben bei 20 °C denselben Widerstand. Beide werden gleich stark erwärmt. Was stimmt?", richtig: "Der Widerstand steigt bei beiden.", falsch: [WG("Der Widerstand sinkt bei beiden.", "Beide Drähte sind aus Metall. Was gilt für Metalle beim Erwärmen?"), WG("Nur beim Eisendraht ändert sich der Widerstand.", "Auch Kupfer ist ein Metall mit einem Gitter. Ändert sich bei ihm nichts?")], hint: "Was gilt für alle Metalle beim Erwärmen?", erklaerung: "Bei allen reinen Metallen steigt der Widerstand mit der Temperatur, bei Eisen etwas stärker als bei Kupfer." },
];
const widerstandS2 = pool2(MODELL_POOL);

/** Glühlampe: I = k · U^0,6 (Kennlinie wird flacher) */
const widerstandS3: Werk = (rng) => {
  const umax = pick(rng, [6, 12]);
  const imaxMa = pick(rng, umax === 6 ? [300, 400, 500, 600] : [200, 300, 400, 500]);
  const k = imaxMa / umax ** 0.6;
  const ua = umax === 6 ? pick(rng, [1, 2, 3]) : pick(rng, [2, 4, 6]);
  const ub = umax;
  const ia = Math.round(k * ua ** 0.6 / 10) * 10, ib = imaxMa;
  const ra = r3(ua / (ia / 1000)), rb = r3(ub / (ib / 1000));
  const graph: Content = { t: "coord", xMin: 0, xMax: umax, xStep: umax === 6 ? 1 : 2, yMin: 0, yMax: imaxMa + 100, yStep: 100, xLabel: "U in V", yLabel: "¤I¤ in mA", grid: true,
    graphs: [{ fn: `${r3(k)}*x^0.6`, domain: [0, umax] }], points: [{ at: [ua, ia], label: "A", place: "nw" }, { at: [ub, ib], label: "B", place: "nw" }] };
  return {
    intro: [T(`Die Kennlinie einer Glühlampe wurde gemessen. Im Punkt A fließen bei ${deutsch(ua)} V ${deutsch(ia)} mA, im Punkt B bei ${deutsch(ub)} V ${deutsch(ib)} mA.`), graph],
    steps: [
      schritt("Berechne den Widerstand des Glühfadens im Punkt A.", [zahlFeld(ra, "Ω", { label: "$R_A =$", relTolerance: 0.02, fehler: [{ wert: r3(ua / ia), frage: "Hast du den Strom in Ampere umgerechnet?" }, { wert: r3(ia / ua / 1000), frage: "R = U : I. Steht bei dir der Strom im Zähler?" }] })], "R = U : I. Rechne den Strom zuerst in Ampere um.", `R_A = ${deutsch(ua)} V : ${deutsch(ia / 1000)} A ≈ ${deutsch(ra)} Ω`),
      schritt("Berechne den Widerstand im Punkt B.", [zahlFeld(rb, "Ω", { label: "$R_B =$", relTolerance: 0.02, fehler: [{ wert: r3(ub / ib), frage: "Hast du den Strom in Ampere umgerechnet?" }] })], "Rechne genauso wie im Punkt A.", `R_B = ${deutsch(ub)} V : ${deutsch(ib / 1000)} A ≈ ${deutsch(rb)} Ω`),
      schritt("Warum wird die Kennlinie zu großen Spannungen hin flacher?", [wahl(rng, "Der Faden wird heißer und sein Widerstand steigt.", [
        WG("Der Faden wird heißer und sein Widerstand sinkt.", `Vergleiche deine Werte: Ist R_B kleiner als R_A?`),
        WG("Die Lampe hält den Strom bei jeder Spannung gleich.", "Der Strom steigt doch von A nach B weiter an. Was ändert sich am Widerstand?"),
      ])], "Vergleiche R_A und R_B. Wie hängt das mit der Temperatur des Fadens zusammen?", `R steigt von etwa ${deutsch(ra)} Ω auf ${deutsch(rb)} Ω. Bei größerer Spannung fließt mehr Strom, der Faden wird heißer, und der Widerstand des Metalls steigt.`),
    ],
    context: `widerstand 3 ${umax} ${imaxMa} ${ua}`,
  };
};

type JeDesto = "kleiner" | "groesser" | "gleich";
const JE_TEXT: Record<JeDesto, string> = { kleiner: "Der Widerstand wird kleiner.", groesser: "Der Widerstand wird größer.", gleich: "Der Widerstand bleibt gleich." };
const SENSOR_SZENEN: Wahlszene<JeDesto>[] = [
  { s: "Ein NTC-Widerstand wird von 20 °C auf 60 °C erwärmt.", r: "kleiner", w: "temp" }, { s: "Ein NTC-Widerstand wird in Eiswasser gelegt.", r: "groesser", w: "temp" },
  { s: "Ein LDR kommt aus dem Schatten in die Sonne.", r: "kleiner", w: "licht" }, { s: "Ein LDR wird mit der Hand abgedeckt.", r: "groesser", w: "licht" },
  { s: "Ein NTC-Widerstand wird bei gleicher Temperatur mit einer Taschenlampe beleuchtet.", r: "gleich", w: "temp" },
  { s: "Ein LDR wird bei gleicher Helligkeit mit einem Föhn leicht erwärmt.", r: "gleich", w: "licht" },
  { s: "Ein NTC-Widerstand steckt im Kühlschrank und wird dann auf die warme Heizung gelegt.", r: "kleiner", w: "temp" },
  { s: "Am Abend wird es draußen dunkel. Ein LDR misst die Helligkeit.", r: "groesser", w: "licht" },
  { s: "In einem Zimmer wird das Licht eingeschaltet. Ein LDR liegt auf dem Tisch.", r: "kleiner", w: "licht" },
  { s: "Ein NTC-Widerstand misst die Temperatur im Bad. Das Fenster wird im Winter lange geöffnet.", r: "groesser", w: "temp" },
];
const sensorEinzel = optionenSzene<JeDesto>("Wie ändert sich der Widerstand?", JE_TEXT,
  { kleiner: "Bei welchem Bauteil sinkt der Widerstand, und wodurch: durch Wärme oder durch Licht?", groesser: "Bei welchem Bauteil steigt der Widerstand, und wodurch: durch Kälte oder durch Dunkelheit?", gleich: "Ändert sich hier die Größe, auf die das Bauteil reagiert?" },
  "Reagiert das Bauteil auf Temperatur oder auf Licht? Ändert sich diese Größe hier?",
  (sz) => (sz.r === "gleich" ? `Ein ${sz.w === "temp" ? "NTC reagiert auf die Temperatur, nicht auf Licht" : "LDR reagiert auf Licht, nicht auf die Temperatur"}. Der Widerstand bleibt gleich.`
    : sz.w === "temp" ? `Ein NTC leitet besser, wenn er wärmer wird. ${JE_TEXT[sz.r]}` : `Ein LDR leitet besser, wenn mehr Licht auf ihn fällt. ${JE_TEXT[sz.r]}`));
const ntcS1 = zweiSzenen(SENSOR_SZENEN, sensorEinzel, "ntc 1");

/** NTC-Kennlinie R(ϑ) = R25 · exp(B · (1/T − 1/298)) mit B = 3500 K, abgelesen an einem Rasterpunkt */
const ntcS2: Werk = (rng) => {
  const r25 = pick(rng, [5, 10, 20]);
  const r = (t: number) => r25 * Math.exp(3500 * (1 / (t + 273) - 1 / 298));
  const ymax = Math.ceil(r(0) / 10) * 10;
  const ystep = ymax <= 24 ? 2 : 5;
  const tWahl = sample(rng, [10, 20, 30, 40, 50, 60], 2);
  const graph: Content = { t: "coord", xMin: 0, xMax: 80, xStep: 10, yMin: 0, yMax: ymax, yStep: ystep, xLabel: "ϑ in °C", yLabel: "R in kΩ", grid: true,
    graphs: [{ fn: `${r25}*exp(3500*(1/(x+273)-1/298))`, domain: [0, 80] }] };
  const steps = tWahl.map((t, i) => {
    const w = r2(r(t));
    return schritt(`Lies ab: Wie groß ist der Widerstand bei ${t} °C?`, [...(i === 0 ? [graph] : []), zahlFeld(w, "kΩ", { label: `$R(${t}\\,°\\mathrm{C}) =$`, tolerance: ystep / 2 })],
      "Gehe auf der waagerechten Achse zur Temperatur, dann senkrecht bis zur Kurve und waagerecht zur Widerstandsachse.", `Bei ${t} °C zeigt die Kurve etwa ${deutsch(r2(w), 3)} kΩ.`);
  });
  steps.push(schritt("Was zeigt die Kennlinie?", [wahl(rng, "Je wärmer der NTC, desto kleiner sein Widerstand.", [
    WG("Je wärmer der NTC, desto größer sein Widerstand.", "Folge der Kurve nach rechts. Steigt oder fällt sie?"),
    WG("Der Widerstand ist proportional zur Temperatur.", "Eine Proportionalität wäre eine steigende Ursprungsgerade. Sieht die Kurve so aus?"),
  ])], "Folge der Kurve von links nach rechts.", "Die Kurve fällt: Je wärmer der NTC, desto kleiner sein Widerstand."));
  return { intro: [T(`Die Kennlinie zeigt den Widerstand eines NTC-Widerstands in Abhängigkeit von der Temperatur.`)], steps, context: `ntc 2 ${r25} ${tWahl.join(",")}` };
};

/** Dämmerungsschalter: LDR in Reihe mit festem Widerstand, der Schalter misst die Spannung am LDR und schaltet ab U_S ein */
const ntcS3: Werk = (rng) => {
  const u0 = pick(rng, [6, 9, 12]);
  const rf = pick(rng, [10, 20, 47]);
  const ldr = pick(rng, [2, 5, 10, 20, 50, 100, 200]);
  const us = r2(u0 * pick(rng, [0.5, 0.6, 0.7]));
  const i = u0 / (rf + ldr);
  const uL = r2(ldr * i);
  const an = uL > us;
  return {
    intro: [T(`Ein Dämmerungsschalter enthält einen LDR in Reihe mit einem festen Widerstand von ${rf} kΩ an ${u0} V. Die Lampe schaltet ein, wenn die Spannung am LDR größer als ${deutsch(us)} V ist. Gerade hat der LDR ${ldr} kΩ.`)],
    steps: [
      schritt("Berechne die Spannung am LDR.", [zahlFeld(uL, "V", { label: "$U_\\mathrm{LDR} =$", relTolerance: 0.02, fehler: [{ wert: r2(u0 - uL), frage: "Das ist die Spannung am festen Widerstand. Welcher Teil gehört zum LDR?" }, { wert: u0, frage: "Die Spannung der Quelle teilt sich auf beide Widerstände auf. Wie viel bleibt am LDR?" }] })],
        "Berechne zuerst den Strom: I = U : (R_fest + R_LDR). Dann U_LDR = R_LDR · I.", `I = ${u0} V : (${rf} kΩ + ${ldr} kΩ) ≈ ${deutsch(r3(i))} mA\nU_LDR = ${ldr} kΩ · ${deutsch(r3(i))} mA ≈ ${deutsch(uL)} V`),
      schritt("Leuchtet die Lampe gerade?", [wahl(rng, an ? "Ja, die Lampe ist eingeschaltet." : "Nein, die Lampe bleibt aus.", [
        WG(an ? "Nein, die Lampe bleibt aus." : "Ja, die Lampe ist eingeschaltet.", `Vergleiche deine Spannung am LDR mit ${deutsch(us)} V. Ist sie größer?`),
      ])], `Vergleiche U_LDR mit der Schaltschwelle ${deutsch(us)} V.`, `${deutsch(uL)} V ist ${an ? "größer" : "nicht größer"} als ${deutsch(us)} V. ${an ? "Die Lampe ist eingeschaltet." : "Die Lampe bleibt aus."}`),
      schritt("Es wird dunkler. Wie ändert sich die Spannung am LDR?", [wahl(rng, "Sie steigt.", [
        WG("Sie sinkt.", "Im Dunkeln wird der Widerstand des LDR größer. Welcher Widerstand bekommt dann den größeren Teil der Spannung?"),
        WG("Sie bleibt gleich.", "Der Widerstand des LDR ändert sich. Bleibt dann die Aufteilung der Spannung gleich?"),
      ])], "Im Dunkeln wird der Widerstand des LDR größer. Wie teilt sich die Spannung dann auf?", "Im Dunkeln wird R_LDR größer. Der größere Widerstand bekommt den größeren Teil der Spannung, U_LDR steigt, und die Lampe schaltet ein."),
    ],
    context: `ntc 3 ${u0} ${rf} ${ldr} ${us}`,
  };
};

// Sensor als Messgerät (NTC-Thermometer)
type Anzeige = "groesser" | "kleiner" | "gleich";
const THERMO_SZENEN: Wahlszene<Anzeige>[] = [
  { s: "Der NTC wird in warmes Wasser getaucht.", r: "groesser" }, { s: "Der NTC wird aus der Hand genommen und kühlt ab.", r: "kleiner" },
  { s: "Der NTC wird mit einem Föhn erwärmt.", r: "groesser" }, { s: "Der NTC wird in Eiswasser getaucht.", r: "kleiner" },
  { s: "Die Temperatur am NTC bleibt gleich, nur das Licht im Raum wird ausgeschaltet.", r: "gleich" },
  { s: "Der NTC liegt neben einer Kerze und wird warm.", r: "groesser" }, { s: "Der NTC kommt aus dem warmen Zimmer auf den kalten Balkon.", r: "kleiner" },
  { s: "Der NTC bleibt im gleich warmen Raum, das Messgerät wird nur auf den Tisch gelegt.", r: "gleich" },
];
const thermoBild = (): Content => zeige(thermoAufbau(), "NTC-Widerstand R_T mit Strommesser A an einer Batterie");
function thermoAufbau(): SchaltAufbau {
  const fest: SchaltFest[] = [{ art: "quelle", name: "B", wert: 4.5, x: 0, y: 0, dreh: 90 }, { art: "strommesser", name: "A", x: 1, y: 0, dreh: 0 }, { art: "widerstand", name: "R_T", wert: 1000, x: 4, y: 0, dreh: 90 }];
  const drahte: SchaltDraht[] = [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 0, 1]];
  return { breite: 5, hoehe: 3, fest, drahte };
}
const thermoEinzel = (rng: Rng, sz: Wahlszene<Anzeige>): Gen => {
  const texte: Record<Anzeige, string> = { groesser: "Die Anzeige von A wird größer.", kleiner: "Die Anzeige von A wird kleiner.", gleich: "Die Anzeige von A bleibt gleich." };
  const gruende: Record<Anzeige, string> = { groesser: "Wie ändert sich hier der Widerstand des NTC? Was folgt daraus für den Strom?", kleiner: "Wie ändert sich hier der Widerstand des NTC? Was folgt daraus für den Strom?", gleich: "Ändert sich hier die Temperatur des NTC?" };
  return {
    intro: [T(sz.s), thermoBild()],
    steps: [schritt("Wie ändert sich die Anzeige des Strommessers?", [wahl(rng, texte[sz.r], (Object.keys(texte) as Anzeige[]).filter((k) => k !== sz.r).map((k) => WG(texte[k], gruende[k])))],
      "Wird der NTC wärmer, kälter oder bleibt er gleich warm? Bei kleinerem Widerstand fließt mehr Strom.",
      sz.r === "gleich" ? "Die Temperatur des NTC ändert sich nicht, also auch nicht sein Widerstand und der Strom." : sz.r === "groesser" ? "Der NTC wird wärmer, sein Widerstand sinkt. Bei gleicher Spannung fließt mehr Strom." : "Der NTC wird kälter, sein Widerstand steigt. Bei gleicher Spannung fließt weniger Strom.")],
    context: `thermo 1 ${sz.s}`,
  };
};
const thermoS1 = zweiSzenen(THERMO_SZENEN, thermoEinzel, "thermo 1");

const KALIB: [number, number][] = [[0, 30], [10, 20], [20, 12], [30, 8], [40, 5], [50, 3], [60, 2]];
const thermoS2: Werk = (rng) => {
  const fak = pick(rng, [1, 2, 0.5]);
  const tabelleK = KALIB.map(([tt, rr]) => [tt, rr * fak] as [number, number]);
  const [t, r] = pick(rng, tabelleK.slice(1, 6));
  const u = pick(rng, [1.5, 3, 4.5, 6, 9, 12].filter((x) => Math.abs(Math.round((x / r) * 100) - (x / r) * 100) < 1e-9));
  const iMa = r2(u / r);
  const zeilen = tabelleK.map(([tt, rr]) => [String(tt), deutsch(rr)]);
  return {
    intro: [T(`Ein NTC-Thermometer liegt an ${deutsch(u)} V. Das Strommessgerät zeigt ${deutsch(iMa)} mA. Die Tabelle gibt an, welcher Widerstand zu welcher Temperatur gehört.`), tab(["ϑ in °C", "R in kΩ"], zeilen)],
    steps: [
      schritt("Berechne den Widerstand des NTC.", [zahlFeld(r, "kΩ", { label: "$R =$", relTolerance: 0.02, fehler: [{ wert: r * 1000, frage: "Die Einheit stimmt nicht: V : mA ergibt kΩ. Welche Einheit hast du gewählt?" }, { wert: r2(iMa / u), frage: "R = U : I. Steht bei dir der Strom im Zähler?" }] })],
        "R = U : I. Volt geteilt durch Milliampere ergibt Kiloohm.", `R = ${u} V : ${deutsch(iMa)} mA = ${deutsch(r)} kΩ`),
      schritt("Welche Temperatur hat der NTC?", [zahlFeld(t, "°C", { label: "$\\vartheta =$", tolerance: 0.5 })],
        "Suche deinen Widerstand in der Tabelle.", `Zu ${deutsch(r)} kΩ gehört laut Tabelle ${t} °C.`),
    ],
    context: `thermo 2 ${t} ${u} ${fak}`,
  };
};

/** Messschaltung entwerfen: Strommesser in Reihe, Spannungsmesser parallel zum Sensor */
const thermoS3: Werk = (rng) => {
  const sensor = pick(rng, [{ n: "NTC-Widerstand", s: "R_T", w: "Temperatur" }, { n: "LDR", s: "R_L", w: "Helligkeit" }] as const);
  const u = pick(rng, [3, 4.5, 6, 9, 12]);
  const rk = pick(rng, [1, 2, 4, 5, 10]);
  const iMa = r2(u / rk);
  const leiste = [{ art: "quelle" as const, name: "B", wert: u }, { art: "strommesser" as const, name: "A" }, { art: "widerstand" as const, name: sensor.s, wert: rk * 1000 }, { art: "spannungsmesser" as const, name: "V" }];
  return {
    intro: [T(`Mit einem ${sensor.n} soll die ${sensor.w} gemessen werden. Dazu sollen Strom und Spannung am Sensor gemessen werden.`)],
    steps: [
      schritt(`Baue die Messschaltung: Batterie, Strommesser A, ${sensor.n} ${sensor.s} und Spannungsmesser V.`, [bauenC({
        gap: "schaltplan", modus: "bauen", aufbau: { breite: 8, hoehe: 3 }, leiste,
        struktur: [{ art: "reihe", a: "A", b: sensor.s }, { art: "parallel", a: "V", b: sensor.s }],
        loesung: { teile: [{ x: 0, y: 0, dreh: 90 }, { x: 1, y: 0, dreh: 0 }, { x: 4, y: 0, dreh: 90 }, { x: 6, y: 0, dreh: 90 }], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 0, 1], [3, 0, 2, 0], [3, 1, 2, 1]] },
      })], "Der Strom soll durch den Strommesser fließen. Die Spannung misst man zwischen den beiden Anschlüssen des Sensors.", "Der Strommesser liegt in Reihe mit dem Sensor, der Spannungsmesser parallel zum Sensor."),
      schritt(`Der Spannungsmesser zeigt ${deutsch(u)} V, der Strommesser ${deutsch(iMa)} mA. Wie groß ist der Widerstand des Sensors?`, [zahlFeld(rk, "kΩ", { label: "$R =$", relTolerance: 0.02, fehler: [{ wert: r2(iMa / u), frage: "R = U : I. Steht bei dir der Strom im Zähler?" }] })],
        "R = U : I. Volt geteilt durch Milliampere ergibt Kiloohm.", `R = ${deutsch(u)} V : ${deutsch(iMa)} mA = ${deutsch(rk)} kΩ`),
    ],
    context: `thermo 3 ${sensor.s} ${u} ${rk}`,
  };
};

// Versuch zu LDR und NTC
const VERSUCH_LDR: Karte[] = [
  K("Abstand der Lampe zum LDR", 0, "Was stellst du selbst ein, um die Helligkeit zu ändern?"), K("Beleuchtungsstärke am LDR", 0, "Welche Größe änderst du absichtlich?"),
  K("Widerstand des LDR", 1, "Was willst du herausfinden?"), K("Stromstärke im LDR", 1, "Was liest du am Messgerät ab?"),
  K("Temperatur des LDR", 2, "Würde eine andere Temperatur das Ergebnis verfälschen?"), K("Spannung des Netzgeräts", 2, "Darf sich die Spannung während der Messreihe ändern?"),
  K("derselbe LDR für alle Messungen", 2, "Wäre ein Vergleich fair, wenn du das Bauteil wechselst?"),
  K("Anzeige des Luxmeters", 1, "Womit misst du die Beleuchtungsstärke, die du eingestellt hast?"), K("Licht von anderen Lampen im Raum", 2, "Würde fremdes Licht das Ergebnis verfälschen?"),
];
const VERSUCH_NTC: Karte[] = [
  K("Temperatur des Wasserbads", 0, "Was stellst du selbst ein?"), K("Zeitpunkt, an dem du Wasser nachgießt", 0, "Womit änderst du die Temperatur?"),
  K("Widerstand des NTC", 1, "Was willst du herausfinden?"), K("Stromstärke im NTC", 1, "Was liest du am Messgerät ab?"),
  K("Helligkeit im Raum", 2, "Reagiert ein NTC auf Licht? Muss sie trotzdem gleich bleiben?"), K("Spannung des Netzgeräts", 2, "Darf sich die Spannung während der Messreihe ändern?"),
  K("Eintauchtiefe des NTC", 2, "Wäre ein Vergleich fair, wenn der NTC mal halb, mal ganz im Wasser liegt?"),
  K("Anzeige des Thermometers", 1, "Womit kontrollierst du die Temperatur, die du eingestellt hast?"), K("derselbe NTC für alle Messungen", 2, "Wäre ein Vergleich fair, wenn du das Bauteil wechselst?"),
];
const versuchS1: Werk = (rng) => {
  const ldr = rng() < 0.5;
  return korbAufgabe(["veränderst du", "misst du", "hältst du gleich"], ldr ? VERSUCH_LDR : VERSUCH_NTC, 6,
    ldr ? "Du untersuchst, wie der Widerstand eines LDR von der Beleuchtungsstärke abhängt." : "Du untersuchst, wie der Widerstand eines NTC von der Temperatur abhängt.",
    "Was ist die Ursache, die du einstellst? Was ist die Wirkung, die du misst? Was könnte das Ergebnis sonst verfälschen?",
    "Du veränderst eine Größe absichtlich, misst die Wirkung und hältst alle anderen Bedingungen gleich.", `versuch 1 ${ldr ? "ldr" : "ntc"}`)(rng);
};
const versuchS2: Werk = (rng) => {
  const a = pick(rng, [3, 4, 5, 6]);
  const xs = pick(rng, [[0.1, 0.2, 0.3, 0.4, 0.5], [0.1, 0.15, 0.2, 0.3, 0.4, 0.5], [0.2, 0.3, 0.4, 0.5, 0.6]]);
  const m = messreihe({
    aufgabe: "Ein LDR wird mit einer Lampe aus verschiedenen Abständen beleuchtet. Gemessen werden die Beleuchtungsstärke und der Widerstand.",
    stufe: 2,
    x: { symbol: "E", name: "Beleuchtungsstärke", einheit: "klx" },
    y: { symbol: "R", name: "Widerstand", einheit: "kΩ" },
    xs, modell: "antiproportional", params: [a], rauschen: 0.02,
    steigung: { einheit: "kΩ·klx", symbol: "k" },
    deutung: {
      frage: "Was zeigt die Messreihe?",
      richtig: "Je größer die Beleuchtungsstärke, desto kleiner der Widerstand.",
      falsch: [
        { text: "Je größer die Beleuchtungsstärke, desto größer der Widerstand.", grund: "Folge den Messpunkten nach rechts. Steigen oder fallen sie?" },
        { text: "Der Widerstand hängt nicht von der Beleuchtungsstärke ab.", grund: "Die Messwerte ändern sich deutlich. Was zeigt das?" },
      ],
    },
  }, rng);
  return { intro: m.intro, steps: m.steps, context: `versuch 2 ${a} ${xs.length}` };
};
const versuchS3: Werk = (rng) => {
  const a = pick(rng, [2, 3, 4, 5, 6]);
  const xs = pick(rng, [[0.1, 0.2, 0.3, 0.4, 0.5], [0.1, 0.15, 0.2, 0.3, 0.4, 0.5], [0.2, 0.3, 0.4, 0.5, 0.6]]);
  const m = messreihe({
    aufgabe: "Ein LDR wird unterschiedlich stark beleuchtet. Gemessen werden die Beleuchtungsstärke E und der Widerstand R. Prüfe, ob R antiproportional zu E ist.",
    stufe: 3,
    x: { symbol: "E", name: "Beleuchtungsstärke", einheit: "klx" },
    y: { symbol: "R", name: "Widerstand", einheit: "kΩ" },
    xs, modell: "antiproportional", params: [a], rauschen: 0.02,
    steigung: { einheit: "kΩ·klx", symbol: "k" },
    deutung: {
      frage: "Was bedeutet die Ursprungsgerade im Diagramm R über 1/E?",
      richtig: "$R$ ist antiproportional zu $E$.",
      falsch: [
        { text: "$R$ ist proportional zu $E$.", grund: "Aufgetragen ist R über 1/E. Was folgt aus einer Ursprungsgeraden in diesem Diagramm für R und E?" },
        { text: "$R$ nimmt mit $E$ gleichmäßig ab.", grund: "Gleichmäßig abnehmend wäre eine fallende Gerade im Diagramm R über E. Was zeigt die Gerade hier?" },
      ],
    },
  }, rng);
  return { intro: m.intro, steps: m.steps, context: `versuch 3 ${a} ${xs.length}` };
};

// ---------------------------------------------------------------------------
// 2.2 Halbleiter

const STOFFKLASSEN: Karte[] = [
  K("Kupfer", 0, "Kupfer ist ein Metall. Wie gut leitet es?"), K("Aluminium", 0, "Aluminium ist ein Metall. Wie gut leitet es?"), K("Silber", 0, "Silber ist das Metall, das am besten leitet."),
  K("Eisen", 0, "Eisen ist ein Metall. Wie gut leitet es?"), K("Graphit", 0, "Graphit leitet so gut, dass man es für Elektroden nutzt."),
  K("Silicium", 1, "Aus Silicium baut man Computerchips. Leitet es gut, schlecht oder dazwischen?"), K("Germanium", 1, "Germanium steht im Periodensystem unter Silicium."),
  K("Galliumarsenid", 1, "Aus Galliumarsenid baut man LEDs. Wozu gehört es dann?"),
  K("Glas", 2, "Glas leitet praktisch nicht."), K("Porzellan", 2, "Woraus sind die Isolatoren an Hochspannungsmasten?"), K("PVC", 2, "PVC ist die Hülle von Kabeln. Wozu dient sie?"),
  K("Gummi", 2, "Warum tragen Elektriker Gummihandschuhe?"), K("trockene Luft", 2, "Zwischen den Kontakten eines offenen Schalters ist Luft. Fließt dort Strom?"),
];
const einordnenS1 = korbAufgabe(["Leiter", "Halbleiter", "Isolator"], STOFFKLASSEN, 6, "Ordne jeden Stoff ein.",
  "Ist der Stoff ein Metall? Wird er in Chips und Dioden verwendet? Oder schützt er vor Strom?",
  "Metalle und Graphit leiten gut. Silicium, Germanium und Galliumarsenid sind Halbleiter. Glas, Porzellan, Kunststoffe, Gummi und trockene Luft sind Isolatoren.", "einordnen 1");
const EIGENSCHAFTEN: Karte[] = [
  K("Der Widerstand steigt beim Erwärmen.", 0, "Bei welchem Stoff behindern die schwingenden Atomrümpfe die vielen freien Elektronen?"),
  K("Schon bei Zimmertemperatur gibt es sehr viele freie Elektronen.", 0, "Welche Stoffe leiten schon kalt sehr gut?"),
  K("Wird im Stromkreis als Draht verwendet.", 0, "Woraus bestehen Kabel innen?"),
  K("Der Widerstand sinkt beim Erwärmen.", 1, "Bei welchem Stoff werden durch Wärme zusätzliche Ladungsträger frei?"),
  K("Leitet bei Licht besser als im Dunkeln.", 1, "Woraus besteht ein LDR?"),
  K("Leitet durch eingebaute Fremdatome deutlich besser.", 1, "Welche Stoffe werden dotiert?"),
  K("Leitet auch beim Erwärmen fast gar nicht.", 2, "Welche Stoffe haben praktisch keine freien Ladungsträger?"),
  K("Wird als Hülle um Kabel gelegt.", 2, "Was soll die Hülle eines Kabels verhindern?"),
];
const einordnenS2 = korbAufgabe(["Metall", "Halbleiter", "Isolator"], EIGENSCHAFTEN, 6, "Ordne jede Eigenschaft der passenden Stoffklasse zu.",
  "Wie ändert sich der Widerstand beim Erwärmen? Gibt es freie Ladungsträger?",
  "Metalle leiten gut und warm schlechter. Halbleiter leiten warm, beleuchtet oder dotiert besser. Isolatoren leiten praktisch nicht.", "einordnen 2");
const PERIODEN_POOL: Frage[] = [
  { frage: "Silicium steht in der IV. Hauptgruppe. Wie viele Außenelektronen hat ein Silicium-Atom?", richtig: "4", falsch: [WG("3", "Die Nummer der Hauptgruppe gibt die Zahl der Außenelektronen an. Welche Nummer hat die Gruppe?"), WG("5", "Die Nummer der Hauptgruppe gibt die Zahl der Außenelektronen an. Welche Nummer hat die Gruppe?")], hint: "Die Nummer der Hauptgruppe gibt die Zahl der Außenelektronen an.", erklaerung: "IV. Hauptgruppe: Silicium hat 4 Außenelektronen." },
  { frage: "Welches Element steht wie Silicium in der IV. Hauptgruppe und ist ebenfalls ein Halbleiter?", richtig: "Germanium", falsch: [WG("Gallium", "Gallium steht in der III. Hauptgruppe. Wie viele Außenelektronen hat es?"), WG("Phosphor", "Phosphor steht in der V. Hauptgruppe. Wie viele Außenelektronen hat es?")], hint: "Suche das Element direkt unter Silicium.", erklaerung: "Germanium steht unter Silicium in der IV. Hauptgruppe und ist ein Halbleiter." },
  { frage: "Phosphor steht in der V. Hauptgruppe. Was gilt für ein Phosphor-Atom im Silicium-Gitter?", richtig: "Ein Elektron bleibt übrig.", falsch: [WG("Ein Elektron fehlt.", "Phosphor hat 5 Außenelektronen, für die Bindungen werden 4 gebraucht. Fehlt dann eines?"), WG("Alle Elektronen sind gebunden.", "Phosphor hat 5 Außenelektronen, für die Bindungen werden 4 gebraucht. Was ist mit dem fünften?")], hint: "Für die vier Bindungen im Gitter braucht jedes Atom 4 Elektronen.", erklaerung: "Phosphor hat 5 Außenelektronen. Vier werden für die Bindungen gebraucht, eines bleibt frei beweglich übrig." },
  { frage: "Bor steht in der III. Hauptgruppe. Was gilt für ein Bor-Atom im Silicium-Gitter?", richtig: "Ein Elektron fehlt.", falsch: [WG("Ein Elektron bleibt übrig.", "Bor hat 3 Außenelektronen, gebraucht werden 4. Bleibt dann eines übrig?"), WG("Alle Bindungen sind vollständig.", "Bor hat 3 Außenelektronen, gebraucht werden 4. Reicht das für alle Bindungen?")], hint: "Für die vier Bindungen im Gitter braucht jedes Atom 4 Elektronen.", erklaerung: "Bor hat nur 3 Außenelektronen. Für die vierte Bindung fehlt ein Elektron, es entsteht ein Loch." },
  { frage: "Aus welcher Hauptgruppe stammen die Fremdatome für einen n-Halbleiter aus Silicium?", richtig: "aus der V. Hauptgruppe", falsch: [WG("aus der III. Hauptgruppe", "Atome der III. Hauptgruppe haben zu wenige Außenelektronen. Was entsteht dann: ein freies Elektron oder ein Loch?"), WG("aus der IV. Hauptgruppe", "Atome der IV. Hauptgruppe passen genau ins Gitter. Ändern sie dann etwas?")], hint: "n steht für negativ: Es gibt zusätzliche freie Elektronen.", erklaerung: "n-Halbleiter: Fremdatome der V. Hauptgruppe bringen je ein zusätzliches Elektron mit." },
  { frage: "Welches Element eignet sich, um Silicium zu einem p-Halbleiter zu machen?", richtig: "Aluminium", falsch: [WG("Arsen", "Arsen steht in der V. Hauptgruppe. Bringt es ein Elektron zu viel oder zu wenig mit?"), WG("Kohlenstoff", "Kohlenstoff steht wie Silicium in der IV. Hauptgruppe. Ändert er die Zahl der Elektronen?")], hint: "p steht für positiv: Es fehlen Elektronen, es gibt Löcher. Welche Hauptgruppe hat 3 Außenelektronen?", erklaerung: "Aluminium steht in der III. Hauptgruppe. Es hat ein Elektron zu wenig, es entstehen Löcher: ein p-Halbleiter." },
  { frage: "Warum leitet reines Silicium bei Zimmertemperatur nur schlecht?", richtig: "Fast alle Elektronen sind in Bindungen fest.", falsch: [WG("Silicium hat keine Elektronen.", "Jedes Atom hat Elektronen. Können sie sich frei bewegen?"), WG("Silicium ist ein Metall.", "Metalle leiten gut. Passt das zu „schlecht“?")], hint: "Wofür werden die 4 Außenelektronen im Gitter gebraucht?", erklaerung: "Im Silicium-Gitter sind die Außenelektronen fast alle in Bindungen fest. Nur wenige werden durch Wärme frei." },
  { frage: "Welcher Stoff ist ein Halbleiter, obwohl er aus zwei Elementen besteht?", richtig: "Galliumarsenid", falsch: [WG("Messing", "Messing ist eine Mischung aus Kupfer und Zink, zwei Metallen. Wie leitet es?"), WG("Kochsalz", "Festes Kochsalz besteht aus Ionen, die fest sitzen. Leitet es überhaupt?")], hint: "Gallium hat 3, Arsen 5 Außenelektronen. Im Mittel sind es …?", erklaerung: "Galliumarsenid: Gallium (III) und Arsen (V) haben im Mittel 4 Außenelektronen wie Silicium. Es ist ein Halbleiter." },
];
const einordnenS3 = pool2(PERIODEN_POOL);

type HlRichtung = "plus" | "minus" | "ort";
const HL_SZENEN: Wahlszene<HlRichtung>[] = [
  { s: "An einen Silicium-Kristall wird eine Spannung gelegt. Betrachte die freien Elektronen.", r: "plus" },
  { s: "An einen Silicium-Kristall wird eine Spannung gelegt. Betrachte die Löcher.", r: "minus" },
  { s: "An einen Silicium-Kristall wird eine Spannung gelegt. Betrachte die Atomrümpfe.", r: "ort" },
  { s: "An einen Germanium-Kristall ist eine Batterie angeschlossen. Betrachte die freien Elektronen.", r: "plus" },
  { s: "An einen Germanium-Kristall ist eine Batterie angeschlossen. Betrachte die Löcher.", r: "minus" },
  { s: "Ein Elektron springt in ein benachbartes Loch, immer in Richtung Pluspol. Betrachte die Stelle, an der das Loch ist.", r: "minus" },
  { s: "Ein Silicium-Kristall liegt in einem Stromkreis. Betrachte die Silicium-Atome des Gitters.", r: "ort" },
];
const hlS1 = zweiSzenen(HL_SZENEN, optionenSzene<HlRichtung>("Wie bewegen sie sich?",
  { plus: "Sie wandern zum Pluspol.", minus: "Sie wandern zum Minuspol.", ort: "Sie bleiben an ihrem Platz." },
  { plus: "Ein Loch ist eine fehlende negative Ladung. Wie verhält es sich, und wie verhalten sich Elektronen?", minus: "Ein Loch ist eine fehlende negative Ladung. Wie verhält es sich, und wie verhalten sich Elektronen?", ort: "Können diese Ladungen wandern, oder sind sie im Gitter fest?" },
  "Elektronen sind negativ. Ein Loch verhält sich wie eine positive Ladung.",
  (sz) => (sz.r === "ort" ? "Die Atome sitzen fest im Gitter." : sz.r === "plus" ? "Freie Elektronen sind negativ und wandern zum Pluspol." : "Springt ein Elektron in ein Loch, ist das Loch danach dort, wo das Elektron herkam. So wandert das Loch wie eine positive Ladung zum Minuspol.")), "hl 1");

const HL_TEMP: Wahlszene<JeDesto>[] = [
  { s: "Ein Silicium-Kristall wird von 20 °C auf 80 °C erwärmt.", r: "kleiner" }, { s: "Ein Silicium-Kristall wird stark abgekühlt.", r: "groesser" },
  { s: "Ein Germanium-Kristall wird mit einer Lampe beleuchtet, seine Temperatur bleibt gleich.", r: "kleiner" }, { s: "Ein beleuchteter Silicium-Kristall wird abgedunkelt.", r: "groesser" },
  { s: "Ein Silicium-Kristall wird in einen Ofen gelegt.", r: "kleiner" }, { s: "Ein Silicium-Kristall wird bei gleicher Temperatur und Helligkeit nur an einen anderen Platz gelegt.", r: "gleich" },
  { s: "Ein Germanium-Kristall wird mit Kältespray gekühlt.", r: "groesser" },
];
const hlS2 = zweiSzenen(HL_TEMP, optionenSzene<JeDesto>("Wie ändert sich der Widerstand des Kristalls?", JE_TEXT,
  { kleiner: "Werden hier Elektronen aus ihren Bindungen gelöst oder fester gebunden?", groesser: "Werden hier Elektronen aus ihren Bindungen gelöst oder fester gebunden?", gleich: "Ändern sich hier Temperatur oder Licht?" },
  "Wärme und Licht lösen Elektronen aus ihren Bindungen. Mehr freie Ladungsträger bedeuten …?",
  (sz) => (sz.r === "gleich" ? "Temperatur und Licht bleiben gleich, also auch die Zahl der freien Ladungsträger." : sz.r === "kleiner" ? "Es werden mehr Elektronen aus ihren Bindungen gelöst. Mehr Elektronen und Löcher tragen den Strom, der Widerstand sinkt." : "Weniger Elektronen sind frei. Es gibt weniger Ladungsträger, der Widerstand steigt.")), "hl 2");

type Klasse = "metall" | "halb" | "iso";
const hlS3: Werk = (rng) => {
  const schritte = [0, 1].map(() => {
    const k = pick(rng, ["metall", "halb", "metall", "halb", "iso"] as Klasse[]);
    const r1 = pick(rng, [50, 100, 200, 500, 1000]);
    const r2_ = k === "metall" ? Math.round(r1 * pick(rng, [1.15, 1.2, 1.25])) : k === "halb" ? Math.round(r1 * pick(rng, [0.3, 0.4, 0.5])) : r1;
    const anzeige = k === "iso" ? "Bei beiden Temperaturen fließt praktisch kein Strom, der Widerstand ist riesig." : `Bei 20 °C hat es ${deutsch(r1)} Ω, bei 70 °C ${deutsch(r2_)} Ω.`;
    const texte: Record<Klasse, string> = { metall: "ein Metall", halb: "ein Halbleiter", iso: "ein Isolator" };
    const gruende: Record<Klasse, string> = {
      metall: "Bei einem Metall steigt der Widerstand beim Erwärmen. Was zeigen die Messwerte?",
      halb: "Bei einem Halbleiter sinkt der Widerstand beim Erwärmen. Was zeigen die Messwerte?",
      iso: "Ein Isolator lässt praktisch keinen Strom durch. Ist das hier so?",
    };
    return schritt(`Ein unbekanntes Bauteil wird gemessen. ${anzeige} Woraus besteht es?`, [wahl(rng, texte[k], (Object.keys(texte) as Klasse[]).filter((x) => x !== k).map((x) => WG(texte[x], gruende[x])))],
      "Steigt oder sinkt der Widerstand beim Erwärmen?", k === "iso" ? "Praktisch kein Strom bei beiden Temperaturen: ein Isolator." : k === "metall" ? "Der Widerstand steigt beim Erwärmen: Das ist typisch für ein Metall." : "Der Widerstand sinkt beim Erwärmen: Das ist typisch für einen Halbleiter, denn Wärme setzt Ladungsträger frei.");
  });
  return { intro: [], steps: schritte, context: `hl 3 ${schritte.map((s) => s.instruction.slice(40, 90)).join("|")}` };
};

type NP = "n" | "p" | "keins";
const DOT_ELEMENTE: Wahlszene<NP>[] = [
  { s: "In Silicium werden einzelne Phosphor-Atome (V. Hauptgruppe) eingebaut.", r: "n" }, { s: "In Silicium werden einzelne Arsen-Atome (V. Hauptgruppe) eingebaut.", r: "n" },
  { s: "In Silicium werden einzelne Antimon-Atome (V. Hauptgruppe) eingebaut.", r: "n" }, { s: "In Silicium werden einzelne Bor-Atome (III. Hauptgruppe) eingebaut.", r: "p" },
  { s: "In Silicium werden einzelne Gallium-Atome (III. Hauptgruppe) eingebaut.", r: "p" }, { s: "In Silicium werden einzelne Indium-Atome (III. Hauptgruppe) eingebaut.", r: "p" },
  { s: "In Germanium werden einzelne Aluminium-Atome (III. Hauptgruppe) eingebaut.", r: "p" }, { s: "In Germanium werden einzelne Arsen-Atome (V. Hauptgruppe) eingebaut.", r: "n" },
  { s: "In Silicium werden einzelne Germanium-Atome (IV. Hauptgruppe) eingebaut.", r: "keins" },
];
const dotS1 = zweiSzenen(DOT_ELEMENTE, optionenSzene<NP>("Was entsteht?",
  { n: "ein n-Halbleiter", p: "ein p-Halbleiter", keins: "keins von beiden" },
  { n: "Ein n-Halbleiter hat zusätzliche freie Elektronen. Bringt das Fremdatom eines mehr mit als nötig?", p: "Ein p-Halbleiter hat Löcher. Fehlt dem Fremdatom ein Elektron für die Bindungen?", keins: "Das Fremdatom hat nicht genau 4 Außenelektronen. Bleibt dann alles beim Alten?" },
  "Wie viele Außenelektronen hat das Fremdatom? Für die Bindungen im Gitter werden 4 gebraucht.",
  (sz) => (sz.r === "keins" ? "Germanium hat wie Silicium 4 Außenelektronen. Es entsteht weder ein Elektronenüberschuss noch ein Loch." : sz.r === "n" ? "Das Fremdatom hat 5 Außenelektronen, eines bleibt frei: ein n-Halbleiter." : "Das Fremdatom hat 3 Außenelektronen, eines fehlt, es entsteht ein Loch: ein p-Halbleiter.")), "dot 1");
const LADUNGEN_DOT: Karte[] = [
  K("freies Elektron im n-Halbleiter", 0, "Ist dieses Elektron in einer Bindung fest?"), K("Loch im p-Halbleiter", 0, "Ein Nachbarelektron kann in das Loch springen. Bleibt das Loch dann am selben Ort?"),
  K("durch Wärme freigesetztes Elektron im reinen Silicium", 0, "Ist dieses Elektron noch in seiner Bindung?"),
  K("positiv geladener Phosphor-Atomrumpf im n-Halbleiter", 1, "Das Atom ist fest ins Gitter eingebaut. Kann es wandern?"),
  K("negativ geladenes Bor-Atom im p-Halbleiter", 1, "Das Atom ist fest ins Gitter eingebaut. Kann es wandern?"),
  K("Silicium-Atomrumpf im Gitter", 1, "Kann ein Atom des Gitters wandern?"), K("Arsen-Atomrumpf im n-Halbleiter", 1, "Das Atom ist fest ins Gitter eingebaut. Kann es wandern?"),
];
const dotS2 = korbAufgabe(["beweglich", "ortsfest"], LADUNGEN_DOT, 5, "Welche Ladungen können im Halbleiter wandern?",
  "Atome sitzen fest im Gitter. Elektronen und Löcher können wandern.",
  "Freie Elektronen und Löcher sind beweglich und tragen den Strom. Die geladenen Fremdatome und die Gitteratome bleiben an ihrem Platz.", "dot 2");
const DOT_POOL: Frage[] = [
  { frage: "Warum leitet dotiertes Silicium besser als reines Silicium?", richtig: "Es hat mehr freie Ladungsträger.", falsch: [WG("Seine Atome schwingen schwächer.", "Die Temperatur ist gleich. Was haben die Fremdatome verändert?"), WG("Die Fremdatome wandern zu den Polen.", "Die Fremdatome sind fest ins Gitter eingebaut. Was bringen sie stattdessen mit?")], hint: "Was bringt jedes Fremdatom mit: ein Elektron oder ein Loch?", erklaerung: "Jedes Fremdatom liefert ein freies Elektron oder ein Loch. Mehr freie Ladungsträger bedeuten einen kleineren Widerstand." },
  { frage: "In ein Silicium-Plättchen werden doppelt so viele Phosphor-Atome eingebaut wie in ein anderes. Was gilt für das erste?", richtig: "Es leitet besser.", falsch: [WG("Es leitet schlechter.", "Jedes Phosphor-Atom bringt ein freies Elektron mit. Was bedeuten mehr Phosphor-Atome?"), WG("Es leitet gleich gut.", "Die Zahl der freien Elektronen ändert sich. Bleibt dann die Leitfähigkeit gleich?")], hint: "Mehr Fremdatome bedeuten mehr …?", erklaerung: "Mehr Phosphor-Atome bringen mehr freie Elektronen. Das Plättchen leitet besser." },
  { frage: "Welche Ladungsträger tragen in einem p-Halbleiter hauptsächlich den Strom?", richtig: "Löcher", falsch: [WG("freie Elektronen", "Das gilt für den n-Halbleiter. Was entsteht durch Fremdatome mit 3 Außenelektronen?"), WG("die Fremdatome", "Die Fremdatome sitzen fest im Gitter. Können sie wandern?")], hint: "p steht für positiv. Was entsteht dort, wo ein Elektron fehlt?", erklaerung: "Im p-Halbleiter fehlen Elektronen. Die Löcher wandern und tragen hauptsächlich den Strom." },
  { frage: "Welche Ladungsträger tragen in einem n-Halbleiter hauptsächlich den Strom?", richtig: "freie Elektronen", falsch: [WG("Löcher", "Das gilt für den p-Halbleiter. Was bringen Fremdatome mit 5 Außenelektronen mit?"), WG("die Atomrümpfe", "Die Atomrümpfe sitzen fest im Gitter. Können sie wandern?")], hint: "n steht für negativ. Was bringen die Fremdatome zusätzlich mit?", erklaerung: "Im n-Halbleiter bringt jedes Fremdatom ein zusätzliches Elektron mit. Diese freien Elektronen tragen hauptsächlich den Strom." },
  { frage: "Ist ein n-Halbleiter insgesamt negativ geladen?", richtig: "Nein, er ist insgesamt neutral.", falsch: [WG("Ja, er hat zu viele Elektronen.", "Jedes Phosphor-Atom bringt auch ein zusätzliches Proton im Kern mit. Wie sieht dann die Summe aus?"), WG("Nein, er ist insgesamt positiv.", "Woher sollte eine positive Gesamtladung kommen, wenn Elektronen und Protonen gleich viele sind?")], hint: "Das Fremdatom bringt ein Elektron mehr, aber auch ein Proton mehr mit.", erklaerung: "Jedes Fremdatom ist als Atom neutral. Der n-Halbleiter ist insgesamt neutral, er hat nur mehr freie Elektronen." },
  { frage: "Wie viele Fremdatome baut man beim Dotieren etwa ein?", richtig: "ein Fremdatom auf viele Millionen Atome", falsch: [WG("ein Fremdatom auf zehn Atome", "Dann wäre es fast eine neue Verbindung. Reichen nicht schon wenige?"), WG("genauso viele wie Silicium-Atome", "Dann wäre es kein Silicium mehr. Wie viele braucht man wirklich?")], hint: "Schon sehr wenige Fremdatome verändern die Leitfähigkeit stark.", erklaerung: "Beim Dotieren kommt etwa ein Fremdatom auf viele Millionen Silicium-Atome. Schon das ändert die Leitfähigkeit stark." },
  { frage: "Ein n-Halbleiter wird erwärmt. Was gilt für seinen Widerstand?", richtig: "Er sinkt.", falsch: [WG("Er steigt.", "Wärme löst zusätzliche Elektronen aus Bindungen. Gibt es dann mehr oder weniger Ladungsträger?"), WG("Er bleibt gleich.", "Wärme setzt zusätzliche Ladungsträger frei. Bleibt der Widerstand dann gleich?")], hint: "Auch im dotierten Halbleiter löst Wärme Elektronen aus Bindungen.", erklaerung: "Wärme setzt zusätzliche Elektronen und Löcher frei. Der Widerstand sinkt." },
];
const dotS3 = pool2(DOT_POOL);

const PN_POOL: Frage[] = [
  { frage: "Ein n-Gebiet und ein p-Gebiet grenzen aneinander. Was geschieht an der Grenze?", richtig: "Elektronen füllen Löcher auf.", falsch: [WG("Löcher füllen Atomrümpfe auf.", "Ein Loch ist eine fehlende Elektronenstelle. Was kann es füllen?"), WG("Die Fremdatome tauschen die Seiten.", "Die Fremdatome sitzen fest im Gitter. Was kann stattdessen wandern?")], hint: "Im n-Gebiet gibt es freie Elektronen, im p-Gebiet Löcher. Was passiert, wenn sie sich treffen?", erklaerung: "Freie Elektronen aus dem n-Gebiet wandern über die Grenze und füllen Löcher im p-Gebiet auf." },
  { frage: "Was ist die Sperrschicht?", richtig: "eine Zone fast ohne freie Ladungsträger", falsch: [WG("eine Zone mit besonders vielen Elektronen", "An der Grenze haben sich Elektronen und Löcher gegenseitig aufgefüllt. Bleiben dann viele übrig?"), WG("eine Isolierschicht aus Kunststoff", "Die Sperrschicht entsteht im Kristall selbst. Wodurch?")], hint: "Was bleibt an der Grenze übrig, nachdem Elektronen die Löcher aufgefüllt haben?", erklaerung: "An der Grenze haben sich Elektronen und Löcher aufgefüllt. Es bleibt eine Zone fast ohne freie Ladungsträger: die Sperrschicht." },
  { frage: "Welche Ladungen bleiben in der Sperrschicht zurück?", richtig: "geladene Fremdatome", falsch: [WG("besonders viele freie Elektronen", "Die freien Elektronen haben Löcher aufgefüllt. Sind sie noch frei?"), WG("besonders viele Löcher", "Die Löcher wurden aufgefüllt. Was bleibt fest im Gitter zurück?")], hint: "Was kann sich nicht bewegen, wenn Elektronen und Löcher verschwunden sind?", erklaerung: "In der Sperrschicht bleiben die geladenen Fremdatome zurück: positive im n-Gebiet, negative im p-Gebiet." },
  { frage: "Warum wird die Sperrschicht nicht immer breiter?", richtig: "Die Ladungen der Grenze stoßen Elektronen ab.", falsch: [WG("Die Elektronen werden nach einiger Zeit müde.", "Elektronen werden nicht müde. Welche Kraft hält sie zurück?"), WG("Es gibt im n-Gebiet keine Elektronen mehr.", "Im n-Gebiet sind noch sehr viele freie Elektronen. Was hält sie zurück?")], hint: "Im p-Gebiet bleiben negativ geladene Fremdatome zurück. Was bewirken sie bei weiteren Elektronen?", erklaerung: "Die negativen Fremdatome im p-Gebiet stoßen weitere Elektronen ab. Dadurch kommt die Wanderung bald zum Stillstand." },
  { frage: "Warum leitet ein pn-Übergang ohne äußere Spannung keinen Strom durch einen Stromkreis?", richtig: "Es fehlt ein Antrieb durch eine Quelle.", falsch: [WG("Die Sperrschicht ist aus einem Metall.", "Die Sperrschicht ist ein Teil des Halbleiters. Was fehlt im Stromkreis?"), WG("Er hat überhaupt keine Elektronen.", "Im n-Gebiet gibt es viele freie Elektronen. Was fehlt, damit sie dauerhaft fließen?")], hint: "Was braucht jeder Stromkreis, damit Strom fließt?", erklaerung: "Ohne Quelle gibt es keinen Antrieb für einen dauerhaften Strom." },
  { frage: "Woraus besteht eine Diode?", richtig: "aus einem n-Gebiet und einem p-Gebiet", falsch: [WG("aus zwei n-Gebieten", "Dann gäbe es keine Grenze zwischen Elektronen und Löchern. Was braucht man für eine Sperrschicht?"), WG("aus einem Metall und einem Isolator", "Eine Diode ist ein Halbleiterbauteil. Welche zwei Arten von Halbleitern gibt es?")], hint: "Eine Diode ist ein pn-Übergang.", erklaerung: "Eine Diode besteht aus einem n-dotierten und einem p-dotierten Gebiet. An der Grenze liegt die Sperrschicht." },
];
const pnS1 = pool2(PN_POOL);
type Polung = "durch" | "sperr";
const POL_SZENEN: Wahlszene<Polung>[] = [
  { s: "Der Pluspol der Batterie ist mit dem p-Gebiet verbunden, der Minuspol mit dem n-Gebiet.", r: "durch" },
  { s: "Der Pluspol der Batterie ist mit dem n-Gebiet verbunden, der Minuspol mit dem p-Gebiet.", r: "sperr" },
  { s: "Der Minuspol liegt am n-Gebiet, der Pluspol am p-Gebiet.", r: "durch" }, { s: "Der Minuspol liegt am p-Gebiet, der Pluspol am n-Gebiet.", r: "sperr" },
  { s: "Die Anode (p-Seite) einer Diode liegt am Pluspol.", r: "durch" }, { s: "Die Kathode (n-Seite) einer Diode liegt am Pluspol.", r: "sperr" },
  { s: "Eine Diode wird so angeschlossen, dass Elektronen vom Minuspol in das n-Gebiet strömen.", r: "durch" },
  { s: "Eine Diode wird so angeschlossen, dass der Pluspol Elektronen aus dem n-Gebiet abzieht.", r: "sperr" },
];
const pnS2 = zweiSzenen(POL_SZENEN, (rng, sz) => {
  const texte: Record<string, string> = { durch: "Die Sperrschicht wird abgebaut, Strom fließt.", sperr: "Die Sperrschicht wird breiter, kaum Strom fließt.", gleich: "Die Sperrschicht bleibt gleich, Strom fließt." };
  const gruende: Record<string, string> = {
    durch: "Liegt der Pluspol am p-Gebiet? Dann werden Elektronen in die Sperrschicht geschoben.",
    sperr: "Liegt der Pluspol am n-Gebiet? Dann werden Elektronen und Löcher von der Grenze weggezogen.",
    gleich: "Die äußere Spannung schiebt die Ladungsträger. Kann die Sperrschicht dann gleich bleiben?",
  };
  return {
    intro: [T(sz.s)],
    steps: [schritt("Was geschieht an der Sperrschicht?", [wahl(rng, texte[sz.r]!, Object.keys(texte).filter((k) => k !== sz.r).map((k) => WG(texte[k]!, gruende[k]!)))],
      "Merke dir: Plus an p, Minus an n ist die Durchlassrichtung.", sz.r === "durch" ? "Durchlassrichtung: Die Quelle schiebt Elektronen und Löcher in die Sperrschicht. Sie wird abgebaut, Strom fließt." : "Sperrrichtung: Die Quelle zieht Elektronen und Löcher von der Grenze weg. Die Sperrschicht wird breiter, es fließt fast kein Strom.")],
    context: `pn 2 ${sz.s}`,
  };
}, "pn 2");
const ENERGIE_POOL: Frage[] = [
  { frage: "In einer LED fällt ein Elektron an der Grenzschicht in ein Loch. Was geschieht mit seiner Energie?", richtig: "Sie wird als Licht abgegeben.", falsch: [WG("Sie wird vom Elektron aufgenommen.", "Das Elektron fällt auf eine niedrigere Energiestufe. Nimmt es dabei Energie auf oder gibt es sie ab?"), WG("Sie wird in chemische Energie umgewandelt.", "In der LED reagiert nichts chemisch. In welcher Form wird die Energie frei?")], hint: "Das Elektron fällt auf eine niedrigere Energiestufe. Wohin geht die Differenz?", erklaerung: "Beim Fall in das Loch gibt das Elektron Energie ab. In der LED wird sie als Licht abgegeben." },
  { frage: "In einer Solarzelle trifft Licht auf die Grenzschicht. Was geschieht mit einem Elektron?", richtig: "Es wird auf eine höhere Energiestufe gehoben.", falsch: [WG("Es fällt auf eine niedrigere Energiestufe.", "Das Licht bringt Energie. Steigt oder fällt das Elektron dann?"), WG("Es bleibt auf seiner Energiestufe.", "Das Licht gibt Energie an das Elektron ab. Kann es dann gleich bleiben?")], hint: "Das Licht bringt Energie mit.", erklaerung: "Das Licht gibt Energie an das Elektron ab und hebt es auf eine höhere Energiestufe. Es wird frei, zurück bleibt ein Loch." },
  { frage: "Warum braucht eine Diode eine Mindestspannung, bevor Strom fließt?", richtig: "Die Elektronen müssen eine Energiestufe überwinden.", falsch: [WG("Die Diode muss erst warm werden.", "Auch eine kalte Diode leitet ab der Schwellenspannung sofort. Was muss die Quelle den Elektronen geben?"), WG("Die Elektronen sind in der Diode zu schwer.", "Die Masse der Elektronen spielt hier keine Rolle. Welche Energie brauchen sie?")], hint: "Die Spannung gibt an, wie viel Energie jedes Elektron von der Quelle bekommt.", erklaerung: "Am pn-Übergang müssen die Elektronen eine Energiestufe überwinden. Erst ab der Schwellenspannung bekommen sie genug Energie dafür." },
  { frage: "Eine LED hat eine größere Energiestufe als eine andere. Was gilt für ihr Licht?", richtig: "Es ist blauer.", falsch: [WG("Es ist röter.", "Rotes Licht trägt wenig Energie je Lichtteilchen. Passt das zu einer größeren Stufe?"), WG("Es hat dieselbe Farbe.", "Die Farbe hängt von der Energie ab, die beim Fall frei wird. Ist die gleich?")], hint: "Blaues Licht trägt mehr Energie als rotes.", erklaerung: "Eine größere Energiestufe gibt mehr Energie je Lichtteilchen frei. Das Licht ist blauer." },
  { frage: "Was unterscheidet die Solarzelle von der LED energetisch?", richtig: "Der Vorgang läuft umgekehrt ab.", falsch: [WG("Beide wandeln Licht in elektrische Energie um.", "Was macht eine LED, wenn Strom durch sie fließt?"), WG("Beide wandeln elektrische Energie in Licht um.", "Was macht eine Solarzelle, wenn Licht auf sie fällt?")], hint: "Was geht in die LED hinein, was kommt heraus? Und bei der Solarzelle?", erklaerung: "LED: elektrische Energie wird zu Licht. Solarzelle: Licht wird zu elektrischer Energie. Der Vorgang läuft umgekehrt ab." },
  { frage: "Woher kommt die Energie, die ein Elektron in der LED als Licht abgibt?", richtig: "von der Spannungsquelle", falsch: [WG("aus dem Kern der Atome", "Im Kern ändert sich nichts. Wer hebt das Elektron auf die höhere Stufe?"), WG("aus der Umgebungswärme", "Die LED leuchtet auch in einem kalten Raum. Was treibt die Elektronen an?")], hint: "Ohne Batterie leuchtet die LED nicht.", erklaerung: "Die Quelle gibt den Elektronen Energie. An der Grenzschicht geben sie diese Energie als Licht ab." },
];
const pnS3 = pool2(ENERGIE_POOL);

const TECHNIK_BAUTEIL = [
  { links: "Leuchtdiode", rechts: "Anzeigelampe am Fernseher" }, { links: "Solarzelle", rechts: "Taschenrechner ohne Batterie" },
  { links: "Diode", rechts: "Gleichrichter im Netzteil" }, { links: "NTC-Widerstand", rechts: "Fieberthermometer" },
  { links: "LDR", rechts: "Dämmerungsschalter der Straßenlampe" }, { links: "Computerchip", rechts: "Rechnen im Handy" },
  { links: "Infrarot-LED", rechts: "Fernbedienung" },
];
const technikS1 = paarAufgabe(TECHNIK_BAUTEIL, "Welches Halbleiterbauteil steckt in welcher Anwendung?", "Was tut das Bauteil: Licht abgeben, Licht aufnehmen, Temperatur messen, Strom nur in eine Richtung lassen?", "Halbleiter stecken in fast jedem elektrischen Gerät.", "technik 1");
const TECHNIK_EIGENSCHAFT = [
  { links: "lässt Strom nur in eine Richtung durch", rechts: "macht im Ladegerät aus Wechselspannung Gleichspannung" },
  { links: "gibt Licht ab, wenn Strom fließt", rechts: "leuchtet in der Fußgängerampel" },
  { links: "liefert eine Spannung, wenn Licht darauf fällt", rechts: "versorgt einen Parkscheinautomaten" },
  { links: "Widerstand sinkt bei Wärme", rechts: "meldet der Heizung die Raumtemperatur" },
  { links: "Widerstand sinkt bei Licht", rechts: "schaltet die Gartenleuchte bei Dunkelheit ein" },
  { links: "gibt unsichtbares Infrarotlicht ab", rechts: "sendet Signale an den Fernseher" },
  { links: "Widerstand steigt bei Kälte stark an", rechts: "warnt im Auto vor Glatteis" },
  { links: "wandelt Licht in ein elektrisches Signal um", rechts: "erkennt in der Lichtschranke eine Unterbrechung" },
];
const technikS2 = paarAufgabe(TECHNIK_EIGENSCHAFT, "Welche Eigenschaft wird in welcher Anwendung genutzt?", "Was muss das Bauteil in der Anwendung leisten?", "Jede Anwendung nutzt eine besondere Eigenschaft des Halbleiters.", "technik 2");
const TECHNIK_ABWAEGEN: Karte[] = [
  K("LEDs halten viele Jahre.", 0, "Ist eine lange Lebensdauer gut oder schlecht?"), K("Chips sind winzig und passen in ein Handy.", 0, "Ist das ein Gewinn oder eine Schwierigkeit?"),
  K("Halbleiter haben keine beweglichen Teile, die verschleißen.", 0, "Was bedeutet kein Verschleiß für die Haltbarkeit?"), K("LEDs wandeln viel der elektrischen Energie in Licht um.", 0, "Ist das sparsam oder verschwenderisch?"),
  K("Die Herstellung braucht Reinräume und viel Energie.", 1, "Ist ein hoher Aufwand bei der Herstellung gut?"), K("Für manche Bauteile braucht man seltene Rohstoffe wie Gallium.", 1, "Sind seltene Rohstoffe leicht zu beschaffen?"),
  K("Alte Geräte mit Chips lassen sich schwer recyceln.", 1, "Ist schwieriges Recycling ein Vorteil?"), K("Halbleiter werden bei Überhitzung schnell zerstört.", 1, "Ist Empfindlichkeit gegen Hitze ein Vorteil?"),
];
const technikS3 = korbAufgabe(["Vorteil", "Nachteil"], TECHNIK_ABWAEGEN, 6, "Ist die Aussage ein Vorteil oder ein Nachteil der Halbleitertechnik?",
  "Hilft die Eigenschaft im Alltag, oder macht sie Schwierigkeiten?", "Halbleiter sind klein, sparsam und langlebig. Ihre Herstellung ist aber aufwendig, braucht seltene Rohstoffe, und das Recycling ist schwierig.", "technik 3");

// ---------------------------------------------------------------------------
// 2.3 Leuchtdioden und andere Dioden

const fLED = () => F("R = (U_0 − U_L) / I", "(U_0 - U_L)/I", ["R", "U_0", "U_L", "I"], [
  { gleichung: "R = U_0 / I", grund: "Am Vorwiderstand liegt nicht die ganze Spannung der Quelle. Welcher Teil liegt an der LED?" },
  { gleichung: "R = (U_0 + U_L) / I", grund: "Die Spannung der Quelle teilt sich auf LED und Widerstand auf. Darf man die LED-Spannung dann addieren?" },
], undefined, "Am Vorwiderstand liegt die Spannung, die die LED nicht braucht.");

/** Bauteil eines Zweigs: flip = Diode in Gegenrichtung (Anode unten) */
interface Glied { art: "diode" | "lampe" | "led"; name?: string; flip?: boolean }
const D = (flip = false): Glied => ({ art: "diode", flip });
const L = (name: string): Glied => ({ art: "lampe", name });
/** Parallelschaltung aus Zweigen mit ein oder zwei Gliedern; umgepolt = Pluspol unten */
function diodenAufbau(zweige: Glied[][], umgepolt = false): SchaltAufbau {
  const fest: SchaltFest[] = [umgepolt ? { art: "quelle", name: "B", wert: 6, x: 0, y: 5, dreh: 270 } : { art: "quelle", name: "B", wert: 6, x: 0, y: 3, dreh: 90 }];
  const drahte: SchaltDraht[] = [];
  const qOben = umgepolt ? 1 : 0, qUnten = umgepolt ? 0 : 1;
  fest.push({ art: "knoten", x: 0, y: 0, dreh: 0 });
  drahte.push([0, qOben, 1, 0]);
  let oben: [number, number] = [1, 0], unten: [number, number] = [0, qUnten];
  let dn = 0;
  const setze = (g: Glied, x: number, y: number): { i: number; hoch: number; tief: number } => {
    const i = fest.length;
    const name = g.art === "diode" ? `D_${++dn}` : g.name;
    if (g.flip) fest.push({ art: g.art, x, y: y + 2, dreh: 270, ...(name ? { name } : {}) });
    else fest.push({ art: g.art, x, y, dreh: 90, ...(name ? { name } : {}) });
    return { i, hoch: g.flip ? 1 : 0, tief: g.flip ? 0 : 1 };
  };
  zweige.forEach((z, k) => {
    const x = 3 * (k + 1);
    let a: { i: number; hoch: number; tief: number }, b: { i: number; hoch: number; tief: number };
    if (z.length === 2) { a = setze(z[0]!, x, 0); b = setze(z[1]!, x, 3); drahte.push([a.i, a.tief, b.i, b.hoch]); }
    else { const kn = fest.length; fest.push({ art: "knoten", x, y: 0, dreh: 0 }); a = { i: kn, hoch: 0, tief: 0 }; b = setze(z[0]!, x, 3); drahte.push([kn, 0, b.i, b.hoch]); }
    drahte.push([oben[0], oben[1], a.i, a.hoch]);
    drahte.push([unten[0], unten[1], b.i, b.tief]);
    oben = [a.i, a.hoch]; unten = [b.i, b.tief];
  });
  return { breite: 3 * zweige.length + 1, hoehe: 6, fest, drahte };
}
const liste = (xs: string[]) => (xs.length === 0 ? "keine Lampe" : xs.length === 1 ? xs[0]! : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);
const lesenSchritt = (a: SchaltAufbau, text: string, hint: string): ReturnType<typeof schritt> => {
  const an = leuchten(a);
  return schritt(`${text} Tippe die Lampen an, die leuchten.`, [lesenC(a)], hint,
    `Es leuchtet ${an.length ? liste(an.map((n) => n.replace("_", ""))) : "keine Lampe"}. Strom fließt nur durch Zweige, in denen jede Diode in Durchlassrichtung liegt (Dreieck zeigt zum Minuspol).`);
};
const DIODE_HINT = "Das Dreieck im Diodensymbol zeigt in die technische Stromrichtung. Zeigt es vom Pluspol zum Minuspol, ist die Diode in Durchlassrichtung.";
const diodeS1: Werk = (rng) => {
  for (;;) {
    const a = diodenAufbau([[D(rng() < 0.5), L("L_1")]], rng() < 0.5);
    const b = diodenAufbau([[D(rng() < 0.5), L("L_1")], [D(rng() < 0.5), L("L_2")]], rng() < 0.5);
    if (leuchten(b).length === 0) continue;
    const key = (x: SchaltAufbau) => x.fest!.map((f) => `${f.art[0]}${f.dreh}`).join("");
    return { intro: [], steps: [lesenSchritt(a, "Eine Diode und eine Lampe liegen in Reihe.", DIODE_HINT), lesenSchritt(b, "Zwei Zweige mit je einer Diode und einer Lampe liegen parallel.", DIODE_HINT)], context: `diode 1 ${key(a)} ${key(b)}` };
  }
};
const zufallsZweig = (rng: Rng, name: string): Glied[] => pick(rng, [[D(false), L(name)], [D(true), L(name)], [L(name)], [D(false), L(name)], [D(true), L(name)]]);
const diodeS2: Werk = (rng) => {
  for (;;) {
    const z = [zufallsZweig(rng, "L_1"), zufallsZweig(rng, "L_2"), zufallsZweig(rng, "L_3")];
    const a = diodenAufbau(z, rng() < 0.5);
    const n = leuchten(a).length;
    if (n === 0 || n === 3 || z.every((x) => x.length === 1)) continue;
    const z2 = [zufallsZweig(rng, "L_1"), zufallsZweig(rng, "L_2"), zufallsZweig(rng, "L_3")];
    const b = diodenAufbau(z2, rng() < 0.5);
    const n2 = leuchten(b).length;
    if (n2 === 0 || n2 === 3) continue;
    const key = (x: SchaltAufbau) => x.fest!.map((f) => `${f.art[0]}${f.dreh}`).join("");
    if (key(a) === key(b)) continue;
    return { intro: [], steps: [lesenSchritt(a, "Drei Zweige liegen parallel an der Batterie.", DIODE_HINT), lesenSchritt(b, "Drei andere Zweige liegen parallel an der Batterie.", DIODE_HINT)], context: `diode 2 ${key(a)} ${key(b)}` };
  }
};
/** Polaritätsprüfer: Zweige so gemischt, dass bei beiden Polungen etwas leuchtet; zweiter Schritt nach dem Umpolen */
const diodeS3: Werk = (rng) => {
  for (;;) {
    const z: Glied[][] = shuffleZweige(rng, [[D(false), L("L_1")], [D(true), L("L_2")], pick(rng, [[L("L_3")], [D(false), L("L_3")], [D(true), L("L_3")]])]);
    const pol = rng() < 0.5;
    const a = diodenAufbau(z, pol), b = diodenAufbau(z, !pol);
    const la = leuchten(a), lb = leuchten(b);
    if (!la.length || !lb.length) continue;
    const key = a.fest!.map((f) => `${f.art[0]}${f.dreh}`).join("");
    return {
      intro: [T("Mit dieser Schaltung soll man erkennen, wie die Batterie gepolt ist.")],
      steps: [
        lesenSchritt(a, "So ist die Batterie angeschlossen.", DIODE_HINT),
        lesenSchritt(b, "Jetzt wird die Batterie umgepolt.", "Nach dem Umpolen zeigt jede Diode in die andere Richtung, bezogen auf Plus und Minus. Welche Zweige sind jetzt in Durchlassrichtung?"),
        schritt("Warum kann man mit der Schaltung die Polung erkennen?", [wahl(rng, "Bei jeder Polung leuchten andere Lampen.", [
          WG("Bei jeder Polung leuchten dieselben Lampen.", "Vergleiche deine beiden Antworten. Leuchten wirklich dieselben Lampen?"),
          WG("Die Lampen leuchten bei Wechselspannung heller.", "Hier liegt eine Batterie an. Woran erkennt man die Polung?"),
        ])], "Vergleiche, welche Lampen vor und nach dem Umpolen leuchten.", `Vorher leuchtet ${liste(la.map((n) => n.replace("_", "")))}, nachher ${liste(lb.map((n) => n.replace("_", "")))}. Die Lampen zeigen die Polung an.`),
      ],
      context: `diode 3 ${key} ${pol}`,
    };
  }
};
function shuffleZweige(rng: Rng, z: Glied[][]): Glied[][] {
  const neu = sample(rng, z, z.length);
  return neu.map((zw, i) => zw.map((g) => (g.art === "lampe" ? { ...g, name: `L_${i + 1}` } : g)));
}

/** Diodenkennlinie: I = k · s · ln(1 + exp((U − U_S)/s)) mit s = 0,05 V (Knick bei U_S, darüber Gerade) */
const DIODEN = [
  { n: "eine Silicium-Diode", dat: "einer Silicium-Diode", us: 0.7, umax: 1.5, xs: 0.25 }, { n: "eine rote LED", dat: "einer roten LED", us: 1.8, umax: 3, xs: 0.5 },
  { n: "eine gelbe LED", dat: "einer gelben LED", us: 2.0, umax: 3, xs: 0.5 }, { n: "eine grüne LED", dat: "einer grünen LED", us: 2.2, umax: 3.5, xs: 0.5 },
  { n: "eine blaue LED", dat: "einer blauen LED", us: 2.8, umax: 4, xs: 0.5 }, { n: "eine Germanium-Diode", dat: "einer Germanium-Diode", us: 0.3, umax: 1.25, xs: 0.25 },
] as const;
const kennlinie = (d: (typeof DIODEN)[number], k: number, extra: Partial<Extract<Content, { t: "coord" }>> = {}): Content =>
  ({ t: "coord", xMin: 0, xMax: d.umax, xStep: d.xs, yMin: 0, yMax: 40, yStep: 5, xLabel: "U in V", yLabel: "¤I¤ in mA", grid: true,
    graphs: [{ fn: `${r3(k * 0.05)}*ln(1+exp((x-${d.us})/0.05))`, domain: [0, d.umax] }], ...extra }) as Content;
const steilheit = (d: (typeof DIODEN)[number]) => 40 / ((d.umax - d.us) * 1.05);
const kennS1: Werk = (rng) => {
  const d = pick(rng, DIODEN);
  const k = steilheit(d) * pick(rng, [0.7, 0.85, 1]);
  const us = sample(rng, [0.3, 0.45, 0.6, 0.75].map((f) => r2(d.us + f * (d.umax - d.us))), 2).sort((a, b) => a - b);
  const steps = us.map((u, i) => {
    const iw = r2(k * (u - d.us));
    return schritt(`Lies ab: Welcher Strom fließt bei ${deutsch(u)} V?`, [...(i === 0 ? [kennlinie(d, k)] : []), zahlFeld(iw, "mA", { label: `$I(${deutsch(u)}\\,\\mathrm{V}) =$`.replace(",", "{,}"), tolerance: 2.5 })],
      "Gehe auf der Spannungsachse zum Wert, senkrecht hoch bis zur Kurve, dann waagerecht zur Stromachse.", `Bei ${deutsch(u)} V zeigt die Kennlinie etwa ${deutsch(Math.round(iw))} mA.`);
  });
  return { intro: [T(`Die Kennlinie zeigt, wie der Strom durch ${d.n} von der Spannung abhängt.`)], steps, context: `kenn 1 ${d.n} ${r3(k)} ${us.join(",")}` };
};
const kennS2: Werk = (rng) => {
  const [d1, d2] = sample(rng, DIODEN, 2) as [(typeof DIODEN)[number], (typeof DIODEN)[number]];
  const steps = [d1, d2].map((d, i) => {
    const k = steilheit(d) * pick(rng, [0.8, 1]);
    return schritt(`${i === 0 ? "Die Kennlinie gehört zu" : "Diese Kennlinie gehört zu"} ${d.dat}. Bestimme die Schwellenspannung.`, [kennlinie(d, k), zahlFeld(d.us, "V", { label: "$U_S =$", tolerance: d.xs / 2 - 0.05, fehler: [{ wert: d.umax, frage: "Das ist das Ende der Achse. Ab welcher Spannung beginnt der Strom deutlich zu steigen?" }] })],
      "Verlängere den geraden, steilen Teil der Kurve nach unten bis zur Spannungsachse.", `Der steile Teil trifft die Spannungsachse bei etwa ${deutsch(d.us)} V. Unterhalb davon fließt fast kein Strom.`);
  });
  return { intro: [], steps, context: `kenn 2 ${d1.n}|${d2.n}` };
};
const kennS3: Werk = (rng) => {
  const d = pick(rng, DIODEN);
  const k = steilheit(d) * pick(rng, [0.8, 0.9, 1]);
  const [ua, ub] = [r2(d.us + pick(rng, [0.2, 0.25, 0.3]) * (d.umax - d.us)), r2(d.us + pick(rng, [0.7, 0.75, 0.8]) * (d.umax - d.us))];
  const ia = Math.round(k * (ua - d.us) * 10) / 10, ib = Math.round(k * (ub - d.us) * 10) / 10;
  const ra = r3(ua / (ia / 1000)), rb = r3(ub / (ib / 1000));
  return {
    intro: [T(`Die Kennlinie gehört zu ${d.dat}. Im Punkt A fließen bei ${deutsch(ua)} V ${deutsch(ia)} mA, im Punkt B bei ${deutsch(ub)} V ${deutsch(ib)} mA.`),
      kennlinie(d, k, { points: [{ at: [ua, ia], label: "A", place: "nw" }, { at: [ub, ib], label: "B", place: "nw" }] })],
    steps: [
      schritt("Berechne den Widerstand der Diode in A und in B.", [zahlFeld(ra, "Ω", { label: "$R_A =$", relTolerance: 0.03, fehler: [{ wert: r3(ua / ia), frage: "Hast du den Strom in Ampere umgerechnet?" }] }), zahlFeld(rb, "Ω", { label: "$R_B =$", relTolerance: 0.03, fehler: [{ wert: r3(ub / ib), frage: "Hast du den Strom in Ampere umgerechnet?" }] })],
        "R = U : I, den Strom in Ampere.", `R_A = ${deutsch(ua)} V : ${deutsch(ia / 1000)} A ≈ ${deutsch(ra)} Ω\nR_B = ${deutsch(ub)} V : ${deutsch(ib / 1000)} A ≈ ${deutsch(rb)} Ω`),
      schritt("Ist die Diode ein ohmscher Widerstand?", [wahl(rng, "Nein, R ändert sich mit U.", [
        WG("Ja, ihr Widerstand ist an jeder Stelle gleich.", "Vergleiche R_A und R_B. Sind sie gleich?"),
        WG("Ja, denn der Strom steigt mit der Spannung an.", "Bei einem ohmschen Widerstand wäre die Kennlinie eine Ursprungsgerade. Ist sie das hier?"),
      ])], "Ohmsch heißt: R bleibt gleich, die Kennlinie ist eine Ursprungsgerade.", `R_A ≈ ${deutsch(ra)} Ω und R_B ≈ ${deutsch(rb)} Ω sind verschieden. Die Kennlinie ist keine Ursprungsgerade, die Diode ist kein ohmscher Widerstand.`),
    ],
    context: `kenn 3 ${d.n} ${r3(k)} ${ua} ${ub}`,
  };
};

/** Messschaltung für die LED-Kennlinie bauen; danach Spannung am Vorwiderstand */
const ledMessS1: Werk = (rng) => {
  const u0 = pick(rng, [5, 6, 9, 12]);
  const ul = pick(rng, [1.8, 2.0, 2.1, 2.2, 2.9, 3.1]);
  const iMa = pick(rng, [5, 10, 15, 20]);
  const leiste = [{ art: "quelle" as const, name: "B", wert: u0 }, { art: "widerstand" as const, name: "R_V", wert: 330 }, { art: "strommesser" as const, name: "A" }, { art: "led" as const, name: "LED" }, { art: "spannungsmesser" as const, name: "V" }];
  return {
    intro: [T(`Für die Kennlinie einer LED sollen Strom und Spannung an der LED gemessen werden. Ein Vorwiderstand schützt die LED.`)],
    steps: [
      schritt("Baue die Messschaltung.", [bauenC({
        gap: "schaltplan", modus: "bauen", aufbau: { breite: 11, hoehe: 3 }, leiste,
        struktur: [{ art: "reihe", a: "R_V", b: "LED" }, { art: "reihe", a: "A", b: "LED" }, { art: "parallel", a: "V", b: "LED" }], szenarien: [{ leuchtet: ["LED"] }],
        loesung: { teile: [{ x: 0, y: 0, dreh: 90 }, { x: 1, y: 0, dreh: 0 }, { x: 4, y: 0, dreh: 0 }, { x: 7, y: 0, dreh: 90 }, { x: 9, y: 0, dreh: 90 }], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 3, 0], [3, 1, 0, 1], [4, 0, 3, 0], [4, 1, 3, 1]] },
      })], "Der Strom durch die LED soll durch den Strommesser fließen. Die Spannung misst man direkt an den Anschlüssen der LED.", "Vorwiderstand, Strommesser und LED liegen in Reihe, der Spannungsmesser liegt parallel zur LED."),
      schritt(`Die Quelle liefert ${u0} V. Der Spannungsmesser zeigt ${deutsch(ul)} V, der Strommesser ${iMa} mA. Welche Spannung liegt am Vorwiderstand?`, [zahlFeld(r2(u0 - ul), "V", { label: "$U_R =$", tolerance: 0.01, fehler: [{ wert: r2(u0 + ul), frage: "Die Spannung der Quelle teilt sich in der Reihenschaltung auf. Darf man dann addieren?" }, { wert: ul, frage: "Das ist die Spannung an der LED. Welcher Rest bleibt für den Widerstand?" }] })],
        "In der Reihenschaltung teilt sich die Spannung der Quelle auf.", `U_R = ${u0} V − ${deutsch(ul)} V = ${deutsch(r2(u0 - ul))} V`),
    ],
    context: `ledmess 1 ${u0} ${ul} ${iMa}`,
  };
};
const ledMessS2: Werk = (rng) => {
  const d = pick(rng, DIODEN.slice(1, 5));
  const k = steilheit(d) * pick(rng, [0.8, 1, 1.2]);
  const du = pick(rng, [0.2, 0.25]);
  const start = r2(d.us - 3 * du);
  const zeilen = Array.from({ length: 7 }, (_, i) => r2(start + i * du)).map((u) => [u, Math.max(0, r2(k * 0.05 * Math.log(1 + Math.exp((u - d.us) / 0.05))))] as const);
  const ab = zeilen.find(([, i]) => i > 1)!;
  return {
    intro: [T(`Für ${d.n} wurden diese Werte gemessen.`), tab(["U in V", ...zeilen.map(([u]) => deutsch(u))], [["¤I¤ in mA", ...zeilen.map(([, i]) => deutsch(r2(i), 2))]])],
    steps: [
      schritt("Ab welcher gemessenen Spannung fließt mehr als 1 mA?", [zahlFeld(ab[0], "V", { label: "$U =$", tolerance: 0.01 })], "Gehe die Messwerte von links nach rechts durch.", `Erst bei ${deutsch(ab[0])} V fließen mehr als 1 mA.`),
      schritt("Wie verläuft die Kennlinie, wenn du die Punkte einträgst?", [wahl(rng, "Erst bleibt sie fast bei 0 mA, dann steigt sie steil an.", [
        WG("Sie steigt von 0 V an gleichmäßig wie eine Gerade.", "Schau dir die ersten Messwerte an. Fließt dort schon ein Strom, der gleichmäßig wächst?"),
        WG("Erst steigt sie steil an, dann wird sie immer flacher.", "Wo ändert sich der Strom am stärksten: bei kleinen oder bei großen Spannungen?"),
      ])], "Wie groß sind die Ströme bei den kleinen Spannungen, wie groß bei den großen?", "Unterhalb der Schwellenspannung fließt fast kein Strom. Darüber steigt der Strom steil an."),
    ],
    context: `ledmess 2 ${d.n} ${r3(k)} ${du}`,
  };
};
const FARBEN = [
  { f: "rot", u: [1.7, 1.8, 1.9] }, { f: "gelb", u: [2.0, 2.1] }, { f: "grün", u: [2.2, 2.3, 2.4] }, { f: "blau", u: [2.8, 2.9, 3.0, 3.1] },
] as const;
const ledMessS3: Werk = (rng) => {
  const gewaehlt = sample(rng, FARBEN, 3);
  const namen = sample(rng, ["A", "B", "C"], 3);
  const leds = gewaehlt.map((f, i) => ({ name: `LED ${namen[i]}`, farbe: f.f, u: pick(rng, f.u) })).sort((a, b) => a.name.localeCompare(b.name));
  const paare = leds.map((l) => ({ links: `${l.name}: Schwellenspannung ${deutsch(l.u)} V`, rechts: `leuchtet ${l.farbe}` }));
  const hoch = [...leds].sort((a, b) => b.u - a.u)[0]!;
  return {
    intro: [T("Drei LEDs in verschiedenen Farben wurden vermessen. Je größer die Energie, die ein Elektron beim Übergang abgibt, desto blauer ist das Licht.")],
    steps: [
      schritt("Ordne jeder LED ihre Farbe zu.", [zuordnen(rng, paare)], "Die Schwellenspannung gibt an, wie viel Energie jedes Elektron bekommt. Welche Farbe gehört zur größten Energie?", paare.map((p) => `${p.links} → ${p.rechts}`).join("\n")),
      schritt(`Warum hat die ${hoch.farbe}e LED die größte Schwellenspannung?`, [wahl(rng, "Ihre Elektronen geben mehr Energie ab.", [
        WG("Ihre Elektronen geben weniger Energie ab.", "Eine größere Spannung bedeutet mehr Energie je Elektron. Wohin geht diese Energie?"),
        WG("Sie hat einen größeren Vorwiderstand.", "Gemessen wird die Spannung direkt an der LED. Was sagt sie über die Energie je Elektron?"),
      ])], "Die Spannung ist ein Maß für die Energie je Elektron.", "Je größer die Schwellenspannung, desto mehr Energie bekommt jedes Elektron und gibt sie als Licht ab. Mehr Energie heißt blaueres Licht."),
    ],
    context: `ledmess 3 ${leds.map((l) => `${l.name}${l.farbe}${l.u}`).join("|")}`,
  };
};

const LED_DATEN = [
  { farbe: "rote", ul: 1.8 }, { farbe: "gelbe", ul: 2.0 }, { farbe: "grüne", ul: 2.2 }, { farbe: "blaue", ul: 3.0 }, { farbe: "weiße", ul: 3.2 },
] as const;
const vorS1: Werk = (rng) => {
  const l = pick(rng, LED_DATEN);
  const u0 = pick(rng, [5, 6, 9, 12]);
  const i = pick(rng, [10, 15, 20, 25]);
  return rechne({
    kontext: `vor 1 ${l.farbe} ${u0} ${i}`,
    aufgabe: `Eine ${l.farbe} LED braucht ${deutsch(l.ul)} V und ${i} mA. Sie soll an ${u0} V betrieben werden. Wie groß muss der Vorwiderstand sein?`,
    gegeben: [G("U_0", "Spannung der Quelle", u0, "V"), G("U_L", "Spannung an der LED", l.ul, "V"), G("I", "Strom", i, "mA")],
    gesucht: ["R", "Vorwiderstand", "Ω"], formel: fLED(), antwort: "Der Vorwiderstand muss {wert} haben.",
    tipp: "Welche Spannung bleibt für den Widerstand übrig, wenn die LED ihren Teil bekommt?",
  }, 1, rng);
};
const vorS2: Werk = (rng) => {
  const d = pick(rng, DIODEN.slice(1, 5));
  const k = steilheit(d);
  const i = pick(rng, [10, 15, 20, 25, 30]);
  const ul = r2(d.us + i / k);
  const u0 = pick(rng, [5, 6, 9]);
  const r = rechne({
    kontext: `vor 2 ${d.n} ${i} ${u0}`,
    aufgabe: `Die LED soll mit ${i} mA an ${u0} V betrieben werden. Die Spannung an der LED liest du aus der Kennlinie ab: ${deutsch(ul)} V. Wie groß muss der Vorwiderstand sein?`,
    gegeben: [G("U_0", "Spannung der Quelle", u0, "V"), G("U_L", "Spannung an der LED", ul, "V"), G("I", "Strom", i, "mA")],
    gesucht: ["R", "Vorwiderstand", "Ω"], formel: fLED(), antwort: "Der Vorwiderstand muss {wert} haben.", zusammen: true,
  }, 2, rng);
  const lese = schritt(`Lies aus der Kennlinie ab: Welche Spannung liegt bei ${i} mA an der LED?`, [kennlinie(d, k), zahlFeld(ul, "V", { label: "$U_L =$", tolerance: d.xs / 2 - 0.05 })],
    "Gehe auf der Stromachse zum Wert, waagerecht bis zur Kurve, dann senkrecht hinunter zur Spannungsachse.", `Bei ${i} mA zeigt die Kennlinie etwa ${deutsch(ul)} V.`);
  return { intro: [T(`Die Kennlinie gehört zu ${d.dat}.`)], steps: [lese, ...r.steps.map((s, j) => (j === 0 ? { ...s, instruction: `${(r.intro ?? []).map((c) => (c.t === "text" ? c.parts.join(" ") : "")).join(" ")} ${s.instruction}`.trim() } : s))], context: r.context };
};
const vorS3: Werk = (rng) => {
  const l = pick(rng, LED_DATEN);
  const n = pick(rng, l.ul > 2.5 ? [2, 3] : [2, 3, 4]);
  const u0 = pick(rng, [9, 12].filter((u) => u - n * l.ul >= 1.5));
  const i = pick(rng, [10, 15, 20]);
  const ug = r2(n * l.ul);
  const r = rechne({
    kontext: `vor 3 ${l.farbe} ${n} ${u0} ${i}`,
    aufgabe: `Die ${n} LEDs liegen zusammen mit einem Vorwiderstand in Reihe an ${u0} V und sollen mit ${i} mA leuchten. Wie groß muss der Vorwiderstand sein?`,
    gegeben: [G("U_0", "Spannung der Quelle", u0, "V"), G("U_L", "Spannung an allen LEDs", ug, "V"), G("I", "Strom", i, "mA")],
    gesucht: ["R", "Vorwiderstand", "Ω"], formel: fLED(), antwort: "Der Vorwiderstand muss {wert} haben.", zusammen: true,
  }, 3, rng);
  const eins = schritt(`In einer Lichterkette liegen ${n} gleiche ${l.farbe} LEDs mit je ${deutsch(l.ul)} V in Reihe. Welche Spannung brauchen alle LEDs zusammen?`, [zahlFeld(ug, "V", { label: "$U_L =$", tolerance: 0.01, fehler: [{ wert: l.ul, frage: "Das ist die Spannung an einer LED. Wie teilt sich die Spannung in einer Reihenschaltung auf?" }] })],
    "In einer Reihenschaltung addieren sich die Spannungen.", `U_L = ${n} · ${deutsch(l.ul)} V = ${deutsch(ug)} V`);
  return { intro: [], steps: [eins, ...r.steps.map((s, j) => (j === 0 ? { ...s, instruction: `${(r.intro ?? []).map((c) => (c.t === "text" ? c.parts.join(" ") : "")).join(" ")} ${s.instruction}`.trim() } : s))], context: r.context };
};

type Wandel = "led" | "gluehen" | "solar" | "ir";
const WANDEL_TEXT: Record<Wandel, string> = {
  led: "elektrische Energie → vor allem Licht, etwas thermische Energie",
  gluehen: "elektrische Energie → vor allem thermische Energie, wenig Licht",
  solar: "Strahlungsenergie des Lichts → elektrische Energie",
  ir: "elektrische Energie → vor allem unsichtbare Infrarotstrahlung",
};
const WANDEL_SZENEN: Wahlszene<Wandel>[] = [
  { s: "Eine LED-Taschenlampe ist eingeschaltet.", r: "led" }, { s: "Die LED-Lampe an der Zimmerdecke leuchtet.", r: "led" },
  { s: "Eine alte Glühlampe leuchtet in der Nachttischlampe.", r: "gluehen" }, { s: "Ein Glühfaden in einer Lampe glüht hell.", r: "gluehen" },
  { s: "Die Solarzelle eines Taschenrechners liegt im Licht.", r: "solar" }, { s: "Eine Solarzelle auf dem Gartenhaus lädt am Mittag einen Akku.", r: "solar" },
  { s: "Die Leuchtdiode vorn an einer Fernbedienung sendet ein Signal.", r: "ir" }, { s: "Die LED eines Fahrradrücklichts leuchtet rot.", r: "led" },
];
const ledEnS1 = zweiSzenen(WANDEL_SZENEN, optionenSzene<Wandel>("Welche Energieumwandlung findet statt?", WANDEL_TEXT,
  { led: "Leuchtet hier eine LED, die sichtbares Licht abgibt?", gluehen: "Wird hier ein Draht so heiß, dass er glüht?", solar: "Fällt hier Licht auf ein Bauteil, das elektrische Energie liefert?", ir: "Sendet das Bauteil unsichtbares Licht aus?" },
  "Was geht in das Bauteil hinein, was kommt heraus?",
  (sz) => `${WANDEL_TEXT[sz.r]}.`), "led en 1");
const FARB_REIHE = ["Infrarot", "rot", "gelb", "grün", "blau", "ultraviolett"] as const;
const ledEnS2: Werk = (rng) => {
  const steps = [0, 1].map(() => {
    const [a, b] = sample(rng, FARB_REIHE.map((_, i) => i), 2) as [number, number];
    const fa = FARB_REIHE[a]!, fb = FARB_REIHE[b]!;
    const name = (f: string) => (f === "Infrarot" ? "die Infrarot-LED" : f === "ultraviolett" ? "die UV-LED" : `die ${f}e LED`);
    const groesser = a > b ? name(fa) : name(fb);
    const kleiner = a > b ? name(fb) : name(fa);
    return schritt(`Vergleiche ${name(fa)} und ${name(fb)}. Welche hat die größere Energiestufe und braucht deshalb die größere Spannung?`,
      [wahl(rng, groesser, [WG(kleiner, "Ordne die Farben nach der Energie: Infrarot, rot, gelb, grün, blau, ultraviolett. Welche liegt weiter hinten?"), WG("beide gleich", "Verschiedene Farben gehören zu verschiedenen Energien. Können beide gleich sein?")])],
      "Je blauer das Licht, desto mehr Energie gibt jedes Elektron ab.", `Die Energie steigt von Infrarot über rot, gelb, grün und blau bis ultraviolett. ${groesser[0]!.toUpperCase()}${groesser.slice(1)} hat die größere Energiestufe.`);
  });
  return { intro: [], steps, context: `led en 2 ${steps.map((s) => s.instruction.slice(12, 50)).join("|")}` };
};
const ledEnS3: Werk = (rng) => {
  const pl = pick(rng, [6, 8, 10]);
  const lichtL = r2(pl * pick(rng, [0.3, 0.35, 0.4]));
  const pg = pick(rng, [40, 60, 75]);
  const lichtG = r2(pg * pick(rng, [0.03, 0.04, 0.05]));
  const eL = Math.round((lichtL / pl) * 100), eG = Math.round((lichtG / pg) * 100);
  return {
    intro: [T(`Eine LED-Lampe nimmt ${pl} W elektrische Leistung auf und gibt ${deutsch(lichtL)} W als Licht ab. Eine Glühlampe nimmt ${pg} W auf und gibt ${deutsch(lichtG)} W als Licht ab.`)],
    steps: [
      schritt("Berechne die Wirkungsgrade beider Lampen.", [zahlFeld(eL, "%", { label: "$\\eta_\\mathrm{LED} =$", tolerance: 1 }), zahlFeld(eG, "%", { label: "$\\eta_\\mathrm{Glüh} =$", tolerance: 1 })],
        "η = nutzbare Leistung : aufgenommene Leistung.", `η_LED = ${deutsch(lichtL)} W : ${pl} W ≈ ${eL} %\nη_Glüh = ${deutsch(lichtG)} W : ${pg} W ≈ ${eG} %`),
      schritt("Wie viel Leistung gibt die Glühlampe als thermische Energie an die Umgebung ab?", [zahlFeld(r2(pg - lichtG), "W", { label: "$P_\\mathrm{th} =$", tolerance: 0.01, fehler: [{ wert: lichtG, frage: "Das ist die Lichtleistung. Wohin geht der Rest der aufgenommenen Leistung?" }] })],
        "Die aufgenommene Leistung geht als Licht und als thermische Energie weiter.", `P_th = ${pg} W − ${deutsch(lichtG)} W = ${deutsch(r2(pg - lichtG))} W`),
      schritt("Was zeigt der Vergleich im Energieflussdiagramm?", [wahl(rng, "Bei der LED ist der Lichtpfeil im Verhältnis breiter.", [
        WG("Bei der Glühlampe ist der Lichtpfeil im Verhältnis breiter.", "Vergleiche die Wirkungsgrade. Welche Lampe gibt einen größeren Anteil als Licht ab?"),
        WG("Beide Diagramme sehen gleich aus.", "Die Wirkungsgrade sind sehr verschieden. Können die Pfeile dann gleich breit sein?"),
      ])], "Die Breite der Pfeile zeigt den Anteil der Energie.", `Die LED gibt etwa ${eL} % als Licht ab, die Glühlampe nur etwa ${eG} %. Der Lichtpfeil der LED ist im Verhältnis viel breiter.`),
    ],
    context: `led en 3 ${pl} ${lichtL} ${pg} ${lichtG}`,
  };
};

type Kurve = "wechsel" | "einweg" | "bruecke" | "glatt";
const KURVE_FN = (k: Kurve, a: number): string => ({ wechsel: `${a}*sin(1.0472*x)`, einweg: `${a / 2}*(sin(1.0472*x)+abs(sin(1.0472*x)))`, bruecke: `${a}*abs(sin(1.0472*x))`, glatt: `${r2(0.92 * a)}+${r2(0.08 * a)}*abs(sin(1.0472*x))` })[k];
const KURVE_TEXT: Record<Kurve, string> = { wechsel: "ohne Diode", einweg: "mit einer Diode", bruecke: "mit vier Dioden in Brückenschaltung", glatt: "mit Brückenschaltung und Kondensator" };
const kurvenBild = (k: Kurve, a: number): Content => ({ t: "coord", xMin: 0, xMax: 12, xStep: 1, xLabelEvery: 99, yMin: -12, yMax: 12, yStep: 2, xLabel: "t", yLabel: "U in V", grid: true, graphs: [{ fn: KURVE_FN(k, a), domain: [0, 12] }] } as Content);
const gleichS1: Werk = (rng) => {
  const [a, b] = sample(rng, ["wechsel", "einweg", "bruecke", "glatt"] as Kurve[], 2) as [Kurve, Kurve];
  const gruende: Record<Kurve, string> = {
    wechsel: "Ohne Diode bleiben beide Halbwellen erhalten, auch die negativen. Gibt es hier negative Werte?",
    einweg: "Eine Diode lässt nur eine Halbwelle durch, dazwischen ist die Spannung 0 V. Siehst du solche Lücken?",
    bruecke: "Die Brückenschaltung klappt die negativen Halbwellen nach oben. Siehst du lauter Bögen ohne Lücke?",
    glatt: "Ein Kondensator glättet die Spannung fast zu einer Linie. Ist die Kurve hier fast glatt?",
  };
  const amp = pick(rng, [4, 5, 6, 8, 10]);
  const steps = [a, b].map((k) => schritt("Mit welcher Schaltung wurde dieser Spannungsverlauf erzeugt?", [kurvenBild(k, amp), wahl(rng, KURVE_TEXT[k], (Object.keys(KURVE_TEXT) as Kurve[]).filter((x) => x !== k).map((x) => WG(KURVE_TEXT[x], gruende[x])))],
    "Gibt es negative Werte? Gibt es Lücken mit 0 V? Ist die Kurve fast glatt?", `Der Verlauf entsteht ${KURVE_TEXT[k]}.`));
  return { intro: [T("Aus der Wechselspannung eines Netzteils soll Gleichspannung werden.")], steps, context: `gleich 1 ${a} ${b} ${amp}` };
};
const gleichS2: Werk = (rng) => {
  const steps = [0, 1].map(() => {
    const pos = rng() < 0.5;
    const u = pick(rng, [5, 6, 9, 12, 15]);
    return schritt(`Eine Wechselspannung mit dem Höchstwert ${u} V liegt an einer Diode und einer Lampe in Reihe. Die Diode lässt nur Strom durch, wenn die Spannung ${pos ? "positiv" : "negativ"} ist. Wie verläuft die Spannung an der Lampe?`,
      [wahl(rng, pos ? `nur positive Halbwellen bis ${u} V, dazwischen 0 V` : `nur negative Halbwellen bis −${u} V, dazwischen 0 V`, [
        WG(pos ? `nur negative Halbwellen bis −${u} V, dazwischen 0 V` : `nur positive Halbwellen bis ${u} V, dazwischen 0 V`, "Bei welchem Vorzeichen ist die Diode in Durchlassrichtung?"),
        WG(`eine gleichmäßige Spannung von ${u} V`, "Eine einzelne Diode glättet nicht. Was passiert in der Halbwelle, in der sie sperrt?"),
        WG(`dieselbe Wechselspannung bis ${u} V`, "Die Diode sperrt in einer Richtung. Kommen dann beide Halbwellen durch?"),
      ])], "In der einen Halbwelle leitet die Diode, in der anderen sperrt sie.", `Die Diode lässt nur die ${pos ? "positiven" : "negativen"} Halbwellen durch. In der anderen Halbwelle sperrt sie, die Spannung an der Lampe ist 0 V.`);
  });
  const f = 50;
  steps.push(schritt(`Die Netzspannung hat ${f} Hz. Wie viele Halbwellen pro Sekunde kommen bei einer einzelnen Diode an der Lampe an?`, [zahlFeld(f, "", { label: "$n =$", tolerance: 0, fehler: [{ wert: 2 * f, frage: "In einer Sekunde gibt es 50 positive und 50 negative Halbwellen. Wie viele davon lässt eine Diode durch?" }] })],
    "50 Hz heißt: 50 volle Schwingungen pro Sekunde, jede mit einer positiven und einer negativen Halbwelle.", `Von 100 Halbwellen pro Sekunde lässt die Diode die Hälfte durch: ${f}.`));
  return { intro: [], steps, context: `gleich 2 ${steps.map((s) => s.instruction.slice(40, 120)).join("|")}` };
};
const GLEICH_POOL: Frage[] = [
  { frage: "Was ist der Vorteil der Brückenschaltung gegenüber einer einzelnen Diode?", richtig: "Beide Halbwellen werden genutzt.", falsch: [WG("Die Spannung wird verdoppelt.", "Der Höchstwert bleibt gleich. Was ändert sich an den Halbwellen?"), WG("Es fließt gar kein Strom mehr.", "Ein Gleichrichter soll Gleichstrom liefern. Was macht er mit der zweiten Halbwelle?")], hint: "Was passiert bei der Brückenschaltung mit der negativen Halbwelle?", erklaerung: "Die Brückenschaltung klappt die negativen Halbwellen nach oben. Beide Halbwellen werden genutzt, es entstehen keine Lücken." },
  { frage: "Wozu dient der Kondensator hinter dem Gleichrichter?", richtig: "Er glättet die Spannung.", falsch: [WG("Er macht wieder Wechselspannung.", "Der Kondensator speichert Ladung. Was macht er in den Tälern zwischen den Bögen?"), WG("Er erhöht den Höchstwert.", "Der Kondensator kann nur speichern, was er bekommt. Was macht er in den Tälern?")], hint: "Der Kondensator lädt sich in den Bögen auf. Was tut er in den Tälern?", erklaerung: "Der Kondensator lädt sich bei hoher Spannung auf und gibt in den Tälern Ladung ab. Die Spannung wird fast glatt." },
  { frage: "Wie viele Dioden braucht eine Brückenschaltung?", richtig: "4", falsch: [WG("1", "Eine Diode lässt nur eine Halbwelle durch. Reicht das für beide?"), WG("2", "Für jede Halbwelle braucht man einen Weg hin und einen zurück. Wie viele Dioden sind das?")], hint: "Für jede Halbwelle führt der Strom über zwei Dioden.", erklaerung: "In der Brückenschaltung führt der Strom in jeder Halbwelle über zwei der vier Dioden. Die Lampe wird immer in derselben Richtung durchflossen." },
  { frage: "Welche Frequenz hat die pulsierende Spannung hinter einer Brückenschaltung an 50 Hz?", richtig: "100 Hz", falsch: [WG("50 Hz", "Jede Schwingung hat zwei Halbwellen. Wie viele Bögen pro Sekunde entstehen, wenn beide nach oben geklappt werden?"), WG("25 Hz", "Durch das Hochklappen entstehen mehr Bögen, nicht weniger.")], hint: "Wie viele Halbwellen gibt es in einer Sekunde?", erklaerung: "Bei 50 Hz gibt es 100 Halbwellen pro Sekunde. Die Brückenschaltung macht daraus 100 Bögen: 100 Hz." },
  { frage: "Warum braucht ein Handy-Ladegerät einen Gleichrichter?", richtig: "Der Akku muss mit Gleichstrom geladen werden.", falsch: [WG("Die Steckdose liefert Gleichspannung.", "Welche Spannung liefert die Steckdose wirklich?"), WG("Der Gleichrichter erhöht die Spannung.", "Ein Gleichrichter ändert die Richtung, nicht die Höhe. Wozu braucht der Akku die gleiche Richtung?")], hint: "Ein Akku wird geladen, indem Ladung immer in dieselbe Richtung fließt.", erklaerung: "Die Steckdose liefert Wechselspannung. Zum Laden braucht der Akku Gleichstrom, deshalb richtet das Ladegerät die Spannung gleich." },
  { frage: "Eine Lampe hängt an Wechselspannung mit einer Diode in Reihe. Wie leuchtet sie im Vergleich zu ohne Diode?", richtig: "dunkler", falsch: [WG("heller", "Die Diode lässt nur eine Halbwelle durch. Bekommt die Lampe dann mehr oder weniger Energie?"), WG("gleich hell", "In jeder zweiten Halbwelle fließt kein Strom. Bleibt die Helligkeit dann gleich?")], hint: "In wie vielen Halbwellen fließt mit Diode Strom?", erklaerung: "Mit Diode fließt nur in jeder zweiten Halbwelle Strom. Die Lampe bekommt weniger Energie und leuchtet dunkler." },
];
const gleichS3 = pool2(GLEICH_POOL);

// ---------------------------------------------------------------------------
// 2.4 Solarzelle und Kennlinien von Quellen

type Solar = "licht_el" | "chem_licht" | "licht_chem";
const SOLAR_SZENEN: Wahlszene<Solar>[] = [
  { s: "Eine Solarzelle auf dem Dach liefert mittags Strom für den Kühlschrank.", r: "licht_el" },
  { s: "Ein Taschenrechner mit Solarzelle liegt im Licht und rechnet.", r: "licht_el" },
  { s: "Eine Solarleuchte im Garten leuchtet nachts mit ihrem geladenen Akku.", r: "chem_licht" },
  { s: "Eine Solarleuchte liegt tagsüber in der Sonne, ihr Akku wird geladen.", r: "licht_chem" },
  { s: "Eine Solarzelle treibt an einem Sommertag einen kleinen Ventilator an.", r: "licht_el" },
  { s: "Ein Solar-Ladegerät lädt tagsüber den Akku einer Powerbank.", r: "licht_chem" },
  { s: "Eine solarbetriebene Hausnummer leuchtet nachts mit Energie aus dem Akku.", r: "chem_licht" },
];
const solarS1 = zweiSzenen(SOLAR_SZENEN, optionenSzene<Solar>("Welche Umwandlung steht im Mittelpunkt?",
  { licht_el: "Strahlungsenergie → elektrische Energie", chem_licht: "chemische Energie → Licht", licht_chem: "Strahlungsenergie → chemische Energie" },
  { licht_el: "Fällt gerade Licht auf die Solarzelle, und wird die elektrische Energie sofort genutzt?", chem_licht: "Ist es dunkel, und kommt die Energie aus dem Akku?", licht_chem: "Wird gerade ein Akku geladen?" },
  "Scheint gerade Licht auf die Solarzelle? Wird ein Akku geladen oder entladen?",
  (sz) => (sz.r === "licht_el" ? "Die Solarzelle wandelt Strahlungsenergie in elektrische Energie, die sofort genutzt wird." : sz.r === "chem_licht" ? "Nachts liefert der Akku die Energie: chemische Energie wird zu Licht." : "Die Solarzelle liefert elektrische Energie, die im Akku als chemische Energie gespeichert wird.")), "solar 1");
const SOLAR_ABLAUF = ["Licht fällt auf die Solarzelle", "Licht löst Elektronen aus ihren Bindungen, es entstehen Elektronen und Löcher", "Am pn-Übergang werden Elektronen und Löcher getrennt", "Elektronen sammeln sich im n-Gebiet, es entsteht eine Spannung", "Im angeschlossenen Stromkreis fließt Strom"];
const SOLAR_NACH: Frage[] = [
  { frage: "In welchem Schritt wird der pn-Übergang gebraucht?", richtig: "beim Trennen der Ladungen", falsch: [WG("beim Auftreffen des Lichts", "Licht trifft überall auf die Zelle. Wo braucht man die Grenze zwischen n- und p-Gebiet?"), WG("beim Strom im äußeren Kreis", "Der äußere Kreis besteht aus Drähten. Was geschieht an der Grenze zwischen n- und p-Gebiet?")], hint: "Was würde ohne pn-Übergang mit Elektronen und Löchern geschehen?", erklaerung: "Der pn-Übergang trennt Elektronen und Löcher. Ohne ihn würden sie sich gleich wieder vereinigen." },
  { frage: "Wohin wandern die freigesetzten Elektronen in der Solarzelle?", richtig: "ins n-Gebiet", falsch: [WG("ins p-Gebiet", "Im p-Gebiet sammeln sich die Löcher. Wohin werden die Elektronen getrennt?"), WG("aus der Zelle in die Luft", "Die Elektronen bleiben im Stromkreis. Wo sammeln sie sich?")], hint: "Elektronen und Löcher werden in entgegengesetzte Richtungen getrennt.", erklaerung: "Die Elektronen sammeln sich im n-Gebiet, die Löcher im p-Gebiet. Das n-Gebiet wird zum Minuspol." },
  { frage: "Welche Seite der Solarzelle wird zum Minuspol?", richtig: "das n-Gebiet", falsch: [WG("das p-Gebiet", "Wo sammeln sich die negativ geladenen Elektronen?"), WG("beide Seiten gleich", "Es werden Ladungen getrennt. Können dann beide Seiten gleich geladen sein?")], hint: "Wo sammeln sich die Elektronen?", erklaerung: "Im n-Gebiet sammeln sich die Elektronen, es wird zum Minuspol." },
  { frage: "Was geschieht, wenn kein Gerät angeschlossen ist?", richtig: "Spannung ja, Strom nein.", falsch: [WG("Es fließt trotzdem ein kleiner Strom.", "Ohne geschlossenen Stromkreis: Kann ein Strom fließen?"), WG("Es gibt dann weder Spannung noch Strom.", "Die Ladungen werden auch ohne Gerät getrennt. Was misst ein Spannungsmesser?")], hint: "Ist der Stromkreis geschlossen?", erklaerung: "Auch ohne Gerät werden Ladungen getrennt: Es liegt die Leerlaufspannung an. Strom fließt erst im geschlossenen Kreis." },
  { frage: "Was liefert die Energie, um die Elektronen aus ihren Bindungen zu lösen?", richtig: "das Licht", falsch: [WG("der pn-Übergang", "Der pn-Übergang trennt die Ladungen. Woher kommt die Energie zum Lösen?"), WG("das angeschlossene Gerät", "Das Gerät nimmt Energie auf. Woher kommt sie?")], hint: "Ohne Licht liefert die Solarzelle nichts.", erklaerung: "Das Licht gibt seine Energie an die Elektronen ab und löst sie aus ihren Bindungen." },
];
const solarS2 = reiheAufgabe(SOLAR_ABLAUF, "Wie entsteht in einer Solarzelle elektrische Energie?", "vom ersten zum letzten Schritt", "Womit beginnt alles, und was ist das Ziel?", "Licht erzeugt Elektronen und Löcher, der pn-Übergang trennt sie, so entsteht die Spannung.", "solar 2", 4, SOLAR_NACH);
const SOLAR_LED_POOL: Frage[] = [
  { frage: "Was geht in eine LED hinein, was kommt bei der Solarzelle heraus?", richtig: "beide Male elektrische Energie", falsch: [WG("beide Male Licht", "Was braucht eine LED, um zu leuchten? Und was liefert die Solarzelle?"), WG("hinein Licht, heraus Licht", "Eine LED leuchtet nur mit Strom. Was liefert die Solarzelle?")], hint: "Die LED braucht Strom. Die Solarzelle liefert Strom.", erklaerung: "Die LED nimmt elektrische Energie auf, die Solarzelle gibt elektrische Energie ab. Beide Vorgänge sind Umkehrungen voneinander." },
  { frage: "Was geschieht mit Elektronen und Löchern in der LED?", richtig: "Sie treffen sich und Licht wird frei.", falsch: [WG("Sie werden durch Licht erzeugt.", "Das geschieht in der Solarzelle. Was geschieht in der LED?"), WG("Sie werden getrennt und gespeichert.", "In der LED wird nichts gespeichert. Was passiert, wenn ein Elektron in ein Loch fällt?")], hint: "In der LED treibt die Quelle Elektronen in Richtung Löcher.", erklaerung: "In der LED fallen Elektronen in Löcher und geben dabei Energie als Licht ab." },
  { frage: "Was geschieht mit Elektronen und Löchern in der Solarzelle?", richtig: "Licht erzeugt sie, die Grenze trennt sie.", falsch: [WG("Sie treffen sich und Licht wird frei.", "Das geschieht in der LED. Was bewirkt das Licht in der Solarzelle?"), WG("Sie wandern beide zum n-Gebiet.", "Elektronen und Löcher haben entgegengesetzte Ladung. Wandern sie in dieselbe Richtung?")], hint: "Licht löst Elektronen aus Bindungen. Was macht der pn-Übergang mit ihnen?", erklaerung: "Licht erzeugt Elektronen und Löcher. Der pn-Übergang trennt sie: Elektronen ins n-Gebiet, Löcher ins p-Gebiet. So entsteht die Spannung." },
  { frage: "Eine LED wird in die Sonne gelegt und an ein empfindliches Messgerät angeschlossen. Was misst man?", richtig: "eine kleine Spannung", falsch: [WG("keinerlei Spannung", "Eine LED hat wie die Solarzelle einen pn-Übergang. Was kann Licht dort bewirken?"), WG("eine größere Spannung als bei einer Solarzelle", "Eine LED ist nicht dafür gebaut, viel Licht aufzunehmen. Wird ihre Spannung dann größer sein?")], hint: "Auch die LED hat einen pn-Übergang.", erklaerung: "Auch in der LED kann Licht Elektronen und Löcher erzeugen. Man misst eine kleine Spannung, sie arbeitet schwach wie eine Solarzelle." },
  { frage: "Welches Bauteil hat einen pn-Übergang?", richtig: "LED und Solarzelle", falsch: [WG("nur die LED", "Woran werden in der Solarzelle Elektronen und Löcher getrennt?"), WG("nur die Solarzelle", "Woran fallen in der LED Elektronen in Löcher?")], hint: "Wo fallen in der LED Elektronen in Löcher, und wo werden sie in der Solarzelle getrennt?", erklaerung: "Beide sind Dioden mit einem pn-Übergang. In der LED treffen sich dort Elektronen und Löcher, in der Solarzelle werden sie getrennt." },
  { frage: "Warum liefert eine Solarzelle im Dunkeln keinen Strom?", richtig: "Ohne Licht werden keine Ladungen frei.", falsch: [WG("Im Dunkeln ist sie zu kalt.", "Auch eine warme Solarzelle liefert im Dunkeln keinen Strom. Was fehlt?"), WG("Der pn-Übergang verschwindet im Dunkeln.", "Der pn-Übergang bleibt. Was fehlt, damit dort Ladungen getrennt werden?")], hint: "Was liefert die Energie, um Elektronen aus ihren Bindungen zu lösen?", erklaerung: "Das Licht löst Elektronen aus ihren Bindungen. Ohne Licht entstehen keine zusätzlichen Ladungsträger, die getrennt werden könnten." },
];
const solarS3 = pool2(SOLAR_LED_POOL);

/** Solarzellen-Kennlinie I(U) = I_K · (1 − (e^{U/a} − 1)/(e^{U0/a} − 1)) mit a = 0,05 · U0 */
const solarKurve = (u0: number, ik: number, extra: Partial<Extract<Content, { t: "coord" }>> = {}): Content => {
  const a = r3(0.06 * u0);
  const xs = u0 > 1 ? 0.5 : 0.1, ys = ik > 400 ? 100 : 50;
  return { t: "coord", xMin: 0, xMax: r2(Math.ceil((u0 * 1.15) / xs) * xs), xStep: xs, yMin: 0, yMax: Math.ceil((ik * 1.15) / ys) * ys, yStep: ys, xLabel: "U in V", yLabel: "¤I¤ in mA", grid: true,
    graphs: [{ fn: `${ik}*(1-(exp(x/${a})-1)/(exp(${u0}/${a})-1))`, domain: [0, u0] }], ...extra } as Content;
};
const solarI = (u0: number, ik: number, u: number) => { const a = r3(0.06 * u0); return ik * (1 - (Math.exp(u / a) - 1) / (Math.exp(u0 / a) - 1)); };
const ZELLEN: { u0: number; ik: number }[] = [...[0.5, 0.55, 0.6, 0.65, 0.7].flatMap((u0) => [200, 250, 300, 400, 500].map((ik) => ({ u0, ik }))), ...[2, 2.5, 3, 4.5].flatMap((u0) => [150, 200, 300, 400].map((ik) => ({ u0, ik })))];
const kennSolarS1: Werk = (rng) => {
  const z = pick(rng, ZELLEN);
  const st = z.u0 > 1 ? 0.25 : 0.05;
  const graph = solarKurve(z.u0, z.ik);
  return {
    intro: [T("Die Kennlinie einer Solarzelle wurde bei voller Beleuchtung gemessen."), graph],
    steps: [
      schritt("Lies die Leerlaufspannung ab.", [zahlFeld(z.u0, "V", { label: "$U_0 =$", tolerance: st, fehler: [{ wert: z.ik / 1000, frage: "Das ist ein Wert von der Stromachse. Wo schneidet die Kurve die Spannungsachse?" }] })],
        "Leerlauf heißt: Es fließt kein Strom. Wo schneidet die Kurve die Spannungsachse?", `Die Kurve schneidet die Spannungsachse bei ${deutsch(z.u0)} V.`),
      schritt("Lies den Kurzschlussstrom ab.", [zahlFeld(z.ik, "mA", { label: "$I_K =$", tolerance: z.ik > 400 ? 50 : 25 })],
        "Kurzschluss heißt: Die Spannung ist 0 V. Wo schneidet die Kurve die Stromachse?", `Die Kurve schneidet die Stromachse bei ${deutsch(z.ik)} mA.`),
    ],
    context: `ksolar 1 ${z.u0} ${z.ik}`,
  };
};
const kennSolarS2: Werk = (rng) => {
  const z = pick(rng, ZELLEN);
  const ue = r2(z.u0 * pick(rng, [0.5, 0.6, 0.7, 0.8]));
  const ie = Math.round(solarI(z.u0, z.ik, ue));
  const r = r3(ue / (ie / 1000));
  return {
    intro: [T(`An die Solarzelle wird ein Widerstand von ${deutsch(r)} Ω angeschlossen. Die Gerade im Diagramm zeigt die Kennlinie dieses Widerstands.`),
      solarKurve(z.u0, z.ik, { lines: [{ points: [[0, 0], [z.u0 * 1.1, (z.u0 * 1.1 / r) * 1000]], label: "R", dashed: true }] })],
    steps: [
      schritt("Lies am Schnittpunkt ab: Welche Spannung liegt am Widerstand?", [zahlFeld(ue, "V", { label: "$U =$", tolerance: z.u0 > 1 ? 0.2 : 0.04 })],
        "Der Arbeitspunkt ist der Schnittpunkt der beiden Kennlinien.", `Die Kennlinien schneiden sich bei etwa ${deutsch(ue)} V.`),
      schritt("Lies am Schnittpunkt den Strom ab.", [zahlFeld(ie, "mA", { label: "$I =$", relTolerance: 0.1 })],
        "Gehe vom Schnittpunkt waagerecht zur Stromachse.", `Im Arbeitspunkt fließen etwa ${deutsch(ie)} mA.`),
    ],
    context: `ksolar 2 ${z.u0} ${z.ik} ${ue}`,
  };
};
const kennSolarS3: Werk = (rng) => {
  const z = pick(rng, ZELLEN);
  const fs = [0.4, 0.7, 0.85, 0.95];
  const pkt = fs.map((f) => { const u = r2(z.u0 * f); const i = Math.round(solarI(z.u0, z.ik, u)); return { u, i, p: r3((u * i)) }; });
  const best = pkt.reduce((a, b) => (b.p > a.p ? b : a));
  const zeigen = sample(rng, pkt.filter((p) => p !== best), 2).concat([best]).sort((a, b) => a.u - b.u);
  const namen = ["A", "B", "C"];
  return {
    intro: [T("Aus der Kennlinie einer Solarzelle wurden drei Punkte abgelesen."), tab(["Punkt", "$U$ in V", "$I$ in mA"], zeigen.map((p, i) => [namen[i]!, deutsch(p.u), deutsch(p.i)]))],
    steps: [
      schritt("Berechne die Leistung im Punkt mit der größten Spannung.", [zahlFeld(zeigen[2]!.p, "mW", { label: "$P =$", relTolerance: 0.02, fehler: [{ wert: r3(zeigen[2]!.u / zeigen[2]!.i), frage: "P = U · I. Hast du geteilt?" }] })],
        "P = U · I. Volt mal Milliampere ergibt Milliwatt.", `P = ${deutsch(zeigen[2]!.u)} V · ${deutsch(zeigen[2]!.i)} mA ≈ ${deutsch(zeigen[2]!.p)} mW`),
      schritt("In welchem Punkt gibt die Solarzelle die größte Leistung ab?", [wahl(rng, `im Punkt ${namen[zeigen.indexOf(best)]}`, namen.filter((_, i) => zeigen[i] !== best).map((n) => WG(`im Punkt ${n}`, "Berechne P = U · I für jeden Punkt und vergleiche.")))],
        "Berechne P = U · I für alle drei Punkte.", zeigen.map((p, i) => `${namen[i]}: ${deutsch(p.u)} V · ${deutsch(p.i)} mA ≈ ${deutsch(p.p)} mW`).join("\n") + `\nDie größte Leistung gibt es im Punkt ${namen[zeigen.indexOf(best)]}.`),
      schritt("Warum ist die Leistung weder im Leerlauf noch im Kurzschluss am größten?", [wahl(rng, "Dort ist jeweils $U$ oder $I$ gleich 0.", [
        WG("Dort ist die Solarzelle zu warm.", "Was ergibt U · I, wenn einer der Faktoren null ist?"),
        WG("Dort ist die Leistung sogar am größten.", "Im Leerlauf fließt kein Strom. Wie groß ist dann U · I?"),
      ])], "Welche Größe ist im Leerlauf 0, welche im Kurzschluss?", "Im Leerlauf ist I = 0, im Kurzschluss U = 0. In beiden Fällen ist P = U · I = 0. Das Maximum liegt dazwischen."),
    ],
    context: `ksolar 3 ${z.u0} ${z.ik} ${zeigen.map((p) => p.u).join(",")}`,
  };
};

const fEta = (aus: string, ein: string) => F(`η = ${aus} / ${ein}`, `${aus}/${ein}`, ["η", aus, ein], [
  { gleichung: `η = ${ein} / ${aus}`, grund: "Ein Wirkungsgrad ist nie größer als 100 %. Was steht dann im Zähler: die abgegebene oder die aufgenommene Leistung?" },
  { gleichung: `η = ${aus} · ${ein}`, grund: "Der Wirkungsgrad ist ein Anteil. Ergibt ein Produkt zweier Leistungen einen Anteil?" },
], undefined, "Der Wirkungsgrad gibt an, welcher Anteil der aufgenommenen Leistung genutzt wird.");
const wirkS1: Werk = (rng) => {
  const pin = pick(rng, [50, 80, 100, 120, 150, 200, 250]);
  const eta = pick(rng, [0.15, 0.18, 0.2, 0.22]);
  const pel = r2(pin * eta);
  return rechne({
    kontext: `wirk 1 ${pin} ${eta}`,
    aufgabe: `Auf ein Solarmodul fällt Licht mit der Leistung ${pin} W. Es gibt ${deutsch(pel)} W elektrische Leistung ab. Wie groß ist der Wirkungsgrad?`,
    gegeben: [G("P_el", "elektrische Leistung", pel, "W"), G("P_L", "Strahlungsleistung", pin, "W")],
    gesucht: ["η", "Wirkungsgrad", "%"], formel: fEta("P_el", "P_L"), antwort: "Der Wirkungsgrad beträgt {wert}.",
  }, 1, rng);
};
const wirkS2: Werk = (rng) => {
  const e = pick(rng, [600, 800, 1000]);
  const a = pick(rng, [0.5, 1, 1.5, 1.6, 2]);
  const eta = pick(rng, [0.15, 0.18, 0.2]);
  const pl = r2(e * a), pel = r2(pl * eta);
  return {
    intro: [T(`Die Sonne liefert ${e} W je Quadratmeter. Ein Solarmodul hat eine Fläche von ${deutsch(a)} m² und gibt ${deutsch(pel)} W elektrische Leistung ab.`)],
    steps: [
      schritt("Wie viel Strahlungsleistung fällt auf das Modul?", [zahlFeld(pl, "W", { label: "$P_L =$", relTolerance: 0.01, fehler: [{ wert: r2(e / a), frage: "Mehr Fläche fängt mehr Licht ein. Muss man dann teilen?" }] })],
        "Jeder Quadratmeter bekommt dieselbe Leistung.", `P_L = ${e} W/m² · ${deutsch(a)} m² = ${deutsch(pl)} W`),
      schritt("Berechne den Wirkungsgrad.", [zahlFeld(Math.round(eta * 100), "%", { label: "$\\eta =$", tolerance: 0.5, fehler: [{ wert: Math.round((pl / pel) * 100), frage: "Ein Wirkungsgrad ist höchstens 100 %. Steht bei dir die richtige Leistung im Zähler?" }] })],
        "η = P_el : P_L", `η = ${deutsch(pel)} W : ${deutsch(pl)} W = ${Math.round(eta * 100)} %`),
    ],
    context: `wirk 2 ${e} ${a} ${eta}`,
  };
};
const wirkS3: Werk = (rng) => {
  const u = pick(rng, [0.5, 0.6]);
  const iz = pick(rng, [200, 300, 400, 500]);
  const reihe = pick(rng, [2, 3, 4, 6]);
  const par = pick(rng, [1, 2, 3]);
  const ug = r2(u * reihe), ig = iz * par;
  return {
    intro: [T(`Eine Solarzelle liefert ${deutsch(u)} V und höchstens ${iz} mA. ${reihe} Zellen werden in Reihe geschaltet${par > 1 ? `, und davon werden ${par} solche Reihen parallel geschaltet` : ""}.`)],
    steps: [
      schritt("Welche Spannung liefert die Anordnung?", [zahlFeld(ug, "V", { label: "$U =$", tolerance: 0.01, fehler: [{ wert: u, frage: "In einer Reihe addieren sich die Spannungen der Zellen. Wie viele liegen hintereinander?" }, { wert: r2(u * reihe * par), frage: "Parallel geschaltete Reihen haben dieselbe Spannung. Zählen sie bei der Spannung mit?" }] })],
        "In Reihe addieren sich die Spannungen. Parallele Zweige haben dieselbe Spannung.", `U = ${reihe} · ${deutsch(u)} V = ${deutsch(ug)} V`),
      schritt("Welchen Strom kann die Anordnung höchstens liefern?", [zahlFeld(ig, "mA", { label: "$I =$", tolerance: 0.5, fehler: par > 1 ? [{ wert: iz, frage: "Jede parallele Reihe liefert ihren eigenen Strom. Wie viele Reihen sind es?" }, { wert: iz * reihe * par, frage: "In einer Reihe fließt derselbe Strom durch alle Zellen. Zählen die Zellen einer Reihe beim Strom mit?" }] : [{ wert: iz * reihe, frage: "In einer Reihe fließt derselbe Strom durch alle Zellen. Addiert sich dann der Strom?" }] })],
        "In einer Reihe fließt durch alle Zellen derselbe Strom. Parallele Zweige addieren ihre Ströme.", `I = ${par} · ${iz} mA = ${ig} mA`),
    ],
    context: `wirk 3 ${u} ${iz} ${reihe} ${par}`,
  };
};

const ASPEKTE: Karte[] = [
  K("Eine LED wandelt mehr elektrische Energie in Licht um als eine Glühlampe.", 0, "Geht es hier um Energieumwandlung, um Geld oder um die Umwelt?"),
  K("Eine Solarzelle hat einen Wirkungsgrad von etwa 20 %.", 0, "Ist der Wirkungsgrad eine physikalische Größe, ein Preis oder eine Umweltfrage?"),
  K("Eine Solarzelle liefert bei Bewölkung weniger Leistung.", 0, "Geht es um die Strahlungsleistung, um Geld oder um die Umwelt?"),
  K("Die Solaranlage kostet beim Kauf mehrere Tausend Euro.", 1, "Geht es um Physik, um Geld oder um die Umwelt?"),
  K("Mit LED-Lampen sinkt die Stromrechnung.", 1, "Geht es um Physik, um Geld oder um die Umwelt?"),
  K("Eine LED-Lampe ist teurer als eine Glühlampe, hält aber länger.", 1, "Geht es um Physik, um Geld oder um die Umwelt?"),
  K("Solarzellen erzeugen im Betrieb kein Kohlenstoffdioxid.", 2, "Geht es um Physik, um Geld oder um die Umwelt?"),
  K("Für die Herstellung von Solarzellen werden Rohstoffe abgebaut.", 2, "Geht es um Physik, um Geld oder um die Umwelt?"),
  K("Alte Solarmodule müssen recycelt werden.", 2, "Geht es um Physik, um Geld oder um die Umwelt?"),
];
const bewertenS1 = korbAufgabe(["physikalisch", "ökonomisch", "ökologisch"], ASPEKTE, 6, "Zu welchem Gesichtspunkt gehört die Aussage?",
  "Physikalisch: Energie und Leistung. Ökonomisch: Kosten. Ökologisch: Umwelt und Rohstoffe.", "Physikalisch geht es um Energie und Wirkungsgrad, ökonomisch um Kosten, ökologisch um Umwelt und Rohstoffe.", "bewerten 1");
const bewertenS2: Werk = (rng) => {
  const kosten = pick(rng, [6000, 8000, 10000, 12000]);
  const ertrag = pick(rng, [3000, 4000, 5000]);
  const preis = pick(rng, [0.25, 0.3, 0.4]);
  const spar = r2(ertrag * preis);
  const jahre = r2(kosten / spar);
  return {
    intro: [T(`Eine Solaranlage kostet ${deutsch(kosten)} €. Sie liefert im Jahr ${deutsch(ertrag)} kWh, die man sonst für ${deutsch(preis)} € je kWh kaufen müsste.`)],
    steps: [
      schritt("Wie viel Geld spart die Anlage im Jahr?", [zahlFeld(spar, "", { label: "Ersparnis in € =", tolerance: 0.5 })], "Ersparnis = Energie im Jahr · Preis je kWh", `${deutsch(ertrag)} kWh · ${deutsch(preis)} €/kWh = ${deutsch(spar)} €`),
      schritt("Nach wie vielen Jahren hat sich die Anlage bezahlt gemacht?", [zahlFeld(jahre, "", { label: "Zeit in Jahren =", relTolerance: 0.03, fehler: [{ wert: r2(spar / kosten), frage: "Wie oft passt die Ersparnis eines Jahres in den Kaufpreis?" }] })],
        "Wie oft passt die jährliche Ersparnis in den Kaufpreis?", `${deutsch(kosten)} € : ${deutsch(spar)} € je Jahr ≈ ${deutsch(jahre, 3)} Jahre`),
    ],
    context: `bewerten 2 ${kosten} ${ertrag} ${preis}`,
  };
};
const BEWERTEN_POOL: Frage[] = [
  { frage: "Mia sagt: „Solarzellen haben nur 20 % Wirkungsgrad, also lohnen sie sich nicht.“ Was entgegnest du?", richtig: "Sonnenlicht ist kostenlos, 20 % davon sind viel.", falsch: [WG("Mia hat recht, unter 50 % lohnt sich gar nichts.", "Ein Kohlekraftwerk hat etwa 40 %. Muss der Brennstoff dort bezahlt werden, das Sonnenlicht aber nicht?"), WG("Der Wirkungsgrad ist eigentlich 100 %.", "Kann eine Solarzelle alles Licht in elektrische Energie umwandeln?")], hint: "Was kostet die Energie, die auf die Solarzelle fällt?", erklaerung: "Das Sonnenlicht ist kostenlos. Auch mit 20 % liefert eine Dachanlage viel elektrische Energie im Jahr." },
  { frage: "Tom sagt: „Physikalisch ist die LED besser, also muss jeder sofort alle Lampen austauschen.“ Was ist richtig?", richtig: "Auch Kosten und Umwelt zählen.", falsch: [WG("Tom hat recht, Physik entscheidet alles.", "Auch der Kaufpreis und die Entsorgung der alten Lampen spielen eine Rolle. Gehören sie zur Physik?"), WG("Die Glühlampe ist physikalisch besser.", "Vergleiche die Wirkungsgrade. Welche Lampe macht mehr Licht aus derselben Energie?")], hint: "Welche Gesichtspunkte gibt es außer der Physik?", erklaerung: "Physikalisch ist die LED besser. Ob man sofort tauscht, hängt aber auch von Kosten und Umwelt ab." },
  { frage: "Welcher Grund spricht ökologisch für Solarzellen?", richtig: "Im Betrieb entsteht kein Kohlenstoffdioxid.", falsch: [WG("Sie sind billig in der Anschaffung.", "Das ist ein Grund aus dem Bereich Geld. Was ist mit der Umwelt?"), WG("Sie haben einen Wirkungsgrad von 20 %.", "Das ist eine physikalische Angabe. Was hat die Umwelt davon?")], hint: "Ökologisch heißt: Es geht um die Umwelt.", erklaerung: "Solarzellen erzeugen im Betrieb kein Kohlenstoffdioxid. Das schont das Klima." },
  { frage: "Welcher Grund spricht ökologisch gegen Solarzellen?", richtig: "Die Herstellung braucht Rohstoffe.", falsch: [WG("Sie liefern nachts und bei Nebel kaum Energie.", "Das ist eine physikalische Grenze. Was hat die Umwelt mit der Herstellung zu tun?"), WG("Die Anschaffung ist teuer.", "Das ist ein Grund aus dem Bereich Geld. Was ist mit der Umwelt?")], hint: "Was braucht man, um eine Solarzelle zu bauen?", erklaerung: "Für die Herstellung werden Energie und Rohstoffe gebraucht. Das belastet die Umwelt, bevor die Anlage etwas liefert." },
  { frage: "Lea sagt: „Eine Solaranlage auf einem Nordhang lohnt sich genauso wie auf einem Südhang.“ Stimmt das?", richtig: "Nein, auf den Südhang fällt mehr Licht.", falsch: [WG("Ja, die Himmelsrichtung spielt keine Rolle.", "In Deutschland steht die Sonne mittags im Süden. Wo fällt dann mehr Licht auf die Zellen?"), WG("Nein, auf dem Nordhang ist es besser.", "Wo steht die Sonne bei uns mittags?")], hint: "In welcher Himmelsrichtung steht bei uns die Sonne mittags?", erklaerung: "Bei uns steht die Sonne mittags im Süden. Auf einen Südhang fällt mehr Licht, die Anlage liefert mehr." },
  { frage: "Warum hängt die Amortisationszeit einer Solaranlage vom Strompreis ab?", richtig: "Je teurer der Strom, desto mehr spart man im Jahr.", falsch: [WG("Je teurer der Strom, desto mehr Licht fällt aufs Dach.", "Das Licht hängt nicht vom Preis ab. Was ändert sich am Geld?"), WG("Der Strompreis spielt keine Rolle.", "Die Ersparnis ist Energie mal Preis. Bleibt sie gleich, wenn sich der Preis ändert?")], hint: "Wie berechnet man die Ersparnis im Jahr?", erklaerung: "Die Ersparnis ist Energie mal Preis. Bei höherem Strompreis spart man mehr, die Anlage ist schneller bezahlt." },
];
const bewertenS3 = pool2(BEWERTEN_POOL);

// ---------------------------------------------------------------------------
// 2.5 Elektromotor und Generator

type MG = "motor" | "generator";
const MG_SZENEN: Wahlszene<MG>[] = [
  { s: "Ein Akkuschrauber dreht eine Schraube in die Wand.", r: "motor" }, { s: "Ein Fahrraddynamo versorgt das Vorderlicht.", r: "generator" },
  { s: "Eine Windkraftanlage speist Energie ins Netz ein.", r: "generator" }, { s: "Ein Ventilator kühlt an einem heißen Tag.", r: "motor" },
  { s: "Eine Straßenbahn fährt an der Haltestelle los.", r: "motor" }, { s: "Eine Straßenbahn bremst und speist dabei Energie ins Netz zurück.", r: "generator" },
  { s: "Im Wasserkraftwerk dreht die Turbine eine große Maschine, die das Netz versorgt.", r: "generator" }, { s: "Eine elektrische Zahnbürste putzt die Zähne.", r: "motor" },
  { s: "Ein Notstromaggregat wird von einem Benzinmotor angetrieben und versorgt eine Baustelle.", r: "generator" }, { s: "Ein E-Bike unterstützt beim Bergauffahren.", r: "motor" },
];
const mgS1 = zweiSzenen(MG_SZENEN, optionenSzene<MG>("Arbeitet die Maschine hier als Motor oder als Generator?",
  { motor: "als Elektromotor", generator: "als Generator" },
  { motor: "Ein Motor nimmt elektrische Energie auf und gibt Bewegungsenergie ab. Ist das hier so?", generator: "Ein Generator nimmt Bewegungsenergie auf und gibt elektrische Energie ab. Ist das hier so?" },
  "Was geht in die Maschine hinein: elektrische Energie oder Bewegungsenergie?",
  (sz) => (sz.r === "motor" ? "Elektrische Energie geht hinein, Bewegungsenergie kommt heraus: ein Elektromotor." : "Bewegungsenergie geht hinein, elektrische Energie kommt heraus: ein Generator.")), "mg 1");
const KETTEN = [
  { s: "Windkraftanlage", r: "Wind (Bewegungsenergie) → Rotor → Generator → elektrische Energie", f: ["Wind (Bewegungsenergie) → Generator → Rotor → elektrische Energie", "elektrische Energie → Generator → Rotor → Wind (Bewegungsenergie)"] },
  { s: "Fahrraddynamo mit Lampe", r: "Bewegungsenergie des Rads → Dynamo → elektrische Energie → Lampe → Licht", f: ["Bewegungsenergie des Rads → Lampe → elektrische Energie → Dynamo → Licht", "Licht → Lampe → elektrische Energie → Dynamo → Bewegungsenergie des Rads"] },
  { s: "Straßenbahn beim Anfahren", r: "elektrische Energie aus der Oberleitung → Motor → Bewegungsenergie der Bahn", f: ["Bewegungsenergie der Bahn → Motor → elektrische Energie aus der Oberleitung", "elektrische Energie aus der Oberleitung → Generator → chemische Energie der Bahn"] },
  { s: "Wasserkraftwerk", r: "Höhenenergie des Wassers → Turbine → Generator → elektrische Energie", f: ["Höhenenergie des Wassers → Generator → Turbine → elektrische Energie", "elektrische Energie → Turbine → Generator → Höhenenergie des Wassers"] },
  { s: "Akkuschrauber", r: "chemische Energie im Akku → elektrische Energie → Motor → Bewegungsenergie", f: ["chemische Energie im Akku → Motor → elektrische Energie → Bewegungsenergie", "Bewegungsenergie → Motor → elektrische Energie → chemische Energie im Akku"] },
  { s: "E-Auto beim Bremsen", r: "Bewegungsenergie des Autos → Generator → elektrische Energie → chemische Energie im Akku", f: ["chemische Energie im Akku → Generator → elektrische Energie → Bewegungsenergie des Autos", "Bewegungsenergie des Autos → Motor → chemische Energie im Akku → elektrische Energie"] },
  { s: "Handkurbel-Radio", r: "Bewegungsenergie der Kurbel → Generator → elektrische Energie → Lautsprecher → Schall", f: ["Bewegungsenergie der Kurbel → Lautsprecher → elektrische Energie → Generator → Schall", "Schall → Lautsprecher → elektrische Energie → Generator → Bewegungsenergie der Kurbel"] },
];
const mgS2 = zweiSzenen(KETTEN, (rng, k) => ({
  intro: [T(`${k.s}:`)],
  steps: [schritt("Welche Energiekette stimmt?", [wahl(rng, k.r, [WG(k.f[0]!, "Prüfe jeden Pfeil einzeln: Gibt das Gerät links vom Pfeil wirklich die Energie rechts davon ab?"), WG(k.f[1]!, "Lies die Kette von vorn: Womit beginnt der Vorgang wirklich?")])],
    "Womit beginnt der Vorgang, und welches Gerät wandelt die Energie als Nächstes um?", `${k.r}.`)],
  context: `mg 2 ${k.s}`,
}), "mg 2");
const MG_VERLUST: Frage[] = [
  { frage: "Ein Elektromotor wird beim Betrieb warm. Woher kommt die thermische Energie?", richtig: "vom Strom in den Spulen und der Reibung", falsch: [WG("aus dem Magneten, der Energie abgibt", "Ein Dauermagnet gibt auf Dauer keine Energie ab. Was erwärmt sich, wenn Strom fließt und Teile reiben?"), WG("aus der Umgebung, die den Motor heizt", "Der Motor wird wärmer als die Umgebung. Wo entsteht die thermische Energie im Motor?")], hint: "Wo fließt Strom durch Drähte, und wo reiben Teile aneinander?", erklaerung: "Der Strom erwärmt die Kupferdrähte der Spulen, die Lager erwärmen sich durch Reibung." },
  { frage: "Welche Pfeile gehören ins Energieflussdiagramm eines Generators?", richtig: "elektrische Energie und thermische Energie", falsch: [WG("elektrische Energie, thermische Energie und Schall", "In unseren Diagrammen bekommt ein Generator keinen Schallpfeil. Welche Pfeile bleiben?"), WG("nur elektrische Energie", "Ein Generator wird beim Betrieb warm. Fehlt dann nicht ein Pfeil?")], hint: "Was gibt der Generator ab, was er soll, und was zusätzlich?", erklaerung: "Der Generator gibt elektrische Energie ab und zusätzlich thermische Energie an die Umgebung." },
  { frage: "Warum ist der Wirkungsgrad eines Motors kleiner als 100 %?", richtig: "Ein Teil der Energie wird zu thermischer Energie.", falsch: [WG("Ein Teil der Energie wird vernichtet.", "Energie kann nicht vernichtet werden. In welche Form geht der Rest?"), WG("Der Motor speichert einen Teil für später.", "Ein Motor ist kein Speicher. Wohin geht der Rest der Energie?")], hint: "Energie bleibt erhalten. In welcher Form geht der nicht genutzte Teil weiter?", erklaerung: "Die Energie bleibt erhalten. Ein Teil geht als thermische Energie an die Umgebung und kann nicht mehr genutzt werden." },
  { frage: "Wie kann man den Wirkungsgrad eines Motors verbessern?", richtig: "dickere Kupferdrähte und bessere Lager", falsch: [WG("eine größere Batterie anschließen", "Eine größere Batterie liefert mehr Energie. Wird dadurch ein größerer Anteil genutzt?"), WG("den Motor wärmer werden lassen", "Thermische Energie ist der nicht genutzte Teil. Soll sie größer werden?")], hint: "Wo entsteht im Motor thermische Energie?", erklaerung: "Dickere Drähte haben einen kleineren Widerstand und erwärmen sich weniger, gute Lager reiben weniger. So wird weniger zu thermischer Energie." },
  { frage: "Ein Fahrraddynamo wird schwerer zu treten, wenn das Licht eingeschaltet ist. Warum?", richtig: "Die Energie für das Licht musst du aufbringen.", falsch: [WG("Die Lampe bremst das Rad über das Kabel.", "Das Kabel überträgt keine Kraft. Woher kommt die Energie für das Licht?"), WG("Der Dynamo wird schwerer.", "Die Masse ändert sich nicht. Was muss der Dynamo jetzt abgeben?")], hint: "Woher kommt die Energie für das Licht?", erklaerung: "Die Energie für das Licht kommt aus deiner Bewegung. Der Dynamo wandelt sie um, deshalb musst du kräftiger treten." },
  { frage: "Im Energieflussdiagramm eines Motors ist der Pfeil der Bewegungsenergie 90 % so breit wie der Eingangspfeil. Was gilt für den Wärmepfeil?", richtig: "Er ist 10 % so breit.", falsch: [WG("Er ist 90 % so breit.", "Die Ausgangspfeile zusammen sind so breit wie der Eingangspfeil. Was bleibt für den Wärmepfeil?"), WG("Er fehlt ganz.", "90 % sind nicht alles. Wohin gehen die restlichen 10 %?")], hint: "Die Ausgangspfeile sind zusammen so breit wie der Eingangspfeil.", erklaerung: "Die Pfeile müssen zusammen so breit sein wie der Eingangspfeil: 100 % − 90 % = 10 % für die thermische Energie." },
];
const mgS3 = pool2(MG_VERLUST);

const BAUTEILE = [
  { links: "Spule", rechts: "aufgewickelter Draht, der zum Elektromagneten wird" }, { links: "Dauermagnet", rechts: "erzeugt ein Magnetfeld ohne Strom" },
  { links: "Rotor", rechts: "der Teil, der sich dreht" }, { links: "Stator", rechts: "der feststehende Teil" },
  { links: "Kommutator", rechts: "polt den Strom im Motor nach jeder halben Drehung um" }, { links: "Schleifringe", rechts: "leiten den Strom ohne Umpolen von der drehenden Spule ab" },
  { links: "Bürsten", rechts: "Kontakte, die auf den drehenden Ringen schleifen" }, { links: "Eisenkern", rechts: "verstärkt das Magnetfeld der Spule" },
];
const aufbauS1 = paarAufgabe(BAUTEILE, "Ordne jedem Bauteil von Motor und Generator seine Beschreibung zu.", "Was dreht sich, was steht fest, was macht Kontakt?", "Motor und Generator bestehen aus denselben Bauteilen.", "aufbau 1");
const AUFGABE_POOL: Frage[] = [
  { frage: "Was würde in einem Gleichstrommotor ohne Kommutator passieren?", richtig: "Der Rotor bliebe nach einer halben Drehung stehen.", falsch: [WG("Der Rotor würde sich doppelt so schnell drehen.", "Der Kommutator polt den Strom um. Was passiert, wenn die Spule nach einer halben Drehung falsch gepolt ist?"), WG("Der Motor liefe genauso weiter.", "Ohne Umpolen ziehen sich die Pole nach einer halben Drehung an. Dreht der Rotor dann weiter?")], hint: "Ohne Umpolen ziehen sich Spule und Magnet nach einer halben Drehung genau gegenüber an.", erklaerung: "Ohne Kommutator stünden sich nach einer halben Drehung ungleiche Pole gegenüber, und der Rotor bliebe dort stehen." },
  { frage: "Wozu hat ein Wechselstromgenerator Schleifringe statt eines Kommutators?", richtig: "Die Wechselspannung soll ohne Umpolen abgegriffen werden.", falsch: [WG("Schleifringe machen aus Wechselspannung Gleichspannung.", "Das macht der Kommutator. Was bleibt bei Schleifringen erhalten?"), WG("Schleifringe verstärken das Magnetfeld.", "Das macht der Eisenkern. Wozu dienen Ringe, die sich mitdrehen?")], hint: "Die Spule erzeugt eine Wechselspannung. Soll sie umgepolt werden?", erklaerung: "Schleifringe leiten die Wechselspannung der drehenden Spule unverändert ab. Ein Kommutator würde sie umpolen." },
  { frage: "Welche Aufgabe haben die Bürsten?", richtig: "Sie verbinden Spule und Kabel.", falsch: [WG("Sie reinigen den Motor von Staub.", "Bürsten in Motoren sind Kohlestücke, die schleifen. Was leiten sie?"), WG("Sie bremsen den Rotor.", "Die Bürsten sollen möglichst wenig reiben. Wozu sind sie dann da?")], hint: "Wie kommt der Strom von festen Kabeln in eine Spule, die sich dreht?", erklaerung: "Die Bürsten schleifen auf Kommutator oder Schleifringen und stellen den Kontakt zwischen festen Kabeln und drehender Spule her." },
  { frage: "Warum hat die Spule eines Motors einen Eisenkern?", richtig: "Das Magnetfeld wird stärker.", falsch: [WG("Der Rotor wird dadurch leichter.", "Eisen ist schwer. Welche Wirkung hat Eisen in einer Spule?"), WG("Eisen leitet den Strom besser als Kupfer.", "Der Strom fließt im Kupferdraht. Was macht das Eisen mit dem Magnetfeld?")], hint: "Was passiert mit dem Magnetfeld einer Spule, wenn Eisen darin steckt?", erklaerung: "Der Eisenkern verstärkt das Magnetfeld der Spule. Der Motor wird kräftiger." },
  { frage: "Warum dreht sich der Rotor eines Motors?", richtig: "Pole von Spule und Magnet ziehen sich an und stoßen sich ab.", falsch: [WG("Der Strom schiebt den Rotor mechanisch wie ein Wasserstrahl an.", "Der Strom fließt nur durch Drähte. Welche Kraft wirkt zwischen Spule und Magnet?"), WG("Der Dauermagnet dreht sich selbst und nimmt den Rotor mit.", "Der Dauermagnet steht meist fest. Was dreht sich, und warum?")], hint: "Die Spule wird zum Elektromagneten. Was tun gleiche und ungleiche Pole?", erklaerung: "Die stromdurchflossene Spule wird zum Elektromagneten. Ihre Pole werden vom Dauermagneten angezogen und abgestoßen, der Rotor dreht sich." },
  { frage: "Was geschieht in der Spule eines Generators, wenn sich der Magnet daneben dreht?", richtig: "Es entsteht eine Spannung.", falsch: [WG("Die Spule wird kalt.", "Durch die Drehung ändert sich das Magnetfeld in der Spule. Was entsteht dadurch?"), WG("Die Spule wird zum Dauermagneten.", "Das Magnetfeld in der Spule ändert sich ständig. Was entsteht dadurch zwischen den Enden?")], hint: "Ein sich änderndes Magnetfeld in einer Spule …?", erklaerung: "Ändert sich das Magnetfeld in der Spule, entsteht zwischen ihren Enden eine Spannung. Das nennt man Induktion." },
];
const aufbauS2 = pool2(AUFGABE_POOL);
const MG_VERGLEICH: Karte[] = [
  K("nimmt elektrische Energie auf", 0, "Welche Maschine braucht Strom, um sich zu drehen?"), K("gibt Bewegungsenergie ab", 0, "Welche Maschine treibt etwas an?"),
  K("ein Kommutator polt den Strom in der Spule um", 0, "In welcher Maschine muss der Strom umgepolt werden, damit der Rotor weiterläuft?"),
  K("nimmt Bewegungsenergie auf", 1, "Welche Maschine muss angetrieben werden?"), K("gibt elektrische Energie ab", 1, "Welche Maschine liefert Strom?"),
  K("Schleifringe leiten die Wechselspannung ab", 1, "In welcher Maschine entsteht eine Wechselspannung, die abgeleitet wird?"),
  K("hat Spule und Magnet", 2, "Fehlt eines davon bei einer der beiden Maschinen?"), K("wird beim Betrieb warm", 2, "Wird nur eine der beiden Maschinen warm?"),
  K("hat einen Rotor und einen Stator", 2, "Dreht sich nur in einer der beiden Maschinen etwas?"),
];
const aufbauS3 = korbAufgabe(["Motor", "Generator", "beide"], MG_VERGLEICH, 6, "Gilt die Aussage für den Motor, für den Generator oder für beide?",
  "Was geht in die Maschine hinein, was kommt heraus? Was haben beide gemeinsam?", "Motor und Generator haben denselben Aufbau. Sie unterscheiden sich darin, in welche Richtung die Energie umgewandelt wird.", "aufbau 3");

type Ind = "groesser" | "kleiner" | "null";
const IND_TEXT: Record<Ind, string> = { groesser: "Die Spannung wird größer.", kleiner: "Die Spannung wird kleiner.", null: "Es entsteht keine Spannung." };
const IND_SZENEN: Wahlszene<Ind>[] = [
  { s: "Die Kurbel des Generators wird schneller gedreht.", r: "groesser" }, { s: "Die Kurbel des Generators wird langsamer gedreht.", r: "kleiner" },
  { s: "Die Spule wird durch eine mit mehr Windungen ersetzt.", r: "groesser" }, { s: "Die Spule wird durch eine mit weniger Windungen ersetzt.", r: "kleiner" },
  { s: "Ein stärkerer Magnet wird eingebaut.", r: "groesser" }, { s: "Ein schwächerer Magnet wird eingebaut.", r: "kleiner" },
  { s: "Magnet und Spule stehen still nebeneinander.", r: "null" }, { s: "Der Eisenkern wird aus der Spule herausgenommen.", r: "kleiner" },
  { s: "Die Drehung wird gestoppt, der Magnet bleibt direkt vor der Spule stehen.", r: "null" },
];
const indS1 = zweiSzenen(IND_SZENEN, optionenSzene<Ind>("Wie ändert sich die Spannung des Generators?", IND_TEXT,
  { groesser: "Ändert sich das Magnetfeld in der Spule jetzt schneller oder stärker?", kleiner: "Ändert sich das Magnetfeld in der Spule jetzt langsamer oder schwächer?", null: "Ändert sich hier das Magnetfeld in der Spule überhaupt nicht mehr?" },
  "Je schneller, je mehr Windungen, je stärker der Magnet, desto größer die Spannung. Was ändert sich hier?",
  (sz) => (sz.r === "null" ? "Ohne Bewegung ändert sich das Magnetfeld in der Spule nicht. Es entsteht keine Spannung." : sz.r === "groesser" ? "Das Magnetfeld in der Spule ändert sich schneller oder stärker. Die Spannung wird größer." : "Das Magnetfeld in der Spule ändert sich langsamer oder schwächer. Die Spannung wird kleiner.")), "ind 1");
const sinusBild = (u: number, tMs: number, ymax: number, tmax: number): Content => ({ t: "coord", xMin: 0, xMax: tmax, xStep: tmax / 8, yMin: -ymax, yMax: ymax, yStep: ymax / 4, xLabel: "t in ms", yLabel: "U in V", grid: true,
  graphs: [{ fn: `${u}*sin(${r3((2 * Math.PI) / tMs)}*x)`, domain: [0, tmax] }] } as Content);
const indS2: Werk = (rng) => {
  const u = pick(rng, [2, 3, 4, 6]);
  const tMs = pick(rng, [20, 40, 50, 100, 200]);
  const tmax = 2 * tMs;
  const f = r3(1000 / tMs);
  return {
    intro: [T("Ein Oszilloskop zeigt die Spannung eines Generators, während er sich gleichmäßig dreht."), sinusBild(u, tMs, 8, tmax)],
    steps: [
      schritt("Lies den Höchstwert der Spannung ab.", [zahlFeld(u, "V", { label: "$U_\\mathrm{max} =$", tolerance: 0.5, fehler: [{ wert: 2 * u, frage: "Das ist der Abstand von ganz unten bis ganz oben. Wie hoch reicht die Kurve über die Nulllinie?" }] })],
        "Wie hoch reicht die Kurve über die Nulllinie?", `Die Kurve reicht bis ${u} V.`),
      schritt("Lies die Dauer einer vollen Schwingung ab.", [zahlFeld(tMs, "ms", { label: "$T =$", relTolerance: 0.05, fehler: [{ wert: tMs / 2, frage: "Das ist nur eine Halbwelle. Wann beginnt die Kurve wieder genauso?" }] })],
        "Eine volle Schwingung besteht aus einem Berg und einem Tal.", `Nach ${tMs} ms beginnt die Kurve wieder von vorn.`),
      schritt("Wie viele Umdrehungen macht der Generator in einer Sekunde?", [zahlFeld(f, "", { label: "$f =$", relTolerance: 0.02, units: ["Hz", "1/s"], fehler: [{ wert: tMs, frage: "Das ist die Dauer einer Umdrehung in Millisekunden. Wie viele passen in 1000 ms?" }] })],
        "Eine Umdrehung dauert eine Schwingungsdauer. Wie oft passt sie in eine Sekunde?", `f = 1000 ms : ${tMs} ms = ${deutsch(f)} Umdrehungen pro Sekunde.`),
    ],
    context: `ind 2 ${u} ${tMs}`,
  };
};
const indS3: Werk = (rng) => {
  const u = pick(rng, [2, 3, 4]);
  const tMs = pick(rng, [40, 50, 100]);
  const art = pick(rng, ["schnell2", "windung2", "windung3", "langsam2"] as const);
  const u2 = art === "schnell2" ? 2 * u : art === "windung2" ? 2 * u : art === "windung3" ? 3 * u : u / 2;
  const t2 = art === "schnell2" ? tMs / 2 : art === "langsam2" ? tMs * 2 : tMs;
  const text = { schnell2: "Der Generator wird doppelt so schnell gedreht.", windung2: "Die Spule wird durch eine mit doppelt so vielen Windungen ersetzt. Die Drehzahl bleibt gleich.", windung3: "Die Spule wird durch eine mit dreimal so vielen Windungen ersetzt. Die Drehzahl bleibt gleich.", langsam2: "Der Generator wird nur noch halb so schnell gedreht." }[art];
  return {
    intro: [T(`Ein Generator liefert eine Wechselspannung mit dem Höchstwert ${u} V. Eine Schwingung dauert ${tMs} ms. ${text}`), sinusBild(u, tMs, 12, 2 * tMs)],
    steps: [
      schritt("Wie groß ist jetzt der Höchstwert der Spannung?", [zahlFeld(u2, "V", { label: "$U_\\mathrm{max} =$", tolerance: 0.01, fehler: [{ wert: u, frage: "Ändert sich das Magnetfeld in der Spule jetzt schneller, oder hat die Spule mehr Windungen? Dann bleibt der Höchstwert nicht gleich." }] })],
        "Schneller drehen und mehr Windungen vergrößern die Spannung im selben Verhältnis.", `Der Höchstwert wird ${deutsch(u2)} V.`),
      schritt("Wie lange dauert jetzt eine Schwingung?", [zahlFeld(t2, "ms", { label: "$T =$", tolerance: 0.01, fehler: [{ wert: art === "schnell2" ? tMs * 2 : tMs / 2, frage: "Bei schnellerer Drehung ist eine Umdrehung früher fertig. Wird die Dauer dann länger?" }, ...(art.startsWith("windung") ? [{ wert: tMs / 2, frage: "Die Windungszahl ändert die Drehzahl nicht. Ändert sich dann die Dauer einer Umdrehung?" }] : [])] })],
        "Eine Schwingung dauert genau eine Umdrehung.", `Die Schwingungsdauer wird ${deutsch(t2)} ms${art.startsWith("windung") ? ", denn die Drehzahl bleibt gleich" : ""}.`),
    ],
    context: `ind 3 ${u} ${tMs} ${art}`,
  };
};

const wgMotorS1: Werk = (rng) => {
  const motor = rng() < 0.6;
  const pin = motor ? pick(rng, [40, 60, 100, 200, 500, 1200]) : pick(rng, [100, 200, 500, 1000]);
  const eta = pick(rng, [0.6, 0.7, 0.75, 0.8, 0.85, 0.9]);
  const pout = r2(pin * eta);
  return motor
    ? rechne({ kontext: `wgm 1 m ${pin} ${eta}`, aufgabe: `Ein Elektromotor nimmt ${pin} W elektrische Leistung auf und gibt ${deutsch(pout)} W mechanische Leistung ab. Wie groß ist sein Wirkungsgrad?`,
      gegeben: [G("P_mech", "mechanische Leistung", pout, "W"), G("P_el", "elektrische Leistung", pin, "W")], gesucht: ["η", "Wirkungsgrad", "%"], formel: fEta("P_mech", "P_el"), antwort: "Der Wirkungsgrad beträgt {wert}." }, 1, rng)
    : rechne({ kontext: `wgm 1 g ${pin} ${eta}`, aufgabe: `Ein Generator wird mit ${pin} W mechanischer Leistung angetrieben und gibt ${deutsch(pout)} W elektrische Leistung ab. Wie groß ist sein Wirkungsgrad?`,
      gegeben: [G("P_el", "elektrische Leistung", pout, "W"), G("P_mech", "mechanische Leistung", pin, "W")], gesucht: ["η", "Wirkungsgrad", "%"], formel: fEta("P_el", "P_mech"), antwort: "Der Wirkungsgrad beträgt {wert}." }, 1, rng);
};
const wgMotorS2: Werk = (rng) => {
  const pin = pick(rng, [200, 400, 500, 800, 1000, 1500]);
  const eta = pick(rng, [0.7, 0.75, 0.8, 0.85, 0.9]);
  const pout = r2(pin * eta), pv = r2(pin - pout);
  const geraet = pick(rng, ["Eine Bohrmaschine", "Ein Mixer", "Eine Pumpe", "Ein Rasenmäher mit Elektromotor"]);
  return {
    intro: [T(`${geraet} nimmt ${pin} W elektrische Leistung auf. Der Motor hat einen Wirkungsgrad von ${Math.round(eta * 100)} %.`)],
    steps: [
      schritt("Wie groß ist die mechanische Leistung?", [zahlFeld(pout, "W", { label: "$P_\\mathrm{mech} =$", relTolerance: 0.01, fehler: [{ wert: r2(pin / eta), frage: "Die abgegebene Leistung ist kleiner als die aufgenommene. Musst du dann teilen?" }, { wert: pv, frage: "Das ist der Teil, der zu thermischer Energie wird. Welcher Teil wird genutzt?" }] })],
        "P_mech = η · P_el", `P_mech = ${deutsch(eta)} · ${pin} W = ${deutsch(pout)} W`),
      schritt("Mit welcher Leistung gibt der Motor thermische Energie an die Umgebung ab?", [zahlFeld(pv, "W", { label: "$P_\\mathrm{th} =$", relTolerance: 0.01, fehler: [{ wert: pout, frage: "Das ist die genutzte Leistung. Was bleibt von der aufgenommenen Leistung übrig?" }] })],
        "Die aufgenommene Leistung teilt sich auf: genutzt und thermisch.", `P_th = ${pin} W − ${deutsch(pout)} W = ${deutsch(pv)} W`),
    ],
    context: `wgm 2 ${pin} ${eta} ${geraet.slice(0, 8)}`,
  };
};
const wgMotorS3: Werk = (rng) => {
  const v = pick(rng, [2, 5, 10, 20]);
  const h = pick(rng, [10, 20, 25, 40, 50]);
  const eta = pick(rng, [0.8, 0.85, 0.9]);
  const pw = v * 1000 * 10 * h;
  const pel = r3(pw * eta);
  const kW = (x: number) => r3(x / 1000);
  return {
    intro: [T(`In einem Wasserkraftwerk fallen in jeder Sekunde ${v} m³ Wasser (${deutsch(v * 1000)} kg) ${h} m tief auf die Turbine. Turbine und Generator haben zusammen einen Wirkungsgrad von ${Math.round(eta * 100)} %. Rechne mit g = 10 N/kg.`)],
    steps: [
      schritt("Wie viel Höhenenergie gibt das Wasser in jeder Sekunde ab?", [zahlFeld(kW(pw), "kW", { label: "$P_\\mathrm{Wasser} =$", relTolerance: 0.01, fehler: [{ wert: kW(pw / 10), frage: "E = m · g · h. Hast du g vergessen?" }] })],
        "Höhenenergie E = m · g · h, und das in jeder Sekunde.", `E = ${deutsch(v * 1000)} kg · 10 N/kg · ${h} m = ${deutsch(pw)} J in jeder Sekunde, also ${deutsch(kW(pw))} kW.`),
      schritt("Welche elektrische Leistung gibt der Generator ab?", [zahlFeld(kW(pel), "kW", { label: "$P_\\mathrm{el} =$", relTolerance: 0.02, fehler: [{ wert: kW(pw / eta), frage: "Die elektrische Leistung ist kleiner als die Leistung des Wassers. Musst du dann teilen?" }] })],
        "P_el = η · P_Wasser", `P_el = ${deutsch(eta)} · ${deutsch(kW(pw))} kW ≈ ${deutsch(kW(pel))} kW`),
    ],
    context: `wgm 3 ${v} ${h} ${eta}`,
  };
};

const QUELLEN: Karte[] = [
  K("Batterie", 0, "Bleiben Plus- und Minuspol einer Batterie immer gleich?"), K("Akku im Handy", 0, "Bleiben Plus- und Minuspol eines Akkus immer gleich?"),
  K("Solarzelle", 0, "Bleiben Plus- und Minuspol einer Solarzelle gleich?"), K("Ausgang eines Handy-Ladegeräts", 0, "Wozu ist der Gleichrichter im Ladegerät da?"),
  K("Steckdose", 1, "Wie oft wechselt die Polung der Steckdose in einer Sekunde?"), K("Fahrraddynamo", 1, "Ein Dynamo dreht einen Magneten an einer Spule vorbei. Was entsteht dabei?"),
  K("Generator im Kraftwerk", 1, "Was liefert ein drehender Generator ohne Kommutator?"), K("Ausgang eines Transformators", 1, "Ein Transformator arbeitet nur mit Wechselspannung. Was gibt er ab?"),
];
const wsS1 = korbAufgabe(["Gleichspannung", "Wechselspannung"], QUELLEN, 6, "Liefert die Quelle Gleichspannung oder Wechselspannung?",
  "Bleibt die Polung immer gleich, oder wechselt sie ständig?", "Batterien, Akkus, Solarzellen und Ladegeräte liefern Gleichspannung. Steckdose, Dynamo, Generatoren und Transformatoren liefern Wechselspannung.", "ws 1");
const wsS2: Werk = (rng) => {
  const tMs = pick(rng, [10, 20, 25, 40, 50]);
  const u = pick(rng, [5, 10, 15, 20]);
  const f = r3(1000 / tMs);
  return {
    intro: [T("Das Bild zeigt den Verlauf einer Wechselspannung."), sinusBild(u, tMs, 25, 2 * tMs)],
    steps: [
      schritt("Lies die Periodendauer ab.", [zahlFeld(tMs, "ms", { label: "$T =$", relTolerance: 0.05, fehler: [{ wert: tMs / 2, frage: "Das ist eine Halbwelle. Wann wiederholt sich die Kurve vollständig?" }] })], "Nach welcher Zeit wiederholt sich die Kurve genau?", `Die Kurve wiederholt sich nach ${tMs} ms.`),
      schritt("Berechne die Frequenz.", [zahlFeld(f, "Hz", { label: "$f =$", relTolerance: 0.02, fehler: [{ wert: tMs, frage: "f = 1 : T. Hast du in Sekunden gerechnet?" }, { wert: r3(1 / tMs), frage: "Die Periodendauer muss in Sekunden stehen. Wie viele Sekunden sind es?" }] })],
        "f = 1 : T, die Periodendauer in Sekunden.", `f = 1 : ${deutsch(tMs / 1000)} s = ${deutsch(f)} Hz`),
      schritt(`Unser Stromnetz hat 50 Hz. Ist diese Spannung schneller oder langsamer?`, [wahl(rng, f > 50 ? "schneller als die Netzspannung" : f < 50 ? "langsamer als die Netzspannung" : "genauso schnell wie die Netzspannung", [
        ...(f > 50 ? [] : [WG("schneller als die Netzspannung", `Vergleiche ${deutsch(f)} Hz mit 50 Hz.`)]),
        ...(f < 50 ? [] : [WG("langsamer als die Netzspannung", `Vergleiche ${deutsch(f)} Hz mit 50 Hz.`)]),
        ...(f === 50 ? [] : [WG("genauso schnell wie die Netzspannung", `Vergleiche ${deutsch(f)} Hz mit 50 Hz.`)]),
      ])], "Mehr Schwingungen pro Sekunde heißt schneller.", `${deutsch(f)} Hz ${f > 50 ? "ist mehr" : f < 50 ? "ist weniger" : "ist genauso viel"} als 50 Hz.`.replace("genauso viel als", "genauso viel wie")),
    ],
    context: `ws 2 ${tMs} ${u}`,
  };
};
const GERAETE_WS: Karte[] = [
  K("Wasserkocher", 0, "Ein Heizdraht wird bei jeder Stromrichtung warm. Braucht er Gleichspannung?"), K("Toaster", 0, "Ein Heizdraht wird bei jeder Stromrichtung warm."),
  K("Glühlampe", 0, "Ein Glühfaden leuchtet bei jeder Stromrichtung."), K("Bügeleisen", 0, "Ein Heizdraht wird bei jeder Stromrichtung warm."),
  K("Handy", 1, "Ein Akku muss mit gleicher Stromrichtung geladen werden."), K("Laptop", 1, "Chips und Akku brauchen eine feste Polung."),
  K("LED-Lampe", 1, "Eine LED leuchtet nur in Durchlassrichtung. Was braucht sie dann?"), K("Spielkonsole", 1, "Chips brauchen eine feste Polung."),
];
const wsS3 = korbAufgabe(["funktioniert direkt mit Wechselspannung", "braucht ein Netzteil für Gleichspannung"], GERAETE_WS, 6, "Welches Gerät kann direkt an der Steckdose arbeiten, welches braucht ein Netzteil?",
  "Wird nur etwas warm, oder gibt es Chips, Akkus oder Dioden?", "Heizdrähte und Glühfäden arbeiten bei jeder Stromrichtung. Geräte mit Chips, Akkus oder LEDs brauchen Gleichspannung, die ein Netzteil mit Gleichrichter liefert.", "ws 3");

// ---------------------------------------------------------------------------
// 2.6 Der Transformator

const TRAFO_POOL: Frage[] = [
  { frage: "Was macht ein Transformator?", richtig: "Er ändert die Höhe einer Wechselspannung.", falsch: [WG("Er erzeugt elektrische Energie.", "Der Transformator braucht selbst eine Quelle. Kann er Energie erzeugen?"), WG("Er macht aus Wechselspannung Gleichspannung.", "Das macht ein Gleichrichter. Was ändert der Transformator?")], hint: "Am Eingang und am Ausgang liegt Wechselspannung. Was ist verschieden?", erklaerung: "Ein Transformator überträgt elektrische Energie von der Primär- auf die Sekundärspule und ändert dabei die Höhe der Wechselspannung." },
  { frage: "Kann ein Transformator mehr Energie abgeben, als er aufnimmt?", richtig: "Nein, höchstens gleich viel.", falsch: [WG("Ja, wenn er hochtransformiert.", "Beim Hochtransformieren wird die Spannung größer. Was passiert dann mit dem Strom?"), WG("Ja, wenn der Eisenkern groß ist.", "Der Eisenkern speichert keine Energie. Woher sollte die zusätzliche Energie kommen?")], hint: "Energie kann nicht aus dem Nichts entstehen.", erklaerung: "Der Transformator gibt höchstens so viel Energie ab, wie er aufnimmt. Ein Teil wird immer zu thermischer Energie." },
  { frage: "Was bleibt beim Transformator gleich?", richtig: "die Frequenz der Wechselspannung", falsch: [WG("die Höhe der Spannung", "Genau die soll sich ändern. Was bleibt gleich?"), WG("die Stromstärke", "Wird die Spannung größer, wird der Strom kleiner. Was bleibt gleich?")], hint: "Das Magnetfeld im Kern ändert sich im Takt der Primärspannung.", erklaerung: "Die Frequenz bleibt gleich, denn das Magnetfeld im Kern ändert sich im Takt der Primärspannung." },
  { frage: "Wie gelangt die Energie von der Primärspule zur Sekundärspule?", richtig: "über das wechselnde Magnetfeld im Eisenkern", falsch: [WG("über einen Draht zwischen den Spulen", "Die beiden Spulen sind elektrisch nicht verbunden. Was verbindet sie?"), WG("über die Luft durch Funken", "Im Transformator gibt es keine Funken. Was steckt in beiden Spulen?")], hint: "Die Spulen sind nicht durch Drähte verbunden. Was steckt in beiden?", erklaerung: "Die Primärspule erzeugt im Eisenkern ein wechselndes Magnetfeld. Es durchsetzt die Sekundärspule und erzeugt dort eine Spannung." },
  { frage: "Was liefert ein Transformator an der Sekundärspule?", richtig: "eine Wechselspannung", falsch: [WG("eine Gleichspannung", "Das Magnetfeld im Kern wechselt ständig. Was entsteht dann in der Sekundärspule?"), WG("gar keine Spannung", "Das wechselnde Magnetfeld durchsetzt die Sekundärspule. Was entsteht dort?")], hint: "Das Magnetfeld im Kern wechselt im Takt der Primärspannung.", erklaerung: "Das wechselnde Magnetfeld erzeugt in der Sekundärspule eine Wechselspannung derselben Frequenz." },
  { frage: "Warum ist ein Transformator nicht direkt an einen Akku anschließbar?", richtig: "Der Akku liefert Gleichspannung.", falsch: [WG("Der Akku liefert zu viel Energie.", "Die Energiemenge ist nicht das Problem. Welche Spannung braucht ein Transformator?"), WG("Der Akku ist zu klein.", "Auch ein großer Akku hilft nicht. Welche Art Spannung liefert er?")], hint: "Welche Art von Spannung braucht der Transformator?", erklaerung: "Ein Akku liefert Gleichspannung. Das Magnetfeld im Kern ändert sich dann nicht, und an der Sekundärspule entsteht keine Spannung." },
];
const trafoS1 = pool2(TRAFO_POOL);
const TRAFO_KETTE_NACH: Frage[] = [
  { frage: "Welche Station der Kette braucht unbedingt eine Wechselspannung?", richtig: "das Magnetfeld im Kern", falsch: [WG("die Sekundärspule mit dem Gerät", "Die Sekundärspule bekommt ihre Spannung vom Magnetfeld. Was muss sich dafür ändern?"), WG("das Gerät am Ausgang des Transformators", "Manche Geräte arbeiten auch mit Gleichspannung. Welche Station im Transformator braucht die Änderung?")], hint: "Eine Spannung entsteht in der Sekundärspule nur, wenn sich etwas ändert. Was?", erklaerung: "Nur eine Wechselspannung erzeugt ein wechselndes Magnetfeld im Kern. Ohne Änderung des Feldes entsteht in der Sekundärspule keine Spannung." },
  { frage: "Welche Station der Kette überträgt die Energie ohne Draht?", richtig: "das Magnetfeld im Kern", falsch: [WG("die Primärspule aus Kupferdraht", "Die Primärspule besteht aus Draht und ist an die Steckdose angeschlossen. Was überbrückt die Lücke zur anderen Spule?"), WG("die Sekundärspule aus Kupferdraht", "Die Sekundärspule ist mit dem Gerät durch Drähte verbunden. Was verbindet sie mit der Primärspule?")], hint: "Die beiden Spulen sind nicht durch Drähte verbunden.", erklaerung: "Zwischen den Spulen gibt es keinen Draht. Das wechselnde Magnetfeld im Kern überträgt die Energie." },
  { frage: "An welcher Station der Kette wird ein Teil der Energie zu thermischer Energie?", richtig: "an allen drei Stationen im Transformator", falsch: [WG("nur am Gerät am Ausgang", "Auch der Transformator selbst wird warm. Wo fließen in ihm Ströme?"), WG("nirgends, der Transformator wird nicht warm", "Ein Transformator wird beim Betrieb warm. Woher kommt die Wärme?")], hint: "Ströme fließen in beiden Spulen und als Wirbelströme im Kern.", erklaerung: "Beide Spulen erwärmen sich durch den Strom, der Kern durch Wirbelströme. An allen drei Stationen wird ein Teil zu thermischer Energie." },
  { frage: "Was ändert sich, wenn die Sekundärspule mehr Windungen bekommt?", richtig: "Die Spannung am Ausgang wird größer.", falsch: [WG("Das Magnetfeld im Kern wird schwächer.", "Das Magnetfeld kommt von der Primärspule. Was ändert eine größere Windungszahl auf der Sekundärseite?"), WG("Die Frequenz am Ausgang wird größer.", "Die Frequenz kommt von der Quelle. Was ändert die Windungszahl?")], hint: "Die Spannungen verhalten sich wie die Windungszahlen.", erklaerung: "Mehr Windungen auf der Sekundärseite bedeuten eine größere Sekundärspannung." },
];
const TRAFO_KETTE = ["elektrische Energie aus der Steckdose", "Primärspule", "wechselndes Magnetfeld im Eisenkern", "Sekundärspule", "elektrische Energie für das Gerät"];
const trafoS2 = reiheAufgabe(TRAFO_KETTE, "Bringe die Stationen der Energieübertragung im Transformator in die richtige Reihenfolge.", "vom Eingang zum Ausgang", "Wo kommt die Energie an, wie gelangt sie zur anderen Spule?", "Die Primärspule erzeugt ein wechselndes Magnetfeld im Kern, das in der Sekundärspule eine Spannung erzeugt.", "trafo 2", 4, TRAFO_KETTE_NACH);
const trafoS3: Werk = (rng) => {
  const p1 = pick(rng, [20, 50, 100, 200, 500, 1000]);
  const eta = pick(rng, [0.9, 0.92, 0.95, 0.96, 0.98]);
  const p2 = r2(p1 * eta), pv = r2(p1 - p2);
  return {
    intro: [T(`Ein Transformator nimmt ${p1} W auf und gibt ${deutsch(p2)} W an ein Gerät ab.`)],
    steps: [
      schritt("Mit welcher Leistung gibt der Transformator thermische Energie ab?", [zahlFeld(pv, "W", { label: "$P_\\mathrm{th} =$", tolerance: 0.01, fehler: [{ wert: p2, frage: "Das ist die Leistung für das Gerät. Wie viel bleibt übrig?" }] })], "Aufgenommen = abgegeben + thermisch", `P_th = ${p1} W − ${deutsch(p2)} W = ${deutsch(pv)} W`),
      schritt("Wodurch entsteht diese thermische Energie?", [wahl(rng, "durch Ströme in den Kupferdrähten und im Eisenkern", [
        WG("durch den Schall, den der Transformator abgibt", "Ein Brummen ist nur sehr wenig Energie. Wo fließen Ströme, die etwas erwärmen?"),
        WG("durch die Luft, die den Transformator heizt", "Der Transformator wird wärmer als die Luft. Wo entsteht die Wärme in ihm?"),
      ])], "Wo fließen im Transformator Ströme?", "Die Ströme in den Spulen erwärmen die Kupferdrähte. Im Eisenkern entstehen Wirbelströme, die ihn erwärmen. Deshalb besteht der Kern aus dünnen, voneinander isolierten Blechen."),
    ],
    context: `trafo 3 ${p1} ${eta}`,
  };
};
const TRAFO_TEILE = [
  { links: "Primärspule", rechts: "Spule, an der die Eingangsspannung liegt" }, { links: "Sekundärspule", rechts: "Spule, an die das Gerät angeschlossen ist" },
  { links: "Eisenkern", rechts: "führt das Magnetfeld von einer Spule zur anderen" }, { links: "Bleche des Kerns", rechts: "verringern die Erwärmung durch Wirbelströme" },
  { links: "Windungszahl", rechts: "bestimmt das Verhältnis der Spannungen" }, { links: "Isolierlack am Draht", rechts: "verhindert Kurzschlüsse zwischen den Windungen" },
  { links: "Wechselspannung an der Primärspule", rechts: "sorgt für ein ständig wechselndes Magnetfeld" }, { links: "Spule mit wenigen dicken Windungen", rechts: "Seite mit kleiner Spannung und großem Strom" },
];
const trafoAufbauS1 = paarAufgabe(TRAFO_TEILE, "Ordne jedem Teil des Transformators seine Aufgabe zu.", "Wo kommt die Energie an, wo geht sie hinaus, was verbindet die Spulen?", "Zwei Spulen auf einem gemeinsamen Eisenkern bilden einen Transformator.", "trafo aufbau 1");
type TrafoU = "ja" | "nein" | "kurz";
const GLEICH_SZENEN: Wahlszene<TrafoU>[] = [
  { s: "An die Primärspule wird eine Wechselspannung gelegt.", r: "ja" }, { s: "An die Primärspule wird eine Batterie angeschlossen, und es wird eine Minute gewartet.", r: "nein" },
  { s: "Eine Batterie an der Primärspule wird gerade eingeschaltet.", r: "kurz" }, { s: "An der Primärspule liegt die Gleichspannung eines Netzgeräts, die sich nicht ändert.", r: "nein" },
  { s: "Eine Batterie an der Primärspule wird gerade abgeschaltet.", r: "kurz" }, { s: "An der Primärspule liegt die Spannung eines Fahrraddynamos.", r: "ja" },
  { s: "An der Primärspule liegt die Netzspannung aus der Steckdose.", r: "ja" },
];
const trafoAufbauS2 = zweiSzenen(GLEICH_SZENEN, optionenSzene<TrafoU>("Entsteht an der Sekundärspule eine Spannung?",
  { ja: "Ja, die ganze Zeit über.", nein: "Nein, überhaupt nicht.", kurz: "Nur in diesem Augenblick." },
  { ja: "Eine Spannung entsteht nur, solange sich das Magnetfeld ändert. Ändert es sich hier ständig?", nein: "Ändert sich das Magnetfeld im Kern hier gerade?", kurz: "Ist das ein einzelner Augenblick, in dem sich das Magnetfeld ändert, oder ein Dauerzustand?" },
  "An der Sekundärspule entsteht nur dann eine Spannung, wenn sich das Magnetfeld im Kern ändert.",
  (sz) => (sz.r === "ja" ? "Die Wechselspannung ändert das Magnetfeld ständig. An der Sekundärspule entsteht dauernd eine Spannung." : sz.r === "nein" ? "Eine gleichbleibende Spannung erzeugt ein gleichbleibendes Magnetfeld. Es ändert sich nichts, also entsteht keine Spannung." : "Beim Ein- und Ausschalten ändert sich das Magnetfeld kurz. Nur in diesem Augenblick entsteht eine Spannung.")), "trafo aufbau 2");
const KERN_POOL: Frage[] = [
  { frage: "Aus einem Transformator wird der Eisenkern herausgenommen. Was geschieht mit der Sekundärspannung?", richtig: "Sie wird viel kleiner.", falsch: [WG("Sie wird deutlich größer.", "Ohne Kern geht ein großer Teil des Magnetfelds an der Sekundärspule vorbei. Wird die Spannung dann größer?"), WG("Sie bleibt gleich.", "Der Kern führt das Magnetfeld zur Sekundärspule. Ändert sich nichts, wenn er fehlt?")], hint: "Welche Aufgabe hat der Eisenkern für das Magnetfeld?", erklaerung: "Der Eisenkern führt das Magnetfeld durch beide Spulen. Ohne Kern erreicht nur ein kleiner Teil die Sekundärspule, die Spannung wird viel kleiner." },
  { frage: "Der Eisenkern ist nicht geschlossen, sondern hat einen Spalt. Was folgt daraus?", richtig: "Die Sekundärspannung wird kleiner.", falsch: [WG("Die Sekundärspannung wird größer.", "Am Spalt tritt ein Teil des Magnetfelds aus. Erreicht dann mehr oder weniger die Sekundärspule?"), WG("Der Transformator arbeitet jetzt mit Gleichspannung.", "Ein Spalt ändert nichts daran, dass sich das Magnetfeld ändern muss. Was ändert er?")], hint: "Was passiert mit dem Magnetfeld an einem Spalt im Kern?", erklaerung: "Am Spalt tritt ein Teil des Magnetfelds aus und geht an der Sekundärspule vorbei. Die Sekundärspannung wird kleiner." },
  { frage: "Warum besteht der Eisenkern aus vielen dünnen, isolierten Blechen?", richtig: "So wird er durch Wirbelströme weniger warm.", falsch: [WG("So wird er leichter zu tragen.", "Viele Bleche wiegen zusammen fast so viel wie ein Block. Welche Ströme werden durch die Isolierung unterbrochen?"), WG("So leitet er den Strom zwischen den Spulen.", "Die Spulen sind elektrisch nicht verbunden. Welche Ströme im Kern sollen verhindert werden?")], hint: "Im Eisen selbst entstehen Ströme. Was soll die Isolierung zwischen den Blechen verhindern?", erklaerung: "Das wechselnde Magnetfeld erzeugt im Eisen Wirbelströme. Isolierte Bleche unterbrechen sie, der Kern wird weniger warm." },
  { frage: "Statt Eisen wird ein Holzklotz als Kern verwendet. Was ändert sich?", richtig: "Die Sekundärspannung wird sehr klein.", falsch: [WG("Nichts, Holz und Eisen wirken gleich.", "Holz ist nicht magnetisch. Kann es das Magnetfeld führen?"), WG("Die Sekundärspannung wird größer.", "Holz verstärkt kein Magnetfeld. Wie viel des Feldes erreicht dann die Sekundärspule?")], hint: "Kann Holz ein Magnetfeld führen wie Eisen?", erklaerung: "Holz ist nicht magnetisch und führt das Magnetfeld nicht. Es wirkt wie ein fehlender Kern, die Sekundärspannung wird sehr klein." },
  { frage: "Welcher Kern eignet sich am besten für einen Transformator?", richtig: "ein geschlossener Kern aus Eisenblechen", falsch: [WG("ein offener Kern aus massivem Kupfer", "Kupfer ist nicht magnetisch. Kann es das Magnetfeld führen?"), WG("ein geschlossener Kern aus massivem Eisen", "In massivem Eisen entstehen große Wirbelströme. Was passiert dann mit dem Kern?")], hint: "Der Kern soll das Feld führen und sich wenig erwärmen.", erklaerung: "Ein geschlossener Kern führt das ganze Magnetfeld durch beide Spulen. Isolierte Bleche halten die Wirbelströme klein." },
  { frage: "Die Sekundärspule wird vom Eisenkern genommen und daneben gelegt. Was misst man?", richtig: "eine viel kleinere Spannung", falsch: [WG("eine deutlich größere Spannung", "Neben dem Kern geht das meiste Magnetfeld an der Spule vorbei. Wird die Spannung dann größer?"), WG("genau dieselbe Spannung wie vorher", "Das Magnetfeld wird im Kern geführt. Erreicht es die Spule noch genauso?")], hint: "Wo verläuft das Magnetfeld, wenn ein Eisenkern da ist?", erklaerung: "Das Magnetfeld verläuft fast ganz im Eisenkern. Liegt die Spule daneben, erreicht sie nur ein kleiner Teil. Die Spannung wird viel kleiner." },
];
const trafoAufbauS3 = pool2(KERN_POOL);

const fTrafoU2 = () => F("U_1 / U_2 = N_1 / N_2", "N_1/N_2", ["U_1", "U_2", "N_1", "N_2"], [
  { gleichung: "U_2 = U_1 · N_1 / N_2", grund: "Mehr Windungen auf der Sekundärseite geben mehr Spannung. Passt das, wenn N_2 im Nenner steht?" },
  { gleichung: "U_2 = N_2 / N_1", grund: "Das Verhältnis der Windungszahlen allein ist keine Spannung. Womit musst du es noch multiplizieren?" },
], "U_1*N_2/N_1", "Die Spannungen verhalten sich wie die Windungszahlen.");
const fTrafoN2 = () => F("U_1 / U_2 = N_1 / N_2", "N_1/N_2", ["U_1", "U_2", "N_1", "N_2"], [
  { gleichung: "N_2 = N_1 · U_1 / U_2", grund: "Eine kleinere Sekundärspannung braucht weniger Windungen. Passt das, wenn U_2 im Nenner steht?" },
  { gleichung: "N_2 = U_2 / U_1", grund: "Das Verhältnis der Spannungen allein ist keine Windungszahl. Womit musst du es noch multiplizieren?" },
], "N_1*U_2/U_1", "Die Windungszahlen verhalten sich wie die Spannungen.");
const fTrafoU1 = () => F("U_1 / U_2 = N_1 / N_2", "N_1/N_2", ["U_1", "U_2", "N_1", "N_2"], [
  { gleichung: "U_1 = U_2 · N_2 / N_1", grund: "Die Primärseite mit mehr Windungen braucht mehr Spannung. Passt das, wenn N_1 im Nenner steht?" },
  { gleichung: "U_1 = N_1 / N_2", grund: "Das Verhältnis der Windungszahlen allein ist keine Spannung. Womit musst du es noch multiplizieren?" },
], "U_2*N_1/N_2", "Die Spannungen verhalten sich wie die Windungszahlen.");
const WINDUNGEN: [number, number][] = [[1000, 100], [600, 300], [400, 1200], [500, 50], [300, 900], [1200, 60], [200, 1000], [800, 200], [1500, 75], [250, 500]];
const spannS1: Werk = (rng) => {
  const steps = sample(rng, WINDUNGEN, 2).map(([n1, n2]) => {
    const hoch = n2 > n1;
    return schritt(`Ein Transformator hat ${n1} Windungen auf der Primärspule und ${n2} auf der Sekundärspule. Was macht er mit der Spannung?`, [wahl(rng, hoch ? `Er transformiert hoch, um den Faktor ${deutsch(n2 / n1)}.` : `Er transformiert herunter, um den Faktor ${deutsch(n1 / n2)}.`, [
      WG(hoch ? `Er transformiert herunter, um den Faktor ${deutsch(n2 / n1)}.` : `Er transformiert hoch, um den Faktor ${deutsch(n1 / n2)}.`, "Auf welcher Seite sind mehr Windungen? Dort ist die Spannung größer."),
      WG(hoch ? `Er transformiert hoch, um den Faktor ${deutsch(n2 - n1)}.` : `Er transformiert herunter, um den Faktor ${deutsch(n1 - n2)}.`, "Die Spannungen verhalten sich wie die Windungszahlen. Bildet man dann einen Unterschied oder ein Verhältnis?"),
    ])], "Mehr Windungen auf der Sekundärseite heißt höhere Sekundärspannung. Um welchen Faktor?", `${n2} : ${n1} = ${deutsch(n2 / n1)}. ${hoch ? `Die Spannung wird ${deutsch(n2 / n1)}-mal so groß.` : `Die Spannung sinkt auf den ${deutsch(n1 / n2)}. Teil.`}`);
  });
  return { intro: [], steps, context: `spann 1 ${steps.map((s) => s.instruction.slice(30, 75)).join("|")}` };
};
const spannS2: Werk = (rng) => {
  const [n1, n2] = pick(rng, WINDUNGEN);
  const u1 = pick(rng, [6, 12, 24, 30, 230]);
  return rechne({
    kontext: `spann 2 ${n1} ${n2} ${u1}`,
    aufgabe: `Ein Transformator hat ${n1} Windungen auf der Primärspule und ${n2} auf der Sekundärspule. An der Primärspule liegen ${u1} V. Welche Spannung liegt an der Sekundärspule?`,
    gegeben: [G("U_1", "Primärspannung", u1, "V"), G("N_1", "Primärwindungen", n1, ""), G("N_2", "Sekundärwindungen", n2, "")],
    gesucht: ["U_2", "Sekundärspannung", "V"], formel: fTrafoU2(), antwort: "An der Sekundärspule liegen {wert}.",
  }, 2, rng);
};
const spannS3: Werk = (rng) => {
  if (rng() < 0.5) {
    const n1 = pick(rng, [460, 920, 1150, 2300]);
    const u2 = pick(rng, [5, 6, 12, 23, 46]);
    const u1 = 230;
    return rechne({
      kontext: `spann 3 n ${n1} ${u2}`,
      aufgabe: `Ein Netzteil soll aus ${u1} V eine Spannung von ${u2} V machen. Die Primärspule hat ${n1} Windungen. Wie viele Windungen braucht die Sekundärspule?`,
      gegeben: [G("U_1", "Primärspannung", u1, "V"), G("U_2", "Sekundärspannung", u2, "V"), G("N_1", "Primärwindungen", n1, "")],
      gesucht: ["N_2", "Sekundärwindungen", ""], formel: fTrafoN2(), antwort: "Die Sekundärspule braucht {wert} Windungen.",
    }, 3, rng);
  }
  const [n1, n2] = pick(rng, WINDUNGEN);
  const u2 = pick(rng, [12, 24, 60, 120]);
  return rechne({
    kontext: `spann 3 u ${n1} ${n2} ${u2}`,
    aufgabe: `An der Sekundärspule eines Transformators (${n2} Windungen) werden ${u2} V gemessen. Die Primärspule hat ${n1} Windungen. Welche Spannung liegt an der Primärspule?`,
    gegeben: [G("U_2", "Sekundärspannung", u2, "V"), G("N_1", "Primärwindungen", n1, ""), G("N_2", "Sekundärwindungen", n2, "")],
    gesucht: ["U_1", "Primärspannung", "V"], formel: fTrafoU1(), antwort: "An der Primärspule liegen {wert}.",
  }, 3, rng);
};

const fIPU = () => F("I = P / U", "P/U", ["I", "P", "U"], [
  { gleichung: "I = P · U", grund: "Bei größerer Spannung braucht man für dieselbe Leistung weniger Strom. Passt das, wenn U im Zähler steht?" },
  { gleichung: "I = U / P", grund: "Bei größerer Leistung braucht man mehr Strom. Passt das, wenn P im Nenner steht?" },
], undefined, "Welche Formel verbindet Leistung, Spannung und Stromstärke? Nach welcher Größe ist gefragt?");
const leistS1: Werk = (rng) => {
  const p = pick(rng, [12, 24, 46, 60, 115, 230, 460]);
  const u2 = pick(rng, [6, 12, 23, 24]);
  return rechne({
    kontext: `leist 1 ${p} ${u2}`,
    aufgabe: `Ein idealer Transformator gibt an der Sekundärspule bei ${u2} V eine Leistung von ${p} W ab. Wie groß ist der Strom in der Sekundärspule?`,
    gegeben: [G("P", "Leistung", p, "W"), G("U", "Sekundärspannung", u2, "V")],
    gesucht: ["I", "Stromstärke", "A"], formel: fIPU(), antwort: "In der Sekundärspule fließen {wert}.",
  }, 1, rng);
};
const fI2 = () => F("U_1 · I_1 = U_2 · I_2", "U_1*I_1/U_2", ["U_1", "I_1", "U_2", "I_2"], [
  { gleichung: "I_2 = U_2 · I_1 / U_1", grund: "Bei kleinerer Sekundärspannung muss für dieselbe Leistung mehr Strom fließen. Passt das, wenn U_2 im Zähler steht?" },
  { gleichung: "I_2 = I_1", grund: "Die Spannungen sind verschieden. Kann dann bei gleicher Leistung auch der Strom gleich sein?" },
], "U_1*I_1/U_2", "Was gilt beim idealen Transformator für die Leistung auf beiden Seiten?");
const leistS2: Werk = (rng) => {
  const u1 = 230;
  const i1 = pick(rng, [0.1, 0.2, 0.5, 1, 2]);
  const u2 = pick(rng, [6, 12, 23, 46, 115]);
  return rechne({
    kontext: `leist 2 ${i1} ${u2}`,
    aufgabe: `Ein idealer Transformator liegt an ${u1} V, in der Primärspule fließen ${deutsch(i1)} A. An der Sekundärspule liegen ${u2} V. Wie groß ist der Sekundärstrom?`,
    gegeben: [G("U_1", "Primärspannung", u1, "V"), G("I_1", "Primärstrom", i1, "A"), G("U_2", "Sekundärspannung", u2, "V")],
    gesucht: ["I_2", "Sekundärstrom", "A"], formel: fI2(), antwort: "In der Sekundärspule fließen {wert}.", zusammen: true,
  }, 2, rng);
};
const leistS3: Werk = (rng) => {
  const u1 = 230;
  const i1 = pick(rng, [0.2, 0.4, 0.5, 1, 2]);
  const eta = pick(rng, [0.9, 0.92, 0.95]);
  const u2 = pick(rng, [12, 23, 46]);
  const p1 = r2(u1 * i1), p2 = r2(p1 * eta), pv = r2(p1 - p2), i2 = r3(p2 / u2);
  return {
    intro: [T(`Ein Transformator liegt an ${u1} V und nimmt ${deutsch(i1)} A auf. Sein Wirkungsgrad ist ${Math.round(eta * 100)} %. An der Sekundärspule liegen ${u2} V.`)],
    steps: [
      schritt("Welche Leistung gibt der Transformator ab?", [zahlFeld(p2, "W", { label: "$P_2 =$", relTolerance: 0.01, fehler: [{ wert: p1, frage: "Das ist die aufgenommene Leistung. Welcher Anteil kommt bei 90 % und mehr an?" }] })],
        "Berechne zuerst P_1 = U_1 · I_1, dann P_2 = η · P_1.", `P_1 = ${u1} V · ${deutsch(i1)} A = ${deutsch(p1)} W\nP_2 = ${deutsch(eta)} · ${deutsch(p1)} W = ${deutsch(p2)} W`),
      schritt("Wie groß ist die Leistung, mit der thermische Energie abgegeben wird?", [zahlFeld(pv, "W", { label: "$P_\\mathrm{th} =$", relTolerance: 0.02 })], "P_th = P_1 − P_2", `P_th = ${deutsch(p1)} W − ${deutsch(p2)} W = ${deutsch(pv)} W`),
      schritt("Wie groß ist der Sekundärstrom?", [zahlFeld(i2, "A", { label: "$I_2 =$", relTolerance: 0.02, fehler: [{ wert: r3(p1 / u2), frage: "Rechnest du mit der aufgenommenen Leistung? An der Sekundärspule kommt nur P_2 an." }] })], "I_2 = P_2 : U_2", `I_2 = ${deutsch(p2)} W : ${u2} V ≈ ${deutsch(i2)} A`),
    ],
    context: `leist 3 ${i1} ${eta} ${u2}`,
  };
};

const ANWENDUNG = [
  { links: "Handy-Ladegerät", rechts: "macht aus 230 V eine Spannung von wenigen Volt" }, { links: "Schweißgerät", rechts: "liefert bei kleiner Spannung einen sehr großen Strom" },
  { links: "Umspannwerk am Kraftwerk", rechts: "erhöht die Spannung für die Fernleitung" }, { links: "Ortsnetzstation", rechts: "senkt die Mittelspannung auf 400 V und 230 V" },
  { links: "Mikrowellengerät", rechts: "erzeugt mehrere Tausend Volt für die Mikrowellenröhre" }, { links: "Klingeltransformator", rechts: "liefert 8 V für die Türklingel" },
  { links: "Modelleisenbahn-Trafo", rechts: "liefert eine einstellbare kleine Spannung für die Gleise" },
];
const anwS1 = paarAufgabe(ANWENDUNG, "Welche Aufgabe hat der Transformator im jeweiligen Gerät?", "Braucht das Gerät eine kleine Spannung, eine sehr hohe Spannung oder einen großen Strom?", "Transformatoren passen die Spannung an die Aufgabe an.", "anw 1");
const HOCH_RUNTER: Karte[] = [
  K("Handy-Ladegerät", 1, "Ein Handy-Akku braucht nur wenige Volt."), K("Klingeltransformator", 1, "Eine Türklingel braucht nur etwa 8 V."),
  K("Ortsnetzstation im Wohngebiet", 1, "Im Haus kommen 230 V an, im Mittelspannungsnetz sind es Tausende Volt."), K("Schweißtransformator", 1, "Ein Schweißgerät braucht einen großen Strom bei kleiner Spannung."),
  K("Umspannwerk am Kraftwerk", 0, "Für die Fernleitung braucht man Hunderttausende Volt."), K("Zündspule im Benzinmotor", 0, "Der Zündfunke braucht viele Tausend Volt."),
  K("Hochspannungsnetzteil für eine Mikrowelle", 0, "Die Mikrowellenröhre braucht mehrere Tausend Volt."), K("Weidezaungerät", 0, "Der Zaun bekommt kurze Impulse mit mehreren Tausend Volt."),
];
const anwS2 = korbAufgabe(["transformiert hoch", "transformiert herunter"], HOCH_RUNTER, 6, "Erhöht oder senkt der Transformator die Spannung?",
  "Ist die Spannung, die das Gerät braucht, größer oder kleiner als die Spannung, die hineinkommt?", "Hochtransformiert wird für Fernleitungen, Zündfunken und Mikrowellenröhren. Heruntertransformiert wird für Ladegeräte, Klingeln, Schweißgeräte und Haushalte.", "anw 2");
const HAUS_POOL: Frage[] = [
  { frage: "Warum liefert das Stromnetz Wechselspannung und keine Gleichspannung?", richtig: "Wechselspannung lässt sich mit Transformatoren umspannen.", falsch: [WG("Wechselspannung ist ungefährlich.", "Auch 230 V Wechselspannung sind lebensgefährlich. Was kann man mit Wechselspannung machen, was mit Gleichspannung nicht?"), WG("Geräte brauchen alle Wechselspannung.", "Viele Geräte brauchen sogar Gleichspannung. Warum ist das Netz trotzdem Wechselspannung?")], hint: "Womit ändert man im Netz die Spannung?", erklaerung: "Transformatoren arbeiten nur mit Wechselspannung. Damit lässt sich die Spannung für den Transport erhöhen und für die Haushalte senken." },
  { frage: "Warum hat ein Laptop-Netzteil einen Transformator und einen Gleichrichter?", richtig: "Erst wird die Spannung gesenkt, dann gleichgerichtet.", falsch: [WG("Der Transformator macht Gleichspannung, der Gleichrichter senkt sie.", "Was kann ein Transformator, was kann ein Gleichrichter?"), WG("Beide erhöhen die Spannung.", "Ein Laptop braucht etwa 20 V. Muss die Spannung von 230 V dann erhöht werden?")], hint: "Der Laptop braucht etwa 20 V Gleichspannung.", erklaerung: "Der Transformator senkt 230 V Wechselspannung auf wenige Volt. Der Gleichrichter macht daraus Gleichspannung für Chips und Akku." },
  { frage: "Ein Netzteil brummt leise und wird warm, auch wenn kein Gerät angeschlossen ist. Woran liegt das?", richtig: "In Spule und Kern fließen trotzdem Ströme.", falsch: [WG("Das Netzteil speichert Energie für später.", "Ein Netzteil ist kein Speicher. Wodurch wird es warm?"), WG("Es läuft ohne Energie aus der Steckdose.", "Die Wärme muss irgendwoher kommen. Woher?")], hint: "Auch ohne Gerät liegt die Primärspule an der Steckdose.", erklaerung: "Die Primärspule liegt an der Steckdose. Ihr Strom und die Wirbelströme im Kern erwärmen das Netzteil. Deshalb sollte man Netzteile ausstecken." },
  { frage: "Welches Gerät kann man direkt an eine Autobatterie anschließen, ohne Gleichrichter?", richtig: "eine LED-Lampe für 12 V", falsch: [WG("einen Transformator", "Ein Transformator braucht Wechselspannung. Was liefert die Autobatterie?"), WG("ein Gerät für 230 V Wechselspannung", "Die Batterie liefert 12 V Gleichspannung. Passt das zu einem Gerät für 230 V?")], hint: "Welche Spannung liefert eine Autobatterie?", erklaerung: "Die Autobatterie liefert 12 V Gleichspannung. Eine LED-Lampe für 12 V passt direkt dazu." },
  { frage: "Warum hat ein Wasserkocher kein Netzteil?", richtig: "Ein Heizdraht arbeitet direkt mit 230 V Wechselspannung.", falsch: [WG("Er braucht Gleichspannung und hat sie eingebaut.", "Wird ein Heizdraht bei Wechselstrom weniger warm?"), WG("Er arbeitet ohne elektrische Energie.", "Er wird an die Steckdose angeschlossen. Wozu?")], hint: "Hängt die Erwärmung eines Drahts von der Stromrichtung ab?", erklaerung: "Ein Heizdraht wird bei jeder Stromrichtung warm. Der Wasserkocher arbeitet direkt mit der Netzspannung." },
  { frage: "In einem Ferienhaus gibt es nur eine 12-V-Batterie. Kann man damit über einen Transformator 230 V erzeugen?", richtig: "Nein, ein Transformator braucht Wechselspannung.", falsch: [WG("Ja, mit genug Windungen auf der Sekundärseite.", "Bei Gleichspannung ändert sich das Magnetfeld nicht. Hilft dann eine größere Windungszahl?"), WG("Ja, wenn der Eisenkern groß genug ist.", "Auch ein großer Kern hilft nicht. Was fehlt bei Gleichspannung?")], hint: "Was braucht ein Transformator, damit an der Sekundärspule eine Spannung entsteht?", erklaerung: "Eine Batterie liefert Gleichspannung. Ohne wechselndes Magnetfeld entsteht an der Sekundärspule keine Spannung. Dafür braucht man zuerst einen Wechselrichter." },
];
const anwS3 = pool2(HAUS_POOL);

// ---------------------------------------------------------------------------
// 2.7 Transport elektrischer Energie

const fPV = () => F("P_V = R · I²", "R*I^2", ["P_V", "R", "I"], [
  { gleichung: "P_V = R · I", grund: "Die Einheit wäre Ω · A = V, also eine Spannung. Was fehlt für eine Leistung?" },
  { gleichung: "P_V = R / I²", grund: "Ein größerer Strom erwärmt die Leitung stärker. Passt das, wenn I im Nenner steht?" },
], undefined, "Die Erwärmung der Leitung hängt vom Quadrat der Stromstärke ab.");
const hvS1: Werk = (rng) => {
  const r = pick(rng, [0.5, 1, 2, 4, 5, 10]);
  const i = pick(rng, [10, 20, 50, 100, 200]);
  return rechne({
    kontext: `hv 1 ${r} ${i}`,
    aufgabe: `Eine Leitung hat den Widerstand ${deutsch(r)} Ω. Es fließen ${i} A. Mit welcher Leistung erwärmt sich die Leitung?`,
    gegeben: [G("R", "Widerstand der Leitung", r, "Ω"), G("I", "Stromstärke", i, "A")],
    gesucht: ["P_V", "Leistung der Erwärmung", "W", { units: ["W", "kW", "MW"] }], formel: fPV(), antwort: "Die Leitung erwärmt sich mit {wert}.",
  }, 1, rng);
};
const hvS2: Werk = (rng) => {
  const pMW = pick(rng, [1, 2, 5, 10]);
  const ukV = pick(rng, [10, 20, 50, 110]);
  const r = pick(rng, [1, 2, 5]);
  const i = r3((pMW * 1e6) / (ukV * 1000));
  const pv = r3(r * i * i);
  return {
    intro: [T(`Ein Kraftwerk überträgt ${pMW} MW über eine Leitung mit ${r} Ω. Die Spannung beträgt ${ukV} kV.`)],
    steps: [
      schritt("Wie groß ist die Stromstärke in der Leitung?", [zahlFeld(i, "A", { label: "$I =$", relTolerance: 0.01, fehler: [{ wert: r3(pMW / ukV), frage: "Hast du MW und kV in W und V umgerechnet?" }] })], "I = P : U, beides in Grundeinheiten.", `I = ${deutsch(pMW * 1e6)} W : ${deutsch(ukV * 1000)} V = ${deutsch(i)} A`),
      schritt("Mit welcher Leistung erwärmt sich die Leitung?", [zahlFeld(pv, "W", { label: "$P_V =$", relTolerance: 0.02, units: ["W", "kW", "MW"], fehler: [{ wert: r3(r * i), frage: "P_V = R · I². Hast du das Quadrat vergessen?" }] })], "P_V = R · I²", `P_V = ${r} Ω · (${deutsch(i)} A)² ≈ ${deutsch(pv)} W`),
    ],
    context: `hv 2 ${pMW} ${ukV} ${r}`,
  };
};
const hvS3: Werk = (rng) => {
  const k = pick(rng, [2, 3, 4, 5, 10]);
  const pv = pick(rng, [100, 200, 400, 1000, 1600]);
  const neu = r3(pv / (k * k));
  const o = (x: number) => `${deutsch(r3(x))} kW`;
  const kWort = k === 2 ? "verdoppelt" : k === 3 ? "verdreifacht" : k === 4 ? "vervierfacht" : k === 5 ? "verfünffacht" : "verzehnfacht";
  return {
    intro: [T(`Bei einer Fernleitung erwärmt sich die Leitung mit ${pv} kW. Die übertragene Leistung bleibt gleich, aber die Spannung wird ${kWort}.`)],
    steps: [
      schritt("Wie ändert sich die Stromstärke?", [wahl(rng, `Sie sinkt auf ein ${k === 2 ? "Halb" : k === 3 ? "Drittel" : k === 4 ? "Viertel" : k === 5 ? "Fünftel" : "Zehntel"}.`.replace("ein Halb.", "die Hälfte."), [
        WG(`Sie wird ${k}-mal so groß.`, "Bei gleicher Leistung gilt P = U · I. Wenn U größer wird, was muss dann mit I geschehen?"),
        WG("Sie bleibt gleich.", "P = U · I bleibt gleich, U ändert sich. Kann I dann gleich bleiben?"),
      ])], "P = U · I bleibt gleich.", `P = U · I bleibt gleich. Wird U ${kWort}, sinkt I auf den ${k}. Teil.`),
      schritt("Mit welcher Leistung erwärmt sich die Leitung jetzt?", [wahl(rng, o(neu), [
        WG(o(pv / k), "Die Erwärmung hängt von I² ab. Hast du den Faktor quadriert?"),
        WG(o(pv * k * k), "Bei kleinerem Strom wird die Leitung weniger warm, nicht wärmer."),
        WG(o(pv), "Der Strom ändert sich. Bleibt dann die Erwärmung gleich?"),
      ])], "P_V = R · I². Wenn I auf den k-ten Teil sinkt, sinkt I² auf …?", `I sinkt auf den ${k}. Teil, I² auf den ${k * k}. Teil: ${pv} kW : ${k * k} = ${o(neu)}.`),
    ],
    context: `hv 3 ${k} ${pv}`,
  };
};
const LUECKE_POOL: Frage[] = [
  { frage: "Ergänze: „Bei gleicher Leistung bedeutet eine höhere Spannung einen … Strom.“", richtig: "kleineren", falsch: [WG("größeren", "P = U · I bleibt gleich. Wenn U größer wird, was geschieht mit I?"), WG("gleich großen", "P = U · I bleibt gleich, U ändert sich. Kann I dann gleich bleiben?")], hint: "P = U · I bleibt gleich.", erklaerung: "P = U · I: Bei gleicher Leistung bedeutet eine höhere Spannung einen kleineren Strom." },
  { frage: "Ergänze: „Ein kleinerer Strom erwärmt die Leitung …“", richtig: "weniger", falsch: [WG("stärker", "Die Erwärmung ist P_V = R · I². Was passiert, wenn I kleiner wird?"), WG("genauso", "Die Erwärmung hängt von I ab. Bleibt sie gleich, wenn I kleiner wird?")], hint: "P_V = R · I²", erklaerung: "P_V = R · I²: Ein kleinerer Strom erwärmt die Leitung weniger." },
  { frage: "Ergänze: „Halbiert sich der Strom, sinkt die Erwärmung der Leitung auf ein …“", richtig: "Viertel", falsch: [WG("Halb", "Die Erwärmung hängt von I² ab. Was ist (1/2)²?"), WG("Achtel", "Die Erwärmung hängt von I² ab, nicht von I³. Was ist (1/2)²?")], hint: "Die Erwärmung hängt vom Quadrat des Stroms ab.", erklaerung: "P_V = R · I². Halber Strom ergibt (1/2)² = 1/4 der Erwärmung." },
  { frage: "Ergänze: „Fernleitungen arbeiten mit bis zu … Volt.“", richtig: "380 000", falsch: [WG("110 000", "110 kV nutzt man zum Verteilen in einer Region. Welche Spannung haben die Fernleitungen über weite Strecken?"), WG("12 000", "12 kV liegen im Mittelspannungsnetz. Ist das schon die Spannung der Fernleitungen?")], hint: "Je höher die Spannung, desto kleiner der Strom.", erklaerung: "Fernleitungen arbeiten mit bis zu 380 000 V. So bleibt der Strom klein und die Erwärmung gering." },
  { frage: "Ergänze: „Je dicker das Kupferseil einer Leitung, desto … ihr Widerstand.“", richtig: "kleiner", falsch: [WG("größer", "Ein dickes Seil hat mehr Platz für die Elektronen. Wird der Widerstand dann größer?"), WG("gleicher", "Der Querschnitt ändert sich. Bleibt der Widerstand dann gleich?")], hint: "Mehr Querschnitt bedeutet mehr Platz für die Elektronen.", erklaerung: "Ein dickeres Seil hat einen kleineren Widerstand. Aber dicke Seile sind schwer und teuer, deshalb setzt man auf hohe Spannung." },
  { frage: "Ergänze: „Vor der Steckdose wird die Spannung mit Transformatoren wieder …“", richtig: "gesenkt", falsch: [WG("erhöht", "380 000 V im Haus wären lebensgefährlich. Was muss vorher geschehen?"), WG("gleichgerichtet", "Im Haus kommt Wechselspannung an. Was muss mit der Höhe der Spannung geschehen?")], hint: "An der Steckdose liegen 230 V.", erklaerung: "Für die Haushalte wird die Spannung in mehreren Stufen auf 230 V gesenkt." },
  { frage: "Ergänze: „Würde man 1 MW mit 230 V übertragen, flösse ein Strom von etwa … A.“", richtig: "4 300", falsch: [WG("4,35", "I = P : U = 1 000 000 W : 230 V. Rechne noch einmal."), WG("230 000", "I = P : U. Hast du die Leistung durch die Spannung geteilt?")], hint: "I = P : U", erklaerung: "I = 1 000 000 W : 230 V ≈ 4 300 A. Ein solcher Strom würde die Leitung stark erwärmen." },
];
const begS1 = pool2(LUECKE_POOL);
const HV_NACH: Frage[] = [
  { frage: "Welcher Schritt der Begründung beruht auf P = U · I?", richtig: "Bei gleicher Leistung wird die Stromstärke kleiner.", falsch: [WG("Die Leitung erwärmt sich dadurch viel weniger.", "Die Erwärmung der Leitung folgt aus P_V = R · I². Welcher Schritt folgt aus P = U · I?"), WG("Die Spannung wird am Kraftwerk hochtransformiert.", "Das Hochtransformieren macht der Transformator. Welcher Schritt verknüpft Spannung, Strom und Leistung?")], hint: "P = U · I verknüpft Leistung, Spannung und Strom.", erklaerung: "Aus P = U · I folgt: Bei gleicher Leistung und größerer Spannung ist der Strom kleiner." },
  { frage: "Welcher Schritt der Begründung beruht auf P_V = R · I²?", richtig: "Die Leitung erwärmt sich viel weniger.", falsch: [WG("Bei gleicher Leistung wird die Stromstärke kleiner.", "Dieser Schritt folgt aus P = U · I. Welcher Schritt beschreibt die Erwärmung der Leitung?"), WG("Am Ziel wird die Spannung wieder heruntertransformiert.", "Das macht ein Transformator am Ziel. Welcher Schritt beschreibt die Erwärmung der Leitung?")], hint: "P_V ist die Leistung, mit der sich die Leitung erwärmt.", erklaerung: "Aus P_V = R · I² folgt: Ein kleinerer Strom erwärmt die Leitung viel weniger." },
  { frage: "Warum wird die Spannung am Ziel wieder heruntertransformiert?", richtig: "Sonst wäre die Spannung lebensgefährlich.", falsch: [WG("Damit die Fernleitung danach kälter wird.", "Die Leitung liegt vor dem Ziel. Wozu braucht man im Haus eine kleine Spannung?"), WG("Damit dabei noch mehr Energie entsteht.", "Ein Transformator erzeugt keine Energie. Wozu braucht man im Haus eine kleine Spannung?")], hint: "Welche Spannung haben die Steckdosen?", erklaerung: "Geräte im Haushalt sind für 230 V gebaut. Hunderttausende Volt wären lebensgefährlich." },
  { frage: "Was würde passieren, wenn man die Spannung nicht hochtransformiert?", richtig: "Die Leitungen würden sich stark erwärmen.", falsch: [WG("Es käme mehr Energie beim Kunden an.", "Bei kleiner Spannung ist der Strom groß. Was bedeutet das für die Erwärmung der Leitung?"), WG("Es würde gar kein Strom fließen.", "Auch bei kleiner Spannung fließt Strom. Wie groß wäre er bei gleicher Leistung?")], hint: "Kleine Spannung bei gleicher Leistung heißt großer Strom.", erklaerung: "Bei kleiner Spannung wäre der Strom sehr groß. Die Leitungen würden sich stark erwärmen, und am Ziel käme viel weniger an." },
];
const HV_KETTE = ["Die Spannung wird hochtransformiert.", "Bei gleicher Leistung wird die Stromstärke kleiner.", "Die Leitung erwärmt sich viel weniger.", "Weniger Energie geht als thermische Energie an die Umgebung.", "Am Ziel wird die Spannung wieder heruntertransformiert."];
const begS2 = reiheAufgabe(HV_KETTE, "Warum überträgt man elektrische Energie mit Hochspannung? Bringe die Begründung in die richtige Reihenfolge.", "von der Ursache zur Folge", "Was wird zuerst geändert, und was folgt daraus Schritt für Schritt?", "Hohe Spannung bedeutet kleinen Strom, kleiner Strom bedeutet wenig Erwärmung der Leitung.", "beg 2", 4, HV_NACH);
const ABWAEG_POOL: Frage[] = [
  { frage: "Warum werden Höchstspannungsleitungen meist als Freileitung gebaut statt als Erdkabel?", richtig: "Freileitungen sind deutlich billiger.", falsch: [WG("Freileitungen erwärmen sich gar nicht.", "Auch Freileitungen haben einen Widerstand. Was spricht wirklich für sie?"), WG("Erdkabel können keine Wechselspannung übertragen.", "Erdkabel übertragen sehr wohl Wechselspannung. Was ist ihr Nachteil?")], hint: "Was kostet es, ein Kabel tief in die Erde zu legen?", erklaerung: "Freileitungen sind viel billiger als Erdkabel, die isoliert und in Gräben verlegt werden müssen." },
  { frage: "Was spricht für Erdkabel?", richtig: "Sie verändern das Landschaftsbild kaum.", falsch: [WG("Sie sind billiger als Freileitungen.", "Ein Erdkabel braucht dicke Isolierung und Bauarbeiten. Ist es dann billiger?"), WG("Sie brauchen keine Transformatoren.", "Auch Erdkabel arbeiten mit Hochspannung. Was ist ihr Vorteil?")], hint: "Was sieht man von einem Erdkabel?", erklaerung: "Erdkabel liegen unter der Erde. Man sieht keine Masten, und Vögel sind nicht gefährdet." },
  { frage: "Warum darf man unter einer Hochspannungsleitung keine Drachen steigen lassen?", richtig: "Ein Funke kann über die Schnur überspringen.", falsch: [WG("Die Leitung zieht Drachen magnetisch an.", "Ein Drachen ist nicht magnetisch. Was kann bei Hunderttausenden Volt passieren?"), WG("Es ist nur verboten, aber ungefährlich.", "Bei 380 000 V kann Strom auch ohne Berührung überspringen. Ist das ungefährlich?")], hint: "Bei sehr hohen Spannungen kann Strom ohne Berührung überspringen.", erklaerung: "Bei sehr hoher Spannung kann ein Funke über mehrere Meter springen, besonders über eine feuchte Schnur. Das ist lebensgefährlich." },
  { frage: "Warum nimmt man nicht einfach noch viel höhere Spannungen, etwa 5 000 000 V?", richtig: "Isolierung und Abstände würden zu groß und teuer.", falsch: [WG("Dann würde der Strom größer.", "Bei höherer Spannung wird der Strom kleiner. Was spricht dann dagegen?"), WG("Transformatoren können das grundsätzlich nicht.", "Grundsätzlich ginge es. Was wird bei sehr hohen Spannungen schwierig?")], hint: "Was braucht man, damit bei hoher Spannung kein Funke überspringt?", erklaerung: "Je höher die Spannung, desto größer müssen Isolatoren und Abstände sein. Irgendwann wird das zu teuer." },
  { frage: "Finn sagt: „Mit Hochspannung kommt mehr Energie beim Kunden an, weil mehr erzeugt wird.“ Was stimmt?", richtig: "Erzeugt wird gleich viel, nur die Leitung wird weniger warm.", falsch: [WG("Finn hat recht, Hochspannung erzeugt mehr Energie.", "Die Spannung ändert nicht, wie viel das Kraftwerk erzeugt. Was ändert sie?"), WG("Mit Hochspannung kommt sogar weniger Energie an.", "Bei Hochspannung erwärmt sich die Leitung weniger. Kommt dann weniger an?")], hint: "Ändert die Spannung, wie viel Energie das Kraftwerk erzeugt?", erklaerung: "Das Kraftwerk erzeugt gleich viel. Mit Hochspannung fließt weniger Strom, die Leitung erwärmt sich weniger, und mehr Energie kommt an." },
  { frage: "Warum stehen die Seile einer Hochspannungsleitung weit voneinander entfernt?", richtig: "Damit kein Funke zwischen ihnen überspringt.", falsch: [WG("Damit sie sich gegenseitig nicht abkühlen.", "Abkühlen wäre sogar gut. Was soll durch den Abstand verhindert werden?"), WG("Damit Vögel dazwischen fliegen können.", "Das ist nicht der Grund. Was passiert bei sehr hoher Spannung zwischen zwei Seilen?")], hint: "Zwischen den Seilen liegt eine sehr hohe Spannung.", erklaerung: "Zwischen den Seilen liegen Hunderttausende Volt. Ohne großen Abstand könnte ein Funke überspringen." },
];
const begS3 = pool2(ABWAEG_POOL);
const EBENEN = ["Generator im Kraftwerk: etwa 20 kV", "Umspannwerk: auf 380 kV hochtransformieren", "Höchstspannungsnetz: Transport über weite Strecken", "Umspannwerk: auf 110 kV heruntertransformieren", "Mittelspannungsnetz: 10 bis 20 kV", "Ortsnetzstation: auf 400 V und 230 V", "Steckdose im Haushalt: 230 V"];
const netzS1 = reiheAufgabe(EBENEN, "Bringe die Stationen vom Kraftwerk bis zur Steckdose in die richtige Reihenfolge.", "vom Kraftwerk zur Steckdose", "Wo wird die Spannung hochtransformiert, wo wieder gesenkt?", "Die Spannung wird nach dem Kraftwerk stark erhöht und dann in mehreren Stufen bis auf 230 V gesenkt.", "netz 1", 5);
const NETZ_AUFGABEN = [
  { links: "Höchstspannung 380 kV", rechts: "Transport über Hunderte Kilometer" }, { links: "Hochspannung 110 kV", rechts: "Verteilung an Städte und große Fabriken" },
  { links: "Mittelspannung 20 kV", rechts: "Versorgung von Stadtteilen und Dörfern" }, { links: "Niederspannung 230 V", rechts: "Steckdosen in Wohnungen" },
  { links: "Umspannwerk", rechts: "verbindet zwei Spannungsebenen mit Transformatoren" }, { links: "Ortsnetzstation", rechts: "kleiner Transformator für eine Straße" },
  { links: "Generator im Kraftwerk", rechts: "wandelt Bewegungsenergie in elektrische Energie um" }, { links: "Hausanschlusskasten", rechts: "Übergabe vom Netz in die Leitungen des Hauses" },
];
const netzS2 = paarAufgabe(NETZ_AUFGABEN, "Ordne jeder Ebene oder Station ihre Aufgabe zu.", "Je weiter die Strecke, desto höher die Spannung.", "Je weiter die Energie transportiert wird, desto höher ist die Spannung.", "netz 2");
const NETZ_POOL: Frage[] = [
  { frage: "Welche Energieform wird vom Kraftwerk bis zum Wasserkocher transportiert?", richtig: "elektrische Energie", falsch: [WG("thermische Energie", "Die Leitung soll gerade möglichst wenig warm werden. Was wird transportiert?"), WG("chemische Energie", "In der Leitung reagiert nichts. Welche Energie fließt durch die Drähte?")], hint: "Was fließt durch die Leitungen?", erklaerung: "Durch das Netz wird elektrische Energie transportiert. Erst im Wasserkocher wird sie zu thermischer Energie." },
  { frage: "Wie oft wird die Spannung zwischen Kraftwerk und Steckdose mindestens umgespannt?", richtig: "mehrmals, in mehreren Stufen", falsch: [WG("gar nicht", "Der Generator liefert etwa 20 kV, die Steckdose 230 V. Muss dazwischen nichts geschehen?"), WG("genau einmal am Kraftwerk", "Nach dem Hochtransformieren muss die Spannung auch wieder gesenkt werden. Geht das in einem Schritt?")], hint: "Erst hoch für den Transport, dann in Stufen herunter.", erklaerung: "Die Spannung wird am Kraftwerk erhöht und danach in mehreren Umspannwerken und Ortsnetzstationen schrittweise gesenkt." },
  { frage: "Wo wird im Netz die meiste thermische Energie an die Umgebung abgegeben?", richtig: "im Niederspannungsnetz", falsch: [WG("in den Höchstspannungsleitungen über weite Strecken", "Dort ist die Spannung hoch und der Strom klein. Wo ist der Strom am größten?"), WG("nirgends, das Netz erwärmt sich nicht", "Jede Leitung hat einen Widerstand. Wo ist der Strom am größten?")], hint: "P_V = R · I². Wo ist der Strom am größten?", erklaerung: "Im Niederspannungsnetz ist der Strom am größten. Die Strecken sind zwar kurz, aber die Erwärmung je Meter ist groß." },
  { frage: "Was ist das letzte Glied der Kette, bevor die Energie im Haus ankommt?", richtig: "die Ortsnetzstation", falsch: [WG("das Umspannwerk am Kraftwerk", "Dort wird hochtransformiert. Was kommt am Ende des Weges?"), WG("die Höchstspannungsleitung", "Sie führt über weite Strecken. Was steht direkt in deiner Straße?")], hint: "Was steht als kleines Häuschen in deiner Straße?", erklaerung: "Die Ortsnetzstation senkt die Mittelspannung auf 400 V und 230 V und versorgt die Häuser der Straße." },
  { frage: "Warum braucht ein Windpark auf dem Meer ein Umspannwerk auf See?", richtig: "Für den langen Weg braucht man hohe Spannung.", falsch: [WG("Die Windräder liefern zu viel Spannung für das Kabel.", "Windräder liefern wenige Kilovolt. Wofür reicht das nicht?"), WG("Auf dem Meer gibt es keine Steckdosen für die Energie.", "Es geht um den Transport. Was braucht man für weite Strecken?")], hint: "Wie weit ist der Weg an Land?", erklaerung: "Die Generatoren liefern einige Kilovolt. Für den langen Weg an Land wird die Spannung erhöht, damit der Strom klein bleibt." },
  { frage: "Was geschieht mit der Frequenz von 50 Hz auf dem Weg durch das Netz?", richtig: "Sie bleibt überall gleich.", falsch: [WG("Sie wird beim Hochtransformieren größer.", "Ein Transformator ändert die Spannung. Ändert er auch die Frequenz?"), WG("Sie sinkt auf dem Weg zum Haus.", "Die Frequenz kommt vom Generator. Ändert ein Transformator sie?")], hint: "Was ändert ein Transformator, was nicht?", erklaerung: "Transformatoren ändern nur die Spannung. Die Frequenz von 50 Hz bleibt im ganzen Netz gleich." },
];
const netzS3 = pool2(NETZ_POOL);

// ---------------------------------------------------------------------------

export const phy10ElektrikBlocks: BlockDef[] = [
  block3("leiter-ladungstraeger", [ladungS1, ladungS2, ladungS3]),
  block3("leiter-widerstand-temperatur", [widerstandS1, widerstandS2, widerstandS3], WTR),
  block3("leiter-ntc-ldr", [ntcS1, ntcS2, ntcS3], WTR),
  block3("leiter-sensorschaltung", [thermoS1, thermoS2, thermoS3], WTR),
  block3("leiter-experiment-ldr-ntc", [versuchS1, versuchS2, versuchS3], WTR),
  block3("halbleiter-einordnen", [einordnenS1, einordnenS2, einordnenS3]),
  block3("halbleiter-ladungstraeger", [hlS1, hlS2, hlS3]),
  block3("halbleiter-dotieren", [dotS1, dotS2, dotS3]),
  block3("halbleiter-pn-uebergang", [pnS1, pnS2, pnS3]),
  block3("halbleiter-technik", [technikS1, technikS2, technikS3]),
  block3("diode-durchlassrichtung", [diodeS1, diodeS2, diodeS3]),
  block3("diode-kennlinie", [kennS1, kennS2, kennS3], WTR),
  block3("led-kennlinie-messen", [ledMessS1, ledMessS2, ledMessS3]),
  block3("led-vorwiderstand", [vorS1, vorS2, vorS3], WTR),
  block3("led-energetisch", [ledEnS1, ledEnS2, ledEnS3], WTR),
  block3("diode-gleichrichter", [gleichS1, gleichS2, gleichS3]),
  block3("solarzelle-energetisch", [solarS1, solarS2, solarS3]),
  block3("solarzelle-kennlinie", [kennSolarS1, kennSolarS2, kennSolarS3], WTR),
  block3("solarzelle-wirkungsgrad", [wirkS1, wirkS2, wirkS3], WTR),
  block3("led-solarzelle-bewerten", [bewertenS1, bewertenS2, bewertenS3], WTR),
  block3("motgen-blackbox", [mgS1, mgS2, mgS3]),
  block3("motgen-aufbau", [aufbauS1, aufbauS2, aufbauS3]),
  block3("motgen-induktion", [indS1, indS2, indS3], WTR),
  block3("motgen-wirkungsgrad", [wgMotorS1, wgMotorS2, wgMotorS3], WTR),
  block3("wechselstrom-gleichstrom", [wsS1, wsS2, wsS3], WTR),
  block3("trafo-blackbox", [trafoS1, trafoS2, trafoS3], WTR),
  block3("trafo-aufbau", [trafoAufbauS1, trafoAufbauS2, trafoAufbauS3]),
  block3("trafo-spannungsverhaeltnis", [spannS1, spannS2, spannS3], WTR),
  block3("trafo-ideal-leistung", [leistS1, leistS2, leistS3], WTR),
  block3("trafo-anwendungen", [anwS1, anwS2, anwS3]),
  block3("hochspannung-verluste", [hvS1, hvS2, hvS3], WTR),
  block3("hochspannung-begruendung", [begS1, begS2, begS3]),
  block3("verteilnetz-ebenen", [netzS1, netzS2, netzS3]),
];
