// Brüche und Terme auf Karten, in Messwerten, Meldungen und Zeichnungen: mit den Formel-Bausteinen der App (MathView, RichText), Schrift Fira Math.
import { plainFracToTex } from "../../content/math";
import { FormulaBlock } from "../content/formulaText";
import { MathView } from "../content/MathView";
import { RichText } from "../content/richText";
import { spokenFormula } from "../content/spoken";

const WOERTER = /[A-Za-zÄÖÜäöüß]{3,}(?:[ -][A-Za-zÄÖÜäöüß]+)*/g;
/** Kartentext als TeX: Brüche, Terme und Zeichen als Formel, Wörter ab drei Buchstaben als Text („− deine Zahl“) */
export function termTex(text: string): string {
  let out = "", ab = 0;
  for (const wort of text.matchAll(WOERTER)) { out += `${plainFracToTex(text.slice(ab, wort.index))}\\text{ ${wort[0]} }`; ab = wort.index + wort[0].length; }
  return out + plainFracToTex(text.slice(ab));
}
/** zum Vorlesen: „5 durch 12“, „minus 3“ */
export const gesprochen = (text: string): string => spokenFormula(termTex(text));
/** Brüche in einem Satz zum Vorlesen */
export const satzGesprochen = (text: string): string => text.replace(/(\d)\/(?=\d)/g, "$1 durch ").replace(/−\s*(?=\d)/g, "minus ");

const zeichenbreite = (text: string): number => [...text].reduce((b, z) => b + (/[,.;:|]/.test(z) ? 0.3 : z === " " ? 0.2 : /[+−=<>·]/.test(z) ? 0.85 : 0.58), 0);
/** ungefähre Größe eines Terms in em (Bruch: Zähler und Nenner übereinander) */
export function termMasse(text: string): { breite: number; hoehe: number } {
  const brueche = [...text.matchAll(/(\([^()]*\)|[\w,]+)\/([\w,]+)/g)];
  const oben = brueche.map((b) => Math.max(zeichenbreite(b[1].replace(/^\(|\)$/g, "")), zeichenbreite(b[2])) + 0.16);
  return { breite: zeichenbreite(text.replace(/(\([^()]*\)|[\w,]+)\/([\w,]+)/g, "")) + oben.reduce((a, b) => a + b, 0), hoehe: brueche.length ? 2.6 : 1.1 };
}
/** Schriftgröße in Einheiten (1 = eine Karte), damit der Term in b × h passt; nie größer als hoechstens */
export const termGroesse = (text: string, b = 1, h = 1, hoechstens = 0.5): number => { const m = termMasse(text); return Math.min(hoechstens, (b - 0.24) / m.breite, (h - 0.16) / m.hoehe); };

/** Term auf einer Karte (form „term“) oder in einem Kasten; Schriftgröße kommt von außen (termGroesse) */
export const Term = ({ text }: { text: string }) => <span className="knb-term"><MathView tex={termTex(text)} inline big label={gesprochen(text)} /></span>;

/** Meldung, Zettelzeile: Fließtext mit gesetzten Brüchen und Rechnungen (raetsel.formeln), sonst reiner Text */
export const Satz = ({ text, formeln }: { text: string; formeln?: boolean }) => (formeln ? <FormulaBlock texts={[text]}><RichText text={text} formulas /></FormulaBlock> : <>{text}</>);

/** Messwert: Brüche, Terme und Rechnungen als Formel, reine Zahlen, Einheiten und Wörter in Textschrift */
export function Messzahl({ text, einheit, formeln }: { text: string; einheit?: string; formeln?: boolean }) {
  if (!formeln || !/\d\/\d|[a-z]\b|\d\s*[+−·:=]/.test(einheit && text.endsWith(einheit) ? text.slice(0, -einheit.length) : text)) return <>{text}</>;
  const kern = einheit && text.endsWith(einheit) ? text.slice(0, -einheit.length).trimEnd() : text;
  if (!/\d/.test(kern) || /[A-Za-zÄÖÜäöüß]{2,}/.test(kern)) return <RichText text={text} fractions formulas />;
  return <><MathView tex={termTex(kern)} inline big />{kern !== text && `\u202f${einheit}`}</>;
}

/**
 * Zahl oder Term in einer Zeichnung (SVG): Brüche mit waagerechtem Strich. x, y = Mitte, g = Schriftgröße der Ziffern in Einheiten der Zeichnung,
 * anker = welche Seite bei x liegt. Nur Zahlen, Brüche und Rechenzeichen, keine langen Terme.
 */
export function SvgTerm({ text, x, y, g, anker = "mitte", klasse = "" }: { text: string; x: number; y: number; g: number; anker?: "links" | "mitte" | "rechts"; klasse?: string }) {
  const stuecke = text.split(/(\d+\/\d+)/).filter(Boolean).map((s) => {
    const bruch = /^(\d+)\/(\d+)$/.exec(s);
    return bruch ? { bruch, breite: (Math.max(bruch[1].length, bruch[2].length) * 0.58 + 0.16) * g, s } : { bruch: null, breite: zeichenbreite(s.trim()) * g + (s.trim() ? 0.08 * g : 0), s: s.trim() };
  });
  const ganz = stuecke.reduce((b, s) => b + s.breite, 0);
  let ab = x - (anker === "mitte" ? ganz / 2 : anker === "rechts" ? ganz : 0);
  return (
    <g className={`knb-svgterm ${klasse}`} role="img" aria-label={gesprochen(text)}>
      {stuecke.map(({ bruch, breite, s }, i) => {
        const m = ab + breite / 2;
        ab += breite;
        if (!bruch) return s && <text key={i} x={m} y={y} fontSize={g}>{s}</text>;
        return <g key={i}><text x={m} y={y - g * 0.6} fontSize={g}>{bruch[1]}</text><line x1={m - breite / 2 + g * 0.05} x2={m + breite / 2 - g * 0.05} y1={y} y2={y} strokeWidth={g * 0.07} /><text x={m} y={y + g * 0.62} fontSize={g}>{bruch[2]}</text></g>;
      })}
    </g>
  );
}
