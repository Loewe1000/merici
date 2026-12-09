// Musterprüfung für Auswahlaufgaben: Lässt sich die Lösung an der Form der Optionen erraten, ohne die Aufgabe zu können?
// Je Übung eine Liste von Ratestrategien, die nur die Optionen (und die gezeigte Vorgabe) ansehen. Für jede Strategie wird über
// alle Seeds einer Stufe gemessen, wie oft sie träfe (wählt sie mehrere Optionen, zählt der Anteil). Liegt eine Strategie deutlich
// über dem reinen Raten, ist das ein Fehler.
import { diatonisch, grundname, istSchwarz } from "@schule/noten/src/tonhoehe";
import { ALLE_TONARTEN_BIS_5 } from "@schule/noten/src/tonleiter";
import type { Aufgabe, AufgabeK, AufgabeS } from "./musik/aufgaben";

/**
 * Strategie: Welche Optionen (ids) hält der Ratende für richtig? Leere Liste = kein Hinweis, er rät unter allen.
 * `nur`: misst nur an diesen Aufgaben (eine Aufgabenform der Übung). `grenze`: feste Grenze statt FAKTOR mal Raten.
 */
type Strategie = { name: string; waehle: (a: AufgabeS) => string[]; nur?: (a: AufgabeS) => boolean; grenze?: number };

/** Trefferquote ab der eine Strategie als Fehler gilt (Mehrfaches des reinen Ratens, höchstens 0,6) */
const FAKTOR = 1.8;

// ---------------------------------------------------------------- Tonalphabet (c, d, e, f, g, a, h, im Kreis)

const REIHE = ["c", "d", "e", "f", "g", "a", "h"];
/** Nachbarn eines Buchstabens unter den Optionen; kreis: h und c gelten als benachbart */
function nachbarn(a: AufgabeS, text: string, kreis: boolean, texte: readonly string[] = a.optionen.map((o) => o.text)): number {
  const i = REIHE.indexOf(text);
  return [i - 1, i + 1].filter((j) => (kreis ? true : j >= 0 && j < 7) && texte.includes(REIHE[((j % 7) + 7) % 7])).length;
}
const gezeigt = (a: AufgabeS) => (a.reiz && "text" in a.reiz && typeof a.reiz.text === "string" ? a.reiz.text.split(/,\s*/) : []);
const ids = (a: AufgabeS, f: (text: string) => boolean) => a.optionen.filter((o) => f(o.text)).map((o) => o.id);

const ALPHABET: Strategie[] = [true, false].flatMap((kreis) => {
  const k = kreis ? " (im Kreis)" : "";
  return [
    { name: `steht als einzige allein${k}`, waehle: (a: AufgabeS) => { const l = ids(a, (t) => nachbarn(a, t, kreis) === 0); return l.length === 1 ? l : []; } },
    { name: `Ende einer Kette${k}`, waehle: (a: AufgabeS) => ids(a, (t) => nachbarn(a, t, kreis) === 1) },
    { name: `Mitte einer Kette${k}`, waehle: (a: AufgabeS) => ids(a, (t) => nachbarn(a, t, kreis) === 2) },
  ];
}).concat([
  { name: "steht nicht in der gezeigten Reihe", waehle: (a) => ids(a, (t) => !gezeigt(a).includes(t)) },
  // Gezeigte Töne streichen, dann unter den übrigen die Option ohne Nachbarn nehmen (bei Gleichstand zufällig)
  ...[true, false].map((kreis) => ({
    name: `ohne Nachbarn nach Streichen der gezeigten${kreis ? " (im Kreis)" : ""}`,
    waehle: (a: AufgabeS) => {
      const rest = a.optionen.map((o) => o.text).filter((t) => !gezeigt(a).includes(t));
      const allein = rest.filter((t) => nachbarn(a, t, kreis, rest) === 0);
      return ids(a, (t) => (allein.length ? allein : rest).includes(t));
    },
  })),
]);

// ---------------------------------------------------------------- Kadenz und Begleitung (Akkordsymbole wie C, F, B, Es)

const symbolText = (o: { text: string }) => (o.text.match(/\(([^)]+)\)/)?.[1] ?? o.text);
/** Grundtonname eines Dur-Symbols (C → c, Es → es, B → b); Moll-Symbole (Dm) haben keinen */
const grundtonVon = (symbol: string) => (/m$/.test(symbol) ? undefined : symbol.toLowerCase());
const notenNamen = (a: AufgabeS) => (a.reiz?.art === "noten" ? a.reiz.toene.map((t) => grundname(t.stamm, t.vz)) : []);

const KADENZ: Strategie[] = [
  {
    name: "Folge beginnt und endet mit dem Buchstaben der Tonart",
    nur: (a) => a.auftrag === "Welche Akkordfolge ist die Kadenz?",
    grenze: 0.5,
    waehle: (a) => {
      const x = a.reiz?.art === "text" ? String(a.reiz.text).replace("Kadenz in ", "").replace("-Dur", "") : "";
      return a.optionen.filter((o) => { const p = o.text.split(", "); return p[0] === x && p[p.length - 1] === x; }).map((o) => o.id);
    },
  },
  {
    name: "Folge mit den meisten Gemeinsamkeiten zu den anderen",
    nur: (a) => a.auftrag === "Welche Akkordfolge ist die Kadenz?",
    grenze: 0.45,
    waehle: (a) => {
      const f = a.optionen.map((o) => o.text.split(", "));
      const sim = f.map((p, i) => f.reduce((s, q, j) => s + (i === j ? 0 : p.filter((v, k) => q[k] === v).length), 0));
      return a.optionen.filter((_, i) => sim[i] === Math.max(...sim)).map((o) => o.id);
    },
  },
];

const BEGLEITUNG: Strategie[] = [
  { name: "Akkord, dessen Buchstabe in der Tonfolge vorkommt", nur: (a) => notenNamen(a).length === 3 && !a.optionen[0].text.includes("("), grenze: 1 / 3 + 0.25, waehle: (a) => a.optionen.filter((o) => notenNamen(a).includes(grundtonVon(symbolText(o)) ?? "")).map((o) => o.id) },
  { name: "Akkord, dessen Buchstabe nicht in der Tonfolge vorkommt", nur: (a) => notenNamen(a).length === 3 && !a.optionen[0].text.includes("("), grenze: 1 / 3 + 0.25, waehle: (a) => a.optionen.filter((o) => !notenNamen(a).includes(grundtonVon(symbolText(o)) ?? "")).map((o) => o.id) },
  { name: "Akkord mit dem Buchstaben des ersten oder letzten Tons", nur: (a) => a.optionen[0].text.includes("("), grenze: 0.5, waehle: (a) => { const n = notenNamen(a); const r = [n[0], n[n.length - 1]]; return a.optionen.filter((o) => r.includes(grundtonVon(symbolText(o)) ?? "")).map((o) => o.id); } },
];

// ---------------------------------------------------------------- Tonleiter erkennen (Tonart zu einer Tonleiter in Noten)

const ersterGrundton = (a: AufgabeS) => (a.reiz?.art === "noten" && a.reiz.toene.length ? grundname(a.reiz.toene[0].stamm, a.reiz.toene[0].vz) : "");
const grundtonText = (text: string) => text.split("-")[0].toLowerCase();
const geschlechtText = (text: string) => (text.endsWith("-Dur") ? "dur" : "moll");
const TONLEITER_ERKENNEN: Strategie[] = [
  // Mindestens zwei Optionen beginnen auf dem ersten Ton (die Lösung und ihre gleichnamige Tonart): dann trifft das genau 50 %
  { name: "Option mit dem ersten Ton als Grundton", grenze: 0.5, waehle: (a) => ids(a, (t) => grundtonText(t) === ersterGrundton(a)) },
  {
    name: "Paralleltonart der einzigen Option im anderen Geschlecht",
    waehle: (a) => {
      const texte = a.optionen.map((o) => o.text);
      for (const g of ["dur", "moll"]) {
        const allein = texte.filter((t) => geschlechtText(t) === g);
        if (allein.length !== 1) continue;
        const x = ALLE_TONARTEN_BIS_5.find((t) => t.name === allein[0]);
        if (!x) return [];
        return ids(a, (t) => { const y = ALLE_TONARTEN_BIS_5.find((u) => u.name === t); return !!y && y.geschlecht !== x.geschlecht && y.art === x.art && y.anzahl === x.anzahl; });
      }
      return [];
    },
  },
  // Mit nur Dur-Lösungen in einer Stufe träfe „Dur-Option auf dem ersten Ton“ immer (Stufe 1 bis zur Kritikrunde)
  ...(["dur", "moll"] as const).map((g) => ({
    name: `${g === "dur" ? "Dur" : "Moll"}-Option mit dem ersten Ton als Grundton`,
    grenze: 0.6,
    waehle: (a: AufgabeS) => ids(a, (t) => grundtonText(t) === ersterGrundton(a) && geschlechtText(t) === g),
  })),
];

// ---------------------------------------------------------------- Buchstaben im Tonalphabet (Tonarten und Töne)

/** Platz des Grundbuchstabens eines Ton- oder Tonartnamens (b und B stehen beim h) */
const platz = (text: string) => REIHE.indexOf(text[0].toLowerCase() === "b" ? "h" : text[0].toLowerCase());
const kreisAbstand = (x: number, y: number) => Math.min((((x - y) % 7) + 7) % 7, (((y - x) % 7) + 7) % 7);

/** Paralleltonart: Option, deren Buchstabe im Mittel am weitesten von den anderen weg liegt (bei Gleichstand alle gleich weiten) */
const PARALLELTONART: Strategie[] = [true, false].map((kreis) => ({
  name: `Buchstabe am weitesten von den anderen weg${kreis ? " (im Kreis)" : ""}`,
  grenze: 0.4,
  waehle: (a: AufgabeS) => {
    const b = a.optionen.map((o) => platz(o.text));
    const summe = b.map((x) => b.reduce((s, y) => s + (kreis ? kreisAbstand(x, y) : Math.abs(x - y)), 0));
    return a.optionen.filter((_, i) => summe[i] === Math.max(...summe)).map((o) => o.id);
  },
}));

/** Halbtonschritt im Moll-Bauplan: der Nachbarbuchstabe in Fragerichtung, ohne zu wissen, wo die Halbtonschritte liegen */
const halbtonFrage = (a: AufgabeS) => /einen Halbton (über|unter) \S+\?$/.test(a.auftrag);
const MOLL_BAUPLAN: Strategie[] = [
  {
    name: "nächster Buchstabe in Fragerichtung",
    nur: halbtonFrage,
    grenze: 0.5,
    waehle: (a) => {
      const m = a.auftrag.match(/einen Halbton (über|unter) (\S+)\?$/)!;
      const ziel = (platz(m[2]) + (m[1] === "über" ? 1 : 6)) % 7;
      return ids(a, (t) => platz(t) === ziel);
    },
  },
  {
    name: "eines der beiden Buchstabenpaare",
    nur: halbtonFrage,
    grenze: 0.5,
    waehle: (a) => {
      const zahl = new Map<number, number>();
      for (const o of a.optionen) zahl.set(platz(o.text), (zahl.get(platz(o.text)) ?? 0) + 1);
      return ids(a, (t) => (zahl.get(platz(t)) ?? 0) >= 2);
    },
  },
];

// ---------------------------------------------------------------- Taste zum Notenbild: Lage der Notenköpfe

/** Stufe der Note einer Option im Notensystem (diatonisch gezählt) */
const stufeVon = (o: { anzeige?: AufgabeS["optionen"][number]["anzeige"] }) => (o.anzeige?.art === "noten" && o.anzeige.toene.length ? diatonisch(o.anzeige.toene[0]) : NaN);
const naheZahl = (a: AufgabeS, o: AufgabeS["optionen"][number]) => a.optionen.filter((p) => p !== o && Math.abs(stufeVon(p) - stufeVon(o)) <= 3).length;
const NOTENBILD: Strategie[] = [
  {
    name: "Option mit den meisten nahen Nachbarn (höchstens drei Stufen)",
    grenze: 0.4,
    waehle: (a) => { const max = Math.max(...a.optionen.map((o) => naheZahl(a, o))); return a.optionen.filter((o) => naheZahl(a, o) === max).map((o) => o.id); },
  },
  { name: "einziger Ausreißer ohne nahe Nachbarn", grenze: 0.4, waehle: (a) => { const l = a.optionen.filter((o) => naheZahl(a, o) === 0); return l.length === 1 ? [l[0].id] : []; } },
  { name: "eine der beiden Noten im Oktavabstand", grenze: 0.4, waehle: (a) => a.optionen.filter((o) => a.optionen.some((p) => Math.abs(stufeVon(p) - stufeVon(o)) === 7)).map((o) => o.id) },
  ...[0, 1, 2, 3].map((k): Strategie => ({ name: `${k + 1}. Note von unten`, grenze: 0.4, waehle: (a) => [[...a.optionen].sort((p, q) => stufeVon(p) - stufeVon(q))[k].id] })),
];

const STRATEGIEN: Record<string, Strategie[]> = {
  "mu5-taste-zu-notenbild": NOTENBILD,
  "mu7-tonleiter-erkennen": TONLEITER_ERKENNEN,
  "mu6-paralleltonart": PARALLELTONART,
  "mu6-moll-bauplan": MOLL_BAUPLAN,
  "mu5-tonalphabet": ALPHABET,
  "mu7-kad-akkorde": KADENZ,
  "mu7-kad-begleitung": BEGLEITUNG,
};

export interface MusterBefund { regel: string; beispiel: string }

/** Musterprüfung einer Stufe: alle Aufgaben derselben Übung und Stufe */
export function musterBefunde(id: string, stufe: number, aufgaben: readonly Aufgabe[]): MusterBefund[] {
  const out: MusterBefund[] = [...tastenBefunde(id, stufe, aufgaben), ...farbBefunde(id, stufe, aufgaben)];
  const strategien = STRATEGIEN[id];
  const alle = aufgaben.filter((a): a is AufgabeS => a.format === "S");
  if (!strategien || alle.length < 20) return out;
  for (const s of strategien) {
    const liste = s.nur ? alle.filter(s.nur) : alle;
    if (liste.length < 8) continue;
    let treffer = 0;
    let raten = 0;
    for (const a of liste) {
      const n = a.optionen.length;
      raten += 1 / n;
      const wahl = s.waehle(a);
      if (!wahl.length) treffer += 1 / n;
      else if (wahl.includes(a.richtig)) treffer += 1 / wahl.length;
    }
    const quote = treffer / liste.length;
    const grenze = s.grenze ?? Math.min(0.6, (FAKTOR * raten) / liste.length);
    if (quote > grenze) out.push({ regel: `Stufe ${stufe}: Lösung an der Form der Optionen erratbar („${s.name}“)`, beispiel: `trifft ${Math.round(quote * 100)} %, Grenze ${Math.round(grenze * 100)} %` });
  }
  return out;
}

// ---------------------------------------------------------------- Fehlende Taste (K): verrät der Ausschnitt der Klaviatur die Lage?

/** Übungen „fehlende Taste im Dreiklang“: Die markierten Tasten verraten die Rolle (große Lücke: Terz fehlt), der Rand darf die Lage nicht verraten */
const TASTEN_RAND = new Set(["mu7-hd-bilden", "mu7-dk-taste"]);
/** Grenze für die beste Regel „je nach Lücke zwischen den markierten Tasten immer k Tasten vor dem rechten Rand“ (vorher 88 bis 100 %) */
const TASTEN_RAND_GRENZE = 0.35;

function tastenBefunde(id: string, stufe: number, aufgaben: readonly Aufgabe[]): MusterBefund[] {
  if (!TASTEN_RAND.has(id)) return [];
  const liste = aufgaben.filter((a): a is AufgabeK => a.format === "K" && (a.vorgabe?.length ?? 0) === 2);
  if (liste.length < 20) return [];
  // Je Klasse (große oder kleine Lücke) der häufigste Abstand der gesuchten Taste zum rechten Rand: so oft träfe die beste feste Regel
  const zaehler = new Map<string, Map<number, number>>();
  for (const a of liste) {
    const [x, y] = [...a.vorgabe!].sort((p, q) => p - q);
    const klasse = y - x >= 5 ? "gross" : "klein";
    const m = zaehler.get(klasse) ?? new Map<number, number>();
    m.set(a.bis - a.ziel, (m.get(a.bis - a.ziel) ?? 0) + 1);
    zaehler.set(klasse, m);
  }
  const treffer = [...zaehler.values()].reduce((s, m) => s + Math.max(...m.values()), 0);
  const quote = treffer / liste.length;
  return quote > TASTEN_RAND_GRENZE
    ? [{ regel: `Stufe ${stufe}: Lage der gesuchten Taste am Rand der Klaviatur erkennbar („je nach Lücke k Tasten vor dem rechten Rand“)`, beispiel: `trifft ${Math.round(quote * 100)} %, Grenze ${Math.round(TASTEN_RAND_GRENZE * 100)} %` }]
    : [];
}

// ---------------------------------------------------------------- Halbton oder Ganzton: verraten die Farben der Tasten die Lösung?

/** Übungen, bei denen die Farben der markierten Tasten (weiß oder schwarz, links und rechts) die Antwort nicht vorhersagen dürfen */
const FARB_UEBUNGEN = new Set(["mu5-halbton-ganzton"]);
/** Grenze für die beste feste Regel „je Farbmuster immer dieselbe Antwort“ */
const FARB_GRENZE = 0.65;

function farbBefunde(id: string, stufe: number, aufgaben: readonly Aufgabe[]): MusterBefund[] {
  if (!FARB_UEBUNGEN.has(id)) return [];
  const liste = aufgaben.filter((a): a is AufgabeS => a.format === "S" && a.reiz?.art === "klaviatur" && a.reiz.markiert.length === 2 && a.optionen.length === 2);
  if (liste.length < 20) return [];
  const zaehler = new Map<string, Map<string, number>>();
  for (const a of liste) {
    if (a.reiz?.art !== "klaviatur") continue;
    const [x, y] = [...a.reiz.markiert].sort((p, q) => p - q);
    const muster = `${istSchwarz(x) ? "s" : "w"}${istSchwarz(y) ? "s" : "w"}`;
    const m = zaehler.get(muster) ?? new Map<string, number>();
    m.set(a.richtig, (m.get(a.richtig) ?? 0) + 1);
    zaehler.set(muster, m);
  }
  // Ohne Selbstbetrug bei wenigen Seeds: jede Aufgabe wird mit der Mehrheit der übrigen Aufgaben desselben Farbmusters vorhergesagt
  let treffer = 0;
  for (const m of zaehler.values()) {
    for (const [antwort, zahl] of m) {
      const andere = [...m].map(([r, c]) => [r, r === antwort ? c - 1 : c] as const);
      const max = Math.max(...andere.map(([, c]) => c));
      const beste = andere.filter(([, c]) => c === max).map(([r]) => r);
      treffer += zahl * (beste.includes(antwort) ? 1 / beste.length : 0);
    }
  }
  const quote = treffer / liste.length;
  return quote > FARB_GRENZE
    ? [{ regel: `Stufe ${stufe}: Lösung an den Farben der markierten Tasten erkennbar („je Farbmuster immer dieselbe Antwort“)`, beispiel: `trifft ${Math.round(quote * 100)} %, Grenze ${Math.round(FARB_GRENZE * 100)} %` }]
    : [];
}
