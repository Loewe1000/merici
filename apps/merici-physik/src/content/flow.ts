// Energieflussdiagramm (t: "flow"): reine Logik ohne Oberfläche – Aufbau der Lücken (collectGaps), Glieder-Kennungen, Textfassung
// (dump-tasks, MCP, Vorlesen), Formprüfung und Bau-Helfer für Aufgaben. Die Ansicht steht in ui/content/flow.tsx.
// Alle Lücken des Diagramms sind gewöhnliche Lücken (SelectGap, choice mit multiple) – Prüfung, Fehlerhinweise (mistakes),
// Lösung zeigen, Protokolle und Berichte laufen wie sonst.
import { NO_ENERGY, energyName, energyOfName, isEnergyForm } from "./physik/energie";
import type { Content, EnergyForm, FlowArrow, FlowBox, FlowContent, FlowEnvGap, MistakeDetail, SelectGap } from "./types";

export type FlowLink = FlowContent["chain"][number];

/** Kästchen (Objekt mit name) – im Unterschied zu Pfeil (Kennung oder SelectGap) und Pfeil-Liste */
export const isFlowBox = (link: FlowLink | undefined): link is FlowBox =>
  typeof link === "object" && link !== null && !Array.isArray(link) && "name" in link;

const isSelectGap = (value: unknown): value is SelectGap => typeof value === "object" && value !== null && (value as { gap?: unknown }).gap === "select";
const isEnvGap = (value: unknown): value is FlowEnvGap => typeof value === "object" && value !== null && !Array.isArray(value) && (value as { t?: unknown }).t === "choice";

/** Pfeile des Gliedes an Stelle i (ein Pfeil oder die Liste am Ende) */
export const flowArrowsAt = (link: FlowLink): FlowArrow[] => (Array.isArray(link) ? link : isFlowBox(link) ? [] : [link]);

// ---------------------------------------------------------------------------
// Glieder und Kennungen

export interface FlowElement {
  /** "i" = Glied i der Kette, "i.k" = k-ter Umgebungspfeil des Kästchens i bzw. k-ter Pfeil des letzten Glieds */
  id: string;
  kind: "arrow" | "box" | "env";
  /** Stelle in der Kette */
  pos: number;
  /** was das Diagramm zeigt (Lücken: „?“) – ohne Nummer */
  shown: string;
  /** Beschreibung mit Nummer für Auswahl- und Vorlesetexte: „Pfeil 2: elektrische Energie“ */
  label: string;
}

/** Name einer Auswahl-Lücke oder fester Text; Lücke → „?“ */
function arrowShown(arrow: FlowArrow): string {
  return typeof arrow === "string" ? (isEnergyForm(arrow) ? energyName(arrow) : String(arrow)) : "?";
}

/** Alle Glieder in Lesereihenfolge: Pfeil, Kästchen, seine Umgebungspfeile, nächster Pfeil … */
export function flowElements(node: FlowContent): FlowElement[] {
  const out: FlowElement[] = [];
  let arrows = 0, boxes = 0;
  node.chain.forEach((link, pos) => {
    if (isFlowBox(link)) {
      boxes++;
      const name = typeof link.name === "string" ? link.name : "?";
      out.push({ id: String(pos), kind: "box", pos, shown: name, label: `Kasten ${boxes}: ${name}${link.sub ? " " + link.sub : ""}` });
      const env = link.env;
      if (Array.isArray(env)) env.forEach((form, k) => out.push({ id: `${pos}.${k}`, kind: "env", pos, shown: arrowShown(form), label: `Pfeil an die Umgebung bei Kasten ${boxes}: ${arrowShown(form)}` }));
      return;
    }
    if (Array.isArray(link)) {
      link.forEach((arrow, k) => { arrows++; out.push({ id: `${pos}.${k}`, kind: "arrow", pos, shown: arrowShown(arrow), label: `Pfeil ${arrows}: ${arrowShown(arrow)}` }); });
      return;
    }
    arrows++;
    out.push({ id: String(pos), kind: "arrow", pos, shown: arrowShown(link), label: `Pfeil ${arrows}: ${arrowShown(link)}` });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Lücken

const wrongGaps = new WeakMap<FlowContent, FlowEnvGap>();

/** Fehlersuche als Mehrfachauswahl: die Glieder des Diagramms sind die Optionen, richtig ist genau die Menge der falschen (stabil je Knoten) */
export function flowWrongGap(node: FlowContent): FlowEnvGap | null {
  if (!node.wrong) return null;
  let gap = wrongGaps.get(node);
  if (!gap) {
    const elements = flowElements(node);
    const index = (id: string) => elements.findIndex((element) => element.id === id);
    gap = {
      t: "choice",
      multiple: true,
      options: elements.map((element) => element.label),
      answer: node.wrong.answer.map(index).filter((i) => i >= 0),
      mistakes: (node.wrong.mistakes ?? []).map((m) => ({ ...m, option: index(m.id) })).filter((m) => m.option >= 0),
    } as FlowEnvGap;
    wrongGaps.set(node, gap);
  }
  return gap;
}

/** Lücken in fester Reihenfolge: von links nach rechts (Pfeil, Kästchen-Name, Umgebung, …), zuletzt die Fehlersuche */
export function flowGaps(node: FlowContent): (SelectGap | FlowEnvGap)[] {
  const out: (SelectGap | FlowEnvGap)[] = [];
  for (const link of node.chain) {
    if (isFlowBox(link)) {
      if (isSelectGap(link.name)) out.push(link.name);
      if (isEnvGap(link.env)) out.push(link.env);
    } else for (const arrow of flowArrowsAt(link)) if (isSelectGap(arrow)) out.push(arrow);
  }
  const wrong = flowWrongGap(node);
  if (wrong) out.push(wrong);
  return out;
}

// ---------------------------------------------------------------------------
// Textfassung

/** Wie Lücken im Text erscheinen (dump-tasks: {a|b*}, MCP: {a|b} und Lösungsliste, Vorlesen: Lücke) */
export interface FlowTextFormat {
  select: (gap: SelectGap) => string;
  multi: (gap: FlowEnvGap) => string;
  wrong: (gap: FlowEnvGap) => string;
}

/** Standard: Lösungen in [[…]] */
export const FLOW_PLAIN: FlowTextFormat = {
  select: (gap) => `[[${gap.options[gap.answer] ?? "?"}]]`,
  multi: (gap) => `[[${gap.answer.map((i) => gap.options[i]).join(" + ")}]]`,
  wrong: (gap) => `[[${gap.answer.map((i) => gap.options[i]).join("; ") || "keine"}]]`,
};

/**
 * Textfassung: „chemische Energie → [Batterie (Speicher)] → elektrische Energie → [Glühlampe; an die Umgebung: thermische Energie] →
 * Strahlungsenergie“. Mehrere Ausgänge am Ende: „→ thermische Energie + Strahlungsenergie (gleichzeitig)“. Fehlersuche: Zusatz „Fehlersuche: …“.
 */
export function flowText(node: FlowContent, fmt: FlowTextFormat = FLOW_PLAIN): string {
  const arrow = (a: FlowArrow) => (typeof a === "string" ? arrowShown(a) : fmt.select(a));
  const parts = node.chain.map((link) => {
    if (isFlowBox(link)) {
      const name = typeof link.name === "string" ? link.name : fmt.select(link.name);
      const sub = link.sub ? " " + link.sub : "";
      const store = link.storage && !link.sub ? " (Speicher)" : "";
      const env = link.env === undefined ? "" : isEnvGap(link.env) ? `; an die Umgebung: ${fmt.multi(link.env)}` : link.env.length ? `; an die Umgebung: ${link.env.map(arrowShown).join(", ")}` : "";
      return `[${name}${sub}${store}${env}]`;
    }
    return Array.isArray(link) ? link.map(arrow).join(" + ") + (link.length > 1 ? " (gleichzeitig)" : "") : arrow(link);
  });
  const wrong = flowWrongGap(node);
  return parts.join(" → ") + (wrong ? `\nFehlersuche (falsche Glieder antippen): ${fmt.wrong(wrong)}` : "");
}

// ---------------------------------------------------------------------------
// Formprüfung (Selbsttest, Werkstatt-Prüflauf)

/** Probleme der Form eines Diagramms (leer = in Ordnung) */
export function flowProblems(node: FlowContent): string[] {
  const bad: string[] = [];
  const chain = node.chain;
  if (!Array.isArray(chain) || chain.length < 3) return ["flow: die Kette braucht mindestens Pfeil, Kästchen, Pfeil"];
  if (chain.length % 2 === 0) bad.push("flow: die Kette muss mit einem Pfeil beginnen und enden (ungerade Länge)");

  const energySelect = (where: string, gap: SelectGap) => {
    if (!gap.options.length) bad.push(`${where}: keine Optionen`);
    if (gap.answer < 0 || gap.answer >= gap.options.length) bad.push(`${where}: Antwort außerhalb der Optionen`);
    if (new Set(gap.options).size !== gap.options.length) bad.push(`${where}: doppelte Optionen`);
    for (const option of gap.options) if (!energyOfName(option)) bad.push(`${where}: „${option}“ ist keine Energieart (ausgeschriebener Name wie „elektrische Energie“)`);
    for (const option of gap.options) if (energyOfName(option) && energyName(energyOfName(option)!) !== option) bad.push(`${where}: Schreibweise „${option}“, richtig „${energyName(energyOfName(option)!)}“`);
  };
  const arrowCheck = (where: string, arrow: FlowArrow) => {
    if (typeof arrow === "string") { if (!isEnergyForm(arrow)) bad.push(`${where}: unbekannte Energieart „${arrow}“`); }
    else if (isSelectGap(arrow)) energySelect(where, arrow);
    else bad.push(`${where}: Pfeil muss eine Energieart oder eine Auswahl-Lücke sein`);
  };

  chain.forEach((link, pos) => {
    const where = `flow Glied ${pos}`;
    if (pos % 2 === 0) {
      if (Array.isArray(link)) {
        if (pos !== chain.length - 1) bad.push(`${where}: eine Pfeil-Liste (mehrere Ausgänge) ist nur am Ende erlaubt`);
        if (!link.length) bad.push(`${where}: leere Pfeil-Liste`);
        link.forEach((arrow, k) => arrowCheck(`${where}.${k}`, arrow));
      } else if (isFlowBox(link)) bad.push(`${where}: an gerader Stelle muss ein Pfeil stehen, kein Kästchen`);
      else arrowCheck(where, link);
      return;
    }
    if (!isFlowBox(link)) { bad.push(`${where}: an ungerader Stelle muss ein Kästchen stehen`); return; }
    if (typeof link.name === "string") { if (!link.name.trim()) bad.push(`${where}: leerer Name`); }
    else if (isSelectGap(link.name)) {
      const gap = link.name;
      if (gap.options.length < 2) bad.push(`${where}: Wandler-Auswahl braucht mindestens zwei Optionen`);
      if (gap.answer < 0 || gap.answer >= gap.options.length) bad.push(`${where}: Antwort außerhalb der Optionen`);
      if (new Set(gap.options).size !== gap.options.length) bad.push(`${where}: doppelte Optionen`);
    } else bad.push(`${where}: name muss Text oder eine Auswahl-Lücke sein`);
    const env = link.env;
    if (Array.isArray(env)) {
      if (new Set(env).size !== env.length) bad.push(`${where}: Umgebung mit doppelter Energieart`);
      for (const form of env) if (!isEnergyForm(form)) bad.push(`${where}: Umgebung mit unbekannter Energieart „${form}“`);
    } else if (isEnvGap(env)) {
      if (!env.multiple) bad.push(`${where}: Umgebungs-Auswahl braucht multiple: true`);
      if (new Set(env.options).size !== env.options.length) bad.push(`${where}: Umgebung mit doppelten Optionen`);
      const none = env.options.indexOf(NO_ENERGY);
      if (none < 0) bad.push(`${where}: Umgebungs-Auswahl braucht die Option „${NO_ENERGY}“`);
      for (const option of env.options) if (option !== NO_ENERGY && !energyOfName(option)) bad.push(`${where}: Umgebung: „${option}“ ist keine Energieart`);
      if (!env.answer.length) bad.push(`${where}: Umgebungs-Auswahl ohne Antwort (bei keiner Energie die Option „${NO_ENERGY}“)`);
      if (env.answer.some((i) => i < 0 || i >= env.options.length)) bad.push(`${where}: Umgebungs-Antwort außerhalb der Optionen`);
      if (none >= 0 && env.answer.includes(none) && env.answer.length > 1) bad.push(`${where}: „${NO_ENERGY}“ gehört nicht zusammen mit Energiearten in die Antwort`);
      if (new Set(env.answer).size !== env.answer.length) bad.push(`${where}: doppelte Umgebungs-Antwort`);
    } else if (env !== undefined) bad.push(`${where}: env muss eine Liste von Energiearten oder eine Mehrfachauswahl sein`);
  });

  if (node.wrong) {
    const ids = new Set(flowElements(node).map((element) => element.id));
    if (!node.wrong.answer.length) bad.push("flow.wrong: mindestens ein falsches Glied (answer)");
    for (const id of node.wrong.answer) if (!ids.has(id)) bad.push(`flow.wrong: Glied „${id}“ gibt es nicht`);
    if (new Set(node.wrong.answer).size !== node.wrong.answer.length) bad.push("flow.wrong: doppelte Glieder in answer");
    for (const m of node.wrong.mistakes ?? []) if (!ids.has(m.id)) bad.push(`flow.wrong: Fehlerhinweis zu unbekanntem Glied „${m.id}“`);
    if (flowGaps(node).filter((gap) => gap !== flowWrongGap(node)).length) bad.push("flow.wrong: nicht zusammen mit anderen Lücken im selben Diagramm (erst Fehler finden, dann in einem eigenen Schritt korrigieren)");
  }
  if (node.animate !== undefined && !["always", "solved", "never"].includes(node.animate)) bad.push(`flow.animate: „${String(node.animate)}“ unbekannt`);
  return bad;
}

// ---------------------------------------------------------------------------
// Bau-Helfer für Aufgaben und Beispiele

type NamedMistake = { option: EnergyForm | string; message: string } & MistakeDetail;

/** Index der Option mit diesem Namen oder dieser Energieart-Kennung */
function optionIndex(options: string[], which: EnergyForm | string): number {
  const name = isEnergyForm(which) ? energyName(which) : which;
  const i = options.indexOf(name);
  if (i < 0) throw new Error(`flow: Option „${name}“ steht nicht in ${options.join(", ")}`);
  return i;
}

/** Pfeil-Lücke: Energieart wählen. options = Kennungen (Reihenfolge wie angegeben), answer ∈ options; mistakes: option → Hinweis */
export function energySelect(answer: EnergyForm, options: EnergyForm[], mistakes: NamedMistake[] = []): SelectGap {
  const names = options.map(energyName);
  return { gap: "select", options: names, answer: optionIndex(names, answer), ...(mistakes.length ? { mistakes: mistakes.map(({ option, ...rest }) => ({ ...rest, option: optionIndex(names, option) })) } : {}) };
}

/** Kästchen-Lücke: Wandler wählen (Namen wie im Bildkatalog, z. B. „Glühlampe“) */
export function deviceSelect(answer: string, options: string[], mistakes: NamedMistake[] = []): SelectGap {
  return { gap: "select", options: [...options], answer: optionIndex(options, answer), ...(mistakes.length ? { mistakes: mistakes.map(({ option, ...rest }) => ({ ...rest, option: optionIndex(options, option) })) } : {}) };
}

/** Umgebungs-Lücke: richtige Energiearten (leer = „keine“) aus den angebotenen. mistakes: option = Energieart, die fälschlich mitgewählt (oder, wenn sie richtig ist, vergessen) wird; "keine" für „keine“ gewählt */
export function envChoice(answer: EnergyForm[], options: EnergyForm[], mistakes: NamedMistake[] = [], egal: EnergyForm[] = []): FlowEnvGap {
  const names = [...options.map(energyName), NO_ENERGY];
  const idx = (which: string) => (which === NO_ENERGY ? names.length - 1 : optionIndex(names, which));
  return {
    t: "choice",
    multiple: true,
    options: names,
    answer: answer.length ? answer.map((form) => idx(form)) : [names.length - 1],
    ...(mistakes.length ? { mistakes: mistakes.map(({ option, ...rest }) => ({ ...rest, option: idx(option) })) } : {}),
    // Energiearten, die gewählt oder nicht gewählt werden dürfen (Schall bei Geräten, die man nicht eindeutig hört)
    ...(egal.length ? { egal: egal.map((form) => idx(form)) } : {}),
  } as FlowEnvGap;
}

/** Bequem: Kästchen mit Speicher-Doppelrand */
export const storageBox = (name: string, extra: Partial<FlowBox> = {}): FlowBox => ({ name, storage: true, ...extra });

/** Ist es ein flow-Knoten? */
export const isFlow = (node: Content): node is Extract<Content, { t: "flow" }> => node.t === "flow";

/** Alle Energiearten, die im Diagramm vorkommen (fest oder als richtige Antwort), in Reihenfolge des ersten Auftretens – für Farbe und Tests */
export function flowEnergies(node: FlowContent): EnergyForm[] {
  const found: EnergyForm[] = [];
  const add = (name: string | EnergyForm | undefined) => {
    const form = name === undefined ? null : isEnergyForm(name) ? name : energyOfName(name);
    if (form && !found.includes(form)) found.push(form);
  };
  for (const link of node.chain) {
    if (isFlowBox(link)) {
      if (Array.isArray(link.env)) link.env.forEach(add);
      else if (link.env) link.env.answer.forEach((i) => add(link.env && !Array.isArray(link.env) ? link.env.options[i] : undefined));
    } else for (const arrow of flowArrowsAt(link)) add(typeof arrow === "string" ? arrow : arrow.options[arrow.answer]);
  }
  return found;
}
