// Das Thema der Partie: Was auf den Steinen steht und wie man es umformt. Es läuft immer nur ein Spiel, darum genügt ein aktives Thema.
// Der Motor kennt sonst nichts von Wurzeln, Brüchen oder Potenzen. Die Felder beschreibt das Beispiel wurzeln.js.
import { schreibe } from "../../spielwerk/schreibweise.js";
import { zahlwert } from "./formel.js";

let aktiv = null,
  brueche; // Brüche über 1: "unecht", "gemischt" oder undefined (wie im Thema geschrieben)
const werte = new Map(),
  falsche = new Map(); // je Fehlvorstellung und Term
export function setzeThema(neu) {
  if (neu === aktiv) return;
  aktiv = neu;
  werte.clear();
  falsche.clear();
}
export const setzeBrueche = (art) => void (brueche = art);
export const thema = () => aktiv;
/** Wert eines Terms in fertiger Form. Gleicher Text heißt gleicher Wert */
export function wert(text) {
  if (!werte.has(text)) werte.set(text, aktiv.wert(text));
  return werte.get(text);
}
/** Umformung als Kette von Texten vom Term bis zu seinem Wert. kurz: ohne die Schritte, die man inzwischen im Kopf macht */
export const kette = (text, kurz = false) => aktiv.kette(text, kurz);
/** Wert, den ein Kind mit einer typischen Fehlvorstellung herausbekommt. ohne name: die erste */
export function irrtum(text, name = Object.keys(aktiv.irrtuemer)[0]) {
  const key = name + " " + text;
  if (!falsche.has(key)) falsche.set(key, aktiv.irrtuemer[name](text));
  return falsche.get(key);
}
/** Zahlenwert zum Schätzen */
export const ungefaehr = (text) => zahlwert(text);
/** Term, wie er zu sehen ist: Die Schreibweise der Brüche über 1 entsteht nur hier */
export const sichtbar = (text) => (aktiv?.brueche ? schreibe(text, brueche) : text);
