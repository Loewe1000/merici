// Physik Jahrgang 10, Kapitel 2 „Elektrik II“ nach KATALOG-JG09-10.md (Abschnitte 2.1 bis 2.7).
// Stoffgrenze Jg 10: Leiter und Sensoren, Halbleiter, Diode, LED, Solarzelle, Motor und Generator als Energiewandler, Transformator, Hochspannung.
// Nicht aufgenommen: Lorentzkraft, Transistoren, Bändermodell (nur „Energiestufe“), Induktionsgesetz quantitativ.
// Hausregeln: Gründe als Denkfragen, nie „verloren“ oder „verbraucht“, jede Szene trägt ihre eigene richtige Antwort, Generator ohne Schallpfeil.
import type { BlockDef, Content, Level, Rng, SchaltAufbau, SchaltDraht, SchaltFest } from "../types";
import { messreihe } from "../physik/messreihe";
import { koerbe, type KorbKarte } from "./phy5-kit";
import { bauenC, lesenC, leuchten, zeige } from "./phy5-strom-kit";
import { ordnen, texZahl, zuordnen } from "../physik/formatkit";
import { block, deutsch, F, fragen, G, groesseFeld, pick, rechne, sample, schritt, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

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
const optionenSzene = <K extends string>(frage: string, texte: Record<K, string>, gruende: Record<K, string> | ((sz: Wahlszene<K>) => Record<K, string>), hint: string, erklaerung: (sz: Wahlszene<K>) => string) =>
  (rng: Rng, sz: Wahlszene<K>): Gen => {
  const g = typeof gruende === "function" ? gruende(sz) : gruende;
  return {
    intro: [T(sz.s)],
    steps: [schritt(frage, [wahl(rng, texte[sz.r], (Object.keys(texte) as K[]).filter((k) => k !== sz.r).map((k) => WG(texte[k], g[k])))], hint, erklaerung(sz))],
    context: `${frage.slice(0, 16)} ${sz.s}`,
  };
  };

/** Karte für Körbe mit eigener Rückfrage bei falscher Wahl */
interface Karte extends KorbKarte { f?: string }
const K = (text: string, korb: number, f?: string): Karte => ({ text, korb, ...(f ? { f } : {}) });
const korbAufgabe = (namen: string[], karten: readonly Karte[], n: number, intro: string, hint: string, erklaerung: string, tag: string): Werk => (rng) => {
  const fehler = Object.fromEntries(karten.filter((k) => k.f).map((k) => [k.text, k.f!]));
  const m = koerbe(rng, namen, karten, n, fehler);
  return { intro: [T(intro)], steps: [schritt("Ziehe jede Karte in die passende Kategorie.", [m], hint, erklaerung, { keyInstruction: "Ziehe jede Karte in den passenden Korb." })], context: `${tag} ${m.left.join("|")}` };
};

/** Zuordnen: vier Paare aus einem Vorrat, rechte Seiten eindeutig */
const paarAufgabe = (vorrat: readonly { links: string; rechts: string; familie?: string; grund?: string }[], intro: string, hint: string, schluss: string, tag: string, n = 4): Werk => (rng) => {
  // aus jeder Familie höchstens eine Karte, sonst gäbe es zwei richtige Zuordnungen
  const gemischt = sample(rng, vorrat, vorrat.length);
  const paare = gemischt.filter((p, i) => !p.familie || gemischt.findIndex((q) => q.familie === p.familie) === i).slice(0, n);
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
  (sz) => {
    const pol = sz.r === "ort" ? "Die Atomrümpfe sind zwar geladen. Sind sie im Metallgitter aber beweglich?" : "Ungleiche Ladungen ziehen sich an. Welche Ladung tragen die Teilchen, und welcher Pol zieht sie an?";
    return { plus: pol, minus: pol, ort: "Sind diese Teilchen überhaupt frei beweglich?" };
  },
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
    const faktor = 1 + m.alpha * Math.abs(t1 - t0);
    const r1 = r2(warm ? r0 * faktor : r0 / faktor);
    const anders = r2(warm ? r0 / faktor : r0 * faktor);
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

/** Schlussfrage zur Glühlampe: wechselt, damit nicht immer dieselbe Antwort richtig ist */
const lampenSchluss = (rng: Rng, art: "flacher" | "kalt" | "konstant", ra: number, rb: number) => {
  if (art === "kalt") return schritt("Wie groß ist der Widerstand des Fadens, wenn die Lampe noch ganz kalt ist?", [wahl(rng, "kleiner als im Punkt A", [
    WG("größer als im Punkt B", "Der Widerstand eines Metalls wächst mit der Temperatur. Ist der kalte Faden wärmer oder kälter als in B?"),
    WG("zwischen den Werten von A und B", "In A leuchtet der Faden schon mit Spannung. Ist er dort so kalt wie ohne Strom?"),
  ])], "Ist der ganz kalte Faden wärmer oder kälter als in A? Was heißt das für seinen Widerstand?", `Der Faden ist kalt am wenigsten heiß. Sein Widerstand ist kleiner als ${deutsch(ra)} Ω in A.`);
  if (art === "konstant") return schritt("Statt der Lampe wird ein Draht angeschlossen, dessen Widerstand sich beim Erwärmen nicht ändert. Wie sieht seine Kennlinie aus?", [wahl(rng, "eine Gerade durch den Ursprung", [
    WG("eine Kurve, die immer flacher wird", "Flacher wird die Kennlinie, wenn der Widerstand steigt. Tut er das hier?"),
    WG("eine waagerechte Gerade", "Waagerecht hieße: Der Strom ist bei jeder Spannung gleich. Passt das zu einem festen Widerstand?"),
  ])], "Bei festem Widerstand gehört zur doppelten Spannung welcher Strom?", "Bei festem R ist I proportional zu U: eine Gerade durch den Ursprung.");
  return schritt("Warum wird die Kennlinie zu großen Spannungen hin flacher?", [wahl(rng, "Der Faden wird heißer und sein Widerstand steigt.", [
    WG("Der Faden wird heißer und sein Widerstand sinkt.", "Vergleiche deine Werte: Ist R_B kleiner als R_A?"),
    WG("Die Lampe hält den Strom bei jeder Spannung gleich.", "Der Strom steigt doch von A nach B weiter an. Was ändert sich am Widerstand?"),
  ])], "Ist R_B größer oder kleiner als R_A? Wie hängt das mit der Temperatur des Fadens zusammen?", `R steigt von etwa ${deutsch(ra)} Ω auf ${deutsch(rb)} Ω. Bei größerer Spannung fließt mehr Strom, der Faden wird heißer, und der Widerstand des Metalls steigt.`);
};

/** Glühlampe: Kennlinie I = k · U^p durch zwei Gitterkreuzungen A und B (Kennlinie wird flacher) */
const widerstandS3: Werk = (rng) => {
  for (;;) {
    const umax = pick(rng, [6, 12]);
    const ib = pick(rng, umax === 6 ? [300, 400, 500, 600] : [200, 300, 400, 500]);
    const ua = umax === 6 ? pick(rng, [1, 2, 3]) : pick(rng, [2, 4, 6]);
    const ub = umax;
    const ia = Math.round((ib * (ua / ub) ** 0.6) / 50) * 50;
    const p = Math.log(ib / ia) / Math.log(ub / ua);
    if (!(p > 0.4 && p < 0.8)) continue;
    const k = ib / ub ** p;
    const ra = r3(ua / (ia / 1000)), rb = r3(ub / (ib / 1000));
    if (rb / ra < 1.15) continue;
    const schluss = pick(rng, ["flacher", "kalt", "konstant"] as const);
    const graph: Content = { t: "coord", xMin: 0, xMax: umax, xStep: umax === 6 ? 1 : 2, yMin: 0, yMax: ib + 100, yStep: 50, yLabelEvery: 100, xLabel: "¤U¤ in V", yLabel: "¤I¤ in mA", grid: true,
      graphs: [{ fn: `${k.toFixed(6)}*x^${p.toFixed(6)}`, domain: [0, umax] }], points: [{ at: [ua, ia], label: "A", place: "nw" }, { at: [ub, ib], label: "B", place: "nw" }] };
    const feld = (r: number, n: string, u: number, i: number) => zahlFeld(r, "Ω", { label: `$R_${n} =$`, relTolerance: 0.02, fehler: [{ wert: r3(u / i), frage: "Hast du den Strom in Ampere umgerechnet?" }, { wert: r3(i / u / 1000), frage: "R = U : I. Steht bei dir der Strom im Zähler?" }] });
    return {
      intro: [T("Die Kennlinie einer Glühlampe wurde gemessen."), graph],
      steps: [
        schritt("Lies die Werte im Punkt A ab und berechne den Widerstand des Glühfadens.", [feld(ra, "A", ua, ia)], "Welche Spannung und welcher Strom gehören zum Punkt A? In welcher Einheit brauchst du den Strom zum Rechnen?", `R_A = ${deutsch(ua)} V : ${deutsch(ia / 1000)} A ≈ ${deutsch(ra)} Ω`),
        schritt("Berechne den Widerstand im Punkt B.", [feld(rb, "B", ub, ib)], "Welche Werte gehören zum Punkt B, und wie bist du bei A vorgegangen?", `R_B = ${deutsch(ub)} V : ${deutsch(ib / 1000)} A ≈ ${deutsch(rb)} Ω`),
        lampenSchluss(rng, schluss, ra, rb),
      ],
      context: `widerstand 3 ${umax} ${ib} ${ua} ${schluss}`,
    };
  }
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
  (sz) => {
    const bauteil = sz.w === "temp" ? "NTC" : "LDR", groesse = sz.w === "temp" ? "die Temperatur" : "die Helligkeit";
    if (sz.r === "gleich") { const f = `Auf welche Größe reagiert der ${bauteil}: auf Wärme oder auf Licht?`; return { kleiner: f, groesser: f, gleich: f }; }
    const lage = sz.w === "temp" ? (sz.r === "kleiner" ? "wärmer" : "kälter") : (sz.r === "kleiner" ? "heller" : "dunkler");
    const f = `Was passiert beim ${bauteil} mit dem Widerstand, wenn es ${lage} wird?`;
    return { kleiner: f, groesser: f, gleich: `Ändert sich hier ${groesse} am ${bauteil}?` };
  },
  "Reagiert das Bauteil auf Temperatur oder auf Licht? Ändert sich diese Größe hier?",
  (sz) => (sz.r === "gleich" ? `Ein ${sz.w === "temp" ? "NTC reagiert auf die Temperatur, nicht auf Licht" : "LDR reagiert auf Licht, nicht auf die Temperatur"}. Der Widerstand bleibt gleich.`
    : sz.w === "temp" ? `Hier wird es ${sz.r === "kleiner" ? "wärmer" : "kälter"}. Ein NTC leitet ${sz.r === "kleiner" ? "besser" : "schlechter"}, also: ${JE_TEXT[sz.r]}`
    : `Hier fällt ${sz.r === "kleiner" ? "mehr" : "weniger"} Licht auf den LDR. Er leitet ${sz.r === "kleiner" ? "besser" : "schlechter"}, also: ${JE_TEXT[sz.r]}`));
const ntcS1 = zweiSzenen(SENSOR_SZENEN, sensorEinzel, "ntc 1");

/** NTC-Kennlinie R(ϑ) = R25 · exp(B · (1/T − 1/298)) mit B = 3500 K, abgelesen an einem Rasterpunkt */
const ntcS2: Werk = (rng) => {
  const r25 = pick(rng, [5, 10, 20]);
  const r = (t: number) => r25 * Math.exp(3500 * (1 / (t + 273) - 1 / 298));
  const ystep = r25 === 5 ? 1 : r25 === 10 ? 2 : 5;
  const ymax = Math.ceil(r(0) / ystep + 0.5) * ystep;
  const tWahl = sample(rng, [10, 20, 30, 40, 50], 2);
  const graph: Content = { t: "coord", xMin: 0, xMax: 80, xStep: 10, yMin: 0, yMax: ymax, yStep: ystep, xLabel: "¤ϑ¤ in °C", yLabel: "¤R¤ in kΩ", grid: true,
    graphs: [{ fn: `${r25}*exp(3500*(1/(x+273)-1/298))`, domain: [0, 80] }] };
  const steps = tWahl.map((t, i) => {
    const w = r2(r(t));
    // Toleranz an den Wert gekoppelt: höchstens ein Sechstel davon, mindestens ein Fünftel des Gitterschritts
    const tol = r2(Math.max(ystep * 0.2, Math.min(ystep * 0.4, 0.15 * w)));
    const nachbar = [t - 10, t + 10].map((x) => ({ wert: r2(r(x)), frage: "Bist du bei der richtigen Temperatur? Suche sie auf der waagerechten Achse." })).filter((f) => Math.abs(f.wert - w) > 2 * tol);
    return schritt(`Lies ab: Wie groß ist der Widerstand bei ${t} °C?`, [...(i === 0 ? [graph] : []), zahlFeld(w, "kΩ", { label: `$R(${t}\\,°\\mathrm{C}) =$`, tolerance: tol, fehler: nachbar })],
      "Gehe auf der waagerechten Achse zur Temperatur, dann senkrecht bis zur Kurve und waagerecht zur Widerstandsachse.", `Bei ${t} °C zeigt die Kurve etwa ${deutsch(r2(w), 3)} kΩ.`);
  });
  const schluss = pick(rng, ["verlauf", "fest", "metall", "abschnitt"] as const);
  if (schluss === "verlauf") steps.push(schritt("Was zeigt die Kennlinie?", [wahl(rng, "Je wärmer der NTC, desto kleiner sein Widerstand.", [
    WG("Je wärmer der NTC, desto größer sein Widerstand.", "Folge der Kurve nach rechts. Steigt oder fällt sie?"),
    WG("Der Widerstand ist proportional zur Temperatur.", "Eine Proportionalität wäre eine steigende Ursprungsgerade. Sieht die Kurve so aus?"),
  ])], "Folge der Kurve von links nach rechts.", "Die Kurve fällt: Je wärmer der NTC, desto kleiner sein Widerstand."));
  else if (schluss === "abschnitt") steps.push(schritt("In welchem Bereich ändert sich der Widerstand stärker?", [wahl(rng, "zwischen 0 °C und 20 °C", [
    WG("zwischen 60 °C und 80 °C", "Vergleiche, um wie viel Kiloohm die Kurve in den beiden Bereichen fällt."),
    WG("in beiden Bereichen gleich stark", "Dann wäre die Kennlinie eine Gerade. Ist sie das?"),
  ])], "Vergleiche, wie steil die Kurve in den beiden Bereichen ist.", "Bei tiefen Temperaturen ist die Kurve viel steiler: Dort ändert sich der Widerstand stärker."));
  else {
    const richtig = schluss === "fest" ? "eine waagerechte Gerade" : "eine steigende Linie";
    const gruende: Record<string, string> = {
      "eine waagerechte Gerade": "Waagerecht hieße: Die Temperatur ändert den Widerstand nicht. Gilt das für dieses Bauteil?",
      "eine steigende Linie": schluss === "fest" ? "Ein Festwiderstand soll bei jeder Temperatur gleich groß bleiben. Darf die Linie dann steigen?" : "",
      "eine fallende Kurve wie beim NTC": schluss === "fest" ? "Beim Festwiderstand ändert die Temperatur den Widerstand fast nicht." : "Was geschieht mit dem Widerstand eines Metalls, wenn es wärmer wird?",
    };
    steps.push(schritt(schluss === "fest" ? "Statt des NTC wird ein Festwiderstand untersucht, dessen Wert nicht von der Temperatur abhängt. Wie sieht seine Kennlinie aus?" : "Statt des NTC wird ein langer Kupferdraht untersucht. Wie sieht seine Kennlinie aus?",
      [wahl(rng, richtig, Object.keys(gruende).filter((x) => x !== richtig).map((x) => WG(x, gruende[x]!)))],
      "Wie ändert sich der Widerstand dieses Bauteils, wenn es wärmer wird?", schluss === "fest" ? "Der Widerstand bleibt gleich, also ist die Kennlinie waagerecht." : "Bei Metallen steigt der Widerstand mit der Temperatur, die Linie steigt."));
  }
  return { intro: [T(`Die Kennlinie zeigt den Widerstand eines NTC-Widerstands in Abhängigkeit von der Temperatur.`)], steps, context: `ntc 2 ${r25} ${tWahl.join(",")} ${schluss}` };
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
        "Welcher Strom fließt durch beide Widerstände der Reihenschaltung? Welche Spannung braucht dieser Strom am LDR?", `I = ${u0} V : (${rf} kΩ + ${ldr} kΩ) ≈ ${deutsch(r3(i))} mA\nU_LDR = ${ldr} kΩ · ${deutsch(r3(i))} mA ≈ ${deutsch(uL)} V`),
      schritt("Leuchtet die Lampe gerade?", [wahl(rng, an ? "Ja, die Lampe ist eingeschaltet." : "Nein, die Lampe bleibt aus.", [
        WG(an ? "Nein, die Lampe bleibt aus." : "Ja, die Lampe ist eingeschaltet.", `Vergleiche deine Spannung am LDR mit ${deutsch(us)} V. Ist sie größer?`),
      ])], `Ist deine Spannung am LDR größer oder kleiner als die Schaltschwelle ${deutsch(us)} V?`, `${deutsch(uL)} V ist ${an ? "größer" : "nicht größer"} als ${deutsch(us)} V. ${an ? "Die Lampe ist eingeschaltet." : "Die Lampe bleibt aus."}`),
      (() => {
        const dunkler = rng() < 0.5;
        const wort = dunkler ? "dunkler" : "heller";
        return schritt(`Es wird ${wort}. Wie ändert sich die Spannung am LDR?`, [wahl(rng, dunkler ? "Sie steigt." : "Sie sinkt.", [
          WG(dunkler ? "Sie sinkt." : "Sie steigt.", `Wird es ${wort}, ändert sich zuerst der Widerstand des LDR. Welcher Widerstand bekommt dann den größeren Teil der Spannung?`),
          WG("Sie bleibt gleich.", "Der Widerstand des LDR ändert sich. Bleibt dann die Aufteilung der Spannung gleich?"),
        ])], `Wie ändert sich der Widerstand des LDR, wenn es ${wort} wird? Wie teilt sich die Spannung dann auf?`,
          dunkler ? "Im Dunkeln wird R_LDR größer. Der größere Widerstand bekommt den größeren Teil der Spannung, U_LDR steigt. Wird die Schwelle überschritten, schaltet die Lampe ein."
            : "Im Hellen wird R_LDR kleiner. Am LDR liegt dann ein kleinerer Teil der Spannung, U_LDR sinkt. Sinkt sie unter die Schwelle, schaltet die Lampe aus.");
      })(),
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
const thermoBild = (): Content => zeige(thermoAufbau(), "NTC-Widerstand mit Strommesser an einer Batterie");
function thermoAufbau(): SchaltAufbau {
  const fest: SchaltFest[] = [{ art: "quelle", name: "B", wert: 4.5, x: 0, y: 0, dreh: 90 }, { art: "strommesser", name: "A", x: 1, y: 0, dreh: 0 }, { art: "widerstand", name: "NTC", wert: 1000, x: 4, y: 0, dreh: 90 }];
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
  const sensor = pick(rng, [{ n: "NTC-Widerstand", s: "R_T", w: "Temperatur" }, { n: "LDR-Widerstand", s: "R_L", w: "Helligkeit" }] as const);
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
      })], "Welches Messgerät muss der Strom durchfließen? Zwischen welchen zwei Stellen misst du die Spannung am Sensor?", "Der Strommesser liegt in Reihe mit dem Sensor, der Spannungsmesser parallel zum Sensor."),
      schritt(`Der Spannungsmesser zeigt ${deutsch(u)} V, der Strommesser ${deutsch(iMa)} mA. Wie groß ist der Widerstand des Sensors?`, [zahlFeld(rk, "kΩ", { label: "$R =$", relTolerance: 0.02, fehler: [{ wert: r2(iMa / u), frage: "R = U : I. Steht bei dir der Strom im Zähler?" }] })],
        "Wie berechnest du den Widerstand aus Spannung und Stromstärke? Welche Einheit ergibt Volt geteilt durch Milliampere?", `R = ${deutsch(u)} V : ${deutsch(iMa)} mA = ${deutsch(rk)} kΩ`),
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
  K("Farbe des Lampenlichts", 2, "Darf die Lampe mitten in der Messreihe eine andere Farbe haben?"), K("Licht von anderen Lampen im Raum", 2, "Würde fremdes Licht das Ergebnis verfälschen?"),
];
const VERSUCH_NTC: Karte[] = [
  K("Temperatur des Wasserbads", 0, "Was stellst du selbst ein?"), K("Wassermenge im Becher", 2, "Wäre ein Vergleich fair, wenn einmal viel und einmal wenig Wasser im Becher ist?"),
  K("Widerstand des NTC", 1, "Was willst du herausfinden?"), K("Stromstärke im NTC", 1, "Was liest du am Messgerät ab?"),
  K("Helligkeit im Raum", 2, "Reagiert ein NTC auf Licht? Muss sie trotzdem gleich bleiben?"), K("Spannung des Netzgeräts", 2, "Darf sich die Spannung während der Messreihe ändern?"),
  K("Eintauchtiefe des NTC", 2, "Wäre ein Vergleich fair, wenn der NTC mal halb, mal ganz im Wasser liegt?"),
  K("derselbe NTC für alle Messungen", 2, "Wäre ein Vergleich fair, wenn du das Bauteil wechselst?"),
];
const versuchS1: Werk = (rng) => {
  const ldr = rng() < 0.5;
  return korbAufgabe(["veränderst du", "misst du", "hältst du gleich"], ldr ? VERSUCH_LDR : VERSUCH_NTC, 6,
    ldr ? "Du untersuchst, wie der Widerstand eines LDR von der Beleuchtungsstärke abhängt." : "Du untersuchst, wie der Widerstand eines NTC von der Temperatur abhängt.",
    "Was ist die Ursache, die du einstellst? Was ist die Wirkung, die du misst? Was könnte das Ergebnis sonst verfälschen?",
    "Du veränderst eine Größe absichtlich, misst die Wirkung und hältst alle anderen Bedingungen gleich.", `versuch 1 ${ldr ? "ldr" : "ntc"}`)(rng);
};
/** Nacharbeit an der gemeinsamen Messreihe: kurze Optionen, Tabelle und Gerade in zwei Schritten, eigene Deutung am Ende */
function kurzerZusammenhang(o: string): string {
  if (o.includes("antiproportional")) return "antiproportional";
  if (o.includes("^{2}")) return "quadratisch";
  if (o.includes("ist proportional zu")) return "proportional";
  if (o.includes("nicht im Ursprung")) return "linear fallend";
  return "nimmt je Schritt um denselben Faktor ab";
}
function versuchSteps(steps: Gen["steps"], deutung: Gen["steps"][number]): Gen["steps"] {
  const out: Gen["steps"] = [];
  for (const st of steps) {
    if (st.instruction.startsWith("Was zeigt") || st.instruction.startsWith("Was bedeutet")) { out.push(deutung); continue; }
    const c = st.content;
    const zeichnen = c.length === 2 && c[0]!.t === "table" && c[1]!.t === "coord" && st.instruction.startsWith("Ergänze");
    if (zeichnen) {
      const [spalte] = st.instruction.split(" Zeichne ");
      out.push({ ...st, instruction: spalte!, content: [c[0]!], hint: st.hint.split(" Eine gute Gerade")[0]!, explanation: st.explanation.split(" Eine gute Gerade")[0]! });
      out.push({ ...st, instruction: "Zeichne die Ausgleichsgerade durch den Ursprung. Tippe dazu im Diagramm den Punkt $P$ an.", content: [c[1]!], hint: "Eine gute Gerade hat etwa gleich viele Punkte über und unter sich.", explanation: `Eine gute Gerade${st.explanation.split(" Eine gute Gerade")[1] ?? " geht durch den Ursprung und nah an allen Punkten vorbei."}` });
      continue;
    }
    out.push({
      ...st,
      content: c.map((x) => (x.t === "choice" && x.options.some((o) => o.includes("antiproportional")) ? { ...x, options: x.options.map(kurzerZusammenhang) } : x)),
      ...(st.instruction.includes("Welcher Zusammenhang") ? { explanation: st.explanation.replace(/\$R\$ ist antiproportional zu \$E\$.*$/s, "$R$ ist antiproportional zu $E$: Doppeltes $E$ gibt halbes $R$.") } : {}),
    });
  }
  return out;
}
const MESS_XS = [[0.1, 0.2, 0.3, 0.4, 0.5], [0.1, 0.15, 0.2, 0.3, 0.4, 0.5], [0.2, 0.3, 0.4, 0.5, 0.6]];
const messLdr = (rng: Rng, stufe: 2 | 3, a: number, xs: number[]) => messreihe({
  aufgabe: stufe === 2 ? "Ein LDR wird mit einer Lampe aus verschiedenen Abständen beleuchtet. Gemessen werden die Beleuchtungsstärke und der Widerstand."
    : "Ein LDR wird unterschiedlich stark beleuchtet. Untersuche, wie der Widerstand $R$ von der Beleuchtungsstärke $E$ abhängt.",
  stufe,
  x: { symbol: "E", name: "Beleuchtungsstärke", einheit: "klx" },
  y: { symbol: "R", name: "Widerstand", einheit: "kΩ" },
  xs, modell: "antiproportional", params: [a], rauschen: 0.02,
  steigung: { einheit: "kΩ·klx", symbol: "k" },
  deutung: { frage: "Was zeigt die Messreihe?", richtig: "a", falsch: ["b"] },
}, rng);
/** Vergleichsreihe am Festwiderstand: I ist proportional zu U, damit die Antwort nicht in jeder Aufgabe dieselbe ist */
const messFest = (rng: Rng, stufe: 2 | 3) => {
  const a = pick(rng, [2, 4, 5, 10]);
  const xs = pick(rng, [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [2, 3, 4, 5, 6]]);
  const m = messreihe({
    aufgabe: "Zum Vergleich mit dem LDR: An einem Festwiderstand werden die Spannung $U$ und die Stromstärke $I$ gemessen.",
    stufe,
    x: { symbol: "U", name: "Spannung", einheit: "V" },
    y: { symbol: "I", name: "Stromstärke", einheit: "mA" },
    xs, modell: "proportional", params: [a], rauschen: 0.02,
    steigung: { einheit: "mA/V", symbol: "k" },
    deutung: { frage: "Was zeigt die Messreihe?", richtig: "a", falsch: ["b"] },
  }, rng);
  const deutung = schritt("Was gilt für die Messwerte?", [wahl(rng, "$U : I$ ist etwa immer gleich.", [
    WG("$U \\cdot I$ ist etwa immer gleich.", "Rechne $U \\cdot I$ für die erste und die letzte Zeile der Tabelle aus. Kommt dasselbe heraus?"),
    WG("$U + I$ ist etwa immer gleich.", "Addiere die Werte der ersten und der letzten Zeile. Kommt dasselbe heraus?"),
  ])], "Rechne für zwei Zeilen der Tabelle nach.", "Der Quotient $U : I$ ist für alle Messpunkte ungefähr gleich. Er ist der Widerstand, und der bleibt beim Festwiderstand gleich.");
  return { m, a, xs, deutung };
};
const versuchS2: Werk = (rng) => {
  if (rng() < 0.4) {
    const v = messFest(rng, 2);
    return { intro: v.m.intro, steps: versuchSteps(v.m.steps, v.deutung), context: `versuch 2 fest ${v.a} ${v.xs.join(",")}` };
  }
  const a = pick(rng, [3, 4, 5, 6]);
  const xs = pick(rng, MESS_XS);
  const m = messLdr(rng, 2, a, xs);
  const deutung = schritt("Was gilt für die Messwerte?", [wahl(rng, "$E \\cdot R$ ist etwa immer gleich.", [
    WG("$E : R$ ist etwa immer gleich.", "Rechne $E : R$ für die erste und die letzte Zeile der Tabelle aus. Kommt dasselbe heraus?"),
    WG("$E + R$ ist etwa immer gleich.", "Addiere die Werte der ersten und der letzten Zeile. Kommt dasselbe heraus?"),
  ])], "Rechne für zwei Zeilen der Tabelle nach.", `Das Produkt $E \\cdot R$ ist für alle Messpunkte ungefähr ${deutsch(a)} kΩ · klx. Das ist die Steigung $k$.`);
  return { intro: m.intro, steps: versuchSteps(m.steps, deutung), context: `versuch 2 ${a} ${xs.length}` };
};
const versuchS3: Werk = (rng) => {
  if (rng() < 0.4) {
    const v = messFest(rng, 3);
    const neu = pick(rng, [8, 10, 12]);
    const i = r3(v.m.steigung * neu);
    const vor = schritt(`Sage voraus: Wie groß ist $I$ bei $U = ${neu}\\,\\mathsf{V}$?`, [groesseFeld(i, "mA", "$I =$", { rel: 0.1, fehler: [{ wert: r3(neu / v.m.steigung), frage: "Wird die Spannung größer, wie ändert sich dann die Stromstärke an einem Festwiderstand?" }] })],
      "Du kennst die Steigung $k$ aus dem Diagramm $I$ über $U$.", `$I = k \\cdot U$, also etwa ${deutsch(i)} mA.`);
    return { intro: v.m.intro, steps: [...versuchSteps(v.m.steps, v.deutung), vor], context: `versuch 3 fest ${v.a} ${v.xs.join(",")} ${neu}` };
  }
  const a = pick(rng, [2, 3, 4, 5, 6]);
  const xs = pick(rng, MESS_XS);
  const m = messLdr(rng, 3, a, xs);
  const neu = pick(rng, [0.8, 1, 1.5, 2]);
  const r = r3(m.steigung / neu);
  const deutung = schritt(`Sage voraus: Wie groß ist $R$ bei $E = ${String(neu).replace(".", "{,}")}\\,\\mathsf{klx}$?`, [groesseFeld(r, "kΩ", "$R =$", { rel: 0.1, fehler: [{ wert: r3(m.steigung * neu), frage: "Wird die Beleuchtung stärker, wird dann der Widerstand größer oder kleiner?" }] })],
    "Du kennst die Steigung $k$ aus dem Diagramm $R$ über $1/E$.", `$R = k : E$, also etwa ${deutsch(r)} kΩ.`);
  return { intro: m.intro, steps: versuchSteps(m.steps, deutung), context: `versuch 3 ${a} ${xs.length} ${neu}` };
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
const PSE_BILD: Content = tab(["Periode", "III", "IV", "V"], [["2", "B (Bor)", "C (Kohlenstoff)", "N (Stickstoff)"], ["3", "Al (Aluminium)", "Si (Silicium)", "P (Phosphor)"], ["4", "Ga (Gallium)", "Ge (Germanium)", "As (Arsen)"], ["5", "In (Indium)", "Sn (Zinn)", "Sb (Antimon)"]]);
const HL_FALSCH = [
  WG("Aluminium", "Aluminium ist ein Metall. Wie gut leitet ein Metall?"), WG("Zinn", "Zinn ist hier ein Metall. Wie gut leitet es?"),
  WG("Indium", "Indium ist ein Metall. Wie gut leitet es?"), WG("Stickstoff", "Stickstoff ist bei Zimmertemperatur ein Gas. Leitet er den Strom?"),
];
const III_V = [["Gallium", "Phosphor"], ["Indium", "Phosphor"], ["Indium", "Antimon"], ["Gallium", "Antimon"], ["Aluminium", "Arsen"], ["Aluminium", "Phosphor"]] as const;
const PAAR_FALSCH = [
  WG("Aluminium und Gallium", "Beide stehen in derselben Spalte. Wie viele Außenelektronen haben sie im Mittel?"),
  WG("Phosphor und Arsen", "Beide stehen in derselben Spalte. Wie viele Außenelektronen haben sie im Mittel?"),
  WG("Aluminium und Silicium", "Die beiden Spaltennummern ergeben im Mittel nicht 4. Welche Spalten passen zusammen?"),
  WG("Zinn und Indium", "Beide sind hier Metalle. Welche Spalten ergeben im Mittel 4 Außenelektronen?"),
];
const einordnenS3: Werk = (rng) => {
  const falsch = sample(rng, HL_FALSCH, 2);
  const options = sample(rng, ["Silicium", "Germanium", ...falsch.map((f) => f.text)], 4);
  const mistakes = options.flatMap((o, option) => { const f = falsch.find((x) => x.text === o); return f ? [{ option, message: f.grund }] : [{ option, message: `Du hast ${o} nicht angetippt. In welcher Spalte stehen die Halbleiter mit 4 Außenelektronen?` }]; });
  const tippen = schritt("Tippe die beiden Halbleiter an, die in der IV. Hauptgruppe stehen.", [PSE_BILD, { t: "choice", multiple: true, options, answer: options.flatMap((o, i) => (o === "Silicium" || o === "Germanium" ? [i] : [])), mistakes }],
    "Welche Elemente der Spalte IV werden in Chips und Dioden verwendet?", "Silicium und Germanium stehen in der IV. Hauptgruppe und sind Halbleiter.");
  const [x, y] = pick(rng, III_V);
  const paar = schritt("Galliumarsenid ist ein Halbleiter aus Gallium und Arsen. Welches Paar kann ebenso einen Halbleiter bilden?", [wahl(rng, `${x} und ${y}`, sample(rng, PAAR_FALSCH, 2))],
    "Zähle die Außenelektronen beider Elemente zusammen und teile durch 2.", `${x} steht in der III. und ${y} in der V. Hauptgruppe. Im Mittel sind es wie bei Silicium 4 Außenelektronen.`);
  return { intro: [], steps: [tippen, paar], context: `einordnen 3 ${options.join("|")} ${x}${y}` };
};

type HlRichtung = "plus" | "minus" | "ort";
const HL_SZENEN: Wahlszene<HlRichtung>[] = [
  { s: "An einen Silicium-Kristall wird eine Spannung gelegt. Betrachte die freien Elektronen.", r: "plus", w: "e" },
  { s: "An einen Silicium-Kristall wird eine Spannung gelegt. Betrachte die Löcher.", r: "minus", w: "loch" },
  { s: "An einen Silicium-Kristall wird eine Spannung gelegt. Betrachte die Atomrümpfe.", r: "ort", w: "atom" },
  { s: "An einen Germanium-Kristall ist eine Batterie angeschlossen. Betrachte die freien Elektronen.", r: "plus", w: "e" },
  { s: "An einen Germanium-Kristall ist eine Batterie angeschlossen. Betrachte die Löcher.", r: "minus", w: "loch" },
  { s: "Ein Silicium-Kristall liegt in einem Stromkreis. Betrachte die Silicium-Atome des Gitters.", r: "ort", w: "atom" },
  { s: "Ein Germanium-Kristall liegt in einem Stromkreis. Betrachte die Germanium-Atome des Gitters.", r: "ort", w: "atom" },
];
const hlEinzel = optionenSzene<HlRichtung>("Wie bewegen sie sich?",
  { plus: "Sie wandern zum Pluspol.", minus: "Sie wandern zum Minuspol.", ort: "Sie bleiben an ihrem Platz." },
  (sz) => {
    const f = sz.w === "atom" ? "Sitzen diese Atome fest im Gitter, oder können sie wandern?" : sz.w === "e" ? "Welche Ladung trägt ein Elektron, und welcher Pol zieht sie an?" : "Ein Loch ist eine fehlende negative Ladung. Wie verhält es sich dann?";
    return { plus: f, minus: f, ort: sz.w === "atom" ? f : "Kann sich dieses Teilchen durch den Kristall bewegen?" };
  },
  "Welche Ladung hat das betrachtete Teilchen, und ist es fest im Gitter?",
  (sz) => (sz.r === "ort" ? "Die Atome sitzen fest im Gitter." : sz.r === "plus" ? "Freie Elektronen sind negativ und wandern zum Pluspol." : "Springt ein Elektron in ein Loch, ist das Loch danach dort, wo das Elektron herkam. So wandert das Loch wie eine positive Ladung zum Minuspol."));
/** Löcher springen: Plätze 1 bis 6 in einer Reihe, ein Loch; ein- bis dreimal springt ein Nachbarelektron zum Pluspol hinein */
const lochSprung = (rng: Rng) => {
  const plusRechts = rng() < 0.5;
  const mal = pick(rng, [1, 2, 3]);
  // gerechnet für Pluspol rechts (Loch wandert nach links), bei Pluspol links gespiegelt
  const von = pick(rng, [3, 4, 5].filter((p) => p > mal));
  const spiegel = (p: number) => (plusRechts ? p : 7 - p);
  const start = spiegel(von), ziel = spiegel(von - mal);
  const falsch = spiegel(von + mal);
  const wie = ["Einmal", "Zweimal nacheinander", "Dreimal nacheinander"][mal - 1]!;
  const reihe = tab(["Platz", "1", "2", "3", "4", "5", "6"], [["", ...Array.from({ length: 6 }, (_, i) => (i + 1 === start ? "Loch" : "e⁻"))]]);
  return schritt(`${plusRechts ? "Links liegt der Minuspol, rechts der Pluspol." : "Links liegt der Pluspol, rechts der Minuspol."} ${wie} springt ein Nachbarelektron in das Loch. Auf welchem Platz ist das Loch danach?`,
    [reihe, T("Platz: ", { gap: "number", answer: ziel, tolerance: 0, mistakes: falsch >= 1 && falsch <= 6 ? [{ value: falsch, message: "Elektronen bewegen sich zum Pluspol. Von welcher Seite springen sie also in das Loch?" }] : [] } as never)],
    "Das Elektron bewegt sich zum Pluspol. Wo ist nach dem Sprung die Lücke?",
    `Bei jedem Sprung rückt das Elektron zum Pluspol und das Loch in die Gegenrichtung. Nach ${mal === 1 ? "einem Sprung" : mal === 2 ? "zwei Sprüngen" : "drei Sprüngen"} ist es auf Platz ${ziel}.`);
};
const hlS1: Werk = (rng) => {
  const sz = pick(rng, HL_SZENEN);
  const g = hlEinzel(rng, sz);
  const sprung = lochSprung(rng);
  return { intro: [], steps: [...g.steps.map((st) => ({ ...st, instruction: `${sz.s} ${st.instruction}` })), sprung], context: `hl 1 ${sz.s} ${sprung.instruction.slice(0, 20)} ${JSON.stringify(sprung.content[0])}` };
};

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
  "Welche Teilchen sind fest in das Kristallgitter eingebaut?",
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
  { frage: "Warum wird die Sperrschicht nicht immer breiter?", richtig: "Die Ladungen der Grenze stoßen Elektronen ab.", falsch: [WG("Die Fremdatome versperren mechanisch den Weg.", "Fremdatome sind einzelne Atome im Gitter. Welche Kraft hält weitere Elektronen zurück?"), WG("Es gibt im n-Gebiet keine Elektronen mehr.", "Im n-Gebiet sind noch sehr viele freie Elektronen. Was hält sie zurück?")], hint: "Im p-Gebiet bleiben negativ geladene Fremdatome zurück. Was bewirken sie bei weiteren Elektronen?", erklaerung: "Die negativen Fremdatome im p-Gebiet stoßen weitere Elektronen ab. Dadurch kommt die Wanderung bald zum Stillstand." },
  { frage: "Warum leitet ein pn-Übergang ohne äußere Spannung keinen Strom durch einen Stromkreis?", richtig: "Es fehlt ein Antrieb durch eine Quelle.", falsch: [WG("Die Sperrschicht ist aus einem Metall.", "Die Sperrschicht ist ein Teil des Halbleiters. Was fehlt im Stromkreis?"), WG("Er hat überhaupt keine Elektronen.", "Im n-Gebiet gibt es viele freie Elektronen. Was fehlt, damit sie dauerhaft fließen?")], hint: "Was braucht jeder Stromkreis, damit Strom fließt?", erklaerung: "Ohne Quelle gibt es keinen Antrieb für einen dauerhaften Strom." },
  { frage: "Woraus besteht eine Diode?", richtig: "aus einem n-Gebiet und einem p-Gebiet", falsch: [WG("aus zwei n-Gebieten", "Dann gäbe es keine Grenze zwischen Elektronen und Löchern. Was braucht man für eine Sperrschicht?"), WG("aus einem Metall und einem Isolator", "Eine Diode ist ein Halbleiterbauteil. Welche zwei Arten von Halbleitern gibt es?")], hint: "Welche zwei Arten von Halbleitern braucht man, damit eine Sperrschicht entsteht?", erklaerung: "Eine Diode besteht aus einem n-dotierten und einem p-dotierten Gebiet. An der Grenze liegt die Sperrschicht." },
];
const pnS1 = pool2(PN_POOL);
/** Schaltbild ohne Leuchtschein: eine leuchtende Lampe würde die Antwort verraten */
const ohneSchein = (c: Content): Content => ({ ...c, animate: false }) as unknown as Content;
type Polung = "durch" | "sperr";
const POL_SZENEN: Wahlszene<Polung>[] = [
  { s: "Der Pluspol der Batterie ist mit dem p-Gebiet verbunden, der Minuspol mit dem n-Gebiet.", r: "durch" },
  { s: "Der Minuspol liegt am n-Gebiet, der Pluspol am p-Gebiet.", r: "durch" },
  { s: "Die Anode (p-Seite) einer Diode liegt am Pluspol.", r: "durch" },
  { s: "Der Pluspol der Batterie ist mit dem n-Gebiet verbunden, der Minuspol mit dem p-Gebiet.", r: "sperr" },
  { s: "Der Minuspol liegt am p-Gebiet, der Pluspol am n-Gebiet.", r: "sperr" },
  { s: "Die Kathode (n-Seite) einer Diode liegt am Pluspol.", r: "sperr" },
  { s: "Sieh dir die Schaltung an. Betrachte die Sperrschicht der Diode.", r: "durch", w: "bild" },
  { s: "Sieh dir die Schaltung an. Betrachte die Sperrschicht der Diode.", r: "sperr", w: "bild" },
];
const pnEinzel = (rng: Rng, sz: Wahlszene<Polung>): Gen => {
  const texte: Record<string, string> = { durch: "Die Sperrschicht wird abgebaut, Strom fließt.", sperr: "Die Sperrschicht wird breiter, kaum Strom fließt.", gleich: "Die Sperrschicht bleibt gleich, Strom fließt." };
  const gruende: Record<string, string> = {
    durch: "Schau, welches Gebiet am Pluspol liegt. Werden die Ladungsträger zur Grenze hin oder von ihr weg gezogen?",
    sperr: "Schau, welches Gebiet am Pluspol liegt. Werden die Ladungsträger zur Grenze hin oder von ihr weg gezogen?",
    gleich: "Die äußere Spannung schiebt die Ladungsträger. Kann die Sperrschicht dann gleich bleiben?",
  };
  // Schaltbild: Diode in Durchlass- oder Sperrrichtung zur Batterie
  const pol = rng() < 0.5;
  const bild: Content[] = sz.w === "bild" ? [ohneSchein(zeige(diodenAufbau([[D((sz.r === "sperr") !== pol), L("L")]], pol)))] : [];
  return {
    intro: [T(sz.s), ...bild],
    steps: [schritt("Was geschieht an der Sperrschicht?", [wahl(rng, texte[sz.r]!, Object.keys(texte).filter((k) => k !== sz.r).map((k) => WG(texte[k]!, gruende[k]!)))],
      "Schiebt die Quelle Elektronen und Löcher zur Grenze hin oder von ihr weg?", sz.r === "durch" ? "Durchlassrichtung: Die Quelle schiebt Elektronen und Löcher in die Sperrschicht. Sie wird abgebaut, Strom fließt." : "Sperrrichtung: Die Quelle zieht Elektronen und Löcher von der Grenze weg. Die Sperrschicht wird breiter, es fließt fast kein Strom.")],
    context: `pn 2 ${sz.s} ${sz.r} ${pol}`,
  };
};
/** je Aufgabe einmal Durchlass und einmal Sperr */
const pnS2: Werk = (rng) => {
  const a = pick(rng, POL_SZENEN.filter((x) => x.r === "durch"));
  const b = pick(rng, POL_SZENEN.filter((x) => x.r === "sperr"));
  const [erst, zweit] = rng() < 0.5 ? [a, b] : [b, a];
  const gen = [erst, zweit].map((sz) => ({ sz, g: pnEinzel(rng, sz) }));
  const steps = gen.map(({ sz, g }) => ({ ...g.steps[0]!, instruction: `${sz.s} ${g.steps[0]!.instruction}`, content: [...(g.intro ?? []).filter((c) => c.t !== "text"), ...g.steps[0]!.content] }));
  return { intro: [], steps, context: `pn 2 ${gen.map((x) => x.g.context).join("|")}` };
};
/** Energiestufe am pn-Übergang als Bild: links n-Gebiet, rechts p-Gebiet; h = Höhe der Stufe für Elektronen */
const stufenBild = (h: number, spiegel: boolean): Content => ({ t: "coord", xMin: 0, xMax: 10, xStep: 1, xLabelEvery: 99, yMin: 0, yMax: 6, yStep: 1, yLabelEvery: 99, xLabel: "Ort", yLabel: "Energie der Elektronen", grid: false,
  lines: [{ points: (spiegel ? [[0.5, 1 + h], [4, 1 + h], [6, 1], [9.5, 1]] : [[0.5, 1], [4, 1], [6, 1 + h], [9.5, 1 + h]]) as [number, number][], color: "g1" }],
  points: [{ at: [2, spiegel ? 1 + h : 1], label: spiegel ? "p" : "n", place: "s" }, { at: [8, spiegel ? 1 : 1 + h], label: spiegel ? "n" : "p", place: "s" }] });
type Lage = "durch" | "sperr";
const stufenFrage = (rng: Rng) => {
  const lage = pick(rng, ["durch", "sperr"] as Lage[]), spiegel = rng() < 0.5;
  const hoehen = [0.8, 2.5, 4.2];
  const ordnung = sample(rng, [0, 1, 2], 3);
  const richtig = lage === "durch" ? 0 : 2;
  return schritt(`Das erste Bild zeigt die Energiestufe an einer Diode ohne Spannung. Welches Bild zeigt sie in ${lage === "durch" ? "Durchlassrichtung" : "Sperrrichtung"}?`,
    [stufenBild(2.5, spiegel), { t: "choice", options: ["A", "B", "C"], answer: [ordnung.indexOf(richtig)], cards: ordnung.map((i) => stufenBild(hoehen[i]!, spiegel)),
      mistakes: ordnung.flatMap((i, option) => (i === richtig ? [] : [{ option, message: i === 1 ? "Die Quelle ändert, wie schwer die Elektronen über die Grenze kommen. Bleibt die Stufe dann gleich hoch?" : "Überlege, ob die Quelle das Überqueren der Grenze leichter oder schwerer macht." }])) }],
    "Wird es für die Elektronen leichter oder schwerer, über die Grenze zu kommen?",
    lage === "durch" ? "In Durchlassrichtung wird die Energiestufe kleiner. Die Elektronen kommen leicht über die Grenze." : "In Sperrrichtung wird die Energiestufe größer. Die Elektronen kommen nicht mehr über die Grenze.");
};
const ENERGIE_POOL: Frage[] = [
  { frage: "In einer LED fällt ein Elektron an der Grenzschicht in ein Loch. Was geschieht mit seiner Energie?", richtig: "Sie wird als Licht abgegeben.", falsch: [WG("Sie wird vom Elektron aufgenommen.", "Das Elektron fällt auf eine niedrigere Energiestufe. Nimmt es dabei Energie auf oder gibt es sie ab?"), WG("Sie wird in chemische Energie umgewandelt.", "In der LED reagiert nichts chemisch. In welcher Form wird die Energie frei?")], hint: "Das Elektron fällt auf eine niedrigere Energiestufe. Wohin geht die Differenz?", erklaerung: "Beim Fall in das Loch gibt das Elektron Energie ab. In der LED wird sie als Licht abgegeben." },
  { frage: "Warum braucht eine Diode eine Mindestspannung, bevor Strom fließt?", richtig: "Die Elektronen müssen eine Energiestufe überwinden.", falsch: [WG("Die Diode muss erst warm werden.", "Auch eine kalte Diode leitet ab der Schwellenspannung sofort. Was muss die Quelle den Elektronen geben?"), WG("Die Fremdatome müssen erst wandern.", "Die Fremdatome sitzen fest im Gitter. Was müssen die Elektronen an der Grenze schaffen?")], hint: "Die Spannung gibt an, wie viel Energie jedes Elektron von der Quelle bekommt.", erklaerung: "Am pn-Übergang müssen die Elektronen eine Energiestufe überwinden. Erst ab der Schwellenspannung bekommen sie genug Energie dafür." },
  { frage: "Woher kommt die Energie, die ein Elektron in der LED als Licht abgibt?", richtig: "von der Spannungsquelle", falsch: [WG("aus dem Kern der Atome", "Im Kern ändert sich nichts. Wer hebt das Elektron auf die höhere Stufe?"), WG("aus der Umgebungswärme", "Die LED leuchtet auch in einem kalten Raum. Was treibt die Elektronen an?")], hint: "Wer gibt den Elektronen im Stromkreis Energie?", erklaerung: "Die Quelle gibt den Elektronen Energie. An der Grenzschicht geben sie diese Energie als Licht ab." },
  { frage: "Was geschieht mit der Energiestufe an der Diode, wenn man die Spannung in Durchlassrichtung erhöht?", richtig: "Sie wird kleiner.", falsch: [WG("Sie wird größer.", "In Durchlassrichtung schiebt die Quelle die Ladungsträger zur Grenze. Wird das Überqueren dann schwerer?"), WG("Sie bleibt gleich.", "Die Spannung wirkt an der Grenze. Kann die Stufe dann gleich bleiben?")], hint: "Wird das Überqueren der Grenze leichter oder schwerer?", erklaerung: "In Durchlassrichtung wird die Stufe kleiner, deshalb kann Strom fließen." },
  { frage: "Was bedeutet eine große Energiestufe am pn-Übergang für ein Elektron?", richtig: "Es braucht mehr Energie, um hinüberzukommen.", falsch: [WG("Es kommt ohne Energie hinüber.", "Eine Stufe nach oben kostet Energie. Kann man sie kostenlos steigen?"), WG("Es wird langsam zu einem Loch.", "Ein Loch ist eine fehlende Elektronenstelle. Was kostet das Hinüberkommen?")], hint: "Denke an eine Treppe: Was kostet die höhere Stufe?", erklaerung: "Je größer die Stufe, desto mehr Energie muss die Quelle jedem Elektron geben." },
  { frage: "Eine LED leuchtet rot, eine andere blau. Was gilt für die Energiestufe der blauen LED?", richtig: "Sie ist größer als bei der roten.", falsch: [WG("Sie ist kleiner als bei der roten.", "Blaues Licht trägt mehr Energie als rotes. Woher kommt diese Energie beim Fall?"), WG("Sie ist genauso groß wie bei der roten.", "Die Farbe hängt von der Energie ab, die beim Fall frei wird. Ist die gleich?")], hint: "Blaues Licht trägt mehr Energie als rotes.", erklaerung: "Die blaue LED gibt mehr Energie je Elektron ab, ihre Energiestufe ist größer." },
];
const pnS3: Werk = (rng) => {
  const s1 = stufenFrage(rng);
  const g = fragen(ENERGIE_POOL, rng, 1);
  return { intro: [], steps: [s1, ...g.steps], context: `pn 3 ${JSON.stringify(s1.content[1])} ${g.context}` };
};

const TECHNIK_BAUTEIL = [
  { links: "Leuchtdiode", rechts: "Anzeigelampe am Fernseher", familie: "licht", grund: "Die Leuchtdiode gibt sichtbares Licht ab. Wo braucht man ein kleines Lämpchen?" },
  { links: "Solarzelle", rechts: "Taschenrechner ohne Batterie", grund: "Die Solarzelle liefert elektrische Energie aus Licht. Was braucht sie zum Betrieb?" },
  { links: "Diode", rechts: "Gleichrichter im Netzteil", grund: "Eine Diode lässt Strom nur in eine Richtung durch. Wo ist das nützlich?" },
  { links: "NTC-Widerstand", rechts: "Fieberthermometer", grund: "Sein Widerstand hängt von der Temperatur ab. Wo wird Temperatur gemessen?" },
  { links: "LDR", rechts: "Dämmerungsschalter der Straßenlampe", grund: "Sein Widerstand hängt vom Licht ab. Wo soll das Gerät auf Helligkeit reagieren?" },
  { links: "Computerchip", rechts: "Rechnen im Handy", grund: "Ein Chip enthält sehr viele winzige Halbleiterbauteile. Wozu dient er?" },
  { links: "Infrarot-LED", rechts: "Fernbedienung", familie: "licht", grund: "Sie sendet unsichtbares Licht aus. Wo überträgt man damit ein Signal?" },
];
const technikS1 = paarAufgabe(TECHNIK_BAUTEIL, "Welches Halbleiterbauteil steckt in welcher Anwendung?", "Was tut das Bauteil: Licht abgeben, Licht aufnehmen, Temperatur messen, Strom nur in eine Richtung lassen?", "Halbleiter stecken in fast jedem elektrischen Gerät.", "technik 1");
// Je Familie wird nur eine Karte gezogen: Zwei Karten mit derselben Eigenschaft wären vertauschbar.
const TECHNIK_EIGENSCHAFT = [
  { links: "lässt Strom nur in eine Richtung durch", rechts: "macht im Ladegerät aus Wechselspannung Gleichspannung", familie: "richtung", grund: "Welche Anwendung braucht Strom in nur einer Richtung?" },
  { links: "gibt Licht ab, wenn Strom fließt", rechts: "leuchtet in der Fußgängerampel", familie: "abgabe", grund: "Welche Anwendung soll sichtbar leuchten?" },
  { links: "gibt unsichtbares Infrarotlicht ab", rechts: "sendet Signale an den Fernseher", familie: "abgabe", grund: "Infrarot sieht man nicht. Wo überträgt man damit etwas?" },
  { links: "liefert eine Spannung, wenn Licht darauf fällt", rechts: "versorgt einen Parkscheinautomaten", familie: "lichtein", grund: "Wo wird Energie aus dem Sonnenlicht gebraucht?" },
  { links: "Widerstand sinkt bei Licht", rechts: "schaltet die Gartenleuchte bei Dunkelheit ein", familie: "lichtein", grund: "Welche Anwendung soll auf die Helligkeit reagieren?" },
  { links: "wandelt Licht in ein elektrisches Signal um", rechts: "erkennt in der Lichtschranke eine Unterbrechung", familie: "lichtein", grund: "Wo merkt ein Gerät, dass kein Licht mehr ankommt?" },
  { links: "Widerstand sinkt bei Wärme", rechts: "meldet der Heizung die Raumtemperatur", familie: "temp", grund: "Welche Anwendung muss wissen, wie warm es ist?" },
  { links: "Widerstand steigt bei Kälte stark an", rechts: "warnt im Auto vor Glatteis", familie: "temp", grund: "Welche Anwendung soll bei niedriger Temperatur etwas melden?" },
  { links: "wechselt sehr schnell zwischen Leiten und Sperren", rechts: "rechnet im Prozessor eines Handys", familie: "schalten", grund: "Welche Anwendung muss in jeder Sekunde sehr viele Schaltvorgänge ausführen?" },
  { links: "sehr viele winzige Schalter passen auf eine kleine Fläche", rechts: "speichert Fotos auf einer Speicherkarte", familie: "schalten", grund: "Wo müssen sehr viele Informationen auf kleinem Raum Platz finden?" },
  { links: "Leitfähigkeit lässt sich durch Fremdatome einstellen", rechts: "macht aus einem Silicium-Kristall n- und p-Gebiete", familie: "dotieren", grund: "Wobei baut man gezielt andere Atome in den Kristall ein?" },
  { links: "leitet mit wenigen Fremdatomen viel besser", rechts: "stellt beim Bau eines Chips gut leitende Bahnen im Silicium her", familie: "dotieren", grund: "Wo will man, dass nur bestimmte Stellen im Kristall gut leiten?" },
];
const technikS2 = paarAufgabe(TECHNIK_EIGENSCHAFT, "Welche Eigenschaft wird in welcher Anwendung genutzt?", "Was muss das Bauteil in der Anwendung leisten?", "Jede Anwendung nutzt eine besondere Eigenschaft des Halbleiters.", "technik 2");
const ABWAEGEN_POOL: Frage[] = [
  { frage: "Eine Stadt ersetzt ihre Straßenlampen durch LED-Lampen. Welches Argument spricht am stärksten dafür?", richtig: "Sie brauchen weniger Energie und halten lange.", falsch: [WG("LEDs sind sehr klein und passen sogar in ein Handy.", "Ist die Größe bei einer Straßenlampe der wichtigste Punkt?"), WG("LEDs bestehen zum Teil aus seltenen Rohstoffen der Erde.", "Sind seltene Rohstoffe ein Vorteil für die Stadt?")], hint: "Was zählt für eine Lampe, die jede Nacht leuchtet?", erklaerung: "Straßenlampen leuchten lange: Wenig Energie und lange Lebensdauer sparen Geld und Wartung." },
  { frage: "Eine Firma wirbt: „Unsere Solarzellen sind klimafreundlich.“ Welches Argument spricht am stärksten dagegen?", richtig: "Ihre Herstellung braucht viel Energie.", falsch: [WG("Sie haben keine beweglichen Teile.", "Ist das ein Nachteil oder ein Vorteil?"), WG("Sie liefern im Sommer mehr als im Winter.", "Das ist wahr, aber widerspricht das der Aussage „klimafreundlich“?")], hint: "Was passiert, bevor die Solarzelle das erste Mal Strom liefert?", erklaerung: "Die Herstellung der Siliciumzellen ist energieaufwendig. Erst nach einiger Betriebszeit gleicht die Zelle das aus." },
  { frage: "Ein Handy bekommt einen noch kleineren Chip. Was spricht dabei für die Halbleitertechnik?", richtig: "Mehr Bauteile passen auf kleinen Raum.", falsch: [WG("Alte Chips lassen sich danach besonders leicht recyceln.", "Stimmt das? Und wäre das ein Grund für einen kleineren Chip?"), WG("Kleine Chips vertragen auch jede noch so große Hitze.", "Was geschieht mit Halbleitern bei Überhitzung?")], hint: "Was bringt „kleiner“ für die Zahl der Bauteile?", erklaerung: "Kleine Bauteile bedeuten mehr Rechenleistung auf derselben Fläche." },
  { frage: "Du willst ein altes Smartphone wegwerfen. Welches Problem der Halbleitertechnik zeigt sich dabei?", richtig: "Die Stoffe im Chip sind schwer zu trennen.", falsch: [WG("Der Chip nutzt sich im Betrieb ab.", "Halbleiter haben keine beweglichen Teile. Was ist beim Wegwerfen schwierig?"), WG("Der Chip braucht wenig Strom.", "Ist wenig Strom ein Problem beim Wegwerfen?")], hint: "Was ist beim Recycling von Chips schwierig?", erklaerung: "In Chips stecken viele Stoffe in winzigen Mengen. Das Trennen beim Recycling ist aufwendig." },
  { frage: "Ein Elektroauto braucht viele Halbleiterbauteile. Was ist ein Risiko dabei?", richtig: "Seltene Rohstoffe wie Gallium werden knapp.", falsch: [WG("Die Halbleiter im Auto verschleißen schnell durch Reibung.", "Haben Halbleiterbauteile bewegliche Teile?"), WG("Die Halbleiterbauteile sind viel zu groß für ein Auto.", "Wie groß sind Halbleiterbauteile?")], hint: "Woher kommen die Stoffe für die Bauteile?", erklaerung: "Für manche Bauteile braucht man seltene Rohstoffe. Sie sind begrenzt und oft nur in wenigen Ländern zu finden." },
  { frage: "Ein Fernseher mit Röhren wurde durch Halbleitertechnik ersetzt. Welcher Vorteil ist für den Haushalt am wichtigsten?", richtig: "Er braucht weniger Energie und ist kleiner.", falsch: [WG("Seine Bauteile sind schwer zu recyceln.", "Ist das ein Vorteil?"), WG("Er braucht Reinräume zum Laufen.", "Wo braucht man Reinräume: beim Herstellen oder beim Fernsehen?")], hint: "Was merkt man im Alltag am Stromverbrauch und am Platz?", erklaerung: "Halbleitergeräte sind klein und sparsam." },
  { frage: "Eine Ladestation soll in einem heißen Schaltschrank arbeiten. Was spricht gegen normale Halbleiter?", richtig: "Zu große Hitze zerstört sie.", falsch: [WG("Sie sind für den Schrank viel zu klein.", "Ist geringe Größe in der Hitze das Problem?"), WG("Sie haben gar keine beweglichen Teile.", "Ist das bei Hitze ein Nachteil?")], hint: "Was geschieht mit vielen Halbleitern bei Überhitzung?", erklaerung: "Halbleiter sind empfindlich gegen Überhitzung. Deshalb werden sie gekühlt." },
  { frage: "Ein Mädchen sagt: „LEDs halten ewig, also sind sie nie ein Umweltproblem.“ Was entgegnest du?", richtig: "Herstellung und Entsorgung bleiben ein Aufwand.", falsch: [WG("LEDs halten eigentlich nur wenige Stunden.", "LEDs halten viele Jahre. Wo liegt dann der Aufwand?"), WG("Sie hat recht, lange Lebensdauer reicht.", "Werden LEDs ohne Rohstoffe und Energie gebaut und nie entsorgt?")], hint: "Denke an den ganzen Lebensweg, nicht nur an die Betriebszeit.", erklaerung: "Lange Lebensdauer ist gut, aber Herstellung und Entsorgung kosten Rohstoffe und Energie." },
];
const technikS3 = pool2(ABWAEGEN_POOL);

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
    `${an.length > 1 ? "Es leuchten" : "Es leuchtet"} ${an.length ? liste(an.map((n) => n.replace("_", ""))) : "keine Lampe"}. Strom fließt nur durch Zweige, in denen jede Diode in Durchlassrichtung liegt (Dreieck zeigt zum Minuspol).`);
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
/** Polaritätsprüfer bauen: bei der gezeichneten Polung soll nur eine bestimmte Lampe leuchten; die dritte Lampe fehlt, leuchtet immer oder hat eine eigene Diode */
const diodeS3: Werk = (rng) => {
  const plusOben = rng() < 0.5;
  const hell = rng() < 0.5 ? "L_1" : "L_2";
  const dunkel = hell === "L_1" ? "L_2" : "L_1";
  const dritte = pick(rng, ["keine", "immer", "wieHell", "wieDunkel"] as const);
  const u = pick(rng, [4.5, 6, 9]);
  const fest: SchaltFest[] = [plusOben ? { art: "quelle", name: "B", wert: u, x: 0, y: 0, dreh: 90 } : { art: "quelle", name: "B", wert: u, x: 0, y: 2, dreh: 270 }];
  const mitD3 = dritte === "wieHell" || dritte === "wieDunkel";
  const leiste = [{ art: "diode" as const, name: "D_1" }, { art: "lampe" as const, name: "L_1" }, { art: "diode" as const, name: "D_2" }, { art: "lampe" as const, name: "L_2" },
    ...(mitD3 ? [{ art: "diode" as const, name: "D_3" }] : []), ...(dritte !== "keine" ? [{ art: "lampe" as const, name: "L_3" }] : [])];
  const oben = plusOben ? 0 : 1, unten = 1 - oben; // Klemmen der Quelle an der oberen und unteren Leitung
  const teile: { x: number; y: number; dreh: 0 | 90 | 180 | 270 }[] = [];
  const drahte: SchaltDraht[] = [];
  /** Zweig mit Diode (leitet = bei der gezeichneten Polung in Durchlassrichtung) und Lampe */
  const zweig = (k: number, leitet: boolean) => {
    const x = 3 * (k + 1), di = 2 * k + 1, li = 2 * k + 2;
    const anodeOben = leitet === plusOben;
    teile.push({ x, y: anodeOben ? 0 : 2, dreh: anodeOben ? 90 : 270 }, { x, y: 3, dreh: 90 });
    const topK = anodeOben ? 0 : 1;
    drahte.push([0, oben, di, topK], [di, 1 - topK, li, 0], [li, 1, 0, unten]);
  };
  zweig(0, hell === "L_1");
  zweig(1, hell === "L_2");
  if (mitD3) zweig(2, dritte === "wieHell");
  else if (dritte === "immer") { teile.push({ x: 9, y: 3, dreh: 90 }); drahte.push([0, oben, 5, 0], [5, 1, 0, unten]); }
  const leuchtet = dritte === "immer" || dritte === "wieHell" ? [hell, "L_3"] : [hell];
  const n = (x: string) => `$${x[0]}_${x.slice(2)}$`;
  const bau = bauenC({
    gap: "schaltplan", modus: "bauen", aufbau: { breite: dritte === "keine" ? 8 : 11, hoehe: 6, fest }, leiste,
    struktur: [{ art: "reihe", a: "D_1", b: "L_1" }, { art: "reihe", a: "D_2", b: "L_2" }, ...(mitD3 ? [{ art: "reihe" as const, a: "D_3", b: "L_3" }] : [])], szenarien: [{ leuchtet }],
    loesung: { teile, drahte },
  });
  const zusatz = dritte === "immer" ? " $L_3$ leuchtet bei beiden Polungen."
    : mitD3 ? ` $D_3$ gehört zu $L_3$. $L_3$ soll immer dasselbe tun wie ${n(dritte === "wieHell" ? hell : dunkel)}.` : "";
  const auftrag = `Baue einen Polaritätsprüfer für eine ${deutsch(u)}-V-Batterie: $D_1$ gehört zu $L_1$, $D_2$ zu $L_2$. Bei dieser Polung soll ${n(hell)} leuchten und ${n(dunkel)} nicht, nach dem Umpolen umgekehrt.${zusatz}`;
  return {
    intro: [],
    steps: [schritt(auftrag, [bau], "Jede Diode liegt in Reihe zu ihrer Lampe, die Zweige liegen nebeneinander. Wohin muss das Dreieck jeder Diode zeigen?",
      `Die Zweige liegen parallel. $D_1$ und $D_2$ zeigen in entgegengesetzte Richtungen: Bei der gezeichneten Polung lässt nur die Diode vor ${n(hell)} den Strom durch, nach dem Umpolen nur die andere.${mitD3 ? ` $D_3$ zeigt in dieselbe Richtung wie die Diode vor ${n(dritte === "wieHell" ? hell : dunkel)}.` : dritte === "immer" ? " $L_3$ hat keine Diode und leuchtet deshalb immer." : ""}`)],
    context: `diode 3 ${plusOben} ${hell} ${dritte} ${u}`,
  };
};

/** Diodenkennlinie: I = k · s · ln(1 + exp((U − U_S)/s)) mit s = 0,05 V (Knick bei U_S, darüber Gerade) */
const DIODEN = [
  { n: "eine Silicium-Diode", dat: "einer Silicium-Diode", us: 0.7, umax: 1.5, xs: 0.25 }, { n: "eine rote LED", dat: "einer roten LED", us: 1.8, umax: 3, xs: 0.5 },
  { n: "eine gelbe LED", dat: "einer gelben LED", us: 2.0, umax: 3, xs: 0.5 }, { n: "eine grüne LED", dat: "einer grünen LED", us: 2.2, umax: 3.5, xs: 0.5 },
  { n: "eine blaue LED", dat: "einer blauen LED", us: 2.8, umax: 4, xs: 0.5 }, { n: "eine Germanium-Diode", dat: "einer Germanium-Diode", us: 0.3, umax: 1.5, xs: 0.25 },
] as const;
const kennlinie = (d: { us: number; umax: number }, k: number, extra: Partial<Extract<Content, { t: "coord" }>> = {}, xStep = 0.25): Content =>
  ({ t: "coord", xMin: 0, xMax: d.umax, xStep, xLabelEvery: 0.5, yMin: 0, yMax: 40, yStep: 5, xLabel: "¤U¤ in V", yLabel: "¤I¤ in mA", grid: true,
    graphs: [{ fn: `${r3(k * 0.05)}*ln(1+exp((x-${d.us})/0.05))`, domain: [0, d.umax] }], ...extra }) as Content;
const steilheit = (d: (typeof DIODEN)[number]) => 40 / ((d.umax - d.us) * 1.05);
/** Ablesestellen liegen auf Gitterlinien */
const gitter = (d: (typeof DIODEN)[number]) => (d.umax > 2 ? 0.25 : 0.1);
const stellen = (von: number, bis: number, schritt: number) => Array.from({ length: Math.round(bis / schritt) }, (_, i) => r2((i + 1) * schritt)).filter((u) => u >= von - 1e-9 && u <= bis + 1e-9);
const kennS1: Werk = (rng) => {
  const d = pick(rng, DIODEN);
  const k = steilheit(d) * pick(rng, [0.7, 0.85, 1]);
  const xs = gitter(d);
  const us = sample(rng, stellen(d.us + 0.15, d.umax, xs), 2).sort((a, b) => a - b);
  const steps = us.map((u, i) => {
    const iw = r2(k * (u - d.us));
    return schritt(`Lies ab: Welcher Strom fließt bei ${deutsch(u)} V?`, [...(i === 0 ? [kennlinie(d, k, {}, xs)] : []), zahlFeld(iw, "mA", { label: `$I(${texZahl(u)}\\,\\mathrm{V}) =$`, tolerance: 2.5 })],
      "Gehe auf der Spannungsachse zum Wert, senkrecht hoch bis zur Kurve, dann waagerecht zur Stromachse.", `Bei ${deutsch(u)} V zeigt die Kennlinie etwa ${deutsch(Math.round(iw))} mA.`);
  });
  return { intro: [T(`Die Kennlinie zeigt, wie der Strom durch ${d.n} von der Spannung abhängt.`)], steps, context: `kenn 1 ${d.n} ${r3(k)} ${us.join(",")}` };
};
const kennS2: Werk = (rng) => {
  const [d1, d2] = sample(rng, DIODEN, 2) as [(typeof DIODEN)[number], (typeof DIODEN)[number]];
  const steps = [d1, d2].map((d, i) => {
    const k = steilheit(d) * pick(rng, [0.8, 1]);
    const tol = 0.1;
    const fehler = [
      { wert: d.umax, frage: "Das ist das Ende der Achse. Ab welcher Spannung beginnt der Strom deutlich zu steigen?" },
      { wert: r2(Math.floor((d.us - 0.15) / 0.25) * 0.25), frage: "Dort fließt noch kein Strom. Verlängere den steilen Teil der Kurve nach unten." },
      { wert: r2(d.us + 20 / k), frage: "Du hast eine Spannung in der Mitte des steilen Teils gewählt. Wo trifft dessen Verlängerung die Achse?" },
    ].filter((f) => f.wert > 0 && Math.abs(f.wert - d.us) > tol + 0.02);
    return schritt(`${i === 0 ? "Die Kennlinie gehört zu" : "Diese Kennlinie gehört zu"} ${d.dat}. Bestimme die Schwellenspannung.`, [kennlinie(d, k, {}, gitter(d)), zahlFeld(d.us, "V", { label: "$U_S =$", tolerance: tol, fehler })],
      "Verlängere den geraden, steilen Teil der Kurve nach unten bis zur Spannungsachse.", `Der steile Teil trifft die Spannungsachse bei etwa ${deutsch(d.us)} V. Unterhalb davon fließt fast kein Strom.`);
  });
  return { intro: [], steps, context: `kenn 2 ${d1.n}|${d2.n}` };
};
/** A und B liegen auf Gitterkreuzungen; die Kennlinie ist eine Gerade durch beide mit passender Schwellenspannung */
const KENN3: { d: (typeof DIODEN)[number]; ua: number; ub: number; ia: number; ib: number; us: number; k: number }[] = DIODEN.flatMap((d) => {
  const xs = stellen(d.us, d.umax, gitter(d));
  const out: { d: (typeof DIODEN)[number]; ua: number; ub: number; ia: number; ib: number; us: number; k: number }[] = [];
  for (const ua of xs) for (const ub of xs) for (const ia of [5, 10, 15]) for (const ib of [20, 25, 30, 35]) {
    if (ub - ua < 0.2) continue;
    const k = (ib - ia) / (ub - ua), us = ua - ia / k;
    // die gezeichnete Kurve ist im Knick rund: A darf höchstens 0,5 mA daneben liegen
    const rund = k * 0.05 * Math.log1p(Math.exp(-(ua - us) / 0.05));
    if (rund <= 0.5 && Math.abs(us - d.us) <= 0.15 && us + 40 / k <= d.umax + 0.4) out.push({ d, ua, ub, ia, ib, us: r3(us), k });
  }
  return out;
});
/** Schlussfrage zur Diodenkennlinie: Diode beurteilen, ein zweites Bauteil beurteilen oder einen Zwischenwert vorhersagen */
const kennSchluss = (rng: Rng, art: "diode" | "vergleich" | "zwischen", w: (typeof KENN3)[number] & { ra: number; rb: number }) => {
  const { d, ua, ub, ia, k, us, ra, rb } = w;
  if (art === "vergleich") {
    const um = pick(rng, [2, 3, 4]), im = pick(rng, [4, 5, 10]);
    return schritt(`Ein zweites Bauteil lässt bei ${um} V den Strom ${im} mA fließen, bei ${2 * um} V sind es ${2 * im} mA. Verhält es sich an diesen Stellen wie ein ohmscher Widerstand?`, [wahl(rng, "Ja, R ist beide Male gleich groß.", [
      WG("Nein, denn der Strom ist beide Male verschieden.", "Ohmsch heißt nicht: gleicher Strom. Berechne beide Male U : I."),
      WG("Nein, denn die Spannung wurde verdoppelt.", "Entscheidend ist der Quotient U : I. Wie groß ist er beide Male?"),
    ])], "Wie groß ist U : I bei der ersten und wie groß bei der zweiten Messung?", `Beide Male ist U : I = ${deutsch(r3((um / im) * 1000))} Ω. Der Widerstand bleibt gleich.`);
  }
  if (art === "zwischen") {
    const um = r2((ua + ub) / 2);
    const iw = r2(k * 0.05 * Math.log(1 + Math.exp((um - us) / 0.05)));
    return schritt(`Lies an der Kennlinie ab: Welcher Strom fließt bei ${deutsch(um)} V?`, [zahlFeld(iw, "mA", { label: "$I =$", tolerance: 2.5, fehler: [{ wert: ia, frage: "Das ist der Strom im Punkt A. Gehe auf der Spannungsachse weiter nach rechts." }].filter((f) => Math.abs(f.wert - iw) > 3) })],
      "Wo liegt diese Spannung auf der waagerechten Achse? Welcher Strom gehört dort zur Kurve?", `Bei ${deutsch(um)} V zeigt die Kennlinie von ${d.dat} etwa ${deutsch(Math.round(iw))} mA.`);
  }
  return schritt("Ist die Diode ein ohmscher Widerstand?", [wahl(rng, "Nein, R ändert sich mit U.", [
    WG("Ja, ihr Widerstand ist an jeder Stelle gleich.", "Vergleiche R_A und R_B. Sind sie gleich?"),
    WG("Ja, denn der Strom steigt mit der Spannung an.", "Bei einem ohmschen Widerstand wäre die Kennlinie eine Ursprungsgerade. Ist sie das hier?"),
  ])], "Was muss für den Widerstand an jeder Stelle gelten, damit ein Bauteil ohmsch ist?", `R_A ≈ ${deutsch(ra)} Ω und R_B ≈ ${deutsch(rb)} Ω sind verschieden. Die Kennlinie ist keine Ursprungsgerade, die Diode ist kein ohmscher Widerstand.`);
};
const kennS3: Werk = (rng) => {
  const d0 = pick(rng, DIODEN);
  const { d, ua, ub, ia, ib, us, k } = pick(rng, KENN3.filter((x) => x.d === d0));
  const ra = r3(ua / (ia / 1000)), rb = r3(ub / (ib / 1000));
  const schluss = pick(rng, ["diode", "vergleich", "zwischen"] as const);
  const feld = (r: number, n: string, u: number, i: number) => zahlFeld(r, "Ω", { label: `$R_${n} =$`, relTolerance: 0.03, fehler: [{ wert: r3(u / i), frage: "Hast du den Strom in Ampere umgerechnet?" }] });
  return {
    intro: [T(`Die Kennlinie gehört zu ${d.dat}. Lies die Werte in den Punkten A und B ab.`), kennlinie({ us, umax: d.umax }, k, { points: [{ at: [ua, ia], label: "A", place: "nw" }, { at: [ub, ib], label: "B", place: "nw" }] }, gitter(d))],
    steps: [
      schritt("Berechne den Widerstand der Diode in A und in B.", [feld(ra, "A", ua, ia), feld(rb, "B", ub, ib)],
        "Wie berechnest du R aus U und I? In welcher Einheit muss der Strom dafür stehen?", `R_A = ${deutsch(ua)} V : ${deutsch(ia / 1000)} A ≈ ${deutsch(ra)} Ω\nR_B = ${deutsch(ub)} V : ${deutsch(ib / 1000)} A ≈ ${deutsch(rb)} Ω`),
      kennSchluss(rng, schluss, { d, ua, ub, ia, ib, us, k, ra, rb }),
    ],
    context: `kenn 3 ${d.n} ${ua} ${ub} ${ia} ${ib} ${schluss}`,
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
  const d = pick(rng, [...DIODEN.slice(1, 5), { n: "eine Infrarot-LED", us: 1.2 }, { n: "eine UV-LED", us: 3.2 }]);
  const k = pick(rng, [20, 30, 40, 50]);
  const du = 0.2;
  const us: number = d.us;
  const zeilen = Array.from({ length: 7 }, (_, i) => r2(us - 0.6 + i * du)).map((u) => [u, 2 * Math.round((k * 0.05 * Math.log(1 + Math.exp((u - us) / 0.05))) / 2)] as const);
  const xmax = r2(us + 0.8);
  const ymax = Math.ceil((zeilen[6]![1] + 2) / 4) * 4;
  const coord = (extra: Partial<Extract<Content, { t: "coord" }>>): Content => ({ t: "coord", xMin: 0, xMax: xmax, xStep: du, xLabelEvery: 1, yMin: 0, yMax: ymax, yStep: 2, yLabelEvery: 4, xLabel: "¤U¤ in V", yLabel: "¤I¤ in mA", grid: true, ...extra }) as Content;
  // höchstens einer der einzutragenden Punkte liegt bei I = 0
  const setzen = [2, 4, 5, 6];
  const namen = ["P₁", "P₂", "P₃", "P₄"];
  const tabelleMess = tab(["¤U¤ in V", ...zeilen.map(([u]) => deutsch(u))], [["¤I¤ in mA", ...zeilen.map(([, i]) => deutsch(i))], ["Punkt", ...zeilen.map((_, j) => (setzen.includes(j) ? namen[setzen.indexOf(j)]! : ""))]]);
  const gegeben = zeilen.filter((_, j) => !setzen.includes(j)).map(([u, i]) => [u, i] as [number, number]);
  const alle = zeilen.map(([u, i]) => [u, i] as [number, number]);
  return {
    intro: [T(`Für ${d.n} wurden diese Werte gemessen.`)],
    steps: [
      schritt("Trage die Punkte $P_1$ bis $P_4$ ins Diagramm ein.", [tabelleMess, coord({ dots: gegeben, place: setzen.map((j, n) => ({ gap: "gridpoint" as const, label: namen[n]!, answer: [zeilen[j]![0], zeilen[j]![1]] as [number, number] })) })],
        "Suche jede Spannung auf der waagerechten Achse und den Strom auf der senkrechten Achse.", `Die Punkte liegen bei ${setzen.map((j, n) => `${namen[n]} (${deutsch(zeilen[j]![0])} | ${deutsch(zeilen[j]![1])})`).join(", ")}.`),
      schritt("Die Kennlinie ist eingezeichnet. Verlängere den steilen Teil bis zur Spannungsachse: Wie groß ist die Schwellenspannung?", [coord({ dots: alle, graphs: [{ fn: `${r3(k * 0.05)}*ln(1+exp((x-${us})/0.05))`, domain: [0, xmax] }] }),
        zahlFeld(us, "V", { label: "$U_S =$", tolerance: 0.11, fehler: [{ wert: r2(us - 0.6), frage: "Dort fließt noch gar kein Strom. Wo trifft der steile Teil die Achse?" }, { wert: xmax, frage: "Das ist das Ende der Achse. Wo beginnt der Strom deutlich zu steigen?" }] })],
        "Lege in Gedanken ein Lineal an den geraden, steilen Teil.", `Der steile Teil trifft die Spannungsachse bei etwa ${deutsch(us)} V. Unterhalb davon fließt fast kein Strom.`),
    ],
    context: `ledmess 2 ${d.n} ${k}`,
  };
};
const FARBEN = [
  // Abstand zwischen zwei Farben mindestens 0,4 V, damit sich die Kurven gut trennen lassen
  { f: "rot", u: [1.6] }, { f: "gelb", u: [2.0, 2.2] }, { f: "grün", u: [2.6] }, { f: "blau", u: [3.0, 3.2] },
] as const;
const ledMessS3: Werk = (rng) => {
  const gewaehlt = sample(rng, FARBEN, 3);
  const namen = sample(rng, ["A", "B", "C"], 3);
  const leds = gewaehlt.map((f, i) => ({ name: namen[i]!, farbe: f.f, u: pick(rng, f.u) })).sort((a, b) => a.name.localeCompare(b.name));
  const k = 40;
  const graph: Content = { t: "coord", xMin: 0, xMax: 4.2, xStep: 0.2, xLabelEvery: 1, yMin: 0, yMax: 34, yStep: 2, yLabelEvery: 10, xLabel: "¤U¤ in V", yLabel: "¤I¤ in mA", grid: true,
    graphs: leds.map((l) => ({ fn: `${r3(k * 0.05)}*ln(1+exp((x-${l.u})/0.05))`, domain: [0, r2(l.u + 0.75)] as [number, number], color: "g1" as const })),
    // verschiedene Höhen, damit sich die Namen nicht überdecken
    points: leds.map((l, i) => ({ at: [r2(l.u + [0.6, 0.4, 0.2][i]!), [24, 16, 8][i]!] as [number, number], label: l.name, place: "nw" as const })) };
  const paare = leds.map((l) => ({ links: `LED ${l.name}`, rechts: `leuchtet ${l.farbe}` }));
  return {
    intro: [T("Die Kennlinien von drei LEDs in verschiedenen Farben wurden aufgenommen."), graph],
    steps: [
      schritt("Lies die Schwellenspannung jeder LED ab.", leds.map((l) => zahlFeld(l.u, "V", { label: `$U_{\\mathrm{${l.name}}} =$`, tolerance: 0.11 })),
        "Verlängere den steilen Teil jeder Kurve bis zur Spannungsachse.", leds.map((l) => `LED ${l.name}: etwa ${deutsch(l.u)} V`).join("\n")),
      schritt("Ordne jeder LED ihre Farbe zu.", [zuordnen(rng, paare)], "Bei welcher Farbe bekommt jedes Elektron die meiste Energie?",
        `${leds.map((l) => `LED ${l.name} → ${l.farbe}`).join("\n")}\nJe größer die Schwellenspannung, desto mehr Energie bekommt jedes Elektron und desto blauer ist das Licht.`),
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
    gesucht: ["R", "Vorwiderstand", "Ω"], formel: fLED(), antwort: "Der Vorwiderstand muss {wert} haben.", antwortsatz: false, zusammen: true,
    tipp: "Welche Spannung bleibt für den Widerstand übrig, wenn die LED ihren Teil bekommt?",
  }, 1, rng);
};
const vorS2: Werk = (rng) => {
  const d = pick(rng, DIODEN.slice(1, 5));
  const i = pick(rng, [10, 15, 20, 25, 30]);
  // der Ablesepunkt liegt auf dem Gitter (0,1 V), die Kennlinie geht genau hindurch
  const ul = r2(d.us + pick(rng, [0.3, 0.4, 0.5]));
  const k = i / (ul - d.us);
  // höchstens 4 V (40 Kästchen), auf volle Kästchen gerundet
  const umax = r2(Math.min(4, Math.ceil(Math.max(d.umax, d.us + 40 / k + 0.1) * 10 - 1e-6) / 10));
  const u0 = pick(rng, [5, 6, 9]);
  const r = rechne({
    kontext: `vor 2 ${d.n} ${i} ${u0} ${ul}`,
    aufgabe: `Die LED soll mit ${i} mA an ${u0} V betrieben werden. Wie groß muss der Vorwiderstand sein?`,
    gegeben: [G("U_0", "Spannung der Quelle", u0, "V"), G("U_L", "Spannung an der LED", ul, "V"), G("I", "Strom", i, "mA")],
    gesucht: ["R", "Vorwiderstand", "Ω"], formel: fLED(), antwort: "Der Vorwiderstand muss {wert} haben.", zusammen: true,
  }, 2, rng);
  const lese = schritt(`Lies ab: Welche Spannung liegt bei ${i} mA an der LED? Rechne mit diesem Wert weiter.`, [kennlinie({ us: d.us, umax }, k, {}, 0.1), zahlFeld(ul, "V", { label: "$U_L =$", tolerance: 0.05 })],
    "Gehe auf der Stromachse zum Wert, waagerecht bis zur Kurve, dann senkrecht hinunter zur Spannungsachse.", `Bei ${i} mA zeigt die Kennlinie ${deutsch(ul)} V.`);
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

type Wandel = "led" | "gluehen" | "solar" | "ir" | "warm";
const WANDEL_TEXT: Record<Wandel, string> = {
  led: "elektrische Energie → sichtbares Licht und thermische Energie",
  gluehen: "elektrische Energie → vor allem Infrarotstrahlung und thermische Energie, wenig sichtbares Licht",
  solar: "Strahlungsenergie → elektrische Energie und thermische Energie",
  ir: "elektrische Energie → Infrarotstrahlung als Signal und thermische Energie",
  warm: "Strahlungsenergie → nur thermische Energie",
};
const WANDEL_SZENEN: Wahlszene<Wandel>[] = [
  { s: "Eine LED-Taschenlampe ist eingeschaltet.", r: "led" }, { s: "Die LED-Lampe an der Zimmerdecke leuchtet.", r: "led" },
  { s: "Eine alte Glühlampe leuchtet in der Nachttischlampe.", r: "gluehen" }, { s: "Ein Glühfaden in einer Lampe glüht hell.", r: "gluehen" },
  { s: "Die Solarzelle eines Taschenrechners liegt im Licht.", r: "solar" }, { s: "Eine Solarzelle auf dem Gartenhaus lädt am Mittag einen Akku.", r: "solar" },
  { s: "Die Leuchtdiode vorn an einer Fernbedienung sendet ein Signal.", r: "ir" }, { s: "Die LED eines Fahrradrücklichts leuchtet rot.", r: "led" },
];
const ledEnS1 = zweiSzenen(WANDEL_SZENEN, optionenSzene<Wandel>("Welche Energieumwandlung findet statt?", WANDEL_TEXT,
  { led: "Gibt hier ein Halbleiter sichtbares Licht ab, ohne heiß zu glühen?", gluehen: "Wird hier ein Draht so heiß, dass er glüht?", solar: "Fällt hier Licht auf ein Bauteil, das elektrische Energie liefert?", ir: "Kann man das Licht, das hier abgegeben wird, sehen?", warm: "Was geht in das Bauteil hinein, und was kann man an seinen Anschlüssen abgreifen?" },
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
/** Energieflussbild ohne Zahlen: Anteil des Lichts in Prozent */
const fluss = (licht: number): Content => ({ t: "sankey", kompakt: true, bild: { eingang: { name: "elektrisch" }, baender: [{ name: "Licht", wert: licht }, { name: "thermisch", wert: 100 - licht, umgebung: true }] } });
const ledEnS3: Werk = (rng) => {
  const pl = pick(rng, [6, 8, 10]);
  const lichtL = r2(pl * pick(rng, [0.3, 0.35, 0.4]));
  const pg = pick(rng, [40, 60, 75]);
  const lichtG = r2(pg * pick(rng, [0.03, 0.04, 0.05]));
  const eL = Math.round((lichtL / pl) * 100), eG = Math.round((lichtG / pg) * 100);
  const gefragt = rng() < 0.5 ? "LED" : "Glühlampe";
  const richtig = gefragt === "LED" ? eL : eG;
  const andere = gefragt === "LED" ? eG : eL;
  const karten = sample(rng, [
    { w: richtig, g: "" },
    { w: andere, g: `Vergleiche die Wirkungsgrade. Zu welcher Lampe gehört dieses Bild?` },
    { w: 100 - richtig, g: "Welcher Pfeil ist hier breiter: der für Licht oder der für thermische Energie? Passt das zu deinem Wirkungsgrad?" },
  ], 3);
  const feld = (name: string, wert: number): Content => T(`$\\eta_\\mathrm{${name}} =$ `, { gap: "number", answer: wert, tolerance: 1, unit: "%", decimal: true } as never);
  return {
    intro: [T(`Eine LED-Lampe nimmt ${pl} W elektrische Leistung auf und gibt ${deutsch(lichtL)} W als Licht ab. Eine Glühlampe nimmt ${pg} W auf und gibt ${deutsch(lichtG)} W als Licht ab.`)],
    steps: [
      schritt("Berechne die Wirkungsgrade beider Lampen.", [feld("LED", eL), feld("Glüh", eG)],
        "Welcher Anteil der aufgenommenen Leistung wird bei jeder Lampe als Licht genutzt?", `η_LED = ${deutsch(lichtL)} W : ${pl} W ≈ ${eL} %\nη_Glüh = ${deutsch(lichtG)} W : ${pg} W ≈ ${eG} %`),
      schritt(`Welches Energieflussbild gehört zur ${gefragt}?`, [{ t: "choice", options: ["A", "B", "C"], answer: [karten.findIndex((x) => x.g === "")], cards: karten.map((x) => fluss(x.w)),
        mistakes: karten.flatMap((x, option) => (x.g ? [{ option, message: x.g }] : [])) }],
        "Wie breit muss der Lichtpfeil bei diesem Wirkungsgrad sein?", `Bei der ${gefragt} werden etwa ${richtig} % als Licht abgegeben. Der Lichtpfeil ist entsprechend breit, der Rest ist thermische Energie.`),
    ],
    context: `led en 3 ${pl} ${lichtL} ${pg} ${lichtG} ${gefragt}`,
  };
};

type Kurve = "wechsel" | "einweg" | "bruecke" | "glatt";
const KURVE_FN = (k: Kurve, a: number): string => ({ wechsel: `${a}*sin(1.0472*x)`, einweg: `${a / 2}*(sin(1.0472*x)+abs(sin(1.0472*x)))`, bruecke: `${a}*abs(sin(1.0472*x))`, glatt: `${r2(0.92 * a)}+${r2(0.08 * a)}*abs(sin(1.0472*x))` })[k];
const KURVE_TEXT: Record<Kurve, string> = { wechsel: "ohne Diode", einweg: "mit einer Diode", bruecke: "mit vier Dioden in Brückenschaltung", glatt: "mit Brückenschaltung und Kondensator" };
const kurvenBild = (k: Kurve, a: number): Content => ({ t: "coord", xMin: 0, xMax: 12, xStep: 1, xLabelEvery: 99, yMin: -12, yMax: 12, yStep: 2, xLabel: "¤t¤", yLabel: "¤U¤ in V", grid: true, graphs: [{ fn: KURVE_FN(k, a), domain: [0, 12] }] } as Content);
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
/** Schaltbild mit Wechselspannungsklemmen, Diode und Lampe; rueckwaerts = die Diode lässt nur die negativen Halbwellen durch */
const wechselBild = (rueckwaerts: boolean): Content => {
  const [fuss, spitze] = rueckwaerts ? [4.6, 3.6] : [3.6, 4.6];
  const strich = (x1: number, y1: number, x2: number, y2: number) => ({ k: "line" as const, from: [x1, y1] as [number, number], to: [x2, y2] as [number, number] });
  const wort = (x: number, y: number, text: string) => ({ k: "text" as const, at: [x, y] as [number, number], text });
  return {
    t: "sketch", width: 8.4, height: 4.6,
    alt: `Wechselspannung an den Klemmen 1 und 2, dazu eine Diode D und eine Lampe L in Reihe. Die Spitze der Diode zeigt ${rueckwaerts ? "zur Klemme 1" : "von der Klemme 1 weg zur Lampe"}.`,
    items: [
      { k: "circle", center: [1.6, 3.7], r: 0.13 }, { k: "circle", center: [1.6, 0.7], r: 0.13 },
      { k: "curve", fn: "2.2+0.28*sin((x-1.2)*7.854)", domain: [1.2, 2] },
      { k: "text", at: [1.4, 2.6], text: "Wechselspannung", place: "n" },
      strich(1.73, 3.7, 3.6, 3.7), strich(4.6, 3.7, 6.6, 3.7),
      { k: "poly", points: [[fuss, 4.15], [fuss, 3.25], [spitze, 3.7]] }, strich(spitze, 4.15, spitze, 3.25),
      wort(4.1, 4.5, "D"),
      strich(6.6, 3.7, 6.6, 2.7), { k: "circle", center: [6.6, 2.2], r: 0.5 },
      strich(6.25, 2.55, 6.95, 1.85), strich(6.25, 1.85, 6.95, 2.55),
      wort(7.45, 2.2, "L"),
      strich(6.6, 1.7, 6.6, 0.7), strich(6.6, 0.7, 1.73, 0.7),
      wort(1.6, 4.15, "1"), wort(1.6, 0.25, "2"),
    ],
  };
};
const gleichS2: Werk = (rng) => {
  const sperrt = rng() < 0.5;
  const u = pick(rng, [4, 6, 8, 10]);
  const xs = [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5];
  const sinus = xs.map((x) => Math.round(u * Math.sin((Math.PI / 3) * x)));
  const aus = sinus.map((v) => (sperrt ? Math.min(0, v) : Math.max(0, v)));
  const bild: Content = { t: "coord", xMin: 0, xMax: 12, xStep: 1.5, xLabelEvery: 99, yMin: -(u + 2), yMax: u + 2, yStep: 2, xLabel: "¤t¤", yLabel: "¤U¤ in V", grid: true,
    graphs: [{ fn: `${u}*sin(1.0472*x)`, domain: [0, 12], color: "aux", dashed: true }],
    draw: [{ gap: "curve", kind: "poly", linear: "verbunden", xs, answer: { pts: xs.map((x, i) => [x, aus[i]!] as [number, number]) }, snapY: 2, tolerance: 1,
      abschnitte: xs.slice(1).map((_, i) => ({ name: `Zwischen P${"₁₂₃₄₅₆₇"[i]} und P${"₂₃₄₅₆₇₈"[i]}`, falsch: "Leitet die Diode in dieser Halbwelle? Und wie groß ist dann die Spannung an der Lampe?" })) }] };
  const halb = schritt("Die gestrichelte Kurve ist die Wechselspannung. Zeichne die Spannung an der Lampe mit den Punkten.",
    [{ t: "figrow", cols: 1, items: [{ content: wechselBild(sperrt) }] }, T("Die Spannung ist positiv, wenn Klemme 1 der Pluspol ist."), bild],
    "In welcher Halbwelle zeigt die Diode in Durchlassrichtung? Was liegt in der anderen an der Lampe?",
    `Die Diode lässt nur die ${sperrt ? "negativen" : "positiven"} Halbwellen durch. In der anderen Halbwelle sperrt sie, an der Lampe liegen 0 V.`);
  const f = pick(rng, [5, 10, 20, 25, 40, 50, 100, 125, 250]);
  const t = r2(500 / f);
  const dauer = schritt(`Jetzt hat die Wechselspannung ${f} Hz. Wie lange ist die Lampe in jeder Schwingung stromlos?`, [zahlFeld(t, "ms", { label: "$t =$", tolerance: 0.01, fehler: [
    { wert: r2(1000 / f), frage: "Das ist die Dauer einer ganzen Schwingung. Wie lange davon sperrt die Diode?" }, { wert: f, frage: "Bestimme zuerst, wie lange eine Schwingung dauert." }] })],
    "Wie lange dauert eine Schwingung? In welchem Teil davon sperrt die Diode?", `Eine Schwingung dauert 1 s : ${f} = ${deutsch(r2(1000 / f))} ms. Die Diode sperrt während einer Halbwelle, also ${deutsch(t)} ms lang.`);
  return { intro: [], steps: [halb, dauer], context: `gleich 2 ${sperrt} ${u} ${f}` };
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

/** Stufen und Lösungsweg-Zeilen nur für 2.4 bis 2.7 */
const PLATZ_HINWEISE = [
  "Prüfe die erste Karte: Womit beginnt der Weg?",
  "Die erste Karte passt. Was geschieht direkt danach?",
  "Die ersten beiden Karten passen. Was folgt als Nächstes?",
  "Die ersten drei Karten passen. Was kommt jetzt?",
  "Fast alles passt. Welche Karte gehört an diese Stelle?",
];
const sortieren = (rng: Rng, teile: readonly string[], richtung: string) => ({ ...ordnen(rng, [...teile], richtung), placeHints: PLATZ_HINWEISE.slice(0, teile.length) });
/** wie reiheAufgabe, aber mit Hinweis zum ersten falschen Platz; die Einleitung nennt nur die Szene */
const kette = (liste: readonly string[], szene: string, richtung: string, hint: string, schluss: string, tag: string, n: number, nachfrage: readonly Frage[] = []): Werk => (rng) => {
  const g = reiheAufgabe(liste, szene, richtung, hint, schluss, tag, n, nachfrage)(rng);
  const steps = g.steps.map((st) => ({ ...st, content: st.content.map((c) => (c.t === "sort" ? { ...c, placeHints: PLATZ_HINWEISE.slice(0, c.items.length) } : c)) }));
  return { ...g, steps };
};
/** Lösungsweg mit einer Rechnung je Zeile */
const rechenweg = (...zeilen: [string, string][]) => ({ worked: zeilen.map(([text, math]) => ({ text, math })) });
const Z = (x: number) => texZahl(x);

type Solar = "licht_el" | "chem_licht" | "licht_chem";
const SOLAR_SZENEN: Wahlszene<Solar>[] = [
  { s: "Eine Solarzelle auf dem Dach liefert mittags Strom für den Kühlschrank.", r: "licht_el" },
  { s: "Ein Taschenrechner ohne Batterie liegt im Licht und rechnet.", r: "licht_el" },
  { s: "Eine Solarleuchte im Garten leuchtet nachts mit ihrem geladenen Akku.", r: "chem_licht" },
  { s: "Eine Solarleuchte liegt tagsüber in der Sonne, ihr Akku wird geladen.", r: "licht_chem" },
  { s: "Eine Solarzelle treibt an einem Sommertag einen kleinen Ventilator an.", r: "licht_el" },
  { s: "Ein Solar-Ladegerät lädt tagsüber den Akku einer Powerbank.", r: "licht_chem" },
  { s: "Eine solarbetriebene Hausnummer leuchtet nachts mit Energie aus dem Akku.", r: "chem_licht" },
];
const solarS1 = zweiSzenen(SOLAR_SZENEN, optionenSzene<Solar>("Welche Umwandlungen laufen nacheinander ab?",
  { licht_el: "Strahlungsenergie → elektrische Energie → vom Gerät genutzt", chem_licht: "chemische Energie → elektrische Energie → Licht", licht_chem: "Strahlungsenergie → elektrische Energie → chemische Energie" },
  { licht_el: "Fällt gerade Licht auf die Solarzelle, und läuft damit sofort ein Gerät?", chem_licht: "Ist es hier dunkel, und kommt die Energie aus dem Akku?", licht_chem: "Wird hier gerade ein Akku geladen?" },
  "Scheint gerade Licht auf die Solarzelle? Wird ein Akku geladen oder entladen?",
  (sz) => (sz.r === "licht_el" ? "Die Solarzelle wandelt Strahlungsenergie in elektrische Energie um. Das Gerät nutzt sie sofort." : sz.r === "chem_licht" ? "Nachts liefert der Akku die Energie: Aus chemischer Energie wird elektrische Energie und daraus Licht." : "Die Solarzelle liefert elektrische Energie. Im Akku wird sie als chemische Energie gespeichert.")), "solar 1");
const SOLAR_ABLAUF = ["Licht fällt auf die Solarzelle", "Licht löst Elektronen aus ihren Bindungen, es entstehen Elektronen und Löcher", "Am pn-Übergang werden Elektronen und Löcher getrennt", "Elektronen sammeln sich im n-Gebiet, es entsteht eine Spannung", "Im angeschlossenen Stromkreis fließt Strom"];
const SOLAR_NACH: Frage[] = [
  { frage: "Die Zelle liegt im Licht, aber kein Gerät ist angeschlossen. Was misst man?", richtig: "eine Spannung, aber keinen Strom", falsch: [WG("einen Strom, aber keine Spannung dazu", "Ohne geschlossenen Stromkreis: Kann ein Strom fließen?"), WG("weder eine Spannung noch einen Strom", "Die Ladungen werden auch ohne Gerät getrennt. Was zeigt dann ein Spannungsmesser?")], hint: "Ist der Stromkreis geschlossen?", erklaerung: "Auch ohne Gerät werden Ladungen getrennt: Es liegt eine Spannung an. Strom fließt erst im geschlossenen Kreis." },
  { frage: "Eine Silicium-Platte ohne pn-Übergang liegt im Licht. Was passiert?", richtig: "Die Ladungen finden wieder zusammen.", falsch: [WG("Es entsteht eine besonders große Spannung.", "Wer trennt die Ladungen ohne Grenzschicht?"), WG("Das Licht löst dann gar keine Elektronen mehr.", "Löst Licht nur an einer Grenzschicht Elektronen aus Bindungen?")], hint: "Welche Aufgabe hat die Grenzschicht?", erklaerung: "Licht löst auch hier Elektronen aus Bindungen. Ohne Grenzschicht werden sie nicht getrennt, sie füllen wieder Löcher auf. Es entsteht keine nutzbare Spannung." },
  { frage: "Die Hälfte der Zelle wird abgedeckt. Was geschieht mit dem höchstmöglichen Strom?", richtig: "Er wird etwa halb so groß.", falsch: [WG("Er bleibt ungefähr genauso groß.", "Wie viele Elektronen werden frei, wenn weniger Licht auf die Zelle fällt?"), WG("Er wird etwa doppelt so groß.", "Kommt auf die halbe Fläche mehr oder weniger Licht?")], hint: "Wie viel Licht fällt noch auf die Zelle?", erklaerung: "Auf der halben Fläche werden nur etwa halb so viele Elektronen frei. Der mögliche Strom ist etwa halb so groß." },
  { frage: "Die Sonne scheint doppelt so stark auf die Zelle. Was ändert sich am meisten?", richtig: "Der höchstmögliche Strom wächst stark.", falsch: [WG("Die Spannung wird genau doppelt so groß.", "Mehr Licht löst mehr Elektronen. Hängt die Spannung am pn-Übergang stark davon ab?"), WG("An der Zelle ändert sich so gut wie nichts.", "Werden bei mehr Licht gleich viele Elektronen frei?")], hint: "Was bewirkt mehr Licht: mehr Elektronen oder mehr Energie je Elektron?", erklaerung: "Doppelt so viel Licht löst etwa doppelt so viele Elektronen. Der Strom wird etwa doppelt so groß, die Spannung steigt nur wenig." },
  { frage: "Ein Draht verbindet außen das n-Gebiet mit dem p-Gebiet. Was geschieht im Draht?", richtig: "Elektronen wandern vom n- zum p-Gebiet.", falsch: [WG("Elektronen wandern vom p- zum n-Gebiet.", "Wo haben sich die Elektronen gesammelt?"), WG("Löcher wandern vom n- zum p-Gebiet.", "Gibt es in einem Metalldraht Löcher? Was bewegt sich dort?")], hint: "Wo sammeln sich die Elektronen, und was bewegt sich in einem Metall?", erklaerung: "Die Elektronen sammeln sich im n-Gebiet und wandern durch den Draht zum p-Gebiet. Dort füllen sie Löcher." },
  { frage: "Welcher Anschluss der Zelle ist der Minuspol?", richtig: "der Anschluss am n-Gebiet", falsch: [WG("der Anschluss am p-Gebiet", "Wo sammeln sich die negativ geladenen Elektronen?"), WG("beide Anschlüsse gleich", "Es werden Ladungen getrennt. Können dann beide Seiten gleich geladen sein?")], hint: "Wo sammeln sich die Elektronen?", erklaerung: "Im n-Gebiet sammeln sich die Elektronen, es wird zum Minuspol." },
  { frage: "Es wird Nacht. Was liefert die Zelle ohne Speicher jetzt?", richtig: "weder Spannung noch Strom", falsch: [WG("noch stundenlang einen Strom", "Speichert eine Solarzelle selbst Energie?"), WG("dieselbe Spannung wie am Tag", "Woher kommt die Energie, um Elektronen aus Bindungen zu lösen?")], hint: "Womit beginnt der ganze Vorgang?", erklaerung: "Ohne Licht werden keine Elektronen frei, die getrennt werden könnten." },
  { frage: "Warum baut man Solarzellen als große, dünne Scheiben?", richtig: "So trifft viel Licht die Grenzschicht.", falsch: [WG("So bleiben sie beim Betrieb immer kalt.", "Was soll vor allem an die Grenzschicht gelangen?"), WG("So wird ihre Spannung besonders hoch.", "Hängt die Spannung einer Zelle stark von ihrer Fläche ab?")], hint: "Was muss bis zur Grenzschicht gelangen?", erklaerung: "Die Grenzschicht liegt dicht unter der Oberfläche. Eine große, dünne Scheibe fängt viel Licht ein." },
];
const solarS2 = kette(SOLAR_ABLAUF, "In einer Solarzelle entsteht aus Licht elektrische Energie.", "vom ersten zum letzten Schritt", "Womit beginnt alles, und was ist das Ziel?", "Licht erzeugt Elektronen und Löcher, der pn-Übergang trennt sie, so entsteht die Spannung.", "solar 2", 4, SOLAR_NACH);
const SOLAR_LED_POOL: Frage[] = [
  { frage: "Was haben eine LED und eine Solarzelle in ihrem Stromkreis gemeinsam?", richtig: "Bei beiden wird an den Anschlüssen elektrische Energie übertragen.", falsch: [WG("An beiden Anschlüssen kommt nur Licht heraus.", "Sieh dir die Anschlüsse an: Sind dort Lichtstrahlen oder elektrische Leitungen?"), WG("Beide brauchen eine Batterie, um zu arbeiten.", "Braucht eine Solarzelle in der Sonne eine Batterie?")], hint: "Was braucht eine LED, damit sie leuchtet? Und wozu baut man Solarzellen auf Dächer?", erklaerung: "Die LED nimmt elektrische Energie auf, die Solarzelle gibt elektrische Energie ab. Beide Vorgänge sind Umkehrungen voneinander." },
  { frage: "Was geschieht mit Elektronen und Löchern in der LED?", richtig: "Sie treffen sich, und Licht wird frei.", falsch: [WG("Sie werden vom Licht erst erzeugt.", "Das geschieht in der Solarzelle. Was geschieht in der LED?"), WG("Sie werden getrennt und dann gespeichert.", "In der LED wird nichts gespeichert. Was passiert, wenn ein Elektron in ein Loch fällt?")], hint: "In der LED treibt die Quelle Elektronen in Richtung Löcher.", erklaerung: "In der LED fallen Elektronen in Löcher und geben dabei Energie als Licht ab." },
  { frage: "Was geschieht mit Elektronen und Löchern in der Solarzelle?", richtig: "Licht erzeugt sie, die Grenze trennt sie.", falsch: [WG("Sie treffen sich, und dabei wird Licht frei.", "Das geschieht in der LED. Was bewirkt das Licht in der Solarzelle?"), WG("Sie wandern alle zusammen zum n-Gebiet hin.", "Elektronen und Löcher haben entgegengesetzte Ladung. Wandern sie in dieselbe Richtung?")], hint: "Licht löst Elektronen aus Bindungen. Was macht der pn-Übergang mit ihnen?", erklaerung: "Licht erzeugt Elektronen und Löcher. Der pn-Übergang trennt sie: Elektronen ins n-Gebiet, Löcher ins p-Gebiet. So entsteht die Spannung." },
  { frage: "Eine LED liegt in der Sonne und ist an ein empfindliches Messgerät angeschlossen. Was zeigt es?", richtig: "eine Spannung, aber nur sehr wenig Strom", falsch: [WG("gar nichts, weder Spannung noch Strom", "Eine LED hat wie die Solarzelle einen pn-Übergang. Was kann Licht dort bewirken?"), WG("eine Spannung nur, wenn eine Batterie dran ist", "Woher kommt die Energie, um die Ladungen zu trennen?")], hint: "Auch die LED hat einen pn-Übergang.", erklaerung: "Auch in der LED kann Licht Elektronen und Löcher erzeugen, der pn-Übergang trennt sie. Die kleine Fläche liefert aber nur sehr wenig Strom." },
  { frage: "Welche Bauteile haben einen pn-Übergang?", richtig: "die LED und die Solarzelle", falsch: [WG("nur die LED, die Solarzelle nicht", "Woran werden in der Solarzelle Elektronen und Löcher getrennt?"), WG("nur die Solarzelle, die LED nicht", "Woran fallen in der LED Elektronen in Löcher?")], hint: "Wo fallen in der LED Elektronen in Löcher, und wo werden sie in der Solarzelle getrennt?", erklaerung: "Beide sind Dioden mit einem pn-Übergang. In der LED treffen sich dort Elektronen und Löcher, in der Solarzelle werden sie getrennt." },
  { frage: "Warum liefert eine Solarzelle im Dunkeln keinen Strom?", richtig: "Ohne Licht werden keine Ladungen frei.", falsch: [WG("Im Dunkeln ist die Zelle dafür zu kalt.", "Auch eine warme Solarzelle liefert im Dunkeln keinen Strom. Was fehlt?"), WG("Im Dunkeln verschwindet der pn-Übergang.", "Der pn-Übergang bleibt. Was fehlt, damit dort Ladungen getrennt werden?")], hint: "Was liefert die Energie, um Elektronen aus ihren Bindungen zu lösen?", erklaerung: "Das Licht löst Elektronen aus ihren Bindungen. Ohne Licht entstehen keine Ladungsträger, die getrennt werden könnten." },
  { frage: "LED und Solarzelle hängen in Durchlassrichtung an derselben Batterie. Welches leuchtet sichtbar?", richtig: "nur die LED", falsch: [WG("nur die Solarzelle", "Welches Bauteil ist dafür gebaut, Licht abzugeben?"), WG("beide gleich hell", "Sind beide dafür gebaut, sichtbares Licht abzugeben?")], hint: "Welches der beiden wird gebaut, um Licht abzugeben?", erklaerung: "Die LED ist so gebaut, dass die Energie beim Zusammentreffen als sichtbares Licht frei wird. Die Solarzelle aus Silicium leuchtet nicht sichtbar." },
  { frage: "Welche Umwandlung läuft in einer Solarzelle ab?", richtig: "Licht → elektrische Energie", falsch: [WG("elektrische Energie → Licht", "Das ist die Richtung in der LED. Was geht in die Solarzelle hinein?"), WG("chemische Energie → Licht", "Die Solarzelle braucht keinen Brennstoff. Was fällt auf sie?")], hint: "Was fällt auf die Zelle, und was holt man an den Anschlüssen ab?", erklaerung: "Die Solarzelle nimmt Strahlungsenergie auf und gibt elektrische Energie ab." },
  { frage: "Eine Solarzelle soll mehr elektrische Energie liefern. Was hilft?", richtig: "mehr Licht auf die Fläche lenken", falsch: [WG("eine Batterie an die Anschlüsse legen", "Woher kommt die Energie, die die Zelle abgibt?"), WG("die Zelle in eine dunkle Kiste stellen", "Was braucht die Zelle, damit Ladungen frei werden?")], hint: "Was liefert der Zelle die Energie?", erklaerung: "Die Energie kommt aus dem Licht. Mehr Licht auf der Fläche löst mehr Elektronen." },
  { frage: "Warum leuchtet eine Solarzelle in der Sonne nicht wie eine LED?", richtig: "Die Ladungen werden dort getrennt.", falsch: [WG("Sie hat überhaupt keinen pn-Übergang.", "Ist die Solarzelle nicht auch eine Art Diode?"), WG("Sie wird dafür bei Weitem nicht heiß genug.", "Eine LED leuchtet, ohne zu glühen. Woran liegt es sonst?")], hint: "Was passiert in der LED, wenn Licht frei wird? Und was in der Solarzelle?", erklaerung: "In der LED treffen sich Elektronen und Löcher und geben Licht ab. In der Solarzelle werden sie getrennt und über den Stromkreis genutzt." },
];
const solarS3 = pool2(SOLAR_LED_POOL);

/** Solarzellen-Kennlinie I(U) = I_K · (1 − (e^{U/a} − 1)/(e^{U0/a} − 1)) mit a = 0,05 · U0 */
const solarKurve = (u0: number, ik: number, extra: Partial<Extract<Content, { t: "coord" }>> = {}): Content => {
  const a = r3(0.06 * u0);
  const xs = u0 > 1 ? 0.5 : 0.1, ys = ik > 400 ? 100 : 50;
  return { t: "coord", xMin: 0, xMax: r2(Math.ceil((u0 * 1.15) / xs) * xs), xStep: xs, yMin: 0, yMax: Math.ceil((ik * 1.15) / ys) * ys, yStep: ys, xLabel: "¤U¤ in V", yLabel: "¤I¤ in mA", grid: true,
    graphs: [{ fn: `${ik}*(1-(exp(x/${a})-1)/(exp(${u0}/${a})-1))`, domain: [0, u0] }], ...extra } as Content;
};
const solarYMax = (ik: number) => { const ys = ik > 400 ? 100 : 50; return Math.ceil((ik * 1.15) / ys) * ys; };
const solarI = (u0: number, ik: number, u: number) => { const a = r3(0.06 * u0); return ik * (1 - (Math.exp(u / a) - 1) / (Math.exp(u0 / a) - 1)); };
const ZELLEN: { u0: number; ik: number }[] = [...[0.5, 0.55, 0.6, 0.65, 0.7].flatMap((u0) => [200, 250, 300, 400, 500].map((ik) => ({ u0, ik }))), ...[2, 2.5, 3, 4.5].flatMap((u0) => [150, 200, 300, 400].map((ik) => ({ u0, ik })))];
const kennSolarS1: Werk = (rng) => {
  const z = pick(rng, ZELLEN);
    const graph = solarKurve(z.u0, z.ik);
  return {
    intro: [T("Die Kennlinie einer Solarzelle wurde bei voller Beleuchtung gemessen."), graph],
    steps: [
      schritt("Lies die Leerlaufspannung ab.", [zahlFeld(z.u0, "V", { label: "$U_0 =$", tolerance: z.u0 > 1 ? 0.25 : 0.03, fehler: [{ wert: z.ik / 1000, frage: "Das ist ein Wert von der Stromachse. Wo schneidet die Kurve die Spannungsachse?" }] })],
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
  // die Gerade endet am Diagrammrand
  const xEnde = Math.min(z.u0 * 1.1, (solarYMax(z.ik) * r) / 1000);
  return {
    intro: [T(`An die Solarzelle wird ein Widerstand von ${deutsch(r)} Ω angeschlossen. Die Gerade im Diagramm zeigt die Kennlinie dieses Widerstands.`),
      solarKurve(z.u0, z.ik, { lines: [{ points: [[0, 0], [r3(xEnde), r3((xEnde / r) * 1000)]], label: "R", dashed: true }] })],
    steps: [
      schritt("Lies am Schnittpunkt ab: Welche Spannung liegt am Widerstand?", [zahlFeld(ue, "V", { label: "$U =$", tolerance: z.u0 > 1 ? 0.2 : 0.04 })],
        "Der Arbeitspunkt ist der Schnittpunkt der beiden Kennlinien.", `Die Kennlinien schneiden sich bei etwa ${deutsch(ue)} V.`),
      schritt("Lies am Schnittpunkt den Strom ab.", [zahlFeld(ie, "mA", { label: "$I =$", relTolerance: 0.1 })],
        "Gehe vom Schnittpunkt waagerecht zur Stromachse.", `Im Arbeitspunkt fließen etwa ${deutsch(ie)} mA.`),
    ],
    context: `ksolar 2 ${z.u0} ${z.ik} ${ue}`,
  };
};
const KENN_DEUTUNG = [
  { frage: "Warum ist die Leistung weder im Leerlauf noch im Kurzschluss am größten?", richtig: "Dort ist $U$ oder $I$ gleich 0.", falsch: [
    WG("Dort sind $U$ und $I$ beide gleich 0.", "Schau auf die Achsenschnittpunkte: Sind dort wirklich beide Werte 0?"),
    WG("Dort kommt kaum noch Licht auf die Zelle.", "Die Beleuchtung bleibt an der ganzen Kennlinie gleich. Was ändert sich von Punkt zu Punkt?"),
  ], hint: "Welche Größe ist im Leerlauf 0, welche im Kurzschluss?", erklaerung: "Im Leerlauf ist der Strom 0, im Kurzschluss die Spannung. In beiden Fällen ist die Leistung 0. Das Maximum liegt dazwischen." },
  { frage: "Kurz vor der Leerlaufspannung ist die Spannung fast am größten. Warum ist die Leistung dort trotzdem klein?", richtig: "Der Strom ist dort sehr klein.", falsch: [
    WG("Die Spannung zählt für die Leistung nicht.", "Welche zwei Größen stehen in $P = U \\cdot I$?"),
    WG("Die Zelle bekommt dort weniger Licht.", "Die ganze Kennlinie gilt für dieselbe Beleuchtung. Welcher Wert an der Kurve wird dort klein?"),
  ], hint: "Wie hoch liegt die Kurve kurz vor ihrem Ende?", erklaerung: "Nahe der Leerlaufspannung fällt die Kurve steil ab. Der Strom ist fast 0, deshalb ist auch $P = U \\cdot I$ klein." },
  { frage: "Bei sehr kleiner Spannung liefert die Zelle fast den größten Strom. Warum ist die Leistung dort trotzdem klein?", richtig: "Die Spannung ist dort sehr klein.", falsch: [
    WG("Der Strom zählt für die Leistung nicht.", "Welche zwei Größen stehen in $P = U \\cdot I$?"),
    WG("Die Zelle ist dort noch nicht beleuchtet.", "Die Beleuchtung ändert sich entlang der Kurve nicht. Welcher Wert ist links im Diagramm klein?"),
  ], hint: "Welchen Wert liest du ganz links an der Spannungsachse ab?", erklaerung: "Nahe dem Kurzschluss ist die Spannung fast 0, deshalb ist auch $P = U \\cdot I$ klein." },
  { frage: "Nun fällt weniger Licht auf die Zelle. Was ändert sich an der Kennlinie?", richtig: "Der Kurzschlussstrom wird kleiner.", falsch: [
    WG("Der Kurzschlussstrom wird größer.", "Weniger Licht löst in jeder Sekunde weniger Ladungsträger. Kann dann mehr Strom fließen?"),
    WG("Die Kennlinie bleibt genau gleich.", "Das Licht liefert die Energie. Hat weniger davon keine Folgen?"),
  ], hint: "Was bewirkt das Licht in der Solarzelle?", erklaerung: "Weniger Licht löst weniger Ladungsträger. Der Kurzschlussstrom wird kleiner, die Kurve liegt tiefer." },
];
const kennSolarS3: Werk = (rng) => {
  for (;;) {
    const z = pick(rng, ZELLEN);
    const xs = z.u0 > 1 ? 0.5 : 0.1, ys = z.ik > 400 ? 100 : 50;
    const fs = [pick(rng, [0.4, 0.5]), pick(rng, [0.75, 0.8, 0.85]), pick(rng, [0.96, 0.98])];
    const namen = sample(rng, ["A", "B", "C"], 3);
    const pkt = fs.map((f, i) => { const u = r2(z.u0 * f); const s = Math.round(solarI(z.u0, z.ik, u)); return { name: namen[i]!, u, i: s, p: u * s }; });
    const best = pkt.reduce((a, b) => (b.p > a.p ? b : a));
    if (pkt.some((p) => p !== best && best.p < 1.2 * p.p)) continue;
    const lies = pick(rng, pkt.slice(0, 2));
    const deutung = pick(rng, KENN_DEUTUNG);
    const graph = solarKurve(z.u0, z.ik, { points: pkt.map((p) => ({ at: [p.u, p.i] as [number, number], label: p.name, place: "sw" as const })) });
    const nachNamen = [...pkt].sort((a, b) => a.name.localeCompare(b.name));
    return {
      intro: [T("Auf der Kennlinie einer Solarzelle sind drei Arbeitspunkte markiert."), graph],
      steps: [
        schritt(`Lies Spannung und Strom im Punkt ${lies.name} ab.`, [
          zahlFeld(lies.u, "V", { label: "$U =$", tolerance: r3(xs * 0.35) }),
          zahlFeld(lies.i, "mA", { label: "$I =$", tolerance: r3(ys * 0.4) }),
        ], "Gehe vom Punkt senkrecht zur Spannungsachse und waagerecht zur Stromachse.", `Im Punkt ${lies.name} sind es etwa ${deutsch(lies.u)} V und ${deutsch(lies.i)} mA.`),
        schritt("In welchem Punkt gibt die Solarzelle die größte Leistung ab?", [wahl(rng, `im Punkt ${best.name}`, nachNamen.filter((p) => p !== best).map((p) => WG(`im Punkt ${p.name}`, "Lies auch hier beide Werte ab. Wie groß ist P = U · I im Vergleich zu den anderen Punkten?")))],
          "Lies bei jedem Punkt U und I ab und multipliziere.", nachNamen.map((p) => `Punkt ${p.name}: ${deutsch(p.u)} V · ${deutsch(p.i)} mA ≈ ${deutsch(r3(p.p))} mW.`).join(" ") + ` Die größte Leistung gibt es im Punkt ${best.name}.`,
          rechenweg(...nachNamen.map((p): [string, string] => [`Punkt ${p.name}`, `P = ${Z(p.u)}\\,\\mathsf{V} \\cdot ${Z(p.i)}\\,\\mathsf{mA} \\approx ${Z(r3(p.p))}\\,\\mathsf{mW}`]))),
        schritt(deutung.frage, [wahl(rng, deutung.richtig, deutung.falsch)], deutung.hint, deutung.erklaerung),
      ],
      context: `ksolar 3 ${z.u0} ${z.ik} ${pkt.map((p) => `${p.name}${p.u}`).join(",")} ${lies.name} ${deutung.frage.slice(0, 20)}`,
    };
  }
};

const fEta = (aus: string, ein: string) => F(`η = ${aus} / ${ein}`, `${aus}/${ein}`, ["η", aus, ein], [
  { gleichung: `η = ${ein} / ${aus}`, grund: "Ein Wirkungsgrad ist nie größer als 100 %. Was steht dann im Zähler: die abgegebene oder die aufgenommene Leistung?" },
  { gleichung: `η = ${aus} · ${ein}`, grund: "Der Wirkungsgrad ist ein Anteil. Ergibt ein Produkt zweier Leistungen einen Anteil?" },
], undefined, "Welche Leistung wird genutzt, und welche wird aufgenommen?");
const wirkS1: Werk = (rng) => {
  const pin = pick(rng, [50, 80, 100, 120, 150, 200, 250]);
  const eta = pick(rng, [0.15, 0.18, 0.2, 0.22]);
  const pel = r2(pin * eta);
  return rechne({
    kontext: `wirk 1 ${pin} ${eta}`,
    aufgabe: `Auf ein Solarmodul fällt Licht mit der Leistung ${pin} W. Es gibt ${deutsch(pel)} W elektrische Leistung ab. Wie groß ist der Wirkungsgrad?`,
    gegeben: [G("P_el", "elektrische Leistung", pel, "W"), G("P_L", "Strahlungsleistung", pin, "W")],
    gesucht: ["η", "Wirkungsgrad", "%"], formel: fEta("P_el", "P_L"), antwort: "Der Wirkungsgrad beträgt {wert}.", antwortsatz: false,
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
        "Jeder Quadratmeter bekommt dieselbe Leistung.", `$P_L = ${Z(e)}\\,\\frac{\\mathsf{W}}{\\mathsf{m^2}} \\cdot ${Z(a)}\\,\\mathsf{m^2} = ${Z(pl)}\\,\\mathsf{W}$`),
      schritt("Berechne den Wirkungsgrad.", [zahlFeld(Math.round(eta * 100), "%", { label: "$\\eta =$", tolerance: 0.5, fehler: [{ wert: Math.round((pl / pel) * 100), frage: "Ein Wirkungsgrad ist höchstens 100 %. Steht bei dir die richtige Leistung im Zähler?" }] })],
        "Welcher Anteil der auftreffenden Leistung wird elektrisch abgegeben?", `$\\eta = \\frac{${Z(pel)}\\,\\mathsf{W}}{${Z(pl)}\\,\\mathsf{W}} = ${Math.round(eta * 100)}\\,\\%$`),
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
    intro: [T(`Eine Solarzelle liefert ${deutsch(u)} V und höchstens ${iz} mA. ${par > 1 ? `Je ${reihe} Zellen sind in Reihe geschaltet. ${par} solche Reihen liegen parallel.` : `${reihe} Zellen sind in Reihe geschaltet.`}`)],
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
  const jahre = Math.round((kosten / spar) * 10) / 10;
  const exakt = Math.abs(kosten / spar - jahre) < 1e-9;
  const zahl = (answer: number, unit: string, tolerance: number, mistakes: { value: number; message: string }[]) =>
    ({ gap: "number", answer, unit, tolerance, decimal: true, mistakes }) as never;
  return {
    intro: [T(`Eine Solaranlage kostet ${deutsch(kosten)} €. Sie liefert im Jahr ${deutsch(ertrag)} kWh, die man sonst für ${deutsch(preis)} € je kWh kaufen müsste.`)],
    steps: [
      schritt("Wie viel Geld spart die Anlage in einem Jahr? Gib nur die Zahl in Euro ein.", [T("Ersparnis: ", zahl(spar, "€", 0.5, [{ value: r2(ertrag / preis), message: "Jede kWh spart den Preis einer kWh. Musst du dann teilen?" }]))],
        "Jede gelieferte kWh muss man nicht kaufen.", `Die Anlage spart ${deutsch(spar)} € im Jahr.`,
        rechenweg(["Energie im Jahr mal Preis je kWh:", `${Z(ertrag)}\\,\\mathsf{kWh} \\cdot ${Z(preis)}\\,\\frac{\\mathsf{€}}{\\mathsf{kWh}} = ${Z(spar)}\\,\\mathsf{€}`])),
      schritt("Nach wie vielen Jahren hat sich die Anlage bezahlt gemacht? Runde auf eine Nachkommastelle.", [T("Zeit: ", zahl(jahre, "Jahre", 0.04, [{ value: r2(spar / kosten), message: "Wie oft passt die Ersparnis eines Jahres in den Kaufpreis?" }]))],
        "Wie oft passt die jährliche Ersparnis in den Kaufpreis?", `Nach ${exakt ? "" : "etwa "}${deutsch(jahre, 3)} Jahren sind die Kosten wieder eingespart.`,
        rechenweg(["Kaufpreis durch Ersparnis je Jahr ergibt die Zahl der Jahre:", `\\frac{${Z(kosten)}\\,\\mathsf{€}}{${Z(spar)}\\,\\mathsf{€}} ${exakt ? "=" : "\\approx"} ${texZahl(jahre, 3)}`])),
    ],
    context: `bewerten 2 ${kosten} ${ertrag} ${preis}`,
  };
};
const BEWERTEN_POOL: Frage[] = [
  { frage: "Mia sagt: „Solarzellen haben nur 20 % Wirkungsgrad, also lohnen sie sich nicht.“ Was entgegnest du?", richtig: "Das Sonnenlicht kostet nichts, 20 % davon sind viel.", falsch: [WG("Mia hat recht, unter 50 % Wirkungsgrad lohnt sich gar nichts.", "Ein Kohlekraftwerk hat etwa 40 %. Muss man dort den Brennstoff bezahlen, das Sonnenlicht aber nicht?"), WG("Mia irrt, der Wirkungsgrad ist in Wirklichkeit 100 %.", "Kann eine Solarzelle alles Licht in elektrische Energie umwandeln?")], hint: "Was kostet die Energie, die auf die Solarzelle fällt?", erklaerung: "Das Sonnenlicht ist kostenlos. Auch mit 20 % liefert eine Dachanlage viel elektrische Energie im Jahr." },
  { frage: "Tom sagt: „Physikalisch ist die LED besser, also muss jeder sofort alle Lampen austauschen.“ Was ist richtig?", richtig: "Auch Kosten und Umwelt müssen mit abgewogen werden.", falsch: [WG("Tom hat recht, allein die Physik entscheidet bei solchen Fragen.", "Auch der Kaufpreis und die Entsorgung der alten Lampen spielen eine Rolle. Gehören sie zur Physik?"), WG("Tom irrt, die Glühlampe ist physikalisch die bessere Lampe.", "Vergleiche die Wirkungsgrade. Welche Lampe macht mehr Licht aus derselben Energie?")], hint: "Welche Gesichtspunkte gibt es außer der Physik?", erklaerung: "Physikalisch ist die LED besser. Ob man sofort tauscht, hängt auch von Kosten und Umwelt ab." },
  { frage: "Eine Solaranlage läuft 25 Jahre. Ihre Herstellung braucht so viel Energie, wie sie in 2 Jahren liefert. Was folgt für die Umwelt?", richtig: "Sie liefert viel mehr, als die Herstellung braucht.", falsch: [WG("Die Herstellung ist egal, weil sie vor dem Betrieb stattfindet.", "Gehört die Herstellung nicht auch zur Anlage?"), WG("Die Anlage liefert am Ende weniger, als sie gekostet hat.", "Vergleiche 2 Jahre mit 25 Jahren. Was ist mehr?")], hint: "Vergleiche die Zeit für die Herstellungsenergie mit der ganzen Laufzeit.", erklaerung: "Nach etwa 2 Jahren ist die Energie der Herstellung wieder geliefert. In den übrigen 23 Jahren liefert die Anlage zusätzliche Energie." },
  { frage: "Welcher Grund spricht ökologisch gegen Solarzellen?", richtig: "Zur Herstellung braucht man Rohstoffe.", falsch: [WG("Nachts und bei Nebel liefern sie kaum Energie.", "Das ist eine physikalische Grenze. Was hat die Umwelt mit der Herstellung zu tun?"), WG("Die Anschaffung kostet sehr viel Geld.", "Das ist ein Grund aus dem Bereich Geld. Was ist mit der Umwelt?")], hint: "Was braucht man, um eine Solarzelle zu bauen?", erklaerung: "Für die Herstellung werden Energie und Rohstoffe gebraucht. Das belastet die Umwelt, bevor die Anlage etwas liefert." },
  { frage: "Lea sagt: „Eine Solaranlage auf dem Nordhang eines Dachs liefert so viel wie auf dem Südhang.“ Stimmt das?", richtig: "Nein, auf den Südhang fällt mehr Licht.", falsch: [WG("Ja, die Himmelsrichtung spielt für die Anlage keine Rolle.", "Die Sonne steht bei uns mittags im Süden. Wo fällt dann mehr Licht auf die Zellen?"), WG("Nein, auf dem Nordhang liefert sie sogar deutlich mehr.", "Wo steht die Sonne bei uns mittags?")], hint: "In welcher Himmelsrichtung steht bei uns die Sonne mittags?", erklaerung: "Bei uns steht die Sonne mittags im Süden. Auf einen Südhang fällt mehr Licht, die Anlage liefert mehr." },
  { frage: "Warum hängt die Zeit, bis sich eine Solaranlage bezahlt macht, vom Strompreis ab?", richtig: "Teurer Strom spart pro kWh mehr Geld.", falsch: [WG("Bei teurem Strom fällt mehr Licht auf das Dach.", "Das Licht hängt nicht vom Preis ab. Was ändert sich am Geld?"), WG("Sie hängt nicht davon ab, der Preis ist egal.", "Die Ersparnis ist Energie mal Preis. Bleibt sie gleich, wenn sich der Preis ändert?")], hint: "Wie berechnet man die Ersparnis im Jahr?", erklaerung: "Die Ersparnis ist Energie mal Preis. Bei höherem Strompreis spart man mehr, die Anlage ist schneller bezahlt." },
  { frage: "Eine LED-Lampe kostet 6 €, eine Glühlampe 1 €. Die LED hält viel länger. Welcher Vergleich ist fair?", richtig: "Kaufpreise und Stromkosten über viele Jahre", falsch: [WG("nur der Kaufpreis der beiden Lampen im Laden", "Kostet eine Lampe nur beim Kauf Geld?"), WG("nur die Farbe des Lichts beider Lampen", "Was hat die Farbe mit den Kosten zu tun?")], hint: "Welche Kosten entstehen, solange die Lampe leuchtet?", erklaerung: "Zählt man Kauf und Stromkosten über die Lebensdauer, ist die LED meist deutlich günstiger." },
  { frage: "Eine Familie braucht vor allem abends und nachts elektrische Energie. Welche Grenze der Solaranlage ist dann wichtig?", richtig: "Sie braucht einen Speicher.", falsch: [WG("Sie liefert nachts sogar besonders viel Energie.", "Was braucht eine Solarzelle, um zu liefern?"), WG("Sie verbrennt nachts große Mengen an Brennstoff.", "Braucht eine Solarzelle Brennstoff?")], hint: "Wann liefert die Anlage, und wann braucht die Familie die Energie?", erklaerung: "Die Anlage liefert nur bei Licht. Ohne Speicher muss die Familie abends Energie aus dem Netz beziehen." },
  { frage: "Jemand behauptet: „Solarzellen lösen alle Energieprobleme.“ Welcher Einwand trifft?", richtig: "Im Winter und nachts liefern sie wenig.", falsch: [WG("Sie liefern grundsätzlich überhaupt keine elektrische Energie.", "Was tut eine Solarzelle im Licht?"), WG("Sie brauchen im Betrieb Kohle, um arbeiten zu können.", "Was liefert der Solarzelle die Energie?")], hint: "Wann gibt es wenig Licht?", erklaerung: "Solarzellen liefern nur bei Licht. Man braucht Speicher oder andere Quellen für Winter und Nacht." },
  { frage: "Seit dem Tausch lässt Familie K. die LED viel länger brennen als früher die Glühlampe. Was folgt?", richtig: "Die Ersparnis wird kleiner als erwartet.", falsch: [WG("LEDs brauchen auch beim Dauerbetrieb gar keine Energie.", "Leuchtet eine Lampe, ohne Energie aufzunehmen?"), WG("Die Lampe erzeugt bei Dauerbetrieb selbst neue Energie.", "Kann ein Gerät Energie aus dem Nichts erzeugen?")], hint: "Womit wird die Ersparnis berechnet?", erklaerung: "Die Ersparnis hängt von der Leistung und von der Leuchtdauer ab. Länger leuchten heißt mehr Energie." },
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
  { s: "Ein Benzinmotor dreht eine zweite Maschine, die eine Baustelle mit Strom versorgt. Es geht um diese zweite Maschine.", r: "generator" }, { s: "Ein E-Bike unterstützt beim Bergauffahren.", r: "motor" },
];
const mgS1 = zweiSzenen(MG_SZENEN, optionenSzene<MG>("Arbeitet die Maschine hier als Motor oder als Generator?",
  { motor: "als Elektromotor", generator: "als Generator" },
  { motor: "Ein Motor nimmt elektrische Energie auf und gibt Bewegungsenergie ab. Ist das hier so?", generator: "Ein Generator nimmt Bewegungsenergie auf und gibt elektrische Energie ab. Ist das hier so?" },
  "Was geht in die Maschine hinein: elektrische Energie oder Bewegungsenergie?",
  (sz) => (sz.r === "motor" ? "Elektrische Energie geht hinein, Bewegungsenergie kommt heraus: ein Elektromotor." : "Bewegungsenergie geht hinein, elektrische Energie kommt heraus: ein Generator.")), "mg 1");
const KETTEN = [
  { s: "Windkraftanlage", teile: ["Wind in Bewegung", "Rotor", "Generator", "elektrische Energie"] },
  { s: "Fahrraddynamo mit Lampe", teile: ["Bewegungsenergie des Rads", "Dynamo", "elektrische Energie", "Lampe", "Licht"] },
  { s: "Straßenbahn beim Anfahren", teile: ["elektrische Energie aus der Oberleitung", "Elektromotor", "Bewegungsenergie der Bahn"] },
  { s: "Wasserkraftwerk", teile: ["Höhenenergie des Wassers", "Turbine", "Generator", "elektrische Energie"] },
  { s: "Akkuschrauber", teile: ["chemische Energie im Akku", "elektrische Energie", "Motor", "Bewegungsenergie"] },
  { s: "Elektroauto beim Bremsen", teile: ["Bewegungsenergie des Autos", "Generator", "elektrische Energie", "chemische Energie im Akku"] },
  { s: "Radio mit Handkurbel", teile: ["Bewegungsenergie der Kurbel", "Generator", "elektrische Energie", "Lautsprecher", "Schall"] },
];
const mgS2 = zweiSzenen(KETTEN, (rng, k) => ({
  intro: [T(`${k.s}:`)],
  steps: [schritt("Lege die Energiekette in die richtige Reihenfolge.", [sortieren(rng, k.teile, "vom Anfang zum Ende")],
    "Womit beginnt der Vorgang, und welches Gerät wandelt die Energie als Nächstes um?", `${k.teile.join(" → ")}.`)],
  context: `mg 2 ${k.s}`,
}), "mg 2");
const MG_VERLUST: Frage[] = [
  { frage: "Ein Elektromotor wird beim Betrieb warm. Woher kommt die thermische Energie?", richtig: "vom Strom in den Spulen und von der Reibung", falsch: [WG("vom Dauermagneten, der dabei Energie abgibt", "Ein Dauermagnet gibt auf Dauer keine Energie ab. Was erwärmt sich, wenn Strom fließt und Teile reiben?"), WG("aus der Umgebung, die den Motor von außen heizt", "Der Motor wird wärmer als die Umgebung. Wo entsteht die thermische Energie im Motor?")], hint: "Wo fließt Strom durch Drähte, und wo reiben Teile aneinander?", erklaerung: "Der Strom erwärmt die Kupferdrähte der Spulen, die Lager erwärmen sich durch Reibung." },
  { frage: "Welche Pfeile führen im Energieflussdiagramm aus einem Generator heraus?", richtig: "elektrische und thermische Energie", falsch: [WG("elektrische, thermische und Schallenergie", "In unseren Diagrammen bekommt ein Generator keinen Schallpfeil. Welche Pfeile bleiben?"), WG("Bewegungsenergie und elektrische Energie", "Die Bewegungsenergie geht in den Generator hinein oder kommt heraus?")], hint: "Was gibt der Generator ab, was er soll, und was zusätzlich?", erklaerung: "Der Generator gibt elektrische Energie ab und zusätzlich thermische Energie an die Umgebung." },
  { frage: "Warum ist der Wirkungsgrad eines Motors kleiner als 100 %?", richtig: "Ein Teil wird zu thermischer Energie.", falsch: [WG("Ein Teil der Energie wird im Motor vernichtet.", "Energie kann nicht vernichtet werden. In welche Form geht der Rest?"), WG("Ein Teil der Energie bleibt im Motor gespeichert.", "Ein Motor ist kein Speicher. Wohin geht der Rest der Energie?")], hint: "Energie bleibt erhalten. In welcher Form geht der nicht genutzte Teil weiter?", erklaerung: "Die Energie bleibt erhalten. Ein Teil geht als thermische Energie an die Umgebung und kann nicht mehr genutzt werden." },
  { frage: "Wie kann man den Wirkungsgrad eines Motors verbessern?", richtig: "mit dickeren Drähten und besseren Lagern", falsch: [WG("mit einer größeren Batterie, die am Motor hängt", "Eine größere Batterie liefert mehr Energie. Wird dadurch ein größerer Anteil genutzt?"), WG("indem man den Motor absichtlich wärmer werden lässt", "Thermische Energie ist der nicht genutzte Teil. Soll sie größer werden?")], hint: "Wo entsteht im Motor thermische Energie?", erklaerung: "Dickere Drähte haben einen kleineren Widerstand und erwärmen sich weniger, gute Lager reiben weniger. So wird weniger zu thermischer Energie." },
  { frage: "Ein Fahrrad mit Dynamo lässt sich schwerer treten, wenn das Licht an ist. Warum?", richtig: "Die Energie für das Licht kommt von dir.", falsch: [WG("Die Lampe bremst das Rad über das Kabel ab.", "Das Kabel überträgt keine Kraft. Woher kommt die Energie für das Licht?"), WG("Der Dynamo wird beim Einschalten viel schwerer.", "Die Masse ändert sich nicht. Was muss der Dynamo jetzt abgeben?")], hint: "Woher kommt die Energie für das Licht?", erklaerung: "Die Energie für das Licht kommt aus deiner Bewegung. Der Dynamo wandelt sie um, deshalb musst du kräftiger treten." },
  { frage: "Im Energiefluss eines Motors ist der Pfeil der Bewegungsenergie 90 % so breit wie der Eingangspfeil. Wie breit ist der thermische Pfeil?", richtig: "10 % des Eingangspfeils", falsch: [WG("90 % wie der andere Pfeil", "Die Ausgangspfeile zusammen sind so breit wie der Eingangspfeil. Was bleibt für den zweiten Pfeil?"), WG("Er fehlt ganz im Bild.", "90 % sind nicht alles. Wohin gehen die restlichen 10 %?")], hint: "Die Ausgangspfeile sind zusammen so breit wie der Eingangspfeil.", erklaerung: "Die Pfeile müssen zusammen so breit sein wie der Eingangspfeil: 100 % − 90 % = 10 % für die thermische Energie." },
  { frage: "Was geschieht mit der thermischen Energie, die ein Motor abgibt?", richtig: "Sie erwärmt die Umgebung.", falsch: [WG("Sie wird im Motor wieder zu elektrischer Energie.", "Wird die Wärme im Motor zurückgewandelt?"), WG("Sie verschwindet, sobald der Motor stillsteht.", "Kann Energie einfach verschwinden?")], hint: "Energie kann nicht verschwinden.", erklaerung: "Die thermische Energie verteilt sich in der Umgebung. Sie ist noch vorhanden, lässt sich aber kaum mehr nutzen." },
  { frage: "Ein Generator wird angetrieben. Welche Energie nimmt er dabei auf?", richtig: "Bewegungsenergie", falsch: [WG("elektrische Energie aus der Steckdose", "Ein Generator liefert doch elektrische Energie. Was braucht er dafür?"), WG("thermische Energie aus der warmen Umgebung", "Wird ein Generator von der Wärme angetrieben? Was muss sich drehen?")], hint: "Was muss man mit dem Rotor tun?", erklaerung: "Der Rotor wird gedreht. Der Generator nimmt Bewegungsenergie auf und gibt elektrische Energie ab." },
  { frage: "Warum darf man die Lüftungsschlitze eines Motors nicht abdecken?", richtig: "Er würde sich zu stark erwärmen.", falsch: [WG("Er bekäme dann keine Luft mehr zum Verbrennen.", "Im Elektromotor verbrennt nichts. Was entsteht in den Spulen und Lagern?"), WG("Die Energie könnte dann nicht mehr hineinfließen.", "Die elektrische Energie kommt über das Kabel. Wohin muss die Wärme gelangen?")], hint: "Was entsteht in den Spulen, wenn Strom fließt?", erklaerung: "Im Motor entsteht thermische Energie. Durch die Schlitze gibt er sie an die Luft ab, sonst wird er zu heiß." },
  { frage: "Ein Elektrofahrrad bremst bergab und lädt dabei den Akku. Wie arbeitet der Motor dann?", richtig: "wie ein Generator", falsch: [WG("wie ein Motor, der das Rad antreibt", "Wird beim Bremsen Bewegungsenergie abgegeben oder aufgenommen?"), WG("wie ein Heizgerät, das nur Wärme abgibt", "Wohin gelangt die Energie, wenn der Akku geladen wird?")], hint: "Was geht in die Maschine hinein, wenn der Akku geladen wird?", erklaerung: "Beim Bremsen dreht das Rad die Maschine. Sie arbeitet als Generator und lädt den Akku." },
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
  { frage: "Wozu dient der Dauermagnet in einem kleinen Motor?", richtig: "Er liefert ein Magnetfeld.", falsch: [WG("Er liefert die elektrische Energie.", "Woher kommt die Energie eines Motors?"), WG("Er hält den Rotor in seiner Stellung fest.", "Soll sich der Rotor drehen oder festgehalten werden?")], hint: "Was tut ein Dauermagnet auch ohne Strom?", erklaerung: "Der Dauermagnet erzeugt ohne Strom ein Magnetfeld, in dem sich die Spule dreht." },
  { frage: "Welcher Teil dreht sich bei einem Elektromotor?", richtig: "der Rotor", falsch: [WG("der Stator", "Was bedeutet Stator: stehen oder drehen?"), WG("die Bürsten", "Die Bürsten liegen am Gehäuse an. Was schleifen sie an?")], hint: "Ein Teil steht fest, einer dreht sich.", erklaerung: "Der Rotor dreht sich, der Stator steht fest." },
  { frage: "Was muss man bei einem Generator von außen tun?", richtig: "den Rotor antreiben", falsch: [WG("Strom in die Spule schicken", "Ein Generator soll Strom liefern. Was muss man ihm dafür geben?"), WG("den Stator mit Wasser kühlen", "Ohne Antrieb liefert ein Generator nichts. Was muss sich bewegen?")], hint: "Womit wird die elektrische Energie bezahlt?", erklaerung: "Man muss den Rotor drehen. Dann ändert sich das Magnetfeld in der Spule und es entsteht eine Spannung." },
  { frage: "Warum nutzen sich die Kohlebürsten eines Motors mit der Zeit ab?", richtig: "Sie reiben am drehenden Kontakt.", falsch: [WG("Der Strom frisst die Kohle vollständig auf.", "Die Bürsten liegen auf einem Teil, das sich dreht. Was passiert dabei?"), WG("Der Magnet zieht die Kohle ständig ab.", "Kohle ist nicht magnetisch. Was geschieht an der Berührungsstelle?")], hint: "Wo liegen die Bürsten an?", erklaerung: "Die Bürsten schleifen ständig auf dem sich drehenden Kommutator oder den Schleifringen und nutzen sich dabei ab." },
  { frage: "Was geschieht in der Spule eines Generators, wenn sich der Magnet daneben dreht?", richtig: "Es entsteht eine Spannung.", falsch: [WG("Die Spule wird kalt.", "Durch die Drehung ändert sich das Magnetfeld in der Spule. Was entsteht dadurch?"), WG("Die Spule wird zum Dauermagneten.", "Das Magnetfeld in der Spule ändert sich ständig. Was entsteht dadurch zwischen den Enden?")], hint: "Ein sich änderndes Magnetfeld in einer Spule …?", erklaerung: "Ändert sich das Magnetfeld in der Spule, entsteht zwischen ihren Enden eine Spannung. Das nennt man Induktion." },
];
const aufbauS2 = pool2(AUFGABE_POOL);
const MG_VERGLEICH: Karte[] = [
  K("nimmt elektrische Energie auf", 0, "Welche Maschine braucht Strom, um sich zu drehen?"), K("gibt Bewegungsenergie ab", 0, "Welche Maschine treibt etwas an?"),
  K("ohne Kommutator bliebe der Rotor nach einer halben Drehung stehen", 0, "In welcher Maschine treibt der Strom den Rotor an?"),
  K("nimmt Bewegungsenergie auf", 1, "Welche Maschine muss angetrieben werden?"), K("gibt elektrische Energie ab", 1, "Welche Maschine liefert Strom?"),
  K("die drehende Spule gibt über Schleifringe eine Wechselspannung ab", 1, "In welcher Maschine entsteht eine Wechselspannung, die abgeleitet wird?"),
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
const indEinzel = (rng: Rng, sz: Wahlszene<Ind>): Gen => {
  const still = sz.r === "null";
  const frageText = still ? "Was misst man jetzt?" : "Wie ändert sich die Spannung des Generators?";
  const [richtig, falsche] = still
    ? ["keine Spannung", [WG("dieselbe Spannung wie beim Drehen", "Ändert sich das Magnetfeld in der Spule jetzt noch?"), WG("eine größere Spannung als beim Drehen", "Bewegt sich hier noch etwas?")]] as const
    : [IND_TEXT[sz.r], [WG(IND_TEXT[sz.r === "groesser" ? "kleiner" : "groesser"], "Ändert sich das Magnetfeld in der Spule jetzt schneller oder langsamer, stärker oder schwächer?"), WG("Die Spannung bleibt gleich.", "Du hast etwas am Generator geändert. Wirkt sich das auf das Magnetfeld in der Spule aus?")]] as const;
  return {
    intro: [T(sz.s)],
    steps: [schritt(frageText, [wahl(rng, richtig, [...falsche])],
      still ? "Was muss sich in der Spule ändern, damit eine Spannung entsteht? Passiert das hier?" : "Ändert sich das Magnetfeld in der Spule jetzt schneller, langsamer, stärker oder schwächer?",
      still ? "Ohne Bewegung ändert sich das Magnetfeld in der Spule nicht. Es entsteht keine Spannung." : sz.r === "groesser" ? "Das Magnetfeld in der Spule ändert sich schneller oder stärker. Die Spannung wird größer." : "Das Magnetfeld in der Spule ändert sich langsamer oder schwächer. Die Spannung wird kleiner.")],
    context: `ind 1 ${sz.s}`,
  };
};
const indS1 = zweiSzenen(IND_SZENEN, indEinzel, "ind 1");
const sinusBild = (u: number, tMs: number, ymax: number, tmax: number): Content => ({ t: "coord", xMin: 0, xMax: tmax, xStep: tmax / 8, yMin: -ymax, yMax: ymax, yStep: ymax > 20 ? 5 : 1, yLabelEvery: ymax > 20 ? 5 : 2, xLabel: "¤t¤ in ms", yLabel: "¤U¤ in V", grid: true,
  graphs: [{ fn: `${u}*sin(${r3((2 * Math.PI) / tMs)}*x)`, domain: [0, tmax] }] } as Content);
const indS2: Werk = (rng) => {
  const u = pick(rng, [2, 3, 4, 6]);
  const tMs = pick(rng, [20, 40, 50, 100, 200]);
  const tmax = 2 * tMs;
  const f = r3(1000 / tMs);
  return {
    intro: [T("Ein Oszilloskop zeigt die Spannung eines Generators, während er sich gleichmäßig dreht."), sinusBild(u, tMs, 8, tmax)],
    steps: [
      schritt("Lies den Höchstwert der Spannung ab.", [zahlFeld(u, "V", { label: "$U_\\mathrm{max} =$", tolerance: 0.4, fehler: [{ wert: 2 * u, frage: "Das ist der Abstand von ganz unten bis ganz oben. Wie hoch reicht die Kurve über die Nulllinie?" }] })],
        "Wie hoch reicht die Kurve über die Nulllinie?", `Die Kurve reicht bis ${u} V.`),
      schritt("Lies die Dauer einer vollen Schwingung ab.", [zahlFeld(tMs, "ms", { label: "$T =$", relTolerance: 0.05, fehler: [{ wert: tMs / 2, frage: "Das ist nur eine Halbwelle. Wann beginnt die Kurve wieder genauso?" }] })],
        "Eine volle Schwingung besteht aus einem Berg und einem Tal.", `Nach ${tMs} ms beginnt die Kurve wieder von vorn.`),
      schritt("Welche Frequenz hat die Spannung?", [zahlFeld(f, "Hz", { label: "$f =$", relTolerance: 0.02, fehler: [{ wert: tMs, frage: "Das ist die Dauer einer Schwingung in Millisekunden. Wie viele passen in eine Sekunde?" }, { wert: r3(1 / tMs), frage: "Die Dauer muss in Sekunden stehen. Wie viele Sekunden sind es?" }] })],
        "Die Frequenz sagt, wie oft eine Schwingung in eine Sekunde passt.", `In einer Sekunde sind es ${deutsch(f)} Schwingungen, also ${deutsch(f)} Hz.`,
        rechenweg(["Eine Sekunde durch die Schwingungsdauer:", `f = \\frac{1}{${Z(tMs / 1000)}\\,\\mathsf{s}} = ${Z(f)}\\,\\mathsf{Hz}`])),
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
  const uFehler = {
    schnell2: [{ wert: u, frage: "Schnelleres Drehen ändert das Magnetfeld in der Spule schneller. Bleibt der Höchstwert dann gleich?" }],
    windung2: [{ wert: u, frage: "Die Spule hat jetzt mehr Windungen. Bleibt der Höchstwert dann gleich?" }],
    windung3: [{ wert: u, frage: "Die Spule hat jetzt mehr Windungen. Bleibt der Höchstwert dann gleich?" }, { wert: 2 * u, frage: "Wie viel mal so viele Windungen hat die neue Spule?" }],
    langsam2: [{ wert: u, frage: "Beim langsameren Drehen ändert sich das Magnetfeld langsamer. Bleibt der Höchstwert dann gleich?" }, { wert: 2 * u, frage: "Wird die Spannung bei langsamerer Drehung wirklich größer?" }],
  }[art];
  const tFehler = {
    schnell2: [{ wert: tMs * 2, frage: "Bei schnellerer Drehung ist eine Umdrehung früher fertig. Wird die Dauer dann länger?" }, { wert: tMs, frage: "Die Drehzahl hat sich geändert. Dauert eine Umdrehung dann noch gleich lang?" }],
    windung2: [{ wert: tMs / 2, frage: "Die Windungszahl ändert nicht, wie schnell gedreht wird. Ändert sich dann die Dauer einer Umdrehung?" }, { wert: tMs * 2, frage: "Die Drehzahl bleibt gleich. Kann eine Umdrehung dann länger dauern?" }],
    windung3: [{ wert: r2(tMs / 3), frage: "Die Windungszahl ändert nicht, wie schnell gedreht wird. Ändert sich dann die Dauer einer Umdrehung?" }, { wert: tMs * 3, frage: "Die Drehzahl bleibt gleich. Kann eine Umdrehung dann länger dauern?" }],
    langsam2: [{ wert: tMs / 2, frage: "Bei langsamerer Drehung braucht eine Umdrehung mehr Zeit. Wird die Dauer dann kürzer?" }, { wert: tMs, frage: "Die Drehzahl hat sich geändert. Dauert eine Umdrehung dann noch gleich lang?" }],
  }[art];
  return {
    intro: [T(`Das Diagramm zeigt die Spannung eines Generators. ${text}`), sinusBild(u, tMs, 12, 2 * tMs)],
    steps: [
      schritt("Wie groß ist jetzt der Höchstwert der Spannung?", [zahlFeld(u2, "V", { label: "$U_\\mathrm{max} =$", tolerance: 0.01, fehler: uFehler })],
        `Lies zuerst den bisherigen Höchstwert ab. ${art.startsWith("windung") ? "Was bewirken zusätzliche Windungen in der Spule?" : "Wie schnell ändert sich jetzt das Magnetfeld in der Spule?"}`, `Im Diagramm liest du ${u} V ab. Danach beträgt der Höchstwert ${deutsch(u2)} V.`),
      schritt("Wie lange dauert jetzt eine Schwingung?", [zahlFeld(t2, "ms", { label: "$T =$", tolerance: 0.01, fehler: tFehler })],
        "Lies zuerst die bisherige Dauer einer Schwingung ab. Ändert sich die Zeit für eine Umdrehung?", `Im Diagramm liest du ${tMs} ms ab. Danach dauert eine Schwingung ${deutsch(t2)} ms${art.startsWith("windung") ? ", denn die Drehzahl bleibt gleich" : ""}.`),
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
      gegeben: [G("P_mech", "mechanische Leistung", pout, "W"), G("P_el", "elektrische Leistung", pin, "W")], gesucht: ["η", "Wirkungsgrad", "%"], formel: fEta("P_mech", "P_el"), antwort: "Der Wirkungsgrad beträgt {wert}.", antwortsatz: false }, 1, rng)
    : rechne({ kontext: `wgm 1 g ${pin} ${eta}`, aufgabe: `Ein Generator wird mit ${pin} W mechanischer Leistung angetrieben und gibt ${deutsch(pout)} W elektrische Leistung ab. Wie groß ist sein Wirkungsgrad?`,
      gegeben: [G("P_el", "elektrische Leistung", pout, "W"), G("P_mech", "mechanische Leistung", pin, "W")], gesucht: ["η", "Wirkungsgrad", "%"], formel: fEta("P_el", "P_mech"), antwort: "Der Wirkungsgrad beträgt {wert}.", antwortsatz: false }, 1, rng);
};
const MOTOR_GERAETE: [string, number[]][] = [["Eine Bohrmaschine", [500, 600, 700, 800, 1000]], ["Ein Mixer", [200, 300, 400, 500, 600]], ["Eine Gartenpumpe", [400, 600, 800, 1000]], ["Ein Rasenmäher mit Elektromotor", [1000, 1200, 1400, 1600]]];
const wgMotorS2: Werk = (rng) => {
  const [geraet, leistungen] = pick(rng, MOTOR_GERAETE);
  const pin = pick(rng, leistungen);
  const eta = pick(rng, [0.7, 0.75, 0.8, 0.85, 0.9]);
  const pout = r2(pin * eta), pv = r2(pin - pout);
  return {
    intro: [T(`${geraet} nimmt ${pin} W elektrische Leistung auf. Der Motor hat einen Wirkungsgrad von ${Math.round(eta * 100)} %.`)],
    steps: [
      schritt("Wie groß ist die mechanische Leistung?", [zahlFeld(pout, "W", { label: "$P_\\mathrm{mech} =$", relTolerance: 0.01, fehler: [{ wert: r2(pin / eta), frage: "Die abgegebene Leistung ist kleiner als die aufgenommene. Musst du dann teilen?" }, { wert: pv, frage: "Das ist der Teil, der zu thermischer Energie wird. Welcher Teil wird genutzt?" }] })],
        "Welcher Anteil der aufgenommenen Leistung wird genutzt?", `P_mech = ${deutsch(eta)} · ${pin} W = ${deutsch(pout)} W`),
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
      schritt("Mit welcher Leistung gibt das Wasser Höhenenergie ab?", [zahlFeld(kW(pw), "kW", { label: "$P_\\mathrm{Wasser} =$", relTolerance: 0.01, fehler: [{ wert: kW(pw / 10), frage: "E = m · g · h. Hast du g vergessen?" }] })],
        "Berechne zuerst die Höhenenergie für eine Sekunde. Leistung ist Energie je Zeit.", `In jeder Sekunde werden ${deutsch(pw)} J frei, das sind ${deutsch(kW(pw))} kW.`,
        rechenweg(
          ["Höhenenergie, die in einer Sekunde frei wird:", `E = ${Z(v * 1000)}\\,\\mathsf{kg} \\cdot 10\\,\\frac{\\mathsf{N}}{\\mathsf{kg}} \\cdot ${h}\\,\\mathsf{m} = ${Z(pw)}\\,\\mathsf{J}`],
          ["Leistung ist Energie je Zeit:", `P = \\frac{${Z(pw)}\\,\\mathsf{J}}{1\\,\\mathsf{s}} = ${Z(kW(pw))}\\,\\mathsf{kW}`],
        )),
      schritt("Welche elektrische Leistung gibt der Generator ab?", [zahlFeld(kW(pel), "kW", { label: "$P_\\mathrm{el} =$", relTolerance: 0.02, fehler: [{ wert: kW(pw / eta), frage: "Die elektrische Leistung ist kleiner als die Leistung des Wassers. Musst du dann teilen?" }] })],
        "Welcher Anteil der Leistung des Wassers kommt elektrisch an?", `P_el = ${deutsch(eta)} · ${deutsch(kW(pw))} kW ≈ ${deutsch(kW(pel))} kW`),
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
  const tMs = pick(rng, [4, 5, 8, 10, 16, 20, 25, 40, 50, 100, 200]);
  const u = pick(rng, [5, 10, 15, 20]);
  const f = r3(1000 / tMs);
  const wechsel = r3(2 * f);
  return {
    intro: [T("Das Bild zeigt den Verlauf einer Wechselspannung."), sinusBild(u, tMs, 25, 2 * tMs)],
    steps: [
      schritt("Lies den Höchstwert der Spannung ab.", [zahlFeld(u, "V", { label: "$U_\\mathrm{max} =$", tolerance: 1, fehler: [{ wert: 2 * u, frage: "Das ist der Abstand von ganz unten bis ganz oben. Wie hoch reicht die Kurve über die Nulllinie?" }] })], "Wie hoch reicht die Kurve über die Nulllinie?", `Die Kurve reicht bis ${u} V.`),
      schritt("Lies die Periodendauer ab.", [zahlFeld(tMs, "ms", { label: "$T =$", relTolerance: 0.05, fehler: [{ wert: tMs / 2, frage: "Das ist eine Halbwelle. Wann wiederholt sich die Kurve vollständig?" }] })], "Nach welcher Zeit wiederholt sich die Kurve genau?", `Die Kurve wiederholt sich nach ${tMs} ms.`),
      schritt("Berechne die Frequenz.", [zahlFeld(f, "Hz", { label: "$f =$", relTolerance: 0.02, fehler: [{ wert: tMs, frage: "f = 1 : T. Hast du in Sekunden gerechnet?" }, { wert: r3(1 / tMs), frage: "Die Periodendauer muss in Sekunden stehen. Wie viele Sekunden sind es?" }] })],
        "Wie viele Perioden passen in eine Sekunde?", `f = 1 : ${deutsch(tMs / 1000)} s = ${deutsch(f)} Hz`),
      schritt("Wie oft wechselt die Polung in einer Sekunde?", [T("Anzahl der Wechsel: ", { gap: "number", answer: wechsel, decimal: true, mistakes: [{ value: f, message: "Das ist die Zahl der Perioden. Wie oft wechselt die Polung während einer Periode?" }] } as never)],
        "Sieh dir eine Periode an: Wie oft wechselt die Kurve darin zwischen oben und unten?", `In jeder Periode wechselt die Polung zweimal. Bei ${deutsch(f)} Perioden je Sekunde sind das ${deutsch(wechsel)} Wechsel.`),
    ],
    context: `ws 2 ${tMs} ${u}`,
  };
};
const GERAETE_WS: Karte[] = [
  K("Heizdraht im Wasserkocher", 0, "Ein Heizdraht wird bei jeder Stromrichtung warm. Braucht er Gleichspannung?"), K("Heizdraht im Toaster", 0, "Ein Heizdraht wird bei jeder Stromrichtung warm."),
  K("Glühfaden in einer Glühlampe", 0, "Ein Glühfaden leuchtet bei jeder Stromrichtung."), K("Heizsohle im Bügeleisen", 0, "Ein Heizdraht wird bei jeder Stromrichtung warm."),
  K("Heizdraht im Haartrockner", 0, "Ein Heizdraht wird bei jeder Stromrichtung warm."),
  K("Tauchsieder", 0, "Was macht ein Tauchsieder mit der elektrischen Energie, und spielt dafür die Stromrichtung eine Rolle?"),
  K("Akku im Handy beim Laden", 1, "Ein Akku muss mit gleicher Stromrichtung geladen werden."), K("Akku im Laptop beim Laden", 1, "Ein Akku muss mit gleicher Stromrichtung geladen werden."),
  K("Rechenchip in einer Spielkonsole", 1, "Ein Chip braucht eine feste Polung."), K("Speicherchip in einem Tablet", 1, "Ein Chip braucht eine feste Polung."),
  K("Akku der elektrischen Zahnbürste", 1, "Ein Akku muss mit gleicher Stromrichtung geladen werden."),
  K("Funkmodul im WLAN-Router", 1, "Darin steckt Elektronik. Darf bei ihr die Polung ständig wechseln?"),
];
const wsS3 = korbAufgabe(["arbeitet auch mit Wechselspannung", "braucht Gleichspannung"], GERAETE_WS, 6, "Diese Teile stecken in Geräten im Haushalt.",
  "Stört es das Teil, wenn der Strom ständig die Richtung wechselt?", "Heizdrähte und Glühfäden arbeiten bei jeder Stromrichtung. Akkus und Chips brauchen Gleichspannung, die ein Netzteil mit Gleichrichter liefert.", "ws 3");

// ---------------------------------------------------------------------------
// 2.6 Der Transformator

const TRAFO_POOL: Frage[] = [
  { frage: "Was macht ein Transformator?", richtig: "Er ändert die Höhe einer Wechselspannung.", falsch: [WG("Er erzeugt elektrische Energie.", "Der Transformator braucht selbst eine Quelle. Kann er Energie erzeugen?"), WG("Er macht aus Wechselspannung Gleichspannung.", "Das macht ein Gleichrichter. Was ändert der Transformator?")], hint: "Am Eingang und am Ausgang liegt Wechselspannung. Was ist verschieden?", erklaerung: "Ein Transformator überträgt elektrische Energie von der Primär- auf die Sekundärspule und ändert dabei die Höhe der Wechselspannung." },
  { frage: "Kann ein Transformator mehr Energie abgeben, als er aufnimmt?", richtig: "Nein, höchstens gleich viel.", falsch: [WG("Ja, wenn er hochtransformiert.", "Beim Hochtransformieren wird die Spannung größer. Was passiert dann mit dem Strom?"), WG("Ja, wenn der Eisenkern groß ist.", "Der Eisenkern speichert keine Energie. Woher sollte die zusätzliche Energie kommen?")], hint: "Energie kann nicht aus dem Nichts entstehen.", erklaerung: "Der Transformator gibt höchstens so viel Energie ab, wie er aufnimmt. Ein Teil wird immer zu thermischer Energie." },
  { frage: "Was bleibt beim Transformator gleich?", richtig: "die Frequenz der Wechselspannung", falsch: [WG("die Höhe der Spannung", "Genau die soll sich ändern. Was bleibt gleich?"), WG("die Stromstärke", "Wird die Spannung größer, wird der Strom kleiner. Was bleibt gleich?")], hint: "Das Magnetfeld im Kern ändert sich im Takt der Primärspannung.", erklaerung: "Die Frequenz bleibt gleich, denn das Magnetfeld im Kern ändert sich im Takt der Primärspannung." },
  { frage: "Wie gelangt die Energie von der Primärspule zur Sekundärspule?", richtig: "über das wechselnde Magnetfeld im Eisenkern", falsch: [WG("über einen Draht zwischen den Spulen", "Die beiden Spulen sind elektrisch nicht verbunden. Was verbindet sie?"), WG("über die Luft durch Funken", "Im Transformator gibt es keine Funken. Was steckt in beiden Spulen?")], hint: "Die Spulen sind nicht durch Drähte verbunden. Was steckt in beiden?", erklaerung: "Die Primärspule erzeugt im Eisenkern ein wechselndes Magnetfeld. Es durchsetzt die Sekundärspule und erzeugt dort eine Spannung." },
  { frage: "Was liefert ein Transformator an der Sekundärspule?", richtig: "eine Wechselspannung", falsch: [WG("eine Gleichspannung", "Das Magnetfeld im Kern wechselt ständig. Was entsteht dann in der Sekundärspule?"), WG("gar keine Spannung", "Das wechselnde Magnetfeld durchsetzt die Sekundärspule. Was entsteht dort?")], hint: "Das Magnetfeld im Kern wechselt im Takt der Primärspannung.", erklaerung: "Das wechselnde Magnetfeld erzeugt in der Sekundärspule eine Wechselspannung derselben Frequenz." },
  { frage: "Warum arbeitet ein Transformator nicht an einem Akku?", richtig: "Der Akku liefert Gleichspannung.", falsch: [WG("Der Akku liefert viel zu viel Energie.", "Die Energiemenge ist nicht das Problem. Welche Spannung braucht ein Transformator?"), WG("Der Akku ist dafür einfach zu klein.", "Auch ein großer Akku hilft nicht. Welche Art Spannung liefert er?")], hint: "Welche Art von Spannung braucht der Transformator?", erklaerung: "Ein Akku liefert Gleichspannung. Das Magnetfeld im Kern ändert sich dann nicht, und an der Sekundärspule entsteht keine Spannung." },
  { frage: "Welche Energie nimmt ein Transformator auf?", richtig: "elektrische Energie", falsch: [WG("thermische Energie aus dem Kern", "Was liegt an der Primärspule an?"), WG("Bewegungsenergie der Bleche", "Bewegt sich im Transformator etwas?")], hint: "Womit ist die Primärspule verbunden?", erklaerung: "Die Primärspule nimmt elektrische Energie aus der Quelle auf." },
  { frage: "Ein Transformator speist eine Lampe und wird warm. Wohin geht die thermische Energie?", richtig: "an die Umgebung", falsch: [WG("zurück in das Stromnetz", "Fließt Wärme als elektrische Energie zurück?"), WG("als Licht in die Lampe", "Der warme Transformator ist nicht die Lampe. Wohin geht seine Wärme?")], hint: "Was ist wärmer: der Transformator oder die Luft?", erklaerung: "Der Transformator gibt thermische Energie an die Umgebung ab." },
  { frage: "Was braucht man, damit an der Sekundärspule eine Spannung entsteht?", richtig: "Wechselspannung an der Primärspule", falsch: [WG("einen Draht zwischen den beiden Spulen", "Die Spulen sind nicht elektrisch verbunden. Was muss sich ändern?"), WG("eine Batterie an der Sekundärspule", "Die Sekundärspule soll eine Spannung liefern. Woher kommt die Änderung des Magnetfelds?")], hint: "Was muss sich im Kern ändern, und wodurch?", erklaerung: "Die Wechselspannung an der Primärspule ändert das Magnetfeld im Kern ständig. Nur dann entsteht an der Sekundärspule eine Spannung." },
  { frage: "Warum hat ein Transformator zwei Spulen?", richtig: "Eine nimmt auf, die andere gibt ab.", falsch: [WG("Die eine Spule kühlt die andere beim Betrieb.", "Was tut die Spule an der Steckdose, was die Spule am Gerät?"), WG("Nur mit zwei Spulen fließt Gleichstrom.", "Ein Transformator arbeitet mit Wechselspannung. Wozu dient die zweite Spule?")], hint: "Womit ist jede Spule verbunden?", erklaerung: "Die Primärspule nimmt Energie aus der Quelle auf, die Sekundärspule gibt sie an das Gerät ab." },
];
const trafoS1 = pool2(TRAFO_POOL);
const TRAFO_KETTE_NACH: Frage[] = [
  { frage: "Was muss sich ständig ändern, damit in der Sekundärspule eine Spannung entsteht?", richtig: "das Magnetfeld im Kern", falsch: [WG("die Zahl der Windungen der Spule", "Ändert sich die Zahl der Windungen im Betrieb?"), WG("der Widerstand des Geräts am Ausgang", "Der Widerstand des Geräts bleibt gleich. Was wechselt im Takt der Netzspannung?")], hint: "Eine Spannung entsteht in der Sekundärspule nur, wenn sich etwas ändert. Was?", erklaerung: "Nur eine Wechselspannung erzeugt ein wechselndes Magnetfeld im Kern. Ohne Änderung des Feldes entsteht in der Sekundärspule keine Spannung." },
  { frage: "Welche Station der Kette überträgt die Energie ohne Draht?", richtig: "das Magnetfeld im Kern", falsch: [WG("die Primärspule aus Kupferdraht", "Die Primärspule ist an die Steckdose angeschlossen. Was überbrückt die Lücke zur anderen Spule?"), WG("die Sekundärspule aus Kupferdraht", "Die Sekundärspule ist mit dem Gerät durch Drähte verbunden. Was verbindet sie mit der Primärspule?")], hint: "Die beiden Spulen sind nicht durch Drähte verbunden.", erklaerung: "Zwischen den Spulen gibt es keinen Draht. Das wechselnde Magnetfeld im Kern überträgt die Energie." },
  { frage: "An welcher Station wird ein Teil der Energie zu thermischer Energie?", richtig: "in beiden Spulen und im Kern", falsch: [WG("nur im Gerät am Ausgang der Kette", "Auch der Transformator selbst wird warm. Wo fließen in ihm Ströme?"), WG("nirgends, er wird gar nicht warm", "Ein Transformator wird beim Betrieb warm. Woher kommt die Wärme?")], hint: "Ströme fließen in beiden Spulen und als Wirbelströme im Kern.", erklaerung: "Beide Spulen erwärmen sich durch den Strom, der Kern durch Wirbelströme." },
  { frage: "Was ändert sich, wenn die Sekundärspule mehr Windungen bekommt?", richtig: "Die Spannung am Ausgang wird größer.", falsch: [WG("Das Magnetfeld im Kern wird viel schwächer.", "Das Magnetfeld kommt von der Primärspule. Was ändert die Windungszahl auf der Sekundärseite?"), WG("Die Frequenz am Ausgang wird viel größer.", "Die Frequenz kommt von der Quelle. Was ändert die Windungszahl?")], hint: "Die Spannungen verhalten sich wie die Windungszahlen.", erklaerung: "Mehr Windungen auf der Sekundärseite bedeuten eine größere Sekundärspannung." },
  { frage: "Was bleibt auf dem Weg durch den Transformator gleich?", richtig: "die Frequenz der Spannung", falsch: [WG("die Höhe der angelegten Spannung", "Wozu gibt es zwei Spulen mit verschiedenen Windungszahlen?"), WG("die Stärke des fließenden Stroms", "Ändert sich die Spannung, ändert sich auch der Strom. Was ändert sich nicht?")], hint: "Das Magnetfeld wechselt im Takt der Quelle.", erklaerung: "Die Frequenz bleibt gleich. Spannung und Strom können sich ändern." },
  { frage: "Aus welchem Stoff sind die Spulen eines Transformators gewickelt?", richtig: "aus isoliertem Kupferdraht", falsch: [WG("aus blankem Eisendraht ohne Lack", "Was passiert, wenn sich blanke Windungen berühren?"), WG("aus Kunststofffäden ohne Metall", "Durch die Spule soll Strom fließen. Leitet Kunststoff?")], hint: "Durch die Spulen fließt Strom.", erklaerung: "Die Spulen sind aus Kupferdraht mit einer dünnen Lackschicht, damit sich die Windungen nicht kurzschließen." },
];
const TRAFO_KETTE = ["elektrische Energie aus der Steckdose", "Primärspule", "wechselndes Magnetfeld im Eisenkern", "Sekundärspule", "elektrische Energie für das Gerät"];
const trafoS2 = kette(TRAFO_KETTE, "Energie fließt von der Steckdose durch einen Transformator zu einem Gerät.", "vom Eingang zum Ausgang", "Wo kommt die Energie an, wie gelangt sie zur anderen Spule?", "Die Primärspule erzeugt ein wechselndes Magnetfeld im Kern, das in der Sekundärspule eine Spannung erzeugt.", "trafo 2", 4, TRAFO_KETTE_NACH);
const trafoS3: Werk = (rng) => {
  const p1 = pick(rng, [20, 50, 100, 200, 500, 1000]);
  const eta = pick(rng, [0.9, 0.92, 0.95, 0.96, 0.98]);
  const p2 = r2(p1 * eta), pv = r2(p1 - p2);
  return {
    intro: [T(`Ein Transformator nimmt ${p1} W auf. Sein Wirkungsgrad ist ${Math.round(eta * 100)} %.`)],
    steps: [
      schritt("Mit welcher Leistung gibt der Transformator thermische Energie ab?", [zahlFeld(pv, "W", { label: "$P_\\mathrm{th} =$", tolerance: 0.01, fehler: [{ wert: p2, frage: "Das ist die Leistung für das Gerät. Wie viel bleibt übrig?" }] })], "Welcher Anteil wird nicht genutzt?", `Am Gerät kommen ${deutsch(p2)} W an, ${deutsch(pv)} W werden thermisch abgegeben.`,
        rechenweg(["Abgegebene Leistung:", `P_2 = ${Z(eta)} \\cdot ${Z(p1)}\\,\\mathsf{W} = ${Z(p2)}\\,\\mathsf{W}`], ["Der Rest wird thermisch abgegeben:", `P_\\mathrm{th} = ${Z(p1)}\\,\\mathsf{W} - ${Z(p2)}\\,\\mathsf{W} = ${Z(pv)}\\,\\mathsf{W}`])),
      schritt("Warum gibt der Transformator thermische Energie ab?", [wahl(rng, "Ströme erwärmen Spulen und Kern.", [
        WG("Ein Teil der Energie wird vernichtet.", "Energie kann nicht vernichtet werden. Wo fließen Ströme, die etwas erwärmen?"),
        WG("Zwischen den beiden Spulen springen Funken.", "Im Transformator gibt es keine Funken. Wo fließen Ströme?"),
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
  { frage: "Zwei Spulen stehen weit auseinander und haben keinen Kern. Was misst man an der zweiten Spule?", richtig: "fast keine Spannung", falsch: [WG("dieselbe Spannung wie mit Kern", "Wie viel des Magnetfelds erreicht die zweite Spule ohne Kern?"), WG("eine viel höhere Spannung", "Ohne Kern geht das Magnetfeld zum großen Teil vorbei. Wird die Spannung dann größer?")], hint: "Wer führt das Magnetfeld von einer Spule zur anderen?", erklaerung: "Ohne Kern und bei großem Abstand erreicht kaum Magnetfeld die zweite Spule." },
  { frage: "Was führt der Eisenkern von der Primärspule zur Sekundärspule?", richtig: "das Magnetfeld", falsch: [WG("den elektrischen Strom", "Die Spulen sind nicht elektrisch verbunden. Was entsteht durch den Strom in der Primärspule?"), WG("die Spannung direkt", "Spannung entsteht in der Sekundärspule erst durch etwas anderes. Wodurch?")], hint: "Was erzeugt eine stromdurchflossene Spule um sich?", erklaerung: "Die Primärspule erzeugt ein Magnetfeld, das der Eisenkern zur Sekundärspule führt." },
  { frage: "Die Bleche des Kerns sind voneinander isoliert. Welche Ströme werden dadurch klein?", richtig: "die Wirbelströme im Eisen", falsch: [WG("die Ströme in den beiden Spulen", "Die Isolierung liegt zwischen den Blechen des Kerns, nicht in den Spulen."), WG("die Ströme zum angeschlossenen Gerät", "Wo liegt die Isolierung? Welche Ströme fließen im Kern?")], hint: "Welche Ströme entstehen im Eisen selbst?", erklaerung: "Das wechselnde Magnetfeld erzeugt im Eisen Wirbelströme. Die Isolierung unterbricht ihre Wege." },
  { frage: "Aus welchem Stoff sollte der Kern eines Transformators bestehen?", richtig: "aus Eisen", falsch: [WG("aus Kupfer", "Kupfer wird von Magneten nicht angezogen. Führt es das Magnetfeld?"), WG("aus Holz", "Führt Holz ein Magnetfeld?")], hint: "Welcher Stoff führt ein Magnetfeld gut?", erklaerung: "Eisen führt das Magnetfeld gut und lässt es durch beide Spulen laufen." },
  { frage: "Die Sekundärspule wird vom Eisenkern genommen und daneben gelegt. Was misst man?", richtig: "eine viel kleinere Spannung", falsch: [WG("eine deutlich größere Spannung", "Neben dem Kern geht das meiste Magnetfeld an der Spule vorbei. Wird die Spannung dann größer?"), WG("genau dieselbe Spannung wie vorher", "Das Magnetfeld wird im Kern geführt. Erreicht es die Spule noch genauso?")], hint: "Wo verläuft das Magnetfeld, wenn ein Eisenkern da ist?", erklaerung: "Das Magnetfeld verläuft fast ganz im Eisenkern. Liegt die Spule daneben, erreicht sie nur ein kleiner Teil. Die Spannung wird viel kleiner." },
];
const trafoAufbauS3 = pool2(KERN_POOL);

const fTrafoU2 = () => F("U_1 / U_2 = N_1 / N_2", "N_1/N_2", ["U_1", "U_2", "N_1", "N_2"], [
  { gleichung: "U_2 = U_1 · N_1 / N_2", grund: "Mehr Windungen auf der Sekundärseite geben mehr Spannung. Passt das, wenn N_2 im Nenner steht?" },
  { gleichung: "U_1 / U_2 = N_2 / N_1", grund: "Welche Spule hat mehr Windungen? Gehört zu ihr dann die größere Spannung?" },
], "U_1*N_2/N_1", "Zu welcher Spule gehört die größere Spannung?");
const fTrafoN2 = () => F("U_1 / U_2 = N_1 / N_2", "N_1/N_2", ["U_1", "U_2", "N_1", "N_2"], [
  { gleichung: "N_2 = N_1 · U_1 / U_2", grund: "Eine kleinere Sekundärspannung braucht weniger Windungen. Passt das, wenn U_2 im Nenner steht?" },
  { gleichung: "U_1 / U_2 = N_2 / N_1", grund: "Welche Spule hat mehr Windungen? Gehört zu ihr dann die größere Spannung?" },
], "N_1*U_2/U_1", "Welche Spule braucht mehr Windungen: die mit der größeren oder die mit der kleineren Spannung?");
const fTrafoU1 = () => F("U_1 / U_2 = N_1 / N_2", "N_1/N_2", ["U_1", "U_2", "N_1", "N_2"], [
  { gleichung: "U_1 = U_2 · N_2 / N_1", grund: "Die Primärseite mit mehr Windungen braucht mehr Spannung. Passt das, wenn N_1 im Nenner steht?" },
  { gleichung: "U_1 / U_2 = N_2 / N_1", grund: "Welche Spule hat mehr Windungen? Gehört zu ihr dann die größere Spannung?" },
], "U_2*N_1/N_2", "Zu welcher Spule gehört die größere Spannung?");
const WINDUNGEN: [number, number][] = [[1000, 100], [600, 300], [400, 1200], [500, 50], [300, 900], [1200, 60], [200, 1000], [800, 200], [1500, 75], [250, 500]];
const spannS1: Werk = (rng) => {
  const [[n1, n2], [m1, m2]] = sample(rng, WINDUNGEN, 2) as [[number, number], [number, number]];
  const hoch = n2 > n1;
  const k = hoch ? n2 / n1 : n1 / n2;
  const s1 = schritt(`Ein Transformator hat ${n1} Windungen auf der Primärspule und ${n2} auf der Sekundärspule. Was macht er mit der Spannung?`, [wahl(rng, `Er ${hoch ? "erhöht" : "senkt"} sie um den Faktor ${deutsch(k)}.`, [
    WG(`Er ${hoch ? "senkt" : "erhöht"} sie um den Faktor ${deutsch(k)}.`, "Auf welcher Seite sind mehr Windungen? Dort ist die Spannung größer."),
    WG("Er lässt sie gleich, nur der Strom wird anders.", "Die beiden Spulen haben verschieden viele Windungen. Was folgt für die Spannung?"),
  ])], "Welche Spule hat mehr Windungen, und wie oft passt die kleinere Zahl in die größere?", `${n2} : ${n1} = ${deutsch(n2 / n1)}. Die Spannung wird ${hoch ? `${deutsch(k)}-mal so groß` : `auf den ${deutsch(k)}. Teil gesenkt`}.`);
  const hoch2 = m2 > m1;
  const k2 = hoch2 ? m2 / m1 : m1 / m2;
  const paar = (p: number, s: number) => `${p} primär, ${s} sekundär`;
  const s2 = schritt(`Ein anderer Transformator soll die Spannung um den Faktor ${deutsch(k2)} ${hoch2 ? "erhöhen" : "senken"}. Welche Windungszahlen passen?`, [wahl(rng, paar(m1, m2), [
    WG(paar(m2, m1), "Welche Spule braucht mehr Windungen, wenn die Spannung so geändert werden soll?"),
    WG(paar(m1, hoch2 ? m1 + k2 : Math.max(1, m1 - k2)), "Die Spannungen verhalten sich wie die Windungszahlen. Geht es um einen Unterschied oder um ein Verhältnis?"),
  ])], "Auf welcher Seite soll die größere Spannung sein, und wie oft ist eine Windungszahl in der anderen enthalten?", `Für den Faktor ${deutsch(k2)} muss das Verhältnis der Windungszahlen ${deutsch(k2)} sein: ${paar(m1, m2)}.`);
  return { intro: [], steps: [s1, s2], context: `spann 1 ${n1} ${n2} ${m1} ${m2}` };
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
    const n2 = r2((n1 * u2) / u1);
    const g = rechne({
      kontext: `spann 3 n ${n1} ${u2}`,
      aufgabe: `Ein Netzteil soll aus ${u1} V eine Spannung von ${u2} V machen. Die Primärspule hat ${n1} Windungen. Wie viele Windungen braucht die Sekundärspule?`,
      gegeben: [G("U_1", "Primärspannung", u1, "V"), G("U_2", "Sekundärspannung", u2, "V"), G("N_1", "Primärwindungen", n1, "")],
      gesucht: ["N_2", "Sekundärwindungen", ""], formel: fTrafoN2(), antwort: "Die Sekundärspule braucht {wert} Windungen.",
    }, 3, rng);
    // eine Windungszahl ist eine reine Zahl: letztes Feld ohne Einheit
    const letzter = g.steps.length - 1;
    const steps = g.steps.map((st, i) => (i !== letzter ? st : {
      ...st,
      instruction: "Setze die Zahlen ein und rechne aus. Wie viele Windungen sind es?",
      content: st.content.map((c) => (c.t === "groesse" ? T("$N_2 =$ ", { gap: "number", answer: n2, tolerance: 0, decimal: true, mistakes: [{ value: r2((n1 * u1) / u2), message: "Eine kleinere Spannung braucht weniger Windungen. Steht bei dir die richtige Spannung im Zähler?" }] } as never) : c)),
      hint: "Rechne den Term aus. Eine Windungszahl hat keine Einheit.",
      explanation: `$N_2 = ${Z(n1)} \\cdot \\frac{${Z(u2)}\\,\\mathsf{V}}{${Z(u1)}\\,\\mathsf{V}} = ${Z(n2)}$`,
    }));
    return { ...g, steps };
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
    gesucht: ["I", "Stromstärke", "A"], formel: fIPU(), antwort: "In der Sekundärspule fließen {wert}.", antwortsatz: false,
  }, 1, rng);
};
const fI2 = () => F("U_1 · I_1 = U_2 · I_2", "U_1*I_1/U_2", ["U_1", "I_1", "U_2", "I_2"], [
  { gleichung: "I_2 = U_2 · I_1 / U_1", grund: "Bei kleinerer Sekundärspannung muss für dieselbe Leistung mehr Strom fließen. Passt das, wenn U_2 im Zähler steht?" },
  { gleichung: "U_1 / I_1 = U_2 / I_2", grund: "Die Leistung ist P = U · I. Wird in dieser Gleichung auf beiden Seiten eine Leistung verglichen?" },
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
      schritt("Welche Leistung gibt der Transformator ab?", [zahlFeld(p2, "W", { label: "$P_2 =$", relTolerance: 0.01, fehler: [{ wert: p1, frage: "Das ist die aufgenommene Leistung. Wie viel Prozent davon kommen an der Sekundärspule an?" }] })],
        "Berechne zuerst die aufgenommene Leistung aus Spannung und Strom. Wie viel Prozent davon werden weitergegeben?", `Am Ausgang kommen ${deutsch(p2)} W an.`,
        rechenweg(["Aufgenommene Leistung:", `P_1 = ${u1}\\,\\mathsf{V} \\cdot ${Z(i1)}\\,\\mathsf{A} = ${Z(p1)}\\,\\mathsf{W}`], ["Abgegebene Leistung:", `P_2 = ${Z(eta)} \\cdot ${Z(p1)}\\,\\mathsf{W} = ${Z(p2)}\\,\\mathsf{W}`])),
      schritt("Wie groß ist die Leistung, mit der thermische Energie abgegeben wird?", [zahlFeld(pv, "W", { label: "$P_\\mathrm{th} =$", relTolerance: 0.02 })], "Was von der aufgenommenen Leistung nicht weitergegeben wird, wird thermisch abgegeben.", `$P_\\mathrm{th} = ${Z(p1)}\\,\\mathsf{W} - ${Z(p2)}\\,\\mathsf{W} = ${Z(pv)}\\,\\mathsf{W}$`),
      schritt("Wie groß ist der Sekundärstrom?", [zahlFeld(i2, "A", { label: "$I_2 =$", relTolerance: 0.02, fehler: [{ wert: r3(p1 / u2), frage: "Rechnest du mit der aufgenommenen Leistung? An der Sekundärspule kommt nur P_2 an." }] })], "Welche Leistung kommt an der Sekundärspule an? Teile sie durch die Spannung dort.", `$I_2 = \\frac{${Z(p2)}\\,\\mathsf{W}}{${u2}\\,\\mathsf{V}} \\approx ${Z(i2)}\\,\\mathsf{A}$`),
    ],
    context: `leist 3 ${i1} ${eta} ${u2}`,
  };
};

const ANWENDUNG = [
  { links: "Handy-Ladegerät", rechts: "macht aus 230 V eine Spannung von wenigen Volt", familie: "klein" }, { links: "Schweißgerät", rechts: "liefert bei kleiner Spannung einen sehr großen Strom" },
  { links: "Umspannwerk am Kraftwerk", rechts: "macht aus etwa 20 000 V rund 380 000 V" }, { links: "Ortsnetzstation", rechts: "macht aus etwa 20 000 V rund 400 V" },
  { links: "Mikrowellengerät", rechts: "liefert einige Tausend Volt" }, { links: "Klingeltransformator", rechts: "macht aus 230 V etwa 8 V", familie: "klein" },
  { links: "Modelleisenbahn-Trafo", rechts: "liefert kleine Spannung, die man am Drehknopf ändert" },
];
const anwS1 = paarAufgabe(ANWENDUNG, "Welche Aufgabe hat der Transformator im jeweiligen Gerät?", "Braucht das Gerät eine kleine Spannung, eine sehr hohe Spannung oder einen großen Strom?", "Transformatoren passen die Spannung an die Aufgabe an.", "anw 1");
const HOCH_RUNTER: Karte[] = [
  K("Handy-Ladegerät", 1, "Ein Handy-Akku braucht nur wenige Volt."), K("Klingeltransformator", 1, "Eine Türklingel braucht nur etwa 8 V."),
  K("Ortsnetzstation im Wohngebiet", 1, "Im Haus kommen 230 V an, im Mittelspannungsnetz sind es Tausende Volt."), K("Schweißtransformator", 1, "Ein Schweißgerät braucht einen großen Strom bei kleiner Spannung."),
  K("Umspannwerk am Kraftwerk", 0, "Für die Fernleitung braucht man Hunderttausende Volt."), K("Zündspule im Benzinmotor", 0, "Der Zündfunke braucht viele Tausend Volt."),
  K("Netzteil der Mikrowellenröhre", 0, "Die Mikrowellenröhre braucht mehrere Tausend Volt."), K("Weidezaungerät", 0, "Der Zaun bekommt kurze Impulse mit mehreren Tausend Volt."),
];
const anwS2 = korbAufgabe(["transformiert hoch", "transformiert herunter"], HOCH_RUNTER, 6, "Erhöht oder senkt der Transformator die Spannung?",
  "Ist die Spannung, die das Gerät braucht, größer oder kleiner als die Spannung, die hineinkommt?", "Hochtransformiert wird für Fernleitungen, Zündfunken und Mikrowellenröhren. Heruntertransformiert wird für Ladegeräte, Klingeln, Schweißgeräte und Haushalte.", "anw 2");
const HAUS_POOL: Frage[] = [
  { frage: "Warum liefert das Stromnetz Wechselspannung und keine Gleichspannung?", richtig: "Sie lässt sich leicht umspannen.", falsch: [WG("Wechselspannung ist völlig ungefährlich.", "Auch 230 V Wechselspannung sind lebensgefährlich. Was kann man mit ihr, was mit Gleichspannung nicht?"), WG("Alle Geräte brauchen Wechselspannung.", "Viele Geräte brauchen sogar Gleichspannung. Warum ist das Netz trotzdem Wechselspannung?")], hint: "Womit ändert man im Netz die Spannung?", erklaerung: "Transformatoren arbeiten nur mit Wechselspannung. Damit lässt sich die Spannung für den Transport erhöhen und für die Haushalte senken." },
  { frage: "Ein Laptop-Netzteil hat einen Transformator und einen Gleichrichter. Was geschieht?", richtig: "erst senken, dann gleichrichten", falsch: [WG("erst gleichrichten, dann mit dem Trafo senken", "Ein Transformator braucht Wechselspannung. In welcher Reihenfolge geht das dann?"), WG("zweimal nacheinander die Spannung erhöhen", "Ein Laptop braucht etwa 20 V. Muss man die 230 V dann erhöhen?")], hint: "Der Laptop braucht etwa 20 V Gleichspannung.", erklaerung: "Der Transformator senkt 230 V Wechselspannung auf wenige Volt. Der Gleichrichter macht daraus Gleichspannung für Chips und Akku." },
  { frage: "Ein Netzteil ist warm, obwohl kein Gerät angeschlossen ist. Woran liegt das?", richtig: "In Spule und Kern fließen Ströme.", falsch: [WG("Es speichert Energie für das nächste Gerät.", "Ein Netzteil ist kein Speicher. Wodurch wird es warm?"), WG("Es erzeugt Wärme ganz ohne Steckdose.", "Die Wärme muss irgendwoher kommen. Woher?")], hint: "Auch ohne Gerät liegt die Primärspule an der Steckdose.", erklaerung: "Die Primärspule liegt an der Steckdose. Ihr Strom und die Wirbelströme im Kern erwärmen das Netzteil. Deshalb sollte man Netzteile ausstecken." },
  { frage: "Was kann man ohne Gleichrichter direkt an eine 12-V-Autobatterie anschließen?", richtig: "eine LED-Lampe für 12 V", falsch: [WG("einen Transformator für das Stromnetz", "Ein Transformator braucht Wechselspannung. Was liefert die Autobatterie?"), WG("einen Haartrockner für 230 V am Netz", "Die Batterie liefert 12 V Gleichspannung. Passt das zu einem Gerät für 230 V?")], hint: "Welche Spannung liefert eine Autobatterie?", erklaerung: "Die Autobatterie liefert 12 V Gleichspannung. Eine LED-Lampe für 12 V passt direkt dazu." },
  { frage: "Warum braucht ein Wasserkocher kein Netzteil?", richtig: "Sein Heizdraht verträgt Wechselspannung.", falsch: [WG("Er hat eine eigene Batterie für Gleichspannung.", "Wird ein Heizdraht bei Wechselstrom weniger warm?"), WG("Er arbeitet ganz ohne elektrische Energie.", "Er wird an die Steckdose angeschlossen. Wozu?")], hint: "Hängt die Erwärmung eines Drahts von der Stromrichtung ab?", erklaerung: "Ein Heizdraht wird bei jeder Stromrichtung warm. Der Wasserkocher arbeitet direkt mit der Netzspannung." },
  { frage: "Ein Ferienhaus hat nur eine 12-V-Batterie. Liefert ein Transformator daraus 230 V?", richtig: "Nein, er braucht Wechselspannung.", falsch: [WG("Ja, mit genug Windungen auf der Sekundärseite.", "Bei Gleichspannung ändert sich das Magnetfeld nicht. Hilft dann eine größere Windungszahl?"), WG("Ja, wenn der Eisenkern sehr groß gebaut ist.", "Auch ein großer Kern hilft nicht. Was fehlt bei Gleichspannung?")], hint: "Was braucht ein Transformator, damit an der Sekundärspule eine Spannung entsteht?", erklaerung: "Eine Batterie liefert Gleichspannung. Ohne wechselndes Magnetfeld entsteht an der Sekundärspule keine Spannung. Dafür braucht man zuerst einen Wechselrichter." },
  { frage: "Warum sind die Kabel zum Schweißen so dick?", richtig: "Durch sie fließt ein großer Strom.", falsch: [WG("Durch sie liegt eine sehr hohe Spannung an.", "Ein Schweißgerät arbeitet mit kleiner Spannung. Was ist dort groß?"), WG("So bleibt die Spannung auch ohne Strom gleich.", "Welche Größe erwärmt Kabel besonders stark?")], hint: "Ein Schweißgerät hat kleine Spannung und viel Leistung.", erklaerung: "Der Transformator im Schweißgerät senkt die Spannung und liefert einen sehr großen Strom. Dicke Kabel erwärmen sich dabei weniger." },
  { frage: "Ein Handy-Ladegerät liefert 5 V. Was steht auf der Netzseite?", richtig: "230 V Wechselspannung", falsch: [WG("5 V Gleichspannung aus der Steckdose", "Welche Spannung hat die Steckdose bei uns?"), WG("230 000 V Gleichspannung vom Kraftwerk", "Welche Spannung kommt in der Wohnung an?")], hint: "Was liefert die Steckdose?", erklaerung: "Das Ladegerät bekommt 230 V Wechselspannung und macht daraus 5 V Gleichspannung." },
  { frage: "Welches Gerät braucht eine viel höhere Spannung als 230 V?", richtig: "die Mikrowellenröhre", falsch: [WG("eine Türklingel mit Schalter", "Eine Klingel kommt mit wenigen Volt aus. Was braucht mehrere Tausend Volt?"), WG("ein Handy beim Aufladen", "Ein Handy braucht nur wenige Volt. Was braucht mehrere Tausend Volt?")], hint: "Wo entstehen Wellen, die Essen erwärmen?", erklaerung: "Die Mikrowellenröhre arbeitet mit mehreren Tausend Volt. Ein Transformator erhöht die Netzspannung." },
  { frage: "Ein Ladegerät liegt dauerhaft ungenutzt in der Steckdose. Was ist ratsam?", richtig: "es ausstecken", falsch: [WG("es mit einem Tuch warm halten", "Das Gerät nimmt auch ohne Handy etwas Energie auf. Ist Wärmestau gut?"), WG("ein zweites Ladegerät dazustecken", "Zwei leere Ladegeräte nehmen zusammen mehr oder weniger Energie auf?")], hint: "Fließt auch ohne Handy Strom in der Primärspule?", erklaerung: "Auch ohne Handy fließt in der Primärspule ein kleiner Strom. Wer das Ladegerät aussteckt, spart Energie." },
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
    gesucht: ["P_V", "Leistung der Erwärmung", "W", { units: ["W", "kW", "MW"] }], formel: fPV(), antwort: "Die Leitung erwärmt sich mit {wert}.", antwortsatz: false,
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
      schritt("Wie groß ist die Stromstärke in der Leitung?", [zahlFeld(i, "A", { label: "$I =$", relTolerance: 0.01, fehler: [{ wert: r3(pMW / ukV), frage: "Hast du MW und kV in W und V umgerechnet?" }] })], "Wandle Leistung und Spannung in Watt und Volt um, dann teile.", `$I = \\frac{${Z(pMW * 1e6)}\\,\\mathsf{W}}{${Z(ukV * 1000)}\\,\\mathsf{V}} = ${Z(i)}\\,\\mathsf{A}$`),
      schritt("Mit welcher Leistung erwärmt sich die Leitung?", [zahlFeld(pv, "W", { label: "$P_V =$", relTolerance: 0.02, units: ["W", "kW", "MW"], fehler: [{ wert: r3(r * i), frage: "P_V = R · I². Hast du das Quadrat vergessen?" }] })], "Die Erwärmung hängt vom Widerstand und vom Quadrat der Stromstärke ab.", `$P_V = ${r}\\,\\Omega \\cdot (${Z(i)}\\,\\mathsf{A})^2 \\approx ${Z(pv)}\\,\\mathsf{W}$`),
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
  const teil = k === 2 ? "die Hälfte" : k === 3 ? "ein Drittel" : k === 4 ? "ein Viertel" : k === 5 ? "ein Fünftel" : "ein Zehntel";
  return {
    intro: [T(`Bei einer Fernleitung erwärmt sich die Leitung mit ${pv} kW. Die übertragene Leistung bleibt gleich, aber die Spannung wird ${kWort}.`)],
    steps: [
      schritt("Wie ändert sich die Stromstärke?", [wahl(rng, `Sie sinkt auf ${teil}.`, [
        WG(`Sie wird ${k}-mal so groß wie vorher.`, "Bei gleicher Leistung gilt $P = U \\cdot I$. Wenn $U$ größer wird, was muss dann mit $I$ geschehen?"),
        WG("Sie bleibt genauso groß wie vorher.", "$P = U \\cdot I$ bleibt gleich, $U$ ändert sich. Kann $I$ dann gleich bleiben?"),
      ])], "Die Leistung $P = U \\cdot I$ bleibt gleich.", `$P = U \\cdot I$ bleibt gleich. Wird $U$ ${kWort}, sinkt $I$ auf ${teil}.`),
      schritt("Mit welcher Leistung erwärmt sich die Leitung jetzt?", [wahl(rng, o(neu), [
        WG(o(pv / k), "Die Erwärmung hängt von $I^2$ ab. Hast du den Faktor quadriert?"),
        WG(o(pv * k * k), "Bei kleinerem Strom wird die Leitung weniger warm, nicht wärmer."),
        WG(o(pv), "Der Strom ändert sich. Bleibt dann die Erwärmung gleich?"),
      ])], `Wenn $I$ auf ${teil} sinkt, worauf sinkt dann $I^2$?`, `$I$ sinkt auf ${teil}, also $I^2$ auf den ${k * k}. Teil: ${pv} kW : ${k * k} = ${o(neu)}.`),
    ],
    context: `hv 3 ${k} ${pv}`,
  };
};
const LUECKE_POOL: Frage[] = [
  { frage: "Ergänze: „Bei gleicher Leistung bedeutet eine höhere Spannung einen … Strom.“", richtig: "kleineren", falsch: [WG("größeren", "$P = U \\cdot I$ bleibt gleich. Wenn $U$ größer wird, was geschieht mit $I$?"), WG("gleich großen", "$P = U \\cdot I$ bleibt gleich, $U$ ändert sich. Kann $I$ dann gleich bleiben?")], hint: "Die Leistung $P = U \\cdot I$ bleibt gleich.", erklaerung: "Bei gleicher Leistung bedeutet eine höhere Spannung einen kleineren Strom." },
  { frage: "Ergänze: „Ein kleinerer Strom erwärmt die Leitung …“", richtig: "weniger", falsch: [WG("deutlich stärker", "Die Erwärmung ist $P_V = R \\cdot I^2$. Was passiert, wenn $I$ kleiner wird?"), WG("genauso stark", "Die Erwärmung hängt von $I$ ab. Bleibt sie gleich, wenn $I$ kleiner wird?")], hint: "Die Erwärmung hängt vom Strom ab.", erklaerung: "Ein kleinerer Strom erwärmt die Leitung weniger." },
  { frage: "Ergänze: „Halbiert sich der Strom, sinkt die Erwärmung der Leitung auf …“", richtig: "ein Viertel", falsch: [WG("die Hälfte", "Die Erwärmung hängt von $I^2$ ab. Was ist $(\\frac{1}{2})^2$?"), WG("ein Achtel davon", "Die Erwärmung hängt von $I^2$ ab, nicht von $I^3$. Was ist $(\\frac{1}{2})^2$?")], hint: "Die Erwärmung hängt vom Quadrat des Stroms ab.", erklaerung: "Halber Strom ergibt $(\\frac{1}{2})^2 = \\frac{1}{4}$ der Erwärmung." },
  { frage: "Ergänze: „Fernleitungen über weite Strecken arbeiten mit bis zu … Volt.“", richtig: "380 000", falsch: [WG("110 000", "110 000 V nutzt man zum Verteilen in einer Region. Welche Spannung haben die Fernleitungen?"), WG("12 000", "12 000 V liegen im Mittelspannungsnetz. Ist das schon die Spannung der Fernleitungen?")], hint: "Je höher die Spannung, desto kleiner der Strom.", erklaerung: "Fernleitungen arbeiten mit bis zu 380 000 V. So bleibt der Strom klein und die Erwärmung gering." },
  { frage: "Ergänze: „Ein dickeres Kupferseil hat einen … Widerstand als ein dünneres.“", richtig: "kleineren", falsch: [WG("größeren", "Ein dickes Seil hat mehr Platz für die Elektronen. Wird der Widerstand dann größer?"), WG("genau gleich großen", "Der Querschnitt ändert sich. Bleibt der Widerstand dann gleich?")], hint: "Mehr Querschnitt bedeutet mehr Platz für die Elektronen.", erklaerung: "Ein dickeres Seil hat einen kleineren Widerstand. Dicke Seile sind aber schwer und teuer, deshalb setzt man auf hohe Spannung." },
  { frage: "Ergänze: „Vor der Steckdose wird die Spannung mit Transformatoren wieder …“", richtig: "gesenkt", falsch: [WG("stark erhöht", "380 000 V im Haus wären lebensgefährlich. Was muss vorher geschehen?"), WG("gleichgerichtet", "Im Haus kommt Wechselspannung an. Was muss mit der Höhe der Spannung geschehen?")], hint: "An der Steckdose liegen 230 V.", erklaerung: "Für die Haushalte wird die Spannung in mehreren Stufen auf 230 V gesenkt." },
  { frage: "Ergänze: „Würde man 1 MW mit 230 V übertragen, flösse ein Strom von etwa … A.“", richtig: "4 300", falsch: [WG("4,35", "Teile die Leistung in Watt durch die Spannung in Volt. Rechne noch einmal."), WG("230 000", "Hast du die Leistung durch die Spannung geteilt?")], hint: "Strom ist Leistung geteilt durch Spannung.", erklaerung: "$I = \\frac{1\\,000\\,000\\,\\mathsf{W}}{230\\,\\mathsf{V}} \\approx 4\\,300\\,\\mathsf{A}$. Ein solcher Strom würde die Leitung stark erwärmen." },
  { frage: "Ergänze: „Verdoppelt man die Spannung bei gleicher Leistung, so fließt … Strom.“", richtig: "halb so viel", falsch: [WG("doppelt so viel", "$P = U \\cdot I$ bleibt gleich. Können dann beide Größen wachsen?"), WG("genauso viel", "$U$ ändert sich. Kann das Produkt $U \\cdot I$ dann mit gleichem $I$ gleich bleiben?")], hint: "Die Leistung $P = U \\cdot I$ bleibt gleich.", erklaerung: "Doppelte Spannung bedeutet bei gleicher Leistung den halben Strom." },
  { frage: "Ergänze: „Eine Leitung, durch die Strom fließt, gibt thermische Energie an die … ab.“", richtig: "Umgebung", falsch: [WG("Steckdose", "Die Steckdose liegt am Ende des Weges. Wohin geht die Wärme eines warmen Seils?"), WG("Primärspule", "Die Primärspule gehört zum Transformator. Was liegt rund um das Seil?")], hint: "Was liegt rund um ein warmes Leitungsseil?", erklaerung: "Die Leitung erwärmt sich und gibt thermische Energie an die Luft ringsum ab." },
  { frage: "Ergänze: „Zum Erhöhen und Senken der Spannung im Netz dienen …“", richtig: "Transformatoren", falsch: [WG("Gleichrichter", "Ein Gleichrichter macht aus Wechselspannung Gleichspannung. Was ändert die Höhe der Spannung?"), WG("Generatoren", "Ein Generator wandelt Bewegungsenergie um. Was steht im Umspannwerk?")], hint: "Was steht in einem Umspannwerk?", erklaerung: "Transformatoren erhöhen die Spannung für den Transport und senken sie vor den Häusern." },
];
const begS1 = pool2(LUECKE_POOL);
const HV_NACH: Frage[] = [
  { frage: "Welcher Schritt der Begründung beruht auf $P = U \\cdot I$?", richtig: "Der Strom wird bei gleicher Leistung kleiner.", falsch: [WG("Die Leitung erwärmt sich dadurch viel weniger.", "Die Erwärmung der Leitung folgt aus $P_V = R \\cdot I^2$. Welcher Schritt verknüpft Spannung, Strom und Leistung?"), WG("Die Spannung wird am Kraftwerk hochtransformiert.", "Das Hochtransformieren macht der Transformator. Welcher Schritt verknüpft Spannung, Strom und Leistung?")], hint: "$P = U \\cdot I$ verknüpft Leistung, Spannung und Strom.", erklaerung: "Bei gleicher Leistung und größerer Spannung ist der Strom kleiner." },
  { frage: "Welcher Schritt der Begründung beruht auf $P_V = R \\cdot I^2$?", richtig: "Die Leitung erwärmt sich viel weniger.", falsch: [WG("Der Strom wird bei gleicher Leistung kleiner.", "Dieser Schritt folgt aus $P = U \\cdot I$. Welcher Schritt beschreibt die Erwärmung?"), WG("Am Ziel wird die Spannung wieder heruntertransformiert.", "Das macht ein Transformator am Ziel. Welcher Schritt beschreibt die Erwärmung?")], hint: "$P_V$ ist die Leistung, mit der sich die Leitung erwärmt.", erklaerung: "Ein kleinerer Strom erwärmt die Leitung viel weniger." },
  { frage: "Warum wird die Spannung am Ziel wieder heruntertransformiert?", richtig: "Sonst wäre sie lebensgefährlich.", falsch: [WG("Damit die Fernleitung danach kälter wird.", "Die Leitung liegt vor dem Ziel. Wozu braucht man im Haus eine kleine Spannung?"), WG("Damit dabei noch mehr Energie entsteht.", "Ein Transformator erzeugt keine Energie. Wozu braucht man im Haus eine kleine Spannung?")], hint: "Welche Spannung haben die Steckdosen?", erklaerung: "Geräte im Haushalt sind für 230 V gebaut. Hunderttausende Volt wären lebensgefährlich." },
  { frage: "Was würde passieren, wenn man die Spannung nicht hochtransformiert?", richtig: "Die Leitungen würden sehr heiß.", falsch: [WG("Es käme viel mehr Energie beim Kunden an.", "Bei kleiner Spannung ist der Strom groß. Was bedeutet das für die Erwärmung?"), WG("Es würde in der Leitung gar kein Strom fließen.", "Auch bei kleiner Spannung fließt Strom. Wie groß wäre er bei gleicher Leistung?")], hint: "Kleine Spannung bei gleicher Leistung heißt großer Strom.", erklaerung: "Bei kleiner Spannung wäre der Strom sehr groß. Die Leitungen würden sich stark erwärmen, und am Ziel käme viel weniger an." },
  { frage: "Bei welchem Schritt arbeitet ein Transformator?", richtig: "beim Erhöhen der Spannung", falsch: [WG("beim Erwärmen der langen Leitung", "Das Erwärmen geschieht in den Seilen. Wo wird die Spannung geändert?"), WG("beim Senken der Erwärmung der Leitung", "Weniger Erwärmung ist eine Folge. Welches Gerät ändert die Spannung?")], hint: "Was ändert ein Transformator?", erklaerung: "Der Transformator erhöht die Spannung am Kraftwerk und senkt sie am Ziel." },
  { frage: "Warum hat die höhere Spannung so große Wirkung auf die Erwärmung?", richtig: "Der Strom geht im Quadrat ein.", falsch: [WG("Die Seile werden bei hoher Spannung dicker.", "Die Seile bleiben gleich. Wie hängt die Erwärmung vom Strom ab?"), WG("Die Spannung kühlt die Leitung von außen.", "Eine Spannung kühlt nicht. Wie hängt die Erwärmung vom Strom ab?")], hint: "Wie hängt $P_V$ vom Strom ab?", erklaerung: "Die Erwärmung wächst mit $I^2$. Halber Strom ergibt nur ein Viertel der Erwärmung." },
  { frage: "Wovon hängt die Erwärmung der Leitung außer vom Strom noch ab?", richtig: "vom Widerstand der Leitung", falsch: [WG("von der Farbe der Masten am Weg", "Welche Eigenschaft der Seile spielt in $P_V = R \\cdot I^2$ mit?"), WG("von der Frequenz des Kraftwerks", "In der Formel stehen Strom und eine Eigenschaft der Seile.")], hint: "Was steht neben $I^2$ in der Formel?", erklaerung: "$P_V = R \\cdot I^2$: Neben dem Strom zählt der Widerstand der Leitung." },
  { frage: "Was bleibt beim Hochtransformieren (ideal) gleich?", richtig: "die übertragene Leistung", falsch: [WG("die Stromstärke in der Leitung", "Genau die soll kleiner werden. Was bleibt?"), WG("die Spannung an beiden Spulen", "Ein Transformator ändert die Spannung. Was bleibt gleich?")], hint: "Ein idealer Transformator erzeugt und verschluckt keine Energie.", erklaerung: "Beim idealen Transformator ist die abgegebene Leistung so groß wie die aufgenommene." },
];
const HV_KETTE = ["Die Spannung wird am Kraftwerk hochtransformiert.", "Bei gleicher Leistung ist der Strom in der Leitung kleiner.", "Die Leitung erwärmt sich viel weniger.", "Am Ende der Leitung kommt mehr Energie an.", "Am Ziel wird die Spannung wieder heruntertransformiert.", "Im Haus stehen 230 V zur Verfügung."];
const begS2 = kette(HV_KETTE, "Elektrische Energie wird mit Hochspannung übertragen.", "vom Kraftwerk zum Haus", "Was wird zuerst geändert, und was folgt daraus Schritt für Schritt?", "Hohe Spannung bedeutet kleinen Strom, kleiner Strom bedeutet wenig Erwärmung der Leitung.", "beg 2", 4, HV_NACH);
const ABWAEG_POOL: Frage[] = [
  { frage: "Warum werden Höchstspannungsleitungen meist als Freileitung gebaut statt als Erdkabel?", richtig: "Freileitungen sind viel billiger.", falsch: [WG("Freileitungen erwärmen sich dabei gar nicht.", "Auch Freileitungen haben einen Widerstand. Was spricht wirklich für sie?"), WG("Erdkabel können keine Wechselspannung führen.", "Erdkabel übertragen sehr wohl Wechselspannung. Was ist ihr Nachteil?")], hint: "Was kostet es, ein Kabel tief in die Erde zu legen?", erklaerung: "Freileitungen sind viel billiger als Erdkabel, die isoliert und in Gräben verlegt werden müssen." },
  { frage: "Was spricht am stärksten für Erdkabel?", richtig: "Das Landschaftsbild bleibt fast gleich.", falsch: [WG("Sie sind deutlich billiger als Freileitungen.", "Ein Erdkabel braucht dicke Isolierung und Bauarbeiten. Ist es dann billiger?"), WG("Sie brauchen auf der Strecke keine Transformatoren.", "Auch Erdkabel arbeiten mit Hochspannung. Was ist ihr Vorteil?")], hint: "Was sieht man von einem Erdkabel?", erklaerung: "Erdkabel liegen unter der Erde. Man sieht keine Masten, und Vögel sind nicht gefährdet." },
  { frage: "Warum darf man unter einer Hochspannungsleitung keine Drachen steigen lassen?", richtig: "Ein Funke kann über die Schnur springen.", falsch: [WG("Die Leitung zieht den Drachen magnetisch an.", "Ein Drachen ist nicht magnetisch. Was kann bei Hunderttausenden Volt passieren?"), WG("Es ist zwar verboten, aber völlig ungefährlich.", "Bei 380 000 V kann Strom auch ohne Berührung überspringen. Ist das ungefährlich?")], hint: "Bei sehr hohen Spannungen kann Strom ohne Berührung überspringen.", erklaerung: "Bei sehr hoher Spannung kann ein Funke über mehrere Meter springen, besonders über eine feuchte Schnur. Das ist lebensgefährlich." },
  { frage: "Warum nimmt man nicht einfach noch viel höhere Spannungen, etwa 5 000 000 V?", richtig: "Isolierung und Abstände werden zu teuer.", falsch: [WG("Dann würde der Strom in der Leitung sehr groß.", "Bei höherer Spannung wird der Strom kleiner. Was spricht dann dagegen?"), WG("Transformatoren können das grundsätzlich nicht.", "Grundsätzlich ginge es. Was wird bei sehr hohen Spannungen schwierig?")], hint: "Was braucht man, damit bei hoher Spannung kein Funke überspringt?", erklaerung: "Je höher die Spannung, desto größer müssen Isolatoren und Abstände sein. Irgendwann wird das zu teuer." },
  { frage: "Finn sagt: „Mit Hochspannung kommt mehr Energie beim Kunden an, weil mehr erzeugt wird.“ Was stimmt?", richtig: "Die Leitung wird nur weniger warm.", falsch: [WG("Finn hat recht, Hochspannung erzeugt mehr Energie.", "Die Spannung ändert nicht, wie viel das Kraftwerk erzeugt. Was ändert sie?"), WG("Mit Hochspannung kommt sogar weniger Energie an.", "Bei Hochspannung erwärmt sich die Leitung weniger. Kommt dann weniger an?")], hint: "Ändert die Spannung, wie viel Energie das Kraftwerk erzeugt?", erklaerung: "Das Kraftwerk erzeugt gleich viel. Mit Hochspannung fließt weniger Strom, die Leitung erwärmt sich weniger, und mehr Energie kommt an." },
  { frage: "Warum sind die Seile einer Hochspannungsleitung weit voneinander entfernt?", richtig: "Damit kein Funke dazwischen springt.", falsch: [WG("Damit sich die Seile nicht gegenseitig kühlen.", "Abkühlen wäre sogar gut. Was soll der Abstand verhindern?"), WG("Damit große Vögel dazwischen fliegen können.", "Das ist nicht der Grund. Was passiert bei sehr hoher Spannung zwischen zwei Seilen?")], hint: "Zwischen den Seilen liegt eine sehr hohe Spannung.", erklaerung: "Zwischen den Seilen liegen Hunderttausende Volt. Ohne großen Abstand könnte ein Funke überspringen." },
  { frage: "Eine Leitung wird dicker gebaut, die Spannung bleibt gleich. Was ist der Nachteil?", richtig: "Seile und Masten werden teurer.", falsch: [WG("Der Widerstand der Leitung wird dadurch größer.", "Mehr Querschnitt bedeutet mehr Platz für Elektronen. Wird der Widerstand größer?"), WG("Die Leitung erwärmt sich dadurch viel stärker.", "Bei kleinerem Widerstand und gleichem Strom: mehr oder weniger Erwärmung?")], hint: "Was kostet mehr Kupfer und mehr Gewicht?", erklaerung: "Ein dickeres Seil erwärmt sich weniger, ist aber schwerer und teurer. Deshalb setzt man lieber auf hohe Spannung." },
  { frage: "Ein Ort liegt 300 km vom Kraftwerk entfernt. Warum lohnt sich hier besonders Hochspannung?", richtig: "Lange Leitungen haben viel Widerstand.", falsch: [WG("Lange Leitungen haben weniger Widerstand.", "Je länger der Draht, desto größer oder kleiner ist sein Widerstand?"), WG("Kurze Leitungen erwärmen sich sonst stärker.", "Die Frage geht um eine lange Strecke. Was ist an ihr besonders?")], hint: "Wie ändert sich der Widerstand mit der Länge?", erklaerung: "Je länger die Leitung, desto größer ihr Widerstand. Ein kleiner Strom hält die Erwärmung trotzdem gering." },
  { frage: "Ein Windpark liefert Energie über eine sehr lange Leitung. Was spricht für ein Umspannwerk am Anfang?", richtig: "Hohe Spannung hält den Strom klein.", falsch: [WG("Hohe Spannung erzeugt zusätzliche Energie.", "Ein Transformator erzeugt keine Energie. Was ändert er?"), WG("Hohe Spannung macht die Seile ungefährlich.", "Hohe Spannung ist besonders gefährlich. Was bewirkt sie beim Strom?")], hint: "Was geschieht bei gleicher Leistung mit dem Strom?", erklaerung: "Mit hoher Spannung fließt ein kleinerer Strom. Die lange Leitung erwärmt sich dann weniger." },
  { frage: "Ein Sturm reißt ein Seil einer Freileitung ab, es liegt am Boden. Wie verhältst du dich?", richtig: "Abstand halten und Hilfe holen", falsch: [WG("das Seil mit einem Stock zur Seite schieben", "Kann der Strom auch über Gegenstände und den Boden fließen?"), WG("ganz nah herangehen und nachsehen, ob es funkt", "Ist ein Seil mit hoher Spannung ungefährlich, wenn es nicht funkt?")], hint: "Ein solches Seil kann noch unter Spannung stehen.", erklaerung: "Ein abgerissenes Seil kann unter Spannung stehen. Halte Abstand und ruf den Notruf." },
];
const begS3 = pool2(ABWAEG_POOL);
const EBENEN = ["Generator im Kraftwerk: etwa 20 kV", "Umspannwerk: auf 380 kV hochtransformieren", "Höchstspannungsnetz: Transport über weite Strecken", "Umspannwerk: auf 110 kV heruntertransformieren", "Umspannwerk: von 110 kV auf 20 kV heruntertransformieren", "Mittelspannungsnetz: 10 bis 20 kV", "Ortsnetzstation: auf 400 V und 230 V", "Steckdose im Haushalt: 230 V"];
const netzS1 = kette(EBENEN, "Elektrische Energie gelangt vom Kraftwerk in ein Haus.", "vom Kraftwerk zur Steckdose", "Wo wird die Spannung hochtransformiert, wo wieder gesenkt?", "Die Spannung wird nach dem Kraftwerk stark erhöht und dann in mehreren Stufen bis auf 230 V gesenkt.", "netz 1", 5);
const NETZ_AUFGABEN = [
  { links: "Höchstspannung 380 kV", rechts: "Transport über Hunderte Kilometer" }, { links: "Hochspannung 110 kV", rechts: "Verteilung an Städte und große Fabriken" },
  { links: "Mittelspannung 20 kV", rechts: "Versorgung von Stadtteilen und Dörfern" }, { links: "Niederspannung 230 V", rechts: "Steckdosen in Wohnungen" },
  { links: "Umspannwerk", rechts: "verbindet zwei Spannungsebenen mit Transformatoren" }, { links: "Ortsnetzstation", rechts: "kleiner Transformator für eine Straße" },
  { links: "Generator im Kraftwerk", rechts: "wandelt Bewegungsenergie in elektrische Energie um" }, { links: "Hausanschlusskasten", rechts: "Übergabe vom Netz in die Leitungen des Hauses" },
];
const netzS2 = paarAufgabe(NETZ_AUFGABEN, "Ordne jeder Ebene oder Station ihre Aufgabe zu.", "Je weiter die Strecke, desto höher die Spannung.", "Je weiter die Energie transportiert wird, desto höher ist die Spannung.", "netz 2");
const NETZ_POOL: Frage[] = [
  { frage: "Zwei Leitungen aus gleichem Seil und gleicher Länge übertragen dieselbe Leistung. Eine hat 20 000 V, eine 400 V. Wo wird mehr thermisch abgegeben?", richtig: "in der Leitung mit 400 V", falsch: [WG("in der Leitung mit 20 000 V", "Bei gleicher Leistung: Wo fließt der größere Strom?"), WG("in beiden Leitungen gleich viel", "Die Spannungen sind verschieden. Ist dann der Strom gleich?")], hint: "Wo fließt bei gleicher Leistung der größere Strom?", erklaerung: "Mit 400 V ist der Strom 50-mal so groß wie mit 20 000 V. Die Erwärmung wächst mit dem Quadrat des Stroms." },
  { frage: "Warum speist ein großes Kraftwerk nicht direkt mit 230 V ins Netz ein?", richtig: "Der Strom wäre viel zu groß.", falsch: [WG("Die Haushalte hätten dann gar keine Spannung.", "Die Haushalte brauchen 230 V. Was ist das Problem auf dem weiten Weg?"), WG("Der Generator kann keine 230 V erzeugen.", "Ein Generator könnte das. Was geschieht mit dem Strom bei großer Leistung?")], hint: "Strom ist Leistung geteilt durch Spannung.", erklaerung: "Bei 230 V müssten riesige Ströme fließen. Die Leitungen würden sich extrem erwärmen." },
  { frage: "Was ist das letzte Umspannen, bevor die Energie im Haus ankommt?", richtig: "in der Ortsnetzstation", falsch: [WG("im Umspannwerk am Kraftwerk", "Dort wird hochtransformiert. Was kommt am Ende des Weges?"), WG("in der Höchstspannungsleitung", "Sie führt über weite Strecken. Was steht direkt in deiner Straße?")], hint: "Was steht als kleines Häuschen in deiner Straße?", erklaerung: "Die Ortsnetzstation senkt die Mittelspannung auf 400 V und 230 V." },
  { frage: "Ein Windpark auf dem Meer ist 100 km von der Küste entfernt. Wozu dient sein Umspannwerk auf See?", richtig: "Es erhöht die Spannung für den Weg.", falsch: [WG("Es senkt die Spannung, weil sie zu hoch ist.", "Windräder liefern nur wenige Kilovolt. Wofür reicht das nicht?"), WG("Es macht aus Seewasser Kühlung für Seile.", "Es geht um den Transport. Was braucht man für weite Strecken?")], hint: "Wie weit ist der Weg an Land?", erklaerung: "Die Windräder liefern einige Kilovolt. Für den langen Weg wird die Spannung erhöht, damit der Strom klein bleibt." },
  { frage: "Was geschieht mit der Frequenz von 50 Hz auf dem Weg durch das Netz?", richtig: "Sie bleibt überall gleich.", falsch: [WG("Sie steigt bei jedem Hochtransformieren.", "Ein Transformator ändert die Spannung. Ändert er auch die Frequenz?"), WG("Sie sinkt langsam auf dem Weg zum Haus.", "Die Frequenz kommt vom Generator. Ändert ein Transformator sie?")], hint: "Was ändert ein Transformator, was nicht?", erklaerung: "Transformatoren ändern nur die Spannung. Die Frequenz von 50 Hz bleibt im ganzen Netz gleich." },
  { frage: "Warum bekommt eine große Fabrik Energie oft mit 110 000 V statt mit 400 V?", richtig: "Sie braucht sehr viel Leistung.", falsch: [WG("Fabriken dürfen keinen Transformator haben.", "Die Fabrik senkt die Spannung selbst. Warum kommt sie hoch an?"), WG("Hohe Spannung ist in Fabriken ungefährlich.", "Hohe Spannung ist gefährlich. Was braucht eine große Fabrik viel?")], hint: "Bei viel Leistung: Wie groß wäre der Strom bei 400 V?", erklaerung: "Bei sehr großer Leistung wäre der Strom bei 400 V riesig. Mit 110 000 V bleibt er klein." },
  { frage: "Das Netz hat mehrere Spannungsebenen. Wozu?", richtig: "Jede Strecke bekommt die passende Spannung.", falsch: [WG("Damit das Kraftwerk mehr Energie erzeugen muss.", "Spannungsebenen erzeugen keine Energie. Was wird angepasst?"), WG("Damit die Haushalte 380 000 V bekommen.", "Wäre das im Haus sicher? Wofür ist jede Ebene da?")], hint: "Weite Strecken und eine Steckdose brauchen verschiedene Spannungen.", erklaerung: "Weite Strecken brauchen sehr hohe Spannung, Häuser eine kleine. Deshalb wird in Stufen umgespannt." },
  { frage: "Wie verändert sich die Spannung auf dem Weg von der Fernleitung bis zur Steckdose?", richtig: "Sie wird in Stufen gesenkt.", falsch: [WG("Sie wird an jeder Station weiter erhöht.", "An der Steckdose liegen 230 V, in der Fernleitung viel mehr. Was folgt?"), WG("Sie bleibt bis ins Haus bei 380 000 V.", "Wäre das im Haus sicher? Welche Spannung hat die Steckdose?")], hint: "Vergleiche die Spannung der Fernleitung mit der der Steckdose.", erklaerung: "Von 380 000 V wird in mehreren Stufen auf 230 V gesenkt." },
  { frage: "Welche Energieart wird vom Kraftwerk zum Wasserkocher transportiert?", richtig: "elektrische Energie", falsch: [WG("thermische Energie durch warme Drähte", "Die Leitung soll gerade wenig warm werden. Was wird transportiert?"), WG("chemische Energie in den Leitungsdrähten", "In der Leitung reagiert nichts. Welche Energie fließt durch die Drähte?")], hint: "Was fließt durch die Leitungen?", erklaerung: "Durch das Netz wird elektrische Energie transportiert. Erst im Wasserkocher wird sie zu thermischer Energie." },
  { frage: "Was macht ein Umspannwerk?", richtig: "Es verbindet Netze verschiedener Spannung.", falsch: [WG("Es speichert die elektrische Energie über Nacht.", "Ein Transformator speichert nichts. Was ändert er?"), WG("Es erzeugt aus Wind zusätzliche Energie.", "Wo wird Energie aus Wind gewonnen? Was tut ein Umspannwerk?")], hint: "Welche Bauteile stecken in einem Umspannwerk?", erklaerung: "Im Umspannwerk verbinden Transformatoren zwei Spannungsebenen." },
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
