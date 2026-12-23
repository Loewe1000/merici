// „Euer Kapitel gerade“ für Kinder: holt die Kapitel im Blick der eigenen Klassen einmal; bei Fehlern still leer.
// In der Kindersicht der Lehrkraft („So sieht es ein Kind“) gibt KlassenKapitelVorschau die Klasse vor: Dann kommt das
// Kapitel im Blick dieser Klasse über die Lehrkraft-Route.
import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from "react";
import { apiRequest } from "@app/src/api";
import type { Klassenkapitel } from "../../shared/klassenkapitel";

const VorschauKlasse = createContext<string | null>(null);

/** Kindersicht einer Klasse: „Euer Kapitel“ zeigt das Kapitel im Blick dieser Klasse */
export function KlassenKapitelVorschau({ classId, children }: { classId: string; children: ReactNode }) {
  return createElement(VorschauKlasse.Provider, { value: classId }, children);
}

/** aktiv = false (Vorschau, Beispielkind): nichts laden, leere Liste; innerhalb von KlassenKapitelVorschau immer die Klasse der Vorschau */
export function useKlassenKapitel(aktiv: boolean): Klassenkapitel[] {
  const vorschau = useContext(VorschauKlasse);
  const url = vorschau ? `/api/classes/${encodeURIComponent(vorschau)}/klassenkapitel` : aktiv ? "/api/me/klassenkapitel" : null;
  const [stand, setStand] = useState<{ url: string; liste: Klassenkapitel[] } | null>(null);
  useEffect(() => {
    if (!url) return;
    let weg = false;
    apiRequest<{ kapitel: Klassenkapitel[] }>("GET", url)
      .then((antwort) => { if (!weg) setStand({ url, liste: antwort.kapitel ?? [] }); })
      .catch(() => { /* ohne diesen Hinweis geht alles andere weiter */ });
    return () => { weg = true; };
  }, [url]);
  return url && stand?.url === url ? stand.liste : [];
}
