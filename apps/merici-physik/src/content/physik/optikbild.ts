// Optik-Bilder (t: "optikbild", Klasse 5, ohne Lücke): Beschriftung der Teile (Buchstaben A, B, C …) und Text für Vorlesehilfe und Aufgabentext.
import type { OptikbildContent } from "../types";

/** Teile mit Marke, in der Reihenfolge der Buchstaben A, B, C … */
export const OPTIKBILD_TEILE = {
  auge: ["Hornhaut", "Iris mit Pupille", "Linse", "Netzhaut", "Sehnerv"],
  foto: ["Objektiv (Linse)", "Blende", "Sensor"],
  lochkamera: ["Schachtel", "Loch", "Pergamentpapier"],
} as const;

export const marke = (i: number) => String.fromCharCode(65 + i);

const LOCH = { klein: "mit einem kleinen Loch", mittel: "mit einem mittleren Loch", gross: "mit einem großen Loch", fehlt: "ohne Loch" } as const;
const PRISMA = {
  zerlegen: "Weißes Licht fällt auf ein Prisma und fächert sich zu einem Farbband auf: Rot, Orange, Gelb, Grün, Blau, Violett.",
  zurueck: "Weißes Licht wird von einem ersten Prisma in Farben zerlegt. Ein zweites, umgekehrtes Prisma führt die Farben wieder zu weißem Licht zusammen.",
  linse: "Weißes Licht wird von einem Prisma in Farben zerlegt. Eine Sammellinse bündelt die Farben wieder zu einem weißen Fleck.",
  gruen: "Grünes Licht fällt auf ein Prisma. Es wird nur abgelenkt und bleibt grün.",
} as const;

/** Winkel des reflektierten Strahls zur Senkrechten (Grad, positiv = rechts) bei Einfall unter alpha von links und einem um neigung Grad rechtsherum gedrehten Spiegel */
export const reflektiertWinkel = (alpha: number, neigung: number): number => alpha + 2 * neigung;
/** Treffer der Zielscheibe: der reflektierte Strahl liegt höchstens so viele Grad neben dem Ziel */
export const ZIEL_TOLERANZ = 4;
/** Drehung (Grad, rechtsherum), bei der der Strahl das Ziel trifft */
export const neigungFuerZiel = (alpha: number, ziel: number): number => (ziel - alpha) / 2;

const REGEN = {
  bogen: "Ein Regenbogen: Die Sonne scheint von hinten auf den Beobachter, vor ihm regnet es, am Himmel steht der Bogen mit den Farben von Rot (außen) bis Violett (innen).",
  tropfen: "Ein Regentropfen: Sonnenlicht tritt ein, wird an der Rückseite zurückgeworfen und tritt als Farbfächer wieder aus, Rot oben, Violett unten.",
} as const;

/** Beschreibung des Bildes in Worten (ohne Antworten zu verraten, wenn marken gesetzt sind) */
export function optikbildText(c: OptikbildContent): string {
  if (c.motiv === "auge") {
    if (c.beschriftet) return "Seitenansicht eines Auges, beschriftet: Hornhaut, Iris, Pupille, Linse, Netzhaut und Sehnerv.";
    return c.marken ? `Seitenansicht eines Auges mit den Marken ${OPTIKBILD_TEILE.auge.map((_, i) => marke(i)).join(", ")}.` : `Seitenansicht eines Auges: Hornhaut, Iris mit Pupille, Linse, Netzhaut und Sehnerv.${c.regler ? " Mit einem Regler kannst du es heller und dunkler machen, dann ändert sich die Pupille." : ""}`;
  }
  if (c.motiv === "foto") {
    return c.marken ? `Fotoapparat von der Seite mit den Marken ${OPTIKBILD_TEILE.foto.map((_, i) => marke(i)).join(", ")}.` : `Fotoapparat von der Seite: Objektiv, Blende und Sensor.${c.regler ? " Ein Regler stellt die Blende ein." : ""}`;
  }
  if (c.motiv === "lochkamera") {
    const teile = [`Lochkamera aus einer Schachtel ${LOCH[c.loch ?? "klein"]}`];
    if (c.wand === "durchsichtig") teile.push("die Seitenwand ist durchsichtig, Licht fällt hinein");
    teile.push(c.schirm === "fehlt" ? "ohne Schirm aus Pergamentpapier" : "mit Schirm aus Pergamentpapier");
    return `${teile.join(", ")}.${c.marken ? ` Marken ${OPTIKBILD_TEILE.lochkamera.map((_, i) => marke(i)).join(", ")}.` : ""}`;
  }
  if (c.motiv === "spiegel") {
    const a = c.alpha ?? 40;
    const teile = [`Ebener Spiegel mit dem Lot (senkrechte Linie) am Auftreffpunkt${c.seite === "rechts" ? ", das Licht kommt von rechts" : ""}`];
    if (c.regler) teile.push(`Der Spiegel lässt sich mit einem Regler drehen, ein Lichtstrahl fällt unter ${a}° zum Lot ein und der reflektierte Strahl dreht sich mit${c.ziel !== undefined ? ". Rechts steht eine Zielscheibe" : ""}`);
    else {
      const zeige = c.zeige ?? "beide";
      if (zeige !== "aus") teile.push(`Der einfallende Strahl hat ${a}° zum Lot`);
      if (zeige !== "ein") teile.push(`Der reflektierte Strahl hat ${a}° zum Lot`);
      if (c.messen) teile.push("Ein Winkelmesser mit Skala von 0° (am Lot) bis 90° (am Spiegel) liegt am Auftreffpunkt");
      if (c.zielMarken?.length) teile.push(`Auf der Gegenseite stehen die Marken ${c.zielMarken.map((_, i) => marke(i)).join(", ")}`);
    }
    return `${teile.join(". ")}.`;
  }
  if (c.motiv === "streuung") {
    const r = c.start ?? 0.5;
    return `Fünf parallele Lichtstrahlen fallen auf eine Fläche. ${r < 0.15 ? "Die Fläche ist glatt: Alle Strahlen werden in dieselbe Richtung zurückgeworfen." : r > 0.7 ? "Die Fläche ist rau: Die Strahlen werden in viele verschiedene Richtungen zurückgeworfen." : "Die Fläche ist ein wenig rau: Die Strahlen laufen nach der Reflexion etwas auseinander."}${c.regler ? " Mit einem Regler kannst du die Fläche glatter oder rauer machen." : ""}`;
  }
  if (c.motiv === "brechung") return "Ein Wasserglas mit einem Strohhalm. Über dem Wasser sieht der Strohhalm gerade aus, im Wasser sieht er versetzt aus, als wäre er an der Wasseroberfläche geknickt.";
  if (c.motiv === "regenbogen") return REGEN[c.variante === "tropfen" ? "tropfen" : "bogen"];
  return c.variante && c.variante in PRISMA ? PRISMA[c.variante as keyof typeof PRISMA] : PRISMA.zerlegen;
}
