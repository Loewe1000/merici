// Übersetzer: Sprach-Aufgabe (aufgaben.ts, Formate S, Z, R, W, C) → Lückenaufgabe des gemeinsamen Formats (packages/luecken).
// Auswahl, Zuordnen (auch Sortierkörbe) und Reihenfolge sind die gemeinsamen Bausteine `choice`, `match` und `sort`; das Wortfeld ist
// ein Baustein der Sprachen (Lücke `wort`, geprüft mit pruefen.ts).
import { LUECKEN_KIND, type LueckenData, type LueckenTask } from "@schule/luecken/src/adapter";
import type { Content, GapInput, Inline, MistakeDetail, Step } from "@schule/luecken/src/content/types";
import type { CheckLog, StepLog } from "@schule/luecken/src/shared/logs";
import type { Task } from "@schule/kern/src/content/exercise";
import type { Anzeige, Aufgabe, AufgabeR, AufgabeS, AufgabeW, AufgabeZ, Eingaben, Einzelaufgabe, Pruefung, SpracheLog } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";
import { pruefeAufgabe } from "./pruefen";
import { fehlerArten } from "./zusammenfassung";

/** Art für den Fingerabdruck (Inhalt der Generator-Form) */
export const SPRACHE_KIND = "sprache";

/** Teilaufgabe, die das Wortfeld stellt (ohne die Texte, die im Schritt stehen) */
export type Feldaufgabe = Omit<AufgabeW, "titel" | "auftrag" | "tipps" | "erklaerung" | "info" | "regel">;
/** Lücke der Sprachen: ein Wort oder eine kurze Form tippen */
export interface WortLuecke { gap: "wort"; aufgabe: Feldaufgabe; /** Schritt einer Kette (0 = erster), für den Fehlercode */ schritt?: number }
/** Eingabe zu einer Wortlücke */
export interface WortEingabe { kind: "wort"; text: string }

declare module "@schule/luecken/src/content/types" {
  interface FachInhalte {
    wortfeld: { t: "wortfeld"; feld: WortLuecke };
  }
  interface FachLuecken { wort: WortLuecke }
  interface FachEingaben { wort: WortEingabe }
}

/** Fehlende Eingabe: kein Versuch */
const OFFEN = new Set(["leer", "keine-auswahl", "unvollstaendig"]);
export const istOffen = (p: Pruefung): boolean => !p.richtig && !!p.fehlercode && OFFEN.has(p.fehlercode);

/** Fehlerart einer Prüfung als Angaben des gemeinsamen Formats */
export function fehlerDetail(a: Pick<Aufgabe, "kompetenz">, p: Pruefung, schritt?: number): Pick<MistakeDetail, "code" | "tag"> {
  const art = fehlerArten(a, schritt === undefined ? p : { ...p, schritt })[0];
  return art ? { code: art.code, tag: art.tag } : {};
}

/** Text mit **fett** als Teile des gemeinsamen Formats */
export function teileVon(text: string): Inline[] {
  const out: Inline[] = [];
  text.split(/(\*\*[^*]+\*\*)/).forEach((t) => {
    if (!t) return;
    if (t.startsWith("**") && t.endsWith("**")) out.push({ bold: t.slice(2, -2) });
    else out.push(t);
  });
  return out;
}

const bild = (anzeige: Anzeige): Content => ({ t: "text", parts: teileVon(anzeige.text) });
const ALLGEMEIN = "Das stimmt noch nicht. Schau noch einmal genau hin.";

function auswahl(a: AufgabeS, schritt?: number): Content {
  return {
    t: "choice",
    options: a.optionen.map((o) => o.text),
    answer: [a.optionen.findIndex((o) => o.id === a.richtig)],
    mistakes: a.optionen.flatMap((o, option) => {
      if (o.id === a.richtig) return [];
      const p = pruefeAufgabe(a, { wahl: o.id });
      return [{ option, message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p, schritt) }];
    }),
  };
}

function zuordnen(a: AufgabeZ): Content {
  const answer = a.links.map((k) => a.rechts.findIndex((r) => r.id === a.loesung[k.id]));
  if (a.koerbe) {
    return {
      t: "match",
      left: a.links.map((k) => k.text),
      right: a.rechts.map((k) => k.text),
      answer,
      layout: "bins",
      mistakes: a.links.flatMap((l, left) => a.rechts.flatMap((r, right) => {
        if (a.loesung[l.id] === r.id) return [];
        const p = pruefeAufgabe(a, { paare: { ...a.loesung, [l.id]: r.id } });
        return [{ left, right, message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p) }];
      })),
    };
  }
  return {
    t: "match",
    left: a.links.map((k) => k.text),
    right: a.rechts.map((k) => k.text),
    answer,
    ...(a.koepfe ? { heads: [...a.koepfe] as [string, string] } : {}),
    mistakes: a.links.flatMap((l, left) => a.rechts.flatMap((r, right) => {
      if (a.loesung[l.id] === r.id) return [];
      const p = pruefeAufgabe(a, { paare: { ...a.loesung, [l.id]: r.id } });
      return [{ left, right, message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p) }];
    })),
  };
}

function reihenfolge(a: AufgabeR, schritt?: number): Content {
  const n = a.teile.length;
  return {
    t: "sort",
    items: [...a.teile],
    answer: [...a.loesung],
    direction: a.richtung,
    // nicht Teil des gemeinsamen Formats: ausgewertet in content/check.ts (Regel des Fachs über den Lücken)
    ...(a.auchRichtig?.length ? { auchRichtig: a.auchRichtig.map((r) => [...r]) } : {}),
    mistakes: (a.falsch ?? []).map((f) => {
      const p = pruefeAufgabe(a, { reihe: [...f.reihe] });
      return { order: [...f.reihe], message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p, schritt) };
    }),
    // Rückmeldung nach dem ersten falschen Platz, wenn keine typische Reihenfolge passt
    placeHints: Array.from({ length: n }, (_, stelle) => {
      const reihe = [...a.loesung];
      const j = stelle < n - 1 ? stelle + 1 : stelle - 1;
      [reihe[stelle], reihe[j]] = [reihe[j], reihe[stelle]];
      // ohne `falsch`: die gezielte Meldung gehört nur zu genau ihrer Reihenfolge (mistakes), nicht zu jeder mit demselben ersten Fehler
      const p = pruefeAufgabe({ ...a, falsch: undefined, auchRichtig: undefined }, { reihe });
      return { message: (p.richtig ? ALLGEMEIN : p.hinweis) ?? ALLGEMEIN, ...(p.richtig ? {} : fehlerDetail(a, { ...p, fehlercode: "reihenfolge-falsch" }, schritt)) };
    }),
  };
}

/** nur, was Darstellung und Prüfung brauchen (die Texte stehen im Schritt) */
function wortfeld(a: AufgabeW, schritt?: number): Content {
  const { titel: _t, auftrag: _a, tipps: _ti, erklaerung: _e, info: _i, regel: _r, ...rest } = a as AufgabeW & { info?: unknown; regel?: unknown };
  return { t: "wortfeld", feld: { gap: "wort", aufgabe: rest as Feldaufgabe, ...(schritt === undefined ? {} : { schritt }) } };
}

function felder(a: Einzelaufgabe, schritt?: number): Content[] {
  switch (a.format) {
    case "S": return [...(a.reiz ? [bild(a.reiz)] : []), auswahl(a, schritt)];
    case "Z": return [...(a.reiz ? [bild(a.reiz)] : []), zuordnen(a)];
    case "R": return [...(a.reiz ? [bild(a.reiz)] : []), reihenfolge(a, schritt)];
    case "W": return [...(a.reiz ? [bild(a.reiz)] : []), wortfeld(a, schritt)];
  }
}

const tipps = (t: readonly string[]) => ({ hint: t[0] ?? "", ...(t.length > 1 ? { hintMore: t.slice(1) } : {}) });

/** Die Aufgabe im gemeinsamen Format */
export function alsLuecken(a: Aufgabe): LueckenData<Content, Step> {
  const intro: Content[] = [
    ...(a.info ? [{ t: "info" as const, title: a.info.titel, text: [...a.info.absaetze] }] : []),
    ...(a.regel ? [{ t: "rule" as const, title: a.regel.titel, steps: [...a.regel.schritte] }] : []),
  ];
  if (a.format !== "C") {
    return { ...(intro.length ? { intro } : {}), steps: [{ instruction: a.auftrag, content: felder(a), ...tipps(a.tipps), explanation: a.erklaerung }] };
  }
  intro.push({ t: "text", parts: [a.auftrag] });
  if (a.reiz) intro.push(bild(a.reiz));
  return {
    intro,
    steps: a.schritte.map((_, i): Step => {
      const s = schrittAlsAufgabe(a, i);
      return {
        instruction: `**${s.titel}.** ${s.auftrag}`,
        // ab Schritt 2 steht der Satz der Kette noch einmal beim Schritt: die Einleitung ist dann weggescrollt oder eingeklappt
        content: [...(i > 0 && a.reiz ? [bild(a.reiz)] : []), ...felder(s, i)],
        ...tipps(s.tipps),
        explanation: s.erklaerung,
        ...(i === a.schritte.length - 1 ? { worked: [{ text: s.erklaerung }, { title: "Das Ganze", text: a.erklaerung }] } : {}),
      };
    }),
  };
}

// ---------------------------------------------------------------- Eingaben, Protokolle und Entwürfe

/** Teilaufgaben in der Reihenfolge der Schritte */
export const teile = (a: Aufgabe): Einzelaufgabe[] => (a.format === "C" ? a.schritte.map((_, i) => schrittAlsAufgabe(a, i)) : [a]);
const eingabeJeTeil = (a: Aufgabe, e: Eingaben | undefined, i: number): Eingaben | undefined => (a.format === "C" ? e?.schritte?.[i] : e);

/** Eingabe in der Form der Generatoren → Eingabe der Lücke */
export function alsEingabe(a: Einzelaufgabe, e: Eingaben | undefined): GapInput {
  switch (a.format) {
    case "S": { const i = a.optionen.findIndex((o) => o.id === e?.wahl); return { kind: "choice", indices: i < 0 ? [] : [i] }; }
    case "Z": return { kind: "match", pairs: a.links.map((k) => { const i = a.rechts.findIndex((r) => r.id === e?.paare?.[k.id]); return i < 0 ? null : i; }) };
    case "R": return { kind: "sort", order: [...(e?.reihe ?? [])] };
    case "W": return { kind: "wort", text: e?.text ?? "" };
  }
}

/** … und zurück */
export function ausEingabe(a: Einzelaufgabe, input: GapInput | undefined): Eingaben {
  if (!input) return {};
  if (a.format === "S") { const o = input.kind === "choice" ? a.optionen[input.indices[0] ?? -1] : undefined; return o ? { wahl: o.id } : {}; }
  if (a.format === "Z") {
    if (input.kind !== "match") return {};
    const paare: Record<string, string> = {};
    input.pairs.forEach((r, l) => { if (r !== null && a.links[l] && a.rechts[r]) paare[a.links[l].id] = a.rechts[r].id; });
    return Object.keys(paare).length ? { paare } : {};
  }
  if (a.format === "R") {
    return input.kind === "sort" && input.order.length ? { reihe: [...input.order] } : {};
  }
  return input.kind === "wort" ? { text: input.text } : {};
}

const pruefung = (a: Einzelaufgabe, e: Eingaben | undefined, schritt?: number): CheckLog => {
  const p = pruefeAufgabe(a, e ?? {});
  return { inputs: [alsEingabe(a, e)], status: [p.richtig ? "ok" : istOffen(p) ? "empty" : "error"], at: "", codes: [p.richtig ? null : (fehlerDetail(a, p, schritt).code ?? null)] };
};

/** Protokoll einer Aufgabe, wie es beim Üben entsteht (Demo-Daten, Tests): je Schritt die Eingaben der Versuche der Reihe nach */
export function protokollAus(a: Aufgabe, versuche: readonly (readonly Eingaben[])[], at = ""): { steps: StepLog[] } {
  return {
    steps: teile(a).map((teil, i): StepLog => {
      const checks = (versuche[i] ?? []).map((e) => ({ ...pruefung(teil, e, a.format === "C" ? i : undefined), at }));
      return { checks, hintOpened: false, solutionShown: checks.filter((c) => c.status[0] === "error").length >= 2 };
    }),
  };
}

/** Früheres Kurzprotokoll → Protokoll je Schritt (nur für Aufgaben, die in der Generator-Form gespeichert wurden) */
export function alsProtokoll(a: Aufgabe, log: unknown): { steps: StepLog[] } | undefined {
  const l = log as Partial<SpracheLog> | null | undefined;
  if (!l || typeof l !== "object") return undefined;
  if (Array.isArray((l as { steps?: unknown }).steps)) return l as unknown as { steps: StepLog[] };
  const liste = teile(a);
  const erreicht = a.format === "C" ? (l.antwort?.schritte?.length ?? 0) : 1;
  return {
    steps: liste.map((teil, i): StepLog => {
      const e = eingabeJeTeil(a, l.antwort, i);
      const letzter = i === Math.max(0, erreicht - 1);
      const tippstufe = letzter ? (Math.min(3, Math.max(0, l.tipps ?? 0)) as 0 | 1 | 2 | 3) : 0;
      return {
        checks: i < erreicht && e ? [pruefung(teil, e, a.format === "C" ? i : undefined)] : [],
        hintOpened: tippstufe > 0,
        solutionShown: l.ergebnis === "failed" && letzter,
        ...(tippstufe ? { hintLevel: tippstufe } : {}),
      };
    }),
  };
}

/** Zustand der Lücken-Ansicht, ohne die Oberfläche einzubinden */
interface Zustand { stepIdx: number; runs: unknown[]; hintLevel: 0 | 1 | 2 | 3 }

/** Entwurf einer pausierten Runde in der Generator-Form → Zustand der gemeinsamen Ansicht */
export function alsEntwurf(a: Aufgabe, draft: unknown): Zustand | undefined {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return undefined;
  const d = draft as { antwort?: Eingaben; schritte?: Eingaben[]; schritt?: number; versuche?: number | number[]; tipps?: number };
  const liste = teile(a);
  const stepIdx = Math.min(liste.length - 1, Math.max(0, d.schritt ?? 0));
  const eingaben: Eingaben | undefined = a.format === "C" ? { schritte: d.schritte ?? [] } : d.antwort;
  const fehler = (i: number) => (Array.isArray(d.versuche) ? (d.versuche[i] ?? 0) : i === 0 ? (d.versuche ?? 0) : 0);
  const runs = liste.slice(0, stepIdx + 1).map((teil, i) => {
    const fertig = i < stepIdx;
    const errors = Math.max(0, fertig ? fehler(i) - 1 : fehler(i));
    const e = eingabeJeTeil(a, eingaben, i) ?? {};
    return { inputs: [alsEingabe(teil, e)], marks: [fertig ? "ok" : null], errors, mode: fertig ? "done" : "edit", result: fertig ? (errors > 0 ? "second" : "first") : null, feedback: null, showWay: false };
  });
  return { stepIdx, runs, hintLevel: Math.min(3, Math.max(0, d.tipps ?? 0)) as 0 | 1 | 2 | 3 };
}

/** Protokoll je Schritt → Kurzform für die Textfassung (letzte Eingabe je Schritt, Ergebnis, höchste Tippstufe) */
export function alsSpracheLog(a: Aufgabe, log: unknown): Partial<SpracheLog> | undefined {
  const l = log as (Partial<SpracheLog> & { steps?: StepLog[] }) | null | undefined;
  if (!l || typeof l !== "object") return undefined;
  if (!Array.isArray(l.steps)) return l;
  const liste = teile(a);
  const je = liste.map((teil, i) => ausEingabe(teil, l.steps![i]?.checks.at(-1)?.inputs[0]));
  const fehlversuche = l.steps.map((s) => s.checks.filter((c) => c.status.includes("error")).length);
  return {
    v: 1,
    ergebnis: l.steps.some((s) => s.solutionShown) ? "failed" : fehlversuche.some((n) => n > 0) ? "second" : "first",
    versuche: l.steps.reduce((n, s) => n + s.checks.length, 0),
    tipps: Math.max(0, ...l.steps.map((s) => s.hintLevel ?? (s.hintOpened ? 1 : 0))),
    antwort: a.format === "C" ? { schritte: je } : je[0],
  };
}

/** Aufgabe in der Generator-Form gespeichert (kommt in dieser App nicht vor, bleibt für den gemeinsamen Ablauf) */
export const istFruehere = (task: Pick<Task, "kind" | "data">): boolean => task.kind === SPRACHE_KIND && !!task.data && typeof task.data === "object" && "format" in (task.data as object);

/** Gespeicherte Aufgabe der Generator-Form in der gemeinsamen Form; andere unverändert */
export function gemeinsameForm(task: Task): Task {
  if (!istFruehere(task)) return task;
  return { ...task, kind: LUECKEN_KIND, data: alsLuecken(task.data as Aufgabe) } satisfies LueckenTask<Content, Step>;
}
