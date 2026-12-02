// Fenster mit eigener Adresse (UI-Plan P5, Verlauf einer Übung): Öffnen legt einen Eintrag im Browser-Verlauf an, Schließen
// geht ihn zurück. So schließt Browser-Zurück (auch die Wisch-Geste auf dem iPad) das Fenster, und ein geteilter Link öffnet
// es direkt. Ob das Fenster offen ist, steht allein in der Adresse.
import { useEffect, useRef } from "react";
import { navigate } from "@app/src/ui/router";

export function useUrlDialog(isOpen: boolean) {
  // nur ein selbst geöffnetes Fenster geht beim Schließen im Verlauf zurück; ein direkt geöffneter Link ersetzt die Adresse
  const pushed = useRef(false);
  useEffect(() => { if (!isOpen) pushed.current = false; }, [isOpen]);
  return {
    open(target: string) { pushed.current = true; navigate(target); },
    close(fallback: string) {
      if (pushed.current) { pushed.current = false; window.history.back(); } else navigate(fallback, { replace: true });
    },
  };
}
