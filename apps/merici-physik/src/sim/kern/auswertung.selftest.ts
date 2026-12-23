// Selbsttest der Diagramm-Achsen, der Modellkurven und der Auswertungen ohne Gerade.
import { pruefeAblesung } from "./ablese";
import { achsbereich } from "./achse";
import { pruefeErgebnis, type KursLevel } from "./kurs";
import { cosQuadratKurve, exponentialKurve, resonanzKurve } from "./kurven";
import { auswerten } from "./messtabelle";
import type { AuswertungDef, Messtabelle } from "./typen";

export function runAuswertungSelftest(fail: (wo: string, was: string) => void) {
  const w = "Auswertung";
  for (const werte of [[0.3, 4.7], [-0.04, 0.9], [-5, 5], [-0.002, -0.0001], [-1e-17, 3], [2e-7, -1e-7], [0, 0]]) {
    const a = achsbereich(werte);
    const rest = 1e-9 * Math.max(...werte.map(Math.abs));
    if (werte.some((v) => v < a.lo - rest || v > a.hi + rest)) fail(w, `Achse ${werte.join(" ")} zeigt nicht alle Werte`);
    if (!a.ticks.includes(0) || a.ticks.length > 9 || a.ticks.some((t) => t !== 0 && Math.abs(t) < (a.hi - a.lo) * 1e-6)) fail(w, `Achse ${werte.join(" ")}: Teilstriche ${a.ticks.join(" ")}`);
  }
  if (achsbereich([-1e-17, 3]).lo !== 0) fail(w, "Rauschen unter null zählt als negativer Wert");
  const nah = (ist: number, soll: number, tol: number, was: string) => { if (!(Math.abs(ist - soll) <= tol)) fail(w, `${was}: ${ist} statt ${soll}`); };
  const e = exponentialKurve([0, 1, 2, 3].map((x) => [x, 4 * Math.exp(-x / 2)]));
  nah(e?.params[1] ?? NaN, -0.5, 1e-9, "exponentiell b");
  const c = cosQuadratKurve([0, 20, 50, 80, 130, 170].map((x) => [x, 300 * Math.cos(((x - 35) * Math.PI) / 180) ** 2 + 12]));
  nah(c?.params[0] ?? NaN, 300, 1e-6, "cos² A"); nah(c?.params[1] ?? NaN, 35, 1e-6, "cos² x0"); nah(c?.params[2] ?? NaN, 12, 1e-6, "cos² B");
  const r = resonanzKurve([1.2, 1.4, 1.5, 1.55, 1.6, 1.7, 2].map((f) => [f, 0.02 / Math.sqrt((1.58 ** 2 - f * f) ** 2 + (0.15 * f) ** 2)]));
  nah(r?.params[1] ?? NaN, 1.58, 0.005, "Resonanz f0"); nah(r?.params[2] ?? NaN, 0.15, 0.01, "Resonanz g");
  const tab: Messtabelle = { zeilen: [1, 2].map((x) => ({ werte: { x, y: x * x } })) };
  const punkte: AuswertungDef = { id: "p", titel: "p", hinweis: "", x: { symbol: "x", einheit: "", faktor: 1 }, y: { symbol: "y", einheit: "", faktor: 1 }, modell: "punkte", punkte: (z) => z.map((r2) => [r2.werte.x!, r2.werte.y!]) };
  const lauf = auswerten(punkte, tab);
  if (lauf.fit || lauf.zuWenig || !lauf.nurPunkte || lauf.punkte.length !== 2) fail(w, "nur Punkte: unerwarteter Lauf");
  const kurve: AuswertungDef = { ...punkte, modell: "kurve", kurve: exponentialKurve, ergebnis: (f) => ({ symbol: "b", name: "b", wert: f.params[1]!, einheit: "" }) };
  const k = auswerten(kurve, { zeilen: [1, 2, 3].map((x) => ({ werte: { x, y: Math.exp(x) } })) });
  if (!k.fit || "fehler" in k.ergebnis || Math.abs(k.ergebnis.wert - 1) > 1e-9) fail(w, "Modellkurve: kein Ergebnis");
}

/** Rückmeldungen: typische Fehlwerte, Einheit als Potenz, Digitalanzeige, eigene Meldungen statt „Noch offen“ */
export function runMeldungenSelftest(fail: (wo: string, was: string) => void) {
  const w = "Meldungen";
  const level = { ziel: { typ: "ergebnis", groesse: "x", wert: 2, relTol: 0.05, einheit: "m", auswertung: "p", fehlwerte: [{ faktor: 10, meldung: "Hebel" }, { wert: 1, meldung: "halb" }] } } as unknown as KursLevel;
  if (pruefeErgebnis(level, 20).meldung !== "Hebel" || pruefeErgebnis(level, 1.01).meldung !== "halb") fail(w, "Fehlwert nicht erkannt");
  if (!pruefeErgebnis(level, 2).ok) fail(w, "richtiger Wert gilt nicht");
  if (!pruefeErgebnis(level, 2e4).meldung.includes("$10^{4}$")) fail(w, "Potenz in der Einheiten-Meldung nicht gesetzt");
  if (pruefeAblesung(500, 0.6, 502, "digital").fehler !== "etwas-gross" || pruefeAblesung(500, 0.6, 600, "digital").ok) fail(w, "Digitalanzeige: Stufen");
}
