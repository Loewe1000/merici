/**
 * Kurztexte zu Sprach-Aufgaben: was gefragt war und was das Kind eingegeben hat (Lehrkraft-Ansicht, MCP, Meldungen),
 * dazu die Fehlerart einer falschen Antwort. Reine Funktionen ohne Oberfläche.
 */
import type { Anzeige, Aufgabe, AufgabeAlle, Eingaben, Pruefung, SpracheLog } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";
import { richtigeReihen } from "./pruefen";
import { satzText } from "./satz";
import { fach } from "@fach/src/kapitel/index";

const ohnePunktKurz = (t: string) => t.replace(/\.$/, "");
/** Zeilenumbrüche eines Textes als Leerzeichen (für einzeilige Zusammenfassungen), ohne Hervorhebung */
export const einzeilig = (t: string) => t.replace(/\s*\n\s*/g, " ").replace(/\*\*/g, "");

/** Bild in Worten */
export const anzeigeText = (a: Anzeige): string => einzeilig(a.text);

/** Was gegeben ist (Text für Lehrkraft und MCP) */
export function gegebenText(a: AufgabeAlle): string {
  switch (a.format) {
    case "C":
      return [a.reiz ? anzeigeText(a.reiz) : "", ...a.schritte.map((s, i) => `Schritt ${i + 1} (${s.titel}): ${ohnePunktKurz(s.auftrag)}`)].filter(Boolean).join("; ");
    case "S":
    case "W":
      return a.reiz ? anzeigeText(a.reiz) : "";
    case "R":
      return `${a.reiz ? `${anzeigeText(a.reiz)}; ` : ""}Kärtchen: ${a.teile.join(" | ")}`;
    case "Z":
      return `${a.reiz ? `${anzeigeText(a.reiz)}; ` : ""}Links: ${a.links.map((k) => einzeilig(k.text)).join("; ")}. ${a.koerbe ? "Körbe" : "Rechts"}: ${a.rechts.map((k) => einzeilig(k.text)).join("; ")}`;
  }
}

/** Die richtige Antwort in Worten */
export function loesungText(a: AufgabeAlle): string {
  switch (a.format) {
    case "C":
      return a.schritte.map((_, i) => `${i + 1}. ${ohnePunktKurz(loesungText(schrittAlsAufgabe(a, i)))}`).join("; ");
    case "S":
      return einzeilig(a.optionen.find((o) => o.id === a.richtig)?.text ?? "");
    case "W":
      return a.loesungen.join(" oder ");
    case "R":
      return richtigeReihen(a).map((r) => einzeilig(satzText(r.map((i) => a.teile[i]), a.sprache ?? fach.sprache))).join(" oder ");
    case "Z":
      return einzeilig(a.links.map((k) => `${k.text} → ${a.rechts.find((r) => r.id === a.loesung[k.id])?.text ?? ""}`).join("; "));
  }
}

/** Die Eingabe des Kindes in Worten */
export function antwortText(a: AufgabeAlle, e: Eingaben): string {
  switch (a.format) {
    case "C": {
      const teile = a.schritte.map((_, i) => (e.schritte?.[i] ? antwortText(schrittAlsAufgabe(a, i), e.schritte[i]) : "")).map((t, i) => (t ? `${i + 1}. ${t}` : ""));
      return teile.filter(Boolean).join("; ");
    }
    case "S":
      return e.wahl ? einzeilig(a.optionen.find((o) => o.id === e.wahl)?.text ?? e.wahl) : "";
    case "W":
      return e.text?.trim() ?? "";
    case "R":
      return e.reihe?.length ? einzeilig(satzText(e.reihe.map((i) => a.teile[i] ?? "?"), a.sprache ?? fach.sprache)) : "";
    case "Z":
      return Object.keys(e.paare ?? {}).length
        ? einzeilig(a.links.map((k) => `${k.text} → ${a.rechts.find((r) => r.id === e.paare?.[k.id])?.text ?? "(offen)"}`).join("; "))
        : "";
  }
}

/** Stichwörter der allgemeinen Fehlercodes für „Häufige Fehler“; die der Kapitel stehen in den Kapiteln der App (tags) */
const TAGS: Record<string, string> = {
  "antwort-falsch": "Antwort falsch",
  "paar-falsch": "Karten falsch zugeordnet",
  "reihenfolge-falsch": "Reihenfolge falsch",
  "gross-klein": "Groß- und Kleinschreibung",
  "akzent-fehlt": "Akzent vergessen",
  "akzent-falsch": "Akzent falsch",
  schreibfehler: "Schreibfehler",
  endung: "Endung falsch",
  sonderzeichen: "Sonderzeichen umschrieben",
  ...fach.tags,
};

/** Stichwort zu einem Fehlercode (für Tests und Selbsttest) */
export const tagVon = (code: string): string | undefined => TAGS[code];

/** Keine Fehlvorstellungen, sondern fehlende Eingaben */
const KEINE_FEHLER = new Set(["keine-auswahl", "leer", "unvollstaendig"]);

export interface SpracheFehler {
  code: string;
  tag: string;
}

/** Fehlerart einer Prüfung: stabiler Code `sprache.<unterkapitel>.<fehlercode>` und Stichwort (null = kein Fehler der Sache) */
export function fehlerArt(a: Pick<Aufgabe, "kompetenz">, p: Pruefung): SpracheFehler | null {
  const roh = p.fehlercode;
  if (p.richtig || !roh || KEINE_FEHLER.has(roh)) return null;
  const sauber = roh.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
  const tag = TAGS[roh] ?? "Antwort falsch";
  if (p.schritt !== undefined) return { code: `sprache.${a.kompetenz.toLowerCase()}.s${p.schritt + 1}-${sauber}`.slice(0, 60), tag: `${SCHRITT_VORSATZ(p.schritt)}${tag}` };
  return { code: `sprache.${a.kompetenz.toLowerCase()}.${sauber}`.slice(0, 60), tag };
}

/** Vorsatz des Stichworts einer Kette: „Schritt 2: “ */
export const SCHRITT_VORSATZ = (schritt: number) => `Schritt ${schritt + 1}: `;

/** Fehlerarten einer Prüfung: eine je Fehlercode (bei Z je falschem Paar), ohne doppelte */
export function fehlerArten(a: Pick<Aufgabe, "kompetenz">, p: Pruefung): SpracheFehler[] {
  const codes = p.fehlercodes?.length ? p.fehlercodes : [p.fehlercode];
  const arten = codes.map((c) => fehlerArt(a, { ...p, fehlercode: c })).filter((x): x is SpracheFehler => x !== null);
  return arten.filter((x, i) => arten.findIndex((y) => y.code === x.code) === i);
}

const ERGEBNIS_WORT = { first: "im 1. Versuch richtig", second: "im 2. Versuch richtig", failed: "nicht gelöst" } as const;

/** Kurzfassung für Lehrkraft-Ansicht und MCP: Auftrag, Gegebenes, richtige Antwort, gegebene Antwort */
export function spracheSummary(a: Aufgabe, log?: unknown): string {
  const gegeben = gegebenText(a);
  const ohnePunkt = (t: string) => t.replace(/\.$/, "");
  const kopf = `${a.titel}: ${a.auftrag}${gegeben ? ` Gegeben: ${ohnePunkt(gegeben)}.` : ""} Richtig: ${ohnePunkt(loesungText(a))}.`;
  const l = log as Partial<SpracheLog> | undefined;
  if (!l || typeof l !== "object" || !l.antwort || typeof l.antwort !== "object" || !(l.ergebnis && l.ergebnis in ERGEBNIS_WORT)) return kopf;
  const antwort = antwortText(a, l.antwort);
  return `${kopf} Antwort: ${antwort || "(leer)"}; ${ERGEBNIS_WORT[l.ergebnis]}${l.tipps ? `; Tipps: ${l.tipps}` : ""}`;
}
