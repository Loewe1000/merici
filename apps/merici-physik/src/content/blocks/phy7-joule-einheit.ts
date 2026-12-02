// Physik 7, Abschnitt 1.6: joule-einheit (Einheit der Energie nennen) und joule-umrechnen (J, kJ, MJ). Nach KATALOG-JG07-08.md.
// Kein kWh. Zahlen und Einheiten gesetzt (phy7-joule-kit.ts), Umrechnung über das Format einheit-umrechnen.
import type { BlockDef, Content, GroesseGap, Level, Rng, Step } from "../types";
import { einheitUmrechnen, type UmrechnenSpec } from "../physik/rechenformate";
import { step, zg } from "../physik/formatkit";
import { choiceOf, pick, sample, shuffled, type Opt } from "./util-energie";
import { aufgabe, block, zuordnen, type Gen } from "./phy5-kit";
import { gj } from "./phy7-joule-kit";
import { energieBild, federBild, kerzeBild, kocherBild, umrechnungsTreppe } from "./phy7-joule-bild";
import type { SketchContent } from "../types";

const text = (s: string): Content => ({ t: "text", parts: [s] });

// ---------------------------------------------------------------------------
// joule-einheit

interface Groesse { g: string; e: string; n: string; code: string }
const GROESSEN: Groesse[] = [
  { g: "Länge", e: "m", n: "Meter", code: "joule.einheit-meter" },
  { g: "Masse", e: "kg", n: "Kilogramm", code: "joule.einheit-kilogramm" },
  { g: "Zeit", e: "s", n: "Sekunde", code: "joule.einheit-sekunde" },
  { g: "Kraft", e: "N", n: "Newton", code: "joule.einheit-newton" },
  { g: "Energie", e: "J", n: "Joule", code: "joule.einheit-joule" },
  { g: "Leistung", e: "W", n: "Watt", code: "joule.einheit-watt" },
  { g: "Temperatur", e: "°C", n: "Grad Celsius", code: "joule.einheit-grad" },
  { g: "Volumen", e: "l", n: "Liter", code: "joule.einheit-liter" },
];
const ENERGIE = GROESSEN.find((x) => x.g === "Energie")!;

/** Rückmeldung zu einer fälschlich gewählten Einheit der Energie */
const FALSCH_FUER_ENERGIE: Record<string, { tag: string; message: string }> = {
  m: { tag: "Länge statt Energie", message: "Meter (m) ist die Einheit der Länge. Energie ist keine Länge." },
  kg: { tag: "Masse statt Energie", message: "Kilogramm (kg) misst die Masse, also wie schwer etwas ist. Energie ist eine andere Größe." },
  s: { tag: "Zeit statt Energie", message: "Sekunde (s) ist die Einheit der Zeit. Energie ist keine Zeit." },
  N: { tag: "Kraft statt Energie", message: "Newton (N) ist die Einheit der Kraft. Kraft und Energie sind verschiedene Größen." },
  W: { tag: "Leistung statt Energie", message: "Watt (W) gehört zur Leistung, also zur Energie pro Sekunde. Die Energie selbst hat eine andere Einheit." },
  "°C": { tag: "Temperatur statt Energie", message: "Grad Celsius (°C) sagt, wie warm etwas ist. Wie viel Energie darin steckt, sagt die Temperatur nicht." },
};
const CODE_FALSCH: Record<string, string> = { m: "joule.einheit-meter", kg: "joule.einheit-kilogramm", s: "joule.einheit-sekunde", N: "joule.einheit-newton", W: "joule.einheit-watt", "°C": "joule.einheit-grad" };
const NAME_FALSCH: Record<string, string> = { m: "Meter (m)", kg: "Kilogramm (kg)", s: "Sekunde (s)", N: "Newton (N)", W: "Watt (W)", "°C": "Grad Celsius (°C)" };

const SITUATIONEN: { text: string; bild: () => SketchContent }[] = [
  { text: "Du willst angeben, wie viel Energie in einer Batterie gespeichert ist.", bild: () => energieBild("mignon") },
  { text: "Auf einer Schokolade steht, wie viel Energie in ihr steckt.", bild: () => energieBild("schoko") },
  { text: "Du hebst einen Apfel hoch und gibst an, wie viel Höhenenergie er bekommt.", bild: () => energieBild("apfel-heben") },
  { text: "Ein Wasserkocher erwärmt Wasser. Du gibst an, wie viel thermische Energie das Wasser bekommt.", bild: kocherBild },
  { text: "Ein Akku wird geladen. Du gibst an, wie viel chemische Energie er speichert.", bild: () => energieBild("handy") },
  { text: "Eine Kerze brennt ab. Du gibst an, wie viel chemische Energie dabei umgewandelt wird.", bild: kerzeBild },
  { text: "Ein Auto fährt. Du gibst an, wie viel Bewegungsenergie es hat.", bild: () => energieBild("auto") },
  { text: "Eine Feder wird gespannt. Du gibst an, wie viel Spannenergie in ihr steckt.", bild: federBild },
];

function einheitStufe1(rng: Rng): Gen {
  const falsch = sample(rng, Object.keys(FALSCH_FUER_ENERGIE), 2);
  const opts: Opt[] = [
    { label: `${ENERGIE.n} (${ENERGIE.e})`, ok: true },
    ...falsch.map((e): Opt => ({ label: NAME_FALSCH[e]!, ok: false, wrong: { tag: FALSCH_FUER_ENERGIE[e]!.tag, message: FALSCH_FUER_ENERGIE[e]!.message, code: CODE_FALSCH[e] } })),
  ];
  const s = step("In welcher Einheit gibst du die Energie an?", [choiceOf(rng, opts)],
    "Denk an die Nährwerttabelle auf einer Verpackung: Dort steht der Energiegehalt. Welche Einheit steht hinter der Zahl?",
    "Die Einheit der Energie ist das Joule, Zeichen J. Es gibt auch Kilojoule (kJ) und Megajoule (MJ).");
  const sit = pick(rng, SITUATIONEN);
  return aufgabe(sit.text, [{ ...s, content: [{ ...sit.bild(), keyAs: [] }, ...s.content] }], "einheit 1");
}

/** Größe im Dativ mit Artikel: „zur Energie“, „zum Volumen“ */
const ZU: Record<string, string> = { Länge: "zur Länge", Masse: "zur Masse", Zeit: "zur Zeit", Kraft: "zur Kraft", Energie: "zur Energie", Leistung: "zur Leistung", Temperatur: "zur Temperatur", Volumen: "zum Volumen" };

/** Rückmeldung für eine falsche Zuordnung Einheit → Größe (einheit = die Einheit, groesse = die fälschlich gewählte Größe) */
function paarFehler(einheit: Groesse, groesse: Groesse): { message: string; tag: string; code: string } {
  const paar = [einheit.g, groesse.g];
  const mit = (g: string) => paar.includes("Energie") && paar.includes(g);
  if (mit("Leistung")) return { tag: "Energie und Leistung vertauscht", code: "joule.energie-leistung", message: "Energie und Leistung sind verschiedene Größen. Die Leistung sagt, wie viel Energie in jeder Sekunde umgewandelt wird." };
  if (mit("Kraft")) return { tag: "Energie und Kraft vertauscht", code: "joule.energie-kraft", message: "Energie und Kraft sind verschiedene Größen: Mit Newton (N) misst du die Kraft, mit Joule (J) die Energie." };
  return { tag: "Einheit vertauscht", code: "joule.einheit-vertauscht", message: `${einheit.n} (${einheit.e}) gehört ${ZU[einheit.g]}, nicht ${ZU[groesse.g]}.` };
}

function einheitStufe2(rng: Rng): Gen {
  const n = 5;
  const rest = sample(rng, GROESSEN.filter((x) => x !== ENERGIE), n - 1);
  const gewaehlt = shuffled(rng, [ENERGIE, ...rest]);
  const umgekehrt = rng() < 0.4;
  const paare = gewaehlt.map((x) => (umgekehrt ? { links: x.g, rechts: `${x.n} (${x.e})` } : { links: x.e, rechts: x.g }));
  const m = zuordnen(rng, paare);
  const mistakes = gewaehlt.flatMap((x, left) => gewaehlt.flatMap((y, i) => {
    if (x === y) return [];
    const right = m.answer[i]!; // Index der Spalte rechts, zu der y gehört
    const f = umgekehrt ? paarFehler(y, x) : paarFehler(x, y);
    return [{ left, right, message: f.message, tag: f.tag, code: f.code }];
  }));
  const node: Content = { ...m, mistakes };
  const s = step(umgekehrt ? "Ordne jeder Größe die Einheit zu." : "Ordne jeder Einheit die Größe zu.", [node],
    `Beginne mit den Paaren, die du sicher kennst. Was am Schluss übrig bleibt, gehört zusammen.${gewaehlt.some((x) => x.g === "Leistung") ? " Energie und Leistung sind verschiedene Größen." : ""}`,
    gewaehlt.map((x) => `${x.n} (${x.e}): ${x.g}`).join(", ") + ".");
  return aufgabe(null, [s], `einheit 2 ${gewaehlt.map((x) => x.e).join("")}`);
}

interface Aussage { text: string; ok: boolean; grund: string; tag?: string; code?: string }
const WAHR: Aussage[] = [
  { text: "Die Energie einer Batterie wird in Joule gemessen.", ok: true, grund: "Energie wird in Joule (J) gemessen." },
  { text: "Die Höhenenergie eines Apfels wird in J angegeben.", ok: true, grund: "Jede Energieart wird in J angegeben." },
  { text: "Auf einer Schokolade steht der Energiegehalt in Kilojoule.", ok: true, grund: "Kilojoule (kJ) sind 1000 J, eine Einheit der Energie." },
  { text: "1 kJ sind 1000 J.", ok: true, grund: "Kilo bedeutet tausend." },
  { text: "Wie viel thermische Energie ein Wasserkocher abgibt, misst du in J.", ok: true, grund: "Auch thermische Energie wird in J gemessen." },
  { text: "Die Bewegungsenergie eines Autos kann in kJ angegeben werden.", ok: true, grund: "Bewegungsenergie ist Energie. Große Mengen gibt man in kJ an." },
  { text: "1 MJ sind 1000 kJ.", ok: true, grund: "Mega bedeutet eine Million, kilo tausend: 1 MJ = 1000 kJ." },
  { text: "Für alle Energiearten verwendet man dieselbe Einheit.", ok: true, grund: "Ob Höhenenergie, thermische Energie oder chemische Energie: Alle werden in J gemessen." },
];
const FALSCH: Aussage[] = [
  { text: "Die Leistung einer Lampe wird in J gemessen.", ok: false, grund: "Leistung ist Energie pro Sekunde und hat eine eigene Einheit, das Watt (W).", tag: "Leistung in Joule", code: "joule.leistung-in-joule" },
  { text: "Die Kraft eines Magneten wird in J gemessen.", ok: false, grund: "Kräfte misst du in Newton (N), nicht in Joule.", tag: "Kraft in Joule", code: "joule.kraft-in-joule" },
  { text: "Die Masse eines Apfels wird in J gemessen.", ok: false, grund: "Die Masse misst du in g oder kg.", tag: "Masse in Joule", code: "joule.masse-in-joule" },
  { text: "Wie lange ein Akku hält, wird in J gemessen.", ok: false, grund: "Eine Dauer misst du in Sekunden, Minuten oder Stunden.", tag: "Zeit in Joule", code: "joule.zeit-in-joule" },
  { text: "Die Temperatur im Zimmer wird in J gemessen.", ok: false, grund: "Die Temperatur misst du in °C. Sie sagt nicht, wie viel Energie im Zimmer steckt.", tag: "Temperatur in Joule", code: "joule.temperatur-in-joule" },
  { text: "Die Energie eines Gegenstands wird in Newton angegeben.", ok: false, grund: "Newton (N) ist die Einheit der Kraft. Energie misst du in Joule.", tag: "Energie in Newton", code: "joule.energie-in-newton" },
  { text: "1 J ist mehr als 1 kJ.", ok: false, grund: "1 kJ sind 1000 J. Also ist 1 kJ viel mehr als 1 J.", tag: "Vorsatz falsch herum", code: "joule.vorsatz-herum" },
  { text: "1 MJ sind 100 000 J.", ok: false, grund: "Mega bedeutet eine Million: 1 MJ sind 1 000 000 J.", tag: "Zehnerpotenz falsch", code: "joule.mega-falsch" },
  { text: "Energie kann nur in kJ angegeben werden, nie in J.", ok: false, grund: "Auch J gehört zur Energie. Kleine Mengen gibt man in J an, große in kJ oder MJ.", tag: "Nur kJ erlaubt", code: "joule.nur-kj" },
  { text: "Die Energie wird in Watt gemessen.", ok: false, grund: "Watt (W) ist die Einheit der Leistung. Die Energie misst du in Joule (J).", tag: "Energie in Watt", code: "joule.energie-in-watt" },
];

function einheitStufe3(rng: Rng): Gen {
  const nRichtig = 1 + Math.floor(rng() * 2);
  const richtig = sample(rng, WAHR, nRichtig);
  const falsch = sample(rng, FALSCH, 4 - nRichtig);
  const opts: Opt[] = [
    ...richtig.map((a): Opt => ({ label: a.text, ok: true, missing: { tag: "richtige Aussage übersehen", message: "Du hast eine Aussage, die stimmt, nicht angetippt. Prüfe bei jeder Aussage: Passt die Einheit zur Größe?", code: "joule.aussage-uebersehen" } })),
    ...falsch.map((a): Opt => ({ label: a.text, ok: false, wrong: { tag: a.tag!, message: a.grund, code: a.code! } })),
  ];
  const s = step("Tippe alle Aussagen an, die stimmen.", [choiceOf(rng, opts, true)],
    "Prüfe jede Aussage einzeln: Passt die Einheit zur Größe? Stimmt der Vorsatz (kilo, mega)?",
    `Richtig: ${richtig.map((a) => a.grund).join(" ")} Falsch: ${falsch.map((a) => a.grund).join(" ")}`);
  return aufgabe(null, [s], `einheit 3 ${richtig.length}`);
}

export const jouleEinheit: BlockDef = block("joule-einheit", (level, rng) => (level === 1 ? einheitStufe1(rng) : level === 2 ? einheitStufe2(rng) : einheitStufe3(rng)));

// ---------------------------------------------------------------------------
// joule-umrechnen

type Einheit = "J" | "kJ" | "MJ";
/** Umrechnungsfaktor zwischen J, kJ und MJ (Anzahl J je Einheit) */
const JE: Record<Einheit, number> = { J: 1, kJ: 1000, MJ: 1_000_000 };
const KETTEN: Record<string, { zaehler: string; nenner: string }[]> = {
  "kJ>J": [{ zaehler: "1000 J", nenner: "1 kJ" }], "J>kJ": [{ zaehler: "1 kJ", nenner: "1000 J" }],
  "MJ>kJ": [{ zaehler: "1000 kJ", nenner: "1 MJ" }], "kJ>MJ": [{ zaehler: "1 MJ", nenner: "1000 kJ" }],
  "MJ>J": [{ zaehler: "1000 kJ", nenner: "1 MJ" }, { zaehler: "1000 J", nenner: "1 kJ" }], "J>MJ": [{ zaehler: "1 MJ", nenner: "1000 kJ" }, { zaehler: "1 kJ", nenner: "1000 J" }],
};

/** typische falsche Zahlen: falsche Richtung, falsche Zehnerpotenz */
function umrechnenFehler(wert: number, von: Einheit, nach: Einheit): { value: number; message: string; tag: string; code: string }[] {
  const f = JE[von] / JE[nach];
  const richtig = wert * f;
  const out: { value: number; message: string; tag: string; code: string }[] = [];
  const rund = (x: number) => Number(x.toPrecision(10));
  out.push({ value: rund(wert / f), message: "Das ist die umgekehrte Richtung. Überlege: Bei der kleineren Einheit brauchst du mehr Stücke, bei der größeren weniger.", tag: "falsche Richtung", code: "joule.umrechnen-richtung" });
  const g = Math.max(f, 1 / f);
  if (g >= 1000) {
    out.push({ value: rund(f > 1 ? wert * g / 10 : wert / (g / 10)), message: "Eine Stelle zu wenig verschoben. Zwischen zwei benachbarten Einheiten liegt der Faktor 1000, nicht 100.", tag: "Faktor 100 statt 1000", code: "joule.umrechnen-faktor" });
    out.push({ value: rund(f > 1 ? wert * g * 10 : wert / (g * 10)), message: "Eine Stelle zu viel verschoben. Der Faktor ist 1000, nicht 10 000.", tag: "Faktor 10 000 statt 1000", code: "joule.umrechnen-faktor" });
  }
  return out.filter((x) => x.value !== richtig && Number.isFinite(x.value));
}

/** Zahlen ab fünf Stellen in Formeln mit schmalem Abstand gruppieren: $24000\\,J$ wird $24\\,000\\,J$ */
const gruppiere = (t: string): string => t.replace(/\$[^$]*\$/g, (m) => m.replace(/(?<![\d{,.])(\d{5,})(?![\d,])/g, (z) => z.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,")));
function gruppiereContent(c: Content): Content { return c.t === "text" ? { ...c, parts: c.parts.map((p) => (typeof p === "string" ? gruppiere(p) : p)) } : c; }
function gruppiereSteps(steps: Step[]): Step[] {
  return steps.map((st) => ({
    ...st,
    instruction: gruppiere(st.instruction), hint: gruppiere(st.hint), explanation: gruppiere(st.explanation),
    ...(st.hintShow ? { hintShow: st.hintShow.map(gruppiereContent) } : {}),
  }));
}

/** Aufgabe mit den Fehlerhinweisen an der Größen-Lücke des letzten Schritts */
function mitFehlern(a: { intro: Content[]; steps: Step[] }, fehler: { value: number; message: string; tag: string; code: string }[]): Gen {
  const steps = a.steps.map((s, i) => {
    if (i !== a.steps.length - 1) return s;
    const content = s.content.map((c) => (c.t === "groesse" ? { ...c, draw: { ...c.draw, fehler: fehler.map((f) => ({ value: f.value, message: f.message, tag: f.tag })) } as GroesseGap } : c));
    return { ...s, content };
  });
  return { intro: a.intro, steps };
}

function umrechnen(wert: number, von: Einheit, nach: Einheit, stufe: Level, rng: Rng): Gen {
  const spec: UmrechnenSpec = { stufe, wert, von, nach, kette: KETTEN[`${von}>${nach}`], units: ["J", "kJ", "MJ"].filter((u) => u !== von && u !== nach) };
  const g = mitFehlern(einheitUmrechnen(spec, rng), umrechnenFehler(wert, von, nach));
  return { ...g, steps: gruppiereSteps(g.steps).map((st, i) => (i === 0 ? { ...st, hintShow: [umrechnungsTreppe()] } : st)) };
}

const GANZ1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 20, 24, 25, 30, 35, 40, 45, 50, 60, 70, 75, 80, 90, 100, 150, 200, 250, 500];
const KOMMA2 = [0.5, 1.5, 2.5, 3.5, 4.5, 0.2, 0.8, 1.2, 2.2, 3.2, 4.8, 6.4, 7.5, 0.25, 0.75, 1.25];
function umrechnenStufe1(rng: Rng): Gen {
  const w = pick(rng, GANZ1);
  const hin = rng() < 0.5;
  return hin ? umrechnen(w, "kJ", "J", 1, rng) : umrechnen(w * 1000, "J", "kJ", 1, rng);
}
function umrechnenStufe2(rng: Rng): Gen {
  const art = Math.floor(rng() * 4);
  const w = pick(rng, KOMMA2);
  if (art === 0) return umrechnen(w, "kJ", "J", 2, rng);
  if (art === 1) return umrechnen(Number((w * 1000).toPrecision(10)), "J", "kJ", 2, rng);
  if (art === 2) return umrechnen(w, "MJ", "kJ", 2, rng);
  return umrechnen(Number((w * 1000).toPrecision(10)), "kJ", "MJ", 2, rng);
}

/** Werte in der Ausgangseinheit, die in der Zieleinheit eine Zahl zwischen 1 und 1000 ergeben (Stufe 3) */
const SINNVOLL: { wert: number; von: Einheit }[] = [
  ...[1.2, 1.5, 2.4, 2.5, 3.2, 4.5, 6, 7.5, 8, 9.6].flatMap((m) => [3, 4, 5, 6].map((e) => ({ wert: Number((m * 10 ** e).toPrecision(10)), von: "J" as Einheit }))),
  ...[0.004, 0.25, 0.06, 0.0015, 0.8, 0.35, 0.05, 0.002, 0.45, 0.12].map((wert) => ({ wert, von: "MJ" as Einheit })),
  ...[1800, 2500, 4200, 12000, 0.6, 0.25, 0.05, 0.002, 3500, 7500].map((wert) => ({ wert, von: "kJ" as Einheit })),
];
const sinnvolleEinheit = (joule: number): Einheit => (joule >= 1e6 ? "MJ" : joule >= 1e3 ? "kJ" : "J");

function umrechnenStufe3(rng: Rng): Gen {
  const p = pick(rng, SINNVOLL);
  const joule = p.wert * JE[p.von];
  const nach = sinnvolleEinheit(joule);
  const wahlEinheiten: Einheit[] = ["J", "kJ", "MJ"];
  const opts: Opt[] = wahlEinheiten.map((u): Opt => {
    const x = joule / JE[u];
    const label = `${gj(x, u)}`;
    if (u === nach) return { label, ok: true };
    const zuGross = x >= 1000;
    return { label, ok: false, wrong: { tag: zuGross ? "Zahl noch zu groß" : "Zahl zu klein", code: zuGross ? "joule.zahl-zu-gross" : "joule.zahl-zu-klein", message: zuGross ? "Das ist richtig umgerechnet, aber die Zahl hat noch viele Stellen. Wähle eine größere Einheit." : "Das ist richtig umgerechnet, aber die Zahl ist kleiner als 1. Wähle eine kleinere Einheit." } };
  });
  // Schritt 1: Welche Schreibweise ist am besten lesbar?
  const s1 = step(`Die Energie ${gj(p.wert, p.von)} soll gut lesbar angegeben werden: Die Zahl soll zwischen 1 und 1000 liegen. Welche Schreibweise passt?`, [choiceOf(rng, opts)],
    "Alle drei Angaben bedeuten dasselbe. Suche die, bei der die Zahl weder winzig noch riesig ist.",
    `${gj(joule / JE[nach], nach)} ist die Schreibweise, bei der die Zahl zwischen 1 und 1000 liegt.`);
  const rechnen = p.von === nach ? null : einheitUmrechnen({ stufe: 2, wert: p.wert, von: p.von, nach, kette: KETTEN[`${p.von}>${nach}`], units: ["J", "kJ", "MJ"].filter((u) => u !== p.von && u !== nach) }, rng);
  const steps = [s1];
  if (rechnen) steps.push(...gruppiereSteps(mitFehlern(rechnen, umrechnenFehler(p.wert, p.von, nach)).steps));
  else steps.push(step(`Schreibe ${zg(p.wert, p.von)} ohne Umrechnung hin.`, [text(`Die Energie ist schon in der passenden Einheit angegeben: ${zg(p.wert, p.von)}`)], "Keine Umrechnung nötig.", zg(p.wert, p.von)));
  return aufgabe(null, steps, `umrechnen 3 ${p.von}`);
}

export const jouleUmrechnen: BlockDef = block("joule-umrechnen", (level, rng) => (level === 1 ? umrechnenStufe1(rng) : level === 2 ? umrechnenStufe2(rng) : umrechnenStufe3(rng)));
