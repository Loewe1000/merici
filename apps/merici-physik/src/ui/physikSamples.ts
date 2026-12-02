// Handgebaute Beispiele für die Physik-Darstellungen (Kapitel „Energie“): Energiekonten (`konten`), Kästchenstreifen
// (`kaestchen`) und Bewegungsszenen (`bewegung`) – Entwickler-Vorschau (#/dev/galerie, Abschnitt „Physik“) und Selbsttest.
// Die richtigen Säulen kommen aus der Simulation selbst (energiesAt), nicht aus Handrechnung.
import type { BewegungContent, Content, KontenGap, KontenStelle, Step } from "../content";
import { energiesAt, energiesAtHalbe, sceneInfo, type SceneId, type SimOptions } from "../content/physik/sims";
import type { KontenWerte, KontoId } from "../content/physik/konten";
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";
import { AKKU, ALLE_KARTEN, gapVon, type Plan } from "../content/blocks/energie-7-kettenbau";
import { ggfra, type GgfraSpec } from "../content/physik/ggfra";
import { gleichungMath } from "../content/physik/formelLatex";
import { messreihe, type MessreiheSpec } from "../content/physik/messreihe";
import { skalaAblesen, type SkalaSpec } from "../content/physik/skala";
import { steigungFlaeche, type SteigungFlaecheSpec } from "../content/physik/steigungFlaeche";
import { diagrammUmwandeln, type UmwandelnSpec } from "../content/physik/diagrammUmwandeln";
import { ZEICHNEN_SAMPLE_SPECS } from "./physikSamplesZeichnen";
import { SCHALTPLAN_SAMPLE_SPECS, STRAHLENGANG_SAMPLE_SPECS } from "./physikSamplesSchaltung";
import { KLEIN_SAMPLE_SPECS } from "./physikSamplesKlein";
import { LADUNG_SAMPLE_SPECS } from "./physikSamplesLadung";
import { KREIS_SAMPLE_SPECS } from "./physikSamplesKreis";
import { SIM_SAMPLE_SPECS } from "./physikSamplesSim";

const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });
const need = <T,>(value: T | null): T => { if (value === null) throw new Error("Stelle wird nicht erreicht"); return value; };
const sim = (scene: SceneId, mark: string, options: SimOptions & { pass?: number } = {}): KontenWerte => need(energiesAt(scene, mark, options));
/** Antworten in der Reihenfolge der Konten */
const heights = (werte: KontenWerte, accounts: KontoId[]) => accounts.map((id) => werte[id] ?? 0);

/** Stelle, deren Säulen das Kind zeichnet */
const drawn = (label: string, werte: KontenWerte, accounts: KontoId[], extra: Partial<KontenGap> = {}, caption?: string): KontenStelle =>
  ({ label, ...(caption ? { caption } : {}), draw: { gap: "konten", accounts, answer: heights(werte, accounts), ...extra } });
/** Stelle mit festen Säulen */
const shown = (label: string, werte: KontenWerte, caption?: string): KontenStelle => ({ label, ...(caption ? { caption } : {}), values: werte });

/** Konten einer Szene mit einmaligem Ablauf an einer Stelle: ganze und halbe Kästchen, Summe 8 */
const halb = (scene: SceneId, mark: string): KontenWerte => need(energiesAtHalbe(scene, mark));

const SKATE = ["A", "B", "C", "D", "E"].map((m) => ({ mark: m, werte: sim("skatepark", m) }));
const select = (options: string[], answer: number) => ({ gap: "select" as const, options, answer });
const scene = (extra: Omit<BewegungContent, "t">): Content => ({ t: "bewegung", ...extra });

// ---------------------------------------------------------------------------
// Energiekonten

const KONTEN_SHOW: SampleSpec = {
  name: "Konten lesen: Skatepark A–E (mit Σ)",
  steps: [
    step("Die Säulen zeigen die Energie der Skaterin an den Stellen A bis E. Wie viele Kästchen Bewegungsenergie hat sie an Stelle C?", [
      scene({ scene: "skatepark" }),
      { t: "konten", scale: 10, sum: true, accounts: ["H", "B"], stellen: SKATE.map((s) => shown(s.mark, s.werte)) },
      { t: "text", parts: ["An Stelle C: ", { gap: "number", answer: 8, unit: "Kästchen" }] },
    ], "Zähle die Kästchen der orangen Säule.", "Ganz unten ist die Höhenenergie 0 und die Bewegungsenergie 8 Kästchen. Die Summe bleibt an jeder Stelle 8 Kästchen."),
  ],
};

const SKATE_ACCOUNTS: KontoId[] = ["H", "B"];
const KONTEN_DRAW_SKATE: SampleSpec = {
  name: "Konten zeichnen: Skatepark, Stelle B und C",
  steps: [
    step("Zeichne die Säulen für Höhenenergie und Bewegungsenergie an den Stellen B und C.", [
      scene({ scene: "skatepark", focus: "B", stops: true }),
      { t: "konten", scale: 10, sum: true, stellen: [
        shown("A", SKATE[0].werte, "ganz oben links"),
        drawn("B", SKATE[1].werte, SKATE_ACCOUNTS, {}, "halb hoch"),
        drawn("C", SKATE[2].werte, SKATE_ACCOUNTS, {}, "ganz unten"),
      ] },
    ], "Je höher die Skaterin ist, desto mehr Höhenenergie hat sie. Je schneller sie ist, desto mehr Bewegungsenergie.", "B: H 4, B 4 · C: H 0, B 8. Die Summe ist an jeder Stelle 8 Kästchen."),
  ],
};

const KONTEN_DRAW_ALL: SampleSpec = {
  name: "Konten zeichnen: Skatepark A–E (fünf Stellen)",
  steps: [
    step("Zeichne die Säulen für alle fünf Stellen.", [
      scene({ scene: "skatepark" }),
      { t: "konten", scale: 10, stellen: SKATE.map((s) => drawn(s.mark, s.werte, SKATE_ACCOUNTS)) },
    ], "Die Summe aller Säulen bleibt gleich.", "A: H 8, B 0 · B: H 4, B 4 · C: H 0, B 8 · D: H 4, B 4 · E: H 8, B 0"),
  ],
};

const FEDER = sim("federpendel", "2");
const KONTEN_FEDER: SampleSpec = {
  name: "Konten mit Spannenergie: Federpendel, Stelle 2",
  steps: [
    step("In der Mitte ist die Feder schon etwas gedehnt. Zeichne die drei Säulen an Stelle 2.", [
      scene({ scene: "federpendel", focus: "2" }),
      { t: "konten", scale: 10, sum: true, stellen: [
        shown("1", sim("federpendel", "1"), "ganz oben, Feder entspannt"),
        drawn("2", FEDER, ["H", "B", "S"], { mistakes: [{ values: [4, 4, 0], message: "In der Mitte ist die Feder schon etwas gedehnt – dort steckt auch Spannenergie.", tag: "Spannenergie vergessen", code: "konten.feder-s" }] }, "Mitte, abwärts"),
      ] },
    ], "Die Summe ist wieder 8 Kästchen.", "Mitte: H 4, B 2, S 2."),
  ],
};

const REIB = (pass: number) => sim("skatepark", "C", { friction: true, pass });
const KONTEN_TIEF: SampleSpec = {
  name: "Konten mit thermischer Energie (Reibung) und Σ, Zehntel",
  steps: [
    step("Mit Reibung wird die Bahn ein wenig wärmer. Zeichne die Säulen, wenn die Skaterin zum ersten Mal an Stelle C ist (Zehntel mit − und +).", [
      scene({ scene: "skatepark", friction: true, heatmap: true, focus: "C" }),
      { t: "konten", scale: 10, sum: true, accounts: ["H", "B", "T"], stellen: [
        shown("A", sim("skatepark", "A", { friction: true }), "ganz oben links"),
        drawn("C", REIB(1), ["H", "B", "T"], { snap: 0.1 }, "ganz unten, 1. Mal"),
      ] },
    ], "Die Summe bleibt 8 Kästchen, auch wenn ein wenig thermische Energie dazukommt.", "C: B 7,6 und T 0,4. Die Energie ist nicht verschwunden, sie steckt jetzt in der Umgebung."),
  ],
};

const KUGEL_A = sim("kugelbahn", "A"), KUGEL_D = sim("kugelbahn", "D");
const KONTEN_C: SampleSpec = {
  name: "Konten mit chemischer Energie: Murmelbahn A und D (Skala 15)",
  steps: [
    step("Die Batterie im Sockel liefert die zusätzliche Energie. Zeichne die Säulen für H, B und C an Stelle D (Zehntel mit − und +).", [
      scene({ scene: "kugelbahn", focus: "D" }),
      { t: "konten", scale: 15, sum: true, accounts: ["H", "B", "C"], stellen: [
        shown("A", KUGEL_A, "oben im Loch"),
        drawn("D", KUGEL_D, ["H", "B", "C"], { snap: 0.1 }, "höchster Punkt im Flug"),
      ] },
    ], "Die Summe ist an beiden Stellen 15 Kästchen.", "D: H 8,4 · B 0,6 · C 6 – die Batterie ist um 3 Kästchen kleiner geworden."),
  ],
};

// Szenen mit einmaligem Ablauf (Bogenschuss, Aufziehauto, Fahrrad)
const BOGEN_ACCOUNTS: KontoId[] = ["H", "B", "S", "T"];
const KONTEN_BOGEN: SampleSpec = {
  name: "Konten mit Spannenergie: Bogenschuss A–E",
  steps: [
    step("Der Pfeil wird nach oben geschossen. Zeichne die Säulen für Stelle B und Stelle D und vergleiche sie. Was fällt dir auf?", [
      scene({ scene: "bogen", focus: "B", stops: true }),
      { t: "konten", scale: 8, sum: true, accounts: BOGEN_ACCOUNTS, stellen: [
        shown("A", halb("bogen", "A"), "Bogen gespannt"),
        drawn("B", halb("bogen", "B"), BOGEN_ACCOUNTS, { snap: 0.5 }, "Pfeil verlässt den Bogen"),
        drawn("D", halb("bogen", "D"), BOGEN_ACCOUNTS, { snap: 0.5 }, "fällt, so hoch wie bei B"),
      ] },
    ], "Die Spannenergie des Bogens steckt jetzt im Pfeil. Wie hoch ist der Pfeil? Wie schnell ist er?", "B und D sind gleich: H 3, B 5. Auf gleicher Höhe hat der Pfeil gleich viel Bewegungsenergie, beim Steigen und beim Fallen. Die Summe ist überall 8 Kästchen."),
  ],
};
const AUTO_ACCOUNTS: KontoId[] = ["B", "S", "T"];
const KONTEN_AUTO: SampleSpec = {
  name: "Konten mit Spannenergie und thermischer Energie: Aufziehauto",
  steps: [
    step("Das Auto ist unterwegs und die Feder ist halb leer (Stelle C). Zeichne die Säulen.", [
      scene({ scene: "aufziehauto", focus: "C", stops: true, heatmap: true }),
      { t: "konten", scale: 8, sum: true, accounts: AUTO_ACCOUNTS, stellen: [
        shown("A", halb("aufziehauto", "A"), "Feder aufgezogen"),
        drawn("C", halb("aufziehauto", "C"), AUTO_ACCOUNTS, { snap: 0.5 }, "unterwegs, Feder halb leer"),
      ] },
    ], "Die Feder gibt ihre Spannenergie ab. Ein Teil steckt in der Bewegung, ein Teil ist schon thermische Energie.", "C: B 1, S 4, T 3. Beim Fahren reiben Getriebe und Räder: Die Spannenergie wird zu Bewegungsenergie und zu thermischer Energie."),
  ],
};
const FAHRRAD_ACCOUNTS: KontoId[] = ["H", "B", "T"];
const KONTEN_FAHRRAD: SampleSpec = {
  name: "Konten mit thermischer Energie: Fahrrad bergab und Bremsen, Stelle D",
  steps: [
    step("Das Fahrrad ist unten angekommen und die Bremse wird gezogen (Stelle D). Zeichne die Säulen.", [
      scene({ scene: "fahrrad", focus: "D", stops: true, heatmap: true }),
      { t: "konten", scale: 8, sum: true, accounts: FAHRRAD_ACCOUNTS, stellen: [
        shown("A", halb("fahrrad", "A"), "oben auf dem Hügel"),
        drawn("D", halb("fahrrad", "D"), FAHRRAD_ACCOUNTS, { snap: 0.5 }, "die Bremse wird gezogen"),
      ] },
    ], "Beim Rollen und Bremsen strömt thermische Energie in die Umgebung. Die Summe bleibt 8 Kästchen.", "Die Höhenenergie ist ganz zu Bewegungsenergie geworden, ein Teil davon schon zu thermischer Energie. Die Energie ist nicht verschwunden."),
  ],
};

// ---------------------------------------------------------------------------
// Kästchenstreifen

const LAMPE: SampleSpec = {
  name: "Kästchenstreifen: Glühlampe (20 Kästchen)",
  steps: [
    step("Färbe: 1 Kästchen wird Strahlungsenergie (gelb), der Rest geht als thermische Energie an die Umgebung (rot).", [
      { t: "kaestchen", title: "Glühlampe: 20 Kästchen elektrische Energie", draw: { gap: "kaestchen", n: 20, answer: { strahlung: 1, umgebung: 19 } } },
    ], "Tippe ein Kästchen mehrmals an: gelb, rot, leer.", "Nur 1 von 20 Kästchen wird zu Licht, 19 gehen an die Umgebung."),
  ],
};
const LED: SampleSpec = {
  name: "Kästchenstreifen: LED (3 Kästchen)",
  steps: [
    step("Die LED ist gleich hell. Färbe die 3 Kästchen.", [
      { t: "kaestchen", title: "LED: 3 Kästchen elektrische Energie", draw: { gap: "kaestchen", n: 3, answer: { strahlung: 1, umgebung: 2 } } },
      { t: "text", parts: ["Die Glühlampe braucht ", select(["fast siebenmal so viel", "halb so viel", "genau so viel"], 0), " elektrische Energie wie die LED."] },
    ], "Wie bei der Glühlampe: 1 Kästchen Strahlungsenergie.", "Bei der LED gehen nur 2 von 3 Kästchen an die Umgebung."),
  ],
};
const STREIFEN_ZEIGEN: SampleSpec = {
  name: "Kästchenstreifen zeigen (gegebene Färbung)",
  steps: [
    step("Wie viele Kästchen gehen bei der Glühlampe an die Umgebung?", [
      { t: "kaestchen", title: "Glühlampe", cells: ["strahlung", ...Array.from({ length: 19 }, () => "umgebung" as const)] },
      { t: "text", parts: ["An die Umgebung: ", { gap: "number", answer: 19, unit: "Kästchen" }] },
    ], "Zähle die roten Kästchen.", "19 rote Kästchen."),
  ],
};

// ---------------------------------------------------------------------------
// Bewegungsszenen (je Szene eine Aufgabe; die letzte mit mitlaufenden Konten)

const maxStop = (scene: SceneId) => {
  const marks = sceneInfo(scene).marks;
  return { options: marks.map((m) => `Stelle ${m.name}`), scene: marks };
};
const sceneSample = (name: string, node: Omit<BewegungContent, "t">, question: string, answerMark: string, explanation: string): SampleSpec => {
  const m = maxStop(node.scene);
  return { name, steps: [step(question, [scene(node), { t: "text", parts: ["Das ist ", select(m.options, m.scene.findIndex((x) => x.name === answerMark)), "."] }], "Spiele die Szene ab und halte an den Stellen an.", explanation)] };
};

const SCENES: SampleSpec[] = [
  sceneSample("Bewegung: Skatepark", { scene: "skatepark", stops: true }, "An welcher Stelle fährt die Skaterin am schnellsten?", "C", "Ganz unten ist die Bewegungsenergie am größten."),
  sceneSample("Bewegung: Skatepark mit Reibung und Wärmebild", { scene: "skatepark", friction: true, heatmap: true }, "Wo ist die Skaterin am höchsten?", "A", "Ganz oben links, bevor sie losfährt."),
  sceneSample("Bewegung: Fadenpendel", { scene: "pendel" }, "An welcher Stelle hat die Kugel die meiste Höhenenergie?", "A", "Ganz links ist die Kugel am höchsten (wie ganz rechts)."),
  sceneSample("Bewegung: Flummi", { scene: "flummi", focus: "4" }, "Bei welcher Stelle ist der Flummi am stärksten zusammengedrückt?", "4", "Dort steckt die Energie als Spannenergie im Ball."),
  sceneSample("Bewegung: Trampolin", { scene: "trampolin", friction: true }, "Wo ist das Sprungtuch am stärksten gedehnt?", "4", "Am tiefsten Punkt."),
  sceneSample("Bewegung: Federpendel", { scene: "federpendel" }, "Wo ist die Feder entspannt?", "1", "Ganz oben."),
  sceneSample("Bewegung: Achterbahn mit Looping (Starthöhe wählbar)", { scene: "achterbahn", startHeight: 8, startAdjust: true }, "Wo ist der Wagen oben im Looping?", "C", "Stelle C liegt oben im Looping."),
  sceneSample("Bewegung: Murmelbahn mit Batterie", { scene: "kugelbahn", inside: true, showKonten: true }, "An welcher Stelle bekommt die Murmel den Schubs?", "B", "Unten am Magneten."),
  sceneSample("Bewegung: Bogenschuss", { scene: "bogen", stops: true }, "An welcher Stelle hat der Pfeil die meiste Höhenenergie?", "C", "Im höchsten Punkt ist die ganze Energie Höhenenergie."),
  sceneSample("Bewegung: Aufziehauto mit Wärmebild", { scene: "aufziehauto", heatmap: true }, "An welcher Stelle steckt die meiste Energie als Spannenergie in der Feder?", "A", "Am Anfang ist die Feder ganz aufgezogen."),
  sceneSample("Bewegung: Fahrrad bergab", { scene: "fahrrad", heatmap: true }, "Wo hat das Fahrrad die meiste Höhenenergie?", "A", "Oben auf dem Hügel."),
  sceneSample("Bewegung mit mitlaufenden Konten (Skatepark)", { scene: "skatepark", showKonten: true, friction: true, stops: true }, "An welcher Stelle ist das Konto für Bewegungsenergie am größten?", "C", "Ganz unten, solange noch kaum Reibung gewirkt hat."),
];

// ---------------------------------------------------------------------------
// Energiekette bauen (kettenbau)

const karte = (id: string) => ALLE_KARTEN.find((k) => k.id === id)!;
const kettenSample = (name: string, instruction: string, plan: Plan, hinweise: string[] = []): SampleSpec => {
  const gap = gapVon(plan, () => 0);
  if (!gap) throw new Error("Beispiel ohne Lösung: " + name);
  return {
    name,
    steps: [step(instruction, [{ t: "kettenbau", startText: plan.startText, zielText: plan.zielText, ...(hinweise.length ? { hinweise } : {}), draw: gap }],
      "Frage dich an jeder Stelle: Welche Energie kommt hier an? Das Gerät muss genau diese Energieart aufnehmen.", "Jedes Gerät nimmt auf, was das Gerät davor abgibt.")],
  };
};
const KETTE_1: SampleSpec = kettenSample("Energiekette bauen, Stufe 1: ein freier Platz, Pfeile beschriften sich selbst", "Baue die Energiekette: Lege die passende Karte auf den leeren Platz.", {
  start: "bewegung", ziel: "strahlung", places: 2, fest: [null, "gluehlampe"], pfeile: "auto", demo: "zug",
  startText: "Du drehst an einer Kurbel.", zielText: "Am Ende soll es hell werden.", karten: ["generator", "pumpe", "solarzelle", "gluehlampe"].map(karte),
});
const KETTE_2: SampleSpec = kettenSample("Energiekette bauen, Stufe 2: zwei freie Plätze, Pfeile selbst beschriften", "Baue die Energiekette: Lege die Karten auf die leeren Plätze und beschrifte die Pfeile.", {
  start: "strahlung", ziel: "bewegung", places: 2, pfeile: "kind", startText: "Die Sonne scheint.", zielText: "Am Ende soll sich etwas drehen.",
  karten: ["solarzelle", "motor", "generator", "led", "feder"].map(karte),
}, ["Karten mit Doppelrand sind Speicher, die anderen Karten sind Wandler."]);
const KETTE_3A: SampleSpec = kettenSample("Energiekette bauen, Stufe 3: Speicher in der Mitte (Doppelplatz)", "Baue die Energiekette: Der Speicher gehört auf den Doppelplatz, danach beschriftest du die Pfeile.", {
  start: "strahlung", ziel: "strahlung", places: 4, doppel: 1, pfeile: "kind", demo: "speicher", startText: "Tagsüber scheint die Sonne.", zielText: "Am Ende soll es hell werden.",
  karten: [karte("solarzelle"), AKKU, karte("led"), karte("generator"), karte("feder"), karte("lautsprecher")],
}, ["Karten mit Doppelrand sind Speicher, die anderen Karten sind Wandler."]);
const KETTE_3B: SampleSpec = kettenSample("Energiekette bauen, Stufe 3: höchstens zwei Wandler, ein Platz bleibt leer", "Baue die Energiekette mit höchstens zwei Wandlern und beschrifte die Pfeile.", {
  start: "thermisch", ziel: "elektrisch", places: 3, leer: 1, maxWandler: 2, pfeile: "kind", startText: "Heiße Luft steigt auf.", zielText: "Am Ende soll Strom fließen.",
  karten: ["windraedchen", "generator", "herdplatte", "motor", "pumpe", "muskel"].map(karte),
}, ["Ein Platz darf leer bleiben."]);

// ---------------------------------------------------------------------------
// Größe mit Einheit

const GROESSE: SampleSpec = {
  name: "Größe mit Einheit: Geschwindigkeit",
  steps: [
    step("Ein Radfahrer fährt 36 km in 2 Stunden. Gib seine Geschwindigkeit an.", [
      { t: "groesse", draw: { gap: "groesse", answer: 18, unit: "km/h", label: "$v =$", units: ["km/h", "m/s", "km", "h", "m/s²"] } },
    ], "Geschwindigkeit ist Weg durch Zeit.", "v = 36 km : 2 h = 18 km/h (das sind 5 m/s)."),
    step("Rechne in Meter pro Sekunde um.", [
      { t: "groesse", draw: { gap: "groesse", answer: 5, unit: "m/s", unitMode: "exact", label: "$v =$", units: ["m/s", "km/h"] } },
    ], "1 m/s = 3,6 km/h.", "18 km/h : 3,6 = 5 m/s."),
  ],
};

// ---------------------------------------------------------------------------
// Formel umstellen (formel-umstellen) und Rechenschema Gegeben, Gesucht, Formel, Rechnung, Antwort (ggfra)

/** Formelzeichen und Gleichungen gesetzt (kursiv): "P = U · I" gibt $P = U \cdot I$ */
const fm = (text: string) => gleichungMath(text);
const umstellen = (formel: string, ziel: string, answer: string, symbols: string[], hint: string, explanation: string): Step =>
  step(`Stelle ${fm(formel)} nach ${fm(ziel)} um.`, [{ t: "umstellen", draw: { gap: "umstellen", formel, ziel, answer, symbols } }], hint, explanation);

const UMSTELLEN: SampleSpec = {
  name: "Formel umstellen: P = U · I bis E_kin = ½ · m · v²",
  steps: [
    umstellen("P = U · I", "I", "P/U", ["P", "U", "I"], `Teile beide Seiten durch ${fm("U")}.`, `${fm("P : U = (U · I) : U = I")}, also ${fm("I = P : U")}.`),
    umstellen("ρ = m : V", "V", "m/ρ", ["ρ", "m", "V"], `Multipliziere beide Seiten mit ${fm("V")}, dann teile durch ${fm("ρ")}.`, `${fm("ρ · V = m")}, also ${fm("V = m : ρ")}.`),
    umstellen("E_kin = ½ · m · v²", "v", "sqrt(2*E_kin/m)", ["E_kin", "m", "v"], `Erst mit 2 malnehmen und durch ${fm("m")} teilen, zuletzt die Wurzel ziehen.`, `${fm("2 · E_kin : m = v²")}, also ${fm("v = sqrt(2 · E_kin : m)")}.`),
    umstellen("s = ½ · a · t² + v₀ · t", "v₀", "(s-a*t^2/2)/t", ["s", "a", "t", "v₀"], `Bringe erst das Glied mit ${fm("a")} auf die andere Seite, dann teile durch ${fm("t")}.`, `${fm("s - ½ · a · t² = v₀ · t")}, also ${fm("v₀ = (s - ½ · a · t²) : t")}.`),
  ],
};

/** feste Zufallsfolge für die Beispiele */
const rngFest = (): (() => number) => { let x = 7; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };

export const GGFRA_SPECS: Record<1 | 2 | 3, GgfraSpec> = {
  1: {
    aufgabe: "Ein Föhn hat eine Leistung von 1800 W und liegt an 230 V. Wie groß ist die Stromstärke?",
    stufe: 1,
    gegeben: [{ symbol: "P", name: "Leistung", wert: 1800, einheit: "W" }, { symbol: "U", name: "Spannung", wert: 230, einheit: "V" }],
    gesucht: { symbol: "I", name: "Stromstärke", einheit: "A", units: ["A", "V", "W"] },
    formel: { gleichung: "P = U · I", links: "P", rechts: "U*I", symbols: ["P", "U", "I"], umgestellt: "P/U", falsche: [] },
    antwort: "Die Stromstärke im Föhn beträgt {wert}.",
  },
  2: {
    aufgabe: "Ein Handy-Ladegerät liefert 5 V und 2000 mA. Welche Leistung hat es?",
    stufe: 2,
    gegeben: [{ symbol: "U", name: "Spannung", wert: 5, einheit: "V" }, { symbol: "I", name: "Stromstärke", wert: 2000, einheit: "mA" }],
    gesucht: { symbol: "P", name: "Leistung", einheit: "W", units: ["W", "J", "A", "mA"] },
    formel: {
      gleichung: "P = U · I", links: "P", rechts: "U*I", symbols: ["P", "U", "I"],
      falsche: [{ gleichung: "P = U : I", grund: "Bei der Leistung werden Spannung und Stromstärke multipliziert, nicht geteilt." }, { gleichung: "U = P · I", grund: "In dieser Formel steht die Spannung links. Gesucht ist aber die Leistung." }, "I = P · U"],
    },
    antwort: "Das Ladegerät hat eine Leistung von {wert}.",
  },
  3: {
    aufgabe: "Ein Ball der Masse 0,4 kg hat 20 J Bewegungsenergie. Wie schnell ist er?",
    stufe: 3,
    gegeben: [{ symbol: "E_kin", name: "Bewegungsenergie", wert: 20, einheit: "J" }, { symbol: "m", name: "Masse", wert: 0.4, einheit: "kg" }],
    gesucht: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", units: ["m/s", "km/h", "m/s²", "J"] },
    formel: {
      gleichung: "E_kin = ½ · m · v²", links: "E_kin", rechts: "m*v^2/2", symbols: ["E_kin", "m", "v"], umgestellt: "sqrt(2*E_kin/m)",
      falsche: [{ gleichung: "E_kin = m · g · h", grund: "Das ist die Formel für die Höhenenergie. Der Ball hat aber Bewegungsenergie." }, "E_kin = m · v", "P = E : t"],
    },
    antwort: "Der Ball fliegt mit {wert}.",
  },
};
const ggfraSample = (stufe: 1 | 2 | 3): SampleSpec => { const a = ggfra(GGFRA_SPECS[stufe], rngFest()); return { name: `Rechenschema (Gegeben, Gesucht, Formel, Rechnung, Antwort), Stufe ${stufe}`, intro: a.intro, steps: a.steps }; };

// ---------------------------------------------------------------------------
// Messreihen auswerten (messreihe.ts): gleichförmige Bewegung, Federkraft, freier Fall (Linearisieren mit t²), Entladung (ln)

export const MESSREIHE_SPECS: MessreiheSpec[] = [
  {
    aufgabe: "Ein Spielzeugauto fährt gleichmäßig über den Tisch. Du misst für acht Zeiten den zurückgelegten Weg. Bestimme aus den Messwerten die Geschwindigkeit des Autos.",
    stufe: 1,
    x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "s", name: "Weg", einheit: "m" },
    xs: [1, 2, 3, 4, 5, 6, 7, 8], modell: "proportional", params: [2.4],
    steigung: { einheit: "m/s", units: ["m/s", "m/s²", "m", "s"] },
    deutung: {
      richtig: "Die Steigung ist die Geschwindigkeit des Autos: Sie sagt, wie viele Meter das Auto in jeder Sekunde zurücklegt.",
      falsch: ["Die Steigung ist die Beschleunigung des Autos: Sie sagt, wie schnell das Auto immer schneller wird.", "Die Steigung ist der Weg, den das Auto insgesamt zurücklegt.", "Die Steigung ist die Zeit, die das Auto unterwegs ist."],
    },
  },
  {
    aufgabe: "Du hängst Wägestücke an eine Schraubenfeder und misst, um wie viel die Feder sich dehnt. Bestimme aus den Messwerten die Federkonstante.",
    stufe: 2,
    x: { symbol: "Δl", name: "Dehnung", einheit: "cm" }, y: { symbol: "F", name: "Kraft", einheit: "N" },
    xs: [1, 2, 3, 4, 5, 6, 7, 8], modell: "proportional", params: [0.4],
    steigung: { einheit: "N/cm", units: ["N/cm", "N/m", "N", "cm"] },
    deutung: {
      richtig: "Die Steigung ist die Federkonstante: Sie sagt, wie viel Kraft nötig ist, um die Feder um 1 cm zu dehnen.",
      falsch: ["Die Steigung ist die Masse der Wägestücke.", "Die Steigung ist die Länge der Feder ohne Last.", "Die Steigung ist die Kraft, bei der die Feder reißt."],
    },
  },
  {
    aufgabe: "Du lässt eine Kugel fallen und misst für sieben Fallzeiten den Weg, den sie zurückgelegt hat. Bestimme aus den Messwerten die Fallbeschleunigung.",
    stufe: 3,
    x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "s", name: "Weg", einheit: "m" },
    xs: [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], modell: "quadratisch", params: [4.905],
    steigung: { einheit: "m/s²", units: ["m/s²", "m/s", "m", "s²"] },
    ergebnis: { symbol: "g", name: "Fallbeschleunigung", einheit: "m/s²", aus: (steigung) => 2 * steigung, formel: "$g = 2 \\cdot m$" },
    deutung: {
      frage: "Was bedeutet die Steigung der Ausgleichsgeraden?",
      richtig: "Die Steigung ist die Hälfte der Fallbeschleunigung, denn es gilt $s = \\frac{1}{2} \\cdot g \\cdot t^{2}$.",
      falsch: ["Die Steigung ist die Geschwindigkeit der Kugel beim Aufprall.", "Die Steigung ist die Fallhöhe.", "Die Steigung ist die Fallzeit."],
    },
  },
  {
    aufgabe: "Ein Kondensator wird über einen Widerstand entladen. Du misst alle 2 Sekunden die Stromstärke. Bestimme aus den Messwerten die Zeitkonstante der Entladung.",
    stufe: 3,
    x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "I", name: "Stromstärke", einheit: "mA" },
    xs: [0, 2, 4, 6, 8, 10], modell: "exponentiell", params: [8, -0.25],
    steigung: { einheit: "1/s", units: ["1/s", "s", "mA", "mA/s"] },
    ergebnis: { symbol: "τ", name: "Zeitkonstante", einheit: "s", aus: (steigung) => -1 / steigung, formel: "$\\tau = -\\frac{1}{m}$" },
    deutung: {
      frage: "Was bedeutet die Steigung von $\\ln(I)$ gegen $t$?",
      richtig: "Die Steigung ist der negative Kehrwert der Zeitkonstante: Je steiler die Gerade fällt, desto schneller entlädt sich der Kondensator.",
      falsch: ["Die Steigung ist die Stromstärke am Anfang der Entladung.", "Die Steigung ist die Spannung am Kondensator.", "Die Steigung ist die Ladung, die den Kondensator verlässt."],
    },
  },
];
const messreiheSample = (spec: MessreiheSpec, nr: number): SampleSpec => { const a = messreihe(spec, rngFest()); return { name: `Messreihe auswerten ${nr}: ${spec.y.name} gegen ${spec.x.name}, Stufe ${spec.stufe}`, intro: a.intro, steps: a.steps }; };

// ---------------------------------------------------------------------------
// Messgeräte ablesen (skala.ts): jedes Gerät in einer Stufe, dazu die schweren Stufen von Zeiger, Lineal und Oszilloskop

export const SKALA_SPECS: SkalaSpec[] = [
  { art: "zeiger", stufe: 1 }, { art: "zeiger", stufe: 3 }, { art: "thermometer", stufe: 2 }, { art: "thermometer", stufe: 3, eingabe: "zahl" },
  { art: "messzylinder", stufe: 3 }, { art: "kraftmesser", stufe: 2 }, { art: "lineal", stufe: 1 }, { art: "lineal", stufe: 3 },
  { art: "messschieber", stufe: 3 }, { art: "oszilloskop", stufe: 1 }, { art: "oszilloskop", stufe: 2 }, { art: "oszilloskop", stufe: 3 },
];
const ARTNAME: Record<SkalaSpec["art"], string> = { zeiger: "Zeigerinstrument", thermometer: "Thermometer", messzylinder: "Messzylinder", kraftmesser: "Kraftmesser", lineal: "Lineal", messschieber: "Messschieber", oszilloskop: "Oszilloskop" };
const skalaSample = (spec: SkalaSpec): SampleSpec => { const a = skalaAblesen(spec, rngFest()); return { name: `Messgerät ablesen: ${ARTNAME[spec.art]}, Stufe ${spec.stufe}${spec.eingabe === "zahl" ? ", Zahlenfeld" : ""}`, intro: a.intro, steps: a.steps }; };

// ---------------------------------------------------------------------------
// Steigung und Fläche deuten (steigungFlaeche.ts): t-v, t-I, F-s, t-P, t-s

const TV = { x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 2 } };
export const SF_SPECS: SteigungFlaecheSpec[] = [
  {
    aufgabe: "Das Diagramm zeigt die Geschwindigkeit eines Radfahrers, der gleichmäßig fährt.", stufe: 1, art: "flaeche", ...TV,
    ergebnis: { symbol: "s", name: "Weg", einheit: "m", units: ["m", "m/s", "s", "J"] },
    deutung: { richtig: "Die Fläche ist der Weg, den der Radfahrer zurücklegt.", falsch: ["Die Fläche ist die Beschleunigung des Radfahrers.", "Die Fläche ist die Zeit, die der Radfahrer unterwegs ist.", "Die Fläche ist die Geschwindigkeit am Ende der Fahrt."] },
  },
  {
    aufgabe: "Das Diagramm zeigt die Geschwindigkeit eines Zuges beim Anfahren und beim gleichmäßigen Fahren.", stufe: 2, art: "flaeche", ...TV,
    ergebnis: { symbol: "s", name: "Weg", einheit: "m", units: ["m", "m/s", "s", "J"] },
    deutung: { richtig: "Die Fläche ist der Weg, den der Zug zurücklegt.", falsch: ["Die Fläche ist die Beschleunigung des Zuges.", "Die Fläche ist die Höchstgeschwindigkeit des Zuges.", "Die Fläche ist die Zeit der Fahrt."] },
  },
  {
    aufgabe: "Das Diagramm zeigt eine Fahrt: anfahren, gleichmäßig fahren und bremsen.", stufe: 3, art: "flaeche", ...TV,
    ergebnis: { symbol: "s", name: "Weg", einheit: "m", units: ["m", "m/s", "s", "J"] }, mittel: { symbol: "v_m", name: "mittlere Geschwindigkeit", einheit: "m/s" },
    deutung: { richtig: "Die gesamte Fläche ist der Weg der ganzen Fahrt.", falsch: ["Die gesamte Fläche ist die mittlere Beschleunigung.", "Die gesamte Fläche ist die Dauer der Fahrt.", "Die gesamte Fläche ist die größte Geschwindigkeit."] },
  },
  {
    aufgabe: "Durch eine Lampe fließt ein Strom. Das Diagramm zeigt die Stromstärke.", stufe: 2, art: "flaeche",
    x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 2 }, y: { symbol: "I", name: "Stromstärke", einheit: "A", schritt: 0.5 },
    ergebnis: { symbol: "Q", name: "Ladung", einheit: "C", units: ["C", "A", "s", "J"] },
    deutung: { richtig: "Die Fläche ist die Ladung, die durch die Lampe geflossen ist.", falsch: ["Die Fläche ist die Spannung an der Lampe.", "Die Fläche ist der Widerstand der Lampe.", "Die Fläche ist die Leistung der Lampe."] },
  },
  {
    aufgabe: "Eine Feder wird gespannt. Das Diagramm zeigt, wie die Kraft mit dem Weg wächst.", stufe: 2, art: "flaeche",
    x: { symbol: "s", name: "Weg", einheit: "m", schritt: 0.5 }, y: { symbol: "F", name: "Kraft", einheit: "N", schritt: 10 },
    ergebnis: { symbol: "W", name: "Arbeit", einheit: "J", units: ["J", "N", "m", "W"] },
    deutung: { richtig: "Die Fläche ist die Arbeit, die beim Spannen verrichtet wird.", falsch: ["Die Fläche ist die Federhärte.", "Die Fläche ist die Kraft am Ende.", "Die Fläche ist die Leistung beim Spannen."] },
  },
  {
    aufgabe: "Ein Heizlüfter wird ein- und ausgeschaltet. Das Diagramm zeigt seine Leistung.", stufe: 3, art: "flaeche",
    x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 10 }, y: { symbol: "P", name: "Leistung", einheit: "W", schritt: 200 },
    ergebnis: { symbol: "E", name: "Energie", einheit: "J", units: ["J", "W", "s", "N"] },
    deutung: { richtig: "Die Fläche ist die Energie, die der Heizlüfter umgesetzt hat.", falsch: ["Die Fläche ist die Spannung am Heizlüfter.", "Die Fläche ist die Stromstärke im Heizlüfter.", "Die Fläche ist die Höchstleistung des Heizlüfters."] },
  },
  {
    aufgabe: "Das Diagramm zeigt die Geschwindigkeit eines Autos, das gleichmäßig beschleunigt.", stufe: 1, art: "steigung", ...TV,
    ergebnis: { symbol: "a", name: "Beschleunigung", einheit: "m/s²", units: ["m/s²", "m/s", "m", "s"] },
    deutung: { richtig: "Die Steigung ist die Beschleunigung: Sie sagt, wie viel die Geschwindigkeit in jeder Sekunde zunimmt.", falsch: ["Die Steigung ist der Weg, den das Auto zurücklegt.", "Die Steigung ist die Geschwindigkeit am Anfang.", "Die Steigung ist die Zeit der Fahrt."] },
  },
  {
    aufgabe: "Eine Feder wird gedehnt. Das Diagramm zeigt die Kraft in Abhängigkeit vom Weg.", stufe: 2, art: "steigung",
    x: { symbol: "s", name: "Weg", einheit: "m", schritt: 0.05 }, y: { symbol: "F", name: "Kraft", einheit: "N", schritt: 2 },
    ergebnis: { symbol: "D", name: "Federhärte", einheit: "N/m", units: ["N/m", "N", "m", "J"] },
    deutung: { richtig: "Die Steigung ist die Federhärte: Sie sagt, wie viel Kraft für einen Meter Dehnung nötig ist.", falsch: ["Die Steigung ist die Arbeit beim Spannen.", "Die Steigung ist die Länge der Feder.", "Die Steigung ist die Masse am Ende der Feder."] },
  },
  {
    aufgabe: "Das Diagramm zeigt den Weg eines Wagens, der erst schneller und dann langsamer wird.", stufe: 3, art: "steigung",
    x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "s", name: "Weg", einheit: "m", schritt: 5 },
    ergebnis: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", units: ["m/s", "m/s²", "m", "s"] },
    deutung: { frage: "Was bedeutet die Steigung eines Weg-Zeit-Graphen?", richtig: "Die Steigung ist die Geschwindigkeit in diesem Abschnitt.", falsch: ["Die Steigung ist die Beschleunigung in diesem Abschnitt.", "Die Steigung ist der gesamte Weg.", "Die Steigung ist die Zeit des Abschnitts."] },
  },
];
const sfSample = (spec: SteigungFlaecheSpec, nr: number): SampleSpec => { const a = steigungFlaeche(spec, rngFest()); return { name: `${spec.art === "flaeche" ? "Fläche" : "Steigung"} deuten ${nr}: ${spec.y.name} gegen ${spec.x.name}, Stufe ${spec.stufe}`, intro: a.intro, steps: a.steps }; };

// ---------------------------------------------------------------------------
// Diagramme ineinander überführen (diagrammUmwandeln.ts): Art je Abschnitt wählen (Stufe 1, 2) oder den Graphen mit Anfassern zeichnen (Stufe 3)

export const UMWANDELN_SPECS: UmwandelnSpec[] = [
  { paar: "s-v", stufe: 1 }, { paar: "s-v", stufe: 2 }, { paar: "s-v", stufe: 3 }, { paar: "v-s", stufe: 2 }, { paar: "v-s", stufe: 3 },
  { paar: "v-s", stufe: 3, krumm: true }, { paar: "v-a", stufe: 3 }, { paar: "a-v", stufe: 3 }, { paar: "phi-u", stufe: 3 }, { paar: "q-i", stufe: 2 },
];
const umwandelnSample = (spec: UmwandelnSpec): SampleSpec => { const a = diagrammUmwandeln(spec, rngFest()); return { name: `Diagramm umwandeln ${spec.paar}${spec.krumm ? " gekrümmt" : ""}, Stufe ${spec.stufe}`, intro: a.intro, steps: a.steps }; };

export const PHYSIK_SAMPLE_SPECS: SampleSpec[] = [
  GROESSE, UMSTELLEN, ggfraSample(1), ggfraSample(2), ggfraSample(3),
  ...MESSREIHE_SPECS.map((spec, i) => messreiheSample(spec, i + 1)),
  ...SKALA_SPECS.map(skalaSample),
  ...SF_SPECS.map((spec, i) => sfSample(spec, i + 1)),
  ...UMWANDELN_SPECS.map(umwandelnSample),
  ...ZEICHNEN_SAMPLE_SPECS,
  ...SCHALTPLAN_SAMPLE_SPECS,
  ...STRAHLENGANG_SAMPLE_SPECS,
  ...KLEIN_SAMPLE_SPECS,
  ...LADUNG_SAMPLE_SPECS,
  ...KREIS_SAMPLE_SPECS,
  ...SIM_SAMPLE_SPECS,
  KETTE_1, KETTE_2, KETTE_3A, KETTE_3B,
  KONTEN_SHOW, KONTEN_DRAW_SKATE, KONTEN_DRAW_ALL, KONTEN_FEDER, KONTEN_TIEF, KONTEN_C, KONTEN_BOGEN, KONTEN_AUTO, KONTEN_FAHRRAD,
  LAMPE, LED, STREIFEN_ZEIGEN,
  ...SCENES,
];
