// Gemeinsame Bausteine der Übungen „Energie an die Umgebung“ (Abschnitt 4) und „Energiekonten und Energieerhaltung“
// (Abschnitt 5) im Kapitel „Energie“, Klasse 7: Zufall, Geräte-Tabelle, Bauhelfer für Schritte, Lösungswege und Auswahlen.
// Fachsprache laut docs/physik/MATERIAL-ENERGIE-7.md, Abschnitt 2 (nie „Lichtenergie“, „Lageenergie“, „Wärmeenergie“,
// „Elektroenergie“, „geht verloren“, „verbraucht“; „Reibung“ nur in Erklärungen und Lösungswegen, in Aufgaben „wie in echt“).
import { energyName } from "../physik/energie";
import { GERAETE_TABELLE, type GeraetDef } from "./energie-geraete";
import type { BewegungContent, Content, EnergyForm, FlowArrow, FlowBox, FlowContent, Inline, MistakeDetail, Rng, SelectGap, Step, WorkedLine } from "../types";

// ---------------------------------------------------------------------------
// Zufall

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
/**
 * Wie `pick`, aber der letzte Teil des Zufallsbereichs [1 − anteil, 1) gehört den NEUEN Einträgen `neu`. Für alle anderen Zufallszahlen
 * bleibt die Wahl in `alt` genau wie mit `pick(rng, alt)`, und es wird genau eine Zufallszahl verbraucht: Aufgaben, die vorher
 * keine neue Szene zeigten, bleiben dieselben (gleicher Fingerabdruck).
 */
export function pickNeu<T, N>(rng: Rng, alt: readonly T[], neu: readonly N[], anteil = 0.25): T | N {
  const r = rng();
  if (r < 1 - anteil) return alt[Math.floor(r * alt.length)];
  return neu[Math.min(neu.length - 1, Math.floor(((r - (1 - anteil)) / anteil) * neu.length))];
}
export function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** n verschiedene Elemente */
export const sample = <T,>(rng: Rng, items: readonly T[], n: number): T[] => shuffled(rng, items).slice(0, n);

// ---------------------------------------------------------------------------
// Fachsprache

/** Wörter, die im Unterricht nicht vorkommen (docs/physik/MATERIAL-ENERGIE-7.md, 2.3) – der Selbsttest sucht sie in allen erzeugten Texten */
export const FORBIDDEN = /Lichtenergie|Lageenergie|Wärmeenergie|Elektroenergie|geht verloren|gehen verloren|verloren gehen|verbraucht|Reibungsverlust|Wärme steigt|Verlust|verlier/i;

export const nm = (form: EnergyForm) => energyName(form);
/** Satzanfang groß */
export const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// ---------------------------------------------------------------------------
// Geräte (Wandler) mit dem, was das Spielmodell der Energiemaschine ihnen zuschreibt (MATERIAL 3.5, 3.6)

export type Geraet = GeraetDef;

/** Die Geräte, die in den Übungen zu Abschnitt 4 und 5 vorkommen – Zeilen der gemeinsamen Geräte-Tabelle (energie-geraete.ts) */
export const GERAETE = {
  gluehlampe: GERAETE_TABELLE.gluehlampe,
  ventilator: GERAETE_TABELLE.ventilator,
  motor: GERAETE_TABELLE.motor,
  automotor: GERAETE_TABELLE.automotor,
  muskel: GERAETE_TABELLE.muskel,
  dynamo: GERAETE_TABELLE.dynamo,
  generator: GERAETE_TABELLE.generator,
  solarzelle: GERAETE_TABELLE.solarzelle,
  lautsprecher: GERAETE_TABELLE.lautsprecher,
  windkraft: GERAETE_TABELLE.windkraft,
  wasserrad: GERAETE_TABELLE.wasserrad,
  pumpe: GERAETE_TABELLE.pumpe,
} satisfies Record<string, GeraetDef>;
export type GeraetId = keyof typeof GERAETE;

// ---------------------------------------------------------------------------
// Schall-Regel (Runde 9): Schallenergie geht nur dort an die Umgebung, wo man sie eindeutig hört (Mixer, Ventilator, Föhn, Motor …).
// Bei Generator, Dynamo, Pumpe und Wasserrad ist das nicht eindeutig: Dort zeichnen wir nie einen Schallpfeil, verlangen ihn nie,
// bauen nie einen Fehler daraus und lassen ihn in Auswahlen zu (gewählt oder nicht gewählt, beides ist richtig).

/** Geräte, bei denen Schall an der Umgebung nicht eindeutig ist (nie gezeichnet, nie verlangt, nie ein Fehler; bei der Wahl erlaubt) */
export const SCHALL_OFFEN: readonly string[] = ["Generator", "Dynamo", "Pumpe", "Wasserrad"];
export const schallOffen = (name: string): boolean => SCHALL_OFFEN.includes(name);
/** Umgebungsenergiearten eines Geräts nach der Schall-Regel (bei offenem Schall nur die übrigen) */
export const ohneOffenenSchall = (name: string, env: readonly EnergyForm[]): EnergyForm[] => (schallOffen(name) ? env.filter((form) => form !== "schall") : [...env]);

/** Kästchen eines Geräts; env = feste Umgebungspfeile, eine Auswahl-Lücke oder undefined (nichts gezeichnet) */
export const geraetBox = (id: GeraetId, env?: FlowBox["env"], extra: Partial<FlowBox> = {}): FlowBox => ({
  name: GERAETE[id].name, ...(env !== undefined ? { env } : {}), ...extra,
});

/** Kette aus Geräten (jedes gibt an das nächste weiter); envOf liefert je Gerät die Umgebungspfeile (feste Liste oder Lücke) */
export function chainOf(ids: GeraetId[], envOf: (id: GeraetId, index: number) => FlowBox["env"], tail?: FlowArrow): FlowContent["chain"] {
  const chain: FlowContent["chain"] = [GERAETE[ids[0]].from];
  ids.forEach((id, i) => {
    chain.push(geraetBox(id, envOf(id, i)));
    chain.push(i === ids.length - 1 && tail ? tail : GERAETE[id].to);
  });
  return chain;
}

/** Ob die Kette zusammenpasst: Ausgang eines Geräts = Eingang des nächsten */
export const chainFits = (ids: GeraetId[]) => ids.every((id, i) => i === 0 || GERAETE[ids[i - 1]].to === GERAETE[id].from);

/** „Der Ventilator wird warm und rauscht.“ – was an die Umgebung geht, in einem Satz */
export function envSentence(id: GeraetId): string {
  const g: Geraet = GERAETE[id];
  const warm = `${cap(g.det)} ${g.name} wird warm: thermische Energie geht an die Umgebung.`;
  if (!g.env.includes("schall")) return warm;
  return `${cap(g.det)} ${g.name} wird warm (thermische Energie) und ${g.sound} (Schallenergie). Beides geht an die Umgebung.`;
}

// ---------------------------------------------------------------------------
// Bauhelfer

export const text = (...parts: Inline[]): Content => ({ t: "text", parts });
export const bold = (value: string): Inline => ({ bold: value });

export function step(instruction: string, content: Content[], hint: string, worked: WorkedLine[], explanation: string, extra: Partial<Step> = {}): Step {
  return { instruction, content, hint, explanation, worked, ...extra };
}

/** Zeile des Lösungswegs: Titel, Erklärsatz, optional Bild (ohne Lücken) und Rechnung */
export const line = (title: string, textLine: string, show?: Content[], calc?: string[]): WorkedLine => ({
  title, text: textLine, ...(calc ? { calc } : {}), ...(show ? { show } : {}),
});

/** Energieflussdiagramm ohne Lücken zum Anschauen (Lösungsweg): die Pakete wandern und zweigen an den gestrichelten Pfeilen ab */
export const flowShow = (chain: FlowContent["chain"], animate: FlowContent["animate"] = "always"): Content => ({ t: "flow", chain, animate });

export const scene = (node: Omit<BewegungContent, "t">): Content => ({ t: "bewegung", ...node });

/** Zahl mit Komma („7,6“) */
export const komma = (value: number) => String(Math.round(value * 10) / 10).replace(".", ",");

// ---------------------------------------------------------------------------
// Auswahlen

export interface Option {
  text: string;
  ok?: boolean;
  /** Rückmeldung, wenn diese falsche Option gewählt wird (bzw. bei Mehrfachauswahl mitgewählt wird) */
  message?: string;
  /** nur Mehrfachauswahl, bei richtiger Option: Rückmeldung, wenn sie vergessen wird */
  missing?: string;
  detail?: MistakeDetail;
}

/** Auswahl-Knöpfe: Reihenfolge gemischt, richtige Option(en) und gezielte Hinweise werden umgerechnet */
export function choice(rng: Rng, items: Option[], multiple = false): Extract<Content, { t: "choice" }> {
  return choiceFixed(shuffled(rng, items), multiple);
}

/**
 * Auswahl-Knöpfe in der Reihenfolge, wie sie angegeben ist (nie gemischt): für feste Antwortpaare und natürliche Reihen
 * (erwünscht / an die Umgebung, weniger / gleich viel / mehr, Kette A / Kette B …), damit die Plätze immer gleich bleiben.
 */
export function choiceFixed(order: Option[], multiple = false): Extract<Content, { t: "choice" }> {
  const mistakes = order.flatMap((item, option) => {
    const message = item.ok ? item.missing : item.message;
    return message ? [{ option, message, ...(item.detail ?? {}) }] : [];
  });
  return {
    t: "choice",
    options: order.map((item) => item.text),
    answer: order.flatMap((item, i) => (item.ok ? [i] : [])),
    ...(multiple ? { multiple: true } : {}),
    ...(mistakes.length ? { mistakes } : {}),
  };
}

/** Auswahl im Text: Optionen in zufälliger Reihenfolge, Hinweise je falscher Option (nach Text) */
export function selectOf(rng: Rng, options: string[], answer: string, hints: Record<string, string | ({ message: string } & MistakeDetail)> = {}): SelectGap {
  return selectFixed(shuffled(rng, options), answer, hints);
}

/** Auswahl im Text in der angegebenen Reihenfolge (nie gemischt), z. B. „erwünscht“ vor „an die Umgebung“ */
export function selectFixed(order: string[], answer: string, hints: Record<string, string | ({ message: string } & MistakeDetail)> = {}): SelectGap {
  const at = order.indexOf(answer);
  if (at < 0) throw new Error(`select: „${answer}“ steht nicht in den Optionen`);
  const mistakes = order.flatMap((option, i) => {
    const hint = hints[option];
    if (i === at || !hint) return [];
    return [typeof hint === "string" ? { option: i, message: hint } : { option: i, ...hint }];
  });
  return { gap: "select", options: order, answer: at, ...(mistakes.length ? { mistakes } : {}) };
}
