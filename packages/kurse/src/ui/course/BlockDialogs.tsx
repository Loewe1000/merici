import { useState } from "react";
import { Button, ConfirmDialog, Dialog } from "./ds";
import { cleanName, variableNameProblem } from "../../course/variables";
import FunctionDialog from "./FunctionDialog";
import type { FunctionDialogRequest } from "./functionBlocks";

/** Dialoge, die Blockly über Blockly.dialog anfordert: Variablenname, Rückfrage, Hinweis. */
export type BlockDialogRequest =
  | {
      kind: "name";
      title: string;
      initial: string;
      /** schon vergebene Namen (beim Umbenennen ohne den alten) */
      taken: string[];
      confirmLabel: string;
      done: (name: string | null) => void;
    }
  | ({ kind: "function" } & FunctionDialogRequest)
  | { kind: "confirm"; text: string; done: (ok: boolean) => void }
  | { kind: "alert"; text: string; done: () => void };

function NameDialog({
  request,
  close,
}: {
  request: Extract<BlockDialogRequest, { kind: "name" }>;
  close: () => void;
}) {
  const [name, setName] = useState(request.initial);
  const [touched, setTouched] = useState(false);
  const problem = variableNameProblem(name, request.taken);
  const shown = touched && problem ? problem : "";
  const finish = (value: string | null) => {
    close();
    request.done(value);
  };
  return (
    <Dialog
      title={request.title}
      onClose={() => finish(null)}
      actions={
        <>
          <Button variant="ghost" onClick={() => finish(null)}>
            Abbrechen
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="variable-name-form"
            onClick={() => setTouched(true)}
          >
            {request.confirmLabel}
          </Button>
        </>
      }
    >
      <form
        id="variable-name-form"
        onSubmit={(event) => {
          event.preventDefault();
          setTouched(true);
          if (!problem) finish(cleanName(name));
        }}
      >
        <label className="ui-field">
          <span>Name der Variable</span>
          <input
            data-autofocus=""
            value={name}
            maxLength={64}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={shown ? true : undefined}
            aria-describedby="variable-name-hint"
            onChange={(event) => {
              setName(event.target.value);
              setTouched(true);
            }}
          />
        </label>
        <p
          id="variable-name-hint"
          className={shown ? "ui-field__hint ui-field__error" : "ui-field__hint"}
          role={shown ? "alert" : undefined}
        >
          {shown ||
            "Buchstaben, Ziffern und Unterstriche, zum Beispiel summe oder anzahl_2."}
        </p>
      </form>
    </Dialog>
  );
}

export default function BlockDialogs({
  request,
  close,
}: {
  request: BlockDialogRequest | null;
  close: () => void;
}) {
  if (!request) return null;
  if (request.kind === "name")
    return <NameDialog request={request} close={close} />;
  if (request.kind === "function")
    return <FunctionDialog request={request} close={close} />;
  if (request.kind === "confirm")
    return (
      <ConfirmDialog
        title={/^Den Befehl/.test(request.text) ? "Befehl löschen" : "Variable löschen"}
        text={request.text}
        confirmLabel={/^Den Befehl/.test(request.text) ? "Befehl löschen" : "Variable löschen"}
        danger
        onConfirm={() => {
          close();
          request.done(true);
        }}
        onCancel={() => {
          close();
          request.done(false);
        }}
      />
    );
  return (
    <Dialog
      title="Hinweis"
      onClose={() => {
        close();
        request.done();
      }}
      actions={
        <Button
          variant="primary"
          data-autofocus=""
          onClick={() => {
            close();
            request.done();
          }}
        >
          Verstanden
        </Button>
      }
    >
      <p className="ui-dialog__text">{request.text}</p>
    </Dialog>
  );
}
