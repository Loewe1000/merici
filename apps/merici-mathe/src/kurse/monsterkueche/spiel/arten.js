// Die zwölf Gäste, nur Daten. form: Halbmesser b (breit), h (hoch), t (tief), birne (> 0 unten breiter), eckig (2 = rund).
// fell: art (zottel, kurz, locken, schuppen, stachel, glatt), l (Länge), n (Anzahl), farbe unten → spitze außen.
// augen: [x, y, r] in Teilen des Körpers (x von −1 bis 1, y von −1 bis 1). maul: y, b (halbe Breite), hoch (offen).
// zaehne: [Ort von −1 bis 1, oben oder unten, Breite, Länge]
export const ARTEN = {
  kruemel: {
    name: "Krümel", form: { b: 1.3, h: 1.6, t: 1.1, birne: 0.12 }, fell: { art: "zottel", l: 0.34, n: 1500, farbe: 0x14706f, spitze: 0x43c6bb },
    bauch: 0x9be3d2,
    augen: [[-0.36, 0.42, 0.33], [0.36, 0.42, 0.33]], iris: 0xc26a1c, maul: { y: -0.1, b: 0.72, hoch: 0.92 }, zaehne: [[-0.35, "o", 0.2, 0.2]],
    horn: "klein", hornfarbe: 0xf3dfae,
  },
  zott: {
    name: "Zott", form: { b: 1.35, h: 1.75, t: 1.1, birne: 0.3 }, fell: { art: "zottel", l: 0.58, n: 1150, farbe: 0xa8400f, spitze: 0xf79a45 },
    bauch: 0xffcf8d,
    augen: [[-0.33, 0.45, 0.31], [0.33, 0.45, 0.31]], iris: 0x3c7a3a, maul: { y: -0.05, b: 0.66, hoch: 0.85 },
    zaehne: [[-0.55, "u", 0.17, 0.3], [0.55, "u", 0.17, 0.3]], horn: "geweih", hornfarbe: 0x8a5a34,
  },
  schluerf: {
    name: "Schlürf", form: { b: 1.05, h: 1.75, t: 0.95, birne: 0.22 }, fell: { art: "glatt", farbe: 0x7a4fc0, spitze: 0x9c74e0, flecken: 0x5b35a0 },
    bauch: 0xd9c0f5,
    augen: [[-0.62, 1.12, 0.24], [0, 1.3, 0.27], [0.62, 1.12, 0.24]], stiele: true, iris: 0x2b8aa8, maul: { y: 0.22, b: 0.72, hoch: 0.95 },
    zaehne: [[-0.4, "o", 0.13, 0.15], [0.4, "o", 0.13, 0.15]],
  },
  muff: {
    name: "Muff", form: { b: 1.38, h: 1.45, t: 1.15, birne: 0 }, fell: { art: "locken", l: 0.24, n: 620, farbe: 0xb8396f, spitze: 0xf48bb0 },
    bauch: 0xffc2d4,
    augen: [[0, 0.46, 0.48]], iris: 0x2f73b8, maul: { y: -0.17, b: 0.7, hoch: 0.8 }, zaehne: [[-0.25, "o", 0.22, 0.17], [0.05, "o", 0.22, 0.17]],
    horn: "fuehler", hornfarbe: 0xffd257,
  },
  knurps: {
    name: "Knurps", form: { b: 1.5, h: 1.45, t: 1.15, birne: 0.18 }, fell: { art: "schuppen", l: 0.3, n: 560, farbe: 0x2c6b33, spitze: 0x74b84a },
    bauch: 0xe3e58f,
    augen: [[-0.42, 0.55, 0.28], [0.42, 0.55, 0.28]], iris: 0xd9831a, maul: { y: -0.02, b: 0.98, hoch: 0.88 },
    zaehne: [[-0.7, "o", 0.16, 0.18], [-0.35, "o", 0.16, 0.16], [0.35, "o", 0.16, 0.16], [0.7, "o", 0.16, 0.18]], horn: "kamm", hornfarbe: 0xe07b39,
  },
  pelle: {
    name: "Pelle", form: { b: 1.15, h: 1.55, t: 1.05, birne: 0.2 }, fell: { art: "kurz", l: 0.2, n: 1700, farbe: 0xc98a0c, spitze: 0xffd64f },
    bauch: 0xfff0b0,
    augen: [[-0.31, 0.45, 0.3], [0.31, 0.45, 0.3]], iris: 0x6b3f97, maul: { y: 0.02, b: 0.6, hoch: 0.85 },
    zaehne: [[-0.17, "o", 0.24, 0.32], [0.17, "o", 0.24, 0.32]], horn: "hasenohren", hornfarbe: 0xf2b92e,
  },
  grummel: {
    name: "Grummel", form: { b: 1.5, h: 1.6, t: 1.2, birne: 0.1, eckig: 2.6 },
    fell: { art: "zottel", l: 0.4, n: 1500, farbe: 0x213c86, spitze: 0x5f8fe6 }, bauch: 0xb7cff7,
    augen: [[-0.3, 0.42, 0.31], [0.3, 0.42, 0.31]], iris: 0xc4452f, brauen: 0x182b63, maul: { y: -0.12, b: 0.85, hoch: 0.85 },
    zaehne: [[-0.6, "u", 0.2, 0.26], [0.6, "u", 0.2, 0.26]], horn: "seite", hornfarbe: 0xefe0bd,
  },
  wusch: {
    name: "Wusch", form: { b: 1.05, h: 1.65, t: 0.95, birne: 0.15 }, fell: { art: "stachel", l: 0.5, n: 620, farbe: 0x9c2320, spitze: 0xff7d52 },
    bauch: 0xffc9a3,
    augen: [[-0.36, 0.36, 0.36], [0.38, 0.42, 0.26]], iris: 0x2a8c6d, maul: { y: -0.12, b: 0.62, hoch: 0.85 },
    zaehne: [[-0.5, "o", 0.14, 0.16], [-0.17, "o", 0.14, 0.2], [0.17, "o", 0.14, 0.16], [0.5, "o", 0.14, 0.2]],
  },
  moppel: {
    name: "Moppel", form: { b: 1.5, h: 1.5, t: 1.2, birne: 0.24 }, fell: { art: "kurz", l: 0.24, n: 1900, farbe: 0x6b3f22, spitze: 0xb9794a },
    bauch: 0xf0cfa0,
    augen: [[-0.42, 0.42, 0.25], [0, 0.62, 0.28], [0.42, 0.42, 0.25]], iris: 0x3b86c8, maul: { y: -0.05, b: 0.76, hoch: 0.85 },
    zaehne: [[0, "u", 0.24, 0.2]], horn: "baerenohren", hornfarbe: 0x8a5330,
  },
  fips: {
    name: "Fips", form: { b: 1.1, h: 1.35, t: 1.0, birne: -0.12 }, fell: { art: "glatt", farbe: 0x8fb51f, spitze: 0xc9e04e, flecken: 0x6d9417 },
    bauch: 0xf4f7b8,
    augen: [[0, 0.42, 0.52]], iris: 0xc23f6e, maul: { y: -0.27, b: 0.64, hoch: 0.8 }, zaehne: [[-0.3, "u", 0.15, 0.16], [0.3, "u", 0.15, 0.16]],
    horn: "fuehler", hornfarbe: 0xe0567f,
  },
  schmatz: {
    name: "Schmatz", form: { b: 1.55, h: 1.5, t: 1.2, birne: 0.05, eckig: 2.3 },
    fell: { art: "zottel", l: 0.3, n: 1600, farbe: 0x3d2358, spitze: 0x8659a8 }, bauch: 0xf29bb4,
    augen: [[-0.53, 0.52, 0.26], [-0.18, 0.68, 0.24], [0.18, 0.68, 0.24], [0.53, 0.52, 0.26]], iris: 0xd6a21c, maul: { y: 0.05, b: 1.1, hoch: 1.05 },
    zaehne: [[-0.75, "o", 0.17, 0.2], [-0.45, "o", 0.17, 0.24], [-0.15, "o", 0.17, 0.2], [0.15, "o", 0.17, 0.24], [0.45, "o", 0.17, 0.2],
    [0.75, "o", 0.17, 0.24], [-0.3, "u", 0.17, 0.18], [0.3, "u", 0.17, 0.18]],
  },
  bolle: {
    name: "Bolle", form: { b: 1.35, h: 1.55, t: 1.15, birne: 0.05 }, fell: { art: "locken", l: 0.27, n: 560, farbe: 0xb9b4c9, spitze: 0xfaf6ff },
    bauch: 0xb79fdc,
    augen: [[-0.32, 0.36, 0.3], [0.32, 0.36, 0.3]], iris: 0x35607f, maul: { y: -0.18, b: 0.6, hoch: 0.78 },
    zaehne: [[-0.16, "o", 0.2, 0.2], [0.16, "o", 0.2, 0.2]], horn: "widder", hornfarbe: 0xa9835a, gesicht: 0xb79fdc, lippe: 0x7a5fb0,
  },
};
