import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { Button, Dialog, IconButton } from "./ds";
import {
  functionNameProblem,
  MAX_PARAMETERS,
  nameAus,
  parameterProblems,
  teileVon,
  type NamePart,
} from "../../course/functions";
import { cleanName } from "../../course/variables";
import type { FunctionDialogRequest } from "./functionBlocks";

/** Ein Baustein der Zeile: ein Stück Name oder eine Eingabe (Parameter). */
type Piece = { param: boolean; value: string };

const toParts = (pieces: readonly Piece[]): NamePart[] =>
  pieces.map((piece) => (piece.param ? { param: piece.value } : { text: piece.value }));
/** Wo Text und wo Eingaben stehen (ohne die Namen der Eingaben). */
const shape = (pieces: readonly Piece[]) =>
  pieces
    .map((piece) => (piece.param ? "[]" : nameAus(toParts([piece]))))
    .filter(Boolean)
    .join(" ");

function initialPieces(name: string, params: readonly string[]): Piece[] {
  const pieces = teileVon(name, params).map((part) =>
    "param" in part ? { param: true, value: part.param } : { param: false, value: part.text },
  );
  return pieces.length && !pieces[0].param ? pieces : [{ param: false, value: "" }, ...pieces];
}

/**
 * „Neuen Befehl anlegen“ / „Befehl bearbeiten“: eine Zeile aus Bausteinen (Text und Eingaben), die sich wie der
 * fertige Block liest, darunter die Vorschau. Heraus kommen Bezeichner und Parameternamen.
 */
export default function FunctionDialog({
  request,
  close,
}: {
  request: FunctionDialogRequest;
  close: () => void;
}) {
  const id = useId();
  const [initial] = useState(() => initialPieces(request.initialName, request.initialParams));
  const [pieces, setPieces] = useState(initial);
  // Meldungen erscheinen erst, wenn dieses Feld bearbeitet wurde oder „Anlegen“ versucht wurde.
  const [nameTouched, setNameTouched] = useState(false);
  const [paramsTouched, setParamsTouched] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const params = pieces.filter((piece) => piece.param).map((piece) => cleanName(piece.value));
  // Unverändert gebaute Befehle behalten ihren Bezeichner (auch ältere aus Python oder JavaScript).
  const name =
    request.initialName && shape(pieces) === shape(initial)
      ? request.initialName
      : nameAus(toParts(pieces));
  const hasText = pieces.some((piece) => !piece.param && /[^\s_]/.test(piece.value));
  const nameProblem = functionNameProblem(
    hasText ? name : "",
    request.otherFunctions,
    request.variables.filter((variable) => !request.initialParams.includes(variable)),
    request.blockLabel,
  );
  const problems = parameterProblems(params, name, request.otherFunctions);
  const paramProblem = problems.find((problem) => problem) ?? null;
  const invalid = !!(nameProblem ?? paramProblem);
  const shownName = nameTouched ? nameProblem : null;
  const shownParam = paramsTouched ? paramProblem : null;
  const withParams = request.allowParams || request.initialParams.length > 0;
  const finish = (value: { name: string; params: string[] } | null) => {
    close();
    request.done(value);
  };
  const submit = () => {
    setNameTouched(true);
    setParamsTouched(true);
    if (!invalid) finish({ name, params });
  };
  const focus = (index: number) =>
    window.setTimeout(() => inputs.current[index]?.focus(), 0);
  const add = (param: boolean) => {
    setPieces([...pieces, { param, value: "" }]);
    focus(pieces.length);
  };
  const enter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    submit();
  };
  const hint = `${id}-hint`;
  const edit = request.mode === "edit";
  let paramIndex = 0;
  return (
    <Dialog
      title={edit ? "Befehl bearbeiten" : "Neuen Befehl anlegen"}
      onClose={() => finish(null)}
      actions={
        <>
          <Button variant="ghost" onClick={() => finish(null)}>
            Abbrechen
          </Button>
          <Button variant="primary" type="submit" form={`${id}-form`} disabled={invalid}>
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
        <div className="function-dialog__row">
          {pieces.map((piece, i) => {
            const n = piece.param ? paramIndex++ : -1;
            const label = piece.param ? `Eingabe ${n + 1}` : i ? "Weiterer Text" : "Name";
            const wrong = piece.param ? paramsTouched && !!problems[n] : !!shownName;
            return (
              <div
                className={
                  "function-dialog__piece" + (piece.param ? " function-dialog__piece--param" : "")
                }
                key={i}
              >
                <label className="ui-field">
                  <span>{label}</span>
                  <input
                    ref={(node) => {
                      inputs.current[i] = node;
                    }}
                    data-autofocus={i ? undefined : ""}
                    value={piece.value}
                    maxLength={64}
                    placeholder={
                      piece.param ? "zum Beispiel n" : i ? "" : "zum Beispiel laufe zum Baum"
                    }
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={wrong ? true : undefined}
                    aria-describedby={hint}
                    onKeyDown={enter}
                    onChange={(event) => {
                      setPieces(
                        pieces.map((old, j) =>
                          j === i ? { ...old, value: event.target.value } : old,
                        ),
                      );
                      (piece.param ? setParamsTouched : setNameTouched)(true);
                    }}
                  />
                </label>
                {i > 0 && (
                  <IconButton
                    label={`${label} entfernen`}
                    onClick={() => {
                      setPieces(pieces.filter((_, j) => j !== i));
                      focus(i - 1);
                    }}
                  >
                    <X size={18} aria-hidden="true" />
                  </IconButton>
                )}
              </div>
            );
          })}
        </div>
        {withParams && (
          <div className="function-dialog__add">
            {params.length < MAX_PARAMETERS && (
              <Button
                variant="secondary"
                icon={<Plus size={18} aria-hidden="true" />}
                onClick={() => add(true)}
              >
                Eingabe
              </Button>
            )}
            {params.length > 0 && (
              <Button
                variant="secondary"
                icon={<Plus size={18} aria-hidden="true" />}
                onClick={() => add(false)}
              >
                Text
              </Button>
            )}
          </div>
        )}
        <p
          id={hint}
          className={
            shownName || shownParam ? "ui-field__hint ui-field__error" : "ui-field__hint"
          }
          role={shownName || shownParam ? "alert" : undefined}
        >
          {shownName ||
            shownParam ||
            (withParams
              ? "Eine Eingabe ist ein Parameter: Beim Aufruf setzt du dafür einen Wert ein."
              : "Du darfst auch mehrere Wörter schreiben.")}
        </p>
        <div
          className={"function-dialog__preview" + (invalid ? " function-dialog__preview--off" : "")}
          aria-label="Vorschau des Blocks"
        >
          <span className="function-dialog__preview-title">
            {invalid ? "Die Vorschau erscheint, sobald alles stimmt" : "So sieht der Block aus"}
          </span>
          {!invalid && (
            <>
              <span className="function-dialog__block">
                {teileVon(name, params).map((part, i) =>
                  "text" in part ? (
                    <span key={i}>{part.text}</span>
                  ) : (
                    <span key={i}>
                      {part.marke && `${part.param}: `}
                      <span className="function-dialog__slot">{part.param}</span>
                    </span>
                  ),
                )}
              </span>
              <span className="function-dialog__code">
                In Python: <code>{`${name}(${params.join(", ")})`}</code>
              </span>
            </>
          )}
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
