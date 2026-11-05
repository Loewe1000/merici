/** Kleine JSON-Helfer: kanonische Form, lesbare Ausgabe, Parser mit Zeilenangaben für Fehlermeldungen. */

/** JSON mit sortierten Schlüsseln, für Vergleiche. */
export function kanonisch(wert: unknown): string {
  const sortiert = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sortiert)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.entries(v as Record<string, unknown>)
              .filter(([, x]) => x !== undefined)
              .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
              .map(([k, x]) => [k, sortiert(x)]),
          )
        : v;
  return JSON.stringify(sortiert(wert));
}

/**
 * Lesbare JSON-Ausgabe: kurze Objekte und Listen stehen in einer Zeile; die Zeilen einer `karte`
 * stehen untereinander, damit man die Welt sieht.
 */
function einzeilig(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(einzeilig).join(", ")}]`;
  const eintraege = Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined);
  return eintraege.length ? `{ ${eintraege.map(([k, x]) => `${JSON.stringify(k)}: ${einzeilig(x)}`).join(", ")} }` : "{}";
}
export function lesbaresJson(wert: unknown, breite = 96): string {
  const ausgeben = (v: unknown, einzug: string, schluessel?: string): string => {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    const flach = JSON.stringify(v);
    const istKarte = schluessel === "karte";
    if (!istKarte && flach.length + einzug.length <= breite && einzug.length > 0) return einzeilig(v);
    const innen = einzug + "  ";
    if (Array.isArray(v)) {
      if (!v.length) return "[]";
      return `[\n${v.map((x) => innen + ausgeben(x, innen)).join(",\n")}\n${einzug}]`;
    }
    const eintraege = Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined);
    if (!eintraege.length) return "{}";
    return `{\n${eintraege
      .map(([k, x]) => `${innen}${JSON.stringify(k)}: ${ausgeben(x, innen, k)}`)
      .join(",\n")}\n${einzug}}`;
  };
  return ausgeben(wert, "") + "\n";
}

export class JsonSyntaxFehler extends Error {
  constructor(
    message: string,
    readonly zeile: number,
    readonly spalte: number,
  ) {
    super(message);
    this.name = "JsonSyntaxFehler";
  }
}

export interface GelesenJson {
  wert: unknown;
  /** Zeile (ab 1) des Werts je Pfad wie "runden[0].karte[2]"; "" ist die Wurzel */
  zeilen: Map<string, number>;
}

/** Liest JSON und merkt sich, in welcher Zeile jeder Wert beginnt. Wirft `JsonSyntaxFehler` mit Zeile und Spalte. */
export function jsonLesen(text: string): GelesenJson {
  const zeilen = new Map<string, number>();
  let i = 0;
  let zeile = 1;
  let zeilenStart = 0;
  const fehler = (meldung: string): never => {
    throw new JsonSyntaxFehler(meldung, zeile, i - zeilenStart + 1);
  };
  const leer = () => {
    for (;;) {
      const c = text[i];
      if (c === "\n") {
        zeile++;
        i++;
        zeilenStart = i;
      } else if (c === " " || c === "\t" || c === "\r") i++;
      else break;
    }
  };
  const zeichen = (c: string) => {
    leer();
    if (text[i] !== c)
      fehler(
        text[i] === undefined
          ? `Das Dokument endet zu früh, erwartet wurde „${c}“.`
          : `Erwartet wurde „${c}“, gefunden wurde „${text[i]}“.`,
      );
    i++;
  };
  const zeichenkette = (): string => {
    const start = i;
    i++;
    let ende = i;
    for (;;) {
      const c = text[ende];
      if (c === undefined || c === "\n") {
        i = ende;
        return fehler("Ein Text ist nicht mit „\"“ geschlossen.");
      }
      if (c === "\\") ende += 2;
      else if (c === '"') break;
      else ende++;
    }
    const roh = text.slice(start, ende + 1);
    i = ende + 1;
    try {
      return JSON.parse(roh) as string;
    } catch {
      i = start;
      return fehler("Ungültiges Zeichen in einem Text (Anführungszeichen im Text mit \\\" schreiben, Zeilenumbruch mit \\n).");
    }
  };
  const wert = (pfad: string): unknown => {
    leer();
    zeilen.set(pfad, zeile);
    const c = text[i];
    if (c === "{") {
      i++;
      const objekt: Record<string, unknown> = {};
      leer();
      if (text[i] === "}") {
        i++;
        return objekt;
      }
      for (;;) {
        leer();
        if (text[i] !== '"') fehler(`Hier muss ein Feldname in Anführungszeichen stehen${text[i] === "}" ? " (nach dem letzten Eintrag steht ein überzähliges Komma)" : ""}.`);
        const schluessel = zeichenkette();
        zeichen(":");
        objekt[schluessel] = wert(pfad ? `${pfad}.${schluessel}` : schluessel);
        leer();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "}") {
          i++;
          return objekt;
        }
        fehler(text[i] === undefined ? "Das Dokument endet zu früh." : `Erwartet wurde „,“ oder „}“, gefunden wurde „${text[i]}“ (fehlt ein Komma?).`);
      }
    }
    if (c === "[") {
      i++;
      const liste: unknown[] = [];
      leer();
      if (text[i] === "]") {
        i++;
        return liste;
      }
      for (;;) {
        liste.push(wert(`${pfad}[${liste.length}]`));
        leer();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "]") {
          i++;
          return liste;
        }
        fehler(text[i] === undefined ? "Das Dokument endet zu früh." : `Erwartet wurde „,“ oder „]“, gefunden wurde „${text[i]}“ (fehlt ein Komma?).`);
      }
    }
    if (c === '"') return zeichenkette();
    const treffer = /^(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.exec(text.slice(i, i + 40));
    if (treffer) {
      i += treffer[0].length;
      return JSON.parse(treffer[0]);
    }
    return fehler(c === undefined ? "Das Dokument endet zu früh." : `Unerwartetes Zeichen „${c}“ (Texte stehen in Anführungszeichen, Kommentare sind nicht erlaubt).`);
  };
  const ergebnis = wert("");
  leer();
  if (i < text.length) fehler("Nach dem Dokument steht noch etwas.");
  return { wert: ergebnis, zeilen };
}

/** Zeile zu einem Pfad; fehlt der Pfad, die nächste Ebene darüber. */
export function zeileZu(zeilen: Map<string, number>, pfad: string): number | undefined {
  let rest = pfad;
  for (;;) {
    const hit = zeilen.get(rest);
    if (hit !== undefined) return hit;
    if (!rest) return undefined;
    const schnitt = Math.max(rest.lastIndexOf("."), rest.lastIndexOf("["));
    rest = schnitt > 0 ? rest.slice(0, schnitt) : "";
  }
}
