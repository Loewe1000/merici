// Physik 7, Abschnitt 1.6: joule-vergleichen-kette (Energie in der Kette mit Zahlen). Das Energieflussdiagramm zeigt die Kette, die Zahlen
// stehen im Text und in einer Tabelle; das Kind ergänzt Zahlen nach dem Satz „Was hineingeht, kommt auch wieder heraus“.
// Anteile als „von 100 J werden … J“ (ohne Prozentbegriff), alle Zahlen glatt. Fachsprache wie util-energie.ts.
import type { BlockDef, Content, EnergyForm, Rng } from "../types";
import { step, tabelle } from "../physik/formatkit";
import { ART, boxOf, E, flowOf, G, kette, pick, withArt, type Glied, type Kette } from "./util-energie";
import { aufgabe, block, type Gen } from "./phy5-kit";
import { gj, jGap, zahlMath, zahlText, type ZahlFehler } from "./phy7-joule-kit";

type Geraet = Glied & { /** von 100 J aufgenommener Energie werden so viele J nutzbar abgegeben */ nutz: number; von: EnergyForm; zu: EnergyForm };
const dev = (g: Glied, nutz: number, von: EnergyForm, zu: EnergyForm): Geraet => ({ ...g, nutz, von, zu });

/** Anteile je 100 J (gerundete Richtgrößen); LED etwa ein Drittel wie im Kästchen-Streifen, Glühlampe ein Zwanzigstel */
const GERAETE: Record<string, Geraet> = {
  gluehlampe: dev(G.lampe, 5, "elektrisch", "strahlung"),
  led: dev(G.led, 30, "elektrisch", "strahlung"),
  motor: dev(G.motor, 80, "elektrisch", "bewegung"),
  muskel: dev(G.muskel, 25, "chemisch", "bewegung"),
  solarzelle: dev(G.solarzelle, 20, "strahlung", "elektrisch"),
  generator: dev(G.generator, 90, "bewegung", "elektrisch"),
  dynamo: dev(G.dynamo, 60, "bewegung", "elektrisch"),
  automotor: dev(G.automotor, 30, "chemisch", "bewegung"),
  windkraft: dev(G.windkraft, 40, "bewegung", "elektrisch"),
  wasserrad: dev(G.wasserrad, 80, "hoehe", "bewegung"),
  pumpe: dev(G.pumpe, 70, "bewegung", "hoehe"),
  ventilator: dev(G.ventilator, 70, "elektrisch", "bewegung"),
  lautsprecher: dev(G.lautsprecher, 5, "elektrisch", "schall"),
};

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const FEHLER_EINGANG = (n: number): ZahlFehler => ({ value: n, message: "Das ist die Energie, die ins Gerät hineinfließt. Gesucht ist ein Teil davon.", tag: "Eingang statt Rest", code: "joule.kette-eingang" });

// ---------------------------------------------------------------------------
// Stufe 1: ein Wandler

const EINGAENGE: Record<string, number[]> = {
  gluehlampe: [20, 40, 60, 100, 200, 400], led: [10, 20, 30, 50, 100, 200], motor: [50, 100, 200, 250, 500], muskel: [40, 80, 100, 200, 400],
  solarzelle: [50, 100, 200, 500], generator: [50, 100, 200, 500], automotor: [100, 200, 500, 1000], windkraft: [50, 100, 500, 1000],
};

function einWandler(rng: Rng): Gen {
  const key = pick(rng, Object.keys(EINGAENGE));
  const g = GERAETE[key]!;
  const eingang = pick(rng, EINGAENGE[key]!);
  const nutz = eingang * g.nutz / 100;
  const rest = eingang - nutz;
  const frageRest = rng() < 0.6;
  const wer = withArt(g.name);
  const sie = { Der: "Er", Die: "Sie", Das: "Es" }[(ART[g.name] ?? "Der") as "Der" | "Die" | "Das"];
  const satz = frageRest
    ? `${wer} nimmt ${gj(eingang)} ${E(g.von)} auf. ${sie} gibt ${gj(nutz)} ${E(g.zu)} ab.`
    : `${wer} nimmt ${gj(eingang)} ${E(g.von)} auf. Davon gehen ${gj(rest)} an die Umgebung.`;
  const gap = frageRest
    ? jGap(rest, [FEHLER_EINGANG(eingang), { value: nutz, message: "Das ist die Energie, die das Gerät als Nutzen abgibt. Gesucht ist die Energie, die an die Umgebung geht.", tag: "Nutzen statt Umgebung", code: "joule.kette-nutzen" }])
    : jGap(nutz, [FEHLER_EINGANG(eingang), { value: rest, message: "Das ist die Energie, die an die Umgebung geht. Gesucht ist die Energie, die das Gerät als Nutzen abgibt.", tag: "Umgebung statt Nutzen", code: "joule.kette-umgebung" }]);
  const frage = frageRest ? "Wie viel Energie geht an die Umgebung?" : `Wie viel ${E(g.zu)} gibt ${wer.charAt(0).toLowerCase()}${wer.slice(1)} ab?`;
  const flow: Content = { t: "flow", animate: "never", chain: [g.von, boxOf(g), g.zu] };
  // Hälfte der Aufgaben: das Energieflussbild mit Bandbreiten, das Band ohne Zahl ist gesucht
  const sankey: Content = { t: "sankey", draw: { gap: "sankey", modus: "zahl", bild: {
    eingang: { name: cap(E(g.von)), art: g.von }, werte: true, einheit: "J", titel: g.name,
    baender: [{ name: cap(E(g.zu)), wert: nutz, art: g.zu, ...(frageRest ? {} : { verdeckt: true }) }, { name: "An die Umgebung", wert: rest, art: "thermisch", umgebung: true, ...(frageRest ? { verdeckt: true } : {}) }],
  } } };
  const mitBild = rng() < 0.5;
  const s = step(frage, mitBild ? [flow, sankey] : [flow, { t: "text", parts: ["Antwort: ", gap] }],
    "Was in ein Gerät hineinfließt, ist genauso viel wie das, was herauskommt: Nutzen und Energie an die Umgebung zusammen.",
    frageRest ? `${gj(eingang)} − ${gj(nutz)} = ${gj(rest)}. Die gestrichelten Pfeile zeigen die Energie, die an die Umgebung geht.` : `${gj(eingang)} − ${gj(rest)} = ${gj(nutz)}.`);
  return aufgabe(satz, [s], `kette 1 ${key}`);
}

// ---------------------------------------------------------------------------
// Stufe 2: zwei Wandler

interface Strecke { id: string; k: Kette; anteile: [number, number]; text: string }
const eigene = (id: string, text: string, ctx: string, arrows: EnergyForm[], glieder: Glied[]): Kette => ({ id, text, ctx, arrows, glieder });
const STRECKEN: Strecke[] = [
  { id: "solarlampe", k: kette("solarlampe"), anteile: [20, 30], text: "Eine Solarzelle lässt eine LED leuchten." },
  { id: "solarventilator", k: kette("solarventilator"), anteile: [20, 70], text: "Eine Solarzelle treibt einen Ventilator an." },
  { id: "windlampe", k: kette("windlampe"), anteile: [40, 30], text: "Eine Windkraftanlage lässt eine LED leuchten." },
  { id: "handpumpe", k: kette("handpumpe"), anteile: [25, 70], text: "Du pumpst mit einer Handpumpe Wasser in einen hoch stehenden Eimer." },
  { id: "wasserkraft", k: eigene("wasserkraft", "", "Wasserkraftwerk", ["hoehe", "bewegung", "elektrisch"], [G.wasserrad, G.generator]), anteile: [80, 90], text: "In einem Wasserkraftwerk treibt Wasser einen Generator an." },
  { id: "dynamo", k: eigene("dynamo", "", "Fahrraddynamo", ["chemisch", "bewegung", "elektrisch"], [G.muskel, G.dynamo]), anteile: [25, 60], text: "Du treibst mit deinen Muskeln einen Dynamo an." },
  { id: "solarmotor", k: eigene("solarmotor", "", "Solarmotor", ["strahlung", "elektrisch", "bewegung"], [G.solarzelle, G.motor]), anteile: [20, 80], text: "Eine Solarzelle treibt einen Elektromotor an." },
];
const EINGAENGE2 = [100, 200, 250, 400, 500, 600, 1000, 1500, 2000];

/** Eingang so wählen, dass jede Zwischenzahl ganz ist */
function eingangFuer(rng: Rng, anteile: number[], menge: number[]): number {
  const gut = menge.filter((e) => { let x = e; return anteile.every((a) => { x = x * a / 100; return Number.isInteger(x); }); });
  if (!gut.length) throw new Error(`joule-vergleichen-kette: kein ganzzahliger Eingang für ${anteile.join("/")}`);
  return pick(rng, gut);
}

function zweiWandler(rng: Rng): Gen {
  const st = pick(rng, STRECKEN);
  const eingang = eingangFuer(rng, st.anteile, EINGAENGE2);
  const mitte = eingang * st.anteile[0] / 100, ende = mitte * st.anteile[1] / 100;
  const env1 = eingang - mitte, env2 = mitte - ende;
  const [g1, g2] = st.k.glieder as [Glied, Glied];
  const variante = rng() < 0.5;
  const row = (name: string, cell: string | ReturnType<typeof jGap>) => [[name], [typeof cell === "string" ? cell : cell]] as const;
  const fest = (n: number) => `${zahlText(n)} J`;
  let zeilen: ReturnType<typeof row>[];
  let fragen: string;
  let loesung: string;
  if (variante) {
    // gesucht: Energie zwischen den Wandlern und am Ende
    zeilen = [
      row("Aufgenommen vom ersten Gerät", fest(eingang)),
      row(`An die Umgebung beim ersten Gerät (${g1.name})`, fest(env1)),
      row("Fließt zum zweiten Gerät", jGap(mitte, [FEHLER_EINGANG(eingang), { value: env1, message: "Das ist die Energie, die beim ersten Gerät an die Umgebung geht. Gesucht ist die Energie, die weiterfließt.", tag: "Umgebung statt Rest", code: "joule.kette-umgebung" }])),
      row(`An die Umgebung beim zweiten Gerät (${g2.name})`, fest(env2)),
      row("Am Ende als Nutzen", jGap(ende, [{ value: mitte, message: "So viel kommt beim zweiten Gerät an. Ein Teil davon geht dort an die Umgebung.", tag: "Zwischenwert als Ende", code: "joule.kette-zwischenwert" }, { value: env2, message: "Das ist die Energie, die beim zweiten Gerät an die Umgebung geht. Gesucht ist der Nutzen am Ende.", tag: "Umgebung statt Nutzen", code: "joule.kette-umgebung" }])),
    ];
    fragen = "Ergänze die beiden fehlenden Zahlen.";
    loesung = `Zum zweiten Gerät:\n${gj(eingang)} − ${gj(env1)} = ${gj(mitte)}\nAm Ende:\n${gj(mitte)} − ${gj(env2)} = ${gj(ende)}`;
  } else {
    // gesucht: Energie an die Umgebung bei jedem Gerät
    zeilen = [
      row("Aufgenommen vom ersten Gerät", fest(eingang)),
      row("An die Umgebung beim ersten Gerät", jGap(env1, [FEHLER_EINGANG(eingang), { value: mitte, message: "Das ist die Energie, die zum zweiten Gerät weiterfließt. Gesucht ist die Energie, die beim ersten Gerät an die Umgebung geht.", tag: "Nutzen statt Umgebung", code: "joule.kette-nutzen" }])),
      row("Fließt zum zweiten Gerät", fest(mitte)),
      row("An die Umgebung beim zweiten Gerät", jGap(env2, [{ value: ende, message: "Das ist der Nutzen am Ende. Gesucht ist die Energie, die beim zweiten Gerät an die Umgebung geht.", tag: "Nutzen statt Umgebung", code: "joule.kette-nutzen" }, FEHLER_EINGANG(mitte)])),
      row("Am Ende als Nutzen", fest(ende)),
    ];
    fragen = "Ergänze die beiden fehlenden Zahlen.";
    loesung = `Beim ersten Gerät:\n${gj(eingang)} − ${gj(mitte)} = ${gj(env1)}\nBeim zweiten Gerät:\n${gj(mitte)} − ${gj(ende)} = ${gj(env2)}`;
  }
  const tab = tabelle(["Stelle der Kette", "Energie"], zeilen.map((z) => [z[0] as never, z[1] as never]), true);
  const s = step(fragen, [flowOf(st.k, "never"), tab],
    "An jedem Gerät gilt: Was hineinfließt, ist so viel wie das, was herauskommt (der Nutzen und die Energie an die Umgebung zusammen).",
    loesung);
  return aufgabe(st.text, [s], `kette 2 ${st.id}`);
}

// ---------------------------------------------------------------------------
// Stufe 3: Speicher in der Mitte, Anteile „von 100 J werden … J“

interface Stufe { label: string; anteil: number; von: EnergyForm; zu: EnergyForm }
interface Folge { id: string; k: Kette; stufen: Stufe[] }
const st = (label: string, anteil: number, von: EnergyForm, zu: EnergyForm): Stufe => ({ label, anteil, von, zu });
const laden = st("Akku (wird geladen)", 80, "elektrisch", "chemisch"), abgeben = st("Akku (gibt ab)", 90, "chemisch", "elektrisch");
const FOLGEN: Folge[] = [
  { id: "solargarten", k: kette("solargarten"), stufen: [st("Solarzelle", 20, "strahlung", "elektrisch"), laden, abgeben, st("LED", 30, "elektrisch", "strahlung")] },
  { id: "windakku", k: kette("windakku"), stufen: [st("Windkraftanlage", 40, "bewegung", "elektrisch"), laden, abgeben, st("LED", 30, "elektrisch", "strahlung")] },
  { id: "solarakku", k: kette("solarakku"), stufen: [st("Solarzelle", 20, "strahlung", "elektrisch"), laden, abgeben, st("Lautsprecher", 5, "elektrisch", "schall")] },
  { id: "kurbellampe", k: kette("kurbellampe"), stufen: [st("Muskel", 25, "chemisch", "bewegung"), st("Dynamo", 60, "bewegung", "elektrisch"), st("Glühlampe", 5, "elektrisch", "strahlung")] },
  { id: "wasserlampe", k: kette("wasserlampe"), stufen: [st("Wasserrad", 80, "hoehe", "bewegung"), st("Generator", 90, "bewegung", "elektrisch"), st("Glühlampe", 5, "elektrisch", "strahlung")] },
  { id: "kurbellautsprecher", k: kette("kurbellautsprecher"), stufen: [st("Muskel", 25, "chemisch", "bewegung"), st("Generator", 90, "bewegung", "elektrisch"), st("Lautsprecher", 5, "elektrisch", "schall")] },
  { id: "kurbelakku", k: eigene("kurbelakku", "Du kurbelst einen Dynamo. Er lädt einen Akku. Später leuchtet damit eine LED.", "Kurbeln und Akku", ["chemisch", "bewegung", "elektrisch", "chemisch", "elektrisch", "strahlung"], [G.muskel, G.dynamo, G.akkuLaden, G.akkuAbgeben, G.led]), stufen: [st("Muskel", 25, "chemisch", "bewegung"), st("Dynamo", 60, "bewegung", "elektrisch"), laden, abgeben, st("LED", 30, "elektrisch", "strahlung")] },
];
const EINGAENGE3 = [1000, 2000, 2500, 4000, 5000, 8000, 10000];

function mitSpeicher(rng: Rng): Gen {
  const f = pick(rng, FOLGEN);
  const anteile = f.stufen.map((s) => s.anteil);
  const eingang = eingangFuer(rng, anteile, EINGAENGE3);
  const werte = [eingang];
  anteile.forEach((a, i) => werte.push(werte[i]! * a / 100));
  const ende = werte[werte.length - 1]!;
  const gesamtUmgebung = eingang - ende;
  const zeilen = f.stufen.map((s, i) => [[`${s.label}: von ${gj(100)} ${E(s.von)} werden ${gj(s.anteil)} ${E(s.zu)}`], [jGap(werte[i + 1]!, [
    { value: werte[i]!, message: "Das ist die Energie, die in diese Stufe hineinfließt. Gesucht ist, wie viel davon herauskommt.", tag: "Eingang statt Ausgang", code: "joule.kette-eingang" },
    { value: werte[i]! - werte[i + 1]!, message: "Das ist die Energie, die in dieser Stufe an die Umgebung geht. Gesucht ist, wie viel weiterfließt.", tag: "Umgebung statt Rest", code: "joule.kette-umgebung" },
  ])]]);
  const tab = tabelle(["Stufe", "Energie danach"], [[["Zu Beginn"], [`${zahlText(eingang)}\u00a0J`]], ...zeilen] as never, true);
  // Der Akku verliert beim Laden und Entladen Energie an die Umgebung (80 und 90 von 100 J): Das Bild zeigt dafür die gestrichelten Pfeile
  const mitUmgebung: Kette = { ...f.k, glieder: f.k.glieder.map((g) => (g.storage ? { ...g, env: ["thermisch"] as EnergyForm[] } : g)) };
  const s1 = step("Wie viel Energie ist nach jeder Stufe noch nutzbar? Ergänze die Zahlen.", [flowOf(mitUmgebung, "never"), tab],
    "„Von 100 J werden 40 J“ heißt: Von je 100 J, die hineinfließen, kommen 40 J als Nutzen heraus. Wie oft passen 100 J in die Energie, die in die Stufe hineinfließt?",
    f.stufen.map((s, i) => `${s.label}:\n$${zahlMath(werte[i]!)}\\,\\mathsf{J}\\cdot\\frac{${s.anteil}}{100} = ${zahlMath(werte[i + 1]!)}\\,\\mathsf{J}$`).join("\n"));
  // Frage 2: Umgebung insgesamt oder in einer einzelnen Stufe
  const einzeln = rng() < 0.5 ? Math.floor(rng() * f.stufen.length) : -1;
  const s2 = einzeln < 0
    ? step("Wie viel Energie ist insgesamt an die Umgebung gegangen?", [{ t: "text", parts: [`Am Anfang waren es ${gj(eingang)}, am Ende bleiben ${gj(ende)} nutzbar. An die Umgebung gingen: `, jGap(gesamtUmgebung, [
      { value: ende, message: "Das ist die Energie, die am Ende als Nutzen ankommt. Gesucht ist der Rest.", tag: "Nutzen statt Umgebung", code: "joule.kette-nutzen" },
      { value: eingang, message: "Das ist die Energie am Anfang. Gesucht ist der Teil, der nicht am Ende ankommt.", tag: "Eingang statt Rest", code: "joule.kette-eingang" },
    ])] }],
      "Die Energie bleibt erhalten: Was am Anfang hineingeht, kommt am Ende als Nutzen heraus oder geht an die Umgebung.",
      `${gj(eingang)} − ${gj(ende)} = ${gj(gesamtUmgebung)}.`)
    : step(`Wie viel Energie ist in der Stufe „${f.stufen[einzeln]!.label}“ an die Umgebung gegangen?`, [{ t: "text", parts: [`In die Stufe fließen ${gj(werte[einzeln]!)} hinein, heraus kommen ${gj(werte[einzeln + 1]!)}. An die Umgebung gingen: `, jGap(werte[einzeln]! - werte[einzeln + 1]!, [
      { value: werte[einzeln + 1]!, message: "Das ist die Energie, die aus der Stufe herauskommt. Gesucht ist der Teil, der an die Umgebung geht.", tag: "Nutzen statt Umgebung", code: "joule.kette-nutzen" },
      { value: werte[einzeln]!, message: "Das ist die Energie, die in die Stufe hineinfließt. Gesucht ist der Teil, der nicht weiterfließt.", tag: "Eingang statt Rest", code: "joule.kette-eingang" },
    ])] }],
      "Was in die Stufe hineinfließt, kommt als Nutzen heraus oder geht an die Umgebung.",
      `${gj(werte[einzeln]!)} − ${gj(werte[einzeln + 1]!)} = ${gj(werte[einzeln]! - werte[einzeln + 1]!)}.`);
  return aufgabe(f.k.text, [s1, s2], `kette 3 ${f.id}`);
}

export const jouleVergleichenKette: BlockDef = block("joule-vergleichen-kette", (level, rng) => (level === 1 ? einWandler(rng) : level === 2 ? zweiWandler(rng) : mitSpeicher(rng)));
