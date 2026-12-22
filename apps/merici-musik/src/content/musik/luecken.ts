// Übersetzer: Musik-Aufgabe (aufgaben.ts, Formate S, N, K, Z, C) → Lückenaufgabe des gemeinsamen Formats (packages/luecken).
// Die Generatoren und Fingerabdrücke bleiben, wie sie sind: Hier wird nur die Form gewechselt. Auswahl und Zuordnen sind die
// gemeinsamen Bausteine `choice` und `match`; Noten setzen, Tasten tippen, Halbtonschritte und Vorzeichen sind Bausteine der Musik
// (Lücke `musik`, geprüft mit pruefen.ts). Dazu die Umwandlung früherer Aufgaben, Protokolle und Entwürfe (kind „musik“).
import { LUECKEN_KIND, type LueckenData, type LueckenTask } from "@schule/luecken/src/adapter";
import type { Content, GapInput, MistakeDetail, Step } from "@schule/luecken/src/content/types";
import type { CheckLog, StepLog } from "@schule/luecken/src/shared/logs";
import type { Task } from "@schule/kern/src/content/exercise";
import type { Anzeige, Aufgabe, AufgabeAlle, AufgabeH, AufgabeK, AufgabeN, AufgabeS, AufgabeV, AufgabeZ, Eingaben, MusikLog, Pruefung } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";
import { pruefeAufgabe } from "./pruefen";
import { fehlerArten } from "./zusammenfassung";

/** Art der Aufgaben vor der Umstellung auf das gemeinsame Format: nur noch in gespeicherten Aufgaben und in den Fingerabdrücken */
export const MUSIK_KIND = "musik";

/** Teilaufgabe, die ein Baustein der Musik stellt */
export type Feldaufgabe = AufgabeN | AufgabeK | AufgabeH | AufgabeV;
/** Lücke der Musik: Note setzen (N), Taste oder Tastenfolge tippen (K), Halbtonschritte markieren (H), Vorzeichen setzen (V) */
export interface MusikLuecke { gap: "musik"; aufgabe: Feldaufgabe; /** Schritt einer Kette (0 = erster), für den Fehlercode */ schritt?: number }
/** Eingabe zu einer Lücke der Musik; je Format ist nur das passende Feld gefüllt */
export interface MusikEingabe { kind: "musik"; e: Eingaben }

declare module "@schule/luecken/src/content/types" {
  interface FachInhalte {
    /** Noten, Rhythmus, Klaviatur, Fachwort: reine Anzeige */
    musikbild: { t: "musikbild"; bild: Anzeige; /** kleine Fassung (Antwortkarten) */ klein?: boolean };
    musikfeld: { t: "musikfeld"; feld: MusikLuecke };
  }
  interface FachLuecken { musik: MusikLuecke }
  interface FachEingaben { musik: MusikEingabe }
}

/** Fehlende Eingabe: kein Versuch */
const OFFEN = new Set(["leer", "keine-auswahl", "unvollstaendig"]);
export const istOffen = (p: Pruefung): boolean => !p.richtig && !!p.fehlercode && OFFEN.has(p.fehlercode);

/** Fehlerart einer Prüfung als Angaben des gemeinsamen Formats (gleiche Codes und Stichwörter wie früher) */
export function fehlerDetail(a: Pick<Aufgabe, "kompetenz">, p: Pruefung, schritt?: number): Pick<MistakeDetail, "code" | "tag"> {
  const art = fehlerArten(a, schritt === undefined ? p : { ...p, schritt })[0];
  return art ? { code: art.code, tag: art.tag } : {};
}

const bild = (anzeige: Anzeige, klein = false): Content => ({ t: "musikbild", bild: anzeige, ...(klein ? { klein } : {}) });
const ALLGEMEIN = "Das stimmt noch nicht. Schau noch einmal genau hin.";

function auswahl(a: AufgabeS, schritt?: number): Content {
  const mitBild = a.optionen.some((o) => o.anzeige);
  return {
    t: "choice",
    options: a.optionen.map((o) => o.text),
    answer: [a.optionen.findIndex((o) => o.id === a.richtig)],
    // der Name einer Bildkarte (für die Vorlesehilfe) verriete oft die Lösung
    ...(mitBild ? { cards: a.optionen.map((o) => (o.anzeige ? bild(o.anzeige, true) : { t: "text", parts: [o.text] })), cardNames: false } : {}),
    mistakes: a.optionen.flatMap((o, option) => {
      if (o.id === a.richtig) return [];
      const p = pruefeAufgabe(a, { wahl: o.id });
      return [{ option, message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p, schritt) }];
    }),
  };
}

/** Steht auf beiden Seiten nur Text, genügen schlichte Textkärtchen; sonst Karten (zweispaltig, passt auf einen iPad-Bildschirm). */
const nurText = (karten: AufgabeZ["links"]) => karten.every((k) => k.anzeige.art === "text" && !k.anzeige.stil && k.anzeige.text === k.text);

function zuordnen(a: AufgabeZ): Content {
  return {
    t: "match",
    left: a.links.map((k) => k.text),
    right: a.rechts.map((k) => k.text),
    answer: a.links.map((k) => a.rechts.findIndex((r) => r.id === a.loesung[k.id])),
    ...(nurText(a.links) && nurText(a.rechts) ? {} : {
      leftCards: a.links.map((k) => bild(k.anzeige, true)),
      rightCards: a.rechts.map((k) => bild(k.anzeige, true)),
    }),
    cardNames: false,
    ...(a.koepfe ? { heads: [...a.koepfe] as [string, string] } : {}),
    // je Fehlpaarung die gezielte Rückmeldung; gezeigt wird die der ersten falschen Zeile
    mistakes: a.links.flatMap((l, left) => a.rechts.flatMap((r, right) => {
      if (a.loesung[l.id] === r.id) return [];
      const p = pruefeAufgabe(a, { paare: { ...a.loesung, [l.id]: r.id } });
      return [{ left, right, message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p) }];
    })),
  };
}

/** nur, was Darstellung und Prüfung brauchen (die Texte stehen im Schritt) */
function feld(a: Feldaufgabe, schritt?: number): Content {
  const { titel: _t, auftrag: _a, tipps: _ti, erklaerung: _e, info: _i, regel: _r, ...rest } = a;
  return { t: "musikfeld", feld: { gap: "musik", aufgabe: rest as unknown as Feldaufgabe, ...(schritt === undefined ? {} : { schritt }) } };
}

function felder(a: Exclude<AufgabeAlle, { format: "C" }>, schritt?: number): Content[] {
  switch (a.format) {
    case "S": return [...(a.reiz ? [bild(a.reiz)] : []), auswahl(a, schritt)];
    case "Z": return [zuordnen(a)];
    // Klaviatur zu den Vorzeichen: zeigt mit, was die Noten gerade meinen (gehört darum zum Feld)
    case "V": case "N": return [feld(a, schritt)];
    case "K": case "H": return [...(a.reiz ? [bild(a.reiz)] : []), feld(a, schritt)];
  }
}

const tipps = (t: readonly string[]) => ({ hint: t[0] ?? "", ...(t.length > 1 ? { hintMore: t.slice(1) } : {}) });

/** Die Aufgabe im gemeinsamen Format */
export function alsLuecken(a: Aufgabe): LueckenData<Content, Step> {
  const intro: Content[] = [
    ...(a.info ? [{ t: "info" as const, title: a.info.titel, text: [...a.info.absaetze], ...(a.info.anzeige ? { show: [bild(a.info.anzeige)] } : {}) }] : []),
    ...(a.regel ? [{ t: "rule" as const, title: a.regel.titel, steps: [...a.regel.schritte] }] : []),
  ];
  if (a.format !== "C") {
    return { ...(intro.length ? { intro } : {}), steps: [{ instruction: a.auftrag, content: felder(a), ...tipps(a.tipps), explanation: a.erklaerung }] };
  }
  const bilder = !a.loesungsbild ? [] : ((Array.isArray(a.loesungsbild) ? a.loesungsbild : [a.loesungsbild]) as Anzeige[]);
  intro.push({ t: "text", parts: [a.auftrag] });
  if (a.reiz) intro.push(bild(a.reiz));
  return {
    intro,
    steps: a.schritte.map((_, i): Step => {
      const s = schrittAlsAufgabe(a, i);
      return {
        instruction: `**${s.titel}.** ${s.auftrag}`,
        content: felder(s, i),
        ...tipps(s.tipps),
        explanation: s.erklaerung,
        // der letzte Schritt schließt mit dem Weg der ganzen Aufgabe
        ...(i === a.schritte.length - 1 ? { worked: [{ text: s.erklaerung }, { title: "Das Ganze", text: a.erklaerung, ...(bilder.length ? { show: bilder.map((b) => bild(b)) } : {}) }] } : {}),
      };
    }),
  };
}

// ---------------------------------------------------------------- frühere Aufgaben, Protokolle und Entwürfe

/** Teilaufgaben in der Reihenfolge der Schritte */
export const teile = (a: Aufgabe): Exclude<AufgabeAlle, { format: "C" }>[] => (a.format === "C" ? a.schritte.map((_, i) => schrittAlsAufgabe(a, i)) : [a]);
const eingabeJeTeil = (a: Aufgabe, e: Eingaben | undefined, i: number): Eingaben | undefined => (a.format === "C" ? e?.schritte?.[i] : e);

/** Eingabe des Kindes in der früheren Form → Eingabe der Lücke */
export function alsEingabe(a: Exclude<AufgabeAlle, { format: "C" }>, e: Eingaben | undefined): GapInput {
  switch (a.format) {
    case "S": { const i = a.optionen.findIndex((o) => o.id === e?.wahl); return { kind: "choice", indices: i < 0 ? [] : [i] }; }
    case "Z": return { kind: "match", pairs: a.links.map((k) => { const i = a.rechts.findIndex((r) => r.id === e?.paare?.[k.id]); return i < 0 ? null : i; }) };
    default: return { kind: "musik", e: e ?? {} };
  }
}

/** … und zurück */
export function ausEingabe(a: Exclude<AufgabeAlle, { format: "C" }>, input: GapInput | undefined): Eingaben {
  if (!input) return {};
  if (a.format === "S") { const o = input.kind === "choice" ? a.optionen[input.indices[0] ?? -1] : undefined; return o ? { wahl: o.id } : {}; }
  if (a.format === "Z") {
    if (input.kind !== "match") return {};
    const paare: Record<string, string> = {};
    input.pairs.forEach((r, l) => { if (r !== null && a.links[l] && a.rechts[r]) paare[a.links[l].id] = a.rechts[r].id; });
    return Object.keys(paare).length ? { paare } : {};
  }
  return input.kind === "musik" ? input.e : {};
}

const pruefung = (a: Exclude<AufgabeAlle, { format: "C" }>, e: Eingaben | undefined, schritt?: number): CheckLog => {
  const p = pruefeAufgabe(a, e ?? {});
  return { inputs: [alsEingabe(a, e)], status: [p.richtig ? "ok" : istOffen(p) ? "empty" : "error"], at: "", codes: [p.richtig ? null : (fehlerDetail(a, p, schritt).code ?? null)] };
};

/** Früheres Protokoll → Protokoll je Schritt. Gespeichert war nur die letzte Eingabe, frühere Versuche fehlen darum. */
export function alsProtokoll(a: Aufgabe, log: unknown): { steps: StepLog[] } | undefined {
  const l = log as Partial<MusikLog> | null | undefined;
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

/** Protokoll einer Aufgabe, wie es beim Üben entsteht (Demo-Daten, Tests): je Schritt die Eingaben der Versuche der Reihe nach */
export function protokollAus(a: Aufgabe, versuche: readonly (readonly Eingaben[])[], at = ""): { steps: StepLog[] } {
  return {
    steps: teile(a).map((teil, i): StepLog => {
      const checks = (versuche[i] ?? []).map((e) => ({ ...pruefung(teil, e, a.format === "C" ? i : undefined), at }));
      return { checks, hintOpened: false, solutionShown: checks.filter((c) => c.status[0] === "error").length >= 2 };
    }),
  };
}

/** Zustand der Lücken-Ansicht (LueckenViewState in packages/luecken/src/ui/snapshotCompat.ts), ohne die Oberfläche einzubinden */
interface Zustand { stepIdx: number; runs: unknown[]; hintLevel: 0 | 1 | 2 | 3 }

/** Früherer Entwurf einer pausierten Runde ({ antwort | schritte, versuche, tipps }) → Zustand der gemeinsamen Ansicht */
export function alsEntwurf(a: Aufgabe, draft: unknown): Zustand | undefined {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return undefined;
  const d = draft as { antwort?: Eingaben; schritte?: Eingaben[]; schritt?: number; versuche?: number | number[]; tipps?: number };
  const liste = teile(a);
  const stepIdx = Math.min(liste.length - 1, Math.max(0, d.schritt ?? 0));
  const eingaben: Eingaben | undefined = a.format === "C" ? { schritte: d.schritte ?? [] } : d.antwort;
  const fehler = (i: number) => (Array.isArray(d.versuche) ? (d.versuche[i] ?? 0) : i === 0 ? (d.versuche ?? 0) : 0);
  const runs = liste.slice(0, stepIdx + 1).map((teil, i) => {
    const fertig = i < stepIdx;
    // im laufenden Schritt zählt jede Prüfung als Fehlversuch, in fertigen war die letzte richtig
    const errors = Math.max(0, fertig ? fehler(i) - 1 : fehler(i));
    const e = eingabeJeTeil(a, eingaben, i) ?? {};
    const eingabe = teil.format === "V" && !e.zeichen ? { zeichen: teil.toene.map(() => 0) } : e;
    return { inputs: [alsEingabe(teil, eingabe)], marks: [fertig ? "ok" : null], errors, mode: fertig ? "done" : "edit", result: fertig ? (errors > 0 ? "second" : "first") : null, feedback: null, showWay: false };
  });
  return { stepIdx, runs, hintLevel: Math.min(3, Math.max(0, d.tipps ?? 0)) as 0 | 1 | 2 | 3 };
}

/** Protokoll je Schritt → Kurzform für die Textfassung (letzte Eingabe je Schritt, Ergebnis, höchste Tippstufe) */
export function alsMusikLog(a: Aufgabe, log: unknown): Partial<MusikLog> | undefined {
  const l = log as (Partial<MusikLog> & { steps?: StepLog[] }) | null | undefined;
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

export const istFruehere = (task: Pick<Task, "kind" | "data">): boolean => task.kind === MUSIK_KIND && !!task.data && typeof task.data === "object" && "format" in (task.data as object);

/** Gespeicherte Aufgabe der früheren Art in der gemeinsamen Form (Fingerabdruck, Seed und Titel bleiben); andere unverändert */
export function gemeinsameForm(task: Task): Task {
  if (!istFruehere(task)) return task;
  return { ...task, kind: LUECKEN_KIND, data: alsLuecken(task.data as Aufgabe) } satisfies LueckenTask<Content, Step>;
}
