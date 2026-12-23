// TEST, Variante C „Schreiben“: die ganze Größe steht wie auf Papier in EINEM Feld (GroesseField mit eigener Einheitentastatur),
// darunter in Worten, wie die App sie liest („72 Kilometer pro Stunde“). Die Lesart hängt nur von der Eingabe ab, nie von der
// Aufgabe, und sagt nichts über richtig oder falsch. Keine Vervollständigung, keine Vorschläge.
import { useId, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import { parseNumber, parseUnit } from "../../../content/si";
import { GroesseField } from "../groesseFeld";
import { GroesseAnzeige } from "./anzeige";
import { useTastenfeldPlatz } from "./platz";
import { einheitFehlt, type EinheitVariante, type EinheitVarianteProps } from "./typen";
import "./VarianteC.css";

// Namen aller Einheiten und Vorsätze aus content/si.ts. [Name, Mehrzahl, steht mit Vorsatz]
const EINHEITEN: Record<string, readonly [string, string, boolean]> = {
  m: ["Meter", "Meter", true], g: ["Gramm", "Gramm", true], t: ["Tonne", "Tonnen", false],
  s: ["Sekunde", "Sekunden", true], min: ["Minute", "Minuten", false], h: ["Stunde", "Stunden", false],
  d: ["Tag", "Tage", false], a: ["Jahr", "Jahre", false],
  A: ["Ampere", "Ampere", true], K: ["Kelvin", "Kelvin", true], "°C": ["Grad Celsius", "Grad Celsius", false],
  mol: ["Mol", "Mol", true], cd: ["Candela", "Candela", false], lx: ["Lux", "Lux", true],
  N: ["Newton", "Newton", true], J: ["Joule", "Joule", true], W: ["Watt", "Watt", true], Pa: ["Pascal", "Pascal", true],
  bar: ["Bar", "Bar", true], C: ["Coulomb", "Coulomb", true], V: ["Volt", "Volt", true], "Ω": ["Ohm", "Ohm", true],
  F: ["Farad", "Farad", true], H: ["Henry", "Henry", true], T: ["Tesla", "Tesla", true], Wb: ["Weber", "Weber", true],
  Hz: ["Hertz", "Hertz", true], Bq: ["Becquerel", "Becquerel", true], Gy: ["Gray", "Gray", true], Sv: ["Sievert", "Sievert", true],
  eV: ["Elektronvolt", "Elektronvolt", true], l: ["Liter", "Liter", true], L: ["Liter", "Liter", true],
  cal: ["Kalorie", "Kalorien", true], u: ["atomare Masseneinheit", "atomare Masseneinheiten", false],
  "%": ["Prozent", "Prozent", false], "°": ["Grad", "Grad", false], rad: ["Radiant", "Radiant", false],
};

const VORSAETZE: readonly (readonly [string, string])[] = [
  // „da“ steht vorn: längster Vorsatz zuerst
  ["da", "Deka"], ["Y", "Yotta"], ["Z", "Zetta"], ["E", "Exa"], ["P", "Peta"], ["T", "Tera"], ["G", "Giga"], ["M", "Mega"],
  ["k", "Kilo"], ["h", "Hekto"], ["d", "Dezi"], ["c", "Zenti"], ["m", "Milli"], ["µ", "Mikro"], ["u", "Mikro"], ["n", "Nano"],
  ["p", "Piko"], ["f", "Femto"], ["a", "Atto"],
];

interface Wort { eins: string; viele: string; basis: string; vorsatz: boolean }

/** ein Symbol, mit oder ohne Vorsatz („kW“, „µA“, „min“) */
function symbol(sym: string): Wort | null {
  const genau = EINHEITEN[sym];
  if (genau) return { eins: genau[0], viele: genau[1], basis: sym, vorsatz: false };
  for (const [zeichen, name] of VORSAETZE) {
    if (!sym.startsWith(zeichen)) continue;
    const basis = sym.slice(zeichen.length);
    const e = EINHEITEN[basis];
    if (e?.[2]) return { eins: name + e[0].toLowerCase(), viele: name + e[1].toLowerCase(), basis, vorsatz: true };
  }
  return null;
}

/** Paare, die im Deutschen ein Wort sind („Newtonmeter“, „Kilowattstunde“); alle anderen Produkte heißen „… mal …“ */
const EIN_WORT = new Set(["N m", "W s", "W h", "A s", "A h", "V s", "J s", "V A"]);
const verbinde = (kopf: Wort, ende: Wort): Wort | null =>
  EIN_WORT.has(`${kopf.basis} ${ende.basis}`) && !ende.vorsatz
    ? { eins: kopf.eins + ende.eins.toLowerCase(), viele: kopf.eins + ende.viele.toLowerCase(), basis: "", vorsatz: kopf.vorsatz }
    : null;

type Faktor =
  | { art: "wort"; wort: Wort; exp: number | null }
  | { art: "klammer"; inhalt: Produkt; exp: number | null }
  | { art: "eins" }
  | { art: "leer" };
interface Produkt { faktoren: Faktor[]; nenner: Produkt | null }

const HOCH: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };

/** Aufbau der Einheit wie in parseUnit (si.ts), damit die Worte genau das sagen, was gerechnet wird. Leere Plätze werden zu „…“. */
function zerlege(text: string): Produkt | null {
  const s = text
    .replace(/Ohm/g, "Ω").replace(/\u2126/g, "Ω").replace(/\u03bc/g, "µ").replace(/℃/g, "°C").replace(/Liter/g, "l").replace(/Std\.?/g, "h")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => "^" + [...m].map((c) => HOCH[c]).join(""))
    .trim();
  let pos = 0;
  const leerzeichen = () => { while (s[pos] === " ") pos++; };
  const faktor = (): Faktor[] | null => {
    leerzeichen();
    let f: Faktor[];
    if (s[pos] === "(") {
      pos++;
      const inhalt = produkt();
      leerzeichen();
      if (!inhalt || s[pos] !== ")") return null;
      pos++;
      f = [{ art: "klammer", inhalt, exp: 1 }];
    } else if (s[pos] === undefined || s[pos] === ")" || s[pos] === "/") {
      return [{ art: "leer" }];
    } else if (/^1(?!\d)/.test(s.slice(pos))) {
      pos++;
      f = [{ art: "eins" }];
    } else {
      const m = /^(°C|°|%|[A-Za-zΩµ]+)/.exec(s.slice(pos));
      if (!m) return null;
      pos += m[0].length;
      const sym = m[0];
      const einzeln = symbol(sym);
      if (einzeln) f = [{ art: "wort", wort: einzeln, exp: 1 }];
      else {
        // zusammengeschrieben: Symbol (auch mit Vorsatz) und dahinter eine Einheit ohne Vorsatz
        let paar: Faktor[] | null = null;
        for (let i = 1; i < sym.length && !paar; i++) {
          const kopf = symbol(sym.slice(0, i));
          const ende = EINHEITEN[sym.slice(i)] ? symbol(sym.slice(i)) : null;
          if (kopf && ende) paar = [{ art: "wort", wort: kopf, exp: 1 }, { art: "wort", wort: ende, exp: 1 }];
        }
        if (!paar) return null;
        f = paar;
      }
    }
    leerzeichen();
    if (s[pos] === "^") {
      pos++;
      const m = /^(?:\((-?\d*)\)|(-?\d+))?/.exec(s.slice(pos))!;
      pos += m[0].length;
      const zahl = m[1] ?? m[2] ?? "";
      const exp = /\d/.test(zahl) ? Number(zahl) : null;
      const letzter = f[f.length - 1]!;
      if (f.length > 1) f = [{ art: "klammer", inhalt: { faktoren: f, nenner: null }, exp }];
      else if (letzter.art === "wort" || letzter.art === "klammer") letzter.exp = exp;
    }
    return f;
  };
  const produkt = (): Produkt | null => {
    const faktoren: Faktor[] = [];
    for (;;) {
      const f = faktor();
      if (!f) return null;
      faktoren.push(...f);
      leerzeichen();
      const c = s[pos];
      if (c === undefined || c === ")") return { faktoren, nenner: null };
      if (c === "/") {
        pos++;
        const nenner = produkt();
        return nenner ? { faktoren, nenner } : null;
      }
      if (c === "·" || c === "*" || c === "⋅") pos++;
    }
  };
  const p = produkt();
  return p && pos === s.length ? p : null;
}

const ZAHLWORT = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"];
const zahlwort = (n: number) => `${n < 0 ? "minus " : ""}${ZAHLWORT[Math.abs(n)] ?? Math.abs(n)}`;

function mitHochzahl(wort: string, exp: number | null): string {
  if (exp === 1) return wort;
  if (exp === null) return `${wort} hoch …`;
  // „Quadratmeter“, „Kubikzentimeter“, „Quadratsekunde“; bei mehreren Wörtern lieber „hoch“
  if ((exp === 2 || exp === 3) && !wort.includes(" ") && !/^(Prozent|Grad)/.test(wort)) return (exp === 2 ? "Quadrat" : "Kubik") + wort.toLowerCase();
  return `${wort} hoch ${zahlwort(exp)}`;
}

/** Klammer, die allein steht (Zähler und Nenner eines Bruchs), weglassen */
function auspacken(p: Produkt): Produkt {
  const [f] = p.faktoren;
  if (p.faktoren.length !== 1 || f?.art !== "klammer" || f.exp !== 1) return p;
  if (!p.nenner) return auspacken(f.inhalt);
  // „(1)/(s)“, „(km)/(h)“: Klammer um den ganzen Zähler
  return f.inhalt.nenner ? p : { faktoren: f.inhalt.faktoren, nenner: p.nenner };
}

function worte(produkt: Produkt, imNenner: boolean, mehrzahl: boolean): string {
  const p = auspacken(produkt);
  // „N·m“ → ein Wort
  const faktoren: Faktor[] = [];
  for (const f of p.faktoren) {
    const davor = faktoren[faktoren.length - 1];
    const eins = davor?.art === "wort" && davor.exp === 1 && f.art === "wort" && f.exp === 1 ? verbinde(davor.wort, f.wort) : null;
    if (eins) faktoren[faktoren.length - 1] = { art: "wort", wort: eins, exp: 1 };
    else faktoren.push(f);
  }
  const teile = faktoren.map((f, i) => {
    if (f.art === "leer") return "…";
    if (f.art === "eins") return "eins";
    if (f.art === "wort") return mitHochzahl(mehrzahl && faktoren.length === 1 ? f.wort.viele : f.wort.eins, f.exp);
    const inhalt = worte(f.inhalt, imNenner, false);
    if (f.exp !== 1) return `(${inhalt}) ${f.exp === null ? "hoch …" : `hoch ${zahlwort(f.exp)}`}`;
    return f.inhalt.nenner && i < faktoren.length - 1 ? `${inhalt},` : inhalt;
  });
  let zaehler = teile.join(imNenner ? " und " : " mal ").replace(/, und /g, ", mal ");
  if (!p.nenner) return zaehler;
  // „1/s“ heißt „pro Sekunde“
  if (faktoren.length === 1 && faktoren[0]!.art === "eins") zaehler = "";
  return `${zaehler}${zaehler ? " " : ""}pro ${worte(p.nenner, true, false)}`;
}

const HOCHGESTELLT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const zahlSatz = (zahl: string) =>
  zahl.trim()
    .replace(/\^\s*\(?(-?)(\d*)\)?/, (_, minus: string, n: string) => (n ? (minus ? "⁻" : "") + [...n].map((c) => HOCHGESTELLT[Number(c)]).join("") : "^…"))
    .replace(/-/g, "−");

const UNBEKANNT = "Diese Einheit kenne ich noch nicht.";
/** Maßzahl am Anfang, auch mit „·10^…“ */
const ZAHL = /^([-−]?\s*[\d,.][\d.,\s]*(?:[eE][-+]?\d+)?(?:\s*[·*⋅×x]\s*10(?!\d)\s*(?:\^\s*\(?-?\d*\)?|[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?)?)\s*(.*)$/;

/** Satz unter dem Feld zur gespeicherten Eingabe; leer = nichts anzeigen */
export function lesart(value: string, unit: string): string {
  let zahl = value.trim();
  let einheit = unit.trim();
  // nicht als Größe lesbare Eingaben stehen ganz in value
  if (!einheit) {
    const m = ZAHL.exec(zahl);
    if (m) { zahl = m[1]!; einheit = m[2]!.trim(); }
    else { einheit = /^[-−+]?$/.test(zahl) ? "" : zahl; zahl = ""; }
  }
  // „·“ direkt nach der Zahl: die Zehnerpotenz ist noch nicht fertig
  if (!einheit || (zahl && /^[·*⋅]/.test(einheit))) return "";
  if (/^\(\s*[-−]?\d[\d.,]*\s*[A-Za-zΩµ°%]/.test(einheit)) return "Schreibe die Zahl vor den Bruch.";
  const halb = /\(\)|[·/]$/.test(einheit);
  const aufbau = halb || parseUnit(einheit) ? zerlege(einheit.replace(/(?<!\^)\(\)/g, "( )")) : null;
  if (!aufbau) return UNBEKANNT;
  const satz = worte(aufbau, false, !!zahl && parseNumber(zahl) !== 1);
  return `Gelesen als: ${zahl ? `${zahlSatz(zahl)} ` : ""}${satz}`;
}

/** „(J)/(kg·K)“ aus dem Feld als „J/(kg·K)“, „s^2“ als „s²“, wie bei der Einheitenwahl gespeichert. Halbfertiges bleibt. */
export function heutigeSchreibweise(roh: string): string {
  const hoch = roh.replace(/\^2(?!\d)/g, "²").replace(/\^3(?!\d)/g, "³");
  const m = /^\(([^/]+)\)\/\(([^/]+)\)$/.exec(hoch);
  const neu = m ? `${m[1]}/${/[·*⋅\s]/.test(m[2]!) ? `(${m[2]})` : m[2]}` : hoch;
  const a = parseUnit(roh), b = parseUnit(neu);
  return a && b && a.f === b.f && a.d.every((x, i) => x === b.d[i]) ? neu : roh;
}

function View({ value, unit, onChange, onEnter, editable, label, name }: EinheitVarianteProps) {
  const wurzel = useRef<HTMLDivElement>(null);
  const unten = useRef<HTMLParagraphElement>(null);
  const [fokus, setFokus] = useState(false);
  const id = useId();
  // Das Feld behält seine eigene Schreibweise, sonst würde es beim Tippen neu gesetzt und der Cursor spränge
  const [eigen, setEigen] = useState({ roh: "", gespeichert: "" });
  // Geisterklick auf der Einheitentastatur abfangen: Wechselt eine Taste die Ebene (Umschalt zurück, „αβγ“/„abc“), liegt beim
  // Klick nach dem Fingertipp schon eine andere Taste unter dem Finger und würde mitgetippt („J“ ergab „Jj“).
  const gedrueckt = useRef<EventTarget | null>(null);
  const druecken = (event: PointerEvent) => { gedrueckt.current = event.target; };
  const klicken = (event: MouseEvent) => {
    // detail 0 = Klick aus Tastatur oder Vorlesen, ohne Zeiger
    const taste = (event.target as Element).closest(".ek-key");
    if (taste && event.detail > 0 && gedrueckt.current !== event.target) event.stopPropagation();
  };
  // das unten angedockte Tastenfeld darf Feld und Lesart nicht verdecken (auch im Player, der nicht als Seite rollt)
  // Anker ist die Lesart (unterstes Element); der Rahmen selbst hat keinen eigenen Kasten (display: contents)
  useTastenfeldPlatz(unten, ".ek-pad", fokus && editable);

  if (!editable) return <GroesseAnzeige label={label} value={value} unit={unit} />;

  const verlassen = (event: FocusEvent) => {
    if (wurzel.current?.contains(event.relatedTarget as Node | null)) return;
    window.setTimeout(() => { if (!wurzel.current?.contains(document.activeElement)) setFokus(false); }, 150);
  };
  const text = lesart(value, unit);
  return (
    <div ref={wurzel} className="ec-wurzel" onFocus={() => setFokus(true)} onBlur={verlassen} onPointerDownCapture={druecken} onClickCapture={klicken}>
      <div className="ec-zeile">
        {label && <span className="ec-label">{label}</span>}
        <span className="ec-feld" aria-describedby={id}>
          <GroesseField
            schmal
            value={value}
            unit={unit === eigen.gespeichert ? eigen.roh : unit}
            readOnly={false}
            label={`${name}: Größe mit Einheit`}
            onChange={(next) => {
              const gespeichert = heutigeSchreibweise(next.unit);
              setEigen({ roh: next.unit, gespeichert });
              onChange({ value: next.value, unit: gespeichert });
            }}
            onEnter={onEnter}
          />
        </span>
      </div>
      <p ref={unten} id={id} className={"ec-lesart" + (text.startsWith("Gelesen") ? "" : " ec-hinweis")} aria-live="polite">{text}</p>
    </div>
  );
}

export const VARIANTE_C: EinheitVariante = {
  id: "C",
  erinnerung: einheitFehlt,
  name: "Schreiben",
  idee: "Die ganze Größe wird geschrieben wie auf Papier, und darunter steht in Worten, wie die App sie liest.",
  View,
};
