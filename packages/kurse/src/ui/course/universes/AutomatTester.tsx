import { useId, useRef, useState } from "react";
import type {
  AutomatonDef,
  AutomatonRun,
} from "../../../course/universes/automatTypes";
import { runWord } from "../../../course/universes/automatSim";
import { expectation, type AutomatSetup } from "../../../course/universes/automat";
import { requestPlay } from "./automatBus";
import type { EditorSetup } from "./automatonModel";

/**
 * "Eigenes Wort testen": the learner types a word, the automaton as it is drawn right
 * now runs on it (also while it is not finished), the workshop plays the run and the
 * graph highlights the path. Own tests never count for the goal.
 */
export interface OwnTest {
  word: string;
  text: string;
  /** "ok" matches the reference, "wrong" differs, "plain" nothing to compare with. */
  state: "ok" | "wrong" | "plain";
  expected: string;
}

const HISTORY = 5;
const MAX_LENGTH = 24;

export const showWord = (word: string) => (word === "" ? "ε" : word);

/** Characters that are not in the alphabet, without repeats. */
export function foreignSymbols(word: string, alphabet: string[]) {
  return [...new Set([...word].filter((char) => !alphabet.includes(char)))];
}

export function describeRun(
  run: AutomatonRun,
  def: AutomatonDef,
  rawSetup: unknown,
): { text: string; state: OwnTest["state"]; expected: string } {
  const want = expectation(rawSetup as AutomatSetup, run.word);
  if (def.kind === "mealy") {
    const got = run.stuck
      ? "steckt fest"
      : `Ausgabe ${showWord(run.output ?? "")}`;
    const expected = want.output === undefined ? "" : showWord(want.output);
    return {
      text: got,
      expected: expected ? `erwartet: Ausgabe ${expected}` : "",
      state:
        want.output === undefined
          ? "plain"
          : !run.stuck && run.output === want.output
            ? "ok"
            : "wrong",
    };
  }
  const got =
    run.accepted === undefined
      ? "steckt fest"
      : run.accepted
        ? "akzeptiert"
        : "abgelehnt";
  const expected =
    want.accepted === undefined
      ? ""
      : want.accepted
        ? "akzeptiert"
        : "abgelehnt";
  return {
    text: got,
    expected: expected ? `erwartet: ${expected}` : "",
    state:
      want.accepted === undefined
        ? "plain"
        : (run.accepted === true) === want.accepted
          ? "ok"
          : "wrong",
  };
}

export default function AutomatTester({
  def,
  setup,
  rawSetup,
  legend,
  story,
  onAnnounce,
}: {
  def: AutomatonDef | null;
  setup: EditorSetup;
  rawSetup: unknown;
  legend: [string, string][];
  story: string;
  onAnnounce: (text: string) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState<OwnTest | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const test = (raw: string) => {
    const word = raw.trim() === "ε" ? "" : raw.replace(/\s+/g, "");
    const foreign = foreignSymbols(word, setup.alphabet);
    if (foreign.length) {
      setProblem(
        `${foreign.map((char) => `„${char}“`).join(", ")} gehört nicht zum Alphabet. Erlaubt: ${setup.alphabet.join(", ")}.`,
      );
      return;
    }
    if (word.length > MAX_LENGTH) {
      setProblem(`Höchstens ${MAX_LENGTH} Zeichen.`);
      return;
    }
    setProblem("");
    if (!def || !def.states.length) {
      setProblem(
        "Zeichne erst Zustände im Editor, dann kannst du ein Wort testen.",
      );
      return;
    }
    const run = runWord(def, word, setup.startStack);
    const described = describeRun(run, def, rawSetup);
    setResult({ word, ...described });
    onAnnounce(
      `Wort ${showWord(word)}: ${described.text}${described.expected ? `, ${described.expected}` : ""}`,
    );
    setHistory((list) =>
      [word, ...list.filter((item) => item !== word)].slice(0, HISTORY),
    );
    requestPlay({ run, def });
  };
  const dice = () => {
    const length = Math.floor(Math.random() * 6) + 1;
    const word = Array.from(
      { length },
      () => setup.alphabet[Math.floor(Math.random() * setup.alphabet.length)],
    ).join("");
    setText(word);
    test(word);
  };

  return (
    <div className="automat-tester">
      <form
        className="automat-tester-row"
        onSubmit={(event) => {
          event.preventDefault();
          test(text);
        }}
      >
        <label htmlFor={id} className="automat-sr">
          Eigenes Wort testen
        </label>
        <input
          ref={input}
          id={id}
          type="text"
          value={text}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={`z. B. ${setup.alphabet.slice(0, 3).join("") || "ab"}`}
          aria-describedby={`${id}-help`}
          aria-invalid={problem ? true : undefined}
          maxLength={40}
          onChange={(event) => {
            setText(event.target.value);
            if (problem) setProblem("");
          }}
        />
        <button type="submit" className="automat-btn is-primary">
          Testen
        </button>
        <button
          type="button"
          className="automat-btn"
          onClick={dice}
          title="Zufallswort testen"
        >
          Zufallswort
        </button>
      </form>
      <p id={`${id}-help`} className="automat-tester-help">
        {legend.length > 0
          ? legend.map(([key, value], i) => (
              <span key={key}>
                {i > 0 && " · "}
                <b>{key}</b> {value}
              </span>
            ))
          : `Zeichen: ${setup.alphabet.join(" ")}`}
        {" · leeres Wort: ε"}
        {story && <em> · {story}</em>}
      </p>
      {problem && (
        <p className="automat-notice" role="alert">
          {problem}
        </p>
      )}
      {result && (
        <p
          className={`automat-tester-result is-${result.state}`}
          aria-hidden="true"
        >
          <code>{showWord(result.word)}</code> → <b>{result.text}</b>
          {result.expected && <span>{result.expected}</span>}
          <small>zählt nicht für die Wertung</small>
        </p>
      )}
      {history.length > 0 && (
        <p className="automat-tester-history">
          <span>Zuletzt:</span>
          {history.map((word) => (
            <button
              key={word}
              type="button"
              className="automat-chip"
              title="Noch einmal testen"
              onClick={() => {
                setText(word);
                test(word);
              }}
            >
              {showWord(word)}
            </button>
          ))}
        </p>
      )}
    </div>
  );
}
