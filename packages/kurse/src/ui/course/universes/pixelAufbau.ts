/**
 * Bildaufbau des Ateliers in Bildpunkten: Die Leinwand wird so groß wie möglich; Zielbild, Zettel und Nutrotto stehen rechts daneben, darunter
 * oder (viel Platz) auf beiden Seiten. Alle Maße gelten bei Maßstab 1 (`massstab`). Reine Rechnung ohne Three.js, damit jede Fläche und jede Leinwandgröße prüfbar ist.
 */
import { figurPlatz, type FigurPlatz } from "./pixelReaktion";

/** Blick von schräg oben: Richtung (0, 1, 0,55). Tiefe z erscheint mit SINUS, Höhe y mit KOSINUS verkürzt. */
export const BLICK: [number, number, number] = [0, 1, 0.55];
const LAENGE = Math.hypot(1, 0.55);
export const SINUS = 1 / LAENGE;
export const KOSINUS = 0.55 / LAENGE;
/** Schmale Rahmenleiste rechts und unten und Dicke des Rahmens in Feldern */
export const KANTE = 0.28;
export const DICKE = 0.34;
/** Leiste mit den Nummern (oben und links): in Feldern, aber nie schmaler als `LEISTE_MIN` Bildpunkte, damit die Nummern lesbar bleiben */
const LEISTE = 0.64;
const LEISTE_MIN = 20;
export const leisteFuer = (u: number): number => Math.max(LEISTE, LEISTE_MIN / u);

/** Nutrotto samt Teppich auf dem Schirm bei Maßstab 1: Breite, Höhe, Lage der Füße (Anteil der Höhe) */
export const FIGUR = { breite: 1.32, hoehe: 1.36, fuss: 0.66 };

export interface Kasten {
  x: number;
  y: number;
  b: number;
  h: number;
}
export interface Aufbau {
  art: "rechts" | "unten" | "seiten";
  breite: number;
  hoehe: number;
  /** Unterkante der Leiste mit dem Stand */
  oben: number;
  /** Bildpunkte je Feld */
  u: number;
  /** Mitte der Leinwand (Ebene der Felder) */
  mitte: { x: number; y: number };
  brett: Kasten;
  ziel: Kasten;
  zettel: Kasten | null;
  /** Fläche für Nutrotto; null: zu wenig Platz */
  figur: Kasten | null;
  platz: FigurPlatz;
  /** Der Zettel liegt als breite Zeile unter der Leinwand */
  breiterZettel: boolean;
}

/** Leiste über dem Zielbild mit der Aufschrift und Stärke des Bilderrahmens (Bildpunkte) */
export const ZIEL_KOPF = 21;
export const ZIEL_RAND = 7;
/** Auf großen Bühnen (Beamer, Vollbild) wachsen Zielbild, Zettel, Figur und Malerkram mit */
export const massstab = (breite: number, hoehe: number): number => Math.min(1.45, Math.max(1, Math.min(breite / 640, hoehe / 540)));

/** Größtes Zielbild in b × h (außen gemessen), Seitenverhältnis der Leinwand, Felder höchstens `feld` groß */
function zielMass(cols: number, rows: number, b: number, h: number, feld = 34) {
  const f = Math.min(feld, (b - 2 * ZIEL_RAND) / cols, (h - 2 * ZIEL_RAND - ZIEL_KOPF) / rows);
  return { f, b: Math.max(84, f * cols + 2 * ZIEL_RAND), h: f * rows + 2 * ZIEL_RAND + ZIEL_KOPF };
}
/** Feldgröße des Zielbilds in seinem Kasten; ein schmales Bild füllt den Kasten nicht in der Breite */
export const zielFeld = (k: Kasten, cols: number, rows: number): number => Math.min((k.b - 2 * ZIEL_RAND) / cols, (k.h - 2 * ZIEL_RAND - ZIEL_KOPF) / rows);
/** Größter Platz für Nutrotto in einem Kasten, unten bündig */
function figurKasten(k: Kasten, hoechstens = 145): Kasten {
  const m = Math.min(k.b / FIGUR.breite, k.h / FIGUR.hoehe, hoechstens);
  const [b, h] = [m * FIGUR.breite, m * FIGUR.hoehe];
  return { x: k.x + (k.b - b) / 2, y: k.y + k.h - h, b, h };
}
/** Höhe des Zettels bei gegebener Breite (Schrift 13 px, Zeile 17 px) */
const zettelHoehe = (zeichen: number, breite: number, zeilen = 0) => (zeilen ? zeilen * 23 + 14 : zeichen ? Math.ceil((zeichen * 6.9) / Math.max(40, breite - 34)) * 17 + 16 : 0);

/** Ab dieser Feldgröße (Bildpunkte) lässt sich das Zielbild bequem abzählen; so viel darf das die Leinwand kosten */
const ZIEL_GUT = 17;
const ZIEL_WERT = 0.45;
/** So viel kleinere Felder nimmt ein laufendes Level hin, damit das Atelier stehen bleibt */
const TREUE = 0.2;
/**
 * `vorher` ist der Aufbau, der gerade zu sehen ist: Ändert sich nur die Höhe der Bühne (beim Start erscheint darunter die Zeile mit den
 * Variablen), bleiben Aufteilung, Zettel und Figur, solange die Felder dadurch höchstens `TREUE` kleiner werden als bei der besten Lösung.
 */
export function aufbauFuer(breite: number, hoehe: number, oben: number, cols: number, rows: number, zeichen: number, zeilen = 0, vorher: Aufbau | null = null): Aufbau {
  const [RANDABSTAND, LUECKE] = breite < 440 ? [8, 8] : [12, 14];
  const kopf = Math.min(oben, hoehe * 0.4) + 4;
  const fb = Math.max(60, breite - 2 * RANDABSTAND);
  const fh = Math.max(60, hoehe - kopf - RANDABSTAND);
  // Leinwand samt Rahmen ohne die Leiste mit den Nummern, in Feldern
  const eb = cols + KANTE;
  const eh = (rows + KANTE) * SINUS + DICKE * KOSINUS;
  /** Größtes Feld, mit dem die Leinwand samt Rahmen in b × h passt */
  const feldFuer = (b: number, h: number) => Math.min(b / (eb + LEISTE), (b - LEISTE_MIN) / eb, h / (eh + LEISTE * SINUS), (h - LEISTE_MIN * SINUS) / eh);
  const figurErlaubt = figurPlatz(breite, hoehe) !== "aus";
  const text = zeichen > 0 || zeilen > 0;
  // Auf einer niedrigeren Bühne wächst Nutrotto nicht
  const figurMass = vorher?.figur && vorher.hoehe >= hoehe ? vorher.figur.b / FIGUR.breite : undefined;

  /** Zettel als breite Zeile unter der Leinwand, daneben stehen dann nur Zielbild und Nutrotto */
  const zeileB = Math.min(fb, zeichen * 6.9 + 36);
  const zeileH = zettelHoehe(zeichen, zeileB);

  /** Breite des Streifens unter einer Leinwand der Breite b */
  const streifenBreite = (b: number) => Math.min(fb, Math.max(b, 560));

  interface Wahl { wert: number; art: "rechts" | "unten"; mass: number; u: number; figur: boolean; zeile: number }
  const wahlen: Wahl[] = [];
  const pruefe = (art: "rechts" | "unten", mass: number, u: number, figur: boolean, zielFeld: number, zeile = 0) => {
    if (u <= 0) return;
    // Ein Zettel als breite Zeile liest sich besser als viele kurze Zeilen in der schmalen Spalte
    const zuLang = art === "rechts" && !zeile && zeichen && breite >= 440 ? Math.min(3, Math.max(0, (zettelHoehe(zeichen, mass) - 16) / 17 - 4)) : 0;
    const wert = Math.min(u, 120) * (1 + (figur ? 0.1 : 0) + ZIEL_WERT * Math.min(1, zielFeld / ZIEL_GUT) + (zeile ? 0.05 : 0) - 0.04 * zuLang);
    wahlen.push({ wert, art, mass, u: Math.min(u, 120), figur, zeile });
  };
  // Ein Zettel mit Text braucht Platz für lange Wörter wie „Schraffierte“
  const schmal = zeichen ? 100 : 88;
  for (let spalte = schmal; spalte <= Math.max(schmal, Math.min(230, breite * 0.34)); spalte += 6) {
    for (const zeile of zeichen ? [0, zeileH + 14] : [0]) {
      const zettel = text && !zeile ? zettelHoehe(zeichen, spalte, zeilen) + 12 : 0;
      const frei = fh - zeile;
      // Mit Nutrotto darf das Zielbild etwas kleiner werden, damit beide in die Spalte passen
      for (const figur of figurErlaubt && breite >= 440 ? [108, 0] : [0]) {
        const z = zielMass(cols, rows, spalte, Math.min(fh * 0.55, frei - zettel - figur));
        const passt = figurErlaubt && spalte >= 100 && frei - z.h - zettel >= 108;
        if (z.f >= (figur ? 7 : 5)) pruefe("rechts", spalte, feldFuer(fb - spalte - LUECKE, frei), passt, z.f, zeile);
      }
    }
  }
  for (let streifen = 74; streifen <= Math.max(74, hoehe * 0.4); streifen += 6) {
    const u = Math.min(120, feldFuer(fb, fh - streifen - LUECKE));
    const innen = streifenBreite((eb + leisteFuer(u)) * u);
    const z = zielMass(cols, rows, innen * 0.45, streifen);
    const mitFigur = figurErlaubt && streifen >= 100 && innen - z.b - (text ? 150 : 0) >= 130;
    const textBreite = innen - z.b - (mitFigur ? 130 : 0) - 12;
    if (text && (textBreite < 110 || zettelHoehe(zeichen, Math.min(textBreite, 275), zeilen) > streifen)) continue;
    pruefe("unten", streifen, u, mitFigur, z.f);
  }
  const notfall: Wahl = { wert: 0, art: "rechts", mass: 88, u: Math.max(8, feldFuer(fb - 100, fh)), figur: false, zeile: 0 };
  const beste = (w: Wahl[]) => w.reduce((a, b) => (b.wert > a.wert + 0.01 ? b : a), notfall);
  let wahl = beste(wahlen);
  if (vorher) {
    const art = vorher.art === "unten" ? "unten" : "rechts";
    const treu = beste(wahlen.filter((w) => w.art === art && !!w.zeile === vorher.breiterZettel && (w.figur || !vorher.figur)));
    if (treu.wert && treu.u >= wahl.u * (1 - TREUE)) wahl = treu;
  }
  const u = wahl.u;
  const leiste = leisteFuer(u);
  const [bb, bh] = [(eb + leiste) * u, (eh + leiste * SINUS) * u];
  /** Mitte der Felder aus der linken oberen Ecke des Rahmens */
  const mitteVon = (k: Kasten) => ({ x: k.x + (cols / 2 + leiste) * u, y: k.y + (rows / 2 + leiste) * SINUS * u });

  if (wahl.art === "unten") {
    const luft = fh - bh - wahl.mass - LUECKE;
    const by = kopf + luft * 0.5;
    const brett = { x: RANDABSTAND + (fb - bb) / 2, y: by, b: bb, h: bh };
    const y = by + bh + LUECKE + luft * 0.2;
    const h = hoehe - RANDABSTAND - y;
    // Streifen nicht breiter als nötig: Zielbild und Nutrotto rücken zur Leinwand
    const innen = streifenBreite(bb);
    const x0 = RANDABSTAND + (fb - innen) / 2;
    const z = zielMass(cols, rows, innen * 0.45, h);
    const figurB = wahl.figur ? Math.min(190, Math.max(122, innen * 0.27)) : 0;
    const ziel = { x: x0, y: y + (h - z.h) / 2, b: z.b, h: z.h };
    const tb = Math.min(275, innen - z.b - figurB - 14 - (figurB ? 8 : 0));
    const th = zettelHoehe(zeichen, tb, zeilen);
    return {
      art: "unten", breite, hoehe, oben, u, mitte: mitteVon(brett), brett, ziel,
      zettel: text ? { x: ziel.x + z.b + 14, y: y + Math.max(0, (h - th) / 2), b: tb, h: th } : null,
      figur: wahl.figur ? figurKasten({ x: x0 + innen - figurB, y, b: figurB, h }, figurMass) : null,
      platz: wahl.figur ? "unten" : "aus",
      breiterZettel: false,
    };
  }

  const luftX = fb - bb - wahl.mass - LUECKE;
  const by = kopf + (fh - wahl.zeile - bh) * 0.62;
  const seite = (fb - bb) / 2 - LUECKE;
  const zettelB = Math.min(seite, 230);
  const zettelH = text ? zettelHoehe(zeichen, zettelB, zeilen) : 0;
  const zielH = fh - (zettelH ? zettelH + 22 : 6);
  if (!wahl.zeile && vorher?.art !== "rechts" && seite >= (vorher?.art === "seiten" ? 112 : 130) && zielH >= 76) {
    const z = zielMass(cols, rows, Math.min(seite, 280), Math.min(fh * 0.62, 320, zielH), 40);
    const brett = { x: RANDABSTAND + (fb - bb) / 2, y: by, b: bb, h: bh };
    const [tb, th] = [zettelB, zettelH];
    const xm = brett.x - LUECKE - Math.max(z.b, text ? tb : 0) / 2 - Math.max(0, (seite - Math.max(z.b, text ? tb : 0)) * 0.35);
    const oberkante = Math.max(kopf + 4, by + (bh - z.h - (th ? th + 16 : 0)) * 0.45);
    const figurB = Math.min(seite, 230);
    return {
      art: "seiten", breite, hoehe, oben, u, mitte: mitteVon(brett), brett,
      ziel: { x: xm - z.b / 2, y: oberkante, b: z.b, h: z.h },
      zettel: th ? { x: xm - tb / 2, y: oberkante + z.h + 16, b: tb, h: th } : null,
      figur: figurErlaubt ? figurKasten({ x: brett.x + bb + LUECKE, y: by, b: figurB, h: bh }, figurMass) : null,
      platz: figurErlaubt ? "rechts" : "aus",
      breiterZettel: false,
    };
  }
  const spalte = Math.min(230, wahl.mass + luftX * 0.7);
  const x = breite - RANDABSTAND - spalte;
  const brett = { x: RANDABSTAND + Math.max(0, x - LUECKE - RANDABSTAND - bb) / 2, y: by, b: bb, h: bh };
  const th0 = text && !wahl.zeile ? zettelHoehe(zeichen, spalte, zeilen) + 12 : 0;
  const z = zielMass(cols, rows, spalte, Math.max(60, Math.min(fh * 0.55, fh - wahl.zeile - th0 - (wahl.figur ? 108 : 0))));
  const ziel = { x: x + (spalte - z.b) / 2, y: kopf + Math.max(0, Math.min(8, fh - z.h - th0)), b: z.b, h: z.h };
  const zettel = wahl.zeile ? { x: RANDABSTAND + 2, y: hoehe - RANDABSTAND - zeileH, b: zeileB, h: zeileH } : text ? { x, y: ziel.y + z.h + 12, b: spalte, h: th0 - 12 } : null;
  const fy = (zettel && !wahl.zeile ? zettel.y + zettel.h : ziel.y + z.h) + 8;
  return {
    art: "rechts", breite, hoehe, oben, u, mitte: mitteVon(brett), brett, ziel, zettel,
    figur: wahl.figur ? figurKasten({ x, y: fy, b: spalte, h: hoehe - 6 - wahl.zeile - fy }, figurMass) : null,
    platz: wahl.figur ? "rechts" : "aus",
    breiterZettel: !!wahl.zeile,
  };
}
