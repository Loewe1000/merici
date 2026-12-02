// Physik 7, Abschnitt 1.7: nahrung-kette (Energiekette für den Körper: Nahrung, Muskel, Bewegung, Umgebung) und nahrung-bedarf (Tagesbedarf einschätzen).
// Fachsprache: chemische Energie in der Nahrung, Muskel als Wandler, thermische Energie an die Umgebung (man schwitzt). Nie „Nahrungsenergie“, nie „verbraucht“.
import type { BlockDef, Content, EnergyForm, Level, Rng } from "../types";
import { NO_ENERGY } from "../physik/energie";
import { envChoice, flowElements } from "../flow";
import { step } from "../physik/formatkit";
import { arrowGap, chainOf, choiceOf, E, formOptions, G, pick, sample, shuffled, type Glied, type Kette, type Opt } from "./util-energie";
import { aufgabe, block, type Gen } from "./phy5-kit";
import { gj, zahlMath, zahlText } from "./phy7-joule-kit";
import { mitKarten } from "./phy7-joule-bild";
import { taetigkeitBild } from "./phy7-nahrung-bild";

type FlowNode = Extract<Content, { t: "flow" }>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// Szenen

const NAHRUNG = ["ein Brötchen", "einen Apfel", "eine Banane", "Nudeln", "ein Müsli", "ein Käsebrot", "Reis mit Gemüse", "einen Joghurt mit Haferflocken"];
const TUN1 = ["rennst du zum Bus", "spielst du Fußball", "fährst du mit dem Fahrrad nach Hause", "wirfst du einen Ball", "springst du Seil", "tanzt du", "schwimmst du eine Bahn", "läufst du eine Runde um den Sportplatz"];

const koerper = (sub: string): Glied => ({ name: "Körper", sub, picture: "", env: ["thermisch"] });
const fahrrad: Glied = { name: "Fahrrad", sub: "(fährt bergauf)", picture: "", env: ["thermisch"] };
const winde: Glied = { name: "Winde", sub: "(zieht den Eimer hoch)", picture: "", env: ["thermisch"] };

interface Szene2 { id: string; tun: string; arrows: EnergyForm[]; glieder: Glied[] }
const SZENEN2: Szene2[] = [
  { id: "bergauf", tun: "fährst du mit dem Fahrrad einen Berg hinauf", arrows: ["chemisch", "bewegung", "hoehe"], glieder: [G.muskel, fahrrad] },
  { id: "treppe", tun: "steigst du eine Treppe hinauf", arrows: ["chemisch", "bewegung", "hoehe"], glieder: [G.muskel, koerper("(steigt hinauf)")] },
  { id: "klettern", tun: "kletterst du an der Kletterwand nach oben", arrows: ["chemisch", "bewegung", "hoehe"], glieder: [G.muskel, koerper("(klettert hinauf)")] },
  { id: "pumpe", tun: "pumpst du mit einer Handpumpe Wasser in einen hoch stehenden Behälter", arrows: ["chemisch", "bewegung", "hoehe"], glieder: [G.muskel, G.pumpe] },
  { id: "winde", tun: "ziehst du mit einer Kurbel einen Eimer aus dem Brunnen", arrows: ["chemisch", "bewegung", "hoehe"], glieder: [G.muskel, winde] },
];
const SZENEN3: { id: string; k: Kette }[] = [
  ...SZENEN2.map((s) => ({ id: s.id, k: koerperKette(s.id, `Du isst etwas. Danach ${s.tun}.`, s.arrows, s.glieder) })),
  { id: "dynamo", k: koerperKette("dynamo", "Du isst etwas. Danach fährst du mit dem Fahrrad, und das Licht leuchtet.", ["chemisch", "bewegung", "elektrisch", "strahlung"], [G.muskel, G.dynamo, G.lampe]) },
  { id: "kurbel", k: koerperKette("kurbel", "Du isst etwas. Danach kurbelst du eine Taschenlampe mit Dynamo.", ["chemisch", "bewegung", "elektrisch", "strahlung"], [G.muskel, G.dynamo, G.led]) },
  { id: "kurbelherd", k: koerperKette("kurbelherd", "Du isst etwas. Danach kurbelst du einen Handgenerator, der eine kleine Herdplatte heizt.", ["chemisch", "bewegung", "elektrisch", "thermisch"], [G.muskel, G.generator, G.herdplatte]) },
];
function koerperKette(id: string, text: string, arrows: EnergyForm[], glieder: Glied[]): Kette { return { id, text, ctx: id, arrows, glieder }; }

// ---------------------------------------------------------------------------
// Stufe 1: Pfeile beschriften (Nahrung, Muskel, Bewegung)

function kette1(rng: Rng): Gen {
  const speise = pick(rng, NAHRUNG), tun = pick(rng, TUN1);
  const k = koerperKette("rennen", `Du isst ${speise}. Danach ${tun}.`, ["chemisch", "bewegung"], [G.muskel]);
  const chain = chainOf(k);
  chain[0] = arrowGap(k, 0, formOptions(rng, "chemisch", 4, ["bewegung", "thermisch", "elektrisch"]), rng);
  chain[2] = arrowGap(k, 1, formOptions(rng, "bewegung", 4, ["chemisch", "thermisch", "hoehe"]), rng);
  const flow: FlowNode = { t: "flow", animate: "solved", chain };
  const s = step("Welche Energie fließt in den Muskel, welche kommt heraus? Wähle bei beiden Pfeilen die Energieart.", [flow],
    "Was steckt in der Nahrung, bevor du isst? Was erkennst du daran, dass du dich bewegst?",
    "In der Nahrung steckt chemische Energie. Der Muskel wandelt sie in Bewegungsenergie um. Nebenbei geht thermische Energie an die Umgebung: Du wirst warm.");
  return aufgabe(k.text, [s], `kette 1 ${speise} ${tun}`);
}

// ---------------------------------------------------------------------------
// Stufe 2: Kette mit Umgebung

const ENV_OPTIONEN: EnergyForm[] = ["thermisch", "elektrisch", "strahlung"];
function muskelEnv() {
  return envChoice(["thermisch"], ENV_OPTIONEN, [
    { option: "elektrisch", tag: "elektrisch statt thermisch", code: "nahrung.muskel-elektrisch", message: "Ein Muskel hängt an keinem Kabel. Er wird warm und man schwitzt: Welche Energie ist das?" },
    { option: "strahlung", tag: "Muskel leuchtet nicht", code: "nahrung.muskel-strahlung", message: "Ein Muskel leuchtet nicht. Woran merkst du, dass dein Körper beim Sport etwas an die Umgebung abgibt?" },
    { option: NO_ENERGY, tag: "Umgebung vergessen", code: "nahrung.umgebung-vergessen", message: "Ein Muskel gibt nebenbei etwas an die Umgebung ab. Du wirst beim Sport warm." },
  ]);
}

/** Muskel als Energieflussbild: Bänder antippen, dann die fehlende Zahl (die Anteile sind glatte Richtwerte: ein Viertel wird Bewegung) */
function kette2Sankey(rng: Rng): Gen {
  const speise = pick(rng, NAHRUNG), tun = pick(rng, TUN1);
  const eingang = pick(rng, [100, 200, 400, 800]);
  const bewegung = eingang / 4, umgebung = eingang - bewegung;
  const bild = (verdeckt: 0 | 1 | null) => ({
    eingang: { name: cap(E("chemisch")), art: "chemisch" as const }, werte: true, einheit: "J" as const, titel: "Muskel",
    baender: [
      { name: cap(E("bewegung")), wert: bewegung, art: "bewegung" as const, ...(verdeckt === 0 ? { verdeckt: true } : {}) },
      { name: "An die Umgebung", wert: umgebung, art: "thermisch" as const, umgebung: true, ...(verdeckt === 1 ? { verdeckt: true } : {}) },
    ],
  });
  const tippen = rng() < 0.5;
  const s1 = step("Tippe das Band an, das zeigt: Diese Energie geht nebenbei an die Umgebung.", [{ t: "sankey", draw: { gap: "sankey", modus: "waehlen", ziel: "umgebung", bild: bild(null) } }],
    "Der Muskel macht nur einen Teil der Energie aus der Nahrung zu Bewegung. Was passiert mit dem Rest? Du wirst beim Sport warm.",
    `Das Band „An die Umgebung“ zeigt die thermische Energie, die der Muskel nebenbei abgibt: ${gj(umgebung)}.`);
  const hidden = rng() < 0.5 ? 1 : 0;
  const s2 = step(hidden === 1 ? "Wie viel Energie geht an die Umgebung? Schreib die Zahl in das Feld am Band." : "Wie viel Bewegungsenergie entsteht? Schreib die Zahl in das Feld am Band.", [{ t: "sankey", draw: { gap: "sankey", modus: "zahl", bild: bild(hidden) } }],
    "Alle Bänder zusammen sind so viel wie die Energie, die in den Muskel hineinfließt.",
    hidden === 1 ? `${gj(eingang)} − ${gj(bewegung)} = ${gj(umgebung)}.` : `${gj(eingang)} − ${gj(umgebung)} = ${gj(bewegung)}.`);
  return aufgabe(`Du isst ${speise}. Danach ${tun}. In deine Muskeln fließen ${gj(eingang)} chemische Energie aus der Nahrung.`, [tippen ? s1 : s2], `kette 2 sankey ${eingang}`);
}

function kette2(rng: Rng): Gen {
  if (rng() < 0.4) return kette2Sankey(rng);
  const sz = pick(rng, SZENEN2);
  const speise = pick(rng, NAHRUNG);
  const k = koerperKette(sz.id, `Du isst ${speise}. Danach ${sz.tun}.`, sz.arrows, sz.glieder);
  const chain = chainOf(k);
  const vor: EnergyForm[][] = [["bewegung", "thermisch", "elektrisch"], ["chemisch", "thermisch", "hoehe"], ["bewegung", "chemisch", "thermisch"]];
  k.arrows.forEach((a, i) => { chain[2 * i] = arrowGap(k, i, formOptions(rng, a as EnergyForm, 4, vor[i]!), rng); });
  (chain[1] as { env: unknown }).env = muskelEnv();
  const flow: FlowNode = { t: "flow", animate: "solved", chain };
  const s = step("Ergänze die Pfeile und die gestrichelten Pfeile an den Umgebungen: Wähle jeweils die Energieart.", [flow],
    "Folge der Energie von der Nahrung bis zum Ziel. Die gestrichelten Pfeile zeigen, was nebenbei an die Umgebung geht: Was wird bei Sport warm?",
    `In der Nahrung steckt ${E("chemisch")}. Der Muskel macht daraus ${E("bewegung")}. ${cap(E("hoehe"))} entsteht erst im letzten Schritt. Der Muskel gibt nebenbei ${E("thermisch")} an die Umgebung ab.`);
  return aufgabe(k.text, [s], `kette 2 ${sz.id} ${speise}`);
}

// ---------------------------------------------------------------------------
// Stufe 3: Fehler suchen, dann berichtigen

type ErrKind = "arrow" | "env" | "envMinus";
const FALSCHE_ART: Record<number, EnergyForm[]> = { 0: ["bewegung", "thermisch", "elektrisch"], 1: ["chemisch", "thermisch", "elektrisch"], 2: ["thermisch", "bewegung", "chemisch"], 3: ["thermisch", "chemisch", "bewegung"] };

function kette3(rng: Rng): Gen {
  const sz = pick(rng, SZENEN3);
  const k = sz.k;
  const wrong = chainOf(k), fix = chainOf(k);
  const ids: string[] = [], kinds: Record<string, ErrKind> = {};
  const arten: ErrKind[] = shuffled(rng, rng() < 0.5 ? ["env", "arrow"] : ["arrow", "arrow", "envMinus"]).slice(0, 2) as ErrKind[];
  const benutzt = new Set<number>();
  for (const art of arten) {
    if (art === "arrow") {
      const kandidaten = k.arrows.map((_, i) => i).filter((i) => !benutzt.has(i));
      const i = pick(rng, kandidaten);
      benutzt.add(i);
      const richtig = k.arrows[i] as EnergyForm;
      const falsch = pick(rng, (FALSCHE_ART[i] ?? FALSCHE_ART[3]!).filter((f) => f !== richtig));
      wrong[2 * i] = falsch;
      fix[2 * i] = arrowGap(k, i, formOptions(rng, richtig, 4, [falsch, ...(FALSCHE_ART[i] ?? [])]), rng);
      ids.push(String(2 * i)); kinds[String(2 * i)] = "arrow";
    } else {
      const j = 0; // der Muskel steht immer vorn
      const env = G.muskel.env ?? ["thermisch"];
      const fixEnv = envChoice(env as EnergyForm[], ENV_OPTIONEN, [
        { option: "elektrisch", tag: "elektrisch statt thermisch", code: "nahrung.muskel-elektrisch", message: "Ein Muskel hängt an keinem Kabel. Er wird warm und man schwitzt: Welche Energie ist das?" },
        { option: "strahlung", tag: "Muskel leuchtet nicht", code: "nahrung.muskel-strahlung", message: "Ein Muskel leuchtet nicht." },
        { option: NO_ENERGY, tag: "Umgebung vergessen", code: "nahrung.umgebung-vergessen", message: "Ein Muskel gibt nebenbei etwas an die Umgebung ab. Du wirst beim Sport warm." },
      ]);
      (fix[2 * j + 1] as { env: unknown }).env = fixEnv;
      if (art === "env") { (wrong[2 * j + 1] as { env: EnergyForm[] }).env = ["elektrisch"]; ids.push(`${2 * j + 1}.0`); kinds[`${2 * j + 1}.0`] = "env"; }
      else { delete (wrong[2 * j + 1] as { env?: unknown }).env; ids.push(String(2 * j + 1)); kinds[String(2 * j + 1)] = "envMinus"; }
    }
  }
  if (!ids.length) throw new Error("nahrung-kette: kein Fehler eingebaut");
  const finde: FlowNode = { t: "flow", animate: "never", chain: wrong, wrong: { answer: [...ids].sort(), mistakes: [] } };
  const elemente = flowElements(finde);
  finde.wrong!.mistakes = elemente.map((e) => (ids.includes(e.id)
    ? { id: e.id, message: kinds[e.id] === "arrow" ? "Prüfe jeden Pfeil: Passt die Energieart zu dem, was in das Gerät davor hineingeht und herauskommt?" : "Prüfe die gestrichelten Pfeile am Muskel: Was gibt ein Muskel nebenbei an die Umgebung ab?" }
    : { id: e.id, message: "Das stimmt schon, hier ist kein Fehler. Tippe es noch einmal an, dann ist es nicht mehr ausgewählt." }));
  const s1 = step("Hier stecken Fehler. Tippe alle falschen Pfeile und Kästchen an. Fehlt ein gestrichelter Pfeil, tippe das Kästchen an.", [finde],
    "Geh die Kette von links nach rechts durch: Was steckt in der Nahrung? Was macht der Muskel daraus? Was geht nebenbei an die Umgebung?",
    ids.map((id) => (kinds[id] === "arrow" ? `Der Pfeil an Stelle ${Number(id) / 2 + 1} zeigt die falsche Energieart.` : kinds[id] === "env" ? "Der Muskel gibt keine elektrische Energie an die Umgebung ab, sondern thermische Energie." : "Beim Muskel fehlt der gestrichelte Pfeil für die thermische Energie.")).join(" "));
  const s2 = step("Berichtige die Fehler: Wähle in jeder Lücke das Richtige.", [{ t: "flow", animate: "solved", chain: fix } as FlowNode],
    "Geh die Kette Kästchen für Kästchen durch: Was nimmt jedes Gerät auf, was gibt es ab? Woran merkst du beim Sport, was nebenbei an die Umgebung geht?",
    `Richtig ist die Kette: ${k.arrows.map((a) => E(a as EnergyForm)).join(" → ")}. Der Muskel gibt thermische Energie an die Umgebung ab.`);
  return aufgabe(k.text, [s1, s2], `kette 3 ${sz.id}`);
}

export const nahrungKette: BlockDef = block("nahrung-kette", (level, rng) => (level === 1 ? kette1(rng) : level === 2 ? kette2(rng) : kette3(rng)));

// ---------------------------------------------------------------------------
// nahrung-bedarf

interface Taetigkeit { id: string; name: string; /** Energiebedarf eines Kindes (12 Jahre, etwa 45 kg) in kJ je Stunde, gerundete Richtgröße */ kj: number }
const TAETIGKEITEN: Taetigkeit[] = [
  { id: "schlafen", name: "Schlafen", kj: 200 },
  { id: "sitzen", name: "Sitzen (Unterricht)", kj: 250 },
  { id: "gehen", name: "Spazierengehen", kj: 650 },
  { id: "tanzen", name: "Tanzen", kj: 850 },
  { id: "rad", name: "Radfahren", kj: 1100 },
  { id: "schwimmen", name: "Schwimmen", kj: 1150 },
  { id: "fussball", name: "Fußball spielen", kj: 1300 },
  { id: "joggen", name: "Joggen", kj: 1400 },
  { id: "treppe", name: "Treppensteigen", kj: 1500 },
];
/** Lösungsweg-Zeile für einen Tag: Name, darunter die Summe aus Stunden mal Energie je Stunde */
const rechnungTag = (n: string, xs: Taetigkeit[], h: number[], summe: number): string =>
  `${n}:\n$${xs.map((t, j) => `${h[j]}\\cdot ${zahlMath(t.kj)}\\,\\mathsf{kJ}`).join("+")}=${zahlMath(summe)}\\,\\mathsf{kJ}$`;
const kjh = (t: Taetigkeit) => `${zahlText(t.kj)} kJ`;

/** Stufe 1: welche Tätigkeit braucht in einer Stunde mehr Energie */
function bedarfEins(rng: Rng): Gen {
  for (let i = 0; i < 60; i++) {
    const [a, b] = sample(rng, TAETIGKEITEN, 2) as [Taetigkeit, Taetigkeit];
    // deutlicher Unterschied (knapp doppelt so viel), damit die Wahl aus dem Alltag klar ist (nicht Tanzen gegen Fußball)
    if (Math.max(a.kj, b.kj) / Math.min(a.kj, b.kj) < 1.9) continue;
    const gross = a.kj > b.kj ? a : b, klein = a.kj > b.kj ? b : a;
    const mehr = rng() < 0.7;
    const opts: Opt[] = [
      { label: mehr ? gross.name : klein.name, ok: true },
      { label: mehr ? klein.name : gross.name, ok: false, wrong: { tag: mehr ? "weniger statt mehr" : "mehr statt weniger", code: "nahrung.bedarf-vertauscht", message: "Stell dir vor, du machst beides eine Stunde lang: Wobei kommst du mehr ins Schwitzen und außer Atem?" } },
    ];
    const karten = mitKarten(choiceOf(rng, opts), { [gross.name]: taetigkeitBild(gross.id, gross.name), [klein.name]: taetigkeitBild(klein.id, klein.name) });
    const s = step(mehr ? "Bei welcher Tätigkeit braucht dein Körper in einer Stunde mehr Energie?" : "Bei welcher Tätigkeit braucht dein Körper in einer Stunde weniger Energie?", [karten],
      "Überlege, bei welcher Tätigkeit sich deine Muskeln mehr bewegen. Dort wandeln sie mehr chemische Energie aus der Nahrung um.",
      `${gross.name}: etwa ${kjh(gross)} in einer Stunde. ${klein.name}: etwa ${kjh(klein)} in einer Stunde.`);
    return aufgabe(null, [s], `bedarf 1 ${a.id}-${b.id}`);
  }
  throw new Error("nahrung-bedarf: kein Paar gefunden");
}

function saeulen(werte: Taetigkeit[], mark?: number[]): Content {
  return { t: "bars", orientation: "horizontal", title: "Energiebedarf eines Kindes in einer Stunde", labels: werte.map((t) => t.name), values: werte.map((t) => t.kj), axisStep: 200, max: 1600, unit: "kJ", ...(mark ? { mark } : {}) };
}

/** Stufe 2: Diagramm lesen (größte, abgelesener Wert, Unterschied) */
function bedarfZwei(rng: Rng): Gen {
  const art = Math.floor(rng() * 3);
  const mehr = rng() < 0.5;
  // Beim Suchen der längsten oder kürzesten Säule muss sie sich deutlich (mindestens 200 kJ) von der nächsten abheben
  let liste = shuffled(rng, sample(rng, TAETIGKEITEN, 5));
  for (let i = 0; i < 100 && art === 0; i++) {
    const so = [...liste].sort((x, y) => x.kj - y.kj);
    const abstand = mehr ? so[4]!.kj - so[3]!.kj : so[1]!.kj - so[0]!.kj;
    if (abstand >= 200) break;
    liste = shuffled(rng, sample(rng, TAETIGKEITEN, 5));
  }
  if (art === 0) {
    const sortiert = [...liste].sort((x, y) => x.kj - y.kj);
    const ziel = mehr ? sortiert[sortiert.length - 1]! : sortiert[0]!;
    const opts: Opt[] = liste.map((t): Opt => (t === ziel ? { label: t.name, ok: true } : { label: t.name, ok: false, wrong: { tag: mehr ? "nicht die längste Säule" : "nicht die kürzeste Säule", code: "nahrung.saeule-falsch", message: `Bei „${t.name}“ ist die Säule ${mehr ? "nicht die längste" : "nicht die kürzeste"}. Vergleiche die Längen der Säulen.` } }));
    const s = step(mehr ? "Bei welcher Tätigkeit braucht ein Kind in einer Stunde am meisten Energie?" : "Bei welcher Tätigkeit braucht ein Kind in einer Stunde am wenigsten Energie?", [saeulen(liste), choiceOf(rng, opts)],
      "Je länger die Säule, desto mehr Energie braucht der Körper in einer Stunde.",
      `${ziel.name}: etwa ${kjh(ziel)} in einer Stunde.`);
    return aufgabe(null, [s], `bedarf 2 groesste ${mehr}`);
  }
  if (art === 1) {
    const t = pick(rng, liste);
    const striche = [Math.floor(t.kj / 200) * 200, Math.ceil(t.kj / 200) * 200].filter((v, i, all) => v > 0 && all.indexOf(v) === i && Math.abs(v - t.kj) > 50);
    const gap = { gap: "number" as const, answer: t.kj, unit: "kJ", tolerance: 50, mistakes: striche.map((v) => (
      { value: v, message: "Das ist der Wert eines Strichs auf der Achse. Lies ab, wo die Säule endet: zwischen den Strichen musst du schätzen.", tag: "Strich statt Ende", code: "nahrung.ablesen-strich" })) };
    const s = step(`Wie viel Energie braucht ein Kind bei „${t.name}“ in einer Stunde? Lies am Diagramm ab (Fehler bis 50 kJ sind in Ordnung).`, [saeulen(liste, [liste.indexOf(t)]), { t: "text", parts: ["Energie in einer Stunde: ", gap] }],
      "Schau, wo die Säule endet, und lies den Wert an der Achse ab. Zwischen zwei Strichen musst du schätzen.",
      `Die Säule endet bei etwa ${kjh(t)}.`);
    return aufgabe(null, [s], `bedarf 2 ablesen ${t.id}`);
  }
  let [x, y] = sample(rng, liste, 2).sort((a, b) => b.kj - a.kj) as [Taetigkeit, Taetigkeit];
  for (let i = 0; i < 50 && x.kj - y.kj < 400; i++) [x, y] = sample(rng, liste, 2).sort((a, b) => b.kj - a.kj) as [Taetigkeit, Taetigkeit];
  const diff = x.kj - y.kj;
  const gap = { gap: "number" as const, answer: diff, unit: "kJ", tolerance: 100, mistakes: [
    { value: x.kj + y.kj, message: "Du hast beide Werte addiert. Gefragt ist, wie viel mehr die eine Tätigkeit braucht: Das ist der Unterschied.", tag: "addiert statt Unterschied", code: "nahrung.addiert-statt-unterschied" },
  ] };
  const s = step(`Wie viel mehr Energie braucht ein Kind bei „${x.name}“ als bei „${y.name}“ in einer Stunde? Fehler bis 100 kJ sind in Ordnung.`, [saeulen(liste, [liste.indexOf(x), liste.indexOf(y)]), { t: "text", parts: ["Unterschied: ", gap] }],
    "Lies beide Werte ab und ziehe den kleineren vom größeren ab.",
    `${x.name}: etwa ${kjh(x)}, ${y.name}: etwa ${kjh(y)}. Unterschied:\n${gj(x.kj, "kJ")} − ${gj(y.kj, "kJ")} = ${gj(diff, "kJ")}.`);
  return aufgabe(null, [s], `bedarf 2 unterschied ${x.id}-${y.id}`);
}

/** Stufe 3: Bilanz aus Aufnahme und Bedarf oder Vergleich von zwei Tagen */
function bedarfDrei(rng: Rng): Gen {
  if (rng() < 0.55) {
    const bedarf = pick(rng, [8, 9, 10, 11, 12]);
    const aufnahme = pick(rng, [6, 7, 8, 9, 10, 11, 12, 13, 14].filter((a) => a !== bedarf || rng() < 0.2));
    const zustand = aufnahme > bedarf ? 0 : aufnahme < bedarf ? 1 : 2;
    const name = pick(rng, ["Mia", "Ben", "Lea", "Tim", "Ida", "Paul", "Emma", "Finn"]);
    const bars: Content = { t: "bars", orientation: "horizontal", title: `${name} an einem Tag`, labels: ["Energie aus der Nahrung", "Energie, die der Körper braucht"], values: [aufnahme, bedarf], axisStep: 2, max: 14, unit: "MJ" };
    const texte = [
      `${name} nimmt mehr Energie auf, als der Körper braucht. Der Körper speichert den Rest als chemische Energie, zum Beispiel als Fett.`,
      `${name} nimmt weniger Energie auf, als der Körper braucht. Der Körper greift auf gespeicherte chemische Energie zurück, zum Beispiel auf Fett.`,
      `${name} nimmt genauso viel Energie auf, wie der Körper braucht. Der Körper speichert nichts Zusätzliches und baut nichts ab.`,
    ];
    const opts: Opt[] = [
      ...texte.map((t, i): Opt => (i === zustand ? { label: t, ok: true } : { label: t, ok: false, wrong: { tag: "Bilanz falsch gelesen", code: "nahrung.bilanz-falsch", message: `Vergleiche die beiden Säulen: ${aufnahme} MJ aus der Nahrung gegen ${bedarf} MJ Bedarf. ${aufnahme > bedarf ? "Die Nahrung liefert mehr als gebraucht wird." : aufnahme < bedarf ? "Die Nahrung liefert weniger als gebraucht wird." : "Beide Werte sind gleich."}` } })),
      { label: `${name} nimmt Energie auf, die einfach verschwindet.`, ok: false, wrong: { tag: "Energie verschwindet", code: "nahrung.energie-verschwindet", message: "Energie verschwindet nie. Was der Körper nicht umwandelt, bleibt gespeichert, und was er mehr braucht, holt er aus dem Speicher." } },
    ];
    const s = step("Wie wirkt sich die Bilanz aus Aufnahme und Bedarf auf den Körper aus?", [bars, choiceOf(rng, opts)],
      "Vergleiche die Höhe der beiden Säulen. Der Körper kann chemische Energie speichern, zum Beispiel in Fett.",
      texte[zustand]!);
    return aufgabe(`${name} hat einen Tag lang gegessen und sich bewegt.`, [s], `bedarf 3 bilanz ${zustand}`);
  }
  // Vergleich zweier Tage
  for (let i = 0; i < 100; i++) {
    // Beide Tage haben je drei verschiedene Tätigkeiten und zusammen 6 Stunden, damit der Rest des Tages wirklich gleich lang ist
    const tagA = [sample(rng, TAETIGKEITEN.slice(0, 4), 1)[0]!, ...sample(rng, TAETIGKEITEN.slice(4), 2)];
    const nurB = TAETIGKEITEN.filter((t) => !tagA.includes(t));
    const tagB = [...sample(rng, nurB.slice(0, 5).filter((t) => TAETIGKEITEN.indexOf(t) < 4), 2), sample(rng, nurB.filter((t) => TAETIGKEITEN.indexOf(t) >= 4), 1)[0]!];
    const stunden = () => pick(rng, [[2, 2, 2], [1, 2, 3], [3, 2, 1], [2, 1, 3], [1, 3, 2], [3, 1, 2], [2, 3, 1]]);
    const hA = stunden(), hB = stunden();
    const sum = (xs: Taetigkeit[], h: number[]) => xs.reduce((s, t, j) => s + t.kj * h[j]!, 0);
    const a = sum(tagA, hA), b = sum(tagB, hB);
    if (Math.max(a, b) / Math.min(a, b) < 1.3) continue;
    const namen = ["Mia", "Ben"] as const;
    const plan = (n: string, xs: Taetigkeit[], h: number[]): Content => ({ t: "table", head: [[`${n} verbringt den Tag so`], ["Stunden"]], rows: xs.map((t, j) => [[t.name], [String(h[j])]]), rowHeads: true, figs: xs.map((t) => taetigkeitBild(t.id, t.name)) });
    const mehrIst = a > b ? 0 : 1;
    const opts: Opt[] = namen.map((n, j): Opt => (j === mehrIst ? { label: `${n} braucht mehr Energie.`, ok: true } : { label: `${n} braucht mehr Energie.`, ok: false, wrong: { tag: "Tag falsch verglichen", code: "nahrung.tage-verglichen", message: "Rechne für beide nach: Energie je Stunde aus dem Diagramm mal Stunden, dann alles addieren. Wessen Summe ist größer?" } }));
    const benutzt = [...new Map([...tagA, ...tagB].map((t) => [t.id, t])).values()].sort((p, q) => p.kj - q.kj);
    const s = step("Wer braucht an diesem Tag mehr Energie aus der Nahrung? Das Diagramm zeigt, wie viel Energie die Tätigkeiten in einer Stunde brauchen.", [saeulen(benutzt), plan(namen[0], tagA, hA), plan(namen[1], tagB, hB), choiceOf(rng, opts)],
      "Lies im Diagramm ab, wie viel Energie jede Tätigkeit in einer Stunde braucht. Multipliziere mit den Stunden und addiere für jeden der beiden Tage.",
      `${rechnungTag(namen[0], tagA, hA, a)}\n${rechnungTag(namen[1], tagB, hB, b)}\n${namen[mehrIst]} braucht mehr.`);
    return aufgabe("Mia und Ben sind an diesem Tag je 6 Stunden mit diesen drei Tätigkeiten beschäftigt. In der übrigen Zeit sind beide gleich aktiv.", [s], `bedarf 3 tage ${tagA.map((t) => t.id).join("")}-${tagB.map((t) => t.id).join("")}`);
  }
  throw new Error("nahrung-bedarf: kein Tagesvergleich gefunden");
}

export const nahrungBedarf: BlockDef = block("nahrung-bedarf", (level: Level, rng) => (level === 1 ? bedarfEins(rng) : level === 2 ? bedarfZwei(rng) : bedarfDrei(rng)));
