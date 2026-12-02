// Einfügen aus der Zwischenablage: eine einzelne Zahl (z. B. vom Taschenrechner) in jedes Zahlenfeld außer Ziffernkästchen
// (schriftliches Rechnen, Stellenwerttafel, Kreuzzahl) und Notizfeldern; ganze Gleichungen und Punkte (GeoGebra) nur in Feldern
// bzw. Schritten mit `paste` (Werkzeug-Ergebnis, dort gilt auch die eigene Bewertung „genauer erlaubt“, siehe check.ts).
// Liest einzelne Zahlen (Punkt oder Komma, −/-, 1.2E-3) und ganze Gleichungen wie „f(x) = 1.23x + 4.56“,
// „y = -0.5x + 2“, „0.5 · 1.2^x“, „a = 1.23“. Was nicht eindeutig lesbar ist, ergibt null (dann wird nichts eingetragen).

import type { AnyGap } from "@app/src/content/check";
import type { GapInput, NumberGap, Step } from "@app/src/content/types";

export type Pasted =
  | { kind: "number"; value: string }
  /** Werte nach Rolle (m, b bzw. a, b bzw. benannte Variable) in Lesereihenfolge */
  | { kind: "roles"; values: { role: string; value: string }[] };

const NUM = String.raw`[-+]?\d+(?:[.,]\d+)?(?:[eE][-+]?\d+)?`;

/** Zahl als Eingabetext (Komma, „-“), Ziffern wie kopiert; Zehnerpotenz-Schreibweise ausgerechnet */
function numberText(raw: string): string | null {
  const text = raw.replace(/^\+/, "");
  if (/[eE]/.test(text)) {
    const value = Number(text.replace(",", "."));
    if (!Number.isFinite(value)) return null;
    return String(Number(value.toPrecision(12))).replace(".", ",");
  }
  return text.replace(".", ",");
}

/** Zwischenablage → erkannte Werte; null = nicht eindeutig lesbar */
export function parsePasted(clip: string): Pasted | null {
  let text = clip.trim()
    .replace(/[−–]/g, "-")
    .replace(/[·×⋅]/g, "*")
    .replace(/\s+/g, "");
  if (!text || text.length > 80) return null;
  // Tausender-Trennzeichen wie 1 234,5 sind oben schon entfernt; „1.234,5“ (deutsch) → 1234,5
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(text)) text = text.replace(/\./g, "");
  // Objektname davor wie in der GeoGebra-Algebra-Ansicht: „f: y = …“, „eq1: …“
  text = text.replace(/^[a-zA-Z][a-zA-Z0-9_]*:(?!=)/, "");
  // Punkt „A = (2.5, 3)“, „(2,5 | 3)“, „(2; 3)“ → x und y
  const point = /^(?:[A-Z][a-zA-Z0-9_]*=)?\((.+)\)$/.exec(text);
  if (point) {
    const inner = point[1];
    const parts = /[|;]/.test(inner) ? inner.split(/[|;]/) : inner.split(",").length === 2 ? inner.split(",") : null;
    const whole = new RegExp(`^${NUM}$`);
    if (!parts || parts.length !== 2 || !parts.every((part) => whole.test(part))) return null;
    const [x, y] = parts.map(numberText);
    return x === null || y === null ? null : { kind: "roles", values: [{ role: "x", value: x }, { role: "y", value: y }] };
  }
  // implizite Geradengleichung a·x + b·y = c → y = mx + b
  const implicit = new RegExp(`^([-+]?(?:\\d+(?:[.,]\\d+)?)?)\\*?x([-+](?:\\d+(?:[.,]\\d+)?)?)\\*?y=(${NUM})$`).exec(text);
  if (implicit) {
    const coefValue = (raw: string) => (raw === "" || raw === "+" ? 1 : raw === "-" ? -1 : Number(raw.replace(",", ".")));
    const a = coefValue(implicit[1]), bc = coefValue(implicit[2]), c = Number(implicit[3].replace(",", "."));
    if (!bc) return null;
    const fmt = (v: number) => String(Number(v.toPrecision(12))).replace(".", ",");
    return { kind: "roles", values: [{ role: "m", value: fmt(-a / bc) }, { role: "b", value: fmt(c / bc) }] };
  }
  // Name davor: „f(x)=“, „y=“, „a=“
  let name: string | null = null;
  const lhs = /^([a-zA-Z])(?:\(x\))?=(.+)$/.exec(text);
  if (lhs) { name = lhs[1]; text = lhs[2]; }
  const whole = new RegExp(`^${NUM}$`);
  if (whole.test(text)) {
    const value = numberText(text);
    if (value === null) return null;
    // „a = 1.23“: benannte Variable (außer f, g, h, y – das sind Funktionsnamen)
    if (name && !["f", "g", "h", "y"].includes(name)) return { kind: "roles", values: [{ role: name, value }] };
    return { kind: "number", value };
  }
  const n = `(${NUM})`;
  // Gerade: m x + b, b + m x, auch „x“, „-x“, ohne b
  const coef = (raw: string | undefined) => (raw === undefined || raw === "" || raw === "+" ? "1" : raw === "-" ? "-1" : raw.replace(/\*$/, ""));
  let m = new RegExp(`^([-+]?(?:\\d+(?:[.,]\\d+)?(?:[eE][-+]?\\d+)?)?\\*?)x(${NUM})?$`).exec(text);
  if (m) {
    const mv = numberText(coef(m[1])), bv = numberText(m[2] ?? "0");
    return mv === null || bv === null ? null : { kind: "roles", values: [{ role: "m", value: mv }, { role: "b", value: bv }] };
  }
  m = new RegExp(`^${n}([-+](?:\\d+(?:[.,]\\d+)?(?:[eE][-+]?\\d+)?)?\\*?)x$`).exec(text);
  if (m) {
    const mv = numberText(coef(m[2])), bv = numberText(m[1]);
    return mv === null || bv === null ? null : { kind: "roles", values: [{ role: "m", value: mv }, { role: "b", value: bv }] };
  }
  // Exponentialfunktion a · b^x (auch mit Klammern um b)
  m = new RegExp(`^${n}\\*?\\(?${n}\\)?\\^\\(?x\\)?$`).exec(text);
  if (m) {
    const av = numberText(m[1]), bv = numberText(m[2]);
    return av === null || bv === null ? null : { kind: "roles", values: [{ role: "a", value: av }, { role: "b", value: bv }] };
  }
  return null;
}

/**
 * Datentabelle → GeoGebra-Punktliste mit Dezimalpunkt: „{(1, 9.4), (2, 10.8)}“. Waagerecht (Kopfzeile = x, eine Datenzeile)
 * oder senkrecht (je Zeile x und y). null = keine zwei Zahlenreihen erkennbar.
 */
export function tableToGeoGebra(head: readonly (readonly unknown[])[] | undefined, rows: readonly (readonly (readonly unknown[])[])[]): string | null {
  const cellNumber = (cell: readonly unknown[] | undefined): number | null => {
    const text = (cell ?? []).map((part) => (typeof part === "string" ? part : "")).join("").trim().replace(/[\s  ]/g, "").replace("−", "-").replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
  };
  let pairs: [number, number][] = [];
  if (head && rows.length === 1) {
    const xs = head.map(cellNumber), ys = rows[0].map(cellNumber);
    pairs = xs.flatMap((x, i) => (x !== null && ys[i] !== null && ys[i] !== undefined ? [[x, ys[i]!] as [number, number]] : []));
  } else {
    pairs = rows.flatMap((row) => { const nums = row.map(cellNumber).filter((v): v is number => v !== null); return nums.length === 2 ? [[nums[0], nums[1]] as [number, number]] : []; });
  }
  return pairs.length >= 2 ? `{${pairs.map(([x, y]) => `(${x}, ${y})`).join(", ")}}` : null;
}

/** Werkzeug-Feld (paste am Feld oder Schritt): ganze Gleichungen nach Rolle verteilen */
export const pasteTool = (step: Pick<Step, "paste">, gap: AnyGap | undefined): gap is NumberGap =>
  !!gap && "gap" in gap && gap.gap === "number" && (!!gap.paste || !!step.paste);

/** Darf eine einzelne Zahl in dieses Feld eingefügt werden? Jedes Zahlenfeld, außer Notizfeldern und Ziffernkästchen (digitCells aus padPlan) */
export function pasteAllowed(step: Pick<Step, "paste">, gap: AnyGap | undefined, index?: number, digitCells?: ReadonlySet<number>): gap is NumberGap {
  if (!gap || !("gap" in gap) || gap.gap !== "number") return false;
  return !!gap.paste || !!step.paste || (!gap.free && !(index !== undefined && digitCells?.has(index)));
}

/**
 * Einzutragende Eingaben: Einzelzahl → aktives Feld; Gleichung → die Felder mit passender role (sonst der Reihe nach,
 * wenn genau so viele Einfüge-Felder wie Werte da sind). null = nichts eintragen.
 */
export function pasteInputs(step: Pick<Step, "paste">, gaps: readonly AnyGap[], active: number | null, pasted: Pasted, digitCells?: ReadonlySet<number>): { index: number; input: GapInput }[] | null {
  const fields = gaps.map((gap, index) => ({ gap, index })).filter(({ gap }) => pasteTool(step, gap)) as { gap: NumberGap; index: number }[];
  if (pasted.kind === "number") {
    if (active === null || !pasteAllowed(step, gaps[active], active, digitCells)) return null;
    return [{ index: active, input: { kind: "number", text: pasted.value } }];
  }
  const byRole = pasted.values.map(({ role, value }) => ({ field: fields.find(({ gap }) => gap.role === role), value }));
  if (byRole.every(({ field }) => field)) return byRole.map(({ field, value }) => ({ index: field!.index, input: { kind: "number", text: value } }));
  if (fields.length === pasted.values.length && fields.every(({ gap }) => !gap.role)) {
    return pasted.values.map(({ value }, k) => ({ index: fields[k].index, input: { kind: "number", text: value } }));
  }
  return null;
}
