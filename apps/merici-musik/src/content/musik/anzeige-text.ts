/**
 * Texte zu Bildern der Musik-Aufgaben, die Bildschirmleser (AnzeigeBild.tsx) und Zusammenfassung (zusammenfassung.ts) teilen.
 * Sie beschreiben nur die Form (Lage, Zeichen), nie den Namen einer gesuchten Antwort.
 */
import { lageText, positionVon, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { taktDauer, wertName } from "@schule/noten/src/rhythmus";
import { VORZEICHNUNG_POS } from "@schule/noten/src/vorzeichnung";
import type { Anzeige, Vorzeichnung, ZeilenElement } from "./aufgaben";

export const SCHLUESSEL_NAME = { violin: "Violinschlüssel", bass: "Bassschlüssel" } as const;

/** Ein Element einer Rhythmuszeile in Worten, mit Zeichen nach der Form („Viertelnote mit Punkt unter dem Kopf“) */
export function elementText(e: ZeilenElement): string {
  if ("luecke" in e) return "Lücke";
  const name = wertName(e);
  if (e.zeichen === "fermate") return `${name} mit Halbbogen und Punkt darüber`;
  if (e.pause) return name;
  if (e.zeichen === "staccato") return `${name} mit Punkt unter dem Kopf`;
  if (e.zeichen === "akzent") return `${name} mit liegendem Winkel unter dem Kopf`;
  return name;
}

/** Teile der Beschreibung einer Rhythmuszeile; mit Auftakt steht „Taktstrich“ an jedem Strich (ohne zu sagen, wie lang der Auftakt ist) */
export function rhythmusTeile(a: Extract<Anzeige, { art: "rhythmus" }>): string[] {
  const teile: string[] = [];
  const voll = a.takt ? taktDauer(a.takt) : 0;
  const versatz = a.takt && a.auftakt ? voll - a.auftakt : 0;
  let zeit = 0;
  a.elemente.forEach((e, i) => {
    teile.push(elementText(e));
    zeit += "luecke" in e ? e.dauer : (16 / e.wert) * (e.punkt ? 1.5 : 1);
    if (a.takt && a.auftakt) {
      const ende = i === a.elemente.length - 1;
      if (ende) teile.push("Schlussstrich");
      else if ((zeit + versatz) % voll === 0) teile.push("Taktstrich");
    }
  });
  return teile;
}

const lageMitVz = (t: Ton, schluessel: Schluessel) => `Note ${lageText(positionVon(t, schluessel))}${t.vz === 1 ? " mit Kreuz" : t.vz === -1 ? " mit b" : ""}`;

/** Akkord für Bildschirmleser: Lage der Noten von unten nach oben, nie die Namen */
export const akkordBeschreibung = (schluessel: Schluessel, toene: readonly Ton[], name?: string) =>
  `Notensystem mit ${SCHLUESSEL_NAME[schluessel]}: ${name ? `${name}, ` : ""}Akkord aus ${toene.length} Noten, von unten: ${toene.map((t) => lageMitVz(t, schluessel)).join(", ")}`;

const zeichenWort = (v: Vorzeichnung) => (v.art === "kreuz" ? "Kreuz" : "b");

/** Vorzeichnung für Bildschirmleser: Art und Lage jedes Zeichens, nie die Tonart */
export function vorzeichnungBeschreibung(schluessel: Schluessel, v: Vorzeichnung): string {
  if (v.anzahl === 0) return `${SCHLUESSEL_NAME[schluessel]} ohne Vorzeichen`;
  const lagen = VORZEICHNUNG_POS[schluessel][v.art].slice(0, v.anzahl).map((p) => lageText(p));
  return `${SCHLUESSEL_NAME[schluessel]} mit Vorzeichnung: ${zeichenWort(v)} ${lagen.join(", ")}`;
}

/** Vorzeichnung in Zahlen (Lehrkraft-Ansicht): „3 Kreuze“, „1 b“, „keine Vorzeichen“ */
export const vorzeichnungKurz = (v: Vorzeichnung) => (v.anzahl === 0 ? "keine Vorzeichen" : v.art === "kreuz" ? `${v.anzahl} ${v.anzahl === 1 ? "Kreuz" : "Kreuze"}` : `${v.anzahl} b`);

export const gabelBeschreibung = (richtung: "auf" | "zu") => (richtung === "auf" ? "Zwei Linien, die sich nach rechts öffnen" : "Zwei Linien, die nach rechts zusammenlaufen");

/** Zeilenumbrüche eines Textes als Leerzeichen (für einzeilige Zusammenfassungen) */
export const einzeilig = (t: string) => t.replace(/\s*\n\s*/g, " ");
