// Intervall-Feld (Klasse 11): das Kind tippt eine Teilmenge von ℝ in Intervallschreibweise über ein eigenes Tastenfeld
// (Ziffern, Komma, −, ∞, ;, [ ], optional ( ), ∪, ℝ, ∖ { }). Schreibweise wie in Niedersachsen üblich: ]a; b[ offen,
// [a; b] abgeschlossen, Trennzeichen Semikolon (Komma ist das Dezimalkomma). Geprüft wird die MENGE: ]−∞; 3[ ∪ ]3; ∞[ und
// ℝ ∖ {3} sind dieselbe Menge. Die runde Schreibweise (a; b) wird beim Lesen ebenfalls angenommen.

/** Teilintervall: lo/hi dürfen ∓Infinity sein (dann immer offen) */
export interface Piece { lo: number; hi: number; loC: boolean; hiC: boolean }

export type IntervalParse =
  | { ok: true; pieces: Piece[]; set: Piece[]; kind: "interval" | "all" | "without"; infClosed: boolean; reversed: boolean }
  | { ok: false; incomplete: boolean; semicolon?: boolean };

/** Vereinheitlicht die Schreibweise: ohne Leerzeichen, − → -, \ → ∖, Dezimalkomma → Punkt (nur in Zahlen), R → ℝ */
export function normalizeInterval(text: string): string {
  return text
    .replace(/[\s   ]/g, "")
    .replace(/[−–]/g, "-")
    .replace(/[\\]/g, "∖")
    .replace(/[uU]/g, "∪")
    .replace(/[R]/g, "ℝ")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(?<=^|[;\[\](])\+?inf(?:ty|inity)?/gi, "∞");
}

const num = /^-?(\d+\.?\d*|\.\d+)$/;

function bound(text: string): number | null {
  if (text === "∞" || text === "+∞") return Infinity;
  if (text === "-∞") return -Infinity;
  if (!num.test(text)) return null;
  return Number(text);
}

/** vereinigt überlappende/berührende Teile, sortiert; ∞-Ränder sind offen */
function canonical(pieces: readonly Piece[]): Piece[] {
  const list = pieces
    .map((p) => ({ lo: p.lo, hi: p.hi, loC: p.loC && Number.isFinite(p.lo), hiC: p.hiC && Number.isFinite(p.hi) }))
    .filter((p) => p.lo < p.hi || (p.lo === p.hi && p.loC && p.hiC))
    .sort((a, b) => a.lo - b.lo || Number(b.loC) - Number(a.loC));
  const out: Piece[] = [];
  for (const p of list) {
    const last = out[out.length - 1];
    if (last && (p.lo < last.hi || (p.lo === last.hi && (p.loC || last.hiC)))) {
      if (p.hi > last.hi) { last.hi = p.hi; last.hiC = p.hiC; }
      else if (p.hi === last.hi) last.hiC = last.hiC || p.hiC;
    } else out.push({ ...p });
  }
  return out;
}

export function parseInterval(raw: string): IntervalParse {
  const text = normalizeInterval(raw);
  if (!text) return { ok: false, incomplete: true };
  if (text === "ℝ") return { ok: true, pieces: [], set: [{ lo: -Infinity, hi: Infinity, loC: false, hiC: false }], kind: "all", infClosed: false, reversed: false };
  // ℝ ∖ {a; b}
  const without = /^ℝ∖\{([^{}]*)\}?$/.exec(text);
  if (text.startsWith("ℝ∖")) {
    if (!without || !text.endsWith("}")) return { ok: false, incomplete: !/[}]$/.test(text) || !text.includes("{") };
    const values = without[1].split(";").map((s) => bound(s));
    if (values.some((v) => v === null || !Number.isFinite(v))) return { ok: false, incomplete: without[1] === "" || without[1].endsWith(";") };
    const xs = [...new Set(values as number[])].sort((a, b) => a - b);
    const set: Piece[] = [];
    let lo = -Infinity;
    for (const x of xs) { set.push({ lo, hi: x, loC: false, hiC: false }); lo = x; }
    set.push({ lo, hi: Infinity, loC: false, hiC: false });
    return { ok: true, pieces: [], set, kind: "without", infClosed: false, reversed: false };
  }
  const parts = text.split("∪");
  const pieces: Piece[] = [];
  let infClosed = false, reversed = false;
  for (const part of parts) {
    if (part === "") return { ok: false, incomplete: true };
    const m = /^([\[\](])(.*?);(.*?)([\[\])])$/.exec(part);
    if (!m) {
      const incomplete = /^[\[\](]/.test(part) && !/[\[\])]$/.test(part.slice(1)) || /^[\[\](]-?[\d.]*;?-?[\d.∞]*$/.test(part);
      // [2,5] ohne Semikolon: Komma ist das Dezimalkomma
      const semicolon = /^[\[\](]-?[\d.]+[\[\])]$/.test(part) ? true : undefined;
      return { ok: false, incomplete: !semicolon && incomplete, semicolon };
    }
    const lo = bound(m[2]), hi = bound(m[3]);
    if (lo === null || hi === null) return { ok: false, incomplete: m[2] === "" || m[3] === "" };
    const loC = m[1] === "[", hiC = m[4] === "]";
    if ((lo === -Infinity && loC) || (hi === Infinity && hiC)) infClosed = true;
    if (lo === Infinity || hi === -Infinity || lo > hi) reversed = true;
    pieces.push({ lo, hi, loC, hiC });
  }
  return { ok: true, pieces, set: canonical(pieces), kind: "interval", infClosed, reversed };
}

const same = (a: number, b: number) => a === b || Math.abs(a - b) < 1e-9;

export function sameSet(a: readonly Piece[], b: readonly Piece[]): boolean {
  return a.length === b.length && a.every((p, i) => same(p.lo, b[i].lo) && same(p.hi, b[i].hi) && p.loC === b[i].loC && p.hiC === b[i].hiC);
}

/** a ⊆ b (beide kanonisch) */
export function subsetSet(a: readonly Piece[], b: readonly Piece[]): boolean {
  return a.every((p) => b.some((q) => (p.lo > q.lo || (same(p.lo, q.lo) && (!p.loC || q.loC))) && (p.hi < q.hi || (same(p.hi, q.hi) && (!p.hiC || q.hiC)))));
}

/** an 0 gespiegelt: [a; b[ → ]−b; −a] */
function mirror(set: readonly Piece[]): Piece[] {
  return canonical(set.map((p) => ({ lo: -p.hi, hi: -p.lo, loC: p.hiC, hiC: p.loC })));
}

/** Schreibweise für das Eingabefeld/Lösung zeigen: wie getippt (Dezimalkomma, ohne Leerzeichen) */
export function intervalInputText(answer: string): string {
  return answer.replace(/[\s   ]/g, "").replace(/[−–]/g, "-").replace(/\\/g, "∖").replace(/(\d)\.(\d)/g, "$1,$2");
}

/** Deutsche Anzeige: „−“, Leerzeichen nach „;“ und um „∪“/„∖“ */
export function formatInterval(text: string): string {
  return text.replace(/[\s   ]/g, "").replace(/[-–]/g, "−").replace(/;/g, "; ").replace(/∪/g, " ∪ ").replace(/∖/g, " ∖ ").replace(/;\s+([}\]\[)])/g, ";$1");
}

export interface IntervalOptions {
  answer: string;
  form?: "interval" | "without";
  mistakes?: readonly { interval: string; message: string; remark?: boolean }[];
}

export type IntervalVerdict =
  | { status: "ok" }
  | { status: "empty" }
  | { status: "remark"; message: string; code?: string }
  | { status: "error"; message?: string; code?: string; tag?: string }
  | { status: "mistake"; index: number };

/** Prüfung ohne Rückgabeform von GapVerdict (check.ts wandelt um; „mistake“ = Index in options.mistakes) */
export function checkIntervalText(options: IntervalOptions, text: string): IntervalVerdict {
  if (!text.trim()) return { status: "empty" };
  const own = parseInterval(text);
  if (!own.ok) {
    if (own.semicolon) return { status: "remark", message: "Trenne die beiden Grenzen mit einem Semikolon, z. B. [2; 5].", code: "intervall.semikolon" };
    return own.incomplete ? { status: "remark", message: "Das Intervall ist noch nicht fertig." } : { status: "error", message: "Diese Schreibweise kann ich nicht lesen." };
  }
  if (own.reversed) return { status: "error", message: "Links steht die kleinere Grenze, rechts die größere.", code: "intervall.vertauscht", tag: "Grenzen vertauscht" };
  const want = parseInterval(options.answer);
  if (!want.ok) return { status: "error" };
  if (sameSet(own.set, want.set)) {
    if (own.infClosed) return { status: "remark", message: "Stimmt – aber bei ∞ und −∞ steht die Klammer nach außen (offen): ∞ ist keine Zahl.", code: "intervall.unendlich" };
    if (options.form === "interval" && own.kind === "without") return { status: "remark", message: "Stimmt – schreib es als Intervall bzw. Vereinigung von Intervallen.", code: "intervall.form" };
    if (options.form === "without" && own.kind !== "without") return { status: "remark", message: "Stimmt – schreib es mit ℝ ∖ { }.", code: "intervall.form" };
    return { status: "ok" };
  }
  const listed = options.mistakes ?? [];
  for (let i = 0; i < listed.length; i++) {
    const wrong = parseInterval(listed[i].interval);
    if (wrong.ok && sameSet(own.set, wrong.set)) return { status: "mistake", index: i };
  }
  if (own.infClosed) return { status: "error", message: "∞ und −∞ sind keine Zahlen: Dort steht immer eine offene Klammer.", code: "intervall.unendlich", tag: "∞ mit geschlossener Klammer" };
  // gleiche Grenzen, andere Klammern
  if (own.set.length === want.set.length && own.set.every((p, i) => same(p.lo, want.set[i].lo) && same(p.hi, want.set[i].hi))) {
    const side = own.set.some((p, i) => p.loC !== want.set[i].loC) ? "linken" : "rechten";
    return { status: "error", message: `Prüfe die Klammer an der ${side} Grenze: Gehört die Zahl selbst zur Menge?`, code: "intervall.klammer", tag: "Klammer" };
  }
  // Vorzeichen der Grenzen (gespiegelt)
  if (sameSet(mirror(own.set), want.set)) return { status: "error", message: "Achte auf die Vorzeichen der Grenzen.", code: "intervall.vorzeichen", tag: "Vorzeichen" };
  if (subsetSet(own.set, want.set)) {
    return own.set.length < want.set.length
      ? { status: "error", message: "Die Menge besteht aus mehreren Teilen: Es fehlt noch ein Teil (∪).", code: "intervall.teil", tag: "Teil fehlt" }
      : { status: "error", message: "Da fehlen noch Zahlen der Menge.", code: "intervall.zu-klein", tag: "zu wenig" };
  }
  if (subsetSet(want.set, own.set)) return { status: "error", message: "Dein Intervall enthält Zahlen, die nicht dazugehören.", code: "intervall.zu-gross", tag: "zu viel" };
  return { status: "error" };
}
