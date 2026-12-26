// Der Weg durch den Garten in Metern: wo der Wichtel wartet, wo Bogen und Hindernis stehen, welcher Ausschnitt zu sehen ist. Ohne three.js.
// Alles ist maßstäblich. Nur die Kamera geht mit dem Wichtel heraus und heran.
import { lies, wert, wirke } from "./regeln.js";

/** Bogen für einen Wichtel der Größe 1 */
export const BOGEN = 1.1;
/** halbe Breite des Wegs für einen Wichtel der Größe 1 */
export const WEG = 0.42;
/** Drehung der Mauern: Sie stehen fast quer, so sieht man ihre Vorderseite und auch die Landung dahinter */
export const MAUER = 0.25;
/** So weit reicht die Mauer zur Kamera hin über den Weg, in Höhen der Mauer. Außen herum führt damit kein Weg */
const VORN = 0.8;
/** Der Berg ab 30 m: halbe Breite am Fuß und oben, vorn wie bei der Mauer, alles in Höhen */
export const BERG = { fuss: 0.55, krone: 0.12, vorn: 0.65 };
/** Höhe des Bergs an der Stelle x */
export const hang = (e, x) => e.A * Math.max(0, Math.min(1, (BERG.fuss - Math.abs(x - e.X) / e.A) / (BERG.fuss - BERG.krone)));
/**
 * Maße eines Hindernisses in Metern. U: Größe des Modells mit der Höhe 1, H: ganze Höhe, vor und nach: halbe Länge entlang des Wegs.
 * heran: So weit reichen Mauer und Berg auf die Kamera zu. weg: halbe Breite des Wegs dort höchstens
 */
export function masse([art, a, b]) {
  const A = wert(lies(a)),
    B = b ? wert(lies(b)) : A;
  if (art === "teich") {
    const U = Math.sqrt(A * B);
    return { art, A, B, U, H: U, vor: 1.68 * U, nach: 1.68 * U, weg: 0.42 * U };
  }
  if (art === "loch") return { art, A, B, U: A, H: 1.6 * A, vor: 0.8 * A, nach: 0.8 * A, weg: 0.34 * A };
  if (art === "kirsche") return { art, A, B, U: A, H: 1.45 * A, vor: 0.3 * A, nach: 0.45 * A, weg: 0.42 * A };
  const berg = A >= 30,
    dick = berg ? BERG.fuss : A < 0.9 ? 0.1 : 0.2;
  return { art, berg, A, B, U: A, H: A, vor: dick * A, nach: dick * A, heran: (berg ? BERG.vorn : VORN) * A, weg: 0.42 * A };
}
/**
 * Eine Etappe ab dem Warteplatz x0. h: Größe des vorderen Wichtels.
 * vorn: Vorderkante des Bogens. Beim Verwandeln bleibt der Fuß des Hindernisses (nah) an seinem Ort, Bogen und Wichtel rücken mit ihrer
 * Größe davon ab oder heran. So bleibt vor dem Hindernis für jede Größe genug Platz.
 */
export function etappe(x0, h, station, zwei = false) {
  const m = masse(station),
    bogen = x0 + 1.25 * h,
    vorn = bogen + 0.5 * h,
    luft = 0.65 * h + 0.35 * Math.min(m.H, 4 * h),
    X = vorn + luft + m.vor;
  return { ...m, x0, h, zwei, bogen, vorn, X, nah: X - m.vor, fern: X + m.nach };
}

/** Für einen Wichtel der Größe h ist das Hindernis kaum zu sehen: Ein Fähnchen zeigt, wo es ist */
export const winzig = (e, h) => e.art !== "mauer" && e.H < 0.2 * h;

/** Ausschnitt { S: Meter je Bühneneinheit, cx: Mitte }. sicht: { b, h, px } der freien Bühne in Einheiten, px: Bildpunkte je Einheit. frei: Anteil der übrigen Breite links */
export function ausschnitt(xl, xr, hoch, sicht, { hoechstens = Infinity, frei = 0.62 } = {}) {
  const passt = Math.max((xr - xl) / sicht.b, hoch / sicht.h),
    S = Math.min(passt, hoechstens),
    ueber = sicht.b * S - (xr - xl);
  return { S, cx: ueber >= 0 ? xl - frei * ueber + (sicht.b * S) / 2 : xl + (sicht.b * S) / 2 };
}
/** Beim Überlegen: Wichtel, Bogen und Hindernis zusammen. Ist die Mauer viel größer, sieht man ihren Fuß rechts und links davon die Landschaft */
export function planBlick(e, sicht) {
  const blick = ausschnitt(
    e.x0 - (e.zwei ? 1.05 : 0.5) * e.h,
    e.fern + Math.max(0.12 * e.h, e.art === "mauer" ? 0.45 * e.H : 0.12 * e.H),
    Math.max(2.15 * e.h, 1.16 * e.H + 0.15 * e.h),
    sicht,
    { hoechstens: Math.min(4.4, (sicht.px ?? 200) / 34) * e.h }, // der Wichtel bleibt auch am Handy zu sehen
  );
  const B = sicht.b * blick.S;
  if (e.art === "mauer") blick.cx = Math.min(blick.cx, Math.max(e.nah - 0.12 * B, e.x0));
  // Alles Vorige bleibt links draußen, soweit der Wichtel dafür nicht zu weit an den Rand und die Mauer nicht über die Mitte rückt
  const weiter = Math.min((e.ab ?? -Infinity) - links(blick, sicht), e.x0 - (e.zwei ? 1.05 : 0.5) * e.h - 0.08 * B - links(blick, sicht), e.art === "mauer" ? e.nah + 0.04 * B - blick.cx : Infinity);
  blick.cx += Math.max(0, weiter);
  return blick;
}
/** Vor dem Hindernis: Der Wichtel (Größe h, an der Stelle x) bleibt groß genug. drueber: Er springt oben hinüber. bis: so weit rechts steht noch jemand */
export const stationsBlick = (e, x, h, h1, sicht, drueber, bis = -Infinity) =>
  ausschnitt(
    Math.min(x - 0.45 * h1, e.nah - 0.5 * h),
    Math.max(e.fern + 0.55 * Math.max(h, 0.3 * e.H), e.zwei ? bis : -Infinity),
    Math.max(1.45 * h, 1.12 * e.H + 0.2 * h, drueber && e.art === "mauer" && e.A > 0.2 * h ? e.A + 1.2 * h : 0),
    sicht,
    { hoechstens: Math.min(3.6, (sicht.px ?? 200) / 28) * h, frei: 0.5 },
  );
/** Ort des Wichtels (und des Bogens), wenn er im Bogen die Größe h hat */
export const imBogen = (e, h) => e.nah + ((e.bogen - e.nah) * h) / e.h;
/** Am Ziel */
export const zielBlick = (x, h, sicht) => ausschnitt(x - 1.5 * h, x + 1.2 * h, 2.15 * h, sicht, { frei: 0.5 });
/**
 * Bis hierhin (in Metern) reicht ein Hindernis samt Schatten für den linken Bildrand: Liegt der weiter rechts, ist nichts mehr davon zu sehen.
 * Die Kamera schaut etwas von links, und nach hinten wird das Bild breiter. Deshalb zählen neben dem Ort die Tiefe z und die Höhe.
 */
export function reichweite(e, sicht) {
  const breiter = sicht.b / 2 / (sicht.tief ?? 9.5) - 0.24,
    ecken = {
      // [nach rechts, hoch, zur Kamera] in Größen des Modells
      loch: [[1.16, 0.4, -0.5], [0.95, 1.4, -0.5], [1.1, 0.3, -1.4], [0.85, 1.15, 0.05]],
      teich: [[1.82, 0.1, 0], [1.6, 0.1, 1.05], [1.27, 0.95, -0.7]],
      kirsche: [[0.55, 0.65, -0.35], [0.5, 1.05, -0.32], [0.2, 1.48, 0]],
      mauer: e.berg ? [[0.55, 0, 0.65], [0.55, 0, 0], [0.12, 1, 0]] : [[0.4, 0, 0.73], [0.4, 1, 0.73], [0.2, 1, 0]],
    }[e.art];
  return e.X + e.U * Math.max(...ecken.flatMap(([x, y, z]) => [[x, z], [x + 0.95 * y, z - 0.75 * y]]).map(([x, z]) => x - breiter * z)); // zweite Stelle: Schatten
}
/** linker und rechter Rand des Bilds in Metern */
export const links = (blick, sicht) => blick.cx - (sicht.b * blick.S) / 2;
export const rechts = (blick, sicht) => blick.cx + (sicht.b * blick.S) / 2;
/**
 * Warteplatz der nächsten Etappe (etappen() rückt ihn noch weiter, bis alles Vorige links aus dem Bild ist) oder Ort des Ziels, wenn der Wichtel mit der Größe neu ankommt. Er liegt außerhalb des Bilds, damit
 * dort nichts auftaucht: Wächst der Wichtel, neben dem Bild beim Überlegen. Schrumpft er, neben dem Bild, das ihn klein zeigt.
 */
export function naechsterPlatz(e, neu, sicht, ziel = false) {
  const kleiner = neu < e.h,
    blick = kleiner ? stationsBlick(e, imBogen(e, neu), neu, neu, sicht, true) : planBlick(e, sicht),
    schwung = kleiner ? 0.05 * sicht.b * blick.S : 0; // Nach dem Schrumpfen gleitet die Kamera noch, auf breiten Bühnen weiter
  return Math.max(e.fern + (ziel ? 1.9 : 0.8) * neu, rechts(blick, sicht) + schwung + (ziel ? 1.1 : 0.85) * neu);
}
/** Alle Etappen zu einer Folge von Bögen, dazu die offene danach: [{ e, hinten: Hindernisse davor, hs, neu, danach }] */
export function etappen(garten, folge, sicht) {
  const zwei = garten.start.length > 1,
    aus = [];
  let hs = garten.start.map(lies),
    x = 0;
  for (let i = 0; i < garten.stationen.length; i++) {
    const e = aus[i - 1]?.danach.e ?? etappe(x, wert(hs[0]), garten.stationen[i], zwei),
      w = { e, hinten: aus.map((x) => x.e), hs: hs.map(wert), neu: null, danach: null };
    aus.push(w);
    if (!folge[i]) break;
    hs = hs.map((h) => wirke(h, folge[i]));
    w.neu = hs.map(wert);
    const letzte = i === garten.stationen.length - 1;
    x = naechsterPlatz(e, w.neu[0], sicht, letzte);
    if (letzte) w.danach = { ziel: x };
    else {
      const ab = Math.max(...aus.map((v) => reichweite(v.e, sicht))),
        wo = (y) => ({ ...etappe(y, w.neu[0], garten.stationen[i + 1], zwei), ab });
      x += Math.max(0, ab - links(planBlick(wo(x), sicht), sicht));
      w.danach = { e: wo(x) };
    }
  }
  return aus;
}
