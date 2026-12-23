import { useEffect, useRef } from "react";
import type { Task, Value, WorldState } from "../../course/engine";
import { blocksUsed } from "../../course/toolboxFocus";

/** Wahrheitswerte heißen wie im Editor: „wahr“ bei Blöcken, True in Python, true in JavaScript. */
const show = (value: Value, mode?: string) =>
  typeof value === "boolean" && mode !== "javascript"
    ? mode === "python"
      ? value ? "True" : "False"
      : value ? "wahr" : "falsch"
    : JSON.stringify(value);

/** Soll das Feld überhaupt erscheinen? Nur, was die Aufgabe nutzt. */
export function ioPanelVisible(
  task: Task,
  state: WorldState,
  course: Task = task,
): boolean {
  return (
    Boolean(task.inputs?.length) ||
    showsOutput(task, state, course) ||
    Object.keys(state.variables).length > 0 ||
    hasCargo(task)
  );
}
/**
 * Ausgabe nur, wenn die Aufgabe eine Ausgabe verlangt oder schon etwas ausgegeben wurde.
 * Garten-Aufgaben nennen die erwartete Ausgabe oder verlangen „gib … aus“; in den anderen Welten prüft das Weltziel
 * die Ausgabe, dort genügt „gib … aus“ unter den erlaubten Blöcken.
 */
export const showsOutput = (task: Task, state: WorldState, course: Task = task) =>
  state.output.length > 0 ||
  task.expected?.output !== undefined ||
  Boolean(course.requirements?.types?.includes("write")) ||
  // Andere Welten: Die Box erscheint, wenn das Weltziel Ausgaben verlangt oder die Musterlösung etwas ausgibt.
  // Dass „gib … aus“ aus früheren Kapiteln im Vorrat liegt, genügt nicht (sonst steht überall eine leere Box).
  // Schüler bekommen die Aufgabe ohne Musterlösung (server/app.ts); das Weltziel entscheidet daher zuerst.
  (Boolean(task.universe) &&
    (goalWritesOutput(task.universeSetup) ||
      blocksUsed(course.solution).has("write") ||
      blocksUsed(course.starter).has("write")));
/** Verlangt das Weltziel eine Ausgabe? Lager: `answer`/`expectOutput`, Funkraum: `funk`, Kitzrettung: `bericht`, Küche: `ausgaben`, sonst `output`. */
const goalWritesOutput = (setup: unknown) => {
  const goal = (setup ?? {}) as Record<string, unknown>;
  return (
    goal.output !== undefined ||
    goal.answer !== undefined ||
    goal.expectOutput !== undefined ||
    goal.funk !== undefined ||
    goal.bericht !== undefined ||
    goal.ausgaben !== undefined
  );
};
const hasCargo = (task: Task) =>
  Boolean(
    task.stations?.some((s) => s.kind === "pickup" || s.kind === "delivery"),
  );

/**
 * Eingabe, Ausgabe und Variablen einer Aufgabe, ruhig und getrennt:
 * - Eingabe: Kästchen je Wert; der nächste zu lesende ist markiert, gelesene sind abgehakt.
 * - Ausgabe: Zeilen wie auf einer Tafel; die neueste ist hervorgehoben und wird vorgelesen.
 * - Variablen: Name = Wert.
 */
export default function IoPanel({
  task,
  course = task,
  state,
  mode,
}: {
  /** Aufgabe samt gespielter Welt */
  task: Task;
  /** Aufgabe aus dem Kurs (mit ihren Anforderungen) */
  course?: Task;
  state: WorldState;
  /** Ansicht des Editors: bestimmt, wie Wahrheitswerte heißen */
  mode?: string;
}) {
  const log = useRef<HTMLOListElement>(null);
  /** Variablen, die schon einmal angezeigt wurden: erst Änderungen leuchten auf, nicht das erste Erscheinen. */
  const seen = useRef(new Set<string>());
  useEffect(() => {
    seen.current = new Set(Object.keys(state.variables));
  });
  const lines = state.output.length;
  useEffect(() => {
    const element = log.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [lines]);
  if (!ioPanelVisible(task, state, course)) return null;
  const inputs = task.inputs ?? [];
  const read = Math.min(state.inputIndex, inputs.length);
  const variables = Object.entries(state.variables);
  const writes = showsOutput(task, state, course);
  return (
    <section className="io-panel" aria-label="Eingabe und Ausgabe">
      {inputs.length > 0 && (
        <div className="io-box io-box--in">
          <h3 className="io-title">
            Eingabe
            <span className="io-count">
              {read} von {inputs.length} gelesen
            </span>
          </h3>
          <ol className="io-cells" aria-label="Eingaben der Reihe nach">
            {inputs.map((value, index) => {
              const status =
                index < read ? "gelesen" : index === read ? "als Nächstes" : "";
              const cls = `io-cell${index < read ? " is-read" : ""}${index === read ? " is-next" : ""}`;
              const tag =
                index === read ? (
                  <span className="io-cell__tag" aria-hidden="true">
                    als Nächstes
                  </span>
                ) : index < read ? (
                  <span className="io-cell__tag" aria-hidden="true">
                    ✓ gelesen
                  </span>
                ) : null;
              if (Array.isArray(value))
                return (
                  <li
                    key={index}
                    className={`${cls} io-cell--list`}
                    aria-label={`${index + 1}. Eingabe, eine Liste mit ${value.length} Werten: ${value.map((item) => show(item, mode)).join(", ") || "leer"}${status ? `, ${status}` : ""}`}
                  >
                    <ol className="io-items" aria-hidden="true">
                      {value.length === 0 ? (
                        <li className="io-item io-item--empty">leere Liste</li>
                      ) : (
                        value.map((item, at) => (
                          <li key={at} className="io-item">
                            {show(item, mode)}
                          </li>
                        ))
                      )}
                    </ol>
                    {tag}
                  </li>
                );
              return (
                <li
                  key={index}
                  className={cls}
                  aria-label={`${index + 1}. Eingabe: ${show(value, mode)}${status ? `, ${status}` : ""}`}
                >
                  <span className="io-cell__value">{show(value, mode)}</span>
                  {tag}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {writes && (
        <div className="io-box io-box--out" title="Das schreibt „gib … aus“.">
          <h3 className="io-title">
            Ausgabe
            {lines > 0 && (
              <span className="io-count">
                {lines} {lines === 1 ? "Zeile" : "Zeilen"}
              </span>
            )}
          </h3>
          <ol
            ref={log}
            className="io-lines"
            role="log"
            aria-label="Ausgabe"
            tabIndex={0}
          >
            {state.output.map((value, index) => (
              <li
                key={index}
                className={index === lines - 1 ? "is-latest" : undefined}
              >
                <span className="io-lines__no" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="io-lines__text">{show(value, mode)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {(variables.length > 0 || hasCargo(task)) && (
        <div className="io-box io-box--vars">
          <h3 className="io-title">Variablen</h3>
          <dl className="io-vars">
            {variables.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                {/* Neuer Schlüssel bei neuem Wert: kurzes Aufleuchten zeigt die Änderung. */}
                <dd
                  key={show(value)}
                  className={seen.current.has(name) ? "is-changed" : undefined}
                >
                  {Array.isArray(value) ? (
                    <ol
                      className="io-items"
                      aria-label={`Liste mit ${value.length} Werten`}
                    >
                      {value.length === 0 ? (
                        <li className="io-item io-item--empty">leere Liste</li>
                      ) : (
                        value.map((item, at) => (
                          <li key={at} className="io-item">
                            {show(item, mode)}
                          </li>
                        ))
                      )}
                    </ol>
                  ) : (
                    show(value, mode)
                  )}
                </dd>
              </div>
            ))}
            {hasCargo(task) && (
              <div>
                <dt>Gepäck</dt>
                <dd>{state.cargo ?? 0}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </section>
  );
}
