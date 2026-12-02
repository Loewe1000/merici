// Helfer für Kapitel 7.1–7.6 (Brüche). Brüche werden immer als ganzzahlige Zähler/Nenner-Paare gerechnet,
// Vergleiche über Kreuzprodukte – nie über Kommazahlen.

import type { Content, FigureItem, FracInline, Mistake, NumberGap, Pt, Rng, Task } from "../types";
import { mistake, num as baseNum, pick, randInt, sel } from "./util-k1a";

export {
  choice, fmt, LETTERS, mistake, multiChoice, NAMES, pick, randInt, sample, sel, shuffle, sortContent, step, text,
} from "./util-k1a";

/** Zahlenlücke; Fehlerhinweise mit Kommazahlen (bei ganzzahliger Antwort) werden weggelassen – die tippt kein Kind. */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const mistakes = extra.mistakes?.filter((item) => !Number.isInteger(answer) || Number.isInteger(item.value));
  return baseNum(answer, { ...extra, mistakes });
}

export type Draft = Omit<Task, "blockId" | "level" | "key">;

// ---------------------------------------------------------------------------
// Rechnen mit Brüchen

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
export const coprime = (a: number, b: number) => gcd(a, b) === 1;
export function reduce(n: number, d: number): [number, number] {
  const g = gcd(n, d);
  return [n / g, d / g];
}
/** Vorzeichen von n1/d1 − n2/d2 */
export const cmpFrac = (n1: number, d1: number, n2: number, d2: number) => Math.sign(n1 * d2 - n2 * d1);
export const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
/** Teiler > 1 von n */
export const divisorsAbove1 = (n: number) => range(2, n).filter((t) => n % t === 0);

/** Relationszeichen als Auswahl */
export const REL = ["<", ">", "="];
export const relOf = (c: number) => (c < 0 ? "<" : c > 0 ? ">" : "=");
export const relSel = (c: number) => sel(REL, c < 0 ? 0 : c > 0 ? 1 : 2);

// ---------------------------------------------------------------------------
// Schreibweisen im Fließtext (Anweisungen, Auswahl, Lösungsweg)

export const fs = (n: number, d: number) => `${n}/${d}`;
/** gemischte Zahl als Text: „2 1/4“ (ohne Bruchteil: „2“) */
export const ms = (w: number, n: number, d: number) => (n === 0 ? `${w}` : w === 0 ? fs(n, d) : `${w} ${n}/${d}`);
/** Bruch als TeX (für $…$ in Erklärungen und Lösungswegen): \frac{3}{4} */
export const ft = (n: number | string, d: number | string) => `\\frac{${n}}{${d}}`;
/** gemischte Zahl als TeX mit schmalem Leerzeichen: 2\,\frac{1}{4} (als Text „2 1/4“, nicht „21/4“; ohne Bruchteil: „2“) */
export const mt = (w: number, n: number, d: number) => (n === 0 ? `${w}` : w === 0 ? ft(n, d) : `${w}\\,${ft(n, d)}`);

export const DEN_WORD: Record<number, string> = {
  2: "Halbe", 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 7: "Siebtel", 8: "Achtel", 9: "Neuntel",
  10: "Zehntel", 11: "Elftel", 12: "Zwölftel", 14: "Vierzehntel", 18: "Achtzehntel", 15: "Fünfzehntel", 16: "Sechzehntel", 20: "Zwanzigstel", 24: "Vierundzwanzigstel",
  25: "Fünfundzwanzigstel", 100: "Hundertstel", 1000: "Tausendstel",
};

// ---------------------------------------------------------------------------
// Brüche im Inhalt (mit und ohne Lücken)

type Piece = number | NumberGap;

export const F = (n: Piece, d: Piece, whole?: Piece): FracInline => ({ frac: whole === undefined ? { num: n, den: d } : { whole, num: n, den: d } });

export const SWAP_NUM = "Zähler und Nenner vertauscht? Der Zähler steht oben.";
export const SWAP_DEN = "Zähler und Nenner vertauscht? Der Nenner steht unten.";

/** Bruch mit Lücken in Zähler und Nenner; Vertauschen wird immer abgefangen. */
export function fracGap(n: number, d: number, extra: { num?: Mistake[]; den?: Mistake[] } = {}): FracInline {
  return F(
    num(n, { mistakes: [...(extra.num ?? []), mistake(d, SWAP_NUM)] }),
    num(d, { mistakes: [...(extra.den ?? []), mistake(n, SWAP_DEN)] }),
  );
}

/** Gemischte Zahl mit Lücken für Ganze, Zähler, Nenner. */
export function mixedGap(w: number, n: number, d: number, extra: { whole?: Mistake[]; num?: Mistake[]; den?: Mistake[] } = {}): FracInline {
  return F(
    num(n, { mistakes: [...(extra.num ?? []), mistake(d, SWAP_NUM)] }),
    num(d, { mistakes: [...(extra.den ?? []), mistake(n, SWAP_DEN)] }),
    num(w, { mistakes: extra.whole }),
  );
}

/** Fehlerhinweise „noch nicht vollständig gekürzt“ für jede Zwischenstufe von n/d. */
export function notFullyReduced(n: number, d: number): { num: Mistake[]; den: Mistake[] } {
  const g = gcd(n, d);
  const steps = divisorsAbove1(g).filter((t) => t < g).map((t) => g / t);
  const message = "Das kannst du noch weiter kürzen.";
  return {
    num: [mistake(n, message), ...steps.map((s) => mistake(s * (n / g), message))],
    den: [mistake(d, message), ...steps.map((s) => mistake(s * (d / g), message))],
  };
}

// ---------------------------------------------------------------------------
// Zeichnungen (Koordinaten in Kästchen, y nach unten)

export const poly = (points: Pt[], filled = false, color: "accent" | "muted" = "accent"): FigureItem =>
  filled ? { k: "polygon", points, fill: true, color } : { k: "polygon", points };

export const fig = (width: number, height: number, items: FigureItem[], grid = false): Content => ({ t: "figure", width, height, grid, items });

/** Rechteck in n Streifen (dir "v": nebeneinander). widths = eigene (ungleiche) Breiten, Summe = w bzw. h. */
export function rectStrips(x: number, y: number, w: number, h: number, n: number, shaded: readonly number[], dir: "v" | "h" = "v", widths?: number[]): FigureItem[] {
  const total = dir === "v" ? w : h;
  const sizes = widths ?? Array.from({ length: n }, () => total / n);
  const items: FigureItem[] = [];
  let pos = 0;
  sizes.forEach((size, i) => {
    const a = pos;
    const b = pos + size;
    pos = b;
    const points: Pt[] = dir === "v"
      ? [[x + a, y], [x + b, y], [x + b, y + h], [x + a, y + h]]
      : [[x, y + a], [x + w, y + a], [x + w, y + b], [x, y + b]];
    items.push(poly(points, shaded.includes(i)));
  });
  return items;
}

/** Rechteck als cols × rows gleich große Zellen; Index = Zeile · cols + Spalte */
export function rectCells(x: number, y: number, w: number, h: number, cols: number, rows: number, shaded: readonly number[]): FigureItem[] {
  const cw = w / cols;
  const ch = h / rows;
  const items: FigureItem[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = x + c * cw;
      const y0 = y + r * ch;
      items.push(poly([[x0, y0], [x0 + cw, y0], [x0 + cw, y0 + ch], [x0, y0 + ch]], shaded.includes(r * cols + c)));
    }
  }
  return items;
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** Kreis in n Sektoren (ab 12 Uhr im Uhrzeigersinn); weights = ungleich große Sektoren */
export function circleParts(cx: number, cy: number, r: number, n: number, shaded: readonly number[], weights?: number[]): FigureItem[] {
  const w = weights ?? Array.from({ length: n }, () => 1);
  const sum = w.reduce((a, b) => a + b, 0);
  const items: FigureItem[] = [];
  let start = 0;
  w.forEach((weight, i) => {
    const end = start + weight / sum;
    const segments = Math.max(2, Math.ceil((end - start) * 48));
    const points: Pt[] = n > 1 ? [[cx, cy]] : [];
    for (let s = 0; s <= segments; s++) {
      const angle = (start + ((end - start) * s) / segments) * 2 * Math.PI - Math.PI / 2;
      points.push([round3(cx + r * Math.cos(angle)), round3(cy + r * Math.sin(angle))]);
    }
    if (n === 1) points.pop();
    items.push(poly(points, shaded.includes(i)));
    start = end;
  });
  return items;
}

/** Umriss eines zusammenhängenden Kästchen-Gebiets ohne Löcher (Zellen = linke obere Ecken). */
export function outline(cells: readonly Pt[]): Pt[] {
  const key = (p: Pt) => p[0] + "," + p[1];
  const has = new Set(cells.map(key));
  const edges = new Map<string, Pt>();
  for (const [x, y] of cells) {
    // Kanten im Uhrzeigersinn (Bildschirm): oben, rechts, unten, links – nur Außenkanten
    if (!has.has(key([x, y - 1]))) edges.set(key([x, y]), [x + 1, y]);
    if (!has.has(key([x + 1, y]))) edges.set(key([x + 1, y]), [x + 1, y + 1]);
    if (!has.has(key([x, y + 1]))) edges.set(key([x + 1, y + 1]), [x, y + 1]);
    if (!has.has(key([x - 1, y]))) edges.set(key([x, y + 1]), [x, y]);
  }
  const startKey = edges.keys().next().value as string;
  const [sx, sy] = startKey.split(",").map(Number);
  const path: Pt[] = [[sx, sy]];
  let current: Pt = [sx, sy];
  for (let guard = 0; guard < 4 * cells.length + 4; guard++) {
    const next = edges.get(key(current));
    if (!next || key(next) === startKey) break;
    path.push(next);
    current = next;
  }
  // Ecken auf geraden Stücken entfernen
  return path.filter((p, i) => {
    const a = path[(i - 1 + path.length) % path.length];
    const b = path[(i + 1) % path.length];
    return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
  });
}

/** Zellen eines Rechtecks */
export function rectCellList(x: number, y: number, w: number, h: number): Pt[] {
  const cells: Pt[] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) cells.push([x + c, y + r]);
  return cells;
}

/** L-Figur: Rechteck a × b plus angesetztes Rechteck – zusammenhängend, ohne Löcher */
export function lShape(rng: Rng): Pt[] {
  const w1 = randInt(rng, 3, 7);
  const h1 = randInt(rng, 2, 4);
  const w2 = randInt(rng, 2, w1 - 1);
  const h2 = randInt(rng, 1, 3);
  const alignRight = rng() < 0.5;
  const cells = rectCellList(0, 0, w1, h1);
  cells.push(...rectCellList(alignRight ? w1 - w2 : 0, h1, w2, h2));
  return cells;
}

export const ptKey = (p: Pt) => p[0] + "," + p[1];

/** zufällige Zerlegung von n in `parts` ganze Zahlen ≥ 1, nicht alle gleich, größte ≥ 2 · kleinste */
export function unequalParts(rng: Rng, total: number, parts: number): number[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const values = Array.from({ length: parts }, () => 1);
    for (let i = parts; i < total; i++) values[randInt(rng, 0, parts - 1)]++;
    if (Math.max(...values) >= 2 * Math.min(...values)) return values;
  }
  return [total - parts + 1, ...Array.from({ length: parts - 1 }, () => 1)];
}

export const pickCoprime = (rng: Rng, n: number, min = 1, max = n - 1) => pick(rng, range(min, max).filter((m) => coprime(m, n)));

// ---------------------------------------------------------------------------
// Fehlerarten (Kapitel 7.1–7.6): Jede Fehlerart hat Stichwort (fließt in den Lernstand), Warum, Regel, nächsten Handgriff
// und eine Zeile für den Lösungsweg. Die Generatoren setzen die Fehlerart direkt an der Stelle, an der sie den Fehlerwert
// erzeugen – nichts wird aus dem Meldungstext geraten. Alle Texte kommen ohne Zahlen der Aufgabe aus (nichts verrät die Lösung).

export interface Kind {
  tag: string;
  why: string;
  rule?: string;
  next: string;
  short: string;
}
const k = (tag: string, why: string, rule: string | undefined, next: string, short: string): Kind => ({ tag, why, ...(rule ? { rule } : {}), next, short });

export const KA = {
  // ---- Zählen im Bild, Zähler und Nenner ----
  "weisse-gezaehlt": k("Weiße Teile gezählt", "Du hast die weißen Teile gezählt statt der gefärbten.", "Der Zähler zählt die Teile, nach denen gefragt ist. Der Nenner zählt alle gleich großen Teile.", "Zähle im Bild noch einmal nur die Teile, nach denen gefragt ist.", "Gefragt sind die anderen Teile."),
  "gefaerbt-gezaehlt": k("Gefärbte gezählt", "Du hast die gefärbten Teile gezählt, hier sind aber die weißen gefragt.", "Der Zähler zählt die Teile, nach denen gefragt ist.", "Lies noch einmal, welche Teile in dieser Zeile gemeint sind, und zähle nur diese.", "Hier zählen die weißen Teile."),
  "nenner-teilmenge": k("Nenner zählt zu wenig", "Im Nenner steht nur ein Teil der Stücke. Der Nenner zählt aber alle gleich großen Teile des Ganzen.", "Der Nenner gibt an, in wie viele gleich große Teile das Ganze geteilt ist.", "Zähle alle Teile des Ganzen zusammen, egal ob gefärbt oder nicht.", "Im Nenner stehen alle Teile des Ganzen."),
  "nenner-seite": k("Seite statt Fläche", "Du hast nur die Kästchen einer Seite gezählt, das Spielfeld hat aber viele Kästchen mehr.", "Der Nenner zählt alle Kästchen des ganzen Spielfelds.", "Rechne aus, wie viele Kästchen das ganze Spielfeld hat.", "Im Nenner stehen alle Kästchen des Spielfelds."),
  "nenner-ohne-flaeche": k("Nenner zu klein", "Du hast die Kästchen der Fläche selbst nicht mitgezählt.", "Zum Ganzen gehören auch die Kästchen der Fläche, nach der gefragt ist.", "Zähle alle Kästchen des Spielfelds, auch die der farbigen Fläche.", "Zum Nenner gehören auch die Kästchen der Fläche."),
  "trennlinien": k("Linien gezählt", "Du hast die Trennlinien gezählt statt der Teile.", "Zähle die Teile, in die das Ganze zerlegt ist – nicht die Linien dazwischen.", "Zähle noch einmal die Flächen zwischen den Linien.", "Zu zählen sind die Teile, nicht die Trennlinien."),
  "kinder-gezaehlt": k("Personen gezählt", "Du hast die Personen gezählt statt der Teile.", "In der Tabelle steht, wie viele Teile jede Person bekommt. Die Summe zählt Teile, nicht Personen.", "Addiere die Teile aller Personen.", "Es zählen die Teile, nicht die Personen."),
  "stuecke-ungleich": k("Ungleiche Stücke gezählt", "Du hast die Stücke gezählt, obwohl sie unterschiedlich groß sind.", "Nur gleich große Teile darf man zählen. Sind sie ungleich groß, teilt man die Figur zuerst in lauter gleich große kleine Stücke.", "Überlege, in wie viele Stücke von der Größe des kleinsten Stücks sich die ganze Figur zerlegen lässt.", "Die Stücke sind nicht gleich groß und dürfen nicht einfach gezählt werden."),
  "teile-statt-anzahl": k("Rechnung vertauscht", "Du hast die Anzahl der Kästchen als Größe eines Teils eingetragen.", "Ein Teil ist die Gesamtzahl der Kästchen geteilt durch die Zahl der Teile.", "Teile die Gesamtzahl der Kästchen gleichmäßig auf die Teile auf.", "Ein Teil ist die Gesamtzahl geteilt durch den Nenner."),
  "rest-statt-teil": k("Rest statt Teil", "Du hast ausgerechnet, wie viele Kästchen übrig bleiben, gefragt ist aber ein einzelner Teil.", "Ein Teil ist ein Nenner-tel des Ganzen.", "Teile das Ganze in gleich große Teile und nimm nur einen davon.", "Gesucht ist ein Teil, nicht der Rest."),
  "zaehler-personen": k("Personen im Zähler", "Du hast die Anzahl der Personen in den Zähler geschrieben.", "Ein einzelner Anteil hat im Zähler die Teile, die eine Person bekommt.", "Frage dich: Wie viele Teile bekommt eine einzelne Person?", "Der Zähler zählt die Teile einer Person."),
  "nur-ein-kind": k("Nur ein Teil", "Du hast den Anteil von einer Person eingetragen, gefragt sind aber mehrere.", "Mehrere Personen bekommen zusammen so viele Teile wie alle einzeln.", "Überlege, wie viele Teile alle genannten Personen zusammen bekommen.", "Gefragt ist der Anteil aller genannten Personen."),
  "nur-eine-person": k("Nur ein Anteil", "Du hast nur den Anteil einer der beiden Personen eingetragen.", "Zusammen bekommen beide die Stücke von beiden.", "Zähle die Stücke beider Personen zusammen, bevor du den Bruch schreibst.", "Beide Anteile gehören zusammen."),
  "nur-ein-teil-rest": k("Rest statt Anteil", "Du hast die Stücke gezählt, die gegessen wurden, gefragt sind aber die übrigen.", "Was übrig ist, ist das Ganze ohne das Gegessene.", "Ziehe die gegessenen Stücke von allen Stücken ab.", "Gefragt ist der Rest, nicht das Gegessene."),
  "schon-da": k("Schon vorhandener Teil", "Du hast den Teil eingetragen, der schon da ist, gefragt ist aber, was noch fehlt.", "Vorhandener Teil und fehlender Teil ergeben zusammen ein Ganzes.", "Frage dich: Wie viele Teile fehlen noch bis zum Ganzen?", "Gefragt ist, was noch fehlt."),
  "ganzes-zu-viel": k("Zu viel ergänzt", "Du hast ein ganzes Ganzes ergänzt, obwohl schon ein Teil vorhanden ist.", "Zum Ganzen fehlt nur, was noch nicht da ist.", "Ziehe den vorhandenen Anteil vom Ganzen ab.", "Es fehlt weniger als ein ganzes Ganzes."),
  "nenner-bleibt": k("Nenner verändert", "Du hast den Nenner verändert, dabei ändert sich die Einteilung nicht.", "Beim Zusammensetzen gleicher Teile bleibt der Nenner gleich.", "Übernimm den Nenner aus der Aufgabe und rechne nur mit den Zählern.", "Der Nenner bleibt, es sind immer noch dieselben Teile."),
  "ganzes-teile-zaehlen": k("Teile im Ganzen", "Du hast die Anzahl der Teile in einem Ganzen falsch gezählt.", "Ein Ganzes besteht aus genau so vielen Teilen, wie der Nenner angibt.", "Lies den Namen der Teile noch einmal und überlege, in wie viele Teile das Ganze dabei geteilt ist.", "Ein Ganzes besteht aus allen Teilen."),
  // ---- Ganzes rekonstruieren ----
  "flaeche-statt-ganzes": k("Teil statt Ganzes", "Du hast die gefärbte Fläche als das Ganze eingetragen.", "Die gefärbte Fläche ist nur ein Teil des Ganzen.", "Überlege, wie viele solche Teile das Ganze hat.", "Das Ganze ist größer als die gefärbte Fläche."),
  "stammbruch-verwechselt": k("Stammbruch verwechselt", "Du hast die gefärbte Fläche für einen einzelnen Teil gehalten, sie besteht aber aus mehreren Teilen.", "Zähler und Nenner sagen, wie viele gleich große Teile gefärbt und wie viele es insgesamt sind.", "Teile die gefärbte Fläche durch die Zahl der gefärbten Teile.", "Die gefärbte Fläche besteht aus mehreren Teilen."),
  "ganzes-teile-falsch": k("Anzahl der Teile", "Du hast die Teile des Ganzen mit den gefärbten Teilen vermischt.", "Das Ganze besteht aus so vielen Teilen, wie der Nenner angibt.", "Lies den Nenner ab und vervielfache einen Teil entsprechend.", "Das Ganze hat so viele Teile, wie der Nenner angibt."),
  // ---- gemischte Zahlen ----
  "ganze-zu-viele": k("Zu viele Ganze", "Du hast ein Ganzes gezählt, das nicht vollständig ist.", "Ein Ganzes zählt nur, wenn alle seine Teile da sind.", "Prüfe für jedes Ganze, ob wirklich alle seine Teile vorhanden sind.", "Es zählen nur vollständige Ganze."),
  "ganze-zu-wenige": k("Ganze übersehen", "Du hast ein vollständiges Ganzes nicht mitgezählt.", "Jede vollständige Gruppe von Nenner-teln ergibt ein Ganzes.", "Prüfe, ob noch eine vollständige Gruppe hineinpasst.", "Es passt noch ein Ganzes hinein."),
  "ganze-nicht-umgerechnet": k("Ganze nicht umgerechnet", "Du hast ein Ganzes wie einen einzelnen Teil behandelt.", "Ein Ganzes besteht aus so vielen Teilen, wie der Nenner angibt.", "Rechne zuerst aus, wie viele Teile die Ganzen zusammen haben.", "Jedes Ganze besteht aus vielen Teilen."),
  "bruchteil-fehlt": k("Bruchteil vergessen", "Du hast nur einen Teil der Zahl berücksichtigt, der andere Teil fehlt.", "Eine gemischte Zahl besteht aus Ganzen und einem Bruchteil – beide gehören zur Zahl.", "Rechne beide Teile der Zahl ein.", "Ein Teil der Zahl fehlt noch."),
  "nenner-ganze": k("Nenner falsch bestimmt", "Du hast den Nenner mit der Zahl aller Teile im ganzen Bild verwechselt.", "Der Nenner zeigt, in wie viele Teile EIN Ganzes geteilt ist.", "Schau nur auf ein einzelnes Ganzes und zähle, in wie viele Teile es geteilt ist.", "Der Nenner gehört zu einem einzelnen Ganzen."),
  "ganze-mal-nenner": k("Ganze nicht mal Nenner", "Du hast die Ganzen addiert statt in Teile umzurechnen.", "Ein Ganzes sind so viele Teile, wie der Nenner angibt. Ganze mal Nenner, dann plus Zähler.", "Rechne erst die Ganzen in Teile um und zähle dann den Bruchteil dazu.", "Ganze müssen erst in Teile umgerechnet werden."),
  "ganze-mal-zaehler": k("Falsch multipliziert", "Du hast Ganze mit dem Zähler malgenommen statt mit dem Nenner.", "Die Ganzen werden mit dem Nenner malgenommen, weil der Nenner sagt, wie viele Teile ein Ganzes hat.", "Multipliziere die Ganzen mit dem Nenner und addiere dann den Zähler.", "Ganze werden mit dem Nenner malgenommen."),
  "nenner-bleibt-gemischt": k("Nenner verändert", "Du hast den Nenner beim Umschreiben verändert.", "Beim Umschreiben zwischen gemischter Zahl und Bruch ändert sich die Einteilung nicht: Der Nenner bleibt gleich.", "Übernimm den Nenner aus der Aufgabe unverändert.", "Der Nenner bleibt gleich."),
  "ganze-abziehen-falsch": k("Ganze falsch abgezogen", "Du hast die Ganzen ohne Umrechnung abgezogen.", "Um die Ganzen aus dem Zähler herauszunehmen, muss man sie zuerst in Teile umrechnen.", "Rechne aus, wie viele Teile die Ganzen zusammen haben, und ziehe diese Zahl ab.", "Die Ganzen müssen erst in Teile umgerechnet werden."),
  "nenner-probe": k("Nenner falsch", "Dein Nenner ergibt beim Umrechnen nicht den unechten Bruch.", "Ganze mal Nenner plus Zähler ist der Zähler des unechten Bruchs.", "Probiere deinen Nenner in dieser Rechnung aus.", "Mit diesem Nenner geht die Rechnung nicht auf."),
  "naechste-zu-klein": k("Schon mehr als das Ganze", "Der Bruch ist schon größer als die Zahl, die du eingetragen hast.", "Die nächste natürliche Zahl liegt über dem Bruch.", "Wandle den Bruch in eine gemischte Zahl um und schau auf die Ganzen.", "Der Bruch ist schon größer als diese Zahl."),
  "naechste-statt-bruch": k("Zähler statt Zahl", "Du hast den Zähler des Bruchs eingetragen, gesucht ist aber eine natürliche Zahl.", "Die nächste natürliche Zahl liegt direkt über der gemischten Zahl.", "Schreibe den Bruch als gemischte Zahl und schau, welches Ganze als Nächstes kommt.", "Gesucht ist die nächste natürliche Zahl."),
  "fehlt-ganzes": k("Zu viel gezählt", "Du hast ein ganzes Ganzes ergänzt, obwohl nur ein Teil davon fehlt.", "Bis zum nächsten Ganzen fehlt weniger als ein Ganzes.", "Ziehe den vorhandenen Bruchteil von einem Ganzen ab.", "Es fehlt weniger als ein Ganzes."),
  "fehlt-statt-rest": k("Fehlendes statt Rest", "Du hast ausgerechnet, was bis zum nächsten Ganzen fehlt, gefragt ist aber, was übrig bleibt.", "Der Rest ist das, was nach den vollständigen Ganzen übrig bleibt.", "Ziehe die Teile der vollständigen Ganzen vom Zähler ab.", "Gefragt ist der Rest, nicht das Fehlende."),
  "zaehler-alles": k("Zähler nicht verkleinert", "Du hast den ganzen Zähler in den Bruchteil geschrieben.", "Im Bruchteil stehen nur die Teile, die nach den vollständigen Ganzen übrig sind.", "Ziehe zuerst die Teile der Ganzen vom Zähler ab.", "Im Bruchteil stehen nur die übrigen Teile."),
  "division-rollen": k("Ganze und Rest vertauscht", "Du hast Ergebnis und Rest der Division vertauscht.", "Das Ergebnis der Division sind die Ganzen. Der Rest kommt in den Zähler des Bruchteils.", "Prüfe, was in der Divisionsaufgabe Ergebnis und was Rest ist, und schreibe beides an die richtige Stelle.", "Die Ganzen sind das Ergebnis, der Rest wird zum Zähler."),
  "rest-rechnen": k("Rest falsch berechnet", "Du hast den Rest nicht durch Rückrechnen bestimmt.", "Der Rest ist der Zähler minus Ganze mal Nenner.", "Multipliziere die Ganzen mit dem Nenner und ziehe das Ergebnis vom Zähler ab.", "Der Rest ist Zähler minus Ganze mal Nenner."),
  // ---- Zahlenstrahl ----
  "strahl-verzaehlt": k("Schritte verzählt", "Du hast dich beim Abzählen der Schritte um eins vertan.", "Zähle die Abschnitte ab der 0, nicht die Striche.", "Zähle die Abschnitte noch einmal von der 0 aus, am besten mit dem Finger.", "Die Anzahl der Schritte stimmt nicht."),
  "strahl-striche": k("Striche gezählt", "Du hast die Striche gezählt statt der Abschnitte.", "Von 0 bis 1 gibt es einen Strich mehr als Abschnitte.", "Zähle die Abschnitte zwischen 0 und 1.", "Es zählen die Abschnitte, nicht die Striche."),
  "strahl-ab-ganzer": k("Ab falscher Stelle gezählt", "Du hast nur die Schritte nach der letzten ganzen Zahl gezählt.", "Für den unechten Bruch zählt man die Schritte ab der 0.", "Zähle alle Schritte ab der 0.", "Für den unechten Bruch zählt man ab der 0."),
  "strahl-bruchteil": k("Ab falscher Stelle gezählt", "Du hast alle Schritte ab der 0 in den Bruchteil geschrieben.", "Im Bruchteil einer gemischten Zahl stehen nur die Schritte nach der letzten ganzen Zahl.", "Zähle nur die Schritte ab der letzten ganzen Zahl.", "Im Bruchteil stehen nur die Schritte nach der letzten ganzen Zahl."),
  // ---- natürliche Zahl / Quotient ----
  "bruch-subtrahiert": k("Minus statt Geteilt", "Du hast Zähler und Nenner subtrahiert statt zu teilen.", "Der Bruchstrich bedeutet geteilt durch.", "Teile den Zähler durch den Nenner.", "Der Bruchstrich bedeutet geteilt."),
  "bruch-nenner-statt-quotient": k("Nenner statt Ergebnis", "Du hast den Nenner eingetragen, gefragt ist aber das Ergebnis der Division.", "Das Ergebnis sagt, wie oft der Nenner in den Zähler passt.", "Frage dich: Wie oft passt der Nenner in den Zähler?", "Gefragt ist, wie oft der Nenner hineinpasst."),
  "zahl-als-bruch-klein": k("Bruch zu klein", "Dein Bruch ist kleiner als die Zahl, die er darstellen soll.", "Mehrere Ganze sind viele Teile, der Zähler ist größer als der Nenner.", "Rechne aus, wie viele Teile die Ganzen zusammen haben.", "Der Zähler ist viel zu klein."),
  "plus-statt-mal": k("Plus statt Mal", "Du hast addiert, obwohl mit dem Nenner multipliziert werden muss.", "Ganze in Teile umzurechnen ist eine Multiplikation: Ganze mal Nenner.", "Multipliziere die Zahl mit dem Nenner.", "Hier wird multipliziert."),
  "quot-zaehler-vorn": k("Zähler und Teiler vertauscht", "Du hast die Zahl vom Nenner an die erste Stelle geschrieben.", "Beim Bruch als Division steht der Zähler vorn, er wird geteilt.", "Schreibe zuerst den Zähler und dahinter den Nenner.", "Der Zähler steht vorn."),
  "quot-nenner-hinten": k("Nenner und Zähler vertauscht", "Du hast den Zähler als Teiler eingetragen.", "Beim Bruch als Division steht hinter dem Geteiltzeichen der Nenner.", "Schreibe zuerst den Zähler und dahinter den Nenner.", "Der Nenner steht hinten."),
  // ---- Erweitern und Kürzen ----
  "erw-zaehler": k("Nur Nenner erweitert", "Du hast nur den Nenner erweitert, der Zähler ist unverändert geblieben.", "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", "Multipliziere auch den Zähler mit der Erweiterungszahl.", "Zähler und Nenner müssen beide mit derselben Zahl multipliziert werden."),
  "erw-nenner": k("Nur Zähler erweitert", "Du hast nur den Zähler erweitert, der Nenner ist unverändert geblieben.", "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", "Multipliziere auch den Nenner mit der Erweiterungszahl.", "Zähler und Nenner müssen beide mit derselben Zahl multipliziert werden."),
  "erw-plus": k("Addiert statt multipliziert", "Du hast die Erweiterungszahl addiert statt zu multiplizieren.", "Beim Erweitern wird multipliziert, nicht addiert.", "Multipliziere Zähler und Nenner mit der Erweiterungszahl.", "Erweitern heißt multiplizieren."),
  "erw-zahl-differenz": k("Differenz statt Faktor", "Du hast den Unterschied der Nenner eingetragen statt die Zahl, mit der man multipliziert.", "Die Erweiterungszahl sagt, mit welcher Zahl man den Nenner multipliziert.", "Frage dich: Mit welcher Zahl muss ich den alten Nenner multiplizieren, um den neuen zu erhalten?", "Gesucht ist ein Faktor, keine Differenz."),
  "kuerz-zaehler": k("Nur Nenner gekürzt", "Du hast nur den Nenner gekürzt, der Zähler ist unverändert geblieben.", "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", "Teile auch den Zähler durch die Kürzungszahl.", "Zähler und Nenner müssen beide durch dieselbe Zahl geteilt werden."),
  "kuerz-nenner": k("Nur Zähler gekürzt", "Du hast nur den Zähler gekürzt, der Nenner ist unverändert geblieben.", "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", "Teile auch den Nenner durch die Kürzungszahl.", "Zähler und Nenner müssen beide durch dieselbe Zahl geteilt werden."),
  "kuerz-minus": k("Subtrahiert statt geteilt", "Du hast die Kürzungszahl abgezogen statt zu teilen.", "Beim Kürzen wird geteilt, nicht subtrahiert.", "Teile Zähler und Nenner durch die Kürzungszahl.", "Kürzen heißt teilen."),
  "kuerz-zahl-differenz": k("Differenz statt Teiler", "Du hast eine Differenz eingetragen statt die Zahl, durch die man teilt.", "Die Kürzungszahl sagt, durch welche Zahl Zähler und Nenner geteilt werden.", "Frage dich: Durch welche Zahl muss ich den alten Nenner teilen, um den neuen zu erhalten?", "Gesucht ist ein Teiler, keine Differenz."),
  "kuerz-nicht-voll": k("Nicht vollständig gekürzt", "Der Bruch lässt sich noch weiter kürzen, Zähler und Nenner haben noch einen gemeinsamen Teiler.", "Vollständig gekürzt heißt: Zähler und Nenner haben keinen gemeinsamen Teiler mehr.", "Suche einen Teiler, der Zähler und Nenner noch teilt, und kürze weiter.", "Hier geht das Kürzen noch weiter."),
  "kuerz-zahl-teilt-nicht": k("Teiler passt nicht", "Die Zahl teilt den Zähler, aber nicht den Nenner.", "Eine Kürzungszahl muss Zähler und Nenner ohne Rest teilen.", "Prüfe, ob deine Zahl auch den Nenner ohne Rest teilt.", "Die Kürzungszahl muss beide teilen."),
  "kuerz-teiler-stufe": k("Nicht die größte Zahl", "Mit dieser Zahl darfst du kürzen, aber es geht danach noch weiter.", "Der größte gemeinsame Teiler kürzt in einem Schritt vollständig.", "Suche eine größere Zahl, die Zähler und Nenner teilt.", "Mit dieser Zahl geht es noch weiter."),
  "bild-teile-rechts": k("Rechtes Bild falsch gezählt", "Du hast die Teile im rechten Bild nicht neu gezählt.", "Nach dem Erweitern oder Kürzen sind es andere Teile: Zähle sie im neuen Bild.", "Zähle alle Teile im Bild rechts, auch die weißen.", "Im rechten Bild gibt es andere Teile."),
  "bild-gefaerbt-rechts": k("Rechtes Bild falsch gezählt", "Du hast die gefärbten Teile im rechten Bild nicht neu gezählt.", "Nach dem Erweitern oder Kürzen sind es andere Teile: Zähle sie im neuen Bild.", "Zähle die gefärbten Teile im Bild rechts.", "Im rechten Bild sind es andere Teile."),
  "kuerz-gleichung-falsch": k("Falsches Ergebnis", "Das ist das Ergebnis, das die Aufgabe als falsch vorgibt.", "Richtig gekürzt ist erst, wenn Zähler und Nenner durch dieselbe Zahl geteilt sind und kein weiterer Teiler bleibt.", "Kürze den Bruch selbst, ohne das falsche Ergebnis zu übernehmen.", "Das war das falsche Ergebnis."),
  // ---- Vergleichen ----
  "hn-nicht-kleinster": k("Nicht der kleinste", "Dein Nenner ist ein gemeinsamer Nenner, aber nicht der kleinste.", "Der kleinste gemeinsame Nenner ist das kleinste gemeinsame Vielfache beider Nenner.", "Suche ein kleineres gemeinsames Vielfaches.", "Es gibt einen kleineren gemeinsamen Nenner."),
  "hn-summe": k("Summe der Nenner", "Du hast die Nenner addiert.", "Ein gemeinsamer Nenner ist ein Vielfaches beider Nenner, keine Summe.", "Schreibe die Vielfachen des größeren Nenners auf und prüfe, welches auch ein Vielfaches des anderen ist.", "Ein gemeinsamer Nenner ist ein Vielfaches beider Nenner."),
  "erw-nenner-nicht-zaehler": k("Zähler nicht erweitert", "Du hast den Zähler beim Erweitern nicht verändert.", "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", "Multipliziere auch den Zähler mit der Erweiterungszahl.", "Der Zähler muss mit erweitert werden."),
  "mitte-summe": k("Zähler addiert", "Du hast die beiden Zähler addiert statt die Mitte zu bestimmen.", "Die Mitte liegt genau zwischen zwei Zahlen: Sie ist gleich weit von beiden entfernt.", "Suche den Zähler, der von beiden Zählern gleich weit entfernt ist.", "Die Mitte ist nicht die Summe."),
  "zwischen-grenze": k("Grenze gewählt", "Du hast eine der Grenzen selbst eingetragen.", "Gesucht sind Brüche echt zwischen den Grenzen.", "Nimm einen Zähler, der eine Stelle näher zur Mitte liegt.", "Die Grenze selbst liegt nicht dazwischen."),
  "zwischen-anzahl": k("Grenzen mitgezählt", "Du hast die Grenzen selbst mitgezählt.", "Nur die Brüche zwischen den Grenzen zählen, die Grenzen selbst nicht.", "Zähle nur die Zähler, die echt zwischen den Grenzen liegen.", "Die Grenzen zählen nicht mit."),
  "grenze-max": k("Regel Max verwechselt", "Auf einer Grenze hast du den größeren Anteil genommen, bei Max zählt aber der kleinere.", "Bei Max zählt auf einer Grenze der kleinere der beiden Anteile.", "Lies die Regel für Grenzen noch einmal und wähle den passenden Anteil.", "Bei Max zählt auf der Grenze der kleinere Anteil."),
  "grenze-min": k("Regel Min verwechselt", "Auf einer Grenze hast du den kleineren Anteil genommen, bei Min zählt aber der größere.", "Bei Min zählt auf einer Grenze der größere der beiden Anteile.", "Lies die Regel für Grenzen noch einmal und wähle den passenden Anteil.", "Bei Min zählt auf der Grenze der größere Anteil."),
  "jedes-kte": k("Jedes k-te falsch gelesen", "Du hast den Nenner um eins verringert.", "Jedes vierte, fünfte, … heißt: Von einer Gruppe dieser Größe ist es genau einer.", "Überlege, wie groß eine Gruppe ist und wie viele davon dazugehören.", "Der Nenner ist die Größe der Gruppe."),
  "kuerz-erw-beide": k("Nur eine Zahl verändert", "Du hast nur eine der beiden Zahlen an den gemeinsamen Nenner angepasst.", "Beim Erweitern oder Kürzen werden Zähler und Nenner gleich behandelt.", "Passe Zähler und Nenner mit derselben Zahl an.", "Zähler und Nenner müssen gleich behandelt werden."),
  // ---- Verteilen ----
  "verteilen-zaehler-eins": k("Ganzes statt Ganze", "Du hast nur ein Ganzes verteilt, es sind aber mehrere.", "Der Zähler zählt alle Ganzen, die verteilt werden.", "Lies noch einmal, wie viele Ganze verteilt werden.", "Es werden mehrere Ganze verteilt."),
  "verteilen-nenner-ganze": k("Nenner verwechselt", "Du hast die Zahl der Ganzen in den Nenner geschrieben.", "Der Nenner ist die Zahl der Personen, auf die verteilt wird.", "Frage dich: Auf wie viele Personen wird verteilt?", "Im Nenner steht die Zahl der Personen."),
  "verteilen-ganze-zu-viele": k("Zu viele Ganze", "So viele ganze Stücke reichen nicht für alle.", "Jede Person bekommt ein Ganzes nur, wenn genug Ganze für alle da sind.", "Prüfe mit der Probe: Ganze mal Personen darf nicht mehr sein als verteilt wird.", "So viele Ganze reichen nicht."),
  "verteilen-rest": k("Rest falsch", "Du hast ausgerechnet, was bis zum nächsten Ganzen fehlt, gefragt ist aber, was übrig bleibt.", "Was nach dem Verteilen der Ganzen übrig bleibt, wird auf alle Personen geteilt.", "Ziehe die verteilten Ganzen von allen Ganzen ab.", "Gefragt ist der Rest, der noch geteilt wird."),
  // ---- Größen ----
  "groesse-durch-nenner-mal": k("Malgenommen statt geteilt", "Du hast mit dem Nenner multipliziert, statt durch ihn zu teilen.", "Ein Bruchteil ist kleiner als das Ganze. Man teilt durch den Nenner.", "Teile die Größe durch den Nenner.", "Durch den Nenner wird geteilt."),
  "groesse-minus": k("Minus statt Geteilt", "Du hast den Nenner abgezogen, statt zu teilen.", "Ein Bruchteil entsteht durch Teilen: Ganzes durch den Nenner.", "Teile die Größe durch den Nenner.", "Durch den Nenner wird geteilt."),
  "stamm-nicht-vervielfacht": k("Nur ein Teil", "Du hast erst einen einzelnen Teil berechnet, gefragt sind mehrere Teile davon.", "Erst durch den Nenner teilen, dann mit dem Zähler malnehmen.", "Multipliziere das Ergebnis noch mit dem Zähler.", "Es fehlt noch das Malnehmen mit dem Zähler."),
  "groesse-zaehler-nenner": k("Zähler und Nenner vertauscht", "Du hast durch den Zähler geteilt und mit dem Nenner multipliziert.", "Erst durch den Nenner teilen, dann mit dem Zähler malnehmen.", "Schaue nach, was im Bruch oben und was unten steht.", "Nenner teilt, Zähler nimmt mal."),
  "groesse-nenner-fehlt": k("Nicht durch den Nenner geteilt", "Du hast nur mit dem Zähler multipliziert und das Teilen durch den Nenner vergessen.", "Erst durch den Nenner teilen, dann mit dem Zähler malnehmen.", "Teile die Größe zuerst durch den Nenner.", "Das Teilen durch den Nenner fehlt."),
  "einheit-ganze-fehlen": k("Nur ein Ganzes gerechnet", "Du hast nur mit einer Einheit gerechnet, es sind aber mehrere.", "Mehrere Einheiten müssen erst in die kleine Einheit umgerechnet werden.", "Rechne die ganze Größe um, nicht nur eine Einheit.", "Es sind mehrere Einheiten."),
  "einheit-nicht-umgerechnet": k("Nicht umgerechnet", "Du hast die Einheit nicht umgerechnet.", "Beide Größen müssen dieselbe Einheit haben.", "Rechne zuerst das Ganze in die kleinere Einheit um.", "Erst muss in die kleinere Einheit umgerechnet werden."),
  "einheit-falsch": k("Falsche Einheit", "Dein Ergebnis passt zu einer anderen Einheit als verlangt.", "Die Zahl im Feld gehört zur Einheit, die hinter dem Feld steht.", "Rechne dein Ergebnis in die verlangte Einheit um.", "Die Einheit passt nicht."),
  "einheit-faktor": k("Faktor falsch", "Du hast die Umrechnungszahl falsch gewählt.", "Zwischen benachbarten Einheiten gilt ein fester Umrechnungsfaktor.", "Schlage die Umrechnung der beiden Einheiten nach.", "Der Umrechnungsfaktor stimmt nicht."),
  "ganze-fehlen-masz": k("Ganze vergessen", "Du hast nur den Bruchteil umgerechnet, die Ganzen fehlen noch.", "Bei einer gemischten Zahl gehören Ganze und Bruchteil zum Ergebnis.", "Rechne die Ganzen ebenfalls in die kleinere Einheit um.", "Die Ganzen fehlen noch."),
  "ganze-einheit-zaehlen": k("Angabe abgeschrieben", "Du hast die Angabe aus der Aufgabe als Ganze eingetragen.", "Die Ganzen zählen die großen Einheiten, die in der Angabe stecken. Der Rest steht als Bruch dahinter.", "Überlege, wie oft eine große Einheit in die Angabe passt.", "Die Ganzen zählen große Einheiten."),
  "einheit-gemischt": k("Falsch eingetragen", "Du hast das Ergebnis nicht auf große und kleine Einheit aufgeteilt.", "Die vollen großen Einheiten kommen in die große, der Rest in die kleine Einheit.", "Prüfe, wie viele volle große Einheiten in der Summe stecken.", "Die Summe muss auf beide Einheiten aufgeteilt werden."),
  "einheit-bruch-als-zahl": k("Bruch als Zahl gelesen", "Du hast den Zähler des Bruchs als Menge in der kleinen Einheit genommen.", "Ein Bruch einer großen Einheit muss erst in die kleine Einheit umgerechnet werden.", "Rechne aus, wie viel der Nenner-tel einer großen Einheit sind.", "Der Bruch muss erst umgerechnet werden."),
  "ganze-einheit-anzahl": k("Ganze Einheiten", "Du hast die Zahl der ganzen Einheiten mit dem Ganzen verwechselt.", "Die Ganzen einer gemischten Zahl zählen ganze große Einheiten.", "Überlege, wie viele volle Einheiten in der Angabe stecken.", "Gefragt sind die ganzen Einheiten."),
  "rest-statt-anteil": k("Rest statt Anteil", "Du hast den Rest ausgerechnet, gefragt ist aber der Anteil.", "Der Anteil ist der genannte Bruchteil des Ganzen.", "Rechne den Bruchteil aus und ziehe nichts ab.", "Gefragt ist der Anteil, nicht der Rest."),
  "anteil-statt-rest": k("Anteil statt Rest", "Du hast den Anteil eingetragen, gefragt ist aber der Rest.", "Der Rest ist das Ganze ohne den Anteil.", "Ziehe den Anteil vom Ganzen ab.", "Gefragt ist der Rest, nicht der Anteil."),
  "ganzes-geteilt": k("Ganzes geteilt statt malgenommen", "Du hast den Anteil durch den Nenner geteilt, dann wird das Ergebnis aber kleiner als der Anteil.", "Das Ganze ist größer als der Anteil.", "Überlege, wie viele solche Teile das Ganze hat, und multipliziere.", "Das Ganze ist größer als der Anteil."),
  "ganzes-zaehler-mal": k("Falsch mit dem Zähler gerechnet", "Du hast den Anteil mit dem Zähler multipliziert, ohne zuerst einen einzelnen Teil zu bestimmen.", "Vom Anteil zum Ganzen: erst durch den Zähler teilen, dann mit dem Nenner malnehmen.", "Berechne zuerst, wie viel ein einzelnes Nenner-tel ist.", "Zuerst muss ein einzelner Teil berechnet werden."),
  "ganzes-nicht-durch-zaehler": k("Nicht durch den Zähler geteilt", "Du hast den Anteil gleich mit dem Nenner multipliziert, er besteht aber aus mehreren Teilen.", "Vom Anteil zum Ganzen: erst durch den Zähler teilen, dann mit dem Nenner malnehmen.", "Teile den Anteil zuerst durch den Zähler.", "Zuerst muss durch den Zähler geteilt werden."),
  "ganzes-anteil-statt": k("Anteil statt Ganzes", "Du hast den gegebenen Anteil als Ganzes eingetragen.", "Das Ganze ist größer als der Anteil, den man kennt.", "Berechne zuerst einen einzelnen Teil und dann alle Teile des Ganzen.", "Gesucht ist das Ganze, nicht der Anteil."),
  "ganzes-stamm-falsch": k("Stammbruch falsch", "Du hast die Teilung durch den Zähler mit einer Multiplikation vertauscht.", "Vom Anteil zum Ganzen: erst durch den Zähler teilen, dann mit dem Nenner malnehmen.", "Teile den Anteil zuerst durch den Zähler.", "Zuerst wird durch den Zähler geteilt."),
  "swap-zaehler": k("Zähler und Nenner vertauscht", "Du hast Zähler und Nenner vertauscht.", "Der Zähler steht oben und zählt die betrachteten Teile. Der Nenner steht unten und sagt, in wie viele gleich große Teile das Ganze geteilt ist.", "Prüfe, welche Zahl oben und welche unten stehen muss.", "Zähler und Nenner sind vertauscht."),
  "swap-nenner": k("Zähler und Nenner vertauscht", "Du hast Zähler und Nenner vertauscht.", "Der Nenner steht unten und sagt, in wie viele gleich große Teile das Ganze geteilt ist. Der Zähler steht oben.", "Prüfe, welche Zahl unten und welche oben stehen muss.", "Zähler und Nenner sind vertauscht."),
  "teile-verhaeltnis": k("Verhältnis überlesen", "Du hast für diese Person nur einen Teil eingetragen, obwohl sie mehr Teile bekommt als die anderen.", "„Doppelt so viel“ heißt doppelt so viele Teile, „dreimal so viel“ dreimal so viele Teile.", "Lies noch einmal, wie viel diese Person im Vergleich zur Bezugsperson bekommt.", "Diese Person bekommt mehr Teile als die Bezugsperson."),
  "ganzes-anzahl-falsch": k("Umrechnung falsch", "Du hast ein Ganzes in die falsche Zahl von Teilen umgerechnet.", "Ein Ganzes besteht aus so vielen Teilen, wie der Nenner angibt: bei Hundertsteln hundert, bei Tausendsteln tausend.", "Prüfe, wie viele Teile mit diesem Namen ein Ganzes ergeben.", "Ein Ganzes besteht aus genau so vielen Teilen, wie der Nenner angibt."),
  "quot-nicht-erweitert": k("Nicht erweitert", "Du hast den Bruch nicht auf die Zahl erweitert, durch die geteilt wird.", "Ein Quotient a : b ist der Bruch $\\displaystyle \\frac{a}{b}$. Soll b vorgegeben sein, muss der Bruch entsprechend erweitert werden.", "Erweitere den Bruch so, dass sein Nenner der Teiler wird, und lies dann den Zähler ab.", "Der Bruch muss auf den Teiler erweitert werden."),
} as const satisfies Record<string, Kind>;

export type KindKey = keyof typeof KA;
