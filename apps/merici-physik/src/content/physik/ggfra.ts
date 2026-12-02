// Rechenschema „Gegeben, Gesucht, Formel, Rechnung, Antwort“ (Format ggfra) für Generatoren der Physik.
// Aus einer Beschreibung (Größen mit Wert und Einheit, Formel, gesuchte Größe, Stufe) entstehen die Schritte; vorhandene Lückenarten tragen sie:
//   Umrechnen groesse (je Größe)          Formel  choice          Umstellen  umstellen (formel-umstellen)
//   Einsetzen term (nur Zahlen)           Ergebnis groesse         Antwort choice mit vier Sätzen (nur Stufe 1)
// Stufe 1 gibt Gegeben, Gesucht und Formel vor (steht als Tabelle über dem Schritt, die nur bei einer neuen Zeile wiederholt wird),
// Stufe 2 gibt Gegeben und Gesucht vor, Stufe 3 gibt nur den Text. Die Zahl des Ergebnisses rechnet die Funktion selbst (SI-Werte aus si.ts),
// nicht der Generator: Die Einheiten der gegebenen Größen dürfen verschieden sein (mA, km, h); das Ergebnis darf in jeder Einheit der
// gesuchten Größe stehen. Passen Einheiten der gegebenen Größen nicht zur Zieleinheit (km vs m, min vs s, mA vs A, km/h vs m/s), kommt
// vor dem Rechnen ein eigener Umrechnungsschritt, und der Term wird mit den umgerechneten Werten gebildet.
import { parseUnit, relDiff, sameDim, type Dim, type Unit } from "@schule/luecken/src/content/si";
import type { Content, Level, Rng, Step, TermGap } from "../types";
import { shuffled } from "../blocks/util-common";
import { evalAnswer, symbolMap } from "./umstellen";
import { einheitTex, gleichungMath, groesseMath, symbolLatex, symbolMath } from "./formelLatex";

/** Größe aus dem Text: symbol "U", name "Spannung", wert 230, einheit "V" (so, wie der Text sie nennt) */
export interface GgfraGroesse { symbol: string; name: string; wert: number; einheit: string }

export interface GgfraSpec {
  /** Aufgabentext (Situation und Frage), steht über allen Schritten */
  aufgabe: string;
  stufe: Level;
  gegeben: GgfraGroesse[];
  gesucht: {
    symbol: string; name: string;
    /** Einheit der Lösung; mit unitMode "any" (Standard) zählt jede Einheit derselben Größe */
    einheit: string; unitMode?: "any" | "exact";
    /** Einheitenleiste im Ergebnisfeld; ohne: einheit und die Einheiten der gegebenen Größen */
    units?: string[];
    /** gültige Ziffern der Musterlösung (Standard 3) */
    stellen?: number;
  };
  formel: {
    /** Ausgangsformel zum Anzeigen: „P = U · I“ */
    gleichung: string;
    /** Zeichen links vom Gleichheitszeichen und die rechte Seite in Tastatur-Schreibweise: "P", "U*I" */
    links: string; rechts: string;
    /** alle Zeichen der Formel (für umstellen) */
    symbols: string[];
    /** rechte Seite nach der gesuchten Größe aufgelöst („P/U“); fehlt, wenn die gesuchte Größe links steht (dann entfällt das Umstellen) */
    umgestellt?: string;
    /** falsche Formeln für die Auswahl: nur der Text oder mit Grund für die Rückmeldung */
    falsche: (string | { gleichung: string; grund: string })[];
    /** Hinweis für den Schritt „Formel“, Standard allgemein */
    hinweis?: string;
  };
  /** Antwortsatz mit {wert} für „230 V“: „Das Bügeleisen hat eine Leistung von {wert}.“ */
  antwort: string;
  /** typische falsche Einheit für den Antwortsatz (Standard: eine andere Einheit aus der Einheitenleiste) */
  falscheEinheit?: string;
  /**
   * Einsetzen und Ausrechnen in EINEM Schritt (Ergebnis mit Einheit), Standard: an ab Stufe 2.
   * In Stufe 1 bleibt der Term-Schritt, außer der Aufrufer setzt hier true.
   */
  zusammen?: boolean;
  /** Antwortsatz-Schritt mit vier Sätzen, Standard: Stufe 1 an, Stufe 2 und 3 aus */
  antwortsatz?: boolean;
  /**
   * Gegebene Größen vor dem Rechnen in passende Einheiten umrechnen (Standard: an).
   * Umgestellt wird nur, wenn Einheit und Zieleinheit dieselbe Größe sind, aber der Faktor abweicht (km vs m, min vs s, mA vs A),
   * oder wenn die Zieleinheit die Größe in einer anderen Einheit nennt (km/h mit min, m/s mit km/h).
   */
  umrechnen?: boolean;
  /** typische Umstellfehler: Term in Tastatur-Schreibweise der umgestellten Formel, Zahlen werden eingesetzt */
  termFehler?: { term: string; message: string }[];
  /** Tipp für den Rechenschritt; ohne Angabe aus der Form abgeleitet (Wurzel, Quadrat, Umrechnung) */
  tipp?: string;
}

export interface GgfraAufgabe {
  intro: Content[];
  steps: Step[];
  /** Ergebnis in der Einheit gesucht.einheit (gerundet wie die Musterlösung) */
  ergebnis: number;
}

// ---------------------------------------------------------------------------
// Rechnen und Schreiben

/** „2,5“ / „0,0035“ / „1200“: deutsche Schreibweise, auf gültige Ziffern gerundet, nie in Exponentenform, Minus typografisch */
export function zahlText(n: number, stellen = 4): string {
  const r = Number(n.toPrecision(stellen));
  const plain = String(r);
  return (/e/i.test(plain) ? r.toLocaleString("de-DE", { maximumSignificantDigits: stellen, useGrouping: false }) : plain).replace(".", ",").replace(/^-/, "−");
}
/** Zahl für den Term (Punkt, nie Exponentenform, Minus typografisch); die Prüfung sieht wieder ASCII-Minus */
const termZahl = (n: number) => (/e/i.test(String(n)) ? n.toFixed(12).replace(/0+$/, "").replace(/\.$/, "") : String(n)).replace(/^-/, "−");

/** gesetzt (Einheiten mit Bruchstrich, nie mit Schrägstrich) */
const groesseText = (g: GgfraGroesse) => groesseMath(zahlText(g.wert), g.einheit, g.symbol);

/** Ergebnis aus den Textwerten: alles in SI-Werte, in die Lösungsformel, zurück in die Einheit der gesuchten Größe (ungerundet) */
function ggfraRohwert(spec: GgfraSpec): number {
  const si: Record<string, number> = {};
  for (const g of spec.gegeben) {
    const u = parseUnit(g.einheit);
    if (!u) throw new Error(`ggfra: Einheit „${g.einheit}“ von ${g.symbol} unbekannt`);
    si[g.symbol] = g.wert * u.f;
  }
  const ziel = parseUnit(spec.gesucht.einheit);
  if (!ziel) throw new Error(`ggfra: Einheit „${spec.gesucht.einheit}“ unbekannt`);
  const answer = spec.formel.umgestellt ?? spec.formel.rechts;
  const value = evalAnswer({ answer, symbols: spec.formel.symbols }, si) / ziel.f;
  if (!Number.isFinite(value)) throw new Error("ggfra: Ergebnis nicht berechenbar");
  return value;
}

/** Ergebnis in der Einheit der gesuchten Größe, gerundet wie die Musterlösung */
export function ggfraErgebnis(spec: GgfraSpec): number {
  return Number(ggfraRohwert(spec).toPrecision(spec.gesucht.stellen ?? 3));
}

/** Rechenausdruck mit den Zahlen aus dem Text: "P/U" → "36/2" (Zeichen längster zuerst ersetzen, damit v₀ vor v kommt) */
function einsetzAusdruck(answer: string, werte: readonly { symbol: string; wert: number }[], symbols: readonly string[]): string {
  const map = symbolMap(symbols);
  const mapped = map.mapText(answer).text;
  let out = mapped;
  for (const g of werte) out = out.replace(new RegExp(map.place(g.symbol), "g"), `(${termZahl(g.wert)})`);
  return out
    // überflüssige Klammern um einzelne Zahlen weglassen: (36)/(2) → 36/2
    .replace(/\((\d+(?:\.\d+)?)\)/g, "$1")
    // die Anzeige führt typografisches Minus, geprüft wird mit ASCII-Minus
    .replace(/−/g, "-");
}

// ---------------------------------------------------------------------------
// Einheiten: was muss vor dem Rechnen umgerechnet werden?

/** ein Faktor wie „km“, „s²“ einer Einheit mit ihren SI-Daten */
const einheitenFaktoren = (unit: string): { text: string; unit: Unit }[] => {
  const out: { text: string; unit: Unit }[] = [];
  for (const teil of unit.split("/")) for (const faktor of teil.split(/[·*⋅\s]+/)) {
    if (!faktor) continue;
    const u = parseUnit(faktor);
    if (u) out.push({ text: faktor, unit: u });
  }
  return out;
};

const VORSATZ = ["da", "Y", "Z", "E", "P", "T", "G", "M", "k", "h", "d", "c", "m", "µ", "u", "n", "p", "f", "a"];
/** Einheit ohne Vorsatz (mT → T, km → m, cm² → m²), wenn sie danach die SI-Einheit derselben Größe ist */
function ohneVorsatz(unit: string): string | null {
  const v = parseUnit(unit);
  if (!v) return null;
  for (const p of VORSATZ) {
    if (unit.length <= p.length || !unit.startsWith(p)) continue;
    const rest = unit.slice(p.length);
    const u = parseUnit(rest);
    if (u && sameDim(u.d, v.d) && Math.abs(u.f - 1) < 1e-12) return rest;
  }
  return null;
}
const BASIS = ["m", "kg", "s", "A", "K", "mol", "cd"];
/** Grundeinheit einer einfachen Dimension (Länge, Masse, Zeit …, auch m² und m³); null bei zusammengesetzter Dimension */
function basisEinheit(d: Dim): string | null {
  const stellen = d.map((x, i) => [x, i] as const).filter(([x]) => x !== 0);
  if (stellen.length !== 1) return null;
  const [hoch, index] = stellen[0]!;
  if (hoch < 1 || hoch > 3) return null;
  return BASIS[index]! + (hoch === 1 ? "" : hoch === 2 ? "²" : "³");
}

/** ein Faktor ohne Vorsatz in der SI-Einheit: km → m, mA → A, cm² → m², min → s; null, wenn nicht möglich */
function siFaktor(faktor: string): string | null {
  const u = parseUnit(faktor);
  if (!u) return null;
  if (relDiff(u.f, 1) <= 1e-12) return faktor;
  return ohneVorsatz(faktor) ?? basisEinheit(u.d);
}

/** dieselbe Einheit in SI-Schreibweise: km/h → m/s, N/kg bleibt, mT → T; null, wenn ein Faktor unbekannt ist */
function siEinheit(unit: string): string | null {
  const teile = unit.split("/");
  const faktor = (teil: string) => teil.split(/[·*⋅\s]+/).filter(Boolean).map(siFaktor);
  const zaehler = faktor(teile[0]!);
  const nenner = teile.slice(1).flatMap(faktor);
  if ([...zaehler, ...nenner].some((f) => f === null)) return null;
  const oben = (zaehler as string[]).join("·") || "1";
  return nenner.length ? `${oben}/${(nenner as string[]).join("·")}` : oben;
}

interface Umrechnung { symbol: string; name: string; wert: number; von: string; nach: string; ziel: number; gerundet: boolean }

/** Zieleinheit einer gegebenen Größe: dieselbe Größe wie die Lösung (km/h → m/s, mA → A), ein Faktor der Zieleinheit
 *  (km/h: Länge in km, Zeit in h) oder die SI-Einheit ohne Vorsatz (µF → F, cm → m); null, wenn nichts zu tun ist */
function zielEinheitFuer(g: GgfraGroesse, ziel: Unit, zielEinheit: string, teile: { text: string; unit: Unit }[]): string | null {
  const u = parseUnit(g.einheit);
  if (!u) return null;
  // Winkel in Grad und Prozent bleiben stehen (sin(30°) rechnet si.ts selbst)
  if (sameDim(u.d, [0, 0, 0, 0, 0, 0, 0])) return null;
  if (sameDim(u.d, ziel.d)) return relDiff(u.f, ziel.f) > 1e-9 ? zielEinheit : null;
  const teil = teile.find((t) => sameDim(t.unit.d, u.d));
  if (teil) return relDiff(u.f, teil.unit.f) > 1e-9 ? teil.text : null;
  // ein Vorsatz wird abgestreift (µF → F, mA → A, cm → m); SI-Einheiten wie kg, m, s bleiben
  return relDiff(u.f, 1) > 1e-9 ? siEinheit(g.einheit) : null;
}

/** Vorsätze, die als weitere Einheiten in Frage kommen (klein nach groß); "µ" wie in der Einheitenleiste */
const KANDIDAT_VORSATZ = ["p", "n", "µ", "m", "", "k", "M"];

/** Vorsatz und Einheit, die in der Schule nicht vorkommen (ks, Ms, MK, Mg, nm³ …): nie als Umrechnungsziel anbieten */
const ungewohnt = (vorsatz: string, basis: string): boolean =>
  (basis === "s" && ["k", "M", "p"].includes(vorsatz)) ||
  (basis === "K" && vorsatz !== "") ||
  (basis === "g" && ["M", "p", "n"].includes(vorsatz)) ||
  ((basis === "m²" || basis === "m³") && vorsatz !== "" && vorsatz !== "m") ||
  (basis === "m" && vorsatz === "M");

/** Länge der Zahl im Umrechnungsschritt (deutsche Schreibweise, 3 gültige Ziffern) */
const zahlLaenge = (n: number): number => zahlText(n, 3).length;
/** Ziffern einer Zahl ohne Komma und Vorzeichen: mehr als 6 sind zum Eintippen zu viel (Leitlinie 11) */
const ziffernZahl = (n: number): number => zahlText(n, 3).replace(/[^0-9]/g, "").length;

/** Vorsatz einer einfachen Einheit (nC → "n", mT → "m", F → ""); null bei zusammengesetzter Einheit (km/h, N/C) */
function vorsatzVon(unit: string): string | null {
  const u = parseUnit(unit);
  if (!u) return null;
  const rest = ohneVorsatz(unit);
  if (rest) return unit.slice(0, unit.length - rest.length);
  return relDiff(u.f, 1) <= 1e-12 ? "" : null;
}

/**
 * Einheiten, in die eine gegebene Größe umgerechnet werden kann, mit Rang:
 * 0 bleiben, 0,5 derselbe Vorsatz wie die Zieleinheit (pF → nF zu nC), 1 Zieleinheit bzw. ihr Faktor oder SI-Einheit,
 * 2 ein anderer Vorsatz (mC zu µC). Der Rang entscheidet nur bei fast gleicher Lesbarkeit; leer, wenn nichts zu tun ist.
 */
function umrechnungsKandidaten(g: GgfraGroesse, ziel: Unit, zielEinheit: string, teile: { text: string; unit: Unit }[]): { unit: string; rang: number }[] {
  const u = parseUnit(g.einheit);
  if (!u) return [];
  // Winkel in Grad und Prozent bleiben stehen
  if (sameDim(u.d, [0, 0, 0, 0, 0, 0, 0])) return [];
  const out: { unit: string; rang: number }[] = [{ unit: g.einheit, rang: 0 }];
  const push = (unit: string | null, rang: number) => {
    if (!unit) return;
    const v = parseUnit(unit);
    if (!v || !sameDim(v.d, u.d) || out.some((x) => x.unit === unit)) return;
    if (relDiff(v.f, u.f) <= 1e-12) return; // gleiche Einheit, nichts zu tun
    out.push({ unit, rang });
  };
  if (sameDim(u.d, ziel.d)) push(zielEinheit, 1);
  const teil = teile.find((t) => sameDim(t.unit.d, u.d));
  if (teil) push(teil.text, 1);
  const si = siEinheit(g.einheit);
  push(si, 1);
  const basis = si ? (ohneVorsatz(si) ?? si) : null;
  const zielVorsatz = zielEinheit.includes("/") || zielEinheit.includes("·") ? null : vorsatzVon(zielEinheit);
  if (basis) for (const v of KANDIDAT_VORSATZ) if (!ungewohnt(v, basis)) push(v + basis, zielVorsatz !== null && v === zielVorsatz ? 0.5 : 2);
  // Zeiten auch in Stunden und Minuten (km/h mit min: rechne die Zeit in h um statt v in km/s)
  if (basis === "s") { push("h", 1); push("min", 1); }
  return out;
}

/** Größen, die vor dem Rechnen in eine andere Einheit gehören (leer, wenn alles passt) */
function umrechnungen(spec: GgfraSpec, roh: number): Umrechnung[] {
  if (spec.umrechnen === false) return [];
  const ziel = parseUnit(spec.gesucht.einheit);
  if (!ziel) return [];
  const teile = einheitenFaktoren(spec.gesucht.einheit);
  const basis = spec.gegeben.map((g) => g.einheit);
  const nachRegel = spec.gegeben.map((g) => zielEinheitFuer(g, ziel, spec.gesucht.einheit, teile) ?? g.einheit);

  // Werte wie im Umrechnungsschritt (auf 3 gültige Ziffern gerundet), Term wie beim Kind ausrechnen
  const werte = (einheiten: readonly string[]) => spec.gegeben.map((g, i) => {
    const u = parseUnit(g.einheit), z = parseUnit(einheiten[i] ?? g.einheit);
    return u && z ? Number(((g.wert * u.f) / z.f).toPrecision(3)) : g.wert;
  });
  const passt = (einheiten: readonly string[]) => {
    try {
      const map = Object.fromEntries(spec.gegeben.map((g, i) => [g.symbol, werte(einheiten)[i]!]));
      return relDiff(evalAnswer({ answer: spec.formel.umgestellt ?? spec.formel.rechts, symbols: spec.formel.symbols }, map), roh) <= 0.005;
    } catch {
      return false;
    }
  };

  // Alle sinnvollen Einheitensätze durchprobieren: Rechnerisch passen muss der Term (die Einheit des Terms ist die Zieleinheit).
  // Unter den passenden gewinnt der lesbarste: keine Zahl mit mehr als 6 Ziffern, dann die kürzeste Zahl, dann die Richtung zur Zieleinheit.
  const kandidaten = spec.gegeben.map((g) => {
    const liste = umrechnungsKandidaten(g, ziel, spec.gesucht.einheit, teile);
    // ohne Kandidaten (Winkel) bleibt die Größe stehen, damit die anderen Größen trotzdem durchprobiert werden
    return liste.length ? liste : [{ unit: g.einheit, rang: 0 }];
  });
  const gleich = (a: readonly string[]) => a.every((u, i) => u === nachRegel[i]);
  /** je umgerechneter Größe: 100 je zu langer Zahl, sonst ihre Länge */
  const kostenEinzel = (g: GgfraGroesse, nach: string): number => {
    if (nach === g.einheit) return 0;
    const u = parseUnit(g.einheit), z = parseUnit(nach);
    if (!u || !z) return 0;
    const wert = (g.wert * u.f) / z.f;
    return zahlLaenge(wert) + 2 + (ziffernZahl(wert) > 6 ? 100 : 0);
  };
  const rangVon = (i: number, unit: string) => kandidaten[i]!.find((k) => k.unit === unit)?.rang ?? 0;
  let best: { einheiten: string[]; rang: number; kosten: number } | null = null;
  const merke = (einheiten: string[], rang: number) => {
    if (!passt(einheiten)) return;
    const k = spec.gegeben.reduce((summe, g, i) => summe + kostenEinzel(g, einheiten[i] ?? g.einheit), 0) + rang;
    if (!best || k < best.kosten || (k === best.kosten && gleich(einheiten) && !gleich(best.einheiten))) best = { einheiten, rang, kosten: k };
  };
  // Den Satz nach Regel zuerst prüfen: er passt fast immer und ist zugleich der lesbarste.
  // Danach die übrigen Sätze nur so weit durchsuchen, wie sie billiger sein können (Zweig und Schranke).
  // Ohne diese Schranke kostet die Kombination bei fünf gegebenen Größen Sekunden je Aufgabe
  // (Selbsttest brauchte dadurch für einen Block über eine Viertelstunde).
  merke(nachRegel, spec.gegeben.reduce((summe, _g, i) => summe + rangVon(i, nachRegel[i] ?? ""), 0));
  const baue = (i: number, einheiten: string[], rang: number, kosten: number): void => {
    if (best && kosten >= best.kosten) return;
    if (i === spec.gegeben.length) { merke(einheiten, rang); return; }
    for (const k of kandidaten[i]!) baue(i + 1, [...einheiten, k.unit], rang + k.rang, kosten + kostenEinzel(spec.gegeben[i]!, k.unit));
  };
  baue(0, [], 0, 0);
  const gewaehlt = (best ? [best] : [{ einheiten: passt(nachRegel) || !passt(basis) ? nachRegel : basis, rang: 0 }])[0]!.einheiten;

  const out: Umrechnung[] = [];
  spec.gegeben.forEach((g, i) => {
    const nach = gewaehlt[i]!;
    if (nach === g.einheit) return;
    const u = parseUnit(g.einheit), z = parseUnit(nach);
    if (!u || !z) return;
    const rohZiel = (g.wert * u.f) / z.f;
    // glatte Zahlen (höchstens 3 gültige Ziffern): 40 min → 0,666667 h ist periodisch und wird gerundet verlangt
    const gerundet = Math.abs(rohZiel - Number(rohZiel.toPrecision(3))) > 1e-9 * Math.max(1, Math.abs(rohZiel));
    out.push({ symbol: g.symbol, name: g.name, wert: g.wert, von: g.einheit, nach, ziel: Number(rohZiel.toPrecision(3)), gerundet });
  });
  return out;
}

/** ganze Zahl mit Tausender-Abstand ab fünf Stellen: 1000000 → „1 000 000“, 3600 bleibt „3600“ */
function tausender(n: number): string {
  const s = String(n);
  return s.length < 5 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** große ganze Zahl als Zehnerpotenz (1000000000 → „10^(9)“), sonst mit Tausender-Abstand */
function grossZahl(n: number): string {
  if (n >= 1e4) {
    const exp = Math.round(Math.log10(n));
    if (Math.abs(n - 10 ** exp) <= 1e-9 * n) return `10^(${exp})`;
  }
  return tausender(n);
}

/** Tipp zum Umrechnen: nennt den Faktor (1 km = 1000 m, 1 h = 60 min, km/h durch 3,6) */
function umrechnungsTipp(von: string, nach: string): string {
  const a = parseUnit(von), b = parseUnit(nach);
  if (!a || !b) return "Rechne in die Einheit der Lösung um.";
  const faktor = a.f / b.f;
  if (Math.abs(faktor - 1) < 1e-9) return "Die Einheit passt schon.";
  // Wert in „nach“ = Wert in „von“ · faktor: von m/s nach km/h ist faktor 3,6, von km/h nach m/s ist faktor 1/3,6
  if (Math.abs(faktor - 3.6) < 1e-9) return "Multipliziere mit 3,6: 1 h sind 3600 s und 1 km sind 1000 m.";
  if (Math.abs(faktor - 1 / 3.6) < 1e-9) return "Teile durch 3,6: 1 h sind 3600 s und 1 km sind 1000 m.";
  if (faktor > 1) {
    if (Math.abs(faktor - Math.round(faktor)) < 1e-9) return `1 ${von} sind ${grossZahl(Math.round(faktor))} ${nach}.`;
    return `Multipliziere mit ${zahlText(faktor)}.`;
  }
  const umgekehrt = 1 / faktor;
  if (Math.abs(umgekehrt - Math.round(umgekehrt)) < 1e-9) return `1 ${nach} sind ${grossZahl(Math.round(umgekehrt))} ${von}.`;
  return `Teile durch ${zahlText(umgekehrt)}.`;
}

// ---------------------------------------------------------------------------
// Schritte

export function ggfra(spec: GgfraSpec, rng: Rng): GgfraAufgabe {
  const { gesucht, formel, stufe } = spec;
  const roh = ggfraRohwert(spec);
  const stellen = gesucht.stellen ?? 3;
  const ergebnis = Number(roh.toPrecision(stellen));
  const braucheUmstellen = formel.umgestellt !== undefined && gesucht.symbol !== formel.links;
  if (!braucheUmstellen && gesucht.symbol !== formel.links) throw new Error("ggfra: gesuchte Größe steht nicht links und umgestellt fehlt");
  const umgestellt = formel.umgestellt ?? formel.rechts;
  const einheiten = [...new Set([gesucht.einheit, ...spec.gegeben.map((g) => g.einheit).filter((u) => u !== "")])].filter((u) => u !== "" || gesucht.einheit === "");
  const leiste = gesucht.units ?? einheiten;
  const gegebenText = spec.gegeben.map(groesseText).join(", ");
  const gesuchtText = `${symbolMath(gesucht.symbol)} (${gesucht.name})`;
  const formelMath = (gleichung: string) => gleichungMath(gleichung, formel.symbols);
  const sym = symbolLatex(gesucht.symbol);

  const zusammen = spec.zusammen ?? stufe >= 2;
  const antwortsatz = spec.antwortsatz ?? stufe === 1;
  const um = umrechnungen(spec, roh);
  /** Werte, mit denen der Term gebildet wird: die umgerechneten, sonst die aus dem Text */
  const werte = spec.gegeben.map((g) => {
    const u = um.find((x) => x.symbol === g.symbol);
    return { symbol: g.symbol, wert: u ? u.ziel : g.wert };
  });

  /** Tabelle „Gegeben / Gesucht / Formel / Umgestellt“ mit dem, was an dieser Stelle schon feststeht */
  const merkZeilen = (zeilen: { gegeben?: boolean; gesucht?: boolean; formel?: boolean; umgestellt?: boolean }): string[][] => {
    const rows: string[][] = [];
    if (zeilen.gegeben) rows.push(["Gegeben", gegebenText]);
    if (zeilen.gesucht) rows.push(["Gesucht", gesuchtText]);
    if (zeilen.formel) rows.push(["Formel", formelMath(formel.gleichung)]);
    if (zeilen.umgestellt && braucheUmstellen) rows.push(["Umgestellt", formelMath(`${gesucht.symbol} = ${umgestellt}`)]);
    return rows;
  };

  const bekannt = { gegeben: stufe <= 2, gesucht: stufe <= 2, formel: stufe === 1, umgestellt: false };
  const steps: Step[] = [];
  // Die Merk-Tabelle steht nur im Schritt, in dem sie sich ändert (eine Zeile dazukommt), nicht in jedem Schritt erneut.
  let letzteTabelle = "";
  const add = (schritt: Omit<Step, "content"> & { content: Content[] }, danach: Partial<typeof bekannt>) => {
    const rows = merkZeilen(bekannt);
    const signatur = JSON.stringify(rows);
    // eine einzelne Zeile (nur „Formel“ in Stufe 3) trägt nichts bei
    const tabelle: Content[] = rows.length >= 2 && signatur !== letzteTabelle ? [{ t: "table", rows: rows.map((row) => row.map((cell) => [cell])), rowHeads: true }] : [];
    if (rows.length >= 2) letzteTabelle = signatur;
    steps.push({ ...schritt, content: [...tabelle, ...schritt.content] });
    Object.assign(bekannt, danach);
  };

  // Umrechnen: ein Schritt mit einem Feld je betroffener Größe (auch drei), vor dem Einsetzen.
  // In Stufe 3 ersetzt er die gestrichenen Schritte „Gegeben“ und „Gesucht“ und steht deshalb am Anfang.
  const umrechnenSchritt = (): void => {
    if (!um.length) return;
    const ziele = [...new Set(um.map((u) => u.nach))];
    const zielText = ziele.length === 1 ? `die Einheit ${`$${einheitTex(ziele[0]!)}$`}` : `die Einheiten ${ziele.map((z) => `$${einheitTex(z)}$`).join(", ")}`;
    const einzahl = um.length === 1;
    const runden = um.some((u) => u.gerundet);
    const rechneUm = `Rechne ${einzahl ? groesseMath(zahlText(um[0]!.wert), um[0]!.von) : "die gegebenen Größen"} in ${zielText} um${runden ? " und runde auf 3 gültige Ziffern" : ""}`;
    add({
      // Stufe 3: früher mit „Ordne zu:“ davor (es wird aber nichts zugeordnet); keyInstruction hält den alten Fingerabdruck
      instruction: `${rechneUm}, bevor du rechnest.`,
      ...(stufe === 3 ? { keyInstruction: `Ordne zu: ${rechneUm}.` } : {}),
      content: um.map((u) => ({
        t: "groesse" as const,
        draw: { gap: "groesse" as const, answer: u.ziel, unit: u.nach, unitMode: "exact" as const, label: `${u.name} $${symbolLatex(u.symbol)} =$`, units: [u.nach, u.von] },
      })),
      hint: [...new Set(um.map((u) => umrechnungsTipp(u.von, u.nach)))].join(" "),
      explanation: um.map((u) => `$${symbolLatex(u.symbol)} = ${zahlText(u.wert, 4).replace(",", "{,}")}\\,${einheitTex(u.von)} = ${zahlText(u.ziel, 4).replace(",", "{,}")}\\,${einheitTex(u.nach)}$`).join("\n"),
    }, {});
  };

  // Stufe 3 beginnt ohne Abtippen von „Gegeben“ und „Gesucht“: nur ein Schritt „Ordne zu“, wenn umgerechnet werden muss.
  if (stufe === 3) umrechnenSchritt();
  if (stufe >= 2) {
    const alle = [
      { gleichung: formel.gleichung, grund: "" },
      ...formel.falsche.map((f) => (typeof f === "string" ? { gleichung: f, grund: "" } : f)),
    ];
    const mischung = shuffled(rng, alle);
    add({
      instruction: "Welche Formel verbindet die gegebenen Größen mit der gesuchten Größe?",
      content: [{
        t: "choice",
        options: mischung.map((f) => formelMath(f.gleichung)),
        answer: [mischung.findIndex((f) => f.gleichung === formel.gleichung)],
        mistakes: mischung.flatMap((f, option) => (f.grund ? [{ option, message: f.grund }] : [])),
      }],
      hint: formel.hinweis ?? "Welche Größen kennst du, welche suchst du? Die Formel muss genau diese Größen enthalten.",
      explanation: `Die Formel ${formelMath(formel.gleichung)} enthält die gegebenen Größen und die gesuchte Größe.`,
    }, { formel: true });
  }

  if (braucheUmstellen) {
    add({
      instruction: `Stelle ${formelMath(formel.gleichung)} nach ${symbolMath(gesucht.symbol)} um.`,
      content: [{ t: "umstellen", draw: { gap: "umstellen", formel: formel.gleichung, ziel: gesucht.symbol, answer: umgestellt, symbols: formel.symbols } }],
      hint: `Auf der rechten Seite soll nur noch das stehen, was du kennst. ${symbolMath(gesucht.symbol)} muss allein auf einer Seite stehen.`,
      explanation: `Umgestellt nach ${symbolMath(gesucht.symbol)}:\n${formelMath(`${gesucht.symbol} = ${umgestellt}`)}`,
    }, { umgestellt: true });
  }

  // Umrechnen in Stufe 1 und 2: nach Formel und Umstellen, vor dem Einsetzen
  if (stufe !== 3) umrechnenSchritt();

  // Einsetzen: nur die Zahlen, ohne Einheiten
  const rechnung = einsetzAusdruck(umgestellt, werte, formel.symbols);
  const rechnungAnzeige = rechnung.replace(/-/g, "−").replace(/\./g, ",");
  const term: TermGap = {
    gap: "term", answer: rechnung, width: Math.max(8, rechnung.length + 2),
    ...(/sqrt/.test(umgestellt) ? { roots: true } : {}),
    ...(/\^/.test(umgestellt) ? { powers: true } : {}),
    ...(/π/.test(umgestellt) ? { pi: true } : {}),
    ...(/sin|cos/.test(umgestellt) ? { trig: true } : {}),
  };
  // „vor dem Umstellen eingesetzt“ nur, wenn die rechte Seite ohne Platzhalter ist (sonst nie auslösbar)
  const map = symbolMap(formel.symbols);
  const rechtsText = map.mapText(formel.rechts).text;
  const rechtsZeichen = formel.symbols.filter((s) => rechtsText.includes(map.place(s)));
  const alleGegeben = rechtsZeichen.every((s) => spec.gegeben.some((g) => g.symbol === s));
  const vorher = braucheUmstellen && alleGegeben ? einsetzAusdruck(formel.rechts, werte, formel.symbols) : null;
  const fehler = [
    ...(vorher && vorher !== rechnung ? [{ term: vorher, message: "Du hast in die Formel vor dem Umstellen eingesetzt. Setze die Zahlen in die umgestellte Formel ein." }] : []),
    ...(spec.termFehler ?? []).map((f) => ({ term: einsetzAusdruck(f.term, werte, formel.symbols), message: f.message })),
  ];
  if (fehler.length) term.mistakes = fehler;

  const rundHinweis = Math.abs(roh - Number(roh.toPrecision(stellen))) > 1e-9 * Math.max(1, Math.abs(roh));
  const ergebnisText = groesseMath(zahlText(ergebnis), gesucht.einheit, gesucht.symbol);

  // Tipp für den Rechenschritt: aus der Form abgeleitet (Wurzel, Quadrat, Umrechnung), sonst aus der Angabe
  const rechenTipp = (() => {
    if (spec.tipp) return spec.tipp;
    if (/sqrt/.test(umgestellt)) return "Ziehe zuerst die Wurzel, dann rechne aus.";
    if (/\^/.test(umgestellt)) {
      const quadrat = formel.symbols.find((s) => new RegExp(`${map.place(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\^`).test(rechtsText));
      return quadrat ? `Quadriere zuerst ${symbolMath(quadrat)}, dann rechne aus.` : "Quadriere zuerst den Wert mit der Hochzahl, dann rechne aus.";
    }
    if (um.length) return "Setze die umgerechneten Werte ein und rechne aus.";
    return "Rechne den Term aus und nimm die Einheit aus der Leiste.";
  })();

  if (!zusammen) {
    add({
      instruction: "Setze die Zahlen in die Formel ein. Schreibe nur die Zahlen, die Einheiten kommen im nächsten Schritt.",
      content: [{ t: "text", parts: [`$${sym} =$ `, term] }],
      hint: "Ersetze jedes Formelzeichen durch seine Zahl aus „Gegeben“.",
      explanation: gleichungMath(`${gesucht.symbol} = ${rechnungAnzeige}`, formel.symbols),
    }, { gegeben: true, gesucht: true, formel: true });

    add({
      instruction: `Rechne aus${rundHinweis ? ` und runde auf ${stellen} gültige Ziffern` : ""}. Gib ${symbolMath(gesucht.symbol)} mit Einheit an.`,
      content: [{ t: "groesse", draw: { gap: "groesse", answer: ergebnis, unit: gesucht.einheit, unitMode: gesucht.unitMode ?? "any", label: `$${symbolLatex(gesucht.symbol)} =$`, units: leiste } }],
      hint: rechenTipp,
      explanation: ergebnisText,
    }, {});
  } else {
    // Einsetzen und Ausrechnen in einem Schritt: der Lösungsweg zeigt Term und Ergebnis
    add({
      instruction: `Setze die Zahlen ein und rechne aus${rundHinweis ? ` (runde auf ${stellen} gültige Ziffern)` : ""}. Gib ${symbolMath(gesucht.symbol)} mit Einheit an.`,
      content: [{ t: "groesse", draw: { gap: "groesse", answer: ergebnis, unit: gesucht.einheit, unitMode: gesucht.unitMode ?? "any", label: `$${symbolLatex(gesucht.symbol)} =$`, units: leiste } }],
      hint: rechenTipp,
      explanation: `${gleichungMath(`${gesucht.symbol} = ${rechnungAnzeige}`, formel.symbols)}\n${ergebnisText}`,
    }, { gegeben: true, gesucht: true, formel: true });
  }

  // Antwortsatz: vier Sätze, einer stimmt (nur Stufe 1, sonst nur auf Wunsch)
  if (antwortsatz) {
    const wert = groesseMath(zahlText(ergebnis), gesucht.einheit);
    const satz = (w: string) => spec.antwort.replace("{wert}", w);
    const andere = spec.falscheEinheit ?? leiste.find((u) => u !== gesucht.einheit) ?? "m";
    const sätze = [
      { s: satz(wert), grund: "" },
      { s: satz(groesseMath(zahlText(ergebnis), andere)), grund: "Zahl und Einheit passen nicht zusammen. Schau noch einmal auf dein Ergebnis." },
      { s: satz(groesseMath(zahlText(ergebnis * 10), gesucht.einheit)), grund: "Die Zahl ist nicht dein Ergebnis aus dem Schritt davor." },
      { s: satz(zahlText(ergebnis)), grund: "Zu einer Antwort gehört die Einheit." },
    ];
    const optionen = shuffled(rng, sätze);
    add({
      instruction: "Welcher Antwortsatz ist richtig?",
      content: [{ t: "choice", options: optionen.map((o) => o.s), answer: [optionen.findIndex((o) => o.grund === "")], mistakes: optionen.flatMap((o, option) => (o.grund ? [{ option, message: o.grund }] : [])) }],
      hint: "Ein Antwortsatz beantwortet die Frage aus dem Text mit Zahl und Einheit.",
      explanation: satz(wert),
    }, {});
  }

  return { intro: [{ t: "text", parts: [spec.aufgabe] }], steps, ergebnis };
}
