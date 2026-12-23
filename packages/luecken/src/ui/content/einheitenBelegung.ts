// Belegungsplan der Einheitentastatur (einheitenTastatur.tsx) als Daten: Ebenen, Tasten, Beschriftung, Einfügung, gesprochener Name,
// Alternativen für langes Drücken. Die Belegung hängt nie von der Aufgabe ab (verrät nichts über die Lösung), Fachteile können
// Tasten ergänzen, indem sie eigene Pläne bauen (siehe `ebeneMit`). Reine Daten und Funktionen, kein React.

/** Was eine Taste tut */
export type Aktion =
  /** Zeichen tippen (Buchstaben, Ziffern, Minus) */
  | { a: "text"; text: string }
  /** LaTeX einfügen; platz = die erste Lücke (#?) wird markiert, `#@` nimmt das Davorstehende auf (Bruch) */
  | { a: "latex"; latex: string; platz?: boolean }
  | { a: "befehl"; befehl: "moveToPreviousChar" | "moveToNextChar" | "deleteBackward" }
  /** Hochzahl zum Davorstehenden; die nächsten Ziffern und das Minus stehen in der Hochzahl, jede andere Taste verlässt sie */
  | { a: "hoch" }
  /** ·10ⁿ: Malpunkt, 10 und Hochzahl */
  | { a: "pot10" }
  | { a: "bruch" }
  | { a: "umschalt" }
  | { a: "ebene"; ebene: "buchstaben" | "griechisch" | "zahlen" }
  | { a: "enter" }
  /** Zwischenablage einfügen (Taschenrechner-Ergebnis): gelesen und als Größe gesetzt */
  | { a: "einfuegen" }
  | { a: "weg" };

/** Alternative beim langen Drücken */
export interface Alternative {
  label: string;
  /** gesprochener Name */
  name: string;
  tun: Aktion;
  /** Zeichen, die diese Taste in den Eingabetext bringt (für den Selbsttest: Einheit lässt sich schreiben) */
  chars: string;
}

export interface Taste {
  id: string;
  label: string;
  /** gesprochener Name (aria-label) */
  name: string;
  tun: Aktion;
  chars: string;
  lang?: Alternative[];
  /** Breite relativ zu einer Normaltaste (Standard 1) */
  breit?: number;
  /** Funktionstaste (anders gefärbt) */
  fn?: boolean;
}

export type Ebene = "klein" | "gross" | "griechisch" | "griechischGross";
/** zahlen = zusätzliche erste Seite mit Ziffern und Zeichen (schmale Belegung) */
export type Belegung = Record<Ebene, Taste[][]> & { zahlen?: Taste[][] };

const text = (c: string): Aktion => ({ a: "text", text: c });
const alt = (label: string, name: string, tun: Aktion, chars = label): Alternative => ({ label, name, tun, chars });

/** Griechische Buchstaben: Klein, Groß (leer = gleicht einem lateinischen Buchstaben, kein eigener Großbuchstabe), gesprochener Name */
export const GRIECHISCH: readonly (readonly [string, string, string])[] = [
  ["α", "", "Alpha"], ["β", "", "Beta"], ["γ", "Γ", "Gamma"], ["δ", "Δ", "Delta"], ["ε", "", "Epsilon"], ["ζ", "", "Zeta"],
  ["η", "", "Eta"], ["θ", "Θ", "Theta"], ["ι", "", "Iota"], ["κ", "", "Kappa"], ["λ", "Λ", "Lambda"], ["µ", "", "Mikro oder My"],
  ["ν", "", "Ny"], ["ξ", "Ξ", "Xi"], ["ο", "", "Omikron"], ["π", "Π", "Pi"], ["ρ", "", "Rho"], ["σ", "Σ", "Sigma"],
  ["τ", "", "Tau"], ["υ", "", "Ypsilon"], ["φ", "Φ", "Phi"], ["χ", "", "Chi"], ["ψ", "Ψ", "Psi"], ["ω", "Ω", "Omega"],
];

/** Aktion für ein griechisches Zeichen: µ und Ω als Befehl (aufrecht, wie in Einheiten), die übrigen als Zeichen */
const griechAktion = (c: string): Aktion => (c === "\u00b5" ? { a: "latex", latex: "\\mu " } : c === "\u03a9" ? { a: "latex", latex: "\\Omega " } : text(c));
const griech = (c: string, name: string, gross = false): Alternative => alt(c, gross ? `${name} groß` : name, griechAktion(c), c === "\u00b5" ? "\u00b5\u03bc" : c === "\u03a9" ? "\u03a9\u2126" : c);
const G = (c: string): Alternative => {
  const row = GRIECHISCH.find((g) => g[0] === c || g[1] === c)!;
  return griech(c, row[2], c === row[1]);
};

/** langes Drücken: Buchstabe → Griechisch (klein und groß getrennt) */
const LANG_KLEIN: Record<string, string[]> = {
  m: ["µ"], o: ["ω"], l: ["λ"], r: ["ρ"], p: ["φ", "π"], d: ["δ", "Δ"], a: ["α"], b: ["β"], t: ["τ", "θ"], s: ["σ"], e: ["ε", "η"], g: ["γ"],
};
const LANG_GROSS: Record<string, string[]> = {
  O: ["Ω"], D: ["Δ"], P: ["Φ", "Π"], S: ["Σ"], G: ["Γ"], L: ["Λ"], T: ["Θ"],
};

const buchstabe = (c: string, gross: boolean): Taste => {
  const lang = (gross ? LANG_GROSS : LANG_KLEIN)[c];
  return { id: c, label: c, name: gross ? `großes ${c}` : c, tun: text(c), chars: c, ...(lang ? { lang: lang.map(G) } : {}) };
};
const zeile = (letters: string, gross: boolean) => [...letters].map((c) => buchstabe(gross ? c.toUpperCase() : c, gross));
const ziffer = (c: string): Taste => ({ id: c, label: c, name: c, tun: text(c), chars: c });

const KOMMA: Taste = { id: "komma", label: ",", name: "Komma", tun: { a: "latex", latex: "{,}" }, chars: "," };
const LOESCHEN: Taste = { id: "loeschen", label: "⌫", name: "Löschen", tun: { a: "befehl", befehl: "deleteBackward" }, chars: "", fn: true, breit: 1.3 };
const MIKRO: Taste = { id: "mikro", label: "µ", name: "Mikro", tun: { a: "latex", latex: "\\mu " }, chars: "\u00b5\u03bc" };
const OHM: Taste = { id: "ohm", label: "Ω", name: "Ohm", tun: { a: "latex", latex: "\\Omega " }, chars: "\u03a9\u2126" };
const GRAD: Taste = { id: "grad", label: "°", name: "Grad", tun: { a: "latex", latex: "\\degree " }, chars: "°" };
const PROZENT: Taste = { id: "prozent", label: "%", name: "Prozent", tun: { a: "latex", latex: "\\%" }, chars: "%" };
const MAL: Taste = { id: "mal", label: "·", name: "Malpunkt", tun: { a: "latex", latex: "\\cdot " }, chars: "·" };
const BRUCH: Taste = { id: "bruch", label: "/", name: "Bruch", tun: { a: "bruch" }, chars: "/" };
const KLAMMER: Taste = { id: "klammer", label: "( )", name: "Klammerpaar", tun: { a: "latex", latex: "(#?)", platz: true }, chars: "()" };
const HOCH: Taste = { id: "hoch", label: "xⁿ", name: "hoch", tun: { a: "hoch" }, chars: "^" };
const LINKS: Taste = { id: "links", label: "←", name: "Cursor nach links", tun: { a: "befehl", befehl: "moveToPreviousChar" }, chars: "", fn: true };
const RECHTS: Taste = { id: "rechts", label: "→", name: "Cursor nach rechts", tun: { a: "befehl", befehl: "moveToNextChar" }, chars: "", fn: true };
const POT10: Taste = { id: "pot10", label: "·10ⁿ", name: "mal zehn hoch", tun: { a: "pot10" }, chars: "·10^", breit: 1.7 };
const MINUS: Taste = { id: "minus", label: "−", name: "Minus", tun: text("-"), chars: "-" };
const LEER: Taste = { id: "leer", label: "␣", name: "Leerzeichen", tun: { a: "latex", latex: "\\," }, chars: " ", breit: 3.6 };
const EINFUEGEN: Taste = { id: "einfuegen", label: "Einfügen", name: "Einfügen", tun: { a: "einfuegen" }, chars: "", fn: true, breit: 1.9 };
const PRUEFEN: Taste = { id: "pruefen", label: "Prüfen", name: "Prüfen", tun: { a: "enter" }, chars: "", fn: true, breit: 2.3 };
const WEG: Taste = { id: "weg", label: "▾", name: "Tastatur weg", tun: { a: "weg" }, chars: "", fn: true, breit: 1.3 };
const UMSCHALT: Taste = { id: "umschalt", label: "⇧", name: "Umschalttaste", tun: { a: "umschalt" }, chars: "", fn: true, breit: 1.4 };
const GRIECH_TASTE: Taste = { id: "griechisch", label: "αβγ", name: "Griechische Buchstaben", tun: { a: "ebene", ebene: "griechisch" }, chars: "", fn: true, breit: 1.7 };
const ABC_TASTE: Taste = { id: "abc", label: "abc", name: "Buchstaben", tun: { a: "ebene", ebene: "buchstaben" }, chars: "", fn: true, breit: 1.7 };

const unten = (zurueck: Taste): Taste[] => [zurueck, POT10, MINUS, LEER, EINFUEGEN, PRUEFEN, WEG];

function lateinisch(gross: boolean): Taste[][] {
  return [
    [..."1234567890"].map(ziffer).concat([KOMMA, LOESCHEN]),
    [...zeile("qwertzuiop", gross), MIKRO, OHM],
    [...zeile("asdfghjkl", gross), GRAD, PROZENT, MAL],
    [UMSCHALT, ...zeile("yxcvbnm", gross), BRUCH, KLAMMER, HOCH, LINKS, RECHTS],
    unten(GRIECH_TASTE),
  ];
}

function griechisch(gross: boolean): Taste[][] {
  const taste = ([klein, grossBuchstabe, name]: readonly [string, string, string]): Taste => {
    const c = gross && grossBuchstabe ? grossBuchstabe : klein;
    const a = griech(c, name, gross && !!grossBuchstabe);
    return { id: c, label: c, name: a.name, tun: a.tun, chars: a.chars };
  };
  const reihe = (von: number, bis: number) => GRIECHISCH.slice(von, bis).map(taste);
  return [
    [...reihe(0, 11), LOESCHEN],
    reihe(11, 23),
    [UMSCHALT, ...reihe(23, 24), KOMMA, MAL, BRUCH, KLAMMER, HOCH, LINKS, RECHTS],
    unten(ABC_TASTE),
  ];
}

/** Grundbelegung: Buchstaben klein und groß (QWERTZ), Griechisch klein und groß */
export const BELEGUNG: Belegung = {
  klein: lateinisch(false),
  gross: lateinisch(true),
  griechisch: griechisch(false),
  griechischGross: griechisch(true),
};

// Schmale Belegung fürs Handy: höchstens sieben Tasten je Reihe (auch bei 360 px mindestens 44 px breit), dafür zwei Seiten
const ZAHLEN_TASTE: Taste = { id: "zahlen", label: "123", name: "Ziffern und Zeichen", tun: { a: "ebene", ebene: "zahlen" }, chars: "", fn: true };
const schmalUnten = (...links: Taste[]): Taste[] => [...links, { ...PRUEFEN, breit: 2 }, { ...WEG, breit: 1 }];
const gleich = (t: Taste): Taste => ({ ...t, breit: 1 });

const ZAHLEN: Taste[][] = [
  [..."12345"].map(ziffer).concat([KOMMA, gleich(LOESCHEN)]),
  [..."67890"].map(ziffer).concat([MINUS, gleich(POT10)]),
  [BRUCH, HOCH, KLAMMER, MAL, MIKRO, OHM, GRAD],
  [PROZENT, LINKS, RECHTS, gleich(LEER), { ...EINFUEGEN, breit: 2 }],
  schmalUnten({ ...ABC_TASTE, breit: 2 }, gleich(GRIECH_TASTE)),
];

function schmalLateinisch(gross: boolean): Taste[][] {
  return [
    zeile("qwertzu", gross),
    zeile("iopasdf", gross),
    zeile("ghjklyx", gross),
    [gleich(UMSCHALT), ...zeile("cvbnm", gross), gleich(LOESCHEN)],
    schmalUnten(ZAHLEN_TASTE, BRUCH, MAL),
  ];
}

function schmalGriechisch(gross: boolean): Taste[][] {
  const zeichen = griechisch(gross).flat().filter((t) => !t.fn && GRIECHISCH.some((g) => g[0] === t.id || g[1] === t.id));
  return [
    zeichen.slice(0, 7),
    zeichen.slice(7, 14),
    zeichen.slice(14, 21),
    [gleich(UMSCHALT), ...zeichen.slice(21), gleich(LOESCHEN)],
    schmalUnten(ZAHLEN_TASTE, { ...ABC_TASTE, breit: 1 }, BRUCH),
  ];
}

export const BELEGUNG_SCHMAL: Belegung = {
  zahlen: ZAHLEN,
  klein: schmalLateinisch(false),
  gross: schmalLateinisch(true),
  griechisch: schmalGriechisch(false),
  griechischGross: schmalGriechisch(true),
};

/** Zeichen, die eine Taste in den Eingabetext bringt, mit allen Alternativen */
const zeichenDerTaste = (t: Taste) => t.chars + (t.lang ?? []).map((l) => l.chars).join("");

/** alle Zeichen, die sich mit der Tastatur schreiben lassen (alle Ebenen, langes Drücken eingeschlossen) */
export function schreibbareZeichen(belegung: Belegung = BELEGUNG): Set<string> {
  const out = new Set<string>();
  for (const ebene of Object.values(belegung)) for (const reihe of ebene) for (const t of reihe) for (const c of zeichenDerTaste(t)) out.add(c);
  return out;
}

const HOCH_ZEICHEN: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };

/** Einheit oder Größe als Folge von Tastenzeichen: Hochzahlen aus Hochzeichen („s⁻²“) werden zu „^-2“ (Taste „hoch“, Minus, Ziffer), „*“ und „⋅“ zum Malpunkt */
export function alsTastenzeichen(textIn: string): string {
  return textIn.replace(/[*⋅]/g, "·").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (run) => "^" + [...run].map((c) => HOCH_ZEICHEN[c]).join(""));
}

/** Zeichen von text, die sich mit der Tastatur nicht schreiben lassen (leer = alles schreibbar) */
export function fehlendeZeichen(textIn: string, belegung: Belegung = BELEGUNG): string[] {
  const da = schreibbareZeichen(belegung);
  return [...new Set([...alsTastenzeichen(textIn)].filter((c) => !da.has(c)))];
}
