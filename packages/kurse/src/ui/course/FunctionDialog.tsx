import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { Button, Dialog, IconButton } from "./ds";
import {
  EXAMPLE_NAME,
  functionNameProblem,
  functionSignature,
  MAX_PARAMETERS,
  parameterProblems,
} from "../../course/functions";
import type { FunctionDialogRequest } from "./functionBlocks";

/**
 * „Neue Funktion anlegen“ / „Funktion bearbeiten“: Name, optional Parameter (je ein Name), Vorschau der Blöcke.
 * Die Namen folgen denselben Regeln wie Variablen und dürfen nicht mit Befehlen, Variablen oder anderen Funktionen
 * zusammenstoßen.
 */
export default function FunctionDialog({
  request,
  close,
}: {
  request: FunctionDialogRequest;
  close: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(request.initialName);
  const [params, setParams] = useState(request.initialParams);
  // Meldungen erscheinen erst, wenn dieses Feld bearbeitet wurde oder „Anlegen“ versucht wurde.
  const [nameTouched, setNameTouched] = useState(false);
  const [paramsTouched, setParamsTouched] = useState(false);
  const paramInputs = useRef<(HTMLInputElement | null)[]>([]);
  const nameProblem = functionNameProblem(
    name,
    request.otherFunctions,
    request.variables.filter((variable) => !request.initialParams.includes(variable)),
    request.blockLabel,
  );
  const problems = parameterProblems(params, name, request.otherFunctions);
  const paramProblem = problems.find((problem) => problem) ?? null;
  const invalid = !!(nameProblem ?? paramProblem);
  const shownName = nameTouched ? nameProblem : null;
  const shownParam = paramsTouched ? paramProblem : null;
  const finish = (value: { name: string; params: string[] } | null) => {
    close();
    request.done(value);
  };
  const submit = () => {
    setNameTouched(true);
    setParamsTouched(true);
    if (!invalid)
      finish({ name: name.trim(), params: params.map((param) => param.trim()) });
  };
  const edit = request.mode === "edit";
  const previewName = name.trim() && !nameProblem ? name.trim() : "name";
  const shownParams = params.map((param, i) => param.trim() || `p${i + 1}`);
  const nameHint = `${id}-name-hint`;
  const paramHint = `${id}-param-hint`;
  const enter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    submit();
  };
  return (
    <Dialog
      title={edit ? "Befehl bearbeiten" : "Neuen Befehl anlegen"}
      onClose={() => finish(null)}
      actions={
        <>
          <Button variant="ghost" onClick={() => finish(null)}>
            Abbrechen
          </Button>
          <Button
            variant="primary"
            type="submit"
            form={`${id}-form`}
            disabled={invalid}
          >
            {edit ? "Speichern" : "Anlegen"}
          </Button>
        </>
      }
    >
      <form
        id={`${id}-form`}
        className="function-dialog"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="function-dialog__group">
          <label className="ui-field">
            <span>Name des Befehls</span>
            <input
              data-autofocus=""
              value={name}
              maxLength={64}
              placeholder={`zum Beispiel ${EXAMPLE_NAME}`}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={shownName ? true : undefined}
              aria-describedby={nameHint}
              onKeyDown={enter}
              onChange={(event) => {
                setName(event.target.value);
                setNameTouched(true);
              }}
            />
          </label>
          <p
            id={nameHint}
            className={
              shownName ? "ui-field__hint ui-field__error" : "ui-field__hint"
            }
            role={shownName ? "alert" : undefined}
          >
            {shownName ||
              (nameTouched && !name.trim()
                ? "Gib dem Befehl einen Namen."
                : "Ein Wort ohne Leerzeichen, zum Beispiel ernte_schritt.")}
          </p>
        </div>
        {request.allowParams && (
          <fieldset className="function-dialog__params">
            <legend>Parameter</legend>
            <p className="ui-field__hint">
              Ein Wort oder eine Zahl, die du beim Aufruf einsetzt. Zum
              Beispiel n für die Zahl der Schritte.
            </p>
            {params.map((param, i) => (
              <div className="function-dialog__param" key={i}>
                <label className="ui-field">
                  <span className="function-dialog__sr">Parameter {i + 1}</span>
                  <input
                    ref={(node) => {
                      paramInputs.current[i] = node;
                    }}
                    value={param}
                    maxLength={64}
                    placeholder={`Parameter ${i + 1}, zum Beispiel n`}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={paramsTouched && problems[i] ? true : undefined}
                    aria-describedby={paramHint}
                    onKeyDown={enter}
                    onChange={(event) => {
                      setParams(
                        params.map((old, j) =>
                          j === i ? event.target.value : old,
                        ),
                      );
                      setParamsTouched(true);
                    }}
                  />
                </label>
                <IconButton
                  label={`Parameter ${i + 1} entfernen`}
                  onClick={() => {
                    setParams(params.filter((_, j) => j !== i));
                    window.setTimeout(
                      () =>
                        (paramInputs.current[Math.max(0, i - 1)] ?? undefined)?.focus(),
                      0,
                    );
                  }}
                >
                  <X size={18} aria-hidden="true" />
                </IconButton>
              </div>
            ))}
            <p
              id={paramHint}
              className={
                shownParam ? "ui-field__hint ui-field__error" : "function-dialog__sr"
              }
              role={shownParam ? "alert" : undefined}
            >
              {shownParam}
            </p>
            {params.length < MAX_PARAMETERS && (
              <Button
                variant="secondary"
                icon={<Plus size={18} aria-hidden="true" />}
                onClick={() => {
                  setParams([...params, ""]);
                  window.setTimeout(
                    () => paramInputs.current[params.length]?.focus(),
                    0,
                  );
                }}
              >
                Parameter hinzufügen
              </Button>
            )}
          </fieldset>
        )}
        <div
          className={
            "function-dialog__preview" +
            (invalid ? " function-dialog__preview--off" : "")
          }
          aria-label="Vorschau der Blöcke"
        >
          <span className="function-dialog__preview-title">
            {invalid ? "Die Vorschau erscheint, sobald alles stimmt" : "So sehen die Blöcke aus"}
          </span>
          <span className="function-dialog__block function-dialog__block--define">
            definiere <b>{previewName}</b>
            {shownParams.length > 0 && " mit "}
            {shownParams.map((param, i) => (
              <span key={i}>
                {i > 0 && " und "}
                <span className="function-dialog__chip">{param}</span>
              </span>
            ))}
          </span>
          <span className="function-dialog__block">
            rufe <b>{previewName}</b>
            {shownParams.map((param, i) => (
              <span key={i}>
                {" "}
                {param}: <span className="function-dialog__slot">1</span>
              </span>
            ))}
          </span>
          <span className="function-dialog__sr">
            {functionSignature(previewName, shownParams)}
          </span>
        </div>
        {edit && request.calls > 0 && (
          <p className="ui-field__hint">
            {request.calls === 1
              ? "Der Aufruf im Programm wird mit geändert."
              : `Die ${request.calls} Aufrufe im Programm werden mit geändert.`}
          </p>
        )}
      </form>
    </Dialog>
  );
}
