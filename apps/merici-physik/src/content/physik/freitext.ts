// Freitext „Nenne ein Gerät“ (Physik, N2): Prüfung gegen die feste Liste (läuft auf dem Gerät, auch ohne Netz), Urteil aus dem Auswahl-
// Rückfall, Schreibhilfe und Aufbau des Knotens für die Übung. Die Prüfung der Lücke (check.ts) liest nur das Urteil `ruling` der Eingabe;
// wie es entsteht (Liste, Server, Auswahl), regelt `lokaleBeurteilung` und die Auflösung in ui/freitextResolve.ts.
import type { FreitextRuling } from "../../shared/ki-types";
import type { FreitextGap, GapInput, GapVerdict, Rng } from "../types";
import { enthaeltPersoenliches, TEXT_PERSOENLICH } from "./freitext-datenschutz";
import { vorfilter } from "./freitext-vorfilter";
import { GERAETE, SCHWACHE_BEISPIELE, findeGeraet, geraetVonKennung, lebensmittelDaten, normalisiere, pruefeFrage, pruefeFrageDaten, textPasstNicht, type Frage, type Geraet } from "./geraete-wissen";

type FreitextInput = Extract<GapInput, { kind: "freitext" }>;

export const TEXT_OFFEN = "Das kenne ich noch nicht. Deine Lehrkraft schaut es sich an.";
export const TEXT_FALSCH = "Dieses Gerät passt nicht zur Frage.";
export const TEXT_SCHAUE_NACH = "Ich schaue nach …";
export const TEXT_FRAGE_NACH = "Ich kenne das Wort nicht. Ich frage nach.";

/** Frage der Übung ohne Rückfall: Zusammenfassung für Anzeige und Textfassung */
export const frageText = (frage: Frage): string =>
  frage.art === "speicher" ? `Speicher für ${frage.energie}` : `${frage.eingang} → ${frage.ziel}`;

// ---------------------------------------------------------------- Urteil aus Liste und Auswahl

/** Urteil zu einem Gerät der Tabelle: aus der in der Aufgabe gespeicherten Liste (Vorrang), sonst aus der Tabelle */
export function urteilFuerKennung(node: Pick<FreitextGap, "frage" | "liste">, kennung: string, src: "liste" | "auswahl"): FreitextRuling {
  const geraet = geraetVonKennung(kennung);
  const pruefung = geraet ? pruefeFrage(node.frage, kennung) : null;
  const richtig = node.liste.richtig.includes(kennung) ? true : node.liste.falsch.includes(kennung) ? false : !!pruefung?.richtig;
  // der Text der Tabelle passt nur, wenn Tabelle und gespeicherte Liste dasselbe sagen
  const text = pruefung && pruefung.richtig === richtig ? pruefung.text : undefined;
  return { v: richtig ? "richtig" : "falsch", src, kennung, ...(text ? { text } : {}) };
}

/** Urteil aus der festen Liste zu einem getippten Namen (Schreibvarianten, Synonyme, Tippfehler bis Abstand 1); sonst null */
export function listenUrteil(node: Pick<FreitextGap, "frage" | "liste">, text: string): FreitextRuling | null {
  const treffer = findeGeraet(text);
  return treffer ? urteilFuerKennung(node, treffer.kennung, "liste") : null;
}

export const istBekannterName = (name: string): boolean => findeGeraet(name) !== null;

/** Ergebnis der Prüfung auf dem Gerät */
export type LokaleBeurteilung =
  /** Urteil steht fest (Liste, Abweisliste) */
  | { art: "urteil"; ruling: FreitextRuling }
  /** nur ein Hinweis, kein Versuch (warned = normalisierter Text, bei dem der nächste gleiche Versuch weitergeht) */
  | { art: "hinweis"; text: string; warned?: string }
  /** unbekanntes Wort: weiter zum Server (Wissensbasis, KI) */
  | { art: "server"; unplausibelVorher: boolean };

/**
 * Prüfung auf dem Gerät, in dieser Reihenfolge: Datenschutz-Filter (persönliche Angaben), Vorfilter (Form, Sätze, Abweisliste, Plausibilität), feste Liste.
 * Unplausibel: beim ersten Mal nur ein Hinweis; dasselbe Wort noch einmal (warned) geht weiter zum Server.
 */
export function lokaleBeurteilung(node: Pick<FreitextGap, "frage" | "liste">, input: Pick<FreitextInput, "text" | "warned">): LokaleBeurteilung {
  // Datenschutz zuerst: persönliche Angaben gehen nie weiter (Hinweis ohne Versuch)
  if (enthaeltPersoenliches(input.text)) return { art: "hinweis", text: TEXT_PERSOENLICH };
  // Lebensmittel speichern chemische Energie (vor dem Vorfilter, der kurze Wörter wie „Eis“ sonst zurückhält)
  const essen = findeGeraet(input.text) ? null : lebensmittelDaten(input.text);
  if (essen) {
    const p = pruefeFrageDaten(node.frage, essen);
    return { art: "urteil", ruling: { v: p.richtig ? "richtig" : "falsch", src: "liste", text: p.text } };
  }
  const filter = vorfilter(input.text, istBekannterName);
  if (!filter.ok) {
    if (filter.code === "kein_geraet") return { art: "urteil", ruling: { v: "falsch", src: "vorfilter", text: textPasstNicht(node.frage) } };
    if (filter.code === "unplausibel") {
      const schluessel = normalisiere(filter.name);
      if (input.warned === schluessel) return { art: "server", unplausibelVorher: true };
      return { art: "hinweis", text: filter.text, warned: schluessel };
    }
    return { art: "hinweis", text: filter.text };
  }
  const liste = listenUrteil(node, filter.name);
  return liste ? { art: "urteil", ruling: liste } : { art: "server", unplausibelVorher: false };
}

// ---------------------------------------------------------------- Prüfung der Lücke (synchron, liest nur das Urteil)

/** Urteil zur Eingabe: das gespeicherte; fehlt es (Prüfung ohne Auflösung, z. B. Selbsttest), die feste Liste; sonst offen */
export function urteilDerEingabe(node: FreitextGap, input: FreitextInput): FreitextRuling {
  if (input.ruling) return input.ruling;
  return listenUrteil(node, input.text) ?? { v: "offen", src: "ki" };
}

export function checkFreitext(node: FreitextGap, input: GapInput): GapVerdict {
  if (input.kind !== "freitext") return { status: "error" };
  if (!input.text.trim()) return { status: "empty" };
  const ruling = urteilDerEingabe(node, input);
  // richtig: nur der Haken am Feld, keine zusätzliche Erklärung darunter
  if (ruling.v === "richtig") return { status: "ok" };
  if (ruling.v === "falsch") return { status: "error", message: ruling.text ?? TEXT_FALSCH };
  return { status: "open", message: TEXT_OFFEN };
}

/** Kennung (oder normalisierter Text) für den Vergleich „zweimal dasselbe Gerät“ */
const vergleichsSchluessel = (node: FreitextGap, input: FreitextInput): string => {
  const ruling = urteilDerEingabe(node, input);
  return ruling.kennung ?? findeGeraet(input.text)?.kennung ?? normalisiere(input.text);
};

/** Nachprüfung: Felder mit `verschieden` dürfen nicht dasselbe Gerät nennen wie das frühere Feld (das spätere wird falsch) */
export function checkVerschieden(gaps: readonly unknown[], inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  gaps.forEach((gap, index) => {
    if ((gap as { gap?: string }).gap !== "freitext") return;
    const own = gap as FreitextGap;
    if (own.verschieden === undefined || verdicts[index]?.status !== "ok") return;
    const mine = inputs[index], other = inputs[own.verschieden], otherGap = gaps[own.verschieden] as FreitextGap | undefined;
    if (mine?.kind !== "freitext" || other?.kind !== "freitext" || !otherGap || otherGap.gap !== "freitext" || !other.text.trim()) return;
    if (vergleichsSchluessel(own, mine) !== vergleichsSchluessel(otherGap, other)) return;
    const a = other.text.trim(), b = mine.text.trim();
    const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    verdicts[index] = { status: "error", message: normalisiere(a) === normalisiere(b) ? "Das ist dasselbe Gerät wie im Feld davor. Nenne ein anderes." : `${gross(a)} und ${gross(b)} sind dasselbe Gerät. Nenne ein anderes.` };
  });
}

// ---------------------------------------------------------------- Musterlösung

/** Name eines Geräts der Liste, das richtig ist (für „Lösung zeigen“); ein Feld mit `verschieden` bekommt das zweite, damit beide verschieden sind */
export function freitextLoesung(node: FreitextGap): FreitextInput {
  const nth = node.verschieden !== undefined ? 1 : 0;
  const kennung = node.liste.richtig[nth % Math.max(1, node.liste.richtig.length)] ?? node.auswahl[0];
  const geraet = geraetVonKennung(kennung);
  return { kind: "freitext", text: geraet?.name ?? kennung ?? "", ruling: urteilFuerKennung(node, kennung ?? "", "liste") };
}

// ---------------------------------------------------------------- Auswahl-Rückfall

export interface AuswahlKarte { kennung: string; name: string; bild?: string }

/** Karten des Rückfalls in der gespeicherten Reihenfolge */
export function auswahlKarten(node: Pick<FreitextGap, "auswahl">): AuswahlKarte[] {
  return node.auswahl.flatMap((kennung) => {
    const geraet = geraetVonKennung(kennung);
    return geraet ? [{ kennung, name: geraet.name, ...(geraet.bild ? { bild: geraet.bild } : {}) }] : [];
  });
}

/** Eingabe, die eine gewählte Karte ergibt (Quelle „auswahl“, Urteil sofort) */
export function auswahlEingabe(node: Pick<FreitextGap, "frage" | "liste">, kennung: string): FreitextInput {
  return { kind: "freitext", text: geraetVonKennung(kennung)?.name ?? kennung, ruling: urteilFuerKennung(node, kennung, "auswahl") };
}

// ---------------------------------------------------------------- Schreibhilfe

const falte = (s: string): string => s.replace(/([aou])e/g, "$1");
const VORSCHLAG_NAMEN: { name: string; schluessel: string; falt: string }[] = [...new Set(GERAETE.map((g) => g.name))]
  .sort((a, b) => a.localeCompare(b, "de"))
  .map((name) => { const schluessel = normalisiere(name); return { name, schluessel, falt: falte(schluessel) }; });

/**
 * Schreibhilfe: ab drei Buchstaben höchstens drei Namen aus der großen Geräteliste, die so anfangen (passende und unpassende
 * Geräte, alphabetisch – nie nach Lösung sortiert). Ist der Name schon vollständig getippt, kommt kein Vorschlag.
 */
export function schreibhilfe(text: string, max = 3): string[] {
  const schluessel = normalisiere(text);
  if (schluessel.length < 3) return [];
  const falt = falte(schluessel);
  if (VORSCHLAG_NAMEN.some((item) => item.schluessel === schluessel || item.falt === falt)) return [];
  const trifft = (item: (typeof VORSCHLAG_NAMEN)[number], start: boolean) => (start ? item.schluessel.startsWith(schluessel) || item.falt.startsWith(falt) : item.schluessel.includes(schluessel) || item.falt.includes(falt));
  const anfang = VORSCHLAG_NAMEN.filter((item) => trifft(item, true));
  const mitte = VORSCHLAG_NAMEN.filter((item) => !anfang.includes(item) && trifft(item, false));
  return [...anfang, ...mitte].slice(0, max).map((item) => item.name);
}

// ---------------------------------------------------------------- Aufbau des Knotens (Übung)

const mischen = <T,>(rng: Rng, items: readonly T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

/** richtige und falsche Geräte der Tabelle zu einer Frage */
export function listeZurFrage(frage: Frage): { richtig: Geraet[]; falsch: Geraet[] } {
  const richtig: Geraet[] = [], falsch: Geraet[] = [];
  for (const geraet of GERAETE) (pruefeFrage(frage, geraet.id).richtig ? richtig : falsch).push(geraet);
  return { richtig, falsch };
}

/**
 * Knoten für eine Frage: Liste aus der Tabelle, dazu vier Karten für den Rückfall (genau eine richtig; die falschen bevorzugt
 * mit demselben Eingang bzw. Speicher, damit die Wahl etwas Denken verlangt). `ohne` nimmt Geräte aus der Auswahl (Kennungen).
 */
export function baueFreitext(frage: Frage, rng: Rng, extra: Partial<Pick<FreitextGap, "verschieden" | "label">> = {}, ohne: readonly string[] = []): FreitextGap {
  const { richtig, falsch } = listeZurFrage(frage);
  const richtigeFrei = richtig.filter((g) => !ohne.includes(g.id));
  // das richtige Gerät der Karten ist ein klares Beispiel (nicht Geschirrspüler oder Waschmaschine); die gemischte Reihenfolge bleibt dieselbe
  const gemischt = mischen(rng, richtigeFrei.length ? richtigeFrei : richtig);
  const ziel = gemischt.find((g) => !SCHWACHE_BEISPIELE.includes(g.id)) ?? gemischt[0];
  const aehnlich = (g: Geraet) => (frage.art === "umwandlung" ? g.eingang === frage.eingang : g.speicher !== undefined);
  const nah = mischen(rng, falsch.filter((g) => aehnlich(g) && !ohne.includes(g.id)));
  const fern = mischen(rng, falsch.filter((g) => !aehnlich(g) && !ohne.includes(g.id)));
  const falschKarten = [...nah.slice(0, 2), ...fern.slice(0, 1), ...nah.slice(2)].slice(0, 3);
  if (falschKarten.length < 3) falschKarten.push(...fern.slice(1, 1 + 3 - falschKarten.length));
  const auswahl = mischen(rng, [ziel, ...falschKarten]).map((g) => g.id);
  return { gap: "freitext", frage, liste: { richtig: richtig.map((g) => g.id), falsch: falsch.map((g) => g.id) }, auswahl, ...extra };
}
