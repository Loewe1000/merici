// TEST, Variante A: was im Feld steht, als Liste der gedrückten Tasten. Nur anhängen und löschen.
// Gelesen und geschrieben wird immer der Einheitentext, den si.ts versteht („J/(kg·K)“). Halbfertiges bekommt ein „?“
// („m/?“, „k?“), damit es als unbekannte Einheit gilt und nie still als andere Einheit gelesen wird.
import { zifferTaste, type ZiffernTaste } from "./ziffern";

export interface Tok { t: "vor" | "ein" | "hoch" | "mal" | "auf" | "zu" | "roh"; s: string }
export type Zone = "oben" | "unten";
export interface Modell {
  value: string;
  oben: Tok[];
  /** null = kein Bruch */
  unten: Tok[] | null;
  zone: Zone;
  /** wohin Löschen und die Schreibmarke gehören */
  ziel: "zahl" | "einheit";
  /** zuletzt auf der Tastatur getippte Buchstaben (werden zusammen gelesen: m, dann s = ms) und wie viele Tasten sie ergaben */
  lauf: string;
  laufN: number;
  /** auf der Tastatur „^“ gedrückt */
  dach: boolean;
}
export type Aktion =
  | { a: "ziffer"; z: ZiffernTaste }
  | { a: "vor" | "ein"; s: string }
  | { a: "hoch"; s: "²" | "³" }
  | { a: "mal" | "auf" | "zu" | "bruch" | "weg" }
  | { a: "ziel"; ziel: "zahl" | "einheit"; zone?: Zone }
  | { a: "tippen"; c: string };

/** Vorsätze mit gesprochenem Namen (f wegen fN, h wegen hPa) */
export const VORSAETZE: readonly (readonly [string, string])[] = [
  ["f", "Femto"], ["p", "Piko"], ["n", "Nano"], ["µ", "Mikro"], ["m", "Milli"], ["c", "Zenti"], ["d", "Dezi"], ["h", "Hekto"], ["k", "Kilo"], ["M", "Mega"], ["G", "Giga"],
];

export type Gruppe = "zeit" | "mech" | "elek" | "warm" | "misc";
/** Einheitentasten: immer dieselben, unabhängig von der Aufgabe */
export const EINHEITEN: readonly { g: Gruppe; name: string; tasten: readonly (readonly [string, string])[] }[] = [
  { g: "zeit", name: "Länge, Masse, Zeit, Volumen", tasten: [["m", "Meter"], ["s", "Sekunde"], ["g", "Gramm"], ["t", "Tonne"], ["h", "Stunde"], ["min", "Minute"], ["d", "Tag"], ["a", "Jahr"], ["l", "Liter"]] },
  { g: "mech", name: "Mechanik und Energie", tasten: [["N", "Newton"], ["J", "Joule"], ["W", "Watt"], ["Pa", "Pascal"], ["bar", "Bar"], ["Hz", "Hertz"], ["eV", "Elektronenvolt"]] },
  { g: "elek", name: "Elektrik und Magnetismus", tasten: [["V", "Volt"], ["A", "Ampere"], ["Ω", "Ohm"], ["C", "Coulomb"], ["F", "Farad"], ["H", "Henry"], ["T", "Tesla"], ["Wb", "Weber"]] },
  { g: "warm", name: "Temperatur und Anteile", tasten: [["K", "Kelvin"], ["°C", "Grad Celsius"], ["%", "Prozent"], ["°", "Grad"], ["rad", "Radiant"]] },
  { g: "misc", name: "Weitere", tasten: [["mol", "Mol"], ["lx", "Lux"], ["cd", "Candela"], ["u", "atomare Masseneinheit"], ["Bq", "Becquerel"], ["Gy", "Gray"], ["Sv", "Sievert"]] },
];
const EIN_NAME = new Map<string, string>([...EINHEITEN.flatMap((g) => g.tasten), ["L", "Liter"]]);
const VOR_NAME = new Map<string, string>(VORSAETZE);
/** nehmen keinen Vorsatz: sonst läse si.ts z. B. „mrad“ als Meter mal Radiant */
const OHNE_VORSATZ = new Set(["t", "min", "h", "d", "a", "°C", "%", "°", "rad", "cd", "u"]);
const MAX_JE_SEITE = 14;
/** alles, was man als zusammenhängende Buchstaben zu Ende tippen kann („mS“ auf dem Weg zu mSv) */
const WOERTER = [...EIN_NAME.keys()].flatMap((k) => [k, ...(OHNE_VORSATZ.has(k) ? [] : [...VOR_NAME.keys()].map((v) => v + k))]);

const fertig = (x?: Tok) => x?.t === "ein" || x?.t === "hoch" || x?.t === "zu";

/** steht zwischen Taste i−1 und i ein Malpunkt, der von selbst entsteht? (nicht bei Wh und Ah) */
export function punktDavor(toks: readonly Tok[], i: number): boolean {
  const x = toks[i]!, v = toks[i - 1];
  if (!v || !fertig(v) || (x.t !== "ein" && x.t !== "vor" && x.t !== "auf")) return false;
  return !(x.t === "ein" && x.s === "h" && v.t === "ein" && (v.s === "W" || v.s === "A"));
}

function seiteText(toks: readonly Tok[]): string {
  let out = "";
  toks.forEach((x, i) => {
    if (punktDavor(toks, i)) out += "·";
    out += x.s;
    if (x.t === "vor") {
      const n = toks[i + 1];
      if (n?.t !== "ein" || OHNE_VORSATZ.has(n.s)) out += "?";
    }
  });
  return out;
}

const umklammert = (s: string) => {
  if (!s.startsWith("(") || !s.endsWith(")")) return false;
  let tief = 0;
  for (let i = 0; i < s.length - 1; i++) {
    if (s[i] === "(") tief++;
    else if (s[i] === ")" && --tief === 0) return false;
  }
  return true;
};

export function einheitText(m: Pick<Modell, "oben" | "unten">): string {
  const o = seiteText(m.oben);
  if (m.unten === null) return o;
  const u = seiteText(m.unten);
  return `${o || "1"}/${!u ? "?" : u.includes("·") && !umklammert(u) ? `(${u})` : u}`;
}

/** zusammengeschriebene Buchstaben in Tasten zerlegen („kWh“ = k, W, h); null = geht nicht */
function zerlege(s: string): Tok[] | null {
  if (!s) return [];
  if (EIN_NAME.has(s)) return [{ t: "ein", s }];
  if (VOR_NAME.has(s) || s === "u") return [{ t: "vor", s: s === "u" ? "µ" : s }];
  const vor = s[0] === "u" ? "µ" : s[0]!;
  if (VOR_NAME.has(vor)) {
    // Vorsatz und Einheit, dahinter höchstens Einheiten ohne Vorsatz
    for (let i = s.length; i > 1; i--) {
      const kopf = s.slice(1, i);
      if (!EIN_NAME.has(kopf) || OHNE_VORSATZ.has(kopf)) continue;
      const rest = s.slice(i);
      if (!rest) return [{ t: "vor", s: vor }, { t: "ein", s: kopf }];
      if (EIN_NAME.has(rest)) return [{ t: "vor", s: vor }, { t: "ein", s: kopf }, { t: "ein", s: rest }];
    }
  }
  for (let i = s.length - 1; i > 0; i--) {
    if (EIN_NAME.has(s.slice(0, i)) && EIN_NAME.has(s.slice(i))) return [{ t: "ein", s: s.slice(0, i) }, { t: "ein", s: s.slice(i) }];
  }
  return null;
}
const roh = (s: string): Tok[] => [...s].map((c) => ({ t: "roh" as const, s: c }));

function seiteLesen(text: string): Tok[] {
  const out: Tok[] = [];
  for (const st of text.match(/°C|°|%|[A-Za-zΩµ]+|./g) ?? []) {
    if (st === "?") continue;
    if (st === "(") out.push({ t: "auf", s: st });
    else if (st === ")") out.push({ t: "zu", s: st });
    else if (st === "·") out.push({ t: "mal", s: st });
    else if (st === "²" || st === "³") out.push({ t: "hoch", s: st });
    else out.push(...(zerlege(st) ?? roh(st)));
  }
  // Malpunkte, die ohnehin entstehen, sind keine eigene Taste
  return out.filter((x, i) => {
    if (x.t !== "mal") return true;
    const v = out[i - 1], n = out[i + 1];
    return !(v && n && punktDavor([v, n], 1));
  });
}

export function laden(value: string, unit: string): Modell {
  const s = unit.trim()
    .replace(/Ohm/g, "Ω").replace(/\u2126/g, "Ω").replace(/\u03bc/g, "µ").replace(/℃/g, "°C").replace(/Liter/g, "l")
    .replace(/\^2/g, "²").replace(/\^3/g, "³").replace(/\s*[*⋅·]\s*|\s*\/\s*|\s+/g, (x) => (x.includes("/") ? "/" : "·"));
  const cut = s.indexOf("/");
  let oben = s, unten: string | null = null;
  if (cut >= 0) {
    oben = s.slice(0, cut);
    if (oben === "1") oben = "";
    unten = s.slice(cut + 1);
    if (umklammert(unten)) unten = unten.slice(1, -1);
  }
  return {
    value, oben: seiteLesen(oben), unten: unten === null ? null : seiteLesen(unten),
    zone: unten === null ? "oben" : "unten", ziel: unit.trim() ? "einheit" : "zahl", lauf: "", laufN: 0, dach: false,
  };
}

export const seite = (m: Modell): Tok[] => (m.zone === "unten" && m.unten ? m.unten : m.oben);
const mitSeite = (m: Modell, toks: Tok[]): Modell => (m.zone === "unten" && m.unten ? { ...m, unten: toks } : { ...m, oben: toks });
const offeneKlammern = (toks: readonly Tok[]) => toks.reduce((n, x) => n + (x.t === "auf" ? 1 : x.t === "zu" ? -1 : 0), 0);

/** ob eine Taste gerade etwas tut (nur vom schon Geschriebenen abhängig) */
export function erlaubt(m: Modell, a: Aktion["a"]): boolean {
  const toks = seite(m);
  const letzte = toks[toks.length - 1];
  if (a === "hoch") return letzte?.t === "ein" || letzte?.t === "zu" || letzte?.t === "hoch";
  if (a === "mal") return fertig(letzte);
  if (a === "zu") return fertig(letzte) && offeneKlammern(toks) > 0;
  if (a === "auf") return letzte?.t !== "vor";
  return true;
}

function taste(m: Modell, x: Tok): Modell {
  let toks = seite(m);
  const letzte = toks[toks.length - 1];
  if (x.t === "vor" && letzte?.t === "vor") toks = toks.slice(0, -1); // zweiter Vorsatz ersetzt den ersten
  if (x.t === "hoch" && letzte?.t === "hoch") toks = toks.slice(0, -1);
  if (toks.length >= MAX_JE_SEITE) return m;
  return { ...mitSeite(m, [...toks, x]), ziel: "einheit" };
}

function weg(m: Modell): Modell {
  if (m.ziel === "zahl") {
    if (m.value) return { ...m, value: zifferTaste(m.value, "weg") };
    if (!m.oben.length && m.unten === null) return m;
    return weg({ ...m, ziel: "einheit", zone: m.unten ? "unten" : "oben" });
  }
  const toks = seite(m);
  if (toks.length) return mitSeite(m, toks.slice(0, -1));
  if (m.zone === "unten") return { ...m, unten: null, zone: "oben" };
  if (m.unten) return m.unten.length ? weg({ ...m, zone: "unten" }) : { ...m, unten: null };
  return m.value ? { ...m, ziel: "zahl", value: zifferTaste(m.value, "weg") } : { ...m, ziel: "zahl" };
}

function zahl(m: Modell, z: ZiffernTaste): Modell {
  return { ...m, value: zifferTaste(m.value, z), ziel: "zahl" };
}

/** ein Zeichen von der Tastatur */
function tippen(m: Modell, c: string): Modell {
  const inEinheit = m.ziel === "einheit";
  const letzte = seite(m)[seite(m).length - 1];
  if (/^\d$/.test(c)) {
    // „5 1/s“: die 1 über dem Bruchstrich steht von selbst da
    if (c === "1" && inEinheit && m.value && !m.oben.length && m.unten === null) return m;
    // „m2“ und „m^2“: Hochzahl, sobald schon eine Zahl da ist
    if ((c === "2" || c === "3") && inEinheit && (m.dach || m.value) && erlaubt(m, "hoch") && letzte) return taste(m, { t: "hoch", s: c === "2" ? "²" : "³" });
    return zahl(m, c as ZiffernTaste);
  }
  if (c === "²" || c === "³") return erlaubt(m, "hoch") ? taste(m, { t: "hoch", s: c }) : m;
  if (c === "," || c === ".") return inEinheit && c === "." ? (erlaubt(m, "mal") ? taste(m, { t: "mal", s: "·" }) : m) : zahl(m, ",");
  if (c === "-" || c === "−") return zahl(m, "minus");
  if (c === "^") {
    if (inEinheit) return { ...m, dach: true };
    return m.value.endsWith("·10^10") ? { ...m, value: m.value.slice(0, -2) } : m; // „·10^“ ausgeschrieben
  }
  if (c === "*" || c === "·" || c === "⋅") return inEinheit ? (erlaubt(m, "mal") ? taste(m, { t: "mal", s: "·" }) : m) : zahl(m, "pot10");
  if (c === " ") return !inEinheit ? { ...m, ziel: "einheit" } : erlaubt(m, "mal") ? taste(m, { t: "mal", s: "·" }) : m;
  if (c === "/") return { ...m, unten: m.unten ?? [], zone: "unten", ziel: "einheit" };
  if (c === "(") return erlaubt(m, "auf") ? taste(m, { t: "auf", s: c }) : m;
  if (c === ")") return erlaubt(m, "zu") ? taste(m, { t: "zu", s: c }) : m;
  if (!/^[A-Za-zΩµμ°%]$/.test(c)) return m;
  if (c === "C" && letzte?.s === "°" && inEinheit) return mitSeite(m, [...seite(m).slice(0, -1), { t: "ein", s: "°C" }]);
  if (c === "%" || c === "°") return taste(m, { t: "ein", s: c });
  const b = c === "μ" ? "µ" : c;
  const weiter = inEinheit && m.lauf !== "";
  const lauf = weiter ? m.lauf + b : b;
  const vorher = weiter ? seite(m).slice(0, seite(m).length - m.laufN) : seite(m);
  let neu = zerlege(lauf);
  // Anfang eines längeren Namens („mi“ für min, „mo“ für mol)
  if (!neu && WOERTER.some((k) => k.startsWith(lauf))) neu = roh(lauf);
  if (!neu) {
    // gehört nicht mehr dazu: neue Einheit anfangen
    const allein = zerlege(b) ?? roh(b);
    return { ...mitSeite(m, [...seite(m), ...allein].slice(0, MAX_JE_SEITE)), ziel: "einheit", lauf: b, laufN: allein.length };
  }
  if (vorher.length + neu.length > MAX_JE_SEITE) return m;
  return { ...mitSeite(m, [...vorher, ...neu]), ziel: "einheit", lauf, laufN: neu.length };
}

export function druecke(alt: Modell, a: Aktion): Modell {
  if (a.a === "tippen") {
    const neu = tippen(alt, a.c);
    // Buchstabenlauf und „^“ gelten nur unmittelbar weiter
    return /^[A-Za-zµμΩ]$/.test(a.c) ? { ...neu, dach: false } : { ...neu, lauf: "", laufN: 0, dach: a.c === "^" && neu.dach };
  }
  const m = { ...alt, lauf: "", laufN: 0, dach: false };
  switch (a.a) {
    case "ziffer": return a.z === "weg" ? weg(m) : zahl(m, a.z);
    case "weg": return weg(m);
    case "ziel": return { ...m, ziel: a.ziel, zone: a.zone === "unten" && m.unten ? "unten" : a.zone === "oben" ? "oben" : m.zone };
    case "bruch":
      // ohne Bruch: Bruch anlegen (leerer Zähler wird zuerst gefüllt); mit Bruch: zwischen oben und unten wechseln
      if (m.unten === null) return { ...m, unten: [], zone: m.oben.length ? "unten" : "oben", ziel: "einheit" };
      return { ...m, zone: m.zone === "oben" ? "unten" : "oben", ziel: "einheit" };
    case "vor": return taste(m, { t: "vor", s: a.s });
    case "ein": return taste(m, { t: "ein", s: a.s });
    case "hoch": return erlaubt(m, "hoch") ? taste(m, { t: "hoch", s: a.s }) : m;
    case "mal": return erlaubt(m, "mal") ? taste(m, { t: "mal", s: "·" }) : m;
    case "auf": return erlaubt(m, "auf") ? taste(m, { t: "auf", s: "(" }) : m;
    case "zu": return erlaubt(m, "zu") ? taste(m, { t: "zu", s: ")" }) : m;
  }
}

function seiteGesprochen(toks: readonly Tok[]): string {
  const w: string[] = [];
  let vor = "";
  toks.forEach((x, i) => {
    if (punktDavor(toks, i)) w.push("mal");
    if (x.t === "vor") {
      if (toks[i + 1]?.t === "ein") vor = VOR_NAME.get(x.s)!;
      else w.push(`Vorsatz ${VOR_NAME.get(x.s)}, Einheit fehlt`);
    } else if (x.t === "ein") {
      const n = EIN_NAME.get(x.s) ?? x.s;
      w.push(vor ? vor + n.charAt(0).toLowerCase() + n.slice(1) : n);
      vor = "";
    } else w.push(x.t === "hoch" ? (x.s === "²" ? "hoch 2" : "hoch 3") : x.t === "mal" ? "mal" : x.t === "auf" ? "Klammer auf" : x.t === "zu" ? "Klammer zu" : x.s === "/" ? "pro" : x.s);
  });
  return w.join(" ");
}

export function gesprochen(m: Modell): string {
  const zahlText = m.value.replace("·10^", " mal zehn hoch ").replace(/−/g, "minus ");
  const o = seiteGesprochen(m.oben);
  const einheit = m.unten === null ? o : `${o || "eins"} pro ${seiteGesprochen(m.unten) || "noch leer"}`;
  return `${zahlText || "keine Zahl"}, ${einheit || "keine Einheit"}`;
}
