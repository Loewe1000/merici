// „Zwischen-Duell“ (Kl. 10, Kap. 7 Zahlbereiche und Grenzprozesse): Zugspiel. Auf dem Zahlenstrahl stehen 0 und 1. Abwechselnd
// nennt man einen Bruch mit Nenner höchstens N, der echt zwischen den beiden Nachbarn des zuletzt genannten Bruchs liegt.
// Wer keinen mehr findet, verliert. Der Bruch muss neu sein (gekürzt gleicher Wert zählt als genannt).
// Strategie: Wie viele ungenannte Brüche liegen in jeder Lücke? Wer so nennt, dass links und rechts eine gerade Anzahl
// bleibt, gewinnt (die Gesamtzahl der Brüche zwischen 0 und 1 ist immer ungerade, wer anfängt kann das erzwingen).
import { anderer, type SpielDef, type Sitz } from "@schule/kern/src/spiele/types";

export interface Bruch { p: number; q: number }
export interface DuellZug { p: number; q: number }
/** `verfallen`: der Zug davor ist nach zwei Fehlgriffen verfallen (wer, und der zuletzt getippte Bruch) */
export interface DuellSchritt { sitz: Sitz; bruch: Bruch; links: Bruch; rechts: Bruch; verfallen?: { sitz: Sitz; bruch: Bruch } }

export interface DuellStand {
  variante: string;
  nenner: number;
  /** alle gekürzten Brüche zwischen 0 und 1 mit Nenner höchstens N (Reihenfolge: Nenner, dann Zähler) */
  alle: Bruch[];
  /** bisher genannte Brüche (ohne 0 und 1) */
  genannt: Bruch[];
  /** Grenzen der aktuellen Lücke: Nachbarn des zuletzt genannten Bruchs, am Anfang 0 und 1 */
  lo: Bruch;
  hi: Bruch;
  amZug: Sitz;
  verlauf: DuellSchritt[];
  sieger: Sitz | null;
  /** Fehlgriffe (Bruch nicht in der Lücke) des Spielers am Zug; beim zweiten verfällt der Zug */
  fehlgriffe: number;
  /** Meldung zum letzten Fehlgriff, mit dem Sitz, der ihn gemacht hat */
  meldung: { sitz: Sitz; text: string } | null;
  /** verfallener Zug, der noch in keinem Schritt des Verlaufs steht */
  verfallen?: { sitz: Sitz; bruch: Bruch } | null;
}

export const NULL: Bruch = { p: 0, q: 1 };
export const EINS: Bruch = { p: 1, q: 1 };

export const ggt = (a: number, b: number): number => (b === 0 ? Math.abs(a) : ggt(b, a % b));
/** a < b ? −1 : a = b ? 0 : 1 (Kreuzprodukt, exakt) */
export const vergleich = (a: Bruch, b: Bruch) => Math.sign(a.p * b.q - b.p * a.q);
export const gleich = (a: Bruch, b: Bruch) => vergleich(a, b) === 0;
export const kuerze = (b: Bruch): Bruch => { const g = ggt(b.p, b.q) || 1; return { p: b.p / g, q: b.q / g }; };
export const text = (b: Bruch) => (b.q === 1 ? String(b.p) : `${b.p}/${b.q}`);

export const DUELL_VARIANTEN: Record<string, { nenner: number; titel: string; kurz: string }> = {
  sechs: { nenner: 6, titel: "Nenner bis 6", kurz: "Hier liegen 11 Brüche zwischen 0 und 1." },
  zehn: { nenner: 10, titel: "Nenner bis 10", kurz: "Bei 31 Brüchen lohnt sich das Zählen." },
  zwoelf: { nenner: 12, titel: "Nenner bis 12", kurz: "Bei 45 Brüchen für Profis." },
};

export function alleBrueche(nenner: number): Bruch[] {
  const out: Bruch[] = [];
  for (let q = 2; q <= nenner; q++) for (let p = 1; p < q; p++) if (ggt(p, q) === 1) out.push({ p, q });
  return out;
}

const zwischen = (b: Bruch, lo: Bruch, hi: Bruch) => vergleich(lo, b) < 0 && vergleich(b, hi) < 0;

/** Noch nicht genannte Brüche in der aktuellen Lücke */
export function erlaubte(stand: DuellStand): Bruch[] {
  return stand.alle.filter((b) => zwischen(b, stand.lo, stand.hi) && !stand.genannt.some((g) => gleich(g, b)));
}

/**
 * Wie viele Brüche bleiben links und rechts von x übrig? Gezählt wird in der Lücke zwischen den Nachbarn von x:
 * Das sind die Nachbarn des zuletzt genannten Bruchs, aber nur auf der Seite von x (der letzte Bruch trennt die Lücke).
 */
export function seiten(stand: DuellStand, x: Bruch): [number, number] {
  const letzter = stand.verlauf.length ? stand.verlauf[stand.verlauf.length - 1].bruch : null;
  let von = stand.lo, bis = stand.hi;
  if (letzter) { if (vergleich(x, letzter) < 0) bis = letzter; else von = letzter; }
  let l = 0, r = 0;
  for (const b of erlaubte(stand)) {
    if (vergleich(b, von) <= 0 || vergleich(b, bis) >= 0) continue;
    const v = vergleich(b, x);
    if (v < 0) l++;
    else if (v > 0) r++;
  }
  return [l, r];
}

/** Erklärung, warum ein Bruch nicht gilt (für die Rückmeldung, ohne einen guten Zug zu verraten) */
export function ungueltig(stand: DuellStand, b: Bruch): string | null {
  const k = kuerze(b);
  if (!Number.isInteger(b.p) || !Number.isInteger(b.q) || b.q <= 0 || b.p <= 0) return "Wähle einen Bruch aus.";
  if (b.q > stand.nenner) return `Der Nenner darf höchstens ${stand.nenner} sein.`;
  if (vergleich(k, NULL) <= 0 || vergleich(k, EINS) >= 0) return `${text(b)} liegt nicht zwischen 0 und 1.`;
  if (stand.genannt.some((g) => gleich(g, k))) return `${text(k)} wurde schon genannt${b.q !== k.q ? ` (${text(b)} ist gekürzt ${text(k)})` : ""}.`;
  if (vergleich(k, stand.lo) <= 0 || vergleich(k, stand.hi) >= 0) return `${text(k)} liegt nicht in der Lücke zwischen ${text(stand.lo)} und ${text(stand.hi)}.`;
  return null;
}

export const zwischenduell: SpielDef<DuellStand, DuellZug> = {
  id: "zwischen-duell",
  titel: "Zwischen-Duell",
  tippNachNiederlage: "Zähle nach deinem Zug, wie viele Brüche links und rechts noch in der Lücke liegen. Welche Anzahl ist für dich günstig?",
  varianten: Object.entries(DUELL_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: "Wer keinen neuen Bruch in der Lücke mehr findet, verliert. Überlege gut, wer anfangen soll.", anleitung: "Nenne abwechselnd Brüche. Tippe einen Bruch an, der zwischen den Nachbarn des letzten Bruchs liegt." })),
  start(variante, _rnd, beginnt) {
    const id = DUELL_VARIANTEN[variante] ? variante : "sechs";
    const nenner = DUELL_VARIANTEN[id].nenner;
    return { variante: id, nenner, alle: alleBrueche(nenner), genannt: [], lo: NULL, hi: EINS, amZug: beginnt, verlauf: [], sieger: null, fehlgriffe: 0, meldung: null };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const b: Bruch = { p: typeof zug?.p === "number" ? zug.p : NaN, q: typeof zug?.q === "number" ? zug.q : NaN };
    const fehler = ungueltig(stand, b);
    if (fehler) {
      if (!/liegt nicht in der Lücke/.test(fehler)) return fehler;
      // Fehlgriff: der erste ist eine Warnung, der zweite verliert den Zug
      const n = stand.fehlgriffe + 1;
      if (n < 2) return { ...stand, fehlgriffe: n, meldung: { sitz, text: `${fehler} Vergleiche den Bruch mit den Grenzen. Beim nächsten Fehlgriff verfällt dein Zug.` } };
      return { ...stand, fehlgriffe: 0, amZug: anderer(sitz), meldung: { sitz, text: `${fehler} Dein Zug verfällt.` }, verfallen: { sitz, bruch: kuerze(b) } };
    }
    const k = kuerze(b);
    // neue Lücke: die Nachbarn des neuen Bruchs unter allen genannten Zahlen (mit 0 und 1)
    const punkte = [NULL, ...stand.genannt, EINS];
    const links = punkte.filter((x) => vergleich(x, k) < 0).reduce((m, x) => (vergleich(x, m) > 0 ? x : m), NULL);
    const rechts = punkte.filter((x) => vergleich(x, k) > 0).reduce((m, x) => (vergleich(x, m) < 0 ? x : m), EINS);
    const neu: DuellStand = {
      ...stand,
      genannt: [...stand.genannt, k],
      lo: links,
      hi: rechts,
      amZug: anderer(sitz),
      verlauf: [...stand.verlauf, { sitz, bruch: k, links, rechts, ...(stand.verfallen ? { verfallen: stand.verfallen } : {}) }],
      verfallen: null,
      sieger: null,
      fehlgriffe: 0,
      meldung: null,
    };
    // wer als Nächster keinen Bruch mehr findet, hat verloren
    neu.sieger = erlaubte(neu).length === 0 ? sitz : null;
    return neu;
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, _sitz, stufe, rnd) {
    const frei = erlaubte(stand);
    const zufall = () => frei[Math.floor(rnd() * frei.length)];
    // einen Bruch, der als Letzter noch geht, sieht jede Stufe
    const letzter = frei.length === 1 ? frei[0] : undefined;
    if (letzter) return letzter;
    const gut = frei.filter((b) => { const [l, r] = seiten(stand, b); return l % 2 === 0 && r % 2 === 0; });
    // nach dem Zug bleiben links und rechts gerade viele Brüche: dann gewinnt, wer dran war
    if (stufe === 1 || gut.length === 0) return zufall();
    if (stufe === 2 && rnd() < 0.5) return zufall();
    return gut[Math.floor(rnd() * gut.length)];
  },
};
