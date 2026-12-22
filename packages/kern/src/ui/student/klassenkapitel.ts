// „Euer Kapitel gerade“ für Kinder: holt die Kapitel im Blick der eigenen Klassen einmal; bei Fehlern still leer
import { useEffect, useState } from "react";
import { apiRequest } from "@app/src/api";
import type { Klassenkapitel } from "../../shared/klassenkapitel";

/** aktiv = false (Vorschau, Beispielkind): nichts laden, leere Liste */
export function useKlassenKapitel(aktiv: boolean): Klassenkapitel[] {
  const [liste, setListe] = useState<Klassenkapitel[]>([]);
  useEffect(() => {
    if (!aktiv) return;
    let weg = false;
    apiRequest<{ kapitel: Klassenkapitel[] }>("GET", "/api/me/klassenkapitel")
      .then((antwort) => { if (!weg) setListe(antwort.kapitel ?? []); })
      .catch(() => { /* ohne diesen Hinweis geht alles andere weiter */ });
    return () => { weg = true; };
  }, [aktiv]);
  return aktiv ? liste : [];
}
