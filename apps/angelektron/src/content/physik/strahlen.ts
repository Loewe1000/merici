// Strahlengang (Format „strahlengang“): Geometrie der Lichtwege, Aufgabenbau und Prüfung der Lücke (gap: "strahlengang").
// Reine Zahlenfunktionen ohne Oberfläche (Node-testbar). Koordinaten in Kästchen, Ursprung links unten, y nach oben; Winkel in Grad gegen den
// Uhrzeigersinn von der x-Achse nach rechts.
// Aufgaben: ebener Spiegel (Reflexionsgesetz, Einfallslot), Brechung an einer Grenzfläche (Snellius, Totalreflexion), Schatten (Kern- und
// Halbschatten), Lochkamera, Bildkonstruktion an Sammel- und Zerstreuungslinse mit den Hauptstrahlen.
// Geprüft wird über Winkel und Treffpunkt mit Toleranz. Die Rückmeldung unterscheidet Anfangspunkt, Knick (Lage), Richtung und typische Fehler.
import type { GapInput, GapVerdict, Punkt2, StrahlFehler, StrahlGap, StrahlSzene, StrahlZiel } from "../types";
import { deZahl } from "./skalaGeo";

type StrahlInput = Extract<GapInput, { kind: "strahlengang" }>;

// ---------------------------------------------------------------------------
// Grundlagen

export const TOL_WINKEL = 6;
export const TOL_PUNKT = 0.75;
/** kürzeste Strecke, die als gezeichnet gilt (Kästchen) */
export const MIN_STRECKE = 0.3;

const rad = (g: number) => (g * Math.PI) / 180;
const grad = (r: number) => (r * 180) / Math.PI;
export const richtung = (dx: number, dy: number): number => (grad(Math.atan2(dy, dx)) + 360) % 360;
export const winkelDiff = (a: number, b: number): number => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const dist = (a: Punkt2, b: Punkt2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rund = (v: number) => Number(v.toFixed(3));
const rp = (p: Punkt2): Punkt2 => [rund(p[0]), rund(p[1])];
const einheit = (v: Punkt2): Punkt2 => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const sub = (a: Punkt2, b: Punkt2): Punkt2 => [a[0] - b[0], a[1] - b[1]];
const add = (a: Punkt2, v: Punkt2, s = 1): Punkt2 => [a[0] + v[0] * s, a[1] + v[1] * s];
const dot = (a: Punkt2, b: Punkt2) => a[0] * b[0] + a[1] * b[1];

/** liegt der Winkel a im Bereich [von, bis] (gegen den Uhrzeigersinn, darf über 360° laufen)? */
export const imBereich = (a: number, [von, bis]: readonly [number, number]): boolean => { const w = (bis - von + 720) % 360; return ((a - von + 720) % 360) <= w; };
/** Winkelbereich um eine Richtung */
export const faecher = (mitte: number, tol: number): [number, number] => [mitte - tol, mitte + tol];

/** Abstand eines Punktes von der Geraden durch p mit Richtung d */
const abstandGerade = (pt: Punkt2, p: Punkt2, d: Punkt2): number => { const u = einheit(d), v = sub(pt, p); return Math.abs(v[0] * u[1] - v[1] * u[0]); };

/** Austrittspunkt eines Strahls aus dem Brett (Rand um 0,5 Kästchen eingerückt) */
export function bisRand(p: Punkt2, d: Punkt2, breite: number, hoehe: number, rand = 0.6): Punkt2 {
  const u = einheit(d);
  let s = Infinity;
  if (u[0] > 1e-9) s = Math.min(s, (breite - rand - p[0]) / u[0]);
  if (u[0] < -1e-9) s = Math.min(s, (rand - p[0]) / u[0]);
  if (u[1] > 1e-9) s = Math.min(s, (hoehe - rand - p[1]) / u[1]);
  if (u[1] < -1e-9) s = Math.min(s, (rand - p[1]) / u[1]);
  return rp(add(p, u, Math.max(s, 0.5)));
}

/** Reflexion: Richtung d an einer Fläche mit Normale n (Einheitsvektor) */
export function spiegele(d: Punkt2, n: Punkt2): Punkt2 {
  const u = einheit(d), k = 2 * dot(u, n);
  return [u[0] - k * n[0], u[1] - k * n[1]];
}

/**
 * Brechung: Richtung d trifft eine Fläche mit Normale n (Einheitsvektor, zeigt zur Seite des einfallenden Strahls) beim Übergang von Index n1 nach n2.
 * Gibt die Richtung des gebrochenen Strahls oder null bei Totalreflexion.
 */
export function brich(d: Punkt2, n: Punkt2, n1: number, n2: number): Punkt2 | null {
  const u = einheit(d);
  const c1 = -dot(n, u);
  const eta = n1 / n2;
  const k = 1 - eta * eta * (1 - c1 * c1);
  if (k < 0) return null;
  const f = eta * c1 - Math.sqrt(k);
  return einheit([eta * u[0] + f * n[0], eta * u[1] + f * n[1]]);
}

/** Grenzwinkel der Totalreflexion in Grad beim Übergang von n1 nach n2 (nur n1 > n2) */
export const grenzwinkel = (n1: number, n2: number): number | null => (n1 > n2 ? grad(Math.asin(n2 / n1)) : null);
/** Brechungswinkel in Grad (zum Lot gemessen) bei Einfallswinkel alpha; null = Totalreflexion */
export function brechungswinkel(n1: number, n2: number, alpha: number): number | null {
  const s = (n1 / n2) * Math.sin(rad(alpha));
  return s > 1 ? null : grad(Math.asin(s));
}

/** Abbildungsgleichung: Bildweite b zu Gegenstandsweite g und Brennweite f (f < 0 = Zerstreuungslinse); b < 0 = virtuelles Bild auf der Gegenstandsseite */
export const bildweite = (g: number, f: number): number => (g * f) / (g - f);
/** Abbildungsmaßstab B/G (negativ = umgekehrtes Bild) */
export const massstab = (g: number, f: number): number => -bildweite(g, f) / g;

// ---------------------------------------------------------------------------
// Prüfung

const wort = (z: StrahlZiel) => (z.gerade ? "Die Gerade" : "Der Lichtweg");

function typischerFehler(gap: StrahlGap, i: number, a: number): GapVerdict | null {
  for (const f of gap.fehler ?? []) {
    if (f.ziel !== undefined && f.ziel !== i) continue;
    if (imBereich(a, f.winkel)) return { status: f.remark ? "remark" : "error", message: f.message, code: "strahl.typisch", tag: f.tag ?? "typischer Fehler" };
  }
  return null;
}

/** Vergleich eines gezeichneten Weges mit dem Ziel; null = in Ordnung */
function pruefeWeg(gap: StrahlGap, i: number, ist: readonly Punkt2[]): GapVerdict | null {
  const z = gap.ziele[i]!;
  const n = z.pfad.length;
  const tolW = gap.tolWinkel ?? TOL_WINKEL, tolP = gap.tolPunkt ?? TOL_PUNKT;
  const nm = z.name;
  if (ist.length === 0) return { status: "remark", message: `Es fehlt noch: ${nm}. Tippe ${n === 2 ? "zwei Punkte" : `${n} Punkte`}, der erste ist der Anfang.`, code: "strahl.fehlt", tag: "Lichtweg fehlt" };
  if (ist.length < n) return { status: "remark", message: `${nm} ist noch nicht fertig. Tippe noch ${n - ist.length === 1 ? "einen weiteren Punkt" : `${n - ist.length} weitere Punkte`}.`, code: "strahl.unfertig", tag: "Punkt fehlt" };
  const ende = ist[n - 1]!, vor = ist[n - 2]!;
  if (dist(vor, ende) < MIN_STRECKE) return { status: "remark", message: `Bei ${nm} liegen die letzten zwei Punkte zu nah beieinander. Tippe den Endpunkt weiter weg.`, code: "strahl.kurz", tag: "zu kurz" };
  const soll = sub(z.pfad[n - 1]!, z.pfad[n - 2]!);
  const d = sub(ende, vor);
  if (z.gerade) {
    const a = richtung(d[0], d[1]), s = richtung(soll[0], soll[1]);
    const da = Math.min(winkelDiff(a, s), winkelDiff(a, s + 180));
    if (abstandGerade(z.pfad[0]!, ist[0]!, d) > tolP) return { status: "error", message: `${wort(z)} ${nm} geht nicht durch den richtigen Punkt. Sie beginnt am Punkt, wo der Strahl auf die Fläche trifft.`, code: "strahl.punkt", tag: "Lage" };
    if (da > tolW) {
      return typischerFehler(gap, i, a) ?? { status: "error", message: `${wort(z)} ${nm} hat noch nicht die richtige Richtung.${gap.regel ? ` ${gap.regel}` : ""}`, code: "strahl.richtung", tag: "Richtung" };
    }
    return null;
  }
  for (let v = 0; v < n - 1; v++) {
    if (dist(ist[v]!, z.pfad[v]!) <= tolP) continue;
    const wo = v === 0 ? "beginnt an der falschen Stelle. Er startet am markierten Anfangspunkt" : v === n - 2 ? "knickt an der falschen Stelle ab. Der Knick liegt dort, wo der Strahl auf die Fläche, die Linse oder die Öffnung trifft" : `hat bei Punkt ${v + 1} die falsche Lage`;
    return { status: "error", message: `${wort(z)} ${nm} ${wo}.`, code: v === 0 ? "strahl.anfang" : "strahl.knick", tag: v === 0 ? "Anfangspunkt" : "Knick" };
  }
  const a = richtung(d[0], d[1]), s = richtung(soll[0], soll[1]);
  let ok: boolean;
  if (z.treffer) ok = dot(sub(z.treffer, vor), d) > 0 && abstandGerade(z.treffer, vor, d) <= tolP;
  else ok = winkelDiff(a, s) <= tolW;
  if (ok) return null;
  const typ = typischerFehler(gap, i, a);
  if (typ) return typ;
  if (winkelDiff(a, s) >= 150) return { status: "error", message: `${wort(z)} ${nm} zeigt in die Gegenrichtung.`, code: "strahl.gegen", tag: "Gegenrichtung" };
  const links = d[0] * soll[1] - d[1] * soll[0] > 0;
  return { status: "error", message: `Die Richtung von ${nm} stimmt noch nicht. Der Strahl muss etwas mehr ${links ? "nach links (gegen den Uhrzeigersinn)" : "nach rechts (mit dem Uhrzeigersinn)"} gedreht werden.${gap.regel ? ` ${gap.regel}` : ""}`, code: "strahl.richtung", tag: "Richtung" };
}

export function checkStrahlGap(gap: StrahlGap, input: StrahlInput): GapVerdict {
  const wege = gap.ziele.map((_, i) => input.wege[i] ?? []);
  const punkte = (gap.punkte ?? []).map((_, j) => input.punkte[j] ?? null);
  if (wege.every((w) => w.length === 0) && punkte.every((p) => !p)) return { status: "empty" };
  // Fehlendes und Unfertiges zuerst (kostet keinen Versuch), dann falsche Wege
  const verdicts = gap.ziele.map((_, i) => pruefeWeg(gap, i, wege[i]!));
  const offen = verdicts.find((v) => v && v.status === "remark");
  if (offen) return offen;
  for (let j = 0; j < punkte.length; j++) {
    if (!punkte[j]) return { status: "remark", message: `Es fehlt noch der Punkt ${gap.punkte![j]!.name}. Tippe dorthin, wo er liegt.`, code: "strahl.punkt-fehlt", tag: "Punkt fehlt" };
  }
  const falsch = verdicts.find((v) => v);
  if (falsch) return falsch;
  const tolP = gap.tolPunkt ?? TOL_PUNKT;
  for (let j = 0; j < punkte.length; j++) {
    const soll = gap.punkte![j]!;
    if (dist(punkte[j]!, [soll.x, soll.y]) > tolP + 0.25) {
      return { status: "error", message: `Der Punkt ${soll.name} liegt an einer anderen Stelle. Er liegt dort, wo sich die Strahlen (oder ihre Verlängerungen) schneiden.`, code: "strahl.bildpunkt", tag: "Bildpunkt" };
    }
  }
  return { status: "ok" };
}

export const strahlLeer = (gap: StrahlGap): StrahlInput => ({ kind: "strahlengang", wege: gap.ziele.map(() => []), punkte: (gap.punkte ?? []).map(() => null) });
export function strahlSolution(gap: StrahlGap): StrahlInput {
  return { kind: "strahlengang", wege: gap.ziele.map((z) => z.pfad.map(rp)), punkte: (gap.punkte ?? []).map((p) => [p.x, p.y] as Punkt2) };
}

// ---------------------------------------------------------------------------
// Aufgabenbau

export interface StrahlAufgabe { szene: StrahlSzene; draw: StrahlGap }

const fehlerSpiegel = (d: Punkt2, n: Punkt2, r: Punkt2, tol: number): StrahlFehler[] => {
  const w = (v: Punkt2) => richtung(v[0], v[1]);
  const t = tol + 2;
  const tang: Punkt2 = [-n[1], n[0]];
  return [
    { winkel: faecher(w(d), t), message: "Dein Strahl geht geradeaus weiter. Am Spiegel wird das Licht zurückgeworfen, es bleibt auf der Seite, von der es gekommen ist.", tag: "geradeaus" },
    { winkel: faecher(w([-d[0], -d[1]]), t), message: "Dein Strahl läuft denselben Weg zurück. Das passiert nur, wenn das Licht genau senkrecht auf den Spiegel trifft.", tag: "zurück" },
    { winkel: faecher(w(spiegele(r, tang)), t), message: "Dein Strahl liegt auf derselben Seite des Lotes wie der einfallende Strahl. Einfallender und reflektierter Strahl liegen auf verschiedenen Seiten des Lotes.", tag: "falsche Seite" },
  ];
};

/**
 * Ebener Spiegel: Licht von S trifft in M auf den Spiegel (Neigung spiegelWinkel gegen die Waagerechte, Standard 0). Einfallswinkel alpha zum Lot.
 * lot "zeichnen": das Kind zeichnet zuerst das Einfallslot; "zeigen": das Lot ist gezeichnet. bild: zusätzlich das Spiegelbild S′ antippen.
 * Gesucht: der reflektierte Strahl ab M.
 */
export function spiegelAufgabe(o: { alpha: number; spiegelWinkel?: number; lot: "zeichnen" | "zeigen"; bild?: boolean; seite?: "links" | "rechts" }): StrahlAufgabe {
  const breite = 14, hoehe = 10, phi = o.spiegelWinkel ?? 0;
  const M: Punkt2 = [7, 5];
  const t: Punkt2 = [Math.cos(rad(phi)), Math.sin(rad(phi))];
  const n: Punkt2 = [-t[1], t[0]]; // Normale, zeigt auf die spiegelnde Seite
  const s = o.seite === "rechts" ? -1 : 1;
  // einfallender Strahl kommt von der Seite s (links) schräg von oben: Winkel alpha zum Lot
  const ca = Math.cos(rad(o.alpha)), sa = Math.sin(rad(o.alpha));
  const d = einheit([-ca * n[0] + s * sa * t[0], -ca * n[1] + s * sa * t[1]]);
  const S: Punkt2 = rp(add(M, d, -4.5));
  const r = spiegele(d, n);
  const E = bisRand(M, r, breite, hoehe, 1);
  const lotEnde = rp(add(M, n, 4.2));
  const spiegelA = rp(add(M, t, -5.5)), spiegelB = rp(add(M, t, 5.5));
  const Sbild: Punkt2 = rp(add(S, n, -2 * dot(sub(S, M), n)));
  const ziele: StrahlZiel[] = [];
  const fehler: StrahlFehler[] = fehlerSpiegel(d, n, r, TOL_WINKEL).map((f) => ({ ...f, ziel: o.lot === "zeichnen" ? 1 : 0 }));
  if (o.lot === "zeichnen") ziele.push({ name: "Einfallslot", pfad: [M, lotEnde], gerade: true });
  ziele.push({ name: "reflektierter Strahl", pfad: [M, E] });
  const szene: StrahlSzene = {
    breite, hoehe, snap: 0.5,
    linien: [{ von: spiegelA, bis: spiegelB, art: "spiegel", name: "Spiegel" }, ...(o.lot === "zeigen" ? [{ von: rp(add(M, n, -1.5)), bis: lotEnde, art: "lot" as const }] : [])],
    strahlen: [{ pfad: [S, M] }],
    punkte: [{ x: S[0], y: S[1], name: "S", art: "lampe" }, { x: M[0], y: M[1], name: "M", art: "punkt" }],
    anker: [M],
  };
  const draw: StrahlGap = {
    gap: "strahlengang", ziele, fehler,
    ...(o.bild ? { punkte: [{ name: "S′", x: Sbild[0], y: Sbild[1] }] } : {}),
    regel: "Einfallswinkel und Ausfallswinkel sind gleich groß, beide werden zum Lot gemessen.",
    loesung: { strahlen: [{ pfad: [M, E], farbe: 2 }, ...(o.bild ? [{ pfad: [M, Sbild], gestrichelt: true, farbe: "grau" as const, ohnePfeil: true }] : [])] },
  };
  return { szene, draw };
}

/**
 * Brechung an einer waagerechten Grenzfläche (y = 5): oben Medium 1 (Index n1), unten Medium 2 (n2); Einfallswinkel alpha zum Lot.
 * Gesucht: der weitere Weg ab dem Auftreffpunkt (gebrochen, oder bei Totalreflexion reflektiert).
 */
export function brechungAufgabe(o: { n1: number; n2: number; alpha: number; name1: string; name2: string }): StrahlAufgabe & { totalreflexion: boolean; beta: number | null; grenz: number | null } {
  const breite = 14, hoehe = 10;
  const P: Punkt2 = [7, 5], n: Punkt2 = [0, 1];
  const d: Punkt2 = [Math.sin(rad(o.alpha)), -Math.cos(rad(o.alpha))];
  const S = rp(add(P, d, -4.5));
  const r = brich(d, n, o.n1, o.n2);
  const tir = r === null;
  const soll = tir ? spiegele(d, n) : r!;
  const E = bisRand(P, soll, breite, hoehe, 1);
  const beta = brechungswinkel(o.n1, o.n2, o.alpha);
  const w = (v: Punkt2) => richtung(v[0], v[1]);
  const t = TOL_WINKEL + 2;
  const fehler: StrahlFehler[] = [
    { winkel: faecher(w(d), t), message: tir ? "Dein Strahl geht ungebrochen weiter. Hier kann das Licht das Medium nicht verlassen." : "Dein Strahl geht ungebrochen weiter. An der Grenzfläche ändert das Licht seine Richtung, es wird gebrochen.", tag: "ungebrochen" },
  ];
  if (!tir) {
    fehler.push({ winkel: faecher(w(spiegele(d, n)), t), message: "Dein Strahl bleibt im ersten Medium. So sähe eine Reflexion aus. Hier geht das Licht in das zweite Medium weiter und wird dabei gebrochen.", tag: "reflektiert" });
    fehler.push({ winkel: faecher(w([-d[0], d[1]]), t), message: "Dein Strahl geht auf der Seite des Lotes weiter, auf der auch der einfallende Strahl liegt. Der gebrochene Strahl liegt auf der anderen Seite des Lotes.", tag: "falsche Seite" });
    const zumLot = o.n2 > o.n1;
    // Winkel zum Lot im zweiten Medium: Richtung 270 + b (b = Winkel zum Lot, rechts vom Lot)
    const b = beta!;
    if (zumLot) fehler.push({ winkel: [270 + o.alpha + 2, 360], message: "Dein Strahl wird vom Lot weg gebrochen. Beim Übergang in ein Medium mit größerem Brechungsindex wird der Strahl zum Lot hin gebrochen: Der Brechungswinkel ist kleiner als der Einfallswinkel.", tag: "vom Lot weg" });
    else fehler.push({ winkel: [270, 270 + o.alpha - 2], message: "Dein Strahl wird zum Lot hin gebrochen. Beim Übergang in ein Medium mit kleinerem Brechungsindex wird der Strahl vom Lot weg gebrochen: Der Brechungswinkel ist größer als der Einfallswinkel.", tag: "zum Lot hin" });
    void b;
  } else {
    fehler.push({ winkel: [181, 359], message: `Hier gibt es keinen gebrochenen Strahl. Der Einfallswinkel ist größer als der Grenzwinkel (${deZahl(Math.round(grenzwinkel(o.n1, o.n2)!))}°), das Licht wird an der Grenzfläche vollständig zurückgeworfen (Totalreflexion). Es bleibt im ersten Medium.`, tag: "Totalreflexion" });
    fehler.push({ winkel: faecher(w([-d[0], -d[1]]), t), message: "Dein Strahl läuft denselben Weg zurück. Einfallender und reflektierter Strahl liegen auf verschiedenen Seiten des Lotes.", tag: "falsche Seite" });
  }
  const zumLotText = o.n2 > o.n1 ? `Das zweite Medium hat den größeren Brechungsindex: Der Strahl wird zum Lot hin gebrochen, der Brechungswinkel ist kleiner als der Einfallswinkel.` : `Das zweite Medium hat den kleineren Brechungsindex: Der Strahl wird vom Lot weg gebrochen, der Brechungswinkel ist größer als der Einfallswinkel.`;
  const szene: StrahlSzene = {
    breite, hoehe, snap: 0.5,
    medien: [{ x0: 0, y0: 5, x1: breite, y1: hoehe, name: o.name1, farbe: o.n1 > o.n2 ? 1 : undefined }, { x0: 0, y0: 0, x1: breite, y1: 5, name: o.name2, farbe: o.n2 > o.n1 ? 1 : undefined }],
    linien: [{ von: [0, 5], bis: [breite, 5], art: "grenze" }, { von: [7, 0.8], bis: [7, 9.2], art: "lot" }],
    strahlen: [{ pfad: [S, P] }],
    punkte: [{ x: S[0], y: S[1], name: "S", art: "lampe" }, { x: P[0], y: P[1], name: "P", art: "punkt" }],
    anker: [P],
    texte: [{ x: 0.3, y: hoehe - 0.7, text: `n₁ = ${deZahl(o.n1)}` }, { x: 0.3, y: 0.5, text: `n₂ = ${deZahl(o.n2)}` }],
  };
  const draw: StrahlGap = {
    gap: "strahlengang", ziele: [{ name: tir ? "reflektierter Strahl" : "gebrochener Strahl", pfad: [P, E] }], fehler,
    regel: tir ? "Bei Totalreflexion gilt das Reflexionsgesetz: Einfallswinkel gleich Ausfallswinkel." : zumLotText,
    loesung: { strahlen: [{ pfad: [P, E], farbe: 2 }] },
  };
  return { szene, draw, totalreflexion: tir, beta, grenz: grenzwinkel(o.n1, o.n2) };
}

/**
 * Schatten: Lichtquelle bei x = 1,5 (punkt, oder ausgedehnt als senkrechte Strecke mit den Enden y0 ± hl), Gegenstand (senkrechte Strecke bei x = 6 von
 * yUnten bis yOben), Schirm bei x = 14. Gesucht: Randstrahlen (Quelle, Gegenstandskante, Schirm).
 * Punktquelle: 2 Strahlen (Schattenraum). Ausgedehnte Quelle: 4 Strahlen (Kernschatten und Halbschatten).
 */
export function schattenAufgabe(o: { quelle: "punkt" | "ausgedehnt"; yLampe?: number; hl?: number; yUnten?: number; yOben?: number }): StrahlAufgabe & { kern: [number, number]; halb: [number, number] | null } {
  const breite = 16, hoehe = 10, xL = 1.5, xG = 6, xS = 14;
  const y0 = o.yLampe ?? 5, hl = o.hl ?? 1, yU = o.yUnten ?? 4, yO = o.yOben ?? 6;
  const Lo: Punkt2 = [xL, o.quelle === "punkt" ? y0 : y0 + hl], Lu: Punkt2 = [xL, o.quelle === "punkt" ? y0 : y0 - hl];
  const Go: Punkt2 = [xG, yO], Gu: Punkt2 = [xG, yU];
  const treffer = (L: Punkt2, G: Punkt2): Punkt2 => rp([xS, L[1] + ((G[1] - L[1]) * (xS - L[0])) / (G[0] - L[0])]);
  const weg = (name: string, L: Punkt2, G: Punkt2): StrahlZiel => { const T = treffer(L, G); return { name, pfad: [L, G, T], treffer: T }; };
  const ziele: StrahlZiel[] = o.quelle === "punkt"
    ? [weg("Randstrahl oben", Lo, Go), weg("Randstrahl unten", Lo, Gu)]
    : [weg("Kernschatten oben", Lo, Go), weg("Kernschatten unten", Lu, Gu), weg("Halbschatten oben", Lu, Go), weg("Halbschatten unten", Lo, Gu)];
  const yTreffer = ziele.map((z) => z.treffer![1]);
  const kern: [number, number] = o.quelle === "punkt" ? [Math.min(yTreffer[0]!, yTreffer[1]!), Math.max(yTreffer[0]!, yTreffer[1]!)] : [Math.min(yTreffer[0]!, yTreffer[1]!), Math.max(yTreffer[0]!, yTreffer[1]!)];
  const halb: [number, number] | null = o.quelle === "punkt" ? null : [Math.min(yTreffer[2]!, yTreffer[3]!), Math.max(yTreffer[2]!, yTreffer[3]!)];
  const szene: StrahlSzene = {
    breite, hoehe, snap: 0.5,
    linien: [
      { von: [xS, 0.4], bis: [xS, hoehe - 0.4], art: "schirm", name: "Schirm" },
      { von: Gu, bis: Go, art: "koerper", name: "Gegenstand" },
      ...(o.quelle === "ausgedehnt" ? [{ von: Lu, bis: Lo, art: "koerper" as const }] : []),
    ],
    punkte: o.quelle === "punkt" ? [{ x: Lo[0], y: Lo[1], name: "L", art: "lampe" }] : [{ x: Lo[0], y: Lo[1], name: "L₁", art: "punkt" }, { x: Lu[0], y: Lu[1], name: "L₂", art: "punkt" }],
    anker: [Lo, Lu, Go, Gu],
  };
  const draw: StrahlGap = {
    gap: "strahlengang", ziele, tolPunkt: 0.7,
    regel: "Licht breitet sich geradlinig aus. Ein Randstrahl geht von der Lichtquelle am Rand des Gegenstands vorbei bis zum Schirm.",
    loesung: { strahlen: ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const })) },
  };
  return { szene, draw, kern, halb };
}

/**
 * Lochkamera: Gegenstand (Pfeil) bei x = 2 von y = 3 bis 3 + h, Loch bei (7, 5), Schirm bei x = 7 + b. Gesucht: je ein Strahl von der Spitze und
 * vom Fußpunkt durch das Loch bis zum Schirm.
 */
export function lochkameraAufgabe(o: { h: number; b: number }): StrahlAufgabe & { bildhoehe: number } {
  const breite = 16, hoehe = 10, xG = 2, xH = 7, H: Punkt2 = [xH, 5], xS = xH + o.b;
  const T: Punkt2 = [xG, 3 + o.h], F: Punkt2 = [xG, 3];
  const treffer = (A: Punkt2): Punkt2 => rp([xS, H[1] + ((H[1] - A[1]) * o.b) / (xH - A[0])]);
  const tT = treffer(T), tF = treffer(F);
  const ziele: StrahlZiel[] = [{ name: "Strahl von der Spitze", pfad: [T, H, tT], treffer: tT }, { name: "Strahl vom Fußpunkt", pfad: [F, H, tF], treffer: tF }];
  const szene: StrahlSzene = {
    breite, hoehe, snap: 0.5,
    linien: [
      { von: [xH, 0.3], bis: [xH, 4.75], art: "blende" }, { von: [xH, 5.25], bis: [xH, hoehe - 0.3], art: "blende" },
      { von: [xS, 0.4], bis: [xS, hoehe - 0.4], art: "schirm", name: "Schirm" },
    ],
    pfeile: [{ x: xG, y0: 3, h: o.h, name: "G" }],
    punkte: [{ x: H[0], y: H[1], name: "Loch", art: "loch" }],
    anker: [T, F, H],
  };
  const draw: StrahlGap = {
    gap: "strahlengang", ziele, tolPunkt: 0.7,
    regel: "Durch das Loch gehen die Strahlen geradlinig weiter. Der Strahl von oben trifft unten auf den Schirm.",
    loesung: { strahlen: ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const })), pfeile: [{ x: xS, y0: tF[1], h: tT[1] - tF[1], name: "B", gestrichelt: true, farbe: 2 }] },
  };
  return { szene, draw, bildhoehe: Math.abs(tT[1] - tF[1]) };
}

export type Hauptstrahl = "parallel" | "mitte" | "brenn";
const HAUPT_NAME: Record<Hauptstrahl, string> = { parallel: "Parallelstrahl", mitte: "Mittelpunktstrahl", brenn: "Brennpunktstrahl" };

/** Wege der Hauptstrahlen für eine Linse bei x = 9, Achse y = 5 */
export function hauptstrahlen(o: { art: "sammel" | "zerstreu"; g: number; f: number; h: number }, breite = 18, hoehe = 10): Record<Hauptstrahl, Punkt2[]> {
  const xL = 9, y0 = 5, f = Math.abs(o.f);
  const T: Punkt2 = [xL - o.g, y0 + o.h], C: Punkt2 = [xL, y0];
  const sammel = o.art === "sammel";
  const P1: Punkt2 = [xL, y0 + o.h];
  const d1: Punkt2 = sammel ? [f, -o.h] : [f, o.h]; // Parallelstrahl nach der Linse
  const y3 = sammel ? y0 - (o.h * f) / (o.g - f) : y0 + (o.h * f) / (f + o.g);
  const P3: Punkt2 = [xL, y3];
  return {
    parallel: [rp(T), rp(P1), bisRand(P1, d1, breite, hoehe)],
    mitte: [rp(T), rp(C), bisRand(C, sub(C, T), breite, hoehe)],
    brenn: [rp(T), rp(P3), bisRand(P3, [1, 0], breite, hoehe)],
  };
}

/**
 * Bildkonstruktion an einer Linse (bei x = 9, Achse y = 5): Gegenstand der Höhe h im Abstand g, Brennweite f (Kästchen, Betrag).
 * strahlen = welche Hauptstrahlen das Kind zeichnet; bildpunkt: zusätzlich die Spitze des Bildes antippen.
 */
export function linsenAufgabe(o: { art: "sammel" | "zerstreu"; g: number; f: number; h: number; strahlen: Hauptstrahl[]; bildpunkt?: boolean }): StrahlAufgabe & { b: number; bildhoehe: number; virtuell: boolean } {
  const breite = 18, hoehe = 10, xL = 9, y0 = 5, f = Math.abs(o.f);
  const fs = o.art === "sammel" ? f : -f;
  const b = bildweite(o.g, fs);
  const bildY = y0 + massstab(o.g, fs) * o.h;
  const I: Punkt2 = rp([xL + b, bildY]);
  const wege = hauptstrahlen(o, breite, hoehe);
  const T: Punkt2 = [xL - o.g, y0 + o.h];
  const ziele: StrahlZiel[] = o.strahlen.map((s) => ({ name: HAUPT_NAME[s], pfad: wege[s] }));
  const w = (v: Punkt2) => richtung(v[0], v[1]);
  const t = TOL_WINKEL + 2;
  const fehler: StrahlFehler[] = [];
  o.strahlen.forEach((s, i) => {
    const pfad = wege[s];
    const letzte = sub(pfad[2]!, pfad[1]!);
    if (s === "parallel") {
      fehler.push({ ziel: i, winkel: faecher(0, t), message: "Der Parallelstrahl bleibt bei dir parallel zur Achse. An der Linse wird er gebrochen: bei der Sammellinse läuft er danach durch den Brennpunkt, bei der Zerstreuungslinse scheint er vom Brennpunkt auf der Gegenstandsseite zu kommen.", tag: "nicht gebrochen" });
      if (o.art === "sammel") fehler.push({ ziel: i, winkel: faecher(w([letzte[0], -letzte[1]]), t), message: "Dein Strahl läuft durch den Brennpunkt auf der falschen Seite. Der Parallelstrahl geht hinter der Sammellinse durch den Brennpunkt F′, der auf der anderen Seite der Linse liegt.", tag: "falscher Brennpunkt" });
    }
    if (s === "brenn") fehler.push({ ziel: i, winkel: faecher(w(sub(pfad[1]!, pfad[0]!)), t), message: "Der Strahl knickt bei dir an der Linse nicht ab. Der Brennpunktstrahl geht hinter der Linse parallel zur Achse weiter.", tag: "nicht parallel" });
    void letzte;
  });
  const szene: StrahlSzene = {
    breite, hoehe, snap: 0.5,
    linien: [{ von: [0.3, y0], bis: [breite - 0.3, y0], art: "achse" }],
    linse: { x: xL, y0, hoehe: 8, art: o.art },
    pfeile: [{ x: xL - o.g, y0, h: o.h, name: "G" }],
    punkte: [{ x: xL - f, y: y0, name: "F", art: "brennpunkt" }, { x: xL + f, y: y0, name: "F′", art: "brennpunkt" }, { x: xL, y: y0, art: "mitte" }],
    anker: [T, [xL, y0], [xL - f, y0], [xL + f, y0]],
  };
  const virtuell = b < 0;
  const draw: StrahlGap = {
    gap: "strahlengang", ziele, fehler, tolPunkt: 0.8,
    ...(o.bildpunkt ? { punkte: [{ name: "Bildpunkt B", x: I[0], y: I[1] }] } : {}),
    regel: "Parallelstrahl: parallel zur Achse hin, nach der Linse durch den Brennpunkt (Zerstreuungslinse: als käme er vom Brennpunkt). Mittelpunktstrahl: geht ungebrochen durch die Linsenmitte. Brennpunktstrahl: geht durch den Brennpunkt hin, danach parallel zur Achse.",
    loesung: {
      strahlen: virtuell || o.art === "zerstreu"
        ? o.strahlen.map((s) => ({ pfad: [wege[s][1]!, I] as Punkt2[], gestrichelt: true, farbe: "grau" as const, ohnePfeil: true }))
        : [],
      pfeile: [{ x: I[0], y0, h: rund(I[1] - y0), name: "B", gestrichelt: true, farbe: 2 }],
    },
  };
  return { szene, draw, b: rund(b), bildhoehe: rund(Math.abs(I[1] - y0)), virtuell };
}

// ---------------------------------------------------------------------------
// Text

const pkt = (p: Punkt2) => `(${deZahl(rund(p[0]))}|${deZahl(rund(p[1]))})`;
export function strahlTextTeile(szene: StrahlSzene, draw: StrahlGap | undefined, mark: (a: string) => string): string[] {
  const t: string[] = [];
  for (const l of szene.linien ?? []) t.push(`${l.name ?? l.art} von ${pkt(l.von)} bis ${pkt(l.bis)}`);
  for (const m of szene.medien ?? []) if (m.name) t.push(`Medium ${m.name}`);
  if (szene.linse) t.push(`${szene.linse.art === "sammel" ? "Sammellinse" : "Zerstreuungslinse"} bei x = ${deZahl(szene.linse.x)}, Achse bei y = ${deZahl(szene.linse.y0)}`);
  for (const p of szene.pfeile ?? []) t.push(`Pfeil ${p.name ?? ""} bei x = ${deZahl(p.x)}, Höhe ${deZahl(p.h)}`);
  for (const p of szene.punkte ?? []) if (p.name) t.push(`Punkt ${p.name} bei ${pkt([p.x, p.y])}`);
  for (const s of szene.strahlen ?? []) t.push(`Strahl ${s.pfad.map(pkt).join(" nach ")}`);
  for (const x of szene.texte ?? []) t.push(x.text);
  if (draw) {
    for (const z of draw.ziele) t.push(`${z.gerade ? "Gerade" : "Lichtweg"} ${z.name} (Punkte antippen): ${mark(z.pfad.map(pkt).join(" nach "))}`);
    for (const p of draw.punkte ?? []) t.push(`Punkt ${p.name} antippen: ${mark(pkt([p.x, p.y]))}`);
  }
  return t;
}
