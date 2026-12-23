// Prozent-Bingo (Klasse 7, Kapitel 2): Prozentwert, Grundwert, Prozentsatz, später Rabatt und Aufschlag. Die Ablenker sind
// die Ergebnisse der typischen Fehler (Rollen vertauscht, Rest statt Anteil, Komma verrutscht, falsche Richtung).
import { baueKarte, type AufgabeRoh, type BingoFeld, type BingoKarte, type KartenForm } from "./bingo";
import { mischen, zahl } from "./ui/runden";

export type Stufe = 1 | 2 | 3;

const NB = " ";
const wert = (x: number, einheit: string) => {
  const r = Math.round(x * 100) / 100;
  // Geldbeträge mit Komma immer mit zwei Stellen („136,50 €“)
  return `${einheit === "€" && !Number.isInteger(r) ? zahl(r, 2) : zahl(r)}${NB}${einheit}`;
};
const feldE = (x: number, einheit: string): BingoFeld => { const s = wert(x, einheit); return { id: s, anzeige: s }; };
const wahl = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

interface Fehler { x: number; einheit: string; hinweis: string }
/** Zahl eines Feldes („136,50 €“ wird 136.5) */
const feldZahl = (f: BingoFeld) => Number(f.anzeige.replace(/[^0-9,]/g, "").replace(",", "."));

function roh(text: string, erg: number, einheit: string, lob: string, sonst: (x: number) => string, fehler: Fehler[]): AufgabeRoh | null {
  const ergF = feldE(erg, einheit);
  const gesehen = new Set([ergF.id]);
  const echte: AufgabeRoh["fehler"] = [];
  for (const f of fehler) {
    if (!(f.x > 0) || !Number.isFinite(f.x) || Math.abs(f.x * 10 - Math.round(f.x * 10)) > 1e-9) continue;
    const ff = feldE(f.x, f.einheit);
    if (gesehen.has(ff.id)) continue;
    gesehen.add(ff.id);
    echte.push({ feld: ff, hinweis: f.hinweis });
  }
  if (echte.length < 2) return null;
  return { text, ergebnis: ergF, fehler: echte, lob, sonst: (f) => sonst(feldZahl(f)) };
}

const EINHEITEN = ["€", "kg", "m", "l", "km"] as const;
/** Einheit der Karte: gilt für alle Aufgaben einer Karte, damit die Einheit die Aufgabenart nicht verrät */
let kartenEinheit: string = "€";
/** Stufe 3: eine Karte hat entweder nur Euro-Beträge oder nur Prozentsätze als Ergebnisse */
let sachModus: "preis" | "satz" = "preis";
const OHNE_KOMMA = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

/** Stufe 1: Prozentwert gesucht */
function prozentwert(rnd: () => number): AufgabeRoh | null {
  const e = kartenEinheit;
  const g = wahl(rnd, [20, 40, 50, 60, 80, 120, 150, 200, 250, 300, 400, 500, 600]);
  const p = wahl(rnd, [5, 10, 15, 20, 25, 30, 40, 50, 60, 75]);
  const w = (g * p) / 100;
  if (!OHNE_KOMMA(w)) return null;
  const ref = p === 10 ? 1 : 10;
  const stuetze = `${ref} % von ${wert(g, e)} sind ${wert((g * ref) / 100, e)}.`;
  // nur Werte bis zum Grundwert: Riesenzahlen schließt man aus, ohne zu rechnen
  return roh(`${p}${NB}% von ${wert(g, e)}`, w, e,
    `1 % sind ${wert(g / 100, e)}, also sind ${p} % genau ${wert(w, e)}.`,
    (x) => (x > g ? `Der Anteil ist kleiner als das Ganze, also kleiner als ${wert(g, e)}.` : `Nimm eine Stütze. ${stuetze} Rechne von dort weiter.`), [
    { x: g - w, einheit: e, hinweis: `Du hast den Rest berechnet. Gesucht ist der Anteil, nicht das, was übrig bleibt.` },
    { x: g - p, einheit: e, hinweis: `Du hast die Prozentzahl als Menge abgezogen. Prozente sind Teile von 100.` },
    { x: p <= g ? p : 0, einheit: e, hinweis: `${p} ist die Prozentzahl. Gefragt ist der Anteil von ${wert(g, e)}.` },
    { x: w * 10 <= g ? w * 10 : 0, einheit: e, hinweis: `Das Komma sitzt falsch. Schätze vorher. ${stuetze}` },
    { x: w / 10, einheit: e, hinweis: `Das Komma sitzt falsch. Schätze vorher. ${stuetze}` },
  ]);
}

/** Stufe 2: Prozentsatz gesucht */
function prozentsatz(rnd: () => number): AufgabeRoh | null {
  const e = kartenEinheit;
  const g = wahl(rnd, [20, 24, 40, 50, 60, 80, 120, 150, 200, 250, 400]);
  const p = wahl(rnd, [5, 10, 20, 25, 30, 40, 50, 60, 75, 80]);
  const w = (g * p) / 100;
  if (!OHNE_KOMMA(w) || w < 1) return null;
  return roh(`Wie viel Prozent sind ${wert(w, e)} von ${wert(g, e)}?`, p, "%",
    `1 % von ${wert(g, e)} sind ${wert(g / 100, e)}. ${wert(w, e)} sind ${p}-mal so viel.`,
    () => `1 % von ${wert(g, e)} sind ${wert(g / 100, e)}. Wie oft passt das in ${wert(w, e)}?`, [
    { x: g / w, einheit: "%", hinweis: `Du hast ${zahl(g)} durch ${zahl(w)} geteilt. Der Anteil ist Teil durch Ganzes.` },
    { x: 100 - p, einheit: "%", hinweis: `Das ist der Rest zum Ganzen. Gesucht ist der Anteil der ${zahl(w)} ${e}.` },
    { x: g - w, einheit: "%", hinweis: `Du hast ${zahl(w)} von ${zahl(g)} abgezogen. Das ist eine Menge, noch kein Prozentsatz.` },
    { x: p * 10 <= 100 ? p * 10 : 0, einheit: "%", hinweis: `Das Komma sitzt falsch. Schätze zuerst. Der Teil ist viel kleiner als das Ganze.` },
    { x: p / 10, einheit: "%", hinweis: `Das Komma sitzt falsch. Schätze: Ist der Teil mehr oder weniger als die Hälfte?` },
  ]);
}

/** Stufe 2: Grundwert gesucht */
function grundwert(rnd: () => number): AufgabeRoh | null {
  const e = kartenEinheit;
  const g = wahl(rnd, [20, 40, 50, 60, 80, 120, 150, 200, 250, 300, 400]);
  const p = wahl(rnd, [10, 20, 25, 30, 40, 50, 60, 75]);
  const w = (g * p) / 100;
  if (!OHNE_KOMMA(w)) return null;
  return roh(`${p}${NB}% sind ${wert(w, e)}. Wie viel sind 100${NB}%?`, g, e,
    `1 % sind ${wert(g / 100, e)}, also sind 100 % genau ${wert(g, e)}.`,
    (x) => (x <= w ? `Das Ganze muss größer sein als der Teil, also größer als ${wert(w, e)}.` : `Rechne zuerst von ${p} % auf 1 % und dann auf 100 %.`), [
    { x: w * 10, einheit: e, hinweis: `Mal 10 reicht nur, wenn der Teil 10 % ist. Hier sind es ${p} %.` },
    { x: w + (w * p) / 100, einheit: e, hinweis: `Du hast ${p} % auf den Teil aufgeschlagen. Die Prozente gehören aber zum Ganzen.` },
    { x: (w * p) / 100, einheit: e, hinweis: `Das ist weniger als der Teil. Das Ganze muss größer sein als ${wert(w, e)}.` },
    { x: w + p, einheit: e, hinweis: `Du hast die Prozentzahl als Menge dazugerechnet. Prozente sind keine Euro oder Kilogramm.` },
  ]);
}

/** Stufe 3: Rabatt, Aufschlag, Rückwärtsrechnen */
function sachaufgabe(rnd: () => number): AufgabeRoh | null {
  const art = sachModus === "preis" ? Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 2);
  const g = wahl(rnd, [40, 50, 60, 80, 120, 150, 200, 240, 300, 400]);
  const p = wahl(rnd, [5, 8, 10, 12, 15, 18, 20, 25, 30, 35, 40, 45, 50, 60, 70]);
  const d = (g * p) / 100;
  if (!OHNE_KOMMA(d)) return null;
  const sache = wahl(rnd, ["Fahrrad", "Handy", "Sofa", "Spiel", "Radio", "Tablet"]);
  if (art === 0) {
    return roh(`Ein ${sache} kostet ${wert(g, "€")}. Es gibt ${p}${NB}% Rabatt. Wie viel kostet es jetzt?`, g - d, "€",
      `Der Rabatt ist ${wert(d, "€")}. ${wert(g, "€")} minus Rabatt sind ${wert(g - d, "€")}.`,
      (x) => (x >= g ? `Mit Rabatt wird es billiger als ${wert(g, "€")}.` : `Rechne zuerst ${p} % von ${wert(g, "€")} aus. Ziehe das dann ab.`), [
      { x: d, einheit: "€", hinweis: `Das ist nur der Rabatt. Gefragt ist der neue Preis.` },
      { x: g + d, einheit: "€", hinweis: `Bei einem Rabatt wird es billiger. Du hast aufgeschlagen.` },
      { x: g - p, einheit: "€", hinweis: `Du hast die Prozentzahl als Euro abgezogen. Die Prozente beziehen sich auf den Preis.` },
    ]);
  }
  if (art === 1) {
    return roh(`Ein ${sache} kostet ${wert(g, "€")}. Der Preis steigt um ${p}${NB}%. Wie viel kostet es dann?`, g + d, "€",
      `Die Erhöhung ist ${wert(d, "€")}. ${wert(g, "€")} plus Erhöhung sind ${wert(g + d, "€")}.`,
      (x) => (x <= g ? `Nach der Erhöhung ist es teurer als ${wert(g, "€")}.` : `Rechne zuerst ${p} % von ${wert(g, "€")} aus. Zähle das dann dazu.`), [
      { x: d, einheit: "€", hinweis: `Das ist nur die Preiserhöhung. Gefragt ist der neue Preis.` },
      { x: g - d, einheit: "€", hinweis: `Der Preis steigt, er sinkt nicht. Du hast abgezogen.` },
      { x: g + p, einheit: "€", hinweis: `Du hast die Prozentzahl als Euro dazugerechnet. Die Prozente beziehen sich auf den Preis.` },
    ]);
  }
  if (art === 2) {
    const neu = g - d;
    return roh(`Nach ${p}${NB}% Rabatt kostet ein ${sache} ${wert(neu, "€")}. Was kostete es vorher?`, g, "€",
      `Du zahlst ${100 - p} %. 1 % sind ${wert(g / 100, "€")}, also 100 % genau ${wert(g, "€")}.`,
      (x) => (x <= neu ? `Vorher war es teurer als ${wert(neu, "€")}.` : `${wert(neu, "€")} sind ${100 - p} % vom alten Preis. Rechne über 1 % auf 100 %.`), [
      { x: neu + (neu * p) / 100, einheit: "€", hinweis: `Die ${p} % gehören zum alten Preis, nicht zu ${zahl(neu)} €. Der alte Preis ist der Grundwert.` },
      { x: neu - (neu * p) / 100, einheit: "€", hinweis: `Vorher war es teurer als jetzt. Du hast noch einmal abgezogen.` },
      { x: neu + p, einheit: "€", hinweis: `Du hast die Prozentzahl als Euro addiert. Prozente sind keine Euro.` },
      { x: d, einheit: "€", hinweis: `Das ist der Rabatt in Euro. Gesucht ist der alte Preis.` },
    ]);
  }
  if (art === 4) {
    const hoch = g + d;
    return roh(`Ein ${sache} kostete ${wert(g, "€")}, jetzt ${wert(hoch, "€")}. Um wie viel Prozent ist der Preis gestiegen?`, p, "%",
      `Der Preis ist um ${wert(d, "€")} gestiegen. Das sind ${p} % von ${wert(g, "€")}.`,
      () => `Rechne zuerst den Unterschied der Preise aus. Vergleiche ihn mit dem alten Preis ${wert(g, "€")}.`, [
      { x: d, einheit: "%", hinweis: `Du hast die Preiserhöhung in Euro als Prozent geschrieben. Rechne ihren Anteil am alten Preis aus.` },
      { x: 100 + p, einheit: "%", hinweis: `Das ist der neue Preis in Prozent des alten. Gefragt ist nur die Erhöhung.` },
      { x: (d / hoch) * 100, einheit: "%", hinweis: `Du hast durch den neuen Preis geteilt. Die Erhöhung bezieht sich auf den alten Preis.` },
    ]);
  }
  const neu = g - d;
  return roh(`Ein ${sache} kostete ${wert(g, "€")}, jetzt nur noch ${wert(neu, "€")}. Wie viel Prozent Rabatt sind das?`, p, "%",
    `Du sparst ${wert(d, "€")}. Das sind ${p} % von ${wert(g, "€")}.`,
    () => `Rechne zuerst aus, wie viel Euro du sparst. Vergleiche das mit dem alten Preis ${wert(g, "€")}.`, [
    { x: d, einheit: "%", hinweis: `Du hast die Ersparnis in Euro als Prozent geschrieben. Rechne ihren Anteil am alten Preis aus.` },
    { x: 100 - p, einheit: "%", hinweis: `Das ist der Anteil, den man noch bezahlt. Gefragt ist der Rabatt.` },
    { x: (d / neu) * 100, einheit: "%", hinweis: `Du hast durch den neuen Preis geteilt. Der Rabatt bezieht sich auf den alten Preis.` },
  ]);
}

const FORM: Record<Stufe, KartenForm> = {
  1: { groesse: 3, aufgaben: 5, reihen: 1, nieten: 2 },
  2: { groesse: 3, aufgaben: 5, reihen: 1, nieten: 2 },
  3: { groesse: 4, aufgaben: 10, reihen: 2, nieten: 3 },
};
export const PROZENT_KARTEN: Record<Stufe, number> = { 1: 2, 2: 2, 3: 1 };

export function prozentPool(stufe: Stufe, rnd: () => number): AufgabeRoh[] {
  kartenEinheit = wahl(rnd, EINHEITEN);
  sachModus = rnd() < 0.5 ? "preis" : "satz";
  // Stufe 2: eine Karte fragt nach Prozentwert und Grundwert (eine Einheit), die andere nach dem Prozentsatz (nur „%“)
  const satzKarte = stufe === 2 && rnd() < 0.5;
  const erzeuger: ((r: () => number) => AufgabeRoh | null)[] =
    stufe === 1 ? [prozentwert] : stufe === 2 ? (satzKarte ? [prozentsatz] : [prozentwert, grundwert]) : [sachaufgabe];
  const pool: AufgabeRoh[] = [];
  const texte = new Set<string>();
  for (let i = 0; i < 800 && pool.length < 40; i++) {
    const a = mischen(rnd, erzeuger)[0](rnd);
    if (a && !texte.has(a.text)) { texte.add(a.text); pool.push(a); }
  }
  return pool;
}

export function prozentKarte(stufe: Stufe, rnd: () => number): BingoKarte {
  // ein Pool hat manchmal zu wenige verschiedene Ergebnisse (Stufe 3): dann mit neuem Pool noch einmal
  for (let i = 0; i < 400; i++) {
    const pool = prozentPool(stufe, rnd);
    for (let k = 0; k < 8; k++) {
      const karte = baueKarte(pool, FORM[stufe], rnd);
      if (karte) return karte;
    }
  }
  throw new Error("Prozent-Bingo: keine gültige Karte gefunden");
}
