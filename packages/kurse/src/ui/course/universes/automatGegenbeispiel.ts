import type { AutomatonDef, AutomatonRun } from "../../../course/universes/automatTypes";
import { describeMismatch, expectation, type AutomatSetup } from "../../../course/universes/automat";
import { findDifference, runWord, wordsUpTo } from "../../../course/universes/automatSim";

/**
 * Das Gegenbeispiel aus der Rückmeldung als Lauf zum Abspielen. Die Prüfung nennt es nur im Text der Meldung („Dein Automat
 * lehnt „abbab“ ab …“), es muss kein Testwort sein. Gesucht wird das Wort, dessen Beschreibung wörtlich in der Meldung steht:
 * So zeigen Welt und Meldung immer dasselbe Wort. Ohne Treffer (zu viele Zustände, Grammatik) gibt es keins.
 */
export function gegenbeispiel(aufgabe: unknown, def: AutomatonDef, meldung: string): AutomatonRun | undefined {
  const setup = aufgabe as AutomatSetup;
  const passt = (wort: string) => meldung.includes(wort) && meldung.includes(describeMismatch(setup, def, wort));
  const anders = setup.reference && setup.kind !== "keller" ? findDifference(def, setup.reference, setup.alphabet) : undefined;
  // Bis zu dieser Länge bleibt die Liste aller Wörter bei wenigen Tausend.
  const laenge = Math.min(12, Math.floor(Math.log(5000) / Math.log(Math.max(2, setup.alphabet.length))));
  const wort = [...(anders === undefined ? [] : [anders]), ...setup.words].find(passt) ?? wordsUpTo(setup.alphabet, laenge).find(passt);
  if (wort === undefined) return undefined;
  const soll = expectation(setup, wort);
  return {
    ...runWord(def, wort, setup.startStack),
    ...(soll.accepted === undefined ? {} : { expectedAccepted: soll.accepted }),
    ...(soll.output === undefined ? {} : { expectedOutput: soll.output }),
    ok: false,
  };
}
