// Kurvenflug: Baustein für Spiele, in denen das Kind die Parameter einer Funktion einstellt und „feuert“. Die Kurve wird
// gezeichnet, getroffene Ziele leuchten. Reine Logik ohne React (Oberfläche: ui/Kurvenflug.tsx), damit sie sich testen lässt.
//
// Vier Spiele nutzen den Baustein:
//   laser    Kl. 8 · Kap. 4   f(x) = m·x + b
//   parabel  Kl. 9 · Kap. 3   f(x) = a·(x − d)² + e
//   welle    Kl. 10 · Kap. 6  f(x) = a·sin(b·(x − c)) + d  (und Kosinus)
//   potenz   Kl. 11 · Kap. 2  f(x) = a·(x − d)^n + e
//
// Jede Runde hat Ziele (Punkte, die die Kurve treffen muss), eventuell Wände (die sie nicht berühren darf) und Parameter,
// die das Kind einstellt (andere sind gesperrt). Der Erzeuger prüft, dass jede Runde auf dem Einstellgitter lösbar ist und
// dass es genau eine Kurve gibt, die alle Ziele trifft und die Wände umgeht. Ausnahme: Laser Stufe 3 (`mehrere`), dort
// zählt jede Gerade, die den Stern trifft und an den Wänden vorbeikommt.

export type KurvenSpiel = "laser" | "parabel" | "welle" | "potenz";
export type Stufe = 1 | 2 | 3;
export type Werte = Record<string, number>;

export interface ParamDef {
  key: "m" | "b" | "a" | "c" | "d" | "e" | "n";
  min: number;
  max: number;
  schritt: number;
  start: number;
  /** gesperrt: fester Wert (start), das Kind kann ihn nicht ändern */
  gesperrt: boolean;
  /** nur diese Werte sind erlaubt (Exponent n) */
  werte?: number[];
  /** Einheit hinter dem Wert („π“ bei der Verschiebung der Sinuskurve) */
  einheit?: string;
}

export interface Ziel { name: string; x: number; y: number }
/** senkrechte Wand bei x von y = von bis y = bis; die Kurve darf sie nicht schneiden */
export interface Wand { x: number; von: number; bis: number }
export interface Fenster { x0: number; x1: number; y0: number; y1: number; gleich: boolean; xTeil: number; yTeil: number; pi?: boolean }

export interface KRunde {
  spiel: KurvenSpiel;
  stufe: Stufe;
  aufgabe: string;
  params: ParamDef[];
  loesung: Werte;
  ziele: Ziel[];
  waende: Wand[];
  wandName: string;
  fenster: Fenster;
  /** erlaubte Abweichung in y-Richtung beim Treffen */
  tol: number;
  /** Live-Vorschau beim Regeln */
  vorschau: boolean;
  trig?: "sin" | "cos";
  /** Wand nur als Zusatz (die Ziele legen die Kurve schon fest) */
  wandZusatz?: boolean;
  /** mehrere Kurven sind richtig (Laser Stufe 3) */
  mehrere?: boolean;
}

export interface Ergebnis {
  treffer: boolean[];
  /** y der Kurve minus y des Ziels; null = an dieser Stelle gibt es keine Kurve */
  abweichung: (number | null)[];
  wandTreffer: boolean[];
  alleZiele: boolean;
  wandFrei: boolean;
  ok: boolean;
}

const PI = Math.PI;
const nah = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const rund = (n: number, s = 6) => Math.round(n * 10 ** s) / 10 ** s;

/** Zahl wie in der App: Komma, Minuszeichen − */
export function zahlText(n: number): string {
  const s = String(rund(n, 4));
  return (n < 0 ? "−" : "") + s.replace("-", "").replace(".", ",");
}

/** Vielfache von π/4 als Beschriftung („π/2“, „3π/2“, „−π“); sonst Dezimalzahl */
export function piText(x: number): string {
  const k = Math.round(x / (PI / 4));
  if (Math.abs(x - (k * PI) / 4) > 1e-6) return zahlText(x);
  if (k === 0) return "0";
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  const t = g(Math.abs(k), 4);
  const z = Math.abs(k) / t;
  const n = 4 / t;
  const kopf = (z === 1 ? "" : String(z)) + "π";
  return (k < 0 ? "−" : "") + kopf + (n > 1 ? "/" + n : "");
}

export const xText = (r: KRunde, x: number) => (r.fenster.pi ? piText(x) : zahlText(x));

// ---------- Funktionen ----------

/** Funktionswert; NaN, wo es keinen gibt (Pol, Wurzel aus Negativem) */
export function wert(r: KRunde, w: Werte, x: number): number {
  switch (r.spiel) {
    case "laser": return w.m * x + w.b;
    case "parabel": return w.a * (x - w.d) ** 2 + w.e;
    case "welle": return w.a * Math[r.trig ?? "sin"](w.b * (x - w.c * PI)) + w.d;
    case "potenz": {
      const basis = x - w.d;
      if (w.n === 0.5) return basis < 0 ? NaN : w.a * Math.sqrt(basis) + w.e;
      if (w.n < 0 && Math.abs(basis) < 1e-9) return NaN;
      return w.a * basis ** w.n + w.e;
    }
  }
}

const tex = (n: number) => zahlText(n).replace("−", "-").replace(",", "{,}");
const plus = (n: number) => (n < 0 ? ` - ${tex(-n)}` : ` + ${tex(n)}`);
const faktor = (a: number) => (nah(a, 1) ? "" : nah(a, -1) ? "-" : `${tex(a)} \\cdot `);

/** Vielfaches von π/4 als LaTeX: \\frac{3\\pi}{4} */
function texPi(c: number): string {
  const k = Math.round(c * 4);
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  const t = g(k, 4);
  const z = k / t, n = 4 / t;
  const kopf = (z === 1 ? "" : String(z)) + "\\pi";
  return n === 1 ? kopf : `\\frac{${kopf}}{${n}}`;
}

/** Verschiebung c (in π) als Text: „π/4“, „3π/2“, „−π“ */
export const piKoeffText = (c: number) => piText(c * PI);

/** Eingabe als Vielfaches von π lesen: „π/4“, „3π/4“, „3/4π“, „−π“, „0“ (auch „pi“); null = nicht lesbar */
export function lesePi(text: string): number | null {
  const t = text.trim().replace(/\s/g, "").replace("−", "-").replace(/pi/i, "π").replace(",", ".");
  if (/^-?0(\.0+)?$/.test(t)) return 0;
  const m = /^(-?)(?:(\d+(?:\.\d+)?)(?:\/(\d+))?)?π(?:\/(\d+))?$/.exec(t);
  if (!m) return null;
  let v = m[2] ? Number(m[2]) : 1;
  if (m[3]) v /= Number(m[3]);
  if (m[4]) v /= Number(m[4]);
  if (!Number.isFinite(v)) return null;
  return m[1] ? -v : v;
}

/** Funktionsterm mit den aktuellen Werten (LaTeX ohne Dollarzeichen) */
export function termTex(r: KRunde, w: Werte): string {
  switch (r.spiel) {
    case "laser": {
      const mx = nah(w.m, 0) ? "" : nah(w.m, 1) ? "x" : nah(w.m, -1) ? "-x" : `${tex(w.m)}x`;
      if (!mx) return `f(x) = ${tex(w.b)}`;
      return `f(x) = ${mx}${nah(w.b, 0) ? "" : plus(w.b)}`;
    }
    case "parabel": {
      const klammer = nah(w.d, 0) ? "x^2" : `(x ${w.d < 0 ? "+" : "-"} ${tex(Math.abs(w.d))})^2`;
      return `f(x) = ${faktor(w.a)}${klammer}${nah(w.e, 0) ? "" : plus(w.e)}`;
    }
    case "welle": {
      const c = nah(w.c, 0) ? "x" : `x ${w.c < 0 ? "+" : "-"} ${texPi(Math.abs(w.c))}`;
      const innen = nah(w.b, 1) ? c : nah(w.c, 0) ? `${tex(w.b)}x` : `${tex(w.b)} \\cdot (${c})`;
      return `f(x) = ${faktor(w.a)}\\${r.trig ?? "sin"}(${innen})${nah(w.d, 0) ? "" : plus(w.d)}`;
    }
    case "potenz": {
      const basis = nah(w.d, 0) ? "x" : `x ${w.d < 0 ? "+" : "-"} ${tex(Math.abs(w.d))}`;
      const kern = w.n === 0.5 ? `\\sqrt{${basis}}` : `${nah(w.d, 0) ? "x" : `(${basis})`}^{${tex(w.n)}}`;
      return `f(x) = ${faktor(w.a)}${kern}${nah(w.e, 0) ? "" : plus(w.e)}`;
    }
  }
}

/** Term in zwei Teilen (Kern und Summand am Ende), damit lange Terme umbrechen können statt abgeschnitten zu werden */
export function termTeile(r: KRunde, w: Werte): [string, string] {
  const voll = termTex(r, w);
  const k = r.spiel === "welle" ? w.d : r.spiel === "laser" ? (nah(w.m, 0) ? 0 : w.b) : w.e;
  const rest = nah(k, 0) ? "" : plus(k);
  return [voll.slice(0, voll.length - rest.length), rest.trim()];
}

// ---------- Schuss ----------

export function schiesse(r: KRunde, w: Werte): Ergebnis {
  const abweichung = r.ziele.map((z) => {
    const v = wert(r, w, z.x);
    return Number.isFinite(v) ? v - z.y : null;
  });
  const treffer = abweichung.map((a) => a !== null && Math.abs(a) <= r.tol);
  const wandTreffer = r.waende.map((wd) => {
    const v = wert(r, w, wd.x);
    return Number.isFinite(v) && v >= wd.von && v <= wd.bis;
  });
  const alleZiele = treffer.every(Boolean);
  const wandFrei = !wandTreffer.some(Boolean);
  return { treffer, abweichung, wandTreffer, alleZiele, wandFrei, ok: alleZiele && wandFrei };
}

/** Einzahl, Dativ Mehrzahl („von 3 Ringen“), Akkusativ Mehrzahl („durch alle 3 Ringe“), „den Ring“ */
const ZIELWORT: Record<KurvenSpiel, [string, string, string, string]> = {
  laser: ["Stern", "Sternen", "Sterne", "den Stern"], parabel: ["Reifen", "Reifen", "Reifen", "den Reifen"],
  welle: ["Ring", "Ringen", "Ringe", "den Ring"], potenz: ["Laterne", "Laternen", "Laternen", "die Laterne"],
};
/** wer an der Wand hängen bleibt */
const PRALL: Record<KurvenSpiel, string> = { laser: "der Laser endet", parabel: "der Delfin prallt", welle: "der Surfer prallt", potenz: "die Rakete prallt" };
const ARTIKEL: Record<string, string> = { Wand: "die", Mauer: "die", Sperre: "die", Hindernis: "das" };
const WAENDE: Record<string, string> = { Wand: "den Wänden", Mauer: "den Mauern", Sperre: "den Sperren", Hindernis: "den Hindernissen" };

/** Denkanstoß ab dem dritten Fehlschuss: Verfahren passend zu den freien Reglern und zum Grund, keine Zahlen der Lösung */
function denkanstoss(r: KRunde, e: Ergebnis, spaeter = false): string {
  if (e.alleZiele && !e.wandFrei) return `Ändere die Kurve so, dass sie an ${r.waende.length > 1 ? WAENDE[r.wandName] ?? "den Wänden" : `${ARTIKEL[r.wandName] === "das" ? "dem" : "der"} ${r.wandName}`} vorbeikommt, ohne ein Ziel zu verlieren.`;
  const frei = r.params.filter((p) => !p.gesperrt).map((p) => p.key);
  const nur = (k: string) => frei.length === 1 && frei[0] === k;
  switch (r.spiel) {
    case "laser":
      if (r.waende.length) return "Denkanstoß: Alle Geraden durch den Stern passen zu ihm. Die Wände verbieten manche Steigungen. Drehe den Laser um den Stern.";
      if (nur("m")) return "Denkanstoß: Die Steigung m sagt, wie viel y je Schritt nach rechts dazukommt.";
      if (nur("b")) return "Denkanstoß: b ist die Höhe bei x = 0. Schiebe den Laser, bis die Höhe beim Stern stimmt.";
      return "Denkanstoß: Die Steigung ist der Höhenunterschied der Sterne geteilt durch ihren Abstand in x-Richtung.";
    case "parabel": {
      if (nur("a")) return "Denkanstoß: a streckt die Parabel. Ist a negativ, öffnet sie sich nach unten.";
      if (nur("e")) return "Denkanstoß: e schiebt die ganze Parabel nach oben oder unten.";
      const einsetzen = "Setze einen Reifen in f(x) = a(x − d)² + e ein. Was muss dann gelten?";
      // die Symmetrie hilft nur, wenn d frei ist und zwei Reifen wirklich gleich hoch liegen
      const paar = r.ziele.flatMap((z, i) => r.ziele.slice(i + 1).filter((q) => nah(q.y, z.y)).map((q) => [z.name, q.name]))[0];
      const d = r.params.find((p) => p.key === "d");
      if (d?.gesperrt) return `Denkanstoß: Die Symmetrieachse liegt schon fest bei x = ${zahlText(d.start)}. ${einsetzen}`;
      if (paar && !spaeter) return `Denkanstoß: Die Reifen ${paar[0]} und ${paar[1]} sind gleich hoch. Die Symmetrieachse x = d liegt genau in der Mitte zwischen ihnen.`;
      return `Denkanstoß: ${einsetzen}`;
    }
    case "welle": {
      if (nur("a")) return "Denkanstoß: Die Amplitude ist der Abstand zwischen Mittellinie und Hochpunkt.";
      if (nur("b")) return "Denkanstoß: b ist 2π geteilt durch die Periode. Wie lang ist eine ganze Welle?";
      if (nur("d")) return "Denkanstoß: Die Mittellinie liegt in der Mitte zwischen Hoch- und Tiefpunkt.";
      if (spaeter) return "Denkanstoß: Setze einen Ring in deinen Term ein. Kommt seine Höhe heraus? Ändere immer nur einen Wert.";
      const teile: string[] = [];
      if (frei.includes("d")) teile.push("Die Mittellinie d liegt zwischen Hoch- und Tiefpunkt.");
      if (frei.includes("a")) teile.push("a ist der Abstand von dort zum Hochpunkt.");
      if (frei.includes("b")) teile.push("b ist 2π geteilt durch die Periode.");
      if (frei.includes("c")) teile.push("c: Wo beginnt eine Welle? Sinus startet auf der Mittellinie nach oben, Kosinus am Hochpunkt.");
      return `Denkanstoß: ${teile.join(" ")}`;
    }
    case "potenz":
      if (frei.includes("n")) return "Denkanstoß: Hat die Kurve einen Pol oder gibt es sie nur rechts von x = d? Das verrät die Hochzahl.";
      if (nur("a")) return "Denkanstoß: a streckt die Kurve. Wechselt a das Vorzeichen, wird sie an der x-Achse gespiegelt.";
      if (nur("e")) return "Denkanstoß: e schiebt die ganze Kurve nach oben oder unten.";
      return "Denkanstoß: Setze die Koordinaten einer Laterne in die Gleichung ein. Was muss dann gelten?";
  }
}

/** Rückmeldung nach einem Fehlschuss: Denkanstoß mit den Zahlen der Aufgabe, ohne die Lösung zu nennen; `fehlschuesse` zählt in dieser Runde */
export function rueckmeldung(r: KRunde, e: Ergebnis, fehlschuesse = 1): string {
  const n = r.ziele.length;
  const [wort, wortMehr] = ZIELWORT[r.spiel];
  const getroffen = e.treffer.filter(Boolean).length;
  const teile: string[] = [];
  // erste Wand in Flugrichtung; dahinter kommt der Flug nicht an, darum zählt dort „passt durch“ statt „getroffen“
  const wand = r.waende.filter((_, k) => e.wandTreffer[k]).sort((a, b) => (r.spiel === "laser" ? Math.abs(a.x) - Math.abs(b.x) : a.x - b.x))[0];
  if (wand && getroffen > 0) {
    const durch = getroffen < n ? `${getroffen} von ${n} ${wortMehr}` : n === 1 ? ZIELWORT[r.spiel][3] : `${n === 2 ? "beide" : `alle ${n}`} ${ZIELWORT[r.spiel][2]}`;
    teile.push(`Deine ${r.spiel === "laser" ? "Gerade geht" : "Kurve passt"} durch ${durch}.`);
  } else if (n > 1) teile.push(`${getroffen} von ${n} ${wortMehr} getroffen.`);
  // Denkanstoß beim 3., 5., 7. Fehlschuss, dazwischen wieder, wo die Kurve liegt (nicht zweimal derselbe Satz hintereinander)
  if (fehlschuesse >= 3 && fehlschuesse % 2 === 1) { teile.push(denkanstoss(r, e, fehlschuesse >= 5)); return teile.join(" "); }
  // ein Ring ohne Funktionswert geht vor: nur so erfährt das Kind, warum dort nichts trifft (und der Schuss frei war)
  const ohneWert = e.abweichung.indexOf(null);
  const i = ohneWert >= 0 ? ohneWert : e.treffer.findIndex((t) => !t);
  const wer = r.spiel === "laser" ? "dein Laser" : "deine Kurve";
  if (i >= 0) {
    const z = r.ziele[i];
    const ab = e.abweichung[i];
    const ort = `${wort} ${z.name}(${xText(r, z.x)} | ${zahlText(z.y)})`;
    if (ab === null) teile.push(`Bei ${ort} gibt es keine Kurve, dort ist die Funktion nicht definiert.`);
    else {
      const knapp = Math.abs(ab) <= 3 * r.tol ? "Knapp daneben. " : "";
      teile.push(`${knapp}Bei ${ort} liegt ${wer} ${ab > 0 ? "zu hoch" : "zu tief"}.`);
    }
  }
  if (wand && i < 0) {
    const gegen = r.spiel === "laser" ? `an ${ARTIKEL[r.wandName] === "das" ? "dem" : "der"}` : `gegen ${ARTIKEL[r.wandName] ?? "die"}`;
    const satz = `${PRALL[r.spiel]} bei x\u00a0=\u00a0${xText(r, wand.x)} ${gegen} ${r.wandName}.`;
    teile.push(getroffen > 0 ? `Aber ${satz}` : satz[0].toUpperCase() + satz.slice(1));
  }
  return teile.join(" ");
}

// ---------- Einstellgitter, Lösungen ----------

export function gitter(p: ParamDef): number[] {
  if (p.gesperrt) return [p.start];
  if (p.werte) return p.werte;
  const out: number[] = [];
  const n = Math.round((p.max - p.min) / p.schritt);
  for (let i = 0; i <= n; i++) out.push(rund(p.min + i * p.schritt, 9));
  return out;
}

function unterschrift(r: KRunde, w: Werte): string {
  const f = r.fenster;
  const s: string[] = [];
  for (let i = 0; i < 31; i++) {
    const v = wert(r, w, f.x0 + 0.037 + ((f.x1 - f.x0 - 0.07) * i) / 30);
    s.push(Number.isFinite(v) ? String(rund(v, 5)) : "n");
  }
  return s.join(",");
}

/** Alle verschiedenen Kurven auf dem Einstellgitter, die jedes Ziel treffen (Wände bleiben außer Acht) */
export function loesungenAufGitter(r: KRunde): { unterschrift: string; werte: Werte }[] {
  const frei = r.params;
  const gitterWerte = frei.map(gitter);
  const gefunden = new Map<string, Werte>();
  const w: Werte = {};
  const rec = (i: number) => {
    if (i === frei.length) {
      for (const z of r.ziele) {
        const v = wert(r, w, z.x);
        if (!Number.isFinite(v) || Math.abs(v - z.y) > r.tol) return;
      }
      const u = unterschrift(r, w);
      if (!gefunden.has(u)) gefunden.set(u, { ...w });
      return;
    }
    for (const v of gitterWerte[i]) { w[frei[i].key] = v; rec(i + 1); }
  };
  rec(0);
  return [...gefunden].map(([u, werte]) => ({ unterschrift: u, werte }));
}

/** Prüft eine Runde: Lösung trifft alles und umgeht die Wände, ist auf dem Gitter, ist die einzige Kurve, Start ≠ Lösung */
export function rundeFehler(r: KRunde): string | null {
  const e = schiesse(r, r.loesung);
  if (!e.alleZiele) return "Lösung trifft nicht alle Ziele";
  if (!e.wandFrei) return "Lösung berührt eine Wand";
  for (const p of r.params) {
    const v = r.loesung[p.key];
    if (p.gesperrt) { if (!nah(v, p.start)) return `gesperrter Wert ${p.key} weicht von der Lösung ab`; continue; }
    if (!gitter(p).some((g) => nah(g, v))) return `Lösung ${p.key} liegt nicht auf dem Einstellgitter`;
  }
  const frei = r.params.filter((p) => !p.gesperrt);
  if (frei.length && frei.every((p) => nah(r.loesung[p.key], p.start))) return "Startwerte sind schon die Lösung";
  const ohne = loesungenAufGitter(r);
  const mit = ohne.filter((a) => schiesse(r, a.werte).wandFrei);
  if (r.mehrere ? mit.length < 1 || mit.length === ohne.length : mit.length !== 1) return `${mit.length} verschiedene Kurven treffen alle Ziele und umgehen die Wände`;
  if (r.waende.length && !r.wandZusatz && ohne.length < 2) return "die Wände ändern nichts an der Lösung";
  if (!r.mehrere && mit[0].unterschrift !== unterschrift(r, r.loesung)) return "die einzige Kurve ist nicht die Lösung";
  for (const z of r.ziele) {
    if (r.fenster.x0 > z.x || z.x > r.fenster.x1 || z.y < r.fenster.y0 || z.y > r.fenster.y1) return "Ziel außerhalb des Fensters";
  }
  return null;
}

// ---------- Erzeuger ----------

type Rnd = () => number;
const waehle = <T>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const ganz = (rnd: Rnd, a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const mischt = <T>(rnd: Rnd, xs: readonly T[]): T[] => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const vielfaches = (y: number, schritt: number) => nah(Math.round(y / schritt) * schritt, y);
const NAMEN = ["A", "B", "C", "D"];

function param(key: ParamDef["key"], min: number, max: number, schritt: number, start: number, gesperrt = false, extra: Partial<ParamDef> = {}): ParamDef {
  return { key, min, max, schritt, start, gesperrt, ...extra };
}

const F_GLEICH = (x0: number, x1: number, y0: number, y1: number): Fenster => ({ x0, x1, y0, y1, gleich: true, xTeil: 1, yTeil: 1 });
const F_LASER = F_GLEICH(-6, 6, -6, 6);
const F_PARABEL = F_GLEICH(-7, 7, -5, 9);
const F_POTENZ = F_GLEICH(-6, 6, -6, 6);
const F_WELLE: Fenster = { x0: -PI / 2, x1: 4 * PI, y0: -5, y1: 5, gleich: false, xTeil: PI / 2, yTeil: 1, pi: true };

/**
 * Wände so setzen, dass sie echte Bedingungen sind: Ohne Wände treffen mehrere Kurven des Gitters alle Ziele, mit den
 * Wänden nur die Lösung. Die Lösung bleibt im sichtbaren Fenster mit Abstand von der Wandkante (mindestens 0,5).
 * Wände reichen bis über den Rand (±1e4), die Zeichnung schneidet sie am Fenster ab.
 */
function waendeErzwingen(rnd: Rnd, r: KRunde, xs: number[]): boolean {
  const f = r.fenster;
  const sig = unterschrift(r, r.loesung);
  let andere = loesungenAufGitter(r).filter((a) => a.unterschrift !== sig).map((a) => a.werte);
  if (!andere.length) return false;
  for (let n = 0; n < 3 && andere.length; n++) {
    let beste: { wand: Wand; rest: Werte[] } | null = null;
    for (const x of mischt(rnd, xs)) {
      if (r.ziele.some((z) => Math.abs(z.x - x) < 0.4) || r.waende.some((w) => Math.abs(w.x - x) < 0.4)) continue;
      const v = wert(r, r.loesung, x);
      if (!Number.isFinite(v) || v < f.y0 + 1 || v > f.y1 - 1) continue;
      const T = Math.floor((v - 0.5) * 2) / 2;
      const B = Math.ceil((v + 0.5) * 2) / 2;
      const optionen: Wand[] = [];
      if (T >= f.y0 + 1) optionen.push({ x, von: -1e4, bis: T });
      if (B <= f.y1 - 1) optionen.push({ x, von: B, bis: 1e4 });
      for (const wd of optionen) {
        const rest = andere.filter((o) => { const vo = wert(r, o, x); return !(Number.isFinite(vo) && vo >= wd.von && vo <= wd.bis); });
        if (!beste || rest.length < beste.rest.length) beste = { wand: wd, rest };
      }
    }
    if (!beste || beste.rest.length === andere.length) return false;
    r.waende.push(beste.wand);
    andere = beste.rest;
  }
  return andere.length === 0;
}

/** Eine Zusatz-Wand, an der die Lösung mit Abstand vorbeikommt (die Ziele bestimmen die Kurve schon eindeutig) */
function wandZusatz(rnd: Rnd, r: KRunde, xs: number[]): boolean {
  const f = r.fenster;
  for (const x of mischt(rnd, xs)) {
    if (r.ziele.some((z) => Math.abs(z.x - x) < 0.8)) continue;
    const v = wert(r, r.loesung, x);
    if (!Number.isFinite(v) || v < f.y0 + 1 || v > f.y1 - 1) continue;
    const T = Math.floor((v - 0.5) * 2) / 2;
    const B = Math.ceil((v + 0.5) * 2) / 2;
    const optionen: Wand[] = [];
    if (T >= f.y0 + 1) optionen.push({ x, von: -1e4, bis: T });
    if (B <= f.y1 - 1) optionen.push({ x, von: B, bis: 1e4 });
    if (!optionen.length) continue;
    r.waende = [waehle(rnd, optionen)];
    r.wandZusatz = true;
    return true;
  }
  return false;
}

function leer(spiel: KurvenSpiel, stufe: Stufe, fenster: Fenster, tol: number, wandName: string): KRunde {
  return { spiel, stufe, aufgabe: "", params: [], loesung: {}, ziele: [], waende: [], wandName, fenster, tol, vorschau: stufe === 1 };
}
const mitZielen = (r: KRunde, punkte: { x: number; y: number }[]) => {
  r.ziele = punkte.map((p, i) => ({ name: NAMEN[i], x: p.x, y: rund(p.y, 4) }));
};
const imFenster = (r: KRunde, y: number, rand = 0.5) => y >= r.fenster.y0 + rand && y <= r.fenster.y1 - rand;

// --- Laser (linear) ---

function versuchLaser(stufe: Stufe, rnd: Rnd): KRunde | null {
  const r = leer("laser", stufe, F_LASER, 0.15, "Wand");
  const mStep = stufe === 3 ? 0.25 : 0.5;
  const bStep = stufe === 3 ? 0.5 : 1;
  if (stufe === 1) {
    const m0 = waehle(rnd, [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]);
    const b0 = waehle(rnd, [-3, -2, -1, 1, 2, 3]);
    const modus = rnd() < 0.5 ? "m" : "b";
    r.loesung = { m: m0, b: b0 };
    if (modus === "m") {
      const x = waehle(rnd, [-4, -2, 2, 4]);
      mitZielen(r, [{ x, y: m0 * x + b0 }]);
      r.params = [param("m", -5, 5, mStep, 0), param("b", -6, 6, bStep, b0, true)];
      r.aufgabe = `Der Laser startet bei $(0 \\mid ${tex(b0)})$. Drehe ihn mit der Steigung $m$ auf den Stern.`;
    } else {
      const x = waehle(rnd, [-4, -3, -2, 2, 3, 4]);
      mitZielen(r, [{ x, y: m0 * x + b0 }]);
      r.params = [param("m", -5, 5, mStep, m0, true), param("b", -6, 6, bStep, 0)];
      r.aufgabe = `Die Steigung ist fest. Verschiebe den Laser mit $b$ nach oben oder unten, bis er den Stern trifft.`;
    }
    if (!imFenster(r, r.ziele[0].y)) return null;
    return r;
  }
  const quart = stufe === 3;
  const m0 = quart ? waehle(rnd, [-2, -1.75, -1.5, -1.25, -0.75, -0.5, -0.25, 0.25, 0.75, 1.25, 1.75, 2]) : waehle(rnd, [-3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3]);
  const b0 = quart ? waehle(rnd, [-4, -3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]) : waehle(rnd, [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  r.loesung = { m: m0, b: b0 };
  const feinheit = quart ? 0.5 : 1;
  const kandidaten: number[] = [];
  for (let x = -5; x <= 5; x++) {
    if (quart && x === 0) continue;
    const y = m0 * x + b0;
    if (vielfaches(y, feinheit) && imFenster(r, y)) kandidaten.push(x);
  }
  const paar = mischt(rnd, kandidaten).slice(0, quart ? 1 : 2).sort((a, b) => a - b);
  if (paar.length < (quart ? 1 : 2) || (!quart && paar[1] - paar[0] < 1)) return null;
  mitZielen(r, paar.map((x) => ({ x, y: m0 * x + b0 })));
  r.params = [param("m", -5, 5, mStep, 0), param("b", -6, 6, bStep, 0)];
  if (quart) {
    if (!waendeErzwingen(rnd, r, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5])) return null;
    // Die Wände sind auf dem groben Raster gebaut; das Kind darf feiner stellen, jede passende Gerade zählt
    r.params = [param("m", -5, 5, mStep, 0), param("b", -6, 6, 0.25, 0)];
    r.mehrere = true;
    r.aufgabe = "Finde eine Gerade, die den Stern trifft und keine Wand berührt. Stelle dafür $m$ und $b$ ein.";
  } else {
    r.aufgabe = "Der Laser soll beide Sterne treffen. Berechne aus den beiden Punkten die Steigung $m$ und den y-Achsenabschnitt $b$.";
  }
  return r;
}

// --- Parabel ---

function versuchParabel(stufe: Stufe, rnd: Rnd): KRunde | null {
  const r = leer("parabel", stufe, F_PARABEL, 0.12, "Sperre");
  const ok = (y: number) => vielfaches(y, 0.5) && imFenster(r, y, 0.4);
  if (stufe === 1) {
    const a0 = waehle(rnd, [-2, -1, -0.5, 0.5, 1, 2]);
    const d0 = ganz(rnd, -3, 3);
    const e0 = ganz(rnd, -2, 4);
    r.loesung = { a: a0, d: d0, e: e0 };
    const modus = waehle(rnd, ["a", "e", "d"] as const);
    const f = (x: number) => a0 * (x - d0) ** 2 + e0;
    if (modus === "a") {
      const x = d0 + waehle(rnd, [-3, -2, -1, 1, 2, 3]);
      mitZielen(r, [{ x, y: f(x) }]);
      r.params = [param("a", -3, 3, 0.5, 1), param("d", -6, 6, 1, d0, true), param("e", -4, 8, 1, e0, true)];
      r.aufgabe = "Der Scheitel der Parabel ist fest. Stelle die Öffnung $a$ so ein, dass der Delfin durch den Reifen springt.";
    } else if (modus === "e") {
      const x = d0 + waehle(rnd, [-3, -2, -1, 0, 1, 2, 3]);
      mitZielen(r, [{ x, y: f(x) }]);
      r.params = [param("a", -3, 3, 0.5, a0, true), param("d", -6, 6, 1, d0, true), param("e", -4, 8, 1, 0)];
      r.aufgabe = "Die Parabel ist fest. Schiebe sie mit $e$ nach oben oder unten, bis der Delfin durch den Reifen springt.";
    } else {
      const k = waehle(rnd, [1, 2, 3]);
      mitZielen(r, [{ x: d0 - k, y: f(d0 - k) }, { x: d0 + k, y: f(d0 + k) }]);
      r.params = [param("a", -3, 3, 0.5, a0, true), param("d", -6, 6, 1, 0), param("e", -4, 8, 1, e0, true)];
      r.aufgabe = "Die Parabel ist fest. Schiebe sie mit $d$ nach links oder rechts, bis der Delfin durch beide Reifen springt.";
    }
    return r.ziele.every((z) => ok(z.y)) && d0 - 3 > -7 ? r : null;
  }
  const a0 = waehle(rnd, stufe === 2 ? [-2, -1.5, -1, -0.5, -0.25, 0.25, 0.5, 1, 1.5, 2] : [-2, -1.5, -1, -0.5, -0.25, 0.25, 0.5, 1, 1.5, 2, 3]);
  const d0 = ganz(rnd, -4, 4);
  const e0 = ganz(rnd, -3, 5);
  r.loesung = { a: a0, d: d0, e: e0 };
  const f = (x: number) => a0 * (x - d0) ** 2 + e0;
  const xs: number[] = [];
  for (let x = -6; x <= 6; x++) if (ok(f(x))) xs.push(x);
  const aD = param("a", -3, 3, 0.25, 1);
  const dD = param("d", -6, 6, 1, 0);
  const eD = param("e", -4, 8, 1, 0);
  if (stufe === 2) {
    const sperre = waehle(rnd, ["d", "a", "e"] as const);
    const ps = { a: aD, d: dD, e: eD };
    ps[sperre] = { ...ps[sperre], gesperrt: true, start: r.loesung[sperre] };
    r.params = [ps.a, ps.d, ps.e];
    const paar = mischt(rnd, xs).slice(0, 2).sort((p, q) => p - q);
    if (paar.length < 2) return null;
    mitZielen(r, paar.map((x) => ({ x, y: f(x) })));
    r.aufgabe = `Ein Wert der Parabel ist gesperrt. Stelle die beiden anderen so ein, dass der Delfin durch beide Reifen springt.`;
    return r;
  }
  r.params = [aD, dD, eD];
  // Zwei Reifen liegen immer gleich hoch (Symmetrie verrät d). Die dritte Bedingung ist ein dritter Reifen oder eine echte Sperre.
  const paare = xs.flatMap((x) => (x < d0 && xs.includes(2 * d0 - x) ? [[x, 2 * d0 - x]] : []));
  if (!paare.length) return null;
  const paar = waehle(rnd, paare);
  const achse = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
  if (rnd() < 0.5) {
    const rest = xs.filter((x) => !paar.includes(x) && x !== d0 && !nah(f(x), f(paar[0])));
    if (!rest.length) return null;
    mitZielen(r, [...paar, waehle(rnd, rest)].sort((p, q) => p - q).map((x) => ({ x, y: f(x) })));
    if (!wandZusatz(rnd, r, achse)) return null;
    r.aufgabe = "Der Delfin soll durch alle drei Reifen springen, ohne die Sperre zu berühren. Zwei Reifen sind gleich hoch: Was verrät dir das über $d$?";
    return r;
  }
  mitZielen(r, paar.map((x) => ({ x, y: f(x) })));
  if (!waendeErzwingen(rnd, r, achse)) return null;
  r.aufgabe = "Die zwei Reifen sind gleich hoch. Nur eine Parabel springt hindurch und kommt an den Sperren vorbei. Stelle $a$, $d$ und $e$ ein.";
  return r;
}

// --- Welle ---

const TRIG: Record<"sin" | "cos", number[]> = { sin: [0, 1, 0, -1], cos: [1, 0, -1, 0] };

/** Ablesbare Punkte: Mittellinie, Hoch- und Tiefpunkte im Abstand einer Viertelperiode */
function wellenpunkte(r: KRunde, w: Werte): { x: number; y: number }[] {
  const f = r.fenster;
  const out: { x: number; y: number }[] = [];
  const t = TRIG[r.trig ?? "sin"];
  const sx = PI / (2 * w.b);
  for (let k = -12; k <= 40; k++) {
    const x = w.c * PI + k * sx;
    if (x < f.x0 + 0.3 || x > f.x1 - 0.3) continue;
    out.push({ x, y: w.d + w.a * t[((k % 4) + 4) % 4] });
  }
  return out;
}

function versuchWelle(stufe: Stufe, rnd: Rnd, frei = 4): KRunde | null {
  const r = leer("welle", stufe, F_WELLE, 0.2, "Hindernis");
  r.trig = "sin";
  const aD = (start: number, gesperrt = false) => param("a", 0.5, 4, 0.5, start, gesperrt);
  const bD = (start: number, gesperrt = false) => param("b", 0.5, 4, 0.5, start, gesperrt);
  const cD = (start: number, gesperrt = false) => param("c", -2, 2, 0.25, start, gesperrt, { einheit: "π" });
  const dD = (start: number, gesperrt = false) => param("d", -3, 3, 1, start, gesperrt);
  if (stufe === 1) {
    const a0 = waehle(rnd, [1, 1.5, 2, 2.5, 3]);
    const b0 = waehle(rnd, [0.5, 1, 2]);
    const d0 = waehle(rnd, [-2, -1, 0, 1, 2]);
    const modus = waehle(rnd, ["a", "b", "d"] as const);
    r.loesung = { a: modus === "a" ? a0 : waehle(rnd, [1, 2]), b: modus === "b" ? b0 : 1, c: 0, d: modus === "d" ? d0 : waehle(rnd, [0, 1]) };
    const l = r.loesung;
    r.params = [aD(modus === "a" ? 1 : l.a, modus !== "a"), bD(modus === "b" ? 1 : l.b, modus !== "b"), cD(0, true), dD(modus === "d" ? 0 : l.d, modus !== "d")];
    const pts = wellenpunkte(r, l).filter((p) => imFenster(r, p.y, 0.3));
    const zwei = mischt(rnd, pts).slice(0, 2).sort((p, q) => p.x - q.x);
    if (zwei.length < 2) return null;
    mitZielen(r, zwei);
    r.aufgabe = modus === "a"
      ? "Stelle die Amplitude $a$ so ein, dass der Surfer durch die Ringe fährt."
      : modus === "b"
        ? "Stelle $b$ so ein, dass der Surfer die Ringe trifft. Je größer $b$, desto kürzer die Periode."
        : "Die Welle ist fest. Hebe oder senke die Mittellinie mit $d$, bis der Surfer durch die Ringe fährt.";
    return r;
  }
  if (stufe === 2) {
    const a0 = waehle(rnd, [1, 1.5, 2, 2.5, 3]);
    const b0 = waehle(rnd, [0.5, 1, 2]);
    const d0 = waehle(rnd, [-2, -1, 0, 1, 2]);
    r.loesung = { a: a0, b: b0, c: 0, d: d0 };
    r.params = [aD(1), bD(1), cD(0, true), dD(0)];
    const pts = wellenpunkte(r, r.loesung).filter((p) => imFenster(r, p.y, 0.3));
    const drei = mischt(rnd, pts).slice(0, 3).sort((p, q) => p.x - q.x);
    if (drei.length < 3) return null;
    mitZielen(r, drei);
    r.aufgabe = "Lies aus den Ringen die Amplitude $a$, die Mittellinie $d$ und die Periode ab. Daraus folgt $b$. Die Verschiebung $c$ ist gesperrt.";
    return r;
  }
  r.trig = rnd() < 0.5 ? "sin" : "cos";
  const a0 = waehle(rnd, [1, 1.5, 2, 2.5, 3]);
  const b0 = waehle(rnd, [0.5, 1, 2]);
  const c0 = waehle(rnd, [-1, -0.75, -0.5, -0.25, 0.25, 0.5, 0.75, 1]);
  const d0 = waehle(rnd, [-2, -1, 0, 1, 2]);
  r.loesung = { a: a0, b: b0, c: c0, d: d0 };
  // Surfstrecke: erst c und d, dann kommt a dazu, am Ende b
  r.params = [frei >= 3 ? aD(1) : aD(a0, true), frei >= 4 ? bD(1) : bD(b0, true), cD(0), dD(0)];
  const pts = wellenpunkte(r, r.loesung).filter((p) => imFenster(r, p.y, 0.3));
  const drei = mischt(rnd, pts).slice(0, 3).sort((p, q) => p.x - q.x);
  if (drei.length < 3) return null;
  mitZielen(r, drei);
  // Hindernisse nur bei Vielfachen von π/4: so sind sie an der x-Achse ablesbar
  const stellen = Array.from({ length: 17 }, (_, k) => (k - 1) * (PI / 4));
  if (!waendeErzwingen(rnd, r, stellen)) {
    if (frei >= 4) return null;
    r.waende = [];
    if (!wandZusatz(rnd, r, stellen)) return null;
  }
  const art = r.trig === "cos" ? "Es ist eine Kosinuskurve." : "Es ist eine Sinuskurve.";
  r.aufgabe = frei === 2
    ? `Surfstrecke, Teil 1: Finde $c$ und $d$, ohne ein Hindernis zu berühren. ${art}`
    : frei === 3
      ? `Surfstrecke, Teil 2: Jetzt ist auch $a$ frei. Surfe durch alle Ringe. ${art}`
      : `Surfstrecke, Finale: Alle vier Werte sind frei. Surfe durch alle Ringe. ${art}`;
  return r;
}

// --- Potenzfunktionen (Parameter-Schütze) ---

const N_LISTE = [-2, -1, 0.5, 2, 3];

function versuchPotenz(stufe: Stufe, rnd: Rnd): KRunde | null {
  const r = leer("potenz", stufe, F_POTENZ, 0.12, "Mauer");
  const n0 = stufe === 1 ? waehle(rnd, [2, 3, -1, 0.5]) : waehle(rnd, N_LISTE);
  const nD = (gesperrt: boolean) => param("n", -2, 3, 1, gesperrt ? n0 : 2, gesperrt, { werte: [-2, -1, 0.5, 2, 3] });
  const aD = (start: number, gesperrt = false) => param("a", -4, 4, 0.5, start, gesperrt);
  const dD = (start: number, gesperrt = false) => param("d", -5, 5, 1, start, gesperrt);
  const eD = (start: number, gesperrt = false) => param("e", -5, 5, 1, start, gesperrt);
  const a0 = waehle(rnd, [-3, -2, -1, -0.5, 0.5, 1, 2, 3]);
  const punkte = (w: Werte, bereich: number[]) => {
    const out: { x: number; y: number }[] = [];
    for (const x of bereich) {
      const y = wert(r, { ...w, n: n0 }, x);
      if (Number.isFinite(y) && vielfaches(y, 0.25) && imFenster(r, y, 0.4)) out.push({ x, y });
    }
    return out;
  };
  const xs = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
  if (stufe === 1) {
    const modus = rnd() < 0.5 ? "a" : "e";
    if (modus === "a") {
      r.loesung = { n: n0, a: a0, d: 0, e: 0 };
      r.params = [nD(true), aD(1), dD(0, true), eD(0, true)];
      r.aufgabe = "Die Hochzahl ist fest. Strecke oder spiegle die Kurve mit $a$, bis sie durch die Laterne geht.";
    } else {
      r.loesung = { n: n0, a: a0, d: 0, e: ganz(rnd, -3, 3) };
      r.params = [nD(true), aD(a0, true), dD(0, true), eD(0)];
      r.aufgabe = "Hochzahl und Streckung sind fest. Schiebe die Kurve mit $e$ nach oben oder unten, bis sie durch die Laterne geht.";
    }
    const p = punkte(r.loesung, xs.filter((x) => x !== 0));
    if (!p.length) return null;
    mitZielen(r, [waehle(rnd, p)]);
    return r;
  }
  const d0 = ganz(rnd, -3, 3);
  const e0 = ganz(rnd, -3, 3);
  if (stufe === 2) {
    const sperre = rnd() < 0.5 ? "d" : "e";
    const ds = sperre === "d" ? (d0 === 0 ? 2 : d0) : d0;
    const es = sperre === "e" ? (e0 === 0 ? -2 : e0) : e0;
    r.loesung = { n: n0, a: a0, d: ds, e: es };
    r.params = [nD(true), aD(1), dD(sperre === "d" ? ds : 0, sperre === "d"), eD(sperre === "e" ? es : 0, sperre === "e")];
    const p = punkte(r.loesung, xs);
    const zwei = mischt(rnd, p).slice(0, 2).sort((u, v) => u.x - v.x);
    if (zwei.length < 2) return null;
    mitZielen(r, zwei);
    r.aufgabe = `Die Hochzahl ist $n = ${tex(n0)}$ und ein Wert ist gesperrt. Stelle die beiden anderen so ein, dass die Kurve durch beide Laternen geht.`;
    return r;
  }
  const ds = d0 === 0 ? -2 : d0;
  r.loesung = { n: n0, a: a0, d: ds, e: e0 };
  r.params = [nD(false), aD(1), dD(ds, true), eD(0)];
  const p = punkte(r.loesung, xs);
  const zwei = mischt(rnd, p).slice(0, 2).sort((u, v) => u.x - v.x);
  if (zwei.length < 2) return null;
  mitZielen(r, zwei);
  if (!waendeErzwingen(rnd, r, xs)) return null;
  r.aufgabe = "Welche Kurvenform führt durch beide Laternen, ohne eine Mauer zu berühren? Die Hochzahl $n$ ist unbekannt, $d$ ist gesperrt.";
  return r;
}

const VERSUCH: Record<KurvenSpiel, (s: Stufe, rnd: Rnd, frei?: number) => KRunde | null> = {
  laser: versuchLaser, parabel: versuchParabel, welle: versuchWelle, potenz: versuchPotenz,
};

/** Eine Runde erzeugen: lösbar, eindeutig, ohne entartete Fälle (sonst wird neu gewürfelt) */
export function bauen(spiel: KurvenSpiel, stufe: Stufe, rnd: Rnd, frei?: number): KRunde {
  for (let i = 0; i < 900; i++) {
    const r = VERSUCH[spiel](stufe, rnd, frei);
    if (r && !rundeFehler(r)) return r;
  }
  throw new Error(`Kurvenflug ${spiel} Stufe ${stufe}: keine gültige Runde gefunden`);
}

/** so viele verschiedene freie Regler gibt es in Stufe 1 */
const ARTEN: Record<KurvenSpiel, number> = { laser: 2, parabel: 3, welle: 3, potenz: 2 };

/**
 * Runden einer Stufe, ohne dass sich Ziele wiederholen. Stufe 1: Jeder Regler kommt an die Reihe, und die Live-Vorschau
 * gibt es nur in der ersten Runde (danach erst überlegen, dann feuern).
 */
export function baueRunden(spiel: KurvenSpiel, stufe: Stufe, anzahl: number, rnd: Rnd): KRunde[] {
  const out: KRunde[] = [];
  const gesehen = new Set<string>();
  const arten = new Set<string>();
  for (let i = 0; i < anzahl * 40 && out.length < anzahl; i++) {
    const r = bauen(spiel, stufe, rnd, spiel === "welle" && stufe === 3 ? Math.min(4, out.length + 2) : undefined);
    const key = JSON.stringify([r.ziele, r.params.map((p) => p.key + (p.gesperrt ? "!" : ""))]);
    if (gesehen.has(key)) continue;
    if (stufe === 1) {
      const art = r.params.filter((p) => !p.gesperrt).map((p) => p.key).join();
      if (arten.size < ARTEN[spiel] && arten.has(art)) continue;
      arten.add(art);
      r.vorschau = out.length === 0;
    }
    gesehen.add(key);
    out.push(r);
  }
  return out;
}

export interface StufenAngabe { runden: number; fehler: number }
/** Runden und erlaubte Fehlschüsse je Stufe */
export const STUFEN: Record<KurvenSpiel, Record<Stufe, StufenAngabe>> = {
  laser: { 1: { runden: 4, fehler: 6 }, 2: { runden: 4, fehler: 5 }, 3: { runden: 3, fehler: 5 } },
  parabel: { 1: { runden: 4, fehler: 6 }, 2: { runden: 4, fehler: 5 }, 3: { runden: 3, fehler: 5 } },
  welle: { 1: { runden: 4, fehler: 6 }, 2: { runden: 4, fehler: 5 }, 3: { runden: 3, fehler: 5 } },
  potenz: { 1: { runden: 4, fehler: 6 }, 2: { runden: 4, fehler: 5 }, 3: { runden: 3, fehler: 5 } },
};

export const KURVEN_TITEL: Record<KurvenSpiel, string> = {
  laser: "Laser-Rätsel", parabel: "Parabel-Treffer", welle: "Wellenreiter", potenz: "Parameter-Schütze",
};

// ---------- Bonus: Funktionswert vorhersagen ----------

export interface Bonus {
  x: number;
  /** Raster, auf dem das Kind die Höhe wählt */
  schritt: number;
}

/** Eine Stelle, an der das Kind vor dem Start vorhersagt, wo seine Kurve vorbeikommt: abseits von Zielen und Wänden */
export function bonusStelle(r: KRunde, rnd: Rnd): Bonus | null {
  const f = r.fenster;
  const schritt = r.spiel === "potenz" || r.mehrere ? 0.25 : 0.5;
  const xs = f.pi ? Array.from({ length: 16 }, (_, k) => (k - 1) * (PI / 4)) : Array.from({ length: Math.floor(f.x1 - f.x0) - 1 }, (_, i) => f.x0 + 1 + i);
  const abstand = f.pi ? 0.7 : 0.9;
  const passt = xs.filter((x) => {
    // bei x = 0 stünde der y-Achsenabschnitt schon im Term
    if (!f.pi && nah(x, 0)) return false;
    if (r.ziele.some((z) => Math.abs(z.x - x) < abstand) || r.waende.some((w) => Math.abs(w.x - x) < abstand)) return false;
    const v = wert(r, r.loesung, x);
    return Number.isFinite(v) && imFenster(r, v, 0.5) && vielfaches(v, schritt === 0.25 && r.spiel === "potenz" ? 0.25 : 0.5);
  });
  return passt.length ? { x: waehle(rnd, passt), schritt } : null;
}

/** Stimmt die Vorhersage mit der eigenen Kurve? */
export function bonusTrifft(r: KRunde, w: Werte, b: Bonus, y: number): boolean {
  const v = wert(r, w, b.x);
  return Number.isFinite(v) && Math.abs(v - y) <= r.tol;
}

// ---------- Beschriftungen ohne Überdeckung ----------

/** Rechteck in Bildpunkten, x und y sind die linke obere Ecke */
export interface Kasten { x: number; y: number; w: number; h: number }

const schnitt = (a: Kasten, b: Kasten) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Ersten Platz wählen, der nichts verdeckt und im Rahmen bleibt; sonst den mit der kleinsten Überdeckung */
export function besterPlatz(plaetze: Kasten[], belegt: Kasten[], rahmen: Kasten): number {
  let beste = 0;
  let wenig = Infinity;
  plaetze.forEach((k, i) => {
    const draussen = k.w * k.h - schnitt(k, rahmen);
    const s = belegt.reduce((n, b) => n + schnitt(k, b), 3 * draussen);
    if (s < wenig - 0.5) { wenig = s; beste = i; }
  });
  return beste;
}

/** Plätze für die Beschriftung eines Ziels bei (cx, cy) mit Radius `r`: nah zuerst, dann weiter weg */
export function zielPlaetze(cx: number, cy: number, r: number, w: number, h: number): Kasten[] {
  const out: Kasten[] = [];
  for (const ab of [0, h, 2 * h, 3 * h]) {
    const rechts = cx + r * 0.7 + 3, links = cx - r * 0.7 - 3 - w, mitte = cx - w / 2;
    const oben = cy - r - 2 - h - ab, unten = cy + r + 2 + ab;
    out.push(
      { x: rechts, y: oben, w, h }, { x: links, y: oben, w, h }, { x: rechts, y: unten, w, h }, { x: links, y: unten, w, h },
      { x: mitte, y: oben, w, h }, { x: mitte, y: unten, w, h },
      { x: cx + r + 5 + ab, y: cy - h / 2, w, h }, { x: cx - r - 5 - ab - w, y: cy - h / 2, w, h },
    );
  }
  return out;
}
