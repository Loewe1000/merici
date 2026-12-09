/**
 * Gemeinsame Hilfen für die Kapitel „Moll“ (jg6-4) und „Quintenzirkel“ (jg7-2): Texte, Ablenker-Auswahl, Tonarten- und
 * Tastenhelfer. Reine Funktionen ohne Zufall außer über den übergebenen Generator. Hier stehen keine Übungs-ids.
 */
import { ausDiatonisch, diatonisch, istSchwarz, midi, positionVon, tonAusMidi, type Schluessel, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import { grundname } from "@schule/noten/src/tonhoehe";
import { ALLE_TONARTEN_BIS_5, B_REIHE, KREUZ_REIHE, gebraeuchlich, paralleltonart, tonartText, tonleiterDM, vorzeichenName, vorzeichenNamen, type Geschlecht, type TonartDM } from "@schule/noten/src/tonleiter";
import type { Option } from "../aufgaben";
import type { Zufall } from "../zufall";

export type Falsch = Omit<Option, "id">;

export const nm = (t: Pick<Ton, "stamm" | "vz">) => grundname(t.stamm, t.vz);
/** „a“, „a und b“, „a, b und c“ */
export const liste = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);

const ZAHLEN = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"] as const;
export const zahlWort = (n: number) => ZAHLEN[n] ?? String(n);
export const grossWort = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** „ein Kreuz“, „drei b“; null Vorzeichen: „keine Vorzeichen“ */
export function anzahlText(art: "kreuz" | "b" | "keine", n: number): string {
  if (n === 0 || art === "keine") return "keine Vorzeichen";
  return art === "kreuz" ? `${zahlWort(n)} ${n === 1 ? "Kreuz" : "Kreuze"}` : `${zahlWort(n)} b`;
}
export const artNomen = (art: "kreuz" | "b" | "keine") => (art === "b" ? "b" : "Kreuze");

/** Namen der Vorzeichen in der Reihenfolge der Reihe, höchstens fünf (ein sechstes hieße eis bzw. ces) */
export const REIHE_KREUZ: readonly string[] = KREUZ_REIHE.slice(0, 5).map((s) => vorzeichenName(s, 1));
export const REIHE_B: readonly string[] = B_REIHE.slice(0, 5).map((s) => vorzeichenName(s, -1));
export const reiheVon = (art: "kreuz" | "b" | "keine") => (art === "b" ? REIHE_B : REIHE_KREUZ);

/** Vorzeichen einer Tonart als Namen (fis, cis | b, es | leer) */
export const vzNamen = (t: TonartDM): string[] => vorzeichenNamen(t);

/** „keine Vorzeichen“, „ein Kreuz“ oder mit Namen: „drei b, nämlich b, es und as“ (ein einzelnes b ohne Namen) */
export function vzBeschreibung(t: TonartDM, mitNamen: boolean): string {
  const n = t.anzahl;
  if (n === 0) return "keine Vorzeichen";
  const wort = anzahlText(t.art, n);
  return mitNamen && !(t.art === "b" && n === 1) ? `${wort}, nämlich ${liste(vzNamen(t))}` : wort;
}

/** Optionstext einer Liste von Vorzeichen; leer = „keine Vorzeichen“ */
export const vzListeText = (namen: readonly string[]) => (namen.length ? liste(namen) : "keine Vorzeichen");

/** Namen mit ces, his, eis, fes dürfen in Optionen nie vorkommen */
const UNGEBRAEUCHLICH = /(^|[^a-zäöüß])(ces|his|eis|fes)([^a-zäöüß]|$)/i;
export const ungebraeuchlichText = (text: string) => UNGEBRAEUCHLICH.test(text);

/**
 * Die ersten `anzahl` verschiedenen Ablenker: nicht gleich der richtigen Antwort, nie doppelt, ohne ces, his, eis, fes.
 * Zuerst `quellen` in ihrer Reihenfolge (kleinere Nummer gewinnt bei gleichem Text), dann `ersatz`.
 */
export function waehle(richtig: string, quellen: readonly (Falsch | undefined)[], ersatz: readonly (Falsch | undefined)[] = [], anzahl = 3): Falsch[] {
  const gesehen = new Set([richtig]);
  const aus: Falsch[] = [];
  for (const f of [...quellen, ...ersatz]) {
    if (!f || gesehen.has(f.text) || ungebraeuchlichText(f.text)) continue;
    gesehen.add(f.text);
    aus.push(f);
    if (aus.length === anzahl) break;
  }
  return aus;
}

/** Ton eine bestimmte Zahl Buchstaben weiter, mit der Zahl der Halbtöne (Vorzeichen daraus); undefined bei Doppelvorzeichen */
export function nachStufen(ton: Ton, buchstaben: number, halbtoene: number): Ton | undefined {
  const ohne = ausDiatonisch(diatonisch(ton) + buchstaben, 0);
  const vz = midi(ton) + halbtoene - midi(ohne);
  if (vz < -1 || vz > 1) return undefined;
  return { ...ohne, vz: vz as Vorzeichen };
}
/** Reine Quinte (fünf Buchstaben, sieben Halbtöne) aufwärts oder abwärts */
export const quinteTon = (ton: Ton, aufwaerts: boolean) => (aufwaerts ? nachStufen(ton, 4, 7) : nachStufen(ton, -4, -7));
/** Große Sekunde (zwei Buchstaben, zwei Halbtöne) aufwärts oder abwärts */
export const sekundeTon = (ton: Ton, aufwaerts: boolean) => (aufwaerts ? nachStufen(ton, 1, 2) : nachStufen(ton, -1, -2));
/** Textname der Tonart zu einem Grundton, auch außerhalb der Liste; undefined bei ungebräuchlichem Namen */
export function tonartAusTon(ton: Ton | undefined, g: Geschlecht): string | undefined {
  if (!ton || !gebraeuchlich(ton)) return undefined;
  return tonartText(nm(ton), g);
}

const NAMEN_BIS_5 = new Set(ALLE_TONARTEN_BIS_5.map((t) => t.name));
/** Wie tonartAusTon, aber nur Tonarten bis fünf Vorzeichen: Tonarten wie des-Moll oder Ges-Dur kommen als Ablenker nicht vor */
export function tonartAusTonBis5(ton: Ton | undefined, g: Geschlecht): string | undefined {
  const name = tonartAusTon(ton, g);
  return name && NAMEN_BIS_5.has(name) ? name : undefined;
}

/**
 * Ergänzt die Ablenker auf drei: streicht Namen aus `ausschluss` (zum Beispiel Tonarten, die schon in der Aufgabe stehen) und füllt
 * mit Tonarten gleichen Geschlechts bis fünf Vorzeichen auf. Der Zufall wird nur gebraucht, wenn wirklich aufgefüllt wird.
 */
export function fuelleTonarten(z: Zufall, richtig: string, falsche: readonly Falsch[], g: Geschlecht, ausschluss: readonly string[] = [], hinweis?: (t: TonartDM) => string): Falsch[] {
  const weg = new Set([richtig, ...ausschluss]);
  const aus = falsche.filter((f) => !weg.has(f.text));
  if (aus.length >= 3) return aus.slice(0, 3);
  const gesehen = new Set(aus.map((f) => f.text));
  for (const t of z.mischen(ALLE_TONARTEN_BIS_5.filter((x) => x.geschlecht === g))) {
    if (aus.length >= 3) break;
    if (weg.has(t.name) || gesehen.has(t.name)) continue;
    aus.push({ text: t.name, hinweis: hinweis ? hinweis(t) : "Zähle die Vorzeichen noch einmal.", fehlercode: "anzahl-falsch" });
  }
  return aus;
}

/**
 * Hinweis zu einer Tonart ohne eigenen Denkfehler (Füll-Option): Hat sie die andere Art Vorzeichen als die Lösung, sagt er das, sonst
 * nennt er ihre Vorzeichen. Dahinter steht `schritt`, der nächste Denkschritt (ein Satz). Hat die Lösung keine Vorzeichen, nennt der
 * Hinweis keine Art (sonst wäre die Lösung verraten). `gezeigt`: Die Vorzeichen der Lösung stehen in der Aufgabe.
 */
export function fuellHinweis(x: TonartDM, loesung: TonartDM, schritt: string, gezeigt = false): string {
  if (x.anzahl > 0 && loesung.anzahl > 0 && x.art !== loesung.art) {
    return gezeigt ? `Diese Tonart hat ${artNomen(x.art)}, die gezeigten Vorzeichen sind ${artNomen(loesung.art)}. ${schritt}` : `Diese Tonart hat ${artNomen(x.art)}, gesucht ist eine mit ${artNomen(loesung.art)}. ${schritt}`;
  }
  return `${x.name} hat ${anzahlText(x.art, x.anzahl)}. ${schritt}`;
}

/**
 * Drei Zahl-Ablenker so, dass die Lösung gleich oft an jeder Rangstelle der vier Zahlen steht (kleinste, zweitkleinste, …), soweit der
 * Bereich `min` bis `max` es zulässt. Erst wird die Rangstelle gewürfelt, dann werden die Plätze darunter und darüber gefüllt: zuerst mit
 * den Ablenkern aus `kand` (echte Denkfehler, jeder nur mit Wahrscheinlichkeit `anteil`, damit keiner fest dabei ist), dann zufällig.
 */
export function zahlRang(z: Zufall, richtig: number, kand: readonly { wert: number; falsch: Falsch }[], fuell: (w: number) => Falsch, min: number, max: number, anzahl = 3, anteil = 0.7): Falsch[] {
  const unten: number[] = [];
  const oben: number[] = [];
  for (let w = min; w <= max; w++) if (w < richtig) unten.push(w); else if (w > richtig) oben.push(w);
  const raenge = Array.from({ length: anzahl + 1 }, (_, r) => r).filter((r) => r <= unten.length && anzahl - r <= oben.length);
  const r = raenge.length ? z.pick(raenge) : Math.min(anzahl, unten.length);
  const aus = new Map<number, Falsch>();
  const nimm = (seite: number[], soll: number) => {
    let n = 0;
    for (const k of z.mischen(kand)) if (n < soll && seite.includes(k.wert) && !aus.has(k.wert) && z.next() < anteil) { aus.set(k.wert, k.falsch); n++; }
    for (const w of z.mischen(seite)) if (n < soll && !aus.has(w)) { aus.set(w, fuell(w)); n++; }
  };
  nimm(unten, r);
  nimm(oben, anzahl - r);
  return [...aus.values()];
}

/**
 * Drei Ablenker für „Welche Moll-Tonart …?“: die beiden Moll-Ablenker und eine Dur-Option. Die Dur-Option ist die Paralleltonart
 * einer zufälligen der drei Moll-Optionen (Lösung oder Ablenker, gleich wahrscheinlich). So zeigt das Dur-Moll-Paar nicht auf die
 * Lösung, und der Fehler „Dur statt Moll“ bleibt trotzdem wählbar. Der Hinweis passt zu allen drei Fällen.
 */
export function mitDurOption(z: Zufall, richtig: string, mollFalsche: readonly Falsch[]): Falsch[] {
  const moll = (name: string) => ALLE_TONARTEN_BIS_5.find((t) => t.geschlecht === "moll" && t.name === name);
  const namen = [richtig, ...mollFalsche.slice(0, 2).map((f) => f.text)];
  const kand = namen.map(moll).filter((t): t is TonartDM => !!t);
  // Liegt ein Moll-Ablenker über fünf Vorzeichen (es-Moll), fehlt seine Paralleltonart in der Liste. Dann vertritt ihn eine andere
  // Moll-Tonart, die nicht in den Optionen steht: Die Lösung bleibt in einem Drittel der Fälle die Basis, nicht in der Hälfte.
  const fremd = ALLE_TONARTEN_BIS_5.filter((t) => t.geschlecht === "moll" && !namen.includes(t.name));
  while (kand.length < 3 && fremd.length) kand.push(fremd.splice(z.int(0, fremd.length - 1), 1)[0]);
  const basis = z.pick(kand);
  const dur: Falsch = {
    text: paralleltonart(basis).name,
    hinweis: "Gefragt ist eine Moll-Tonart. Bestimme die Dur-Tonart zu diesen Vorzeichen und geh von ihrem Grundton drei Halbtöne abwärts.",
    fehlercode: "dur-statt-moll",
  };
  return [dur, ...mollFalsche.slice(0, 2)];
}

/** „ein Halbton“, „ein Ganzton“, sonst „drei Halbtöne“ */
export const halbtoeneText = (n: number) => (n <= 0 ? "kein Schritt" : n === 1 ? "ein Halbton" : n === 2 ? "ein Ganzton" : `${zahlWort(Math.abs(n))} Halbtöne`);

/** „Von c zu d ist es ein Ganzton“, „… sind es drei Halbtöne“ */
export const esIst = (n: number) => (n <= 2 ? "ist es" : "sind es");

/** Wie halbtoeneText im Akkusativ: „einen Halbton“, „einen Ganzton“, „drei Halbtöne“ */
export const halbtoeneAkk = (n: number) => (n === 1 ? "einen Halbton" : n === 2 ? "einen Ganzton" : halbtoeneText(n));

/** Der Grundton einer Tonart als Ton in einer Oktave */
export const grundTon = (t: TonartDM, oktave: number): Ton => ({ stamm: t.grundton.stamm, vz: t.grundton.vz, oktave });

/** Stufe 1 bis 8 einer Tonart: alle acht Töne in der Oktave, in der sie ohne mehr als zwei Hilfslinien ins System passen */
export function lageToene(z: Zufall, t: TonartDM, s: Schluessel): { toene: Ton[]; oktave: number } {
  const alle = (s === "violin" ? [4, 5] : [2, 3]).map((oktave) => ({ oktave, toene: tonleiterDM(t, oktave) }));
  const passend = alle.filter(({ toene }) => toene.every((x) => positionVon(x, s) >= -4 && positionVon(x, s) <= 12));
  return z.pick(passend.length ? passend : alle);
}

export const weissAb = (m: number) => {
  while (istSchwarz(m)) m--;
  return m;
};
export const weissAuf = (m: number) => {
  while (istSchwarz(m)) m++;
  return m;
};

/** Namen auf weißen Tasten: der Grundton, wenn er weiß ist (schwarze Tasten können keinen Namen tragen) */
export const namenWeiss = (...tasten: number[]) => tasten.filter((m) => !istSchwarz(m));

/** Tonname einer Taste mit gewählter Schreibweise */
export const tasteTon = (m: number, ton?: Ton): Ton => ton ?? tonAusMidi(m);

/** Wort für den Schritt zwischen zwei Stufen der Moll-Tonleiter */
export const schrittWort = (halbtoene: number) => (halbtoene === 1 ? "ein Halbton" : "ein Ganzton");

/** Die Töne einer Tonleiter als Text: „e fis g a h c d e“ */
export const tonText = (toene: readonly Ton[], sep = " ") => toene.map(nm).join(sep);

/** Ton zu einem Vorzeichen-Namen (fis, b, es, as ...) in der vierten Oktave */
export function vzTon(name: string): Ton {
  if (name === "b") return { stamm: "h", oktave: 4, vz: -1 };
  return { stamm: name[0] as Ton["stamm"], oktave: 4, vz: name.endsWith("is") ? 1 : -1 };
}
