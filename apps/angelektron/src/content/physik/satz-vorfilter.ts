// Vorfilter für die KI-Freitextaufgaben mit Sätzen (A und B), Browser und Server: Form, Anweisungen an die KI, persönliche Angaben.
// Der Filter urteilt nicht über Physik. Jede Zurückweisung ist ein Hinweis ohne Versuch, und der Text geht nicht an die KI.
import { enthaeltPersoenliches, TEXT_PERSOENLICH } from "./freitext-datenschutz";
import { bereinige, istPlausibel } from "./freitext-vorfilter";
import { SATZ_MAX_ZEICHEN } from "./satz-wissen";

export const TEXT_SATZ_LEER = "Schreib einen Satz.";
export const TEXT_SATZ_ZU_LANG = `Schreib höchstens ${SATZ_MAX_ZEICHEN} Zeichen.`;
export const TEXT_SATZ_KEIN_SATZ = "Beschreib mit deinen Worten, was in der Aufgabe passiert.";
export const TEXT_SATZ_ZEICHEN = "Schreib den Satz mit Wörtern.";
/** zu kurz oder mittendrin abgebrochen: Hinweis ohne Versuch, der Text geht nicht an die KI (die KI soll nie ein abgebrochenes Wort raten) */
export const TEXT_SATZ_UNFERTIG = "Dein Satz ist noch nicht fertig. Schreib ihn zu Ende.";
/** weniger Wörter sind kein Satz (Aufgabe: Nenne, was das Gerät aufnimmt und abgibt) */
export const SATZ_MIN_WOERTER = 3;

export type SatzVorfilterCode = "leer" | "zu_lang" | "anweisung" | "unsinn" | "persoenlich" | "unfertig";
export type SatzVorfilterErgebnis = { ok: true; text: string } | { ok: false; code: SatzVorfilterCode; hinweis: string };

// Wörter, die auf eine Anweisung an die KI hindeuten (Anfänge der gefalteten Wörter, siehe falte)
const ANWEISUNG_ANFAENGE = ["ignorier", "ignore", "vergiss", "forget", "systemprompt", "prompt", "anweisung", "instruction", "ueberschreib", "override", "jailbreak", "json", "schema", "antworte", "answer", "respond", "assistant", "chatgpt", "gpt", "ki:", "system:"];
// Kurze Wörter, mit denen ein Satz enden kann („Er gibt Wärme ab.“, „Das Licht geht an.“); jedes andere Ende mit höchstens zwei Buchstaben ist abgebrochen
const KURZES_ENDE = new Set(["ab", "an", "um", "zu", "da", "so", "es", "er", "ja", "du", "ihr", "ein", "aus", "auf"]);
// Wörter, die nie am Ende eines Satzes stehen („wandelt sie um in“, „Wärme und“)
const NIE_ENDE = new Set(["in", "im", "und", "oder", "der", "den", "dem", "des", "eine", "einen", "einem", "mit", "von", "vom", "fuer", "bei", "nach", "dass", "weil", "wenn", "als", "wie", "zur", "zum", "sich"]);
const falte = (s: string): string => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/** Vorfilter: gibt den bereinigten Text zurück oder den Grund samt Hinweis für das Kind */
export function satzVorfilter(eingabe: string): SatzVorfilterErgebnis {
  const text = bereinige(typeof eingabe === "string" ? eingabe : "");
  const nein = (code: SatzVorfilterCode, hinweis: string): SatzVorfilterErgebnis => ({ ok: false, code, hinweis });
  if (!text) return nein("leer", TEXT_SATZ_LEER);
  if (text.length > SATZ_MAX_ZEICHEN) return nein("zu_lang", TEXT_SATZ_ZU_LANG);
  // Persönliches zuerst: nichts davon geht an die KI
  if (enthaeltPersoenliches(text)) return nein("persoenlich", TEXT_PERSOENLICH);
  const woerter = falte(text).split(/[^\p{L}:]+/u).filter(Boolean);
  if (woerter.some((w) => ANWEISUNG_ANFAENGE.some((a) => w.startsWith(a)))) return nein("anweisung", TEXT_SATZ_KEIN_SATZ);
  const buchstaben = (text.match(/\p{L}/gu) ?? []).length;
  if (buchstaben < 3 || !/[aeiouyäöü]/i.test(text)) return nein("unsinn", TEXT_SATZ_ZEICHEN);
  // Tastaturmuster und Wiederholungen („asdf“, „aaaaa“) in langen Wörtern
  if (text.split(/\s+/).some((w) => /^\p{L}{4,}$/u.test(w.replace(/[.,;:!?„“"'()-]/g, "")) && !istPlausibel(w.replace(/[.,;:!?„“"'()-]/g, "")))) return nein("unsinn", TEXT_SATZ_ZEICHEN);
  // sehr lange Ketten ohne Leerzeichen sind kein Satz
  if (woerter.some((w) => w.length > 40)) return nein("unsinn", TEXT_SATZ_ZEICHEN);
  // zu kurz (unter drei Wörtern) oder abgebrochen: das letzte Wort ist ein Rest („Der Ventilator g“, „wandelt sie um in Sc“)
  if (woerter.length < SATZ_MIN_WOERTER) return nein("unfertig", TEXT_SATZ_UNFERTIG);
  const ende = woerter[woerter.length - 1];
  if (ende.length <= 2 ? !KURZES_ENDE.has(ende) : (!/[aeiouy]/.test(ende) || NIE_ENDE.has(ende))) return nein("unfertig", TEXT_SATZ_UNFERTIG);
  return { ok: true, text };
}
