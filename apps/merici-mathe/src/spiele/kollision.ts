// Kollisionskurs (Q Kapitel 5): Zwei Drohnen fliegen auf Geraden im Raum. Schnittpunkt der Bahnen ist nicht Treffpunkt der
// Drohnen: sie müssen zur selben Zeit am selben Ort sein. Drohne 1 ist die Ausreißerin mit dem Paket, Drohne 2 fängt sie.
// Reine Logik ohne React (Oberfläche: ui/Kollisionskurs.tsx).
//
// Drohne 1:  P1(τ) = A + τ·u.   Drohne 2:  P2(τ) = B + max(0, τ − d)·w   (d = Startverzögerung in Sekunden).
//
//   Stufe 1  Kreuzungspunkt S bekannt: Flugzeiten t und s ausrechnen, „Treffen oder verpassen?“, dann neuen Startpunkt
//            berechnen (einmal für den Fang in S, einmal für eine neue Fangzeit).
//   Stufe 2  nichts bekannt: t, s und beide Höhen ausrechnen, dann „Treffen, nur Kreuzen oder gar nicht?“, dann
//            neuen Startpunkt oder neue Steigung berechnen.
//   Stufe 3  abfangen: Richtung, Richtung mit Startverzögerung oder Startpunkt mit Startverzögerung (Reihenfolge gemischt).

export type KStufe = 1 | 2 | 3;
export type Rnd = () => number;
export type Vec = [number, number, number];
/** was in der Runde los ist */
export type Art = "treffen" | "verpasst" | "nie" | "richtung" | "start" | "spaeter";
export type Urteil = "treffen" | "verpasst" | "nie";
export type Schritt = "urteil" | "fix";

export interface KRunde {
  stufe: KStufe;
  art: Art;
  A: Vec;
  u: Vec;
  /** Start von Drohne 2 vor der Änderung (bei „start“: ein falscher Start) */
  B: Vec;
  /** Richtung von Drohne 2 vor der Änderung (bei „richtung“ und „spaeter“: gesucht) */
  v: Vec;
  /** Startverzögerung von Drohne 2 in Sekunden */
  d: number;
  /** Kreuzungspunkt bzw. Treffpunkt (bei „nie“: Punkt über der Kreuzung in der Draufsicht, auf Bahn 1) */
  S: Vec;
  /** Zeit von Drohne 1 bei S */
  t1: number;
  /** Zeit (Flugzeit) von Drohne 2 bei S */
  t2: number;
  /** Zeit (Uhr von Drohne 1), zu der nach der Änderung gefangen wird */
  T: number;
  /** richtige Werte der Änderung: Steigung a, Richtung oder Startpunkt */
  soll: number[];
}

export interface Bahn { B: Vec; w: Vec; d: number }

export const KOLLISION_STUFEN: Record<KStufe, { runden: number; fehler: number }> = {
  1: { runden: 3, fehler: 3 },
  2: { runden: 3, fehler: 3 },
  3: { runden: 3, fehler: 3 },
};

/** Beinahe-Zusammenstoß: Abstand unter diesem Wert (Längeneinheiten) */
export const NAH = 2.5;
const NULL = 1e-7;

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (k: number, a: Vec): Vec => [k * a[0], k * a[1], k * a[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const betrag = (a: Vec) => Math.sqrt(dot(a, a));
export const abstand = (a: Vec, b: Vec) => betrag(sub(a, b));

export const ort1 = (r: Pick<KRunde, "A" | "u">, tau: number): Vec => add(r.A, mul(tau, r.u));
export const ort2 = (b: Bahn, tau: number): Vec => add(b.B, mul(Math.max(0, tau - b.d), b.w));

/** Drohne 2 ohne Änderung. Bei „richtung“/„spaeter“ ist die Richtung unbekannt (null). */
export function bahnVorher(r: KRunde): Bahn | null {
  return r.art === "richtung" || r.art === "spaeter" ? null : { B: r.B, w: r.v, d: r.d };
}

/** ändert die Runde den Startpunkt von Drohne 2? */
export const aendertStart = (r: Pick<KRunde, "art">): boolean => r.art === "verpasst" || r.art === "start";

/** Drohne 2 mit den Werten aus dem Änderungs-Schritt */
export function bahnMit(r: KRunde, werte: number[]): Bahn {
  if (aendertStart(r)) return { B: [werte[0], werte[1], werte[2]], w: r.v, d: r.d };
  if (r.art === "nie") return { B: r.B, w: [r.v[0], r.v[1], werte[0]], d: r.d };
  return { B: r.B, w: [werte[0], werte[1], werte[2]], d: r.d };
}

export interface Befund {
  /** erste Zeit, zu der beide am selben Ort sind (sonst null) */
  treff: number | null;
  /** kleinster Abstand bis zum Flugende und die Zeit dazu */
  min: number;
  tMin: number;
}

export function befund(r: Pick<KRunde, "A" | "u">, b: Bahn, bis: number): Befund {
  let min = Infinity, tMin = 0;
  let treff: number | null = null;
  // zwei Abschnitte: Drohne 2 wartet (τ < d), Drohne 2 fliegt
  const teile: [number, number, Vec][] = b.d > 0 ? [[0, Math.min(b.d, bis), [0, 0, 0]], [Math.min(b.d, bis), bis, b.w]] : [[0, bis, b.w]];
  for (const [von, ende, w] of teile) {
    const e = sub(ort1(r, von), ort2(b, von));
    const g = sub(r.u, w);
    const gg = dot(g, g);
    const x = gg < NULL ? 0 : Math.max(0, Math.min(ende - von, -dot(e, g) / gg));
    const a = betrag(add(e, mul(x, g)));
    if (a < min) { min = a; tMin = von + x; }
    if (a < 1e-6 && treff === null) treff = von + x;
  }
  return { treff, min, tMin };
}

/** wann soll gefangen werden */
export const sollZeit = (r: KRunde): number => r.T;
/** dort wird nach der Änderung gefangen */
export const fangOrt = (r: KRunde): Vec => ort1(r, r.T);

/** Dauer des Flugs in Sekunden (Spielzeit) */
export function flugEnde(r: KRunde, b: Bahn | null): number {
  const basis = Math.max(r.t1, r.t2 + r.d) + 1.5;
  if (!b) return basis;
  const t = befund(r, b, basis).treff;
  return t === null ? basis : t + 1.5;
}

export const schritte = (r: KRunde): Schritt[] => (r.stufe === 3 ? ["fix"] : r.art === "treffen" ? ["urteil"] : ["urteil", "fix"]);

export function urteilSoll(r: KRunde): Urteil {
  return r.art === "treffen" || r.art === "nie" ? r.art : "verpasst";
}

export interface Pruefung { ok: boolean; text: string }

/** die Zahlen aus dem Urteil: Zeiten t und s, in Stufe 2 auch die Höhen x₃ beider Drohnen dort */
export interface Angaben { t: number | null; s: number | null; h1?: number | null; h2?: number | null }

/** Höhe von Drohne 2 zu ihrer Zeit t2 (über dem Punkt, in dem sich die Bahnen in der Draufsicht kreuzen) */
export const hoehe2 = (r: KRunde): number => r.B[2] + r.t2 * r.v[2];

/** Stufe 1: beide Flugzeiten und die Wahl. Stufe 2: Zeiten, Höhen und die Wahl. Ohne Rechnung geht nichts weiter. */
export function pruefeUrteil(r: KRunde, wahl: Urteil, a: Angaben): Pruefung {
  if (r.stufe === 1) {
    if (a.t !== r.t1) return { ok: false, text: "Die Zeit t von Drohne 1 stimmt noch nicht. Setze eine Koordinate von Drohne 1 gleich der von S und löse nach t." };
    if (a.s !== r.t2) return { ok: false, text: "t stimmt. Die Zeit s von Drohne 2 noch nicht. Setze eine Koordinate von Drohne 2 gleich der von S." };
    if (wahl !== urteilSoll(r)) return { ok: false, text: r.t1 === r.t2 ? "Deine Zeiten stimmen. Beide sind zur selben Zeit in S. Was bedeutet das?" : "Deine Zeiten stimmen. Sind die Drohnen zur selben Zeit in S?" };
    return { ok: true, text: r.t1 === r.t2 ? `Gefangen! Beide sind nach ${r.t1} s in S.` : `Richtig, sie verpassen sich: Drohne 1 nach ${r.t1} s in S, Drohne 2 nach ${r.t2} s.` };
  }
  if (a.t !== r.t1 || a.s !== r.t2) return { ok: false, text: "t und s stimmen noch nicht. Setze x₁ und x₂ beider Drohnen gleich und löse das System." };
  if (a.h1 !== r.S[2]) return { ok: false, text: "t und s stimmen. Die Höhe von Drohne 1 noch nicht. Setze dein t in die dritte Zeile ein." };
  if (a.h2 !== hoehe2(r)) return { ok: false, text: "Die Höhe von Drohne 2 stimmt noch nicht. Setze dein s in die dritte Zeile ein." };
  const soll = urteilSoll(r);
  if (wahl !== soll) return { ok: false, text: "Deine Zahlen stimmen, das Urteil noch nicht. Vergleiche zuerst die Höhen, dann die Zeiten." };
  return {
    ok: true,
    text: soll === "treffen" ? `Gefangen! Nach ${r.t1} s sind beide am selben Ort.`
      : soll === "nie" ? "Richtig, die Bahnen haben keinen gemeinsamen Punkt. Die Höhen sind verschieden."
      : `Richtig, die Bahnen kreuzen sich, aber Drohne 1 ist nach ${r.t1} s dort und Drohne 2 nach ${r.t2} s.`,
  };
}

export function pruefeFix(r: KRunde, werte: number[]): Pruefung & { befund: Befund; bahn: Bahn } {
  const bahn = bahnMit(r, werte);
  const b = befund(r, bahn, flugEnde(r, null));
  const ziel = sollZeit(r);
  const ok = b.treff !== null && Math.abs(b.treff - ziel) < 1e-6;
  let text: string;
  if (ok) text = `Gefangen! Bei t = ${zahlT(ziel)} s sind beide Drohnen im Punkt ${vecText(fangOrt(r))}.`;
  else {
    const nah = b.treff !== null ? "Sie treffen sich, aber nicht zur verlangten Zeit." : b.min < NAH ? `Nur beinahe! Kleinster Abstand ${zahlT(Math.round(b.min * 10) / 10)}.` : `Weit vorbei. Kleinster Abstand ${zahlT(Math.round(b.min * 10) / 10)}.`;
    const flug = r.T - r.d;
    const tipp = r.art === "nie" ? "Zur Zeit t stimmen x₁ und x₂ schon. Wie steil muss Drohne 2 steigen, damit auch x₃ passt?"
      : aendertStart(r) ? `Wo ist Drohne 1 nach ${r.T} s? Von dort ${flug === 1 ? "1 Schritt" : `${flug} Schritte`} mit der Richtung von Drohne 2 zurück.`
      : r.art === "spaeter" ? `Drohne 2 fliegt nur ${flug} s lang. Wo muss sie dann sein?`
      : `Wo ist Drohne 1 nach ${r.T} s? Drohne 2 muss in derselben Zeit dorthin.`;
    text = `${nah} ${tipp}`;
  }
  return { ok, text, befund: b, bahn };
}

/** Auflösung, wenn kein Fehler mehr erlaubt ist */
export function aufloesung(r: KRunde, schritt: Schritt): string {
  if (schritt === "urteil") {
    const zeiten = `t = ${r.t1} und s = ${r.t2}`;
    const zahlen = r.stufe === 1 ? zeiten : `${zeiten}, die Höhen ${zahlT(r.S[2])} und ${zahlT(hoehe2(r))}`;
    const urteil = r.art === "nie" ? "Die Bahnen treffen sich nie." : r.art === "treffen" ? "Sie treffen sich." : "Sie verpassen sich.";
    return `Richtig wäre: ${zahlen}. ${urteil}`;
  }
  if (r.art === "nie") return `Richtig wäre a = ${zahlT(r.soll[0])}.`;
  if (aendertStart(r)) return `Richtig wäre der Start ${vecText(r.soll as Vec)}.`;
  return `Richtig wäre die Richtung ${vecText(r.soll as Vec)}.`;
}

export const vecText = (a: Vec): string => `(${a.map(zahlT).join(" | ")})`;
export function zahlT(n: number): string {
  const s = String(Math.round(n * 100) / 100);
  return (n < 0 ? "−" : "") + s.replace("-", "").replace(".", ",");
}

// --- Punkte -----------------------------------------------------------------

/** Punkte für einen gelösten Schritt: im ersten Versuch 100, ab dem zweiten solchen Schritt am Stück mehr; sonst 40.
 *  serie = Schritte im ersten Versuch in Folge, diesen mitgezählt */
export const schrittPunkte = (ersterVersuch: boolean, serie: number): number => (ersterVersuch ? 100 + 50 * Math.max(0, Math.min(serie - 1, 2)) : 40);

/** Flucht der Ausreißerin ins Funkloch: 0 = am Start, 1 = entwischt (ein Fehler mehr als erlaubt) */
export const flucht = (fehler: number, erlaubt: number): number => Math.min(1, fehler / (erlaubt + 1));

// --- Erzeugen ---------------------------------------------------------------

const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
function mischen<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const richtung = (rnd: Rnd): Vec => [ganz(rnd, -2, 2), ganz(rnd, -2, 2), ganz(rnd, -1, 1)];
/** Luftraum: x1 und x2 von 0 bis 11, Höhe 0 bis 8 */
const imRaum = (p: Vec) => p[0] >= 0 && p[0] <= 11 && p[1] >= 0 && p[1] <= 11 && p[2] >= 0 && p[2] <= 8;

/** neueZeit: bei „verpasst“ wird nicht in S gefangen, sondern zu einer anderen Zeit */
function versuch(stufe: KStufe, art: Art, rnd: Rnd, neueZeit: boolean): KRunde | null {
  const u = richtung(rnd);
  const v = richtung(rnd);
  // beide bewegen sich spürbar, und in der Draufsicht sind die Bahnen nicht parallel
  if (u[0] * v[1] - u[1] * v[0] === 0) return null;
  const S: Vec = [ganz(rnd, 3, 9), ganz(rnd, 3, 9), ganz(rnd, 2, 6)];
  const t1 = ganz(rnd, 2, 4);
  let t2 = t1, d = 0, T = t1;
  if (art === "verpasst") {
    t2 = ganz(rnd, 1, 5);
    if (Math.abs(t2 - t1) < 1 || Math.abs(t2 - t1) > 3) return null;
    if (neueZeit) {
      T = ganz(rnd, 2, 5);
      if (T === t1 || T === t2) return null;
    }
  }
  if (art === "spaeter" || (art === "start" && stufe === 3)) { d = ganz(rnd, 1, 2); t2 = t1 - d; if (t2 < 1) return null; }
  const A = sub(S, mul(t1, u));
  let B = sub(S, mul(t2, v));
  let soll: number[] = [];
  if (art === "verpasst") soll = sub(add(A, mul(T, u)), mul(T, v));
  if (art === "nie") {
    const hoch = ganz(rnd, -1, 2);
    if (hoch === v[2]) return null;
    B = [B[0], B[1], S[2] - t2 * hoch];
    soll = [hoch];
    // in der Draufsicht passt alles, nur die Höhe nicht; der Abstand bei t muss gut sichtbar sein
    if (Math.abs(t2 * (hoch - v[2])) < 2) return null;
  }
  if (art === "richtung" || art === "spaeter") { soll = [...v]; }
  if (art === "start") {
    soll = [...B];
    // gezeigter falscher Start
    const falsch: Vec = [B[0] + ganz(rnd, -3, 3), B[1] + ganz(rnd, -3, 3), B[2] + ganz(rnd, 0, 2)];
    if (abstand(falsch, B) < 2.5) return null;
    B = falsch;
  }
  const r: KRunde = { stufe, art, A, u, B, v, d, S, t1, t2, T, soll };
  const ende = flugEnde(r, null);
  // alle Flugbahnen, die gezeigt werden können: vor und nach der Änderung
  const vorher = bahnVorher(r);
  const bahnen: Bahn[] = [...(vorher ? [vorher] : []), ...(art === "treffen" ? [] : [bahnMit(r, soll)])];
  for (const tau of [0, ende]) {
    if (!imRaum(ort1(r, tau))) return null;
    for (const b of bahnen) if (!imRaum(ort2(b, tau))) return null;
  }
  // Starts liegen deutlich auseinander
  for (const b of bahnen) if (abstand(A, b.B) < 3) return null;
  if (art === "verpasst" && abstand(B, soll as Vec) < 1.5) return null;
  if (art === "treffen" || art === "nie" || art === "verpasst") {
    const bf = befund(r, { B: r.B, w: r.v, d }, ende);
    if (art === "treffen" && (bf.treff === null || Math.abs(bf.treff - t1) > 1e-6)) return null;
    if (art !== "treffen" && (bf.treff !== null || bf.min < 0.8)) return null;
  }
  // die Änderung löst die Aufgabe wirklich
  if (art !== "treffen" && !pruefeFix(r, soll).ok) return null;
  return r;
}

export function kollisionsRunde(stufe: KStufe, art: Art, rnd: Rnd, neueZeit = false): KRunde {
  for (let i = 0; i < 20000; i++) {
    const r = versuch(stufe, art, rnd, neueZeit);
    if (r) return r;
  }
  throw new Error("Kollisions-Runde nicht erzeugt");
}

/** die drei Runden einer Stufe */
export function kollisionsSpiel(stufe: KStufe, rnd: Rnd): KRunde[] {
  if (stufe === 1) {
    // erst der Fang in S, später einer zu neuer Zeit; der direkte Treffer irgendwo dazwischen
    const plan: [Art, boolean][] = [["verpasst", false], ["verpasst", true]];
    plan.splice(ganz(rnd, 0, 2), 0, ["treffen", false]);
    return plan.map(([a, neu]) => kollisionsRunde(stufe, a, rnd, neu));
  }
  const arten: Art[] = mischen<Art>(rnd, stufe === 2 ? ["treffen", "verpasst", "nie"] : ["richtung", "start", "spaeter"]);
  return arten.map((a) => kollisionsRunde(stufe, a, rnd, a === "verpasst"));
}
