// Kapitel „Energie“ (Physik Klasse 7), Übung N1 kette-bauen „Baue eine Energiekette“ (Abschnitt 1.3), nach NEUE-AUFGABENTYPEN.md:
// Anfang (Energieart) und Ziel (genau eine Energieart) stehen fest, die Kinder legen Geräte-Karten auf leere Plätze. Geprüft wird nach Regeln
// (physik/kettencheck.ts), darum können mehrere Ketten richtig sein. Der Generator berechnet alle Lösungen (kettenLoesungen) und nimmt eine
// davon als Musterlösung. Jede Karte trägt nimmt/gibt (Speicher: zwei Phasen) in der Aufgabe selbst.
//  Stufe 1:  ein freies Kästchen, drei Karten (eine richtige, zwei Ablenker, die jeweils nur auf einer Seite passen); die Pfeile beschriften sich selbst.
//  Stufe 2:  zwei freie Kästchen, fünf Karten (Motor und Generator, ein Speicher als Ablenker); Karten und Pfeile werden zusammen geprüft.
//  Stufe 3a: Speicher in der Mitte (Doppelplatz), 4 Plätze, Pfeile selbst beschriften.
//  Stufe 3b: höchstens zwei Wandler (ein Speicher zählt als einer), drei Plätze, einer darf leer bleiben.
// Festes Modell: Batterie und Akku speichern chemische Energie; die Pumpe wandelt Bewegungsenergie in Höhenenergie. Geräte mit zwei Ausgängen
// (Kerze, Föhn) sind keine Karten; der Föhn kommt nur als Ziel vor, und dann nennt das Ziel genau eine der beiden Energiearten.
import { kettenGlieder, kettenLoesungen, kettenPfeile } from "../physik/kettencheck";
import type { BlockDef, Content, EnergyForm, FlowBox, FlowContent, KettenKarte, KettenbauGap, Level, Rng, Step } from "../types";
import { GERAETE_TABELLE, SPEICHER, type GeraetKey } from "./energie-geraete";
import { E, line, pick, shuffled, step } from "./util-energie";

type Gen = ReturnType<BlockDef["generate"]>;

// ---------------------------------------------------------------------------
// Karten

/** Name auf der Karte, wo er vom Namen in der Tabelle abweicht („Windrädchen“: heiße Luft treibt es an, kein Dampf) */
const NAME: Partial<Record<GeraetKey, string>> = { windraedchen: "Windrädchen" };

/** Wandler aus der Geräte-Tabelle (nur Geräte mit einem Ausgang) */
function wandler(key: GeraetKey): KettenKarte {
  const g: { name: string; det: "der" | "die" | "das"; from: EnergyForm; to: EnergyForm; picture?: string } = GERAETE_TABELLE[key];
  return { id: key, name: NAME[key] ?? g.name, det: g.det, nimmt: g.from, gibt: g.to, ...(g.picture !== undefined ? { picture: g.picture } : {}) };
}

/** Speicher auf zwei Plätzen: lädt (nimmt a auf, bewahrt s auf) und gibt später ab (s → a) */
function paarSpeicher(key: "akku" | "feder", a: EnergyForm): KettenKarte {
  const s: { name: string; det: "der" | "die" | "das"; stored: EnergyForm; picture?: string } = SPEICHER[key];
  return { id: key, name: s.name, det: s.det, ...(s.picture !== undefined ? { picture: s.picture } : {}), speicher: true, phasen: [{ nimmt: a, gibt: s.stored }, { nimmt: s.stored, gibt: a }] };
}

/** Wandler: die Karten, aus denen die Ketten entstehen */
const WANDLER_KEYS: GeraetKey[] = [
  "solarzelle", "pflanze", "generator", "pumpe", "glocke", "motor", "gluehlampe", "led", "lautsprecher", "herdplatte", "heizplatte",
  "muskel", "wasserrad", "mikrofon", "windraedchen",
];
export const WANDLER: KettenKarte[] = WANDLER_KEYS.map(wandler);
/** Batterie: ein Speicher auf einem Platz (nimmt chemische Energie auf, gibt elektrische ab) */
export const BATTERIE: KettenKarte = { id: "batterie", name: SPEICHER.batterie.name, det: SPEICHER.batterie.det, nimmt: SPEICHER.batterie.stored, gibt: "elektrisch", speicher: true };
export const AKKU: KettenKarte = paarSpeicher("akku", "elektrisch");
export const FEDER: KettenKarte = paarSpeicher("feder", "bewegung");
/** alle Karten, die in Aufgaben vorkommen können */
export const ALLE_KARTEN: KettenKarte[] = [...WANDLER, BATTERIE, AKKU, FEDER];

/** Karte mit demselben Eingang und Ausgang (zweiter Wandler für dieselbe Aufgabe) */
const gleich = (a: KettenKarte, b: KettenKarte) => a.id !== b.id && !a.phasen && !b.phasen && a.nimmt === b.nimmt && a.gibt === b.gibt;
/** Gegenstück: nimmt auf, was die Karte abgibt, und gibt ab, was sie aufnimmt (Motor und Generator) */
const gegenstueck = (a: KettenKarte, b: KettenKarte) => !a.phasen && !b.phasen && a.id !== b.id && a.nimmt === b.gibt && a.gibt === b.nimmt;

// ---------------------------------------------------------------------------
// Anfang und Ziel

/** Anfangsenergie: Satz über die Lage am Anfang. Er nennt kein Gerät der Kette (außer dem Speicher, der selbst der Anfang ist). */
const START_TEXT: Record<EnergyForm, string[]> = {
  strahlung: ["Die Sonne scheint.", "Die Sonne scheint auf ein Dach."],
  bewegung: ["Du drehst an einer Kurbel."],
  hoehe: ["Wasser steht hoch oben im Stausee.", "Auf dem Dach steht eine volle Regentonne."],
  chemisch: ["Du hast gefrühstückt."],
  elektrisch: ["Aus der Steckdose kommt Strom.", "Im Haus liegt eine Steckdose bereit."],
  schall: ["Jemand singt.", "Jemand ruft laut."],
  thermisch: ["Heiße Luft steigt auf.", "Über einer Flamme steigt heiße Luft auf."],
  spann: [], kern: [],
};
const START_BATTERIE = ["In einer Batterie steckt Energie."];

/** Zielenergie: Satz über das Ziel (Gerätenamen nur, wo die Karten den Namen nicht verraten) */
const ZIEL_TEXT: Record<EnergyForm, string[]> = {
  bewegung: ["Am Ende soll sich etwas drehen.", "Am Ende soll sich etwas bewegen."],
  elektrisch: ["Am Ende soll Strom fließen."],
  strahlung: ["Am Ende soll es hell werden.", "Am Ende soll etwas leuchten."],
  schall: ["Am Ende soll es laut werden.", "Am Ende soll Musik erklingen."],
  thermisch: ["Am Ende soll etwas heiß werden."],
  hoehe: ["Am Ende soll Wasser nach oben gelangen."],
  chemisch: [], spann: [], kern: [],
};
/** Geräte mit zwei Ausgängen kommen nur als Ziel vor, und dann nennt das Ziel genau eine der beiden Energiearten (Föhn: thermisch und Bewegung) */
const ZIEL_ZWEI: Partial<Record<EnergyForm, { text: string; geraet: string }[]>> = {
  thermisch: [{ text: "Am Ende soll ein Föhn heiße Luft machen.", geraet: "Föhn" }],
  bewegung: [{ text: "Am Ende soll ein Föhn Luft bewegen.", geraet: "Föhn" }],
};

// ---------------------------------------------------------------------------
// Aufgabe zusammensetzen

export interface Plan {
  start: EnergyForm;
  startText: string;
  ziel: EnergyForm;
  zielText: string;
  places: number;
  fest?: (string | null)[];
  doppel?: number;
  leer?: number;
  maxWandler?: number;
  pfeile: "auto" | "kind";
  karten: KettenKarte[];
  demo?: KettenbauGap["demo"];
}

/** Aufgabe aus dem Plan: berechnet alle Lösungen, nimmt eine als Musterlösung und nennt die Ablenker. null = keine Lösung. */
export function gapVon(plan: Plan, rng: Rng, loesungen?: { out?: (string | null)[][] }): KettenbauGap | null {
  const proto: KettenbauGap = {
    gap: "kettenbau", start: plan.start, ziel: plan.ziel, places: plan.places,
    ...(plan.fest ? { fest: plan.fest } : {}), ...(plan.doppel !== undefined ? { doppel: plan.doppel } : {}), ...(plan.leer ? { leer: plan.leer } : {}),
    ...(plan.maxWandler !== undefined ? { maxWandler: plan.maxWandler } : {}), pfeile: plan.pfeile, karten: plan.karten,
    answer: { slots: [], arrows: [] }, ...(plan.demo ? { demo: plan.demo } : {}),
  };
  const alle = kettenLoesungen(proto);
  if (alle.length === 0) return null;
  // Eine Karte, die Anfang und Ziel allein verbindet (Kurbel, Glocke, Schall), wäre physikalisch richtig, würde aber als „zu kurz“ abgelehnt:
  // sie liegt nur im Vorrat, wenn sie selbst zu einer Lösung gehört
  const inLoesung = new Set(alle.flat().filter((id): id is string => !!id));
  if (!plan.fest && plan.karten.some((karte) => !karte.phasen && karte.nimmt === plan.start && karte.gibt === plan.ziel && !inLoesung.has(karte.id))) return null;
  if (loesungen) loesungen.out = alle;
  const slots = alle[Math.floor(rng() * alle.length)];
  const benutzt = new Set(alle.flat().filter((id): id is string => !!id));
  const fest = new Set((plan.fest ?? []).filter((id): id is string => !!id));
  return { ...proto, ablenker: plan.karten.filter((karte) => !benutzt.has(karte.id) && !fest.has(karte.id)).map((karte) => karte.id), answer: { slots, arrows: kettenPfeile(proto, slots) } };
}

/** Diagramm der Musterlösung ohne Lücken (Lösungsweg) */
function loesungFluss(gap: KettenbauGap): FlowContent {
  const kasten = (karte: KettenKarte, sub?: string): FlowBox => ({ name: karte.name, ...(sub ? { sub } : {}), ...(karte.speicher ? { storage: true } : {}), ...(karte.picture !== undefined ? { picture: karte.picture } : {}) });
  const chain: FlowContent["chain"] = [gap.start];
  for (const glied of kettenGlieder(gap, gap.answer.slots)) {
    if (glied.paar && glied.karte.phasen) chain.push(kasten(glied.karte, "(wird geladen)"), glied.karte.phasen[0].gibt, kasten(glied.karte, "(gibt ab)"), glied.gibt);
    else chain.push(kasten(glied.karte), glied.gibt);
  }
  return { t: "flow", animate: "always", chain };
}

/** Satz zu einem Glied: „Der Elektromotor nimmt elektrische Energie auf und gibt Bewegungsenergie ab.“ */
function gliedSatz(karte: KettenKarte): string {
  const der = { der: "Der", die: "Die", das: "Das" }[karte.det];
  if (karte.phasen) return `${der} ${karte.name} nimmt zuerst ${E(karte.phasen[0].nimmt)} auf und bewahrt ${E(karte.phasen[0].gibt)} auf. Später gibt ${karte.det === "die" ? "sie" : karte.det === "das" ? "es" : "er"} ${E(karte.phasen[1].gibt)} ab.`;
  return `${der} ${karte.name} nimmt ${E(karte.nimmt!)} auf und gibt ${E(karte.gibt!)} ab.`;
}

/** Schritt mit der Aufgabe: Anweisung, Hinweis zu den Rändern, Darstellung, Tipp und Lösungsweg */
function schritt(instruction: string, gap: KettenbauGap, startText: string, zielText: string, hint: string, extra: string[] = [], zweiAusgaenge?: string): Step {
  const glieder = kettenGlieder(gap, gap.answer.slots);
  const fluss = loesungFluss(gap);
  const namen = glieder.map((glied) => glied.karte.name).join(", dann ");
  const hatSpeicher = gap.karten.some((karte) => karte.speicher);
  const notes = [...(hatSpeicher ? ["Karten mit Doppelrand sind Speicher, die anderen Karten sind Wandler."] : []), ...extra];
  // Eine Glocke macht keine Musik: liegt sie im Vorrat, heißt das Ziel „laut“ (der Fingerabdruck bleibt beim früheren Wortlaut)
  const ohneMusik = gap.ziel === "schall" && /Musik/.test(zielText) && gap.karten.some((karte) => karte.id === "glocke");
  const zielSicht = ohneMusik ? "Am Ende soll es laut werden." : zielText;
  const knoten = (ziel: string) => ({ t: "kettenbau" as const, startText, zielText: ziel, ...(notes.length ? { hinweise: notes } : {}), draw: gap });
  const content: Content[] = [ohneMusik ? { ...knoten(zielSicht), keyAs: [knoten(zielText)] } : knoten(zielText)];
  const worked = [
    line("Anfang und Ziel", `Am Anfang steckt ${E(gap.start)}. Am Ende soll ${E(gap.ziel)} herauskommen.${zweiAusgaenge ? ` ${zweiAusgaenge}` : ""}`),
    line("Die Kette", `Eine richtige Kette: ${namen}.`, [fluss]),
    ...glieder.map((glied) => line(glied.karte.name, gliedSatz(glied.karte))),
    ...(gap.leer ? [line("Leerer Platz", "Ein Platz darf leer bleiben. Dann verbinden sich die Pfeile davor und danach.")] : []),
  ];
  return step(instruction, content, hint, `Eine richtige Kette ist: ${namen}. Jedes Gerät nimmt auf, was das Gerät davor abgibt, und das letzte gibt ${E(gap.ziel)} ab.`, { worked });
}

// ---------------------------------------------------------------------------
// Stufe 1: ein freies Kästchen

const TIPP_1 = "Welche Energieart kommt an dieser Stelle an, und welche soll dort herauskommen? Die richtige Karte passt auf beide Seiten.";
const TIPP_2 = "Frage dich an jeder Stelle: Welche Energie kommt hier an? Das Gerät muss genau diese Energieart aufnehmen. Fange vorne an.";
const TIPP_3A = "Frage dich an jeder Stelle: Welche Energie kommt hier an? Ein Speicher bewahrt Energie auf. Welche Energieart nimmt er auf, welche bewahrt er auf, welche gibt er später ab?";
const TIPP_3B = "Was muss am Ende herauskommen? Welche Karte gibt genau das ab? Ein Speicher zählt als ein Wandler. Was braucht diese Karte, und welche Karte liefert es?";

/** Karten, aus denen die Ketten der Stufen 1 bis 3 entstehen (die Pflanze nur als Ablenker) */
const BAUSTEINE: KettenKarte[] = [...WANDLER.filter((karte) => karte.id !== "pflanze"), BATTERIE];

function stufe1(rng: Rng): Gen {
  const fest = rng() < 0.6;
  const xs = shuffled(rng, BAUSTEINE);
  for (const x of xs) {
    // Nachbarn des freien Platzes: Anfang/Ziel oder ein festes Gerät
    const nebenGeraete = fest ? shuffled(rng, BAUSTEINE).filter((f) => f.id !== x.id && !gleich(f, x)) : [null];
    for (const f of nebenGeraete) {
      const links = f === null ? undefined : rng() < 0.5; // fest liegt links (true) oder rechts (false) vom freien Platz
      let start: EnergyForm, ziel: EnergyForm, L: EnergyForm, R: EnergyForm;
      if (f === null) { start = L = x.nimmt!; ziel = R = x.gibt!; }
      else if (links) { if (f.gibt !== x.nimmt) continue; start = f.nimmt!; L = f.gibt!; R = ziel = x.gibt!; }
      else { if (f.nimmt !== x.gibt) continue; start = L = x.nimmt!; R = f.nimmt!; ziel = f.gibt!; }
      if (start === ziel || (f !== null && (start === L || L === ziel))) continue;
      const ruest = WANDLER.filter((c) => c.id !== x.id && c.id !== f?.id && !gleich(c, x) && (f === null || !gleich(c, f)));
      const ablinks = shuffled(rng, ruest.filter((c) => c.nimmt === L && c.gibt !== R && c.gibt !== L));
      const ablrechts = shuffled(rng, ruest.filter((c) => c.gibt === R && c.nimmt !== L && c.nimmt !== R));
      if (!ablinks.length || !ablrechts.length) continue;
      const karten = shuffled(rng, [x, ablinks[0], ablrechts[0]]);
      const festListe = f === null ? undefined : (links ? [f.id, null] : [null, f.id]);
      const plan: Plan = {
        start, ziel, places: f === null ? 1 : 2, pfeile: "auto", demo: "zug",
        startText: pick(rng, startTexte(start, [x, f])),
        zielText: pick(rng, ZIEL_TEXT[ziel].length ? ZIEL_TEXT[ziel] : ["Am Ende soll etwas Neues entstehen."]),
        karten: f === null ? karten : [...karten, f],
        ...(festListe ? { fest: festListe } : {}),
      };
      const sol: { out?: (string | null)[][] } = {};
      const gap = gapVon(plan, rng, sol);
      if (!gap || (sol.out?.length ?? 0) !== 1) continue;
      // die Karten im Vorrat sind die drei (feste Karte gehört nicht dazu)
      return { context: `kette-bauen: ${start} nach ${ziel}`, steps: [schritt(
        "Baue die Energiekette: Lege die passende Karte auf den leeren Platz.", gap, plan.startText, plan.zielText, TIPP_1)] };
    }
  }
  throw new Error("kette-bauen: keine Aufgabe für Stufe 1");
}

/** Satz zur Anfangsenergie, der zu den Karten der Kette passt (die Batterie als erstes Gerät hat ihren eigenen Satz) */
function startTexte(start: EnergyForm, karten: (KettenKarte | null)[]): string[] {
  if (start === "chemisch") return karten.some((karte) => karte?.id === "batterie") ? START_BATTERIE : START_TEXT.chemisch;
  return START_TEXT[start];
}

// ---------------------------------------------------------------------------
// Stufe 2: zwei freie Kästchen

/** Zweier-Ketten: erstes Gerät gibt ab, was das zweite aufnimmt; Anfang, Mitte und Ziel sind verschieden */
function zweierKetten(): [KettenKarte, KettenKarte][] {
  const out: [KettenKarte, KettenKarte][] = [];
  for (const a of WANDLER) for (const b of WANDLER) {
    if (a.id === b.id || a.gibt !== b.nimmt || a.nimmt === b.gibt || a.nimmt === a.gibt) continue;
    if (a.id === "pflanze" || b.id === "pflanze") continue;
    out.push([a, b]);
  }
  return out;
}
const ZWEIER = zweierKetten();

function stufe2(rng: Rng): Gen {
  const ketten = shuffled(rng, ZWEIER);
  for (const [a, b] of ketten) {
    if (gleich(a, b)) continue;
    if (a.nimmt === "chemisch" && a.id !== "muskel") continue;
    const gegen = shuffled(rng, WANDLER.filter((c) => (gegenstueck(c, a) || gegenstueck(c, b)) && !gleich(c, a) && !gleich(c, b)));
    if (!gegen.length) continue;
    const speicher = pick(rng, [AKKU, BATTERIE, FEDER]);
    for (let versuch = 0; versuch < 12; versuch++) {
      const rest = shuffled(rng, WANDLER.filter((c) => ![a, b, gegen[0]].some((k) => k.id === c.id || gleich(c, k))));
      const karten = shuffled(rng, [a, b, gegen[0], speicher, rest[versuch % rest.length]]);
      const start = a.nimmt!, ziel = b.gibt!;
      if (start === "chemisch" && karten.some((k) => k.id === "batterie")) continue;
      const plan: Plan = { start, ziel, places: 2, pfeile: "kind", karten, startText: pick(rng, startTexte(start, [a])), zielText: pick(rng, ZIEL_TEXT[ziel].length ? ZIEL_TEXT[ziel] : ["Am Ende soll etwas Neues entstehen."]) };
      const sol: { out?: (string | null)[][] } = {};
      const gap = gapVon(plan, rng, sol);
      if (!gap || (sol.out?.length ?? 0) !== 1 || (gap.ablenker?.length ?? 0) !== 3) continue;
      return { context: `kette-bauen: ${start} nach ${ziel}`, steps: [schritt(
        "Baue die Energiekette: Lege die Karten auf die leeren Plätze und beschrifte die Pfeile.", gap, plan.startText, plan.zielText, TIPP_2)] };
    }
  }
  throw new Error("kette-bauen: keine Aufgabe für Stufe 2");
}

// ---------------------------------------------------------------------------
// Stufe 3a: Speicher in der Mitte

function stufe3a(rng: Rng): Gen {
  const speichers = shuffled(rng, [AKKU, FEDER]);
  for (const st of speichers) {
    const a = st.phasen![0].nimmt;
    const vorne = shuffled(rng, WANDLER.filter((c) => c.gibt === a && c.id !== "pflanze" && (c.nimmt !== "chemisch" || c.id === "muskel")));
    const hinten = shuffled(rng, WANDLER.filter((c) => c.nimmt === a && c.id !== "pflanze"));
    for (const w1 of vorne) for (const w2 of hinten) {
      if (w1.id === w2.id || gleich(w1, w2)) continue;
      const anderer = st.id === "akku" ? FEDER : AKKU;
      const geg = shuffled(rng, WANDLER.filter((c) => (gegenstueck(c, w1) || gegenstueck(c, w2)) && !gleich(c, w1) && !gleich(c, w2)));
      const rest = shuffled(rng, WANDLER.filter((c) => c.id !== w1.id && c.id !== w2.id && !gleich(c, w1) && !gleich(c, w2) && c.id !== geg[0]?.id));
      for (let versuch = 0; versuch < 10; versuch++) {
        const karten = shuffled(rng, [w1, st, w2, anderer, ...(geg.length ? [geg[0]] : []), rest[versuch % rest.length]]);
        const start = w1.nimmt!, ziel = w2.gibt!;
        const plan: Plan = {
          start, ziel, places: 4, doppel: 1, pfeile: "kind", demo: "speicher", karten,
          startText: pick(rng, startTexte(start, [w1])), zielText: pick(rng, ZIEL_TEXT[ziel].length ? ZIEL_TEXT[ziel] : ["Am Ende soll etwas Neues entstehen."]),
        };
        const sol: { out?: (string | null)[][] } = {};
        const gap = gapVon(plan, rng, sol);
        if (!gap || (sol.out?.length ?? 0) !== 1 || (gap.ablenker?.length ?? 0) < 3) continue;
        return { context: `kette-bauen: ${start} über ${st.name} nach ${ziel}`, steps: [schritt(
          "Baue die Energiekette: Der Speicher gehört auf den Doppelplatz, danach beschriftest du die Pfeile.", gap, plan.startText, plan.zielText, TIPP_3A)] };
      }
    }
  }
  throw new Error("kette-bauen: keine Aufgabe für Stufe 3a");
}

// ---------------------------------------------------------------------------
// Stufe 3b: höchstens zwei Wandler

/** Glieder für Zweier-Ketten mit Speicher: Wandler, Batterie oder Akku (der Akku belegt zwei Plätze, zählt aber als ein Wandler) */
interface GliedDef { karte: KettenKarte; ein: EnergyForm; aus: EnergyForm }
const GLIEDER: GliedDef[] = [
  ...WANDLER.filter((c) => c.id !== "pflanze").map((karte) => ({ karte, ein: karte.nimmt!, aus: karte.gibt! })),
  { karte: AKKU, ein: "elektrisch", aus: "elektrisch" },
];

function stufe3b(rng: Rng): Gen {
  const paare: [GliedDef, GliedDef][] = [];
  for (const a of GLIEDER) for (const b of GLIEDER) {
    if (a.karte.id === b.karte.id || a.aus !== b.ein || a.ein === b.aus) continue;
    if (a.karte.phasen && b.karte.phasen) continue;
    if (a.ein === "chemisch" && a.karte.id !== "muskel") continue;
    paare.push([a, b]);
  }
  for (const [a, b] of shuffled(rng, paare)) {
    const start = a.ein, ziel = b.aus;
    const basis = [a.karte, b.karte];
    const zwilling = shuffled(rng, WANDLER.filter((c) => c.id !== "pflanze" && !basis.some((k) => k.id === c.id) && basis.some((k) => gleich(c, k))));
    // Umweg: drei Wandler, die physikalisch von Anfang zu Ziel führen, aber zu viele sind
    const umweg = dreierUmweg(rng, start, ziel, basis);
    for (let versuch = 0; versuch < 10; versuch++) {
      const mitZwilling = rng() < 0.35 && zwilling.length > 0;
      const mitUmweg = umweg !== null && rng() < 0.75;
      const gruppe = [...basis, ...(mitZwilling ? [zwilling[0]] : []), ...(mitUmweg ? umweg! : [])];
      const rest = shuffled(rng, [...WANDLER, BATTERIE, AKKU, FEDER].filter((c) => !gruppe.some((k) => k.id === c.id) && !basis.some((k) => gleich(c, k)) && c.id !== "pflanze"));
      const karten = shuffled(rng, [...gruppe, ...rest.slice(versuch % 3, versuch % 3 + Math.max(0, 5 - gruppe.length))]);
      if (karten.length < 4 || karten.length > 7) continue;
      const zwei = ZIEL_ZWEI[ziel] && rng() < 0.3 ? pick(rng, ZIEL_ZWEI[ziel]!) : null;
      const plan: Plan = {
        start, ziel, places: 3, leer: 1, maxWandler: 2, pfeile: "kind", karten,
        startText: pick(rng, startTexte(start, [a.karte])),
        zielText: zwei ? zwei.text : pick(rng, ZIEL_TEXT[ziel].length ? ZIEL_TEXT[ziel] : ["Am Ende soll etwas Neues entstehen."]),
      };
      const sol: { out?: (string | null)[][] } = {};
      const gap = gapVon(plan, rng, sol);
      if (!gap) continue;
      // alle Lösungen benutzen nur die gewollten Karten: die Kette selbst und (wenn dabei) ihren Zwilling
      const erlaubt = new Set([...basis.map((k) => k.id), ...(mitZwilling ? [zwilling[0].id] : [])]);
      if (sol.out!.some((slots) => slots.some((id) => id && !erlaubt.has(id)))) continue;
      const extra = ["Ein Platz darf leer bleiben.", ...(karten.some((karte) => karte.speicher) ? ["Ein Speicher zählt als ein Wandler."] : [])];
      return { context: `kette-bauen: ${start} nach ${ziel} mit höchstens zwei Wandlern`, steps: [schritt(
        "Baue die Energiekette mit höchstens zwei Wandlern und beschrifte die Pfeile.", gap, plan.startText, plan.zielText, TIPP_3B, extra,
        zwei ? `Gesucht ist hier nur ${E(ziel)}. Ein ${zwei.geraet} gibt zwei Energiearten ab, dieses Ziel meint nur eine davon.` : undefined)] };
    }
  }
  throw new Error("kette-bauen: keine Aufgabe für Stufe 3b");
}

/** drei Wandler, die von start zu ziel führen und keinen der Basis-Wandler benutzen (der Umweg ist zu lang, also kein Weg) */
function dreierUmweg(rng: Rng, start: EnergyForm, ziel: EnergyForm, basis: KettenKarte[]): KettenKarte[] | null {
  const frei = WANDLER.filter((c) => c.id !== "pflanze" && !basis.some((k) => k.id === c.id || gleich(c, k)) && (c.nimmt !== "chemisch" || c.id === "muskel"));
  const out: KettenKarte[][] = [];
  for (const d1 of frei) {
    if (d1.nimmt !== start) continue;
    for (const d2 of frei) {
      if (d2.id === d1.id || d2.nimmt !== d1.gibt) continue;
      for (const d3 of frei) {
        if (d3.id === d1.id || d3.id === d2.id || d3.nimmt !== d2.gibt || d3.gibt !== ziel) continue;
        out.push([d1, d2, d3]);
      }
    }
  }
  return out.length ? pick(rng, out) : null;
}

// ---------------------------------------------------------------------------

/** Die ersten Zufallszahlen aufeinanderfolgender Startwerte hängen zusammen: einige verwerfen (wie energie-zufall.ts) */
const warm = (rng: Rng, n = 13) => { for (let i = 0; i < n; i++) rng(); };

const ketteBauen: BlockDef = {
  id: "kette-bauen",
  levels: [1, 2, 3],
  generate: (level: Level, rng: Rng): Gen => {
    warm(rng);
    if (level === 1) return stufe1(rng);
    if (level === 2) return stufe2(rng);
    return rng() < 0.5 ? stufe3a(rng) : stufe3b(rng);
  },
};

export const energie7KettenbauBlocks: BlockDef[] = [ketteBauen];
