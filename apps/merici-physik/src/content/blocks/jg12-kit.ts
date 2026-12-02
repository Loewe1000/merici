// Gemeinsame Bausteine der Generatoren für Jahrgang 12 (Kapitel Elektrisches Feld, Magnetisches Feld, Induktion; Katalog
// docs/physik/plan/KATALOG-JG12-13.md). Keine eigenen Lückenarten: alles entsteht aus vorhandenen Formaten (ggfra, messreihe,
// steigung-flaeche, diagramm-umwandeln, feldlinien, dreifinger, herleitung, bahnkurve …) und den Lückenarten choice, match, sort,
// select, number, groesse, umstellen, table.
//   block(id, stufe1, stufe2, stufe3)   BlockDef aus drei Erzeugern
//   gg(…)                               Rechenschema ggfra für Formeln ohne Naturkonstanten
//   rechnen(…)                          eigenes Rechenschema für Formeln mit Naturkonstanten (Zehnerpotenzen, gesetzt als Zahl mal 10 hoch n)
//   frage(…)  /  fragen(…)              Auswahlfragen (eine richtige Antwort, Ablenker mit Rückmeldung)
//   herleitungStufen(…)                 Herleitung in Stufen (ordnen, Begründungen, Lücken)
import { parseUnit } from "@schule/luecken/src/content/si";
import type { BlockDef, Content, Level, Rng, Step } from "../types";
import { shuffled } from "./util-common";
import { einheitTex, gleichungMath, symbolLatex, symbolMath } from "../physik/formelLatex";
import { ggfra, type GgfraGroesse } from "../physik/ggfra";
import { evalAnswer } from "../physik/umstellen";
import { type Aufgabe, type Falsch, intro, ordnen, step, wahl, zuordnen } from "../physik/formatkit";

export type { Aufgabe, Falsch };
/** Ergebnis eines Erzeugers: Aufgabe und (für die Varianz-Messung) der Kontext */
export type Roh = Aufgabe & { context?: string };
export type Gen = (rng: Rng) => Roh;

/** Entwicklungslauf (Selbsttest, Dump, Vite-Dev): Hinweise für Autor:innen, im Betrieb still */
const ENTWICKLUNG = Boolean(
  (import.meta as { env?: { DEV?: boolean } }).env?.DEV
  ?? (typeof process !== "undefined" && process.env["NODE_ENV"] !== "production"),
);

/** Bereits gemeldete Fragen ohne Grund (je Frage einmal) */
const ohneGrundGemeldet = new Set<string>();
let ohneGrundAusgabeGeplant = false;

/** Sammelt im Entwicklungslauf falsche Optionen ohne Grund (Leitlinie 23: Pflicht ist { text, grund }).
 *  Ausgegeben wird eine Sammelzeile beim Beenden, nicht eine Zeile je Frage: sonst gehen die übrigen Prüfergebnisse unter. */
function meldeOhneGrund(frageText: string, falsche: readonly Falsch[]): void {
  if (!ENTWICKLUNG) return;
  const ohneGrund = falsche.filter((x) => typeof x === "string" || !x.grund.trim());
  if (!ohneGrund.length || ohneGrundGemeldet.has(frageText)) return;
  ohneGrundGemeldet.add(frageText);
  if (ohneGrundAusgabeGeplant) return;
  ohneGrundAusgabeGeplant = true;
  if (typeof process !== "undefined" && process.once) {
    process.once("exit", () => {
      const liste = [...ohneGrundGemeldet];
      if (!liste.length) return;
      const beispiele = liste.slice(0, 3).map((t) => `„${t.slice(0, 80)}“`).join(", ");
      console.warn(`fragen: ${liste.length} Frage(n) mit falschen Optionen ohne Grund (Leitlinie 23). Beispiele: ${beispiele}${liste.length > 3 ? ", …" : ""}`);
    });
  }
}

/** Bereits gemeldete Fragen, die auf eine andere Frage verweisen (je Frage einmal) */
const bezugGemeldet = new Set<string>();
const BEZUG = /(letzte[nr]?|vorige[nr]?|vorherige[nr]?|frühere[nr]?) Frage|Frage davor/i;

/** Meldet im Entwicklungslauf Fragen, die auf eine andere Frage verweisen (Leitlinie 22: jede Frage nennt ihre Situation) */
function meldeFragebezug(frageText: string): void {
  if (!ENTWICKLUNG || bezugGemeldet.has(frageText) || !BEZUG.test(frageText)) return;
  bezugGemeldet.add(frageText);
  console.warn(`fragen: Frage verweist auf eine andere Frage („${frageText}“). Jede Frage soll ihre Situation selbst nennen.`);
}

// ---------------------------------------------------------------------------
// Zufall

export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!;
export const between = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
/** n verschiedene Elemente */
export const pickN = <T,>(rng: Rng, items: readonly T[], n: number): T[] => shuffled(rng, items).slice(0, n);
export { shuffled };

/** Die ersten Zufallszahlen aufeinanderfolgender Startwerte hängen zusammen: einige verwerfen (wie energie-zufall.ts) */
const WARM = 13;

export function block(id: string, g1: Gen, g2: Gen, g3: Gen, tools?: BlockDef["tools"]): BlockDef {
  const gens = [g1, g2, g3];
  return {
    id, levels: [1, 2, 3], ...(tools ? { tools } : {}),
    generate: (level, rng) => {
      for (let i = 0; i < WARM; i++) rng();
      const roh = gens[level - 1]!(rng);
      return { intro: roh.intro, steps: roh.steps, ...(roh.context ? { context: roh.context } : {}) };
    },
  };
}

// ---------------------------------------------------------------------------
// Zahlen und Größen, gesetzt

/** Zahl als LaTeX: 3,2 · 10^{-19} bei sehr kleinen oder großen Werten, sonst mit Dezimalkomma */
export function sci(n: number, stellen = 3): string {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e-3 && abs < 1e6) {
    const r = Number(abs.toPrecision(stellen));
    return sign + String(r).replace(".", "{,}");
  }
  const e = Math.floor(Math.log10(abs));
  const m = Number((abs / 10 ** e).toPrecision(stellen));
  const mt = String(m).replace(".", "{,}");
  return `${sign}${mt}\\cdot 10^{${e}}`;
}
/** Größe mit Einheit: $U = 2{,}5\,\mathsf{kV}$ */
export function sg(n: number, unit: string, symbol?: string, stellen = 3): string {
  return `$${symbol ? `${symbolLatex(symbol)} = ` : ""}${sci(n, stellen)}\\,${einheitTex(unit)}$`;
}
/** Zahl für ein Zahlenfeld: sauber gerundet */
export const rund = (n: number, stellen = 3) => Number(n.toPrecision(stellen));
/** Wert in Grundeinheiten */
export function inSI(wert: number, einheit: string): number {
  const u = parseUnit(einheit);
  if (!u) throw new Error(`Einheit „${einheit}“ unbekannt`);
  return wert * u.f;
}
/** Wert aus der Einheit `von` in die Einheit `nach` */
export function umrechnen(wert: number, von: string, nach: string): number {
  const a = parseUnit(von), b = parseUnit(nach);
  if (!a || !b) throw new Error(`Einheit „${von}“ oder „${nach}“ unbekannt`);
  return (wert * a.f) / b.f;
}

// ---------------------------------------------------------------------------
// Formeln

export interface Rel {
  /** Anzeige: „E = F : q“, Klammern um Zähler und Nenner bei Produkten: „F = (k · Q_1 · Q_2) / (r^2)“ */
  gl: string;
  links: string;
  /** rechte Seite in Tastatur-Schreibweise */
  rechts: string;
  sym: string[];
  /** rechte Seite, nach jedem anderen Zeichen aufgelöst */
  loes: Record<string, string>;
  /** falsche Formeln für die Auswahl (mit Grund) */
  falsch: (string | { gleichung: string; grund: string })[];
}

/** Namen der Größen (für das Rechenschema) */
export const NAME: Record<string, string> = {
  Q: "Ladung", q: "Ladung", I: "Stromstärke", t: "Zeit", E: "elektrische Feldstärke", F: "Kraft", U: "Spannung", W: "Energie", d: "Plattenabstand",
  C: "Kapazität", A: "Fläche", B: "magnetische Flussdichte", l: "Länge", v: "Geschwindigkeit", m: "Masse", r: "Radius", N: "Windungszahl",
  L: "Induktivität", R: "Widerstand", U_ind: "Induktionsspannung", U_H: "Hallspannung", b: "Breite", ΔΦ: "Flussänderung", Δt: "Zeitspanne",
  ΔI: "Stromänderung", Φ: "magnetischer Fluss", ε_0: "elektrische Feldkonstante", μ_0: "magnetische Feldkonstante", k: "Coulomb-Konstante",
  Q_1: "Ladung 1", Q_2: "Ladung 2", n: "Windungsdichte", ε_r: "Dielektrizitätszahl", μ_r: "Permeabilitätszahl", U_B: "Beschleunigungsspannung",
  e: "Elementarladung", E_kin: "Bewegungsenergie", T: "Periodendauer", f: "Frequenz", ω: "Kreisfrequenz", U_eff: "Effektivwert der Spannung", U_0: "Scheitelwert der Spannung",
  P: "Leistung", W_el: "Energie des elektrischen Feldes", W_mag: "Energie des Magnetfeldes", s: "Abstand", c: "Geschwindigkeit",
};

export const R: Record<string, Rel> = {
  QIT: {
    gl: "Q = I · t", links: "Q", rechts: "I*t", sym: ["Q", "I", "t"], loes: { I: "Q/t", t: "Q/I" },
    falsch: [{ gleichung: "Q = I : t", grund: "Die Ladung ist Stromstärke mal Zeit. Teilst du dann oder nimmst du mal?" }, { gleichung: "I = Q · t", grund: "Die Stromstärke ist Ladung je Zeit. Was bedeutet „je“ für die Rechnung?" }, { gleichung: "t = Q · I", grund: "Ladung durch Stromstärke gibt die Zeit, nicht Ladung mal Stromstärke." }],
  },
  EFQ: {
    gl: "E = F : q", links: "E", rechts: "F/q", sym: ["E", "F", "q"], loes: { F: "E*q", q: "F/E" },
    falsch: [{ gleichung: "E = F · q", grund: "Die Feldstärke ist Kraft je Ladung, also Kraft geteilt durch Ladung." }, { gleichung: "E = q : F", grund: "Zähler und Nenner sind vertauscht: Die Kraft steht oben." }, { gleichung: "F = E : q", grund: "Die Feldstärke ist Kraft je Ladung. Musst du zum Umstellen nach $F$ teilen oder malnehmen?" }],
  },
  UWQ: {
    gl: "U = W : q", links: "U", rechts: "W/q", sym: ["U", "W", "q"], loes: { W: "U*q", q: "W/U" },
    falsch: [{ gleichung: "U = W · q", grund: "Die Spannung ist Energie je Ladung, also Energie geteilt durch Ladung." }, { gleichung: "U = q : W", grund: "Zähler und Nenner sind vertauscht: Die Energie steht oben." }, { gleichung: "W = U : q", grund: "Die Spannung ist Energie je Ladung. Musst du zum Umstellen nach $W$ teilen oder malnehmen?" }],
  },
  EUD: {
    gl: "E = U : d", links: "E", rechts: "U/d", sym: ["E", "U", "d"], loes: { U: "E*d", d: "U/E" },
    falsch: [{ gleichung: "E = U · d", grund: "Im Plattenkondensator wird die Spannung durch den Abstand geteilt." }, { gleichung: "E = d : U", grund: "Zähler und Nenner sind vertauscht: Die Spannung steht oben." }, { gleichung: "U = E : d", grund: "Im Plattenkondensator gilt $E = \\frac{U}{d}$. Musst du zum Umstellen nach $U$ teilen oder malnehmen?" }],
  },
  CQU: {
    gl: "C = Q : U", links: "C", rechts: "Q/U", sym: ["C", "Q", "U"], loes: { Q: "C*U", U: "Q/C" },
    falsch: [{ gleichung: "C = Q · U", grund: "Die Kapazität ist Ladung je Spannung, also Ladung geteilt durch Spannung." }, { gleichung: "C = U : Q", grund: "Zähler und Nenner sind vertauscht: Die Ladung steht oben." }, { gleichung: "Q = C : U", grund: "Die Kapazität ist Ladung je Spannung. Musst du zum Umstellen nach $Q$ teilen oder malnehmen?" }],
  },
  WCU: {
    gl: "W = ½ · C · U²", links: "W", rechts: "C*U^2/2", sym: ["W", "C", "U"], loes: { C: "2*W/U^2", U: "sqrt(2*W/C)" },
    falsch: [{ gleichung: "W = C · U", grund: "Das wäre die Ladung $Q = C \\cdot U$. Die Energie hat den Faktor ½ und die Spannung im Quadrat." }, { gleichung: "W = ½ · C · U", grund: "Die Spannung steht im Quadrat." }, { gleichung: "W = C · U²", grund: "Der Faktor ½ fehlt." }],
  },
  WQU: {
    gl: "W = ½ · Q · U", links: "W", rechts: "Q*U/2", sym: ["W", "Q", "U"], loes: { Q: "2*W/U", U: "2*W/Q" },
    falsch: [{ gleichung: "W = Q · U", grund: "Der Faktor ½ fehlt: Die Spannung wächst beim Laden von 0 bis $U$, im Mittel ist sie nur halb so groß." }, { gleichung: "W = ½ · Q : U", grund: "Energie ist Ladung mal Spannung, nicht Ladung durch Spannung." }, { gleichung: "W = ½ · C : U", grund: "Diese Form der Energie enthält die Ladung, nicht die Kapazität. Welche Größe gehört statt $C$ hinein?" }],
  },
  FBIL: {
    gl: "F = B · I · l", links: "F", rechts: "B*I*l", sym: ["F", "B", "I", "l"], loes: { B: "F/(I*l)", I: "F/(B*l)", l: "F/(B*I)" },
    falsch: [{ gleichung: "F = B · I : l", grund: "Die Kraft wächst mit der Länge des Leiters im Feld, sie wird nicht durch sie geteilt." }, { gleichung: "F = B : (I · l)", grund: "Für die Kraft gilt $F = B \\cdot I \\cdot l$. Durch welche Größen musst du teilen, damit $B$ allein steht?" }, { gleichung: "F = I · l : B", grund: "Die Flussdichte gehört in den Zähler. Wird die Kraft größer oder kleiner, wenn das Feld stärker ist?" }],
  },
  UIND: {
    gl: "U_ind = N · ΔΦ : Δt", links: "U_ind", rechts: "N*ΔΦ/Δt", sym: ["U_ind", "N", "ΔΦ", "Δt"], loes: { N: "U_ind*Δt/ΔΦ", ΔΦ: "U_ind*Δt/N", Δt: "N*ΔΦ/U_ind" },
    falsch: [{ gleichung: "U_ind = N · ΔΦ · Δt", grund: "Die Spannung hängt von der Änderungsrate des Flusses ab: Fluss durch Zeit, nicht Fluss mal Zeit." }, { gleichung: "U_ind = ΔΦ : Δt", grund: "Die Windungszahl $N$ fehlt: Jede Windung liefert ihren Beitrag." }, { gleichung: "U_ind = N · Δt : ΔΦ", grund: "Zähler und Nenner sind vertauscht: Die Flussänderung steht oben." }],
  },
  LIND: {
    gl: "U_ind = L · ΔI : Δt", links: "U_ind", rechts: "L*ΔI/Δt", sym: ["U_ind", "L", "ΔI", "Δt"], loes: { L: "U_ind*Δt/ΔI", ΔI: "U_ind*Δt/L", Δt: "L*ΔI/U_ind" },
    falsch: [{ gleichung: "U_ind = L · ΔI · Δt", grund: "Es kommt auf die Änderungsrate der Stromstärke an: Stromänderung durch Zeit." }, { gleichung: "U_ind = ΔI : Δt", grund: "Die Induktivität $L$ fehlt." }, { gleichung: "U_ind = L · Δt : ΔI", grund: "Zähler und Nenner sind vertauscht: Die Stromänderung steht oben." }],
  },
  WLI: {
    gl: "W = ½ · L · I²", links: "W", rechts: "L*I^2/2", sym: ["W", "L", "I"], loes: { L: "2*W/I^2", I: "sqrt(2*W/L)" },
    falsch: [{ gleichung: "W = L · I", grund: "Die Stromstärke steht im Quadrat, und der Faktor ½ fehlt." }, { gleichung: "W = ½ · L · I", grund: "Die Stromstärke steht im Quadrat." }, { gleichung: "W = L · I²", grund: "Der Faktor ½ fehlt." }],
  },
  HALL: {
    gl: "U_H = B · v · b", links: "U_H", rechts: "B*v*b", sym: ["U_H", "B", "v", "b"], loes: { B: "U_H/(v*b)", v: "U_H/(B*b)", b: "U_H/(B*v)" },
    falsch: [{ gleichung: "U_H = B · v : b", grund: "Je breiter der Leiter, desto größer die Hallspannung: $b$ steht im Zähler." }, { gleichung: "U_H = B : (v · b)", grund: "Die Hallspannung wächst mit $v$ und $b$, sie fällt nicht." }, { gleichung: "U_H = v · b : B", grund: "Die Flussdichte steht im Zähler. Wird die Hall-Spannung größer oder kleiner, wenn das Feld stärker ist?" }],
  },
  VEB: {
    gl: "v = E : B", links: "v", rechts: "E/B", sym: ["v", "E", "B"], loes: { E: "v*B", B: "E/v" },
    falsch: [{ gleichung: "v = E · B", grund: "Im Wien-Filter heben sich $q \\cdot E$ und $q \\cdot v \\cdot B$ auf. Setze beide gleich: Musst du teilen oder malnehmen?" }, { gleichung: "v = B : E", grund: "Zähler und Nenner sind vertauscht: Die elektrische Feldstärke steht oben." }, { gleichung: "E = v : B", grund: "Im Wien-Filter ist $v = \\frac{E}{B}$. Musst du zum Umstellen nach $E$ teilen oder malnehmen?" }],
  },
};

// ---------------------------------------------------------------------------
// Rechenschema mit ggfra (Formeln ohne Naturkonstanten)

export type Wert = [number, string];

export interface GgOpt {
  rel: Rel;
  ziel: string;
  /** Wert und Einheit je Größe außer der gesuchten */
  vals: Record<string, Wert>;
  aufgabe: string;
  stufe: Level;
  einheit: string;
  units?: string[];
  antwort: string;
  /** eigene Namen statt der Standardnamen */
  namen?: Record<string, string>;
  stellen?: number;
  falsche?: Rel["falsch"];
  falscheEinheit?: string;
  /** Einsetzen und Ausrechnen in einem Schritt (Standard: ab Stufe 2, siehe physik/ggfra.ts) */
  zusammen?: boolean;
  /** Antwortsatz-Schritt mit vier Sätzen (Standard: nur Stufe 1) */
  antwortsatz?: boolean;
  /** automatischer Umrechnungsschritt, wenn die Einheiten nicht passen (Standard: an) */
  umrechnen?: boolean;
  /** typische Umstellfehler als Terme in Tastatur-Schreibweise; erscheinen an der Term-Lücke */
  termFehler?: { term: string; message: string }[];
  /** Tipp des Rechenschritts, überschreibt den abgeleiteten Tipp */
  tipp?: string;
  context?: string;
}

export function gg(rng: Rng, o: GgOpt): Roh {
  const namen = { ...NAME, ...(o.namen ?? {}) };
  const gegeben: GgfraGroesse[] = o.rel.sym.filter((s) => s !== o.ziel && o.vals[s]).map((s) => ({ symbol: s, name: namen[s] ?? s, wert: o.vals[s]![0], einheit: o.vals[s]![1] }));
  const braucht = o.ziel !== o.rel.links;
  const umgestellt = braucht ? o.rel.loes[o.ziel] : undefined;
  if (braucht && !umgestellt) throw new Error(`gg: keine Umstellung nach ${o.ziel} für ${o.rel.gl}`);
  const a = ggfra({
    aufgabe: o.aufgabe, stufe: o.stufe, gegeben,
    gesucht: { symbol: o.ziel, name: namen[o.ziel] ?? o.ziel, einheit: o.einheit, units: o.units, stellen: o.stellen },
    formel: { gleichung: o.rel.gl, links: o.rel.links, rechts: o.rel.rechts, symbols: o.rel.sym, ...(umgestellt ? { umgestellt } : {}), falsche: o.falsche ?? o.rel.falsch },
    antwort: o.antwort, ...(o.falscheEinheit ? { falscheEinheit: o.falscheEinheit } : {}),
    ...(o.zusammen !== undefined ? { zusammen: o.zusammen } : {}),
    ...(o.antwortsatz !== undefined ? { antwortsatz: o.antwortsatz } : {}),
    ...(o.umrechnen !== undefined ? { umrechnen: o.umrechnen } : {}),
    ...(o.termFehler ? { termFehler: o.termFehler } : {}),
    ...(o.tipp ? { tipp: o.tipp } : {}),
  }, rng);
  return { intro: a.intro, steps: a.steps, ...(o.context ? { context: o.context } : {}) };
}
// ---------------------------------------------------------------------------
// Eigenes Rechenschema (mit Naturkonstanten)

export interface RechnenOpt {
  stufe: Level;
  /** Situation und Frage; gegebene Werte mit sg(…) gesetzt */
  aufgabe: string;
  rel: Rel;
  ziel: string;
  /** Werte aller Zeichen der Formel außer dem gesuchten (auch Naturkonstanten): Zahl und Einheit */
  vals: Record<string, Wert>;
  einheit: string;
  units: string[];
  relTol?: number;
  /** Hinweis für das Ergebnis */
  hint?: string;
  /** Lösungsweg für das Ergebnis (Zeilen mit $…$) */
  erklaerung?: string;
  /** Zwischenschritte vor dem Rechnen (Einheiten umrechnen u. a.) */
  vor?: Step[];
  /** zusätzliche falsche Formeln */
  falsche?: Rel["falsch"];
  /** Stufe 1 und 2 nennen die Formel in der Aufgabe (Standard ja) */
  formelNennen?: boolean;
  /**
   * Schalter aus GgOpt, hier nur der einheitlichen Schnittstelle wegen: rechnen hat keinen Term-, Antwortsatz- oder
   * Umrechnungsschritt (die Aufrufer geben schon SI-Werte), deshalb ohne Wirkung. `tipp` überschreibt den Tipp.
   */
  zusammen?: boolean;
  antwortsatz?: boolean;
  umrechnen?: boolean;
  termFehler?: { term: string; message: string }[];
  tipp?: string;
  context?: string;
}

export function rechnen(rng: Rng, o: RechnenOpt): Roh {
  const { rel, ziel } = o;
  const si: Record<string, number> = {};
  for (const s of rel.sym) if (s !== ziel) {
    const v = o.vals[s];
    if (!v) throw new Error(`rechnen: Wert für ${s} fehlt`);
    si[s] = inSI(v[0], v[1]);
  }
  const braucht = ziel !== rel.links;
  const antwort = braucht ? rel.loes[ziel]! : rel.rechts;
  const zielU = parseUnit(o.einheit);
  if (!zielU) throw new Error(`rechnen: Einheit ${o.einheit} unbekannt`);
  const wert = rund(evalAnswer({ answer: antwort, symbols: rel.sym }, si) / zielU.f, 4);
  if (!Number.isFinite(wert) || wert === 0) throw new Error("rechnen: Ergebnis nicht berechenbar");
  const steps: Step[] = [...(o.vor ?? [])];
  const formelZeigen = (o.formelNennen ?? true) && o.stufe <= 2;
  const einleitung = o.aufgabe + (formelZeigen ? ` Es gilt ${gleichungMath(rel.gl, rel.sym)}.` : "");
  if (o.stufe === 3) steps.push(formelSchritt(rng, rel, o.falsche));
  if (braucht) {
    steps.push(step(`Stelle ${gleichungMath(rel.gl, rel.sym)} nach ${symbolMath(ziel)} um.`,
      [{ t: "umstellen", draw: { gap: "umstellen", formel: rel.gl, ziel, answer: antwort, symbols: rel.sym } }],
      `Auf der rechten Seite soll nur noch das stehen, was du kennst. ${symbolMath(ziel)} muss allein auf einer Seite stehen.`,
      `Umgestellt nach ${symbolMath(ziel)}:\n${gleichungMath(`${ziel} = ${antwort}`, rel.sym)}`));
  }
  steps.push(step(`Rechne aus. Gib ${symbolMath(ziel)} mit Einheit an.`,
    [{ t: "groesse", draw: { gap: "groesse", answer: wert, unit: o.einheit, unitMode: "any", relTolerance: o.relTol ?? 0.02, label: `${symbolMath(ziel).slice(0, -1)} =$`, units: o.units } }],
    o.tipp ?? o.hint ?? "Rechne alle Größen zuerst in Grundeinheiten um. Setze dann in die Formel ein.",
    o.erklaerung ?? `Das Ergebnis ist ${sg(wert, o.einheit, ziel, 3)}.`));
  return { intro: intro(einleitung), steps, ...(o.context ? { context: o.context } : {}) };
}

/** Schritt „Welche Formel?“ */
export function formelSchritt(rng: Rng, rel: Rel, extra: Rel["falsch"] = []): Step {
  const alle = [{ gleichung: rel.gl, grund: "" }, ...[...rel.falsch, ...extra].map((f) => (typeof f === "string" ? { gleichung: f, grund: "" } : f))];
  const m = shuffled(rng, alle.slice(0, 1).concat(shuffled(rng, alle.slice(1)).slice(0, 3)));
  return step("Welche Formel verbindet die gegebenen Größen mit der gesuchten Größe?",
    [{ t: "choice", options: m.map((f) => gleichungMath(f.gleichung, rel.sym)), answer: [m.findIndex((f) => f.gleichung === rel.gl)], mistakes: m.flatMap((f, option) => (f.grund ? [{ option, message: f.grund }] : [])) }],
    "Welche Größen kennst du, welche suchst du? Die Formel muss genau diese Größen enthalten.",
    `Die Formel ${gleichungMath(rel.gl, rel.sym)} enthält die gegebenen Größen und die gesuchte Größe.`);
}

/** Zwischenschritt: Werte in die Grundeinheit umrechnen (mehrere Größen in einem Schritt) */
export function umrechnenSchritt(items: { symbol: string; wert: number; von: string; nach: string }[]): Step {
  return step(`Rechne ${items.length > 1 ? "die Größen" : "die Größe"} in Grundeinheiten um.`,
    items.map((it): Content => {
      const ziel = rund(umrechnen(it.wert, it.von, it.nach), 6);
      return { t: "groesse", draw: { gap: "groesse", answer: ziel, unit: it.nach, unitMode: "exact", relTolerance: 0.005, label: `${sg(it.wert, it.von, it.symbol).slice(0, -1)} =$`, units: [it.nach, it.von] } };
    }),
    "Eine Einheit mit Vorsatz steht für eine Zehnerpotenz. Wie viele Einheiten mit Vorsatz gehen auf eine Grundeinheit?",
    items.map((it) => `${sg(it.wert, it.von, it.symbol)} sind ${sg(rund(umrechnen(it.wert, it.von, it.nach), 6), it.nach, it.symbol)}.`).join(" "));
}

// ---------------------------------------------------------------------------
// Fragen mit Auswahl

export interface Frage {
  /** Aufgabenstellung (ein Satz; Formeln als $…$) */
  f: string;
  /** Situation vor den Schritten (optional) */
  situation?: string;
  /** Bild unter der Situation (Feldlinien, Diagramm) */
  bild?: Content[];
  r: string;
  w: Falsch[];
  h: string;
  e: string;
  context?: string;
}

export function frageSchritt(rng: Rng, q: Pick<Frage, "f" | "r" | "w" | "h" | "e"> & Partial<Pick<Frage, "situation" | "bild">>): Step {
  meldeOhneGrund(q.f, q.w);
  meldeFragebezug(q.f);
  return step(q.situation ? `${q.situation} ${q.f}` : q.f, [...(q.bild ?? []), wahl(rng, q.r, q.w)], q.h, q.e);
}

/** mehrere Fragen aus der Liste (je ein Schritt); Situation und Bild gehören zum Schritt der Frage */
export function fragen(rng: Rng, pool: readonly Frage[], anzahl = 3): Roh {
  const gewaehlt = pickN(rng, pool, Math.min(anzahl, pool.length));
  return { intro: [], steps: gewaehlt.map((q) => frageSchritt(rng, q)), ...(gewaehlt[0]?.context ? { context: gewaehlt[0].context } : {}) };
}

/** Mehrfachauswahl-Schritt: richtige und falsche Aussagen (gemischt) */
export function mehrfach(rng: Rng, instruction: string, richtig: string[], falsch: Falsch[], hint: string, erklaerung: string): Step {
  meldeOhneGrund(instruction, falsch);
  const alle = shuffled(rng, [...richtig.map((text) => ({ text, grund: "", ok: true })), ...falsch.map((f) => (typeof f === "string" ? { text: f, grund: "", ok: false } : { text: f.text, grund: f.grund, ok: false }))]);
  const mistakes = alle.flatMap((a, option) => (a.grund ? [{ option, message: a.grund }] : []));
  return step(instruction, [{ t: "choice", options: alle.map((a) => a.text), answer: alle.flatMap((a, i) => (a.ok ? [i] : [])), multiple: true, ...(mistakes.length ? { mistakes } : {}) }], hint, erklaerung);
}

/** Zuordnung als Schritt */
export function zuordnenSchritt(rng: Rng, instruction: string, paare: { links: string; rechts: string }[], extra: string[], hint: string, erklaerung: string): Step {
  return step(instruction, [zuordnen(rng, paare, extra)], hint, erklaerung);
}

// ---------------------------------------------------------------------------
// Herleitung in Stufen

export interface Herleitung {
  aufgabe: string;
  zeilen: { tex: string; grund: string }[];
  /**
   * gleichrangige Zeilen (Indizes in `zeilen`), deren Reihenfolge untereinander egal ist, z. B. [[2, 3]].
   * Die Zeilen müssen in der Zielreihenfolge nebeneinander liegen; sonst wirft der Erzeuger.
   */
  gleichrangig?: number[][];
  /** Lückenschritte für Stufe 3: Frage, richtige Zeile, falsche Zeilen */
  luecken: { f: string; r: string; w: Falsch[]; h: string; e: string }[];
  /**
   * Stufe 3 ordnet nicht mehr die ganze Herleitung. Ist das Ordnen für den Aufbau nötig, nennt dieses Feld die Indizes
   * von 2 bis 3 Zeilen, die vor den Lücken sortiert werden.
   */
  kurzOrdnen?: number[];
  context?: string;
}

/** Stufe 1: Zeilen ordnen · Stufe 2: Begründungen zuordnen · Stufe 3: Lücken beantworten (höchstens kurzes Ordnen von 2 bis 3 Zeilen) */
export function herleitungStufen(rng: Rng, h: Herleitung, stufe: Level): Roh {
  /** Sortierschritt über die Zeilen `indizes` (in Zielreihenfolge); gleichrangige Gruppen werden auf diese Auswahl abgebildet */
  const sortStep = (indizes: number[]): Step => {
    const items = indizes.map((i) => {
      const zeile = h.zeilen[i];
      if (!zeile) throw new Error(`herleitungStufen: Zeile ${i} gibt es nicht`);
      return zeile.tex;
    });
    const stelle = new Map(indizes.map((zeile, platz) => [zeile, platz]));
    const groups = (h.gleichrangig ?? [])
      .map((gruppe) => gruppe.map((zeile) => stelle.get(zeile)).filter((platz): platz is number => platz !== undefined))
      .filter((gruppe) => gruppe.length >= 2);
    for (const gruppe of groups) {
      const sortiert = [...gruppe].sort((a, b) => a - b);
      if (sortiert.some((platz, k) => platz !== sortiert[0]! + k))
        throw new Error("herleitungStufen: gleichrangige Zeilen müssen in der Zielreihenfolge nebeneinander liegen");
    }
    const mischen = () => ordnen(rng, items, "von der ersten Zeile bis zum Ergebnis", groups.length ? groups : undefined);
    let sortierung = mischen();
    // die Karten dürfen nicht schon in der richtigen Reihenfolge liegen
    for (let i = 0; i < 20 && sortierung.answer.every((a, k) => a === k); i++) sortierung = mischen();
    return step("Bringe die Zeilen der Herleitung in die richtige Reihenfolge.",
      [sortierung],
      "Jede Zeile folgt aus der davor. Beginne mit dem, was gegeben ist, und höre bei dem auf, was gesucht ist.",
      items.join("\n"));
  };
  const ordnenS = sortStep(h.zeilen.map((_, i) => i));
  const grundS = step("Welche Begründung gehört zu welcher Zeile?",
    [zuordnen(rng, h.zeilen.map((z) => ({ links: z.tex, rechts: z.grund })))],
    "Frage bei jeder Zeile: Was wurde hier mit der Zeile davor gemacht?",
    h.zeilen.map((z) => `${z.tex}: ${z.grund}`).join("\n"));
  const kurz = (): Step[] => {
    if (!h.kurzOrdnen) return [];
    if (h.kurzOrdnen.length < 2 || h.kurzOrdnen.length > 3) throw new Error("herleitungStufen: kurzOrdnen nennt 2 bis 3 Zeilen");
    return [sortStep(h.kurzOrdnen)];
  };
  const steps = stufe === 1 ? [ordnenS] : stufe === 2 ? [grundS] : [...kurz(), ...h.luecken.map((l) => frageSchritt(rng, l))];
  return { intro: intro(h.aufgabe), steps, ...(h.context ? { context: h.context } : {}) };
}
