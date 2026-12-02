// Kraftpfeile (Format „kraftpfeile“): Prüfung der Lücke (gap: "kraftpfeile"), Lösung und Szenen für die schiefe Ebene.
// Zeichnen: Vektorvergleich mit Toleranz in Winkel und Länge (pfeile.ts). Wählen: Wechselwirkungspaar bzw. Kräftegleichgewicht
// (zwei Pfeile antippen); die Rückmeldung unterscheidet „selber Körper“, „verschiedene Körper“ und „nicht gleich lang“.
import type { GapInput, GapVerdict, KraftGap, KraftSzene, PfeilZiel } from "../types";
import { loesungPfeil, pruefePfeile, TOL_KRAFT, vektorMath } from "./pfeile";

type KraftInput = Extract<GapInput, { kind: "kraftpfeile" }>;

export function kraftLeer(gap: KraftGap): KraftInput {
  return { kind: "kraftpfeile", pfeile: (gap.ziele ?? []).map(() => null), wahl: [] };
}

export function kraftSolution(gap: KraftGap): KraftInput {
  return { kind: "kraftpfeile", pfeile: (gap.ziele ?? []).map(loesungPfeil), wahl: [...(gap.waehlen?.richtig ?? [])] };
}

const summeNull = (a: { dx: number; dy: number }, b: { dx: number; dy: number }) => Math.hypot(a.dx + b.dx, a.dy + b.dy) < 0.3;

export function checkKraftGap(gap: KraftGap, input: KraftInput): GapVerdict {
  if (gap.modus === "waehlen" && gap.waehlen) return pruefeWahl(gap, input.wahl);
  return pruefePfeile(gap.ziele ?? [], input.pfeile, {
    tolWinkel: gap.tolWinkel ?? TOL_KRAFT.tolWinkel,
    tolLaenge: gap.tolLaenge ?? TOL_KRAFT.tolLaenge,
    tolAngriff: gap.tolAngriff ?? TOL_KRAFT.tolAngriff,
    art: "kraft",
    masstab: gap.masstab,
    fehler: gap.fehler,
  });
}

function pruefeWahl(gap: KraftGap, wahl: readonly number[]): GapVerdict {
  const w = gap.waehlen!;
  const sel = [...new Set(wahl)].sort((a, b) => a - b);
  if (!sel.length) return { status: "empty" };
  if (sel.length < 2) return { status: "remark", message: "Wähle noch einen zweiten Pfeil.", code: "paar.unfertig", tag: "ein Pfeil fehlt" };
  const richtig = [...w.richtig].sort((a, b) => a - b);
  if (sel.length === richtig.length && sel.every((v, i) => v === richtig[i])) return { status: "ok" };
  const a = w.pfeile[sel[0]!], b = w.pfeile[sel[1]!];
  if (!a || !b) return { status: "error", code: "paar.falsch", tag: "falsches Paar" };
  const na = vektorMath(a.name), nb = vektorMath(b.name);
  const gleichKoerper = a.koerper === b.koerper;
  const hebenAuf = summeNull(a, b);
  if (w.art === "wechselwirkung") {
    if (gleichKoerper) {
      return {
        status: "error",
        message: hebenAuf
          ? `${na} und ${nb} greifen am selben Körper an und heben sich auf. Das ist ein Kräftegleichgewicht, aber keine Wechselwirkung. Die Gegenkraft wirkt auf den anderen Körper.`
          : `${na} und ${nb} greifen am selben Körper an. Zu einer Wechselwirkung gehören zwei Körper: Die Gegenkraft wirkt auf den anderen Körper.`,
        code: "paar.selber-koerper", tag: "selber Körper",
      };
    }
    if (!hebenAuf) return { status: "error", message: `${na} und ${nb} sind kein Paar: Kraft und Gegenkraft sind gleich groß und entgegengesetzt gerichtet.`, code: "paar.nicht-gleich", tag: "nicht gleich und entgegengesetzt" };
    return { status: "error", message: `${na} und ${nb} passen nicht zusammen: Die Gegenkraft wirkt zwischen denselben zwei Körpern, nur in die andere Richtung.`, code: "paar.falsch", tag: "falsches Paar" };
  }
  if (!gleichKoerper) {
    return { status: "error", message: `${na} und ${nb} greifen an verschiedenen Körpern an. Im Kräftegleichgewicht wirken die Kräfte am selben Körper.`, code: "paar.verschiedene-koerper", tag: "verschiedene Körper" };
  }
  if (!hebenAuf) return { status: "error", message: `${na} und ${nb} heben sich nicht auf. Im Gleichgewicht sind die Kräfte gleich groß und entgegengesetzt gerichtet.`, code: "paar.nicht-gleich", tag: "nicht gleich und entgegengesetzt" };
  return { status: "error", message: `${na} und ${nb} sind nicht das gesuchte Paar.`, code: "paar.falsch", tag: "falsches Paar" };
}

// ---------------------------------------------------------------------------
// Geometrie der Szene (Anzeige und Aufgaben)

const rad = (grad: number) => (grad * Math.PI) / 180;

/** Eckpunkte der schiefen Ebene (Dreieck): Fuß links unten, Spitze rechts oben */
export function ebenePunkte(e: NonNullable<KraftSzene["ebene"]>): [number, number][] {
  const a = rad(e.winkel);
  const bx = e.x + e.laenge * Math.cos(a), by = e.y + e.laenge * Math.sin(a);
  return [[e.x, e.y], [bx, e.y], [bx, by]];
}

/** Eckpunkte eines Körpers (Kasten, ggf. gedreht um die Mitte) */
export function koerperPunkte(k: { x: number; y: number; b?: number; h?: number; winkel?: number }): [number, number][] {
  const b = (k.b ?? 2) / 2, h = (k.h ?? 1.4) / 2, a = rad(k.winkel ?? 0);
  return ([[-b, -h], [b, -h], [b, h], [-b, h]] as const).map(([x, y]) => [k.x + x * Math.cos(a) - y * Math.sin(a), k.y + x * Math.sin(a) + y * Math.cos(a)] as [number, number]);
}

export interface EbenenAufgabe {
  szene: KraftSzene;
  /** Gewichtskraft als gezeigter Pfeil ist in szene.pfeile; gesucht: Hangabtriebskraft und Normalkraft (Komponente senkrecht zur Ebene) */
  ziele: PfeilZiel[];
  /** Schwerpunkt des Körpers (Angriffspunkt) */
  schwerpunkt: [number, number];
  hangabtrieb: [number, number];
  normal: [number, number];
}

/**
 * Schiefe Ebene mit Klotz: F_G zeigt senkrecht nach unten (fg Kästchen lang), gesucht sind die Komponenten F_H (parallel zur Ebene, hangabwärts,
 * Länge fg·sin α) und F_N (senkrecht zur Ebene in die Ebene hinein, Länge fg·cos α), beide vom Schwerpunkt aus.
 * masstabJe = Einheit je Kästchen (z. B. 2 N). Die Szene wird so verschoben, dass alle Pfeile im Raster liegen.
 */
export function schiefeEbene(winkel: number, fg: number, masstab: { je: number; einheit: string }, laenge = 10): EbenenAufgabe {
  const a = rad(winkel), sin = Math.sin(a), cos = Math.cos(a);
  const klotzB = 2.2, klotzH = 1.4, s = 0.55 * laenge;
  const fuss: [number, number] = [0, 0];
  const auf: [number, number] = [fuss[0] + s * cos, fuss[1] + s * sin];
  let schwer: [number, number] = [auf[0] - (klotzH / 2) * sin, auf[1] + (klotzH / 2) * cos];
  const fh: [number, number] = [-fg * sin * cos, -fg * sin * sin];
  const fn: [number, number] = [fg * cos * sin, -fg * cos * cos];
  const punkte: [number, number][] = [fuss, [laenge * cos, 0], [laenge * cos, laenge * sin], schwer, [schwer[0] + fh[0], schwer[1] + fh[1]], [schwer[0] + fn[0], schwer[1] + fn[1]], [schwer[0], schwer[1] - fg]];
  const minX = Math.min(...punkte.map((p) => p[0])), maxX = Math.max(...punkte.map((p) => p[0]));
  const minY = Math.min(...punkte.map((p) => p[1])), maxY = Math.max(...punkte.map((p) => p[1]));
  const dx = 0.8 - Math.floor(minX * 2) / 2, dy = 0.8 - Math.floor(minY * 2) / 2;
  const breite = Math.ceil(maxX + dx + 0.8), hoehe = Math.ceil(maxY + dy + 0.8);
  schwer = [Number((schwer[0] + dx).toFixed(3)), Number((schwer[1] + dy).toFixed(3))];
  const rund = (v: number) => Number(v.toFixed(3));
  const hangabtrieb: [number, number] = [rund(fh[0]), rund(fh[1])];
  const normal: [number, number] = [rund(fn[0]), rund(fn[1])];
  return {
    szene: {
      breite, hoehe, masstab,
      ebene: { winkel, x: dx, y: dy, laenge },
      koerper: [{ art: "kasten", x: schwer[0], y: schwer[1], b: klotzB, h: klotzH, winkel, name: "Klotz" }],
      pfeile: [{ name: "F_G", von: schwer, dx: 0, dy: -fg, farbe: 1, koerper: 0 }],
      punkte: [schwer],
      snap: 0.25,
    },
    ziele: [{ name: "F_H", von: schwer, dx: hangabtrieb[0], dy: hangabtrieb[1], fest: true }, { name: "F_N", von: schwer, dx: normal[0], dy: normal[1], fest: true }],
    schwerpunkt: schwer, hangabtrieb, normal,
  };
}
