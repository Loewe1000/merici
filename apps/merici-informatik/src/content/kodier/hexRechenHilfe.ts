/**
 * Rückmeldungen für zwei Hex-Übungen der Welle 3:
 * - hx1-byte-schalter (E): zwei Viererblöcke einstellen. Fehlerarten: Blöcke vertauscht, ein Block rückwärts gelesen,
 *   linker, rechter oder beide Blöcke falsch. Der Hinweis nennt nur den Wert des Kindes, das Ziel steht auf dem Bildschirm.
 * - hx3-rechenfehler (F, Sequenz): Wer einen richtigen Schritt antippt, bekommt dessen Probe gezeigt (so lernt er, selbst
 *   nachzurechnen). Der Fehlercode bleibt `uebersehen-<Fehlerart>` aus `pruefeF`.
 * Wie hexPruefen.ts verbessern die Funktionen nur die Rückmeldung eines Fehlversuchs.
 */
import type { AufgabeE, AufgabeF, Pruefung } from "./aufgaben";
import { ZIFFERN, bitsZuZahl, zuBasis } from "./zahlen";

const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });

/** hx1-byte-schalter: acht Bit in zwei Viererblöcken. */
export function byteSchalter(a: AufgabeE, bits: readonly number[], basis: Pruefung): Pruefung {
  if (basis.richtig || a.ziel === undefined || bits.length !== 8) return basis;
  const soll = [a.ziel >> 4, a.ziel & 15];
  const ist = [bitsZuZahl(bits.slice(0, 4)), bitsZuZahl(bits.slice(4))];
  const seite = ["linker", "rechter"];
  if (soll[0] !== soll[1] && ist[0] === soll[1] && ist[1] === soll[0])
    return nein("bloecke-vertauscht", "Die beiden Blöcke stehen vertauscht. Die linke Hex-Ziffer gehört in den linken Block.");
  const falsch = [0, 1].filter((i) => ist[i] !== soll[i]);
  if (falsch.length === 0) return basis;
  const spiegel = (w: number): number => bitsZuZahl([...zuBasis(w, 2, 4)].reverse().map(Number));
  if (falsch.length === 1) {
    const i = falsch[0];
    const stimmt = `Der ${seite[1 - i]} Block stimmt.`;
    if (spiegel(ist[i]) === soll[i])
      return nein("block-gespiegelt", `${stimmt} Dein ${seite[i]} Block ist rückwärts gelesen. Der Stellenwert 8 steht links.`);
    return nein(
      i === 0 ? "linker-block-falsch" : "rechter-block-falsch",
      `${stimmt} Dein ${seite[i]} Block steht für ${ZIFFERN[ist[i]]}. Gesucht ist ${ZIFFERN[soll[i]]}.`,
    );
  }
  return nein(
    "beide-bloecke-falsch",
    `Beide Blöcke stimmen noch nicht. Dein linker Block steht für ${ZIFFERN[ist[0]]}, gesucht ist ${ZIFFERN[soll[0]]}. Dein rechter Block steht für ${ZIFFERN[ist[1]]}, gesucht ist ${ZIFFERN[soll[1]]}.`,
  );
}

const malZeile = /^(\d+) · (\d+) = (\d+)$/;
const summenZeile = /^(\d+) \+ (\d+) = (\d+)$/;

/** Stimmt der Schritt in sich (Regel der Rechnung, ohne zu prüfen, ob die Zahlen vorher richtig waren)? */
function schrittStimmt(tokens: readonly string[], i: number): boolean {
  const t = tokens[i] ?? "";
  if (i === 0) {
    const m = /^([A-F]) ist (\d+)$/.exec(t);
    return !!m && parseInt(m[1], 16) === Number(m[2]);
  }
  if (i === 1 || i === 2) {
    const m = malZeile.exec(t);
    return !!m && Number(m[2]) === (i === 1 ? 16 : 1) && Number(m[1]) * Number(m[2]) === Number(m[3]);
  }
  const m = summenZeile.exec(t);
  const links = malZeile.exec(tokens[1] ?? "");
  const rechts = malZeile.exec(tokens[2] ?? "");
  return !!m && !!links && !!rechts && Number(m[1]) === Number(links[3]) && Number(m[2]) === Number(rechts[3]) && Number(m[1]) + Number(m[2]) === Number(m[3]);
}

/** hx3-rechenfehler: Ein richtiger Schritt wurde angetippt, die Probe dieses Schritts steht in der Rückmeldung. */
export function rechenFehlerHinweis(a: AufgabeF, gewaehlt: number | undefined, basis: Pruefung): Pruefung {
  if (basis.richtig || gewaehlt === undefined || !a.tokens || gewaehlt === a.fehlerIndex || !schrittStimmt(a.tokens, gewaehlt)) return basis;
  const probe =
    gewaehlt === 0
      ? `Schritt 1 stimmt, die Tafel zeigt es genauso:\n${a.tokens[0]}\nSuche weiter.`
      : `Schritt ${gewaehlt + 1} stimmt, die Probe geht auf:\n${a.tokens[gewaehlt]}\nSuche weiter.`;
  return { ...basis, hinweis: probe };
}
