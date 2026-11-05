// Kapitel „Energie“ (Physik 7), Abschnitt 3 „Energieflussdiagramme und Ketten“: Pfeile beschriften, Kette ordnen, Fehler in der Kette
// finden. Grundlage: MATERIAL-ENERGIE-7.md 3.4–3.6 (AB-Aufgaben 2, 7, 8, 9, 10, 11; Stolpersteine: Energieart ins Kästchen, Wandler auf
// den Pfeil, Dynamo → Lampe mit thermischer Energie, Muskel gibt thermische statt elektrische Energie ab, Speicher zweimal).
// Darstellung der Speicher: am Anfang einer Kette EIN Kasten (Batterie: der Pfeil davor ist die gespeicherte Art); in der Mitte zweimal
// („wird geladen“ / „gibt ab“, Stausee und Wasserturm „wird gefüllt“), auf dem Pfeil dazwischen steht die gespeicherte Energieart.
// Batterie/Akku sind Speicher (chemische Energie), nie Antwort auf „Welcher Wandler?“.
// Ketten laut Zuteilung: pfeile-beschriften (solarauto, windakku, pumpspeicher, kurbelventilator, solargarten, windlampe),
// kette-ordnen (fahrrad, kurbellampe, solarakku, kurbellautsprecher, kerzenantrieb, lang, handpumpe),
// kette-fehlersuche (taschenlampe, kraftwerk/wasserlampe, windakku, pumpspeicher, kurbelherd, solarventilator, batteriemotor, glocke).
import { deviceSelect, energySelect, envChoice } from "../flow";
import { NO_ENERGY } from "../physik/energie";
import type { BlockDef, Content, EnergyForm, FlowBox, FlowContent, KettenKarte, Level, Rng, SelectGap } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import { GERAETE_TABELLE, SPEICHER_SATZ, type GeraetDef } from "./energie-geraete";
import { gapVon } from "./energie-7-kettenbau";
import { ohneOffenenSchall, schallOffen } from "./energie-45-util";
import { kText,
  arrowMistakes, boxOf, burn, cap, chainOf, choiceOf, deviceMistake, E, FORMS8, G, IO, KETTEN, line, listWords, pick, sample, shuffled, step, text, withArt,
  type ArrowCtx, type Glied, type Kette, type NM, type Opt,
} from "./util-energie";

type Gen = ReturnType<BlockDef["generate"]>;
type Chain = FlowContent["chain"];

// ---------------------------------------------------------------------------
// Namen, Artikel, Hilfen

/** Geräte, die in util-energie.ts (noch) keinen Artikel haben */
const LOK_ART: Record<string, string> = { Hochbehälter: "Der" };
const artName = (name: string): string => (LOK_ART[name] ? `${LOK_ART[name]} ${name}` : withArt(name));
/** „Der Akku“ → „der Akku“ (mitten im Satz) */
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const PRON: Record<string, string> = { Der: "Er", Die: "Sie", Das: "Es" };
const pronOf = (name: string): string => PRON[artName(name).split(" ")[0]] ?? "Er";
const DAT_ART: Record<string, string> = { Der: "dem", Die: "der", Das: "dem" };
/** „dem Generator“, „der Pumpe“ (Dativ) */
const datArt = (name: string): string => { const [d, ...rest] = artName(name).split(" "); return `${DAT_ART[d] ?? "dem"} ${rest.join(" ")}`; };
const AKK_ART: Record<string, string> = { Der: "den", Die: "die", Das: "das" };
/** „den Generator“, „die Pumpe“, „das Wasserrad“ (Akkusativ) */
const akkArt = (name: string): string => { const [d, ...rest] = artName(name).split(" "); return `${AKK_ART[d] ?? "den"} ${rest.join(" ")}`; };
/** „aus dem Generator“, „aus der Pumpe“ */
const ausArt = (name: string): string => `aus ${datArt(name)}`;
/** „chemische Energie“ → „chemischer Energie“ (Dativ), „Strahlungsenergie“ bleibt */
const datE = (form: EnergyForm): string => E(form).replace(/^(\p{L}+)e Energie$/u, "$1er Energie");
/** Hinweis unter dem Diagramm (zählt nicht zum Fingerabdruck) */
const notiz = (...parts: string[]): Content => keyless(text(...parts));
const labelOf = (g: Glied) => g.name + (g.sub ? " " + g.sub : "");
const plain = (g: Glied) => boxOf({ ...g, env: undefined });
const isLaden = (g: Glied) => !!g.storage && !!g.sub && g.sub.startsWith("(wird");
const isAbgeben = (g: Glied) => !!g.storage && !!g.sub && !g.sub.startsWith("(wird");
const isStoragePair = (k: Kette) => k.glieder.some(isLaden);
const first = (x: EnergyForm | EnergyForm[]): EnergyForm => (Array.isArray(x) ? x[0] : x);
/**
 * Schall-Regel: Schall geht nur dort an die Umgebung, wo man ihn eindeutig hört (Ventilator, Motor, Automotor, Windkraftanlage …).
 * Bei Generator, Dynamo, Pumpe und Wasserrad zeichnen wir nie einen Schallpfeil (siehe energie-45-util.ts, SCHALL_OFFEN).
 */
const ruhigGlied = (g: Glied): Glied => {
  if (!g.env || !schallOffen(g.name)) return g;
  const env = ohneOffenenSchall(g.name, g.env);
  const { env: _alt, ...rest } = g;
  return env.length ? { ...rest, env } : rest;
};
const ruhig = (k: Kette): Kette => ({ ...k, glieder: k.glieder.map(ruhigGlied) });
const kette = (id: string): Kette => ruhig(KETTEN.find((k) => k.id === id) as Kette);
const WATER = ["Pumpe", "Wasserrad", "Stausee", "Wasserturm", "Hochbehälter"];
/** Geräte, bei denen „… leuchtet nicht.“ eine sinnvolle Rückmeldung ist */
const LEUCHTET_NICHT = ["Gong", "Glocke", "Lautsprecher", "Elektromotor", "Ventilator", "Heizplatte", "Herdplatte", "Windkraftanlage", "Generator", "Dynamo", "Windrad", "Heißluft-Windrädchen", "Muskel"];

// ---------------------------------------------------------------------------
// Ketten für diese Übungen

const PUMP = kette("pumpspeicher");

/** Handpumpe mit Hochbehälter: Muskel → Pumpe → Hochbehälter (wird gefüllt / gibt ab) → Wasserrad */
const HAND_SPEICHER: Kette = ruhig({
  id: "handpumpe", ctx: "Handpumpe", text: "Ein Wasserrad dreht sich. Zuvor hast du mit einer Handpumpe Wasser in einen hoch stehenden Behälter gepumpt.",
  arrows: ["chemisch", "bewegung", "hoehe", "hoehe", "hoehe", "bewegung"],
  glieder: [G.muskel, G.pumpe, { name: "Hochbehälter", sub: "(wird gefüllt)", storage: true }, { name: "Hochbehälter", sub: "(gibt ab)", storage: true }, G.wasserrad],
});
/** Kerzenantrieb mit Generator (Kerze → heiße Luft → Heißluft-Windrädchen → Generator) */
const KERZE3: Kette = ruhig({
  id: "kerzenantrieb", ctx: "Kerzenantrieb", text: "Ein Heißluft-Windrädchen dreht sich über einer brennenden Kerze. Am Ende liefert ein Generator Strom.",
  // Die Kerze leuchtet nebenbei: das Licht geht an die Umgebung (gestrichelter Pfeil), die heiße Luft treibt das Rädchen an
  arrows: ["chemisch", "thermisch", "bewegung", "elektrisch"], glieder: [{ ...G.kerze, env: ["strahlung"] }, G.windrad, G.generator],
});

/** Solarzelle → Motor → Pumpe → Hochbehälter (zweimal) → Wasserrad: die Sonne füllt einen Behälter, der später ein Wasserrad treibt */
const SOLARPUMPE: Kette = ruhig({
  id: "solarpumpe", ctx: "Solarpumpe", text: "Eine Solarzelle treibt über einen Elektromotor eine Pumpe an. Sie füllt einen hoch stehenden Behälter, aus dem später ein Wasserrad Wasser bekommt.",
  arrows: ["strahlung", "elektrisch", "bewegung", "hoehe", "hoehe", "hoehe", "bewegung"],
  glieder: [G.solarzelle, G.motor, G.pumpe, { name: "Hochbehälter", sub: "(wird gefüllt)", storage: true }, { name: "Hochbehälter", sub: "(gibt ab)", storage: true }, G.wasserrad],
});

/** Windkraftanlage → Motor → Pumpe → Wasserturm (zweimal) → Wasserrad */
const WINDTURM: Kette = ruhig({
  id: "windturm", ctx: "Wind und Wasserturm", text: "Eine Windkraftanlage versorgt einen Elektromotor. Der treibt eine Pumpe an, die einen Wasserturm füllt. Später fließt das Wasser auf ein Wasserrad.",
  arrows: ["bewegung", "elektrisch", "bewegung", "hoehe", "hoehe", "hoehe", "bewegung"],
  glieder: [G.windkraft, G.motor, G.pumpe, { name: "Wasserturm", sub: "(wird gefüllt)", storage: true }, { name: "Wasserturm", sub: "(gibt ab)", storage: true }, G.wasserrad],
});
/** Muskel → Dynamo → Akku (zweimal) → LED: Beim Kurbeln wird ein Akku geladen, später leuchtet damit eine Lampe */
const KURBELAKKU: Kette = ruhig({
  id: "kurbelakku", ctx: "Kurbeln und Akku", text: "Du kurbelst einen Dynamo. Er lädt einen Akku. Später leuchtet damit eine Lampe.",
  arrows: ["chemisch", "bewegung", "elektrisch", "chemisch", "elektrisch", "strahlung"],
  glieder: [G.muskel, G.dynamo, G.akkuLaden, G.akkuAbgeben, G.led],
});

/** Die lange Kette aus dem Unterricht (AB 9) mit Elektromotor vor der Pumpe; Speicher zweimal; die Kugel trägt die Bewegung nur weiter und fehlt */
const LANG: Kette = ruhig({
  id: "lang", ctx: "Lange Kette", text: "Ein Stück der langen Kette aus dem Unterricht.",
  arrows: ["strahlung", "elektrisch", "bewegung", "hoehe", "hoehe", "hoehe", "bewegung", "elektrisch", "thermisch", "bewegung", "spann", "bewegung", "schall"],
  glieder: [
    G.solarzelle, G.motor, G.pumpe, { name: "Wasserturm", sub: "(wird gefüllt)", storage: true }, { name: "Wasserturm", sub: "(gibt ab)", storage: true },
    G.wasserrad, G.generator, G.wasserkocher, G.windraedchen, { ...G.federLaden, sub: "(wird geladen)" }, { ...G.federAbgeben, sub: "(gibt ab)" }, G.gong,
  ],
});
/** Speicher-Paare der langen Kette (Indizes von „wird geladen“ und „gibt ab“) */
const LANG_PAARE: [number, number][] = [[3, 4], [9, 10]];

function slice(k: Kette, from: number, len: number): Kette {
  return { ...k, glieder: k.glieder.slice(from, from + len), arrows: k.arrows.slice(from, from + len + 1) };
}

/**
 * Wie viele Reihenfolgen der Karten „nimmt auf → gibt ab“ passen (jede Karte nimmt auf, was die vorige abgibt; ein Speicher wird erst
 * geladen, dann gibt er ab)? Der Anfang ist genannt („Am Anfang steckt …“): Die erste Karte nimmt diese Energieart auf.
 */
function countOrders(k: Kette): number {
  const cards = k.glieder.map((g, j) => ({
    in: isAbgeben(g) ? `S${j - 1}` : String(first(k.arrows[j])),
    out: isLaden(g) ? `S${j}` : String(first(k.arrows[j + 1])),
  }));
  let count = 0;
  const go = (cur: string, used: Set<number>) => {
    if (used.size === cards.length) { count++; return; }
    cards.forEach((c, i) => { if (!used.has(i) && c.in === cur) { used.add(i); go(c.out, used); used.delete(i); } });
  };
  go(String(first(k.arrows[0])), new Set());
  return count;
}

/** Ein Stück der langen Kette: Speicher-Paare bleiben ganz; optional mit mindestens einem Speicher und genau einer passenden Reihenfolge */
function langStueck(rng: Rng, minLen: number, maxLen: number, opts: { speicher?: boolean; ohneSpeicher?: boolean; eindeutig?: boolean } = {}): Kette {
  for (let t = 0; t < 120; t++) {
    const len = minLen + Math.floor(rng() * (maxLen - minLen + 1));
    const from = Math.floor(rng() * (LANG.glieder.length - len + 1));
    const inside = (i: number) => i >= from && i < from + len;
    if (LANG_PAARE.some(([a, b]) => inside(a) !== inside(b))) continue;
    if (opts.speicher && !LANG_PAARE.some(([a]) => inside(a))) continue;
    if (opts.ohneSpeicher && LANG_PAARE.some(([a, b]) => inside(a) || inside(b))) continue;
    const k = slice(LANG, from, len);
    if (opts.eindeutig && countOrders(k) !== 1) continue;
    return k;
  }
  return slice(LANG, opts.speicher ? 2 : 5, opts.speicher ? 5 : 3);
}

// ---------------------------------------------------------------------------
// Sätze und Rückmeldungen

/** Satz zu einem Glied der Kette für den Lösungsweg (Speicher wie im Diagramm: zweimal, am Anfang einmal) */
function gliedSatz(k: Kette, j: number): string {
  const g = k.glieder[j];
  const a = k.arrows[j], b = k.arrows[j + 1];
  const names = (x: EnergyForm | EnergyForm[]) => (Array.isArray(x) ? x.map(E).join(" und ") : E(x));
  const who = artName(g.name), er = pronOf(g.name);
  if (isLaden(g)) return `${who} ${(g.sub as string).slice(1, -1)}: ${er} nimmt ${names(a)} auf. Gespeichert wird ${names(b)}.`;
  if (isAbgeben(g)) return `${who} ${(g.sub as string).slice(1, -1)}: Gespeichert ist ${names(a)}. ${er} gibt ${names(b)} ab.`;
  if (g.storage) return `${who} bewahrt ${names(a)} auf und gibt später ${names(b)} ab.`;
  // Die Kerze leuchtet nebenbei: das Licht geht an die Umgebung (gestrichelter Pfeil)
  if (g.name === "Kerze" && g.env?.includes("strahlung")) return `${who} nimmt ${names(a)} auf und gibt ${names(b)} ab. Nebenbei leuchtet ${er.toLowerCase()}: Die Strahlungsenergie geht an die Umgebung.`;
  return `${who} nimmt ${names(a)} auf und gibt ${names(b)} ab.`;
}

const SPEICHER_NOTIZ = `${SPEICHER_SATZ} Darum steht er zweimal da: beim Laden und beim Abgeben. Auf dem Pfeil dazwischen steht die gespeicherte Energieart.`;

/** Codes aus util-energie.ts, deren Meldungen ich übernehme (alles andere formuliere ich hier konkret für die Kette) */
const UEBERNOMMEN = new Set(["ener.speicher-hinein", "ener.akku-elektrisch", "ener.batterie-elektrisch", "ener.dynamo-lampe", "ener.spann-bewegung"]);

/** Rückmeldung zu einer falschen Energieart `o` auf Pfeil `i`: sagt, was die falsche Wahl bedeutet (höchstens ein Satz, zwei kurze) */
function arrowMsg(k: Kette, i: number, o: EnergyForm, vague = false): NM {
  const a = k.arrows[i] as EnergyForm;
  const n = k.glieder.length;
  const left = i > 0 ? k.glieder[i - 1] : undefined;
  const right = i < n ? k.glieder[i] : undefined;
  const prev = i > 0 ? k.arrows[i - 1] : undefined;
  const next = i < n ? k.arrows[i + 1] : undefined;
  const wasser = [left, right].some((g) => g && WATER.includes(g.name));
  const sp = arrowMistakes(k, i, [o]).find((m) => (m.code && UEBERNOMMEN.has(m.code)) || (m.code === "ener.hoehe-bewegung" && wasser));
  if (sp) return sp;
  const mk = (tag: string, message: string): NM => ({ option: o, tag, message });
  // Batterie am Anfang (ein Kasten): der Pfeil davor ist die gespeicherte Art, danach geht es ans Kabel
  if (left?.storage && !left.sub && o === prev) return mk("gespeicherte Art", `${artName(left.name)} speichert ${E(o)}. Ans Kabel gibt ${pronOf(left.name).toLowerCase()} etwas anderes ab.`);
  if (left && isAbgeben(left) && o === prev) return mk("gespeicherte Art", `${cap(E(o))} ist gespeichert. Hier steht, was ${lc(artName(left.name))} jetzt abgibt.`);
  if (right?.storage && !right.sub && i === 0) return mk("falsche Energieart", `${artName(right.name)} speichert keine ${E(o)}.`);
  if (right?.name === "Muskel" && i === 0 && o === "thermisch") return mk("Nahrung/Brennstoff", "Der Muskel bekommt Nahrung. Welche Energie steckt darin?");
  if (right?.name === "Muskel" && i === 0 && o === "elektrisch") return mk("falsche Energieart", "Ein Muskel hängt an keinem Kabel. Er bekommt Nahrung.");
  if (left?.env?.includes(o))
    return mk("Umgebung statt Weiterleitung", `${cap(E(o))} geht nebenbei an die Umgebung. Hier steht, was ${right ? lc(artName(right.name)) + " aufnimmt" : lc(artName(left.name)) + " liefern soll"}.`);
  if (left?.name === "Pumpe" && o === "bewegung" && o === prev) return mk("nicht umgewandelt", "Die Pumpe gibt hier nicht Bewegungsenergie ab. Was macht sie mit dem Wasser?");
  // Stufe 2 und 3: bei einem vertauschten Nachbarpfeil nur der Denkanstoß (in Stufe 1 darf es konkreter sein)
  if (vague && ((left && !left.storage && o === prev) || (right && o === next))) return mk(left && !left.storage && o === prev ? "nicht umgewandelt" : "zu weit gedacht", "Vertauscht? Prüfe, was hineingeht und was herauskommt.");
  if (left && !left.storage && o === prev) return mk("nicht umgewandelt", `${artName(left.name)} nimmt ${E(o)} auf. Hier steht, was ${pronOf(left.name).toLowerCase()} abgibt.`);
  if (right && o === next && !right.storage) return mk("zu weit gedacht", `${artName(right.name)} gibt ${E(o)} ab. Hier steht, was ${pronOf(right.name).toLowerCase()} aufnimmt.`);
  if (right && o === next && right.storage) return mk("zu weit gedacht", `${cap(E(o))} ist die gespeicherte Art. Hier steht, was ${lc(artName(right.name))} aufnimmt.`);
  if (a === "hoehe" && o === "bewegung" && left) return mk("Höhenenergie übersehen", `${artName(left.name)} steht jetzt oben. Seine Energie hängt an der Höhe, nicht an der Bewegung.`);
  if (o === "strahlung" && left && LEUCHTET_NICHT.includes(left.name)) return mk("falsche Energieart", `${artName(left.name)} leuchtet nicht.`);
  if (left && isLaden(left)) return mk("falsche Energieart", `${artName(left.name)} speichert keine ${E(o)}.`);
  if (left) return mk("falsche Energieart", `${artName(left.name)} gibt hier keine ${E(o)} weiter.`);
  if (right) return mk("falsche Energieart", `${artName(right.name)} nimmt keine ${E(o)} auf.`);
  return mk("falsche Energieart", `${cap(E(o))} passt hier nicht zur Kette.`);
}

/** Energiearten für eine Pfeil-Lücke: die Antwort und plausible Verwechslungen (Nachbarpfeile, Umgebung des Wandlers davor, andere Pfeile der Kette) */
function plausibleForms(rng: Rng, k: Kette, i: number, count: number): EnergyForm[] {
  const a = k.arrows[i] as EnergyForm;
  const flat = (x: EnergyForm | EnergyForm[] | undefined): EnergyForm[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
  const left = i > 0 ? k.glieder[i - 1] : undefined;
  const tiers: EnergyForm[][] = [
    [...flat(k.arrows[i - 1]), ...flat(k.arrows[i + 1]), ...(left?.env ?? [])],
    k.arrows.flatMap(flat),
    ["thermisch", "elektrisch", "bewegung", "strahlung", "chemisch", "schall"],
  ];
  const chosen: EnergyForm[] = [a];
  for (const tier of tiers) for (const f of shuffled(rng, [...new Set(tier)])) if (chosen.length < count && !chosen.includes(f) && f !== "kern") chosen.push(f);
  return chosen;
}

/** Pfeil-Lücke i der Kette k: `count` plausible Energiearten, zu jeder falschen eine Rückmeldung */
function arrowGap(k: Kette, i: number, count: number, rng: Rng, extra?: EnergyForm, vague = false): SelectGap {
  const a = k.arrows[i] as EnergyForm;
  let forms = plausibleForms(rng, k, i, count);
  if (extra && !forms.includes(extra)) forms = [...forms.slice(0, count - 1), extra];
  const opts = shuffled(rng, forms);
  return energySelect(a, opts, opts.filter((o) => o !== a).map((o) => arrowMsg(k, i, o, vague)));
}

/** Nachbarpfeile als Verwechslungskandidaten */
const neighbours = (k: Kette, i: number): EnergyForm[] =>
  [k.arrows[i - 1], k.arrows[i + 1]].flat().filter((x): x is EnergyForm => typeof x === "string" && x !== k.arrows[i]);

// ---- Wandler-Auswahl (nur Wandler, nie Batterie/Akku/Feder als Option)

const WAHL = ["Solarzelle", "Elektromotor", "Generator", "Glühlampe", "Lautsprecher", "Heizplatte", "Kerze", "Muskel", "Wasserrad", "Windkraftanlage", "Ventilator", "Gong", "Pumpe", "Automotor"];
const SIG = (name: string) => { const io = IO[name]; return io ? `${io.in}>${io.out}` : name; };
/** Spiegelbild: nimmt auf, was der andere abgibt */
const mirror = (name: string): string | undefined => {
  const io = IO[name];
  return io ? WAHL.find((w) => w !== name && IO[w] && IO[w].in === io.out && IO[w].out === io.in) : undefined;
};
/** Hat das Gerät (nach der Geräte-Tabelle) Pfeile an die Umgebung? Gong, Glocke, Heizplatte … nicht */
const hasEnv = (name: string): boolean => (Object.values(GERAETE_TABELLE).find((g) => g.name === name)?.env.length ?? 1) > 0;
/**
 * Antwort, Spiegelbild und Zufälliges – alle mit verschiedenem Ein- und Ausgang (sonst wäre die Antwort nicht eindeutig).
 * Mit `envBox` (das Kästchen zeigt Umgebungspfeile oder nicht): nur Geräte, die dazu passen – wer den Gong wählt, bekäme sonst
 * einen Umgebungspfeil, den der Gong nicht hat.
 */
function deviceOptions(rng: Rng, answer: string, count: number, envBox?: boolean): string[] {
  const out: string[] = [];
  const sigs = new Set<string>();
  const fits = (n: string) => envBox === undefined || hasEnv(n) === envBox;
  // Geräte mit zwei Zielen (Kerze: Wärme und Licht) sind nie Ablenker für eines ihrer Ziele
  const ziele = (n: string): EnergyForm[] => { const g = Object.values(GERAETE_TABELLE).find((d) => d.name === n) as GeraetDef | undefined; return g ? [g.to, ...(g.also ?? [])] : []; };
  const zweiZiele = (n: string) => n !== answer && ziele(n).length > 1 && ziele(n).some((f) => ziele(answer).includes(f));
  const add = (n: string | undefined, force = false) => { if (n && out.length < count && !zweiZiele(n) && !sigs.has(SIG(n)) && !out.includes(n) && (force || fits(n))) { out.push(n); sigs.add(SIG(n)); } };
  add(answer, true);
  add(mirror(answer));
  for (const n of shuffled(rng, WAHL)) add(n);
  // zu wenig Auswahl (z. B. Kästchen ohne Umgebungspfeil): mit den übrigen auffüllen, aber nie Gong/Glocke an einem Umgebungspfeil
  if (out.length < 3) for (const n of shuffled(rng, WAHL)) { if (envBox === true && !hasEnv(n)) continue; add(n, true); }
  return out;
}
/** Rückmeldungen zu den falschen Wandlern: nennen den Pfeil, der nicht passt */
const deviceMsgs = (opts: string[], answer: string, ctx: ArrowCtx = {}) => opts.filter((o) => o !== answer).flatMap((o) => { const m = deviceMistake(o, { ...ctx, answer }); return m ? [m] : []; });
/** Frage zum Speicher (Stufe 3): Was zeigt der Pfeil zwischen den zwei Kästchen? – statt Ausschluss eine Begründung */
function speicherFrage(rng: Rng, k: Kette, full: Content) {
  const sp = k.glieder.find(isLaden) as Glied;
  const art = first(k.arrows[k.glieder.indexOf(sp) + 1]);
  const opts: Opt[] = [
    { label: "Die Energie wartet im Speicher in dieser Art, bis sie gebraucht wird.", ok: true },
    { label: "Hier fließt gerade Energie von einem Wandler zum nächsten.", ok: false, wrong: { tag: "Fluss statt Speicher", message: "Wartet die Energie dort, oder strömt sie sofort weiter?" } },
    { label: "Das ist die Energie, die nebenbei an die Umgebung geht.", ok: false, wrong: { tag: "Speicher statt Umgebung", message: "Was geschieht mit der Energie zwischen den Kästchen?" } },
  ];
  const satz = `${SPEICHER_SATZ} Im ${sp.name} ist ${E(art)} gespeichert. Der Pfeil zwischen den zwei Kästchen zeigt sie.`;
  // zwei Fassungen der Frage (nach Kette und Speicher gewählt, ohne den Zufall zu verbrauchen)
  const variante = (k.id.length + sp.name.length) % 2;
  return step(variante === 0 ? `${artName(sp.name)} steht zweimal im Diagramm. Was zeigt der Pfeil zwischen seinen zwei Kästchen?` : `Zwischen den zwei Kästchen ${`von ${datArt(sp.name)}`.replace(/^von dem /, "vom ")} steht ein Pfeil. Was bedeutet er?`, [choiceOf(rng, opts)],
    variante === 0 ? "Denk an die Zeit zwischen Laden und Abgeben." : "Was passiert mit der Energie, wenn niemand den Speicher benutzt?", satz, { worked: [line("Speicher", satz, [full])], keyInstruction: `${artName(sp.name)} steht zweimal im Diagramm. Was zeigt der Pfeil zwischen seinen zwei Kästchen?` });
}

// ---------------------------------------------------------------------------
// 7. pfeile-beschriften

/** Einzelne Wandler für Stufe 1 (Aufnahme, Abgabe, Umgebung nach der Geräte-Tabelle) */
const TOASTER: Glied = { name: "Toaster" };
const AUTOMOTOR: Glied = { name: "Automotor", env: ["thermisch", "schall"] };
const EINZEL_IO: Record<string, { in: EnergyForm; out: EnergyForm }> = { ...IO, Toaster: { in: "elektrisch", out: "thermisch" } };
const EINZEL: Glied[] = [
  TOASTER, G.lautsprecher, G.solarzelle, G.lampe, G.led, G.motor, G.generator, G.dynamo, G.muskel, G.wasserrad, G.pumpe, G.windkraft, G.ventilator, AUTOMOTOR,
  G.heizplatte, G.herdplatte, G.gong, G.glocke,
].map(ruhigGlied);

function einzelMistakes(g: Glied, isIn: boolean, options: EnergyForm[]): NM[] {
  const io = EINZEL_IO[g.name];
  const answer = isIn ? io.in : io.out;
  const other = isIn ? io.out : io.in;
  const env = g.env ?? [];
  const who = artName(g.name);
  return options.filter((o) => o !== answer).map((o): NM => {
    // erst nur der Denkanstoß (für den Pfeil davor und den danach verschieden, damit nicht zweimal derselbe Fehler gemeldet wird), die Auflösung im Lösungsweg
    if (o === other) return {
      option: o, tag: isIn ? "Eingang: anderer Pfeil" : "Ausgang: anderer Pfeil", code: isIn ? "pfeile.eingang-vertauscht" : "pfeile.ausgang-vertauscht",
      message: isIn ? `Prüfe beide Pfeile. Was geht in ${akkArt(g.name)} hinein?` : `Prüfe beide Pfeile. Was kommt ${ausArt(g.name)} heraus?`,
      short: `Die Energieart gehört auf den anderen Pfeil. ${who} ändert die Energieart.`,
    };
    if (!isIn && env.includes(o)) return { option: o, tag: "Umgebung statt Nutzen", message: `${cap(E(o))} geht nebenbei an die Umgebung. Hier steht, was ${lc(who)} liefern soll.` };
    if (!isIn && o === "strahlung" && LEUCHTET_NICHT.includes(g.name)) return { option: o, tag: "falsche Energieart", message: `${who} leuchtet nicht.` };
    return isIn
      ? { option: o, tag: "falsche Energieart", message: `${who} nimmt keine ${E(o)} auf.` }
      : { option: o, tag: "falsche Energieart", message: `${who} gibt keine ${E(o)} ab.` };
  });
}

function pfeileEins(rng: Rng): Gen {
  burn(rng, "pfeile1");
  const g = pick(rng, EINZEL);
  const io = EINZEL_IO[g.name];
  const optIn = shuffled(rng, [io.in, ...sample(rng, FORMS8.filter((f) => f !== io.in && f !== io.out), 2), io.out]);
  const optOut = shuffled(rng, [io.out, ...sample(rng, FORMS8.filter((f) => f !== io.in && f !== io.out), 2), io.in]);
  const chain: Chain = [energySelect(io.in, optIn, einzelMistakes(g, true, optIn)), plain(g), energySelect(io.out, optOut, einzelMistakes(g, false, optOut))];
  const full: Content = { t: "flow", animate: "always", chain: [io.in, plain(g), io.out] };
  const satz = `${artName(g.name)} nimmt ${E(io.in)} auf und gibt ${E(io.out)} ab.`;
  // Die Pumpe ist hier eine Handpumpe (mit Strom denken Kinder an die Motorpumpe, im Unterricht gilt Bewegung → Höhenenergie)
  const intro: Content[] | undefined = g.name === "Pumpe"
    ? [{ t: "image", src: "/bilder/handpumpe.webp", alt: "Eine Handpumpe", side: true, keyAs: [] } as unknown as Content, text("Mit einer Handpumpe pumpst du Wasser nach oben.")]
    : undefined;
  return {
    context: `wandler: ${g.name}`,
    ...(intro ? { intro } : {}),
    steps: [step("Tippe einen leeren Pfeil an. Wähle seine Energieart.", [{ t: "flow", animate: "always", chain }], "Der Pfeil links zeigt, was in den Wandler hineingeht, der Pfeil rechts, was herauskommt.", satz, {
      worked: [line("Aufnehmen und abgeben", satz, [full])],
    })],
  };
}

/** Stufe 2: Kette mit höchstens drei Wandlern ohne Speicher, alle Pfeile leer, je Pfeil vier plausible Energiearten */
const SOLARAUTO = kette("solarauto"), KURBELVENT = kette("kurbelventilator");
const S2_KETTEN = (): Kette[] => [
  SOLARAUTO, KURBELVENT, kette("windlampe"), kette("kraftwerk"), kette("kurbellautsprecher"), kette("wasserlampe"), kette("kurbelherd"),
  { ...slice(kette("kraftwerk"), 0, 2), text: "Wasser fällt auf ein Wasserrad und treibt einen Generator an." },
  { ...slice(kette("kraftwerk"), 1, 2), text: "Ein Generator versorgt eine Herdplatte mit Strom." },
  { ...slice(SOLARAUTO, 0, 2), text: "Eine Solarzelle treibt einen Elektromotor an." },
  { ...slice(SOLARAUTO, 1, 2), text: "Ein Elektromotor treibt ein Auto einen Berg hinauf." },
  { ...slice(KURBELVENT, 0, 2), text: "Du kurbelst einen Handgenerator." },
  { ...slice(KURBELVENT, 1, 2), text: "Ein Handgenerator treibt einen Ventilator an." },
  { ...slice(PUMP, 0, 2), ctx: "Pumpspeicher", text: "Ein Elektromotor treibt eine Pumpe an. Sie hebt Wasser nach oben." },
  { ...slice(PUMP, 4, 2), ctx: "Pumpspeicher", text: "Wasser strömt durch ein Wasserrad und treibt einen Generator an." },
];
function pfeileZwei(rng: Rng): Gen {
  burn(rng, "pfeile2");
  const k = pick(rng, S2_KETTEN());
  const n = k.glieder.length;
  const chain: Chain = [];
  for (let j = 0; j <= n; j++) {
    chain.push(arrowGap(k, j, 4, rng, undefined, true));
    if (j < n) chain.push(boxOf(k.glieder[j]));
  }
  const full: Content = { t: "flow", animate: "always", chain: chainOf(k) };
  const sentences = k.glieder.map((_, j) => gliedSatz(k, j));
  return {
    context: `kette: ${k.ctx}`,
    intro: [kText(k)],
    steps: [step("Tippe einen leeren Pfeil an und wähle seine Energieart.", [{ t: "flow", animate: "solved", chain }],
      "Gehe von links nach rechts: Was kommt in den Wandler hinein, was geht heraus? Der Pfeil nach einem Wandler ist der Pfeil vor dem nächsten.",
      sentences.join(" "), {
      keyInstruction: `Tippe einen leeren Pfeil an. Wähle seine Energieart. ${n + 1} Pfeile sind leer.`,
      worked: sentences.map((s, j) => line(labelOf(k.glieder[j]), s, j === 0 ? [full] : undefined)),
    })],
  };
}

/** Stufe 3 (a): Kette mit Speicher in der Mitte; höchstens drei leere Pfeile (der gespeicherte ist immer dabei), danach die Frage zum Speicher */
function pfeileSpeicher(rng: Rng): Gen {
  const k = pick(rng, [...["windakku", "solargarten", "pumpspeicher", "solarakku"].map(kette), HAND_SPEICHER, SOLARPUMPE, WINDTURM, KURBELAKKU]);
  const n = k.glieder.length;
  const stored = k.glieder.findIndex(isLaden) + 1;
  const empty = new Set([stored, ...sample(rng, k.arrows.map((_, i) => i).filter((i) => i !== stored), 2)]);
  const chain: Chain = [];
  for (let j = 0; j <= n; j++) {
    chain.push(empty.has(j) ? arrowGap(k, j, 4, rng, undefined, true) : k.arrows[j]);
    if (j < n) chain.push(boxOf(k.glieder[j]));
  }
  const full: Content = { t: "flow", animate: "always", chain: chainOf(k) };
  const sentences = k.glieder.map((_, j) => gliedSatz(k, j));
  return {
    context: `kette: ${k.ctx} (Speicher)`,
    intro: [kText(k)],
    steps: [
      step("Tippe einen leeren Pfeil an und wähle seine Energieart.", [{ t: "flow", animate: "solved", chain }, notiz("Der Speicher steht zweimal da.")],
        "Prüfe die Pfeile einen nach dem anderen: Was gibt das Kästchen davor ab, was nimmt das danach auf? Zwischen den zwei Kästchen des Speichers steht, was er aufbewahrt.",
        sentences.join(" "), {
        keyInstruction: `Tippe einen leeren Pfeil an. Wähle seine Energieart. ${empty.size} Pfeile sind leer. Der Speicher steht zweimal da.`,
        worked: sentences.map((s, j) => line(labelOf(k.glieder[j]), s, j === 0 ? [full] : undefined)),
      }),
      speicherFrage(rng, k, full),
    ],
  };
}

/**
 * Zählt, wie viele Belegungen der Kästchen-Lücken die Kette von der Anfangs- zur Endenergie schließen (die Pfeile in der Mitte ergeben
 * sich daraus). Ein Akku (zwei Kästchen) nimmt elektrische Energie auf und gibt elektrische Energie ab. Genau eine Belegung = die Lösung ist eindeutig.
 */
/** Die Karten aller Kästchen-Lücken zusammen (wie der Wortspeicher) in der Reihenfolge des ersten Auftretens, für jedes Kästchen dieselbe Liste */
function alleKarten(boxOpts: (string[] | null)[]): (string[] | null)[] {
  const union: string[] = [];
  for (const o of boxOpts) for (const x of o ?? []) if (!union.includes(x)) union.push(x);
  return boxOpts.map((o) => (o ? union : null));
}

function countFillings(k: Kette, boxOpts: (string[] | null)[], artOpts: (EnergyForm[] | null)[]): number {
  const n = k.glieder.length;
  const start = first(k.arrows[0]), end = first(k.arrows[n]);
  const arrowOk = (idx: number, form: EnergyForm) => (idx >= n ? form === end : (artOpts[idx] ?? [form]).includes(form));
  const go = (j: number, cur: EnergyForm): number => {
    if (j >= n) return cur === end ? 1 : 0;
    const g = k.glieder[j];
    if (isLaden(g)) return cur === "elektrisch" && arrowOk(j + 2, "elektrisch") ? go(j + 2, "elektrisch") : 0;
    let sum = 0;
    // gleichwertige Geräte (gleicher Ein- und Ausgang) zählen als eine Belegung
    const names = (boxOpts[j] ?? [g.name]).filter((name, i, all) => all.findIndex((x) => SIG(x) === SIG(name)) === i);
    for (const name of names) {
      const io = IO[name];
      if (io && io.in === cur && arrowOk(j + 1, io.out)) sum += go(j + 1, io.out);
    }
    return sum;
  };
  return go(0, start);
}

/** Rückmeldung zu einer falschen Energieart auf einem Pfeil in der Mitte: nennt keine Geräte der Kette (die sind selbst noch Lücken) */
function freeArrowMsg(k: Kette, i: number, o: EnergyForm): NM {
  const a = k.arrows[i] as EnergyForm;
  const n = k.glieder.length;
  const sp = arrowMistakes(k, i, [o]).find((m) => m.code === "ener.akku-elektrisch");
  if (sp) return sp;
  if (o === first(k.arrows[0])) return { option: o, tag: "Anfangsenergie", message: `${cap(E(o))} steht schon am Anfang der Kette. Hier fließt eine andere Energieart.` };
  if (o === first(k.arrows[n])) return { option: o, tag: "Endenergie", message: `${cap(E(o))} steht schon am Ende der Kette. Hier fließt eine andere Energieart.` };
  if (o === "thermisch" && a !== "thermisch") return { option: o, tag: "thermisch statt Nutzenergie", message: "Nebenbei abgegebene thermische Energie knickt als gestrichelter Pfeil ab. Hier fließt, was der nächste Wandler aufnimmt." };
  return { option: o, tag: "falsche Energieart", message: `${cap(E(o))} passt hier nicht. Was gibt der Wandler davor ab, was nimmt der danach auf?` };
}

/**
 * Stufe 3 (b), (c): Die Energie am Anfang und am Ende steht da, alles dazwischen ist frei: die Wandler (Auswahl) UND die Energiearten
 * auf den Pfeilen. Ein Akku steht schon da. Die Auswahlen sind so gewählt, dass es genau eine Kette gibt, die von vorn nach hinten passt.
 * Danach die Frage zum Speicher bzw. zur Umgebung.
 */
function pfeileFrei(rng: Rng, akku: boolean): Gen {
  const k = akku ? pick(rng, ["windakku", "solargarten", "solarakku"].map(kette)) : pick(rng, ["solarauto", "kurbelventilator", "kraftwerk", "kurbellautsprecher", "wasserlampe", "kurbelherd"].map(kette));
  const n = k.glieder.length;
  let boxOpts: (string[] | null)[] = [];
  let artOpts: (EnergyForm[] | null)[] = [];
  for (let attempt = 0; attempt < 80; attempt++) {
    const count = attempt < 50 ? 4 : 3;
    boxOpts = k.glieder.map((g) => (g.storage ? null : shuffled(rng, deviceOptions(rng, g.name, count))));
    artOpts = k.arrows.map((_, i) => (i === 0 || i === n ? null : shuffled(rng, plausibleForms(rng, k, i, count))));
    if (countFillings(k, alleKarten(boxOpts), artOpts) === 1) break;
  }
  if (countFillings(k, alleKarten(boxOpts), artOpts) !== 1) throw new Error(`pfeile-beschriften: Kette ${k.id} nicht eindeutig lösbar`);
  // Der Wortspeicher zeigt die Karten aller Kästchen: jede Karte lässt sich in jedes Kästchen legen. Richtig ist jede Karte mit
  // demselben Ein- und Ausgang wie das gesuchte Gerät (Glühlampe und LED, Herdplatte und Heizplatte), die Reihenfolge der eigenen Auswahl bleibt vorn.
  const karten = alleKarten(boxOpts)[boxOpts.findIndex(Boolean)] ?? [];
  const kastenOpts = boxOpts.map((o) => (o ? [...o, ...karten.filter((x) => !o.includes(x))] : null));
  const chain: Chain = [];
  const filled: Chain = [];
  for (let j = 0; j <= n; j++) {
    const art = artOpts[j];
    filled.push(k.arrows[j]);
    if (j < n) filled.push(kastenOpts[j] ? { name: k.glieder[j].name } : boxOf(k.glieder[j]));
    chain.push(art ? energySelect(k.arrows[j] as EnergyForm, art, art.filter((o) => o !== k.arrows[j]).map((o) => freeArrowMsg(k, j, o))) : k.arrows[j]);
    if (j < n) {
      const g = k.glieder[j];
      const opts = kastenOpts[j];
      if (opts) {
        const gleich = opts.map((o, i) => (o !== g.name && SIG(o) === SIG(g.name) ? i : -1)).filter((i) => i >= 0);
        // die Rückmeldung nennt nur die Seite des Kästchens, die schon feststeht (Anfang oder Ende der Kette)
        const ctx: ArrowCtx = { ...(j === 0 ? { left: k.arrows[0] } : {}), ...(j === n - 1 ? { right: k.arrows[n] } : {}) };
        const gap = deviceSelect(g.name, opts, deviceMsgs(opts.filter((o) => SIG(o) !== SIG(g.name)), g.name, ctx));
        chain.push({ name: gleich.length ? { ...gap, accept: gleich } : gap });
      } else chain.push(boxOf(g));
    }
  }
  const boxGaps = boxOpts.filter(Boolean).length;
  const arrowGaps = artOpts.filter(Boolean).length;
  const full: Content = { t: "flow", animate: "always", chain: chainOf(k) };
  const sentences = k.glieder.map((_, j) => gliedSatz(k, j));
  // ohne Speicher fragt Schritt 2 nach der Umgebung: der Lösungsweg von Schritt 1 zeigt die Kette ohne gestrichelte Pfeile
  // (das Diagramm im Lösungsweg ist das der Aufgabe, ausgefüllt)
  const geloest: Content = { t: "flow", animate: "always", chain: filled };
  const worked = sentences.map((s, j) => line(labelOf(k.glieder[j]), s, j === 0 ? [geloest] : undefined));
  const intro = akku
    ? [text(k.id === "windakku" ? "Der Wind bläst, und später leuchtet eine Lampe. Der Akku ist schon da." : k.id === "solarakku" ? "Tagsüber scheint die Sonne, abends spielt ein Radio. Der Akku ist schon da." : "Tagsüber scheint die Sonne, abends leuchtet eine Gartenlampe. Der Akku ist schon da.")]
    : [kText(k)];
  const explain = sentences.join(" ");
  const step1 = step("Baue die Kette: Tippe jede Lücke an und wähle den Wandler oder die Energieart.",
    [{ t: "flow", animate: "solved", chain }, notiz("Anfang und Ende stehen schon da.")],
    akku ? "Prüfe die Kette von vorn nach hinten: Welcher Wandler nimmt die Energie des Pfeils davor auf, und was gibt er ab? Was bewahrt der Akku auf?" : "Prüfe die Kette von links nach rechts: Welcher Wandler nimmt die Energie des Pfeils davor auf? Was gibt er ab? Der nächste Wandler nimmt genau das auf.",
    explain, { worked, keyInstruction: `Baue die Kette: Am Anfang und am Ende steht die Energieart schon da. Tippe jedes leere Kästchen an und wähle den Wandler. Tippe jeden leeren Pfeil an und wähle die Energieart. (${boxGaps} Kästchen und ${arrowGaps} Pfeile sind leer.)` });
  return {
    context: `kette: bauen ${k.ctx}`,
    intro,
    steps: [step1, akku ? speicherFrage(rng, k, full) : umgebungsFrage(rng, k, full, geloest)],
  };
}

/** Frage zur Energie an die Umgebung bei einem Wandler der Kette (Stufe 3): Was passiert mit dem Rest? Zeigt die gebaute Kette ohne gestrichelte Pfeile */
function umgebungsFrage(rng: Rng, k: Kette, full: Content, geloest: Content) {
  const g = pick(rng, k.glieder.filter((x) => !x.storage && (x.env?.length ?? 0) > 0));
  const io = IO[g.name];
  const env = (g.env ?? []).map(E).join(" und ");
  const who = artName(g.name);
  const opts: Opt[] = [
    { label: `Der Rest geht als ${env} an die Umgebung.`, ok: true },
    { label: "Der Rest verschwindet.", ok: false, wrong: { tag: "Energie verschwunden", message: "Energie verschwindet nie." } },
    { label: `Der Rest bleibt ${datArt(g.name).replace(/^dem /, "im ").replace(/^der /, "in der ")} gespeichert.`, ok: false, wrong: { tag: "Wandler als Speicher", message: `${who} wandelt Energie um. Wohin kann der Rest sonst gehen?` } },
  ];
  const satz = `${who} gibt nebenbei ${env} an die Umgebung ab. Diese Energie ist nicht weg, aber nicht mehr nutzbar.`;
  return step(`Schau auf deine Kette: ${who} nimmt ${E(io.in)} auf. Es kommt aber weniger ${E(io.out)} heraus. Was passiert mit dem Rest?`, [geloest, choiceOf(rng, opts)],
    "Was merkst du, wenn das Gerät läuft? Wird es warm? Macht es Geräusche?", satz, { worked: [line("Der Rest", satz, [full])] });
}

const pfeileBeschriften: BlockDef = {
  id: "pfeile-beschriften",
  levels: [1, 2, 3],
  generate: (level, rng) => {
    if (level === 1) return pfeileEins(rng);
    if (level === 2) return pfeileZwei(rng);
    burn(rng, "pfeile3");
    const r = rng();
    if (r < 0.4) return pfeileSpeicher(rng);
    return pfeileFrei(rng, r >= 0.7);
  },
};

// ---------------------------------------------------------------------------
// 8. kette-ordnen

/** Einleitungen als Situation: die Geräte stehen nicht in der Reihenfolge der Kette */
const ORDNEN_TEXT: Record<string, string[]> = {
  fahrrad: ["Du fährst abends mit dem Fahrrad nach Hause. Vorne leuchtet das Licht.", "Es ist dunkel. Du trittst in die Pedale, und das Licht am Fahrrad brennt."],
  kurbellampe: ["Eine Taschenlampe ohne Batterie leuchtet, solange du an der Kurbel drehst.", "Du drehst an einer Kurbel. Die Lampe in deiner Hand wird hell."],
  kurbellautsprecher: ["Ein kleiner Lautsprecher spielt Musik, ohne Batterie. Du drehst eine Kurbel.", "Der Lautsprecher spielt, solange du den Handgenerator kurbelst."],
  kerzenantrieb: ["Ein Heißluft-Windrädchen dreht sich über einer brennenden Kerze. Am Ende liefert ein Generator Strom.", "Über einer Kerze steigt heiße Luft auf. Ein Generator liefert Strom, und ein Heißluft-Windrädchen dreht sich."],
  solarakku: ["Abends spielt ein Radio Musik. Tagsüber hat die Sonne geschienen.", "Das Radio spielt noch lange nach Sonnenuntergang Musik."],
  solarauto: ["Ein kleines Auto fährt in der Sonne einen Hang hinauf.", "Ohne Batterie klettert ein Modellauto den Berg hinauf, nur die Sonne scheint darauf."],
  kraftwerk: ["Am Fluss dreht Wasser ein Rad, und weiter hinten wird eine Herdplatte heiß.", "Ein Wasserkraftwerk liefert Strom, damit eine Herdplatte heiß wird."],
  kurbelventilator: ["Du kurbelst, und ein Ventilator beginnt sich zu drehen.", "Ein Ventilator läuft ohne Batterie und ohne Steckdose: Du drehst an einer Kurbel."],
  kurbelherd: ["Du kurbelst, und eine kleine Platte wird warm.", "Mit der Hand an der Kurbel wird eine Herdplatte heiß."],
  wasserlampe: ["Ein Wasserkraftwerk lässt eine Lampe leuchten.", "Am Wehr fließt Wasser herab, und eine Lampe brennt."],
  windturm: ["Der Wind treibt über einen Motor eine Pumpe an. Später fließt Wasser aus einem Turm auf ein Rad.", "Eine Windkraftanlage liefert Strom, der Wasser in einen Turm pumpt. Später dreht dieses Wasser ein Rad."],
  kurbelakku: ["Du kurbelst, und später leuchtet eine Lampe, obwohl niemand mehr kurbelt.", "Beim Kurbeln wird etwas aufgeladen. Danach brennt eine Lampe."],
  windakku: ["Der Wind weht, und ein Akku wird geladen. Später leuchtet eine Lampe damit.", "Eine Windkraftanlage lädt tagsüber einen Akku. Abends brennt damit ein Licht."],
  solargarten: ["Tagsüber scheint die Sonne. Abends leuchtet eine Gartenlampe.", "Die Gartenlampe leuchtet noch, wenn die Sonne längst weg ist."],
  aufziehauto: ["Du ziehst ein Spielzeugauto auf, dann fährt es los.", "Ein Aufziehauto rollt los, nachdem du es aufgezogen hast."],
  pumpspeicher: ["Ein Motor pumpt Wasser in einen See hoch oben. Später treibt das Wasser einen Generator an.", "Nachts füllt ein Elektromotor mit einer Pumpe einen Stausee. Tagsüber liefert ein Generator Strom daraus."],
  solarpumpe: ["Die Sonne füllt über eine Pumpe einen hohen Behälter. Später fließt das Wasser auf ein Wasserrad.", "Tagsüber pumpt Solarstrom Wasser nach oben. Später dreht das Wasser ein Wasserrad."],
  handpumpe: ["Ein Wasserrad dreht sich. Zuvor hast du mit einer Handpumpe Wasser in einen hoch stehenden Behälter gepumpt.", "Du hast Wasser in einen hohen Behälter gepumpt. Jetzt treibt es ein Wasserrad an."],
};

/** frühere Fassungen geänderter Situationstexte (Fingerabdruck) */
const ORDNEN_ALT: Record<string, string> = {
  "Ein Heißluft-Windrädchen dreht sich über einer brennenden Kerze. Am Ende liefert ein Generator Strom.": "Ein Windrad dreht sich über einer brennenden Kerze. Am Ende liefert ein Generator Strom.",
  "Über einer Kerze steigt heiße Luft auf. Ein Generator liefert Strom, und ein Heißluft-Windrädchen dreht sich.": "Über einer Kerze steigt heiße Luft auf. Ein Generator liefert Strom, und ein Windrad dreht sich.",
  "Mit der Hand an der Kurbel wird eine Herdplatte heiß.": "Mit Muskelkraft wird eine Herdplatte heiß.",
  "Eine Windkraftanlage liefert Strom, der Wasser in einen Turm pumpt. Später dreht dieses Wasser ein Rad.": "Ein Windrad liefert Strom, der Wasser in einen Turm pumpt. Später dreht dieses Wasser ein Rad.",
};

// Aufbau: Die Geräte (nicht die Energiearten) bestimmen die Reihenfolge.
//  Stufe 1: Energieflussdiagramm wie bei kette-bauen (Anfang und Ende stehen fest): erst die Geräte-Karten mit Bild in die richtige Reihenfolge
//           legen, dann die Energiearten auf die Pfeile setzen; auf den Karten steht keine Energieart. Danach der Grund.
//  Stufe 2: Aus einem Gerätepool (mit Ablenkern) die passenden Geräte antippen, danach Pfeile (Energiearten) und Kästchen (Geräte) zu einer Kette legen.
//  Stufe 3: wie Stufe 1, mit Speicher (Doppelplatz für Laden und Abgeben), danach die Frage zum Speicher.

/** Typ des Genus („der“, „die“, „das“) zum Gerät */
const detOf = (name: string): "der" | "die" | "das" => artName(name).split(" ")[0].toLowerCase() as "der" | "die" | "das";

/**
 * Karten zur Kette für den Baustein von kette-bauen: jedes Gerät eine Karte (ohne Energieart auf der Karte, im Baustein mit Bild und Namen),
 * ein Speicher mit „wird geladen“ und „gibt ab“ eine Karte mit zwei Phasen (Doppelplatz an der Stelle des Ladens).
 */
function ordnenKarten(k: Kette): { karten: KettenKarte[]; doppel?: number } {
  const karten: KettenKarte[] = [];
  let doppel: number | undefined;
  k.glieder.forEach((g, j) => {
    if (isAbgeben(g)) return;
    const basis = { id: g.name, name: g.name, det: detOf(g.name), ...(g.picture !== undefined ? { picture: g.picture } : {}) };
    const a = first(k.arrows[j]), b = first(k.arrows[j + 1]);
    if (isLaden(g)) {
      doppel = j;
      karten.push({ ...basis, speicher: true, phasen: [{ nimmt: a, gibt: b }, { nimmt: b, gibt: first(k.arrows[j + 2]) }] });
    } else karten.push({ ...basis, nimmt: a, gibt: b, ...(g.storage ? { speicher: true } : {}) });
  });
  return { karten, ...(doppel !== undefined ? { doppel } : {}) };
}

/** Kette bauen: Karten in der richtigen Reihenfolge legen, dann die Pfeile beschriften (Knoten kettenbau wie bei kette-bauen) */
function ordnenBauen(rng: Rng, k: Kette): Content {
  const { karten, doppel } = ordnenKarten(k);
  const n = k.glieder.length;
  const start = first(k.arrows[0]), ziel = first(k.arrows[n]);
  const reihenfolge = karten.map((c) => c.id).join(",");
  for (let i = 0; i < 7; i++) rng(); // Zufallsfolge entkoppeln, damit benachbarte Startwerte nicht dieselbe Reihenfolge im Vorrat ergeben
  let vorrat = shuffled(rng, karten);
  for (let t = 0; t < 20 && vorrat.map((c) => c.id).join(",") === reihenfolge; t++) vorrat = shuffled(rng, karten);
  const startText = `Am Anfang steckt ${E(start)}.`, zielText = `Am Ende soll ${E(ziel)} herauskommen.`;
  const sol: { out?: (string | null)[][] } = {};
  const gap = gapVon({ start, ziel, places: n, ...(doppel !== undefined ? { doppel } : {}), pfeile: "kind", karten: vorrat, startText, zielText, demo: doppel !== undefined ? "speicher" : "zug" }, rng, sol);
  if (!gap || sol.out?.length !== 1) throw new Error(`kette-ordnen: Kette ${k.id} nicht eindeutig lösbar`);
  return { t: "kettenbau", startText, zielText, ...(doppel !== undefined ? { hinweise: ["Karten mit Doppelrand sind Speicher, die anderen Karten sind Wandler."] } : {}), draw: gap };
}

/** Grund für die Nachbarschaft zweier Geräte (Stufe 1, Schritt 2) */
function nachbarFrage(rng: Rng, k: Kette, full: Content) {
  const p = Math.floor(rng() * (k.glieder.length - 1));
  const A = k.glieder[p], B = k.glieder[p + 1];
  const x = first(k.arrows[p + 1]);
  for (let i = 0; i < 5; i++) rng(); // Zufallsfolge entkoppeln, damit die richtige Antwort nicht immer an derselben Stelle steht
  const a = artName(A.name), b = artName(B.name);
  const opts: Opt[] = [
    { label: `${a} gibt ${E(x)} ab, und ${lc(b)} nimmt ${E(x)} auf.`, ok: true },
    { label: `${b} gibt ${E(x)} ab, und ${lc(a)} nimmt ${E(x)} auf.`, ok: false, wrong: { tag: "Richtung vertauscht", message: "Schau auf die Richtung der Pfeile. Welcher der beiden Wandler steht vorn und welcher dahinter?" } },
    { label: `${a} und ${lc(b)} gehören zusammen, darum stehen sie nebeneinander.`, ok: false, wrong: { tag: "Zusammengehören statt Energieart", message: "Welcher Wandler gibt die Energieart zwischen ihnen ab, und welcher nimmt sie auf?" } },
  ];
  const satz = `${a} gibt ${E(x)} ab, und ${lc(b)} nimmt ${E(x)} auf. Darum folgt ${lc(b)} auf ${akkArt(A.name)}.`;
  return step(`Warum folgt ${lc(b)} direkt auf ${akkArt(A.name)}? Tippe den Grund an.`, [choiceOf(rng, opts)],
    "Was gibt der vordere Wandler ab? Was nimmt der hintere auf?", satz, { keyInstruction: `Warum folgt ${lc(b)} direkt auf ${lc(a)}? Tippe den Grund an.`, worked: [line("Der Grund", satz, [full])] });
}

/** Geräte mit Namen aus der Tabelle (Name samt Zusatz, wie im Kästchen) */
const POOL_LABEL: Record<string, string> = Object.fromEntries(Object.values(GERAETE_TABELLE).map((g) => [g.name, "sub" in g && g.sub ? `${g.name} ${g.sub}` : g.name]));
const poolLabel = (name: string) => POOL_LABEL[name] ?? name;
const POOL_NAMES = Object.keys(IO).filter((n) => !["Batterie", "Akku", "Feder", "Auto"].includes(n));

/** Wie viele verschiedene Wege von `start` nach `end` führen über die Geräte des Pools (jedes Gerät höchstens einmal)? */
function countPaths(pool: string[], start: EnergyForm, end: EnergyForm): number {
  let count = 0;
  const go = (cur: EnergyForm, used: Set<string>) => {
    if (cur === end && used.size > 0) count++;
    for (const name of pool) if (!used.has(name) && IO[name].in === cur) { used.add(name); go(IO[name].out, used); used.delete(name); }
  };
  go(start, new Set());
  return count;
}

/** Ketten für Stufe 2: ohne Speicher, jede Energieart nur einmal, alle Geräte mit bekanntem Ein- und Ausgang */
function distinctChains(): Kette[] {
  const all: Kette[] = [...KETTEN, KERZE3, ...[[0, 3], [5, 2]].map(([from, len]) => slice(LANG, from, len))];
  return all.filter((k) => !k.glieder.some((g) => g.storage) && k.glieder.every((g) => IO[g.name]) && new Set(k.arrows.map((x) => String(first(x)))).size === k.arrows.length);
}

/** Stufe 2, Schritt 1: Geräte aus dem Pool antippen. Der Pool hat Ablenker; es führt genau ein Weg von der Anfangs- zur Endenergie. */
function poolWahl(rng: Rng, k: Kette): { schritt: ReturnType<typeof step>; pool: string[] } {
  const start = first(k.arrows[0]), end = first(k.arrows[k.glieder.length]);
  const mine = k.glieder.map((g) => g.name);
  const others = POOL_NAMES.filter((n) => !mine.includes(n));
  let pool: string[] = [...mine, ...sample(rng, others, 2)];
  for (let t = 0; t < 120; t++) {
    const extra = sample(rng, others, t < 80 ? 3 : 2);
    if (countPaths([...mine, ...extra], start, end) === 1) { pool = [...mine, ...extra]; break; }
  }
  const opts: Opt[] = pool.map((name) => {
    const io = IO[name];
    return mine.includes(name)
      ? { label: poolLabel(name), ok: true, missing: { tag: "Gerät fehlt", message: `Es fehlt noch ein Gerät, das ${E(io.in)} aufnimmt.` } }
      : { label: poolLabel(name), ok: false, wrong: { tag: "passt nicht in die Kette", message: `${withArt(name)} nimmt ${E(io.in)} auf und gibt ${E(io.out)} ab. Das passt nicht in die Kette von ${datE(start)} zu ${datE(end)}.` } };
  });
  // alphabetisch: die Reihenfolge der Kette ist die Aufgabe des zweiten Schritts
  const names = k.glieder.map(labelOf).sort((x, y) => x.localeCompare(y, "de")).join(", ");
  const schritt = step(`Am Anfang der Kette steckt ${E(start)}. Am Ende soll ${E(end)} herauskommen. Tippe alle Geräte an, die in die Kette gehören.`, [choiceOf(rng, opts, true)],
    "Jedes Gerät nimmt eine Energieart auf und gibt eine andere ab. Wie kommt die Energie Schritt für Schritt von der Anfangs- zur Endenergie?",
    `In die Kette gehören: ${names}.`, { worked: [line("Der Weg der Energie", `Von ${datE(start)} zu ${datE(end)} führt der Weg über diese Geräte: ${names}. Jedes Gerät nimmt auf, was ein anderes abgegeben hat.`)] });
  return { schritt, pool };
}

/**
 * Stufe 2, Schritt 2: Energieflussdiagramm, in dem alle Pfeile und alle Kästchen Lücken sind (Geräte in die Kästchen, Energiearten auf die Pfeile).
 * Die Geräte kommen aus dem Pool des ersten Schritts (mit Ablenkern); Anfang und Ende der Kette stehen im Text. Die Lösung ist eindeutig:
 * Geräte mit gleichem Ein- und Ausgang zählen gleich (accept), und es gibt genau eine Belegung, die von Anfang bis Ende passt.
 */
function artenUndGeraete(rng: Rng, k: Kette, _full: Content, pool: string[]) {
  const n = k.glieder.length;
  const start = first(k.arrows[0]), end = first(k.arrows[n]);
  let boxOpts: (string[] | null)[] = k.glieder.map(() => shuffled(rng, pool));
  let artOpts: (EnergyForm[] | null)[] = k.arrows.map((_, i) => shuffled(rng, plausibleForms(rng, k, i, 4)));
  // Pool für alle Kästchen gleich; ist die Lösung damit nicht eindeutig (ein Gerät zweimal verwendbar), kommen eigene, eindeutige Auswahlen je Kästchen
  if (countFillings(k, boxOpts, artOpts) !== 1) {
    for (let attempt = 0; attempt < 80; attempt++) {
      boxOpts = k.glieder.map((g) => shuffled(rng, deviceOptions(rng, g.name, attempt < 50 ? 4 : 3)));
      if (countFillings(k, alleKarten(boxOpts), artOpts) === 1) break;
    }
    boxOpts = alleKarten(boxOpts);
    if (countFillings(k, boxOpts, artOpts) !== 1) throw new Error(`kette-ordnen: Kette ${k.id} nicht eindeutig lösbar`);
  }
  const chain: Chain = [];
  const filled: Chain = [];
  for (let j = 0; j <= n; j++) {
    const a = k.arrows[j] as EnergyForm;
    const opts = artOpts[j]!;
    filled.push(a);
    if (j < n) filled.push({ name: k.glieder[j].name });
    chain.push(energySelect(a, opts, opts.filter((o) => o !== a).map((o) => freeArrowMsg(k, j, o))));
    if (j < n) {
      const g = k.glieder[j];
      const o = boxOpts[j]!;
      const gleich = o.map((x, i) => (x !== g.name && SIG(x) === SIG(g.name) ? i : -1)).filter((i) => i >= 0);
      // die Rückmeldung nennt nur die Seite des Kästchens, die feststeht (Anfang oder Ende der Kette, beides steht im Text)
      const ctx: ArrowCtx = { ...(j === 0 ? { left: start } : {}), ...(j === n - 1 ? { right: end } : {}) };
      const gap = deviceSelect(g.name, o, deviceMsgs(o.filter((x) => SIG(x) !== SIG(g.name)), g.name, ctx));
      chain.push({ name: gleich.length ? { ...gap, accept: gleich } : gap });
    }
  }
  const sentences = k.glieder.map((_, j) => gliedSatz(k, j));
  const ordnung = Array.from({ length: 2 * n + 1 }, (_, p) => (p % 2 === 0 ? cap(E(first(k.arrows[p / 2]))) : labelOf(k.glieder[(p - 1) / 2]))).join(" → ");
  return step("Lege die Kette: Geräte in die Kästchen, Energiearten auf die Pfeile.",
    [text(`Am Anfang steckt ${E(start)}. Am Ende soll ${E(end)} herauskommen.`), { t: "flow", animate: "solved", chain }],
    "Welches Gerät nimmt die Energie vom Anfang auf? Was gibt es ab? Der Pfeil danach zeigt es, und dann kommt das nächste Gerät.", ordnung,
    { worked: [line("Die Kette", ordnung, [{ t: "flow", animate: "always", chain: filled }]), ...sentences.map((sent, j) => line(labelOf(k.glieder[j]), sent))] });
}

function ordnen(rng: Rng, level: Level): Gen {
  burn(rng, "ordnen");
  let k: Kette;
  const r0 = rng();
  if (level === 1) {
    const cands = [kette("fahrrad"), kette("kurbellautsprecher"), KERZE3, kette("solarauto"), kette("kraftwerk"), kette("kurbelventilator"), kette("kurbelherd"), kette("wasserlampe")].filter((c) => countOrders(c) === 1);
    k = r0 < 0.15 ? langStueck(rng, 3, 3, { ohneSpeicher: true, eindeutig: true }) : pick(rng, cands);
  } else if (level === 2) {
    const cands = distinctChains();
    k = pick(rng, cands);
  } else {
    const cands = [PUMP, SOLARPUMPE, HAND_SPEICHER, WINDTURM, KURBELAKKU, kette("windakku"), kette("solarakku"), kette("solargarten"), kette("aufziehauto"), kette("bogen"), kette("spieluhr")].filter((c) => countOrders(c) === 1);
    rng(); // Zufallsfolge entkoppeln (benachbarte Startwerte wählen sonst dieselbe Kette)
    k = r0 < 0.35 ? langStueck(rng, 5, 6, { speicher: true, eindeutig: true }) : pick(rng, cands);
  }
  const situation = pick(rng, ORDNEN_TEXT[k.id] ?? [k.text]);
  const intro1: Content = ORDNEN_ALT[situation] !== undefined ? ({ ...text(situation), keyAs: [text(ORDNEN_ALT[situation])] } as Content) : text(situation);
  const full: Content = { t: "flow", animate: "always", chain: chainOf(k) };
  const sentences = k.glieder.map((_, j) => gliedSatz(k, j));
  const hasPair = isStoragePair(k);
  const labels = k.glieder.map(labelOf);

  if (level === 2) {
    const gewaehlt = poolWahl(rng, k);
    return { context: `kette: ${k.ctx}`, intro: [intro1], steps: [gewaehlt.schritt, artenUndGeraete(rng, k, full, gewaehlt.pool)] };
  }

  const ordnung = labels.join(" → ");
  const hint1 = level === 1 ? "Welches Gerät nimmt auf, was am Anfang der Kette steckt? Das nächste Gerät nimmt auf, was das vorige abgibt. Wenn alle Geräte liegen, beschrifte die Pfeile."
    : "Welches Gerät nimmt auf, was am Anfang steckt? Das nächste nimmt auf, was das vorige abgibt. Ein Speicher bewahrt die Energie in einer Art auf. Wenn alle Geräte liegen, beschrifte die Pfeile.";
  // Eine zweite Frage folgt (Grund, Speicher): der Lösungsweg von Schritt 1 zeigt nur die Reihenfolge, nicht die Begründung
  const folgt = level === 1 || (level === 3 && hasPair);
  const instruction = level === 1 ? "Baue die Kette: Lege die Geräte in die richtige Reihenfolge, danach beschriftest du die Pfeile."
    : hasPair ? "Baue die Kette: Der Speicher gehört auf den Doppelplatz, die anderen Geräte legst du in die richtige Reihenfolge, danach beschriftest du die Pfeile."
      : "Baue die Kette: Lege die Geräte in die richtige Reihenfolge, danach beschriftest du die Pfeile.";
  const steps = [
    step(instruction, [ordnenBauen(rng, k)], hint1, ordnung, {
      worked: folgt ? [line("Reihenfolge", ordnung)]
        : [line("Reihenfolge", ordnung, [full]), ...sentences.map((sent, j) => line(labels[j], sent)), ...(hasPair ? [line("Speicher", SPEICHER_NOTIZ)] : [])],
    }),
  ];
  if (level === 1) steps.push(nachbarFrage(rng, k, full));
  else if (hasPair) {
    const sp = k.glieder.find(isLaden) as Glied;
    const art = first(k.arrows[k.glieder.indexOf(sp) + 1]);
    const laden = (sp.sub as string).includes("gefüllt") ? "gefüllt" : "geladen";
    const opts: Opt[] = [
      { label: `Erst wird ${pronOf(sp.name).toLowerCase()} ${laden}, später gibt ${pronOf(sp.name).toLowerCase()} ab. Dazwischen steckt ${E(art)} drin.`, ok: true },
      { label: `Es sind zwei verschiedene Geräte mit demselben Namen, die zufällig hintereinander stehen.`, ok: false, wrong: { tag: "zwei Geräte", message: "Es ist ein Gerät. Es kommt zweimal vor, weil es erst Energie aufnimmt und später abgibt." } },
      { label: `${pronOf(sp.name)} wandelt beide Male um und bewahrt dazwischen nichts auf.`, ok: false, wrong: { tag: "Speicher als Wandler", message: "Ein Speicher bewahrt Energie auf. Welche Energieart steckt in ihm zwischen Laden und Abgeben?" } },
    ];
    const satz = `${SPEICHER_SATZ} ${artName(sp.name)} steht zweimal da: beim ${laden === "gefüllt" ? "Füllen" : "Laden"} und beim Abgeben. Dazwischen bewahrt ${pronOf(sp.name).toLowerCase()} ${E(art)} auf.`;
    steps.push(rng() < 0.5
      ? step(`${artName(sp.name)} steht in der Kette zweimal. Warum?`, [(() => {
        // Fingerabdruck wie vorher: nur der Wortlaut der Optionen wurde verbessert (richtiges Pronomen, richtige Länge)
        const alt = new Map<string, string>([
          [opts[0].label, `Erst wird er ${laden}, später gibt er ab. Dazwischen bewahrt er ${E(art)} auf.`],
          [opts[1].label, "Es sind zwei verschiedene Geräte mit demselben Namen."],
          [opts[2].label, "Er wandelt zweimal um, ohne etwas aufzubewahren."],
        ]);
        const node = choiceOf(rng, opts);
        return { ...node, keyAs: [{ ...node, options: node.options.map((o) => alt.get(o) ?? o) }] } as Content;
      })()], "Was passiert mit der Energie zwischen den zwei Karten?", satz, { worked: [line("Warum zweimal?", satz, [full])] })
      : speicherFrage(rng, k, full));
  }
  return { context: `kette: ${k.ctx}`, intro: [intro1], steps };
}

const ketteOrdnen: BlockDef = { id: "kette-ordnen", levels: [1, 2, 3], generate: (level, rng) => ordnen(rng, level) };

// ---------------------------------------------------------------------------
// 9. kette-fehlersuche

type ErrKind = "arrow" | "env" | "envPlus" | "envMinus" | "swap";

/** Falsche Energieart für Pfeil j: typische Stolpersteine, sonst mal der Nachbarpfeil, mal eine ganz andere Art */
function wrongArrowFor(rng: Rng, k: Kette, j: number): EnergyForm {
  const a = k.arrows[j] as EnergyForm;
  const left = j > 0 ? k.glieder[j - 1] : undefined;
  const right = j < k.glieder.length ? k.glieder[j] : undefined;
  if ((left?.name === "Dynamo" || left?.name === "Generator") && a === "elektrisch") return "thermisch";
  if (left?.name === "Akku" && left.sub === "(wird geladen)" && a === "chemisch") return "elektrisch";
  if (right?.name === "Batterie" && j === 0) return "elektrisch";
  const nb = neighbours(k, j);
  const plausible = new Set<EnergyForm>([...k.arrows.flat(), ...k.glieder.flatMap((g) => g.env ?? []), "thermisch", "elektrisch", "bewegung", "strahlung", "chemisch"]);
  const far = FORMS8.filter((f) => f !== a && !nb.includes(f) && plausible.has(f));
  if (left && isLaden(left)) return pick(rng, k.arrows.flat().filter((f) => f !== a));
  if (nb.length && (!far.length || rng() < 0.4)) return pick(rng, nb);
  return pick(rng, far);
}

interface ErrState { wrongChain: Chain; fixChain: Chain; ids: string[]; kindOf: Record<string, ErrKind>; usedArrows: Set<number>; usedBoxes: Set<number>; vague: boolean }

/** Schall-Regel in der Auswahl der Umgebungspfeile: Bei Generator, Dynamo, Pumpe und Wasserrad darf Schall gewählt werden oder nicht */
const egalSchall = (name: string, orig: readonly EnergyForm[], optForms: readonly EnergyForm[]): EnergyForm[] => (schallOffen(name) && !orig.includes("schall") && optForms.includes("schall") ? ["schall"] : []);
/** ... und bekommt dafür keinen Fehlerhinweis (er würde eine erlaubte Wahl als falsch melden) */
const offenerSchall = <T extends { option: string }>(name: string, orig: readonly EnergyForm[], optForms: readonly EnergyForm[], mk: T[]): T[] => (egalSchall(name, orig, optForms).length ? mk.filter((m) => m.option !== "schall") : mk);

/** Einen Fehler der Art `kind` in die Kette einbauen; false, wenn es dafür keine Stelle gibt */
function addError(rng: Rng, k: Kette, kind: ErrKind, st: ErrState): boolean {
  const { wrongChain, fixChain, ids, kindOf, usedArrows, usedBoxes } = st;
  if (kind === "arrow") {
    const cand = k.arrows.map((_, i) => i).filter((i) => !Array.isArray(k.arrows[i]) && !usedArrows.has(i));
    if (!cand.length) return false;
    // bevorzugt der Pfeil hinter einem Dynamo/Generator bzw. die gespeicherte Art
    const prefer = cand.filter((i) => { const l = k.glieder[i - 1]; return l && (l.name === "Dynamo" || l.name === "Generator" || isLaden(l)); });
    const j = pick(rng, prefer.length && rng() < 0.6 ? prefer : cand);
    usedArrows.add(j);
    const w = wrongArrowFor(rng, k, j);
    wrongChain[2 * j] = w;
    fixChain[2 * j] = arrowGap(k, j, 4, rng, w, st.vague);
    ids.push(String(2 * j)); kindOf[String(2 * j)] = "arrow";
    return true;
  }
  if (kind === "env") {
    const cand = k.glieder.map((_, i) => i).filter((i) => (k.glieder[i].env?.length ?? 0) > 0 && !usedBoxes.has(i) && k.glieder[i].name !== "Kerze");
    if (!cand.length) return false;
    const prefer = cand.filter((i) => k.glieder[i].name === "Muskel");
    const j = pick(rng, prefer.length && rng() < 0.6 ? prefer : cand);
    usedBoxes.add(j);
    const g = k.glieder[j];
    const orig = g.env as EnergyForm[];
    const nutz = IO[g.name]?.out;
    const wrongForm: EnergyForm = g.name === "Muskel" ? "elektrisch" : pick(rng, (["elektrisch", "chemisch", "bewegung", "strahlung", ...(k.glieder.some((x) => WATER.includes(x.name)) ? ["hoehe"] : [])] as EnergyForm[]).filter((f) => !orig.includes(f)));
    (wrongChain[2 * j + 1] as FlowBox).env = [wrongForm, ...orig.slice(1)];
    const optForms: EnergyForm[] = [...new Set<EnergyForm>([...orig, wrongForm, "thermisch", "schall", "strahlung"])].slice(0, 5) as EnergyForm[];
    const who = artName(g.name);
    const mk: { option: string; message: string; tag?: string; code?: string }[] = optForms.map((f) => orig.includes(f)
      ? { option: f, tag: "Umgebung vergessen", message: `${who} gibt nebenbei auch ${E(f)} an die Umgebung ab.` }
      : f === wrongForm && g.name === "Muskel"
        ? { option: f, tag: "elektrisch statt thermisch", code: "ener.muskel-elektrisch", message: "Ein Muskel hängt an keinem Kabel. Er wird warm und man schwitzt: thermische Energie." }
        : f === nutz
          ? { option: f, tag: "Nutzen statt Umgebung", message: `${cap(E(f))} liefert ${lc(who)} als Nutzen, nicht an die Umgebung.` }
          : f === "strahlung" && LEUCHTET_NICHT.includes(g.name)
            ? { option: f, tag: "falsche Umgebungsenergie", message: `${who} leuchtet nicht.` }
            : { option: f, tag: "falsche Umgebungsenergie", message: `${who} gibt nebenbei keine ${E(f)} an die Umgebung ab.` });
    mk.push({ option: NO_ENERGY, tag: "Umgebung vergessen", message: `${who} gibt nebenbei etwas an die Umgebung ab.` });
    (fixChain[2 * j + 1] as FlowBox).env = envChoice(orig, optForms, offenerSchall(g.name, orig, optForms, mk) as never, egalSchall(g.name, orig, optForms));
    ids.push(`${2 * j + 1}.0`); kindOf[`${2 * j + 1}.0`] = "env";
    return true;
  }
  if (kind === "envPlus" || kind === "envMinus") {
    const plus = kind === "envPlus";
    const cand = k.glieder.map((_, i) => i).filter((i) => {
      const g = k.glieder[i];
      if (usedBoxes.has(i) || g.storage || !IO[g.name] || g.name === "Kerze") return false;
      const env = g.env ?? [];
      // Schall-Regel: kein „zu viel“ bei Geräten mit offenem Schall (der zusätzliche Pfeil wäre Schall)
      return plus ? env.length < 2 && !schallOffen(g.name) : env.length > 0;
    });
    if (!cand.length) return false;
    const prefer = cand.filter((i) => plus ? (k.glieder[i].env ?? []).length === 0 : (k.glieder[i].env ?? []).length > 1);
    const j = pick(rng, prefer.length && rng() < 0.7 ? prefer : cand);
    usedBoxes.add(j);
    const g = k.glieder[j];
    const orig = [...(g.env ?? [])] as EnergyForm[];
    const who = artName(g.name);
    const nutz = IO[g.name]?.out;
    const box = wrongChain[2 * j + 1] as FlowBox;
    let shown: EnergyForm[], tapId: string;
    let extra: EnergyForm;
    if (plus) {
      extra = orig.includes("thermisch") ? "schall" : "thermisch";
      shown = [...orig, extra];
      tapId = `${2 * j + 1}.${orig.length}`;
    } else {
      // Das Kästchen zeigt gar keinen gestrichelten Pfeil: So ist eindeutig, dass etwas fehlt (ein halb gezeigtes Paar verriete nicht, welcher Pfeil fehlt)
      extra = orig.includes("schall") ? "schall" : orig[orig.length - 1];
      shown = [];
      tapId = String(2 * j + 1);
    }
    if (shown.length) box.env = shown; else delete box.env;
    const optForms: EnergyForm[] = [...new Set<EnergyForm>([...orig, extra, "thermisch", "schall", "strahlung"])].slice(0, 5) as EnergyForm[];
    const mk: { option: string; message: string; tag?: string }[] = optForms.map((f) => orig.includes(f)
      ? { option: f, tag: "Umgebung vergessen", message: `${who} gibt nebenbei auch ${E(f)} an die Umgebung ab.` }
      : f === nutz
        ? { option: f, tag: "Nutzen statt Umgebung", message: `${cap(E(f))} liefert ${lc(who)} als Nutzen, nicht an die Umgebung.` }
        : f === "strahlung" && LEUCHTET_NICHT.includes(g.name)
          ? { option: f, tag: "falsche Umgebungsenergie", message: `${who} leuchtet nicht.` }
          : { option: f, tag: "falsche Umgebungsenergie", message: `${who} gibt nebenbei keine ${E(f)} an die Umgebung ab.` });
    if (orig.length) mk.push({ option: NO_ENERGY, tag: "Umgebung vergessen", message: `${who} gibt nebenbei etwas an die Umgebung ab.` });
    (fixChain[2 * j + 1] as FlowBox).env = envChoice(orig, optForms, offenerSchall(g.name, orig, optForms, mk) as never, egalSchall(g.name, orig, optForms));
    ids.push(tapId); kindOf[tapId] = kind;
    return true;
  }
  // swap: Motor und Generator (Gegenstücke) vertauscht
  const cand = k.glieder.map((_, i) => i).filter((i) => !usedBoxes.has(i) && IO[k.glieder[i].name] && !k.glieder[i].storage && mirror(k.glieder[i].name));
  if (!cand.length) return false;
  const j = pick(rng, cand);
  usedBoxes.add(j);
  const g = k.glieder[j];
  const box = wrongChain[2 * j + 1] as FlowBox;
  const wrongName = mirror(g.name) as string;
  box.name = wrongName;
  delete box.picture;
  delete box.sub;
  const opts = deviceOptions(rng, g.name, 4, (g.env?.length ?? 0) > 0);
  const wrongSig = !opts.some((o) => SIG(o) === SIG(wrongName)) ? [wrongName] : [];
  const all = shuffled(rng, [...opts, ...wrongSig]);
  const fixBox = fixChain[2 * j + 1] as FlowBox;
  fixBox.name = deviceSelect(g.name, all, deviceMsgs(all, g.name, { left: k.arrows[j], right: k.arrows[j + 1] })) as SelectGap;
  delete fixBox.picture;
  delete fixBox.sub;
  ids.push(String(2 * j + 1)); kindOf[String(2 * j + 1)] = kind;
  return true;
}

/** Kette mit den eingebauten Fehlern (ids der falschen Glieder) und die berichtigte Fassung mit Lücken */
function buildErrors(rng: Rng, k: Kette, kinds: ErrKind[], count: number, vague: boolean, ohne: ErrKind[] = []): ErrState {
  const st: ErrState = { wrongChain: chainOf(k), fixChain: chainOf(k), ids: [], kindOf: {}, usedArrows: new Set(), usedBoxes: new Set(), vague };
  // erst die gewünschten Arten, dann (falls eine nicht passt) die übrigen, zuletzt weitere Pfeile
  const order: ErrKind[] = [...kinds, ...shuffled(rng, (["arrow", "env", "envPlus", "envMinus", "swap"] as ErrKind[]).filter((x) => !kinds.includes(x) && !ohne.includes(x))), "arrow", "arrow"];
  for (const kind of order) {
    if (st.ids.length >= count) break;
    addError(rng, k, kind, st);
  }
  return st;
}

const ORDINAL_N = ["ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten", "siebten", "achten"];
/** Position eines Kästchens im Dativ („beim zweiten Kästchen“, „nach dem ersten Kästchen“): Die Rückmeldungen der Fehlersuche nennen nie den Namen eines Kästchens, das selbst ein Fehler sein kann */
const kastenNr = (j: number) => `${ORDINAL_N[j] ?? `${j + 1}.`} Kästchen`;

/** Rückmeldung zu Gliedern, die richtig sind, aber angetippt wurden: nennt das Glied und sagt, dass hier kein Fehler steckt (die Erklärung steht erst im Lösungsweg) */
function tapMistakes(k: Kette, wrongChain: Chain, ids: string[]): { id: string; message: string; tag?: string }[] {
  const out: { id: string; message: string; tag?: string }[] = [];
  k.glieder.forEach((g, j) => {
    const box = String(2 * j + 1);
    const shown = (wrongChain[2 * j + 1] as FlowBox).name;
    if (!ids.includes(box)) out.push({ id: box, tag: "richtiges Kästchen angetippt", message: `Das Kästchen „${typeof shown === "string" ? shown : g.name}“ stimmt schon. Hier ist kein Fehler. Tippe es noch einmal an, dann ist es nicht mehr ausgewählt.` });
    const env = (wrongChain[2 * j + 1] as FlowBox).env;
    if (Array.isArray(env)) env.forEach((f, e) => {
      const id = `${2 * j + 1}.${e}`;
      if (!ids.includes(id)) out.push({ id, tag: "richtigen Umgebungspfeil angetippt", message: `Der gestrichelte Pfeil „${E(f)}“ beim ${kastenNr(j)} stimmt schon. Hier ist kein Fehler. Tippe ihn noch einmal an, dann ist er nicht mehr ausgewählt.` });
    });
  });
  k.arrows.forEach((a, i) => {
    const id = String(2 * i);
    if (ids.includes(id) || Array.isArray(a)) return;
    const doppelt = k.arrows.some((b, x) => x !== i && !Array.isArray(b) && E(b) === E(a));
    // „Der Pfeil „Bewegungsenergie“ nach dem zweiten Kästchen“: die Energieart steht am Pfeil, nicht am Kästchen
    const wo = !doppelt ? `Der Pfeil „${E(a)}“` : i === 0 ? `Der erste Pfeil „${E(a)}“` : i === k.arrows.length - 1 ? `Der letzte Pfeil „${E(a)}“` : `Der Pfeil „${E(a)}“ nach dem ${kastenNr(i - 1)}`;
    out.push({ id, tag: "richtigen Pfeil angetippt", message: `${wo} stimmt schon. Hier ist kein Fehler. Tippe ihn noch einmal an, dann ist er nicht mehr ausgewählt.` });
  });
  return out;
}

const BATTERIE_TIPP = "Was speichert die Batterie? Was gibt sie ans Kabel ab?";
const ERR_HINT: Record<ErrKind, string> = {
  arrow: "Prüfe jeden Pfeil: Passt seine Energieart zu dem Wandler davor und zu dem Wandler danach?",
  env: "Prüfe die gestrichelten Pfeile: Was gibt der Wandler nebenbei an die Umgebung ab?",
  swap: "Prüfe jedes Kästchen und die Pfeile links und rechts davon: Macht der Wandler aus der Energieart links die Energieart rechts?",
  envPlus: "Prüfe die gestrichelten Pfeile: Gibt jeder Wandler wirklich alles davon an die Umgebung ab? Was wird bei ihm warm oder klingt?",
  envMinus: "Prüfe jedes Kästchen und seine gestrichelten Pfeile: Fehlt ihm einer? Was wird warm oder klingt, wenn das Gerät läuft?",
};

function fehler(rng: Rng, level: Level): Gen {
  let k: Kette, nErr: number, kinds: ErrKind[];
  const alle = ["arrow", "env", "envPlus", "envMinus", "swap"] as ErrKind[];
  burn(rng, "fehler");
  if (level === 1) {
    k = pick(rng, ["taschenlampe", "solarventilator", "batteriemotor", "glocke", "radio", "solarheiz", "batterieventilator", "solarlampe", "handpumpe"].map(kette));
    // Stufe 1: nur Fehler, die man antippen kann (ein fehlender gestrichelter Pfeil hat in Stufe 1 nichts zum Antippen)
    nErr = 1; kinds = [pick(rng, ["arrow", "arrow", "swap", "swap", "env", "envPlus"] as ErrKind[])];
  } else if (level === 2) {
    k = pick(rng, [...["kraftwerk", "wasserlampe", "kurbelherd", "kurbellautsprecher", "kurbelventilator", "solarauto", "windlampe"].map(kette), KERZE3]);
    nErr = 1 + Math.floor(rng() * 2); kinds = shuffled(rng, alle).slice(0, nErr);
  } else {
    // Stufe 3: Speicher in der Kette, zwei Fehler verschiedener Art (höchstens zwei, damit Suchen und Lesen im Maß bleiben)
    k = pick(rng, [...["windakku", "pumpspeicher", "solargarten", "solarakku"].map(kette), HAND_SPEICHER, SOLARPUMPE, WINDTURM, KURBELAKKU]);
    nErr = 2 + (rng() < 0.4 ? 1 : 0); kinds = shuffled(rng, alle).slice(0, nErr);
  }
  const built = buildErrors(rng, k, kinds, nErr, level > 1, level === 1 ? ["envMinus"] : []);
  if (!built.ids.length) throw new Error("kette-fehlersuche: kein Fehler eingebaut");
  const ids = built.ids;
  const batterie = k.glieder[0]?.name === "Batterie";
  const nearBatterie = (id: string) => batterie && built.kindOf[id] === "arrow" && (id === "0" || id === "2");
  const taps = tapMistakes(k, built.wrongChain, ids);
  const missing = ids.map((id) => ({ id, message: nearBatterie(id) ? BATTERIE_TIPP : ERR_HINT[built.kindOf[id]] }));
  const full: Content = { t: "flow", animate: "always", chain: chainOf(k) };
  const explanations = ids.map((id) => explainError(k, id, built.kindOf[id], built.wrongChain));
  const orte = ids.map((id) => locateError(k, id, built.kindOf[id], built.wrongChain));
  const sameIds = [...ids].sort();
  const hasPair = isStoragePair(k);
  const storedArrow = ids.some((id) => built.kindOf[id] === "arrow" && k.glieder[Number(id) / 2 - 1] && isLaden(k.glieder[Number(id) / 2 - 1]));
  const fixHint = ids.some(nearBatterie) ? BATTERIE_TIPP
    : storedArrow ? "Schau bei jeder Lücke auf die Pfeile links und rechts davon. Beim Speicher zählt, was er zwischen Laden und Abgeben aufbewahrt."
      : "Was nimmt der Wandler auf, was gibt er ab? Das steht auf den Pfeilen links und rechts.";
  return {
    context: `kette: ${k.ctx}`,
    intro: [kText(k)],
    steps: [
      step(level === 1 ? "Finde, was nicht stimmt. Tippe es an."
        : `Finde, was nicht stimmt, auch fehlende Pfeile. Tippe es an.${ids.some((id) => built.kindOf[id] === "envMinus") ? " Fehlt ein Pfeil, tippe das Kästchen an." : ""}`,
        [{ t: "flow", animate: "never", wrong: { answer: sameIds, mistakes: [...taps, ...missing] }, chain: built.wrongChain }],
        (batterie ? "Geh Glied für Glied durch: Was geht in jedes Kästchen hinein, was kommt heraus?" : "Geh Glied für Glied durch: Passt jede Energieart zum Wandler davor und zum Wandler danach? Prüfe auch die gestrichelten Pfeile.")
          + (ids.some((id) => built.kindOf[id] === "envMinus") ? " Fehlt ein gestrichelter Pfeil, tippe das Kästchen an." : ""),
        orte.join(" "), {
        // der Lösungsweg nennt nur, WO die Fehler stecken; die Berichtigung ist Schritt 2
        keyInstruction: level === 1 ? "Hier stecken Fehler. Tippe alle falschen Pfeile und Kästchen an."
          : "Hier stecken Fehler. Tippe alle falschen Pfeile und Kästchen an. Fehlt ein gestrichelter Pfeil (zum Beispiel thermische Energie an die Umgebung), tippe das Kästchen an.",
        worked: [line("Die Fehler", orte.join(" "))],
      }),
      step("Berichtige die Fehler: Wähle in jeder Lücke das Richtige.",
        [{ t: "flow", animate: "solved", chain: built.fixChain }],
        fixHint, explanations.join(" "),
        { keyInstruction: "Berichtige die Fehler. Tippe jede Lücke an und wähle das Richtige.", worked: [...k.glieder.map((_, j) => line(labelOf(k.glieder[j]), gliedSatz(k, j), j === 0 ? [full] : undefined)), ...(hasPair ? [line("Speicher", SPEICHER_NOTIZ)] : [])] }),
    ],
  };
}

/** Wo der Fehler steckt (ohne die Berichtigung: die kommt erst im zweiten Schritt) */
function locateError(k: Kette, id: string, kind: ErrKind, wrongChain: Chain): string {
  const pos = Number(id.split(".")[0]);
  if (kind === "arrow") {
    const j = pos / 2;
    const l = k.glieder[j - 1], r = k.glieder[j];
    const shown = `„${E(wrongChain[pos] as EnergyForm)}“`;
    // die Namen, wie sie im Diagramm stehen (ein vertauschtes Kästchen zeigt seinen falschen Namen)
    const ln = l ? (wrongChain[pos - 1] as FlowBox).name as string : "", rn = r ? (wrongChain[pos + 1] as FlowBox).name as string : "";
    if (l?.storage && r?.storage && l.name === r.name) return `Der Pfeil ${shown} im Speicher (${l.name}) ist falsch.`;
    if (l && r) return `Der Pfeil ${shown} zwischen ${ln} und ${rn} ist falsch.`;
    if (l) return `Der Pfeil ${shown} hinter ${datArt(ln)} ist falsch.`;
    return `Der Pfeil ${shown} vor ${datArt(rn)} ist falsch.`;
  }
  const g = k.glieder[(pos - 1) / 2];
  if (kind === "swap") return `Das Kästchen „${(wrongChain[pos] as FlowBox).name as string}“ ist falsch.`;
  const bei = datArt(g.name).replace(/^dem /, "beim ").replace(/^der /, "bei der ");
  if (kind === "envMinus") {
    const fehlt = (g.env ?? []).map(E);
    return fehlt.length === 1 ? `${cap(bei)} fehlt der Pfeil für ${fehlt[0]}.` : `${cap(bei)} fehlen die Pfeile für ${listWords(fehlt)}.`;
  }
  if (kind === "envPlus") return `${cap(bei)} ist ein gestrichelter Pfeil zu viel.`;
  return `Die gestrichelten Pfeile ${bei} stimmen nicht.`;
}

function explainError(k: Kette, id: string, kind: ErrKind, wrongChain: Chain): string {
  const pos = Number(id.split(".")[0]);
  if (kind === "arrow") {
    const j = pos / 2;
    const l = k.glieder[j - 1], r = k.glieder[j];
    const a = k.arrows[j] as EnergyForm;
    const shown = wrongChain[pos] as EnergyForm;
    if (l && (l.name === "Dynamo" || l.name === "Generator") && a === "elektrisch")
      return `${r ? `Zwischen ${l.name} und ${r.name} fließt` : `Hinter ${datArt(l.name)} steht`} elektrische Energie. Die thermische Energie des ${l.name}s geht an die Umgebung (gestrichelter Pfeil).`;
    if (l?.storage && r?.storage && l.name === r.name) return `Zwischen „${(l.sub as string).slice(1, -1)}“ und „gibt ab“ steht, was ${lc(artName(l.name))} speichert: ${E(a)}.`;
    if (!l && r?.storage && !r.sub) return `Vor ${datArt(r.name)} steht, was ${pronOf(r.name).toLowerCase()} speichert: ${E(a)}.`;
    if (l?.storage && !l.sub) return shown === first(k.arrows[0]) ? `Aus ${datArt(l.name)} kommt ${E(a)}. ${cap(E(shown))} ist darin nur gespeichert.` : `Aus ${datArt(l.name)} kommt ${E(a)} ans Kabel. Gespeichert ist ${E(first(k.arrows[0]))}.`;
    if (l && r) return `Zwischen ${l.name} und ${r.name} fließt ${E(a)}: ${artName(l.name)} gibt sie ab, ${lc(artName(r.name))} nimmt sie auf.`;
    if (l) return `Hinter ${datArt(l.name)} steht ${E(a)}: ${artName(l.name)} gibt sie ab.`;
    return `Vor ${datArt(r.name)} steht ${E(a)}: ${artName(r.name)} nimmt sie auf.`;
  }
  const j = (pos - 1) / 2;
  const g = k.glieder[j];
  if (kind === "envPlus") return `${artName(g.name)} gibt ${(g.env ?? []).length ? "nur " + (g.env ?? []).map(E).join(" und ") : "nichts"} nebenbei an die Umgebung ab. Der zusätzliche gestrichelte Pfeil gehört nicht dazu.`;
  if (kind === "envMinus") return `${artName(g.name)} gibt nebenbei ${(g.env ?? []).map(E).join(" und ")} an die Umgebung ab. Im Diagramm fehlt ${(g.env ?? []).length === 1 ? "dieser gestrichelte Pfeil" : "diese gestrichelten Pfeile"}.`;
  if (kind === "env") return g.name === "Muskel" ? "Der Muskel gibt thermische Energie an die Umgebung ab (man schwitzt), keine elektrische." : `${artName(g.name)} gibt ${(g.env ?? []).map(E).join(" und ")} an die Umgebung ab.`;
  const shown = (wrongChain[2 * j + 1] as FlowBox).name as string;
  return `Im Kästchen „${shown}“ gehört ${lc(artName(g.name))} hin. ${gliedSatz(k, j)}`;
}

const ketteFehlersuche: BlockDef = { id: "kette-fehlersuche", levels: [1, 2, 3], generate: (level, rng) => fehler(rng, level) };

export const energie3Blocks: BlockDef[] = [pfeileBeschriften, ketteOrdnen, ketteFehlersuche];
