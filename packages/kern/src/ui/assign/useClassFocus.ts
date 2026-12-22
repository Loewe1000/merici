// „Aufgaben“ aus einer Klasse geöffnet: das Kapitel im Blick dieser Klasse (Schlüssel wie im Lernstand). Ohne Ergebnis
// (lädt noch, Fehler, keine Klasse) null, die Seite bleibt dann, wie sie ist.
import { useEffect, useState } from "react";
import { lernstandApi } from "../lernstand/api";

export function useClassFocus(classId: string | null): { classId: string; key: string | null } | null {
  const [focus, setFocus] = useState<{ classId: string; key: string | null } | null>(null);
  useEffect(() => {
    if (!classId) return;
    let live = true;
    lernstandApi.classLernstand(classId, "woche")
      .then((data) => { if (live) setFocus({ classId, key: data.focus?.key ?? data.currentChapter }); })
      .catch(() => { /* ohne Stand: Kapitelübersicht wie sonst */ });
    return () => { live = false; };
  }, [classId]);
  return focus && focus.classId === classId ? focus : null;
}
