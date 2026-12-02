// Kapitel „Energie“ (Physik Klasse 7), zwei KI-Freitextaufgaben mit ganzen Sätzen (Plan: docs/physik/PLAN-FREITEXT-KI.md):
//   satz-wandler       „Sag es in einem Satz“ (Abschnitt 1.2): Welche Energie nimmt ein Gerät auf, in welche wandelt es sie um?
//   energie-geblieben  „Wo ist die Energie geblieben?“ (Abschnitt 1.5): Nach einer Bewegung steckt die Energie als thermische Energie in der Umgebung.
// Die KI zieht nur Merkmale aus dem Satz, der Server vergleicht mit der Musterlösung (physik/satz-wissen.ts). Ohne KI: Satzbausteine zum Antippen.
import { ENERGY_FORMS, energyName } from "../physik/energie";
import { geraetVonKennung } from "../physik/geraete-wissen";
import { istWaermeSzene, musterSatz, musterVon, SZENEN, szeneVonKennung, type Bausteine, type OrtArt, type OrtWahl, type SatzAufgabe, type WandlerMuster } from "../physik/satz-wissen";
import type { BlockDef, Content, EnergyForm, KisatzGap, Level, Rng } from "../types";
import { G, boxOf, line, listWords, pick, sample, shuffled, step, text } from "./util-energie";

type Gen = ReturnType<BlockDef["generate"]>;

/** Die ersten Zufallszahlen aufeinanderfolgender Startwerte hängen zusammen: einige verwerfen (wie energie-8-nennen.ts) */
const WARM = 13;
const E = energyName;
const FORMEN8: readonly EnergyForm[] = ENERGY_FORMS.filter((f) => f !== "kern");
const DET = { m: "der", f: "die", n: "das" } as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ===========================================================================
// A „Sag es in einem Satz“

/** Bilder, die es unter public/bilder gibt (Kennung des Geräts → Bildname) */
export const BILD_ZU_GERAET: Record<string, string> = {
  foehn: "foehn", wasserkocher: "wasserkocher", buegeleisen: "buegeleisen", toaster: "toaster", heizluefter: "heizluefter", mixer: "mixer", akkuschrauber: "akkuschrauber",
  elektroauto: "elektroauto", taschenlampe: "taschenlampe", radio: "radio", fernseher: "fernseher", gluehlampe: "gluehlampe", led: "led", lautsprecher: "lautsprecher-ab",
  fahrraddynamo: "fahrraddynamo", generator: "generator", elektromotor: "elektromotor", automotor: "automotor", gasherd: "gasherd", turbine: "turbine",
  windrad: "windkraftanlage", mikrofon: "mikrofon", pflanze: "pflanze", kurbeltaschenlampe: "kurbeltaschenlampe", tuerklingel: "tuerklingel", lagerfeuer: "lagerfeuer", solarzelle: "solar",
  ventilator: "ventilator", glocke: "glocke",
  backofen: "backofen", bohrmaschine: "bohrmaschine", dampflok: "dampflok", elektroherd: "elektroherd", gong: "gong", heizdecke: "heizdecke", hupe: "hupe", kaffeemaschine: "kaffeemaschine",
  pumpe: "elektropumpe", staubsauger: "staubsauger", strassenlaterne: "strassenlaterne", tauchsieder: "tauchsieder", waffeleisen: "waffeleisen", waschmaschine: "waschmaschine",
  wasserkraftwerk: "wasserkraftwerk", wecker: "wecker",
};
/** Geräte, die schon vor den Seitenbildern ein Bild hatten: ihr Text neben dem Bild zählt nicht zum Fingerabdruck (er stand früher nicht da) */
const FRUEHER_MIT_BILD: ReadonlySet<string> = new Set(["foehn", "wasserkocher", "buegeleisen", "toaster", "heizluefter", "mixer", "akkuschrauber", "elektroauto", "taschenlampe", "radio", "fernseher", "gluehlampe", "led", "lautsprecher",
  "fahrraddynamo", "generator", "elektromotor", "automotor", "gasherd", "turbine", "windrad", "mikrofon", "pflanze", "kurbeltaschenlampe", "tuerklingel", "lagerfeuer", "solarzelle"]);

/** Stufe 1: elektrische Energie hinein, ein Ziel */
export const WANDLER_1 = ["wasserkocher", "buegeleisen", "toaster", "heizdecke", "tauchsieder", "waffeleisen", "elektroherd", "backofen", "kaffeemaschine", "taschenlampe", "gluehlampe", "led",
  "strassenlaterne", "lautsprecher", "radio", "tuerklingel", "wecker", "hupe", "ventilator", "elektromotor", "mixer", "akkuschrauber", "bohrmaschine", "staubsauger", "elektroauto"] as const;
/** Stufe 2: andere Aufnahme (Gas, Bewegung, Sonne …) oder zwei Ziele; hier liegt der Dreher „Richtung vertauscht“ nahe */
export const WANDLER_2 = ["gasherd", "automotor", "fahrraddynamo", "kurbeltaschenlampe", "generator", "windrad", "solarzelle", "turbine", "pflanze", "pumpe", "mikrofon", "gong", "glocke",
  "foehn", "waschmaschine", "lagerfeuer", "dampflok", "wasserkraftwerk"] as const;
/** Stufe 3: dazu sagen, was nebenbei an die Umgebung geht (nur Geräte mit Energie an die Umgebung) */
export const WANDLER_3 = ["gluehlampe", "led", "taschenlampe", "ventilator", "mixer", "akkuschrauber", "bohrmaschine", "staubsauger", "elektroauto", "elektromotor", "foehn", "lautsprecher",
  "fahrraddynamo", "generator", "windrad", "solarzelle", "kurbeltaschenlampe", "pumpe", "pflanze", "automotor"] as const;

function formPool(rng: Rng, richtig: readonly EnergyForm[], menge: number): EnergyForm[] {
  const rest = FORMEN8.filter((f) => !richtig.includes(f));
  return shuffled(rng, [...richtig, ...sample(rng, rest, Math.max(0, menge - richtig.length))]);
}

function wandlerBausteine(rng: Rng, m: WandlerMuster): Bausteine {
  return {
    art: "wandler",
    aufnahme: formPool(rng, [m.eingang], 4),
    abgabe: formPool(rng, m.ziel, Math.max(5, m.ziel.length + 3)),
    ...(m.mitUmgebung ? { umgebung: formPool(rng, m.umgebung, Math.max(4, m.umgebung.length + 2)) } : {}),
  };
}

const AKK = { m: "den", f: "die", n: "das" } as const;

/** Alle Stufen: nennt nur die Rolle (Energiewandler), nie die Formulierung („nimmt auf“, „gibt ab“); Stufe 3 sagt zusätzlich, dass auch die Abgabe an die Umgebung gefragt ist */
function auftragWandlerKurz(rng: Rng, m: WandlerMuster): string {
  const akk = `${AKK[m.genus]} ${m.name}`;
  const nom = `${DET[m.genus]} ${m.name}`;
  const um = m.mitUmgebung ? " Sag auch, was dabei an die Umgebung abgegeben wird." : "";
  const varianten = [
    `Beschreibe ${akk} in einem Satz als Energiewandler.${um}`,
    `Schreib einen Satz, der ${akk} als Energiewandler beschreibt.${um}`,
    `Wie arbeitet ${nom} als Energiewandler? Antworte in einem Satz.${um}`,
  ];
  return pick(rng, varianten);
}

function satzWandler(level: Level, rng: Rng): Gen {
  for (let i = 0; i < WARM; i++) rng();
  const kennung = pick(rng, level === 1 ? WANDLER_1 : level === 2 ? WANDLER_2 : WANDLER_3);
  const aufgabe: SatzAufgabe = { art: "wandler", kennung, ...(level === 3 ? { mitUmgebung: true } : {}) };
  const m = musterVon(aufgabe) as { art: "wandler" } & WandlerMuster;
  const g = geraetVonKennung(kennung)!;
  const draw: KisatzGap = { gap: "kisatz", aufgabe, bausteine: wandlerBausteine(rng, m) };
  const bild = BILD_ZU_GERAET[kennung];
  // Bild in einem Kärtchen neben dem Namen des Geräts (wie in den anderen Übungen); ohne Bild nur der Name.
  // Stand der Name früher nicht neben einem Bild, zählt er nicht zum Fingerabdruck (keyAs: []), das Bild nie.
  const inhalt: Content[] = [];
  const name = text(`${cap(DET[m.genus])} ${m.name}`);
  if (bild) {
    inhalt.push({ t: "image", src: `/bilder/${bild}.webp`, alt: g.name, side: true, width: 120, keyAs: [] } as unknown as Content);
    inhalt.push(FRUEHER_MIT_BILD.has(kennung) ? ({ ...name, keyAs: [] } as Content) : name);
  } else inhalt.push(name);
  inhalt.push({ t: "kisatz", draw });
  const box = boxOf({ name: m.name, picture: bild ?? "" }, m.mitUmgebung && m.umgebung.length ? { env: [...m.umgebung] } : {});
  const fluss: Content = { t: "flow", animate: "always", chain: [m.eingang, box, m.ziel.length === 1 ? m.ziel[0] : [...m.ziel]] };
  const w = `${DET[m.genus]} ${m.name}`;
  const aufgabeSchritt = step(
    auftragWandlerKurz(rng, m),
    inhalt,
    "Was geht hinein, was kommt heraus? Ein Satz mit „nimmt … auf“ und „wandelt … um“ hilft.",
    musterSatz(m),
    {
      worked: [
        line("Was geht hinein?", `${cap(w)} nimmt ${E(m.eingang)} auf.`),
        line("Was kommt heraus?", `${cap(w)} gibt ${listWords(m.ziel.map(E))} ab.`),
        ...(m.mitUmgebung ? [line("Und nebenbei?", `Dazu geht ${listWords(m.umgebung.map(E))} an die Umgebung.`)] : []),
        line("Der Satz", musterSatz(m), [fluss]),
      ],
    },
  );
  return { context: `satz-wandler: ${g.name}${m.mitUmgebung ? " mit Umgebung" : ""}`, steps: [aufgabeSchritt] };
}

export const satzWandlerBlock: BlockDef = { id: "satz-wandler", levels: [1, 2, 3], generate: satzWandler };

// ===========================================================================
// B „Wo ist die Energie geblieben?“

/** `ends`: Ende der Geschichte; `frage`: eigene Frage (sonst eine der allgemeinen); `bild`: Bild neben dem Namen (nur wo es keine Szene und keine Kette gibt) */
interface Geschichte { ends: string[]; frage?: string[]; bild?: string }
const GESCHICHTEN: Record<string, Geschichte> = {
  skatepark: { ends: ["Die Skaterin rollt in der Halfpipe hin und her und bleibt am Ende stehen.", "Die Skaterin fährt in der Halfpipe immer langsamer und steht am Ende still.", "Die Skaterin pendelt in der Halfpipe aus und kommt unten zum Stehen."] },
  pendel: { ends: ["Die Kugel schwingt hin und her und hängt am Ende still.", "Die Kugel schwingt immer weniger weit und hängt am Ende senkrecht.", "Die Kugel pendelt aus und bleibt unten ruhig hängen."] },
  flummi: { ends: ["Der Flummi springt immer weniger hoch und bleibt am Ende liegen.", "Der Flummi hüpft immer niedriger und liegt am Ende ruhig auf dem Boden.", "Der Flummi prallt immer schwächer auf und bleibt am Ende am Boden."] },
  trampolin: { ends: ["Das Kind springt auf dem Trampolin immer weniger hoch und steht am Ende still.", "Das Kind federt immer schwächer und steht am Ende ruhig auf dem Sprungtuch.", "Das Kind hüpft immer niedriger und bleibt am Ende auf dem Tuch stehen."] },
  bogen: { ends: ["Der Pfeil wird nach oben geschossen, fällt wieder herunter und liegt am Ende still im Gras.", "Der Pfeil fliegt steil nach oben, fällt zurück und bleibt im Boden liegen."] },
  aufziehauto: { ends: ["Das Aufziehauto fährt los, bis die Feder leer ist, rollt aus und bleibt am Ende stehen.", "Das Aufziehauto fährt eine Weile, wird langsamer und steht am Ende still."] },
  fahrrad: { ends: ["Das Fahrrad rollt einen Hügel hinunter und bremst unten bis zum Stillstand.", "Das Fahrrad fährt ohne zu treten den Hügel hinunter und bremst unten, bis es steht."] },
  federpendel: { ends: ["Die Masse schwingt an der Feder auf und ab und hängt am Ende still.", "Die Masse an der Feder schwingt immer weniger und kommt am Ende zur Ruhe."] },
  achterbahn: { ends: ["Der Wagen fährt durch die Achterbahn, wird immer langsamer und bleibt am Ende stehen.", "Der Wagen rollt die Achterbahn entlang und steht am Ende unten still."] },
  gong: { ends: ["Der Gong schwingt noch ein bisschen nach und wird dann still.", "Du schlägst den Gong an. Nach einer Weile ist er nicht mehr zu hören.", "Der Gong ruft zum Essen. Danach wird es im Raum wieder still."] },
  glocke: { ends: ["Die Pausenglocke läutet. Nach einer Weile ist sie wieder still.", "Du ziehst an der Glocke. Sie klingt und verstummt dann.", "Die Glocke im Hof schlägt zwölf Mal. Dann ist es still."] },
  lautsprecher: { ends: ["Der Lautsprecher spielt ein Lied. Dann wird er ausgeschaltet.", "Auf der Feier läuft Musik aus dem Lautsprecher. Dann ist die Feier vorbei.", "Der Lautsprecher spielt einen Ton, dann wird er ausgeschaltet. Der Ton verklingt im Zimmer."] },
  gluehlampe: { ends: ["Die Lampe leuchtet, das Licht trifft auf Wände und Möbel. Dann wird sie ausgeschaltet.", "In der Küche brennt eine Glühlampe. Das Licht fällt auf den Tisch. Dann geht sie aus.", "Abends leuchtet die Lampe im Flur, dann wird sie ausgeschaltet."] },
  ventilator: { ends: ["Der Ventilator bläst Luft ins Zimmer. Dann wird er ausgeschaltet.", "Im Sommer läuft der Ventilator. Am Abend schaltest du ihn aus.", "Der Ventilator dreht sich noch kurz und steht dann still."] },
  haendereiben: { ends: ["Du reibst die Hände kräftig aneinander. Dann hörst du auf, und die Hände ruhen.", "An einem kalten Morgen reibst du die Hände aneinander. Dann hörst du auf."] },
  ruehren: { ends: ["Du rührst kräftig mit einem Löffel im Wasser im Topf. Dann hörst du auf, und das Wasser kommt zur Ruhe.", "Im Topf kreist das Wasser, weil du gerührt hast. Du lässt den Löffel los, und das Wasser steht still."] },
  kiste: {
    ends: ["Du trägst eine Kiste vom Boden ins oberste Regalfach und stellst sie dort ab.", "Du hebst eine schwere Kiste auf das oberste Regalbrett und lässt sie dort stehen."],
    frage: ["Wo steckt die Energie, die du zum Hochheben gebraucht hast, jetzt?", "Wo ist die Energie, die du zum Hochtragen gebraucht hast, jetzt?"],
    bild: "kiste",
  },
  bogenspannen: {
    ends: ["Du spannst einen Bogen und hältst ihn gespannt. Den Pfeil lässt du noch nicht los.", "Du ziehst die Sehne eines Bogens ganz zurück und hältst sie fest."],
    frage: ["Wo steckt die Energie, die du beim Spannen gebraucht hast, jetzt?", "Wo ist die Energie, die du zum Spannen gebraucht hast, jetzt?"],
    bild: "bogen",
  },
  akku: {
    ends: ["Du lädst nachts den Akku deines Handys. Am Morgen ist er voll, und du ziehst das Ladekabel ab.", "Das Handy hängt über Nacht am Ladekabel. Morgens ist der Akku voll, und du ziehst den Stecker."],
    frage: ["Wo steckt die Energie, die aus der Steckdose gekommen ist, jetzt?", "Wo ist die Energie, die durch das Kabel geflossen ist, jetzt?"],
    bild: "akku-handy",
  },
  solarakku: {
    ends: ["Eine Solarzelle lädt am sonnigen Tag einen Akku. Am Abend ist der Akku voll und die Sonne weg.", "Den ganzen Tag scheint die Sonne auf eine Solarzelle, die einen Akku lädt. Abends ist der Akku voll."],
    frage: ["Wo steckt die Energie, die das Sonnenlicht geliefert hat, jetzt?", "Wo ist die Energie, die von der Sonne gekommen ist, jetzt?"],
    bild: "solarakku",
  },
};
const FRAGEN = ["Wo ist die Energie jetzt?", "Wohin ist die Energie gegangen?", "Wo steckt die Energie jetzt?"];
const STUFE_1 = ["skatepark", "pendel", "flummi", "trampolin"] as const;
const STUFE_2 = ["bogen", "aufziehauto", "fahrrad", "federpendel", "achterbahn", "haendereiben", "ruehren", "kiste", "bogenspannen"] as const;
const STUFE_3 = ["gong", "glocke", "lautsprecher", "gluehlampe", "ventilator", "akku", "solarakku"] as const;
export const SZENEN_STUFEN = { 1: STUFE_1, 2: STUFE_2, 3: STUFE_3 } as const;
/** Anteil der Szenen auf Stufe 2 und 3, in denen die Energie NICHT in Wärme endet (der Rest endet in Wärme und verlangt den genauen Ort) */
const ANTEIL_BLEIBT = 0.4;

const KETTEN: Record<string, () => Content> = {
  gong: () => ({ t: "flow", animate: "always", chain: ["bewegung", boxOf(G.gong), "schall"] }),
  glocke: () => ({ t: "flow", animate: "always", chain: ["bewegung", boxOf(G.glocke), "schall"] }),
  lautsprecher: () => ({ t: "flow", animate: "always", chain: ["elektrisch", boxOf(G.lautsprecher), "schall"] }),
  gluehlampe: () => ({ t: "flow", animate: "always", chain: ["elektrisch", boxOf(G.lampe), "strahlung"] }),
  ventilator: () => ({ t: "flow", animate: "always", chain: ["elektrisch", boxOf(G.ventilator), "bewegung"] }),
  haendereiben: () => ({ t: "flow", animate: "always", chain: ["chemisch", boxOf(G.muskel), "bewegung"] }),
  ruehren: () => ({ t: "flow", animate: "always", chain: ["chemisch", boxOf(G.muskel), "bewegung"] }),
};

/** falsche Orte für den Rückfall (genau nennen): sie passen zu keiner Szene als „da wird es wärmer“ */
const FALSCHE_ORTE: readonly OrtArt[] = ["wasser", "haende", "boden", "luft", "wand_moebel"];

function erhaltungBausteine(rng: Rng, kennung: string): Bausteine {
  const s = szeneVonKennung(kennung)!;
  const falsch = FORMEN8.filter((f) => !s.pflicht.includes(f) && f !== "kern");
  // die häufigsten Irrtümer sind immer dabei: Bewegung (gibt es noch), Höhe (gibt es noch); bleibt die Energie gespeichert, auch Wärme (es wird nicht warm)
  const sicher: EnergyForm[] = ["bewegung", "hoehe", "spann", "schall", ...(istWaermeSzene(s) ? [] : ["thermisch" as EnergyForm])].filter((f): f is EnergyForm => (falsch as string[]).includes(f) && !s.pflicht.includes(f as EnergyForm));
  const arten = shuffled(rng, [...s.pflicht, ...sample(rng, sicher, 2), ...sample(rng, falsch.filter((f) => !sicher.includes(f)), 1)]);
  // Orte: bleibt die Energie gespeichert, steht der Ort fest im Satz. Sonst bei genauer Ortsangabe: der richtige Ort der Szene, „Umgebung“ (reicht nicht), nirgends, ein falscher Ort
  if (!istWaermeSzene(s)) return { art: "erhaltung", arten, orte: [] };
  if (!s.orte) return { art: "erhaltung", arten, orte: shuffled(rng, ["umgebung", "koerper", "weg"] as OrtWahl[]) };
  const falscherOrt = pick(rng, FALSCHE_ORTE.filter((o) => !(s.orte as OrtArt[]).includes(o)));
  return { art: "erhaltung", arten, orte: shuffled(rng, [s.orte[0], falscherOrt, "umgebung", "weg"] as OrtWahl[]) };
}

function energieGeblieben(level: Level, rng: Rng): Gen {
  for (let i = 0; i < WARM; i++) rng();
  // Stufe 2 und 3: Szenen, in denen die Energie als Wärme endet (genauer Ort), gemischt mit Szenen, in denen sie gespeichert bleibt
  const alle = SZENEN_STUFEN[level] as readonly string[];
  const bleibt = level > 1 && rng() < ANTEIL_BLEIBT;
  const pool = level === 1 ? alle : alle.filter((k) => istWaermeSzene(szeneVonKennung(k)!) !== bleibt);
  const kennung = pick(rng, pool);
  const s = szeneVonKennung(kennung)!;
  const warm = istWaermeSzene(s);
  const aufgabe: SatzAufgabe = { art: "erhaltung", kennung };
  const draw: KisatzGap = { gap: "kisatz", aufgabe, bausteine: erhaltungBausteine(rng, kennung) };
  const geschichte = GESCHICHTEN[kennung];
  const ende = pick(rng, geschichte.ends);
  const frage = pick(rng, geschichte.frage ?? FRAGEN);
  const anschauung: Content[] = s.scene
    ? [{ t: "bewegung", scene: s.scene, friction: true, ...(level === 1 ? { heatmap: true } : {}), status: false, caption: level === 1 ? "Spiele die Szene ab und schalte das Wärmebild an: Es zeigt, wo es warm wird." : "Spiele die Szene noch einmal ab." }]
    : KETTEN[kennung]
      ? [KETTEN[kennung]()]
      // Bild im Kärtchen neben dem Namen (nie eine Kette: die letzte Energieart wäre die Lösung)
      : geschichte.bild ? [{ t: "image", src: `/bilder/${geschichte.bild}.webp`, alt: cap(s.wer), side: true, width: 120, keyAs: [] } as unknown as Content, text(cap(s.wer))] : [];
  const musterText = musterSatz(musterVon(aufgabe));
  const tipp = warm
    ? (s.orte ? "Am Ende ist die Bewegung vorbei. Wohin ist die Energie gegangen? Nenne genau, was dabei wärmer wird, nicht nur „die Umgebung“." : "Am Ende ist die Bewegung vorbei. Kann die Energie einfach weg sein? Wo könnte sie stecken?")
    : `Die Energie kann nicht einfach weg sein. ${s.fuehle}`;
  const aufgabeSchritt = step(
    `${ende} ${frage} Erkläre in ein bis zwei Sätzen.`,
    [...anschauung, { t: "kisatz", draw }],
    tipp,
    musterText,
    {
      worked: [
        line("Die Energie bleibt", "Energie kann weder erzeugt noch vernichtet werden. Sie wird nur in eine andere Energieart umgewandelt."),
        line("Der Satz", musterText),
      ],
    },
  );
  return { context: `energie-geblieben: ${s.kennung}`, steps: [aufgabeSchritt] };
}

export const energieGebliebenBlock: BlockDef = { id: "energie-geblieben", levels: [1, 2, 3], generate: energieGeblieben };

export const energie9SaetzeBlocks: BlockDef[] = [satzWandlerBlock, energieGebliebenBlock];
// Verwendete Szenen müssen in der Tabelle stehen (der Selbsttest prüft das ebenfalls)
export const SZENEN_KENNUNGEN: readonly string[] = SZENEN.map((s) => s.kennung);
