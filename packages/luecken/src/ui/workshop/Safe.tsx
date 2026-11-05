// Fehlergrenze für Teile der Werkstatt-Seite: Bricht die Darstellung eines Teils (Vorschau, visueller Editor, Prüfbericht) an
// einer kaputten Vorlage ab, bleibt der Rest der Seite (Kopf, JSON-Reiter, Prüfbericht) bedienbar.
import { useMemo, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { shapeErrors, type WorkshopTemplate } from "../../content/workshop/template";
import { formErrors } from "@app/src/content/workshop/validate";
import { ErrorBoundary, objectKey } from "@schule/kern/src/ui/ErrorBoundary";

export function Safe({ what, value, children, compact }: { /** Name des Teils für die Meldung, z. B. „Die Vorschau“ */ what: string; /** ändert sich der Inhalt, wird neu versucht */ value?: unknown; children: ReactNode; compact?: boolean }) {
  return (
    <ErrorBoundary
      where={"werkstatt-" + what}
      resetKey={objectKey(value)}
      fallback={() => (
        <div className={"notice notice-error ws-safe" + (compact ? " is-compact" : "")} role="alert">
          <TriangleAlert size={20} aria-hidden="true" />
          <p>{what} lässt sich mit dieser Fassung nicht anzeigen. Im JSON-Reiter lässt sich der Fehler beheben; der Prüfbericht nennt die Stelle.</p>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}

/** Formfehler der Vorlage (falscher Typ, null in Listen …): nie werfend */
export function useFormProblems(template: WorkshopTemplate | null): string[] {
  return useMemo(() => {
    if (!template) return [];
    try { return [...shapeErrors(template), ...formErrors(template)]; } catch (error) { return ["Der Aufbau der Vorlage lässt sich nicht lesen (" + (error instanceof Error ? error.message : String(error)) + ")."]; }
  }, [template]);
}

export function FormProblems({ problems, onJson, expert = true }: { problems: string[]; /** öffnet den JSON-Reiter (wechselt bei Bedarf in Experte) */ onJson?: () => void; expert?: boolean }) {
  if (!problems.length) return null;
  return (
    <div className="notice notice-error ws-form-problems" role="alert">
      <TriangleAlert size={20} aria-hidden="true" />
      <div>
        <strong>Diese Fassung hat Formfehler. {expert ? "Behebe sie im JSON-Reiter" : "Den JSON-Reiter gibt es in der Stufe Experte"}.</strong>
        {onJson && <> <button type="button" className="link-button" onClick={onJson}>{expert ? "Zum JSON-Reiter" : "In Experte zum JSON-Reiter"}</button></>}
        <ul>{problems.slice(0, 4).map((problem) => <li key={problem}>{problem}</li>)}</ul>
      </div>
    </div>
  );
}
