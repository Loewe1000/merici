// Kapitel „Energie“ (Physik 7), Abschnitt 2 „Energiewandler und Energiespeicher“: Wandler oder Speicher?, Welcher Wandler passt?,
// Was steckt im Speicher? Grundlage: MATERIAL-ENERGIE-7.md 2.2, 3.3 (Wandler/Speicher, Akku und Luftballon als „beides“, Batterie
// speichert chemische Energie, Motor ↔ Generator vertauscht) und 3.6 (Speicher am Anfang einer Kette: ein Kasten; in der Mitte: zweimal).
// Einheitlich in allen Übungen: Ein Speicher in der Mitte steht als „(wird geladen)“ und „(gibt ab)“ im Diagramm, auf dem Pfeil dazwischen
// steht die gespeicherte Energieart. Am Anfang einer Kette steht er nur einmal (Batterie, Schokoriegel). Batterie, Akku und Autobatterie
// sind nie die Antwort auf „Welcher Wandler passt?“. Stausee und Wasserturm speichern Höhenenergie; die Pumpe steht als eigenes Kästchen davor.
import { deviceSelect, energySelect } from "../flow";
import type { BlockDef, Content, EnergyForm, Level, Rng, SelectGap } from "../types";
import { GERAETE_TABELLE, SPEICHER_SATZ, type GeraetDef } from "./energie-geraete";
import { kText,
  boxOf, burn, cap, deviceMistake, E, FORMS, FORMS8, formOptions, G, IO, KETTEN, line, listWords, pick, sample, selectOf,
  shuffled, step, text, withArt, type ArrowCtx, type Glied, type Kette, type Msg, type NM, type Opt,
} from "./util-energie";

type Gen = ReturnType<BlockDef["generate"]>;
type Flow = Extract<Content, { t: "flow" }>;

const plain = (g: Glied) => boxOf({ ...g, env: undefined });
/** Wandler als Diagramm: Aufnahme → Wandler → Abgabe */
const fw = (inF: EnergyForm, g: Glied, out: EnergyForm | EnergyForm[]): Content => ({ t: "flow", animate: "always", chain: [inF, plain(g), out] });

const WANDLER_SATZ = "Ein Energiewandler nimmt Energie in einer Art auf und gibt sie in einer anderen Art ab.";

/**
 * Ein Speicher im Diagramm wie im Unterricht: in der Mitte zweimal gezeichnet („wird geladen“ / „gibt ab“), auf dem Pfeil dazwischen steht
 * die gespeicherte Art. Ohne `laden` steht er am Anfang einer Kette (ein Kasten, der Energie abgibt). `pre`: Kästchen davor (Pumpe),
 * `post`: Kästchen danach (Wasserrad, Muskel).
 */
interface SD {
  load: EnergyForm; laden?: Glied; stored: EnergyForm; abgeben: Glied; out: EnergyForm;
  pre?: { from: EnergyForm; g: Glied }; post?: { g: Glied; out: EnergyForm };
}
const fd = (s: SD): Content => ({
  t: "flow", animate: "always",
  chain: [
    ...(s.pre ? [s.pre.from, plain(s.pre.g)] : []),
    ...(s.laden ? [s.load, plain(s.laden), s.stored] : [s.stored]),
    plain(s.abgeben), s.out,
    ...(s.post ? [plain(s.post.g), s.post.out] : []),
  ] as Flow["chain"],
});
const box = (name: string, sub: string | undefined, picture?: string): Glied => ({ name, ...(sub ? { sub } : {}), storage: true, ...(picture !== undefined ? { picture } : {}) });
/** zwei Kästchen eines Speichers: „(wird geladen)“ und „(gibt ab)“ */
const pair = (name: string, picture?: string, laden = "(wird geladen)"): [Glied, Glied] => [box(name, laden, picture), box(name, "(gibt ab)", picture)];
/** Bild im Kästchen eines Akkus (sonst das allgemeine Batterie-Bild) */
const AKKU_BILD: Record<string, string> = { Powerbank: "powerbank", Autobatterie: "autobatterie", "Laptop-Akku": "laptop-akku", "E-Bike-Akku": "e-bike-akku" };
const akkuSD = (name: string): SD => { const [l, a] = pair(name, AKKU_BILD[name] ?? "batterie"); return { load: "elektrisch", laden: l, stored: "chemisch", abgeben: a, out: "elektrisch" }; };
const sdOf = (name: string, picture: string | undefined, load: EnergyForm, stored: EnergyForm, out: EnergyForm, laden?: string): SD => {
  const [l, a] = pair(name, picture, laden); return { load, laden: l, stored, abgeben: a, out };
};

const SDS = {
  stausee: { load: "hoehe", laden: G.stauseeLaden, stored: "hoehe", abgeben: G.stauseeAbgeben, out: "hoehe", pre: { from: "bewegung", g: G.pumpe }, post: { g: G.wasserrad, out: "bewegung" } },
  wasserturm: { ...sdOf("Wasserturm", "hochbehaelter", "hoehe", "hoehe", "hoehe", "(wird gefüllt)"), pre: { from: "bewegung", g: G.pumpe }, post: { g: G.wasserrad, out: "bewegung" } },
  feder: sdOf("Feder", undefined, "bewegung", "spann", "bewegung"),
  bogen: sdOf("Bogen", "bogen", "bewegung", "spann", "bewegung"),
  spieluhr: sdOf("Spieluhr", "spieluhr", "bewegung", "spann", "schall"),
  holz: sdOf("Holzscheit", "holzscheit", "strahlung", "chemisch", "thermisch"),
  // Für „Wandler oder Speicher?“: Der Baum lädt (Sonne → chemische Energie), das Holz gibt nur ab; so steht „Strahlungsenergie → Holzscheit (wird geladen)“ nicht im Lösungsweg
  holzBaum: { load: "chemisch", stored: "chemisch", abgeben: box("Holzscheit", "(gibt ab)", ""), out: "thermisch", pre: { from: "strahlung", g: { name: "Baum", picture: "" } } },
  // Der Riegel steht am Anfang: ein Kasten, der Energie abgibt; der Körper nutzt sie
  schoko: { load: "chemisch", stored: "chemisch", abgeben: box("Schokoriegel", "(gibt ab)", ""), out: "chemisch", post: { g: G.muskel, out: "bewegung" } },
  batterie: { load: "chemisch", stored: "chemisch", abgeben: G.batterie, out: "elektrisch" },
  waermflasche: sdOf("Wärmflasche", "", "thermisch", "thermisch", "thermisch"),
  kreisel: sdOf("Kreisel", "", "bewegung", "bewegung", "bewegung"),
  luftballon: sdOf("Luftballon", "luftballon", "bewegung", "spann", "bewegung"),
  gummimotor: sdOf("Gummiband", "gummimotor-flugzeug", "bewegung", "spann", "bewegung"),
  reifen: sdOf("Fahrradreifen", "fahrradreifen", "bewegung", "spann", "bewegung", "(wird aufgepumpt)"),
  uhrgewicht: sdOf("Uhrgewicht", "standuhr", "bewegung", "hoehe", "bewegung", "(wird hochgezogen)"),
  schleuder: sdOf("Gummiband", "schleuder", "bewegung", "spann", "bewegung"),
} satisfies Record<string, SD>;

/** Artikel (die Namen stehen in der Artikel-Tabelle von util-energie.ts) */
const art = (name: string) => withArt(name);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** „der Muskel“ */
const np = (name: string) => lower(art(name));
const pronoun = (nounPhrase: string) => (nounPhrase.startsWith("die ") ? "Sie" : nounPhrase.startsWith("das ") ? "Es" : "Er");

/** Auswahl-Lücke mit Energiearten; jede falsche Wahl bekommt ihre eigene Rückmeldung (msgOf) */
function formGap(rng: Rng, answer: EnergyForm, prefer: readonly EnergyForm[], msgOf: (f: EnergyForm) => Msg, count = 5, auch: readonly EnergyForm[] = []): SelectGap {
  const options = formOptions(rng, answer, count, prefer, FORMS8);
  const gap = selectOf(rng, options.map((f): Opt => ({ label: E(f), ok: f === answer, ...(auch.includes(f) ? {} : { wrong: msgOf(f) }) })));
  // weitere richtige Antworten (z. B. elektrische Pumpe): answer bleibt die Musterlösung
  const accept = gap.options.flatMap((label, i) => (auch.some((f) => E(f) === label) ? [i] : []));
  return accept.length ? { ...gap, accept } : gap;
}

// ---------------------------------------------------------------------------
// 4. wandler-oder-speicher

type Kind = "wandler" | "speicher" | "beides";
const KIND_LABEL: Record<Kind, string> = { wandler: "Wandler", speicher: "Speicher", beides: "beides" };

interface Thing {
  name: string;
  /** mit Artikel, klein: „die gespannte Feder“ */
  np: string;
  kind: Kind;
  flow: Content;
  /** Satz für den Lösungsweg */
  why: string;
  /** Wandler: Aufnahme und Abgabe */
  inF?: EnergyForm;
  outs?: EnergyForm[];
  /** Speicher und „beides“: gespeicherte Art, Aufnahme beim Laden, Abgabe */
  sd?: SD;
  /** „beides“: Wort fürs Laden („Laden“, „Aufblasen“) */
  laden?: string;
  /** Rückmeldung (nach dem Namen des Gegenstands), wenn fälschlich diese Art gewählt wird; fehlt sie, gilt die allgemeine für den Gegenstand */
  say?: Partial<Record<Kind, string>>;
  /** eigene Denkfrage (nach dem Namen), wenn fälschlich diese Art gewählt wird; sie nennt die richtige Antwort nicht */
  fb?: Partial<Record<Kind, string>>;
  /** leichte Gegenstände (Stufe 1) */
  easy?: boolean;
  /** „beides“ ohne Laden-Satz (Batterie, die nicht aufgeladen wird): taugt nicht für die Begründung mit „Beim Laden …“ */
  noReason?: boolean;
}

const wandler = (name: string, nounPhrase: string, g: Glied, inF: EnergyForm, out: EnergyForm | EnergyForm[], easy = false, say?: Thing["say"]): Thing => {
  const outs = Array.isArray(out) ? out : [out];
  return { name, np: nounPhrase, kind: "wandler", easy, inF, outs, flow: fw(inF, g, out), why: `${cap(nounPhrase)} nimmt ${E(inF)} auf und gibt ${listWords(outs.map(E))} ab.`, ...(say ? { say } : {}) };
};
const speicher = (name: string, nounPhrase: string, sd: SD, easy = false, say?: Thing["say"], why?: string): Thing => ({
  name, np: nounPhrase, kind: "speicher", easy, sd, flow: fd(sd),
  why: why ?? `${cap(nounPhrase)} bewahrt ${E(sd.stored)} auf und gibt sie später wieder ab.`, ...(say ? { say } : {}),
});
const beides = (name: string, nounPhrase: string, sd: SD, laden: string, why: string, say: Thing["say"]): Thing => ({
  name, np: nounPhrase, kind: "beides", sd, laden, flow: fd(sd), why, say,
});
/** Akku, Autobatterie, Powerbank: „beides“ wie im Unterricht */
const akku = (name: string, nounPhrase: string, laden: string): Thing => {
  const p = pronoun(nounPhrase);
  return beides(name, nounPhrase, akkuSD(name), "Laden",
    `${cap(nounPhrase)} bewahrt chemische Energie auf. Beim Laden wird elektrische Energie in chemische umgewandelt, beim Abgeben chemische in elektrische.`, {
      speicher: `${p} bewahrt chemische Energie auf. ${laden} ${p} ist also auch ein Wandler: beides.`,
      wandler: `${p} wandelt zwar um (${laden.replace(/ ?\.$/, "").replace(/^(\w)/, (c) => c.toLowerCase())}), bewahrt aber auch chemische Energie auf: beides.`,
    });
};
/** Batterie, die nicht aufgeladen wird (Taschenlampe): „beides“, weil sie chemische Energie aufbewahrt und beim Abgeben umwandelt */
const batterie = (name: string, nounPhrase: string): Thing => ({
  ...beides(name, nounPhrase, SDS.batterie, "Abgeben",
    `${cap(nounPhrase)} bewahrt chemische Energie auf. Beim Abgeben wird chemische Energie in elektrische umgewandelt: Sie ist Speicher und Wandler zugleich.`, {
      speicher: "Sie bewahrt chemische Energie auf. Beim Abgeben wird die chemische Energie aber in elektrische umgewandelt: Sie ist auch ein Wandler, also beides.",
      wandler: "Sie wandelt beim Abgeben chemische Energie in elektrische um. Vorher bewahrt sie die chemische Energie aber auf: beides.",
    }),
  noReason: true,
});

const THINGS: Thing[] = [
  wandler("Solarzelle", "die Solarzelle", G.solarzelle, "strahlung", "elektrisch", true,
    { speicher: "Sie bewahrt nichts auf. Sobald Strahlung auf sie fällt, gibt sie elektrische Energie ab: ein Wandler." }),
  wandler("Elektromotor", "der Elektromotor", G.motor, "elektrisch", "bewegung", true),
  wandler("Glühlampe", "die Glühlampe", G.lampe, "elektrisch", "strahlung", true),
  wandler("Lautsprecher", "der Lautsprecher", G.lautsprecher, "elektrisch", "schall", true),
  wandler("Toaster", "der Toaster", { name: "Toaster", picture: "" }, "elektrisch", "thermisch", true),
  wandler("Wasserkocher", "der Wasserkocher", G.wasserkocher, "elektrisch", "thermisch", true),
  wandler("Fahrraddynamo", "der Fahrraddynamo", G.dynamo, "bewegung", "elektrisch"),
  wandler("Muskel", "der Muskel", G.muskel, "chemisch", "bewegung", false,
    { speicher: "Er bewahrt nichts auf. Er braucht chemische Energie aus der Nahrung und macht daraus Bewegungsenergie: ein Wandler." }),
  wandler("Kerzenflamme", "die Kerzenflamme", G.kerze, "chemisch", ["thermisch", "strahlung"], false,
    { speicher: "Sie bewahrt keine Energie auf. Sie wandelt die chemische Energie des Wachses um: ein Wandler." }),
  wandler("Windkraftanlage", "die Windkraftanlage", G.windkraft, "bewegung", "elektrisch", true),
  wandler("Ventilator", "der Ventilator", G.ventilator, "elektrisch", "bewegung", true),
  wandler("Heizplatte", "die Heizplatte", { name: "Heizplatte" }, "elektrisch", "thermisch", true),
  wandler("Glocke", "die Glocke", G.glocke, "bewegung", "schall", true),
  wandler("Wasserrad", "das Wasserrad", G.wasserrad, "hoehe", "bewegung"),
  wandler("Generator", "der Generator", G.generator, "bewegung", "elektrisch"),

  speicher("Stausee", "der Stausee", SDS.stausee, true,
    { wandler: "Er bewahrt die Höhenenergie des Wassers auf. Die Pumpe davor wandelt um, der See selbst nur speichert: ein Speicher.", beides: "Er bewahrt Höhenenergie auf und gibt sie später wieder ab. Die Art bleibt gleich: ein Speicher." },
    "Der Stausee bewahrt Höhenenergie auf. Die Pumpe davor wandelt Bewegungsenergie in Höhenenergie um, das Wasserrad danach Höhenenergie in Bewegungsenergie."),
  speicher("Wasserturm", "der Wasserturm", SDS.wasserturm, true,
    { wandler: "Er bewahrt die Höhenenergie des Wassers auf. Die Pumpe davor wandelt um, der Turm selbst nur speichert: ein Speicher.", beides: "Er bewahrt Höhenenergie auf und gibt sie später wieder ab. Die Art bleibt gleich: ein Speicher." },
    "Der Wasserturm bewahrt Höhenenergie auf. Die Pumpe davor wandelt Bewegungsenergie in Höhenenergie um."),
  speicher("gespannte Feder", "die gespannte Feder", SDS.feder, true),
  speicher("Holzscheit", "das Holzscheit", SDS.holzBaum, true,
    { wandler: "Es bewahrt chemische Energie auf. Erst die Flamme wandelt um: Das Holz ist ein Speicher." }),
  speicher("Schokoriegel", "der Schokoriegel", SDS.schoko, true,
    { wandler: "Er bewahrt chemische Energie auf. Erst dein Körper wandelt sie um: ein Speicher.", beides: "Er wird nicht geladen. Er bewahrt nur chemische Energie auf: ein Speicher." },
    "Der Schokoriegel bewahrt chemische Energie auf und gibt sie an deinen Körper ab. Erst der Muskel wandelt sie in Bewegungsenergie um."),
  speicher("Wärmflasche", "die Wärmflasche", SDS.waermflasche, true),
  // Die Feder in der Spieluhr ist wie jede Feder ein Speicher (Entscheidung Lehrkraft): Lösungsweg und Rückmeldung erklären das so, ohne Umwandlungskette
  { ...speicher("aufgezogene Spieluhr", "die aufgezogene Spieluhr", SDS.spieluhr, true, { beides: "Die Feder darin bewahrt nur auf." },
    "Die Feder in der Spieluhr bewahrt Spannenergie auf und gibt sie später wieder ab. Die Spieluhr ist ein Speicher wie eine gespannte Feder."),
    fb: { beides: "Die Feder darin bewahrt nur auf, wie eine gespannte Feder.", wandler: "Die Feder darin bewahrt Energie auf, wie eine gespannte Feder. Wird die Energieart dabei gewechselt?" } },
  speicher("gespannter Bogen", "der gespannte Bogen", SDS.bogen, true),
  speicher("sich drehender Kreisel", "der sich drehende Kreisel", SDS.kreisel),

  akku("Handy-Akku", "der Handy-Akku", "Am Ladekabel wird elektrische Energie in chemische umgewandelt."),
  akku("Autobatterie", "die Autobatterie", "Beim Fahren lädt der Generator sie auf: elektrische Energie wird zu chemischer."),
  akku("Powerbank", "die Powerbank", "Beim Aufladen wird elektrische Energie in chemische umgewandelt."),
  batterie("Taschenlampen-Batterie", "die Taschenlampen-Batterie"),
  beides("aufgeblasener Luftballon", "der aufgeblasene Luftballon", SDS.luftballon, "Aufblasen",
    "Der Luftballon speichert Spannenergie der Luft. Beim Aufblasen wird Bewegungsenergie in Spannenergie umgewandelt, beim Losfliegen Spannenergie in Bewegungsenergie.", {
      speicher: "Er speichert Spannenergie der Luft. Beim Losfliegen wandelt er sie aber auch in Bewegungsenergie um: beides.",
      wandler: "Er wandelt beim Losfliegen Spannenergie in Bewegungsenergie um. Vorher speichert er aber Spannenergie der Luft: beides.",
    }),
];

/**
 * Rückmeldung zu einer falschen Wahl: eine Denkfrage, die die richtige Antwort nicht nennt (die Begründung steht im Lösungsweg).
 * Die Gegenstände mit `say` haben dort eine eigene Zeile.
 */
function thingMsg(t: Thing, chosen: Kind): Msg | undefined {
  if (chosen === t.kind) return undefined;
  const p = pronoun(t.np), er = p.toLowerCase();
  let say: string;
  let tag: string;
  if (t.fb?.[chosen]) {
    tag = t.kind === "speicher" ? (chosen === "wandler" ? "Wandler ↔ Speicher" : "nicht beides") : "nicht beides";
    say = t.fb[chosen] as string;
  } else if (t.kind === "wandler") {
    tag = chosen === "speicher" ? "Wandler ↔ Speicher" : "nicht beides";
    say = chosen === "speicher"
      ? `Was nimmt ${er} auf, und was gibt ${er} ab? Ist das dieselbe Energieart?`
      : `Wird hier auch Energie aufbewahrt, oder wird nur umgewandelt?`;
  } else if (t.kind === "speicher") {
    tag = chosen === "wandler" ? "Wandler ↔ Speicher" : "nicht beides";
    say = chosen === "wandler"
      ? `Was macht ${er} mit der Energie: nur aufbewahren oder die Art wechseln?`
      : `Wird ${er} geladen und wandelt dabei auch um, oder bewahrt ${er} nur auf?`;
  } else {
    tag = chosen === "wandler" ? "auch Speicher" : "auch Wandler";
    say = chosen === "wandler"
      ? `Denk an die Zeit zwischen Laden und Abgeben: Bewahrt ${er} dann auch Energie auf?`
      : `Beim ${t.laden} und beim Abgeben ändert sich die Energieart. Ist ${er} also nur ein Speicher?`;
  }
  return { tag, message: `${t.name}: ${say}` };
}

const wandlerOderSpeicher: BlockDef = {
  id: "wandler-oder-speicher",
  levels: [1, 2, 3],
  generate: (level: Level, rng: Rng): Gen => {
    burn(rng, "wos");
    const by = (k: Kind, easy = false) => THINGS.filter((t) => t.kind === k && (!easy || t.easy));
    let items: Thing[];
    // Stufe 1: sechs leichte Gegenstände (mit sechs Zeilen ist Raten unwahrscheinlich); Stufe 2: acht, auch schwierigere (keine Batterie, kein Akku);
    // Stufe 3: sieben in einer Tabelle, dazu „beides“ (jede Batterie, jeder Akku, der Luftballon) und eine Begründung als Lückensatz
    if (level === 1) items = [...sample(rng, by("wandler", true), 3), ...sample(rng, by("speicher", true), 3)];
    else if (level === 2) { const w = 3 + Math.floor(rng() * 3); items = [...sample(rng, by("wandler"), w), ...sample(rng, by("speicher"), 8 - w)]; }
    else {
      const both = by("beides");
      const first = pick(rng, both.filter((t) => !t.noReason));
      items = [...sample(rng, by("wandler"), 3), ...sample(rng, by("speicher"), 2), first, pick(rng, both.filter((t) => t !== first))];
    }
    items = shuffled(rng, items);
    const kinds: Kind[] = level === 3 ? ["wandler", "speicher", "beides"] : ["wandler", "speicher"];
    const order = shuffled(rng, kinds);
    const rowOf = (t: Thing) => {
      const gap: SelectGap = {
        gap: "select", options: order.map((k) => KIND_LABEL[k]), answer: order.indexOf(t.kind),
        mistakes: order.flatMap((k, option) => { const m = thingMsg(t, k); return m ? [{ option, message: m.message, ...(m.tag ? { tag: m.tag } : {}) }] : []; }),
      };
      return [[t.name], [gap]] as [string[], SelectGap[]];
    };
    const tableOf = (list: Thing[]): Content => ({ t: "table", head: [["Gegenstand"], [level === 3 ? "Wandler, Speicher oder beides?" : "Wandler oder Speicher?"]], rows: list.map((t) => rowOf(t)).map(([a, b]) => [a, b]) });
    const firstOf = (list: Thing[], k: Kind) => list.find((t) => t.kind === k);
    // Stufe 3: Ein Speicher, der nur aufbewahrt, steht im Beispiel einmal da (ohne Laden). Die Kette „wird geladen → gibt ab“ mit Umwandlung ist das Muster von „beides“ und widerspräche der Wertung.
    const flowFor = (t: Thing): Content => (level === 3 && t.kind === "speicher" && t.sd!.laden ? fd({ ...t.sd!, laden: undefined }) : t.flow);
    const workedOf = (list: Thing[]) => [
      ...(["wandler", "speicher", "beides"] as Kind[]).flatMap((k) => {
        const t = firstOf(list, k);
        if (!t) return [];
        const head = k === "wandler"
          ? WANDLER_SATZ
          : k === "speicher"
            ? `${SPEICHER_SATZ} ${t.sd!.laden && level !== 3 ? "Im Diagramm steht der Speicher zweimal: beim Laden und beim Abgeben." : "Im Diagramm steht er einmal: Er gibt die aufbewahrte Energie ab."}`
            : "Beides: bewahrt Energie auf und wandelt beim Laden und beim Abgeben auch um.";
        // Stufe 3 fragt danach noch die Begründung zu einem „beides“-Gegenstand: die Tabelle zeigt dazu weder Diagramm noch Umwandlung
        if (k === "beides" && level === 3) return [line(KIND_LABEL[k], `${head} Beispiel: ${t.np}.`)];
        return [line(KIND_LABEL[k], `${head} Beispiel: ${t.why}`, [flowFor(t)])];
      }),
      // das Beispiel zu Wandler/Speicher steht schon oben (Bogen, Spieluhr …): keine zweite Zeile mit demselben Satz
      ...list.filter((t) => t.say && !(level === 3 && t.kind === "beides") && firstOf(list, t.kind) !== t).map((t) => line(t.name, t.why)),
      line("Alle Gegenstände", list.map((t) => `${t.name}: ${KIND_LABEL[t.kind]}`).join(" · ")),
    ];
    const hint = level === 3
      ? "Was geschieht in dem Gegenstand mit der Energie? Wird sie nur umgewandelt, nur aufbewahrt oder beides?"
      : `${WANDLER_SATZ} ${SPEICHER_SATZ}`;
    // keyInstruction: die frühere Fassung („… aus der Liste“) bleibt der Fingerabdruck, die neue ist nur Wortlaut
    const steps = [step(
      level === 3 ? "Wähle in jeder Zeile: Wandler, Speicher oder beides?" : "Wähle in jeder Zeile: Wandler oder Speicher?",
      [tableOf(items)], hint, items.map((t) => `${t.name}: ${KIND_LABEL[t.kind]}`).join(" · "), {
        worked: workedOf(items),
        keyInstruction: level === 3 ? "Wähle in jeder Zeile aus der Liste: Wandler, Speicher oder beides?" : "Wähle in jeder Zeile aus der Liste: Wandler oder Speicher?",
      })];
    if (level === 3) {
      // Begründung als Lückensatz: „Der Handy-Akku speichert … Beim Laden wird … in … umgewandelt.“ (nie die Taschenlampen-Batterie: sie wird nicht geladen)
      const b = pick(rng, items.filter((t) => t.kind === "beides" && !t.noReason));
      const sd = b.sd!;
      const laden = b.laden!;
      const balloon = b.name.includes("Luftballon");
      const who = cap(b.np);
      const spec = (f: EnergyForm): Msg | undefined => (balloon && f === "bewegung" ? { tag: "Spannenergie als Bewegung", code: "ener.spann-bewegung", message: "Der Ballon bewegt sich noch nicht. Seine Energie steckt im gedehnten Gummi." } : undefined);
      // Lücke 1: Was bleibt im Speicher? Lücke 2: Was fließt hinein? Lücke 3: Was ist danach da?
      const g1 = formGap(rng, sd.stored, [sd.load, sd.out, "bewegung", "thermisch"], (f) =>
        spec(f)
        ?? (sd.stored === "chemisch" && f === "elektrisch" ? { tag: "Speicherart", code: "ener.akku-elektrisch", message: "Elektrische Energie fließt hinein und heraus. Im Speicher steckt eine andere Art." }
          : f === sd.load ? { tag: "Energie, die hineinfließt", code: "ener.speicher-hinein", message: `${cap(E(f))} fließt beim ${laden} hinein. Gesucht ist die Art, die im Speicher bleibt.` }
          : f === sd.out ? { tag: "abgegebene Art", message: `${cap(E(f))} gibt ${b.np} erst später ab. Gesucht ist die, die in ihm steckt.` }
          : { tag: "andere Energieart", message: f === "bewegung" ? `Im ruhenden Speicher steckt keine Bewegungsenergie.` : `${who} bewahrt keine ${E(f)} auf.` }));
      const g2 = formGap(rng, sd.load, [sd.stored, sd.out, "thermisch", "elektrisch"], (f) =>
        f === sd.stored ? { tag: "gespeicherte Art", message: `${cap(E(f))} bleibt im Speicher. Gesucht ist die Energie, die beim ${laden} hineinfließt.` }
          : f === sd.out ? { tag: "abgegebene Art", message: `${cap(E(f))} gibt der Speicher erst später ab. Gesucht ist, was hineinfließt.` }
            : { tag: "andere Energieart", message: `Beim ${laden} fließt keine ${E(f)} hinein.` });
      const g3 = formGap(rng, sd.stored, [sd.load, sd.out, "bewegung", "thermisch"], (f) =>
        f === sd.load ? { tag: "Art vor dem Umwandeln", message: `${cap(E(f))} ist die Art vor dem Umwandeln. Gesucht ist die Art danach.` }
          : f === sd.out ? { tag: "abgegebene Art", message: `${cap(E(f))} gibt der Speicher erst später ab. Gesucht ist die Art, die er aufbewahrt.` }
            : { tag: "andere Energieart", message: `Beim ${laden} landet keine ${E(f)} im Speicher.` });
      const answer = `${who} speichert ${E(sd.stored)}. Beim ${laden} wird ${E(sd.load)} in ${E(sd.stored)} umgewandelt.`;
      steps.push(step(`${who} ist beides. Ergänze die Begründung: Wähle in jeder Lücke aus der Liste.`,
        [text(`${who} speichert `, g1, `. Beim ${laden} wird `, g2, " in ", g3, " umgewandelt.")],
        `Was fließt beim ${laden} hinein, und was bleibt dann im Speicher?`, answer,
        { worked: [line("Aufbewahren", b.why, [b.flow]), line("Umwandeln", `Beim ${laden} und beim Abgeben wird eine Energieart in eine andere umgewandelt. Darum ist ${b.np} Speicher und Wandler zugleich.`)] }));
    }
    return { context: `gegenstände: ${items.map((t) => t.name).slice(0, 3).join(", ")}`, steps };
  },
};

// ---------------------------------------------------------------------------
// 5. welcher-wandler

const SIG = (name: string) => { const io = IO[name]; return io ? `${io.in}>${io.out}` : name; };
/** Wandler, die als Antwort und als falsche Option vorkommen (keine Speicher: Batterie, Akku, Feder … sind nie dabei) */
const WAHL = [
  "Solarzelle", "Elektromotor", "Generator", "Dynamo", "Glühlampe", "LED", "Lautsprecher", "Heizplatte", "Herdplatte", "Kerze", "Muskel", "Automotor",
  "Wasserrad", "Pumpe", "Glocke", "Gong", "Windkraftanlage", "Heißluft-Windrädchen", "Ventilator",
  // Alltag und Unterrichtsstationen
  "Föhn", "Toaster", "Wasserkocher", "Bügeleisen", "Heizlüfter", "Mixer", "Akkuschrauber", "Taschenlampe", "Radio", "Fernseher", "Mikrofon",
  "Pflanze", "Gasherd", "Rakete", "Turbine", "Elektroauto", "Heizkessel",
];
/** Spiegelbild: nimmt auf, was der andere abgibt */
export const mirrorOf = (name: string): string | undefined => {
  const io = IO[name];
  return io ? WAHL.find((w) => w !== name && IO[w] && IO[w].in === io.out && IO[w].out === io.in) : undefined;
};
/** Optionen: Antwort, Spiegelbilder, dann Zufälliges, alle mit verschiedenem Ein- und Ausgang (sonst wäre die Antwort nicht eindeutig) */
export function deviceOptions(rng: Rng, answers: string[], count: number, exclude: readonly string[] = []): string[] {
  const out: string[] = [];
  const sigs = new Set<string>();
  // Geräte mit zwei Zielen (Föhn: Wärme und Wind, Fernseher: Bild und Ton, Kerze: Wärme und Licht) sind nie Ablenker für eines ihrer Ziele
  const ziele = (n: string): EnergyForm[] => { const g = Object.values(GERAETE_TABELLE).find((d) => d.name === n) as GeraetDef | undefined; return g ? [g.to, ...(g.also ?? [])] : []; };
  const answerOuts = new Set<EnergyForm>(answers.flatMap(ziele));
  const zweiZiele = (n: string) => ziele(n).length > 1 && ziele(n).some((f) => answerOuts.has(f));
  const add = (n: string | undefined, ablenker = true) => { if (n && !exclude.includes(n) && !(ablenker && !answers.includes(n) && zweiZiele(n)) && !sigs.has(SIG(n)) && !out.includes(n)) { out.push(n); sigs.add(SIG(n)); } };
  answers.forEach((a) => add(a, false));
  answers.forEach((a) => add(mirrorOf(a)));
  for (const n of shuffled(rng, WAHL)) { if (out.length >= count) break; add(n); }
  return out.slice(0, count);
}

const KERZE_OUT: EnergyForm[] = ["thermisch", "strahlung"];

/** Die Pumpe bringt Wasser nach oben (Bewegungsenergie → Höhenenergie). Als falsche Option stiftet sie bei „elektrisch → ? → Bewegung“ nur Verwirrung (elektrische Pumpe?). */
const OHNE_PUMPE = (answers: readonly string[]): string[] => (answers.includes("Pumpe") ? [] : ["Pumpe"]);

/** Rückmeldung zu einem falsch gewählten Wandler: nennt den Pfeil, der nicht passt (Motor ↔ Generator und Pumpe ↔ Wasserrad mit eigener Kennung) */
function deviceHint(option: string, ctx: ArrowCtx): { option: string; message: string; tag: string; code?: string } | null {
  const m = deviceMistake(option, ctx);
  if (!m || !IO[option]) return m;
  if (option === "Pumpe" || option === "Wasserrad") return { ...m, tag: "Pumpe ↔ Wasserrad" };
  return m;
}
function deviceGapOf(answer: string, options: string[], ctx: ArrowCtx = {}): SelectGap {
  const mistakes = options.filter((o) => o !== answer).map((o) => deviceHint(o, { ...ctx, answer })).filter((m): m is NonNullable<typeof m> => !!m);
  return deviceSelect(answer, options, mistakes);
}

/** Merksatz zu einem Wandler (mit Hinweis auf das Spiegelbild, außer `spiegel` ist aus: der Lösungsweg eines Schritts verrät nie die Antwort eines späteren); inChain: Kerze nur mit der Art, die in der Kette auf dem Pfeil steht */
function wandlerSatz(name: string, inChain = false, spiegel = true): string {
  const io = IO[name];
  if (name === "Kerze") return inChain ? "Die Kerze wandelt chemische Energie in thermische Energie um." : "Die Kerze wandelt chemische Energie in thermische Energie und Strahlungsenergie um.";
  const base = `${withArt(name)} wandelt ${E(io.in)} in ${E(io.out)} um.`;
  const m = mirrorOf(name);
  return spiegel && m && ["Elektromotor", "Generator", "Dynamo", "Pumpe", "Wasserrad"].includes(name) ? `${base} ${withArt(m)} macht es umgekehrt.` : base;
}

function oneGap(rng: Rng): Gen {
  burn(rng, "oneGap");
  const name = pick(rng, WAHL);
  const io = IO[name];
  const out: EnergyForm | EnergyForm[] = name === "Kerze" ? KERZE_OUT : io.out;
  const options = deviceOptions(rng, [name], 3, OHNE_PUMPE([name]));
  const gap = deviceGapOf(name, shuffled(rng, options), { left: io.in, right: out });
  return {
    context: `wandler: ${name}`,
    steps: [step("Wähle aus der Liste den Wandler, der in das leere Kästchen passt.", [{ t: "flow", animate: "always", chain: [io.in, { name: gap }, out] }],
      "Der Pfeil links zeigt, was der Wandler aufnimmt. Der Pfeil rechts zeigt, was er abgibt.", wandlerSatz(name), {
      worked: [line("Der Wandler", wandlerSatz(name), [name === "Kerze" ? fw("chemisch", G.kerze, KERZE_OUT) : fw(io.in, { name }, io.out)])],
    })],
  };
}

// Ketten für die Stufen 2 und 3 (nach der verbindlichen Zuteilung: Taschenlampe, Kurbellampe, Solarradio mit Akku, Radio, Ventilator mit Batterie, Kerzenantrieb)
const ketteMit = (id: string) => KETTEN.find((k) => k.id === id) as Kette;
/** weitere Ketten aus dem Alltag und den Stationen (nur für diese Übung) */
const ak = (id: string, ctx: string, txt: string, arrows: Kette["arrows"], glieder: Glied[]): Kette => ({ id, ctx, text: txt, arrows, glieder });
const [akkuL2, akkuA2] = pair("Akku", "batterie");
const NEUE_KETTEN: Kette[] = [
  ak("windmixer", "Windkraftanlage und Mixer", "Der Wind treibt eine Windkraftanlage an. Mit dem Strom läuft ein Mixer.", ["bewegung", "elektrisch", "bewegung"], [G.windkraft, G.mixer]),
  ak("solarradio", "Solarzelle und Radio", "Auf dem Balkon scheint die Sonne auf eine Solarzelle. Sie versorgt ein Radio.", ["strahlung", "elektrisch", "schall"], [G.solarzelle, G.radio]),
  ak("akkuschrauber", "Akkuschrauber", "Ein Akkuschrauber dreht eine Schraube ins Holz.", ["chemisch", "elektrisch", "bewegung"], [G.akkuAbgeben, G.akkuschrauber]),
  ak("windfoehn", "Windkraftanlage und Föhn", "Der Wind erzeugt Strom. Damit trocknet ein Föhn Haare.", ["bewegung", "elektrisch", "thermisch"], [G.windkraft, G.foehn]),
  ak("pflanzenessen", "Pflanze und Muskel", "Die Sonne scheint auf eine Pflanze. Du isst sie und rennst los.", ["strahlung", "chemisch", "bewegung"], [{ ...G.pflanze, sub: "(Nahrung)" }, G.muskel]),
  ak("sprechanlage", "Mikrofon und Lautsprecher", "Du sprichst in ein Mikrofon. Aus dem Lautsprecher im Nebenraum kommt deine Stimme.", ["schall", "elektrisch", "schall"], [G.mikrofon, G.lautsprecher]),
  ak("solarheizluefter", "Solarzelle und Heizlüfter", "Eine Solarzelle versorgt einen kleinen Heizlüfter.", ["strahlung", "elektrisch", "thermisch"], [G.solarzelle, G.heizluefter]),
  ak("solarkocher", "Solarzelle und Wasserkocher", "Ein Solardach liefert Strom. Der Wasserkocher macht Wasser für Tee heiß.", ["strahlung", "elektrisch", "thermisch"], [G.solarzelle, G.wasserkocher]),
  ak("wasserfoehn", "Wasserkraftwerk und Föhn", "Am Fluss treibt Wasser ein Kraftwerk an. Im Dorf trocknet ein Föhn Haare.", ["hoehe", "bewegung", "elektrisch", "thermisch"], [G.wasserrad, G.generator, G.foehn]),
  ak("tretradio", "Dynamo und Radio", "Du trittst in die Pedale. Ein Dynamo versorgt ein Radio.", ["chemisch", "bewegung", "elektrisch", "schall"], [G.muskel, G.dynamo, G.radio]),
  ak("windbuegel", "Windkraftanlage und Bügeleisen", "Der Wind erzeugt Strom. Ein Bügeleisen glättet ein Hemd.", ["bewegung", "elektrisch", "thermisch"], [G.windkraft, G.buegeleisen]),
  ak("solarauto2", "Solarzelle, Akku und Elektroauto", "Ein Solardach lädt einen Akku. Später fährt ein Elektroauto damit.", ["strahlung", "elektrisch", "chemisch", "elektrisch", "bewegung"], [G.solarzelle, akkuL2, akkuA2, G.elektroauto]),
  ak("windauto", "Windkraft, Akku und Elektroauto", "Eine Windkraftanlage lädt einen Akku. Später fährt ein Elektroauto damit.", ["bewegung", "elektrisch", "chemisch", "elektrisch", "bewegung"], [G.windkraft, akkuL2, akkuA2, G.elektroauto]),
  ak("dampfkraftwerk", "Dampfkraftwerk", "In einem Kraftwerk erhitzt ein Kessel Wasser zu Dampf. Der Dampf dreht eine Turbine. Ein Generator macht Strom für eine Lampe.", ["chemisch", "thermisch", "bewegung", "elektrisch", "strahlung"], [G.heizkessel, G.turbine, G.generator, G.lampe]),
  ak("autofahrt", "Automotor, Generator, Akku und Lautsprecher", "Der Automotor treibt einen Generator an. Er lädt einen Akku. Später spielt damit ein Lautsprecher Musik.", ["chemisch", "bewegung", "elektrisch", "chemisch", "elektrisch", "schall"], [G.automotor, G.generator, akkuL2, akkuA2, G.lautsprecher]),
];
const neueKette = (id: string) => NEUE_KETTEN.find((k) => k.id === id) as Kette;
/** Stufe 2: Ketten mit zwei bis drei Kästchen (Speicher sind vorgegeben), eine Lücke */
const POOL2: Kette[] = [
  ...["taschenlampe", "kurbellampe", "radio", "batterieventilator", "kerzenantrieb", "solarakku", "solarauto", "kraftwerk", "batteriemotor"].map(ketteMit),
  ...["windmixer", "solarradio", "akkuschrauber", "windfoehn", "pflanzenessen", "sprechanlage", "solarheizluefter", "solarkocher", "wasserfoehn", "tretradio", "windbuegel"].map(neueKette),
];
/** Stufe 3: Ketten mit mindestens drei Wandlern (Speicher-Kästchen sind vorgegeben), mehrere Kästchen gleichzeitig gesucht */
const POOL3: Kette[] = [
  ...["kurbellampe", "kurbellautsprecher", "kraftwerk", "wasserlampe", "solarauto"].map(ketteMit),
  ...["wasserfoehn", "tretradio", "dampfkraftwerk", "autofahrt", "solarauto2", "windauto"].map(neueKette),
];

/** Überschrift der Alltagskette, ohne die gesuchten Wandler zu verraten */
const TITEL: Record<string, string> = {
  taschenlampe: "Taschenlampe", kurbellampe: "Kurbellampe", radio: "Radio mit Batterie", batterieventilator: "Frische Luft mit Batterie",
  kerzenantrieb: "Kerze setzt etwas in Bewegung", solarakku: "Sonne, Speichern, Musik", solarauto: "Ein kleines Auto fährt einen Hang hinauf", kraftwerk: "Strom vom Wasser",
  batteriemotor: "Ein Spielzeug fährt los", windakku: "Wind, Speichern, Licht", solargarten: "Sonne, Speichern, Gartenlicht", kurbellautsprecher: "Kurbeln für Musik", wasserlampe: "Wasser macht Licht",
  windmixer: "Wind in der Küche", solarradio: "Musik auf dem Balkon", akkuschrauber: "Eine Schraube dreht sich ein", windfoehn: "Wind und frisch gewaschene Haare",
  pflanzenessen: "Von der Sonne bis zum Sprint", sprechanlage: "Eine Stimme im Nebenraum", solarheizluefter: "Sonne macht es warm", solarkocher: "Sonne und eine Tasse Tee",
  wasserfoehn: "Vom Fluss ins Badezimmer", tretradio: "Treten für Musik", windbuegel: "Wind und ein glattes Hemd", solarauto2: "Sonne, Speichern, Fahren",
  windauto: "Wind, Speichern, Fahren", dampfkraftwerk: "Vom Brennstoff zum Licht", autofahrt: "Fahrt, Speichern, Musik",
};

/** frühere Überschriften, die geändert wurden: sie bleiben der Fingerabdruck */
const TITEL_ALT: Record<string, string> = { solarauto: "Ein Auto fährt in der Sonne" };

/** zweite, ebenso neutrale Fassung der Situation (verrät die gesuchten Wandler nicht) */
const SITUATION: Record<string, string> = {
  taschenlampe: "Im Dunkeln knipst du eine Taschenlampe an.", kurbellampe: "Du kurbelst, und die Lampe wird hell.", radio: "Ein Radio ohne Steckdose spielt Musik.",
  batterieventilator: "Ein kleines Gerät ohne Kabel bläst dir frische Luft ins Gesicht.", kerzenantrieb: "Über einer brennenden Kerze dreht sich ein Rädchen.",
  solarakku: "Tagsüber sammelt ein Gerät das Sonnenlicht. Abends spielt ein Radio.",
  solarauto: "Ein kleines Auto fährt nur mit Sonnenlicht einen Hang hinauf.", kraftwerk: "Am Fluss wird mit Wasser ein Gerät in der Küche heiß.", batteriemotor: "Ein Spielzeug ohne Kabel setzt sich von selbst in Bewegung.",
  windakku: "Tagsüber weht der Wind, abends leuchtet ein Licht.", solargarten: "Tagsüber scheint die Sonne, abends leuchtet es im Garten.", kurbellautsprecher: "Du kurbelst, und aus einem kleinen Gerät kommt Musik.",
  wasserlampe: "Am Wehr fließt Wasser, und eine Lampe leuchtet.",
  windmixer: "Bei starkem Wind läuft in der Küche ein Gerät zum Rühren.", solarradio: "Auf dem Balkon scheint die Sonne, und es läuft Musik.",
  akkuschrauber: "Ein Gerät ohne Kabel dreht eine Schraube ins Holz.", windfoehn: "Draußen weht der Wind, und drinnen werden Haare trocken.",
  pflanzenessen: "Die Sonne scheint, du isst etwas Gesundes und rennst los.", sprechanlage: "Du sprichst in ein Gerät, und im Nebenraum hört man deine Stimme.",
  solarheizluefter: "Die Sonne scheint, und ein kleines Gerät macht den Raum warm.", solarkocher: "Auf dem Dach scheint die Sonne, und in der Küche wird Wasser heiß.",
  wasserfoehn: "Am Fluss strömt Wasser, und im Dorf werden Haare trocken.", tretradio: "Du trittst in die Pedale, und ein Gerät spielt Musik.",
  windbuegel: "Der Wind weht, und ein Hemd wird glatt.", solarauto2: "Tagsüber scheint die Sonne, später rollt ein Fahrzeug leise los.",
  windauto: "Tagsüber weht der Wind, später rollt ein Fahrzeug leise los.", dampfkraftwerk: "In einem Kraftwerk wird Wasser heiß, und am Ende wird es hell.",
  autofahrt: "Unterwegs wird Energie gespeichert, später spielt Musik.",
};

const nameOf = (g: Glied) => (g.sub ? `${g.name} ${g.sub}` : g.name);

/** Wandler, nach denen Stufe 3 in Schritt 2 fragt, ohne dass sie in der Kette stehen */
const TRANSFER = ["Lautsprecher", "Glühlampe", "Elektromotor", "Generator", "Solarzelle", "Heizplatte", "Muskel", "Windkraftanlage", "Wasserrad", "Pumpe", "Glocke", "Heißluft-Windrädchen", "Ventilator", "Dynamo", "Föhn", "Mixer", "Mikrofon", "Pflanze", "Radio", "Turbine", "Elektroauto", "Toaster", "Gasherd"];

/** Lösungsweg der Übertragungsaufgabe: woher das Gerät seine Energie bekommt (aufnehmen) und wofür man es benutzt (abgeben) */
const ZWECK: Record<string, [string, string]> = {
  Lautsprecher: ["Der Lautsprecher hängt am Kabel und bekommt elektrische Energie.", "Er macht Musik und Töne, also gibt er Schallenergie ab."],
  Glühlampe: ["Die Glühlampe hängt am Stromkreis und bekommt elektrische Energie.", "Sie leuchtet, also gibt sie Strahlungsenergie ab."],
  Elektromotor: ["Der Elektromotor hängt am Stromkreis und bekommt elektrische Energie.", "Er dreht sich und treibt etwas an, also gibt er Bewegungsenergie ab."],
  Generator: ["Der Generator wird gedreht und bekommt so Bewegungsenergie.", "Er liefert Strom, also gibt er elektrische Energie ab."],
  Solarzelle: ["Auf die Solarzelle scheint Licht, sie bekommt Strahlungsenergie.", "Sie liefert Strom, also gibt sie elektrische Energie ab."],
  Heizplatte: ["Die Heizplatte hängt am Kabel und bekommt elektrische Energie.", "Sie wird heiß und erwärmt den Topf, also gibt sie thermische Energie ab."],
  Muskel: ["Der Muskel bekommt chemische Energie aus der Nahrung.", "Er bewegt den Körper, also gibt er Bewegungsenergie ab."],
  Windkraftanlage: ["Der Wind dreht die Flügel, die Windkraftanlage bekommt Bewegungsenergie.", "Sie liefert Strom, also gibt sie elektrische Energie ab."],
  Wasserrad: ["Das Wasser fällt von oben auf das Wasserrad, es bekommt Höhenenergie.", "Das Rad dreht sich, also gibt es Bewegungsenergie ab."],
  Pumpe: ["Die Pumpe wird angetrieben: von Hand oder mit einem Motor bekommt sie Bewegungsenergie, eine elektrische Pumpe bekommt elektrische Energie.", "Sie hebt Wasser nach oben. Oben hat das Wasser Höhenenergie, also gibt die Pumpe Höhenenergie ab."],
  Glocke: ["Die Glocke wird angeschlagen und bekommt so Bewegungsenergie.", "Sie klingt, also gibt sie Schallenergie ab."],
  "Heißluft-Windrädchen": ["Über der Kerze steigt warme Luft auf, das Windrädchen bekommt thermische Energie.", "Es dreht sich, also gibt es Bewegungsenergie ab."],
  Ventilator: ["Der Ventilator hängt am Kabel und bekommt elektrische Energie.", "Er dreht sich und bewegt die Luft, also gibt er Bewegungsenergie ab."],
  Dynamo: ["Der Dynamo wird vom Rad gedreht und bekommt so Bewegungsenergie.", "Er liefert Strom für das Licht, also gibt er elektrische Energie ab."],
  Föhn: ["Der Föhn hängt am Kabel und bekommt elektrische Energie.", "Er bläst warme Luft, also gibt er thermische Energie ab."],
  Mixer: ["Der Mixer hängt am Kabel und bekommt elektrische Energie.", "Seine Messer drehen sich, also gibt er Bewegungsenergie ab."],
  Mikrofon: ["In das Mikrofon wird gesprochen, es bekommt Schallenergie.", "Es gibt ein Signal an das Kabel weiter, also elektrische Energie."],
  Pflanze: ["Auf die Pflanze scheint Licht, sie bekommt Strahlungsenergie.", "Sie baut daraus Zucker und Stärke, also speichert sie chemische Energie."],
  Radio: ["Das Radio hängt am Kabel oder an einer Batterie und bekommt elektrische Energie.", "Es spielt Musik, also gibt es Schallenergie ab."],
  Turbine: ["Heißer Dampf strömt in die Turbine, sie bekommt thermische Energie.", "Sie dreht sich, also gibt sie Bewegungsenergie ab."],
  Elektroauto: ["Der Motor des Elektroautos bekommt elektrische Energie aus dem Akku.", "Das Auto fährt, also gibt es Bewegungsenergie ab."],
  Toaster: ["Der Toaster hängt am Kabel und bekommt elektrische Energie.", "Er wird heiß und röstet das Brot, also gibt er thermische Energie ab."],
  Gasherd: ["Im Gasherd verbrennt Gas, er bekommt chemische Energie.", "Die Flamme erhitzt den Topf, also gibt er thermische Energie ab."],
};

/** Weitere richtige Antworten beim Aufnehmen (wie in geraete-wissen.ts EINGANG_AUCH): Eine Pumpe kann auch elektrisch laufen */
const EIN_AUCH: Record<string, EnergyForm[]> = { Pumpe: ["elektrisch"] };

/** Rückmeldung zu einer falschen Energieart im Satz „Der X wandelt … in … um.“ (Lücke `slot`) */
function transferMsg(name: string, slot: "in" | "out", f: EnergyForm): Msg {
  const io = IO[name];
  const who = np(name);
  const env: EnergyForm[] = Object.values(GERAETE_TABELLE).find((g) => g.name === name)?.env ?? [];
  const er = pronoun(who).toLowerCase();
  const ihn = er === "er" ? "ihn" : er;
  if (slot === "in" && f === io.out) return { tag: "aufgenommen ↔ abgegeben", message: `Das gibt ${who} ab. Gesucht ist, was ${er} aufnimmt.` };
  if (slot === "out" && f === io.in) return { tag: "aufgenommen ↔ abgegeben", message: `Das nimmt ${who} auf. Gesucht ist, was ${er} abgibt.` };
  if (slot === "out" && env.includes(f)) return { tag: "nebenbei abgegeben", message: `${cap(E(f))} gibt ${who} nur nebenbei an die Umgebung ab. Gesucht ist, was ${er} weitergibt.` };
  return slot === "in"
    ? { tag: "andere Energieart", message: `${cap(who)} nimmt keine ${E(f)} auf. Überleg, womit ${er} betrieben wird.` }
    : { tag: "andere Energieart", message: `${cap(who)} gibt keine ${E(f)} ab. Überleg, wofür man ${ihn} benutzt.` };
}

function chainGaps(rng: Rng, level: Level): Gen {
  burn(rng, "chainGaps");
  const k = pick(rng, level === 2 ? POOL2 : POOL3);
  const wandlerAt = k.glieder.map((g, i) => (g.storage ? -1 : i)).filter((i) => i >= 0);
  const gapAt = sample(rng, wandlerAt, level === 2 ? 1 : Math.min(wandlerAt.length, 3 + Math.floor(rng() * 2))).sort((a, b) => a - b);
  const answers = gapAt.map((i) => k.glieder[i].name);
  const options = deviceOptions(rng, [...answers], level === 2 ? 4 : 7, OHNE_PUMPE(answers));
  const chain: Flow["chain"] = [];
  k.glieder.forEach((g, i) => {
    chain.push(k.arrows[i]);
    chain.push(gapAt.includes(i) ? { name: deviceGapOf(g.name, shuffled(rng, options), { left: k.arrows[i], right: k.arrows[i + 1] }) } : plain(g.storage || g.sub === "(Nahrung)" ? g : { ...g, sub: undefined }));
  });
  chain.push(k.arrows[k.glieder.length]);
  // der Lösungsweg zeigt das Diagramm der Aufgabe, ausgefüllt (gleiche Kästchen, gleiche Zusätze)
  const full: Flow = { t: "flow", animate: "always", chain: [] };
  k.glieder.forEach((g, i) => { full.chain.push(k.arrows[i], gapAt.includes(i) ? { name: g.name } : plain(g.storage || g.sub === "(Nahrung)" ? g : { ...g, sub: undefined })); });
  full.chain.push(k.arrows[k.glieder.length]);
  const merk = answers.map((a) => wandlerSatz(a, true, level !== 3)).join(" ");
  const hasStore = k.glieder.some((g) => g.storage);
  const instruction = level === 2
    ? "Wähle aus der Liste den Wandler, der in das leere Kästchen passt."
    : `Wähle für jedes leere Kästchen aus der Liste den passenden Wandler.${hasStore ? " Die Kästchen mit Doppelrand sind Speicher und schon ausgefüllt." : ""}`;
  const steps = [step(instruction, [{ t: "flow", animate: "solved", chain }],
    "Der Pfeil links vom Kästchen zeigt, was der Wandler aufnimmt. Der Pfeil rechts zeigt, was er abgibt.", merk, {
    worked: [
      line("Die Kette", `${k.glieder.map(nameOf).join(" → ")}.`, [full]),
      line("Passende Wandler", merk),
      // zweimal nur, wenn ein Speicher (Akku) auf zwei Kästchen steht; die Batterie steht einmal da
      ...(hasStore ? [line("Der Speicher", `${SPEICHER_SATZ}${k.glieder.some((g, i) => g.storage && k.glieder.findIndex((x) => x.storage && x.name === g.name) !== i) ? " Er steht in der Kette zweimal: beim Laden und beim Abgeben." : ""}`)] : []),
    ],
  })];
  if (level === 3) {
    // Übertragen: ein Wandler, der nicht in der Kette steht und auch nicht im Bild; das Kind muss wissen, was er tut
    const inChain = new Set(k.glieder.map((g) => g.name));
    const name = pick(rng, TRANSFER.filter((n) => !inChain.has(n) && IO[n] && !k.glieder.some((g) => SIG(g.name) === SIG(n))));
    const io = IO[name];
    const gIn = formGap(rng, io.in, [io.out, "elektrisch", "chemisch", "thermisch"], (f) => transferMsg(name, "in", f), 5, EIN_AUCH[name]);
    const gOut = formGap(rng, io.out, [io.in, "thermisch", "bewegung", "schall"], (f) => transferMsg(name, "out", f));
    steps.push(step(`Jetzt ein Wandler, der nicht in der Kette steht: ${cap(np(name))}. Ergänze den Satz: Wähle in jeder Lücke aus der Liste.`,
      [text(`${withArt(name)} wandelt `, gIn, " in ", gOut, " um.")],
      "Überleg: Was braucht das Gerät, damit es arbeitet? Was gibt es ab, wenn es läuft?", wandlerSatz(name),
      { worked: [
        ...(ZWECK[name] ? [line("Aufnehmen", ZWECK[name][0]), line("Abgeben", ZWECK[name][1])] : []),
        line("Der Wandler", wandlerSatz(name) + (EIN_AUCH[name] ? ` Läuft ${np(name)} mit Strom, wandelt ${pronoun(np(name)).toLowerCase()} ${E(EIN_AUCH[name][0]!)} in ${E(io.out)} um. Beides ist richtig.` : ""), [fw(io.in, { name }, io.out)]),
      ] }));
  }
  // keyAs: die frühere Überschrift („Aus dem Alltag: Dynamo und Radio.“) bleibt der Fingerabdruck, die neutrale Fassung ist nur Wortlaut
  const titel = rng() < 0.5;
  const neu = NEUE_KETTEN.some((n) => n.id === k.id);
  const sichtbar = titel ? `Aus dem Alltag: ${TITEL[k.id] ?? k.ctx}.` : SITUATION[k.id] ?? `Aus dem Alltag: ${k.ctx}.`;
  const alt = neu ? `Aus dem Alltag: ${k.ctx}.` : titel && TITEL_ALT[k.id] ? `Aus dem Alltag: ${TITEL_ALT[k.id]}.` : sichtbar;
  return { context: `kette: ${k.ctx}`, intro: [{ ...text(sichtbar), keyAs: [text(alt)] } as Content], steps };
}

const welcherWandler: BlockDef = {
  id: "welcher-wandler",
  levels: [1, 2, 3],
  generate: (level, rng) => (level === 1 ? oneGap(rng) : chainGaps(rng, level)),
};

// ---------------------------------------------------------------------------
// 6. speicher-energieart

interface Store extends SD { laden: Glied; name: string; ctx: string; texts: string[]; hint?: Partial<Record<EnergyForm, Msg>> }

const AKKU_HINT = { elektrisch: { tag: "Speicherart", code: "ener.akku-elektrisch", message: "Elektrische Energie fließt hinein und heraus. Im Speicher steckt eine andere Art." } } as const;
const SPANN_HINT = (what: string): Partial<Record<EnergyForm, Msg>> => ({ bewegung: { tag: "Spannenergie als Bewegung", code: "ener.spann-bewegung", message: what } });
const HOEHE_HINT = (what: string): Partial<Record<EnergyForm, Msg>> => ({ bewegung: { tag: "Höhe übersehen", code: "ener.hoehe-bewegung", message: what } });

const withLaden = (sd: SD): Store["laden"] => sd.laden as Glied;
const store = (name: string, ctx: string, texts: string[], sd: SD, hint?: Store["hint"]): Store => ({ name, ctx, texts, ...sd, laden: withLaden(sd), ...(hint ? { hint } : {}) });

/** Gegenstände für „Was wird im Speicher aufbewahrt?“ (Wärmflasche, Kreisel und Schokoriegel nicht: dort steht dieselbe Art vor und hinter dem Speicher oder er hat nur einen Kasten) */
const STORES: Store[] = [
  store("Handy-Akku", "Handy-Akku", ["Ein Handy wird geladen und später benutzt.", "Abends hängt das Handy am Ladekabel. Morgens hörst du damit Musik."], akkuSD("Handy-Akku"), AKKU_HINT),
  store("Powerbank", "Powerbank", ["Eine Powerbank wird aufgeladen. Später lädt sie ein Handy.", "Du lädst eine Powerbank zu Hause auf und nimmst sie mit in den Urlaub."], akkuSD("Powerbank"), AKKU_HINT),
  store("E-Bike-Akku", "E-Bike-Akku", ["Der Akku eines E-Bikes wird an der Steckdose geladen. Später treibt er den Motor an.", "Nachts lädt der Akku des E-Bikes. Am Morgen hilft er dir beim Fahren."], akkuSD("E-Bike-Akku"), AKKU_HINT),
  store("Autobatterie", "Autobatterie", ["Die Autobatterie wird beim Fahren geladen und startet später den Motor.", "Beim Fahren lädt sich die Autobatterie auf. Am nächsten Morgen startet sie den Motor."], akkuSD("Autobatterie"), AKKU_HINT),
  store("Laptop-Akku", "Laptop-Akku", ["Ein Laptop hängt am Netzteil. Später läuft er ohne Kabel.", "Der Laptop wird in der Schule ausgesteckt und läuft die nächsten Stunden mit dem Akku."], akkuSD("Laptop-Akku"), AKKU_HINT),
  store("Holzscheit", "Holzscheit", ["Ein Baum wächst und liefert Holz. Später verbrennt ein Scheit im Ofen.", "Aus einem Baum wird Brennholz. Im Winter heizt ein Scheit davon den Ofen."], SDS.holz),
  store("Feder", "Feder", ["Du spannst eine Feder und lässt sie dann los.", "Am Stativ hängt eine Feder mit einem Gewicht. Du ziehst sie nach unten und lässt sie dann los."], SDS.feder,
    SPANN_HINT("Die gespannte Feder bewegt sich nicht. Woran erkennst du trotzdem, dass in ihr Energie steckt?")),
  store("Bogen", "Bogen", ["Du spannst einen Bogen und schießt dann einen Pfeil ab.", "Beim Bogenschießen ziehst du die Sehne zurück und lässt sie dann los."], SDS.bogen,
    SPANN_HINT("Der gespannte Bogen ruht. Was ist an ihm anders als im entspannten Zustand?")),
  store("Spieluhr", "Spieluhr", ["Du ziehst eine Spieluhr auf. Danach spielt sie eine Melodie.", "Eine Spieluhr wird aufgedreht und spielt dann ihr Lied."], SDS.spieluhr),
  store("Luftballon", "Luftballon", ["Du bläst einen Luftballon auf und lässt ihn los.", "Ein Luftballon wird aufgeblasen und fliegt dann pfeifend durchs Zimmer."], SDS.luftballon,
    SPANN_HINT("Solange du den Ballon zuhältst, bewegt sich nichts. Was ist am Gummi anders als bei einem schlaffen Ballon?")),
  store("Gummimotor", "Gummimotor-Flugzeug", ["Du drehst den Propeller eines Spielzeugflugzeugs mit Gummiband auf. Dann lässt du ihn los.", "Bei einem Flugzeug mit Gummimotor wird das Gummiband aufgedreht, bevor es abhebt."], SDS.gummimotor,
    SPANN_HINT("Das aufgedrehte Gummiband bewegt sich noch nicht. Was ist an ihm anders als vorher?")),
  store("Schleuder", "Schleuder", ["Du spannst das Gummiband einer Schleuder und lässt es los.", "Das Gummiband einer Zwille wird weit zurückgezogen und dann losgelassen."], SDS.schleuder,
    SPANN_HINT("Das gedehnte Gummiband ruht. Was ist an ihm anders als im entspannten Zustand?")),
  store("Fahrradreifen", "Fahrradreifen", ["Du pumpst einen Fahrradreifen mit der Luftpumpe auf. Später federt er jede Unebenheit ab.", "Der Reifen eines Fahrrads wird prall aufgepumpt und drückt dann gegen die Felge."], SDS.reifen,
    SPANN_HINT("Der pralle Reifen ruht. Was ist mit der Luft im Reifen anders als bei einem platten Reifen?")),
  store("Uhrgewicht", "Uhrgewicht", ["Bei einer alten Standuhr ziehst du ein Gewicht hoch. Dann sinkt es langsam und treibt die Uhr an.", "Ein Gewicht an der Kette einer Kuckucksuhr wird nach oben gezogen und sinkt dann in zwei Tagen wieder ab."], SDS.uhrgewicht,
    HOEHE_HINT("Das Gewicht oben ruht. Warum kann es später trotzdem die Uhr antreiben?")),
  store("Stausee", "Stausee", ["Eine Pumpe füllt einen Stausee. Später fließt das Wasser wieder nach unten.", "In den Bergen pumpt man Wasser in einen Stausee. Bei Bedarf fließt es wieder ab."], SDS.stausee,
    HOEHE_HINT("Das Wasser im See ruht. Warum kann es später trotzdem etwas antreiben?")),
  store("Wasserturm", "Wasserturm", ["Eine Pumpe füllt einen Wasserturm. Später fließt das Wasser durch die Leitungen.", "Nachts füllt eine Pumpe den Wasserturm der Stadt. Tagsüber läuft das Wasser zu den Häusern."], SDS.wasserturm,
    HOEHE_HINT("Das Wasser im Turm ruht. Warum läuft es später trotzdem durch die Leitungen?")),
];

/** Rückmeldung zu einer falschen Wahl in der Mitte des Speichers: nennt den Gegenstand und was die gewählte Art mit ihm zu tun hat */
function storeMistakes(s: Store, options: EnergyForm[]): NM[] {
  const who = art(s.name);
  const generic = (o: EnergyForm): string => {
    switch (o) {
      case "bewegung": return `${who} ruht, solange die Energie aufbewahrt wird. Bewegungsenergie ist es nicht.`;
      case "thermisch": return `${who} ist beim Aufbewahren nicht heiß. Thermische Energie ist es nicht.`;
      case "strahlung": return `${who} leuchtet nicht. Strahlungsenergie ist es nicht.`;
      case "schall": return `${who} macht beim Aufbewahren keinen Ton. Schallenergie ist es nicht.`;
      case "elektrisch": return `Elektrische Energie fließt durch Kabel. ${who} bewahrt sie nicht in dieser Art auf.`;
      case "hoehe": return `${who} liegt nicht hoch. Höhenenergie ist es nicht.`;
      case "spann": return `${who} ist nicht gespannt oder gedehnt. Spannenergie ist es nicht.`;
      case "chemisch": return `Chemische Energie steckt in Brennstoffen, Nahrung und Batterien. ${who} bewahrt eine andere Art auf.`;
      default: return `Kernenergie steckt in Atomkernen. ${who} bewahrt eine andere Art auf.`;
    }
  };
  return options.filter((o) => o !== s.stored).map((o): NM => {
    const h = s.hint?.[o];
    if (h) return { option: o, message: h.message, ...(h.tag ? { tag: h.tag } : {}), ...(h.code ? { code: h.code } : {}) };
    if (o === s.load) return { option: o, tag: "Energie, die hineinfließt", code: "ener.speicher-hinein", message: `${cap(E(o))} kommt beim Laden hinein. Aufbewahrt wird eine andere Art.` };
    if (o === s.out) return { option: o, tag: "abgegebene Art", message: `${cap(E(o))} gibt ${np(s.name)} erst beim Abgeben ab. Aufbewahrt wird eine andere Art.` };
    return { option: o, tag: "andere Energieart", message: generic(o) };
  });
}

/** Bilder zu Speichern (public/bilder/<Name>.webp), wo es eins gibt */
const STORE_IMAGES: Record<string, string> = {
  "Handy-Akku": "akku-handy", Bogen: "bogen", Feder: "feder", Stausee: "stausee", Wasserturm: "wasserturm",
  Gummimotor: "gummimotor-flugzeug", Spieluhr: "spieluhr", Holzscheit: "holzscheit", Luftballon: "luftballon", Fahrradreifen: "fahrradreifen",
  Uhrgewicht: "standuhr", Schleuder: "schleuder", Powerbank: "powerbank", "Laptop-Akku": "laptop-akku", "E-Bike-Akku": "e-bike-akku", Autobatterie: "autobatterie",
};
/** Szenenbilder der Speicher-Ketten (Stufe 3), nach Ketten-id; Text der Beschreibung für Bildschirmleser */
const CHAIN_IMAGES: Record<string, [file: string, alt: string]> = {
  aufziehauto: ["aufziehauto", "Ein Aufziehauto mit sichtbarer Feder."],
  bogen: ["bogen", "Ein gespannter Bogen."],
  spieluhr: ["spieluhr", "Eine Spieluhr."],
  gummimotor: ["gummimotor-flugzeug", "Ein Spielzeugflugzeug mit Gummimotor."],
  schleuder: ["schleuder", "Eine Schleuder mit gespanntem Gummiband."],
  solargarten: ["solar-gartenlampe", "Eine Gartenlampe mit Solarzelle."],
  kurbelpowerbank: ["dynamo-powerbank", "Ein Dynamo ist mit einer Powerbank verbunden."],
  autobatterie: ["autobatterie", "Eine Autobatterie."],
  solarwasserturm: ["solar-wasserturm", "Eine Solarzelle treibt eine Pumpe an, die einen Wasserturm füllt."],
  handwasserturm: ["wasserturm-wasserrad", "Ein Wasserturm, darunter ein Wasserrad."],
  akkufahrrad: ["fahrrad-ruecklicht", "Ein Fahrrad mit Dynamo und Rücklicht."],
};

/** früherer Wortlaut eines Speicher-Textes (neu → früher), nur für den Fingerabdruck: Der Text passt jetzt zum Bild der Feder am Stativ */
const STORE_TEXT_FRUEHER: Record<string, string> = {
  "Am Stativ hängt eine Feder mit einem Gewicht. Du ziehst sie nach unten und lässt sie dann los.": "Eine Feder in einem Kugelschreiber wird zusammengedrückt und springt wieder zurück.",
};

function storeGap(rng: Rng, s: Store, level: Level): Gen {
  // Stufe 1: vier Energiearten, die zum Gegenstand passen könnten; Stufe 2: alle neun
  const plausible = shuffled(rng, (["elektrisch", "chemisch", "thermisch", "bewegung", ...[s.load, s.out]] as EnergyForm[]).filter((f) => f !== s.stored));
  const options = level === 1 ? shuffled(rng, formOptions(rng, s.stored, 4, plausible, FORMS8)) : shuffled(rng, FORMS);
  const gap = energySelect(s.stored, options, storeMistakes(s, options));
  const chain: Flow["chain"] = [
    ...(s.pre ? [s.pre.from, plain(s.pre.g)] : []),
    s.load, plain(s.laden), gap, plain(s.abgeben), s.out,
    ...(s.post ? [plain(s.post.g), s.post.out] : []),
  ] as Flow["chain"];
  const full = fd(s);
  const sentence = `${art(s.name)} speichert ${E(s.stored)}.`;
  const intro = pick(rng, s.texts);
  return {
    context: `speicher: ${s.ctx}`,
    intro: [...(STORE_IMAGES[s.name] ? [{ t: "image", src: `/bilder/${STORE_IMAGES[s.name]}.webp`, alt: s.ctx, side: true, keyAs: [] } as unknown as Content] : []), STORE_TEXT_FRUEHER[intro] ? ({ ...text(intro), keyAs: [text(STORE_TEXT_FRUEHER[intro])] } as Content) : text(intro)],
    steps: [step("Welche Energieart steckt im Speicher? Lege die Energieart auf den leeren Pfeil.", [{ t: "flow", animate: level === 1 ? "always" : "solved", chain }],
      "Der Speicher wird zuerst geladen und gibt später ab. Was bleibt dazwischen in ihm?", sentence, {
      keyInstruction: "Welche Energieart steckt im Speicher? Ziehe sie auf den Pfeil in der Mitte.",
      worked: [
        line("Laden und Abgeben", `${SPEICHER_SATZ} Der Speicher steht im Diagramm zweimal: beim Laden und beim Abgeben. Dazwischen steht auf dem Pfeil die gespeicherte Energieart.`, [full]),
        line("Die gespeicherte Art", sentence),
      ],
    })],
  };
}

// Stufe 3: lange Kette mit Speicher in der Mitte, drei Pfeile gesucht (die gespeicherte Art und zwei weitere).
// Eigene Ketten: Speicher immer „(wird geladen)“ / „(gibt ab)“, Stausee und Wasserturm mit Pumpe davor (Höhenenergie als Eingang)
const chainOf3 = (id: string, ctx: string, txt: string, arrows: EnergyForm[], glieder: Glied[]): Kette => ({ id, ctx, text: txt, arrows, glieder });
const MUSKEL_ALT: Record<string, string> = {
  aufziehauto: "Du ziehst ein Spielzeugauto mit Muskelkraft auf, dann fährt es los.",
  bogen: "Du spannst mit Muskelkraft einen Bogen und schießt einen Pfeil ab.",
  spieluhr: "Du ziehst mit Muskelkraft eine Spieluhr auf. Danach spielt sie eine Melodie.",
  gummimotor: "Du drehst mit Muskelkraft das Gummiband eines Spielzeugflugzeugs auf. Dann treibt es den Propeller an.",
  schleuder: "Du spannst mit Muskelkraft das Gummiband einer Schleuder. Beim Loslassen fliegt der Stein davon.",
};
const muskelSpeicher = (id: string, ctx: string, txt: string, name: string, picture: string, out: EnergyForm): Kette => {
  const [l, a] = pair(name, picture);
  return { ...chainOf3(id, ctx, txt, ["chemisch", "bewegung", "spann", out], [G.muskel, l, a]), ...(MUSKEL_ALT[id] ? { keyText: MUSKEL_ALT[id] } : {}) };
};
const [turmL, turmA] = pair("Wasserturm", "hochbehaelter", "(wird gefüllt)");
const [akkuL, akkuA] = pair("Akku", "batterie");
const [pbL, pbA] = pair("Powerbank", "powerbank");
const [autoL, autoA] = pair("Autobatterie", "autobatterie");

const STORE_CHAINS: Kette[] = [
  muskelSpeicher("aufziehauto", "Aufziehauto", "Du ziehst ein Spielzeugauto mit der Hand auf, dann fährt es los.", "Feder", "aufziehauto", "bewegung"),
  muskelSpeicher("bogen", "Bogen", "Du spannst mit den Armen einen Bogen und schießt einen Pfeil ab.", "Bogen", "bogen", "bewegung"),
  muskelSpeicher("spieluhr", "Spieluhr", "Du ziehst mit deiner Hand eine Spieluhr auf. Danach spielt sie eine Melodie.", "Spieluhr", "spieluhr", "schall"),
  muskelSpeicher("gummimotor", "Gummimotor-Flugzeug", "Du drehst mit den Fingern das Gummiband eines Spielzeugflugzeugs auf. Dann treibt es den Propeller an.", "Gummiband", "gummimotor-flugzeug", "bewegung"),
  muskelSpeicher("schleuder", "Schleuder", "Du spannst mit den Fingern das Gummiband einer Schleuder. Beim Loslassen fliegt der Stein davon.", "Gummiband", "schleuder", "bewegung"),
  ketteMit("solargarten"),
  chainOf3("kurbelpowerbank", "Dynamo mit Powerbank", "Du kurbelst einen Dynamo. Er lädt eine Powerbank. Später leuchtet damit eine LED.",
    ["chemisch", "bewegung", "elektrisch", "chemisch", "elektrisch", "strahlung"], [G.muskel, G.dynamo, pbL, pbA, G.led]),
  chainOf3("autobatterie", "Autobatterie", "Der Automotor treibt einen Generator an. Er lädt die Autobatterie. Später dreht die Batterie einen Elektromotor, der den Motor startet.",
    ["chemisch", "bewegung", "elektrisch", "chemisch", "elektrisch", "bewegung"], [{ name: "Automotor" }, G.generator, autoL, autoA, G.motor]),
  chainOf3("solarwasserturm", "Solar-Wasserturm", "Eine Solarzelle treibt einen Elektromotor an. Er treibt eine Pumpe an, die einen Wasserturm füllt.",
    ["strahlung", "elektrisch", "bewegung", "hoehe", "hoehe", "hoehe"], [G.solarzelle, G.motor, G.pumpe, turmL, turmA]),
  chainOf3("handwasserturm", "Wasserturm und Wasserrad", "Du pumpst Wasser in einen Wasserturm. Später treibt das Wasser ein Wasserrad an, das einen Generator antreibt.",
    ["chemisch", "bewegung", "hoehe", "hoehe", "hoehe", "bewegung", "elektrisch"], [G.muskel, G.pumpe, turmL, turmA, G.wasserrad, G.generator]),
  chainOf3("akkufahrrad", "Dynamo und Akku", "Beim Treten lädt ein Dynamo einen Akku. Später leuchtet damit ein Rücklicht.",
    ["chemisch", "bewegung", "elektrisch", "chemisch", "elektrisch", "strahlung"], [G.muskel, G.dynamo, akkuL, akkuA, G.led]),
];

/** Rückmeldung zu einer falschen Energieart auf Pfeil i (ohne Hinweis auf gestrichelte Pfeile: das Diagramm zeigt keine) */
function chainMistakes(k: Kette, i: number, options: readonly EnergyForm[], stored: number): NM[] {
  const n = k.glieder.length;
  const a = k.arrows[i] as EnergyForm;
  const left = i > 0 ? k.glieder[i - 1] : undefined;
  const right = i < n ? k.glieder[i] : undefined;
  const prev = i > 0 ? k.arrows[i - 1] : undefined;
  const next = i < n ? k.arrows[i + 1] : undefined;
  const out: NM[] = [];
  for (const o of options) {
    if (o === a) continue;
    const mk = (tag: string, message: string, code?: string): NM => ({ option: o, tag, message, ...(code ? { code } : {}) });
    const isStoredArrow = i === stored;
    if (isStoredArrow) {
      const speicher = left ? np(left.name) : "der Speicher";
      if (o === prev && o === "elektrisch" && left && /akku|batterie|powerbank/i.test(left.name)) out.push(mk("Speicherart", `Elektrische Energie fließt hinein und heraus. ${cap(speicher)} bewahrt eine andere Art auf.`, "ener.akku-elektrisch"));
      else if (o === prev) out.push(mk("Energie, die hineinfließt", `${cap(E(o))} kommt beim Laden hinein. Aufbewahrt wird eine andere Art.`, "ener.speicher-hinein"));
      else if (o === next) out.push(mk("abgegebene Art", `${cap(E(o))} gibt ${speicher} erst beim Abgeben ab. Aufbewahrt wird eine andere Art.`));
      else out.push(mk("andere Energieart", `${cap(speicher)} bewahrt keine ${E(o)} auf.`));
    } else if (left && !left.storage && o === prev && !Array.isArray(prev)) {
      out.push(mk("nicht umgewandelt", `${withArt(left.name)} ändert die Energieart. ${cap(E(o))} steht schon davor.`, "ener.nicht-gewandelt"));
    } else if (left?.storage && o === k.arrows[stored]) {
      out.push(mk("gespeicherte Art", `${cap(E(o))} steckt im Speicher. Hier steht, was er beim Abgeben liefert.`));
    } else if (left && !left.storage && left.env?.includes(o)) {
      out.push(mk("nebenbei abgegeben", `${withArt(left.name)} gibt ${E(o)} nur nebenbei an die Umgebung ab. Hier steht, was ${pronoun(np(left.name)).toLowerCase()} weitergibt.`, "ener.thermisch-statt"));
    } else if (right && !right.storage && next !== undefined && !Array.isArray(next) && o === next) {
      out.push(mk("zu weit gedacht", `Das gibt ${np(right.name)} erst ab. Hier steht, was ${pronoun(np(right.name)).toLowerCase()} aufnimmt.`, "ener.zu-weit"));
    } else if (right?.storage) {
      out.push(o === k.arrows[stored]
        ? mk("gespeicherte Art", `${cap(E(o))} steckt erst nach dem Laden im Speicher. Hier steht, was hineinfließt.`)
        : mk("andere Energieart", `Beim Laden kommt keine ${E(o)} hinein.`));
    } else if (right && IO[right.name]) {
      out.push(mk("andere Energieart", `${withArt(right.name)} nimmt keine ${E(o)} auf.`));
    } else if (left) {
      out.push(mk("andere Energieart", `${withArt(left.name)} gibt keine ${E(o)} ab.`));
    }
  }
  return out;
}

function storeChain(rng: Rng): Gen {
  const k = pick(rng, STORE_CHAINS);
  const j = k.glieder.findIndex((g, i) => g.storage && g.sub?.startsWith("(wird") && k.glieder[i + 1]?.storage);
  const stored = j + 1;
  const candidates = k.arrows.map((_, i) => i).filter((i) => i !== stored && !Array.isArray(k.arrows[i]) && k.arrows[i] !== k.arrows[stored]);
  const gapIdx = [stored, ...sample(rng, candidates, 2)].sort((a, b) => a - b);
  const prefer = (i: number): EnergyForm[] => [k.arrows[i - 1], k.arrows[i + 1]].filter((f): f is EnergyForm => typeof f === "string");
  const chain: Flow["chain"] = [];
  const arrowAt = (i: number): Flow["chain"][number] => {
    if (!gapIdx.includes(i)) return k.arrows[i];
    const answer = k.arrows[i] as EnergyForm;
    const options = shuffled(rng, formOptions(rng, answer, 6, prefer(i), FORMS8));
    return energySelect(answer, options, chainMistakes(k, i, options, stored));
  };
  k.glieder.forEach((g, i) => { chain.push(arrowAt(i)); chain.push(plain(g)); });
  const last = k.arrows[k.glieder.length];
  chain.push(Array.isArray(last) ? last : arrowAt(k.glieder.length));
  const full: Content = { t: "flow", animate: "always", chain: k.arrows.flatMap((a, i) => (i < k.glieder.length ? [a, plain(k.glieder[i])] : [a])) as Flow["chain"] };
  const klammerlos = (sub?: string) => (sub ?? "").replace(/[()]/g, "");
  const sentence = `Auf dem Pfeil zwischen „${klammerlos(k.glieder[j].sub)}“ und „${klammerlos(k.glieder[j + 1].sub)}“ steht ${E(k.arrows[stored] as EnergyForm)}: ${art(k.glieder[j].name)} bewahrt ${E(k.arrows[stored] as EnergyForm)} auf.`;
  return {
    context: `speicherkette: ${k.ctx}`,
    intro: [...(CHAIN_IMAGES[k.id] ? [{ t: "image", src: `/bilder/${CHAIN_IMAGES[k.id][0]}.webp`, alt: CHAIN_IMAGES[k.id][1], side: true, keyAs: [] } as unknown as Content] : []), kText(k)],
    steps: [step("Ordne jedem leeren Pfeil seine Energieart zu. Einer der Pfeile zeigt, was im Speicher aufbewahrt wird.", [{ t: "flow", animate: "solved", chain }],
      "Jeder Pfeil zeigt, was das Kästchen links abgibt und das Kästchen rechts aufnimmt. Der Pfeil zwischen den zwei Kästchen des Speichers trägt die gespeicherte Energieart.", sentence, {
      worked: [line("Die Kette", k.text, [full]), line("Gespeichert", `${SPEICHER_SATZ} ${sentence}`)],
    })],
  };
}

const speicherEnergieart: BlockDef = {
  id: "speicher-energieart",
  levels: [1, 2, 3],
  generate: (level, rng) => {
    burn(rng, "speicher");
    if (level === 1) return storeGap(rng, pick(rng, STORES), level);
    if (level === 2) return storeGap(rng, pick(rng, STORES), level);
    return storeChain(rng);
  },
};

export const energie2Blocks: BlockDef[] = [wandlerOderSpeicher, welcherWandler, speicherEnergieart];
