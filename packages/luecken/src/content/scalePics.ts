// Bilder für Maßstab-Skizzen (SketchItem "pic"): freundliche Zeichnungen auf weißem Grund, eng um das Objekt zugeschnitten
// (längere Seite 320 px), public/massstab/<id>.webp.
// Nur diese lokalen Dateien sind erlaubt (keine Adressen von außen).

/** Tiere (Vergrößerung) */
const ANIMALS = {
  ameise: "eine Ameise", fliege: "eine Stubenfliege", marienkaefer: "ein Marienkäfer", floh: "ein Floh", zecke: "eine Zecke", biene: "eine Biene",
  muecke: "eine Mücke", wespe: "eine Wespe", ohrwurm: "ein Ohrwurm", silberfisch: "ein Silberfischchen", motte: "eine Kleidermotte", assel: "eine Kellerassel",
  kartoffelkaefer: "ein Kartoffelkäfer", bettwanze: "eine Bettwanze", blattlaus: "eine Blattlaus", grashuepfer: "ein Grashüpfer", spinne: "eine Kreuzspinne", hummel: "eine Hummel",
} as const;
/** Puppenhaus-Möbel */
const FURNITURE = {
  tisch: "der Tisch", bett: "das Bett", tuer: "die Tür", schrank: "der Schrank", sofa: "das Sofa", fenster: "das Fenster", stuhl: "der Stuhl", regal: "das Regal",
  badewanne: "die Badewanne", kuehlschrank: "der Kühlschrank", esstisch: "der Esstisch", lampe: "die Stehlampe", kommode: "die Kommode", spiegel: "der Spiegel",
  herd: "der Herd", waschbecken: "das Waschbecken", sessel: "der Sessel", schreibtisch: "der Schreibtisch", kleiderschrank: "der Kleiderschrank", treppe: "die Treppe",
  tuerrahmen: "die Haustür", kamin: "der Kamin",
} as const;
/** Modelle und ihre Originale */
const MODELS = {
  spielzeugauto: "ein Spielzeugauto", schiff: "ein Schiff", haus: "ein Haus", kirche: "eine Kirche", flugzeug: "ein Flugzeug", dino: "ein Dinosaurier", bus: "ein Bus",
  windrad: "ein Windrad", traktor: "ein Traktor", lok: "eine Lokomotive", segelboot: "ein Segelboot", hochhaus: "ein Hochhaus", feuerwehr: "ein Feuerwehrauto",
  bruecke: "eine Brücke", stadion: "ein Stadion", wohnwagen: "ein Wohnwagen", hubschrauber: "ein Hubschrauber", fernsehturm: "ein Fernsehturm", baumhaus: "ein Baumhaus",
  wal: "ein Wal", riesenrad: "ein Riesenrad", leuchtturm: "ein Leuchtturm", burg: "eine Burg", kran: "ein Baukran", turm: "ein Turm", segelschiff: "ein Segelschiff",
  baum: "ein Baum", turnhalle: "eine Turnhalle",
} as const;

/** Name mit Artikel je Bild (für Beschreibung und Textform) */
export const SCALE_PIC_NAMES: Record<ScalePicName, string> = { ...ANIMALS, ...FURNITURE, ...MODELS };
export type ScalePicName = keyof typeof ANIMALS | keyof typeof FURNITURE | keyof typeof MODELS;
export const SCALE_PIC_IDS = Object.keys(SCALE_PIC_NAMES) as ScalePicName[];

export const isScalePic = (name: unknown): name is ScalePicName => typeof name === "string" && Object.prototype.hasOwnProperty.call(SCALE_PIC_NAMES, name);
export const scalePicSrc = (name: ScalePicName): string => `/massstab/${name}.webp`;

/** Seitenverhältnis Breite : Höhe je Bild (eng zugeschnitten) – die Skizze zeichnet den Kasten in dieser Form, damit eine Maßlinie genau über das Objekt reicht */
export const SCALE_PIC_ASPECT: Record<ScalePicName, number> = { ameise: 1.385, assel: 1.778, badewanne: 1.339, baum: 0.85, baumhaus: 0.963, bett: 1.217, bettwanze: 1.208, biene: 1.236, blattlaus: 1.29, bruecke: 1.73, burg: 0.903, bus: 1.649, dino: 1.236, esstisch: 1.488, fenster: 0.991, fernsehturm: 0.278, feuerwehr: 1.416, fliege: 1.231, floh: 1.221, flugzeug: 1.882, grashuepfer: 1.561, haus: 1.345, herd: 0.903, hochhaus: 0.506, hubschrauber: 1.561, hummel: 1.208, kamin: 1.168, kartoffelkaefer: 1.531, kirche: 0.925, kleiderschrank: 0.722, kommode: 0.922, kran: 1.06, kuehlschrank: 0.644, lampe: 0.444, leuchtturm: 0.766, lok: 1.255, marienkaefer: 1.41, motte: 1.608, muecke: 1.25, ohrwurm: 2.051, regal: 0.934, riesenrad: 0.981, schiff: 1.391, schrank: 0.725, schreibtisch: 1.35, segelboot: 0.947, segelschiff: 1.194, sessel: 1.003, silberfisch: 1.963, sofa: 1.561, spiegel: 0.631, spielzeugauto: 1.517, spinne: 1.24, stadion: 1.28, stuhl: 0.741, tisch: 1.385, traktor: 1.301, treppe: 0.969, tuer: 0.637, tuerrahmen: 0.872, turm: 0.594, turnhalle: 1.265, wal: 1.798, waschbecken: 0.787, wespe: 1.212, windrad: 0.672, wohnwagen: 1.488, zecke: 0.981 };
