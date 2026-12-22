import { useEffect, useMemo, useRef, useState } from "react";
import type { Task } from "../../../course/engine";
import {
  checkDerivation,
  findDerivation,
  parseGrammar,
  safeGenerates,
  show,
} from "../../../course/universes/automatGrammar";
import {
  parseGrammarDoc,
  readSetup,
  serializeGrammarDoc,
  type GrammarDoc,
  type GrammarInfo,
} from "./automatonModel";
import "./automat.css";

/**
 * Editor of grammar tasks (document kind "grammatik", see lib/universes/automatGrammar.ts):
 * - entwerfen: a text field for the production rules (`S -> aSb | ε`) with a small word tester,
 * - ableiten: one field per word for the derivation steps (`S => aSb => ab`) with a check per step,
 * - erzeugt: for every word the choice "erzeugt" / "nicht erzeugt".
 * The value is the JSON document the world reads; it always carries `states: []`.
 */
export interface GrammarEditorProps {
  task: Task;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

const TITLE = {
  entwerfen: "Grammatik entwerfen",
  ableiten: "Wörter ableiten",
  erzeugt: "Erzeugte Wörter bestimmen",
} as const;

export default function GrammarEditor({
  task,
  value,
  disabled,
  onChange,
}: GrammarEditorProps) {
  const setup = useMemo(
    () => readSetup(task.universeSetup),
    [task.universeSetup],
  );
  const info = setup.grammar as GrammarInfo;
  const [doc, setDoc] = useState<GrammarDoc>(() => parseGrammarDoc(value));
  const lastEmitted = useRef(value);
  const area = useRef<HTMLTextAreaElement>(null);
  const [tryWord, setTryWord] = useState("");

  // First mount with an empty or foreign value: hand over a valid document.
  useEffect(() => {
    const text = serializeGrammarDoc(parseGrammarDoc(value), info.aufgabe);
    if (text !== value) {
      lastEmitted.current = text;
      onChange(text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The parent replaced the text (reset, loading another draft).
  useEffect(() => {
    if (value === lastEmitted.current) return;
    const next = parseGrammarDoc(value);
    setDoc(next);
    const text = serializeGrammarDoc(next, info.aufgabe);
    lastEmitted.current = text;
    if (text !== value) onChange(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const commit = (next: GrammarDoc) => {
    if (disabled) return;
    setDoc(next);
    const text = serializeGrammarDoc(next, info.aufgabe);
    lastEmitted.current = text;
    onChange(text);
  };

  const options = {
    alphabet: setup.alphabet,
    start: info.start,
    ...(info.regular ? { regular: true } : {}),
    ...(info.maxRules !== undefined ? { maxRules: info.maxRules } : {}),
  };
  const given = useMemo(
    () =>
      info.given
        ? parseGrammar(info.given, {
            alphabet: setup.alphabet,
            start: info.start,
          }).grammar
        : undefined,
    [info.given, info.start, setup.alphabet],
  );

  const insert = (text: string) => {
    if (disabled) return;
    const element = area.current;
    const from = element?.selectionStart ?? doc.regeln.length;
    const to = element?.selectionEnd ?? doc.regeln.length;
    const next = doc.regeln.slice(0, from) + text + doc.regeln.slice(to);
    commit({ ...doc, regeln: next });
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(from + text.length, from + text.length);
    });
  };

  const parsed = parseGrammar(doc.regeln, options);
  const grammar = parsed.grammar;
  const status = !doc.regeln.trim()
    ? ""
    : grammar
      ? `${grammar.rules.length} ${grammar.rules.length === 1 ? "Regel" : "Regeln"}, Nichtterminale: ${[
          ...new Set(grammar.rules.map((r) => r.lhs)),
        ].join(", ")}`
      : parsed.errors[0];

  const test =
    grammar &&
    tryWord.length <= 30 &&
    [...tryWord].every((c) => setup.alphabet.includes(c))
      ? (() => {
          const yes = safeGenerates(grammar, tryWord);
          const path = yes ? findDerivation(grammar, tryWord) : undefined;
          return yes
            ? `„${show(tryWord)}“ wird erzeugt${path ? `: ${path.map(show).join(" ⇒ ")}` : "."}`
            : `„${show(tryWord)}“ wird nicht erzeugt.`;
        })()
      : tryWord
        ? "Nutze nur Zeichen des Alphabets (höchstens 30)."
        : "";

  const rules = (text: string) => (
    <pre className="grammar-rules" aria-label="Regeln der Grammatik">
      {text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .join("\n")}
    </pre>
  );

  return (
    <div className="automat-editor grammar-editor" data-aufgabe={info.aufgabe}>
      <div className="automat-head">
        <strong>{TITLE[info.aufgabe]}</strong>
        <span className="automat-alphabet">
          Terminale: {setup.alphabet.join(" ")} · Nichtterminale: Großbuchstaben
          · Startsymbol: {info.start}
        </span>
        {info.regular && (
          <span className="automat-alphabet">nur reguläre Regeln</span>
        )}
        {info.maxRules !== undefined && (
          <span className="automat-alphabet">
            höchstens {info.maxRules} Regeln
          </span>
        )}
        {disabled && <span className="automat-lock">nicht änderbar</span>}
      </div>

      {info.aufgabe === "entwerfen" && (
        <>
          <label className="grammar-field">
            <span>Produktionsregeln, eine Zeile je Nichtterminal</span>
            <textarea
              ref={area}
              value={doc.regeln}
              rows={6}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              disabled={disabled}
              placeholder="Nichtterminal -> rechte Seite | andere Seite"
              onChange={(event) =>
                commit({ ...doc, regeln: event.target.value })
              }
            />
          </label>
          <div
            className="automat-toolbar"
            role="toolbar"
            aria-label="Sonderzeichen"
          >
            <button
              type="button"
              className="automat-btn"
              disabled={disabled}
              onClick={() => insert(" -> ")}
              title="Pfeil: wird ersetzt durch"
            >
              →
            </button>
            <button
              type="button"
              className="automat-btn"
              disabled={disabled}
              onClick={() => insert(" | ")}
              title="oder: eine weitere Möglichkeit"
            >
              |
            </button>
            <button
              type="button"
              className="automat-btn"
              disabled={disabled}
              onClick={() => insert("ε")}
              title="das leere Wort"
            >
              ε
            </button>
          </div>
          {status && (
            <p
              className={`grammar-status ${grammar ? "is-ok" : "is-bad"}`}
              role="status"
              aria-live="polite"
            >
              {status}
            </p>
          )}
          <label className="grammar-field">
            <span>Wort ausprobieren</span>
            <input
              type="text"
              value={tryWord}
              spellCheck={false}
              autoCapitalize="off"
              disabled={disabled || !grammar}
              placeholder={grammar ? "z. B. ab" : "erst Regeln schreiben"}
              onChange={(event) => setTryWord(event.target.value)}
            />
          </label>
          {test && (
            <p className="grammar-status" role="status" aria-live="polite">
              {test}
            </p>
          )}
        </>
      )}

      {info.aufgabe !== "entwerfen" && info.given && (
        <section className="grammar-given">
          <h3>Die Grammatik</h3>
          {rules(info.given.replace(/;/g, "\n").replace(/->/g, "→"))}
        </section>
      )}

      {info.aufgabe === "ableiten" &&
        info.words.map((word) => {
          const text = doc.ableitungen[word] ?? "";
          const check =
            given && text.trim()
              ? checkDerivation(given, text, word, {
                  leftmost: info.leftmost,
                })
              : undefined;
          return (
            <label className="grammar-field" key={word}>
              <span>
                Ableitung von <code>{show(word)}</code>
                {info.leftmost && " (Linksableitung)"}
              </span>
              <textarea
                value={text}
                rows={3}
                spellCheck={false}
                autoCapitalize="off"
                disabled={disabled}
                placeholder={`${info.start} => …`}
                onChange={(event) =>
                  commit({
                    ...doc,
                    ableitungen: {
                      ...doc.ableitungen,
                      [word]: event.target.value,
                    },
                  })
                }
              />
              <span className="grammar-insert">
                <button
                  type="button"
                  className="automat-btn"
                  disabled={disabled}
                  onClick={() =>
                    commit({
                      ...doc,
                      ableitungen: {
                        ...doc.ableitungen,
                        [word]: `${text}${text && !/\s$/.test(text) ? " " : ""}⇒ `,
                      },
                    })
                  }
                >
                  ⇒ einfügen
                </button>
              </span>
              {check && (
                <span
                  className={`grammar-status ${check.ok ? "is-ok" : "is-bad"}`}
                  role="status"
                  aria-live="polite"
                >
                  {check.ok ? "Diese Ableitung stimmt." : check.message}
                </span>
              )}
            </label>
          );
        })}

      {info.aufgabe === "erzeugt" && (
        <section className="grammar-words" aria-label="Wörter beurteilen">
          <h3>Erzeugt die Grammatik dieses Wort?</h3>
          <ul>
            {info.words.map((word) => {
              const said = doc.urteile[word];
              return (
                <li key={word} className="grammar-word">
                  <code>{show(word)}</code>
                  <span role="group" aria-label={`Urteil zu ${show(word)}`}>
                    <button
                      type="button"
                      className="automat-btn"
                      aria-pressed={said === true}
                      disabled={disabled}
                      onClick={() =>
                        commit({
                          ...doc,
                          urteile: { ...doc.urteile, [word]: true },
                        })
                      }
                    >
                      erzeugt
                    </button>
                    <button
                      type="button"
                      className="automat-btn"
                      aria-pressed={said === false}
                      disabled={disabled}
                      onClick={() =>
                        commit({
                          ...doc,
                          urteile: { ...doc.urteile, [word]: false },
                        })
                      }
                    >
                      nicht erzeugt
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
