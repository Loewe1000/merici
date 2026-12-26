// Brüche über 1: unechte Brüche (4/3) oder gemischte Zahlen (1 1/3). Legt die Lehrkraft nichts fest, wählt das Kind im Spiel.

/** Einstellung des Kurses für die Lehrkraft. Die ids stehen in der Datenbank: nie ändern */
export const BRUECHE = {
  id: "brueche",
  titel: "Brüche über 1",
  werte: [
    { id: "unecht", titel: "unechte Brüche", beispiel: "4/3" },
    { id: "gemischt", titel: "gemischte Zahlen", beispiel: "1 1/3" },
  ],
};

/**
 * Brüche über 1 in einem reinen Text umschreiben: „1 1/3“ ↔ „4/3“. Der Nenner bleibt, also auch jede Erweiterung.
 * Ohne art bleibt alles, wie es dasteht. Ganze Zahlen (auch 8/4), Dezimalzahlen und Prozent bleiben immer.
 */
export function schreibe(text, art) {
  if (!art) return text;
  return text.replace(/(?:(\d+) )?(\d+)\/(\d+)/g, (wie, g, z, n) => {
    if (art === "unecht") return g ? `${g * n + +z}/${n}` : wie;
    return g || +z < +n || z % n === 0 ? wie : `${Math.floor(z / n)} ${z % n}/${n}`;
  });
}

/**
 * Schreibweise in einem Spiel. art(): "unecht", "gemischt" oder undefined (nichts gewählt).
 * mehr(sichtbar): Eintrag hinter dem Fragezeichen, schaltet um und ruft dann neu(); leer, wenn die Lehrkraft festgelegt hat
 *   oder im Level nichts über 1 steht, das sich umschreiben lässt (sichtbar: true/false oder die Zahlen des Levels als Texte).
 */
export function baueSchreibweise(r, optionen, neu) {
  const gilt = (x) => (BRUECHE.werte.some((w) => w.id === x) ? x : undefined),
    fest = gilt(optionen.einstellungen?.[BRUECHE.id]),
    art = () => fest ?? gilt(r.lies()[BRUECHE.id]);
  return {
    art,
    mehr(sichtbar = true) {
      const da = Array.isArray(sichtbar) ? sichtbar.some((x) => schreibe(x, "unecht") !== schreibe(x, "gemischt")) : sichtbar;
      if (fest || !da) return [];
      const andere = art() === "unecht" ? "gemischt" : "unecht";
      const tu = () => {
        r.klang.tipp();
        r.merke({ [BRUECHE.id]: andere });
        if (!r.fuehrt()) r.karteZu(); // ein offener Tipp zeigt noch die alte Schreibweise
        neu();
      };
      return [{ text: andere === "unecht" ? "Unechte Brüche zeigen" : "Gemischte Zahlen zeigen", tu }];
    },
  };
}
