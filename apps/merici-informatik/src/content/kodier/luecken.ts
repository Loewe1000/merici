// Übersetzer: Kodier-Aufgabe (aufgaben.ts, Formate Z, E, T, F, S, R, B, P, O, K) → Lückenaufgabe des gemeinsamen Formats
// (packages/luecken). Die Generatoren und Fingerabdrücke bleiben, wie sie sind: Hier wird nur die Form gewechselt. Auswahl, Zuordnen
// und Reihenfolge sind die gemeinsamen Bausteine `choice`, `match` und `sort`; Geräte, Tabellen, Rechenwege, Lückentexte und
// Programme sind Bausteine der Informatik (Lücke `kodier`, geprüft mit diagnose.ts). Dazu die Umwandlung früherer Aufgaben,
// Protokolle und Entwürfe (kind „kodier“).
import { LUECKEN_KIND, type LueckenData, type LueckenTask } from "@schule/luecken/src/adapter";
import type { Content, GapInput, MistakeDetail, Step } from "@schule/luecken/src/content/types";
import type { CheckLog, StepLog } from "@schule/luecken/src/shared/logs";
import type { Task } from "@schule/kern/src/content/exercise";
import type { Anzeige, Aufgabe, AufgabeB, AufgabeE, AufgabeF, AufgabeK, AufgabeO, AufgabeP, AufgabeR, AufgabeS, AufgabeT, AufgabeZ, Karte, Pruefung, TafelArt } from "./aufgaben";
import { alsAnzeigeListe } from "./anzeigen";
import { pruefeAufgabe } from "./diagnose";
import { istMehrzeichen } from "./mehrzeichen";
import { eingabeZellen, pruefeE } from "./pruefen";
import { liesCodebuch } from "./unbekannteHilfen";
import { anzeigeText, fehlerArt, type Eingaben, type KodierLog } from "./zusammenfassung";

/** Art der Aufgaben vor der Umstellung auf das gemeinsame Format: nur noch in gespeicherten Aufgaben und in den Fingerabdrücken */
export const KODIER_KIND = "kodier";

/** Aufgabe, die ein Baustein der Informatik stellt */
export type Feldaufgabe = AufgabeE | AufgabeT | AufgabeF | AufgabeR | AufgabeB | AufgabeP | AufgabeK;
/** Lücke der Informatik: Gerät einstellen (E), Antwort tippen (T), Fehler antippen (F), Rechenweg (R), Lückentext (B), Programm (P), Tabelle (K) */
export interface KodierLuecke { gap: "kodier"; aufgabe: Feldaufgabe }
/** Eingabe zu einer Lücke der Informatik; je Format sind nur die passenden Felder gefüllt */
export interface KodierEingabe { kind: "kodier"; e: Eingaben }

declare module "@schule/luecken/src/content/types" {
  interface FachInhalte {
    /** Code, Tabelle, Graph, Programm, Farbe …: reine Anzeige */
    kodierbild: { t: "kodierbild"; bild: Anzeige; /** kleine Fassung (Antwortkarten) */ klein?: boolean };
    /** Was gegeben ist, über der Antwort. id: Übung (einzelne Übungen zeigen Stützen erst mit einem Tipp) */
    kodierbuehne: { t: "kodierbuehne"; id: string; bilder: Anzeige[] };
    /** Zum Nachsehen: Tafel, eigene Zeichentafel der Aufgabe, Codebuch oder Hilfetext */
    kodierhilfe: { t: "kodierhilfe"; tafel?: TafelArt; offen?: boolean; tabelle?: { anzeige: Anzeige; text: string }[]; text?: string };
    kodierfeld: { t: "kodierfeld"; feld: KodierLuecke };
    /** Lösungsweg als Bild (Stellentafel, Division, markierte Folge …) */
    kodierweg: { t: "kodierweg"; aufgabe: Aufgabe };
  }
  interface FachLuecken { kodier: KodierLuecke }
  interface FachEingaben { kodier: KodierEingabe }
}

/** Fehlende Eingabe oder ein Programm, das gar nicht läuft: kein Versuch */
const OFFEN = new Set(["leer", "keine-auswahl", "unvollstaendig", "zeilen-offen"]);
export const istOffen = (p: Pruefung): boolean => !p.richtig && (!!p.laeuftNicht || (!!p.fehlercode && OFFEN.has(p.fehlercode)));

/** Fehlerart einer Prüfung als Angaben des gemeinsamen Formats (gleiche Codes und Stichwörter wie früher) */
export function fehlerDetail(a: Pick<Aufgabe, "kompetenz">, p: Pruefung): Pick<MistakeDetail, "code" | "tag"> {
  const art = fehlerArt(a, p);
  return art ? { code: art.code, tag: art.tag } : {};
}

// ---------------------------------------------------------------- Eingaben der Bausteine: Start, was fehlt, Prüfung

/** Startstellung eines Geräts, solange das Kind nichts verändert hat */
export function startEingabe(a: AufgabeE): Eingaben {
  if (istMehrzeichen(a)) return {};
  switch (a.geraet) {
    case "lampen": return { lampen: [...(a.start ?? [0, 0, 0])] };
    case "farbe": return { farbe: [...(a.start ?? [0, 0, 0])].slice(0, 3) };
    case "morse": return { morse: "" };
    case "raster": return { pixel: [...(a.rasterStart ?? new Array<number>(a.raster?.pixel.length ?? 0).fill(0))] };
    case "braille": return { punkte: [0, 0, 0, 0, 0, 0] };
    case "winker": return { paar: [0, 0] };
    default: return { bits: [...(a.start ?? [])] };
  }
}

/** Leere Eingabe. Zeigt ein Gerät schon am Anfang das Ziel (Zahl 0, schwarz), ist diese Stellung bereits eine Antwort. */
export function leereEingabeVon(a: Feldaufgabe): Eingaben {
  if (a.format === "P") return { programm: a.starter };
  if (a.format !== "E" || istMehrzeichen(a) || a.geraet === "morse") return {};
  const start = startEingabe(a);
  const wert = start.lampen ?? start.farbe ?? start.pixel ?? start.punkte ?? start.paar ?? start.bits;
  return pruefeE(a, wert, a.zahlAbfrage ? String(a.ziel) : undefined).richtig ? start : {};
}

/** Was das Kind bei „Fehler finden“ antippt, je nach Art der Folge */
function stelleFuer(a: AufgabeF): string {
  if (a.art !== "sequenz") return "die Stelle an, die du für falsch hältst: eine Zeile oder das Ergebnis.";
  if (a.id === "hx3-rechenfehler") return "den Schritt an, den du für falsch hältst.";
  if (a.id === "bi4-liste-fehler") return "das Muster an, das du für falsch hältst.";
  const was = ({ "bildzeile-falsch": "die Zeile", "codebuch-falsch": "den Buchstaben", "morsezeichen-falsch": "die Gruppe" } as Record<string, string>)[a.fehlerCode] ?? "das Zeichen";
  return `${was} an, ${was.split(" ")[0]} du für falsch hältst.`;
}

function fehltE(a: AufgabeE, e: Eingaben): string | null {
  if (istMehrzeichen(a)) {
    const offen = !e.folge ? 0 : (e.gesetzt?.findIndex((x) => !x) ?? -1);
    if (offen < 0) return null;
    return a.zielZellen ? `Stelle noch die ${offen + 1}. Zelle ein, dann prüfe.` : a.zielCodes ? `Tippe noch das ${offen + 1}. Zeichen, dann prüfe.` : `Stelle noch das ${offen + 1}. Zeichen ein, dann prüfe.`;
  }
  switch (a.geraet) {
    case "lampen": return e.lampen ? null : "Schalte die Scheinwerfer, dann prüfe.";
    case "farbe": return e.farbe ? null : "Stelle die Farbe ein, dann prüfe.";
    case "morse": return e.morse?.trim() ? null : "Tippe die Morsezeichen, dann prüfe.";
    case "raster": return e.pixel ? null : "Male das Bild, dann prüfe.";
    case "braille": return e.punkte ? null : "Stelle die Punkte ein, dann prüfe.";
    case "winker": return e.paar ? null : "Stelle die Arme ein, dann prüfe.";
    default: return !e.bits ? "Stelle die Schalter ein, dann prüfe." : a.zahlAbfrage && !e.schalterZahl?.trim() ? "Trage auch die Dezimalzahl ein, dann prüfe." : null;
  }
}

/** Satz, was noch fehlt, bevor geprüft werden kann (null = vollständig) */
export function wasFehlt(a: Feldaufgabe, e: Eingaben): string | null {
  switch (a.format) {
    case "E": return fehltE(a, e);
    case "T":
      if (a.eingabe.art === "rgb") { const t = (e.text ?? "").split(","); return t.length === 3 && t.every((x) => x.trim()) ? null : "Fülle alle drei Felder, dann prüfe."; }
      return e.text?.trim() ? null : "Tippe deine Antwort, dann prüfe.";
    case "F": return e.zeile === undefined ? `Tippe ${stelleFuer(a)}` : null;
    case "R":
      if (a.art === "stellen") {
        const anzahl = a.basis === 16 ? (a.modus === "lesen" ? 4 : 2) : (a.stellen ?? 8);
        if (!Array.from({ length: anzahl }, (_, i) => e.stellenWerte?.[i]?.trim()).every(Boolean)) return "Fülle alle Zeilen, dann prüfe.";
        return a.summe && !e.stellenSumme?.trim() ? "Trage auch die Summe ein, dann prüfe." : null;
      }
      if (a.art === "farben") {
        if (!e.farbRechen || e.farbRechen.length < 3 || !e.farbRechen.every((r) => r?.zeilenFertig)) return "Rechne alle drei Farbkanäle bis zum Quotienten 0.";
        return e.farbErgebnis ? null : "Schreibe den Hex-Code, dann prüfe.";
      }
      return !e.rechen?.zeilenFertig ? "Rechne die Zeilen, bis der Quotient 0 ist." : e.rechen.ergebnis ? null : "Schreibe das Ergebnis, dann prüfe.";
    case "B": return a.loesung.every((_, i) => !!e.luecken?.[i]) ? null : "Fülle alle Lücken, dann prüfe.";
    case "K": return eingabeZellen(a).every((z) => !!e.zellen?.[z.schluessel]?.trim()) ? null : "Fülle alle weißen Zellen aus, dann prüfe.";
    case "P": return !e.programm?.trim() || e.programm.trim() === a.starter.trim() ? "Schreibe zuerst dein Programm, dann prüfe." : null;
  }
}

/** Urteil über eine Eingabe: erst, ob etwas fehlt, dann die Prüfung mit den Rückmeldungen des Themas */
export function pruefeFeld(a: Feldaufgabe, e: Eingaben): Pruefung {
  const fehlt = wasFehlt(a, e);
  return fehlt ? { richtig: false, fehlercode: "unvollstaendig", hinweis: fehlt } : pruefeAufgabe(a, e);
}

/** Urteil für jedes Format (bei Auswahl, Zuordnen und Reihenfolge meldet die Prüfung selbst, was fehlt) */
export const pruefeEingabe = (a: Aufgabe, e: Eingaben): Pruefung => (a.format === "S" || a.format === "Z" || a.format === "O" ? pruefeAufgabe(a, e) : pruefeFeld(a, e));

// ---------------------------------------------------------------- Aufgabe → gemeinsames Format

const bild = (anzeige: Anzeige, klein = false): Content => ({ t: "kodierbild", bild: anzeige, ...(klein ? { klein } : {}) });
const ALLGEMEIN = "Das stimmt noch nicht. Schau noch einmal genau hin.";
/** Zahl der richtigen Paare vor dem Hinweis: überflüssig, die falschen Zeilen sind markiert */
const ohneAnzahl = (satz: string) => satz.replace(/^\d+ von \d+ Zuordnungen stimmen\. /, "");

/** schlichter Text, der ohne Bild auskommt (ein Codebuch, eine Bilddatei und mehrzeilige Texte zeichnet die Anzeige selbst) */
const schlicht = (a: Anzeige): boolean => a.art === "text" && !/\n/.test(a.text) && !liesCodebuch(a.text);
const kartenName = (k: Pick<Karte, "anzeige">): string => anzeigeText(k.anzeige);

/** Rückmeldungen zur Mehrfachauswahl: erst Gewähltes, das nicht dazugehört (gezielte zuerst), dann Vergessenes */
function mehrfachFehler(a: AufgabeS, richtige: readonly string[]) {
  const falsche = a.optionen.map((o, option) => ({ o, option })).filter(({ o }) => !richtige.includes(o.id));
  const zuViel = [...falsche.filter(({ o }) => o.hinweis), ...falsche.filter(({ o }) => !o.hinweis)].map(({ o, option }) => ({ option, p: pruefeAufgabe(a, { wahlen: [...richtige, o.id] }) }));
  const fehlt = richtige.map((id) => ({ option: a.optionen.findIndex((o) => o.id === id), p: pruefeAufgabe(a, { wahlen: richtige.filter((x) => x !== id) }) }));
  return [...zuViel, ...fehlt].map(({ option, p }) => ({ option, message: istOffen(p) ? ALLGEMEIN : (p.hinweis ?? ALLGEMEIN), ...fehlerDetail(a, p) }));
}

function auswahl(a: AufgabeS): Content {
  const richtige = a.richtigMehrere ?? [a.richtig];
  const mitBild = !a.optionen.every((o) => schlicht(o.anzeige) && o.anzeige.art === "text" && o.anzeige.text === o.text);
  return {
    t: "choice",
    options: a.optionen.map((o) => o.text),
    answer: a.optionen.flatMap((o, i) => (richtige.includes(o.id) ? [i] : [])),
    ...(a.richtigMehrere ? { multiple: true } : {}),
    // der Name einer Bildkarte (für die Vorlesehilfe) verriete oft die Lösung oder wiederholt nur, was auf der Karte steht
    ...(mitBild ? { cards: a.optionen.map((o) => bild(o.anzeige, true)), cardNames: false } : {}),
    mistakes: a.richtigMehrere ? mehrfachFehler(a, richtige) : a.optionen.flatMap((o, option) => {
      if (o.id === a.richtig) return [];
      const p = pruefeAufgabe(a, { wahl: o.id });
      return [{ option, message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p) }];
    }),
  };
}

function zuordnen(a: AufgabeZ): Content {
  return {
    t: "match",
    left: a.links.map(kartenName),
    right: a.rechts.map(kartenName),
    answer: a.links.map((k) => a.rechts.findIndex((r) => r.id === a.loesung[k.id])),
    ...(a.links.every((k) => schlicht(k.anzeige)) ? {} : { leftCards: a.links.map((k) => bild(k.anzeige, true)) }),
    ...(a.rechts.every((k) => schlicht(k.anzeige)) ? {} : { rightCards: a.rechts.map((k) => bild(k.anzeige, true)) }),
    cardNames: false,
    ...(a.id === "ck1-codebuch-zuordnen" ? { heads: ["Codes", "Wörter"] as [string, string] } : {}),
    // je Fehlpaarung die gezielte Rückmeldung (vertauscht mit der Karte, die dort hingehört); gezeigt wird die der ersten falschen Zeile
    mistakes: a.links.flatMap((l, left) => a.rechts.flatMap((r, right) => {
      if (a.loesung[l.id] === r.id) return [];
      const andere = a.links.find((x) => a.loesung[x.id] === r.id);
      const p = pruefeAufgabe(a, { paare: { ...a.loesung, [l.id]: r.id, ...(andere ? { [andere.id]: a.loesung[l.id] } : {}) } });
      return [{ left, right, message: ohneAnzahl(p.hinweis ?? ALLGEMEIN), ...fehlerDetail(a, p) }];
    })),
  };
}

function reihenfolge(a: AufgabeO): Content {
  const nr = new Map(a.karten.map((k, i) => [k.id, i]));
  const n = a.loesung.length;
  return {
    t: "sort",
    items: a.karten.map(kartenName),
    answer: a.loesung.map((id) => nr.get(id)!),
    direction: a.markeAnfang && a.markeEnde ? `${a.markeAnfang} → ${a.markeEnde}` : "",
    ...(a.karten.every((k) => schlicht(k.anzeige)) ? {} : { cards: a.karten.map((k) => bild(k.anzeige, true)), cardNames: false as const }),
    // Hinweis nach der ersten falschen Stelle. Am letzten Platz kann keine einzelne Karte falsch sein, davor fehlt dann schon eine.
    placeHints: a.loesung.slice(0, n - 1).map((_, i) => {
      const p = pruefeAufgabe(a, { reihenfolge: a.loesung.map((id, k) => (k === i ? a.loesung[i + 1] : k === i + 1 ? a.loesung[i] : id)) });
      return { message: p.hinweis ?? ALLGEMEIN, ...fehlerDetail(a, p) };
    }),
  };
}

/** nur, was Darstellung und Prüfung brauchen (die übrigen Texte stehen im Schritt; die Regel liest auch die Prüfung: „zwei Stellen je Buchstabe“) */
function ohneTexte<A extends Aufgabe>(a: A): A {
  const { auftrag: _a, tipps: _t, erklaerung: _e, info: _i, ...rest } = a;
  return rest as unknown as A;
}

function gegeben(a: Aufgabe): Anzeige[] {
  if (a.format === "S") return [...(a.ohneBuehne ? [] : [a.reiz]), ...(a.zusatz ?? [])];
  if (a.format === "O") return a.reiz ? [...alsAnzeigeListe(a.reiz)] : [];
  if (a.format === "K") return [...(a.reiz ? [a.reiz] : []), ...(a.zusatz ?? [])];
  return [];
}

function felder(a: Aufgabe): Content[] {
  const bilder = gegeben(a);
  const buehne: Content[] = bilder.length ? [{ t: "kodierbuehne", id: a.id, bilder }] : [];
  const tafel = "tafel" in a ? a.tafel : a.id === "kodier-luecken-hex-zwei-stellen" ? "hex" : undefined;
  const hilfe: Content[] =
    a.format === "S" && a.tabelle ? [{ t: "kodierhilfe", tabelle: a.tabelle.map((z) => ({ ...z })) }]
      : tafel ? [{ t: "kodierhilfe", tafel, ...("tafelOffen" in a && a.tafelOffen ? { offen: true } : {}) }] : [];
  switch (a.format) {
    case "S": return [...buehne, auswahl(a), ...hilfe];
    case "O": return [...buehne, reihenfolge(a)];
    case "Z": {
      // Das Codebuch steht über den Karten (der Auftrag sagt „mit diesem Codebuch“), ein erklärender Satz darunter
      const text: Content[] = a.hilfeText ? [{ t: "kodierhilfe", text: a.hilfeText }] : [];
      const oben = !!a.hilfeText && liesCodebuch(a.hilfeText) !== null;
      return [...(oben ? text : []), zuordnen(a), ...(oben ? [] : text), ...hilfe];
    }
    default: return [...buehne, { t: "kodierfeld", feld: { gap: "kodier", aufgabe: ohneTexte(a) } }, ...hilfe];
  }
}

/** Die Aufgabe im gemeinsamen Format */
export function alsLuecken(a: Aufgabe): LueckenData<Content, Step> {
  const intro: Content[] = [
    ...(a.info ? [{ t: "info" as const, title: a.info.titel, text: [...a.info.absaetze], ...(a.info.anzeige ? { show: [bild(a.info.anzeige)] } : {}) }] : []),
    ...(a.regel ? [{ t: "rule" as const, title: a.regel.titel, steps: [...a.regel.schritte] }] : []),
  ];
  return {
    ...(intro.length ? { intro } : {}),
    steps: [{
      instruction: a.auftrag,
      content: felder(a),
      hint: a.tipps[0],
      hintMore: [a.tipps[1], a.tipps[2]],
      explanation: a.erklaerung,
      worked: [{ text: a.erklaerung, show: [{ t: "kodierweg", aufgabe: ohneTexte(a) }] }],
    }],
  };
}

// ---------------------------------------------------------------- frühere Aufgaben, Protokolle und Entwürfe

const stelleVon = (liste: readonly { id: string }[], id: string | undefined): number => liste.findIndex((x) => x.id === id);

/** Eingabe des Kindes in der früheren Form → Eingabe der Lücke */
export function alsEingabe(a: Aufgabe, e: Eingaben | undefined): GapInput {
  switch (a.format) {
    case "S": return { kind: "choice", indices: (a.richtigMehrere ? (e?.wahlen ?? []) : [e?.wahl]).map((id) => stelleVon(a.optionen, id)).filter((i) => i >= 0) };
    case "Z": return { kind: "match", pairs: a.links.map((k) => { const i = stelleVon(a.rechts, e?.paare?.[k.id]); return i < 0 ? null : i; }) };
    case "O": return { kind: "sort", order: (e?.reihenfolge ?? []).map((id) => stelleVon(a.karten, id)).filter((i) => i >= 0) };
    default: return { kind: "kodier", e: e ?? {} };
  }
}

/** … und zurück */
export function ausEingabe(a: Aufgabe, input: GapInput | undefined): Eingaben {
  if (!input) return {};
  if (a.format === "S") {
    const ids = input.kind === "choice" ? input.indices.flatMap((i) => (a.optionen[i] ? [a.optionen[i].id] : [])) : [];
    return !ids.length ? {} : a.richtigMehrere ? { wahlen: ids } : { wahl: ids[0] };
  }
  if (a.format === "Z") {
    if (input.kind !== "match") return {};
    const paare: Record<string, string> = {};
    input.pairs.forEach((r, l) => { if (r !== null && a.links[l] && a.rechts[r]) paare[a.links[l].id] = a.rechts[r].id; });
    return Object.keys(paare).length ? { paare } : {};
  }
  if (a.format === "O") {
    const ids = input.kind === "sort" ? input.order.flatMap((i) => (a.karten[i] ? [a.karten[i].id] : [])) : [];
    return ids.length ? { reihenfolge: ids } : {};
  }
  return input.kind === "kodier" ? input.e : {};
}

const pruefung = (a: Aufgabe, e: Eingaben): CheckLog => {
  const p = pruefeEingabe(a, e);
  return { inputs: [alsEingabe(a, e)], status: [p.richtig ? "ok" : istOffen(p) ? "empty" : "error"], at: "", codes: [p.richtig ? null : (fehlerDetail(a, p).code ?? null)] };
};

/** Früheres Protokoll → Protokoll des Schritts. Gespeichert war nur die letzte Eingabe, frühere Versuche fehlen darum. */
export function alsProtokoll(a: Aufgabe, log: unknown): { steps: StepLog[] } | undefined {
  const l = log as Partial<KodierLog> | null | undefined;
  if (!l || typeof l !== "object") return undefined;
  if (Array.isArray((l as { steps?: unknown }).steps)) return l as unknown as { steps: StepLog[] };
  const tipps = Math.min(3, Math.max(0, l.tipps ?? 0)) as 0 | 1 | 2 | 3;
  return { steps: [{ checks: l.antwort ? [pruefung(a, l.antwort)] : [], hintOpened: tipps > 0, solutionShown: l.ergebnis === "failed", ...(tipps ? { hintLevel: tipps } : {}) }] };
}

/** Protokoll einer Aufgabe, wie es beim Üben entsteht (Demo-Daten, Tests): die Eingaben der Versuche der Reihe nach */
export function protokollAus(a: Aufgabe, versuche: readonly Eingaben[], at = "", tipps: 0 | 1 | 2 | 3 = 0): { steps: StepLog[] } {
  const checks = versuche.map((e) => ({ ...pruefung(a, e), at }));
  return { steps: [{ checks, hintOpened: tipps > 0, solutionShown: checks.filter((c) => c.status[0] === "error").length >= 2, ...(tipps ? { hintLevel: tipps } : {}) }] };
}

/** Zustand der Lücken-Ansicht (LueckenViewState in packages/luecken/src/ui/snapshotCompat.ts), ohne die Oberfläche einzubinden */
interface Zustand { stepIdx: number; runs: unknown[]; hintLevel: 0 | 1 | 2 | 3 }

/** Früherer Entwurf einer pausierten Runde ({ antwort, versuche, tipps }) → Zustand der gemeinsamen Ansicht */
export function alsEntwurf(a: Aufgabe, draft: unknown): Zustand | undefined {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return undefined;
  const d = draft as { antwort?: Eingaben; versuche?: number; tipps?: number };
  const feld = a.format !== "S" && a.format !== "Z" && a.format !== "O";
  const antwort = d.antwort ?? {};
  // Startstellung ohne Änderung: früher mitgespeichert, jetzt zählt nur Verändertes als Eingabe
  const e = feld && a.format === "E" && !istMehrzeichen(a) && JSON.stringify(antwort) === JSON.stringify(startEingabe(a)) ? leereEingabeVon(a) : feld && !d.antwort ? leereEingabeVon(a) : antwort;
  // Programme hatten früher drei Versuche: einer bleibt immer übrig
  const errors = Math.min(1, Math.max(0, d.versuche ?? 0));
  return {
    stepIdx: 0,
    runs: [{ inputs: [alsEingabe(a, e)], marks: [null], errors, mode: "edit", result: null, feedback: null, showWay: false }],
    hintLevel: Math.min(3, Math.max(0, d.tipps ?? 0)) as 0 | 1 | 2 | 3,
  };
}

/** Protokoll des Schritts → Kurzform für die Textfassung (letzte Eingabe, Ergebnis, höchste Tippstufe) */
export function alsKodierLog(a: Aufgabe, log: unknown): Partial<KodierLog> | undefined {
  const l = log as (Partial<KodierLog> & { steps?: StepLog[] }) | null | undefined;
  if (!l || typeof l !== "object") return undefined;
  if (!Array.isArray(l.steps)) return l;
  const s = l.steps[0];
  if (!s) return undefined;
  return {
    v: 1,
    ergebnis: s.solutionShown ? "failed" : s.checks.some((c) => c.status.includes("error")) ? "second" : "first",
    versuche: s.checks.length,
    tipps: s.hintLevel ?? (s.hintOpened ? 1 : 0),
    antwort: ausEingabe(a, s.checks.at(-1)?.inputs[0]),
  };
}

export const istFruehere = (task: Pick<Task, "kind" | "data">): boolean => task.kind === KODIER_KIND && !!task.data && typeof task.data === "object" && "format" in (task.data as object);

/** Gespeicherte Aufgabe der früheren Art in der gemeinsamen Form (Fingerabdruck, Seed und Titel bleiben); andere unverändert */
export function gemeinsameForm(task: Task): Task {
  if (!istFruehere(task)) return task;
  return { ...task, kind: LUECKEN_KIND, data: alsLuecken(task.data as Aufgabe) } satisfies LueckenTask<Content, Step>;
}
